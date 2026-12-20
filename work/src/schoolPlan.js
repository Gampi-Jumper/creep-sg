import { gbs, viewpoint, schoolOrigin, schoolDoors, schoolXY } from './venuePlan.js'

// Existing plans and sections, pp. 23–24 of the cantonal programme (2021).
// Coordinates registered on the 42 m long street frontage. Local +X is west.
export const height = 3.55
export const levels = [-1, 0, 1, 2, 3, 4, 5]
export const flights = [
  { start: 1.65, dir: 1, z: -10.94, top: 5 },
  { start: -4.55, dir: -1, z: -10.94, top: 5 },
  { start: 38.55, dir: 1, z: -38.73, top: 2 },
]
export const run = 7.16,
  halfWidth = 1.11,
  tread = 0.29,
  steps = 9
export const levelName = (n) => (n === 0 ? 'EG' : n < 0 ? '1. UG' : n + '. OG')
export const localPoint = (p) => schoolXY(p.x, p.z)
export function schoolDoor(player) {
  if (player.ride || player.tunnel || player.bore) return
  const a = player.school
  if (
    a
      ? a.rise !== 0
      : Math.abs(player.p.y - schoolOrigin) > 1.4 ||
        Math.abs(player.p.x - gbs.x) > 90 ||
        Math.abs(player.p.z - gbs.z) > 90
  )
    return
  const { x, z } = a || localPoint(player.p)
  return schoolDoors.find((door) => {
    const along = door.dx * (x - door.x) + door.dz * (z - door.z)
    const across = door.dx * (z - door.z) - door.dz * (x - door.x)
    return (
      Math.abs(across) < door.width / 2 + 0.27 && (a ? along < 0 && along > -2.3 : along > 0 && along < 3.55)
    )
  })
}
export function useDoor(player, door, plans) {
  const enter = !player.school
  const distance = enter ? -2.67 : 2.55
  const x = door.x + distance * door.dx,
    z = door.z + distance * door.dz
  const place = viewpoint(gbs, x, z, Math.atan2(-door.dx, door.dz) + (enter ? 0 : Math.PI))
  player.school = enter ? { levels: plans, x, z, floor: 0, rise: 0 } : null
  player.yaw = place.yaw
  player.pitch = -0.055
  player.p.set(place.x, schoolOrigin + 0.018, place.z)
  player.eyeY = player.p.y
  player.v.setScalar(0)
  player.grounded = true
  player.clear()
}
// Puts somebody who is in the building somewhere else on the ground floor.
export function standIn(player, x, z, look = 0) {
  const at = viewpoint(gbs, x, z, look)
  Object.assign(player.school, { x, z, floor: 0, rise: 0, stairBase: null })
  player.yaw = at.yaw
  player.pitch = -0.03
  player.p.set(at.x, schoolOrigin + 0.018, at.z)
  player.eyeY = player.p.y
  player.v.setScalar(0)
  player.clear()
}
export function schoolLabel({ x, z, floor, rise, levels }) {
  const name = levels[floor].rooms.find((r) => x > r.left && x < r.right && z > r.lo && z < r.hi)?.name
  const label =
    rise !== floor
      ? 'Treppe'
      : name ||
        (!floor && x > 8 && x < 27 && z < -31
          ? 'Verbindung'
          : !floor && z < -14
            ? 'Eingangshalle'
            : 'Mittelhalle')
  return (x > 26 ? 'Gestaltung' : 'GBS') + ' · ' + levelName(floor) + ' · ' + label
}
const r = 0.235
function flightAt(x, z) {
  return flights.find(
    (s) => Math.abs(z - s.z) < halfWidth && (x - s.start) * s.dir > 0 && (x - s.start) * s.dir < run,
  )
}
// A straight stair has a flat centre landing. Enter only at the low or
// high end. Track the enclosing storey even while walking backwards.
function advance(a, x, z) {
  const plan = a.levels[a.floor]
  const stair = flightAt(x, z)
  if (stair) {
    if (Math.abs(z - stair.z) > halfWidth - r) return
    const t = (x - stair.start) * stair.dir
    const base = a.stairBase ?? (t < run / 2 ? a.floor : a.floor - 1)
    if (base < -1 || base >= stair.top) return
    const span = tread * steps
    const f = t < span ? t / (2 * span) : t > run - span ? 1 - (run - t) / (2 * span) : 0.5
    if (Math.abs(base + f - a.rise) > 0.025) return
    a.stairBase = base
    a.rise = base + f
  } else {
    if (Math.abs(a.rise - a.floor) > 0.025) return
    if (!plan.areas.some(([l, h, b, t]) => x >= l && x <= h && z >= b && z <= t)) return
    if (plan.solids.some(([u, v, w, d]) => Math.abs(x - u) < w / 2 + r && Math.abs(z - v) < d / 2 + r)) return
    a.stairBase = null
    a.rise = a.floor
  }
  a.floor = Math.round(a.rise)
  a.x = x
  a.z = z
}
export function walkSchool(a, dx, dz) {
  advance(a, a.x + dx, a.z)
  advance(a, a.x, a.z + dz)
}
const c = Math.cos(gbs.angle),
  s = Math.sin(gbs.angle)
export function schoolStep(player, dt) {
  const { school: a, p, v } = player
  const pace = a.stairBase == null ? 1 : 0.82
  const oldX = a.x,
    oldZ = a.z
  walkSchool(a, (c * v.x - s * v.z) * dt * pace, (s * v.x + c * v.z) * dt * pace)
  const at = viewpoint(gbs, a.x, a.z)
  // Project the actual displacement back onto the two free axes.
  const vx = (a.x - oldX) / (dt * pace),
    vz = (a.z - oldZ) / (dt * pace)
  v.x = c * vx + s * vz
  v.z = -s * vx + c * vz
  p.set(at.x, schoolOrigin + a.rise * height + 0.018, at.z)
  v.y = 0
  player.grounded = true
}
