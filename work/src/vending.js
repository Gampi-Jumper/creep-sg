import { rng } from './utils.js'

// The machines still hum. Prices in francs, boosts in seconds.
export const goods = {
  bar: { name: 'Schoggistängel', price: 3, info: '+25 Leben', word: 'Weiss angelaufen, aber ehrlich.' },
  biberli: { name: 'Biberli', price: 5, info: '+50 Leben', word: 'Überlebt jede Apokalypse.' },
  sandwich: { name: 'Sandwich von vorgestern', price: 6, info: 'Volles Leben, aber 20 s schwer im Magen', word: 'Vorgestern war vor drei Wochen.' },
  energy: { name: 'Energydrink', price: 5, info: '60 s schneller unterwegs', word: 'Leuchtet im Dunkeln leicht nach.' },
  coffee: { name: 'Kaffee', price: 4, info: '90 s erholt sich die Deckung doppelt so schnell', word: 'Lauwarm seit November.' },
  sugar: { name: 'Traubenzucker', price: 4, info: '45 s schneller schlagen', word: 'Für Prüfungen und Überfälle.' },
  nuts: { name: 'Chili-Nüssli', price: 5, info: '45 s härter schlagen', word: 'Schärfe: Notaufnahme.' },
  mint: { name: 'Pfefferminz', price: 4, info: '60 s bemerken dich Infizierte erst spät', word: 'Du riechst weniger nach Mensch.' },
  surprise: { name: 'Überraschung', price: 2, info: 'Niemand weiss, was drin ist', word: 'Es hat sich gerade bewegt.' },
}
export const food = ['bar', 'biberli', 'sandwich']
export const boosts = {
  energy: { name: 'Energy', time: 60 },
  coffee: { name: 'Kaffee', time: 90 },
  sugar: { name: 'Traubenzucker', time: 45 },
  nuts: { name: 'Chili', time: 45 },
  mint: { name: 'Pfefferminz', time: 60 },
  heavy: { name: 'Schwer im Magen', time: 20 },
}
const healing = { bar: 25, biberli: 50, sandwich: 100 }
const taste = {
  bar: 'Schmeckt noch. 25 Leben mehr.',
  biberli: 'Zäh, süss, St. Gallen. 50 Leben mehr.',
  sandwich: 'Satt und geheilt, aber träge.',
  energy: 'Deine Beine kribbeln. Los!',
  coffee: 'Lauwarm, aber stark.',
  sugar: 'Deine Hände zittern vor Tempo.',
  nuts: 'Dir tränen die Augen. Den anderen gleich auch.',
  mint: 'Frisch. Fast schon lebendig.',
}
// Five columns and four shelves, A1 to D5. Most of it was emptied during the first days.
export const columns = 5, shelves = 4
export const code = (cell) => 'ABCD'[Math.floor(cell / columns)] + ((cell % columns) + 1)
const odds = ['bar', 'bar', 'biberli', 'biberli', 'sandwich', 'energy', 'coffee', 'sugar', 'nuts', 'mint', 'surprise']

// What a machine held when the city fell silent. The same for everybody, as only
// the sales are stored. There is always something to eat and something that helps.
export function stock(index) {
  const random = rng(4207 + index * 131)
  const pick = (list) => list[Math.floor(random() * list.length)]
  const cells = Array(columns * shelves).fill(null)
  const kinds = [pick(food), pick(['energy', 'coffee', 'sugar', 'nuts', 'mint'])]
  for (const goal = 5 + Math.floor(random() * 3); kinds.length < goal; ) {
    const id = pick(odds)
    if (kinds.filter((k) => k === id).length < 2) kinds.push(id)
  }
  for (const id of kinds) {
    let cell
    do cell = Math.floor(random() * cells.length)
    while (cells[cell])
    cells[cell] = { id, n: 1 + Math.floor(random() * 3) }
  }
  return cells
}

// Applies one article. `body` is the game state with health, `timers` the boosts.
export function consume(id, body, timers, random) {
  const heal = (n) => (body.health = Math.max(1, Math.min(100, body.health + n)))
  if (id !== 'surprise') {
    if (healing[id]) heal(healing[id])
    const effect = id === 'sandwich' ? 'heavy' : id
    if (boosts[effect]) timers[effect] = boosts[effect].time
    return taste[id]
  }
  const r = random()
  if (r < 0.22) return heal(50), 'Eine Rolle Biberli. 50 Leben mehr.'
  if (r < 0.4) return (timers.energy = 60), 'Ein Energydrink. Glück gehabt.'
  if (r < 0.56) return (timers.nuts = 45), 'Chili-Nüssli. Dir tränen die Augen.'
  if (r < 0.7) return { coins: 6, text: 'Darin klimpert es. 6 Franken!' }
  if (r < 0.86) return 'Ein leerer Becher. Danke für nichts.'
  return heal(-10), 'Joghurt, abgelaufen 2024. 10 Leben weniger.'
}
// Nobody should waste food that has no effect.
export const useless = (id, body) => !!healing[id] && body.health >= 100
export const jams = (id, random) => random() < (id === 'surprise' ? 0.25 : 0.1)
