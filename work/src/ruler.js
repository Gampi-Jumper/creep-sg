import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { asTexture, canvas, matte, rng } from './utils.js'

// The T-square of the teacher, far end of the blade at the origin, head at the top.
export const length = 0.98
const width = 0.058
let skin
// Left half of the texture: the blade with its scale. Right half: plain wood.
function wood() {
  const c = canvas(256, 2048), r = rng(551)
  c.fillStyle = '#b98b4c'
  c.fillRect(0, 0, 256, 2048)
  for (let i = 0; i < 900; i++) {
    const x = r() * 256, y = r() * 2048
    c.strokeStyle = i % 3 ? '#6b451f38' : '#f0cd8f45'
    c.lineWidth = 0.6 + r() * 1.6
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + (r() - 0.5) * 5, y + 120 + r() * 420)
    c.stroke()
  }
  c.fillStyle = '#1d130b'
  for (let i = 0; i < 90; i++) c.fillRect(0, 2020 - i * 22, i % 10 ? (i % 5 ? 20 : 32) : 48, 3)
  c.font = 'bold 26px Arial'
  for (let i = 0; i < 9; i++) c.fillText(String(i * 10), 54, 2030 - i * 220)
  c.save()
  c.translate(112, 1180)
  c.rotate(-Math.PI / 2)
  c.font = 'italic 30px Georgia'
  c.fillText('Eigentum Lehrerzimmer. Nicht schlagen!', -270, 0)
  c.restore()
  // Dark hands at one end, and something that was not ink at the other.
  for (let i = 0; i < 1500; i++) {
    const low = i % 2
    c.fillStyle = low ? '#2a1a0d30' : '#4a0b0a3d'
    c.beginPath()
    c.arc(r() * 256, low ? 2048 - r() ** 2 * 420 : r() ** 3 * 380, 1 + r() ** 4 * 15, 0, 7)
    c.fill()
  }
  return asTexture(c)
}
function plank(w, h, d, u0, u1) {
  const g = new T.BoxGeometry(w, h, d), { uv } = g.attributes
  for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + (u1 - u0) * uv.getX(i))
  return g
}
export function rulerModel() {
  skin ||= wood()
  const head = plank(0.3, 0.052, 0.013, 0.55, 0.98)
  const { uv } = head.attributes
  for (let i = 0; i < uv.count; i++) uv.setY(i, 0.9 + 0.08 * uv.getY(i))
  const parts = [plank(width, length - 0.02, 0.0045, 0, 0.5).translate(0, (length - 0.02) / 2, 0), head.translate(0, length - 0.026, 0.0085)]
  for (const [x, y] of [[-0.018, 0.012], [0.018, 0.012], [0, -0.012]]) parts.push(new T.CylinderGeometry(0.0045, 0.0045, 0.003, 10).rotateX(Math.PI / 2).translate(x, length - 0.026 + y, 0.0158))
  return new T.Mesh(mergeGeometries(parts), matte(0xffffff, { map: skin, emissive: 0x0c0804, side: T.DoubleSide }))
}
