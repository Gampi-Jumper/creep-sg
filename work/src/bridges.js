import * as T from 'three'
import { vec, matte, mesh } from './utils.js'

// Long spans are separate surfaces, so the lower street remains traversable.
export function bridges(scene, ground, plans, asphalt = null) {
  const decks = []
  const deckMat = matte(0xc2c6cb, { map: asphalt, side: T.DoubleSide })
  const rimMat = matte(0x7f817e, { side: T.DoubleSide })
  const beamMat = matte(0x424a4d)
  for (const outline of plans) {
    const points = outline.map((p) => vec(...p))
    const bounds = new T.Box3().setFromPoints(points)
    const center = bounds.getCenter(vec()),
      radius = bounds.getSize(vec()).length() / 2
    const plan = points.map((p) => new T.Vector2(p.x, p.z))
    const indices = T.ShapeUtils.triangulateShape(plan, [])
    const vertices = [],
      sides = [],
      beams = []
    let plane,
      largest = 0
    for (const [a, b, c] of indices) {
      const tri = new T.Triangle(points[a], points[b], points[c])
      if (tri.getArea() > largest) {
        plane = tri.getPlane(new T.Plane())
        largest = tri.getArea()
      }
      for (const i of [a, b, c]) vertices.push(...outline[i])
    }
    if (!plane || Math.abs(plane.normal.y) < 0.8) continue
    const root = new T.Group()
    scene.add(root)
    function surface(coords, material) {
      const geom = new T.BufferGeometry()
      geom.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
      if (material === deckMat) {
        const uv = []
        for (let k = 0; k < coords.length; k += 3) uv.push(coords[k] * 0.274, coords[k + 2] * 0.274)
        geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      }
      geom.computeVertexNormals()
      mesh(root, geom, material)
    }
    function beam(a, b, width, depth) {
      const m = new T.Matrix4().lookAt(a, b, vec(0, 1, 0))
      if (a.x === b.x && a.z === b.z) m.makeRotationX(Math.PI / 2)
      m.scale(vec(width, depth, a.distanceTo(b))).setPosition(a.clone().lerp(b, 0.5))
      beams.push(m)
    }
    let far = 0,
      axis
    for (const a of points)
      for (const b of points) {
        const d = a.distanceToSquared(b)
        if (d > far) {
          far = d
          axis = b.clone().sub(a).normalize()
        }
      }
    const up = vec(0, 1, 0)
    const thickness = Math.min(1.4, radius * 0.024)
    // The soffit follows the same triangulation as the deck, including bends.
    for (let i = 0; i < vertices.length; i += 3)
      sides.push(vertices[i], vertices[i + 1] - thickness, vertices[i + 2])
    let next = 2
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length]
      const da = a.clone().addScaledVector(up, -thickness),
        db = b.clone().addScaledVector(up, -thickness)
      for (const v of [a, b, db, a, db, da]) sides.push(v.x, v.y, v.z)
      const diff = b.clone().sub(a),
        len = diff.length()
      if (len < 0.01) continue
      if (Math.abs(diff.dot(axis)) < 0.55 * len) {
        // Close small gaps at the bank, leaving high clearances open.
        const ha = ground(a.x, a.z),
          hb = ground(b.x, b.z)
        if (Math.max(da.y - ha, db.y - hb) < 2.5 && (da.y > ha || db.y > hb)) {
          const lowA = vec(a.x, Math.min(da.y, ha - 0.55), a.z),
            lowB = vec(b.x, Math.min(db.y, hb - 0.55), b.z)
          for (const v of [da, db, lowB, da, lowB, lowA]) sides.push(v.x, v.y, v.z)
        }
        continue
      }
      for (const h of [0.09, 0.61, 1.12])
        beam(
          a.clone().addScaledVector(up, h),
          b.clone().addScaledVector(up, h),
          h < 0.2 ? 0.25 : 0.085,
          h < 0.2 ? 0.21 : 0.095,
        )
      for (let d = 0; d < len; d += 2.8) {
        const p = a.clone().lerp(b, d / len)
        beam(p, p.clone().addScaledVector(up, 1.12), 0.085, 0.085)
      }
      for (; next < len; next += 33) {
        const p = a.clone().lerp(b, next / len)
        const base = ground(p.x, p.z)
        if (p.y - base > thickness + 0.6) beam(p, vec(p.x, base - 1, p.z), 1.03, 1.24)
      }
      next -= len
    }
    surface(vertices, deckMat)
    surface(sides, rimMat)
    const batch = new T.InstancedMesh(new T.BoxGeometry(), beamMat, beams.length)
    beams.forEach((m, i) => batch.setMatrixAt(i, m))
    root.add(batch)
    decks.push({ bounds, points, plane, root, center, radius })
  }
  function height(x, z, from = Infinity) {
    let highest = -Infinity
    for (const { bounds, points, plane } of decks) {
      if (x < bounds.min.x || x > bounds.max.x || z < bounds.min.z || z > bounds.max.z) continue
      const n = plane.normal
      const y = -(n.x * x + n.z * z + plane.constant) / n.y
      if (y > from + 1.1 || y <= highest) continue
      let inside = false
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const a = points[i],
          b = points[j]
        if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside
      }
      if (inside) highest = y
    }
    return highest
  }
  function update(p) {
    for (const deck of decks)
      deck.root.visible = Math.hypot(deck.center.x - p.x, deck.center.z - p.z) < deck.radius + 220
  }
  function draw(ctx) {
    ctx.fillStyle = '#99afbb'
    for (const { points } of decks) {
      ctx.beginPath()
      for (const p of points) ctx.lineTo(p.x, p.z)
      ctx.closePath()
      ctx.fill()
    }
  }
  return { height, update, draw }
}
