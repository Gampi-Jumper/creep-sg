import { trackMap } from './railNetwork.js'
import {arena} from './arenaPlan.js'
import {belts,doors as shoppingDoors} from './mallPlan.js'
import {flights, run, halfWidth} from './schoolPlan.js'
import {gbs,schoolDoors} from './venuePlan.js'
import { stops as halts } from './extraBus.js'
import { columns, rows, mapArea } from './exploration.js'
import names from '../assets/names.json'
import { sites } from './sites'
import { canvas, clamp } from './utils'
import { routes, sections, stopNames } from './timetable'
import { inTown } from './terrain'
import { machines } from './questSites.js'
import { place } from './schulzimmer.js'
import { candles, church, hall, rounds, solids } from './cathedralPlan.js'

const hallSpot = place.machine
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

// Unexplored cells as an opaque grey mask. Scaling it up softens the edges.
function veil(explored) {
  const image = document.createElement('canvas')
  image.width = columns
  image.height = rows
  const c = image.getContext('2d')
  let revision = -1
  return () => {
    if (revision === explored.revision) return image
    revision = explored.revision
    const data = c.createImageData(columns, rows)
    for (let v = 0, i = 0; v < rows; v++)
      for (let u = 0; u < columns; u++, i += 4) {
        data.data[i] = data.data[i + 1] = data.data[i + 2] = 30
        data.data[i + 3] = explored.has(u, v) ? 0 : 255
      }
    c.putImageData(data, 0, 0)
    return image
  }
}

// Both maps use the same metre-based track, including the dashed Ruckhaldetunnel.
function railway() {
  const drawNetwork = trackMap()
  const path = new Path2D()
  for (const [i, track] of sections.entries()) {
    if ([2, 5, 8, 11].includes(i)) continue
    for (const [j, p] of track.entries()) {
      if (!j || (i === 0 && j > 591 && j < 1313 && Math.floor(j / 40) % 2)) path.moveTo(p.x, p.z)
      else path.lineTo(p.x, p.z)
    }
  }
  return (c, scale) => {
    drawNetwork(c, scale)
    c.lineCap = 'round'
    c.lineWidth = 5 / scale
    c.strokeStyle = '#231e20'
    c.stroke(path)
    c.lineWidth = 3 / scale
    c.strokeStyle = '#e9b76a'
    c.stroke(path)
  }
}

// A small Selectod on the map: red box, lit glass, dark once it is sold out.
function vendor(c, x, y, size, bare) {
  const w = size * 0.72
  c.save()
  c.shadowColor = '#020a12'
  c.shadowBlur = 5
  c.fillStyle = bare ? '#54423f' : '#c22f26'
  c.strokeStyle = bare ? '#a59c90' : '#fff0d6'
  c.lineWidth = Math.max(1.5, size * 0.09)
  c.beginPath()
  c.roundRect(x - w / 2, y - size / 2, w, size, size * 0.13)
  c.fill()
  c.shadowBlur = 0
  c.stroke()
  c.fillStyle = bare ? '#2b2726' : '#bff0dd'
  c.fillRect(x - w * 0.3, y - size * 0.34, w * 0.42, size * 0.46)
  c.fillStyle = bare ? '#2b2726' : '#ffe19a'
  c.fillRect(x + w * 0.2, y - size * 0.34, w * 0.13, size * 0.16)
  c.fillStyle = '#180b09'
  c.fillRect(x - w * 0.3, y + size * 0.22, w * 0.42, size * 0.13)
  c.restore()
}

// The way to the current mission, a cold light on the rim that turns with the view.
function bearing(c, { p, yaw }, target, time) {
  const dx = target.x - p.x, dz = target.z - p.z
  if (Math.hypot(dx, dz) < 3) return
  c.save()
  c.translate(200, 200)
  c.rotate(Math.atan2(dx, -dz) - yaw)
  c.translate(0, -172)
  c.shadowColor = '#5fe9f5'
  c.shadowBlur = 16 + 7 * Math.sin(time * 3)
  c.beginPath()
  c.moveTo(0, -25)
  c.lineTo(24, 18)
  c.lineTo(0, 7)
  c.lineTo(-24, 18)
  c.closePath()
  c.fillStyle = '#8ff4ff'
  c.fill()
  c.shadowBlur = 0
  c.lineWidth = 3
  c.strokeStyle = '#06222b'
  c.stroke()
  c.restore()
}

function miniMap(player, land, stops, drawRails, game, quest) {
  // Upright in every direction, whatever the map around it does
  const stand = (c, m, x, z, turn, zoom) => {
    c.save()
    c.translate(x, z)
    c.rotate(turn)
    c.scale(1 / zoom, 1 / zoom)
    vendor(c, 0, 0, 38, quest.shelf(m).every((item) => !item))
    c.restore()
  }
  const c = document.querySelector('#radar').getContext('2d')
  const tile = canvas(768)
  const scale = 1.48
  let origin, last = -1
  // Cache a 384 m square. Only the compass, player and nearby trains move between refreshes.
  function refresh(p) {
    origin = p.clone()
    tile.save()
    tile.fillStyle = '#102330'
    tile.fillRect(0, 0, 768, 768)
    tile.translate(384, 384)
    tile.scale(2, 2)
    tile.translate(-p.x, -p.z)
    tile.drawImage(land.hill, -7200, -4600, 13000, 9000)
    tile.drawImage(land.court.image, -1000, -500, 1600, 1200)
    tile.fillStyle = '#081e2ab0'
    tile.fillRect(p.x - 192, p.z - 192, 384, 384)
    land.network.drawRoads(tile,p.x-192,p.z-192,384,384,2)
    land.spans.draw(tile)
    // Project the upward-facing triangles of the nearby building meshes onto the street plan.
    for (const { x, z, points: a, structure } of player.city.nearby) {
      tile.save()
      tile.translate(x, z)
      tile.scale(1 / 50, 1 / 50)
      for (let i = 0; i < a.length;) {
        const n = a[i], kind = a[i + 2]
        const id = a[i + 3]
        i += 4
        if (structure.omitted.has(id)) {
          i += n * 9
          continue
        }
        tile.beginPath()
        for (let j = 0; j < n; j++, i += 9) {
          const dx = a[i + 3] - a[i], dz = a[i + 5] - a[i + 2]
          if (dz * (a[i + 6] - a[i]) <= dx * (a[i + 8] - a[i + 2])) continue
          tile.moveTo(a[i], a[i + 2])
          tile.lineTo(a[i + 3], a[i + 5])
          tile.lineTo(a[i + 6], a[i + 8])
          tile.closePath()
        }
        tile.fillStyle = kind ? '#abaf9f' : '#768d9a'
        tile.fill()
      }
      tile.restore()
    }
    drawRails(tile, 1)
    for (const stop of stops) {
      tile.beginPath()
      tile.arc(stop.x, stop.z, 5, 0, 2 * Math.PI)
      tile.fillStyle = '#ffeed1'
      tile.fill()
      tile.strokeStyle = '#122234'
      tile.lineWidth = 2
      tile.stroke()
    }
    tile.restore()
  }

  const shade = c.createRadialGradient(200, 200, 82, 200, 200, 200)
  shade.addColorStop(0, '#04131f00')
  shade.addColorStop(1, '#04131faa')
  return time => {
    const { p, yaw } = player
    if (player.coach) {
      // Behind the dark windows only the way to the next stop is known.
      const { from, to, age, length } = player.coach.ride
      const { x, z } = halts[from].field, dx = halts[to].field.x - x, dz = halts[to].field.z - z
      const k = Math.min(1, age / length), size = 236 / Math.hypot(dx, dz)
      const at = (s) => [(s - 0.5) * dx * size, (s - 0.5) * dz * size]
      c.fillStyle = '#0d1c23'
      c.fillRect(0, 0, 400, 400)
      c.save()
      c.translate(200, 200)
      c.rotate(-yaw)
      c.lineCap = 'round'
      for (const [color, width, end] of [['#4c6472', 15, 1], ['#e8b04a', 9, k]]) {
        c.beginPath()
        c.moveTo(...at(0))
        c.lineTo(...at(end))
        c.strokeStyle = color
        c.lineWidth = width
        c.stroke()
      }
      for (const s of [0, 1]) {
        c.beginPath()
        c.arc(...at(s), 15, 0, 7)
        c.fillStyle = '#ffeed1'
        c.fill()
        c.strokeStyle = '#122234'
        c.lineWidth = 6
        c.stroke()
      }
      c.translate(...at(k))
      c.rotate(yaw)
      pin(c, 0, 0, 26)
      c.restore()
      c.fillStyle = shade
      c.fillRect(0, 0, 400, 400)
      // Afterwards the streets have to be drawn anew.
      origin = null
      return
    }
    if (player.church) {
      const { x, z } = player.church
      c.fillStyle = '#0d1c23'
      c.fillRect(0, 0, 400, 400)
      c.save()
      c.translate(200, 200)
      c.rotate(-yaw - church.angle)
      c.scale(8.5, 8.5)
      c.translate(-x, -z)
      c.fillStyle = '#526367'
      c.fillRect(-hall.end, -hall.half, 2 * hall.end, 2 * hall.half)
      c.beginPath()
      c.arc(0, 0, hall.round, 0, 7)
      c.fill()
      c.fillStyle = '#17252b'
      for (const [u, v, w, d] of solids) c.fillRect(u - w / 2, v - d / 2, w, d)
      for (const [u, v, r] of rounds) {
        c.beginPath()
        c.arc(u, v, r, 0, 7)
        c.fill()
      }
      // Burning candles in gold, the others grey. The eternal light is always red.
      const lit = quest.mass.lit
      candles.forEach((k, i) => {
        c.beginPath()
        c.arc(k.x, k.z, lit[i] ? 0.8 : 0.55, 0, 7)
        c.fillStyle = lit[i] ? '#ffc65a' : '#7a776c'
        c.fill()
        c.strokeStyle = lit[i] ? '#fff3c8' : '#22282a'
        c.lineWidth = 0.18
        c.stroke()
      })
      c.beginPath()
      c.arc(0, 0, 0.7, 0, 7)
      c.fillStyle = '#e0352b'
      c.fill()
      const run = quest.mass.run
      if (run?.sneaking) {
        const {x,z,r} = run.goal
        c.beginPath()
        c.arc(x,z,r,0,Math.PI*2)
        c.fillStyle='#ffcd69'
        c.fill()
        for (const h of run.hazards) {
          c.fillStyle = h.spent ? '#9d705b' : '#e19757'
          c.fillRect(h.x-h.depth/2,h.center-h.width/2,h.depth,h.width)
        }
      }
      c.restore()
      c.fillStyle = shade
      c.fillRect(0, 0, 400, 400)
      pin(c, 200, 200, 26)
      if (quest.target) bearing(c, player, quest.target, time)
      return
    }
    if (player.school || player.mall) {
      const {x,z,levels,floor}=player.school || player.mall
      c.fillStyle='#0d1c23'
      c.fillRect(0,0,400,400)
      c.save()
      c.translate(200,200)
      c.rotate(-yaw-(player.mall?arena:gbs).angle)
      const scale=player.mall?6:13
      c.scale(scale,scale)
      c.translate(-x,-z)
      c.fillStyle='#526367'
      for (const [l,r,b,t] of levels[floor].areas) c.fillRect(l,b,r-l,t-b)
      c.fillStyle='#ddba82'
      if(player.mall){
        for(const belt of belts) if(floor===belt.top || floor===belt.top-1) {
          for(const side of [-1,1]) c.fillRect(belt.start,side*2.13-1,belt.end-belt.start,2)
        }
        if(floor===0) for(const door of shoppingDoors) c.fillRect(door.x-(door.dx?0:2.6),door.z-(door.dz?0:2.6),door.dx?1:5.2,door.dz?1:5.2)
      } else for (const stair of flights) if(floor<=stair.top){
        for(let i=0;i<18;i++) c.fillRect(stair.start+stair.dir*i*run/18,stair.z-halfWidth,.2*stair.dir,halfWidth*2)
      }
      if(!floor && !player.mall)for(const door of schoolDoors)c.fillRect(door.x-door.width*door.dz/2,door.z-door.width*door.dx/2,door.dx*.4+door.dz*door.width,door.dz*.4+door.dx*door.width)
      c.fillStyle='#17252b'
      for(const [u,v,w,h] of levels[floor].solids)c.fillRect(u-w/2,v-h/2,w,h)
      if(player.school && !floor)for(const m of machines)if(m.indoors)stand(c,m,hallSpot.x,hallSpot.z,yaw+gbs.angle,scale)
      if(!floor)for(const a of game.guests) {
        if(!a.deck?.room || !a.health || a.gone || !a.p.at)continue
        // Whoever follows the megaphone has the colour of the scarf.
        if(a.fan){
          c.beginPath()
          c.arc(a.p.at.x,a.p.at.z,a.fan==='wild'?.95:.75,0,7)
          c.fillStyle={wild:'#ff4a35',led:'#58d67f',lured:'#ffb347'}[a.fan]||'#b9b4a6'
          c.fill()
          continue
        }
        c.beginPath()
        c.arc(a.p.at.x,a.p.at.z,a.tutor?.62:.4,0,7)
        c.fillStyle=a.calm && !a.tutor?'#a8262c':'#ff4a35'
        c.fill()
        if(a.tutor){
          c.strokeStyle='#fff0e8'
          c.lineWidth=.16
          c.stroke()
        }
      }
      c.restore()
      c.fillStyle=shade
      c.fillRect(0,0,400,400)
      pin(c,200,200,26)
      if (quest.target) bearing(c, player, quest.target, time)
      return
    }
    const updateTile = !origin || Math.hypot(p.x - origin.x, p.z - origin.z) > 48
    if (!updateTile && time - last < 1 / 30) return
    if (updateTile) refresh(p)
    last = time
    c.save()
    c.translate(200, 200)
    c.rotate(-yaw)
    c.scale(scale, scale)
    c.drawImage(tile.canvas, origin.x - p.x - 192, origin.z - p.z - 192, 384, 384)
    for (const train of player.trains.active) {
      if ((train.s > 591 && train.s < 1313) || player.ride?.matches(train)) continue
      c.beginPath()
      c.arc(train.x - p.x, train.z - p.z, 6, 0, 2 * Math.PI)
      // Gold like the line, as red belongs to the infected.
      c.fillStyle = '#e8b04a'
      c.fill()
      c.strokeStyle = '#2b1d08'
      c.lineWidth = 1.5
      c.stroke()
    }
    for (const m of machines) if (!m.indoors && Math.hypot(m.x - p.x, m.z - p.z) < 150) stand(c, m, m.x - p.x, m.z - p.z, yaw, scale)
    // The infected, brighter once they are after somebody.
    for (const one of game.marks(p, 140)) {
      c.beginPath()
      c.arc(one.x - p.x, one.z - p.z, one.alert ? 6.6 : 5.2, 0, 2 * Math.PI)
      c.fillStyle = one.alert ? '#ff4a35' : '#d3232d'
      c.fill()
      c.strokeStyle = one.alert ? '#fff0e8' : '#2a0508'
      c.lineWidth = 1.4
      c.stroke()
    }
    const { target } = quest
    if (target && Math.hypot(target.x - p.x, target.z - p.z) < 140) {
      c.beginPath()
      c.arc(target.x - p.x, target.z - p.z, 6.5, 0, 2 * Math.PI)
      c.fillStyle = '#5fe9f55c'
      c.fill()
      c.strokeStyle = '#b8fbff'
      c.lineWidth = 2.4
      c.stroke()
    }
    c.restore()
    c.fillStyle = shade
    c.fillRect(0, 0, 400, 400)
    c.save()
    c.translate(200, 200)
    c.rotate(-yaw)
    c.translate(0, -169)
    c.rotate(yaw)
    c.beginPath()
    c.arc(0, 0, 22, 0, 2 * Math.PI)
    c.fillStyle = '#091725ee'
    c.fill()
    c.font = '700 28px barlow,sans-serif'
    c.textAlign = 'center'
    c.fillStyle = '#ffe2ab'
    c.fillText('N', 0, 10)
    c.restore()
    if (target) bearing(c, player, target, time)
    pin(c, 200, 200, 26)
  }
}

export function mapDisplay(player, land, explored, game, quest) {
  const unexplored = veil(explored)
  const drawRails = railway()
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
  // Stadt St.Gallen, Wohnviertel. Local LV95 label anchors, adjusted for legibility.
  const districts = [
    ['Altstadt', 2, -82],
    ['Winkeln', -5610, 2220],
    ['Bruggen', -3528, 1638],
    ['Lachen', -1773, 78],
    ['Rosenberg', -848, -1020],
    ['Rotmonten', 83, -2146],
    ['St. Georgen', 91, 1029],
    ['St. Fiden', 1541, -889],
    ['Neudorf', 2950, -2130],
    ['Heiligkreuz', 1168, -1855],
    ['St. Jakob', 237, -750],
    ['Riethüsli', -813, 1539],
    ['Linsenbühl-Dreilinden', 670, 4],
    ['Notkersegg', 1896, 13],
  ]
  const neighbourhoods = [
    ['St. Leonhard', -424, 261],
    ['Stiftsbezirk', 72, 94],
    ['Hafnersberg', -5604, 973],
    ['Gübsensee', -4675, 2780],
    ['Chräzeren', -4674, 2231],
    ['Altenwegen', -4576, 1497],
    ['Sittertobel', -3426, 832],
    ['Boppartshof-Hinterberg', -3286, 2381],
    ['Haggen-Oberstrasse-Langweid', -2097, 1874],
    ['Moos-Waldacker-Lerchenfeld', -2505, 1083],
    ['Stuelegg-Rüti', 1862, 1736],
    ['Kurzegg-Rank', 3444, 586],
    ['Hub-Schaugentobel', 3415, -828],
    ['Achslen-Wilen', 3206, -1984],
    ['Stephanshorn-Zil-Kesselhalden', 2321, -2432],
  ]
  const stops = routes[0].stops.map((distance, i) => ({
    ...routes[0].at(distance),
    name: i === 2 ? 'St. Gallen Bahnhof AB' : stopNames[i],
  }))
  const core = [
    ['Westpassage', -586, 194],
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
    c.save()
    c.translate(sx(0), sz(0))
    c.scale(m.k, m.k)
    if (m.k > 1.25) {
      c.globalAlpha = .73
      land.network.drawRoads(c,m.x,m.z,width/m.k,height/m.k,m.k,true)
      land.spans.draw(c)
      c.globalAlpha = 1
    }
    drawRails(c, m.k)
    c.restore()
    for (const stop of stops) dot(stop, m.k > 0.5 ? 8 : 6, '#ffefd4')
    // Unvisited districts lose their colour first and then darken.
    const [ox, oz, w, h] = mapArea
    c.save()
    for (const [blend, alpha] of [['saturation', 1], ['source-over', 0.5]]) {
      c.globalCompositeOperation = blend
      c.globalAlpha = alpha
      c.drawImage(unexplored(), sx(ox), sz(oz), w * m.k, h * m.k)
    }
    c.restore()
    const trains = player.trains.active.filter((run) => explored.known(run.x, run.z))
    for (const run of trains) {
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
    c.font = '700 30px barlow,sans-serif'
    c.textAlign = 'center'
    c.shadowColor = '#010512'
    c.shadowBlur = 6
    c.fillStyle = '#f9f6ed'
    c.lineWidth = 5
    c.lineJoin = 'round'
    c.strokeStyle = '#0a1929b0'
    const occupied = [
      [sx(player.p.x), sz(player.p.z), 26, 26],
      [48, 58, 38, 60], [width - 50, 130, 54, 135], [width - 140, height - 60, 130, 44],
      ...stops.map(p => [sx(p.x), sz(p.z), 11, 11]),
      ...trains.map(p => [sx(p.x), sz(p.z), 14, 14]),
    ]
    function label(text, x, y, station = false) {
      const half = c.measureText(text).width / 2 + 12
      if (x < half || x > width - half || y < 24 || y > height - 24) return false
      if (occupied.some(([u,v,w,h]) => Math.abs(x-u) < w+half && Math.abs(y-v) < h+23)) return false
      occupied.push([x, y, half, 23])
      if (station) {
        c.fillStyle = '#0a1625ec'
        c.beginPath()
        c.roundRect(x-half, y-20, 2*half, 40, 9)
        c.fill()
        c.fillStyle = '#ffda91'
      } else {
        c.fillStyle = '#f9f6ed'
        c.strokeText(text, x, y+9)
      }
      c.fillText(text, x, y+9)
      return true
    }
    const zoom = m.k / minScale
    const size = clamp(13 + 7 * Math.log2(zoom), 13, 36), { bare } = quest
    for (const spot of machines) {
      const x = sx(spot.x), y = sz(spot.z)
      if (x < 0 || y < 0 || x > width || y > height || !explored.known(spot.x, spot.z)) continue
      vendor(c, x, y, size, bare.includes(spot))
      occupied.push([x, y, size * 0.4, size * 0.5])
    }
    c.save()
    if (zoom >= 1.45) {
      c.font = '700 26px barlow,sans-serif'
      for (const [i, stop] of stops.entries()) {
        if (!explored.known(stop.x, stop.z)) continue
        const x = sx(stop.x), y = sz(stop.z)
        if (x < 0 || y < 0 || x > width || y > height) continue
        const side = i % 2 ? -1 : 1
        const half = c.measureText(stop.name).width / 2 + 14
        const tx = clamp(x, half, width-half)
        for (const dy of [side*52, -side*52, side*102, -side*102]) {
          if (!label(stop.name, tx, y+dy, true)) continue
          c.strokeStyle = '#ffda91'
          c.lineWidth = 2
          c.beginPath()
          c.moveTo(x, y + Math.sign(dy)*10)
          c.lineTo(tx, y+dy-Math.sign(dy)*20)
          c.stroke()
          break
        }
      }
    }
    c.restore()
    c.save()
    for (const site of sites) {
      if (!explored.known(site.x, site.z)) continue
      const x = sx(site.x), y = sz(site.z)
      if (zoom >= 1.25 && label(site.label,x,y+45)) {
        c.fillStyle = '#b9ebe5'
        c.fillRect(x-6,y-6,12,12)
      }
    }
    for (const [name,x,z] of districts) {
      if (!explored.known(x, z, 250)) continue
      if (zoom >= 1.45 && stops.some(stop => stop.name === name) && m.k < 0.85) continue
      label(name, sx(x), sz(z)+38)
    }
    c.font = '600 26px barlow,sans-serif'
    if (m.k >= 1.1) for (const [name,x,z] of core) if (explored.known(x, z)) label(name, sx(x), sz(z)+38)
    if (zoom >= 1.8) for (const [name,x,z] of neighbourhoods) if (explored.known(x, z, 200)) label(name, sx(x), sz(z)+38)
    if (m.k >= 2.6) {
      c.font = '600 21px barlow,sans-serif'
      for (const [x,z,,name] of names) {
        if(sx(x)>0 && sx(x)<width && sz(z)>0 && sz(z)<height && explored.known(x,z)) label(name,sx(x),sz(z))
      }
    }
    c.restore()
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
  let from = null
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
    from = null
    dragged = false
    chart.classList.remove('dragging')
    hint.textContent = 'Mausrad zum Zoomen · Ziehen zum Verschieben · Klick auf ein entdecktes Gebiet zum Teleportieren'
    resize()
    fitCity()
  }
  // Keep the world point under the cursor fixed during zoom.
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

  chart.onpointerdown = e => {
    if (e.button !== 0) return
    dragged = false
    from = point(e)
    chart.setPointerCapture(e.pointerId)
  }
  chart.onpointermove = e => {
    if (!from) return
    const to = point(e)
    if (!dragged && Math.hypot(to.x - from.x, to.y - from.y) * chart.clientWidth / width < 5) return
    dragged = true
    chart.classList.add('dragging')
    transform(from, to, 1)
    from = to
  }
  chart.onlostpointercapture = () => {
    from = null
    chart.classList.remove('dragging')
  }
  return {
    mini: miniMap(player, land, stops, drawRails, game, quest),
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
