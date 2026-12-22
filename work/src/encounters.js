import { hearing, loudness, pause } from './groan.js'
import { advanceAttack, beginAttack, interrupt, paces, paralyse } from './infectedAttack.js'
import { pod } from './awakening.js'
import { gap, streetNavigation } from './streetNavigation.js'
import { vec, clamp, angleDelta, rng, TAU } from './utils.js'
import { world } from './hub.js'
import { venues } from './venuePlan.js'
import { newSeed } from './patrols.js'
import { current, smoke, vigour, voice, weapons } from './inventory.js'
import { mouths, underNavigation } from './underNavigation.js'

const along = (p, d) => ({ x: p.x + d * Math.sin(p.yaw), z: p.z - d * Math.cos(p.yaw) })
// Fixed patrols, one of each kind. The random ones follow in patrols.js.
// The mini-map shows everybody nearby, see marks().
export const origins = [
  along(pod, 23),
  { x: -27, z: -241 },
  world(84, 42),
  { x: 450, z: -382 },
  { x: -41, z: 1 },
  along(venues[0], 9),
  along(venues[2], 10),
  { x: -100, z: -921 },
  { x: -953, z: 718 },
]
const direction = (a, b) => Math.atan2(b.x - a.x, b.z - a.z)
const outside = (p) => !p.school && !p.mall && !p.church && !p.tunnel && !p.bore && !p.ride && !p.coach

// The raised bat stops every hit from the front, but two or three of them use up
// the strength. A broken guard has to recover before it can be raised again.
export const guardArc = 0.9
const guardCost = { swipe: 0.34, hook: 0.42, rush: 0.5 }
const guardBack = 0.35

function actor(home, id, kind) {
  return {
    id,
    kind,
    home,
    p: home.clone(),
    yaw: direction(home, pod),
    health: vigour.infected,
    stride: id,
    pace: 0,
    wait: 1.25 + id * 0.23,
    route: [],
    think: 0,
    forget: 0,
    alert: false,
    cooldown: 0,
    attack: 0,
    action: null,
    previous: null,
    counter: false,
    side: 0,
    recoilTime: 0.2,
    stagger: 0,
    // Seconds left with the current of the hammer in the body, and in the smoke of the censer.
    shocked: 0,
    slowed: 0,
    fall: 0,
    room: null,
    foot: 0,
    random: rng(212 + id * 491),
    // Below the platforms, and the stairs taken to get there.
    tunnel: null,
    mouth: null,
    // A lure is a spot that attracts more than the player does.
    lure: null,
    chew: 0,
    // On board of a tram or in class, see deck.js and schulzimmer.js. sit falls from 1 to 0 while getting up.
    deck: null,
    sit: 0,
    calm: false,
    restless: false,
    // Follows a script of the mission instead of the player. thrown: pushed away for a moment.
    scripted: false,
    thrown: null,
    turning: 0,
    // Seconds until the next groan. Staggered, or a whole group would start at once.
    breath: 0.4 + (id % 7) * 0.6,
    age: 0,
  }
}

export function encounters(player, bag, sound, nav = streetNavigation(player), fixed = origins, scatter = null) {
  let anchors = fixed
  let base = fixed.length
  const actors = new Array(anchors.length)
  const active = []
  // Defeated patrols by anchor index. They stay away when a saved game is resumed.
  const fallen = new Set()
  // Only a mission brings anybody below the platforms.
  const below = new Map()
  const navOf = (a) => {
    if (a.deck) return a.deck
    if (!a.tunnel) return nav
    if (!below.has(a.tunnel)) below.set(a.tunnel, { ...underNavigation(a.tunnel), mouths: mouths(a.tunnel) })
    return below.get(a.tunnel)
  }
  const on = (deck) => (deck.inside ? deck.inside() : deck.room ? !!player.school : !!player.ride)
  const reached = () => outside(player) || (game.under && !!player.tunnel && !player.ride) || (!!game.aboard && on(game.aboard))
  const level = (a) => (a.deck ? on(a.deck) : a.tunnel === (player.tunnel || null))
  const game = {
    actors,
    fallen,
    begin,
    health: 100,
    hits: 0,
    dying: 0,
    hurt: 0,
    hit: 0,
    swing: 0,
    // Strength from 0 to 1, how far the bat is raised, and the kick of a blocked hit.
    guard: 1,
    raise: 0,
    jolt: 0,
    spent: false,
    // Battery of the emergency hammer, 1 is ready.
    charge: 1,
    threat: false,
    // Both hands on something else.
    busy: false,
    cycle: 1,
    seed: 0,
    get blocking() {
      return game.raise > 0.8
    },
    hold(on) {
      if (on && game.busy) game.letGo?.()
      held = on
    },
    get ready() {
      return bag.armed && !game.busy && !player.story.locked && !game.dying && (!player.ride || !!game.aboard)
    },
    strike() {
      // With a ticket in view the click is a verdict, not a blow.
      if (game.onStrike?.()) return
      if (game.busy) game.letGo?.()
      if (!game.ready || game.swing || game.raise > 0.3 || game.eating) return
      game.swing = 0.0001
      blow = weapons[bag.equipped]
    },
    // The left button is up again.
    release: () => game.onRelease?.(),
    step,
    // Hunted by a mission: the ordinary patrols step aside until dismiss().
    siege: false,
    under: false,
    // The deck of the tram on which the player can fight.
    aboard: null,
    get guests() {
      return actors.slice(base).filter(Boolean)
    },
    summon(place, kind, tunnel = null) {
      const p = navOf({ tunnel }).spawn(place)
      if (!p) return null
      const a = actor(p, actors.length, kind)
      a.tunnel = tunnel
      actors.push(a)
      return a
    },
    // A passenger at place s, z of a tram. They stay calm until somebody rouses them.
    board(deck, s, z, kind, { y, ...more } = {}) {
      const a = actor(vec(), actors.length, kind)
      deck.put(a.p, s, z, y)
      Object.assign(a, { deck, calm: true }, more)
      actors.push(a)
      return a
    },
    rouse(a, cooldown, turning = 0) {
      Object.assign(a, { calm: false, restless: false, alert: true, think: 0, cooldown, turning })
      speak(a, 'hunting')
    },
    cry: (a, mood) => speak(a, mood),
    // Something thrown at the player. No block helps, but it hardly hurts.
    bruise: (amount, from) => wound(amount, from),
    // Everybody on their feet within r metres, also those who still wait at their place.
    marks(p, r) {
      const list = []
      for (let i = game.siege ? base : 0; i < actors.length; i++) {
        const a = actors[i]
        if (a ? !a.health : a === false || fallen.has(i)) continue
        const at = a ? a.p : anchors[i], d = gap(at, p)
        if (d < r && (a || d >= 54)) list.push({ x: at.x, z: at.z, alert: !!a?.alert })
      }
      return list
    },
    // Puts a guest somewhere else, when it has lost the way.
    bring(a, place, tunnel = null) {
      const p = navOf({ tunnel }).spawn(place)
      if (!p) return
      a.p.copy(p)
      a.tunnel = tunnel
      a.route = []
      a.search = null
      a.age = 0
    },
    visible: (a) => level(a) && navOf(a).sight(player.p, a.p),
    shove: (a, dx, dz) => navOf(a).move(a.p, dx, dz),
    hurl,
    knock(a, amount) {
      hurt(a, amount)
      if (a.health) a.stagger = a.recoilTime = Math.max(0.85, a.shocked)
    },
    stand: (place) => nav.spawn(place),
    besiege(under = false) {
      game.siege = true
      game.under = under
      game.aboard = null
      actors.length = base
      actors.fill(null)
    },
    dismiss() {
      game.siege = game.under = false
      game.aboard = null
      actors.length = base
      invincible = 2
    },
    // The fight is over, but the calm ones stay where they are.
    settle() {
      game.siege = game.under = false
      game.aboard = null
    },
    // Noise draws everybody nearby to a point.
    alarm(p, radius = 24) {
      let count = 0
      for (const a of actors) {
        if (!a?.health || gap(a.p, p) > radius) continue
        a.last = a.p.clone().set(p.x, a.p.y, p.z)
        a.forget = 9
        a.think = 0
        count++
      }
      return count
    },
  }
  // Resolve horizontal contact before the normal city collision pass so
  // neither the player nor the camera can walk through a living character.
  player.avoidContact = (p, velocity, dt) => {
    if (!reached()) return
    for (const a of actors) {
      if (!a?.health || Math.abs(p.y - a.p.y) > 1.1) continue
      const x = p.x - a.p.x,
        z = p.z - a.p.z
      const distance = Math.hypot(x, z)
      // Somebody who sits in class lets others squeeze past.
      const room = a.calm && (a.deck?.room || a.deck?.slim) ? 0.46 : 1.06
      if (distance > room + 0.1 || distance < 0.0001) continue
      const speed = (x * velocity.x + z * velocity.z) / distance
      const separation = Math.min(2.2, (room - distance) / dt)
      if (speed < separation) {
        velocity.x += (x * (separation - speed)) / distance
        velocity.z += (z * (separation - speed)) / distance
      }
    }
  }
  player.squeeze = (from, to) => (game.aboard ? game.aboard.blocked(game.guests, from, to) : to)
  let invincible = 0
  let held = false
  let rest = 0
  let blow = weapons.bat
  function begin({ health = 100, cycle = 1, fallen: gone = [], pose = null, seed }, died = false) {
    bag.reset(died)
    // Every new game and every cycle scatters the infected anew.
    game.seed = Number.isInteger(seed) ? seed : newSeed()
    anchors = scatter ? [...fixed, ...scatter(game.seed)] : fixed
    actors.length = base = anchors.length
    game.siege = game.under = game.busy = false
    game.aboard = null
    actors.fill(null)
    fallen.clear()
    for (const i of gone) fallen.add(i)
    player.lamp = false
    player.story.reset()
    player.reset(pod)
    // A short grace period, as a saved game may resume next to a patrol.
    invincible = pose ? 3 : 0
    held = player.guarding = false
    rest = 0
    Object.assign(game, {
      guard: 1,
      raise: 0,
      jolt: 0,
      spent: false,
      charge: 1,
      health,
      dying: 0,
      hurt: 0,
      hit: 0,
      swing: 0,
      threat: false,
      cycle,
    })
  }
  function damage(a) {
    if (invincible > 0 || game.dying) return
    const { p, yaw } = player
    const side = Math.abs(angleDelta(yaw, Math.atan2(a.p.x - p.x, p.z - a.p.z)))
    if (game.blocking && side < guardArc) {
      game.guard = Math.max(0, game.guard - (guardCost[a.action?.kind] ?? 0.34) * (weapons[bag.equipped]?.block ?? 1))
      game.jolt = 1
      rest = 1.2
      game.spent = !game.guard
      sound.effect(game.spent ? 'break' : 'block')
      return
    }
    game.hits++
    invincible = 1.15
    wound(25, a.p)
  }
  function wound(amount, from) {
    if (game.dying) return
    game.hurt = 0.56
    game.health = Math.max(0, game.health - amount)
    game.onImpact?.(from, true)
    sound.effect('hurt')
    if (!game.health) {
      // A mission ends at its own start instead of in the capsule.
      if (game.onDefeat?.()) return
      player.clear()
      game.dying = 0.001
      game.swing = game.raise = 0
    }
  }
  // Resolve the targets at the contact frame, after the wind-up. Check visibility
  // again here, as either side may have rounded a corner or stepped away.
  function contact() {
    if (!reached()) return
    game.onSwing?.()
    const { p, yaw, pitch } = player
    const arc = blow.sweep || 0.68
    const targets = []
    for (const a of actors) {
      if (!a?.health) continue
      const d = gap(a.p, p)
      if (d > blow.reach || Math.abs(p.y - a.p.y) > 1 || a.calm || a.sit > 0.5) continue
      const bearing = Math.atan2(a.p.x - p.x, p.z - a.p.z), delta = Math.abs(angleDelta(yaw, bearing))
      const aim = Math.atan2(a.p.y + 1.35 - (p.y + 1.66), Math.max(0.6, d))
      if (delta > arc || Math.abs(pitch - aim) > 0.84 || !level(a) || !navOf(a).sight(p, a.p)) continue
      targets.push({ a, bearing, score: d + delta * 1.5 })
    }
    targets.sort((a, b) => a.score - b.score)
    // A thrust goes on in a straight line, behind the first one.
    const struck = targets.filter((t) => !blow.line || Math.abs(angleDelta(targets[0].bearing, t.bearing)) < blow.line).slice(0, blow.targets)
    for (const { a } of struck) {
      hurt(a, blow.damage * (game.power || 1) * (a.tender || 1))
      if (blow.shout && a.health) hurl(a, p, voice.push, 0.8)
    }
    // Everybody within earshot knows now where the voice came from.
    if (blow.shout) {
      game.onShout?.()
      game.alarm(p, voice.noise)
    }
    if (blow.shock && struck.length && game.charge >= 1) discharge(struck[0].a)
    // The smoke reaches further than the censer, and also those it did not hit.
    if (blow.smoke) {
      const clouded = actors.filter((a) => a?.health && !a.calm && gap(a.p, p) < blow.reach + 0.6 && Math.abs(p.y - a.p.y) < 1 && level(a))
      for (const a of clouded) a.slowed = smoke.time
      game.onSmoke?.(clouded)
    }
  }
  // The first one gets the full current, the closest ones around him the rest of it.
  function discharge(a) {
    game.charge = 0
    const others = actors
      .filter((b) => b?.health && b !== a && !b.calm && !(b.sit > 0.5) && b.deck === a.deck && b.tunnel === a.tunnel && Math.abs(b.p.y - a.p.y) < 1.2 && gap(a.p, b.p) < current.radius && navOf(a).sight(a.p, b.p))
      .sort((b, c) => gap(a.p, b.p) - gap(a.p, c.p))
      .slice(0, current.jumps)
    if (a.health) paralyse(a, a.chief ? current.chief : current.stun)
    for (const b of others) paralyse(b, b.chief ? Math.min(current.chief, current.others) : current.others)
    game.onShock?.(a, others)
    sound.chime?.('zap')
  }
  // Pushes somebody away from a place, by so many metres. Those on their feet reel for a while.
  function hurl(a, from, metres, daze = 0) {
    const x = a.p.x - from.x, z = a.p.z - from.z, d = Math.hypot(x, z) || 1, time = 0.34
    a.thrown = { x: ((x / d) * metres) / time, z: ((z / d) * metres) / time, left: time }
    if (a.calm || a.shocked > daze) return
    Object.assign(a, { action: null, attack: 0, stagger: Math.max(a.stagger, daze), recoilTime: daze, cooldown: daze + 0.3, route: [], search: null })
  }
  function hurt(a, amount) {
    const { p } = player
    game.hit = 0.23
    // Whoever has something in front of the belly hardly notices a blow.
    const dull = a.tender < 1 && a.health > amount
    if (dull) sound.chime?.('drum')
    else game.onImpact?.(a.p, false)
    sound.effect('impact')
    a.health = a.health - amount < 0.01 ? 0 : a.health - amount
    a.lure = null
    if (!dull) interrupt(a, blow.time)
    a.pace = 0
    a.last = p.clone()
    a.forget = 4
    a.think = 0
    speak(a, a.health ? 'hurt' : 'fall')
    if (!a.health) {
      a.fall = 0.001
      if (a.id < base) fallen.add(a.id)
      game.onFall?.(a, a.id >= base)
      a.alert = false
      // How far the body can fall in each of eight directions, clockwise from the front.
      const way = navOf(a)
      a.room = Array.from({ length: 8 }, (_, i) => {
        const angle = a.yaw + (i * Math.PI) / 4
        let free = 0
        while (free < 1.8 && way.walk(a.p, a.p.clone().add(vec(Math.sin(angle) * (free + 0.45), 0, Math.cos(angle) * (free + 0.45))))) free += 0.45
        return free
      })
    }
  }
  function plan(a, d, safe) {
    const { p } = player
    a.think = (a.alert ? 0.13 : 0.28) + a.random() * 0.07
    if (a.deck) {
      // One aisle, one way. The goal moves along with the tram.
      a.alert = true
      a.route = a.deck.path ? a.deck.path(a.p, player.p) : [player.p]
      return
    }
    const was = a.alert
    // Peppermint hides the smell of a living person until it is too late for both.
    const radius = was ? 23 : (player.speed > 3 ? 18 : 14) * (game.scent || 1)
    if (a.lure && d > 2.4) {
      a.alert = true
      a.goal = a.lure
      return route(a)
    }
    if (a.id >= base && !level(a)) {
      a.alert = true
      a.goal = passage(a)
      return route(a)
    }
    const hunts = a.id >= base && d < 45
    const seen = hunts || !safe && d < radius && Math.abs(p.y - a.p.y) < 4 && gap(a.home, p) < 40 && nav.sight(a.p, p)
    if (seen) {
      a.last = p.clone()
      a.forget = 4.1
      if (!was) speak(a, 'hunting')
    }
    a.alert = seen || (!safe && a.forget > 0 && d < 26)
    if (!a.alert) {
      a.previous = null
      a.counter = false
    }
    if (safe) a.forget = 0
    if (a.alert !== was) {
      a.search = null
      a.route = []
      a.wait = 0
    }
    if (!a.alert) {
      if (a.route.length || a.search || a.wait > 0) return
      const angle = a.random() * TAU
      const dist = 2 + a.random() * 4.8
      const dest =
        gap(a.home, a.p) > 7
          ? a.home
          : nav.spawn({
              x: a.home.x + Math.sin(angle) * dist,
              z: a.home.z + Math.cos(angle) * dist,
            })
      if (!dest || gap(dest, a.home) > 9) {
        a.wait = 0.9
        return
      }
      a.goal = dest
    } else a.goal = a.last
    if (gap(a.p, a.goal) < 0.38) {
      a.route = []
      a.search = null
      if (!seen) a.forget = 0
      return
    }
    route(a)
  }
  // The stairs between two levels, seen from the side of the pursuer.
  function passage(a) {
    const from = a.tunnel ? 'in' : 'out', to = a.tunnel ? 'out' : 'in'
    const t = a.tunnel || player.tunnel
    let best = Infinity, choice
    for (const m of navOf({ tunnel: t }).mouths) {
      const d = gap(a.p, m[from]) + gap(m[to], player.p)
      if (d < best) {
        best = d
        choice = m
      }
    }
    a.mouth = { t, from: choice[from], to: choice[to] }
    return a.p.clone().set(choice[from].x, a.p.y, choice[from].z)
  }
  function change(a) {
    if (!a.mouth) return
    if (level(a)) a.mouth = null
    else if (gap(a.p, a.mouth.from) < 0.7) {
      const tunnel = a.tunnel ? null : a.mouth.t
      const p = navOf({ tunnel }).spawn(a.mouth.to)
      a.mouth = null
      if (!p || gap(p, a.p) > 3) return
      a.p.copy(p)
      a.tunnel = tunnel
      a.route = []
      a.search = null
      a.think = 0
    }
  }
  function route(a) {
    const nav = navOf(a)
    if (nav.walk(a.p, a.goal)) {
      a.route = [a.goal]
      a.search = null
    } else if (!a.search && (!a.route.length || gap(a.route.at(-1), a.goal) > 1.7)) {
      a.route = []
      a.search = nav.route(a.p, a.goal)
    }
  }
  function update(a, dt, safe) {
    // In the smoke everything takes longer, walking, turning and striking.
    if (a.slowed > 0) {
      a.slowed = Math.max(0, a.slowed - dt)
      dt *= smoke.pace
    }
    if (a.thrown) {
      const { x, z, left } = a.thrown, t = Math.min(dt, left)
      if (a.health) navOf(a).move(a.p, x * t, z * t)
      if ((a.thrown.left -= dt) <= 0) a.thrown = null
    }
    if (a.deck?.settle(a, dt)) return
    if (!a.health) {
      a.fall += dt
      return
    }
    if (a.mouth) change(a)
    const p = player.p, nav = navOf(a),
      d = gap(a.p, p)
    a.cooldown -= dt
    a.forget -= dt
    a.think -= dt
    a.wait -= dt
    a.stagger = Math.max(0, a.stagger - dt)
    a.shocked = Math.max(0, a.shocked - dt)
    a.age += dt
    if (a.stagger > 0) return
    if (a.action) {
      a.pace *= Math.exp(-dt * 15)
      advanceAttack(a, p, dt, nav, safe, damage)
      return
    }
    if (a.lure && d > 2.4 && gap(a.p, a.lure) < 0.55) {
      a.pace *= Math.exp(-dt * 12)
      a.chew += dt
      a.yaw += clamp(angleDelta(a.yaw, direction(a.p, a.lure.face)), -6 * dt, 6 * dt)
      return
    }
    a.chew = 0
    if (a.think <= 0) plan(a, d, safe)
    if (a.search) {
      const result = a.search.next()
      if (result.done) {
        a.search = null
        a.route = result.value
        if (!a.route.length) {
          nav.release(a.p)
          a.think = 0.83
          a.wait = 1.2
        }
      }
    }
    const near = !safe && level(a) && a.alert && d <= 2.61 && Math.abs(p.y - a.p.y) < 0.78 && nav.sight(a.p, p)
    const inReach = near && d <= 1.43
    let next = a.route[0]
    if (next && gap(a.p, next) < 0.14) {
      a.route.shift()
      next = a.route[0]
      if (!next && !a.alert) a.wait = 1 + a.random() * 3
    }
    // On the way to the grill the eyes stay on the food, or the feet would stop.
    const look = near && !(a.lure && d > 2.4 && next) && a.route.length < 2 ? p : next
    if (look) {
      const max = (a.alert ? 7.4 : 2.8) * dt
      a.yaw += clamp(angleDelta(a.yaw, direction(a.p, look)), -max, max)
    }
    const skew = Math.abs(angleDelta(a.yaw, direction(a.p, p)))
    if (near && skew < 0.4 && a.cooldown <= 0 && beginAttack(a, p, d, nav)) {
      speak(a, 'attack')
      return
    }
    const walking = next && !inReach && Math.abs(angleDelta(a.yaw, direction(a.p, next))) < 1.24
    const speed = walking ? (a.alert ? (a.deck ? a.hurry || 2.2 : 2.91) : 0.68) * (0.96 + 0.08 * Math.cos(a.stride)) : 0
    a.pace += (speed - a.pace) * (1 - Math.exp(-dt * 12))
    if (!walking) return
    const l = gap(a.p, next)
    if (l < 0.001) return
    const step = Math.min(a.pace * dt, l)
    const dx = ((next.x - a.p.x) * step) / l,
      dz = ((next.z - a.p.z) * step) / l
    if (d < 1.18 && !safe && Math.abs(a.p.y - p.y) < 1.1 && (p.x - a.p.x) * dx + (p.z - a.p.z) * dz > 0) {
      a.think = 0
      return
    }
    if (nav.move(a.p, dx, dz)) {
      a.stride += (step * Math.PI) / (a.alert ? paces.chase : paces.walk)
      const foot = Math.floor(a.stride / Math.PI)
      if (foot !== a.foot && d < 11) sound.effect('step', 1 - d / 11)
      a.foot = foot
    } else {
      nav.release(a.p)
      a.route = []
      a.search = null
      a.think = 0.12
      a.wait = 0.75
      a.pace = 0
    }
  }
  function defend(dt) {
    const want = held && game.ready && !game.swing && !game.spent && !game.eating
    game.raise = clamp(game.raise + (want ? dt / 0.16 : -dt / 0.13), 0, 1)
    game.jolt = Math.max(0, game.jolt - dt * 4.5)
    player.guarding = game.raise > 0.3
    const boost = game.recovery || 1
    rest -= dt
    if (game.charge < 1) {
      game.charge = current.reload ? Math.min(1, game.charge + dt / current.reload) : 1
      if (game.charge === 1 && bag.equipped === 'hammer') sound.chime?.('charged')
    }
    // Strength only returns while the bat is down.
    if (want || rest > 0) return
    game.guard = Math.min(1, game.guard + dt * 0.3 * boost)
    if (game.guard >= guardBack) game.spent = false
  }
  // Two infected chasing the same person would otherwise end up inside each other.
  function separate(dt) {
    for (const a of active)
      for (const b of active) {
        if (a === b || !a.health || a.action || !b.health || a.calm || b.calm || a.sit || b.sit) continue
        const d = gap(a.p, b.p)
        if (d >= 0.95 || Math.abs(a.p.y - b.p.y) > 1.1) continue
        const angle = d > 0.01 ? Math.atan2(a.p.x - b.p.x, a.p.z - b.p.z) : a.id
        navOf(a).move(a.p, Math.sin(angle) * dt * 1.5, Math.cos(angle) * dt * 1.5)
      }
  }
  // The closer, the louder and the more often. Direction and walls are audible.
  let hush = 0
  function voices(dt) {
    hush -= dt
    if (!reached()) return
    for (const a of active) {
      if (!a.health || (a.calm && !a.restless)) continue
      const d = Math.hypot(a.p.x - player.p.x, a.p.y - player.p.y, a.p.z - player.p.z)
      // Somebody who comes close does not wait for the long pause of a distant one.
      a.breath = Math.min(a.breath - dt, pause(d, a.alert, () => 1))
      if (a.breath > 0 || hush > 0 || d >= hearing) continue
      hush = 0.22
      speak(a, a.alert ? 'hunting' : 'idle')
    }
  }
  function speak(a, mood) {
    const x = a.p.x - player.p.x, z = a.p.z - player.p.z
    const d = Math.hypot(x, a.p.y - player.p.y, z)
    if (d >= hearing) return
    a.breath = pause(d, a.alert, Math.random)
    const s = Math.sin(player.yaw), c = Math.cos(player.yaw)
    sound.groan?.({
      near: loudness(d),
      pan: (x * c + z * s) / (d + 0.8),
      behind: x * s - z * c < 0,
      hidden: !level(a) || !navOf(a).sight(a.p, player.p),
      mood,
      kind: a.kind,
    })
  }
  function step(dt) {
    game.hit = Math.max(0, game.hit - dt)
    game.hurt = Math.max(0, game.hurt - dt)
    invincible -= dt
    if (game.dying) {
      game.dying += dt
      if (game.dying >= 2.55) begin({ cycle: game.cycle + 1 }, true)
      return
    }
    if (!game.ready) game.swing = 0
    defend(dt)
    if (game.swing) {
      const before = game.swing
      game.swing += dt * (game.haste || 1)
      const whoosh = blow.contact * 0.667
      if (before < whoosh && game.swing >= whoosh) sound.effect('swing')
      if (before < blow.contact && game.swing >= blow.contact) contact()
      if (game.swing >= blow.time) game.swing = 0
    }
    const safe = player.story.phase !== 'explore' || !reached() || gap(player.p, pod) < 6.2
    game.threat = false
    active.length = 0
    for (let i = game.siege ? base : 0; i < actors.length; i++) {
      let a = actors[i]
      const distance = a || i >= base ? 0 : gap(anchors[i], player.p)
      // After a jump across the map nobody appears right in front of the player.
      if (a == null && i < base && !fallen.has(i) && distance < 54 && !(anchors[i].wild && distance < 30)) {
        const home = nav.spawn(anchors[i], anchors[i].wild)
        if (home) actors[i] = a = actor(home, i, anchors[i].kind ?? i % 9)
        else actors[i] = false
      }
      if (!a || (!a.deck && gap(a.p, player.p) > 62)) continue
      if (player.story.phase === 'explore') update(a, dt, safe)
      active.push(a)
      if (a.alert && !safe) game.threat = true
    }
    if (active.length > 1) separate(dt)
    voices(dt)
  }
  return game
}
