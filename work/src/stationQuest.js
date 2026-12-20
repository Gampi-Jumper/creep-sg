import { gap } from './streetNavigation.js'
import { local, world } from './hub.js'
import { allowed, connection, load, tuning } from './anschluss.js'
import { gentle, trolley } from './trolley.js'
import { mouths } from './underNavigation.js'
import { depot } from './questSites.js'

// Connects the rules of „Anschluss verpasst“ with the trolley, the train and the infected.
export function stationMission({ player, game, sound, show, tell, chime, random }) {
  const cart = trolley((body, x, y, z) => player.settle(body, x, y, z))
  // A train is away, coming, ready or leaving. offset runs along the platform.
  const train = { state: 'away', track: 1, offset: 0, time: 0, loaded: false }
  let run = null, strayed = 0, clunk = 0, hits = 0
  const door = () => depot.tracks[run.track]?.doors[run.sector]
  const home = () => cart.place({ ...depot.cart, y: player.land?.ground(depot.cart.x, depot.cart.z) ?? 0 })
  home()
  player.cart = cart
  // The trolley and the train are solid. Both move, so the city does not know them.
  player.barrier = (p, body) => {
    if (body !== cart && !cart.held && !train.loaded && Math.abs(p.y - cart.p.y) < 1) {
      const x = p.x - cart.p.x, z = p.z - cart.p.z, d = Math.hypot(x, z)
      if (d < 0.82 && d > 0.001) {
        p.x += (x / d) * (0.82 - d)
        p.z += (z / d) * (0.82 - d)
      }
    }
    if (train.state === 'away' || p.y < 18.5 || p.x > -300) return
    const { rail, doors } = depot.tracks[train.track]
    const { u, v } = local(p.x, p.z), from = doors.D.u + train.offset - 10, side = 1.85
    if (u < from || u > from + 57 || Math.abs(v - rail) > side) return
    const q = world(u, rail + (v < rail ? -side : side))
    p.x = q.x
    p.z = q.z
  }
  game.letGo = () => {
    cart.release()
    game.busy = false
  }
  function arrive(track) {
    Object.assign(train, { state: 'coming', track, offset: 190, time: 0, loaded: false })
  }
  function leave() {
    if (train.state === 'away' || train.state === 'leaving') return
    train.state = 'leaving'
    train.time = 0
    chime('whistle')
  }
  function drive(dt) {
    if (train.state === 'away') return
    const was = train.offset
    train.time += dt
    if (train.state === 'coming') {
      const k = Math.max(0, 1 - train.time / 8)
      train.offset = 190 * k * k
      if (!k) train.state = 'ready'
    } else if (train.state === 'leaving') {
      train.offset = -0.75 * Math.max(0, train.time - 1.8) ** 2
      if (train.time > 17) {
        train.state = 'away'
        if (train.loaded) home()
        train.loaded = false
      }
    }
    const { u, v } = local(player.p.x, player.p.z), { rail, doors } = depot.tracks[train.track]
    const from = doors.D.u + train.offset - 9, d = Math.hypot(Math.max(from - u, u - from - 55, 0), v - rail)
    const speed = dt ? Math.abs(train.offset - was) / dt : 0
    sound.train?.(train.state === 'away' ? 0 : Math.max(0, 1 - d / 70) * (0.12 + Math.min(0.88, speed / 14)) * (player.tunnel ? 0.5 : 1))
  }
  const under = () => player.tunnel || null
  function places() {
    if (under()) return mouths(under()).map((m) => m.in)
    return run.phase === 'plaza' ? depot.plaza : depot.tracks[run.track]?.spawns || depot.plaza
  }
  // Out of sight and not at the other end of the station.
  function hideout() {
    const list = places().map((p) => ({ p, d: gap(p, player.p) })).filter(({ d }) => d > 8)
    const near = list.filter(({ d }) => d < 34)
    const hidden = near.filter(({ p, d }) => d > 20 || !game.visible({ p: player.p.clone().set(p.x, player.p.y, p.z), tunnel: under() }))
    const from = hidden.length ? hidden : near.length ? near : list
    return from[Math.floor(random() * from.length)]?.p
  }
  function send() {
    const place = hideout()
    const a = place && game.summon(place, Math.floor(random() * 9), under())
    if (!a) return
    a.health = random() < tuning.weak ? 1 : 2
    a.grabs = random() < tuning.greedy
  }
  function lose(why) {
    self.stolen = why === 'stolen'
    chime(self.stolen ? 'stolen' : 'crash')
    run.drop(why === 'stolen' ? 'Die Infizierten haben zu viele Koffer' : undefined)
    if (run.over) return
    tell(
      why === 'stolen' ? 'Koffer geklaut' : 'Koffer verloren',
      `Noch ${run.cases} auf dem Wagen.` + (run.lost === allowed ? ' Keiner darf mehr fehlen!' : ''),
      3,
    )
  }
  // The trolley against everybody in its way.
  function ram(dt) {
    const x = Math.sin(cart.heading), z = -Math.cos(cart.heading)
    for (const a of game.guests) {
      if (!a.health || a.tunnel !== cart.tunnel || Math.abs(a.p.y - cart.p.y) > 1.3) continue
      const dx = a.p.x - cart.p.x, dz = a.p.z - cart.p.z, d = Math.hypot(dx, dz)
      if (d > 1.02 || d < 0.001) continue
      const ahead = ((dx * x + dz * z) / d) * Math.sign(cart.speed || 1)
      const speed = Math.abs(cart.speed)
      if (ahead > 0.3 && speed > 2.2 && !(a.stagger > 0)) {
        game.knock(a, speed > 2.85 ? 2 : 1)
        game.shove(a, dx / d * 0.5, dz / d * 0.5)
        cart.speed *= 0.55
        cart.bump(0.42)
        chime('ram')
      } else if (ahead > 0.3 && speed > 0.45) cart.speed *= Math.exp(-dt * 7)
      game.shove(a, (dx / d) * (1.02 - d), (dz / d) * (1.02 - d))
    }
  }
  function thieves() {
    for (const a of game.guests) {
      if (!a.health) continue
      if (a.chew > 1.7) {
        a.lure = null
        a.chew = 0
        a.grabs = false
        lose('stolen')
        if (run.over) return
      }
      const free = a.grabs && !cart.held && a.tunnel === cart.tunnel && gap(a.p, cart.p) < 22
      if (!free) {
        a.lure = null
        continue
      }
      const d = gap(a.p, cart.p) || 1
      // They reach for the load from the side they come from.
      a.lure = Object.assign(cart.p.clone().lerp(a.p, 1.12 / d), { face: cart.p })
    }
  }
  function search() {
    for (const a of game.guests) {
      if (!a.health) continue
      const d = gap(a.p, player.p)
      const lost = d > 40 || (a.age > 13 && d > 9 && !a.lure) || a.age > 40 || (a.age > 9 && a.tunnel !== under())
      const place = lost && hideout()
      if (place) game.bring(a, place, under())
    }
  }
  const self = {
    cart,
    train,
    stolen: false,
    get run() {
      return run
    },
    get strayed() {
      return strayed
    },
    get thief() {
      return !cart.held && game.guests.some((a) => a.health && a.lure && a.chew > 0)
    },
    get hasty() {
      return cart.held && cart.shake > 0.45 && Math.abs(cart.speed) > gentle
    },
    // Lit arrows on the floor show the way, as long as the trolley is moving.
    get way() {
      if (!run || run.over) return null
      return run.phase === 'brief' || run.phase === 'plaza' || run.phase === 'hall'
        ? { key: 0, points: depot.way, deep: depot.deep }
        : { key: run.track, points: depot.tracks[run.track].way, deep: depot.tracks[run.track].deep }
    },
    // For the mini-map: the trolley if it stands somewhere, else the carriage.
    get target() {
      if (!run) return null
      return cart.held ? self.door : cart.p
    },
    get door() {
      return run && (run.phase === 'changed' || run.phase === 'platform') ? door() : null
    },
    begin() {
      run = connection(random)
      strayed = 0
      hits = game.hits
      train.state = 'away'
      train.loaded = false
      home()
      return run
    },
    // Cleans up after the mission, whichever way it went.
    end() {
      game.letGo()
      const won = run?.phase === 'won'
      train.loaded = won
      leave()
      if (!won) home()
      run = null
    },
    reset() {
      run = null
      game.busy = false
      train.state = 'away'
      train.loaded = false
      home()
    },
    idle(dt) {
      drive(dt)
      sound.roll?.(0)
    },
    tick(dt) {
      drive(dt)
      game.busy = cart.held
      if (!cart.held) cart.roll(dt)
      else if (player.ride || player.school || player.mall || player.church || player.bore) game.letGo()
      if (run.phase !== 'brief') ram(dt)
      // Whoever is hit at the bar jerks the whole load.
      if (game.hits > hits && cart.held) cart.bump(0.55)
      hits = game.hits
      for (const event of cart.events.splice(0)) {
        if (event === 'drop') lose()
        else if (event === 'crash') chime('bang')
      }
      if (run.over) return
      // Every step of the stairs is heard.
      if (cart.tunnel && cart.stairs && cart.travelled - clunk > 0.31) {
        clunk = cart.travelled
        chime('clunk')
      }
      if (cart.travelled < clunk) clunk = cart.travelled
      sound.roll?.(Math.min(1, Math.abs(cart.speed) / 3.1), cart.stairs)
      if (run.phase === 'plaza' && cart.tunnel) run.enter()
      const { v } = local(cart.p.x, cart.p.z)
      if (run.phase === 'hall' && cart.tunnel && v < -8 && run.change()) {
        arrive(run.track)
        chime('gong')
        show('Gleisänderung', `«Neu Gleis ${run.track}. Wir danken für Ihr Verständnis.»`, 5)
      }
      if (run.phase === 'changed' && !cart.tunnel && run.arrive()) {
        chime('gong')
        show(
          'Sektor D',
          '«Der Zug verkehrt in umgekehrter Reihenfolge, Gepäck ganz vorne.' + (run.early ? ' Er fährt pünktlich, also zu früh.»' : '»'),
          5,
        )
      }
      strayed = run.phase !== 'brief' && (gap(player.p, cart.p) > 24 || player.ride || player.school || player.mall || player.church || player.bore) ? strayed + dt : 0
      if (run.phase === 'brief' && gap(player.p, depot.cart) > 34) run.fail('Du hast das Gepäck stehen lassen')
      if (strayed > 6) run.fail('Du hast das Gepäck im Stich gelassen')
      thieves()
      search()
      const noise = cart.held ? (cart.speed / 3.1) ** 2 : 0
      for (const event of run.tick(dt, game.guests.filter((a) => a.health).length, Math.min(1, noise))) {
        if (event === 'foe') send()
        else if (event === 'left60') say('minute', '«Der Sonderzug fährt in einer Minute. Bitte beeilen Sie sich höflich.»')
        else if (event === 'left30') say('seconds', '«Noch dreissig Sekunden. Bissverletzungen berechtigen nicht zur Rückerstattung.»')
        else if (event === 'left10') chime('whistle')
      }
    },
    prompt() {
      const d = gap(player.p, cart.p), same = (player.tunnel || null) === cart.tunnel || Math.abs(player.p.y - cart.p.y) < 1.4
      if (run.phase === 'brief')
        return d < 2.1 ? { line: 'Gepäckwagen', info: load + ' Koffer für Gleis 4', verb: 'Bremse lösen' } : null
      if (!cart.held) return d < 2.2 && same ? { line: 'Gepäckwagen', info: run.cases + ' Koffer', verb: 'Schieben' } : null
      if (cart.grade > 0.1) return { line: 'Treppe', info: 'W halten und schnell tippen', verb: 'Hochstemmen' }
      if (cart.grade < -0.1) return { line: 'Treppe', info: self.hasty ? 'Zu schnell! Mit S bremsen' : 'Mit S bremsen' }
      if (atDoor()) return { line: 'Gepäckabteil', info: run.cases + ' Koffer', verb: 'Einladen' }
      const foe = game.guests.some((a) => a.health && gap(a.p, player.p) < 7 && Math.abs(a.p.y - player.p.y) < 3)
      return foe || run.phase === 'plaza' ? { line: 'Gepäckwagen', info: 'Klick lässt los und schlägt zu' } : null
    },
    // Returns true when the mission is won with this key press.
    action() {
      if (run.phase !== 'brief' && cart.held) {
        if (cart.grade > 0.1) {
          cart.heave()
          chime('heave')
        } else if (atDoor() && run.finish()) return true
        return false
      }
      const d = gap(player.p, cart.p)
      if (d > 2.2 || Math.abs(player.p.y - cart.p.y) > 1.4) return false
      if (run.phase === 'brief') {
        run.start()
        chime('gong')
        show('Gleis 4', '«Der Sonderzug fährt in drei Minuten. Er wartet nicht. Er hat noch nie gewartet.»', 5)
      }
      cart.grab(player)
      game.busy = true
      game.hold(false)
      return false
    },
    objective() {
      if (run.phase === 'brief') return 'Geh zum Gepäckwagen und löse mit E die Bremse.'
      if (!cart.held) return 'Wehre die Infizierten ab und hol den Wagen mit E zurück.'
      if (cart.grade > 0.1) return 'Halte W und tippe schnell E, sonst rollt der Wagen zurück.'
      if (run.phase === 'plaza') return 'Schiebe den Wagen in die Halle und langsam die Treppe hinunter.'
      if (run.phase === 'hall') return 'Durch die Unterführung zu Gleis 4. Folge den Pfeilen am Boden.'
      if (run.phase === 'changed') return `Neu Gleis ${run.track}! ` + depot.tracks[run.track].hint
      return 'Den Perron entlang zu Sektor D. Dort steht das Gepäckabteil offen.'
    },
  }
  function atDoor() {
    return run.phase === 'platform' && train.state === 'ready' && gap(cart.p, door()) < 2.3 && Math.abs(cart.speed) < 1.9
  }
  function say(clip, text) {
    chime('gong')
    tell('Durchsage', text, 5.5, clip)
  }
  return self
}
