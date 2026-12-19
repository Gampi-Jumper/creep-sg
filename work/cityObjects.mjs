// Collects surveyed small objects for the streamed neighbourhoods and writes
// assets/objects.bin. Run in work/ with the local AV exports in data/.
import { readFileSync, writeFileSync } from 'node:fs'
import { inflateSync, deflateSync } from 'node:zlib'
import { networkField } from './src/network.js'

const file = (name) => {
  const b = inflateSync(readFileSync('assets/' + name + '.bin'))
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
}
const layer = (name) => JSON.parse(readFileSync('data/sg-' + name + '.json'))
const { sample } = networkField(file('network'), file('verges'))
const local = ([e, n]) => [e - 2746200, 1254400 - n]
const rings = (f) => {
  const g = f.geometry
  const polygons = g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : []
  return polygons.map((p) => p[0].map(local))
}
const area = (r) => r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0) / 2
// Drop the repeated last point and corners that do not change the outline.
function outline(ring, limit = 0.04) {
  const r = ring.slice(0, -1)
  for (let i = r.length - 1; i >= 0 && r.length > 3; i--) {
    const a = r[(i + r.length - 1) % r.length], b = r[i], c = r[(i + 1) % r.length]
    const l = Math.hypot(c[0] - a[0], c[1] - a[1])
    const off = l ? Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / l : 0
    if (off < limit) r.splice(i, 1)
  }
  return area(r) < 0 ? r.reverse() : r
}
const out = { walls: [], hedges: [], stairs: [], shelters: [], stops: [], fountains: [], crosses: [], islands: [], gardens: [] }
const solid = new Map()
const key = (x, z) => Math.floor(x / 2) + ',' + Math.floor(z / 2)
function remember(r) {
  r.forEach(([x, z], i) => {
    const [u, v] = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z) / 0.4))
    for (let k = 0; k < n; k++) {
      const p = [x + ((u - x) * k) / n, z + ((v - z) * k) / n], id = key(...p)
      if (!solid.has(id)) solid.set(id, [])
      solid.get(id).push(p)
    }
  })
}
function bounded(x, z) {
  for (const i of [-2, 0, 2])
    for (const j of [-2, 0, 2])
      if (solid.get(key(x + i, z + j))?.some(([u, v]) => (u - x) ** 2 + (v - z) ** 2 < 0.64)) return true
  return false
}
const kinds = { Mauer: 'walls', schmale_bestockte_Flaeche: 'hedges', wichtige_Treppe: 'stairs', Unterstand: 'shelters', Brunnen: 'fountains' }
for (const f of layer('SOSF')) {
  const kind = kinds[f.properties.Art]
  if (!kind || f.properties.Gueltigkeit !== 'gueltig') continue
  for (const ring of rings(f)) {
    const r = outline(ring)
    if (r.length < 3 || area(r) < 0.06) continue
    if (kind !== 'shelters' && kind !== 'fountains') remember(r)
    if (kind === 'shelters') {
      // A small roof beside the carriageway is a waiting shelter.
      const a = area(r), x = r.reduce((s, p) => s + p[0], 0) / r.length, z = r.reduce((s, p) => s + p[1], 0) / r.length
      let pavement = 0, road = 0
      for (let i = 0; i < 16; i++) {
        const q = (i * Math.PI) / 8
        pavement += sample(x + Math.cos(q) * 2, z + Math.sin(q) * 2) === 6
        road += sample(x + Math.cos(q) * 5, z + Math.sin(q) * 5) === 7
      }
      out[a > 3 && a < 32 && pavement > 3 && road > 2 ? 'stops' : 'shelters'].push(r)
    } else out[kind].push(r)
  }
}
for (const f of layer('SOPT')) if (f.properties.Art === 'Bildstock_Kruzifix') out.crosses.push([local(f.geometry.coordinates)])
for (const f of layer('LCSF')) {
  if (f.properties.Art === 'Verkehrsinsel')
    for (const ring of rings(f)) {
      let far = [0]
      for (const a of ring) for (const b of ring) {
        const d = Math.hypot(a[0] - b[0], a[1] - b[1])
        if (d > far[0]) far = [d, a, b]
      }
      if (far[0] > 2.8 && far[0] < 42 && Math.abs(area(ring)) < 150) out.islands.push([far[1], far[2]])
    }
  if (f.properties.Art !== 'Gartenanlage') continue
  // Keep the parts of a garden boundary that meet a street, pavement or path.
  // Driveways are separate surfaces, so their openings stay free.
  for (const ring of rings(f)) {
    const r = outline(ring, 0.07), n = r.length
    const steps = []
    for (let i = 0; i < n; i++) {
      const [x, z] = r[i], [u, v] = r[(i + 1) % n]
      const l = Math.hypot(u - x, v - z), parts = Math.max(1, Math.round(l / 1.1))
      for (let k = 0; k < parts; k++) {
        const at = (t) => [x + ((u - x) * t) / parts, z + ((v - z) * t) / parts]
        const m = at(k + 0.5), ox = (v - z) / l, oz = -(u - x) / l
        const open = [5, 6, 7].includes(sample(m[0] + ox * 0.75, m[1] + oz * 0.75))
        const green = sample(m[0] - ox * 0.6, m[1] - oz * 0.6) === 0
        steps.push({ a: at(k), b: at(k + 1), keep: l > 0.01 && open && green && !bounded(...m) })
      }
    }
    const first = steps.findIndex((s) => !s.keep)
    const order = first < 0 ? steps : [...steps.slice(first), ...steps.slice(0, first)]
    let line = null
    const finish = () => {
      if (line) {
        for (let i = line.length - 2; i > 0; i--) {
          const [a, b, c] = line.slice(i - 1, i + 2), l = Math.hypot(c[0] - a[0], c[1] - a[1])
          if (l && Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / l < 0.09) line.splice(i, 1)
        }
        const length = line.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0)
        if (length > 3.4) out.gardens.push(line)
      }
      line = null
    }
    for (const s of order) {
      if (!s.keep) finish()
      else if (line) line.push(s.b)
      else line = [s.a, s.b]
    }
    finish()
  }
}
// Five-centimetre steps, each outline stored relative to its first corner.
const packed = {}
for (const [kind, list] of Object.entries(out)) {
  packed[kind] = list.map((r) => {
    const row = []
    let x = 0, z = 0
    for (const p of r) {
      const u = Math.round(p[0] * 20), v = Math.round(p[1] * 20)
      if (row.length && u === x && v === z) continue
      row.push(u - x, v - z)
      x = u
      z = v
    }
    return row
  })
  console.log(kind, list.length, list.reduce((s, r) => s + r.length, 0))
}
const data = deflateSync(JSON.stringify(packed), { level: 9 })
writeFileSync('assets/objects.bin', data)
console.log('assets/objects.bin', (data.length / 1024).toFixed(0) + ' KB')
