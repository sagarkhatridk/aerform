// QA for the Phase 6.2–6.4 pages: Collections, Innovation, Our Story.
//   node scripts/qa-pages.mjs <origin> <shotsDir> [gpu] [pages=collections,innovation,story]
// Per page, at 1440, 1024, 768 (touch), 390 (touch) and 844×390 (touch, landscape):
//   - no horizontal overflow, no broken or unlabelled images, no console errors, no failed requests;
//   - one h1 and no skipped heading levels; the header's tone matches the section under it;
//   - with motion: after scrolling through, every revealed element is fully visible;
//   - with reduced motion: nothing is hidden;
//   - interactive elements in <main> are at least 44 px tall (inline links in running text excepted);
//   - a full-page screenshot (<page>-<size>.png).
// Then each page's own checks (content from the data, links, deep links, 3D steps). Exits 1 on any failure.
// Desktop Chromium with phones emulated: behaviour and layout, not real-device performance.
import { chromium } from 'playwright'
import fs from 'fs'
import { PRODUCTS, COLLECTIONS } from '../src/data/products.js'

const origin = (process.argv[2] || 'http://localhost:5201').replace(/\/$/, '')
const shots = process.argv[3] || 'docs/phase6-5/shots'
const gpu = process.argv[4] === 'gpu'
const only = (process.argv[5] || 'collections,innovation,story').split(',')
fs.mkdirSync(shots, { recursive: true })
const b = await chromium.launch({ args: gpu ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const out = { origin, gpu, checks: 0, fails: [], notes: {}, sizes: {} }
const ok = (cond, msg) => {
  out.checks++
  if (!cond) out.fails.push(msg)
  return cond
}
const SIZES = [
  ['desktop', 1440, 900, false],
  ['laptop', 1024, 768, false],
  ['tablet', 768, 1024, true],
  ['phone', 390, 844, true],
  ['phone-landscape', 844, 390, true],
]

async function open(w, h, { touch = false, reducedMotion = 'no-preference' } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: touch && w < 1000, hasTouch: touch, reducedMotion })
  const p = await ctx.newPage()
  p.errors = []
  p.failed = []
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()))
  p.on('pageerror', (e) => p.errors.push(String(e)))
  p.on('requestfailed', (r) => p.failed.push(`${r.url()} ${r.failure()?.errorText}`))
  p.on('response', (r) => r.status() >= 400 && p.failed.push(`${r.url()} ${r.status()}`))
  p.close2 = () => ctx.close()
  return p
}
async function go(p, path) {
  await p.goto(origin + path, { waitUntil: 'load' })
  await p.waitForSelector('main#main h1')
  await sleep(400)
}
// Scroll the whole page in steps (plays reveals, loads lazy images), then wait for every image.
async function scrollThrough(p, step = 350, pause = 70) {
  await p.evaluate(async ([step, pause]) => {
    for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
      scrollTo(0, y)
      await new Promise((r) => setTimeout(r, pause))
    }
    await Promise.all([...document.images].filter((i) => i.loading !== 'lazy' || i.getBoundingClientRect().width).map((i) => (i.complete ? 0 : new Promise((r) => ((i.onload = i.onerror = r), setTimeout(r, 6000))))))
  }, [step, pause])
  await sleep(1300) // the last reveals finish (1 s tweens)
}
const generic = (p) =>
  p.evaluate(() => {
    const main = document.querySelector('main#main')
    const vis = (el) => {
      const r = el.getBoundingClientRect()
      return r.width > 0 && r.height > 0
    }
    const imgs = [...main.querySelectorAll('img')]
    const heads = [...main.querySelectorAll('h1,h2,h3,h4')].map((h) => +h.tagName[1])
    let skip = null
    for (let i = 1; i < heads.length; i++) if (heads[i] > heads[i - 1] + 1) skip = `h${heads[i - 1]}→h${heads[i]}`
    // Hidden by a reveal: opacity < 1 or visibility hidden on the element or an ancestor inside main.
    const hidden = [...main.querySelectorAll('[data-reveal]')].filter((el) => {
      for (let e = el; e && e !== main; e = e.parentElement) {
        const cs = getComputedStyle(e)
        if (cs.visibility === 'hidden' || +cs.opacity < 0.99) return true
        if (cs.clipPath && cs.clipPath !== 'none' && !/inset\(0(px|%)? 0(px|%)? 0(px|%)? 0(px|%)?\)/.test(cs.clipPath)) return true
      }
      return false
    })
    const small = [...main.querySelectorAll('a[href], button, select, [role=button]')]
      .filter((e) => vis(e) && !e.closest('p, li p, figcaption') && getComputedStyle(e).display !== 'inline')
      .map((e) => ({ t: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30), h: Math.round(e.getBoundingClientRect().height) }))
      .filter((e) => e.h < 44)
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      h1: main.querySelectorAll('h1').length,
      skip,
      broken: imgs.filter((i) => i.complete && i.naturalWidth === 0 && vis(i)).map((i) => i.currentSrc || i.src),
      noAlt: imgs.filter((i) => !i.hasAttribute('alt')).map((i) => i.src),
      hidden: hidden.map((e) => (e.textContent || e.tagName).trim().slice(0, 40) || e.outerHTML.slice(0, 60)),
      small,
    }
  })
// The header's tone against the tone of the section under it, at several scroll positions.
const toneCheck = (p) =>
  p.evaluate(async () => {
    const header = document.querySelector('header[data-tone]')
    const bad = []
    const H = document.documentElement.scrollHeight
    for (let y = 0; y < H - innerHeight; y += Math.round(innerHeight * 0.7)) {
      scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 120))
      // The same point the header itself samples: just below its bottom edge.
      const under = document.elementFromPoint(innerWidth / 2, header.getBoundingClientRect().bottom + 2)
      const want = under?.closest('[data-tone]')?.getAttribute('data-tone') || 'light'
      if (header.dataset.tone !== want) bad.push(`${y}:${header.dataset.tone}≠${want}`)
    }
    scrollTo(0, 0)
    return bad
  })

async function genericPage(key, path) {
  for (const [name, w, h, touch] of SIZES) {
    const p = await open(w, h, { touch })
    await go(p, path)
    await scrollThrough(p)
    const g = await generic(p)
    const tag = `${key} ${name}`
    ok(g.overflow <= 0, `${tag}: horizontal overflow ${g.overflow}px`)
    ok(g.h1 === 1, `${tag}: ${g.h1} h1 elements`)
    ok(!g.skip, `${tag}: heading level skipped (${g.skip})`)
    ok(!g.broken.length, `${tag}: broken images ${g.broken.join(', ')}`)
    ok(!g.noAlt.length, `${tag}: images without alt ${g.noAlt.join(', ')}`)
    ok(!g.hidden.length, `${tag}: still hidden after scrolling through: ${g.hidden.slice(0, 4).join(' | ')}`)
    ok(!g.small.length, `${tag}: targets under 44 px: ${JSON.stringify(g.small.slice(0, 5))}`)
    const tone = await toneCheck(p)
    ok(!tone.length, `${tag}: header tone mismatch ${tone.join(', ')}`)
    await p.evaluate(() => scrollTo(0, 0))
    await sleep(300)
    await p.screenshot({ path: `${shots}/${key}-${name}.png`, fullPage: true })
    ok(!p.errors.length, `${tag}: console errors ${p.errors.join(' | ')}`)
    ok(!p.failed.length, `${tag}: failed requests ${p.failed.join(' | ')}`)
    out.sizes[tag] = { height: await p.evaluate(() => document.documentElement.scrollHeight) }
    await p.close2()
  }
  // Reduced motion: nothing hidden without scrolling at all, at desktop and phone.
  for (const [name, w, h, touch] of [SIZES[0], SIZES[3]]) {
    const p = await open(w, h, { touch, reducedMotion: 'reduce' })
    await go(p, path)
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await sleep(500)
    const g = await generic(p)
    ok(!g.hidden.length, `${key} ${name} reduced motion: hidden ${g.hidden.slice(0, 3).join(' | ')}`)
    ok(!p.errors.length, `${key} ${name} reduced motion: console errors ${p.errors.join(' | ')}`)
    await p.close2()
  }
}

// ---------------- Collections (6.2) ----------------
async function collections() {
  await genericPage('collections', '/collections')
  const p = await open(1440, 900)
  await go(p, '/collections')
  await scrollThrough(p)
  const d = await p.evaluate(() => ({
    title: document.title,
    h1: document.querySelector('main h1').innerText.replace(/\s+/g, ' ').trim(),
    bands: [...document.querySelectorAll('section[data-collection]')].map((s) => ({
      slug: s.dataset.collection,
      id: s.id,
      tone: s.dataset.tone,
      title: s.querySelector('h2')?.textContent.trim(),
      tiles: [...s.querySelectorAll('article a[href^="/product/"]')].map((a) => a.getAttribute('href').replace('/product/aerform-01-', '')),
      lead: s.querySelector('[data-collection-lead]')?.dataset.collectionLead,
      plates: [...s.querySelectorAll('figure[data-plate]')].map((f) => ({ kind: f.dataset.plate, caption: f.querySelector('figcaption').textContent.replace(/\s+/g, ' ').trim() })),
      ground: getComputedStyle(s).backgroundColor,
      tileBgs: [...s.querySelectorAll('article .studio-sweep')].map((e) => getComputedStyle(e).getPropertyValue('--bg').trim()),
      text: s.textContent,
    })),
    compare: [...document.querySelectorAll('[data-compare] ul a[href^="/product/"]')].map((a) => ({ href: a.getAttribute('href'), text: a.textContent.replace(/\s+/g, ' ').trim() })),
    actions: [...document.querySelectorAll('[data-compare] a')].filter((a) => !a.closest('ul')).map((a) => a.getAttribute('href')),
    jump: [...document.querySelectorAll('nav[aria-label="Collections on this page"] a')].map((a) => a.getAttribute('href')),
    headerCur: [...document.querySelectorAll('header nav a[aria-current=page]')].map((e) => e.textContent.trim()),
    body: document.querySelector('main').textContent,
  }))
  ok(d.h1.toLowerCase() === 'three collections. six editions.', `collections: h1 "${d.h1}"`)
  ok(d.title === 'Collections | AERFORM', `collections: title "${d.title}"`)
  ok(JSON.stringify(d.headerCur) === '["Collections"]', `collections: header current ${d.headerCur}`)
  ok(JSON.stringify(d.jump) === JSON.stringify(COLLECTIONS.map((c) => `/collections/${c.slug}`)), `collections: jump links ${d.jump}`)
  ok(d.bands.map((x) => x.slug).join() === 'studio,night,terrain', `collections: bands ${d.bands.map((x) => x.slug)}`)
  for (const band of d.bands) {
    const want = PRODUCTS.filter((x) => x.collection === band.slug).map((x) => x.colourway)
    ok(JSON.stringify(band.tiles) === JSON.stringify(want), `collections ${band.slug}: tiles ${band.tiles} ≠ ${want}`)
    ok(want.includes(band.lead), `collections ${band.slug}: lead render ${band.lead} not one of its editions`)
    ok(band.plates.filter((x) => x.kind === 'photo').length === 1 && band.plates.find((x) => x.kind === 'photo').caption.includes('Photo, '), `collections ${band.slug}: photo plate/credit ${JSON.stringify(band.plates)}`)
    ok(band.plates.filter((x) => x.kind === 'render').every((x) => x.caption.endsWith('Render')), `collections ${band.slug}: render plate label ${JSON.stringify(band.plates)}`)
    // No edition tile on its own colour (the Graphite-on-graphite case).
    const rgb = (hex) => `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`
    ok(band.tileBgs.length === 2 && band.tileBgs.every((bg) => rgb(bg) !== band.ground), `collections ${band.slug}: a tile sits on its own colour (${band.ground} vs ${band.tileBgs})`)
    // The one-liners still await approval: none may appear.
    const line = COLLECTIONS.find((c) => c.slug === band.slug).line
    ok(!band.text.includes(line), `collections ${band.slug}: unapproved one-liner shown`)
  }
  ok(d.bands.find((x) => x.slug === 'night').tone === 'dark', 'collections: Night band is not dark')
  ok(d.compare.length === 6, `collections: compare has ${d.compare.length} editions`)
  PRODUCTS.forEach((x, i) => {
    const c = d.compare[i]
    ok(c && c.href === `/product/${x.slug}` && c.text.includes(x.cw.code) && c.text.includes(x.cw.name) && c.text.includes(`€${x.price}`), `collections compare ${i}: ${JSON.stringify(c)}`)
  })
  ok(d.body.includes('Prices are illustrative'), 'collections: illustrative-price note missing')
  ok(JSON.stringify(d.actions) === '["/shop","/studio/aerform-01-chalk"]', `collections: actions ${d.actions}`)
  await p.close2()

  // Deep links: direct visit and refresh land at the band, at desktop and phone; in-page links too.
  for (const [w, h, touch] of [[1440, 900, false], [390, 844, true]]) {
    for (const c of COLLECTIONS) {
      const q = await open(w, h, { touch })
      await go(q, `/collections/${c.slug}`)
      await sleep(400)
      const at = () => q.evaluate((id) => Math.round(document.getElementById(id).getBoundingClientRect().top), `collection-${c.slug}`)
      const a1 = await at()
      await q.reload({ waitUntil: 'load' })
      await q.waitForSelector('main#main h1')
      await sleep(800)
      const a2 = await at()
      const t = await q.evaluate(() => document.title)
      ok(Math.abs(a1 - 68) <= 2 && Math.abs(a2 - 68) <= 2, `collections /${c.slug} @${w}: band top ${a1} / after refresh ${a2} (want 68)`)
      ok(t === `${c.name} collection | AERFORM`, `collections /${c.slug}: title ${t}`)
      ok(await q.evaluate((s) => document.querySelector(`nav[aria-label="Collections on this page"] a[href="/collections/${s}"]`).getAttribute('aria-current') === 'location', c.slug), `collections /${c.slug}: jump link not marked current`)
      ok(!q.errors.length, `collections /${c.slug}: console errors ${q.errors}`)
      await q.close2()
    }
  }
  {
    const q = await open(1440, 900)
    await go(q, '/collections')
    await q.click('nav[aria-label="Collections on this page"] a[href="/collections/terrain"]')
    await sleep(900)
    const top = await q.evaluate(() => Math.round(document.getElementById('collection-terrain').getBoundingClientRect().top))
    ok(Math.abs(top - 68) <= 2 && (await q.evaluate(() => location.pathname)) === '/collections/terrain', `collections: in-page link to Terrain lands at ${top}`)
    await go(q, '/collections/nope')
    ok(/not found|404/i.test(await q.evaluate(() => document.querySelector('main').textContent)), 'collections: unknown slug is not a 404')
    // Keyboard: tab from the h1 area reaches the jump links, then the first tile.
    await go(q, '/collections')
    await q.focus('nav[aria-label="Collections on this page"] a')
    await q.keyboard.press('Tab')
    ok((await q.evaluate(() => document.activeElement.getAttribute('href'))) === '/collections/night', 'collections: Tab order in jump links')
    await q.close2()
  }
}

// ---------------- Innovation (6.3) ----------------
const STEP_SPEC = [
  ['upper', ['tongue', 'upper'], null, 'graphite'],
  ['panels', ['accents'], 'side', 'graphite'],
  ['lacing', ['laces', 'tongueTrim'], 'hero', 'graphite'],
  ['eyelets', ['eyelets'], 'hero', 'graphite'],
  ['heel', ['heelCounter', 'heelTab'], 'heel', 'graphite'],
  ['midsole', ['midsole'], 'side', 'graphite'],
  ['outsole', ['outsole'], 'soleMacro', 'silver'],
]
const centreStep = (p, i) =>
  p.evaluate((i) => {
    const el = document.querySelector(`[data-step="${i}"]`)
    const r = el.getBoundingClientRect()
    scrollBy(0, r.top + r.height / 2 - innerHeight / 2)
  }, i)
const live3d = (p) => p.waitForFunction(() => document.querySelector('[data-viewer-state]')?.dataset.viewerState === 'live' && window.__aerformProduct, null, { timeout: 40000 })

async function innovation() {
  await genericPage('innovation', '/innovation')
  for (const [w, h, touch, label] of [[1440, 900, false, 'desktop'], [390, 844, true, 'phone']]) {
    const p = await open(w, h, { touch })
    await go(p, '/innovation')
    await live3d(p)
    const t = await p.evaluate(() => ({ h1: document.querySelector('main h1').innerText.toLowerCase(), title: document.title, canvases: document.querySelectorAll('canvas').length, view: window.__aerformProduct.ctl.inspect().view }))
    ok(t.h1 === 'a study in form.', `innovation: h1 ${t.h1}`)
    ok(t.title === 'Innovation | AERFORM', `innovation: title ${t.title}`)
    ok(t.canvases === 1, `innovation ${label}: ${t.canvases} canvases`)
    ok(t.view.autoTurn === 0, `innovation ${label}: auto-turn is on at start`)
    const cams = []
    for (let i = 0; i < STEP_SPEC.length; i++) {
      const [id, parts, shot, cw] = STEP_SPEC[i]
      await centreStep(p, i)
      await sleep(2200) // camera 0.9 s, colour change 1.1 s, highlight 0.45 s
      const st = await p.evaluate(() => {
        const ins = window.__aerformProduct.ctl.inspect()
        return {
          cur: document.querySelector('[aria-current=step]')?.dataset.stepId,
          lit: Object.entries(ins.parts).filter(([, v]) => v.dim < 0.02).map(([k]) => k).sort(),
          dimmed: Object.entries(ins.parts).filter(([, v]) => v.dim > 0.98).length,
          key: ins.key,
          zoom: ins.view.zoom,
          caption: document.querySelector('[data-step-caption]').textContent,
          pinned: Math.round(document.querySelector('[data-innovation-viewer]').getBoundingClientRect().top),
        }
      })
      ok(st.cur === id, `innovation ${label} step ${i + 1}: current ${st.cur}`)
      ok(JSON.stringify(st.lit) === JSON.stringify([...parts].sort()), `innovation ${label} ${id}: lit ${st.lit} ≠ ${parts}`)
      ok(st.dimmed === 11 - parts.length, `innovation ${label} ${id}: ${st.dimmed} parts faded, want ${11 - parts.length}`)
      ok(st.key === cw, `innovation ${label} ${id}: edition ${st.key}, want ${cw}`)
      ok(st.caption.includes(id === 'panels' ? 'Side panels' : id[0].toUpperCase() + id.slice(1)), `innovation ${label} ${id}: caption "${st.caption}"`)
      // Step 1 sits level with the viewer's own place in the page; from step 2 on, the viewer is pinned.
      if (i > 0) ok(st.pinned <= (w >= 1024 ? 100 : 70) && st.pinned >= 60, `innovation ${label} ${id}: viewer not pinned (top ${st.pinned})`)
      // The camera is the step's shot: compare with the controller placing that shot directly.
      const ref = await p.evaluate((shot) => {
        const ctl = window.__aerformProduct.ctl
        const before = (({ px, py, pz, lx, ly, lz, fov }) => ({ px, py, pz, lx, ly, lz, fov }))(ctl.inspect().view.cam)
        ctl.setShot(shot ?? ctl.inspect().view.home, { duration: 0 })
        const want = (({ px, py, pz, lx, ly, lz, fov }) => ({ px, py, pz, lx, ly, lz, fov }))(ctl.inspect().view.cam)
        return { before, want }
      }, shot)
      const d = Math.max(...Object.keys(ref.want).flatMap((k) => (Array.isArray(ref.want[k]) ? ref.want[k].map((v, j) => Math.abs(v - ref.before[k][j])) : [Math.abs(ref.want[k] - ref.before[k])])))
      ok(d < 1e-3, `innovation ${label} ${id}: camera is not the ${shot ?? 'home'} shot (max diff ${d.toFixed(4)})`)
      cams.push(JSON.stringify(ref.want))
    }
    ok(cams[1] === cams[5] && cams[2] === cams[3] && cams[0] !== cams[1] && cams[4] !== cams[1], `innovation ${label}: shots not as specified`)
    // Off screen: no frames drawn.
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    await sleep(600)
    const f0 = await p.evaluate(() => window.__aerformProduct.stats().frames)
    await sleep(2000)
    const f1 = await p.evaluate(() => window.__aerformProduct.stats().frames)
    ok(f1 - f0 === 0, `innovation ${label}: ${f1 - f0} frames drawn off screen in 2 s`)
    ok(!p.errors.length, `innovation ${label}: console errors ${p.errors}`)
    await p.close2()
  }
  // Reduced motion: a step's camera is in place at once.
  {
    const p = await open(1440, 900, { reducedMotion: 'reduce' })
    await go(p, '/innovation')
    await live3d(p)
    await centreStep(p, 4)
    await sleep(250)
    const st = await p.evaluate(() => {
      const ctl = window.__aerformProduct.ctl
      const now = (({ px, py, pz, lx, ly, lz, fov }) => ({ px, py, pz, lx, ly, lz, fov }))(ctl.inspect().view.cam)
      ctl.setShot('heel', { duration: 0 })
      return { now, want: (({ px, py, pz, lx, ly, lz, fov }) => ({ px, py, pz, lx, ly, lz, fov }))(ctl.inspect().view.cam), auto: ctl.inspect().view.autoTurn, cur: document.querySelector('[aria-current=step]')?.dataset.stepId }
    })
    ok(st.cur === 'heel' && JSON.stringify(st.now) === JSON.stringify(st.want), `innovation reduced motion: camera not instant (${JSON.stringify(st)})`)
    ok(st.auto === 0, 'innovation reduced motion: auto-turn on')
    await p.close2()
  }
  // Without WebGL (?3d=0): the still render, the steps as plain text, no errors.
  {
    const p = await open(1440, 900)
    await go(p, '/innovation?3d=0')
    await sleep(800)
    const st = await p.evaluate(() => ({ state: document.querySelector('[data-viewer-state]')?.dataset.viewerState, canvases: document.querySelectorAll('canvas').length, steps: [...document.querySelectorAll('[data-step] h3')].map((h) => h.textContent), still: document.querySelector('[data-viewer-state] img')?.complete }))
    ok(st.state === 'still' && st.canvases === 0 && st.steps.length === 7 && st.still, `innovation ?3d=0: ${JSON.stringify(st)}`)
    ok(!p.errors.length, `innovation ?3d=0: console errors ${p.errors}`)
    await p.close2()
  }
  // Content: finishes from the Studio data; close-up markers; the model credit; links on.
  {
    const p = await open(1440, 900)
    await go(p, '/innovation?3d=0')
    await scrollThrough(p)
    const c = await p.evaluate(() => ({
      families: [...document.querySelectorAll('[data-finish-family]')].map((a) => ({ id: a.dataset.finishFamily, rows: [...a.querySelectorAll('[data-finish-use]')].map((r) => r.textContent.replace(/\s+/g, ' ').trim()) })),
      markers: [...document.querySelectorAll('[data-marker]')].map((m) => m.dataset.marker),
      credit: document.querySelector('[data-credit]')?.textContent,
      creditLinks: [...document.querySelectorAll('[data-credit] a')].map((a) => a.href),
      links: [...document.querySelectorAll('main a')].map((a) => a.getAttribute('href')),
      text: document.querySelector('main').textContent,
    }))
    const { OPTIONS, finishOf } = await import('../src/data/customise.js')
    const fam = { Matte: 'Matte', Satin: 'Satin', Gloss: 'Gloss', Lustre: 'Lustre', Metal: 'Metal', 'Satin metal': 'Metal', 'Mirror metal': 'Metal' }
    for (const f of c.families) {
      const want = Object.entries(OPTIONS).filter(([, opts]) => opts.some((o) => fam[o.finish] === f.id)).length
      ok(f.rows.length === want, `innovation finishes ${f.id}: ${f.rows.length} parts, data says ${want}`)
    }
    ok(c.families.map((f) => f.id).join() === 'Matte,Satin,Gloss,Lustre,Metal', `innovation: finishes ${c.families.map((f) => f.id)}`)
    ok(typeof finishOf === 'function', 'customise.finishOf missing')
    ok(JSON.stringify(c.markers) === JSON.stringify(['heel', 'laces', 'eyelets', 'midsole', 'outsole']), `innovation: markers ${c.markers}`)
    ok(c.credit?.includes('© 2021 Shopify, CC BY 4.0') && c.creditLinks.length === 2 && c.creditLinks[0].includes('creativecommons.org/licenses/by/4.0'), `innovation: model credit ${c.credit} ${c.creditLinks}`)
    ok(c.links.includes('/studio/aerform-01-chalk') && c.links.includes('/collections'), `innovation: links on ${c.links}`)
    for (const bad of [/exploded/i.test(c.text) && !/No exploded view/.test(c.text), /engineered|patent|durab|breathab|cushion|performance/i.test(c.text)]) ok(!bad, 'innovation: unsupported claim wording found')
    await p.close2()
  }
}

// ---------------- Our Story (6.4) ----------------
async function story() {
  await genericPage('story', '/our-story')
  const { PHOTOS } = await import('../src/data/photos.js')
  const phil = fs.readFileSync('src/components/home/Philosophy.jsx', 'utf8')
  const homePrinciples = [...phil.matchAll(/\['(\w+)', '([^']+)'\]/g)].map((m) => [m[1], m[2]])
  const p = await open(1440, 900)
  await go(p, '/our-story')
  await scrollThrough(p)
  const d = await p.evaluate(() => ({
    title: document.title,
    h1: document.querySelector('main h1').innerText.replace(/\s+/g, ' ').trim().toLowerCase(),
    headerCur: [...document.querySelectorAll('header nav a[aria-current=page]')].map((e) => e.textContent.trim()),
    sections: [...document.querySelectorAll('main section')].map((s) => s.querySelector('h2')?.textContent.trim()).filter(Boolean),
    principles: [...document.querySelectorAll('[data-principle]')].map((li) => ({ t: li.dataset.principle, h: li.querySelector('h3').textContent, d: li.querySelectorAll('p')[1].textContent, plate: li.querySelector('figure[data-plate]')?.dataset.plate })),
    editions: [...document.querySelectorAll('ul[aria-label="The six editions"] a')].map((a) => ({ href: a.getAttribute('href'), text: a.textContent.replace(/\s+/g, ' ').trim() })),
    moods: [...document.querySelectorAll('[aria-labelledby=moods-title] figure[data-plate]')].map((f) => ({ kind: f.dataset.plate, cap: f.querySelector('figcaption').textContent.replace(/\s+/g, ' ').trim() })),
    concept: document.querySelector('[data-concept]')?.textContent,
    creditLinks: [...document.querySelectorAll('[data-concept] [data-credit] a')].map((a) => a.href),
    links: [...document.querySelectorAll('main a')].map((a) => a.getAttribute('href')),
    text: document.querySelector('main').innerText,
  }))
  ok(d.title === 'Our story | AERFORM', `story: title ${d.title}`)
  ok(d.h1 === 'air, given form.', `story: h1 ${d.h1}`)
  ok(JSON.stringify(d.headerCur) === '["Our Story"]', `story: header current ${d.headerCur}`)
  ok(JSON.stringify(d.sections) === JSON.stringify(['Form before decoration.', 'Four principles.', 'One shape, six editions.', 'Three moods.', 'Plainly put.']), `story: sections ${d.sections}`)
  // Principles: the homepage's four, same names, order and wording, each with a render.
  ok(homePrinciples.length === 4, `story: parsed ${homePrinciples.length} homepage principles`)
  homePrinciples.forEach(([t, txt], i) => ok(d.principles[i]?.h === t && d.principles[i]?.d === txt && d.principles[i]?.plate === 'render', `story principle ${i + 1}: ${JSON.stringify(d.principles[i])} vs ${t}`))
  // Editions: all six, in data order, each to its product page, with its code.
  ok(d.editions.length === PRODUCTS.length, `story: ${d.editions.length} editions`)
  PRODUCTS.forEach((pr, i) => ok(d.editions[i]?.href === `/product/${pr.slug}` && d.editions[i].text.includes(pr.cw.code) && d.editions[i].text.includes(pr.cw.name), `story edition ${i + 1}: ${JSON.stringify(d.editions[i])}`))
  // Moods: photos credited to their photographers from PHOTOS, renders labelled as renders.
  ok(d.moods.length === 5, `story: ${d.moods.length} mood plates`)
  for (const m of d.moods) {
    if (m.kind === 'photo') ok(Object.values(PHOTOS).some((ph) => m.cap.includes(ph.caption) && m.cap.includes(`Photo, ${ph.by}`)), `story mood photo caption ${m.cap}`)
    else ok(/Render$/.test(m.cap), `story mood render caption ${m.cap}`)
  }
  ok(d.moods.filter((m) => m.kind === 'photo').length === 3, 'story: 3 mood photographs')
  // About this concept: the plain statements, the credit and its links.
  for (const s of ['concept brand created by ActoElevate', 'no founders, no factory and no history', 'prices are illustrative', 'credited prototype', '© 2021 Shopify, CC BY 4.0']) ok(d.concept?.toLowerCase().includes(s.toLowerCase()), `story concept: missing "${s}"`)
  ok(d.creditLinks.length === 2 && d.creditLinks[0].includes('creativecommons.org/licenses/by/4.0') && d.creditLinks[1].includes('github.com/KhronosGroup'), `story: credit links ${d.creditLinks}`)
  ok(d.links.includes('/shop') && d.links.includes('/collections'), `story: links ${d.links}`)
  // No company history: no years (except the model's © 2021), no founding, no awards or invented numbers.
  const years = (d.text.match(/\b(19|20)\d{2}\b/g) || []).filter((y) => !/© 2021 Shopify/.test(d.text) || y !== '2021')
  ok(!years.length, `story: years in copy ${years}`)
  ok(!/founded|since \d|our founder|heritage|award|engineered|patent|cushion|durab|breathab|performance/i.test(d.text.replace(/no founders/i, '')), 'story: unsupported or history wording found')
  ok(!p.errors.length && !p.failed.length, `story: errors ${p.errors} ${p.failed}`)
  await p.close2()
  // Keyboard: Tab from the top reaches the skip link, the header, then the first edition link before the Shop button.
  {
    const q = await open(1440, 900)
    await go(q, '/our-story')
    const seen = []
    for (let i = 0; i < 40; i++) {
      await q.keyboard.press('Tab')
      seen.push(await q.evaluate(() => { const a = document.activeElement; return (a.getAttribute('href') || a.tagName) + (a.closest('main') ? ' M' : '') }))
    }
    const main = seen.filter((s) => s.endsWith(' M')).map((s) => s.slice(0, -2))
    ok(main[0] === '/product/aerform-01-chalk' && main.slice(0, 6).every((h) => h.startsWith('/product/')), `story Tab order in main: ${main.slice(0, 8)}`)
    // Focus the first link in main from a fresh load: its section's reveals play, so it is visible and outlined.
    await go(q, '/our-story')
    for (let i = 0; i < 40; i++) {
      await q.keyboard.press('Tab')
      if (await q.evaluate(() => !!document.activeElement.closest('main'))) break
    }
    await sleep(1600)
    const f = await q.evaluate(() => {
      const a = document.activeElement
      let op = 1
      for (let n = a; n && n !== document.body; n = n.parentElement) op *= +getComputedStyle(n).opacity
      const r = a.getBoundingClientRect(), cs = getComputedStyle(a)
      return { href: a.getAttribute('href'), op, inView: r.top >= 0 && r.bottom <= innerHeight, outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 }
    })
    ok(f.href === '/product/aerform-01-chalk' && f.op > 0.99 && f.inView && f.outline, `story: first focused link not visible and outlined ${JSON.stringify(f)}`)
    await q.close2()
  }
}

if (only.includes('collections')) await collections()
if (only.includes('innovation')) await innovation()
if (only.includes('story')) await story()

fs.writeFileSync(`${shots}/qa-pages.json`, JSON.stringify(out, null, 1))
console.log(JSON.stringify({ checks: out.checks, fails: out.fails }, null, 1))
await b.close()
process.exit(out.fails.length ? 1 : 0)
