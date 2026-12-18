import { exploration } from './src/exploration.js'

// Browser checks travel through the map, so they resume a save that knows the whole city.
// Call this before the page loads, then choose #continueGame.
export async function openCity(page) {
  const city = exploration()
  for (let x = -7200; x <= 5800; x += 160) for (let z = -4600; z <= 4400; z += 160) city.visit(x, z)
  const state = {
    v: 1, time: Date.now(), place: 'Klosterplatz', cycle: 1, health: 100, items: [], equipped: 'hands',
    fallen: [], lamp: false, pose: null, map: city.save(),
  }
  await page.addInitScript((text) => localStorage.setItem('creep-sg.save.1', text), JSON.stringify(state))
}
