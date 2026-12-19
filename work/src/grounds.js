import { rng } from './utils.js'
import { nearRail, onPlatform } from './railBed.js'
import { here, bank } from './arenaPlan.js'
import { inCourt, venues } from './venuePlan.js'
import { sites } from './sites.js'

// Surveyed small objects, grouped into square neighbourhoods. Outlines come
// from the official survey. Heights, materials and damage are assumptions.
export const tileSize = 80
export const kinds = ['walls', 'hedges', 'stairs', 'shelters', 'stops', 'fountains', 'crosses', 'islands', 'gardens']
export const tileKey = (x, z) => Math.floor(x / tileSize) * 4096 + Math.floor(z / tileSize)
export function unpack(row) {
  const ring = []
  let x = 0,
    z = 0
  for (let i = 0; i < row.length; i += 2) {
    x += row[i]
    z += row[i + 1]
    ring.push([x / 20, z / 20])
  }
  return ring
}
export function tiles(objects, poles) {
  const map = new Map()
  function at(x, z) {
    const id = tileKey(x, z)
    if (!map.has(id)) {
      const i = Math.floor(x / tileSize), j = Math.floor(z / tileSize)
      map.set(id, { id, x: (i + 0.5) * tileSize, z: (j + 0.5) * tileSize, objects: [], poles: [] })
    }
    return map.get(id)
  }
  for (const kind of kinds)
    for (const row of objects[kind]) {
      const ring = unpack(row)
      const x = ring.reduce((s, p) => s + p[0], 0) / ring.length,
        z = ring.reduce((s, p) => s + p[1], 0) / ring.length
      at(x, z).objects.push({ kind, ring, x, z })
    }
  for (let i = 0; i < poles.length; i += 4) {
    const x = poles[i] / 4, z = poles[i + 1] / 4
    at(x, z).poles.push({ x, z, angle: poles[i + 2] / 5000, id: i / 4 })
  }
  return map
}
export const chance = (x, z) => rng(Math.round(x * 20) * 7919 + Math.round(z * 20) * 104729 + 17)

// Places with their own hand-built surroundings keep them.
const built = [...venues, ...sites]
const onMarket = (x, z) => Math.hypot(x + 30, z + 222) < 95
// A surveyed shelter stays away where a hand-built stop already stands.
export const furnished = (o) => onMarket(o.x, o.z) || onPlatform(o.ring)
export function reserved(x, z) {
  if (Math.hypot(x - 20, z - 30) < 120) return true
  if (x > -710 && x < -370 && z > -30 && z < 290) return true
  if (onMarket(x, z)) return true
  const q = here(x, z)
  if (q && bank(q.u, q.v) < 24) return true
  return inCourt(x, z) || built.some((v) => Math.hypot(v.x - x, v.z - z) < Math.min(60, v.radius * 0.7))
}

// Cut a surveyed flight into treads across its line of fall.
export function treads(ring, ground) {
  const n = ring.length
  const cx = ring.reduce((s, p) => s + p[0], 0) / n,
    cz = ring.reduce((s, p) => s + p[1], 0) / n
  let xx = 0, xz = 0, zz = 0, xy = 0, zy = 0
  const points = ring.flatMap((p, i) => {
    const q = ring[(i + 1) % n]
    return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]]
  })
  const mean = points.reduce((s, p) => s + ground(...p), 0) / points.length
  for (const [x, z] of points) {
    const u = x - cx, v = z - cz, y = ground(x, z) - mean
    xx += u * u
    xz += u * v
    zz += v * v
    xy += u * y
    zy += v * y
  }
  const det = xx * zz - xz * xz
  if (Math.abs(det) < 1e-6) return []
  let gx = (xy * zz - zy * xz) / det,
    gz = (zy * xx - xy * xz) / det
  const slope = Math.hypot(gx, gz)
  if (slope < 0.085) return []
  gx /= slope
  gz /= slope
  // Steps run parallel to an edge of the survey outline.
  let best = 0.9, line = null
  for (let i = 0; i < n; i++) {
    const [x, z] = ring[i], [u, v] = ring[(i + 1) % n]
    const l = Math.hypot(u - x, v - z)
    if (l < 0.7) continue
    for (const s of [-1, 1]) {
      const a = (s * (v - z)) / l, b = (-s * (u - x)) / l
      const fit = a * gx + b * gz + Math.min(l, 4) * 0.004
      if (fit > best) {
        best = fit
        line = [a, b]
      }
    }
  }
  if (line) [gx, gz] = line
  const t = ring.map(([x, z]) => (x - cx) * gx + (z - cz) * gz)
  const lo = Math.min(...t), hi = Math.max(...t), length = hi - lo
  const point = (along, across) => [cx + gx * along - gz * across, cz + gz * along + gx * across]
  const rise = Math.abs(ground(...point(hi - 0.05, 0)) - ground(...point(lo + 0.05, 0)))
  const count = Math.min(Math.round(rise / 0.165), Math.floor(length / 0.27), 90)
  if (count < 2) return []
  const steps = []
  for (let k = 0; k < count; k++) {
    const from = lo + (length * k) / count, to = lo + (length * (k + 1)) / count, mid = (from + to) / 2
    const cuts = []
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      if (t[i] > mid === t[j] > mid) continue
      const f = (mid - t[i]) / (t[j] - t[i])
      const x = ring[i][0] + (ring[j][0] - ring[i][0]) * f - cx, z = ring[i][1] + (ring[j][1] - ring[i][1]) * f - cz
      cuts.push(-x * gz + z * gx)
    }
    cuts.sort((a, b) => a - b)
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const a = cuts[i], b = cuts[i + 1]
      if (b - a < 0.35) continue
      steps.push({
        corners: [point(from, a), point(from, b), point(to + 0.03, b), point(to + 0.03, a)],
        y: Math.max(...[0.06, 0.5, 0.94].map((f) => ground(...point(to, a + (b - a) * f)))) + 0.025,
        a, b, from, to,
      })
    }
  }
  return steps
}
export const wallThickness = (ring) => {
  let area = 0, around = 0
  ring.forEach(([x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length]
    area += x * v - u * z
    around += Math.hypot(u - x, v - z)
  })
  return { area: area / 2, thickness: area / around }
}
// Cars stand on the carriageway beside a lamp post, never on rails or bridges.
export function parking(pole, { sample, spans, ground }) {
  const ax = Math.sin(pole.angle), az = Math.cos(pole.angle)
  const road = (d, s = 0) => sample(pole.x + ax * d + az * s, pole.z + az * d - ax * s) === 7
  let edge = 0
  while (edge < 2.4 && !road(edge)) edge += 0.2
  if (edge >= 2.4 || ![-2.3, 0, 2.3].every((s) => road(edge + 0.25, s) && road(edge + 4.6, s))) return null
  const x = pole.x + ax * (edge + 1.05), z = pole.z + az * (edge + 1.05)
  if (nearRail(x, z, 3.6) || spans.height(x, z) !== -Infinity || reserved(x, z)) return null
  const rise = ground(x + az * 2, z - ax * 2) - ground(x - az * 2, z + ax * 2)
  if (Math.abs(rise) > 0.62) return null
  return { x, z, angle: pole.angle, edge }
}
