import { height as H, flights, halfWidth, levelName, run, steps, tread } from './schoolPlan.js'
import { schoolDoors } from './venuePlan.js'
import { rng } from './utils.js'
import { place } from './schulzimmer.js'

const { machine, projector } = place

// Floor plates use the grid of the 1973–75 school. The public drawings
// show EG, 1. OG and 1. UG. Use the regular bay spacing above them.
const subjects = [
  ['Werkstatt', 'Materialkunde', 'Bau', 'Technik'],
  ['Empfang', 'Medienlounge', 'Besprechung', 'Ausstellung'],
  ['Bauplanung', 'Architektur', 'Modellbau', 'Bautechnik'],
  ['Elektrotechnik', 'Elektronik', 'Automation', 'Messtechnik'],
  ['Informatik', 'Mediamatik', 'Netzwerktechnik', 'ICT'],
  ['Allgemeinbildung', 'Mathematik', 'Sprachen', 'Berufsmaturität'],
  ['Zeichensaal', 'Projektatelier', 'Sammlung', 'Studienraum'],
]
const art = [
  ['Druckwerkstatt', 'Werkraum', 'Materiallager'],
  ['Ausstellung', 'Grafik', 'Medien'],
  ['Illustration', 'Typografie', 'Fotografie'],
  ['Modellbau', 'Projektatelier', 'Design'],
]
export function schoolLevel(n) {
  const boxes = [],
    signs = [],
    solids = [],
    areas = [],
    rooms = [],
    random = rng(321 + n * 719)
  const box = (m, x, y, z, w, h, d, rot = 0, tilt = 0) =>
    boxes.push({ m, x, y: y + n * H, z, w, h, d, rot, tilt })
  const solid = (x, z, w, d) => solids.push([x, z, w, d])
  const sign = (text, x, y, z, w, h, style = 'ink', rot = 0) =>
    signs.push({ text, x, y: y + n * H, z, w, h, style, rot })
  const face = (x, z, w, d, m = 'cement', h = H - 0.18) => {
    box(m, x, h / 2, z, w, h, d)
    box('trim', x, 0.071, z, w + 0.018, 0.143, d + 0.018)
    solid(x, z, w, d)
  }
  const wall = (l, r, z, m) => face((l + r) / 2, z, r - l, 0.17, m)
  const end = (x, a, b, m) => face(x, (a + b) / 2, 0.17, b - a, m)
  const pier = (x, z) => {
    face(x, z, 0.44, 0.48, 'pillar')
    box('cement', x, H - 0.37, z, 0.64, 0.34, 0.68)
  }
  function seat(x, z, rot = 0) {
    const s = Math.sin(rot),
      c = Math.cos(rot)
    box('chair', x, 0.45, z, 0.45, 0.054, 0.45, rot)
    box('chair', x + s * 0.21, 0.694, z + c * 0.21, 0.444, 0.44, 0.046, rot)
    for (const side of [-1, 1]) {
      const a = x + c * 0.176 * side,
        b = z - s * 0.176 * side
      box('steel', a, 0.23, b, 0.026, 0.45, 0.032, rot)
      box('steel', a, 0.026, b, 0.036, 0.03, 0.409, rot)
    }
  }
  function floor(l, r, a, b, holes = [], ceiling = H, material = 'tile') {
    areas.push([l, r, a, b])
    function plate(left, right, lo, hi, y, m) {
      if (right > left && hi > lo) box(m, (left + right) / 2, y, (lo + hi) / 2, right - left, 0.128, hi - lo)
    }
    for (const top of [true, false]) {
      const y = top ? ceiling - 0.199 : -0.064,
        m = top ? 'cement' : material
      let x = l
      for (const f of holes) {
        if (top ? n === f.top : n === -1) continue
        const u = Math.min(f.start, f.start + f.dir * run)
        plate(x, u, a, b, y, m)
        plate(u, u + run, a, f.z - halfWidth, y, m)
        plate(u, u + run, f.z + halfWidth, b, y, m)
        x = u + run
      }
      plate(x, r, a, b, y, m)
    }
  }
  function strip(l, r, z, side) {
    const count = Math.round((r - l) / 1.54),
      w = (r - l) / count
    for (let i = 0; i < count; i++) {
      const x = l + w * (i + 0.5)
      box('cement', x, 0.413, z, w, 0.83, 0.28)
      box('cement', x, 3.058, z, w, 0.66, 0.28)
      box('window', x, 1.78, z, w, 2.02, 0.098)
      box('trim', x - w / 2, 1.81, z, 0.084, 2.1, 0.23)
      box('trim', x, 2.362, z, w, 0.055, 0.19)
      box('steel', x, 0.84, z + side * 0.12, w, 0.069, 0.365)
      box('radiator', x, 0.444, z + side * 0.188, w - 0.18, 0.54, 0.205)
      for (let k = 0, kMax = Math.floor(random() * 6); k < kMax; k++)
        box('steel', x, 2.713 - 0.082 * k, z + 0.146 * side, w - 0.065, 0.068, 0.042)
    }
    solid((l + r) / 2, z, r - l, 0.48)
  }
  function light(x, z, y = 3.205, wide = 1.82) {
    box('trim', x, y + 0.056, z, wide, 0.109, 0.314)
    for (const d of [-0.081, 0.081]) box('tube', x, y - 0.018, z + d, wide - 0.099, 0.043, 0.054)
  }
  function bench(x, z, dir = -1) {
    for (let i = -2; i <= 2; i++) box('oak', x, 0.428, z + i * 0.095, 2.06, 0.067, 0.086)
    for (const k of [-1, 1]) {
      box('trim', x + k * 0.754, 0.217, z, 0.08, 0.423, 0.451)
      box('trim', x + k * 0.754, 0.568, z + dir * 0.215, 0.065, 0.473, 0.062)
    }
    for (let y of [0.634, 0.763]) box('oak', x, y, z + dir * 0.21, 2.05, 0.108, 0.056)
    solid(x, z, 2.06, 0.46)
  }
  function desk(x, z, type) {
    box('trim', x, 0.691, z, 1.53, 0.075, 0.76)
    box('birch', x, 0.75, z, 1.62, 0.057, 0.812)
    for (const i of [-1, 1]) {
      for (const k of [-1, 1]) box('steel', x + i * 0.709, 0.35, z + k * 0.316, 0.047, 0.69, 0.048)
      const u = x + i * 0.391
      seat(u, z + 0.624 + random() * 0.152, random() * 0.28 - 0.14)
      if (/Informatik|Mediamatik|Netzwerk|ICT|Elektr|Fotograf|Automation/.test(type)) {
        box('trim', u, 0.94, z - 0.08, 0.065, 0.32, 0.08)
        box('trim', u, 1.156, z - 0.08, 0.665, 0.397, 0.067)
        box(random() < 0.21 ? 'screen' : 'dark', u, 1.156, z - 0.04, 0.613, 0.349, 0.012)
        box('trim', u, 0.798, z + 0.218, 0.439, 0.028, 0.13)
      } else if (/Architektur|Modell|Projekt|Design|Ausstellung/.test(type)) {
        for (let j = 0; j < 4; j++) {
          const h = 0.08 + random() * 0.3
          box(
            j === 1 ? 'oak' : 'paper',
            u + j * 0.131 - 0.202,
            0.779 + h / 2,
            z + Math.sin(j) * 0.099,
            0.125,
            h,
            0.193,
          )
        }
      } else {
        box('paper', u, 0.792, z, 0.282, 0.018, 0.385, random() * 0.57)
        box('wine', u + 0.185, 0.792, z, 0.022, 0.02, 0.187, -0.12)
      }
    }
    solid(x, z + 0.31, 1.64, 1.43)
  }
  function classroom(left, right, z, dir, depth, name, index) {
    const lo = Math.min(z, z + dir * depth),
      hi = Math.max(z, z + dir * depth)
    const x = (left + right) / 2,
      w = right - left,
      v = (lo + hi) / 2
    const door = left + (n === 0 && left === -2.9 ? 2.1 : 1.41)
    rooms.push({ name, left, right, lo, hi, door, z, dir })
    floor(left, right, lo, hi)
    end(left, lo, hi)
    wall(left, door - 0.77, z)
    wall(door + 0.77, right, z)
    for (const s of [-1, 1]) box('trim', door + s * 0.77, 1.225, z, 0.091, 2.45, 0.24)
    box('trim', door, 2.872, z, 1.64, 0.905, 0.192)
    box('window', door, 2.985, z, 1.402, 0.398, 0.227)
    box('oak', door - 0.684, 1.204, z + dir * 0.647, 0.089, 2.408, 1.29)
    solid(door - 0.684, z + dir * 0.647, 0.089, 1.29)
    box('steel', door - 0.6, 1.012, z + dir * 1.122, 0.166, 0.038, 0.18)
    sign(
      levelName(n) + '   ' + index + '   ' + name,
      door,
      2.596,
      z - dir * 0.112,
      1.518,
      0.266,
      'ink',
      dir < 0 ? 0 : Math.PI,
    )
    strip(left, right, z + dir * depth, -dir)
    sign(name, right - 0.12, 1.57, v, Math.min(depth - 1.24, 4.41), 1.44, 'board', -Math.PI / 2)
    box('steel', right - 0.171, 0.805, v, 0.216, 0.074, Math.min(depth - 1.16, 4.49))
    if (w < 5.1) {
      box('oak', x, 0.41, v + dir * 1.51, w - 0.64, 0.82, 0.54)
      solid(x, v + dir * 1.51, w - 0.64, 0.54)
      for (let i = 0; i < 8; i++)
        box(
          i % 3 ? 'paper' : 'wine',
          x + 0.056 * Math.sin(i),
          0.847 + 0.043 * i,
          v + dir * 1.51,
          0.37,
          0.043,
          0.314,
          i * 0.256,
        )
    }
    for (let j = 0; j < Math.floor((w - 2.6) / 2.32); j++)
      for (const d of [-1, 1]) desk(left + 3.286 + j * 2.32, v + d * depth * 0.213, name)
    light(x, v)
    if (w > 9) light(left + 1.82, v)
    if (w > 8 && !(!n && z === -7.5)) {
      const num = Math.floor((w - 4.7) / 0.45)
      for (let i = 0; i < num; i++) {
        const a = left + 3.9 + i * 0.45
        box('locker', a, 1.011, z - dir * 0.33, 0.437, 2.01, 0.446)
        box('trim', a + 0.159, 1.06, z - dir * 0.569, 0.041, 0.178, 0.036)
        for (let j = 0; j < 4; j++) box('trim', a, 1.76 - j * 0.048, z - dir * 0.567, 0.19, 0.018, 0.015)
        box('paper', a, 1.458, z - dir * 0.563, 0.148, 0.075, 0.014)
      }
      solid(left + 3.9 + (num - 1) * 0.225, z - dir * 0.33, num * 0.45, 0.47)
    }
  }
  function row(cuts, z, dir, depth, names, first) {
    for (let i = 1; i < cuts.length; i++)
      classroom(cuts[i - 1], cuts[i], z, dir, depth, names[(i - 1) % names.length], first + i)
    end(cuts.at(-1), Math.min(z, z + dir * depth), Math.max(z, z + dir * depth))
  }
  // The two cut-outs in the technical block open off the same gallery.
  // Both arrows in the existing plan point away from the middle.
  function staircase(f) {
    const { start: x, z, dir, top } = f
    const span = steps * tread,
      mid = run - 2 * span,
      dy = H / (2 * steps)
    const at = (t) => x + dir * t
    for (const side of [-1, 1]) {
      const edge = z + side * halfWidth
      solid(at(run / 2), edge, run - 0.12, 0.088)
      if (n === top || n === -1) {
        for (let i = 0; i < 18; i++)
          box('trim', at(0.1 + (i * (run - 0.2)) / 17), 0.512, edge, 0.04, 1.024, 0.043)
        box('oak', at(run / 2), 1.027, edge, run, 0.073, 0.084)
      }
    }
    if (n === -1 || n === top) {
      const u = at(n === -1 ? run : 0)
      solid(u, z, 0.09, 2 * halfWidth)
      for (let k = -3; k <= 3; k++) box('trim', u, 0.53, z + k * 0.312, 0.047, 1.06, 0.047)
      box('oak', u, 1.055, z, 0.086, 0.077, 2 * halfWidth)
    }
    if (n === top) return
    for (let j = 0; j < 2; j++) {
      const off = j * (span + mid)
      for (let i = 0; i < steps; i++) {
        const y = (j * steps + i + 1) * dy,
          u = at(off + (i + 0.5) * tread)
        box('cement', u, y - 0.14, z, tread + 0.002, 0.28, halfWidth * 2)
        box('trim', u - dir * (tread / 2 - 0.027), y + 0.003, z, 0.051, 0.009, halfWidth * 2)
        for (const side of [-1, 1])
          box('trim', u, y + 0.447, z + side * (halfWidth - 0.066), 0.036, 0.986, 0.039)
      }
      for (const side of [-1, 1]) {
        const a = z + side * (halfWidth - 0.06)
        const angle = -dir * Math.atan2(H / 2, span)
        for (const [m, h, w] of [
          ['oak', 1.034, 0.076],
          ['trim', 0.201, 0.036],
          ['cement', -0.238, 0.19],
        ]) {
          box(
            m,
            at(off + span / 2),
            H * (0.25 + j * 0.5) + h,
            a,
            0.091,
            w,
            Math.hypot(span, H / 2),
            Math.PI / 2,
            angle,
          )
        }
      }
    }
    box('cement', at(run / 2), H / 2 - 0.119, z, mid, 0.238, halfWidth * 2)
    for (const side of [-1, 1]) {
      const a = z + side * (halfWidth - 0.06)
      box('oak', at(run / 2), H / 2 + 1.034, a, mid + 0.056, 0.076, 0.09)
      for (let k = -3; k <= 3; k++) box('trim', at(run / 2 + k * 0.266), H / 2 + 0.51, a, 0.034, 1.029, 0.043)
    }
  }
  function gallery(l, r, lo, hi, stairs) {
    floor(l, r, lo, hi, stairs)
    end(l, lo, hi)
    end(r, lo, hi)
    for (const stair of stairs) staircase(stair)
    const center = (lo + hi) / 2
    for (let x = Math.ceil(l / 5.4) * 5.4; x < r - 0.9; x += 5.4) {
      if (stairs.some((f) => Math.abs(x - (f.start + (f.dir * run) / 2)) < run / 2 + 1)) continue
      light(x, center)
    }
    for (const side of [-1, 1]) {
      const rot = (-side * Math.PI) / 2
      const x = side < 0 ? l + 0.103 : r - 0.103
      sign(levelName(n), x, 1.81, center, 2.09, 1.2, 'red', rot)
    }
    for (let i = 0; i < 23; i++) {
      const x = l + random() * (r - l),
        z = lo + 0.52 + random() * (hi - lo - 1.04)
      if (stairs.some((f) => Math.abs(z - f.z) < 1.42)) continue
      box('paper', x, 0.007 + i * 0.00021, z, 0.21, 0.008, 0.294, random() * 3)
    }
  }
  function windbreak(d) {
    const side = d.dx === 1,
      rot = side ? Math.PI / 2 : 0
    const slab = (x, y, z, w, h, depth, m) =>
      box(m, d.x + x * d.dz + z * d.dx, y, d.z - x * d.dx + z * d.dz, w, h, depth, rot)
    // As many panes as on the outside, one of them boarded up.
    const panes = side ? 6 : 4, pane = d.width / panes
    slab(0, 1.67, 0, d.width, 3.36, 0.083, 'entry')
    slab(pane * (side ? -1.5 : -0.5), 1.22, -0.052, pane - 0.08, 2.3, 0.03, 'birch')
    for (let k = -panes / 2; k <= panes / 2; k++) slab(k * pane, 1.681, -0.065, 0.082, 3.364, 0.087, 'trim')
    solid(d.x, d.z, side ? 0.145 : d.width, side ? d.width : 0.145)
    for (let k = -3; k <= 3; k++) {
      if (k !== 0) slab((k * d.width) / 6, 1.68, -3.14, 0.09, 3.36, 0.093, 'trim')
    }
    for (const h of [0.21, 1.04, 2.32]) slab(0, h, -0.09, d.width, 0.074, 0.069, 'steel')
    for (const s of [-1, 1]) {
      // Leaves of the double door in the middle.
      slab(s * pane * 0.5, 0.2, -0.075, pane - 0.1, 0.34, 0.07, 'trim')
      slab(s * pane * 0.5, 2.32, -0.08, pane - 0.06, 0.15, 0.08, 'trim')
      slab(0.14 * s, 1.17, -0.165, 0.045, 0.62, 0.05, 'steel')
      for (const h of [0.93, 1.41]) slab(0.14 * s, h, -0.12, 0.035, 0.035, 0.08, 'steel')
      const a = s * d.width * 0.337
      slab(a, 1.63, -3.14, d.width * 0.324, 3.26, 0.066, 'dark')
      solid(
        d.x + a * d.dz - 3.14 * d.dx,
        d.z - a * d.dx - 3.14 * d.dz,
        side ? 0.092 : d.width * 0.324,
        side ? d.width * 0.324 : 0.092,
      )
      slab(a, 1.38, -3.182, d.width * 0.26, 1.54, 0.018, 'locker')
      slab(a, 1.38, -3.098, d.width * 0.26, 1.54, 0.018, 'locker')
    }
    // The two flanks close the lobby between the facade and the inner doors.
    for (const s of [-1, 1]) {
      const a = (s * d.width) / 2
      slab(a, 1.68, -1.57, 0.066, 3.36, 3.14, 'dark')
      for (const z of [-0.82, -2.32]) slab(a, 1.38, z, 0.102, 1.54, 1.2, 'locker')
      for (const z of [-0.06, -1.57, -3.08]) slab(a, 1.68, z, 0.11, 3.36, 0.09, 'trim')
      slab(a, 0.071, -1.57, 0.114, 0.143, 3.14, 'trim')
      solid(d.x + a * d.dz - 1.57 * d.dx, d.z - a * d.dx - 1.57 * d.dz, side ? 3.14 : 0.11, side ? 0.11 : 3.14)
    }
    slab(0, 2.858, -3.14, d.width, 0.947, 0.124, 'trim')
    slab(0, 0.008, -1.622, d.width - 0.127, 0.015, 2.99, 'mat')
    sign('↑  Ausgang', d.x - 3.23 * d.dx, 2.65, d.z - 3.23 * d.dz, 1.69, 0.369, 'exit', Math.PI + rot)
  }
  gallery(-27.8, 20.8, -14, -7.5, [flights[1], flights[0]])
  if (n === 0) {
    // The front row steps back around the middle pair of structural bays.
    row([-21, -12, -8.9], -7.5, 1, 7.5, ['Besprechung', 'Archiv'], 0)
    floor(-8.9, 6, -7.5, -5.4)
    row([-8.9, -2.9, 1.6, 6], -5.4, 1, 5.4, ['Sekretariat', 'Büro', 'Sitzung'], 2)
    row([6, 13.5, 21], -7.5, 1, 7.5, ['Empfang', 'Medienlounge'], 5)
    for (const u of [-2.9, 3.06]) pier(u, -7.43)
  } else if (n < 5)
    row(n === -1 ? [-21, -12, 0, 6, 21] : [-21, -12, -6, 6, 21], -7.5, 1, 7.5, subjects[n + 1], 0)
  else strip(-21, 20.8, -7.5, -1)
  wall(-27.8, -21, -7.5)
  if (n > 0) {
    row(
      [-27.8, -15.8, -3.9, 5.2, 14.3],
      -14,
      -1,
      8.2,
      [...subjects[n + 1].slice(2), 'Projektraum', 'Seminar'],
      4,
    )
    wall(14.3, 20.8, -14)
  } else {
    wall(-27.8, -12.4, -14)
    wall(n === 0 ? 8.55 : 14.3, 20.8, -14)
  }
  for (const x of [-22, 16]) {
    if (n <= 0 || x > 0) bench(x, -13.55, -1)
    if (n <= 0 || x > 0) sign('INFO', x, 1.67, -13.887, 2.52, 1.14, 'notice')
  }
  // Wayfinding on the concrete piers, clear of both gallery routes.
  if (n > 0) {
    const x = -1.6
    box('trim', x, 2.908, -10.945, 0.09, 0.452, 2.189)
    for (const d of [-1, 1]) {
      sign(levelName(n), x + d * 0.061, 2.913, -10.945, 2.16, 0.423, 'ink', (d * Math.PI) / 2)
      box('steel', x, 3.22, -10.945 + d * 0.933, 0.023, 0.36, 0.033)
    }
  }
  if (n <= 2) {
    gallery(26.5, 74.6, -42.6, -36.3, [flights[2]])
    row([38.6, 50.6, 62.5, 74.6], -36.3, 1, 7.5, art[n + 1], 0)
    row([26.5, 38.6, 50.6, 62.7], -42.6, -1, 8.36, ['Atelier', 'Werkschau', 'Studienraum'], 3)
    wall(62.7, 74.6, -42.6)
    if (n !== 0) wall(26.5, 38.6, -36.3)
    for (let i = 0; i < 4; i++) {
      const x = 41.4 + i * 1.705,
        z = -41.77
      box('birch', x, 0.451, z, 0.795, 0.902, 0.795)
      solid(x, z, 0.795, 0.795)
      for (let j = 0; j < 5; j++)
        box(
          ['paper', 'oak', 'wine', 'locker', 'paper'][j],
          x,
          0.98 + j * 0.136,
          z,
          0.53,
          0.137,
          0.41,
          (i + j) * 0.385,
        )
    }
  }
  if (n === 0) {
    // The recessed west entrance leads parallel to the stairs, into a
    // column hall shared by the auditorium and the link to the studios.
    floor(-12.4, 8.55, -32, -14)
    end(8.55, -16.13, -14)
    end(8.55, -31.99, -21.75)
    end(-12.4, -32, -14)
    wall(-12.4, -9.6, -32)
    windbreak(schoolDoors[0])
    for (const x of [-8.86, -2.89, 3.06]) {
      for (const z of [-14.28, -21.86, -28.56]) pier(x, z)
    }
    for (const z of [-16.65, -21.9, -27.3]) for (const x of [-10.8, -5.4, 0, 5.4]) light(x, z)
    for (const z of [-14.28, -21.86, -28.56]) box('cement', -1.92, 3.067, z, 20.9, 0.435, 0.47)
    bench(-8.86, -22.48)
    bench(-2.89, -22.48)
    box('oak', -10.6, 0.54, -17.81, 1.29, 1.08, 5.16)
    box('trim', -10.6, 1.104, -17.81, 1.4, 0.105, 5.23)
    solid(-10.6, -17.81, 1.4, 5.23)
    sign('Information', -9.88, 0.762, -17.81, 2.08, 0.34, 'ink', Math.PI / 2)
    sign('GBS', -12.282, 1.99, -17.64, 2.1, 2.497, 'graphic', Math.PI / 2)
    sign('23:47', -12.28, 2.33, -20.129, 0.761, 0.761, 'clock', Math.PI / 2)
    sign('←  Technik       Aula  →', 0.234, 2.815, -18.89, 3.91, 0.459, 'ink', Math.PI / 2)
    box('trim', 0.176, 2.815, -18.89, 0.097, 0.48, 3.92)
    for (const z of [-20.46, -17.32]) box('steel', 0.178, 3.19, z, 0.027, 0.371, 0.027)
    // South end of the hall, double-height auditorium and side passage.
    floor(-9.6, 5.63, -52, -32, [], 2 * H, 'parquet')
    wall(-9.6, 0.31, -32, 'oak')
    wall(3.16, 5.63, -32, 'oak')
    box('oak', -1.985, 4.62, -32, 15.23, 4.725, 0.19)
    sign('Aula', 1.734, 2.62, -31.885, 2.55, 0.435)
    for (const x of [5.63, -9.6]) face(x, -42, 0.198, 20, 'oak', 2 * H - 0.18)
    face(-1.985, -52, 15.25, 0.198, 'oak', 2 * H - 0.18)
    rooms.push({ name: 'Aula', left: -9.6, right: 5.63, lo: -52, hi: -32 })
    box('dark', -1.98, 0.112, -50.18, 14.87, 0.224, 3.41)
    solid(-1.98, -50.18, 14.87, 3.41)
    sign('GBS', -1.98, 3.42, -51.81, 8.29, 4.733, 'projection')
    box('oak', 1.05, 0.814, -49.32, 0.64, 1.22, 0.732)
    solid(machine.x, machine.z, 0.8, 1.14)
    // Trolley of the overhead projector, see schoolModels.js.
    solid(projector.x, projector.z, projector.w, projector.d)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 20; j++)
        box(
          j % 2 ? 'navy' : 'blue',
          -1.98 + s * (4.17 + j * 0.158),
          3.42,
          -51.31 + (j % 2) * 0.071,
          0.174,
          6.27,
          0.176,
        )
      for (let i = 0; i < 11; i++) {
        const z = -46.32 + i * 1.136
        for (let j = 0; j < 9; j++) {
          const x = -1.98 + s * (1.03 + j * 0.607)
          seat(x, z)
          if ((i + 3 * j) % 5 === 1) box('paper', x, 0.736, z + 0.243, 0.311, 0.247, 0.012)
        }
        solid(-1.98 + s * 3.46, z + 0.064, 5.38, 0.548)
      }
      for (let k = 0; k < 4; k++) light(-1.98 + s * 3.4, -35.4 - k * 4.28, 6.69, 1.38)
    }
    floor(5.63, 26.5, -36.3, -32)
    wall(8.55, 26.5, -32)
    wall(5.63, 26.5, -36.3)
    for (const x of [10.8, 16.2, 21.6, 27]) light(x, -34.23)
    sign('Schule für Gestaltung  →', 7.012, 1.68, -36.191, 2.472, 0.395)
    sign('SfG', 21.223, 1.69, -36.19, 1.78, 2.203, 'graphic')
    floor(26.5, 38.6, -36.3, -31.65)
    wall(26.5, 32.925, -31.65)
    wall(38.275, 38.6, -31.65)
    end(26.5, -32, -31.65)
    windbreak(schoolDoors[1])
    light(35.1, -33.38)
    // Deep concrete reveals, glazed display cases and old exhibition posters.
    for (const x of [10.23, 15.95, 21.67]) {
      pier(x, -32.29)
      box('oak', x + 2.63, 0.55, -32.39, 4.256, 1.1, 0.644)
      box('trim', x + 2.63, 1.111, -32.39, 4.303, 0.048, 0.694)
      solid(x + 2.63, -32.39, 4.3, 0.694)
      for (let i = 0; i < 8; i++) {
        const h = 0.079 + random() * 0.27
        box(i % 3 ? 'paper' : 'oak', x + 1.34 + i * 0.32, 1.132 + h / 2, -32.48, 0.256, h, 0.296, i * 0.134)
      }
    }
    sign('Aula     ·    Technik   →', 31.03, 1.724, -31.77, 3.123, 0.412, 'ink', Math.PI)
  }
  if (n === -1) {
    floor(-12.4, 14.3, -30.5, -14)
    end(-12.4, -30.5, -14)
    end(14.3, -30.5, -14)
    strip(-12.4, 14.3, -30.5, 1)
    rooms.push({ left: -12.4, right: 14.3, lo: -30.5, hi: -14, name: 'mampf.' })
    for (const x of [-10.8, -5.4, 0, 5.4, 10.8]) {
      for (const z of [-16.65, -21.9, -27.3]) light(x, z)
      for (const z of [-18.77, -24.1, -27.82]) desk(x, z, 'Mensa')
    }
    for (const x of [-8.86, -2.89, 3.06]) {
      pier(x, -15.87)
      pier(x, -22.12)
    }
    sign('mampf.', -12.28, 1.864, -18.73, 4.471, 1.258, 'menu', Math.PI / 2)
  }
  return { boxes, signs, solids, areas, rooms }
}
