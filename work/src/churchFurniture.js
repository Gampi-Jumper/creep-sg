import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvas, asTexture, rng } from './utils.js'
import { stand } from './aisle.js'

// Batch the carved parts once, then instance the same furniture on either side.
export function furnishings() {
  const c = canvas(512, 128),
    rand = rng(823)
  c.fillStyle = '#986445'
  c.fillRect(0, 0, 512, 128)
  for (let i = 0; i < 470; i++) {
    const x = rand() * 595 - 170,
      y = rand() * 128
    c.strokeStyle = i % 4 ? '#29150e48' : '#ffd49352'
    c.lineWidth = 0.3 + rand() * 1.6
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + 110, y + rand() * 10 - 5, x + 295, y)
    c.stroke()
  }
  c.strokeStyle = '#ffdc9e70'
  c.lineWidth = 3
  c.strokeRect(1, 1, 510, 126)
  const grain = asTexture(c)
  const mat = (color, emissive, shininess = 8, map = null) =>
    new T.MeshPhongMaterial({ color, emissive, shininess, map })
  const oak = mat(0xe6c7a8, 0x241105, 13, grain)
  const stain = mat(0x895747, 0x150a05, 16, grain)
  const gold = mat(0xc29b54, 0x48320f, 55)
  const iron = mat(0x343331, 0x080807, 28)
  const red = mat(0x821824, 0x2a0508)
  const ink = mat(0x222533, 0x06070b)
  const paper = mat(0xd5bf93, 0x49381f)
  const glass = mat(0x385a3b, 0x092613, 64)
  const cork = mat(0x865534, 0x190e04)
  const batches = new Map()
  function add(m, g, x, y, z, rx = 0) {
    if (!batches.has(m)) batches.set(m, [])
    batches.get(m).push(g.rotateX(rx).translate(x, y, z))
  }
  const box = (m, x, y, z, w, h, d, rx) => add(m, new T.BoxGeometry(w, h, d), x, y, z, rx)
  const turn = (m, x, y, z, r, h, top = r, rx) => add(m, new T.CylinderGeometry(top, r, h, 16), x, y, z, rx)
  const lathe = (m, points, x = 0, y = 0, z = 0) =>
    add(
      m,
      new T.LatheGeometry(
        points.map(([r, h]) => new T.Vector2(r, h)),
        24,
      ),
      x,
      y,
      z,
    )
  function finish() {
    const g = new T.Group()
    for (const [m, parts] of batches) {
      g.add(new T.Mesh(mergeGeometries(parts), m))
      for (const part of parts) part.dispose()
    }
    batches.clear()
    return g
  }
  const sides = [-1, 1]
  function cross(x, y, z, h) {
    box(gold, x, y, z, 0.008, h, h * 0.13)
    box(gold, x, y + h * 0.17, z, 0.01, h * 0.13, h * 0.61)
  }
  function book(x, y, z) {
    for (const s of sides) {
      box(red, x, y + 0.009, z + s * 0.089, 0.249, 0.018, 0.178)
      box(paper, x, y + 0.033, z + s * 0.086, 0.238, 0.028, 0.163, -s * 0.09)
      for (let i = 0; i < 9; i++)
        box(stain, x + 0.085 - i * 0.021, y + 0.0476, z + s * 0.086, 0.002, 0.0015, 0.118, -s * 0.09)
    }
    box(stain, x, y + 0.032, z, 0.247, 0.014, 0.009)
  }

  // Gesangbuchwagen
  for (const s of sides)
    for (const k of sides) {
      const x = s * 0.24,
        z = k * 0.516
      turn(iron, x, 0.058, z, 0.058, 0.035, 0.058, Math.PI / 2)
      turn(gold, x, 0.058, z, 0.019, 0.045, 0.019, Math.PI / 2)
      box(iron, x, 0.111, z, 0.037, 0.058, 0.026)
      turn(stain, x, 0.553, z, 0.032, 0.826, 0.023)
      for (const y of [0.187, 0.472, 0.563, 0.872, 0.965]) turn(gold, x, y, z, 0.036, 0.015)
      add(oak, new T.SphereGeometry(0.039, 12, 8), x, 0.997, z)
    }
  for (const y of [0.146, 0.527, 0.916]) {
    box(oak, 0, y, 0, 0.58, 0.04, 1.13)
    box(gold, -0.289, y, 0, 0.002, 0.007, 1.12)
  }
  for (const y of [0.166, 0.547]) {
    for (let i = 0; i < 13; i++) {
      const z = -0.427 + i * 0.071,
        h = 0.202 + rand() * 0.065
      if (i === 3 || i === 9) continue
      box(paper, -0.051, y + h / 2, z, 0.171, h - 0.009, 0.052)
      const cover = i % 3 ? red : ink
      box(cover, -0.142, y + h / 2, z, 0.017, h, 0.064)
      for (const s of sides) box(cover, -0.05, y + h / 2, z + s * 0.028, 0.18, h, 0.005)
      for (const f of [0.15, 0.8]) box(gold, -0.151, y + h * f, z, 0.003, 0.007, 0.051)
    }
    box(stain, -0.253, y + 0.055, 0, 0.032, 0.103, 1.04)
    cross(-0.272, y + 0.057, 0, 0.079)
  }
  book(-0.04, 0.936, -0.19)
  for (let i = 0; i < 3; i++) {
    const y = 0.936 + i * 0.035
    box(paper, -0.043, y + 0.015, 0.245, 0.212, 0.03, 0.147)
    box(i % 2 ? ink : red, -0.043, y + 0.0325, 0.245, 0.224, 0.005, 0.16)
  }
  const trolley = finish()

  // Messwein in two old crates. Only the upper bottles protrude.
  for (const base of [0, 0.4]) {
    box(stain, 0, base + 0.02, 0, 0.55, 0.04, 0.96)
    for (const s of sides) {
      for (const k of sides) {
        box(oak, s * 0.241, base + 0.2, k * 0.446, 0.057, 0.4, 0.064)
        for (const y of [0.095, 0.22, 0.355]) box(iron, s * 0.274, base + y, k * 0.446, 0.004, 0.013, 0.013)
      }
      for (const y of [0.095, 0.219]) {
        box(oak, s * 0.26, base + y, 0, 0.03, 0.098, 0.96)
        box(oak, 0, base + y, s * 0.465, 0.49, 0.098, 0.03)
      }
      box(stain, 0, base + 0.37, s * 0.465, 0.49, 0.06, 0.03)
      box(oak, s * 0.26, base + 0.382, 0, 0.03, 0.036, 0.96)
      for (const k of sides) box(oak, s * 0.26, base + 0.318, k * 0.285, 0.03, 0.092, 0.39)
    }
    for (const x of [-0.108, 0.108])
      for (let i = 0; i < 5; i++) {
        if (i === 1 && x > 0) continue
        const z = (i - 2) * 0.172,
          y = base + 0.04
        turn(glass, x, y + 0.131, z, 0.065, 0.262)
        turn(glass, x, y + 0.298, z, 0.065, 0.072, 0.023)
        turn(paper, x, y + 0.148, z, 0.066, 0.095)
        turn(red, x, y + 0.167, z, 0.067, 0.014)
        if (base) {
          turn(glass, x, y + 0.37, z, 0.023, 0.072)
          turn(gold, x, y + 0.401, z, 0.027, 0.015)
          turn(cork, x, y + 0.429, z, 0.019, 0.042)
        }
      }
  }
  const label = canvas(512, 120)
  label.fillStyle = '#d0b586'
  label.fillRect(0, 0, 512, 120)
  label.strokeStyle = label.fillStyle = '#541b19'
  label.lineWidth = 5
  label.strokeRect(7, 7, 498, 106)
  label.font = 'bold 66px Georgia,serif'
  label.textAlign = 'center'
  label.fillText('MESSWEIN', 256, 83)
  add(
    mat(0xfff9e8, 0x332315, 6, asTexture(label)),
    new T.PlaneGeometry(0.414, 0.096).rotateY(-Math.PI / 2),
    -0.276,
    0.619,
    0,
  )
  const crate = finish()

  // Upholstered prie-dieu with turned balusters and an open hymnal
  for (const s of sides) {
    box(stain, 0, 0.047, s * 0.382, 0.82, 0.094, 0.093)
    box(oak, 0.248, 0.498, s * 0.382, 0.116, 0.84, 0.093)
    for (const y of [0.15, 0.77, 0.866]) box(gold, 0.248, y, s * 0.382, 0.129, 0.015, 0.105)
  }
  box(oak, -0.19, 0.126, 0, 0.4, 0.074, 0.855)
  box(red, -0.19, 0.203, 0, 0.38, 0.08, 0.835)
  for (let i = -7; i <= 7; i++) turn(gold, -0.383, 0.195, i * 0.052, 0.006, 0.009)
  for (const y of [0.198, 0.82]) box(stain, 0.25, y, 0, 0.116, 0.105, 0.82)
  for (const z of [-0.254, -0.144, 0.144, 0.254]) {
    turn(oak, 0.25, 0.506, z, 0.026, 0.54)
    for (const s of sides) {
      turn(oak, 0.25, 0.5 + s * 0.195, z, 0.048, 0.098, 0.032)
      turn(gold, 0.25, 0.5 + s * 0.136, z, 0.035, 0.015)
    }
  }
  box(stain, 0.25, 0.51, 0, 0.07, 0.55, 0.18)
  cross(0.212, 0.52, 0, 0.244)
  box(oak, 0.218, 0.902, 0, 0.384, 0.067, 0.88)
  box(stain, 0.045, 0.952, 0, 0.03, 0.033, 0.86)
  book(0.222, 0.936, 0)
  const kneeler = finish()

  // Processional candelabrum. Both rims touch the stone at the end of its fall.
  const r = stand.radius
  lathe(gold, [
    [0, 0],
    [r, 0],
    [r, 0.032],
    [0.18, 0.037],
    [0.18, 0.05],
    [0.125, 0.065],
    [0.088, 0.11],
    [0.05, 0.13],
    [0.05, 0.16],
    [0.073, 0.174],
    [0.064, 0.203],
    [0.036, 0.223],
    [0.025, 0.605],
    [0.065, 0.64],
    [0.069, 0.69],
    [0.041, 0.72],
    [0.043, 0.83],
    [0.11, 0.856],
    [r, 0.89],
    [r, 0.91],
    [0.058, 0.91],
    [0.05, 0.941],
    [0, 0.941],
  ])
  for (const y of [0.05, 0.23, 0.605, 0.734]) turn(iron, 0, y, 0, y < 0.1 ? 0.18 : 0.044, 0.009)
  for (const s of sides) {
    const path = new T.CatmullRomCurve3(
      [
        [0, 0.64, 0],
        [s * 0.14, 0.59, 0],
        [s * 0.244, 0.65, 0],
        [s * 0.244, 0.762, 0],
      ].map((p) => new T.Vector3(...p)),
    )
    add(gold, new T.TubeGeometry(path, 18, 0.019, 10, false), 0, 0, 0)
    lathe(
      gold,
      [
        [0.01, 0],
        [0.09, 0.036],
        [0.09, 0.047],
        [0.04, 0.047],
        [0.04, 0.084],
        [0, 0.084],
      ],
      s * 0.244,
      0.746,
      0,
    )
  }
  const wicks = []
  for (const i of [-1, 0, 1]) {
    const x = i * 0.244,
      y = i ? 0.823 : 0.932,
      top = i ? 0.999 : stand.height
    turn(paper, x, (top + y) / 2 - 0.009, 0, 0.033, top - y - 0.018, 0.032)
    for (let j = 0; j < 6; j++) {
      const a = j * 1.047,
        h = 0.023 + rand() * 0.07
      turn(paper, x + 0.032 * Math.cos(a), top - 0.019 - h / 2, 0.032 * Math.sin(a), 0.004, h, 0.007)
    }
    turn(iron, x, top - 0.012, 0, 0.003, 0.024)
    wicks.push([x, top + 0.03])
  }
  return { trolley, crate, kneeler, stand: finish(), wicks }
}
