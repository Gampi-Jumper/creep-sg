import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { matte, mix } from './utils.js'
import { tint } from './censer.js'

// The megaphone of the fan block. Along +Y from the mouthpiece to the bell, the grip
// towards +X. Everything is one mesh with painted vertices, also on the ground.
export const length = 0.37
const lathe = (profile, sides = 26) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides)
const color = (hex) => new T.Color(hex)
const white = color(0xcfcdbf), green = color(0x0d6b43), black = color(0x15181a), red = color(0xa02a20), grey = color(0x6d7472)
function parts() {
  const box = (w, h, d, x, y, z, c) => tint(new T.BoxGeometry(w, h, d).translate(x, y, z), c)
  const list = [
    tint(lathe([[0, 0], [0.032, 0], [0.036, 0.006], [0.036, 0.024], [0.03, 0.034]]), black),
    tint(lathe([[0.03, 0.034], [0.047, 0.038], [0.05, 0.05], [0.05, 0.108]]), white),
    tint(lathe([[0.051, 0.072], [0.0515, 0.076], [0.0515, 0.094], [0.051, 0.098]]), green),
    tint(lathe([[0.05, 0.108], [0.053, 0.113], [0.05, 0.121], [0.041, 0.127]]), black),
    // The bell, with a green band around it and a dark throat.
    tint(lathe([[0.041, 0.127], [0.044, 0.17], [0.052, 0.215], [0.067, 0.26]]), white),
    tint(lathe([[0.067, 0.26], [0.078, 0.29]]), green),
    tint(lathe([[0.078, 0.29], [0.098, 0.332], [0.116, 0.362], [0.121, 0.368], [0.117, 0.37]]), white),
    tint(lathe([[0.117, 0.369], [0.095, 0.333], [0.066, 0.263], [0.043, 0.2], [0.001, 0.19]]), black),
    tint(lathe([[0.001, 0.29], [0.012, 0.284], [0.021, 0.256], [0.024, 0.21]], 16), grey),
    tint(new T.TorusGeometry(0.119, 0.0045, 8, 34).rotateX(Math.PI / 2).translate(0, 0.367, 0), black),
    // Pistol grip with trigger, and the battery that is held on with tape.
    box(0.118, 0.036, 0.029, 0.104, 0.083, 0, black),
    box(0.03, 0.03, 0.026, 0.057, 0.083, 0, black),
    box(0.02, 0.013, 0.014, 0.078, 0.109, 0, red),
    box(0.034, 0.075, 0.056, -0.056, 0.083, 0, grey),
    box(0.037, 0.018, 0.059, -0.056, 0.066, 0, color(0xb8a165)),
    box(0.037, 0.012, 0.059, -0.056, 0.104, 0, color(0xb8a165)),
  ]
  const strap = new T.CatmullRomCurve3([[-0.04, 0.05, 0.03], [-0.05, 0.02, 0.09], [0.02, 0.05, 0.13], [0.09, 0.1, 0.1], [0.12, 0.1, 0.02]].map((p) => new T.Vector3(...p)))
  list.push(tint(new T.TubeGeometry(strap, 22, 0.0038, 6), green))
  const geo = mergeGeometries(list.map((g) => (g.attributes.normal ? g : g.computeVertexNormals() || g)))
  const { color: paint, position } = geo.attributes
  // Years of beer, rain and dirty hands
  for (let i = 0; i < paint.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const near = Math.exp(-(((y - 0.08) / 0.07) ** 2)), k = (0.86 + 0.09 * Math.sin(x * 31 + y * 23) + 0.07 * Math.sin(z * 47 - y * 37 + 1)) * (1 - 0.3 * near)
    paint.setXYZ(i, paint.getX(i) * k, paint.getY(i) * k, paint.getZ(i) * k)
  }
  return geo
}
let shared
export function megaphoneModel() {
  return new T.Mesh((shared ||= parts()), matte(0xffffff, { vertexColors: true, emissive: 0x060706, side: T.DoubleSide }))
}

// In the hand of the player. The bell always points ahead, whatever the wrist does.
export function heldMegaphone(parent) {
  const root = new T.Group()
  parent.add(root)
  root.scale.setScalar(0.64)
  const body = megaphoneModel()
  body.material.emissive.setHex(0x0c0e0c)
  // The fist closes around the grip.
  body.position.set(-0.1, -0.083, 0)
  const turned = new T.Group()
  turned.add(body)
  root.add(turned)
  const lamp = new T.Mesh(new T.SphereGeometry(0.0055, 8, 6), new T.MeshBasicMaterial({ color: 0x62ff8a }))
  lamp.position.set(-0.178, 0.02, 0)
  turned.add(lamp)
  const rings = [0, 1, 2].map(() => {
    const ring = new T.Mesh(new T.RingGeometry(0.9, 1, 40), new T.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, opacity: 0 }))
    ring.rotation.x = Math.PI / 2
    turned.add(ring)
    return ring
  })
  const basis = new T.Matrix4(), q = new T.Quaternion(), inverse = new T.Quaternion()
  const down = new T.Vector3(), ahead = new T.Vector3(), side = new T.Vector3()
  // lift: 0 hanging beside the body, 1 at the mouth. since: seconds after the last shout.
  return (shown, lift, since, ready, t) => {
    root.visible = shown
    if (!shown) return
    ahead.set(mix(-0.12, -0.02, lift), mix(-0.2, 0.035, lift), -1).normalize()
    down.set(mix(0.22, 0.34, lift), -1, 0.05)
    side.crossVectors(down, ahead).normalize()
    down.crossVectors(ahead, side)
    parent.updateWorldMatrix(true, false)
    parent.getWorldQuaternion(inverse).invert()
    turned.quaternion.copy(inverse.multiply(q.setFromRotationMatrix(basis.makeBasis(down, ahead, side))))
    lamp.material.color.setHex(ready ? 0x62ff8a : Math.sin(t * 24) > 0 ? 0xff8a2e : 0x3a1a08)
    rings.forEach((ring, i) => {
      const k = (since - i * 0.07) / 0.34
      ring.visible = k > 0 && k < 1
      if (!ring.visible) return
      ring.position.set(-0.1, 0.29 + 0.55 * k, 0)
      ring.scale.setScalar(0.11 + 0.42 * k)
      ring.material.opacity = 0.55 * (1 - k) ** 1.5
    })
  }
}
