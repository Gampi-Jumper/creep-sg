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
  const level = document.querySelector('#scale')
  const width = chart.width,
    height = chart.height
  const local = { x: -721, z: -359, k: 1.246 }
  const city = { x: -6500, z: -3530, k: 0.12 }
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
  let view = local
  function inside(x, z, m) {
    return x > m.x && z > m.z && x < m.x + width / m.k && z < m.z + height / m.k
  }
  function draw(m) {
    view = m
    level.textContent = m === local ? 'Gesamte Stadt' : 'Stadtzentrum'
    const sx = (x) => (x - m.x) * m.k,
      sz = (z) => (z - m.z) * m.k
    const c = context
    c.fillStyle = '#101c26'
    c.fillRect(0, 0, width, height)
    c.save()
    c.beginPath()
    for (const [x, z] of border) c.lineTo(sx(x), sz(z))
    c.closePath()
    c.strokeStyle = '#e8c68a'
    c.lineWidth = 5
    c.stroke()
    c.clip()
    c.filter = 'saturate(.48) contrast(1.1)'
    if (m === local) c.drawImage(land.court.image, sx(-1000), sz(-500), 1600 * m.k, 1200 * m.k)
    else c.drawImage(land.hill, sx(-7200), sz(-4600), 13000 * m.k, 9000 * m.k)
    c.filter = 'none'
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
    for (const d of routes[0].stops) dot(routes[0].at(d), m === local ? 8 : 6, '#ffefd4')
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
    c.font = (innerWidth < 600 ? '700 37px' : '700 29px') + ' barlow,sans-serif'
    c.textAlign = 'center'
    c.shadowColor = '#010512'
    c.shadowBlur = 6
    c.fillStyle = '#f9f6ed'
    c.lineWidth = 5
    c.lineJoin = 'round'
    c.strokeStyle = '#0a1929b0'
    for (const [label, x, z] of m === local ? core : labels) {
      c.strokeText(label, sx(x), sz(z) + 38)
      c.fillText(label, sx(x), sz(z) + 38)
    }
    pin(c, sx(player.p.x), sz(player.p.z), 25, player.yaw)
    c.fillStyle = '#ffdda4'
    c.fillText('N', 1308, 52)
    c.fillRect(1306, 61, 4, 49)
    c.fillStyle = 'white'
    const bar = m === local ? 100 * m.k : 1000 * m.k
    c.fillRect(1310 - bar, 854, bar, 6)
    c.fillText(m === local ? '100 m' : '1 km', 1310 - bar * 0.5, 842)
    c.restore()
  }
  level.onclick = () => draw(view === local ? city : local)
  return {
    draw: () => draw(inside(player.p.x, player.p.z, local) ? local : city),
    target(event) {
      const r = chart.getBoundingClientRect()
      const x = view.x + (width * (event.clientX - r.left)) / r.width / view.k
      const z = view.z + (height * (event.clientY - r.top)) / r.height / view.k
      if (inTown(x, z)) return { x, z, yaw: player.yaw, pitch: 0.01 }
    },
  }
}
