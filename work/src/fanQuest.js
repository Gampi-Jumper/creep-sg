import { arena, here, point, shop, stadiumRadius } from './arenaPlan.js'
import { doors, standInMall } from './mallPlan.js'
import { hallFloor, pitchFloor, tunnel } from './fanDeck.js'
import { breath, crowd, fanmarsch, film, horn, kickoff, need, spirit, troubles } from './fanmarsch.js'
import { nachspielzeit, shot } from './nachspielzeit.js'
import { paces } from './infectedAttack.js'
import { clips, radioRate } from './radio.js'
import { vigour } from './inventory.js'
import { angleDelta, clamp } from './utils.js'
import { curtain } from './curtain.js'

const { hypot, abs, sin, cos, min, max, floor, ceil, exp, PI } = Math
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
const ease = (v, to, step) => v + clamp(to - v, -step, step)
const c = cos(arena.angle), s = sin(arena.angle)
// A direction in the city, seen from the frame of the stadium. Both decks use it.
const turned = (x, z) => ({ x: c * x - s * z, z: s * x + c * z })

export const hall = {
  table: { x: -98.5, z: -15.25 },
  field: { x: -98.5, z: -12.5, r: 1.35 },
  retry: { x: -98.5, z: -9.9 },
  exit: { x: -114.2, z: 0 },
  // Fire doors between the shops. The crank hangs on the northern wall.
  gates: [-39.5, -59.4, -81],
  crank: -8.1,
  // Whoever believes the announcements ends up here.
  offers: {
    beer: { x: -64, z: 12.4, shop: 'Kafi Schatz', words: '«Freibier im Kafi Schatz! Nur solange Vorrat.»', warn: 'Freibier im Kafi Schatz! Ruf sie zurück.' },
    trousers: { x: -44, z: -12.8, shop: 'C&A', words: '«Bei C&A: alle Hosen 50 Prozent. Auch für halbe Kunden.»', warn: 'Halbe Hosen bei C&A! Ruf sie zurück.' },
    hand: { x: -27.5, z: 12.8, shop: 'Zara', words: '«Im Zara wurde eine linke Hand abgegeben. Bitte abholen.»', warn: 'Alle suchen ihre linke Hand im Zara! Ruf sie zurück.' },
  },
}
export const pitch = {
  // Outside Sektor D, for everybody who has been in there before.
  field: { x: -86.6, z: 0, r: 1.6 },
  retry: { x: -92, z: 0 },
  start: { x: -47, z: 9 },
  // Where the player stands at every other kick-off.
  kickoff: { x: -9.4, z: 1 },
  reward: { x: 0.4, z: -53.5 },
  // Middle of the video wall above the eastern stand, metres above the grass.
  wall: { x: 77.4, y: 17.7, z: 0 },
}
export const field = { ...point(hall.field.x, hall.field.z), r: hall.field.r }
export const sector = { ...point(pitch.field.x, pitch.field.z), r: pitch.field.r }
export const entrance = point(doors[0].x, doors[0].z + 3)
export const reward = { ...point(pitch.reward.x, pitch.reward.z), yaw: 0.6, level: arena.level }
// Health for every answer that was louder than the Capo.
const applause = 12
// The ring of fans around the fight
const ringSize = 12

// Connects the rules of „Fanmarsch“ with the Shopping Arena, the stadium and thirty fans.
export function fanMission({ player, game, sound, show, tell, chime, random, open }) {
  let run = null, kept = null, deck = null, fans = [], gates = [], begun = false
  let match = null, guests = [], keeper = null, pressed = false, pause = 0, blackout = 0, streak = 0, thump = 0
  let capo = null, ring = null, wave = null, cone = null
  const cloth = curtain()
  let tries = 0
  let aimed = 0, raise = 0, power = 1, dark = 0, sealed = false, offer = null
  let beat = 0, murmur = 3, hello = 0, steps = 0, strayed = 0, lamp = false, warned = {}
  const plans = []
  const later = (time, act) => plans.push({ time, act })
  const dice = (n) => floor(random() * n)
  const pick = (list) => list[dice(list.length)]
  const say = (title, text, clip) => tell(title, text, clips[clip][1] / radioRate + 0.6, clip)
  const once = (key, title, text, time = 5, clip) => {
    if (warned[key]) return false
    tell(title, text, time, clip)
    return (warned[key] = true)
  }
  const me = () => {
    if (player.mall) return { x: player.mall.x, z: player.mall.z }
    const q = here(player.p.x, player.p.z)
    return q ? { x: q.u, z: q.v } : { x: 9e3, z: 9e3 }
  }
  const alive = () => fans.filter((a) => a.health)
  const are = (...states) => fans.filter((a) => a.health && states.includes(a.fan))
  const at = (a) => a.p.at

  // ---- the crowd ----
  function fan(x, z, more) {
    const a = game.board(deck, x, z, dice(9), {
      fan: 'idle', scarf: true, health: 2, habit: random(), dx: 0, dz: 0, lost: 0, rest: 1 + 6 * random(), stare: 0, lookUp: 0, gesture: '',
      yaw: random() * 6.28, spot: { x, z }, ...more,
    })
    fans.push(a)
    return a
  }
  // One step towards a place, around the others and out of the way of the player.
  function stroll(a, dt, to, pace, { stop = 0.3, face = null, m } = {}) {
    const p = at(a)
    let x = 0, z = 0
    if (to) {
      const u = to.x - p.x, v = to.z - p.z, d = hypot(u, v)
      if (d > stop) {
        const k = (pace * min(1, 0.3 + (d - stop) / 0.7)) / d
        x = u * k
        z = v * k
      }
    }
    for (const b of fans) {
      if (b === a || !b.health) continue
      const u = p.x - at(b).x, v = p.z - at(b).z, d = hypot(u, v)
      if (d > 0.86) continue
      const k = d > 0.01 ? ((0.86 - d) * 3.4) / d : 0
      x += k ? u * k : sin(a.id)
      z += k ? v * k : cos(a.id)
    }
    if (m) {
      const u = p.x - m.x, v = p.z - m.z, d = hypot(u, v)
      if (d < 1.35 && d > 0.01) {
        x += (u / d) * (1.35 - d) * 4.5
        z += (v / d) * (1.35 - d) * 4.5
      }
    }
    const k = 1 - exp(-7 * dt)
    a.dx += (x - a.dx) * k
    a.dz += (z - a.dz) * k
    const moved = deck.slide(a.p, a.dx * dt, a.dz * dt), speed = dt ? moved / dt : 0
    a.pace = speed
    a.leave = speed > 1.05
    a.stride += (moved * PI) / (a.leave ? paces.chase : paces.walk)
    const look = speed > 0.3 ? deck.facing(a.dx, a.dz) : face ? deck.facing(face.x - p.x, face.z - p.z) : a.yaw
    a.yaw += clamp(angleDelta(a.yaw, look), -5.5 * dt, 5.5 * dt)
    const foot = floor(a.stride / PI)
    if (foot !== a.foot && steps <= 0 && speed > 0.4) {
      const d = m ? dist(p, m) : 99
      if (d < 12) {
        sound.effect('step', 1 - d / 12)
        steps = 0.06
      }
    }
    a.foot = foot
  }
  // The way to whatever the tide of the deck is aimed at.
  function route(a, dt, goal, tide = deck.chase) {
    a.look = (a.look || 0) - dt
    if (a.look > 0 && a.way) return a.way
    a.look = 0.2 + 0.15 * a.habit
    const p = at(a)
    a.far = tide.far(p.x, p.z)
    a.way = deck.sees(p.x, p.z, goal.x, goal.z) ? goal : tide.next(p.x, p.z)
    return a.way
  }
  function enrage(a, wait = 0.9, hurry = 0) {
    Object.assign(a, { fan: 'wild', gesture: '', stare: 0, lookUp: 0, leave: false, hurry })
    game.rouse(a, wait)
  }
  function soothe(a, state) {
    Object.assign(a, { calm: true, alert: false, action: null, attack: 0, route: [], search: null, stagger: 0, fan: state, lost: 0, dx: 0, dz: 0, way: null })
  }
  // Louder than all of them, for a moment.
  function bellow() {
    const heard = run.call()
    if (!heard) return false
    const m = me()
    raise = 1
    wave = { x: m.x, z: m.z, age: 0, reach: run.phase === 'hall' ? horn.reach : horn.shove + 1 }
    sound.shout?.(pick(['hopp', 'follow', 'inside']), 1)
    if (run.phase === 'match') match.blast({ u: m.x, v: m.z }, horn.shove)
    for (const a of alive()) {
      const d = dist(at(a), m)
      if (run.phase !== 'hall') {
        if (d < horn.shove) game.hurl(a, player.p, 3.1, 1)
      } else if (a.fan === 'wild') {
        if (d < horn.shove && heard === 'heard') game.hurl(a, player.p, 2.6, 1.2)
      } else if (d < horn.reach && a.fan !== 'led' && !(a.deaf > 0) && deck.chase.far(at(a).x, at(a).z) < horn.reach * 1.7) {
        a.fan = 'led'
        a.lost = 0
        a.way = null
      }
    }
    return true
  }

  // ---- the hall ----
  function seatHall() {
    deck = hallFloor(player.mall.levels[0], () => !!player.mall && !player.mall.floor)
    game.besiege(true)
    game.aboard = deck
    fans = []
    gates = hall.gates.map((u) => ({ u, open: 1, state: 'open', turns: 0, solid: null }))
    // Nine groups between the shops, scattered anew every time.
    for (let g = 0; g < 9; g++) {
      const x = -85 + (g + 0.15 + 0.7 * random()) * 8, z = (random() < 0.5 ? -1 : 1) * (1.6 + 4.6 * random())
      for (let i = g < crowd - 27 ? 4 : 3, tries = 0; i && tries < 90; tries++) {
        const u = x + (random() - 0.5) * (4 + tries * 0.05), v = z + (random() - 0.5) * (3.6 + tries * 0.05)
        if (!deck.free(u, v, 0.4) || fans.some((a) => dist(at(a), { x: u, z: v }) < 0.95)) continue
        fan(u, v)
        i--
      }
    }
    hello = 2.4
  }
  // Closes or opens the way for everybody, the player included.
  function bar(g, on) {
    if (!!g.solid === on) return
    const { solids } = player.mall?.levels[0] || g
    deck.bar(g.u, on)
    if (!on) {
      g.solids.splice(g.solids.indexOf(g.solid), 1)
      g.solid = null
      return
    }
    g.solids = solids
    g.solid = [g.u, 0, 0.3, 18.4]
    solids.push(g.solid)
    // Nobody gets stuck in it.
    for (const a of alive()) if (abs(at(a).x - g.u) < 0.45) deck.put(a.p, g.u + (at(a).x < g.u ? -0.5 : 0.5), at(a).z)
    const m = player.mall
    if (m && !m.floor && abs(m.x - g.u) < 0.45) m.x = g.u + (m.x < g.u ? -0.46 : 0.46)
  }
  function shutters(dt) {
    for (const g of gates) {
      if (g.state === 'closing') {
        g.open = max(0, g.open - dt / troubles.gate)
        if (g.open < 0.42) bar(g, true)
        if (!g.open) {
          g.state = 'shut'
          chime('ram')
        }
      } else if (g.state === 'opening') {
        g.open = min(1, g.open + dt / 2.2)
        if (g.open > 0.45) bar(g, false)
        if (g.open === 1) Object.assign(g, { state: 'open', turns: 0 })
      }
    }
  }
  // An open gate a little ahead, on the way out if possible.
  function trap() {
    const { x } = me()
    const list = gates.filter((g) => g.state === 'open' && abs(g.u - x) > 5 && abs(g.u - x) < 30)
    return list.sort((a, b) => (a.u > x) - (b.u > x) || abs(a.u - x) - abs(b.u - x))[0]
  }
  const crank = () => {
    const m = player.mall
    return m && !m.floor ? gates.find((g) => g.solid && g.state !== 'opening' && hypot(m.x - g.u, m.z - hall.crank) < 1.9) : null
  }
  const following = () => are('led').filter((a) => a.far < 19).length
  // Before anybody leads them they stand around in groups and stare.
  function loiter(a, dt, m) {
    const near = dist(at(a), m)
    a.stare = ease(a.stare, near < 6 && !(a.deaf > 0) ? 1 : 0, 1.6 * dt)
    a.gesture = ''
    if ((a.rest -= dt) <= 0) {
      a.rest = 4 + 7 * random()
      const p = { x: a.spot.x + (random() - 0.5) * 4, z: a.spot.z + (random() - 0.5) * 4 }
      a.to = deck.free(p.x, p.z, 0.4) && deck.sees(at(a).x, at(a).z, p.x, p.z) ? p : null
    }
    stroll(a, dt, a.to, 0.52, { m })
  }
  function follow(a, dt, m) {
    const way = route(a, dt, m), singing = run.trouble?.kind === 'song'
    a.lost = a.far > 25 ? a.lost + dt : 0
    if (a.lost > (a.far === Infinity ? 7 : 2.6)) return stray(a)
    a.stare = ease(a.stare, dist(at(a), m) < 7 ? 0.85 : 0, 2 * dt)
    a.gesture = singing && run.trouble.age > 1.2 ? 'sing' : ''
    stroll(a, dt, way, 1.4 + 1.65 * run.mood + 0.3 * a.habit, { stop: way === m ? 1.9 + 2.9 * a.habit : 0.15, face: m, m })
  }
  function stray(a, deaf = 0) {
    Object.assign(a, { fan: 'idle', deaf, rest: 0.6 + random(), spot: { ...at(a) }, to: null, lost: 0 })
  }
  function lured(a, dt, m) {
    if ((a.wait -= dt) > 0) return follow(a, dt, m)
    const p = at(a)
    a.stare = ease(a.stare, 0, 2 * dt)
    a.gesture = ''
    if (dist(p, a.aim) < 1.9) return stray(a)
    stroll(a, dt, route(a, dt, a.aim, offer.tide), 1.85 + 0.4 * a.habit, { m })
  }
  function trouble(kind) {
    if (kind === 'gate') {
      const g = trap()
      if (!g) return trouble('lure')
      g.state = 'closing'
      say('Lautsprecher', '«Das Brandschutztor schliesst. Bitte nichts einklemmen. Auch keine Finger.»', 'shutter')
      return
    }
    if (kind === 'song') {
      sound.shout?.('chant', 0.55)
      once('song', 'Sie stimmen ein Lied an', 'Beim Singen werden sie von selbst wild. Ruf erst wieder, wenn die Anzeige sinkt.', 5)
      return
    }
    const m = me(), names = Object.keys(hall.offers).filter((k) => k !== offer?.key)
    // The nearest shop is the most tempting one.
    const key = names.sort((a, b) => dist(hall.offers[a], m) - dist(hall.offers[b], m))[0], shop = hall.offers[key]
    const tide = deck.tide()
    tide.aim(shop.x, shop.z)
    offer = { key, ...shop, tide, on: true }
    say('Lautsprecher', shop.words, key)
    for (const a of are('led')) if (random() < 0.66) Object.assign(a, { fan: 'lured', aim: { x: shop.x, z: shop.z }, wait: 0.7 + 2.4 * random(), way: null })
  }
  function marching(dt) {
    const m = me(), led = are('led').length, wild = are('wild')
    strayed = player.mall?.floor || m.z > 36 ? strayed + dt : 0
    if (!player.mall || strayed > 8) return run.fail('Du hast die Fans im Stich gelassen')
    for (const [what, more] of run.tick(dt, { led, wild: wild.length, gate: !!trap() })) {
      if (what === 'bored') {
        const a = are('led').sort((a, b) => b.far - a.far)[0]
        if (a) stray(a, 2.5)
      } else if (what === 'wild') {
        const a = are('led').sort((a, b) => abs(dist(at(a), m) - 4) - abs(dist(at(b), m) - 4))[0]
        if (a) enrage(a, 0.8, 2.5)
        chime('turned')
      } else if (what === 'calm') wild.forEach((a) => soothe(a, 'led'))
      else if (what === 'trouble') trouble(more)
      else if (what === 'relief' && offer) offer.on = false
    }
    if (run.over) return
    if (run.trouble?.kind === 'song' && beat <= 0) {
      beat = 4.1
      if (run.trouble.age > 2) sound.shout?.('chant', 0.8)
    }
    for (const a of fans) {
      a.deaf = max(0, (a.deaf || 0) - dt)
      if (!a.calm || !a.health || a.thrown) continue
      if (a.fan === 'led') follow(a, dt, m)
      else if (a.fan === 'lured') lured(a, dt, m)
      else loiter(a, dt, m)
    }
  }

  // ---- the stadium ----
  function toPitch() {
    clear()
    deck = pitchFloor(() => !!run?.stadium && !player.mall, (v) => ['flight', 'shut'].includes(run?.phase) && (abs(v - tunnel.gate) > 0.45 || run.gate > 0.42))
    game.besiege(true)
    game.aboard = deck
    const last = run.stage === 2
    const from = last ? { x: 22, z: 2 } : pitch.start
    player.reset({ ...point(from.x, from.z, PI / 2, 0), exact: true, y: arena.level + 0.018 })
    // They pour out of the tunnel below Sektor D, or already wait on the grass.
    for (let i = 0; i < run.fans; i++) {
      if (last) {
        const w = (i / run.fans) * 2 * PI
        fan(from.x + ringSize * cos(w), from.z + ringSize * sin(w), { fan: 'crowd' })
      } else fan(-61 - floor(i / 3) * 1.45 - 0.4 * random(), ((i % 3) - 1) * 1.45 + 0.3 * random(), { fan: 'crowd', wait: i * 0.06 })
    }
    match = nachspielzeit(random)
    keeper = game.board(deck, match.keeper.u, 0, 5, { keeper: true, yaw: deck.facing(-1, 0), stare: 0, gesture: 'ready' })
    game.health = min(100, game.health + 30)
    power = 1
    dark = 0
    if (last) {
      match.still = true
      return challenge()
    }
    // Nobody moves until the player has reached the ball. They only watch.
    match.kickoff('us', 13)
    guests = match.guests.map((g, i) => game.board(deck, g.u, g.v, [2, 7, 0, 4, 6][i], { guest: [9, 7, 10, 4, 66][i], health: 3, habit: random(), stare: 1, gesture: '', slide: 0, yaw: deck.facing(-1, 0) }))
    blackout = 16 + 8 * random()
    streak = 26 + 8 * random()
    say('Stadionsprecher', '«Meine Damen und Herren, die Nachspielzeit! Nummer eins ist zurück auf dem Platz.»', 'kickoff')
    show('0 : 1 in der Nachspielzeit', 'Du musst gewinnen. Lauf in den Ball. Halte die linke Maustaste und lass sie im goldenen Bereich los: So schiesst du.', 9)
  }
  // Everybody back to their places, while nobody can see anything.
  function again(side) {
    const m = pitch.kickoff, to = point(m.x, m.z)
    match.kickoff(side)
    match.still = false
    player.p.set(to.x, player.p.y, to.z)
    player.v.set(0, 0, 0)
    player.yaw = point(m.x, m.z, PI / 2).yaw
    player.pitch = -0.04
    for (const a of guests) Object.assign(a, { slide: 0, stare: 1 }).p.at.x = 1e3
    figures(0, m)
    for (const a of are('streaker')) soothe(a, 'crowd')
    blackout = 12 + 10 * random()
    pressed = false
    chime('whistle')
  }
  function football(dt, m) {
    const f = turned(sin(player.yaw), -cos(player.yaw)), v = turned(player.v.x, player.v.z), { ball } = match
    const who = { u: m.x, v: m.z, pace: hypot(v.x, v.z), look: { u: f.x, v: f.z }, pitch: player.pitch }
    const others = alive().filter((a) => !a.thrown && hypot(at(a).x - ball.u, at(a).z - ball.v) < 3).map((a) => ({ u: at(a).x, v: at(a).z }))
    const n = ceil(dt * 60)
    for (let i = 0; i < n; i++)
      for (const what of match.tick(dt / n, who, others)) {
        happens(what, m)
        if (!run || run.over || !match) return
      }
    figures(dt, m)
    if (run.phase !== 'match') return
    if (pause > 0) {
      if ((pause -= dt) > 0) return
      chime('power')
      cloth.drop(() => run?.phase === 'match' && again(kicks))
      return
    }
    if (match.hold > 0) return
    // The floodlight fails. As soon as it is back, one of them stands in the way.
    if ((blackout -= dt) <= 0 && ball.held && m.x < 34) {
      blackout = 24 + 14 * random()
      dark = 1.15
      chime('power')
      later(0.85, () => {
        if (run?.phase !== 'match' || match.still || !match.scare({ u: me().x, v: me().z })) return
        chime('stare')
        figures(0, me())
      })
    }
    if ((streak -= dt) <= 0) {
      streak = 34 + 12 * random()
      const a = are('crowd').sort((a, b) => dist(at(a), m) - dist(at(b), m))[0]
      if (a) {
        a.fan = 'streaker'
        a.wait = 0
        if (once('streaker', 'Stadionsprecher', '«Ein Flitzer auf dem Platz. Er hat alles an. Aber nicht mehr alles dran.»', clips.streaker[1] / radioRate + 0.6, 'streaker')) sound.shout?.('chant', 0.5)
        later(13, () => a.fan === 'streaker' && soothe(a, 'crowd'))
      }
    }
    // The last seconds
    if (run.clock > 22) return void (warned.last = false)
    if (run.clock > 20) return
    if (!warned.last) {
      warned.last = true
      say('Stadionsprecher', '«Noch zwanzig Sekunden. Dann geht das Licht aus.»', 'last')
    }
    if ((thump -= dt) <= 0) {
      thump = 3
      chime('heart')
    }
    if (random() < dt * (run.clock < 10 ? 2.4 : 1)) {
      power = min(power, 0.25 + 0.3 * random())
      chime('flicker')
    }
  }
  let kicks = 'us'
  function happens(what, m) {
    if (what === 'goal' || what === 'against') return scored(what)
    if (what === 'golden' || what === 'soft' || what === 'wild') {
      pressed = false
      chime(what === 'golden' ? 'volley' : 'kick')
      if (what === 'wild') once('wild', 'Zu lange gehalten', 'Lass die Maustaste im goldenen Bereich los, sonst fliegt der Ball über das Tor.', 5)
    } else if (what === 'saved') {
      chime('held')
      once('saved', 'Gehalten!', 'Geh bis auf etwa zehn Meter heran und ziel in eine Ecke.', 5)
    } else if (what === 'crouch') {
      const a = guests.filter((a, i) => match.guests[i].state === 'crouch').sort((a, b) => dist(at(a), m) - dist(at(b), m))[0]
      if (a) game.cry(a, 'attack')
      once('crouch', 'Grätsche!', 'Geht einer in die Hocke, weich zur Seite aus. Danach liegt er am Boden.', 5)
    } else if (what === 'slide') chime('slide')
    else if (what === 'felled') {
      chime('stolen')
      player.tripped = 0.6
      const g = match.guests.filter((g) => g.hit).sort((a, b) => hypot(a.u - m.x, a.v - m.z) - hypot(b.u - m.x, b.v - m.z))[0]
      game.bruise(8, g ? guests[g.id].p : player.p)
    } else if (what === 'stolen' || what === 'theirs') {
      chime('stolen')
      once('stolen', 'Die Gäste haben den Ball', 'Lauf in den Ball oder stoss sie mit der linken Maustaste weg. Unser Tor ist leer!', 6)
    } else if (what === 'taken') {
      chime('touch')
      if (pressed) match.press()
    } else if (what === 'threat') {
      const a = guests[match.guests.findIndex((g) => g.state === 'aim')]
      if (a) game.cry(a, 'attack')
    } else chime({ post: 'post', board: 'held', blocked: 'kick', cleared: 'kick', pass: 'touch', shot: 'kick' }[what])
  }
  // The bodies follow the rules: where everybody is, and what they are about to do.
  function figures(dt, m) {
    const { ball } = match, cheer = pause > 0 && kicks === 'us', watching = pause > 0 || match.hold > 0
    const k = match.keeper, moved = abs(k.v - (keeper.last ?? k.v))
    keeper.last = k.v
    deck.put(keeper.p, k.u, k.v)
    keeper.tip = k.side * k.dive
    keeper.gesture = k.dive > 0.2 ? 'dive' : 'ready'
    keeper.stride += (moved * PI) / paces.walk
    keeper.yaw = deck.facing(ball.u - k.u, ball.v - k.v)
    guests.forEach((a, i) => {
      const g = match.guests[i], p = at(a), way = hypot(g.u - p.x, g.v - p.z), far = way > 1.5
      const down = g.state === 'slide' || (g.state === 'lie' && g.left > 0.5)
      deck.put(a.p, g.u, g.v)
      const speed = far || !dt ? 0 : way / dt
      a.pace = speed
      a.leave = speed > 1.05
      if (g.state !== 'slide' && !far) a.stride += (way * PI) / (a.leave ? paces.chase : paces.walk)
      const look = run.phase === 'match' && !watching ? deck.facing(g.look.u, g.look.v) : deck.facing(m.x - g.u, m.z - g.v)
      a.yaw = far || !dt ? look : a.yaw + clamp(angleDelta(a.yaw, look), -9 * dt, 9 * dt)
      a.slide = ease(a.slide, down ? 1 : 0, (down ? 7 : 2.4) * dt)
      a.stare = ease(a.stare, watching && !cheer ? 1 : 0, 3 * dt)
      a.gesture = down || a.slide > 0.4 ? 'slide' : g.state === 'crouch' || g.state === 'aim' ? 'crouch' : g.state === 'reel' ? 'dizzy' : cheer ? 'cheer' : speed > 1.4 && match.ball.owner !== g ? 'chase' : ''
    })
  }
  function scored(what) {
    const ours = what === 'goal'
    kicks = ours ? 'guests' : 'us'
    pressed = false
    match.still = true
    pause = 2.6
    chime(ours ? 'goal' : 'whistle')
    if (ours) {
      sound.shout?.('chant', 0.9)
      say('Stadionsprecher', '«Tor! Tor für den FC St. Gallen!»', 'goal')
    } else say('Stadionsprecher', '«Tor für die Gäste. Niemand ist überrascht.»', 'against')
    const over = ours ? run.score() : run.concede(), result = run.goals + ' : ' + run.away
    if (over) {
      if (ours) show(result + '!', 'Sie jubeln. Einen Moment lang sind alle glücklich.', 3)
      return
    }
    if (ours) show(result, (run.goals === run.away ? 'Unentschieden reicht nicht. ' : 'Weiter! ') + 'Der Goalie ist jetzt wach, und die Gäste haben Anstoss.', 6)
    else show(result, `Du brauchst noch ${run.away + 1 - run.goals} Goals. Anstoss für dich.`, 5)
  }
  // Around the player, everybody at the place that is closest to their own direction.
  function surround(m, size, vary = 0) {
    const list = alive().filter((a) => a !== capo && a !== keeper).sort((a, b) => Math.atan2(at(a).z - m.z, at(a).x - m.x) - Math.atan2(at(b).z - m.z, at(b).x - m.x))
    list.forEach((a, i) => {
      const w = -PI + ((i + 0.5) / list.length) * 2 * PI, r = size + vary * a.habit
      a.spot = { x: m.x + r * cos(w), z: m.z + r * sin(w) }
      a.angle = w
    })
  }
  function challenge() {
    const m = me()
    for (const a of fans) a.close = false
    ring = { x: clamp(m.x, -36, 36), z: clamp(m.z, -17, 17) }
    match?.place(goalSide, 0)
    surround(ring, ringSize)
    for (const a of alive()) if (a !== keeper) soothe(a, 'crowd')
    const w = 0.35
    capo = game.board(deck, ring.x + (ringSize + 1.5) * cos(w), ring.z + (ringSize + 1.5) * sin(w), 3, {
      capo: true, scarf: true, chief: true, health: hoarse(), full: hoarse(), reach: 0.22, scripted: true, gesture: 'drum', stare: 0, habit: 0.5, dx: 0, dz: 0, breathing: 0, yaw: deck.facing(-1, 0),
    })
    fans.push(capo)
    capo.fan = 'capo'
    say('Stadionsprecher', '«Der Capo duldet keine zweite Stimme. Schrei zurück, wenn er Luft holt.»', 'capo')
    show('Der Capo', 'Links schlagen, rechts blocken. Holt er Luft, weich zur Seite aus oder schrei im letzten Moment mit E zurück.', 8)
  }
  const goalSide = 47
  // Every fight costs him some of his voice as well.
  const hoarse = () => vigour.capo * max(0.6, 1 - 0.12 * tries)
  function duel(dt, m) {
    const p = at(capo), near = dist(p, m), awake = are('wild').length, frozen = capo.shocked > 0
    // Whatever he is up to has to wait while the current runs through him.
    const events = frozen && capo.health ? [] : run.tick(dt, { health: capo.health / capo.full, awake, close: near })
    for (const [what, n] of events) {
      if (what === 'breathe') chime('inhale')
      else if (what === 'drum') are('crowd').sort((a, b) => dist(at(a), m) - dist(at(b), m)).slice(0, n).forEach((a, i) => later(0.5 + i * 0.45, () => run?.phase === 'capo' && a.calm && a.health && ((a.health = min(a.health, 1)), enrage(a, 0.9, 2.3))))
      else if (what === 'shout') blast(m, near)
      else if (what === 'rage') {
        dark = 8
        player.lamp = true
        chime('power')
        show('«Lauter!»', 'Er haut die Sicherung raus. Jetzt ruft er zweimal hintereinander.', 4)
      } else if (what === 'fallen') return fallen(m)
      // The blow may have been the last one.
      if (!run || run.over || !capo) return
    }
    const state = run.capo.state, left = run.capo.left
    capo.scripted = state !== 'stalk' && !frozen
    capo.calm = state === 'enter'
    capo.hurry = run.capo.rage ? 2.8 : 2.35
    capo.heavy = run.capo.rage ? 1.2 : 1.5
    // The drum takes most of what comes from the front.
    const front = abs(angleDelta(capo.yaw, deck.facing(m.x - p.x, m.z - p.z))) < 1.5
    if (capo.health < (capo.was ?? capo.health) && capo.tender < 1) once('drum', 'Die Trommel schützt ihn', 'Schrei zurück, wenn er Luft holt. Dann ist er benommen und steckt doppelt ein.', 5)
    capo.was = capo.health
    capo.tender = state === 'stunned' ? 2 : state === 'breathe' || !front ? 1 : 0.3
    capo.breathing = state === 'breathe' ? clamp(1 - left / breath.time, 0, 1) : ease(capo.breathing, 0, 3 * dt)
    capo.gesture = { enter: 'drum', drum: 'drum', breathe: 'breathe', stunned: 'dizzy' }[state] || ''
    cone = null
    if (!capo.scripted) return
    Object.assign(capo, { action: null, attack: 0, alert: false })
    if (state === 'enter') stroll(capo, dt, m, 2.1, { stop: 5.6, face: m, m })
    else {
      stroll(capo, dt, null, 0)
      // He follows with his eyes until the last moment. Then the direction is fixed.
      const slow = state === 'breathe' ? (left > breath.window ? 1.9 : 0) : state === 'stunned' ? 0 : 2.4
      capo.yaw += clamp(angleDelta(capo.yaw, deck.facing(m.x - p.x, m.z - p.z)), -slow * dt, slow * dt)
    }
    if (state === 'breathe') cone = { x: p.x, z: p.z, yaw: capo.yaw, k: capo.breathing, hot: left <= breath.window }
    if ((state === 'drum' || state === 'enter') && beat <= 0) {
      beat = 0.3
      chime('drum')
    }
  }
  function blast(m, near) {
    sound.shout?.(pick(['loud', 'louder', 'sing']), 1)
    chime('blast')
    wave = { ...at(capo), age: 0, reach: breath.reach, cone: capo.yaw }
    const off = abs(angleDelta(capo.yaw, deck.facing(m.x - at(capo).x, m.z - at(capo).z)))
    if (near > breath.reach || off > breath.arc) return
    game.hits++
    game.bruise(breath.harm, capo.p)
    if (!run || run.over) return
    const x = player.p.x - capo.p.x, z = player.p.z - capo.p.z, d = hypot(x, z) || 1
    player.v.x += (x / d) * 9
    player.v.z += (z / d) * 9
  }
  function fallen(m) {
    cone = null
    dark = 0
    chime('silence')
    for (const a of alive()) if (a !== keeper) soothe(a, 'crowd')
    game.hold(false)
    show('Stille', 'Der Capo liegt am Boden. Niemand singt mehr.', 3)
    // A lane opens towards the tunnel, but not all of them step aside.
    const mouth = { x: 0, z: tunnel.mouth }, way = Math.atan2(mouth.z - m.z, mouth.x - m.x), far = dist(m, mouth)
    const list = are('crowd').filter((a) => abs(angleDelta(way, Math.atan2(at(a).z - m.z, at(a).x - m.x))) < 0.5)
    list.forEach((a, i) => {
      const w = way + (i % 2 ? 1 : -1) * (0.42 + 0.09 * floor(i / 2))
      a.spot = { x: m.x + ringSize * cos(w), z: m.z + ringSize * sin(w) }
    })
    are('crowd').filter((a) => !list.includes(a)).slice(0, 3).forEach((a, i) => {
      const k = far * (0.42 + 0.2 * i), side = (i - 1) * 1.5
      a.spot = { x: m.x + k * cos(way) - side * sin(way), z: m.z + k * sin(way) + side * cos(way) }
      deck.put(a.p, a.spot.x, a.spot.z)
      a.fan = 'block'
    })
  }
  const beneath = () => alive().some((a) => abs(at(a).z - tunnel.gate) < 0.6 && abs(at(a).x) < tunnel.half)
  const atGate = (m = me()) => m.z < tunnel.gate - 0.35 && m.z > tunnel.gate - 2.4 && abs(m.x) < tunnel.half
  function flee(dt, m) {
    // Only the closest ones strike, the others push from behind.
    const hot = are('wild')
    if (hot.length < 6) {
      const a = are('crowd', 'block').filter((a) => a.fan === 'crowd' ? run.age > 0.5 : dist(at(a), m) < 7).sort((a, b) => dist(at(a), m) - dist(at(b), m))[0]
      if (a && dist(at(a), m) < 16) enrage(a, 0.5, 3.25)
    }
    for (const a of are('crowd')) {
      a.stare = ease(a.stare, 0, 3 * dt)
      a.gesture = 'chase'
      const way = route(a, dt, m)
      stroll(a, dt, way, 2.9 + 0.6 * a.habit, { stop: way === m ? 1.1 : 0.1, face: m, m })
    }
  }
  function stadium(dt) {
    const m = me(), { phase } = run
    if (!here(player.p.x, player.p.z) || player.mall) return run.fail('Du hast das Stadion verlassen')
    if (phase === 'capo') duel(dt, m)
    else for (const [what] of run.tick(dt, { flying: match?.flying, still: pause > 0 || match?.hold > 0 })) enterPhase(what, m)
    if (!run || run.over || !deck) return
    if (['match', 'cheer'].includes(phase)) football(dt, m)
    else if (keeper) keeper.gesture = 'ready'
    if (phase === 'dark') player.lamp = false
    if (phase === 'flight') flee(dt, m)
    const wall = pitch.wall, turn = phase === 'film' && run.age > film - 2.6
    for (const a of are('crowd', 'streaker', 'block')) {
      if (a.thrown || phase === 'flight' || !a.calm) continue
      if (phase === 'match') {
        if ((a.wait = (a.wait || 0) - dt) > 0) continue
        const { ball } = match, b = { x: ball.u, z: ball.v }
        if (a.fan === 'streaker') {
          a.gesture = 'cheer'
          stroll(a, dt, b, 3.5, { stop: 0.2, face: b, m })
          continue
        }
        // They walk along both lines with the ball and kick it back when it gets there.
        const i = fans.indexOf(a), side = i % 2 ? 1 : -1, row = floor(i / 2) % 2
        const lie = { x: clamp(ball.u * 0.72 + (floor(i / 2) - run.fans / 4) * 1.75, -45, 45), z: side * (35.1 + 0.95 * row) }
        const settled = dist(at(a), lie) < 6
        a.gesture = !settled ? 'chase' : match.still ? (kicks === 'us' ? 'growl' : 'cheer') : ball.owner ? 'growl' : a.habit > 0.5 ? 'clap' : 'sing'
        stroll(a, dt, lie, settled ? 1.9 : 3.6, { stop: 0.5, face: b, m })
        continue
      }
      const looks = phase === 'film' ? !turn : false
      a.gesture = phase === 'cheer' ? 'cheer' : phase === 'capo' ? (a.habit > 0.4 ? 'clap' : 'sing') : phase === 'shut' ? 'growl' : ''
      a.stare = ease(a.stare, turn || phase === 'hush' ? 1 : 0, (turn ? 9 : 2) * dt)
      a.lookUp = ease(a.lookUp, looks ? 0.42 : 0, 2 * dt)
      const face = phase === 'film' || phase === 'dark' ? wall : m
      if (a.close) {
        // Somebody has come very close while the recording was on.
        a.stare = turn ? 1 : 0
        stroll(a, dt, a.spot, 1.6, { stop: 0.08, face: m })
        continue
      }
      if (phase === 'cheer') stroll(a, dt, null, 0, { face, m })
      else stroll(a, dt, a.fan === 'block' ? null : a.spot, phase === 'dark' ? 2.6 : 2, { stop: 0.25, face, m: phase === 'dark' ? null : m })
    }
  }
  function enterPhase(what, m) {
    if (what === 'dark') {
      chime('power')
      lamp = player.lamp
      player.lamp = false
      // The guests are gone, as if they had never been there.
      for (const a of guests) Object.assign(a, { health: 0, fall: 99 })
      guests = []
      for (const a of alive()) if (a !== keeper) soothe(a, 'crowd')
      surround(m, 3.6, 2.6)
      later(1.6, () => chime('heart'))
    } else if (what === 'film') {
      player.clear()
      player.v.setScalar(0)
      game.hold(false)
      chime('static')
      say('Videowand', '«Schau genau hin, SG-01. So endet es jedes Mal.»', 'film')
      later(film - 2.6, () => chime('turned'))
      // The first thing to see after it is a face.
      const f = turned(sin(player.yaw), -cos(player.yaw)), spot = { x: m.x + 1.12 * f.x, z: m.z + 1.12 * f.z }
      player.pitch = 0.02
      const one = are('crowd').sort((a, b) => dist(at(a), spot) - dist(at(b), spot))[0]
      if (one) later(3, () => one.health && Object.assign(one, { close: true, spot }))
      later(film - 2.2, () => chime('stare'))
    } else if (what === 'capo') {
      player.lamp = lamp
      chime('clunk')
      game.health = min(100, game.health + 40)
      challenge()
    } else if (what === 'flight') {
      deck.survey()
      chime('wave')
      say('Stadionsprecher', '«Und jetzt wollen alle nach Hause. Lauf!»', 'home')
      show('Lauf!', 'In den Spielertunnel unter der Haupttribüne. Die linke Maustaste stösst sie zurück.', 5)
    }
  }
  // The player stays on the grass, inside the ring, and on one side of a closed shutter.
  function fence(p) {
    const inside = run?.stadium
    if (!inside && !sealed) return
    const q = here(p.x, p.z)
    if (!q || abs(p.y - arena.level) > 1.5) return
    let { u, v } = q
    const way = v < -38.8 && abs(u) < 2.6
    if (inside) {
      const flight = ['flight', 'shut'].includes(run.phase)
      if (ring && ['capo', 'hush'].includes(run.phase)) {
        const d = hypot(u - ring.x, v - ring.z), r = ringSize - 0.9
        if (d > r) {
          u = ring.x + ((u - ring.x) * r) / d
          v = ring.z + ((v - ring.z) * r) / d
        }
      }
      const r = stadiumRadius(u, v)
      if (r > 6.2 && !(flight && way)) {
        const du = max(abs(u) - 52, 0), dv = max(abs(v) - 33, 0)
        u -= Math.sign(u) * du * (1 - 6.2 / r)
        v -= Math.sign(v) * dv * (1 - 6.2 / r)
      }
      if (flight && way) {
        u = clamp(u, -2.05, 2.05)
        v = max(v, -63)
      }
    }
    // The shutter
    if (way && (sealed || run.gate < 0.42) && abs(v - tunnel.gate) < 0.4) v = tunnel.gate + (v < tunnel.gate ? -0.4 : 0.4)
    if (u === q.u && v === q.v) return
    const to = point(u, v)
    p.x = to.x
    p.z = to.z
  }
  const before = player.barrier
  player.barrier = (p, body) => {
    before?.(p, body)
    if (!body) fence(p)
  }

  function clear() {
    for (const g of gates) if (g.solid) bar(g, false)
    fans = []
    guests = []
    gates = []
    plans.length = 0
    pressed = false
    pause = player.tripped = 0
    deck = match = keeper = capo = ring = wave = cone = offer = null
    raise = strayed = 0
  }
  const self = {
    get run() {
      return run
    },
    get deck() {
      return deck
    },
    get gates() {
      return gates
    },
    get match() {
      return run?.stadium ? match : null
    },
    get capo() {
      return capo
    },
    get keeper() {
      return keeper
    },
    get guests() {
      return guests
    },
    // Crosshair and load of the shot
    get aim() {
      return run?.phase === 'match' && begun && match ? { charge: match.charge, ...shot } : null
    },
    get cone() {
      return cone
    },
    get wave() {
      return wave
    },
    get offer() {
      return offer?.on ? offer : null
    },
    get strayed() {
      return strayed
    },
    get veil() {
      return cloth.veil
    },
    get warned() {
      return warned
    },
    // The megaphone is in the hand, and how far it is raised to the mouth.
    get horn() {
      return !!run && begun && !['shut', 'won', 'lost', 'film'].includes(run.phase) && (run.phase !== 'capo' || raise > 0)
    },
    // With the ball at the feet the megaphone only gets in the way.
    get dribbling() {
      return run?.phase === 'match' && !!match?.ball.held && raise < 0.1
    },
    get raise() {
      return raise
    },
    get taken() {
      return !!run && begun
    },
    // Floodlights of the stadium from 0 to 1, and the shutter of the tunnel.
    get power() {
      return run?.stadium ? power : 1
    },
    get gate() {
      return run?.stadium ? run.gate : sealed ? 0 : 1
    },
    get wall() {
      if (!run?.stadium) return null
      if (run.phase === 'film') return { film: run.age }
      return { score: run.goals, away: run.away, clock: run.clock, off: run.phase === 'dark' || run.phase === 'flight', word: { cheer: 'ABPFIFF', capo: 'LAUTER!', hush: 'STILLE' }[run.phase] }
    },
    get following() {
      return deck && player.mall ? following() : 0
    },
    get resumes() {
      return !!kept
    },
    get locked() {
      return cloth.busy || run?.phase === 'film'
    },
    // Where the camera is drawn to: a place in the city, how strongly, and the angle of view.
    get scene() {
      if (run?.phase !== 'film') return null
      const { x, y, z } = pitch.wall, t = run.age, smooth = (k) => k * k * (3 - 2 * k)
      const k = smooth(clamp(t / 1.6, 0, 1)) * (1 - smooth(clamp((t - film + 2.4) / 1, 0, 1)))
      const zoom = smooth(clamp((t - 1.2) / 2.6, 0, 1)) * (1 - smooth(clamp((t - film + 2.9) / 0.9, 0, 1)))
      const to = point(x, z)
      return { x: to.x, y: arena.level + y, z: to.z, k, zoom, wide: 6.9 }
    },
    // For the mini-map: the entrance, the field, then whatever comes next.
    get target() {
      if (!run) return kept ? sector : player.mall ? field : entrance
      if (run.phase === 'brief') return run.stage ? sector : field
      const { x, z } = me()
      if (run.phase === 'hall') {
        const stray = are('idle').filter((a) => !(a.deaf > 0)).sort((a, b) => dist(at(a), { x, z }) - dist(at(b), { x, z }))[0]
        return run.clock > 25 && following() < need && stray ? stray.p : point(hall.exit.x, hall.exit.z)
      }
      if (run.phase === 'match' && match) return point(match.ball.u, match.ball.v)
      if (run.phase === 'capo' && capo) return capo.p
      return ['flight', 'shut'].includes(run.phase) ? point(0, tunnel.gate - 1) : null
    },
    get march() {
      const k = run?.stage ? run : kept
      return k ? [k.stage, k.fans] : null
    },
    set march(value) {
      const [stage, n] = Array.isArray(value) ? value : []
      kept = (stage === 1 || stage === 2) && n >= need && n <= crowd ? { stage, fans: floor(n) } : null
    },
    // Whether the player stands where the mission can begin.
    ready(p) {
      return kept ? !p.mall && !p.school && !p.church && !p.coach && !p.ride && abs(p.p.y - arena.level) < 1.5 : !!p.mall && p.mall.floor === 0
    },
    get field() {
      return kept ? sector : field
    },
    begin() {
      run = fanmarsch(random, kept || undefined)
      begun = false
      warned = {}
      if (!run.stage) {
        kept = null
        if (!deck || !player.mall) seatHall()
        hello = 0
        say('Lautsprecher im Fanshop', '«Nimm das Megafon. Auf mich hören sie nicht mehr.»', 'horn')
      }
      return run
    },
    end() {
      const won = run.phase === 'won', { stage } = run, count = run.fans
      tries = won || stage < 2 ? 0 : tries + 1
      sealed = won
      kept = won ? null : stage ? { stage, fans: count } : null
      const started = begun
      run = null
      begun = false
      cloth.clear()
      power = 1
      clear()
      game.dismiss()
      if (won || !started) return
      if (stage) player.reset({ ...point(pitch.retry.x, pitch.retry.z, PI / 2), exact: true, y: arena.level + 0.018 })
      else if (player.mall) standInMall(player, hall.retry.x, hall.retry.z, 0)
    },
    reset() {
      run = kept = null
      tries = 0
      begun = sealed = false
      cloth.clear()
      clear()
    },
    // The fans already stand around when somebody comes into the hall.
    idle(dt) {
      if (deck && !player.mall) {
        clear()
        game.dismiss()
      }
      if (sealed && dist(me(), { x: 0, z: tunnel.gate }) > 32) sealed = false
      if (!deck && open() && player.mall && !game.dying) seatHall()
      if (!deck) return
      const m = me()
      steps -= dt
      for (const a of fans) if (a.calm && a.health) loiter(a, dt, m)
      if (hello > 0 && (hello -= dt) <= 0) say('Lautsprecher', '«Bitte alle Matchbesucher in den Sektor. Das Spiel läuft noch.»', 'sector')
      if ((murmur -= dt) > 0) return
      murmur = 1.4 + 2.6 * random()
      const near = alive().filter((a) => dist(at(a), m) < 22)
      if (near.length) game.cry(pick(near), 'idle')
    },
    tick(dt) {
      cloth.tick(dt)
      if (cloth.busy) return
      raise = max(0, raise - dt / 0.7)
      steps -= dt
      beat -= dt
      dark = max(0, dark - dt)
      if (wave && (wave.age += dt) > 0.7) wave = null
      for (const p of [...plans]) {
        if ((p.time -= dt) > 0) continue
        plans.splice(plans.indexOf(p), 1)
        p.act()
      }
      const out = run.phase === 'dark' || run.phase === 'film' || dark > 0
      power = ease(power, out ? 0 : ['hush', 'flight', 'shut'].includes(run.phase) ? 0.5 : 1, (out ? 6 : run.phase === 'match' ? 5 : 1.7) * dt)
      if (run.phase === 'brief') {
        if (run.stage ? dist(me(), pitch.field) > 14 : !player.mall || player.mall.floor) return run.fail('Du hast die Fans im Stich gelassen')
        if (!run.stage) for (const a of fans) if (a.calm) loiter(a, dt, me())
        return
      }
      if ((aimed -= dt) <= 0) {
        aimed = 0.22
        const m = me()
        deck.chase.aim(m.x, m.z)
      }
      if (run.phase === 'hall') {
        shutters(dt)
        marching(dt)
      } else stadium(dt)
    },
    // The left mouse button. False leaves it to the weapon.
    strike() {
      if (!run || cloth.busy) return cloth.busy
      if (run.phase === 'capo') return false
      pressed = run.phase === 'match'
      if (pressed && (pause > 0 || match.press())) return true
      if (begun && !bellow() && ['hall', 'match', 'flight'].includes(run.phase)) chime('empty')
      return true
    },
    // The button is up again: whatever has been loaded goes off.
    release() {
      pressed = false
      const what = run?.phase === 'match' && match?.release()
      if (what) happens(what, me())
    },
    prompt() {
      if (cloth.busy) return null
      const m = me()
      if (run.phase === 'brief')
        return run.stage
          ? { line: 'Sektor D', info: run.stage === 2 ? 'Der Capo wartet drinnen' : run.fans + ' Fans warten drinnen', verb: 'Hinein' }
          : { line: 'Megafon', info: 'Der Akku blinkt noch', verb: 'Nehmen' }
      if (run.phase === 'hall') {
        const g = crank()
        if (g) return { line: 'Brandschutztor', info: 'Notkurbel', verb: 'Kurbeln' }
        if (dist(m, hall.exit) < 3.4) {
          const n = following()
          return n >= need ? { line: 'Sektor D', info: n + ' von ' + crowd + ' Fans sind bei dir', verb: 'Einlass' } : { line: 'Sektor D', info: `Erst ${n} von ${need} Fans` }
        }
        return null
      }
      if (run.phase === 'capo' && run.capo.state !== 'enter') {
        if (run.ready > 0) return { line: 'Megafon', info: 'Akku lädt …' }
        const state = run.capo.state, now = run.capo.left <= breath.window
        return { line: 'Megafon', info: state === 'breathe' ? (now ? 'JETZT!' : 'Warte …') : 'Stösst Fans zurück', verb: 'Schreien' }
      }
      if (run.phase === 'flight' && atGate(m)) return { line: 'Rolltor', info: beneath() ? 'Jemand steht darunter!' : 'Noch ' + Math.round((run.gate / 0.82) * 100) + ' % offen', verb: 'Zuziehen' }
      return null
    },
    // Always uses up the key, except for a way out before it has begun.
    action() {
      if (cloth.busy) return true
      const m = me()
      if (run.phase === 'brief') {
        if (dist(m, run.stage ? pitch.field : hall.table) > 5) return false
        begun = true
        if (run.stage) cloth.drop(() => (run.start(), toPitch()))
        else {
          run.start()
          chime('charged')
          show('Fanmarsch', 'Linke Maustaste: rufen. Sammle die Fans ein und führ sie zum Ausgang West.', 6)
        }
      } else if (run.phase === 'hall') {
        const g = crank()
        if (g) {
          chime('crank')
          g.open = min(0.4, g.open + 0.1)
          if (g.state === 'closing') g.state = 'shut'
          if (++g.turns >= 4) g.state = 'opening'
        } else if (dist(m, hall.exit) < 3.4) {
          const n = following()
          if (n < need) chime('deny')
          else {
            chime('gong')
            cloth.drop(() => (run.enter(n), toPitch()))
          }
        }
      } else if (run.phase === 'capo') {
        if (run.ready > 0) return true
        const result = run.answer()
        bellow()
        if (result === 'parried') {
          chime('parry')
          sound.shout?.('chant', 0.8)
          // For a moment they sing for somebody else.
          game.health = min(100, game.health + applause)
          show('Übertönt!', 'Er ist benommen, die Kurve singt für dich. Schläge zählen jetzt doppelt.', 2.6)
        } else if (result === 'early') once('early', 'Zu früh', 'Warte, bis der Kegel golden aufleuchtet.', 4)
      } else if (run.phase === 'flight' && atGate(m)) {
        const result = run.pull(beneath())
        if (result === 'blocked') {
          chime('deny')
          once('blocked', 'Da steht jemand!', 'Stoss sie mit der linken Maustaste zurück, dann zieh weiter.', 4)
        } else {
          chime(result === 'shut' ? 'ram' : 'crank')
          if (run.gate < 0.42) deck.survey()
          if (result === 'shut') {
            for (const a of are('wild')) soothe(a, 'crowd')
            for (const [i, time] of [0.7, 1.3, 1.6, 2.4, 2.9].entries()) later(time, () => (chime(i % 2 ? 'ram' : 'push'), fans[i] && game.cry(fans[i], 'attack')))
          }
        }
      }
      return true
    },
    objective() {
      const { phase } = run
      if (phase === 'brief') return run.stage ? 'Mit E zurück in den Sektor D.' : 'Lies die Regeln und nimm das Megafon mit E.'
      if (phase === 'hall') {
        if (strayed) return 'Zurück zu den Fans im Erdgeschoss!'
        if (gates.some((g) => g.solid) && following() < need) return 'Ein Tor ist zu. Öffne es an der Notkurbel an der Nordwand.'
        return following() < need ? `Ruf mindestens ${need} Fans zusammen.` : 'Führ sie zum Ausgang West beim Fanshop.'
      }
      if (phase === 'match') return match?.ball.held ? 'Maustaste halten, im goldenen Bereich loslassen. Ziel in die Ecke.' : match?.ball.owner ? 'Hol dir den Ball zurück! Unser Tor ist leer.' : run.away - run.goals ? 'Hol den Ball und schiess ein Goal.' : 'Noch ein Goal zum Sieg.'
      if (phase === 'cheer') return 'Tor!'
      if (phase === 'dark') return 'Das Licht ist aus. Bleib, wo du bist.'
      if (phase === 'film') return 'Schau auf die Videowand.'
      if (phase === 'capo') return run.capo.state === 'breathe' ? 'Weich seitlich aus oder schrei zurück!' : 'Besiege den Capo.'
      if (phase === 'hush') return 'Sie schauen alle zu dir.'
      if (phase === 'flight') return atGate() ? 'Zieh das Rolltor mit E herunter!' : 'Lauf in den Spielertunnel und zieh das Rolltor zu!'
      return 'Das Tor hält.'
    },
    // What goes wrong right now, for the panel.
    warning() {
      if (run.phase === 'hall') {
        if (strayed) return 'Zurück zu den Fans! ' + ceil(8 - strayed)
        const { trouble } = run
        if (are('wild').length) return run.mood > spirit.calm ? 'Einer ist wild! Nicht rufen, blocken!' : 'Einer ist wild! Ein Ruf stösst ihn zurück.'
        if (trouble?.kind === 'song') return 'Sie singen! Jetzt nicht rufen.'
        if (offer?.on) return offer.warn
        if (gates.some((g) => g.state === 'closing')) return 'Ein Brandschutztor schliesst!'
        if (run.mood > spirit.high) return 'Zu laut! Lass sie abkühlen.'
        if (run.mood < spirit.low && are('led').length) return 'Sie verlieren das Interesse. Ruf!'
      }
      if (run.phase === 'match' && match && !match.still) {
        if (match.guests.some((g) => g.state === 'aim')) return 'Er schiesst! Stell dich in den Weg!'
        if (match.ball.owner && match.ball.u < -8) return 'Unser Tor ist leer!'
        if (run.clock <= 20) return run.goals === run.away ? 'Unentschieden reicht nicht!' : 'Gleich ist Schluss!'
      }
      return ''
    },
  }
  return self
}
