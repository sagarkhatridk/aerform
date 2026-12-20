// Phase 5 screenshots (docs/phase5/screens): product page, viewer, editions, Studio, bag.
// node scripts/shoot-phase5.mjs [origin]   (GPU; run against a served build)
import { chromium } from 'playwright'
import fs from 'fs'

const origin = (process.argv[2] || 'http://localhost:5192').replace(/\/$/, '')
const dir = 'docs/phase5/screens'
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const live = (p) => p.waitForFunction(() => document.querySelector('[data-viewer-state]')?.dataset.viewerState === 'live', null, { timeout: 40000 })
const settle = async (p) => {
  await sleep(150)
  await p.waitForFunction(() => { const i = window.__aerformProduct.ctl.inspect(); return i.progress >= 1 && Object.values(i.parts).every((x) => x.dim === 0 || x.dim === 1) }, null, { timeout: 8000 })
  await sleep(250)
}
async function ctx(width, opts = {}) {
  const mobile = width < 600
  const c = await b.newContext({ viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 3 : 1, reducedMotion: 'reduce', ...opts })
  const p = await c.newPage()
  return { c, p }
}
// Centre the element first: on a phone with the Studio open, the pinned viewer and the bag bar cover
// the screen's edges, where Playwright would otherwise scroll the target.
const tap = async (p, sel) => {
  await p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center', inline: 'center' }), sel)
  await sleep(150)
  await p.click(sel)
}
const shot = async (p, name, o = {}) => (await p.screenshot({ path: `${dir}/${name}.png`, ...o }), console.log(name))

// Desktop page, first view and full page
{
  const { c, p } = await ctx(1440)
  await p.goto(`${origin}/product/aerform-01-chalk`, { waitUntil: 'load' })
  await live(p)
  await sleep(600)
  await shot(p, '01-desktop-product')
  // full page: let every lazy image and reveal finish first
  for (let y = 0; y < 30; y++) (await p.mouse.wheel(0, 700), await sleep(50))
  await sleep(1200)
  await p.evaluate(() => window.scrollTo(0, 0))
  await sleep(500)
  await shot(p, '02-desktop-product-full', { fullPage: true })
  // viewer interaction: turned, tilted, zoomed
  const box = await p.locator('[data-viewer-state] [tabindex="0"]').boundingBox()
  await p.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5)
  await p.mouse.down()
  await p.mouse.move(box.x + box.width * 0.62, box.y + box.height * 0.42, { steps: 10 })
  await p.mouse.up()
  await p.click('[aria-label="Zoom in"]')
  await sleep(900)
  await shot(p, '03-viewer-turned-zoomed', { clip: { x: 0, y: 60, width: 1440, height: 840 } })
  await p.click('[aria-label="Reset view"]')
  await sleep(300)
  // six editions
  for (const [k, cw] of ['chalk', 'graphite', 'silver', 'electric', 'sandstone', 'forest'].entries()) {
    await p.goto(`${origin}/product/aerform-01-${cw}`, { waitUntil: 'load' })
    await live(p)
    await sleep(700)
    await shot(p, `04-edition-${k + 1}-${cw}`)
  }
  await c.close()
}

// Studio: region highlighted, a custom design, size chosen, Add to Bag feedback
{
  const { c, p } = await ctx(1440)
  await p.goto(`${origin}/studio/aerform-01-graphite`, { waitUntil: 'load' })
  await live(p)
  await p.evaluate(() => localStorage.removeItem('aerform.bag'))
  await p.click('[data-region=eyelets]')
  await settle(p)
  await p.evaluate(() => window.scrollTo(0, 0))
  await sleep(300)
  await shot(p, '05-studio-part-highlight-eyelets')
  await p.click('[data-options] [data-option=chalk]')
  await p.click('[data-region=laces]')
  await p.click('[data-options] [data-option=chalk]')
  await p.click('[data-region=heelTab]')
  await p.click('[data-options] [data-option=chalk]')
  await settle(p)
  await p.evaluate(() => document.getElementById('studio').scrollIntoView({ block: 'start' }))
  await sleep(400)
  await shot(p, '06-studio-custom-design')
  await p.click('#studio button[aria-pressed]') // highlight off: whole shoe
  await p.evaluate(() => window.__aerformProduct.ctl.resetView())
  await settle(p)
  await sleep(900)
  await p.evaluate(() => window.scrollTo(0, 0))
  await sleep(400)
  await shot(p, '07-custom-design-whole-shoe')
  // size: error first, then chosen
  await p.click('[data-add]')
  await sleep(400)
  await shot(p, '08-size-required')
  await p.click('[data-sizes] [role=radio]:has-text("42")')
  await sleep(200)
  await p.evaluate(() => document.querySelector('[data-sizes]').scrollIntoView({ block: 'center' }))
  await sleep(300)
  await shot(p, '09-size-selected')
  await p.click('[data-add]')
  await p.waitForSelector('[role=dialog][aria-labelledby=bag-title]', { state: 'visible' })
  await sleep(900)
  await shot(p, '10-add-to-bag-drawer')
  await c.close()
}

// Mobile 390: first view, Studio (viewer pinned), bag bar, drawer
{
  const { c, p } = await ctx(390)
  await p.goto(`${origin}/product/aerform-01-electric`, { waitUntil: 'load' })
  await live(p)
  await sleep(700)
  await shot(p, '11-mobile-product')
  await p.evaluate(() => window.scrollTo(0, document.querySelector('[data-add]').getBoundingClientRect().bottom + scrollY + 300))
  await sleep(600)
  await shot(p, '12-mobile-add-bar')
  await p.evaluate(() => window.scrollTo(0, 0))
  await tap(p, 'button[aria-controls=studio]')
  await sleep(300)
  await tap(p, '[data-region=accents]')
  await tap(p, '[data-options] [data-option=silver]')
  await settle(p)
  await p.evaluate(() => document.querySelector('#studio-options').scrollIntoView({ block: 'center' }))
  await sleep(900)
  await shot(p, '13-mobile-studio-pinned-viewer')
  await p.evaluate(() => window.scrollTo(0, 0))
  await tap(p, '[data-sizes] [role=radio]:nth-child(5)')
  await tap(p, '[data-add]')
  await p.waitForSelector('[role=dialog][aria-labelledby=bag-title]', { state: 'visible' })
  await sleep(900)
  await shot(p, '14-mobile-bag-drawer')
  await c.close()
}

// Fallback: no 3D
{
  const { c, p } = await ctx(1440)
  await p.goto(`${origin}/product/aerform-01-sandstone?3d=0`, { waitUntil: 'load' })
  await sleep(1200)
  await shot(p, '15-still-fallback')
  await c.close()
}
await b.close()
