import * as T from 'three'
import { matte } from './utils.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const dark = new T.Color(0x1c1d1f), metal = new T.Color(0x8d9294), tag = new T.Color(0xe8dfc4)
function piece(w, h, d, x, y, z, color) {
  const geo = new T.BoxGeometry(w, h, d).translate(x, y, z)
  const tint = new Float32Array(geo.attributes.position.count * 3)
  for (let i = 0; i < tint.length; i += 3) color.toArray(tint, i)
  geo.setAttribute('color', new T.BufferAttribute(tint, 3))
  return geo
}
// A hard shell with ribs, corners, latches and a handle on the long side. Lies on
// its back, centred over the origin. Old ones get straps instead of ribs.
export function suitcase(w, h, d, hex, old = false) {
  const tone = new T.Color(hex), shade = tone.clone().multiplyScalar(0.66), light = tone.clone().multiplyScalar(1.25)
  const parts = [
    piece(w, h * 0.94, d, 0, h / 2, 0, tone),
    piece(w * 1.012, h * 0.06, d * 1.012, 0, h / 2, 0, old ? dark : metal),
    piece(w * 0.94, h, d * 0.94, 0, h / 2, 0, shade),
  ]
  if (old)
    for (const s of [-1, 1]) parts.push(piece(0.034, h * 1.03, d * 1.02, s * w * 0.27, h / 2, 0, dark))
  else
    for (let i = -2; i <= 2; i++) parts.push(piece(w * 0.06, h * 1.035, d * 0.9, i * w * 0.18, h / 2, 0, i % 2 ? light : tone))
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) parts.push(piece(w * 0.1, h * 1.02, d * 0.1, s * w * 0.462, h / 2, k * d * 0.462, dark))
    parts.push(piece(0.03, 0.03, 0.02, s * w * 0.24, h / 2, d / 2 + 0.006, metal))
    parts.push(piece(0.018, 0.03, 0.05, s * 0.07, h / 2, d / 2 + 0.024, dark))
  }
  parts.push(piece(0.158, 0.028, 0.022, 0, h / 2, d / 2 + 0.052, dark))
  return mergeGeometries(parts)
}
export const shell = () => matte(0xffffff, { vertexColors: true, emissive: 0x0b0a09 })

// The weapon: held by its handle. Its label sits on both sides.
export function suitcaseModel() {
  const geo = suitcase(0.36, 0.13, 0.27, 0x8f2f2a)
  // Handle to the origin, body hanging below.
  geo.translate(0, -0.065, -0.187).rotateX(-Math.PI / 2).rotateY(Math.PI)
  const note = piece(0.05, 0.075, 0.142, 0.075, -0.11, 0, tag)
  return new T.Mesh(mergeGeometries([geo, note]), shell())
}
