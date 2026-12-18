import { slotCount } from './saves.js'

const $ = (id) => document.getElementById(id)
const date = new Intl.DateTimeFormat('de-CH', { dateStyle: 'medium', timeStyle: 'short' })
const describe = (s) => 'Zyklus ' + s.cycle + ' · Leben ' + s.health

// The title screen works while the city is still loading. A choice made early
// is kept and starts as soon as the first frame has been prepared.
export function createLauncher(store) {
  const panel = $('launcher'),
    menu = $('titleMenu'),
    chooser = $('saveMenu'),
    list = $('saveSlots'),
    status = $('loadText')
  let ready = false,
    failed = false,
    pending = null,
    onBack = null
  const launcher = {
    onStart: null,
    get active() {
      return !panel.hidden
    },
    ready() {
      ready = true
      report()
      if (pending) begin()
    },
    fail(message) {
      failed = true
      status.textContent = message
      for (const b of panel.querySelectorAll('button')) b.disabled = true
    },
    show() {
      panel.hidden = false
      title()
    },
  }
  function report() {
    if (failed) return
    status.textContent = !ready
      ? pending
        ? 'Dein Spiel startet, sobald die Stadt geladen ist …'
        : 'Die Stadt wird geladen …'
      : store.available
        ? 'Dein Spielstand wird automatisch in diesem Browser gespeichert.'
        : 'Dieser Browser erlaubt keine Spielstände. Du kannst ohne Speichern spielen.'
    panel.classList.toggle('busy', !ready)
  }
  function begin() {
    const { slot, state } = pending
    pending = null
    panel.hidden = true
    launcher.onStart(slot, state)
  }
  function choose(slot, state) {
    if (pending || failed) return
    pending = { slot, state }
    for (const b of panel.querySelectorAll('button')) b.disabled = true
    report()
    if (ready) begin()
  }
  function title() {
    onBack = null
    chooser.hidden = true
    menu.hidden = false
    const i = store.latest()
    const last = i < 0 ? null : store.read(i)
    for (const b of panel.querySelectorAll('button')) b.disabled = failed
    $('continueGame').hidden = !last
    $('loadGame').disabled = failed || !last
    if (last) {
      $('continueInfo').textContent = last.place + ' · ' + describe(last)
      $('continueGame').onclick = () => choose(i, last)
    }
    if (!failed) report()
    ;(last ? $('continueGame') : $('newGame')).focus({ preventScroll: true })
  }
  function card(head, info, onclick) {
    const button = document.createElement('button')
    for (const [tag, text] of [['strong', head], ['span', info]]) {
      const line = document.createElement(tag)
      line.textContent = text
      button.append(line)
    }
    button.onclick = onclick
    list.append(button)
    return button
  }
  function view(heading, back) {
    menu.hidden = true
    chooser.hidden = false
    $('saveTitle').textContent = heading
    list.replaceChildren()
    onBack = back
  }
  const focusFirst = () => list.querySelector('button:enabled')?.focus({ preventScroll: true })
  function slots(heading, pick) {
    view(heading, title)
    store.list().forEach((s, i) => {
      const button = card(
        s ? s.place : 'Leer',
        'Platz ' + (i + 1) + (s ? ' · ' + describe(s) + ' · ' + date.format(s.time) : ''),
        () => pick(i, s),
      )
      button.disabled = !s
    })
    focusFirst()
  }
  function overwrite(i, s) {
    view('Platz ' + (i + 1) + ' überschreiben?', replace)
    card('Überschreiben', s.place + ' · ' + describe(s) + ' geht verloren', () => choose(i, null))
    $('saveBack').focus({ preventScroll: true })
  }
  const replace = () => slots('Welchen Spielstand ersetzen?', overwrite)
  $('newGame').onclick = () => {
    const free = store.list().findIndex((s) => !s)
    if (free >= 0 && free < slotCount) choose(free, null)
    else replace()
  }
  $('loadGame').onclick = () => slots('Spiel laden', choose)
  $('saveBack').onclick = () => onBack?.()
  panel.onkeydown = (e) => {
    if (e.code === 'Escape' && onBack && !pending) {
      e.preventDefault()
      onBack()
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.code]
    if (!step) return
    e.preventDefault()
    const all = [...panel.querySelectorAll('button:enabled')].filter((b) => b.offsetParent)
    const at = all.indexOf(document.activeElement)
    all[(at + step + all.length) % all.length]?.focus()
  }
  title()
  return launcher
}
