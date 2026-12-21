import * as T from 'three'
import { furnishings } from './churchFurniture.js'
import { stand, tipTime } from './aisle.js'
import { asTexture, box, canvas, group, matte, mesh } from './utils.js'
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
    new T.SpriteMaterial({
      map,
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  f.scale.set(0.05 * size, 0.11 * size, 1)
  const h = new T.Sprite(
    new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
  )
  h.scale.setScalar(0.9 * size)
  root.add(f, h)
  return { f, h }
}

// A gold inlay marks the destination. Only the furniture blocks the way.
function goalMark() {
  const c = canvas(512)
  c.translate(256, 256)
  const wash = c.createRadialGradient(0, 0, 0, 0, 0, 256)
  wash.addColorStop(0, '#ffe891aa')
  wash.addColorStop(0.76, '#ffc04255')
  wash.addColorStop(0.9, '#ffbc5088')
  wash.addColorStop(1, '#d2541100')
  c.fillStyle = wash
  c.fillRect(-256, -256, 512, 512)
  c.strokeStyle = c.fillStyle = '#ffdc88'
  for (const radius of [232, 122]) {
    c.lineWidth = radius === 232 ? 6 : 3
    c.beginPath()
    c.arc(0, 0, radius, 0, Math.PI * 2)
    c.stroke()
  }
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
  return glow(0xffffff, asTexture(c))
}

function aisleProps(root, map, halo) {
  const floor = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const goal = mesh(root, floor, goalMark())
  const objects = group(root)
  const models = furnishings()
  const shade = canvas(128)
  const contact = shade.createRadialGradient(64, 64, 0, 64, 64, 64)
  contact.addColorStop(0, '#000')
  contact.addColorStop(0.52, '#000c')
  contact.addColorStop(1, '#0000')
  shade.fillStyle = contact
  shade.fillRect(0, 0, 128, 128)
  const shadow = new T.MeshBasicMaterial({
    map: asTexture(shade),
    transparent: true,
    opacity: 0.59,
    depthWrite: false,
  })
  const frame = group(objects)
  const brass = models.stand
  frame.add(brass)
  const tips = models.wicks.map(([x, y]) => {
    const { f, h } = flame(brass, map, halo, 1.1)
    f.position.set(x, y, 0)
    h.position.copy(f.position)
    const smoke = new T.Sprite(
      new T.SpriteMaterial({ map: halo, color: 0xb5ad9f, transparent: true, depthWrite: false }),
    )
    objects.add(smoke)
    return { f, h, smoke }
  })
  const pool = []
  return (run, t) => {
    goal.visible = !!run?.sneaking
    objects.visible = !!run && run.phase !== 'brief' && !run.vacant
    if (!objects.visible) return
    const { x, z, r } = run.goal
    goal.position.set(x, 0.015, z)
    goal.scale.setScalar(2.2 * r)
    goal.material.opacity = 0.85 + 0.15 * Math.sin(t * 3.3)
    for (const [i, h] of run.hazards.entries()) {
      let slot = pool[i]
      if (!slot) {
        slot = pool[i] = { shadow: mesh(objects, floor, shadow) }
      }
      const s = slot.shadow
      s.position.set(h.x, 0.012, h.center)
      s.scale.set(h.depth * 1.45, 1, h.width * 1.45)
      if (h.kind === 'stand') {
        // The contact edge of the foot is the hinge, not the centre.
        frame.position.set(h.x, 0, h.side * stand.pivot)
        frame.rotation.x = -h.side * h.angle
        brass.position.z = h.side * stand.radius
        for (const [j, tip] of tips.entries()) {
          const flick = 0.86 + 0.14 * Math.sin(t * 17 + j * 3)
          tip.f.visible = tip.h.visible = !h.impact
          tip.h.material.opacity = flick
          tip.f.scale.y = 0.12 * flick
          const k = Math.max(0, Math.min(1, (h.elapsed - tipTime) / 1.5))
          tip.smoke.visible = h.impact && k < 1
          if (tip.smoke.visible) {
            tip.smoke.position.set(
              h.x + tip.f.position.x + 0.05 * Math.sin(5 * k + j),
              stand.radius + 0.1 + 0.37 * k,
              h.side * (stand.pivot - tip.f.position.y),
            )
            tip.smoke.scale.set(0.17 + 0.18 * k, 0.37 + 0.36 * k, 1)
            tip.smoke.material.opacity = (1 - k) * 0.69
          }
        }
      } else {
        if (!slot[h.kind]) {
          slot[h.kind] = models[h.kind].clone()
          objects.add(slot[h.kind])
        }
        if (slot.current) slot.current.visible = false
        const prop = (slot.current = slot[h.kind])
        prop.visible = true
        if (!h.spent) slot.bump = null
        else if (slot.bump == null) slot.bump = t
        const k = h.spent ? Math.min(1, (t - slot.bump) * 2) : 0
        prop.position.set(h.x + 0.025 * Math.sin(15 * k) * (1 - k), 0, h.z)
      }
    }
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
  const blink = new T.Sprite(
    new T.SpriteMaterial({ map: halo, color: 0xff3928, depthWrite: false, blending: T.AdditiveBlending }),
  )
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
  c.fillText('ZUM GEDENKEN AN', 20, 35)
  c.font = 'bold 50px monospace'
  c.fillText('SG/01', 20, 116)
  for (let i = 0; i < 13; i++) c.fillRect(20, 147 + i * 14, 194 + 20 * Math.sin(i * 7), 5)
  c.strokeStyle = '#91341c'
  c.lineWidth = 6
  c.beginPath()
  c.arc(189, 308, 43, 0, Math.PI * 2)
  c.stroke()
  const note = mesh(
    rest,
    new T.PlaneGeometry(0.26, 0.367),
    matte(0xffffff, { map: asTexture(c), emissive: 0x2a1c12 }),
    0,
    0.03,
    0,
  )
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
    for (const x of [-0.095, 0.095])
      for (const y of [-0.132, 0.132]) box(book, brass, x, y, s * 0.036, 0.028, 0.03, 0.004)
  }
  box(book, cover, -0.104, 0, 0, 0.014, 0.288, 0.071)
  return (run, scene, t) => {
    lectern.visible = !!scene && !run?.dark && run.phase !== 'scare'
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
    const wisp = new T.Sprite(
      new T.SpriteMaterial({ map: halo, color: 0x9a9a9a, transparent: true, depthWrite: false, opacity: 0 }),
    )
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

  const aisle = aisleProps(root, map, halo)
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
    if (run?.dark || ['uproar', 'silence', 'scare'].includes(run?.phase)) gloom = 1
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
    if (run?.phase === 'scare') {
      warmth.position.set(-19.47, 5.2, -6)
      warmth.intensity = 0.42
      uniforms.lamp.value[9].w = 0
    } else {
      warmth.position.set(mark?.x ?? -20.45, mark ? 0.68 : 5.84, mark?.z ?? -5.84)
      const { x, y, z } = warmth.position
      warmth.intensity = active ? (mark ? 6 : 1.1) : 0
      uniforms.lamp.value[9].set(x, y, z, active ? (mark ? 1.5 : 0.45) : 0)
      uniforms.hue.value[9].setRGB(1, 0.6, 0.24)
    }
    // The three closest flames light the figures.
    const order = lights
      .map((l, i) => i)
      .filter((i) => lit[i])
      .sort(
        (i, j) =>
          Math.hypot(candles[i].x - a.x, candles[i].z - a.z) - Math.hypot(candles[j].x - a.x, candles[j].z - a.z),
      )
    near.forEach((l, n) => {
      const i = order[n]
      l.intensity = i == null ? 0 : 9 * flick(i)
      if (i != null) l.position.set(candles[i].x, flameHeight + 0.1, candles[i].z)
    })
    if (run && !run.vacant && run.phase !== 'brief') {
      // Soft spill light from the upper windows keeps the carved details visible.
      near[1].position.set(a.x - 0.65, 3.5, -2.4)
      near[1].color.setHex(0xc1d7ef)
      near[1].intensity = run.atPulpit ? 0 : 5.7 * (1 - uniforms.gloom.value * 0.6)
      const holder = run.hazards.find((h) => h.kind === 'stand')
      if (!holder.impact) {
        near[2].position.set(holder.x, 1.24, holder.center)
        near[2].intensity = 1.48 * flick(5)
      }
    } else near[1].color.setHex(0xffb066)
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
  for (let i = 0; i < 3; i++)
    mesh(root, new T.BoxGeometry(5.2 - i * 0.3, 0.16, 0.6), stone, 0, 0.08 + i * 0.16 - 0.48, -1.5 + i * 0.5)
  const warm = mesh(
    root,
    new T.PlaneGeometry(3.6, 4.6),
    new T.MeshBasicMaterial({
      color: 0x3a1c08,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      side: T.DoubleSide,
    }),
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
