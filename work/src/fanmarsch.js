// „Fanmarsch“: the rules, without places or pictures. The mission in fanQuest.js says
// who stands where, this file decides what comes of it.
export const crowd = 30
// Sektor D opens for this many. The rest of them only counts for the medal.
export const need = 20
export const kickoff = 210
// The guests have been leading for a long time. A draw is not enough.
export const stoppage = 120
export const deficit = 1
export const horn = {
  // In the hall: how much a call stirs them up, seconds between two calls, metres it carries.
  stir: 0.17, pause: 1.05, reach: 13, back: 9,
  // Everybody closer than this is pushed back. The battery is weaker in the stadium.
  shove: 4.4, reload: 1.9, match: 4.5,
}
export const spirit = { start: 0.5, fade: 0.031, low: 0.3, high: 0.75, calm: 0.6 }
const singing = { warn: 2.4, time: 8.6, lift: 0.056 }
export const troubles = { song: singing.time, lure: 10, gate: 9.5 }
// The leader of the choir: a breath is the warning, its last moment the chance to answer.
export const breath = { time: 1.3, window: 0.46, reach: 11, arc: 0.5, harm: 20, stun: 3.3 }
export const drumming = { time: 1.9, awake: 4 }
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

export function fanmarsch(random, { stage = 0, fans = 0 } = {}) {
  const run = {
    kind: 'fans', phase: 'brief', reason: '', over: false, age: 0,
    // 0 starts in the hall, 1 on the pitch, 2 with the leader of the choir.
    stage, resumed: stage > 0, fans,
    clock: kickoff, mood: spirit.start, ready: 0, trouble: null,
    goals: 0, away: deficit, capo: null, gate: 0.82,
    start, call, tick, enter, score, concede, answer, pull, fail, go,
    get stadium() {
      return ['match', 'cheer', 'dark', 'film', 'capo', 'hush', 'flight', 'shut'].includes(run.phase)
    },
    medal(hits) {
      if (!run.resumed && run.fans >= 27 && hits <= 3) return 3
      return run.fans >= 23 && hits <= 7 ? 2 : 1
    },
  }
  let bored = 0, heat = 0, wait = 15, plan = []
  function go(phase) {
    run.phase = phase
    run.age = 0
  }
  function fail(reason) {
    if (run.over) return
    run.reason = reason
    run.over = true
    go('lost')
  }
  function start() {
    if (run.phase !== 'brief') return false
    go(['hall', 'match', 'capo'][run.stage])
    run.clock = run.stage ? stoppage : kickoff
    if (run.stage === 2) {
      run.goals = deficit + 1
      challenge()
    }
    return true
  }
  // All three disturbances come once before any of them comes again, never twice in a row.
  function next(gate) {
    if (!plan.length) {
      const last = run.last
      do plan = ['song', 'lure', 'gate'].map((kind) => [random(), kind]).sort((a, b) => a[0] - b[0]).map(([, kind]) => kind)
      while (plan[0] === last)
    }
    // Without a gate on the way ahead something else takes its turn.
    const i = plan.findIndex((kind) => kind !== 'gate' || gate)
    return (run.last = i < 0 ? 'lure' : plan.splice(i, 1)[0])
  }
  // The voice of the player. In the hall it stirs up everybody, later it only pushes.
  function call() {
    if (run.ready > 0) return false
    if (run.phase === 'hall') {
      run.ready = horn.pause
      // Whoever keeps shouting at a raging crowd only makes it worse, nobody steps back.
      const deaf = run.mood > spirit.high
      run.mood = Math.min(1, run.mood + horn.stir)
      return deaf ? 'deaf' : 'heard'
    }
    if (!['match', 'capo', 'flight'].includes(run.phase)) return false
    run.ready = run.phase === 'match' ? horn.match : horn.reload
    return 'heard'
  }
  function hall(dt, { led = 0, wild = 0, gate = false }) {
    const events = []
    run.clock -= dt
    if (run.clock <= 0) {
      run.clock = 0
      fail('Der Sektor ist zu, das Spiel hat ohne euch begonnen')
      return events
    }
    const { trouble } = run
    const sung = trouble?.kind === 'song' && trouble.age > singing.warn
    run.mood = clamp(run.mood + (sung ? singing.lift : -spirit.fade) * dt, led < 4 ? 0.4 : 0, 1)
    bored = run.mood < spirit.low && led ? bored + dt : 0
    if (bored > 1.4) {
      bored = 0.2
      events.push(['bored'])
    }
    heat = run.mood > spirit.high && led ? heat + dt : 0
    if (heat > 0.8 && wild < 4) {
      heat = -1.1
      events.push(['wild'])
    }
    if (wild && run.mood < spirit.calm) events.push(['calm'])
    if (!trouble) {
      if (led >= 5) wait -= dt
      if (wait <= 0) {
        const kind = next(gate)
        run.trouble = { kind, age: 0, time: troubles[kind] }
        events.push(['trouble', kind])
      }
    } else if ((trouble.age += dt) >= trouble.time) {
      run.trouble = null
      wait = 12 + 6 * random()
      events.push(['relief', trouble.kind])
    }
    return events
  }
  // Through the turnstiles with those who are still there.
  function enter(n) {
    if (run.phase !== 'hall' || n < need) return false
    run.fans = Math.min(crowd, n)
    run.stage = 1
    run.trouble = null
    run.clock = stoppage
    go('match')
    return true
  }
  function score() {
    if (run.phase !== 'match') return false
    run.goals++
    // A little more time for the next one, as the keeper has woken up.
    run.clock = Math.max(run.clock, 55)
    if (run.goals <= run.away) return false
    run.stage = 2
    go('cheer')
    return true
  }
  // False if there is still a chance.
  function concede() {
    if (run.phase !== 'match') return false
    run.away++
    if (run.away - run.goals < 3) return false
    fail('Die Gäste sind davongezogen')
    return true
  }
  function challenge() {
    run.capo = { state: 'enter', left: 3.4, last: '', rage: false, twice: false }
  }
  // Stalking is left to the ordinary pursuit. Breath and drum are announced and take time.
  function lead(dt, { health = 1, awake = 0, close = Infinity }) {
    const c = run.capo, events = []
    if (health <= 0) {
      c.state = 'down'
      go('hush')
      return [['fallen']]
    }
    if (!c.rage && health < 0.5) {
      c.rage = true
      events.push(['rage'])
    }
    c.left -= dt
    if (c.left > 0) return events
    const was = c.state
    if (was === 'breathe') {
      events.push(['shout'])
      // In a rage a second one follows, before the battery is quite ready again.
      if (c.rage && !c.twice) {
        c.twice = true
        c.state = 'breathe'
        c.left = breath.time + 0.85
        return events
      }
    }
    if (was === 'enter' || was === 'breathe' || was === 'drum' || was === 'stunned') {
      c.state = 'stalk'
      c.left = (c.rage ? 2.1 : 2.9) + 1.5 * random()
      if (was === 'enter') events.push(['ready'])
      return events
    }
    c.twice = false
    const drum = awake < drumming.awake - 1 && (c.last === 'breathe' ? random() < 0.75 : random() < 0.25)
    if (!drum && close > breath.reach + 1) {
      c.left = 0.4
      return events
    }
    c.state = c.last = drum ? 'drum' : 'breathe'
    c.left = drum ? drumming.time : breath.time
    events.push([c.state, drum ? (c.rage ? 2 : 1) : 0])
    return events
  }
  // Shouting back. Only the last moment of his breath counts.
  function answer() {
    const c = run.capo
    if (run.phase !== 'capo' || c.state !== 'breathe') return null
    if (c.left > breath.window) return 'early'
    c.state = 'stunned'
    c.left = breath.stun
    c.twice = true
    return 'parried'
  }
  // Every pull brings the shutter further down, unless somebody stands below it.
  function pull(blocked) {
    if (run.phase !== 'flight') return null
    if (blocked) return 'blocked'
    run.gate = Math.max(0, run.gate - 0.092)
    if (run.gate) return 'pulled'
    go('shut')
    return 'shut'
  }
  function tick(dt, facts = {}) {
    if (run.over) return []
    run.age += dt
    run.ready = Math.max(0, run.ready - dt)
    if (run.phase === 'hall') return hall(dt, facts)
    if (run.phase === 'match') {
      // Celebrations and kick-offs are free.
      if (!facts.still) run.clock -= dt
      if (run.clock > 0) return []
      run.clock = 0
      // The whistle waits for a ball that is still on its way.
      if (facts.flying) return []
      fail(run.goals === run.away ? 'Abpfiff. Unentschieden reicht nicht' : 'Abpfiff. Die Gäste haben gewonnen')
      return []
    }
    const after = (time, phase) => (run.age < time ? [] : (go(phase), [[phase]]))
    if (run.phase === 'cheer') return after(2.6, 'dark')
    if (run.phase === 'dark') return after(6.4, 'film')
    if (run.phase === 'film') {
      if (run.age < film) return []
      go('capo')
      challenge()
      return [['capo']]
    }
    if (run.phase === 'capo') return lead(dt, facts)
    if (run.phase === 'hush') return after(2.7, 'flight')
    if (run.phase === 'flight') run.gate = Math.min(0.82, run.gate + 0.05 * dt)
    if (run.phase === 'shut' && run.age > 3.6) {
      run.over = true
      go('won')
    }
    return []
  }
  return run
}
// Seconds of the recording on the video wall.
export const film = 19
