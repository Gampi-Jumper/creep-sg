// Survey anchors in local LV95 metres. The local +Z axis points out of
// the facade. Use the same frame for the entrance, grade and arrival view.
export const gbs = { x: -592.38, z: 1312.5, angle: -2.5947 }
export const roundhouse = { x: -769.2, z: 303.4, angle: 0 }
export const theatre = { x: 274.97, z: -318.1, angle: -1.007 }
export function viewpoint(anchor, x, z, look = 0, pitch = 0.07) {
  const c = Math.cos(anchor.angle),
    s = Math.sin(anchor.angle)
  return { x: anchor.x + c * x + s * z, z: anchor.z - s * x + c * z, yaw: look - anchor.angle, pitch }
}
export const venues = [
  { label: 'GBS · Riethüsli', ...viewpoint(gbs, 8, 20, -0.37, 0.19), radius: 75 },
  { label: 'Lokremise', ...viewpoint(roundhouse, 12, -1, -1.69, 0.025), radius: 54 },
  { label: 'Theater St. Gallen', ...viewpoint(theatre, 3, 19, -0.17, 0.106), radius: 53 },
]
export const designCourt = {
  label: 'GBS · Schule für Gestaltung',
  ...viewpoint(gbs, 51, -12, 0.3, 0.12),
}
// Paved entry areas in the same local coordinates as the buildings.
// Both the ground shader and the vegetation use these boundaries.
export const courts = [
  [gbs, 0, 3.2, 20.8, 4.1],
  [gbs, 51, -18, 22.8, 11.5],
  [theatre, 0, 5, 18.6, 7.5],
].map(([anchor, x, z, halfWidth, halfDepth]) => ({
  ...viewpoint(anchor, x, z),
  c: Math.cos(anchor.angle),
  s: Math.sin(anchor.angle),
  halfWidth,
  halfDepth,
}))
export function inCourt(x, z) {
  return courts.some((a) => {
    const dx = x - a.x,
      dz = z - a.z
    return Math.abs(dx * a.c - dz * a.s) < a.halfWidth && Math.abs(dx * a.s + dz * a.c) < a.halfDepth
  })
}
export const specialWalls = new Map([
  [13321, 14],
  [13323, 14],
  [1310, 15],
  [3077, 16],
])
const smooth = (d) => (d <= 0 ? 0 : d >= 1 ? 1 : d * d * (3 - 2 * d))
export function venueGround(x, z, y) {
  if (Math.abs(x - roundhouse.x) < 16 && Math.abs(z - roundhouse.z) < 16) {
    const t = smooth((Math.hypot(x - roundhouse.x, z - roundhouse.z) - 12.4) / 3)
    return 20.31 + t * (y - 20.31)
  }
  if (Math.abs(x - gbs.x) > 85 || Math.abs(z - gbs.z) > 85) return y
  const c = Math.cos(gbs.angle),
    s = Math.sin(gbs.angle)
  const u = (x - gbs.x) * c - (z - gbs.z) * s,
    v = (x - gbs.x) * s + (z - gbs.z) * c
  // Restore the two level thresholds where the bare-earth DEM drops
  // under the school. Keep the fall towards the road and the forest.
  const forecourt = 1 - smooth(Math.max(Math.abs(u) - 20, Math.abs(v - 2) - 3) / 3.8)
  const studio = 1 - smooth(Math.max(Math.abs(u - 57) - 16, Math.abs(v + 27) - 2.5) / 6.5)
  return y + (104.96 - y) * forecourt + (104.9 - y) * studio
}
