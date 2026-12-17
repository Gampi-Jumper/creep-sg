import { clamp, mix } from './utils.js'

// Survey frame. u runs along the platforms towards St. Fiden, v towards the post office.
export const turn = 0.888
const c = Math.cos(turn),
  s = Math.sin(turn)
export const world = (u, v) => ({ x: -540 + c * u + s * v, z: 125 - s * u + c * v })
export const local = (x, z) => ({ u: (x + 540) * c - (z - 125) * s, v: (x + 540) * s + (z - 125) * c })
// Replace closed swissBUILDINGS3D shells where there are open public passages.
export const openShells = new Set([4210, 4212, 1315, 9385])

// Each flight starts at the underground landing. The same extents drive the
// cut in the terrain, the steps, the handrails and the walkable surface.
export const tunnels = [
  {
    name: 'Unterführung Ost',
    u: 76,
    w: 9.8,
    lo: -54,
    hi: 27,
    y: 13.94,
    north: 'Rosenberg  ·  Fachhochschule',
    stairs: [
      [-54, -11.1, 6.3],
      [27, 10.25, 9.8],
    ],
    branches: [
      [-33.4, -12.3, 3.1, '6  7'],
      [-18.8, -14.2, 2.52, '4  5'],
      [-3.83, -10.3, 2.5, '2  3', 18.1],
      [-3.83, 14.7, 2.75, '2  3'],
      [14.24, -6.9, 2.49, '1', 22.8],
    ],
  },
  {
    name: 'Unterführung West',
    u: -78.25,
    w: 6.5,
    lo: -50,
    hi: 16.4,
    y: 14.02,
    north: 'Lokremise  ·  Lagerstrasse',
    stairs: [
      [-50, -14, 5.9],
      [16.4, 9.3, 5.2],
    ],
    branches: [
      [-33.82, 10, 2.55, '6  7'],
      [-18.78, 9.2, 2.72, '4  5'],
      [-3.86, 9.3, 2.86, '2  3'],
      [13.85, 8.4, 2.66, '1'],
    ],
  },
]
for (const t of tunnels) {
  t.flights = [
    ...t.stairs.map(([v, d, w]) => ({
      u: t.u,
      v,
      d: Math.abs(d),
      w,
      a: d < 0 ? Math.PI : 0,
      du: 0,
      dv: Math.sign(d),
    })),
    ...t.branches.map(([v, d, w, tracks, lead = 0]) => ({
      u: t.u + Math.sign(d) * (t.w / 2 + lead),
      v,
      d: Math.abs(d),
      lead,
      w,
      a: (Math.sign(d) * Math.PI) / 2,
      du: Math.sign(d),
      dv: 0,
      tracks,
    })),
  ]
}
export function atFlight(f, x, z) {
  return world(f.u + f.dv * x + f.du * z, f.v - f.du * x + f.dv * z)
}
export function prepareFlights(land) {
  for (const t of tunnels)
    for (const f of t.flights) {
      const { x, z } = atFlight(f, 0, f.d)
      f.top = land.ground(x, z) + 0.035
    }
}
export const hubUV = `vec2(dot(vec2(${c},${-s}),world-vec2(-540.,125.)),dot(vec2(${s},${c}),world-vec2(-540.,125.)))`
const openings = tunnels.flatMap((t) =>
  t.flights.map((f) => {
    const n = (x) => x.toFixed(4)
    return `(all(lessThan(abs(uvStation-vec2(${n(f.u + (f.du * f.d) / 2)},${n(f.v + (f.dv * f.d) / 2)})),vec2(${n((f.du ? f.d : f.w) / 2)},${n((f.du ? f.w : f.d) / 2)}))))`
  }),
)
export const stationCut = `vec2 uvStation=${hubUV};
 if(abs(uvStation.x)<100. && (${openings.join(' || ')})) discard;`

// Enter at a stair mouth, never while crossing the concourse overhead.
// Underground the accessible area is the union of the hall and its flights.
const radius = 0.32
export function walkHub(player) {
  const { p } = player
  if (p.x > -390 || p.x < -690 || p.z > 272 || p.z < -15) return null
  let { u, v } = local(p.x, p.z),
    t = player.tunnel
  if (!t) {
    t = tunnels.find((t) =>
      t.flights.some((f) => {
        const d = (u - f.u) * f.du + (v - f.v) * f.dv
        return d >= 0 && d < f.d && Math.abs((u - f.u) * f.dv - (v - f.v) * f.du) < f.w / 2
      }),
    )
    if (!t) return null
    player.tunnel = t
  }
  let best = Infinity,
    target
  function consider(a, b, y, out = false) {
    const delta = (a - u) ** 2 + (b - v) ** 2
    if (delta < best) {
      best = delta
      target = { a, b, y, out }
    }
  }
  consider(
    clamp(u, t.u - t.w / 2 + radius, t.u + t.w / 2 - radius),
    clamp(v, t.lo + radius, t.hi - radius),
    t.y,
  )
  for (const f of t.flights) {
    let x = clamp((u - f.u) * f.dv - (v - f.v) * f.du, -f.w / 2 + radius, f.w / 2 - radius)
    const d = Math.max(-radius - (f.lead || 0), (u - f.u) * f.du + (v - f.v) * f.dv)
    if (f.w > 4.2 && d > 0 && Math.abs(x) < 0.37) x = x < 0 ? -0.37 : 0.37
    const y = mix(t.y, f.top, clamp(d / f.d, 0, 1))
    consider(f.u + f.dv * x + f.du * d, f.v - f.du * x + f.dv * d, y, d >= f.d)
  }
  const q = world(target.a, target.b)
  p.x = q.x
  p.z = q.z
  if (target.out) {
    player.tunnel = null
    return null
  }
  return target.y
}
