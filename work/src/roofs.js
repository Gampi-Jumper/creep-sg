import { openShells } from './hub'
import * as T from 'three'
import { vec, rng, matte, canvas, asTexture } from './utils'

// Secondary detail near the abbey. Follow the original roof planes and keep game collisions on the survey mesh.
export function roofDetails(scene, city) {
  const tmp = new T.Object3D()
  const rs = rng(3841)
  const instances = []
  const shade = canvas(2048)
  shade.fillStyle = 'white'
  shade.fillRect(0, 0, 2048, 2048)
  shade.translate(1024, 1024)
  shade.scale(2, 2)
  shade.fillStyle = '#282227'
  function block(x, y, z, w, h, d, color, angle = 0, tilt = 0) {
    tmp.rotation.set(tilt, angle, 0, 'YXZ')
    tmp.position.set(x, y, z)
    tmp.scale.set(w, h, d)
    tmp.updateMatrix()
    instances.push([tmp.matrix.clone(), new T.Color(color)])
  }
  const seen = new Set()
  const a = vec(),
    b = vec(),
    c = vec(),
    n = vec(),
    tri = new T.Triangle(a, b, c)
  function dormer(x, y, z, angle, slope, abbey) {
    const width = abbey ? 1.02 : 1.22
    const depth = abbey ? 0.99 : 1.36
    const dx = Math.sin(angle),
      dz = Math.cos(angle)
    const h = Math.min(1.38, slope * 1.5)
    const cap = abbey ? 0x6b7776 : 0x565760
    block(x, y + 0.12, z, width, h, depth, abbey ? 0xebe1bb : 0xbea085, angle)
    block(x, y + h * 0.5 + 0.15, z, width + 0.18, 0.134, depth + 0.25, cap, angle, 0.096)
    const edge = depth * 0.5 + 0.023
    const px = x + dx * edge,
      pz = z + dz * edge
    block(px, y + 0.12, pz, width * 0.65, h * 0.76, 0.062, 0x284055, angle)
    block(px + dx * 0.04, y + 0.12, pz + dz * 0.04, 0.055, h * 0.78, 0.045, 0xe7d5b9, angle)
    block(px + dx * 0.04, y + 0.15, pz + dz * 0.04, width * 0.71, 0.059, 0.064, 0xe7d5b9, angle)
  }
  // Extrude only the outer boundary edges of each roof shell. Shared
  // diagonals, valleys, ridges and walls against a higher neighbour stay closed.
  function extend(edges, seed) {
    for (const edge of edges.values()) {
      if (!edge) continue
      const { u, v, n } = edge
      const l = u.distanceTo(v),
        centre = u.clone().lerp(v, 0.5)
      if (l < 1.32 || Math.hypot(centre.x, centre.z) > 289 || n.y < 0.39) continue
      const x = v.clone().sub(u).normalize()
      const out = vec(-x.z, 0, x.x).normalize()
      // Top faces are wound upwards. Their third vertex lies to the right on the XZ map.
      const slope = (n.x * out.x + n.z * out.z) / n.y
      if (slope < -0.08) continue
      const probe = centre.clone().addScaledVector(out, 0.53)
      const h = city.roof(probe.x, probe.z)
      if (h != null && h > centre.y - 0.58) continue
      const rake = Math.abs(x.y) > 0.135
      const width = rake ? 0.396 : 0.525 + (seed % 6) * 0.053
      const across = out.clone()
      across.y = -slope
      const tile = seed % 4 === 1 ? 0x5d514b : 0x703d30
      const at = (s, y, d) =>
        centre.clone().addScaledVector(x, s).addScaledVector(across, d).add(vec(0, y))
      function piece(s, y, d, w, t, b, color) {
        const z = across.clone().normalize()
        const normal = z.clone().cross(x).normalize()
        const basis = new T.Matrix4().makeBasis(
          x.clone().multiplyScalar(w),
          normal.multiplyScalar(t),
          across.clone().multiplyScalar(b),
        )
        basis.setPosition(at(s, y, d))
        instances.push([basis, new T.Color(color)])
      }
      piece(0, -0.064, (width - 0.07) * 0.5, l + 0.2, 0.153, width + 0.095, tile)
      piece(0, -0.154, width * 0.48, l + 0.14, 0.112, width + 0.02, 0x7c6451)
      piece(0, -0.145, width - 0.016, l + 0.26, 0.225, 0.087, 0x54382b)
      // Keep the underside continuous with the soffit even on raking edges.
      piece(0, -0.256, 0.065, l + 0.05, 0.192, 0.175, 0xcbbba2)
      piece(0, -0.362, 0.045, l, 0.112, 0.114, 0x968977)
      if (!rake) {
        piece(0, -0.114, width + 0.076, l + 0.16, 0.119, 0.121, 0x474546)
        piece(0, -0.053, width + 0.132, l + 0.18, 0.035, 0.046, 0x948779)
        if (Math.hypot(centre.x, centre.z) < 185) {
          const count = Math.ceil(l / 0.84)
          for (let i = 0; i < count; i++) {
            const q = l * ((i + 0.5) / count - 0.5)
            piece(q, -0.248, width * 0.46, 0.113, 0.137, width * 0.91, 0x664633)
            piece(q, -0.332, 0.143, 0.125, 0.244, 0.24, 0x866a52)
          }
        }
      }
    }
  }
  for (const cell of city.nearby) {
    cell.roofed = true
    const buffer = cell.points
    let i = 0
    while (i < buffer.length) {
      const count = buffer[i++]
      i++
      const kind = buffer[i++]
      const seed = buffer[i++],
        edges = new Map()
      if (openShells.has(seed) || cell.structure?.omitted.has(seed) || cell.structure?.elevated.has(seed)) {
        i += count * 9
        continue
      }
      let chimneys = 0
      for (let j = 0; j < count; j++) {
        for (const v of [a, b, c])
          v.set(cell.x + buffer[i++] / 50, buffer[i++] / 50, cell.z + buffer[i++] / 50)
        T.Triangle.getNormal(a, b, c, n)
        if (n.y < 0.03) continue
        if (kind === 0 || kind === 4) {
          const point = (p) => [p.x, p.y, p.z].map((x) => Math.round(x * 50)).join(',')
          const ids = [point(a), point(b), point(c)]
          for (let j = 0; j < 3; j++) {
            const i = (j + 1) % 3,
              key = ids[j] < ids[i] ? ids[j] + ';' + ids[i] : ids[i] + ';' + ids[j]
            edges.set(
              key,
              edges.has(key) ? null : { u: [a, b, c][j].clone(), v: [a, b, c][i].clone(), n: n.clone() },
            )
          }
        }
        shade.beginPath()
        shade.moveTo(a.x, a.z)
        shade.lineTo(b.x, b.z)
        shade.lineTo(c.x, c.z)
        shade.closePath()
        shade.fill()
        if (kind === 1 || kind === 3 || n.y < 0.4 || n.y > 0.954) continue
        const angle = Math.atan2(n.x, n.z)
        const incline = Math.sqrt(1 - n.y * n.y)
        const slope = incline / n.y
        const area = tri.getArea()
        const insideAbbey = kind === 4 || kind === 2
        if (area > 20 && !insideAbbey && !chimneys && rs() < 0.54) {
          const x = 0.28 * a.x + 0.34 * b.x + 0.38 * c.x,
            y = 0.28 * a.y + 0.34 * b.y + 0.38 * c.y,
            z = 0.28 * a.z + 0.34 * b.z + 0.38 * c.z
          const h = 1.3 + rs() * 1.73
          const w = 0.48 + rs() * 0.6
          block(x, y + h * 0.28, z, w, h, 0.56, rs() < 0.6 ? 0xcdb59a : 0x9d5545, angle)
          block(x, y + h * 0.78, z, w + 0.19, 0.21, 0.73, 0x555660, angle)
          block(x, y + h * 0.84, z, 0.23, 0.25, 0.23, 0x4e4750, angle)
          chimneys++
        }
        for (const [u, v, o] of [
          [a, b, c],
          [b, c, a],
          [c, a, b],
        ]) {
          if (Math.abs(u.y - v.y) > 0.13) continue
          const len = u.distanceTo(v)
          if (len < 4 || Math.abs(u.y - o.y) < 1.45) continue
          const x = (u.x + v.x) / 2,
            y = (u.y + v.y) / 2,
            z = (u.z + v.z) / 2
          if (Math.hypot(x - 150.89, z - 43.51) < 12) continue
          const code = [x, y, z].map((k) => Math.round(k * 4)).join(',')
          if (seen.has(code)) continue
          seen.add(code)
          const eave = o.y > y
          // The boundary extrusion above already includes the eaves. Orient
          // ridge caps along the surveyed edge, including its slight pitch.
          if (!eave || (kind !== 0 && kind !== 4)) {
            const tangent = v.clone().sub(u).normalize()
            const across = vec(-tangent.z, 0, tangent.x).normalize()
            const up = across.clone().cross(tangent)
            const basis = new T.Matrix4().makeBasis(
              tangent.multiplyScalar(len + 0.05),
              up.multiplyScalar(0.15),
              across.multiplyScalar(0.22),
            )
            basis.setPosition(x, y, z)
            instances.push([basis, new T.Color(eave ? 0x594e4a : 0x925444)])
          }
          if (insideAbbey && z < 34 && x > 61 && x < 137) continue
          if (!eave || len < 7.4 || o.y - y < 2.65 || kind === 2 || (!insideAbbey && rs() < 0.38))
            continue
          const num = Math.max(1, Math.floor(len / (insideAbbey ? 3.85 : 5.2)))
          for (let t = 0; t < num; t++) {
            const f = (t + 0.5) / num
            const inset = Math.min(2, 1.72 / slope)
            let px = u.x + (v.x - u.x) * f - (n.x / incline) * inset
            let pz = u.z + (v.z - u.z) * f - (n.z / incline) * inset
            const py = y + inset * slope
            const h = city.roof(px, pz, py + 2)
            if (!h || Math.abs(py - h) > 0.38) continue
            dormer(px, h, pz, angle, slope, insideAbbey)
          }
        }
      }
      extend(edges, seed)
    }
  }
  // Inset dormers on the northern cloister wing, sampled on the original pitched roof.
  for (let k = 0; k < 18; k++) {
    const x = 73.04 + k * 3.51,
      z = 28.7 - k * 1.2
    const y = city.roof(x, z)
    if (y > 36.1 && y < 40.8) dormer(x, y, z, 0.33, 0.81, true)
  }
  const details = new T.InstancedMesh(new T.BoxGeometry(), matte(0xffffff), instances.length)
  instances.forEach(([matrix, color], i) => {
    details.setMatrixAt(i, matrix)
    details.setColorAt(i, color)
  })
  details.castShadow = details.receiveShadow = true
  scene.add(details)
  const blur = canvas(2048)
  blur.filter = 'blur(7px)'
  blur.drawImage(shade.canvas, 0, 0)
  blur.globalAlpha = 0.35
  blur.filter = 'blur(2px)'
  blur.drawImage(shade.canvas, 0, 0)
  const map = asTexture(blur)
  map.flipY = false
  return { details, map }
}
