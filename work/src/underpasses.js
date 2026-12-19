import { worn } from './wear'
import * as T from 'three'
import { canvas, asTexture, matte, mesh, rng } from './utils'
import { tunnels } from './hub'
import {
  part,
  block,
  rod,
  dark,
  steel,
  stone,
  glass,
  blue,
  white,
  ice,
  line,
  slate,
  gold,
} from './transitKit'

function terrazzo() {
  const c = canvas(512),
    r = rng(56322)
  c.fillStyle = '#928e85'
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 39000; i++) {
    c.fillStyle = r() < 0.43 ? '#302b2852' : '#fffbef4a'
    c.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 2)
  }
  for (let i = 0; i < 512; i += 128) {
    c.fillStyle = '#625d58'
    c.fillRect(i, 0, 1.6, 512)
    c.fillRect(0, i, 512, 1.6)
    c.fillStyle = '#b4b0a1'
    c.fillRect(i + 2, 0, 1, 512)
    c.fillRect(0, i + 2, 512, 1)
  }
  const map = asTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  return worn(matte(0xd7d8d0, { map, emissive: 0x161c1c }), 'floor')
}
const wall = worn(matte(0xbcc1b2, { emissive: 0x1e2827 }), 'wall', { base: 14 }),
  soffit = worn(matte(0x747a73, { emissive: 0x161b1b }), 'ceiling'),
  shutter = worn(matte(0x424849, { emissive: 0x0c1216 }), 'shutter'),
  dirtyGlass = worn(
    matte(0x505a56, { opacity: 0.18, transparent: true, depthWrite: false, emissive: 0x171e1d }),
    'glass',
  ),
  dead = matte(0x3d4544, { emissive: 0x090f13 })
function stair(kit, hall, t, f) {
  const g = part(hall, f.u - t.u, 0, f.v, f.a)
  const w = f.w / 2,
    h = f.top - t.y,
    count = Math.ceil(h / 0.17),
    d = f.d / count
  const ceiling = 3.54
  if (f.lead) {
    const z = -f.lead / 2
    block(g, stone, 0, -0.073, z, f.w, 0.146, f.lead)
    block(g, soffit, 0, ceiling + 0.09, z, f.w, 0.18, f.lead)
    for (const s of [-1, 1])
      block(g, wall, s * (w + 0.092), ceiling / 2, z, 0.184, ceiling, f.lead + 0.01)
    for (let i = 2; i < f.lead; i += 4) {
      block(g, ice, 0, ceiling - 0.044, -i, 0.216, 0.078, 3.55)
      kit.bulb(g, 0, ceiling - 0.22, -i, 12, 0xe1ebeb)
    }
    block(g, blue, 0, 2.91, -f.lead, 2.16, 0.52, 0.11)
    kit.sign(g, 0, 2.91, -f.lead - 0.058, 2.12, 0.489, '↑   Gleis   ' + f.tracks, Math.PI)
    for (const x of [-0.75, 0.75]) block(g, dark, x, 3.34, -f.lead, 0.04, 0.41, 0.04)
  }
  // A solid edge beam closes the cut up to platform level.
  block(g, wall, 0, (ceiling + h) / 2, -0.096, f.w, h - ceiling, 0.19)
  block(g, steel, 0, h + 0.065, -0.07, f.w, 0.16, 0.22)
  block(g, glass, 0, h + 0.59, 0, f.w, 1.02, 0.043)
  rod(g, steel, [-w, h + 1.1, 0], [w, h + 1.1, 0], 0.045)
  for (let j = 0; j <= Math.ceil(f.w / 0.62); j++) {
    const x = -w + (f.w * j) / Math.ceil(f.w / 0.62)
    kit.solid(g, x, -0.055, 0.105)
    if (j % 3 === 0) block(g, dark, x, h + 0.54, -0.036, 0.05, 1.12, 0.064)
  }
  for (const s of [-1, 1]) {
    const x = s * (w + 0.061)
    block(g, wall, x, h / 2 - 0.22, f.d / 2, 0.165, h + 0.44, f.d)
    block(g, steel, x, h + 0.05, f.d / 2, 0.2, 0.15, f.d)
    block(g, glass, x, h + 0.59, f.d / 2, 0.052, 1.01, f.d)
    rod(g, steel, [x, h + 1.1, 0], [x, h + 1.1, f.d], 0.044)
    for (let i = 0; i <= Math.ceil(f.d / 0.52); i++) {
      const z = (f.d * i) / Math.ceil(f.d / 0.52)
      kit.solid(g, x, z, 0.09)
      if (i % 3 === 0 || i === Math.ceil(f.d / 0.52)) {
        block(g, dark, x, h + 0.53, z, 0.055, 1.12, 0.073)
        const y = (h * z) / f.d + 0.91
        rod(g, steel, [x, y - 0.1, z], [x - s * 0.217, y, z], 0.023)
        if (i % 6 === 3) block(g, ice, x - s * 0.1, y - 0.53, z, 0.042, 0.07, 0.28)
      }
    }
    rod(g, steel, [x - s * 0.217, 0.91, 0], [x - s * 0.217, h + 0.91, f.d], 0.043)
    if (!f.tracks)
      for (let j = 0; j < f.d; j += 1.35) block(g, stone, x - s * 0.086, h / 2, j, 0.013, h, 0.023)
  }
  for (let j = 0; j < count; j++) {
    const z = (j + 0.5) * d,
      y = (h * (j + 1)) / count
    block(g, stone, 0, y - 0.145, z, f.w, 0.29, d + 0.003)
    block(
      g,
      j === 0 || j === count - 1 ? line : steel,
      0,
      y + 0.004,
      z - d * 0.38,
      f.w - 0.11,
      0.011,
      0.038,
    )
  }
  if (f.w > 4.2) {
    for (let z = 0; z <= f.d; z += 1.38)
      rod(g, steel, [0, (z / f.d) * h, z], [0, (z / f.d) * h + 1, z], 0.046)
    rod(g, steel, [0, 1, 0], [0, h + 1, f.d], 0.053)
    // Thin strip keeps the player alongside the centre rail, also on entry.
    kit.solid(g, 0, f.d, 0.05)
  }
  const width = Math.min(4.45, f.w - 0.16)
  const hang = (y, z, caption, back) => {
    block(g, blue, 0, y, z, width, 0.51, 0.13)
    kit.sign(g, 0, y, z + 0.067, width - 0.02, 0.48, caption)
    kit.sign(g, 0, y, z - 0.067, width - 0.02, 0.48, back, Math.PI)
  }
  const cap = f.tracks
    ? '↑   Gleis   ' + f.tracks
    : '↑   ' + (f.dv < 0 ? t.north : 'Bahnhofplatz  ·  Bus')
  hang(2.98, -0.21, '↓   ' + t.name, cap)
  for (const s of [-1, 1])
    rod(g, dark, [s * width * 0.37, 3.2, -0.21], [s * width * 0.37, 3.56, -0.21], 0.021)
  for (const s of [-1, 1]) block(g, steel, s * (w + 0.06), h + 1.6, f.d - 0.1, 0.108, 3.2, 0.11)
  if (!f.tracks) block(g, steel, 0, h + 3.23, f.d - 0.1, f.w + 0.2, 0.107, 0.113)
  hang(
    h + 2.94,
    f.d - 0.1,
    f.tracks ? '↓   Ausgang' : '↓    ' + t.name + '    1–7',
    f.tracks ? f.tracks + '   ↑' : cap,
  )
}
function notices() {
  const c = canvas(512, 384),
    r = rng(206)
  // Layers of faded, partially removed bills on the shutter.
  for (const [x, y, a, title, ink] of [
    [129, 202, -0.123, 'KINO', '#763730'],
    [361, 196, 0.09, 'JAZZ', '#3c5356'],
    [208, 154, 0.033, 'NACHT', '#273439'],
  ]) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.beginPath()
    c.moveTo(-104, -136)
    c.lineTo(104, -136)
    for (let u = 104; u >= -104; u -= 4) c.lineTo(u, 111 + r() * 22 - Math.max(u - 47, 0) * r())
    c.closePath()
    c.clip()
    c.fillStyle = '#b9b397'
    c.fillRect(-112, -141, 224, 281)
    c.fillStyle = ink
    c.fillRect(-89, -121, 178, 88)
    c.fillStyle = '#cfc8a8'
    c.font = 'bold 38px Georgia'
    c.fillText(title, -80, -76, 158)
    c.fillStyle = ink
    for (let k = 0; k < 13; k++) c.fillRect(-88, -16 + k * 9, 60 + 108 * r(), 4)
    c.fillStyle = '#5e472861'
    c.fillRect(-35, -135, 82, 16)
    c.restore()
  }
  return worn(matte(0xd7d1b5, { map: asTexture(c), alphaTest: 0.5, emissive: 0x211e18 }), 'metal')
}
// Left behind on the run to the last trains.
const leather = [matte(0x5d3a2a), matte(0x31495c), matte(0x6b2b3a)]
function debris(g, kind, r) {
  if (kind === 'trolley') {
    // On its side, one wheel in the air
    block(g, dark, 0, 0.33, 0, 0.04, 0.6, 0.94)
    for (const s of [-1, 1]) rod(g, steel, [0, 0.33 + s * 0.29, -0.47], [0, 0.33 + s * 0.29, 0.47], 0.016)
    for (const k of [0.06, 0.6]) rod(g, steel, [0, k, 0.45], [0.8, k, 0.58], 0.016)
    rod(g, steel, [0.8, 0.06, 0.58], [0.8, 0.6, 0.58], 0.019)
    for (const k of [-0.36, 0.36]) rod(g, dark, [-0.13, 0.58, k], [-0.09, 0.58, k], 0.09)
    block(g, leather[0], 0.42, 0.1, -0.28, 0.46, 0.2, 0.34)
  } else if (kind === 'bin') {
    rod(g, steel, [0, 0, 0], [0, 0.86, 0], r * 0.8)
    rod(g, dark, [0, 0.86, 0], [0, 0.9, 0], r * 0.86)
    for (const [x, z] of [[0.5, 0.2], [0.42, -0.3], [-0.45, 0.35]]) block(g, stone, x * r * 2.4, 0.03, z * r * 2.4, 0.13, 0.05, 0.1)
  } else {
    const k = r / 0.42
    block(g, leather[1], 0, 0.13 * k, 0, 0.62 * k, 0.26 * k, 0.45 * k)
    block(g, leather[2], 0.1 * k, 0.36 * k, 0.03, 0.5 * k, 0.2 * k, 0.36 * k)
    block(g, leather[0], -0.28 * k, 0.24 * k, 0.3 * k, 0.16 * k, 0.48 * k, 0.4 * k)
  }
}
export function underpasses(kit, station) {
  const bills = notices(),
    pipe = worn(matte(0x8a5840), 'shutter')
  const floor = terrazzo()
  for (const t of tunnels) {
    const hall = part(station, t.u, t.y, 0),
      length = t.hi - t.lo,
      v = (t.hi + t.lo) / 2,
      r = t.w / 2
    const geo = new T.PlaneGeometry(t.w + 0.1, length + 0.12).rotateX(-Math.PI / 2)
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * t.w) / 2.4, (uv.getY(i) * length) / 2.4)
    mesh(hall, geo, floor, 0, 0, v)
    block(hall, soffit, 0, 3.64, v, t.w + 0.1, 0.2, length)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        block(hall, line, s * (0.55 + 0.071 * j), 0.007, v, 0.038, 0.014, length)
      const x = s * r
      let start = t.lo
      const sections = []
      for (const [z, d, w] of t.branches) {
        if (Math.sign(d) !== s) continue
        sections.push([start, z - w / 2])
        start = z + w / 2
        for (let j = -1; j <= 1; j++)
          block(hall, line, (s * (r + 0.73)) / 2, 0.008, z + j * 0.07, r - 0.73, 0.013, 0.037)
      }
      sections.push([start, t.hi])
      for (const [a, b] of sections) {
        const z = (a + b) * 0.5,
          len = b - a
        block(hall, wall, x + s * 0.112, 1.78, z, 0.224, 3.56, len)
        block(hall, slate, x, 0.18, z, 0.087, 0.36, len)
        block(hall, steel, x, 3.32, z, 0.09, 0.42, len)
        const n = Math.ceil(len / 1.43)
        for (let j = 1; j < n; j++) block(hall, stone, x, 1.75, a + (j * len) / n, 0.022, 2.82, 0.018)
        // Lit recesses, advertising cases and glazed display fronts.
        for (let i = 0; i < Math.floor(len / 6.2); i++) {
          const mid = a + ((i + 0.5) * len) / Math.floor(len / 6.2)
          const display = part(hall, x, 0, mid, (-s * Math.PI) / 2)
          if (i % 3 === 1) {
            block(display, dark, 0, 1.64, 0.07, 1.49, 2.26, 0.15)
            kit.sign(
              display,
              0,
              1.64,
              0.15,
              1.36,
              2.14,
              s === 1 ? 'ST. |GALLEN| |KULTUR' : 'OST|SCHWEIZ| |SÄNTIS',
              0,
              s === 1 ? '#983f35' : '#276267',
              '#efdcae',
            )
            block(display, ice, 0, 2.725, 0.155, 1.36, 0.024, 0.025)
          } else {
            block(display, dark, 0, 1.55, 0.04, 4.78, 2.88, 0.13)
            for (let k = -2; k <= 2; k++) {
              block(display, shutter, k * 0.936, 1.54, 0.12, 0.89, 2.69, 0.028)
              for (let j = 0; j < 10; j++)
                block(display, steel, k * 0.936, 0.38 + 0.231 * j, 0.137, 0.87, 0.016, 0.022)
              block(display, dirtyGlass, k * 0.936, 1.54, 0.196, 0.913, 2.74, 0.04)
              rod(
                display,
                steel,
                [k * 0.936 + 0.442, 0.16, 0.225],
                [k * 0.936 + 0.442, 2.91, 0.225],
                0.021,
              )
            }
            if (i % 3 === 0 && (s === 1 || mid < 0)) {
              const notice = mesh(display, new T.PlaneGeometry(0.689, 0.57), bills, -0.964, 1.38, 0.219)
              notice.rotation.z = 0.05
            }
            block(display, i % 3 === 0 ? dead : ice, 0, 2.887, 0.166, 4.67, 0.035, 0.06)
          }
        }
      }
      for (const f of t.flights.slice(0, 2))
        if (f.w < t.w)
          block(hall, wall, s * (f.w + t.w) * 0.25, 1.8, f.v + f.dv * 0.09, (t.w - f.w) / 2, 3.6, 0.18)
      for (const p of [0.21, 0.65, 0.69, 0.78, 0.84, 0.92])
        block(hall, slate, x * p, 3.515, v, 0.026, 0.04, length)
      // Surface-mounted services with saddles and expansion joints.
      const edge = x - s * 0.39
      rod(hall, pipe, [edge, 3.204, t.lo], [edge, 3.204, t.hi], 0.058)
      rod(hall, dark, [edge - s * 0.155, 3.238, t.lo], [edge - s * 0.155, 3.238, t.hi], 0.028)
      for (let z = t.lo + 0.62; z < t.hi; z += 3.78) {
        rod(hall, steel, [edge, 3.204, z - 0.061], [edge, 3.204, z + 0.061], 0.074)
        block(hall, dark, edge, 3.35, z, 0.049, 0.37, 0.05)
        block(hall, steel, edge - s * 0.09, 3.169, z, 0.32, 0.025, 0.063)
      }
      let row = 0
      for (let z = t.lo + 2; z < t.hi - 1; z += 3.82, row++) {
        const on = (row + (s > 0 ? 3 : 0)) % 7
        block(hall, dark, 0.49 * x, 3.497, z, 0.237, 0.084, 3.774)
        block(hall, on < 3 ? ice : dead, 0.49 * x, 3.446, z, 0.165, 0.04, 3.53)
        if (on < 3) kit.bulb(hall, 0.49 * x, 3.29, z, on === 2 ? 10 : 16, s > 0 ? 0xb8ded1 : 0xd0e1eb)
      }
    }
    for (let z = t.hi - 12; z > t.lo + 6; z -= 24) {
      const b = part(hall, 0, 2.937, z)
      block(b, blue, 0, 0, 0, 4.88, 0.53, 0.14)
      for (const x of [-1.79, 1.79]) block(b, steel, x, 0.44, 0, 0.035, 0.37, 0.06)
      kit.sign(b, 0, 0, 0.073, 4.84, 0.51, '↑   ' + t.north)
      kit.sign(b, 0, 0, -0.073, 4.84, 0.51, '↑   Bahnhofplatz    Bus   11  12', Math.PI)
    }
    for (const f of t.flights) stair(kit, hall, t, f)
    for (const [a, b, r, kind] of t.clutter || []) debris(part(hall, a, 0, b, a * 7 + b), kind, r)
  }
}
