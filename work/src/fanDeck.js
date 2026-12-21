import { arena, here, point, shop, stadiumRadius } from './arenaPlan.js'
import { vec } from './utils.js'

// Floors for the crowd of „Fanmarsch“: the ground floor of the Shopping Arena and the
// pitch of the stadium. Both use the frame of the stadium, u to the east, v to the south,
// kept as p.at = { x, z }. The interface is the one of streetNavigation.
const { hypot, floor, ceil, max, abs } = Math

// Walking distances to one goal over a grid. Thirty people share them instead of
// searching thirty ways around the same column.
function grid([left, top, width, depth], size, free) {
  const cols = ceil(width / size), rows = ceil(depth / size), n = cols * rows
  const open = new Uint8Array(n)
  const cell = (x, z) => {
    const i = floor((x - left) / size), j = floor((z - top) / size)
    return i < 0 || j < 0 || i >= cols || j >= rows ? -1 : j * cols + i
  }
  const centre = (k) => ({ x: left + ((k % cols) + 0.5) * size, z: top + (floor(k / cols) + 0.5) * size })
  function survey(from = left, to = left + width) {
    const a = max(0, floor((from - left) / size)), b = Math.min(cols - 1, floor((to - left) / size))
    for (let i = a; i <= b; i++)
      for (let j = 0; j < rows; j++) open[j * cols + i] = free(left + (i + 0.5) * size, top + (j + 0.5) * size, 0.3) ? 1 : 0
  }
  survey()
  function sees(ax, az, bx, bz) {
    const steps = ceil(hypot(bx - ax, bz - az) / (size * 0.5))
    for (let i = 1; i < steps; i++) {
      const k = cell(ax + ((bx - ax) * i) / steps, az + ((bz - az) * i) / steps)
      if (k < 0 || !open[k]) return false
    }
    return true
  }
  const around = [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]]
  // The closest open cell, for a goal in front of a shelf.
  function landing(x, z) {
    const k = cell(x, z)
    if (k >= 0 && open[k]) return k
    let best = -1, near = 9
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        const m = cell(x + i * size, z + j * size), d = hypot(i, j)
        if (m >= 0 && open[m] && d < near) {
          near = d
          best = m
        }
      }
    return best
  }
  function tide() {
    const far = new Int32Array(n).fill(1e9)
    return {
      aim(x, z) {
        far.fill(1e9)
        const from = landing(x, z)
        if (from < 0) return
        const buckets = Array.from({ length: 8 }, () => [])
        far[from] = 0
        buckets[0].push(from)
        for (let d = 0, left = 1; left; d++) {
          const now = buckets[d & 7]
          while (now.length) {
            const k = now.pop(), i = k % cols, j = floor(k / cols)
            left--
            if (far[k] !== d) continue
            for (const [u, v, w] of around) {
              const x = i + u, z = j + v
              if (x < 0 || z < 0 || x >= cols || z >= rows) continue
              const m = z * cols + x
              if (!open[m] || far[m] <= d + w || (u && v && (!open[j * cols + x] || !open[z * cols + i]))) continue
              far[m] = d + w
              buckets[(d + w) & 7].push(m)
              left++
            }
          }
        }
      },
      // Metres to walk, Infinity behind a closed gate.
      far(x, z) {
        const k = landing(x, z)
        return k < 0 || far[k] > 1e8 ? Infinity : (far[k] / 5) * size
      },
      // The furthest cell of the way that can still be reached in a straight line.
      next(x, z) {
        let k = landing(x, z), best = null
        if (k < 0 || far[k] > 1e8) return null
        for (let step = 0; step < 7 && far[k]; step++) {
          const i = k % cols, j = floor(k / cols)
          let m = k
          for (const [u, v] of around) {
            const q = i + u < 0 || j + v < 0 || i + u >= cols || j + v >= rows ? k : (j + v) * cols + i + u
            if (far[q] < far[m] && !(u && v && (!open[j * cols + i + u] || !open[(j + v) * cols + i]))) m = q
          }
          if (m === k) break
          k = m
          const c = centre(k)
          if (best && !sees(x, z, c.x, c.z)) break
          best = c
        }
        return best
      },
    }
  }
  return { open, survey, sees, tide }
}

function ground({ box, size, level, free, inside, ...more }) {
  const field = grid(box, size, free)
  const chase = field.tide()
  const settleAt = (p, x, z, y = 0) => {
    const at = point(x, z)
    p.set(at.x, level + y + 0.018, at.z)
    p.at = { x, z }
    return p
  }
  const local = (p) => {
    const q = here(p.x, p.z)
    return { x: q.u, z: q.v }
  }
  function walk(a, b, r = 0.22) {
    const from = local(a), to = local(b), n = ceil(hypot(to.x - from.x, to.z - from.z) / 0.2)
    for (let i = 1; i <= n; i++) if (!free(from.x + ((to.x - from.x) * i) / n, from.z + ((to.z - from.z) * i) / n, r)) return false
    return true
  }
  const deck = {
    ...more,
    inside, free, local, walk, chase,
    survey: field.survey,
    tide: field.tide,
    sees: field.sees,
    at: (x, z, y = 0) => settleAt(vec(), x, z, y),
    put: settleAt,
    // Yaw of a figure looking along dx, dz of the frame.
    facing: (dx, dz) => Math.atan2(dx, dz) + arena.angle,
    // Straight at the player if nothing stands between, otherwise with the tide.
    path(a, b) {
      const from = local(a), to = local(b)
      if (hypot(from.x - to.x, from.z - to.z) < 1.5 || field.sees(from.x, from.z, to.x, to.z)) return [b]
      const next = chase.next(from.x, from.z)
      return next ? [deck.at(next.x, next.z)] : []
    },
    slide(p, dx, dz) {
      let { x, z } = p.at || local(p)
      const stuck = !free(x, z, 0.22), a = x, b = z
      if (stuck || free(x + dx, z, 0.22)) x += dx
      if (stuck || free(x, z + dz, 0.22)) z += dz
      settleAt(p, x, z)
      return hypot(x - a, z - b)
    },
    move(p, dx, dz) {
      const a = local(p), b = local({ x: p.x + dx, z: p.z + dz })
      p.at = a
      return deck.slide(p, b.x - a.x, b.z - a.z) > 1e-5
    },
    sight(a, b) {
      const from = local(a), to = local(b)
      return field.sees(from.x, from.z, to.x, to.z)
    },
    release() {},
    *route(a, b) {
      return deck.path(a, b)
    },
    // Whoever is calm or in the middle of a scripted move belongs to the mission.
    settle: (a) => a.health > 0 && (a.calm || !!a.scripted),
    fans: true,
  }
  return deck
}

// The ground floor as far as the southern passage, with all its shops.
export function hallFloor(plan, inside) {
  const rows = new Map(), row = (x) => floor(x / 5)
  const note = (s) => {
    const [x, , w] = s
    for (let i = row(x - w / 2 - 0.6); i <= row(x + w / 2 + 0.6); i++) rows.set(i, [...(rows.get(i) || []), s])
  }
  plan.solids.forEach(note)
  const shut = new Set()
  const free = (x, z, r) =>
    x > -115.6 && x < 19 &&
    plan.areas.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d) &&
    !rows.get(row(x))?.some(([u, v, w, d]) => abs(x - u) < w / 2 + r && abs(z - v) < d / 2 + r) &&
    ![...shut].some((u) => abs(x - u) < 0.2 + r)
  const deck = ground({ box: [-116, -31, 135, 61], size: 0.9, level: shop.level, free, inside, room: true, mall: true })
  return Object.assign(deck, {
    // A fire door across the whole hall.
    bar(u, on) {
      if (on) shut.add(u)
      else shut.delete(u)
      deck.survey(u - 1.4, u + 1.4)
    },
  })
}

// The shutter in the tunnel of the players, below the main stand.
export const tunnel = { gate: -47, half: 2.3, end: -63.6, mouth: -39.2 }
const portal = (across, r, half) => abs(across) < half - r
export function pitchFloor(inside, open = () => false) {
  const free = (u, v, r) => {
    const out = stadiumRadius(u, v)
    if (out > 6.35 - r) {
      if (v < 0 && portal(u, r, tunnel.half) && v > tunnel.end) return open(v)
      // Everybody comes from Sektor D in the west.
      return u < 0 && portal(v, r, 2.35) && u > -76
    }
    if (v < -36.8 + r && abs(u) > 6.2 - r && abs(u) < 19.8 + r) return false
    return !(abs(u) > 52.2 - r && abs(u) < 55 + r && abs(v) < 3.95 + r)
  }
  return ground({ box: [-77, -65, 137, 106], size: 1, level: arena.level, free, inside, slim: true })
}
