import { atFlight, walkHub } from './hub.js'
import { detour, gap } from './streetNavigation.js'
import { mix, vec } from './utils.js'

// The same questions as streetNavigation answers, asked below the platforms.
export function underNavigation(t) {
  const probe = { p: vec(), tunnel: t }
  function stand(x, z) {
    probe.tunnel = t
    probe.p.set(x, 0, z)
    const y = walkHub(probe)
    if (y == null || Math.hypot(probe.p.x - x, probe.p.z - z) > 0.01) return null
    return vec(x, y + 0.018, z)
  }
  // The nearest point inside the passage.
  function spawn(place) {
    probe.tunnel = t
    probe.p.set(place.x, 0, place.z)
    const y = walkHub(probe)
    return y == null ? null : vec(probe.p.x, y + 0.018, probe.p.z)
  }
  function release(p) {
    const q = spawn(p)
    if (q) p.copy(q)
  }
  function clear(a, b, step, level) {
    const n = Math.max(1, Math.ceil(gap(a, b) / step))
    for (let i = 1; i < n; i++) {
      const x = mix(a.x, b.x, i / n), z = mix(a.z, b.z, i / n)
      if (level) {
        // Low obstacles do not hide anybody, walls and corners do.
        probe.tunnel = t
        probe.p.set(x, 0, z)
        probe.radius = 0.05
        const y = walkHub(probe)
        const off = Math.hypot(probe.p.x - x, probe.p.z - z)
        probe.radius = undefined
        if (y == null || off > 0.62) return false
      } else if (!stand(x, z)) return false
    }
    return true
  }
  return {
    spawn,
    release,
    sight: (a, b) => clear(a, b, 0.5, true),
    walk: (a, b) => !!stand(b.x, b.z) && clear(a, b, 0.3, false),
    move(p, dx, dz) {
      const q = stand(p.x + dx, p.z + dz)
      if (!q || Math.abs(q.y - p.y) > 0.4) return false
      p.copy(q)
      return true
    },
    route: (a, b) => detour(a.clone(), b.clone(), stand, (from, to) => clear(from, to, 0.3, false)),
  }
}
// Both sides of every stair mouth. Pursuers change the level here.
export function mouths(t) {
  return t.flights.map((f) => {
    const side = f.w > 4.2 ? f.w / 4 : 0
    return { out: atFlight(f, side, f.d + 0.6), in: atFlight(f, side, f.d - 0.45), f }
  })
}
export const floorOf = (t) => {
  const probe = { p: vec(), tunnel: t }
  return (x, z) => {
    probe.tunnel = t
    probe.p.set(x, 0, z)
    return walkHub(probe) ?? t.y
  }
}
