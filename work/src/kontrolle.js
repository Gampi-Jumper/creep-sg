// Rules of „Billettkontrolle“ without graphics and input. The infected commuters
// are creatures of habit: whoever has a valid ticket stays seated, the others bite.
export const today = '13.11.', zone = '210'
// One more mistake than this ends the mission.
export const allowed = 2
// now is the time on the board, first and every the seconds until an unchecked one bites.
export const sections = [
  { key: 'rear', name: 'Hinterer Wagen', now: '03:14', count: 6, bad: 3, first: 32, every: 20, sure: [] },
  { key: 'front', name: 'Vorderer Wagen', now: '03:21', count: 7, bad: 3, first: 32, every: 21, sure: ['night'], night: true },
]
// Seconds of twitching before somebody wakes up.
export const warning = 10
const flaws = ['zone', 'date', 'time', 'stamp', 'kind']
const proper = ['Einzelbillett', 'Tageskarte', 'Sparbillett', 'Mehrfahrtenkarte']
export const absurdities = ['Hundebillett', 'Billett für 1 Velo', 'Skiliftkarte', 'Parkbusse', 'Badi-Eintritt Drei Weieren', 'Bibliotheksausweis', 'Lottoschein']
const people = ['H. Gschwend', 'R. Inauen', 'V. Rechsteiner', 'M. Dörig', 'B. Fässler', 'U. Hautle', 'T. Neff', 'S. Ebneter', 'K. Manser', 'L. Bischofberger', 'F. Zwicky', 'A. Sutter', 'W. Rüdisühli', 'E. Koller', 'P. Frehner']
const words = [
  '«Grrrüezi.»', '«Ich steige gleich aus. Seit drei Wochen.»', '«Ist hier noch frei?»', '«Mhhh … Fensterplatz.»',
  '«Das Tram hat Verspätung.»', '«Ich bin nur kurz eingenickt.»', '«Riecht es hier nach Bratwurst?»', '«Schon wieder Kontrolle?»',
  '«Ich habe ein Halbtax. Irgendwo.»', '«Pssst. Ruhewagen.»', '«Nächster Halt … Hirn.»', '«Ich muss ins Büro.»', '«Gopf.»',
]
const minutes = (text) => +text.slice(0, 2) * 60 + +text.slice(3)
const clock = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')

// The first thing that is wrong with a ticket, or null.
export function flawOf(ticket, section) {
  if (!proper.includes(ticket.kind)) return 'kind'
  if (ticket.zone !== zone) return 'zone'
  if (ticket.date !== today) return 'date'
  if (minutes(ticket.until) < minutes(section.now)) return 'time'
  if (!ticket.stamp) return 'stamp'
  if (section.night && !ticket.night) return 'night'
  return null
}
export function reason(ticket, section) {
  return {
    kind: ticket.kind + ' gilt nicht für Personen',
    zone: `Zone ${ticket.zone} statt ${zone}`,
    date: `${ticket.date} statt ${today}`,
    time: `Um ${ticket.until} abgelaufen`,
    stamp: 'Nicht gestempelt',
    night: 'Ohne Nachtzuschlag',
  }[flawOf(ticket, section)]
}
function shuffle(list, random) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
function ticket(section, flaw, random) {
  const pick = (list) => list[Math.floor(random() * list.length)]
  const now = minutes(section.now)
  return {
    kind: pick(flaw === 'kind' ? absurdities : proper),
    zone: flaw === 'zone' ? pick(['201', '120', '012', '220', '211']) : zone,
    date: flaw === 'date' ? pick(['12.11.', '13.10.', '31.11.', '13.12.', '11.13.']) : today,
    until: clock(flaw === 'time' ? now - 2 - Math.floor(random() * 55) : now + 3 + Math.floor(random() * 150)),
    stamp: flaw !== 'stamp',
    night: !!section.night && flaw !== 'night',
  }
}

export function control(random = Math.random) {
  const names = shuffle(people, random), talk = shuffle(words, random)
  const passengers = sections.flatMap((section, k) => {
    const errors = [...section.sure, ...shuffle(flaws, random)].slice(0, section.bad)
    // The order of waking has nothing to do with the order of the seats.
    const order = shuffle(errors, random)
    const list = [...errors, ...new Array(section.count - section.bad).fill(null)]
    return shuffle(list, random).map((flaw) => ({
      section: k,
      flaw,
      ticket: ticket(section, flaw, random),
      // seated → fine or awake
      state: 'seated',
      restless: false,
      fuse: flaw ? section.first + order.indexOf(flaw) * section.every : Infinity,
      // A passed fare dodger grins for a moment before he gets up.
      grin: 0,
    }))
  })
  passengers.forEach((p, i) => Object.assign(p, { name: names[i], words: talk[i] }))
  const run = {
    kind: 'tram',
    // brief → rear → front → boss → won or lost
    phase: 'brief',
    passengers,
    errors: 0,
    reason: '',
    get section() {
      return run.phase === 'front' || run.phase === 'boss' ? 1 : 0
    },
    get plan() {
      return sections[run.section]
    },
    get checking() {
      return run.phase === 'rear' || run.phase === 'front'
    },
    get over() {
      return run.phase === 'won' || run.phase === 'lost'
    },
    get open() {
      return passengers.filter((p) => p.section === run.section && p.state === 'seated').length
    },
    start, approve, accuse, arrive, tick, fail, finish,
    medal: (hits) => (!run.errors && hits <= 2 ? 3 : run.errors <= 1 ? 2 : 1),
  }
  const events = []
  function start() {
    if (run.phase === 'brief') run.phase = 'rear'
  }
  function mistake() {
    run.errors++
    if (run.errors > allowed) fail('Zu viele Fehler, die Zentrale entzieht dir die Zange')
  }
  function wake(p, why) {
    p.state = 'awake'
    p.restless = false
    events.push([why, p])
  }
  const ready = (p) => run.checking && p.section === run.section && p.state === 'seated'
  // Both verdicts return whether they were right, or null if there is nothing to decide.
  function approve(p) {
    if (!ready(p)) return null
    p.state = 'fine'
    p.restless = false
    if (!p.flaw) return true
    p.grin = 1.5
    mistake()
    return false
  }
  function accuse(p) {
    if (!ready(p)) return null
    wake(p, p.flaw ? 'caught' : 'wronged')
    if (p.flaw) return true
    mistake()
    return false
  }
  function next() {
    run.phase = run.phase === 'rear' ? 'front' : 'boss'
    events.push([run.phase])
  }
  // The stop at the end of a section: whoever was not checked gets up.
  function arrive() {
    if (!run.checking) return
    for (const p of passengers) {
      if (!ready(p)) continue
      if (!p.flaw) p.state = 'fine'
      else {
        wake(p, 'missed')
        mistake()
      }
      if (run.over) return
    }
    next()
  }
  function fail(text) {
    if (run.over) return
    run.phase = 'lost'
    run.reason = text
  }
  function finish() {
    if (run.phase !== 'boss') return false
    run.phase = 'won'
    return true
  }
  // Returns [what, who] for everything that happened since the last call.
  function tick(dt) {
    for (const p of passengers) {
      if (p.grin > 0 && (p.grin -= dt) <= 0) wake(p, 'slipped')
      if (run.over || !ready(p)) continue
      p.fuse -= dt
      if (p.fuse <= 0) {
        wake(p, 'missed')
        mistake()
      } else if (!p.restless && p.fuse < warning) {
        p.restless = true
        events.push(['restless', p])
      }
    }
    if (run.checking && !run.open) next()
    return events.splice(0)
  }
  return run
}
