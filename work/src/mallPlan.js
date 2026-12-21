import { arena, here, point, shop } from './arenaPlan.js'

// Retail units in walking order from the west. Setbacks and bay widths
// estimated from the oblique public centre plans, in metres.
export const height = 4.65
export const doors = [
  { name: 'Süd', x: 10, z: 66, dx: 0, dz: 1 },
  { name: 'West', x: -116, z: 0, dx: -1, dz: 0 },
]
export const belts = [
  { top: 0, start: 15, end: 39 },
  { top: -1, start: 44, end: 68 },
]
export const layouts = {
  0: {
    left: -116,
    right: 90,
    rows: [
      [
        -1,
        -107,
        [
          ['FCSG Fanshop', 17, 'sport'],
          ['Anouk', 10],
          ['Sunrise', 8, 'phone'],
          ['Sushima', 7, 'cafe'],
          ['C&A', 42],
          ['Jack & Jones', 11],
          ['Hunkemöller', 9],
          ['Tally Weijl', 11],
          ['Beldona', 9],
          ['Frauenherzen', 8],
          ['Swisscom', 9, 'phone'],
          ['WE Fashion', 12],
          ['Pandora', 7, 'gems'],
          ['TUI Reisecenter', 6, 'phone'],
          ['ZolliBolli', 15, 'toys'],
          ['Lolipop', 7, 'sweet'],
          ['Tom Tailor', 9],
        ],
      ],
      [
        1,
        -112,
        [
          ['Spiga', 17, 'cafe'],
          ['New Yorker', 26],
          ['Kafi Schatz', 10, 'cafe'],
          ['ETAM', 10],
          ['Zara', 43],
          ['Only', 10],
        ],
      ],
      [
        1,
        14,
        [
          ['Vero Moda', 10],
          ['Douglas', 10, 'beauty'],
          ['CHRIST', 8, 'gems'],
          ['H&M', 23],
          ['Mango', 15],
          ['Miramira', 9, 'gems'],
        ],
      ],
    ],
  },
  '-1': {
    left: -67,
    right: 96,
    rows: [
      [
        -1,
        -67,
        [
          ['Coop', 43, 'food'],
          ['Müller', 27, 'beauty'],
          ['Textilreinigung', 6, 'service'],
          ['Coop Vitality', 10, 'beauty'],
          ['Snipes', 10, 'sport'],
          ['Frauenwerk', 8, 'service'],
          ['Visilab', 7, 'gems'],
          ['Ochsner Shoes', 10, 'shoes'],
          ['Import Parfumerie', 9, 'beauty'],
          ['Street One', 10],
          ['Ochsner Sport', 23, 'sport'],
        ],
      ],
      [
        1,
        -58,
        [
          ['ALDI', 58, 'food'],
          ['Männerwerk', 12, 'service'],
          ['Läderach', 7, 'sweet'],
          ['k kiosk', 7, 'books'],
          ['Interdiscount', 11, 'tech'],
          ['Orell Füssli', 11, 'books'],
          ['H&M', 15],
          ['Calzedonia', 7],
          ['Bäckerei Kuhn', 7, 'cafe'],
          ['Dosenbach', 18, 'shoes'],
        ],
      ],
    ],
  },
  '-2': {
    left: 31,
    right: 84,
    rows: [
      [
        -1,
        42,
        [
          ['Salt', 9, 'phone'],
          ['mobilezone', 8, 'phone'],
          ['yallo', 8, 'phone'],
          ['PiiNK', 12],
        ],
      ],
      [
        1,
        41,
        [
          ['Boxhunt', 10, 'tech'],
          ['Hairstylist Pierre', 10, 'service'],
          ['Revendo', 8, 'tech'],
          ['The Nail Shop', 11, 'service'],
        ],
      ],
    ],
  },
}
export const span = 9
// Side units off the southern entrance aisle, facing east/west.
export const branches = [
  [-1, 21, 34, 'Bäckerei Kuhn', 'cafe'],
  [-1, 34, 43, 'Dolce Vita', 'sweet'],
  [1, 29, 40, 'Jeansunion', 'fashion'],
  [1, 40, 62, 'Coop Restaurant', 'cafe'],
]
export function mallDoor(player) {
  if (player.ride || player.school || player.tunnel || player.bore) return
  const a = player.mall
  if (a && a.rise !== 0) return
  const p = a ? { u: a.x, v: a.z } : here(player.p.x, player.p.z)
  if (!p || (!a && Math.abs(player.p.y - shop.level) > 1.4)) return
  return doors.find((d) => {
    const x = p.u - d.x,
      z = p.v - d.z,
      s = x * d.dx + z * d.dz
    return Math.abs(x * d.dz - z * d.dx) < 2.62 && (a ? s < 0 && s > -2.45 : s > 0 && s < 5.1)
  })
}
export function enterMall(player, door, mall) {
  const entering = !player.mall
  const dist = entering ? -2.64 : 4.3
  const x = door.x + dist * door.dx,
    z = door.z + dist * door.dz
  const target = point(x, z, Math.atan2(-door.dx, door.dz) + (entering ? 0 : Math.PI))
  player.mall = entering ? { x, z, levels: mall.load(), floor: 0, rise: 0 } : null
  player.yaw = target.yaw
  player.pitch = -0.035
  player.p.set(target.x, shop.level + 0.018, target.z)
  player.eyeY = player.p.y
  player.grounded = true
  player.v.setScalar(0)
  player.clear()
}
export function mallLabel(a) {
  const place = a.levels[a.floor].rooms.find((r) => a.x > r.left && a.x < r.right && a.z > r.lo && a.z < r.hi)
  return (
    'Shopping Arena · ' +
    (a.floor ? -a.floor + '. UG' : 'EG') +
    ' · ' +
    (a.belt ? 'Rollband' : place?.name || (a.z > span ? 'Südpassage' : 'Mall'))
  )
}
function axis(a, x, z) {
  const plan = a.levels[a.floor]
  const belt = belts.find(
    (b) =>
      x > b.start &&
      x < b.end &&
      Math.abs(z) < 3.55 &&
      (a.belt === b || a.floor === b.top || a.floor === b.top - 1),
  )
  if (belt) {
    const rise = belt.top - (x - belt.start) / (belt.end - belt.start)
    if (Math.abs(a.rise - rise) > 0.015 || Math.abs(Math.abs(z) - 2.13) > 0.93) return
    a.belt = belt
    a.rise = rise
  } else {
    if (a.belt && (Math.abs(a.rise - a.floor) > 0.015 || (x > a.belt.start && x < a.belt.end))) return
    if (!plan.areas.some(([l, r, b, t]) => x >= l && x <= r && z >= b && z <= t)) return
    if (plan.solids.some(([u, v, w, d]) => Math.abs(u - x) < w / 2 + 0.25 && Math.abs(v - z) < d / 2 + 0.25))
      return
    a.belt = null
    a.rise = a.floor
  }
  a.x = x
  a.z = z
  a.floor = Math.round(a.rise)
}
export function walkMall(a, dx, dz) {
  axis(a, a.x + dx, a.z)
  axis(a, a.x, a.z + dz)
}
const c = Math.cos(arena.angle),
  s = Math.sin(arena.angle)
export function mallStep(player, dt) {
  const { mall: a, v, p } = player,
    x = a.x,
    z = a.z
  walkMall(a, (c * v.x - s * v.z) * dt, (s * v.x + c * v.z) * dt)
  const at = point(a.x, a.z)
  p.set(at.x, shop.level + a.rise * height + 0.018, at.z)
  v.set((c * (a.x - x) + s * (a.z - z)) / dt, 0, (-s * (a.x - x) + c * (a.z - z)) / dt)
  player.grounded = true
}
// Puts the player on the ground floor, for a mission that starts over.
export function standInMall(player, x, z, look) {
  const at = point(x, z, look)
  Object.assign(player.mall, { x, z, floor: 0, rise: 0, belt: null })
  player.p.set(at.x, shop.level + 0.018, at.z)
  player.eyeY = player.p.y
  player.yaw = at.yaw
  player.v.setScalar(0)
  player.clear()
}
