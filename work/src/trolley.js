import { rise } from './hub.js'
import { angleDelta, clamp, vec } from './utils.js'

// A heavy luggage trolley. The person behind it holds the bar, the front swings
// after the view. Stairs shake the load, and gravity does the rest.
export const handle = 1.18
const walk = 1.75, sprint = 3.1, reverse = -0.8
// Above this speed steps and bumps loosen the suitcases.
export const gentle = 1.3

// settle(body, x, y, z) puts a body on the floor and keeps it inside the walls.
export function trolley(settle) {
  const cart = {
    p: vec(),
    radius: 0.42,
    tunnel: null,
    heading: 0,
    speed: 0,
    held: false,
    brake: true,
    grade: 0,
    shake: 0,
    reach: handle,
    travelled: 0,
    events: [],
    place, grab, release, push, roll, heave, bump,
    get stairs() {
      return Math.abs(cart.grade) > 0.1
    },
  }
  const dirX = (h = cart.heading) => Math.sin(h), dirZ = (h = cart.heading) => -Math.cos(h)
  const old = vec(), mine = vec()

  function place({ x, y, z, yaw, tunnel = null }) {
    cart.p.set(x, y, z)
    Object.assign(cart, { tunnel, heading: yaw, speed: 0, held: false, brake: true, grade: 0, shake: 0, travelled: 0 })
    cart.events.length = 0
  }
  function grab(player) {
    const x = cart.p.x - player.p.x, z = cart.p.z - player.p.z
    cart.heading = Math.atan2(x, -z)
    cart.reach = Math.hypot(x, z)
    cart.held = true
    cart.brake = false
    cart.speed = 0
  }
  function release() {
    if (cart.held && Math.abs(cart.speed) > 1.6) bump((Math.abs(cart.speed) - 1.2) * 0.2)
    cart.held = false
  }
  function heave() {
    if (cart.grade <= 0.1) return false
    cart.speed = Math.min(1.55, Math.max(0, cart.speed) + 1)
    return true
  }
  // Anything that jolts the load. A full shake costs a suitcase.
  function bump(amount) {
    cart.shake += amount
    if (cart.shake < 1) return
    cart.shake = 0.3
    cart.events.push('drop')
  }
  function slope() {
    cart.grade = rise(cart.tunnel, cart.p, dirX(), dirZ())
  }
  // Moves along the heading and notices walls. Returns false when stuck.
  function advance(dt) {
    const step = cart.speed * dt
    if (!step) return
    old.copy(cart.p)
    cart.p.x += dirX() * step
    cart.p.z += dirZ() * step
    settle(cart, old.x, old.y, old.z)
    const gone = ((cart.p.x - old.x) * dirX() + (cart.p.z - old.z) * dirZ()) / dt
    const lost = Math.abs(cart.speed) - Math.abs(gone)
    if (lost > Math.abs(cart.speed) * 0.45) {
      if (lost > 1.2) {
        bump((lost - 0.7) * 0.42)
        cart.events.push('crash')
      }
      cart.speed = gone * 0.5
    }
    cart.travelled += Math.abs(gone) * dt
    rattle(dt)
  }
  function rattle(dt) {
    const fast = Math.abs(cart.speed) - gentle
    if (cart.stairs && fast > 0) bump(fast * 0.48 * dt)
    else cart.shake = Math.max(0, cart.shake - 0.1 * dt)
  }
  function push(player, dt, keys) {
    const from = mine.copy(player.p), tunnel = player.tunnel, last = cart.p.clone(), deep = cart.tunnel
    slope()
    const v = cart.speed
    if (cart.grade > 0.1) {
      // Uphill the legs only hold the weight. Every heave gains a step or two.
      cart.speed -= (keys.push ? 1.9 : 2.5) * dt
      if (keys.push && cart.speed < 0) cart.speed = Math.min(0, v + 5 * dt)
      cart.speed = Math.max(-2.4, cart.speed)
    } else if (cart.grade < -0.1) {
      cart.speed += 1.35 * dt
      if (keys.pull) cart.speed = Math.max(0.25, cart.speed - 4.4 * dt)
      cart.speed = Math.min(4, cart.speed)
    } else {
      const boost = player.boost ?? 1
      const goal = keys.push ? (keys.run ? sprint : walk) * boost : keys.pull ? reverse : 0
      const rate = keys.pull && v > 0 ? 3.8 : goal > v ? 1.7 : 1.1
      cart.speed += clamp(goal - v, -rate * dt, rate * dt)
    }
    // The front follows the view, slowly at speed and hardly at all on steps.
    const limit = (cart.stairs ? 0.7 : clamp(2.5 - 0.5 * Math.abs(cart.speed), 1, 2.5)) * dt
    const turn = clamp(angleDelta(cart.heading, player.yaw), -limit, limit)
    if (Math.abs(turn) > 1e-5) {
      const h = cart.heading + turn
      old.copy(cart.p)
      cart.p.x = player.p.x + dirX(h) * cart.reach
      cart.p.z = player.p.z + dirZ(h) * cart.reach
      const x = cart.p.x, z = cart.p.z
      settle(cart, old.x, old.y, old.z)
      if (Math.hypot(cart.p.x - x, cart.p.z - z) > 0.05) {
        cart.p.copy(old)
        cart.tunnel = deep
      } else {
        cart.heading = h
        // A tall stack does not like sharp bends at a run.
        const pull = (Math.abs(turn) / dt) * Math.abs(cart.speed)
        if (!cart.stairs && pull > 1.5) bump((pull - 1.5) * 0.6 * dt)
      }
    }
    cart.reach += (handle - cart.reach) * Math.min(1, 7 * dt)
    advance(dt)
    // The person walks behind the bar and slides along the same walls.
    player.p.x = cart.p.x - dirX() * cart.reach
    player.p.z = cart.p.z - dirZ() * cart.reach
    settle(player, from.x, from.y, from.z)
    const x = cart.p.x - player.p.x, z = cart.p.z - player.p.z, d = Math.hypot(x, z)
    if (d < 0.62 || d > 2.4) {
      player.p.copy(from)
      player.tunnel = tunnel
      cart.p.copy(last)
      cart.tunnel = deep
      cart.speed = 0
    } else if (Math.abs(d - cart.reach) > 0.02) cart.heading = Math.atan2(x, -z)
    player.v.set((player.p.x - from.x) / dt, 0, (player.p.z - from.z) / dt)
  }
  // Nobody at the bar: the brake holds on the flat, but not on stairs.
  function roll(dt) {
    if (cart.held || cart.brake && !cart.speed && !cart.tunnel) return
    slope()
    if (cart.stairs) cart.speed = clamp(cart.speed - Math.sign(cart.grade) * 1.7 * dt, -3.6, 3.6)
    else cart.speed -= clamp(cart.speed, -3 * dt, 3 * dt)
    advance(dt)
  }
  return cart
}
