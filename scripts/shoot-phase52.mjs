// Phase 5.2 screenshots (docs/phase5-2): saved designs (desktop, mobile, empty, unreadable entries),
// the mobile Studio with 44 px region chips, the header and the hero line.
// node scripts/shoot-phase52.mjs [origin]   (GPU; run against a served build)
import { chromium } from 'playwright'
import fs from 'fs'

const origin = (process.argv[2] || 'http://localhost:5192').replace(/\/$/, '')
const dir = 'docs/phase5-2'
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const SAVED = [
  { key: 'graphite|eyelets:chalk,heelTab:chalk,laces:chalk', base: 'graphite', overrides: { eyelets: 'chalk', heelTab: 'chalk', laces: 'chalk' }, savedAt: Date.now() - 3600e3 },
  { key: 'electric|accents:silver', base: 'electric', overrides: { accents: 'silver' }, savedAt: Date.now() - 86400e3 },
  { key: 'chalk|eyelets:silver,midsole:graphite', base: 'chalk', overrides: { eyelets: 'silver', midsole: 'graphite' }, savedAt: Date.now() - 2 * 86400e3 },
]
async function page(width, storage) {
  const m = width < 600
  const c = await b.newContext({ viewport: { width, height: m ? 844 : 900 }, isMobile: m, hasTouch: m, deviceScaleFactor: m ? 3 : 1, reducedMotion: 'reduce' })
  await c.addInitScript((s) => { if (!sessionStorage.getItem('__seeded')) { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1') } }, storage)
  const p = await c.newPage()
  return { c, p }
}
const live = (p) => p.waitForFunction(() => document.querySelector('[data-viewer-state]')?.dataset.viewerState === 'live', null, { timeout: 40000 })
const shot = async (p, name, o) => (await p.screenshot({ path: `${dir}/${name}.png`, ...o }), console.log(name))
const toPanel = (p) => p.evaluate(() => { const t = document.querySelector('[data-saved-toggle]'); window.scrollBy(0, t.getBoundingClientRect().top - 90) })

// Desktop: panel open with three designs, then after restoring one (Studio open)
{
  const { c, p } = await page(1440, { 'aerform.designs': JSON.stringify(SAVED) })
  await p.goto(`${origin}/product/aerform-01-chalk`, { waitUntil: 'load' })
  await live(p)
  await p.click('[data-saved-toggle]')
  await toPanel(p)
  await sleep(500)
  await shot(p, 'saved-desktop')
  await p.click('[data-saved-item="graphite|eyelets:chalk,heelTab:chalk,laces:chalk"] [data-restore]')
  await p.waitForURL('**/aerform-01-graphite')
  await sleep(1500)
  await toPanel(p)
  await sleep(400)
  await shot(p, 'saved-desktop-restored')
  await p.click('[data-saved-item="electric|accents:silver"] [data-delete]')
  await sleep(300)
  await shot(p, 'saved-desktop-deleted-undo')
  await c.close()
}
// Empty state, and unreadable entries removed
{
  const { c, p } = await page(1440, { 'aerform.designs': JSON.stringify([{ base: 'chalk', overrides: { laces: 'zzz' } }, { base: 'nope' }]) })
  await p.goto(`${origin}/product/aerform-01-sandstone`, { waitUntil: 'load' })
  await live(p)
  await p.click('[data-saved-toggle]')
  await toPanel(p)
  await sleep(400)
  await shot(p, 'saved-empty-and-unreadable')
  await c.close()
}
// Mobile: panel, and the Studio with 44 px chips
{
  const { c, p } = await page(390, { 'aerform.designs': JSON.stringify(SAVED) })
  await p.goto(`${origin}/product/aerform-01-chalk`, { waitUntil: 'load' })
  await live(p)
  await p.click('[data-saved-toggle]')
  await toPanel(p)
  await sleep(400)
  await shot(p, 'saved-mobile')
  await p.evaluate(() => window.scrollTo(0, 0))
  await p.evaluate(() => document.querySelector('button[aria-controls=studio]').scrollIntoView({ block: 'center' }))
  await p.click('button[aria-controls=studio]')
  await sleep(600)
  await p.click('[data-region=laces]')
  await p.click('[data-options] [data-option=graphite]')
  await sleep(600)
  await p.evaluate(() => { const v = document.querySelector('[data-viewer]').getBoundingClientRect(); const r = document.querySelector('[data-regions]').getBoundingClientRect(); window.scrollBy(0, r.top - (68 + v.height) - 8) })
  await sleep(500)
  await shot(p, 'studio-mobile-44px-chips')
  await c.close()
}
// Header and hero line
for (const w of [1440, 390]) {
  const { c, p } = await page(w, {})
  await p.goto(origin + '/', { waitUntil: 'load' })
  await sleep(2500)
  await shot(p, `home-top-${w}`)
  await c.close()
}
await b.close()
