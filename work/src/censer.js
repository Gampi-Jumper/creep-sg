import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { asTexture, canvas, matte, rng } from './utils.js'

// A censer from the cathedral: a bronze bowl with a pierced lid on three chains. Along +Y,
// the foot at the origin and the ring at the top, at chain metres.
const bronze = new T.Color(0x8c6a33), dark = new T.Color(0x3b2c16), soot = new T.Color(0x1c1610)
export function tint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo
  g.deleteAttribute('uv')
  const c = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < c.length; i += 3) color.toArray(c, i)
  g.setAttribute('color', new T.BufferAttribute(c, 3))
  return g
}
const lathe = (profile, sides = 16) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides)
const random = rng(3307)
function censerParts(chain) {
  const parts = [
    tint(lathe([[0.001, 0], [0.034, 0], [0.036, 0.008], [0.024, 0.018], [0.03, 0.024]]), bronze),
    tint(lathe([[0.03, 0.024], [0.055, 0.04], [0.064, 0.065], [0.062, 0.082], [0.066, 0.088]]), bronze),
    tint(lathe([[0.064, 0.09], [0.058, 0.108], [0.04, 0.135], [0.02, 0.152], [0.009, 0.17], [0.012, 0.18], [0.001, 0.184]], 12), dark),
    tint(new T.TorusGeometry(0.016, 0.0035, 6, 14).translate(0, chain, 0), bronze),
    tint(new T.CylinderGeometry(0.022, 0.022, 0.012, 12).translate(0, chain - 0.03, 0), bronze),
  ]
  // Smoke holes as dark slits in the lid.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    parts.push(tint(new T.BoxGeometry(0.006, 0.02, 0.003).rotateZ(0.5).rotateY(-a).translate(0.05 * Math.cos(a), 0.118, 0.05 * Math.sin(a)), soot))
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3
    const from = new T.Vector3(0.064 * Math.cos(a), 0.086, 0.064 * Math.sin(a)), to = new T.Vector3(0, chain - 0.03, 0)
    const curve = new T.LineCurve3(from, to)
    parts.push(tint(new T.TubeGeometry(curve, 1, 0.0022, 5), new T.Color(0x6f5427)))
    // Links of the chain, every few centimetres a little bead.
    const n = Math.floor(from.distanceTo(to) / 0.022)
    for (let j = 1; j < n; j++) parts.push(tint(new T.SphereGeometry(0.0034, 5, 4).translate(...from.clone().lerp(to, j / n).toArray()), bronze))
  }
  const geo = mergeGeometries(parts)
  const { color } = geo.attributes
  for (let i = 0; i < color.count; i++) {
    const k = 0.7 + 0.35 * random()
    color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k)
  }
  return geo
}
export const censerModel = (chain = 0.42) => new T.Mesh(censerParts(chain), matte(0xffffff, { vertexColors: true, emissive: 0x060402 }))

// Held in the hand: the chain hangs down from the ring, which sits at the origin.
export function heldCenser(parent) {
  const pivot = new T.Group()
  parent.add(pivot)
  pivot.scale.setScalar(0.7)
  const body = censerModel(0.24)
  body.geometry = body.geometry.clone().translate(0, -0.24, 0)
  body.material.emissive.setHex(0x0b0603)
  pivot.add(body)
  // Glowing coal under the lid.
  const coal = new T.Mesh(new T.SphereGeometry(0.03, 10, 8), new T.MeshBasicMaterial({ color: 0xff7a2a }))
  coal.position.y = -0.24 + 0.105
  coal.scale.y = 0.5
  pivot.add(coal)
  const down = new T.Vector3(), q = new T.Quaternion(), inverse = new T.Quaternion(), from = new T.Vector3(0, -1, 0)
  let swing = 0
  // tilt and turn of the chain, as seen from the eye. The hand carries the ring.
  return (shown, phase, t, dt) => {
    pivot.visible = shown
    if (!shown) return
    swing = phase > 0 ? Math.sin(Math.PI * phase) : swing * Math.exp(-dt * 5)
    // Between strokes it swings to and fro in front, as in a procession.
    // Between strokes it swings to and fro beside the fist, so the fist never hides it.
    const tilt = (1 - swing) * (0.5 + 0.3 * Math.sin(t * 2.3)) + 1.3 * swing
    const turn = phase > 0 ? Math.PI * 1.2 - Math.PI * 2 * phase : Math.PI - 0.2 + 0.15 * Math.sin(t * 1.1)
    down.set(Math.sin(tilt) * Math.cos(turn), -Math.cos(tilt), -Math.sin(tilt) * Math.sin(turn) * 0.8 - 0.25 * Math.sin(tilt))
    parent.updateWorldMatrix(true, false)
    parent.getWorldQuaternion(inverse).invert()
    q.setFromUnitVectors(from, down.normalize())
    pivot.quaternion.copy(inverse.multiply(q))
    coal.material.color.setRGB(1, 0.42 + 0.1 * Math.sin(t * 7), 0.12)
  }
}

// Grey clouds around everybody the smoke has reached, while it slows them down.
function puffTexture() {
  const c = canvas(128), r = rng(88)
  for (let i = 0; i < 14; i++) {
    const x = 34 + r() * 60, y = 34 + r() * 60, s = 18 + r() * 26
    const g = c.createRadialGradient(x, y, 0, x, y, s)
    g.addColorStop(0, '#c8c2b844')
    g.addColorStop(1, '#c8c2b800')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  }
  return asTexture(c)
}
export function incense(rooms) {
  const map = puffTexture()
  const pools = new Map()
  const pool = (room) => {
    if (!pools.has(room)) {
      const list = Array.from({ length: 10 }, () => {
        const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, color: 0x9a948a }))
        s.visible = false
        room.add(s)
        return s
      })
      pools.set(room, list)
    }
    return pools.get(room)
  }
  return (game, t) => {
    const used = new Map()
    for (const a of game.actors) {
      if (!a?.health || !(a.slowed > 0)) continue
      const room = rooms(a)
      const list = pool(room), n = used.get(room) || 0
      if (n >= list.length) continue
      used.set(room, n + 1)
      const s = list[n], k = Math.min(1, a.slowed / 1.2)
      s.visible = true
      s.position.set(a.p.x + 0.2 * Math.sin(t * 0.7 + a.id), a.p.y + 1.1 + 0.1 * Math.sin(t + a.id), a.p.z + 0.2 * Math.cos(t * 0.6 + a.id))
      s.scale.setScalar(1.6 + 0.3 * Math.sin(t * 0.9 + a.id))
      s.material.opacity = 0.8 * k
      s.material.rotation = t * 0.2 + a.id
    }
    for (const [room, list] of pools) for (let i = used.get(room) || 0; i < list.length; i++) list[i].visible = false
  }
}
