// Shop QA (Phase 6.1). Runs against a served build: node scripts/qa-shop.mjs [origin] [shots dir] [gpu]
// Checks the /shop page (all, men, women): approved copy, one catalogue for every audience, collection
// filter and sort (page state), the editorial layout at every width, the desktop-only hover side view,
// accessibility (pressed states, announced count, touch targets), navigation out, images and console
// errors. Also that the homepage's edition tiles keep their own behaviour. Exits 1 on any failure.
// Desktop Chromium with phones emulated: behaviour and layout, not real-device performance.
import { chromium } from 'playwright'
import fs from 'fs'
import { PRODUCTS } from '../src/data/products.js'

const origin = (process.argv[2] || 'http://localhost:5192').replace(/\/$/, '')
const shots = process.argv[3] || 'docs/phase6-1/shots'
const gpu = process.argv[4] === 'gpu'
fs.mkdirSync(shots, { recursive: true })
const b = await chromium.launch({ args: gpu ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const out = { origin, gpu, checks: 0, fails: [], notes: {} }
const ok = (cond, msg) => {
  out.checks++
  if (!cond) out.fails.push(msg)
}
const allErrors = []
const SLUGS = PRODUCTS.map((p) => p.slug)
const BY = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p]))
const short = (s) => s.replace('aerform-01-', '')
const LEDE = {
  all: 'AERFORM 01 in six editions. One size run, EU 36–46.',
  men: 'The same six editions, offered to everyone. One size run, EU 36–46.',
  women: 'The same six editions, offered to everyone. One size run, EU 36–46.',
}
const NOTE = 'Prices are illustrative. AERFORM is a concept by ActoElevate, and nothing is sold.'

async function page(w, h, opts = {}) {
  const touch = opts.touch ?? w < 600
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: touch && w < 1000, hasTouch: touch, reducedMotion: opts.reducedMotion || 'no-preference' })
  const p = await ctx.newPage()
  p.errors = []
  p.requests = []
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()))
  p.on('pageerror', (e) => p.errors.push(String(e)))
  p.on('request', (r) => p.requests.push(r.url()))
  p.done = async (label) => {
    allErrors.push(...p.errors.map((e) => `${label}: ${e}`))
    await ctx.close()
  }
  return p
}
async function go(p, path) {
  await p.goto(origin + path, { waitUntil: 'load' })
  await p.waitForSelector('main#main h1')
  await sleep(300)
}
const slugs = (p) => p.$$eval('ul[data-layout=editorial] > li[data-size] a[href^="/product/"]', (a) => a.map((e) => e.getAttribute('href').replace('/product/', '')))
const sizes = (p) => p.$$eval('ul[data-layout=editorial] > li[data-size]', (l) => l.map((e) => e.dataset.size))
const state = (p) =>
  p.evaluate(() => ({
    h1: document.querySelector('main h1').textContent.replace(/\s+/g, ' ').trim(),
    lede: document.querySelector('main .lede')?.textContent.replace(/\s+/g, ' ').trim(),
    count: document.querySelector('[data-count]')?.textContent.replace(/\s+/g, ' ').trim(),
    status: document.querySelector('[data-count-status]')?.textContent.replace(/\s+/g, ' ').trim(),
    pressed: [...document.querySelectorAll('[data-collection-filter][aria-pressed=true]')].map((e) => e.dataset.collectionFilter),
    switchCur: [...document.querySelectorAll('nav[aria-label="Shop for"] a[aria-current=page]')].map((e) => e.textContent.trim()),
    headerCur: [...document.querySelectorAll('header nav a[aria-current=page]')].map((e) => e.textContent.trim()),
    design: document.querySelector('[data-design-tile] a')?.getAttribute('href') ?? null,
    note: [...document.querySelectorAll('main p')].some((e) => e.textContent.trim() === 'Prices are illustrative. AERFORM is a concept by ActoElevate, and nothing is sold.'),
    sortValue: document.querySelector('[data-sort]')?.value,
    sortLabels: [...document.querySelectorAll('[data-sort] option')].map((o) => o.textContent.trim()),
    filterLabel: document.getElementById('filter-collection')?.textContent.trim(),
    finishes: [...document.querySelectorAll('ul[data-layout=editorial] [data-finish=full]')].map((e) => ({ text: e.textContent.trim(), fits: e.scrollHeight <= e.clientHeight + 1, lines: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)) })),
    shortShown: [...document.querySelectorAll('ul[data-layout=editorial] article p')].map((e) => e.textContent.trim()),
    overflow: document.documentElement.scrollWidth - innerWidth,
  }))
// Row geometry of the listing: each item's box, grouped into rows by top.
const geometry = (p) =>
  p.$$eval('ul[data-layout=editorial] > li', (l) => {
    const ul = l[0].parentElement.getBoundingClientRect()
    return { grid: Math.round(ul.width), items: l.map((e) => { const r = e.getBoundingClientRect(); return { size: e.dataset.size || 'extra', top: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height), left: Math.round(r.left - ul.left) } }) }
  })
const rows = (g) => {
  const by = new Map()
  for (const it of g.items) by.set(it.top, [...(by.get(it.top) || []), it])
  return [...by.values()]
}
async function loadAllImages(p) {
  const H = await p.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < H; y += 500) {
    await p.evaluate((v) => scrollTo(0, v), y)
    await sleep(60)
  }
  await p.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
  await p.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r })))))
  const broken = await p.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src))
  await p.evaluate(() => scrollTo(0, 0))
  await sleep(200)
  return broken
}

// 1. Audiences, copy and catalogue (1440, mouse).
{
  const p = await page(1440, 900, { touch: false })
  const seen = {}
  for (const [path, aud, h1, cur, hdr] of [['/shop', 'all', 'All editions', 'All', 'Shop all'], ['/shop?for=men', 'men', 'Men', 'Men', 'Men'], ['/shop?for=women', 'women', 'Women', 'Women', 'Women']]) {
    await go(p, path)
    const s = await state(p)
    seen[aud] = await slugs(p)
    ok(s.h1 === h1, `${path}: h1 "${s.h1}"`)
    ok(s.lede === LEDE[aud], `${path}: lede "${s.lede}"`)
    ok(JSON.stringify(s.switchCur) === JSON.stringify([cur]), `${path}: switch current ${JSON.stringify(s.switchCur)}`)
    ok(JSON.stringify(s.headerCur) === JSON.stringify([hdr]), `${path}: header current ${JSON.stringify(s.headerCur)}`)
    ok(JSON.stringify(seen[aud]) === JSON.stringify(SLUGS), `${path}: editions ${seen[aud].map(short)}`)
    ok(s.count === '06 editions', `${path}: count "${s.count}"`)
    ok(s.design === '/studio/aerform-01-chalk', `${path}: design tile link ${s.design}`)
    ok(s.note, `${path}: illustrative-price note missing`)
    ok(s.filterLabel === 'Collection', `${path}: filter label "${s.filterLabel}"`)
    ok(JSON.stringify(s.sortLabels) === JSON.stringify(['Edition order', 'Price, low to high', 'Price, high to low']), `${path}: sort labels ${s.sortLabels}`)
    ok(s.sortValue === 'edition', `${path}: default sort ${s.sortValue}`)
    ok(JSON.stringify(s.pressed) === '["all"]', `${path}: pressed ${s.pressed}`)
    // Shop tiles carry the full finish line only, in the catalogue's words, within two lines.
    ok(JSON.stringify(s.finishes.map((f) => f.text)) === JSON.stringify(SLUGS.map((x) => BY[x].finishFull)), `${path}: full finish lines differ`)
    ok(s.finishes.every((f) => f.fits && f.lines <= 2), `${path}: a full finish line is cut or longer than two lines ${JSON.stringify(s.finishes.map((f) => f.lines))}`)
    ok(!s.shortShown.some((t) => PRODUCTS.some((x) => x.finish === t)), `${path}: a short finish line is shown on a shop tile`)
    ok(await p.$eval('main h2#shop-list', (e) => e.textContent.trim() === 'Editions'), `${path}: listing heading`)
    ok((await p.title()) === `${h1} | AERFORM`, `${path}: title ${await p.title()}`)
  }
  ok(seen.men.join() === seen.all.join() && seen.women.join() === seen.all.join(), 'Men or Women differ from All')
  await go(p, '/shop?for=kids')
  ok(new URL(p.url()).search === '', `/shop?for=kids not cleaned: ${p.url()}`)
  await p.done('copy')
}

// 2. Collection filter and sort (page state), keyboard, announcements.
{
  const p = await page(1440, 900, { touch: false })
  await go(p, '/shop')
  const want = { studio: ['chalk', 'silver'], night: ['graphite', 'electric'], terrain: ['sandstone', 'forest'] }
  const names = { studio: 'Studio', night: 'Night', terrain: 'Terrain' }
  for (const c of ['studio', 'night', 'terrain']) {
    await p.click(`[data-collection-filter=${c}]`)
    await sleep(350)
    const s = await state(p)
    const got = (await slugs(p)).map(short)
    ok(got.join() === want[c].join(), `filter ${c}: ${got}`)
    ok(JSON.stringify(s.pressed) === JSON.stringify([c]), `filter ${c}: pressed ${s.pressed}`)
    ok(s.count === '02 editions', `filter ${c}: count "${s.count}"`)
    ok(s.status === `2 editions in ${names[c]}`, `filter ${c}: status "${s.status}"`)
    ok(s.design === '/studio/aerform-01-chalk', `filter ${c}: design tile gone`)
    ok(JSON.stringify(await sizes(p)) === '["large","small"]', `filter ${c}: sizes ${await sizes(p)}`)
  }
  await p.click('[data-collection-filter=all]')
  await sleep(350)
  ok((await slugs(p)).length === 6, 'filter all: not six')
  ok((await state(p)).status === '6 editions', `filter all: status "${(await state(p)).status}"`)
  // Live region semantics
  ok(await p.$eval('[data-count-status]', (e) => e.getAttribute('role') === 'status' && e.getAttribute('aria-live') === 'polite'), 'count status is not a polite live region')
  ok(await p.$eval('[role=group][aria-labelledby=filter-collection]', (e) => e.querySelectorAll('button[aria-pressed]').length === 4), 'filter group: four toggle buttons expected')
  // Keyboard: focus a filter, Enter and Space both toggle.
  await p.focus('[data-collection-filter=night]')
  await p.keyboard.press('Enter')
  await sleep(300)
  ok((await state(p)).pressed.join() === 'night', 'Enter on Night did not filter')
  await p.focus('[data-collection-filter=terrain]')
  await p.keyboard.press('Space')
  await sleep(300)
  ok((await state(p)).pressed.join() === 'terrain', 'Space on Terrain did not filter')
  ok(await p.evaluate(() => document.activeElement?.dataset.collectionFilter === 'terrain'), 'focus lost after filtering')
  await p.click('[data-collection-filter=all]')
  await sleep(300)
  // Sort
  const order = { 'price-asc': ['chalk', 'graphite', 'electric', 'sandstone', 'forest', 'silver'], 'price-desc': ['silver', 'sandstone', 'forest', 'chalk', 'graphite', 'electric'], edition: SLUGS.map(short) }
  for (const s of ['price-asc', 'price-desc', 'edition']) {
    await p.selectOption('[data-sort]', s)
    await sleep(350)
    const got = (await slugs(p)).map(short)
    ok(got.join() === order[s].join(), `sort ${s}: ${got}`)
  }
  await p.click('[data-collection-filter=studio]')
  await p.selectOption('[data-sort]', 'price-desc')
  await sleep(350)
  ok((await slugs(p)).map(short).join() === 'silver,chalk', `studio + price-desc: ${(await slugs(p)).map(short)}`)
  // Page state survives an audience switch (same page, the URL changes only the audience).
  await p.click('nav[aria-label="Shop for"] a[data-audience=women]')
  await sleep(400)
  const s = await state(p)
  ok(new URL(p.url()).search === '?for=women' && s.h1 === 'Women', `switch to women: ${p.url()} ${s.h1}`)
  ok(s.pressed.join() === 'studio' && s.sortValue === 'price-desc', `filter/sort after audience switch: ${s.pressed} ${s.sortValue}`)
  ok(!new URL(p.url()).search.includes('collection') && !new URL(p.url()).search.includes('sort'), 'filter or sort leaked into the URL')
  out.notes.stateAcrossAudience = 'kept (same page instance)'
  // The listing fade is opacity only.
  const anim = await p.$eval('.list-fade', (e) => ({ name: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration }))
  ok(anim.name === 'list-fade' && parseFloat(anim.dur) <= 0.3, `listing fade ${JSON.stringify(anim)}`)
  await p.done('filter-sort')
}

// 3. Layout at every width (all six, then two + the design tile), overflow, touch targets, screenshots.
const SIZES_WH = [['desktop', 1440, 900, false], ['laptop', 1024, 768, false], ['tablet', 768, 1024, true], ['phone', 390, 844, true], ['phone-landscape', 844, 390, true]]
out.layout = {}
for (const [name, w, h, touch] of SIZES_WH) {
  const p = await page(w, h, { touch })
  await go(p, '/shop')
  const broken = await loadAllImages(p)
  ok(broken.length === 0, `${name}: broken images ${broken}`)
  const s = await state(p)
  ok(s.overflow <= 0, `${name}: horizontal overflow ${s.overflow}`)
  ok(s.finishes.every((f) => f.fits && f.lines <= 2), `${name}: full finish line over two lines ${JSON.stringify(s.finishes.map((f) => f.lines))}`)
  const g = await geometry(p)
  const r = rows(g)
  const cols = w >= 1024 ? 3 : w >= 640 ? 2 : 1
  const rec = { cols, rows: r.map((row) => row.map((i) => `${i.size[0]}${i.w}x${i.h}`).join(' ')) }
  if (cols === 3) {
    ok(JSON.stringify(await sizes(p)) === JSON.stringify(['large', 'small', 'small', 'large', 'large', 'small']), `${name}: size pattern ${await sizes(p)}`)
    for (const row of r.slice(0, 3)) {
      ok(row.length === 2, `${name}: row of ${row.length}`)
      const [L, S] = row[0].size === 'large' ? row : [row[1], row[0]]
      ok(Math.abs(L.w - (2 * S.w + (g.grid - 3 * S.w) / 2)) <= 3, `${name}: large ${L.w} vs small ${S.w}`)
      ok(Math.abs(L.h - S.h) <= 1, `${name}: row heights ${L.h} / ${S.h}`)
    }
    ok(r[1][0].size === 'small' && r[0][0].size === 'large', `${name}: rows do not alternate`)
  } else if (cols === 2) {
    ok(r.slice(0, 3).every((row) => row.length === 2 && Math.abs(row[0].w - row[1].w) <= 1 && Math.abs(row[0].h - row[1].h) <= 1), `${name}: two equal columns expected ${JSON.stringify(rec.rows)}`)
  } else {
    ok(g.items.every((i) => Math.abs(i.w - g.grid) <= 1), `${name}: one column expected`)
  }
  const extra = g.items.find((i) => i.size === 'extra')
  ok(extra && Math.abs(extra.w - g.grid) <= 1, `${name}: design tile not full width`)
  // Touch targets: audience links, filter buttons, sort.
  const small = await p.$$eval('nav[aria-label="Shop for"] a, [data-collection-filter], [data-sort]', (els) => els.filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.textContent.trim() || e.tagName))
  ok(small.length === 0, `${name}: targets under 44 px: ${small}`)
  // Every filter button is reachable on screen (the row scrolls only if it must).
  const filterBox = await p.$$eval('[data-collection-filter]', (els) => els.map((e) => Math.round(e.getBoundingClientRect().right)))
  rec.filterRight = Math.max(...filterBox)
  ok(rec.filterRight <= w, `${name}: a filter button is off screen (${rec.filterRight} > ${w})`)
  await p.screenshot({ path: `${shots}/${name}-shop.png`, fullPage: true })
  // Two editions + the design tile.
  await p.click('[data-collection-filter=night]')
  await sleep(400)
  await loadAllImages(p)
  const g2 = await geometry(p)
  const r2 = rows(g2)
  rec.filtered = r2.map((row) => row.map((i) => `${i.size[0]}${i.w}x${i.h}`).join(' '))
  if (cols >= 2) ok(r2.length === 2 && r2[0].length === 2 && Math.abs(r2[0][0].h - r2[0][1].h) <= 1, `${name}: filtered row ${JSON.stringify(rec.filtered)}`)
  ok(Math.abs(r2.at(-1)[0].w - g2.grid) <= 1, `${name}: filtered design tile not full width`)
  ok((await state(p)).overflow <= 0, `${name}: overflow when filtered`)
  await p.screenshot({ path: `${shots}/${name}-shop-night.png`, fullPage: true })
  out.layout[name] = rec
  await p.done(`layout ${name}`)
}

// 4. Hover side view: desktop mouse only; never on touch; homepage tiles unchanged.
{
  const p = await page(1440, 900, { touch: false })
  await go(p, '/shop')
  await loadAllImages(p)
  const tiles = await p.$$eval('ul[data-layout=editorial] li[data-size] article', (a) => a.map((e) => [...e.querySelectorAll('img[data-view]')].map((i) => i.dataset.view).join('+')))
  ok(tiles.length === 6 && tiles.every((t) => t === 'hero+side'), `desktop: tile images ${tiles}`)
  const op = (sel) => p.$eval(sel, (e) => [...e.querySelectorAll('img[data-view]')].map((i) => +getComputedStyle(i).opacity))
  const first = 'ul[data-layout=editorial] li:first-child article'
  ok(JSON.stringify(await op(first)) === '[1,0]', `desktop at rest: ${await op(first)}`)
  await p.hover(`${first} a`)
  await sleep(450)
  ok(JSON.stringify(await op(first)) === '[0,1]', `desktop hovered: ${await op(first)}`)
  const tr = await p.$eval(`${first} img[data-view=side]`, (e) => getComputedStyle(e).transition)
  ok(/opacity 0\.3s/.test(tr), `swap transition ${tr}`)
  await p.screenshot({ path: `${shots}/desktop-hover.png`, clip: { x: 0, y: 0, width: 1440, height: 900 } })
  await p.mouse.move(5, 5)
  await sleep(450)
  ok(JSON.stringify(await op(first)) === '[1,0]', `desktop after hover: ${await op(first)}`)
  // Keyboard focus keeps the existing lift and cue, and does not swap (hover-only behaviour).
  await p.focus(`${first} a`)
  await sleep(450)
  ok(JSON.stringify(await op(first)) === '[1,0]', `focus swapped the image: ${await op(first)}`)
  // The side image is decorative: hidden from assistive tech.
  ok(await p.$eval(`${first} img[data-view=side]`, (e) => e.getAttribute('alt') === '' && e.getAttribute('aria-hidden') === 'true'), 'side image not decorative')
  // Homepage: tiles keep one image and the short finish line.
  await go(p, '/')
  const home = await p.$$eval('section[aria-labelledby=fc-title] article', (a) => a.map((e) => ({ imgs: e.querySelectorAll('img').length, views: e.querySelectorAll('img[data-view]').length, full: !!e.querySelector('[data-finish=full]'), finish: e.querySelector('.mt-4 p.mt-1')?.textContent.trim() })))
  ok(home.length === 6 && home.every((t) => t.imgs === 1 && t.views === 0 && !t.full), `homepage tiles changed: ${JSON.stringify(home)}`)
  ok(home.every((t) => PRODUCTS.some((x) => x.finish === t.finish)), `homepage finish lines: ${home.map((t) => t.finish)}`)
  out.notes.homepageFinish = home.map((t) => t.finish)
  await p.done('hover')
  for (const [name, w, h] of [['phone', 390, 844], ['tablet-touch', 768, 1024]]) {
    const t = await page(w, h, { touch: true })
    await go(t, '/shop')
    await loadAllImages(t)
    const sideImgs = await t.$$eval('img[data-view=side]', (i) => i.length)
    const sideReq = t.requests.filter((u) => /-side(-sm)?\.webp/.test(u)).length
    ok(sideImgs === 0 && sideReq === 0, `${name}: side view on touch (imgs ${sideImgs}, requests ${sideReq})`)
    await t.done(`touch ${name}`)
  }
}

// 5. Reduced motion, navigation out and back, console errors.
{
  const p = await page(1440, 900, { touch: false, reducedMotion: 'reduce' })
  await go(p, '/shop')
  await p.click('[data-collection-filter=terrain]')
  await sleep(100)
  const dur = await p.$eval('.list-fade', (e) => parseFloat(getComputedStyle(e).animationDuration))
  ok(dur < 0.01, `reduced motion: listing fade ${dur}s`)
  ok(+(await p.$eval('.list-fade', (e) => getComputedStyle(e).opacity)) === 1, 'reduced motion: listing not fully visible')
  await p.done('reduced motion')
}
{
  const p = await page(1440, 900, { touch: false })
  await go(p, '/shop?for=men')
  await p.click('ul[data-layout=editorial] li:nth-child(2) a')
  await p.waitForURL('**/product/aerform-01-graphite')
  await p.waitForSelector('main h1')
  ok(/Graphite/.test(await p.$eval('main h1', (e) => e.textContent)), 'tile did not open its product')
  await p.goBack()
  await p.waitForSelector('ul[data-layout=editorial]')
  ok(new URL(p.url()).search === '?for=men' && (await state(p)).h1 === 'Men', `back from product: ${p.url()}`)
  await p.click('[data-design-tile] a')
  // /studio/<slug> redirects to /product/<slug>?studio=1, and the product page removes ?studio=1 as soon as it has
  // opened the Studio. Waiting for that transient URL raced (Phase 6.5): check the outcome instead.
  await p.waitForURL((u) => u.pathname === '/product/aerform-01-chalk')
  const studio = await p.waitForSelector('#studio', { timeout: 10000 }).then(() => true, () => false)
  ok(studio, 'design tile did not open the studio')
  ok(p.errors.length === 0, `navigation console errors: ${p.errors.slice(0, 3).join(' | ')}`)
  await p.done('navigation')
}

ok(allErrors.length === 0, `console errors: ${allErrors.slice(0, 5).join(' | ')}`)
out.errors = allErrors
fs.writeFileSync(`${shots}/qa-shop.json`, JSON.stringify(out, null, 1))
console.log(JSON.stringify({ checks: out.checks, fails: out.fails, layout: out.layout, notes: out.notes }, null, 1))
await b.close()
process.exit(out.fails.length ? 1 : 0)
