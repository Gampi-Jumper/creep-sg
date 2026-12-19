import * as T from 'three'
import tracks from '../assets/tracks.json' with { type: 'json' }
import { canvas, asTexture, matte, rng } from './utils.js'

// AV centre lines, centimetres. 0 = surface, 1 = railway bridge, 2 = tunnel.
export function trackMap() {
  const open = new Path2D(),
    underground = new Path2D()
  for (const [id, kind, narrow, ...xy] of tracks) {
    const path = kind === 2 ? underground : open
    path.moveTo(xy[0] / 100, xy[1] / 100)
    for (let i = 2; i < xy.length; i += 2) path.lineTo(xy[i] / 100, xy[i + 1] / 100)
  }
  return (c, k) => {
    c.save()
    c.lineWidth = 1.22 / k
    c.strokeStyle = '#aec2cb'
    c.stroke(open)
    c.setLineDash([6 / k, 5 / k])
    c.strokeStyle = '#95acbe'
    c.stroke(underground)
    c.restore()
  }
}

function ballast() {
  const ctx = canvas(512, 384),
    rand = rng(351)
  ctx.fillStyle = '#514e4c'
  ctx.fillRect(0, 0, 512, 384)
  for (let j = 0; j < 9400; j++) {
    const gray = 39 + rand() * 88
    ctx.fillStyle = 'rgb(' + gray + ',' + gray * 0.97 + ',' + gray * 0.93 + ')'
    ctx.fillRect(rand() * 512, rand() * 384, 2 + rand() * 8, 2 + rand() * 7)
  }
  for (let j = 0; j < 4; j++) {
    const y = j * 96 + 48
    ctx.fillStyle = '#242427'
    ctx.fillRect(39, y - 22, 434, 49)
    ctx.fillStyle = j === 1 ? '#78685a' : '#948a7f'
    ctx.fillRect(42, y - 20, 428, 39)
    for (let i = 0; i < 130; i++) {
      ctx.fillStyle = 'rgba(25,19,18,.17)'
      ctx.fillRect(42 + rand() * 402, y - 20 + rand() * 38, rand() * 25, 1 + rand() * 2)
    }
    for (const x of [136, 376]) {
      ctx.fillStyle = '#3c3532'
      ctx.fillRect(x - 26, y - 16, 52, 32)
      for (const d of [-18, 18]) {
        ctx.fillStyle = '#a39c8b'
        ctx.fillRect(x + d - 4, y - 5, 8, 10)
      }
    }
  }
  const map = asTexture(ctx)
  map.wrapT = T.RepeatWrapping
  return map
}

// Split only for streaming. Keep common cross sections at tile boundaries.
function indexTracks() {
  const grid = new Map()
  for (const [id, kind, narrow, ...xy] of tracks) {
    if (kind === 2) continue
    const pts = []
    let dist = 0
    for (let i = 0; i < xy.length; i += 2) {
      const x = xy[i] / 100,
        z = xy[i + 1] / 100
      const prev = pts.at(-1)
      if (!prev) {
        pts.push({ x, z, dist })
        continue
      }
      const dx = x - prev.x,
        dz = z - prev.z,
        len = Math.hypot(dx, dz)
      if (!len) continue
      const count = Math.ceil(len / 1.05)
      for (let j = 1; j <= count; j++) {
        const t = j / count
        pts.push({ x: prev.x + dx * t, z: prev.z + dz * t, dist: dist + t * len })
      }
      dist += len
    }
    for (let j = 0; j < pts.length; j++) {
      const p = pts[j],
        a = pts[j - 1] || p,
        b = pts[j + 1] || p
      const angle = Math.atan2(b.z - a.z, b.x - a.x)
      p.nx = -Math.sin(angle)
      p.nz = Math.cos(angle)
      if (!j) continue
      const x = Math.floor(p.x / 80) * 80 + 40,
        z = Math.floor(p.z / 80) * 80 + 40,
        key = x * 10000 + z
      if (!grid.has(key)) grid.set(key, { x, z, segments: [] })
      grid.get(key).segments.push({ a, b: p, narrow, bridge: kind === 1 })
    }
  }
  return grid
}

export function railNetwork(scene, land, attach) {
  const grid = indexTracks()
  const bed = matte(0xffffff, { map: ballast(), side: T.DoubleSide })
  const steel = matte(0xffffff, { vertexColors: true, side: T.DoubleSide })
  function build(tile) {
    const base = [],
      uv = [],
      metal = [],
      colors = []
    const tone = new T.Color()
    for (const { a, b, narrow, bridge } of tile.segments) {
      // Inside a portal the rails belong to the lining.
      if (land.mouths.inside(b.x, b.z)) continue
      const gauge = narrow ? 0.5 : 0.7175
      const width = narrow ? 1.12 : 1.59
      const carried = bridge || land.spans.carry(a.x, a.z) > land.ground(a.x, a.z) + 1.5
      const road = !carried && [6, 7].includes(land.network.sample(a.x, a.z))
      // On narrow spans, use the deck beneath the track centre for both rails.
      // The outer ballast edge can lie outside the measured deck polygon.
      // The survey lists some viaduct tracks as ordinary surface track.
      const deckHeight = (p) => land.spans.carry(p.x, p.z)
      const start = deckHeight(a),
        end = deckHeight(b)
      const row = (p, s) => {
        const x = p.x + p.nx * s,
          z = p.z + p.nz * s
        const deck = p === a ? start : end
        return [x, Math.max(land.ground(x, z), deck), z]
      }
      const lift = (p, y) => [p[0], p[1] + y, p[2]]
      const strip = (p, q, r, s, col) => {
        tone.setHex(col)
        for (const v of [p, q, r, p, r, s]) {
          metal.push(...v)
          colors.push(tone.r, tone.g, tone.b)
        }
      }
      const offsets = [-width, -gauge, 0, gauge, width]
      if (!road) {
        const rows = [a, b].map((p) =>
          offsets.map((d) => lift(row(p, d), Math.abs(d) === width ? 0.005 : 0.056)),
        )
        for (let i = 1; i < offsets.length; i++) {
          for (const [r, j] of [
            [0, i - 1],
            [0, i],
            [1, i],
            [0, i - 1],
            [1, i],
            [1, i - 1],
          ]) {
            base.push(...rows[r][j])
            uv.push(0.5 + offsets[j] / (width * 2), (r ? b : a).dist / 2.48)
          }
        }
      }
      for (const s of [-gauge, gauge]) {
        const section = (p) => {
          const c = row(p, s)
          return [-0.087, -0.035, 0.035, 0.087].map((d, i) => [
            c[0] + p.nx * d,
            c[1] + (i === 0 || i === 3 ? 0.026 : 0.128),
            c[2] + p.nz * d,
          ])
        }
        const u = section(a),
          v = section(b)
        for (let i = 0; i < 3; i++) strip(u[i], u[i + 1], v[i + 1], v[i], i === 1 ? 0xd6dce1 : 0x634e42)
      }
    }
    const group = new T.Group()
    for (const [data, attr, name, mat] of [
      [base, uv, 'uv', bed],
      [metal, colors, 'color', steel],
    ]) {
      if (!data.length) continue
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(data, 3))
      g.setAttribute(name, new T.Float32BufferAttribute(attr, name === 'uv' ? 2 : 3))
      g.computeVertexNormals()
      const mesh = new T.Mesh(g, mat)
      mesh.receiveShadow = true
      group.add(mesh)
    }
    attach(group)
    scene.add(group)
    return group
  }
  let x = Infinity,
    z = Infinity
  return (p) => {
    if (Math.hypot(p.x - x, p.z - z) < 14) return
    x = p.x
    z = p.z
    for (const tile of grid.values()) {
      const d = Math.hypot(x - tile.x, z - tile.z)
      if (d < 230 && !tile.group) tile.group = build(tile)
      if (d > 282 && tile.group) {
        scene.remove(tile.group)
        for (const mesh of tile.group.children) mesh.geometry.dispose()
        tile.group = null
      }
    }
  }
}
