import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { pod } from './awakening.js'
import { asTexture, canvas, group, mesh, box, matte, rng, tube, vec } from './utils.js'

const lit = (color, map = null) => new T.MeshBasicMaterial({ color, map })
const panel = (g, m, x, y, z, w, h, angle = 0) => {
  const p = mesh(g, new T.PlaneGeometry(w, h), m, x, y, z)
  p.rotation.y = angle
  p.castShadow = false
  return p
}
function display(vitals) {
  const ctx = canvas(320, 640)
  ctx.fillStyle = '#06151d'
  ctx.fillRect(0, 0, 320, 640)
  const ink = '#abf4fc',
    gold = '#ffc380'
  function text(t, y, size, color = ink) {
    ctx.fillStyle = color
    ctx.font = 'bold ' + size + 'px monospace'
    ctx.fillText(t, 24, y)
  }
  text(vitals ? 'VITALWERTE' : 'SYSTEM', 58, 31)
  text(vitals ? '072' : 'SG·01', 192, 94)
  text(vitals ? 'PULS  /  MIN' : 'ISOLATION', 240, 25)
  ctx.strokeStyle = ink
  ctx.lineWidth = 5
  ctx.beginPath()
  for (let i = 0; i < 270; i++) {
    const u = i % 105
    const delta = vitals
      ? u < 30
        ? 0
        : u < 36
          ? -10
          : u < 42
            ? 22
            : u < 48
              ? -54
              : u < 54
                ? 22
                : u < 64
                  ? 0
                  : u < 89
                    ? -10 * Math.sin((u - 64) * 0.126)
                    : 0
      : 9 * Math.sin(0.084 * i)
    ctx.lineTo(25 + i, 345 + delta)
  }
  ctx.stroke()
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 4 ? '#428197' : ink
    ctx.fillRect(25 + i * 11, 430, 4, i % 4 ? 10 : 20)
  }
  text(vitals ? 'O₂   98 %' : 'NETZWERK', 528, 37)
  text(vitals ? 'STABIL' : 'OFFLINE', 596, 42, vitals ? ink : gold)
  return lit(0xffffff, asTexture(ctx))
}
function windowFilm() {
  const ctx = canvas(768, 1152),
    r = rng(945)
  const grad = ctx.createRadialGradient(384, 463, 80, 384, 463, 657)
  grad.addColorStop(0, '#86bbca09')
  grad.addColorStop(0.52, '#94c4cb1d')
  grad.addColorStop(1, '#bae1e4a2')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 768, 1152)
  for (let i = 0; i < 2500; i++) {
    const x = r() * 768,
      y = r() * 1152,
      w = 0.4 + 2.3 * r() ** 3
    ctx.fillStyle = '#0e263147'
    ctx.beginPath()
    ctx.ellipse(x, y, w, w * 1.52, 0, 0, 2 * Math.PI)
    ctx.fill()
    ctx.fillStyle = '#d4faff75'
    ctx.fillRect(x - w * 0.6, y + w * 0.43, w * 1.1, w * 0.54)
    if (w > 2.55) {
      ctx.fillStyle = '#c3e6ea17'
      ctx.fillRect(x, y - 78, w * 0.8, 75)
    }
  }
  return new T.MeshBasicMaterial({
    map: asTexture(ctx),
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  })
}
export function capsule(scene, base, story) {
  const root = group(scene, pod.x, base, pod.z)
  root.rotation.y = -pod.yaw
  const ceramic = matte(0xadbac0),
    rim = matte(0x536876),
    dark = matte(0x16232c),
    seal = matte(0x080e14)
  const blue = lit(0xbefaff),
    cyan = lit(0x4acddc),
    amber = lit(0xffad51)
  function shell(parent, m, x, y, z, w, h, d, r) {
    return mesh(parent, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)
  }
  // Plinth, grooved entry ramp and suspended ceiling.
  shell(root, dark, 0, -0.038, 0, 2.14, 0.34, 2.03, 0.12)
  box(root, rim, 0, 0.134, 0, 1.55, 0.012, 1.93)
  for (let i = -10; i <= 10; i++) box(root, seal, i * 0.069, 0.143, 0, 0.031, 0.008, 1.83)
  const ramp = group(root, 0, 0.03, -1.28)
  ramp.rotation.x = -Math.atan2(0.135, 0.62)
  shell(ramp, rim, 0, 0, 0, 1.53, 0.078, 0.68, 0.028)
  for (let i = -3; i <= 3; i++) box(ramp, dark, 0, 0.04, 0.072 * i, 1.44, 0.009, 0.032)
  shell(root, ceramic, 0, 2.74, 0, 2.14, 0.38, 2.09, 0.155)
  shell(root, dark, 0, 2.565, 0, 1.72, 0.113, 1.9, 0.05)
  shell(root, blue, 0, 2.507, 0.09, 0.63, 0.015, 0.81, 0.007)
  shell(root, ceramic, 0, 1.38, 0.835, 2.04, 2.66, 0.45, 0.204)
  shell(root, seal, 0, 1.35, 0.619, 1.36, 2.29, 0.155, 0.075)
  for (let i = 0; i < 6; i++) shell(root, dark, 0, 0.54 + 0.288 * i, 0.53, 0.64, 0.281, 0.153, 0.058)
  shell(root, rim, 0, 2.22, 0.485, 0.49, 0.29, 0.23, 0.095)
  const hatch = group(root, 0, 2.515, -1)
  const glass = panel(hatch, windowFilm(), 0, -1.165, 0, 1.59, 2.33)
  glass.renderOrder = 6
  const id = canvas(768, 160)
  id.fillStyle = '#101b24'
  id.fillRect(0, 0, 768, 160)
  id.fillStyle = '#e7f3ed'
  id.font = 'bold 86px monospace'
  id.fillText('SG  /  01', 40, 110)
  for (let j = 0; j < 26; j++) id.fillRect(550 + j * 7, 48, 2 + (j % 4), 64)
  const tag = lit(0xffffff, asTexture(id))
  panel(root, tag, 0, 2.71, -1.049, 0.76, 0.158, Math.PI)
  panel(root, tag, 0, 1.62, 1.065, 0.94, 0.196)
  panel(hatch, tag, 0, -2.135, 0.035, 0.6, 0.125)
  for (const side of [-1, 1]) {
    const half = group(root)
    half.scale.x = side
    shell(half, dark, 0.904, 1.33, -0.007, 0.323, 2.52, 1.94, 0.113)
    shell(half, ceramic, 1.005, 1.36, -0.03, 0.221, 2.47, 1.6, 0.105)
    for (const z of [-0.71, 0.42]) {
      shell(half, rim, 0.792, 1.35, z, 0.197, 2.4, 0.146, 0.063)
      box(half, blue, 0.689, 1.43, z, 0.012, 1.9, 0.034)
      box(half, dark, 1.113, 1.39, z, 0.023, 2.14, 0.077)
      box(half, cyan, 1.127, 1.54, z, 0.008, 1.37, 0.032)
    }
    for (const y of [0.25, 2.46]) {
      shell(half, rim, 0.925, y, -0.92, 0.293, 0.255, 0.252, 0.045)
      box(half, amber, 0.928, y, -1.049, 0.166, 0.033, 0.01)
    }
    for (let i = 0; i < 14; i++) box(half, seal, 0.733, 0.49 + i * 0.032, -0.412, 0.044, 0.017, 0.357)
    for (let i = 0; i < 9; i++) box(half, dark, 1.112, 0.55 + i * 0.052, -0.14, 0.021, 0.026, 0.648)
    for (const y of [1.04, 1.96]) {
      tube(half, rim, vec(0.737, y, -0.13), vec(0.588, y, -0.13), 0.034)
    }
    tube(half, dark, vec(0.59, 1.04, -0.13), vec(0.59, 1.96, -0.13), 0.036)
    // Inward angled instrument displays, with a raised gasket and indicator tabs.
    const instrument = group(root, side * 0.671, 1.56, -0.723)
    instrument.rotation.y = -side * 0.73
    shell(instrument, seal, 0, 0, 0, 0.251, 0.504, 0.112, 0.033)
    panel(instrument, display(side === 1), 0, 0, 0.057, 0.198, 0.396)
    for (let i = -1; i < 2; i++)
      box(instrument, i === 1 ? amber : cyan, i * 0.059, -0.219, 0.057, 0.042, 0.008, 0.006)
    for (const y of [0.915, 2.06]) box(half, cyan, 0.759, y, -0.889, 0.027, 0.322, 0.022)
    // Two hinge arms sweep outwards with the full-height glazed hatch.
    box(hatch, seal, side * 0.782, -1.17, 0, 0.072, 2.37, 0.102)
    box(hatch, blue, side * 0.743, -1.17, 0.028, 0.013, 2.27, 0.035)
    box(hatch, cyan, side * 0.782, -1.13, -0.055, 0.025, 1.66, 0.012)
    tube(root, rim, vec(side * 0.709, 2.515, -1), vec(side * 0.972, 2.515, -1), 0.112, 0.112, 24)
    for (const y of [-0.28, -2.068]) {
      box(hatch, rim, side * 0.667, y, 0.006, 0.291, 0.086, 0.088).rotation.z = side * (y > -1 ? 0.78 : -0.78)
    }
    for (let i = 0; i < 17; i++)
      box(
        hatch,
        i % 4 ? cyan : blue,
        side * 0.715,
        -0.835 - i * 0.038,
        0.011,
        i % 4 ? 0.02 : 0.048,
        0.004,
        0.005,
      )
  }
  for (const y of [-0.037, -2.32]) {
    box(hatch, dark, 0, y, 0, 1.58, 0.092, 0.119)
    box(hatch, cyan, 0, y, 0.062, 1.37, 0.011, 0.005)
  }
  const lamp = new T.PointLight(0x8ee8ff, 1.55, 4.8, 2)
  lamp.position.set(0, 2.29, -0.43)
  root.add(lamp)
  return (p) => {
    root.visible = Math.hypot(p.x - pod.x, p.z - pod.z) < 146
    if (!root.visible) return
    hatch.rotation.x = story.hatch * 1.73
    lamp.intensity = (1.05 + story.wake * 0.63) * (1 + story.hatch * 0.72)
  }
}
