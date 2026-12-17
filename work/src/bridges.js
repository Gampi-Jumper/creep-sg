import { approaches } from './approaches.js'
import * as T from 'three'
import { vec, matte, mesh } from './utils.js'

// Long spans are separate surfaces, so the lower street remains traversable.
export function bridges(scene, ground, plans, asphalt = null) {
  const decks = []
  const ramps = approaches()
  const deckMat = new T.MeshPhongMaterial({
    color: 0xbfc7ca,
    map: asphalt,
    emissive: 0x121820,
    specular: 0x4b555d,
    shininess: 32,
    side: T.DoubleSide,
  })
  const paintMat = matte(0xb9b39d, { emissive: 0x2d302e })
  const studMat = new T.MeshBasicMaterial({ color: 0xc6bca3 })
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
    const paint = [],
      studs = []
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
    // The survey rounds each vertex separately. Use one plane for
    // rendering, walking and the surrounding ramp, including long decks.
    const n = plane.normal
    for (const p of points) p.y = -(p.x * n.x + p.z * n.z + plane.constant) / n.y
    for (let i = 0; i < vertices.length; i += 3)
      vertices[i + 1] = -(vertices[i] * n.x + vertices[i + 2] * n.z + plane.constant) / n.y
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
    function beam(a, b, width, depth, collection = beams) {
      const m = new T.Matrix4().lookAt(a, b, vec(0, 1, 0))
      if (a.x === b.x && a.z === b.z) m.makeRotationX(Math.PI / 2)
      m.scale(vec(width, depth, a.distanceTo(b))).setPosition(a.clone().lerp(b, 0.5))
      collection.push(m)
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
    axis.y = 0
    axis.normalize()
    const projection = points.map((p) => p.dot(axis))
    const lo = Math.min(...projection),
      hi = Math.max(...projection)
    const ends = new Map(),
      guards = []
    const winding = Math.sign(T.ShapeUtils.area(plan))
    // Pick the transverse boundary at each end, including skew abutments.
    // Collinear split edges of a broad road share a single approach.
    for (const sign of [-1, 1]) {
      const scores = points.map((a, i) => {
        const j = (i + 1) % points.length,
          b = points[j]
        const along = Math.abs(projection[i] - projection[j])
        const across = Math.abs((b.x - a.x) * axis.z - (b.z - a.z) * axis.x)
        const inset =
          sign === 1
            ? hi - Math.max(projection[i], projection[j])
            : Math.min(projection[i], projection[j]) - lo
        const outward = sign * winding * ((b.z - a.z) * axis.x - (b.x - a.x) * axis.z)
        return { i, inset, score: outward / (1 + along + 0.14 * inset), across, along, outward }
      })
      const candidates = scores.filter((e) => e.outward > 0 && e.inset < Math.min(21, (hi - lo) * 0.32))
      if (!candidates.length) continue
      const best = candidates.reduce((a, b) => (a.score > b.score ? a : b))
      for (const e of candidates) {
        if (e !== best && (e.inset > Math.max(1.6, best.inset + 1) || e.across < e.along || e.across < 0.78))
          continue
        ends.set(e.i, sign)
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
      if (ends.has(i)) {
        const sign = ends.get(i)
        ramps.add(a, b, plane, axis.x * sign, axis.z * sign, ground)
        // Recessed steel strip at the asphalt joint.
        beam(a.clone().addScaledVector(up, 0.006), b.clone().addScaledVector(up, 0.006), 0.106, 0.02)
        for (const v of [a, b]) {
          const y = ground(v.x, v.z)
          if (v.y - y > thickness + 0.5) beam(v, vec(v.x, y - 0.6, v.z), 0.68, 0.78)
        }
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
      // Stone kerb, inset edge line and small reflectors along each parapet.
      guards.push({ a, dx: diff.x, dz: diff.z, len2: len * len })
      const inward = vec(-diff.z, 0, diff.x).normalize().multiplyScalar(winding)
      if (len > 2.5) {
        const step = inward.clone().multiplyScalar(0.37)
        step.y = 0.015 - (n.x * step.x + n.z * step.z) / n.y
        beam(a.clone().add(step), b.clone().add(step), 0.089, 0.012, paint)
      }
      for (const h of [0.09, 0.61, 1.12])
        beam(
          a.clone().addScaledVector(up, h),
          b.clone().addScaledVector(up, h),
          h < 0.2 ? 0.25 : 0.085,
          h < 0.2 ? 0.21 : 0.095,
        )
      const count = Math.ceil(len / 2.8)
      for (let j = 0; j <= count; j++) {
        const p = a.clone().lerp(b, j / count)
        if (j % 4 === 0 || j === count) {
          const u = p.clone().addScaledVector(inward, 0.049)
          beam(u.clone().addScaledVector(up, 0.835), u.clone().addScaledVector(up, 0.96), 0.108, 0.064, studs)
        }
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
    for (const [list, material] of [
      [beams, beamMat],
      [paint, paintMat],
      [studs, studMat],
    ]) {
      if (!list.length) continue
      const batch = new T.InstancedMesh(new T.BoxGeometry(), material, list.length)
      list.forEach((m, i) => batch.setMatrixAt(i, m))
      root.add(batch)
    }
    decks.push({ bounds, points, plane, root, center, radius, guards })
    ramps.span(bounds, points, plane)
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
  // Resolve only the normal component. At a skew end the player can walk
  // along the rail and around its final post. Underpasses stay unobstructed.
  function slide(p, v) {
    for (const { bounds, plane, guards } of decks) {
      if (
        p.x < bounds.min.x - 0.4 ||
        p.x > bounds.max.x + 0.4 ||
        p.z < bounds.min.z - 0.4 ||
        p.z > bounds.max.z + 0.4
      )
        continue
      const distance = plane.distanceToPoint(p) * Math.sign(plane.normal.y)
      if (distance < -0.38 || distance > 1.14) continue
      for (const { a, dx, dz, len2 } of guards) {
        const x = p.x - a.x,
          z = p.z - a.z
        const t = Math.min(1, Math.max(0, (x * dx + z * dz) / len2))
        const u = x - t * dx,
          w = z - t * dz
        const d = Math.hypot(u, w)
        if (d >= 0.37 || d < 1e-7) continue
        p.x += (u * (0.37 - d)) / d
        p.z += (w * (0.37 - d)) / d
        const normal = Math.min(0, (u * v.x + w * v.z) / (d * d))
        v.x -= normal * u
        v.z -= normal * w
      }
    }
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
  function terrain(x, z) {
    return ramps.grade(x, z, ground(x, z))
  }
  return { height, update, draw, terrain, slide, apron: ramps.apron, seams: ramps.seams }
}
