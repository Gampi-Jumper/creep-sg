import * as T from 'three'
import { group, rng } from './utils.js'
import { interiorNoise } from './school.js'
import {
  barricade, boxes, candles, church, churchFloor, churchXY, columns, flameHeight, hall, offertory, pewX, pews, place, screens, stalls, tall,
} from './cathedralPlan.js'

// The inside of the cathedral after the surveyed shell: nave, rotunda and choir
// under one vault, at 1:1. One merged mesh with its own light: seven candles,
// the eternal light, the cold glow below the crypt door and the player's taper.
const { half, end, round, ring, aisle, bays } = hall
const spring = 11, flat = 0.62, dome = { r: 10.4, base: 15.6, rise: 10 }
const kinds = { plaster: 1, stucco: 2, floor: 3, wood: 4, glass: 5, gold: 6, tin: 7, fresco: 8, iron: 9, marble: 10, cloth: 11, wax: 12, stone: 13 }

// Height of the vault. Sail vaults over every bay of nave and choir, a dome in the middle.
function bayMid(x) {
  const a = Math.abs(x), i = Math.min(2, Math.max(0, Math.floor((a - bays[0]) / 9)))
  return bays[0] + 4.5 + 9 * i
}
export function vault(x, z) {
  const a = Math.abs(x)
  if (a >= bays[0]) {
    const dx = Math.max(-4.5, Math.min(4.5, a - bayMid(x)))
    if (Math.abs(z) <= aisle) return spring + flat * Math.sqrt(Math.max(0, 78.0 - dx * dx - z * z))
    const dz = Math.abs(z) - 10.3
    return spring + flat * Math.sqrt(Math.max(0, 27.54 - dx * dx - dz * dz))
  }
  const r = Math.hypot(x, z)
  if (r < dome.r) return dome.base + dome.rise * Math.sqrt(Math.max(0, 1 - (r / dome.r) ** 2))
  return around(r, Math.atan2(z, x))
}
function around(r, angle) {
  const step = Math.PI / 4, du = Math.min(1, Math.abs(angle - Math.round(angle / step) * step) / (step / 2))
  const k = Math.max(0, Math.min(1, (r - ring) / 6.8))
  return spring + flat * 4.5 * 1.15 * Math.sqrt(Math.max(0, 1 - du * du)) + 1.1 * Math.sin(Math.PI * k)
}
// The outer edge of the rotunda and its corners towards nave and choir.
const edge = (angle) => Math.max(round, Math.min(bays[0] / Math.abs(Math.cos(angle) || 1e-6), half / Math.abs(Math.sin(angle) || 1e-6)))

function builder() {
  const pos = [], nor = [], col = [], kin = []
  const c = new T.Color()
  let tint = [1, 1, 1], k = 1
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const unit = (a) => {
    const l = Math.hypot(...a) || 1
    return [a[0] / l, a[1] / l, a[2] / l]
  }
  function paint(color, kind) {
    c.set(color)
    tint = [c.r, c.g, c.b]
    k = kinds[kind]
  }
  function vert(p, n) {
    pos.push(p[0], p[1], p[2])
    nor.push(n[0], n[1], n[2])
    col.push(...tint)
    kin.push(k)
  }
  function quad(a, b, c2, d, na, nb, nc, nd) {
    if (!na) na = nb = nc = nd = unit(cross(sub(b, a), sub(d, a)))
    vert(a, na), vert(b, nb), vert(c2, nc), vert(a, na), vert(c2, nc), vert(d, nd)
  }
  // A box standing on y, turned by rot around its own axis.
  function box(x, y, z, w, h, d, rot = 0) {
    const cs = Math.cos(rot), sn = Math.sin(rot)
    const p = (u, v, s) => [x + u * cs + s * sn, y + v, z - u * sn + s * cs]
    const X = w / 2, Z = d / 2
    quad(p(-X, 0, Z), p(X, 0, Z), p(X, h, Z), p(-X, h, Z))
    quad(p(X, 0, -Z), p(-X, 0, -Z), p(-X, h, -Z), p(X, h, -Z))
    quad(p(X, 0, Z), p(X, 0, -Z), p(X, h, -Z), p(X, h, Z))
    quad(p(-X, 0, -Z), p(-X, 0, Z), p(-X, h, Z), p(-X, h, -Z))
    quad(p(-X, h, Z), p(X, h, Z), p(X, h, -Z), p(-X, h, -Z))
    if (y > 0.01) quad(p(-X, 0, -Z), p(X, 0, -Z), p(X, 0, Z), p(-X, 0, Z))
  }
  function lathe(x, z, profile, n = 14, y = 0) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2
      for (let j = 1; j < profile.length; j++) {
        const [r0, y0] = profile[j - 1], [r1, y1] = profile[j]
        const slope = Math.atan2(r0 - r1, y1 - y0)
        const n0 = [Math.cos(a) * Math.cos(slope), Math.sin(slope), Math.sin(a) * Math.cos(slope)]
        const n1 = [Math.cos(b) * Math.cos(slope), Math.sin(slope), Math.sin(b) * Math.cos(slope)]
        quad(
          [x + r0 * Math.cos(a), y + y0, z + r0 * Math.sin(a)], [x + r0 * Math.cos(b), y + y0, z + r0 * Math.sin(b)],
          [x + r1 * Math.cos(b), y + y1, z + r1 * Math.sin(b)], [x + r1 * Math.cos(a), y + y1, z + r1 * Math.sin(a)],
          n0, n1, n1, n0,
        )
      }
    }
  }
  const tube = (x, z, y0, y1, r, n = 10) => lathe(x, z, [[r, y0], [r, y1]], n)
  // A band of width w hanging t below a curve, for arches and ribs. side is horizontal.
  function band(points, side, w, t) {
    const rows = points.map((p, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)]
      let down = unit(cross(side, unit(sub(b, a))))
      if (down[1] > 0) down = down.map((v) => -v)
      const s = side.map((v) => (v * w) / 2)
      return { l: [p[0] - s[0], p[1] - s[1], p[2] - s[2]], r: [p[0] + s[0], p[1] + s[1], p[2] + s[2]], down }
    })
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i]
      const low = (p, d) => [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t]
      quad(low(a.l, a.down), low(a.r, a.down), low(b.r, b.down), low(b.l, b.down), a.down, a.down, b.down, b.down)
      quad(a.l, low(a.l, a.down), low(b.l, b.down), b.l)
      quad(low(a.r, a.down), a.r, b.r, low(b.r, b.down))
    }
  }
  function geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    g.setAttribute('kind', new T.Float32BufferAttribute(kin, 1))
    g.computeBoundingSphere()
    return g
  }
  return { paint, quad, box, lathe, tube, band, geometry, unit }
}

// Walls along a path of points, with arched windows: { s, w, sill, top }.
function walls(b, path, top, openings = [], depth = 0.65) {
  const length = []
  let s = 0
  path.forEach((p, i) => {
    if (i) s += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])
    length.push(s)
  })
  const at = (u) => {
    let i = 1
    while (i < path.length - 1 && length[i] < u) i++
    const k = (u - length[i - 1]) / (length[i] - length[i - 1] || 1), a = path[i - 1], c = path[i]
    const dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1
    return { x: a[0] + dx * k, z: a[1] + dz * k, out: [dz / l, -dx / l] }
  }
  const marks = new Set([0, s])
  for (let u = 0; u < s; u += 0.3) marks.add(u)
  for (const l of length) marks.add(l)
  for (const o of openings) for (let u = -o.w / 2; u <= o.w / 2 + 1e-6; u += o.w / 12) marks.add(o.s + u)
  const list = [...marks].filter((u) => u >= 0 && u <= s).sort((a, c) => a - c)
  const arch = (o, u) => o.top + Math.sqrt(Math.max(0, (o.w / 2) ** 2 - (u - o.s) ** 2))
  for (let i = 1; i < list.length; i++) {
    const u0 = list[i - 1], u1 = list[i], m = (u0 + u1) / 2
    if (u1 - u0 < 1e-4) continue
    const a = at(u0), c = at(u1), ha = top(a.x, a.z), hc = top(c.x, c.z)
    const o = openings.find((o) => Math.abs(m - o.s) < o.w / 2)
    const piece = (y0a, y1a, y0c, y1c) => y1a > y0a + 1e-3 && b.quad([a.x, y0a, a.z], [c.x, y0c, c.z], [c.x, y1c, c.z], [a.x, y1a, a.z])
    b.paint(0xd8d2c4, 'plaster')
    if (!o) piece(0, ha, 0, hc)
    else {
      piece(0, o.sill, 0, o.sill)
      piece(arch(o, u0), ha, arch(o, u1), hc)
      // The reveal and the glass, set back into the wall.
      const d = (p, y) => [p.x + p.out[0] * depth, y, p.z + p.out[1] * depth]
      b.paint(0xcfc8b8, 'plaster')
      b.quad([a.x, o.sill, a.z], [c.x, o.sill, c.z], d(c, o.sill), d(a, o.sill))
      b.quad(d(a, arch(o, u0)), d(c, arch(o, u1)), [c.x, arch(o, u1), c.z], [a.x, arch(o, u0), a.z])
      b.paint(0x8fa3b0, 'glass')
      b.quad(d(a, o.sill), d(c, o.sill), d(c, arch(o, u1)), d(a, arch(o, u0)))
    }
    for (const e of openings) {
      for (const side of [-1, 1]) {
        const u = e.s + (side * e.w) / 2
        if (Math.abs(u - u0) > 1e-6) continue
        const p = at(u), q = { x: p.x + p.out[0] * depth, z: p.z + p.out[1] * depth }
        b.paint(0xcfc8b8, 'plaster')
        b.quad([p.x, e.sill, p.z], [q.x, e.sill, q.z], [q.x, e.top, q.z], [p.x, e.top, p.z])
      }
    }
    // Marble base and a cornice at the springing of the vault.
    const inward = (p, d) => [p.x - p.out[0] * d, p.z - p.out[1] * d]
    const [ax, az] = inward(a, 0.12), [cx, cz] = inward(c, 0.12)
    b.paint(0x6b5048, 'marble')
    b.quad([ax, 0, az], [cx, 0, cz], [cx, 0.42, cz], [ax, 0.42, az])
    b.quad([ax, 0.42, az], [cx, 0.42, cz], [c.x, 0.42, c.z], [a.x, 0.42, a.z])
    const [ex, ez] = inward(a, 0.38), [fx, fz] = inward(c, 0.38)
    if (ha > spring + 0.2 && hc > spring + 0.2) {
      b.paint(0x7fa592, 'stucco')
      b.quad([a.x, spring - 0.55, a.z], [c.x, spring - 0.55, c.z], [fx, spring - 0.2, fz], [ex, spring - 0.2, ez])
      b.paint(0xb58a46, 'gold')
      b.quad([ex, spring - 0.2, ez], [fx, spring - 0.2, fz], [fx, spring + 0.05, fz], [ex, spring + 0.05, ez])
      b.paint(0xd8d2c4, 'plaster')
      b.quad([ex, spring + 0.05, ez], [fx, spring + 0.05, fz], [c.x, spring + 0.25, c.z], [a.x, spring + 0.25, a.z])
    }
  }
}

function shell(b) {
  // The long walls with the windows of nave and choir, then the bulge of the rotunda.
  const windows = (xs) => xs.map((x) => ({ x, w: 2.7, sill: 4.3, top: 9.2 }))
  for (const s of [-1, 1]) {
    const path = [[-end, s * half], [-bays[0], s * half]]
    const cut = Math.sqrt(round * round - half * half)
    path.push([-cut, s * half])
    for (let i = 1; i < 40; i++) {
      const a = Math.PI + Math.atan2(half, -cut) * (s > 0 ? -1 : 1)
      const from = Math.atan2(s * half, -cut), to = Math.atan2(s * half, cut)
      const angle = from + ((to - from) * i) / 40
      path.push([round * Math.cos(angle), round * Math.sin(angle)])
    }
    path.push([cut, s * half], [bays[0], s * half], [end, s * half])
    // Arc length of the path to every window.
    const lengths = [0]
    for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
    const along = (x) => {
      let best = 0, near = Infinity
      for (let i = 0; i < path.length; i++) if (Math.abs(path[i][0] - x) < near) [near, best] = [Math.abs(path[i][0] - x), lengths[i]]
      return best
    }
    const open = [...windows([-42, -33, -24, 24, 33, 42]), { x: 0, w: 3.2, sill: s < 0 ? 8 : 5.6, top: 10.6 }, { x: -7.4, w: 2.1, sill: 4.6, top: 9 }, { x: 7.4, w: 2.1, sill: 4.6, top: 9 }]
    walls(b, path, (x, z) => vault(x * 0.999, z * 0.999), open.map((o) => ({ ...o, s: along(o.x) })))
  }
  // West and east walls, closed by the organ and the high altar.
  walls(b, [[-end, half], [-end, -half]], vault, [{ s: 2.7, w: 2.2, sill: 6.5, top: 10 }, { s: 23.3, w: 2.2, sill: 6.5, top: 10 }])
  walls(b, [[end, -half], [end, half]], vault, [{ s: 2.7, w: 2.2, sill: 5.2, top: 9.6 }, { s: 23.3, w: 2.2, sill: 5.2, top: 9.6 }])
}

// The vault over nave and choir as a smooth field, the frescoes are drawn in the shader.
function ceiling(b) {
  const h = (x, z) => vault(x, z)
  const normal = (x, z) => b.unit([vault(x + 0.05, z) - vault(x - 0.05, z), -0.1, vault(x, z + 0.05) - vault(x, z - 0.05)])
  b.paint(0xd6d0c2, 'fresco')
  for (const s of [-1, 1])
    for (let x = bays[0]; x < end - 1e-6; x += 0.45) {
      const x0 = s * x, x1 = s * Math.min(end, x + 0.45)
      for (let z = -half; z < half - 1e-6; z += 0.45) {
        const z1 = Math.min(half, z + 0.45)
        const p = (u, v) => [u, h(u, v), v]
        b.quad(p(x0, z), p(x1, z), p(x1, z1), p(x0, z1), normal(x0, z), normal(x1, z), normal(x1, z1), normal(x0, z1))
      }
    }
  // Rotunda: the dome on its drum, the ambulatory around it.
  const n = 160
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2
    const ring0 = (a) => [dome.r * Math.cos(a), dome.r * Math.sin(a)]
    for (let j = 0; j < 12; j++) {
      const f = (r, a) => [ (r * edge(a)) , a ]
      const r0 = dome.r + ((edge(a0) - dome.r) * j) / 12, r1 = dome.r + ((edge(a0) - dome.r) * (j + 1)) / 12
      const q0 = dome.r + ((edge(a1) - dome.r) * j) / 12, q1 = dome.r + ((edge(a1) - dome.r) * (j + 1)) / 12
      const p = (r, a) => [r * Math.cos(a), around(r, a), r * Math.sin(a)]
      const nn = (r, a) => b.unit([around(r + 0.05, a) - around(r - 0.05, a), -0.1, 0].map((v, k) => (k === 0 ? v * Math.cos(a) : k === 2 ? v * Math.sin(a) : v)))
      void f, ring0
      b.quad(p(r0, a0), p(q0, a1), p(q1, a1), p(r1, a0), nn(r0, a0), nn(q0, a1), nn(q1, a1), nn(r1, a0))
    }
    // Drum below the dome, from the ambulatory up to the cornice.
    b.paint(0xd8d2c4, 'plaster')
    const lo0 = around(dome.r, a0), lo1 = around(dome.r, a1)
    b.quad([dome.r * Math.cos(a0), lo0, dome.r * Math.sin(a0)], [dome.r * Math.cos(a1), lo1, dome.r * Math.sin(a1)], [dome.r * Math.cos(a1), dome.base, dome.r * Math.sin(a1)], [dome.r * Math.cos(a0), dome.base, dome.r * Math.sin(a0)])
    b.paint(0xd6d0c2, 'fresco')
    for (let j = 0; j < 14; j++) {
      const f0 = (j / 14) * (Math.PI / 2), f1 = ((j + 1) / 14) * (Math.PI / 2)
      const p = (f, a) => [dome.r * Math.cos(f) * Math.cos(a), dome.base + dome.rise * Math.sin(f), dome.r * Math.cos(f) * Math.sin(a)]
      const nn = (f, a) => [-Math.cos(f) * Math.cos(a) * dome.rise, -Math.sin(f) * dome.r, -Math.cos(f) * Math.sin(a) * dome.rise]
      b.quad(p(f0, a0), p(f0, a1), p(f1, a1), p(f1, a0), b.unit(nn(f0, a0)), b.unit(nn(f0, a1)), b.unit(nn(f1, a1)), b.unit(nn(f1, a0)))
    }
  }
  // Cornice of the dome, in gold and green.
  b.paint(0xb58a46, 'gold')
  b.lathe(0, 0, [[dome.r, dome.base - 0.5], [dome.r - 0.45, dome.base - 0.3], [dome.r - 0.5, dome.base], [dome.r, dome.base + 0.15]], 96)
  // Seams between the vault of the nave and the rotunda, behind the first arches.
  b.paint(0xd8d2c4, 'plaster')
  for (const s of [-1, 1])
    for (let z = -half; z < half - 1e-6; z += 0.5) {
      const x = s * bays[0], z1 = z + 0.5
      const a0 = vault(x * 0.999, z), a1 = vault(x * 0.999, z1), c0 = vault(x * 1.001, z), c1 = vault(x * 1.001, z1)
      b.quad([x, Math.min(a0, c0), z], [x, Math.min(a1, c1), z1], [x, Math.max(a1, c1), z1], [x, Math.max(a0, c0), z])
    }
}

function arches(b) {
  const pts = (f, from, to, n = 24) => Array.from({ length: n + 1 }, (_, i) => f(from + ((to - from) * i) / n))
  b.paint(0xcfc9ba, 'stucco')
  for (const s of [-1, 1])
    for (const x of bays.slice(0, 3)) {
      const X = s * x
      // Across the nave, and from the pillars to the outer walls.
      b.band(pts((z) => [X, spring + flat * Math.sqrt(Math.max(0, 57.75 - z * z)), z], -aisle, aisle), [1, 0, 0], 1.3, 0.55)
      for (const k of [-1, 1]) b.band(pts((z) => [X, spring + flat * Math.sqrt(Math.max(0, 7.29 - (Math.abs(z) - 10.3) ** 2)), z], k * aisle, k * half, 14), [1, 0, 0], 1.1, 0.45)
    }
  // Arcades along the nave and the choir.
  for (const s of [-1, 1])
    for (const k of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const a = bays[i], c = bays[i + 1], m = (a + c) / 2
        b.band(pts((x) => [s * x, spring + flat * Math.sqrt(Math.max(0, 20.25 - (x - m) ** 2)), k * aisle], a, c, 18), [0, 0, 1], 1.1, 0.5)
      }
  // Ring of arches around the dome, and ribs out to the wall.
  for (let i = 0; i < 8; i++) {
    const a0 = ((i + 0.5) * Math.PI) / 4, a1 = ((i + 1.5) * Math.PI) / 4
    b.band(pts((a) => [ring * Math.cos(a), around(ring, a), ring * Math.sin(a)], a0, a1, 20), [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)], 1.2, 0.55)
    const e = edge(a0)
    b.band(pts((r) => [r * Math.cos(a0), around(r, a0), r * Math.sin(a0)], ring, e, 12), [-Math.sin(a0), 0, Math.cos(a0)], 0.9, 0.35)
  }
}

function pillars(b) {
  const pillar = (x, z, rot) => {
    b.paint(0x6b5048, 'marble')
    b.box(x, 0, z, 2.15, 0.75, 2.15, rot)
    b.paint(0xd8d2c4, 'plaster')
    b.box(x, 0.75, z, 1.6, spring - 1.6, 1.6, rot)
    b.box(x, 0.75, z, 1.95, spring - 1.65, 1.0, rot)
    b.box(x, 0.75, z, 1.0, spring - 1.65, 1.95, rot)
    b.paint(0x7fa592, 'stucco')
    b.box(x, spring - 1.05, z, 2.05, 0.45, 2.05, rot)
    b.paint(0xb58a46, 'gold')
    b.box(x, spring - 0.6, z, 2.3, 0.22, 2.3, rot)
    b.paint(0xd8d2c4, 'plaster')
    b.box(x, spring - 0.38, z, 2.1, 0.5, 2.1, rot)
  }
  for (const s of [-1, 1]) for (const k of [-1, 1]) for (const x of bays.slice(0, 3)) pillar(s * x, k * aisle, 0)
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4
    pillar(ring * Math.cos(a), ring * Math.sin(a), -a)
  }
  // Pilasters on the walls where the arches come down.
  for (const s of [-1, 1])
    for (const x of bays.slice(0, 3)) for (const k of [-1, 1]) {
      b.paint(0xd8d2c4, 'plaster')
      b.box(s * x, 0.42, k * (half - 0.2), 1.3, spring - 0.42, 0.4)
    }
}

function floor(b) {
  b.paint(0x8a8378, 'floor')
  const step = 1.5
  for (let x = -end; x < end - 1e-6; x += step)
    for (let z = -round; z < round - 1e-6; z += step) {
      const x1 = x + step, z1 = z + step
      const inside = (u, v) => (Math.abs(v) <= half + 0.01 && Math.abs(u) <= end) || Math.hypot(u, v) <= round + 0.4
      if (![[x, z], [x1, z], [x, z1], [x1, z1]].some(([u, v]) => inside(u, v))) continue
      b.quad([x, 0, z1], [x1, 0, z1], [x1, 0, z], [x, 0, z], [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0])
    }
}

function furniture(b) {
  const r = rng(5101)
  // Pews facing the choir, a few pushed askew.
  for (let i = 0; i < pews.rows; i++)
    for (const s of [-1, 1]) {
      const x = pewX(i), z = (s * (pews.from + pews.to)) / 2, w = pews.to - pews.from, tilt = r() < 0.15 ? (r() - 0.5) * 0.08 : 0
      b.paint(0x3a2618, 'wood')
      b.box(x + 0.02, 0.4, z, 0.42, 0.06, w, tilt)
      b.box(x - 0.2, 0.46, z, 0.06, 0.52, w, tilt)
      b.box(x - 0.26, 0.78, z, 0.12, 0.04, w, tilt)
      b.box(x + 0.02, 0, z, 0.36, 0.4, 0.06, tilt)
      for (const e of [-1, 1]) b.box(x - 0.02, 0, z + (e * w) / 2, 0.5, 1.02, 0.07, tilt)
      // Hymn books left behind, some on the floor.
      b.paint(r() < 0.5 ? 0x5d2420 : 0x23303b, 'cloth')
      for (let n = 0; n < 2; n++) if (r() < 0.45) b.box(x + (r() - 0.5) * 0.25, r() < 0.3 ? 0.005 : 0.46, z + (r() - 0.5) * w * 0.9, 0.15, 0.035, 0.21, r() * 3)
    }
  // Choir stalls with high carved backs.
  for (const s of [-1, 1])
    for (const [a, c] of stalls) {
      const x = (a + c) / 2, w = c - a, z = s * 7.15
      b.paint(0x2e1d12, 'wood')
      b.box(x, 0, z, w, 0.5, 1.3)
      b.box(x, 0.5, z + s * 0.55, w, 2.8, 0.2)
      b.box(x, 0.95, z - s * 0.55, w, 0.12, 0.2)
      b.box(x, 0, z - s * 0.58, w, 0.95, 0.14)
      b.box(x, 3.3, z + s * 0.35, w + 0.2, 0.3, 0.75)
      b.paint(0xa07a3c, 'gold')
      for (let u = a + 0.6; u < c - 0.3; u += 1.2) b.box(u, 1.4, z + s * 0.44, 0.75, 1.3, 0.03)
      b.box(x, 3.6, z + s * 0.35, w, 0.12, 0.5)
    }
  // The choir screen of wrought iron, gilded at the top.
  for (const [a, c] of screens) {
    const z = (a + c) / 2, w = c - a
    b.paint(0x1d1d1c, 'iron')
    for (let u = a + 0.08; u < c; u += 0.16) b.box(bays[0], 0, u, 0.035, 2.55, 0.035)
    for (const y of [0.1, 1.05, 2.5]) b.box(bays[0], y, z, 0.06, 0.06, w)
    b.paint(0xb58a46, 'gold')
    for (let u = a + 0.24; u < c; u += 0.48) b.box(bays[0], 2.55, u, 0.08, 0.32, 0.08, Math.PI / 4)
    b.box(bays[0], 2.85, z, 0.04, 0.05, w)
  }
  // Two gate leaves stand open towards the altar.
  b.paint(0x1d1d1c, 'iron')
  for (const s of [-1, 1]) for (let u = 0.1; u < 1.3; u += 0.16) b.box(bays[0] + u * 0.7, 0, s * (1.35 - u * 0.7), 0.035, 2.4, 0.035)
  // High altar with columns, a dark altarpiece and a gilded glory.
  b.paint(0x5b3a30, 'marble')
  b.box(45.2, 0, 0, 3.6, 0.16, 6.6)
  b.box(45.5, 0.16, 0, 3, 0.16, 6)
  b.box(44.3, 0.32, 0, 1.25, 1.0, 3.4)
  b.paint(0xd9d3c2, 'cloth')
  b.box(44.3, 1.32, 0, 1.35, 0.04, 3.5)
  b.paint(0xb58a46, 'gold')
  b.box(44.8, 1.36, 0, 0.6, 0.75, 0.7)
  for (const z of [-3, -1.9, 1.9, 3]) {
    b.paint(0x5b3a30, 'marble')
    b.tube(46.2, z, 0.32, 8.4, 0.3, 12)
    b.paint(0xb58a46, 'gold')
    b.box(46.2, 8.4, z, 0.8, 0.4, 0.8)
  }
  b.paint(0x5b3a30, 'marble')
  b.box(46.3, 8.8, 0, 1.2, 0.7, 7.2)
  b.paint(0x2a2420, 'fresco')
  b.box(46.85, 1.6, 0, 0.1, 6.6, 3.2)
  b.paint(0xb58a46, 'gold')
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    b.box(46.6, 11 + Math.sin(a) * 1.3, Math.cos(a) * 1.3, 0.06, 0.12, 1.6, a)
  }
  b.box(46.6, 10.4, 0, 0.2, 1.2, 1.2)
  // West gallery with the organ.
  b.paint(0x3a2618, 'wood')
  b.box(-44.3, 5.4, 0, 5.4, 0.45, 2 * half)
  b.paint(0xd8d2c4, 'plaster')
  b.box(-41.55, 5.85, 0, 0.25, 1.15, 2 * half - 0.4)
  b.paint(0xb58a46, 'gold')
  b.box(-41.5, 6.95, 0, 0.35, 0.12, 2 * half - 0.4)
  b.box(-41.45, 5.4, 0, 0.3, 0.2, 2 * half - 0.4)
  for (const [x, z] of columns) {
    b.paint(0x5b3a30, 'marble')
    b.tube(x, z, 0, 5.4, 0.32, 12)
  }
  const organ = (z, w, high) => {
    b.paint(0x2e1d12, 'wood')
    b.box(-45.4, 5.85, z, 2.2, high - 5.85, w)
    b.paint(0xa8aba6, 'tin')
    const n = Math.round(w / 0.24)
    for (let i = 0; i < n; i++) {
      const u = z - w / 2 + (i + 0.5) * (w / n), top = high - 1 - Math.abs(i - (n - 1) / 2) * 0.35
      b.tube(-44.2, u, 7.3, top, 0.085, 8)
      b.paint(0x1a1918, 'iron')
      b.box(-44.11, 7.6, u, 0.02, 0.18, 0.08)
      b.paint(0xa8aba6, 'tin')
    }
    b.paint(0xb58a46, 'gold')
    b.box(-44.3, high - 0.4, z, 1.0, 0.5, w + 0.2)
    b.box(-44.3, 6.9, z, 0.6, 0.4, w + 0.1)
  }
  organ(0, 3.2, 15.4)
  for (const s of [-1, 1]) {
    organ(s * 3.2, 2.4, 12.8)
    organ(s * 6.4, 2.6, 14.2)
  }
  // Confessionals along the aisles.
  for (const [x, z] of boxes) {
    const s = Math.sign(z)
    b.paint(0x2e1d12, 'wood')
    b.box(x, 0, z + s * 0.4, 2.7, 3.1, 0.55)
    for (const u of [-1.3, -0.45, 0.45, 1.3]) b.box(x + u, 0, z - s * 0.1, 0.1, 2.6, 1.2)
    b.box(x, 0, z - s * 0.62, 0.8, 2.3, 0.06)
    b.paint(0x4e1c1a, 'cloth')
    for (const u of [-0.88, 0.88]) b.box(x + u, 0.15, z - s * 0.66, 0.75, 2.2, 0.03)
    b.paint(0xa07a3c, 'gold')
    b.box(x, 3.1, z + s * 0.2, 1.4, 0.55, 0.3)
  }
  // Candle stands, the eternal light on its pedestal and the offertory box.
  for (const { x, z } of candles) {
    b.paint(0xa07a3c, 'gold')
    for (let i = 0; i < 3; i++) b.box(x + 0.16 * Math.cos(i * 2.1), 0, z + 0.16 * Math.sin(i * 2.1), 0.32, 0.05, 0.06, -i * 2.1)
    b.lathe(x, z, [[0.07, 0], [0.045, 0.12], [0.03, 0.2], [0.028, 1.05], [0.06, 1.12], [0.15, 1.16], [0.16, 1.19], [0.05, 1.2]], 10)
    b.paint(0xe8dfc8, 'wax')
    b.tube(x, z, 1.2, flameHeight - 0.06, 0.05, 10)
  }
  b.paint(0x5b3a30, 'marble')
  b.lathe(place.source.x, place.source.z, [[0.6, 0], [0.62, 0.2], [0.45, 0.3], [0.4, 0.9], [0.55, 1.0], [0.55, 1.08], [0.001, 1.08]], 18)
  b.paint(0x1d1d1c, 'iron')
  b.box(offertory[0], 0, offertory[1], 0.42, 1.0, 0.42, 0.3)
  // Pews dragged to the portal as a barricade, toppled on their sides.
  for (const [x, z, w, d] of barricade) {
    const along = w > d
    b.paint(0x3a2618, 'wood')
    b.box(x, 0, z, along ? w : 0.5, 0.42, along ? 0.42 : d, along ? 0.05 : 0.04)
    b.box(x + (along ? 0 : 0.25), 0.05, z + (along ? 0.25 : 0), along ? w : 0.06, 0.06, along ? 0.06 : d)
  }
  // Doors: the portal, the sacristy and the crypt.
  b.paint(0x241810, 'wood')
  b.box(place.door.x, 0, place.door.z - 0.25, 3.6, 4.8, 0.3)
  b.paint(0x5b3a30, 'marble')
  for (const s of [-1, 1]) b.box(place.door.x + s * 2, 0, place.door.z - 0.1, 0.4, 5.4, 0.5)
  b.box(place.door.x, 5.2, place.door.z - 0.1, 4.4, 0.5, 0.5)
  b.paint(0x241810, 'wood')
  b.box(end - 0.12, 0, place.sacristy.z, 0.2, 2.8, 1.6)
  b.paint(0x262321, 'iron')
  b.box(end - 0.12, 0, place.crypt.z, 0.24, 2.6, 1.5)
  b.paint(0x5b3a30, 'marble')
  for (const z of [place.sacristy.z, place.crypt.z]) {
    b.box(end - 0.2, 2.7, z, 0.4, 0.4, 2.2)
    for (const s of [-1, 1]) b.box(end - 0.2, 0, z + s * 0.95, 0.4, 2.7, 0.3)
  }
  // Fallen plaster and what people left behind when they hid here.
  for (let i = 0; i < 120; i++) {
    const x = (r() - 0.5) * 2 * end, z = (r() - 0.5) * 2 * half
    if (tall.solids.some(([u, v, w, d]) => Math.abs(x - u) < w / 2 + 0.3 && Math.abs(z - v) < d / 2 + 0.3)) continue
    b.paint(0xd9d3c6, 'plaster')
    b.box(x, 0, z, 0.05 + r() * 0.22, 0.02 + r() * 0.05, 0.05 + r() * 0.18, r() * 3)
  }
  const blanket = [[-12.5, -9.6, 0.4], [-14.2, 9.3, 2.1], [10.9, 8.2, 1.2], [-37.8, -10.4, 0.1], [14.8, -10.6, 2.6]]
  for (const [x, z, a] of blanket) {
    b.paint([0x4d4636, 0x37404a, 0x5a2e28][Math.floor(r() * 3)], 'cloth')
    b.box(x, 0, z, 1.9, 0.04, 1.3, a)
    b.box(x + 0.6 * Math.cos(a), 0.04, z - 0.6 * Math.sin(a), 0.5, 0.09, 0.9, a)
  }
}

// Light that each candle and the eternal light throw past the pillars, in a top view.
// The moon comes through the windows of the south wall.
export const moon = [-0.32, 0.78, 0.54]
export const box = { left: -end, top: -round, width: 2 * end, depth: 2 * round }
function shadows() {
  const res = 0.3, w = Math.ceil(box.width / res), h = Math.ceil(box.depth / res)
  const sources = [...candles, place.source]
  const blocks = tall.solids.filter(([x, z, a, c]) => a < 2.5 && c < 2.5)
  const blocked = (x0, z0, x1, z1) => {
    for (const [u, v, r] of tall.rounds) {
      const dx = x1 - x0, dz = z1 - z0, l = dx * dx + dz * dz
      const t = Math.max(0, Math.min(1, ((u - x0) * dx + (v - z0) * dz) / l))
      if ((x0 + dx * t - u) ** 2 + (z0 + dz * t - v) ** 2 < (r * 0.92) ** 2) return true
    }
    for (const [u, v, a, c] of blocks) {
      let lo = 0, hi = 1
      for (const [p, d, m, e] of [[x0, x1 - x0, u, a / 2], [z0, z1 - z0, v, c / 2]]) {
        if (Math.abs(d) < 1e-9) {
          if (Math.abs(p - m) > e) return false
          continue
        }
        let t0 = (m - e - p) / d, t1 = (m + e - p) / d
        if (t0 > t1) [t0, t1] = [t1, t0]
        lo = Math.max(lo, t0)
        hi = Math.min(hi, t1)
      }
      if (lo < hi && hi > 0.02 && lo < 0.98) return true
    }
    return false
  }
  const maps = [0, 1, 2].map(() => new Uint8Array(w * h * 4))
  const jitter = [[0, 0], [0.22, 0.1], [-0.12, 0.2], [-0.1, -0.22]]
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = box.left + (i + 0.5) * res, z = box.top + (j + 0.5) * res, o = (j * w + i) * 4
      sources.forEach((s, n) => {
        if (Math.hypot(s.x - x, s.z - z) > 34) return
        let seen = 0
        for (const [a, c] of jitter) seen += blocked(s.x + a, s.z + c, x, z) ? 0 : 1
        maps[n >> 2][o + (n & 3)] = (seen / jitter.length) * 255
      })
      // How far the moon reaches, until the plane of the south windows.
      const t = Math.max(0, (half + 0.3 - z) / moon[2]) * Math.hypot(moon[0], moon[2]) / Math.hypot(moon[0], moon[2])
      maps[2][o] = z < half && !blocked(x, z, x + moon[0] * t, Math.min(half + 0.2, z + moon[2] * t)) ? 255 : 0
    }
  // Darker where things stand on the floor.
  const contact = document.createElement('canvas')
  contact.width = w
  contact.height = h
  const c = contact.getContext('2d')
  c.fillStyle = '#fff'
  c.fillRect(0, 0, w, h)
  c.filter = 'blur(2px)'
  c.fillStyle = '#555'
  for (const [x, z, a, d] of [...tall.solids, ...barricade]) c.fillRect((x - a / 2 - box.left) / res, (z - d / 2 - box.top) / res, a / res, d / res)
  for (let i = 0; i < pews.rows; i++) for (const s of [-1, 1]) c.fillRect((pewX(i) - 0.3 - box.left) / res, ((s > 0 ? pews.from : -pews.to) - box.top) / res, 0.6 / res, (pews.to - pews.from) / res)
  for (const [u, v, rr] of tall.rounds) c.fillRect((u - rr - box.left) / res, (v - rr - box.top) / res, (2 * rr) / res, (2 * rr) / res)
  c.filter = 'blur(6px)'
  c.globalCompositeOperation = 'multiply'
  c.fillStyle = '#777'
  c.fillRect(0, 0, w, 1.4 / res)
  c.fillRect(0, h - 1.4 / res, w, 1.4 / res)
  const ao = c.getImageData(0, 0, w, h).data
  for (let i = 0; i < w * h; i++) maps[2][i * 4 + 1] = ao[i * 4]
  return maps.map((data) => {
    const t = new T.DataTexture(data, w, h)
    t.magFilter = t.minFilter = T.LinearFilter
    t.needsUpdate = true
    return t
  })
}

const vertexShader = `
attribute float kind;
varying vec3 p, N, tint;
varying float m;
void main(){
  p = position;
  N = normal;
  tint = color;
  m = kind;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}`
const fragmentShader = `
uniform float time, torch, warm;
uniform vec4 lamp[10];
uniform vec3 hue[10];
uniform vec4 bounds;
uniform vec3 moonDir;
uniform sampler2D grain, vis0, vis1, vis2;
varying vec3 p, N, tint;
varying float m;
float grit(vec2 u){ return texture2D(grain, u).r; }
float fbm(vec2 u){ return .5*grit(u)+.25*grit(u*2.03+.17)+.125*grit(u*4.1+.31)+.0625*grit(u*8.3+.7); }
float seam(vec2 u, float w){
  vec2 f = abs(fract(u) - .5);
  vec2 s = smoothstep(vec2(.5 - w) - fwidth(u), vec2(.5 - w) + fwidth(u), f);
  return max(s.x, s.y);
}
// A heaven of dark clouds, saints only as shapes, with a gilded frame.
vec3 fresco(vec2 q, float r){
  vec2 w = q + .35*vec2(fbm(q*.6+3.1), fbm(q*.6+7.7)) - .17;
  float cloud = fbm(w*1.3);
  vec3 sky = mix(vec3(.34,.33,.36), vec3(.55,.47,.36), smoothstep(.2, .9, r));
  vec3 c = mix(sky, vec3(.62,.52,.42), smoothstep(.45,.62,cloud));
  float figure = smoothstep(.58,.66,fbm(w*3.1+11.)) * smoothstep(.95,.4,r);
  c = mix(c, vec3(.36,.2,.14), figure*.75);
  c = mix(c, vec3(.48,.16,.1), smoothstep(.64,.7,fbm(w*2.2+4.))*.6);
  return c * (.85 + .3*grit(q*9.));
}
void main(){
  int k = int(m + .5);
  vec3 n = normalize(N);
  vec3 view = normalize(cameraPosition - p);
  if (dot(n, view) < 0.) n = -n;
  vec2 u = abs(n.y) > .6 ? p.xz : vec2(abs(n.x) > .6 ? p.z : p.x, p.y);
  float g0 = grit(u*.37) - .5, dirt = fbm(u*.09) - .5;
  vec3 col = tint;
  float gloss = .04, shine = 24.;
  vec3 emit = vec3(0.);
  if (k == 1 || k == 2 || k == 8) {
    // Plaster with rising damp, soot above every candle and water from the roof.
    col *= .92 + .25*dirt + .12*g0;
    float damp = smoothstep(.0, .5, fbm(vec2(u.x*.14, 0.)) * 1.6 - p.y*.55);
    col = mix(col, col*vec3(.55,.52,.38), damp*.8);
    float leak = smoothstep(.62,.8, fbm(vec2(u.x*.32, p.y*.02)));
    col *= 1. - .35*leak*smoothstep(4., 14., p.y);
  }
  if (k == 2) {
    // Rocaille in malachite green, with a little gold.
    vec2 q = u*vec2(1.9, 1.9);
    float curl = fbm(q + vec2(fbm(q*1.7), fbm(q*1.7+5.)));
    float shell = smoothstep(.5,.56,curl) - smoothstep(.62,.7,curl);
    col = mix(col, vec3(.3,.47,.4)*(.8+.4*g0), smoothstep(.44,.5,curl));
    col = mix(col, vec3(.72,.55,.27), shell*.7);
    gloss = .08;
  }
  if (k == 8) {
    vec3 paint = col;
    float a = abs(p.x);
    if (a < 19.5) {
      float r = length(p.xz);
      if (r < 10.3 && p.y > 15.4) {
        vec2 q = p.xz/8.8;
        float d = length(q);
        vec3 f = fresco(q*2.4 + vec2(0., time*.0), d);
        paint = d < 1. ? f : d < 1.05 ? vec3(.7,.53,.25) : mix(paint, vec3(.3,.47,.4), smoothstep(.55,.6, fbm(q*7.)));
        if (d < .1) paint = vec3(.05,.07,.09);
      }
    } else {
      float mid = 24. + 9.*clamp(floor((a - 19.5)/9.), 0., 2.);
      float dx = a - mid;
      vec2 q = abs(p.z) < 7.6 ? vec2(dx/3.5, p.z/5.6) : vec2(dx/2.4, (abs(p.z)-10.3)/1.6);
      float d = length(q);
      vec3 f = fresco(q*1.6 + vec2(mid*.13, sign(p.z)*1.7), d);
      paint = d < 1. ? f : d < 1.06 ? vec3(.7,.53,.25) : d < 1.4 ? mix(paint, vec3(.3,.47,.4), smoothstep(.52,.58, fbm(q*6.+mid))) : paint;
    }
    col = paint * (.9 + .2*g0);
  }
  if (k == 3) {
    // Diagonal slabs of sandstone and grey marble, worn and wet.
    vec2 q = mat2(.7071,-.7071,.7071,.7071) * p.xz / 1.05;
    vec2 cell = floor(q);
    float alt = mod(cell.x + cell.y, 2.);
    col = mix(vec3(.47,.44,.4), vec3(.29,.29,.29), alt) * (.86 + .3*grit(cell*.37) + .22*g0);
    col *= 1. - .55*seam(q, .012);
    float wet = smoothstep(.5,.62, fbm(p.xz*.05) + .12*grit(p.xz*.4));
    col *= 1. - .45*wet;
    gloss = .12 + .5*wet + .15*alt;
    shine = 40.;
  }
  if (k == 4) {
    col *= .7 + .6*grit(vec2(u.x*.6, u.y*7.)) + .2*dirt;
    gloss = .1;
  }
  if (k == 5) {
    // Leaded diamonds, grimy and partly broken, lit from outside by the night.
    vec2 q = mat2(.7071,-.7071,.7071,.7071) * u / .28;
    float lead = seam(q, .06);
    float broken = step(.86, grit(floor(q)*.13));
    vec3 night = vec3(.06,.085,.12) * (.6 + .8*smoothstep(3., 11., p.y)) * (.75 + .5*grit(q*.1));
    emit = night * (1. - .8*lead) * (1. - broken) * (.7 + .6*fbm(u*.3));
    col = vec3(.02);
  }
  if (k == 6) { col *= .8 + .45*g0 + .3*dirt; gloss = .55; shine = 30.; }
  if (k == 7) { col *= .75 + .2*g0 - .3*smoothstep(.55,.7,fbm(u*vec2(4.,.2))); gloss = .5; shine = 40.; }
  if (k == 9) { gloss = .3; }
  if (k == 10) {
    float vein = smoothstep(.0,.06, abs(fbm(u*.8 + fbm(u*2.)*.6) - .5));
    col *= .65 + .5*vein + .15*g0;
    gloss = .4; shine = 50.;
  }
  if (k == 11) col *= .8 + .3*g0;
  if (k == 12) { col *= .9 + .1*g0; }

  // Light: candles, the eternal light, the crypt and the taper.
  vec2 at = (p.xz + n.xz*.35 - bounds.xy) / bounds.zw;
  vec4 v0 = texture2D(vis0, at), v1 = texture2D(vis1, at), v2 = texture2D(vis2, at);
  float seen[10];
  seen[0]=v0.r; seen[1]=v0.g; seen[2]=v0.b; seen[3]=v0.a; seen[4]=v1.r; seen[5]=v1.g; seen[6]=v1.b; seen[7]=v1.a; seen[8]=1.; seen[9]=1.;
  vec3 light = vec3(0.), spec = vec3(0.);
  for (int i = 0; i < 10; i++) {
    vec4 l = lamp[i];
    if (l.w <= 0.) continue;
    vec3 d = l.xyz - p;
    float r2 = dot(d, d);
    vec3 dir = d * inversesqrt(r2);
    float fall = l.w / (1. + .16*r2 + .004*r2*r2);
    float wrap = max(dot(n, dir), 0.)*.85 + .15;
    vec3 c = hue[i] * fall * seen[i];
    light += c * wrap;
    spec += c * pow(max(dot(reflect(-dir, n), view), 0.), shine);
  }
  // Moonlight through the south windows, cut by the lead and the pillars.
  float moon = 0.;
  if (moonDir.z > 0.) {
    float t = (13.3 - p.z) / moonDir.z;
    vec3 hit = p + moonDir * t;
    float bay = abs(hit.x);
    float mid = bay < 19.5 ? (bay < 3.5 ? 0. : 7.4) : 24. + 9.*clamp(floor((bay-19.5)/9.+.0), 0., 2.);
    float halfw = bay < 19.5 ? (bay < 3.5 ? 1.6 : 1.05) : 1.35;
    float sill = bay < 3.5 ? 5.6 : 4.3, top = (bay < 3.5 ? 10.6 : 9.2) + sqrt(max(0., halfw*halfw - (bay-mid)*(bay-mid)));
    float inside = step(abs(bay - mid), halfw) * step(sill, hit.y) * step(hit.y, top) * step(0., t);
    vec2 q = mat2(.7071,-.7071,.7071,.7071) * hit.xy / .28;
    moon = inside * (1. - .8*seam(q, .07)) * v2.r * (.75 + .5*fbm(hit.xy*.5)) * max(dot(n, moonDir), 0.);
  }
  float ao = mix(1., v2.g, smoothstep(1.4, 0., p.y));
  vec3 ambient = vec3(.016,.022,.034) * (.8 + .2*n.y) + warm * vec3(.07,.048,.026) * (.6 + .4*smoothstep(-1., 1., -n.y)) * (1. + .4*smoothstep(4., 20., p.y));
  // The torch of the player.
  vec3 beam = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  float dist = length(p - cameraPosition);
  float cone = dot(-view, beam);
  float flash = torch * smoothstep(.85, .993, cone) * (1.1 + .5*smoothstep(.977, .999, cone)) * max(0., dot(n, view)) / (.5 + dist*dist*.03);
  vec3 rgb = col * ((ambient + light) * ao + vec3(.42,.52,.7)*moon*.55 + vec3(1., .86, .64)*flash) + gloss * spec * ao + emit;
  float haze = 1. - exp(-dist*dist*.00042);
  rgb = mix(rgb, vec3(.012,.016,.022) + warm*vec3(.03,.02,.01), haze);
  gl_FragColor = vec4(rgb, 1.);
  #include <colorspace_fragment>
}`

export function churchInterior() {
  const scene = new T.Scene()
  // Figures keep their place in the city, the church has a frame of its own.
  const stage = group(scene)
  stage.rotation.y = -church.angle
  const anchor = churchXY(0, 0)
  stage.position.set(anchor.x, -churchFloor, anchor.z)
  scene.background = new T.Color(0x05080b)
  const uniforms = {
    time: { value: 0 },
    torch: { value: 0 },
    warm: { value: 0 },
    lamp: { value: Array.from({ length: 10 }, () => new T.Vector4()) },
    hue: { value: Array.from({ length: 10 }, () => new T.Color()) },
    bounds: { value: new T.Vector4(box.left, box.top, box.width, box.depth) },
    moonDir: { value: new T.Vector3(...moon).normalize() },
    grain: { value: null },
    vis0: { value: null },
    vis1: { value: null },
    vis2: { value: null },
  }
  let built = null
  function load() {
    if (built) return built
    const b = builder()
    floor(b)
    shell(b)
    ceiling(b)
    arches(b)
    pillars(b)
    furniture(b)
    const geometry = b.geometry()
    uniforms.grain.value = interiorNoise()
    ;[uniforms.vis0.value, uniforms.vis1.value, uniforms.vis2.value] = shadows()
    const material = new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms, vertexColors: true, side: T.DoubleSide })
    const mesh = new T.Mesh(geometry, material)
    mesh.frustumCulled = false
    scene.add(mesh)
    return (built = { mesh, triangles: geometry.attributes.position.count / 3 })
  }
  function render(renderer, camera, player, t) {
    load()
    uniforms.time.value = t
    uniforms.torch.value = player.lamp ? 1 : 0
    const at = churchXY(camera.position.x, camera.position.z)
    camera.position.set(at.x, camera.position.y - churchFloor, at.z)
    camera.rotation.y -= church.angle
    camera.updateMatrixWorld()
    renderer.render(scene, camera)
  }
  return { load, render, scene, stage, uniforms }
}
