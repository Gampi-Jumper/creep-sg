import * as T from 'three'
import { group, box, tube, matte, mesh, vec, TAU, rng, canvas } from './utils'
const steel = matte(0x797d7f),
  graphite = matte(0x27292b),
  tyre = matte(0x18191a),
  paint = matte(0x525e57)
const copper = matte(0x645145)
export function bicycle() {
  const g = new T.Group()
  const frame = group(g)
  frame.rotation.x = -0.145
  const rim = (x, y, r, mat, w, z = 0, n = 30) =>
    mesh(frame, new T.TorusGeometry(r, w, 6, n), mat, x, y, z)
  for (const x of [-0.537, 0.537]) {
    rim(x, 0.339, 0.319, tyre, 0.023)
    rim(x, 0.339, 0.295, steel, 0.009)
    tube(frame, steel, vec(x, 0.339, -0.074), vec(x, 0.339, 0.074), 0.023)
    for (let j = 0; j < 13; j++) {
      const angle = (j * TAU) / 26
      const dx = 0.291 * Math.sin(angle),
        dy = 0.291 * Math.cos(angle)
      tube(frame, steel, vec(x + dx, 0.339 + dy, 0), vec(x - dx, 0.339 - dy, 0), 0.0025, 0.0025, 3)
    }
    const fender = mesh(frame, new T.TorusGeometry(0.357, 0.011, 5, 19, 2.3), graphite, x, 0.339, 0)
    fender.rotation.z = x < 0 ? 0.62 : 0.24
  }
  function bar(a, b, m = paint, w = 0.019) {
    tube(frame, m, vec(...a), vec(...b), w, w, 7)
  }
  const axle = [-0.089, 0.3, 0],
    head = [0.31, 0.871, 0],
    seat = [-0.24, 0.839, 0]
  for (const z of [-0.053, 0.053]) {
    bar([-0.536, 0.34, z], seat, paint, 0.013)
    bar([-0.536, 0.34, z], axle, paint, 0.013)
    bar([0.537, 0.339, z], [0.36, 0.727, z * 0.38])
  }
  bar(axle, head, paint, 0.023)
  bar(axle, seat)
  bar(seat, head)
  bar([0.365, 0.718, 0], [0.289, 0.932, 0])
  bar([0.289, 0.932, 0], [0.261, 1.023, 0], steel)
  bar([0.261, 1.023, -0.216], [0.261, 1.023, 0.216], steel, 0.012)
  bar(seat, [-0.276, 0.957, 0], steel)
  const saddle = mesh(frame, new T.SphereGeometry(1, 10, 6), matte(0x60311d), -0.26, 0.957, 0)
  saddle.scale.set(0.121, 0.041, 0.078)
  for (const z of [-0.218, 0.218]) {
    bar([0.26, 1.022, z], [0.158, 1.087, z], steel, 0.012)
    bar([0.158, 1.087, z], [0.052, 1.087, z], tyre, 0.02)
  }
  rim(-0.09, 0.303, 0.099, steel, 0.011, 0.067, 19)
  rim(-0.538, 0.34, 0.04, graphite, 0.009, 0.067, 12)
  for (const y of [0.205, 0.401]) {
    bar([-0.09, y, 0.067], [-0.536, 0.34 + 0.04 * Math.sign(y - 0.3), 0.067], graphite, 0.005)
    const z = 0.095 * Math.sign(y - 0.3)
    bar([-0.089, 0.3, z], [-0.036, y, z], steel, 0.013)
    box(frame, graphite, -0.035, y, z, 0.089, 0.023, 0.136)
  }
  box(frame, graphite, -0.562, 0.757, 0, 0.345, 0.023, 0.151)
  bar([-0.538, 0.336, 0.065], [-0.707, 0.762, 0.065], steel, 0.008)
  box(frame, matte(0xc3341b), -0.75, 0.744, 0, 0.024, 0.038, 0.052)
  return g
}
export function shrub() {
  const g = new T.Group(),
    r = rng(8722)
  const warm = matte(0x8c4b33),
    lip = matte(0x995f49)
  mesh(g, new T.CylinderGeometry(0.279, 0.193, 0.402, 16), warm, 0, 0.182, 0)
  mesh(g, new T.CylinderGeometry(0.306, 0.297, 0.085, 16), lip, 0, 0.372, 0)
  mesh(g, new T.CylinderGeometry(0.281, 0.288, 0.028, 16), matte(0x2c201a), 0, 0.419, 0)
  tube(g, copper, vec(0, 0.42, 0), vec(0, 0.93, 0), 0.048, 0.022)
  const leaves = [0x1c3425, 0x30482b, 0x294331, 0x52743e, 0x496233].map((color) => matte(color))
  for (let i = 0; i < 144; i++) {
    const a = r() * TAU,
      h = r(),
      d = (0.21 + 0.15 * r()) * Math.pow(Math.sin(Math.PI * h), 0.31) * (1.05 - h * 0.41)
    const leaf = mesh(
      g,
      new T.OctahedronGeometry(),
      leaves[i % 5],
      d * Math.sin(a),
      0.584 + h * 0.76,
      d * Math.cos(a),
    )
    leaf.scale.set(0.065 + r() * 0.053, 0.154, 0.074)
    leaf.rotation.set(r() * 0.8, a, r() * 0.98 - 0.49)
  }
  return g
}
function drain() {
  const g = new T.Group()
  tube(g, copper, vec(0, -0.075, 0.088), vec(0, 1, 0.088), 0.069, 0.069, 10)
  tube(g, graphite, vec(0, -0.075, 0.088), vec(0, 0.085, 0.088), 0.082, 0.082, 10)
  for (const h of [0.086, 0.346, 0.603, 0.865]) {
    tube(g, graphite, vec(0, h, 0.088), vec(0, h + 0.006, 0.088), 0.081, 0.081, 10)
    box(g, steel, 0, h, 0.029, 0.22, 0.004, 0.058)
  }
  return g
}
function grate() {
  const g = new T.Group()
  box(g, graphite, 0, -0.018, 0, 0.409, 0.04, 0.38)
  for (let i = 0; i < 9; i++) box(g, steel, i * 0.043 - 0.172, 0.007, 0, 0.016, 0.012, 0.33)
  for (let i = -1; i <= 1; i++) box(g, steel, 0, 0.007, i * 0.178, 0.405, 0.013, 0.016)
  return g
}
function shadow() {
  const ctx = canvas(64)
  const falloff = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  falloff.addColorStop(0, 'rgba(0,0,0,.94)')
  falloff.addColorStop(0.5, 'rgba(0,0,0,.54)')
  falloff.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = falloff
  ctx.fillRect(0, 0, 64, 64)
  const mat = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(ctx.canvas),
    transparent: true,
    depthWrite: false,
  })
  const g = new T.Group()
  mesh(g, new T.PlaneGeometry(1, 1), mat).rotation.x = -Math.PI / 2
  return g
}
export function leaf() {
  const g = new T.Group()
  const geometry = new T.BufferGeometry()
  const l = [
    0, 0, -0.084, 0.018, 0, -0.034, 0.045, 0.005, -0.039, 0.034, 0, -0.012, 0.063, 0, 0.012, 0.032,
    0.007, 0.023, 0.036, 0, 0.042, 0.0, 0, 0.046,
  ]
  const p = []
  for (let i = 0; i < 21; i += 3) {
    p.push(0, 0.009, 0, ...l.slice(i + 3, i + 6), ...l.slice(i, i + 3))
    p.push(0, 0.009, 0, -l[i], l[i + 1], l[i + 2], -l[i + 3], l[i + 4], l[i + 5])
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geometry.computeVertexNormals()
  mesh(g, geometry, matte(0xad6121))
  tube(g, copper, vec(0, 0.009, 0), vec(0.009, 0, 0.075), 0.003, 0.002, 3)
  return g
}

export function streetDetails(facades, land, city, instances) {
  const bikes = [],
    trees = [],
    pipes = [],
    drains = [],
    steps = [],
    shadows = [],
    leaves = []
  const { ground } = land
  const transform = new T.Object3D()
  function at(p, angle, x = 1, y = x, z = x) {
    transform.position.copy(p)
    transform.rotation.set(0, angle, 0)
    transform.scale.set(x, y, z)
    transform.updateMatrix()
    return transform.matrix.clone()
  }
  const occupied = []
  for (const f of facades) {
    const { angle, width, span, seed } = f
    if (f.kind === 4 && Math.hypot(f.cx, f.cz - 45) < 36) continue
    const r = rng(seed * 1109 + Math.round(f.cx * 91))
    const foot = (s, d, offset = 0) => {
      const p = f.onWall(s, 0, d)
      p.y = ground(p.x, p.z) + offset
      return p
    }
    function clear(p, dist) {
      if (city.roof(p.x, p.z) != null || occupied.some((o) => p.distanceToSquared(o) < dist * dist))
        return false
      occupied.push(p)
      return true
    }
    const entry = (f.door + 0.5 - f.columns * 0.5) * span
    const entryX = entry - (seed % 4 === 2 ? span * 0.22 : 0)
    const q = foot(entryX, 0.103)
    if (f.accessible(entry, 1.21) && seed % 4 !== 1) {
      steps.push(at(q, angle, span * (seed % 4 === 2 ? 0.34 : 0.54), 1, 1))
      shadows.push(at(foot(entryX, 0.128, 0.023), angle, span * 0.88, 1, 1.22))
    }
    const side = (seed % 2 === 0 ? -1 : 1) * (width * 0.5 - 0.212)
    if (f.accessible(side, 1.6) && r() > 0.16) {
      const p = foot(side, 0.014)
      const base = p.y - f.level
      const length = Math.min(18.7, f.H * f.levels - 0.12 - base)
      if (length > 1 && f.supports(side, base + 0.04, base + length, 0.22)) {
        pipes.push(at(p, angle, 1, length, 1))
        const d = foot(side, 0.407, 0.01)
        drains.push(at(d, angle))
      }
    }
    const store = seed % 4 === 1 || seed % 4 === 2
    const s = entry + (entry > 0 ? -1 : 1) * (store ? 0.49 : 0.36) * span
    const p = foot(s, 0.399)
    const near = Math.hypot(f.cx + 38, f.cz - 13) < 10
    if ((r() < (store ? 0.64 : 0.33) || near) && f.accessible(s, 0.7) && clear(p, 1.35)) {
      const scale = 0.58 + 0.43 * r()
      trees.push(at(p, angle, scale))
      city.obstacle(p.x, p.z, 0.302 * scale)
      shadows.push(at(foot(s, 0.399, 0.028), angle, 1.49, 1, 1.36))
    }
    if (width > 8.8 && (r() < 0.21 || seed === 3978)) {
      const a = seed === 3978 && near ? -2.78 : (entry >= 0 ? -1 : 1) * (width * 0.5 - 1.67)
      const p = foot(a, 0.39, 0.008)
      if (f.accessible(a, 0.76) && clear(p, 1.52)) {
        const slope = foot(a + 0.54, 0.39).y - foot(a - 0.54, 0.39).y
        const m = at(p, angle)
        m.multiply(new T.Matrix4().makeRotationZ(Math.atan(slope / 1.08)))
        bikes.push(m)
        for (const delta of [-0.62, -0.32, 0, 0.32, 0.62]) {
          const wheel = foot(a + delta, 0.39)
          city.obstacle(wheel.x, wheel.z, 0.139)
        }
        shadows.push(at(foot(a, 0.37, 0.033), angle, 2.69, 1, 1.18))
      }
    }
    for (let i = 0, n = r() * 17; i < n; i++) {
      const p = foot(side + (r() - 0.5) * 4, 0.16 + Math.pow(r(), 2.15) * 3.4, 0.012)
      leaves.push(at(p, r() * TAU, 0.54 + r() * 0.72))
    }
  }
  const sill = new T.Group()
  box(sill, matte(0x797470), 0, -0.023, 0, 1, 0.163, 0.351)
  box(sill, matte(0x999589), 0, 0.059, 0, 1.017, 0.044, 0.362)
  instances(sill, steps, 76)
  instances(bicycle(), bikes, 62)
  instances(shrub(), trees, 55)
  instances(drain(), pipes, 105)
  instances(grate(), drains, 42)
  instances(shadow(), shadows, 43)
  instances(leaf(), leaves, 27)
}
