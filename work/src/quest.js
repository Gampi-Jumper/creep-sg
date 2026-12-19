import { gap } from './streetNavigation.js'
import { angleDelta, heading } from './utils.js'
import { bratwurst, waves, relief } from './bratwurst.js'
import { consume, goods, jams, useless } from './vending.js'
import { grill, machines } from './questSites.js'

export const medalNames = ['', 'Bronze', 'Silber', 'Gold']
const prize = [0, 5, 10, 20]
const outside = (p) => p.story.phase === 'explore' && !p.school && !p.mall && !p.tunnel && !p.bore && !p.ride
const front = (m, d = 0.95) => ({ x: m.x + Math.sin(m.yaw) * d, z: m.z + Math.cos(m.yaw) * d })
const clean = (n, max) => (Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : 0)

// The thread through the city: missions, what they pay, and where it is spent.
export function quest({ player, bag, game, sound, random = Math.random }) {
  const q = {
    coins: 0,
    medals: {},
    boosts: { energy: 0, coffee: 0, heavy: 0 },
    run: null,
    shop: null,
    note: null,
    banner: null,
    strayed: 0,
    get objective() {
      if (q.run) return ['Bratwurst-Alarm', step(q.run)]
      if (!q.medals.grill)
        return ['Was ist mit St. Gallen passiert?', 'Suche nach Lebenszeichen. Über dem Marktplatz steigt Rauch auf.']
      return ['Wer ist am Funkgerät?', 'Die Stimme kennt deine Nummer. Erkunde die Stadt, bis sie sich wieder meldet.']
    },
    get atGrill() {
      return nearGrill()
    },
    get thief() {
      return game.guests.some((a) => a.health && a.lure && a.chew > 0)
    },
    prompt, action, buy, tick, load, save,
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
  // The field starts the mission once per visit, not again while standing in it.
  let armed = true
  let before = 100, hits = 0
  let lures = []
  // The machine that holds an article back, and which one.
  let stuck = null
  const queue = []
  const chime = (kind) => sound.chime?.(kind)

  function tell(title, text, time = 6) {
    q.note = { title, text, time }
  }
  function show(title, text, time = 4) {
    q.banner = { title, text, time }
  }
  function start() {
    armed = false
    if (!bag.armed && !['bat', 'tongs'].some((id) => bag.select(id))) {
      tell('Du brauchst eine Waffe', 'Der Baseballschläger liegt vor deiner Kapsel am Klosterplatz.')
      return
    }
    q.run = bratwurst()
    q.shop = null
    q.strayed = 0
    before = game.health
    hits = game.hits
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
    game.dismiss()
    if (run.phase === 'lost') {
      game.health = Math.max(50, before)
      chime('fail')
      show('Verkohlt', run.reason + '. Verlasse das Leuchtfeld und tritt wieder hinein, um es nochmals zu versuchen.', 7)
      return
    }
    const medal = run.medal(game.hits - hits), old = q.medals.grill || 0
    // A better medal pays the difference, so the same one cannot be sold twice.
    const reward = Math.max(0, prize[medal] - prize[old])
    q.medals.grill = Math.max(medal, old)
    q.coins += reward
    chime('won')
    show(medalNames[medal] + '!', `${run.served} Würste serviert, ${run.lost} verloren.` + (reward ? ` ${reward} Franken verdient.` : ''), 7)
    if (old) return
    bag.drop('tongs', grill.reward)
    tell('Neue Waffe', 'Neben dem Grill liegt eine Grillzange.', 7)
    queue.push(
      ['Funkgerät am Grill', '«… krrz … SG-01? Du bist wach? Das kann nicht sein.»', 7],
      ['Funkgerät am Grill', '«Hör zu. Du bist nicht allein aus einer Kapsel gekommen. Sprich mit nieman… krrz …»', 8],
      ['Selectod-Automaten', 'In der Stadt stehen Automaten, die noch Strom haben. Dort kannst du deine Franken ausgeben.', 8],
    )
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
    if (!outside(player)) return null
    return machines.find((m) => gap(player.p, front(m)) < 1.25 && Math.abs(player.p.y - (m.y ?? player.p.y)) < 2) || null
  }
  function prompt() {
    const { run } = q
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
    if (q.shop) return { line: 'Selectod', info: 'Wähle mit 1 bis 5', verb: 'Schliessen' }
    const m = machine()
    if (!m) return null
    return stuck?.m === m
      ? { line: 'Selectod', info: 'Dein Artikel klemmt', verb: 'Dagegenschlagen' }
      : { line: 'Selectod', info: q.coins + ' Franken im Sack', verb: 'Einkaufen' }
  }
  // Returns true when the key was used, so that nothing else reacts to it.
  function action() {
    const { run } = q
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
    if (q.shop) {
      q.shop = null
      return true
    }
    const m = machine()
    if (!m) return false
    if (stuck?.m === m) bang(0.5)
    else q.shop = m
    return true
  }
  function bang(chance) {
    chime('bang')
    const heard = game.alarm(player.p, 24)
    if (random() > chance) {
      tell('Rums', heard ? 'Es klemmt weiter. Das hat jemand gehört.' : 'Es klemmt weiter.', 3)
      return
    }
    const { index } = stuck
    stuck = null
    hand(index)
  }
  function hand(index) {
    const result = consume(index, game, q.boosts, random)
    if (result.coins) q.coins += result.coins
    chime('drop')
    tell(goods[index].name, result.text || result, 4)
  }
  function buy(index) {
    const item = goods[index], m = q.shop
    if (!m || !item) return false
    if (useless(index, game)) tell('Nicht nötig', 'Du hast schon volles Leben.', 3)
    else if (q.coins < item.price) tell('Zu wenig Münzen', `${item.name} kostet ${item.price} Franken.`, 3)
    else {
      q.coins -= item.price
      chime('coin')
      if (!jams(index, random)) return hand(index), true
      stuck = { m, index }
      q.shop = null
      tell('Es klemmt', 'Schlag gegen den Automaten. Leise ist das nicht.', 5)
      return true
    }
    chime('deny')
    return false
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
    for (const key of ['note', 'banner']) if (q[key] && (q[key].time -= dt) <= 0) q[key] = null
    if (!q.note && !q.run && queue.length) {
      tell(...queue.shift())
      if (q.note.title.startsWith('Funk')) chime('radio')
    }
    for (const key in q.boosts) q.boosts[key] = Math.max(0, q.boosts[key] - dt)
    if (game.dying) {
      q.shop = null
      for (const key in q.boosts) q.boosts[key] = 0
    }
    player.boost = (q.boosts.energy ? 1.25 : 1) * (q.boosts.heavy ? 0.8 : 1)
    game.recovery = q.boosts.coffee ? 2 : 1
    if (q.shop && (!outside(player) || gap(player.p, front(q.shop)) > 1.6)) q.shop = null
    if (q.run) return mission(dt)
    const d = gap(player.p, grill.field)
    if (d > grill.field.r + 0.8) armed = true
    else if (armed && d < grill.field.r && outside(player) && !game.dying) start()
  }
  function load(state) {
    if (q.run) game.dismiss()
    Object.assign(q, { run: null, shop: null, note: null, banner: null, strayed: 0 })
    queue.length = 0
    stuck = null
    // A game saved inside the field must not start the mission by itself.
    armed = false
    q.coins = Math.floor(clean(state?.coins, 9999))
    const medal = Math.floor(clean(state?.medals?.grill, 3))
    q.medals = medal ? { grill: medal } : {}
    for (const key in q.boosts) q.boosts[key] = clean(state?.boosts?.[key], 90)
    if (medal) bag.drop('tongs', grill.reward)
  }
  function save() {
    return { coins: q.coins, medals: { ...q.medals }, boosts: { ...q.boosts } }
  }
  // While a mission runs, a save keeps the health from before it.
  Object.defineProperty(q, 'health', { get: () => (q.run ? before : game.health) })
  return q
}
