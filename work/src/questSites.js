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
// Each machine stands flat against a wall on paved, level ground. yaw points away from it.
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
  { x: -1775.54, z: 1296.48, yaw: -2.805 }, // Landhausstrasse
  { x: -2366.02, z: 972.16, yaw: -3.102 }, // Zürcher Strasse
  { x: 2206.01, z: -1445.08, yaw: 3.015 }, // Martinsbruggstrasse
  { x: -2724.96, z: 1879.03, yaw: 2.245 }, // Ginsterweg
  { x: -3303.49, z: 1090.44, yaw: 0.36 }, // Rechenwaldstrasse
  { x: 3241.7, z: -1388.32, yaw: -2.617 }, // Vogelherdstrasse
  { x: 2771, z: -2219.43, yaw: 3.134 }, // Remishuebstrasse
  { x: -3376.42, z: 1720.16, yaw: -2.119 }, // Zürcher Strasse
  { x: 4416.82, z: -158.35, yaw: 2.278 }, // Bernhardsweg
  { x: -5873.42, z: 2721.79, yaw: -2.773 }, // Lilienthalstrasse
]
