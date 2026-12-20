import { approaches } from './approaches.js'
import { mended, styles } from './crossings.js'
import { alignment, claddings, support } from './structures.js'
import * as T from 'three'
import { vec, matte, mesh } from './utils.js'

// Long spans are separate surfaces, so the lower street remains traversable.
function contains(points, x, z) {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i],
      b = points[j]
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside
  }
  return inside
}
// Surveyed outlines taper into slivers beside the carriageway or step back
// between two abutments. Both would leave a railing across the way in.
export function tidy(outline) {
  const r = outline.filter((p, i) => {
    const q = outline[(i + 1) % outline.length]
    return Math.hypot(p[0] - q[0], p[2] - q[2]) > 0.6
  })
  let a, b, far = -1
  for (const p of r) for (const q of r) {
    const d = Math.hypot(p[0] - q[0], p[2] - q[2])
    if (d > far) [far, a, b] = [d, p, q]
  }
  const ux = (b[0] - a[0]) / far, uz = (b[2] - a[2]) / far
  const wind = Math.sign(r.reduce((s, p, i) => {
    const q = r[(i + 1) % r.length]
    return s + p[0] * q[2] - q[0] * p[2]
  }, 0))
  const turn = (i) => {
    const p = r[i], o = r[(i + r.length - 1) % r.length], n = r[(i + 1) % r.length]
    const u = [p[0] - o[0], p[2] - o[2]], v = [n[0] - p[0], n[2] - p[2]]
    const angle = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) * wind
    return { angle, short: Math.min(Math.hypot(...u), Math.hypot(...v)) }
  }
  for (let i = 0; i < r.length && r.length > 4; ) {
    const { angle, short } = turn(i)
    if (angle > 2.85 && short > 5) {
      r.splice(i, 1)
      i = 0
    } else i++
  }
  // A pocket between two corners near the same end, deeper than both of them.
  const local = r.map((p) => [(p[0] - a[0]) * ux + (p[2] - a[2]) * uz, (p[2] - a[2]) * ux - (p[0] - a[0]) * uz])
  const notch = new Set()
  for (const sign of [1, -1]) {
    const depth = local.map(([s]) => (sign > 0 ? s : far - s)), rim = Math.min(...depth) + 10
    for (let i = 0; i < r.length; i++)
      for (let n = 7; n >= 2; n--) {
        const j = (i + n) % r.length
        if (n >= r.length - 2 || depth[i] > rim || depth[j] > rim) continue
        const between = Array.from({ length: n - 1 }, (_, k) => (i + k + 1) % r.length)
        const [lo, hi] = [local[i][1], local[j][1]].sort((p, q) => p - q)
        if (!between.every((k) => depth[k] > Math.max(depth[i], depth[j]) && depth[k] < 24 && local[k][1] > lo - 1 && local[k][1] < hi + 1)) continue
        for (const k of between) notch.add(k)
        break
      }
  }
  return r.filter((p, i) => !notch.has(i))
}
// A plan is a surveyed outline or an entry of crossings.js.
export function bridges(scene, ground, plans, asphalt = null, { wear, free = () => 0 } = {}) {
  const decks = [],
    lights = []
  const cladding = claddings(wear)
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
  for (const entry of plans) {
    const crossing = Array.isArray(entry) ? null : entry
    const outline = crossing ? crossing.outline : tidy(mended(entry))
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
    const style = crossing || styles.find(({ at }) => contains(points, ...at)) || { type: 'beam' }
    const line = alignment(points, plane, crossing)
    const light = ['suspension', 'foot', 'covered'].includes(style.type)
    const floor = ['suspension', 'covered'].includes(style.type) ? cladding.wood : deckMat
    function surface(coords, material) {
      const geom = new T.BufferGeometry()
      geom.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
      if (material === floor) {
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
      // Stepped or skew ends: the rest of the carriageway stays open too.
      const lane = (i) => [points[i], points[(i + 1) % points.length]].map((p) => p.x * axis.z - p.z * axis.x).sort((p, q) => p - q)
      for (const e of candidates.sort((a, b) => a.inset - b.inset)) {
        if (ends.has(e.i) || e.inset > 12 || e.across < 2 || e.across < e.along * 1.2) continue
        const [lo, hi] = lane(e.i)
        const taken = [...ends].filter(([, side]) => side === sign).some(([i]) => {
          const [p, q] = lane(i)
          return Math.min(hi, q) - Math.max(lo, p) > 0.5
        })
        if (!taken) ends.set(e.i, sign)
      }
    }
    const up = vec(0, 1, 0)
    const thickness = style.slab ?? (light ? 0.16 : style.type === 'beam' ? Math.min(0.7, radius * 0.024) : 0.6)
    // The soffit follows the same triangulation as the deck, including bends.
    for (let i = 0; i < vertices.length; i += 3)
      sides.push(vertices[i], vertices[i + 1] - thickness, vertices[i + 2])
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length]
      const da = a.clone().addScaledVector(up, -thickness),
        db = b.clone().addScaledVector(up, -thickness)
      for (const v of [a, b, db, a, db, da]) sides.push(v.x, v.y, v.z)
      const diff = b.clone().sub(a),
        len = diff.length()
      if (len < 0.01) continue
      const closed = style.stop && line.project((a.x + b.x) / 2, (a.z + b.z) / 2).s > line.to - 0.6
      if (ends.has(i) && !closed) {
        const sign = ends.get(i)
        ramps.add(a, b, plane, axis.x * sign, axis.z * sign, ground)
        // Recessed steel strip at the asphalt joint.
        beam(a.clone().addScaledVector(up, 0.006), b.clone().addScaledVector(up, 0.006), 0.106, 0.02)
        // Close small gaps at the bank, leaving high clearances open.
        const ha = ground(a.x, a.z),
          hb = ground(b.x, b.z)
        if (Math.max(da.y - ha, db.y - hb) < 4.5 && (da.y > ha || db.y > hb)) {
          const lowA = vec(a.x, Math.min(da.y, ha - 0.55), a.z),
            lowB = vec(b.x, Math.min(db.y, hb - 0.55), b.z)
          for (const v of [da, db, lowB, da, lowB, lowA]) sides.push(v.x, v.y, v.z)
        }
        continue
      }
      // Where the street runs on beside the deck at the same level, nothing is fenced off.
      const aside = vec(-diff.z, 0, diff.x).normalize().multiplyScalar(-winding * 0.9)
      if (!closed && [0.15, 0.5, 0.85].every((t) => {
        const p = a.clone().lerp(b, t).add(aside)
        return Math.abs(ground(p.x, p.z) - p.y) < 0.4
      })) continue
      // Stone kerb, inset edge line and small reflectors along each parapet.
      guards.push({ a, dx: diff.x, dz: diff.z, len2: len * len })
      if (closed || style.type === 'covered') continue
      const inward = vec(-diff.z, 0, diff.x).normalize().multiplyScalar(winding)
      if (len > 2.5 && line.width > 5.4) {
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
    }
    surface(vertices, floor)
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
    const under = support(line, { ...style, above: (x, z) => height(x, z), over: crossing ? null : (x, z) => contains(points, x, z) }, { ground, free, slab: thickness })
    under.kit.meshes(root)
    const reach = style.end ? Math.max(line.to, style.end) : line.to
    const [mx, mz] = line.at((line.from + reach) / 2)
    const name = style.name || null
    lights.push(...under.lights)
    decks.push({
      bounds, points, plane, root, guards, line, reach, thickness, name,
      center: vec(mx, center.y, mz),
      radius: Math.max(radius, (reach - line.from) / 2 + 12),
      blocks: under.blocks,
    })
    ramps.span(bounds, points, plane)
  }
  function height(x, z, from = Infinity) {
    let highest = -Infinity
    for (const { bounds, points, plane } of decks) {
      if (x < bounds.min.x || x > bounds.max.x || z < bounds.min.z || z > bounds.max.z) continue
      const n = plane.normal
      const y = -(n.x * x + n.z * z + plane.constant) / n.y
      if (y > from + 1.1 || y <= highest) continue
      if (contains(points, x, z)) highest = y
    }
    return highest
  }
  // Resolve only the normal component. At a skew end the player can walk
  // along the rail and around its final post. Underpasses stay unobstructed.
  function slide(p, v) {
    for (const { bounds, plane, guards, blocks, line } of decks) {
      if (
        p.x < bounds.min.x - 0.4 ||
        p.x > bounds.max.x + 0.4 ||
        p.z < bounds.min.z - 0.4 ||
        p.z > bounds.max.z + 0.4
      )
        continue
      // Piers and abutments, met from below.
      for (const b of blocks) {
        if (p.y > b.top - 0.6) continue
        const x = p.x - b.x, z = p.z - b.z
        const s = x * line.ux + z * line.uz, t = z * line.ux - x * line.uz
        const ds = b.hs + 0.36 - Math.abs(s), dt = b.ht + 0.36 - Math.abs(t)
        if (ds <= 0 || dt <= 0) continue
        const along = ds < dt
        const nx = along ? line.ux * Math.sign(s || 1) : -line.uz * Math.sign(t || 1)
        const nz = along ? line.uz * Math.sign(s || 1) : line.ux * Math.sign(t || 1)
        const d = Math.min(ds, dt, 0.6), into = Math.min(0, nx * v.x + nz * v.z)
        p.x += nx * d
        p.z += nz * d
        v.x -= nx * into
        v.z -= nz * into
      }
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
  // Underside of the lowest structure over a point, for the crowns of trees.
  function soffit(x, z, r) {
    let low = Infinity
    for (const { center, radius, line, reach, thickness } of decks) {
      if ((x - center.x) ** 2 + (z - center.z) ** 2 > (radius + r + 8) ** 2) continue
      const { s, t } = line.project(x, z)
      if (s < line.from - r || s > reach + r) continue
      const { c, w } = line.section(s)
      if (Math.abs(t - c) < w / 2 + r) low = Math.min(low, line.y(s) - thickness)
    }
    return low
  }
  // Deck level for tracks, which run on past the closed end of a viaduct.
  function carry(x, z) {
    let y = height(x, z)
    for (const { center, radius, line, reach } of decks) {
      if (reach <= line.to + 1 || (x - center.x) ** 2 + (z - center.z) ** 2 > radius ** 2) continue
      const { s, t } = line.project(x, z)
      if (s > line.to - 1 && s < reach && Math.abs(t) < line.width / 2 + 1) y = Math.max(y, line.y(s))
    }
    return y
  }
  return { decks, lights, soffit, carry, height, update, draw, terrain, slide, apron: ramps.apron, seams: ramps.seams }
}
