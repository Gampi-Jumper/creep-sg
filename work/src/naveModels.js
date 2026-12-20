import * as T from 'three'
import { asTexture, canvas, group, matte, mesh, vec } from './utils.js'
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
  const f = new T.Sprite(new T.SpriteMaterial({ map, color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  f.scale.set(0.05 * size, 0.11 * size, 1)
  const h = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  h.scale.setScalar(0.9 * size)
  root.add(f, h)
  return { f, h }
}

// What moves and burns inside the cathedral: flames, the taper, and the lights for the figures.
export function naveModels(nave, glowField) {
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
  // The taper the player carries, low on the left.
  const taper = group(root)
  mesh(taper, new T.CylinderGeometry(0.009, 0.011, 0.3, 8), matte(0xe8dfc8), 0, -0.15, 0)
  mesh(taper, new T.CylinderGeometry(0.035, 0.03, 0.02, 12), matte(0x8a6a34), 0, -0.2, 0)
  const own = flame(taper, map, halo, 0.85)
  own.f.position.y = 0.035
  own.h.position.y = 0.035
  // Figures need real light, the hall is painted with its own.
  const sky = new T.HemisphereLight(0x8fa6bd, 0x2a1d14, 0.25)
  const near = [0, 1, 2].map(() => new T.PointLight(0xffb066, 0, 14, 1.4))
  const held = new T.PointLight(0xffb066, 0, 7, 1.5)
  const torch = new T.SpotLight(0xffe6b9, 0, 26, 0.49, 0.68, 1.6)
  root.add(sky, ...near, held, torch, torch.target)
  const look = vec(), eye = vec(), out = vec()
  return (q, player, t, camera) => {
    const { mass, run } = { mass: q.mass, run: q.mass.run }
    const lit = mass.lit
    const a = player.church
    if (!a) return
    const count = lit.filter(Boolean).length
    uniforms.warm.value = 0.12 + 0.88 * (count / candles.length) ** 1.3
    const flick = (i) => 0.82 + 0.1 * Math.sin(t * 13 + i * 2.1) + 0.08 * Math.sin(t * 29 + i * 5.3)
    const draught = run?.draught === 'blow' ? 1 : run?.draught === 'warn' ? 0.4 : 0
    lights.forEach((l, i) => {
      const on = lit[i], k = flick(i) * (1 - 0.35 * draught * Math.abs(Math.sin(t * 7 + i)))
      l.f.visible = l.h.visible = on
      l.f.scale.set(0.05, 0.11 * k, 1)
      l.f.material.rotation = draught * 0.4 * Math.sin(t * 5 + i)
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
    const shut = !q.medals.mass || !mass.open
    cold.material.opacity = 0.35 + 0.25 * Math.sin(t * 0.7)
    uniforms.lamp.value[8].set(46.6, 0.2, place.crypt.z, shut ? 0.35 : 0.35)
    uniforms.hue.value[8].setRGB(0.25, 0.7, 1)
    field.visible = !q.medals.mass && !run
    field.material.opacity = 0.72 + 0.28 * Math.sin(t * 2.1)
    // The taper in the local frame of the hall, in front of the eye.
    const yaw = player.yaw + church.angle
    const s = Math.sin(yaw), c = Math.cos(yaw)
    eye.set(a.x, player.eyeY + 1.662 - churchFloor, a.z)
    const burning = mass.flame
    taper.visible = burning
    const shield = player.guarding ? 1 : 0
    out.set(eye.x + s * (0.55 - shield * 0.15) - c * (0.24 - shield * 0.12), eye.y - 0.2 + shield * 0.05, eye.z - c * (0.55 - shield * 0.15) - s * (0.24 - shield * 0.12))
    taper.position.copy(out)
    const k = flick(11) * (run?.unsteady ? 0.55 : 1)
    own.f.scale.set(0.045, 0.1 * k, 1)
    own.h.material.opacity = 0.6 * k
    uniforms.lamp.value[9].set(out.x, out.y + 0.05, out.z, burning ? 1.25 * k : 0)
    uniforms.hue.value[9].setRGB(1, 0.64, 0.34)
    held.position.set(out.x, out.y + 0.1, out.z)
    held.intensity = burning ? 3 * k : 0
    // The three closest flames light the figures.
    const order = lights.map((l, i) => i).filter((i) => lit[i]).sort((i, j) => Math.hypot(candles[i].x - a.x, candles[i].z - a.z) - Math.hypot(candles[j].x - a.x, candles[j].z - a.z))
    near.forEach((l, n) => {
      const i = order[n]
      l.intensity = i == null ? 0 : 9 * flick(i)
      if (i != null) l.position.set(candles[i].x, flameHeight + 0.1, candles[i].z)
    })
    sky.intensity = 0.18 + 0.4 * uniforms.warm.value
    torch.intensity = player.lamp ? 46 : 0
    if (player.lamp) {
      const k2 = Math.cos(player.pitch)
      torch.position.set(eye.x, eye.y, eye.z)
      torch.target.position.set(eye.x + s * k2 * 5, eye.y + 5 * Math.sin(player.pitch), eye.z - c * k2 * 5)
    }
    void camera, look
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
