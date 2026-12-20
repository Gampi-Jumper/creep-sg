import * as T from 'three'
import { asTexture, canvas, group, matte, mesh, rng, vec } from './utils.js'
import { schoolDoors } from './venuePlan.js'
import { centre, place, stage } from './schulzimmer.js'
import { wide } from './schoolQuest.js'
import { cases } from './schoolPlanSheet.js'
import { machineParts } from './machineModel.js'
import { machines } from './questSites.js'

const chalkFont = '"Chalkboard SE","Segoe Print","Comic Sans MS",cursive'
const board = { w: 4.4, h: 1.3, y: 1.63, z: -51.3 }
const screen = { w: 8.33, h: 4.76, y: 3.42, z: -51.79 }
const glow = (color, opacity = 1, map = null) =>
  new T.MeshBasicMaterial({ color, opacity, map, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })

// The sentence of the day. Only the newest letters are drawn on top of the old ones.
function blackboard(scene) {
  const c = canvas(1760, 520), r = rng(412)
  const texture = asTexture(c)
  const rowsOnBoard = 7
  let text = '', drawn = 0, lines = []
  // Whole words on every line, the rest is filled up with blanks.
  function layout(sentence) {
    const words = (sentence + ' ').repeat(12).trim().split(' ')
    lines = ['']
    for (const word of words) {
      if (lines.at(-1).length + word.length >= wide) lines.push('')
      lines[lines.length - 1] += word + ' '
    }
    lines = lines.slice(0, rowsOnBoard)
  }
  function wipe() {
    c.fillStyle = '#17241f'
    c.fillRect(0, 0, 1760, 520)
    // What the sponge left behind over the years
    for (let i = 0; i < 130; i++) {
      c.strokeStyle = `rgba(214,224,214,${0.012 + 0.03 * r()})`
      c.lineWidth = 12 + r() * 46
      c.beginPath()
      const x = r() * 1760, y = r() * 520
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 130, y - 60 + r() * 120, x + 260 * r(), y + (r() - 0.5) * 190)
      c.stroke()
    }
    c.fillStyle = '#d9ddd0'
    c.font = '40px ' + chalkFont
    c.fillText('Heute: Stillsitzen. Prüfung folgt.', 40, 58)
    c.fillText('13.11.', 1590, 58)
    c.fillRect(40, 76, 1680, 3)
    drawn = 0
  }
  wipe()
  const root = group(scene, centre, 0, board.z)
  const face = mesh(root, new T.PlaneGeometry(board.w, board.h), new T.MeshBasicMaterial({ map: texture }), 0, board.y, 0.012)
  const frame = matte(0x6d5536)
  for (const s of [-1, 1]) {
    mesh(root, new T.BoxGeometry(board.w + 0.12, 0.06, 0.05), frame, 0, board.y + (s * (board.h + 0.06)) / 2, 0)
    mesh(root, new T.BoxGeometry(0.06, board.h + 0.12, 0.05), frame, (s * (board.w + 0.06)) / 2, board.y, 0)
    mesh(root, new T.BoxGeometry(0.07, 1.1, 0.07), matte(0x3b3f40), s * 2.05, stage + 0.5, -0.06)
  }
  mesh(root, new T.BoxGeometry(board.w, 0.02, 0.1), frame, 0, board.y - board.h / 2 - 0.05, 0.06)
  mesh(root, new T.BoxGeometry(0.17, 0.05, 0.08), matte(0xb9a25e), 1.5, board.y - board.h / 2 - 0.015, 0.07)
  face.castShadow = false
  return (state, light) => {
    face.material.color.setScalar(light)
    if (!state) return
    const full = wide * rowsOnBoard
    const count = state.letters % full
    if (state.text !== text || count < drawn) {
      text = state.text
      layout(text)
      wipe()
    }
    if (count <= drawn) return
    c.fillStyle = '#e6e9dd'
    c.font = '47px ' + chalkFont
    for (let i = drawn; i < count; i++) {
      const u = i % wide, v = Math.floor(i / wide), line = lines[v]
      if (!line?.[u] || line[u] === ' ') continue
      // Letters dance a little, more and more towards the bottom.
      c.save()
      c.translate(40 + c.measureText(line.slice(0, u)).width, 130 + v * 58 + (v * 0.8 + 1.5) * Math.sin(i * 1.7))
      c.rotate(0.02 * (v + 1) * Math.sin(i * 2.3))
      c.fillText(line[u], 0, 0)
      c.restore()
    }
    drawn = count
    texture.needsUpdate = true
  }
}

// An overhead projector on its trolley, the last warm light in the room.
function projector(scene) {
  const { x, z } = place.projector
  const root = group(scene, x, 0, z)
  const grey = matte(0x8d8a7c), dark = matte(0x25282a), steel = matte(0x9aa0a0)
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    mesh(root, new T.BoxGeometry(0.028, 0.7, 0.028), dark, s * 0.27, 0.39, k * 0.2)
    mesh(root, new T.CylinderGeometry(0.035, 0.035, 0.026, 14).rotateZ(Math.PI / 2), dark, s * 0.27, 0.037, k * 0.2)
  }
  for (const y of [0.22, 0.74]) mesh(root, new T.BoxGeometry(0.6, 0.026, 0.46), matte(0x7a5a38), 0, y, 0)
  mesh(root, new T.BoxGeometry(0.4, 0.17, 0.38), grey, 0, 0.84, 0)
  mesh(root, new T.BoxGeometry(0.42, 0.02, 0.4), dark, 0, 0.935, 0)
  const plate = mesh(root, new T.PlaneGeometry(0.32, 0.3).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xfff3d4 }), 0, 0.947, 0)
  mesh(root, new T.CylinderGeometry(0.012, 0.012, 0.58, 12), steel, 0.17, 1.22, 0.16)
  mesh(root, new T.BoxGeometry(0.2, 0.022, 0.022), steel, 0.09, 1.46, 0.1).rotation.y = 0.5
  mesh(root, new T.BoxGeometry(0.15, 0.07, 0.15), grey, 0, 1.45, 0)
  mesh(root, new T.BoxGeometry(0.14, 0.012, 0.16), steel, 0, 1.55, 0.02).rotation.x = -0.75
  const lens = mesh(root, new T.CircleGeometry(0.045, 20), new T.MeshBasicMaterial({ color: 0xfff6dc }), 0, 1.46, -0.0765)
  lens.rotation.y = Math.PI
  // Light falls on the screen through the dust.
  const tip = vec(0, 1.48, -0.08), far = screen.z - z
  const corner = (s, k) => vec(s * screen.w * 0.46, screen.y + k * screen.h * 0.46, far)
  const ring = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)]
  const pos = []
  for (let i = 0; i < 4; i++) for (const p of [tip, ring[i], ring[(i + 1) % 4]]) pos.push(p.x, p.y, p.z)
  const cone = new T.BufferGeometry()
  cone.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const beam = mesh(root, cone, glow(0xfff0cc, 0.016))
  const light = new T.PointLight(0xffedc8, 0, 12, 1.6)
  light.position.set(0, 1.25, -0.2)
  root.add(light)
  return { plate, beam, light, lens }
}

// A foil leaning on a chair, with a cold light above that shows over all the backrests.
function foilModel(scene) {
  const root = group(scene)
  const c = canvas(256)
  c.fillStyle = '#bff8ff30'
  c.fillRect(0, 0, 256, 256)
  c.strokeStyle = '#d6fdff'
  c.lineWidth = 5
  c.strokeRect(5, 5, 246, 246)
  c.lineWidth = 3
  c.beginPath()
  c.ellipse(128, 128, 46, 92, 0, 0, 7)
  c.moveTo(20, 128)
  c.lineTo(236, 128)
  c.moveTo(128, 20)
  c.lineTo(128, 236)
  c.stroke()
  const sheet = mesh(root, new T.PlaneGeometry(0.31, 0.31), glow(0xffffff, 1, asTexture(c)), 0, 0.69, 0.1)
  sheet.rotation.x = -0.3
  const g = canvas(8, 128), fade = g.createLinearGradient(0, 0, 0, 128)
  fade.addColorStop(0, '#5fe9f500')
  fade.addColorStop(1, '#8ff4ffcc')
  g.fillStyle = fade
  g.fillRect(0, 0, 8, 128)
  const column = mesh(root, new T.CylinderGeometry(0.17, 0.12, 1.9, 24, 1, true), glow(0xffffff, 0.5, asTexture(g)), 0, 1.5, 0)
  const light = new T.PointLight(0x63e6f2, 0, 5, 1.7)
  light.position.y = 1.1
  root.add(light)
  return { root, sheet, column, light }
}

// Arrows on the floor of the hall, in the cold light of the missions.
function trail(scene) {
  const c = canvas(128)
  c.strokeStyle = '#8ff4ff'
  c.lineWidth = 17
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(22, 88)
  c.lineTo(64, 40)
  c.lineTo(106, 88)
  c.stroke()
  const map = asTexture(c)
  const [door] = schoolDoors
  return [[door.x - 2.4, -20.4], [4.6, -22.8], [3.1, -25.2], [2.1, -27.7], [1.75, -30.2]].map(([x, z], i, all) => {
    const next = all[i + 1] || [1.73, -32.5]
    const mark = mesh(scene, new T.PlaneGeometry(0.62, 0.62).rotateX(-Math.PI / 2), glow(0xffffff, 0.8, map), x, 0.012, z)
    mark.rotation.y = Math.atan2(x - next[0], z - next[1])
    return mark
  })
}

// Everything the Aula needs for „Ruhe im Schulzimmer!“, in the local frame of the GBS.
export function schoolModels({ scene, stage: city, gloom }, glowField) {
  const root = group(scene)
  root.traverse((o) => (o.castShadow = false))
  const writeBoard = blackboard(root)
  const light = projector(root)
  const foil = foilModel(root)
  const field = glowField(root, null, place.field, 0.012)
  const marks = trail(root)
  const { body, front, glass } = machineParts()
  const machine = group(root, place.machine.x, 0, place.machine.z)
  machine.rotation.y = -Math.PI / 2
  mesh(machine, body, new T.MeshLambertMaterial({ color: 0x8a2d27, emissive: 0x1a0605 }))
  const painted = mesh(machine, front, glass)
  machines.find((m) => m.indoors).pane = (shown) => (painted.visible = shown)
  const shine = new T.PointLight(0xbfe9dc, 3, 5, 1.6)
  shine.position.set(0, 1.4, 1)
  machine.add(shine)
  const sheet = cases()
  const picture = mesh(root, new T.PlaneGeometry(screen.w, screen.h), new T.MeshBasicMaterial({ map: sheet.texture }), centre, screen.y, screen.z)
  const bullet = mesh(root, new T.CylinderGeometry(0.011, 0.011, 0.055, 10), new T.MeshBasicMaterial({ color: 0xfffdf2 }))
  // Figures need real light, the rooms around them are painted with their own.
  const sky = new T.HemisphereLight(0xa9c3d6, 0x3d2c1e, 0)
  const lamps = [-1, 1].map((s) => {
    const l = new T.PointLight(0xffdcae, 0, 15, 1.5)
    l.position.set(centre + s * 3.4, 4.4, -40.5)
    return l
  })
  const desk = new T.PointLight(0xffd9a0, 0, 6, 1.6)
  desk.position.set(centre, 2.75, -50.3)
  const torch = new T.SpotLight(0xffe6b9, 0, 26, 0.49, 0.68, 1.6)
  root.add(sky, ...lamps, desk, torch, torch.target)
  const look = vec()
  return (q, player, t) => {
    const { school, medals } = q, { run } = school, a = player.school
    const near = a.floor === 0 && a.z < -14
    root.visible = near
    const dim = school.gloom
    gloom.value = dim
    if (!near) return
    const busy = !!school.teacher
    const open = !!medals.tram && (!run || run.phase === 'brief')
    const shade = 1 - dim
    field.visible = open && !run
    field.material.opacity = (medals.school === 3 ? 0.35 : 1) * (0.72 + 0.28 * Math.sin(t * 2.1))
    marks.forEach((m, i) => {
      m.visible = open && !medals.school && a.z > -32
      m.material.opacity = 0.25 + 0.6 * Math.max(0, Math.sin(t * 3 - i * 0.9))
    })
    writeBoard(school.board, 0.3 + 0.62 * shade)
    picture.visible = busy || school.parts > 0
    sheet.show(school.parts)
    const on = picture.visible ? 1 : 0, hum = 1 - 0.04 * Math.max(0, Math.sin(t * 31)) * Math.sin(t * 2.3)
    light.plate.material.color.setHex(on ? 0xfff3d4 : 0x4b4a42)
    light.lens.visible = light.beam.visible = !!on
    light.light.intensity = on * hum * 5.5
    picture.material.color.setScalar((school.parts ? 0.72 : 0.5) * hum)
    const spot = school.foil
    foil.root.visible = !!spot
    foil.light.intensity = spot ? 3.2 + Math.sin(t * 3) : 0
    if (spot) {
      foil.root.position.set(spot.x, 0, spot.z)
      foil.column.material.opacity = 0.42 + 0.16 * Math.sin(t * 3)
      foil.sheet.position.y = 0.69 + 0.015 * Math.sin(t * 2.2)
    }
    const { chalk } = school
    bullet.visible = !!chalk
    if (chalk) {
      bullet.position.copy(city.localToWorld(chalk))
      bullet.rotation.set(t * 31, 0, t * 17)
    }
    sky.intensity = 0.25 + 0.75 * shade
    for (const l of lamps) l.intensity = 34 * shade
    desk.intensity = busy ? 2 + 5 * shade : 0
    torch.intensity = player.lamp ? 46 : 0
    if (!player.lamp) return
    // The eye in the local frame, at the height of the floor plan.
    torch.position.copy(city.localToWorld(look.set(player.p.x, player.eyeY + 1.5, player.p.z)))
    const s = Math.sin(player.yaw), c = Math.cos(player.yaw), k = Math.cos(player.pitch)
    torch.target.position.copy(city.localToWorld(look.set(player.p.x + s * k * 5, player.eyeY + 1.5 + 5 * Math.sin(player.pitch), player.p.z - c * k * 5)))
  }
}
