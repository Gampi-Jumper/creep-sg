import { pod } from './awakening.js'
import { gap, streetNavigation } from './streetNavigation.js'
import { vec, clamp, angleDelta, rng, TAU } from './utils.js'
import { world } from './hub.js'
import { venues } from './venuePlan.js'

const along = (p, d) => ({ x: p.x + d * Math.sin(p.yaw), z: p.z - d * Math.cos(p.yaw) })
// One patrol per neighbourhood. No markers on either map.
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
const outside = (p) => !p.school && !p.mall && !p.tunnel && !p.bore && !p.ride
const attackLength = 1.22
export const swingTime = 0.72

function actor(home, id) {
  return {
    id,
    home,
    p: home.clone(),
    yaw: direction(home, pod),
    health: 3,
    stride: id,
    pace: 0,
    wait: 1.25 + id * 0.23,
    route: [],
    think: 0,
    forget: 0,
    alert: false,
    cooldown: 0,
    attack: 0,
    stagger: 0,
    fall: 0,
    fallSide: 1,
    foot: 0,
    random: rng(212 + id * 491),
  }
}

export function encounters(player, bag, sound, nav = streetNavigation(player), anchors = origins) {
  const actors = new Array(anchors.length)
  const game = {
    actors,
    health: 100,
    dying: 0,
    hurt: 0,
    hit: 0,
    swing: 0,
    threat: false,
    cycle: 1,
    get ready() {
      return bag.equipped === 'bat' && !player.story.locked && !game.dying && !player.ride
    },
    strike() {
      if (!game.ready || game.swing) return
      game.swing = 0.0001
    },
    step,
  }
  // Resolve horizontal contact before the normal city collision pass so
  // neither the player nor the camera can walk through a living character.
  player.avoidContact = (p, velocity, dt) => {
    if (!outside(player)) return
    for (const a of actors) {
      if (!a?.health || Math.abs(p.y - a.p.y) > 1.1) continue
      const x = p.x - a.p.x,
        z = p.z - a.p.z
      const distance = Math.hypot(x, z)
      if (distance > 1.16 || distance < 0.0001) continue
      const speed = (x * velocity.x + z * velocity.z) / distance
      const separation = Math.min(2.2, (1.06 - distance) / dt)
      if (speed < separation) {
        velocity.x += (x * (separation - speed)) / distance
        velocity.z += (z * (separation - speed)) / distance
      }
    }
  }
  let invincible = 0
  function respawn() {
    bag.reset()
    actors.fill(null)
    player.lamp = false
    player.story.reset()
    player.reset(pod)
    invincible = 0
    Object.assign(game, {
      health: 100,
      dying: 0,
      hurt: 0,
      hit: 0,
      swing: 0,
      threat: false,
      cycle: game.cycle + 1,
    })
  }
  function damage() {
    if (invincible > 0 || game.dying) return
    game.hurt = 0.56
    game.health = Math.max(0, game.health - 25)
    invincible = 1.15
    sound.effect('hurt')
    if (!game.health) {
      player.clear()
      game.dying = 0.001
      game.swing = 0
    }
  }
  // Resolve one target at the contact frame, after the wind-up. Check visibility
  // again here, as either side may have rounded a corner or stepped away.
  function contact() {
    if (!outside(player)) return
    const { p, yaw, pitch } = player
    let best = Infinity,
      target
    for (const a of actors) {
      if (!a?.health) continue
      const d = gap(a.p, p)
      if (d > 2.13 || Math.abs(p.y - a.p.y) > 1) continue
      const delta = Math.abs(angleDelta(yaw, Math.atan2(a.p.x - p.x, p.z - a.p.z)))
      const aim = Math.atan2(a.p.y + 1.35 - (p.y + 1.66), Math.max(0.6, d))
      if (delta > 0.68 || Math.abs(pitch - aim) > 0.84 || !nav.sight(p, a.p)) continue
      const score = d + delta * 1.5
      if (score < best) {
        best = score
        target = a
      }
    }
    if (!target) return
    const a = target
    game.hit = 0.23
    sound.effect('impact')
    a.health--
    a.attack = 0
    a.stagger = 0.49
    a.cooldown = 0.89
    a.pace = 0
    a.last = p.clone()
    a.forget = 4
    a.think = 0
    if (!a.health) {
      a.fall = 0.001
      a.alert = false
      const back = vec(-Math.sin(a.yaw), 0, -Math.cos(a.yaw))
      const end = a.p.clone().addScaledVector(back, 1.54)
      a.fallSide = nav.walk(a.p, end) ? 1 : nav.walk(a.p, a.p.clone().addScaledVector(back, -1.54)) ? -1 : 0
    }
  }
  function plan(a, d, safe) {
    const { p } = player
    a.think = 0.28 + a.random() * 0.09
    const was = a.alert
    const radius = was ? 23 : player.speed > 3 ? 18 : 14
    const seen = !safe && d < radius && Math.abs(p.y - a.p.y) < 4 && gap(a.home, p) < 40 && nav.sight(a.p, p)
    if (seen) {
      a.last = p.clone()
      a.forget = 4.1
      if (!was) sound.effect('notice')
    }
    a.alert = seen || (!safe && a.forget > 0 && d < 26)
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
    if (nav.walk(a.p, a.goal)) {
      a.route = [a.goal]
      a.search = null
    } else if (!a.search && (!a.route.length || gap(a.route.at(-1), a.goal) > 1.7)) {
      a.route = []
      a.search = nav.route(a.p, a.goal)
    }
  }
  function update(a, dt, safe) {
    if (!a.health) {
      a.fall += dt
      return
    }
    const p = player.p,
      d = gap(a.p, p)
    a.cooldown -= dt
    a.forget -= dt
    a.think -= dt
    a.wait -= dt
    a.stagger = Math.max(0, a.stagger - dt)
    if (a.stagger > 0) return
    if (a.think <= 0 && !a.attack) plan(a, d, safe)
    if (a.search) {
      const result = a.search.next()
      if (result.done) {
        a.search = null
        a.route = result.value
        if (!a.route.length) {
          a.think = 0.83
          a.wait = 1.2
        }
      }
    }
    const inReach = !safe && a.alert && d < 1.38 && Math.abs(p.y - a.p.y) < 0.78 && nav.sight(a.p, p)
    let next = a.route[0]
    if (next && gap(a.p, next) < 0.14) {
      a.route.shift()
      next = a.route[0]
      if (!next && !a.alert) a.wait = 1 + a.random() * 3
    }
    const look = inReach ? p : next
    if (look && a.attack < 0.19) {
      const max = (a.alert ? 6.2 : 2.8) * dt
      a.yaw += clamp(angleDelta(a.yaw, direction(a.p, look)), -max, max)
    }
    const skew = Math.abs(angleDelta(a.yaw, direction(a.p, p)))
    if (inReach && skew < 0.42 && a.cooldown <= 0 && !a.attack) {
      a.attack = 0.001
      a.cooldown = 2.24 + a.random() * 0.46
      sound.effect('lunge')
    }
    if (a.attack) {
      const before = a.attack
      a.attack += dt
      if (
        before < 0.56 &&
        a.attack >= 0.56 &&
        !safe &&
        d < 1.62 &&
        skew < 0.84 &&
        Math.abs(p.y - a.p.y) < 0.8 &&
        nav.sight(a.p, p)
      )
        damage()
      if (a.attack >= attackLength) {
        a.attack = 0
        a.think = 0
      }
    }
    const walking = next && !a.attack && !inReach && Math.abs(angleDelta(a.yaw, direction(a.p, next))) < 1.24
    const speed = walking ? (a.alert ? 2.47 : 0.68) * (0.96 + 0.08 * Math.cos(a.stride)) : 0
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
      a.stride += (step * Math.PI) / (a.alert ? 0.79 : 0.49)
      const foot = Math.floor(a.stride / Math.PI)
      if (foot !== a.foot && d < 11) sound.effect('step', 1 - d / 11)
      a.foot = foot
    } else {
      a.route = []
      a.search = null
      a.think = 0.12
      a.wait = 0.75
      a.pace = 0
    }
  }
  function step(dt) {
    game.hit = Math.max(0, game.hit - dt)
    game.hurt = Math.max(0, game.hurt - dt)
    invincible -= dt
    if (game.dying) {
      game.dying += dt
      if (game.dying >= 2.55) respawn()
      return
    }
    if (!game.ready) game.swing = 0
    if (game.swing) {
      const before = game.swing
      game.swing += dt
      if (before < 0.18 && game.swing >= 0.18) sound.effect('swing')
      if (before < 0.27 && game.swing >= 0.27) contact()
      if (game.swing >= swingTime) game.swing = 0
    }
    const safe = player.story.phase !== 'explore' || !outside(player) || gap(player.p, pod) < 6.2
    game.threat = false
    for (let i = 0; i < anchors.length; i++) {
      let a = actors[i]
      if (a == null && gap(anchors[i], player.p) < 54) {
        const home = nav.spawn(anchors[i])
        if (home) actors[i] = a = actor(home, i)
        else actors[i] = false
      }
      if (!a || gap(a.p, player.p) > 62) continue
      if (player.story.phase === 'explore') update(a, dt, safe)
      if (a.alert && !safe) game.threat = true
    }
  }
  return game
}
