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
    $('mesmerLine').hidden = !line
    if (line) {
      set('speaker', line.clip === 'chorus' ? 'Gemeinde' : 'Mesmer')
      set('sermonText', '«' + line.text + '»')
    }
    const quiz = ['reading', 'choice', 'response'].includes(p)
    $('endings').hidden = !quiz || p === 'reading'
    card.hidden = true
    if (quiz) {
      const response = p === 'response'
      const label = response
        ? (q.picked < 0 ? 'Zu spät · ' : '') + r.notice
        : p === 'reading'
          ? 'Vervollständige die Predigt …'
          : 'Wähle 1, 2 oder 3   ·   ' + Math.ceil(r.left) + ' s'
      prompt(
        label,
        q.prompt,
        '',
        '',
        p === 'choice' ? r.left / 4 : null,
        response ? (r.correct ? 'approved' : 'danger') : '',
      )
      if (p !== 'reading')
        choices.forEach((el, i) => {
          set('ending' + (i + 1), q.answers[i])
          el.className = !response ? '' : i === q.correct ? 'right' : i === q.picked ? 'wrong' : 'dim'
        })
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
        'Leise gehen · rote Kreise meiden · nicht rennen',
      )
    } else if (p === 'sneak' && r.stare > 0) {
      prompt('Sie hören dich', r.notice, '', '', null, 'danger')
    } else if (p === 'after') {
      prompt(r.correct ? 'Gerettet' : 'Daneben', r.notice, '', '', null, r.correct ? 'approved' : 'danger')
    } else if (p === 'amen' && r.age >= 3.1) prompt('Zum Abschluss', 'Ein letztes …', 'E', 'Amen!')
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
