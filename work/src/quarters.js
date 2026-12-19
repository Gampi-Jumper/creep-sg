import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { matte, box, tube, mesh, group, vec, rng, canvas, asTexture, up, TAU } from './utils'
import { worn } from './wear'
import { shell } from './shell'
import { tiles, tileKey, tileSize, chance, reserved, furnished, treads, wallThickness, parking } from './grounds'
import { bodies, car, carColors, flasher } from './wrecks'
import { windowLayout } from './wallSupport'
import { nearRail } from './railBed'
import { bicycle, shrub, leaf } from './details'
import { news, can, boxes, refuse, umbrella } from './remnants'
import { spray } from './trees'

const concrete = [0x8b887e, 0x79766d, 0x968c7a, 0x6d6f6c]
const iron = 0x24282a, zinc = 0x757b7c, timber = 0x4b3a2c, hedge = 0x18231a

// Paper, cloth, climbers and enamel share one cutout sheet.
const cells = {
  help: [0, 0, 512, 256], gone: [512, 0, 512, 256], ivy: [0, 256, 512, 768], missing: [512, 256, 256, 384],
  warning: [768, 256, 256, 384], cross: [512, 640, 192, 384], hands: [704, 640, 192, 192], bus: [896, 640, 128, 192],
  times: [704, 832, 320, 192],
}
function sheet() {
  const c = canvas(1024), r = rng(40127)
  const stain = (x, y, w, h, n, tone) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = 'rgba(' + tone + ',' + (0.03 + r() * 0.13) + ')'
      c.beginPath()
      c.ellipse(x + r() * w, y + r() * h, 6 + r() * 42, 4 + r() * 24, r() * 3, 0, TAU)
      c.fill()
    }
  }
  const inside = (name, draw) => {
    const [x, y, w, h] = cells[name]
    c.save()
    c.beginPath()
    c.rect(x + 2, y + 2, w - 4, h - 4)
    c.clip()
    c.translate(x, y)
    draw(w, h)
    c.restore()
  }
  const cloth = (text, size) => (w, h) => {
    c.fillStyle = '#b8b2a2'
    c.beginPath()
    c.moveTo(6, 8)
    c.lineTo(w - 8, 5)
    for (let i = 0; i <= 18; i++) c.lineTo(w - 8 - (i * (w - 16)) / 18, h - 8 - r() * 24)
    c.fill()
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 12; i++) {
      c.fillStyle = 'rgba(43,42,35,' + (0.05 + r() * 0.11) + ')'
      c.fillRect((i * w) / 12 + r() * 18, 0, 9 + r() * 13, h)
    }
    stain(0, 0, w, h, 34, '83,66,38')
    c.fillStyle = '#641711'
    c.font = 'bold ' + size + 'px Arial'
    c.textAlign = 'center'
    for (let i = 0; i < text.length; i++) {
      c.save()
      c.translate(w / 2 + (i - (text.length - 1) / 2) * size * 0.69, h * 0.64 + (r() - 0.5) * 22)
      c.rotate((r() - 0.5) * 0.18)
      c.fillText(text[i], 0, 0)
      c.fillRect(-4 + r() * 12, 0, 4, 14 + r() * 50)
      c.restore()
    }
    c.globalCompositeOperation = 'source-over'
  }
  inside('help', cloth('HILFE', 132))
  inside('gone', cloth('SIND WEG', 84))
  inside('ivy', (w, h) => {
    for (let k = 0; k < 11; k++) {
      let x = w * (0.2 + 0.6 * r()), y = h, lean = (r() - 0.5) * 0.7
      const end = h * (0.03 + r() * 0.42)
      while (y > end) {
        const next = [x + lean * 22 + (r() - 0.5) * 26, y - 22]
        c.strokeStyle = '#2c241b'
        c.lineWidth = 2 + (4 * y) / h
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(...next)
        c.stroke()
        ;[x, y] = next
        lean = lean * 0.9 + (r() - 0.5) * 0.4
        const spread = 34 + 62 * (y / h)
        for (let i = 0; i < 11; i++) {
          const l = 0.35 + r() * 0.65, u = x + (r() - 0.5) * spread * 2, v = y + (r() - 0.5) * 62
          c.fillStyle = r() < 0.12 ? `rgb(${104 * l},${73 * l},${43 * l})` : `rgb(${63 * l},${88 * l},${52 * l})`
          c.beginPath()
          const a = r() * TAU, s = 7 + r() * 10
          for (let j = 0; j < 5; j++) {
            const q = a + (j * TAU) / 5
            c.lineTo(u + Math.cos(q) * s, v + Math.sin(q) * s)
            c.lineTo(u + Math.cos(q + 0.63) * s * 0.55, v + Math.sin(q + 0.63) * s * 0.55)
          }
          c.fill()
        }
      }
    }
  })
  const paper = (draw) => (w, h) => {
    c.fillStyle = '#b3aa92'
    c.beginPath()
    c.moveTo(9, 7)
    c.lineTo(w - 8, 11)
    c.lineTo(w - 11, h - 46)
    c.lineTo(w - 58, h - 9)
    c.lineTo(8, h - 13)
    c.fill()
    c.globalCompositeOperation = 'source-atop'
    draw(w, h)
    stain(0, 0, w, h, 26, '65,49,25')
    c.globalCompositeOperation = 'source-over'
  }
  inside('missing', paper((w, h) => {
    c.textAlign = 'center'
    c.fillStyle = '#6b1812'
    c.font = 'bold 43px Arial'
    c.fillText('VERMISST', w / 2, 58)
    c.fillStyle = '#55564f'
    c.fillRect(53, 78, w - 106, 168)
    // A washed-out silhouette without a recognisable face.
    c.fillStyle = '#23262a'
    c.beginPath()
    c.ellipse(w / 2, 146, 33, 42, 0, 0, TAU)
    c.ellipse(w / 2, 247, 67, 60, 0, 0, TAU)
    c.fill()
    c.fillStyle = '#b3aa92'
    c.fillRect(0, 247, w, 70)
    c.fillStyle = '#26231d'
    c.font = 'bold 20px Arial'
    c.fillText('Zuletzt gesehen', w / 2, 279)
    c.fillText('beim Nebel am See', w / 2, 304)
    for (let i = 0; i < 7; i++) c.fillRect(17 + i * 33, 326, 2, 60)
  }))
  inside('warning', paper((w) => {
    c.textAlign = 'center'
    c.fillStyle = '#1e1c18'
    c.font = 'bold 37px Arial'
    c.fillText('ACHTUNG', w / 2, 64)
    c.font = 'bold 24px Arial'
    ;['Haus nicht', 'betreten.', '', 'Licht löschen.', 'Türen schliessen.', 'Leise bleiben.'].forEach((t, i) => c.fillText(t, w / 2, 118 + i * 34))
    c.strokeStyle = '#7b1f15'
    c.lineWidth = 9
    c.strokeRect(21, 20, w - 45, 62)
  }))
  inside('cross', (w, h) => {
    c.strokeStyle = '#6c130e'
    c.lineCap = 'round'
    for (const [a, b, d, e] of [[26, 42, w - 24, h * 0.62], [w - 30, 34, 29, h * 0.65]])
      for (let i = 0; i < 5; i++) {
        c.lineWidth = 6 + r() * 8
        c.beginPath()
        c.moveTo(a + r() * 11, b + r() * 11)
        c.lineTo(d + r() * 11, e + r() * 11)
        c.stroke()
      }
    c.lineWidth = 4
    for (let i = 0; i < 9; i++) {
      const x = 28 + r() * (w - 56), y = 90 + r() * 120
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + r() * 4, y + 60 + r() * 130)
      c.stroke()
    }
  })
  inside('hands', (w, h) => {
    c.strokeStyle = c.fillStyle = '#4d0f0c'
    c.lineCap = 'round'
    for (const [x, y, a, s] of [[62, 74, -0.2, 1], [136, 112, 0.25, 0.93]]) {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      c.scale(s, s)
      c.beginPath()
      c.ellipse(0, 0, 19, 22, 0, 0, TAU)
      c.fill()
      c.lineWidth = 9
      for (const [u, l] of [[-0.62, 37], [-0.23, 48], [0.1, 50], [0.43, 43], [1.35, 33]]) {
        c.beginPath()
        c.moveTo(Math.sin(u) * 15, -Math.cos(u) * 15)
        c.lineTo(Math.sin(u) * l, -Math.cos(u) * l)
        c.stroke()
      }
      for (let i = -1; i < 2; i++) c.fillRect(i * 11, 14, 5, 30 + r() * 45)
      c.restore()
    }
  })
  inside('bus', (w, h) => {
    c.fillStyle = '#29495f'
    c.fillRect(4, 4, w - 8, h - 8)
    c.fillStyle = '#c6c5b8'
    c.fillRect(14, 14, w - 28, 96)
    c.fillStyle = '#29495f'
    c.font = 'bold 92px Arial'
    c.textAlign = 'center'
    c.fillText('H', w / 2, 95)
    c.fillStyle = '#c6c5b8'
    c.font = 'bold 34px Arial'
    c.fillText('VBSG', w / 2, 152)
    stain(0, 0, w, h, 14, '52,42,28')
  })
  inside('times', (w, h) => {
    c.fillStyle = '#aaa797'
    c.fillRect(4, 4, w - 8, h - 8)
    c.fillStyle = '#29495f'
    c.fillRect(12, 12, w - 24, 30)
    c.fillStyle = '#c6c5b8'
    c.font = 'bold 21px Arial'
    c.fillText('Fahrplan · Betrieb eingestellt', 20, 34, w - 40)
    c.fillStyle = '#34342e'
    for (let i = 0; i < 13; i++) for (let j = 0; j < 9; j++) if (r() < 0.74) c.fillRect(20 + j * 32, 54 + i * 10, 11 + r() * 14, 4)
    stain(0, 0, w, h, 28, '58,44,26')
  })
  return asTexture(c)
}
const corners = (name) => {
  const [x, y, w, h] = cells[name]
  return [[x + 3, y + h - 3], [x + w - 3, y + h - 3], [x + w - 3, y + 3], [x + 3, y + 3]].map(([u, v]) => [u / 1024, 1 - v / 1024])
}
// Merge one prop per material. Painted and blinking parts stay separate.
function pool(scene, template, capacity, range, shadow = false) {
  template.updateMatrixWorld(true)
  const batches = new Map()
  template.traverse((o) => {
    if (!o.isMesh) return
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.applyMatrix4(o.matrixWorld)
    let mat = o.material
    if (!mat.map && !mat.isMeshBasicMaterial && !mat.userData.tinted) {
      geo.deleteAttribute('uv')
      const rgb = new Float32Array(geo.attributes.position.count * 3)
      for (let i = 0; i < rgb.length; i += 3) mat.color.toArray(rgb, i)
      geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
      mat = plain
    }
    if (!batches.has(mat)) batches.set(mat, [])
    batches.get(mat).push(geo)
  })
  const meshes = []
  for (const [mat, geos] of batches) {
    const m = new T.InstancedMesh(mergeGeometries(geos), mat, capacity)
    m.frustumCulled = false
    m.count = 0
    m.receiveShadow = true
    m.castShadow = shadow && !mat.isMeshBasicMaterial
    if (mat.userData.tinted) m.setColorAt(0, new T.Color(0xffffff))
    scene.add(m)
    meshes.push(m)
  }
  return { meshes, capacity, range: range * range, count: 0 }
}
const plain = matte(0xffffff, { vertexColors: true })

function candles() {
  const g = new T.Group(), wax = matte(0x5f1010, { emissive: 0x2b0502 }), cup = matte(0x75695a)
  const flame = new T.MeshBasicMaterial({ color: 0xffa64a })
  for (const [x, z, s] of [[0, 0, 1], [0.13, 0.05, 0.8], [-0.09, 0.11, 0.9], [0.05, -0.12, 0.62]]) {
    const c = group(g, x, 0, z)
    c.scale.setScalar(s)
    mesh(c, new T.CylinderGeometry(0.042, 0.037, 0.135, 9), wax, 0, 0.068, 0)
    mesh(c, new T.CylinderGeometry(0.044, 0.044, 0.012, 9), cup, 0, 0.14, 0)
    if (s !== 0.62) mesh(c, new T.ConeGeometry(0.013, 0.055, 6), flame, 0, 0.168, 0)
  }
  return g
}
function suitcase() {
  const g = new T.Group(), hide = matte(0x4e3524), strap = matte(0x2c211a), metal = matte(0x83796a), shirt = matte(0x5f5d55)
  box(g, hide, 0, 0.09, 0, 0.72, 0.17, 0.47)
  const lid = group(g, 0, 0.18, -0.23)
  lid.rotation.x = -1.95
  box(lid, hide, 0, 0.02, 0.23, 0.72, 0.09, 0.47)
  for (const x of [-0.21, 0.21]) box(g, strap, x, 0.09, 0, 0.05, 0.18, 0.48)
  for (const x of [-0.16, 0.16]) box(g, metal, x, 0.12, 0.24, 0.06, 0.05, 0.02)
  for (const [x, z, a] of [[0.1, 0.05, 0.4], [-0.16, -0.04, -0.3], [0.32, 0.46, 0.9]]) {
    const s = box(g, shirt, x, x > 0.3 ? 0.012 : 0.19, z, 0.36, 0.022, 0.24)
    s.rotation.y = a
  }
  return g
}
function pram() {
  const g = new T.Group(), cloth = matte(0x263039), lining = matte(0x13171a), chrome = matte(0x7e8180), rubber = matte(0x151617)
  const tub = mesh(g, new T.CylinderGeometry(0.27, 0.19, 0.78, 14, 1, false, 0, Math.PI), cloth, 0, 0.68, 0)
  tub.rotation.set(0, 0, Math.PI / 2)
  tub.rotation.x = Math.PI / 2
  box(g, lining, 0, 0.67, 0, 0.7, 0.04, 0.44)
  const hood = mesh(g, new T.SphereGeometry(0.29, 14, 8, 0, Math.PI, 0, Math.PI / 1.7), cloth, 0.17, 0.68, 0)
  hood.rotation.y = Math.PI / 2
  for (const z of [-0.23, 0.23]) {
    tube(g, chrome, vec(-0.3, 0.2, z), vec(0.24, 0.6, z * 0.8), 0.012, 0.012, 6)
    tube(g, chrome, vec(0.3, 0.2, z), vec(-0.24, 0.6, z * 0.8), 0.012, 0.012, 6)
    tube(g, chrome, vec(-0.3, 0.62, z * 0.9), vec(-0.66, 1.0, z * 0.9), 0.012, 0.012, 6)
    for (const x of [-0.3, 0.3]) mesh(g, new T.TorusGeometry(0.17, 0.016, 6, 18), rubber, x, 0.186, z * 1.08)
  }
  tube(g, rubber, vec(-0.66, 1, -0.22), vec(-0.66, 1, 0.22), 0.018, 0.018, 7)
  return g
}
function container() {
  const g = new T.Group(), body = matte(0x3b4642), lid = matte(0x2a3330), rubber = matte(0x17191a)
  box(g, body, 0, 0.65, 0, 1.22, 0.86, 0.94)
  box(g, body, 0, 0.94, 0, 1.28, 0.28, 1.0)
  const top = group(g, 0, 1.08, -0.5)
  top.rotation.x = -0.62
  box(top, lid, 0, 0.03, 0.51, 1.31, 0.07, 1.04)
  for (const x of [-0.5, 0.5]) for (const z of [-0.36, 0.36]) tube(g, rubber, vec(x - 0.03, 0.1, z), vec(x + 0.03, 0.1, z), 0.1, 0.1, 10)
  for (const x of [-0.71, 0.71]) box(g, rubber, x, 0.95, 0, 0.12, 0.05, 0.3)
  return g
}
function planks() {
  const g = new T.Group(), wood = [matte(0x66533d), matte(0x55442f), matte(0x75624a)], nail = matte(0x2a2b2b)
  for (const [y, a, w] of [[-0.36, 0.06, 1.28], [-0.09, -0.1, 1.2], [0.17, 0.03, 1.3], [0.39, -0.05, 1.22]]) {
    const b = box(g, wood[Math.round(w * 10) % 3], 0, y, 0.06, w, 0.15, 0.045)
    b.rotation.z = a
    for (const s of [-1, 1]) box(g, nail, s * w * 0.46, y + s * a * 0.5, 0.086, 0.025, 0.02, 0.01)
  }
  return g
}
function balcony() {
  const g = new T.Group(), slab = matte(0x85817a), bar = matte(iron), rail = matte(0x33393b)
  box(g, slab, 0, -0.07, 0.55, 1, 0.15, 1.16)
  box(g, matte(0x5f5c57), 0, -0.17, 0.2, 0.9, 0.08, 0.42)
  for (const y of [0.1, 0.98]) {
    box(g, rail, 0, y, 1.07, 0.98, 0.045, 0.045)
    for (const s of [-1, 1]) box(g, rail, s * 0.48, y, 0.54, 0.018, 0.045, 1.08)
  }
  for (let i = 0; i <= 18; i++) if (i !== 6 && i !== 13) box(g, bar, -0.48 + (i * 0.96) / 18, 0.54, 1.07, 0.007, 0.86, 0.016)
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) box(g, bar, s * 0.48, 0.54, 0.08 + i * 0.155, 0.007, 0.86, 0.016)
  return g
}
function canopy() {
  const g = new T.Group(), metal = matte(0x3e4547)
  const roof = box(g, matte(0x596062), 0, 0, 0.46, 1.62, 0.055, 0.98)
  roof.rotation.x = 0.13
  box(g, metal, 0, -0.1, 0.93, 1.64, 0.1, 0.04)
  for (const s of [-1, 1]) tube(g, metal, vec(s * 0.7, -0.48, 0.02), vec(s * 0.7, -0.03, 0.78), 0.018, 0.018, 6)
  return g
}
function mailbox() {
  const g = new T.Group(), alu = matte(0x858a89), slot = matte(0x191b1c), letter = matte(0xb4ad9b)
  box(g, alu, 0, 1.08, 0.1, 0.37, 0.31, 0.21)
  box(g, slot, 0, 1.175, 0.207, 0.29, 0.032, 0.01)
  box(g, matte(0x6d7271), 0, 0.99, 0.207, 0.33, 0.1, 0.012)
  for (const [x, a] of [[-0.06, 0.2], [0.05, -0.14], [0.09, 0.4]]) {
    const l = box(g, letter, x, 1.2, 0.25, 0.2, 0.012, 0.15)
    l.rotation.set(0.35, a, 0)
  }
  return g
}
function bollard() {
  const g = new T.Group(), pale = matte(0xa8a79a), blue = matte(0x1b4470), white = matte(0xc4c4ba)
  box(g, matte(0x2c2f30), 0, 0.05, 0, 0.36, 0.1, 0.26)
  box(g, pale, 0, 0.56, 0, 0.27, 0.95, 0.19)
  for (const s of [-1, 1]) {
    tube(g, blue, vec(0, 0.82, s * 0.09), vec(0, 0.82, s * 0.104), 0.118, 0.118, 18)
    const a = box(g, white, 0.012, 0.815, s * 0.107, 0.032, 0.14, 0.006)
    a.rotation.z = -0.78 * s
    box(g, white, 0.045 * s, 0.77, s * 0.107, 0.08, 0.026, 0.006)
  }
  box(g, matte(0x8d6c1f), 0, 0.36, 0, 0.277, 0.1, 0.197)
  return g
}
function porch() {
  const g = new T.Group(), metal = matte(0x22272a)
  box(g, metal, 0, 0, 0.035, 0.12, 0.2, 0.07)
  mesh(g, new T.CylinderGeometry(0.075, 0.06, 0.2, 8), matte(0x9b927a, { emissive: 0x1d150a }), 0, 0.02, 0.13)
  mesh(g, new T.ConeGeometry(0.12, 0.08, 8), metal, 0, 0.16, 0.13)
  return g
}
function sill() {
  const g = new T.Group()
  box(g, matte(0x797470), 0, -0.03, 0.1, 1, 0.2, 0.5)
  box(g, matte(0x999589), 0, 0.07, 0.1, 1.02, 0.035, 0.52)
  return g
}

export function quarters(scene, land, city, bulbs, data) {
  const objects = JSON.parse(new TextDecoder().decode(data))
  const { ground, network, spans } = land
  const { sample } = network
  const field = tiles(objects, network.poles)
  const masonry = worn(matte(0xffffff, { vertexColors: true }))
  const foliage = matte(0xffffff, { vertexColors: true, map: spray(), alphaTest: 0.4, side: T.DoubleSide, alphaToCoverage: true })
  const decals = matte(0xffffff, { vertexColors: true, map: sheet(), alphaTest: 0.42, side: T.DoubleSide })
  const glazing = matte(0xffffff, { vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false, side: T.DoubleSide, emissive: 0x05090b })
  const finishes = { masonry, foliage, decals, glazing }
  // Let the fog patch these materials together with the rest of the scene.
  const samples = Object.values(finishes).map((m) => {
    const o = mesh(scene, new T.BufferGeometry(), m)
    o.frustumCulled = false
    return o
  })

  const pools = {
    hatch: pool(scene, car(bodies[0]), 46, 135, true),
    estate: pool(scene, car(bodies[1]), 46, 135, true),
    van: pool(scene, car(bodies[2]), 24, 135, true),
    open: pool(scene, car(bodies[0], { open: true }), 24, 135, true),
    hazard: pool(scene, car(bodies[1], { open: true, hazard: true }), 10, 150, true),
    candles: pool(scene, candles(), 60, 62),
    suitcase: pool(scene, suitcase(), 50, 58),
    pram: pool(scene, pram(), 20, 70),
    container: pool(scene, container(), 50, 90),
    planks: pool(scene, planks(), 320, 75),
    balcony: pool(scene, balcony(), 420, 120),
    canopy: pool(scene, canopy(), 160, 90),
    mailbox: pool(scene, mailbox(), 160, 46),
    bollard: pool(scene, bollard(), 50, 95),
    porch: pool(scene, porch(), 160, 60),
    sill: pool(scene, sill(), 200, 80),
    bicycle: pool(scene, bicycle(), 50, 60),
    shrub: pool(scene, shrub(), 60, 55),
    refuse: pool(scene, refuse(), 80, 60),
    boxes: pool(scene, boxes(), 60, 55),
    news: pool(scene, news(), 160, 33),
    can: pool(scene, can(), 120, 26),
    umbrella: pool(scene, umbrella(), 24, 55),
    leaf: pool(scene, leaf(), 1400, 24),
  }
  const obj = new T.Object3D(), quat = new T.Quaternion()
  const clear = (x, z) => city.roof(x, z) == null
  function source(x, z, reach) {
    return { x, z, reach, items: [], sparks: [], meshes: [], done: false }
  }
  // Stand a prop on the ground, tilted to the local slope.
  function rest(to, type, x, z, angle, { scale = 1, size = 0.3, solid = 0, lift = 0.004, color = 0, roofed = false } = {}) {
    if (!roofed && !clear(x, z)) return false
    if (nearRail(x, z, 1.7 + size) || spans.height(x, z) !== -Infinity || sample(x, z) === 4) return false
    const c = Math.cos(angle) * size, s = Math.sin(angle) * size
    const y = ground(x, z)
    const along = ground(x + c, z - s) - ground(x - c, z + s), across = ground(x + s, z + c) - ground(x - s, z - c)
    if (Math.abs(along) > size * 0.56 || Math.abs(across) > size * 0.56) return false
    obj.position.set(x, y + lift, z)
    obj.rotation.set(0, angle, 0)
    obj.updateMatrix()
    const n = vec(-(along * c + across * s), 2 * size * size, along * s - across * c).normalize()
    obj.quaternion.premultiply(quat.setFromUnitVectors(up, n))
    obj.scale.setScalar(scale)
    obj.updateMatrix()
    to.items.push({ type, m: obj.matrix.clone(), x, z, color })
    if (solid) city.obstacle(x, z, solid * scale)
    return true
  }
  function spark(to, x, y, z, more) {
    to.sparks.push({ position: vec(x, y, z), axis: vec(), level: 4.2, tint: 0xff8a3a, scale: 0.92, flame: true, quarter: true, ...more })
  }
  function seal(to, sheets) {
    for (const [name, s] of Object.entries(sheets)) {
      const g = s.geometry()
      if (!g) continue
      const m = mesh(scene, g, finishes[name])
      m.castShadow = name === 'masonry' || name === 'foliage'
      m.visible = false
      if (name === 'glazing') m.renderOrder = 3
      to.meshes.push(m)
    }
  }
  const book = () => ({ masonry: shell(), foliage: shell(), decals: shell(), glazing: shell() })

  // A clipped hedge that nobody has cut for months.
  function shrubbery(s, a, b, h, thick, r) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l
    const n = Math.max(1, Math.round(l / 2.2))
    const at = (t) => [a[0] + dx * l * t, a[1] + dz * l * t]
    for (let i = 0; i < n; i++) {
      const p = at(i / n), q = at((i + 1) / n), y = ground(...p), v = ground(...q)
      s.masonry.beam(p, q, y - 0.25, y + h * 0.86, v - 0.25, v + h * 0.86, thick * 0.66, hedge, 0.4)
    }
    const cards = Math.ceil(l / 0.46), tiers = Math.ceil(h / 0.52), rows = [[0, 1]]
    for (let i = 0; i < tiers; i++) for (const side of [-1, 1]) rows.push([side, (i + 0.62) / tiers])
    for (let i = 0; i < cards; i++)
      for (const [side, level] of rows) {
        const [x, z] = at((i + 0.2 + r() * 0.6) / cards)
        const w = 0.42 + r() * 0.26, tone = 0.5 + r() * 0.42
        const cx = x - dz * side * thick * 0.44, cz = z + dx * side * thick * 0.44, cy = ground(x, z) + h * level * (0.93 + r() * 0.13)
        const lean = side ? 0.16 : 0.45 * (r() - 0.5), turn = (r() - 0.5) * 0.7
        const ux = dx * Math.cos(turn) - dz * Math.sin(turn), uz = dz * Math.cos(turn) + dx * Math.sin(turn)
        const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [
          cx + ux * u * w - dz * side * -lean * v * w, cy + v * w * (side ? 0.83 : 0.6), cz + uz * u * w + dx * side * -lean * v * w])
        const out = side ? [-dz * side * 0.8, 0.6, dx * side * 0.8] : [0, 1, 0]
        s.foliage.face(p, out, r() < 0.07 ? 0x5f5c45 : 0x6b7a61, tone * (0.6 + 0.4 * level), [[0, 0], [1, 0], [1, 1], [0, 1]], out)
      }
  }
  // Solids have no height, so nothing may stand on, under or in front of a deck.
  const bridged = (x, z) => spans.height(x, z) !== -Infinity || spans.apron(x, z) > 0.05
  function solidLine(a, b, radius = 0.12) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 0.75))
    for (let i = 0; i <= n; i++) city.obstacle(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, radius)
  }
  function* fence(s, line, r) {
    const style = r()
    const inset = style < 0.46 ? 0.42 : 0.16
    const hedgeHeight = 1.15 + r() * 0.75
    const tone = concrete[Math.floor(r() * 4)], wood = [0x4b3d30, 0x5c5548, 0x3c4740][Math.floor(r() * 3)]
    for (let i = 1; i < line.length; i++) {
      let [x, z] = line[i - 1], [u, v] = line[i]
      const l = Math.hypot(u - x, v - z)
      if (l < 0.8) continue
      const dx = (u - x) / l, dz = (v - z) / l
      x -= dz * inset
      z += dx * inset
      const parts = Math.max(1, Math.round(l / 2.3))
      for (let k = 0; k < parts; k++) {
        const a = [x + (dx * l * k) / parts, z + (dz * l * k) / parts]
        const b = [x + (dx * l * (k + 1)) / parts, z + (dz * l * (k + 1)) / parts]
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2
        if (!clear(mx, mz) || nearRail(mx, mz, 1.6) || reserved(mx, mz) || sample(mx, mz) > 3 || sample(mx, mz) === 2 || bridged(...a) || bridged(mx, mz) || bridged(...b)) continue
        // Narrow paths keep one open side. Opposite borders run in opposite directions.
        const across = 2.4 + inset
        if (sample(mx + dz * across, mz - dx * across) < 5 && dx * 0.91 + dz * 0.41 > 0) continue
        const y = ground(...a), w = ground(...b)
        if (Math.abs(y - w) > 1.9) continue
        const d = Math.hypot(b[0] - a[0], b[1] - a[1])
        const point = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
        const level = (t) => y + (w - y) * t
        if (style < 0.46) {
          if (r() < 0.04) continue
          shrubbery(s, a, b, hedgeHeight, 0.72, r)
        } else if (style < 0.7) {
          // Ironwork on a low plinth, with rusted and missing bars.
          s.masonry.beam(a, b, y - 0.35, y + 0.36, w - 0.35, w + 0.36, 0.2, tone)
          if (r() > 0.06) {
            for (const h of [0.5, 1.2]) s.masonry.beam(a, b, y + h, y + h + 0.035, w + h, w + h + 0.035, 0.03, iron, 1)
            const bars = Math.round(d / 0.17)
            for (let j = 0; j < bars; j++) {
              if (r() < 0.05) continue
              const p = point((j + 0.5) / bars), q = level((j + 0.5) / bars)
              s.masonry.post(p[0], p[1], q + 0.36, q + 1.31, 0.017, r() < 0.16 ? 0x55301d : iron, 0, 1)
            }
          }
          s.masonry.post(a[0], a[1], y - 0.2, y + 1.36, 0.06, iron, 0, 1)
        } else if (style < 0.85) {
          for (const h of [0.28, 0.8]) s.masonry.beam(a, b, y + h, y + h + 0.07, w + h, w + h + 0.07, 0.045, wood, 1)
          const boards = Math.round(d / 0.135)
          for (let j = 0; j < boards; j++) {
            if (r() < 0.07) continue
            const t = (j + 0.5) / boards, h = 1 + r() * 0.1, e = 0.047 / d
            s.masonry.beam(point(t - e), point(t + e), level(t) + 0.06, level(t) + h, level(t) + 0.06, level(t) + h + (r() - 0.5) * 0.06, 0.075, wood, 0.5)
          }
          s.masonry.post(a[0], a[1], y - 0.2, y + 1.1, 0.09, wood)
        } else {
          s.masonry.post(a[0], a[1], y - 0.2, y + 1.22, 0.055, zinc, 0, 0.8)
          if (r() > 0.1) for (let j = 0; j < 7; j++) {
            const h = 0.12 + j * 0.175
            s.masonry.beam(a, b, y + h, y + h + 0.009, w + h, w + h + 0.009, 0.009, 0x5b6060, 1)
          }
          if (r() < 0.45) shrubbery(s, point(0.15), point(0.85), 0.75 + r() * 0.4, 0.5, r)
        }
        solidLine(a, b)
      }
      yield
    }
  }
  function wall(s, o, r) {
    const { area, thickness } = wallThickness(o.ring)
    if (thickness > 1.5 || area > 70 || sample(o.x, o.z) === 7 || spans.height(o.x, o.z) !== -Infinity) return
    const ring = []
    o.ring.forEach(([x, z], i) => {
      const [u, v] = o.ring[(i + 1) % o.ring.length], n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z) / 1.9))
      for (let k = 0; k < n; k++) ring.push([x + ((u - x) * k) / n, z + ((v - z) * k) / n])
    })
    // Abutment walls belong to the bridge and would block its joint.
    if (ring.some((p) => bridged(...p))) return
    if (ring.length > 260 || ring.some(([x, z]) => nearRail(x, z, 1.5) || sample(x, z) === 4)) return
    const middle = ring[ring.length >> 1]
    if (!clear(o.x, o.z) || !clear(...middle)) return
    const height = 0.42 + r() * 0.66, tone = concrete[Math.floor(r() * 4)]
    // The survey grid smooths the step behind a retaining wall, so follow its upper side.
    const around = (x, z) => [ground(x, z), ground(x + 0.7, z), ground(x - 0.7, z), ground(x, z + 0.7), ground(x, z - 0.7)]
    const trough = ring.map(([x, z]) => Math.min(...around(x, z)))
    const crest = ring.map(([x, z]) => Math.max(...around(x, z)))
    s.masonry.prism(ring, (x, z, i) => trough[i] - 0.5, (x, z, i) => crest[i] + height, tone, 0xa09d93, 0.5)
    ring.forEach((p, i) => solidLine(p, ring[(i + 1) % ring.length], Math.min(0.2, thickness / 2)))
  }
  function flight(s, o, r) {
    if (!clear(o.x, o.z) || nearRail(o.x, o.z, 1.8) || spans.height(o.x, o.z) !== -Infinity) return
    const steps = treads(o.ring, ground), tone = [0x86837a, 0x77756f, 0x90867a][Math.floor(r() * 3)]
    for (const { corners: c, y } of steps) {
      const shade = 0.86 + r() * 0.2
      s.masonry.prism(c.map(([x, z]) => [x, z]), () => y - 0.55, () => y, tone, tone, 0.42)
      // A worn lighter nosing keeps the treads readable in the dark.
      s.masonry.beam(c[0], c[1], y - 0.045, y + 0.006, y - 0.045, y + 0.006, 0.07, 0xaaa79c, shade)
    }
    const first = steps[0], last = steps.at(-1)
    if (!first || last.y - first.y < 1.1 || steps.length > 80) return
    const k = r() < 0.5 ? 0 : 1
    let before = null
    for (let i = 0; i < steps.length; i += 5) {
      const c = steps[i].corners[k]
      const p = [c[0], c[1], steps[i].y]
      s.masonry.post(p[0], p[1], p[2] - 0.2, p[2] + 0.94, 0.04, iron, 0, 1)
      if (before && Math.hypot(p[0] - before[0], p[1] - before[1]) < 4)
        s.masonry.beam(before, p, before[2] + 0.92, before[2] + 0.965, p[2] + 0.92, p[2] + 0.965, 0.045, 0x596062, 1)
      before = p
    }
  }
  function shelter(to, s, o, r, stop) {
    const { area } = wallThickness(o.ring)
    if (area > 130 || area < 2.2 || nearRail(o.x, o.z, 2.4) || spans.height(o.x, o.z) !== -Infinity) return
    if (o.ring.some((p) => sample(...p) === 4) || furnished(o)) return
    const ring = o.ring, n = ring.length, base = Math.max(...ring.map((p) => ground(...p)))
    if (base - Math.min(...ring.map((p) => ground(...p))) > 1.5) return
    const covered = !clear(o.x, o.z)
    if (stop) {
      // The open side faces the carriageway.
      let best = -1, open = 0
      const normals = ring.map(([x, z], i) => {
        const [u, v] = ring[(i + 1) % n], l = Math.hypot(u - x, v - z) || 1
        const nx = (v - z) / l, nz = -(u - x) / l
        let score = 0
        for (const d of [2, 3, 4, 5]) score += (sample((x + u) / 2 + nx * d, (z + v) / 2 + nz * d) === 7) * Math.min(l, 4)
        if (score > best) { best = score; open = i }
        return { nx, nz, l }
      })
      const { nx, nz, l } = normals[open], [x, z] = ring[open], [u, v] = ring[(open + 1) % n]
      if (!covered) {
        s.masonry.prism(ring, () => base + 2.36, () => base + 2.48, 0x495357, 0x3b4346, 1, 0x596265)
        ring.forEach(([x, z], i) => {
          const g = ground(x, z)
          s.masonry.post(x + (o.x - x) * 0.04, z + (o.z - z) * 0.04, g - 0.2, base + 2.38, 0.075, 0x3d4649)
          city.obstacle(x, z, 0.08)
          const j = (i + 1) % n, q = ring[j]
          if (i === open || normals[i].l < 0.9) return
          const inner = (p) => [p[0] + (o.x - p[0]) * 0.045, p[1] + (o.z - p[1]) * 0.045]
          const a = inner(ring[i]), b = inner(q)
          if (r() > 0.22)
            s.glazing.face([[a[0], base + 0.28, a[1]], [b[0], base + 0.28, b[1]], [b[0], base + 2.2, b[1]], [a[0], base + 2.2, a[1]]], [normals[i].nx, 0, normals[i].nz], 0xa9c0bd)
          s.masonry.beam(a, b, base + 0.2, base + 0.27, base + 0.2, base + 0.27, 0.05, 0x3d4649, 1)
          s.masonry.beam(a, b, base + 1.18, base + 1.23, base + 1.18, base + 1.23, 0.04, 0x3d4649, 1)
          solidLine(a, b, 0.08)
        })
        // Bench along the rear, timetable on the side.
        const depth = Math.max(0.5, (area / l) - 0.45), w = Math.min(l * 0.66, 2.4)
        const bx = (x + u) / 2 - nx * depth, bz = (z + v) / 2 - nz * depth, tx = -nz * w / 2, tz = nx * w / 2
        s.masonry.beam([bx - tx, bz - tz], [bx + tx, bz + tz], base + 0.4, base + 0.46, base + 0.4, base + 0.46, 0.4, 0x6a5138, 0.8)
        for (const k of [-0.7, 0.7]) s.masonry.post(bx + tx * k, bz + tz * k, base - 0.1, base + 0.41, 0.07, 0x3d4649)
        if (r() < 0.4) rest(to, 'suitcase', bx + nx * 0.62 + tx * 0.4, bz + nz * 0.62 + tz * 0.4, r() * TAU, { roofed: true, scale: 0.95 })
        if (r() < 0.2) rest(to, 'pram', bx + nx * 0.75 - tx * 0.6, bz + nz * 0.75 - tz * 0.6, r() * TAU, { roofed: true })
        rest(to, 'news', bx + nx * 0.5 - tx * 0.3, bz + nz * 0.5 - tz * 0.3, r() * TAU, { roofed: true })
      }
      // Stop pole at the kerb, with the timetable below the flag.
      const px = u + nx * 0.7, pz = v + nz * 0.7
      if (sample(px, pz) !== 7 && clear(px, pz)) {
        const y = ground(px, pz), c = [px, pz]
        s.masonry.post(px, pz, y - 0.1, y + 2.75, 0.07, 0x50585a, 0, 1)
        city.obstacle(px, pz, 0.06)
        const t = [nx, nz]
        const board = (name, w, low, high) => {
          const p = [[0.04, low], [0.04 + w, low], [0.04 + w, high], [0.04, high]].map(([d, h]) => [c[0] + t[0] * d * -1, y + h, c[1] + t[1] * d * -1])
          const [a, b, e, f] = corners(name)
          s.decals.face(p, [-nz, 0, nx], 0xffffff, 1, [b, a, f, e])
          // The back needs its own readable print.
          s.decals.face(p.map(([x, y, z]) => [x + nz * 0.03, y, z - nx * 0.03]), [nz, 0, -nx], 0xffffff, 1, [a, b, e, f])
        }
        board('bus', 0.46, 2.05, 2.74)
        board('times', 0.6, 1.12, 1.48)
      }
      return
    }
    if (covered || reserved(o.x, o.z) || sample(o.x, o.z) === 7) return
    const wood = r() < 0.55, tone = wood ? timber : 0x4b5254, top = base + 2.25 + r() * 0.25
    s.masonry.prism(ring, () => top, () => top + 0.16, wood ? 0x5c4733 : 0x5a6163, 0x3a3d3c, 1, wood ? 0x473728 : 0x474d4e)
    ring.forEach(([x, z], i) => {
      const [u, v] = ring[(i + 1) % n], l = Math.hypot(u - x, v - z)
      if (l < 0.6) return
      const parts = Math.max(1, Math.round(l / 3.4))
      for (let k = 0; k < parts; k++) {
        const p = [x + ((u - x) * k) / parts, z + ((v - z) * k) / parts]
        p[0] += (o.x - p[0]) * 0.05
        p[1] += (o.z - p[1]) * 0.05
        s.masonry.post(p[0], p[1], ground(...p) - 0.2, top + 0.02, 0.12, tone)
        city.obstacle(p[0], p[1], 0.09)
      }
    })
    if (area > 11 && area < 60 && r() < 0.62) {
      const [i, l] = ring.map((p, i) => [i, Math.hypot(p[0] - ring[(i + 1) % n][0], p[1] - ring[(i + 1) % n][1])]).sort((a, b) => b[1] - a[1])[0]
      const [a, b] = [ring[i], ring[(i + 1) % n]]
      if (l > 4.2 && area / l > 2.25) wreck(to, o.x, o.z, -Math.atan2(b[1] - a[1], b[0] - a[0]), r, true)
    } else if (r() < 0.5) rest(to, r() < 0.5 ? 'boxes' : 'refuse', o.x, o.z, r() * TAU, { roofed: true, solid: 0.26, size: 0.35 })
  }
  function fountain(to, s, o, r) {
    const { area } = wallThickness(o.ring)
    if (Math.hypot(o.x - 96, o.z - 33.5) < 5 || reserved(o.x, o.z) || !clear(o.x, o.z) || area > 90 || nearRail(o.x, o.z, 2.5)) return
    const base = Math.max(...o.ring.map((p) => ground(...p))), rim = base + (area > 25 ? 0.46 : 0.66)
    const inner = o.ring.map(([x, z]) => {
      const d = Math.hypot(x - o.x, z - o.z), k = Math.max(0.35, 1 - 0.2 / Math.max(d, 0.3))
      return [o.x + (x - o.x) * k, o.z + (z - o.z) * k]
    })
    o.ring.forEach((p, i) => {
      const j = (i + 1) % o.ring.length, q = o.ring[j], a = inner[i], b = inner[j]
      const out = [q[1] - p[1], 0, p[0] - q[0]]
      s.masonry.face([[p[0], base - 0.6, p[1]], [q[0], base - 0.6, q[1]], [q[0], rim, q[1]], [p[0], rim, p[1]]], out, 0x8d877b, [0.4, 0.4, 1, 1])
      s.masonry.face([[p[0], rim, p[1]], [q[0], rim, q[1]], [b[0], rim, b[1]], [a[0], rim, a[1]]], [0, 1, 0], 0xa39d90)
      s.masonry.face([[a[0], rim - 0.4, a[1]], [b[0], rim - 0.4, b[1]], [b[0], rim, b[1]], [a[0], rim, a[1]]], [-out[0], 0, -out[2]], 0x5c6152, [0.4, 0.4, 0.9, 0.9])
      solidLine(p, q, 0.14)
    })
    // Stagnant water below the rim. The pump has been silent for a while.
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(inner.map(([x, z]) => new T.Vector2(x, z)), []))
      s.masonry.face([a, b, c].map((i) => [inner[i][0], rim - 0.17, inner[i][1]]), [0, 1, 0], 0x1a2420)
    city.obstacle(o.x, o.z, 0.4)
    if (area < 40) {
      s.masonry.post(o.x, o.z, base - 0.2, rim + 1.02, 0.34, 0x8d877b, 0.4)
      s.masonry.post(o.x, o.z, rim + 1.0, rim + 1.13, 0.46, 0xa39d90, 0.4, 1)
      s.masonry.beam([o.x, o.z], [o.x + 0.5, o.z + 0.2], rim + 0.6, rim + 0.64, rim + 0.56, rim + 0.6, 0.04, 0x4b5b50, 1)
    }
    const [x, z] = o.ring[Math.floor(r() * o.ring.length)], k = 1.0 + 0.45 / Math.max(0.6, Math.hypot(x - o.x, z - o.z))
    vigil(to, o.x + (x - o.x) * k, o.z + (z - o.z) * k, r)
  }
  function vigil(to, x, z, r) {
    if (rest(to, 'candles', x, z, r() * TAU, { scale: 1.1 })) spark(to, x, ground(x, z) + 0.24, z)
  }
  function crucifix(to, s, o, r) {
    const [x, z] = [o.x, o.z]
    if (!clear(x, z)) return
    const y = ground(x, z), near = [[2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].find(([u, v]) => sample(x + u, z + v) >= 5) || [0, 1]
    const a = Math.atan2(near[0], near[1]), cx = Math.cos(a), cz = -Math.sin(a)
    s.masonry.post(x, z, y - 0.3, y + 0.34, 0.62, 0x7f7a70, a)
    s.masonry.post(x, z, y + 0.3, y + 3.1, 0.15, timber, a, 0.7)
    s.masonry.beam([x - cx * 0.68, z - cz * 0.68], [x + cx * 0.68, z + cz * 0.68], y + 2.26, y + 2.41, y + 2.26, y + 2.41, 0.13, timber, 1)
    for (const k of [-1, 1])
      s.masonry.beam([x, z], [x + cx * k * 0.86, z + cz * k * 0.86], y + 3.14, y + 3.19, y + 2.6, y + 2.65, 0.5, 0x3a3430, 1)
    city.obstacle(x, z, 0.28)
    vigil(to, x + Math.sin(a) * 0.62, z + Math.cos(a) * 0.62, r)
  }
  const cars = []
  function wreck(to, x, z, angle, r, roofed = false) {
    if (cars.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < 32)) return false
    const p = r()
    const type = p < 0.36 ? 'hatch' : p < 0.66 ? 'estate' : p < 0.78 || roofed ? 'van' : p < 0.965 ? 'open' : 'hazard'
    const dx = Math.cos(angle), dz = -Math.sin(angle)
    if (!roofed && [-2.5, -1.2, 0, 1.2, 2.5].some((d) => [-1, 1].some((w) => !clear(x + dx * d - dz * w, z + dz * d + dx * w)))) return false
    if (!rest(to, type, x, z, angle, { size: 1.5, color: carColors[Math.floor(r() * carColors.length)], roofed })) return false
    cars.push({ x, z })
    for (const d of [-1.75, -0.9, 0, 0.9, 1.75]) city.obstacle(x + dx * d, z + dz * d, 0.72)
    if (type === 'open' || type === 'hazard') {
      const u = x - dz * 2.2 - dx * 0.4, v = z + dx * 2.2 - dz * 0.4
      rest(to, r() < 0.5 ? 'suitcase' : 'news', u, v, r() * TAU)
      if (type === 'hazard')
        for (const d of [-2.2, 2.2]) spark(to, x + dx * d, ground(x, z) + 0.66, z + dz * d, { level: 15, tint: 0xff7a12, scale: 1.7, flame: false, blink: true })
    }
    return true
  }
  function* buildTile(tile) {
    const s = book(), to = tile.source
    for (const o of tile.objects) {
      const r = chance(o.x, o.z)
      if (o.kind === 'gardens') yield* fence(s, o.ring, r)
      else if (o.kind === 'stairs') { if (!reserved(o.x, o.z)) flight(s, o, r) }
      else if (o.kind === 'walls') { if (!reserved(o.x, o.z)) wall(s, o, r) }
      else if (o.kind === 'shelters') shelter(to, s, o, r, false)
      else if (o.kind === 'stops') shelter(to, s, o, r, true)
      else if (o.kind === 'fountains') fountain(to, s, o, r)
      else if (o.kind === 'crosses') crucifix(to, s, o, r)
      else if (o.kind === 'hedges') {
        if (reserved(o.x, o.z) || !clear(o.x, o.z)) continue
        const h = 1.2 + r() * 0.8, { thickness } = wallThickness(o.ring)
        // Walk along the long edges of the planted strip.
        for (let i = 0; i < o.ring.length; i++) {
          const a = o.ring[i], b = o.ring[(i + 1) % o.ring.length]
          if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.9 || nearRail(...a, 1.8) || bridged(...a) || bridged(...b)) continue
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(0.4, thickness / 2)
          const x = (-(b[1] - a[1]) / l) * t, z = ((b[0] - a[0]) / l) * t
          shrubbery(s, [a[0] + x, a[1] + z], [b[0] + x, b[1] + z], h, 0.7, r)
          solidLine([a[0] + x, a[1] + z], [b[0] + x, b[1] + z])
          yield
        }
      } else if (o.kind === 'islands') {
        const [a, b] = o.ring, l = Math.hypot(b[0] - a[0], b[1] - a[1])
        if (reserved(o.x, o.z)) continue
        for (const t of [0.7 / l, 1 - 0.7 / l]) {
          const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t
          if (r() > 0.14) rest(to, 'bollard', x, z, -Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2 + (r() - 0.5) * 0.3, { solid: 0.14, size: 0.2 })
        }
      }
      yield
    }
    for (const pole of tile.poles) {
      const r = rng(pole.id * 6151 + 71)
      const busy = Math.sin(pole.x * 0.013 + 1.7) * Math.sin(pole.z * 0.011) > 0.1 ? 0.34 : 0.17
      if (r() < busy) {
        const p = parking(pole, { sample, spans, ground })
        if (p) {
          // Most cars still stand at the kerb, some were left where they stopped.
          const lost = r() < 0.23, skew = lost ? 0.35 + r() * 0.75 : (r() - 0.5) * 0.09, push = lost ? 0.75 + r() * 0.7 : 0
          wreck(to, p.x + Math.sin(p.angle) * push, p.z + Math.cos(p.angle) * push, p.angle + (r() < 0.5 ? 0 : Math.PI) + skew, r)
        }
      }
      yield
    }
    const r = rng(tile.id * 48271 + 5)
    for (let i = 0, left = 3; i < 14 && left; i++) {
      const x = tile.x + (r() - 0.5) * tileSize, z = tile.z + (r() - 0.5) * tileSize, a = r() * TAU
      if (sample(x, z) !== 1 || reserved(x, z)) continue
      const front = nearestFront(x, z)
      const angle = front ? front.angle + (r() < 0.5 ? Math.PI / 2 : 0) : a
      const dx = Math.cos(angle), dz = -Math.sin(angle)
      if ([-3, -1.5, 0, 1.5, 3].every((d) => [-1.6, 0, 1.6].every((w) => sample(x + dx * d - dz * w, z + dz * d + dx * w) === 1)) && wreck(to, x, z, angle, r)) left--
      yield
    }
    for (let i = 0; i < 9; i++) {
      const x = tile.x + (r() - 0.5) * tileSize, z = tile.z + (r() - 0.5) * tileSize, on = sample(x, z)
      if (on !== 6 && on !== 1 && on !== 5) continue
      const pick = r()
      if (reserved(x, z)) continue
      if (pick < 0.08) rest(to, 'pram', x, z, r() * TAU, { size: 0.4, solid: 0.3 })
      else if (pick < 0.24) rest(to, 'suitcase', x, z, r() * TAU)
      else if (pick < 0.32) rest(to, 'umbrella', x, z, r() * TAU)
      else if (pick < 0.7) rest(to, 'news', x, z, r() * TAU)
      else rest(to, 'can', x, z, r() * TAU)
    }
    seal(to, s)
  }
  function nearestFront(x, z) {
    let best = 900, found = null
    for (const cell of city.nearby)
      if (Math.abs(cell.x - x) < 190 && Math.abs(cell.z - z) < 190)
        for (const f of cell.fronts || []) {
          const d = (f.cx - x) ** 2 + (f.cz - z) ** 2
          if (d < best) { best = d; found = f }
        }
    return found
  }

  // Doors, windows and walls of one 200 m city cell.
  function* buildFronts(cell, to) {
    const s = book()
    for (const f of cell.fronts || []) {
      const { cx, cz, angle, level, span, H, levels, columns, width, door, seed, swatch, supports, kind } = f
      if (Math.hypot(cx, cz) <= 265 || kind || H < 2.25 || H > 4.95 || span < 2.1 || reserved(cx, cz)) continue
      const r = rng(seed * 977 + Math.round(cx * 13) + Math.round(cz * 7) * 31)
      const along = [Math.cos(angle), -Math.sin(angle)], out = [Math.sin(angle), Math.cos(angle)]
      const spot = (u, d) => [cx + along[0] * u + out[0] * d, cz + along[1] * u + out[1] * d]
      const mount = (type, u, y, d = 0, w = 1, h = 1, depth = 1, scaleAngle = angle) => {
        const [x, z] = spot(u, d)
        obj.position.set(x, level + y, z)
        obj.rotation.set(0, scaleAngle, 0)
        obj.scale.set(w, h, depth)
        obj.updateMatrix()
        to.items.push({ type, m: obj.matrix.clone(), x, z, color: 0 })
      }
      const picture = (name, u, y, w, h, d = 0.035, tilt = 0, shade = 1) => {
        const c = Math.cos(tilt), t = Math.sin(tilt)
        const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
          const [x, z] = spot(u + (a * w * c - b * h * t) / 2, d)
          return [x, level + y + (b * h * c + a * w * t) / 2, z]
        })
        s.decals.face(p, [out[0], 0, out[1]], 0xffffff, shade, corners(name), [out[0], 0, out[1]])
      }
      const free = (u, d) => { const [x, z] = spot(u, d); return clear(x, z) && !nearRail(x, z, 2) }
      const grade = (u, d = 0.3) => ground(...spot(u, d)) - level
      const place = (type, u, d, options) => { const [x, z] = spot(u, d); return rest(to, type, x, z, angle + (options?.turn ?? (r() - 0.5) * 0.5), options) }
      const entry = (door + 0.5 - columns / 2) * span
      if (door >= 0 && free(entry, 0.7)) {
        const g = grade(entry)
        if (Math.abs(g) < 0.4) {
          if (seed % 4 !== 1) mount('sill', entry, g, 0.14, Math.min(1.5, span * 0.5))
          if (r() < 0.5 && supports(entry, H - 0.42, H + 0.2, 1.66)) mount('canopy', entry, H + 0.12)
          const side = r() < 0.5 ? -1 : 1
          if (r() < 0.6 && supports(entry + side * span * 0.47, 0.8, 1.35, 0.42)) mount('mailbox', entry + side * span * 0.47, g)
          if (supports(entry - side * span * 0.43, 1.7, 2.3, 0.2)) mount('porch', entry - side * span * 0.43, 2.05)
          const mark = r()
          if (mark < 0.13) picture('cross', entry, 1.32, 0.95, 1.75, 0.06, 0, 0.9)
          else if (mark < 0.24) picture('warning', entry + 0.14, 1.52, 0.36, 0.54, 0.06, (r() - 0.5) * 0.16)
          else if (mark < 0.31) picture('hands', entry - 0.2, 1.22, 0.62, 0.62, 0.06, 0.2, 0.9)
          if (r() < 0.1) vigil(to, ...spot(entry + side * 0.55, 0.62), r)
          if (r() < 0.2 && free(entry - side * span * 0.6, 0.45)) place('shrub', entry - side * span * 0.6, 0.45, { scale: 0.6 + r() * 0.4, solid: 0.29 })
          const thing = r()
          if (thing < 0.14) place('refuse', entry + side * span * 0.75, 0.55, { solid: 0.26, size: 0.35 })
          else if (thing < 0.23) place('boxes', entry + side * span * 0.75, 0.52, { solid: 0.25, size: 0.35 })
          else if (thing < 0.34) place('suitcase', entry + side * 0.5, 1.15, { turn: r() * TAU })
          else if (thing < 0.38) place('pram', entry + side * 0.9, 1.2, { turn: r() * TAU, solid: 0.3, size: 0.4 })
        }
      }
      if (width > 8 && door >= 0) {
        const u = (entry > 0 ? -1 : 1) * (width / 2 - 1.5)
        const what = r()
        if (what < 0.15 && free(u, 0.8)) place('container', u, 0.72, { solid: 0.56, size: 0.6, turn: (r() - 0.5) * 0.2 })
        else if (what < 0.29 && free(u, 0.5)) place('bicycle', u, 0.42, { solid: 0.3, size: 0.5, turn: 0 })
      }
      if (r() < 0.3 && free(0, 0.6)) {
        const u = (r() - 0.5) * width * 0.8
        for (let i = 0, n = 5 + r() * 16; i < n; i++) place('leaf', u + (r() - 0.5) * 3.4, 0.14 + r() ** 2 * 2.4, { turn: r() * TAU, scale: 0.7 + r() * 0.8, size: 0.12, lift: 0.012 })
      }
      const papers = r()
      if (papers < 0.18) {
        const u = (r() - 0.5) * (width - 1.4), n = 1 + Math.floor(r() * 3)
        for (let i = 0; i < n; i++)
          if (supports(u + i * 0.5, 1.15, 2.05, 0.46) && Math.abs(grade(u)) < 0.5) picture(r() < 0.7 ? 'missing' : 'warning', u + i * 0.5, 1.56 + (r() - 0.5) * 0.2, 0.42, 0.63, 0.034, (r() - 0.5) * 0.13)
      }
      yield
      const boarded = r() < 0.24
      const terrace = levels > 2 && span > 2.3 && seed % 5 === 3 ? Math.floor(r() * columns) : -1
      const cry = levels > 1 && r() < 0.085 ? [Math.floor(r() * columns), 1 + Math.floor(r() * Math.min(2, levels - 1))] : null
      for (let col = 0; col < columns; col++) {
        const u = (col + 0.5 - columns / 2) * span
        if (boarded && col !== door && r() < 0.72) {
          const w = windowLayout(span, H, swatch, 0)
          if (supports(u, w.bottom, w.top, w.width * 1.5)) mount('planks', u, w.y, 0.05, w.width * 1.16, w.height * 1.02, 1)
        }
        if (col === terrace || (terrace >= 0 && columns > 5 && col === columns - 1 - terrace))
          for (let row = 1; row < Math.min(levels, 6); row++) {
            const y = row * H + 0.2, [x, z] = spot(u, 1.1)
            if (!supports(u, y - 0.2, y + 0.2, span * 0.9) || !clear(x, z) || sample(x, z) === 7) continue
            mount('balcony', u, y, 0, Math.min(span * 0.92, 3.1))
            if (r() < 0.12) picture('gone', u, y + 0.45, 1.5, 0.75, 1.12)
          }
        if (cry && col === cry[0] && col !== terrace) {
          const w = windowLayout(span, H, swatch, cry[1])
          if (supports(u, w.y - w.height * 0.5 - 0.9, w.y, 1.5)) picture(r() < 0.6 ? 'help' : 'gone', u, w.y - w.height * 0.5 - 0.36, 1.7, 0.85, 0.2, (r() - 0.5) * 0.05)
        }
      }
      if (r() < 0.2) {
        // Climbers start at the pavement and cover one end of the wall.
        const edge = r() < 0.5 ? -1 : 1, count = 2 + Math.floor(r() * 4)
        for (let i = 0; i < count; i++) {
          const w = 1.7 + r() * 1.1, h = Math.min(levels * H, 2.6 + r() * (6 - i * 0.7)), u = edge * (width / 2 - w * 0.5 - i * 1.15)
          if (Math.abs(u) + w / 2 > width / 2) break
          const low = Math.min(grade(u), 0.5) - 0.1
          if (Math.abs(u - entry) < 1.3 && door >= 0) continue
          if (supports(u, Math.max(0.05, low + 0.1), low + h, w)) picture('ivy', u, low + h / 2, w, h, 0.045 + i * 0.014, 0, 0.72 + r() * 0.3)
        }
      }
      yield
    }
    seal(to, s)
    if (!cell.roofed) yield* buildRoofs(cell, to)
  }
  // Chimneys, dormers and aerials for every roof outside the starting area.
  function* buildRoofs(cell, to) {
    const s = shell(), p = cell.points
    let i = 0, busy = 0
    while (i < p.length) {
      const count = p[i++], floor = p[i++] / 50, kind = p[i++], seed = p[i++], start = i
      i += count * 9
      if (kind || cell.structure?.omitted.has(seed) || reserved(cell.x + p[start] / 50, cell.z + p[start + 2] / 50)) continue
      const r = rng(seed * 733 + 91)
      let stacks = r() < 0.72 ? 1 + (r() < 0.3) : 0, aerial = r() < 0.32
      for (let k = 0; k < count; k++) {
        const v = [0, 1, 2].map((j) => [cell.x + p[start + k * 9 + j * 3] / 50, p[start + k * 9 + j * 3 + 1] / 50, cell.z + p[start + k * 9 + j * 3 + 2] / 50])
        const [a, b, c] = v
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
        const size = Math.hypot(nx, ny, nz)
        if (size < 1e-6) continue
        nx /= size
        ny /= size
        nz /= size
        if (ny < 0.4 || size < 24 || Math.min(a[1], b[1], c[1]) < floor + 2.4) continue
        const flat = ny > 0.97, angle = Math.atan2(nx, nz)
        const on = (wa, wb) => [0, 1, 2].map((q) => a[q] * wa + b[q] * wb + c[q] * (1 - wa - wb))
        if (stacks && r() < 0.7) {
          const [x, y, z] = on(0.3 + r() * 0.1, 0.3 + r() * 0.1), h = flat ? 1 : 1.2 + r(), w = 0.5 + r() * 0.35
          const brick = r() < 0.5 ? 0x7d4c3c : 0x8f8676
          s.post(x, z, y - 0.7, y + h, w, brick, angle, 0.8)
          s.post(x, z, y + h, y + h + 0.1, w + 0.16, 0x5a5a58, angle, 1)
          s.post(x, z, y + h + 0.1, y + h + 0.36, 0.2, 0x6d4334, angle, 1)
          stacks--
        } else if (aerial) {
          const [x, y, z] = on(0.34, 0.4)
          s.post(x, z, y - 0.2, y + 2.3, 0.035, 0x575e60, 0, 1)
          for (let j = 0; j < 5; j++) s.beam([x - 0.42 + j * 0.05, z - 0.5 + j * 0.25], [x + 0.42 - j * 0.05, z - 0.5 + j * 0.25], y + 2.2, y + 2.22, y + 2.2, y + 2.22, 0.018, 0x575e60, 1)
          s.beam([x, z - 0.55], [x, z + 0.55], y + 2.18, y + 2.205, y + 2.18, y + 2.205, 0.025, 0x575e60, 1)
          aerial = false
        }
        if (flat || ny > 0.93 || seed % 10 < 3) continue
        // Dormers stand in a row above the longest level eaves of a pitched face.
        const slope = Math.sqrt(1 - ny * ny) / ny, length = Math.sqrt(1 - ny * ny)
        for (const [e, f, o] of [[a, b, c], [b, c, a], [c, a, b]]) {
          const l = Math.hypot(e[0] - f[0], e[2] - f[2])
          if (Math.abs(e[1] - f[1]) > 0.15 || l < 6.5 || o[1] - e[1] < 2.9) continue
          const n = Math.min(6, Math.floor(l / 4.4))
          for (let j = 0; j < n; j++) {
            const t = (j + 0.5) / n, back = 1.75 / slope
            const x = e[0] + (f[0] - e[0]) * t - (nx / length) * back, z = e[2] + (f[2] - e[2]) * t - (nz / length) * back, y = e[1] + 1.75
            if (!within(x, z, a, b, c, 0.8)) continue
            const dx = nx / length, dz = nz / length, depth = 0.95, front = [x + dx * depth * 0.55, z + dz * depth * 0.55]
            const rear = [x - dx * Math.min(1.5, 1.3 / slope), z - dz * Math.min(1.5, 1.3 / slope)]
            s.beam(rear, front, y - 0.5, y + 0.88, y - 1.1, y + 0.82, 1.18, 0x8b8172, 0.8)
            s.beam(rear, [front[0] + dx * 0.16, front[1] + dz * 0.16], y + 0.88, y + 0.99, y + 0.78, y + 0.89, 1.44, 0x474d50, 1)
            const px = front[0] + dx * 0.02, pz = front[1] + dz * 0.02
            s.beam([px - dz * 0.4, pz + dx * 0.4], [px + dz * 0.4, pz - dx * 0.4], y - 0.3, y + 0.62, y - 0.3, y + 0.62, 0.05, 0x19242c, 1)
            s.beam([px - dz * 0.025, pz + dx * 0.025], [px + dz * 0.025, pz - dx * 0.025], y - 0.3, y + 0.62, y - 0.3, y + 0.62, 0.09, 0xa79e8c, 1)
            s.beam([px - dz * 0.46, pz + dx * 0.46], [px + dz * 0.46, pz - dx * 0.46], y - 0.37, y - 0.29, y - 0.37, y - 0.29, 0.12, 0xa79e8c, 1)
          }
        }
      }
      if (++busy % 3 === 0) yield
    }
    const g = s.geometry()
    if (g) {
      const m = mesh(scene, g, masonry)
      m.userData.far = true
      m.visible = false
      to.meshes.push(m)
    }
  }
  function within(x, z, a, b, c, margin) {
    for (const [p, q, o] of [[a, b, c], [b, c, a], [c, a, b]]) {
      const l = Math.hypot(q[0] - p[0], q[2] - p[2])
      const side = (u, v) => ((q[0] - p[0]) * (v - p[2]) - (q[2] - p[2]) * (u - p[0])) / l
      if (side(x, z) * Math.sign(side(o[0], o[2])) < margin) return false
    }
    return true
  }

  const tasks = [], active = new Set(), known = new Map()
  const last = vec(1e6, 0, 1e6), seen = vec(1e6, 0, 1e6)
  function discover(p) {
    const i = Math.floor(p.x / tileSize), j = Math.floor(p.z / tileSize)
    for (let u = -2; u <= 2; u++)
      for (let v = -2; v <= 2; v++) {
        const tile = field.get((i + u) * 4096 + j + v)
        if (!tile || tile.source) continue
        tile.source = source(tile.x, tile.z, 57)
        active.add(tile.source)
        tasks.push({ near: tile.source, run: buildTile(tile) })
      }
    for (const cell of city.nearby) {
      if (known.has(cell) || !cell.fronts || Math.hypot(cell.x + 0 - p.x, cell.z - p.z) > 235) continue
      const to = source(cell.x, cell.z, 142)
      known.set(cell, to)
      active.add(to)
      tasks.push({ near: to, run: buildFronts(cell, to) })
    }
  }
  const distance = (s, p) => Math.max(0, Math.hypot(s.x - p.x, s.z - p.z) - s.reach)
  function work(p, budget) {
    const end = performance.now() + budget
    let changed = false
    while (tasks.length) {
      let best = 0
      for (let i = 1; i < tasks.length; i++) if (distance(tasks[i].near, p) < distance(tasks[best].near, p)) best = i
      const task = tasks[best]
      for (;;) {
        if (task.run.next().done) {
          task.near.done = changed = true
          tasks.splice(best, 1)
          break
        }
        if (performance.now() > end) return changed
      }
      if (performance.now() > end) return changed
    }
    return changed
  }
  const tint = new T.Color()
  function fill(p) {
    for (const k in pools) pools[k].count = 0
    for (let i = bulbs.length - 1; i >= 0; i--) if (bulbs[i].quarter) bulbs.splice(i, 1)
    for (const s of active) {
      const d = distance(s, p)
      for (const m of s.meshes) {
        m.visible = d < (m.userData.far ? 260 : 118)
        if (!m.userData.far && m.material !== decals && m.material !== glazing) m.castShadow = d < 55
      }
      if (d > 150) continue
      for (const b of s.sparks) if (b.position.distanceToSquared(p) < 75 ** 2) bulbs.push(b)
      for (const { type, m, x, z, color } of s.items) {
        const q = pools[type]
        if ((x - p.x) ** 2 + (z - p.z) ** 2 > q.range || q.count >= q.capacity) continue
        for (const k of q.meshes) {
          k.setMatrixAt(q.count, m)
          if (k.instanceColor) k.setColorAt(q.count, tint.setHex(color || 0xffffff))
        }
        q.count++
      }
    }
    for (const k in pools)
      for (const m of pools[k].meshes) {
        m.count = pools[k].count
        m.visible = m.count > 0
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
  }
  // The frame behind the launcher draws every material once without instances,
  // so no shader has to compile in the middle of a walk.
  let warm = false
  const update = (p, time) => {
    if (!warm) {
      warm = true
      return
    }
    if (samples.length) for (const o of samples.splice(0)) scene.remove(o)
    const leap = last.distanceToSquared(p) > 45 * 45
    if (leap || seen.distanceToSquared(p) > 400) {
      seen.copy(p)
      discover(p)
    }
    const near = tasks.length && tasks.some((t) => distance(t.near, p) < 40)
    const changed = tasks.length ? work(p, leap ? 160 : near ? 6 : 2.2) : false
    if (leap || changed || last.distanceToSquared(p) > 16) {
      last.copy(p)
      fill(p)
    }
    flasher.color.setHex(Math.sin(time * 7.4) > 0 ? 0xff8412 : 0x2c1605)
  }
  update.state = { tasks, active, pools, cars }
  return update
}
