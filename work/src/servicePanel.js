import { instructions } from './sermons.js'

// All cue positions come from the quest clock, so a paused game also
// freezes the beat, the countdown and the stage directions.
export function servicePanel($, set) {
  const panel = $('service'),
    card = $('serviceCard'),
    track = $('serviceTrack')
  const choices = [...$('endings').children]
  const prompt = (tag, title, key = '', action = '', fill = null, kind = '') => {
    card.hidden = false
    card.className = kind
    set('serviceLabel', tag)
    set('servicePrompt', title)
    $('cue').hidden = !key
    if (key) {
      set('cueKey', key)
      set('cueAction', action)
    }
    track.hidden = fill === null
    if (fill !== null) track.style.setProperty('--beat', Math.max(0, Math.min(1, fill)) * 100 + '%')
  }
  return (mass) => {
    const { run: r, line } = mass
    panel.hidden = !r
    document.body.classList.toggle('inService', !!r)
    document.body.classList.toggle('cinema', !!r?.atPulpit)
    if (!r) return
    const p = r.phase,
      q = r.question,
      e = r.event
    panel.dataset.phase = p
    $('protocol').hidden = p !== 'record'
    $('serviceTop').hidden = !['intro', 'sneak', 'reading', 'choice', 'response', 'incident', 'after'].includes(p)
    const atFront = r.atPulpit,
      faults = atFront ? r.errors : r.noise
    set('servicePart', atFront ? 'II   /   Die Sonntagspredigt' : 'I   /   Ruhe bitte!')
    set('serviceCount', atFront ? r.score + ' / 5' : Math.ceil(Math.max(0, r.distance - r.goal.r)) + ' m')
    set('serviceFaults', (atFront ? 'Fehler ' : 'Lärm ') + faults + ' / 3')
    $('serviceFaults').classList.toggle('danger', faults >= 2)
    $('mesmerLine').hidden = !line || p === 'reading'
    if (line) {
      set('speaker', line.clip === 'chorus' ? 'Gemeinde' : 'Mesmer')
      set('sermonText', '«' + line.text + '»')
    }
    const quiz = ['reading', 'choice', 'response'].includes(p)
    const reading = p === 'reading'
    $('endings').hidden = !quiz || reading || !q.answers.length
    card.hidden = true
    if (quiz) {
      const response = p === 'response'
      const [name, how] = instructions[q.kind]
      const remaining = Math.ceil(r.left)
      const tag = response
        ? (q.timeout ? 'Zu spät' : r.correct ? 'Richtig' : 'Daneben') + ' · ' + (q.fact || r.notice)
        : reading
          ? line
            ? 'Mesmer · ' + name
            : 'Gleich geht’s los · ' + name
          : how + '   ·   ' + remaining + ' s'
      const echo = q.kind === 'echo'
      const title = echo && p === 'choice' ? 'Wie lautete die Folge?' : q.prompt
      const slots = q.input.padEnd(q.code.length, '_').split('').join('  ')
      const digits = response ? q.code.split('').join('  ') : slots
      const showDigits = !q.answers.length && !reading
      prompt(
        tag,
        title,
        showDigits ? digits : '',
        showDigits ? (response ? 'Lösung' : echo ? 'Reihenfolge beachten' : 'Zahl eingeben') : '',
        response ? null : reading ? r.age / r.duration : r.left / r.duration,
        response ? (r.correct ? 'approved' : 'danger') : reading ? 'reading' : 'answer',
      )
      if (!reading && q.answers.length) {
        $('endings').className = q.kind
        choices.forEach((el, i) => {
          el.hidden = i >= q.answers.length
          if (el.hidden) return
          const digit = String(i + 1)
          const selected = q.input.includes(digit)
          el.querySelector('kbd').textContent = q.kind === 'truth' ? (i === 0 ? '←' : '→') : digit
          set('ending' + digit, q.answers[i])
          el.className = response
            ? q.code.includes(digit)
              ? 'right'
              : selected
                ? 'wrong'
                : 'dim'
            : selected
              ? 'selected'
              : ''
        })
      }
    } else if (e) {
      const sing = e.id === 'sing',
        hold = e.id === 'hiccup'
      const extra =
        e.id === 'climb'
          ? '  ' + e.taps + ' / 3'
          : hold
            ? '  ·  halten ' + Math.min(100, Math.floor((100 * e.held) / 0.72)) + ' %'
            : ''
      const tag = sing
        ? e.progress >= 0.5
          ? 'Jetzt!'
          : e.early
            ? 'Zu früh! Warte auf Gold.'
            : 'Warte auf Gold …'
        : 'Schnell reagieren'
      prompt(
        e.success ? 'Das war knapp.' : tag,
        e.title,
        e.success ? '' : e.key === 'Space' ? 'Leertaste' : 'E',
        e.label + extra,
        sing ? e.progress : 1 - e.progress,
        sing ? 'music' : e.success ? 'approved' : 'urgent',
      )
    } else if (p === 'intro') {
      prompt(
        'Unter der Orgel',
        'Dein Platz ist ganz vorne.',
        'W A S D',
        'Leise gehen · Abstand halten · nicht rennen',
      )
    } else if (r.falling) {
      prompt('Vorsicht', 'Der Leuchter kippt!', '', '', null, 'urgent')
    } else if (p === 'sneak' && r.stare > 0) {
      prompt('Sie hören dich', r.notice, '', '', null, 'danger')
    } else if (p === 'after') {
      prompt(r.correct ? 'Gerettet' : 'Daneben', r.notice, '', '', null, r.correct ? 'approved' : 'danger')
    } else if (p === 'amen' && r.age >= 3.4) prompt('Zum Abschluss', 'Ein letztes …', 'E', 'Amen!')
    else if (p === 'roll')
      prompt('Anwesenheitskontrolle · 40 von 41', 'Ein Name fehlt auf der Liste.', 'E', 'Den Mesmer aufrufen')
    else if (p === 'uproar')
      prompt('Dritter Fehler', atFront ? 'Sie wollen dich hier unten.' : 'Alle stehen auf.', '', '', null, 'danger')
    else if (p === 'retry')
      prompt(
        'Die Gemeinde verlangt eine Zugabe.',
        'Noch eine Predigt?',
        'E',
        'Ab der Kanzel wiederholen   ·   Q zum Ausgang',
      )
  }
}
