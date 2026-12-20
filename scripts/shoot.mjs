// QA screenshots. One full-page capture cropped per <main> section (and the footer), plus real-scroll
// viewport shots to check the sticky header's tone, horizontal overflow and console errors.
// Usage: node scripts/shoot.mjs <url> <outPrefix> <width> [height] [scrollShots]
import { chromium } from 'playwright'
import sharp from 'sharp'

const [url, out, w = '1440', h = '900', shots = '0'] = process.argv.slice(2)
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 })
const errs = []
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
p.on('pageerror', (e) => errs.push(String(e)))
await p.goto(url, { waitUntil: 'networkidle' })
// Walk the page once so lazy images load.
await p.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 500) {
    window.scrollTo(0, y)
    await new Promise((r) => setTimeout(r, 50))
  }
})
await p.waitForLoadState('networkidle')
await p.evaluate(() => window.scrollTo(0, 0))
await p.waitForTimeout(600)
await p.screenshot({ path: `${out}-viewport.png` })

const rects = await p.evaluate(() =>
  [...document.querySelectorAll('main > section, footer')].map((s) => {
    const r = s.getBoundingClientRect()
    return [Math.round(r.top + scrollY), Math.round(r.height)]
  }),
)
// Full-page capture resizes the viewport (and so 100svh sections), so stitch viewport captures instead.
await p.addStyleTag({ content: 'header,.skip-link{visibility:hidden!important}' })
const vh = +h
for (const [i, [top, height]] of rects.entries()) {
  const parts = []
  for (let y = 0; y < height; y += vh) {
    await p.evaluate((yy) => window.scrollTo(0, yy), top + y)
    await p.waitForTimeout(250)
    const actual = await p.evaluate(() => scrollY)
    const off = top + y - actual // when the page cannot scroll further
    const hh = Math.min(vh - off, height - y)
    if (hh <= 0) break
    parts.push({ input: await p.screenshot({ clip: { x: 0, y: off, width: +w, height: hh } }), top: y, left: 0 })
  }
  await sharp({ create: { width: +w, height, channels: 3, background: '#fff' } }).composite(parts).png().toFile(`${out}-s${i}.png`)
}
await p.evaluate(() => document.querySelectorAll('style').forEach((s) => s.textContent.includes('header,.skip-link') && s.remove()))
for (let k = 1; k <= +shots; k++) {
  const y = rects[k]?.[0]
  if (y == null) break
  await p.evaluate((yy) => window.scrollTo(0, yy + 2), y)
  await p.waitForTimeout(500)
  await p.screenshot({ path: `${out}-scroll${k}.png` })
}
const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
console.log(JSON.stringify({ blocks: rects.length, overflowX: ov, errors: errs }))
await b.close()
