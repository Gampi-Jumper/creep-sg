import { height as H, run, front, back, levelName } from './schoolPlan.js'
import { rng } from './utils.js'

// Box centres and extents are in metres. The same plan drives the meshes,
// collision and the indoor radar. Material names are resolved by school.js.
export function schoolLevel(b, n) {
  const W = b.width,
    rooms = b.floors[n],
    main = W > 18,
    last = n === b.floors.length - 1
  const boxes = [],
    solids = [],
    signs = [],
    random = rng(891 + n)
  const box = (m, x, y, z, w, h, d, rot = 0, tilt = 0) =>
    boxes.push({ m, x, y: y + n * H, z, w, h, d, rot, tilt })
  const solid = (x, z, w, d) => solids.push([x, z, w, d])
  const sign = (text, x, y, z, w, h, style = 'ink', rot = 0) =>
    signs.push({ text, x, y: y + n * H, z, w, h, style, rot })
  function wall(x, z, w, d, m = 'cement') {
    box(m, x, 1.49, z, w, 2.99, d)
    box('trim', x, 0.08, z, w + 0.028, 0.16, d + 0.028)
    solid(x, z, w, d)
  }
  function seat(x, z, rot = 0) {
    const f = (distance, y, w, h, d, m) =>
      box(m, x + Math.sin(rot) * distance, y, z + Math.cos(rot) * distance, w, h, d, rot)
    f(0, 0.45, 0.45, 0.052, 0.45, 'chair')
    f(0.21, 0.7, 0.442, 0.45, 0.047, 'chair')
    f(0.19, 0.695, 0.26, 0.12, 0.024, 'trim')
    for (const side of [-1, 1]) {
      const a = x + Math.cos(rot) * side * 0.187,
        k = z - Math.sin(rot) * side * 0.187
      box('steel', a, 0.23, k, 0.028, 0.45, 0.031)
      box('steel', a, 0.024, k, 0.035, 0.035, 0.43, rot)
    }
  }
  function bench(x, z, side) {
    for (let j = -2; j <= 2; j++) box('oak', x, 0.44, z + j * 0.09, 2.36, 0.065, 0.081)
    for (let i of [-1, 1]) box('trim', x + i * 0.91, 0.21, z, 0.09, 0.42, 0.44)
    for (let y of [0.65, 0.79]) box('oak', x, y, z + side * 0.22, 2.36, 0.11, 0.055)
    for (let i of [-1, 1]) box('trim', x + i * 0.91, 0.58, z + side * 0.227, 0.06, 0.5, 0.062)
    solid(x, z, 2.36, 0.46)
  }
  // Floor opening and stairwell are continuous from ground to roof.
  const slab = (y, m) => {
    box(m, 0, y, -5.5, W * 2, 0.17, 11)
    for (const side of [-1, 1]) box(m, (side * (W + 2.15)) / 2, y, -14.5, W - 2.15, 0.17, 7)
  }
  slab(-0.085, 'tile')
  if (last) box('cement', 0, H - 0.085, -9, W * 2, 0.17, 18)
  for (const side of [-1, 1]) {
    wall(side * (W + 0.1), -9, 0.2, 18)
    wall(side * 2.22, -14.5, 0.2, 7.11)
    wall(side * 4, -3.5, 0.18, 7)
  }
  wall(0, -16.93, 4.36, 0.22)
  // Ribbon windows, deep sills, heating fins and an aluminium transom.
  for (const rear of [false, true]) {
    const z = rear ? -18.08 : 0.08,
      dir = rear ? 1 : -1
    const count = main ? 24 : 18,
      pane = (2 * W) / count
    for (let k = 0; k < count; k++) {
      const x = (k + 0.5) * pane - W
      if (Math.abs(x) < (main ? 3.45 : 3.5) && (rear || !n)) continue
      box('window', x, 1.67, z, pane, 1.91, 0.13)
      box('cement', x, 0.384, z, pane, 0.777, 0.25)
      box('cement', x, 2.83, z, pane, 0.485, 0.27)
      box('trim', x, 2.19, z + dir * 0.09, pane, 0.065, 0.074)
      box('steel', x - pane / 2, 1.72, z + dir * 0.106, 0.073, 2.02, 0.12)
      box('trim', x, 0.82, z + dir * 0.12, pane, 0.068, 0.29)
      box('radiator', x, 0.43, z + dir * 0.165, pane - 0.16, 0.54, 0.18)
      for (let i = 0; i < Math.floor(random() * 6); i++)
        box('steel', x, 2.54 - i * 0.082, z + dir * 0.19, pane - 0.05, 0.07, 0.052)
    }
  }
  const doorW = main ? W / 6 : (W * 2) / 9
  for (const side of [-1, 1]) box('cement', (side * (doorW + 2.2)) / 2, 1.5, -18.06, doorW - 2.2, 3, 0.2)
  if (!n) {
    box('window', 0, 1.5, 0, doorW * 2, 3, 0.1)
    for (let i = -3; i <= 3; i++) box('trim', (i * doorW) / 3, 1.5, -0.066, 0.095, 3, 0.107)
    for (let y of [0.21, 1.06, 2.31]) box('steel', 0, y, -0.08, doorW * 2, 0.072, 0.091)
    for (let i of [-1, 1]) box('steel', i * 0.31, 1.16, -0.19, 0.046, 0.65, 0.082)
    sign('↑   AUSGANG', 0, 2.54, -0.17, 1.62, 0.32, 'exit', Math.PI)
    box('mat', 0, 0.009, -1.04, 5, 0.018, 1.88)
  }
  // Switchback flights with contrasting nosings and sloped railings.
  if (!last) {
    const dz = run / 9,
      dy = H / 18
    box('tile', 0, H / 2 - 0.09, -15.54, 4.25, 0.18, 2.78)
    for (const side of [-1, 1]) {
      const up = side < 0
      for (let j = 0; j < 9; j++) {
        const z = front - (j + 0.5) * dz,
          y = (up ? j + 1 : 18 - j) * dy
        box('cement', side * 1.065, y - 0.135, z, 2.12, 0.27, dz + 0.002)
        box('trim', side * 1.065, y + 0.002, z + (up ? 1 : -1) * 0.143, 2.11, 0.007, 0.046)
        if (j % 2 === 0) box('trim', side * 0.086, y + 0.45, z, 0.037, 0.94, 0.04)
      }
      for (const x of [side * 0.086, side * 2.02]) {
        box(
          'oak',
          x,
          (up ? 0.25 : 0.75) * H + 1.03,
          front - run / 2,
          0.077,
          0.075,
          Math.hypot(run, H / 2),
          0,
          (up ? 1 : -1) * Math.atan(H / 2 / run),
        )
      }
    }
    box('tube', 0, H / 2 + 1.94, -16.77, 1.1, 0.092, 0.11)
    sign(
      '↓   ' + levelName(n) + '        ' + levelName(n + 1) + '   ↑',
      0,
      H / 2 + 1.34,
      -16.803,
      2.08,
      0.42,
      'ink',
    )
  }
  if (!n || last) {
    const side = last ? -1 : 1
    box('cement', side * 1.06, 1.5, -11.13, 2.14, 3, 0.25)
    sign(!n ? (main ? 'GBS' : 'SfG') : '0' + n, side * 1.06, 1.61, -10.986, 1.32, 0.71, 'red')
  }
  // Concourse. Keep an unobstructed central sightline to the stairs.
  sign((last ? '' : '↑   ') + levelName(n) + (n ? '   ↓' : ''), 0, 2.55, -10.76, 2.44, 0.43, 'ink')
  box('trim', 0, 2.55, -10.817, 2.46, 0.45, 0.102)
  for (const side of [-1, 1]) box('steel', side * 0.91, 2.87, -10.81, 0.024, 0.28, 0.024)
  for (const side of [-1, 1]) {
    const x = side * 4
    box('pillar', x, 1.48, -7, 0.54, 2.98, 0.56)
    solid(x, -7, 0.54, 0.56)
    sign('0' + n, x, 1.67, -6.706, 0.483, 0.55, 'red')
    box('pillar', side * 2.35, 1.47, -11.11, 0.59, 2.95, 0.62)
    solid(side * 2.35, -11.11, 0.59, 0.62)
    sign(side < 0 ? (last ? '0' + n : '↑') : n ? '↓' : '00', side * 2.35, 1.59, -10.78, 0.51, 0.51, 'red')
    for (let j = 0; j < 9; j++) {
      const x = side * (9.03 + j * 0.41)
      box('locker', x, 0.979, -7.38, 0.4, 1.93, 0.505)
      box('trim', x + side * 0.142, 1.02, -7.65, 0.041, 0.203, 0.036)
      for (let h of [0.24, 1.69])
        for (let i = 0; i < 3; i++) box('trim', x, h + 0.033 * i, -7.638, 0.235, 0.014, 0.016)
      box('paper', x, 1.54, -7.64, 0.12, 0.055, 0.015)
    }
    solid(side * 10.67, -7.38, 3.72, 0.53)
    bench(side * 10.7, -10.56, -1)
    sign('INFO', side * 10.7, 1.69, -10.872, 3.3, 1.25, 'notice')
    for (let j = 0; j < 2; j++) {
      const rear = !j,
        dir = rear ? 1 : -1,
        z = rear ? -11 : -7,
        center = side * 6.42,
        edge = rear ? 2.2 : 4,
        idx = j * 2 + (side > 0 ? 1 : 0)
      wall((side * (edge + 5.47)) / 2, z, 5.47 - edge, 0.22)
      wall((side * (W + 7.37)) / 2, z, W - 7.37, 0.22)
      for (const a of [-1, 1]) box('trim', center + 0.93 * a, 1.21, z, 0.097, 2.45, 0.32)
      box('trim', center, 2.68, z, 1.92, 0.62, 0.25)
      sign(
        '0' + n + ' – 0' + (idx + 1) + '    ' + rooms[idx],
        center,
        2.62,
        z + dir * 0.145,
        1.86,
        0.36,
        'ink',
        rear ? 0 : Math.PI,
      )
      // Open door leaf sits against the jamb inside each room.
      box('oak', center + side * 0.89, 1.16, z - dir * 0.824, 0.082, 2.32, 1.61)
      box('steel', center + side * 0.81, 1.04, z - dir * 1.42, 0.14, 0.045, 0.24)
      solid(center + side * 0.89, z - dir * 0.824, 0.082, 1.61)
      furnish(rooms[idx], side, rear, idx)
    }
    if (n || side < 0) bench(side * 2.46, -2, 1)
    if (!main) {
      // The design school displays paper models on alternating plinths.
      for (let i = 0; i < 3; i++) {
        if (!n && side > 0 && i > 0) continue
        const x = side * (2.59 - 0.185 * i),
          z = -3.59 - i * 1.23,
          y = 0.72 + 0.154 * i
        box('birch', x, y / 2, z, 0.81, y, 0.81)
        solid(x, z, 0.81, 0.81)
        box('dark', x, y + 0.022, z, 0.79, 0.044, 0.79)
        for (let j = 0; j < 5; j++) {
          const a = (n + j + i) * 0.327
          box(
            ['paper', 'oak', 'wine', 'locker', 'paper'][j],
            x + Math.cos(a) * 0.087,
            y + 0.112 + j * 0.136,
            z,
            0.53,
            0.137,
            0.41,
            a * side,
          )
        }
      }
    }
  }
  // A cold drinks cabinet, a stopped clock and the floor poster face the lobby.
  box('trim', 3.88, 1.014, -10.427, 1.26, 2.028, 0.886)
  solid(3.88, -10.427, 1.26, 0.886)
  box('dark', 3.76, 1.14, -9.962, 0.874, 1.436, 0.059)
  for (let j = 0; j < 5; j++) {
    box('steel', 3.76, 0.46 + 0.26 * j, -9.896, 0.84, 0.039, 0.11)
    for (let i = 0; i < 6; i++) {
      if ((i + j * 2 + n) % 5 === 1) continue
      const x = 3.434 + 0.132 * i
      box(['wine', 'locker', 'oak', 'blue'][j % 4], x, 0.58 + 0.26 * j, -9.897, 0.096, 0.208, 0.095)
      box('paper', x, 0.594 + 0.26 * j, -9.846, 0.085, 0.069, 0.009)
    }
  }
  box('screen', 3.76, 1.832, -9.894, 0.83, 0.049, 0.061)
  box('screen', 4.32, 1.48, -9.968, 0.147, 0.088, 0.061)
  box('dark', 3.76, 0.252, -9.979, 0.71, 0.189, 0.039)
  for (let i = 0; i < 5; i++) box('steel', 4.32, 1.31 - i * 0.082, -9.97, 0.118, 0.045, 0.05)
  sign('23:47', 3.88, 2.47, -10.853, 0.677, 0.677, 'clock')
  sign(main ? 'GBS' : 'SfG', -3.995, 1.542, -10.864, 1.68, 2.04, 'graphic')
  sign(n ? '↓   Erdgeschoss' : '↑   Ausgang', 0, 2.54, -10.884, 2.39, 0.38, 'exit', Math.PI)
  // Fluorescent housings and suspended conduit.
  for (const z of [-3.5, -9, -14.65]) {
    for (let k = -3; k <= 3; k++) {
      const x = k * 5.4
      if (Math.abs(x) > W - 1.2 || (!k && z < -10)) continue
      box('trim', x, 2.877, z, 1.86, 0.134, 0.302)
      for (let d of [-0.084, 0.084]) box('tube', x, 2.796, z + d, 1.71, 0.048, 0.059)
    }
  }
  for (let i = 0; i < 3; i++) box('steel', 0, 2.88, -7.54 - i * 0.128, W * 2, 0.088, 0.083)
  for (let i = -3; i <= 3; i++)
    if (Math.abs(i * 5.4) < W - 1.7) box('cement', i * 5.4 + 1.73, 2.85, -9, 0.212, 0.229, 3.93)
  for (let j = 0; j < 19; j++)
    box(
      'paper',
      random() * W * 1.8 - W * 0.9,
      0.006 + j * 0.00035,
      -8 - random() * 2,
      0.21,
      0.006,
      0.29,
      random() * 3,
    )
  sign('GBS', -3.883, 1.72, -3.61, 3.18, 1.29, 'directory', Math.PI / 2)
  sign('ST. GALLEN', 3.894, 1.52, -3.22, 2.94, 1.64, 'notice', -Math.PI / 2)
  if (!n) {
    box('oak', 2.91, 0.5, -5.54, 1.98, 1, 0.76)
    box('trim', 2.91, 1.03, -5.54, 2.06, 0.069, 0.86)
    solid(2.91, -5.54, 2.03, 0.87)
    sign(main ? 'Information' : 'SfG    /    Werkschau', 2.91, 0.73, -5.143, 1.47, 0.29, 'ink')
    monitor(2.94, 1.08, -5.47, false)
  }
  function monitor(x, y, z, on) {
    box('trim', x, y + 0.175, z, 0.064, 0.32, 0.074)
    box('trim', x, y + 0.377, z, 0.665, 0.398, 0.074)
    box(on ? 'screen' : 'dark', x, y + 0.38, z + 0.04, 0.617, 0.346, 0.012)
    box('trim', x, y + 0.022, z + 0.27, 0.451, 0.031, 0.155)
  }

  function furnish(name, side, rear, idx) {
    const mid = side * (W + (rear ? 2.24 : 4)) * 0.5,
      z = rear ? -14.53 : -3.46
    const deep = rear ? -17.37 : -0.57
    const aula = name === 'Aula',
      cafe = name === 'mampf.' || name === 'Medienlounge'
    const lab = /Informatik|Netzwerk|Mediamatik|ICT|Automation|Elektr|Foto/.test(name)
    const models = /Modellbau|Architektur|Projekt|Ausstellung|Design/.test(name)
    const library = /Sammlung|Studienraum|Sprachen/.test(name)
    const xwall = side * (W - 0.102),
      facing = (-side * Math.PI) / 2
    if (aula) {
      box('parquet', mid, 0.011, z, W - 2.34, 0.022, 6.71)
      box('oak', -W + 0.101, 1.5, z, 0.19, 3, 6.86)
      box('oak', mid, 1.51, -17.77, W - 2.34, 2.99, 0.16)
      for (let i = 0; i < 20; i++) {
        const x = -W + 0.52 + i * 0.862
        box('trim', x, 1.49, -17.681, 0.012, 2.98, 0.025)
        if (x < -7.41) box('trim', x, 1.49, -11.28, 0.012, 2.98, 0.025)
      }
      box('oak', -(W + 7.37) * 0.5, 1.49, -11.19, W - 7.37, 2.96, 0.14)
      box('dark', -W + 1.02, 0.114, z, 1.85, 0.23, 6.27)
      solid(-W + 1.02, z, 1.85, 6.27)
      for (let i = 0; i < 12; i++)
        for (const s of [-1, 1])
          box(
            i % 2 ? 'navy' : 'blue',
            -W + 0.39 + (i % 2) * 0.06,
            1.56,
            z + s * (2.058 + i * 0.101),
            0.226,
            2.69,
            0.12,
          )
      sign('GBS', -W + 0.235, 1.67, z, 4.13, 2.31, 'projection', facing)
      box('oak', -W + 1.55, 0.81, z + 1.48, 0.56, 1.13, 0.66)
      box('trim', -W + 1.55, 1.4, z + 1.48, 0.67, 0.068, 0.73)
      box('trim', mid, 2.56, z, 0.44, 0.28, 0.5)
      box('trim', mid, 2.83, z, 0.07, 0.28, 0.09)
      box('screen', mid - 0.23, 2.56, z, 0.025, 0.103, 0.106)
      for (let j = 0; j < 9; j++)
        for (const s of [-1, 1]) {
          const x = -W + 4.02 + j * 1.04
          for (let k = 0; k < 4; k++) {
            const p = z + s * (0.89 + 0.575 * k)
            seat(x, p, Math.PI / 2)
            if ((j * 3 + k) % 5 === 2) box('paper', x + 0.244, 0.74, p, 0.015, 0.285, 0.332)
          }
          solid(x + 0.08, z + s * 1.74, 0.63, 2.3)
        }
      return
    }
    sign(name, xwall, 1.621, z, 4.5, 1.49, cafe ? 'menu' : 'board', facing)
    box('steel', xwall - side * 0.048, 0.82, z, 0.2, 0.072, 4.61)
    if (cafe) {
      box('oak', xwall - side * 1.21, 0.53, z, 0.92, 1.06, 4.72)
      box('steel', xwall - side * 1.21, 1.08, z, 1.07, 0.088, 4.84)
      solid(xwall - side * 1.21, z, 1.08, 4.84)
      for (let i = -4; i <= 4; i++) box('paper', xwall - side * 1.22, 1.17, z + i * 0.35, 0.32, 0.11, 0.26)
    }
    if (library) {
      for (let i = 0; i < 3; i++) {
        const x = side * (W - 2.12 - i * 2.31)
        for (const d of [-1, 1]) box('oak', x, 1.09, z + d * 1.8, 0.52, 2.18, 0.062)
        for (let j = 0; j < 6; j++) {
          box('oak', x, 0.128 + j * 0.34, z, 0.52, 0.062, 3.66)
          for (let k = 0; k < 33; k++)
            box(
              ['wine', 'blue', 'oak', 'paper', 'locker'][Math.floor(random() * 5)],
              x,
              0.292 + j * 0.34,
              z - 1.7 + k * 0.104,
              0.42,
              0.237 + random() * 0.053,
              0.096,
            )
        }
        solid(x, z, 0.52, 3.66)
      }
    }
    const columns = library ? 1 : main ? 4 : 3
    for (let i = 0; i < columns; i++) {
      const x = side * (8.64 + i * (main ? 2.57 : 1.92))
      for (const d of [-1, 1]) {
        const a = z + d * 1.63
        box('trim', x, 0.698, a, 1.55, 0.068, 0.77)
        box(cafe ? 'oak' : 'birch', x, 0.756, a, 1.613, 0.056, 0.816)
        for (const j of [-1, 1])
          for (const k of [-1, 1]) box('steel', x + j * 0.708, 0.349, a + k * 0.312, 0.052, 0.697, 0.052)
        for (let j = 0; j < 2; j++) {
          const u = x + (j - 0.5) * 0.79
          seat(u, a + 0.656 + random() * 0.21, random() * 0.254 - 0.127)
          if (lab) monitor(u, 0.788, a - 0.117, (i + j + n + idx) % 5 === 0)
          else if (models) {
            for (let k = 0; k < 5; k++) {
              const high = 0.071 + random() * 0.346
              box(
                k === 1 ? 'oak' : 'paper',
                u + k * 0.117 - 0.23,
                0.787 + high / 2,
                a + Math.sin(k) * 0.11,
                0.106,
                high,
                0.184,
              )
            }
          } else {
            box('paper', u, 0.793, a, 0.289, 0.014, 0.389, random() * 0.44)
            box('wine', u + 0.183, 0.801, a, 0.023, 0.018, 0.181, -0.12)
          }
        }
        solid(x, a + 0.29, 1.63, 1.46)
      }
    }
    for (let k = -1; k <= 1; k++) box('locker', side * (W - 0.46), 0.44, deep + k * 0.266, 0.623, 0.88, 0.246)
    solid(side * (W - 0.46), deep, 0.623, 0.82)
  }
  return { boxes, solids, signs }
}
