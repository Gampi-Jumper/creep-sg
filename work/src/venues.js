import { matte, rng } from './utils'
import { part, block, rod, bench, steel, dark, stone, slate, wood, rubber, ice, warm } from './transitKit'
import { gbs, roundhouse, theatre, schoolOrigin, schoolDoors } from './venuePlan'

const alu = matte(0x919a99),
  cement = matte(0xa49f92),
  frame = matte(0x2a3336),
  enamel = matte(0x973f2b),
  iron = matte(0x544139),
  brass = matte(0xb19356),
  wine = matte(0x591d25),
  green = matte(0x2c4844)
const panes = [0x111c22, 0x1e2b2f, 0x203640, 0x372a1c, 0x514432].map((e, i) =>
  matte(i < 3 ? 0x304047 : 0x644e35, { emissive: e, emissiveIntensity: i < 3 ? 0.52 : 2.05 }),
)
const cold = 0xb8dfff,
  amber = 0xffb872
function anchor(root, p, y) {
  return part(root, p.x, y, p.z, p.angle)
}
function doors(kit, g, x, z, n, w = 1.18) {
  const width = n * w
  block(g, frame, x, 1.32, z, width + 0.23, 3.16, 0.31)
  for (let j = 0; j < n; j++) {
    const u = x + (j - (n - 1) / 2) * w
    block(g, panes[j === 1 ? 3 : 1], u, 1.18, z + 0.164, w - 0.093, 2.17, 0.035)
    block(g, panes[2], u, 2.6, z + 0.164, w - 0.093, 0.433, 0.035)
    for (const h of [0.32, 1.01, 2.22]) block(g, alu, u, h, z + 0.2, w - 0.05, 0.052, 0.052)
    const handle = u + (j % 2 ? -1 : 1) * w * 0.362
    rod(g, steel, [handle, 0.85, z + 0.284], [handle, 1.44, z + 0.284], 0.026)
    for (const h of [0.9, 1.39]) rod(g, steel, [handle, h, z + 0.16], [handle, h, z + 0.29], 0.02)
    for (const side of [-1, 1]) kit.solid(g, u + side * w * 0.25, z + 0.17, 0.25)
  }
}
// A continuous spandrel and inset light panels occupy each surveyed floor.
function schoolWing(g, width, bays, levels, pitch, seed) {
  const random = rng(seed),
    step = (width - 0.36) / bays
  for (let j = 0; j < levels; j++) {
    const y = j * pitch
    block(g, frame, 0, y + pitch * 0.5, 0.032, width, pitch + 0.01, 0.2)
    block(g, cement, 0, y + pitch * 0.119, 0.19, width, 0.238 * pitch, 0.49)
    block(g, alu, 0, y + pitch * 0.25, 0.26, width, 0.083, 0.49)
    block(g, cement, 0, y + pitch * 0.933, 0.165, width, 0.141 * pitch, 0.47)
    for (let k = 0; k < bays; k++) {
      const x = (k + 0.5 - bays / 2) * step
      const lit = random() < 0.143
      block(
        g,
        panes[lit ? 3 + (k % 2) : k % 3],
        x,
        y + 0.55 * pitch,
        0.146,
        step - 0.059,
        0.59 * pitch,
        0.042,
      )
      block(g, alu, x - step / 2, y + 0.55 * pitch, 0.215, 0.069, pitch * 0.635, 0.163)
      block(g, frame, x, y + pitch * 0.724, 0.196, step, 0.061, 0.082)
      if (k % 4 === 0) block(g, cement, x - step / 2, y + 0.52 * pitch, 0.2, 0.177, pitch, 0.51)
      const blind = random()
      if (blind < 0.56) {
        const count = 2 + Math.floor(blind * 16)
        for (let i = 0; i < count; i++)
          block(g, lit ? alu : slate, x, y + pitch * 0.83 - i * 0.1, 0.25, step - 0.083, 0.083, 0.091)
      }
    }
  }
  for (const side of [-1, 1])
    block(g, stone, side * (width / 2 - 0.08), (levels * pitch) / 2, 0.14, 0.22, levels * pitch + 0.1, 0.55)
  block(g, alu, 0, levels * pitch, 0.23, width + 0.26, 0.163, 0.66)
}
function shelter(kit, g, width, depth, y) {
  block(g, slate, 0, y, depth / 2, width, 0.273, depth + 0.28)
  block(g, alu, 0, y - 0.027, depth + 0.11, width + 0.14, 0.19, 0.109)
  for (const x of [-width * 0.446, width * 0.446]) {
    const z = depth - 0.26,
      h = kit.ground(g, x, z)
    block(g, steel, x, (y + h - 0.32) / 2, z, 0.171, y - h + 0.32, 0.171)
    block(g, cement, x, h + 0.11, z, 0.338, 0.6, 0.338)
    kit.solid(g, x, z, 0.16)
  }
  for (let i = -1; i < 2; i++) {
    block(g, ice, i * width * 0.316, y - 0.154, depth * 0.59, width * 0.21, 0.055, 0.186)
    kit.bulb(g, i * width * 0.316, y - 0.29, depth * 0.59, 31, cold, i === -1 ? 2.3 : null)
  }
}
function cycles(kit, g, ring) {
  shelter(kit, g, 9.7, 2.44, 2.46)
  for (let j = -4; j <= 4; j++) {
    const x = j * 0.92
    for (const z of [0.58, 1.9]) rod(g, steel, [x, -0.28, z], [x, 0.81, z], 0.028)
    rod(g, steel, [x, 0.81, 0.58], [x, 0.81, 1.9], 0.028)
    kit.solid(g, x, 1.27, 0.51)
    if (j !== -3 && j !== 1 && j !== 2) continue
    const bike = part(g, x + 0.17, 0, 1.26, 1.57 + j * 0.035)
    for (const side of [-1, 1]) {
      const u = side * 0.594
      ring(bike, rubber, u, 0.356, 0, 0.33, 0.032)
      ring(bike, alu, u, 0.356, 0, 0.295, 0.012)
      for (let i = 0; i < 8; i++) {
        const dx = 0.29 * Math.sin(i * 0.3927),
          dy = 0.29 * Math.cos(i * 0.3927)
        rod(bike, alu, [u - dx, 0.356 - dy, 0], [u + dx, 0.356 + dy, 0], 0.005)
      }
    }
    for (const [a, b] of [
      [
        [-0.594, 0.356],
        [-0.24, 0.88],
      ],
      [
        [-0.594, 0.356],
        [0, 0.303],
      ],
      [
        [0, 0.303],
        [-0.24, 0.88],
      ],
      [
        [0, 0.303],
        [0.42, 0.85],
      ],
      [
        [-0.24, 0.88],
        [0.42, 0.85],
      ],
      [
        [0.594, 0.356],
        [0.36, 1.07],
      ],
    ])
      rod(bike, j < 0 ? enamel : steel, [...a, 0], [...b, 0], 0.024)
    rod(bike, dark, [0.36, 1.07, -0.27], [0.36, 1.07, 0.27], 0.019)
    block(bike, rubber, -0.24, 0.91, 0, 0.23, 0.074, 0.13)
  }
}
export function school(kit, root, { foot, clock, board, lamp, ring }) {
  const front = anchor(root, gbs, schoolOrigin)
  schoolWing(front, 41.72, 24, 5, 3.55, 572)
  // Blank west end, deep ribbon windows and projecting floor edges.
  for (let n = 0; n <= 5; n++) block(front, cement, 0, n * 3.55 + 0.05, 0.48, 42.15, 0.24, 1.02)
  const flank = part(front, 21, 0, -4, Math.PI / 2)
  block(flank, cement, 0, 8.81, 0.07, 8.1, 18.22, 0.34)
  for (let i = -3; i <= 3; i++) block(flank, stone, i * 1.04, 8.81, 0.245, 0.026, 18, 0.02)
  // Closed concrete gable and the projecting service core at the covered entry.
  block(front, cement, 14.41, 12.42, -17.95, 0.344, 18.33, 8.55)
  block(front, cement, 18.004, 12.035, -15.544, 4.751, 25.84, 0.236)
  block(front, cement, 20.336, 12.035, -14.78, 0.231, 25.84, 1.6)
  for (const z of [-21, -19.5, -18, -16.5, -15]) block(front, slate, 14.587, 12.42, z, 0.028, 18.33, 0.018)
  for (let i = -1; i <= 1; i++) block(front, stone, 18.004 + i * 1.34, 12.046, -15.67, 0.031, 25.84, 0.041)
  const court = part(front, 8.36, 0, -17.95, Math.PI / 2)
  block(court, cement, 0, 3.37, 3, 8.65, 0.32, 6.28)
  block(court, slate, 0, 3.16, 3, 8.6, 0.12, 6.2)
  block(court, cement, 0, 1.51, -0.09, 8.66, 3.56, 0.44)
  block(court, cement, -4.22, 1.5, 3, 0.32, 3.55, 6.26)
  for (let t = 0.35; t <= 6; t += 0.42) kit.solid(court, -4.13, t, 0.22)
  for (let u = -4; u < 4.2; u += 0.43) kit.solid(court, u, 0.02, 0.21)
  for (const u of [-3, 0, 3]) {
    block(court, stone, u, 3.04, 3, 0.2, 0.22, 6)
    block(court, ice, u + 0.49, 3.045, 3, 0.13, 0.073, 3.44)
    kit.bulb(court, u + 0.49, 2.91, 3, 36, cold, u < 0 ? 2.1 : null)
  }
  for (const side of [-1, 1]) {
    block(court, cement, side * 4.04, 1.42, 5.85, 0.52, 3.73, 0.56)
    kit.solid(court, side * 4.04, 5.85, 0.28)
  }
  const [mainDoor, artDoor] = schoolDoors
  const gate = part(front, mainDoor.x, 0, mainDoor.z, Math.PI / 2)
  doors(kit, gate, 0, 0, 6, mainDoor.width / 6)
  kit.sign(gate, 0, 2.61, 0.252, 4.07, 0.38, 'GBS    ST.GALLEN', 0, '#333937', '#efe8d5')
  block(court, frame, 0, 3.37, 6.224, 5.64, 0.48, 0.072)
  kit.sign(court, 0, 3.37, 6.261, 5.52, 0.43, 'GBS    HAUPTEINGANG', 0, '#373831', '#f4e6d1')
  kit.sign(court, -3.11, 1.48, 0.168, 1.33, 0.86, '115', 0, '#36393c')
  clock(kit, court, -3.13, 2.44, 0.2, 0.38)
  // Side of the low link next to the projecting block.
  block(front, cement, 8.34, 1.7, -25.53, 0.27, 3.96, 6.73)
  for (let j = 0; j < 5; j++)
    block(front, panes[j === 1 ? 3 : 0], 8.51, 1.68, -22.92 - j * 1.28, 0.08, 2.43, 1.17)
  for (const s of [-1, 1]) {
    const seat = foot(kit, front, s * 11.1, 2.21)
    bench(kit, seat, 0, 0)
    lamp(kit, front, s * 16, 4.21, cold, 4.54)
  }
  board(kit, front, 25, -5.7, -0.23, 'GBS   Riethüsli', '←   Haupteingang     Gestaltung   →')
  const yard = foot(kit, front, 53, -10, Math.PI)
  cycles(kit, yard, ring)
  const studio = part(front, 56.6, 0, -28.82)
  schoolWing(studio, 35.87, 20, 3, 3.55, 721)
  const entry = part(front, artDoor.x, 0, artDoor.z)
  doors(kit, entry, 0, 0, 4, artDoor.width / 4)
  block(entry, cement, 0, 3.12, 1.47, 6.04, 0.36, 3.28)
  block(entry, ice, 0, 2.913, 1.45, 4.15, 0.054, 0.143)
  kit.bulb(entry, 0, 2.82, 1.45, 33, cold)
  kit.sign(entry, 0, 3.09, 3.12, 5.69, 0.33, 'Schule für Gestaltung', 0, '#203234')
  // The broad stepped edge between the two windbreaks.
  for (let i = 0; i < 6; i++) {
    block(front, cement, 22.38, 0.055 + i * 0.079, -27.42 - i * 0.39, 10.1, 0.21 + i * 0.158, 0.41)
    block(front, stone, 22.38, 0.165 + i * 0.158, -27.22 - i * 0.39, 10.1, 0.022, 0.032)
  }
  block(front, cement, 22.38, 0.375, -30.94, 10.1, 1.15, 2.76)
  for (const u of [17.48, 27.28])
    for (let z = -27.77; z >= -32.25; z -= 0.42) kit.solid(front, u, z, 0.23)
  for (let u = 17.42; u < 27.5; u += 0.42) kit.solid(front, u, -27.36, 0.23)
  lamp(kit, front, 22.64, -23.56, amber, 4.1)
  for (let k = -1; k <= 1; k++) {
    const u = 6.8 + k * 1.52
    block(studio, frame, u, 1.53, 0.54, 1.35, 2.1, 0.14)
    kit.sign(
      studio,
      u,
      1.53,
      0.616,
      1.23,
      1.94,
      ['FORM|/ 01', 'GRAFIK|/ 02', 'FARBE|/ 03'][k + 1],
      0,
      ['#c95028', '#205961', '#d8ab56'][k],
    )
  }
  for (const x of [41, 61, 72]) {
    lamp(kit, front, x, -17, amber)
    const seat = foot(kit, front, x + 1.85, -17, Math.PI)
    bench(kit, seat, 0, 0)
  }
  board(kit, front, 42, -4, 0, 'Schulhaus Demutstrasse', 'Aula    ·    Mensa    ·    Ateliers')
}

// Angle around the open turntable, measured inside radius and wall normal.
// The two halves of the surveyed depot do not share a single radius.
const stalls = [
  [0, 15.79, 2.842],
  [10, 16.57, 2.963],
  [20, 19.95, -2.652],
  [30, 19.85, -2.678],
  [40, 19.66, -2.442],
  [50, 19.48, -2.217],
  [60, 19.33, -1.987],
  [70, 19.2, -1.779],
  [160, 18.05, -0.397],
  [170, 17.97, -0.176],
  [180, 17.97, 0.047],
  [190, 18.08, 0.298],
  [200, 18.06, 0.271],
  [210, 18.09, 0.495],
  [220, 18.27, 0.695],
  [230, 18.07, 0.644],
  [240, 15.19, 1.26],
  [250, 14.61, 1.386],
  [260, 14.24, 1.552],
  [270, 14.03, 1.678],
  [280, 13.98, 1.678],
  [290, 14, 1.838],
  [300, 14.19, 1.981],
  [310, 14.35, 2.255],
  [320, 14.44, 2.434],
  [330, 14.66, 2.661],
  [340, 14.82, 2.715],
  [350, 15.21, 2.842],
]
export function depot(kit, root, { ring, cone, board, foot, lamp }) {
  const yard = anchor(root, roundhouse, 20.31)
  // Flush turntable with a weathered wood bridge, twin rails and riveted rim.
  cone(yard, iron, 0, -0.094, 0, 8.75, 8.75, 0.22, 96)
  cone(yard, slate, 0, -0.016, 0, 8.39, 8.39, 0.084, 96)
  for (const radius of [8.42, 8.71]) ring(yard, steel, 0, 0.026, 0, radius, 0.029).rotation.x = Math.PI / 2
  for (let j = 0; j < 72; j++) {
    const bay = part(yard, 0, 0, 0, (j * Math.PI) / 36)
    block(bay, dark, 0, 0.035, 8.57, 0.07, 0.035, 0.079)
    if (j % 3 === 0) block(bay, frame, 0, 0.027, 5.41, 0.037, 0.016, 5.92)
  }
  const table = part(yard, 0, 0, 0, Math.PI * 0.5)
  for (let j = -36; j <= 36; j++) block(table, wood, 0, 0.049, j * 0.226, 2.78, 0.051, 0.211)
  for (const side of [-1, 1]) block(table, steel, side * 0.718, 0.083, 0, 0.068, 0.041, 16.67)
  stalls.forEach(([deg, r, yaw], index) => {
    const a = (deg * Math.PI) / 180
    const bay = part(yard, r * Math.sin(a), 0, r * Math.cos(a), yaw)
    const w = r * 0.147
    block(bay, iron, 0, 2.59, 0.019, w + 0.17, 5.84, 0.396)
    for (const side of [-1, 1]) {
      block(bay, green, side * w * 0.25, 2.01, 0.242, w * 0.49, 4.45, 0.102)
      block(bay, panes[index % 5 === 0 ? 3 : 1], side * w * 0.25, 3.14, 0.305, w * 0.397, 1.83, 0.045)
      block(bay, iron, side * w * 0.25, 3.14, 0.343, 0.043, 1.85, 0.044)
      for (const h of [2.22, 2.82, 3.45, 4.08])
        block(bay, frame, side * w * 0.25, h, 0.338, w * 0.442, 0.049, 0.067)
      for (const h of [0.41, 1.78]) block(bay, frame, side * w * 0.25, h, 0.312, w * 0.478, 0.109, 0.06)
      rod(bay, steel, [side * 0.085, 0.97, 0.32], [side * 0.085, 1.39, 0.32], 0.027)
      block(bay, stone, side * w * 0.508, 2.63, 0.182, 0.115, 5.49, 0.425)
    }
    block(bay, panes[index % 4 === 0 ? 4 : 2], 0, 4.77, 0.245, w, 0.875, 0.088)
    for (let j = -3; j <= 3; j++) block(bay, frame, (j * w) / 7, 4.77, 0.303, 0.051, 0.91, 0.091)
    block(bay, cement, 0, 5.39, 0.193, w + 0.35, 0.25, 0.55)
    for (const side of [-1, 1]) kit.solid(bay, side * w * 0.23, 0.25, w * 0.225)
    if (index % 3 === 0) {
      block(bay, iron, 0, 4.17, 0.503, 0.47, 0.174, 0.61)
      block(bay, warm, 0, 4.074, 0.68, 0.333, 0.081, 0.202)
      kit.bulb(bay, 0, 3.97, 0.752, 26, amber, index === 21 ? 2.1 : null)
    }
    if (index % 2 === 0) {
      // Disused fan tracks taper back into the paving.
      const radial = part(yard, 0, 0, 0, a)
      for (const side of [-1, 1])
        for (let j = 0; j < 8; j++) {
          const length = (r - 9.05) / 8,
            z = 8.75 + (j + 0.5) * length
          const x = side * 0.717
          const y = kit.ground(radial, x, z)
          block(radial, iron, x, y - 0.043, z, 0.092, 0.128, length + 0.024)
        }
    }
  })
  const lintel = part(yard, -13.94, 0, -1, Math.PI / 2 + 0.11)
  block(lintel, iron, 0, 5.37, 0.48, 8.42, 0.974, 0.38)
  kit.sign(lintel, 0, 5.37, 0.679, 8.13, 0.83, 'L O K R E M I S E', 0, '#352c27', '#f4d29a')
  board(kit, yard, 10, 6.27, 0.83, 'LOK    ·    KINOK', 'Kunst    Kino    Theater')
  lamp(kit, yard, 9.82, -7.46, amber, 3.72)
  for (const side of [-1, 1]) bench(kit, foot(kit, yard, 6 * side, -10.4, -side * 0.36), 0, 0)
}

export function stage(kit, root, { lamp, foot }) {
  const house = anchor(root, theatre, 14.72)
  // Two offset foyer planes follow the fold of the concrete shell.
  for (const [x, z, offset] of [
    [-9.6, 1.355, -0.14],
    [9.66, -1.44, 0],
  ]) {
    const wing = part(house, x, offset, z, -0.005)
    block(wing, frame, 0, 3.17, 0.035, 17.44, 7.7, 0.285)
    for (let k = -6; k <= 6; k++) {
      const u = k * 1.318
      block(wing, panes[(k + 6) % 5 === 1 ? 3 : 1], u, 4.91, 0.197, 1.275, 3.72, 0.083)
      block(wing, brass, u - 0.63, 4.96, 0.263, 0.068, 3.78, 0.128)
      for (const side of [-1, 1]) block(wing, wine, u + side * 0.529, 4.859, 0.255, 0.156, 3.69, 0.048)
      if (Math.abs(k) > 2) block(wing, panes[k % 2 ? 0 : 2], u, 1.14, 0.174, 1.223, 3.56, 0.094)
    }
    doors(kit, wing, 0, 0.19, 6, 1.08)
    block(wing, cement, 0, 7.61, 0.372, 17.77, 1.64, 1.04)
    block(wing, stone, 0, 3.31, 1.96, 17.74, 0.455, 4.25)
    block(wing, frame, 0, 3.29, 4.106, 17.74, 0.19, 0.105)
    for (let j = -5; j <= 5; j++) {
      block(wing, brass, j * 1.556, 3.07, 2.03, 0.061, 0.089, 4.03)
      block(wing, warm, j * 1.556, 3.025, 2.762, 0.229, 0.062, 0.232)
      if (j % 3 === 0) kit.bulb(wing, j * 1.556, 2.94, 2.76, 37, amber)
    }
    for (const side of [-1, 1]) {
      const post = side * 6.24
      block(wing, cement, post, 1.12, 3.49, 0.405, 4.1, 0.492)
      kit.solid(wing, post, 3.49, 0.275)
      for (let j = 0; j < 2; j++) {
        const u = side * (4.15 + j * 1.243)
        block(wing, brass, u, 1.615, 0.35, 1.137, 1.984, 0.127)
        const choice = (j + (side > 0 ? 2 : 0) + (x > 0 ? 1 : 0)) % 4
        kit.sign(
          wing,
          u,
          1.615,
          0.421,
          1.062,
          1.89,
          ['TANZ|I', 'OPER|II', 'DRAMA|III', 'HEUTE|ABGESAGT'][choice],
          0,
          ['#5e1624', '#1b3a42', '#816044', '#231f23'][choice],
        )
      }
    }
  }
  const fin = part(house, -9.6, 0, 1.355, -0.005)
  kit.sign(fin, 0, 7.42, 0.902, 13.84, 1.12, 'T H E A T E R    S T. G A L L E N', 0, '#373334', '#fae9c8')
  for (const x of [-13, 0, 14]) lamp(kit, house, x, 7.86, amber, 4.26)
  const box = foot(kit, house, 8.8, 9.76, -0.42)
  block(box, frame, 0, 1.385, 0, 1.66, 3.31, 0.391)
  block(box, brass, 0, 2.96, 0, 1.74, 0.13, 0.53)
  kit.sign(box, 0, 2.41, 0.206, 1.54, 0.67, 'SPIELPLAN', 0, '#211c22')
  kit.sign(box, 0, 1.41, 0.206, 1.54, 1.26, 'LETZTE|VORSTELLUNG|  23.45', 0, '#5f2533')
  for (const u of [-0.56, 0, 0.56]) kit.solid(box, u, 0, 0.31)
}
