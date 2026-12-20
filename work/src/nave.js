import * as T from 'three'
import { gallery, sanctuary, pulpit, pew, capital, frame, rotunda, finial } from './rococo.js'
import { group, rng, photo } from './utils.js'
import { interiorNoise } from './school.js'
import {
  barricade, boxes, candles, church, churchFloor, churchXY, flameHeight, hall, offertory, pewX, pews, place, screens, stalls, tall,
} from './cathedralPlan.js'

// The inside of the cathedral after the surveyed shell: nave, rotunda and choir
// under one vault, at 1:1. One merged mesh with its own light: seven candles,
// the eternal light, the cold glow below the crypt door and the player's taper.
const { half, end, round, ring, aisle, bays } = hall
const spring = 11, flat = 0.79, dome = { r: 10.4, base: 15.6, rise: 10 }
const kinds = { plaster: 1, stucco: 2, floor: 3, wood: 4, glass: 5, gold: 6, tin: 7, fresco: 8, iron: 9, marble: 10, cloth: 11, wax: 12, stone: 13, organ: 14, pulpit: 15, altar: 16, relief: 17, rib: 18, panel: 19, oak: 20, sconce: 21, decor: 22 }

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
    // Texture coordinates for reliefs share the unused colour channels.
    if (typeof color === 'function') tint = color
    else {
      c.set(color)
      tint = [c.r, c.g, c.b]
    }
    k = kinds[kind]
  }
  function vert(p, n) {
    pos.push(p[0], p[1], p[2])
    nor.push(n[0], n[1], n[2])
    col.push(...(typeof tint === "function" ? tint(p) : tint))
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
    const belowArch = openings.some(e => e.top + e.w/2 > spring - .55 && Math.abs(m-e.s) < e.w/2 + .34)
    if (!belowArch && ha > spring + 0.2 && hc > spring + 0.2) {
      b.paint(0xaca49a, 'plaster')
      b.quad([a.x, spring - 0.55, a.z], [c.x, spring - 0.55, c.z], [fx, spring - 0.2, fz], [ex, spring - 0.2, ez])
      b.paint(0xeadecc, 'plaster')
      b.quad([ex, spring - 0.2, ez], [fx, spring - 0.2, fz], [fx, spring + 0.05, fz], [ex, spring + 0.05, ez])
      b.paint(0xd8d2c4, 'plaster')
      b.quad([ex, spring + 0.05, ez], [fx, spring + 0.05, fz], [c.x, spring + 0.25, c.z], [a.x, spring + 0.25, a.z])
    }
  }
  for (const o of openings) frame(b, at, o)
}

function shell(b) {
  // The long walls with the windows of nave and choir, then the bulge of the rotunda.
  const windows = (xs) => xs.map((x) => ({ x, w: 2.7, sill: 4.3, top: 9.2 }))
  for (const s of [-1, 1]) {
    const path = [[-end, s * half], [-bays[0], s * half]]
    const cut = Math.sqrt(round * round - half * half)
    path.push([-cut, s * half])
    for (let i = 1; i < 40; i++) {
      const from = Math.atan2(s * half, -cut), to = Math.atan2(s * half, cut)
      const angle = from + ((to - from) * i) / 40
      path.push([round * Math.cos(angle), round * Math.sin(angle)])
    }
    path.push([cut, s * half], [bays[0], s * half], [end, s * half])
    if (s > 0) path.reverse()
    // Arc length of the path to every window.
    const lengths = [0]
    for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
    // Measure from the outward-facing start of each wall. Project onto the
    // segment: all three windows per straight side used to snap to its ends.
    const along = (x) => {
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1][0], d = path[i][0] - a
        const t = (x - a) / d
        if (t >= 0 && t <= 1) return lengths[i - 1] + t * (lengths[i] - lengths[i - 1])
      }
      throw new Error('Fenster ausserhalb der Kirchenwand')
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
  b.paint(0xebdfce, 'plaster')
  b.lathe(0,0,[[10.4,14.62],[10.21,14.69],[10.2,14.84],[10.08,14.91],[10.08,15.11],[10.41,15.18]],96)
  b.paint(0x86aa95, 'stucco')
  b.tube(0,0,14.88,15.12,10.056,96)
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
      const across = (dx) => pts((z) => [X + dx, spring + flat * Math.sqrt(Math.max(0, 57.75 - z * z)), z], -aisle, aisle, 48)
      b.paint(0xe1dbcc, 'plaster')
      b.band(across(0), [1, 0, 0], 1.53, .36)
      b.paint(0xb88046, 'rib')
      b.band(across(0), [1, 0, 0], .85, .41)
      for (const edge of [-1, 1]) {
        b.paint(0xd8a45a, 'gold')
        b.band(across(edge * .452), [1, 0, 0], .053, .46)
        b.paint(0xf2ebde, 'plaster')
        b.band(across(edge * .578), [1, 0, 0], .16, .49)
      }
      // Stucco cartouche over the centre of each arch.
      b.paint((p) => [(363 + (p[0] - X) * 21) / 960, (384 + p[2] * 38) / 768, 1], 'panel')
      const crest = (i, side) => {
        const z = i * .13
        return [X + side * (.81 - .38*z*z), spring + flat * Math.sqrt(57.75 - z*z) - .53, z]
      }
      for (let i = -8; i < 8; i++) b.quad(crest(i,-1), crest(i,1), crest(i+1,1), crest(i+1,-1))
      b.paint(0xe4dfd5,'plaster')
      for (const k of [-1, 1]) b.band(pts((z) => [X, spring + flat * Math.sqrt(Math.max(0, 7.29 - (Math.abs(z) - 10.3) ** 2)), z], k * aisle, k * half, 14), [1, 0, 0], 1.1, 0.45)
    }
  // Arcades along the nave and the choir.
  for (const s of [-1, 1])
    for (const k of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const a = bays[i], c = bays[i + 1], m = (a + c) / 2
        b.paint(0xe7decf, 'plaster')
        b.band(pts((x) => [s * x, spring + flat * Math.sqrt(Math.max(0, 20.25 - (x - m) ** 2)), k * aisle], a, c, 18), [0, 0, 1], 1.1, 0.5)
      }
  b.paint(0x8fa596, 'stucco')
  // Ring of arches around the dome, and ribs out to the wall.
  for (let i = 0; i < 8; i++) {
    const a0 = ((i + 0.5) * Math.PI) / 4, a1 = ((i + 1.5) * Math.PI) / 4
    b.band(pts((a) => [ring * Math.cos(a), around(ring, a), ring * Math.sin(a)], a0, a1, 20), [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)], 1.2, 0.55)
    const e = edge(a0)
    b.band(pts((r) => [r * Math.cos(a0), around(r, a0), r * Math.sin(a0)], ring, e, 12), [-Math.sin(a0), 0, Math.cos(a0)], 0.9, 0.35)
  }
}

function pillars(b) {
  const pillar = (x, z, rot) => capital(b, x, z, rot)
  for (const s of [-1, 1]) for (const k of [-1, 1]) for (const x of bays.slice(0, 3)) pillar(s * x, k * aisle, 0)
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4
    pillar(ring * Math.cos(a), ring * Math.sin(a), -a)
  }
  // Pilasters on the walls where the arches come down.
  for (const s of [-1, 1])
    for (const x of bays.slice(0, 3)) for (const k of [-1, 1]) {
      b.paint(0xd8d2c4, 'plaster')
      const pilaster = (y,w,h,d) => b.box(s*x,y,k*(half-d/2),w,h,d)
      pilaster(.42,1.3,spring-.42,.4)
      pilaster(.42,.88,9.04,.48)
      b.paint(0xa39b90, 'marble')
      pilaster(.41,1.43,.68,.53)
      pilaster(1.09,1.52,.103,.57)
      b.paint(0xe6dfd4,'plaster')
      pilaster(9.24,1.54,.18,.62)
      b.paint(p=>[(146+(p[0]-s*x)*116)/1920,(146-(p[1]-9.42)*128)/1280,1],'decor')
      const face=(dir,y,d,w)=>[s*x+dir*w,y,k*(half-d)]
      b.quad(face(-1,9.42,.48,.68),face(1,9.42,.48,.68),face(1,10.16,.71,.86),face(-1,10.16,.71,.86))
      b.paint(0xeae4da,'plaster')
      pilaster(10.15,1.85,.18,.79)
      pilaster(10.33,1.74,.25,.67)
      pilaster(10.58,2,.23,.82)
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
      pew(b, x, z, w, tilt, i % 4 === 0 ? 0x734223 : 0x85502a)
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
  sanctuary(b)
  gallery(b)
  // Confessionals along the aisles.
  for (const [x, z] of boxes) {
    const s = Math.sign(z)
    b.paint(0x2e1d12, 'wood')
    b.box(x, 0, z + s * 0.4, 2.7, 3.1, 0.55)
    for (const u of [-1.3, -0.45, 0.45, 1.3]) b.box(x + u, 0, z - s * 0.1, 0.1, 2.6, 1.2)
    b.box(x, 0, z - s * 0.62, 0.8, 2.3, 0.06)
    finial(b,x,z,s)
    b.paint(0x173f31, 'cloth')
    for (const u of [-.88,.88]) {
      const fold = (i,y) => [x+u+(i/32-.5)*.771, y, z-s*(.652+.041*Math.cos(i*1.24))]
      for(let i=0;i<32;i++) b.quad(fold(i,.13),fold(i+1,.13),fold(i+1,2.5),fold(i,2.5))
    }
    b.paint(0x714222, 'wood')
    for (const u of [-1.3, -.45, .45, 1.3]) {
      b.lathe(x+u,z-s*.7,[[.106,0],[.106,.2],[.071,.29],[.06,2.2],[.115,2.31],[.096,2.55]],10)
    }
    b.box(x,2.48,z,2.81,.37,1.41)
    b.box(x,2.85,z,2.94,.11,1.52)
    for (const y of [.23,.99,2.22]) b.box(x,y,z-s*.683,.78,.07,.081)
    b.paint(0xa07a3c, 'gold')
    b.box(x,2.73,z-s*.71,2.8,.035,.026)
    for(let j=-4;j<=4;j++) b.box(x+j*.076,1.09,z-s*.659,.018,1.12,.025)
    b.box(x,2.96,z, .056,.67,.065)
    b.box(x,3.37,z,.38,.062,.061)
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
  b.box(place.door.x, 0, place.door.z + 0.11, 3.6, 5.21, 0.3)
  b.paint(0x5b3a30, 'marble')
  for (const s of [-1, 1]) b.box(place.door.x + s * 2, 0, place.door.z + 0.16, 0.4, 5.4, 0.5)
  b.box(place.door.x, 5.2, place.door.z + 0.16, 4.4, 0.5, 0.5)
  for (const side of [-1,1]) {
    b.paint(0x664026,'wood')
    for (const y of [.27,1.77,3.27]) b.box(.89*side,y,place.door.z+.27,1.42,1.26,.08)
    b.paint(0xd7ac5e,'gold')
    b.box(.19*side,1.22,place.door.z+.33,.059,.36,.069)
  }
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
uniform float time, torch, warm, gloom;
uniform vec4 lamp[10];
uniform vec3 hue[10];
uniform vec4 bounds;
uniform vec3 moonDir;
uniform sampler2D grain, vis0, vis1, vis2;
uniform sampler2D vaults, cupola, decor, pipes, pulpit, retable, chancelA, chancelB, chancelC;
varying vec3 p, N, tint;
varying float m;
float grit(vec2 u){ return texture2D(grain, u).r; }
float fbm(vec2 u){ return .5*grit(u)+.25*grit(u*2.03+.17)+.125*grit(u*4.1+.31)+.0625*grit(u*8.3+.7); }
float seam(vec2 u, float w){
  vec2 f = abs(fract(u) - .5);
  vec2 s = smoothstep(vec2(.5 - w) - fwidth(u), vec2(.5 - w) + fwidth(u), f);
  return max(s.x, s.y);
}
// A separate rectification for each of the three painted sails. Edge
// control points follow the curved green frames in the source photograph.
vec3 painting(){
  float a = abs(p.x);
  if (a < 19.5) {
    float r = length(p.xz);
    if (r < 10.41 && p.y > 15.55) {
      // Equidistant radial mapping avoids stretching the rim of the dome.
      float rho = atan(r, max(.001,p.y-15.6)) * .63662;
      vec2 xy = p.xz * (rho/max(.001,r));
      return texture2D(cupola, vec2(.502,.5) + xy * vec2(.283,.378)).rgb;
    }
    // Eight smaller fields on the pendentives outside the drum.
    float angle = atan(p.z,p.x);
    float f = fract(angle * 1.27323954 + .5) - .5;
    float rim = max(17.6, min(19.5/max(.001,abs(cos(angle))),13./max(.001,abs(sin(angle)))));
    float y = clamp((r-10.4)/(rim-10.4),0.,1.);
    vec2 uv = vec2(.501+.259*f, .165-.159*y);
    vec3 flank = texture2D(vaults,uv).rgb;
    return mix(flank, vec3(.38,.48,.39), smoothstep(.39,.5,abs(f)));
  }
  float j = clamp(floor((a-19.5)/9.),0.,2.);
  float x = j>1.5 ? (a-37.5)/4.75-1. : clamp((a-24.-j*9.)/4.5,-1.,1.);
  float z = p.z/7.6;
  if (abs(z)>1.) {
    vec2 uv = vec2(.496+x*.142, .152-.143*(abs(p.z)-7.6)/5.4);
    if (z>0.) uv.y = 1.-uv.y;
    return texture2D(vaults,uv).rgb;
  }
  if (p.x < 0.) {
    float bow = z*z;
    float l = 822.+53.*bow, c = 619.+25.*bow, b = 359.-24.*bow, e = 118.-62.*bow;
    float u = j<.5 ? mix(l,c,x*.5+.5) : j<1.5 ? mix(c,b,x*.5+.5) : mix(b,e,x*.5+.5);
    float v = 384.+z*(206.+31.*x*x-16.*j);
    return texture2D(vaults, vec2(u,v)/vec2(960.,768.)).rgb;
  }
  vec2 uv=vec2(.493+.419*z, .501-.369*x);
  if (j < .5) return texture2D(chancelA,uv).rgb;
  if (j < 1.5) return texture2D(chancelB,uv).rgb;
  uv.y = .476-.315*x;
  return texture2D(chancelC,uv).rgb;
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
    float damp = smoothstep(.0, .5, fbm(vec2(u.x*.011,p.y*.003)) * 1.1 - p.y*.47);
    col = mix(col, col*vec3(.55,.52,.38), damp*.8);
    float leak = smoothstep(.62,.8, fbm(vec2(u.x*.32, p.y*.02)));
    col *= 1. - .35*leak*smoothstep(4., 14., p.y);
  }
  if (k == 2) {
    col *= .89 + .46*dirt + .24*g0;
    gloss = .12;
  }
  if (k == 8) {
    col = painting() * (1.06 + .28*g0 + .32*dirt);
    gloss = .012;
  }
  if((k>=14 && k<=17) || k==19 || k==22) {
    if (k==14 || k==17) col = texture2D(pipes,tint.xy).rgb;
    if (k==15) col = texture2D(pulpit,tint.xy).rgb;
    if (k==16) col = texture2D(retable,tint.xy).rgb;
    if (k==19) col = texture2D(vaults,tint.xy).rgb;
    if (k==22) col = texture2D(decor,tint.xy).rgb;
    col *= 1. + .18*g0 + .17*dirt;
    gloss = k==17 || k==19 ? .05 : .26;
    shine = 52.;
  }
  if (k==18) {
    float arc = atan(p.z, (p.y-11.)/.79);
    vec2 q = vec2(p.x,arc*6.5);
    float bead = sin(29.*(q.x+q.y))*sin(29.*(q.x-q.y));
    col = mix(vec3(.32,.133,.066),vec3(.85,.62,.27),smoothstep(.36,.57,abs(bead)));
    gloss = .14;
  }
  if (k==3) {
    // Dark, lengthwise flagstones and brass-edged, worn thresholds.
    bool path = abs(p.z)<1.15 && p.x< -18.;
    vec2 q = path ? vec2(p.x*.83,p.z/1.15) : p.xz/vec2(1.26,.88);
    vec2 cell = floor(q);
    float alt = mod(cell.x + cell.y, 2.);
    col = (path?vec3(.137,.154,.168):mix(vec3(.31,.29,.263),vec3(.245,.238,.224),alt));
    col *= .87+.21*grit(cell*.378)+.26*g0+.2*dirt;
    col *= 1.-.48*seam(q,.006);
    float wet = smoothstep(.48,.66, fbm(p.xz*.05) + .096*grit(p.xz*.4));
    col *= 1.-.36*wet;
    gloss = .11 + .38*wet + .08*alt;
    shine = 40.;
  }
  if (k==4 || k==20) {
    // Long fibres follow the seat rails; end panels have vertical figure.
    vec2 q = k==20 ? vec2(p.z,abs(n.y)>.6?p.x:p.y) : vec2(p.y,abs(n.z)>.6?p.x:p.z);
    float wav = grit(q*vec2(.009,.023))*.004 + dirt*.014;
    float grainLine = grit(vec2(.036*q.x,(q.y+wav)*.39));
    col *= .67+.77*grainLine+.32*dirt+.132*g0;
    if(k==20 && p.y>.46 && p.y<1.01) {
      float edge = smoothstep(.81,.95,p.y) + .37*smoothstep(.69,.739,p.y);
      col *= (.72+.5*edge) * (.9+.14*grit(q*vec2(.006,.082)));
    }
    col *= .74+.26*smoothstep(.01,.46,p.y);
    gloss = .21;
    shine = 42.;
  }
  if (k == 5) {
    // Uneven diamond panes lit by the moon.
    vec2 q = mat2(.7071,-.7071,.7071,.7071) * u / .28;
    float lead = seam(q,.028);
    float pane = .64+.53*grit(floor(q)*.13);
    vec3 night = vec3(.26,.425,.655) * (1.36-.62*smoothstep(5.,11.,p.y));
    emit = night * (1.-.68*lead) * pane * (.76+.54*fbm(u*.032));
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
  if (k == 21) emit = vec3(1.45,.89,.38)*(.93+.1*g0);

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
  float ao = mix(1., v2.g, 1.-smoothstep(.03, 1.4, p.y));
  float high = smoothstep(6.,16.,p.y);
  float side = abs(p.z);
  float bayX = abs(p.x);
  float along = (bayX-24.)/9.;
  float pier = abs(fract(along+.5)-.5)*9.;
  float wall = bayX<11.7 ? sqrt(max(0.,309.76-p.x*p.x)) : 13.;
  float spread = bayX<19.5 ? abs(mod(bayX+3.7,7.4)-3.7) : pier;
  // Diffuse pools below the windows. Leave the candle-lit centre darker.
  float spill = 1./(1.+.19*spread*spread+.049*pow(max(0.,wall-side),2.)+.05*(p.y-6.6)*(p.y-6.6));
  float edge = max(0.,dot(n,normalize(vec3(.38,.42,sign(p.z)*1.))));
  float sky = (.52+.48*edge)*spill;
  float occlusion = 1.-.46*exp(-abs(p.y-10.1)*2.)-.38*exp(-p.y*2.);
  if(k==1) {
    occlusion *= .65+.35*smoothstep(.0,.72,abs(p.y-9.22));
    occlusion *= .66+.34*smoothstep(.0,.28,abs(p.y-.84));
  }
  float shape = .66+.34*dot(n,normalize(vec3(-.66,.52,.71)));
  vec3 ambient = vec3(.032,.046,.068)*shape + vec3(.44,.6,.85)*sky*(.4+.62*shape);
  ambient += vec3(.162,.153,.135)*high*(.75+.25*sin(.74*p.x+1.));
  ambient += warm*vec3(.098,.062,.028)*(.76-.24*n.y);
  ambient *= occlusion;
  if(k==8) ambient += vec3(.157,.127,.079);
  if(k==14 || k==15 || k==16 || k==17 || k==19 || k==22) {
    ambient += (k==15 ? vec3(.31,.218,.125) : vec3(.26,.208,.151))*(.45+.55*shape);
  }
  // The nearest wall light in each bay, occluded by its own pier.
  float nearPier = clamp(floor((bayX-15.)/9.),0.,2.)*9.+19.5;
  if (!(nearPier<20. && p.x<0. && p.z<0.)) {
    vec3 ray = vec3(sign(p.x)*nearPier,3.75,sign(p.z)*6.31)-p;
    float d2 = dot(ray,ray);
    vec3 dir = ray*inversesqrt(max(.001,d2));
    vec3 glow = vec3(.69,.356,.116) / (.44+.34*d2+.045*d2*d2);
    glow *= 1.-smoothstep(6.61,7.58,side);
    light += glow * (.17+.83*max(0.,dot(n,dir)));
    spec += glow * pow(max(0.,dot(reflect(-dir,n),view)),shine);
  }
  // Reflections of the two ranks of tall lights in metal and varnish.
  vec3 reflected = reflect(-view,n);
  float gleam = pow(max(0.,abs(reflected.z)),9.)*.58 + pow(abs(reflected.x),20.)*.23;
  if (k==6 || k==7 || k==14 || k==15 || k==16) {
    spec += vec3(.73,.62,.4)*gleam*(.24+col.r)*(.7+.3*grit(p.xy*.2));
  }
  if (k==20 || k==4) {
    float worn = smoothstep(.16,.95,p.y);
    spec += vec3(.3,.224,.135)*(gleam+.57*max(0.,n.y))*worn;
    ambient += vec3(.117,.066,.032)*(.72+.28*n.y);
    if (k==20) ambient *= .65+.56*worn+.54*max(0.,n.y);
  }
  if (k==3) {
    // Shadow of each pew, with softened edges along the aisle.
    float row = clamp(floor((p.x - ${pews.first})/${pews.step}+.5),0.,${pews.rows-1}.);
    float delta = abs(p.x-(${pews.first}+row*${pews.step}));
    float under = smoothstep(${pews.from}-.28,${pews.from}+.13,side)*(1.-smoothstep(${pews.to.toFixed(2)}-.12,${pews.to.toFixed(2)}+.28,side));
    ao *= 1.-under*(1.-smoothstep(.18,.85,delta))*.85;
    float border = 1.-smoothstep(.016,.033,abs(side-1.087));
    if(p.x< -20.6 && p.x> -40.8) col = mix(col,vec3(.42,.284,.14),border);
    vec3 d = reflected;
    float rz = max(abs(d.z),.001);
    float len = (wall-sign(d.z)*p.z)/rz;
    vec2 hit = vec2(p.x+d.x*len,d.y*len);
    float mx = abs(hit.x);
    float dx = mx < 19.5 ? abs(mod(mx+3.7,7.4)-3.7) : abs(mod(mx-1.5,9.)-4.5);
    float glint = (1.-smoothstep(.95,2.05,dx))*smoothstep(3.,5.,hit.y)*(1.-smoothstep(9.,12.,hit.y));
    spec += vec3(.176,.255,.36)*glint*(.72+.45*g0);
    spec += vec3(.065,.084,.12)*pow(1.-abs(view.y),4.);
  }
  // Distant pools of light beneath the loft and above the high altar.
  ambient += vec3(.29,.154,.064)/(1.+.23*dot(p-vec3(-45.,3.,0.),p-vec3(-45.,3.,0.)));
  ambient += vec3(.39,.21,.083)/(1.+.055*dot(p-vec3(43.,5.,0.),p-vec3(43.,5.,0.)));
  // The torch of the player.
  vec3 beam = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  float dist = length(p - cameraPosition);
  float cone = dot(-view, beam);
  float flash = torch * smoothstep(.85, .993, cone) * (1.1 + .5*smoothstep(.977, .999, cone)) * max(0., dot(n, view)) / (.5 + dist*dist*.03);
  // gloom: every candle out, only the moon through clouds and the torch remain.
  float dim = 1. - .8*gloom;
  vec3 rgb = col * ((ambient + light) * ao * dim + vec3(.42,.52,.7)*moon*.55*(1. - .6*gloom) + vec3(1., .86, .64)*flash) + (gloss * spec * ao + emit) * dim;
  float haze = 1. - exp(-dist*dist*.000096);
  rgb = mix(rgb, vec3(.021,.031,.046) + warm*vec3(.022,.013,.006), haze);
  gl_FragColor = vec4(rgb, 1.);
  #include <colorspace_fragment>
}`

// Wikimedia Commons originals, authors and terms in the pause menu.
const artNames = ['vaults','cupola','decor','pipes','pulpit','retable','chancelA','chancelB','chancelC']
export async function churchArt() {
  const maps = await Promise.all(artNames.map((name) => photo(name)))
  return Object.fromEntries(artNames.map((name, i) => [name, { value: maps[i] }]))
}
export function churchInterior(paintings) {
  const scene = new T.Scene()
  // Figures keep their place in the city, the church has a frame of its own.
  const stage = group(scene)
  stage.rotation.y = -church.angle
  const anchor = churchXY(0, 0)
  stage.position.set(anchor.x, -churchFloor, anchor.z)
  scene.background = new T.Color(0x05080b)
  const uniforms = {
    ...paintings,
    time: { value: 0 },
    torch: { value: 0 },
    warm: { value: 0 },
    gloom: { value: 0 },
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
    rotunda(b)
    furniture(b)
    pulpit(b)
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
