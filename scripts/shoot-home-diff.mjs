// Homepage visual regression: full-page screenshots, then a pixel diff of two runs.
//   node scripts/shoot-home-diff.mjs shoot <dir> [origin]     -> <dir>/home-<w>.png at 1440, 768, 390
//   node scripts/shoot-home-diff.mjs diff <dirA> <dirB> <out>  -> per width: changed pixels and the rows
//                                                                they fall in, plus a diff image
// Deterministic: the hero shows its still render (?3d=0) and reduced motion is on (no scroll reveals).
import { chromium } from 'playwright'
import sharp from 'sharp'
import fs from 'fs'

const [mode, a, b, c] = process.argv.slice(2)
const WIDTHS = [1440, 768, 390]

if (mode === 'shoot') {
  const origin = (b || 'http://localhost:5192').replace(/\/$/, '')
  fs.mkdirSync(a, { recursive: true })
  const br = await chromium.launch({ args: ['--use-angle=d3d11'] })
  for (const w of WIDTHS) {
    const m = w < 600
    const ctx = await br.newContext({ viewport: { width: w, height: m ? 844 : 900 }, isMobile: m, hasTouch: m, deviceScaleFactor: 1, reducedMotion: 'reduce' })
    const p = await ctx.newPage()
    await p.goto(origin + '/?3d=0', { waitUntil: 'load' })
    // load every lazy image
    await p.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y)
        await new Promise((r) => setTimeout(r, 60))
      }
      window.scrollTo(0, 0)
      const imgs = [...document.images]
      imgs.forEach((i) => (i.loading = 'eager'))
      await Promise.all(imgs.map((i) => i.decode().catch(() => 0)))
    })
    await p.waitForLoadState('networkidle')
    await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => 0))))
    await p.waitForTimeout(1500)
    await p.screenshot({ path: `${a}/home-${w}.png`, fullPage: true })
    console.log('shot', w)
    await ctx.close()
  }
  await br.close()
} else if (mode === 'diff') {
  fs.mkdirSync(c, { recursive: true })
  const report = {}
  for (const w of WIDTHS) {
    const A = sharp(`${a}/home-${w}.png`)
    const B = sharp(`${b}/home-${w}.png`)
    const [ma, mb] = [await A.metadata(), await B.metadata()]
    const H = Math.min(ma.height, mb.height)
    const ra = await sharp(`${a}/home-${w}.png`).extract({ left: 0, top: 0, width: w, height: H }).removeAlpha().raw().toBuffer()
    const rb = await sharp(`${b}/home-${w}.png`).extract({ left: 0, top: 0, width: w, height: H }).removeAlpha().raw().toBuffer()
    const out = Buffer.alloc(w * H * 3)
    let changed = 0
    const rows = []
    for (let y = 0; y < H; y++) {
      let rowChanged = 0
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 3
        const d = Math.abs(ra[i] - rb[i]) + Math.abs(ra[i + 1] - rb[i + 1]) + Math.abs(ra[i + 2] - rb[i + 2])
        const g = ra[i] * 0.3 + ra[i + 1] * 0.59 + ra[i + 2] * 0.11
        if (d > 24) {
          changed++
          rowChanged++
          out[i] = 255
          out[i + 1] = 0
          out[i + 2] = 60
        } else out[i] = out[i + 1] = out[i + 2] = Math.round(g * 0.35 + 160)
      }
      if (rowChanged) rows.push(y)
    }
    // contiguous changed bands
    const bands = []
    for (const y of rows) {
      const last = bands[bands.length - 1]
      if (last && y - last[1] <= 8) last[1] = y
      else bands.push([y, y])
    }
    report[w] = { heightA: ma.height, heightB: mb.height, changedPixels: changed, changedShare: +(changed / (w * H)).toFixed(5), bands }
    await sharp(out, { raw: { width: w, height: H, channels: 3 } }).resize(Math.min(w, 720)).jpeg({ quality: 70 }).toFile(`${c}/diff-${w}.jpg`)
  }
  fs.writeFileSync(`${c}/diff.json`, JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report, null, 1))
}
