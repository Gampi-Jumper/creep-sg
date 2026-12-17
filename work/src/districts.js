import {venueGround} from './venuePlan.js'
import * as T from 'three'
import { clamp, mix } from './utils.js'

// Local LV95 metres. The horizontal axis follows the timber bathhouse.
export const jetty = { x: 640, z: 436, angle: 0.531, level: 121.32 }
const c = Math.cos(jetty.angle),
  s = Math.sin(jetty.angle)
function dock(x, z, pad = 0) {
  const dx = x - jetty.x,
    dz = z - jetty.z
  if (Math.abs(dx) > 22 || Math.abs(dz) > 22) return false
  const u = Math.abs(dx * c - dz * s),
    v = dx * s + dz * c
  return v >= -16 - pad && v <= 5 + pad && u <= (v < -10 ? 3.2 : 1.55) + pad
}
export function deckHeight(x, z) {
  if (dock(x, z, -0.18)) return jetty.level
}

// Common reference for the campus steps, terrain cut and smooth player ramp.
export const hall = {
  x: -95.5,
  z: -938.7,
  angle: 1.09,
  top: 84.93,
  left: -5,
  start: 3,
  run: 7.2,
  drop: 2.88,
  width: 5,
  count: 18,
}
const hc = Math.cos(hall.angle),
  hs = Math.sin(hall.angle)
function stairs(x, z, ground, cut) {
  const dx = x - hall.x,
    dz = z - hall.z
  if (Math.abs(dx) > 17 || Math.abs(dz) > 17) return ground
  const u = Math.abs(dx * hc - dz * hs - hall.left),
    v = dx * hs + dz * hc
  const edge = Math.max(u - hall.width / 2, -v, v - hall.start - hall.run)
  const y = hall.top - hall.drop * clamp((v - hall.start) / hall.run, 0, 1)
  if (!cut) return edge <= 0 ? y : ground
  return mix(
    y - 0.22,
    ground,
    Math.max(
      T.MathUtils.smoothstep(edge, 0, 1.2),
      T.MathUtils.smoothstep(v, hall.start + hall.run - 0.7, hall.start + hall.run),
    ),
  )
}
export function walkingHeight(x, z, ground) {
  return deckHeight(x, z) ?? stairs(x, z, ground(x, z), false)
}

// Signed coast distances, and heights relative to the 650 m game datum.
export function districtField(data, network) {
  const grid = new Uint8Array(data)
  const width = 3920,
    height = 2944
  function sample(x, z, channel) {
    const u = (x + 1512) / 0.75 - 0.5,
      v = (z + 1344) / 0.75 - 0.5
    if (u < 0 || u >= width - 1 || v < 0 || v >= height - 1) return 0
    const a = Math.floor(u),
      b = Math.floor(v)
    const i = (a + b * width) * 2 + channel,
      j = i + width * 2
    return mix(mix(grid[i], grid[i + 2], u - a), mix(grid[j], grid[j + 2], u - a), v - b)
  }
  function level(x, z) {
    if (z < 0) return 6.92
    if (x < 400) return 95.38
    if (x < 780) return 120.88
    if (x < 974) return 125.2
    if (x < 1174) return 125.6
    return x < 1300 ? 121.32 : 146.04
  }
  function grade(x, z, y) {
    if (x > 154 && x < 1428 && z > -540 && z < 600) {
      const shore = sample(x, z, 1)
      if (shore > 95) {
        const water = level(x, z)
        const bank = water + clamp((128 - shore) / 32, 0, 1)
        y = mix(y, bank, T.MathUtils.smoothstep(shore, 95, 126))
      }
      // A shallow landing joins the bank to the deck, without raising the water beneath it.
      const u = Math.abs((x - 640) * c - (z - 436) * s)
      const v = (x - 640) * s + (z - 436) * c
      if (u < 6 && v > 0 && v < 11) {
        const weight = (1 - T.MathUtils.smoothstep(u, 2, 6)) * (1 - T.MathUtils.smoothstep(v, 5, 11))
        y = mix(y, jetty.level - 0.035, weight * T.MathUtils.smoothstep(v, 0, 4))
      }
    }
    y=venueGround(x,z,y)
    // Level the footprint under the open park pavilion.
    if (Math.abs(x - 454) < 10 && Math.abs(z + 386) < 10)
      y = mix(11.89, y, T.MathUtils.smoothstep(Math.hypot(x - 454, z + 386), 5, 9))
    if (network && (x < -704 || x >= 320 || Math.abs(z) >= 384)) {
      const surface = network.sample(x, z)
      if (surface === 6) y += 0.102
      else if (surface === 7) y += 0.018
    }
    return stairs(x, z, y, true)
  }
  const blocked = (x, z) =>
    ((x > 154 && sample(x, z, 1) > 126) || network?.sample(x, z) === 4) && !dock(x, z, -0.18)
  const paved = (x, z) =>
    (network ? network.sample(x, z) >= 2 : sample(x, z, 0) > 110) || sample(x, z, 1) > 113 || dock(x, z, 1)
  const reflection = (x, z) => {
    if (sample(x, z, 1) > 74 || dock(x, z, 1)) return level(x, z)
  }
  const finishes = [0, 65, 65, 90, 0, 140, 156, 255]
  const finish = (x, z) => (network ? finishes[network.sample(x, z)] : sample(x, z, 0))
  return { grade, blocked, paved, reflection, finish }
}
