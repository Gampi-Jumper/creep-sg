import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { asTexture, box, canvas, group, matte, mesh, rng } from './utils.js'
import { candles, church, churchFloor, flameHeight, inCity, place, portal } from './cathedralPlan.js'

const glow = (color, map, opacity = 1) =>
  new T.MeshBasicMaterial({ color, map, opacity, transparent: true, depthWrite: false, blending: T.AdditiveBlending })
function flameTexture() {
  const c = canvas(64, 128)
  const g = c.createRadialGradient(32, 84, 2, 32, 76, 40)
  g.addColorStop(0, '#fffbe8')
  g.addColorStop(0.25, '#ffd98a')
  g.addColorStop(0.55, '#ff8a2a88')
  g.addColorStop(1, '#ff4a0000')
  c.fillStyle = g
  c.beginPath()
  c.moveTo(32, 4)
  c.quadraticCurveTo(62, 70, 32, 124)
  c.quadraticCurveTo(2, 70, 32, 4)
  c.fill()
  return asTexture(c)
}
function haloTexture() {
  const c = canvas(128)
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#ffcf8a80')
  g.addColorStop(0.3, '#ff9a4a26')
  g.addColorStop(1, '#ff7a3000')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
  return asTexture(c)
}
function flame(root, map, halo, size = 1) {
  const f = new T.Sprite(
    new T.SpriteMaterial({ map, color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
  )
  f.scale.set(0.05 * size, 0.11 * size, 1)
  const h = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  h.scale.setScalar(0.9 * size)
  root.add(f, h)
  return { f, h }
}

// Hand-painted enamel traces the danger radius even where the paving is wet.
// The gold roundel by the front pew uses a different silhouette and colour.
function floorMark(goal) {
  const c = canvas(512)
  c.translate(256, 256)
  const wash = c.createRadialGradient(0, 0, 0, 0, 0, 256)
  wash.addColorStop(0, goal ? '#ffe891aa' : '#fa5c2706')
  wash.addColorStop(0.76, goal ? '#ffc04255' : '#fa5c2718')
  wash.addColorStop(0.9, goal ? '#ffbc5088' : '#fa5c273a')
  wash.addColorStop(1, '#d2541100')
  c.fillStyle = wash
  c.fillRect(-256, -256, 512, 512)
  c.strokeStyle = c.fillStyle = goal ? '#ffdc88' : '#ff7546'
  c.lineWidth = goal ? 6 : 4
  if (!goal) c.setLineDash([23, 15])
  c.beginPath()
  c.arc(0, 0, 232, 0, Math.PI * 2)
  c.stroke()
  if (goal) {
    c.lineWidth = 3
    c.beginPath()
    c.arc(0, 0, 122, 0, Math.PI * 2)
    c.stroke()
    for (let i = 0; i < 16; i++) {
      c.beginPath()
      c.moveTo(0, -128)
      c.bezierCurveTo(-34, -172, 0, -194, 0, -207)
      c.bezierCurveTo(0, -194, 34, -172, 0, -128)
      c.stroke()
      c.fillRect(-2, -223, 4, 14)
      c.rotate(Math.PI / 8)
    }
    c.fillRect(-10, -92, 20, 184)
    c.fillRect(-92, -10, 184, 20)
  }
  return glow(0xffffff, asTexture(c))
}

// Loose planks with oxidised brass studs. The worn edges, splinters and
// streaks are baked once and shared between planks on every attempt.
function planks(parent) {
  const c = canvas(512, 128)
  const random = rng(5031)
  c.fillStyle = '#b17547'
  c.fillRect(0, 0, 512, 128)
  for (let i = 0; i < 330; i++) {
    const x = random() * 542 - 120,
      y = random() * 128
    c.strokeStyle = i % 4 ? '#32100642' : '#ffe9b045'
    c.lineWidth = 0.5 + 2 * random()
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + 96, y + random() * 12 - 6, x + random() * 305, y)
    c.stroke()
  }
  c.strokeStyle = '#ebc48d8c'
  c.lineWidth = 3
  c.strokeRect(1, 1, 510, 126)
  const wood = new T.MeshPhongMaterial({ map: asTexture(c), emissive: 0x190b03, shininess: 14 })
  const brass = new T.MeshPhongMaterial({ color: 0xd0ae61, emissive: 0x583510, shininess: 60 })
  const boards = [],
    studs = []
  for (let i = -1; i <= 1; i++) {
    const w = i === 0 ? 1.89 : 1.46,
      y = i === 0 ? 0.048 : 0.036
    boards.push(new T.BoxGeometry(w, y, 0.372).translate(i * 0.044, y / 2, i * 0.39))
    for (const s of [-1, 1])
      studs.push(new T.CylinderGeometry(0.021, 0.027, 0.009, 8).translate(i * 0.044 + s * (w / 2 - 0.086), y, i * 0.39))
  }
  mesh(parent, mergeGeometries(boards), wood)
  mesh(parent, mergeGeometries(studs), brass)
}

function bottles(parent) {
  const profile = [
    [0, 0],
    [0.041, 0],
    [0.047, 0.008],
    [0.047, 0.168],
    [0.044, 0.189],
    [0.024, 0.227],
    [0.016, 0.25],
    [0.016, 0.302],
    [0.021, 0.306],
    [0.021, 0.319],
    [0.012, 0.319],
    [0.012, 0.283],
  ]
  const shape = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    16,
  )
  const c = canvas(256, 96)
  c.fillStyle = '#dcc798'
  c.fillRect(0, 0, 256, 96)
  c.fillStyle = '#833021'
  c.fillRect(0, 8, 256, 5)
  c.fillRect(0, 83, 256, 5)
  c.font = 'bold 32px Georgia, serif'
  c.textAlign = 'center'
  for (const u of [65, 192]) c.fillText('MESS', u, 60)
  const paper = matte(0xfffcf2, { map: asTexture(c), emissive: 0x26180a })
  const wrap = new T.CylinderGeometry(0.0475, 0.0475, 0.086, 16, 1, true)
  for (const [x, z, color] of [
    [-0.225, 0.032, 0x43856e],
    [0.04, -0.09, 0x764118],
    [0.12, 0.175, 0x34816d],
  ]) {
    const glass = new T.MeshPhongMaterial({
      color,
      emissive: new T.Color(color).multiplyScalar(0.4),
      specular: 0xb7e9fc,
      shininess: 45,
    })
    const bottle = mesh(parent, shape, glass, x, 0, z)
    mesh(bottle, wrap, paper, 0, 0.102, 0)
  }
}

// Geometry is shared. Pool slots survive a retry even if the route changes.
function aisleProps(root) {
  const floor = new T.PlaneGeometry(2.2, 2.2).rotateX(-Math.PI / 2)
  const goal = mesh(root, floor, floorMark(true))
  const warning = floorMark(false)
  const templates = { board: new T.Group(), bottle: new T.Group() }
  planks(templates.board)
  bottles(templates.bottle)
  const pool = []
  return (run, t) => {
    const sneak = run?.phase === 'sneak'
    goal.visible = sneak
    if (sneak) {
      const { x, z, r } = run.goal
      goal.position.set(x, 0.015, z)
      goal.scale.setScalar(r)
      goal.material.opacity = 0.85 + 0.15 * Math.sin(t * 3.3)
      warning.opacity = 0.66 + 0.16 * Math.sin(t * 4)
    }
    const hazards = sneak ? run.hazards : []
    for (let i = hazards.length; i < pool.length; i++) pool[i].root.visible = false
    hazards.forEach(({ x, z, r, kind, spent }, i) => {
      if (!pool[i]) {
        const slot = group(root)
        pool.push({ root: slot, mark: mesh(slot, floor, warning, 0, 0.012, 0) })
      }
      const prop = pool[i]
      prop.root.visible = true
      prop.root.position.set(x, 0, z)
      prop.root.rotation.y = i * 2.53 + 0.31
      prop.mark.scale.setScalar(r)
      prop.mark.visible = !spent
      if (!prop[kind]) {
        prop[kind] = templates[kind].clone()
        prop.root.add(prop[kind])
      }
      if (prop.current !== prop[kind]) {
        if (prop.current) prop.current.visible = false
        prop.current = prop[kind]
        prop.current.visible = true
      }
      if (!spent) prop.fall = null
      else if (prop.fall == null) prop.fall = t
      const k = spent ? Math.min(1, (t - prop.fall) * 2.5) : 0
      const obj = prop.current
      if (kind === 'board') {
        obj.scale.set(r, 1 - 0.45 * Math.sin(k * Math.PI), r)
      } else {
        obj.scale.setScalar(r / 0.52)
        obj.children.forEach((b, j) => {
          const tilt = j === 2 ? 1 : k * k
          b.rotation.z = ((j === 0 ? 1 : -1) * tilt * Math.PI) / 2
          b.position.y = 0.047 * Math.sin(Math.abs(b.rotation.z))
        })
      }
    })
  }
}

// Orient the vintage microphone and book rest toward the congregation.
function sermonProps(root, halo) {
  const lectern = group(root, -19.5, 4.23, -5.98)
  lectern.rotation.y = Math.atan2(8.5, -5.98)
  const dark = matte(0x1d1b1c)
  const brass = new T.MeshPhongMaterial({ color: 0xbf9959, emissive: 0x241705, shininess: 45 })
  const nickel = new T.MeshPhongMaterial({ color: 0xc8c2af, emissive: 0x191a1c, shininess: 72 })
  const mic = group(lectern, 0.45, 0, -0.72)
  mesh(mic, new T.CylinderGeometry(0.063, 0.091, 0.04, 24), brass, 0, 0.02, 0)
  mesh(mic, new T.CylinderGeometry(0.012, 0.019, 0.685, 12), dark, 0, 0.37, 0)
  mesh(mic, new T.CylinderGeometry(0.025, 0.025, 0.046, 12), brass, 0, 0.7, 0)
  box(mic, brass, 0, 0.74, 0, 0.204, 0.021, 0.034)
  for (const side of [-1, 1]) {
    box(mic, brass, side * 0.094, 0.81, 0, 0.017, 0.15, 0.033)
    mesh(mic, new T.CylinderGeometry(0.019, 0.019, 0.051, 12), nickel, side * 0.094, 0.86, 0).rotation.z = Math.PI / 2
  }
  const head = group(mic, 0, 0.86, 0)
  head.rotation.set(-0.22, -0.54, 0)
  mesh(head, new T.CapsuleGeometry(0.071, 0.096, 6, 16), dark)
  for (let i = -5; i <= 5; i++) {
    const r = 0.073 - 0.0014 * Math.max(0, Math.abs(i) - 2) ** 2
    mesh(head, new T.CylinderGeometry(r, r, 0.009, 16), nickel, 0, i * 0.018, 0)
  }
  box(head, nickel, 0, 0, 0.072, 0.015, 0.174, 0.008)
  const red = new T.MeshBasicMaterial({ color: 0x9e321a })
  mesh(head, new T.SphereGeometry(0.011, 10, 8), red, 0, -0.037, 0.08)
  const blink = new T.Sprite(new T.SpriteMaterial({ map: halo, color: 0xff3928, depthWrite: false, blending: T.AdditiveBlending }))
  head.add(blink)
  blink.position.set(0, -0.037, 0.102)
  blink.scale.setScalar(0.7)

  // A sloping wooden book rest and the sheet that appears after the lights go out.
  const wood = matte(0x7e4926)
  box(lectern, wood, -0.19, 0.218, -0.7, 0.13, 0.436, 0.14)
  const rest = group(lectern, -0.19, 0.45, -0.7)
  rest.rotation.x = 0.49
  box(rest, wood, 0, 0, 0, 0.53, 0.052, 0.44)
  box(rest, brass, 0, 0.037, 0.208, 0.54, 0.034, 0.023)
  const c = canvas(256, 384)
  c.fillStyle = '#caba94'
  c.fillRect(0, 0, 256, 384)
  c.fillStyle = '#252222'
  c.font = 'bold 19px monospace'
  c.fillText('KANTON ST. GALLEN', 20, 35)
  c.font = 'bold 50px monospace'
  c.fillText('SG/01', 20, 116)
  for (let i = 0; i < 13; i++) c.fillRect(20, 147 + i * 14, 194 + 20 * Math.sin(i * 7), 5)
  c.strokeStyle = '#91341c'
  c.lineWidth = 6
  c.beginPath()
  c.arc(189, 308, 43, 0, Math.PI * 2)
  c.stroke()
  const note = mesh(rest, new T.PlaneGeometry(0.26, 0.367), matte(0xffffff, { map: asTexture(c), emissive: 0x2a1c12 }), 0, 0.03, 0)
  note.rotation.x = -Math.PI / 2

  // Brass-bound hymnal. The trajectory passes the original eye level at
  // the end of the prompt, even if the camera ducks underneath.
  const book = group(root)
  const cover = matte(0x922821, { emissive: 0x230504 })
  box(book, matte(0xf3dfb0, { emissive: 0x442a0e }), 0, 0, 0, 0.203, 0.279, 0.052)
  for (const s of [-1, 1]) {
    box(book, cover, 0, 0, s * 0.03, 0.217, 0.29, 0.01)
    box(book, brass, 0, 0.019, s * 0.036, 0.021, 0.153, 0.003)
    box(book, brass, 0, 0.048, s * 0.036, 0.096, 0.02, 0.003)
    for (const x of [-0.095, 0.095]) for (const y of [-0.132, 0.132]) box(book, brass, x, y, s * 0.036, 0.028, 0.03, 0.004)
  }
  box(book, cover, -0.104, 0, 0, 0.014, 0.288, 0.071)
  return (run, scene, t) => {
    lectern.visible = !!scene && !run?.dark
    note.visible = run?.phase === 'record'
    const whistle = run?.event?.id === 'mic'
    red.color.setHex(whistle ? 0xffcc85 : 0x97170f)
    blink.material.opacity = whistle ? 1.3 + 0.6 * Math.sin(t * 11) : 0.069
    book.visible = run?.event?.id === 'book'
    if (book.visible) {
      const k = Math.min(1.12, run.event.progress * 1.12)
      book.position.set(-21.7 + 2.2 * k, 1.65 + 3.79 * k + 5 * k * (1 - k), -5.98 * k)
      book.rotation.set(4.76 * k, 2.76, k * 4.7)
    }
  }
}

export function naveModels(nave, glowField) {
  const { scene, uniforms } = nave
  const root = group(scene)
  const map = flameTexture(),
    halo = haloTexture()
  const lights = candles.map(({ x, z }) => {
    const l = flame(root, map, halo)
    l.f.position.set(x, flameHeight + 0.04, z)
    l.h.position.set(x, flameHeight + 0.04, z)
    // A thin wisp of smoke above a candle that has just been put out.
    const wisp = new T.Sprite(new T.SpriteMaterial({ map: halo, color: 0x9a9a9a, transparent: true, depthWrite: false, opacity: 0 }))
    wisp.scale.set(0.12, 0.6, 1)
    wisp.position.set(x, flameHeight + 0.35, z)
    root.add(wisp)
    return { ...l, wisp, was: false, smoke: 0 }
  })
  // The eternal light in red glass on its pedestal.
  const lamp = group(root, place.source.x, 1.08, place.source.z)
  mesh(
    lamp,
    new T.CylinderGeometry(0.11, 0.08, 0.24, 16),
    new T.MeshBasicMaterial({ color: 0x8e1a12, transparent: true, opacity: 0.85 }),
    0,
    0.12,
    0,
  )
  const eternal = flame(root, map, halo, 0.8)
  eternal.f.position.set(place.source.x, 1.27, place.source.z)
  eternal.h.position.set(place.source.x, 1.25, place.source.z)
  eternal.h.material.color.setHex(0xff5a3a)
  // Cold light below the crypt door, like the one inside the capsule.
  const cold = mesh(root, new T.PlaneGeometry(1.4, 0.5), glow(0x58d8ff, halo, 0.6), 46.8, 0.03, place.crypt.z)
  cold.rotation.x = -Math.PI / 2
  const field = glowField(root, null, place.field, 0.012)

  const aisle = aisleProps(root)
  const pulpit = sermonProps(root, halo)
  // Figures need real light, the hall is painted with its own.
  const sky = new T.HemisphereLight(0x8fa6bd, 0x2a1d14, 0.25)
  const near = [0, 1, 2].map(() => new T.PointLight(0xffb066, 0, 14, 1.4))
  const warmth = new T.PointLight(0xffb066, 0, 9, 1.5)
  const torch = new T.SpotLight(0xffe6b9, 0, 26, 0.49, 0.68, 1.6)
  root.add(sky, ...near, warmth, torch, torch.target)
  let last = 0
  return (q, player, t) => {
    const { mass } = q,
      run = mass.run
    const dt = Math.min(0.1, Math.max(0, t - last))
    last = t
    const lit = mass.lit
    const a = player.church
    if (!a) return
    const scene = mass.scene
    aisle(run, t)
    pulpit(run, scene, t)
    const count = lit.filter(Boolean).length
    uniforms.warm.value = 0.12 + 0.88 * (count / candles.length) ** 1.3
    // The light goes out at once and comes back slowly.
    let gloom = 0
    if (run?.dark || run?.phase === 'uproar') gloom = 1
    else if (run?.sneaking || run?.phase === 'intro') {
      gloom = 0.26 + run.noise * 0.15 + 0.32 * Math.min(1, run.stare)
    } else if (run?.atPulpit && run.score < 5) gloom = 0.24 + run.errors * 0.15
    uniforms.gloom.value += (gloom - uniforms.gloom.value) * Math.min(1, dt * (gloom > 0.6 ? 9 : 1.6))
    const flick = (i) => 0.82 + 0.1 * Math.sin(t * 13 + i * 2.1) + 0.08 * Math.sin(t * 29 + i * 5.3)
    lights.forEach((l, i) => {
      const on = lit[i],
        k = flick(i)
      l.f.visible = l.h.visible = on
      l.f.scale.set(0.05, 0.11 * k, 1)
      l.h.material.opacity = 0.75 * k
      if (l.was && !on) l.smoke = 1
      l.was = on
      l.smoke = Math.max(0, l.smoke - dt * 0.27)
      l.wisp.material.opacity = 0.35 * l.smoke
      l.wisp.position.y = flameHeight + 0.35 + (1 - l.smoke) * 0.8
      const c = candles[i]
      uniforms.lamp.value[i].set(c.x, flameHeight + 0.06, c.z, on ? 1.7 * k : 0)
      uniforms.hue.value[i].setRGB(1, 0.6, 0.3)
    })
    const e = flick(9)
    eternal.f.scale.set(0.04, 0.085 * e, 1)
    uniforms.lamp.value[7].set(place.source.x, 1.3, place.source.z, 1.1 * e)
    uniforms.hue.value[7].setRGB(1, 0.32, 0.16)
    cold.material.opacity = 0.35 + 0.25 * Math.sin(t * 0.7)
    uniforms.lamp.value[8].set(46.6, 0.2, place.crypt.z, 0.35)
    uniforms.hue.value[8].setRGB(0.25, 0.7, 1)
    field.visible = !run
    field.material.opacity = 0.72 + 0.28 * Math.sin(t * 2.1)
    // The spare light warms the goal and later lights the pulpit.
    const mark = run?.phase === 'sneak' ? run.goal : null
    const active = (mark || scene) && !run?.dark
    warmth.position.set(mark?.x ?? -20.45, mark ? 0.68 : 5.84, mark?.z ?? -5.84)
    const { x, y, z } = warmth.position
    warmth.intensity = active ? (mark ? 6 : 1.1) : 0
    uniforms.lamp.value[9].set(x, y, z, active ? (mark ? 1.5 : 0.45) : 0)
    uniforms.hue.value[9].setRGB(1, 0.6, 0.24)
    // The three closest flames light the figures.
    const order = lights
      .map((l, i) => i)
      .filter((i) => lit[i])
      .sort((i, j) => Math.hypot(candles[i].x - a.x, candles[i].z - a.z) - Math.hypot(candles[j].x - a.x, candles[j].z - a.z))
    near.forEach((l, n) => {
      const i = order[n]
      l.intensity = i == null ? 0 : 9 * flick(i)
      if (i != null) l.position.set(candles[i].x, flameHeight + 0.1, candles[i].z)
    })
    sky.intensity = (0.18 + 0.4 * uniforms.warm.value) * (1 - 0.8 * uniforms.gloom.value)
    torch.intensity = player.lamp && !scene ? 46 : 0
    if (player.lamp) {
      const yaw = player.yaw + church.angle
      const s = Math.sin(yaw),
        c = Math.cos(yaw)
      const eye = torch.position.set(a.x, player.eyeY + 1.662 - churchFloor, a.z)
      const k2 = Math.cos(player.pitch)
      torch.target.position.set(eye.x + s * k2 * 5, eye.y + 5 * Math.sin(player.pitch), eye.z - c * k2 * 5)
    }
  }
}

// From outside: the open north portal of the rotunda, warm light and the sound of the organ.
// attach registers the stone and oak with the fog of the city, like every late model.
export function portalModel(scene, land, glowField, bulbs, attach) {
  // The wall of the rotunda is uneven and reaches out to 20.5 m, see check.mjs.
  const at = inCity({ x: portal.x, z: portal.z - 0.7 }, 0)
  const root = group(scene, at.x, land.ground(at.x, at.z), at.z)
  root.rotation.y = church.angle
  const stone = matte(0x9c9282),
    oak = matte(0x4a3020)
  for (const s of [-1, 1]) {
    mesh(root, new T.BoxGeometry(0.7, 5.6, 0.9), stone, s * 2.15, 2.8, 0)
    // Both leaves stand ajar.
    const leaf = group(root, s * 1.8, 0, -0.3)
    leaf.rotation.y = s * 0.55
    mesh(leaf, new T.BoxGeometry(1.75, 4.6, 0.12), oak, -s * 0.88, 2.3, 0)
  }
  mesh(root, new T.BoxGeometry(5, 0.8, 0.9), stone, 0, 5.4, 0)
  for (let i = 0; i < 3; i++) mesh(root, new T.BoxGeometry(5.2 - i * 0.3, 0.16, 0.6), stone, 0, 0.08 + i * 0.16 - 0.48, -1.5 + i * 0.5)
  const warm = mesh(
    root,
    new T.PlaneGeometry(3.6, 4.6),
    new T.MeshBasicMaterial({ color: 0x3a1c08, transparent: true, opacity: 0.9, depthWrite: false, side: T.DoubleSide }),
    0,
    2.3,
    0.1,
  )
  const light = new T.PointLight(0xffa860, 0, 9, 1.6)
  light.position.set(0, 2.2, -1.2)
  root.add(light)
  const step = inCity({ x: 0, z: -22.4 })
  const invite = glowField(scene, land, { ...step, r: 1.5 })
  const beacon = {
    position: new T.Vector3(step.x, land.ground(step.x, step.z) + 0.5, step.z),
    level: 20,
    axis: new T.Vector3(),
    tint: 0x63e6f2,
    scale: 0.01,
  }
  bulbs.push(beacon)
  const height = beacon.position.y
  attach(root)
  return (q, eye, t) => {
    const first = !q.medals.mass && !q.medals.grill && !q.run
    invite.visible = first && Math.hypot(eye.x - step.x, eye.z - step.z) < 130
    invite.material.opacity = 0.72 + 0.28 * Math.sin(t * 2.1)
    beacon.position.y = first ? height : -4000
    const d = Math.hypot(eye.x - at.x, eye.z - at.z)
    root.visible = d < 160
    const k = q.mass.lit.filter(Boolean).length / 7
    warm.material.color.setRGB(0.14 + 0.2 * k + 0.02 * Math.sin(t * 9), 0.07 + 0.1 * k, 0.03)
    light.intensity = d < 40 ? 5 + 6 * k : 0
  }
}
