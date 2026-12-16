import { windowLayout } from './wallSupport'
import * as T from 'three'
import { group, mesh, matte, box, tube, vec, rng, canvas, asTexture } from './utils'
const timber = matte(0x473025),
  oak = matte(0x875236),
  brass = matte(0xa6864e),
  cutStone = matte(0xa59782),
  trim = matte(0xddd0b3),
  zinc = matte(0x495150)
function bay(lit) {
  const g = new T.Group()
  // The three timber faces meet at the two chamfered corners.
  const glass = lit ? new T.MeshBasicMaterial({ color: 0xd0935d }) : matte(0x233543)
  const panels = [
    [-1.25, -0.025],
    [-1.21, 0.39],
    [-0.72, 1.01],
    [0.72, 1.01],
    [1.21, 0.39],
    [1.25, -0.025],
  ]
  for (let j = 1; j < panels.length; j++) {
    const [x, z] = panels[j - 1],
      [a, b] = panels[j]
    const s = group(g, (a + x) / 2, 0, (b + z) / 2)
    s.rotation.y = Math.atan2(z - b, a - x)
    const w = Math.hypot(a - x, b - z)
    box(s, timber, 0, 1.48, 0, w + 0.042, 2.97, 0.089)
    box(s, glass, 0, 1.655, 0.058, w - 0.14, 1.58, 0.043)
    const panes = j === 3 ? 4 : j === 1 || j === 5 ? 1 : 2
    for (let i = 0; i <= panes; i++) {
      const end = i === 0 || i === panes
      box(
        s,
        end ? oak : timber,
        (w - 0.07) * (i / panes - 0.5),
        1.62,
        0.104,
        end ? 0.09 : 0.039,
        1.84,
        0.118,
      )
    }
    for (const y of [1.31, 1.93, 2.18]) box(s, timber, 0, y, 0.105, w, 0.03, 0.064)
    for (const y of [0.04, 0.23, 0.693, 0.817, 2.48, 2.745, 2.94]) {
      box(s, oak, 0, y, 0.096, w + 0.095, 0.089, 0.2)
      box(s, brass, 0, y + 0.04, 0.202, w + 0.097, 0.016, 0.014)
    }
    for (let i = 0; i < panes; i++) {
      const u = w * ((i + 0.5) / panes - 0.5)
      box(s, oak, u, 0.462, 0.054, w / panes - 0.042, 0.38, 0.053)
      box(s, timber, u, 0.46, 0.102, 0.212, 0.212, 0.065).rotation.z = 0.785
      box(s, brass, u, 0.46, 0.142, 0.106, 0.106, 0.046).rotation.z = 0.785
    }
    for (let i = 0; i < w / 0.14; i++)
      box(s, brass, -w * 0.5 + 0.07 + i * 0.14, 2.848, 0.122, 0.053, 0.105, 0.118)
    // Hipped copper crown built in the plane of each facet.
    const p0 = vec(1.17 * x, 3, 1.17 * z),
      p1 = vec(1.17 * a, 3, 1.17 * b),
      top = vec(0, 3.985, 0.03)
    const roof = new T.BufferGeometry().setFromPoints([p0, p1, top])
    roof.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2))
    roof.computeVertexNormals()
    mesh(g, roof, zinc)
    tube(g, brass, p0, top, 0.021, 0.015, 5)
    tube(g, zinc, p0, p1, 0.061, 0.061, 6)
  }
  for (const x of [-0.79, 0, 0.79]) {
    tube(g, oak, vec(x, -0.588, 0), vec(x, 0.03, 0.777), 0.097, 0.088, 8)
    box(g, timber, x, -0.269, 0.08, 0.164, 0.639, 0.188)
    box(g, timber, x, -0.061, 0.477, 0.146, 0.158, 0.93)
    box(g, brass, x, -0.507, 0.196, 0.152, 0.069, 0.045)
  }
  box(g, timber, 0, 0, 0.399, 1.917, 0.118, 1.028)
  return g
}
function framed() {
  const g = new T.Group()
  box(g, cutStone, 0, 0.522, 0.055, 1.24, 0.084, 0.204)
  box(g, trim, 0, 0.562, 0.083, 1.315, 0.048, 0.235)
  box(g, cutStone, 0, -0.511, 0.04, 1.146, 0.059, 0.177)
  for (const s of [-1, 1]) {
    box(g, cutStone, s * 0.526, 0, 0.033, 0.072, 1.023, 0.13)
    box(g, trim, s * 0.49, 0, 0.091, 0.027, 1.002, 0.038)
    box(g, trim, s * 0.526, 0.441, 0.073, 0.091, 0.079, 0.128)
  }
  return g
}
function shutters(color) {
  const g = new T.Group(),
    lacquer = matte(color)
  for (const s of [-1, 1]) {
    for (const y of [-0.391, 0.39]) box(g, zinc, s * 0.6, y, 0.044, 0.204, 0.043, 0.16)
    const panel = group(g, s * 0.858, 0, 0.082)
    panel.rotation.y = -s * 0.16
    box(panel, timber, 0, 0, 0, 0.479, 0.99, 0.053)
    for (let i = 0; i < 14; i++)
      box(panel, lacquer, 0, 0.439 - i * 0.067, 0.042, 0.433, 0.064, 0.046).rotation.x = 0.39
    for (const x of [-0.218, 0.218]) box(panel, lacquer, x, 0, 0.055, 0.061, 1, 0.079)
    for (const y of [-0.47, 0, 0.47]) box(panel, lacquer, 0, y, 0.063, 0.47, 0.062, 0.062)
    for (const y of [-0.391, 0.39]) box(panel, zinc, -s * 0.144, y, 0.104, 0.177, 0.023, 0.031)
  }
  return g
}
function storeShade(color) {
  const g = new T.Group(),
    fabric = matte(color)
  for (let i = 0; i < 13; i++) {
    const c = i % 4 === 2 ? trim : fabric,
      x = (i - 6) * 0.24
    box(g, c, x, -0.148, 0.419, 0.242, 0.039, 0.907).rotation.x = 0.37
    box(g, c, x, -0.378, 0.837, 0.241, 0.166, 0.049)
    mesh(g, new T.CylinderGeometry(0.12, 0.12, 0.039, 10), c, x, -0.454, 0.838).rotation.x = Math.PI / 2
  }
  for (const s of [-1, 1]) tube(g, zinc, vec(1.446 * s, -0.594, 0), vec(1.446 * s, -0.307, 0.824), 0.021)
  return g
}
function plate(text) {
  const c = canvas(640, 144)
  c.fillStyle = '#102d4b'
  c.fillRect(0, 0, 640, 144)
  c.strokeStyle = '#e5e4db'
  c.lineWidth = 4
  c.strokeRect(8, 8, 624, 128)
  c.fillStyle = '#fdf1d4'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'bold 72px barlow, sans-serif'
  c.fillText(text, 320, 71, 558)
  const map = asTexture(c)
  const g = new T.Group()
  box(g, zinc, 0, 0, 0.014, 1.188, 0.283, 0.101)
  mesh(
    g,
    new T.PlaneGeometry(1.156, 0.261),
    matte(0xffffff, { map, emissiveMap: map, emissive: 0xa5967d, emissiveIntensity: 0.67 }),
    0,
    0,
    0.067,
  )
  return g
}

export function architecture(facades, land, city, bulbs, instances) {
  const frames = [],
    wings = [[], [], []],
    oriels = [[], []],
    awnings = [[], []],
    labels = new Map(),
    bands = [],
    ends = []
  const t = new T.Object3D()
  function place(f, offset, y, width = 1, height = 1, depth = 1) {
    t.position.copy(f.onWall(offset, y))
    t.rotation.y = f.angle
    t.scale.set(width, height, depth)
    t.updateMatrix()
    return t.matrix.clone()
  }
  const occupied = []
  for (const f of facades) {
    const { seed, H, columns, levels, span, swatch } = f
    if (levels < 2 || span < 2.1) continue
    const r = rng(seed * 587 + Math.floor(f.cx * 93))
    const dy = f.level - f.mid.y
    const center = (f.door + 0.5 - columns * 0.5) * span
    const area = Math.hypot(f.cx, f.cz)
    const beam = seed % 3
    const home = f.seed === 3978 && Math.abs(f.cx + 38.57) < 0.2
    const opposite = f.seed === 3641 && Math.abs(f.cx + 26.1) < 0.2
    const candidate = home ? 2 : opposite ? 1 : Math.floor(r() * columns)
    let oriel = -1
    if ((home || opposite || r() < 0.248) && levels > 2 && f.kind !== 4 && area < 206 && columns >= 2) {
      const s = (candidate + 0.5 - columns * 0.5) * span
      const p = f.onWall(s, H + 0.67, 1)
      if (
        (home || opposite || !occupied.some((q) => q.distanceTo(p) < 10)) &&
        !bulbs.some((b) => b.position.distanceTo(p) < 1.61) &&
        f.supports(s, H + 0.25 - H * 0.18, H + 0.25 + H * 0.92, 2.56 * Math.min(1, span * 0.369)) &&
        f.accessible(s, H + 0.95)
      ) {
        f.oriel = oriel = candidate
        oriels[opposite || (!home && r() > 0.85) ? 1 : 0].push(
          place(f, s, H + 0.25 + dy, Math.min(1, span * 0.369), H / 3.3, 1),
        )
        occupied.push(p)
      }
    }
    for (let j = 0; j < columns; j++) {
      const s = (j + 0.5 - columns * 0.5) * span
      for (let k = 0; k < levels; k++) {
        if ((j === f.door && !k) || (k === 1 && j === oriel)) continue
        const frame = windowLayout(span, H, swatch, k)
        if (!f.supports(s, frame.bottom, frame.top, frame.width * 1.32)) continue
        const m = place(f, s, frame.y + dy, frame.width, frame.height)
        frames.push(m)
        if (
          k &&
          seed % 5 < 3 &&
          span > 2.44 &&
          f.kind !== 4 &&
          f.supports(s, frame.bottom, frame.top, frame.width * 2.24)
        )
          wings[beam].push(m)
      }
    }
    if (
      f.kind !== 4 &&
      (seed % 4 === 1 || seed % 4 === 2) &&
      f.H > 2.875 &&
      (r() < 0.36 || seed === 3965) &&
      oriel !== f.door &&
      f.supports(center, H - 0.56, H + 0.14, Math.min(3.12, span)) &&
      f.accessible(center, H - 0.31)
    ) {
      awnings[seed % 2].push(place(f, center, H + 0.08 + dy, Math.min(1, span / 3.06), 1, 1))
    }
    if (columns >= 2 && r() > 0.2 && f.supports(0, H + 0.05, H + 0.245, f.width - 0.04))
      bands.push(place(f, 0, 0.177 + H + dy, f.width - 0.04, 1, 1))
    if (r() > 0.58 && H * levels < 20 && f.supports(0.5 * f.width - 0.296, 0, H * levels, 0.55))
      ends.push(place(f, 0.5 * f.width - 0.231, dy, 1, H * levels, 1))
    const s = (f.door >= columns * 0.5 ? -1 : 1) * (0.5 * f.width - 0.938)
    const p = f.onWall(s, 2.78, 2.6)
    const label = land.survey.street(p.x, p.z)
    if (
      label &&
      (home || r() < 0.51) &&
      f.supports(s, 2.59 - dy, 2.89 - dy, 1.19) &&
      f.accessible(s, 2.69) &&
      Math.abs(center - s) > 1.66
    ) {
      const list = labels.get(label) || []
      if (home || !list.some((m) => vec().setFromMatrixPosition(m).distanceTo(p) < 42)) {
        list.push(place(f, s, 2.744))
        labels.set(label, list)
      }
    }
  }
  instances(framed(), frames, 62)
  for (let i = 0; i < 3; i++) instances(shutters([0x4c5140, 0x414946, 0x68352d][i]), wings[i], 46)
  for (let i = 0; i < 2; i++) {
    instances(bay(i), oriels[i], 96)
    instances(storeShade(i ? 0x33483b : 0x60302c), awnings[i], 67)
  }
  for (const [text, sites] of labels) instances(plate(text), sites, 37)
  const ledge = new T.Group()
  box(ledge, cutStone, 0, -0.057, 0.044, 1, 0.127, 0.147)
  box(ledge, trim, 0, 0.016, 0.077, 1, 0.052, 0.182)
  box(ledge, zinc, 0, 0.05, 0.081, 1, 0.027, 0.186)
  instances(ledge, bands, 85)
  const quoin = new T.Group()
  for (let i = 0; i < 32; i++)
    box(
      quoin,
      i % 2 ? cutStone : trim,
      i % 2 ? -0.065 : 0,
      (i + 0.5) / 32,
      0.017,
      i % 2 ? 0.547 : 0.404,
      0.0302,
      0.098,
    )
  instances(quoin, ends, 72)
}
