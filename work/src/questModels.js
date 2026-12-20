import * as T from 'three'
import { asTexture, canvas, group, matte, mesh, rng, vec } from './utils.js'
import { block, dark, part, rod, steel, transitKit, white, wood } from './transitKit.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { grill, machines } from './questSites.js'
import { stationModels } from './stationModels.js'
import { tramModels } from './tramModels.js'
import { entrance } from './schoolQuest.js'

// The field shares the cold light of capsule SG/01. Segments follow the pavement.
export function glowField(scene, land, site, flat) {
  const c = canvas(512)
  const fill = c.createRadialGradient(256, 256, 20, 256, 256, 250)
  fill.addColorStop(0, '#5fe9f52e')
  fill.addColorStop(0.78, '#5fe9f552')
  fill.addColorStop(0.9, '#c8fbffef')
  fill.addColorStop(0.94, '#7deff8b0')
  fill.addColorStop(1, '#5fe9f500')
  c.fillStyle = fill
  c.fillRect(0, 0, 512, 512)
  c.strokeStyle = '#d7fdffb8'
  c.lineWidth = 5
  for (let i = 0; i < 12; i++) {
    c.beginPath()
    c.arc(256, 256, 168, (i * Math.PI) / 6, ((i + 0.62) * Math.PI) / 6)
    c.stroke()
  }
  const r = rng(71)
  // Worn and wet patches, so it belongs to the ground it lies on.
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 420; i++) {
    c.fillStyle = `rgba(0,0,0,${0.1 + 0.5 * r()})`
    c.fillRect(r() * 512, r() * 512, 1 + r() * 7, 1 + r() * 4)
  }
  const size = site.r * 2.15
  const geo = new T.PlaneGeometry(size, size, 18, 18).rotateX(-Math.PI / 2)
  const { position } = geo.attributes
  for (let i = 0; i < position.count; i++)
    position.setY(i, flat ?? land.ground(site.x + position.getX(i), site.z + position.getZ(i)) + 0.03)
  const field = mesh(scene, geo, new T.MeshBasicMaterial({
    map: asTexture(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    polygonOffset: true, polygonOffsetFactor: -2,
  }), site.x, 0, site.z)
  field.castShadow = field.receiveShadow = false
  return field
}

const raw = new T.Color(0xc9a894), gold = new T.Color(0xc9782b), black = new T.Color(0x14100e)
function sausages(g) {
  const body = new T.CapsuleGeometry(0.038, 0.27, 6, 14).rotateX(Math.PI / 2)
  // The bow of a real one
  const { position } = body.attributes
  for (let i = 0; i < position.count; i++) position.setX(i, position.getX(i) + 1.4 * position.getZ(i) ** 2)
  body.computeVertexNormals()
  return Array.from({ length: 5 }, (_, i) => {
    const m = mesh(g, body, matte(0xffffff), (i - 2) * 0.2, 1.005, 0)
    m.castShadow = false
    return m
  })
}
function barbecue(kit) {
  const { root } = kit
  const g = part(root, grill.x, kit.ground(root, grill.x, grill.z), grill.z, grill.yaw)
  const coal = new T.MeshBasicMaterial({ color: 0xff6a1e })
  // Half an oil drum on angle-iron legs, a grate, and a shelf of old boards
  const drum = new T.CylinderGeometry(0.37, 0.37, 1.12, 20, 1, true, Math.PI, Math.PI).rotateZ(Math.PI / 2)
  const shell = new T.MeshLambertMaterial({ color: 0x3a3431, side: T.DoubleSide })
  mesh(g, drum, shell, 0, 0.96, 0)
  for (const s of [-1, 1]) {
    mesh(g, new T.CircleGeometry(0.37, 20, Math.PI, Math.PI).rotateY((s * Math.PI) / 2), shell, s * 0.56, 0.96, 0)
    for (const k of [-1, 1]) rod(g, dark, [s * 0.5, -0.1, k * 0.36], [s * 0.42, 0.78, k * 0.2], 0.019)
  }
  block(g, coal, 0, 0.815, 0, 1.02, 0.02, 0.5)
  for (let i = -9; i <= 9; i++) rod(g, steel, [i * 0.056, 0.965, -0.35], [i * 0.056, 0.965, 0.35], 0.0055)
  for (const k of [-0.34, 0.34]) rod(g, steel, [-0.56, 0.96, k], [0.56, 0.96, k], 0.01)
  block(g, wood, 0.98, 0.9, 0, 0.66, 0.045, 0.6)
  for (const k of [-0.24, 0.24]) rod(g, dark, [1.22, -0.1, k], [1.22, 0.88, k], 0.018)
  for (let i = 0; i < 5; i++) {
    const bun = mesh(g, new T.SphereGeometry(0.062, 12, 8), matte(0xa9733d), 0.84 + (i % 3) * 0.13, 0.965, -0.08 + (i % 2) * 0.16)
    bun.scale.y = 0.72
  }
  // Radio with its aerial, the first voice of the story
  block(g, dark, 1.16, 0.995, -0.19, 0.2, 0.14, 0.07)
  rod(g, steel, [1.24, 1.05, -0.19], [1.31, 1.5, -0.19], 0.004)
  kit.sign(g, 0, 0.8, 0.385, 0.92, 0.2, 'St. Galler Bratwurst', 0, '#c9bd9d', '#6b1f18')
  kit.solid(g, 0, 0, 0.52)
  kit.solid(g, 0.98, 0, 0.4)
  // The light hangs above the rack without a halo, the embers get a small one.
  const light = kit.bulb(g, 0, 1.95, 0, 13, 0xff8a3a)
  light.flame = true
  light.scale = 0.01
  kit.bulb(g, 0, 0.85, 0, 1.5, 0xff6a1e).scale = 0.7
  const t = part(root, grill.mustard.x, kit.ground(root, grill.mustard.x, grill.mustard.z), grill.mustard.z, 0.4)
  rod(t, steel, [0, -0.1, 0], [0, 1.06, 0], 0.032)
  mesh(t, new T.CylinderGeometry(0.36, 0.36, 0.035, 24), white, 0, 1.07, 0)
  mesh(t, new T.CylinderGeometry(0.25, 0.27, 0.05, 24), dark, 0, 0.02, 0)
  const tube = matte(0xe3b21c, { emissive: 0x4a3300 })
  mesh(t, new T.CylinderGeometry(0.052, 0.06, 0.2, 14), tube, 0, 1.19, 0)
  mesh(t, new T.CylinderGeometry(0.012, 0.03, 0.08, 12), tube, 0, 1.33, 0)
  kit.sign(t, 0, 1.19, 0.064, 0.1, 0.05, 'SENF', 0, '#e3b21c', '#6b1f18')
  kit.solid(t, 0, 0, 0.3)
  kit.bulb(t, 0, 2, 0, 2.2, 0xffe08a).scale = 0.01
  return g
}

function smoke(scene) {
  const c = canvas(128)
  const puff = c.createRadialGradient(64, 64, 2, 64, 64, 64)
  puff.addColorStop(0, '#cfc8bd80')
  puff.addColorStop(0.5, '#b4aea638')
  puff.addColorStop(1, '#a9a39c00')
  c.fillStyle = puff
  c.fillRect(0, 0, 128, 128)
  const map = asTexture(c)
  return Array.from({ length: 22 }, () => {
    const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, color: 0xc7b9a8 }))
    scene.add(s)
    return s
  })
}

// Front of a „Selectod“: spirals, faded packets, one shelf already dark.
function machineFront() {
  const c = canvas(512, 1024), r = rng(90)
  c.fillStyle = '#641b18'
  c.fillRect(0, 0, 512, 1024)
  c.fillStyle = '#e9dfc8'
  c.font = 'bold 74px Arial'
  c.textAlign = 'center'
  c.fillText('SELECTOD', 256, 96)
  c.font = '25px Arial'
  c.fillText('Snacks · Kaffee · Hoffnung', 256, 136)
  c.fillStyle = '#b9d3cf'
  c.fillRect(34, 170, 346, 640)
  for (let row = 0; row < 5; row++) {
    const y = 184 + row * 125
    c.fillStyle = row === 3 ? '#3f4f50' : '#dcebe2'
    c.fillRect(42, y, 330, 112)
    for (let i = 0; i < 5; i++) {
      if (r() < 0.22) continue
      const hue = [18, 46, 205, 350, 95][(i + row) % 5]
      c.fillStyle = `hsl(${hue} ${row === 3 ? 16 : 48}% ${row === 3 ? 22 : 40}%)`
      const h = 58 + r() * 26
      c.fillRect(50 + i * 64, y + 98 - h, 50, h)
      c.fillStyle = '#f1ead9aa'
      c.fillRect(56 + i * 64, y + 98 - h * 0.66, 38, h * 0.22)
    }
    c.fillStyle = '#5c666a'
    c.fillRect(42, y + 98, 330, 14)
    c.fillStyle = '#f3e7bf'
    for (let i = 0; i < 5; i++) c.fillRect(62 + i * 64, y + 100, 26, 10)
  }
  c.fillStyle = '#2a1211'
  c.fillRect(398, 170, 84, 640)
  c.fillStyle = '#7fe6c9'
  c.fillRect(408, 196, 64, 44)
  c.fillStyle = '#143b33'
  c.font = 'bold 24px monospace'
  c.fillText('1–5', 440, 227)
  c.fillStyle = '#c9c3b4'
  for (let i = 0; i < 9; i++) c.fillRect(410 + (i % 3) * 21, 270 + Math.floor(i / 3) * 28, 17, 22)
  c.fillRect(430, 400, 20, 70)
  c.fillStyle = '#140c0b'
  c.fillRect(48, 846, 330, 112)
  c.fillStyle = '#8c8478'
  c.fillRect(48, 846, 330, 9)
  c.fillStyle = '#e9dfc8'
  c.font = '19px Arial'
  c.fillText('Geld zurück? Nein.', 214, 985)
  // Grime, scratches and a hand that slid down the glass
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = i % 4 ? '#17100c55' : '#e8ddc833'
    const y = 1024 * r() ** 0.6
    c.fillRect(r() * 512, y, 1 + r() * 3, 1 + r() ** 5 * 44)
  }
  c.strokeStyle = '#4b0c0c9c'
  c.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    c.lineWidth = 11 - i
    c.beginPath()
    c.moveTo(196 + i * 21, 420 + Math.abs(i - 1.5) * 14)
    c.quadraticCurveTo(206 + i * 22, 540, 190 + i * 25, 640 + i * 19)
    c.stroke()
  }
  return asTexture(c)
}
function vendingMachines(scene, land, city, bulbs) {
  const metal = matte(0x4d1a18)
  const body = mergeGeometries([
    new T.BoxGeometry(0.94, 1.84, 0.76).translate(0, 0.98, -0.02),
    new T.BoxGeometry(0.98, 0.07, 0.82).translate(0, 1.93, 0),
    ...[-1, 1].map((s) => new T.BoxGeometry(0.05, 1.84, 0.06).translate(s * 0.465, 0.98, 0.375)),
    new T.BoxGeometry(0.86, 0.12, 0.66).translate(0, 0.03, -0.02),
  ])
  const front = new T.PlaneGeometry(0.88, 1.8).translate(0, 0.98, 0.366)
  // Lit from within, yet dim enough for a city without people.
  const glass = new T.MeshBasicMaterial({ map: machineFront(), color: 0x9aa7a2 })
  const boxes = new T.InstancedMesh(body, metal, machines.length)
  const panes = new T.InstancedMesh(front, glass, machines.length)
  const o = new T.Object3D()
  machines.forEach((m, i) => {
    const y = land.ground(m.x, m.z)
    m.y = y
    o.position.set(m.x, y, m.z)
    o.rotation.y = m.yaw
    o.updateMatrix()
    boxes.setMatrixAt(i, o.matrix)
    panes.setMatrixAt(i, o.matrix)
    const s = Math.sin(m.yaw), c = Math.cos(m.yaw)
    for (const u of [-0.28, 0.28]) city.obstacle(m.x + c * u, m.z - s * u, 0.4)
    bulbs.push({ position: vec(m.x + s * 0.75, y + 1.5, m.z + c * 0.75), level: 13, axis: vec(), tint: 0xbfe9dc, scale: 0.01, fadePhase: i * 1.7 })
  })
  boxes.castShadow = boxes.receiveShadow = true
  scene.add(boxes, panes)
}

export function questModels(scene, land, city, bulbs) {
  const kit = transitKit(scene, land, city, bulbs, 1)
  const at = barbecue(kit)
  at.updateMatrixWorld(true)
  const stand = new T.Matrix4().copy(at.matrixWorld)
  const set = kit.finish()
  const rack = group(scene)
  rack.applyMatrix4(stand)
  const meat = sausages(rack)
  const field = glowField(scene, land, grill.field)
  const drawStation = stationModels(scene, land, city, bulbs, glowField)
  const drawTram = tramModels(scene, land, bulbs, glowField)
  const invite = glowField(scene, land, { ...entrance, r: 1.5 })
  const puffs = smoke(scene)
  vendingMachines(scene, land, city, bulbs)
  const beacon = { position: vec(grill.field.x, land.ground(grill.field.x, grill.field.z) + 0.5, grill.field.z), level: 20, axis: vec(), tint: 0x63e6f2, scale: 0.01 }
  bulbs.push(beacon)
  const height = beacon.position.y
  const top = land.ground(grill.x, grill.z) + 1.05
  const tone = new T.Color()
  const draw = (q, player, t) => {
    const eye = player.p
    drawStation(q, eye, t)
    drawTram(q, player, t)
    invite.visible = !!q.medals.tram && !q.medals.school && !q.run && Math.hypot(eye.x - entrance.x, eye.z - entrance.z) < 130
    invite.material.opacity = 0.72 + 0.28 * Math.sin(t * 2.1)
    const d = Math.hypot(eye.x - grill.x, eye.z - grill.z)
    const near = d < 130
    set.visible = rack.visible = near
    const run = q.run?.kind ? null : q.run
    field.visible = near && !q.run
    // Lights far below the ground never reach the pool of visible lamps.
    beacon.position.y = q.run ? -4000 : height
    // Once gold is won the field only glimmers.
    const calm = q.medals.grill === 3 ? 0.35 : 1
    field.material.opacity = calm * (0.72 + 0.28 * Math.sin(t * 2.1))
    beacon.level = 20 * calm
    puffs.forEach((s, i) => {
      s.visible = near
      if (!near) return
      const age = (t * 0.06 + i / puffs.length) % 1
      s.position.set(grill.x + age * 4 + 0.3 * Math.sin(i * 2.3 + t * 0.4) * age, top + age * 19, grill.z - age * 2.2)
      s.scale.setScalar(0.4 + age * 6.5)
      // Lit by the coals at first, pale against the night further up.
      s.material.color.setRGB(0.78 - 0.25 * age, 0.6 - 0.02 * age, 0.46 + 0.16 * age)
      s.material.opacity = 0.95 * Math.sin(Math.PI * Math.min(1, age * 1.02)) * (1 - age)
    })
    meat.forEach((m, i) => {
      const s = run?.sausages[i]
      // An abandoned grill still carries a few forgotten ones.
      m.visible = near && (run ? s?.state === 'cooking' || s?.state === 'burnt' : i % 2 === 0)
      if (!m.visible) return
      if (!run || s.state === 'burnt') {
        m.material.color.copy(black)
        m.material.emissive.setHex(0)
        return
      }
      const { golden, burnt } = run.plan
      const k = s.heat / golden
      tone.copy(raw).lerp(gold, Math.min(1, k ** 1.6))
      if (s.heat > golden) tone.lerp(black, ((s.heat - golden) / (burnt - golden)) ** 2 * 0.8)
      m.material.color.copy(tone)
      // Ready ones shimmer, so a glance across the square is enough.
      m.material.emissive.setHex(0xff9d2e).multiplyScalar(s.heat >= golden ? 0.2 + 0.14 * Math.sin(t * 9) : 0.01)
      m.rotation.z = s.side * Math.PI
      m.position.y = 1.005 + 0.004 * Math.sin(t * 21 + i * 4)
    })
  }
  draw.meat = meat
  return draw
}
