import * as T from 'three'
import { asTexture, ball, canvas, group, mesh, rng } from './utils.js'
import { cord } from './tailor.js'
import { megaphoneModel } from './megaphone.js'

// What the visitors of the match wear: scarves in the colours of the club, the drum of the
// Capo, the gloves of the keeper. Everything hangs on the bones of infectedModels.js.
const { PI, cos, sin } = Math
const cloth = (color, more = {}) => new T.MeshLambertMaterial({ color, ...more })

function knit(kind) {
  const c = canvas(512, 64), r = rng(53 + kind)
  c.fillStyle = kind === 1 ? '#0d6b43' : '#d9d6c6'
  c.fillRect(0, 0, 512, 64)
  if (kind === 1) {
    c.fillStyle = '#e2dfcf'
    c.font = 'bold 44px Barlow, sans-serif'
    c.textBaseline = 'middle'
    for (const x of [8, 264]) c.fillText('ST. GALLEN', x, 35, 236)
  } else {
    c.fillStyle = '#0d6b43'
    const w = kind ? 21 : 43
    for (let x = 0; x < 512; x += w * 2) c.fillRect(x, 0, w, 64)
  }
  for (let y = 0; y < 64; y += 3) {
    c.fillStyle = '#00000024'
    c.fillRect(0, y, 512, 1)
  }
  // Mud, beer and worse
  for (let i = 0; i < 26; i++) {
    const x = r() * 512, y = r() * 64, s = 6 + 26 * r()
    const g = c.createRadialGradient(x, y, 0, x, y, s)
    g.addColorStop(0, r() < 0.4 ? '#3f0c0ab8' : '#2c2113a0')
    g.addColorStop(1, '#2c211300')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 64)
  }
  const map = asTexture(c)
  map.wrapS = T.RepeatWrapping
  return map
}
let knits = null, loop = null, ends = null
// Every scene has its own wool: outside the fog is part of the material.
export function wardrobe(prepare) {
  let wools = null
  return ({ chest }, id) => {
  knits ||= [0, 1, 2].map(knit)
  wools ||= knits.map((map) => {
    const wool = cloth(0xffffff, { map, emissive: 0x2b2e2b, emissiveMap: map })
    wool.onBeforeCompile = prepare
    return wool
  })
  if (!loop) {
    loop = new T.TorusGeometry(0.108, 0.037, 9, 26).rotateX(PI / 2)
    // Higher in the neck than on the breast
    const { position } = loop.attributes
    for (let i = 0; i < position.count; i++) position.setXYZ(i, position.getX(i) * 1.04, position.getY(i) * 1.35 - position.getZ(i) * 0.42, position.getZ(i) * 0.96)
    loop.computeVertexNormals()
    ends = [0.36, 0.27].map((long, i) => {
      const g = new T.BoxGeometry(0.076, long, 0.017, 1, 5, 1)
      const p = g.attributes.position, uv = g.attributes.uv
      for (let k = 0; k < p.count; k++) {
        const down = 0.5 - p.getY(k) / long
        uv.setXY(k, down * 0.55 + i * 0.3, p.getX(k) / 0.076 + 0.5)
        p.setZ(k, p.getZ(k) + 0.014 * sin(down * 5 + i))
      }
      g.computeVertexNormals()
      return g
    })
  }
  const wool = wools[id % 3], root = group(chest)
  mesh(root, loop, wool, 0, 0.497, 0.03)
  const a = mesh(root, ends[0], wool, -0.048, 0.275, 0.176), b = mesh(root, ends[1], wool, 0.052, 0.317, 0.183)
  a.rotation.set(0.05, -0.1, 0.05)
  b.rotation.set(0.04, 0.12, -0.07)
  root.traverse((m) => (m.castShadow = false))
  return root
  }
}

// The leader of the choir: half a head taller, a drum on the belly, his own megaphone.
export function capo(model) {
  const { chest, pelvis, skull, arms, root, wear } = model
  model.scale = 1.19
  root.scale.setScalar(1.19)
  wear.coat.color.setHex(0x2d3a33)
  wear.pants.color.setHex(0x202527)
  const green = cloth(0x0d5f3b, { emissive: 0x03110a }), bone = cloth(0xc9c1a6, { emissive: 0x15130d }), iron = cloth(0x70787a), dark = cloth(0x181b1c)
  const drum = (model.drum = group(pelvis, 0, 0.13, 0.36))
  drum.rotation.x = 0.3
  mesh(drum, new T.CylinderGeometry(0.255, 0.255, 0.27, 30, 1, true), green)
  for (const s of [-1, 1]) {
    mesh(drum, new T.CircleGeometry(0.247, 30).rotateX((-s * PI) / 2), bone, 0, s * 0.128, 0)
    mesh(drum, new T.TorusGeometry(0.254, 0.013, 7, 32).rotateX(PI / 2), iron, 0, s * 0.128, 0)
  }
  for (let i = 0; i < 9; i++) {
    const w = (i / 9) * 2 * PI
    if (sin(w) > 0.7) continue
    mesh(drum, new T.CylinderGeometry(0.0065, 0.0065, 0.26, 6), iron, 0.262 * cos(w), 0, 0.262 * sin(w))
  }
  const logo = canvas(256, 128)
  logo.fillStyle = '#e4dfca'
  logo.font = 'bold 74px Barlow, sans-serif'
  logo.textAlign = 'center'
  logo.fillText('LAUTER', 128, 88, 240)
  const print = mesh(drum, new T.CylinderGeometry(0.2575, 0.2575, 0.2, 14, 1, true, -0.62, 1.24), new T.MeshLambertMaterial({ map: asTexture(logo), transparent: true, emissive: 0x181610, depthWrite: false }))
  print.castShadow = false
  // Its strap over the shoulders
  for (const s of [-1, 1]) cord(chest, dark, [[s * 0.12, 0.03, 0.2], [s * 0.15, 0.3, 0.17], [s * 0.13, 0.49, 0.03], [s * 0.05, 0.4, -0.16]], 0.017)
  const stick = group(arms[0].hand, 0.004, -0.1, 0.02)
  stick.rotation.x = -1.35
  mesh(stick, new T.CylinderGeometry(0.011, 0.013, 0.34, 9), bone, 0, -0.12, 0)
  ball(stick, dark, 0, -0.3, 0, 0.042)
  const trumpet = (model.trumpet = megaphoneModel())
  // In front of the mouth as soon as the arm is bent, see „breathe“ in infectedMotion.js.
  arms[1].hand.add(trumpet)
  trumpet.position.set(0.034, -0.173, 0.078)
  trumpet.quaternion.set(0.238, 0.556, -0.669, -0.433)
  trumpet.scale.setScalar(0.92)
  // A bucket hat, drawn down over the forehead
  mesh(skull, new T.LatheGeometry([[0.001, 0.128], [0.074, 0.124], [0.101, 0.108], [0.112, 0.055], [0.117, 0.05], [0.158, 0.021], [0.156, 0.016], [0.113, 0.042]].map(([r, y]) => new T.Vector2(r, y)), 26), cloth(0x0c4b31, { side: T.DoubleSide }), 0, 0.012, -0.004).scale.set(0.93, 1, 1.08)
  return model
}

export function keeper(model) {
  const { chest, arms, skull, wear } = model
  wear.coat.color.setHex(0xc2ad24)
  wear.cuff.color.setHex(0x1b1f1f)
  wear.pants.color.setHex(0x1c2221)
  const c = canvas(128)
  c.fillStyle = '#15181a'
  c.font = 'bold 118px Barlow, sans-serif'
  c.textAlign = 'center'
  c.fillText('12', 64, 106)
  const number = mesh(chest, new T.PlaneGeometry(0.25, 0.25), new T.MeshLambertMaterial({ map: asTexture(c), transparent: true, depthWrite: false }), 0, 0.27, -0.152)
  number.rotation.y = PI
  number.castShadow = false
  const foam = cloth(0xdfe3da, { emissive: 0x14171a }), palm = cloth(0x1e6d49)
  for (const { s, hand } of arms) {
    ball(hand, foam, -s * 0.004, -0.09, 0, 0.042, 0.075, 0.069)
    for (let i = 0; i < 4; i++) ball(hand, i % 2 ? palm : foam, -s * 0.012, -0.168 + Math.abs(i - 1.5) * 0.008, (i - 1.5) * 0.034, 0.026, 0.052, 0.019)
    ball(hand, palm, -s * 0.024, -0.075, 0.074, 0.024, 0.045, 0.022).rotation.x = -0.7
  }
  mesh(skull, new T.SphereGeometry(0.108, 20, 10, 0, 2 * PI, 0, PI / 2), palm, 0, 0.042, -0.006).scale.set(0.95, 0.88, 1.09)
  const peak = mesh(skull, new T.CylinderGeometry(0.083, 0.083, 0.009, 20, 1, false, -PI / 2, PI), palm, 0, 0.055, 0.076)
  peak.rotation.x = 0.16
  return model
}

// The other team. They have been wearing the same shirts since the last away match.
export function visitor(model, number) {
  const { chest, wear } = model
  wear.coat.color.setHex(0xcf2428)
  wear.cuff.color.setHex(0x9a7a68)
  wear.pants.color.setHex(0x23201f)
  wear.coat.emissive?.setHex(0x47070a)
  for (const [text, size, y, z, turn] of [[number, 0.31, 0.27, -0.155, PI], [number, 0.12, 0.33, 0.187, 0]]) {
    const c = canvas(128), r = rng(number * 7 + 1)
    c.fillStyle = '#e8e1cf'
    c.font = 'bold 112px Barlow, sans-serif'
    c.textAlign = 'center'
    c.fillText(text, 64, 104, 124)
    // Rubbed off, and not only by the washing
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 90; i++) c.fillRect(r() * 128, r() * 128, 2 + 9 * r(), 1 + 3 * r())
    const print = mesh(chest, new T.PlaneGeometry(size, size), new T.MeshLambertMaterial({ map: asTexture(c), transparent: true, depthWrite: false, emissive: 0x6a6455 }), 0, y, z)
    print.rotation.y = turn
    print.castShadow = false
  }
  return model
}

// Nothing to be seen of the face but what the lamp of the camera finds.
export function hood({ skull, chest }) {
  const black = cloth(0x14181a, { side: T.DoubleSide })
  const cap = mesh(skull, new T.SphereGeometry(0.15, 24, 18, 0, 2 * PI, 0, 2.25), black, 0, 0.004, -0.028)
  cap.scale.set(0.93, 1.12, 1.05)
  cap.rotation.x = -0.72
  ball(skull, cloth(0x050607), 0, -0.02, 0.03, 0.086, 0.12, 0.094)
  mesh(chest, new T.CylinderGeometry(0.21, 0.27, 0.86, 20, 1, true), black, 0, -0.16, 0)
  for (const s of [-1, 1]) {
    const eye = ball(skull, new T.MeshBasicMaterial({ color: 0xffffff }), s * 0.034, 0.004, 0.121, 0.0095, 0.0065, 0.004)
    eye.castShadow = false
  }
}
