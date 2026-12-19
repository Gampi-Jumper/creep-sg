import {south,north} from './ruckhalde.js'
import { sections, routes, platformSide } from './timetable.js'

// Index the shared physical track only once, including the passing loops.
// Keep the terrain intact over the Ruckhaldetunnel.
const grid = new Map()
const key = (x, z) => Math.floor(x / 6) * 16384 + Math.floor(z / 6)
export const underground = (section, j) => section === 0 && j > south && j < north
export const rails = []
for (const [index, path] of sections.entries()) {
  let strip = []
  for (let j = 0; j < path.length; j++) {
    const p = path[j]
    if (underground(index, j)) {
      if (strip.length) rails.push(strip)
      strip = []
      continue
    }
    strip.push([p.x, p.z, p.y])
    const q = path[j + 1]
    if (!q || underground(index, j + 1)) continue
    const a = q.x - p.x,
      b = q.z - p.z
    const seg = { p, a, b, slope: q.y - p.y, inv: 1 / (a * a + b * b) }
    for (const dx of [-6, 0, 6])
      for (const dz of [-6, 0, 6]) {
        const cell = key(p.x + dx, p.z + dz)
        if (!grid.has(cell)) grid.set(cell, [])
        grid.get(cell).push(seg)
      }
  }
  if (strip.length) rails.push(strip)
}
export function nearRail(x, z, width = 2) {
  return (
    grid.get(key(x, z))?.some(({ p }) => (x - p.x) ** 2 + (z - p.z) ** 2 < width * width + 0.25) ?? false
  )
}
// At stops, shape a gentle approach to the platform edge. The shared
// island lies between the two measured tracks at the eastern passing loops.
const platforms = new Map()
export const lengths = [50, 50, 50, 60, 40, 40, 62, 50, 50]
for (const [side, r] of routes.entries())
  for (const [i, s] of r.stops.entries()) {
    if ((i === 0 || i === 6) && side === 1) continue
    const sign = platformSide(i, side)
    for (let d = -lengths[i] / 2; d <= lengths[i] / 2; d++) {
      const p = r.at(s + d),
        b = r.at(s + d + 1)
      const seg = { p, dx: b.x - p.x, dz: b.z - p.z, dy: b.y - p.y, sign, i, d }
      for (const x of [-6, 0, 6])
        for (const z of [-6, 0, 6]) {
          const k = key(p.x + x, p.z + z)
          if (!platforms.has(k)) platforms.set(k, [])
          platforms.get(k).push(seg)
        }
    }
  }
// Stops with their own hand-built roofs. Marktplatz and the shared islands have none.
export const roofed = (i) => i !== 3 && i < 7
const covered = new Set([...platforms.values()].flat().filter((s) => roofed(s.i)))
// Does an outline reach the platform, its roof or the strip right behind it?
export function onPlatform(ring, depth = 6.3) {
  const points = ring.flatMap(([x, z], i) => {
    const [u, v] = ring[(i + 1) % ring.length], n = Math.ceil(Math.hypot(u - x, v - z) / 0.5) || 1
    return Array.from({ length: n }, (_, k) => [x + ((u - x) * k) / n, z + ((v - z) * k) / n])
  })
  for (const { p, dx, dz, sign } of covered) {
    if (Math.hypot(ring[0][0] - p.x, ring[0][1] - p.z) > 60) continue
    for (const [x, z] of points) {
      const u = x - p.x, v = z - p.z, along = u * dx + v * dz, away = (dx * v - dz * u) * sign
      if (along > -0.03 && along < 1.03 && away > 0 && away < depth) return true
    }
  }
  return false
}
export function bed(x, z, h) {
  const cell = grid.get(key(x, z))
  if (!cell) return h
  let best = 10,
    height = h
  for (const { p, a, b, inv, slope } of cell) {
    const dx = x - p.x,
      dz = z - p.z
    const t = Math.max(0, Math.min(1, (dx * a + dz * b) * inv))
    const r = (dx - a * t) ** 2 + (dz - b * t) ** 2
    if (r < best) {
      best = r
      height = p.y + slope * t
    }
  }
  const stops = platforms.get(key(x, z))
  if (stops && best > 1.7) {
    for (const { p, dx, dz, dy, sign, i, d } of stops) {
      const u = x - p.x,
        v = z - p.z
      const along = u * dx + v * dz
      if (along < -0.03 || along > 1.03) continue
      const away = (dx * v - dz * u) * sign
      const width = i >= 7 ? 3.23 : i === 3 ? 3.5 : 4.85
      if (away < 1.35 || away > width) continue
      const ramp = Math.min(
        1,
        (away - 1.35) * 2,
        (width - away) * (i >= 7 ? 4 : 1.14),
        Math.max(0, lengths[i] / 2 - Math.abs(d + along)) * 0.5,
      )
      return h + ramp * (p.y + dy * along + (i === 3 || i === 5 ? 0.186 : 0.316) - h)
    }
  }
  const weight = Math.min(1, Math.max(0, (Math.sqrt(best) - 1.12) / 1.87))
  return height + (h - height) * weight * weight * (3 - 2 * weight)
}
