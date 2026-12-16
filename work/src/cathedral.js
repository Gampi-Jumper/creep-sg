import * as T from 'three'
import { vec, group, box, mesh, tube, ball, matte, TAU } from './utils'

// Photographic reference in a 620 x 930 coordinate frame. Original by Petar Marjanovic,
// version by Ikiwaner, CC BY 2.5. The image stays unmodified, each relief surface
// has its own UV coordinates. Measured tower positions are the swissBUILDINGS3D apexes.
export function cathedral(parent, photo, patina) {
  const image = matte(0xf7f4f0, { map: photo })
  const limestone = matte(0xcfc5b3),
    ashlar = matte(0xae9f8d),
    light = matte(0xe0d4bf)
  const rim = matte(0x4d5550),
    iron = matte(0x302e2c),
    bronze = matte(0x3b524d)
  const glint = matte(0xffce73),
    gold = matte(0xce9342)
  const copper = matte(0xb2cbc4, { map: patina })
  const darker = matte(0x718f8b, { map: patina })
  const pts = [
    [-1, 0.02],
    [-0.945, 0.02],
    [-0.915, 0.09],
    [-0.862, 0.21],
    [-0.71, 0.21],
    [-0.69, 0.13],
    [-0.48, 0.13],
    [-0.45, 0],
    [0, 0.035],
    [0.45, 0],
    [0.48, 0.13],
    [0.69, 0.13],
    [0.71, 0.21],
    [0.862, 0.21],
    [0.915, 0.09],
    [0.945, 0.02],
    [1, 0.02],
  ]
  function surface(side, columns, rows, point) {
    const positions = [],
      uv = [],
      indices = []
    const count = columns.length
    for (let j = 0; j < rows.length; j++)
      for (let i = 0; i < count; i++) {
        const [x, y, z, u, v] = point(columns[i], rows[j])
        positions.push(x, y, z)
        uv.push(u / 620, v / 930)
        const k = j * count + i
        if (i && j) indices.push(k - count - 1, k - count, k, k - count - 1, k, k - 1)
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(indices)
    g.computeVertexNormals()
    mesh(side, g, image)
  }
  function skin(side, half, depth, rows) {
    surface(side, pts, rows, ([f, d], [y, lo, hi, left, right, offset = 0]) => [
      f * half,
      y,
      depth + d + offset,
      lo + ((hi - lo) * (f + 1)) / 2,
      left + ((right - left) * (f + 1)) / 2,
    ])
  }
  function band(p, y, size, h, mat) {
    box(p, mat, 0, y, 0, size, h, size)
  }
  function crucifix(p, y, scale = 1) {
    const cross = group(p, 0, y, 0)
    cross.scale.setScalar(scale)
    cross.rotation.y = Math.PI * 0.5
    tube(cross, iron, vec(0, -0.36, 0), vec(0, 1.69, 0), 0.082, 0.05)
    ball(cross, gold, 0, 0.08, 0, 0.39)
    ball(cross, glint, 0, 0.34, 0, 0.24)
    box(cross, glint, 0, 1.92, 0, 0.104, 2.18, 0.105)
    box(cross, glint, 0, 2.1, 0, 1.78, 0.103, 0.105)
    for (let j = 0; j < 4; j++) {
      const r = group(cross, 0, 2.1, 0)
      r.rotation.z = (j * Math.PI) / 2
      mesh(r, new T.TorusGeometry(0.158, 0.034, 5, 10), glint, 0, 0.66, 0)
      for (const a of [-1, 1]) tube(r, gold, vec(0.31 * a, 0.09, 0), vec(0.1 * a, 0.54, 0), 0.028)
      ball(r, glint, 0, 0.92, 0, 0.096)
    }
  }
  // Octagonal ribs following the profile of the copper roofs, with rounded shoulders.
  function shell(p, layers, sides = 8) {
    for (let i = 1; i < layers.length; i++) {
      const [y1, r1] = layers[i - 1],
        [y2, r2] = layers[i]
      const shape = new T.CylinderGeometry(r2, r1, y2 - y1, sides, 1, true)
      const attrs = shape.attributes
      for (let j = 0; j < attrs.uv.count; j++)
        attrs.uv.setXY(
          j,
          attrs.uv.getX(j) * r1 * 0.94,
          attrs.position.getY(j) * 0.31 + (y1 + y2) * 0.155,
        )
      const m = mesh(p, shape, i === 1 || i === layers.length - 1 ? darker : copper, 0, (y1 + y2) / 2, 0)
      m.rotation.y = Math.PI / sides
      for (let k = 0; k < 8; k++) {
        const angle = ((k + 0.5) * TAU) / 8
        const at = (y, r) => vec(Math.sin(angle) * r, y, Math.cos(angle) * r)
        tube(p, bronze, at(y1, r1), at(y2, r2), 0.047, 0.049, 5)
      }
    }
  }
  function lantern(p, y, scale = 1) {
    const s = group(p, 0, y, 0)
    s.scale.setScalar(scale)
    mesh(s, new T.CylinderGeometry(1.59, 1.78, 0.43, 8), rim, 0, 0.2, 0)
    mesh(s, new T.CylinderGeometry(1.56, 1.55, 4.52, 8), ashlar, 0, 2.6, 0).rotation.y = Math.PI / 8
    for (let i = 0; i < 8; i++) {
      const side = group(s)
      side.rotation.y = (i * Math.PI) / 4
      box(side, iron, 0, 2.16, 1.451, 0.67, 2.48, 0.05)
      mesh(side, new T.CircleGeometry(0.33, 16), iron, 0, 3.385, 1.48)
      mesh(side, new T.CircleGeometry(0.22, 16), iron, 0, 4.1, 1.48)
      tube(side, limestone, vec(0.528, 0.58, 1.475), vec(0.528, 4.41, 1.475), 0.102, 0.098, 8)
      box(side, light, 0.53, 4.42, 1.46, 0.29, 0.192, 0.284)
    }
    mesh(s, new T.CylinderGeometry(1.97, 1.66, 0.38, 8), rim, 0, 4.79, 0)
    shell(s, [
      [4.94, 1.82],
      [5.15, 1.45],
      [5.51, 1.49],
      [6.14, 1.31],
      [6.65, 0.95],
      [6.88, 0.47],
      [7.14, 0.23],
      [7.39, 0.1],
    ])
    tube(s, iron, vec(0, 7.32, 0), vec(0, 8.94, 0), 0.13, 0.073)
    ball(s, bronze, 0, 7.8, 0, 0.24)
  }
  for (const [x, z] of [
    [70.809, 84.462],
    [77.428, 105.125],
  ]) {
    const p = group(parent, x, 0, z)
    p.rotation.y = 0.31
    for (let k = 0; k < 4; k++) {
      const side = group(p)
      side.rotation.y = (k * Math.PI) / 2
      skin(side, 5.415, 5.31, [
        [22, 391, 510, 859, 859, 0.07],
        [24.6, 384, 511, 857, 857, 0.07],
        [27.18, 385, 511, 824, 820, 0.07],
        [27.37, 385, 511, 823, 818],
        [33.5, 385, 509, 744, 739],
        [37.83, 385, 508, 682, 675],
        [39.18, 384, 509, 665, 657, 0.11],
        [40.96, 384, 509, 641, 633, 0.14],
        [41.28, 384, 509, 634, 627],
        [44.16, 387, 504, 600, 592],
        [44.52, 387, 504, 594, 587, 0.11],
        [48.37, 387, 504, 544, 536],
        [52.02, 388, 502, 499, 491],
        [54.95, 388, 502, 463, 454],
        [57.39, 387, 503, 433, 423, 0.16],
        [57.96, 387, 503, 428, 419, 0.22],
      ])
      skin(side, 4.27, 4.2, [
        [58.06, 389, 499, 426, 416],
        [59.2, 389, 499, 414, 404, 0.11],
        [60.94, 391, 498, 395, 385],
        [63.51, 392, 496, 364, 354],
        [66.87, 392, 495, 327, 317],
        [69.43, 393, 494, 298, 288, 0.03],
        [70.74, 393, 493, 284, 274, 0.11],
        [72.36, 393, 493, 265, 255, 0.18],
      ])
      for (let j = -7; j <= 7; j++) {
        const sx = j * 0.549
        const a = vec(sx, 58.23, 5.35),
          b = vec(sx, 59.13, 5.35)
        tube(side, limestone, a, b, 0.075, 0.083, 6)
        ball(side, light, sx, 58.65, 5.35, 0.139, 0.222, 0.139)
      }
      for (const sign of [-1, 1]) {
        const w = sign * 4.61
        box(side, limestone, w, 58.62, 5.08, 1.08, 1.02, 0.85)
        box(side, light, w, 59.13, 5.08, 1.18, 0.135, 1.03)
      }
      box(side, light, 0, 59.12, 5.335, 10.27, 0.15, 0.28)
    }
    for (const [y, size, h, m] of [
      [27.27, 11.18, 0.124, ashlar],
      [40.82, 11.41, 0.131, rim],
      [41.01, 11.68, 0.19, light],
      [41.16, 11.83, 0.086, rim],
      [44.28, 11.28, 0.092, ashlar],
      [57.51, 11.49, 0.14, ashlar],
      [57.69, 11.76, 0.17, limestone],
      [57.86, 11.91, 0.15, rim],
      [58.09, 11.66, 0.32, light],
      [59.24, 8.98, 0.22, limestone],
      [70.53, 9.1, 0.2, ashlar],
      [71.79, 9.14, 0.21, ashlar],
      [72.13, 9.5, 0.38, limestone],
      [72.38, 9.74, 0.147, rim],
    ])
      band(p, y, size, h, m)
    shell(p, [
      [72.44, 6.1],
      [72.85, 5.64],
      [73.36, 5.31],
      [74.67, 5.17],
      [75.7, 4.87],
      [76.53, 4.21],
      [77.09, 3.05],
      [77.32, 2.17],
      [77.72, 1.76],
    ])
    lantern(p, 77.7)
    crucifix(p, 86.635)
  }

  // Small polygonal tower at the junction with the southern wing.
  const corner = group(parent, 94.69, 0, 101.9)
  corner.rotation.y = 0.33
  const green = matte(0x5c9488),
    shade = matte(0x314e49)
  function ring(y, base, top, h, material) {
    mesh(corner, new T.CylinderGeometry(top, base, h, 12), material, 0, y, 0)
  }
  ring(38.51, 2.67, 2.88, 0.28, limestone)
  ring(38.694, 2.89, 2.84, 0.117, rim)
  ring(39.03, 2.82, 2.56, 0.58, green)
  ring(39.615, 2.56, 2.15, 0.6, green)
  ring(40.13, 2.15, 1.38, 0.44, green)
  ring(40.43, 1.38, 1.11, 0.19, shade)
  ring(41.112, 1.11, 0.995, 1.23, iron)
  for (let j = 0; j < 12; j++) {
    const pivot = group(corner)
    pivot.rotation.y = (j * Math.PI) / 6
    tube(pivot, shade, vec(0, 38.74, 2.82), vec(0, 39.32, 2.56), 0.035)
    tube(pivot, shade, vec(0, 39.32, 2.56), vec(0, 39.915, 2.15), 0.035)
    tube(pivot, shade, vec(0, 39.915, 2.15), vec(0, 40.35, 1.38), 0.035)
    tube(pivot, green, vec(0, 40.53, 1.107), vec(0, 41.74, 1.02), 0.069)
  }
  ring(41.8, 1.297, 1.22, 0.18, rim)
  ring(42.19, 1.22, 0.96, 0.62, green)
  ring(42.68, 0.96, 0.39, 0.37, green)
  ring(42.975, 0.39, 0.134, 0.219, bronze)
  tube(corner, bronze, vec(0, 43, 0), vec(0, 44.11, 0), 0.057)
  ball(corner, gold, 0, 43.64, 0, 0.174)

  // The east end of the choir is convex. Offset each bay in depth and wrap the stone relief.
  const apse = group(parent, 74.12, 0, 94.79)
  apse.rotation.y = Math.PI / 2 + 0.31
  const profile = [
    [-5.64, 4.35, 247],
    [-5.11, 4.41, 251],
    [-4.5, 4.52, 255],
    [-3.65, 5.24, 261],
    [-3.25, 5.72, 264],
    [-2.96, 6.28, 268],
    [-2.46, 6.52, 274],
    [-2.15, 6.39, 279],
    [-1.94, 6.31, 282],
    [0, 6.45, 303],
    [1.94, 6.31, 326],
    [2.15, 6.39, 330],
    [2.46, 6.52, 337],
    [2.96, 6.28, 343],
    [3.25, 5.72, 347],
    [3.65, 5.24, 356],
    [4.5, 4.52, 368],
    [5.11, 4.41, 375],
    [5.64, 4.35, 381],
  ]
  surface(
    apse,
    profile,
    [
      [22, 859, 0],
      [24.6, 858, 0],
      [27.16, 824, 0.08],
      [27.31, 822, 0],
      [33.46, 747, 0],
      [37.5, 689, 0],
      [39.2, 667, 0.16],
      [40.94, 643, 0.19],
      [41.25, 640, 0.23],
      [42, 629, 0.58],
      [42.28, 626, 0.54],
      [43.3, 612, 0.23],
      [43.68, 607, 0.21],
      [44.22, 600, 0],
      [47.1, 566, 0],
      [49.47, 539, 0.21],
      [50.33, 528, 0.32],
    ],
    ([x, z, u], [y, v, d]) => [x, y, z + d, u, v],
  )
  const crown = [
    [-5.64, 510],
    [-5, 505],
    [-4.25, 499],
    [-3.7, 490],
    [-3.3, 477],
    [-2.97, 469],
    [-2.2, 461],
    [-1.45, 454],
    [-0.82, 446],
    [0, 442],
    [0.82, 445],
    [1.47, 453],
    [2.1, 463],
    [2.85, 470],
    [3.3, 479],
    [3.69, 492],
    [4.2, 501],
    [4.97, 505],
    [5.64, 509],
  ]
  surface(apse, crown, [0, 0.04, 0.3, 0.5, 0.67, 0.75, 0.88, 0.96, 1], ([x, v], t) => {
    const h = 50.33 + (528 - v) * 0.085
    const f = x / 5.64
    return [
      x,
      50.33 + t * (h - 50.33),
      6.82 - f * f * 0.91 + 0.12 * Math.sin(t * 7),
      305 + x * 12,
      528 * (1 - t) + t * v,
    ]
  })
  for (const k of [-1, 1]) {
    for (let j = 1; j < 10; j++) {
      const [x, v] = crown[9 + k * j],
        [u, w] = crown[9 + k * (j - 1)]
      tube(
        apse,
        limestone,
        vec(u, 50.33 + (528 - w) * 0.085, 6.85 - u * u * 0.028),
        vec(x, 50.33 + (528 - v) * 0.085, 6.85 - x * x * 0.028),
        0.127,
        0.127,
      )
    }
    box(apse, ashlar, k * 5.26, 37.1, 4.01, 0.82, 26.55, 0.88)
  }
  const bell = group(apse, 0, 0, 4.59)
  bell.rotation.y = -Math.PI / 2
  lantern(bell, 57.25, 0.85)
  crucifix(bell, 64.68, 0.67)
}
