import { gap } from './streetNavigation.js'
import { angleDelta, heading } from './utils.js'
import { bratwurst, waves, relief } from './bratwurst.js'
import { boosts, consume, goods, jams, stock, useless } from './vending.js'
import { satchel } from './satchel.js'
import { depot, grill, machines, tramway } from './questSites.js'
import { stationMission } from './stationQuest.js'
import { tramMission } from './tramQuest.js'
import { field as classField, reward as square, schoolMission } from './schoolQuest.js'
import { field as massField, massMission, reward as censerSpot } from './massQuest.js'
import { entrance as southDoor, fanMission, field as fanField, reward as hornSpot } from './fanQuest.js'
import { extraBus } from './extraBus.js'

export const medalNames = ['', 'Bronze', 'Silber', 'Gold']
const prize = [0, 5, 10, 20]
const outside = (p) => p.story.phase === 'explore' && !p.school && !p.mall && !p.church && !p.tunnel && !p.bore && !p.ride && !p.coach
const front = (m, d = 0.95) => ({ x: m.x + Math.sin(m.yaw) * d, z: m.z + Math.cos(m.yaw) * d })
// Seconds until something is eaten. Both hands are busy for so long.
export const bite = 1
const clean = (n, max) => (Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : 0)

// The thread through the city: missions, what they pay, and where it is spent.
export function quest({ player, bag, game, sound, random = Math.random }) {
  const q = {
    coins: 0,
    medals: {},
    boosts: Object.fromEntries(Object.keys(boosts).map((key) => [key, 0])),
    food: satchel(),
    // What is being eaten right now: { id, i, left }.
    meal: null,
    run: null,
    shop: null,
    note: null,
    broadcast: null,
    banner: null,
    strayed: 0,
    get objective() {
      if (q.run?.kind === 'train') return ['Anschluss verpasst', station.objective()]
      if (q.run?.kind === 'tram') return ['Billettkontrolle', tram.objective()]
      if (q.run?.kind === 'school') return ['Ruhe im Schulzimmer!', school.objective()]
      if (q.run?.kind === 'mass') return ['Ruhe bitte!', mass.objective()]
      if (q.run?.kind === 'fans') return ['Fanmarsch', fans.objective()]
      if (q.run) return ['Bratwurst-Alarm', step(q.run)]
      if (upcoming() === 'mass')
        return q.medals.school
          ? ['Wer spielt da Orgel?', 'Am Klosterplatz hat der Gottesdienst begonnen. Der Mesmer kennt dich.']
          : ['Wo sind alle hin?', player.church ? 'Du kommst zu spät zur Messe. Das Leuchtfeld liegt gleich hinter dem Portal.' : 'In der Kathedrale spielt jemand Orgel. Das Nordportal steht offen.']
      if (!q.medals.grill)
        return ['Was ist mit St. Gallen passiert?', 'Suche nach Lebenszeichen. Über dem Marktplatz steigt Rauch auf.']
      if (!q.medals.train)
        return ['Wer ist am Funkgerät?', 'Die Stimme kennt deine Nummer. Am Hauptbahnhof läuft noch eine Durchsage.']
      if (!q.medals.tram)
        return ['Wohin fuhr der Sonderzug?', 'Am Bahnhof AB fährt ein Tram ohne Fahrer. Aber es sitzen Leute drin.']
      if (!q.medals.school)
        return ['Was hast du in der Schule noch offen?', player.school ? 'In der Aula im Erdgeschoss kratzt Kreide über eine Tafel. Das Leuchtfeld liegt rechts neben der Tür.' : 'SG/02 trug einen Schulausweis der GBS beim Riethüsli. In der Aula brennt noch Licht.']
      if (!q.medals.fans)
        return ['Wo ist SG/03?', player.coach
          ? 'Der Extrabus fährt zur Shopping Arena. Am Steuer sitzt niemand.'
          : fans.resumes
            ? 'Beim Sektor D des Stadions warten deine Fans. Dort geht es weiter.'
            : player.mall
              ? 'Er spricht aus allen Lautsprechern. Im FCSG Fanshop am westlichen Ende liegt ein Megafon.'
              : close()
                ? 'In der Shopping Arena läuft seine Durchsage. Der Südeingang ist offen.'
                : 'Vor der GBS brennt plötzlich Licht in einem Extrabus. Er bringt Matchbesucher zur Shopping Arena.']
      return ['Was liegt in der Krypta?', 'SG/03 hat dich jede Nacht zurückgetragen. An der Krypta hängt ein neues Schloss. Erkunde die Stadt, bis er es öffnet.']
    },
    // Where the current task takes place. The mini-map points there.
    get target() {
      if (player.story.phase !== 'explore') return null
      if (!q.run) {
        const kind = upcoming(), [, field] = missions.find(([k]) => k === kind) || []
        if (kind === 'fans') return player.coach ? null : player.mall || close() ? fans.target : bus.stop
        return kind === 'school' ? school.target : kind === 'mass' ? mass.target : field || null
      }
      if (q.run.kind === 'mass') return mass.target
      if (q.run.kind === 'train') return station.target
      if (q.run.kind === 'tram') return tram.target
      if (q.run.kind === 'school') return school.target
      if (q.run.kind === 'fans') return fans.target
      return grill
    },
    get danger() {
      return !!game.threat || !!q.run
    },
    // For the map: which machines have nothing left.
    get bare() {
      return machines.filter((m, i) => sold[i] && stock(i).every((item, cell) => !item || !left(i, cell, item.n)))
    },
    get atGrill() {
      return nearGrill()
    },
    get thief() {
      return game.guests.some((a) => a.health && a.lure && a.chew > 0)
    },
    get station() {
      return station
    },
    get tram() {
      return tram
    },
    get school() {
      return school
    },
    get mass() {
      return mass
    },
    get fans() {
      return fans
    },
    get bus() {
      return bus
    },
    // A scene or a journey in which the player can only watch.
    get locked() {
      return !!(mass.locked || fans.locked || bus.locked)
    },
    // How black the picture is while somebody is taken somewhere else.
    get veil() {
      return Math.max(fans.veil, bus.veil)
    },
    prompt, action, shelf, buy, eat, tick, load, save,
  }
  // One instruction at a time, always the next thing to do.
  function step(run) {
    if (run.phase === 'brief') return 'Geh zum Grill und feuere ihn mit E an.'
    if (run.phase === 'pause') return 'Kurz durchatmen. Gleich kommt die nächste Welle.'
    const s = run.next
    if (!s)
      return run.sausages.some((x) => x.state === 'raw')
        ? 'Die nächste Wurst kommt gleich auf den Grill.'
        : 'Alle Würste sind weg. Besiege die restlichen Infizierten.'
    if (s.heat < run.plan.golden) return 'Warte auf die goldene Anzeige über der Wurst. Wehre solange die Infizierten ab.'
    return s.side ? 'Zweite Seite golden! Am Grill mit E servieren.' : 'Erste Seite golden! Am Grill mit E wenden.'
  }
  // A field starts its mission once per visit, not again while standing in it.
  const armed = { mass: true, grill: true, train: true, tram: true, school: true, fans: true }
  const missions = [['mass', massField], ['grill', grill.field], ['train', depot.field], ['tram', tramway.field], ['school', classField], ['fans', fanField]]
  // The cathedral comes first. Games from before it was built go on where they were
  // and find it again once everything else is done.
  const upcoming = () => (missions.find(([kind]) => !q.medals[kind] && (kind !== 'mass' || !q.medals.grill) && (kind !== 'fans' || q.medals.mass)) || missions.find(([kind]) => !q.medals[kind]) || [])[0]
  // From here the arena is a walk away, from anywhere else the bus is the better way.
  const close = () => gap(player.p, southDoor) < 600
  let before = 100, hits = 0
  let lures = []
  // The machine that holds an article back: { m, cell, id }.
  let stuck = null
  // Articles sold so far, by machine and compartment.
  let sold = {}
  const queue = []
  const chime = (kind) => sound.chime?.(kind)

  function tell(title, text, time = 6, clip) {
    // Keep the subtitle on screen even when a coin or snack is picked up.
    if (clip) q.broadcast = { title, text, time, duration: time, clip }
    else q.note = { title, text, time }
  }
  function show(title, text, time = 4) {
    q.banner = { title, text, time }
  }
  const station = stationMission({ player, game, sound, show, tell, chime, random })
  const tram = tramMission({ player, game, show, tell, chime, random })
  // The class waits for somebody who comes from SG/02, until he has passed.
  const school = schoolMission({ player, game, sound, show, tell, chime, random, open: () => !!q.medals.tram && !q.medals.school })
  const cry = (mood, near) => sound.groan?.({ near, pan: 0, behind: false, hidden: false, mood, kind: 3 })
  const mass = massMission({ player, game, show, tell, chime, cry, random, open: () => !q.medals.mass, done: () => !!q.medals.mass })
  // The fans wait in the Shopping Arena for somebody who has seen the plan of the capsules.
  const fans = fanMission({ player, game, sound, show, tell, chime, random, open: () => !!q.medals.school && !q.medals.fans })
  const bus = extraBus({ player, game, tell, chime, random, open: () => !!q.medals.school, first: () => !q.medals.fans })
  game.onRelease = () => q.run?.kind === 'fans' && fans.release()
  game.onStrike = () => !!mass.run || !!player.coach || bus.locked || (q.run?.kind === 'tram' && tram.accuse()) || (q.run?.kind === 'fans' && fans.strike())
  function start(kind) {
    armed[kind] = false
    if (kind !== 'mass' && !bag.armed && !['bat', 'hammer', 'ruler', 'tongs', 'case', 'censer', 'horn'].some((id) => bag.select(id))) {
      tell('Du brauchst eine Waffe', 'Der Baseballschläger liegt vor deiner Kapsel am Klosterplatz.')
      return
    }
    // Re-entering a mission must not lose its predecessor's story.
    if (q.broadcast) {
      const { title, text, duration, clip } = q.broadcast
      queue.unshift([title, text, duration, clip])
      q.broadcast = null
    }
    q.shop = null
    q.strayed = 0
    before = game.health
    hits = game.hits
    if (kind === 'train') {
      q.run = station.begin()
      game.besiege(true)
      chime('start')
      show('Anschluss verpasst', 'Acht Koffer müssen auf den letzten Zug.', 5)
      return
    }
    if (kind === 'tram') {
      game.besiege(true)
      q.run = tram.begin()
      chime('start')
      show('Billettkontrolle', 'Wer ein gültiges Billett hat, bleibt friedlich sitzen. Die anderen beissen.', 6)
      return
    }
    if (kind === 'mass') {
      q.run = mass.begin()
      chime('start')
      q.banner = null
      q.note = null
      return
    }
    if (kind === 'school') {
      q.run = school.begin()
      chime('start')
      show('Ruhe im Schulzimmer!', 'Vorn steht ein Lehrer und schreibt. Der Kurs läuft seit drei Wochen.', 5)
      return
    }
    if (kind === 'fans') {
      q.run = fans.begin()
      chime('start')
      return
    }
    q.run = bratwurst()
    game.besiege()
    lures = [0, 1, 2, 3, 4, 5].flatMap((i) => {
      const a = (i * Math.PI) / 3 + grill.yaw
      const p = game.stand?.({ x: grill.x + Math.sin(a) * 1.75, z: grill.z + Math.cos(a) * 1.75 })
      return p && gap(p, grill) < 2.6 ? [Object.assign(p, { face: grill })] : []
    })
    chime('start')
    show('Bratwurst-Alarm', 'Der Duft lockt die Infizierten an. Rette die Würste!', 5)
  }
  function finish() {
    const { run } = q
    q.run = null
    if (run.kind === 'tram') return alight(run)
    if (run.kind === 'school') return dismissed(run)
    if (run.kind === 'mass') return ended(run)
    if (run.kind === 'fans') return whistled(run)
    game.dismiss()
    if (run.kind === 'train') return depart(run)
    if (run.phase === 'lost') {
      game.health = Math.max(50, before)
      chime('fail')
      show('Verkohlt', run.reason + '. Verlasse das Leuchtfeld und tritt wieder hinein, um es nochmals zu versuchen.', 7)
      return
    }
    if (!honour('grill', run, `${run.served} Würste serviert, ${run.lost} verloren.`)) return
    bag.drop('tongs', grill.reward)
    tell('Neue Waffe', 'Neben dem Grill liegt eine Grillzange.', 7)
    queue.push(
      ['Funkgerät am Grill', '«… krrz … SG-01? Du bist wach? Das kann nicht sein.»', 7, 'awake'],
      ['Funkgerät am Grill', '«Hör zu. Du bist nicht allein aus einer Kapsel gekommen. Sprich mit nieman… krrz …»', 8, 'alone'],
      ['Selectod-Automaten', 'In der Stadt stehen Automaten, die noch Strom haben. Auf der Stadtkarte siehst du jene, die du schon entdeckt hast.', 9],
    )
  }
  // Returns true for the first medal of a mission.
  function honour(kind, run, text) {
    const medal = run.medal(game.hits - hits), old = q.medals[kind] || 0
    // A better medal pays the difference, so the same one cannot be sold twice.
    const reward = Math.max(0, prize[medal] - prize[old])
    q.medals[kind] = Math.max(medal, old)
    q.coins += reward
    chime('won')
    show(medalNames[medal] + '!', text + (reward ? ` ${reward} Franken verdient.` : ''), 7)
    return !old
  }
  function depart(run) {
    q.broadcast = null
    station.end()
    if (run.phase === 'lost') {
      game.health = Math.max(50, before)
      chime('fail')
      show('Anschluss verpasst', run.reason + '. Tritt wieder ins Leuchtfeld, um es nochmals zu versuchen.', 7)
      // Nobody has to walk back through the whole station.
      player.reset(depot.retry)
      return
    }
    if (!honour('train', run, `${run.cases} Koffer verladen, ${run.lost} verloren.`)) return
    q.found = run.track
    bag.drop('case', suitcase())
    tell('Neue Waffe', 'Ein Koffer ist beim Einladen aufgesprungen. Er liegt auf dem Perron.', 7)
    queue.push(
      ['Im Koffer', 'Kleider in deiner Grösse. Am Griff hängt ein Anhänger: «SG/01, Rückfahrt nicht vorgesehen.»', 8],
      ['Funkgerät im Zug', '«… krrz … Hast du das gerade selbst eingeladen? Das war dein eigenes Gepäck.»', 7, 'luggage'],
      ['Funkgerät im Zug', '«Der Zug fährt ohne Lokführer. Wohin, das weiss nur, wer die Kapseln gebaut h… krrz …»', 8, 'driver'],
    )
  }
  function alight(run) {
    tram.end()
    if (run.phase === 'lost') {
      game.health = Math.max(50, before)
      chime('fail')
      show('Kontrolle gescheitert', run.reason + '. Tritt wieder ins Leuchtfeld, um es nochmals zu versuchen.', 7)
      player.reset(tramway.retry)
      return
    }
    if (!honour('tram', run, `Alle Billette kontrolliert, ${run.errors} Fehler.`)) return
    bag.drop('hammer', tramway.reward)
    tell('Neue Waffe', 'In Riethüsli liegt ein Nothammer auf dem Perron, ein paar Schritte hinter der vordersten Tür. Jemand hat ihn an einen Akku angeschlossen.', 8)
    queue.push(
      ['Am Handgelenk', 'Ein Anhänger: «SG/02». Derselbe Verschluss und dieselbe Schrift wie bei dir.', 8],
      ['Funkgerät im Führerstand', '«… krrz … SG-02 fährt seit Wochen im Kreis. Er wollte nur nach Hause.»', 8, 'circle'],
      ['Funkgerät im Führerstand', '«Er war der Erste aus den Kapseln. Nach ihm wurden alle krank. Nur du ni… krrz …»', 9, 'first'],
      ['In seiner Tasche', 'Ein Schulausweis der GBS, gleich hier beim Riethüsli. Auf der Rückseite steht deine Nummer.', 8],
      ['Funkgerät im Führerstand', '«Geh nicht in diese Schule. Du hast dort noch etwas offen.»', 8, 'school'],
    )
  }
  function dismissed(run) {
    school.end()
    if (run.phase === 'lost') {
      game.health = Math.max(50, before)
      chime('fail')
      show('Nachsitzen!', run.reason + '. Tritt in der Aula rechts neben der Tür wieder ins Leuchtfeld, ' + (school.resumes ? 'zwei Folien liegen noch auf dem Projektor.' : 'um es nochmals zu versuchen.'), 7)
      return
    }
    if (!honour('school', run, `Bauplan komplett, ${run.errors} ${run.errors === 1 ? 'Eintrag' : 'Einträge'}.`)) return
    bag.drop('ruler', square)
    tell('Neue Waffe', 'Neben dem Projektor liegt der Massstab des Lehrers.', 7)
    queue.push(
      ['Auf der Leinwand', 'Drei Kapseln: SG/01, SG/02, SG/03. Eine Abschlussarbeit der GBS. Note 5,5.', 9],
      ['Unten rechts', 'Da steht deine eigene Unterschrift. Das Datum ist von gestern. Gestern lagst du noch in der Kapsel.', 10],
      ['Funkgerät im Lehrerpult', '«… krrz … Jetzt hast du es gesehen. Wir waren drei. Ich bin der Dritte.»', 9, 'third'],
      ['Funkgerät im Lehrerpult', '«Frag nicht, wer die Kapseln gebaut hat, SG-01. Frag, wer sie von aussen geschloss… krrz …»', 10, 'sealed'],
    )
  }
  function ended(run) {
    mass.end()
    if (run.phase === 'lost') {
      game.health = Math.max(50, before)
      chime('fail')
      show('Hausverbot bis nächsten Sonntag', run.reason + '. Tritt hinter dem Portal wieder ins Leuchtfeld, um es nochmals zu versuchen.', 7)
      return
    }
    if (!honour('mass', run, 'Fünf Prüfungen. Deine eigene Trauerfeier ist vorbei.')) return
    bag.drop('censer', censerSpot)
    tell('Weihrauchfass', 'Unter der Kuppel liegt ein Weihrauchfass. Mit E aufheben. Sein Rauch bremst die Infizierten.', 8)
    queue.push(
      ['Vor der Krypta', 'Ein neues Schloss an der alten Tür. Darunter dringt kaltes, blaues Licht hervor. Dasselbe Licht wie in deiner Kapsel.', 9],
      ['Durch das Portal', 'Draussen riecht es nach Bratwurst. Über dem Marktplatz steigt Rauch auf.', 7],
    )
  }
  function whistled(run) {
    q.broadcast = null
    fans.end()
    if (run.phase === 'lost') {
      game.health = Math.max(50, before)
      chime('fail')
      show('Abgepfiffen', run.reason + '. ' + (fans.resumes ? 'Beim Sektor D geht es weiter, deine Fans warten drinnen.' : 'Tritt im Fanshop wieder ins Leuchtfeld, um es nochmals zu versuchen.'), 7)
      return
    }
    if (!honour('fans', run, `${run.fans} Fans ins Stadion geführt, den Capo besiegt.`)) return
    bag.drop('horn', hornSpot)
    tell('Neue Waffe', 'Für das Tor hast du beide Hände gebraucht. Das Megafon liegt hinter dir am Boden.', 8)
    queue.push(
      ['Lautsprecher im Tunnel', '«… krrz … Ja. Ich habe sie geschlossen. Jedes Mal.»', 7, 'closed'],
      ['Lautsprecher im Tunnel', '«Komm in die Krypta, SG-01. Diesmal schliesst du sie selb… krrz …»', 7, 'crypt'],
      ['Extrabus', 'Vor dem Südeingang der Shopping Arena wartet der Extrabus zurück zur GBS.', 8],
    )
  }
  const suitcase = () => {
    const { x, z } = depot.tracks[q.found].doors.D, { x: ax, z: az } = depot.tracks[q.found].doors.A
    const d = Math.hypot(ax - x, az - z)
    return { x: x + ((ax - x) / d) * 2.6, z: z + ((az - z) / d) * 2.6, yaw: 0.9 }
  }
  function send(hungry) {
    const options = grill.spawns.filter((s) => gap(s, player.p) > 11)
    const place = (options.length ? options : grill.spawns)[Math.floor(random() * (options.length || grill.spawns.length))]
    const a = game.summon(place, Math.floor(random() * 9))
    if (!a || !hungry || !lures.length) return
    // Half starved: easily distracted by the grill, and weaker.
    a.lure = lures[Math.floor(random() * lures.length)]
    a.health = 2
  }
  function mission(dt) {
    const { run } = q
    if (run.kind === 'train') {
      station.tick(dt)
      q.strayed = station.strayed
      if (run.over) finish()
      return
    }
    if (run.kind === 'tram') {
      tram.tick(dt)
      if (run.over) finish()
      return
    }
    if (run.kind === 'school') {
      school.tick(dt)
      if (run.over) finish()
      return
    }
    if (run.kind === 'mass' || run.kind === 'fans') {
      q[run.kind].tick(dt)
      // A last blow inside of it has already ended the mission.
      if (run.over && q.run === run) finish()
      return
    }
    const away = gap(player.p, grill)
    q.strayed = away > grill.arena ? q.strayed + dt : 0
    if (!outside(player) || away > 45 || q.strayed > 5) run.fail('Du hast den Grill verlassen')
    const guests = game.guests
    for (const a of guests) {
      if (!a.health) continue
      if (a.chew > 1.7) {
        // Fed, but not friendly. The next course is the player.
        a.lure = null
        a.chew = 0
        if (run.steal()) {
          chime('stolen')
          tell('Mundraub', 'Ein Infizierter hat eine Wurst vom Grill gestohlen.', 3)
        }
      }
      // Anybody who got caught somewhere tries again from another side.
      if ((a.age > 16 && gap(a.p, player.p) > 8 && !(a.lure && gap(a.p, a.lure) < 2)) || a.age > 45) {
        const s = game.stand?.(grill.spawns[Math.floor(random() * grill.spawns.length)])
        if (s) a.p.copy(s)
        a.route = []
        a.search = null
        a.age = 0
      }
    }
    for (const event of run.tick(dt, guests.filter((a) => a.health).length)) {
      if (event === 'foe' || event === 'hungry') send(event === 'hungry')
      else if (event === 'wave') {
        show(`Welle ${run.wave + 1} von ${waves.length}`, `${run.plan.sausages} Würste, ${run.plan.foes} Infizierte`, 2.6)
        chime('wave')
      } else {
        chime(event)
        if (event === 'cleared') {
          mend(event)
          show('Kurze Pause', 'Durchatmen. Die nächste Welle riecht es schon.', 3)
        }
      }
    }
    if (run.over) finish()
  }
  const mend = (kind) => (game.health = Math.min(100, game.health + relief[kind]))
  const nearGrill = () => gap(player.p, grill) < 2.45
  const nearMustard = () => gap(player.p, grill.mustard) < 1.35
  const machine = () => {
    const hall = player.school?.floor === 0
    if (!hall && !outside(player)) return null
    return machines.find((m) => !!m.indoors === hall && gap(player.p, front(m)) < 1.25 && (hall || Math.abs(player.p.y - (m.y ?? player.p.y)) < 2)) || null
  }
  function prompt() {
    const { run } = q
    if (run?.kind === 'train') return station.prompt()
    if (run?.kind === 'tram') return tram.prompt()
    if (run?.kind === 'school') return school.prompt()
    if (run?.kind === 'mass') return mass.prompt()
    if (run?.kind === 'fans') return fans.prompt()
    const ride = !run && bus.prompt()
    if (ride || player.coach) return ride
    if (!run && mass.replay) return { line: 'Ruhe bitte!', info: 'Die Orgel spielt wieder', verb: 'Wiederholen' }
    if (run) {
      if (nearMustard() && !nearGrill()) return { line: 'Senftube', info: 'Einmal kräftig auf die Wurst?', verb: 'Senf dazu' }
      if (!nearGrill()) return null
      if (run.phase === 'brief') return { line: 'Grill', info: 'Bereit?', verb: 'Anfeuern' }
      if (run.phase !== 'wave') return null
      const s = run.next
      if (!s) return { line: 'Grill', info: 'Der Rost ist leer' }
      // No button while there is nothing to do, it would only invite a mistake.
      if (s.heat < run.plan.golden) return { line: 'Grill', info: 'Noch nicht golden, warten' }
      const info = run.plan.burnt - s.heat < 1.8 ? 'Verbrennt gleich!' : 'Goldbraun'
      return { line: 'Grill', info, verb: s.side ? 'Servieren' : 'Wenden' }
    }
    if (q.shop) return { line: 'Selectod', info: 'Klick kauft', verb: 'Weggehen' }
    const m = machine()
    if (!m) return mass.idlePrompt()
    return stuck?.m === m
      ? { line: 'Selectod', info: 'Dein Artikel klemmt', verb: 'Dagegenschlagen' }
      : { line: 'Selectod', info: q.coins + ' Franken im Sack', verb: 'Einkaufen' }
  }
  // Returns true when the key was used, so that nothing else reacts to it.
  function action() {
    const { run } = q
    if (run?.kind === 'train') {
      if (station.action()) finish()
      return true
    }
    if (run?.kind === 'tram') return tram.action()
    if (run?.kind === 'school') return school.action()
    if (run?.kind === 'mass') return mass.action()
    if (run?.kind === 'fans') return fans.action()
    if (!run && bus.action()) return true
    if (!run && mass.replay) { start('mass'); return true }
    if (run) {
      if (nearMustard() && !nearGrill()) run.fail('Senf auf eine St. Galler Bratwurst? Niemals')
      else if (nearGrill()) {
        const result = run.use()
        if (result) chime(result)
        if (result === 'serve') mend('serve')
        if (result === 'early') tell('Zu früh', 'Die Wurst kühlt ab. Warte, bis die Anzeige golden ist.', 3)
      }
      return true
    }
    const m = machine()
    if (!m) return false
    if (stuck?.m === m) bang(0.5)
    else q.shop = m
    return true
  }
  function bang(chance) {
    if (!q.food.room(stuck.id)) {
      chime('deny')
      tell('Beutel voll', 'Iss zuerst etwas. Dein Artikel hängt sicher noch eine Weile dort.', 4)
      return
    }
    chime('bang')
    const heard = game.alarm(player.p, 24)
    if (random() > chance) {
      tell('Rums', heard ? 'Es klemmt weiter. Das hat jemand gehört.' : 'Es klemmt weiter.', 3)
      return
    }
    const { id } = stuck
    stuck = null
    chime('drop')
    tell(goods[id].name, `Im Beutel auf Platz ${q.food.add(id) + 1}.`, 4)
  }
  const left = (index, cell, n) => Math.max(0, n - (sold[index]?.[cell] || 0))
  // The compartments of a machine as they are now, with the article that hangs.
  function shelf(m = q.shop) {
    const index = machines.indexOf(m)
    return stock(index).map((item, cell) => {
      const hangs = stuck?.m === m && stuck.cell === cell, n = item ? left(index, cell, item.n) : 0
      return n || hangs ? { id: item.id, n, hangs } : null
    })
  }
  // Returns what happened: sold, stuck, empty, hangs, full or poor.
  function buy(cell) {
    const m = q.shop, item = m && shelf(m)[cell]
    const refuse = (why) => (chime('deny'), why)
    if (!item) return refuse('empty')
    if (item.hangs) return refuse('hangs')
    const { id } = item
    if (!q.food.room(id)) return refuse('full')
    if (q.coins < goods[id].price) return refuse('poor')
    q.coins -= goods[id].price
    const index = machines.indexOf(m)
    sold[index] = { ...sold[index], [cell]: (sold[index]?.[cell] || 0) + 1 }
    chime('coin')
    // One at a time, or the first one would be forgotten.
    if (!stuck && jams(id, random)) {
      stuck = { m, cell, id }
      return 'stuck'
    }
    q.food.add(id)
    return 'sold'
  }
  // Starts a meal. `calm` finishes it at once, for the quiet look into the bag.
  function eat(i, calm = false) {
    const item = q.food.cells[i]
    if (!item || q.meal || game.dying || player.story.phase !== 'explore') return false
    if (useless(item.id, game)) {
      chime('deny')
      tell('Nicht nötig', 'Du hast schon volles Leben.', 3)
      return false
    }
    if (game.busy) {
      tell('Keine Hand frei', 'Lass zuerst den Wagen los.', 3)
      return false
    }
    q.meal = { id: item.id, i, left: calm ? 0 : bite }
    if (calm) swallow()
    else chime(['energy', 'coffee'].includes(item.id) ? 'drink' : 'eat')
    return true
  }
  function swallow() {
    const { i } = q.meal, id = q.food.take(i)
    q.meal = null
    const result = consume(id, game, q.boosts, random)
    if (result.coins) q.coins += result.coins
    q.taste = result.text || result
    tell(goods[id].name, q.taste, 4)
    refresh()
  }
  function refresh() {
    player.boost = (q.boosts.energy ? 1.25 : 1) * (q.boosts.heavy ? 0.8 : 1)
    game.recovery = q.boosts.coffee ? 2 : 1
    game.haste = q.boosts.sugar ? 1.25 : 1
    game.power = q.boosts.nuts ? 1.5 : 1
    game.scent = q.boosts.mint ? 0.5 : 1
    game.eating = !!q.meal
  }
  game.onSwing = () => {
    if (stuck && gap(player.p, front(stuck.m)) < 1.5 && Math.abs(angleDelta(player.yaw, heading(player.p, stuck.m))) < 0.8) bang(0.85)
  }
  game.onFall = (a, guest) => {
    // Nothing during missions, they could be repeated for small change.
    if (guest || random() > 0.35) return
    const n = 1 + Math.floor(random() * 2)
    q.coins += n
    chime('coin')
    tell('Kleingeld', `${n} Franken eingesteckt.`, 3)
  }
  game.onDefeat = () => {
    if (!q.run) return false
    q.run.fail('Du wurdest überrannt')
    finish()
    return true
  }
  function tick(dt) {
    if (q.broadcast && (q.broadcast.time -= dt) <= 0) q.broadcast = null
    if (!q.broadcast && q.note && (q.note.time -= dt) <= 0) q.note = null
    if (q.banner && (q.banner.time -= dt) <= 0) q.banner = null
    if (!q.broadcast && !q.note && !q.run && !game.dying && queue.length) tell(...queue.shift())
    for (const key in q.boosts) q.boosts[key] = Math.max(0, q.boosts[key] - dt)
    if (q.meal && (q.meal.left -= dt) <= 0) swallow()
    if (game.dying) {
      q.shop = q.meal = null
      for (const key in q.boosts) q.boosts[key] = 0
    }
    refresh()
    if (q.run?.kind !== 'train') station.idle(dt)
    if (q.run?.kind !== 'tram') tram.idle(dt)
    if (q.run?.kind !== 'school') school.idle(dt)
    if (q.run?.kind !== 'mass') mass.idle(dt)
    if (q.run?.kind !== 'fans') fans.idle(dt)
    bus.tick(dt)
    if (q.run) return mission(dt)
    for (const [kind, spot] of missions) {
      // The very first mission waits in the cathedral, see upcoming().
      if (kind === 'mass' && q.medals.mass) continue
      if (kind === 'grill' && !q.medals.mass && !q.medals.grill) continue
      // The tram only comes for somebody who knows about the capsules.
      if (kind === 'tram' && !q.medals.train) continue
      if (kind === 'school' && !q.medals.tram) continue
      if (kind === 'fans' && !q.medals.school) continue
      const field = kind === 'fans' ? fans.field : spot
      const d = gap(player.p, field)
      if (d > field.r + 0.8) armed[kind] = true
      else if (armed[kind] && d < field.r && (kind === 'school' ? player.school?.floor === 0 : kind === 'mass' ? !!player.church : kind === 'fans' ? fans.ready(player) : outside(player)) && !game.dying) return start(kind)
    }
  }
  function load(state) {
    if (q.run) game.dismiss()
    Object.assign(q, { run: null, shop: null, meal: null, note: null, broadcast: null, banner: null, strayed: 0 })
    queue.length = 0
    q.food.load(state?.food)
    sold = {}
    for (const index in state?.sold || {}) {
      if (!machines[index]) continue
      for (const [cell, item] of stock(+index).entries()) {
        const n = Math.floor(clean(state.sold[index]?.[cell], item?.n || 0))
        if (n) sold[index] = { ...sold[index], [cell]: n }
      }
    }
    const [at, cell] = Array.isArray(state?.stuck) ? state.stuck : []
    const hung = machines[at] && stock(at)[cell]
    stuck = hung ? { m: machines[at], cell, id: hung.id } : null
    // A game saved inside the field must not start the mission by itself.
    for (const kind in armed) armed[kind] = false
    mass.reset()
    station.reset()
    tram.reset()
    school.reset()
    fans.reset()
    bus.reset()
    q.coins = Math.floor(clean(state?.coins, 9999))
    q.medals = {}
    for (const kind in armed) {
      const medal = Math.floor(clean(state?.medals?.[kind], 3))
      if (medal) q.medals[kind] = medal
    }
    q.found = depot.tracks[state?.found] ? +state.found : 1
    for (const key in q.boosts) q.boosts[key] = clean(state?.boosts?.[key], 90)
    if (q.medals.mass) bag.drop('censer', censerSpot)
    if (q.medals.grill) bag.drop('tongs', grill.reward)
    if (q.medals.train) bag.drop('case', suitcase())
    if (q.medals.tram) bag.drop('hammer', tramway.reward)
    if (q.medals.fans) bag.drop('horn', hornSpot)
    else if (q.medals.school) fans.march = state?.march
    if (q.medals.school) {
      bag.drop('ruler', square)
      school.parts = 3
    }
  }
  function save() {
    return { coins: q.coins, medals: { ...q.medals }, boosts: { ...q.boosts }, food: q.food.save(), sold, ...(stuck && { stuck: [machines.indexOf(stuck.m), stuck.cell] }), ...(q.medals.train && { found: q.found }), ...(fans.march && { march: fans.march }) }
  }
  // While a mission runs, a save keeps the health from before it.
  Object.defineProperty(q, 'health', { get: () => (q.run ? before : game.health) })
  return q
}
