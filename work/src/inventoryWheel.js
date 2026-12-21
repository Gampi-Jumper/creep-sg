import { names, slots, slotAt } from './inventory.js'
import { goods } from './vending.js'
import { packet } from './packets.js'

const icons = {
  bat: `<g transform="rotate(42)" stroke-width="2">
    <path fill="currentColor" fill-opacity=".16" d="M-6.5 -24Q-6.5 -29 0 -29T6.5 -24L6 -10C5 0 2.3 5 2.3 13V23Q7 28 0 28T-2.3 23V13C-2.3 5 -5 0 -6 -10Z"/>
    <path d="M-6 -21H6M-6 -17H6M-4 -5H4M-2 12L2 14M-2 16L2 18M-2 20L2 22"/>
  </g>`,
  tongs: `<g transform="rotate(42)" stroke-width="2">
    <path fill="currentColor" fill-opacity=".16" d="M-3 27L-8 -8L-9 -22L-4 -29L-5 -20L-4 -8L-1 22Z"/>
    <path fill="currentColor" fill-opacity=".16" d="M3 27L8 -8L9 -22L4 -29L5 -20L4 -8L1 22Z"/>
    <path d="M-3 27Q0 31 3 27"/>
  </g>`,
  case: `<g transform="rotate(-8)" stroke-width="2">
    <path fill="currentColor" fill-opacity=".16" d="M-25 -13Q-25 -17 -21 -17H21Q25 -17 25 -13V18Q25 22 21 22H-21Q-25 22 -25 18Z"/>
    <path d="M-8 -17V-24H8V-17M-14 -17V22M14 -17V22M-5 -17V22M5 -17V22"/>
  </g>`,
  hammer: `<g transform="rotate(38)" stroke-width="2">
    <path fill="currentColor" fill-opacity=".16" d="M-3 -14H3L4 27Q0 30 -4 27Z"/>
    <path fill="currentColor" fill-opacity=".16" d="M-11 -24H11L19 -19L11 -14H-11L-15 -17V-21Z"/>
    <path d="M-3 10H3M-3 15H3M-3 20H3M15 -4L9 6H15L10 16"/>
  </g>`,
  ruler: `<g transform="rotate(40)" stroke-width="2">
    <path fill="currentColor" fill-opacity=".16" d="M-3.500 -22H3.500V28H-3.500Z"/>
    <path fill="currentColor" fill-opacity=".16" d="M-15 -29H15V-22H-15Z"/>
    <path d="M-3.500 -14H0M-3.500 -7H1M-3.500 0H0M-3.500 7H1M-3.500 14H0M-3.500 21H1"/>
  </g>`,
  censer: `<g stroke-width="2">
    <path d="M0 -30V-22M-2 -24L-11 -5M2 -24L11 -5M0 -24V-15"/>
    <path fill="currentColor" fill-opacity=".16" d="M-11 -5Q-8 -15 0 -16Q8 -15 11 -5Z"/>
    <path fill="currentColor" fill-opacity=".16" d="M-13 -5H13Q13 6 6 11H-6Q-13 6 -13 -5Z"/>
    <path d="M-4 11V15H4V11M-8 17H8M15 -14q4 -4 0 -8t0 -8M20 -3q3 -3 0 -6"/>
  </g>`,
  horn: `<g transform="rotate(-18)" stroke-width="2">
    <path fill="currentColor" fill-opacity=".16" d="M-14 -7L12 -20V16L-14 5Z"/>
    <path fill="currentColor" fill-opacity=".16" d="M-23 -7H-14V5H-23Q-26 5 -26 2V-4Q-26 -7 -23 -7Z"/>
    <path d="M-19 5L-16 18H-9L-12 6M17 -9q5 7 0 14M22 -15q9 13 0 26"/>
  </g>`,
  hands: `<g transform="rotate(-12) scale(.92)" stroke-width="2.1">
    <path fill="currentColor" fill-opacity=".11" d="M-11 24C-11 14 -24 5 -24 -1Q-23 -6 -19 -4L-12 3V-16C-12 -22 -5 -22 -5 -16V-22C-5 -28 2 -28 2 -22V-19C2 -25 9 -25 9 -19V-13C9 -19 16 -19 16 -13V4C16 12 11 15 11 24Z"/>
    <path d="M-5 -16V-3M2 -19V-4M9 -13V-2M-12 3Q-4 6 -4 12M-11 19H11"/>
  </g>`,
}

function ring() {
  return slots
    .map((id, i) => {
      const angle = (i * 360) / slots.length
      // Leave a narrow gutter between sectors, rotate artwork back upright.
      return `<g class="sector" transform="rotate(${angle})">
      <path class="wedge" d="M194.06 -77.51A209 209 0 0 1 194.06 77.51L102.44 40.08A110 110 0 0 0 102.44 -40.08Z"/>
      <path class="rim" d="M190.9 -74.8A205 205 0 0 1 190.9 74.8"/>
      <g transform="translate(157 0) rotate(${-angle})">
        <path class="vacant" d="M-5 0H5"/>
        ${id ? `<g class="symbol">${icons[id]}</g>` : ''}
      </g>
      <path class="worn" d="M192 -4l4 4-4 4-4-4Z"/>
    </g>`
    })
    .join('')
}

export function inventoryWheel(bag, quest, canOpen, onPause) {
  const panel = document.getElementById('inventoryWheel')
  const button = document.getElementById('backpack')
  const dial = panel.querySelector('svg')
  const label = panel.querySelector('.hub strong')
  const status = panel.querySelector('.hub span')
  const pouch = document.getElementById('satchel')
  const places = document.getElementById('satchelCells')
  const words = document.getElementById('satchelText')
  const hint = panel.querySelector('p')
  dial.innerHTML = `<circle r="218" stroke="#e7c78b55" stroke-width=".75"/>
    <circle r="214" stroke="#ebe8dc70" stroke-width="3" stroke-dasharray=".75 6.72"/>
    <circle r="105" fill="#08121ae8" stroke="#adbcc452" stroke-width="1"/>
    ${ring()}`
  const sectors = dial.querySelectorAll('.sector')
  let holding = false,
    directed = false,
    start = 0,
    x = 0,
    y = 0,
    index = -1,
    freed = false,
    touched = null
  const locked = () => !!document.pointerLockElement
  function highlight(i) {
    index = i
    const id = i < 0 ? bag.equipped : slots[i]
    const available = bag.has(id)
    sectors.forEach((s, j) => {
      const owned = bag.has(slots[j])
      s.classList.toggle('available', owned)
      s.classList.toggle('chosen', i === j)
      s.classList.toggle('current', bag.equipped === slots[j])
    })
    label.textContent = available ? names[id] : 'Leer'
    status.textContent = !available ? 'Freies Fach' : id === bag.equipped ? 'Ausgerüstet' : 'Ausrüsten'
  }
  function instructions() {
    hint.textContent = holding
      ? 'Maus bewegen · Zum Auswählen loslassen'
      : 'Klick zum Auswählen oder Essen · Esc zurück'
    panel.classList.toggle('relative', holding || locked())
  }
  // The provisions next to the weapons.
  function fill() {
    places.innerHTML = quest.food.cells
      .map((c, i) => `<button type="button" data-place="${i}"${c ? ` aria-label="${goods[c.id].name}, ${c.n} Stück"` : ' disabled'}><kbd>${i + 1}</kbd>${c ? packet(c.id) + `<b>×${c.n}</b>` : ''}</button>`)
      .join('')
  }
  function tell(title, text) {
    words.firstElementChild.textContent = title
    words.lastElementChild.textContent = text
  }
  function inspect(i) {
    if (i === touched) return
    touched = i
    const cell = quest.food.cells[i]
    if (cell) tell(goods[cell.id].name, goods[cell.id].info)
    else tell(quest.food.empty ? 'Nichts zu essen' : 'Was brauchst du?', quest.food.empty ? 'Selectod-Automaten haben noch Vorräte.' : 'Klick zum Essen. Unterwegs mit 1 bis 4.')
  }
  // Nobody snacks in peace while somebody is after them.
  function eat(i, calm) {
    if (!calm) close()
    if (!quest.eat(i, calm) && calm) return tell(quest.note?.title || '', quest.note?.text || '')
    if (!calm) return
    fill()
    touched = null
    tell('Guten Appetit', quest.taste)
  }
  function open(hold) {
    if (!canOpen()) return
    holding = hold
    directed = false
    start = performance.now()
    x = y = 0
    fill()
    touched = null
    inspect(-1)
    onPause(true)
    panel.hidden = false
    // The bag needs a cursor. Held down, the wheel follows the direction instead.
    if (!hold && locked()) {
      freed = true
      document.exitPointerLock()
    }
    button.setAttribute('aria-expanded', 'true')
    document.body.classList.add('choosing')
    instructions()
    highlight(-1)
    panel.focus({ preventScroll: true })
  }
  function close(choose = false) {
    if (panel.hidden) return
    if (choose) bag.select(slots[index])
    holding = false
    panel.hidden = true
    button.classList.toggle('equipped', bag.equipped !== 'hands')
    button.setAttribute('aria-expanded', 'false')
    document.body.classList.remove('choosing')
    const back = freed
    freed = false
    onPause(false, back)
    document.getElementById('view').focus({ preventScroll: true })
  }
  function point(e) {
    const b = dial.getBoundingClientRect()
    const dx = e.clientX - b.left - b.width / 2,
      dy = e.clientY - b.top - b.height / 2
    return Math.hypot(dx, dy) > b.width * 0.48 ? -1 : slotAt(dx, dy, b.width * 0.23)
  }

  button.onclick = () => open(false)
  window.addEventListener('mousedown', (e) => {
    if (e.button !== 1 || !canOpen()) return
    e.preventDefault()
    if (panel.hidden) open(true)
    else close()
  })
  window.addEventListener('auxclick', (e) => {
    if (e.button === 1 && canOpen()) e.preventDefault()
  })
  window.addEventListener('mousemove', (e) => {
    if (panel.hidden) return
    if (!holding && !locked() && pouch.contains(e.target)) {
      if (index >= 0) highlight(-1)
      return inspect(+(e.target.closest('[data-place]')?.dataset.place ?? -1))
    }
    let i
    if (holding || locked()) {
      x += e.movementX
      y += e.movementY
      const clamp = Math.max(1, Math.hypot(x, y) / 85)
      x /= clamp
      y /= clamp
      i = slotAt(x, y, 12)
      if (i >= 0) directed = true
    } else i = point(e)
    if (i !== index) highlight(i)
  })
  window.addEventListener('mouseup', (e) => {
    if (e.button !== 1 || !holding) return
    e.preventDefault()
    // A short click without direction leaves the wheel open for a second click.
    if (!directed && index < 0 && performance.now() - start < 250) {
      holding = false
      instructions()
    } else close(true)
  })
  window.addEventListener(
    'click',
    (e) => {
      if (panel.hidden) return
      e.preventDefault()
      e.stopPropagation()
      if (holding) return
      if (!locked() && pouch.contains(e.target)) {
        const cell = e.target.closest('[data-place]:not([disabled])')
        if (cell) eat(+cell.dataset.place, !quest.danger)
        return
      }
      if (!locked()) highlight(point(e))
      close(true)
    },
    true,
  )
  window.addEventListener('blur', () => close())
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) close()
  })
  document.addEventListener('pointerlockchange', () => {
    if (!locked() && !freed) close()
    instructions()
  })
  return {
    get active() {
      return !panel.hidden
    },
    key(e) {
      if (panel.hidden && (e.code !== 'KeyI' || !canOpen())) return false
      e.preventDefault()
      if (e.repeat) return true
      if (panel.hidden) open(false)
      else if (e.code === 'Escape' || e.code === 'KeyI') close()
      else if (/^(Digit|Numpad)[1-4]$/.test(e.code)) eat(+e.code.at(-1) - 1, !quest.danger)
      else if (e.code === 'Enter' || e.code === 'Space') close(true)
      else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        const owned = slots.flatMap((id, i) => (id && bag.has(id) ? i : []))
        const from = owned.indexOf(index < 0 ? slots.indexOf(bag.equipped) : index)
        highlight(owned[(from + (e.code === 'ArrowRight' ? 1 : owned.length - 1)) % owned.length])
      }
      return true
    },
  }
}
