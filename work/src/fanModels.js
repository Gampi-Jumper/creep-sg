import * as T from 'three'
import { asTexture, canvas, clamp, group, matte, mesh, mix, rng, vec } from './utils.js'
import { arena, here, point, shop } from './arenaPlan.js'
import { height as H } from './mallPlan.js'
import { tunnel } from './fanDeck.js'
import { breath, need } from './fanmarsch.js'
import { hall, pitch } from './fanQuest.js'
import { radius, tackle } from './nachspielzeit.js'
import { stops, door } from './extraBus.js'
import { glowField } from './questModels.js'
import { megaphoneModel } from './megaphone.js'
import { capsuleFilm } from './capsuleFilm.js'
import { transitKit, part, rod, block, steel, dark } from './transitKit.js'
import { bus } from './vehicles.js'
import { textile } from './tailor.js'
import { expose } from './infectedModels.js'

const { sin, cos, max, min, abs, PI, floor } = Math
const glow = (map, opacity = 1, color = 0xffffff) =>
  new T.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })
const plain = (map, more = {}) => new T.MeshBasicMaterial({ map, ...more })
const quiet = (m) => {
  m.castShadow = m.receiveShadow = false
  return m
}
function halo() {
  const c = canvas(128), g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#ffffffff')
  g.addColorStop(0.25, '#ffffff66')
  g.addColorStop(1, '#ffffff00')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
  return asTexture(c)
}

// ---- the extra bus at both ends ----
// Passengers behind the glass. The second picture shows the same ones, a moment later.
function guests(turned) {
  const c = canvas(1536, 192), r = rng(1911)
  const warm = c.createLinearGradient(0, 0, 0, 192)
  warm.addColorStop(0, '#d9e8d8')
  warm.addColorStop(0.3, '#90a898')
  warm.addColorStop(1, '#3d5048')
  c.fillStyle = warm
  c.fillRect(0, 0, 1536, 192)
  for (let i = 0; i < 15; i++) {
    const x = 60 + i * 101 + r() * 14, y = 104 + r() * 14, side = turned ? 0 : -9
    if (r() < 0.24) continue
    c.fillStyle = '#0a1110'
    c.beginPath()
    c.ellipse(x, 196, 42, 66, 0, 0, 2 * PI)
    c.fill()
    c.beginPath()
    c.ellipse(x + side, y, turned ? 20 : 22, 27, turned ? 0.12 : -0.05, 0, 2 * PI)
    c.fill()
    if (!turned) {
      c.beginPath()
      c.ellipse(x - 30, y + 5, 7, 5, 0.4, 0, 2 * PI)
      c.fill()
    }
    c.fillStyle = i % 3 ? '#0f5e3b' : '#b9bba9'
    c.fillRect(x - 24, y + 24, 48, 14)
    c.fillStyle = i % 3 ? '#b9bba9' : '#0f5e3b'
    c.fillRect(x - 8, y + 24, 13, 14)
    if (!turned) continue
    c.fillStyle = '#fff2c8'
    for (const s of [-1, 1]) {
      c.beginPath()
      c.arc(x + s * 7, y - 3, 2.3, 0, 2 * PI)
      c.fill()
    }
  }
  // Dirt runs down the glass.
  for (let i = 0; i < 90; i++) {
    c.fillStyle = '#08100e30'
    c.fillRect(r() * 1536, 0, 1 + r() * 5, 60 + r() * 130)
  }
  for (let i = 0; i <= 10; i++) {
    c.fillStyle = '#0b0f10'
    c.fillRect(i * 153.6 - 5, 0, 10, 192)
  }
  return asTexture(c)
}
function banner(text, ink = '#ffb02e', w = 1024, h = 128, size = 86) {
  const c = canvas(w, h)
  c.fillStyle = '#0a0b09'
  c.fillRect(0, 0, w, h)
  c.fillStyle = ink
  c.font = `bold ${size}px Barlow, sans-serif`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(text, w / 2, h / 2 + 5, w - 40)
  c.fillStyle = '#0a0b09aa'
  for (let x = 0; x < w; x += 6) c.fillRect(x, 0, 1.6, h)
  for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 1.6)
  return asTexture(c)
}
export function busStops(scene, land, city, bulbs, attach) {
  const words = banner('EXTRABUS  ·  MATCHBESUCHER'), sat = guests(false), stare = guests(true)
  const stands = stops.map(({ bus: at, angle, field, name }, i) => {
    const kit = transitKit(scene, land, city, bulbs, 1), known = bulbs.length
    const y = land.ground(at.x, at.z)
    bus(kit, kit.root, at.x, y, at.z, angle, ' ')
    const place = part(kit.root, at.x, y, at.z, angle)
    // A stop that somebody has set up for one evening.
    const post = part(place, door + 2.4, kit.ground(place, door + 2.4, -2.5), -2.5)
    rod(post, steel, [0, 0, 0], [0, 2.75, 0], 0.035)
    block(post, dark, 0, 0.03, 0, 0.5, 0.06, 0.5)
    for (const s of [0, PI]) kit.sign(post, 0, 2.38, s ? -0.04 : 0.04, 0.92, 0.62, i ? 'EXTRABUS|GBS' : 'EXTRABUS|SHOPPING ARENA', s, '#0c5a3a')
    kit.solid(place, door + 2.4, -2.5, 0.12)
    kit.bulb(place, door, 2.5, -2.1, 30, 0xdff0e2)
    kit.bulb(place, 9.5, 2.3, -2, 16, 0xdff0e2)
    const lamps = bulbs.slice(known), heights = lamps.map((b) => b.position.y)
    // Everything that only shines while the bus is on duty.
    const lit = group(scene, at.x, y, at.z)
    lit.rotation.y = angle
    const windows = plain(sat)
    for (const [from, long] of [[0.72, 9.45], [11.05, 7.3]])
      for (const s of [-1, 1]) {
        const w = quiet(mesh(lit, new T.PlaneGeometry(long, 1.12), windows, from + long / 2, 1.88, s * 1.297))
        w.rotation.y = s > 0 ? 0 : PI
      }
    const front = quiet(mesh(lit, new T.PlaneGeometry(1.94, 0.29), plain(words), -0.02, 2.53, 0))
    front.rotation.y = -PI / 2
    const flank = quiet(mesh(lit, new T.PlaneGeometry(4.6, 0.33), plain(words), 6.1, 2.777, -1.262))
    flank.rotation.y = PI
    const invite = quiet(glowField(scene, land, field))
    attach(kit.finish())
    attach(lit)
    attach(invite)
    return { at, field, root: kit.root, lit, windows, invite, lamps, heights, name, turned: 0, on: null }
  })
  let last = 0
  return ({ bus: line, run }, p, t) => {
    const dt = min(0.1, max(0, t - last))
    last = t
    for (const s of stands) {
      const d = Math.hypot(p.x - s.at.x, p.z - s.at.z), near = d < 230
      s.root.visible = near
      const on = line.open
      if (on !== s.on) {
        s.on = on
        s.lamps.forEach((lamp, i) => (lamp.position.y = on ? s.heights[i] : -4000))
      }
      s.lit.visible = near && on
      s.invite.visible = near && on && !run
      if (!s.lit.visible) continue
      s.invite.material.opacity = 0.72 + 0.28 * sin(t * 2.1)
      // Whoever comes close is being looked at. The light trembles, then all heads are turned.
      const close = Math.hypot(p.x - s.field.x, p.z - s.field.z) < 6.5
      s.turned = clamp(s.turned + (close ? dt / 0.5 : -dt / 1.2), 0, 1)
      s.windows.map = s.turned > 0.5 ? stare : sat
      const blink = s.turned > 0.12 && s.turned < 0.9 ? (sin(t * 61) > 0.1 ? 1 : 0.15) : 1
      s.windows.color.setScalar((0.82 + 0.05 * sin(t * 33)) * blink)
    }
  }
}

// ---- voices as rings on the ground ----
function waves(root) {
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    uniforms: { k: { value: 0 }, arc: { value: 4 }, hue: { value: new T.Color(0x9fe8ff) } },
    vertexShader: 'varying vec2 at;void main(){at=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 at;uniform float k,arc;uniform vec3 hue;
      void main(){
        float r=length(at);
        if(r>1.||r<.02)discard;
        float side=abs(atan(at.x,at.y));
        float edge=1.-smoothstep(arc-.06,arc,side);
        float line=0.;
        for(int i=0;i<4;i++){float d=(r-(k-float(i)*.085))*24.;line+=exp(-d*d)*(1.-float(i)*.2);}
        gl_FragColor=vec4(hue*line*edge*(1.-k)*1.5,1.);
        #include <colorspace_fragment>
      }`,
  })
  const plane = quiet(mesh(root, new T.PlaneGeometry(2, 2).rotateX(-PI / 2), material))
  plane.visible = false
  plane.renderOrder = 3
  return (wave, y, turn = 0) => {
    plane.visible = !!wave
    if (!wave) return
    const { uniforms } = material
    plane.position.set(wave.x, y, wave.z)
    plane.scale.setScalar(wave.reach)
    uniforms.k.value = 0.08 + (wave.age / 0.7) * 0.95
    uniforms.arc.value = wave.cone == null ? 4 : breath.arc
    uniforms.hue.value.setHex(wave.cone == null ? 0x9fe8ff : 0xff5a36)
    plane.rotation.y = wave.cone == null ? 0 : wave.cone - turn
  }
}

// ---- the hall ----
const fract = (x) => x - floor(x)
const hash = (x, y) => fract(sin(x * 17.171 + y * 43.27) * 1342.675)
// The painted lamps of the halls, see the shader in school.js: which of them burn, and how.
function lampAt(k, row, t) {
  const power = hash(k, row + 3)
  const s = sin(t * 1.27 + k * 3.1) * 0.73 + 0.27 * sin(t * 3.2 + k), v = clamp((s - 0.81) / 0.16, 0, 1), pulse = v * v * (3 - 2 * v)
  let level = (power < 0.24 ? 0.025 : 0.94) * (1 - 0.89 * pulse)
  if (abs(row * 5.5) < 8 && power > 0.18) level = max(level, 0.29)
  return [level, power > 0.71 ? 0xffab61 : 0xa3def0]
}
function sign(c, title, line) {
  c.fillStyle = '#d8d3c0'
  c.font = 'bold 54px Barlow, sans-serif'
  c.textAlign = 'center'
  c.fillText(title, 512, 210)
  c.font = 'bold 27px Barlow, sans-serif'
  c.fillText(line, 512, 252)
}
function fireDoor(c, r) {
  // Hands that came too late
  c.fillStyle = '#4a0f0d'
  for (const [x, y] of [[190, 330], [236, 352], [700, 318]]) {
    c.beginPath()
    c.ellipse(x, y, 13, 16, 0, 0, 7)
    c.fill()
    for (let i = 0; i < 4; i++) c.fillRect(x - 13 + i * 7, y - 38 + abs(i - 1.5) * 4, 5, 28)
    c.fillRect(x - 4, y + 10, 6, 60 + r() * 60)
  }
  sign(c, 'BRANDSCHUTZTOR', 'Durchgang freihalten')
}
// Scratched into the paint by somebody who stood here before.
function warning(c, r) {
  c.save()
  c.translate(512, 300)
  c.rotate(-0.03)
  c.textAlign = 'center'
  c.font = 'bold 58px Barlow, sans-serif'
  c.lineJoin = 'round'
  for (let i = 0; i < 4; i++) {
    c.strokeStyle = `rgba(222,226,214,${0.3 + 0.3 * r()})`
    c.lineWidth = 1.5 + 2 * r()
    c.strokeText('DREH DICH UM', 3 * r() - 1.5, 3 * r() - 1.5)
  }
  c.restore()
  c.strokeStyle = '#cfd3c855'
  c.lineWidth = 1.6
  for (let i = 0; i < 44; i++) {
    const x = 300 + r() * 424, y = 210 + r() * 170
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + r() * 50 - 25, y + 10 + r() * 60)
    c.stroke()
  }
}
function shutter(print = fireDoor) {
  const c = canvas(1024, 512), r = rng(77)
  c.fillStyle = '#6b716e'
  c.fillRect(0, 0, 1024, 512)
  for (let y = 0; y < 512; y += 16) {
    c.fillStyle = '#8b918c'
    c.fillRect(0, y, 1024, 3)
    c.fillStyle = '#3d4342'
    c.fillRect(0, y + 12, 1024, 4)
  }
  for (let i = 0; i < 260; i++) {
    const x = r() * 1024, y = r() * 512, h = 14 + r() ** 3 * 190
    const g = c.createLinearGradient(0, y, 0, y + h)
    g.addColorStop(0, r() < 0.6 ? '#4c2c18a8' : '#1c221fa0')
    g.addColorStop(1, '#4c2c1800')
    c.fillStyle = g
    c.fillRect(x, y, 1 + r() * 9, h)
  }
  print(c, r)
  for (let x = -40; x < 1064; x += 44) {
    c.fillStyle = '#d7a51d'
    c.beginPath()
    c.moveTo(x, 512)
    c.lineTo(x + 22, 512)
    c.lineTo(x + 48, 474)
    c.lineTo(x + 26, 474)
    c.fill()
    c.fillStyle = '#151817'
    c.beginPath()
    c.moveTo(x + 22, 512)
    c.lineTo(x + 44, 512)
    c.lineTo(x + 70, 474)
    c.lineTo(x + 48, 474)
    c.fill()
  }
  return asTexture(c)
}
function handwheel(root, steelish) {
  const wheel = group(root)
  mesh(wheel, new T.TorusGeometry(0.21, 0.018, 8, 26), steelish)
  for (let i = 0; i < 3; i++) mesh(wheel, new T.BoxGeometry(0.4, 0.024, 0.02), steelish).rotation.z = (i * PI) / 3
  mesh(wheel, new T.CylinderGeometry(0.02, 0.02, 0.13, 10).rotateX(PI / 2), matte(0xa32a1f), 0.19, 0, 0.07)
  return wheel
}
export function hallModels(mall) {
  const root = group(mall.scene)
  // Figures need real light, the halls are painted with their own.
  const sky = new T.HemisphereLight(0x9db4c6, 0x3a332c, 0.62)
  const near = Array.from({ length: 6 }, () => new T.PointLight(0xffffff, 0, 11, 1.4))
  const torch = new T.SpotLight(0xffe6b9, 0, 26, 0.49, 0.68, 1.6)
  const alarm = new T.PointLight(0xff2a14, 0, 17, 1.3), lure = new T.PointLight(0xff5fb0, 0, 13, 1.2)
  root.add(sky, ...near, torch, torch.target, alarm, lure)
  const soft = halo()
  // The megaphone on its table in the Fanshop
  const prize = group(root, hall.table.x, 0.98, hall.table.z)
  const trumpet = megaphoneModel()
  prize.add(trumpet)
  trumpet.rotation.set(PI / 2 - 0.16, 0, 0.35)
  trumpet.position.set(0, 0.12, -0.15)
  const led = new T.Sprite(new T.SpriteMaterial({ map: soft, color: 0x62ff8a, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  led.scale.setScalar(0.16)
  led.position.set(0.03, 0.18, -0.09)
  prize.add(led)
  const shine = new T.PointLight(0xffd79a, 0, 5, 1.5)
  shine.position.set(0, 1.3, 0.9)
  prize.add(shine)
  const invite = quiet(glowField(root, null, hall.field, 0.032))
  // Fire doors
  const face = shutter(), iron = matte(0x4a504e), dirt = textile(33, true)
  const doors = hall.gates.map((u) => {
    const g = group(root, u, 0, 0)
    const panel = group(g)
    for (const s of [-1, 1]) {
      const side = quiet(mesh(panel, new T.PlaneGeometry(18.2, 4.6), matte(0xffffff, { map: face, emissive: 0x101312 }), s * 0.065, 2.3, 0))
      side.rotation.y = (s * PI) / 2
    }
    quiet(mesh(panel, new T.BoxGeometry(0.17, 0.12, 18.2), matte(0x17191a), 0, 0.06, 0))
    for (const s of [-1, 1]) {
      quiet(mesh(g, new T.BoxGeometry(0.3, H, 0.13), iron, 0, H / 2, s * 9.02))
      quiet(mesh(g, new T.BoxGeometry(0.42, 0.34, 18.2), iron, 0, 4.36, 0))
    }
    // The emergency crank on the northern wall, with its lamp
    const box = group(g, 0, 1.24, hall.crank - 0.72)
    quiet(mesh(box, new T.BoxGeometry(0.62, 0.86, 0.12), matte(0x8d8f88, { map: dirt })))
    const sign = quiet(mesh(box, new T.PlaneGeometry(0.56, 0.17), plain(banner('NOTKURBEL', '#f5efd9', 512, 156, 82)), 0, 0.33, 0.063))
    const wheel = handwheel(box, matte(0xb8bab2, { emissive: 0x141615 }))
    wheel.position.set(0, -0.06, 0.13)
    const lens = quiet(mesh(g, new T.SphereGeometry(0.095, 14, 10), plain(null, { color: 0x3a0d08 }), 0, 2.32, hall.crank - 0.66))
    const flare = new T.Sprite(new T.SpriteMaterial({ map: soft, color: 0xff3a1e, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
    flare.position.copy(lens.position)
    g.add(flare)
    return { u, panel, wheel, lens, flare, sign, turn: 0 }
  })
  // Bait
  const tags = Object.entries({ beer: 'FREIBIER', trousers: 'HOSEN −50 %', hand: 'LINKE HAND' }).map(([key, text]) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: banner(text, '#ff8fca', 768, 160, 118), transparent: true, depthWrite: false }))
    s.scale.set(3.4, 0.71, 1)
    root.add(s)
    return [key, s]
  })
  // The way out, green as soon as there are enough of them.
  const exit = quiet(glowField(root, null, { ...hall.exit, r: 3.3 }, 0.034))
  const plate = quiet(mesh(root, new T.PlaneGeometry(6.6, 0.82), plain(banner('SEKTOR D  ·  EINLASS', '#ffe9b0', 1024, 128, 84)), hall.exit.x + 3.4, 3.62, 0))
  plate.rotation.y = PI / 2
  const drawWave = waves(root)
  let last = 0
  return ({ fans, medals }, player, t) => {
    const dt = min(0.1, max(0, t - last))
    last = t
    const a = player.mall, ground = a.floor === 0, { run } = fans
    root.visible = ground
    if (!ground) return
    // The six closest lamps that burn
    const list = []
    for (let k = floor(a.x / 5.4) - 2; k <= floor(a.x / 5.4) + 3; k++) for (let row = -2; row <= 2; row++) list.push([Math.hypot(k * 5.4 - a.x, row * 5.5 - a.z), k, row])
    list.sort((p, q) => p[0] - q[0])
    let n = 0
    for (const [, k, row] of list) {
      if (n === near.length) break
      const [level, hue] = lampAt(k, row, t)
      if (level < 0.05) continue
      const l = near[n++]
      l.position.set(k * 5.4, H - 0.6, row * 5.5)
      l.color.setHex(hue)
      l.intensity = 9 * level
    }
    for (; n < near.length; n++) near[n].intensity = 0
    const open = !!medals.school && !medals.fans && !fans.resumes
    invite.visible = open && !run
    invite.material.opacity = 0.72 + 0.28 * sin(t * 2.1)
    prize.visible = open && !fans.taken
    shine.intensity = prize.visible ? 5 : 0
    led.material.opacity = 0.35 + 0.65 * max(0, sin(t * 4))
    // Shutters roll down, the crank brings them back up.
    let red = null
    for (const d of doors) {
      const gate = fans.gates.find((g) => g.u === d.u)
      const rise = gate ? gate.open : 1
      d.panel.position.y = 4.34 * rise
      d.panel.visible = rise < 0.995
      const want = gate ? gate.turns + (gate.state === 'opening' ? 3 * gate.open : 0) : 0
      d.turn += (want - d.turn) * min(1, dt * 7)
      d.wheel.rotation.z = -d.turn * 2.1
      const on = !!gate && gate.state !== 'open'
      const beat = on ? 0.5 + 0.5 * sin(t * 9) : 0
      d.lens.material.color.setRGB(0.12 + 0.88 * beat, 0.03 + 0.12 * beat, 0.02 + 0.05 * beat)
      d.flare.visible = on
      d.flare.scale.setScalar(0.5 + 1.5 * beat)
      if (on && (!red || abs(d.u - a.x) < abs(red.u - a.x))) red = d
    }
    alarm.intensity = red ? 22 * (0.5 + 0.5 * sin(t * 9)) : 0
    if (red) alarm.position.set(red.u + (a.x < red.u ? -1 : 1), 2.7, -6.6)
    const { offer } = fans
    for (const [key, tag] of tags) {
      tag.visible = offer?.key === key
      if (tag.visible) {
        tag.position.set(offer.x, 2.55 + 0.1 * sin(t * 2.6), offer.z - Math.sign(offer.z) * 2.6)
        tag.material.color.setScalar(sin(t * 11) > -0.6 ? 1 : 0.35)
      }
    }
    lure.intensity = offer ? 17 * (0.7 + 0.3 * sin(t * 11)) : 0
    if (offer) lure.position.set(offer.x, 2.4, offer.z - Math.sign(offer.z) * 2)
    const marching = run?.phase === 'hall', enough = marching && fans.following >= need
    exit.visible = marching
    exit.material.color.setHex(enough ? 0xffffff : 0x54606a)
    exit.material.opacity = enough ? 0.75 + 0.25 * sin(t * 4) : 0.45
    plate.material.color.setScalar(enough ? 1 : 0.45 + 0.1 * sin(t * 3))
    drawWave(marching && fans.wave, 0.05)
    torch.intensity = player.lamp ? 46 : 0
    if (!player.lamp) return
    const yaw = player.yaw + arena.angle, k = cos(player.pitch)
    torch.position.set(a.x, player.eyeY + 1.5 - shop.level, a.z)
    torch.target.position.set(a.x + sin(yaw) * k * 5, torch.position.y + 5 * sin(player.pitch), a.z - cos(yaw) * k * 5)
  }
}

// ---- the stadium ----
function leather() {
  const c = canvas(256, 128), r = rng(4)
  c.fillStyle = '#d9d7cb'
  c.fillRect(0, 0, 256, 128)
  c.fillStyle = '#16211d'
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 3; j++) {
      const x = i * 43 + (j % 2) * 21, y = 20 + j * 44
      c.beginPath()
      for (let k = 0; k < 5; k++) c.lineTo(x + 12 * sin((k * 2 * PI) / 5), y - 12 * cos((k * 2 * PI) / 5))
      c.fill()
    }
  for (let i = 0; i < 160; i++) {
    c.fillStyle = r() < 0.6 ? '#3c4a2c55' : '#3b120e66'
    c.fillRect(r() * 256, r() * 128, 2 + r() * 9, 1 + r() * 4)
  }
  return asTexture(c)
}
// Score and clock in weary diodes.
function scoreboard() {
  const c = canvas(1024, 374), map = asTexture(c)
  let shown = ''
  return {
    map,
    show(wall) {
      const left = Math.ceil(max(0, wall.clock || 0))
      const text = wall.off ? '' : `${wall.score} : ${wall.away}|${wall.word || 'NACHSPIELZEIT  ' + floor(left / 60) + ':' + String(left % 60).padStart(2, '0')}`
      if (text === shown) return
      shown = text
      c.fillStyle = wall.off ? '#020304' : '#071318'
      c.fillRect(0, 0, 1024, 374)
      if (!wall.off) {
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillStyle = '#9fd2bd'
        c.font = 'bold 66px Barlow, sans-serif'
        c.fillText('FCSG', 170, 118)
        c.fillText('GAST', 854, 118)
        c.font = 'bold 190px Barlow, sans-serif'
        c.fillStyle = '#eaf3e4'
        c.fillText(text.split('|')[0], 512, 132)
        c.font = 'bold 74px Barlow, sans-serif'
        c.fillStyle = '#ffb347'
        c.fillText(text.split('|')[1], 512, 300)
        c.fillStyle = '#07131866'
        for (let y = 0; y < 374; y += 5) c.fillRect(0, y, 1024, 1.6)
        // Dead modules
        c.fillStyle = '#04090c'
        for (const [x, y] of [[0, 320], [896, 0], [960, 0], [448, 0]]) c.fillRect(x, y, 64, 54)
      }
      map.needsUpdate = true
    },
  }
}
export function pitchModels(scene, land, stadium, attach, renderer, faces) {
  const root = group(scene, arena.x, arena.level, arena.z)
  root.rotation.y = arena.angle
  const ball = quiet(mesh(root, new T.SphereGeometry(radius, 22, 16), matte(0xffffff, { map: leather(), emissive: 0x2a2c28 })))
  const dark = canvas(64), g = dark.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, '#000000c8')
  g.addColorStop(1, '#00000000')
  dark.fillStyle = g
  dark.fillRect(0, 0, 64, 64)
  const shade = quiet(mesh(root, new T.PlaneGeometry(0.62, 0.62).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: asTexture(dark), transparent: true, depthWrite: false })))
  const ring = quiet(mesh(root, new T.RingGeometry(0.42, 0.52, 36).rotateX(-PI / 2), glow(null, 0.7, 0xffd27c)))
  // The shutter below the main stand rolls down in front of whoever is still outside.
  const tall = 3.72, sides = [(c) => sign(c, 'SPIELERTUNNEL', 'Zutritt nur für Spieler, die noch laufen'), warning].map((print) => shutter(print))
  const roll = group(root, 0, 0, tunnel.gate)
  const panel = group(roll)
  for (const [i, map] of sides.entries()) {
    map.wrapT = T.RepeatWrapping
    const material = new T.MeshLambertMaterial({ map, emissive: 0x141817 })
    // The torch is very close to it at the end.
    material.onBeforeCompile = expose
    quiet(mesh(panel, new T.PlaneGeometry(5.52, 1).translate(0, 0.5, 0).rotateY(i * PI), material))
  }
  const lip = quiet(mesh(roll, new T.BoxGeometry(5.52, 0.13, 0.16), matte(0xd0a223, { emissive: 0x2a1f04 })))
  const chain = quiet(mesh(roll, new T.CylinderGeometry(0.018, 0.018, 1.5, 8), matte(0xb9beb8, { emissive: 0x1b1d1b }), -2.35, 2.5, -0.5))
  const grip = quiet(mesh(roll, new T.TorusGeometry(0.09, 0.02, 8, 18), matte(0xb32a1c, { emissive: 0x300805 }), -2.35, 1.66, -0.5))
  const spot = quiet(glowField(root, null, { x: 0, z: tunnel.gate - 1.35, r: 1.5 }, 0.05))
  // Video wall
  const board = scoreboard(), film = capsuleFilm(renderer, faces)
  const wall = quiet(mesh(root, new T.PlaneGeometry(12.48, 4.56), new T.MeshBasicMaterial({ map: board.map, fog: false }), pitch.wall.x, pitch.wall.y, pitch.wall.z))
  wall.rotation.y = -PI / 2
  const spill = new T.PointLight(0xa9d6ff, 0, 90, 0.9)
  spill.position.set(66, 13, 0)
  root.add(spill)
  // What the leader of the choir is about to do, drawn on the grass.
  const cone = quiet(mesh(root, new T.PlaneGeometry(2, 2).rotateX(-PI / 2), new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { k: { value: 0 }, hot: { value: 0 }, arc: { value: breath.arc }, time: { value: 0 } },
    vertexShader: 'varying vec2 at;void main(){at=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 at;uniform float k,hot,arc,time;
      void main(){
        float r=length(at),side=abs(atan(at.x,at.y));
        if(r>1.||side>arc)discard;
        float rim=smoothstep(arc-.05,arc,side)+smoothstep(.965,1.,r);
        float fill=step(r,k);
        vec3 hue=mix(vec3(.95,.13,.05),vec3(1.,.78,.2),hot);
        float a=.13+.3*fill+.55*min(1.,rim)+hot*(.2+.12*sin(time*40.));
        gl_FragColor=vec4(hue,a*smoothstep(.04,.12,r));
        #include <colorspace_fragment>
      }`,
  })))
  cone.renderOrder = 4
  // Where a guest is about to slide, filling up until he does.
  const lanes = Array.from({ length: 5 }, () => {
    const lane = quiet(mesh(root, new T.PlaneGeometry(1.05, 1).rotateX(-PI / 2).translate(0, 0, 0.5), new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { k: { value: 0 } },
      vertexShader: 'varying vec2 at;void main(){at=vec2(position.x/.525,position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 at;uniform float k;
        void main(){
          float edge=smoothstep(.8,.92,abs(at.x)),tip=1.-smoothstep(.82,1.,at.y);
          float arrow=step(.62,fract(at.y*5.-abs(at.x)*.55-k*2.));
          gl_FragColor=vec4(mix(vec3(.95,.13,.05),vec3(1.,.5,.12),k),(.16+.42*step(at.y,k)+.5*edge+.2*arrow)*tip*smoothstep(0.,.12,at.y));
          #include <colorspace_fragment>
        }`,
    })))
    lane.renderOrder = 4
    lane.visible = false
    return lane
  })
  const drawWave = waves(root)
  // For everybody who has been in there before
  const again = quiet(glowField(scene, land, { ...point(pitch.field.x, pitch.field.z), r: pitch.field.r }, arena.level + 0.03))
  attach(root)
  attach(again)
  const roller = new T.Quaternion(), axis = vec()
  let was = { u: 0, v: 0 }
  return ({ fans, run: any }, player, t, dt) => {
    const at = here(player.p.x, player.p.z), { run } = fans
    const close = !!at && Math.hypot(at.u, at.v) < 135
    root.visible = close
    again.visible = close && fans.resumes && !any
    again.material.opacity = 0.72 + 0.28 * sin(t * 2.1)
    stadium.dim(run?.stadium ? fans.power : 1)
    if (!close) return
    const { match } = fans
    ball.visible = shade.visible = !!match && !fans.capo
    ring.visible = !!match && run.phase === 'match' && !match.ball.held
    if (ball.visible) {
      const { u, v, y } = match.ball
      const x = u - was.u, z = v - was.v, d = Math.hypot(x, z)
      if (d > 1e-4 && d < 3) ball.quaternion.premultiply(roller.setFromAxisAngle(axis.set(z / d, 0, -x / d), d / radius))
      was = { u, v }
      ball.position.set(u, y + 0.02, v)
      shade.position.set(u, 0.032, v)
      shade.material.opacity = 1 / (1 + y)
      ring.position.set(u, 0.036, v)
      ring.scale.setScalar(1 + 0.14 * sin(t * 5))
      ring.material.color.setHex(match.ball.owner ? 0xff4a2e : 0xffd27c)
    }
    lanes.forEach((lane, i) => {
      const g = match && run.phase === 'match' && !match.still && match.guests[i]
      if (!(lane.visible = !!g && (g.state === 'crouch' || g.state === 'slide'))) return
      if (g.state === 'crouch') {
        lane.position.set(g.u, 0.04, g.v)
        lane.rotation.y = Math.atan2(g.to.u, g.to.v)
      }
      lane.scale.z = tackle.speed * tackle.time + 0.4
      lane.material.uniforms.k.value = g.state === 'slide' ? 1 : clamp(1 - g.left / g.long, 0, 1)
    })
    const open = fans.gate, low = tall * open
    panel.visible = lip.visible = open < 0.99
    panel.position.y = low
    panel.scale.y = max(0.001, tall - low)
    for (const map of sides) map.repeat.y = (tall - low) / tall
    lip.position.y = low + 0.05
    const fleeing = run?.phase === 'flight'
    chain.visible = grip.visible = open < 0.99
    const pull = 0.12 * sin(open * 70)
    chain.position.y = 2.5 + pull
    grip.position.y = 1.66 + pull
    spot.visible = fleeing
    spot.material.opacity = 0.7 + 0.3 * sin(t * 6)
    // The wall shows the score, then a recording nobody should have.
    const show = fans.wall
    const rolling = show?.film != null
    if (rolling) film.render(show.film, dt)
    else board.show(show || { score: 0, away: 1, clock: 0, off: false })
    wall.visible = true
    wall.material.map = rolling ? film.texture : board.map
    wall.material.color.setScalar(rolling ? 1.15 : 0.9)
    spill.intensity = rolling ? 34 * (0.75 + 0.25 * film.light) : 0
    const c = fans.cone
    cone.visible = !!c
    if (c) {
      const { uniforms } = cone.material
      cone.position.set(c.x, 0.06, c.z)
      cone.scale.setScalar(breath.reach)
      cone.rotation.y = c.yaw - arena.angle
      uniforms.k.value = c.k
      uniforms.hot.value = c.hot ? 1 : 0
      uniforms.time.value = t
    }
    drawWave(run?.stadium && fans.wave, 0.07, arena.angle)
  }
}
