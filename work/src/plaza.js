import * as T from 'three'
import { rng, canvas, asTexture, vec, group, box, ball, tube, matte, mesh } from './utils'

// Surveyed against the local SWISSIMAGE tile, in 40 cm sample space.
const plaza = [
  [407, 759],
  [512, 549],
  [616, 555],
  [644, 500],
  [856, 428],
  [971, 668],
  [726, 757],
  [671, 671],
  [472, 739],
  [431, 799],
]
const lawns = [
  [
    [453, 715],
    [475, 666],
    [504, 678],
    [491, 704],
  ],
  [
    [478, 658],
    [506, 600],
    [528, 665],
    [516, 673],
  ],
  [
    [517, 630],
    [583, 609],
    [591, 611],
    [553, 653],
    [536, 661],
    [532, 656],
  ],
  [
    [563, 650],
    [598, 609],
    [650, 588],
    [659, 587],
    [698, 622],
    [686, 632],
    [586, 665],
  ],
  [
    [665, 579],
    [722, 546],
    [727, 550],
    [710, 616],
    [702, 611],
  ],
  [
    [733, 558],
    [756, 550],
    [765, 554],
    [751, 599],
    [718, 610],
  ],
  [
    [768, 531],
    [825, 512],
    [841, 552],
    [820, 560],
    [774, 543],
  ],
  [
    [767, 554],
    [816, 574],
    [828, 593],
    [756, 608],
  ],
  [
    [744, 619],
    [817, 603],
    [831, 618],
    [789, 677],
    [730, 700],
  ],
  [
    [847, 613],
    [862, 609],
    [875, 649],
    [800, 676],
  ],
]
export function paving() {
  const c = canvas(3072, 2560)
  function path(points) {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.closePath()
  }
  c.scale(3072 / 600, 2560 / 500)
  c.translate(-400, -360)
  path(plaza)
  c.clip()
  c.fillStyle = '#000'
  c.fillRect(400, 360, 600, 500)
  c.lineJoin = c.lineCap = 'round'
  for (const area of lawns) {
    path(area)
    c.lineWidth = 1.33
    c.strokeStyle = '#0000ff'
    c.stroke()
    c.lineWidth = 0.87
    c.strokeStyle = '#ff0000'
    c.stroke()
    c.fillStyle = '#00ff00'
    c.fill()
  }
  const tex = asTexture(c)
  tex.colorSpace = T.NoColorSpace
  tex.flipY = false
  return tex
}
export function furnishings(parent, ground, city) {
  const iron = matte(0x273538),
    wood = matte(0x946344)
  for (const [x, z] of [
    [23, 57],
    [29, 55],
    [79, 28],
    [118, 14],
    [14, 82],
    [54, 68],
    [106, 76],
    [118, 72],
  ]) {
    const p = group(parent, x, ground(x, z), z)
    p.rotation.y = 0.31
    for (let dx = -0.968; dx <= 0.97; dx += 0.484)
      city.obstacle(x + dx * Math.cos(0.31), z - dx * Math.sin(0.31), 0.256)
    const dark = matte(0x795239)
    for (let i = -2; i <= 2; i++)
      box(p, i % 2 === 0 ? wood : dark, 0, 0.46, 0.11 * i, 2.35, 0.055, 0.099)
    for (let i = 0; i < 3; i++) {
      const y = 0.658 + i * 0.12
      box(p, i === 1 ? dark : wood, 0, y, -0.251 - 0.02 * i, 2.35, 0.103, 0.046).rotation.x = -0.155
    }
    for (const dx of [-0.95, 0.95]) {
      box(p, iron, dx, 0.397, 0, 0.064, 0.08, 0.58)
      for (const s of [-1, 1]) {
        tube(p, iron, vec(dx, -0.08, s * 0.221), vec(dx, 0.427, s * 0.175), 0.045, 0.033)
        tube(p, iron, vec(dx, 0.4, s * 0.194), vec(dx, 0.66, s * 0.184), 0.027)
      }
      box(p, dark, dx, 0.68, 0, 0.081, 0.04, 0.472)
      tube(p, iron, vec(dx, 0.39, -0.226), vec(dx, 0.906, -0.334), 0.03)
    }
  }
}

// Distribute fine grass in projected metres using the same boundaries as the mowing mask.
export function turf(scene, ground) {
  const blades = [],
    r = rng(48261)
  const grass = matte(0xffffff, { side: T.DoubleSide, vertexColors: true })
  grass.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;',
    )
  }
  const border = matte(0xb7ae9c, { vertexColors: true })
  const rim = [],
    tones = []
  const coping = (a, b) => {
    const count = Math.ceil(a.distanceTo(b) / 0.66)
    const axis = b.clone().sub(a).normalize()
    const side = new T.Vector2(axis.y, -axis.x)
    for (let i = 0; i < count; i++) {
      const p = a
        .clone()
        .lerp(b, i / count)
        .addScaledVector(axis, 0.006)
      const q = a
        .clone()
        .lerp(b, (i + 1) / count)
        .addScaledVector(axis, -0.006)
      const at = (v, s, h) => [v.x + s * side.x, ground(v.x, v.y) + h, v.y + s * side.y]
      const block = [
        at(p, -0.07, 0.024),
        at(q, -0.07, 0.024),
        at(q, 0.07, 0.024),
        at(p, 0.07, 0.024),
        at(p, -0.07, -0.046),
        at(q, -0.07, -0.046),
        at(q, 0.07, -0.046),
        at(p, 0.07, -0.046),
      ]
      const tone = 0.69 + r() * 0.29
      for (const index of [0, 1, 2, 0, 2, 3, 4, 5, 1, 4, 1, 0, 3, 2, 6, 3, 6, 7]) {
        rim.push(...block[index])
        tones.push(tone, tone, tone)
      }
    }
  }
  for (const loop of lawns) {
    const verts = loop.map(([u, v]) => new T.Vector2(u * 0.4 - 200, v * 0.4 - 185))
    for (let j = 0; j < verts.length; j++) coping(verts[j], verts[(j + 1) % verts.length])
    const origin = verts.reduce((v, k) => v.add(k), new T.Vector2()).divideScalar(verts.length)
    const base = ground(origin.x, origin.y)
    const shape = T.ShapeUtils.triangulateShape(verts, [])
    const coords = [],
      colors = []
    for (const face of shape) {
      const [a, b, c] = face.map((i) => verts[i])
      const area = 0.5 * Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))
      for (let i = 0; i < area * 16; i++) {
        let u = r(),
          v = r()
        if (u + v > 1) {
          u = 1 - u
          v = 1 - v
        }
        let x = a.x + (b.x - a.x) * u + (c.x - a.x) * v,
          z = a.y + (b.y - a.y) * u + (c.y - a.y) * v
        const y = ground(x, z) - base - 0.014
        x -= origin.x
        z -= origin.y
        const tone = 0.69 + r() * 0.46
        for (let j = 0; j < 3; j++) {
          const phi = r() * 6.28,
            dx = 0.011 * Math.cos(phi),
            dz = 0.011 * Math.sin(phi)
          const px = x + r() * 0.08,
            pz = z + r() * 0.08
          coords.push(
            px - dx,
            y,
            pz - dz,
            px + dx,
            y,
            pz + dz,
            px + dz * 1.43,
            y + 0.031 + r() * 0.042,
            pz - dx * 0.97,
          )
          colors.push(0.066, 0.129, 0.021, 0.083, 0.148, 0.029, 0.256 * tone, 0.36 * tone, 0.057 * tone)
        }
      }
    }
    const g = new T.BufferGeometry()
    const normals = new Float32Array(coords.length)
    for (let i = 1; i < normals.length; i += 3) normals[i] = 1
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    g.setAttribute('normal', new T.BufferAttribute(normals, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const patch = mesh(scene, g, grass, origin.x, base, origin.y)
    patch.castShadow = false
    blades.push(patch)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(rim, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  g.computeVertexNormals()
  border.side = T.DoubleSide
  mesh(scene, g, border).castShadow = false
  return blades
}
