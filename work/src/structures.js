import * as T from 'three'
import { shell } from './shell.js'
import { canvas, asTexture, matte, rng } from './utils.js'

// Everything below and beside a deck: vaults, trusses, girders, piers, roofs.
const size = { stone: 6, concrete: 9, steel: 3, wood: 2.6 }
function stains(c, r, n, tones, w, h) {
  for (let i = 0; i < n; i++) {
    const x = r() * 512, y = r() * 512, l = h * (0.3 + r())
    const g = c.createLinearGradient(0, y, 0, y + l), tone = tones[Math.floor(r() * tones.length)]
    g.addColorStop(0, `rgba(${tone},${0.1 + r() * 0.3})`)
    g.addColorStop(1, `rgba(${tone},0)`)
    c.fillStyle = g
    const b = w * (0.3 + r())
    for (const dx of [0, -512]) for (const dy of [0, -512]) {
      c.save(); c.translate(dx, dy); c.fillRect(x, y, b, l); c.restore()
    }
  }
}
const painters = {
  stone(c, r) {
    c.fillStyle = '#3a3833'
    c.fillRect(0, 0, 512, 512)
    let y = 0
    while (y < 512) {
      const h = Math.min(512 - y, 26 + Math.floor(r() * 20)), off = r() * 60
      for (let x = -off; x < 512 - off - 8;) {
        const w = 34 + r() * 62, v = 138 + r() * 62
        for (const d of [0, 512]) {
          c.fillStyle = `rgb(${v},${v * 0.96},${v * 0.87})`
          c.fillRect(x + d + 2, y + 2, w - 4, h - 4)
          c.fillStyle = `rgba(255,250,230,${0.04 + r() * 0.08})`
          c.fillRect(x + d + 3, y + 3, w - 7, 3)
          c.fillStyle = 'rgba(0,0,0,.2)'
          c.fillRect(x + d + 3, y + h - 7, w - 6, 4)
        }
        x += w
      }
      y += h
    }
    stains(c, r, 70, ['18,22,17', '34,46,24', '12,12,13'], 46, 260)
  },
  concrete(c, r) {
    c.fillStyle = '#a4a49c'
    c.fillRect(0, 0, 512, 512)
    for (let x = 0; x < 512; x += 16) {
      c.fillStyle = `rgba(${r() > 0.5 ? '255,255,250' : '20,24,26'},${0.02 + r() * 0.06})`
      c.fillRect(x, 0, 15, 512)
      c.fillStyle = 'rgba(30,32,32,.14)'
      c.fillRect(x + 15, 0, 1, 512)
    }
    for (const y of [0, 170, 341]) { c.fillStyle = 'rgba(20,22,22,.4)'; c.fillRect(0, y, 512, 2) }
    stains(c, r, 60, ['22,25,24', '26,36,20', '74,38,16'], 34, 300)
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(20,20,20,${r() * 0.3})`; c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2) }
  },
  steel(c, r) {
    c.fillStyle = '#6d7069'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 900; i++) {
      const v = r()
      c.fillStyle = `rgba(${90 + v * 60},${42 + v * 30},${20 + v * 14},${0.1 + r() * 0.35})`
      c.beginPath()
      c.ellipse(r() * 512, r() * 512, 2 + r() * 22, 2 + r() * 14, r() * 3, 0, 6.3)
      c.fill()
    }
    stains(c, r, 60, ['70,30,12', '20,18,17'], 20, 200)
  },
  wood(c, r) {
    for (let x = 0; x < 512; x += 64) {
      const v = 112 + r() * 40
      c.fillStyle = `rgb(${v},${v * 0.84},${v * 0.68})`
      c.fillRect(x, 0, 64, 512)
      for (let i = 0; i < 46; i++) {
        c.fillStyle = `rgba(${r() > 0.6 ? '190,170,140' : '18,12,8'},${r() * 0.2})`
        c.fillRect(x + r() * 62, r() * 400 - 60, 1 + r() * 2, 60 + r() * 300)
      }
      c.fillStyle = '#0f0c0a'
      c.fillRect(x, 0, 3, 512)
    }
    stains(c, r, 40, ['10,12,9', '28,36,18'], 60, 260)
  },
}
let cache
export function claddings(wear = (m) => m) {
  if (cache) return cache
  cache = {}
  for (const [name, paint] of Object.entries(painters)) {
    let map = null
    if (typeof document !== 'undefined') {
      const c = canvas(512)
      paint(c, rng(4471 + name.length))
      map = asTexture(c)
      map.wrapS = map.wrapT = T.RepeatWrapping
    }
    const m = matte(0xffffff, { map, vertexColors: true, side: T.DoubleSide, emissive: 0x0a0d10 })
    // Only the steel takes the rust and scuffs of the street furniture.
    cache[name] = name === 'steel' ? wear(m) : m
  }
  return cache
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }
export function yard() {
  const sheets = {}
  function face(kind, pts, hint, hex = 0xffffff, shades = 1) {
    const s = (sheets[kind] ||= shell())
    const n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))), k = 1 / size[kind]
    const l = Math.hypot(n[0], n[2])
    const uv = Math.abs(n[1]) > 0.75 || l < 1e-4
      ? pts.map((p) => [p[0] * k, p[2] * k])
      : pts.map((p) => [((p[2] * n[0] - p[0] * n[2]) / l) * k, p[1] * k])
    s.face(pts, hint, hex, shades, uv)
  }
  // Two matching rings of four corners, joined by their sides.
  function hull(kind, low, top, hex, foot = 1, caps = true) {
    const all = [...low, ...top], mid = [0, 1, 2].map((i) => all.reduce((s, p) => s + p[i], 0) / 8)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, q = [low[i], low[j], top[j], top[i]]
      face(kind, q, sub([0, 1, 2].map((n) => q.reduce((s, p) => s + p[n], 0) / 4), mid), hex, [foot, foot, 1, 1])
    }
    if (!caps) return
    face(kind, top, sub(top[0].map((_, n) => top.reduce((s, p) => s + p[n], 0) / 4), mid), hex)
    face(kind, low, sub(low[0].map((_, n) => low.reduce((s, p) => s + p[n], 0) / 4), mid), hex, foot)
  }
  function bar(kind, a, b, w, h, hex, caps = false) {
    const d = unit(sub(b, a)), side = unit(Math.abs(d[1]) > 0.98 ? [1, 0, 0] : cross(d, [0, 1, 0])), up = cross(side, d)
    const ring = (p) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => p.map((v, n) => v + (side[n] * i * w + up[n] * j * h) / 2))
    hull(kind, ring(a), ring(b), hex, 1, caps)
  }
  function meshes(root) {
    const mats = claddings()
    for (const [kind, s] of Object.entries(sheets)) {
      const g = s.geometry()
      if (!g) continue
      const m = new T.Mesh(g, mats[kind])
      m.castShadow = m.receiveShadow = true
      root.add(m)
    }
  }
  return { face, hull, bar, meshes, get size() { return Object.values(sheets).reduce((n, s) => n + s.size, 0) } }
}

// Chainage along a deck outline. Curved decks get their centre from sections.
export function alignment(points, plane, given = null) {
  let a, b
  if (given) {
    a = { x: given.a[0], z: given.a[1] }
    b = { x: given.b[0], z: given.b[1] }
  } else {
    let best = -1, p, q
    for (const u of points) for (const v of points) {
      const d = (u.x - v.x) ** 2 + (u.z - v.z) ** 2
      if (d > best) [best, p, q] = [d, u, v]
    }
    const l = Math.sqrt(best), ux = (q.x - p.x) / l, uz = (q.z - p.z) / l
    const mean = (end) => {
      const near = points.filter((v) => {
        const t = (v.x - p.x) * ux + (v.z - p.z) * uz
        return end ? t > l - Math.max(3, l * 0.06) : t < Math.max(3, l * 0.06)
      })
      return { x: near.reduce((s, v) => s + v.x, 0) / near.length, z: near.reduce((s, v) => s + v.z, 0) / near.length }
    }
    a = mean(false)
    b = mean(true)
  }
  const l = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l
  const local = points.map((p) => [(p.x - a.x) * ux + (p.z - a.z) * uz, (p.z - a.z) * ux - (p.x - a.x) * uz])
  const from = Math.min(...local.map((p) => p[0])), to = Math.max(...local.map((p) => p[0]))
  const n = Math.max(2, Math.ceil((to - from) / 3)), rows = []
  for (let i = 0; i <= n; i++) {
    const s = from + 0.05 + ((to - from - 0.1) * i) / n, hits = []
    local.forEach((p, j) => {
      const q = local[(j + 1) % local.length]
      if (p[0] > s !== q[0] > s) hits.push(p[1] + ((q[1] - p[1]) * (s - p[0])) / (q[0] - p[0]))
    })
    rows.push(hits.length > 1 ? [Math.min(...hits), Math.max(...hits)] : [0, 0])
  }
  const middle = rows.map((r) => r[1] - r[0]).sort((p, q) => p - q)[rows.length >> 1]
  // Skew abutments shorten the outermost sections.
  const good = rows.map((r) => r[1] - r[0] > middle * 0.72)
  rows.forEach((r, i) => {
    if (good[i]) return
    let k = -1
    for (let d = 1; d <= n && k < 0; d++) k = good[i - d] ? i - d : good[i + d] ? i + d : -1
    if (k >= 0) rows[i] = rows[k]
  })
  const section = (s) => {
    const t = Math.min(n, Math.max(0, ((s - from) / (to - from)) * n)), i = Math.min(n - 1, Math.floor(t)), f = t - i
    const lo = rows[i][0] * (1 - f) + rows[i + 1][0] * f, hi = rows[i][1] * (1 - f) + rows[i + 1][1] * f
    return { c: (lo + hi) / 2, w: hi - lo }
  }
  const level = (x, z) => -(plane.normal.x * x + plane.normal.z * z + plane.constant) / plane.normal.y
  function at(s, t = 0) {
    const c = section(s).c + t
    return [a.x + ux * s - uz * c, a.z + uz * s + ux * c]
  }
  const y = (s) => level(...at(s))
  const project = (x, z) => ({ s: (x - a.x) * ux + (z - a.z) * uz, t: (z - a.z) * ux - (x - a.x) * uz })
  return { from, to, ux, uz, at, y, section, project, length: to - from, width: middle }
}

const tone = { stone: 0xd8d2c2, sand: 0xc2bda0, ring: 0xf0e9d6, concrete: 0xd6d6cc, pale: 0xe6e5da, steel: 0xb9bdb4, rust: 0xa9907c, wood: 0xc2ab8e, dark: 0x4a4038 }
// `free(x, z)` is 0 where a pier may stand, higher where it would block a way.
export function support(line, style, { ground, free, slab }) {
  const kit = yard(), blocks = [], lights = []
  const { at, y, section, ux, uz } = line
  // Side strips can run on past the carriageway. Nothing may bear up the gap between them.
  const bare = (s) => style.over && [-0.15, 0, 0.15].some((t) => !style.over(...at(s, t * line.width)))
  let end = style.end ?? line.to, start = line.from
  for (let k = 0; k < 50 && !style.end && bare(end - 0.5); k++) end -= 0.5
  for (let k = 0; k < 50 && !style.end && bare(start + 0.5); k++) start += 0.5
  const p3 = (s, t, h) => { const [x, z] = at(s, t); return [x, h, z] }
  const lowest = (s, hs, ht) => Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([i, j]) => ground(...at(s + i * hs, j * ht))))
  const ringAt = (s, hs, ht, h, c = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => p3(s + i * hs, c + j * ht, h))
  function pier(kind, s, hs, ht, top, hex, { batter = 0.012, c = 0, cap = 0, low = null } = {}) {
    const base = low ?? lowest(s, hs, ht + Math.abs(c)) - 1.2, h = top - base
    if (h < 0.5) return
    const g = Math.min(2.4, h * batter)
    kit.hull(kind, ringAt(s, hs + g, ht + g, base, c), ringAt(s, hs, ht, top, c), hex, 0.5)
    if (cap) kit.hull(kind, ringAt(s, hs + cap, ht + cap, top - cap * 1.6, c), ringAt(s, hs + cap, ht + cap, top, c), hex, 0.8)
    if (low !== null) return
    const [x, z] = at(s, c)
    blocks.push({ x, z, hs: hs + g, ht: ht + g, top })
  }
  // Solid masonry with open vaults. `power` 2 is a circle, above that a basket arch.
  function arcade(from, to, bays, { kind = 'stone', hex = tone.stone, wide = 1, thick = 4, ratio = 0.9, power = 2, crown = 1.3, ring = tone.ring, close = [true, true] }) {
    const pitch = (to - from) / bays
    const half = (s) => (section(s).w / 2) * wide
    const springs = []
    for (let i = 0; i < bays; i++) {
      const a = from + i * pitch + (i || close[0] ? thick / 2 : 0), b = from + (i + 1) * pitch - (i < bays - 1 || close[1] ? thick / 2 : 0)
      const mid = (a + b) / 2, r = (b - a) / 2
      const rise = r * ratio, top = y(mid) - slab - crown, spring = top - rise
      springs.push(spring)
      const n = 18, pts = []
      for (let k = 0; k <= n; k++) {
        const u = -Math.cos((Math.PI * k) / n)
        const curve = (scale) => [mid + u * r * scale, spring + rise * scale * (1 - Math.abs(u) ** power) ** (1 / power)]
        pts.push([curve(1), curve((r + 0.95) / r)])
      }
      for (let k = 0; k < n; k++) {
        const [[s0, h0], [u0, g0]] = pts[k], [[s1, h1], [u1, g1]] = pts[k + 1]
        const w0 = half(s0), w1 = half(s1)
        const shade = 0.34 + (0.3 * Math.abs(k - n / 2)) / n
        kit.face(kind, [p3(s0, -w0, h0), p3(s1, -w1, h1), p3(s1, w1, h1), p3(s0, w0, h0)], [ux * (mid - s0), -1, uz * (mid - s0)], hex, shade)
        for (const d of [-1, 1]) {
          const out = [-uz * d, 0, ux * d]
          kit.face(kind, [p3(s0, d * w0, h0), p3(s1, d * w1, h1), p3(s1, d * w1, y(s1) - slab), p3(s0, d * w0, y(s0) - slab)], out, hex, [0.8, 0.8, 1, 1])
          const o = 0.07
          kit.face(kind, [p3(s0, d * (w0 + o), h0), p3(s1, d * (w1 + o), h1), p3(u1, d * (w1 + o), Math.min(g1, y(u1) - slab)), p3(u0, d * (w0 + o), Math.min(g0, y(u0) - slab))], out, ring, 1)
        }
      }
    }
    for (let i = 0; i <= bays; i++) {
      const s = from + i * pitch
      if ((i === 0 && !close[0]) || (i === bays && !close[1])) continue
      const spring = Math.min(springs[i - 1] ?? Infinity, springs[i] ?? Infinity), w = half(s)
      const outer = i === 0 || i === bays
      pier(kind, s, thick / 2, w, outer ? y(s) - slab : spring, hex, { batter: 0.02 })
      if (!outer) {
        pier(kind, s, thick / 2, w, y(s) - slab, hex, { low: spring - 0.1, batter: 0 })
        kit.hull(kind, ringAt(s, thick / 2 + 0.3, w + 0.3, spring - 0.5), ringAt(s, thick / 2 + 0.3, w + 0.3, spring), ring)
      }
    }
    // Projecting course below the parapet.
    for (let s = from; s < to - 0.1; s += 8) {
      const e = Math.min(to, s + 8)
      for (const d of [-1, 1]) kit.bar(kind, p3(s, d * (half(s) + 0.12), y(s) - slab - 0.25), p3(e, d * (half(e) + 0.12), y(e) - slab - 0.25), 0.5, 0.5, ring)
    }
  }
  function girder(from, to, depth, share, kind, hex, beams = 1) {
    for (let s = from; s < to - 0.1; s += 12) {
      const e = Math.min(to, s + 12)
      for (let i = 0; i < beams; i++) {
        const low = [], top = []
        for (const [q, d] of [[s, -1], [e, -1], [e, 1], [s, 1]]) {
          const w = (section(q).w * share) / 2 / beams, c = ((i + 0.5) / beams - 0.5) * section(q).w * (beams > 1 ? 0.86 : 1)
          top.push(p3(q, c + d * w, y(q) - slab + 0.02))
          low.push(p3(q, c + d * w * (beams > 1 ? 1 : 0.84), y(q) - slab - depth))
        }
        kit.hull(kind, low, top, hex, 0.62)
      }
    }
  }
  // Walls or columns where nothing passes underneath.
  function stands(from, to, pitch, depth, hex = tone.concrete) {
    const n = Math.max(1, Math.round((to - from) / pitch)), step = (to - from) / n
    for (let i = 1; i < n; i++) {
      const s0 = from + i * step
      let best = null
      for (const d of [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10]) {
        if (Math.abs(d) > step * 0.4) break
        const s = s0 + d, w = section(s).w * 0.3
        const cost = Math.max(...[-1, -0.5, 0, 0.5, 1].flatMap((t) => [-0.6, 0.6].map((q) => free(...at(s + q, t * w))))) + Math.abs(d) * 0.01
        if (!best || cost < best.cost) best = { s, cost }
      }
      if (best.cost >= 2) continue
      const w = section(best.s).w, top = y(best.s) - slab - depth
      if (top - lowest(best.s, 0.6, w * 0.3) < 1.4) continue
      if (w < 16) {
        const tall = top - lowest(best.s, 0.6, w * 0.3) > 22
        pier('concrete', best.s, tall ? 1.15 : 0.5, w * 0.27, top, hex, { batter: tall ? 0.01 : 0 })
        kit.hull('concrete', ringAt(best.s, 0.75, w * 0.29, top - 0.9), ringAt(best.s, 0.95, w * 0.42, top + 0.05), hex, 0.75)
      } else {
        const count = Math.round(w / 6.5)
        for (let k = 0; k < count; k++) pier('concrete', best.s, 0.5, 0.5, top, hex, { batter: 0, c: ((k + 0.5) / count - 0.5) * w * 0.86 })
        kit.hull('concrete', ringAt(best.s, 0.7, w * 0.45, top - 0.8), ringAt(best.s, 0.7, w * 0.45, top + 0.05), hex, 0.75)
      }
    }
  }
  // Two lattice walls below the deck. The lower chord follows `depth(s)`.
  function truss(from, to, panels, wide, depth, hex, w = 0.34) {
    const step = (to - from) / panels, top = (s) => y(s) - slab - w / 2
    for (let i = 0; i <= panels; i++) {
      const s = from + i * step, e = s + step, low = top(s) - depth(s)
      for (const d of [-wide, wide]) {
        kit.bar('steel', p3(s, d, top(s)), p3(s, d, low), w * 0.6, w * 0.6, hex)
        if (i === panels) continue
        const below = top(e) - depth(e)
        kit.bar('steel', p3(s, d, top(s)), p3(e, d, top(e)), w, w, hex)
        kit.bar('steel', p3(s, d, low), p3(e, d, below), w, w, hex)
        kit.bar('steel', i < panels / 2 ? p3(s, d, top(s)) : p3(s, d, low), i < panels / 2 ? p3(e, d, below) : p3(e, d, top(e)), w * 0.62, w * 0.62, hex)
      }
      kit.bar('steel', p3(s, -wide, low), p3(s, wide, low), w * 0.5, w * 0.5, hex)
      kit.bar('steel', p3(s, -wide, top(s)), p3(s, wide, top(s)), w * 0.7, w * 0.7, hex)
      if (i < panels) kit.bar('steel', p3(s, i % 2 ? -wide : wide, low), p3(e, i % 2 ? wide : -wide, top(e) - depth(e)), w * 0.4, w * 0.4, hex)
    }
  }
  function tower(s, top, ht, hex) {
    const base = lowest(s, 2.4, ht * 2) - 0.4, h = top - base
    if (h < 3) return
    const spread = (v) => ((top - v) / h) * h * 0.035
    const leg = (v, i, j) => p3(s + i * (1.1 + spread(v)), j * (ht + spread(v) * 1.2), v)
    const rows = Math.max(1, Math.round(h / 7))
    kit.hull('concrete', ringAt(s, 2.2 + spread(base), ht + 1.2 + spread(base) * 1.2, base - 1.5), ringAt(s, 1.9 + spread(base), ht + 0.9 + spread(base) * 1.2, base + 1.1), tone.concrete, 0.6)
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    for (let k = 0; k < rows; k++) {
      const a = base + (h * k) / rows, b = base + (h * (k + 1)) / rows
      corners.forEach(([i, j], n) => {
        const [u, v] = corners[(n + 1) % 4]
        kit.bar('steel', leg(a, i, j), leg(b, i, j), 0.36, 0.36, hex)
        kit.bar('steel', leg(a, i, j), leg(b, u, v), 0.16, 0.16, hex)
        kit.bar('steel', leg(b, i, j), leg(a, u, v), 0.16, 0.16, hex)
        kit.bar('steel', leg(b, i, j), leg(b, u, v), 0.2, 0.2, hex)
      })
    }
    const [x, z] = at(s)
    blocks.push({ x, z, hs: 2.2 + spread(base), ht: ht + 1.2 + spread(base) * 1.2, top: base + 2.4 })
  }
  function roof(from, to) {
    const w = line.width / 2, n = Math.max(2, Math.round((to - from) / 3.2)), step = (to - from) / n
    const ridge = style.ridge || 5.1, eave = Math.min(3.3, ridge - 1.9)
    for (let i = 0; i < n; i++) {
      const s = from + i * step, e = s + step, a = y(s), b = y(e)
      for (const d of [-1, 1]) {
        const t = d * (w + 0.06), out = [-uz * d, 0, ux * d]
        // Boarding up to the breast, a dark gap and the eaves beam above.
        const gone = (i * 7 + (d > 0 ? 3 : 0)) % 11 === 4
        const lip = gone ? 0.45 : 1.45
        kit.hull('wood', [p3(s, t - d * 0.05, a - 0.7), p3(e, t - d * 0.05, b - 0.7), p3(e, t + d * 0.05, b - 0.7), p3(s, t + d * 0.05, a - 0.7)], [p3(s, t - d * 0.05, a + lip), p3(e, t - d * 0.05, b + lip), p3(e, t + d * 0.05, b + lip), p3(s, t + d * 0.05, a + lip)], tone.wood, 0.6)
        kit.bar('wood', p3(s, t, a - 0.3), p3(s, t, a + eave), 0.24, 0.24, tone.dark)
        kit.bar('wood', p3(s, t, a + eave), p3(e, t, b + eave), 0.26, 0.3, tone.dark)
        kit.bar('wood', p3(i % 2 ? s : e, t, (i % 2 ? a : b) + 0.2), p3(i % 2 ? e : s, t, (i % 2 ? b : a) + eave), 0.17, 0.17, tone.dark)
        const low = d * (w + 0.85)
        const quad = (h) => [p3(s - (i ? 0 : 0.7), low, a + eave - 0.42 + h), p3(e + (i === n - 1 ? 0.7 : 0), low, b + eave - 0.42 + h), p3(e + (i === n - 1 ? 0.7 : 0), 0, b + ridge + h), p3(s - (i ? 0 : 0.7), 0, a + ridge + h)]
        if ((i * 5 + (d > 0 ? 2 : 0)) % 13 !== 6) kit.face('wood', quad(0.1), [out[0], 1.5, out[2]], 0x8c7768, [0.62, 0.62, 1, 1])
        kit.face('wood', quad(0), [-out[0], -1.5, -out[2]], tone.dark, 0.6)
        kit.bar('wood', p3(s, d * (w + 0.7), a + eave - 0.4), p3(s, 0, a + ridge - 0.05), 0.15, 0.18, tone.dark)
      }
      kit.bar('wood', p3(s, -w, a + eave), p3(s, w, a + eave), 0.2, 0.24, tone.dark)
    }
    // Gable boards and a lantern that has not burned out yet.
    for (const [s, d] of [[from, -1], [to, 1]]) {
      const h = y(s)
      kit.face('wood', [p3(s, -w - 0.3, h + eave), p3(s, w + 0.3, h + eave), p3(s, 0, h + ridge)], [ux * d, 0, uz * d], tone.wood)
      kit.bar('wood', p3(s, -w, h + eave), p3(s, w, h + eave), 0.3, 0.34, tone.dark)
    }
    const s = (line.from + line.to) / 2, p = p3(s, 0.4, y(s) + 2.55)
    kit.bar('steel', p3(s, 0.4, y(s) + 2.95), p, 0.02, 0.02, tone.rust)
    kit.bar('steel', p, [p[0], p[1] - 0.26, p[2]], 0.15, 0.15, 0xffb45e, true)
    lights.push({ position: [p[0], p[1] - 0.32, p[2]], level: 9, tint: 0xffa04a, flame: true })
    girder(from, to, 0.75, 0.9, 'wood', tone.dark)
  }
  function cables(from, to) {
    const w = line.width / 2 + 0.12, span = to - from, tall = 4.7
    for (const s of [from, to]) {
      const h = y(s)
      for (const d of [-1, 1]) {
        kit.bar('steel', p3(s, d * w, ground(...at(s, d * w)) - 0.8), p3(s, d * w, h + tall), 0.26, 0.26, tone.rust, true)
        const back = s === from ? -1 : 1, g = at(s + back * 8, d * w)
        kit.bar('steel', p3(s, d * w, h + tall), [g[0], ground(...g) - 0.3, g[1]], 0.06, 0.06, tone.dark)
        kit.hull('concrete', ringAt(s + back * 8, 0.6, 0.45, ground(...g) - 0.6, d * w), ringAt(s + back * 8, 0.5, 0.35, ground(...g) + 0.5, d * w), tone.concrete)
      }
      kit.bar('steel', p3(s, -w, h + tall - 0.2), p3(s, w, h + tall - 0.2), 0.16, 0.2, tone.rust)
      kit.bar('steel', p3(s, -w, h + 2.6), p3(s, w, h + tall - 0.4), 0.07, 0.07, tone.rust)
    }
    const n = Math.round(span / 1.8), sag = (s) => { const u = (2 * (s - from)) / span - 1; return y(s) + 1.15 + (tall - 1.15) * u * u }
    for (let i = 0; i < n; i++) {
      const s = from + (span * i) / n, e = from + (span * (i + 1)) / n
      for (const d of [-w, w]) {
        kit.bar('steel', p3(s, d, sag(s)), p3(e, d, sag(e)), 0.07, 0.07, tone.dark)
        if (i && (i * 7 + (d > 0 ? 2 : 0)) % 19) kit.bar('steel', p3(s, d, sag(s)), p3(s, d, y(s) - 0.15), 0.022, 0.022, tone.steel)
        kit.bar('steel', p3(s, d, y(s) - 0.14), p3(e, d, y(e) - 0.14), 0.1, 0.16, tone.rust)
      }
      kit.bar('steel', p3(s, -w, y(s) - 0.2), p3(s, w, y(s) - 0.2), 0.08, 0.1, tone.rust)
    }
  }
  // Deck and parapets beyond the municipal boundary, seen but never walked on.
  function onward() {
    const from = line.to, kind = style.type === 'covered' ? 'wood' : 'concrete'
    for (let s = from; s < end - 0.1; s += 12) {
      const e = Math.min(end, s + 12), w = line.width / 2
      const ring = (h) => [p3(s, -w, y(s) + h), p3(e, -w, y(e) + h), p3(e, w, y(e) + h), p3(s, w, y(s) + h)]
      kit.hull(kind, ring(-slab), ring(0), tone.concrete, 0.6)
      if (style.type === 'covered') continue
      for (const d of [-w, w]) {
        for (const h of [0.6, 1.12]) kit.bar('steel', p3(s, d, y(s) + h), p3(e, d, y(e) + h), 0.08, 0.09, tone.steel)
        for (let q = s; q < e; q += 3) kit.bar('steel', p3(q, d, y(q)), p3(q, d, y(q) + 1.12), 0.08, 0.08, tone.steel)
      }
    }
  }
  function barricade() {
    const s = line.to - 0.5, w = line.width / 2, h = y(s)
    for (const d of [-0.8, 0, 0.8]) kit.bar('wood', p3(s, d * w, h), p3(s, d * w, h + 1.9), 0.11, 0.11, tone.dark)
    for (let k = 0; k < 4; k++) {
      const tilt = [0.06, -0.1, 0.05, 0.16][k], v = h + 0.4 + k * 0.44, n = 8
      for (let i = 0; i < n; i++) {
        const u = -w + 0.1 + ((2 * w - 0.2) * i) / n, e = u + (2 * w - 0.2) / n
        kit.bar('wood', p3(s - 0.08, u, v + tilt * (u / w)), p3(s - 0.08, e, v + tilt * (e / w)), 0.05, 0.2, k === 2 ? (i % 2 ? 0xd9d4c6 : 0xa8291d) : tone.wood, i === n - 1)
      }
    }
    for (const d of w > 3 ? [-0.5, 0.45] : []) kit.hull('concrete', ringAt(s - 1.2, 0.34, w * 0.36, h, d * w), ringAt(s - 1.2, 0.16, w * 0.36, h + 0.82, d * w), tone.pale, 0.7)
    const p = p3(s - 0.2, w * 0.72, h + 2)
    kit.bar('steel', p, [p[0], p[1] + 0.2, p[2]], 0.18, 0.18, 0xffa030, true)
    lights.push({ position: [p[0], p[1] + 0.12, p[2]], level: 13, tint: 0xff7a12, blink: true })
  }

  const { type } = style
  if (type === 'stone') arcade(start + 1, end - 1, 5, { thick: 6.4, ratio: 0.86, power: 2.35, crown: 1.9 })
  else if (type === 'sandstone') {
    // Two vaults of 26.4 m across the water, solid wings on both banks.
    const mid = 70, span = 26.4, thick = 5.4
    arcade(mid - span - thick, mid + span + thick, 2, { hex: tone.sand, thick, ratio: 0.8, crown: 1.7 })
    for (const [a, b] of [[start, mid - span - thick], [mid + span + thick, end]]) {
      const n = Math.ceil((b - a) / 5)
      for (let i = 0; i < n; i++) {
        const s = a + ((b - a) * i) / n, e = a + ((b - a) * (i + 1)) / n, w = line.width / 2
        const g = Math.min(lowest(s, 0.1, w), lowest(e, 0.1, w)) - 1
        const ring = (h0, h1) => [p3(s, -w, h0), p3(e, -w, h1), p3(e, w, h1), p3(s, w, h0)]
        kit.hull('stone', ring(g, g), ring(y(s) - slab, y(e) - slab), tone.sand, 0.55)
        const [x, z] = at((s + e) / 2)
        blocks.push({ x, z, hs: (e - s) / 2, ht: w, top: y(s) - slab })
      }
    }
  } else if (type === 'concreteArch') {
    const { main, span } = style, r = span / 2, w = line.width * 0.36
    const crown = y(main) - slab - 1.5, foot = Math.min(lowest(main - r, 2, w), lowest(main + r, 2, w)) + 3.5, rise = crown - foot
    const rib = (u) => foot + rise * (1 - u * u), deep = (u) => 1.7 + 1.9 * u * u, n = 26
    for (let i = 0; i < n; i++) {
      const a = (2 * i) / n - 1, b = (2 * (i + 1)) / n - 1
      const ring = (u, d) => [p3(main + a * r, -w, rib(a) - d * deep(a)), p3(main + b * r, -w, rib(b) - d * deep(b)), p3(main + b * r, w, rib(b) - d * deep(b)), p3(main + a * r, w, rib(a) - d * deep(a))]
      kit.hull('concrete', ring(a, 1), ring(a, 0), tone.pale, 0.62)
    }
    for (const s of [main - r, main + r]) pier('concrete', s, 4.2, w + 1.6, foot + 1, tone.concrete, { batter: 0.03 })
    for (let k = -5; k <= 5; k++) {
      const u = k / 5.5, s = main + u * r, top = y(s) - slab
      if (top - rib(u) > 1.2) for (const c of [-0.62, 0.62]) pier('concrete', s, 0.42, w * 0.3, top, tone.pale, { batter: 0, c: c * w, low: rib(u) - 0.4 })
    }
    girder(start + 1, end - 1, 1.5, 0.66, 'concrete', tone.concrete, 2)
    for (const [a, b] of [[start, main - r], [main + r, end]]) {
      const count = Math.round((b - a) / 19)
      for (let i = 0; i <= count; i++) {
        const s = a + ((b - a) * i) / count
        if (s < start + 6 || s > end - 6) continue
        if (lowest(s, 0.6, w) > y(s) - slab - 3) continue
        const main2 = i === 0 || i === count
        for (const c of [-0.62, 0.62]) pier('concrete', s, main2 ? 1.3 : 0.55, w * (main2 ? 0.42 : 0.3), y(s) - slab - 1.4, tone.concrete, { batter: 0.006, c: c * w })
        kit.hull('concrete', ringAt(s, 0.7, w, y(s) - slab - 2.5), ringAt(s, 0.7, w, y(s) - slab - 1.4), tone.concrete, 0.7)
      }
    }
  } else if (type === 'box') {
    girder(start + 1, end - 1, style.depth, 0.5, 'concrete', tone.concrete)
    stands(start, end, style.pitch, style.depth)
  } else if (type === 'sob') {
    const a = 113, b = 233, wide = line.width / 2 - 0.25
    const brick = { thick: 3.6, ratio: 1, crown: 1.1, wide: 1.06 }
    arcade(start, a - 1.5, 4, { ...brick, close: [true, false] })
    arcade(b + 1.5, end, 5, { ...brick, close: [false, true] })
    for (const s of [a, b]) {
      pier('stone', s, 3.4, wide + 1.5, y(s) - slab - 5.2, tone.stone, { batter: 0.03, cap: 0.45 })
      const d = s === a ? -1 : 1
      pier('stone', s + d * 1.9, 1.5, wide + 0.9, y(s) - slab, tone.stone, { batter: 0, low: y(s) - slab - 5.4 })
    }
    truss(a, b, 16, wide, (s) => 4.8 + 7.6 * (1 - ((2 * (s - a)) / (b - a) - 1) ** 2), tone.rust, 0.5)
  } else if (type === 'haggen') {
    const wide = line.width / 2 - 0.35
    truss(start + 2, end - 2, Math.round((end - start) / 4.6), wide, () => 3.1, tone.steel, 0.24)
    for (const s of [58, 118, 178, 238, 298, 350]) tower(s, y(s) - slab - 3.3, wide, tone.steel)
  } else if (type === 'covered') roof(start, end)
  else if (type === 'suspension') cables(start + 2.5, end - 2.5)
  else if (type === 'hung') {
    for (let s = start + 4; s < end; s += 7)
      for (const d of [-0.9, 0.9]) {
        const [x, z] = at(s, (d * section(s).w) / 2), h = style.above(x, z, y(s))
        if (h > y(s) + 2) kit.bar('steel', [x, y(s) - 0.2, z], [x, h - 0.4, z], 0.11, 0.11, tone.rust)
      }
    girder(start, end, 0.6, 0.8, 'steel', tone.rust, 2)
  } else if (type === 'foot' || line.width < 3.2) {
    girder(start, end, 0.55, 0.22, 'steel', tone.rust, 2)
    if (end - start > 46) stands(start, end, 34, 0.55)
  } else {
    const long = end - start > 150
    const depth = style.depth ?? (long ? 2.5 : Math.min(1.5, 0.4 + (end - start) * 0.018))
    if (long && line.width < 16) girder(start + 1, end - 1, depth, 0.5, 'concrete', tone.concrete)
    else girder(start + 0.5, end - 0.5, depth, 0.5, 'concrete', tone.concrete, Math.max(2, Math.round(line.width / 3.6)))
    stands(start, end, long ? 42 : 25, depth)
  }
  if (style.stop) barricade()
  if (end > line.to + 1) onward()
  return { kit, blocks, lights }
}
