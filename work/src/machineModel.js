import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { asTexture, canvas, matte, rng } from './utils.js'
import { code, columns, goods, shelves } from './vending.js'
import { packet } from './packets.js'

// A „Selectod“ in metres, seen from the front: x to the right, y up, z towards the customer.
const pane = { left: -0.47, right: 0.28, low: 0.66, high: 1.6 }
const tray = { left: -0.42, right: 0.23, low: 0.37, high: 0.55 }
const sheet = { w: 1.06, low: 0.08, high: 1.88, z: 0.366 }
const cell = { w: (pane.right - pane.left) / columns, h: (pane.high - pane.low) / shelves }
const floor = (row) => pane.low + 0.045 + (shelves - 1 - row) * cell.h
const pitch = 0.1
export const slot = (i) => ({ x: pane.left + ((i % columns) + 0.5) * cell.w, y: floor(Math.floor(i / columns)), z: 0.16 })
export const drop = { y: tray.low + 0.012, z: 0.25 }
export const edge = 0.6
// Which compartment lies behind a point of the glass
export function cellAt(x, y) {
  const i = Math.floor((x - pane.left) / cell.w), row = Math.floor((pane.high - y) / cell.h)
  return i < 0 || i >= columns || row < 0 || row >= shelves ? -1 : row * columns + i
}

// Painted front. From afar the glass is part of the picture, close up it is a hole.
function machineFront() {
  const c = canvas(1060, 1800), r = rng(90)
  const X = (x) => (x + sheet.w / 2) * 1000, Y = (y) => (sheet.high - y) * 1000
  const box = (color, x, y, w, h) => {
    c.fillStyle = color
    c.fillRect(X(x), Y(y + h), w * 1000, h * 1000)
  }
  const write = (text, x, y, size, color, weight = '', font = 'Arial') => {
    c.fillStyle = color
    c.font = `${weight} ${size}px ${font}`
    c.fillText(text, X(x), Y(y))
  }
  c.textAlign = 'center'
  c.fillStyle = '#641b18'
  c.fillRect(0, 0, 1060, 1800)
  write('SELECTOD', 0, 1.712, 158, '#e9dfc8', 'bold')
  write('Snacks · Kaffee · Hoffnung', 0, 1.648, 42, '#d8c3a6')
  box('#1a1110', pane.left - 0.018, pane.low - 0.018, pane.right - pane.left + 0.036, pane.high - pane.low + 0.036)
  for (let row = 0; row < shelves; row++) {
    const unlit = row === 2, y = floor(row)
    box(unlit ? '#27322f' : '#a9bdb3', pane.left, y - 0.045, pane.right - pane.left, cell.h)
    for (let i = 0; i < columns; i++) {
      const x = slot(i).x
      c.strokeStyle = '#4c5a5c'
      c.lineWidth = 4
      c.beginPath()
      c.arc(X(x), Y(y + 0.055), 48, 0, 7)
      c.stroke()
      box('#3c484a', x + cell.w / 2 - 0.002, y, 0.004, 0.1)
      // Most compartments were emptied in the first days.
      if (r() < 0.62) continue
      const hue = [18, 46, 205, 350, 95][(i + row) % 5], h = 0.11 + r() * 0.04
      box(`hsl(${hue} ${unlit ? 16 : 48}% ${unlit ? 18 : 36}%)`, x - 0.042, y, 0.084, h)
      box('#f1ead9aa', x - 0.03, y + h * 0.4, 0.06, h * 0.24)
    }
    box('#4b5557', pane.left, y - 0.04, pane.right - pane.left, 0.04)
    for (let i = 0; i < columns; i++) box('#f3e7bf', slot(i).x + 0.02, y - 0.034, 0.045, 0.028)
  }
  // Display, keys and the slot for the money
  box('#2a1211', 0.315, pane.low, 0.18, pane.high - pane.low)
  box('#7fe6c9', 0.335, 1.46, 0.14, 0.09)
  write('MÜNZEN', 0.405, 1.51, 28, '#143b33', 'bold', 'monospace')
  write('BITTE', 0.405, 1.475, 28, '#143b33', 'bold', 'monospace')
  for (let i = 0; i < 12; i++) {
    const x = 0.36 + (i % 3) * 0.045, y = 1.37 - Math.floor(i / 3) * 0.052
    box('#c9c3b4', x - 0.018, y - 0.02, 0.036, 0.04)
    write('ABCD12345←✓×'[i], x, y - 0.011, 27, '#2a1c18', 'bold')
  }
  box('#c9c3b4', 0.365, 1.04, 0.08, 0.1)
  box('#0c0706', 0.4, 1.05, 0.01, 0.08)
  box('#f3e7bf', 0.335, 0.8, 0.14, 0.16)
  ;['Kein Kredit.', 'Keine Karte.', 'Kein Personal.'].forEach((s, i) => write(s, 0.405, 0.915 - i * 0.042, 20, '#4a1512', 'bold'))
  box('#8c8478', tray.left - 0.02, tray.low - 0.02, tray.right - tray.left + 0.04, tray.high - tray.low + 0.04)
  box('#140c0b', tray.left, tray.low, tray.right - tray.left, tray.high - tray.low)
  write('Geld zurück? Nein.', -0.095, 0.295, 34, '#e9dfc8')
  for (let i = 0; i < 5; i++) box('#2e0e0c', -0.42, 0.13 + i * 0.024, 0.84, 0.01)
  // Grime and scratches
  for (let i = 0; i < 5200; i++) {
    const x = r() * 1060, y = 1800 * r() ** 0.6, h = 1 + r() ** 5 * 70
    c.fillStyle = i % 4 ? '#17100c55' : '#e8ddc826'
    c.fillRect(x, y, 1 + r() * 4, h)
  }
  bloody(c, (x) => X(pane.left) + x, (y) => Y(pane.high) + y)
  return asTexture(c)
}
// A hand that slid down the glass, in thousandths from its upper left corner
function bloody(c, X, Y) {
  c.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    c.strokeStyle = '#4b0c0c8c'
    c.lineWidth = 17 - i * 2
    c.beginPath()
    c.moveTo(X(470 + i * 34), Y(330 + Math.abs(i - 1.5) * 24))
    c.quadraticCurveTo(X(486 + i * 35), Y(500), X(460 + i * 40), Y(640 + i * 30))
    c.stroke()
  }
}
// What sticks to the glass once there is something to see behind it
function grime() {
  const c = canvas(750, 940), r = rng(31)
  const shine = c.createLinearGradient(0, 0, 750, 420)
  for (const [at, a] of [[0, 0.1], [0.2, 0.13], [0.21, 0], [0.31, 0], [0.32, 0.07], [0.4, 0.07], [0.41, 0]]) shine.addColorStop(at, `rgba(225,245,238,${a})`)
  c.fillStyle = shine
  c.fillRect(0, 0, 750, 940)
  for (const [x, y, s] of [[0, 940, 420], [750, 940, 360], [750, 0, 260]]) {
    const g = c.createRadialGradient(x, y, 0, x, y, s)
    g.addColorStop(0, '#1a120be0')
    g.addColorStop(1, '#1a120b00')
    c.fillStyle = g
    c.fillRect(0, 0, 750, 940)
  }
  for (let i = 0; i < 900; i++) {
    c.fillStyle = i % 3 ? '#1a120b4c' : '#dfeee81f'
    c.fillRect(r() * 750, 940 * r() ** 0.7, 1 + r() * 3, 1 + r() ** 5 * 60)
  }
  // One long crack
  c.strokeStyle = '#e4f5ee70'
  c.lineWidth = 1.6
  c.beginPath()
  c.moveTo(330, 0)
  for (const [x, y] of [[352, 80], [341, 150], [395, 262], [388, 330], [470, 452]]) c.lineTo(x, y)
  c.moveTo(395, 262)
  c.lineTo(490, 300)
  c.moveTo(341, 150)
  c.lineTo(268, 214)
  c.stroke()
  bloody(c, (x) => x, (y) => y)
  return asTexture(c)
}

const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z)
// Front with the painting laid flat over it, whatever its outline
function painted(geometry) {
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / sheet.w + 0.5, (position.getY(i) - sheet.low) / (sheet.high - sheet.low))
  return geometry.translate(0, 0, sheet.z)
}
function frame() {
  const outline = (s, l, r, b, t) => s.moveTo(l, b).lineTo(r, b).lineTo(r, t).lineTo(l, t).closePath()
  const shape = outline(new T.Shape(), -sheet.w / 2, sheet.w / 2, sheet.low, sheet.high)
  for (const o of [pane, tray]) shape.holes.push(outline(new T.Path(), o.left, o.right, o.low, o.high))
  return painted(new T.ShapeGeometry(shape))
}
// Cabinet, painted front and their materials, shared by the streets and the school.
let parts
export function machineParts() {
  if (parts) return parts
  const metal = matte(0x4d1a18)
  const body = mergeGeometries([
    box(1.1, 1.84, 0.1, 0, 0.98, -0.35),
    box(0.08, 1.84, 0.66, -0.51, 0.98, 0.03),
    box(0.27, 1.84, 0.66, 0.415, 0.98, 0.03),
    box(0.75, 0.3, 0.66, -0.095, 1.75, 0.03),
    box(0.75, 0.31, 0.66, -0.095, 0.215, 0.03),
    box(0.75, 0.29, 0.34, -0.095, 0.515, -0.13),
    box(1.14, 0.07, 0.82, 0, 1.93, 0),
    ...[-1, 1].map((s) => box(0.03, 1.84, 0.06, s * 0.548, 0.98, 0.365)),
    box(1.02, 0.12, 0.66, 0, 0.03, -0.02),
  ])
  const front = painted(new T.PlaneGeometry(sheet.w, sheet.high - sheet.low).translate(0, (sheet.high + sheet.low) / 2, 0))
  // Lit from within, yet dim enough for a city without people.
  const glass = new T.MeshBasicMaterial({ map: machineFront(), color: 0x9aa7a2 })
  return (parts = { metal, body, front, glass })
}

// Shading is baked into the colours, so a machine looks the same in the street and in the school.
function shade(geometry, color = 0xffffff) {
  const { normal } = geometry.attributes, tone = new T.Color(color), out = []
  for (let i = 0; i < normal.count; i++) {
    const k = 0.42 + 0.58 * Math.max(0, normal.getX(i) * -0.22 + normal.getY(i) * 0.5 + normal.getZ(i) * 0.84)
    out.push(tone.r * k, tone.g * k, tone.b * k)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(out, 3))
  return geometry.index ? geometry.toNonIndexed() : geometry
}

// The articles as bodies. One unit is one unit of the drawings in packets.js, y points up.
const ids = Object.keys(goods)
const atlas = { w: 3, h: Math.ceil(ids.length / 3), k: 6 }
const lathe = (points) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), 28).translate(30, 0, 0)
function pillow() {
  const g = new T.BoxGeometry(40, 60, 1, 10, 14, 1), { position } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const u = Math.abs(position.getX(i)) / 20, v = Math.abs(position.getY(i)) / 30
    position.setZ(i, Math.sign(position.getZ(i)) * (0.5 + 8 * (1 - u ** 4) * (1 - v ** 3)))
  }
  g.computeVertexNormals()
  return g.translate(31, 31, 0)
}
const block = (l, r, b, t, d) => box(r - l, t - b, d, (l + r) / 2, (b + t) / 2, 0)
const bodies = {
  bar: [0.00205, () => [block(17, 43, 0, 70, 11)]],
  biberli: [0.00215, () => [new T.SphereGeometry(1, 28, 18).scale(24.6, 23.6, 9).translate(30, 25, 0), block(9, 51, 41, 49, 1.5)]],
  sandwich: [0.0023, () => [new T.ExtrudeGeometry(new T.Shape([[5, 2], [52, 2], [52, 46]].map(([x, y]) => new T.Vector2(x, y))), { depth: 24, bevelEnabled: false }).translate(0, 0, -12)]],
  energy: [0.0021, () => [lathe([[0, 1], [12.6, 1], [13, 4], [13, 60], [10, 67], [0, 67]])]],
  coffee: [0.0023, () => [lathe([[0, 1], [11, 1], [16, 49], [19, 49], [19, 57], [0, 57]])]],
  sugar: [0.0024, () => [block(12, 48, 1, 44, 17), block(17, 28, 42, 53, 11), block(31, 42, 40, 51, 11)]],
  nuts: [0.0025, () => [pillow()]],
  mint: [0.0025, () => [block(13, 47, 1, 37, 11)]],
  surprise: [0.0024, () => [block(11, 49, 1, 46, 32), block(8, 52, 42, 52, 36)]],
}
function article(id) {
  const [size, build] = bodies[id], n = ids.indexOf(id)
  const g = mergeGeometries(
    build().map((part) => {
      part.computeBoundingBox()
      const { min, max } = part.boundingBox, { position, uv } = part.attributes
      // Sides show the colour next to the edge, so stay a little inside the drawing.
      const inside = (v, a, b) => Math.min(b - 1.3, Math.max(a + 1.3, v))
      for (let i = 0; i < position.count; i++)
        uv.setXY(i, ((n % 3) + inside(position.getX(i), min.x, max.x) / 60) / atlas.w, 1 - (Math.floor(n / 3) + 1 - inside(position.getY(i), min.y, max.y) / 80) / atlas.h)
      return shade(part)
    }),
  )
  return g.translate(-30, 0, 0).scale(size, size, size)
}
function labels() {
  const c = canvas(atlas.w * 60 * atlas.k, atlas.h * 80 * atlas.k), map = asTexture(c)
  ids.forEach((id, n) => {
    const image = new Image(60 * atlas.k, 80 * atlas.k)
    image.onload = () => {
      const x = (n % 3) * image.width, y = Math.floor(n / 3) * image.height
      c.drawImage(image, x, y, image.width, image.height)
      map.needsUpdate = true
    }
    image.src = 'data:image/svg+xml,' + encodeURIComponent(packet(id).replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${image.width}" height="${image.height}"`))
  })
  return map
}

// The inside of the one machine the player stands in front of. It moves from machine to machine.
export function machineInside() {
  const root = new T.Group(), { glass } = machineParts()
  const basic = (color, more) => new T.MeshBasicMaterial({ color, vertexColors: true, ...more })
  const add = (geometry, material, parent = root) => {
    const m = new T.Mesh(geometry, material)
    parent.add(m)
    return m
  }
  const art = labels()
  const paint = { lit: basic(0xf4fff9), dark: basic(0x46524f) }
  const wrap = { lit: basic(0xffffff, { map: art }), dark: basic(0x6c7673, { map: art }), chosen: basic(new T.Color(1.7, 1.6, 1.4), { map: art }) }
  add(frame(), glass)
  add(mergeGeometries([shade(box(0.65, 0.005, 0.3, -0.095, tray.low, 0.2), 0x3a302c), shade(box(0.65, 0.18, 0.005, -0.095, 0.46, 0.045), 0x1d1513)]), paint.lit)
  // Four rows alike. One of their tubes has given up.
  const w = pane.right - pane.left, mid = (pane.left + pane.right) / 2
  const row = mergeGeometries([
    shade(box(w, 0.006, 0.54, mid, -0.003, -0.03), 0x6f7c78),
    shade(box(w, cell.h, 0.004, mid, cell.h / 2 - 0.045, -0.298), 0xa9c2b8),
    shade(box(0.004, cell.h, 0.6, pane.left + 0.002, cell.h / 2 - 0.045, 0), 0x9db3aa),
    shade(box(0.004, cell.h, 0.6, pane.right - 0.002, cell.h / 2 - 0.045, 0), 0x8fa49b),
    ...[1, 2, 3, 4].map((i) => shade(box(0.003, 0.075, 0.5, pane.left + i * cell.w, 0.037, -0.04), 0x7c8c88)),
  ])
  const tags = canvas(1500, 320), tagMap = asTexture(tags)
  tags.textBaseline = 'middle'
  const rows = Array.from({ length: shelves }, (_, i) => {
    const m = add(row, paint.lit)
    m.position.y = floor(i)
    const strip = new T.PlaneGeometry(w, 0.04).translate(mid, -0.02, 0.242)
    const { uv } = strip.attributes
    for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / shelves)
    return [m, add(strip, new T.MeshBasicMaterial({ map: tagMap, color: 0xd8ded8 }), m)]
  })
  // Spirals
  const turns = new T.Curve()
  turns.getPoint = (t, o = new T.Vector3()) => o.set(Math.sin(t * 10 * Math.PI) * 0.05, -Math.cos(t * 10 * Math.PI) * 0.05, 0.225 - t * 0.5)
  const coils = new T.InstancedMesh(shade(new T.TubeGeometry(turns, 130, 0.0026, 5)), basic(0xffffff), columns * shelves)
  coils.frustumCulled = false
  root.add(coils)
  const glow = add(new T.PlaneGeometry(cell.w - 0.006, cell.h - 0.042).translate(0, cell.h / 2 - 0.024, -0.29), new T.MeshBasicMaterial({ color: 0xffdf9a }))
  const outline = [-1, 1].flatMap((s) => [
    box(cell.w + 0.002, 0.005, 0.005, 0, cell.h / 2 - 0.042 + (s * (cell.h - 0.004)) / 2, 0.25),
    box(0.005, cell.h, 0.005, (s * (cell.w - 0.004)) / 2, cell.h / 2 - 0.042, 0.25),
  ])
  add(mergeGeometries(outline), glow.material, glow)
  add(new T.PlaneGeometry(w, pane.high - pane.low).translate(mid, (pane.high + pane.low) / 2, 0.358), new T.MeshBasicMaterial({ map: grime(), transparent: true, depthWrite: false }))
  const shapes = {}
  const o = new T.Object3D(), tone = new T.Color()
  const items = Array.from({ length: columns * shelves }, () => [])
  let shown = [], lightless = -1
  const dark = (i) => Math.floor(i / columns) === lightless
  function place(i, slide = 0, hangs = false) {
    const at = slot(i)
    items[i].forEach((m, k) => {
      m.position.set(at.x, at.y, at.z - (k + slide) * pitch)
      m.rotation.set(0, (i * 7 + k * 5) % 3 * 0.05 - 0.05, 0)
      if (hangs && !k) {
        m.position.set(at.x + 0.012, at.y + 0.012, at.z + 0.1)
        m.rotation.set(0.34, 0.1, -0.3)
      }
    })
  }
  function turn(i, angle = 0) {
    const at = slot(i)
    o.position.set(at.x, at.y + 0.055, 0)
    o.rotation.z = angle
    o.updateMatrix()
    coils.setMatrixAt(i, o.matrix)
    coils.instanceMatrix.needsUpdate = true
  }
  return {
    root,
    items,
    place,
    turn,
    // Another machine, or the same one after a purchase
    fill(shelf, index, fresh) {
      if (fresh) {
        shown = []
        lightless = index % shelves
        rows.forEach(([m, strip], i) => {
          m.material = i === lightless ? paint.dark : paint.lit
          strip.material.color.setHex(i === lightless ? 0x7d8582 : 0xd8ded8)
        })
        for (let i = 0; i < shelf.length; i++) {
          turn(i)
          coils.setColorAt(i, tone.setHex(dark(i) ? 0x2a3030 : 0x78868a))
        }
        coils.instanceColor.needsUpdate = true
      }
      shelf.forEach((item, i) => {
        const key = item ? item.id + item.n + item.hangs : ''
        if (shown[i] === key) return
        shown[i] = key
        for (const m of items[i]) m.removeFromParent()
        // Behind the first packet wait the others.
        const n = item ? Math.min(4, item.n + (item.hangs ? 1 : 0)) : 0
        items[i] = Array.from({ length: n }, () => add((shapes[item.id] ??= article(item.id)), dark(i) ? wrap.dark : wrap.lit))
        place(i, 0, item?.hangs)
        const x = (i % columns) * 300, y = Math.floor(i / columns) * 80
        tags.fillStyle = '#3f494a'
        tags.fillRect(x, y, 300, 80)
        tags.font = 'bold 50px Arial'
        tags.textAlign = 'left'
        tags.fillStyle = '#dfe7e2'
        tags.fillText(code(i), x + 28, y + 43)
        if (item) {
          tags.fillStyle = '#f3e7bf'
          tags.fillRect(x + 160, y + 8, 122, 64)
          tags.fillStyle = '#2a1a10'
          tags.textAlign = 'center'
          tags.fillText(goods[item.id].price + '.–', x + 221, y + 43)
        }
        tagMap.needsUpdate = true
      })
    },
    choose(i) {
      glow.visible = i >= 0
      items.forEach((list, k) => list.forEach((m) => (m.material = k === i ? wrap.chosen : dark(k) ? wrap.dark : wrap.lit)))
      if (i < 0) return
      glow.position.set(slot(i).x, slot(i).y, 0)
      glow.material.color.setHex(items[i].length ? 0xffd071 : 0xa9bab3)
    },
    // Hands over the packet in front, it falls on its own from here.
    release(i) {
      const m = items[i].shift()
      m.material = wrap.chosen
      return m
    },
  }
}
