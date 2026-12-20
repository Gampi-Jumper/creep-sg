import { floorOf } from './underNavigation.js'
import * as T from 'three'
import { angleDelta, ball, mesh, group, vec, rng, clamp, mix, canvas, asTexture } from './utils.js'
import { rulerModel } from './ruler.js'
import { head } from './infectedHead.js'
import { cloth, textile, form, cord, stitch } from './tailor.js'
import { gap } from './streetNavigation.js'

function boot(shin, leather, rubber, trim) {
  const foot = group(shin, 0, -0.419, 0)
  form(foot, rubber, [
    [-0.088, 0.001, 0.01, 0.053],
    [-0.087, 0.061, 0.142, 0.055],
    [-0.068, 0.064, 0.149, 0.056],
    [-0.064, 0.062, 0.142, 0.056],
  ])
  form(foot, leather, [
    [-0.067, 0.062, 0.143, 0.054],
    [-0.038, 0.065, 0.136, 0.05],
    [-0.024, 0.06, 0.124, 0.039],
    [0.008, 0.059, 0.084, 0.004],
    [0.063, 0.059, 0.072, -0.002],
    [0.073, 0.043, 0.054, 0],
  ])
  for (let i = 0; i < 4; i++) {
    const y = -0.015 + i * 0.009,
      z = 0.121 - i * 0.013
    cord(
      foot,
      trim,
      [
        [-0.038, y, z - 0.015],
        [0, y + 0.004, z],
        [0.038, y, z - 0.015],
      ],
      0.0024,
      5,
    )
  }
  stitch(foot)
  return foot
}
function leg(root, m, s) {
  const thigh = group(root, 0.102 * s, 0, 0)
  form(
    thigh,
    m.pants,
    [
      [-0.475, 0.035, 0.041, 0],
      [-0.443, 0.072, 0.077, 0.007],
      [-0.41, 0.073, 0.082, 0.011],
      [-0.39, 0.081, 0.082, -0.001],
      [-0.374, 0.073, 0.072, 0],
      [-0.29, 0.085, 0.084, 0.002],
      [-0.18, 0.098, 0.108, 0.006],
      [-0.075, 0.11, 0.114, -0.007],
      [0.034, 0.102, 0.109, -0.016],
      [0.074, 0.064, 0.081, -0.012],
    ],
    0,
    0,
    0,
    0.004,
  )
  const shin = group(thigh, 0, -0.442, 0)
  form(
    shin,
    m.pants,
    [
      [-0.418, 0.071, 0.083, 0],
      [-0.389, 0.075, 0.081, 0.001],
      [-0.365, 0.063, 0.064, 0],
      [-0.352, 0.074, 0.076, 0],
      [-0.33, 0.063, 0.067, -0.008],
      [-0.29, 0.069, 0.067, -0.01],
      [-0.18, 0.08, 0.081, -0.02],
      [-0.1, 0.076, 0.08, -0.009],
      [-0.067, 0.072, 0.064, 0],
      [-0.049, 0.079, 0.079, 0.006],
      [0, 0.069, 0.074, 0.01],
      [0.031, 0.058, 0.061, 0.004],
    ],
    0,
    0,
    0,
    0.004,
  )
  cord(
    thigh,
    m.trim,
    [
      [s * 0.104, 0, 0.025],
      [s * 0.092, -0.15, 0.023],
      [s * 0.078, -0.28, 0.022],
      [s * 0.074, -0.401, 0.038],
    ],
    0.002,
  )
  const foot = boot(shin, m.boot, m.rubber, m.trim)
  return { s, thigh, shin, foot }
}
function arm(chest, m, s) {
  const shoulder = group(chest, s * 0.201, 0.395, 0)
  form(
    shoulder,
    m.coat,
    [
      [-0.345, 0.047, 0.051, 0],
      [-0.307, 0.071, 0.068, 0.002],
      [-0.264, 0.072, 0.081, 0],
      [-0.24, 0.065, 0.074, 0],
      [-0.224, 0.076, 0.079, 0.005],
      [-0.16, 0.082, 0.087, 0.002],
      [-0.062, 0.089, 0.096, -0.003],
      [0.019, 0.088, 0.099, 0.002],
      [0.06, 0.068, 0.082, 0],
      [0.084, 0.042, 0.051, 0],
      [0.095, 0.003, 0.015],
    ],
    0,
    0,
    0,
    0.004,
  )
  shoulder.scale.x = 0.89
  const elbow = group(shoulder, 0, -0.307, 0)
  form(
    elbow,
    m.coat,
    [
      [-0.247, 0.048, 0.051, 0.004],
      [-0.222, 0.061, 0.065],
      [-0.19, 0.056, 0.057],
      [-0.167, 0.069, 0.072],
      [-0.155, 0.058, 0.069],
      [-0.105, 0.075, 0.078],
      [-0.032, 0.068, 0.07],
      [0.01, 0.066, 0.074],
      [0.038, 0.047, 0.05],
    ],
    0,
    0,
    0,
    0.004,
  )
  form(
    elbow,
    m.cuff,
    [
      [-0.269, 0.045, 0.048],
      [-0.26, 0.049, 0.052],
      [-0.223, 0.051, 0.058],
    ],
    0,
    0,
    0,
    0.002,
  )
  const hand = group(elbow, 0, -0.266, 0.001)
  form(
    hand,
    m.skin,
    [
      [-0.108, 0.017, 0.042],
      [-0.083, 0.024, 0.047],
      [-0.052, 0.025, 0.045],
      [0.012, 0.031, 0.036],
      [0.031, 0.026, 0.027],
    ],
    0,
    0,
    0,
    0.001,
  )
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.023
    const end = -0.168 + [0.022, 0.008, 0, 0.011][i]
    const knuckle = [-s * 0.011, end + 0.024, z * 1.4]
    ball(hand, m.skin, s * 0.011, -0.084, z, 0.012, 0.014, 0.013)
    cord(
      hand,
      m.skin,
      [[s * 0.01, -0.082, z], [s * 0.006, -0.122, z * 1.19], knuckle, [-s * 0.028, end, z * 1.57]],
      0.0095,
      9,
    )
    ball(hand, m.nail, -s * 0.022, end + 0.007, z * 1.57, 0.006, 0.012, 0.007).rotation.z = -0.83 * s
  }
  cord(
    hand,
    m.skin,
    [
      [0, -0.038, 0.025],
      [-s * 0.018, -0.067, 0.064],
      [-s * 0.043, -0.091, 0.073],
    ],
    0.013,
  )
  stitch(hand)
  return { s, shoulder, elbow, hand }
}
function jacket(chest, m, id) {
  const hem = id % 3 === 0 ? -0.177 : -0.071
  form(
    chest,
    m.coat,
    [
      [hem, 0.207, 0.137],
      [hem + 0.027, 0.213, 0.147],
      [0.03, 0.206, 0.143],
      [0.09, 0.203, 0.134],
      [0.14, 0.19, 0.125],
      [0.22, 0.191, 0.132],
      [0.345, 0.222, 0.15, 0.005],
      [0.427, 0.23, 0.14],
      [0.478, 0.206, 0.113, -0.015],
      [0.492, 0.163, 0.099, -0.004],
      [0.516, 0.078, 0.072, 0.01],
    ],
    0,
    0,
    0,
    0.005,
    32,
  )
  form(
    chest,
    m.skin,
    [
      [0.43, 0.081, 0.074],
      [0.52, 0.07, 0.069, 0.041],
      [0.609, 0.061, 0.067, 0.066],
      [0.649, 0.063, 0.074, 0.08],
    ],
    0,
    0,
    0,
    0.002,
  )
  const coatFront = [
    [0, hem, 0.142],
    [0.004, 0.04, 0.153],
    [0.01, 0.16, 0.137],
    [0.004, 0.33, 0.164],
    [0, 0.41, 0.15],
  ]
  cord(chest, m.cuff, coatFront, 0.012)
  cord(
    chest,
    m.trim,
    coatFront.map(([x, y, z]) => [x, y, z + 0.011]),
    0.0026,
  )
  for (let j = 0; j < 6; j++) {
    const y = hem + 0.044 + (j * (0.36 - hem)) / 6
    ball(chest, m.trim, 0.015, y, 0.149 + 0.009 * Math.cos(y * 17), 0.008, 0.008, 0.004)
  }
  // Frayed hem, shoulder piping, collar, pockets and a dirty strip on one sleeve.
  const r = rng(5928 + id)
  for (let j = 0; j < 17; j++) {
    const a = r() * Math.PI * 2
    if (Math.abs(Math.sin(a)) < 0.38) continue
    const drop = 0.022 + r() ** 3 * 0.056
    const x = Math.sin(a) * 0.205,
      z = Math.cos(a) * 0.134
    cord(
      chest,
      m.coat,
      [
        [x, hem + 0.015, z],
        [x - 0.006, hem - 0.014, z],
        [x + 0.004, hem - drop, z + 0.003],
      ],
      0.002 + r() * 0.007,
      6,
      4,
    )
  }
  for (const s of [-1, 1]) {
    cord(
      chest,
      m.cuff,
      [
        [s * 0.022, 0.382, 0.146],
        [s * 0.087, 0.468, 0.113],
        [s * 0.101, 0.523, 0.026],
        [s * 0.085, 0.544, -0.07],
        [0, 0.556, -0.111],
      ],
      0.024,
    )
    cord(
      chest,
      m.trim,
      [
        [s * 0.038, 0.407, 0.146],
        [s * 0.089, 0.464, 0.138],
        [s * 0.109, 0.507, 0.074],
      ],
      0.003,
    )
    cord(
      chest,
      m.cuff,
      [
        [s * 0.095, 0.041, 0.133],
        [s * 0.127, 0.088, 0.11],
        [s * 0.145, 0.142, 0.093],
      ],
      0.012,
    )
    cord(
      chest,
      m.trim,
      [
        [s * 0.095, 0.041, 0.145],
        [s * 0.127, 0.088, 0.122],
        [s * 0.145, 0.142, 0.105],
      ],
      0.002,
    )
    cord(
      chest,
      m.cuff,
      [
        [s * 0.092, 0.487, -0.06],
        [s * 0.15, 0.485, -0.04],
        [s * 0.224, 0.455, 0.035],
      ],
      0.007,
    )
  }
  if (id % 3 === 0) ball(chest, m.coat, 0, 0.438, -0.109, 0.175, 0.126, 0.097)
  else {
    // Torn work pass and lanyard.
    cord(
      chest,
      m.strap,
      [
        [-0.096, 0.479, 0.085],
        [-0.08, 0.405, 0.156],
        [0.044, 0.244, 0.151],
        [0.101, 0.391, 0.142],
        [0.095, 0.477, 0.081],
      ],
      0.006,
    )
    const badge = mesh(chest, new T.BoxGeometry(0.079, 0.099, 0.005), m.trim, 0.052, 0.204, 0.146)
    badge.rotation.set(0.19, 0, 0.18)
    mesh(chest, new T.BoxGeometry(0.067, 0.017, 0.006), m.strap, 0.048, 0.224, 0.152).rotation.z = 0.18
  }
  // Work jackets and rain parkas carry different trims and pocket shapes.
  if (id === 2 || id === 7) {
    for (const side of [-1, 1]) {
      cord(
        chest,
        m.trim,
        [
          [side * 0.02, 0.29, 0.159],
          [side * 0.103, 0.294, 0.138],
          [side * 0.192, 0.301, 0.075],
          [side * 0.211, 0.299, -0.034],
        ],
        0.012,
      )
      cord(
        chest,
        m.trim,
        [
          [side * 0.041, 0.421, 0.145],
          [side * 0.116, 0.42, 0.123],
          [side * 0.169, 0.413, 0.093],
        ],
        0.004,
      )
    }
  } else if (id === 0 || id === 3 || id === 8) {
    for (const side of [-1, 1]) {
      const y = side > 0 ? 0.281 : 0.307
      const pocket = mesh(chest, new T.BoxGeometry(0.104, 0.102, 0.017), m.coat, side * 0.11, y, 0.13)
      pocket.rotation.y = side * 0.38
      const flap = mesh(chest, new T.BoxGeometry(0.106, 0.032, 0.021), m.cuff, side * 0.112, y + 0.034, 0.135)
      flap.rotation.y = side * 0.38
      ball(chest, m.trim, side * 0.118, y + 0.029, 0.149, 0.005, 0.006, 0.003)
    }
  }
  stitch(chest)
}

function character(scene, faces, id, dirt, shadow) {
  const root = group(scene)
  const scale = [1.025, 1, 0.98, 1.045, 1, 0.997, 0.942, 0.956, 0.935][id]
  root.scale.setScalar(scale)
  const m = {
    coat: cloth(
      [0x646b5f, 0x495d74, 0x979992, 0x49474a, 0x527a8c, 0x463d3a, 0x725452, 0x816c4a, 0x464b54][id],
      dirt,
      0.085,
    ),
    cuff: cloth(0x3d4143, dirt, 0.065),
    trim: cloth(0xb1a684, dirt, 0.07),
    strap: cloth(0x733229, dirt, 0.111),
    pants: cloth(id % 2 ? 0x41454b : 0x434954, dirt, 0.084),
    boot: cloth(0x453b32, dirt, 0.045),
    rubber: cloth(0x24292b, dirt),
    skin: cloth(0xbca89c, dirt, 0.14),
    nail: cloth(0x51423e, dirt),
  }
  const pelvis = group(root, 0, 0.92, 0)
  ball(pelvis, m.pants, 0, 0.016, -0.013, 0.204, 0.136, 0.119)
  const chest = group(pelvis)
  chest.scale.x = [1, 1.04, 1.038, 0.94, 1, 0.97, 0.92, 0.89, 0.88][id]
  jacket(chest, m, id)
  const skull = head(chest, id, faces, m.skin, dirt)
  skull.scale.x /= chest.scale.x
  const legs = [-1, 1].map((s) => leg(pelvis, m, s))
  const arms = [-1, 1].map((s) => arm(chest, m, s))
  // Wrist tag of somebody from a capsule, in the cold light of SG/01.
  const tag = mesh(arms[1].elbow, new T.CylinderGeometry(0.048, 0.044, 0.026, 16), new T.MeshBasicMaterial({ color: 0x62c9d6 }), 0, -0.278, 0.001)
  tag.castShadow = false
  const pool = mesh(root, new T.PlaneGeometry(1.43, 1.09), shadow, 0, 0.018, 0)
  pool.rotation.x = -Math.PI / 2
  pool.castShadow = false
  return { root, pelvis, chest, skull, legs, arms, pool, tag, scale }
}

// The teacher of the evening class: tall, tie, and round glasses that catch the light.
function dress(model) {
  const { chest, skull, arms, root } = model
  model.scale = 1.1
  root.scale.setScalar(1.1)
  const wire = new T.MeshLambertMaterial({ color: 0x1b1a18, emissive: 0x0b0a09 })
  model.lens = new T.MeshBasicMaterial({ color: 0xcfe6df, transparent: true, opacity: 0.5 })
  for (const s of [-1, 1]) {
    mesh(skull, new T.TorusGeometry(0.0255, 0.0026, 8, 28), wire, s * 0.034, -0.002, 0.109).rotation.y = s * 0.2
    mesh(skull, new T.CircleGeometry(0.0245, 24), model.lens, s * 0.034, -0.002, 0.108).rotation.y = s * 0.2
    cord(skull, wire, [[s * 0.059, 0.003, 0.1], [s * 0.08, 0.004, 0.05], [s * 0.087, 0, -0.008]], 0.0022)
  }
  cord(skull, wire, [[-0.01, 0.004, 0.111], [0, 0.009, 0.115], [0.01, 0.004, 0.111]], 0.0024, 6)
  const silk = new T.MeshLambertMaterial({ color: 0x8d2420, emissive: 0x150303 })
  ball(chest, silk, 0.004, 0.425, 0.167, 0.021, 0.019, 0.014)
  const tie = mesh(chest, new T.BoxGeometry(0.052, 0.31, 0.008), silk, 0.006, 0.262, 0.172)
  tie.rotation.set(0.04, 0, 0.05)
  const tip = mesh(chest, new T.BoxGeometry(0.038, 0.038, 0.008), silk, 0.014, 0.106, 0.166)
  tip.rotation.z = Math.PI / 4
  // Chalk for the lesson, the T-square for afterwards.
  model.chalk = mesh(arms[0].hand, new T.CylinderGeometry(0.0075, 0.0085, 0.062, 10), new T.MeshLambertMaterial({ color: 0xf4f1e6, emissive: 0x5a5850 }), 0.012, -0.145, 0.03)
  model.chalk.rotation.x = 0.9
  model.square = rulerModel()
  arms[0].hand.add(model.square)
  model.square.position.set(0.012, -0.1, -0.12)
  model.square.rotation.set(1.62, 0, 0.1)
  return model
}

const smooth = (lo, hi, v) => T.MathUtils.smoothstep(v, lo, hi)
function pose(model, a, t, ground, eye) {
  const { root, pelvis, chest, skull, legs, arms, scale, pool } = model
  model.tag.visible = !!a.tag
  const { yaw, p, attack, stride } = a
  root.position.copy(p)
  root.rotation.y = yaw
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const fall = smooth(0, 0.89, a.fall)
  const twist = Math.sin(stride)
  const gait = clamp(a.pace * 1.6, 0, 1) * (1 - fall)
  const chase = clamp((a.pace - 0.68) / 1.79, 0, 1)
  const drag = a.id % 2 ? 1 : -1
  const reel = a.fall || a.shocked > 0 ? 0 : Math.sin((a.stagger / a.recoilTime) * Math.PI)
  const action = a.action
  const sideOfAttack = a.side || drag
  const wind = action ? smooth(0, action.wind, attack) - smooth(action.wind, action.contact, attack) : 0
  const lunge = action
    ? smooth(action.wind, action.contact, attack) - smooth(action.contact, action.end, attack)
    : 0
  const rush = action?.kind === 'rush'
  const hook = action?.kind === 'hook'
  const twistAttack = sideOfAttack * (hook ? 0.81 : rush ? 0.12 : 0.46) * (wind - lunge)
  const stepOut = hook ? sideOfAttack * 0.092 * wind : 0
  const brace = rush ? 0.129 * wind : 0
  const breath = Math.sin(t * 2.87 + a.id)
  // On a tram bench, dozing. Somebody about to wake up twitches all over.
  const seat = a.sit ? smooth(0, 1, a.sit) : 0
  const jerk = a.restless ? Math.max(0, Math.sin(t * 5.3 + a.id)) ** 3 : 0
  const tremor = Math.sin(17 * t + a.id) * Math.max(0, Math.sin(2 * t + a.id) - 0.61) + 3.4 * jerk * Math.sin(t * 31)
  const limp = twist * drag
  const height =
    0.92 -
    0.052 * chase -
    0.041 * gait * Math.cos(stride * 2) -
    0.018 * limp * gait -
    0.082 * lunge -
    brace +
    0.005 * breath
  const lower = smooth(0.025, 0.44, a.fall)
  const collapse = lower * (1 - fall)
  pelvis.position.set(
    0.038 * twist * gait + stepOut,
    mix(mix(height, 0.585 / scale, seat) - 0.265 * collapse, a.fallSide ? 0.144 : 0.31, fall),
    lunge * (rush ? 0.187 : 0.12) - 0.052 * wind - 0.104 * reel,
  )
  pelvis.rotation.set(-fall * 1.57 * a.fallSide, 0.085 * twist * gait, 0.038 * limp * gait + 0.078 * collapse)
  pool.scale.y = 1 + fall * 1.21
  const lean =
    0.12 + 0.14 * chase + (rush ? 0.39 : 0.245) * lunge + (rush ? 0.15 : -0.13) * wind - 0.31 * reel
  chest.rotation.set(
    mix(lean, 0.09 + 0.05 * Math.sin(a.id) - 0.12 * jerk, seat) * (1 - fall) + 0.023 * breath + (!a.fallSide ? fall * 1.15 : 0),
    -0.24 * twist * gait + twistAttack + 0.16 * reel,
    drag * (0.048 + 0.078 * reel) + 0.056 * twist * gait + 0.21 * fall - stepOut * 1.9,
  )
  skull.rotation.set(
    -lean -
      (a.alert ? 0.082 : 0) +
      0.068 * Math.sin(t * 1.07 + a.id) +
      0.11 * tremor +
      0.095 * wind +
      (0.42 + 0.07 * Math.sin(t * 0.6 + a.id * 2) - 0.5 * jerk) * seat -
      0.22 * reel +
      0.28 * fall,
    -0.74 * twistAttack +
      0.16 * twist * gait +
      0.06 * tremor +
      (a.alert ? 0 : 0.32 * Math.sin(t * 0.85)) -
      0.32 * reel,
    drag * ((a.alert ? 0.045 : 0.13) - 0.084 * lunge + 0.04 * breath + 0.35 * fall) + 0.08 * tremor,
  )

  // Two-link knees follow the actual travelled distance. The support foot
  // moves backwards in the local frame; the returning toe lifts over the pavement.
  const strideLength = mix(0.49, 0.79, chase)
  for (const { s: side, thigh, shin, foot } of legs) {
    const phase = (stride + (side > 0 ? Math.PI : 0)) % (2 * Math.PI)
    const swing = clamp((phase - Math.PI) / Math.PI, 0, 1)
    const lift = Math.sin(swing * Math.PI) * gait
    const back = phase < Math.PI ? 0.5 - phase / Math.PI : smooth(0, 1, swing) - 0.5
    const z =
      back * strideLength * gait +
      side * 0.064 * (1 - gait) +
      lunge * side * sideOfAttack * (rush ? 0.215 : 0.13)
    const x = side * 0.104
    const slope = (ground(p.x + scale * (c * x + s * z), p.z + scale * (c * z - s * x)) - p.y + 0.018) / scale
    const dy = height - 0.091 - lift * (side === drag ? 0.094 : 0.156) - clamp(slope, -0.13, 0.13)
    const reach = clamp(Math.hypot(z, dy), 0.34, 0.86)
    const hip = Math.acos(clamp((0.442 ** 2 + reach ** 2 - 0.419 ** 2) / (0.884 * reach), -1, 1))
    const knee = Math.PI - Math.acos(clamp((0.442 ** 2 + 0.419 ** 2 - reach ** 2) / (0.884 * 0.419), -1, 1))
    const sit = a.fallSide ? 0 : 1
    thigh.rotation.set(
      mix(-Math.atan2(z, dy) - hip, -0.14 - sit * 1.22, fall) - collapse * 0.75,
      0,
      side * (0.036 + 0.182 * fall + 0.05 * seat) + (side === sideOfAttack ? stepOut * 1.8 : -stepOut),
    )
    shin.rotation.x = mix(knee, 0.21 + sit * 0.53, fall) + collapse * 1.17
    if (seat) {
      thigh.rotation.x = mix(thigh.rotation.x, -1.5, seat)
      shin.rotation.x = mix(shin.rotation.x, 1.46 - 0.12 * side * Math.sin(a.id), seat)
    }
    foot.rotation.set(
      -(thigh.rotation.x + shin.rotation.x) * (1 - fall) + 0.32 * lift + 0.13 * fall,
      0.076 * side,
      0,
    )
  }
  for (const { s: side, shoulder, elbow, hand } of arms) {
    const reach = rush ? 1 : side === sideOfAttack ? 1 : hook ? 0.28 : 0.47
    const sway = side * 0.42 * Math.cos(stride) * gait
    const idle = -0.04 - (side === drag ? 0.16 : 0.09) + 0.055 * breath
    const raised = idle - 0.49 * chase + sway - 0.28 * reel + 0.3 * wind
    shoulder.rotation.set(
      mix(mix(raised, rush ? -2.23 : -2.03, reach * lunge), -0.23, fall),
      side * (0.18 + reach * (hook ? 0.84 * wind - 0.6 * lunge : 0.13 * lunge)),
      side *
        (0.125 +
          0.07 * chase +
          (hook ? 1.15 * reach : 0.33) * wind +
          0.17 * reel -
          (hook ? 0.68 : 0.15) * lunge +
          0.51 * fall),
    )
    elbow.rotation.x =
      mix(
        -0.29 - (side === drag ? 0.31 : 0.14) - 0.31 * chase + 0.14 * sway - 0.62 * wind,
        hook ? -0.48 : -0.11,
        lunge,
      ) +
      0.14 * fall
    if (seat) {
      shoulder.rotation.x = mix(shoulder.rotation.x, -0.44 - 0.3 * jerk, seat)
      elbow.rotation.x = mix(elbow.rotation.x, -0.98 + 0.4 * jerk * Math.sin(t * 27 + side), seat)
    }
    hand.rotation.set(0.3 * reach + 0.05 * breath - 0.26 * lunge, -side * 0.45, 0.12 * side)
    if (!a.tutor || side > 0 || fall) continue
    // Small strokes on the board, or an arm stretched out at whoever moved.
    const { writes = 0, points = 0 } = a
    const stroke = Math.sin(t * 13) + 0.6 * Math.sin(t * 21.7)
    shoulder.rotation.x = mix(mix(shoulder.rotation.x, -1.72 + 0.05 * stroke, writes), -1.52, points)
    shoulder.rotation.y = mix(mix(shoulder.rotation.y, 0.1 + 0.07 * Math.sin(t * 8.3), writes), 0.05, points)
    elbow.rotation.x = mix(mix(elbow.rotation.x, -0.42 - 0.07 * stroke, writes), -0.04, points)
  }
  // Heads turn further than any neck allows. Nobody in the class seems to mind.
  if (a.stare > 0 && !a.fall) {
    const to = clamp(angleDelta(yaw, Math.atan2(eye.x - p.x, eye.z - p.z)), -2.75, 2.75)
    skull.rotation.y = mix(skull.rotation.y, to * 0.92, a.stare)
    skull.rotation.x = mix(skull.rotation.x, 0.04 - lean * 0.5, a.stare)
    skull.rotation.z = mix(skull.rotation.z, 0.2 * Math.sin(a.id * 2.1), a.stare)
  }
  // The current bends the arms, throws the head back and lets nothing rest.
  if (a.shocked > 0 && !a.fall) {
    const k = Math.min(1, a.shocked * 5), buzz = (n) => Math.sin(t * (63 + n * 9) + a.id + n) * 0.5 + Math.sin(t * (97 - n * 5) + n) * 0.5
    chest.rotation.x = mix(chest.rotation.x, -0.2 + 0.09 * buzz(1), k)
    chest.rotation.z += 0.07 * k * buzz(2)
    skull.rotation.x = mix(skull.rotation.x, -0.42 + 0.14 * buzz(3), k)
    skull.rotation.z += 0.16 * k * buzz(4)
    for (const { s: side, shoulder, elbow, hand } of arms) {
      shoulder.rotation.x = mix(shoulder.rotation.x, -0.5 + 0.12 * buzz(side + 5), k)
      shoulder.rotation.z = mix(shoulder.rotation.z, side * (0.42 + 0.08 * buzz(side + 2)), k)
      elbow.rotation.x = mix(elbow.rotation.x, -1.5 + 0.2 * buzz(side + 7), k)
      hand.rotation.x = mix(hand.rotation.x, 0.9 + 0.3 * buzz(side + 3), k)
    }
  }
  if (a.tutor) {
    model.chalk.visible = !a.armed
    model.square.visible = !!a.armed && a.health > 0
    model.lens.opacity = 0.35 + 0.6 * (a.stare || 0)
  }
}

// Limit the incident light, not the printed colours of fabric and skin.
// This keeps detail under the player's very close, high-intensity torch.
// Inside a tram there is hardly any of the fog from outside.
const haze = { value: 1 }
function expose(shader) {
  shader.uniforms.haze = haze
  shader.fragmentShader = '#define IN_CABIN\nuniform float haze;\n' + shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `vec3 incident = reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(.001));
     float peak = max(incident.r, max(incident.g, incident.b));
     outgoingLight -= reflectedLight.directDiffuse * (peak / (peak + 1.17));
     #include <opaque_fragment>`,
  )
}

// mine tells whose bodies belong to this scene. The class sits in the one of the school.
export function infectedModels(scene, land, faces, attach, mine = (a) => !a.deck?.room) {
  // A handful of bodies serves the whole city: they pass on to the next one of the same kind.
  const models = new Map(), idle = Array.from({ length: 10 }, () => [])
  const dirt = textile(631, true)
  const c = canvas(128)
  const shade = c.createRadialGradient(64, 64, 3, 64, 64, 64)
  shade.addColorStop(0, '#01060be6')
  shade.addColorStop(1, '#01060b00')
  c.fillStyle = shade
  c.fillRect(0, 0, 128, 128)
  const shadow = new T.MeshBasicMaterial({ map: asTexture(c), transparent: true, depthWrite: false })
  const floors = new Map()
  const shape = (a) => (a.tutor ? 9 : a.kind)
  return (game, player, t) => {
    haze.value = player.ride && game.guests.some((a) => a.deck) ? 0.2 : 1
    // Far down the tram the seats hide whoever sits there.
    const visible = (a) => mine(a) && !a.gone && gap(player.p, a.p) < (a.deck && !a.deck.room && a.sit === 1 ? 17 : 47) && a.fall < 15 && (!player.tunnel || game.under) && !player.bore
    for (const [a, model] of models) {
      if (game.actors[a.id] === a && visible(a)) continue
      model.root.visible = false
      idle[shape(a)].push(model)
      models.delete(a)
    }
    let built = false
    for (const a of game.actors) {
      if (!a || !visible(a)) continue
      let model = models.get(a)
      if (!model) {
        model = idle[shape(a)].pop()
        if (model) models.set(a, model)
      }
      if (!model) {
        // One new body per frame, or a full tram would stop the picture.
        if (built) continue
        built = true
        model = character(scene, faces, a.kind, dirt, shadow)
        if (a.tutor) dress(model)
        models.set(a, model)
        model.casters = []
        model.root.traverse((part) => {
          if (part.castShadow) model.casters.push(part)
          if (part.material?.isMeshLambertMaterial) part.material.onBeforeCompile = expose
        })
        attach(model.root)
      }
      model.root.visible = true
      // The painted cabin shows no shadows, so a full tram does without them.
      if (model.aboard !== !!a.deck) {
        model.aboard = !!a.deck
        for (const part of model.casters) part.castShadow = !a.deck
      }
      if (a.tunnel && !floors.has(a.tunnel)) floors.set(a.tunnel, floorOf(a.tunnel))
      pose(model, a, t, a.deck ? () => a.p.y - 0.018 : a.tunnel ? floors.get(a.tunnel) : land.ground, player.p)
    }
  }
}
