import * as T from 'three'
import { asTexture, canvas, clamp, group, matte, mesh, rng } from './utils.js'
import { stitch, textile } from './tailor.js'
import { cabin } from './extraBus.js'

// The inside of the extra bus, with the night passing by. Metres along the bus as in
// extraBus.js: it drives towards −x, the passengers sit in rows of four.
const speed = 12.5
const { front, rear, rows } = cabin
const wall = 1.24, roof = 2.2, sill = 0.88, lintel = 1.86
const tint = (color, map = null, more = {}) => new T.MeshBasicMaterial({ color, map, ...more })
const glow = (color, map, opacity = 1) => tint(color, map, { transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity, fog: false })

// Roofs and dark windows, a few of them lit. Seamless, as it runs past again and again.
function skyline(seed, tall, lit) {
  const w = 2048, h = 256, c = canvas(w, h), r = rng(seed)
  c.clearRect(0, 0, w, h)
  for (let x = 0; x < w; ) {
    const wide = 60 + r() * 150, high = h * tall * (0.45 + 0.55 * r()), top = h - high
    const end = Math.min(w, x + wide)
    c.fillStyle = ['#0a1118', '#0c141b', '#080e14'][Math.floor(r() * 3)]
    c.fillRect(x, top, end - x, high)
    if (r() < 0.62) {
      c.beginPath()
      c.moveTo(x - 4, top)
      c.lineTo((x + end) / 2, top - 14 - 20 * r())
      c.lineTo(end + 4, top)
      c.fill()
    }
    for (let y = top + 12; y < h - 34; y += 23)
      for (let u = x + 9; u < end - 12; u += 17) {
        const on = r() < lit
        c.fillStyle = on ? (r() < 0.7 ? '#c98d46' : '#7ea6b4') : '#131f28'
        c.fillRect(u, y, 8, 12)
        c.fillStyle = '#0a1118'
        c.fillRect(u + 3.4, y, 1.2, 12)
      }
    x = end + (r() < 0.3 ? 12 + r() * 40 : 0)
  }
  // Bare trees in the gaps
  for (let i = 0; i < 26; i++) {
    const x = r() * w, high = 50 + r() * 70
    c.strokeStyle = '#060b0f'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(x, h)
    c.lineTo(x, h - high)
    for (let k = 0; k < 9; k++) {
      const y = h - high * (0.45 + 0.55 * r())
      c.moveTo(x, y)
      c.lineTo(x + (r() - 0.5) * 50, y - 12 - r() * 26)
    }
    c.stroke()
  }
  const map = asTexture(c)
  map.wrapS = T.RepeatWrapping
  return map
}
function road() {
  const c = canvas(512, 256), r = rng(77)
  c.fillStyle = '#0c1013'
  c.fillRect(0, 0, 512, 256)
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = r() < 0.5 ? '#161c20' : '#070a0c'
    c.fillRect(r() * 512, r() * 256, 1 + r() * 7, 1 + r() * 2)
  }
  c.fillStyle = '#8d8a75'
  c.fillRect(40, 92, 190, 5)
  c.fillStyle = '#5d5c50'
  c.fillRect(0, 226, 512, 4)
  const map = asTexture(c)
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
// Yellow diodes, a little out of line.
function diodes() {
  const c = canvas(640, 128)
  const map = asTexture(c)
  let shown = ''
  return {
    map,
    show(text) {
      if (text === shown) return
      shown = text
      c.fillStyle = '#080a09'
      c.fillRect(0, 0, 640, 128)
      c.fillStyle = '#ffb02e'
      c.font = 'bold 62px Barlow, monospace'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(text, 320, 68, 610)
      c.fillStyle = '#080a09d8'
      for (let x = 0; x < 640; x += 5) c.fillRect(x, 0, 1.6, 128)
      for (let y = 0; y < 128; y += 5) c.fillRect(0, y, 640, 1.6)
      map.needsUpdate = true
    },
  }
}
function moquette() {
  const c = canvas(256), r = rng(1879)
  c.fillStyle = '#0c4630'
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 150; i++) {
    c.save()
    c.translate(r() * 256, r() * 256)
    c.rotate(r() * 3)
    c.fillStyle = ['#e5e2cf', '#0a2f22', '#1b7a51', '#0a2f22'][i % 4]
    c.globalAlpha = 0.6
    c.fillRect(-6, -1.5, 12, 3)
    c.restore()
  }
  // What the last guests left on it
  for (let i = 0; i < 26; i++) {
    const x = r() * 256, y = r() * 256, s = 8 + r() * 40, g = c.createRadialGradient(x, y, 0, x, y, s)
    g.addColorStop(0, i % 4 ? '#150e09a8' : '#3a0c0a9c')
    g.addColorStop(1, '#150e0900')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  }
  return asTexture(c)
}
function pane() {
  const c = canvas(256, 256), r = rng(4)
  const g = c.createLinearGradient(0, 0, 0, 256)
  g.addColorStop(0, '#6f8c9618')
  g.addColorStop(0.7, '#53707a10')
  g.addColorStop(1, '#9cc0c640')
  c.fillStyle = g
  c.fillRect(0, 0, 256, 256)
  // Condensation, and a hand that wiped through it.
  for (let i = 0; i < 900; i++) {
    c.fillStyle = `rgba(190,215,220,${0.02 + 0.05 * r()})`
    const y = 256 * r() ** 0.5
    c.fillRect(r() * 256, y, 1, 1 + 9 * r() ** 3)
  }
  c.strokeStyle = '#a8c4c933'
  c.lineWidth = 9
  c.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    c.beginPath()
    c.moveTo(150 + i * 13, 90 + (i === 0 || i === 3 ? 12 : 0))
    c.quadraticCurveTo(146 + i * 13, 150, 128 + i * 14, 210)
    c.stroke()
  }
  return asTexture(c)
}
function notice() {
  const c = canvas(512, 256), r = rng(9)
  c.fillStyle = '#d8d4c2'
  c.fillRect(0, 0, 512, 256)
  c.fillStyle = '#0c5a3a'
  c.fillRect(0, 0, 512, 66)
  c.fillStyle = '#f2f0e4'
  c.font = 'bold 40px Barlow, sans-serif'
  c.fillText('MATCHBESUCHER', 24, 48)
  c.fillStyle = '#1b2420'
  c.font = 'bold 34px Barlow, sans-serif'
  c.fillText('FC St. Gallen – Gast', 24, 118)
  c.font = '26px Barlow, sans-serif'
  c.fillText('Hinfahrt gratis.', 24, 164)
  c.fillText('Rückfahrt nicht vorgesehen.', 24, 200)
  for (let i = 0; i < 90; i++) {
    c.fillStyle = r() < 0.7 ? '#4a3a2822' : '#20140c55'
    c.fillRect(r() * 512, r() * 256, 2 + r() * 40, 1 + r() * 3)
  }
  return asTexture(c)
}

// Somebody has sat here before, and more than once.
function scratches() {
  const c = canvas(512, 320), r = rng(19)
  c.lineCap = 'round'
  const line = (x, y, u, v, w = 3) => {
    c.strokeStyle = `rgba(214,222,212,${0.45 + 0.4 * r()})`
    c.lineWidth = w * (0.6 + 0.7 * r())
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo((x + u) / 2 + 4 * r() - 2, (y + v) / 2, u, v)
    c.stroke()
  }
  c.save()
  c.rotate(-0.035)
  c.strokeStyle = '#d6ded4c8'
  c.lineWidth = 3
  c.font = 'bold 62px Barlow, sans-serif'
  c.strokeText('SG/01 WAR HIER', 34, 96, 440)
  c.restore()
  for (let i = 0; i < 19; i++) {
    const x = 48 + i * 17 + Math.floor(i / 5) * 24
    if (i % 5 < 4) line(x, 150 + 8 * r(), x + 6 * r() - 3, 226 + 10 * r())
    else line(x - 76, 214, x - 6, 162)
  }
  for (let i = 0; i < 30; i++) {
    const x = r() * 512, y = r() * 320
    c.globalAlpha = 0.25
    line(x, y, x + 60 * r() - 30, y + 20 * r() - 10, 1.4)
  }
  return asTexture(c)
}

export function coachInterior() {
  const scene = new T.Scene()
  scene.background = new T.Color(0x04080c)
  const stage = group(scene)
  let built = null
  function build() {
    const root = group(scene)
    const dirt = textile(1911, true)
    const skin = matte(0x9aa39c, { map: dirt }), low = matte(0x5f6f69, { map: dirt }), dark = matte(0x14191b), rubber = matte(0x23282a, { map: dirt })
    const steel = matte(0x9ca3a3), rail = matte(0xb98a24, { emissive: 0x140d00 }), seat = matte(0xffffff, { map: moquette() }), shell = matte(0x4a5552, { map: dirt })
    const length = rear - front, mid = (rear + front) / 2
    const fixed = group(root)
    const box = (m, x, y, z, w, h, d) => mesh(fixed, new T.BoxGeometry(w, h, d), m, x, y, z)
    box(rubber, mid, -0.03, 0, length, 0.06, wall * 2)
    for (let x = front + 0.4; x < rear; x += 0.34) box(dark, x, 0.004, 0, 0.012, 0.01, 0.52)
    box(skin, mid, roof + 0.03, 0, length, 0.06, wall * 2)
    for (const s of [-1, 1]) {
      box(low, mid, sill / 2, s * wall, length, sill, 0.05)
      box(skin, mid, (roof + lintel) / 2, s * wall, length, roof - lintel, 0.05)
      // Sloping covers above the windows, with the last advertisements.
      const cove = box(skin, mid, roof - 0.12, s * (wall - 0.16), length, 0.03, 0.42)
      cove.rotation.x = s * 0.62
      box(steel, mid, sill + 0.012, s * (wall - 0.03), length, 0.022, 0.06)
      for (let x = front + 0.85; x < rear; x += 1.66) box(dark, x, (sill + lintel) / 2, s * wall, 0.085, lintel - sill, 0.07)
      // Hand rails below the ceiling
      const bar = mesh(fixed, new T.CylinderGeometry(0.016, 0.016, length - 2.2, 10).rotateZ(Math.PI / 2), rail, mid + 0.7, 1.95, s * 0.27)
      bar.castShadow = false
    }
    box(low, rear, 0.6, 0, 0.06, 1.2, wall * 2)
    box(skin, rear, roof - 0.12, 0, 0.06, 0.3, wall * 2)
    // Benches: two seats on both sides of the aisle, all facing the empty driver.
    for (const [j, x] of rows.entries())
      for (const z of [-0.93, -0.45, 0.45, 0.93]) {
        mesh(fixed, new T.BoxGeometry(0.43, 0.085, 0.44), seat, x - 0.03, 0.44, z)
        const back = mesh(fixed, new T.BoxGeometry(0.075, 0.66, 0.43), seat, x + 0.225, 0.79, z)
        back.rotation.z = -0.13
        const hull = mesh(fixed, new T.BoxGeometry(0.03, 0.7, 0.45), shell, x + 0.272, 0.79, z)
        hull.rotation.z = -0.13
        if (Math.abs(z) < 0.5) {
          mesh(fixed, new T.TorusGeometry(0.075, 0.012, 7, 14, Math.PI), rail, x + 0.31, 1.13, z + Math.sign(z) * -0.13)
          mesh(fixed, new T.CylinderGeometry(0.022, 0.03, 0.42, 8), steel, x, 0.21, z + Math.sign(z) * 0.23)
          if (j % 3 === 0) mesh(fixed, new T.CylinderGeometry(0.016, 0.016, roof - 1.05, 10), rail, x + 0.31, (roof + 1.05) / 2, z - Math.sign(z) * 0.17)
        }
      }
    const carved = mesh(root, new T.PlaneGeometry(0.37, 0.231), matte(0xffffff, { map: scratches(), transparent: true, depthWrite: false }), rows[5] + 0.3175, 0.985, 0.45)
    carved.rotation.set(0, Math.PI / 2, 0)
    carved.rotation.order = 'ZYX'
    carved.rotation.z = -0.13
    // The cab: half a wall, an empty seat, the wheel that turns by itself.
    box(shell, -4.98, 0.56, 0.66, 0.05, 1.12, 1.1)
    box(shell, -4.98, 1.75, 0.66, 0.04, 0.5, 1.1)
    box(dark, front + 0.32, 0.52, 0, 0.62, 1.02, wall * 2)
    box(shell, front + 0.45, 1.06, 0, 0.5, 0.06, wall * 2)
    mesh(fixed, new T.BoxGeometry(0.46, 0.1, 0.48), seat, front + 1.12, 0.55, 0.62)
    const rest = mesh(fixed, new T.BoxGeometry(0.09, 0.82, 0.48), seat, front + 1.37, 1.0, 0.62)
    rest.rotation.z = -0.1
    for (const s of [-1, 1]) box(dark, front, (roof + 1.05) / 2, s * (wall - 0.03), 0.07, roof - 1.05, 0.08)
    box(dark, front, roof - 0.13, 0, 0.09, 0.3, wall * 2)
    box(dark, front, 1.0, 0, 0.09, 0.12, wall * 2)
    // Beer cups, a scarf and a match programme on the floor.
    const r = rng(20)
    for (let i = 0; i < 34; i++) {
      const paper = mesh(fixed, new T.BoxGeometry(0.05 + 0.12 * r(), 0.003, 0.05 + 0.08 * r()), r() < 0.6 ? skin : low, front + 1.8 + r() * 9.2, 0.008, (r() - 0.5) * 2.1)
      paper.rotation.y = r() * 3
    }
    stitch(fixed)
    fixed.traverse((m) => (m.castShadow = m.receiveShadow = false))
    const wheel = group(root, front + 0.74, 1.08, 0.62)
    wheel.rotation.z = 0.95
    const spin = group(wheel)
    mesh(spin, new T.TorusGeometry(0.21, 0.016, 8, 26).rotateX(Math.PI / 2), dark)
    for (let i = 0; i < 3; i++) mesh(spin, new T.BoxGeometry(0.2, 0.014, 0.03), dark, 0.1 * Math.cos((i * 2.09)), 0, 0.1 * Math.sin(i * 2.09)).rotation.y = -i * 2.09
    // Straps swing with every bend.
    const straps = []
    for (let i = 0; i < 9; i++)
      for (const s of [-1, 1]) {
        const strap = group(root, front + 2.5 + i * 0.98 + (s > 0 ? 0.4 : 0), 1.94, s * 0.27)
        mesh(strap, new T.BoxGeometry(0.028, 0.17, 0.006), dark, 0, -0.085, 0)
        mesh(strap, new T.TorusGeometry(0.042, 0.007, 6, 14), rail, 0, -0.21, 0)
        straps.push(strap)
      }
    const cans = [0, 1, 2].map((i) => {
      const can = mesh(root, new T.CylinderGeometry(0.031, 0.031, 0.12, 12).rotateX(Math.PI / 2), matte([0x9c2b22, 0xb5b8b4, 0x1d6b45][i]), 0, 0.034, [-0.12, 0.09, 0.02][i])
      return can
    })
    // Ceiling lamps
    const lit = tint(0xdfeee6)
    const lamps = []
    for (let x = front + 1.7; x < rear; x += 2.15) lamps.push(mesh(root, new T.BoxGeometry(1.25, 0.02, 0.17), lit, x, roof - 0.012, 0))
    const board = diodes()
    mesh(root, new T.PlaneGeometry(1.25, 0.25), tint(0xffffff, board.map), -4.94, 1.99, -0.05).rotation.y = Math.PI / 2
    const plate = mesh(root, new T.PlaneGeometry(0.62, 0.31), matte(0xffffff, { map: notice() }), -4.95, 0.86, 0.66)
    plate.rotation.y = Math.PI / 2
    const dash = mesh(root, new T.PlaneGeometry(0.5, 0.12), tint(0x2f8f6c), front + 0.71, 1.0, 0.62)
    dash.rotation.set(0, Math.PI / 2, 0)
    // Outside. Two rows of houses, the road and everything that passes by.
    const glass = pane()
    glass.wrapS = T.RepeatWrapping
    glass.repeat.x = 7
    const layers = []
    for (const s of [-1, 1]) {
      const window = mesh(root, new T.PlaneGeometry(length, lintel - sill), tint(0xffffff, glass, { transparent: true, depthWrite: false }), mid, (sill + lintel) / 2, s * (wall - 0.012))
      window.rotation.y = s > 0 ? Math.PI : 0
      window.renderOrder = 4
      for (const [far, tall, base, lights, size, seed] of [[26, 0.62, -2.2, 0.05, 110, 31], [13, 0.72, -1.6, 0.022, 64, 12]]) {
        const map = skyline(seed + s, tall, lights)
        map.repeat.x = 1
        const high = far * 0.62
        const wide = mesh(root, new T.PlaneGeometry(size * 1.6, high), tint(0xffffff, map, { transparent: true, depthWrite: false }), 0, base + high / 2, s * far)
        wide.rotation.y = s > 0 ? Math.PI : 0
        wide.renderOrder = far > 20 ? -3 : -2
        map.repeat.x = (size * 1.6) / 70
        layers.push({ map, side: s, rate: 1 / 70, k: far > 20 ? 0.75 : 1 })
      }
    }
    const asphalt = road()
    asphalt.repeat.set(12, 1)
    const street = mesh(root, new T.PlaneGeometry(90, 9).rotateX(-Math.PI / 2), tint(0xffffff, asphalt), -12, -1.05, 0.9)
    // Headlights on the road ahead
    const spot = canvas(256, 128), g = spot.createRadialGradient(210, 64, 6, 150, 64, 120)
    g.addColorStop(0, '#ffe9c0ee')
    g.addColorStop(0.35, '#e6c98a66')
    g.addColorStop(1, '#00000000')
    spot.fillStyle = g
    spot.fillRect(0, 0, 256, 128)
    const beam = mesh(root, new T.PlaneGeometry(17, 5).rotateX(-Math.PI / 2), glow(0xffffff, asTexture(spot), 0.75), front - 9, -1.03, 0.3)
    beam.renderOrder = -1
    // Street lamps, each with a halo and a light of its own that sweeps through the bus.
    const halo = canvas(64), hg = halo.createRadialGradient(32, 32, 0, 32, 32, 32)
    hg.addColorStop(0, '#ffe0a8ff')
    hg.addColorStop(0.2, '#ffb35a88')
    hg.addColorStop(1, '#ff9a3000')
    halo.fillStyle = hg
    halo.fillRect(0, 0, 64, 64)
    const flare = asTexture(halo)
    const posts = [0, 1, 2, 3].map((i) => {
      const side = i % 2 ? 1 : -1
      const post = group(root, 0, 0, side * 5.2)
      mesh(post, new T.CylinderGeometry(0.05, 0.07, 6.4, 8), tint(0x0b1013), 0, 1.6, 0)
      const s = new T.Sprite(glow(0xffffff, flare))
      s.scale.setScalar(2.6)
      s.position.y = 4.7
      post.add(s)
      return post
    })
    const sweep = new T.PointLight(0xffb468, 0, 13, 1.3)
    const sky = new T.HemisphereLight(0x9fb9c4, 0x20211c, 0.5)
    const tubes = [-3.6, 0.3, 3.7].map((x) => {
      const l = new T.PointLight(0xdff2ea, 0, 7, 1.4)
      l.position.set(x, 1.95, 0)
      return l
    })
    const console = new T.PointLight(0x4fe0a4, 0.7, 2.4, 1.5)
    console.position.set(front + 0.85, 1.2, 0.5)
    root.add(sweep, sky, ...tubes, console)
    return { spin, straps, cans, lit, board, layers, asphalt, posts, sweep, sky, tubes, dash }
  }
  function render(renderer, camera, player, t) {
    const { base, ride } = player.coach
    built ||= build()
    stage.position.set(-base.x, -base.y, -base.z)
    const { spin, straps, cans, lit, board, layers, asphalt, posts, sweep, sky, tubes, dash } = built
    // It rolls to a halt at the end.
    const end = ride.length - 1.6, age = ride.age
    const travelled = speed * (age < end ? age : end + (age - end) * (1 - clamp((age - end) / 3.2, 0, 0.5)))
    for (const l of layers) l.map.offset.x = l.side * travelled * l.rate * l.k
    asphalt.offset.x = -travelled * (12 / 90)
    let nearest = 99, at = 0, side = 1
    posts.forEach((p, i) => {
      const gap = 46, x = ((travelled + i * gap * 0.5) % (gap * 2)) - gap
      p.position.x = x
      if (Math.abs(x) < nearest) {
        nearest = Math.abs(x)
        at = x
        side = i % 2 ? 1 : -1
      }
    })
    sweep.position.set(at, 2.6, side * 3)
    sweep.intensity = 13 * (1 - clamp((nearest - 3) / 9, 0, 1))
    // Worn tubes: the light trembles even on a good day.
    const on = ride.power, hum = 1 - 0.1 * Math.max(0, Math.sin(t * 37)) * (Math.sin(t * 1.9) > 0.55 ? 1 : 0.15)
    lit.color.setRGB(0.02 + 0.8 * on * hum, 0.03 + 0.88 * on * hum, 0.03 + 0.84 * on * hum)
    sky.intensity = 0.13 + 0.5 * on * hum
    for (const l of tubes) l.intensity = 4.6 * on * hum
    dash.material.color.setHex(Math.sin(t * 5) > 0.7 ? 0x8f5a2f : 0x2f8f6c)
    const names = ride.story ? ['NÄCHSTER HALT', 'SHOPPING ARENA', 'BITTE SITZEN', 'SHOPPING ARENA'] : ['NÄCHSTER HALT', ride.to ? 'SHOPPING ARENA' : 'GBS']
    board.show(ride.face && ride.story ? 'SG-01' : names[Math.floor(age / 2.3) % names.length])
    const bend = Math.sin(age * 0.55) * 0.7 + Math.sin(age * 1.3) * 0.3
    spin.rotation.y = bend * 0.9
    straps.forEach((s, i) => s.rotation.set(0.16 * bend + 0.05 * Math.sin(t * 5.3 + i), 0, 0.05 * Math.sin(t * 4.1 + i * 2)))
    cans.forEach((can, i) => {
      const x = -1.4 + i * 1.7 + (1.1 - i * 0.2) * Math.sin(age * (0.5 + 0.09 * i) + i * 2)
      can.rotation.z = -x / 0.031
      can.position.x = x
    })
    renderer.render(scene, camera)
  }
  return { render, scene, stage }
}
