import { worn } from './wear'
import { matte } from './utils'
import {
  part,
  block,
  rod,
  steel,
  white,
  dark,
  red,
  rubber,
  light,
  warm,
  glass,
  slate,
} from './transitKit'

const pane = matte(0x131e26, { emissive: 0x0a141e }),
  seat = matte(0x25435a)
// Parked articulated bus. Longitudinal axis +X from the cab towards the rear.
export function bus(kit, parent, x, y, z, angle = 0, title = '1   Winkeln') {
  const paint = worn(matte(0xe4e2cf, { emissive: 0x282624 }), 'vehicle', { base: y })
  const g = part(parent, x, y, z, angle),
    lengths = [10.35, 7.65]
  let start = 0
  for (const [i, l] of lengths.entries()) {
    const car = part(g, start, 0, 0)
    const mid = l / 2,
      first = !i
    const front = first ? 0.58 : 0
    const cx = (l + front) / 2,
      w = l - front
    if (i) {
      block(car, dark, -0.27, 1.62, 0, 0.6, 2.77, 2.37)
      for (let k = 0; k < 6; k++) block(car, slate, -0.05 - k * 0.087, 1.64, 0, 0.041, 2.79, 2.44)
    }
    block(car, rubber, mid, 0.348, 0, l - 0.4, 0.422, 2.21)

    block(car, paint, cx, 0.697, 0, w, 0.94, 2.47)
    block(car, pane, cx, 1.846, 0, w, 1.515, 2.43)
    block(car, paint, cx, 2.777, 0, w, 0.414, 2.49)
    block(car, slate, mid, 3.016, 0, l - 0.37, 0.166, 2.29)
    block(car, steel, mid + 0.34, 3.181, 0, l * 0.52, 0.189, 1.61)
    for (let j = -6; j <= 6; j++) block(car, dark, mid + 0.34 + j * 0.28, 3.286, 0, 0.125, 0.029, 1.32)
    for (const s of [-1, 1]) {
      const side = part(car, mid, 0, 1.244 * s, s === 1 ? 0 : Math.PI)
      block(side, red, 0, 0.86, 0, l - front * 2, 0.096, 0.023)
      const n = Math.floor((w - 0.4) / 1.48),
        step = (w - 0.3) / n
      for (let j = 0; j < n; j++) {
        const d = s * (cx - mid + (j + 0.5 - n / 2) * step)
        const door = (j === 1 || (j === n - 2 && l > 9)) && s === -1
        const bay = part(side, d, 0, 0)
        if (door) {
          block(bay, rubber, 0, 1.496, 0, 1.455, 2.415, 0.069)
          for (const k of [-1, 1]) {
            block(bay, dark, k * 0.345, 1.484, 0.034, 0.655, 2.328, 0.045)
            block(bay, pane, k * 0.345, 1.637, 0.061, 0.509, 1.699, 0.021)
            block(bay, glass, k * 0.345, 1.637, 0.075, 0.482, 1.672, 0.015)
            block(bay, warm, k * 0.57, 1.167, 0.091, 0.046, 0.11, 0.025)
          }
          block(bay, steel, 0, 0.319, 0.053, 1.371, 0.053, 0.133)
        } else {
          const ww = step - 0.143
          block(bay, slate, 0, 1.877, -0.012, ww, 1.167, 0.022)
          block(bay, light, 0, 2.414, 0.006, ww - 0.09, 0.031, 0.013)
          for (const k of [-1, 1]) {
            block(bay, seat, k * ww * 0.266, 1.6, 0.018, 0.424, 0.62, 0.017)
            block(bay, dark, k * ww * 0.266, 1.927, 0.018, 0.38, 0.08, 0.017)
          }
          block(bay, glass, 0, 1.875, 0.036, ww, 1.166, 0.017)
          block(bay, steel, 0, 2.157, 0.051, ww, 0.034, 0.025)
          if (j === Math.floor(n / 2))
            kit.sign(bay, 0, 2.22, 0.072, ww, 0.223, title, 0, '#11171a', '#ffb042')
        }
      }
      kit.sign(side, 0, 0.607, 0.022, 1.51, 0.28, 'VBSG', 0, '#b7c4cb', '#172836')
    }
    for (const axle of [2.04, l - 1.95]) {
      for (const s of [-1, 1]) {
        const r = 0.484
        const outer = 1.262
        rod(car, rubber, [axle, r, s * (outer - 0.229)], [axle, r, s * outer], r, 36)
        rod(car, steel, [axle, r, s * outer], [axle, r, s * (outer + 0.019)], r * 0.59, 30)
        rod(car, dark, [axle, r, s * outer], [axle, r, s * (outer + 0.021)], r * 0.285, 20)
      }
    }
    for (let d = 0.83; d < l; d += 0.64) kit.solid(car, d, 0, 1.24)
    if (first) {
      const cab = part(car, 0, 0, 0, -Math.PI / 2)
      block(cab, paint, 0, 0.754, -0.43, 2.334, 0.982, 0.861)
      block(cab, dark, 0, 1.927, -0.526, 2.244, 1.49, 0.668)
      const wind = part(cab, 0, 1.977, -0.149)
      wind.rotation.x = -0.064
      block(wind, pane, 0, 0, 0, 2.276, 1.582, 0.156)
      block(wind, glass, 0, -0.063, 0.087, 2.098, 1.227, 0.018)
      kit.sign(wind, 0, 0.546, 0.104, 1.957, 0.297, title, 0, '#0d171b', '#ffb43b')
      rod(wind, dark, [-0.75, -0.63, 0.118], [0.38, -0.453, 0.118], 0.022)
      block(cab, white, 0, 2.831, -0.622, 2.33, 0.339, 0.752)
      for (const s of [-1, 1]) {
        block(cab, paint, s * 1.13, 1.822, -0.473, 0.147, 1.953, 0.446)
        block(cab, rubber, s * 0.799, 0.843, 0.012, 0.53, 0.253, 0.091)
        block(cab, light, s * 0.804, 0.87, 0.064, 0.373, 0.101, 0.036)
        block(cab, warm, s * 1.046, 0.652, 0.063, 0.092, 0.047, 0.025)
        rod(cab, dark, [s * 1.083, 2.51, -0.36], [s * 1.47, 2.38, 0.168], 0.043)
        block(cab, dark, s * 1.47, 2.187, 0.16, 0.174, 0.357, 0.118)
      }
      // Recessed tow panel and ventilation slots below the windscreen.
      block(cab, dark, 0, 0.533, 0.013, 0.572, 0.141, 0.035)
      block(cab, steel, 0, 0.533, 0.033, 0.491, 0.104, 0.01)
      for (let i = 0; i < 4; i++) block(cab, rubber, 0, 0.83 + 0.039 * i, 0.006, 0.86, 0.017, 0.025)
      block(cab, rubber, 0, 0.37, 0.041, 1.933, 0.182, 0.16)
      for (const s of [-1, 1]) kit.bulb(cab, s * 0.801, 0.87, 0.144, 3, 0xffe7c4)
    }
    start += l + 0.54
  }
}
