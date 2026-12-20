import { pod } from './awakening.js'

// One session owns its inventory. Movement.reset also runs on map travel.
const { x, z, yaw } = pod
export const pickup = {
  x: x + 3.5 * Math.sin(yaw) + 0.32 * Math.cos(yaw),
  z: z - 3.5 * Math.cos(yaw) + 0.32 * Math.sin(yaw),
  yaw: yaw + 0.32,
}
export const slots = ['bat', 'tongs', 'case', 'hands', 'hammer', 'ruler']
export const names = { bat: 'Baseballschläger', tongs: 'Grillzange', case: 'Hartschalenkoffer', hammer: 'Nothammer', ruler: 'Reissschiene', hands: 'Leere Hände' }

// Seconds of one swing and of its contact frame, reach in metres, damage, and
// what a blocked hit costs. The tongs are quick, but short and poor at blocking.
// The suitcase is slow, blocks best, reaches farthest and sweeps up everybody in
// front of it. It outreaches the lunge of the infected, which starts at 2.61 m.
// The emergency hammer hits hard, but needs a brave step closer. The T-square is
// fast and long, yet only a thin piece of wood.
export const weapons = {
  bat: { time: 0.72, contact: 0.27, reach: 2.13, damage: 1, block: 1 },
  tongs: { time: 0.4, contact: 0.15, reach: 1.78, damage: 0.75, block: 1.25 },
  case: { time: 1.5, contact: 0.62, reach: 4, damage: 1, block: 0.6, sweep: 1.15 },
  hammer: { time: 0.62, contact: 0.24, reach: 1.9, damage: 1.5, block: 1.4 },
  ruler: { time: 0.56, contact: 0.21, reach: 2.8, damage: 0.8, block: 1.35 },
}
// Rewards stay with the player after a death. The bat returns to the capsule.
const rewards = new Set(['tongs', 'case', 'hammer', 'ruler'])

export function inventory() {
  const owned = new Set(['hands'])
  // Where each weapon lies. Rewards appear only once they have been won.
  const floor = { bat: pickup }
  let equipped = 'hands'
  const near = (player) => {
    if (
      player.story.phase !== 'explore' ||
      player.ride || player.mall || player.tunnel || player.bore || player.school?.floor
    )
      return false
    for (const id in floor)
      // A wall between two things that are close on the map.
      if (!owned.has(id) && !floor[id].indoors === !player.school && Math.hypot(player.p.x - floor[id].x, player.p.z - floor[id].z) <= 2.35) return id
    return false
  }
  return {
    near,
    floor,
    drop(id, place) {
      floor[id] = place
    },
    // Nothing is left of an earlier game. After a death the rewards remain.
    reset(died = false) {
      equipped = 'hands'
      for (const id of owned) if (id !== 'hands' && !(died && rewards.has(id))) owned.delete(id)
      if (!died) for (const id in floor) if (id !== 'bat') delete floor[id]
    },
    has: (id) => owned.has(id),
    get armed() {
      return equipped in weapons
    },
    get items() {
      return [...owned].filter((id) => id !== 'hands')
    },
    get kept() {
      return [...owned].filter((id) => rewards.has(id))
    },
    restore(ids, id) {
      for (const item of ids) if (slots.includes(item) && names[item]) owned.add(item)
      if (owned.has(id)) equipped = id
    },
    get equipped() {
      return equipped
    },
    take(player) {
      const id = near(player)
      if (!id) return false
      owned.add(id)
      return true
    },
    select(id) {
      if (!owned.has(id)) return false
      equipped = id
      return true
    },
  }
}

// Screen coordinates: first sector faces right, increasing clockwise.
export function slotAt(x, y, deadZone) {
  if (Math.hypot(x, y) < deadZone) return -1
  return (Math.round((Math.atan2(y, x) * slots.length) / (2 * Math.PI)) + slots.length) % slots.length
}
