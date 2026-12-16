import { group, matte } from './utils'
import { part, block, rod, dark, steel, light, stone, white, glass, bench } from './transitKit'
import { lengths } from './railBed'
import { routes, platformSide, stopNames } from './timetable'
import { tangent } from './tango'
const concrete = matte(0x8b8d88)
function platform(kit, root, i, side) {
  const r = routes[side],
    s = r.stops[i],
    sgn = platformSide(i, side),
    island = i >= 7
  const point = (d, lateral) => {
    const p = r.at(s + d),
      a = tangent(r, s + d)
    const x = p.x + Math.sin(a) * lateral * sgn,
      z = p.z + Math.cos(a) * lateral * sgn
    return part(root, x, kit.ground(root, x, z), z, a)
  }
  const half = lengths[i] / 2
  for (let j = -half + 1; j < half - 1; j++) {
    const g = point(j + 0.5, 1.96)
    g.rotation.order = 'YXZ'
    g.rotation.z = Math.atan(r.at(s + j + 1).y - r.at(s + j).y)
    block(g, concrete, 0, -0.135, -0.233 * sgn, 1.018, 0.29, 0.364)
    for (const k of [-1, 0, 1]) block(g, white, 0, 0.022, k * 0.077 * sgn, 1.004, 0.023, 0.042)
  }
  const name = i === 2 ? 'St. Gallen' : stopNames[i]
  const track = side ? 11 : 12
  const positions = island ? [side ? 16 : -16] : [-half + 3, half - 3]
  for (const d of positions) {
    const g = point(d, island ? 2.94 : 3.3)
    block(g, steel, 0, 1.33, 0, 0.118, 3.47, 0.164)
    block(g, dark, 0, 2.807, 0, 3.198, 0.566, 0.142)
    block(g, light, 0, 3.111, 0, 3.16, 0.041, 0.137)
    kit.solid(g, 0, 0, 0.109)
    for (const a of [0, Math.PI]) {
      const label = part(g, 0, 0, 0, a)
      kit.sign(label, -1.297, 2.81, 0.075, 0.549, 0.509, i === 2 ? String(track) : 'AB', 0, '#b62620')
      kit.sign(label, 0.272, 2.81, 0.075, 2.551, 0.509, name)
    }
    kit.bulb(g, 0, 2.464, -sgn * 0.29, 16)
  }
  if (i === 3 || island) return
  // Individual supports follow the grade, including the steep eastern section.
  const count = i === 2 ? 5 : 2
  for (let j = 0; j < count; j++) {
    const d = (j - (count - 1) * 0.5) * 6.06
    const g = point(d, 3.52)
    const roof = part(g, 0, 3.252, 0)
    roof.rotation.order = 'YXZ'
    roof.rotation.z = Math.atan((r.at(s + d + 3).y - r.at(s + d - 3).y) / 6)
    block(roof, glass, 0, 0, 0, 6.05, 0.103, 3.454)
    for (const k of [-1, 1]) {
      block(roof, dark, 0, 0, k * 1.742, 6.06, 0.17, 0.081)
      block(roof, light, 0, -0.086, k * 1.307, 5.816, 0.053, 0.072)
    }
    for (let k = -2; k <= 2; k++) block(roof, steel, k * 1.214, 0, 0, 0.069, 0.172, 3.49)
    const foot = point(d - 2.43, 4.196)
    block(foot, steel, 0, 1.455, 0, 0.142, 4.013, 0.175)
    kit.solid(foot, 0, 0, 0.124)
    rod(foot, steel, [0, 2.271, 0], [0, 3.211, -1.688 * sgn], 0.051)
    kit.bulb(g, 0, 2.945, -0.851 * sgn, 18, 0xffedd1)
    if (j === 0 || j === count - 1) bench(kit, g, 0, 0.58 * sgn, sgn > 0 ? Math.PI : 0)
  }
}
function portal(kit, g, r, d, sign) {
  const p = r.at(d)
  const entry = part(g, p.x, p.y, p.z, tangent(r, d) + (sign < 0 ? Math.PI : 0))
  for (const side of [-1, 1]) {
    block(entry, stone, 3.6, 2.431, side * 2.34, 8.6, 7.52, 0.683)
    block(entry, concrete, -0.773, 2.479, side * 2.45, 0.482, 7.532, 0.876)
    block(entry, light, -1.023, 4.72, side * 2.372, 0.023, 0.113, 0.321)
    for (let j = 0; j < 7; j++) kit.solid(entry, j, side * 2.29, 0.49)
  }
  block(entry, stone, 3.52, 6.422, 0, 8.716, 1.265, 5.476)
  kit.sign(entry, -0.863, 6.449, 0, 3.475, 0.45, 'Ruckhaldetunnel', -Math.PI / 2)
  kit.bulb(entry, -1, 4.53, 0, 26)
}
export function lineDetails(scene, kit) {
  const groups = []
  // A continuous bore follows the same height samples as the train.
  const r = routes[0]
  const concreteLiner = matte(0x242827, { emissive: 0x0a1010 })
  for (let start = 591; start < 1313; start += 80) {
    const section = group(scene)
    for (let d = start; d < Math.min(1313, start + 80); d += 4) {
      const p = r.at(d),
        q = r.at(d + 4),
        b = part(section, p.x, p.y, p.z, tangent(r, d + 2))
      b.rotation.order = 'YXZ'
      b.rotation.z = Math.atan((q.y - p.y) / 4)
      for (const s of [-1, 1]) {
        block(b, concreteLiner, 2, 2.65, s * 2.42, 4.23, 6.09, 0.48)
        block(b, dark, 2, 1.14, s * 2.11, 4.23, 0.122, 0.16)
        block(b, dark, 0, 2.67, s * 2.09, 0.14, 5.82, 0.18)
        if ((d - 591) % 20 === 0) block(b, light, 1, 2.73, s * 2.118, 1.13, 0.064, 0.09)
      }
      block(b, concreteLiner, 2, 5.85, 0, 4.3, 0.31, 4.78)
      block(b, dark, 2, -0.122, 0, 4.3, 0.216, 4.78)
    }
    groups.push({ p: r.at(start + 40), g: kit.finish(section) })
  }
  for (let i = 0; i < stopNames.length; i++) {
    const g = group(scene)
    if (i !== 3) platform(kit, g, i, 0)
    if (i !== 0 && i !== 6) platform(kit, g, i, 1)
    const p = routes[0].at(routes[0].stops[i])
    groups.push({ p, g: kit.finish(g) })
  }
  for (const [d, sign] of [
    [591, 1],
    [1313, -1],
  ]) {
    const g = group(scene)
    portal(kit, g, routes[0], d, sign)
    groups.push({ p: routes[0].at(d), g: kit.finish(g) })
  }
  return (eye) => {
    for (const { p, g } of groups) g.visible = Math.hypot(eye.x - p.x, eye.z - p.z) < 204
  }
}
