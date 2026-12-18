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

  const status = () => p.locator('#rideBar').textContent({ timeout: 1000 })
  await key('m')
  await p.click('#destinations summary')
  const reverse = process.argv.includes('reverse')
  await p.selectOption('#tramStop', reverse ? '4' : '3')
  await p.click(reverse ? '#toAppenzell' : '#toTrogen')
  const action = p.locator('#rideAction')
  await action
    .getByText('Einsteigen')
    .waitFor({ timeout: 78000 })
    .catch(async (e) => {
      console.log(await status())
      await snap('Problem')
      throw e
    })
  await snap('Einstieg')
  if (reverse) await action.click()
  else await key('e')
  await p.waitForFunction(() => document.querySelector('#area').textContent === 'Im Tram')
  await frames(20)
  await snap('Innen')
  await key('h')
  await snap('Salon')
  await key('h')
  if (!process.argv.includes('short')) {
    await p.setViewportSize({ width: 604, height: 378 })
    await action.getByText('Ausstieg vormerken').waitFor({ timeout: 112000 })
    if (reverse) await key('e')
    else await action.click()
    await frames(2)
    assert.match(await status(), /Weiterfahren/)
    await p.mouse.move(98, 200)
    await p.mouse.move(489, 205, { steps: 4 })
    await frames(95)
    await snap('Fahrt')
    await p.waitForFunction(() => document.querySelector('#area').textContent !== 'Im Tram', undefined, {
      polling: 240,
      timeout: 215000,
    })
    await frames(3)
    await snap('Ausstieg')
    assert.match(await p.locator('#area').textContent(), reverse ? /Marktplatz/ : /Spisertor/)
  }
  assert.equal(errs.size, 0)
} finally {
  await browser.close()
}
