import * as T from 'three'
import { group, matte, mesh, vec } from './utils.js'
import { block, dark, glass, ice, part, rod, rubber, steel, stone, transitKit, warm, white, wood } from './transitKit.js'
import { suitcase, shell } from './luggage.js'
import { load } from './anschluss.js'
import { turn, tunnels, world } from './hub.js'
import { depot } from './questSites.js'

// Widths, heights and colours of the load, from the bottom to the top.
const pile = [
  [0.57, 0.25, 0.47, 0x31495c, -0.25], [0.56, 0.25, 0.46, 0x5d3a2a, 0.24, 1],
  [0.54, 0.22, 0.45, 0x7a6a3d, -0.24], [0.55, 0.22, 0.44, 0x2f5145, 0.24],
  [0.5, 0.21, 0.42, 0x6b2b3a, -0.24], [0.48, 0.21, 0.41, 0x4c4f55, 0.23],
  [0.44, 0.18, 0.36, 0x7c4c26, -0.22, 1], [0.4, 0.17, 0.32, 0x8f2f2a, 0.22],
]
function trolleyModel(scene) {
  const root = group(scene)
  root.rotation.order = 'YXZ'
  const body = group(root)
  block(body, dark, 0, 0.21, 0, 0.62, 0.035, 1.04)
  for (const s of [-1, 1]) {
    rod(body, steel, [s * 0.31, 0.23, -0.52], [s * 0.31, 0.23, 0.52], 0.017)
    rod(body, steel, [s * 0.31, 0.2, 0.5], [s * 0.31, 1.03, 0.63], 0.017)
    for (const k of [-0.4, 0.4]) {
      rod(body, rubber, [s * 0.27 - 0.02, 0.095, k], [s * 0.27 + 0.02, 0.095, k], 0.095, 20)
      rod(body, dark, [s * 0.27, 0.1, k], [s * 0.27, 0.2, k], 0.014)
    }
  }
  for (const y of [0.42, 0.64]) rod(body, steel, [-0.31, y, 0.535 + (y - 0.2) * 0.12], [0.31, y, 0.535 + (y - 0.2) * 0.12], 0.011)
  rod(body, matte(0x9c2a22), [-0.33, 1.03, 0.63], [0.33, 1.03, 0.63], 0.022)
  // The gloves of the player around the bar
  const hands = group(body), leather = matte(0x533e31), sleeve = matte(0x27333d)
  for (const s of [-1, 1]) {
    const fist = mesh(hands, new T.SphereGeometry(1, 14, 10), leather, s * 0.2, 1.035, 0.635)
    fist.scale.set(0.052, 0.042, 0.05)
    for (let i = 0; i < 4; i++) mesh(hands, new T.SphereGeometry(0.0155, 8, 6), leather, s * 0.2 - 0.036 + i * 0.024, 1.05, 0.592)
    rod(hands, leather, [s * 0.205, 1.035, 0.66], [s * 0.23, 1.02, 0.78], 0.036)
    rod(hands, sleeve, [s * 0.228, 1.02, 0.76], [s * 0.3, 0.98, 1.2], 0.047)
  }
  const skin = shell()
  let height = [0.23, 0.23]
  const cases = pile.map(([w, h, d, color, z, old], i) => {
    const m = mesh(body, suitcase(w, h, d, color, !!old), skin, 0, height[i % 2], z)
    m.userData.rest = { y: height[i % 2], z, turn: 0.04 * Math.sin(i * 7.3) }
    height[i % 2] += h
    return m
  })
  return { root, body, hands, cases }
}

// Three old carriages. One carries luggage, and something else.
function ghostTrain(scene, land, city, bulbs) {
  const kit = transitKit(scene, land, city, [], 1), g = kit.root
  const green = matte(0x2b3d33), roof = matte(0x3a3f40), band = matte(0xb9ab83), inner = matte(0x4a3527, { side: T.DoubleSide })
  const half = 1.42, low = 0.66, top = 3.32
  function shellOf(a, b, hole) {
    const mid = (a + b) / 2, l = b - a
    block(g, dark, mid, low - 0.1, 0, l, 0.2, 2.7)
    block(g, inner, mid, low + 0.03, 0, l, 0.05, 2.74)
    for (const s of [-1, 1]) {
      const runs = s > 0 && hole ? [[a, hole[0]], [hole[1], b]] : [[a, b]]
      for (const [p, q] of runs) {
        block(g, green, (p + q) / 2, low + 0.55, s * half, q - p, 1.1, 0.07)
        block(g, band, (p + q) / 2, low + 1.06, s * (half + 0.012), q - p, 0.045, 0.06)
        block(g, green, (p + q) / 2, top - 0.22, s * half, q - p, 0.44, 0.07)
        if (hole) block(g, green, (p + q) / 2, (low + 1.1 + top - 0.44) / 2, s * half, q - p, top - low - 1.5, 0.07)
      }
      if (hole) continue
      const n = Math.round(l / 1.62)
      for (let i = 0; i < n; i++) {
        const x = a + ((i + 0.5) * l) / n
        block(g, green, x - l / n / 2, 2.32, s * half, 0.34, 1.16, 0.07)
        block(g, glass, x, 2.32, s * half, l / n - 0.32, 1.12, 0.03)
        // A few compartments still have light. Somebody sat there.
        if ((i * 7 + (s > 0 ? 3 : 0)) % 5 === 0) block(g, warm, x, 2.95, s * 1.1, 0.9, 0.03, 0.2)
        block(g, wood, x, 1.45, s * 0.85, 0.1, 1.3, 0.95)
      }
    }
    for (const x of [a, b]) block(g, green, x, (low + top) / 2, 0, 0.08, top - low, 2.86)
    // The vault of the roof in three facets
    block(g, roof, mid, top + 0.16, 0, l + 0.1, 0.09, 1.9)
    for (const s of [-1, 1]) block(g, roof, mid, top + 0.06, s * 1.18, l + 0.1, 0.09, 0.72).rotation.x = s * 0.42
    for (const k of [a + 2.6, b - 2.6]) {
      block(g, dark, k, 0.5, 0, 2.9, 0.28, 2)
      for (const dx of [-1.05, 1.05]) for (const s of [-1, 1]) rod(g, dark, [k + dx, 0.42, s * 0.66], [k + dx, 0.42, s * 0.8], 0.42, 22)
    }
  }
  shellOf(-8.6, 9.4, [-1.2, 1.2])
  shellOf(10.2, 27.6)
  shellOf(28.4, 45.8)
  for (const x of [9.8, 28]) {
    block(g, rubber, x, 2, 0, 0.8, 2.2, 1.1)
    block(g, dark, x, 0.75, 0, 0.9, 0.16, 0.5)
  }
  // The cab in front, empty and lit
  block(g, glass, -8.66, 2.35, 0, 0.05, 0.9, 2.1)
  block(g, ice, -8.4, 3.1, 0, 0.05, 0.04, 1.6)
  for (const s of [-1, 1]) mesh(g, new T.CircleGeometry(0.13, 20).rotateY(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xfff0c8 }), -8.69, 1.2, s * 0.92)
  mesh(g, new T.CircleGeometry(0.13, 20).rotateY(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xfff0c8 }), -8.69, 3.1, 0)
  // Luggage compartment with the open sliding door
  block(g, green, 2.45, 1.95, half + 0.09, 2.4, 2.5, 0.05)
  rod(g, steel, [-1.3, 3.2, half + 0.1], [3.7, 3.2, half + 0.1], 0.025)
  block(g, steel, 0, low + 0.06, half, 2.4, 0.04, 0.14)
  block(g, ice, 0, 3.2, 0.2, 2, 0.04, 0.12)
  for (const x of [-5.4, -3.1, 5.3, 7.4]) block(g, wood, x, 1.2, -0.5, 1.3, 1, 1.1)
  for (const [x, name] of [[-0.62, 'SG/02'], [0.62, 'SG/03']]) {
    // Capsules like the one at the abbey. Both have been opened from the inside.
    rod(g, white, [x, low + 0.05, -0.85], [x, low + 0.3, -0.85], 0.42, 28)
    rod(g, white, [x, 2.75, -0.85], [x, 2.95, -0.85], 0.42, 28)
    const tube = mesh(g, new T.CylinderGeometry(0.38, 0.38, 1.82, 28, 1, true, 0.5, 4.6), glass, x, 1.84, -0.85)
    tube.castShadow = false
    block(g, ice, x, 2.73, -0.85, 0.5, 0.02, 0.5)
    kit.sign(g, x, low + 0.18, -0.42, 0.42, 0.13, name, 0, '#0b1418', '#8ff3ff')
  }
  kit.sign(g, -3.4, 2.5, half + 0.05, 2.2, 0.42, 'Gepäck', 0, '#2b3d33', '#e2d4a6')
  for (const x of [5.6, 18.9, 37]) kit.sign(g, x, x < 9 ? 2.5 : 1.28, half + 0.05, 2.2, 0.36, 'Sonderzug', 0, '#2b3d33', '#e2d4a6')
  const root = kit.finish()
  root.visible = false
  root.rotation.y = turn
  const lamps = [[0, 2.8, 0.2, 9, 0xaef4ff], [-10.5, 1.6, 0, 18, 0xfff0c8], [19, 2.2, 2.2, 12, 0xffd79a]].map(([x, y, z, level, tint]) => {
    const b = { position: vec(0, -4000, 0), level, axis: vec(), tint, scale: 0.01 }
    bulbs.push(b)
    return { b, at: [x, y, z] }
  })
  return { root, lamps }
}

function arrows(scene) {
  const s = new T.Shape()
  for (const [i, [x, y]] of [[-0.42, -0.2], [0, 0.22], [0.42, -0.2], [0.42, 0.02], [0, 0.44], [-0.42, 0.02]].entries()) s[i ? 'lineTo' : 'moveTo'](x, y)
  const geo = new T.ShapeGeometry(s).rotateX(-Math.PI / 2)
  const m = new T.InstancedMesh(geo, new T.MeshBasicMaterial({
    transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3,
  }), 16)
  m.frustumCulled = false
  for (let i = 0; i < 16; i++) m.setColorAt(i, new T.Color(0))
  scene.add(m)
  return m
}

export function stationModels(scene, land, city, bulbs, glowField) {
  const cartModel = trolleyModel(scene), { root, body, hands, cases } = cartModel
  const { root: rail, lamps } = ghostTrain(scene, land, city, bulbs)
  const field = glowField(scene, land, depot.field)
  const target = glowField(scene, land, { x: 0, z: 0, r: 1.5 }, 0.03)
  const marks = arrows(scene)
  const beacon = { position: vec(depot.field.x, 0, depot.field.z), level: 18, axis: vec(), tint: 0x63e6f2, scale: 0.01 }
  const goal = { position: vec(0, -4000, 0), level: 13, axis: vec(), tint: 0x63e6f2, scale: 0.01 }
  bulbs.push(beacon, goal)
  const ground = land.ground(depot.field.x, depot.field.z) + 0.5
  const hall = tunnels[0].y
  const o = new T.Object3D(), tone = new T.Color(), cyan = new T.Color(0x56dfee)
  // Lost suitcases tumble away and stay where they land.
  const spare = cases.slice(0, 5).map((m) => {
    const f = mesh(scene, m.geometry, m.material)
    f.visible = false
    return { m: f, p: f.position, v: vec(), spin: vec(), floor: 0, life: 0 }
  })
  let shown = load, key = null, count = 0, tilt = 0, yaw = 0, before = 0, turnNo = 0
  return (q, eye, t) => {
    const dt = Math.min(0.1, Math.max(0, t - before))
    before = t
    const { station, run: any } = q
    const { cart, train } = station, run = station.run
    const near = Math.hypot(eye.x - cart.p.x, eye.z - cart.p.z) < 120
    // --- trolley
    root.visible = near && !(train.loaded && train.state === 'away')
    const left = run ? run.cases : train.loaded ? shown : load
    if (left < shown && run) {
      const s = spare[turnNo++ % spare.length], from = cases[left]
      from.getWorldPosition(s.p)
      s.m.geometry = from.geometry
      const side = turnNo % 2 ? 1 : -1, c = Math.cos(cart.heading), n = Math.sin(cart.heading)
      s.v.set(c * side * 1.5 + n * cart.speed * 0.6, 1.7, n * side * 1.5 - c * cart.speed * 0.6)
      s.spin.set(2 + turnNo % 3, 1.5 * side, 3 * side)
      s.floor = cart.p.y + (station.stolen ? -50 : 0.02)
      s.life = 25
      s.m.visible = true
    }
    shown = left
    for (const s of spare) {
      if (!s.m.visible) continue
      s.life -= dt
      if (s.life <= 0 || !near) s.m.visible = false
      if (s.p.y > s.floor || s.v.y > 0) {
        s.v.y -= 9.8 * dt
        s.p.addScaledVector(s.v, dt)
        s.m.rotation.x += s.spin.x * dt
        s.m.rotation.y += s.spin.y * dt
        s.m.rotation.z += s.spin.z * dt
      }
      if (s.p.y <= s.floor && s.v.y < 0) {
        s.p.y = s.floor
        s.v.set(0, 0, 0)
        s.m.rotation.x = s.m.rotation.z = 0
      }
    }
    if (root.visible) {
      const turnBy = Math.atan2(Math.sin(cart.heading - yaw), Math.cos(cart.heading - yaw))
      yaw += turnBy * Math.min(1, dt * 14)
      // Uphill the arms keep the load almost level.
      tilt += (Math.atan(cart.grade) * (cart.grade > 0 ? 0.35 : 1) - tilt) * Math.min(1, dt * 9)
      root.position.copy(cart.p)
      if (train.loaded) {
        const d = depot.tracks[train.track].doors.D, at = world(d.u + train.offset, depot.tracks[train.track].rail + 0.35)
        root.position.set(at.x, 20.12, at.z)
        yaw = Math.PI - turn
      }
      const hop = cart.stairs ? 0.035 * Math.abs(Math.sin((cart.travelled / 0.31) * Math.PI)) : 0
      root.position.y += hop - 0.018
      root.rotation.set(tilt, -yaw, 0)
      hands.visible = cart.held
      const wild = cart.shake
      cases.forEach((m, i) => {
        m.visible = i < left
        const { y, z, turn: rest } = m.userData.rest, k = (i >> 1) + 1
        m.position.set(0.012 * k * wild * Math.sin(t * 19 + i), y, z)
        m.rotation.set(0.02 * k * wild * Math.sin(t * 17 + i * 2), rest, 0.028 * k * wild * Math.sin(t * 13 + k * 0.4))
      })
    }
    // --- train
    const here = train.state !== 'away' && eye.x < -250 && Math.hypot(eye.x + 540, eye.z - 125) < 260
    rail.visible = here
    if (here) {
      const { doors, rail: v } = depot.tracks[train.track], at = world(doors.D.u + train.offset, v)
      const shiver = train.state === 'ready' ? 0 : 0.008 * Math.sin(t * 31)
      rail.position.set(at.x, land.ground(at.x, at.z) + 0.02 + shiver, at.z)
      rail.updateMatrixWorld()
    }
    lamps.forEach(({ b, at }, i) => {
      if (!here) return void (b.position.y = -4000)
      b.position.set(...at)
      rail.localToWorld(b.position)
      if (!i) b.level = Math.sin(t * 2.3) > 0.96 ? 2 : 9
    })
    // --- light on the floor
    const open = !any
    field.visible = near && open
    const calm = q.medals.train === 3 ? 0.35 : 1
    field.material.opacity = calm * (0.72 + 0.28 * Math.sin(t * 2.1 + 1))
    beacon.position.y = open ? ground : -4000
    beacon.level = 18 * calm
    const door = station.door
    target.visible = !!door
    goal.position.set(door?.x ?? 0, -4000, door?.z ?? 0)
    if (door) {
      const y = land.ground(door.x, door.z)
      target.position.set(door.x, y, door.z)
      target.material.opacity = 0.75 + 0.25 * Math.sin(t * 4)
      goal.position.y = y + 0.5
    }
    const way = station.way
    marks.visible = !!way
    if (!way) key = null
    else {
      if (key !== way.key) {
        key = way.key
        const { points, deep } = way
        count = points.length
        points.forEach(([u, v], i) => {
          const a = world(u, v), [nu, nv] = points[i + 1] || [2 * u - points[i - 1][0], 2 * v - points[i - 1][1]], b = world(nu, nv)
          o.position.set(a.x, (i >= deep[0] && i < deep[1] ? hall : land.ground(a.x, a.z)) + 0.035, a.z)
          o.rotation.y = Math.atan2(a.x - b.x, a.z - b.z)
          o.scale.setScalar(1.15)
          o.updateMatrix()
          marks.setMatrixAt(i, o.matrix)
        })
        marks.count = count
        marks.instanceMatrix.needsUpdate = true
      }
      for (let i = 0; i < count; i++) {
        const k = (t * 0.9 - i * 0.16) % 1
        marks.setColorAt(i, tone.copy(cyan).multiplyScalar(0.4 + 0.75 * Math.max(0, 1 - 2.4 * (k < 0 ? k + 1 : k))))
      }
      marks.instanceColor.needsUpdate = true
    }
  }
}
