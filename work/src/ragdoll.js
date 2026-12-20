import { Euler, Quaternion } from 'three'
import { clamp, rng, vec } from './utils.js'

// A body without anybody in it: fifteen rigid parts, held together at the joints, that
// fall, hit the ground and come to rest by themselves. Nothing here is a drawn movement.
// Position based dynamics with many tiny steps, see Müller et al., Detailed Rigid Body
// Simulation with Extended Position Based Dynamics (2020).
// Everything happens in the frame of the infected at the moment of death.
const { exp, min, max, round, PI } = Math
const H = 1 / 600, GRAVITY = 9.81
const NECK = vec(0, 0.5, 0.03), FACE = vec(0, 0.647, 0.09)

// name, parent, mass, centre, half size, and the angles between child and parent
// as [x, y, z] from and to. The right side mirrors y and z.
const plan = [
  ['pelvis', null, 13, [0, 0, -0.01], [0.17, 0.11, 0.11]],
  ['chest', 'pelvis', 27, [0, 0.27, 0], [0.19, 0.24, 0.12], [-0.4, -0.55, -0.45], [1.15, 0.55, 0.45]],
  ['skull', 'chest', 5, [0, 0, 0], [0.09, 0.11, 0.1], [-0.75, -1.15, -0.6], [0.75, 1.15, 0.6]],
]
for (const s of [-1, 1])
  plan.push(
    [`shoulder${s}`, 'chest', 2.4, [0, -0.15, 0], [0.06, 0.16, 0.06], [-2.8, -1, -0.12], [0.8, 1, 1.5], s],
    [`elbow${s}`, `shoulder${s}`, 1.6, [0, -0.13, 0], [0.05, 0.14, 0.05], [-2.35, 0, 0], [-0.06, 0, 0], s],
    [`hand${s}`, `elbow${s}`, 0.6, [0, -0.08, 0], [0.05, 0.09, 0.05], [-0.7, -0.7, -0.2], [1.1, -0.2, 0.4], s],
    [`thigh${s}`, 'pelvis', 8.5, [0, -0.2, 0], [0.09, 0.22, 0.09], [-2, -0.75, -0.6], [0.3, 0.75, 1.15], s],
    [`shin${s}`, `thigh${s}`, 3.8, [0, -0.19, -0.005], [0.06, 0.21, 0.06], [0.03, 0, 0], [2.3, 0, 0], s],
    [`foot${s}`, `shin${s}`, 1.3, [0, -0.04, 0.035], [0.06, 0.06, 0.12], [-0.45, -0.35, -0.25], [0.75, 0.35, 0.25], s],
  )
const index = Object.fromEntries(plan.map(([name], i) => [name, i]))

// Where the parts touch the ground: part, place, radius. Heel and ball grip, cloth slides.
const skin = [
  ['pelvis', [-0.1, 0, -0.02], 0.115], ['pelvis', [0.1, 0, -0.02], 0.115], ['pelvis', [0, 0.02, 0.03], 0.1],
  ['chest', [-0.12, 0.4, -0.02], 0.115], ['chest', [0.12, 0.4, -0.02], 0.115], ['chest', [0, 0.36, 0.045], 0.11],
  ['chest', [-0.085, 0.16, 0], 0.125], ['chest', [0.085, 0.16, 0], 0.125],
  ['skull', [0, 0.012, -0.01], 0.099], ['skull', [0, -0.07, 0.05], 0.05], ['skull', [0, -0.02, 0.1], 0.018],
]
for (const s of [-1, 1])
  skin.push(
    [`elbow${s}`, [0, 0.005, 0], 0.066], [`elbow${s}`, [0, -0.225, 0], 0.056],
    [`hand${s}`, [0, -0.08, 0.02], 0.026], [`hand${s}`, [s * -0.02, -0.155, 0], 0.016],
    [`thigh${s}`, [0, -0.2, 0], 0.098],
    [`shin${s}`, [0, 0.005, 0.005], 0.075], [`shin${s}`, [0, -0.2, -0.015], 0.078], [`shin${s}`, [0, -0.38, 0], 0.074],
    [`foot${s}`, [0, -0.066, -0.045], 0.024, 1], [`foot${s}`, [-0.035, -0.066, 0.1], 0.024, 1], [`foot${s}`, [0.035, -0.066, 0.1], 0.024, 1], [`foot${s}`, [0, 0, 0.02], 0.055],
  )
// Limbs lie on each other and on the trunk, not inside.
const apart = [
  ['shin-1', [0, 0, 0], 'shin1', [0, 0, 0], 0.135], ['shin-1', [0, -0.36, 0], 'shin1', [0, -0.36, 0], 0.12],
  ['shin-1', [0, -0.36, 0], 'shin1', [0, -0.15, 0], 0.13], ['shin-1', [0, -0.15, 0], 'shin1', [0, -0.36, 0], 0.13],
  ['thigh-1', [0, -0.25, 0], 'thigh1', [0, -0.25, 0], 0.16],
]
for (const s of [-1, 1])
  for (const [place, r] of [[[0, 0.36, 0], 0.17], [[0, 0.16, 0], 0.185], [[0, 0, 0], 0.18]])
    apart.push([`elbow${s}`, [0, 0, 0], 'chest', place, r + 0.04], [`elbow${s}`, [0, -0.22, 0], 'chest', place, r + 0.02], [`hand${s}`, [0, -0.1, 0], 'chest', place, r - 0.005])

const Q = () => new Quaternion()
const a = vec(), b = vec(), c = vec(), n = vec(), p = vec(), push = vec(), r1 = vec(), r2 = vec(), turn = vec()
const q = Q(), q2 = Q(), dq = Q(), eu = new Euler()

// The part turns by the rotation vector v, a small one.
function rotate(part, v, k = 1) {
  const { x, y, z, w } = part.q, X = v.x * k * 0.5, Y = v.y * k * 0.5, Z = v.z * k * 0.5
  part.q.set(x + X * w + Y * z - Z * y, y + Y * w + Z * x - X * z, z + Z * w + X * y - Y * x, w - X * x - Y * y - Z * z).normalize()
}
function inertia(part, v) {
  return v.applyQuaternion(q.copy(part.q).conjugate()).multiply(part.ease).applyQuaternion(part.q)
}
const weight = (part, r, dir) => {
  a.crossVectors(r, dir)
  b.copy(a)
  return part.light + a.dot(inertia(part, b))
}
// Moves a point of one part by d against a point of the other one, or against the world.
function shift(one, r, d, other, s) {
  const size = d.length()
  if (size < 1e-7) return 0
  n.copy(d).divideScalar(size)
  const w = weight(one, r, n) + (other ? weight(other, s, n) : 0), k = size / w
  p.copy(n).multiplyScalar(k)
  one.x.addScaledVector(p, one.light)
  rotate(one, inertia(one, a.crossVectors(r, p)))
  if (other) {
    other.x.addScaledVector(p, -other.light)
    rotate(other, inertia(other, a.crossVectors(s, p)), -1)
  }
  return k
}
// Turns the child by v against its parent, each one as far as it is light.
function twist(parent, child, v, apply) {
  const size = v.length()
  if (size < 1e-7) return
  n.copy(v).divideScalar(size)
  const w1 = n.dot(inertia(parent, a.copy(n))), w2 = n.dot(inertia(child, b.copy(n)))
  p.copy(n).multiplyScalar(size / (w1 + w2))
  apply(child, inertia(child, a.copy(p)), 1)
  apply(parent, inertia(parent, a.copy(p)), -1)
}
const speedUp = (part, v, k) => part.w.addScaledVector(v, k)
// Rotation vector that leads from one orientation to the other.
function between(out, from, to) {
  dq.copy(to).multiply(q.copy(from).conjugate())
  const s = dq.w < 0 ? -2 : 2
  return out.set(dq.x * s, dq.y * s, dq.z * s)
}
const local = (out, part, at) => out.copy(at).sub(part.centre).applyQuaternion(part.q)

// before and after are the same body one frame apart, see capture(). They give the fall its momentum.
export function ragdoll(before, after, dt, { seed = 1, side = 1, power = 1, speed = 0, height, room = [] }) {
  const random = rng(seed * 7919 + 13)
  const parts = plan.map(([name, parent, mass, centre, half, from, to, s = 1], i) => {
    const [x, y, z] = half, third = mass / 3, now = after[i]
    const part = {
      name, arm: /shoulder|elbow/.test(name), parent: parent && index[parent], light: 1 / mass, centre: vec(...centre),
      ease: vec(1 / (third * (y * y + z * z)), 1 / (third * (x * x + z * z)), 1 / (third * (x * x + y * y))),
      x: vec(), q: now.q.clone(), v: vec(), w: vec(), lastX: vec(), lastQ: Q(), rel: Q(),
      from: from && [from[0], s > 0 ? from[1] : -to[1], s > 0 ? from[2] : -to[2]],
      to: to && [to[0], s > 0 ? to[1] : -from[1], s > 0 ? to[2] : -from[2]],
    }
    part.x.copy(part.centre).applyQuaternion(part.q).add(now.x)
    if (before && dt > 0.001) {
      a.copy(part.centre).applyQuaternion(before[i].q).add(before[i].x)
      part.v.subVectors(part.x, a).divideScalar(dt).clampLength(0, 2.5)
      between(part.w, before[i].q, part.q).divideScalar(dt).clampLength(0, 7)
    }
    return part
  })
  const of = (name) => parts[index[name]]
  // Joints sit where they are in the model, whatever the build of the person.
  parts.forEach((part, i) => {
    if (part.parent == null) return
    const parent = parts[part.parent], neck = part.name === 'skull'
    part.inside = neck ? vec().subVectors(NECK, FACE) : vec()
    const at = neck ? vec().copy(NECK) : vec().copy(after[i].x).sub(after[part.parent].x).applyQuaternion(q.copy(parent.q).conjugate())
    part.socket = at
    part.rel.copy(parent.q).conjugate().multiply(part.q)
  })
  const points = skin.map(([name, at, r, grip]) => ({ part: of(name), at: vec(...at), r, grip: grip ? 1 : 0.62, g: 0, load: 0 }))
  const pairs = apart.map(([one, at, other, to, r]) => ({ one: of(one), at: vec(...at), other: of(other), to: vec(...to), r }))

  // The blow throws some of them over backwards. Others fold up where they stand, or their
  // own weight pulls them forwards. How long the legs still hold makes the rest of the difference.
  const free = (i) => room[i] ?? 2, luck = random() + (free(4) < 1.2 ? 0.45 : 0) - (free(0) < 0.45 ? 0.5 : 0)
  const way = luck < 0.45 ? 'back' : luck < 0.72 ? 'fold' : 'front'
  const hard = clamp(power, 0.5, 2.2), along = { back: -0.55 - 0.6 * random(), fold: -0.25 + 0.35 * random(), front: 0.75 + 0.6 * random() }[way] * hard
  const across = side * (0.25 + 0.75 * random()) * hard * (way === 'back' ? 1 : 0.7)
  for (const part of parts) {
    part.v.z += speed * (way === 'back' ? 0.35 : 0.6)
    // Toppling turns the whole body about the feet, the higher the faster.
    if (way !== 'back') part.v.z += (way === 'front' ? 1.1 + 0.8 * clamp(free(0) - 0.6, 0, 1) : 0.9) * part.x.y
  }
  for (const [name, k] of [['skull', 1.9], ['chest', 1.2], ['pelvis', 0.55], ['shoulder-1', 0.9], ['shoulder1', 0.9]]) {
    of(name).v.z += along * k
    of(name).v.x += across * k
  }
  of('chest').w.y += side * (1.5 + 2.5 * random())
  of('chest').w.x += along * 0.8 + (way === 'back' ? 0 : way === 'front' ? 0.5 : 1.2)
  const legs = [0, 1].map(() => (way === 'fold' ? 0.04 + 0.1 * random() : 0.16 + 0.34 * random()))
  const trunk = way === 'back' ? 0.1 + 0.22 * random() : 0.05 + 0.1 * random()
  // Once limp, knees tip over to one side or fall apart.
  const tip = random() < 0.45 ? [side, side] : [-1, 1]
  const walls = room.map((d, i) => ({ x: Math.sin((i * PI) / 4), z: Math.cos((i * PI) / 4), d: d + 0.3 }))
  const rest = Q()
  const knees = [of('shin-1'), of('shin1')]
  let slack = 1, time = 0, still = 0, left = 0, asleep = false, twitch = 1.6 + 2 * random()

  // How firmly a part is still held in its pose. Life leaves the trunk first, the legs last.
  const tone = (part) => {
    const s = part.name.endsWith('-1') ? 0 : 1, long = /thigh|shin|foot/.test(part.name) ? legs[s] : /chest/.test(part.name) ? trunk : 0.07
    return time < long ? 0.05 * (1 - time / long) ** 1.5 : 0
  }
  function step() {
    time += H
    const limp = clamp((time - 0.45) / 0.5, 0, 1)
    slack = 1 - 0.72 * limp
    if (limp) knees.forEach((knee, i) => (knee.v.x += tip[i] * 2.2 * limp * H * clamp((knee.x.y - 0.12) * 8, 0, 1)))
    for (const part of parts) {
      part.lastX.copy(part.x)
      part.lastQ.copy(part.q)
      part.v.y -= GRAVITY * H
      part.x.addScaledVector(part.v, H)
      rotate(part, part.w, H)
    }
    for (const part of parts) {
      if (part.parent == null) continue
      const parent = parts[part.parent], firm = part.firm
      // The angles first, the joint itself has the last word.
      q2.copy(parent.q).conjugate().multiply(part.q)
      eu.setFromQuaternion(q2)
      const { from, to } = part
      const x = clamp(eu.x, from[0], to[0]), y = clamp(eu.y, from[1], to[1]), z = clamp(eu.z, from[2], to[2])
      if (x !== eu.x || y !== eu.y || z !== eu.z) {
        rest.copy(parent.q).multiply(q2.setFromEuler(eu.set(x, y, z)))
        twist(parent, part, between(turn, part.q, rest).multiplyScalar(0.4).clampLength(0, 0.03), rotate)
      }
      if (firm) {
        rest.copy(parent.q).multiply(part.rel)
        twist(parent, part, between(turn, part.q, rest).multiplyScalar(firm).clampLength(0, 0.02), rotate)
      }
      local(r1, part, part.inside)
      r2.copy(part.socket).sub(parent.centre).applyQuaternion(parent.q)
      push.copy(parent.x).add(r2).sub(part.x).sub(r1)
      shift(part, r1, push, parent, r2)
    }
    for (const { one, at, other, to, r } of pairs) {
      local(r1, one, at)
      local(r2, other, to)
      push.copy(one.x).add(r1).sub(other.x).sub(r2)
      const d = push.length()
      if (d >= r || d < 0.001) continue
      shift(one, r1, push.multiplyScalar(min(r - d, 0.0025) / d), other, r2)
    }
    for (const point of points) {
      const { part, at } = point
      local(r1, part, at)
      point.load = 0
      const deep = point.g + point.r - part.x.y - r1.y
      if (deep > 0) {
        // Where the point was before this step. What was already inside comes out gently.
        c.copy(at).sub(part.centre).applyQuaternion(part.lastQ).add(part.lastX)
        const old = max(0, point.g + point.r - c.y)
        r1.y -= point.r
        point.load = shift(part, r1, push.set(0, max(0, deep - old) + min(old, 0.8 * H), 0))
        local(r1, part, at)
        push.set(c.x - part.x.x - r1.x, 0, c.z - part.x.z - r1.z)
        const slide = push.length(), w = (r1.y -= point.r, weight(part, r1, n.copy(push).divideScalar(slide || 1)))
        // Held in place, or slowed down as much as the weight on it allows.
        const most = point.load * w * point.grip * (point.grip === 1 ? slack : 1)
        if (slide > most) push.multiplyScalar(most / slide)
        shift(part, r1, push)
      }
      for (const wall of walls) {
        const over = (part.x.x + r1.x) * wall.x + (part.x.z + r1.z) * wall.z + point.r * 0.6 - wall.d
        if (over > 0) shift(part, r1, push.set(-wall.x, 0, -wall.z).multiplyScalar(min(over, 2.5 * H)))
      }
    }
    for (const part of parts) {
      part.v.subVectors(part.x, part.lastX).divideScalar(H).clampLength(0, 8)
      between(part.w, part.lastQ, part.q).divideScalar(H).clampLength(0, 26)
    }
    // Flesh does not swing freely. Muscles, clothes and joints swallow most of it.
    const loss = 1 - exp(-9 * H), swing = 1 - exp(-4 * H)
    for (const part of parts) if (part.parent != null) {
      const parent = parts[part.parent]
      twist(parent, part, turn.subVectors(parent.w, part.w).multiplyScalar(part.arm ? swing : loss), speedUp)
    }
    for (const { part, load } of points) if (load) part.w.multiplyScalar(1 - 2.2 * H)
  }

  return {
    parts,
    get asleep() {
      return asleep
    },
    get time() {
      return time
    },
    move(dt) {
      // Not quite over yet. Once or twice something still moves.
      if (asleep && time > twitch && time < 9) {
        const s = random() < 0.5 ? -1 : 1
        of(`hand${s}`).w.x += 9
        of(`elbow${s}`).w.x -= 4
        of(`foot${-s}`).w.x += 5
        if (random() < 0.5) of('skull').w.y += 5 * s
        twitch = time + 0.18 + 3.5 * random()
        asleep = false
        still = 0
      }
      if (asleep) return void (time += dt)
      for (const point of points) {
        local(a, point.part, point.at).add(point.part.x)
        point.g = height(a.x, a.z)
      }
      for (const part of parts) part.firm = part.parent == null ? 0 : tone(part)
      left = min(left + dt, 0.12)
      for (let k = round(left / H); k > 0; k--, left -= H) step()
      let most = 0
      for (const part of parts) most = max(most, part.v.length() + 0.15 * part.w.length())
      still = most < 0.09 ? still + dt : 0
      // Sooner or later everybody lies still, even across a kerb.
      if (time > 2.5) for (const part of parts) {
        const calm = exp(-dt * (time - 2.5) * 5)
        part.v.multiplyScalar(calm)
        part.w.multiplyScalar(calm)
      }
      if (still > 0.35 || time > 6) {
        asleep = true
        for (const part of parts) part.v.set(0, 0, 0), part.w.set(0, 0, 0)
      }
    },
    // Back to the groups of the model, each one relative to its parent.
    show({ pelvis, chest, skull, arms, legs }) {
      const hips = of('pelvis'), trunk = of('chest'), top = of('skull')
      pelvis.position.copy(hips.centre).negate().applyQuaternion(hips.q).add(hips.x)
      pelvis.quaternion.copy(hips.q)
      const relative = (group, name) => {
        const part = of(name)
        group.quaternion.copy(parts[part.parent].q).conjugate().multiply(part.q)
      }
      relative(chest, 'chest')
      relative(skull, 'skull')
      skull.position.copy(top.x).sub(trunk.x).applyQuaternion(q.copy(trunk.q).conjugate()).add(trunk.centre)
      skull.position.x /= chest.scale.x
      for (const { s, shoulder, elbow, hand } of arms) {
        relative(shoulder, `shoulder${s}`)
        relative(elbow, `elbow${s}`)
        relative(hand, `hand${s}`)
      }
      for (const { s, thigh, shin, foot } of legs) {
        relative(thigh, `thigh${s}`)
        relative(shin, `shin${s}`)
        relative(foot, `foot${s}`)
      }
    },
  }
}

// Place and direction of every part in the frame of the body.
export function capture({ pelvis, chest, skull, arms, legs }) {
  const list = {}
  const add = (name, group, parent, scale) => {
    const from = list[parent], x = group.position.clone()
    if (scale) x.x *= scale
    list[name] = from ? { x: x.applyQuaternion(from.q).add(from.x), q: from.q.clone().multiply(group.quaternion) } : { x, q: group.quaternion.clone() }
  }
  add('pelvis', pelvis)
  add('chest', chest, 'pelvis')
  add('skull', skull, 'chest', chest.scale.x)
  for (const { s, shoulder, elbow, hand } of arms) {
    add(`shoulder${s}`, shoulder, 'chest', chest.scale.x)
    add(`elbow${s}`, elbow, `shoulder${s}`)
    add(`hand${s}`, hand, `elbow${s}`)
  }
  for (const { s, thigh, shin, foot } of legs) {
    add(`thigh${s}`, thigh, 'pelvis')
    add(`shin${s}`, shin, `thigh${s}`)
    add(`foot${s}`, foot, `shin${s}`)
  }
  return plan.map(([name]) => list[name])
}
