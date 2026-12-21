import { landmarks } from './landmarks'
import { remnants } from './remnants'
import { lineDetails } from './line'
import { traffic } from './traffic'
import { transitKit } from './transitKit'
import { prepareFlights } from './hub'
import { station } from './station'
import { market } from './market'
import { windowLayout } from './wallSupport'
import * as T from 'three'
import { roadside } from './roadside'
import { architecture } from './architecture'
import { streetDetails } from './details'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { vec, group, box, mesh, matte, tube, ball, rng, canvas, asTexture, TAU } from './utils'

const iron = matte(0x282d30),
  rim = matte(0x856440),
  brass = matte(0xc59251),
  pine = matte(0x504136)
const amber = new T.MeshBasicMaterial({ color: 0xffda91 })
const wick = new T.MeshBasicMaterial({ color: 0xfff5df })
function curve(g, m, points, r = 0.012) {
  return mesh(
    g,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((a) => vec(...a))),
      Math.max(6, points.length * 2),
      r,
      5,
      false,
    ),
    m,
  )
}
function lantern() {
  const g = new T.Group()
  box(g, iron, 0, 0.11, 0.022, 0.128, 0.71, 0.12)
  for (const y of [-0.17, 0.4]) ball(g, brass, 0, y, 0.092, 0.038)
  tube(g, iron, vec(0, 0.435, 0), vec(0, 0.435, 1.07), 0.029)
  curve(
    g,
    iron,
    [
      [0, -0.1, 0],
      [0, 0.265, 0.55],
      [0, 0.445, 0.69],
      [0, 0.68, 0.46],
      [0, 0.55, 0.33],
      [0, 0.48, 0.411],
    ],
    0.025,
  )
  curve(
    g,
    iron,
    [
      [0, 0.434, 0.07],
      [0, 0.208, 0.308],
      [0, 0.129, 0.258],
      [0, 0.185, 0.194],
    ],
    0.021,
  )
  tube(g, iron, vec(0, 0.44, 0.92), vec(0, 0.185, 0.92), 0.033)
  const head = group(g, 0, 0, 0.92)
  const ring = (y, top, base, h, mat) =>
    mesh(head, new T.CylinderGeometry(top, base, h, 6), mat, 0, y, 0)
  ring(0.176, 0.062, 0.294, 0.164, iron)
  ring(0.083, 0.297, 0.296, 0.034, rim)
  ring(-0.156, 0.227, 0.147, 0.463, amber)
  ring(-0.395, 0.167, 0.161, 0.038, iron)
  ring(-0.45, 0.149, 0.049, 0.081, rim)
  ball(head, iron, 0, -0.522, 0, 0.056)
  ball(head, brass, 0, 0.292, 0, 0.058)
  for (let k = 0; k < 6; k++) {
    const side = group(head)
    side.rotation.y = (k * TAU) / 6
    tube(side, iron, vec(0, -0.397, 0.156), vec(0, 0.083, 0.24), 0.016)
    tube(side, rim, vec(0, 0.091, 0.295), vec(0, 0.249, 0.077), 0.009)
    box(side, wick, 0, -0.138, 0.162, 0.066, 0.264, 0.061)
  }
  return g
}
function windowBox() {
  const g = new T.Group(),
    r = rng(4366)
  for (const x of [-0.45, 0.45]) {
    box(g, iron, x, -0.185, 0.134, 0.043, 0.045, 0.34)
    box(g, iron, x, -0.089, 0.016, 0.043, 0.221, 0.099)
  }
  const soil = matte(0x2e211e)
  const clays = [matte(0x713929), matte(0x9d5645), matte(0xade6ac)]
  box(g, clays[0], 0, -0.09, 0.18, 1.24, 0.18, 0.259)
  box(g, clays[1], 0, -0.008, 0.18, 1.3, 0.058, 0.3)
  box(g, soil, 0, 0.014, 0.18, 1.236, 0.031, 0.258)
  const leaves = [matte(0x284628), matte(0x39552d), matte(0x576b33), matte(0x49633a)]
  for (let n = 0; n < 124; n++) {
    const m = mesh(
      g,
      new T.IcosahedronGeometry(1),
      leaves[n % 4],
      r() * 1.2 - 0.6,
      r() * 0.23 + 0.05,
      0.166 + r() * 0.19,
    )
    m.scale.set(0.05, 0.05 + r() * 0.071, 0.032)
    m.rotation.set(r() * 3, r() * 4, r() * 4)
  }
  return g
}
function streetLamp() {
  const g = new T.Group()
  tube(g, iron, vec(0, -0.08, 0), vec(0, 4.18, 0), 0.091, 0.042, 9)
  tube(g, iron, vec(0, -0.08, 0), vec(0, 0.91, 0), 0.161, 0.115, 9)
  for (const h of [0.08, 0.81, 0.994, 4.11])
    tube(g, rim, vec(0, h, 0), vec(0, h + 0.045, 0), h < 1 ? 0.16 : 0.101)
  mesh(g, new T.CylinderGeometry(0.233, 0.153, 0.54, 6), amber, 0, 4.5, 0)
  mesh(g, new T.ConeGeometry(0.345, 0.26, 6), iron, 0, 4.9, 0)
  ball(g, brass, 0, 5.05, 0, 0.062)
  for (let i = 0; i < 6; i++) {
    const spoke = group(g)
    spoke.rotation.y = (TAU * i) / 6
    tube(spoke, iron, vec(0, 4.2, 0.151), vec(0, 4.787, 0.243), 0.018, 0.016, 5)
  }
  mesh(g, new T.CylinderGeometry(0.207, 0.119, 0.152, 6), rim, 0, 4.149, 0)
  mesh(g, new T.CylinderGeometry(0.284, 0.258, 0.038, 6), rim, 0, 4.78, 0)
  return g
}
function bracket() {
  const g = new T.Group()
  box(g, iron, 0, 0.04, 0.016, 0.098, 0.767, 0.112)
  tube(g, iron, vec(0, 0.286, 0), vec(0, 0.286, 1.37), 0.029)
  curve(
    g,
    iron,
    [
      [0, -0.243, 0],
      [0, 0.132, 0.55],
      [0, 0.256, 1.16],
      [0, 0.37, 1.3],
      [0, 0.44, 1.13],
      [0, 0.34, 1.13],
    ],
    0.024,
  )
  for (const z of [0.54, 1.072]) tube(g, rim, vec(0, 0.278, z), vec(0, 0.024, z), 0.016)
  const body = group(g, 0, -0.362, 0.802)
  body.rotation.y = Math.PI / 2
  const shield = mesh(body, new T.CylinderGeometry(0.44, 0.44, 0.077, 32), pine)
  shield.rotation.x = Math.PI / 2
  for (const side of [-1, 1]) {
    mesh(body, new T.TorusGeometry(0.42, 0.02, 6, 28), brass, 0, 0, side * 0.045)
    mesh(body, new T.TorusGeometry(0.36, 0.006, 4, 32), rim, 0, 0, side * 0.049)
  }
  return g
}
function emblem(type) {
  const g = new T.Group(),
    c = canvas(384)
  c.fillStyle = ['#172a26', '#421c1b', '#1a2835'][type]
  c.fillRect(0, 0, 384, 384)
  c.strokeStyle = c.fillStyle = '#e1ba75'
  c.lineWidth = 7
  c.lineCap = 'round'
  function line(coords) {
    c.beginPath()
    coords.forEach(([x, y]) => c.lineTo(x, y))
    c.stroke()
  }
  if (type === 0) {
    c.beginPath()
    c.arc(141, 140, 46, 0, TAU)
    c.stroke()
    line([
      [174, 173],
      [266, 265],
      [286, 245],
    ])
    line([
      [241, 239],
      [266, 214],
    ])
    c.beginPath()
    c.arc(141, 140, 14, 0, TAU)
    c.stroke()
  } else if (type === 1) {
    line([
      [93, 168],
      [123, 244],
      [214, 244],
      [246, 168],
      [93, 168],
    ])
    line([
      [237, 186],
      [267, 174],
      [271, 202],
      [219, 224],
    ])
    line([
      [102, 267],
      [237, 267],
    ])
    for (let i = 0; i < 3; i++)
      line([
        [143 + i * 29, 141],
        [134 + i * 29, 112],
        [146 + i * 29, 86],
      ])
  } else {
    line([
      [100, 121],
      [192, 142],
      [284, 121],
      [284, 230],
      [192, 254],
      [100, 230],
      [100, 121],
    ])
    line([
      [192, 142],
      [192, 254],
    ])
    for (let i = 0; i < 3; i++)
      line([
        [118, 145 + i * 28],
        [170, 160 + i * 28],
      ])
  }
  c.fillStyle = '#d8b26e'
  for (let i = 0; i < 16; i++) {
    c.beginPath()
    c.arc(192 + 152 * Math.cos((i * TAU) / 16), 192 + 152 * Math.sin((i * TAU) / 16), 3.4, 0, TAU)
    c.fill()
  }
  const tex = asTexture(c)
  const face = matte(0xffffff, {
    map: tex,
    emissive: 0x634329,
    emissiveMap: tex,
    emissiveIntensity: 0.54,
  })
  for (const s of [-1, 1])
    mesh(g, new T.CircleGeometry(0.403, 36), face, 0.049 * s, -0.362, 0.802).rotation.y =
      (s * Math.PI) / 2
  return g
}
function lampHalo() {
  const c = canvas(256)
  const falloff = c.createRadialGradient(128, 128, 0, 128, 128, 128)
  for (const [t, k] of [
    [0, 0.98],
    [0.043, 0.73],
    [0.11, 0.32],
    [0.205, 0.141],
    [0.42, 0.067],
    [0.73, 0.018],
    [1, 0],
  ])
    falloff.addColorStop(t, 'rgba(255,255,255,' + k + ')')
  c.fillStyle = falloff
  c.fillRect(0, 0, 256, 256)
  return asTexture(c)
}
// Collapse repeated ornamental geometry to one instanced draw per material.
// Keep the lamps in the reflection pass and let walls depth-test the halos.
function copies(scene, template, sites) {
  template.updateMatrixWorld(true)
  const batches = new Map(),
    list = []
  template.traverse((obj) => {
    if (!obj.isMesh) return
    const geo = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone()
    geo.applyMatrix4(obj.matrixWorld)
    let mat = obj.material
    if (!mat.map && !mat.isMeshBasicMaterial) {
      geo.deleteAttribute('uv')
      const rgb = new Float32Array(3 * geo.attributes.position.count)
      for (let i = 0; i < rgb.length; i += 3) mat.color.toArray(rgb, i)
      geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
      mat = hardware
    }
    if (!batches.has(mat)) batches.set(mat, [])
    batches.get(mat).push(geo)
  })
  for (const [mat, geos] of batches) {
    if (!sites.length) continue
    const m = new T.InstancedMesh(mergeGeometries(geos), mat, sites.length)
    m.frustumCulled = false
    list.push(m)
    m.receiveShadow = true
    scene.add(m)
  }
  return list
}
const hardware = matte(0xffffff, { vertexColors: true })
const placement = (x, y, z, angle = 0, scale = 1) => {
  const obj = new T.Object3D()
  obj.rotation.y = angle
  obj.position.set(x, y, z)
  obj.scale.setScalar(scale)
  obj.updateMatrix()
  return obj.matrix
}
export function streets(scene, land, city) {
  const bulbs = [],
    lamps = [],
    signs = [],
    icons = [[], [], []],
    pots = [],
    posts = []
  const facades = []
  for (const cell of city.nearby)
    for (const wall of cell.fronts || []) {
      const { cx, cz, angle, H, width, seed } = wall
      if (wall.door < 0 || Math.hypot(cx, cz) > 265 || H < 2.49 || H > 4.85) continue
      const along = vec(Math.cos(angle), 0, -Math.sin(angle))
      const out = vec(Math.sin(angle), 0, Math.cos(angle))
      const mid = vec(cx, land.ground(cx, cz), cz)
      const onWall = (s, h, d = 0) =>
        mid
          .clone()
          .addScaledVector(along, s)
          .addScaledVector(out, d)
          .add(vec(0, h, 0))
      const accessible = (s, h) => {
        const probe = onWall(s, h, 1.62)
        if (city.roof(probe.x, probe.z) !== undefined) return false
        const hit = city.cast(probe, out.clone().negate(), 1.85)
        return !!hit && Math.abs(hit.distance - 1.62) < 0.078
      }
      if (!accessible(0, 2.75)) continue
      facades.push({ ...wall, out, along, onWall, mid, accessible })
    }
  // Stagger wall lanterns along outward-facing, unobstructed facades.
  const sorted = facades.sort((a, b) => a.seed - b.seed)

  function addLantern(f, s) {
    const y = Math.min(4.34, Math.max(3.49, f.H + 0.41))
    const b = f.onWall(s, y - 0.144, 0.92)
    const rel = y + f.mid.y - f.level
    if (
      !f.supports(s, rel - 0.25, rel + 0.47, 0.13) ||
      !f.accessible(s, y) ||
      bulbs.some((v) => v.position.distanceTo(b) < 9.45)
    )
      return false
    const o = f.onWall(s, y)
    lamps.push(placement(o.x, o.y, o.z, f.angle))
    bulbs.push({ position: b, axis: f.out, level: 26 + (f.seed % 7) })

    return true
  }
  for (const f of sorted) {
    if (f.kind === 4) continue
    const r = rng(f.seed * 1583 + Math.round(f.angle * 232))
    if (r() < 0.84) addLantern(f, ((f.seed % 2) * 2 - 1) * (f.width * 0.5 - 0.82))
    if (f.width > 17) addLantern(f, -((f.seed % 2) * 2 - 1) * (f.width * 0.5 - 1.33))
  }
  const chunks = []
  function instances(template, sites, range) {
    const meshes = copies(scene, template, sites)
    chunks.push({ meshes, sites, range })
  }
  architecture(facades, land, city, bulbs, instances)
  for (const f of sorted) {
    if (f.kind === 4) continue
    const r = rng(179 * f.seed + 79 + Math.round(f.cx))
    const s = (f.door + 0.5 - f.columns * 0.5) * f.span
    const sign = f.onWall(s, Math.min(4.14, Math.max(f.H + 0.38, 3.48)))
    if (
      !signs.some((m) => vec().setFromMatrixPosition(m).distanceTo(sign) < 7.4) &&
      (f.seed % 4 === 1 || f.seed % 4 === 2 || r() > 0.54) &&
      !bulbs.some((b) => b.position.distanceTo(sign) < 2.35) &&
      f.supports(s, sign.y - f.level - 0.35, sign.y - f.level + 0.43, 0.11) &&
      f.accessible(s, sign.y - f.mid.y)
    ) {
      const m = placement(sign.x, sign.y, sign.z, f.angle)
      signs.push(m)
      icons[f.seed % 3].push(m)
    }
    if (r() > 0.47) {
      const j = Math.floor(f.columns * r())
      const at = (j + 0.5 - f.columns * 0.5) * f.span
      const frame = windowLayout(f.span, f.H, f.swatch, 1)
      const sill = frame.y - 0.51 * frame.height
      if (
        f.levels > 1 &&
        j !== f.oriel &&
        Math.hypot(f.cx, f.cz) < 160 &&
        f.supports(at, frame.bottom, frame.top, Math.max(1.31, frame.width * 1.32))
      ) {
        const pos = f.onWall(at, sill + 0.219 + f.level - f.mid.y)
        pots.push(placement(pos.x, pos.y, pos.z, f.angle))
      }
    }
  }
  for (const [x, z] of [
    [4, 55],
    [18, 57],
    [33, 52],
    [59, 34],
    [115, 13],
    [140, 51],
    [136, 72],
    [99, 79],
    [-18, 101],
    [85, 23],
    [123, 87],
    [92, 99],
    [62, 67],
    [39, 8],
    [81, -11],
    [-16, -83],
    [-118, 23],
    [-79, -37],
    [-32, -25],
    [-18, -164],
    [-8, -145],
    [10, -168],
    [28, -182],
    [-30, -154],

    [-654, 204],
  ]) {
    if (Math.abs(x) < 300 && city.roof(x, z) != null) continue
    const y = land.ground(x, z)
    posts.push(placement(x, y, z))
    city.obstacle(x, z, 0.15)
    bulbs.push({ position: vec(x, y + 4.5, z), level: 43, axis: vec(0, 0, 0) })
  }
  city.obstacle(96, 33.5, 2.6)
  instances(lantern(), lamps, 147)
  instances(bracket(), signs, 86)
  for (let j = 0; j < 3; j++) instances(emblem(j), icons[j], 86)
  instances(windowBox(), pots, 51)
  instances(streetLamp(), posts, 155)
  streetDetails(facades, land, city, instances)
  prepareFlights(land)
  const square = transitKit(scene, land, city, bulbs)
  market(square)
  const trains = traffic(scene, square, bulbs)
  const line = lineDetails(scene, square)
  const marketModel = square.finish()
  const hub = transitKit(scene, land, city, bulbs)
  station(hub)
  const stationModel = hub.finish()
  const districts = landmarks(scene, hub)
  const vergeLights = roadside(scene, land, city, bulbs, instances)
  remnants(facades, land, city, instances)
  const last = vec(1e6, 1e6, 1e6)
  function cull(p) {
    if (last.distanceToSquared(p) < 20) return
    last.copy(p)
    vergeLights(p)
    for (const { meshes, sites, range } of chunks) {
      let count = 0
      for (const m of sites) {
        const dx = m.elements[12] - p.x,
          dz = m.elements[14] - p.z
        if (dx * dx + dz * dz > range * range) continue
        for (const mesh of meshes) mesh.setMatrixAt(count, m)
        count++
      }
      for (const mesh of meshes) {
        mesh.visible = count > 0
        mesh.count = count
        mesh.instanceMatrix.needsUpdate = true
      }
    }
  }
  const halo = lampHalo()
  const glow = new T.SpriteMaterial({
    map: halo,
    color: 0xff9d47,
    depthWrite: false,
    blending: T.AdditiveBlending,
    transparent: true,
    fog: false,
  })
  const sprites = [],
    lights = []
  for (let i = 0; i < 46; i++) {
    const sprite = new T.Sprite(glow.clone())
    sprite.renderOrder = 9
    scene.add(sprite)
    sprites.push(sprite)
    if (i < 10) {
      const l = new T.PointLight(0xffaf5f, 0, 12.7, 2)
      scene.add(l)
      lights.push(l)
    }
  }
  const bell = new T.PointLight(0xffc57f, 225, 32, 2)
  bell.position.set(55, 46, -33)
  scene.add(bell)
  const update = (camera, indoor, time, bore) => {
    cull(camera.position)
    const eye = camera.position
    line(eye)
    districts(eye)
    marketModel.visible = Math.hypot(eye.x + 30, eye.z + 222) < 301
    stationModel.visible = Math.hypot(eye.x + 520, eye.z - 132) < 348
    for (const b of bulbs) {
      b.d2 = eye.distanceToSquared(b.position)
      if (b.bore ? !bore : bore ? !b.moving && b.d2>36 : b.underground ? eye.y > 19.2 : indoor && b.position.y > 19.2) b.d2 = Infinity
    }
    bulbs.sort((a, b) => a.d2 - b.d2)
    const limit = Math.min(2209, bulbs[lights.length]?.d2 || 2209)
    for (let j = 0; j < sprites.length; j++) {
      const m = sprites[j],
        b = bulbs[j]
      // A slow voltage dip on individual worn fixtures, shared by halo and light.
      const phase = b?.fadePhase
      const power = (b?.dim ?? 1) * (b?.blink ? Number(Math.sin(time * 7.4) > 0)
        : b?.flame ? 0.8 + 0.13 * Math.sin(time * 9.1 + b.position.x) + 0.07 * Math.sin(time * 23 + b.position.z)
        : phase == null ? 1 : 1 - 0.71 * T.MathUtils.smoothstep(
        Math.sin(time * .69 + phase) * .7 + Math.sin(time * 1.79 + phase * 2) * .3, .64, .99))
      m.visible = !!b && b.d2 < 16900
      if (m.visible) {
        const d = Math.sqrt(b.d2)
        m.position.copy(b.position).lerp(camera.position, Math.min(0.6, 0.27 / d))
        m.scale.setScalar(
          b.scale ? b.scale * (1 + 0.012 * d) : b.arena ? 1.15 + 0.024 * d : b.underground
            ? 1.5
            : b.moving
              ? 2.63 + 0.042 * d
              : b.tint
                ? 2.84 + 0.025 * d
                : 5.3 + 0.067 * d,
        )
        m.material.color.setHex(b.tint || 0xffd198)
        m.material.opacity =
          power * (b.underground ? 0.32 : b.moving ? 1 : 0.89) * (1 - T.MathUtils.smoothstep(d, 23, 83))
      }
      if (j < lights.length) {
        const l = lights[j]
        l.intensity = m.visible ? power * b.level * (1 - T.MathUtils.smoothstep(b.d2, limit * 0.65, limit)) : 0
        if (l.intensity > 0) {
          l.position.copy(b.position).addScaledVector(b.axis, 0.043)
          l.color.setHex(b.tint || 0xffaf5f)
        }
      }
    }
  }
  update.trains = trains
  update.bulbs = bulbs
  return update
}
