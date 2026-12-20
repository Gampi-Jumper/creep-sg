import data from '../assets/railway.json' with { type: 'json' }
export const stopNames = data.names
export const sections = data.sections.map((d) => {
  let x = 0,
    y = 0,
    z = 0
  const pts = []
  for (let i = 0; i < d.length; i += 3)
    pts.push({ x: (x += d[i]) / 100, y: (y += d[i + 1]) / 100, z: (z += d[i + 2]) / 100 })
  return pts
})
// Endpoints of the six rigid bodies, in metres from the central coupling.
export const ends = [-26.331, -15.77, -10.54, 0, 10.54, 15.77, 26.331]
// Door centres in the local X axis of each rigid body.
export const doorAt = [1.35, null, 2.03, -2.03, null, -1.35]
export const period = 420
export const dest = (side, line) => (side ? (line ? 'Teufen' : 'Appenzell') : 'Trogen')
export function nextStop(side, time) {
  return side ? times.findLastIndex(([a, b]) => time < -b) : times.findIndex(([a]) => time < a)
}
// Seconds until a waiting tram leaves the stop.
export function remaining(run) {
  const [a, b] = times[run.stop]
  return (run.side ? -a : b) - run.time
}
export function doorReady(run) {
  return run.stop >= 0 && !(run.speed > 0) && run.doors >= 0.98 && remaining(run) > 3
}
// Eastbound arrival/departure in seconds relative to the crossing at Güterbahnhof.
// Westbound trains follow the mirrored timings on their own track.
export const times = [
  [-139, -123],
  [-12, 12],
  [92, 124],
  [235, 256],
  [310, 329],
  [410, 430],
  [485, 505],
  [617, 643],
  [826, 854],
]
function path(side) {
  const points = [],
    distances = []
  let length = 0
  for (const i of [0, 1 + side, 3, 4 + side, 6, 7 + side, 9, 10 + side, 12]) {
    for (const p of sections[i]) {
      const q = points.at(-1)
      if (q) {
        const d = Math.hypot(p.x - q.x, p.z - q.z)
        if (d < 0.12) continue
        length += d
      }
      distances.push(length)
      points.push(p)
    }
  }
  function at(s) {
    let lo = 0,
      hi = points.length - 1
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1
      if (distances[m] > s) hi = m
      else lo = m
    }
    const f = (s - distances[lo]) / (distances[hi] - distances[lo])
    const a = points[lo],
      b = points[hi]
    return { x: a.x + f * (b.x - a.x), y: a.y + f * (b.y - a.y), z: a.z + f * (b.z - a.z) }
  }
  const stops = data.stops[side]
  const bounds = [0, ...stops, length]
  const legs = []
  for (let i = 0; i < bounds.length - 1; i++) {
    const a = bounds[i],
      b = bounds[i + 1],
      n = Math.ceil(b - a),
      step = (b - a) / n
    const start = i ? times[i - 1][1] : -195,
      end = i < times.length ? times[i][0] : 1002
    const v = [],
      t = [0]
    // Curvature limits speed; two passes account for braking before bends and stops.
    for (let j = 0; j <= n; j++) {
      const s = a + j * step,
        p = at(s - 6),
        q = at(s),
        r = at(s + 6)
      const bend = Math.hypot(p.x + r.x - 2 * q.x, p.z + r.z - 2 * q.z)
      v.push(
        Math.min(
          [15, 16, 14, 10.5, 10.5, 13.8, 15, 16.5, 16.5, 16.5][i],
          Math.sqrt(34 / Math.max(0.01, bend)),
        ),
      )
    }
    if (i) v[0] = 0
    if (i < times.length) v[n] = 0
    for (let j = 1; j <= n; j++) v[j] = Math.min(v[j], Math.sqrt(v[j - 1] ** 2 + 2.04 * step))
    for (let j = n - 1; j >= 0; j--) v[j] = Math.min(v[j], Math.sqrt(v[j + 1] ** 2 + 2.04 * step))
    for (let j = 1; j <= n; j++) t.push(t[j - 1] + (2 * step) / (v[j] + v[j - 1]))
    legs.push({ start, end, a, step, t, v, scale: t[n] / (end - start) })
  }
  function sample(clock) {
    const time = side ? -clock : clock
    if (time < legs[0].start || time > legs.at(-1).end) return null
    const stop = times.findIndex(([a, b]) => time >= a && time <= b)
    if (stop >= 0) {
      const [a, b] = times[stop]
      const d = Math.max(0, Math.min(1, (Math.min(time - a, b - time) - 1) / 1.7))
      return { s: stops[stop], speed: 0, stop, doors: d * d * (3 - 2 * d) }
    }
    const { start, a, step, t, v, scale } = legs.find((l) => l.end >= time)
    const u = (time - start) * scale
    let j = 0,
      k = t.length - 1
    while (k - j > 1) {
      const m = (k + j) >> 1
      if (t[m] > u) k = m
      else j = m
    }
    const speed = v[j] + ((v[k] - v[j]) * (u - t[j])) / (t[k] - t[j])
    return {
      s: a + j * step + ((v[j] + speed) * (u - t[j])) / 2,
      speed: speed * scale,
      stop: -1,
      doors: 0,
    }
  }
  return { at, stops, length, sample, dir: side ? -1 : 1 }
}
export const routes = [path(0), path(1)]

// Platform side in the common Riethüsli → Schwarzer Bären reference frame.
// Double track at street stops, shared platforms at the passing loops.
export function platformSide(i, side) {
  if (i === 0 || i === 6) return -1
  if (i === 7 || i === 8) return side ? 1 : -1
  return side ? -1 : 1
}
export function services(now) {
  const active = []
  for (const [side, route] of routes.entries()) {
    const first = Math.ceil((now - (side ? 195 : 1002)) / period)
    const last = Math.floor((now + (side ? 1002 : 195)) / period)
    for (let n = first; n <= last; n++) {
      const time = now - n * period
      const state = route.sample(time)
      if (!state) continue
      const { x, y, z } = route.at(state.s)
      active.push({
        ...state,
        service: n,
        next: nextStop(side, time),
        x,
        y,
        z,
        side,
        line: Math.abs(n % 2),
        platform: platformSide(state.stop, side),
        time,
      })
    }
  }
  return active
}
