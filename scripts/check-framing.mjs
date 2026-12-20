// Framing check for the showcase: renders sequence frames on a flat green matte, finds the shoe's
// bounding box in each, and fails if any frame comes closer to the edge than the safe margins.
// Macro shots in the `details` sequence crop on purpose and are only reported, not checked.
// Usage: node scripts/check-framing.mjs <baseUrl> [format=vertical] [gpu]
import { chromium } from 'playwright'
import sharp from 'sharp'

const [base = 'http://localhost:5192', format = 'vertical', gpu] = process.argv.slice(2)
const size = format === 'vertical' ? { width: 540, height: 960 } : { width: 960, height: 540 }
// Safe margins as a share of the frame: [left, right, top, bottom].
const SAFE = format === 'vertical' ? [0.05, 0.05, 0.1, 0.1] : [0.05, 0.05, 0.08, 0.08]
const args = gpu ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
const b = await chromium.launch({ args })
const p = await b.newPage({ viewport: size, deviceScaleFactor: 1 })

async function bbox(buf) {
  const { data, info } = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  let x0 = info.width, y0 = info.height, x1 = -1, y1 = -1
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 3
      const [r, g, bl] = [data[i], data[i + 1], data[i + 2]]
      const matte = g > r + 40 && g > bl + 40 // green, including the shadow on green
      if (!matte) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  return { l: x0 / info.width, r: 1 - (x1 + 1) / info.width, t: y0 / info.height, b: 1 - (y1 + 1) / info.height, w: (x1 - x0 + 1) / info.width, h: (y1 - y0 + 1) / info.height }
}

const report = {}
let fail = false
for (const [seq, step, checked] of [['reveal', 0.25, true], ['turntable', 8 / 36, true], ['colourways', 0.5, true], ['details', 0.5, false]]) {
  await p.goto(`${base}/showcase?format=${format}&seq=${seq}&cw=graphite&capture=1&matte=1`, { waitUntil: 'networkidle' })
  await p.waitForFunction(() => window.__aerform?.ready, null, { timeout: 60000 })
  const dur = await p.evaluate(() => window.__aerform.state().duration)
  let worst = { margin: 1 }
  let maxW = 0
  let maxH = 0
  for (let t = 0; t <= dur + 1e-6; t += step) {
    await p.evaluate((tt) => window.__aerform.renderFrame(tt), t)
    const bb = await bbox(await p.screenshot())
    maxW = Math.max(maxW, bb.w)
    maxH = Math.max(maxH, bb.h)
    const m = Math.min(bb.l - SAFE[0], bb.r - SAFE[1], bb.t - SAFE[2], bb.b - SAFE[3])
    if (m < worst.margin) worst = { margin: +m.toFixed(3), t: +t.toFixed(2), bb: Object.fromEntries(Object.entries(bb).map(([k, v]) => [k, +v.toFixed(3)])) }
  }
  report[seq] = { checked, maxWidthShare: +maxW.toFixed(3), maxHeightShare: +maxH.toFixed(3), worst }
  if (checked && worst.margin < 0) fail = true
}
console.log(JSON.stringify({ format, safe: SAFE, pass: !fail, report }, null, 1))
await b.close()
