// Rules of „Wer ist im Sarg?“ without graphics and input. A closed coffin stands in
// the rotunda, and somebody inside knocks. Six nails shut the lid before the organ
// stops. The one inside pushes, the mourners pull, and the church plays tricks.
export const nails = 6
// Seconds of the dirge. Enough for one who watches his back, not for one who only hammers.
export const dirge = 170
// Seconds of hammering per nail and the blows in between.
export const hammer = { time: 2.3, blows: 5 }
// The lid: warning, push, and the time between two pushes. From the first nail on.
export const lid = { warn: 1.6, push: 2.2, every: [8, 13], from: 1 }
// Seconds the lights stay out.
export const dark = 6
// Three omens on the way, in a new order every time. The fifth nail wakes everybody.
export const omens = ['mirror', 'blackout', 'wedding']
export const omenAt = [2, 3, 4]
export const rise = 5
// What the one inside says, a line at a time. It sounds like your own voice.
export const whispers = [
  '«Nicht zu. Bitte nicht zu.»',
  '«Ich bin noch wach.»',
  '«Du hast mich hier hineingelegt.»',
  '«Wir haben dieselben Handschuhe.»',
  '«Mach auf. Dann tauschen wir.»',
  '«Draussen ist es auch nicht heller.»',
  '«Du warst schon einmal hier.»',
  '«Zähl die Leute in den Bänken.»',
]

export function coffinRules(random = Math.random) {
  let wait = 0, hold = 0, said = 0
  const order = [...omens].sort(() => random() - 0.5)
  const fired = new Set()
  const run = {
    kind: 'mass',
    phase: 'brief',
    // How deep each nail sits: 0 loose, 1 flush. Null when it lies on the floor.
    holes: Array(nails).fill(0),
    spare: 0,
    best: 0,
    popped: 0,
    pulled: 0,
    clock: dirge,
    // 'warn' while the lid creaks, then 'push'.
    lid: null,
    dark: 0,
    omens: order,
    reason: '',
    // The hole the lid emptied last.
    last: -1,
    get count() {
      return run.holes.filter((d) => d >= 1).length
    },
    get over() {
      return run.phase === 'won' || run.phase === 'lost'
    },
    get wear() {
      return run.phase === 'mass' ? Math.max(0, 1 - run.clock / 25) : 0
    },
    whisper() {
      return whispers[said++ % whispers.length]
    },
    start() {
      run.phase = 'mass'
      wait = 6
      return run
    },
    // Hammering hole i for dt seconds. Returns blows, 'driven' and what the new best brings.
    strike(i, dt) {
      if (run.phase !== 'mass') return []
      const events = []
      if (run.holes[i] == null) {
        if (!run.spare) return ['empty']
        run.spare--
        run.holes[i] = 0
        events.push('set')
      }
      const was = run.holes[i]
      if (was >= 1) return events
      const now = Math.min(1, was + dt / hammer.time)
      run.holes[i] = now
      if (Math.floor(now * hammer.blows) > Math.floor(was * hammer.blows)) events.push('blow')
      if (now < 1) return events
      events.push('driven')
      const n = run.count
      if (n > run.best) {
        run.best = n
        if (n === 1) events.push('mourners')
        const k = omenAt.indexOf(n)
        if (k >= 0 && !fired.has(order[k])) {
          fired.add(order[k])
          events.push(order[k])
        }
        if (n === rise) events.push('rise')
        if (n === nails) {
          run.phase = 'still'
          run.lid = null
          events.push('complete')
        }
      }
      return events
    },
    // Takes a nail out of hole i, by a mourner or by the lid.
    pull(i, why = 'pulled') {
      if (run.holes[i] == null || run.phase !== 'mass') return false
      run.holes[i] = null
      run[why]++
      return true
    },
    pick() {
      run.spare++
    },
    // The lid pops one nail: a loose one first, else any.
    pop() {
      const present = run.holes.map((d, i) => [d, i]).filter(([d]) => d != null)
      if (!present.length) return -1
      const loose = present.filter(([d]) => d < 1)
      const pool = loose.length ? loose : present
      const [, i] = pool[Math.floor(random() * pool.length)]
      run.pull(i, 'popped')
      run.last = i
      return i
    },
    blackout() {
      run.dark = dark
    },
    // held: pressing the lid down right now.
    tick(dt, { held = false } = {}) {
      const events = []
      if (run.phase !== 'mass') return events
      run.clock = Math.max(0, run.clock - dt)
      run.dark = Math.max(0, run.dark - dt)
      if (!run.clock) {
        run.fail('Die Orgel ist verstummt, und der Deckel ist offen')
        return events
      }
      if (run.best < lid.from) return events
      wait -= dt
      if (!run.lid && wait <= 0) {
        run.lid = 'warn'
        hold = lid.warn
        events.push('creak')
      } else if (run.lid) {
        hold -= dt
        if (run.lid === 'warn' && hold <= 0) {
          run.lid = 'push'
          hold = lid.push
          events.push('push')
        } else if (run.lid === 'push') {
          if (held) {
            if (hold <= 0) events.push('held')
          } else {
            const i = run.pop()
            events.push(i >= 0 ? 'popped' : 'held')
            hold = 0
          }
          if (hold <= 0) {
            run.lid = null
            const [a, b] = lid.every
            wait = a + random() * (b - a) - 0.5 * run.count
          }
        }
      }
      return events
    },
    // After the last nail the mission takes over: plate, scare, and the dead himself.
    reveal() {
      run.phase = 'reveal'
    },
    fight() {
      run.phase = 'boss'
    },
    fail(reason) {
      if (run.over) return
      run.phase = 'lost'
      run.reason = reason
    },
    finish() {
      run.phase = 'won'
      run.reason = 'Der Sarg ist leer'
    },
    // Gold for time to spare and few lost nails.
    medal(hits = 0) {
      const lost = run.popped + run.pulled + hits
      return run.clock > 60 && lost <= 2 ? 3 : run.clock > 25 && lost <= 5 ? 2 : 1
    },
  }
  return run
}
