// Phase 4 screenshots for docs/phase4/. Usage: node scripts/shoot-phase4.mjs [url] [outDir] [gpu]
// - home-desktop.jpg / home-mobile.jpg: full homepage, stitched from viewport captures after every reveal
//   has played. Stitching repeats a sticky element in every slice, so the Anatomy image is un-pinned for
//   these two captures only (in the page it stays pinned beside the list).
// - section-<n>-<name>-<desktop|mobile>.jpg: each section on its own.
// - colourways-desktop.jpg / colourways-mobile.jpg: Colour Evolution at all six editions.
// - anatomy-desktop.jpg / anatomy-mobile.jpg: Anatomy with no selection and three selected components.
// - newsletter-states.jpg: the footer form empty, invalid and submitted.
import { chromium } from 'playwright'
import sharp from 'sharp'
import fs from 'fs'

const url = process.argv[2] || 'http://localhost:5192/'
const dir = process.argv[3] || 'docs/phase4'
const gpu = process.argv[4] === 'gpu'
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({ args: gpu ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const jpg = (input, file, width) => sharp(input).resize({ width, withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toFile(`${dir}/${file}`)
const NAMES = ['hero', 'colour-evolution', 'design-in-motion', 'anatomy', 'editions', 'lookbook', 'philosophy', 'final-statement', 'footer']

async function open(kind) {
  const mobile = kind === 'mobile'
  const ctx = await b.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile })
  const p = await ctx.newPage()
  await p.goto(url, { waitUntil: 'load' })
  await sleep(1500)
  return { ctx, p, vw: mobile ? 390 : 1440, vh: mobile ? 844 : 900, scale: mobile ? 2 : 1 }
}
async function walk(p) {
  const H = await p.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < H; y += 300) {
    await p.evaluate((v) => scrollTo(0, v), y)
    await sleep(60)
  }
  await p.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {})
  await sleep(2000)
}

// Full page + sections
for (const kind of ['desktop', 'mobile']) {
  const { ctx, p, vw, vh, scale } = await open(kind)
  // On touch devices the live hero loads on idle; give it time so the hero shows the live shoe.
  await sleep(kind === 'mobile' ? 4000 : 2500)
  await walk(p)
  await p.addStyleTag({ content: 'header,.skip-link{visibility:hidden!important} section[aria-labelledby="anat-title"] figure.sticky{position:relative!important;top:auto!important}' })
  await sleep(300)
  const rects = await p.evaluate(() => [...document.querySelectorAll('main > section, footer')].map((s) => [Math.round(s.getBoundingClientRect().top + scrollY), Math.round(s.getBoundingClientRect().height)]))
  const total = rects.at(-1)[0] + rects.at(-1)[1]
  const slices = []
  for (let y = 0; y < total; y += vh) {
    await p.evaluate((v) => scrollTo(0, v), y)
    await sleep(350)
    const actual = await p.evaluate(() => scrollY)
    const off = y - actual
    const hh = Math.min(vh - off, total - y)
    if (hh <= 0) break
    slices.push({ input: await p.screenshot({ clip: { x: 0, y: off, width: vw, height: hh } }), top: y * scale, left: 0 })
  }
  const full = await sharp({ create: { width: vw * scale, height: total * scale, channels: 3, background: '#fff' } }).composite(slices).png().toBuffer()
  await jpg(full, `home-${kind}.jpg`, kind === 'mobile' ? 780 : 1440)
  for (const [i, [top, h]] of rects.entries()) {
    const part = await sharp(full).extract({ left: 0, top: top * scale, width: vw * scale, height: Math.min(h, total - top) * scale }).png().toBuffer()
    await jpg(part, `section-${i + 1}-${NAMES[i] || 'block'}-${kind}.jpg`, kind === 'mobile' ? 780 : 1440)
  }
  await ctx.close()
}

// Colour Evolution: all six editions, viewport captures of the section
for (const kind of ['desktop', 'mobile']) {
  const { ctx, p } = await open(kind)
  const sec = p.locator('section[aria-labelledby="cw-title"]')
  await p.addStyleTag({ content: 'header,.skip-link{visibility:hidden!important}' })
  const pin = () => sec.evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY))
  await pin()
  await sleep(1500)
  const tiles = []
  for (let k = 0; k < 6; k++) {
    // Selected through the element itself, so the page doesn't scroll; the section stays pinned to the top.
    await sec.locator('[role="radio"]').nth(k).evaluate((el) => el.click())
    await pin()
    await sleep(1600)
    tiles.push(await p.screenshot())
  }
  const tw = kind === 'mobile' ? 390 : 720
  const resized = await Promise.all(tiles.map((t) => sharp(t).resize({ width: tw }).png().toBuffer()))
  const th = (await sharp(resized[0]).metadata()).height
  const cols = kind === 'mobile' ? 6 : 3
  const rows = Math.ceil(6 / cols)
  const sheet = await sharp({ create: { width: tw * cols, height: th * rows, channels: 3, background: '#000' } })
    .composite(resized.map((input, i) => ({ input, left: (i % cols) * tw, top: Math.floor(i / cols) * th })))
    .png()
    .toBuffer()
  await jpg(sheet, `colourways-${kind}.jpg`, kind === 'mobile' ? 2340 : 2160)
  await ctx.close()
}

// Anatomy: none + three selections
for (const kind of ['desktop', 'mobile']) {
  const { ctx, p } = await open(kind)
  const an = p.locator('section[aria-labelledby="anat-title"]')
  const parts = an.locator('ol button')
  const shots = []
  await parts.nth(0).evaluate((el, block) => el.scrollIntoView({ block }), kind === 'mobile' ? 'end' : 'center')
  await sleep(2200)
  await p.mouse.move(1, 1)
  shots.push(await p.screenshot())
  for (const k of [2, 5, 6]) {
    await parts.nth(k).evaluate((el, block) => el.scrollIntoView({ block }), kind === 'mobile' ? 'end' : 'center')
    await sleep(400)
    const bb = await parts.nth(k).boundingBox()
    await p.mouse.click(bb.x + 30, bb.y + bb.height / 2)
    await p.mouse.move(1, 1)
    await sleep(900)
    shots.push(await p.screenshot())
  }
  const tw = kind === 'mobile' ? 390 : 720
  const resized = await Promise.all(shots.map((t) => sharp(t).resize({ width: tw }).png().toBuffer()))
  const th = (await sharp(resized[0]).metadata()).height
  const cols = kind === 'mobile' ? 4 : 2
  const sheet = await sharp({ create: { width: tw * cols, height: th * Math.ceil(4 / cols), channels: 3, background: '#000' } })
    .composite(resized.map((input, i) => ({ input, left: (i % cols) * tw, top: Math.floor(i / cols) * th })))
    .png()
    .toBuffer()
  await jpg(sheet, `anatomy-${kind}.jpg`, kind === 'mobile' ? 1560 : 1440)
  await ctx.close()
}

// Newsletter states
{
  const { ctx, p } = await open('desktop')
  const form = p.locator('footer form')
  await form.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await sleep(500)
  const grab = async () => {
    const bb = await form.boundingBox()
    return p.screenshot({ clip: { x: bb.x - 24, y: bb.y - 110, width: bb.width + 48, height: bb.height + 134 } })
  }
  const states = [await grab()]
  await p.locator('footer button[type="submit"]').click()
  await sleep(300)
  await p.locator('#nl').fill('name@example')
  await p.locator('footer button[type="submit"]').click()
  await sleep(300)
  states.push(await grab())
  await p.locator('#nl').fill('name@example.com')
  await p.locator('#nl').press('Enter')
  await sleep(300)
  states.push(await grab())
  const m = await sharp(states[0]).metadata()
  const sheet = await sharp({ create: { width: m.width, height: m.height * 3, channels: 3, background: '#000' } })
    .composite(states.map((input, i) => ({ input, left: 0, top: i * m.height })))
    .png()
    .toBuffer()
  await jpg(sheet, 'newsletter-states.jpg', m.width)
  await ctx.close()
}
await b.close()
console.log('done', fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).length, 'images in', dir)
