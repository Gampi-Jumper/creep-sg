import { stadiumRadius } from './arenaPlan.js'

// The ball and the keeper in the frame of the stadium, see arenaPlan.js. The goal in
// question stands in the east, at u 52.5. Everything here works without a picture.
export const goal = { u: 52.5, half: 3.66, bar: 2.44 }
export const radius = 0.11
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const { hypot, abs, sign, exp } = Math

export function nachspielzeit(random) {
  const ball = { u: 0, v: 0, y: radius, du: 0, dv: 0, dy: 0, held: false, roll: 0 }
  // dive runs from 0 to 1 while he throws himself to one side. Afterwards he has to get up.
  const keeper = { u: goal.u - 1.1, v: 0, dive: 0, side: 1, down: 0 }
  const match = { ball, keeper, goals: 0, place, tick, shoot }
  let cold = 0, touched = 0, shot = null, stride = 0, scored = 0
  function place(u, v) {
    Object.assign(ball, { u, v, y: radius, du: 0, dv: 0, dy: 0, held: false })
    cold = scored = 0
    shot = null
  }
  // Straight ahead, higher when looking up. Running adds a little.
  function shoot({ u, v }, pitch = 0, run = 0) {
    if (!ball.held) return false
    const speed = 19.5 + 0.5 * run
    Object.assign(ball, { held: false, du: u * speed, dv: v * speed, dy: clamp(1.4 + 17 * (pitch + 0.03), 0.4, 8) })
    cold = 0.45
    shot = null
    return true
  }
  function dribble(me, dt) {
    stride += dt * (2 + 1.7 * me.pace)
    // The faster, the further the ball gets ahead of the foot.
    const ahead = 0.56 + (0.06 + 0.075 * me.pace) * (0.5 - 0.5 * Math.cos(stride * 2))
    const k = 1 - exp(-15 * dt), u = me.u + me.look.u * ahead, v = me.v + me.look.v * ahead
    const du = (u - ball.u) * k, dv = (v - ball.v) * k
    ball.u += du
    ball.v += dv
    ball.y = radius
    ball.du = du / dt
    ball.dv = dv / dt
    ball.dy = 0
  }
  function fly(dt, events) {
    const before = { u: ball.u, v: ball.v }
    const speed = hypot(ball.du, ball.dv)
    if (ball.y > radius + 0.01 || ball.dy > 0) {
      ball.dy -= 9.81 * dt
      ball.y += ball.dy * dt
      if (ball.y < radius) {
        ball.y = radius
        ball.dy = ball.dy < -1.2 ? -0.52 * ball.dy : 0
        ball.du *= 0.86
        ball.dv *= 0.86
      }
    } else if (speed > 0) {
      // Wet turf
      const slow = Math.max(0, speed - (1.5 + 0.09 * speed) * dt) / speed
      ball.du *= slow
      ball.dv *= slow
    }
    ball.u += ball.du * dt
    ball.v += ball.dv * dt
    const { u, half, bar } = goal
    if (before.u < u && ball.u >= u && ball.du > 0) {
      const k = (u - before.u) / (ball.u - before.u || 1), at = before.v + (ball.v - before.v) * k
      const wood = abs(abs(at) - half) < 0.15 && ball.y < bar + 0.1 || abs(ball.y - bar) < 0.13 && abs(at) < half
      if (wood) {
        ball.u = u - 0.05
        ball.du *= -0.55
        ball.dv += 3 * (random() - 0.5)
        events.push('post')
      } else if (abs(at) < half && ball.y < bar) {
        scored = 1
        match.goals++
        events.push('goal')
      }
    }
    if (ball.u > u && scored) {
      // The net takes the speed out of it.
      if (ball.u > u + 1.9) {
        ball.u = u + 1.9
        ball.du = 0
      }
      ball.du *= exp(-6 * dt)
      ball.dv *= exp(-6 * dt)
      ball.v = clamp(ball.v, -half + 0.2, half - 0.2)
      return
    }
    // The boards around the pitch
    if (stadiumRadius(ball.u, ball.v) > 6.1) {
      const du = Math.max(0, abs(ball.u) - 52) * sign(ball.u), dv = Math.max(0, abs(ball.v) - 33) * sign(ball.v), l = hypot(du, dv) || 1
      const out = (ball.du * du + ball.dv * dv) / l
      ball.u = before.u
      ball.v = before.v
      if (out > 0) {
        ball.du -= (1.5 * out * du) / l
        ball.dv -= (1.5 * out * dv) / l
      }
      if (out > 3) events.push('board')
    }
  }
  function guard(dt, events) {
    const awake = match.goals > 0, speed = hypot(ball.du, ball.dv), away = keeper.u - ball.u
    if (keeper.down > 0) {
      keeper.down -= dt
      if (keeper.down < 0.5) keeper.dive = Math.max(0, keeper.down / 0.5)
    } else {
      if (ball.held || scored || ball.du <= 6 || ball.u < 15 || away <= 0) shot = null
      else if (!shot) shot = { nerve: (awake ? 0.2 : 0.25) + 0.08 * random(), guess: 0.6 * (random() - 0.5) }
      if (keeper.dive && !shot) keeper.down = 1.1
      const left = away / ball.du, at = shot && ball.v + ball.dv * left + shot.guess
      if (shot && abs(at) < goal.half + 0.8) {
        if ((shot.nerve -= dt) <= 0) {
          const way = at - keeper.v
          // A few steps first. He only throws himself when there is no time left for them.
          if (!keeper.dive && left < 0.5 && abs(way) > 0.45) keeper.side = sign(way) || 1
          const leap = keeper.dive > 0 || (left < 0.5 && abs(way) > 0.45)
          if (leap) keeper.dive = Math.min(1, keeper.dive + dt / 0.24)
          const pace = (leap ? (awake ? 5.6 : 5.1) : 2.9) * dt
          keeper.v += clamp(way, -pace, pace)
        }
      } else if (!keeper.dive) {
        // Side to side with the ball, but always a little late.
        const near = clamp((ball.u - 8) / 24, 0, 1), pace = (awake ? 2.5 : 1.95) * dt
        keeper.v += clamp(clamp(ball.v * 0.42, -2.5, 2.5) * near - keeper.v, -pace, pace)
        // Whoever comes too close has him at their feet.
        const out = !scored && ball.u > 44.6 && hypot(ball.u - keeper.u, ball.v - keeper.v) < 8 ? 46.2 : goal.u - 1.1
        keeper.u += clamp(out - keeper.u, -3 * dt, 3.4 * dt)
      }
    }
    // Hands and body, also of somebody who already lies there.
    const d = hypot(ball.u - keeper.u, ball.v - keeper.v), span = keeper.dive > 0.3 ? 0.95 : 0.62
    const passing = ball.u > keeper.u - Math.max(0.35, speed * dt) && ball.u < keeper.u + 0.5 && abs(ball.v - keeper.v) < span
    if (!scored && ball.y < (keeper.down > 0 ? 0.8 : 2.25) && touched <= 0 && (passing || d < 0.7)) {
      const kick = ball.held || speed < 7 ? 13 : 0.45 * speed
      Object.assign(ball, { held: false, u: Math.min(ball.u, keeper.u - 0.4), du: -kick * (0.6 + 0.4 * random()), dv: (random() < 0.5 ? -1 : 1) * kick * (0.35 + 0.4 * random()), dy: 1.5 + 2 * random() })
      cold = 0.5
      touched = 0.6
      shot = null
      keeper.down = Math.max(keeper.down, keeper.dive ? 1.1 : 0.35)
      events.push('saved')
    }
  }
  // me: { u, v, pace, look }. others: places of everybody who wants the ball as well.
  function tick(dt, me, others = []) {
    const events = []
    cold -= dt
    touched -= dt
    if (ball.held) dribble(me, dt)
    else fly(dt, events)
    ball.roll += hypot(ball.du, ball.dv) * dt / radius
    guard(dt, events)
    if (scored) return events
    const speed = hypot(ball.du, ball.dv)
    if (!ball.held && cold <= 0 && ball.y < 0.8 && speed < 13 && hypot(me.u - ball.u, me.v - ball.v) < 0.95) {
      ball.held = true
      events.push('taken')
    }
    if (touched > 0) return events
    for (const o of others) {
      const u = ball.u - o.u, v = ball.v - o.v, d = hypot(u, v)
      if (d > 0.62 || ball.y > 1.75) continue
      const fast = !ball.held && speed > 8
      if (fast && cold > 0.33) continue
      // Off somebody's back, or away with a clumsy foot.
      const kick = fast ? speed * 0.35 : 7 + 3 * random(), turn = (random() - 0.5) * 1.4
      const x = d > 0.01 ? u / d : 1, z = d > 0.01 ? v / d : 0, c = Math.cos(turn), s = Math.sin(turn)
      Object.assign(ball, { held: false, du: (x * c - z * s) * kick, dv: (x * s + z * c) * kick, dy: fast ? 1.5 : 0.8 })
      cold = 0.7
      touched = 0.9
      events.push(fast ? 'blocked' : 'stolen')
      break
    }
    return events
  }
  return match
}
