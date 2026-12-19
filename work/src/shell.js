import * as T from 'three'

// Collects flat-shaded surfaces for one neighbourhood. Everything built from
// the same sheet ends up in a single mesh.
export function shell() {
  const position = [],
    normal = [],
    color = [],
    uv = []
  const tint = new T.Color()
  function corner(p, n, shade, u, v) {
    position.push(p[0], p[1], p[2])
    normal.push(n[0], n[1], n[2])
    color.push(tint.r * shade, tint.g * shade, tint.b * shade)
    uv.push(u, v)
  }
  // Corners run around the face. The hint tells which side is visible.
  function face(points, hint, hex, shades = 1, coords = null, lit = null) {
    const [a, b, c] = points
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
    let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const l = Math.hypot(...n)
    if (l < 1e-7) return
    n = n.map((k) => k / l)
    const flip = n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0
    if (flip) n = n.map((k) => -k)
    tint.setHex(hex)
    for (let i = 1; i < points.length - 1; i++)
      for (const j of flip ? [0, i + 1, i] : [0, i, i + 1])
        corner(
          points[j],
          lit || n,
          Array.isArray(shades) ? shades[j] : shades,
          coords ? coords[j][0] : 0.5,
          coords ? coords[j][1] : 0.5,
        )
  }
  // A straight bar between two points on the plan with its own height at each end.
  function beam(a, b, lowA, topA, lowB, topB, thickness, hex, foot = 0.62) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (l < 1e-3) return
    const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l
    const x = (-dz * thickness) / 2, z = (dx * thickness) / 2
    const at = (p, y, s) => [p[0] + s * x, y, p[1] + s * z]
    for (const s of [-1, 1])
      face([at(a, lowA, s), at(b, lowB, s), at(b, topB, s), at(a, topA, s)], [s * x, 0, s * z], hex, [foot, foot, 1, 1])
    face([at(a, topA, -1), at(b, topB, -1), at(b, topB, 1), at(a, topA, 1)], [0, 1, 0], hex, 1.06)
    face([at(a, lowA, -1), at(a, lowA, 1), at(a, topA, 1), at(a, topA, -1)], [-dx, 0, -dz], hex, [foot, foot, 1, 1])
    face([at(b, lowB, -1), at(b, lowB, 1), at(b, topB, 1), at(b, topB, -1)], [dx, 0, dz], hex, [foot, foot, 1, 1])
  }
  function post(x, z, low, top, w, hex, angle = 0, foot = 0.62) {
    const c = (Math.cos(angle) * w) / 2, s = (Math.sin(angle) * w) / 2
    beam([x - c, z + s], [x + c, z - s], low, top, low, top, w, hex, foot)
  }
  // Extruded outline. Heights may follow the ground at each corner.
  function prism(ring, low, top, hex, cap = hex, foot = 0.6, soffit = 0) {
    const n = ring.length
    const bottom = ring.map(([x, z], i) => [x, low(x, z, i), z])
    const upper = ring.map(([x, z], i) => [x, top(x, z, i), z])
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const out = [ring[j][1] - ring[i][1], 0, ring[i][0] - ring[j][0]]
      face([bottom[i], bottom[j], upper[j], upper[i]], out, hex, [foot, foot, 1, 1])
    }
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(ring.map(([x, z]) => new T.Vector2(x, z)), [])) {
      face([upper[a], upper[b], upper[c]], [0, 1, 0], cap)
      if (soffit) face([bottom[a], bottom[b], bottom[c]], [0, -1, 0], soffit)
    }
  }
  function geometry() {
    if (!position.length) return null
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.computeBoundingSphere()
    return g
  }
  return { face, beam, post, prism, geometry, get size() { return position.length / 9 } }
}
