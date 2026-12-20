// Homepage QA (Phase 4). Runs against a served build: node scripts/qa-home.mjs [url] [gpu]
// Per width (390, 768, 1024, 1440): horizontal overflow, console errors, broken images, cumulative layout
// shift (load + a full scroll), and fast scrolling both ways (every reveal must end fully visible).
// At 1440 and 390 also: Colour Evolution (click, keyboard, swipe), Anatomy (all eight parts, keyboard,
// Escape), newsletter validation. Then a reduced-motion pass: no scroll animation is set up at all.
// SwiftShader by default ('gpu' uses the real GPU). It checks behaviour, not real-device performance.
import { chromium } from 'playwright'

const url = process.argv[2] || 'http://localhost:5192/'
const gpu = process.argv[3] === 'gpu'
const b = await chromium.launch({ args: gpu ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const out = { url, gpu, widths: {}, fails: [] }
const fail = (m) => out.fails.push(m)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function page(width, opts = {}) {
  const ctx = await b.newContext({ viewport: { width, height: width < 600 ? 844 : 900 }, hasTouch: width < 600, isMobile: width < 600, ...opts })
  const p = await ctx.newPage()
  const errors = []
  const requests = []
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('crash', () => errors.push('PAGE CRASHED'))
  p.on('request', (r) => requests.push(r.url()))
  await p.addInitScript(() => {
    window.__cls = 0
    window.__shifts = []
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        if (e.hadRecentInput) continue
        window.__cls += e.value
        if (e.value > 0.001) window.__shifts.push({ v: +e.value.toFixed(4), at: Math.round(e.startTime), src: e.sources?.map((s) => s.node?.nodeName + '.' + String(s.node?.className || '').slice(0, 40)) })
      }
    }).observe({ type: 'layout-shift', buffered: true })
  })
  // Not 'networkidle': on touch devices the hero's 3D loads on idle and can keep the network busy.
  await p.goto(url, { waitUntil: 'load' })
  await sleep(1200)
  return { ctx, p, errors, requests }
}

// Every reveal target must end fully visible and untransformed.
const hidden = (p) =>
  p.evaluate(() =>
    [...document.querySelectorAll('[data-reveal]')]
      .filter((el) => {
        const cs = getComputedStyle(el)
        const t = cs.transform
        const moved = t && t !== 'none' && !/^matrix\(1, 0, 0, 1, 0, 0\)$/.test(t)
        return +cs.opacity < 0.99 || cs.visibility === 'hidden' || moved || (cs.clipPath && cs.clipPath !== 'none' && cs.clipPath !== 'inset(0%)')
      })
      .map((el) => `${el.tagName}.${String(el.className).slice(0, 50)} op=${getComputedStyle(el).opacity} tf=${getComputedStyle(el).transform}`),
  )

for (const width of [390, 768, 1024, 1440]) {
  const { ctx, p, errors } = await page(width)
  const r = {}
  // Slow walk down (lazy images load, reveals play), then fast jumps both ways.
  const H = await p.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < H; y += 400) {
    await p.evaluate((v) => scrollTo(0, v), y)
    await sleep(40)
  }
  await p.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
  await sleep(1800)
  r.overflowX = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  r.brokenImages = await p.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src))
  r.unloadedImages = await p.evaluate(() => [...document.images].filter((i) => !i.complete).length)
  r.cls = +(await p.evaluate(() => window.__cls)).toFixed(4)
  r.shifts = await p.evaluate(() => window.__shifts.slice(0, 6))
  r.hiddenAfterSlowScroll = await hidden(p)
  // Fast: top, bottom, top in big jumps, then jump straight to the middle.
  for (const seq of [[0], [H], [0], [H * 0.25, H * 0.75, H * 0.1, H * 0.9, H * 0.5]]) {
    for (const y of seq) {
      await p.evaluate((v) => scrollTo(0, v), y)
      await sleep(16)
    }
  }
  await sleep(1800)
  r.hiddenAfterFastScroll = await hidden(p)
  r.errors = errors
  if (r.overflowX > 0) fail(`${width}: horizontal overflow ${r.overflowX}px`)
  if (r.brokenImages.length) fail(`${width}: broken images ${r.brokenImages.join(', ')}`)
  if (r.cls > 0.1) fail(`${width}: CLS ${r.cls}`)
  if (r.hiddenAfterSlowScroll.length || r.hiddenAfterFastScroll.length) fail(`${width}: reveals left hidden`)
  if (errors.length) fail(`${width}: console errors`)
  out.widths[width] = r
  await ctx.close()
}

// Interactions
for (const width of [1440, 390]) {
  const { ctx, p, errors } = await page(width)
  const r = (out.widths[width].interactions = {})
  const sec = p.locator('section[aria-labelledby="cw-title"]')
  await sec.scrollIntoViewIfNeeded({ timeout: 15000 }).catch((e) => {
    throw new Error(`${width}: Colour Evolution not found. Page errors: ${JSON.stringify(errors)}. ${e.message.slice(0, 80)}`)
  })
  await sleep(600)
  const radios = sec.locator('[role="radio"]')
  r.editions = await radios.count()
  const seen = []
  for (let k = 0; k < r.editions; k++) {
    await radios.nth(k).click()
    await sleep(1200)
    seen.push(
      await p.evaluate((k) => {
        const s = document.querySelector('section[aria-labelledby="cw-title"]')
        const radio = s.querySelectorAll('[role="radio"]')[k]
        const img = [...s.querySelectorAll('img')].find((i) => getComputedStyle(i).opacity === '1')
        return { checked: radio.getAttribute('aria-checked'), tone: s.dataset.tone, alt: img?.alt, bg: getComputedStyle(s).getPropertyValue('--bg').trim(), ink: getComputedStyle(s).getPropertyValue('--ink').trim(), loaded: img?.complete && img?.naturalWidth > 0 }
      }, k),
    )
  }
  r.clicks = seen
  if (seen.some((s) => s.checked !== 'true' || !s.loaded)) fail(`${width}: colourway click`)
  if (new Set(seen.map((s) => s.alt)).size !== 6) fail(`${width}: colourway renders not distinct`)
  // Keyboard: focus the checked radio, then arrows, Home and End.
  await radios.nth(5).focus()
  const keys = []
  for (const key of ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'ArrowDown']) {
    await p.keyboard.press(key)
    keys.push(await p.evaluate(() => [...document.querySelectorAll('[role="radio"]')].findIndex((e) => e.getAttribute('aria-checked') === 'true') + ':' + (document.activeElement?.getAttribute('role') === 'radio')))
  }
  r.keyboard = keys.join(' ')
  if (r.keyboard !== '0:true 1:true 0:true 0:true 5:true 0:true') fail(`${width}: colourway keyboard ${r.keyboard}`)
  // Swipe on the stage (pointer events, as a finger drag would send).
  const stage = sec.locator('.touch-pan-y')
  await stage.scrollIntoViewIfNeeded()
  const bb = await stage.boundingBox()
  const before = await p.evaluate(() => [...document.querySelectorAll('[role="radio"]')].findIndex((e) => e.getAttribute('aria-checked') === 'true'))
  await p.mouse.move(bb.x + bb.width * 0.7, bb.y + bb.height / 2)
  await p.mouse.down()
  await p.mouse.move(bb.x + bb.width * 0.3, bb.y + bb.height / 2 + 4, { steps: 6 })
  await p.mouse.up()
  const after = await p.evaluate(() => [...document.querySelectorAll('[role="radio"]')].findIndex((e) => e.getAttribute('aria-checked') === 'true'))
  r.swipe = `${before} -> ${after}`
  if (after !== (before + 1) % 6) fail(`${width}: swipe ${r.swipe}`)

  // Anatomy
  const an = p.locator('section[aria-labelledby="anat-title"]')
  const parts = an.locator('ol button')
  r.parts = await parts.count()
  const lit = []
  for (let k = 0; k < r.parts; k++) {
    // Centred, as when reading the list (at the very bottom edge the image is, correctly, still scrolling in).
    await parts.nth(k).evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await sleep(k ? 300 : 1800) // first time: let the list's reveal finish
    // Click at the element's position without Playwright re-scrolling it (it re-aligns moving elements).
    const bb = await parts.nth(k).boundingBox()
    await p.mouse.click(bb.x + 40, bb.y + bb.height / 2)
    await sleep(650)
    lit.push(
      await p.evaluate((k) => {
        const s = document.querySelector('section[aria-labelledby="anat-title"]')
        const imgs = [...s.querySelectorAll('figure img')]
        const shown = imgs.slice(1).map((i) => +getComputedStyle(i).opacity)
        const fig = s.querySelector('figure > div').getBoundingClientRect() // the image box
        return { pressed: s.querySelectorAll('ol button')[k].getAttribute('aria-pressed'), overlay: shown.findIndex((o) => o > 0.99), others: shown.filter((o) => o > 0.01).length, base: +getComputedStyle(imgs[0]).opacity, caption: s.querySelector('figcaption [aria-live]').textContent, figInView: (Math.min(fig.bottom, innerHeight) - Math.max(fig.top, 0)) / fig.height >= 0.9, fig: [Math.round(fig.top), Math.round(fig.bottom), Math.round(s.getBoundingClientRect().top), Math.round(s.querySelectorAll('ol button')[k].getBoundingClientRect().top)] }
      }, k),
    )
  }
  r.anatomy = lit
  if (lit.some((l, k) => l.pressed !== 'true' || l.overlay !== k || l.others !== 1 || l.base > 0.3)) fail(`${width}: anatomy selection`)
  if (lit.some((l) => !l.figInView)) fail(`${width}: anatomy image under 90% in view while selecting`)
  await p.keyboard.press('Escape')
  await sleep(600)
  r.escapeClears = await p.evaluate(() => ![...document.querySelectorAll('section[aria-labelledby="anat-title"] ol button')].some((b) => b.getAttribute('aria-pressed') === 'true'))
  if (!r.escapeClears) fail(`${width}: anatomy escape`)
  // Keyboard focus previews; Enter pins. (Mouse moved off the list first: hover preview would win.)
  await p.mouse.move(2, 2)
  await parts.nth(0).focus()
  await p.keyboard.press('Tab')
  await sleep(600)
  r.focusPreview = await p.evaluate(() => document.querySelector('section[aria-labelledby="anat-title"] figcaption [aria-live]').textContent)
  await p.keyboard.press('Enter')
  r.enterPins = await p.evaluate(() => document.activeElement.getAttribute('aria-pressed'))
  if (!/Eyelets/.test(r.focusPreview) || r.enterPins !== 'true') fail(`${width}: anatomy keyboard`)

  // Newsletter
  const input = p.locator('#nl')
  await input.scrollIntoViewIfNeeded()
  const submit = p.locator('footer button[type="submit"]')
  const msg = async () => p.evaluate(() => ({ invalid: document.querySelector('#nl').getAttribute('aria-invalid'), msg: document.querySelector('#nl-msg').textContent }))
  await submit.click()
  r.nlEmpty = await msg()
  await input.fill('name@example')
  await submit.click()
  r.nlInvalid = await msg()
  await input.fill('name@example.com')
  r.nlFixedLive = await msg()
  await input.press('Enter')
  r.nlValid = await msg()
  if (r.nlEmpty.invalid !== 'true' || r.nlInvalid.invalid !== 'true' || r.nlFixedLive.invalid !== 'false' || r.nlValid.invalid !== 'false' || !/not sent or stored/.test(r.nlValid.msg)) fail(`${width}: newsletter`)
  r.errors = errors
  if (errors.length) fail(`${width}: console errors during interactions`)
  await ctx.close()
}

// Reduced motion: no scroll animation is set up (no inline animation styles) and nothing is hidden.
// (GSAP itself may still be downloaded: the Phase 3 hero's controller uses it. Reported, not failed.)
{
  const { ctx, p, errors, requests } = await page(1440, { reducedMotion: 'reduce' })
  const H = await p.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < H; y += 900) {
    await p.evaluate((v) => scrollTo(0, v), y)
    await sleep(30)
  }
  await sleep(500)
  out.reducedMotion = {
    gsapLoaded: requests.some((u) => /\/assets\/(gsap|ScrollTrigger)-/.test(u)),
    inlineGsapStyles: await p.evaluate(() => [...document.querySelectorAll('[data-reveal],[data-parallax]')].filter((e) => e.style.transform || e.style.opacity || e.style.clipPath).length),
    hidden: await hidden(p),
    errors,
  }
  if (out.reducedMotion.inlineGsapStyles || out.reducedMotion.hidden.length) fail('reduced motion: animation set up')
  await ctx.close()
}

await b.close()
console.log(JSON.stringify(out, null, 1))
process.exit(out.fails.length ? 1 : 0)
