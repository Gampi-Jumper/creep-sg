import { vigour } from './inventory.js'
import { angleDelta, clamp, heading, vec } from './utils.js'
import { allowed, control, reason, sections, today, zone } from './kontrolle.js'
import { deck as deckOf } from './deck.js'
import { gap } from './streetNavigation.js'
import { offsets, places } from './seats.js'
import { doorAt, doorReady, ends, remaining, stopNames } from './timetable.js'
import { tramway } from './questSites.js'

// The Appenzell line runs towards smaller s, so the rear car has the positive half.
const { side, from, via, to, bore } = tramway
const front = ends[0] + 1.95
// Connects the rules of „Billettkontrolle“ with the timetable, the seats and the infected.
export function tramMission({ player, game, show, tell, chime, random }) {
  let run = null, deck = null, boss = null, open = null, verdict = null, shown = 0
  let dark = 0, strayed = 0, aboard = false, rush = false
  const guests = new Map()
  const train = () => player.trains?.visible[side]
  const riding = () => !!player.ride && !player.ride.transition
  // It waits at the station for the inspector, and at the end until the fight is over.
  function hold(tram) {
    if (!run || !tram) return false
    if (run.phase === 'brief') return tram.stop === from && doorReady(tram) && remaining(tram) < 28
    return run.phase === 'boss' && tram.stop === to
  }
  function seat() {
    deck = deckOf(player.trains.cars(side))
    for (const k of [0, 1]) {
      const free = places.filter(({ s }) => (k ? s < -1 && s > front + 3 : s > 1))
      const taken = []
      for (const p of run.passengers.filter((p) => p.section === k)) {
        // Nobody sits knee to knee, and they are spread over the whole car.
        const options = free.filter((b) => !taken.some((o) => Math.abs(o.s - b.s) < (o.side === b.side ? 1.6 : 0.4)))
        const b = (options.length ? options : free)[Math.floor(random() * (options.length || free.length))]
        taken.push(b)
        const s = b.s + b.dir * 0.02, z = b.side * offsets[random() < 0.6 ? 0 : 1]
        guests.set(p, game.board(deck, s, z, Math.floor(random() * 9), { sit: 1, yaw: deck.facing(s, b.dir), health: 2 }))
      }
    }
    // The last one stands at the empty driver's cab with his back to everybody.
    boss = game.board(deck, front, 0, 5, { yaw: deck.facing(front, -1), health: vigour.sg02, chief: true, tag: 'SG/02' })
    game.aboard = deck
  }
  const standing = () => game.guests.filter((a) => a.health && !a.calm)
  function rouse(p, cooldown) {
    const a = guests.get(p)
    if (a?.calm) game.rouse(a, cooldown)
  }
  function challenge() {
    if (!boss?.calm) return
    open = null
    chime('power')
    game.rouse(boss, 0.5, 1.3)
    show('SG/02', player.lamp ? 'Das Licht geht aus. Er dreht sich um.' : 'Er dreht sich um. F schaltet die Taschenlampe ein.', 4)
  }
  function judge(right, p, head) {
    verdict = { right, head, why: p.flaw ? reason(p.ticket, sections[p.section]) : 'Das Billett war gültig', time: 2.2 }
    shown = p
    open = null
    chime(right ? 'punch' : 'stolen')
  }
  // Whoever the player stands next to and looks at.
  function nearest() {
    if (!run || !riding()) return null
    let best = null, score = Infinity
    const look = (a, who, reach) => {
      const d = gap(a.p, player.p), turn = Math.abs(angleDelta(player.yaw, heading(player.p, a.p)))
      if (d > reach || turn > 0.85 || d + turn > score) return
      score = d + turn
      best = who
    }
    for (const [p, a] of guests) if (a.calm) look(a, p, 1.75)
    if (boss?.calm) look(boss, 'boss', 2.3)
    return best
  }
  // Nobody reads tickets while somebody else is already on his feet.
  const threatened = () => standing().some((a) => gap(a.p, player.p) < 4.5)
  const self = {
    get run() {
      return run
    },
    get deck() {
      return deck
    },
    get strayed() {
      return strayed
    },
    get dark() {
      return dark
    },
    // The card in view: an open ticket, or for a moment the result of the last one.
    get card() {
      const p = open || (verdict && shown)
      if (!p) return null
      if (p === 'boss')
        return { kind: 'Anhänger am Handgelenk', name: 'SG/02', words: '«…»', rows: [['Fahrt', 'Einfach'], ['Rückfahrt', 'Nicht vorgesehen'], ['Geweckt', 'Vor dir']], boss: true }
      const { ticket: t, name, words } = p
      return {
        kind: t.kind, name, words, stamp: t.stamp,
        rows: [['Zone', t.zone], ['Datum', t.date], ['Gültig bis', t.until], ...(sections[p.section].night ? [['Nachtzuschlag', t.night ? 'Bezahlt' : '–']] : [])],
        verdict: open ? null : verdict,
      }
    },
    get rules() {
      const { now, night } = run.plan
      return [['Zone', zone], ['Datum', today], ['Jetzt', now], ['Stempel', 'nötig'], ...(night ? [['Nachtzuschlag', 'nötig']] : [])]
    },
    // Seconds until the stop that ends this section.
    get left() {
      const tram = train()
      if (!tram || !run.checking) return null
      return Math.max(0, (run.phase === 'rear' ? tramway.due[0] : tramway.due[1]) - tram.time)
    },
    get next() {
      return stopNames[run.phase === 'rear' ? via : to]
    },
    // Small signs above the heads nearby.
    get labels() {
      if (!run || !deck || !riding()) return []
      const list = []
      for (const [p, a] of guests) {
        if (!a.calm || gap(a.p, player.p) > 9) continue
        const state = p.state === 'fine' ? 'fine' : p.section !== run.section || !run.checking ? null : p.restless ? 'restless' : 'open'
        if (state) list.push({ at: a.p, state, chosen: p === open || (!open && p === self.chosen) })
      }
      return list
    },
    get chosen() {
      return nearest()
    },
    // For the mini-map: the closest open door of the waiting tram.
    get target() {
      if (run.phase !== 'brief') return null
      const tram = train()
      if (tram?.stop !== from) return tramway.field
      const doors = player.trains.cars(side).flatMap(({ body }, i) => doorAt[i] == null ? [] : [body.localToWorld(vec(doorAt[i], 0, 1.3 * tram.platform))])
      return doors.sort((a, b) => gap(a, player.p) - gap(b, player.p))[0]
    },
    begin() {
      run = control(random)
      deck = boss = open = verdict = null
      dark = strayed = 0
      aboard = false
      guests.clear()
      player.trains.skip(from, side)
      Object.assign(player.trains, { hold, pace: 1 })
      rush = false
      return run
    },
    end() {
      const won = run.phase === 'won'
      player.trains.hold = null
      run = open = verdict = null
      dark = 0
      if (won) {
        rush = true
        return game.settle()
      }
      game.dismiss()
      deck = null
    },
    reset() {
      if (player.trains) Object.assign(player.trains, { hold: null, pace: 1 })
      rush = false
      run = deck = open = verdict = null
      dark = 0
    },
    // Those with a valid ticket ride on until the tram is out of sight.
    idle(dt) {
      if (rush) {
        const { trains } = player, tram = train()
        const fast = player.ride?.run.side === side && tram && tram.stop !== to
        trains.pace = clamp(trains.pace + (fast ? dt : -dt) * 0.6, 1, 2.6)
        if (fast && tram.stop === via) trains.hurry(tram, 5)
        if (!player.ride && trains.pace === 1) rush = false
      }
      if (!deck) return
      if (game.siege) deck = null
      else if (!player.ride && gap(player.p, boss.p) > 70) {
        game.dismiss()
        deck = null
      }
    },
    tick(dt) {
      const tram = train()
      if (verdict && (verdict.time -= dt) <= 0) verdict = null
      if (!tram) {
        if (aboard) run.fail('Du bist ausgestiegen')
        return
      }
      if (!deck) seat()
      if (run.phase === 'brief') {
        if (riding()) {
          aboard = true
          run.start()
          player.trains.hurry(tram)
          chime('gong')
          show('Hinterer Wagen', '«Alle Billette vorweisen, bitte.» Wer keines hat, beisst.', 4)
        } else if (!player.ride && gap(player.p, tramway.field) > 34) run.fail('Du hast das Tram verpasst')
        return
      }
      if (!player.ride) return run.fail('Du bist ausgestiegen')
      // Whoever gets up needs room and pushes the inspector back along the aisle.
      const { distance, local } = player.ride
      const push = standing().reduce((sum, { p: { at } }) => {
        const d = distance - at.s
        return Math.abs(d) < 1.08 ? sum + (Math.sign(d) || 1) * Math.min(1.08 - Math.abs(d), dt * 1.9) : sum
      }, 0)
      if (push && riding()) player.ride.moveTo(player, clamp(distance + push, ends[0] + 1.55, ends.at(-1) - 1.55), local.z * 0.9)
      if (run.phase === 'rear' && tram.stop === via) run.arrive()
      if (tram.stop === via && tram.time > tramway.due[0] + 6) player.trains.hurry(tram)
      if (run.phase === 'front' && tram.stop === to) run.arrive()
      if (run.phase === 'boss' && tram.stop === to) challenge()
      for (const [what, p] of run.tick(dt)) {
        // The right call is an advantage: he is startled and the first blow throws him back.
        if (what === 'caught') {
          rouse(p, 1.1)
          guests.get(p).startled = true
        }
        else if (what === 'wronged') rouse(p, 0.6)
        else if (what === 'slipped') rouse(p, 0.25)
        else if (what === 'restless') guests.get(p).restless = true
        else if (what === 'missed') {
          rouse(p, 0.25)
          chime('stolen')
          tell('Schwarzfahrer übersehen', `${reason(p.ticket, sections[p.section])}. Fehler ${run.errors} von ${allowed}.`, 4)
        } else if (what === 'front') {
          chime('gong')
          game.health = Math.min(100, game.health + 25)
          show('Vorderer Wagen', '«Ab sofort gilt der Nachttarif. Ohne Nachtzuschlag ist jedes Billett ungültig.»', 6)
        } else if (what === 'boss') {
          chime('gong')
          game.health = Math.min(100, game.health + 25)
          show('Noch ein Fahrgast', 'Ganz vorne steht einer und starrt in den leeren Führerstand.', 5)
        }
        if (open === p && p) open = null
      }
      for (const [p, a] of guests) a.restless = a.calm && p.restless
      // The power fails in the Ruckhalde tunnel, but never before the second car.
      const bored = run.phase !== 'rear' && tram.s < bore[0] && tram.s > bore[1]
      if (bored && !dark) {
        chime('power')
        show('Stromausfall', player.lamp ? 'Ausgerechnet im Ruckhaldetunnel.' : 'F schaltet die Taschenlampe ein.', 4)
      }
      // SG/02 takes the light with him until he falls.
      const out = bored || (run.phase === 'boss' && !boss.calm && boss.health > 0)
      dark = clamp(dark + (out ? 2.5 : -1.5) * dt, 0, 1)
      const a = open && (open === 'boss' ? boss : guests.get(open))
      if (open && (!a.calm || gap(a.p, player.p) > 2.5 || threatened())) open = null
      if (run.phase === 'boss' && !boss.health && !standing().length) run.finish()
    },
    prompt() {
      if (run.phase === 'brief') {
        const entry = player.trains.entry
        if (player.ride) return null
        if (entry && entry.distance <= 3.85 && doorReady(entry.run)) return { line: 'Tram ohne Fahrer', info: 'Es wartet. Das ist noch nie passiert.', verb: 'Einsteigen' }
        return { line: 'Tram ohne Fahrer', info: train()?.stop === from ? 'Geh zu einer offenen Tür' : 'Fährt gleich ein' }
      }
      if (!riding()) return null
      if (threatened()) return { line: 'Schwarzfahrer', info: 'Klick schlägt zu, rechts blocken' }
      if (open) return open === 'boss' ? { line: 'SG/02', info: 'Derselbe Anhänger wie deiner', verb: 'Ansprechen' } : { line: 'Billett', info: 'Klick: Schwarzfahrer!', verb: 'Gültig' }
      const p = nearest()
      if (!p) return null
      if (p === 'boss') return run.phase === 'boss' ? { line: 'Letzter Fahrgast', info: 'Er reagiert nicht', verb: 'Billett verlangen' } : { line: 'Fahrgast', info: 'Zuerst alle anderen kontrollieren' }
      if (p.state === 'fine') return { line: p.name, info: 'Billett in Ordnung' }
      if (p.section !== run.section) return { line: 'Fahrgast', info: 'Zuerst den hinteren Wagen' }
      return { line: 'Fahrgast', info: p.restless ? 'Er zuckt schon!' : 'Noch nicht kontrolliert', verb: 'Billett verlangen' }
    },
    // Returns false while the key still belongs to the tram doors.
    action() {
      if (run.phase === 'brief') return false
      if (!riding() || threatened()) return true
      if (open === 'boss') challenge()
      else if (open) {
        const p = open, right = run.approve(p)
        if (right != null) judge(right, p, right ? 'In Ordnung' : 'Das war ein Schwarzfahrer!')
      } else {
        const p = nearest()
        if (p === 'boss' ? run.phase === 'boss' : p && p.state === 'seated' && p.section === run.section && run.checking) {
          open = p
          verdict = null
          chime('ticket')
        }
      }
      return true
    },
    // A click with an open ticket. Returns true when it was used up.
    accuse() {
      if (!run || !open) return false
      if (open === 'boss') {
        challenge()
        return true
      }
      const p = open, right = run.accuse(p)
      if (right != null) judge(right, p, right ? 'Erwischt!' : '«Frechheit!»')
      return true
    },
    objective() {
      if (run.phase === 'brief') return player.trains.visible[side]?.stop === from ? 'Steig in das wartende Tram ein.' : 'Warte am Perron auf das Tram.'
      if (standing().length) return 'Wehre dich! Im Gang kommen sie nur hintereinander.'
      if (run.phase === 'boss') return boss?.calm ? 'Kontrolliere den letzten Fahrgast ganz vorne.' : 'Besiege SG/02.'
      if (open) return 'Vergleiche das Billett mit den Regeln oben.'
      return (run.phase === 'rear' ? 'Kontrolliere alle im hinteren Wagen' : 'Kontrolliere alle im vorderen Wagen') + ` vor ${self.next}.`
    },
  }
  return self
}
