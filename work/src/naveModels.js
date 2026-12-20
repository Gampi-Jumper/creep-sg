import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { asTexture, canvas, group, matte, mesh, vec } from './utils.js'
import { candles, church, churchFloor, coffin, easel, flameHeight, holes, inCity, place, plate, portal, taperHeight, tapers } from './cathedralPlan.js'
import { scare } from './massQuest.js'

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
  const f = new T.Sprite(new T.SpriteMaterial({ map, color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  f.scale.set(0.05 * size, 0.11 * size, 1)
  const h = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  h.scale.setScalar(0.9 * size)
  root.add(f, h)
  return { f, h }
}

// A coffin seen from above: narrow at the feet, widest at the shoulders.
function coffinShape(inset = 0) {
  const l = coffin.length / 2 - inset, w = coffin.width / 2 - inset, shoulder = l - 0.55
  const s = new T.Shape()
  s.moveTo(-l, -w * 0.66)
  s.lineTo(shoulder, -w)
  s.lineTo(l, -w * 0.78)
  s.lineTo(l, w * 0.78)
  s.lineTo(shoulder, w)
  s.lineTo(-l, w * 0.66)
  s.closePath()
  return s
}
function slab(shape, depth, bevel = 0) {
  const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 4 })
  g.rotateX(-Math.PI / 2)
  return g
}
// The engraved brass plate. Nobody can read it before the end.
function plateTexture() {
  const c = canvas(512, 224)
  const g = c.createLinearGradient(0, 0, 512, 224)
  g.addColorStop(0, '#6e5422')
  g.addColorStop(0.45, '#b8964c')
  g.addColorStop(0.6, '#8c6c2c')
  g.addColorStop(1, '#5a4218')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 224)
  c.strokeStyle = '#3a2a0e'
  c.lineWidth = 6
  c.strokeRect(14, 14, 484, 196)
  c.textAlign = 'center'
  for (const [dx, color] of [[2, '#e8d08a'], [0, '#2a1c06']]) {
    c.fillStyle = color
    c.font = 'bold 92px Georgia, serif'
    c.fillText('SG/01', 256 + dx, 118 + dx)
    c.font = 'italic 38px Georgia, serif'
    c.fillText('† 19. 12. 2026', 256 + dx, 178 + dx)
  }
  for (let i = 0; i < 70; i++) {
    c.strokeStyle = `rgba(40,28,8,${0.1 + Math.random() * 0.2})`
    c.lineWidth = 1
    c.beginPath()
    const x = Math.random() * 512, y = Math.random() * 224
    c.moveTo(x, y)
    c.lineTo(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 12)
    c.stroke()
  }
  return asTexture(c)
}
// The photograph of the dead: an old studio portrait, the face washed out.
function photoTexture() {
  const c = canvas(256, 320)
  const g = c.createRadialGradient(128, 130, 10, 128, 160, 200)
  g.addColorStop(0, '#9a8a6c')
  g.addColorStop(0.6, '#5c4e3a')
  g.addColorStop(1, '#1c1610')
  c.fillStyle = g
  c.fillRect(0, 0, 256, 320)
  c.fillStyle = '#1e1913'
  c.beginPath()
  c.moveTo(30, 320)
  c.quadraticCurveTo(40, 220, 128, 212)
  c.quadraticCurveTo(216, 220, 226, 320)
  c.fill()
  const face = c.createRadialGradient(128, 140, 6, 128, 140, 60)
  face.addColorStop(0, '#d8ccb4')
  face.addColorStop(0.7, '#a8987a')
  face.addColorStop(1, '#a8987a00')
  c.fillStyle = face
  c.beginPath()
  c.ellipse(128, 142, 44, 58, 0, 0, Math.PI * 2)
  c.fill()
  // Where the eyes should be, somebody has rubbed until the paper is grey.
  c.fillStyle = '#6a604e'
  c.globalAlpha = 0.5
  c.fillRect(92, 124, 72, 18)
  c.globalAlpha = 1
  for (let i = 0; i < 400; i++) {
    c.fillStyle = `rgba(${Math.random() < 0.5 ? '20,16,10' : '220,210,180'},${Math.random() * 0.14})`
    c.fillRect(Math.random() * 256, Math.random() * 320, 1 + Math.random() * 2, 1 + Math.random() * 6)
  }
  // A black mourning ribbon across the corner.
  c.fillStyle = '#060504'
  c.beginPath()
  c.moveTo(0, 46)
  c.lineTo(46, 0)
  c.lineTo(78, 0)
  c.lineTo(0, 78)
  c.fill()
  return asTexture(c)
}
// Smudges and dust on the glass of the frame.
function grimeTexture() {
  const c = canvas(256, 320)
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 256, y = Math.random() * 320, r = 4 + Math.random() * 30
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, `rgba(190,180,160,${0.03 + Math.random() * 0.07})`)
    g.addColorStop(1, 'rgba(190,180,160,0)')
    c.fillStyle = g
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  // A hand on the glass, from the other side.
  c.fillStyle = 'rgba(200,190,170,0.12)'
  c.beginPath()
  c.ellipse(170, 210, 26, 32, 0.2, 0, Math.PI * 2)
  for (let f = 0; f < 4; f++) c.ellipse(146 + f * 15, 160 - Math.abs(f - 1.5) * 8, 6, 22, 0.15, 0, Math.PI * 2)
  c.fill()
  return asTexture(c)
}
function glintTexture() {
  const c = canvas(64)
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, '#fff8e0')
  g.addColorStop(0.2, '#ffd88a60')
  g.addColorStop(1, '#ffc06000')
  c.fillStyle = g
  c.fillRect(0, 0, 64, 64)
  c.fillStyle = '#fff8e0'
  c.fillRect(30, 4, 4, 56)
  c.fillRect(4, 30, 56, 4)
  return asTexture(c)
}
// Lacquered mahogany: dark grain with a few lighter streaks, worn at the edges.
function woodTexture() {
  const c = canvas(512)
  c.fillStyle = '#3a1e10'
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * 512, a = 0.04 + Math.random() * 0.1
    c.strokeStyle = Math.random() < 0.5 ? `rgba(110,58,28,${a})` : `rgba(14,6,3,${a * 1.4})`
    c.lineWidth = 1 + Math.random() * 3
    c.beginPath()
    c.moveTo(0, y)
    for (let x = 0; x <= 512; x += 32) c.lineTo(x, y + 6 * Math.sin(x / 70 + i) + 3 * Math.sin(x / 23 + i * 2))
    c.stroke()
  }
  for (let i = 0; i < 30; i++) {
    c.fillStyle = `rgba(150,120,90,${Math.random() * 0.06})`
    c.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 40, 1 + Math.random() * 2)
  }
  const map = asTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(1.6, 1.6)
  return map
}
function nailModel(parent, iron) {
  const n = group(parent)
  mesh(n, new T.CylinderGeometry(0.014, 0.012, 0.006, 12), iron, 0, 0.003, 0)
  mesh(n, new T.CylinderGeometry(0.0035, 0.002, 0.09, 6), iron, 0, -0.045, 0)
  return n
}
const ease = (k) => k * k * (3 - 2 * k)
const lying = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(vec(0, 0, 1), vec(1, 0, 0), vec(0, 1, 0)))

// What moves and burns inside the cathedral: flames, the coffin, the glass of the
// photograph, and the one inside. corpse(parent, kind) builds a body to pose by hand.
export function naveModels(nave, glowField, corpse) {
  const { scene, uniforms } = nave
  const root = group(scene)
  const map = flameTexture(), halo = haloTexture()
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
  mesh(lamp, new T.CylinderGeometry(0.11, 0.08, 0.24, 16), new T.MeshBasicMaterial({ color: 0x8e1a12, transparent: true, opacity: 0.85 }), 0, 0.12, 0)
  const eternal = flame(root, map, halo, 0.8)
  eternal.f.position.set(place.source.x, 1.27, place.source.z)
  eternal.h.position.set(place.source.x, 1.25, place.source.z)
  eternal.h.material.color.setHex(0xff5a3a)
  // Cold light below the crypt door, like the one inside the capsule.
  const cold = mesh(root, new T.PlaneGeometry(1.4, 0.5), glow(0x58d8ff, halo, 0.6), 46.8, 0.03, place.crypt.z)
  cold.rotation.x = -Math.PI / 2
  const field = glowField(root, null, place.field, 0.012)

  // The bier under black velvet with a golden hem.
  const velvet = new T.MeshLambertMaterial({ color: 0x0b0909 })
  const hem = new T.MeshPhongMaterial({ color: 0x7a5a24, shininess: 40, specular: 0x4a3a1a })
  const bier = group(root, coffin.x, 0, coffin.z)
  mesh(bier, new T.BoxGeometry(coffin.length + 0.34, coffin.bier - 0.04, coffin.width + 0.36), velvet, 0, (coffin.bier - 0.04) / 2, 0)
  for (const s of [-1, 1]) {
    mesh(bier, new T.BoxGeometry(coffin.length + 0.36, 0.035, 0.012), hem, 0, coffin.bier - 0.08, s * (coffin.width / 2 + 0.185))
    mesh(bier, new T.BoxGeometry(0.012, 0.035, coffin.width + 0.38), hem, s * (coffin.length / 2 + 0.175), coffin.bier - 0.08, 0)
  }
  // The coffin: dark lacquered wood, brass handles, a cross on the lid.
  const wood = new T.MeshPhongMaterial({ map: woodTexture(), color: 0xd8c0b0, shininess: 90, specular: 0x5a4a3c })
  const brass = new T.MeshPhongMaterial({ color: 0x8a6a2e, shininess: 90, specular: 0x8a7a50, emissive: 0x120c04 })
  const box = group(root, coffin.x, coffin.bier - 0.02, coffin.z)
  mesh(box, slab(coffinShape(), coffin.top - coffin.bier - 0.06, 0.012), wood)
  for (const s of [-1, 1])
    for (const dx of [-0.6, 0.05, 0.62]) {
      const w = (coffin.width / 2) * (dx > 0.4 ? 0.93 : dx > 0 ? 0.97 : 0.83)
      const bar = mesh(box, new T.CylinderGeometry(0.012, 0.012, 0.22, 10), brass, dx, 0.27, s * (w + 0.045))
      bar.rotation.z = Math.PI / 2
      for (const e of [-0.09, 0.09]) mesh(box, new T.BoxGeometry(0.02, 0.05, 0.05), brass, dx + e, 0.27, s * (w + 0.02))
    }
  // The lid sits on a group of its own, so it can lift and fly.
  const lid = group(root, coffin.x, coffin.top - 0.07, coffin.z)
  const panel = mesh(lid, slab(coffinShape(), 0.05, 0.016), wood)
  panel.position.y = 0.004
  mesh(lid, slab(coffinShape(0.09), 0.018, 0.006), wood, 0, 0.056, 0)
  mesh(lid, new T.BoxGeometry(0.5, 0.012, 0.04), brass, -0.1, 0.082, 0)
  mesh(lid, new T.BoxGeometry(0.04, 0.012, 0.22), brass, 0.02, 0.082, 0)
  const name = mesh(lid, new T.PlaneGeometry(0.2, 0.088), new T.MeshPhongMaterial({ map: plateTexture(), shininess: 60, specular: 0x9a8a60 }), plate.x - coffin.x, 0.084, 0)
  name.rotation.set(-Math.PI / 2, 0, -Math.PI / 2)
  // The black ribbon over the plate falls off after the last nail.
  const ribbon = group(lid, plate.x - coffin.x, 0.088, 0)
  mesh(ribbon, new T.BoxGeometry(0.12, 0.004, coffin.width + 0.08), velvet, 0, 0, 0)
  for (const s of [-1, 1]) mesh(ribbon, new T.BoxGeometry(0.12, 0.2, 0.004), velvet, 0, -0.1, s * (coffin.width / 2 + 0.04))
  const iron = new T.MeshPhongMaterial({ color: 0x5c5650, shininess: 70, specular: 0x8a8478 })
  const pins = holes.map((h) => nailModel(lid, iron))
  // Cold light through the gap when the lid lifts, and fingers in it.
  // A glowing slab sits inside the closed lid and shows only in the gap.
  const leak = glow(0x7fe6ff, null, 0)
  leak.side = T.DoubleSide
  mesh(root, slab(coffinShape(0.004), 0.034), leak, coffin.x, coffin.top - 0.072, coffin.z)
  const skin = new T.MeshLambertMaterial({ color: 0xb4aa9c, emissive: 0x141210 })
  const fingers = group(root, coffin.x + 0.55, coffin.top - 0.08, 0)
  for (let i = 0; i < 4; i++) {
    const f = mesh(fingers, new T.CapsuleGeometry(0.011, 0.07 - Math.abs(i - 1.5) * 0.01, 3, 8), skin, i * 0.026, 0, 0)
    f.rotation.x = Math.PI / 2
    mesh(f, new T.BoxGeometry(0.012, 0.003, 0.012), new T.MeshLambertMaterial({ color: 0x3a2e2a }), 0, 0.022, 0.006)
  }
  fingers.visible = false
  // A standing wreath at the foot, towards the mourners.
  const wreath = group(root, coffin.x - coffin.length / 2 - 0.5, 0, 0)
  const leaves = new T.MeshLambertMaterial({ color: 0x1c2a1a })
  mesh(wreath, new T.CylinderGeometry(0.012, 0.012, 0.9, 6), iron, 0, 0.45, 0)
  const ring = group(wreath, 0, 0.98, 0)
  ring.rotation.y = Math.PI / 2
  mesh(ring, new T.TorusGeometry(0.28, 0.075, 8, 28), leaves)
  const rose = new T.MeshLambertMaterial({ color: 0x3a0a0c })
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2
    mesh(ring, new T.SphereGeometry(0.03 + 0.01 * Math.sin(i * 7), 8, 6), i % 5 ? rose : new T.MeshLambertMaterial({ color: 0x2c2418 }), Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0.05)
  }
  for (const s of [-1, 1]) {
    const band = mesh(ring, new T.BoxGeometry(0.07, 0.5, 0.004), velvet, s * 0.08, -0.38, 0.06)
    band.rotation.z = s * 0.15
  }
  // Four tall candlesticks at the corners.
  const stem = new T.LatheGeometry([[0.13, 0], [0.11, 0.04], [0.04, 0.12], [0.03, 0.5], [0.05, 0.56], [0.025, 0.62], [0.025, 1.3], [0.09, 1.34], [0.1, 1.37], [0.03, 1.38]].map(([x, y]) => new T.Vector2(x, y)), 14)
  const wax = new T.MeshLambertMaterial({ color: 0xe6dcc4, emissive: 0x2a2418 })
  const tall = tapers.map(({ x, z }) => {
    mesh(root, stem, brass, x, 0, z)
    mesh(root, new T.CylinderGeometry(0.032, 0.034, taperHeight - 1.38 - 0.03, 12), wax, x, (1.38 + taperHeight - 0.03) / 2, z)
    const l = flame(root, map, halo, 1.15)
    l.f.position.set(x, taperHeight + 0.04, z)
    l.h.position.set(x, taperHeight + 0.04, z)
    return l
  })
  // The photograph on its easel. From the second omen on, its glass mirrors.
  const stand = group(root, easel.x, 0, easel.z)
  const oak = new T.MeshLambertMaterial({ color: 0x2e1e12 })
  for (const [dz, dx, tilt] of [[-0.22, 0.02, 0.12], [0.22, 0.02, -0.12], [0, 0.3, 0]]) {
    const leg = mesh(stand, new T.BoxGeometry(0.035, 1.9, 0.035), oak, dx, 0.92, dz)
    leg.rotation.set(tilt, 0, dx > 0.1 ? 0.3 : -0.04)
  }
  mesh(stand, new T.BoxGeometry(0.06, 0.03, 0.62), oak, -0.05, easel.low - 0.06, 0)
  const frame = group(root, easel.glass + 0.03, (easel.low + easel.high) / 2, easel.z)
  frame.rotation.z = -0.06
  const w = easel.half * 2 + 0.12, h = easel.high - easel.low + 0.12
  mesh(frame, new T.BoxGeometry(0.04, h, w), new T.MeshPhongMaterial({ color: 0x0a0807, shininess: 60 }), 0.02, 0, 0)
  mesh(frame, new T.BoxGeometry(0.046, h - 0.08, w - 0.08), hem, 0.017, 0, 0)
  const photo = mesh(frame, new T.PlaneGeometry(easel.half * 2, easel.high - easel.low), new T.MeshLambertMaterial({ map: photoTexture() }), -0.008, 0, 0)
  photo.rotation.y = -Math.PI / 2
  const glass = new Reflector(new T.PlaneGeometry(easel.half * 2, easel.high - easel.low), { textureWidth: 512, textureHeight: 640, color: 0x8a8682, clipBias: 0.004 })
  glass.rotation.y = -Math.PI / 2
  glass.position.x = -0.01
  frame.add(glass)
  const dust = mesh(frame, new T.PlaneGeometry(easel.half * 2, easel.high - easel.low), new T.MeshBasicMaterial({ map: grimeTexture(), transparent: true, depthWrite: false }), -0.012, 0, 0)
  dust.rotation.y = -Math.PI / 2
  // In the glass somebody stands behind the player. Only there.
  const ghost = corpse(root, 5)
  ghost.root.visible = false
  // Pale as if lit from the glass itself, so it shows even in a dark church.
  ghost.root.traverse((m) => m.material?.emissive?.add(new T.Color(0x1c2328)))
  ghost.skull.rotation.set(0.25, 0, 0.32)
  const mirrored = glass.onBeforeRender
  glass.onBeforeRender = (...args) => {
    ghost.root.visible = ghost.root.userData.on
    mirrored.apply(glass, args)
    ghost.root.visible = false
  }
  // The dead in the coffin, posed for the scare.
  const body = corpse(root, 3)
  body.root.visible = false
  const flash = new T.PointLight(0x9fe8ff, 0, 5, 1.6)
  root.add(flash)
  // Nails on the floor, with a glint so they can be found in the dark.
  const glint = glintTexture()
  const strewn = Array.from({ length: holes.length }, () => {
    const n = nailModel(root, iron)
    n.rotation.z = Math.PI / 2
    const g = new T.Sprite(new T.SpriteMaterial({ map: glint, color: 0xffe2a0, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
    root.add(g)
    return { n, g }
  })
  const overlay = document.getElementById('scare')
  // Figures need real light, the hall is painted with its own.
  const sky = new T.HemisphereLight(0x8fa6bd, 0x2a1d14, 0.25)
  const near = [0, 1, 2].map(() => new T.PointLight(0xffb066, 0, 14, 1.4))
  const warmth = new T.PointLight(0xffb066, 0, 9, 1.5)
  warmth.position.set(coffin.x, taperHeight + 0.3, coffin.z)
  const torch = new T.SpotLight(0xffe6b9, 0, 26, 0.49, 0.68, 1.6)
  root.add(sky, ...near, warmth, torch, torch.target)
  const eye = vec(), q4 = new T.Quaternion(), up = new T.Quaternion(), basis = new T.Matrix4()
  let fade = 0, last = 0, ribbonFall = 0, lidFly = 0
  return (q, player, t) => {
    const { mass } = q, run = mass.run
    const dt = Math.min(0.1, Math.max(0, t - last))
    last = t
    const lit = mass.lit
    const a = player.church
    if (!a) return
    const scene = mass.scene, reveal = run?.phase === 'reveal'
    const count = lit.filter(Boolean).length
    uniforms.warm.value = (0.12 + 0.88 * (count / candles.length) ** 1.3) * (reveal ? 0.45 : 1)
    // The light goes out at once and comes back slowly.
    const out = run?.dark > 0 ? 1 : 0
    uniforms.gloom.value += (out - uniforms.gloom.value) * Math.min(1, dt * (out ? 12 : 0.8))
    const flick = (i) => 0.82 + 0.1 * Math.sin(t * 13 + i * 2.1) + 0.08 * Math.sin(t * 29 + i * 5.3)
    lights.forEach((l, i) => {
      const on = lit[i], k = flick(i)
      l.f.visible = l.h.visible = on
      l.f.scale.set(0.05, 0.11 * k, 1)
      l.h.material.opacity = 0.75 * k
      if (l.was && !on) l.smoke = 1
      l.was = on
      l.smoke = Math.max(0, l.smoke - 0.004)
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
    field.visible = !q.medals.mass && !run
    field.material.opacity = 0.72 + 0.28 * Math.sin(t * 2.1)
    // The candlesticks at the coffin burn with the rest, and gutter while the lid pushes.
    const pushing = run?.lid === 'push', warn = run?.lid === 'warn'
    const tremble = pushing ? 0.55 : warn ? 0.8 : 1
    const burn = lit[0] && !reveal
    tall.forEach((l, i) => {
      const k = flick(12 + i) * (tremble + (1 - tremble) * Math.abs(Math.sin(t * 17 + i)))
      l.f.visible = l.h.visible = burn
      l.f.scale.set(0.058, 0.13 * k, 1)
      l.h.material.opacity = 0.8 * k
    })
    const glowAt = burn ? 2.1 * flick(13) * tremble : reveal ? 0.25 : 0
    uniforms.lamp.value[9].set(coffin.x, taperHeight + 0.05, coffin.z, glowAt)
    uniforms.hue.value[9].setRGB(1, 0.62, 0.32)
    warmth.intensity = 6 * glowAt
    // The lid: a rattle when it creaks, a hand's breadth when it pushes, a flight at the scare.
    const holesNow = run?.holes || holes.map(() => (q.medals.mass ? null : 0))
    const lift = pushing ? 0.03 + 0.012 * Math.sin(t * 38) + 0.008 * Math.sin(t * 61) : warn ? 0.003 * Math.abs(Math.sin(t * 45)) : 0
    const after = scene ? scene.t - scare.burst : -1
    const opened = q.medals.mass && !run
    if (after > 0 || opened) lidFly = opened ? 1 : Math.min(1, lidFly + dt / 0.55)
    else lidFly = 0
    const side = scene?.side || 1
    if (lidFly > 0) {
      const k = ease(lidFly)
      lid.position.set(coffin.x + 0.1 * k, coffin.top - 0.07 + 0.9 * Math.sin(Math.PI * Math.min(1, lidFly * 1.4)) * (1 - k) + (0.42 - coffin.top) * k, -side * (coffin.width / 2 + 0.38) * k)
      lid.rotation.set(-side * 1.38 * k, 0, 0.08 * k)
    } else {
      lid.position.set(coffin.x, coffin.top - 0.07 + lift, coffin.z)
      lid.rotation.set(pushing ? 0.02 * Math.sin(t * 23) : 0, 0, pushing ? 0.015 * Math.sin(t * 19) : 0)
    }
    leak.opacity = Math.min(1, lift * 30) * (0.7 + 0.3 * Math.sin(t * 9))
    const you = Math.sign(a.z - coffin.z) || 1
    fingers.visible = pushing && lift > 0.02
    fingers.position.set(coffin.x + 0.45, coffin.top - 0.085 + lift * 0.4, you * (coffin.width / 2 - 0.01))
    fingers.rotation.y = you > 0 ? 0 : Math.PI
    fingers.position.z += you * Math.min(0.045, lift * 1.5)
    pins.forEach((n, i) => {
      const d = holesNow[i]
      n.visible = d != null && !opened && after <= 0
      if (d == null) return
      const h = holes[i]
      n.position.set(h.x - coffin.x, 0.088 + (1 - d) * 0.06, h.z)
      n.rotation.z = (1 - d) * 0.12 * Math.sin(i * 3.1)
    })
    // After the last nail the ribbon slides off the plate.
    const still = run && (run.phase === 'still' || reveal || run.phase === 'boss' || run.over)
    ribbonFall = still || q.medals.mass ? Math.min(1, ribbonFall + dt / 0.8) : 0
    ribbon.position.set(plate.x - coffin.x, 0.088 - 0.6 * ribbonFall ** 2, ribbonFall * 0.5)
    ribbon.rotation.x = ribbonFall * 1.4
    ribbon.visible = ribbonFall < 1
    // Loose nails: they fly from the hole, then lie and glint.
    const loose = run ? mass.loose : []
    strewn.forEach(({ n, g }, i) => {
      const l = loose[i]
      n.visible = g.visible = !!l
      if (!l) return
      const k = Math.min(1, l.age / 0.5)
      n.position.set(l.from.x + (l.x - l.from.x) * k, coffin.top + 0.1 + 0.6 * Math.sin(Math.PI * k) - (coffin.top + 0.08) * k + 0.01, l.from.z + (l.z - l.from.z) * k)
      n.rotation.set(0, i * 1.7, Math.PI / 2 + (1 - k) * l.age * 20)
      g.position.set(n.position.x, n.position.y + 0.03, n.position.z)
      const pulse = 0.5 + 0.5 * Math.sin(t * 3 + i * 2)
      g.scale.setScalar(0.12 + 0.1 * pulse)
      g.material.opacity = 0.35 + 0.5 * pulse
    })
    // The glass and the one in it.
    const yaw = player.yaw + church.angle
    const s = Math.sin(yaw), c = Math.cos(yaw)
    eye.set(a.x, player.eyeY + 1.662 - churchFloor, a.z)
    const mirror = mass.mirror && a.x < easel.glass && Math.hypot(a.x - easel.glass, a.z) < 14
    glass.visible = mirror
    photo.visible = !mirror
    ghost.root.userData.on = mirror && run?.phase === 'mass'
    if (ghost.root.userData.on) {
      const back = Math.max(0.55, 2.3 - 0.35 * mass.glances)
      ghost.root.position.set(eye.x - s * back, 0, eye.z + c * back)
      ghost.root.rotation.set(0, Math.PI - yaw, 0)
      for (const arm of ghost.arms) arm.shoulder.rotation.set(-0.25 - 0.1 * mass.glances, 0, arm.s * 0.08)
    }
    // The scare: the dead sits up into the camera.
    body.root.visible = after > -1.2 && after < scare.hold + 0.05
    flash.intensity = 0
    if (body.root.visible) {
      if (after <= 0) {
        body.root.quaternion.copy(lying)
        body.root.position.set(coffin.x - 0.92, coffin.bier + 0.12, 0)
      } else {
        const k = Math.min(1, after / 0.16), k2 = Math.sqrt(k)
        const cam = scene.p, dx = plate.x - cam.x, dz = plate.z - cam.z, l = Math.hypot(dx, dz) || 1
        const fx = dx / l, fz = dz / l
        // Upright, leaning towards the camera, the face towards it.
        const Y = vec(-fx * 0.08, 1, -fz * 0.08).normalize(), Z = vec(-fx, 0, -fz).normalize(), X = vec().crossVectors(Y, Z).normalize()
        Z.crossVectors(X, Y)
        up.setFromRotationMatrix(basis.makeBasis(X, Y, Z))
        q4.copy(lying).slerp(up, k2)
        body.root.quaternion.copy(q4)
        // The eyes end up a hand's breadth below the camera and close in front of it.
        // It keeps coming a little closer while the camera shakes.
        const close = 0.34 - 0.08 * Math.min(1, after / scare.hold)
        const head = vec(cam.x + fx * close, cam.y + 0.01, cam.z + fz * close)
        const foot = head.clone().addScaledVector(Y, -1.64 * body.scale).addScaledVector(Z, -0.1)
        const from = vec(coffin.x - 0.92, coffin.bier + 0.12, 0)
        body.root.position.lerpVectors(from, foot, k2)
        for (const arm of body.arms) {
          arm.shoulder.rotation.set(-1.55 - 0.25 * k, 0, arm.s * (0.35 - 0.15 * Math.sin(t * 31)))
          arm.elbow.rotation.set(-0.35, 0, 0)
        }
        body.skull.rotation.set(-0.18 + 0.05 * Math.sin(t * 47), 0.08 * Math.sin(t * 29), 0.28)
        flash.position.set(cam.x + fx * 0.15, cam.y - 0.5, cam.z + fz * 0.15)
        flash.intensity = 40 * Math.exp(-after * 3)
      }
    }
    // White at the burst, black after the hold, then back into the church.
    let white = 0, black = 0
    if (scene && after > 0) {
      white = Math.max(0, 0.9 - after * 4)
      black = after > scare.hold ? Math.min(1, (after - scare.hold) / 0.12) : 0
      fade = 1
    } else if (!scene) fade = Math.max(0, fade - dt / 0.6)
    if (overlay) {
      const v = scene ? Math.max(white, black) : fade
      overlay.style.opacity = String(v)
      overlay.style.background = scene && white > black ? '#e8f6ff' : '#000'
    }
    // The three closest flames light the figures.
    const order = lights.map((l, i) => i).filter((i) => lit[i]).sort((i, j) => Math.hypot(candles[i].x - a.x, candles[i].z - a.z) - Math.hypot(candles[j].x - a.x, candles[j].z - a.z))
    near.forEach((l, n) => {
      const i = order[n]
      l.intensity = i == null ? 0 : 9 * flick(i)
      if (i != null) l.position.set(candles[i].x, flameHeight + 0.1, candles[i].z)
    })
    sky.intensity = (0.18 + 0.4 * uniforms.warm.value) * (1 - 0.8 * uniforms.gloom.value)
    torch.intensity = player.lamp && !scene ? 46 : 0
    if (player.lamp) {
      const k2 = Math.cos(player.pitch)
      torch.position.set(eye.x, eye.y, eye.z)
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
  const stone = matte(0x9c9282), oak = matte(0x4a3020)
  for (const s of [-1, 1]) {
    mesh(root, new T.BoxGeometry(0.7, 5.6, 0.9), stone, s * 2.15, 2.8, 0)
    // Both leaves stand ajar.
    const leaf = group(root, s * 1.8, 0, -0.3)
    leaf.rotation.y = s * 0.55
    mesh(leaf, new T.BoxGeometry(1.75, 4.6, 0.12), oak, -s * 0.88, 2.3, 0)
  }
  mesh(root, new T.BoxGeometry(5, 0.8, 0.9), stone, 0, 5.4, 0)
  for (let i = 0; i < 3; i++) mesh(root, new T.BoxGeometry(5.2 - i * 0.3, 0.16, 0.6), stone, 0, 0.08 + i * 0.16 - 0.48, -1.5 + i * 0.5)
  const warm = mesh(root, new T.PlaneGeometry(3.6, 4.6), new T.MeshBasicMaterial({ color: 0x3a1c08, transparent: true, opacity: 0.9, depthWrite: false, side: T.DoubleSide }), 0, 2.3, 0.1)
  const light = new T.PointLight(0xffa860, 0, 9, 1.6)
  light.position.set(0, 2.2, -1.2)
  root.add(light)
  const step = inCity({ x: 0, z: -22.4 })
  const invite = glowField(scene, land, { ...step, r: 1.5 })
  const beacon = { position: new T.Vector3(step.x, land.ground(step.x, step.z) + 0.5, step.z), level: 20, axis: new T.Vector3(), tint: 0x63e6f2, scale: 0.01 }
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
