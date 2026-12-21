import { gbs, viewpoint } from './venuePlan.js'
import { arena, point } from './arenaPlan.js'
import { clips, radioRate } from './radio.js'
import { curtain } from './curtain.js'

// The extra bus for the spectators, between the GBS and the Shopping Arena. Its front
// bumper is the origin, the body follows along +x and the doors open towards −z.
export const door = 3.1
const halt = (name, frame, angle, x, z) => ({
  name, angle,
  bus: frame(x, z),
  field: { ...frame(x + door, z - 3.3), r: 1.45 },
  out: { ...frame(x + door, z - 2.9), pitch: 0.02 },
})
export const stops = [
  halt('GBS', (x, z) => viewpoint(gbs, x, z), gbs.angle, 26.4, -11),
  halt('Shopping Arena', (x, z) => point(x, z), arena.angle, 21, 84.5),
]
// Inside, metres along the bus from the middle of the front car, driving towards −x.
export const cabin = { front: -6.4, rear: 5.2, half: 1.16, rows: [-3.9, -3.08, -2.26, -1.44, -0.62, 0.2, 1.02, 1.84, 2.66, 3.48], seat: { x: 1.1, z: 0.45 } }
const long = 22, short = 9
const { min, max, abs, floor, PI } = Math

export function extraBus({ player, game, tell, chime, random, open, first }) {
  const cloth = curtain()
  let ride = null, deck = null, riders = [], known = false
  const say = (title, text, clip) => tell(title, text, clips[clip][1] / radioRate + 0.6, clip)
  const near = () => {
    if (!open() || player.ride || player.school || player.mall || player.church || player.tunnel || player.bore || player.coach) return -1
    return stops.findIndex(({ field }) => Math.hypot(player.p.x - field.x, player.p.z - field.z) < field.r + 0.5)
  }
  function depart(from) {
    const to = 1 - from, story = to === 1 && first() && !known
    const { out } = stops[from]
    const base = { x: out.x, y: player.p.y, z: out.z }
    ride = { from, to, age: 0, story, length: story ? long : short, power: 1, plan: [], face: 0, lamp: player.lamp }
    game.besiege(true)
    deck = {
      coach: true, room: true, fans: true,
      inside: () => !!player.coach,
      put(p, x, z, y = 0) {
        p.set(base.x + x, base.y + y, base.z + z)
        p.at = { x, z }
        return p
      },
      settle: () => true, sight: () => true, walk: () => true, sees: () => true, move: () => false, path: () => [], blocked: (guests, from, to) => to, release() {},
    }
    game.aboard = deck
    player.v.setScalar(0)
    player.clear()
    player.lamp = false
    player.coach = { base, ride, frame }
    deck.put(player.p, cabin.seat.x, cabin.seat.z)
    player.eyeY = player.p.y
    player.yaw = -PI / 2
    player.pitch = 0
    // On the way out it is crowded, on the way back hardly anybody goes home.
    riders = []
    const places = cabin.rows.flatMap((x, row) => [-0.93, -0.45, 0.45, 0.93].map((z) => ({ x, z, row }))).filter((s) => abs(s.x - cabin.seat.x) > 0.5)
    const want = to === 1 ? 13 : 3
    const list = places.map((s) => ({ s, k: random() })).sort((a, b) => a.k - b.k).map(({ s }) => s)
    // Two always sit behind the player.
    const chosen = to === 1 ? [...list.filter((s) => s.row > 7).slice(0, 2), ...list.filter((s) => s.row < 6).slice(0, want - 2)] : list.filter((s) => s.row !== 7).slice(0, want)
    for (const { x, z } of chosen)
      riders.push(game.board(deck, x, z, floor(random() * 9), { scarf: true, sit: 1, yaw: -PI / 2, stare: 0, seat: { x, z }, habit: random() }))
    if (story) {
      known = true
      const at = (time, act) => ride.plan.push({ time, act })
      at(0.6, () => say('Extrabus', '«Willkommen im Extrabus. Nächster Halt: Shopping Arena. Alle Matchbesucher bleiben bitte sitzen.»', 'bus'))
      at(7.7, () => say('Funkgerät', '«Nicht umdrehen, SG-01. Sie mögen es nicht, wenn man sie zählt.»', 'count'))
      at(13.3, () => {
        ride.dark = true
        chime('power')
      })
      at(14.9, () => {
        // One of them stands in the aisle and looks down at the player.
        const a = riders.at(-1)
        deck.put(a.p, cabin.seat.x - 1.02, 0.1)
        Object.assign(a, { sit: 0, yaw: PI / 2, stare: 1 })
        ride.guest = a
        ride.face = 1
        ride.dark = false
        chime('turned')
        game.cry(a, 'hunting')
      })
      at(16.1, () => (ride.dark = true))
      at(16.7, () => {
        const a = ride.guest
        deck.put(a.p, a.seat.x, a.seat.z)
        Object.assign(a, { sit: 1, yaw: -PI / 2 })
        ride.dark = false
        chime('flicker')
      })
      at(18.6, () => (ride.face = 0))
      at(19.4, () => {
        chime('gong')
        tell('Extrabus', '«Shopping Arena. Endstation.» Niemand steht auf.', 4)
      })
    } else {
      ride.plan.push(
        { time: 0.8, act: () => tell('Extrabus', 'Nächster Halt: ' + stops[to].name + '. Am Steuer sitzt niemand.', 4) },
        { time: short - 2.2, act: () => chime('gong') },
      )
    }
  }
  function arrive() {
    const { to, lamp } = ride
    drop()
    player.lamp = lamp
    player.reset(stops[to].out)
  }
  function drop() {
    ride = deck = null
    riders = []
    player.coach = null
    game.dismiss()
  }
  // The head follows the road a little.
  function frame({ yaw, pitch }, camera) {
    const t = ride?.age || 0, { x, z } = cabin.seat
    camera.position.set(x, 1.2 + 0.006 * Math.sin(t * 17) + 0.009 * Math.sin(t * 6.1), z + 0.008 * Math.sin(t * 3.3))
    camera.rotation.set(pitch, -yaw, 0.006 * Math.sin(t * 2.1), 'YXZ')
    camera.fov = 67
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  return {
    get ride() {
      return ride
    },
    get veil() {
      return cloth.veil
    },
    get locked() {
      return cloth.busy
    },
    get open() {
      return open()
    },
    // The closest bus that brings the player to the arena.
    get stop() {
      return stops[0].field
    },
    prompt() {
      if (cloth.busy) return null
      if (ride) return ride.age < 3 ? null : { line: 'Extrabus', info: 'Nächster Halt · ' + stops[ride.to].name, verb: 'Überspringen' }
      const i = near()
      return i < 0 ? null : { line: 'Extrabus', info: i ? 'Zurück zur GBS' : 'Matchbesucher · Shopping Arena', verb: 'Einsteigen' }
    },
    action() {
      if (cloth.busy) return true
      if (ride) {
        if (ride.age >= 3) cloth.drop(arrive)
        return true
      }
      const i = near()
      if (i < 0) return false
      chime('coachdoor')
      cloth.drop(() => depart(i))
      return true
    },
    tick(dt) {
      cloth.tick(dt)
      if (!ride) return
      // Left over the map, or the game has been restarted.
      if (!player.coach) return drop()
      ride.age += dt
      while (ride.plan.length && ride.plan[0].time <= ride.age) ride.plan.shift().act()
      ride.power = ride.dark ? max(0, ride.power - dt / 0.12) : min(1, ride.power + dt / 0.35)
      for (const a of riders) {
        const to = ride.face || a === ride.guest && !a.sit ? 1 : 0
        a.stare += Math.max(-1.4 * dt, Math.min(2.2 * dt, to - a.stare))
      }
      if (ride.age >= ride.length - 0.4 && !cloth.busy) cloth.drop(arrive)
    },
    reset() {
      cloth.clear()
      known = false
      if (ride) drop()
      player.coach = null
    },
  }
}
