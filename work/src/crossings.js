// Spans that the first survey pass left out, from the AV outlines. Positions
// are local metres along a → b, levels are metres above 650 (LN02). Where the
// municipal boundary cuts a bridge, `stop` closes it and `end` carries the
// structure on to the far bank.
export const crossings = [
  { name: 'Sitterviadukt SOB', type: 'sob', a: [-3716.1, 2565.4], b: [-3812.8, 2727.2], w: 5.2, s: [-3, 187], y: [33.1, 0.0134], stop: 1, end: 372 },
  { name: 'Haggenbrücke', type: 'haggen', a: [-2724.1, 2615.2], b: [-2727, 2774.9], w: 4.1, s: [-8, 156], y: [47.7, -0.006], stop: 1, end: 392 },
  { name: 'Kräzernbrücke', type: 'sandstone', a: [-4119.2, 2063.5], b: [-4024.2, 2092.2], w: 9.9, s: [-5, 143], y: [-40.4, -0.012] },
  { name: 'Mühlenstrasse', type: 'beam', a: [150, 265.2], b: [120.6, 283.3], w: 9.8, s: [-4, 38], y: [54.2, 0] },
  { name: 'Spiseggbrücke', type: 'beam', a: [-2729.2, 11.9], b: [-2707.8, -16.1], w: 9.3, s: [-3, 33], y: [-78.9, 0.008], stop: 1, end: 66 },
  { name: 'Alte Spiseggbrücke', type: 'covered', a: [-2761.8, -25.4], b: [-2747, -42.6], w: 4.9, s: [-4, 15], y: [-80.2, 0.012], stop: 1, end: 47, ridge: 6.6 },
  { name: 'Rechensteg', type: 'suspension', a: [-2872.9, 753.1], b: [-2823.4, 698.9], w: 1.5, s: [-3, 77], y: [-76, 0] },
  { name: 'Kubelbrücke', type: 'covered', a: [-3768.4, 2686], b: [-3759, 2697], w: 4.8, s: [-4, 12], y: [-54, 0], stop: 1, end: 27, ridge: 4.8 },
  { name: 'Brücke im Kubel', type: 'beam', a: [-3922.1, 2567.3], b: [-3909.9, 2544.8], w: 5.1, s: [-5, 34], y: [-55.6, -0.012] },
  { name: 'Steg Gründenmoos', type: 'beam', a: [-4904.8, 1983.6], b: [-4900.5, 2003.4], w: 4.5, s: [-4, 24], y: [4.4, 0.004] },
  { name: 'Hätterensteg', type: 'foot', a: [-1565.9, -628.1], b: [-1583, -641.2], w: 2.1, s: [-6, 24], y: [-87.6, -0.008], stop: 1, end: 42 },
  { name: 'Kreuzackerstrasse', type: 'beam', under: true, a: [-1187.3, 344.2], b: [-1179.6, 368.2], w: 8.8, s: [-4, 30], y: [32.6, -0.03] },
].map((c) => {
  const l = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1])
  const ux = (c.b[0] - c.a[0]) / l, uz = (c.b[1] - c.a[1]) / l
  const corner = (s, t) => [c.a[0] + ux * s - uz * t, c.y[0] + c.y[1] * s, c.a[1] + uz * s + ux * t]
  const [from, to] = c.s, h = c.w / 2
  return { ...c, ux, uz, outline: [corner(from, -h), corner(to, -h), corner(to, h), corner(from, h)] }
})

// The city model lists these two covered timber bridges as houses.
export const roofed = new Set([799, 8951])

// How the spans already in decks.json are carried. `at` is a point on the deck.
export const styles = [
  { at: [-3990, 1933], name: 'Fürstenlandbrücke', type: 'concreteArch', main: 167, span: 104 },
  { at: [-4034, 2376], name: 'Sitterviadukt SBB', type: 'stone' },
  { at: [-2562, 306], type: 'box', pitch: 66, depth: 3.4 },
  { at: [-2570, 289], type: 'box', pitch: 66, depth: 3.4 },
  { at: [-2700, 345], type: 'hung' },
  // Slim slabs above the tram.
  { at: [-787, 433], type: 'beam', slab: 0.45, depth: 0.15 },
  { at: [-1225, 921], type: 'beam', slab: 0.45, depth: 0.15 },
]
// Two surveyed decks stop right on the tram track, one of them far too low.
// Both run on to the street behind it. `at` lies on the deck, `by`
// is the missing length and `level` the new height there, just above that
// street, so that tram and contact wire pass below.
const reaching = [
  { at: [-787, 433], toward: [0.777, 0.63], by: 9, level: 27.1 },
  { at: [-1225, 921], toward: [0.555, 0.832], by: 6, level: 33.3 },
]
export function mended(outline) {
  const within = ([x, z]) => {
    let inside = false
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [a, , b] = outline[i], [c, , d] = outline[j]
      if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) inside = !inside
    }
    return inside
  }
  const fix = reaching.find(({ at }) => within(at))
  if (!fix) return outline
  const along = outline.map(([x, , z]) => x * fix.toward[0] + z * fix.toward[1]), middle = (Math.min(...along) + Math.max(...along)) / 2
  return outline.map(([x, y, z], i) => along[i] < middle ? [x, y, z] : [x + fix.toward[0] * fix.by, fix.level, z + fix.toward[1] * fix.by])
}
// Street and path paint at the foot of a span belongs to its deck.
export const shadows = crossings.filter((c) => !c.under).map(({ a, ux, uz, w, s, end }) => ({
  a, ux, uz, half: w / 2 + 2.6, from: s[0] + 3, to: Math.max(s[1], end || 0) - 3,
}))
