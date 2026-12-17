import { routes } from './timetable.js'

// Chainage in horizontal metres. The tunnel and the surface are separate
// levels. Never snap a pedestrian on top of the hill down to the track.
export const south = 591,
  north = 1313
export const mouths = [
  [south, 1],
  [north, -1],
]
const route = routes[0]
export const portalStarts = mouths.map(([d, sign]) => {
  const p = route.at(d - sign * 12),
    q = route.at(d)
  const yaw = Math.atan2(q.x - p.x, p.z - q.z)
  return {
    label: 'Ruckhalde · ' + (sign === 1 ? 'Südportal' : 'Nordportal'),
    x: p.x + 1.62 * Math.cos(yaw),
    z: p.z + 1.62 * Math.sin(yaw),
    yaw,
    pitch: 0.04,
  }
})
const key = (x, z) => Math.floor(x / 12) * 16384 + Math.floor(z / 12)
const sectors = new Map()
for (let d = south - 22; d < north + 22; d++) {
  const a = route.at(d),
    b = route.at(d + 1)
  const dx = b.x - a.x,
    dz = b.z - a.z,
    len = Math.hypot(dx, dz)
  const edge = { d, a, ux: dx / len, uz: dz / len, len, dy: b.y - a.y }
  for (const x of [-12, 0, 12])
    for (const z of [-12, 0, 12]) {
      const id = key(a.x + x, a.z + z)
      if (!sectors.has(id)) sectors.set(id, [])
      sectors.get(id).push(edge)
    }
}
export function passage(x, z) {
  let best = 49,
    edge,
    t
  for (const e of sectors.get(key(x, z)) || []) {
    const u = x - e.a.x,
      v = z - e.a.z
    const s = Math.max(0, Math.min(e.len, u * e.ux + v * e.uz))
    const dist = (u - e.ux * s) ** 2 + (v - e.uz * s) ** 2
    if (dist < best) {
      edge = e
      t = s
      best = dist
    }
  }
  if (!edge) return null
  const { a, ux, uz, len, dy, d } = edge
  const chain = d + t / len
  return {
    y: a.y + (dy * t) / len,
    side: (z - a.z) * ux - (x - a.x) * uz,
    ux,
    uz,
    depth: Math.min(chain - south, north - chain),
  }
}
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
export function portalGrade(x, z, h) {
  if (x < -1260 || x > -640 || z < 1110 || z > 1435) return h
  const p = passage(x, z)
  if (!p || p.depth > 9 || p.depth <= -21) return h
  const cross = Math.abs(p.side)
  const blend = smooth((p.depth + 21) / 10) * (1 - smooth((cross - 2.3) / 2.8))
  // The surface rises INSIDE the concrete portal. The shader cuts just
  // that return face. Retain a continuous walkable roof above the liner.
  const roof = Math.max(h, p.y + 6.12)
  const target = p.y - 0.015 + (roof - p.y + 0.015) * smooth((p.depth - 0.35) / 2.1)
  return h + (target - h) * blend
}
export const portalCut = mouths
  .map(([d, sign]) => {
    const a = route.at(d),
      b = route.at(d + sign)
    const angle = Math.atan2(b.z - a.z, b.x - a.x)
    const c = Math.cos(angle).toFixed(8),
      s = Math.sin(angle).toFixed(8)
    return `{
    vec2 offset=world-vec2(${a.x.toFixed(4)},${a.z.toFixed(4)});
    float along=dot(offset,vec2(${c},${s}));
    if(along>-.22 && along<3.2 && abs(dot(offset,vec2(-(${s}),${c})))<2.125) discard;
  }`
  })
  .join('\n')

// Only enter through an open end and only at rail level. Slide along
// the inner wall, retaining longitudinal speed in the curved sections.
export function walkBore(player) {
  const { p, v } = player
  const q = passage(p.x, p.z)
  if (!q || q.depth < -0.85) {
    player.bore = false
    return null
  }
  if (!player.bore && p.y > q.y + 4.8 && q.depth < 7.8 && Math.abs(q.side) < 2.76) {
    // Stay above the concrete portal when approaching from uphill.
    return Math.max(q.y + 6.96, player.land.ground(p.x, p.z))
  }
  if (!player.bore && (q.depth > 0.65 || Math.abs(p.y - q.y) > 1.25 || Math.abs(q.side) > 1.98)) return null
  player.bore = true
  const shift = q.side - Math.max(-1.67, Math.min(1.67, q.side))
  if (shift) {
    p.x += shift * q.uz
    p.z -= shift * q.ux
    const speed = v.z * q.ux - v.x * q.uz
    if (speed * shift > 0) {
      v.x += speed * q.uz
      v.z -= speed * q.ux
    }
  }
  return q.y + 0.015 + 0.05 * smooth((Math.abs(q.side) - 1.14) / 0.24)
}
export function inBore(p) {
  const q = passage(p.x, p.z)
  return !!q && q.depth >= 0 && Math.abs(q.side) < 2.2 && Math.abs(p.y - q.y) < 4.7
}
