import * as T from 'three'
import { clamp } from './utils.js'

const results = { turn: 'Gewendet ✓', serve: 'Serviert ✓', early: 'Zu früh!', burnt: 'Verbrannt', stolen: 'Gestohlen' }
// What to do with a sausage right now, in one or two words.
export function advice(s, plan) {
  if (s.marked > 0) return [results[s.mark], s.mark]
  if (s.state !== 'cooking') return null
  if (s.heat < plan.golden) return ['Warten', 'wait']
  return [s.side ? 'Servieren' : 'Wenden', plan.burnt - s.heat < 1.8 ? 'golden alarm' : 'golden']
}

// A small gauge above each sausage. Returns true when a golden one is out of sight.
export function grillLabels(root, meat) {
  const labels = meat.map(() => {
    const el = document.createElement('div')
    el.className = 'wurst'
    el.hidden = true
    el.innerHTML = '<p><kbd>E</kbd><b></b></p><i><u></u></i><span><s></s><s></s></span><em></em>'
    root.append(el)
    return { el, key: el.querySelector('kbd'), word: el.querySelector('b'), stem: el.querySelector('em'), sides: el.querySelectorAll('s') }
  })
  const point = new T.Vector3()
  return ({ run: current, atGrill, thief }, camera) => {
    const run = current?.sausages ? current : null
    const width = innerWidth, height = innerHeight
    const project = (m, z) => {
      point.set(m.position.x, 1.05, z)
      m.parent.localToWorld(point).applyMatrix4(camera.matrixWorldInverse)
      const depth = -point.z
      point.applyMatrix4(camera.projectionMatrix)
      return { x: ((point.x + 1) * width) / 2, y: ((1 - point.y) * height) / 2, depth }
    }
    const shown = []
    let unseen = false
    camera.updateMatrixWorld()
    const next = run?.next
    meat.forEach((m, i) => {
      const s = run?.sausages[i], label = labels[i]
      const text = s && advice(s, run.plan)
      let ok = !!text
      if (ok) {
        const a = project(m, -0.17), b = project(m, 0.17), middle = project(m, 0)
        // Space between two neighbours in pixels decides how much fits.
        const space = (0.2 * camera.projectionMatrix.elements[5] * height) / 2 / Math.max(0.3, middle.depth)
        const far = a.y < b.y ? a : b
        const at = Math.abs(a.y - b.y) > Math.abs(a.x - b.x) ? far : { x: middle.x, y: far.y }
        ok = middle.depth > 0.3 && middle.depth < 20 && at.x > 20 && at.x < width - 20 && at.y > 60 && at.y < height + 60
        if (!ok && s === next && text[1].startsWith('golden')) unseen = true
        // From across the square only the urgent one is readable.
        if (ok && space < 44 && s !== next && !(s.marked > 0)) ok = false
        if (ok) shown.push({ label, s, text, x: at.x, y: at.y, scale: clamp(space / 78, 1.05, 1.45) })
      }
      label.el.hidden = !ok
    })
    // Seen from the side the gauges would cover each other. Stack them upwards.
    shown.sort((a, b) => b.y - a.y)
    const placed = []
    for (const g of shown) {
      const w = 106 * g.scale, h = 52 * g.scale
      let y = Math.min(g.y - 10, height - 150)
      for (const o of placed) if (Math.abs(o.x - g.x) < (w + o.w) / 2 && y > o.y - o.h && y - h < o.y) y = o.y - o.h
      placed.push({ x: g.x, y, w, h })
      const { label, s, text } = g, { golden, burnt } = run.plan
      const theft = s === next && thief && !(s.marked > 0)
      const name = 'wurst ' + text[1] + (s === next ? ' next' : '') + (theft ? ' theft' : '')
      if (label.el.className !== name) label.el.className = name
      const word = theft ? 'Wird geklaut!' : text[0]
      if (label.word.textContent !== word) label.word.textContent = word
      label.key.hidden = theft || !(s === next && atGrill && text[1].startsWith('golden'))
      label.el.style.setProperty('--heat', (100 * Math.min(1, s.heat / burnt)).toFixed(1) + '%')
      label.el.style.setProperty('--golden', ((100 * golden) / burnt).toFixed(1) + '%')
      label.sides[0].className = s.side || s.state === 'served' ? 'done' : ''
      label.sides[1].className = s.state === 'served' ? 'done' : ''
      label.el.style.transform = `translate(${g.x.toFixed(1)}px,${y.toFixed(1)}px) scale(${g.scale.toFixed(3)}) translate(-50%,-100%)`
      label.stem.style.height = Math.max(0, (g.y - y) / g.scale).toFixed(0) + 'px'
    }
    return unseen
  }
}
