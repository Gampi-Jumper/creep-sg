import { pod } from './awakening.js'

// One session owns its inventory. Movement.reset also runs on map travel.
const { x, z, yaw } = pod
export const pickup = {
  x: x + 3.5 * Math.sin(yaw) + 0.32 * Math.cos(yaw),
  z: z - 3.5 * Math.cos(yaw) + 0.32 * Math.sin(yaw),
  yaw: yaw + 0.32,
}
export const slots = ['bat', null, null, 'hands', null, null]
export const names = { bat: 'Baseballschläger', hands: 'Leere Hände' }

export function inventory() {
  const owned = new Set(['hands'])
  let equipped = 'hands'
  const near = (player) =>
    !owned.has('bat') &&
    player.story.phase === 'explore' &&
    !player.ride &&
    !player.school &&
    !player.mall &&
    !player.tunnel &&
    !player.bore &&
    Math.hypot(player.p.x - pickup.x, player.p.z - pickup.z) <= 2.35
  return {
    near,
    reset() {
      equipped = 'hands'
      owned.clear()
      owned.add(equipped)
    },
    has: (id) => owned.has(id),
    get items() {
      return [...owned].filter((id) => id !== 'hands')
    },
    restore(ids, id) {
      for (const item of ids) if (slots.includes(item) && names[item]) owned.add(item)
      if (owned.has(id)) equipped = id
    },
    get equipped() {
      return equipped
    },
    take(player) {
      if (!near(player)) return false
      owned.add('bat')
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
