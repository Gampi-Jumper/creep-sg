// Rules of „Letzte Messe“ without graphics and input. The organ plays until the
// end of the mass. Seven candles have to burn at the same time, and the sexton
// puts out every one he reaches. Real fire keeps the congregation away.
export const total = 7
// Seconds of organ music. Enough for one who plans the way, not for one who wanders.
export const mass = 285
// Seconds of running until the flame dies, and the first flicker as a warning.
export const breath = { flicker: 0.12, out: 0.42 }
// Draughts through the nave: the warning, how long they blow, the time in between.
export const draught = { warn: 1.9, blow: 1.4, every: [15, 23], bare: 0.28 }
// What happens once the most candles so far burn: the sexton, draughts, everybody up.
export const stages = { sexton: 1, draughts: 3, rise: 5 }
export const sayings = [
  '«Licht aus! Der Strom ist schon teuer genug.»',
  '«Opferkerzen kosten zwei Franken!»',
  '«Um zehn ist Nachtruhe.»',
  '«Wer hat das angezündet? Das war für Ostern!»',
  '«In meiner Kirche wird nicht gezündelt.»',
  '«Die Kerzen zählt der Pfarrer jeden Morgen.»',
]

export function messe(random = Math.random) {
  let running = 0, gust = 0, wait = 0, bare = 0
  const run = {
    kind: 'mass',
    phase: 'brief',
    lit: Array(total).fill(false),
    // The most candles that burnt at once, and how many the sexton has put out.
    best: 0,
    snuffed: 0,
    flame: false,
    clock: mass,
    // 'warn' while the organ swells, then 'blow'.
    draught: null,
    reason: '',
    get count() {
      return run.lit.filter(Boolean).length
    },
    get over() {
      return run.phase === 'won' || run.phase === 'lost'
    },
    // The flame flickers because the player hurries.
    get unsteady() {
      return running >= breath.flicker * 0.5
    },
    // How out of tune the organ sounds, from 0 to 1.
    get wear() {
      return Math.max(0, 1 - run.clock / 70)
    },
    start() {
      if (run.phase !== 'brief') return false
      run.phase = 'mass'
      return true
    },
    // At the eternal light or at a burning candle.
    kindle() {
      if (run.phase !== 'mass' || run.flame) return false
      running = 0
      return (run.flame = true)
    },
    // Returns the events of a new candle: 'lit', a stage, and 'complete' for the last one.
    light(i) {
      if (run.phase !== 'mass' || !run.flame || run.lit[i]) return []
      run.lit[i] = true
      const events = ['lit']
      if (run.count > run.best) {
        run.best = run.count
        for (const [stage, n] of Object.entries(stages)) if (run.best === n) events.push(stage)
      }
      if (run.count === total) {
        run.phase = 'boss'
        run.draught = null
        events.push('complete')
      }
      return events
    },
    snuff(i) {
      if (run.phase !== 'mass' || !run.lit[i]) return false
      run.lit[i] = false
      run.snuffed++
      return true
    },
    // The own flame, by a blow, by the sexton or by a draught.
    douse() {
      if (!run.flame) return false
      run.flame = false
      return true
    },
    // shielded: the right hand covers the flame.
    tick(dt, { pace = 0, shielded = false } = {}) {
      const events = []
      if (run.phase !== 'mass') return events
      run.clock = Math.max(0, run.clock - dt)
      if (!run.clock) {
        run.fail('Die Orgel ist verstummt. Die Messe ist aus')
        return events
      }
      if (run.flame) {
        const before = running
        running = pace > 2.4 ? running + dt : Math.max(0, running - dt * 2)
        if (before < breath.flicker && running >= breath.flicker) events.push('flicker')
        if (running >= breath.out) {
          running = 0
          run.flame = false
          events.push('ran')
        }
      } else running = 0
      if (run.best < stages.draughts) return events
      if (!run.draught) {
        wait -= dt
        if (wait <= 0) {
          run.draught = 'warn'
          gust = draught.warn
          bare = 0
          events.push('draught')
        }
        return events
      }
      gust -= dt
      if (run.draught === 'blow' && run.flame && !shielded && (bare += dt) > draught.bare) {
        run.flame = false
        events.push('blown')
      }
      if (gust > 0) return events
      if (run.draught === 'warn') {
        run.draught = 'blow'
        gust = draught.blow
        events.push('gust')
      } else {
        run.draught = null
        wait = between(draught.every)
        events.push('calm')
      }
      return events
    },
    fail(reason) {
      if (run.over) return
      run.phase = 'lost'
      run.reason = reason
    },
    finish() {
      if (run.phase !== 'boss') return false
      run.phase = 'won'
      return true
    },
    // hits are blows taken. Every second candle put out weighs as much as one of them.
    medal: (hits) => (hits === 0 && run.snuffed <= 1 ? 3 : hits + Math.floor(run.snuffed / 2) <= 3 ? 2 : 1),
  }
  const between = ([lo, hi]) => lo + (hi - lo) * random()
  wait = between(draught.every) * 0.6
  return run
}
