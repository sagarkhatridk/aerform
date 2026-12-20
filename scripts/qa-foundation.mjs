// Phase 6.0 foundation QA. Runs against a served build: node scripts/qa-foundation.mjs [origin] [shotsDir]
// 1. Every route resolves (page heading), unknown collection slugs and unknown paths are a 404,
//    an unknown ?for= is cleaned to /shop, /studio and /cart redirect.
// 2. Navigation active state: exactly the right link carries aria-current="page", desktop and mobile menu.
//    The mobile menu closes when only the query changes (Men -> Women).
// 3. /collections/<slug>: direct visit and refresh land with that collection's band under the header.
// 4. Bag: /cart opens the drawer on the homepage (and a refresh does not reopen it); header and footer open it.
// 5. Footer: no Customer care / Contact / Lookbook links; every link resolves to a real page.
// 6. Widths 390, 768, 1024, 1440 and a landscape phone (844 x 390): no horizontal overflow; the desktop
//    nav fits between logo and bag; screenshots of the Phase 6 routes.
// 7. The short finish lines now on the homepage tiles (approved in Phase 6.1, docs/phase6-0/copy-review.md)
//    are no wider than the lines they replaced (no new wrapping); where lines wrap in the narrowest tile,
//    it is recorded.
// The hero uses its still image (?3d=0): this checks routing and layout, not the 3D scene.
import { chromium } from 'playwright'
import fs from 'fs'

const origin = (process.argv[2] || 'http://localhost:5192').replace(/\/$/, '')
const shots = process.argv[3] || 'docs/phase6-0/shots'
fs.mkdirSync(shots, { recursive: true })
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const out = { origin, checks: 0, fails: [], notes: [] }
const ok = (cond, msg) => {
  out.checks++
  if (!cond) out.fails.push(msg)
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const with3d0 = (path) => path + (path.includes('?') ? '&' : '?') + '3d=0'

async function ctx(width, height, mobile = width < 600) {
  const c = await b.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' })
  const p = await c.newPage()
  p.errors = []
  p.on('console', (m) => m.type() === 'error' && p.errors.push(m.text()))
  p.on('pageerror', (e) => p.errors.push(String(e)))
  return p
}
async function go(p, path) {
  // One retry for Chrome's ERR_NETWORK_IO_SUSPENDED (the OS paused network I/O, e.g. power saving);
  // any other navigation error fails the run.
  try {
    await p.goto(origin + with3d0(path), { waitUntil: 'load' })
  } catch (e) {
    if (!/IO_SUSPENDED/.test(String(e))) throw e
    out.notes.push(`retried ${path}: ${String(e).split('\n')[0]}`)
    await sleep(2000)
    await p.goto(origin + with3d0(path), { waitUntil: 'load' })
  }
  await p.waitForSelector('main#main h1', { timeout: 15000 })
  await sleep(250)
}
const h1 = (p) => p.$eval('main#main h1', (e) => e.textContent.replace(/\s+/g, ' ').trim())
const pathNow = (p) => {
  const u = new URL(p.url())
  u.searchParams.delete('3d')
  return u.pathname + (u.search || '')
}

// ---------- 1. routes ----------
{
  const p = await ctx(1440, 900)
  const ROUTES = [
    ['/', /Engineered/i, '/'],
    ['/shop', /^All editions$/, '/shop'],
    ['/shop?for=men', /^Men$/, '/shop?for=men'],
    ['/shop?for=women', /^Women$/, '/shop?for=women'],
    ['/shop?for=kids', /^All editions$/, '/shop'],
    ['/collections', /^Three collections\.\s*Six editions\.$/, '/collections'],
    ['/collections/studio', /^Three collections\.\s*Six editions\.$/, '/collections/studio'],
    ['/collections/night', /^Three collections\.\s*Six editions\.$/, '/collections/night'],
    ['/collections/terrain', /^Three collections\.\s*Six editions\.$/, '/collections/terrain'],
    ['/collections/summer', /Off the\s*map/i, '/collections/summer'],
    ['/innovation', /^A study in form\.$/, '/innovation'],
    ['/our-story', /^Air,\s*given form\.$/, '/our-story'],
    ['/product/aerform-01-chalk', /AERFORM 01/i, '/product/aerform-01-chalk'],
    ['/studio/aerform-01-forest', /AERFORM 01/i, '/product/aerform-01-forest'],
    ['/no-such-page', /Off the\s*map/i, '/no-such-page'],
  ]
  out.routes = []
  for (const [path, want, wantPath] of ROUTES) {
    await go(p, path)
    const t = await h1(p)
    const at = pathNow(p)
    out.routes.push(`${path} -> ${at} : ${t}`)
    ok(want.test(t), `route ${path}: heading "${t}"`)
    ok(at === wantPath, `route ${path}: ended at ${at}, expected ${wantPath}`)
  }
  ok(p.errors.length === 0, `route console errors: ${p.errors.slice(0, 3).join(' | ')}`)
  await p.context().close()
}

// ---------- 2. navigation active state ----------
const EXPECT = {
  '/': [],
  '/shop': ['Shop all'],
  '/shop?for=men': ['Men'],
  '/shop?for=women': ['Women'],
  '/shop?for=kids': ['Shop all'],
  '/collections': ['Collections'],
  '/collections/night': ['Collections'],
  '/innovation': ['Innovation'],
  '/our-story': ['Our Story'],
  '/product/aerform-01-chalk': [],
}
{
  const p = await ctx(1440, 900)
  out.navDesktop = {}
  for (const [path, want] of Object.entries(EXPECT)) {
    await go(p, path)
    const cur = await p.$$eval('nav[aria-label=Primary] a[aria-current=page]', (a) => a.map((e) => e.textContent.trim()))
    const marked = await p.$$eval('nav[aria-label=Primary] a', (a) => a.filter((e) => getComputedStyle(e).textDecorationLine.includes('underline')).map((e) => e.textContent.trim()))
    out.navDesktop[path] = cur.join(',') || '(none)'
    ok(JSON.stringify(cur) === JSON.stringify(want), `desktop nav on ${path}: aria-current ${JSON.stringify(cur)}, expected ${JSON.stringify(want)}`)
    ok(JSON.stringify(marked) === JSON.stringify(want), `desktop nav on ${path}: underline on ${JSON.stringify(marked)} (must match aria-current, not colour alone)`)
  }
  // The shop's own audience switch agrees with the header.
  for (const [path, want] of [['/shop', 'All'], ['/shop?for=men', 'Men'], ['/shop?for=women', 'Women']]) {
    await go(p, path)
    const cur = await p.$$eval('nav[aria-label="Shop for"] a[aria-current=page]', (a) => a.map((e) => e.textContent.trim()))
    ok(JSON.stringify(cur) === JSON.stringify([want]), `shop switch on ${path}: ${JSON.stringify(cur)}`)
  }
  // Keyboard: the active link is reachable and announced (aria-current read by the browser's a11y tree).
  await go(p, '/shop?for=women')
  const snap = await p.locator('nav[aria-label=Primary]').ariaSnapshot()
  ok(/link "Women"[^\n]*/.test(snap), 'a11y snapshot lists the Women link')
  out.navA11ySnapshot = snap
  await p.context().close()
}
{
  const p = await ctx(390, 844)
  out.navMobile = {}
  for (const [path, want] of Object.entries(EXPECT)) {
    await go(p, path)
    await p.click('header button[aria-label=Menu]')
    await p.waitForSelector('nav[aria-label=Mobile]')
    const cur = await p.$$eval('nav[aria-label=Mobile] a[aria-current=page]', (a) => a.map((e) => e.querySelector('.display-m').textContent.trim()))
    out.navMobile[path] = cur.join(',') || '(none)'
    ok(JSON.stringify(cur) === JSON.stringify(want), `mobile menu on ${path}: ${JSON.stringify(cur)}, expected ${JSON.stringify(want)}`)
    const extra = await p.$$eval('nav[aria-label=Mobile] a', (a) => a.map((e) => e.getAttribute('href')))
    ok(!extra.some((h) => /lookbook|contact/.test(h)), `mobile menu on ${path} still links ${extra.filter((h) => /lookbook|contact/.test(h))}`)
    await p.click('button[aria-label="Close menu"]')
  }
  // Men -> Women only changes the query: the menu must still close and Women become current.
  await go(p, '/shop?for=men')
  await p.click('header button[aria-label=Menu]')
  await p.click('nav[aria-label=Mobile] a[href$="for=women"]')
  await sleep(400)
  ok(!(await p.$('nav[aria-label=Mobile]')), 'mobile menu stays open after Men -> Women')
  ok(pathNow(p) === '/shop?for=women', `mobile Men -> Women ended at ${pathNow(p)}`)
  ok((await h1(p)) === 'Women', 'mobile Men -> Women heading')
  // Tapping the current page's own link closes the menu too.
  await p.click('header button[aria-label=Menu]')
  await p.click('nav[aria-label=Mobile] a[href$="for=women"]')
  await sleep(300)
  ok(!(await p.$('nav[aria-label=Mobile]')), 'mobile menu stays open after tapping the current page')
  ok(p.errors.length === 0, `mobile nav console errors: ${p.errors.slice(0, 3).join(' | ')}`)
  await p.context().close()
}

// ---------- 3. collection deep links ----------
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await ctx(w, h)
  out[`collections${w}`] = {}
  for (const slug of ['studio', 'night', 'terrain']) {
    const measure = () => p.evaluate((s) => {
      const el = document.getElementById(`collection-${s}`)
      const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 0
      return { top: Math.round(el.getBoundingClientRect().top), header: Math.round(document.querySelector('header').getBoundingClientRect().height || hh), y: Math.round(scrollY) }
    }, slug)
    await go(p, `/collections/${slug}`)
    await sleep(300)
    const a = await measure()
    await p.reload({ waitUntil: 'load' })
    await p.waitForSelector(`#collection-${slug}`)
    await sleep(600)
    const r = await measure()
    out[`collections${w}`][slug] = { direct: a, refresh: r }
    for (const [k, m] of [['direct', a], ['refresh', r]]) {
      // Terrain is the last band: on a tall screen the page may run out before it can reach the top.
      const atEnd = await p.evaluate(() => Math.abs(innerHeight + scrollY - document.documentElement.scrollHeight) < 2)
      ok(Math.abs(m.top - m.header) <= 2 || (slug === 'terrain' && atEnd && m.top >= m.header), `${w}px /collections/${slug} ${k}: band top ${m.top}, header ${m.header}`)
    }
  }
  // In-app: footer link to a collection from the homepage.
  await go(p, '/')
  await p.click('footer a[href="/collections/night"]')
  await p.waitForSelector('#collection-night')
  await sleep(500)
  const t = await p.evaluate(() => Math.round(document.getElementById('collection-night').getBoundingClientRect().top))
  const hh = await p.evaluate(() => Math.round(document.querySelector('header').getBoundingClientRect().height))
  ok(Math.abs(t - hh) <= 2, `${w}px footer -> /collections/night: band top ${t}, header ${hh}`)
  ok(p.errors.length === 0, `collections console errors ${w}: ${p.errors.slice(0, 3).join(' | ')}`)
  await p.context().close()
}

// ---------- 4. bag ----------
{
  const p = await ctx(1440, 900)
  const dialogOpen = async () => {
    await sleep(700)
    return p.evaluate(() => {
      const d = document.querySelector('#bag-close')?.closest('[role=dialog]')
      if (!d) return false
      const r = d.getBoundingClientRect()
      return r.right > 0 && r.left < innerWidth && getComputedStyle(d).visibility !== 'hidden'
    })
  }
  await p.goto(origin + '/cart', { waitUntil: 'load' })
  await p.waitForSelector('main#main h1')
  ok(new URL(p.url()).pathname === '/', `/cart ended at ${p.url()}`)
  ok(await dialogOpen(), '/cart did not open the bag drawer')
  await p.reload({ waitUntil: 'load' })
  await p.waitForSelector('main#main h1')
  ok(!(await dialogOpen()), 'refresh after /cart reopened the bag')
  await go(p, '/shop')
  await p.click('header button[aria-haspopup=dialog]')
  ok(await dialogOpen(), 'header bag button did not open the drawer')
  await p.click('#bag-close')
  await sleep(500)
  await p.click('footer [data-footer-bag]')
  ok(await dialogOpen(), 'footer "Your bag" did not open the drawer')
  ok(p.errors.length === 0, `bag console errors: ${p.errors.slice(0, 3).join(' | ')}`)
  const hrefs = await p.$$eval('a[href]', (a) => a.map((e) => e.getAttribute('href')))
  ok(!hrefs.some((h) => h === '/cart'), 'a link to /cart still exists')
  await p.context().close()
}

// ---------- 5. footer ----------
{
  const p = await ctx(1440, 900)
  await go(p, '/')
  const links = await p.$$eval('footer nav[aria-label=Footer] a', (a) => a.map((e) => [e.textContent.trim(), e.getAttribute('href')]))
  const text = await p.$eval('footer nav[aria-label=Footer]', (e) => e.textContent)
  out.footerLinks = links
  for (const bad of ['Shipping', 'Returns', 'Size guide', 'Care for your pair', 'Customer care', 'Contact', 'Lookbook']) ok(!text.includes(bad), `footer still shows "${bad}"`)
  // Correction: no legal labels without policy pages behind them.
  const whole = await p.$eval('footer', (e) => e.textContent)
  for (const bad of ['Privacy', 'Terms', 'Cookies']) ok(!whole.includes(bad), `footer still shows "${bad}"`)
  // Correction: the homepage has no Lookbook call to action and no link to /lookbook.
  const home = await p.evaluate(() => ({ text: document.querySelector('main').textContent, links: [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')) }))
  ok(!/open the lookbook/i.test(home.text), 'homepage still shows "Open the lookbook"')
  ok(!home.links.some((h) => /\/lookbook/.test(h)), 'a link to /lookbook remains on the homepage')
  // Phase 6.0 kept these sections bare; Phase 6.2 built the page (content checks: scripts/qa-pages.mjs).
  // Here: three sections, each with exactly its two edition tiles, and no unapproved one-liner.
  await go(p, '/collections')
  const sections = await p.$$eval('section[data-collection]', (s) => s.map((e) => ({ slug: e.dataset.collection, imgs: e.querySelectorAll('img').length, links: e.querySelectorAll('a').length, articles: e.querySelectorAll('article').length, text: e.textContent.replace(/\s+/g, ' ').trim() })))
  out.collectionSections = sections
  ok(sections.length === 3, `expected 3 collection sections, found ${sections.length}`)
  for (const s of sections) ok(s.articles === 2 && !/Light-led|reflective restraint|long way round/.test(s.text), `collection section ${s.slug}: ${JSON.stringify(s)}`)
  for (const [label, href] of links) {
    await go(p, href)
    const t = await h1(p)
    ok(!/Off the\s*map/i.test(t), `footer ${label} (${href}) is a 404`)
    ok(!/^(Lookbook|Contact|Bag)$/.test(t), `footer ${label} (${href}) lands on ${t}`)
  }
  await p.context().close()
}

// ---------- 6. widths ----------
const SIZES = [[390, 844, 'phone'], [768, 1024, 'tablet'], [1024, 768, 'laptop'], [1440, 900, 'desktop'], [844, 390, 'phone-landscape']]
const PAGES = ['/', '/shop?for=men', '/collections/night', '/innovation', '/collections/summer']
out.layout = {}
for (const [w, h, name] of SIZES) {
  const p = await ctx(w, h, name.startsWith('phone'))
  for (const path of PAGES) {
    await go(p, path)
    const m = await p.evaluate(() => {
      const nav = document.querySelector('nav[aria-label=Primary]')
      const vis = nav && getComputedStyle(nav).display !== 'none'
      const ul = nav?.querySelector('ul')?.getBoundingClientRect()
      const logo = document.querySelector('header a[aria-label="AERFORM home"]').getBoundingClientRect()
      const bagB = document.querySelector('header button[aria-haspopup=dialog]').getBoundingClientRect()
      const links = vis ? [...nav.querySelectorAll('a')].map((a) => a.getBoundingClientRect()) : []
      const oneRow = links.every((r) => Math.abs(r.top - links[0].top) < 2)
      return { overflow: document.documentElement.scrollWidth - innerWidth, nav: vis, gapLeft: vis ? Math.round(ul.left - logo.right) : null, gapRight: vis ? Math.round(bagB.left - ul.right) : null, oneRow }
    })
    out.layout[`${name} ${path}`] = m
    ok(m.overflow <= 0, `${name} ${path}: horizontal overflow ${m.overflow}px`)
    if (m.nav) ok(m.gapLeft >= 24 && m.gapRight >= 24 && m.oneRow, `${name} ${path}: nav crowded (gap left ${m.gapLeft}, right ${m.gapRight}, one row ${m.oneRow})`)
    if (path !== '/') {
      await p.screenshot({ path: `${shots}/${name}-${path.replace(/[/?=]+/g, '_').replace(/^_/, '')}.png`, fullPage: path === '/collections/night' && w >= 768 })
    }
  }
  // Footer, as it now is, at every size.
  await go(p, '/')
  await p.locator('footer').screenshot({ path: `${shots}/${name}-footer.png` })
  ok(p.errors.length === 0, `${name} console errors: ${p.errors.slice(0, 3).join(' | ')}`)
  await p.context().close()
}

// ---------- 7. applied tile lines fit ----------
{
  // The lines replaced in Phase 6.1, measured as the reference for "no new wrapping".
  const PREVIOUS = ['Engineered knit, champagne hardware', 'Engineered knit, patent overlays', 'Metallic knit, mirror overlays', 'Engineered knit, chalk overlays', 'Brushed knit, bronze hardware', 'Engineered knit, sage overlays']
  out.tileFit = {}
  for (const w of [390, 640, 768, 1024, 1440]) {
    const p = await ctx(w, 900, w < 600)
    await go(p, '/')
    const r = await p.evaluate((list) => {
      // The finish line sits in a flex item that shrinks to its text, so the space it may use is the
      // tile's info row minus the price and the gap between them.
      const ps = [...document.querySelectorAll('#main article p.mt-1')]
      const widths = ps.map((e) => {
        const row = e.closest('.flex.items-start')
        const priceEl = row.lastElementChild
        return row.getBoundingClientRect().width - priceEl.getBoundingClientRect().width - parseFloat(getComputedStyle(row).columnGap || 0)
      })
      const narrow = ps[widths.indexOf(Math.min(...widths))]
      const probe = narrow.cloneNode()
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;width:auto'
      narrow.parentNode.appendChild(probe)
      const widest = (l) => Math.max(...l.map((s) => ((probe.textContent = s), probe.getBoundingClientRect().width)))
      const need = widest(ps.map((e) => e.textContent))
      // Reference: the replaced strings, measured the same way.
      const previous = widest(list)
      const oneLineNow = ps.every((e) => e.getClientRects().length === 1 && e.getBoundingClientRect().height < 24)
      probe.remove()
      return { available: Math.round(Math.min(...widths)), needed: Math.round(need), previous: Math.round(previous), oneLineNow }
    }, PREVIOUS)
    out.tileFit[w] = r
    // The promise is "no new wrapping": no line now shown is wider than the widest line it replaced.
    // Where lines wrap in the narrowest tile (narrow two-column tiles), that is recorded, not failed.
    ok(r.needed <= r.previous, `${w}px: longest finish line (${r.needed}px) is wider than the longest replaced line (${r.previous}px)`)
    if (r.needed > r.available) out.notes.push(`${w}px: finish lines up to ${r.needed}px wrap in the narrowest tile (${r.available}px); the replaced lines (${r.previous}px) wrapped there too: ${r.previous > r.available}`)
    await p.context().close()
  }
}

await b.close()
fs.writeFileSync(`${shots}/qa-foundation.json`, JSON.stringify(out, null, 2))
console.log(JSON.stringify({ checks: out.checks, fails: out.fails, routes: out.routes, navDesktop: out.navDesktop, navMobile: out.navMobile, collections1440: out.collections1440, collections390: out.collections390, tileFit: out.tileFit }, null, 1))
process.exit(out.fails.length ? 1 : 0)
