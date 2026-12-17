import * as T from 'three'
import { group, mesh, matte, rng, TAU } from './utils'
import {
  part,
  block,
  rod,
  bench,
  dark,
  wood,
  stone,
  slate,
  steel,
  red,
  white,
  glass,
  warm,
  ice,
  rubber,
} from './transitKit'
import { jetty, hall as entrance } from './districts'
import { nearRail } from './railBed'
import sidings from '../assets/sidings.json'
import { sites } from './sites'
import {school, depot, stage} from './venues'

const copper = matte(0x41635d),
  bronze = matte(0x977451),
  soot = matte(0x332f2b)
const ash = matte(0x776858),
  rust = matte(0x763e2b),
  limestone = matte(0xb2ab96)
const ruby = new T.MeshBasicMaterial({ color: 0xff4221 })
const amber = 0xffbf77,
  cold = 0xa8dfff

function ring(g, m, x, y, z, r, t) {
  return mesh(g, new T.TorusGeometry(r, t, 6, 32), m, x, y, z)
}
function cone(g, m, x, y, z, top, base, h, n = 12) {
  return mesh(g, new T.CylinderGeometry(top, base, h, n), m, x, y, z)
}
function foot(kit, g, x, z, a = 0) {
  return part(g, x, kit.ground(g, x, z), z, a)
}
function lamp(kit, g, x, z, tint = amber, height = 3.55) {
  const b = foot(kit, g, x, z)
  kit.solid(b, 0, 0, 0.12)
  rod(b, dark, [0, -0.28, 0], [0, height, 0], 0.056)
  cone(b, dark, 0, 0.24, 0, 0.11, 0.18, 0.68)
  for (const y of [0.58, height - 0.22, height - 0.1]) cone(b, bronze, 0, y, 0, 0.1, 0.1, 0.064)
  const head = part(b, 0, height, 0)
  cone(head, dark, 0, 0.025, 0, 0.222, 0.09, 0.16, 6)
  cone(head, tint === cold ? ice : warm, 0, 0.314, 0, 0.218, 0.14, 0.43, 6)
  cone(head, copper, 0, 0.627, 0, 0.048, 0.325, 0.22, 6)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    rod(
      head,
      dark,
      [0.14 * Math.sin(a), 0.08, 0.14 * Math.cos(a)],
      [0.22 * Math.sin(a), 0.54, 0.22 * Math.cos(a)],
      0.018,
    )
  }
  rod(head, bronze, [0, 0.723, 0], [0, 0.87, 0], 0.03)
  kit.bulb(head, 0, 0.27, 0, 49, tint)
}
function board(kit, g, x, z, a, title, sub) {
  const b = foot(kit, g, x, z, a)
  for (const dx of [-0.77, 0.77]) {
    block(b, dark, dx, 0.92, 0, 0.07, 2.45, 0.09)
    kit.solid(b, dx, 0, 0.08)
  }
  block(b, bronze, 0, 1.53, 0, 1.69, 1.03, 0.1)
  block(b, copper, 0, 2.12, 0, 1.93, 0.08, 0.47).rotation.x = 0.09
  kit.sign(b, 0, 1.762, 0.058, 1.56, 0.424, title, 0, '#18282b', '#e8cf96')
  kit.sign(b, 0, 1.297, 0.058, 1.56, 0.465, sub, 0, '#a99d7e', '#211c1a')
}
function chain(g, m, x1, z1, x2, z2, y, dip) {
  let last = [x1, y, z1]
  for (let i = 1; i <= 8; i++) {
    const t = i / 8
    const next = [x1 + (x2 - x1) * t, y - 4 * t * (1 - t) * dip, z1 + (z2 - z1) * t]
    rod(g, m, last, next, 0.022, 5)
    last = next
  }
}
function clock(kit, g, x, y, z, r) {
  cone(g, dark, x, y, z, r + 0.065, r + 0.065, 0.19, 36).rotation.x = Math.PI / 2
  ring(g, bronze, x, y, z + 0.102, r, 0.043)
  kit.sign(g, x, y, z + 0.103, r * 2, r * 2, '◷', 0, '#d5c6a6', '#101919')
}

// Empty bandstand with a scalloped copper roof and cast iron arches.
function park(kit, g) {
  const band = part(g, 454, 11.89, -386)
  cone(band, stone, 0, -0.126, 0, 4.95, 5.03, 0.4, 32)
  for (let i = 0; i < 8; i++) {
    const bay = part(band, 0, 0, 0, ((i + 0.5) * TAU) / 8)
    const leg = part(bay, 0, 0, 4.33)
    kit.solid(leg, 0, 0, 0.16)
    cone(leg, dark, 0, 0.32, 0, 0.143, 0.21, 0.61)
    rod(leg, copper, [0, 0.5, 0], [0, 4.1, 0], 0.093)
    for (const h of [0.62, 2.77, 3.77, 3.91]) cone(leg, bronze, 0, h, 0, 0.155, 0.155, 0.09)
    const span = part(band, 0, 0, 0, (i * TAU) / 8)
    block(span, dark, 0, 4.08, 4, 3.38, 0.29, 0.22)
    block(span, bronze, 0, 4.21, 4, 3.43, 0.051, 0.26)
    for (const side of [-1, 1]) {
      rod(span, copper, [side * 1.65, 2.68, 4], [side * 0.48, 4, 4], 0.065)
      ring(span, bronze, side * 1.33, 3.68, 4, 0.238, 0.036)
    }
    if (i !== 0 && i !== 4) {
      for (let j = -7; j <= 7; j++) {
        const x = j * 0.209
        block(span, dark, x, 0.6, 4, 0.037, 1.04, 0.038)
        if (j % 2 === 0) kit.solid(span, x, 4, 0.045)
      }
      for (const h of [0.22, 1.13]) block(span, copper, 0, h, 4, 3.31, 0.075, 0.091)
    }
    rod(bay, bronze, [0, 4.13, 5.25], [0, 6.16, 0.77], 0.049)
    cone(bay, copper, 0, 4.34, 5.11, 0.08, 0.011, 0.53)
  }
  cone(band, copper, 0, 5.17, 0, 0.8, 5.35, 2.09, 8).rotation.y = Math.PI / 8
  cone(band, soot, 0, 4.1, 0, 5.33, 5.33, 0.105, 8).rotation.y = Math.PI / 8
  cone(band, bronze, 0, 6.34, 0, 0.57, 0.87, 0.36, 8)
  cone(band, copper, 0, 7, 0, 0.018, 0.58, 1.12, 8)
  rod(band, dark, [0, 4.08, 0], [0, 2.84, 0], 0.03)
  cone(band, bronze, 0, 2.95, 0, 0.08, 0.45, 0.29)
  cone(band, warm, 0, 2.69, 0, 0.24, 0.11, 0.31)
  kit.bulb(band, 0, 2.59, 0, 54, amber, 3.2)
  // One empty chair and a music stand facing it.
  const chair = part(band, -0.35, 0.08, -0.42, -0.7)
  block(chair, wood, 0, 0.45, 0, 0.53, 0.066, 0.48)
  for (const side of [-1, 1]) {
    for (const z of [-0.205, 0.205])
      rod(chair, soot, [0.24 * side, 0, z], [0.21 * side, z < 0 ? 0.96 : 0.44, z], 0.026)
    block(chair, wood, 0, 0.77 + 0.085 * side, -0.214, 0.51, 0.11, 0.042)
  }
  kit.solid(chair, 0, 0, 0.28)
  const stand = part(band, -1.1, 0.08, 0.46, 2.28)
  rod(stand, dark, [0, 0, 0], [0, 1.14, 0], 0.029)
  block(stand, soot, 0, 1.17, 0, 0.69, 0.39, 0.046).rotation.x = -0.48
  block(stand, limestone, 0.074, 1.18, 0.024, 0.34, 0.35, 0.01).rotation.x = -0.48
  for (let i = 0; i < 3; i++)
    rod(stand, dark, [0, 0.2, 0], [0.28 * Math.sin(i * 2.094), 0, 0.28 * Math.cos(i * 2.094)], 0.024)
  kit.solid(stand, 0, 0, 0.13)
  for (const [x, z, t] of [
    [451, -371, amber],
    [457, -378, cold],
    [445, -388, amber],
    [464, -390, cold],
    [450, -403, amber],
    [470, -421, cold],
    [439, -418, amber],
    [483, -454, amber],
    [514, -466, cold],
    [521, -488, amber],
    [545, -469, cold],
    [445, -357, cold],
  ])
    lamp(kit, g, x, z, t)
  for (const [x, z, a] of [
    [449, -375, 1.32],
    [460, -383, -1.2],
    [443, -395, 1],
    [471, -413, -1.5],
    [516, -479, 1.1],
  ])
    bench(kit, foot(kit, g, x, z, a), 0, 0)
  board(kit, g, 457, -374, -0.35, 'Stadtpark', 'Abendkonzert | abgesagt')
  const rand = rng(945)
  for (let i = 0; i < 95; i++) {
    const a = rand() * TAU,
      d = 5.8 + rand() * 17
    const leaf = foot(kit, g, 454 + Math.sin(a) * d, -386 + Math.cos(a) * d, a * 7)
    block(leaf, i % 3 ? bronze : rust, 0, 0.023, 0, 0.08, 0.009, 0.16).rotation.x = rand() * 0.35
  }
}

function baths(kit, g) {
  const pier = part(g, jetty.x, jetty.level, jetty.z, jetty.angle)
  const rand = rng(196)
  for (let j = 0; j < 120; j++) {
    const z = 4.9125 - j * 0.175
    block(
      pier,
      [ash, wood, soot, ash][Math.floor(rand() * 4)],
      0,
      -0.051,
      z,
      z < -10 ? 6.41 : 3.11,
      0.099,
      0.167,
    )
    for (const side of [-1, 1]) block(pier, dark, side * (z < -10 ? 2.99 : 1.36), 0, z, 0.022, 0.004, 0.022)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j <= 6; j++) {
      const z = 4 - j * 2.333
      rod(pier, soot, [s * 1.5, -1.5, z], [s * 1.5, 1.03, z], 0.089)
      cone(pier, steel, s * 1.5, 1.02, z, 0.093, 0.093, 0.095)
      if (j) chain(pier, ash, s * 1.5, z, s * 1.5, z + 2.333, 0.84, 0.19)
      kit.solid(pier, s * 1.5, z, 0.074)
    }
    block(pier, soot, s * 1.41, -0.17, -5.5, 0.22, 0.24, 21)
    for (const z of [-10.3, -15.7]) {
      block(pier, soot, s * 2.98, 0.65, z, 0.244, 4.9, 0.24)
      kit.solid(pier, s * 2.98, z, 0.14)
      rod(pier, wood, [s * 2.98, 2.07, z], [s * 2, 3.04, z], 0.088)
    }
    block(pier, wood, s * 2.98, 3, -13, 0.2, 0.26, 6.18)
    block(pier, copper, s * 1.73, 3.74, -13, 3.76, 0.14, 6.59).rotation.z = -s * 0.363
    for (let i = 0; i < 13; i++)
      block(pier, dark, s * 1.73, 3.82, -16.13 + i * 0.52, 3.76, 0.04, 0.052).rotation.z = -s * 0.363
    block(pier, wood, 0, 3, s < 0 ? -10.3 : -15.7, 6.48, 0.24, 0.22)
  }
  rod(pier, dark, [0, 4.34, -12], [0, 2.72, -12], 0.025)
  cone(pier, copper, 0, 2.8, -12, 0.05, 0.35, 0.24)
  cone(pier, warm, 0, 2.57, -12, 0.16, 0.137, 0.24)
  kit.bulb(pier, 0, 2.47, -12, 47, amber, 6.5)
  block(pier, soot, 0, 2.84, -10.12, 3.1, 0.51, 0.11)
  kit.sign(pier, 0, 2.84, -10.05, 3, 0.425, 'M A N N E N W E I E R', 0, '#253937', '#e9e1c9')
  ring(pier, red, 1.52, 0.74, 1.74, 0.371, 0.083)
  for (let i = 0; i < 4; i++) {
    const seg = part(pier, 1.52, 0.74, 1.74)
    seg.rotation.z = (i * TAU) / 4 + 0.55
    block(seg, white, 0, 0.37, 0, 0.148, 0.17, 0.173)
  }
  bench(kit, pier, -2.46, -13, Math.PI / 2)
  // Bathing cabins along the south bank. Keep the existing surveyed building shell.
  const house = part(g, 670, 121.38, 418.9, 0.531 + Math.PI)
  for (let i = -5; i <= 5; i++) {
    const x = i * 2.42
    block(house, wood, x, 1.75, 1, 2.4, 4.24, 0.21)
    for (let j = -4; j <= 4; j++) block(house, ash, x + j * 0.25, 1.72, 1.118, 0.22, 4.11, 0.055)
    block(house, copper, x, 1.05, 1.17, 1.02, 2.16, 0.07)
    block(house, i === -1 ? warm : rubber, x, 2.55, 1.17, 1.43, 0.54, 0.08)
    for (const u of [-0.55, 0, 0.55]) block(house, wood, x + u, 2.55, 1.22, 0.044, 0.54, 0.044)
    if (i % 3 === 0) kit.bulb(house, x, 2.77, 1.54, 16, cold)
  }
  block(house, soot, 0, 3.92, 1.19, 27.1, 0.23, 1.35)
  for (const [x, z] of [
    [634, 444],
    [648, 436],
    [661, 430],
    [690, 416],
    [606, 461],
    [762, 360],
    [779, 331],
    [797, 324],
    [936, 271],
    [980, 262],
    [1010, 278],
  ])
    lamp(kit, g, x, z, cold, 3.05)
  board(kit, g, 645, 440, -0.47, 'Drei Weieren', 'Badebetrieb | geschlossen')
  // Old timber float and mooring piles, visible from the end of the pier.
  for (let i = 0; i < 16; i++) block(pier, ash, -7, -0.31, -32 + i * 0.24, 4, 0.19, 0.23)
  for (const x of [-8.7, -5.3]) rod(pier, soot, [x, -1.5, -32], [x, 0.39, -32], 0.086)
  for (let i = 0; i < 135; i++) {
    const x = rand() * 17 - 20,
      z = -0.92 - rand() * 2.6
    rod(
      pier,
      i % 2 ? bronze : soot,
      [x, -0.78, z],
      [x + rand() * 0.21, -0.16 + rand() * 0.82, z - 0.11],
      0.016,
      4,
    )
  }
}

function freight(kit, g) {
  // North-west wall of the surveyed goods shed. Local +z points towards the tracks.
  const bay = part(g, -955.7, 25.57, 709.8, Math.PI + 0.872)
  for (let i = -4; i <= 4; i++) {
    const q = part(bay, i * 7.6, 0, 0)
    q.position.y = kit.ground(q, 0, 1)
    block(q, slate, 0, 2.55, 0.066, 7.64, 6.2, 0.34)
    block(q, rubber, 0, 2.13, 0.247, 4.8, 4.75, 0.051)
    const gap = i === 0 ? 0.77 : 0
    for (let j = 0; j < 22; j++) {
      const step = (4.38 - gap) / 22
      block(q, j % 5 ? ash : soot, 0, gap + (j + 0.5) * step, 0.315, 4.56, step - 0.012, 0.084)
    }
    block(q, rust, 0, 4.51, 0.355, 5, 0.146, 0.157)
    for (const s of [-1, 1]) {
      block(q, dark, s * 2.428, 2, 0.3, 0.17, 5.11, 0.21)
      block(q, bronze, s * 2.43, 1, 0.42, 0.14, 1.04, 0.081)
      rod(q, soot, [s * 3.11, 3.18, 0.24], [s * 3.11, 5, 2.3], 0.082)
      block(q, rust, s * 3.11, 5.05, 1.33, 0.14, 0.2, 2.84)
      block(q, steel, s * 2.37, 1.2, 0.54, 0.044, 2.68, 0.1)
    }
    block(q, dark, 0, 5.22, 1.2, 7.76, 0.113, 3.23).rotation.x = 0.04
    block(q, soot, 0, 5.13, 2.8, 7.72, 0.21, 0.11)
    block(q, dark, 0, 4.79, 1.73, 2.265, 0.22, 0.325)
    if (i % 3 !== -1) {
      block(q, i === 0 ? ruby : ice, 0, 4.66, 1.73, 2.055, 0.062, 0.19)
      kit.bulb(q, 0, 4.57, 1.73, i === 0 ? 44 : 50, i === 0 ? 0xff4723 : cold, i === 0 ? 1.1 : null)
    }
    kit.sign(q, -2.96, 2.41, 0.315, 0.74, 0.763, '0' + (i + 5), 0, '#372f26', '#f4ce86')
    for (let j = -4; j <= 4; j++) kit.solid(q, j * 0.83, 0.28, 0.15)
    if (i === 0) {
      kit.sign(q, 0, 3.36, 0.375, 3.85, 0.636, 'GÜTERBAHNHOF', 0, '#212c30', '#ddd0a1')
      kit.sign(q, 0, 1.83, 0.38, 1.57, 0.455, 'Zutritt verboten', 0, '#692117')
      for (let j = 0; j < 4; j++) block(q, soot, -1.64 + j * 1.1, 0.055, 0.73, 0.638, 0.1, 0.93)
    }
    if (i === 1 || i === -2 || i === -3) {
      for (let j = 0; j < 3; j++) {
        const crate = part(q, j === 1 ? 1.1 : -0.36, j === 2 ? 1.15 : 0, 1.24, j * 0.12)
        block(crate, wood, 0, 0.549, 0, 1.29, 1.12, 1.08)
        for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
          const f = part(crate, 0, 0, 0, a)
          const depth = Math.sin(a) > 0.5 || Math.sin(a) < -0.5 ? 0.663 : 0.557
          for (const h of [0.069, 1.054]) block(f, ash, 0, h, depth, 1.24, 0.12, 0.059)
          block(f, ash, 0, 0.551, depth, 1.42, 0.112, 0.056).rotation.z = 0.705
        }
        if (j < 2) kit.solid(crate, 0, 0, 0.71)
      }
    }
  }
  for (const line of sidings) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        dx = line[i][0] - x,
        dz = line[i][1] - z
      const count = Math.ceil(Math.hypot(dx, dz) / 2.4)
      for (let j = 0; j < count; j++) {
        const u = x + (dx * (j + 0.5)) / count,
          v = z + (dz * (j + 0.5)) / count
        if (nearRail(u, v, 2.2)) continue
        const beam = part(g, u, 0, v, Math.atan2(-dz, dx))
        const half = Math.hypot(dx, dz) / count / 2
        for (const s of [-0.717, 0.717]) {
          const y0 = kit.ground(beam, -half, s),
            y1 = kit.ground(beam, half, s)
          rod(beam, ash, [-half, y0 + 0.05, s], [half, y1 + 0.05, s], 0.076)
        }
        for (const t of [-0.66, 0, 0.66]) {
          const x = t * half
          rod(beam, soot, [x, kit.ground(beam, x, -1.19), -1.19], [x, kit.ground(beam, x, 1.19), 1.19], 0.114)
        }
      }
    }
  }
  for (let i = -2; i <= 2; i++) {
    const post = foot(kit, bay, i * 18, 22)
    rod(post, slate, [0, -1, 0], [0, 7.5, 0], 0.12)
    block(post, slate, 0, 7.39, 0, 2.05, 0.18, 0.22)
    for (const x of [-0.75, 0.75]) {
      block(post, dark, x, 7.1, 0, 0.58, 0.48, 0.61)
      block(post, ice, x, 7.02, -0.32, 0.48, 0.27, 0.051)
    }
    kit.bulb(post, 0, 6.9, -0.45, 96, cold)
    kit.solid(post, 0, 0, 0.14)
  }
}

function arch(g, m, x, y, z, r, width) {
  for (let i = 0; i < 22; i++) {
    const a = (i * Math.PI) / 22,
      b = ((i + 1) * Math.PI) / 22
    rod(
      g,
      m,
      [x + r * Math.cos(a), y + r * Math.sin(a), z],
      [x + r * Math.cos(b), y + r * Math.sin(b), z],
      width,
      8,
    )
  }
}
function church(kit, g) {
  const facade = foot(kit, g, 746.2, -314.53, -0.918)
  // Stone archivolts, inset timber leaves and a radial leaded fanlight.
  block(facade, stone, 0, 3.6, -0.15, 9.75, 9.3, 0.77)
  block(facade, soot, 0, 1.32, 0.26, 3.56, 4.19, 0.21)
  cone(facade, soot, 0, 3.32, 0.265, 1.79, 1.79, 0.21, 42).rotation.x = Math.PI / 2
  for (let i = 0; i < 3; i++) {
    const radius = 1.87 + i * 0.265
    arch(facade, i === 1 ? slate : limestone, 0, 3.32, 0.51, radius, 0.158)
    for (const s of [-1, 1]) {
      const x = radius * s
      rod(facade, i === 1 ? slate : limestone, [x, -1, 0.51], [x, 3.32, 0.51], 0.154, 8)
      block(facade, stone, x, 3.29, 0.51, 0.33, 0.25, 0.46)
      block(facade, stone, x, 0.2, 0.51, 0.33, 0.66, 0.5)
      kit.solid(facade, x, 0.5, 0.13)
    }
  }
  for (let i = -7; i <= 7; i++) block(facade, wood, i * 0.221, 1.4, 0.395, 0.208, 3.71, 0.06)
  for (const s of [-1, 1]) {
    for (const y of [0.53, 2.61]) block(facade, dark, s * 0.94, y, 0.454, 1.32, 0.105, 0.056)
    ring(facade, bronze, s * 0.195, 1.55, 0.496, 0.1, 0.024)
    for (let i = 0; i < 3; i++) {
      const x = s * (3.81 + i * 0.32)
      block(facade, i === 1 ? warm : soot, x, 4.35, 0.289, 0.23, 3.74, 0.103)
      block(facade, limestone, x, 2.48, 0.3, 0.34, 0.18, 0.26)
    }
  }
  for (let i = 0; i < 13; i++) {
    const a = (Math.PI * i) / 12
    rod(facade, bronze, [0, 3.32, 0.44], [1.71 * Math.cos(a), 3.32 + 1.71 * Math.sin(a), 0.44], 0.035)
  }
  for (const r of [0.62, 1.17, 1.71]) arch(facade, bronze, 0, 3.32, 0.438, r, 0.034)
  // The dressed stone continues up to the gable on the surveyed west wall.
  block(facade, stone, 0.19, 11.47, -0.3, 9.22, 7.34, 0.88)
  for (const h of [7.88, 14.62, 15.03]) block(facade, limestone, 0.19, h, 0.22, 9.58, 0.18, 0.48)
  for (const s of [-1, 1]) {
    const x = 0.19 + s * 4.36
    block(facade, limestone, x, 7.1, 0.38, 0.56, 15.48, 0.57)
    for (const h of [2.22, 7.67, 13.93, 14.45]) block(facade, stone, x, h, 0.46, 0.84, 0.31, 0.69)
  }
  const rose = part(facade, 0.19, 11.18, 0.18)
  const bluePane = new T.MeshBasicMaterial({ color: 0x567f95 })
  const emberPane = new T.MeshBasicMaterial({ color: 0xbe6235 })
  cone(rose, soot, 0, 0, 0, 2.66, 2.66, 0.13, 48).rotation.x = Math.PI / 2
  ring(rose, limestone, 0, 0, 0.095, 2.75, 0.205)
  ring(rose, bronze, 0, 0, 0.225, 2.51, 0.066)
  ring(rose, stone, 0, 0, 0.18, 1.16, 0.083)
  for (let i = 0; i < 12; i++) {
    const spoke = part(rose, 0, 0, 0.11)
    spoke.rotation.z = (i * TAU) / 12
    const pane = cone(spoke, i % 3 === 1 ? emberPane : bluePane, 0, 1.82, 0, 0.393, 0.393, 0.049, 16)
    pane.rotation.x = Math.PI / 2
    pane.scale.z = 1.52
    rod(spoke, stone, [0, 0.36, 0.08], [0, 1.17, 0.08], 0.071)
    rod(spoke, bronze, [0, 1.16, 0.057], [0, 2.52, 0.057], 0.024)
    ring(spoke, bronze, 0, 0.788, 0.027, 0.143, 0.038)
    cone(spoke, emberPane, 0, 0.788, 0, 0.143, 0.143, 0.03, 12).rotation.x = Math.PI / 2
  }
  cone(rose, warm, 0, 0, 0.147, 0.427, 0.427, 0.075, 24).rotation.x = Math.PI / 2
  ring(rose, limestone, 0, 0, 0.21, 0.447, 0.091)
  const tower = part(g, 751.56, 0, -308.3, -0.918)
  clock(kit, tower, 0, 40, 0.15, 1.94)
  kit.bulb(facade, 0, 5.63, 1.76, 59, amber)
  for (let j = -7; j <= 7; j++) kit.solid(facade, j * 0.65, 0.36, 0.16)
  const r = rng(777)
  for (const s of [-1, 1]) {
    for (let j = 0; j <= 17; j++) {
      const u = s * 3.28,
        v = 1 + j * 0.62
      const post = foot(kit, facade, u, v)
      if (j % 6 === 0 || j === 17) {
        block(post, slate, 0, 0.62, 0, 0.46, 1.84, 0.46)
        block(post, limestone, 0, 1.56, 0, 0.6, 0.14, 0.6)
        cone(post, stone, 0, 1.78, 0, 0.035, 0.29, 0.36, 4)
      } else {
        rod(post, dark, [0, -0.14, 0], [0, 1.26, 0], 0.037)
        cone(post, bronze, 0, 1.364, 0, 0.002, 0.073, 0.23, 5)
      }
      kit.solid(post, 0, 0, 0.105)
      if (j < 17) {
        const next = kit.ground(facade, u, v + 0.62)
        for (const y of [0.33, 1.09])
          rod(facade, dark, [u, post.position.y + y, v], [u, next + y, v + 0.62], 0.036)
      }
    }
    lamp(kit, facade, s * 2.45, 11.94, amber, 2.9)
    for (let j = 0; j < 16; j++) {
      const b = foot(kit, facade, s * (1.25 + r() * 1.5), 1.3 + r() * 1.72)
      const h = 0.121 + r() * 0.17
      cone(b, j % 3 ? red : white, 0, h / 2, 0, 0.068, 0.073, h)
      cone(b, j % 4 ? warm : ruby, 0, h + 0.028, 0, 0.009, 0.035, 0.061)
    }
    kit.bulb(facade, s * 2, 0.375, 1.94, 3, 0xff872a)
  }
  board(kit, facade, 4.5, 12, -0.115, 'Linsenbühlkirche', 'Abendgebet | 19.30 Uhr')
}

function campus(kit, g) {
  const { x, z, top, angle, left, start, run, drop, count, width } = entrance
  const hall = part(g, x, top, z, angle)
  const flight = part(hall, left, 0, 0)
  block(flight, stone, 0, -0.31, start / 2, width, 0.62, start)
  for (let i = 0; i < count; i++) {
    const y = (-i * drop) / count,
      v = start + ((i + 0.5) * run) / count
    block(flight, stone, 0, y - 0.34, v, width, 0.68, run / count + 0.008)
    block(flight, slate, 0, y - 0.009, v + run / count / 2 - 0.035, width, 0.021, 0.065)
  }
  for (const side of [-1, 1]) {
    const u = side * (width / 2 - 0.16)
    for (let i = 0; i <= count; i += 3) {
      const y = (-i * drop) / count,
        v = start + (i * run) / count
      rod(flight, steel, [u, y - 0.15, v], [u, y + 1, v], 0.042)
      kit.solid(flight, u, v, 0.08)
    }
    for (const h of [0.55, 1]) rod(flight, steel, [u, h, start], [u, h - drop, start + run], 0.042)
  }
  // Recessed glazing between heavy concrete fins.
  for (let i = -4; i <= 4; i++) {
    const b = part(hall, i * 4, 0, 0)
    block(b, slate, 0, 2.42, 0.17, 4.04, 7.26, 0.51)
    block(b, stone, -1.91, 2.42, 0.68, 0.34, 7.27, 1.05)
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 1.146
      block(b, dark, x, 1.5, 0.46, 1.125, 3.76, 0.122)
      block(b, rubber, x, 1.72, 0.53, 1.032, 3.24, 0.035)
      block(b, i === -1 ? warm : glass, x, 4.13, 0.55, 1.049, 1.45, 0.055)
      block(b, steel, x, 1.12, 0.567, 1.115, 0.051, 0.056)
      kit.solid(b, x, 0.58, 0.58)
    }
    block(b, stone, 0, 3.53, 1.84, 4.02, 0.34, 3.98)
    block(b, slate, 0, 3.23, 2.4, 2.87, 0.145, 0.36)
    if (i % 3) {
      block(b, ice, 0, 3.139, 2.4, 2.68, 0.05, 0.245)
      kit.bulb(b, 0, 3.01, 2.4, 39, cold, i === -1 ? 2.4 : null)
    }
  }
  const plaza = foot(kit, hall, 1, 11.2)
  // Abstract weathered steel blades around a slit of light.
  block(plaza, stone, 0, -0.12, 0, 4, 1.05, 3.45)
  block(plaza, soot, 0, 0.443, 0, 3.8, 0.1, 3.32)
  for (const s of [-1, 1]) {
    block(plaza, rust, s * 1.1, 2.85, 0, 0.393, 5.16, 2.53).rotation.z = s * 0.261
    block(plaza, bronze, s * 0.98, 2.85, 0.87, 0.042, 5.16, 0.34).rotation.z = s * 0.261
    block(plaza, warm, s * 0.29, 0.507, 0, 0.145, 0.038, 2.62)
  }
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) kit.solid(plaza, x * 1.31, z * 1.14, 0.73)
  kit.bulb(plaza, 0, 0.778, 0, 26, 0xff822f)
  const sign = foot(kit, hall, -9.26, 12.15, -0.23)
  block(sign, slate, 0, 1.24, 0, 1.89, 3.61, 0.347)
  kit.sign(sign, 0, 2.32, 0.18, 1.796, 1.23, 'HSG', 0, '#0d392c', '#dedcc6')
  kit.sign(sign, 0, 1.48, 0.18, 1.796, 0.4, 'Universität', 0, '#172d2d')
  kit.sign(sign, 0, 1.13, 0.18, 1.796, 0.3, 'St.Gallen', 0, '#172d2d')
  clock(kit, sign, 0, 0.59, 0.247, 0.35)
  for (const x of [-0.63, 0, 0.63]) kit.solid(sign, x, 0, 0.34)
  for (const x of [-19, -12, 10, 17]) {
    const seat = foot(kit, hall, x, 8.24, Math.PI / 2)
    bench(kit, seat, 0, 0)
    lamp(kit, hall, x, 10.86, cold, 3.11)
  }
  for (let i = -9; i < 10; i++) {
    const low = foot(kit, hall, i * 2.1, 17)
    block(low, dark, 0, 0.35, 0, 0.16, 1.1, 0.16)
    block(low, ice, 0, 0.742, 0, 0.171, 0.083, 0.171)
    kit.solid(low, 0, 0, 0.09)
  }
}

export function landmarks(scene, kit) {
  const models = [park, baths, freight, church, campus, school, depot, stage].map((build, i) => {
    const root = group(scene)
    build(kit, root, {foot,lamp,board,clock,ring,cone})
    kit.finish(root)
    return { root, site: sites[i] }
  })
  return (eye) => {
    for (const { root, site } of models)
      root.visible = Math.hypot(eye.x - site.x, eye.z - site.z) < site.radius + 220
  }
}
