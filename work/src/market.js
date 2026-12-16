import * as T from 'three'
import { mesh, matte } from './utils'
import {
  part,
  block,
  rod,
  panel,
  steel,
  white,
  stone,
  dark,
  slate,
  glass,
  ice,
  light,
  line,
  wood,
  warm,
  bench,
} from './transitKit'
import { stop, strip } from './stops'

function calatrava(kit, g) {
  // 40 m between bearings. Different radii for upper and lower chords.
  const bow = (r, x) => Math.sqrt(r * r - x * x) - Math.sqrt(r * r - 400)
  const upper = (x) => [x, 2.425 + bow(65, x), -0.05]
  const lower = (x) => [x, 2.32 + bow(153, x), -0.16]
  const front = (x) => [x, 3.45 + 0.58 * bow(153, x), -3.83]
  const back = (x) => [x, 2.61 + 0.52 * bow(153, x), 3.79 - 0.0128 * x * x]
  const spine = (x) => [x, 3.83 + 0.55 * bow(153, x), -0.12]
  for (const s of [-1, 1]) {
    const x = 20 * s
    block(g, stone, x, 0.16, 0, 0.94, 0.68, 1.48)
    for (const k of [-1, 1]) rod(g, steel, [x + s * 0.17, 0.4, k * 0.49], upper(x), 0.119)
    rod(g, white, [x, 0.49, 0], lower(x), 0.187)
    kit.solid(g, x, 0, 0.579)
  }
  for (let i = 0; i < 24; i++) {
    const a = -20 + (i * 40) / 24,
      b = a + 40 / 24
    rod(g, white, upper(a), upper(b), 0.11)
    rod(g, white, lower(a), lower(b), 0.1375)
    rod(g, white, upper(i % 2 ? a : b), lower(i % 2 ? b : a), 0.057)
  }
  for (let j = 0; j <= 20; j++) {
    const x = (j - 10) * 1.61,
      b = back(x),
      f = front(x),
      p = spine(x)
    const y = kit.ground(g, x, b[2])
    rod(g, white, [x, y, b[2]], b, 0.061)
    rod(g, white, b, p, 0.069)
    rod(g, white, p, f, 0.073)
    rod(g, white, lower(x), f, 0.051)
    rod(g, white, lower(x), b, 0.046)
    rod(g, steel, p, upper(x), 0.052)
    kit.solid(g, x, b[2], 0.103)
    if (j < 20) {
      const u = x + 1.61,
        next = back(u),
        edge = front(u)
      panel(g, glass, p, spine(u), edge, f)
      panel(g, glass, b, next, spine(u), p)
      const a = [x, y + 0.14, b[2]],
        e = [u, kit.ground(g, u, next[2]) + 0.14, next[2]]
      panel(g, glass, a, e, next, b)
      rod(g, steel, a, e, 0.046)
      rod(g, steel, b, next, 0.052)
      rod(g, white, f, edge, 0.077)
      rod(g, ice, [x, f[1] - 0.077, f[2] + 0.07], [u, edge[1] - 0.077, edge[2] + 0.07], 0.021)
      kit.solid(g, x + 0.8, (b[2] + next[2]) * 0.5, 0.407)
    }
    if (j % 4 === 2) kit.bulb(g, x, 3.06, -1.98, 29, 0xffe8bd)
  }
  for (const x of [-11.3, -6.4, -1.6, 3.2, 8, 12.9]) {
    const z = back(x)[2] - 0.68
    bench(kit, g, x, z, Math.PI - 0.025 * x, kit.ground(g, x, z))
  }
  for (const x of [-9.66, 9.66]) {
    for (const a of [-1, 1]) rod(g, steel, [x + a, 2.76, -1.789], [x + a, 3.98, -1.789], 0.023)
    block(g, dark, x, 2.72, -1.79, 3.19, 0.512, 0.12)
    kit.sign(g, x, 2.72, -1.851, 3.173, 0.493, 'Marktplatz', Math.PI)
    kit.sign(g, x, 2.72, -1.729, 3.173, 0.493, 'Marktplatz')
  }
  stop(kit, g, -15.23, -2.4, '', -Math.PI / 2)
  stop(kit, g, 15.28, -2.32, '', Math.PI / 2)
  for (const z of [-3.412, -3.318, -3.224]) strip(kit, g, 0, z, 39, 0.046, line)
}
function square(kit) {
  const root = kit.root
  const kiosk = part(root, -40.7, kit.ground(root, -40.7, -219), -219, 0.113)
  const ring = (r1, r2, h, y, m) => mesh(kiosk, new T.CylinderGeometry(r1, r2, h, 10), m, 0, y, 0)
  ring(5.46, 5.5, 1.19, 0.292, stone)
  ring(5.375, 5.375, 1.88, 1.77, dark)
  ring(6.14, 6.14, 0.195, 2.821, steel)
  ring(1.31, 6.17, 0.861, 3.347, slate)
  ring(0.87, 0.94, 0.534, 3.934, steel)
  for (let j = 0; j < 10; j++) {
    const f = part(kiosk, 0, 0, 0, ((j + 0.5) * Math.PI) / 5)
    block(f, wood, 0, 0.976, 5.171, 3.34, 0.125, 0.44)
    block(f, glass, 0, 1.824, 5.127, 3.31, 1.51, 0.064)
    for (let k = -1; k <= 1; k++) block(f, steel, k * 1.096, 1.87, 5.18, 0.043, 1.61, 0.081)
    block(f, warm, 0, 2.626, 5.24, 3.243, 0.063, 0.066)
    rod(f, steel, [1.69, -0.28, 5.17], [1.69, 2.748, 5.17], 0.092)
    if (j % 3 === 1) {
      kit.sign(f, 0, 2.254, 5.237, 2.61, 0.445, 'RONDELLE', 0, '#353635', '#f6dd9b')
      kit.bulb(f, 0, 2.4, 5.525, 14)
    }
  }
  kit.solid(kiosk, 0, 0, 5.39)
  // Closed overnight market stands under the line of trees.
  const green = matte(0x344d45)
  for (const [x, z] of [
    [-104, -190],
    [-96, -195.6],
    [-82, -204],
    [-73.5, -209.7],
    [-60, -218.5],
  ]) {
    const b = part(root, x, kit.ground(root, x, z), z, 0.581)
    block(b, wood, 0, 0.38, 0, 4.59, 1.25, 2.45)
    block(b, dark, 0, 1.574, 0, 4.46, 1.42, 2.336)
    for (const s of [-1, 1]) {
      const f = part(b, 0, 0, 0, s < 0 ? Math.PI : 0)
      for (let i = 0; i < 12; i++) block(f, slate, 0, 0.979 + i * 0.095, 1.187, 4.35, 0.078, 0.043)
      for (let i = -2; i <= 2; i++) block(f, wood, 1.124 * i, 1.546, 1.212, 0.085, 1.592, 0.108)
      block(f, wood, 0, 0.944, 1.297, 4.74, 0.137, 0.5)
      block(f, green, 0, 2.528, 0.826, 5.147, 0.14, 1.809).rotation.x = 0.345
      block(f, green, 0, 2.151, 1.657, 5.136, 0.23, 0.093)
      block(f, line, 0, 2.085, 1.711, 5.137, 0.033, 0.019)
      block(f, warm, 0, 2.108, 1.465, 3.97, 0.054, 0.067)
      for (let j = -2; j <= 2; j++) kit.solid(f, j, 0.652, 0.655)
    }
    kit.bulb(b, 0, 1.983, 1.78, 13)
  }
}
export function market(kit) {
  const root = kit.root
  const g = part(root, 18.4, kit.ground(root, 18.4, -245.2), -245.2, 0.07629)
  calatrava(kit, g)
  for (const [x, z, a] of [
    [-114, -201, 0.24],
    [-84, -218, 0.589],
    [-55, -237, 0.57],
    [-26, -249, 0.17],
    [0, -251, 0.076],
    [24, -253, 0.076],
    [48, -254, 0.076],
    [69, -253, -0.23],
  ]) {
    const post = part(root, x, kit.ground(root, x, z), z, a)
    for (const d of [-8, 9.45]) {
      const h = kit.ground(post, 0, d)
      rod(post, slate, [0, h, d], [0, 6.894, d], 0.079)
      kit.solid(post, 0, d, 0.098)
    }
    rod(post, dark, [0, 6.14, -8], [0, 6.14, 9.45], 0.019)
    for (const d of [-1.8, 1.8]) rod(post, dark, [0, 6.16, d], [0, 5.46, d], 0.019)
    block(post, dark, 0, 6.148, 0, 0.8, 0.172, 0.298)
    block(post, light, 0, 6.048, 0, 0.741, 0.041, 0.261)
    kit.bulb(post, 0, 5.89, 0, 61)
  }
  square(kit)
}
