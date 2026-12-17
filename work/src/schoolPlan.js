import { gbs, viewpoint } from './venuePlan.js'

const c = Math.cos(gbs.angle),
  s = Math.sin(gbs.angle)
export const height = 3.12,
  run = 3.15,
  front = -11,
  back = front - run
export const buildings = [
  {
    name: 'GBS',
    x: 0,
    z: 0,
    y: 104.96,
    width: 20.5,
    pitch: height,
    floors: [
      ['Aula', 'mampf.', 'Empfang', 'Medienlounge'],
      ['Bauplanung', 'Architektur', 'Modellbau', 'Bautechnik'],
      ['Elektrotechnik', 'Elektronik', 'Automation', 'Messtechnik'],
      ['Informatik', 'Mediamatik', 'Netzwerktechnik', 'ICT'],
      ['Allgemeinbildung', 'Mathematik', 'Sprachen', 'Berufsmaturität'],
      ['Zeichensaal', 'Projektatelier', 'Sammlung', 'Studienraum'],
    ],
  },
  {
    name: 'Gestaltung',
    x: 56,
    z: -28.82,
    y: 104.9,
    width: 15.7,
    pitch: 2.86,
    floors: [
      ['Ausstellung', 'Medienlounge', 'Empfang', 'Grafik'],
      ['Zeichensaal', 'Typografie', 'Illustration', 'Fotografie'],
      ['Modellbau', 'Projektatelier', 'Design', 'Studienraum'],
    ],
  },
]
export const levelName = (n) => (n ? n + '. OG' : 'EG')
export function localPoint(p, b) {
  const x = p.x - gbs.x,
    z = p.z - gbs.z
  return { x: x * c - z * s - b.x, z: x * s + z * c - b.z }
}
export function schoolDoor(player) {
  if (player.ride || player.tunnel || player.bore) return
  if (player.school) {
    const { building: b, x, z, floor } = player.school
    if (!floor && z > -2.25 && Math.abs(x) < (b === buildings[0] ? 3.55 : 2.42)) return b
    return
  }
  const p = player.p
  if (Math.abs(p.x - gbs.x) > 85 || Math.abs(p.z - gbs.z) > 85) return
  return buildings.find((b) => {
    const { x, z } = localPoint(p, b)
    return Math.abs(x) < (b === buildings[0] ? 3.95 : 2.94) && z > 0 && z < 3.95 && Math.abs(p.y - b.y) < 1.5
  })
}
export function useDoor(player, b, levels) {
  const entering = !player.school
  const place = viewpoint(gbs, b.x, b.z + (entering ? -2.55 : 2.55), entering ? 0 : Math.PI)
  player.school = entering ? { building: b, levels, x: 0, z: -2.55, floor: 0, rise: 0 } : null
  player.yaw = place.yaw
  player.pitch = -0.055
  player.p.set(place.x, b.y + 0.018, place.z)
  player.eyeY = player.p.y
  player.v.setScalar(0)
  player.grounded = true
  player.clear()
}
export function schoolLabel({ building: b, x, z, floor }) {
  const room =
    Math.abs(x) < 2.25 && z < front
      ? 'Treppe'
      : Math.abs(x) < 4 && z > -7
        ? floor
          ? 'Pausenzone'
          : 'Foyer'
        : z > -7 || z < front
          ? b.floors[floor][(z > -7 ? 2 : 0) + (x > 0 ? 1 : 0)]
          : 'Korridor'
  return b.name + ' · ' + levelName(floor) + ' · ' + room
}

// Two half flights share a landing. At the corridor, join the nearest
// full floor. On the intermediate landing, join the nearest half floor.
export function walkSchool(state, dx, dz) {
  const b = state.building,
    last = b.floors.length - 1
  const radius = 0.235
  const blocked = (x, z) => {
    if (Math.abs(x) > b.width - radius || z > -radius || z < -18 + radius) return true
    if (Math.abs(x) < 2.24 && z < front) {
      if (z < -16.52) return true
      if (z > back && (Math.abs(x) < 0.31 || (x > 0 && state.rise === 0) || (x < 0 && state.rise === last)))
        return true
    }
    return state.levels[state.floor].solids.some(
      ([a, d, w, h]) => Math.abs(x - a) < w / 2 + radius && Math.abs(z - d) < h / 2 + radius,
    )
  }
  if (!blocked(state.x + dx, state.z)) state.x += dx
  if (!blocked(state.x, state.z + dz)) state.z += dz
  const { x, z } = state
  if (Math.abs(x) < 2.24 && z < front) {
    const f = Math.min(1, (front - z) / run) * 0.5
    const offset = z <= back ? 0.5 : x < 0 ? f : -f
    state.rise = Math.max(0, Math.min(last, Math.round(state.rise - offset) + offset))
  } else state.rise = Math.round(state.rise)
  state.floor = Math.round(state.rise)
}
export function schoolStep(player, dt) {
  const { school: a, p, v } = player
  const b = a.building
  walkSchool(a, (c * v.x - s * v.z) * dt, (s * v.x + c * v.z) * dt)
  const at = viewpoint(gbs, b.x + a.x, b.z + a.z)
  v.x = (at.x - p.x) / dt
  v.z = (at.z - p.z) / dt
  p.set(at.x, b.y + a.rise * b.pitch + 0.018, at.z)
  v.y = 0
  player.grounded = true
}
