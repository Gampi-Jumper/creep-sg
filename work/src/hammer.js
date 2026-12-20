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
const jacket = new T.Color(0xb07a12), copper = new T.Color(0xa85a2a), casing = new T.Color(0x23292c), label = new T.Color(0xc79a1e)
const wire = (points, r = 0.0034, n = 60) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), n, r, 7)
// A pack of cells from some power tool, the plug on top.
function cells() {
  const box = (w, h, d, x, y, z, c) => tint(new T.BoxGeometry(w, h, d).translate(x, y, z), c)
  return [
    box(0.062, 0.1, 0.034, 0, 0, 0, casing),
    box(0.066, 0.016, 0.038, 0, -0.034, 0, rubber),
    box(0.066, 0.016, 0.038, 0, 0.034, 0, rubber),
    box(0.05, 0.016, 0.002, 0, -0.012, 0.0175, label),
    tint(new T.CylinderGeometry(0.0075, 0.009, 0.022, 12).translate(0.014, 0.06, 0), rubber),
  ]
}
export const batteryModel = () => new T.Mesh(worndown(mergeGeometries(cells())), matte(0xffffff, { vertexColors: true, emissive: 0x040506 }))
// Where the cable leaves the fist and where it starts on the battery.
export const tail = [0, 0.168, 0.023], plug = [0.014, 0.07, 0]
// loose is the one on the floor, with the battery beside it.
export function hammerModel(loose = false) {
  const head = lathe([[0, -0.058], [0.015, -0.058], [0.019, -0.052], [0.021, -0.03], [0.026, -0.018], [0.026, 0.018], [0.021, 0.03], [0.019, 0.052], [0.015, 0.058], [0, 0.058]])
  const handle = lathe([[0, 0], [0.014, 0], [0.018, 0.006], [0.0175, 0.03], [0.0145, 0.09], [0.0165, 0.135], [0.0125, 0.16], [0.0115, 0.29], [0.015, 0.325], [0.016, 0.345], [0, 0.345]])
  const parts = [
    tint(handle.scale(1, 1, 1.3), red),
    tint(head.rotateZ(Math.PI / 2).translate(0, 0.345, 0), red),
    tint(lathe([[0.0185, 0.02], [0.0192, 0.026], [0.0165, 0.088], [0.0182, 0.128], [0.0165, 0.133]]).scale(1, 1, 1.3), rubber),
    tint(new T.TorusGeometry(0.0262, 0.0018, 6, 20).rotateY(Math.PI / 2).translate(0.012, 0.345, 0), worn),
    tint(new T.TorusGeometry(0.0262, 0.0018, 6, 20).rotateY(Math.PI / 2).translate(-0.012, 0.345, 0), worn),
  ]
  // Somebody has wound a cable round the handle and two coils onto the head.
  const turns = []
  for (let i = 0; i <= 60; i++) {
    const k = i / 60, w = Math.PI / 2 + k * Math.PI * 12
    turns.push([Math.cos(w) * 0.0165, 0.168 + k * 0.135, Math.sin(w) * 0.0205])
  }
  parts.push(tint(wire([...turns, [0.014, 0.315, 0.021], [0.026, 0.332, 0.03], [0.036, 0.345, 0.026]], 0.0031, 260), jacket))
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) parts.push(tint(new T.TorusGeometry(0.0236 - i * 0.0006, 0.0024, 6, 20).rotateY(Math.PI / 2).translate(s * (0.03 + i * 0.0052), 0.345, 0), copper))
  if (loose) {
    for (const g of cells()) parts.push(g.rotateZ(0.5).translate(0.15, 0.09, -0.006))
    parts.push(tint(wire([tail, [0.03, 0.2, 0.004], [0.075, 0.235, -0.018], [0.14, 0.215, -0.019], [0.128, 0.16, -0.01]]), jacket))
  }
  for (let i = 0; i < 5; i++) parts.push(tint(new T.TorusGeometry(0.0178, 0.0016, 4, 16).rotateX(Math.PI / 2).scale(1, 1, 1.3).translate(0, 0.036 + i * 0.019, 0), steel.clone().multiplyScalar(0.22)))
  // A hardened point on either side breaks the glass.
  for (const s of [-1, 1]) parts.push(tint(lathe([[0.0125, 0], [0.0125, 0.008], [0.0085, 0.011], [0.0075, 0.02], [0, 0.034]], 14).rotateZ((-s * Math.PI) / 2).translate(s * 0.057, 0.345, 0), steel))
  return new T.Mesh(worndown(mergeGeometries(parts)), matte(0xffffff, { vertexColors: true, emissive: 0x0c0302 }))
}
