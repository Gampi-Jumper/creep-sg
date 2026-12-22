import { crossings } from './src/crossings.js'
import { portals } from './src/portals.js'
import { arena, deckAt, point as arenaPoint, shop, stairLength } from './src/arenaPlan.js'
import { flights as schoolFlights, levels, run, walkSchool, schoolDoor, schoolLabel } from './src/schoolPlan.js'
import {schoolLevel} from './src/schoolRooms.js'
import { underground } from './src/railBed.js'
import { mouths, north, south, walkBore, portalGrade } from './src/ruckhalde.js'
import { seatBuildings } from './src/foundations.js'
import { joinery } from './src/joinery.js'
import { networkField } from './src/network.js'
import { bridges, tidy } from './src/bridges.js'
import { Scene, Object3D, Raycaster, Vector3 } from 'three'
import { Passenger } from './src/passenger.js'
import { districtField, walkingHeight, jetty, hall } from './src/districts.js'
import { designCourt, schoolDoors, specialWalls } from './src/venuePlan.js'
import { sites as landmarks } from './src/sites.js'
import { doorReady, ends, routes, services, times, period, platformSide } from './src/timetable.js'
import { atFlight, walkHub, tunnels, prepareFlights, local, world } from './src/hub.js'
import { wallSupport } from './src/wallSupport.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

const read = (name) => inflateSync(readFileSync(new URL('./assets/' + name + '.bin', import.meta.url)))
const unpacked = name => {
  const data = read(name)
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
}
const network = networkField(unpacked('network'),unpacked('verges'))
const streets = [[-5130,1990],[-2717,1145],[1844,-1183],[1586,-2531],[-2779,2313],[-859,1302],[3127,-1885]]
for(const [x,z] of streets){
  assert.equal(network.sample(x,z),7)
  network.update({x,z})
  assert.equal(network.texture.image.data[(512*1024+512)*4],255)
}
assert.equal(network.sample(635,406),4)
assert.equal(read('grades').length,5632*3584*2)
const infill=read('infill')
let extra=0
for(let i=4;i<infill.length;){
  const end=i+8+infill.readUInt32LE(i+4)
  i+=8
  while(i<end){
    i+=8+18*infill.readUInt16LE(i)
    extra++
  }
  assert.equal(i,end)
  assert.ok(i<=infill.length)
}
assert.equal(extra,1545)
const decks=JSON.parse(readFileSync(new URL('./assets/decks.json',import.meta.url)))
const spans=bridges(new Scene(),()=>-50,decks)
const over=spans.height(-3990,1935)
assert.ok(over > -20 && over < -5)
assert.equal(spans.height(-3990,1935,-40),-Infinity)
// Check the two levels separately. A player above the alignment must
// never fall into the bore, and neither exit may act like a vertical step.
for (const [start, sign] of mouths) {
  const walker = { bore: false, v: {x:0,z:0} }
  for(let i=0;i<=north-south+1;i++) {
    const p=routes[0].at(start+i*sign)
    walker.p={...p}
    const h=walkBore(walker)
    if(i>north-south)assert.equal(h,null)
    else {
      assert(walker.bore && Math.abs(h-p.y)<.08)
      if(!i)assert(Math.abs(portalGrade(p.x,p.z,p.y+7)-p.y)<.05)
    }
  }
  assert(!walker.bore)
}
const top = routes[0].at((south+north)/2)
assert.equal(walkBore({p:{...top,y:top.y+24}}),null)
assert.equal(portalGrade(top.x,top.z,top.y+24),top.y+24)

// Each measured crossing needs two open ends. At a railing, retain
// tangential motion while leaving the level beneath the span accessible.
assert(spans.seams.length>=2*decks.length)
const example = bridges(new Scene(),()=>0,[[[0,4,0],[40,4,0],[40,4,4],[0,4,4]]])
assert(Math.abs(example.terrain(-.01,2)-4)<.06)
assert(Math.abs(example.terrain(40.01,2)-4)<.06)
assert.equal(example.terrain(20,2),0)
const onDeck={x:20,y:4,z:.1}, alongRail={x:1,z:-1}
example.slide(onDeck,alongRail)
assert(onDeck.z>=.36 && alongRail.x===1 && Math.abs(alongRail.z)<1e-6)
const below={x:20,y:0,z:.1}
example.slide(below,{x:1,z:-1})
assert.equal(below.z,.1)
// Bridges added from the survey: open at the bank, shut at the municipal
// boundary, carried on to the far side for tracks and the view.
const whole = bridges(new Scene(), () => -90, [...decks, ...crossings])
assert.equal(whole.decks.length, decks.length + crossings.length)
for (const c of crossings) {
  const at = (s, t = 0) => [c.a[0] + c.ux * s - c.uz * t, c.a[1] + c.uz * s + c.ux * t], level = c.y[0] + c.y[1] * 10
  assert(Math.abs(whole.height(...at(10)) - level) < 0.1, c.name)
  const deck = whole.decks.find((d) => d.line.ux === c.ux && d.line.uz === c.uz)
  const [x, z] = at(c.s[1] - 0.2), p = { x, y: c.y[0] + c.y[1] * c.s[1], z }, v = { x: c.ux, z: c.uz }
  whole.slide(p, v)
  assert.equal(Math.hypot(v.x, v.z) < 0.01, !!c.stop, c.name)
  if (c.end) assert(whole.height(...at(c.s[1] + 4)) === -Infinity && whole.carry(...at(c.end - 4)) > -90, c.name)
  assert(deck.blocks.every((b) => [b.x, b.z, b.hs, b.ht, b.top].every(Number.isFinite)), c.name)
}
// Slivers and end notches of the surveyed outline must not fence off the way in.
const shape = tidy([[-46, 0, 0.6], [-46, 0, 0.4], [4, 0, -5], [60, 0, -5], [60, 0, -2], [54, 0, -2], [54, 0, 2], [60, 0, 2], [60, 0, 5], [0, 0, 5]])
assert.deepEqual(shape.map(([x, , z]) => [x, z]), [[4, -5], [60, -5], [60, -2], [60, 2], [60, 5], [0, 5]])
for (const i of [0, 1, 2, 5, 7, 8, 12]) {
  const { plane, line } = whole.decks[i], open = whole.seams.filter((e) => e.plane === plane)
  for (const s of [line.from, line.to])
    assert(open.filter((e) => Math.abs(line.project(e.a.x, e.a.z).s - s) < 25).reduce((n, e) => n + e.len, 0) > line.width * 0.6, 'Auffahrt ' + i)
}
// The tram runs clear of every deck and its wire, and no approach is heaped up on its track.
for (const r of tramRoutes) for (let d = 0; d < r.length; d++) {
  if (underground(0, d)) continue
  const p = r.at(d), q = r.at(Math.min(r.length, d + 1)), l = Math.hypot(q.x - p.x, q.z - p.z) || 1
  for (const k of [-1.5, 0, 1.5]) {
    const x = p.x - ((q.z - p.z) / l) * k, z = p.z + ((q.x - p.x) / l) * k
    assert(whole.soffit(x, z, 0) - p.y > 5.45, 'Brücke zu tief über dem Tram bei ' + d + ' m')
    assert(Math.abs(whole.terrain(x, z) + 90) < 60, 'Böschung auf dem Tramgleis bei ' + d + ' m')
  }
}
// East of the Fürstenlandbrücke only the side strips go on. No girder may block the street between them.
const arch = whole.decks.find((d) => d.name === 'Fürstenlandbrücke')
arch.root.updateMatrixWorld(true)
for (const t of [-2, 0, 3]) {
  const [x, z] = arch.line.at(arch.line.to - 8, t)
  if (whole.height(x, z) !== -Infinity) continue
  assert.equal(new Raycaster(new Vector3(x, 40, z), new Vector3(0, -1, 0)).intersectObject(arch.root, true).length, 0, 'Träger über der Strasse')
}
const viaduct = whole.decks.find((d) => d.name === 'Sitterviadukt SBB'), pillar = viaduct.blocks[2]
const wanderer = { x: pillar.x, y: pillar.top - 20, z: pillar.z }
for (let i = 0; i < 20; i++) whole.slide(wanderer, { x: 0, z: 0 })
assert(Math.hypot(wanderer.x - pillar.x, wanderer.z - pillar.z) > Math.min(pillar.hs, pillar.ht))
// Tunnel mouths: level sill, full cover behind it, shut from outside, lid from above.
const hill = portals((x, z) => 10)
for (const m of hill.list) {
  const at = (d, c = 0) => [m.x + m.ux * d - m.uz * c, m.z + m.uz * d + m.ux * c]
  assert(Math.abs(hill.grade(...at(-1), 14) - m.level) < 0.1, m.name)
  assert(hill.grade(...at(3.3), 20) > m.roof - 0.1 && hill.grade(...at(30), 20) === 20)
  const [x, z] = at(0.2), p = { x, y: m.level, z }, v = { x: m.ux, z: m.uz }
  hill.slide(p, v)
  assert((p.x - m.x) * m.ux + (p.z - m.z) * m.uz < -0.6 && Math.hypot(v.x, v.z) < 1e-6)
  assert.equal(hill.height(...at(1), m.roof + 2), m.roof)
  assert.equal(hill.height(...at(1), m.level), -Infinity)
}
console.log('Stadtweit',streets.length,'Strassenproben,',extra,'Ergänzungen,',decks.length,'Brückendecks')
const field = read('districts')
assert.equal(field.length, 3920 * 2944 * 2)
assert.equal(read('relief').length, 1470 * 1104 * 2)
const district = districtField(field)
const destinations = [...landmarks, designCourt]
assert.equal(new Set(destinations.map(site => site.label)).size, destinations.length)
for (const site of destinations) assert.ok(!district.blocked(site.x, site.z), site.label)
assert.ok(district.blocked(635, 406))
assert.equal(district.reflection(635, 406), 120.88)
const localPoint = (origin, u, v) => [
  origin.x + u * Math.cos(origin.angle) + v * Math.sin(origin.angle),
  origin.z - u * Math.sin(origin.angle) + v * Math.cos(origin.angle),
]
for (let v = 4; v >= -15; v -= .25) {
  const [x, z] = localPoint(jetty, 0, v)
  assert.ok(!district.blocked(x, z))
  assert.equal(walkingHeight(x, z, () => 0), jetty.level)
}
assert.ok(district.blocked(...localPoint(jetty, 0, -17)))
assert.ok(district.blocked(...localPoint(jetty, 4, -9)))
for (let i = 0; i < hall.count; i++) {
  const [x, z] = localPoint(hall, hall.left, hall.start + i * hall.run / hall.count)
  const actual = walkingHeight(x, z, () => 0)
  assert.ok(Math.abs(actual - (hall.top - i * hall.drop / hall.count)) < .001)
}
const requiredShells = new Set(specialWalls.keys())
const houses = read('houses')
const peaks = []
let cursor = 4,
  total = 0
for (let i = 0; i < houses.readUInt32LE(0); i++) {
  const x = houses.readInt16LE(cursor),
    z = houses.readInt16LE(cursor + 2)
  const stop = cursor + 8 + houses.readUInt32LE(cursor + 4)
  cursor += 8
  while (cursor < stop) {
    const n = houses.readUInt16LE(cursor),
      kind = houses.readUInt16LE(cursor + 4)
    requiredShells.delete(houses.readUInt16LE(cursor + 6))
    cursor += 8
    if (kind === 1) {
      let max = -Infinity,
        top
      for (let j = 0; j < n * 3; j++) {
        const at = cursor + 6 * j
        const y = houses.readInt16LE(at + 2) / 50
        if (y > max) {
          max = y
          top = [x + houses.readInt16LE(at) / 50, y, z + houses.readInt16LE(at + 4) / 50]
        }
      }
      peaks.push(top)
    }
    cursor += 18 * n
    total++
  }
  assert.equal(cursor, stop)
}
assert.equal(cursor, houses.byteLength)
assert.deepEqual([...requiredShells], [], "Missing venue shells")
assert.equal(peaks.length, 2)
peaks.sort((a, b) => a[0] - b[0])
const survey = [
  [70.809, 86.645, 84.462],
  [77.428, 86.6449, 105.125],
]
function horizontal([a, b]) {
  return Math.hypot(a[0] - b[0], a[2] - b[2])
}
survey.forEach((p, k) => p.forEach((v, j) => assert.ok(Math.abs(v - peaks[k][j]) <= 0.0101)))
assert.ok(Math.abs(horizontal(peaks) - horizontal(survey)) < 0.01)
const raw = read('center')
assert.equal(raw.length, 3200 * 2400 * 2)
const sample = (col, row) => {
  let y = 0
  for (let i = 0; i <= col; i++) y += raw.readInt16LE((3200 * row + i) * 2)
  return y / 50 + 650
}
for (const [col, row, height] of [
  [2150, 1190, 674.6036],
  [2140, 1250, 674.71924],
  [1950, 990, 672.6588],
])
  assert.ok(Math.abs(sample(col, row) - height) < 0.0101)
const sites = read('canopy').length / 8
assert.equal(sites, 2672)
console.log('Gebäudekörper mit Randbereich', total)
console.log(
  'Turmabstand in m, Quelle und Spiel',
  horizontal(survey).toFixed(4),
  horizontal(peaks).toFixed(4),
)
console.log('Zentrum in m', 3200 * 0.5, 2400 * 0.5, 'Kronen', sites)

// Regression: trim must bridge internal triangle seams but not gaps in a gable.
const panel = (a, b, h, z = 0) => [a, 0, z, b, 0, z, b, h, z, a, 0, z, b, h, z, a, h, z]
// A dip between two grounded corners must be closed without lowering the roof.
const dip = {x:0,z:0,points:new Int16Array([2,0,0,1,...panel(0,400,500)])}
const terrain = {ground:x=>Math.abs(x-4)-2,network:{sample:()=>0}}
assert.deepEqual(seatBuildings(dip,terrain,assert.fail).settled,[1])
assert(dip.points[1] < -100 && dip.points[5] === dip.points[1])
assert.equal(dip.points[11],500)
// Suspended roofs need solid supports. Never plant one in a lane.
const canopy = () => ({x:0,z:0,points:new Int16Array([1,250,0,2,0,250,0,600,250,0,0,250,600])})
const safe = {ground:()=>0,network:{sample:x=>x>6?7:1}}
const cell=canopy()
const frame=seatBuildings(cell,safe,(x)=>assert(x<=6))
assert(frame.elevated.has(2) && frame.posts.length===6)
assert.equal(seatBuildings(cell,safe,assert.fail),frame)
assert(seatBuildings(canopy(),{...safe,network:{sample:()=>7}},assert.fail).omitted.has(2))
const front={cx:500,cz:0,angle:0,level:0,span:3,H:3,levels:3,columns:3,width:9,door:1,seed:6,swatch:1}
assert.equal(joinery([{...front,supports:()=>false}],safe.ground).length,0)
const trim=joinery([{...front,supports:()=>true}],safe.ground)
assert(trim.length>20 && trim.every(([,,z,,,d])=>z-d/2<=-.03 && z+d/2>0))

const wall = wallSupport({
  pts: [
    ...panel(-4, -0.3, 7),
    ...panel(0.3, 4, 7),
    ...panel(-0.3, 0.3, 7, -0.45),
    -4,
    7,
    0,
    -0.3,
    7,
    0,
    -0.3,
    10,
    0,
  ],
  cx: 0,
  cz: 0,
  ux: 1,
  uz: 0,
  center: 0,
  level: 0,
})
assert(wall(-2, 1, 6, 2.2))
assert(wall(-1, 7, 8, 0.8))
assert(!wall(-2, 7, 9, 3))
assert(!wall(0, 2, 2.1, 6))
assert(!wall(3.8, 2, 4, 1))

// Check the stair mouths in both directions, including lateral connections.
prepareFlights({ ground: () => 20 })
let flights = 0
for (const t of tunnels) {
  const above = { p: world(t.u, 1) }
  assert.equal(walkHub(above), null)
  for (const f of t.flights) {
    const offset = f.tracks ? 0 : 1
    const length = f.d + (f.lead || 0) + 0.4
    const player = {}
    for (const ascending of [false, true]) {
      let prev = ascending ? t.y : 20.035
      const n = Math.ceil(length / 0.045)
      for (let j = 0; j <= n; j++) {
        const d = f.d + 0.055 - length * (ascending ? 1 - j / n : j / n)
        player.p = atFlight(f, offset, d)
        const y = walkHub(player)
        if (d > f.d) assert.equal(y, null)
        else {
          assert.equal(player.tunnel, t)
          assert(Math.abs(y - prev) < 0.052)
          prev = y
          if (d < 0) assert.equal(y, t.y)
        }
      }
    }
    const q = local(player.p.x, player.p.z)
    assert(Math.abs(q.u - f.u - f.dv * offset - f.du * (f.d + 0.055)) < 0.001)
    assert(!player.tunnel)
    flights++
  }
}
console.log('Treppen in beiden Richtungen', flights)

for (const [side, r] of routes.entries()) {
  assert.equal(r.stops.length, 9)
  for (const [i, s] of r.stops.entries()) {
    const [a, b] = times[i]
    const at = (t) => r.sample(t * r.dir)
    assert.equal(at((a + b) / 2).s, s)
    assert.equal(at((a + b) / 2).speed, 0)
    assert.equal(at((a + b) / 2).doors, 1)
    assert.equal(at(a).doors + at(b).doors, 0)
    assert(at(a - 1).s < s && at(b + 1).s > s)
    const run = services(((a + b) / 2) * r.dir).find((t) => t.side === side && t.stop === i)
    assert.equal(run.platform, platformSide(i, side))
  }
}
// Compare all car bodies at crossings, including the ends on approach to a turnout.
function clearance(points, train) {
  let d = Infinity
  for (const p of points)
    for (let i = 1; i < train.length; i++) {
      const a = train[i - 1],
        b = train[i],
        dx = b.x - a.x,
        dz = b.z - a.z
      const u = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
      d = Math.min(d, Math.hypot(p.x - a.x - u * dx, p.z - a.z - u * dz))
    }
  return d
}
let nearest = Infinity,
  peakSpeed = 0
for (let t = 0; t < period; t += 0.25) {
  const trains = services(t)
  for (const [i, a] of trains.entries()) {
    peakSpeed = Math.max(peakSpeed, a.speed)
    if (a.speed > 0) assert.equal(a.doors, 0)
    for (const b of trains.slice(i + 1)) {
      if (Math.hypot(a.x - b.x, a.z - b.z) > 58) continue
      const bodies = (run) => ends.map((x) => routes[run.side].at(run.s + x))
      const A = bodies(a),
        B = bodies(b)
      nearest = Math.min(nearest, clearance(A, B), clearance(B, A))
    }
  }
}
console.log(
  'AB · 2 × 9 Halte · minimaler Achsabstand',
  nearest.toFixed(2),
  'm · Spitze',
  Math.round(peakSpeed * 3.6),
  'km/h',
)
assert(nearest > 2.4 && Number.isFinite(nearest))
assert(peakSpeed > 0 && peakSpeed < 20)

// Follow the same physical service to the next open door on every city leg.
let rides = 0
for (const [side, r] of routes.entries()) {
  for (const [i, [a, b]] of times.entries()) {
    const trip = (t) => services(t * r.dir).find((run) => run.side === side && run.service === 0)
    const boarding = trip((a + b) / 2)
    assert(doorReady(boarding))
    assert(!doorReady(trip(side ? a : b)))
    const j = i + r.dir
    if (!times[j]) {
      assert.equal(boarding.next, -1)
      continue
    }
    const [c, d] = times[j]
    assert.equal(boarding.next, j)
    const moving = trip((side ? a + d : b + c) / 2)
    assert.equal(moving.next, j)
    assert(!doorReady(moving))
    const arrival = trip((c + d) / 2)
    assert.equal(arrival.stop, j)
    assert(doorReady(arrival))
    rides++
  }
}
assert.equal(rides, 16)
console.log('Durchgehende Tramfahrten zwischen zwei Halten', rides)

// Reference plan (GBS competition programme, p.24): the two doors open
// onto a continuous ground floor and the stairs span the central gallery.
const plans=Object.fromEntries(levels.map(n=>[n,schoolLevel(n)]))
for(const n of levels)assert.ok(Math.ceil(plans[n].signs.length/4)*144 <= 2048)
const visitor=(x,z,floor=0)=>({x,z,levels:plans,floor,rise:floor})
function reach(a,x,z,rise=a.floor){
 const dx=x-a.x,dz=z-a.z
 const count=Math.ceil(Math.hypot(dx,dz)/.032)
 for(let i=0;i<count;i++){
   const before=a.rise
   walkSchool(a,dx/count,dz/count)
   assert.ok(Math.abs(a.rise-before)<.01,'GBS stair continuity')
 }
 assert.ok(Math.hypot(a.x-x,a.z-z,a.rise-rise)<.001,'GBS blocked '+[a.x,a.z,a.rise]+' -> '+[x,z,rise])
}
const guest=visitor(7.8,-18.94)
assert.equal(schoolDoor({school:guest}),schoolDoors[0])
for(const [k,d] of schoolDoors.entries())for(const side of [-1,1]){
 // Both lobbies are closed at the sides, the only way leads through the middle.
 const a=visitor(d.x-1.5*d.dx,d.z-1.5*d.dz)
 for(let j=0;j<200;j++)walkSchool(a,side*.032*d.dz,side*.032*d.dx)
 assert.ok(Math.abs(d.dx?a.z-d.z:a.x-d.x)<d.width/2,'GBS Windfang '+k)
}
reach(guest,1.7,-18.94)
reach(guest,1.7,-33.2)
assert.match(schoolLabel(guest),/Aula/)
reach(guest,1.7,-30.8)
reach(guest,6.94,-30.8)
reach(guest,6.94,-34.17)
reach(guest,31.1,-34.17)
reach(guest,31.1,-36.7)
reach(guest,35.6,-36.7)
reach(guest,35.6,-32.6)
assert.equal(schoolDoor({school:guest}),schoolDoors[1])
for(const f of schoolFlights){
 const start=f.start-f.dir*.65,end=f.start+f.dir*(run+.65)
 for(let n=-1;n<f.top;n++){
  const a=visitor(start,f.z,n)
  reach(a,f.start+f.dir*run*.5,f.z,n+.5)
  for(let j=0;j<60;j++)walkSchool(a,0,.032)
  assert.ok(Math.abs(a.z-f.z)<1,'GBS rail')
  reach(a,a.x,f.z,n+.5)
  reach(a,end,f.z,n+1)
  reach(a,start,f.z,n)
 }
}
for(const n of levels)for(const room of plans[n].rooms){
 if(!room.door)continue
 const a=visitor(room.door,room.z-room.dir*.76,n)
 reach(a,room.door,room.z+room.dir*1.81)
 assert.ok(schoolLabel(a).endsWith(room.name),room.name)
}
console.log('GBS · beide Türen, Verbindung, Treppen und Raumzugänge')

// Walk across all five bellows on a bend and back, without jumps at the pivots.
{
  const cars = ends.slice(1).map((end, i) => {
    const body = new Object3D()
    const mid = (end + ends[i]) / 2
    body.rotation.y = mid / 32
    body.position.set(32 * Math.sin(mid / 32), 0, 32 * Math.cos(mid / 32))
    return { body, half: (end - ends[i]) / 2 }
  })
  const rider = {
    p: new Vector3(), last: new Vector3(), yaw: 0, pitch: 0,
    city: { update() {} }, land: { update() {} },
  }
  const moving = { stop: -1, speed: 6, platform: 1 }
  const seat = new Passenger(rider, { car: cars[0], cars, run: moving, i: 0 })
  seat.update(rider, moving, 1.13)
  for (const key of ['KeyW', 'KeyS']) {
    rider.keys = new Set([key])
    const seen = new Set()
    for (let j = 0; j < 840; j++) {
      const before = rider.p.clone(), rotation = seat.orientation.clone()
      seat.update(rider, moving, 0.05)
      seen.add(seat.index)
      assert.ok(before.distanceTo(rider.p) < 0.1 && rotation.angleTo(seat.orientation) < 0.05)
    }
    assert.equal(seen.size, 6)
    assert.equal(seat.index, key === 'KeyW' ? 5 : 0)
  }
  console.log('Tram · alle fünf Übergänge in beiden Richtungen')
}

// Test shop stairs, both pitch axes and the stepped aisles independently of rendering.
{
  const floor=(u,v)=>{
    const p=arenaPoint(u,v)
    return deckAt(p.x,p.z)
  }
  for(let j=0;j<=36;j++){
    const t=j/36
    const y=floor(shop.x-t*stairLength*Math.sin(shop.angle),shop.z-t*stairLength*Math.cos(shop.angle))
    assert.ok(Math.abs(y-(shop.level+t*(arena.level-shop.level)))<.01)
  }
  for(const s of [-1,1]){
    for(let i=0;i<=65;i+=.25) assert.equal(floor(0,s*i),arena.level)
    for(let i=0;i<=89;i+=.25) assert.equal(floor(s*i,i>52 && i<56?5:0),arena.level)
    assert.equal(floor(s*74,10),Infinity)
    assert.equal(floor(s*53,0),Infinity)
    for(const dir of [-1,1]){
      assert.ok(Math.abs(floor(26*dir,50*s)-15.22)<.02)
      assert.ok(Math.abs(floor(69*s,17*dir)-15.22)<.02)
    }
  }
  console.log('Sitterstadion · Ladentreppe, vier Sektoren, acht Tribünengänge')
}

import { mallFloor } from './src/mallRooms.js'
import { walkMall, mallDoor, mallLabel } from './src/mallPlan.js'
{
  const levels = Object.fromEntries([0,-1,-2].map(n => [n,mallFloor(n)]))
  const visitor = (x,z,floor=0) => ({x,z,floor,rise:floor,levels})
  function go(a,x,z,floor) {
    const dx = x-a.x, dz = z-a.z, steps = Math.ceil(Math.hypot(dx,dz)/.034)
    for(let j=0;j<steps;j++) walkMall(a,dx/steps,dz/steps)
    assert.ok(Math.hypot(a.x-x,a.z-z)<.06 && Math.abs(a.rise-floor)<.01,
      mallLabel(a)+' bei '+[a.x,a.z]+' statt '+[x,z,floor])
  }
  let count = 0
  for(const n of [0,-1,-2]) {
    for(const {name,door:[x,z],dir:[dx,dz]} of levels[n].rooms) {
      const a = visitor(x-dx*.7,z-dz*.7,n)
      go(a,x+dx*3.8,z+dz*3.8,n)
      assert.ok(mallLabel(a).endsWith(name),name)
      go(a,x-dx*.7,z-dz*.7,n)
      count++
    }
  }
  const mall = visitor(10,64)
  assert.equal(mallDoor({mall}).name,'Süd')
  for(const z of [2.13,-2.13]){
    go(mall,10,z,0)
    go(mall,40,z,-1)
    go(mall,69,z,-2)
    assert.equal(mallDoor({mall}),undefined)
    go(mall,40,z,-1)
    go(mall,10,z,0)
  }
  go(mall,-114,-2.13,0)
  assert.equal(mallDoor({mall}).name,'West')
  console.log('Shopping Arena · Süd, West, beide Rollbandpaare und',count,'Ladenflächen')
}

import extraTrack from './assets/tracks.json' with { type: 'json' }
{
  const ids = new Set(), metres = [0,0,0]
  const ends = new Map()
  for (const [id,kind,narrow,...xy] of extraTrack) {
    assert.ok(xy.length>=4 && xy.length%2===0 && xy.every(Number.isSafeInteger))
    assert.ok([0,1,2].includes(kind) && [0,1].includes(narrow))
    ids.add(id)
    for(let i=2;i<xy.length;i+=2)
      metres[kind]+=Math.hypot(xy[i]-xy[i-2],xy[i+1]-xy[i-1])/100
    for(const p of [xy.slice(0,2),xy.slice(-2)]) {
      const key=[id,...p].join(',')
      if(!ends.has(key))ends.set(key,new Set())
      ends.get(key).add(kind)
    }
  }
  assert.equal(ids.size,1090)
  assert.ok(!ids.has(1041) && !ids.has(1103))
  assert.ok(metres[0]>53700 && metres[1]>660 && metres[2]>3800)
  for(const id of [1132,1135]){
    const joins=[...ends].filter(([key,k])=>key.startsWith(id+',') && k.has(0) && k.has(1))
    assert.equal(joins.length,2,'Sitterbrücke '+id)
  }
  assert.ok(extraTrack.some(([id,k])=>id===791 && k===2))
  console.log('Bahn · Oberfläche, Brücken, Tunnel in Metern',metres.map(Math.round))
}

import {awakening,pod} from './src/awakening.js'
{
  const story=awakening(false)
  assert.ok(story.locked && story.open() && !story.open())
  for(let i=0;i<195;i++)story.tick(1/120)
  assert.equal(story.phase,'exit')
  const point=(u,v)=>({x:pod.x+u*Math.cos(pod.yaw)-v*Math.sin(pod.yaw),z:pod.z+u*Math.sin(pod.yaw)+v*Math.cos(pod.yaw)})
  const wall=point(.52,0)
  story.slide(wall,pod.x,pod.z,0)
  assert.ok(Math.hypot(wall.x-pod.x,wall.z-pod.z)<1e-6)
  story.slide(point(0,-1.27),pod.x,pod.z,0)
  assert.equal(story.phase,'explore')
  const skip=awakening(true)
  skip.open()
  skip.tick(1/120)
  assert.equal(skip.hatch,1)
  console.log('Erwachen · Haube, Seitenwand, Ausgang und reduzierte Bewegung')
}

import { current, inventory, pickup, slotAt, slots, vigour, weapons } from './src/inventory.js'
import { lunge, swingPose } from './src/glove.js'
import { parse, problems } from './src/balance.js'
{
  const bag = inventory()
  const walker = { p: pickup, story: { phase: 'exit' } }
  assert.equal(bag.take(walker), false)
  walker.story.phase = 'explore'
  assert.equal(bag.take({ ...walker, p: { x: pickup.x + 3, z: pickup.z } }), false)
  assert.equal(bag.select('bat'), false)
  assert.equal(bag.take(walker), true)
  assert.equal(bag.take(walker), false)
  assert.equal(bag.equipped, 'hands')
  assert.equal(slotAt(2, -1, 12), -1)
  assert.ok(bag.select(slots[slotAt(60, -5, 12)]))
  assert.equal(bag.select(slots[slotAt(25, 35, 12)]), false)
  assert.equal(bag.equipped, 'bat')
  assert.ok(bag.select(slots[slotAt(-60, 0, 12)]))
  assert.equal(bag.equipped, 'hands')
  assert.ok(bag.has('bat'))
  assert.equal(inventory().has('bat'), false)
  console.log('Inventar · Fund, Entfernung, leere Fächer, Ausrüsten und Verstauen')
}

import { encounters } from './src/encounters.js'
import { gap, detour, streetNavigation } from './src/streetNavigation.js'
{
  // A solid wall blocks the short route. Every edge of the resulting path
  // must be traversable, including the two outside corners.
  const stand = (x, z) => (Math.abs(x) < 0.45 && Math.abs(z) < 2 ? null : new Vector3(x, 0, z))
  const walk = (p, q) =>
    Array.from({ length: 21 }, (_, k) => p.clone().lerp(q, k / 20)).every((v) => stand(v.x, v.z))
  const start = stand(-3, 0),
    goal = stand(3, 0)
  const search = detour(start, goal, stand, walk)
  let result = search.next()
  while (!result.done) result = search.next()
  const route = [start, ...result.value]
  assert.ok(route.at(-1).distanceTo(goal) < 0.57)
  assert.ok(route.some((p) => Math.abs(p.z) > 2))
  assert.ok(route.slice(1).every((p, i) => walk(route[i], p)))
}
{
  const bag = inventory(),
    story = awakening(false)
  story.travel()
  bag.take({ p: pickup, story })
  const player = {
    p: new Vector3(),
    yaw: 0,
    pitch: 0,
    story,
    speed: 0,
    clear() {},
    reset(place) {
      this.p.set(place.x, 0, place.z)
    },
  }
  let clear = false
  const nav = {
    spawn: (p) => new Vector3(p.x, 0, p.z),
    sight: () => clear,
    walk: () => true,
    move(p, x, z) {
      p.x += x
      p.z += z
      return true
    },
  }
  const game = encounters(player, bag, { effect() {} }, nav, [{ x: 0, z: -1.26 }])
  let landed = 0
  game.onImpact = (_, received) => { if (!received) landed++ }
  const advance = (frames) => {
    for (let i = 0; i < frames; i++) game.step(1 / 30)
  }
  game.strike()
  assert.equal(game.swing, 0)
  bag.select('bat')
  game.strike()
  advance(30)
  const a = game.actors[0]
  assert.equal(a.health, 3)
  assert.ok(!a.alert)
  clear = true
  player.yaw = Math.PI
  game.strike()
  advance(11)
  assert.equal(a.health, 3)
  advance(14)
  player.yaw = 0
  game.strike()
  advance(7)
  assert.equal(a.health, 3)
  advance(3)
  assert.equal(a.health, 2)
  game.strike()
  advance(13)
  assert.equal(a.health, 2)
  for (let i = 0; i < 2; i++) {
    game.strike()
    advance(23)
  }
  assert.equal(a.health, 0)
  assert.ok(a.fall > 0)
  assert.equal(landed, 3)
  const second = encounters(player, bag, { effect() {} }, nav, [{ x: 0, z: -1.23 }])
  const damageSteps = []
  second.onImpact = (_, received) => { if (received) damageSteps.push(second.health) }
  for (let i = 0; i < 600 && !second.dying; i++) second.step(1 / 30)
  assert.deepEqual(damageSteps, [75, 50, 25, 0])
  assert.equal(second.health, 0)
  for (let i = 0; i < 82; i++) second.step(1 / 30)
  assert.equal(second.health, 100)
  assert.equal(story.phase, 'sealed')
  assert.equal(story.hatch, 0)
  assert.equal(player.p.x, pod.x)
  assert.ok(!bag.has('bat'))
  assert.equal(bag.equipped, 'hands')
  console.log('Infizierte · Umweg, Sichtschutz, Schlagfenster, Fall und Wiedererwachen')
}

import { advanceAttack, beginAttack, interrupt } from './src/infectedAttack.js'
{
  const start = (distance = 1.3, choice = 0.99) => {
    const a = { p: new Vector3(0, 0, -distance), yaw: 0, stride: 0, id: 0, health: 2, random: () => choice }
    assert.ok(beginAttack(a, new Vector3(), distance, nav))
    return a
  }
  const nav = {
    walk: () => true,
    sight: () => true,
    move(p, x, z) {
      p.x += x
      p.z += z
      return true
    },
  }
  function finish(a, target = new Vector3(), space = nav) {
    let hits = 0
    for (let i = 0; i < 60 && a.action; i++)
      advanceAttack(a, target, 1 / 50, space, false, () => hits++)
    assert.equal(a.action, null)
    return hits
  }
  const quick = start(), hook = start(1.3, 0.1), rush = start(2.45)
  for (const [a, kind] of [[quick, 'swipe'], [hook, 'hook'], [rush, 'rush']]) {
    assert.equal(a.action.kind, kind)
    assert.ok(a.action.contact < 0.56)
    assert.equal(finish(a), 1)
  }
  assert.ok(Math.abs(hook.p.x) > 0.2)
  assert.ok(rush.p.z > -1.54)
  assert.equal(finish(start(2.45), new Vector3(), { ...nav, move: () => false }), 0)
  assert.equal(finish(start(), new Vector3(), { ...nav, sight: () => false }), 0)
  const early = start()
  interrupt(early)
  assert.equal(early.action, null)
  const late = start()
  advanceAttack(late, new Vector3(), 0.1, nav, false, assert.fail)
  interrupt(late)
  assert.ok(late.action)
  assert.equal(finish(late, new Vector3(2, 0, 0)), 0)
  assert.equal(late.counter, true)
  console.log('Drei Angriffsmuster · Einzelkontakt, Ausweichen, Deckung und Unterbrechung')
}

import { Group, Quaternion as Turn } from 'three'
import { pose } from './src/infectedMotion.js'
import { paces } from './src/infectedAttack.js'
{
  // The moving body without its clothes: the same joints in the same places.
  const joint = (parent, x = 0, y = 0, z = 0) => {
    const g = new Group()
    g.position.set(x, y, z)
    parent?.add(g)
    return g
  }
  const film = (id, script, seconds = 3.5) => {
    const root = joint(), pelvis = joint(root, 0, 0.92), chest = joint(pelvis), skull = joint(chest, 0, 0.647, 0.09)
    const legs = [-1, 1].map((s) => { const thigh = joint(pelvis, 0.102 * s), shin = joint(thigh, 0, -0.442); return { s, thigh, shin, foot: joint(shin, 0, -0.419) } })
    const arms = [-1, 1].map((s) => { const shoulder = joint(chest, s * 0.201, 0.395), elbow = joint(shoulder, 0, -0.307); return { s, shoulder, elbow, hand: joint(elbow, 0, -0.266) } })
    const model = { root, pelvis, chest, skull, legs, arms, pool: joint(root), tag: joint(root), scale: 1 }
    const a = { id, p: new Vector3(), yaw: 0, health: 3, stride: id, pace: 0, attack: 0, action: null, side: 1, stagger: 0, shocked: 0, fall: 0, room: null, alert: true, sit: 0 }
    const parts = [pelvis, chest, skull, ...arms.flatMap((l) => [l.shoulder, l.elbow]), ...legs.flatMap((l) => [l.thigh, l.shin])]
    const frames = [], at = (o, y = 0, z = 0) => o.localToWorld(new Vector3(0, y, z))
    for (let t = 0; t < seconds; t += 1 / 60) {
      script(a, t, 1 / 60)
      pose(model, a, t, () => -0.018, new Vector3(0, 1.6, 9))
      root.updateMatrixWorld(true)
      frames.push({ t, toes: legs.map((l) => at(l.foot, -0.088, 0.11)), hands: arms.map((l) => at(l.hand, -0.12)), hip: at(pelvis), head: at(skull), joints: [skull, pelvis, ...arms.flatMap((l) => [l.elbow, l.hand]), ...legs.flatMap((l) => [l.shin, l.foot])].map((o) => at(o)), up: new Vector3(0, 0, 1).applyQuaternion(chest.getWorldQuaternion(new Turn())).y, turns: parts.map((o) => o.getWorldQuaternion(new Turn())) })
    }
    return frames
  }
  const fastest = (frames) => Math.max(...frames.slice(1).flatMap((f, i) => f.turns.map((q, j) => q.angleTo(frames[i].turns[j]) * 60)))
  const go = (speed) => (a, t, dt) => {
    a.p.z += speed * dt
    a.stride += (speed * dt * Math.PI) / (a.alert ? paces.chase : paces.walk)
  }
  for (const id of [0, 1]) for (const [speed, alert] of [[0.68, false], [2.91, true]]) {
    const frames = film(id, (a, t, dt) => { a.alert = alert; go(speed)(a, t, dt) }).slice(90)
    let slip = 0, count = 0
    for (let i = 1; i < frames.length; i++) for (const k of [0, 1]) {
      const a = frames[i - 1].toes[k], b = frames[i].toes[k]
      assert.ok(b.y > -0.01, 'Sohle im Boden')
      if (a.y > 0.012 || b.y > 0.012) continue
      slip += Math.abs(b.z - a.z) * 60
      count++
    }
    // A foot on the ground stays where it is while the body moves over it.
    assert.ok(count > 40 && slip / count < speed * 0.06, `Fuss rutscht ${slip / count}`)
    assert.ok(fastest(frames) < 14, 'Laufen ruckt')
  }
  // Hits, interrupted blows and every way to fall, without a single jump of the body.
  const move = { kind: 'hook', wind: 0.29, contact: 0.49, end: 0.87 }
  const beaten = film(2, (a, t, dt) => {
    if (t < 1) go(2.91)(a, t, dt)
    a.action = t > 1.2 && t < 1.5 ? move : null
    a.attack = a.action ? t - 1.2 : 0
    if (t > 1.5) a.health = 2
  })
  assert.ok(fastest(beaten) < 32, 'Treffer ruckt')
  // The dead fall by themselves. They stay whole, on the ground, and no two lie alike.
  const ends = []
  for (let id = 0; id < 14; id++) {
    const frames = film(id, (a, t, dt) => {
      if (t < 1) return id % 2 ? go(2.91)(a, t, dt) : undefined
      a.health = 0
      a.fall += dt
      // A wall right behind them.
      if (id > 9) a.room = [1.8, 1.8, 1.8, 1.35, 0.45, 1.35, 1.8, 1.8]
    }, 8)
    const end = frames.at(-1), start = frames.find((f) => f.t >= 1)
    assert.ok(fastest(frames) < 60, `Sterben ruckt ${fastest(frames)}`)
    assert.ok(end.hip.y < 0.3 && end.hip.y > 0.08 && end.head.y < 0.4 && end.head.y > 0.08, `liegt nicht am Boden ${end.hip.y} ${end.head.y}`)
    for (const f of frames) for (const p of f.joints) {
      assert.ok(p.y > -0.03, `Gelenk im Boden ${p.y}`)
      if (id > 9 && f.t > 1) assert.ok(p.z > start.hip.z - 1, `durch die Wand ${p.z - start.hip.z}`)
    }
    const spread = Math.max(...end.joints.map((p) => p.distanceTo(end.hip)))
    assert.ok(spread < 1.15, `Glieder auseinandergezogen ${spread}`)
    const resting = Math.max(...end.turns.map((q, j) => q.angleTo(frames.at(-20).turns[j])))
    if (resting < 0.002) ends.still = (ends.still || 0) + 1
    ends.push(end)
  }
  assert.ok(ends.still > 9, `kommt nicht zur Ruhe ${ends.still}`)
  assert.ok(ends.some((e) => e.up > 0.5) && ends.some((e) => e.up < -0.5), 'alle fallen gleich')
  assert.ok(new Set(ends.map((e) => e.joints.map((p) => p.clone().sub(e.hip).toArray().map((v) => v.toFixed(1))).join())).size === ends.length)
  console.log('Bewegung der Infizierten · Füsse stehen fest, nichts springt, jeder fällt und liegt anders')
}
import { patrols, kinds } from './src/patrols.js'
{
  const streets = JSON.parse(readFileSync(new URL('./assets/names.json', import.meta.url)))
  const all = patrols(41, streets)
  assert.deepEqual(all, patrols(41, streets))
  assert.notDeepEqual(all.slice(0, 5), patrols(42, streets).slice(0, 5))
  assert.ok(all.length > 700 && all.length < 1500, String(all.length))
  assert.equal(new Set(all.map((a) => a.kind)).size, kinds)
  assert.ok(all.every((a) => Math.hypot(a.x - pod.x, a.z - pod.z) > 45))

  const bag = inventory(), story = awakening(false)
  const player = {
    p: new Vector3(), yaw: 0, pitch: 0, story, speed: 0, clear() {},
    reset(place) {
      if (place !== pod) story.travel()
      this.p.set(place.x, 0, place.z)
    },
  }
  const nav = {
    spawn: (p) => new Vector3(p.x, 0, p.z), sight: () => true, walk: () => true,
    move(p, x, z) {
      p.x += x
      p.z += z
      return true
    },
  }
  const sounds = []
  function fight(anchors, yaw = 0) {
    const game = encounters(player, bag, { effect: (name) => sounds.push(name) }, nav, anchors)
    game.begin({})
    story.travel()
    bag.restore(['bat'], 'bat')
    player.p.set(0, 0, 0)
    player.yaw = yaw
    sounds.length = 0
    return game
  }
  const run = (game, until, limit = 900) => {
    let n = 0
    while (!until() && n++ < limit) game.step(1 / 30)
    return n < limit
  }
  // From the front the bat stops the hits until the guard breaks. Then it hurts.
  const front = fight([{ x: 0, z: -1.26 }])
  front.hold(true)
  assert.ok(run(front, () => front.spent))
  const stopped = sounds.filter((name) => name === 'block' || name === 'break').length
  assert.ok(stopped >= 2 && stopped <= 3)
  assert.equal(front.health, 100)
  front.strike()
  assert.equal(front.swing, 0)
  for (let i = 0; i < 10; i++) front.step(1 / 30)
  assert.ok(!front.blocking && !player.guarding)
  assert.ok(run(front, () => front.health < 100))
  // It recovers only while lowered, and the player cannot strike behind it.
  const alone = fight([{ x: 500, z: 500 }])
  alone.guard = 0.5
  alone.hold(true)
  for (let i = 0; i < 90; i++) alone.step(1 / 30)
  assert.ok(alone.blocking && player.guarding)
  assert.equal(alone.guard, 0.5)
  alone.hold(false)
  for (let i = 0; i < 90; i++) alone.step(1 / 30)
  assert.equal(alone.guard, 1)
  assert.equal(alone.raise, 0)
  bag.select('hands')
  alone.hold(true)
  for (let i = 0; i < 10; i++) alone.step(1 / 30)
  assert.ok(!alone.blocking)
  // Neither the back nor the side is covered.
  for (const yaw of [Math.PI, Math.PI / 2, -1.1]) {
    const game = fight([{ x: 0, z: -1.26 }], yaw)
    game.hold(true)
    assert.ok(run(game, () => game.health < 100))
    assert.equal(game.guard, 1)
  }
  // Two pursuers keep apart. Random ones never appear right in front of the player.
  const pair = fight([{ x: 0.2, z: -9 }, { x: 0, z: -9 }])
  for (let i = 0; i < 120; i++) pair.step(1 / 30)
  assert.ok(Math.hypot(pair.actors[0].p.x - pair.actors[1].p.x, pair.actors[0].p.z - pair.actors[1].p.z) > 0.6)
  const wild = fight([{ x: 0, z: -12, wild: true, kind: 5 }])
  wild.step(1 / 30)
  assert.equal(wild.actors[0], null)
  player.p.z = 25
  wild.step(1 / 30)
  assert.equal(wild.actors[0].kind, 5)
  console.log('Blocken und zufällige Infizierte · Richtung, Ausdauer, gebrochene Deckung, Verteilung')
}

import { saves, slotCount } from './src/saves.js'
import { session } from './src/session.js'
import { exploration, sight } from './src/exploration.js'
{
  const data = new Map()
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
  const store = saves(storage)
  assert.equal(store.latest(), -1)
  assert.deepEqual(store.list(), Array(slotCount).fill(null))
  const bag = inventory(),
    story = awakening(false)
  const player = {
    p: new Vector3(), yaw: 0, pitch: 0, story, speed: 0, grounded: true,
    clear() {},
    reset(place) {
      if (place !== pod) this.story.travel()
      this.ride = this.school = null
      this.placed = place
      this.p.set(place.x, place.y ?? 0, place.z)
    },
  }
  const nav = { spawn: (p) => new Vector3(p.x, 0, p.z), sight: () => false, walk: () => true, move: () => true }
  const game = encounters(player, bag, { effect() {} }, nav, [{ x: 0, z: -1 }, { x: 2, z: 0 }])
  const explored = exploration()
  const journey = session({
    player, bag, game, explored, store, where: () => 'Schmiedgasse', stopNames: ['Riethüsli', 'Güterbahnhof'],
    tunnels: [{ name: 'Unterführung Ost' }],
    arrivalView: (stop, side) => ({ x: 70 + stop, z: side, arrival: { stop, side } }),
  })
  // Nothing is written before a game has been chosen.
  journey.save()
  assert.equal(data.size, 0)
  journey.start(1, null)
  assert.equal(store.latest(), 1)
  assert.equal(store.read(1).pose, null)
  assert.ok(story.locked)

  story.travel()
  player.p.set(12.3456, 2, -7)
  bag.restore(['bat', 'unknown'], 'bat')
  game.health = 50
  game.cycle = 3
  game.fallen.add(0)
  journey.tick(5)
  const saved = store.read(1)
  assert.deepEqual(saved.pose, { x: 12.346, y: 2, z: -7, yaw: 0, pitch: 0 })
  assert.deepEqual([saved.place, saved.cycle, saved.health, saved.items, saved.fallen], ['Schmiedgasse', 3, 50, ['bat'], [0]])

  // The surroundings are explored, the distance is not.
  assert.ok(explored.known(12, -7) && !explored.known(400, 400))
  explored.visit(-3000, 1500)
  assert.ok(explored.known(-3000, 1500) && explored.known(-3000 + sight - 40, 1500))
  assert.ok(!explored.known(-3000 + sight + 60, 1500) && explored.known(-3000 + sight + 60, 1500, 100))
  journey.save()
  saved.map = store.read(1).map

  // Indoors the last point outside is kept.
  player.school = {}
  player.p.set(400, 0, 400)
  journey.save()
  assert.equal(store.read(1).pose.x, 12.346)
  assert.ok(!explored.known(400, 400))
  player.school = null
  player.ride = { run: { stop: 1, side: 0 } }
  journey.save()
  player.ride.run.stop = -1
  journey.stop()
  assert.deepEqual(store.read(1).pose, { stop: 1, side: 0 })
  assert.equal(store.read(1).place, 'Güterbahnhof')

  // A new game in another slot starts clean, the older one resumes unchanged.
  journey.start(0, null)
  assert.ok(!explored.known(-3000, 1500))
  assert.deepEqual([game.health, game.cycle, bag.items.length, game.fallen.size], [100, 1, 0, 0])
  journey.start(1, saved)
  assert.deepEqual([game.health, game.cycle, bag.equipped, story.phase], [50, 3, 'bat', 'explore'])
  assert.ok(explored.known(-3000, 1500))
  assert.ok(Number.isInteger(saved.seed) && game.seed === saved.seed)
  assert.deepEqual([player.p.x, player.p.y, player.placed.exact], [12.346, 2, true])
  game.step(1 / 30)
  assert.equal(game.actors[0], null)
  assert.equal(game.actors[1].health, 3)
  journey.start(1, { ...saved, pose: { stop: 1, side: 1 } })
  assert.deepEqual(player.placed.arrival, { stop: 1, side: 1 })
  journey.start(1, { ...saved, pose: { ...saved.pose, tunnel: 'Unterführung Ost' } })
  assert.equal(player.placed.tunnel.name, 'Unterführung Ost')

  // Leaving during the blackout saves the next cycle, never the moment before death.
  game.health = 0
  game.dying = 0.5
  journey.save()
  const next = store.read(1)
  assert.deepEqual([next.cycle, next.health, next.items, next.pose], [4, 100, [], null])
  const atlas = exploration()
  atlas.load(next.map)
  assert.ok(atlas.known(-3000, 1500))
  for (const damaged of [undefined, '', '!', 'AAAA', 7]) {
    atlas.load(damaged)
    assert.ok(!atlas.known(-3000, 1500))
  }
  atlas.visit(99999, 99999)
  assert.ok(!atlas.known(99999, 99999))

  for (const text of ['{', 'null', '{"v":99}', JSON.stringify({ ...saved, health: 'x' }), JSON.stringify({ ...saved, pose: { x: 1 } })]) {
    data.set('creep-sg.save.3', text)
    assert.equal(store.read(2), null)
  }
  const blocked = saves(null)
  assert.equal(blocked.available, false)
  assert.equal(blocked.latest(), -1)
  assert.equal(blocked.write(0, saved), false)
  console.log('Spielstände · Speichern, Laden, Tram, Innenraum, Karte, Tod und beschädigte Daten')
}

import { tiles, kinds as surveyed, unpack, treads, parking, wallThickness, furnished } from './src/grounds.js'
import { nearRail as onRails, roofed, onPlatform } from './src/railBed.js'
import { routes as tramRoutes, platformSide as sideOf } from './src/timetable.js'
{
  const buffer = (name) => { const b = read(name); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }
  const objects = JSON.parse(read('objects').toString())
  const network = networkField(buffer('network'), buffer('verges'))
  for (const kind of surveyed) {
    assert.ok(objects[kind].length, kind)
    for (const row of objects[kind])
      for (const [x, z] of unpack(row)) assert.ok(x > -6700 && x < 4700 && z > -3600 && z < 3700, kind + ' ' + x + ' ' + z)
  }
  assert.deepEqual(unpack([20, 40, 20, 0, 0, -20]), [[1, 2], [2, 2], [2, 1]])
  const field = tiles(objects, network.poles)
  const total = surveyed.reduce((s, k) => s + objects[k].length, 0)
  assert.equal([...field.values()].reduce((s, t) => s + t.objects.length, 0), total)
  // Steps climb evenly, stay above the slope and end inside the outline.
  const ramp = (x, z) => z * 0.5
  const steps = treads([[0, 0], [2, 0], [2, 6], [0, 6]], ramp)
  assert.ok(steps.length >= 16 && steps.length <= 19, 'Stufen ' + steps.length)
  steps.forEach((s, i) => {
    assert.ok(!i || (s.y - steps[i - 1].y > 0.13 && s.y - steps[i - 1].y < 0.2))
    for (const [x, z] of s.corners) assert.ok(x > -0.01 && x < 2.01 && z > -0.01 && z < 6.04 && s.y > ramp(x, z) - 0.001)
  })
  assert.equal(treads([[0, 0], [2, 0], [2, 6], [0, 6]], () => 3).length, 0)
  assert.ok(Math.abs(wallThickness([[0, 0], [10, 0], [10, 0.4], [0, 0.4]]).thickness - 0.385) < 0.01)
  // Surveyed shelters never stand in the hand-built tram stops, but the others stay.
  const roofs = [...field.values()].flatMap((t) => t.objects).filter((o) => o.kind === 'stops' || o.kind === 'shelters')
  const free = roofs.filter((o) => !furnished(o))
  const hull = (ring, x, z) => ring.reduce((c, [a, b], i) => {
    const [u, v] = ring[(i + 1) % ring.length]
    return b > z !== v > z && x < ((u - a) * (z - b)) / (v - b) + a ? !c : c
  }, false)
  for (const [side, route] of tramRoutes.entries())
    for (const [i, s] of route.stops.entries()) {
      if (!roofed(i) || (side && (i === 0 || i === 6))) continue
      for (let d = -18; d <= 18; d++)
        for (const w of [1.6, 2.6, 3.5, 4.4, 5.2]) {
          const p = route.at(s + d), q = route.at(s + d + 1), l = Math.hypot(q.x - p.x, q.z - p.z)
          const x = p.x - ((q.z - p.z) / l) * w * sideOf(i, side), z = p.z + ((q.x - p.x) / l) * w * sideOf(i, side)
          const hit = free.find((o) => Math.hypot(o.x - x, o.z - z) < 40 && hull(o.ring, x, z))
          assert.ok(!hit, 'Doppelte Wartehalle an Haltestelle ' + i + ' ' + hit?.x + ' ' + hit?.z)
        }
    }
  const spared = roofs.filter((o) => onPlatform(o.ring))
  assert.ok(spared.length > 4 && spared.length < 14, 'Wartehallen an Perrons ' + spared.length)
  assert.ok(free.length > roofs.length - 40)
  let cars = 0
  for (const tile of field.values())
    for (const pole of tile.poles) {
      const p = parking(pole, { sample: network.sample, spans: { height: () => -Infinity }, ground: () => 0 })
      if (!p) continue
      cars++
      assert.equal(network.sample(p.x, p.z), 7)
      assert.ok(!onRails(p.x, p.z, 3.5))
    }
  assert.ok(cars > 1500, 'Parkplätze ' + cars)
  console.log('Quartiere · ' + total + ' vermessene Objekte, Treppenstufen, Mauern und ' + cars + ' mögliche Autoplätze')
}
{
  // A car at 2000 / 0 on a street that starts at x = 2003 beside a garden.
  const collide = (p) => {
    const d = Math.hypot(p.x - 2000, p.z)
    if (d >= 1) return { wall: false }
    p.x = 2000 + (d ? (p.x - 2000) / d : 1)
    p.z = d ? p.z / d : 0
    return { wall: true }
  }
  const nav = streetNavigation({
    water: () => false, trains: { bodies: [] },
    city: { collide, roof: () => null, cast: () => null },
    land: { ground: () => 0, spans: { height: () => -Infinity }, network: { sample: (x) => (x > 2003 ? 7 : 0) } },
  })
  assert.ok(nav.spawn({ x: 1999, z: 0 }, true).x > 2003)
  assert.ok(nav.spawn({ x: 1990, z: 0 }, true), 'Ohne Strasse in der Nähe gilt der nächste freie Platz')
  const held = new Vector3(2000.3, 0, 0.2)
  nav.release(held)
  assert.ok(Math.hypot(held.x - 2000, held.z) >= 1 && Math.hypot(held.x - 2000, held.z) < 2)
  const free = new Vector3(1995, 0, 0)
  nav.release(free)
  assert.equal(free.x, 1995)
  console.log('Infizierte · Start auf befestigtem Boden, Befreien aus nachgeladenen Hindernissen')
}
import { bratwurst, waves, allowed, relief } from './src/bratwurst.js'
import { advice } from './src/grillLabels.js'
import { boosts as effects, consume, goods, food, stock } from './src/vending.js'
import { satchel } from './src/satchel.js'
import { packet } from './src/packets.js'
import { cellAt, slot } from './src/machineModel.js'
import { clips as radioClips, radioRate } from './src/radio.js'
{
  const wav = read('radio')
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
  assert.equal(wav.readUInt16LE(22), 1)
  assert.equal(wav.readUInt32LE(24), radioRate)
  assert.equal(wav.readUInt16LE(34), 16)
  let end = 0
  for (const [id, [start, count]] of Object.entries(radioClips)) {
    assert.ok(start >= end && count > radioRate && 44 + (start + count) * 2 <= wav.length, id)
    let energy = 0
    for (let i = start; i < start + count; i++) energy += (wav.readInt16LE(44 + 2 * i) / 32768) ** 2
    assert.ok(energy / count > 0.001, id)
    end = start + count
  }
  for (const id of ['minute', 'seconds']) assert.ok(radioClips[id][1] / radioRate < 5.5)
}
function hear(q, expected) {
  const heard = []
  for (let i = 0; i < 9 && (q.note || q.broadcast); i++) {
    const line = q.broadcast || q.note
    if (line.clip) {
      assert.equal(line, q.broadcast)
      assert.ok(radioClips[line.clip][1] / radioRate < line.time)
      heard.push(line.clip)
    } else assert.ok(!line.title.startsWith('Funkgerät'))
    q.tick(line.time + 0.01)
  }
  assert.deepEqual(heard, expected)
}
import { quest } from './src/quest.js'
import { grill, machines } from './src/questSites.js'
{
  // A perfect cook serves everything, nobody gets a second chance on the coals.
  const cook = (use) => {
    const run = bratwurst()
    run.tick(60, 0)
    assert.equal(run.phase, 'brief', 'Die Mission wartet auf das Anfeuern')
    run.use()
    for (let t = 0; t < 400 && !run.over; t += 0.05) {
      run.tick(0.05, 0)
      if (use && run.next && run.next.heat >= run.plan.golden) use(run)
    }
    return run
  }
  const good = cook((run) => run.use())
  assert.equal(good.phase, 'won')
  assert.equal(good.served, waves.reduce((s, w) => s + w.sausages, 0))
  assert.deepEqual([good.medal(0), good.medal(9)], [3, 2])
  const idle = cook()
  assert.equal(idle.phase, 'lost')
  assert.equal(idle.lost, allowed + 1)
  const early = bratwurst()
  assert.equal(early.use(), 'light')
  while (early.phase !== 'wave' || !early.next) early.tick(0.05, 0)
  for (let i = 0; i < 100; i++) early.tick(0.05, 0)
  const heat = early.next.heat
  assert.deepEqual(advice(early.next, early.plan), ['Warten', 'wait'])
  assert.equal(early.use(), 'early')
  assert.equal(advice(early.next, early.plan)[0], 'Zu früh!')
  assert.ok(early.next.heat < heat / 2)
  assert.equal(early.use(), null, 'Nach einem Fehlgriff ist die Hand kurz gebunden')

  // The whole mission around it, with a flat and empty square.
  const story = awakening(false)
  story.travel()
  const player = { p: new Vector3(0, 0, 0), yaw: 0, pitch: 0, story, clear() {}, reset(q) { this.p.set(q.x, 0, q.z) } }
  const at = (q, dx = 0, dz = 0) => player.p.set(q.x + dx, 0, q.z + dz)
  const nav = {
    spawn: (q) => new Vector3(q.x, 0, q.z), sight: () => true, walk: () => true, release() {},
    move: (p, x, z) => ((p.x += x), (p.z += z), true),
    *route(a, b) { return [b] },
  }
  const bag = inventory()
  const game = encounters(player, bag, { effect() {} }, nav, [])
  game.begin({})
  story.travel()
  let dice = 0.9
  const q = quest({ player, bag, game, sound: {}, random: () => dice })
  q.load()
  at(grill.field)
  q.tick(0.01)
  assert.equal(q.run, null, 'Ohne die Kathedrale bleibt der Marktplatz dunkel')
  q.load({ medals: { mass: 1 } })
  const enter = () => {
    at(grill.field, 9)
    q.tick(0.01)
    at(grill.field)
    q.tick(0.01)
  }
  at(grill.field)
  q.tick(0.01)
  assert.equal(q.run, null, 'Ein im Feld geladenes Spiel startet nichts von selbst')
  enter()
  assert.equal(q.run, null, 'Ohne Waffe beginnt keine Mission')
  bag.restore(['bat'], 'hands')
  enter()
  assert.ok(q.run && bag.equipped === 'bat')
  at(grill.mustard)
  assert.equal(q.prompt().verb, 'Senf dazu')
  q.action()
  q.tick(0.01)
  assert.equal(q.run, null)
  assert.ok(q.banner.text.startsWith('Senf'))
  assert.equal(q.coins, 0)
  // Being overrun ends the mission, not the life.
  game.health = 80
  enter()
  assert.equal(game.onDefeat(), true)
  assert.equal(game.health, 80)
  assert.equal(game.guests.length, 0)
  // Leaving the grill for too long counts as giving up.
  enter()
  at(grill, 30)
  for (let i = 0; i < 60; i++) q.tick(0.1)
  assert.equal(q.run, null)
  const win = () => {
    enter()
    at(grill, 2)
    assert.equal(q.prompt().verb, 'Anfeuern')
    q.action()
    for (let i = 0; i < 9000 && q.run; i++) {
      if (q.run.next && q.run.next.heat < q.run.plan.golden) assert.equal(q.prompt().verb, undefined)
      q.tick(0.05)
      for (const a of game.guests) a.health = 0
      if (q.run?.next && q.run.next.heat >= q.run.plan.golden) q.action()
    }
  }
  assert.equal(bag.floor.tongs, undefined)
  win()
  assert.equal(q.medals.grill, 3)
  hear(q, ['awake', 'alone'])
  assert.equal(q.coins, 20)
  assert.ok(bag.floor.tongs)
  at(grill.reward)
  assert.equal(bag.near(player), 'tongs')
  assert.ok(bag.take(player) && bag.has('tongs'))
  win()
  assert.equal(q.coins, 20, 'Dieselbe Medaille zahlt nur einmal')

  // Every machine is mostly empty, but always feeds somebody and helps in a fight.
  for (const i of machines.keys()) {
    const held = stock(i).filter(Boolean)
    assert.deepEqual(stock(i), stock(i))
    assert.ok(stock(i).length === 20 && held.length >= 5 && held.length <= 7)
    assert.ok(held.some((c) => food.includes(c.id)) && held.some((c) => effects[c.id]))
    assert.ok(held.every((c) => c.n >= 1 && c.n <= 3))
  }
  for (const id in goods) {
    assert.ok(machines.some((m, i) => stock(i).some((c) => c?.id === id)), id + ' gibt es irgendwo')
    assert.ok(packet(id).includes('<svg') && !packet(id).includes('undefined'))
  }

  // The mouse finds every compartment, and nothing next to the glass.
  for (let i = 0; i < 20; i++) assert.equal(cellAt(slot(i).x, slot(i).y + 0.08), i)
  for (const [x, y] of [[-0.5, 1], [0.3, 1], [0, 0.6], [0, 1.7]]) assert.equal(cellAt(x, y), -1)

  // Shopping: money becomes provisions, nothing is eaten at the machine.
  const m = machines[2], shelf = () => q.shelf(m)
  const has = (id) => shelf().findIndex((c) => c?.id === id)
  at(m, Math.sin(m.yaw), Math.cos(m.yaw))
  q.coins = 60
  assert.equal(q.prompt().verb, 'Einkaufen')
  assert.equal(q.buy(0), 'empty', 'Ohne geöffneten Automaten geht nichts')
  q.action()
  game.health = 50
  const bar = has('bar'), price = goods.bar.price
  assert.equal(q.buy(shelf().findIndex((c) => !c)), 'empty')
  assert.equal(q.coins, 60)
  const before = shelf()[bar].n
  assert.equal(q.buy(bar), 'sold')
  assert.deepEqual([q.coins, game.health, q.food.cells[0], shelf()[bar]?.n || 0], [60 - price, 50, { id: 'bar', n: 1 }, before - 1])
  q.coins = 1
  const mint = has('mint')
  assert.equal(q.buy(mint), 'poor')
  // A stuck article is paid for and comes out with a blow, not twice.
  q.coins = 30
  dice = 0.05
  assert.equal(q.buy(mint), 'stuck')
  assert.deepEqual([q.coins, q.buy(mint), q.coins, has('mint')], [26, 'hangs', 26, mint])
  const hung = JSON.parse(JSON.stringify(q.save()))
  q.load(hung)
  assert.equal(q.prompt().verb, 'Dagegenschlagen', 'Auch nach dem Laden hängt der Artikel noch')
  q.action()
  assert.deepEqual([q.food.cells[1], q.prompt().verb], [{ id: 'mint', n: 1 }, 'Einkaufen'])
  q.action()
  dice = 0.9
  assert.equal(q.buy(mint), 'sold')
  q.shop = null

  // Eating takes a second with both hands busy, then it works.
  assert.equal(q.eat(5), false)
  assert.equal(q.eat(0), true)
  q.tick(0.5)
  assert.deepEqual([game.health, game.eating, q.eat(1)], [50, true, false])
  game.swing = 0
  game.strike()
  assert.equal(game.swing, 0, 'Mit vollem Mund schlägt niemand zu')
  q.tick(0.6)
  assert.deepEqual([game.health, game.eating, q.food.cells[0]], [75, false, null])
  assert.equal(q.eat(1, true), true)
  assert.deepEqual([q.boosts.mint, game.scent, q.food.cells[1]], [60, 0.5, { id: 'mint', n: 1 }])
  q.food.add('bar')
  game.health = 100
  assert.deepEqual([q.eat(0), q.food.cells[0].n], [false, 1], 'Satt wird nichts verschwendet')
  for (const [id, key, factor] of [['energy', 'boost', 1.25], ['sugar', 'haste', 1.25], ['nuts', 'power', 1.5], ['coffee', 'recovery', 2]]) {
    assert.equal(q.eat(q.food.add(id), true), true)
    assert.equal((key === 'boost' ? player : game)[key], factor)
  }
  q.tick(91)
  assert.deepEqual([player.boost, game.haste, game.power, game.scent, game.recovery], [1, 1, 1, 1, 1])
  // Four places, three of a kind. Dying costs the boosts, not the bag.
  const pouch = satchel()
  for (const id of ['bar', 'bar', 'bar', 'bar', 'nuts', 'mint']) assert.ok(pouch.add(id) >= 0)
  assert.deepEqual([pouch.cells[0].n, pouch.cells[1].n, pouch.room('coffee'), pouch.room('bar'), pouch.add('coffee')], [3, 1, false, true, -1])
  assert.deepEqual([pouch.take(2), pouch.cells[2], pouch.add('coffee')], ['nuts', null, 2], 'Die Plätze bleiben an ihrer Taste')
  q.food.load(pouch.save())
  // Bags from the time of six places: the rest moves up as far as there is room.
  pouch.load([['bar', 2], ['mint', 3], null, ['nuts', 1], ['bar', 2], ['coffee', 2]])
  assert.deepEqual(pouch.save(), [['bar', 3], ['mint', 3], ['bar', 1], ['nuts', 1]])
  dice = 0.9
  q.action()
  assert.equal(q.buy(mint) === 'sold' || q.buy(mint) === 'empty', true)
  for (const c of q.food.cells) if (c) c.n = 3
  const other = shelf().findIndex((c) => c)
  q.coins = 60
  assert.deepEqual([q.buy(other), q.coins], ['full', 60], 'Ein voller Beutel kostet nichts')
  // Bought out completely: gone for good, and dark on the map.
  for (let i = 0; i < 20; i++)
    while (shelf()[i]) {
      q.food.load()
      q.coins = 60
      assert.equal(q.buy(i), 'sold')
    }
  assert.deepEqual(q.bare, [m])
  q.shop = null
  q.coins = 12
  const copy = JSON.parse(JSON.stringify(q.save()))
  q.load()
  assert.deepEqual([q.coins, q.medals.grill, q.food.empty, q.bare.length], [0, undefined, true, 0])
  q.load(copy)
  assert.deepEqual([q.coins, q.medals.grill, q.bare.length, shelf().every((c) => !c)], [12, 3, 1, true])
  q.load({ coins: 'viele', medals: { grill: -4 }, boosts: { energy: 1e9 }, food: [['gold', 2], ['bar', 99], 7, ['bar', -1]], sold: { 2: { [bar]: 1e9, 99: 4 }, 900: { 1: 1 }, 3: 'x' }, stuck: [2, 99] })
  assert.deepEqual([q.coins, q.boosts.energy, q.food.cells], [0, 90, [null, { id: 'bar', n: 3 }, null, null]])
  assert.equal(q.prompt().verb, 'Einkaufen')
  for (let i = 0; i < 100; i++) {
    const body = { health: 5 }
    consume('surprise', body, {}, () => i / 100)
    assert.ok(body.health >= 1, 'Die Überraschung tötet nicht')
  }
  // In sight of every mission, and the one in the school only from inside.
  for (const [name, o] of [['Marktplatz', grill], ['Hauptbahnhof', trainSite.field], ['Bahnhof AB', tramway.field], ['Riethüsli', tramway.reward], ['GBS', classField]])
    assert.ok(machines.some((v) => Math.hypot(v.x - o.x, v.z - o.z) < 25), 'Automat bei ' + name)
  const hall = machines.find((v) => v.indoors)
  at(hall, Math.sin(hall.yaw), Math.cos(hall.yaw))
  assert.equal(q.prompt(), null)
  player.school = { floor: 0 }
  assert.equal(q.prompt().verb, 'Einkaufen')
  player.school = null
  assert.ok(machines.length > 50 && relief.serve > 0)
  for (const [i, a] of machines.entries())
    for (const b of machines.slice(0, i)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 60, 'Automaten in der ganzen Stadt')
  console.log('Bratwurst-Alarm · Regeln, Niederlagen, Belohnung, ' + machines.length + ' Automaten und Spielstand')
}
import { clips, hearing, loudness, pause } from './src/groan.js'
import { rng as voiceDice } from './src/utils.js'
{
  // The table of start times has to match the packed recordings.
  const wav = inflateSync(readFileSync('assets/voices.bin'))
  const seconds = wav.readUInt32LE(40) / wav.readUInt32LE(28)
  assert.equal(clips.length, 24)
  for (const [i, [start, length]] of clips.entries()) {
    assert.ok(length > 0.25 && start + length <= (clips[i + 1]?.[0] ?? seconds))
    let peak = 0
    for (let k = Math.floor(start * 44100); k < (start + length) * 44100 - 1; k++) peak = Math.max(peak, Math.abs(wav.readInt16LE(44 + k * 2)))
    assert.ok(peak > 9000, 'Aufnahme ' + (i + 1))
  }
  for (let d = 1; d <= hearing; d++) {
    assert.ok(loudness(d) < loudness(d - 1), 'Näher heisst lauter')
    assert.ok(pause(d, true, () => 0.5) > pause(d - 1, true, () => 0.5), 'Näher heisst öfter')
  }
  assert.equal(loudness(hearing + 5), 0)
  const story = awakening(false)
  const player = { p: new Vector3(0, 0, -200), yaw: 0, pitch: 0, story, clear() {}, reset(q) { this.p.set(q.x, 0, q.z) } }
  // Nobody moves, so distance and side stay known.
  const nav = { spawn: (q) => new Vector3(q.x, 0, q.z), sight: () => false, walk: () => true, release() {}, move: () => false, *route() { return [] } }
  const heard = []
  const game = encounters(player, inventory(), { effect() {}, groan: (v) => heard.push(v) }, nav, [{ x: 10, z: -200 }, { x: -22, z: -200 }, { x: 45, z: -200 }])
  game.begin({})
  story.travel()
  player.reset({ x: 0, z: -200 })
  // Pauses are random in the game. A fixed row keeps this comparison stable.
  const dice = Math.random
  Math.random = voiceDice(7)
  for (let i = 0; i < 1800; i++) game.step(1 / 60)
  Math.random = dice
  const right = heard.filter((v) => v.pan > 0.5), left = heard.filter((v) => v.pan < -0.5)
  assert.equal(right.length + left.length, heard.length, 'Wer zu weit weg ist, bleibt stumm')
  assert.ok(right.length > left.length && left.length > 1)
  assert.ok(right[0].near > left[0].near * 3 && right[0].hidden)
  heard.length = 0
  for (const a of game.actors) if (a) a.health = 0
  for (let i = 0; i < 900; i++) game.step(1 / 60)
  assert.equal(heard.length, 0, 'Besiegte schweigen')
  console.log('Stimmen · Lautstärke, Häufigkeit, Richtung und Stille')
}
import { connection, limit, load, rush } from './src/anschluss.js'
import { trolley } from './src/trolley.js'
import { underNavigation } from './src/underNavigation.js'
import { depot } from './src/questSites.js'
{
  const [hall] = tunnels
  const high = 20.018
  // The station without its furniture: passages below, one flat level above.
  const settle = (body, x, y, z) => {
    const { tunnel } = body, floor = walkHub(body)
    const h = (floor ?? 20) + 0.018
    if (Math.abs(h - y) > 0.3) {
      body.p.set(x, y, z)
      body.tunnel = tunnel
    } else body.p.y = h
  }
  const put = (u, v, y = high) => {
    const { x, z } = world(u, v)
    return new Vector3(x, y, z)
  }

  // Rules: the track changes once, the train leaves early, four suitcases may go.
  for (const [dice, track] of [[0, 1], [0.5, 3], [0.99, 7]]) {
    const run = connection(() => dice)
    run.tick(50, 0)
    assert.equal(run.clock, limit, 'Die Zeit läuft erst mit gelöster Bremse')
    run.start()
    assert.equal(run.change(), false)
    run.enter()
    assert.equal(run.finish(), false)
    assert.ok(run.change() && !run.change())
    assert.equal(run.track, track)
    assert.ok(run.arrive() && run.early && run.clock === rush)
    assert.deepEqual([run.medal(0), run.medal(3)], [3, 2])
    for (let i = 0; i < 4; i++) run.drop()
    assert.deepEqual([run.over, run.medal(0)], [false, 1])
    run.drop()
    assert.deepEqual([run.phase, run.cases], ['lost', load - 5])
  }
  const late = connection()
  late.start()
  assert.deepEqual(late.tick(limit, 9), ['left60', 'left30', 'left10', 'gone'])
  assert.equal(late.phase, 'lost')

  // Down the main stairs: gently nothing falls, unbraked the load does.
  const ride = (brakes) => {
    const cart = trolley(settle)
    const player = { p: put(73.4, 39.8), v: new Vector3(), yaw: 0, tunnel: null }
    const ahead = world(73.4, 30)
    player.yaw = Math.atan2(ahead.x - player.p.x, player.p.z - ahead.z)
    cart.place({ ...world(73.4, 38.6), y: high, yaw: player.yaw })
    cart.grab(player)
    let falls = 0
    for (let i = 0; i < 4000 && local(cart.p.x, cart.p.z).v > 22; i++) {
      cart.push(player, 1 / 120, { push: !brakes || cart.grade > -0.1, pull: brakes && cart.speed > 1.2 && cart.grade < -0.1 })
      falls += cart.events.splice(0).filter((e) => e === 'drop').length
    }
    assert.ok(local(cart.p.x, cart.p.z).v <= 22 && cart.tunnel === hall && player.tunnel === hall)
    assert.ok(Math.abs(player.p.distanceTo(cart.p) - cart.reach) < 0.05)
    return falls
  }
  assert.equal(ride(true), 0)
  assert.ok(ride(false) >= 1)

  // Up to every platform: heaving works, letting go lets it roll back.
  const climb = (f, beat) => {
    const cart = trolley(settle), player = { v: new Vector3(), tunnel: hall }
    const at = (d) => atFlight(f, 0, d)
    const top = at(f.d), foot = at(0), yaw = Math.atan2(top.x - foot.x, foot.z - top.z)
    const start = atFlight(f, 0, -0.6), me = atFlight(f, 0, -1.78)
    cart.place({ ...start, y: hall.y + 0.018, yaw, tunnel: hall })
    Object.assign(player, { p: new Vector3(me.x, hall.y + 0.018, me.z), yaw })
    cart.grab(player)
    let t = 0
    for (; t < 40 && cart.tunnel; t += 1 / 120) {
      if (beat && Math.floor(t / beat) !== Math.floor((t - 1 / 120) / beat)) cart.heave()
      cart.push(player, 1 / 120, { push: true })
    }
    return { cart, t }
  }
  for (const f of hall.flights.filter((f) => f.du === -1)) {
    const { cart, t } = climb(f, 0.22)
    assert.ok(!cart.tunnel && Math.abs(cart.p.y - high) < 0.05, 'Oben bei ' + f.tracks)
    assert.ok(t > 5 && t < 25)
  }
  const { cart: tired } = climb(hall.flights.find((f) => f.tracks === '1'), 0)
  assert.ok(tired.tunnel === hall && tired.p.y < hall.y + 1, 'Ohne Stemmen geht es nicht hinauf')
  const loose = trolley(settle), steep = hall.flights.find((f) => f.tracks === '1')
  loose.place({ ...atFlight(steep, 0, 4), y: hall.y + ((steep.top - hall.y) * 4) / steep.d + 0.018, yaw: 0, tunnel: hall })
  loose.brake = false
  for (let i = 0; i < 1200; i++) loose.roll(1 / 120)
  assert.ok(loose.p.y < hall.y + 0.3, 'Ein losgelassener Wagen rollt die Treppe hinunter')

  // Both guided routes are wide enough for the trolley.
  const body = { p: new Vector3(), radius: 0.42 }
  for (const { way, deep } of [depot, ...Object.values(depot.tracks)])
    for (let i = deep[0]; i < deep[1] - 1; i++)
      for (let k = 0; k <= 1; k += 0.05) {
        const q = world(way[i][0] + (way[i + 1][0] - way[i][0]) * k, way[i][1] + (way[i + 1][1] - way[i][1]) * k)
        body.tunnel = hall
        body.p.set(q.x, 0, q.z)
        walkHub(body)
        assert.ok(Math.hypot(body.p.x - q.x, body.p.z - q.z) < 0.35, 'Weg frei bei ' + way[i])
      }

  // Pursuit below ground: around a corner, never through a wall.
  const nav = underNavigation(hall)
  const here = nav.spawn(world(76, 4)), there = nav.spawn(world(60, 14.24))
  assert.equal(nav.sight(here, there), false)
  assert.ok(nav.sight(here, nav.spawn(world(76, -20))))
  let result
  for (const search = nav.route(here, there); ;) {
    const { done, value } = search.next()
    if (!done) continue
    result = value
    break
  }
  assert.ok(result?.length > 1)
  for (const [i, q] of result.entries()) assert.ok(nav.walk(i ? result[i - 1] : here, q))

  // The whole mission with doubles for city and train driver.
  const story = awakening(false)
  story.travel()
  const player = {
    p: new Vector3(), v: new Vector3(), yaw: 0, pitch: 0, story, tunnel: null, keys: new Set(), clear() {}, settle,
    reset(q) { this.p.set(q.x, high, q.z); this.tunnel = null; this.cart?.release() },
  }
  const open = {
    spawn: (q) => new Vector3(q.x, high, q.z), sight: () => true, walk: () => true, release() {},
    move: (p, x, z) => ((p.x += x), (p.z += z), true),
    *route(a, b) { return [b] },
  }
  const bag = inventory()
  const game = encounters(player, bag, { effect() {} }, open, [])
  game.begin({})
  story.travel()
  bag.restore(['bat'], 'bat')
  const q = quest({ player, bag, game, sound: {}, random: () => 0 })
  q.load()
  const { station } = q, { cart } = station
  const begin = () => {
    player.reset(depot.retry)
    q.tick(0.01)
    player.reset(depot.field)
    q.tick(0.01)
    assert.equal(q.run?.kind, 'train')
    player.reset({ x: depot.cart.x + 1, z: depot.cart.z + 1 })
    cart.p.y = high
    assert.equal(q.prompt().verb, 'Bremse lösen')
    q.action()
    assert.ok(cart.held && game.busy && !game.ready)
  }
  // Letting go frees the hands, and a thief takes a suitcase for good.
  begin()
  game.strike()
  assert.ok(!cart.held && !game.busy && game.swing > 0)
  const thief = game.summon({ x: cart.p.x + 1.1, z: cart.p.z }, 0)
  thief.grabs = true
  player.p.x -= 12
  for (let i = 0; i < 90 && q.run.cases === load; i++) {
    game.step(0.05)
    q.tick(0.05)
  }
  assert.equal(q.run.cases, load - 1)
  // Giving up puts everything back and costs nothing.
  game.health = 25
  player.p.x += 60
  for (let i = 0; i < 80 && q.run; i++) q.tick(0.1)
  assert.equal(q.run, null)
  assert.ok(q.banner.text.includes('im Stich gelassen'))
  assert.deepEqual([game.health, game.guests.length, q.coins], [100, 0, 0])
  assert.ok(gap(player.p, depot.field) > depot.field.r && gap(cart.p, depot.cart) < 0.01)
  // And the long way to sector D.
  begin()
  q.run.enter()
  cart.tunnel = player.tunnel = hall
  cart.p.copy(put(76, -9, hall.y))
  player.p.copy(put(76, -7.8, hall.y))
  q.tick(0.01)
  assert.deepEqual([q.run.phase, q.run.track, station.train.state], ['changed', 1, 'coming'])
  cart.tunnel = player.tunnel = null
  const door = depot.tracks[1].doors.D
  cart.p.copy(put(door.u, door.v))
  player.p.copy(put(door.u + 1.2, door.v))
  q.tick(0.01)
  assert.deepEqual([q.run.phase, q.run.sector], ['platform', 'D'])
  assert.notEqual(q.prompt()?.verb, 'Einladen', 'Der Zug muss zuerst stehen')
  for (let i = 0; i < 100; i++) {
    q.tick(0.1)
    for (const a of game.guests) a.health = 0
  }
  assert.equal(q.prompt().verb, 'Einladen')
  q.action()
  assert.deepEqual([q.run, q.medals.train, q.coins, game.busy, game.guests.length], [null, 3, 20, false, 0])
  hear(q, ['luggage', 'driver'])
  assert.ok(gap(bag.floor.case, door) < 4 && !bag.has('case'))
  const copy = JSON.parse(JSON.stringify(q.save()))
  q.load()
  assert.equal(q.medals.train, undefined)
  q.load(copy)
  assert.equal(q.medals.train, 3)
  assert.ok(bag.floor.case)

  // The suitcase hits everybody in front, the bat only one.
  bag.restore(['bat', 'case'], 'bat')
  for (const [id, hit] of [['bat', 1], ['case', 2]]) {
    player.reset({ x: 900, z: 900 })
    player.yaw = 0
    bag.restore(['bat', 'case'], id)
    for (let i = 0; i < 30; i++) game.step(0.05)
    const pair = [-0.5, 0.5].map((x) => game.summon({ x: 900 + x, z: 898.6 }, 0))
    for (const a of pair) Object.assign(a, { health: 2, cooldown: 9 })
    game.strike()
    for (let i = 0; i < 15; i++) game.step(0.05)
    assert.equal(pair.filter((a) => a.health < 2).length, hit, id)
    game.dismiss()
  }
  // Every weapon reaches exactly as far as waffen.json says.
  for (const [id, far, hit] of Object.keys(weapons).flatMap((id) => [[id, weapons[id].reach - 0.1, 1], [id, weapons[id].reach + 0.1, 0]])) {
    player.reset({ x: 900, z: 900 })
    bag.restore(Object.keys(weapons), id)
    for (let i = 0; i < 30; i++) game.step(0.05)
    const a = game.summon({ x: 900, z: 900 - far }, 0)
    Object.assign(a, { health: 2, cooldown: 9, stagger: 9 })
    game.strike()
    for (let i = 0; i < 15; i++) game.step(0.05)
    assert.equal(a.health < 2 ? 1 : 0, hit, id + ' auf ' + far + ' m')
    game.dismiss()
  }
  // The strokes show the reach: farthest at the contact frame, and back to rest.
  {
    const pose = (weapon, at) => {
      const hand = new Object3D()
      swingPose(hand, at, weapon, 1, false)
      return hand
    }
    for (const w of Object.values(weapons)) {
      const rest = pose(w, w.time)
      assert.ok(rest.position.length() < 1e-6 && Math.abs(rest.rotation.x) < 1e-6 && Math.abs(lunge(w.time, w)) < 1e-6)
      for (let t = 0.01; t < w.time; t += 0.01) assert.ok(pose(w, t).position.distanceTo(pose(w, t - 0.01).position) < 0.12 && lunge(t, w) < 0.24)
    }
    const out = (w, reach) => -pose({ ...w, reach }, w.contact).position.z + lunge(w.contact, { ...w, reach })
    assert.ok(out(weapons.case, 4) > out(weapons.case, 2.2) + 0.25 && out(weapons.ruler, 3.6) > out(weapons.ruler, 2.4) + 0.25)
    assert.ok(out(weapons.ruler, 3.6) > out(weapons.bat, 2.3) + 0.4)
  }
  // A fresh fight: the player looks north, everybody else stands still.
  const ring = (id, places) => {
    game.dismiss()
    player.reset({ x: 900, z: 900 })
    player.yaw = 0
    bag.restore(Object.keys(weapons), id)
    for (let i = 0; i < 30; i++) game.step(0.05)
    return places.map(([x, z]) => Object.assign(game.summon({ x: 900 + x, z: 900 - z }, 0), { health: 50, cooldown: 99, stagger: 0.8 }))
  }
  const blow = () => {
    const before = game.guests.map((a) => a.health)
    game.strike()
    for (let i = 0; i < 100 && game.swing; i++) game.step(0.02)
    return game.guests.map((a, i) => +(before[i] - a.health).toFixed(3))
  }
  // The ruler goes through two in a row, but not round the corner.
  const { damage: scratch, targets: row } = weapons.ruler
  ring('ruler', [[0, 1.5], [0.1, 2.6], [1.5, 1.9]])
  assert.deepEqual(blow(), [scratch, row > 1 ? scratch : 0, 0])
  // The hammer paralyses. The current jumps to the closest ones and does no harm there.
  const bolts = []
  game.onShock = (a, others) => bolts.push([a, others])
  const crowd = ring('hammer', [[0, 1.4], [1, 2.1], [-1, 2.1], [0, 2.9], [0.6, 3.2], [0, 1.4 + current.radius + 1]])
  crowd[1].chief = true
  assert.equal(game.charge, 1)
  game.strike()
  while (game.charge === 1) game.step(0.02)
  assert.deepEqual(crowd.map((a) => 50 - a.health), [weapons.hammer.damage, 0, 0, 0, 0, 0])
  assert.deepEqual([bolts.length, bolts[0][0], bolts[0][1].length], [1, crowd[0], Math.min(4, current.jumps)])
  assert.ok(bolts[0][1].includes(crowd[1]) && !bolts[0][1].includes(crowd[5]) && !crowd[5].shocked)
  assert.ok(Math.abs(crowd[0].shocked - current.stun) < 0.05 && crowd[1].shocked <= Math.min(current.chief, current.others))
  // Nobody moves or attacks meanwhile, and a second blow finds the battery empty.
  for (const a of crowd) a.cooldown = 0
  const stood = crowd[0].p.clone()
  while (game.swing) game.step(0.02)
  assert.equal(blow()[0], weapons.hammer.damage)
  assert.ok(bolts.length === 1 && crowd[0].shocked > 0 && !crowd[0].action && gap(crowd[0].p, stood) < 1e-6)
  while (crowd[0].shocked) game.step(0.02)
  assert.ok(game.charge < 1)
  for (let i = 0; i < current.reload * 50; i++) game.step(0.02)
  assert.equal(game.charge, 1)
  // Other weapons leave the battery alone.
  ring('bat', [[0, 1.4]])
  blow()
  assert.equal(game.charge, 1)
  game.dismiss()
  // What somebody might get wrong while editing the values.
  const text = readFileSync('waffen.json', 'utf8'), values = JSON.parse(text)
  assert.deepEqual(problems(values), [])
  assert.throws(() => parse(text.replace('"waffen": {', '"waffen" {')), /nicht lesbar/)
  const spoil = (change) => {
    const copy = structuredClone(values)
    change(copy)
    return problems(copy).join()
  }
  assert.match(spoil((v) => (v.waffen.nothammer.reichweite = -1)), /nothammer → reichweite: -1 liegt nicht/)
  assert.match(spoil((v) => (v.waffen.massstab.schaden = '2')), /keine Zahl/)
  assert.match(spoil((v) => (v.waffen.massstab.ziele = 1.5)), /ganze Zahl/)
  assert.match(spoil((v) => delete v.leben.lehrer), /leben → lehrer: Der Wert fehlt/)
  assert.match(spoil((v) => (v.stromschlag.ladezeitt = 2)), /kennt das Spiel nicht/)
  assert.match(spoil((v) => (v.schallstoss.laerm = 900)), /schallstoss → laerm: 900 liegt nicht/)
  // The megaphone hardly hurts anybody. It throws a whole group back and wakes up the rest.
  {
    story.travel()
    const group = ring('horn', [[0, 1.4], [0.8, 2.2], [-0.9, 2.4], [0, -2]]), stood = group.map((a) => a.p.clone())
    const { alarm } = game, woken = []
    game.alarm = (p, radius) => woken.push(radius)
    assert.deepEqual([blow(), woken], [[...Array(3).fill(weapons.horn.damage), 0], [voice.noise]])
    game.alarm = alarm
    for (const [i, a] of group.entries()) assert.ok(i === 3 ? gap(a.p, stood[i]) < 0.8 : gap(a.p, player.p) > gap(stood[i], player.p) + voice.push * 0.8, 'Der Ruf stösst nur nach vorne')
    game.dismiss()
  }
  console.log('Waffen · Reichweite, zwei in einer Reihe, Stromschlag, Ladezeit und Wertedatei')
  console.log('Anschluss verpasst · Regeln, Treppen, Wege, Verfolgung, Kofferklau, Belohnung und Kofferhieb')
}

import { absurdities, allowed as slips, control, flawOf, sections as halves, warning } from './src/kontrolle.js'
import { deck as deckOf } from './src/deck.js'
import { offsets, places } from './src/seats.js'
import { aisle } from './src/passenger.js'
import { remaining } from './src/timetable.js'
import { depot as trainSite, tramway } from './src/questSites.js'
{
  // Rules: exactly one flaw per fare dodger and none on a valid ticket.
  const kinds = new Set()
  for (let seed = 1; seed < 160; seed++) {
    const { passengers } = control(voiceDice(seed))
    assert.equal(new Set(passengers.map((p) => p.name)).size, passengers.length)
    for (const [k, section] of halves.entries()) {
      const list = passengers.filter((p) => p.section === k)
      assert.deepEqual([list.length, list.filter((p) => p.flaw).length], [section.count, section.bad])
      for (const p of list) {
        assert.equal(flawOf(p.ticket, section), p.flaw, JSON.stringify(p.ticket))
        assert.ok(p.flaw ? p.fuse > warning + 15 : p.fuse === Infinity)
        if (p.flaw) kinds.add(p.flaw)
      }
    }
    assert.ok(passengers.some((p) => p.section === 1 && p.flaw === 'night'), 'Der Nachttarif spielt immer eine Rolle')
  }
  assert.equal(kinds.size, 6)
  assert.ok(absurdities.every((kind) => flawOf({ kind }, halves[0]) === 'kind'))
  {
    const run = control(voiceDice(3)), who = (bad) => run.passengers.find((p) => p.section === 0 && p.state === 'seated' && !!p.flaw === bad)
    assert.equal(run.approve(run.passengers[0]), null, 'Vor dem Einsteigen gibt es nichts zu kontrollieren')
    run.start()
    assert.equal(run.approve(run.passengers.find((p) => p.section === 1)), null, 'Zuerst der hintere Wagen')
    assert.ok(run.approve(who(false)) && run.accuse(who(true)) && !run.errors)
    const passed = who(true)
    assert.equal(run.approve(passed), false)
    assert.equal(passed.state, 'fine')
    assert.ok(run.tick(2).some(([what, p]) => what === 'slipped' && p === passed))
    assert.deepEqual([run.errors, run.medal(0), run.finish()], [1, 2, false])
    const last = who(true), seen = []
    for (let t = 0; t < 90 && last.state === 'seated'; t += 0.5) seen.push(...run.tick(0.5).filter(([, p]) => p === last).map(([what]) => what))
    assert.deepEqual(seen, ['restless', 'missed'], 'Wer nicht kontrolliert wird, zuckt zuerst')
    run.arrive()
    assert.deepEqual([run.phase, run.errors, run.medal(0), run.over], ['front', slips, 1, false])
    run.accuse(run.passengers.find((p) => p.section === 1 && !p.flaw))
    assert.equal(run.phase, 'lost')
  }

  // Seats are inside the bodies, on both sides and never in the aisle.
  assert.equal(places.filter((p) => p.side === 1).length, places.length / 2)
  for (const { s } of places) assert.ok(Math.abs(s) < ends.at(-1) - 1.2 && ends.every((e) => Math.abs(e - s) > 0.2))
  assert.ok(offsets[0] > aisle(5) + 0.3)

  // The mission with a tram on a straight track and a driver who follows the timetable.
  const cars = ends.slice(1).map((end, i) => ({ body: new Object3D(), half: (end - ends[i]) / 2, mid: (end + ends[i]) / 2 }))
  let now = 0
  const tram = { side: 1, service: 1, platform: 1, next: 1 }
  const trains = {
    visible: [null, tram], entry: null, pace: 1, cars: () => cars,
    place() {
      tram.time = now
      tram.stop = times.findIndex(([a, b]) => now >= -b && now <= -a)
      const [a, b] = times[tram.stop] || []
      tram.doors = tram.stop < 0 || now < 1 - b || now > -a - 1 ? 0 : 1
      tram.speed = tram.stop < 0 ? 12 : 0
      tram.s = 2466 - 12 * Math.max(0, now + 92)
      for (const c of cars) {
        c.body.position.set(c.mid - 5 * now, 40, 0)
        c.body.updateMatrixWorld(true)
      }
    },
    skip: () => ((now = -121), trains.place()),
    hurry: (run, left = 3) => (now += Math.max(0, remaining(run) - left)),
    tick(dt) {
      if (!trains.hold?.(tram)) now += dt * trains.pace
      trains.place()
    },
  }
  const story = awakening(false)
  story.travel()
  const flat = { update() {}, ground: () => 0 }
  const player = {
    p: new Vector3(), v: new Vector3(), last: new Vector3(), yaw: 0, pitch: 0, story, keys: new Set(), clear() {}, tunnel: null, ride: null, trains, city: flat, land: flat,
    reset(q) {
      this.p.set(q.x, 0, q.z)
      this.ride = null
    },
  }
  const open = {
    spawn: (q) => new Vector3(q.x, 0, q.z), sight: () => true, walk: () => true, release() {},
    move: (p, x, z) => ((p.x += x), (p.z += z), true),
    *route(a, b) { return [b] },
  }
  const bag = inventory()
  const anchors = [{ x: 5000, z: 5000 }, { x: 5070, z: 5000 }, { x: 5200, z: 5000 }]
  const game = encounters(player, bag, { effect() {} }, open, anchors)
  game.begin({})
  story.travel()
  // Dots: those on their feet and those still waiting at their place, but nobody far away or fallen.
  player.reset({ x: 5000, z: 5010 })
  game.step(0.01)
  assert.deepEqual(game.marks(player.p, 140).map((m) => Math.round(m.x)), [5000, 5070])
  game.actors[0].health = 0
  assert.equal(game.marks(player.p, 140).length, 1)

  bag.restore(['bat'], 'bat')
  const q = quest({ player, bag, game, sound: {}, random: voiceDice(11) })
  // The arrow follows the story.
  // Games from before the cathedral was built find it once everything else is done.
  for (const [medals, target] of [[{}, doorstep], [{ mass: 1 }, grill.field], [{ grill: 1 }, trainSite.field], [{ grill: 1, train: 1 }, tramway.field], [{ grill: 1, train: 1, tram: 1 }, entrance], [{ grill: 1, train: 1, tram: 1, school: 1 }, doorstep], [{ mass: 1, grill: 1, train: 1, tram: 1, school: 1 }, busStops[0].field], [{ mass: 1, grill: 1, train: 1, tram: 1, school: 1, fans: 1 }, null]]) {
    q.load({ medals })
    assert.equal(q.target, target)
  }
  q.load({ medals: { grill: 1 } })
  const enter = () => {
    player.reset(tramway.retry)
    q.tick(0.01)
    player.reset(tramway.field)
    q.tick(0.01)
  }
  enter()
  assert.equal(q.run, null, 'Das Tram kommt erst nach dem Hauptbahnhof')
  q.load({ medals: { grill: 1, train: 1 } })
  const pass = (seconds, dt = 1 / 30) => {
    for (let t = 0; t < seconds && q.run; t += dt) {
      trains.tick(dt)
      player.ride?.update(player, tram, dt)
      game.step(dt)
      q.tick(dt)
    }
  }
  const board = () => {
    enter()
    assert.equal(q.run?.kind, 'tram')
    pass(40)
    assert.deepEqual([tram.stop, q.run.phase, doorReady(tram)], [2, 'brief', true], 'Das Tram wartet auf die Kontrolle')
    assert.ok(gap(q.target, { x: cars[0].body.position.x, z: 0 }) < 60)
    player.ride = new Passenger(player, { car: cars[3], cars, run: tram, i: 3 })
    pass(3)
    assert.deepEqual([q.run.phase, q.target, game.ready], ['rear', null, true])
  }
  // Getting off early ends it, next to the field and not inside.
  board()
  game.health = 25
  player.ride = null
  pass(0.1)
  assert.ok(q.run === null && q.banner.text.includes('ausgestiegen'))
  assert.deepEqual([game.health >= 50, game.guests.length, trains.hold, game.aboard], [true, 0, null, null])
  assert.ok(gap(player.p, tramway.field) > tramway.field.r)

  // The whole way: ask, compare, decide, and the last one at the front.
  board()
  const { run } = q, floor = q.tram.deck, guests = game.guests
  assert.equal(guests.length, run.passengers.length + 1)
  const to = (a) => {
    player.ride.moveTo(player, a.p.at.s + (a.tag ? 1.6 : 0.4), 0)
    pass(0.05)
    player.yaw = Math.atan2(a.p.x - player.p.x, player.p.z - a.p.z)
  }
  let before = guests[0].p.x
  pass(1)
  assert.ok(Math.abs(guests[0].p.x - before) > 1 && Math.abs(floor.local(guests[0].p).s - guests[0].p.at.s) < 1e-6, 'Die Fahrgäste fahren mit')
  for (const [i, p] of run.passengers.entries()) {
    const a = guests[i]
    to(a)
    assert.equal(q.prompt().verb, 'Billett verlangen')
    q.action()
    assert.equal(q.tram.card.name, p.name)
    if (!p.flaw) {
      q.action()
      assert.ok(a.calm && q.tram.card.verdict.right)
      continue
    }
    // With a ticket in view the click is the verdict, afterwards it is a blow.
    game.strike()
    pass(1 / 60)
    assert.ok(!a.calm && a.startled && !game.swing && q.tram.card.verdict.right)
    for (let k = 0; k < 200 && a.health; k++) {
      player.yaw = Math.atan2(a.p.x - player.p.x, player.p.z - a.p.z)
      if (a.sit < 0.35) game.strike()
      pass(1 / 30)
      const { s, z } = floor.local(a.p)
      assert.ok(Math.abs(z) < 1 && Math.abs(player.ride.distance - s) > 0.3)
    }
    assert.equal(a.health, 0)
    assert.equal(game.hits, 0, 'Wer richtig kontrolliert und sofort zuschlägt, bleibt unverletzt')
    pass(0.8)
  }
  pass(0.1)
  assert.deepEqual([run.phase, run.errors], ['boss', 0])
  const last = guests.at(-1)
  to(last)
  q.action()
  assert.ok(q.tram.card.boss && last.calm && last.tag === 'SG/02')
  q.action()
  pass(0.5)
  assert.ok(!last.calm && q.tram.dark > 0.9)
  // The tram waits at the terminus until it is over.
  now = -times[0][1] - 0.5
  player.keys.clear()
  for (let k = 0; k < 60; k++) {
    game.health = 100
    pass(0.5)
  }
  assert.deepEqual([tram.stop, run.phase], [0, 'boss'])
  game.hits = 0
  last.health = 0
  pass(0.1)
  assert.deepEqual([q.run, run.phase, q.medals.tram > 0, q.coins > 0], [null, 'won', true, true])
  assert.deepEqual([trains.hold, game.siege, game.guests.length, bag.has('hammer')], [null, false, guests.length, false])
  assert.equal(bag.floor.hammer, tramway.reward)
  // The others ride on and are gone with the tram.
  player.reset(tramway.reward)
  q.tick(0.01)
  assert.equal(game.guests.length, 0)
  assert.equal(bag.near(player), 'hammer')
  hear(q, ['circle', 'first', 'school'])
  const copy = JSON.parse(JSON.stringify(q.save()))
  q.load()
  assert.equal(q.medals.tram, undefined)
  q.load(copy)
  assert.ok(q.medals.tram && bag.floor.hammer)
  console.log('Billettkontrolle · Regeln, Sitze, Mitfahren, Urteil, Kampf im Gang, Belohnung, Pfeil und Punkte')
}

import { allowed as entries, lesson, lessons, period as lessonTime, sentence } from './src/schulstunde.js'
import { aisles, classroom, place as aula, rows as chairRows, seatAt, world as aulaWorld } from './src/schulzimmer.js'
import { entrance, field as classField, reward as squareSpot } from './src/schoolQuest.js'
import { schoolStep } from './src/schoolPlan.js'
import { schoolXY } from './src/venuePlan.js'
{
  // Rules: silence always comes before the look, and whoever stands still is never caught.
  let feints = 0, twice = 0
  for (let seed = 1; seed < 60; seed++)
    for (const part of [0, 1, 2]) {
      const run = lesson(voiceDice(seed * 7))
      run.start()
      while (run.part < part) assert.ok(run.take() && run.lay() === 'laid')
      let mood = run.mood, quiet = 0, scratched = 0
      for (let t = 0; t < 45; t += 0.02) {
        // Walks as long as he writes, with the key released right after the chalk stops.
        const events = run.tick(0.02, { pace: run.mood === 'write' ? 1.76 : 0 })
        if (run.ring) assert.ok(run.mute() && !run.mute())
        if (run.mood !== mood) {
          const step = mood + '>' + run.mood
          assert.ok(['write>warn', 'warn>look', 'warn>write', 'look>write'].includes(step), step)
          if (run.mood === 'look') assert.ok(quiet > lessons[part].warn - 0.05)
          if (step === 'warn>write') feints++
          if (step === 'write>warn' && scratched < 1) twice++
          mood = run.mood
          quiet = scratched = 0
        }
        quiet += 0.02
        scratched += 0.02
        assert.ok(events.every(([what]) => what !== 'caught' && what !== 'heard'))
      }
      assert.deepEqual([run.errors, run.over], [0, false])
    }
  assert.ok(feints > 30 && twice > 30, 'Er täuscht an und dreht sich auch zweimal hintereinander um')
  const until = (run, mood, how) => {
    for (let i = 0; i < 3000 && run.mood !== mood && !run.over; i++) run.tick(0.02, how)
    assert.equal(run.mood, mood)
  }
  {
    const run = lesson(voiceDice(4)), texts = new Set([sentence(0)])
    assert.deepEqual([run.take(), run.lay(), run.tick(1).length], [false, null, 0], 'Vor dem Start zählt nichts')
    run.start()
    let heard = 0
    for (let i = 0; i < 30; i++) heard += run.tick(0.02, { pace: 4.8, running: true }).some(([what]) => what === 'heard')
    assert.deepEqual([heard, run.mood], [1, 'warn'], 'Rennen hört er sofort')
    for (let n = 1; n <= entries + 1; n++) {
      until(run, 'look', { pace: 0 })
      assert.equal(run.tick(0.1, { pace: 1.7 }).length, 0, 'Er braucht einen Moment, bis er etwas sieht')
      const caught = run.tick(0.2, { pace: 1.7 }).find(([what]) => what === 'caught')
      assert.equal(!!caught, n <= entries, 'Wer weitergeht, wird erwischt')
      assert.equal(run.errors, n)
      if (n <= entries) {
        assert.equal(run.mood, 'punish')
        texts.add(sentence(n))
      }
    }
    assert.ok(run.phase === 'lost' && run.reason.includes('Vierter') && texts.size === entries + 1)
  }
  {
    // The telephone gives nobody away who answers in time.
    const run = lesson(voiceDice(9))
    run.start()
    run.take()
    run.lay()
    for (let i = 0; i < 3000 && !run.ring; i++) run.tick(0.02)
    assert.ok(run.ring > 2 && run.mood === 'write' && run.caller)
    const seen = []
    for (let i = 0; i < 160 && !seen.length; i++) seen.push(...run.tick(0.02).filter(([what]) => what === 'caught'))
    assert.deepEqual([seen[0][2], run.errors], ['phone', 1])
    for (let i = 0; i < lessonTime * 50 && !run.over; i++) {
      run.tick(0.05)
      run.mute()
    }
    assert.ok(run.reason.includes('Stunde'))
    const again = lesson(voiceDice(2), { errors: 3 })
    again.start()
    assert.ok(again.take() && again.lay() === 'complete')
    assert.deepEqual([again.phase, again.errors, again.finish(), again.medal(0)], ['boss', 2, true, 2])
  }

  // Everybody gets from every chair to every corner of the Aula.
  const floor = classroom(plans[0]), dice = voiceDice(31), corners = []
  while (corners.length < 40) {
    const x = -9.5 + 15 * dice(), z = -48.5 + 16.4 * dice()
    if (floor.free(x, z, 0.235)) corners.push({ x, z })
  }
  for (let i = 0; i < chairRows; i++)
    for (const side of [-1, 1])
      for (const j of [0, 4, 8])
        for (let k = 0; k < 3; k++) {
          const s = seatAt(i, side, j), a = { p: floor.put(new Vector3(), s.x, s.z), health: 2, sit: 1 }
          while (a.sit) floor.settle(a, 0.05)
          const { x, z } = corners[Math.floor(dice() * corners.length)], b = floor.at(x, z)
          for (let n = 0; n < 900 && gap(a.p, b) > 1.3; n++) {
            const [next] = floor.path(a.p, b), d = gap(a.p, next) || 1, step = Math.min(d, 0.06) / d
            floor.move(a.p, (next.x - a.p.x) * step, (next.z - a.p.z) * step)
          }
          assert.ok(gap(a.p, b) <= 1.3, `Von Reihe ${i} nach ${x}/${z}`)
        }

  // The mission with the real floor plan.
  const story = awakening(false)
  story.travel()
  const flat = { update() {}, ground: () => 0 }
  const player = {
    p: new Vector3(), v: new Vector3(), yaw: 0, pitch: 0, story, keys: new Set(), clear() { this.keys.clear() }, tunnel: null, ride: null, school: null, city: flat, land: flat,
    get speed() { return Math.hypot(this.v.x, this.v.z) },
    reset(q) {
      this.p.set(q.x, 0, q.z)
      this.school = null
    },
  }
  const open = { spawn: (q) => new Vector3(q.x, 0, q.z), sight: () => true, walk: () => true, release() {}, move: () => true, *route(a, b) { return [b] } }
  const bag = inventory(), chimes = []
  const game = encounters(player, bag, { effect() {} }, open, [{ x: 5000, z: 5000 }])
  game.begin({})
  story.travel()
  bag.restore(['bat'], 'bat')
  const q = quest({ player, bag, game, sound: { chime: (kind) => chimes.push(kind) }, random: voiceDice(23) })
  const tick = (dt = 1 / 30, walk = null) => {
    player.v.set(0, 0, 0)
    player.keys.clear()
    if (walk) {
      const d = gap(player.p, walk) || 1
      player.v.set(((walk.x - player.p.x) * 1.76) / d, 0, ((walk.z - player.p.z) * 1.76) / d)
      player.keys.add('KeyW')
    }
    player.avoidContact(player.p, player.v, dt)
    if (player.school) schoolStep(player, dt)
    game.step(dt)
    q.tick(dt)
  }
  const pass = (seconds) => {
    for (let t = 0; t < seconds; t += 1 / 30) tick()
  }
  const into = (x, z) => {
    player.school = { levels: plans, x, z, floor: 0, rise: 0, stairBase: null }
    tick(0.001)
  }
  q.load({ medals: { grill: 1, train: 1 } })
  into(1.73, -20)
  pass(0.2)
  assert.equal(game.guests.length, 0, 'Ohne SG/02 ist die Aula leer')
  player.school = null
  q.load({ medals: { grill: 1, train: 1, tram: 1 } })
  assert.equal(q.target, entrance)
  assert.ok(Math.abs(schoolXY(entrance.x, entrance.z).x - aula.entrance.x) < 1e-6)
  const start = () => {
    into(aula.retry.x, aula.retry.z)
    pass(0.1)
    assert.deepEqual([game.guests.length, q.run, q.target], [13, null, classField], 'Die Klasse sitzt schon da')
    into(aula.field.x, aula.field.z)
    tick()
    assert.deepEqual([q.run?.kind, q.run.phase, q.prompt().verb], ['school', 'brief', 'Hineinschleichen'])
    q.action()
    assert.equal(q.run.phase, 'lesson')
  }
  // In and out through the door without touching the field.
  for (const z of [-30, -32, -34.1]) {
    into(aula.door.x, z)
    tick()
    assert.equal(q.run, null, 'Der Weg aus der Aula ist frei')
  }
  for (const x of aisles) {
    into(x, -34.3)
    tick()
    assert.equal(q.run, null, 'Die Gänge sind frei')
  }
  start()
  const teacher = q.school.teacher, pupils = game.guests.filter((a) => a !== teacher)
  const chairs = pupils.map(({ seat }) => [seat.i, seat.side, seat.j].join())
  assert.ok(new Set(chairs).size === 12 && pupils.every((a) => a.calm && a.sit === 1))
  // Walking while he writes, standing while he looks: three foils without an entry.
  const go = (goal, reach) => {
    for (let n = 0; n < 9000 && gap(player.p, goal) > reach; n++) {
      if (q.run.ring) {
        assert.equal(q.prompt().verb, 'Stummschalten')
        q.action()
      }
      const { mood } = q.run
      tick(1 / 30, mood === 'write' || mood === 'punish' ? floor.path(player.p, goal)[0] : null)
      assert.ok(floor.free(player.school.x, player.school.z, 0.2) || player.school.z > -32.4)
    }
    assert.ok(gap(player.p, goal) <= reach)
  }
  const front = floor.at(aula.projector.x, aula.projector.z + 0.66)
  const seated = []
  for (let n = 0; n < 3; n++) {
    const { foil } = q.school
    assert.ok(!pupils.some((a) => a.seat.i === foil.i && a.seat.side === foil.side), 'Die Reihe mit der Folie ist frei')
    assert.ok(gap(q.target, aulaWorld(foil)) < 1e-6)
    go(floor.at(foil.x, foil.z - 0.504), 0.3)
    while (q.run.ring) q.action()
    assert.equal(q.prompt().verb, 'Nehmen')
    q.action()
    assert.ok(q.run.carrying && q.school.foil === null)
    seated.push(pupils.map(({ seat }) => [seat.i, seat.side, seat.j].join()).join('|'))
    go(front, 0.3)
    while (q.run.ring) q.action()
    assert.equal(q.prompt().verb, 'Folie auflegen')
    q.action()
  }
  assert.deepEqual([q.run.phase, q.run.errors, game.health, q.school.parts], ['boss', 0, 100, 3])
  assert.ok(seated[0] === seated[1] && seated[1] !== seated[2], 'Erst bei der dritten Folie wechseln sie die Plätze')
  assert.ok(new Set(pupils.map(({ seat }) => [seat.i, seat.side, seat.j].join())).size === 12 && chimes.includes('gong'))
  // Most of them leave, three stay, and the teacher comes down.
  pass(5)
  assert.ok(teacher.calm && !teacher.armed)
  for (let n = 0; n < 400 && teacher.calm; n++) {
    game.health = 100
    tick()
  }
  assert.ok(teacher.armed && !teacher.calm && floor.free(teacher.p.at.x, teacher.p.at.z, 0.2))
  // Lost in the fight: only the last foil is missing in the next attempt.
  game.health = 25
  game.bruise(50, teacher.p)
  assert.deepEqual([q.run, game.health >= 50, player.school.z, q.school.parts], [null, true, aula.retry.z, 2])
  assert.ok(q.banner.text.includes('zwei Folien') && !bag.floor.ruler)
  start()
  assert.deepEqual([q.run.part, q.school.foil.i >= 5], [2, true])
  q.run.fail('Vierter Eintrag')
  tick()
  assert.ok(q.school.parts === 2 && q.banner.text.includes('zwei Folien'), 'Auch beim dritten Anlauf fehlt nur eine Folie')
  start()
  assert.equal(q.run.part, 2)
  // Caught: an entry, a piece of chalk, and somebody gets up.
  q.run.mood = 'look'
  const spot = floor.path(player.p, aulaWorld(q.school.foil))[0]
  game.health = 100
  for (let n = 0; n < 12 && !q.run.errors; n++) tick(1 / 30, spot)
  assert.equal(q.run.errors, 1)
  pass(0.5)
  assert.deepEqual([game.health, game.hits, game.guests.filter((a) => !a.calm).length], [90, 0, 1])
  for (const a of game.guests) if (!a.calm) a.health = 0
  q.run.take()
  into(aula.projector.x, aula.projector.z + 0.7)
  while (q.run.ring) q.action()
  q.action()
  const boss = q.school.teacher
  for (let n = 0; n < 900 && q.run; n++) {
    game.health = 100
    tick()
    for (const a of game.guests) if (!a.calm && a.health && n % 20 === 0) a.health = Math.max(0, a.health - 1)
  }
  assert.deepEqual([q.run, boss.health, q.medals.school > 0, q.coins > 0, q.target], [null, 0, true, true, doorstep], 'Ohne Kathedrale führt der Pfeil danach dorthin')
  assert.deepEqual([bag.floor.ruler, game.siege, game.aboard], [squareSpot, false, null])
  pass(16)
  assert.ok(game.guests.every((a) => !a.health || a.gone), 'Am Schluss ist die Aula leer')
  // The T-square lies behind a wall for everybody outside.
  into(aula.reward.x, aula.reward.z + 0.6)
  assert.equal(bag.near(player), 'ruler')
  const { school } = player
  player.school = null
  assert.equal(bag.near(player), false)
  tick()
  assert.equal(game.guests.length, 0)
  player.school = school
  assert.ok(bag.take(player) && bag.select('ruler'))
  hear(q, ['third', 'sealed'])
  const copy = JSON.parse(JSON.stringify(q.save()))
  q.load()
  assert.deepEqual([q.medals.school, q.school.parts], [undefined, 0])
  q.load(copy)
  assert.ok(q.medals.school && bag.floor.ruler && q.school.parts === 3)
  // Leaving the room ends the lesson, the way out of the school stays open.
  into(aula.field.x, aula.field.z)
  q.tick(0.01)
  into(aula.retry.x, aula.retry.z)
  q.tick(0.01)
  into(aula.field.x, aula.field.z)
  q.tick(0.01)
  q.action()
  into(aula.retry.x, aula.retry.z)
  pass(4.2)
  assert.ok(q.run === null && q.banner.text.includes('geschwänzt'))
  assert.equal(aisles.length, 3)
  console.log('Ruhe im Schulzimmer · Regeln, Wege, Klasse, Folien, Eintrag, Pause, Kampf, zweiter Anlauf und Massstab')
}

import { slidePast, tipStand, aisleRoute } from './src/aisle.js'
import { service, aisleStart } from './src/service.js'
import { stops as busStops } from './src/extraBus.js'
import { voice } from './src/inventory.js'
import { sermons, pulpitDeck } from './src/sermons.js'
import { remarks } from './src/mesmer.js'
import { churchStep, churchXY, doorstep, free as churchFree, inCity, place as nave, standInChurch } from './src/cathedralPlan.js'
import { slots as wheelSlots, slotAt as wheelAt, weapons as arsenal, vigour as stamina, smoke as incenseSmoke } from './src/inventory.js'
{
  assert.equal(new Set(sermons.map((s) => remarks[s.clip].text)).size, 30)
  const deck = pulpitDeck(voiceDice(31))
  const full = Array.from({length:30}, () => deck())
  assert.equal(new Set(full.map(q => q.clip)).size, 30)
  assert.equal(new Set(full.slice(0,5).map(q => sermons.find(s=>s.clip===q.clip).topic)).size,3)
  const solution = (q) => {
    const correct = sermons.find(s => s.clip===q.clip).solution
    if(q.kind==='truth') return correct ? '1' : '2'
    if(!q.answers.length) return String(correct)
    const found=q.answers.map((a,i)=>correct.slice(0,q.kind==='pair'?2:1).includes(a)?i+1:'')
    return found.join('')
  }
  for(const q of full) assert.equal(q.kind === 'pair' ? q.code.split('').sort().join('') : q.code, solution(q))
  const wav = read('mesmer')
  assert.equal(wav.readUInt32LE(24), radioRate)
  assert.equal(Object.keys(remarks).length, 49)
  let end = 0
  for (const { start, length, text } of Object.values(remarks)) {
    assert.ok(start >= end && length > radioRate * .75 && 44 + (start + length) * 2 <= wav.length, text)
    end = start + length
  }
  const loud = service(voiceDice(5))
  loud.key('KeyE')
  loud.tick(6.3, aisleStart)
  for (const h of loud.hazards.slice(0, 3)) {
    const from = {x:h.x - h.depth / 2 - .24,z:h.z}
    const stopped = slidePast(loud.hazards,from,{x:from.x+.022,z:from.z})
    assert.ok(h.touched && stopped.x<h.x-h.depth/2-.23)
    loud.tick(.03,stopped)
    assert.ok(h.spent && slidePast(loud.hazards,stopped,{x:stopped.x+.02,z:h.z}).x<=stopped.x)
  }
  assert.deepEqual([loud.phase, loud.noise], ['uproar', 3])
  loud.tick(3, aisleStart)
  assert.equal(loud.phase, 'lost')

  // On either side the stand only starts moving at close range. It can
  // catch the player, then leaves a shoulder-width gap at the opposite pew.
  for (const flip of [0,1]) {
    const h = aisleRoute(() => flip ? .9 : .1).find(h => h.kind==='stand')
    const sounds = [], emit = key => sounds.push(key)
    tipStand(h,1,{x:h.x-2,z:0},emit)
    assert.equal(h.angle,0)
    tipStand(h,.3,h,emit)
    assert.ok(h.angle>0 && h.angle<.1)
    tipStand(h,.68,h,emit)
    assert.ok(h.angle>.5 && !h.impact)
    tipStand(h,.25,h,emit)
    tipStand(h,.4,h,emit)
    assert.deepEqual(sounds,['rattle','brass','thud'])
    assert.ok(h.landed && h.angle===Math.PI/2)
    const at={x:h.x-.1,z:0}
    assert.ok(slidePast([h], at, {...at}).x<h.x-.55 && h.touched)
    const gap={x:h.x,z:-h.side*.8}
    assert.ok(churchFree(gap.x,gap.z))
    assert.deepEqual(slidePast([h],gap,{...gap}),gap)
  }

  const there = inCity(nave.altar), back = churchXY(there.x, there.z)
  assert.ok(Math.hypot(back.x - nave.altar.x, back.z - nave.altar.z) < 1e-9)

  // The wheel has eight places. The censer is at the top, the megaphone the last one.
  assert.deepEqual([wheelSlots.length, wheelSlots[wheelAt(0, -1, 0.1)], wheelSlots[wheelAt(1, 0, 0.1)], wheelSlots.at(-1)], [8, 'censer', 'bat', 'horn'])
  assert.ok(arsenal.censer.sweep >= Math.PI && arsenal.censer.smoke && arsenal.censer.targets >= 5 && arsenal.censer.damage < arsenal.bat.damage)

  // The mission with the real floor plan.
  const story = awakening(false)
  story.travel()
  const flat = { update() {}, ground: () => 0 }
  const player = {
    p: new Vector3(), v: new Vector3(), yaw: 0, pitch: 0, story, keys: new Set(), clear() { this.keys.clear() }, tunnel: null, ride: null, school: null, church: null, city: flat, land: flat,
    get speed() { return Math.hypot(this.v.x, this.v.z) },
    reset(q) {
      this.p.set(q.x, 0, q.z)
      this.church = null
    },
  }
  const open = { spawn: (q) => new Vector3(q.x, 0, q.z), sight: () => true, walk: () => true, release() {}, move: () => true, *route(a, b) { return [b] } }
  const bag = inventory(), chimes = []
  const game = encounters(player, bag, { effect() {} }, open, [{ x: 5000, z: 5000 }])
  game.begin({})
  story.travel()
  bag.restore(['bat'], 'bat')
  const q = quest({ player, bag, game, sound: { chime: (kind) => chimes.push(kind) }, random: voiceDice(41) })
  q.load()
  const tick = (dt = 1 / 30) => {
    player.v.set(0, 0, 0)
    if (player.church) churchStep(player, dt)
    game.step(dt)
    q.tick(dt)
  }
  const pass = (seconds) => {
    for (let t = 0; t < seconds; t += 1 / 30) tick()
  }
  const to = (spot, look) => {
    standInChurch(player, spot, look)
    tick(0.001)
  }
  const until = (phase) => {
    for (let i = 0; i < 360 && q.run && q.run.phase !== phase; i++) tick()
    assert.equal(q.run?.phase, phase)
  }
  assert.deepEqual([q.target, q.objective[0]], [doorstep, 'Wo sind alle hin?'])
  to(nave.retry)
  assert.equal(game.guests.length, 41)
  assert.equal(game.guests.filter((a) => a.calm && a.sit === 1).length, 40)
  to(nave.field)
  assert.deepEqual([q.run?.kind, q.run.phase, q.prompt().verb], ['mass', 'brief', 'Anfangen'])
  q.action()
  const r = q.run
  assert.equal(q.mass.line.clip, 'intro')
  until('sneak')
  assert.ok(!q.mass.locked && player.sneaking)
  // Walk a continuous zigzag through the actual nave, with no collisions.
  const passed = new Set()
  let prev = aisleStart
  const around = r.hazards.flatMap(h => [-.68,.68].map(offset=>({x:h.x+offset,z:-h.side*.8})))
  for (const point of [...around, r.goal]) {
    const steps = Math.ceil(Math.hypot(point.x - prev.x, point.z - prev.z) * 30 / 0.82)
    for (let i = 1; i <= steps && r.sneaking; i++) {
      const x = prev.x + (point.x - prev.x) * i / steps, z = prev.z + (point.z - prev.z) * i / steps
      assert.ok(churchFree(x, z))
      const target = inCity({x,z})
      player.v.set((target.x-player.p.x)*30, 0, (target.z-player.p.z)*30)
      churchStep(player,1/30)
      assert.ok(Math.hypot(x-player.church.x,z-player.church.z)<.001)
      game.step(1/30)
      q.tick(1/30)
      if (r.event && !r.event.pressed) {
        passed.add(r.event.id)
        if (r.event.id === 'hiccup') player.keys.add('Space')
        r.key(r.event.key)
      }
    }
    prev = point
  }
  assert.deepEqual([r.phase, passed.size, r.noise], ['ascent', 3, 0])
  assert.ok(q.mass.locked && q.mass.scene && !player.sneaking && !player.aisle)
  assert.ok(chimes.includes('brass') && !r.hazards.some(h=>h.touched))
  until('reading')
  assert.equal(q.mass.line.clip,r.question.clip)
  assert.ok(r.left >= remarks[r.question.clip].length/radioRate+1.59)
  r.key('Digit1')
  assert.equal(r.question.input,'')
  until('choice')
  assert.equal(r.left,3)
  assert.equal(q.mass.scene.p.y, 5.44)
  assert.ok(game.guests.every((a) => !a.sit))

  // A timeout and two wrong answers should offer a retry on the pulpit.
  const prompts = new Set()
  for (let i = 0; i < 3; i++) {
    until('choice')
    prompts.add(r.question.prompt)
    if(i){
      const wrong=r.question.kind==='pair' ? ['12','13','23'].find(s=>s!==solution(r.question)) :
        r.question.kind==='echo'?'000':solution(r.question)==='1'?'2':'1'
      for(const d of wrong)r.key('Digit'+d)
    }
    until('response')
    assert.equal(r.errors, i + 1)
  }
  until('retry')
  q.action()
  assert.deepEqual([r.phase, r.errors, r.score, r.retried], ['reading', 0, 0, true])
  const formats = new Set()
  for (let i = 1; i <= 5; i++) {
    until('choice')
    const question = r.question
    prompts.add(question.prompt)
    formats.add(question.kind)
    const code=solution(question)
    if(question.kind==='truth') r.key(code==='1'?'ArrowLeft':'ArrowRight')
    else if(question.kind==='pair'){
      r.key('Digit'+code[1])
      r.key('Digit'+code[1])
      assert.equal(question.input,code[1])
      r.key('Digit'+code[0])
    }else{
      if(question.kind==='echo'){r.key('Digit0');r.key('Backspace')}
      for(const d of code)r.key('Numpad'+d)
    }
    assert.equal(r.score, i)
    until('incident')
    const { id, key } = r.event
    passed.add(id)
    if (id === 'sing') {
      r.key(key)
      assert.ok(r.event.early)
      pass(1.7)
    }
    if (id === 'climb') {
      r.key(key)
      r.key(key)
      assert.equal(r.event.taps, 2)
    }
    r.key(key)
    if (id === 'book') {
      pass(0.4)
      assert.ok(q.mass.scene.p.y < 5)
    }
    until('after')
    assert.equal(r.errors, 0)
  }
  assert.deepEqual([passed.size, prompts.size, r.medal()], [8, 8, 1])
  assert.equal(formats.size,5)
  until('amen')
  pass(3.5)
  q.action()
  until('chorus')
  assert.equal(q.mass.line.clip, 'chorus')
  assert.ok(['gong', 'turned', 'organ'].every((key) => chimes.includes(key)))
  until('blackout')
  assert.equal(game.guests.length, 0)
  assert.equal(r.left, 3)
  until('empty')
  until('roll')
  pass(2)
  assert.equal(r.phase,'roll')
  q.action()
  until('scare')
  assert.ok(game.guests.length===1 && game.guests[0].mesmer && q.mass.line.clip==='here')
  until('record')
  assert.equal(game.guests.length,0)
  until('whisper')
  assert.equal(q.mass.line.clip, 'whisper')
  until('feast')
  pass(5)
  assert.ok(!q.run && q.medals.mass && bag.floor.censer?.indoors === 'church')
  assert.ok(q.target === null || q.target !== doorstep)
  to(nave.reward)
  assert.equal(bag.near(player), 'censer')
  player.church = null
  player.p.set(5000, 0, 5000)
  assert.ok(!bag.near(player), 'Im Freien liegt das Fass nicht')
  const copy = JSON.parse(JSON.stringify(q.save()))
  q.load()
  assert.equal(q.medals.mass, undefined)
  q.load(copy)
  assert.ok(q.medals.mass && bag.floor.censer)
  // Completed saves can volunteer for a replay without being pulled in.
  to(nave.retry)
  to(nave.field)
  assert.equal(q.run, null)
  assert.equal(q.prompt().verb, 'Wiederholen')
  q.action()
  assert.equal(q.run.phase, 'brief')
  // Leaving the church ends the service.
  q.load({})
  to(nave.retry)
  to(nave.field)
  q.action()
  assert.equal(q.run?.phase, 'intro')
  player.church = null
  player.p.set(doorstep.x, 0, doorstep.z)
  q.tick(0.01)
  assert.ok(q.run === null && q.banner.text.includes('verlassen'))
  // The censer hits everybody around, weakly, and its smoke slows them down.
  {
    const near = encounters({ ...player, church: null, p: new Vector3(), yaw: 0, reset() {} }, bag, { effect() {} }, {
      spawn: (p) => new Vector3(p.x, 0, p.z), sight: () => true, walk: () => true, move: (p, x, z) => ((p.x += x), (p.z += z), true),
    }, [{ x: 0, z: -1.4 }, { x: 0, z: 1.4 }, { x: 1.4, z: 0 }])
    bag.restore(['censer'], 'censer')
    near.strike()
    for (let i = 0; i < 40; i++) near.step(1 / 30)
    const hit = near.actors.filter((a) => a && a.health < stamina.infected)
    assert.equal(hit.length, 3, 'Vorne, hinten und daneben')
    assert.ok(hit.every((a) => a.health === stamina.infected - arsenal.censer.damage && a.slowed > incenseSmoke.time - 1.5))
  }
  console.log('Ruhe bitte! · Stimmen, Lärm, Schleichweg, Kanzel, zweiter Versuch, acht Zwischenfälle, Finale und Spielstand')
}

import { breath, crowd as fanCount, fanmarsch, film, deficit, horn as megaphone, kickoff, need as fansNeeded, spirit, stoppage, troubles } from './src/fanmarsch.js'
import { goal as goalmouth, nachspielzeit, shot as volley, tackle } from './src/nachspielzeit.js'
import { hallFloor, pitchFloor, tunnel as playersTunnel } from './src/fanDeck.js'
import { entrance as southDoor, field as fanField, hall as fanHall, pitch as fanPitch, reward as hornSpot, sector } from './src/fanQuest.js'
import { mallStep, standInMall } from './src/mallPlan.js'
import { here as arenaLocal } from './src/arenaPlan.js'
{
  const frame = 1 / 30
  // Rules. facts: how many follow, how many are wild, whether there is a gate ahead.
  const play = (run, seconds, facts, act) => {
    const seen = []
    for (let t = 0; t < seconds && !run.over; t += frame) {
      act?.(run)
      seen.push(...run.tick(frame, facts))
    }
    return seen
  }
  const count = (list, what) => list.filter(([kind]) => kind === what).length
  const patient = (run) => run.mood < (run.trouble?.kind === 'song' ? spirit.low + 0.03 : 0.46) && run.call()
  for (let seed = 1; seed < 30; seed++) {
    const run = fanmarsch(voiceDice(seed))
    assert.ok(!run.call() && !run.enter(fansNeeded) && run.start() && !run.start())
    const seen = play(run, 100, { led: 20, gate: true }, patient)
    const order = seen.filter(([kind]) => kind === 'trouble').map(([, kind]) => kind)
    assert.equal(count(seen, 'bored'), 0, 'Wer rechtzeitig ruft, verliert niemanden')
    assert.ok(count(seen, 'wild') < 8 && order.length > 3 && new Set(order.slice(0, 3)).size === 3 && order.every((kind, i) => kind !== order[i - 1]), order.join())
    assert.deepEqual([run.enter(fansNeeded - 1), run.phase, run.enter(fansNeeded + 4), run.phase, run.fans, run.clock], [false, 'hall', true, 'match', fansNeeded + 4, stoppage])
  }
  {
    const loud = fanmarsch(voiceDice(4)), quiet = fanmarsch(voiceDice(4)), heard = new Set()
    loud.start()
    quiet.start()
    assert.ok(count(play(loud, 40, { led: 20 }, (run) => heard.add(run.call())), 'wild') > 8 && heard.has('deaf'), 'Dauernd rufen macht wild und stösst niemanden mehr weg')
    assert.ok(count(play(quiet, 40, { led: 20 }), 'bored') > 10)
    assert.ok(!play(quiet, 40, { led: 20 }).some(([, kind]) => kind === 'gate'), 'Ohne Tor in der Nähe schliesst auch keines')
    play(quiet, kickoff, { led: 20 })
    assert.ok(quiet.phase === 'lost' && quiet.reason.includes('ohne euch'))
    quiet.fail('Zu spät')
    assert.ok(quiet.reason.includes('ohne euch'), 'Der erste Grund bleibt')
  }
  {
    // The duel: too early, in time, rage below half of the voice, then two breaths in a row.
    const run = fanmarsch(voiceDice(5), { stage: 2, fans: 24 })
    run.start()
    assert.deepEqual([run.phase, run.goals, run.resumed, run.medal(0)], ['capo', deficit + 1, true, 2], 'Gold gibt es nur in einem Zug')
    let health = 1
    const seen = [], step = () => seen.push(...run.tick(1 / 60, { health, close: 3 }))
    const until = (state) => {
      for (let i = 0; i < 6000 && run.capo.state !== state; i++) step()
      assert.equal(run.capo.state, state)
    }
    until('breathe')
    assert.deepEqual([run.answer(), run.capo.state], ['early', 'breathe'])
    while (run.capo.left > breath.window) step()
    assert.deepEqual([run.answer(), run.capo.state, run.capo.left, count(seen, 'shout')], ['parried', 'stunned', breath.stun, 0])
    until('stalk')
    assert.equal(run.answer(), null)
    health = 0.4
    until('breathe')
    assert.equal(count(seen, 'rage'), 1)
    while (!count(seen, 'shout')) step()
    assert.deepEqual([run.capo.state, run.capo.left > breath.time], ['breathe', true], 'In der Wut folgt gleich der zweite Ruf')
    until('stalk')
    assert.deepEqual([count(seen, 'shout'), count(seen, 'rage')], [2, 1])
    health = 0
    step()
    assert.deepEqual([seen.at(-1), run.phase, run.pull(false)], [['fallen'], 'hush', null])
    play(run, 3)
    assert.deepEqual([run.phase, run.pull(true), run.gate > 0.8], ['flight', 'blocked', true])
    run.pull(false)
    const { gate } = run
    run.tick(1)
    assert.ok(run.gate > gate, 'Das Tor rutscht wieder hoch')
    let pulls = 0
    while (run.phase === 'flight') pulls += !!run.pull(false)
    assert.ok(pulls > 6 && pulls < 14)
    play(run, 5)
    assert.deepEqual([run.phase, run.over], ['won', true])
    const fresh = Object.assign(fanmarsch(voiceDice(1)), { fans: 27 })
    assert.deepEqual([fresh.medal(3), fresh.medal(4), fresh.medal(8)], [3, 2, 1])
  }
  {
    // A draw is not enough. Celebrations cost no time, and a ball on its way still counts.
    const run = fanmarsch(voiceDice(3), { stage: 1, fans: 24 })
    run.start()
    play(run, 10, { still: true })
    assert.deepEqual([run.goals, run.away, run.clock, run.score(), run.phase], [0, deficit, stoppage, false, 'match'])
    play(run, stoppage - 20)
    assert.ok(!run.concede() && !run.score() && run.clock === 55)
    play(run, 60, { flying: true })
    assert.deepEqual([run.clock, run.over, run.goals, run.away], [0, false, 2, 2])
    run.tick(frame)
    assert.ok(run.phase === 'lost' && run.reason.includes('Unentschieden'))
    const rout = fanmarsch(voiceDice(3), { stage: 1, fans: 24 })
    rout.start()
    assert.deepEqual([rout.concede(), rout.concede(), rout.phase], [false, true, 'lost'])
  }
  // The ball: golden and into the corner from up to about ten metres. The rest belongs to the keeper.
  const nobody = { u: 0, v: 0, pace: 0, look: { u: 1, v: 0 } }, second = 60
  const ran = (match, seconds, me, others) => {
    const seen = []
    for (let k = 0; k < seconds * second; k++) seen.push(...match.tick(1 / second, me, others))
    return seen
  }
  const shots = (away, aim, load = 0.78, awake = 0) => {
    let hits = 0
    for (let i = 0; i < 60; i++) {
      const match = nachspielzeit(voiceDice(i * 7 + 3)), me = { u: goalmouth.u - away - 0.6, v: 0, pace: 3, look: { u: 1, v: 0 }, pitch: 0 }
      match.kickoff('us')
      Object.assign(match, { still: true, goals: awake })
      match.place(me.u + 0.5, 0)
      assert.equal(match.release(), null)
      ran(match, 0.5, me)
      const u = goalmouth.u - match.ball.u, v = aim - match.ball.v, d = Math.hypot(u, v)
      me.look = { u: u / d, v: v / d }
      assert.ok(match.ball.held && match.press())
      while (match.charge < load) match.tick(1 / second, me)
      assert.equal(match.release(), load < volley.gold[0] ? 'soft' : load > volley.gold[1] ? 'wild' : 'golden')
      assert.ok(!match.press() && match.flying)
      hits += ran(match, 2.5, nobody).includes('goal')
      assert.ok(Math.abs(match.ball.u) < 56 && Math.abs(match.ball.v) < 42)
    }
    return hits / 60
  }
  {
    const near = shots(10, 3.1), late = shots(10, 3.1, 0.78, 1)
    assert.ok(near > 0.75 && late > 0.5 && late <= near, `Goldener Schuss ${near}, bei wachem Goalie ${late}`)
    assert.ok(shots(10, 0) < 0.3 && shots(24, 3.1) < 0.35 && shots(10, 3.1, 1.05) < 0.1 && shots(12, 3.1, 0.3) < 0.4)
  }
  {
    const match = nachspielzeit(voiceDice(8)), me = { ...nobody, u: -1 }, hold = () => {
      match.kickoff('us', 0)
      match.guests.forEach((g, i) => Object.assign(g, { u: 45, v: 10 + 3 * i }))
      match.place(-0.4, 0)
      ran(match, 0.8, me)
      assert.ok(match.ball.held)
    }
    hold()
    // Loaded for too long it goes off by itself.
    match.press()
    assert.ok(ran(match, volley.time * volley.most + 0.1, me).includes('wild') && !match.ball.held)
    // Whoever stays where the lane is drawn loses the ball, whoever steps aside keeps it.
    for (const aside of [0, 2.2]) {
      hold()
      const g = Object.assign(match.guests[0], { u: 2.4, v: 0, state: 'crouch', left: tackle.wait, to: { u: -1, v: 0 } })
      ran(match, tackle.wait - 0.15, me)
      me.v = aside
      match.ball.v += aside
      const seen = ran(match, tackle.time + 0.2, me)
      assert.deepEqual([seen.includes('slide'), seen.includes('felled'), match.ball.held], [true, !aside, !!aside])
      assert.equal(g.state, 'lie')
      me.v = 0
    }
    // A fan on the grass gets in the way as well.
    hold()
    assert.ok(ran(match, 1, me, [{ u: match.ball.u + 0.2, v: 0.1 }]).includes('stolen'))
    // Left alone they carry it into the empty goal. The megaphone sets it free.
    let against = 0
    for (let i = 0; i < 20; i++) {
      const lonely = nachspielzeit(voiceDice(i * 11 + 2))
      lonely.kickoff('guests')
      against += ran(lonely, 22, { ...nobody, u: 40, v: 30 }).includes('against')
    }
    assert.ok(against > 12, `Nur ${against} von 20 Gegenstössen`)
    match.kickoff('guests')
    assert.ok(match.ball.owner && match.blast({ u: 2, v: 0 }, megaphone.shove) && !match.ball.owner && match.guests[0].state === 'reel')
    const ghost = match.scare({ u: 0, v: 0 })
    assert.ok(ghost.state === 'crouch' && Math.abs(Math.hypot(ghost.u, ghost.v) - 4.4) < 0.01)
  }
  // Everybody in the hall gets out of every corner, unless a fire door is in the way.
  const levels = Object.fromEntries([0, -1, -2].map((n) => [n, mallFloor(n)]))
  {
    const floor = hallFloor(levels[0], () => true), { exit, gates, offers, table, field, retry } = fanHall
    floor.chase.aim(exit.x, exit.z)
    let places = 0
    for (let x = -112; x < 14; x += 1.7)
      for (let z = -7.5; z < 8; z += 1.3) {
        if (!floor.free(x, z, 0.4)) continue
        places++
        assert.ok(floor.chase.far(x, z) < 400, `Von ${x}/${z} führt kein Weg hinaus`)
      }
    assert.ok(places > 500)
    for (const [name, spot] of Object.entries({ field, retry, ...offers })) assert.ok(floor.free(spot.x, spot.z, 0.25) && floor.chase.far(spot.x, spot.z) < 400, name)
    assert.ok(Math.hypot(table.x - field.x, table.z - field.z) < 3.5)
    for (const u of gates) {
      floor.bar(u, true)
      floor.chase.aim(exit.x, exit.z)
      assert.deepEqual([floor.chase.far(u + 3, 0), floor.chase.far(u - 3, 0) < 400, floor.sees(u + 3, 0, u - 3, 0)], [Infinity, true, false])
      for (const side of [-1, 1]) assert.ok(floor.free(u + side * 0.8, fanHall.crank + 0.6, 0.25), 'Die Kurbel ist von beiden Seiten erreichbar')
      floor.bar(u, false)
      floor.chase.aim(exit.x, exit.z)
      assert.ok(floor.chase.far(u + 3, 0) < 400)
    }
    // On the pitch from Sektor D to both goals and, once it is open, into the tunnel.
    let open = false
    const grass = pitchFloor(() => true, () => open), { gate, end } = playersTunnel
    grass.chase.aim(0, end + 4)
    assert.equal(grass.chase.far(0, 0), Infinity)
    open = true
    grass.survey()
    grass.chase.aim(0, end + 4)
    for (const [u, v] of [[-62, 0], [-61, 1.4], [0, 0], [49, 3], [-49, -30], [40, 30], [0, gate + 1]]) assert.ok(grass.chase.far(u, v) < 300, u + '/' + v)
    assert.ok(!grass.free(goalmouth.u + 1, 3.6, 0.2) && !grass.free(60, 0, 0.2) && !grass.free(0, 45, 0.2))
  }

  // The mission with the real floor plans.
  const story = awakening(false)
  story.travel()
  const flat = { update() {}, ground: () => 0 }
  const player = {
    p: new Vector3(), v: new Vector3(), yaw: 0, pitch: 0, lamp: true, story, keys: new Set(), clear() { this.keys.clear() }, tunnel: null, ride: null, school: null, mall: null, coach: null, city: flat, land: flat,
    get speed() { return Math.hypot(this.v.x, this.v.z) },
    reset(q) {
      this.p.set(q.x, q.y ?? arena.level, q.z)
      this.yaw = q.yaw ?? this.yaw
      this.school = this.mall = this.coach = null
    },
  }
  const open = { spawn: (q) => new Vector3(q.x, 0, q.z), sight: () => true, walk: () => true, release() {}, move: () => true, *route(a, b) { return [b] } }
  const bag = inventory(), chimes = [], shouts = []
  const sound = { effect() {}, chime: (kind) => chimes.push(kind), shout: (name) => shouts.push(name) }
  const game = encounters(player, bag, sound, open, [{ x: 5000, z: 5000 }])
  game.begin({})
  story.travel()
  bag.restore(['bat'], 'bat')
  const q = quest({ player, bag, game, sound, random: voiceDice(12) })
  const tick = (to = null, pace = 2.9, dt = frame) => {
    player.v.set(0, 0, 0)
    if (to) {
      const x = to.x - player.p.x, z = to.z - player.p.z, d = Math.hypot(x, z) || 1
      player.v.set((x / d) * Math.min(pace, d / dt), 0, (z / d) * Math.min(pace, d / dt))
    }
    player.avoidContact(player.p, player.v, dt)
    if (player.mall) mallStep(player, dt)
    else if (!player.coach) player.p.addScaledVector(player.v, dt)
    player.barrier(player.p)
    game.step(dt)
    q.tick(dt)
  }
  const pass = (seconds, act) => {
    for (let t = 0; t < seconds; t += frame) {
      act?.()
      tick()
    }
  }
  player.lamp = true
  const medals = { mass: 1, grill: 1, train: 1, tram: 1, school: 1 }
  const lines = [], { tick: beat } = q
  q.tick = (dt) => {
    beat(dt)
    const { clip } = q.broadcast || {}
    if (clip && lines.at(-1) !== clip) lines.push(clip)
  }
  const into = (x, z) => {
    player.mall = { levels, x, z, floor: 0, rise: 0 }
    standInMall(player, x, z, 0)
    tick()
  }

  // The bus: dark before the time, a full one to the arena, an almost empty one back.
  const [atSchool, atArena] = busStops
  const board = (stop) => {
    player.reset({ ...stop.field, y: 0 })
    tick()
  }
  q.load({ medals: { ...medals, school: 0 } })
  board(atSchool)
  assert.deepEqual([q.bus.open, q.prompt()], [false, null])
  q.load({ medals })
  board(atSchool)
  assert.deepEqual([q.target, q.prompt().verb], [atSchool.field, 'Einsteigen'])
  assert.ok(q.objective[1].includes('Extrabus'))
  q.action()
  pass(2)
  assert.ok(player.coach && game.guests.length === 13 && game.guests.every((a) => a.sit === 1 && a.calm && a.scarf))
  assert.equal(new Set(game.guests.map((a) => [a.p.at.x, a.p.at.z].join())).size, 13)
  let standing = 0, dark = 0
  pass(23, () => {
    if (game.guests.some((a) => !a.sit)) standing++
    if (q.bus.ride?.power < 0.1) dark++
  })
  assert.ok(standing > 20 && dark > 20 && !player.coach && !game.guests.length && !game.siege, 'Unterwegs steht jemand im Gang')
  assert.ok(gap(player.p, atArena.out) < 0.1 && q.target === southDoor && player.lamp)
  assert.deepEqual(lines.splice(0), ['bus', 'count'])
  board(atArena)
  assert.equal(q.prompt().info, 'Zurück zur GBS')
  q.action()
  pass(5)
  assert.ok(player.coach && game.guests.length === 3 && game.health === 100)
  q.action()
  pass(2)
  assert.ok(!player.coach && gap(player.p, atSchool.out) < 0.1, 'Mit E lässt sich die Fahrt überspringen')

  // The hall: thirty fans on free places, nothing begins before the field.
  into(10, 30)
  assert.deepEqual([game.guests.length, q.run, q.target], [fanCount, null, fanField])
  const fans = game.guests
  assert.ok(fans.every((a, i) => a.calm && a.scarf && q.fans.deck.free(a.p.at.x, a.p.at.z, 0.3) && fans.every((b, j) => i === j || Math.hypot(a.p.at.x - b.p.at.x, a.p.at.z - b.p.at.z) > 0.8)))
  into(-60, 0)
  pass(3)
  assert.ok(lines.includes('sector') && !q.run)
  const start = () => {
    into(fanHall.retry.x, fanHall.retry.z)
    into(fanHall.field.x, fanHall.field.z)
    assert.deepEqual([q.run?.kind, q.run.phase, q.prompt().verb], ['fans', 'brief', 'Nehmen'])
    q.action()
    assert.deepEqual([q.run.phase, q.fans.horn, q.objective[0]], ['hall', true, 'Fanmarsch'])
  }
  start()
  // Back out through the southern door: the fans stay behind.
  player.mall = null
  player.p.set(southDoor.x, arena.level, southDoor.z)
  tick()
  assert.ok(q.run === null && q.banner.text.includes('im Stich gelassen') && !game.guests.length)
  start()
  // Follows the arrow until enough of them are there. Calls when they lose interest, cranks closed doors.
  {
    const { exit, crank } = fanHall, tide = q.fans.deck.tide()
    let aim = null, turns = 0, sampled = 0
    for (let t = 0; t < kickoff && q.run?.phase === 'hall'; t += frame) {
      const { run, deck, gates } = q.fans, m = player.mall, arrow = arenaLocal(q.target.x, q.target.z), goal = { x: arrow.u, z: arrow.v }
      const shut = gates.find((g) => g.solid && (g.u - m.x) * (g.u - goal.x) < 0)
      const to = shut ? { x: shut.u + (m.x > shut.u ? 0.9 : -0.9), z: crank + 0.7 } : goal
      if (!aim || (sampled -= frame) <= 0) {
        tide.aim(to.x, to.z)
        aim = to
        sampled = 0.5
      }
      game.health = 100
      const wild = game.guests.some((a) => a.fan === 'wild' && gap(a.p, player.p) < 3)
      if (run.mood < (wild ? spirit.high : run.trouble?.kind === 'song' ? spirit.low : 0.5)) q.fans.strike()
      if (q.prompt()?.verb === 'Kurbeln' && ++turns % 8 === 0) q.action()
      if (q.fans.following >= fansNeeded && Math.hypot(m.x - exit.x, m.z - exit.z) < 1.5) break
      const near = Math.hypot(m.x - to.x, m.z - to.z), way = near < 1.2 || deck.sees(m.x, m.z, to.x, to.z) ? to : tide.next(m.x, m.z) || to
      tick(near < 0.3 ? null : arenaPoint(way.x, way.z), 2.7)
    }
  }
  assert.equal(q.run?.phase, 'hall', q.banner?.text)
  assert.ok(q.fans.following >= fansNeeded, `Nur ${q.fans.following} Fans am Ausgang`)
  assert.ok(shouts.length > 3 && (shouts.includes('chant') || ['beer', 'trousers', 'hand', 'shutter'].some((id) => lines.includes(id))))
  const led = q.fans.following
  assert.deepEqual([q.prompt().verb, q.save().march], ['Einlass', undefined])
  q.action()
  pass(2)

  // Stoppage time: from 0:1 to 2:1. Nobody leaves the grass before the end.
  assert.deepEqual([q.run.phase, player.mall, q.run.fans, q.save().march], ['match', null, led, [1, led]])
  assert.deepEqual([game.guests.length, q.fans.guests.length, q.run.away, q.fans.wall.away], [led + 6, 5, deficit, deficit])
  assert.equal(q.target.x, arenaPoint(q.fans.match.ball.u, q.fans.match.ball.v).x)
  player.p.copy(player.p).set(arenaPoint(-70, 0).x, arena.level, arenaPoint(-70, 0).z)
  player.barrier(player.p)
  assert.ok(arenaLocal(player.p.x, player.p.z).u > -58.3, 'Der Weg zurück ist versperrt')
  const { clock } = q.run, unhurt = () => (game.health = 100)
  pass(3, unhurt)
  assert.ok(q.run.clock === clock && q.fans.match.guests.every((g) => g.state === 'run' && !g.du), 'Bis zum Anstoss stehen alle still')
  const score = (end = 1) => {
    Object.assign(q.fans.match.ball, { u: end * (goalmouth.u - 1.5), v: 3, y: 0.3, du: end * 20, dv: 0, dy: 0, held: false, owner: null })
    const { goals, away } = q.run
    pass(0.3, unhurt)
    assert.deepEqual([q.run.goals, q.run.away], end > 0 ? [goals + 1, away] : [goals, away + 1])
  }
  const restarted = () => {
    for (let i = 0; i < 400 && (q.fans.match.still || q.locked); i++) (unhurt(), tick())
    const m = arenaLocal(player.p.x, player.p.z)
    assert.ok(!q.fans.match.still && Math.hypot(m.u - fanPitch.kickoff.x, m.v - fanPitch.kickoff.z) < 0.5, 'Nach jedem Goal gibt es Anstoss')
  }
  score()
  assert.equal(q.run.phase, 'match')
  restarted()
  assert.equal(q.fans.match.ball.owner, q.fans.match.guests[0])
  score(-1)
  restarted()
  assert.ok(!q.fans.match.ball.owner && lines.includes('against'))
  // The button: first the load, then the shot. Without the ball it is the megaphone.
  {
    const { match } = q.fans, m = arenaLocal(player.p.x, player.p.z)
    match.guests.forEach((g, i) => Object.assign(g, { u: 45, v: 4 * i }))
    match.place(m.u + 0.4, m.v)
    pass(0.2, unhurt)
    assert.ok(match.ball.held && q.fans.dribbling && q.fans.aim.charge == null)
    game.strike()
    pass(0.3, unhurt)
    assert.ok(q.fans.aim.charge > 0.2)
    game.release()
    assert.ok(!match.ball.held && q.fans.aim.charge == null && chimes.includes('kick'))
    game.strike()
    game.release()
    assert.ok(q.run.ready > 0)
  }
  score()
  restarted()
  score()
  assert.deepEqual([q.run.phase, q.run.goals, q.run.away, q.save().march], ['cheer', 3, 2, [2, led]])
  while (q.run.phase !== 'film') tick()
  assert.ok(q.fans.power < 0.05 && !player.lamp && q.locked && game.guests.every((a) => a.calm))
  pass(film / 2)
  assert.ok(q.fans.scene.k > 0.95 && q.fans.scene.zoom > 0.95)
  while (q.run.phase === 'film') tick()
  assert.ok(player.lamp && !q.locked && q.fans.power < 0.05)
  assert.ok(['kickoff', 'goal', 'against', 'film', 'capo'].every((id) => lines.includes(id)))

  // The leader: his drum takes most of it, unless he has been answered in time.
  const { capo } = q.fans
  assert.equal(capo.health, stamina.capo)
  const stand = (away, behind = 0) => {
    const { x, z } = capo.p, w = capo.yaw + behind
    player.p.set(x + Math.sin(w) * away, player.p.y, z + Math.cos(w) * away)
    player.yaw = Math.atan2(x - player.p.x, player.p.z - z)
    game.health = 100
  }
  const wait = (state, more = () => true) => {
    for (let i = 0; i < 3000 && !(q.run.capo.state === state && more()); i++) {
      stand(2.4, i % 2 ? 0.02 : 0)
      for (const a of game.guests) if (a !== capo && !a.calm) a.health = 0
      tick()
    }
    assert.equal(q.run.capo.state, state)
  }
  wait('stalk')
  assert.equal(capo.tender < 1, true)
  const hit = () => {
    const { health } = capo
    while (game.swing) tick()
    stand(1.5)
    game.strike()
    while (game.swing) (stand(1.5), tick())
    return +(health - capo.health).toFixed(3)
  }
  const dull = hit()
  assert.ok(dull > 0 && dull < weapons.bat.damage / 2 && chimes.includes('drum'))
  wait('breathe', () => q.fans.cone && !q.fans.cone.hot)
  assert.ok(gap(q.fans.capo.p, player.p) < 3)
  wait('breathe', () => q.fans.cone?.hot)
  assert.deepEqual([q.prompt().verb, q.prompt().info], ['Schreien', 'JETZT!'])
  q.action()
  assert.deepEqual([q.run.capo.state, chimes.includes('parry')], ['stunned', true])
  tick()
  assert.equal(hit(), weapons.bat.damage * 2)
  // A breath without an answer hurts, but only in front of him.
  const roar = (behind) => {
    wait('breathe', () => q.fans.cone?.hot)
    const { shout } = q.run.capo
    for (let i = 0; i < 40 && q.run.capo.state === 'breathe' && !q.fans.wave; i++) {
      const w = capo.yaw + behind
      player.p.set(capo.p.x + Math.sin(w) * 4, player.p.y, capo.p.z + Math.cos(w) * 4)
      game.health = 100
      tick()
    }
    return [100 - game.health, shout]
  }
  assert.ok(roar(Math.PI)[0] === 0 && roar(0)[0] >= breath.harm)

  // Lost: back to the gate with everybody who came along, and he has become a little hoarse.
  game.health = 5
  game.bruise(50, capo.p)
  assert.deepEqual([q.run, q.fans.resumes, q.save().march, game.guests.length, q.fans.capo], [null, true, [2, led], 0, null])
  assert.ok(q.banner.text.includes('Sektor D') && gap(player.p, arenaPoint(fanPitch.retry.x, fanPitch.retry.z)) < 0.1 && q.target === sector && !q.medals.fans)
  for (const march of [[3, 25], [1, fansNeeded - 1], [1, 99], 'x', [2]]) {
    q.load({ medals, march })
    assert.deepEqual([q.fans.resumes, q.save().march], [false, undefined])
  }
  q.load(JSON.parse(JSON.stringify({ medals, march: [2, led] })))
  assert.deepEqual([q.fans.resumes, q.target], [true, sector])
  const resume = () => {
    player.reset(arenaPoint(fanPitch.retry.x - 4, 0))
    tick()
    player.reset(sector)
    tick()
    assert.deepEqual([q.run?.phase, q.prompt().verb], ['brief', 'Hinein'])
    q.action()
    pass(2)
    assert.deepEqual([q.run.phase, q.run.fans, q.run.goals], ['capo', led, deficit + 1])
  }
  resume()
  q.run.fail('Du wurdest überrannt')
  tick()
  resume()
  assert.ok(q.fans.capo.health < stamina.capo && q.fans.capo.health > stamina.capo / 2, 'Mit jedem Anlauf wird er heiserer')
  // Beaten with the last blow, in the middle of a tick.
  q.fans.capo.health = 0.1
  for (let i = 0; i < 900 && q.fans.capo?.health; i++) {
    const { p, yaw } = q.fans.capo
    player.p.set(p.x + Math.sin(yaw) * 1.5, player.p.y, p.z + Math.cos(yaw) * 1.5)
    player.yaw = Math.atan2(p.x - player.p.x, player.p.z - p.z)
    game.health = 100
    game.strike()
    tick()
  }
  for (let i = 0; i < 200 && q.run.phase !== 'flight'; i++) tick()
  assert.equal(q.run.phase, 'flight')
  // Runs for the tunnel and pulls the shutter down. Whoever stands below it is pushed away.
  const inside = arenaPoint(0, playersTunnel.gate - 1.2)
  let pulls = 0
  for (let i = 0; i < 1800 && q.run?.phase === 'flight'; i++) {
    game.health = 100
    const at = arenaLocal(player.p.x, player.p.z), through = at.v < playersTunnel.gate - 0.9
    if (q.prompt()?.verb === 'Zuziehen' && through) {
      if (q.prompt().info.includes('Jemand')) q.fans.strike()
      else if (i % 4 === 0) (q.action(), pulls++)
    } else if (i % 30 === 0) q.fans.strike()
    tick(through ? null : Math.abs(at.u) > 1.2 && at.v < playersTunnel.mouth + 5 ? arenaPoint(0, playersTunnel.mouth + 5) : at.v > playersTunnel.mouth + 5 ? arenaPoint(0, playersTunnel.mouth + 4) : inside, 5.2)
  }
  assert.ok(q.run?.phase === 'shut' && pulls > 6, q.banner?.text)
  assert.ok(game.guests.every((a) => a.calm || !a.health), 'Hinter dem Tor greift niemand mehr an')
  player.p.set(arenaPoint(0, playersTunnel.gate + 0.1).x, player.p.y, arenaPoint(0, playersTunnel.gate + 0.1).z)
  player.barrier(player.p)
  assert.ok(Math.abs(arenaLocal(player.p.x, player.p.z).v - playersTunnel.gate) > 0.35, 'Das Tor ist zu')
  player.p.set(inside.x, player.p.y, inside.z)
  while (q.run) tick()
  assert.deepEqual([q.medals.fans > 0, q.coins > 0, q.target, q.fans.resumes, q.save().march, game.siege, game.aboard], [true, true, null, false, undefined, false, null])
  assert.ok(q.objective[0].includes('Krypta') && q.fans.gate === 0)
  assert.equal(bag.floor.horn, hornSpot)
  player.p.set(hornSpot.x, arena.level, hornSpot.z)
  assert.ok(bag.near(player) === 'horn' && bag.take(player) && bag.select('horn') && bag.slots?.length !== 0)
  hear(q, ['closed', 'crypt'])
  player.reset(arenaPoint(0, 20))
  tick()
  assert.equal(q.fans.gate, 1, 'Wer weit weg ist, findet das Tor wieder offen')
  const copy = JSON.parse(JSON.stringify(q.save()))
  q.load()
  assert.deepEqual([q.medals.fans, q.bus.open], [undefined, false])
  q.load(copy)
  assert.ok(q.medals.fans && bag.floor.horn && q.bus.open)
  // Everybody has gone home: the hall is quiet, and it can be played again.
  into(-60, 0)
  assert.ok(game.guests.length === fanCount || game.guests.length === 0)
  assert.ok(megaphone.shove < megaphone.reach && troubles.song > 5)
  console.log('Fanmarsch · Regeln, Extrabus, Halle, Brandschutztore, Nachspielzeit, Videowand, Capo, Flucht, zweiter Anlauf, Spielstand und Megafon')
}
