import { Euler, MathUtils, Quaternion } from 'three'
import { angleDelta, clamp, mix, vec } from './utils.js'
import { paces } from './infectedAttack.js'
import { capture, ragdoll } from './ragdoll.js'

// The body of an infected person in motion. The simulation says where somebody is,
// what they are doing and when a blow lands. Here the feet get planted, the weight
// moves from leg to leg, and the loose parts hang on springs: a new movement always
// starts from the pose and the speed of the last one, so nothing ever jumps.
const { PI, sin, cos, sqrt, abs, max, min, exp } = Math
const smooth = (lo, hi, v) => MathUtils.smoothstep(v, lo, hi)
const follow = (from, to, rate, dt) => from + (to - from) * (1 - exp(-rate * dt))

const THIGH = 0.442, SHIN = 0.419, SOLE = 0.088, HIP = 0.102
// Channels on springs. Every arm has six of them.
const LEAN = 0, TURN = 1, ROLL = 2, NOD = 3, LOOK = 4, TILT = 5, SIDE = 6, DROP = 7, BACK = 8, ARM = 9
const RAISE = 0, ROUND = 1, OUT = 2, BEND = 3, WRIST = 4
const ARMS = [ARM, ARM + 5], SIZE = ARM + 10

// Smooth curve through keys of the form [time, ...values], at rest at both ends.
const spot = new Float64Array(16)
export function track(keys, t) {
  const n = keys.length
  let i = 0
  while (i < n - 2 && t >= keys[i + 1][0]) i++
  const a = keys[i], b = keys[i + 1], h = b[0] - a[0]
  const u = clamp((t - a[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u
  const slope = (k, j) => (k < 1 || k > n - 2 ? 0 : (keys[k + 1][j] - keys[k - 1][j]) / (keys[k + 1][0] - keys[k - 1][0]))
  for (let j = 1; j < a.length; j++)
    spot[j - 1] = (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * h * slope(i, j) + (3 * u2 - 2 * u3) * b[j] + (u3 - u2) * h * slope(i + 1, j)
  return spot
}

// Blows as [time, striking arm ×5, other arm ×5, lean, turn, roll, forward, crouch].
// The second key is the wind-up, the third one the contact, then the weight carries on.
const blows = {
  // Claws down from above.
  swipe: [
    [0, -1.6, 0.2, 0.2, -1.3, 1.3, -0.6, 0, 0.2, -0.9, 0.3, 0.1, 0.2, 0, 0, 0],
    [0.12, -2.8, 0.25, 0.15, -1.6, 1.6, -0.5, 0, 0.25, -1, 0.3, -0.1, 0.52, -0.12, -0.06, -0.02],
    [0.295, -1.5, -0.25, 0.08, -0.18, 0.4, -0.95, -0.1, 0.15, -0.7, 0.3, 0.42, -0.5, 0.09, 0.15, -0.07],
    [0.42, -0.7, -0.7, -0.05, -0.25, 0.75, -0.35, 0.1, 0.3, -0.6, 0.4, 0.52, -0.8, 0.14, 0.17, -0.1],
    [0.64, -0.5, -0.3, 0.12, -0.6, 0.5, -0.5, 0, 0.2, -0.7, 0.3, 0.26, -0.2, 0.04, 0.05, -0.03],
  ],
  // A wide haymaker, carried around by the hips.
  hook: [
    [0, -0.5, 0.3, 0.6, -0.8, 0, -0.6, 0, 0.2, -0.9, 0.3, 0.1, 0.3, 0, 0, 0],
    [0.29, -0.2, 0.75, 1.3, -0.95, -0.4, -0.75, -0.2, 0.1, -1.05, 0.2, 0.02, 0.88, -0.15, -0.08, -0.05],
    [0.49, -0.35, -1.15, 1.35, -0.4, 0.2, 0.05, 0.25, 0.35, -0.65, 0.3, 0.3, -0.5, 0.1, 0.12, -0.07],
    [0.62, -0.4, -1.75, 1.1, -0.65, 0.6, 0.4, 0.4, 0.45, -0.45, 0.4, 0.4, -1, 0.18, 0.14, -0.1],
    [0.87, -0.5, -0.5, 0.3, -0.7, 0.4, -0.2, 0.1, 0.25, -0.6, 0.3, 0.24, -0.25, 0.05, 0.03, -0.03],
  ],
  // Both arms at once, the whole body behind them.
  rush: [
    [0, -0.4, 0.1, 0.3, -1, 0, -0.4, 0.1, 0.3, -1, 0, 0.3, 0, 0, 0, -0.05],
    [0.17, 0.35, 0.2, 0.35, -1.5, -0.4, 0.2, 0.2, 0.4, -1.35, -0.4, 0.34, 0.14, 0, -0.07, -0.14],
    [0.435, -1.65, -0.1, 0.12, -0.18, -0.35, -1.45, -0.1, 0.16, -0.32, -0.3, 0.46, -0.12, 0, 0.14, -0.07],
    [0.57, -1.3, -0.45, 0.04, -0.9, 0.45, -1.15, -0.4, 0.06, -1, 0.5, 0.52, -0.18, 0.06, 0.12, -0.09],
    [0.91, -0.7, -0.1, 0.15, -0.8, 0.4, -0.6, 0, 0.2, -0.8, 0.4, 0.3, 0, 0, 0.04, -0.04],
  ],
}

const habit = (a, n) => {
  const x = sin((a.id + 1) * 78.233 + n * 37.719) * 43758.5453
  return x - Math.floor(x)
}
function remember(a, t) {
  // Everybody drags one leg and carries the arms in their own way.
  return {
    actor: a, t, yaw: a.yaw, rise: a.p.y, stride: a.stride, shuffle: 0, speed: 0, gait: 0, length: paces.walk,
    alert: a.alert ? 1 : 0, health: a.health, hits: 0, since: 9, power: 0, push: 1,
    drag: a.id % 2 ? 1 : -1, arms: Math.floor(habit(a, 1) * 3), tilt: (habit(a, 2) - 0.5) * 0.5, beat: 0.8 + 0.4 * habit(a, 3),
    x: new Float64Array(SIZE), v: new Float64Array(SIZE), slope: [0, 0], fresh: true,
  }
}

const goal = new Float64Array(SIZE), pull = new Float64Array(SIZE), damp = new Float64Array(SIZE)
const spring = (from, to, speed, loose) => {
  pull.fill(speed, from, to)
  damp.fill(loose, from, to)
}
function swing(m, dt) {
  const n = Math.ceil(dt / 0.012), h = dt / n
  for (let k = 0; k < n; k++)
    for (let i = 0; i < SIZE; i++) {
      m.v[i] += (pull[i] * pull[i] * (goal[i] - m.x[i]) - 2 * damp[i] * pull[i] * m.v[i]) * h
      m.x[i] += m.v[i] * h
    }
}

// A blow comes from the front and from one side. It goes through the loose body
// like a push, the springs do the rest. During their own blow they hardly notice.
function struck(m, a, amount) {
  const s = (m.push = -m.push), last = !a.health
  const power = clamp(0.75 + 0.3 * amount, 0.8, 1.5) * (last ? 1.25 : a.action ? 0.35 : 1)
  const kind = last ? 0 : (a.id + m.hits++) % 3
  const kick = (i, v) => (m.v[i] += v * power)
  // In the face, in the ribs, or bent over a blow to the stomach.
  kick(LEAN, [-6.5, -3, 6.5][kind])
  kick(TURN, s * [4, 8, 2.5][kind])
  kick(ROLL, s * [1.5, 4, 1][kind])
  kick(NOD, [-9, -2, 5][kind])
  kick(LOOK, s * [9, 4, 2][kind])
  kick(TILT, s * [4, 6, 2][kind])
  kick(BACK, -2.3)
  kick(DROP, -0.75)
  ARMS.forEach((at, i) => {
    const side = i ? 1 : -1
    kick(at + RAISE, kind === 2 ? -6 : -3.5 - s * side * 3)
    kick(at + OUT, kind === 2 ? 1 : 5 + s * side * 2)
    kick(at + BEND, kind === 2 ? -6 : -3)
    kick(at + WRIST, 5)
  })
  m.since = 0
  m.power = power
}

const X = vec(1, 0, 0), Y = vec(0, 1, 0), Z = vec(0, 0, 1)
const q = new Quaternion(), hips = new Quaternion(), back = new Quaternion(), tip = new Quaternion(), eu = new Euler(), v = vec()
const feet = [0, 1].map(() => ({ x: 0, y: 0, z: 0, pitch: 0, out: 0, free: 0 }))

// Two bones from the hip to the ankle. The knee points forwards, splay turns it outwards.
function plant({ thigh, shin, foot }, side, at, pelvis, splay) {
  v.set(side * HIP, 0, 0).applyQuaternion(hips)
  v.set(at.x - pelvis.position.x - v.x, at.y - pelvis.position.y - v.y, at.z - pelvis.position.z - v.z).applyQuaternion(back)
  const reach = clamp(v.length(), 0.2, THIGH + SHIN - 0.002), l = v.length() || 1
  const hip = Math.acos(clamp((THIGH ** 2 + reach ** 2 - SHIN ** 2) / (2 * THIGH * reach), -1, 1))
  const knee = PI - Math.acos(clamp((THIGH ** 2 + SHIN ** 2 - reach ** 2) / (2 * THIGH * SHIN), -1, 1))
  thigh.quaternion
    .setFromAxisAngle(X, Math.atan2(-v.z, -v.y))
    .multiply(q.setFromAxisAngle(Z, Math.asin(clamp(v.x / l, -1, 1))))
    .multiply(q.setFromAxisAngle(Y, side * splay))
    .multiply(q.setFromAxisAngle(X, -hip))
  shin.rotation.set(knee, 0, 0)
  // The sole has its own direction, whatever the leg above it does.
  q.copy(hips).multiply(thigh.quaternion).multiply(shin.quaternion).invert()
  foot.quaternion.copy(q).multiply(tip.setFromEuler(eu.set(at.pitch, side * at.out, 0, 'YXZ')))
}

// One foot over a whole cycle. On the ground it moves back exactly as fast as the body
// moves forwards. In the air it starts and lands with the same speed, without a jerk.
function tread(at, u, duty, length, weak) {
  if (u < duty) {
    const k = u / duty
    at.z = (0.5 - k) * length
    at.free = 0
    at.pitch = (weak ? 0.45 : 0.75) * smooth(0.62, 1, k) - (weak ? 0 : 0.22 * (1 - smooth(0, 0.16, k)))
    return 0
  }
  const w = (u - duty) / (1 - duty), m = -(1 - duty) / duty, w2 = w * w, w3 = w2 * w
  at.z = (3 * w2 - 2 * w3 - 0.5 + (2 * w3 - 3 * w2 + w) * m) * length
  at.free = sin(w * PI)
  // The weak leg trails with its toes on the ground, the other one is lifted over it.
  at.pitch = weak ? mix(0.45, 0.06, smooth(0.35, 1, w)) : mix(0.75, -0.22, smooth(0.1, 0.85, w))
  return sin(w ** 0.8 * PI) * (weak ? 0.035 : 0.1)
}

function live(model, a, t, ground, eye) {
  const { root, pelvis, chest, skull, legs, arms, scale, pool } = model
  let m = model.motion
  if (m?.actor !== a || t - m.t > 0.4 || t < m.t) m = model.motion = remember(a, t)
  const dt = t - m.t
  m.t = t
  model.tag.visible = !!a.tag
  const { p, action } = a
  const seat = a.sit ? smooth(0, 1, a.sit) : 0

  // Where the body is, and how fast it really moves over the ground.
  const turned = angleDelta(m.yaw, a.yaw) * (m.fresh ? 1 : 1 - exp(-26 * dt))
  m.yaw += turned
  m.rise = a.deck || m.fresh || abs(p.y - m.rise) > 0.7 ? p.y : follow(m.rise, p.y, 16, dt)
  m.length = follow(m.length, a.alert || action || a.leave ? paces.chase : paces.walk, 9, dt)
  if (dt > 0) {
    const speed = (max(0, a.stride - m.stride) * m.length) / PI / dt
    m.speed = follow(m.speed, speed, speed > m.speed ? 14 : 8, dt)
    // Turning on the spot takes small steps as well.
    const rate = abs(turned) / dt, small = seat || a.calm ? 0 : smooth(0.5, 2.5, rate) * 0.7
    if (m.speed < 0.3) m.shuffle += abs(turned) * 1.5
    m.gait = follow(m.gait, max(smooth(0.03, 0.4, m.speed), small), 13, dt)
    m.alert = follow(m.alert, a.alert || action ? 1 : 0, 5, dt)
  }
  m.stride = a.stride
  m.since += dt
  if (a.health < m.health - 0.001) struck(m, a, m.health - a.health)
  m.health = a.health

  const { gait, drag } = m
  const chase = smooth(0.7, 2.1, m.speed)
  const phase = a.stride + m.shuffle, step = sin(phase), ahead = cos(phase)
  // 1 while the whole weight rests on the weak leg.
  const weak = max(0, -drag * step) ** 1.5 * gait
  const alive = t * m.beat + a.id * 1.7
  const breath = sin(alive * 2.1), drift = sin(alive * 0.83) + 0.6 * sin(alive * 1.37 + 2)
  // On a tram bench, dozing. Somebody about to wake up twitches all over.
  const jerk = a.restless ? max(0, sin(t * 5.3 + a.id)) ** 3 : 0
  const ready = m.alert * (1 - chase) * (1 - seat)

  // The loose upper body. First walking, standing and sitting.
  // After a hit they are looser for a moment, so the push runs through the whole body.
  const firm = smooth(0.25, 0.85, m.since)
  spring(LEAN, NOD, mix(8.5, 12, firm), mix(0.5, 0.75, firm))
  spring(NOD, SIDE, mix(8.5, 10.5, firm), mix(0.42, 0.52, firm))
  spring(SIDE, ARM, 14, 0.75)
  spring(ARM, SIZE, 9.5, 0.5)
  goal[LEAN] = mix(0.16 + 0.05 * drift * 0.4 + 0.09 * ready + 0.2 * chase + 0.13 * weak - 0.035 * cos(2 * phase) * gait, 0.09 + 0.05 * sin(a.id), seat) + 0.02 * breath + 0.5 * sin(seat * PI)
  goal[TURN] = -0.2 * ahead * gait * (1 - 0.35 * chase) + 0.05 * drift * (1 - gait)
  goal[ROLL] = drag * 0.05 + (0.085 + 0.05 * chase) * step * gait + 0.03 * sin(alive * 0.6) * (1 - gait)
  const look = a.calm ? 0 : clamp(angleDelta(m.yaw, Math.atan2(eye.x - p.x, eye.z - p.z)), -1.05, 1.05) * m.alert
  goal[NOD] = mix(0.12 - 0.9 * goal[LEAN] - 0.08 * m.alert + 0.05 * cos(2 * phase - 0.8) * gait, 0.34 + 0.07 * sin(t * 0.6 + a.id * 2), seat)
  goal[LOOK] = look - goal[TURN] * 0.85 + (1 - m.alert) * 0.22 * drift * (1 - 0.6 * seat)
  goal[TILT] = m.tilt * (1 - 0.45 * m.alert) - 0.6 * goal[ROLL] + drag * 0.1 * seat + 0.07 * sin(alive * 1.1) * (1 - 0.5 * seat)
  goal[SIDE] = -(0.03 + 0.012 * chase) * step * gait + 0.016 * drift * (1 - gait) * (1 - seat)
  goal[DROP] = goal[BACK] = 0
  ARMS.forEach((at, i) => {
    const side = i ? 1 : -1, first = side === drag
    // Reaching out with both arms, with one of them, or not at all.
    const reach = m.arms === 0 ? 1 : m.arms === 1 ? (first ? 1.1 : 0.45) : first ? 0.65 : 0.3
    const hunt = m.alert * (0.72 + 0.28 * chase) * (1 - seat)
    const swayed = -side * ahead * gait * mix(0.2, 0.34, chase) * (1 - 0.45 * reach * hunt)
    goal[at + RAISE] = mix(mix(-0.12 - (first ? 0.12 : 0), -1.62, reach * hunt) + swayed + 0.05 * breath + 0.07 * sin(alive * 1.9 + side) * hunt, -0.44, seat)
    goal[at + ROUND] = mix(0.16, -0.05, reach * hunt)
    goal[at + OUT] = 0.11 + 0.05 * hunt + 0.04 * weak + (m.arms === 2 ? 0.16 * chase : 0)
    goal[at + BEND] = mix(mix(first ? -0.5 : -0.24, -0.62, reach * hunt) + 0.5 * min(0, swayed), -0.98, seat)
    goal[at + WRIST] = 0.24 + 0.5 * reach * hunt
  })

  // Blows. The springs lag a little, so the curve runs ahead and lands in time.
  const s = a.side || drag
  let lunge = 0
  if (action) {
    const keys = blows[action.kind], at = a.attack + 0.05, w = smooth(0, action.wind * 0.8, at) * (1 - smooth(action.contact + 0.16, action.end + 0.05, at))
    const key = track(keys, at)
    lunge = smooth(action.wind, action.contact, at) * (1 - smooth(action.contact + 0.08, action.end, at))
    ARMS.forEach((to, i) => {
      const from = (i ? 1 : -1) === s ? 0 : 5
      for (let k = 0; k < 5; k++) goal[to + k] = mix(goal[to + k], key[from + k], w)
      spring(to, to + 5, mix(12, from ? 26 : 36, w), 0.9)
    })
    goal[LEAN] = mix(goal[LEAN], key[10], w)
    goal[TURN] = mix(goal[TURN], s * key[11], w)
    goal[ROLL] = mix(goal[ROLL], s * key[12], w)
    goal[BACK] = key[13] * w
    goal[DROP] = key[14] * w
    // The face stays on its victim, whatever the shoulders do.
    goal[NOD] = mix(goal[NOD], 0.05 - 0.85 * key[10], w)
    goal[LOOK] = look - 0.9 * goal[TURN]
    goal[TILT] = mix(goal[TILT], s * (0.2 - 0.34 * lunge), w)
    spring(LEAN, NOD, 28, 0.9)
    spring(NOD, SIDE, 18, 0.7)
    spring(SIDE, ARM, 24, 0.9)
  }
  // Reeling takes a moment longer than the pause in the simulation.
  const reel = seat ? 0 : m.power * smooth(0, 0.13, m.since) * (1 - smooth(0.22, 0.62, m.since))
  if (m.since < 0.6 && !action) spring(ARM, SIZE, 8.5, 0.42)

  // Heads turn further than any neck allows. Nobody in the class seems to mind.
  if (a.stare > 0) {
    const to = clamp(angleDelta(m.yaw, Math.atan2(eye.x - p.x, eye.z - p.z)), -2.75, 2.75)
    goal[LOOK] = mix(goal[LOOK], to * 0.92, a.stare)
    goal[NOD] = mix(goal[NOD], 0.04 - goal[LEAN] * 0.5, a.stare)
    goal[TILT] = mix(goal[TILT], 0.2 * sin(a.id * 2.1), a.stare)
    spring(NOD, SIDE, 17, 0.8)
  }
  // A congregation with the same uncanny beat. These targets go through
  // the same joint springs as the classroom, including the recovery.
  if(a.deck?.church) {
    const g=a.gesture, beat=sin(t*14), lift=a.lookUp||0
    goal[NOD]-=lift*.74
    if (a.mesmer && g === 'growl') {
      goal[LOOK] = -goal[TURN]
      goal[TILT] = -0.09 + 0.035 * beat
    }
    if(g==='sleep'||g==='bow') {
      goal[NOD]=.76
      goal[LEAN]=g==='sleep'?.61+.07*sin(t*6):.34
    }
    if(g==='nod')goal[NOD]+=.38*sin(t*8)
    if(g==='laugh'||g==='sing'){
      goal[NOD]-=.28
      goal[LEAN]+=(g==='laugh'?.134*beat:.064*sin(t*3))
      goal[ROLL]+=.09*sin(t*6)
    }
    for(const [i,at] of ARMS.entries()){
      if(g==='clap'){
        goal[at+RAISE]=-.83
        goal[at+ROUND]=.41+.32*beat
        goal[at+OUT]=.025
        goal[at+BEND]=-1.02
      }else if(g==='climb'||g==='growl'||g==='point'&&!i||g==='throw'&&!i){
        goal[at+RAISE]=g==='climb'?-2.4+.52*sin(t*11+i*PI):g==='throw'?-2.31:-1.41-lift*.85
        goal[at+BEND]=-.23
      }
    }
    if(g)spring(NOD,SIZE,26,.82)
  }
  // The visitors of the match. One beat for the whole block, as they have practised it for years.
  let hop = 0
  if (a.deck?.fans && a.gesture) {
    const g = a.gesture, song = sin(t * 3.3), clap = sin(t * 8.4), own = sin(t * 7.2 + a.id * 1.3), k = a.breathing || 0
    const set = (at, raise, round, out, bend, wrist = 0.2) => {
      goal[at + RAISE] = raise
      goal[at + ROUND] = round
      goal[at + OUT] = out
      goal[at + BEND] = bend
      goal[at + WRIST] = wrist
    }
    const [right, left] = ARMS
    if (g === 'sing') {
      goal[NOD] -= 0.3
      goal[ROLL] += 0.13 * song
      goal[SIDE] += 0.05 * song
      for (const at of ARMS) set(at, -2.62 + 0.12 * own, 0.1, 0.24, -0.3, -0.2)
    } else if (g === 'clap') {
      goal[NOD] -= 0.12
      for (const at of ARMS) set(at, -2.2, 0.34 + 0.3 * clap, 0.02, -0.62)
    } else if (g === 'cheer') {
      hop = 0.26 * abs(own)
      goal[NOD] -= 0.35
      for (const at of ARMS) set(at, -2.7 + 0.3 * own, 0, 0.42, -0.25, -0.3)
    } else if (g === 'chase') {
      goal[LEAN] += 0.12
      for (const [i, at] of ARMS.entries()) set(at, mix(goal[at + RAISE], -1.35 + 0.3 * sin(phase + i * PI), 0.8), 0, 0.14, -0.42, 0.5)
    } else if (g === 'growl') {
      goal[LEAN] += 0.2
      for (const [i, at] of ARMS.entries()) set(at, -1.62 + 0.24 * sin(t * 9 + i * 2 + a.id), 0.05, 0.12, -0.2, 0.6)
    } else if (g === 'ready' || g === 'dive') {
      const dive = min(1, abs(a.tip || 0) * 1.6)
      goal[LEAN] = mix(0.42 + 0.03 * own, 0, dive)
      goal[NOD] = mix(-0.2, -0.05, dive)
      goal[DROP] = mix(-0.13 + 0.015 * own, 0, dive)
      for (const at of ARMS) set(at, mix(-0.62, -2.85, dive), -0.1, mix(0.62, 0.1, dive), mix(-0.75, -0.05, dive), -0.2)
    } else if (g === 'crouch') {
      // The announcement of a tackle: low, both arms far back, the face on the ball.
      goal[LEAN] = 0.72 + 0.03 * sin(t * 31)
      goal[NOD] = -0.52
      goal[LOOK] = goal[TILT] = 0
      goal[DROP] = -0.3
      for (const at of ARMS) set(at, 0.95 + 0.06 * sin(t * 27), 0.05, 0.42, -0.28, 0.5)
    } else if (g === 'slide') {
      goal[LEAN] = 0.34
      goal[NOD] = 0.42
      goal[TILT] = 0
      for (const [i, at] of ARMS.entries()) set(at, i ? -0.7 : 0.5, 0, i ? 0.5 : 0.95, -0.4, 0.3)
    } else if (g === 'drum') {
      const hit = sin(t * 20.94)
      goal[LEAN] = 0.02 + 0.05 * hit
      goal[NOD] += 0.14 * hit
      const up = 0.5 + 0.5 * hit
      set(right, mix(-0.26, -0.95, up), mix(-0.52, -0.35, up), mix(0.42, 0.18, up), mix(-1.88, -1.75, up), 0.1)
      set(left, -0.81, -0.66, 0.22, -2.03, 0.05)
    } else if (g === 'breathe') {
      // He grows, the shoulders come up, then everything goes into the megaphone.
      goal[LEAN] = -0.3 * k
      goal[NOD] = -0.05 - 0.3 * k
      goal[DROP] = 0.03 * k
      goal[LOOK] = -goal[TURN]
      goal[TILT] = 0
      set(right, -0.35 - 0.5 * k, -0.2, 0.55 + 0.35 * k, -0.7)
      set(left, -0.81, -0.66, 0.22, -2.03, 0.05)
    } else if (g === 'dizzy') {
      goal[LEAN] = 0.36 + 0.1 * sin(t * 2.7)
      goal[ROLL] = 0.24 * sin(t * 4.1)
      goal[NOD] = 0.42 + 0.2 * sin(t * 5.3)
      goal[TILT] = 0.4 * sin(t * 3.2)
      goal[SIDE] += 0.05 * sin(t * 4.1)
      for (const at of ARMS) set(at, -0.15 + 0.2 * sin(t * 3.7), 0.1, 0.32, -0.3)
    }
    if (g !== 'dizzy' && g !== 'sing') spring(0, SIZE, g === 'drum' ? 34 : 22, 0.85)
  }
  if (a.deck?.fans && a.lookUp) goal[NOD] -= a.lookUp * 0.9
  if (a.tutor) {
    // Small strokes on the board, or an arm stretched out at whoever moved.
    const { writes = 0, points = 0 } = a, at = ARMS[0], busy = max(writes, points)
    const stroke = sin(t * 13) + 0.6 * sin(t * 21.7)
    goal[at + RAISE] = mix(mix(goal[at + RAISE], -1.72 + 0.05 * stroke, writes), -1.52, points)
    goal[at + ROUND] = mix(mix(goal[at + ROUND], -0.1 - 0.07 * sin(t * 8.3), writes), -0.05, points)
    goal[at + BEND] = mix(mix(goal[at + BEND], -0.42 - 0.07 * stroke, writes), -0.04, points)
    if (busy) spring(at, at + 5, mix(10, 38, busy), 0.85)
  }
  const current = a.shocked > 0 ? min(1, a.shocked * 5) : 0
  if (current) {
    // The current bends the arms and throws the head back.
    goal[LEAN] = mix(goal[LEAN], -0.2, current)
    goal[NOD] = mix(goal[NOD], -0.42, current)
    for (const at of ARMS) {
      goal[at + RAISE] = mix(goal[at + RAISE], -0.5, current)
      goal[at + OUT] = mix(goal[at + OUT], 0.42, current)
      goal[at + BEND] = mix(goal[at + BEND], -1.5, current)
      goal[at + WRIST] = mix(goal[at + WRIST], 0.9, current)
    }
    spring(0, SIZE, 24, 0.8)
  }

  // The feet, in the frame of the body.
  const alongX = sin(m.yaw), alongZ = cos(m.yaw)
  const floorAt = (x, z) => (ground(p.x + scale * (alongZ * x + alongX * z), p.z + scale * (alongZ * z - alongX * x)) - m.rise + 0.018) / scale
  const duty = mix(0.64, 0.46, chase)
  legs.forEach(({ s: side }, i) => {
    const at = feet[i], bad = side === drag
    const d = duty + (bad ? -0.05 : 0.05)
    let u = (phase / (2 * PI) + (side > 0 ? 0.5 : 0)) % 1
    if (u < 0) u++
    let lift = tread(at, u, d, 2 * m.length * d * (m.speed < 0.3 ? mix(0.35, 1, m.speed / 0.3) : 1), bad)
    // The weak foot comes round in a small arc, with the toes turned out.
    at.x = side * (mix(0.122, 0.088, gait * chase) + (bad ? 0.045 * at.free * gait : 0))
    at.out = bad ? 0.34 : 0.1
    at.z = mix(side * drag * -0.07, at.z - 0.05 * chase, gait)
    at.pitch *= gait
    lift *= gait
    // One foot catches the weight of the body, or carries a blow forwards.
    if (side === -m.push) {
      at.z -= 0.25 * reel
      lift += 0.07 * sin(clamp(m.since / 0.2, 0, 1) * PI) * min(1, m.power)
    }
    if (lunge) at.z += side === s ? -0.1 * lunge : 0.26 * lunge
    at.z = mix(at.z, 0.43, seat)
    at.y = lift * (1 - seat)
    at.pitch *= 1 - seat
    at.free *= gait
  })

  // The hips. They carry the weight over the standing leg and never float above it.
  const bob = cos(2 * phase) * gait
  let high = 0.868 - 0.045 * chase - 0.02 * ready - 0.035 * weak + mix(-0.013, 0.02, chase) * bob + 0.004 * breath
  if (m.fresh) {
    m.x.set(goal)
    m.fresh = false
  } else if (dt > 0) swing(m, dt)
  const { x } = m

  // Underneath the soles is the real ground, also on stairs and slopes.
  feet.forEach((at, i) => {
    const under = clamp(floorAt(at.x, at.z), -0.16, 0.16)
    m.slope[i] = dt ? follow(m.slope[i], under, 22, dt) : under
    const up = max(0, at.pitch), heel = max(0, -at.pitch)
    const roll = SOLE * cos(at.pitch) + 0.11 * sin(min(up, PI / 2)) + 0.05 * sin(min(heel, PI / 2)) - SOLE
    at.y += 0.091 + m.slope[i] + roll
    at.z += 0.11 * (1 - cos(up)) + SOLE * sin(up)
  })
  high = mix(high, 0.585 / scale, seat) + x[DROP]
  const forwards = x[BACK] + 0.05 * chase + 0.12 * sin(seat * PI)
  if (!seat)
    for (const at of feet) {
      const far = (THIGH + SHIN - 0.008) ** 2 - (at.z - forwards) ** 2
      high = min(high, at.y + sqrt(max(0.02, far)) + 0.25 * at.free)
    }
  // A keeper throws himself flat through the air, around the soles.
  const flat = clamp((a.tip || 0) * 1.35, -1.42, 1.42)
  // Whoever slides lies on the back, with the soles ahead.
  const slide = a.slide || 0
  root.position.set(p.x, m.rise + hop + 0.16 * abs(sin(flat)) - 0.07 * slide, p.z)
  root.rotation.set(-1.24 * slide, m.yaw, -flat, 'YXZ')
  pelvis.position.set(x[SIDE], high, forwards)
  pelvis.rotation.set(
    0.05 * chase,
    (0.1 + 0.05 * chase) * ahead * gait,
    -0.05 * step * gait - 0.05 * weak * drag,
  )
  hips.setFromEuler(pelvis.rotation)
  back.copy(hips).invert()
  legs.forEach((leg, i) => plant(leg, leg.s, feet[i], pelvis, (0.1 + (leg.s === drag ? 0.12 : 0)) * (1 - 0.6 * seat)))

  chest.rotation.set(x[LEAN], x[TURN], x[ROLL])
  skull.position.set(0, 0.647, 0.09)
  skull.rotation.set(x[NOD], x[LOOK], x[TILT])
  arms.forEach(({ s: side, shoulder, elbow, hand }, i) => {
    const at = ARMS[i]
    shoulder.rotation.set(x[at + RAISE], side * x[at + ROUND], side * x[at + OUT])
    elbow.rotation.set(min(0.05, x[at + BEND]), 0, 0)
    hand.rotation.set(x[at + WRIST], -side * 0.45, 0.12 * side)
  })
  // Trembling is faster than any of the springs.
  const shiver = sin(17 * t + a.id) * max(0, sin(2 * t + a.id) - 0.61) + 3.4 * jerk * sin(t * 31)
  skull.rotation.x += 0.09 * shiver - 0.5 * jerk * seat
  skull.rotation.y += 0.05 * shiver
  skull.rotation.z += 0.07 * shiver
  if (jerk)
    for (const { s: side, shoulder, elbow } of arms) {
      shoulder.rotation.x -= 0.3 * jerk * seat
      elbow.rotation.x += 0.4 * jerk * seat * sin(t * 27 + side)
    }
  if (current) {
    const buzz = (n) => current * (sin(t * (63 + n * 9) + a.id + n) * 0.5 + sin(t * (97 - n * 5) + n) * 0.5)
    chest.rotation.x += 0.09 * buzz(1)
    chest.rotation.z += 0.07 * buzz(2)
    skull.rotation.x += 0.14 * buzz(3)
    skull.rotation.z += 0.16 * buzz(4)
    for (const { s: side, shoulder, elbow, hand } of arms) {
      shoulder.rotation.x += 0.12 * buzz(side + 5)
      shoulder.rotation.z += side * 0.08 * buzz(side + 2)
      elbow.rotation.x += 0.2 * buzz(side + 7)
      hand.rotation.x += 0.3 * buzz(side + 3)
    }
  }
  pool.position.set(0, 0.018, forwards)
  pool.scale.set(1, 1, 1)
  if (a.tutor) {
    model.chalk.visible = !a.armed
    model.square.visible = !!a.armed && a.health > 0
    model.lens.opacity = 0.35 + 0.6 * (a.stare || 0)
  }
}

// Whoever dies goes limp. The last movement and the blow decide how they fall.
const corpses = new WeakMap()
function drop(model, a, t, ground, eye) {
  let m = model.motion
  const { root, pelvis, chest, scale, pool } = model, { p } = a
  let body = corpses.get(a)
  if (!body) {
    const seen = m?.actor === a && t - m.t < 0.4 && t > m.t, amount = seen ? m.health : 1
    const before = seen && capture(model), dt = seen ? t - m.t : 0, speed = seen ? m.speed : 0
    live(model, a, t, ground, eye)
    m = model.motion
    const s = sin(m.yaw), c = cos(m.yaw), rise = m.rise
    // The floor of a tram is level and travels along.
    const height = a.deck ? () => 0 : (x, z) => clamp((ground(p.x + scale * (c * x + s * z), p.z + scale * (c * z - s * x)) - rise + 0.018) / scale, -0.9, 0.9)
    // Nobody falls through a wall, or into the arms of the one who struck.
    const x = eye.x - p.x, z = eye.z - p.z, far = Math.hypot(x, z)
    const room = (a.room || Array(8).fill(1.8)).map((d, i) => {
      const facing = (x * sin(m.yaw + (i * PI) / 4) + z * cos(m.yaw + (i * PI) / 4)) / (far || 1)
      return (facing > 0.5 ? min(d, max(0.35, far / facing - 0.75)) : d) / scale
    })
    body = ragdoll(before, capture(model), dt, { seed: a.id + 1, side: m.push, power: 0.75 + 0.35 * amount, speed, height, room })
    body.yaw = m.yaw
    body.turned = m.yaw - a.yaw
    body.rise = rise
    corpses.set(a, body)
    // Somebody who died out of sight is already lying there.
    if (a.fall > 0.2) for (let k = min(a.fall, 3); k > 0; k -= 0.1) body.move(0.1)
  } else {
    if (m?.actor !== a) m = model.motion = remember(a, t)
    body.move(min(0.1, max(0, t - m.t)))
  }
  m.t = t
  m.health = 0
  model.tag.visible = !!a.tag
  body.show(model)
  // Long after the fight the ground takes them back.
  root.position.set(p.x, (a.deck ? p.y : body.rise) - 0.45 * smooth(12.5, 15, a.fall), p.z)
  root.rotation.set(0, a.deck ? a.yaw + body.turned : body.yaw, 0)
  v.set(0, 0.3, 0).applyQuaternion(chest.quaternion).applyQuaternion(pelvis.quaternion)
  pool.position.set(pelvis.position.x + v.x, 0.018, pelvis.position.z + v.z)
  pool.scale.set(1 + 2 * abs(v.x), 1 + 2 * abs(v.z), 1)
  if (a.tutor) {
    model.square.visible = false
    model.lens.opacity = 0.35
  }
}

export const pose = (model, a, t, ground, eye) => (a.fall > 0 ? drop : live)(model, a, t, ground, eye)
