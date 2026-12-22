import { stadiumRadius } from './arenaPlan.js'

// Football in the frame of the stadium, see arenaPlan.js: one player against five guests and
// their keeper. They defend the goal in the east, at u 52.5. The one in the west is empty.
// Everything here works without a picture.
export const goal = { u: 52.5, half: 3.66, bar: 2.44 }
export const radius = 0.11
// Holding the button: seconds until it is full, the good part of it, and where it goes off by itself.
export const shot = { time: 0.95, gold: [0.68, 0.88], most: 1.14 }
// A tackle is announced by crouching down. The lane is where the slide will end.
export const tackle = { wait: 0.62, quick: 0.52, fixed: 0.2, time: 0.36, speed: 9.4, lie: 1.35, rest: 2.1, near: 3.1 }
const lineup = {
  us: [[-1, 9.6], [5, -9], [6, 9], [22, -7], [25, 7]],
  guests: [[0.75, 0], [5, -9.5], [5, 9.5], [21, -7], [24, 7]],
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const { hypot, abs, sign, exp, min, max } = Math
const away = (a, b) => hypot(a.u - b.u, a.v - b.v)

export function nachspielzeit(random) {
  // owner is the guest who leads the ball, held is the player.
  const ball = { u: 0, v: 0, y: radius, du: 0, dv: 0, dy: 0, held: false, owner: null, roll: 0 }
  // dive runs from 0 to 1 while he throws himself to one side. Afterwards he has to get up.
  const keeper = { u: goal.u - 1.1, v: 0, dive: 0, side: 1, down: 0 }
  const guests = lineup.us.map(([u, v], id) => ({ id, u, v, du: 0, dv: 0, state: 'run', left: 0, rest: 0, to: { u: -1, v: 0 }, look: { u: -1, v: 0 }, passed: false }))
  const match = {
    ball, keeper, guests, goals: 0, against: 0, charge: null, hold: 0, still: false,
    place, kickoff, tick, press, release, blast, scare,
    // A ball on its way to a goal still counts after the final whistle.
    get flying() {
      return !!mine && !ball.held && !ball.owner && ball.du > 7 && ball.u < goal.u
    },
  }
  match.meant = null
  let cold = 0, touched = 0, save = null, stride = 0, scored = 0, safe = 0, mine = false, last = null, lunge = 0
  function place(u, v) {
    Object.assign(ball, { u, v, y: radius, du: 0, dv: 0, dy: 0, held: false, owner: null })
    cold = scored = 0
    save = match.charge = null
    mine = false
  }
  // Everybody back to their half. The side that has just conceded a goal begins.
  function kickoff(side, hold = side === 'us' ? 3.5 : 1.3) {
    place(0, 0)
    lineup[side].forEach(([u, v], i) => Object.assign(guests[i], { u, v: v + (i ? 2 * (random() - 0.5) : 0), du: 0, dv: 0, state: 'run', left: 0, rest: 0.8 * random(), passed: false }))
    Object.assign(keeper, { u: goal.u - 1.1, v: 0, dive: 0, down: 0 })
    match.hold = hold
    match.waits = side === 'us'
    if (side === 'guests') own(guests[0])
    safe = 0.6
  }

  // ---- the ball ----
  function press() {
    if (!ball.held) return false
    match.charge = 0
    return true
  }
  // Straight ahead, higher when looking up. Held for too long it goes over the bar.
  function release() {
    const k = match.charge
    match.charge = null
    if (k == null || !ball.held || !last) return null
    const [from, to] = shot.gold, golden = k >= from && k <= to, wild = max(0, k - to) / (shot.most - to)
    const turn = wild ? (0.05 + 0.13 * wild) * (random() < 0.5 ? -1 : 1) : 0, c = Math.cos(turn), s = Math.sin(turn)
    const speed = golden ? 25 : wild ? 26 : 9 + 17 * k, { look, pitch = 0 } = last
    Object.assign(ball, {
      held: false, du: (look.u * c - look.v * s) * speed, dv: (look.u * s + look.v * c) * speed,
      dy: clamp(1.4 + 17 * (pitch + 0.03), 0.4, 7) + (wild ? 4.6 + 4 * wild : 0),
    })
    cold = 0.45
    save = null
    mine = true
    return golden ? 'golden' : wild ? 'wild' : 'soft'
  }
  function own(g) {
    Object.assign(ball, { held: false, owner: g, dy: 0, y: radius })
    Object.assign(g, { state: 'run', left: 0, passed: false, look: { u: -1, v: 0 } })
    match.charge = match.meant = null
    mine = false
    save = null
  }
  function loose(u, v, speed, dy = 0.6) {
    const l = hypot(u, v) || 1
    Object.assign(ball, { held: false, owner: null, du: (u / l) * speed, dv: (v / l) * speed, dy })
    match.charge = null
    mine = false
  }
  function dribble(me, dt) {
    stride += dt * (2 + 1.7 * me.pace)
    // The faster, the further the ball gets ahead of the foot.
    const ahead = 0.56 + (0.06 + 0.075 * me.pace) * (0.5 - 0.5 * Math.cos(stride * 2))
    lead(me.u + me.look.u * ahead, me.v + me.look.v * ahead, dt)
  }
  function lead(u, v, dt) {
    const k = 1 - exp(-15 * dt), du = (u - ball.u) * k, dv = (v - ball.v) * k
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
      const slow = max(0, speed - (1.5 + 0.09 * speed) * dt) / speed
      ball.du *= slow
      ball.dv *= slow
    }
    ball.u += ball.du * dt
    ball.v += ball.dv * dt
    const { half, bar } = goal, end = sign(ball.du) || 1, u = end * goal.u
    if (!scored && (before.u - u) * end < 0 && (ball.u - u) * end >= 0) {
      const k = (u - before.u) / (ball.u - before.u || 1), at = before.v + (ball.v - before.v) * k
      const wood = (abs(abs(at) - half) < 0.15 && ball.y < bar + 0.1) || (abs(ball.y - bar) < 0.13 && abs(at) < half)
      if (wood) {
        ball.u = u - 0.05 * end
        ball.du *= -0.55
        ball.dv += 3 * (random() - 0.5)
        events.push('post')
      } else if (abs(at) < half && ball.y < bar) {
        scored = end
        if (end > 0) match.goals++
        else match.against++
        events.push(end > 0 ? 'goal' : 'against')
      }
    }
    if (scored && ball.u * scored > goal.u) {
      // The net takes the speed out of it.
      if (ball.u * scored > goal.u + 1.9) {
        ball.u = scored * (goal.u + 1.9)
        ball.du = 0
      }
      ball.du *= exp(-6 * dt)
      ball.dv *= exp(-6 * dt)
      ball.v = clamp(ball.v, -half + 0.2, half - 0.2)
      return
    }
    // The boards around the pitch
    if (stadiumRadius(ball.u, ball.v) > 6.1) {
      const du = max(0, abs(ball.u) - 52) * sign(ball.u), dv = max(0, abs(ball.v) - 33) * sign(ball.v), l = hypot(du, dv) || 1
      const out = (ball.du * du + ball.dv * dv) / l
      ball.u = before.u
      ball.v = before.v
      if (out > 0) {
        ball.du -= (1.5 * out * du) / l
        ball.dv -= (1.5 * out * dv) / l
      }
      if (out > 3) events.push('board')
      mine = false
    }
  }

  // ---- the keeper ----
  function guard(dt, events) {
    const awake = match.goals > 0, speed = hypot(ball.du, ball.dv), gap = keeper.u - ball.u, free = !ball.held && !ball.owner
    if (keeper.down > 0) {
      keeper.down -= dt
      if (keeper.down < 0.5) keeper.dive = max(0, keeper.down / 0.5)
    } else {
      if (!free || scored || ball.du <= 6 || ball.u < 15 || gap <= 0) save = null
      else if (!save) save = { nerve: (awake ? 0.08 : 0.12) + 0.3 * random() ** 1.5, guess: 1.5 * (random() - 0.5), fooled: random() < (awake ? 0.07 : 0.13) }
      if (keeper.dive && !save) keeper.down = 1.1
      const left = gap / ball.du, at = save && (ball.v + ball.dv * left) * (save.fooled ? -0.7 : 1) + save.guess
      if (save && abs(at) < goal.half + 0.8) {
        if ((save.nerve -= dt) <= 0) {
          const way = at - keeper.v
          // A few steps first. He only throws himself when there is no time left for them.
          if (!keeper.dive && left < 0.5 && abs(way) > 0.45) keeper.side = sign(way) || 1
          const leap = keeper.dive > 0 || (left < 0.5 && abs(way) > 0.45)
          if (leap) keeper.dive = min(1, keeper.dive + dt / 0.24)
          const pace = (leap ? (awake ? 6.5 : 5.9) : 2.9) * dt
          keeper.v += clamp(way, -pace, pace)
        }
      } else if (!keeper.dive) {
        // Side to side with the ball, but always a little late.
        const near = clamp((ball.u - 8) / 24, 0, 1), pace = (awake ? 2.5 : 2.1) * dt
        keeper.v += clamp(clamp(ball.v * 0.42, -2.5, 2.5) * near - keeper.v, -pace, pace)
        // Whoever comes too close has him at their feet.
        const out = !scored && !ball.owner && ball.u > 43.6 && away(ball, keeper) < 9 ? 46.2 : goal.u - 1.1
        keeper.u += clamp(out - keeper.u, -3 * dt, 3.6 * dt)
      }
    }
    // Hands and body, also of somebody who already lies there.
    const d = away(ball, keeper), span = keeper.dive > 0.3 ? 0.95 : 0.62
    const passing = ball.du > 0 && ball.u > keeper.u - max(0.35, speed * dt) && ball.u < keeper.u + 0.5 && abs(ball.v - keeper.v) < span
    if (!scored && !ball.owner && ball.y < (keeper.down > 0 ? 0.8 : 2.25) && touched <= 0 && (passing || d < 0.7)) {
      const kick = ball.held || speed < 7 ? 13 : 0.45 * speed
      ball.u = min(ball.u, keeper.u - 0.4)
      loose(-(0.6 + 0.4 * random()), (random() < 0.5 ? -1 : 1) * (0.35 + 0.4 * random()), kick, 1.5 + 2 * random())
      cold = 0.5
      touched = 0.6
      save = null
      keeper.down = max(keeper.down, keeper.dive ? 1.1 : 0.35)
      events.push('saved')
    }
  }

  // ---- the guests ----
  const steer = (g, u, v, pace, dt) => {
    const x = u - g.u, z = v - g.v, d = hypot(x, z), k = d > 0.15 ? (pace * min(1, 0.25 + d / 1.4)) / d : 0
    let du = x * k, dv = z * k
    for (const o of guests) {
      const a = g.u - o.u, b = g.v - o.v, l = hypot(a, b)
      if (o === g || l > 1.7 || l < 0.01) continue
      du += (a / l) * (1.7 - l) * 2
      dv += (b / l) * (1.7 - l) * 2
    }
    const s = 1 - exp(-6 * dt)
    g.du += (du - g.du) * s
    g.dv += (dv - g.dv) * s
    walk(g, g.du * dt, g.dv * dt)
  }
  function walk(g, du, dv) {
    g.u = clamp(g.u + du, -51, 51)
    g.v = clamp(g.v + dv, -34, 34)
  }
  const watch = (g, at, dt = 1) => {
    const u = at.u - g.u, v = at.v - g.v, l = hypot(u, v) || 1, k = min(1, 9 * dt)
    g.look = { u: g.look.u + (u / l - g.look.u) * k, v: g.look.v + (v / l - g.look.v) * k }
  }
  function stagger(g, time) {
    Object.assign(g, { state: 'reel', left: time, du: 0, dv: 0, rest: tackle.rest })
  }
  // Towards the empty goal, around whoever stands in the way.
  function carry(g, dt, me, events) {
    const near = away(g, me), awake = match.goals > 0
    if (g.state === 'aim') {
      watch(g, { u: -goal.u, v: g.goal }, dt)
      lead(g.u + g.look.u * 0.6, g.v + g.look.v * 0.6, dt)
      if ((g.left -= dt) > 0) return
      g.state = 'run'
      loose(-goal.u - g.u, g.goal - g.v, 17.5, 1.2 + 1.4 * random())
      cold = 0.12
      touched = 0.3
      events.push('shot')
      return
    }
    if (g.u < -31 && abs(g.v) < 22) {
      Object.assign(g, { state: 'aim', left: awake ? 0.7 : 0.85, du: 0, dv: 0, goal: (random() - 0.5) * 2 * goal.half * 1.18 })
      events.push('threat')
      return
    }
    // One pass per ball, if somebody runs free further ahead.
    if (!g.passed && near < 3.6) {
      g.passed = true
      const mates = guests.filter((o) => {
        const d = away(o, g)
        if (o === g || o.state !== 'run' || o.u > g.u - 2 || d < 6 || d > 26) return false
        const k = clamp(((me.u - g.u) * (o.u - g.u) + (me.v - g.v) * (o.v - g.v)) / (d * d), 0, 1)
        return hypot(g.u + (o.u - g.u) * k - me.u, g.v + (o.v - g.v) * k - me.v) > 1.5
      })
      if (mates.length && random() < (awake ? 0.75 : 0.5)) {
        const o = mates[Math.floor(random() * mates.length)], d = away(o, g)
        loose(o.u + o.du * 0.6 - g.u, o.v + o.dv * 0.6 - g.v, 9 + 0.35 * d, 0.7)
        Object.assign(o, { rest: 1 })
        cold = 0.2
        touched = 0.35
        match.meant = o
        events.push('pass')
        return
      }
    }
    let v = g.v * 0.55
    if (near < 8 && me.u < g.u + 1) v = g.v + (sign(g.v - me.v) || 1) * (9 - near) * 1.5
    steer(g, g.u - 6, clamp(v, -30, 30), awake ? 4.45 : 4.2, dt)
    watch(g, { u: g.u + g.du, v: g.v + g.dv }, dt)
    lead(g.u + g.look.u * 0.66, g.v + g.look.v * 0.66, dt)
  }
  function play(dt, me, events) {
    const awake = match.goals > 0, { owner } = ball
    if (match.hold > 0) {
      match.hold -= dt
      if (ball.held && match.waits) match.hold = min(match.hold, 0.25)
      for (const g of guests) {
        g.du = g.dv = 0
        watch(g, g === owner ? { u: -50, v: 0 } : me, dt)
      }
      return
    }
    lunge -= dt
    // Where the ball will be in a moment. The two closest ones go for it, everybody else covers.
    const soon = { u: ball.u + ball.du * 0.35, v: ball.v + ball.dv * 0.35 }
    const ready = guests.filter((g) => g.state === 'run' && g !== owner)
    const close = [...ready].sort((a, b) => away(a, soon) - (a.role === 'press') * 2 - away(b, soon) + (b.role === 'press') * 2)
    const striker = ready.reduce((a, b) => (!a || b.u < a.u ? b : a), null)
    ready.forEach((g) => (g.role = ''))
    if (!owner && close[0]) close[0].role = 'press'
    const cover = !owner && close.find((g) => !g.role && g !== striker)
    if (cover) cover.role = ball.held ? 'cover' : 'press'
    let line = 0
    for (const g of guests) {
      g.rest -= dt
      const d = away(g, ball)
      if (g.state === 'crouch') {
        if (g.left > tackle.fixed) {
          watch(g, { u: ball.u + ball.du * 0.12, v: ball.v + ball.dv * 0.12 })
          g.to = g.look
        }
        g.du *= exp(-9 * dt)
        g.dv *= exp(-9 * dt)
        walk(g, g.du * dt, g.dv * dt)
        if ((g.left -= dt) <= 0) {
          const l = hypot(g.to.u, g.to.v) || 1
          Object.assign(g, { state: 'slide', left: tackle.time, to: { u: g.to.u / l, v: g.to.v / l }, hit: false })
          events.push('slide')
        }
      } else if (g.state === 'slide') {
        walk(g, g.to.u * tackle.speed * dt, g.to.v * tackle.speed * dt)
        if (!g.hit && safe <= 0 && ball.y < 0.7 && (d < 0.62 || (ball.held && away(g, me) < 0.62))) {
          g.hit = true
          if (ball.held && away(g, me) < 0.95) events.push('felled')
          else if (ball.held) events.push('stolen')
          if (!ball.owner) {
            // Whoever loses the ball in a tackle loses it to somebody.
            const o = guests.filter((o) => o !== g && o.state === 'run').sort((a, b) => away(a, ball) - away(b, ball))[0]
            const l = o ? away(o, ball) || 1 : 99, k = l < 14 ? 0.8 : 0
            const mate = (axis) => (k ? ((o[axis] - ball[axis]) / l) * k : 0) + 0.4 * (random() - 0.5)
            loose(g.to.u * (1 - k) + mate('u'), g.to.v * (1 - k) + mate('v'), 8)
            cold = 0.6
          }
        }
        if ((g.left -= dt) <= 0) Object.assign(g, { state: 'lie', left: tackle.lie * (0.85 + 0.3 * random()), du: 0, dv: 0 })
      } else if (g.state === 'lie' || g.state === 'reel') {
        if ((g.left -= dt) <= 0) Object.assign(g, { state: 'run', rest: tackle.rest * (awake ? 0.6 : 0.85) })
      } else if (g === owner) {
        carry(g, dt, me, events)
      } else {
        const fast = awake ? 4.5 : 4.2
        if (owner) {
          // One goes with him on the other side, the rest stays behind.
          if (g === striker || g.id === (owner.id + 1) % guests.length) steer(g, max(-44, owner.u - 9), -(sign(owner.v) || 1) * 8, 4.1, dt)
          else steer(g, max(owner.u + 11, 14 + 5 * (g.id % 3)), ((g.id % 3) - 1) * 9, 3, dt)
        } else if (g.role === 'press') {
          if (ball.held) {
            // Between the player and the goal, close enough to wait for a mistake.
            const u = goal.u - ball.u, v = -ball.v, l = hypot(u, v) || 1, back = g.rest > 0 ? 2.4 : 0.6
            steer(g, soon.u + (u / l) * back, soon.v + (v / l) * back, fast, dt)
          } else steer(g, soon.u, soon.v, fast + 0.25, dt)
        } else if (g.role === 'cover') {
          const u = goal.u - ball.u, v = -ball.v, l = hypot(u, v) || 1, far = min(7.5, l * 0.5)
          steer(g, ball.u + (u / l) * far, ball.v + (v / l) * far, fast - 0.3, dt)
        } else if (g === striker) steer(g, clamp(ball.u - 13, -24, 18), -(sign(ball.v) || 1) * 9, 3.2, dt)
        else {
          const s = line++ % 2 ? 1 : -1
          steer(g, clamp(ball.u + 15, 0, 43), clamp(ball.v * 0.45 + s * 5.5, -18, 18), 3.6, dt)
        }
        watch(g, g.role || hypot(g.du, g.dv) < 1 ? ball : { u: g.u + g.du, v: g.v + g.dv }, dt)
        if (ball.held && d < tackle.near && g.rest <= 0 && lunge <= 0 && safe <= 0) {
          Object.assign(g, { state: 'crouch', left: awake ? tackle.quick : tackle.wait, long: awake ? tackle.quick : tackle.wait })
          // One after the other, or there would be no way out.
          lunge = awake ? 0.75 : 1.05
          events.push('crouch')
        }
      }
    }
    if (touched > 0 || ball.y > 1.75 || ball.owner) return
    for (const g of guests) {
      if (g.state !== 'run') continue
      const d = away(g, ball), speed = hypot(ball.du, ball.dv)
      if (ball.held) {
        // Whoever runs into them loses it without any tackle.
        if (d > 0.45 || safe > 0) continue
        own(g)
        events.push('stolen')
        return
      }
      if (d > 0.62 || cold > 0.33) continue
      if (speed > (match.meant === g ? 22 : 13)) {
        ball.u = g.u + ((ball.u - g.u) / (d || 1)) * 0.63
        ball.v = g.v + ((ball.v - g.v) / (d || 1)) * 0.63
        loose(ball.u - g.u, ball.v - g.v, speed * 0.35, 1.5)
        touched = 0.5
        events.push('blocked')
      } else {
        own(g)
        events.push('theirs')
      }
      return
    }
  }
  // Louder than all of them: everybody close to the player reels, and a led ball is free again.
  function blast(me, reach) {
    let hit = 0
    for (const g of guests) {
      const d = away(g, me)
      if (d > reach) continue
      hit++
      const u = (g.u - me.u) / (d || 1), v = (g.v - me.v) / (d || 1)
      if (ball.owner === g) {
        loose(-u + (random() - 0.5), -v + (random() - 0.5), 2.4)
        touched = 0.8
        cold = 0.1
      }
      walk(g, u * 1.8, v * 1.8)
      stagger(g, 1.5)
    }
    return hit
  }
  // In the dark one of them comes closer: between the player and the goal, ready to jump.
  function scare(me) {
    const g = guests.filter((o) => o.state === 'run' && ball.owner !== o).sort((a, b) => away(b, me) - away(a, me))[0]
    if (!g || me.u > 40) return null
    const u = goal.u - me.u, v = -me.v, l = hypot(u, v) || 1
    Object.assign(g, { u: me.u + (u / l) * 4.4, v: me.v + (v / l) * 4.4, du: 0, dv: 0, look: { u: -u / l, v: -v / l }, to: { u: -u / l, v: -v / l }, state: 'crouch', left: 1.05, long: 1.05 })
    lunge = 1.6
    return g
  }
  // me: { u, v, pace, look, pitch }. others: places of fans who have got onto the pitch.
  function tick(dt, me, others = []) {
    const events = []
    last = me
    cold -= dt
    touched -= dt
    safe -= dt
    if (match.charge != null) {
      if (!ball.held) match.charge = null
      else if ((match.charge += dt / shot.time) >= shot.most) events.push(release())
    }
    if (ball.held) dribble(me, dt)
    else if (!ball.owner) fly(dt, events)
    ball.roll += (hypot(ball.du, ball.dv) * dt) / radius
    guard(dt, events)
    if (!match.still && !scored) play(dt, me, events)
    if (scored) return events
    const speed = hypot(ball.du, ball.dv), d = away(me, ball)
    if (!ball.held && cold <= 0 && ball.y < 0.8 && d < 0.95 && (ball.owner ? match.hold <= 0 : speed < 13)) {
      if (ball.owner) stagger(ball.owner, 0.9)
      Object.assign(ball, { held: true, owner: null })
      mine = false
      safe = 0.7
      events.push('taken')
    } else if (!ball.held && !ball.owner && !mine && speed >= 13 && d < 0.7 && ball.y < 1.9) {
      // In the way of a shot
      loose(ball.u - me.u, ball.v - me.v, 4)
      cold = 0.25
      events.push('cleared')
    }
    if (touched > 0 || ball.owner) return events
    for (const o of others) {
      const u = ball.u - o.u, v = ball.v - o.v, l = hypot(u, v)
      if (l > 0.62 || ball.y > 1.75) continue
      const fast = !ball.held && speed > 8
      if (fast && cold > 0.33) continue
      // Off somebody's back, or away with a clumsy foot.
      const kick = fast ? speed * 0.35 : 7 + 3 * random(), turn = (random() - 0.5) * 1.4
      const x = l > 0.01 ? u / l : 1, z = l > 0.01 ? v / l : 0, c = Math.cos(turn), s = Math.sin(turn)
      const had = ball.held
      loose(x * c - z * s, x * s + z * c, kick, fast ? 1.5 : 0.8)
      cold = 0.7
      touched = 0.9
      events.push(had ? 'stolen' : 'blocked')
      break
    }
    return events
  }
  return match
}
