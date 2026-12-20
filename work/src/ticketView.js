import * as T from 'three'

const signs = { open: '?', restless: '!', fine: '✓' }
// The ticket in the hand of the inspector, and a sign above every passenger nearby.
export function ticketView(root) {
  const $ = (id) => document.getElementById(id)
  const pool = Array.from({ length: 14 }, () => {
    const el = document.createElement('div')
    el.hidden = true
    root.append(el)
    return el
  })
  const point = new T.Vector3()
  let last = ''
  function card(view) {
    const key = JSON.stringify(view)
    if (key === last) return
    last = key
    $('ticket').hidden = !view
    if (!view) return
    $('ticketKind').textContent = view.kind
    $('ticketName').textContent = view.name
    $('ticketRows').innerHTML = view.rows.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')
    $('ticketStamp').hidden = !view.stamp
    $('ticketWords').textContent = view.words
    const { verdict } = view
    $('ticketKeys').hidden = !!verdict || !!view.boss
    $('ticketVerdict').hidden = !verdict
    $('ticket').className = verdict ? (verdict.right ? 'right' : 'wrong') : view.boss ? 'cold' : ''
    if (!verdict) return
    $('ticketVerdict').children[0].textContent = verdict.head
    $('ticketVerdict').children[1].textContent = verdict.why
  }
  return ({ tram, run }, camera) => {
    const active = run?.kind === 'tram'
    card(active ? tram.card && { ...tram.card } : null)
    const labels = active ? tram.labels : []
    if (labels.length) camera.updateMatrixWorld()
    pool.forEach((el, i) => {
      const label = labels[i]
      let show = !!label
      if (show) {
        point.copy(label.at)
        point.y += 1.5
        point.applyMatrix4(camera.matrixWorldInverse)
        const depth = -point.z
        point.applyMatrix4(camera.projectionMatrix)
        show = depth > 0.35 && Math.abs(point.x) < 1 && Math.abs(point.y) < 1
        if (show) {
          const name = 'guest ' + label.state + (label.chosen ? ' chosen' : '')
          if (el.className !== name) el.className = name
          if (el.textContent !== signs[label.state]) el.textContent = signs[label.state]
          const scale = Math.max(0.55, Math.min(1.2, 2.2 / depth))
          el.style.transform = `translate(${(((point.x + 1) * innerWidth) / 2).toFixed(1)}px,${(((1 - point.y) * innerHeight) / 2).toFixed(1)}px) scale(${scale.toFixed(3)}) translate(-50%,-100%)`
        }
      }
      el.hidden = !show
    })
  }
}
