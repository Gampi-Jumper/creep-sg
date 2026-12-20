import { cabin, displays, fixtures } from './cabin'
import { worn } from './wear'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { vec, matte, group, mesh } from './utils'
import { block, rod, part, panel, steel, white, rubber, light, slate, dark } from './transitKit'
import { ends, doorAt, dest } from './timetable.js'
const lacquer = matte(0xb22222, { emissive: 0x550908, side: T.DoubleSide })
const mask = matte(0x131923, { emissive: 0x080f13 })
const windshield = matte(0x344758, { emissive: 0x172432, side: T.DoubleSide })
const windowGlass = matte(0x32484c, {
  emissive: 0x19292e,
  opacity: 0.12,
  side: T.DoubleSide,
  forceSinglePass: true,
  transparent: true,
  depthWrite: false,
})
worn(windowGlass, 'glass', { moving: true })
worn(windshield, 'glass', { moving: true })
worn(lacquer, 'vehicle', { moving: true })
const tail = new T.MeshBasicMaterial({ color: 0xff2420 })
const lining = new T.MeshBasicMaterial({ color: 0x8e8b71 })
const poles = new T.MeshBasicMaterial({ color: 0xe1ac51 })
const illuminated = new T.MeshBasicMaterial({ vertexColors: true })
fixtures.push(illuminated)
const exterior = matte(0xffffff, { vertexColors: true, emissive: 0x0b0d11, side: T.DoubleSide })

worn(exterior, 'vehicle', { moving: true })

// Bake rigid subassemblies once. Each articulated body keeps its own pivot.
// Glass, illuminated cabin surfaces and destination signs use separate passes.
function bake(g) {
  g.updateMatrixWorld(true)
  const batches = new Map()
  g.traverse((m) => {
    if (!m.isMesh) return
    let mat = m.material
    const geo = m.geometry.clone().applyMatrix4(m.matrixWorld)
    if (!mat.transparent && !mat.map && mat !== lacquer && mat !== windshield) {
      const colors = new Float32Array(geo.attributes.position.count * 3)
      for (let i = 0; i < colors.length; i += 3) mat.color.toArray(colors, i)
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
      mat = mat.isMeshBasicMaterial ? illuminated : exterior
    }
    if (!batches.has(mat)) batches.set(mat, [])
    batches.get(mat).push(geo)
  })
  g.clear()
  for (const [m, geos] of batches) {
    const item = mesh(g, mergeGeometries(geos), m)
    item.castShadow = false
  }
  return g
}
function leaf() {
  const g = new T.Group()
  block(g, white, 0, 0.581, 0, 0.674, 0.422, 0.056)
  block(g, mask, 0, 2.571, 0, 0.674, 0.336, 0.062)
  for (const k of [-1, 1]) {
    block(g, white, k * 0.304, 1.591, 0, 0.066, 1.684, 0.06)
    block(g, mask, k * 0.27, 1.591, 0, 0.041, 1.684, 0.076)
    block(g, mask, 0, 1.601 + k * 0.814, 0, 0.567, 0.071, 0.075)
    block(g, steel, k * 0.331, 1.574, 0, 0.014, 2.406, 0.069)
  }
  block(g, windowGlass, 0, 1.601, 0, 0.516, 1.61, 0.014)
  block(g, steel, 0, 0.614, -0.038, 0.593, 0.056, 0.018)
  block(g, steel, 0, 0.413, 0.04, 0.674, 0.061, 0.026)
  block(g, poles, 0.298, 1.208, 0.04, 0.083, 0.081, 0.021)
  return bake(g)
}
function cab(g, x, sign, front) {
  const c = part(g, x, 0, 0, (sign * Math.PI) / 2)
  // Faceted, raked windscreen and a nose tapering into the underframe.
  const rows = [
    [0.24, 0.88, -0.21],
    [0.53, 1.045, -0.04],
    [1.05, 1.096, 0],
    [1.28, 1.065, -0.025],
    [2.84, 0.966, -0.518],
    [3.18, 0.91, -0.67],
    [3.352, 0.872, -0.828],
  ]
  for (let k = 0; k < rows.length - 1; k++) {
    const [y, w, z] = rows[k],
      [Y, W, Z] = rows[k + 1]
    const m = k === 3 ? windshield : k === 4 ? mask : lacquer
    panel(c, m, [-w, y, z], [w, y, z], [W, Y, Z], [-W, Y, Z])
    for (const s of [-1, 1]) {
      const a = [w * s, y, z],
        b = [W * s, Y, Z],
        d = [s * 1.186, y, -1.156],
        e = [s * 1.186, Y, -1.156]
      panel(c, k === 3 ? mask : lacquer, a, d, e, b)
      if (k === 3) rod(c, rubber, a, b, 0.036)
    }
  }
  block(c, lacquer, 0, 3.329, -1.005, 1.821, 0.071, 0.37)
  // Low pilot, coupling socket and protective rubber lip below the cab.
  block(c, rubber, 0, 0.218, -0.743, 1.822, 0.239, 1.047)
  block(c, slate, 0, 0.209, -0.211, 1.628, 0.084, 0.064)
  block(c, mask, 0, 0.529, -0.013, 0.758, 0.343, 0.123)
  block(c, rubber, 0, 0.565, 0.069, 0.32, 0.243, 0.182)
  if (front) block(c, light, 0, 3.248, -0.692, 0.204, 0.071, 0.062)
  for (const s of [-1, 1]) {
    const f = part(c, s * 0.805, 0.938, 0.014)
    f.rotation.z = s * 0.14
    block(f, mask, 0, 0, 0, 0.463, 0.328, 0.048)
    block(f, front ? light : tail, 0, 0.038, 0.032, 0.33, 0.073, 0.022)
    block(f, front ? light : tail, s * 0.13, -0.035, 0.031, 0.053, 0.106, 0.02)
    block(f, steel, 0, -0.113, 0.04, 0.306, 0.01, 0.023)
    rod(c, dark, [0, 1.292, 0.007], [s * 0.743, 1.528, -0.076], 0.014)
    rod(c, rubber, [s * 0.1, 1.473, -0.07], [s * 0.891, 1.548, -0.072], 0.019)
    rod(c, steel, [s * 0.74, 0.255, -0.194], [s * 0.854, 0.286, -0.189], 0.016)
    rod(c, dark, [s * 1.155, 2.446, -1.043], [s * 1.294, 2.408, -0.909], 0.033)
    block(c, mask, s * 1.282, 2.336, -0.876, 0.092, 0.164, 0.119)
    block(c, steel, s * 1.287, 2.336, -0.941, 0.081, 0.133, 0.015)
    // Narrow quarter lights flank the driver's windscreen.
    panel(
      c,
      windshield,
      [s * 1.174, 1.39, -0.979],
      [s * 1.096, 1.39, -0.29],
      [s * 1.04, 2.64, -0.558],
      [s * 1.17, 2.64, -1.023],
    )
  }
  block(c, white, 0, 1.205, -0.006, 2.1, 0.064, 0.031)
}
function carriage(index, dir, kit, door, signs) {
  const left = ends[index],
    right = ends[index + 1],
    half = (right - left) / 2
  const end = index === 0 ? -1 : index === 5 ? 1 : 0
  const a = -half + (end === -1 ? 1.14 : 0.232),
    b = half - (end === 1 ? 1.14 : 0.232)
  const length = b - a,
    mid = (a + b) / 2
  const body = new T.Group(),
    g = new T.Group()
  const short = index === 1 || index === 4
  block(g, rubber, mid, 0.224, 0, length - 0.17, 0.198, 1.98)
  block(g, rubber, mid, 0.336, 0, length, 0.16, 2.182)
  block(g, slate, mid, 0.394, 0, length, 0.071, 2.325)
  block(g, lining, mid, 3.042, 0, length, 0.115, 2.31)
  block(g, lacquer, mid, 3.203, 0, length, 0.303, 2.371)
  block(g, steel, mid, 3.384, 0, length - 0.058, 0.061, 2.22)
  block(g, dark, mid, 3.54, 0, length * 0.608, 0.287, 1.747)
  for (let k = -4; k <= 4; k++) block(g, slate, mid + length * k * 0.066, 3.707, 0, 0.05, 0.059, 1.658)
  if (end) {
    cab(g, end * half, end, end === dir)
    block(g, mask, end * (half - 1.172), 1.773, 0, 0.087, 2.571, 2.333)
  }
  const doorX = doorAt[index] ?? 0
  const doors = [],
    targets = [new T.Group(), new T.Group()]
  for (const side of [-1, 1]) {
    const shell = part(g, mid, 0, side * 1.18, side < 0 ? Math.PI : 0)
    const x = side * (doorX - mid)
    const wall = (l, r) => {
      const w = r - l,
        center = (r + l) / 2
      block(shell, lacquer, center, 0.683, 0, w, 0.927, 0.057)
      block(shell, white, center, 0.916, 0.031, w, 0.083, 0.012)
      block(shell, mask, center, 1.18, 0, w, 0.088, 0.053)
      block(shell, mask, center, 2.881, 0, w, 0.387, 0.051)
      const n = Math.max(1, Math.round(w / 1.67))
      for (let j = 0; j < n; j++) {
        const pos = l + ((j + 0.5) * w) / n
        block(shell, mask, pos - w / n / 2 + 0.047, 1.95, 0, 0.096, 1.55, 0.078)
        block(shell, windowGlass, pos, 1.948, 0, w / n, 1.529, 0.019)
        block(shell, mask, pos, 2.442, 0, w / n, 0.038, 0.051)
      }
      if (w > 2.71)
        kit.sign(
          shell,
          center,
          0.635,
          0.035,
          1.953,
          0.295,
          'Appenzeller Bahnen',
          0,
          '#8f1919',
          '#faf2ed',
        )
    }
    if (short) wall(-length / 2, length / 2)
    else {
      wall(-length / 2, x - 0.709)
      wall(x + 0.709, length / 2)
      block(shell, rubber, x, 2.909, 0, 1.45, 0.33, 0.064)
      block(shell, steel, x, 0.34, 0.02, 1.468, 0.111, 0.162)
      const frame = part(body, doorX, 0, side * 1.197, side < 0 ? Math.PI : 0)
      const step = part(frame, 0, 0, 0)
      block(step, slate, 0, 0.359, -0.132, 1.269, 0.076, 0.27)
      block(step, poles, 0, 0.399, -0.018, 1.266, 0.011, 0.038)
      block(shell, light, x, 2.727, -0.072, 1.256, 0.027, 0.054)
      for (const s of [-1, 1]) {
        block(shell, mask, x + s * 0.71, 1.621, 0, 0.109, 2.5, 0.092)
        const panel = door.clone()
        frame.add(panel)
        doors.push({ panel, s, side, step })
      }
      if (end) {
        const label = part(g, mid, 0, side * 1.18, side < 0 ? Math.PI : 0)
        kit.sign(label, x - side * end * 0.952, 2.026, 0.056, 0.277, 0.362, '2', 0, '#203444')
        for (const [k, target] of targets.entries()) {
          const sign = part(target, mid, 0, side * 1.18, side < 0 ? Math.PI : 0)
          kit.sign(
            sign,
            x - side * end * 1.938,
            2.823,
            0.04,
            2.26,
            0.283,
            destination(dir, k),
            0,
            '#101612',
            '#ffb44f',
          )
        }
      }
    }
    block(shell, light, 0, 2.967, -0.425, length - 0.12, 0.057, 0.097)
    block(shell, steel, 0, 2.623, -0.37, length, 0.04, 0.04)
  }
  if (end)
    for (const [k, target] of targets.entries()) {
      const head = part(target, end * half, 0, 0, (end * Math.PI) / 2)
      const sign = part(head, 0, 2.789, -0.481)
      sign.rotation.x = -0.308
      kit.sign(sign, 0, 0, 0.029, 1.756, 0.289, destination(dir, k), 0, '#101612', '#ffb44f')
    }
  // One two-axle bogie per section.
  const axle = end ? end * 2.6 : short ? 0 : index === 2 ? -2.993 : 2.993
  for (const s of [-1, 1]) {
    block(g, dark, axle, 0.318, s * 0.729, 2.39, 0.237, 0.131)
    for (const d of [-0.85, 0.85]) {
      rod(g, rubber, [axle + d, 0.292, 0.432 * s], [axle + d, 0.292, 0.589 * s], 0.292, 16)
      rod(g, steel, [axle + d, 0.292, 0.584 * s], [axle + d, 0.292, 0.638 * s], 0.187)
    }
  }
  const interior = cabin(index, signs)
  body.add(bake(g), interior, ...targets)
  return { body, doors, targets, half, power: interior.power }
}
function destination(dir, k) {
  return (k ? 'S22   ' : 'S21   ') + dest(dir === -1, k)
}

function joint() {
  const g = new T.Group()
  block(g, rubber, 0, 0.337, 0, 0.945, 0.172, 2.13)
  block(g, rubber, 0, 2.78, 0, 0.945, 0.776, 2.13)
  for (const side of [-1, 1]) {
    block(g, rubber, 0, 1.71, side * 0.811, 0.936, 2.686, 0.511)
    for (let i = -3; i <= 3; i++) block(g, dark, i * 0.095, 1.785, side * 0.814, 0.047, 2.904, 0.573)
  }
  return bake(g)
}
function pickup() {
  const g = new T.Group()
  for (const side of [-1, 1]) {
    rod(g, dark, [-0.8, 3.69, side * 0.353], [0.88, 4.57, side * 0.33], 0.049)
    rod(g, steel, [0.88, 4.57, side * 0.33], [-0.58, 5.534, side * 0.214], 0.033)
  }
  for (const dx of [-0.09, 0.09])
    rod(g, dark, [-0.58 + dx, 5.534, -0.81], [-0.58 + dx, 5.534, 0.81], 0.031)
  return bake(g)
}
export function tangent(r, s) {
  const a = r.at(s - 0.83),
    b = r.at(s + 0.83)
  return Math.atan2(a.z - b.z, b.x - a.x)
}
function pose(object, a, b) {
  object.position.set((a.x + b.x) / 2, 0.039 + (a.y + b.y) / 2, (a.z + b.z) / 2)
  object.rotation.set(
    0,
    Math.atan2(a.z - b.z, b.x - a.x),
    Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)),
    'YXZ',
  )
}
export function tango(scene, route, kit, bulbs) {
  const root = group(scene)
  const door = leaf(),
    connector = joint(),
    collector = pickup()
  const signs = displays()
  const cars = ends.slice(1).map((_, i) => carriage(i, route.dir, kit, door, signs))
  const joints = ends.slice(1, -1).map(() => connector.clone())
  root.add(...cars.map((c) => c.body), ...joints, collector)
  const lamps = []
  for (const d of [-1, 1]) {
    const bulb = { position: vec(), axis: vec(), tint: 0xfff2cd, level: 11, moving: true }
    bulbs.push(bulb)
    lamps.push(bulb)
  }
  function move(state, ride) {
    root.visible = !!state
    if (!state) {
      for (const l of lamps) l.position.set(0, -500, 0)
      return
    }
    const { s, doors, platform, line } = state
    signs.update(state, ride?.requested ?? null)
    const points = state.points
    for (const [i, c] of cars.entries()) {
      pose(c.body, points[i], points[i + 1])
      c.power?.(state.time)
      for (const leaf of c.doors) {
        const slide = leaf.side === platform ? doors : 0
        if (leaf.s === 1) leaf.step.position.z = 0.29 * Math.min(1, slide * 3)
        leaf.panel.position.set(
          leaf.s * (0.352 + 0.645 * slide),
          0,
          0.011 + 0.077 * Math.min(1, slide * 4),
        )
      }
      c.targets[0].visible = !line
      c.targets[1].visible = !!line
      if (i < 5) {
        const d = s + ends[i + 1]
        pose(joints[i], route.at(d - 0.52), route.at(d + 0.52))
      }
    }
    const d = s - route.dir * 13
    pose(collector, route.at(d - 1), route.at(d + 1))
    const front = route.dir === 1 ? cars[5] : cars[0]
    for (const [k, l] of lamps.entries()) {
      l.position.set(route.dir * (front.half + 0.135), 0.959, k === 0 ? 0.797 : -0.797)
      front.body.localToWorld(l.position)
      l.axis.set(route.dir, 0, 0).applyQuaternion(front.body.quaternion)
    }
  }
  move.cars = cars
  move(null)
  return move
}
