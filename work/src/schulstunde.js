// Rules of „Ruhe im Schulzimmer!“ without graphics and input. One sentence to
// remember: while he writes you may walk, when he turns round you stand still.
// One more entry in the register than this ends the mission.
export const allowed = 3
// Seconds until the break. Enough for a careful player, not for a timid one.
export const period = 140
// write, warn and look are the seconds of each mood. feint: he only listens and goes
// on. again: hardly back at the board he turns round once more. calls: the telephone.
export const lessons = [
  { write: [2.8, 4.4], warn: 0.92, look: [1.5, 2.3], feint: 0, again: 0, calls: 0 },
  { write: [2, 3.7], warn: 0.72, look: [1.5, 2.8], feint: 0.28, again: 0.26, calls: 1 },
  { write: [1.6, 3.2], warn: 0.58, look: [1.4, 3.1], feint: 0.24, again: 0.36, calls: 1, flicker: true },
]
// Slower than this counts as standing. Nobody stops from one frame to the next.
export const still = 0.42
// Time to turn round. Only then he sees somebody.
const grace = 0.24
// He writes the punishment first, which leaves time for whoever gets up.
const punishment = 6.5
const ringing = 2.6, hurry = 0.3
export const lines = ['«Du da! Hinsetzen!»', '«Kaugummi raus!»', '«Habe ich Pause gesagt?»', '«Möchtest du es der ganzen Klasse erklären?»', '«Schon wieder du!»', '«Ich habe hinten auch Augen!»']
export const callers = ['Mama (23 Anrufe in Abwesenheit)', 'Selectod Kundendienst', 'Zahnarztpraxis, Termin vom 13.11.']
// Every entry makes the sentence on the board longer.
const clauses = ['Ich komme nicht zu spät', ', ich schleiche nicht herum', ', ich beisse niemanden ins Ohr', ' und ich atme leiser']
export const sentence = (errors) => clauses.slice(0, 1 + Math.min(errors, 3)).join('') + '.'

// Whoever falls in the fight at the end finds two foils still lying on the projector.
export function lesson(random = Math.random, kept = null) {
  const between = ([lo, hi]) => lo + (hi - lo) * random()
  let left = 0, since = 0, ran = 0, feint = false, twice = false, spoken = Math.floor(random() * lines.length), due = Infinity, calm = false
  const run = {
    kind: 'school',
    resumed: !!kept,
    phase: 'brief',
    mood: 'write',
    part: kept ? 2 : 0,
    carrying: false,
    errors: Math.min(kept?.errors || 0, allowed - 1),
    clock: kept ? 60 : period,
    // Seconds left to silence the telephone, and who is calling.
    ring: 0,
    caller: '',
    reason: '',
    get plan() {
      return lessons[Math.min(run.part, 2)]
    },
    get watching() {
      return run.phase === 'lesson' && run.mood === 'look'
    },
    get over() {
      return run.phase === 'won' || run.phase === 'lost'
    },
    start() {
      if (run.phase !== 'brief') return
      run.phase = 'lesson'
      write(3.4)
    },
    take() {
      if (run.phase !== 'lesson' || run.carrying) return false
      return (run.carrying = true)
    },
    // Returns 'laid', or 'complete' for the last one.
    lay() {
      if (run.phase !== 'lesson' || !run.carrying) return null
      run.carrying = false
      run.part++
      if (run.part < 3) {
        due = run.plan.calls ? 5 + 9 * random() : Infinity
        return 'laid'
      }
      run.phase = 'boss'
      run.mood = 'look'
      run.ring = 0
      return 'complete'
    },
    mute() {
      if (!run.ring) return false
      run.ring = 0
      return true
    },
    // pace in metres per second, as far as the player walks on his own feet.
    tick(dt, { pace = 0, running = false } = {}) {
      const events = []
      if (run.phase !== 'lesson') return events
      run.clock = Math.max(0, run.clock - dt)
      if (!run.clock) {
        run.fail('Die Stunde ist vorbei, und der Plan ist nicht fertig')
        return events
      }
      since += dt
      left -= dt
      due -= dt
      if (run.ring) {
        run.ring = Math.max(0, run.ring - dt)
        if (!run.ring) {
          caught(events, '«Handy weg!»', 'phone')
          return events
        }
      }
      const writing = run.mood === 'write' || run.mood === 'punish'
      ran = writing && running ? ran + dt : 0
      // Running is loud. He does not even finish the letter.
      if (ran > hurry && run.mood === 'write' && left > 0) {
        ran = left = 0
        feint = false
        events.push(['heard'])
      }
      if (run.mood === 'look') {
        if (since > grace && pace > still) caught(events, lines[spoken++ % lines.length], 'moved')
        else if (left <= 0) {
          events.push(['write'])
          write(twice ? 0.75 : undefined)
          twice = false
        }
      } else if (left <= 0) {
        if (writing) warn(events)
        else if (feint) {
          events.push(['write'])
          write(1.1 + random())
          // Nobody is fooled twice in a row.
          feint = false
          calm = true
        } else {
          run.mood = 'look'
          since = 0
          left = between(run.plan.look)
          twice = random() < run.plan.again
          calm = false
          events.push(['look'])
        }
      }
      // Never while he looks, as answering must stay possible.
      if (due <= 0 && !run.ring && run.mood === 'write' && left > 1) {
        due = Infinity
        run.ring = ringing
        run.caller = run.part === 2 ? 'SG/03' : callers[Math.floor(random() * callers.length)]
        left = Math.max(left, ringing + 0.4)
        events.push(['ring'])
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
    // hits are blows taken, entries weigh more.
    medal: (hits) => (run.errors === 0 && hits <= 1 && !kept ? 3 : run.errors + hits <= 3 ? 2 : 1),
  }
  function write(time = between(run.plan.write)) {
    run.mood = 'write'
    since = 0
    left = time
  }
  function warn(events) {
    run.mood = 'warn'
    since = 0
    left = run.plan.warn
    feint = !calm && random() < run.plan.feint
    events.push(['warn'])
  }
  function caught(events, words, why) {
    run.errors++
    run.ring = 0
    twice = false
    if (run.errors > allowed) {
      run.fail('Vierter Eintrag, du fliegst aus dem Kurs')
      return
    }
    run.mood = 'punish'
    since = 0
    left = punishment
    events.push(['caught', words, why])
  }
  return run
}
