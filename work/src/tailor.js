import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rng, asTexture, canvas, mesh, vec, matte } from './utils.js'

// Cross sections from the bottom up: height, half width, half depth, forward offset.
// Densely spaced rings define creases and cuffs rather than overlapping cylinders.
export function form(parent, material, rows, x = 0, y = 0, z = 0, rumple = 0, n = 20) {
  const pos = [],
    uv = [],
    index = []
  rows.forEach(([h, w, d = w, offset = 0], j) => {
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        a = (u - 0.5) * Math.PI * 2
      const fold =
        rumple *
        (Math.cos(7 * a + 4 * h) + 0.53 * Math.cos(13 * a - 23 * h) + 0.61 * Math.cos(3 * a + 54 * h))
      pos.push(Math.sin(a) * (w + fold), h + 0.64 * fold, offset + Math.cos(a) * (d + fold))
      uv.push(u, (h - rows[0][0]) / (rows.at(-1)[0] - rows[0][0]))
      const k = j * (n + 1) + i
      if (i < n && j < rows.length - 1) index.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1)
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return mesh(parent, geo, material, x, y, z)
}

export function cord(parent, mat, path, r = 0.0025, segments = 14, sides = 6) {
  const curve = new T.CatmullRomCurve3(path.map((p) => vec(...p)))
  return mesh(parent, new T.TubeGeometry(curve, segments, r, sides, false), mat)
}

export function textile(seed, rough) {
  const c = canvas(384),
    rand = rng(seed)
  c.fillStyle = '#ccc8c0'
  c.fillRect(0, 0, 384, 384)
  for (let i = 0; i < 155; i++) {
    const x = rand() * 384,
      y = rand() * 384,
      r = 4 + rand() ** 2 * (rough ? 60 : 18)
    const stain = c.createRadialGradient(x, y, 0, x, y, r)
    stain.addColorStop(0, rough ? (i % 3 ? '#32261999' : '#692e1f91') : '#1b241f4c')
    stain.addColorStop(1, '#3b2c1b00')
    c.fillStyle = stain
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  for (let i = 0; i < 5400; i++) {
    c.fillStyle = i % 5 ? '#18110e65' : '#f5dbc88c'
    c.fillRect(rand() * 384, rand() * 384, rand() * 2, 1 + rand() ** 10 * (rough ? 32 : 5))
  }
  const map = c.getImageData(0, 0, 384, 384)
  for (let i = 0; i < map.data.length; i += 4) {
    const f = (rand() - 0.5) * 64 + Math.sin((i / 4 + Math.floor(i / 1536)) * Math.PI * 0.67) * 13
    for (let j = 0; j < 3; j++) map.data[i + j] += f
  }
  c.putImageData(map, 0, 0)
  return asTexture(c)
}

export function cloth(color, map, light = 0.035) {
  return matte(color, { map, emissive: color, emissiveMap: map, emissiveIntensity: light })
}

// Batch only the pieces rigidly attached to one bone. Subgroups can still animate.
export function stitch(root) {
  const byMaterial = new Map()
  for (const part of root.children) {
    if (!part.isMesh) continue
    const list = byMaterial.get(part.material) || []
    list.push(part)
    byMaterial.set(part.material, list)
  }
  for (const [mat, parts] of byMaterial) {
    if (parts.length < 2) continue
    const pieces = parts.map((part) => {
      part.updateMatrix()
      root.remove(part)
      return part.geometry.applyMatrix4(part.matrix)
    })
    mesh(root, mergeGeometries(pieces), mat)
    pieces.forEach((g) => g.dispose())
  }
}
