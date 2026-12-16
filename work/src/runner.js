import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { vec, group, mesh, ball, box, tube, matte, clamp, mix, TAU, angleDelta } from './utils'

// The articulated traveller faces local -Z.
export function makeRunner(scene) {
  const root = group(scene)
  const hips = group(root, 0, 1, 0),
    torso = group(hips, 0, 0.06, 0)
  const shell = matte(0x303c47)
  const yellow = matte(0xd1a45f)
  const ochre = matte(0x795b38)
  const rubber = matte(0x141d2d)
  const suit = matte(0x202d44)
  const navy = matte(0x344053)
  const carbon = matte(0x0e1421)
  const grey = matte(0x54677d)
  const buckle = matte(0xc2cddd)
  const white = matte(0xfff9e8, { emissive: 0x34322a })
  const orange = matte(0x683c32)
  const powered = new T.MeshBasicMaterial({ color: 0xffdc92 })
  function rounded(p, m, x, y, z, w, h, d, r = 0.024) {
    return mesh(p, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)
  }
  function stripe(p, m, x, y, z, w, h, a) {
    const bar = box(p, m, x, y, z, w, h, 0.009)
    bar.rotation.z = a
    return bar
  }
  function tailored(p, material, rings, n = 16) {
    const points = [],
      indices = []
    for (let j = 0; j < rings.length; j++) {
      const [y, w, d, x = 0, z = 0] = rings[j]
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n
        points.push(x + Math.sin(a) * w, y, z + Math.cos(a) * d)
        if (j === 0) continue
        const v = j * n + i,
          u = j * n + ((i + 1) % n)
        indices.push(v - n, u - n, u, v - n, u, v)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    return mesh(p, g, material)
  }
  ball(hips, suit, 0, -0.013, 0, 0.183, 0.139, 0.135)
  tailored(torso, shell, [
    [-0.02, 0.158, 0.124],
    [0.048, 0.183, 0.145],
    [0.085, 0.169, 0.138],
    [0.175, 0.174, 0.143],
    [0.3, 0.208, 0.141],
    [0.414, 0.233, 0.148],
    [0.45, 0.225, 0.121],
    [0.493, 0.126, 0.081],
  ])
  tube(torso, carbon, vec(0, -0.02, 0), vec(0, 0.036, 0), 0.19, 0.178, 16).scale.z = 0.77
  tube(torso, navy, vec(0, 0.046, 0), vec(0, 0.059, 0), 0.18, 0.187, 16).scale.z = 0.79
  rounded(torso, rubber, 0, 0.261, 0.141, 0.293, 0.393, 0.109, 0.045)
  rounded(torso, navy, 0, 0.268, 0.192, 0.247, 0.347, 0.061, 0.03)
  rounded(torso, carbon, 0, 0.263, 0.219, 0.199, 0.26, 0.027, 0.02)
  // Reflectors sewn into the backpack.
  for (const s of [-1, 1]) {
    stripe(torso, yellow, 0.04 * s, 0.306, 0.235, 0.1, 0.031, s * 0.49)
    stripe(torso, white, 0.031 * s, 0.255, 0.235, 0.076, 0.018, s * 0.49)
    const strap = rounded(torso, rubber, s * 0.168, 0.376, 0.095, 0.053, 0.238, 0.051)
    strap.rotation.z = -s * 0.18
    rounded(torso, buckle, s * 0.153, 0.302, 0.153, 0.044, 0.038, 0.017, 0.006)
    rounded(torso, rubber, s * 0.146, 0.013, 0.092, 0.072, 0.091, 0.076, 0.01)
    box(torso, grey, s * 0.146, 0.015, 0.133, 0.042, 0.024, 0.012)
    tube(torso, navy, vec(0.18 * s, 0.147, 0.061), vec(0.108 * s, 0.096, 0.188), 0.022, 0.031)
  }
  box(torso, powered, 0, 0.17, 0.234, 0.083, 0.007, 0.006)
  const head = group(torso, 0, 0.474, -0.012)
  tube(head, carbon, vec(0, -0.08, 0), vec(0, 0.115, 0), 0.074)
  ball(head, carbon, 0, 0.158, -0.039, 0.143, 0.168, 0.143)
  const visor = matte(0x203d54, { emissive: 0x0e192a })
  rounded(head, visor, 0, 0.16, -0.146, 0.254, 0.116, 0.11, 0.052)
  rounded(head, powered, 0, 0.16, -0.203, 0.184, 0.012, 0.006)
  // The outer fabric wraps around the helmet, with the front opening facing forward.
  tailored(
    head,
    shell,
    [
      [0.018, 0.15, 0.102, 0, 0.018],
      [0.077, 0.168, 0.146, 0, 0.022],
      [0.189, 0.165, 0.145, 0, 0.026],
      [0.266, 0.144, 0.13, 0, 0.022],
      [0.316, 0.099, 0.09, 0, 0.009],
      [0.335, 0.033, 0.03, 0, 0.004],
      [0.337, 0.002, 0.002],
    ],
    22,
  )
  for (const s of [-1, 1]) {
    const plug = mesh(
      head,
      new T.CylinderGeometry(0.054, 0.054, 0.033, 12),
      rubber,
      s * 0.155,
      0.128,
      -0.014,
    )
    plug.rotation.z = Math.PI / 2
    const cap = mesh(
      head,
      new T.CylinderGeometry(0.026, 0.026, 0.039, 12),
      grey,
      s * 0.156,
      0.128,
      -0.014,
    )
    cap.rotation.z = Math.PI / 2
  }
  tube(head, ochre, vec(0, 0.067, 0.17), vec(0, 0.189, 0.174), 0.0035)
  tube(head, ochre, vec(0, 0.189, 0.174), vec(0, 0.266, 0.155), 0.0035)
  tube(head, ochre, vec(0, 0.266, 0.155), vec(0, 0.316, 0.102), 0.0035)
  tube(head, ochre, vec(0, 0.316, 0.102), vec(0, 0.335, 0.037), 0.0035)
  ball(head, shell, 0, 0.034, 0.041, 0.2, 0.088, 0.179)
  ball(head, orange, 0, 0.029, 0.021, 0.204, 0.056, 0.17)
  const tails = []
  for (let i = 0; i < 2; i++) {
    const g = new T.PlaneGeometry(1, 1, 1, 12)
    const cloth = mesh(
      head,
      g,
      matte(i ? 0x7e281c : 0x8b3020, { emissive: 0x230a03, side: T.DoubleSide }),
    )
    cloth.frustumCulled = false
    tails.push(g)
  }
  const limbs = []
  for (const s of [-1, 1]) {
    const shoulder = group(torso, 0.211 * s, 0.378, 0)
    ball(shoulder, yellow, 0.016 * s, 0, 0, 0.098, 0.108, 0.102)
    tube(shoulder, shell, vec(0.008 * s, 0, 0), vec(0.015 * s, -0.224, 0), 0.096, 0.078, 12)
    tube(shoulder, carbon, vec(0.012 * s, -0.057, 0), vec(0.016 * s, -0.102, 0), 0.096, 0.091, 12)
    tube(shoulder, white, vec(0.012 * s, -0.107, 0), vec(0.015 * s, -0.12, 0), 0.091, 0.091, 12)
    ball(shoulder, ochre, 0.014 * s, -0.222, 0, 0.081, 0.065, 0.078)
    const elbow = group(shoulder, 0.014 * s, -0.25, 0)
    ball(elbow, rubber, 0, 0, 0, 0.074)
    tube(elbow, suit, vec(), vec(0, -0.252, 0), 0.076, 0.058)
    rounded(elbow, grey, s * 0.05, -0.137, 0, 0.063, 0.2, 0.103)
    tube(elbow, carbon, vec(0, -0.156, 0), vec(0, -0.217, 0), 0.082, 0.076)
    tube(elbow, yellow, vec(0, -0.213, 0), vec(0, -0.245, 0), 0.071, 0.071)
    box(elbow, powered, s * 0.084, -0.121, 0.013, 0.008, 0.071, 0.027)
    const hand = group(elbow, 0, -0.286, 0)
    rounded(hand, carbon, 0, -0.027, 0, 0.105, 0.152, 0.113, 0.039)
    rounded(hand, navy, s * 0.038, -0.02, 0.007, 0.054, 0.089, 0.092, 0.018)
    ball(hand, suit, -s * 0.038, -0.024, -0.04, 0.026, 0.047, 0.03)
    const thigh = group(hips, 0.094 * s, -0.022, 0.009)
    tube(thigh, suit, vec(), vec(0, -0.407, 0), 0.102, 0.078, 12)
    ball(thigh, suit, 0, -0.103, 0.012, 0.112, 0.195, 0.099)
    rounded(thigh, navy, 0.082 * s, -0.204, 0.008, 0.074, 0.162, 0.155, 0.022)
    rounded(thigh, carbon, 0.1 * s, -0.159, 0.006, 0.057, 0.049, 0.148, 0.013)
    tube(thigh, rubber, vec(0, -0.292, 0), vec(0, -0.333, 0), 0.094, 0.093)
    box(thigh, yellow, 0.087 * s, -0.307, 0.02, 0.019, 0.019, 0.086)
    const shin = group(thigh, 0, -0.418, 0)
    ball(shin, carbon, 0, 0, 0, 0.083, 0.099, 0.085)
    rounded(shin, navy, 0, -0.02, -0.06, 0.151, 0.169, 0.077)
    tube(shin, rubber, vec(), vec(0, -0.383, 0), 0.081, 0.056)
    ball(shin, suit, 0, -0.148, 0.022, 0.084, 0.166, 0.078)
    rounded(shin, navy, 0, -0.157, 0.076, 0.095, 0.156, 0.057)
    const foot = group(shin, 0, -0.384, 0)
    rounded(foot, carbon, 0, -0.035, -0.046, 0.151, 0.121, 0.271, 0.039)
    rounded(foot, white, 0, -0.085, -0.048, 0.154, 0.045, 0.284, 0.016)
    rounded(foot, yellow, 0, 0.014, 0.004, 0.15, 0.105, 0.158, 0.023)
    rounded(foot, rubber, 0, 0.057, 0.003, 0.145, 0.057, 0.142, 0.018)
    box(foot, orange, 0, -0.03, 0.092, 0.074, 0.033, 0.013)
    limbs.push({ s, shoulder, elbow, hand, thigh, shin, foot })
  }

  function pose(player, dt, t) {
    const { p, v, angle, grounded } = player
    root.position.copy(p)
    const speed = Math.hypot(v.x, v.z)
    root.rotation.y += angleDelta(root.rotation.y, -angle) * (dt ? 1 - Math.exp(-15 * dt) : 1)
    const run = grounded ? clamp(speed / 4, 0, 1) : 0
    const hover = Math.sin(t * 2.5)
    const phase = player.phase * Math.PI
    hips.position.y = grounded ? 0.89 + run * (0.023 + 0.036 * Math.sin(phase * 2)) : 0.919
    hips.rotation.y = grounded ? 0.13 * (1 - run) + run * 0.12 * Math.cos(phase) : 0.19
    torso.rotation.x = grounded
      ? -0.24 - 0.12 * run + hover * 0.023
      : clamp(-0.34 + v.y * 0.02, -0.84, 0.11)
    torso.rotation.y = grounded ? 0.15 - 0.2 * run * Math.cos(phase) : -0.17
    torso.rotation.z = -0.045 + Math.sin(t * 1.9) * 0.02
    head.rotation.x = -torso.rotation.x * 0.73
    head.rotation.y = -0.23 + 0.12 * Math.sin(t * 1.18)
    for (const { s, shoulder, elbow, thigh, shin, foot } of limbs) {
      const stride = Math.sin(phase) * s
      shoulder.rotation.z = s * (0.29 + 0.04 * hover)
      if (grounded) {
        shoulder.rotation.x = mix(s * 0.38 - 0.42, -0.14 - stride * 0.87, run)
        elbow.rotation.x = mix(0.65 - s * 0.22, 1.08, run)
        thigh.rotation.x = mix(0.34 + s * 0.17, 0.46 + stride * 0.82, run)
        shin.rotation.x = mix(-0.66, -0.78 - 0.73 * Math.cos(phase) * s, run)
      } else {
        shoulder.rotation.z = s * (1.11 + hover * 0.31)
        shoulder.rotation.x = -0.62 + 0.32 * hover * s
        elbow.rotation.x = 0.62
        thigh.rotation.x = 0.25 + 0.49 * s + 0.28 * hover
        shin.rotation.x = -0.96 + 0.22 * s + 0.17 * hover
      }
      thigh.rotation.z = s * (grounded ? 0.25 - 0.145 * run : 0.235)
      foot.rotation.x = grounded ? -(thigh.rotation.x + shin.rotation.x) : -0.39
      foot.rotation.z = grounded ? -thigh.rotation.z : 0
    }
    for (let j = 0; j < tails.length; j++) {
      const g = tails[j],
        a = g.attributes.position
      const pull = clamp(speed / 23, 0, 1)
      for (let i = 0; i <= 12; i++) {
        const f = i / 12
        const x = -0.115 - f * (0.32 + 0.12 * j) + f * 0.072 * Math.sin(t * 4 + f * 6)
        const y = 0.025 - f * (0.19 + 0.11 * j) + 0.07 * f * Math.sin(t * 6 - f * 5) + f * 0.26 * pull
        const z = 0.11 + f * (0.28 + 0.63 * pull) + 0.057 * Math.sin(f * 4)
        const width = (0.039 - 0.015 * f) * (j ? 0.7 : 1)
        a.setXYZ(2 * i, x, y - width, z)
        a.setXYZ(2 * i + 1, x + 0.008, y + width, z + 0.012)
      }
      a.needsUpdate = true
      g.computeVertexNormals()
    }
  }
  return { pose, root }
}
