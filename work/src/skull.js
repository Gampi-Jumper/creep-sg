// Face rings shared by the portrait atlas and the 3D mesh. Eye line = 0.
export const skull = [
  // height, half width, half depth and centre of the section in mm
  [-1, 0, 0, -18],
  [-0.97, 26, 31, -17],
  [-0.9, 45, 54, -16],
  [-0.79, 61, 77, -14],
  [-0.64, 73, 92, -10],
  [-0.44, 78, 98, -6],
  [-0.23, 77, 100, -3],
  [0, 76, 97, -2],
  [0.18, 77, 94, 0],
  [0.35, 74, 90, 2],
  [0.52, 70, 81, 10],
  [0.68, 63, 67, 22],
  [0.8, 53, 51, 35],
  [0.92, 36, 31, 54],
  [0.98, 22, 18, 67],
  [1, 0, 0, 72],
]
export function section(t) {
  const i = skull.findIndex((row) => row[0] >= t)
  if (i <= 0) return skull[i < 0 ? skull.length - 1 : 0]
  const lo = skull[i - 1],
    hi = skull[i],
    a = (t - lo[0]) / (hi[0] - lo[0])
  return lo.map((n, j) => n + (hi[j] - n) * a)
}
// Hair colour and length; no personal data in the asset names.
export const hair = [null, 0x584437, null, 0x43291c, 0x593c2a, 0x2c201c, 0x4c291e, 0x68472d, 0x665035]

// Dimensions derived from each source. The eyes, bridge of the nose and chin
// determine the front profile. Width and vertical distances are in millimetres.
const profiles = [
  // radius, crown, chin, jaw width factor, half eye spacing, nose tip, lip line
  [79, 117, 144, 1.08, 35, 0.26, 0.47],
  [86, 116, 131, 1.13, 33, 0.27, 0.49],
  [85, 111, 128, 1.09, 38, 0.27, 0.54],
  [76, 119, 124, 1, 33, 0.31, 0.565],
  [81, 135, 130, 1.05, 35, 0.3, 0.54],
  [82, 132, 126, 1.05, 35, 0.345, 0.546],
  [81, 126, 122, 1.08, 38, 0.3, 0.55],
  [78, 116, 129, 1.05, 34, 0.275, 0.54],
  [79, 125, 128, 1.0, 35, 0.36, 0.63],
]
export function features(id) {
  const [radius, upper, lower, jaw, eyes, nose, mouth] = profiles[id]
  return { radius, upper, lower, jaw, eyes, nose, mouth }
}
export function portraitWidth(id, t) {
  const jaw = Math.max(0, Math.min(1, (t - 0.26) / 0.52))
  return (section(t)[1] / 76) * (1 + (profiles[id][3] - 1) * jaw)
}
// Give the front of the head most of each tile. Orthographic projection
// preserves facial detail while the rear shares the narrow edge strips.
const boundary = 1.28,
  front = 0.38
export function longitude(u) {
  const f = Math.abs(u - 0.5)
  const angle =
    f <= front
      ? Math.asin((f / front) * Math.sin(boundary))
      : boundary + ((f - front) * (Math.PI - boundary)) / (0.5 - front)
  return Math.sign(u - 0.5) * angle
}
export function portraitU(angle) {
  const a = Math.abs(angle)
  return (
    0.5 +
    Math.sign(angle) *
      (a <= boundary
        ? (front * Math.sin(a)) / Math.sin(boundary)
        : front + ((0.5 - front) * (a - boundary)) / (Math.PI - boundary))
  )
}
