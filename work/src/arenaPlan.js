// SwissBUILDINGS3D 9385. Local +x points towards the east goal (+24.2° in plan).
export const arena = { x: -5296, z: 1889, angle: 0.423, level: 8.84 }
const c = Math.cos(arena.angle),
  s = Math.sin(arena.angle)
export function point(u, v, look = 0, pitch = 0.04) {
  return { x: arena.x + c * u + s * v, z: arena.z - s * u + c * v, yaw: look - arena.angle, pitch }
}
export function here(x, z) {
  const a = x - arena.x,
    b = z - arena.z
  if (Math.abs(a) > 196 || Math.abs(b) > 155) return null
  return { u: c * a - s * b, v: s * a + c * b }
}
export const shop = { x: -99, z: 32.5, angle: -0.445, level: 2.53 }
const f = Math.cos(shop.angle),
  g = Math.sin(shop.angle)
export function front(u, v) {
  return { x: (u - shop.x) * f - (v - shop.z) * g, z: (u - shop.x) * g + (v - shop.z) * f }
}
export const arenaPlaces = [
  { label: 'Berit Sitterstadion', ...point(-96, 0, Math.PI / 2, 0.16), radius: 22 },
  {
    label: 'Shopping Arena',
    ...point(10, 81, 0, 0.109),
    radius: 24,
  },
]
export const stadiumRadius = (u, v) =>
  Math.hypot(Math.max(Math.abs(u) - 52, 0), Math.max(Math.abs(v) - 33, 0))
export const rowDepth = 0.79,
  rowRise = 0.504,
  rows = 28
export const stairLength = 14,
  stairWidth = 4.5
export const bank = (u, v) => Math.max(u - 90, -116 - u, v - 66, -66 - v, front(u, v).z)
export function arenaGround(x, z, y) {
  const q = here(x, z)
  if (!q) return y
  const { u, v } = q
  const d = front(u, v)
  // Level the south threshold below the stadium platform.
  const entrance = Math.max(Math.abs(u-10)-11, Math.abs(v-72)-7)
  if(entrance < 4) return 2.49 + (y-2.49)*Math.max(0,entrance)/4
  // Keep the entrance clear of the elevation raster of the original solid.
  const t = Math.min(1, Math.max(0, Math.max(bank(u, v) - 2, 0) / 5))
  const h = (Math.abs(d.x) < 68 && d.z > -22) || u < -112 ? 2.48 : Math.min(7.7, y)
  const target = Math.abs(d.x) < 70 && d.z >= -18 ? Math.min(1, Math.max(0, (d.z - 7) / 8)) : t
  return h + (y - h) * target
}
// null is open street. Infinity marks inaccessible parts of the stand and shops.
export function deckAt(x, z) {
  const q = here(x, z)
  if (!q) return null
  const { u, v } = q,
    d = front(u, v)
  if (d.x >= -18 && d.x <= 69 && d.z <= 1.59 && d.z >= -stairLength) {
    if (Math.abs(d.x) < stairWidth - 0.28)
      return shop.level + Math.max(0, -d.z / stairLength) * (arena.level - shop.level)
    if (d.z > 0) return d.z < 1.58 ? Infinity : shop.level
    if (d.z > -0.42 || Math.abs(d.x) < stairWidth + 0.35) return Infinity
  }
  if (bank(u, v) > 0) return null
  const a = Math.abs(u),
    b = Math.abs(v),
    r = stadiumRadius(u, v)
  if (r < 6.65) {
    if (v < -37.15 && v > -39.7 && a > 6.6 && a < 19.4) return Infinity
    if ((Math.abs(a - 52.5) < 0.29 && Math.abs(b - 3.66) < 0.29) || (a > 52.6 && a < 54.9 && b < 3.9))
      return Infinity
    return arena.level
  }
  if (r > 31.45) return arena.level
  // Four open ground-level portals. Stair aisles start on the pitch apron.
  const long = b > 33,
    along = long ? a : b
  if (along < 2.45) return arena.level
  if (v < -51.3) return Infinity // beneath the northern hospitality suites
  if (Math.abs(along - (long ? 26 : 17)) < 0.95 && r < 7 + rows * rowDepth) {
    return arena.level + Math.max(0, ((r - 7) * rowRise) / rowDepth)
  }
  return Infinity
}
export function stadiumWalk(p, ox, oz, ground) {
  if (Math.abs(p.x - arena.x) > 197 || Math.abs(p.z - arena.z) > 156) return null
  const prev = deckAt(ox, oz)
  const valid = (x, z) => {
    const next = deckAt(x, z)
    if (next === Infinity) return false
    if (next === prev) return true
    return Math.abs((next ?? ground(x, z)) - (prev ?? ground(ox, oz))) < 0.65
  }
  if (!valid(p.x, p.z)) {
    if (valid(p.x, oz)) p.z = oz
    else if (valid(ox, p.z)) p.x = ox
    else {
      p.x = ox
      p.z = oz
    }
  }
  return deckAt(p.x, p.z)
}
export function arenaAir(p) {
  const q = here(p.x, p.z)
  if (!q) return null
  const { u, v } = q,
    d = front(u, v)
  const r = stadiumRadius(u, v)
  const cover = (Math.abs(u-10)<11 && v>66 && v<70) ||
    (r > 6.6 && r < 31.4) ||
    (u < -99 && u > -140 && v > -60 && v < 15) ||
    (d.x > -18 && d.x < 70 && d.z < 3.5 && d.z > -0.4)
  const fade = Math.min(1, Math.max(0, (r - 31) / (u < -90 ? 92 : 49)))
  return { cover, density: 0.0086 + 0.0354 * fade * fade * (3 - 2 * fade) }
}
