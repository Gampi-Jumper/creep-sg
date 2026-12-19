// The machines still hum. Prices in francs, boosts in seconds.
export const goods = [
  { name: 'Schoggistängel', price: 3, info: '+25 Leben' },
  { name: 'Sandwich von vorgestern', price: 6, info: 'Volles Leben, liegt 20 s schwer im Magen' },
  { name: 'Energydrink', price: 5, info: '60 s schneller unterwegs' },
  { name: 'Kaffee', price: 4, info: '90 s erholt sich die Deckung doppelt so schnell' },
  { name: 'Überraschungsfach', price: 2, info: 'Niemand weiss, was herauskommt' },
]
const jamChance = [0.1, 0.1, 0.1, 0.1, 0.3]

// Applies one article. `body` is the game state with health, `boosts` the timers.
export function consume(index, body, boosts, random) {
  const heal = (n) => (body.health = Math.max(1, Math.min(100, body.health + n)))
  if (index === 0) return heal(25), 'Schmeckt noch. 25 Leben mehr.'
  if (index === 1) {
    heal(100)
    boosts.heavy = 20
    return 'Satt und geheilt, aber träge.'
  }
  if (index === 2) return (boosts.energy = 60), 'Deine Beine kribbeln. Los!'
  if (index === 3) return (boosts.coffee = 90), 'Lauwarm, aber stark.'
  const r = random()
  if (r < 0.22) return heal(50), 'Eine Rolle Biberli. 50 Leben mehr.'
  if (r < 0.4) return (boosts.energy = 60), 'Ein Energydrink. Glück gehabt.'
  if (r < 0.56) return (boosts.coffee = 90), 'Ein Kaffee im Pappbecher.'
  if (r < 0.7) return { coins: 6, text: 'Das Münzfach springt auf. 6 Franken!' }
  if (r < 0.86) return 'Ein leerer Becher. Danke für nichts.'
  return heal(-10), 'Joghurt, abgelaufen 2024. 10 Leben weniger.'
}
// Nobody should pay for something that has no effect.
export const useless = (index, body) => index < 2 && body.health >= 100
export const jams = (index, random) => random() < jamChance[index]
