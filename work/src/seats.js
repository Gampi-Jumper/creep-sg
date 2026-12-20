import { doorAt, ends } from './timetable.js'

// Benches of the six tram bodies in their own X axis, shared by the model and the passengers.
export const centres = doorAt.map((_, i) => (ends[i] + ends[i + 1]) / 2)
export const pitch = 1.005
// Distance of the two seats of a bench from the middle of the aisle.
export const offsets = [0.542, 0.924]
export function saloon(i) {
  const half = (ends[i + 1] - ends[i]) / 2
  const end = i === 0 ? -1 : i === 5 ? 1 : 0, door = doorAt[i]
  const lo = -half + (end === -1 ? 1.23 : 0.235), hi = half - (end === 1 ? 1.23 : 0.235)
  return { half, end, door, lo, hi, runs: door == null ? [[lo, hi]] : [[lo, door - 0.724], [door + 0.724, hi]] }
}
// Facing pairs between two partitions.
export function benches([a, b]) {
  const rows = Math.floor((b - a - 0.26) / pitch)
  return Array.from({ length: rows }, (_, j) => ({ x: (a + b) / 2 + (j - (rows - 1) * 0.5) * pitch, dir: j % 2 ? -1 : 1 }))
}
// Every bench on either side, s measured along the whole tram.
export const places = centres.flatMap((c, i) =>
  saloon(i).runs.flatMap((r) => benches(r).flatMap(({ x, dir }) => [-1, 1].map((side) => ({ s: c + x, side, dir })))),
)
