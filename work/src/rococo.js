import { columns, hall } from './cathedralPlan.js'

// All dimensions are metres in the nave's local frame. The two sides of the
// centre aisle face the west gallery at -X and the sanctuary at +X.
const sides = [-1, 1],
  gold = 0xd5a34d,
  bone = 0xeae3d7,
  reed = 0x779689
const tau = Math.PI * 2

// Shaped ends rather than rectangular panels. Each slice is a horizontal
// interval [height, back, front] with its own projecting moulding.
export function pew(b, x, z, w, tilt, shade) {
  const c = Math.cos(tilt),
    s = Math.sin(tilt)
  const pt = (u, y, v) => [x + u * c + v * s, y, z - u * s + v * c]
  const rail = (u, y, v, depth, height, length) => b.box(...pt(u, y, v), depth, height, length, tilt)
  b.paint(shade, 'oak')
  rail(0.026, 0.406, 0, 0.41, 0.06, w)
  rail(-0.178, 0.454, 0, 0.055, 0.47, w)
  rail(-0.214, 0.745, 0, 0.123, 0.042, w)
  rail(-0.18, 0.908, 0, 0.112, 0.057, w + 0.05)
  rail(-0.18, 0.868, 0, 0.084, 0.027, w)
  rail(-0.13, 0.12, 0, 0.068, 0.091, w)
  for (const v of [-w * 0.25, 0, w * 0.25]) {
    rail(0.018, 0, v, 0.32, 0.41, 0.064)
    rail(-0.152, 0.448, v, 0.052, 0.45, 0.064)
  }
  b.paint(0xa76e3b, 'oak')
  rail(-0.18, 0.963, 0, 0.086, 0.021, w)
  rail(0.229, 0.417, 0, 0.024, 0.029, w)
  for (const side of sides) {
    const v = (side * w) / 2
    const profile = [
      [0, -0.23, 0.232],
      [0.084, -0.23, 0.232],
      [0.14, -0.2, 0.19],
      [0.34, -0.2, 0.16],
      [0.415, -0.21, 0.238],
      [0.51, -0.21, 0.238],
      [0.55, -0.21, 0.17],
      [0.64, -0.215, 0.16],
      [0.712, -0.22, 0.21],
      [0.761, -0.22, 0.208],
      [0.808, -0.22, 0.17],
      [0.817, -0.22, 0.09],
      [0.844, -0.222, 0.06],
      [0.938, -0.222, 0.04],
      [1.018, -0.22, -0.011],
      [1.04, -0.188, -0.047],
    ]
    b.paint(shade, 'wood')
    function endPoint([y, a, d], edge, face) {
      return pt(edge ? d : a, y, v + face * 0.047)
    }
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1],
        d = profile[i]
      for (const face of sides)
        b.quad(endPoint(a, 0, face), endPoint(a, 1, face), endPoint(d, 1, face), endPoint(d, 0, face))
      for (const e of [0, 1]) b.quad(endPoint(a, e, -1), endPoint(a, e, 1), endPoint(d, e, 1), endPoint(d, e, -1))
    }
    const t = profile.at(-1)
    b.quad(endPoint(t, 0, -1), endPoint(t, 1, -1), endPoint(t, 1, 1), endPoint(t, 0, 1))
    rail(0, 0.056, v, 0.484, 0.043, 0.123)
    rail(0.124, 0.7, v, 0.19, 0.078, 0.123)
    b.paint(0x613319, 'wood')
    rail(-0.06, 0.16, v + side * 0.049, 0.187, 0.493, 0.01)
    b.paint(0xaa6933, 'wood')
    for (const dx of [-0.17, 0.05]) rail(dx, 0.14, v + side * 0.057, 0.021, 0.533, 0.018)
    for (const y of [0.14, 0.65]) rail(-0.06, y, v + side * 0.057, 0.239, 0.022, 0.018)
    // A turned button at the top of the carved cheek.
    const edge = v + side * 0.05
    for (let j = 0; j < 12; j++) {
      const point = (i, r, d) =>
        pt(-0.097 + Math.cos((i * tau) / 12) * r, 0.9 + Math.sin((i * tau) / 12) * r, edge + side * d)
      b.quad(point(j, 0.092, 0), point(j + 1, 0.092, 0), point(j + 1, 0.062, 0.024), point(j, 0.062, 0.024))
      b.quad(point(j, 0.062, 0.024), point(j + 1, 0.062, 0.024), point(j + 1, 0.001, 0.035), point(j, 0.001, 0.035))
    }
  }
}

// Stepped compound piers and acanthus capitals. UV coordinates pick up the
// relief on the gallery piers in the organ photograph.
export function capital(b, x, z, rot) {
  const tier = (y, size, h, color, mat = 'plaster') => {
    b.paint(color, mat)
    b.box(x, y, z, size, h, size, rot)
  }
  tier(0, 2.01, 0.128, 0x4c4239, 'marble')
  tier(0.128, 1.92, 0.54, 0xa09888, 'marble')
  tier(0.668, 2, 0.066, 0x514436, 'marble')
  tier(0.734, 2.04, 0.082, 0xd3c6b5)
  tier(0.816, 1.9, 0.11, 0xc1b6a6)
  tier(0.926, 1.54, 8.56, 0xd3ccbe)
  for (let i = 0; i < 4; i++) {
    const a = rot + (i * Math.PI) / 2
    const point = (u, y, r) => [x + u * Math.cos(a) + r * Math.sin(a), y, z - u * Math.sin(a) + r * Math.cos(a)]
    b.paint(bone, 'plaster')
    for (const [u, w, d] of [
      [0, 0.916, 0.216],
      [-0.508, 0.119, 0.123],
      [0.508, 0.119, 0.123],
    ]) {
      b.box(...point(u, 0.86, 0.76 + d * 0.5), w, 8.55, d, a)
    }
    b.paint(0xe4d9c4, 'plaster')
    b.box(...point(0, 9.27, 0.902), 1.25, 0.107, 0.212, a)
    b.paint(reed, 'stucco')
    b.box(...point(0, 9.377, 0.89), 1.57, 0.823, 0.26, a)
    for (let j = -1; j <= 1; j++) {
      const u = j * 0.508
      b.paint((p) => {
        const v = (p[0] - x) * Math.cos(a) - (p[2] - z) * Math.sin(a) - u
        return [(840 + v * 87) / 960, (537 - (p[1] - 9.38) * 63) / 720, 1]
      }, 'relief')
      for (const side of sides) {
        const l = u + 0.254 * side
        b.quad(point(l, 9.38, 1.025), point(u, 9.38, 1.057), point(u, 10.2, 1.166), point(l, 10.2, 1.088))
      }
      b.paint(0x9eb6a4, 'stucco')
      b.box(...point(u, 10.17, 1.04), 0.5, 0.09, 0.31, a)
    }
  }
  if (rot === 0) {
    const s = Math.sign(x)
    medallion(b, x - s * 0.98, z, (-s * Math.PI) / 2, 0.98)
  }
  for (const [y, w, h, color] of [
    [10.2, 2.33, 0.09, 0xb2a798],
    [10.29, 2.42, 0.112, bone],
    [10.4, 2.24, 0.204, 0xc3baaf],
    [10.6, 2.34, 0.084, bone],
    [10.684, 2.45, 0.096, 0xb9b1a8],
    [10.78, 2.59, 0.115, bone],
    [10.895, 2.71, 0.11, 0xf2eee5],
    [11.005, 2.39, 0.19, 0xd9d1c7],
  ])
    tier(y, w, h, color)
  tier(11.195, 1.85, 0.74, bone)
  // Small opaline wall lights fixed to the nave piers. The pulpit occupies
  // the north face of the first bay.
  if (rot === 0 && !(x === -19.5 && z < 0)) {
    const s = Math.sign(z),
      front = z - s * 1.29
    b.paint(0x6b5136, 'gold')
    b.box(x, 3.31, z - s * 0.99, 0.19, 0.62, 0.079)
    b.box(x, 3.38, z - s * 1.15, 0.061, 0.052, 0.303)
    b.paint(gold, 'gold')
    b.lathe(
      x,
      front,
      [
        [0.03, 3.32],
        [0.06, 3.4],
        [0.051, 3.46],
        [0.143, 3.51],
        [0.12, 3.57],
      ],
      12,
    )
    b.paint(0xffd890, 'sconce')
    b.lathe(
      x,
      front,
      [
        [0.07, 3.54],
        [0.109, 3.69],
        [0.116, 3.91],
        [0.08, 3.98],
        [0.003, 4.01],
      ],
      12,
    )
    b.paint(gold, 'gold')
    b.lathe(
      x,
      front,
      [
        [0.126, 3.91],
        [0.13, 3.94],
        [0.028, 4.03],
        [0.003, 4.08],
      ],
      12,
    )
  }
}

// The north pulpit stands against the first pier, above head height. Its
// scalloped basket and canopy have independent profiles and a real underside.
export function pulpit(b) {
  const x = -19.5,
    z = -5.98
  b.paint(0x573e34, 'marble')
  b.box(x, 2.62, z - 0.59, 1.38, 4.42, 0.62)
  const turn = (profile, image, lobes = 0) => {
    const steps = 48
    for (let i = 0; i < steps; i++) {
      const f = (j, [r, y]) => {
        const a = (j * tau) / steps,
          r1 = r * (1 + lobes * Math.cos(6 * a))
        return [x + r1 * Math.sin(a), y, z + r1 * Math.cos(a)]
      }
      for (let j = 1; j < profile.length; j++) {
        const lo = profile[j - 1],
          hi = profile[j]
        if (image) {
          const [left, right, top, bottom] = image
          const u = (point) => {
            const angle = Math.atan2(point[0] - x, point[2] - z)
            const turn = angle / ((Math.PI * 2) / 3)
            const sector = Math.round((i + 0.5) / 16)
            return (left + (right - left) * (0.5 + turn + 3 * Math.round((sector - turn) / 3) - sector)) / 960
          }
          b.paint(
            (p) => [
              u(p),
              (bottom + ((top - bottom) * (p[1] - profile[0][1])) / (profile.at(-1)[1] - profile[0][1])) / 1440,
              1,
            ],
            'pulpit',
          )
        }
        b.quad(f(i, lo), f(i + 1, lo), f(i + 1, hi), f(i, hi))
      }
    }
  }
  b.paint(gold, 'gold')
  b.lathe(
    x,
    z,
    [
      [0.003, 2.28],
      [0.103, 2.44],
      [0.06, 2.57],
      [0.33, 2.63],
      [0.66, 2.75],
      [1.06, 2.9],
    ],
    24,
  )
  turn(
    [
      [0.97, 2.89],
      [1, 3.1],
      [0.89, 3.3],
      [0.83, 3.92],
      [0.92, 4.08],
      [0.99, 4.19],
    ],
    [307, 666, 1016, 1302],
    0.082,
  )
  b.paint(gold, 'gold')
  b.lathe(
    x,
    z,
    [
      [1.06, 2.9],
      [1.072, 3.01],
      [0.65, 3.13],
      [0.65, 4.135],
      [1.07, 4.18],
      [1.055, 4.23],
      [0.003, 4.23],
    ],
    36,
  )
  b.paint((p) => [(458 + (p[0] - x) * 202) / 960, (1013 - (p[1] - 4.2) * 142) / 1440, 1], 'pulpit')
  b.box(x, 4.18, z - 0.313, 1.62, 2.15, 0.115)
  b.paint(0x783520, 'marble')
  b.lathe(
    x,
    z,
    [
      [0.001, 6.22],
      [1.18, 6.22],
      [1.32, 6.34],
      [1.37, 6.62],
      [0.74, 6.76],
      [0.001, 6.76],
    ],
    36,
  )
  turn(
    [
      [1.22, 6.15],
      [1.36, 6.39],
      [1.46, 6.59],
      [1.54, 6.74],
      [1.43, 6.85],
    ],
    [237, 730, 609, 735],
    0.066,
  )
  b.paint(gold, 'gold')
  for (let j = 0; j < 32; j++) {
    const a = (j * tau) / 32
    b.lathe(
      x + 1.255 * Math.cos(a),
      z + 1.255 * Math.sin(a),
      [
        [0.007, 5.915],
        [0.064, 5.96],
        [0.033, 6.08],
        [0.016, 6.35],
      ],
      6,
    )
  }
  // Marble socle, relief of the Good Shepherd and gilded sunburst.
  b.paint(0x724433, 'marble')
  b.lathe(
    x,
    z,
    [
      [0.93, 6.72],
      [1, 6.84],
      [0.51, 7.1],
      [0.47, 7.46],
      [0.65, 7.59],
      [0.004, 7.65],
    ],
    20,
  )
  b.paint(gold, 'gold')
  for (let i = 0; i < 43; i++) {
    const a = (i * tau) / 43,
      ray = (r, d) => [x + Math.cos(a + d) * r * 0.74, 8.5 + Math.sin(a + d) * r, z - 0.27]
    const tip = 1.28 + 0.12 * Math.sin(17 * a)
    b.quad(ray(0.28, -0.07), ray(0.28, 0.07), ray(tip, 0.009), ray(tip, -0.009))
  }
  const shape = [
    [7.59, 0.43],
    [7.72, 0.35],
    [8.27, 0.29],
    [8.72, 0.42],
    [8.94, 0.32],
    [9.13, 0.18],
    [9.39, 0.12],
    [9.43, 0.035],
  ]
  b.paint((p) => [(482 + (p[0] - x) * 173) / 960, (416 - (p[1] - 7.59) * 178) / 1440, 1], 'pulpit')
  for (let i = 1; i < shape.length; i++) {
    const at = ([y, w], j) => [x + w * Math.sin((j * tau) / 12), y, z + 0.12 + w * Math.cos((j * tau) / 12) * 0.77]
    for (let j = 0; j < 12; j++)
      b.quad(at(shape[i - 1], j), at(shape[i - 1], j + 1), at(shape[i], j + 1), at(shape[i], j))
  }
}

// The gallery prospect follows the silhouette and register divisions of
// the west organ. Coordinates in this profile refer to the 960 px source.
export function gallery(b) {
  const marble = 0x918477
  b.paint(0x60412b, 'wood')
  b.box(-44.3, 5.36, 0, 5.4, 0.45, 2 * hall.half)
  for (const [x, z] of columns) {
    b.paint(marble, 'marble')
    b.lathe(
      x,
      z,
      [
        [0.45, 0],
        [0.45, 0.14],
        [0.39, 0.2],
        [0.39, 0.49],
        [0.42, 0.55],
        [0.31, 0.67],
        [0.279, 4.88],
        [0.36, 4.98],
        [0.39, 5.18],
        [0.46, 5.22],
        [0.46, 5.4],
      ],
      18,
    )
    b.paint(gold, 'gold')
    b.tube(x, z, 4.79, 4.9, 0.307, 18)
    b.paint(bone, 'plaster')
    b.box(x, 5.21, z, 1.03, 0.17, 1.03)
  }
  for (const [w, x] of [
    [25.8, -41.57],
    [6.8, -41.13],
  ]) {
    b.paint(0xc5bfb2, 'plaster')
    b.box(x, 5.23, 0, 0.81, 1.12, w)
    b.paint(bone, 'plaster')
    for (const [y, h, d] of [
      [5.27, 0.1, 0.95],
      [5.43, 0.08, 1.07],
      [5.92, 0.076, 1.13],
      [6.09, 0.15, 1.28],
      [6.33, 0.105, 1.04],
    ])
      b.box(x, y, 0, d, h, w + 0.04)
    for (let j = 0; j < Math.floor(w / 0.55); j++) {
      const z = (j - (Math.floor(w / 0.55) - 1) / 2) * 0.55
      b.box(x + 0.43, 5.44, z, 0.097, 0.51, 0.075)
      b.box(x + 0.502, 5.83, z, 0.118, 0.101, 0.125)
    }
    b.paint(0x463930, 'iron')
    b.box(x + 0.24, 6.69, 0, 0.04, 0.034, w)
    for (let z = 0.2; z < w / 2; z += 1.18) for (const s of sides) b.box(x + 0.24, 6.43, s * z, 0.025, 0.26, 0.024)
    b.paint(gold, 'gold')
    b.box(x + 0.578, 6.03, 0, 0.033, 0.063, w)
  }
  const front = (p) => [(478 - 46 * p[2]) / 960, (651 - 51 * (p[1] - 5.81)) / 720, 1]
  const zAt = (u) => (478 - u) / 46,
    yAt = (v) => 5.81 + (651 - v) / 51
  const casing = (l, r, v1, v2, bulge) => {
    const point = (u, v, x) => [x, yAt(v), zAt(u)]
    const n = Math.ceil((r - l) / 3)
    const edge = (i) => {
      const t = i / n,
        u = l + (r - l) * t
      const v = v1 + (v2 - v1) * t
      return { u, v, x: -44.33 + bulge + 0.1 * Math.sin(t * Math.PI) }
    }
    for (let i = 0; i < n; i++) {
      const a = edge(i),
        d = edge(i + 1)
      b.paint(front, 'organ')
      b.quad(point(a.u, a.v, a.x), point(d.u, d.v, d.x), point(d.u, 650, d.x), point(a.u, 650, a.x))
      b.paint(0x493323, 'wood')
      b.quad(point(a.u, a.v, a.x), point(d.u, d.v, d.x), point(d.u, d.v, -46.65), point(a.u, a.v, -46.65))
    }
    b.paint(0x442719, 'wood')
    for (const { u, v, x } of [edge(0), edge(n)])
      b.quad(point(u, v, x), point(u, 650, x), point(u, 650, -46.65), point(u, v, -46.65))
  }
  const profile = [
    [238, 304],
    [252, 274],
    [270, 262],
    [287, 270],
    [310, 299],
    [338, 312],
    [352, 311],
    [361, 230],
    [389, 221],
    [421, 232],
    [422, 269],
    [435, 250],
    [436, 191],
    [449, 173],
    [477, 167],
    [505, 174],
    [520, 193],
    [521, 250],
    [535, 270],
    [536, 231],
    [563, 221],
    [597, 233],
    [598, 307],
    [619, 306],
    [644, 288],
    [669, 264],
    [687, 262],
    [706, 274],
    [719, 302],
  ]
  const depth = (u) => {
    if (u > 435 && u < 521) return 0.95
    if (u > 359 && u < 598) return 0.67
    return u < 338 || u > 619 ? 0.54 : 0.23
  }
  for (let j = 1; j < profile.length; j++) {
    const [l, t] = profile[j - 1],
      [r, h] = profile[j]
    casing(l, r, t, h, depth((l + r) / 2))
  }
  // Convex surfaces on individual pipes catch passing torchlight.
  for (const [l, r, top, base, n] of [
    [253, 321, 318, 555, 7],
    [342, 363, 436, 555, 4],
    [373, 407, 259, 425, 5],
    [418, 442, 358, 555, 5],
    [455, 500, 238, 452, 5],
    [460, 496, 506, 555, 6],
    [511, 535, 360, 555, 5],
    [546, 579, 265, 426, 5],
    [596, 616, 435, 555, 4],
    [634, 701, 318, 555, 7],
  ]) {
    b.paint(front, 'organ')
    for (let j = 0; j < n; j++) {
      const center = l + ((j + 0.5) * (r - l)) / n,
        radius = ((r - l) / n) * 0.485
      const pos = (i, v) => [
        -44.22 + depth(center) + (radius / 46) * Math.cos((i * Math.PI) / 6),
        yAt(v),
        zAt(center + radius * Math.sin((i * Math.PI) / 6)),
      ]
      const t = top + Math.abs(j - (n - 1) * 0.5) * 6
      for (let i = -3; i < 3; i++) b.quad(pos(i, t), pos(i + 1, t), pos(i + 1, base), pos(i, base))
    }
  }
  // Recessed wooden doors and a carved surround below the loft.
  b.paint(0x56301b, 'wood')
  b.box(-46.82, 0, 0, 0.26, 4.52, 3.9)
  for (const s of sides) {
    b.paint(0xe8e2d8, 'plaster')
    b.box(-46.6, 0, s * 2.17, 0.57, 4.65, 0.48)
    b.paint(0x8c5c34, 'wood')
    for (const y of [0.15, 1.54, 2.98]) b.box(-46.65, y, s * 0.91, 0.16, 1.25, 1.52)
    b.paint(0x38251b, 'wood')
    b.box(-46.52, 0, s * 0.058, 0.2, 4.56, 0.12)
    b.paint(gold, 'gold')
    b.box(-46.47, 1.19, s * 0.23, 0.084, 0.33, 0.097)
  }
  b.paint(bone, 'plaster')
  b.box(-46.54, 4.51, 0, 0.87, 0.28, 5.23)
  b.box(-46.54, 4.79, 0, 1.02, 0.11, 5.56)
  b.paint(gold, 'gold')
  b.box(-46.49, 2.9, 0, 0.09, 1.19, 0.14)
  b.box(-46.48, 3.65, 0, 0.11, 0.126, 0.78)
  for (const s of sides)
    for (const y of [0.19, 1.58, 3.02]) {
      b.paint(0x694022, 'wood')
      b.box(-46.553, y + 0.074, s * 0.91, 0.051, 1.01, 1.24)
      b.paint(0x8c5935, 'wood')
      b.box(-46.526, y + 0.152, s * 0.91, 0.023, 0.85, 1.073)
    }
}

// Layered marble and gilded trim on the free-standing altar. Keep the
// footprint of the two steps used for collisions and the candle route.
function mensa(b) {
  b.paint(0x442e29, 'marble')
  b.box(45.2, 0, 0, 3.6, 0.16, 6.6)
  b.box(45.5, 0.16, 0, 3, 0.16, 6)
  b.paint(0x90634c, 'marble')
  b.box(44.36, 0.32, 0, 1.16, 1, 3.4)
  for (const y of [0.32, 1.19]) {
    b.paint(0x392928, 'marble')
    b.box(44.3, y, 0, 1.27, 0.115, 3.56)
    b.paint(gold, 'gold')
    b.box(44.3, y + 0.093, 0, 1.285, 0.032, 3.587)
  }
  for (const i of [-1, 0, 1]) {
    b.paint(0x322e28, 'marble')
    b.box(43.758, 0.49, i * 1.09, 0.066, 0.643, 1)
    b.paint(0xb6a793, 'marble')
    b.box(43.725, 0.539, i * 1.09, 0.052, 0.55, 0.906)
    b.paint(gold, 'gold')
    for (const d of sides) b.box(43.7, 0.512, i * 1.09 + d * 0.47, 0.046, 0.602, 0.027)
    for (const y of [0.5, 1.082]) b.box(43.7, y, i * 1.09, 0.046, 0.034, 0.962)
  }
  b.box(43.67, 0.59, 0, 0.041, 0.45, 0.046)
  b.box(43.67, 0.856, 0, 0.043, 0.046, 0.296)
  b.paint(0xe8dfcb, 'cloth')
  b.box(44.3, 1.313, 0, 1.41, 0.047, 3.67)
  // Rounded shrine and stepped roof under the cross.
  b.paint(0x302627, 'marble')
  b.lathe(
    44.8,
    0,
    [
      [0.43, 1.36],
      [0.38, 1.45],
      [0.34, 1.465],
      [0.34, 1.855],
      [0.38, 1.88],
      [0.33, 1.951],
      [0.05, 2.151],
    ],
    20,
  )
  b.paint(gold, 'gold')
  b.lathe(
    44.8,
    0,
    [
      [0.43, 1.362],
      [0.46, 1.411],
      [0.348, 1.45],
      [0.326, 1.845],
      [0.41, 1.87],
      [0.401, 1.925],
      [0.35, 1.963],
      [0.226, 2.1],
      [0.013, 2.19],
    ],
    20,
  )
  for (const dir of sides) b.tube(44.503, dir * 0.207, 1.448, 1.858, 0.044)
  b.box(44.463, 1.47, 0, 0.029, 0.348, 0.306)
}

export function sanctuary(b) {
  mensa(b)
  // Dark stone and gilt surrounds on the east retable, with its original
  // painting, marble entablature and canopy behind the free-standing altar.
  const crown = Array.from({ length: 57 }, (_, i) => {
    const a = (i / 56 - 0.5) * Math.PI,
      z = 4.93 * Math.sin(a)
    return [46.81 - 0.048 * z * z, 9.48 + 4.47 * Math.cos(a), z]
  })
  b.paint((p) => [(250 + p[2] * 49) / 500, (1103 - p[1] * 64) / 1205, 1], 'altar')
  const foot = ([x, , z]) => [x, 0, z]
  for (let i = 1; i < crown.length; i++) {
    const c = crown[i - 1],
      d = crown[i]
    b.quad(foot(c), foot(d), d, c)
  }
  b.paint(0x554537, 'marble')
  b.band(crown, [1, 0, 0], 0.33, 0.22)
  b.paint(gold, 'gold')
  b.band(
    crown.map(([x, y, z]) => [x - 0.17, y, z]),
    [1, 0, 0],
    0.052,
    0.089,
  )
  for (const s of sides) {
    // Outer marble pilasters edge the curved retable behind the step.
    b.paint(0x44342c, 'marble')
    b.box(46.246, 0, s * 4.91, 1.492, 9.48, 0.37)
    b.paint(gold, 'gold')
    for (const y of [0.22, 1.33, 8.86, 9.32]) b.box(45.84, y, s * 4.91, 0.85, 0.11, 0.49)
    const z = s * 2.73
    b.paint(0x27262c, 'marble')
    b.lathe(
      45.94,
      z,
      [
        [0.43, 0],
        [0.43, 1.2],
        [0.37, 1.29],
        [0.385, 1.47],
        [0.325, 1.58],
        [0.29, 7.34],
        [0.36, 7.45],
        [0.38, 8.1],
      ],
      24,
    )
    b.paint(gold, 'gold')
    for (const [h, r, w] of [
      [1.4, 0.411, 0.07],
      [1.56, 0.351, 0.06],
      [7.33, 0.325, 0.084],
      [7.55, 0.373, 0.12],
      [7.8, 0.441, 0.14],
      [8.03, 0.49, 0.075],
    ])
      b.tube(45.94, z, h, h + w, r, 20)
    for (const x of [44.28, 44.62]) {
      const zz = s * (x === 44.28 ? 1.44 : 1.13)
      b.paint(gold, 'gold')
      b.lathe(
        x,
        zz,
        [
          [0.095, 1.36],
          [0.116, 1.419],
          [0.029, 1.51],
          [0.041, 1.66],
          [0.02, 1.79],
          [0.075, 1.84],
          [0.068, 1.866],
        ],
        10,
      )
      b.paint(0xffe9bc, 'wax')
      b.tube(x, zz, 1.865, 2.37, 0.023)
    }
  }
  b.paint(gold, 'gold')
  b.box(45.85, 8.06, 0, 0.59, 0.087, 6.35)
  for (const [y, x, r, c, kind] of [
    [9.32, 45.54, 0.131, 0xc99b58, 'gold'],
    [9.43, 45.56, 0.28, 0x513e33, 'marble'],
    [9.69, 45.51, 0.08, 0xd6b476, 'gold'],
  ]) {
    b.paint(c, kind)
    const arc = Array.from({ length: 41 }, (_, i) => {
      const z = (i / 20 - 1) * 5.136
      return [x + 0.036 * (25 - z * z), y + 1.21 * Math.cos(0.31 * z), z]
    })
    b.band(arc, [1, 0, 0], 0.4, r)
  }
  b.paint(gold, 'gold')
  b.box(44.8, 1.94, 0, 0.08, 0.66, 0.075)
  b.box(44.8, 2.37, 0, 0.08, 0.067, 0.395)
}

// Follow the measured wall arc, including the curved glass in the rotunda.
// Each course runs from the sill, over the round arch and down the far side.
export function frame(b, at, { s, w, sill, top }) {
  const point = (u, y, depth) => {
    const { x, z, out } = at(s + u)
    return [x - depth * out[0], y, z - depth * out[1]]
  }
  const block = (x, y, width, height, d, depth) => {
    const { out } = at(s + x)
    b.box(...point(x, y, d), width, height, depth, Math.atan2(out[0], out[1]))
  }
  const arc = (r, d) => {
    const points = [point(-r, sill, d)]
    for (let i = 0; i <= 32; i++) {
      const a = (Math.PI * i) / 32
      points.push(point(-r * Math.cos(a), top + r * Math.sin(a), d))
    }
    points.push(point(r, sill, d))
    return points
  }
  const strip = (a, c) => {
    for (let i = 1; i < a.length; i++) b.quad(a[i - 1], a[i], c[i], c[i - 1])
  }
  const r = w / 2
  b.paint(bone, 'plaster')
  block(0, sill - 0.19, w + 0.69, 0.19, 0.086, 0.48)
  block(0, sill - 0.29, w + 0.46, 0.1, 0.067, 0.33)
  let prev = arc(r, 0)
  for (const [dr, d, c] of [
    [0, 0.13, 0xcac3b4],
    [0.07, 0.18, bone],
    [0.1, 0.095, 0xd1c8b6],
    [0.19, 0.08, bone],
    [0.21, 0.14, 0xcac1b4],
    [0.27, 0.14, bone],
    [0.27, 0, 0xc4bbac],
  ]) {
    const curr = arc(r + dr, d)
    b.paint(c, 'plaster')
    strip(prev, curr)
    prev = curr
  }
  for (const dir of sides) {
    block(dir * (r + 0.14), top - 0.07, 0.42, 0.12, 0.115, 0.28)
    block(dir * (r + 0.14), sill - 0.48, 0.21, 0.19, 0.085, 0.26)
  }
  b.paint(reed, 'stucco')
  block(0, top + r - 0.013, 0.28, 0.37, 0.11, 0.22)
  b.paint(gold, 'gold')
  block(0, top + r + 0.07, 0.13, 0.13, 0.22, 0.03)
  b.paint(0x362e29, 'iron')
  const n = Math.round(w / 0.46)
  for (let j = 1; j < n; j++) {
    const u = (j / n - 0.5) * w
    block(u, sill, 0.039, top - sill + Math.sqrt(r * r - u * u), -0.58, 0.047)
  }
  // Curve the iron ties with the glazing to keep them inside the reveal.
  for (let y = sill + 0.756; y < top + r - 0.08; y += 0.756) {
    const hw = Math.sqrt(r * r - Math.max(y - top, 0) ** 2)
    for (let j = -6; j < 6; j++) {
      const u = (j * hw) / 6,
        v = ((j + 1) * hw) / 6
      b.quad(point(u, y, -0.56), point(v, y, -0.56), point(v, y + 0.037, -0.56), point(u, y + 0.037, -0.56))
    }
  }
}

// Gilded dedication crosses with green surrounds on the pier faces.
// Rectify the oblique photograph following the tilt of the pier.
function medallion(b, x, z, a, scale = 1) {
  const c = Math.cos(a),
    s = Math.sin(a)
  const pos = (u, v, d) => [x + scale * u * c + d * s, 3.84 + scale * v, z - scale * u * s + d * c]
  const pixel = (p) => {
    const u = ((p[0] - x) * c - (p[2] - z) * s) / scale,
      v = (p[1] - 3.84) / scale
    return [(1804 + 174 * u - 65 * v) / 1920, (718 - 157 * v) / 1280, 1]
  }
  b.paint(pixel, 'decor')
  const ring = (j, r, d) => {
    const angle = (j * tau) / 40
    return pos(Math.cos(angle) * r, Math.sin(angle) * r, d)
  }
  for (let i = 0; i < 40; i++) {
    b.quad(ring(i, 0.004, 0.062), ring(i, 0.38, 0.025), ring(i + 1, 0.38, 0.025), ring(i + 1, 0.004, 0.062))
    b.quad(ring(i, 0.38, 0.025), ring(i, 0.436, 0.002), ring(i + 1, 0.436, 0.002), ring(i + 1, 0.38, 0.025))
  }
  b.paint(gold, 'gold')
  for (let i = 0; i < 40; i++)
    b.quad(ring(i, 0.269, 0.06), ring(i, 0.282, 0.061), ring(i + 1, 0.282, 0.061), ring(i + 1, 0.269, 0.06))
}

// Crowns above the confessional curtains. Outline the finial around the
// relief instead of projecting the window and wall behind it.
export function finial(b, x, z, s) {
  const outline = [
    [2.51, 0.55, 1008],
    [2.63, 0.526, 992],
    [2.72, 0.388, 982],
    [2.98, 0.396, 958],
    [3.19, 0.356, 937],
    [3.33, 0.25, 922],
    [3.5, 0.087, 902],
    [3.56, 0.014, 896],
  ]
  for (let j = 1; j < outline.length; j++) {
    const [y0, , v0] = outline[j - 1],
      [y1, , v1] = outline[j]
    b.paint((p) => {
      const v = v0 + ((v1 - v0) * (p[1] - y0)) / (y1 - y0)
      return [(1772 + (v - 956) * 0.48 + (p[0] - x) * s * 85) / 1920, v / 1280, 1]
    }, 'decor')
    const pt = ([y, w], k) => [x + k * w, y, z - s * (0.743 + 0.096 * (1 - k * k))]
    for (let i = -3; i < 3; i++) {
      const a = outline[j - 1],
        d = outline[j]
      b.quad(pt(a, i / 3), pt(a, (i + 1) / 3), pt(d, (i + 1) / 3), pt(d, i / 3))
    }
  }
  b.paint(0x775231, 'wood')
  for (const dir of sides) {
    const u = x + dir * 1.173
    b.lathe(
      u,
      z - s * 0.62,
      [
        [0.13, 2.87],
        [0.094, 3],
        [0.047, 3.055],
        [0.105, 3.15],
        [0.064, 3.24],
        [0.014, 3.32],
      ],
      12,
    )
    b.paint(gold, 'gold')
    b.tube(u, z - s * 0.62, 3.032, 3.075, 0.082)
    b.paint(0x775231, 'wood')
  }
}

// South wall and the two flanks of the portal. Projecting pilasters match
// the springing of the drum, with a narrow dado below the windows.
export function rotunda(b) {
  for (const s of sides) {
    const pt = (a, r, y) => [r * Math.sin(a), y, s * r * Math.cos(a)]
    const end = Math.acos(hall.half / hall.round)
    for (const dir of sides) {
      for (const angle of [0.228, 0.604]) {
        const a = dir * angle
        for (const [r, y, w, h, d, c, kind] of [
          [17.47, 0.384, 0.86, 9.09, 0.28, bone, 'plaster'],
          [17.39, 0.41, 1.026, 0.47, 0.376, 0xb2a69a, 'marble'],
          [17.31, 0.88, 1.066, 0.124, 0.414, 0xc2bcb1, 'marble'],
          [17.29, 9.36, 1.11, 0.83, 0.402, reed, 'stucco'],
          [17.24, 10.18, 1.27, 0.129, 0.56, bone, 'plaster'],
          [17.29, 10.3, 1.29, 0.2, 0.45, 0xd0c5b6, 'plaster'],
          [17.19, 10.49, 1.46, 0.16, 0.66, bone, 'plaster'],
        ]) {
          b.paint(c, kind)
          b.box(...pt(a, r, y), w, h, d, s * a)
        }
        const [x, , z] = pt(a, 17.317, 0)
        medallion(b, x, z, s * a + (s > 0 ? Math.PI : 0), 0.96)
      }
      b.paint(0xa0978b, 'marble')
      for (let i = 0; i < 36; i++) {
        const a = dir * (0.137 + ((end - 0.137) * i) / 36),
          d = a + (dir * (end - 0.137)) / 36
        for (const [r1, y1, r2, y2] of [
          [17.53, 0.42, 17.53, 1.05],
          [17.53, 1.05, 17.45, 1.13],
          [17.45, 1.13, 17.45, 1.21],
          [17.45, 1.21, 17.62, 1.29],
        ]) {
          b.quad(pt(a, r1, y1), pt(d, r1, y1), pt(d, r2, y2), pt(a, r2, y2))
        }
      }
    }
  }
  // A shallow gilded surround under the large south window.
  for (const side of sides) {
    b.paint(0x584236, 'marble')
    b.box(side * 1.32, 0.1, 17.38, 0.37, 3.86, 0.32)
    b.paint(gold, 'gold')
    for (const y of [0.33, 0.82, 3.51, 3.89]) b.box(side * 1.32, y, 17.368, 0.456, 0.084, 0.375)
    b.box(side * 1.15, 1.11, 17.317, 0.055, 2.76, 0.14)
  }
  b.paint(0x62504a, 'marble')
  b.box(0, 0.16, 17.436, 2.52, 0.936, 0.24)
  b.box(0, 3.91, 17.367, 3.28, 0.21, 0.435)
  b.paint(gold, 'gold')
  for (const y of [1.04, 3.86, 4.12]) b.box(0, y, 17.356, 3.36, 0.094, 0.52)
  b.paint((p) => [(937 + p[0] * 109) / 1920, (322 - (p[1] - 1.08) * 109) / 1280, 1], 'decor')
  b.quad([-1.154, 1.08, 17.35], [1.154, 1.08, 17.35], [1.154, 3.92, 17.35], [-1.154, 3.92, 17.35])
  b.paint(0xcfb891, 'marble')
  for (const [z, h] of [
    [17.36, 4.205],
    [-17.31, 5.64],
  ]) {
    b.box(0, h, z, 3.69, 0.1, 0.58)
    b.paint(gold, 'gold')
    b.box(0, h + 0.1, z, 0.092, 0.74, 0.116)
    b.box(0, h + 0.57, z, 0.47, 0.083, 0.108)
    b.paint(0xcfb891, 'marble')
  }
}
