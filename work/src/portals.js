import * as T from 'three'
import tracks from '../assets/tracks.json' with { type: 'json' }
import { yard } from './structures.js'
import { canvas, asTexture, matte } from './utils.js'

// Tunnel mouths from the AV tunnel outlines: position, heading into the hill,
// clear width and height. The bores stay shut, so the hill keeps its surface.
export const mouths = [
  { name: 'Rosenbergtunnel', x: -251.5, z: -228.3, in: [0.53, -0.85], w: 8.6, rail: true },
  { name: 'Rosenbergtunnel', x: 817.6, z: -1075, in: [-0.97, 0.23], w: 9.4, rail: true },
  { name: 'Galgentobel', x: 1642, z: -2091, in: [-0.34, -0.94], w: 5.4, rail: true },
  { name: 'Galgentobel', x: 1609, z: -2183, in: [0.34, 0.94], w: 5.4, rail: true },
  { name: 'Bruggwald', x: 1538, z: -2378.5, in: [-0.32, -0.95], w: 8.2, rail: true },
  { name: 'Rosenberg', x: -765, z: -717, in: [0.93, -0.36], w: 10 },
  { name: 'Rosenberg', x: -773, z: -738, in: [0.93, -0.36], w: 8.1 },
  { name: 'Stephanshorn', x: 1092, z: -1082, in: [0.96, -0.28], w: 11.5 },
  { name: 'St. Fiden', x: 808, z: -1039, in: [-0.98, 0.21], w: 22.6 },
  { name: 'St. Fiden', x: 911, z: -1074, in: [-0.99, 0.12], w: 9.9 },
  { name: 'St. Fiden', x: 785, z: -1016, in: [-0.98, 0.19], w: 12.2 },
  { name: 'St. Fiden', x: 660, z: -899, in: [0.56, -0.83], w: 9.4 },
  { name: 'Schoren', x: -978, z: -580, in: [-0.76, 0.65], w: 8.3 },
  { name: 'Schoren', x: -1156, z: -416, in: [0.33, 0.94], w: 9 },
  { name: 'Schoren', x: -1203, z: 379, in: [0.76, 0.64], w: 9.4 },
  { name: 'Schoren', x: -1160, z: 374, in: [-0.67, 0.74], w: 8.3 },
  { name: 'Schoren', x: -1149, z: 338, in: [0.84, -0.54], w: 7.6 },
  { name: 'Schoren', x: -1038, z: 320, in: [-0.97, 0.25], w: 6.2 },
].map((m) => {
  const l = Math.hypot(...m.in)
  return { ...m, ux: m.in[0] / l, uz: m.in[1] / l, half: m.w / 2, high: m.rail ? 6.1 : 5.3 }
})
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const key = (x, z) => Math.floor(x / 32) * 4096 + Math.floor(z / 32)

// Terrain shader: cut the return face between the sill and the covered bore.
export const mouthUniform = { value: Array.from({ length: 8 }, () => new T.Vector4(1e6, 1e6, 1, 0)) }
export const mouthCut = `
  float altitude=cameraPosition.y-dot(vViewPosition,viewMatrix[1].xyz);
  for(int i=0;i<4;i++){
    vec2 offset=world-mouthCuts[i*2].xy;
    float along=dot(offset,mouthCuts[i*2].zw);
    if(along>-.2 && along<3.2 && altitude<mouthCuts[i*2+1].y && abs(dot(offset,vec2(-mouthCuts[i*2].w,mouthCuts[i*2].z)))<mouthCuts[i*2+1].x) discard;
  }`

export function portals(ground) {
  const grid = new Map(), list = []
  for (const m of mouths) {
    const out = (d) => ground(m.x - m.ux * d, m.z - m.uz * d)
    const y = out(6), slope = Math.max(-0.07, Math.min(0.07, (y - out(16)) / 10))
    const p = { ...m, level: y + slope * 6, slope }
    p.roof = p.level + m.high + 0.95
    list.push(p)
    for (let i = -32; i <= 32; i += 32) for (let j = -32; j <= 32; j += 32) {
      const k = key(m.x + i, m.z + j)
      if (!grid.has(k)) grid.set(k, [])
      grid.get(k).push(p)
    }
  }
  const near = (x, z) => grid.get(key(x, z)) || []
  const local = (p, x, z) => ({ d: (x - p.x) * p.ux + (z - p.z) * p.uz, c: (z - p.z) * p.ux - (x - p.x) * p.uz })
  // Level the last metres of the cutting and keep a full roof over the bore.
  function grade(x, z, h) {
    for (const p of near(x, z)) {
      const { d, c } = local(p, x, z), a = Math.abs(c)
      if (d < -13 || d > 11 || a > p.half + 3) continue
      const floor = p.level + p.slope * Math.min(d, 0) - 0.02
      const side = 1 - ease((a - p.half - 0.15) / 1.3)
      if (d <= 0.35) h += (floor - h) * side * ease((d + 13) / 7)
      else {
        const top = Math.max(h, p.roof + 0.1)
        const rise = h + (top - h) * (1 - ease((d - 5) / 6))
        h += (floor + (rise - floor) * ease((d - 0.35) / 2.1) - h) * side
      }
    }
    return h
  }
  // The concrete lid can be walked on from the hill above.
  function height(x, z, from = Infinity) {
    for (const p of near(x, z)) {
      const { d, c } = local(p, x, z)
      if (d > -0.9 && d < 3.4 && Math.abs(c) < p.half + 0.75 && p.roof < from + 1.1) return p.roof
    }
    return -Infinity
  }
  const inside = (x, z) => near(x, z).some((p) => { const { d, c } = local(p, x, z); return d > -1.4 && d < 14 && Math.abs(c) < p.half + 0.6 })
  function slide(p, v) {
    for (const m of near(p.x, p.z)) {
      const { d, c } = local(m, p.x, p.z)
      if (p.y > m.roof - 1 || d < -0.62 || d > 3 || Math.abs(c) > m.half + 1) continue
      const into = Math.max(0, v.x * m.ux + v.z * m.uz), back = -0.62 - d
      p.x += m.ux * back
      p.z += m.uz * back
      v.x -= m.ux * into
      v.z -= m.uz * into
    }
  }
  return { list, grade, height, slide, inside }
}

function build(p, ground) {
  const kit = yard(), { half, high, level, slope } = p
  const at = (d, c, h) => [p.x + p.ux * d - p.uz * c, level + h, p.z + p.uz * d + p.ux * c]
  const slab = (kind, d0, d1, c0, c1, h0, h1, hex, foot = 1, l0 = h0, t1 = h1) => {
    const ring = (a, b) => [at(d0, c0, a), at(d1, c0, b), at(d1, c1, b), at(d0, c1, a)]
    kit.hull(kind, ring(h0, l0), ring(h1, t1), hex, foot)
  }
  const kind = p.rail ? 'stone' : 'concrete', deep = 18
  const face = p.rail ? 0xc9c2b0 : 0xc8c8be, ring = p.rail ? 0xf0e8d4 : 0xe4e3d8, dark = 0x3a3c3b
  // Lining, floor and a black end. The bars in front never open.
  for (const s of [-1, 1]) {
    slab(kind, 0, deep, s * half, s * (half + 0.7), -0.8, high + 0.2, p.rail ? 0x77726a : 0x80827c, 0.5)
    slab('concrete', 0, deep, s * (half - 0.75), s * half, -0.3, 0.16, 0x77786f)
    slab(kind, -0.75, 0.05, s * half, s * (half + 1.25), -1.4, high + 0.95, face, 0.55)
  }
  slab('concrete', -0.2, deep, -half, half, -0.5, 0, 0x4b4c4a)
  slab('concrete', 0, deep, -half - 0.7, half + 0.7, high, high + 0.9, 0x55575a, 0.4)
  slab('concrete', deep, deep + 0.3, -half, half, -0.5, high, 0x050607)
  slab(kind, -0.75, 0.05, -half - 1.25, half + 1.25, high + 0.0, high + 0.95, face, 0.8)
  slab(kind, -1.0, 0.1, -half - 1.45, half + 1.45, high + 0.95, high + 1.3, ring)
  if (p.rail) {
    // Segmental vault with dressed stones around the opening.
    const n = 13, rise = Math.min(half * 0.75, high * 0.45), spring = high - rise
    const pt = (k, grow = 0) => { const a = Math.PI * (1 - k / n); return [Math.cos(a) * (half + grow), spring + Math.sin(a) * (rise + grow)] }
    for (let k = 0; k < n; k++) {
      const [c0, h0] = pt(k), [c1, h1] = pt(k + 1), [e0, g0] = pt(k, 0.62), [e1, g1] = pt(k + 1, 0.62)
      kit.face('stone', [at(-0.75, c0, h0), at(-0.75, c1, h1), at(-0.75, c1, high + 0.05), at(-0.75, c0, high + 0.05)], [-p.ux, 0, -p.uz], face)
      kit.face('stone', [at(-0.75, c0, h0), at(deep, c0, h0), at(deep, c1, h1), at(-0.75, c1, h1)], [0, -1, 0], 0x6d6960, [1, 0.3, 0.3, 1])
      const hex = k === 6 ? 0xfff8e4 : k % 2 ? ring : 0xd6cfba
      kit.face('stone', [at(-0.84, c0, h0), at(-0.84, c1, h1), at(-0.84, e1, g1), at(-0.84, e0, g0)], [-p.ux, 0, -p.uz], hex)
      kit.face('stone', [at(-0.84, c0, h0), at(-0.84, c1, h1), at(-0.7, c1, h1), at(-0.7, c0, h0)], [0, -1, 0], hex, 0.6)
    }
    for (const [id, type, narrow, ...xy] of tracks) {
      if (type !== 2) continue
      for (const [x, z] of [[xy[0] / 100, xy[1] / 100], [xy.at(-2) / 100, xy.at(-1) / 100]]) {
        const d = (x - p.x) * p.ux + (z - p.z) * p.uz, c = (z - p.z) * p.ux - (x - p.x) * p.uz
        if (Math.abs(d) > 4 || Math.abs(c) > half - 1) continue
        for (const g of [-0.7175, 0.7175]) slab('steel', -1.5, deep, c + g - 0.035, c + g + 0.035, 0, 0.13, 0xb8aca0)
        for (let q = 0.4; q < deep; q += 0.65) slab('wood', q, q + 0.24, c - 1.25, c + 1.25, -0.02, 0.05, 0x6a5e52)
      }
    }
  } else {
    // Signal gantry, kerb stripes and concrete blocks dragged across the lanes.
    for (let c = -half; c < half - 0.2; c += 0.6) slab('concrete', -0.79, -0.74, c, Math.min(half, c + 0.6), high, high + 0.34, Math.round((c + half) / 0.6) % 2 ? 0xd8d4c4 : 0xa07f22)
    const lanes = Math.max(1, Math.round(p.w / 4.2))
    for (let i = 0; i < lanes; i++) {
      const c = ((i + 0.5) / lanes - 0.5) * p.w
      slab('steel', -0.98, -0.76, c - 0.36, c + 0.36, high + 0.12, high + 0.84, 0x1c1e1f)
      for (const s of [-1, 1]) kit.bar('steel', at(-1, c - 0.22, high + 0.48 - s * 0.22), at(-1, c + 0.22, high + 0.48 + s * 0.22), 0.07, 0.07, i % 2 ? 0x5c1a14 : 0xff4a2e)
    }
    const n = Math.floor(p.w / 2.5)
    for (let i = 0; i < n; i++) {
      const c = ((i + 0.5) / n - 0.5) * p.w, turn = ((i * 37) % 7 - 3) * 0.07, d = -1.5 - ((i * 13) % 5) * 0.22
      const ring = (w, h) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(d + a * w + b * turn, c + b * 1.02, h - slope * 1.5))
      kit.hull('concrete', ring(0.32, -0.1), ring(0.1, 0.82), i % 3 === 1 ? 0xb3604a : 0xd6d5ca, 0.6)
    }
  }
  // Rusted bars, some bent aside. The gap is too narrow to squeeze through.
  const bars = Math.round(p.w / 0.34), top = (c) => p.rail
    ? high - Math.min(half * 0.75, high * 0.45) * (1 - Math.sqrt(Math.max(0, 1 - (c / half) ** 2))) : high
  for (let i = 1; i < bars; i++) {
    const c = -half + (p.w * i) / bars, bent = (i * 29) % 23 === 5 ? 0.16 : 0
    kit.bar('steel', at(-0.1, c, 0), at(-0.1 - bent, c + bent * 1.1, top(c) / 2), 0.05, 0.05, 0x9a7a62)
    kit.bar('steel', at(-0.1 - bent, c + bent * 1.1, top(c) / 2), at(-0.1, c, top(c)), 0.05, 0.05, 0x9a7a62)
  }
  for (const h of [0.35, 1.5, 2.9]) kit.bar('steel', at(-0.1, -half, h), at(-0.1, half, h), 0.07, 0.1, 0x8a6c58)
  // Stepped wing walls where the cutting stands open beside the mouth.
  for (const s of [-1, 1]) for (let j = 0; j < 6; j++) {
    const d0 = -0.75 - j * 1.7, d1 = d0 - 1.7, c = s * (half + 1.1)
    const bank = ground(...[at(d1, s * (half + 2.6), 0)].map((q) => [q[0], q[2]])[0]) - level
    const h = Math.min(high + 0.6 - j * 0.5, bank + 0.55)
    if (h < 0.7) break
    slab(kind, d1, d0, c - 0.28, c + 0.28, -1.2, h, face, 0.5)
    slab(kind, d1, d0, c - 0.36, c + 0.36, h, h + 0.14, ring)
  }
  return kit
}

// Weathered name board above the arch.
const boards = new Map()
function board(name) {
  if (!boards.has(name)) {
    const c = canvas(512, 64)
    c.fillStyle = '#17233c'
    c.fillRect(0, 0, 512, 64)
    c.fillStyle = '#c9ccc4'
    c.font = '600 42px Arial'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(name, 256, 34)
    for (let i = 0; i < 26; i++) {
      const x = (i * 97) % 512, g = c.createLinearGradient(0, 0, 0, 64)
      g.addColorStop(0, 'rgba(70,38,18,.75)')
      g.addColorStop(1, 'rgba(50,34,22,0)')
      c.fillStyle = g
      c.fillRect(x, 0, 2 + ((i * 13) % 9), 20 + ((i * 31) % 44))
    }
    boards.set(name, matte(0xffffff, { map: asTexture(c), emissive: 0x08090b }))
  }
  return boards.get(name)
}
export function portalModels(scene, field, ground) {
  const groups = [], lights = []
  for (const p of field.list) {
    const root = new T.Group()
    build(p, ground).meshes(root)
    if (p.rail) {
      const sign = new T.Mesh(new T.PlaneGeometry(3.4, 0.43), board(p.name))
      sign.position.set(p.x - p.ux * 0.8, p.level + p.high + 0.5, p.z - p.uz * 0.8)
      sign.rotation.y = Math.atan2(-p.ux, -p.uz)
      root.add(sign)
    }
    const at = (d, c, h) => new T.Vector3(p.x + p.ux * d - p.uz * c, p.level + h, p.z + p.uz * d + p.ux * c)
    // One emergency light still flickers behind the bars.
    lights.push({ position: at(7, p.half - 0.5, 3), axis: new T.Vector3(), level: 24, tint: p.rail ? 0xffb765 : 0xff5a30, scale: 1.1, blink: !p.rail, flame: p.rail })
    scene.add(root)
    groups.push({ p, root })
  }
  const order = [...field.list]
  return {
    lights,
    update(eye) {
      for (const { p, root } of groups) root.visible = Math.hypot(eye.x - p.x, eye.z - p.z) < 270
      order.sort((a, b) => Math.hypot(a.x - eye.x, a.z - eye.z) - Math.hypot(b.x - eye.x, b.z - eye.z))
      for (let i = 0; i < 4; i++) {
        const p = order[i]
        mouthUniform.value[i * 2].set(p.x, p.z, p.ux, p.uz)
        mouthUniform.value[i * 2 + 1].set(p.half + 0.06, p.roof + 0.05, 0, 0)
      }
    },
  }
}
