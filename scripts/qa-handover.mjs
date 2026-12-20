// QA for the first-visit hand-over from the still image to the live 3D shoe.
//  1. Match: the still (?3d=0) against the live scene held at the hand-over pose, same viewport.
//     Reports the mean difference and the share of stage pixels that differ visibly, plus a diff image.
//  2. Slow first visit: the model response is delayed, the stage is recorded frame by frame (CDP
//     screencast) and every frame is compared with the one before. A jump, flicker or blank frame
//     shows up as a spike. The still must be on screen the whole time before the live scene.
// Usage: node scripts/qa-handover.mjs <baseUrl> <outDir> [delayMs=3000] [desktop|mobile] [gpu]
import { chromium, devices } from 'playwright'
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const [base = 'http://localhost:5192', out = 'handover', delay = '3000', kind = 'desktop', gpu] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const args = gpu ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
const ctxOpts = kind === 'mobile' ? { ...devices['Pixel 7'], deviceScaleFactor: 1 } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }

async function stageClip(p) {
  // The stage is the parent of the canvas / still container.
  return p.evaluate(() => {
    const img = document.querySelector('img[alt*="floating in the studio"]')
    const r = img.closest('.absolute.inset-0').parentElement.getBoundingClientRect()
    // Clamp to the viewport (on phones the stage bleeds to the screen edges).
    const x = Math.max(0, Math.round(r.x))
    const y = Math.max(0, Math.round(r.y))
    return { x, y, width: Math.min(innerWidth, Math.round(r.right)) - x, height: Math.min(innerHeight, Math.round(r.bottom)) - y }
  })
}
async function raw(buf, clip) {
  const img = sharp(buf)
  return (clip ? img.extract({ left: clip.x, top: clip.y, width: clip.width, height: clip.height }) : img).removeAlpha().raw().toBuffer({ resolveWithObject: true })
}
function compare(a, b) {
  let sum = 0
  let visible = 0
  const n = a.data.length / 3
  for (let i = 0; i < a.data.length; i += 3) {
    const d = (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2])) / 3
    sum += d
    if (d > 12) visible++
  }
  return { mean: +(sum / n).toFixed(2), visiblePct: +((visible / n) * 100).toFixed(2) }
}

const b = await chromium.launch({ args })
const result = { kind }

// ---- 1. still vs live at the hand-over pose ----
{
  const ctx = await b.newContext(ctxOpts)
  const p = await ctx.newPage()
  await p.goto(base + '/?3d=0', { waitUntil: 'networkidle' })
  await p.waitForTimeout(2500)
  const clip = await stageClip(p)
  const still = await p.screenshot({ clip })
  await p.goto(base + '/?3d=1', { waitUntil: 'load' })
  await p.waitForFunction(() => window.__aerformHero?.liveAt, null, { timeout: 30000 })
  await p.evaluate(() => window.__aerformHero.takeOver({ delay: 1e6 })) // hold the hand-over pose
  await p.waitForTimeout(1500)
  const live = await p.screenshot({ clip })
  await sharp(still).toFile(`${out}/${kind}-match-still.png`)
  await sharp(live).toFile(`${out}/${kind}-match-live.png`)
  const A = await raw(still)
  const B = await raw(live)
  result.match = compare(A, B)
  // Amplified difference image (x4) for inspection.
  const diff = Buffer.alloc(A.data.length)
  for (let i = 0; i < diff.length; i++) diff[i] = Math.min(255, Math.abs(A.data[i] - B.data[i]) * 4)
  await sharp(diff, { raw: { width: A.info.width, height: A.info.height, channels: 3 } }).png().toFile(`${out}/${kind}-match-diff.png`)
  await ctx.close()
}

// ---- 2. slow first visit, recorded ----
{
  const ctx = await b.newContext(ctxOpts)
  await ctx.route('**/aerform-01.glb', async (route) => {
    await new Promise((r) => setTimeout(r, +delay))
    await route.continue()
  })
  const p = await ctx.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(String(e)))
  const cdp = await ctx.newCDPSession(p)
  const frames = []
  cdp.on('Page.screencastFrame', async (f) => {
    frames.push({ t: f.metadata.timestamp, data: Buffer.from(f.data, 'base64') })
    await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 })
  const t0 = Date.now() / 1000
  await p.goto(base + (kind === 'mobile' ? '/?3d=1' : '/'), { waitUntil: 'load' })
  const clip = await stageClip(p)
  await p.waitForFunction(() => window.__aerformHero?.liveAt, null, { timeout: 60000 })
  const { readyAt, liveAt } = await p.evaluate(() => window.__aerformHero)
  await p.waitForTimeout(1500)
  await cdp.send('Page.stopScreencast')
  // Frames from 300 ms after the still's entrance finished (it animates before that by design) to 1 s after hand-over.
  const navStart = frames.length ? frames[0].t : t0
  const winStart = navStart + Math.min(1.9, liveAt / 1000 - 0.25)
  const winEnd = navStart + liveAt / 1000 + 1.0
  const win = frames.filter((f) => f.t >= winStart && f.t <= winEnd)
  let prev = null
  let maxStep = { mean: 0 }
  let maxAt = 0
  const steps = []
  for (const f of win) {
    const cur = await raw(f.data, clip)
    if (prev) {
      const c = compare(prev, cur)
      steps.push(c.mean)
      if (c.mean > maxStep.mean) {
        maxStep = c
        maxAt = f.t - navStart
      }
    }
    prev = cur
  }
  // Save the frames around the hand-over as a strip.
  const around = win.filter((f) => Math.abs(f.t - (navStart + liveAt / 1000)) < 0.8)
  const pick = around.filter((_, i) => i % Math.max(1, Math.floor(around.length / 6)) === 0).slice(0, 6)
  if (pick.length) {
    const tiles = await Promise.all(pick.map((f) => sharp(f.data).extract({ left: clip.x, top: clip.y, width: clip.width, height: clip.height }).resize({ width: 360 }).toBuffer({ resolveWithObject: true })))
    const h = tiles[0].info.height
    await sharp({ create: { width: 368 * tiles.length, height: h, channels: 3, background: '#000' } })
      .composite(tiles.map((t, i) => ({ input: t.data, left: i * 368, top: 0 })))
      .jpeg({ quality: 85 })
      .toFile(`${out}/${kind}-handover-strip.jpg`)
  }
  result.slowVisit = {
    modelDelayMs: +delay,
    readyMs: Math.round(readyAt),
    handOverMs: Math.round(liveAt),
    framesInWindow: win.length,
    maxFrameStep: maxStep,
    maxStepAtS: +maxAt.toFixed(2),
    medianFrameStep: steps.sort((x, y) => x - y)[Math.floor(steps.length / 2)] ?? null,
    errors: errs,
  }
  await ctx.close()
}
console.log(JSON.stringify(result, null, 1))
await b.close()
