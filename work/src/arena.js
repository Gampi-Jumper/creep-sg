import {doors as shoppingDoors} from './mallPlan.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rng, matte, canvas, asTexture, mesh } from './utils'
import {
  transitKit,
  block,
  part,
  rod,
  bench,
  steel,
  dark,
  stone,
  slate,
  ice,
  glass,
  wood,
} from './transitKit'
import { arena, shop, rowDepth, rowRise, rows, stairWidth, stairLength } from './arenaPlan'

const pi = Math.PI,
  half = pi / 2,
  deck = arena.level
const concrete = matte(0x848882, { emissive: 0x13171a, side: T.DoubleSide })
const metal = matte(0x586261, { emissive: 0x10191b, side: T.DoubleSide })
const white = matte(0xe1e2d4, { emissive: 0x424c48 })
const emerald = matte(0x077542, { emissive: 0x022113 })
const pane = matte(0x18373b, { emissive: 0x122325 })
const sodium = new T.MeshBasicMaterial({ color: 0xffd6a1 })
const green = new T.MeshBasicMaterial({ color: 0x78e6ad })
const fabric = matte(0x8b9b94, { side: T.DoubleSide, transparent: true, opacity: 0.64, depthWrite: false })
const blue = '#101c21',
  pine = '#09392b'
function lamp(kit, g, x, y, z, power, phase = null, warm = false) {
  const b = kit.bulb(g, x, y, z, power, warm ? 0xffc788 : 0xc6e2ff, phase)
  b.underground = false
  b.arena = true
}
function turf() {
  const ctx = canvas(3072, 2048),
    r = rng(1879)
  ctx.scale(3072 / 116, 2048 / 76)
  ctx.translate(58, 38)
  ctx.fillStyle = '#1c392c'
  ctx.fillRect(-59, -39, 118, 78)
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = i % 2 ? '#31553b' : '#294d37'
    ctx.fillRect(-52.5 + (i * 105) / 18, -35.5, 5.875, 71)
  }
  for (let i = 0; i < 3700; i++) {
    ctx.fillStyle = r() < 0.4 ? '#12191815' : '#82845410'
    ctx.beginPath()
    ctx.ellipse(
      r() * 115 - 57.5,
      r() * 76 - 38,
      0.12 + r() ** 3 * 2.6,
      0.08 + r() ** 3 * 0.84,
      r() - 0.5,
      0,
      2 * pi,
    )
    ctx.fill()
  }
  ctx.strokeStyle = '#bdc6b2'
  ctx.lineWidth = 0.12
  const arc = (x, y, r, a = 0, b = 2 * pi) => {
    ctx.beginPath()
    ctx.arc(x, y, r, a, b)
    ctx.stroke()
  }
  ctx.strokeRect(-52.5, -34, 105, 68)
  ctx.strokeRect(-0.01, -34, 0.02, 68)
  arc(0, 0, 9.15)
  arc(0, 0, 0.11)
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 310; j++) {
      ctx.fillStyle = '#73513638'
      ctx.beginPath()
      ctx.ellipse(-52.5 + r() ** 2 * 6, r() * 8 - 4, r() * 0.49, r() * 0.24, r(), 0, 2 * pi)
      ctx.fill()
    }
    ctx.strokeRect(-52.5, -20.16, 16.5, 40.32)
    ctx.strokeRect(-52.5, -9.16, 5.5, 18.32)
    arc(-41.5, 0, 9.15, -0.926, 0.926)
    arc(-41.5, 0, 0.11)
    arc(-52.5, 34, 1, -half, 0)
    arc(-52.5, -34, 1, 0, half)
    ctx.rotate(pi)
  }
  for (const x of [-37, 35]) {
    const l = ctx.createRadialGradient(x, 0, 0, x, 0, 39)
    l.addColorStop(0, '#9cc8c028')
    l.addColorStop(1, '#54728500')
    ctx.fillStyle = l
    ctx.fillRect(-58, -38, 116, 76)
  }
  const field = ctx.getImageData(0, 0, 3072, 2048)
  for (let j = 0; j < field.data.length; j += 4) {
    const v = (r() - 0.5) * 31
    for (let k = 0; k < 3; k++) field.data[j + k] += v
  }
  ctx.putImageData(field, 0, 0)
  return new T.MeshBasicMaterial({ map: asTexture(ctx) })
}
function football(g) {
  const pitch = mesh(g, new T.PlaneGeometry(116, 76), turf(), 0, 0.014, 0)
  pitch.rotation.x = -half
  for (const side of [1, -1]) {
    const end = part(g, 0, 0, 0, side === 1 ? 0 : pi)
    for (const z of [-3.66, 3.66]) {
      rod(end, white, [52.5, 0, z], [52.5, 2.44, z], 0.061)
      rod(end, steel, [52.5, 0, z], [54.8, 0, z], 0.033)
      rod(end, steel, [54.8, 0, z], [54.8, 2.55, z], 0.026)
      rod(end, white, [52.5, 2.44, z], [54.8, 2.48, z], 0.015)
      for (let k = 1; k <= 18; k++) rod(end, white, [52.5, 0.13 * k, z], [54.8, 0.13 * k, z], 0.006)
      for (let k = 0; k < 18; k++) rod(end, white, [52.5 + 0.13 * k, 0, z], [52.5 + 0.13 * k, 2.44, z], 0.006)
    }
    rod(end, white, [52.5, 2.44, -3.66], [52.5, 2.44, 3.66], 0.061)
    for (let k = 0; k <= 56; k++) {
      const z = (k * 7.32) / 56 - 3.66
      rod(end, white, [54.8, 0, z], [54.8, 2.44, z], 0.006)
      rod(end, white, [52.5, 2.44, z], [54.8, 2.44, z], 0.006)
    }
    for (let k = 0; k <= 18; k++) {
      rod(end, white, [54.8, 0.134 * k, -3.66], [54.8, 0.134 * k, 3.66], 0.006)
      rod(end, white, [52.5 + 0.127 * k, 2.44, -3.66], [52.5 + 0.127 * k, 2.44, 3.66], 0.006)
    }
    for (const z of [-34, 34]) {
      rod(end, white, [52.5, 0, z], [52.5, 1.65, z], 0.019)
      block(end, emerald, 52.73, 1.49, z, 0.45, 0.31, 0.025)
    }
  }
}
// One instanced moulded seat with a folded pan, steel foot and rounded back.
function seats() {
  const base = new T.BoxGeometry(0.38, 0.095, 0.34).translate(0, 0.38, 0)
  const foot = new T.BoxGeometry(0.066, 0.35, 0.067).translate(0, 0.175, 0.09)
  const back = new T.BoxGeometry(0.43, 0.4, 0.058).rotateX(0.14).translate(0, 0.59, 0.174)
  const pos = back.attributes.position
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0.6) pos.setX(i, pos.getX(i) * 0.89)
  const all = new T.InstancedMesh(mergeGeometries([base, foot, back]), new T.MeshBasicMaterial(), 24000)
  const o = new T.Object3D(),
    col = new T.Color(),
    r = rng(1900)
  let n = 0
  const glyphs = [
    '11110100111010001000',
    '01111000100010000111',
    '01111000011000011110',
    '01111000101110010111',
  ]
  return {
    add(g, x, y, z, letter = false) {
      o.position.set(x, y, z)
      o.updateMatrix()
      all.setMatrixAt(n, o.matrix.premultiply(g.matrixWorld))
      col.setHex(letter ? 0xb8c5be : r() < 0.55 ? 0x12603c : 0x155434).multiplyScalar(0.54 + r() * 0.53)
      all.setColorAt(n++, col)
    },
    letters(x, j) {
      const u = Math.floor((40 - x) / 4),
        v = Math.floor((21 - j) / 3)
      return (
        u >= 0 && u < 20 && u % 5 < 4 && v >= 0 && v < 5 && glyphs[Math.floor(u / 5)][v * 4 + (u % 5)] === '1'
      )
    },
    finish(root) {
      all.count = n
      root.add(all)
    },
  }
}
function tunnel(kit, g, name) {
  for (const s of [-1, 1]) {
    block(g, concrete, s * 2.98, 1.92, 19, 0.34, 3.84, 24.2)
    block(g, emerald, s * 2.79, 1.04, 19, 0.032, 0.44, 24.2)
    block(g, metal, s * 2.77, 0.16, 19, 0.06, 0.31, 24.2)
    for (let z = 8; z < 31; z += 3) {
      block(g, slate, s * 2.77, 1.98, z, 0.07, 3.94, 0.09)
      rod(g, steel, [s * 2.64, 1.13, z], [s * 2.78, 1.13, z], 0.022)
    }
    rod(g, steel, [s * 2.64, 1.13, 7], [s * 2.64, 1.13, 31], 0.04)
    kit.sign(g, s * 2.73, 2.18, 18, 6, 0.83, 'FC ST.GALLEN  1879', -s * half, pine)
  }
  const dust = rng(1879 + name.charCodeAt(0))
  for (let j = 0; j < 72; j++) {
    const side = dust() < 0.5 ? -1 : 1
    const z = 7.45 + dust() * 23
    const height = 0.25 + dust() ** 2 * 3
    block(g, slate, side * 2.802, 3.78 - height / 2, z, 0.02, height, 0.023 + dust() * 0.076)
    if (j % 2 === 0)
      block(
        g,
        j % 4 ? stone : wood,
        side * (1.31 + dust() * 1.26),
        0.011,
        z,
        0.08 + dust() * 0.13,
        0.006,
        0.12 + dust() * 0.15,
      ).rotation.y = dust() * pi
  }
  for (let j = 0; j < 25; j++) {
    const z = 8 + j * 0.79
    const x = Math.sin(j * 1.732) * 0.14 + Math.cos(j * 0.27) * 0.4
    const track = part(g, x, 0.008, z, j % 2 ? -0.17 : 0.13)
    block(track, dark, 0, 0, 0, 0.095, 0.005, 0.14)
    block(track, dark, 0, 0, 0.137, 0.073, 0.005, 0.064)
  }
  block(g, concrete, 0, 3.96, 19, 5.99, 0.36, 24.2)
  for (let z = 9; z <= 30; z += 4) {
    block(g, dark, 0, 3.71, z, 2.32, 0.12, 0.36)
    block(g, z === 17 ? slate : ice, 0, 3.638, z, 2.1, 0.04, 0.25)
    if (z !== 17) lamp(kit, g, 0, 3.5, z, z === 9 ? 9 : 21, z === 21 ? 2.1 : null)
  }
  kit.sign(g, 0, 3.38, 7, 3.53, 0.62, '↑   AUSGANG', pi, pine, '#caffe0')
  block(g, dark, 0, 3.36, 7.055, 3.6, 0.7, 0.09)
  block(g, metal, 0, 4.98, 31.15, 8.5, 2.4, 0.6)
  kit.sign(g, 0, 5.23, 31.48, 8.3, 1.65, 'SEKTOR   ' + name, 0, pine)
  kit.sign(g, 0, 4.18, 31.48, 8.2, 0.46, 'BERIT   SITTERSTADION', 0, blue)
  for (const x of [-2.91, 2.91]) {
    block(g, steel, x, 2, 31.25, 0.42, 4, 0.62)
    block(g, green, x, 2.9, 31.59, 0.11, 1.54, 0.04)
  }
  // Two disused turnstiles frame a clear central passage.
  for (const x of [-1.94, 1.94]) {
    block(g, metal, x, 0.53, 29, 0.4, 1.06, 1.45)
    block(g, green, x, 1.08, 29.5, 0.2, 0.03, 0.18)
    for (let j = 0; j < 3; j++)
      rod(
        g,
        steel,
        [x, 0.77, 29],
        [
          x - Math.sign(x) * 0.54,
          0.77 + Math.cos((j * 2 * pi) / 3) * 0.5,
          29 + Math.sin((j * 2 * pi) / 3) * 0.5,
        ],
        0.029,
      )
    kit.solid(g, x, 29, 0.68)
  }
}

// Every side uses a local +Z axis running from pitch to outer wall.
function stand(kit, g, id, chairs) {
  const long = id === 'A' || id === 'C',
    n = long ? 52 : 33,
    aisle = long ? 26 : 17
  g.updateWorldMatrix(true, false)
  tunnel(kit, g, id)
  for (let i = 0; i < rows; i++) {
    const z = 7 + (i + 0.5) * rowDepth,
      top = (i + 1) * rowRise,
      h = top - rowRise / 2
    const gap = i < 8 ? 3.22 : 0
    for (const s of [-1, 1]) {
      for (const [a, b] of [
        [gap, aisle - 1.15],
        [aisle + 1.15, n],
      ]) {
        block(g, concrete, (s * (a + b)) / 2, h, z, b - a, rowRise + 0.006, rowDepth + 0.002)
        if (id === 'D' && i < 16 && i % 3 === 0) {
          for (let k = a + 0.4; k < b - 0.8; k += 2.25)
            rod(g, steel, [s * k, top, z], [s * k, top + 0.89, z], 0.036)
          rod(g, steel, [s * a, top + 0.89, z], [s * b, top + 0.89, z], 0.036)
        }
        if (id === 'D' && i < 16) continue
        for (let x = a + 0.26; x < b - 0.21; x += 0.5) {
          if (id === 'A' && i > 20) continue
          chairs.add(g, s * x, top, z, id === 'C' && chairs.letters(s * x, i))
        }
      }
      for (let j = -1; j <= 1; j++) {
        const y = h + (j * rowRise) / 3,
          d = z + (j * rowDepth) / 3
        block(g, stone, s * aisle, y, d, 2.31, rowRise / 3 + 0.005, rowDepth / 3 + 0.005)
        block(g, white, s * aisle, y + rowRise / 6, d - 0.11, 2.28, 0.012, 0.041)
      }
    }
  }
  for (const s of [-1, 1]) {
    for (const x of [aisle - 1.09, aisle + 1.09]) {
      for (let j = 0; j < rows; j += 3) {
        const z = 7 + (j + 0.5) * rowDepth,
          y = (j + 1) * rowRise
        rod(g, steel, [s * x, y - 0.2, z], [s * x, y + 0.96, z], 0.031)
      }
      rod(g, steel, [s * x, 1.46, 7.395], [s * x, 1.46 + 27 * rowRise, 7.395 + 27 * rowDepth], 0.038)
    }
    for (const [a, b] of [
      [3.15, aisle - 1.2],
      [aisle + 1.2, n],
    ]) {
      block(g, dark, (s * (a + b)) / 2, 0.51, 6.98, b - a, 1.02, 0.16)
      kit.sign(
        g,
        (s * (a + b)) / 2,
        0.53,
        6.885,
        b - a - 0.08,
        0.89,
        s > 0 ? 'ST.GALLER KANTONALBANK     •     FCSG 1879' : 'BERIT KLINIK     •     ST.GALLEN',
        pi,
        pine,
        '#b2c6b6',
      )
    }
    block(g, pane, (s * (n + 3)) / 2, 3.02, 30.6, n - 3, 6.04, 0.19)
    block(g, metal, (s * (n + 3)) / 2, 8.59, 30.28, n - 3, 5.15, 0.36)
    block(g, concrete, (s * (n + 3)) / 2, 12.78, 30.21, n - 3, 3.24, 0.54)
    block(g, fabric, (s * n) / 2, 17.49, 30.68, n, 6.15, 0.11)
    for (let j = 4; j < n; j += 2.6) block(g, steel, s * j, 3, 30.76, 0.093, 6.04, 0.13)
  }
  block(g, metal, 0, 10.3, 30.56, 6.05, 8.46, 0.47)
  for (const sign of [-1, 1]) {
    for (let j = 6; j < n - 1; j += 7) {
      block(g, metal, sign * j, 4.93, 31.18, 4.79, 0.69, 0.18)
      block(g, metal, sign * j, 3.39, 30.87, 4.73, 2.33, 0.17)
      for (let k = 0; k < 10; k++) block(g, slate, sign * j, 2.43 + 0.2 * k, 30.98, 4.65, 0.05, 0.1)
      block(g, steel, sign * j, 2.19, 31.12, 4.98, 0.16, 0.66)
      kit.sign(
        g,
        sign * j,
        4.93,
        31.29,
        4.6,
        0.56,
        j === 6 ? 'TICKETS   •   ' + id : 'KIOSK   /   ' + id,
        0,
        blue,
      )
    }
    block(g, concrete, sign * 2.65, 2.23, 6.86, 1.13, 4.46, 0.33)
  }
  if (id === 'D') {
    block(g, metal, 0, 10.7, 31.21, 23.22, 1.96, 0.26)
    kit.sign(g, 0, 10.7, 31.355, 23, 1.72, 'BERIT   SITTERSTADION', 0, pine)
    for (const s of [-1, 1]) {
      kit.sign(
        g,
        s * 10,
        1.06,
        6.78,
        13.21,
        1.76,
        s === 1 ? 'ESPENBLOCK' : '1879   •   ST.GALLEN',
        pi,
        '#0b3528',
        '#bac5b6',
      )
      block(g, dark, s * 10, 1.06, 6.825, 13.31, 1.84, 0.062)
      lamp(kit, g, s * 6.1, 5.5, 31.29, 54, s < 0 ? 1.6 : null)
      block(g, ice, s * 6.1, 5.54, 31.15, 1.41, 0.095, 0.52)
    }
  }
  if (id === 'A') {
    block(g, metal, 0, 14.89, 26.5, 104, 8.75, 6.72)
    for (let j = 0; j < 2; j++) {
      for (let i = -45; i <= 45; i += 4.5) {
        block(
          g,
          (i === 0 || i === -27 || i === 36) && j === 1 ? sodium : pane,
          i,
          12.85 + j * 3.4,
          23,
          4.44,
          2.47,
          0.29,
        )
        block(g, steel, i + 2.23, 12.85 + j * 3.4, 22.8, 0.113, 2.7, 0.17)
      }
      block(g, stone, 0, 11.45 + j * 3.4, 22.38, 99, 0.48, 2.62)
      rod(g, steel, [-49, 12.48 + j * 3.4, 21.18], [49, 12.48 + j * 3.4, 21.18], 0.056)
      for (let x = -49; x <= 49; x += 2)
        rod(g, steel, [x, 11.63 + j * 3.4, 21.18], [x, 12.48 + j * 3.4, 21.18], 0.035)
    }
    kit.sign(g, 0, 18.51, 23.06, 34, 1.15, 'BERIT   SITTERSTADION', pi, blue)
  }
  block(g, metal, 0, 21.77, 18.3, n * 2, 0.34, 25.66).rotation.x = 0.047
  block(g, steel, 0, 22.23, 5.56, n * 2, 0.74, 0.28)
  block(g, concrete, 0, 20.92, 30.9, n * 2, 0.65, 0.51)
  for (let x = -n + 1; x < n; x += 2.3) block(g, pane, x, 22.07, 18.4, 2.12, 0.106, 19).rotation.x = 0.047
  for (let d = 8; d < 30; d += 3.8) block(g, steel, 0, 21.56 - (d - 18) * 0.047, d, n * 2, 0.15, 0.12)
  for (let x = -n + 3.5; x < n; x += 7) {
    block(g, steel, x, 10.5, 30.89, 0.43, 21, 0.46)
    rod(g, steel, [x, 22, 5.61], [x, 20.99, 30.99], 0.136)
    rod(g, metal, [x, 21.96, 5.61], [x, 18.87, 30.95], 0.13)
    for (let j = 1; j < 9; j++)
      rod(
        g,
        steel,
        [x, 21.9 - 0.12 * j, 5.6 + j * 2.76],
        [x, 21.82 - 0.325 * (j + 1), 5.6 + (j + 1) * 2.76],
        0.062,
      )
    for (let j = 0; j < 3; j++)
      rod(g, dark, [x, 8.21 + j * 0.5, 30.96], [x + 6.9, 8.21 + j * 0.5, 30.96], 0.052)
    block(g, dark, x, 21.42, 6, 4.91, 0.85, 0.5)
    const lit = Math.sin(x * 1.59) > 0.12
    for (let j = -4; j <= 4; j++)
      block(g, lit ? ice : slate, x + j * 0.5, 21.4, 5.72, 0.45, 0.62, 0.13).rotation.x = -0.52
    if (lit) lamp(kit, g, x, 21.1, 5.47, 44, x > 4 ? null : 1.9)
  }
  if (!long) {
    block(g, dark, 0, 17.74, 26, 12.95, 5.81, 0.64)
    kit.sign(g, 0, 17.7, 25.56, 12.48, 4.56, 'FCSG   0 – 0   GAST | 00 : 00  ', pi, '#071318', '#8ab399')
    for (const x of [-5, 5]) rod(g, metal, [x, 20.3, 26], [x, 21.63, 26], 0.12)
  }
}
// Radial concrete terraces join the four straight banks without square corners.
function corner(g, chairs) {
  for (let k = 0; k < 9; k++) {
    const q = part(g, 0, 0, 0, ((k + 0.5) * pi) / 18)
    q.updateWorldMatrix(true, false)
    const wide = 2 * Math.tan(pi / 36)
    for (let j = 0; j < rows; j++) {
      const r = 7 + (j + 0.5) * rowDepth,
        y = (j + 1) * rowRise
      block(q, concrete, 0, y - rowRise / 2, r, (r + 0.43) * wide, rowRise, rowDepth + 0.002)
      const count = Math.floor(((r - 0.36) * wide) / 0.52)
      for (let h = 0; h < count; h++) chairs.add(q, (h - (count - 1) / 2) * 0.51, y, r)
    }
    block(q, metal, 0, 21.77, 18.3, 5.53, 0.34, 25.66).rotation.x = 0.047
    block(q, steel, 0, 22.23, 5.56, 1.02, 0.74, 0.28)
    block(q, pane, 0, 3.1, 30.66, 5.45, 6.2, 0.2)
    block(q, concrete, 0, 10.25, 30.5, 5.49, 8.56, 0.34)
    block(q, fabric, 0, 17.54, 30.7, 5.46, 6.1, 0.14)
    if (!(k % 2)) {
      block(q, steel, 0, 10.53, 30.9, 0.42, 21, 0.42)
      rod(q, steel, [0, 22, 5.61], [0, 19, 30.93], 0.129)
    }
  }
}

function shops(kit, site) {
  const h = deck - shop.level
  const g = part(site, shop.x, -h, shop.z, shop.angle)
  // The glass entrance bays occupy the street level below the stadium deck.
  for(const door of shoppingDoors){
    const port=part(site,door.x,-h,door.z,Math.atan2(door.dx,door.dz))
    const west=door.dx!==0
    block(port,concrete,0,5.32,1.88,22,1.91,3.95)
    block(port,steel,0,6.33,3.8,22,.13,.13)
    block(port,dark,0,2.26,.05,22,4.54,.14)
    kit.sign(port,0,5.39,3.89,16,1.55,'SHOPPING ARENA',0,'#44494a','#eff6ff')
    for(let j=-6;j<=6;j++){
      const x=j*1.68
      block(port,glass,x,2.01,.48,1.63,3.96,.055)
      block(port,metal,x-.838,2.1,.48,.068,4.2,.15)
      block(port,steel,x,1.17,.526,1.65,.056,.031)
      if(Math.abs(j)>1){
        block(port,pane,x,1.57,.28,1.6,3,.08)
        block(port,steel,x,2.93,.59,1.66,.078,.08)
      }
    }
    for(const x of [-8.4,-3.42,3.42,8.4]){
      rod(port,concrete,[x,-.4,3.27],[x,4.46,3.27],.241)
      kit.solid(port,x,3.27,.24)
      if(Math.abs(x)<4)lamp(kit,port,x,3.94,2.11,35,x>0?1.7:null)
    }
    block(port,emerald,0,3.36,.63,5.23,.66,.19)
    kit.sign(port,0,3.36,.738,5.12,.61,'EINGANG   '+door.name.toUpperCase(),0,pine)
    block(port,ice,0,4.29,2.11,4.62,.079,.2)
    for(const s of [-1,1]){
      block(port,metal,s*1.24,1.53,.53,2.45,3.04,.046)
      block(port,glass,s*1.24,1.53,.569,2.29,2.88,.025)
      block(port,steel,s*1.24,1.16,.611,2.3,.067,.024)
      kit.sign(port,s*6.85,3.56,.62,5.7,.77,west?(s<0?'FCSG   FANSHOP':'SPIGA'):(s<0?'BÄCKEREI  KUHN':'COOP  RESTAURANT'),0,blue)
    }
  }
  const names = [
    'OCHSNER SPORT',
    'ORELL FÜSSLI',
    'MANGO',
    'C&A',
    'ZARA',
    'H&M',
    'NEW YORKER',
    'MÜLLER',
    'coop',
    'Fust',
    'FANSHOP  1879',
    'KASSE SÜD',
  ]
  const r = rng(962)
  for (let j = 0; j < names.length; j++) {
    const x = j < 2 ? -14.4 + 6.5 * j : 7.85 + (j - 2) * 6.5
    const bay = part(g, x, 0, 0)
    block(bay, dark, 0, 1.94, -0.03, 6.46, 3.9, 0.09)
    block(bay, metal, 0, 4.14, 0.39, 6.52, 0.92, 0.93)
    kit.sign(
      bay,
      0,
      4.13,
      0.868,
      6.2,
      0.84,
      names[j],
      0,
      j === 10 ? pine : j === 11 ? blue : '#afaea1',
      j >= 10 ? '#c7d5c7' : j === 5 ? '#821425' : '#171919',
    )
    block(bay, slate, 0, 0.1, 0.58, 6.54, 0.21, 1.17)
    block(bay, glass, 0, 1.93, 1.115, 6.5, 3.44, 0.044)
    for (let u = -3.25; u < 3.3; u += 1.625) {
      block(bay, metal, u, 1.91, 1.18, 0.067, 3.75, 0.114)
      block(bay, steel, u - 0.045, 1.91, 1.238, 0.017, 3.75, 0.014)
    }
    for (const y of [0.24, 2.91, 3.56]) block(bay, metal, 0, y, 1.18, 6.56, 0.092, 0.128)
    for (let k = 0; k < 5; k++) block(bay, slate, 0, 3.03 + 0.114 * k, 1.055, 6.41, 0.076, 0.053)
    if (j === 11) {
      for (let k = 0; k < 25; k++) block(bay, slate, 0, 0.31 + k * 0.103, 1.06, 6.46, 0.09, 0.034)
    } else {
      for (const u of [-1.99, 1.96]) {
        block(bay, wood, u, 0.52, 0.65, 1.81, 0.66, 0.6)
        for (let k = 0; k < 3; k++) {
          const b = u - 0.56 + 0.55 * k
          if (j >= 7 || j === 1) {
            for (let m = 0; m < 3; m++) {
              block(bay, wood, u, 0.92 + m * 0.48, 0.57, 1.84, 0.045, 0.65)
              for (let i = -1; i <= 1; i++)
                block(
                  bay,
                  r() > 0.5 ? stone : emerald,
                  b + i * 0.147,
                  1.12 + m * 0.48,
                  0.56,
                  0.138,
                  0.35,
                  0.24,
                )
            }
          } else {
            const material = [stone, emerald, slate, white, wood][(j + k) % 5]
            block(bay, material, b, 1.56, 0.68, 0.35, 0.71, 0.24)
            for (const s of [-1, 1]) {
              block(bay, material, b + s * 0.215, 1.61, 0.66, 0.1, 0.51, 0.15).rotation.z = s * 0.16
              block(bay, dark, b + s * 0.091, 1.06, 0.64, 0.14, 0.41, 0.19)
            }
            rod(bay, steel, [b, 1.92, 0.66], [b, 2.12, 0.66], 0.018)
          }
        }
        rod(bay, steel, [u - 1, 2.12, 0.66], [u + 1, 2.12, 0.66], 0.024)
      }
      for (const u of [-0.16, 0.16]) rod(bay, steel, [u, 0.84, 1.28], [u, 1.58, 1.28], 0.032)
    }
    rod(bay, concrete, [-3.24, -0.2, 3], [-3.24, 4.86, 3], 0.244)
    kit.solid(bay, -3.24, 3, 0.245)
    if (j % 3 !== 1) {
      block(bay, ice, 0, 3.41, 0.77, 3.71, 0.046, 0.13)
      lamp(kit, bay, 0, 3.27, 1.51, 18, j === 3 ? 2.3 : null, j % 2 === 0)
    }
  }
  for (const [x, w] of [
    [-11.1, 13.15],
    [36.98, 64.96],
  ]) {
    block(g, concrete, x, 5.42, 1.78, w, 1.88, 3.68)
    block(g, steel, x, 6.46, 3.62, w, 0.13, 0.16)
    block(g, slate, x, 4.49, 1.98, w, 0.11, 3.17)
    for (let k = -w / 2; k < w / 2; k += 3.26) block(g, metal, x + k, 5.47, 3.631, 0.029, 1.83, 0.022)
  }
  kit.sign(g, 16.9, 5.46, 3.67, 19.8, 1.56, 'SHOPPING ARENA', 0, '#44494a', '#e3ecea')
  kit.sign(g, -11, 5.46, 3.67, 12.81, 1.41, 'SHOPPING ARENA', 0, '#44494a', '#e3ecea')
  for (const x of [12, 25, 44, 60]) bench(kit, g, x, 2.03)
  for (let j = 0; j < 110; j++) {
    const x = r() * 84 - 16,
      z = r() * 3 + 1.51
    if (Math.abs(x) < 5) continue
    block(g, r() > 0.63 ? stone : slate, x, 0.023, z, 0.09 + 0.13 * r(), 0.007, 0.154).rotation.y = r() * pi
  }
  // Access stair from the shopping arcade to the west platform.
  for (let i = 0; i < 36; i++) {
    const y = (h * (i + 1)) / 36
    block(g, concrete, 0, y / 2, (-(i + 0.5) * stairLength) / 36, 9, y, stairLength / 36 + 0.004)
    block(g, steel, 0, y + 0.006, (-i * stairLength) / 36 - 0.035, 9, 0.013, 0.065)
  }
  for (const side of [-1, 1]) {
    const x = side * stairWidth
    block(g, concrete, x, h / 2, -7, 0.25, h, 14)
    rod(g, steel, [x * 0.945, 1.07, 0], [x * 0.945, h + 1.07, -14], 0.048)
    for (let j = 0; j <= 7; j++) {
      const y = (j * h) / 7
      rod(g, steel, [x * 0.945, y, -2 * j], [x * 0.945, y + 1.07, -2 * j], 0.032)
      if (j % 2 === 1) {
        block(g, ice, x * 0.96, y + 0.36, -2 * j, 0.155, 0.17, 0.34)
        lamp(kit, g, x * 0.916, y + 0.51, -2 * j, 13)
      }
    }
    rod(g, steel, [x, 4.4, 2], [x, 8.32, 2], 0.082)
  }
  block(g, metal, 0, 7.79, 2, 9.26, 1.08, 0.19)
  kit.sign(g, 0, 7.79, 2.11, 9.07, 0.95, '↑   STADION     •     SEKTOR D', 0, pine)
  kit.sign(g, 0, 7.79, 1.89, 9.07, 0.95, '↓   SHOPPING ARENA', pi, blue)
  // Remains of the old advertising banners. Two posts anchor the directions.
  const way = part(site, -98, 0, 15)
  for (const x of [-1.69, 1.69]) {
    rod(way, steel, [x, 0, 0], [x, 2.21, 0], 0.07)
    kit.solid(way, x, 0, 0.08)
  }
  block(way, dark, 0, 1.73, 0, 3.68, 1.19, 0.13)
  kit.sign(way, 0, 1.74, 0.078, 3.61, 1.12, '↗    SEKTOR D | STADION', 0, pine)
  kit.sign(way, 0, 1.74, -0.078, 3.61, 1.12, 'SHOPPING ARENA | TREPPEN    ↖', pi, blue)
  // Upper leisure building raised on columns over the forecourt.
  const box = part(site, -119.7, 0, -22.7)
  for (const x of [-17, -5, 8, 18])
    for (let z = -34; z < 36; z += 11.5) {
      rod(box, steel, [x, -7.3, z], [x, 3.68, z], 0.34)
      kit.solid(box, x, z, 0.34)
    }
  block(box, slate, 0, 10.69, 0, 40.4, 14.37, 74.46)
  // Illuminated shop directory at the base of the raised west wing.
  const west = part(box, 0, 0, 0, -half)
  const tenants = [
    ['coop', '#25281f', '#ff913b'],
    ['ALDI', '#113765', '#bedffb'],
    ['MÜLLER', '#453e2d', '#ffb358'],
    ['IKEA', '#184477', '#ffda4a'],
  ]
  for (let i = 0; i < tenants.length; i++) {
    const [label, bg, ink] = tenants[i],
      x = -20 + i * 12
    block(west, metal, x, 2.42, 20.23, 11.4, 2.3, 0.43)
    kit.sign(west, x, 2.42, 20.47, 11.14, 2.1, label, 0, bg, ink)
    lamp(kit, west, x, 1.39, 19.88, 43, i === 0 ? 1.45 : null)
  }
  const lime = matte(0xb2c742, { emissive: 0x272e09 })
  for (let j = 0; j < 4; j++) {
    const w = j % 2 ? 74.5 : 40.5
    const face = part(box, 0, 0, 0, half * j)
    const d = j % 2 ? 20.3 : 37.32
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 8; i++)
        block(
          face,
          (i + k * 3) % 7 < 3 ? lime : pane,
          ((i - 3.5) * w) / 8,
          5.91 + k * 4.78,
          d,
          w / 8,
          4.71,
          0.22,
        )
      block(face, steel, 0, 3.55 + k * 4.78, d + 0.23, w, 0.17, 0.53)
    }
    for (let x = -w / 2; x < w / 2; x += 0.42) block(face, steel, x, 10.7, d + 0.3, 0.075, 14.4, 0.41)
    block(face, steel, 0, 17.89, d + 0.23, w, 0.22, 0.49)
    kit.sign(face, -w * 0.19, 16.55, d + 0.52, 17.44, 1.82, 'SHOPPING ARENA', 0, '#39473e')
  }
}
function dugouts(kit, g) {
  for (const s of [-1, 1]) {
    const bay = part(g, s * 13, 0, -38.41)
    block(bay, dark, 0, 0.15, 0, 12, 0.3, 1.79)
    block(bay, glass, 0, 1.23, -0.86, 12, 2.07, 0.068)
    block(bay, glass, 0, 2.36, -0.09, 12, 0.057, 1.67).rotation.x = -0.11
    block(bay, emerald, 0, 2.44, 0.8, 12, 0.29, 0.13)
    kit.sign(bay, 0, 2.44, 0.875, 8, 0.26, 'FC ST.GALLEN    •    1879', 0, pine)
    for (let j = -6; j <= 6; j += 2) {
      rod(bay, steel, [j, 0.3, -0.85], [j, 2.28, -0.85], 0.049)
      rod(bay, steel, [j, 2.28, -0.85], [j, 2.45, 0.84], 0.048)
    }
    for (let j = -7; j <= 7; j++) {
      block(bay, slate, j * 0.738, 0.48, 0, 0.102, 0.45, 0.13)
      block(bay, emerald, j * 0.738, 0.72, 0, 0.64, 0.14, 0.51)
      block(bay, emerald, j * 0.738, 1.19, -0.32, 0.62, 0.92, 0.18).rotation.x = -0.13
      block(bay, white, j * 0.738, 1.63, -0.364, 0.34, 0.18, 0.16)
    }
  }
}
function podium(site) {
  // Clip the southwest edge to the street. Leave the stairwell open in the slab.
  const c = Math.cos(shop.angle),
    s = Math.sin(shop.angle)
  const stair = (x, z) => [shop.x + c * x + s * z, shop.z - s * x + c * z]
  const line = (x) => shop.z - ((x - shop.x) * s) / c
  const outline = [
    [-116, -66],
    [90, -66],
    [90, 66],
    [shop.x - ((66 - shop.z) * c) / s, 66],
    stair(stairWidth, 0),
    stair(stairWidth, -14),
    stair(-stairWidth, -14),
    stair(-stairWidth, 0),
    [-116, line(-116)],
  ]
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))
  // A ring beam supports the overhanging south-west bend above the shops.
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) * pi) / 18
    const col = part(site, -52, 0, 33, -a)
    block(col, concrete, 0, -0.55, 26, 5.64, 1.1, 10.75)
    if (i === 2 || i === 5) rod(col, concrete, [0, -7, 28], [0, -0.5, 28], 0.48)
  }
  const base = new T.ExtrudeGeometry(shape, { depth: 12, bevelEnabled: false })
  base.rotateX(-half)
  mesh(site, base, concrete, 0, -12, 0)
}
export function stadium(scene, land, city, bulbs, attachMist) {
  let model, shade = 1, lamps = []
  const painted = new Map()
  function update(eye) {
    const distance = Math.hypot(eye.x - arena.x, eye.z - arena.z)
    if (!model && distance < 380) {
      const kit = transitKit(scene, land, city, bulbs)
      const root = part(kit.root, arena.x, deck, arena.z, arena.angle)
      podium(root)
      dugouts(kit, root)
      shops(kit, root)
      const chairs = seats()
      for (let j = 0; j < 4; j++) {
        const side = part(root, 0, 0, 0, j * half)
        stand(kit, part(side, 0, 0, j % 2 ? 52 : 33), 'CBAD'[j], chairs)
        corner(part(side, j % 2 ? 33 : 52, 0, j % 2 ? 52 : 33), chairs)
      }
      model = kit.finish()
      chairs.finish(model)
      football(part(model, arena.x, deck, arena.z, arena.angle))
      attachMist(model)
      lamps = bulbs.filter((b) => b.arena)
      // Grass, seats and signs shine by themselves, see dim().
      model.traverse(({ material }) => material?.isMeshBasicMaterial && painted.set(material, material.color.clone()))
    }
    if (model) model.visible = distance < 410
  }
  // 0 while the floodlights have failed, 1 as always.
  update.dim = (power) => {
    if (!model || power === shade) return
    shade = power
    for (const lamp of lamps) lamp.dim = power
    bulbs.changed = true
    for (const [material, color] of painted) material.color.copy(color).multiplyScalar(0.045 + 0.955 * power)
  }
  return update
}
