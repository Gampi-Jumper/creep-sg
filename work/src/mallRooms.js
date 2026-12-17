import { rng } from './utils.js'
import { height as H, layouts, branches, belts, span, doors } from './mallPlan.js'
const pi = Math.PI
const swatches = [0x8b9488, 0x375367, 0x9b4940, 0x955e45, 0x283342, 0xcfc4a2, 0x38514c, 0x853855, 0x856e54]
const brands = {
  'FCSG Fanshop': ['#014633'],
  'C&A': ['#122441'],
  Zara: ['#ece9df', '#191814'],
  Mango: ['#f0ece1', '#171817'],
  'H&M': ['#eceeea', '#a71922'],
  Coop: ['#322822', '#ff9b45'],
  ALDI: ['#164582', '#f6e4ad'],
  Müller: ['#983b16'],
  'Bäckerei Kuhn': ['#6d3922'],
  Salt: ['#060609'],
  Sunrise: ['#bd3046'],
  Swisscom: ['#123763'],
  Interdiscount: ['#bc2626'],
  'Orell Füssli': ['#191b1a'],
  Douglas: ['#80b7ad', '#172a2a'],
  IKEA: ['#154481', '#fecf35'],
  Snipes: ['#1c1c1c', '#e48d43'],
}
export function mallFloor(n) {
  const { left, right, rows } = layouts[n]
  const boxes = [],
    solids = [],
    signs = [],
    areas = [],
    rooms = [],
    panes = [],
    columns = []
  const rand = rng(9061 - 367 * n),
    base = H * n
  const box = (m, x, y, z, w, h, d, rot = 0, tilt = 0) =>
    boxes.push({ m, x, y: y + base, z, w, h, d, rot, tilt })
  const solid = (x, z, w, d) => solids.push([x, z, w, d])
  const sign = (text, x, y, z, w, h, rot = 0, style = 'ink', bg, ink, serif = false) =>
    signs.push({ text, x, y: y + base, z, w, h, rot, style, bg, ink, serif })
  const pane = (x, y, z, w, h, d, rot = 0) => panes.push({ x, y: y + base, z, w, h, d, rot })
  function wall(x, z, w, d, m = 'cement') {
    box(m, x, 2.22, z, w, 4.44, d)
    box('trim', x, 0.095, z, w + 0.026, 0.19, d + 0.026)
    solid(x, z, w, d)
  }
  // The inclined moving walks are stationary. Both sides share an open well.
  const upper = belts.find((b) => b.top === n)
  function slab(y, opening, mat) {
    const section = (l, r, a, b) => box(mat, (l + r) / 2, y, (a + b) / 2, r - l, 0.24, b - a)
    if (!opening) {
      section(-118, 120, -47, 67)
      return
    }
    const { start, end } = opening
    section(-118, start, -47, 67)
    section(end, 120, -47, 67)
    section(start, end, -47, -3.55)
    section(start, end, 3.55, 67)
  }
  slab(-0.12, upper, 'tile')
  if (!n) slab(H - 0.12, null, 'cement')
  // Above the two lower floors the underside of the next slab is the ceiling.
  areas.push([left, right, -span, span])
  if (!n) areas.push([6, 14, span - 0.1, 66])
  for (const b of belts) {
    if (n !== b.top) continue
    const w = b.end - b.start,
      x = b.start + w / 2,
      len = Math.hypot(w, H),
      slope = Math.atan2(H, w)
    const tilt = (m, z, y, width, h) => box(m, x, -H / 2 + y, z, width, h, len, pi / 2, slope)
    for (const side of [-1, 1]) {
      const z = side * 2.13
      tilt('trim', z, -0.106, 2.43, 0.21)
      for (let j = -9; j <= 9; j++) tilt('steel', z + j * 0.116, 0.005, 0.057, 0.009)
      for (const dir of [-1, 1]) {
        const v = z + dir * 1.139
        tilt('steel', v, 0.172, 0.13, 0.36)
        tilt('dark', v, 0.979, 0.17, 0.102)
        tilt('glow', v, 0.87, 0.035, 0.033)
        for (let i = 0; i < 32; i++) {
          const f = (i + 0.5) / 32
          pane(b.start + f * w, 0.61 - f * H, v, w / 32, 0.645, 0.047)
        }
      }
      for (const t of [0, 1]) box(0xb19c4d, b.start + t * w, 0.013 - t * H, z, 0.12, 0.02, 2.15)
      pane(x, 0.56, side * 3.55, w, 1.08, 0.034)
      box('oak', x, 1.135, side * 3.55, w, 0.089, 0.14)
      box('steel', x, 0.077, side * 3.55, w, 0.15, 0.11)
      for (let j = b.start; j <= b.end; j += 3) box('steel', j, 0.59, side * 3.55, 0.045, 1.16, 0.055)
      solid(x, side * 3.55, w, 0.18)
    }
    box('trim', x, -0.14, 0, w, 0.29, 1.88)
    solid(x, 0, w, 1.87)
    for (const dir of [1, -1]) {
      box('steel', x, 0.52, dir * 0.85, w, 1.05, 0.073)
      box('oak', x, 1.08, dir * 0.85, w, 0.084, 0.14)
      const at = x + dir * 4
      box('wine', at, 0.91, 0, 0.055, 7.06, 1.59)
      for (const s of [-1, 1]) {
        const face = at + s * 0.033
        sign('SHOPPING', face, 2.77, 0, 1.55, 0.39, (s * pi) / 2, 'shop', '#75223b')
        sign('ARENA', face, 2.28, 0, 1.55, 0.51, (s * pi) / 2, 'shop', '#75223b')
        for (let k = -1; k <= 1; k++) box('paper', face, 1.46, k * 0.25, 0.018, 0.64, 0.114, 0, s * 0.31)
      }
    }
  }
  const color = () => swatches[Math.floor(rand() * swatches.length)]
  function unit(name, kind = 'fashion', cx, cz, rot, w, depth) {
    const c = Math.round(Math.cos(rot)),
      s = Math.round(Math.sin(rot))
    const xy = (x, z) => [cx + c * x + s * z, cz - s * x + c * z]
    const b = (m, x, y, z, W, h, D, angle = 0, t = 0) => {
      const [u, v] = xy(x, z)
      box(m, u, y, v, W, h, D, rot + angle, t)
    }
    const block = (x, z, W, D) => solid(...xy(x, z), c ? W : D, c ? D : W)
    const label = (text, x, y, z, W, h, style = 'ink', bg, ink, serif) => {
      const [u, v] = xy(x, z)
      sign(text, u, y, v, W, h, rot, style, bg, ink, serif)
    }
    const [u, v] = xy(0, -depth / 2)
    const a = (c ? w : depth) / 2,
      d = (c ? depth : w) / 2
    const door = xy(0, 0)
    rooms.push({ name, left: u - a, right: u + a, lo: v - d, hi: v + d, door, dir: [-s, -c] })
    areas.push([u - a, u + a, v - d, v + d])
    const facade = kind === 'fashion' || kind === 'beauty' ? 0xd7d4c7 : 'cement'
    const opening = Math.min(4.6, w * 0.42)
    const food = kind === 'cafe' || kind === 'sweet'
    const wear = kind === 'sport' || kind === 'fashion'
    const rich = kind === 'gems' || kind === 'beauty'
    const [bg, ink] = brands[name] || [
      rich ? '#d1c6ad' : food ? '#57362c' : '#192226',
      rich ? '#30231d' : undefined,
    ]
    b(food ? 'oak' : facade, 0, 2.18, -depth + 0.085, w, 4.36, 0.17)
    block(0, -depth + 0.085, w, 0.17)
    b(food ? 'parquet' : wear ? 'birch' : 'mat', 0, 0.013, -depth / 2, w - 0.12, 0.024, depth - 0.24)
    b(facade, 0, 3.83, 0, w, 1.15, 0.36)
    b('trim', 0, 3.24, 0, w, 0.055, 0.44)
    b('glow', 0, 4.295, 0.222, w - 0.19, 0.032, 0.09)
    label(
      name,
      0,
      3.81,
      0.198,
      Math.min(w - 0.4, Math.max(3.65, name.length * 0.56)),
      0.89,
      'shop',
      bg,
      ink,
      rich || name === 'Zara',
    )
    label(
      name,
      0,
      wear && w >= 12 ? 3.42 : 2.86,
      -depth + 0.193,
      Math.min(w - 0.5, 5.6),
      1.1,
      'shop',
      bg,
      ink,
    )
    for (const side of [-1, 1]) {
      const edge = side * (w / 2 - 0.055)
      b('cement', edge, 2.18, -depth / 2, 0.11, 4.36, depth)
      block(edge, -depth / 2, 0.11, depth)
      const width = (w - opening) / 2,
        x = side * (w + opening) * 0.25
      block(x, 0, width, 0.12)
      const [gx, gz] = xy(x, 0)
      pane(gx, 1.65, gz, width, 3.12, 0.027, rot)
      for (const y of [0.09, 3.14]) b('steel', x, y, 0, width, 0.126, 0.139)
      const count = Math.ceil(width / 2.35)
      for (let j = 0; j <= count; j++) b('trim', x + width * (j / count - 0.5), 1.57, 0, 0.061, 3.15, 0.085)
      b('trim', (side * opening) / 2, 1.65, 0, 0.133, 3.3, 0.22)
      // Backlit shop windows with sale cards and half lowered security grilles.
      const reach = Math.min(4, width - 0.31)
      b('trim', x, 0.156, -0.67, reach, 0.29, 0.93)
      block(x, -0.67, reach, 0.93)
      b('paper', x, 0.312, -0.67, reach, 0.034, 0.93)
      b('tube', x, 3.14, -0.72, reach * 0.84, 0.042, 0.106)
      if (side === 1 && width > 1.45) {
        b('steel', x, 2.88, -0.21, 0.018, 0.6, 0.018)
        label(rand() > 0.5 ? 'SALE   −50%' : 'Letzte Tage', x, 2.39, -0.22, 1.24, 0.61, 'red')
      }
      const lift = rand() > 0.73 ? 24 : 3 + Math.floor(rand() * 6)
      for (let j = 0; j < lift; j++) b('steel', x, 3.04 - j * 0.077, 0.044, width, 0.042, 0.028)
      if (wear) {
        for (const delta of reach > 2.2 ? [-0.51, 0.51] : [0]) {
          const xx = x + delta
          b('paper', xx, 1.97, -0.69, 0.177, 0.244, 0.209)
          b('paper', xx, 1.812, -0.69, 0.085, 0.124, 0.09)
          const m = name.startsWith('FCSG') ? 0x067448 : color()
          b(m, xx, 1.47, -0.69, 0.386, 0.64, 0.234)
          for (const h of [-1, 1]) {
            b('navy', xx + h * 0.103, 0.758, -0.69, 0.156, 0.866, 0.201)
            b(m, xx + h * 0.239, 1.589, -0.69, 0.117, 0.356, 0.192)
            b('paper', xx + h * 0.249, 1.217, -0.69, 0.083, 0.413, 0.11)
          }
          if (name.startsWith('FCSG')) b('paper', xx, 1.45, -0.567, 0.379, 0.114, 0.01)
        }
      } else {
        for (let j = 0; j < 5; j++) {
          const xx = x + (j - 2) * reach * 0.17
          b(
            kind === 'tech' || kind === 'phone' ? 'screen' : color(),
            xx,
            0.52,
            -0.7,
            Math.min(0.27, reach * 0.139),
            0.38,
            0.188,
          )
        }
      }
    }
    // Keep the central route unobstructed even in the narrowest units.
    // Smaller stock on the rear wall, with clear routes around the counter.
    if (w >= 12) {
      for (const side of [-1, 1]) {
        const center = side * w * 0.32
        const extent = w * 0.245
        block(center, -depth + 0.63, extent, 0.82)
        b('trim', center, 1.16, -depth + 0.32, extent, 2.31, 0.21)
        for (let row = 0; row < 4; row++) {
          const y = 0.26 + 0.546 * row
          b('birch', center, y, -depth + 0.59, extent, 0.063, 0.77)
          for (let k = 0.31; k < extent - 0.2; k += 0.55) {
            if (rand() < 0.32) continue
            const xx = center - extent * 0.5 + k
            if (wear) {
              for (let i = 0; i < 3; i++)
                b(color(), xx, y + 0.088 + i * 0.09, -depth + 0.662, 0.458, 0.085, 0.47)
            } else b(color(), xx, y + 0.219, -depth + 0.639, 0.43, 0.347, 0.51)
          }
        }
      }
    }
    // In larger clothing shops the fitting rooms sit between the rear shelves.
    if (wear && w >= 12) {
      const z = -depth + 1.57
      const curtain = name.startsWith('FCSG') ? 0x185947 : w > 20 ? 0x713d44 : 'navy'
      b('trim', 0, 2.39, z - 0.64, 4.17, 0.15, 1.53)
      for (const x of [-2, 0, 2]) {
        b('birch', x, 1.17, z - 0.64, 0.088, 2.36, 1.56)
        block(x, z - 0.64, 0.088, 1.56)
      }
      for (const side of [-1, 1]) {
        b('dark', side, 2.22, z, 2, 0.035, 0.035)
        const folds = side === 1 || w % 2 === 0 ? 15 : 4
        for (let i = 0; i < folds; i++) {
          b(
            curtain,
            side * (1.89 - i * 0.123),
            1.19,
            z + 0.034 * (i % 2),
            0.144,
            2.012,
            0.064,
            i % 2 ? 0.32 : -0.32,
          )
        }
        block(side * (1.95 - folds * 0.0615), z, folds * 0.123, 0.085)
        b('oak', side, 0.39, z - 1.12, 1.58, 0.086, 0.437)
        b('trim', side, 0.194, z - 1.12, 1.32, 0.39, 0.286)
        block(side, z - 1.12, 1.58, 0.44)
      }
      b('glow', 0, 2.299, z + 0.075, 3.9, 0.031, 0.059)
    }
    // Leave two walkable aisles beside each central display.
    if (w >= 14 && (wear || kind === 'food')) {
      const market = kind === 'food'
      for (let z = -6.25; z > -depth + 4; z -= 6.3) {
        b('trim', 0, 0.391, z, 1.23, 0.77, 1.71)
        b(market ? 'oak' : 'birch', 0, 0.821, z, 1.51, 0.106, 2.02)
        block(0, z, 1.51, 2.02)
        for (const side of [-1, 1])
          for (let j = -1; j <= 1; j++) {
            const x = side * 0.354,
              row = z + j * 0.635
            if (market) {
              b(0x304a3e, x, 0.93, row, 0.667, 0.14, 0.583)
              const fruit = [0x8a2e1c, 0x98a34a, 0xe69429][j + 1]
              for (let i = 0; i < 12; i++) {
                if ((i + j + side) % 5 === 0) continue
                b(
                  fruit,
                  x + (i % 4) * 0.146 - 0.219,
                  1.047,
                  row + Math.floor(i / 4) * 0.15 - 0.15,
                  0.124,
                  0.129,
                  0.124,
                  i * 0.41,
                  0.21,
                )
              }
            } else {
              const m = name.startsWith('FCSG') ? 0x167244 : swatches[(j + side + 3) % swatches.length]
              for (let i = 0; i < 3 + j + side; i++)
                b(m, x, 0.906 + i * 0.061, row, 0.493, 0.058, 0.434, i * 0.041)
              b('paper', x, 0.906, row + 0.219, 0.108, 0.047, 0.009)
            }
          }
        if (market) {
          b('trim', 0, 1.433, z, 0.039, 1.17, 0.039)
          b('trim', 0, 1.872, z, 1.22, 0.473, 0.066)
          label('AKTION', 0, 1.872, z + 0.04, 1.18, 0.432, 'red')
        }
      }
    }
    const till = Math.min(w / 2 - 1.06, 2.54)
    b(rich ? 'paper' : 'oak', till, 0.535, -3, 1.62, 1.06, 0.79)
    block(till, -3, 1.62, 0.79)
    b('dark', till, 1.076, -3, 1.76, 0.066, 0.915)
    b('steel', till, 1.212, -3, 0.084, 0.268, 0.115)
    b('trim', till, 1.438, -3, 0.51, 0.32, 0.064)
    b('screen', till, 1.441, -2.964, 0.435, 0.255, 0.01)
    if (food)
      label('Kaffee     4.80      •     Menü     16.50', 0, 2.99, -4.51, Math.min(w - 1, 4.92), 0.65, 'menu')
    for (const side of [-1, 1]) {
      const lines = Math.max(1, Math.floor((w / 2 - 0.35) / 3.28))
      for (let col = 0; col < lines; col++) {
        const x = side * (w / 2 - 0.83 - col * 3.16)
        for (let z = -5.88; z > -depth + (w >= 12 ? 2.71 : 2); z -= 4.07) {
          if (kind === 'home') {
            const m = color()
            b(m, x, 0.35, z, 1, 0.48, 2.44)
            b(m, x + side * 0.43, 0.79, z, 0.22, 0.52, 2.43)
            for (const h of [-1, 1]) {
              b(m, x, 0.6, z + h * 1.16, 1, 0.61, 0.2)
              b('birch', x + side * 0.16, 0.79, z + h * 0.71, 0.34, 0.43, 0.52)
            }
            b('oak', x - side * 1.16, 0.42, z, 0.76, 0.075, 1.52)
            b('trim', x - side * 1.16, 0.2, z, 0.13, 0.42, 0.13)
            block(x - side * 0.49, z, 2.2, 2.56)
          } else if (food) {
            b('oak', x, 0.77, z, 1.29, 0.067, 1.04)
            b('steel', x, 0.4, z, 0.11, 0.8, 0.11)
            for (const h of [-1, 1]) {
              b('chair', x, 0.45, z + h * 0.91, 0.52, 0.084, 0.5)
              b('chair', x, 0.715, z + h * 1.136, 0.52, 0.624, 0.071)
              for (const t of [-1, 1]) b('steel', x + t * 0.211, 0.21, z + h * 0.91, 0.04, 0.423, 0.36)
            }
            b('paper', x + 0.18, 0.884, z, 0.102, 0.172, 0.1)
            block(x, z, 1.32, 2.41)
          } else if (wear) {
            block(x, z, 0.89, 2.8)
            for (const h of [-1, 1]) {
              b('steel', x, 0.87, z + h * 1.33, 0.046, 1.74, 0.046)
              b('trim', x, 0.06, z + h * 1.33, 0.78, 0.12, 0.135)
            }
            b('steel', x, 1.72, z, 0.058, 0.052, 2.73)
            for (let j = 0; j < 13; j++) {
              if (rand() < 0.19) continue
              const zz = z + 1.21 - j * 0.2
              b('steel', x, 1.626, zz, 0.018, 0.171, 0.018)
              const cloth = name.startsWith('FCSG') ? 0x167244 : color()
              for (const dir of [-1, 1]) {
                b(cloth, x + 0.31 * dir, 1.24, zz, 0.123, 0.499, 0.117, 0, 0.13)
                b('steel', x + 0.096 * dir, 1.515, zz, 0.227, 0.023, 0.021)
              }
              b(cloth, x, 1.105, zz, 0.545, 0.79 + 0.255 * rand(), 0.143, rand() * 0.19)
            }
          } else if (kind === 'service') {
            b('steel', x, 0.32, z, 0.12, 0.64, 0.12)
            b('dark', x, 0.77, z, 0.82, 0.32, 0.84)
            b('chair', x, 1.21, z - 0.38, 0.82, 0.78, 0.16)
            b('steel', x, 1.55, z + 0.98, 1.11, 2.15, 0.13)
            block(x, z, 1.17, 2.25)
          } else {
            const cases = rich || kind === 'phone' || kind === 'tech'
            block(x, z, 1.04, 2.83)
            b('trim', x, 0.14, z, 1.04, 0.28, 2.83)
            if (cases) {
              b('paper', x, 0.669, z, 0.972, 0.9, 2.74)
              b('glow', x, 1.14, z, 1.038, 0.037, 2.82)
              for (const j of [-1, 0, 1]) {
                b('dark', x, 1.29, z + j * 0.77, 0.36, 0.29, 0.41)
                b(rich ? 0xd8ac63 : 'screen', x, 1.344, z + j * 0.77 + 0.212, 0.217, 0.16, 0.028)
              }
            } else {
              b('steel', x, 1.05, z, 0.094, 2.01, 2.77)
              for (let j = 0; j < 4; j++) {
                const y = 0.32 + j * 0.461
                b('steel', x, y, z, 1.03, 0.06, 2.78)
                for (let k = 0; k < 7; k++) {
                  if (rand() < 0.34) continue
                  const h = kind === 'shoes' ? 0.15 : 0.21 + rand() * 0.16
                  b(color(), x, y + 0.03 + h / 2, z + 1.16 - k * 0.38, 0.88, h, 0.31)
                  if (kind === 'books') b('paper', x, y + 0.14, z + 1.22 - k * 0.38, 0.891, 0.062, 0.065)
                }
              }
            }
          }
        }
      }
    }
  }

  for (const [side, start, units] of rows) {
    let x = start
    for (const [name, w, kind] of units) {
      const depth =
        n === -2
          ? 11
          : side < 0
            ? Math.min(34, 10 + w * 0.62)
            : !n
              ? x < 0
                ? 11
                : 18
              : Math.min(26, 11 + w * 0.5)
      unit(name, kind, x + w / 2, side * span, side < 0 ? 0 : pi, w, depth)
      x += w
    }
    const close = (a, b) => {
      if (b > a) wall((a + b) / 2, side * span, b - a, 0.18)
    }
    if (n !== 0 || side < 0) {
      close(left, start)
      close(x, right)
    } else if (start < 0) {
      close(left, start)
      close(x, 6)
    } else close(x, right)
  }
  const exit = (door) => {
    const { x, z, dx, dz, name } = door,
      rot = dx ? pi / 2 : pi
    wall(x, z, dx ? 0.24 : 8, dx ? 18 : 0.24, 'trim')
    box('window', x - dx * 0.153, 1.85, z - dz * 0.153, 5.42, 3.7, 0.062, rot)
    for (let i = -2; i <= 2; i++)
      box(
        'steel',
        x - dx * 0.197 + dz * i * 1.337,
        1.84,
        z - dz * 0.197 + dx * i * 1.337,
        0.067,
        3.7,
        0.082,
        rot,
      )
    sign('AUSGANG   ' + name.toUpperCase(), x - dx * 0.245, 3.22, z - dz * 0.245, 4.81, 0.56, rot, 'exit')
    box('mat', x - dx * 1.87, 0.015, z - dz * 1.87, 5.76, 0.026, 3.16, rot)
  }
  if (n === 0) {
    for (const door of doors) exit(door)
    for (const [side, lo, hi, name, kind] of branches)
      unit(name, kind, 10 + 4 * side, (lo + hi) / 2, (-side * pi) / 2, hi - lo, side < 0 ? 12 : 17)
    for (const [x, start, end] of [
      [6, 9, 21],
      [6, 43, 66],
      [14, 9, 29],
      [14, 62, 66],
    ])
      wall(x, (start + end) / 2, 0.17, end - start)
    for (const z of [19, 34, 51, 61]) {
      sign('↑    Mall    •    Rollbänder    •    IKEA', 10, 3.48, z, 5.12, 0.681, 0, 'ink')
      sign('↑     Ausgang Süd', 10, 3.48, z - 0.088, 5.12, 0.681, pi, 'exit')
      box('trim', 10, 3.48, z - 0.044, 5.19, 0.73, 0.071)
      for (const x of [8, 12]) box('steel', x, 4, z - 0.044, 0.028, 0.93, 0.027)
    }
    for (let i = 0; i < 6; i++) {
      const z = 45 + i * 3.31
      box('trim', 6.17, 1.75, z, 0.14, 2.25, 2.32)
      sign(
        ['ARENA', 'HERBST', 'ZARA', 'H&M', 'ST.GALLEN', 'MANGO'][i],
        6.253,
        1.75,
        z,
        2.25,
        2.14,
        pi / 2,
        'shop',
        i % 2 ? '#413039' : '#24383c',
      )
    }
    // Only the first display section of the adjoining IKEA is modelled.
    unit('IKEA', 'home', right, 0, -pi / 2, 18, 22)
  } else {
    for (const x of [left, right]) {
      wall(x, 0, 0.18, 2 * span, 'radiator')
      sign(
        'P    PARKING     •     GESCHLOSSEN',
        x + (x === left ? 0.15 : -0.15),
        2.44,
        0,
        5.2,
        0.82,
        x === left ? pi / 2 : -pi / 2,
      )
    }
  }
  // Hanging directory panels, mounted outside the travelator wells.
  const positions = n === 0 ? [-81, -36, 10, 57] : n === -1 ? [-28, 3, 79] : [37]
  for (const x of positions) {
    for (const dir of [-1, 1]) {
      const z = dir * 7.15
      box('trim', x, 3.43, z, 0.085, 0.68, 3.29)
      for (const s of [-1, 1]) {
        box('steel', x, 4.065, z + s * 1.26, 0.034, 0.74, 0.034)
        const target =
          n === 0
            ? s > 0
              ? x > 10
                ? 'Süd / West'
                : 'Ausgang West'
              : x < 10
                ? 'Süd / IKEA'
                : 'IKEA'
            : n === -1
              ? (x - 39) * s > 0
                ? 'Rollband EG'
                : s > 0
                  ? 'Coop'
                  : 'Dosenbach'
              : s > 0
                ? 'Parking gesperrt'
                : 'Rollband 1. UG'
        sign('↑   ' + target, x + s * 0.05, 3.43, z, 3.25, 0.62, (s * pi) / 2, 'ink')
      }
    }
  }
  // Abandoned wire carts with castors, push bar and child seat.
  const carts =
    n === 0
      ? [
          [-71, 2.1],
          [12, 46],
          [-2, -3.3],
          [49, 3.25],
        ]
      : n === -1
        ? [
            [-43, -6.9],
            [-14, 6],
            [-23, 1.2],
            [55, -7.25],
          ]
        : [[40, 4.5]]
  for (const [x, z] of carts) {
    solid(x, z, 0.68, 1.14)
    box('steel', x, 0.514, z, 0.59, 0.044, 0.94)
    box('red', x, 0.974, z + 0.56, 0.63, 0.073, 0.073)
    box('trim', x, 0.805, z + 0.235, 0.49, 0.055, 0.319)
    for (const s of [-1, 1]) {
      box('steel', x + s * 0.27, 0.586, z + 0.51, 0.048, 0.81, 0.055)
      box('steel', x + s * 0.27, 0.177, z, 0.041, 0.057, 0.98)
      for (const h of [-1, 1]) box('dark', x + s * 0.27, 0.081, z + 0.409 * h, 0.061, 0.142, 0.147)
      for (let j = 0; j < 5; j++) {
        box('steel', x + s * 0.28, 0.56 + j * 0.076, z, 0.02, 0.016, 0.984)
        box('steel', x, 0.56 + j * 0.076, z + s * 0.47, 0.59, 0.017, 0.025)
      }
      for (let j = 0; j < 9; j++) box('steel', x + s * 0.28, 0.72, z - 0.46 + 0.115 * j, 0.016, 0.392, 0.019)
    }
    for (let j = 0; j < 8; j++)
      box('paper', x + rand() - 0.5, 0.013, z + 0.86 + rand(), 0.071, 0.009, 0.173, rand() * pi)
  }
  // Open islands leave a clear walking lane on either side.
  const kiosks =
    n === 0
      ? [
          [-46, 'yallo'],
          [-33, 'Rhomberg'],
          [-18, 'Kafi Schatz'],
          [-6, 'Cotton Candy'],
        ]
      : n === -1
        ? [[2, 'Information']]
        : [[74, 'Infopoint']]
  for (const [x, text] of kiosks) {
    box('oak', x, 0.575, 0, 5.58, 1.15, 2.13)
    box('paper', x, 1.17, 0, 5.71, 0.071, 2.21)
    solid(x, 0, 5.72, 2.22)
    for (const i of [-1, 1]) {
      box('steel', x + i * 2.6, 2.03, 0, 0.087, 2.32, 0.088)
      sign(text, x, 2.991, i * 1.16, 5.62, 0.599, i > 0 ? 0 : pi, 'shop', '#6b2433')
      box('dark', x + i * 1.67, 1.33, 0, 0.49, 0.251, 0.82)
    }
    box('trim', x, 2.991, 0, 5.69, 0.62, 2.3)
  }
  for (let i = Math.ceil(left / 5.4); i * 5.4 < right; i++) {
    const x = i * 5.4
    if (i % 2 === 0 && (n !== 0 || Math.abs(x - 10) > 6))
      for (const s of [-1, 1]) {
        columns.push({ x, y: base + 2.2, z: s * 5.5, w: 0.69, h: 4.4, d: 0.69 })
        solid(x, s * 5.5, 0.68, 0.68)
        box('steel', x, 0.057, s * 5.5, 0.709, 0.114, 0.709)
      }
    if (i % 3 === 0)
      for (const s of [-1, 1]) {
        const z = s * 4.59
        box('wine', x, 3.11, z, 0.059, 1.94, 1.31)
        for (const h of [-1, 1]) {
          const rot = (h * pi) / 2
          sign(
            i % 2 ? 'Alles' : 'Schön',
            x + h * 0.043,
            3.41,
            z,
            1.24,
            0.53,
            rot,
            'shop',
            i % 2 ? '#9b2b39' : '#73375c',
          )
          sign(
            i % 2 ? 'für dich.' : 'bist du hier.',
            x + h * 0.043,
            2.94,
            z,
            1.24,
            0.39,
            rot,
            'shop',
            i % 2 ? '#9b2b39' : '#73375c',
          )
        }
        box('steel', x, 4.22, z, 0.044, 0.36, 0.061)
      }
  }
  for (const b of belts)
    if (n === b.top || n === b.top - 1) {
      const down = n === b.top,
        x = down ? b.start - 1.3 : b.end + 1.3
      for (const s of [1, -1]) {
        sign(
          down ? '↓    ' + (1 - n) + '. UG' : '↑    ' + (n === -1 ? 'EG' : '1. UG'),
          x + s * 0.05,
          3.24,
          0,
          4.38,
          0.74,
          (s * pi) / 2,
          'ink',
        )
      }
      box('trim', x, 3.24, 0, 0.087, 0.81, 4.46)
      for (const s of [-1, 1]) box('steel', x, 3.99, s * 1.78, 0.034, 0.96, 0.033)
    }
  for (let x = -113.4; x < 118; x += 5.4)
    for (let z = -38.5; z < 66; z += 5.5) {
      if (!areas.some(([l, r, b, t]) => x > l && x < r && z > b && z < t)) continue
      if (belts.some((b) => n === b.top - 1 && x > b.start && x < b.end && Math.abs(z) < 3.55)) continue
      const w = Math.abs(z) < 8 ? 2.82 : 1.24
      box('trim', x, H - 0.346, z, w + 0.23, 0.19, 0.31)
      box('tube', x, H - 0.449, z, w, 0.038, 0.15)
    }
  for (let j = 0; j < 170; j++) {
    const x = left + rand() * (right - left),
      z = (rand() < 0.5 ? -1 : 1) * (4 + rand() * 4.89)
    box(
      rand() > 0.4 ? 'paper' : 'mat',
      x,
      0.012,
      z,
      0.097 + rand() * 0.19,
      0.009,
      0.152 + rand() * 0.18,
      pi * rand(),
    )
  }
  return {
    areas,
    rooms,
    solids,
    signs,
    boxes,
    panes,
    columns,
    mall: true,
    bounds: [-118, -47, 238, 114],
    height: H,
  }
}
