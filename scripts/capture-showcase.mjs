// Frame-by-frame capture of a /showcase sequence. Deterministic: every frame is rendered for an exact
// time through window.__aerform.renderFrame(t), whatever the machine's speed.
// Writes numbered PNGs; assemble them into a video with any encoder, e.g.
//   ffmpeg -framerate 30 -i out/%04d.png -c:v libx264 -pix_fmt yuv420p -crf 16 reel.mp4
// Usage: node scripts/capture-showcase.mjs <baseUrl> <outDir> [seq=reveal] [format=vertical] [cw=chalk] [fps=30] [ui=clean] [frames=all|t1,t2,...] [gpu]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const [base = 'http://localhost:5192', out = 'capture', seq = 'reveal', format = 'vertical', cw = 'chalk', fps = '30', ui = 'clean', frames = 'all', gpu] =
  process.argv.slice(2)
mkdirSync(out, { recursive: true })
const size = format === 'vertical' ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 }
const args = gpu ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
const b = await chromium.launch({ args })
const p = await b.newPage({ viewport: size, deviceScaleFactor: 1 })
const errs = []
p.on('pageerror', (e) => errs.push(String(e)))
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()))
await p.goto(`${base}/showcase?format=${format}&seq=${seq}&cw=${cw}&ui=${ui}&capture=1`, { waitUntil: 'networkidle' })
await p.waitForFunction(() => window.__aerform?.ready, null, { timeout: 60000 })
await p.evaluate(() => document.fonts.ready)
const duration = await p.evaluate(() => window.__aerform.state().duration)
const times = frames === 'all' ? Array.from({ length: Math.round(duration * +fps) + 1 }, (_, i) => i / +fps) : frames.split(',').map(Number)
for (const [i, t] of times.entries()) {
  await p.evaluate((tt) => window.__aerform.renderFrame(tt), t)
  await p.screenshot({ path: `${out}/${String(i).padStart(4, '0')}.png` })
}
console.log(JSON.stringify({ seq, format, cw, frames: times.length, duration, errors: errs }))
await b.close()
