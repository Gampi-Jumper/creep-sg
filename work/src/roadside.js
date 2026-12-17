import { here, front, bank } from './arenaPlan'
import { address, streetSigns } from './address'
import { nearRail, rails as abRails } from './railBed'
import { local } from './hub'
import * as T from 'three'
import { curbs, rails, paths } from '../assets/streetplan.json'
import { vec, rng, matte, mesh, tube, box, canvas, asTexture, TAU } from './utils'

const graphite = matte(0x292b2c),
  zinc = matte(0x818587)
const pale = matte(0xe1ded1),
  ochre = matte(0xe9a11c)
const geometry = (x, y, z, a = 0) => new T.Matrix4().makeRotationY(a).setPosition(x, y, z)

// Segment at walking scale, drape on the DTM and group in spatial tiles.
// The tops, exposed stone edges and joints have distinct normals.
function borders(scene, land) {
  const cells = new Map(),
    { read, base } = land.survey,
    rand = rng(3929)
  const colour = new T.Color(),
    mat = matte(0xffffff, { vertexColors: true, side: T.DoubleSide })
  function quad(a, b, c, d, rgb) {
    const id = Math.floor(a[0] / 48) * 100 + Math.floor(a[2] / 48)
    if (!cells.has(id)) cells.set(id, { p: [], c: [] })
    const tile = cells.get(id)
    colour.setHex(rgb)
    for (const q of [a, b, c, a, c, d]) {
      tile.p.push(...q)
      tile.c.push(colour.r, colour.g, colour.b)
    }
  }
  for (const line of curbs)
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        [bx, bz] = line[j]
      const len = Math.hypot(bx - x, bz - z)
      if (len < 0.03) continue
      const dx = (bx - x) / len,
        dz = (bz - z) / len
      const side = (along, d) => [x + dx * along - dz * d, z + dz * along + dx * d]
      const center = len * 0.5
      const dir = read(...side(center, 0.19), 1) > read(...side(center, -0.19), 1) ? 1 : -1
      const type = read(...side(center, -0.34 * dir), 2)
      const lift = type < 195 ? 0.038 : 0.096
      const n = Math.ceil(len / 1.12),
        step = len / n
      for (let i = 0; i < n; i++) {
        const m = i * step,
          v = m + step - 0.007
        if (nearRail(...side(m + 0.5 * step, 0), 1.09)) continue
        const at = (u, s, h = 0) => {
          const [px, pz] = side(u, s * dir)
          return [px, base(px, pz) + h, pz]
        }
        const a = at(m, -0.045, lift),
          b = at(v, -0.045, lift),
          c = at(v, 0.158, lift),
          d = at(m, 0.158, lift)
        quad(a, b, c, d, rand() > 0.4 ? 0x98958b : 0xaaa498)
        quad(a, b, at(v, -0.051, -0.06), at(m, -0.051, -0.06), 0x726c68)
        if (lift > 0.04) {
          quad(a, b, at(v, -0.083, 0.019), at(m, -0.083, 0.019), 0x898683)
          quad(at(m, -0.08, 0.006), at(v, -0.08, 0.006), at(v, -0.166, 0.008), at(m, -0.166, 0.008), 0x3a3835)
        }
      }
    }
  // The municipal survey supersedes the former clipped AB lines in streetplan.
  const other = rails.filter((_, i) => i > 20 && i !== 63 && i !== 64 && (i < 78 || i > 86))
  for (const [id, line] of [...other, ...abRails].entries())
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [ex, ez] = line[i]
      const len = Math.hypot(ex - x, ez - z)
      if (len < 0.02) continue
      const dx = (ex - x) / len,
        dz = (ez - z) / len
      function edge(d, s, y) {
        const a = x + dx * d - dz * s,
          b = z + dz * d + dx * s
        return [a, land.ground(a, b) + y, b]
      }
      for (let a = 0; a < len; a += 1.25) {
        const b = Math.min(len, a + 1.25)
        const [px, , pz] = edge(a, 0, 0)
        const station = id < other.length && px < -332 && local(px, pz).v < 35
        const spacing = station ? 0.7175 : 0.5
        const own = id >= other.length && (px < -629 || px > 785 || pz > 366)
        if (own) {
          const fill = (st, en, w, y, color) =>
            quad(edge(st, -w, y), edge(en, -w, y), edge(en, w, y), edge(st, w, y), color)
          fill(a, b, 1.29, 0.009, rand() > 0.6 ? 0x3f4040 : 0x39393b)
          for (const m of [0.19, 0.69])
            fill(a + (b - a) * m, a + (b - a) * (m + 0.216), 1.034, 0.018, 0x827a72)
        }
        for (const s of [-spacing, spacing]) {
          quad(
            edge(a, s - 0.103, 0.022),
            edge(b, s - 0.103, 0.022),
            edge(b, s + 0.103, 0.022),
            edge(a, s + 0.103, 0.022),
            0x232426,
          )
          quad(
            edge(a, s - 0.037, 0.037),
            edge(b, s - 0.037, 0.037),
            edge(b, s + 0.037, 0.037),
            edge(a, s + 0.037, 0.037),
            0xb7c3c9,
          )
          const dir = Math.sign(s)
          quad(
            edge(a, s + dir * 0.017, 0.039),
            edge(b, s + dir * 0.017, 0.039),
            edge(b, s + dir * 0.039, 0.039),
            edge(a, s + dir * 0.039, 0.039),
            0xe6e9ea,
          )
        }
      }
    }
  for (const { p, c } of cells.values()) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
    g.computeVertexNormals()
    const m = new T.Mesh(g, mat)
    m.receiveShadow = true
    scene.add(m)
  }
}

function cover() {
  const g = new T.Group()
  mesh(g, new T.CylinderGeometry(0.337, 0.337, 0.05, 32), graphite, 0, -0.022, 0)
  for (const r of [0.112, 0.239, 0.281, 0.322])
    mesh(g, new T.TorusGeometry(r, 0.006, 4, 28), zinc, 0, 0.008, 0).rotation.x = Math.PI / 2
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.045,
      w = Math.sqrt(0.059 - x * x) * 2
    for (const angle of [-0.67, 0.67]) {
      const o = new T.Group()
      g.add(o)
      o.rotation.y = angle
      box(o, matte(0x4e4d47), x, 0.011, 0, 0.012, 0.011, w)
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    box(g, zinc, Math.sin(a) * 0.295, 0.009, Math.cos(a) * 0.295, 0.043, 0.009, 0.016).rotation.y = a
  }
  return g
}
function crossing() {
  const g = new T.Group()
  tube(g, zinc, vec(0, -0.04, 0), vec(0, 2.861, 0), 0.042)
  const p = canvas(384)
  p.fillStyle = '#f7f4dc'
  p.fillRect(0, 0, 384, 384)
  p.fillStyle = '#164c99'
  p.fillRect(9, 9, 366, 366)
  p.beginPath()
  p.moveTo(192, 39)
  p.lineTo(347, 317)
  p.lineTo(37, 317)
  p.fillStyle = '#f9f7e9'
  p.fill()
  p.fillStyle = '#111519'
  p.beginPath()
  p.arc(174, 137, 18, 0, TAU)
  p.fill()
  p.strokeStyle = '#101318'
  p.lineCap = 'round'
  p.lineWidth = 18
  function line(...pnts) {
    p.beginPath()
    pnts.forEach((v) => p.lineTo(...v))
    p.stroke()
  }
  line([185, 164], [202, 219], [162, 277])
  line([199, 214], [225, 232], [245, 273])
  p.lineWidth = 12
  line([220, 203], [194, 167], [175, 170], [143, 210])
  for (let j = 0; j < 5; j++) p.fillRect(83 + j * 46, 294, 29, 11)
  const map = asTexture(p)
  const face = matte(0xffffff, { map, emissiveMap: map, emissive: 0xb3ac92 })
  box(g, zinc, 0, 2.56, 0, 0.659, 0.659, 0.079)
  for (const s of [-1, 1])
    mesh(g, new T.PlaneGeometry(0.642, 0.642), face, 0, 2.56, s * 0.042).rotation.y = s < 0 ? Math.PI : 0
  return g
}
function post() {
  const g = new T.Group()
  tube(g, graphite, vec(0, -0.24, 0), vec(0, 0.896, 0), 0.091, 0.078, 12)
  for (const y of [0.25, 0.566, 0.805]) tube(g, ochre, vec(0, y, 0), vec(0, y + 0.09, 0), 0.092, 0.091, 12)
  mesh(g, new T.CylinderGeometry(0.076, 0.092, 0.069, 12), pale, 0, 0.92, 0)
  return g
}
function standard() {
  const g = new T.Group()
  tube(g, graphite, vec(0, -0.31, 0), vec(0, 6.24, 0), 0.095, 0.051, 10)
  tube(g, zinc, vec(0, 6.17, 0), vec(0, 6.7, 1.2), 0.052, 0.038)
  tube(g, graphite, vec(0, -0.28, 0), vec(0, 0.64, 0), 0.148, 0.129, 10)
  for (const h of [0.075, 0.61]) tube(g, zinc, vec(0, h, 0), vec(0, h + 0.052, 0), 0.161, 0.157, 12)
  box(g, zinc, 0, 6.68, 1.52, 0.362, 0.144, 0.91)
  box(g, new T.MeshBasicMaterial({ color: 0xffeac8 }), 0, 6.598, 1.54, 0.334, 0.051, 0.826)
  return g
}
function cityBin() {
  const g = new T.Group()
  tube(g, graphite, vec(0, -0.21, 0), vec(0, 0.078, 0), 0.257, 0.246, 16)
  tube(g, zinc, vec(0, 0.07, 0), vec(0, 0.737, 0), 0.222, 0.233, 16)
  for (let i = 0; i < 16; i++) {
    const x = 0.235 * Math.sin((i * Math.PI) / 8),
      z = 0.235 * Math.cos((i * Math.PI) / 8)
    box(g, graphite, x, 0.399, z, 0.069, 0.605, 0.013).rotation.y = (i * Math.PI) / 8
  }
  for (const h of [0.079, 0.66, 0.745, 0.914])
    tube(g, graphite, vec(0, h, 0), vec(0, h + 0.043, 0), 0.255, 0.256, 20)
  for (const s of [-1, 1]) box(g, graphite, 0.21 * s, 0.835, 0, 0.047, 0.173, 0.098)
  tube(g, zinc, vec(0, 0.95, 0), vec(0, 0.989, 0), 0.256, 0.181, 20)
  return g
}
function overhead(land, city, instances) {
  const cable = [],
    pole = [],
    span = [],
    bins = []
  const road = [
    [-173, -60, 6.37],
    [-180.25, -28, 6.29],
    [-182.9, -1, 6.97],
    [-179.3, 31, 5.49],
    [-175.1, 60, 5.37],
    [-167.6, 86, 5.48],
    [-161, 111, 5.57],
    [-153.55, 136, 5.68],
  ]
  function wire(start, end, out) {
    const delta = end.clone().sub(start)
    const axis = new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), delta.clone().normalize())
    out.push(new T.Matrix4().compose(start.clone().lerp(end, 0.5), axis, vec(1, delta.length(), 1)))
  }
  const tubeUnit = (r, col) => {
    const g = new T.Group()
    tube(g, col, vec(0, -0.5, 0), vec(0, 0.5, 0), r, r, 5)
    return g
  }
  let previous = null
  for (let i = 0; i < road.length; i++) {
    const [x, z, w] = road[i],
      a = road[Math.max(0, i - 1)],
      b = road[Math.min(i + 1, road.length - 1)]
    const across = vec(b[1] - a[1], 0, a[0] - b[0]).normalize()
    const p = vec(x, land.ground(x, z) + 6.04, z)
    const ends = []
    for (const d of [-1, 1]) {
      const end = p.clone().addScaledVector(across, d * w)
      const base = end.clone()
      base.y = land.ground(end.x, end.z) - 0.05
      end.y += 0.33
      wire(base, end, pole)
      city.obstacle(base.x, base.z, 0.072)
      ends.push(end)
    }
    wire(ends[0], p, span)
    wire(p, ends[1], span)
    const offsets = [-1.84, -1.27, 1.27, 1.84],
      points = offsets.map((n) => p.clone().addScaledVector(across, n))
    for (let n = 0; n < 4; n++) {
      const pin = points[n].clone()
      pin.y += (0.33 * Math.abs(offsets[n])) / w
      points[n].y -= 0.244
      wire(pin, points[n], span)
      if (previous) {
        let last = previous[n]
        for (let j = 1; j <= 5; j++) {
          const u = j / 5
          const q = previous[n].clone().lerp(points[n], u)
          q.y -= 0.19 * Math.sin(Math.PI * u)
          wire(last, q, cable)
          last = q
        }
      }
    }
    previous = points
  }
  for (const [x, z] of [
    [-172.84, 33.8],
    [-172, 44.1],
    [-187.8, -14.5],
    [25, -32],
    [-30, -3],
    [-21, -167],
    [-125, -42],
    [-33, 37],
    [-74, 50],
    [103, 5],
    [106, 80],
  ]) {
    if (city.roof(x, z) != null) continue
    bins.push(geometry(x, land.ground(x, z), z))
    city.obstacle(x, z, 0.23)
  }
  // Follow each measured line with the contact wire. Place the masts
  // outside the swept path of both trains, also at switches.
  for (const [section, path] of abRails.entries()) {
    const last = path.length - 1
    const at = (j) => vec(path[j][0], path[j][2] + 5.57, path[j][1])
    for (let j = 0; j < last; j += 4) wire(at(j), at(Math.min(j + 4, last)), cable)
    for (let j = 7; j < last; j += 26) {
      const p = at(j)
      if ((p.x > -137 && p.x < 87 && p.z < -189) || (p.x < -380 && p.x > -578 && p.z < 206)) continue
      const d = at(j + 1).sub(at(j - 1))
      const perp = vec(-d.z, 0, d.x).normalize()
      const towards = [3, 6, 9, 12].includes(section) ? -1 : 1
      for (const k of [towards, -towards]) {
        const top = p.clone().addScaledVector(perp, 4.61 * k)
        if (nearRail(top.x, top.z, 2.55)) continue
        const base = vec(top.x, land.ground(top.x, top.z) - 0.21, top.z)
        if (base.y > p.y - 1) continue
        top.y += 1.17
        wire(base, top, pole)
        city.obstacle(top.x, top.z, 0.103)
        const anchor = vec(p.x, p.y + 0.3, p.z)
        wire(vec(top.x, anchor.y, top.z), anchor, span)
        wire(top, anchor.clone().lerp(top, 0.33), span)
        wire(anchor, p, span)
        break
      }
    }
  }
  instances(tubeUnit(0.018, graphite), cable, 151)
  instances(tubeUnit(0.011, zinc), span, 125)
  instances(tubeUnit(0.068, zinc), pole, 153)
  instances(cityBin(), bins, 72)
}
export function roadside(scene, land, city, bulbs, instances) {
  borders(scene, land)
  overhead(land, city, instances)
  const covers = [],
    lamps = [],
    posts = [],
    zebras = []
  const {
    ground,
    survey: { read },
  } = land
  const at = (x, z, a) => geometry(x, ground(x, z), z, a)
  const random = rng(12356)
  function lid(x, z, angle) {
    if (read(x, z, 0) < 142 && land.network.sample(x, z) !== 7) return
    const m = at(x, z, angle)
    const q = vec(
      ground(x - 0.33, z) - ground(x + 0.33, z),
      0.66,
      ground(x, z - 0.33) - ground(x, z + 0.33),
    ).normalize()
    const t = new T.Matrix4().makeRotationFromQuaternion(
      new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), q),
    )
    // Reject a lid that would span a kerb or hang over a slope break.
    const y = ground(x, z)
    for (let j = 0; j < 8; j++) {
      const dx = 0.33 * Math.cos((j * Math.PI) / 4),
        dz = 0.33 * Math.sin((j * Math.PI) / 4)
      if (Math.abs(ground(x + dx, z + dz) - y + (q.x * dx + q.z * dz) / q.y) > 0.045) return
    }
    m.premultiply(t).setPosition(x, y + 0.013, z)
    covers.push(m)
  }
  lid(-35.35, 12.72, 0.79)
  for (const line of Object.values(paths)) {
    let next = 8 + 13 * random()
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [xx, zz] = line[i]
      const l = Math.hypot(xx - x, zz - z)
      while (next < l) {
        const u = next / l
        lid(x + (xx - x) * u - 0.76, z + (zz - z) * u + 0.77, u * 2)
        next += 19 + random() * 14
      }
      next -= l
    }
  }
  for (const [x, z, a] of [
    [-175.7, 23, 0.12],
    [-185.67, 22, 0.12],
    [-213, 37, -0.84],
    [-161, -87, 0.2],
    [-167, -114, 0.39],
    [-188, -177, -0.53],
    [-232, 35, -0.84],
  ]) {
    if (city.roof(x, z) != null) continue
    zebras.push(at(x, z, a))
    city.obstacle(x, z, 0.07)
  }
  for (const [x, z] of [
    [-184.64, 24],
    [-185, 18],
    [-175.55, 26],
    [-168, -91],
    [-168, -104],
    [-164, -101],
    [-190, -195],
    [-141, 44],
    [-138, 41],
    [6, -68],
    [11, -68],
  ]) {
    if (city.roof(x, z) != null) continue
    posts.push(at(x, z))
    city.obstacle(x, z, 0.088)
  }
  // Luminaires follow the pavement around the curving collector road.
  for (const line of curbs) {
    let next = 4.8
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [xx, zz] = line[i]
      const len = Math.hypot(xx - x, zz - z)
      while (next < len) {
        const dx = (xx - x) / len,
          dz = (zz - z) / len
        const px = x + dx * next,
          pz = z + dz * next
        next += 6.33
        if (Math.hypot(px + 76, pz) > 365 || (pz < -189 && px > -127 && px < 86)) continue
        const a = read(px - dz * 0.51, pz + dx * 0.51, 1) > 128 ? 1 : -1
        const bx = px - dz * 0.575 * a,
          bz = pz + dx * 0.575 * a
        if (
          read(bx, bz, 1) < 148 ||
          read(px + dz * a, pz - dx * a, 2) < 204 ||
          nearRail(bx, bz, 1.72) ||
          city.roof(bx, bz) != null
        )
          continue
        const axis = vec(dz * a, 0, -dx * a)
        const position = vec(bx, ground(bx, bz) + 6.53, bz).addScaledVector(axis, 1.52)
        if (bulbs.some((b) => b.position.distanceToSquared(position) < 19 ** 2)) continue
        lamps.push(at(bx, bz, Math.atan2(axis.x, axis.z)))
        bulbs.push({ position, axis, level: 85 })
        city.obstacle(bx, bz, 0.096)
      }
      next -= len
    }
  }
  // Sample the AV verge outside the handcrafted streets. Only nearby lamps
  // enter the shared light pool, so fog and tram lighting stay local.
  const networkLights = [],
    bins = []
  const { poles, sample } = land.network
  for (let i = 0; i < poles.length; i += 4) {
    const x = poles[i] / 4,
      z = poles[i + 1] / 4,
      a = poles[i + 2] / 5000
    const stadium = here(x,z)
    if (stadium) {
      if(Math.abs(stadium.u-10)<12 && stadium.v>=66 && stadium.v<80) continue
      const shop = front(stadium.u,stadium.v)
      if (bank(stadium.u,stadium.v)<1 || (Math.abs(shop.x)<11 && shop.z<17 && shop.z>0)) continue
    }
    const surface = sample(x, z)
    if (surface === 7 || surface === 2 || surface === 4 || surface === 3 || nearRail(x, z, 2.5)) continue
    const deck = land.spans.height(x, z)
    const base = Math.max(ground(x, z), deck)
    const axis = vec(Math.sin(a), 0, Math.cos(a))
    const position = vec(x, base + 6.51, z).addScaledVector(axis, 1.52)
    lamps.push(geometry(x, base, z, a))
    if (deck === -Infinity) city.obstacle(x, z, 0.095)
    const name = address(x, z, 28)
    networkLights.push({
      position,
      axis,
      address: name,
      level: 91,
      tint: i % 12 ? 0xffc98d : 0xbbe1ff,
      verge: true,
    })
    if (deck !== -Infinity) continue
    if (surface === 6 && i % 12 === 0) {
      const u = x + axis.z * 1.7,
        v = z - axis.x * 1.7
      if (
        sample(u, v) === 6 &&
        !nearRail(u, v, 2) &&
        [
          [0.29, 0],
          [-0.29, 0],
          [0, 0.29],
          [0, -0.29],
        ].every(([dx, dz]) => Math.abs(ground(u + dx, v + dz) - ground(u, v)) < 0.11)
      ) {
        if (i % 24) bins.push(at(u, v, a))
        else posts.push(at(u, v, a))
        city.obstacle(u, v, i % 24 ? 0.245 : 0.082)
      }
    }
    if (i % 8 === 0) {
      const u = x + axis.x * 2.14,
        v = z + axis.z * 2.14
      if (sample(u, v) === 7 && !nearRail(u, v, 2)) lid(u, v, a)
    }
  }
  instances(cityBin(), bins, 75)
  instances(cover(), covers, 37)
  instances(standard(), lamps, 165)
  instances(crossing(), zebras, 84)
  instances(post(), posts, 60)
  const updateSigns = streetSigns(scene, networkLights)
  return (p) => {
    updateSigns(p)
    let keep = 0
    for (const b of bulbs) if (!b.verge) bulbs[keep++] = b
    bulbs.length = keep
    for (const light of networkLights) {
      if (light.position.distanceToSquared(p) < 158 ** 2) bulbs.push(light)
    }
  }
}
