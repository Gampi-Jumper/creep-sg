import * as T from 'three'
import { box, mesh, group, tube, vec, matte, canvas, asTexture, rng, up, TAU } from './utils'
import { turn, world, tunnels } from './hub'
import { routes, platformSide } from './timetable'
import { nearRail } from './railBed'

const black = matte(0x202324),
  tin = matte(0x9e9e91),
  rag = matte(0x7c2924),
  paper = matte(0xcbbfa6)
function contact() {
  const c = canvas(64)
  const falloff = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [r, a] of [
    [0, 0.94],
    [0.37, 0.8],
    [0.7, 0.24],
    [1, 0],
  ])
    falloff.addColorStop(r, 'rgba(3,6,7,' + a + ')')
  c.fillStyle = falloff
  c.fillRect(0, 0, 64, 64)
  return new T.MeshBasicMaterial({ map: asTexture(c), transparent: true, depthWrite: false })
}
const occlusion = contact()
export function shade(g, x, z, w, d) {
  mesh(g, new T.PlaneGeometry(w, d), occlusion, x, 0.011, z).rotation.x = -Math.PI / 2
}
export function news() {
  const c = canvas(384, 512),
    r = rng(127)
  c.fillStyle = '#c7bda5'
  c.fillRect(0, 0, 384, 512)
  c.fillStyle = '#273335'
  c.font = 'bold 51px Georgia'
  c.fillText('St. Galler Blatt', 14, 62, 355)
  c.fillRect(12, 75, 360, 6)
  c.fillStyle = '#852e23'
  c.fillRect(14, 97, 234, 28)
  c.fillStyle = '#413e39'
  c.fillRect(15, 136, 232, 140)
  c.fillStyle = '#867c68'
  for (let i = 0; i < 12; i++) c.fillRect(20 + 18 * i, 155, 17, 45 + r() * 42)
  for (let i = 0; i < 3; i++)
    for (let y = i < 2 ? 296 : 104; y < 497; y += 9) {
      c.fillStyle = r() > 0.66 ? '#777462' : '#514c43'
      c.fillRect(14 + 122 * i, y, 75 + 34 * r(), 4)
    }
  for (let i = 0; i < 7300; i++) {
    c.fillStyle = r() > 0.6 ? '#dcc69840' : '#20140e2d'
    c.fillRect(r() * 384, r() * 512, 1 + r() * 4, 1 + r() * 5)
  }
  const mat = matte(0xffffff, { map: asTexture(c), side: T.DoubleSide, emissive: 0x14110b })
  const g = new T.Group(),
    sheet = new T.PlaneGeometry(0.313, 0.413, 7, 7).rotateX(-Math.PI / 2)
  const p = sheet.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    p.setY(
      i,
      0.019 +
        0.006 * Math.sin(x * 90 + z * 32) +
        0.068 * Math.pow(Math.max(0, (x - z) * 3.04), 6) +
        r() * 0.004,
    )
  }
  sheet.computeVertexNormals()
  mesh(g, sheet, mat)
  shade(g, 0, 0, 0.548, 0.652)
  return g
}
export function can() {
  const g = new T.Group()
  const ring = (x, y, w, material, r) =>
    tube(g, material, vec(x - w * 0.5, y, 0), vec(x + w * 0.5, y, 0), r, r, 12)
  ring(0, 0.038, 0.154, rag, 0.034)
  for (const x of [-0.075, 0.075]) ring(x, 0.038, 0.009, tin, 0.032)
  ring(0.044, 0.038, 0.019, paper, 0.035)
  ring(0.081, 0.038, 0.006, black, 0.009)
  shade(g, 0, 0, 0.232, 0.15)
  return g
}
export function boxes() {
  const g = new T.Group()
  const kraft = matte(0x9b764e),
    inside = matte(0x5f462f)
  shade(g, 0, 0, 0.94, 0.81)
  box(g, inside, 0, 0.014, 0, 0.46, 0.024, 0.37)
  for (const s of [-1, 1]) {
    box(g, kraft, s * 0.23, 0.158, 0, 0.012, 0.305, 0.37)
    box(g, kraft, 0, 0.158, s * 0.184, 0.46, 0.305, 0.012)
    box(g, kraft, s * 0.294, 0.357, 0, 0.16, 0.011, 0.363).rotation.z = s * 0.61
    box(g, inside, 0, 0.361, s * 0.238, 0.461, 0.01, 0.155).rotation.x = -s * 0.76
    box(g, paper, 0.056, 0.183, s * 0.192, 0.157, 0.091, 0.003)
    for (let j = 0; j < 12; j++)
      box(g, black, j * 0.009 + 0.014, 0.179, s * 0.195, 0.002 + (j % 3) * 0.001, 0.049, 0.003)
  }
  for (let i = 0; i < 4; i++) box(g, inside, -0.17 + i * 0.015, 0.14, 0.195, 0.009, 0.045, 0.005)
  return g
}
export function refuse() {
  const g = new T.Group(),
    random = rng(417)
  const mat = matte(0x252925)
  for (const [x, z, f] of [
    [0.12, 0.04, 1],
    [-0.198, -0.065, 0.68],
  ]) {
    const bag = group(g, x, 0, z)
    bag.scale.setScalar(f)
    shade(bag, 0, 0, 0.71, 0.64)
    const profile = [
      [0.106, 0.007],
      [0.197, 0.033],
      [0.222, 0.14],
      [0.168, 0.293],
      [0.034, 0.395],
      [0.026, 0.416],
      [0.088, 0.472],
    ]
    const geo = new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      23,
    )
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const factor =
        1 +
        Math.sin((Math.floor(i / profile.length) * TAU * 9) / 23) * 0.11 +
        (i < profile.length || i >= 23 * profile.length ? 0 : random() * 0.09)
      p.setXYZ(i, p.getX(i) * factor + 0.08 * p.getY(i), p.getY(i), p.getZ(i) * factor)
    }
    geo.computeVertexNormals()
    mesh(bag, geo, mat)
    tube(bag, black, vec(0.03, 0.39, 0), vec(0.032, 0.417, 0), 0.046, 0.044)
  }
  return g
}
export function umbrella() {
  const g = new T.Group(),
    steel = matte(0x5d5854)
  shade(g, -0.057, 0, 0.93, 0.79)
  tube(g, steel, vec(-0.516, 0.013, 0), vec(0.338, 0.07, 0), 0.011)
  const arc = new T.CatmullRomCurve3([
    vec(0.331, 0.071, 0),
    vec(0.425, 0.055, 0),
    vec(0.456, 0.026, 0.048),
    vec(0.42, 0.022, 0.1),
    vec(0.37, 0.028, 0.105),
  ])
  mesh(g, new T.TubeGeometry(arc, 14, 0.019, 6, false), black)
  // Crushed canopy resting on the lower ribs.
  const point = (u, a) => {
    const f = Math.pow(u, 0.71)
    return vec(
      -0.469 + 0.597 * u,
      0.016 + 0.039 * u + f * (0.187 + 0.228 * Math.cos(a)),
      0.345 * f * Math.sin(a),
    )
  }
  const panels = [[], []]
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8,
      b = ((i + 1) * TAU) / 8
    for (let k = 0; k < 4; k++) {
      const u = k / 4,
        v = (k + 1) / 4,
        p = point(u, a),
        q = point(v, a),
        s = point(u, b),
        t = point(v, b)
      tube(g, steel, p, q, 0.005)
      if (i === 6 && k === 3) continue
      for (const w of [p, q, s, q, t, s, s, q, p, s, t, q]) panels[i % 2].push(...w.toArray())
    }
  }
  for (const [i, p] of panels.entries()) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.computeVertexNormals()
    mesh(g, geo, i ? rag : matte(0x58201f))
  }
  return g
}

// Keep the same objects at each location, including when looking into a puddle.
// Fit each footprint to its local grade. Reject kerbs, tracks and occupied sites.
export function remnants(facades, land, city, instances) {
  const r = rng(739035),
    ground = land.ground
  const types = [news, can, boxes, refuse, umbrella]
  const sites = types.map(() => [])
  const radius = [0.21, 0.073, 0.349, 0.364, 0.48]
  const placed = new Map()
  function put(which, p, angle, scale = 1, tunnel = null) {
    const { x, z } = p,
      size = radius[which] * scale
    const y = tunnel ? tunnel.y : ground(x, z)
    const key = (x, z) => Math.floor(x / 2) * 16384 + Math.floor(z / 2)
    for (const u of [-2, 0, 2])
      for (const v of [-2, 0, 2]) {
        for (const q of placed.get(key(x + u, z + v)) || []) {
          if ((x - q.x) ** 2 + (z - q.z) ** 2 < (size + q.size) ** 2 && Math.abs(y - q.y) < 1) return
        }
      }
    const rot = new T.Quaternion().setFromAxisAngle(up, angle)
    if (!tunnel) {
      if (nearRail(x, z, 1.59 + size) || city.roof(x, z) != null) return
      const d = Math.max(0.12, size),
        a = ground(x + d, z),
        b = ground(x - d, z),
        c = ground(x, z + d),
        e = ground(x, z - d)
      if (
        Math.max(Math.abs(a + b - 2 * y), Math.abs(c + e - 2 * y)) > 0.066 ||
        Math.hypot(a - b, c - e) > 0.39 * d
      )
        return
      const n = vec(b - a, 2 * d, e - c).normalize()
      rot.premultiply(new T.Quaternion().setFromUnitVectors(up, n))
      if (which >= 2) {
        const test = vec(x, y + 0.03, z)
        city.collide(test, vec())
        if (Math.hypot(test.x - x, test.z - z) > 0.026) return
        if (which !== 4) city.obstacle(x, z, 0.258 * scale)
      }
    }
    const k = key(x, z)
    if (!placed.has(k)) placed.set(k, [])
    placed.get(k).push({ x, y, z, size })
    sites[which].push(new T.Matrix4().compose(vec(x, y + 0.003, z), rot, vec(scale, scale, scale)))
  }
  // Small, distinct still lifes in the starting lane, on the square and by the bus.
  for (const [type, x, z, a, scale] of [
    [0, -38.73, 14.82, 0.34, 1.18],
    [1, -38.45, 14.99, 1.12],
    [4, -36.61, 14.63, 0.35],
    [3, -38.64, 10.81, 1.09],
    [2, -38.02, 10.64, 0.64, 0.84],
    [0, -35.03, 10.28, -0.28],
    [2, -12.36, -246.1, 0.49],
    [3, -13.12, -246.12, 0.038],
    [0, -9.25, -246.94, 0.1],
    [3, -53.2, -200.7, 0.3],
    [1, -54.26, -201.06, -0.44],
    [2, -52.91, -201.51, -0.27],
    [0, 26.2, 8.8, 0.31],
    [1, 27.41, 8.13, 1.08],
    [4, 30.8, 8.48, 0.18],
    [0, 124.91, 74.14, -1.69],
    [1, 124.26, 74.74, 0.1],
  ])
    put(type, { x, z }, a, scale)
  for (const [type, u, v, a] of [
    [0, 83, 66, 0.47],
    [1, 82.62, 65.83, 0.3],
    [3, 78.9, 60.61, 1.21],
    [4, 89.74, 68.4, -0.32],
    [0, 91.6, 67.06, 0.73],
    [0, 91.95, 67.36, 0.52],
    [1, 91.34, 66.67, 2.1],
    [3, 93.7, 69.09, -0.04],
    [2, 94.31, 69.18, 0.23],
    [2, 66, 62.66, 0.15],
    [1, 65.36, 63.27, 0.66],
    [0, 79.41, 41.09, 0.2],
    [0, 114.1, 72.3, 1.7],
  ])
    put(type, world(u, v), a + turn)
  for (const f of facades) {
    if (f.kind === 4 || r() > 0.38) continue
    const side = (r() < 0.5 ? -1 : 1) * (f.width * 0.5 - 0.91)
    const door = (f.door + 0.5 - f.columns * 0.5) * f.span
    if (Math.abs(side - door) < 1.07 || !f.accessible(side, 0.68)) continue
    const choice = r()
    if (choice < 0.44)
      put(
        choice < 0.18 ? 2 : 3,
        f.onWall(side, 0, 0.45),
        f.angle + (r() - 0.5) * 0.66,
        0.84 + 0.31 * r(),
      )
    for (let j = 0, n = 1 + Math.floor(2.6 * r()); j < n; j++) {
      const p = f.onWall(side + (r() - 0.5) * 2.4, 0, 0.48 + r() * 1.29)
      put(r() > 0.47 ? 0 : 1, p, r() * TAU, 0.78 + r() * 0.41)
    }
  }
  for (const [side, route] of routes.entries())
    for (const [i, s] of route.stops.entries()) {
      if (side && (i === 0 || i === 6)) continue
      const platform = (along, off) => {
        const p = route.at(s + along),
          q = route.at(s + along + 1),
          d = off * platformSide(i, side)
        return { x: p.x - (q.z - p.z) * d, z: p.z + (q.x - p.x) * d }
      }
      if (i === 3 && side) {
        put(4, platform(-1.7, 4.92), -0.26, 1.08)
        put(0, platform(-5.3, 3.59), 0.81)
        put(1, platform(-4.86, 3.37), 0.06)
      }
      for (let j = 0; j < 6; j++)
        put(
          r() < 0.6 ? 0 : 1,
          platform((r() - 0.5) * 34, 2.33 + r() * (i >= 7 ? 0.58 : 1.23)),
          r() * TAU,
          0.7 + 0.4 * r(),
        )
      if (i < 7 && i !== 3) put(i % 2 ? 2 : 3, platform(-9.55, 4.03), r() * TAU)
    }
  for (const [j, t] of tunnels.entries()) {
    const item = (type, x, z, a) => put(type, world(t.u + x, z), a + turn, 1, t)
    const edge = t.w / 2 - 0.87
    item(j ? 3 : 2, edge, t.hi - 10.06, 0.24)
    item(j ? 2 : 3, edge - 0.11, t.hi - 10.84, -0.32)
    item(0, j ? -1.37 : 1.43, t.hi - (j ? 10.3 : 8.68), j ? 0.11 : 1.03)
    item(1, j ? -1.73 : 1.81, t.hi - (j ? 10.8 : 8.36), 1.63)
    item(j ? 2 : 4, -edge + 0.34, t.hi - 11.29, 0.57)
    for (let z = t.lo + 2; z < t.hi - 12; z += 2.72 + 2.69 * r()) {
      const s = r() < 0.5 ? 1 : -1
      if (t.branches.some(([p, d, w]) => Math.sign(d) === s && Math.abs(z - p) < w / 2 + 0.94)) continue
      if (r() < 0.33) item(r() < 0.41 ? 3 : 2, s * edge, z, turn * 0.45)
      for (let i = 0; i < 2; i++)
        item(r() < 0.54 ? 1 : 0, s * (edge - 0.19 - 1.36 * r()), z + 0.8 * r(), r() * TAU)
    }
  }
  types.forEach((make, i) => instances(make(), sites[i], i < 2 ? 34 : 57))
}
