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
