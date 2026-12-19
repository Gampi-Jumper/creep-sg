// Rules of the first mission, free of graphics and input. Every sausage needs
// two golden sides. Times in seconds, measured per side.
export const waves = [
  { sausages: 3, stagger: 5, golden: 12.5, burnt: 18, foes: 2, hungry: 1, alive: 1, every: 4.5 },
  { sausages: 4, stagger: 4, golden: 10.5, burnt: 15, foes: 4, hungry: 2, alive: 2, every: 3.8 },
  { sausages: 5, stagger: 3.2, golden: 9, burnt: 12.8, foes: 6, hungry: 3, alive: 2, every: 3 },
]
export const allowed = 4
// A well-grilled sausage and a short rest give some strength back.
export const relief = { serve: 10, cleared: 25 }
export const total = waves.reduce((s, w) => s + w.sausages, 0)
const briefing = 6, breather = 5

export function bratwurst() {
  const run = {
    phase: 'brief',
    clock: briefing,
    wave: 0,
    sausages: [],
    served: 0,
    lost: 0,
    sent: 0,
    reason: '',
    get plan() {
      return waves[run.wave]
    },
    get over() {
      return run.phase === 'won' || run.phase === 'lost'
    },
    // The one closest to burning is always next.
    get next() {
      let best = null
      for (const s of run.sausages) if (s.state === 'cooking' && (!best || s.heat > best.heat)) best = s
      return best
    },
    use,
    steal,
    fail,
    tick,
    medal: (hits) => (run.lost === 0 && hits <= 4 ? 3 : run.lost <= 2 ? 2 : 1),
  }
  let busy = 0, gapTime = 0
  function light() {
    run.phase = 'wave'
    run.sent = 0
    gapTime = 1
    run.sausages = Array.from({ length: run.plan.sausages }, (_, i) => ({
      state: 'raw', delay: i * run.plan.stagger, heat: 0, side: 0,
    }))
  }
  function fail(reason) {
    if (run.over) return
    run.phase = 'lost'
    run.reason = reason
  }
  function lose(s, state) {
    s.state = state
    if (++run.lost > allowed) fail('Zu viele Würste verloren')
  }
  function use() {
    const s = run.next
    if (run.phase !== 'wave' || busy > 0 || !s) return null
    busy = 0.35
    if (s.heat < run.plan.golden) {
      // Poking about too early tears the skin and lets the heat out.
      s.heat *= 0.4
      busy = 1.1
      return 'early'
    }
    if (!s.side) {
      s.side = 1
      s.heat = 0
      return 'turn'
    }
    s.state = 'served'
    run.served++
    return 'serve'
  }
  function steal() {
    const s = run.next
    if (run.phase !== 'wave' || !s) return false
    lose(s, 'stolen')
    return true
  }
  // Returns what happened. The caller brings in the infected and counts them.
  function tick(dt, living) {
    const events = []
    busy -= dt
    if (run.phase === 'brief' || run.phase === 'pause') {
      run.clock -= dt
      if (run.clock <= 0) {
        if (run.phase === 'pause') run.wave++
        light()
        events.push('wave')
      }
      return events
    }
    if (run.phase !== 'wave') return events
    for (const s of run.sausages) {
      if (s.state === 'raw') {
        s.delay -= dt
        if (s.delay <= 0) {
          s.state = 'cooking'
          events.push('sizzle')
        }
      } else if (s.state === 'cooking') {
        const before = s.heat
        s.heat += dt
        if (before < run.plan.golden && s.heat >= run.plan.golden) events.push('golden')
        if (s.heat >= run.plan.burnt) {
          lose(s, 'burnt')
          events.push('burnt')
          if (run.over) return events
        }
      }
    }
    gapTime -= dt
    if (run.sent < run.plan.foes && living < run.plan.alive && gapTime <= 0) {
      gapTime = run.plan.every
      // The hungry ones are spread over the wave.
      const share = run.plan.hungry / run.plan.foes
      events.push(Math.floor((run.sent + 1) * share + 0.001) > Math.floor(run.sent * share + 0.001) ? 'hungry' : 'foe')
      run.sent++
    } else if (run.sent === run.plan.foes && !living && run.sausages.every((s) => s.state !== 'raw' && s.state !== 'cooking')) {
      if (run.wave === waves.length - 1) run.phase = 'won'
      else {
        run.phase = 'pause'
        run.clock = breather
        events.push('cleared')
      }
    }
    return events
  }
  return run
}
