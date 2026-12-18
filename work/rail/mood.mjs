import { openCity } from '../openCity.mjs'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  args: [
    '--disable-background-networking',
    '--disable-sync',
    '--no-first-run',
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--use-angle=metal',
    '--enable-unsafe-swiftshader',
  ],
})
try {
  const final = process.argv.includes('final')
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })
  const errs = new Set()
  p.on('console', (msg) => {
    if (msg.type() === 'error' || msg.text().includes('THREE.')) {
      if (errs.size < 2) console.log(msg.text().slice(0, 800))
      errs.add(msg.text())
    }
  })
  p.on('pageerror', (e) => {
    if (errs.size < 3) console.log(e.message.slice(0, 320))
    errs.add(e.message)
  })
  await p.context().setOffline(true)
  // Advance only the test renderer in reproducible 80 ms increments.
  await p.addInitScript(() => {
    let now,
      raf = window.requestAnimationFrame.bind(window)
    window.t = 0
    window.requestAnimationFrame = (f) =>
      raf((x) => {
        now = (now || x) + 80
        window.t++
        f(now)
      })
  })
  await openCity(p)
  await p.goto(
    pathToFileURL(resolve(final ? '../outputs/Nachtfall-St-Gallen.html' : 'Nachtfall.html')).href,
  )
  await p.click('#continueGame')
  await p.locator('#launcher').waitFor({ state: 'hidden', timeout: 75000 })
  p.setDefaultTimeout(18000)
  const key = (k) => p.keyboard.press(k)

  const snap = async (name) => {
    await p.screenshot({ path: 'rail/' + name + '.jpg', quality: 96 })
    console.log(name, await p.locator('#area').textContent())
  }
  const frames = async (n) => {
    const t = await p.evaluate(() => window.t)
    await p.waitForFunction((target) => window.t > target, t + n, { polling: 80, timeout: 65000 })
  }
  await key('h')

  for (const id of process.argv.slice(2)) {
    if (id === 'final') continue
    const stops = { Bohl: 3, AB: 2, Notkersegg: 7, Tram: 3 }
    const places = {
      Gasse: 0,
      StLaurenzen: 2,
      Bahnhof: 5,
      Dach: 5,
      Turm: 5,
      Ost: 7,
      West: 8,
      Rondelle: 9,
      Bus: 5,
      Klosterplatz: 1,
      Perrons: 6,
      Markt: 3,
    }
    await key('m')
    await p.click('#destinations summary')
    if (id in stops) {
      await p.selectOption('#tramStop', String(stops[id]))
      await p.click('#to' + (stops[id] === 3 ? 'Appenzell' : 'Trogen'))
      await frames(id === 'Tram' ? 161 : id === 'Bohl' ? 36 : 31)
    } else {
      await p.locator('#places button').nth(places[id]).click()
      if (id === 'Turm') {
        await p.keyboard.down('w')
        await frames(14)
        await p.keyboard.up('w')
      }
      if (id === 'Dach' || id === 'Turm') {
        await p.mouse.move(640, 400)
        await p.mouse.move(id === 'Turm' ? 352 : 458, 268, { steps: 3 })
      }
      if (id === 'Bus') {
        await p.mouse.move(120, 400)
        await p.mouse.move(834, 426, { steps: 4 })
      }
      await frames(4)
    }
    await snap(id)
    assert.equal(errs.size, 0)
  }
} finally {
  await browser.close()
}
