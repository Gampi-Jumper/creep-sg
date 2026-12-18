import * as T from 'three'
import { hair, section, features, portraitWidth, portraitU } from './skull.js'
import { group, mesh, ball, matte, rng, clamp } from './utils.js'
import { stitch, cord, cloth } from './tailor.js'

// Wrap one part of the atlas around an individual skull. In addition to the
// changing cross sections the front surface has real eye sockets, nose and jaw.
export function head(parent, id, faces, skin, fabric) {
  const pivot = group(parent, 0, 0.647, 0.09)
  const pos = [],
    uv = [],
    idx = []
  const nx = 80,
    ny = 64
  const { radius, upper, lower, eyes, nose, mouth } = features(id)
  const broad = radius / 76
  pivot.scale.setScalar(1.055)
  const rand = rng(8592 + id)
  const bell = (t) => Math.exp(-t * t)
  for (let j = 0; j <= ny; j++) {
    const v = j / ny,
      t = v * 2 - 1
    const [, , d, offset] = section(t)
    const w = portraitWidth(id, t) * radius
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        a = (u - 0.5) * 2 * Math.PI
      const x = Math.sin(a) * w
      const xx = Math.abs(x)
      const shape =
        14 * bell(x / 13) * bell((t - nose * 0.62) / 0.24) +
        11 * bell(x / 15) * bell((t - nose) / 0.105) -
        4 * bell((xx - eyes) / 18) * bell(t / 0.14) +
        4 * bell((xx - eyes) / 24) * bell((t + 0.14) / 0.072) +
        7 * bell((xx - 44) / 23) * bell((t - 0.23) / 0.16) +
        6 * bell(x / 33) * bell((t - mouth) / 0.125) +
        7 * bell(x / 25) * bell((t - 0.84) / 0.12)
      pos.push(
        x * 0.001,
        -t * (t < 0 ? upper : lower) * 0.001,
        0.001 * (Math.cos(a) * d + offset + shape * clamp(Math.cos(a) * 2, 0, 1)),
      )
      uv.push(((id % 3) + 0.001 + 0.998 * portraitU(a)) / 3, (Math.floor(id / 3) + 0.001 + 0.998 * v) / 3)
      const k = j * (nx + 1) + i
      if (i < nx && j < ny) idx.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const face = matte(0xffffff, {
    map: faces,
    emissive: 0xe6e9ed,
    emissiveMap: faces,
    emissiveIntensity: 0.318,
  })
  mesh(pivot, geo, face)
  for (const s of [-1, 1]) {
    ball(pivot, skin, s * 0.075 * broad, -0.017, -0.004, 0.014, 0.032, 0.018)
    cord(
      pivot,
      skin,
      [
        [s * 0.084 * broad, -0.03, 0.004],
        [s * 0.091 * broad, 0.001, -0.003],
        [s * 0.081 * broad, 0.007, -0.011],
      ],
      0.004,
    )
  }
  if (hair[id]) {
    const mat = cloth(hair[id], fabric)
    const long = id >= 6
    const side = id === 6 ? 0.115 : 0.088
    // A cropped hairline with separate locks hanging over the coat on longer cuts.
    ball(pivot, mat, 0, 0.055, -0.05, 0.075 * broad, 0.08, 0.079)
    if (long) ball(pivot, mat, 0, -0.04, -0.08, 0.098, 0.17, 0.064)
    for (let i = 0; i < (long ? 94 : 37); i++) {
      const start = long ? 0.33 : 0.39
      const angle = (start + rand() * (1 - start)) * Math.PI * (i % 2 ? 1 : -1)
      const x = Math.sin(angle) * (long ? side : 0.079) * broad,
        z = Math.cos(angle) * 0.116 - 0.006
      const end = long ? (id === 6 ? -0.157 : -0.211) + rand() * 0.092 : 0.014 + rand() * 0.045
      const curl = long ? (id === 6 ? Math.cos(angle * 2) * 0.017 : 0.008) : 0
      const strand = cord(
        pivot,
        mat,
        [
          [x * 0.13, upper * 0.001 + 0.003, -0.01],
          [x * 0.74, upper * 0.00084, z * 0.81],
          [x, 0.062, z],
          [x * (long ? 1.1 : 1.02), (0.07 + end) / 2, z + curl],
          [x * (long ? 1.2 : 0.9), end, z + (rand() - 0.5) * 0.031],
        ],
        0.0016 + rand() * (long ? 0.006 : 0.0036),
        10,
        5,
      )
      // Taper the loose end instead of leaving a flat tube facing the camera.
      const pos = strand.geometry.attributes.position
      const tip = new T.Vector3(x * (long ? 1.19 : 0.91), end, z)
      for (let j = pos.count - 6; j < pos.count; j++) {
        const p = new T.Vector3().fromBufferAttribute(pos, j).lerp(tip, 0.92)
        pos.setXYZ(j, p.x, p.y, p.z)
      }
      strand.castShadow = false
    }
  }
  if (id === 0) {
    const beard = cloth(0x3e3632, fabric)
    for (let i = 0; i < 54; i++) {
      const x = (rand() - 0.5) * 0.125
      const zz = 0.073 - x * x * 11
      cord(
        pivot,
        beard,
        [
          [x, -0.077, zz],
          [x * 0.94, -0.105, zz + 0.003],
          [x * 0.85, -0.151 + Math.abs(x) * 0.69 - rand() * 0.009, zz - 0.018],
        ],
        0.004,
        6,
        5,
      )
    }
  }
  stitch(pivot)
  return pivot
}
