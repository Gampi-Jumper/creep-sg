import * as T from 'three'
import { matte, vec } from './utils.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Long barbecue tongs, spring end at the origin, jaws at the top. One geometry
// with vertex colours, seen in the hand and beside the grill.
const steelTone = new T.Color(0x7d8587), grip = new T.Color(0x7c2f24), soot = new T.Color(0x3b3631)
function bar(a, b, w, d, color) {
  const from = vec(...a), to = vec(...b), l = from.distanceTo(to)
  const geo = new T.BoxGeometry(w, l, d)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), to.clone().sub(from).normalize()))
  geo.translate(...from.add(to).multiplyScalar(0.5).toArray())
  const tint = new Float32Array(geo.attributes.position.count * 3)
  for (let i = 0; i < tint.length; i += 3) color.toArray(tint, i)
  geo.setAttribute('color', new T.BufferAttribute(tint, 3))
  return geo
}
export function tongsModel() {
  const parts = [bar([-0.014, 0.006, 0], [0.014, 0.006, 0], 0.012, 0.024, steelTone)]
  for (const s of [-1, 1]) {
    parts.push(
      bar([s * 0.013, 0, 0], [s * 0.024, 0.19, 0], 0.004, 0.022, steelTone),
      bar([s * 0.018, 0.045, 0], [s * 0.026, 0.185, 0], 0.011, 0.025, grip),
      bar([s * 0.024, 0.19, 0], [s * 0.034, 0.42, 0], 0.004, 0.018, steelTone),
      bar([s * 0.034, 0.415, 0], [s * 0.012, 0.5, 0], 0.006, 0.026, soot),
    )
  }
  return new T.Mesh(mergeGeometries(parts), matte(0xffffff, { vertexColors: true, emissive: 0x14110e }))
}
