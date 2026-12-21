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

// Pose keys: seconds, local hand displacement and wrist rotations. Each stroke has
// its own scale. hit is the contact frame, where the simulation counts the blow.
const swipe = { hit: 0.27, end: 0.72, keys: [
  [0, 0, 0, 0, 0, 0, 0],
  [0.13, 0.082, 0.026, 0.043, 0.34, -0.41, -0.33],
  [0.19, 0.074, 0.035, -0.027, 0.044, -0.26, -0.23],
  [0.27, -0.103, 0.044, -0.126, -0.48, 0.12, 0.445],
  [0.37, -0.312, -0.013, -0.052, -0.46, 0.56, 1.56],
  [0.49, -0.252, -0.054, 0.007, -0.25, 0.42, 1.31],
  [0.63, -0.044, -0.03, 0.018, 0.044, 0.071, 0.21],
  [0.72, 0, 0, 0, 0, 0, 0],
] }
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
// The suitcase swings heavily from the right. With a long reach it goes round on a
// stretched arm, with a short one it is rammed home close to the body and sinks.
const round = [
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
const close = [
  [0, 0, 0, 0, 0, 0, 0],
  [0.22, 0.06, 0.04, 0.07, 0.8, -0.35, 0.15],
  [0.43, 0.13, 0.1, 0.11, 1.7, -0.8, 0.32],
  [0.54, 0.05, 0.11, 0.01, 2, -0.42, 0.38],
  [0.62, -0.12, 0.095, -0.15, 2.1, 0.1, 0.42],
  [0.74, -0.25, 0.02, -0.14, 2.02, 0.42, 0.5],
  [0.92, -0.29, -0.03, -0.06, 1.75, 0.56, 0.42],
  [1.2, -0.13, -0.1, 0.03, 0.6, 0.25, 0.12],
  [1.5, 0, 0, 0, 0, 0, 0],
]
// The long ruler comes down from above the shoulder and shoots forward. At the
// contact frame the arm is stretched and the blade points at the target.
const lash = [
  [0, 0, 0, 0, 0, 0, 0],
  [0.12, 0.06, 0.09, 0.12, 0.7, -0.16, 0.05],
  [0.18, 0.04, 0.12, 0.02, 0.36, -0.08, 0.2],
  [0.27, -0.055, 0.05, -0.4, -0.62, 0.17, 0.4],
  [0.35, -0.075, 0.015, -0.42, -0.72, 0.22, 0.42],
  [0.48, -0.07, -0.05, -0.16, -0.42, 0.16, 0.3],
  [0.62, -0.02, -0.03, 0.02, 0.03, 0.03, 0.06],
  [0.72, 0, 0, 0, 0, 0, 0],
]
// The strokes follow the reach in waffen.json. step: metres the head goes along,
// always less than the distance the player keeps from a wall.
// The censer goes round once on its chain, at the height of the hips.
const whirl = { hit: 0.55, end: 1.1, keys: [
  [0, 0, 0, 0, 0, 0, 0],
  [0.2, 0.1, 0.07, 0.02, 0.3, -0.55, 0.2],
  [0.4, 0.03, 0.1, -0.08, 0.1, -0.2, 0.45],
  [0.55, -0.18, 0.08, -0.16, -0.15, 0.45, 0.8],
  [0.7, -0.3, 0.04, -0.08, -0.1, 0.8, 0.9],
  [0.88, -0.14, -0.02, 0.04, 0.15, 0.45, 0.45],
  [1.1, 0, 0, 0, 0, 0, 0],
], step: 0.04 }
function stroke({ sweep, line, reach, whirl: round2 }) {
  if (round2) return whirl
  if (sweep) {
    const far = clamp((reach - 2) / 2, 0, 1)
    return { hit: 0.62, end: 1.5, keys: close.map((row, i) => row.map((v, k) => mix(v, round[i][k], far))), step: mix(0.05, 0.11, far) }
  }
  if (!line) return swipe
  const far = clamp((reach - 1.6) / 2, 0.2, 1.1)
  return { hit: 0.27, end: 0.72, keys: lash.map((row) => row.map((v, k) => (k === 3 && v < 0 ? v * far : v))), step: 0.2 * far }
}
const strokes = new Map()
const strokeOf = (weapon) => strokes.get(weapon) || strokes.set(weapon, stroke(weapon)).get(weapon)
// Seconds of the swing on the scale of the keys, with both contact frames together.
const beat = (swing, { time, contact }, { hit, end }) =>
  swing < contact ? (swing * hit) / contact : hit + ((swing - contact) * (end - hit)) / (time - contact)

// How far the current stroke has come, from 0 to 1, or 0 between strokes.
export function phaseOf(swing, weapon) {
  if (!swing || !weapon) return 0
  const way = strokeOf(weapon)
  return Math.min(1, beat(swing, weapon, way) / way.end)
}
export function lunge(swing, weapon) {
  const way = weapon && strokeOf(weapon)
  if (!swing || !way?.step) return 0
  const t = beat(swing, weapon, way), { hit, end } = way
  const path = [[0, 0], [hit * 0.69, -0.6], [hit, 1], [mix(hit, end, 0.2), 0.95], [mix(hit, end, 0.8), 0], [end, 0]]
  const i = path.findIndex(([at]) => at >= t)
  if (i < 1) return 0
  const [[a, from], [b, to]] = [path[i - 1], path[i]], k = (t - a) / (b - a)
  return way.step * mix(from, to, k * k * (3 - 2 * k))
}
export function swingPose(hand, swing, weapon, narrow, reduced) {
  if (!swing || !weapon || weapon.shout) return
  const way = strokeOf(weapon), poses = way.keys, time = beat(swing, weapon, way)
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
