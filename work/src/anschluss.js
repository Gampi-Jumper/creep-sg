// Rules of „Anschluss verpasst“ without graphics and input: eight suitcases, one
// train that does not wait, and a railway that keeps changing its mind.
export const load = 8
// One more lost suitcase than this ends the mission.
export const allowed = 4
export const limit = 180
// What is left at most once the trolley stands on the platform. The train is early.
export const rush = 45
export const tuning = {
  quiet: { plaza: 11, hall: 10, changed: 8, platform: 8 },
  crowd: { plaza: 1, hall: 2, changed: 2, platform: 2 },
  // Share of those who fall after one blow, and of those who are after the luggage.
  weak: 0.6,
  greedy: 0.75,
}
const { quiet, crowd } = tuning

export function connection(random = Math.random) {
  const run = {
    kind: 'train',
    // brief → plaza → hall → changed → platform → won or lost
    phase: 'brief',
    clock: limit,
    cases: load,
    track: 4,
    sector: 'A',
    early: false,
    reason: '',
    get lost() {
      return load - run.cases
    },
    get over() {
      return run.phase === 'won' || run.phase === 'lost'
    },
    get moving() {
      return !run.over && run.phase !== 'brief'
    },
    start, enter, change, arrive, drop, fail, finish, tick, medal,
  }
  let next = quiet.plaza
  function start() {
    if (run.phase === 'brief') run.phase = 'plaza'
  }
  function enter() {
    if (run.phase === 'plaza') run.phase = 'hall'
  }
  function change() {
    if (run.phase !== 'hall') return false
    run.phase = 'changed'
    run.track = [1, 3, 7][Math.floor(random() * 3)]
    next = 1.5
    return true
  }
  // The second surprise waits at the top of the stairs.
  function arrive() {
    if (run.phase !== 'changed') return false
    run.phase = 'platform'
    run.sector = 'D'
    run.early = run.clock > rush
    run.clock = Math.min(run.clock, rush)
    next = 2
    return true
  }
  function drop(reason = 'Zu viele Koffer verloren') {
    if (!run.moving) return
    run.cases--
    if (run.lost > allowed) fail(reason)
  }
  function fail(reason) {
    if (run.over) return
    run.phase = 'lost'
    run.reason = reason
  }
  function finish() {
    if (run.phase !== 'platform') return false
    run.phase = 'won'
    return true
  }
  // Returns what happened. Noise from 0 to 1 brings the next one sooner.
  function tick(dt, living, noise = 0) {
    const events = []
    if (!run.moving) return events
    const before = run.clock
    run.clock = Math.max(0, run.clock - dt)
    for (const s of [60, 30, 10]) if (before > s && run.clock <= s) events.push('left' + s)
    if (!run.clock) {
      fail('Der Zug ist abgefahren')
      events.push('gone')
      return events
    }
    next -= dt * (1 + 1.1 * noise)
    if (next <= 0 && living < crowd[run.phase]) {
      next = quiet[run.phase] * (0.8 + 0.4 * random())
      events.push('foe')
    }
    return events
  }
  function medal(hits) {
    return !run.lost && hits <= 2 ? 3 : run.lost <= 2 ? 2 : 1
  }
  return run
}
