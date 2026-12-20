// Phase 6.5 site-wide QA. Runs against a served build:
//   node scripts/qa-site.mjs <origin> <outDir> [gpu]
// 1. Keyboard, every page (1440 × 900): Tab from a fresh load until focus wraps. Every tabbable element in
//    <main> is reached, in document order; each focused element shows a focus outline; after the pass,
//    nothing focused is left invisible (scroll reveals play on focus) or hidden from the accessibility tree.
// 2. Every route at desktop (1440, DPR 1) and phone (390 × 844, DPR 3, touch): no console errors, no failed
//    requests, and the bytes received (CDP encodedDataLength: what came over the wire) by type, on load and
//    after scrolling to the end (lazy images included). Budgets below; a page over budget fails.
// 3. Header navigation by click from the homepage to every Phase 6 page: the URL and page heading change,
//    with no blank page and no errors.
// Desktop Chromium with a phone emulated: transfer sizes and behaviour, not real-device performance.
import { chromium } from 'playwright'
import fs from 'fs'

const origin = (process.argv[2] || 'http://localhost:5201').replace(/\/$/, '')
const outDir = process.argv[3] || 'docs/phase6-5/site'
const gpu = process.argv[4] === 'gpu'
fs.mkdirSync(outDir, { recursive: true })
const b = await chromium.launch({ args: gpu ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const out = { origin, gpu, checks: 0, fails: [], keyboard: {}, weight: {}, nav: [] }
const ok = (c, m) => {
  out.checks++
  if (!c) out.fails.push(m)
}

const ROUTES = [
  '/',
  '/shop',
  '/shop?for=men',
  '/collections',
  '/collections/night',
  '/innovation',
  '/our-story',
  '/product/aerform-01-chalk',
  '/product/aerform-01-electric',
  '/no-such-page',
]

// Budgets (KB over the wire, cold cache), per page. Set in Phase 6.5 after measuring every page (desktop DPR 1,
// phone DPR 3), at roughly 10-20% above the heaviest measurement, so growth is caught; see docs/phase6-5/report.md.
// js and css: on load (including the idle preloading of other pages' chunks). images: after scrolling to the end.
// model: the GLB. total: everything after scrolling to the end.
const BUDGET = {
  default: { js: 200, css: 20, images: 1200, model: 0, total: 1500 },
  '/': { js: 500, css: 20, images: 1450, model: 1300, total: 3400 },
  '/innovation': { js: 500, css: 20, images: 700, model: 1300, total: 2600 },
  '/product': { js: 500, css: 20, images: 600, model: 1300, total: 2500 },
}
const budgetFor = (r) => BUDGET[r] || (r.startsWith('/product/') ? BUDGET['/product'] : BUDGET.default)

async function open(w, h, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: opt.dpr || 1, isMobile: !!opt.touch, hasTouch: !!opt.touch, reducedMotion: opt.reducedMotion || 'no-preference' })
  const p = await ctx.newPage()
  p.errors = []
  p.failed = []
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()))
  p.on('pageerror', (e) => p.errors.push(String(e)))
  p.on('requestfailed', (r) => !/net::ERR_ABORTED/.test(r.failure()?.errorText || '') && p.failed.push(`${r.url()} ${r.failure()?.errorText}`))
  p.on('response', (r) => r.status() >= 400 && p.failed.push(`${r.status()} ${r.url()}`))
  p.close2 = () => ctx.close()
  return p
}

// ---------- 1. Keyboard ----------
async function keyboard(route) {
  const p = await open(1440, 900)
  await p.goto(origin + route, { waitUntil: 'networkidle' })
  await sleep(800)
  // Tabbable elements in main, in document order (positive tabindex is not used on the site).
  const want = await p.evaluate(() => {
    const sel = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    let i = 0
    return [...document.querySelectorAll(`main :is(${sel})`)]
      .filter((e) => e.tabIndex >= 0 && e.getClientRects().length && !e.closest('[inert]') && getComputedStyle(e).visibility !== 'hidden')
      .filter((e) => !(e.type === 'radio' && !e.checked && document.querySelector(`input[type=radio][name="${e.name}"]:checked`)))
      .map((e) => (e.dataset.kbId = String(i++)))
  })
  const seen = []
  const noOutline = []
  let wrapped = false
  for (let n = 0; n < 700; n++) {
    await p.keyboard.press('Tab')
    const f = await p.evaluate(() => {
      const a = document.activeElement
      if (!a || a === document.body) return { body: true }
      const cs = getComputedStyle(a)
      return {
        id: a.dataset.kbId ?? null,
        main: !!a.closest('main'),
        skip: a.classList.contains('skip-link') || a.getAttribute('href') === '#main',
        label: (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().replace(/\s+/g, ' ').slice(0, 40),
        outline: (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none',
      }
    })
    if (n > 0 && (f.body || f.skip)) {
      wrapped = true
      break
    }
    if (f.id !== null && f.id !== undefined) seen.push(+f.id)
    if (!f.outline && !f.body) noOutline.push(f.label)
  }
  // A staggered group of eight takes about 1.6 s to finish revealing (homepage anatomy steps).
  await sleep(2500)
  const after = await p.evaluate(() =>
    [...document.querySelectorAll('main [data-kb-id]')]
      .map((e) => {
        let op = 1
        let hidden = false
        for (let n = e; n && n !== document.body; n = n.parentElement) {
          const cs = getComputedStyle(n)
          // Only the scroll reveal's own hiding counts: some controls rest at reduced opacity by design
          // (inactive filter links 0.6, viewer controls ~0.7, a disabled zoom 0.25).
          if (n.hasAttribute('data-reveal')) op *= +cs.opacity
          if (cs.visibility === 'hidden') hidden = true
        }
        return { id: e.dataset.kbId, op, hidden, label: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30) }
      })
      .filter((e) => e.op < 0.99 || e.hidden),
  )
  const missing = want.filter((id) => !seen.includes(+id))
  const unique = [...new Set(seen)]
  const inOrder = unique.every((v, i) => i === 0 || v > unique[i - 1])
  out.keyboard[route] = { tabbableInMain: want.length, reached: unique.length, wrapped, missing: missing.length, noOutline: [...new Set(noOutline)], invisibleAfter: after.length }
  ok(wrapped, `keyboard ${route}: focus never wrapped in 700 presses`)
  ok(!missing.length, `keyboard ${route}: ${missing.length} of ${want.length} main elements never focused`)
  ok(inOrder, `keyboard ${route}: Tab order differs from document order`)
  ok(!noOutline.length, `keyboard ${route}: focused without a visible outline: ${[...new Set(noOutline)].slice(0, 5).join(' | ')}`)
  ok(!after.length, `keyboard ${route}: focusable elements still invisible after Tab: ${after.slice(0, 4).map((e) => e.label).join(' | ')}`)
  ok(!p.errors.length, `keyboard ${route}: console errors ${p.errors.join(' | ')}`)
  await p.close2()
}

// ---------- 2. Weight and errors ----------
const kind = (type, url) =>
  /\.glb(\?|$)/.test(url) || /\/models\//.test(url) ? 'model' : type === 'Script' ? 'js' : type === 'Stylesheet' ? 'css' : type === 'Image' ? 'images' : type === 'Font' ? 'fonts' : 'other'

async function weight(route, label, w, h, opt) {
  const p = await open(w, h, opt)
  const cdp = await p.context().newCDPSession(p)
  await cdp.send('Network.enable')
  // A fresh context is a cold cache. The cache stays on: with it disabled, the 3D pages' two requests for the
  // model (the second normally served from cache, 0 bytes) would count twice.
  const reqs = new Map()
  const sums = { js: 0, css: 0, images: 0, fonts: 0, model: 0, other: 0 }
  cdp.on('Network.responseReceived', (e) => reqs.set(e.requestId, kind(e.type, e.response.url)))
  cdp.on('Network.loadingFinished', (e) => {
    const k = reqs.get(e.requestId)
    if (k) sums[k] += e.encodedDataLength
  })
  const t0 = Date.now()
  await p.goto(origin + route, { waitUntil: 'load' })
  const loadMs = Date.now() - t0
  await p.waitForLoadState('networkidle')
  const onLoad = { ...sums }
  await p.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 400) {
      scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 90))
    }
  })
  await p.waitForLoadState('networkidle')
  await sleep(800)
  const kb = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +(v / 1024).toFixed(1)]))
  const all = { ...sums }
  const total = Object.values(all).reduce((a, v) => a + v, 0)
  const r = { loadMs, onLoad: kb(onLoad), afterScroll: kb(all), totalKB: +(total / 1024).toFixed(1) }
  out.weight[`${route} ${label}`] = r
  const bud = budgetFor(route.split('?')[0])
  ok(r.onLoad.js <= bud.js, `weight ${route} ${label}: JS ${r.onLoad.js} KB > ${bud.js}`)
  ok(r.onLoad.css <= bud.css, `weight ${route} ${label}: CSS ${r.onLoad.css} KB > ${bud.css}`)
  ok(r.afterScroll.images <= bud.images, `weight ${route} ${label}: images ${r.afterScroll.images} KB > ${bud.images}`)
  ok(r.afterScroll.model <= bud.model, `weight ${route} ${label}: model ${r.afterScroll.model} KB > ${bud.model}`)
  ok(r.totalKB <= bud.total, `weight ${route} ${label}: total ${r.totalKB} KB > ${bud.total}`)
  ok(!p.errors.length, `${route} ${label}: console errors ${p.errors.join(' | ')}`)
  ok(!p.failed.length, `${route} ${label}: failed requests ${p.failed.join(' | ')}`)
  await p.close2()
}

// ---------- 3. Header navigation by click ----------
async function nav() {
  const p = await open(1440, 900)
  await p.goto(origin + '/?3d=0', { waitUntil: 'networkidle' })
  for (const [text, path, h1] of [
    ['Collections', '/collections', /three collections/i],
    ['Innovation', '/innovation', /a study in form/i],
    ['Our Story', '/our-story', /air,\s*given form/i],
    ['Shop all', '/shop', /all editions/i],
  ]) {
    await p.locator('header nav a', { hasText: text }).first().click()
    await p.waitForURL((u) => u.pathname === path, { timeout: 8000 }).catch(() => {})
    await p.waitForFunction((re) => new RegExp(re, 'i').test(document.querySelector('main h1')?.innerText.replace(/\s+/g, ' ') || ''), h1.source, { timeout: 8000 }).catch(() => {})
    const got = await p.evaluate(() => ({ path: location.pathname, h1: document.querySelector('main h1')?.innerText.replace(/\s+/g, ' ').trim() }))
    out.nav.push({ text, ...got })
    ok(got.path === path && h1.test(got.h1 || ''), `nav click ${text}: ${JSON.stringify(got)}`)
  }
  ok(!p.errors.length, `nav: console errors ${p.errors.join(' | ')}`)
  await p.close2()
}

for (const r of ROUTES) await keyboard(r)
for (const r of ROUTES) {
  await weight(r, 'desktop', 1440, 900, {})
  await weight(r, 'phone', 390, 844, { dpr: 3, touch: true })
}
await nav()

fs.writeFileSync(`${outDir}/qa-site.json`, JSON.stringify(out, null, 1))
console.log(JSON.stringify({ checks: out.checks, fails: out.fails }, null, 1))
await b.close()
process.exit(out.fails.length ? 1 : 0)
