import { angleDelta, clamp, vec } from './utils.js'
import { ends } from './timetable.js'
import { aisle } from './passenger.js'
import { centres } from './seats.js'

const floor = 0.435
const rising = 0.75
// The moving floor of a tram. Everybody on board has a place p.at = { s, z } along
// the aisle, and the position in the city follows from it in every step.
export function deck(cars) {
  const index = (s) => clamp(ends.findIndex((x) => x > s) - 1, 0, 5)
  function at(s, z, y = floor) {
    const i = index(s)
    return cars[i].body.localToWorld(vec(s - centres[i], y, z))
  }
  function local(p) {
    let best = null, over = Infinity
    for (const [i, { body, half }] of cars.entries()) {
      const q = body.worldToLocal(vec(p.x, p.y, p.z))
      const d = Math.abs(q.x) - half
      if (d < over) {
        over = d
        best = { s: centres[i] + q.x, z: q.z }
      }
    }
    return best
  }
  const turn = (s) => cars[index(s)].body.rotation.y
  const inside = (s) => s > ends[0] + 1.3 && s < ends.at(-1) - 1.3
  const self = {
    at,
    local,
    put(p, s, z) {
      p.copy(at(s, z))
      p.at = { s, z }
      return p
    },
    // Facing along the tram, dir 1 towards growing s.
    facing: (s, dir) => turn(s) + (dir * Math.PI) / 2,
    // Moves somebody along with the tram. Returns true while they only sit or stand there.
    settle(a, dt) {
      const { at: place } = a.p
      a.p.copy(at(place.s, place.z))
      const now = turn(place.s)
      a.yaw += angleDelta(a.bend ?? now, now)
      a.bend = now
      if (!a.health) return false
      if (a.calm) return true
      if (a.turning > 0) {
        a.turning -= dt
        a.yaw += (Math.PI / 1.3) * dt
        return true
      }
      if (!(a.sit > 0)) return false
      a.sit = Math.max(0, a.sit - dt / rising)
      place.z += (Math.sign(place.z) * 0.1 - place.z) * Math.min(1, (dt / rising) * 2.4)
      return true
    },
    // The same interface as streetNavigation, for a straight aisle without corners.
    move(p, dx, dz) {
      const q = local({ x: p.x + dx, y: p.y, z: p.z + dz })
      const s = clamp(q.s, ends[0] + 1.3, ends.at(-1) - 1.3), w = aisle(s)
      p.at = { s, z: clamp(q.z, -w, w) }
      p.copy(at(s, p.at.z))
      return true
    },
    sight: () => true,
    walk(a, b) {
      const { s, z } = local(b)
      return inside(s) && Math.abs(z) < 0.6
    },
    release() {},
    *route(a, b) {
      return [b]
    },
    // How far the player gets before somebody stands in the way.
    blocked(guests, from, to) {
      for (const a of guests) {
        if (!a.health || a.sit > 0.4 || !a.p.at) continue
        const { s } = a.p.at
        if (Math.abs(to - s) < 0.95 && Math.abs(to - s) < Math.abs(from - s)) return from
      }
      return to
    },
  }
  return self
}
