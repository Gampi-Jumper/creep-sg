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
  await key('t')
  for (const spec of process.argv.slice(2).filter((v) => v !== 'final')) {
    const [id, dir, name, n] = spec.split(',')
    await key('m')
    await p.waitForTimeout(180)
    if (id === 'map') {
      await snap(name)
      await key('m')
      continue
    }
    await p.click('#destinations summary')
    await p.selectOption('#tramStop', id)
    await p.click('#to' + dir)
    await frames(Number(n))
    await snap(name)
    if (name === 'Bohl') {
      await frames(151)
      await snap('Stop')
      await frames(310)
      await snap('Abfahrt')
    }
  }
  assert.equal(errs.size, 0)
} finally {
  await browser.close()
}
