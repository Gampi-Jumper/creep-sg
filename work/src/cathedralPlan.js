import { viewpoint } from './venuePlan.js'
import { clamp, vec } from './utils.js'

// The cathedral on the surveyed shell of the city model. The origin lies below the
// dome, local +X points to the choir and the Klosterplatz, local -Z to the north.
export const church = { x: 23.754, z: 111.29, angle: 0.31 }
export const churchFloor = 24.72
// Three aisles of the same height, crossed in the middle by the round of the dome.
export const hall = { half: 13, end: 47, round: 17.6, ring: 10.8, aisle: 7.6, bays: [19.5, 28.5, 37.5, 46.5] }
const cos = Math.cos(church.angle), sin = Math.sin(church.angle)
export function churchXY(x, z) {
  const dx = x - church.x, dz = z - church.z
  return { x: dx * cos - dz * sin, z: dx * sin + dz * cos }
}
export const inCity = ({ x, z }, look = 0) => {
  const at = viewpoint(church, x, z, look, 0)
  return { x: at.x, z: at.z, yaw: at.yaw }
}

// Seven candles in the order of the church, from the portal through the nave to the altar.
export const candles = [
  { x: 8.6, z: -13.1, name: 'Rotunde Nord' },
  { x: -8.6, z: 13.1, name: 'Rotunde Süd' },
  { x: -29.4, z: -11.2, name: 'Seitenschiff Nord' },
  { x: -36.6, z: 11.2, name: 'Seitenschiff Süd' },
  { x: -44.6, z: 0, name: 'Orgelempore' },
  { x: 33, z: 10.9, name: 'Chorgestühl' },
  { x: 41.4, z: 2.7, name: 'Hochaltar' },
]
export const place = {
  door: { x: 0, z: -17.6 },
  field: { x: 0, z: -13.9, r: 1.1 },
  retry: { x: 0, z: -16.2 },
  // The eternal light under the dome. Nobody ever puts this one out.
  source: { x: 0, z: 0 },
  sacristy: { x: 45.9, z: 10.6 },
  crypt: { x: 46.2, z: -10.4 },
  altar: { x: 37.6, z: 0 },
  reward: { x: 2.4, z: -2.2 },
}
export const flameHeight = 1.78
// The coffin of the funeral in the west of the rotunda, the head towards the altar.
// top is the height of the lid above the floor. The holes for the six nails lie on it.
export const coffin = { x: -5.2, z: 0, length: 2.1, width: 0.74, bier: 0.62, top: 1.17 }
export const holes = [-0.72, 0, 0.72].flatMap((dx) => [-1, 1].map((s) => ({ x: coffin.x + dx, z: s * 0.26 })))
// The brass plate with the name, at the head end. A black ribbon hides it until the end.
export const plate = { x: coffin.x + 0.86, z: 0 }
// The photograph of the dead on an easel at the head, facing the pews.
export const easel = { x: -3.55, z: 0, glass: -3.62, half: 0.23, low: 1.25, high: 1.87 }
// Four tall candlesticks at the corners.
export const tapers = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => ({ x: coffin.x + a * 1.32, z: b * 0.62 }))
export const taperHeight = 1.62
// The surveyed wall stands 2.5 m outside of the plaster. Steps lead down from the portal.
export const portal = { x: 0, z: -20.09 }
export const doorstep = inCity({ x: 0, z: -22 }, Math.PI)

export const pews = { rows: 16, first: -40.2, step: 1.28, from: 1.15, to: 6, depth: 0.44 }
export const pewX = (i) => pews.first + i * pews.step
// Seats, j counts outwards from the centre aisle.
export const seatAt = (i, side, j) => ({ x: pewX(i), z: side * (pews.from + 0.42 + j * 0.62), i, side, j })
export const seatsPerRow = 7

const mirror = [-1, 1]
export const rounds = []
export const solids = []
// Those that hide somebody standing behind them.
export const tall = { rounds: [], solids: [] }
function block(x, z, w, d, high = false) {
  solids.push([x, z, w, d])
  if (high) tall.solids.push([x, z, w, d])
}
function post(x, z, r, high = false) {
  rounds.push([x, z, r])
  if (high) tall.rounds.push([x, z, r])
}
for (const s of mirror)
  for (const k of mirror) for (const x of hall.bays.slice(0, 3)) block(s * x, k * hall.aisle, 1.9, 1.9, true)
for (let i = 0; i < 8; i++) {
  const a = ((i + 0.5) * Math.PI) / 4
  post(hall.ring * Math.cos(a), hall.ring * Math.sin(a), 1.12, true)
}
for (let i = 0; i < pews.rows; i++)
  for (const s of mirror) block(pewX(i), (s * (pews.from + pews.to)) / 2, pews.depth, pews.to - pews.from)
for (const { x, z } of candles) post(x, z, 0.24)
post(place.source.x, place.source.z, 0.62)
block(coffin.x, coffin.z, coffin.length + 0.12, coffin.width + 0.14)
post(easel.x, easel.z, 0.3)
for (const { x, z } of tapers) post(x, z, 0.13)
// Wrought-iron screen of the choir: the gate in the middle and a small one in the south aisle.
const grille = hall.bays[0]
export const screens = [[-6.65, -1.35], [1.35, 6.65], [-13, -8.55], [8.55, 9.9], [11.7, 13]]
for (const [a, b] of screens) block(grille, (a + b) / 2, 0.22, b - a)
// Choir stalls close the choir against the aisles.
export const stalls = [[20.5, 27.5], [29.5, 36.5]]
for (const s of mirror) for (const [a, b] of stalls) block((a + b) / 2, s * 7.15, b - a, 1.3, true)
block(45.2, 0, 3.6, 6.6, true)
export const boxes = [[-24, -12.3], [-33.2, 12.3], [-42, -12.3], [24, 12.3], [24, -12.3]]
for (const [x, z] of boxes) block(x, z, 2.7, 1.4, true)
export const columns = [[-41.9, 4.4], [-41.9, -4.4], [-41.9, 9.8], [-41.9, -9.8]]
for (const [x, z] of columns) post(x, z, 0.36)
// Benches somebody has dragged to the portal, without much success.
export const barricade = [[-4.6, -14.7, 2.7, 0.5], [3.9, -15.6, 2.5, 0.5], [-13.2, 5.2, 0.5, 3]]
for (const [x, z, w, d] of barricade) block(x, z, w, d)
export const offertory = [2.3, -16.6]
post(...offertory, 0.28)

const inside = (x, z, r) =>
  (Math.abs(z) <= hall.half - r && Math.abs(x) <= hall.end - r) || Math.hypot(x, z) <= hall.round - r
const inBox = ([u, v, w, d], x, z, r) => Math.abs(x - u) < w / 2 + r && Math.abs(z - v) < d / 2 + r
export const free = (x, z, r = 0.235) =>
  inside(x, z, r) && !solids.some((b) => inBox(b, x, z, r)) && !rounds.some(([u, v, R]) => (x - u) ** 2 + (z - v) ** 2 < (R + r) ** 2)

// Moves along walls, benches and round pillars instead of getting stuck on them.
export function slide(x0, z0, x1, z1, r = 0.235) {
  let x = x1, z = z1
  if (!inside(x, z, r)) {
    const d = Math.hypot(x, z), k = (hall.round - r - 0.001) / d
    if (Math.abs(z) > hall.half - r && Math.abs(x * k) < 11.9) {
      x *= k
      z *= k
    } else if (inside(x1, z0, r)) z = z0
    else if (inside(x0, z1, r)) x = x0
    else [x, z] = [x0, z0]
  }
  for (const b of solids) {
    if (!inBox(b, x, z, r)) continue
    if (!inBox(b, x, z0, r)) z = z0
    else if (!inBox(b, x0, z, r)) x = x0
    else [x, z] = [x0, z0]
  }
  for (const [u, v, R] of rounds) {
    const d = Math.hypot(x - u, z - v), far = R + r + 0.001
    if (d >= far || d < 1e-6) continue
    x = u + ((x - u) * far) / d
    z = v + ((z - v) * far) / d
  }
  return free(x, z, r) ? { x, z } : { x: x0, z: z0 }
}

export function churchStep(player, dt) {
  const { church: a, p, v } = player
  const to = slide(a.x, a.z, a.x + (cos * v.x - sin * v.z) * dt, a.z + (sin * v.x + cos * v.z) * dt)
  const vx = (to.x - a.x) / dt, vz = (to.z - a.z) / dt
  Object.assign(a, to)
  v.x = cos * vx + sin * vz
  v.z = -sin * vx + cos * vz
  v.y = 0
  const at = inCity(a)
  p.set(at.x, churchFloor + 0.018, at.z)
  player.grounded = true
}

export function churchDoor(player) {
  if (player.ride || player.tunnel || player.bore || player.school || player.mall) return false
  if (player.church) return Math.abs(player.church.x - place.door.x) < 1.7 && player.church.z < place.door.z + 1.9
  const { x, z } = churchXY(player.p.x, player.p.z)
  return Math.abs(x - portal.x) < 1.9 && z < portal.z && z > portal.z - 3.1
}
export function standInChurch(player, { x, z }, look = Math.PI) {
  const at = inCity({ x, z }, look)
  player.church = { x, z }
  player.yaw = at.yaw
  player.pitch = -0.02
  player.p.set(at.x, churchFloor + 0.018, at.z)
  player.eyeY = player.p.y
  player.v.setScalar(0)
  player.grounded = true
  player.clear()
}
export function useChurch(player) {
  if (!player.church) return standInChurch(player, place.retry)
  player.reset({ ...doorstep, yaw: doorstep.yaw + Math.PI })
}
export function churchLabel({ x, z }) {
  const part =
    Math.abs(x) < hall.bays[0]
      ? 'Rotunde'
      : x < -41.4
        ? 'Orgelempore'
        : Math.abs(z) > hall.aisle
          ? z < 0 ? 'Nördliches Seitenschiff' : 'Südliches Seitenschiff'
          : x < 0 ? 'Langhaus' : 'Chor'
  return 'Kathedrale · ' + part
}

// The floor for the infected, with the interface of streetNavigation. A bitmap of
// 10 cm answers every question about space, a coarser one carries the way to a goal.
const fine = 0.1, coarse = 0.32
const left = -hall.end, top = -hall.round
const W = Math.ceil((2 * hall.end) / fine), H = Math.ceil((2 * hall.round) / fine)
const cols = Math.ceil((2 * hall.end) / coarse), rowsOf = Math.ceil((2 * hall.round) / coarse)
let space = null, cells = null, shade = null
function survey() {
  space = new Uint8Array(W * H)
  shade = new Uint8Array(W * H)
  // A little more than a body needs, so that nobody hangs on a corner of the paths.
  const r = 0.27
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) space[j * W + i] = inside(left + (i + 0.5) * fine, top + (j + 0.5) * fine, r) ? 1 : 0
  const stamp = (map, value, u, v, w, d, round) => {
    for (let j = Math.max(0, Math.floor((v - d - top) / fine)); j < Math.min(H, (v + d - top) / fine); j++)
      for (let i = Math.max(0, Math.floor((u - w - left) / fine)); i < Math.min(W, (u + w - left) / fine); i++) {
        const x = left + (i + 0.5) * fine - u, z = top + (j + 0.5) * fine - v
        if (round ? x * x + z * z < w * w : Math.abs(x) < w && Math.abs(z) < d) map[j * W + i] = value
      }
  }
  for (const [u, v, w, d] of solids) stamp(space, 0, u, v, w / 2 + r, d / 2 + r)
  for (const [u, v, R] of rounds) stamp(space, 0, u, v, R + r, R + r, true)
  for (const [u, v, w, d] of tall.solids) stamp(shade, 1, u, v, w / 2, d / 2)
  for (const [u, v, R] of tall.rounds) stamp(shade, 1, u, v, R, R, true)
  cells = new Uint8Array(cols * rowsOf)
  for (let j = 0; j < rowsOf; j++) for (let i = 0; i < cols; i++) cells[j * cols + i] = room(left + (i + 0.5) * coarse, top + (j + 0.5) * coarse) ? 1 : 0
}
const look = (map, x, z) => {
  const i = Math.floor((x - left) / fine), j = Math.floor((z - top) / fine)
  return i >= 0 && j >= 0 && i < W && j < H ? map[j * W + i] : 0
}
const room = (x, z) => look(space, x, z) === 1
function line(map, good, a, b) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.08)
  for (let i = 1; i <= n; i++) if (look(map, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n) !== good) return false
  return true
}
// Steps from every cell to the goal, shared by everybody with the same goal.
const fields = new Map()
function fieldTo(goal) {
  let best = -1, near = Infinity
  const gi = Math.floor((goal.x - left) / coarse), gj = Math.floor((goal.z - top) / coarse)
  for (let j = gj - 3; j <= gj + 3; j++)
    for (let i = gi - 3; i <= gi + 3; i++) {
      if (i < 0 || j < 0 || i >= cols || j >= rowsOf || !cells[j * cols + i]) continue
      const d = Math.hypot(left + (i + 0.5) * coarse - goal.x, top + (j + 0.5) * coarse - goal.z)
      if (d < near) {
        near = d
        best = j * cols + i
      }
    }
  if (best < 0) return null
  if (fields.has(best)) return fields.get(best)
  const steps = new Uint16Array(cols * rowsOf).fill(65535), queue = new Int32Array(cols * rowsOf)
  let head = 0, tail = 0
  steps[best] = 0
  queue[tail++] = best
  while (head < tail) {
    const c = queue[head++], d = steps[c] + 1, i = c % cols
    for (const n of [i ? c - 1 : -1, i < cols - 1 ? c + 1 : -1, c - cols, c + cols])
      if (n >= 0 && n < cells.length && cells[n] && steps[n] > d) {
        steps[n] = d
        queue[tail++] = n
      }
  }
  if (fields.size > 24) fields.delete(fields.keys().next().value)
  fields.set(best, steps)
  return steps
}
// The furthest visible points on the way. Two of them are enough, as everybody looks again soon.
export function wayTo(from, to) {
  if (!space) survey()
  if (line(space, 1, from, to)) return [to]
  const steps = fieldTo(to)
  if (!steps) return [to]
  let i = clamp(Math.floor((from.x - left) / coarse), 0, cols - 1), j = clamp(Math.floor((from.z - top) / coarse), 0, rowsOf - 1)
  if (steps[j * cols + i] === 65535) {
    let best = 65535, at = null
    for (let v = Math.max(0, j - 2); v <= Math.min(rowsOf - 1, j + 2); v++)
      for (let u = Math.max(0, i - 2); u <= Math.min(cols - 1, i + 2); u++)
        if (steps[v * cols + u] < best) {
          best = steps[v * cols + u]
          at = [u, v]
        }
    if (!at) return [to]
    ;[i, j] = at
  }
  const spot = () => ({ x: left + (i + 0.5) * coarse, z: top + (j + 0.5) * coarse })
  const way = []
  let here = from, last = spot()
  for (let n = 0; n < 700 && steps[j * cols + i] > 0; n++) {
    let best = steps[j * cols + i], ni = i, nj = j
    for (let v = -1; v <= 1; v++)
      for (let u = -1; u <= 1; u++) {
        const a = i + u, b = j + v
        if (a < 0 || b < 0 || a >= cols || b >= rowsOf || (u && v && (!cells[j * cols + a] || !cells[b * cols + i]))) continue
        const s = steps[b * cols + a] + (u && v ? 0.5 : 0)
        if (s < best) {
          best = s
          ni = a
          nj = b
        }
      }
    if (ni === i && nj === j) break
    ;[i, j] = [ni, nj]
    const next = spot()
    if (!line(space, 1, here, next)) {
      way.push(last)
      if (way.length === 2) return way
      here = last
    }
    last = next
  }
  way.push(to)
  return way
}
export const spacious = (x, z) => {
  if (!space) survey()
  return room(x, z)
}
export const visible = (a, b) => {
  if (!space) survey()
  return line(shade, 0, a, b)
}
export const straight = (a, b) => {
  if (!space) survey()
  return line(space, 1, a, b)
}
export const onFloor = (p, x, z, y = 0) => {
  const at = inCity({ x, z })
  p.set(at.x, churchFloor + y + 0.018, at.z)
  p.at = { x, z }
  return p
}
export const floorPoint = (x, z, y) => onFloor(vec(), x, z, y)
