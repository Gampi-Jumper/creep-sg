import { clamp, vec } from './utils.js'
import { paces } from './infectedAttack.js'
import { gbs, schoolOrigin, schoolXY, viewpoint } from './venuePlan.js'

// The Aula on the ground floor in the local frame of the GBS, see schoolRooms.js.
// Smaller z is further to the front, where the stage with the blackboard is.
export const room = { left: -9.5, right: 5.53, front: -48.47, back: -32.09, door: [0.31, 3.16] }
export const centre = -1.98
export const rows = 11
export const rowZ = (i) => -46.32 + i * 1.136
// Nine chairs on each side of the centre aisle, j counts outwards.
export const seatAt = (i, side, j) => ({ x: centre + side * (1.03 + j * 0.607), z: rowZ(i), i, side, j })
// The gap in front of row i. Gap 11 lies behind the last row.
export const gapZ = (i) => (i <= 0 ? -47.02 : i >= rows ? -34.1 : rowZ(i) - 0.504)
export const gapOf = (z) => clamp(Math.ceil((z - rowZ(0) + 0.09) / 1.136), 0, rows)
export const aisles = [-8.82, centre, 4.86]
export const stage = 0.224
export const place = {
  // Right beside the door. The doorway and all three aisles stay free of it.
  field: { x: 4.55, z: -33.05, r: 0.9 },
  door: { x: 1.73, z: -33.36 },
  // After a failed attempt the player stands in the hall, in front of the open door.
  retry: { x: 1.73, z: -29.6 },
  projector: { x: centre, z: -47.72, w: 0.62, d: 0.5 },
  teacher: { x: centre - 1.4, z: -50.72 },
  landing: { x: centre - 1.5, z: -47.5 },
  reward: { x: centre + 2.2, z: -47.55 },
  entrance: { x: 11.6, z: -18.94 },
  // Selectod on the wall of the hall, on the way to the Aula.
  machine: { x: 8.06, z: -27 },
}
export const world = ({ x, z }, look = 0) => {
  const at = viewpoint(gbs, x, z, look, 0)
  return { x: at.x, z: at.z, yaw: at.yaw }
}
export const inAula = (a) => !!a && a.floor === 0 && a.rise === 0 && a.x > -9.6 && a.x < 5.63 && a.z < -32 && a.z > -52
const rising = 0.7

// The floor of the Aula for the infected, with the interface of streetNavigation.
// Everybody has a place p.at = { x, z } in the local frame.
export function classroom(level) {
  const near = level.solids.filter(([x, z]) => x > -10 && x < 6 && z < -31.5 && z > -52)
  function free(x, z, r) {
    const doorway = z > room.back - r && x > room.door[0] + r && x < room.door[1] - r && z < -30
    if (!doorway && (x < room.left + r || x > room.right - r || z < room.front + r || z > room.back - r)) return false
    return !near.some(([u, v, w, d]) => Math.abs(x - u) < w / 2 + r && Math.abs(z - v) < d / 2 + r)
  }
  const settleAt = (p, x, z, y = 0) => {
    const at = viewpoint(gbs, x, z)
    p.set(at.x, schoolOrigin + y + 0.018, at.z)
    p.at = { x, z }
    return p
  }
  const local = (p) => schoolXY(p.x, p.z)
  function walk(a, b, r = 0.2) {
    const from = local(a), to = local(b)
    const n = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.15)
    for (let i = 1; i <= n; i++) if (!free(from.x + ((to.x - from.x) * i) / n, from.z + ((to.z - from.z) * i) / n, r)) return false
    return true
  }
  const point = (x, z) => settleAt(vec(), x, z)
  // Along the own row to an aisle, then to the row of the goal.
  function path(a, b) {
    // Within reach nobody walks round the chairs, the arms are long enough.
    if (Math.hypot(a.x - b.x, a.z - b.z) < 1.46 || walk(a, b)) return [b]
    const from = local(a), to = local(b)
    const lane = (x) => aisles.find((u) => Math.abs(u - x) < 0.5)
    const z0 = gapZ(gapOf(from.z)), z1 = gapZ(gapOf(to.z))
    const here = lane(from.x), there = lane(to.x)
    const x = here ?? [...aisles].sort((u, v) => Math.abs(from.x - u) + Math.abs(to.x - u) - Math.abs(from.x - v) - Math.abs(to.x - v))[0]
    const way = []
    if (here == null) {
      if (Math.abs(from.z - z0) > 0.12) way.push(point(from.x, z0))
      way.push(point(x, z0))
    }
    if (Math.abs((here == null ? z0 : from.z) - z1) > 0.15) way.push(point(x, there === x ? to.z : z1))
    // From the wrong aisle the way leads through the free strip in front or behind.
    if (there != null && there !== x) way.push(point(there, z1))
    way.push(b)
    return way
  }
  return {
    room: true,
    local, free, walk, path,
    at: (x, z, y = 0) => point(x, z).setY(schoolOrigin + y + 0.018),
    put: (p, x, z, y) => settleAt(p, x, z, y),
    // Yaw of a figure looking along dx, dz of the local frame.
    facing: (dx, dz) => Math.atan2(dx, dz) + gbs.angle,
    move(p, dx, dz) {
      const a = local(p), b = schoolXY(p.x + dx, p.z + dz)
      let { x, z } = a
      // Somebody already inside an obstacle may always leave it.
      const stuck = !free(x, z, 0.2)
      if (stuck || free(b.x, z, 0.2)) x = b.x
      if (stuck || free(x, b.z, 0.2)) z = b.z
      if (Math.hypot(x - a.x, z - a.z) < 1e-5) return false
      settleAt(p, x, z)
      return true
    },
    sight: () => true,
    release() {},
    *route(a, b) {
      return path(a, b)
    },
    // Returns true while somebody sits, stands at the board, jumps or leaves.
    settle(a, dt) {
      if (!a.health) return false
      if (a.hop != null) {
        // Down from the stage with both feet.
        const k = (a.hop = Math.min(1, a.hop + dt / 0.75)), { from, to } = a.jump
        settleAt(a.p, from.x + (to.x - from.x) * k, from.z + (to.z - from.z) * k, stage * (1 - k) + 0.75 * Math.sin(Math.PI * k))
        a.p.at = { ...to }
        if (k === 1) a.hop = null
        return true
      }
      if (a.leave) {
        if (a.gone) return true
        if (a.wait > 0) {
          a.wait -= dt
          return true
        }
        if (a.sit > 0) rise(a, dt)
        else {
          const next = a.leave[0]
          const d = Math.hypot(next.x - a.p.x, next.z - a.p.z), step = Math.min(d, 2.9 * dt)
          if (d > 0.01) {
            a.yaw = Math.atan2(next.x - a.p.x, next.z - a.p.z)
            a.p.x += ((next.x - a.p.x) * step) / d
            a.p.z += ((next.z - a.p.z) * step) / d
          }
          a.pace = 2.9
          a.stride += (step * Math.PI) / paces.chase
          if (d < 0.1) a.leave.shift()
          if (!a.leave.length) a.gone = true
        }
        return true
      }
      if (a.calm) return true
      if (!(a.sit > 0)) return false
      rise(a, dt)
      return true
    },
  }
  // From the chair into the gap in front of it.
  function rise(a, dt) {
    const { x, z } = a.p.at, goal = gapZ(gapOf(z - 0.3))
    a.sit = Math.max(0, a.sit - dt / rising)
    settleAt(a.p, x, z + (goal - z) * Math.min(1, (dt / rising) * 3))
    if (!a.sit) settleAt(a.p, x, goal)
  }
}
