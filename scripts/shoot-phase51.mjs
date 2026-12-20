// Phase 5.1 evidence: homepage top and the mobile Customisation Studio, with measurements.
// node scripts/shoot-phase51.mjs <before|after> [origin]   (GPU; run against a served build)
import { chromium } from 'playwright'
import fs from 'fs'

const label = process.argv[2] || 'after'
const origin = (process.argv[3] || 'http://localhost:5192').replace(/\/$/, '')
const dir = `docs/phase5-1/${label}`
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const out = {}

// Homepage top at 1440 and 390 (announcement bar gone, no gap)
for (const w of [1440, 390]) {
  const m = w < 600
  const c = await b.newContext({ viewport: { width: w, height: m ? 844 : 900 }, isMobile: m, hasTouch: m, deviceScaleFactor: m ? 3 : 1, reducedMotion: 'reduce' })
  const p = await c.newPage()
  await p.goto(origin + '/', { waitUntil: 'load' })
  await sleep(2500)
  await p.screenshot({ path: `${dir}/home-top-${w}.png` })
  out[`home${w}`] = await p.evaluate(() => {
    const h = document.querySelector('header').getBoundingClientRect()
    const hero = document.querySelector('main section').getBoundingClientRect()
    return { headerTop: Math.round(h.top), heroTop: Math.round(hero.top), heroBottom: Math.round(hero.bottom), viewport: innerHeight }
  })
  await c.close()
}

// Mobile Studio at 390 and 768: open, choose a region, bring the options into view
for (const w of [390, 768]) {
  const m = w < 600
  const c = await b.newContext({ viewport: { width: w, height: m ? 844 : 1024 }, isMobile: m, hasTouch: m, deviceScaleFactor: m ? 3 : 1, reducedMotion: 'reduce' })
  const p = await c.newPage()
  await p.goto(`${origin}/product/aerform-01-electric`, { waitUntil: 'load' })
  await p.waitForFunction(() => document.querySelector('[data-viewer-state]')?.dataset.viewerState === 'live', null, { timeout: 40000 })
  // Scroll the target into the middle of the area not covered by the header, a pinned viewer and the
  // bag bar (with the Studio open, the screen's centre can be under the pinned viewer).
  const tap = async (sel) => {
    await p.evaluate((s) => {
      const el = document.querySelector(s)
      const v = document.querySelector('[data-viewer]')
      const pinned = getComputedStyle(v).position === 'sticky' ? v.getBoundingClientRect().height : 0
      const top = 68 + pinned
      const bottom = innerHeight - 64
      const r = el.getBoundingClientRect()
      window.scrollBy(0, r.top + r.height / 2 - (top + bottom) / 2)
    }, sel)
    await sleep(150)
    await p.click(sel)
  }
  await tap('button[aria-controls=studio]')
  await sleep(400)
  await tap('[data-region=eyelets]')
  await tap('[data-options] [data-option=silver]')
  await sleep(600)
  // Scroll so the region list sits just below whatever is pinned at the top.
  await p.evaluate(() => {
    const v = document.querySelector('[data-viewer]').getBoundingClientRect()
    const r = document.querySelector('[data-regions]').getBoundingClientRect()
    const pinned = getComputedStyle(document.querySelector('[data-viewer]')).position === 'sticky' ? v.height : 0
    window.scrollBy(0, r.top - (68 + pinned) - 8)
  })
  await sleep(700)
  await p.screenshot({ path: `${dir}/studio-${w}.png` })
  out[`studio${w}`] = await p.evaluate(() => {
    const vh = innerHeight
    const v = document.querySelector('[data-viewer]').getBoundingClientRect()
    const stage = document.querySelector('[data-viewer-state]').getBoundingClientRect()
    const bar = document.querySelector('[data-sticky-bar]')
    const barH = bar && bar.getAttribute('aria-hidden') === 'false' ? bar.getBoundingClientRect().height : 0
    const pinned = getComputedStyle(document.querySelector('[data-viewer]')).position === 'sticky'
    const top = 68 + (pinned ? v.height : 0)
    const free = vh - top - barH
    const rows = [...document.querySelectorAll('[data-options] [role=radio]')].filter((e) => {
      const r = e.getBoundingClientRect()
      return r.top >= top - 1 && r.bottom <= vh - barH + 1
    }).length
    const ctrls = [...document.querySelectorAll('[role=toolbar] button, [data-options] [role=radio], [data-regions] [role=tab]')].map((e) => e.getBoundingClientRect()).filter((r) => r.width)
    return {
      viewport: vh,
      viewerPinned: pinned,
      viewerH: Math.round(v.height),
      stageH: Math.round(stage.height),
      stickyBarH: Math.round(barH),
      freeForStudio: Math.round(free),
      freeShare: +(free / vh).toFixed(2),
      optionRowsVisible: rows,
      smallestTarget: Math.round(Math.min(...ctrls.map((r) => Math.min(r.width, r.height)))),
    }
  })
  await c.close()
}
fs.writeFileSync(`${dir}/measure.json`, JSON.stringify(out, null, 2))
console.log(JSON.stringify(out, null, 1))
await b.close()
