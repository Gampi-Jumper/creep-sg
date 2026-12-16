import { matte } from './utils'
import { turn } from './hub'
import {
  part,
  block,
  rod,
  steel,
  white,
  dark,
  red,
  stone,
  line,
  slate,
  blue,
  glass,
  light,
  ice,
  bench,
} from './transitKit'
import { stop, strip } from './stops'
import { bus } from './vehicles'
import { underpasses } from './underpasses'

const opal = matte(0xd6e3e3, { emissive: 0x86999b, transparent: true, opacity: 0.62, depthWrite: false })
const luminous = matte(0xe2edec, { emissive: 0x66797a })
const zinc = matte(0x535c62, { emissive: 0x0e161c })
function clock(kit, g, x, y, z, a, r) {
  const h = part(g, x, y, z, a)
  rod(h, dark, [0, 0, -0.111], [0, 0, 0.111], r * 1.051, 48)
  for (const s of [-1, 1])
    kit.sign(h, 0, 0, s * 0.116, r * 2, r * 2, '◷', s < 0 ? Math.PI : 0, '#dddcd1', '#09131f')
}
function shelter(kit, station, u, v, width, depth) {
  const y = kit.ground(station, u, v),
    g = part(station, u, y, v)
  const half = width / 2,
    deep = depth > 5
  block(g, luminous, 0, 3.938, 0, width, 0.121, depth)
  block(g, opal, 0, 3.588, 0, width, 0.106, depth)
  const n = Math.round(width / 2.14)
  for (let i = 0; i <= n; i++) {
    const x = -half + (i * width) / n
    block(g, steel, x, 3.759, 0, 0.048, 0.443, depth + 0.043)
    if (i < n) block(g, ice, x + width / (2 * n), 3.524, 0, 0.046, 0.023, depth - 0.4)
  }
  for (const s of [-1, 1]) {
    block(g, white, 0, 3.923, (s * depth) / 2, width, 0.159, 0.096)
    block(g, opal, 0, 3.718, (s * depth) / 2, width, 0.314, 0.113)
    block(g, steel, 0, 3.54, (s * depth) / 2, width, 0.086, 0.121)
    block(g, white, s * half, 3.741, 0, 0.123, 0.491, depth + 0.133)
  }
  const count = Math.round(width / 5.8)
  for (let j = 0; j < count; j++) {
    const x = ((j + 0.5 - count / 2) * (width - 3)) / count
    for (const s of deep ? [-1, 1] : [1]) {
      const z = deep ? s * 1.21 : v > 57 ? 1.17 : -1.17
      block(g, white, x, 1.627, z, 0.18, 3.897, 0.239)
      block(g, steel, x, 0.191, z, 0.242, 0.64, 0.286)
      kit.solid(g, x, z, 0.146)
    }
    kit.bulb(g, x, 3.31, 0, 26, 0xd5ecff)
    if (j === count - 1) continue
    const center = x + (width - 3) / count / 2
    if (j % 3 === 1) continue
    const z = deep ? 0 : v > 57 ? 1.17 : -1.17
    block(g, glass, center, 1.571, z, 4.58, 3.107, 0.076)
    for (const s of [-1, 1]) {
      block(g, steel, center + s * 2.29, 1.739, z, 0.072, 3.625, 0.097)
      block(g, white, center, 1.04 + s * 0.055, z, 4.576, 0.039, 0.084)
    }
    for (let k = -4; k <= 4; k++) kit.solid(g, center + k * 0.547, z, 0.083)
    for (const s of deep ? [-1, 1] : [v > 57 ? -1 : 1])
      bench(kit, g, center, z + s * 0.43, s < 0 ? Math.PI : 0, kit.ground(g, center, z))
  }
}
function forecourt(kit, station) {
  for (const [x, z, w, d] of [
    [43.4, 60.45, 42.8, 7.83],
    [105.1, 60.65, 25.2, 7.7],
    [105.15, 43, 25.1, 4],
    [105, 77.55, 25.2, 4],
    [54.4, 76.14, 20.8, 4],
  ])
    shelter(kit, station, x, z, w, d)
  for (const [u, v, name] of [
    [95, 44, 'A'],
    [115.4, 57.87, 'B'],
    [94.7, 63.4, 'C'],
    [113.4, 76.4, 'D'],
    [62.5, 57.78, 'E'],
    [24.6, 63.31, 'F'],
    [46.6, 75.07, 'G'],
  ]) {
    stop(kit, station, u, v, name, -Math.PI / 2)
    for (let i = -1; i <= 1; i++)
      strip(kit, station, u + (u > 100 || name === 'E' ? -3.2 : 3.2), v + i * 0.079, 3.3, 0.047, line)
  }
  for (const [a, b, v] of [
    [22, 64.6, 56.81],
    [22, 64.6, 64.01],
    [92.6, 117.6, 57],
    [92.6, 117.6, 64.22],
    [93, 117, 44.77],
    [93, 117, 75.83],
    [44, 64, 74.47],
  ]) {
    strip(kit, station, (a + b) / 2, v, b - a, 0.142, line)
  }
  bus(kit, station, 93.6, kit.ground(station, 104, 66.41), 66.41)
  for (const x of [-61, -26, 9, 38, 68, 90, 119, 147]) {
    for (const v of [45.9, 75.04]) {
      const h = kit.ground(station, x, v)
      rod(station, zinc, [x, h, v], [x, 27.58, v], 0.121)
      block(station, steel, x, 19.51, v, 0.36, 1.167, 0.36)
      kit.solid(station, x, v, 0.136)
      for (const s of [-1, 1]) {
        rod(station, steel, [x, 26.11, v], [x + s * 1.85, 26.75, v], 0.048)
        block(station, ice, x + s * 1.85, 26.731, v, 0.784, 0.078, 0.33)
      }
      kit.bulb(station, x, 26.4, v, 92, 0xffe0bb)
    }
    rod(station, dark, [x, 25.437, 45.9], [x, 25.437, 75.04], 0.019)
    for (const z of [49.05, 52.54, 66.62, 72.26])
      rod(station, steel, [x, 25.46, z], [x, 24.691, z], 0.018)
  }
  for (const z of [48.93, 49.47, 52.53, 53.01, 66.43, 66.97, 71.54, 72.07])
    rod(station, dark, [-61, 24.73, z], [147, 24.73, z], 0.026)
}
function arrival(kit, station) {
  const hall = part(station, 78.1, 19.273, 32.45)
  block(hall, luminous, 0, 14.49, 0, 22.64, 0.236, 26.32)
  for (let j = -5; j <= 5; j++) block(hall, white, j * 2.08, 14.03, 0, 0.183, 0.78, 26.21)
  for (const s of [-1, 1]) {
    for (const dir of [0, Math.PI / 2]) {
      const side = part(hall, 0, 0, 0, dir + (s === 1 ? 0 : Math.PI))
      const r = dir === 0 ? 11.3 : 13.15,
        d = dir === 0 ? 13.15 : 11.3
      for (let j = 0; j < 12; j++) {
        const x = -r + ((j + 0.5) * r) / 6
        for (let k = 0; k < 4; k++)
          block(side, k === 0 ? glass : opal, x, 5.5 + 2.569 * k, d, r / 6 - 0.023, 2.545, 0.068)
        block(side, steel, x - r / 12, 9.35, d, 0.067, 10.25, 0.17)
      }
      for (let j = 0; j < 5; j++) block(side, white, 0, 4.23 + 2.57 * j, d, 2 * r, 0.122, 0.189)
      block(side, light, 0, 4.121, d, 2 * r, 0.077, 0.21)
      for (let j = 0; j < 5; j++) {
        const x = (j - 2) * r * 0.494
        if (j !== 2) {
          block(side, white, x, 6.933, d - 0.193, 0.247, 14.863, 0.273)
          kit.solid(side, x, d - 0.193, 0.17)
        }
      }
    }
    for (const u of [-7.2, 7.2]) {
      kit.bulb(hall, u, 4.14, s * 9.52, 66, 0xe6f0f4)
      block(hall, ice, u, 4.48, s * 9.52, 2.23, 0.164, 0.149)
    }
  }
  // Two doors' worth of open space on either side of the broad staircase.
  for (const [u, v] of [
    [-8.14, 6.22],
    [7.29, 7.16],
    [7.29, -8.7],
  ]) {
    block(hall, red, u, 1.048, v, 1.04, 2.25, 0.64)
    block(hall, dark, u, 1.41, v + 0.323, 0.813, 0.593, 0.064)
    kit.sign(hall, u, 1.443, v + 0.359, 0.725, 0.413, 'Billette', 0, '#497293')
    block(hall, steel, u, 0.782, v + 0.36, 0.716, 0.102, 0.084)
    kit.solid(hall, u, v, 0.528)
  }
  const sign = part(hall, 0, 3.811, 12.2)
  block(sign, blue, 0, 0, 0, 6.63, 0.847, 0.183)
  kit.sign(sign, 0, 0, 0.098, 6.59, 0.814, 'St. Gallen')
  for (const x of [-2.61, 2.61]) block(sign, steel, x, 0.622, 0, 0.063, 0.781, 0.065)
  clock(kit, hall, 7.123, 8, 13.37, 0, 1.54)
  kit.sign(hall, -3.03, 8, 13.297, 9.524, 1.632, 'SBB  CFF  FFS', 0, '#ae241f')
  for (const x of [-6, 6]) kit.bulb(hall, x, 3.561, 13.72, 52, 0xffe3bb)
  // The covered link to the Appenzeller Bahnen crosses above the west access.
  const west = part(station, -78.92, 19.41, 37.98)
  block(west, stone, 0, 6.076, 0, 10.084, 0.34, 43.18)
  block(west, zinc, 0, 10.782, 0, 10.402, 0.298, 43.41)
  for (const s of [-1, 1]) {
    const side = part(west, 0, 0, 0, (s * Math.PI) / 2)
    block(side, glass, 0, 7.98, 5.016, 43, 5.22, 0.221)
    block(side, opal, 0, 6.27, 4.886, 43, 1.55, 0.122)
    for (let j = -10; j <= 10; j++) block(side, white, 2.119 * j, 7.955, 5.063, 0.155, 5.61, 0.253)
    for (const x of [-20, -7, -1, 18]) {
      block(side, stone, x, 2.701, 4.831, 0.64, 6.656, 0.63)
      kit.solid(side, x, 4.831, 0.368)
    }
    kit.sign(side, 0, 7.91, 5.212, 6.35, 0.806, 'St. Gallen')
  }
  for (const z of [-15, -6, 4, 15]) {
    block(west, ice, 0, 4.963, z, 6.75, 0.089, 0.194)
    kit.bulb(west, 0, 4.731, z, 59)
  }
  for (const x of [-33, -19, -5, 9, 23, 37, 51]) {
    const z = x > 10 ? 43 : 38.354
    block(station, zinc, x, 23.88, z, 14.06, 0.226, 1.772)
    block(station, ice, x, 23.741, z + 0.564, 13.95, 0.049, 0.081)
    kit.bulb(station, x, 23.502, z + 0.636, 43)
  }
}
function trainshed(kit, g) {
  // The wide hall spans Gleise 1-5. The outer island has a separate narrow roof.
  const low = 28.1
  for (const s of [-1, 1]) {
    const slope = block(g, zinc, -2.5, 30.61, -3 + s * 10.424, 190, 0.194, 15.32)
    slope.rotation.x = s * 0.329
    const pane = block(g, glass, -2.5, 33.486, -3 + s * 1.566, 190, 0.084, 3.296)
    pane.rotation.x = s * 0.327
    block(g, steel, -2.5, low, -3 + s * 17.73, 190, 0.451, 0.242)
  }
  for (let x = -97; x <= 93; x += 9.5) {
    for (const s of [-1, 1]) {
      const end = -3 + s * 17.74
      if (Math.abs(x + 71) > 5 && Math.abs(x - 76) > 5 && !(s > 0 && x > 40 && x < 49)) {
        block(g, zinc, x, 23.73, end, 0.285, 9.06, 0.32)
        block(g, steel, x, 20.46, end, 0.46, 1.431, 0.463)
        kit.solid(g, x, end, 0.19)
        rod(g, zinc, [x, 25.12, end], [x, 28, end - s * 3.35], 0.145)
      }
      rod(g, steel, [x, low, end], [x, 33.967, -3], 0.153)
      rod(g, steel, [x, low, end], [x, low, -3], 0.136)
      for (let k = 0; k < 8; k++) {
        const a = end - k * s * 2.217,
          b = end - (k + 1) * s * 2.217
        rod(g, zinc, [x, low, a], [x, low + 0.729 * (k + 1), b], 0.081)
        rod(g, steel, [x, low, b], [x, low + 0.729 * (k + 1), b], 0.059)
      }
    }
  }
  block(g, zinc, -13.5, 25.924, -33.8, 159, 0.314, 8.17)
  for (const [v, p, q] of [
    [11.47, '1', ''],
    [-3.83, '2', '3'],
    [-18.8, '4', '5'],
    [-33.82, '6', '7'],
  ]) {
    const outer = v < -30
    const a = -92,
      b = outer ? 23 : 91
    for (const side of q ? [-1, 1] : [-1]) {
      const offset = q ? 3.014 : 3.51
      for (const d of [0, 0.089, 0.178])
        strip(kit, g, (a + b) / 2, v + side * (offset - d), b - a, 0.05, line)
    }
    for (let x = -89; x < (outer ? 60 : 90); x += 12) {
      const y = outer ? 25.62 : 26.68
      if (outer && Math.abs(x + 70) > 8 && x < 55) {
        rod(g, zinc, [x, 19.5, v], [x, y, v], 0.131)
        rod(g, zinc, [x, y - 1.44, v], [x, y + 0.08, v + 3], 0.086)
        rod(g, zinc, [x, y - 1.44, v], [x, y + 0.08, v - 3], 0.086)
        kit.solid(g, x, v, 0.158)
      }
      if (!outer) for (const dx of [-3, 3]) rod(g, steel, [x + dx, y, v], [x + dx, low, v], 0.025)
      block(g, dark, x, y, v, 11.995, 0.161, 0.32)
      block(g, ice, x, y - 0.096, v, 9.87, 0.091, 0.196)
      kit.bulb(g, x, y - 0.28, v, 54, 0xe5edff)
      if (x > -58 && x < 64 && (x + 89) % 24 === 12) {
        const f = part(g, x, 23.57, v, Math.PI / 2)
        for (const k of [-1, 1]) block(f, steel, k * 1.424, (y - 23.57) / 2, 0, 0.051, y - 23.57, 0.054)
        block(f, blue, 0, 0, 0, 4.322, 0.727, 0.145)
        kit.sign(f, 0, 0, 0.075, 4.292, 0.7, p + '     St. Gallen     ' + q)
        kit.sign(f, 0, 0, -0.075, 4.292, 0.7, (q ? q + '     ' : '') + 'St. Gallen     ' + p, Math.PI)
        if (x === -29 || x === 19) {
          block(f, steel, 0, 0.63, 0, 0.078, 0.59, 0.093)
          clock(kit, f, 0, 1.031, 0, 0, 0.59)
        }
      }
    }
    for (const x of [-45, -21, 12, outer ? 17 : 39]) {
      const y = kit.ground(g, x, v)
      bench(kit, g, x, v + 0.29, 0, y)
      if (q) bench(kit, g, x, v - 0.29, Math.PI, y)
    }
  }
  for (const v of [-39.32, -28.32, -24.12, -13.5, -9.01, 1.4, 5.9]) {
    const end = v < -35 ? 4 : 91
    rod(g, dark, [-96, 25.11, v], [end, 25.11, v], 0.034)
    for (let x = -88; x < end; x += 19) rod(g, steel, [x, 25.12, v], [x, low, v], 0.024)
  }
}
export function station(kit) {
  const g = part(kit.root, -540, 0, 125, turn)
  underpasses(kit, g)
  trainshed(kit, g)
  arrival(kit, g)
  forecourt(kit, g)
}
