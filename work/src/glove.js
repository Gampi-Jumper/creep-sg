import * as T from 'three'
import { group, ball, vec, mix, clamp } from './utils.js'
import { cloth, cord, form, stitch, textile } from './tailor.js'

// The glove is articulated around the actual handle. A separate forearm
// connects its moving cuff to the lower edge of the first-person camera.
export function glove(layer, hand) {
  const fabric = textile(990, false)
  const leather = cloth(0x533e31, fabric),
    seam = cloth(0xb29268, fabric)
  const pad = cloth(0x312b28, fabric),
    wool = cloth(0x27333d, fabric),
    canvas = cloth(0x405064, fabric)
  const knuckle = cloth(0x63534a, fabric)
  form(
    hand,
    leather,
    [
      [-0.068, 0.021, 0.023, 0.017],
      [-0.045, 0.035, 0.036, 0.012],
      [-0.021, 0.034, 0.038, 0.008],
      [0.008, 0.032, 0.035, 0.004],
      [0.036, 0.031, 0.033, 0.008],
      [0.052, 0.023, 0.026, 0.012],
      [0.058, 0.012, 0.013, 0.007],
    ],
    0.026,
    0,
    0,
    0.001,
  )
  for (let i = 0; i < 4; i++) {
    const y = 0.035 - i * 0.024
    const radius = 0.0129 - 0.00055 * i
    const dx = i * 0.0017
    const line = [
      [0.036, y - 0.006, 0.025],
      [0.018, y, 0.032],
      [-0.014 + dx, y + 0.001, 0.026],
      [-0.026 + dx, y + 0.002, 0.009],
      [-0.021, y + 0.001, -0.015],
      [-0.006, y - 0.002, -0.025],
    ]
    cord(hand, leather, line, radius, 24, 12)
    ball(hand, knuckle, 0.012, y, 0.033, 0.018, radius * 0.89, 0.011).rotation.z = -0.13
    ball(hand, leather, -0.007, y - 0.002, -0.023, radius, radius, radius)
    cord(
      hand,
      pad,
      [
        [0.019, y + 0.008, 0.038],
        [0.008, y + 0.009, 0.041],
        [-0.006, y + 0.01, 0.035],
        [-0.022 + dx, y + 0.011, 0.025],
      ],
      0.0015,
    )
    cord(
      hand,
      seam,
      [
        [0.02, y - 0.008, 0.039],
        [0.008, y - 0.008, 0.04],
        [-0.012 + dx, y - 0.007, 0.035],
        [-0.027 + dx, y - 0.006, 0.024],
      ],
      0.00072,
      12,
      4,
    )
    for (const j of [-1, 1])
      cord(
        hand,
        pad,
        [
          [-0.014 + dx + j * 0.002, y - 0.007, 0.035],
          [-0.014 + dx + j * 0.002, y, 0.038],
          [-0.014 + dx + j * 0.002, y + 0.007, 0.035],
        ],
        0.00085,
        6,
        4,
      )
  }
  // Thumb crosses the index finger, with a reinforced edge and double seam.
  ball(hand, leather, 0.04, 0.004, 0.037, 0.024, 0.044, 0.026).rotation.z = -0.41
  cord(
    hand,
    leather,
    [
      [0.049, -0.001, 0.029],
      [0.039, 0.024, 0.043],
      [0.017, 0.047, 0.048],
      [-0.004, 0.052, 0.036],
      [-0.016, 0.048, 0.025],
    ],
    0.0168,
    24,
    14,
  )
  ball(hand, leather, -0.014, 0.048, 0.026, 0.017, 0.016, 0.017)
  ball(hand, pad, 0.022, 0.038, 0.056, 0.012, 0.021, 0.007).rotation.z = 0.96
  cord(
    hand,
    seam,
    [
      [0.052, 0.014, 0.051],
      [0.04, 0.039, 0.054],
      [0.018, 0.054, 0.06],
      [0.003, 0.062, 0.049],
      [-0.015, 0.059, 0.036],
    ],
    0.00091,
  )
  cord(
    hand,
    pad,
    [
      [0.06, -0.037, 0.029],
      [0.062, -0.017, 0.045],
      [0.055, 0.003, 0.052],
      [0.048, 0.015, 0.059],
    ],
    0.0022,
  )
  stitch(hand)

  const sleeve = group(layer)
  form(
    sleeve,
    canvas,
    [
      [-1, 0.092, 0.093],
      [-0.72, 0.084, 0.082],
      [-0.5, 0.078, 0.076],
      [-0.4, 0.07, 0.069],
      [-0.355, 0.077, 0.079],
      [-0.29, 0.069, 0.068],
      [-0.226, 0.075, 0.069],
      [-0.187, 0.069, 0.068],
      [-0.155, 0.055, 0.052],
    ],
    0,
    0,
    0,
    0.003,
  )
  form(
    sleeve,
    wool,
    [
      [-0.22, 0.055, 0.056],
      [-0.17, 0.056, 0.055],
      [-0.08, 0.051, 0.052],
      [-0.05, 0.049, 0.047],
    ],
    0,
    0,
    0,
    0.0018,
  )
  form(sleeve, pad, [
    [-0.123, 0.056, 0.055],
    [-0.11, 0.057, 0.055],
    [-0.036, 0.052, 0.053],
    [-0.021, 0.046, 0.046],
    [0, 0.044, 0.042],
  ])
  for (const y of [-0.104, -0.046]) {
    const path = Array.from({ length: 29 }, (_, i) => [
      Math.cos((i * Math.PI) / 14) * 0.054,
      y,
      Math.sin((i * Math.PI) / 14) * 0.055,
    ])
    cord(sleeve, leather, path, 0.0017, 32)
  }
  stitch(sleeve)
  const down = vec(0, -1, 0),
    axis = vec()
  // The sleeve carries the battery of the hammer.
  return Object.assign(function fitArm(narrow) {
    sleeve.position.set(0.045, -0.037, 0.021).applyQuaternion(hand.quaternion).add(hand.position)
    axis.set(0.34 * narrow, -0.395, -0.035).sub(sleeve.position)
    sleeve.scale.y = axis.length()
    sleeve.quaternion.setFromUnitVectors(down, axis.normalize())
  }, { sleeve })
}

// Pose keys: seconds, local hand displacement and wrist rotations.
// The tip crosses the view at the same instant as the simulation's contact.
const blows = [
  [0, 0, 0, 0, 0, 0, 0],
  [0.13, 0.082, 0.026, 0.043, 0.34, -0.41, -0.33],
  [0.19, 0.074, 0.035, -0.027, 0.044, -0.26, -0.23],
  [0.27, -0.103, 0.044, -0.126, -0.48, 0.12, 0.445],
  [0.37, -0.312, -0.013, -0.052, -0.46, 0.56, 1.56],
  [0.49, -0.252, -0.054, 0.007, -0.25, 0.42, 1.31],
  [0.63, -0.044, -0.03, 0.018, 0.044, 0.071, 0.21],
  [0.72, 0, 0, 0, 0, 0, 0],
]
// The bat lies across the view, tip to the left. A blocked hit pushes it back.
export function guardPose(hand, raise, jolt, narrow, reduced) {
  if (!raise) return
  const t = raise * raise * (3 - 2 * raise)
  const kick = reduced ? jolt * 0.3 : jolt * jolt
  hand.position.x = mix(hand.position.x, 0.27 * narrow, t)
  hand.position.y = mix(hand.position.y, -0.235 - 0.025 * kick, t)
  hand.position.z = mix(hand.position.z, -0.67 + 0.09 * kick, t)
  hand.rotation.x = mix(hand.rotation.x, -0.3 + 0.16 * kick, t)
  hand.rotation.y = mix(hand.rotation.y, 0.12, t)
  hand.rotation.z = mix(hand.rotation.z, 1.31 - 0.12 * kick, t)
}
// The suitcase swings heavily from far back on the right, meets its target close in
// front at the contact frame, then goes through to the left. Keys for 1.5 s.
const sweep = [
  [0, 0, 0, 0, 0, 0, 0],
  [0.22, 0.07, 0.03, 0.05, 0.8, -0.5, 0.15],
  [0.43, 0.12, 0.07, 0.04, 1.65, -1.05, 0.3],
  [0.54, 0.06, 0.08, -0.2, 2, -0.62, 0.36],
  [0.62, -0.13, 0.08, -0.42, 2.1, 0.06, 0.395],
  [0.74, -0.4, 0.02, -0.4, 2.05, 0.75, 0.4],
  [0.92, -0.55, -0.05, -0.22, 1.8, 1.2, 0.3],
  [1.2, -0.27, -0.15, 0.04, 0.65, 0.45, 0.1],
  [1.5, 0, 0, 0, 0, 0, 0],
]
// Metres the head goes along with that blow.
const full = 1.5
const step = [[0, 0], [0.43, -0.07], [0.62, 0.11], [0.8, 0.1], [1.3, 0], [full, 0]]
export function lunge(swing, length = full) {
  const time = (swing * full) / length
  const i = step.findIndex(([at]) => at >= time)
  if (i < 1) return 0
  const [[a, from], [b, to]] = [step[i - 1], step[i]], t = (time - a) / (b - a)
  return mix(from, to, t * t * (3 - 2 * t))
}
export const sweepPose = (hand, swing, length, narrow, reduced) => swingPose(hand, (swing * full) / length, narrow, reduced, sweep)
// The long ruler goes out on a stretched arm, farthest at the contact frame.
export function thrust(hand, swing, { time, contact }, reduced) {
  if (!swing) return
  const k = swing < contact ? swing / contact : Math.max(0, 1 - (swing - contact) / (time - contact))
  hand.position.z -= (reduced ? 0.08 : 0.24) * k * k * (3 - 2 * k)
}
export function swingPose(hand, time, narrow, reduced, poses = blows) {
  if (!time) return
  const i = poses.findIndex((row) => row[0] >= time)
  if (i < 1) return
  const a = poses[i - 1],
    b = poses[i],
    before = poses[Math.max(0, i - 2)],
    after = poses[Math.min(poses.length - 1, i + 1)]
  const t = clamp((time - a[0]) / (b[0] - a[0]), 0, 1)
  function value(k) {
    const lo = 0.5 * (b[k] - before[k]),
      hi = 0.5 * (after[k] - a[k])
    const amount = mix(a[k], b[k], t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * lo - t * hi)
    return amount * (reduced ? 0.36 : 1)
  }
  hand.position.x += value(1) * narrow
  hand.position.y += value(2)
  hand.position.z += value(3)
  hand.rotation.x += value(4)
  hand.rotation.y += value(5) * narrow
  hand.rotation.z += value(6) * narrow
}
