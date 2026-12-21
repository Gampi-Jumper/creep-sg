import { inBore } from './ruckhalde.js'

const round = (x) => Math.round(x * 1000) / 1000

// Connects one save slot to the running game. The resume point is always a place
// Movement.reset can reach: indoors it stays at the entrance, on the tram at the last stop.
export function session({ player, bag, game, explored, quest, store, where, stopNames, tunnels, arrivalView }) {
  let slot = -1,
    pose = null,
    place = '',
    tracked = 0,
    written = 0,
    ok = true
  function track() {
    tracked = 0
    // Neither rooms nor the Ruckhalde bore show anything of the streets outside.
    const inside = player.school || player.mall || player.church || player.coach || player.bore || (player.ride && inBore(player.p))
    if (!inside) explored.visit(player.p.x, player.p.z)
    if (player.story.phase !== 'explore') {
      pose = null
      return
    }
    const { p, yaw, pitch, ride, tunnel } = player
    if (ride) {
      const { stop, side } = ride.run
      if (stop < 0) return
      pose = { stop, side }
      place = stopNames[stop]
      return
    }
    if (player.school || player.mall || player.church || player.coach || player.bore || !player.grounded) return
    pose = { x: round(p.x), y: round(p.y), z: round(p.z), yaw: round(yaw), pitch: round(pitch) }
    if (tunnel) pose.tunnel = tunnel.name
    place = where()
  }
  function snapshot() {
    // Closing the page while the signal is lost must not undo the death.
    if (game.dying)
      return { place: 'Klosterplatz', cycle: game.cycle + 1, health: 100, items: bag.kept, equipped: 'hands', quest: quest?.save(), fallen: [], lamp: false, pose: null, map: explored.save() }
    track()
    return {
      place: pose ? place : 'Klosterplatz',
      cycle: game.cycle,
      health: quest?.health ?? game.health,
      quest: quest?.save(),
      items: bag.items,
      equipped: bag.equipped,
      fallen: [...game.fallen],
      seed: game.seed,
      lamp: player.lamp,
      pose,
      map: explored.save(),
    }
  }
  function save() {
    if (slot < 0) return
    written = 0
    ok = store.write(slot, snapshot())
  }
  function start(index, state) {
    slot = index
    pose = null
    game.begin(state || {})
    explored.load(state?.map)
    quest?.load(state?.quest)
    if (state) {
      bag.restore(state.items, state.equipped)
      const at = state.pose
      if (at) {
        const tunnel = at.tunnel && tunnels.find((t) => t.name === at.tunnel)
        player.reset('stop' in at ? arrivalView(at.stop, at.side) : { ...at, tunnel, exact: !tunnel })
        player.lamp = !!state.lamp
        pose = at
        place = state.place
      }
    }
    save()
  }
  return {
    start,
    save,
    stop() {
      save()
      slot = -1
    },
    tick(dt) {
      if (slot < 0) return
      tracked += dt
      written += dt
      if (written >= 5) save()
      else if (tracked >= 0.5) track()
    },
    get status() {
      return ok ? 'Platz ' + (slot + 1) + ' · speichert automatisch' : 'Speichern nicht möglich'
    },
  }
}
