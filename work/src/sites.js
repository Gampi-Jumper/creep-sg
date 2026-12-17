import { arenaPlaces } from './arenaPlan.js'
import { venues } from './venuePlan.js'
// Arrival points in local LV95 metres. Labels and the street HUD share these coordinates.
export const sites = [
  { label: 'Stadtpark', x: 454, z: -367, yaw: 0, pitch: 0.105, radius: 80 },
  { label: 'Drei Weieren', x: 641.95, z: 439.32, yaw: -0.531, pitch: -0.07, radius: 112 },
  { label: 'Güterhalle', x: -967, z: 718, yaw: 0.98, pitch: 0.065, radius: 78 },
  { label: 'Linsenbühlkirche', x: 731, z: -300, yaw: 0.93, pitch: 0.295, radius: 48 },
  { label: 'Rosenberg · HSG', x: -83.65, z: -922.5, yaw: -0.62, pitch: 0.097, radius: 98 },
  ...venues,
  ...arenaPlaces,
]
