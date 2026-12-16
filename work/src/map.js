import { clamp } from './utils'
import { routes, sections } from './timetable'
import { inTown } from './terrain'
import border from '../assets/edge.json'
function pin(ctx, x, y, size, rotation = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rotation)
  ctx.shadowColor = '#091b31'
  ctx.shadowBlur = 6
  ctx.beginPath()
  ctx.moveTo(0, -size)
  ctx.lineTo(size * 0.74, size * 0.79)
  ctx.lineTo(0, size * 0.48)
  ctx.lineTo(-size * 0.74, size * 0.79)
  ctx.closePath()
  ctx.fillStyle = '#e6a843'
  ctx.strokeStyle = 'white'
  ctx.lineWidth = 3
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

export function mapDisplay(player, land) {
  const chart = document.querySelector('#mapCanvas')
  const context = chart.getContext('2d')
  const hint = document.querySelector('#mapHint')
  const plus = document.querySelector('#zoomIn')
  const minus = document.querySelector('#zoomOut')
  const fit = document.querySelector('#fitMap')
  let width, height, minScale
  const center = { x: 0, y: 0 }
  const xs = border.map(([x]) => x), zs = border.map(([, z]) => z)
  const left = Math.min(...xs), right = Math.max(...xs)
  const top = Math.min(...zs), bottom = Math.max(...zs)
  const maxScale = 8
  const view = { x: 0, z: 0, k: 0 }
  const labels = [
    ['Winkeln', -5270, 1420],
    ['Bruggen', -3540, 1040],
    ['Lachen', -2500, 55],
    ['Stiftsbezirk', 72, 94],
    ['St. Fiden', 1650, -1290],
    ['Heiligkreuz', 1600, -2120],
    ['Rotmonten', 230, -2090],
    ['St. Georgen', 410, 1100],
    ['Bahnhof', -556, 185],
  ]
  const core = [
    ['Marktplatz / Bohl', -17, -244],
    ['Bahnhof', -470, 106],
    ['West', -586, 194],
    ['Klosterplatz', 114, 76],
    ['St. Laurenzen', 69, -53],
    ['Kathedrale', 17, 119],
    ['Oberer Graben', -184, -24],
    ['Schmiedgasse', -52, 18],
  ]
  function draw() {
    const m = view
    plus.disabled = m.k >= maxScale
    minus.disabled = m.k <= minScale
    const sx = (x) => (x - m.x) * m.k,
      sz = (z) => (z - m.z) * m.k
    const c = context
    c.fillStyle = '#0c1722'
    c.fillRect(0, 0, width, height)
    c.save()
    c.beginPath()
    for (const [x, z] of border) c.lineTo(sx(x), sz(z))
    c.closePath()
    c.strokeStyle = '#e8c68a'
    c.lineWidth = 5
    c.stroke()
    c.clip()
    c.drawImage(land.hill, sx(-7200), sz(-4600), 13000 * m.k, 9000 * m.k)
    // Both orthophotos use the same LV95 coordinates. Blend in detail, keeping the outskirts.
    if (m.k > 0.2) {
      c.globalAlpha = Math.min(1, (m.k - 0.2) / 0.36)
      c.drawImage(land.court.image, sx(-1000), sz(-500), 1600 * m.k, 1200 * m.k)
      c.globalAlpha = 1
    }
    c.fillStyle = '#10253966'
    c.fillRect(0, 0, width, height)
    const dot = (p, r, fill) => {
      c.beginPath()
      c.arc(sx(p.x), sz(p.z), r, 0, Math.PI * 2)
      c.fillStyle = fill
      c.fill()
      c.strokeStyle = '#19212a'
      c.lineWidth = 2
      c.stroke()
    }
    c.lineCap = 'round'
    for (const [i, track] of sections.entries()) {
      if ([2, 5, 8, 11].includes(i)) continue
      c.beginPath()
      for (const [j, p] of track.entries()) {
        if (i === 0 && j > 591 && j < 1313 && Math.floor(j / 40) % 2) c.moveTo(sx(p.x), sz(p.z))
        else c.lineTo(sx(p.x), sz(p.z))
      }
      c.lineWidth = 5
      c.strokeStyle = '#231e20'
      c.stroke()
      c.lineWidth = 3
      c.strokeStyle = '#e9b76a'
      c.stroke()
    }
    for (const d of routes[0].stops) dot(routes[0].at(d), m.k > 0.5 ? 8 : 6, '#ffefd4')
    for (const run of player.trains.active) {
      if (run.s > 591 && run.s < 1313) continue
      dot(run, 11, '#b92924')
      const next = routes[run.side].at(run.s + run.side * -8 + 4)
      c.save()
      c.translate(sx(run.x), sz(run.z))
      c.rotate(Math.atan2(next.z - run.z, next.x - run.x))
      c.fillStyle = 'white'
      c.beginPath()
      c.moveTo(6, 0)
      c.lineTo(-4, -5)
      c.lineTo(-4, 5)
      c.fill()
      c.restore()
    }
    c.restore()
    c.save()
    c.font = (innerWidth < 600 ? '700 23px' : '700 30px') + ' barlow,sans-serif'
    c.textAlign = 'center'
    c.shadowColor = '#010512'
    c.shadowBlur = 6
    c.fillStyle = '#f9f6ed'
    c.lineWidth = 5
    c.lineJoin = 'round'
    c.strokeStyle = '#0a1929b0'
    const occupied = []
    const names = m.k < 0.38 ? labels : [...core, ...labels.filter(([name]) => !['Bahnhof', 'Stiftsbezirk'].includes(name))]
    for (const [label, x, z] of names) {
      const px = sx(x), py = sz(z) + 38
      const half = c.measureText(label).width / 2 + 9
      if (px < half || px > width - half || py < 38 || py > height - 20) continue
      if (occupied.some(([u, v, w]) => Math.abs(px - u) < w + half && Math.abs(py - v) < 46)) continue
      occupied.push([px, py, half])
      c.strokeText(label, px, py)
      c.fillText(label, px, py)
    }
    pin(c, sx(player.p.x), sz(player.p.z), 25, player.yaw)
    c.fillStyle = '#ffdda4'
    c.fillText('N', 48, 52)
    c.fillRect(46, 61, 4, 49)
    const metres = [1000, 500, 200, 100, 50, 20, 10].find(d => d * m.k <= 180)
    const bar = metres * m.k
    c.fillRect(width - 50 - bar, height - 46, bar, 6)
    c.fillText(metres === 1000 ? '1 km' : metres + ' m', width - 50 - bar * 0.5, height - 58)
    c.restore()
  }

  let pending = false
  const pointers = new Map()
  let dragged = false
  // Match the canvas to its actual frame, keeping one common scale for both axes.
  function resize() {
    const rect = chart.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const density = Math.min(2, 4096 / rect.width, 3072 / rect.height)
    const w = Math.round(rect.width * density), h = Math.round(rect.height * density)
    if (width === w && height === h) return
    const fitted = !view.k || view.k === minScale
    const previous = { ...center }
    width = chart.width = w
    height = chart.height = h
    center.x = width / 2
    center.y = height / 2
    minScale = 0.96 * Math.min(width / (right - left), height / (bottom - top))
    if (fitted) fitCity()
    else transform(previous, center, 1)
  }
  new ResizeObserver(resize).observe(chart)
  function fitCity() {
    view.k = minScale
    view.x = (left + right - width / view.k) / 2
    view.z = (top + bottom - height / view.k) / 2
    draw()
  }
  function reset() {
    pointers.clear()
    dragged = false
    chart.classList.remove('dragging')
    hint.textContent = matchMedia('(pointer: coarse)').matches
      ? 'Zwei Finger zum Zoomen · Ziehen zum Verschieben · Tippen zum Teleportieren'
      : 'Mausrad zum Zoomen · Ziehen zum Verschieben · Klick zum Teleportieren'
    resize()
    fitCity()
  }
  // Keep the world point under the cursor (or between two fingers) fixed during zoom.
  function transform(from, to, factor) {
    const k = clamp(view.k * factor, minScale, maxScale)
    const limit = (pos, a, b, size) => {
      const center = (a + b - size) / 2
      const radius = Math.max(0, (b - a - size * 0.84) / 2)
      return clamp(pos, center - radius, center + radius)
    }
    view.x = limit(view.x + from.x / view.k - to.x / k, left, right, width / k)
    view.z = limit(view.z + from.y / view.k - to.y / k, top, bottom, height / k)
    view.k = k
    if (k === minScale) {
      view.x = (left + right - width / k) / 2
      view.z = (top + bottom - height / k) / 2
    }
    if (!pending) {
      pending = true
      requestAnimationFrame(() => {
        pending = false
        draw()
      })
    }
  }
  function point(e) {
    const r = chart.getBoundingClientRect()
    return { x: (e.clientX - r.left) * width / r.width, y: (e.clientY - r.top) * height / r.height }
  }
  plus.onclick = () => transform(center, center, 1.7)
  minus.onclick = () => transform(center, center, 1 / 1.7)
  fit.onclick = reset
  chart.addEventListener('wheel', e => {
    e.preventDefault()
    const cursor = point(e)
    const delta = e.deltaY * [1, 16, 400][e.deltaMode]
    transform(cursor, cursor, Math.exp(-clamp(delta * 0.0025, -0.7, 0.7)))
  }, { passive: false })

  function gesture() {
    const [a, b] = pointers.values()
    if (!b) return { ...a, span: 1 }
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }
  }
  chart.onpointerdown = e => {
    if (e.button !== 0 || pointers.size >= 2) return
    dragged = pointers.size > 0
    pointers.set(e.pointerId, point(e))
    chart.setPointerCapture(e.pointerId)
  }
  chart.onpointermove = e => {
    if (!pointers.has(e.pointerId)) return
    const from = gesture(), p = point(e)
    if (!dragged && Math.hypot(p.x - from.x, p.y - from.y) * chart.clientWidth / width < 5) return
    dragged = true
    chart.classList.add('dragging')
    pointers.set(e.pointerId, p)
    const to = gesture()
    transform(from, to, to.span / from.span)
  }
  chart.onlostpointercapture = e => {
    pointers.delete(e.pointerId)
    if (!pointers.size) chart.classList.remove('dragging')
  }
  return {
    draw: reset,
    get dragged() { return dragged },
    target(event) {
      const p = point(event)
      const x = view.x + p.x / view.k
      const z = view.z + p.y / view.k
      if (inTown(x, z)) return { x, z, yaw: player.yaw, pitch: 0.01 }
    },
  }
}
