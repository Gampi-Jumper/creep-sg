import {specialWalls, recessSchool} from './venuePlan.js'
import { joinery } from './joinery'
import { seatBuildings } from './foundations'
import { openShells } from './hub'
import { wallSupport, windowLayout } from './wallSupport'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { vec, mesh, readBinary, clamp, rng } from './utils'
import { cityMaterial } from './surfaces'
const plaster = [
  0xffe3c3, 0xfff1d7, 0xfff6e3, 0xf2dbce, 0xffddbe, 0xcbd5d5, 0xf3ccad, 0xe3b7a7, 0xffe4a5, 0xe2dfcf,
  0xfff5df, 0xfdf0d9,
]
const roofColor = [0xb3a59f, 0xd5aba1, 0xfee6da, 0xeac6a9, 0xf3c4b4, 0xeabca6, 0xd9c5af, 0xe6bdad]
function parse(data) {
  const cells = []
  const view = new DataView(data)
  let offset = 4
  for (let j = 0; j < view.getUint32(0, true); j++) {
    const x = view.getInt16(offset, true),
      z = view.getInt16(offset + 2, true)
    const bytes = view.getUint32(offset + 4, true)
    const points = new Int16Array(data, offset + 8, bytes / 2)
    offset += bytes + 8
    cells.push({ x, z, points })
  }
  return cells
}
// Match the wall rhythm to each surveyed facade. The solids extend below street level.
function facades(points, start, count, x, z, land) {
  const sides = new Array(count)
  const planes = []
  const v = [vec(), vec(), vec()]
  const n = vec()
  // A facade often spans several triangles with different baselines or an intermediate ridge.
  // Use the longest horizontal span as a common axis and group coplanar faces before assigning UVs.
  for (let k = 0; k < count; k++) {
    let i = start + k * 9
    for (const a of v) a.set(points[i++] / 50, points[i++] / 50, points[i++] / 50)
    T.Triangle.getNormal(...v, n)
    if (Math.abs(n.y) > 0.075) continue
    let left,
      right,
      span = 0
    for (let j = 0; j < 3; j++) {
      const p = v[j],
        q = v[(j + 1) % 3]
      const sq = (p.x - q.x) ** 2 + (p.z - q.z) ** 2
      if (sq > span) {
        span = sq
        left = p
        right = q
      }
    }
    if (span < 0.0025) continue
    const len = Math.sqrt(span)
    let dx = (right.x - left.x) / len,
      dz = (right.z - left.z) / len
    if (dx * n.z - dz * n.x < 0) {
      dx = -dx
      dz = -dz
    }
    let side = null
    for (const f of planes) {
      if (f.ux * dx + f.uz * dz < 0.996) continue
      if (
        Math.abs((left.x - f.cx) * f.uz - (left.z - f.cz) * f.ux) > 0.092 ||
        Math.abs((right.x - f.cx) * f.uz - (right.z - f.cz) * f.ux) > 0.092
      )
        continue
      side = f
      break
    }
    const cx = (left.x + right.x) / 2,
      cz = (left.z + right.z) / 2
    if (!side) {
      side = { cx, cz, ux: dx, uz: dz, span: len, pts: [], top: -1e3 }
      planes.push(side)
    } else if (len > side.span) {
      Object.assign(side, { ux: dx, uz: dz, cx, cz, span: len })
    }
    for (const p of v) side.pts.push(p.x, p.y, p.z)
    side.top = Math.max(side.top, v[0].y, v[1].y, v[2].y)
    sides[k] = side
  }
  for (const side of planes) {
    const { pts, ux, uz } = side
    let lo = Infinity,
      hi = -Infinity
    for (let i = 0; i < pts.length; i += 3) {
      const u = pts[i] * ux + pts[i + 2] * uz
      lo = Math.min(lo, u)
      hi = Math.max(hi, u)
    }
    side.w = hi - lo
    side.center = (hi + lo) * 0.5
    side.level = land.ground(x + side.cx, z + side.cz)
  }
  return sides
}
function dataFor(cell, land, tint) {
  const { x, z, points } = cell
  let count = 0
  for (let i = 0; i < points.length; i += 4 + points[i] * 9) count += points[i] * 3
  const pos = new Float32Array(count * 3),
    uv = new Float32Array(count * 2),
    color = new Uint8Array(count * 3),
    style = new Uint8Array(count),
    trim = new Float32Array(count * 3)
  let n = 0
  const accents = [],
    fronts = []
  const a = vec(),
    b = vec(),
    c = vec(),
    normal = vec()
  const wall = new T.Color(),
    roof = new T.Color()
  const vert = [a, b, c]
  let i = 0
  while (i < points.length) {
    const length = points[i++]
    const floor = points[i++] / 50
    const kind = points[i++]
    const seed = points[i++]
    if (openShells.has(seed) || cell.structure.omitted.has(seed)) {
      i += length * 9
      continue
    }
    const venue = specialWalls.get(seed)
    const suspended = cell.structure.elevated.has(seed)
    const rand = rng(seed * 6959)
    const wallType = [0, 1, 2, 3, 6, 7, 0, 2][Math.floor(rand() * 8)]
    let roofType = rand() < 0.2 ? 9 : 8
    const sample = seed * 4
    const r = tint[sample],
      g = tint[sample + 1],
      blue = tint[sample + 2]
    if (tint[sample + 3]) roofType = r > g * 1.105 && r > blue * 1.17 ? 8 : 9
    const wallTint = plaster[Math.floor(rand() * plaster.length)]
    wall.set(kind ? 0xfffcf6 : wallTint).lerp(new T.Color(0xffffff), 0.41)
    roof.set(kind ? 0xf3d9bd : roofType === 9 ? 0xffffff : roofColor[Math.floor(rand() * roofColor.length)])
    if (tint[sample + 3] && kind !== 1 && kind !== 3) {
      const light = clamp((r + g + blue) / 458, 0.52, 1)
      roof.setRGB(
        light,
        clamp((light * (g + 15)) / (r + 9), 0.45, 1),
        clamp((light * (blue + 24)) / (r + 17), 0.4, 1),
      )
    }
    const sides = facades(points, i, length, x, z, land)
    if (suspended) for (const side of sides) if (side) side.level = floor
    for (let q = 0; q < length; q++) {
      for (const v of vert) v.set(x + points[i++] / 50, points[i++] / 50, z + points[i++] / 50)
      if(seed===13321)recessSchool(vert)
      T.Triangle.getNormal(a, b, c, normal)
      const ny = normal.y
      const isRoof = ny > 0.075
      if (!suspended && ny < -0.93 && Math.max(a.y, b.y, c.y) < floor + 0.3) continue
      const high = Math.max(a.y, b.y, c.y)
      let swatch = wallType
      if (kind === 4) swatch = 0
      if (kind === 1) swatch = 5
      if (kind === 2 || kind === 3) swatch = 4
      if (isRoof) {
        swatch = ny > 0.992 ? 12 : roofType
        if (kind === 4 || kind === 2) swatch = 8
        if (kind === 1) swatch = 13
        if (kind === 3) swatch = high > 55 ? 13 : 11
      }
      const side = sides?.[q]
      if (!isRoof && side && (side.w < 1.72 || side.top - side.level < 2.18)) swatch = 5
      if (ny < -0.075) swatch = 5
      if (!isRoof && kind === 3 && side && side.w < 2.48 && high < 60) swatch = 5
      if(venue && !isRoof && ny>=-.075)swatch=venue
      const t = isRoof ? roof : wall
      const s = Math.sqrt(1 - ny * ny)
      const uX = s > 0.02 ? normal.z / s : 1,
        uZ = s > 0.02 ? -normal.x / s : 0
      const center = side?.center ?? 0
      const level = side?.level ?? floor + 2.65
      const facadeHeight = side ? Math.max(side.top - level - 0.38, 1) : 13
      const columns = side
        ? Math.max(1, Math.round(side.w / (swatch === 4 ? 4.35 : kind === 4 ? 3.35 : 2.97)))
        : 0
      const levels = Math.max(1, Math.round(facadeHeight / (swatch === 4 ? 12 : kind === 4 ? 3.95 : 3.31)))
      const repeatsX = isRoof ? 3.68 : side ? (side.w * 2) / columns : 6.2
      const repeatsY = isRoof ? 3.68 : (facadeHeight * 2) / levels
      const shiftU = side ? columns * 0.25 : 0.137
      let entrance = -1
      if (
        !suspended && !venue &&
        side &&
        side.w >= 5.2 &&
        kind !== 1 &&
        kind !== 2 &&
        kind !== 3 &&
        facadeHeight >= 2.65
      ) {
        const door = Math.floor(columns / 2)

        if (!side.decorated) {
          side.decorated = true
          const a = Math.atan2(-side.uz, side.ux)
          const span = side.w / columns,
            H = facadeHeight / levels
          const offset = side.center - side.cx * side.ux - side.cz * side.uz
          const cx = x + side.cx + offset * side.ux,
            cz = z + side.cz + offset * side.uz
          const supports = wallSupport(side)
          const accent = (h, w, t, d, color, along = 0, out = 0.055) => {
            if (!supports(along, h - t / 2, h + t / 2, w)) return
            // Sink the back at least 3 cm into the mesh, preserving the outer edge.
            const extra = Math.max(0, out - d / 2 + 0.03)
            out -= extra / 2
            d += extra
            accents.push([
              cx + side.ux * along - side.uz * out,
              level + h,
              cz + side.uz * along + side.ux * out,
              w,
              t,
              d,
              a,
              color,
            ])
          }
          const atDoor = (door + 0.5 - columns / 2) * span
          const accessible =
            [-0.38, 0, 0.38].every((part) => {
              const u = atDoor + part * span
              return (
                Math.abs(
                  land.ground(cx + u * side.ux - 0.24 * side.uz, cz + u * side.uz + 0.24 * side.ux) - level,
                ) < 0.36
              )
            }) && supports(atDoor, 0.04, H, span * 0.96)
          side.entrance = accessible ? door * 4 + (kind === 4 ? 0 : seed % 4) : -1
          if (kind !== 4 || Math.abs(cx) > 10 || Math.hypot(cx, cz) > 265) {
            fronts.push({
              supports,
              swatch,
              cx,
              cz,
              H,
              span,
              levels,
              columns,
              angle: a,
              door: accessible ? door : -1,
              seed,
              kind,
              width: side.w,
              level,
            })
          }
          const bright = swatch === 2 ? 0x9e9f98 : 0x958779
          // Street level joinery and projecting window sills.
          if (H > 2.25 && H < 4.95 && span > 2.15) {
            if (accessible && levels > 1)
              accent(H + 0.18, span * 0.87, 0.115, 0.23, bright, (door + 0.5 - columns * 0.5) * span)
            if (kind === 4 || side.w > 12) accent(H + 0.33, side.w - 0.035, 0.094, 0.17, bright)
            for (let j = 0; j < levels; j++) {
              if (j === levels - 1 && kind !== 4) continue
              if (j > 1 && Math.hypot(cx, cz) > 265) break
              for (let col = 0; col < columns; col++) {
                if (!j && accessible && col === door) continue
                const pos = (col + 0.5 - columns * 0.5) * span
                const frame = windowLayout(span, H, swatch, j)
                if (!supports(pos, frame.bottom, frame.top, frame.width * 1.32)) continue
                accent(
                  frame.y - frame.height * 0.51,
                  span * (swatch === 1 || swatch === 3 ? 0.59 : 0.66),
                  0.07,
                  0.154,
                  bright,
                  pos,
                  0.043,
                )
              }
            }
          }
        }
        entrance = side.entrance
      }
      for (const v of vert) {
        const m = n * 3
        pos[m] = v.x
        pos[m + 1] = v.y
        pos[m + 2] = v.z
        const ambient = isRoof ? 1 : 0.72 + 0.28 * clamp((v.y - level) / 6, 0, 1)
        color[m] = Math.round(255 * ambient * t.r)
        color[m + 1] = Math.round(255 * ambient * t.g)
        color[m + 2] = Math.round(255 * ambient * t.b)
        style[n] = swatch
        const u = (v.x - x) * (side?.ux ?? uX) + (v.z - z) * (side?.uz ?? uZ)
        const dh = v.y - floor
        const slopeV = ny * (uZ * (v.x - x) - uX * (v.z - z)) + s * dh
        uv[n * 2] = (u - center) / repeatsX + shiftU
        uv[n * 2 + 1] = isRoof ? slopeV / repeatsY : (v.y - level - 0.24) / repeatsY
        trim[n * 3] = isRoof ? 0 : v.y - level
        trim[n * 3 + 1] = isRoof ? 0 : side ? side.top - v.y : 30
        trim[n * 3 + 2] = entrance
        n++
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos.subarray(0, n * 3), 3))
  g.setAttribute('color', new T.BufferAttribute(color.subarray(0, n * 3), 3, true))
  g.setAttribute('swatch', new T.BufferAttribute(style.subarray(0, n), 1))
  g.setAttribute('uv', new T.BufferAttribute(uv.subarray(0, n * 2), 2))
  g.setAttribute('trim', new T.BufferAttribute(trim.subarray(0, n * 3), 3))
  g.computeVertexNormals()
  return { g, fronts, accents }
}
export async function createCity(scene) {
  const [data, material, tints, infill] = await Promise.all([
    readBinary('houses'),
    cityMaterial(),
    readBinary('tint'),
    readBinary('infill'),
  ])
  const cells = [...parse(data), ...parse(infill)],
    tint = new Uint8Array(tints)
  let land
  function setLand(v) {
    land = v
    material.userData.skyMask = v.horizon
    material.userData.ortho = v.court
  }
  const nearby = []
  // Small solids use a local hash so collision cost stays independent of city size.
  const furniture = new Map()
  const key = (x, z) => Math.floor(x / 6) * 4096 + Math.floor(z / 6)
  function obstacle(x, z, radius) {
    const r = radius + 0.348
    const item = { x, z, r }
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const k = key(x + i * 6, z + j * 6)
        if (!furniture.has(k)) furniture.set(k, [])
        furniture.get(k).push(item)
      }
  }
  const ledgeGeo = new T.BoxGeometry(),
    ledgeMat = new T.MeshLambertMaterial()
  const obj = new T.Object3D(),
    shade = new T.Color()
  function addAccents(entries) {
    if (!entries.length) return null
    const ledges = new T.InstancedMesh(ledgeGeo, ledgeMat, entries.length)
    entries.forEach(([x, y, z, w, h, d, angle, tint], i) => {
      obj.position.set(x, y, z)
      obj.scale.set(w, h, d)
      obj.rotation.y = angle
      obj.updateMatrix()
      ledges.setMatrixAt(i, obj.matrix)
      ledges.setColorAt(i, shade.setHex(tint))
    })
    ledges.castShadow = ledges.receiveShadow = true
    scene.add(ledges)
    return ledges
  }
  function update(p) {
    nearby.length = 0
    for (const cell of cells) {
      const d = Math.hypot(cell.x - p.x, cell.z - p.z)
      if (d < 660 && !cell.model) {
        const structure = seatBuildings(cell, land, obstacle)
        const { g, fronts, accents } = dataFor(cell, land, tint)
        cell.structureMesh = addAccents(structure.posts)
        cell.accents = addAccents(accents)
        cell.model = mesh(scene, g, material)
        cell.fronts = fronts
      }
      if (!cell.model) continue
      if (d < 230 && cell.joinery === undefined) {
        cell.joinery = addAccents(joinery(cell.fronts, land.ground))
        if (cell.joinery) cell.joinery.castShadow = false
      }
      if (d > 290 && cell.joinery !== undefined) {
        if (cell.joinery) {
          scene.remove(cell.joinery)
          cell.joinery.dispose()
        }
        cell.joinery = undefined
      }
      if (cell.accents) cell.accents.visible = d < 350
      cell.model.visible = d < 660
      if (cell.structureMesh) cell.structureMesh.visible = cell.model.visible
      cell.model.castShadow = d < 360
      if (d < 345) {
        if (!cell.bvh) cell.bvh = new MeshBVH(cell.model.geometry, { maxLeafTris: 10 })
        nearby.push(cell)
      }
      if (d > 835) {
        if (cell.accents) {
          scene.remove(cell.accents)
          cell.accents.dispose()
          cell.accents = null
        }
        if (cell.structureMesh) {
          scene.remove(cell.structureMesh)
          cell.structureMesh.dispose()
          cell.structureMesh = null
        }
        scene.remove(cell.model)
        cell.model.geometry.dispose()
        cell.model = cell.bvh = cell.fronts = null
      }
    }
  }
  const ray = new T.Ray()
  function cast(origin, dir, far, near = 0.001) {
    ray.set(origin, dir)
    let nearest = null
    for (const cell of nearby) {
      const hit = cell.bvh.raycastFirst(ray, T.DoubleSide, near, far)
      if (hit && hit.distance < far) {
        nearest = hit
        far = hit.distance
      }
    }
    return nearest
  }
  const down = vec(0, -1, 0)
  function roof(x, z, from = 570) {
    return cast(vec(x, from, z), down, 850)?.point.y
  }
  const bounds = new T.Box3()
  const nearest = vec(),
    difference = vec()
  function collide(p, velocity) {
    let landed = false,
      wall = false
    for (const item of furniture.get(key(p.x, p.z)) || []) {
      const { x, z, r } = item
      const dx = p.x - x,
        dz = p.z - z,
        d2 = dx * dx + dz * dz
      if (d2 >= r * r) continue
      // A fence in the valley must not stop anybody on the bridge above it.
      item.top ??= land ? land.ground(x, z) + 3.5 : Infinity
      if (p.y > item.top) continue
      const d = Math.sqrt(d2)
      difference.set(d ? dx / d : 1, 0, d ? dz / d : 0)
      p.addScaledVector(difference, r - d)
      const speed = velocity.dot(difference)
      if (speed < 0) velocity.addScaledVector(difference, -speed)
      wall = true
    }
    const radius = 0.36
    const bottom = vec(p.x, p.y + radius, p.z)
    const cap = vec(p.x, p.y + 1.33, p.z)
    const body = new T.Line3(bottom, cap)
    const onSegment = vec()
    bounds.setFromPoints([bottom, cap]).expandByScalar(radius + 0.24)
    for (const cell of nearby) {
      if (Math.abs(p.x - cell.x) > 230 || Math.abs(p.z - cell.z) > 230) continue
      cell.bvh.shapecast({
        intersectsBounds: (box) => box.intersectsBox(bounds),
        intersectsTriangle: (tri) => {
          const d = tri.closestPointToSegment(body, nearest, onSegment)
          if (d >= radius || d < 0.00001) return false
          difference.subVectors(onSegment, nearest).normalize()
          if (difference.y > 0.39 && velocity.y < 1) {
            landed = true
            const lift = (radius - d) / difference.y
            bottom.y += lift
            cap.y += lift
            velocity.y = 0
          } else {
            if (Math.abs(difference.y) < 0.4) wall = true
            const speed = velocity.dot(difference)
            if (speed < 0) velocity.addScaledVector(difference, -speed)
            bottom.addScaledVector(difference, radius - d)
            cap.addScaledVector(difference, radius - d)
          }
          return false
        },
      })
    }
    p.copy(bottom)
    p.y -= radius
    return { landed, wall }
  }
  return { setLand, update, nearby, cast, roof, collide, obstacle }
}
