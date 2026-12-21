import { pod } from './awakening.js'
import { parse } from './balance.js'
import data from '../waffen.json' with { type: 'json' }

// One session owns its inventory. Movement.reset also runs on map travel.
const { x, z, yaw } = pod
export const pickup = {
  x: x + 3.5 * Math.sin(yaw) + 0.32 * Math.cos(yaw),
  z: z - 3.5 * Math.cos(yaw) + 0.32 * Math.sin(yaw),
  yaw: yaw + 0.32,
}
// Eight places, the first one to the right and then clockwise.
export const slots = ['bat', 'tongs', 'case', 'hammer', 'hands', 'ruler', 'censer', 'horn']
export const names = { bat: 'Baseballschläger', tongs: 'Grillzange', case: 'Hartschalenkoffer', hammer: 'Nothammer', ruler: 'Massstab', censer: 'Weihrauchfass', horn: 'Megafon', hands: 'Leere Hände' }

// Everything that can be tuned stands in waffen.json, with German names for editing
// by hand. balance.js checks it during the build. Reach in metres, damage, seconds of
// one swing, the most targets of a blow, and what a blocked hit costs.
const { waffen, stromschlag, rauch, schallstoss, leben } = parse(JSON.stringify(data))
// contact is the share of the swing before the blow lands, fixed by the animation.
const weapon = (w, contact, more) => ({
  time: w.schlagdauer, contact: w.schlagdauer * contact, reach: w.reichweite, damage: w.schaden, targets: w.ziele, block: w.blockkosten, ...more,
})
export const weapons = {
  bat: weapon(waffen.baseballschlaeger, 0.375),
  // Quick, but short and poor at blocking.
  tongs: weapon(waffen.grillzange, 0.375),
  // Slow and heavy. Sweeps up everybody in an arc and blocks best.
  case: weapon(waffen.hartschalenkoffer, 0.413, { sweep: 1.15 }),
  // Wired to a battery. A charged hit paralyses, and the current jumps over.
  hammer: weapon(waffen.nothammer, 0.387, { shock: true }),
  // The T-square of the teacher, called Massstab. Outreaches the lunge of the
  // infected, which starts at 2.61 m. With more than one target it goes on in a line.
  ruler: weapon(waffen.massstab, 0.375, { line: 0.34 }),
  // Swung round on its chain: everybody all around, weakly, and the smoke slows them down.
  censer: weapon(waffen.weihrauchfass, 0.5, { sweep: Math.PI, whirl: true, smoke: true }),
  // A shout through the megaphone throws a whole group back, and everybody else hears it.
  horn: weapon(waffen.megafon, 0.3, { sweep: 0.75, shout: true }),
}
export const smoke = { time: rauch.dauer, pace: rauch.tempo }
export const voice = { push: schallstoss.stossweite, noise: schallstoss.laerm }
export const current = {
  stun: stromschlag.laehmung,
  chief: stromschlag.laehmungAnfuehrer,
  radius: stromschlag.sprungweite,
  jumps: stromschlag.sprungziele,
  others: stromschlag.laehmungSprung,
  reload: stromschlag.ladezeit,
}
export const vigour = { infected: leben.infizierte, sg02: leben.sg02, teacher: leben.lehrer, dead: leben.toter, capo: leben.capo }
// Rewards stay with the player after a death. The bat returns to the capsule.
const rewards = new Set(['tongs', 'case', 'hammer', 'ruler', 'censer', 'horn'])

export function inventory() {
  const owned = new Set(['hands'])
  // Where each weapon lies. Rewards appear only once they have been won.
  const floor = { bat: pickup }
  let equipped = 'hands'
  const near = (player) => {
    if (
      player.story.phase !== 'explore' ||
      player.ride || player.coach || player.mall || player.tunnel || player.bore || player.school?.floor
    )
      return false
    const room = player.church ? 'church' : player.school ? true : undefined
    for (const id in floor)
      // A wall between two things that are close on the map.
      if (!owned.has(id) && floor[id].indoors === room && Math.hypot(player.p.x - floor[id].x, player.p.z - floor[id].z) <= 2.35) return id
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
