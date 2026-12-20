import { turn, world } from './hub.js'
import { platformSide, routes, times } from './timetable.js'
import { gbs } from './venuePlan.js'
import { place, world as hall } from './schulzimmer.js'

// Places of the missions and machines in local LV95 metres.
export const grill = {
  x: -30,
  z: -204,
  yaw: 0.4,
  arena: 19,
  field: { x: -29, z: -198.8, r: 2 },
  mustard: { x: -35, z: -207 },
  reward: { x: -28, z: -202, yaw: 0.8 },
  // Reachable on foot from all sides, checked against the city model.
  spawns: [
    { x: -30, z: -185 },
    { x: -18.8, z: -188.6 },
    { x: -11.9, z: -198.1 },
    { x: -12.6, z: -209.3 },
    { x: -18.8, z: -219.4 },
    { x: -30, z: -223 },
    { x: -46.4, z: -219.9 },
    { x: -49, z: -204 },
    { x: -46.9, z: -197.1 },
    { x: -37.2, z: -190.4 },
  ],
}
// „Anschluss verpasst“ in the frame of the station, see hub.js. Every track has a
// lit spot in front of the carriage: first sector A, then D at the far end.
const spot = (u, v) => ({ ...world(u, v), u, v })
export const along = Math.PI / 2 - turn
export const depot = {
  field: { ...world(58.6, 43.6), r: 1.9 },
  cart: { ...world(62.6, 43.3), yaw: along },
  // After a failed attempt the player wakes up here, next to the field.
  retry: { ...world(53.6, 44), yaw: along },
  plaza: [spot(45, 46.8), spot(48, 54.5), spot(70, 55), spot(90, 52), spot(97, 46.8)],
  way: [[66, 43.2], [70, 42.9], [73.4, 41], [73.4, 25.5], [74.8, 20.5], [76, 14], [76, 8], [76, 2], [76, -4], [76, -10], [74.8, -16.5]],
  deep: [3, 11],
  tracks: {
    1: {
      rail: 5.9,
      doors: { A: spot(30, 9.3), D: spot(3, 9.3) },
      spawns: [spot(18, 11), spot(-9, 11), spot(-22, 10), spot(56, 10)],
      way: [[76, -6], [76, 1], [76, 8], [75.4, 12.4], [73, 14.1], [68, 14.24], [62, 14], [56, 14.24], [50, 14.3], [38.6, 13.5], [33, 11.6], [25, 9.8], [17, 9.5], [9, 9.4]],
      deep: [0, 9],
      hint: 'Wende und biege rechts ab.',
    },
    3: {
      rail: -9.01,
      doors: { A: spot(31, -5.6), D: spot(4, -5.6) },
      spawns: [spot(19, -3), spot(-9, -4), spot(-22, -4), spot(66, -4)],
      way: [[76, -6.8], [75.2, -4.2], [72, -3.83], [66, -4.1], [60, -3.6], [54.5, -3.83], [41, -5.2], [34, -5.6], [26, -5.6], [18, -5.6], [10, -5.6]],
      deep: [0, 6],
      hint: 'Ein Stück zurück, dann rechts.',
    },
    7: {
      rail: -39.32,
      doors: { A: spot(47, -35.5), D: spot(20, -35.5) },
      spawns: [spot(36, -33), spot(8, -34), spot(-4, -34), spot(82, -33.5)],
      way: [[76, -12], [76, -18], [76, -24], [76, -28.5], [75.2, -32.4], [72, -33.4], [57, -34], [51, -35.4], [42, -35.5], [34, -35.5], [26, -35.5]],
      deep: [0, 6],
      hint: 'Geradeaus weiter, dann links.',
    },
  },
}
// „Billettkontrolle“ on the Appenzell track, from the station through the Ruckhalde
// tunnel to Riethüsli. A spot is measured along the track and away from it.
const beside = (stop, along, off) => {
  const route = routes[1], s = route.stops[stop] + along, a = route.at(s), b = route.at(s + 1)
  const o = (off * platformSide(stop, 1)) / Math.hypot(b.x - a.x, b.z - a.z)
  return { x: a.x - (b.z - a.z) * o, z: a.z + (b.x - a.x) * o }
}
export const tramway = {
  side: 1, from: 2, via: 1, to: 0,
  // Timetable seconds of both arrivals, and where the power fails.
  due: [-times[1][1], -times[0][1]],
  bore: [1290, 640],
  field: { ...beside(2, 9, 7), r: 1.9 },
  retry: beside(2, 9, 11),
  // On the platform itself, as a wall follows right behind it.
  reward: { ...beside(0, -12, 3.3), yaw: 0.7 },
}
// Each machine stands flat against a wall on paved, level ground. yaw points away from it.
// Saves count the articles sold by position in this list, so new ones belong at the end.
export const machines = [
  { x: -55.87, z: -70.25, yaw: 0.544 }, // Hinterlauben
  { x: -224.18, z: -23.19, yaw: -1.228 }, // Waisenhausstrasse
  { x: 41.57, z: 89.93, yaw: -2.832 }, // Klosterhof
  { x: 76.94, z: -198.57, yaw: -0.702 }, // Scherrerplatz
  { x: -141.96, z: -236.98, yaw: 0.287 }, // Hirschengässlein
  { x: -147.05, z: 171.59, yaw: 1.894 }, // Oberer Graben
  { x: 249.04, z: -73.96, yaw: -1.222 }, // Burggraben
  { x: -61.29, z: -381.58, yaw: 0.643 }, // St.Mangen-Platz
  { x: -351.67, z: 82.08, yaw: -2.612 }, // Merkurstrasse
  { x: 141.31, z: 225.73, yaw: 2.041 }, // Untere Mühlentreppe
  { x: 230.95, z: -282.38, yaw: 2.055 }, // Brühlweg
  { x: -293.59, z: 274.27, yaw: -2.867 }, // Bleichestrasse
  { x: 239.08, z: -625.63, yaw: 2.57 }, // Schützengartenweg
  { x: 613.07, z: -30.68, yaw: -0.815 }, // Dreilindengässlein
  { x: 293.36, z: 542.31, yaw: 1.196 }, // Bubenbergweg
  { x: 569.94, z: -418.44, yaw: -0.985 }, // Steinachstrasse
  { x: -751.26, z: 128.19, yaw: -1.2 }, // Tulpenweg
  { x: -551.59, z: 534.2, yaw: -1.017 }, // Pestalozziweg
  { x: 688.89, z: -839.47, yaw: -2.766 }, // Steinachstrasse
  { x: -949.27, z: 580.22, yaw: 0.885 }, // Paradiesstrasse
  { x: 1000.31, z: -383.25, yaw: -2.608 }, // Kleinbergstrasse
  { x: -1208.81, z: -180.8, yaw: 0.763 }, // Schorenplatz
  { x: 1046.51, z: -817.93, yaw: -1.079 }, // Greithstrasse
  { x: 116.64, z: -1473.81, yaw: -0.572 }, // Engelauweg
  { x: -1138.78, z: 911.76, yaw: -0.948 }, // Bauhofstrasse
  { x: -1660.48, z: 285.19, yaw: -2.883 }, // Rosenfeldstrasse
  { x: -635.39, z: 1518.89, yaw: 1.417 }, // Riethüslistrasse
  { x: 1145.06, z: -1469.09, yaw: 2.382 }, // Pelikanstrasse
  { x: 1704.11, z: -1070.12, yaw: -0.799 }, // Völkinplatz
  { x: -1769.26, z: 1285.51, yaw: 0.339 }, // Landhausstrasse
  { x: -2366.02, z: 972.16, yaw: -3.102 }, // Zürcher Strasse
  { x: 2206.01, z: -1445.08, yaw: 3.015 }, // Martinsbruggstrasse
  { x: -2724.96, z: 1879.03, yaw: 2.245 }, // Ginsterweg
  { x: -3303.49, z: 1090.44, yaw: 0.36 }, // Rechenwaldstrasse
  { x: 3223.58, z: -1397.64, yaw: 0.525 }, // Vogelherdstrasse
  { x: 2771, z: -2219.43, yaw: 3.134 }, // Remishuebstrasse
  { x: -3376.42, z: 1720.16, yaw: -2.119 }, // Zürcher Strasse
  { x: 4416.82, z: -158.35, yaw: 2.278 }, // Bernhardsweg
  { x: -5873.42, z: 2721.79, yaw: -2.773 }, // Lilienthalstrasse
  // One within sight of every mission
  { x: -14.06, z: -216.89, yaw: -1.364 }, // Marktplatz
  { x: -477.52, z: 111.22, yaw: 1.175 }, // Hauptbahnhof
  { x: -577.68, z: 225.9, yaw: 0.886 }, // Bahnhof AB
  { x: -659.55, z: 1449.66, yaw: 2.022 }, // Haltestelle Riethüsli
  { ...hall(place.machine), yaw: gbs.angle - Math.PI / 2, indoors: true }, // Eingangshalle der GBS
  // Known places
  { x: 459.28, z: -345.53, yaw: 2.498 }, // Stadtpark
  { x: 597.1, z: 464.16, yaw: -2.858 }, // Drei Weieren
  { x: -967.25, z: 722.8, yaw: -2.269 }, // Güterhalle
  { x: 721.36, z: -284.5, yaw: 2.26 }, // Linsenbühlkirche
  { x: -65.71, z: -915.56, yaw: -2.238 }, // HSG
  { x: -751.34, z: 308.61, yaw: -1.779 }, // Lokremise
  { x: -5384.37, z: 1994.96, yaw: 2.856 }, // Berit Sitterstadion
  { x: -5248.3, z: 1961.16, yaw: -1.148 }, // Shopping Arena
  { x: 832.81, z: -115.46, yaw: 0.424 }, // Schülerhaus
  { x: 2086.75, z: -182.32, yaw: 0.095 }, // Notkersegg
]
machines.forEach((m, i) => (m.index = i))
