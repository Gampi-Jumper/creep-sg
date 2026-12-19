import * as T from 'three'
import { box, tube, mesh, matte, vec, canvas, asTexture, group } from './utils'
import { worn } from './wear'
import { shade } from './remnants'

const rubber = matte(0x121314), rim = matte(0x6f7375), dark = matte(0x1b1d1f), pane = matte(0x18232a),
  white = matte(0xc9c9bd), red = matte(0x5c1512), seam = matte(0x202223), cloth = matte(0x2c2a29)
// Painted parts stay separate, so every car can carry its own colour.
export const lacquer = worn(matte(0xffffff), 'vehicle')
lacquer.userData.tinted = true
export const flasher = new T.MeshBasicMaterial({ color: 0xff8412 })
export const carColors = [0x8d9296, 0x2d3236, 0xb9b8b0, 0x5d1f1c, 0x24394d, 0x3e4a3c, 0x6f6455, 0x15181b]

let plates
function plate(text) {
  plates ??= new Map()
  if (plates.has(text)) return plates.get(text)
  const c = canvas(256, 64)
  c.fillStyle = '#c8c7bb'
  c.fillRect(0, 0, 256, 64)
  c.fillStyle = '#a12420'
  c.fillRect(9, 13, 30, 36)
  c.fillStyle = '#d8d6c9'
  c.fillRect(20, 18, 8, 26)
  c.fillRect(12, 27, 24, 8)
  c.fillStyle = '#17181a'
  c.font = 'bold 46px Arial'
  c.fillText(text, 48, 49, 160)
  c.fillStyle = '#397246'
  c.fillRect(216, 13, 30, 36)
  c.fillStyle = 'rgba(66,52,36,.46)'
  for (let i = 0; i < 60; i++) c.fillRect((i * 67) % 256, 64 - ((i * 37) % 41), 14, 5)
  plates.set(text, matte(0xffffff, { map: asTexture(c) }))
  return plates.get(text)
}
function slab(g, mat, outline, width, top = 1, base = 0, height = 1) {
  const s = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
  const bevel = top === 1 ? 0.045 : 0
  const geo = new T.ExtrudeGeometry(s, {
    depth: width - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    steps: 1,
  }).translate(0, 0, -width / 2 + bevel)
  const p = geo.attributes.position
  if (top !== 1)
    for (let i = 0; i < p.count; i++)
      p.setZ(i, p.getZ(i) * (1 + (top - 1) * Math.min(1, Math.max(0, (p.getY(i) - base) / height))))
  geo.computeVertexNormals()
  return mesh(g, geo, mat)
}
// Side view along +X, cut out around both axles.
function flank(front, rear, hood, belt, tail) {
  const r = 0.365, y = 0.3
  const arch = (x) => Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI - (i * Math.PI) / 8
    return [x + Math.cos(a) * r, y + Math.sin(a) * r]
  })
  return [[-rear, 0.31], ...arch(-rear + 0.8), ...arch(front - 0.77), [front - 0.05, 0.3], [front, 0.52],
    [front - 0.09, 0.71], ...hood, ...belt, [-rear + 0.04, tail], [-rear - 0.03, 0.55]]
}
export const bodies = [
  { name: 'SG 27416', front: 1.98, rear: 1.86, width: 1.7, hood: [[1.62, 0.83], [0.93, 0.94]], belt: [[-1.72, 0.98]], tail: 0.9,
    cabin: [[1.0, 0.92], [0.3, 1.42], [-1.32, 1.43], [-1.8, 0.95]], roof: [[0.37, 1.385], [0.24, 1.45], [-1.3, 1.475], [-1.43, 1.39]], posts: [[1.0, 0.94, 0.31, 1.42], [-0.45, 0.96, -0.45, 1.43], [-1.77, 0.97, -1.33, 1.43]] },
  { name: 'SG 108 552', front: 2.22, rear: 2.31, width: 1.78, hood: [[1.8, 0.85], [1.02, 0.96]], belt: [[-2.17, 1.0]], tail: 0.92,
    cabin: [[1.1, 0.94], [0.34, 1.44], [-1.86, 1.43], [-2.25, 0.97]], roof: [[0.42, 1.41], [0.28, 1.47], [-1.85, 1.475], [-1.98, 1.39]], posts: [[1.1, 0.95, 0.36, 1.44], [-0.33, 0.97, -0.33, 1.45], [-1.36, 0.97, -1.36, 1.45], [-2.23, 0.99, -1.88, 1.43]] },
  { name: 'SG 64 190', front: 2.36, rear: 2.5, width: 1.94, hood: [[2.07, 0.98], [1.62, 1.17]], belt: [[-2.44, 1.2]], tail: 1.12, van: true,
    cabin: [[1.7, 1.15], [1.12, 1.88], [0.22, 1.9], [0.22, 1.15]], roof: [[1.19, 1.84], [1.06, 1.95], [-2.4, 1.98], [-2.47, 1.14], [0.19, 1.14], [0.19, 1.86]], posts: [[1.7, 1.17, 1.13, 1.87], [0.24, 1.17, 0.24, 1.88]] },
]
export function car(body, { open = false, hazard = false } = {}) {
  const { front, rear, width, hood, belt, tail, cabin, roof, posts, van, name } = body
  const g = new T.Group(), half = width / 2
  const under = group(g, 0, 0.02, 0)
  for (const x of [-1, 0, 1]) shade(under, (front - rear) / 2 + x * 1.1, 0, 2.5, width + 0.9)
  slab(g, lacquer, flank(front, rear, hood, belt, tail), width)
  box(g, dark, (front - rear) / 2, 0.42, 0, front + rear - 0.5, 0.36, width - 0.42)
  const base = cabin[0][1], height = roof[2][1] - base
  const narrow = van ? 0.93 : 0.82
  slab(g, pane, cabin, width - 0.11, narrow, base, height)
  slab(g, lacquer, roof, van ? width - 0.02 : width - 0.07, narrow, base, height)
  const side = (x, y, out = 0) => (half - (van ? 0.03 : 0.06) + out) * (1 + (narrow - 1) * Math.max(0, (y - base) / height))
  for (const s of [-1, 1]) {
    for (const [x, y, u, v] of posts)
      tube(g, lacquer, vec(x, y, s * side(x, y)), vec(u, v, s * side(u, v)), 0.042, 0.036, 6)
    for (const x of van ? [0.2, 1.22] : [-0.45, 0.83]) box(g, seam, x, 0.67, s * (half + 0.002), 0.014, 0.56, 0.008)
    box(g, dark, (front - rear) / 2, 0.35, s * (half - 0.012), front + rear - 1.95, 0.11, 0.06)
    if (!van) box(g, seam, -0.28, 0.86, s * (half + 0.013), 0.17, 0.033, 0.025)
    const mirror = cabin[0][0] - 0.2
    box(g, lacquer, mirror, base + 0.11, s * (half + 0.1), 0.1, 0.13, 0.19)
    box(g, pane, mirror - 0.053, base + 0.11, s * (half + 0.1), 0.01, 0.1, 0.15)
    for (const x of [front - 0.77, -rear + 0.8]) {
      const flat = open && s === 1 && x > 0 ? 0.045 : 0
      tube(g, rubber, vec(x, 0.3 - flat, s * (half - 0.2)), vec(x, 0.3 - flat, s * (half + 0.004)), 0.31, 0.31, 18)
      tube(g, rim, vec(x, 0.3 - flat, s * half), vec(x, 0.3 - flat, s * (half + 0.014)), 0.19, 0.17, 12)
      tube(g, dark, vec(x, 0.3 - flat, s * half), vec(x, 0.3 - flat, s * (half + 0.02)), 0.06, 0.06, 8)
    }
    box(g, white, front - 0.035, 0.635, s * (half - 0.26), 0.1, 0.12, 0.34)
    box(g, red, -rear - 0.006, 0.79, s * (half - 0.13), 0.06, van ? 0.34 : 0.19, 0.17)
    for (const x of [front - 0.04, -rear - 0.035])
      box(g, hazard ? flasher : matte(0x6b3c14), x, x > 0 ? 0.53 : 0.655, s * (half - 0.13), 0.045, 0.055, 0.14)
  }
  box(g, dark, front - 0.015, 0.41, 0, 0.1, 0.2, width - 0.2)
  box(g, dark, -rear - 0.02, 0.42, 0, 0.1, 0.17, width - 0.2)
  box(g, dark, front - 0.035, 0.6, 0, 0.06, 0.09, width - 0.8)
  for (const [x, a] of [[front + 0.043, Math.PI / 2], [-rear - 0.078, -Math.PI / 2]]) {
    const p = mesh(g, new T.PlaneGeometry(x > 0 ? 0.31 : 0.5, 0.11), plate(name), x, x > 0 ? 0.42 : 0.59, 0)
    p.rotation.y = a
  }
  if (open) {
    // The driver left in a hurry. Dark cabin, seat and a door that never closed.
    box(g, dark, 0.2, 0.7, half - 0.02, 1.2, 0.5, 0.062)
    box(g, cloth, -0.1, 0.72, half - 0.34, 0.5, 0.16, 0.5)
    const door = group(g, 0.82, 0, half)
    door.rotation.y = 1.07
    box(door, lacquer, -0.6, 0.67, 0, 1.18, 0.6, 0.06)
    box(door, cloth, -0.6, 0.68, -0.035, 1.05, 0.48, 0.02)
    tube(door, lacquer, vec(-0.04, 0.97, 0), vec(-0.5, 1.39, -0.05), 0.022, 0.022, 6)
    tube(door, lacquer, vec(-0.5, 1.39, -0.05), vec(-1.16, 1.4, -0.05), 0.022, 0.022, 6)
    tube(door, lacquer, vec(-1.16, 1.4, -0.05), vec(-1.17, 0.97, 0), 0.022, 0.022, 6)
  }
  return g
}
