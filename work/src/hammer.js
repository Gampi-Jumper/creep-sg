import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { matte, rng } from './utils.js'

// The red emergency hammer from a tram window, bottom of the handle at the origin.
const red = new T.Color(0x9c2219), worn = new T.Color(0x4c130f), steel = new T.Color(0x8a9092), rubber = new T.Color(0x1c1f21)
function tint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo
  g.deleteAttribute('uv')
  const c = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < c.length; i += 3) color.toArray(c, i)
  g.setAttribute('color', new T.BufferAttribute(c, 3))
  return g
}
// Scratches and the dirt of many hands.
const random = rng(2102)
function worndown(geo) {
  const { color, position } = geo.attributes
  for (let i = 0; i < color.count; i++) {
    const k = 0.72 + 0.28 * random() - 0.16 * Math.max(0, 1 - position.getY(i) / 0.12)
    color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k)
  }
  return geo
}
// Round parts along X for the head, along Y for the handle.
const lathe = (profile, sides = 18) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides)
export function hammerModel() {
  const head = lathe([[0, -0.058], [0.015, -0.058], [0.019, -0.052], [0.021, -0.03], [0.026, -0.018], [0.026, 0.018], [0.021, 0.03], [0.019, 0.052], [0.015, 0.058], [0, 0.058]])
  const handle = lathe([[0, 0], [0.014, 0], [0.018, 0.006], [0.0175, 0.03], [0.0145, 0.09], [0.0165, 0.135], [0.0125, 0.16], [0.0115, 0.29], [0.015, 0.325], [0.016, 0.345], [0, 0.345]])
  const parts = [
    tint(handle.scale(1, 1, 1.3), red),
    tint(head.rotateZ(Math.PI / 2).translate(0, 0.345, 0), red),
    tint(lathe([[0.0185, 0.02], [0.0192, 0.026], [0.0165, 0.088], [0.0182, 0.128], [0.0165, 0.133]]).scale(1, 1, 1.3), rubber),
    tint(new T.TorusGeometry(0.0262, 0.0018, 6, 20).rotateY(Math.PI / 2).translate(0.012, 0.345, 0), worn),
    tint(new T.TorusGeometry(0.0262, 0.0018, 6, 20).rotateY(Math.PI / 2).translate(-0.012, 0.345, 0), worn),
  ]
  for (let i = 0; i < 5; i++) parts.push(tint(new T.TorusGeometry(0.0178, 0.0016, 4, 16).rotateX(Math.PI / 2).scale(1, 1, 1.3).translate(0, 0.036 + i * 0.019, 0), steel.clone().multiplyScalar(0.22)))
  // A hardened point on either side breaks the glass.
  for (const s of [-1, 1]) parts.push(tint(lathe([[0.0125, 0], [0.0125, 0.008], [0.0085, 0.011], [0.0075, 0.02], [0, 0.034]], 14).rotateZ((-s * Math.PI) / 2).translate(s * 0.057, 0.345, 0), steel))
  return new T.Mesh(worndown(mergeGeometries(parts)), matte(0xffffff, { vertexColors: true, emissive: 0x0c0302 }))
}
