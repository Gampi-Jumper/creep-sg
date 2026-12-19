import { vec, mix } from './utils.js'
import { pod } from './awakening.js'
import { walkingHeight } from './districts.js'
import { local, tunnels } from './hub.js'

export const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

// Search only where a walker needs a detour. Yield between small batches so
// concave building footprints don't block the render loop.
export function* detour(start, goal, stand, walk) {
  const cell = 0.78
  const cache = new Map(),
    open = []
  function node(i, j) {
    const id = i * 65536 + j
    if (!cache.has(id)) {
      const p = stand(start.x + i * cell, start.z + j * cell)
      cache.set(id, p ? { i, j, p, g: Infinity } : null)
    }
    return cache.get(id)
  }
  const root = node(0, 0)
  if (!root) return []
  root.g = 0
  root.cost = 0
  open.push(root)
  let best = root
  for (let count = 0; open.length && count < 400; count++) {
    if (count % 10 === 9) yield
    let ix = 0
    for (let k = 1; k < open.length; k++) if (open[k].cost < open[ix].cost) ix = k
    const cur = open.splice(ix, 1)[0]
    cur.closed = true
    const d = gap(cur.p, goal)
    if (d < gap(best.p, goal)) best = cur
    if (d <= 0.57 || (d < 3 && walk(cur.p, goal))) {
      best = cur
      break
    }
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        if (!i && !j) continue
        const v = node(cur.i + i, cur.j + j)
        if (!v || v.closed) continue
        const g = cur.g + cell * Math.hypot(i, j) + Math.abs(cur.p.y - v.p.y) * 0.65
        if (v.g <= g) continue
        if (i && j && (!node(cur.i + i, cur.j) || !node(cur.i, cur.j + j))) continue
        if (!walk(cur.p, v.p)) continue
        if (!Number.isFinite(v.g)) open.push(v)
        v.parent = cur
        v.g = g
        v.cost = g + 1.14 * gap(v.p, goal)
      }
  }
  const result = []
  if (gap(best.p, goal) < 3 && walk(best.p, goal)) result.push(goal)
  for (let c = best; c.parent; c = c.parent) result.push(c.p)
  return result.reverse()
}

function stairs(x, z) {
  if (x > -390 || x < -690 || z > 272 || z < -15) return false
  const { u, v } = local(x, z)
  return tunnels.some((t) =>
    t.flights.some((f) => {
      const d = (u - f.u) * f.du + (v - f.v) * f.dv
      return d > -0.38 && d < f.d + 0.38 && Math.abs((u - f.u) * f.dv - (v - f.v) * f.du) < f.w * 0.5 + 0.36
    }),
  )
}

export function streetNavigation(player) {
  const { city, land } = player
  const zero = vec()
  function stand(x, z) {
    if (Math.hypot(x - pod.x, z - pod.z) < 5.5 || stairs(x, z) || player.water(x, z)) return null
    const floor = walkingHeight(x, z, land.ground)
    // Patrols stay on the surface, never jump onto elevated structures.
    const deck = land.spans.height(x, z, floor)
    if (deck > floor + 0.4) return null
    const y = Math.max(deck, floor) + 0.018
    const p = vec(x, y, z)
    const hit = city.collide(p, zero.setScalar(0))
    if (hit.wall || Math.hypot(p.x - x, p.z - z) > 0.005 || Math.abs(p.y - y) > 0.12) return null
    return p
  }
  // Scattered infected start on a street, pavement or path. A garden may be
  // closed off by hedges and fences on every side.
  function spawn(anchor, paved = false) {
    for (let i = 0; i < 125; i++) {
      const a = i * 2.4,
        r = 0.85 * Math.sqrt(i)
      const x = anchor.x + Math.cos(a) * r,
        z = anchor.z + Math.sin(a) * r
      if (paved && land.network.sample(x, z) < 5) continue
      const p = stand(x, z)
      if (p && city.roof(x, z) == null) return p
    }
    return paved ? spawn(anchor) : null
  }
  // Streamed details may appear around somebody who is already standing there.
  function release(p) {
    if (stand(p.x, p.z)) return
    const out = p.clone()
    city.collide(out, zero.setScalar(0))
    const free = spawn(out)
    if (free && gap(free, p) < 3) p.copy(free)
  }
  function sight(a, b) {
    const eye = a.clone()
    eye.y += 1.4
    const dir = b.clone().sub(a)
    const far = dir.length()
    if (far < 0.01) return true
    if (city.cast(eye, dir.normalize(), far)) return false
    for (let d = 0.45; d < far; d += 0.65) {
      const x = eye.x + dir.x * d,
        z = eye.z + dir.z * d
      if (land.ground(x, z) > eye.y + dir.y * d) return false
      for (const c of player.trains.bodies) {
        const dx = x - c.x,
          dz = z - c.z
        if (
          Math.abs(a.y - c.y) < 2 &&
          Math.abs(dx * c.u + dz * c.v) < c.half + 0.22 &&
          Math.abs(dz * c.u - dx * c.v) < 1.4
        )
          return false
      }
    }
    return true
  }
  function walk(a, b) {
    const n = Math.max(1, Math.ceil(gap(a, b) / 0.32))
    let last = a
    for (let i = 1; i <= n; i++) {
      const t = i / n
      const p = stand(mix(a.x, b.x, t), mix(a.z, b.z, t))
      if (!p || Math.abs(p.y - last.y) > 0.34) return false
      last = p
    }
    return Math.abs(last.y - b.y) < 0.65
  }
  function move(p, dx, dz) {
    const step = stand(p.x + dx, p.z + dz)
    if (!step || Math.abs(step.y - p.y) > 0.2) return false
    for (const c of player.trains.bodies) {
      const x = step.x - c.x,
        z = step.z - c.z
      if (
        Math.abs(step.y - c.y) < 2 &&
        Math.abs(x * c.u + z * c.v) < c.half + 0.4 &&
        Math.abs(z * c.u - x * c.v) < 1.68
      )
        return false
    }
    p.copy(step)
    return true
  }
  return { spawn, release, sight, walk, move, route: (a, b) => detour(a.clone(), b.clone(), stand, walk) }
}
