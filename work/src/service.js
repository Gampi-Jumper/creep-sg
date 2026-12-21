import { enterAnswer, pulpitDeck, shuffled } from './sermons.js'
import { aisleRoute, tipStand } from './aisle.js'
import { remarks } from './mesmer.js'

const seconds = (clip) => remarks[clip].length / 16000
const interruptions = {
  phone: ['Mama ruft an. Schon wieder.', 'Handy stummschalten', 'KeyE', 2.8, 'phone'],
  sneeze: ['Weihrauch in der Nase …', 'Niesen unterdrücken', 'Space', 2.65, 'draught'],
  hiccup: ['Hicks! Die ganze Reihe lauscht.', 'Luft anhalten', 'Space', 3, 'hiccup'],
  mic: ['Das Mikrofon pfeift!', 'Ton abstellen', 'KeyE', 2.4, 'whistle'],
  sleeper: ['Vorne schnarcht einer.', 'AMEN rufen', 'KeyE', 2.65, 'snore'],
  book: ['Achtung, Gesangbuch!', 'Ducken', 'Space', 2.35, 'foil'],
  sing: ['Sie stimmen ein. Triff den Einsatz!', 'Im goldenen Bereich mitsingen', 'Space', 3.2, 'choir'],
  climb: ['Einer klettert zur Kanzel hoch!', 'Dreimal verscheuchen', 'KeyE', 3.3, 'creak'],
}
export const aisleStart = { x: -42.65, z: 0 }
const goal = { x: -19.35, z: 0, r: 1.28 }
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const good = [
  'Ein Lachen geht durch die Reihen.',
  'Die Gemeinde klatscht. Viel zu synchron.',
  'Vierzig Köpfe nicken auf einmal.',
]
const bad = ['Jemand hat leise deinen Namen gesagt.', 'Die erste Reihe riecht Angst.', 'Drei Gäste kommen näher.']

// All timers run on simulation time. E and Space use distinct key presses,
// except for holding one's breath. No mouse or microphone permission needed.
export function service(random = Math.random, emit = () => {}) {
  const draw = pulpitDeck(random)
  const interruptions1 = shuffled(['phone', 'sneeze', 'hiccup'], random)
  const interruptions2 = shuffled(['mic', 'sleeper', 'book', 'sing', 'climb'], random)
  const hazards = aisleRoute(random)
  const stand = hazards.find((h) => h.kind === 'stand')
  const bumps = {
    trolley: ['rattle', 'Der Bücherwagen scheppert.'],
    kneeler: ['creak', 'Der Betstuhl knarrt.'],
    crate: ['glass', 'Die Messweinflaschen klirren.'],
    stand: ['rattle', 'Du bist an den Leuchter gestossen.'],
  }
  let next = 0,
    cooldown = 0,
    sprint = 0,
    outside = 0,
    retry = false,
    lastComment = -1
  function phase(name, duration = 0) {
    run.phase = name
    run.age = 0
    run.duration = duration
    run.event = null
    emit('phase', name)
  }
  const say = (clip) => emit('voice', clip)
  const chime = (name) => emit('sound', name)
  function event(id) {
    const [title, label, key, seconds, sound] = interruptions[id]
    run.event = { id, title, label, key, seconds, progress: 0, taps: 0, held: 0, pressed: false, success: false }
    chime(sound)
    if (id === 'climb') emit('crowd', 'hunting')
  }
  function upset(reason, distinct = false) {
    // Give sustained noise a grace period. A second object is a separate mistake.
    if (run.phase !== 'sneak' || (!distinct && cooldown > 0)) return
    run.noise++
    run.notice = reason
    run.stare = 2.55
    cooldown = seconds('noise') + 0.05
    chime('turned')
    emit('crowd', 'hunting')
    if (run.noise >= 3) reject(reason)
    else say('noise')
  }
  function reject(reason) {
    run.reason = reason
    retry = run.phase !== 'sneak'
    phase('uproar', seconds('fail') + 0.18)
    say('fail')
    emit('crowd', 'attack')
    chime('scare')
  }
  function ask(reset = false) {
    const q = draw(reset)
    run.question = q
    phase('reading', Math.max(5, seconds(q.clip) + 1.6))
    say(q.clip)
  }
  function answer(timeout = false) {
    const q = run.question
    q.timeout = timeout
    const ok = !timeout && (q.input === q.code || (q.kind === 'pair' && q.input === q.code[1] + q.code[0]))
    run.correct = ok
    if (ok) run.score++
    else run.errors++
    const index = (lastComment + 1 + Math.floor(random() * 2)) % 3
    lastComment = index
    run.notice = ok ? good[index] : bad[run.errors - 1]
    run.reaction = ok ? ['laugh', 'clap', 'nod'][index] : 'growl'
    phase('response', 2.82)
    say((ok ? 'good' : 'bad') + (index + 1))
    chime(ok ? 'major' : 'minor')
    if (!ok || index === 0) emit('crowd', ok ? 'hurt' : 'hunting')
    if (ok && index === 1) chime('applause')
  }
  function resolve(ok) {
    const { id } = run.event
    run.event = null
    if (run.phase === 'sneak') {
      if (!ok) {
        chime(id === 'sneeze' ? 'sneeze' : id === 'phone' ? 'phone' : 'hiccup')
        upset({ sneeze: 'HATSCHI!', phone: 'Der Klingelton hallt nach.', hiccup: 'HICKS!' }[id])
      } else {
        chime('mute')
        if (cooldown <= 0) say(id)
      }
      return
    }
    if (!ok) run.errors++
    run.correct = ok
    run.notice = ok
      ? {
          mic: 'Endlich hört man die Toten wieder atmen.',
          sleeper: 'Er ist wach. Jetzt sind alle wach.',
          book: 'Seite 404. Knapp verfehlt.',
          sing: 'Dein Echo singt eine zweite Stimme.',
          climb: 'Er nimmt doch die Treppe.',
        }[id]
      : {
          mic: 'Das hören sie bis ins Riethüsli.',
          sleeper: 'Er schnarcht im Takt.',
          book: 'Das Wort hat dich getroffen.',
          sing: 'Du warst der einzige Lebende. Und der schiefste.',
          climb: 'Er hat dir ins Ohr geflüstert.',
        }[id]
    phase('after', ok && id === 'sleeper' ? 2.36 : 1.68)
    if (ok && id === 'sleeper') say('chorus')
    chime(!ok ? 'crash' : id === 'sing' ? 'major' : id === 'book' ? 'thud' : 'mute')
    if (!ok) emit('crowd', 'attack')
  }
  function progressEvent(dt, holding) {
    const e = run.event
    e.progress = Math.min(1, e.progress + dt / e.seconds)
    if (e.id === 'hiccup' && e.pressed) {
      e.held = holding ? e.held + dt : 0
      if (e.held >= 0.72) return resolve(true)
    }
    if (e.progress >= 1) resolve(e.success)
  }
  function sneak(dt, at, running, holding) {
    run.distance = distance(at, goal)
    sprint = running ? sprint + dt : 0
    if (sprint > 0.17) upset('Deine Schritte hallen durchs Schiff.')
    if (run.phase !== 'sneak') return
    outside = Math.abs(at.z) > 1.22 ? outside + dt : 0
    if (outside > 0.55) upset('Zurück in den Mittelgang! Die Bänke knarren.')
    if (run.phase !== 'sneak') return
    tipStand(stand, dt, at, chime)
    for (const h of hazards) {
      if (h.spent || !h.touched) continue
      h.spent = true
      const [effect, reason] = bumps[h.kind]
      chime(effect)
      upset(reason, true)
      if (run.phase !== 'sneak') return
    }
    if (run.event) progressEvent(dt, holding)
    if (run.phase !== 'sneak') return
    if (!run.event && next < 3 && at.x >= [-40.96, -35.68, -26.26][next]) event(interruptions1[next++])
    if (!run.event && next === 3 && run.distance <= goal.r) {
      phase('ascent', 5.6)
      say('pulpit')
      chime('turned')
    }
  }
  function finishQuiz() {
    phase('amen', 5)
    say('amen')
  }
  const run = {
    kind: 'mass',
    phase: 'brief',
    vacant: false,
    age: 0,
    duration: 0,
    noise: 0,
    errors: 0,
    score: 0,
    stare: 0,
    event: null,
    question: null,
    notice: '',
    goal,
    hazards,
    get falling() {
      return this.sneaking && stand.elapsed > 0 && !stand.impact
    },
    distance: distance(aisleStart, goal),
    get over() {
      return this.phase === 'won' || this.phase === 'lost'
    },
    get dark() {
      return this.phase === 'blackout' || this.phase === 'cut' ? 1 : 0
    },
    get left() {
      return Math.max(0, this.duration - this.age)
    },
    get atPulpit() {
      return !['brief', 'intro', 'sneak', 'won', 'lost'].includes(this.phase) && (this.phase !== 'uproar' || retry)
    },
    get sneaking() {
      return this.phase === 'sneak'
    },
    medal() {
      const faults = this.noise + this.errors
      return this.retried || faults >= 3 ? 1 : faults ? 2 : 3
    },
    fail(reason) {
      this.reason = reason
      phase('lost')
    },
    key(k) {
      const e = this.event
      if (this.phase === 'brief' && k === 'KeyE') {
        phase('intro', 6.25)
        say('intro')
        chime('gong')
      } else if (this.phase === 'choice') {
        if (enterAnswer(this.question, k)) answer()
      } else if (this.phase === 'roll' && k === 'KeyE') {
        phase('silence', 1.25)
        chime('foil')
      } else if (e && k === e.key && !e.success) {
        e.pressed = true
        if (e.id === 'hiccup') return
        if (e.id === 'climb' && ++e.taps < 3) {
          chime('thud')
          return
        }
        if (e.id === 'sing' && e.progress < 0.5) {
          e.early = true
          return
        }
        if (e.id === 'book') e.success = true
        else resolve(true)
      } else if (this.phase === 'retry') {
        if (k === 'KeyE') {
          this.errors = this.score = 0
          this.retried = true
          lastComment = -1
          ask(true)
        } else if (k === 'KeyQ') this.fail('Predigt abgebrochen')
      } else if (this.phase === 'amen' && this.age >= 3.4 && k === 'KeyE') this.age = this.duration
    },
    tick(dt, at, running = false, holding = false) {
      this.age += dt
      this.stare = Math.max(0, this.stare - dt)
      cooldown = Math.max(0, cooldown - dt)
      if (this.phase === 'sneak') return sneak(dt, at, running, holding)
      if (this.phase === 'incident') return progressEvent(dt, holding)
      if (this.left > 0) return
      switch (this.phase) {
        case 'intro':
          phase('sneak')
          break
        case 'ascent':
          ask()
          break
        case 'reading':
          phase('choice', 3)
          chime('mute')
          break
        case 'choice':
          answer(true)
          break
        case 'response':
          if (this.errors >= 3) return reject('Die Gemeinde hat genug.')
          if (!this.correct) return ask()
          phase('incident')
          event(interruptions2[this.score - 1])
          break
        case 'after':
          if (this.errors >= 3) return reject('Die Gemeinde hat genug.')
          if (this.score === 5) finishQuiz()
          else ask()
          break
        case 'amen':
          phase('chorus', 2.4)
          say('chorus')
          chime('organ')
          break
        case 'chorus':
          this.vacant = true
          phase('blackout', 3)
          chime('blackout')
          chime('heart')
          break
        case 'blackout':
          phase('empty', 1.65)
          break
        case 'empty':
          phase('calling', seconds('roll') + 0.2)
          say('roll')
          break
        case 'calling':
          phase('roll')
          break
        case 'silence':
          phase('scare', 1.1)
          say('here')
          chime('scare')
          break
        case 'scare':
          phase('cut', 0.68)
          chime('heart')
          break
        case 'cut':
          phase('record', 6.45)
          chime('foil')
          break
        case 'record':
          phase('whisper', seconds('whisper') + 0.25)
          say('whisper')
          break
        case 'whisper':
          phase('feast', seconds('feast') + 0.2)
          say('feast')
          break
        case 'feast':
          phase('won')
          break
        case 'uproar':
          if (retry) phase('retry')
          else this.fail('Drei Geräusche. Die Gemeinde wirft dich raus')
          break
      }
    },
  }
  return run
}
