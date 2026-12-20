import { vec } from './utils.js'
import { tramway } from './questSites.js'
import { power } from './cabin.js'

// Leuchtfeld at the station, the light inside the tram and its failure in the tunnel.
export function tramModels(scene, land, bulbs, glowField) {
  const { field: site } = tramway
  const field = glowField(scene, land, site)
  const height = land.ground(site.x, site.z) + 0.5
  const beacon = { position: vec(site.x, height, site.z), level: 20, axis: vec(), tint: 0x63e6f2, scale: 0.01 }
  // Passengers need real light, the cabin around them is painted with its own.
  const lamps = [-2.6, 0.4, 3.4].map((s) => ({ s, position: vec(0, -4000, 0), level: 0, axis: vec(), tint: 0xe6efe0, scale: 0.01 }))
  bulbs.push(beacon, ...lamps)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  return (q, player, t) => {
    const { p } = player, { tram, run } = q
    const open = !!q.medals.train && !run
    const near = Math.hypot(p.x - site.x, p.z - site.z) < 130
    field.visible = near && open
    beacon.position.y = open ? height : -4000
    const calm = q.medals.tram === 3 ? 0.35 : 1
    field.material.opacity = calm * (0.72 + 0.28 * Math.sin(t * 2.1))
    beacon.level = 20 * calm
    // A dying light stutters before it gives up.
    const { dark } = tram
    const stutter = reduced || dark === 0 || dark === 1 ? 0 : 0.5 * (Math.sin(t * 47) > 0.2)
    const level = Math.max(0, 1 - dark - stutter * (1 - dark))
    power(level, player.lamp)
    const { deck } = tram
    const me = deck && (player.ride ? deck.local(p).s : 0)
    for (const lamp of lamps) {
      if (deck) lamp.position.copy(deck.at(Math.max(-24, Math.min(24, me + lamp.s)), 0, 2.55))
      else lamp.position.y = -4000
      lamp.level = 5.5 * level
    }
  }
}
