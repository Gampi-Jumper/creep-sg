// Checks waffen.json. The build stops here with a readable message instead of
// publishing a game with a broken weapon.
const weapon = { reichweite: [0.5, 12], schaden: [0.05, 100], schlagdauer: [0.2, 5], ziele: [1, 20, true], blockkosten: [0, 5] }
export const limits = {
  waffen: { baseballschlaeger: weapon, grillzange: weapon, hartschalenkoffer: weapon, nothammer: weapon, massstab: weapon, weihrauchfass: weapon, megafon: weapon },
  rauch: { dauer: [0, 30], tempo: [0.05, 1] },
  schallstoss: { stossweite: [0, 12], laerm: [0, 120] },
  stromschlag: {
    laehmung: [0, 20],
    laehmungAnfuehrer: [0, 20],
    sprungweite: [0, 20],
    sprungziele: [0, 20, true],
    laehmungSprung: [0, 20],
    ladezeit: [0, 120],
  },
  leben: { infizierte: [0.5, 200], sg02: [0.5, 200], lehrer: [0.5, 200], toter: [0.5, 200], capo: [0.5, 200] },
}
export function problems(data, rule = limits, path = '') {
  const at = (key) => (path ? path + ' → ' : '') + key
  if (Array.isArray(rule)) {
    const [low, high, whole] = rule
    if (typeof data !== 'number' || !Number.isFinite(data)) return [`${path}: ${JSON.stringify(data)} ist keine Zahl.`]
    if (data < low || data > high) return [`${path}: ${data} liegt nicht zwischen ${low} und ${high}.`]
    return whole && !Number.isInteger(data) ? [`${path}: ${data} muss eine ganze Zahl sein.`] : []
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [`${path || 'waffen.json'}: Der Abschnitt fehlt.`]
  const unknown = Object.keys(data).filter((key) => !(key in rule) && (path || key !== 'hinweis'))
  return [
    ...unknown.map((key) => `${at(key)}: Diesen Namen kennt das Spiel nicht.`),
    ...Object.keys(rule).flatMap((key) => (key in data ? problems(data[key], rule[key], at(key)) : [`${at(key)}: Der Wert fehlt.`])),
  ]
}
export function parse(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch (error) {
    throw new Error('waffen.json ist nicht lesbar. Meist fehlt ein Komma oder ein Anführungszeichen, oder es steht ein Komma vor einer Klammer.\n' + error.message)
  }
  const list = problems(data)
  if (list.length) throw new Error('waffen.json enthält ungültige Werte:\n- ' + list.join('\n- '))
  return data
}
