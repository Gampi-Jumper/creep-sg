import { remarks } from './mesmer.js'

// Each question uses the exact subtitle of its recording. For a pair, the
// first two entries are right before shuffling. The last one is the decoy.
export const sermons = [
  {
    clip: 'mustard',
    topic: 'SG',
    kind: 'pick',
    solution: ['Senf zur OLMA-Bratwurst', 'Applaus in der Kirche', 'Spicken in der GBS'],
  },
  { clip: 'bus', topic: 'GBS', kind: 'pick', solution: ['Riethüsli', 'Marktplatz', 'Olma Messen'] },
  { clip: 'money', topic: 'CH', kind: 'pick', solution: ['Franken', 'Schilling', 'Ablasspunkten'] },
  { clip: 'campus', topic: 'GBS', kind: 'pick', solution: ['Demutstrasse', 'Gnadenweg', 'Bahnhofstrasse'] },
  { clip: 'fcsg', topic: 'SG', kind: 'pick', solution: ['Grün', 'Rot', 'Grabstein-Grau'] },
  { clip: 'flag', topic: 'CH', kind: 'pick', solution: ['Quadrat', 'Dreieck', 'Käseecke'] },
  { clip: 'towers', topic: 'SG', kind: 'truth', solution: false, fact: 'Sie hat zwei Türme.' },
  { clip: 'address', topic: 'GBS', kind: 'truth', solution: true, fact: 'Demutstrasse 115.' },
  { clip: 'capital', topic: 'CH', kind: 'truth', solution: false, fact: 'Die Bundesstadt ist Bern.' },
  { clip: 'vote', topic: 'CH', kind: 'truth', solution: true, fact: 'Am 1. August.' },
  { clip: 'stop', topic: 'GBS', kind: 'truth', solution: true, fact: 'Linie 5 hält beim Riethüsli.' },
  { clip: 'library', topic: 'SG', kind: 'truth', solution: false, fact: 'Sie steht im Stiftsbezirk.' },
  { clip: 'pond', topic: 'SG', kind: 'number', solution: 6 },
  { clip: 'exam', topic: 'GBS', kind: 'number', solution: 6 },
  { clip: 'change', topic: 'SG', kind: 'number', solution: 3 },
  { clip: 'cross', topic: 'CH', kind: 'number', solution: 4 },
  { clip: 'bench', topic: 'GBS', kind: 'number', solution: 5 },
  { clip: 'languages', topic: 'CH', kind: 'number', solution: 4 },
  { clip: 'bell', topic: 'SG', kind: 'echo', solution: '213' },
  { clip: 'locker', topic: 'GBS', kind: 'echo', solution: '131' },
  { clip: 'slide', topic: 'GBS', kind: 'echo', solution: '321' },
  { clip: 'ticket', topic: 'SG', kind: 'echo', solution: '232' },
  { clip: 'vault', topic: 'CH', kind: 'echo', solution: '312' },
  { clip: 'kiosk', topic: 'SG', kind: 'echo', solution: '122' },
  { clip: 'colors', topic: 'CH', kind: 'pair', solution: ['Rot', 'Weiss', 'Blau'] },
  { clip: 'cities', topic: 'CH', kind: 'pair', solution: ['Bern', 'Luzern', 'Bregenz'] },
  { clip: 'timetable', topic: 'GBS', kind: 'pair', solution: ['Demutstrasse 115', 'Davidstrasse 25', 'Kanzel 666'] },
  { clip: 'travel', topic: 'SG', kind: 'pair', solution: ['Drei Weieren', 'Stiftsbibliothek', 'Matterhorn'] },
  { clip: 'swiss', topic: 'CH', kind: 'pair', solution: ['Italienisch', 'Rätoromanisch', 'Latein'] },
  { clip: 'school', topic: 'GBS', kind: 'pair', solution: ['4', '5', '2'] },
]

export const instructions = {
  pick: ['Eine Antwort', 'Wähle 1, 2 oder 3'],
  truth: ['Wahr oder falsch', 'Pfeil links oder rechts'],
  pair: ['Zwei Antworten', 'Zwei Ziffern drücken · Reihenfolge egal'],
  number: ['Kopfsache', 'Tippe eine Ziffer von 0 bis 9'],
  echo: ['Gedächtnisprobe', 'Tippe die drei Ziffern nach'],
}

export function shuffled(items, random) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

// Vary both the interaction and the subject. Keep unused prompts across retries.
export function pulpitDeck(random) {
  const kinds = Object.keys(instructions)
  let remaining = [],
    subjects = [],
    pool = shuffled(sermons, random)
  return function draw(reset) {
    if (reset || !remaining.length) {
      remaining = shuffled(kinds, random)
      subjects = shuffled(['SG', 'GBS', 'CH'], random)
    }
    const kind = remaining.pop()
    const subject = subjects.pop()
    const same = (s) => s.kind === kind
    if (!pool.some(same)) pool.push(...shuffled(sermons.filter(same), random))
    let index = pool.findIndex((s) => same(s) && s.topic === subject)
    if (index < 0) index = pool.findIndex(same)
    const [{ clip, solution, fact }] = pool.splice(index, 1)
    const answers = kind === 'truth' ? ['Wahr', 'Falsch'] : Array.isArray(solution) ? shuffled(solution, random) : []
    let code = String(solution)
    if (kind === 'truth') code = solution ? '1' : '2'
    else if (answers.length) {
      const right = solution.slice(0, kind === 'pair' ? 2 : 1)
      code = right.map((s) => answers.indexOf(s) + 1).join('')
    }
    return { clip, kind, prompt: remarks[clip].text, answers, code, fact, input: '', timeout: false }
  }
}

export function enterAnswer(q, k) {
  if (k === 'Backspace') {
    q.input = q.input.slice(0, -1)
    return false
  }
  let digit = /^(Digit|Numpad)[0-9]$/.test(k) ? k.at(-1) : ''
  if (q.kind === 'truth') {
    if (k === 'ArrowLeft') digit = '1'
    if (k === 'ArrowRight') digit = '2'
  }
  if (!digit || (q.answers.length && (+digit < 1 || +digit > q.answers.length))) return false
  if (q.kind === 'pair' && q.input === digit) return false
  q.input += digit
  return q.input.length === q.code.length
}
