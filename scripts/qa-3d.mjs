// QA for the live 3D hero: load policy, time to first live frame, colourway switching, drag and idle,
// frame rate, console errors and the still-render fallback.
// Usage: node scripts/qa-3d.mjs <baseUrl> <outDir> [desktop|tablet|mobile] [gpu]
//   gpu: try the machine's GPU (headed-equivalent flags) instead of SwiftShader software rendering.
import { chromium, devices } from 'playwright'
import { mkdirSync } from 'node:fs'

const [base = 'http://localhost:5192', out = 'docs/phase3', kind = 'desktop', gpu] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const ctxOpts = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  tablet: { ...devices['iPad (gen 7)'], deviceScaleFactor: 1 },
  mobile: { ...devices['Pixel 7'], deviceScaleFactor: 1 },
}[kind]
const args = gpu ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
const b = await chromium.launch({ args, headless: true })
const ctx = await b.newContext(ctxOpts)
const p = await ctx.newPage()
const errs = []
const warns = []
p.on('console', (m) => (m.type() === 'error' ? errs.push(m.text()) : m.type() === 'warning' && warns.push(m.text())))
p.on('pageerror', (e) => errs.push(String(e)))
const reqs = []
p.on('request', (r) => reqs.push({ url: r.url(), t: Date.now() }))

const t0 = Date.now()
await p.goto(base + '/', { waitUntil: 'load' })
const loadMs = Date.now() - t0
const renderer = await p.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl2')
  const ext = gl?.getExtension('WEBGL_debug_renderer_info')
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER)
})
const has3dAtLoad = reqs.some((r) => /ShoeStage|aerform-01\.glb/.test(r.url))
await p.screenshot({ path: `${out}/${kind}-0-initial.png` })

// Live? (desktop: eager; touch: after first touch or idle)
let ready = null
try {
  await p.waitForFunction(() => window.__aerformHero, null, { timeout: 30000 })
  ready = await p.evaluate(() => window.__aerformHero.readyAt)
} catch {}
const glbReq = reqs.find((r) => /aerform-01\.glb/.test(r.url))
await p.waitForTimeout(3200) // reveal finishes
await p.screenshot({ path: `${out}/${kind}-1-live.png` })
const ledeH = () => p.evaluate(() => { const l = document.querySelector('.lede'); const r = l.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(l.nextElementSibling.getBoundingClientRect().width), innerWidth, document.documentElement.clientWidth] })
const ledeLive = await ledeH()

// Frame rate over 3 s (requestAnimationFrame cadence while the scene renders).
const fps = await p.evaluate(
  () =>
    new Promise((res) => {
      let n = 0
      const s = performance.now()
      const f = () => (performance.now() - s < 3000 ? (n++, requestAnimationFrame(f)) : res(Math.round((n / (performance.now() - s)) * 1000)))
      requestAnimationFrame(f)
    }),
)

// Colourways via the chips.
const chips = await p.$$('[aria-label="Choose an edition"] button')
for (const [i, c] of chips.entries()) {
  if (i === 0) continue
  await c.click()
  await p.waitForTimeout(kind === 'desktop' ? 1800 : 2200)
  await p.screenshot({ path: `${out}/${kind}-2-cw${i}.png` })
}
// Mid-transition frame (wipe) back to chalk.
await chips[0].click()
await p.waitForTimeout(500)
await p.screenshot({ path: `${out}/${kind}-3-wipe.png` })
await p.waitForTimeout(1500)

// Drag (mouse on desktop; touch is emulated as pointer events by Playwright's mouse on touch devices too).
const stage = await p.$('[role="img"]')
let dragOk = false
if (stage) {
  const bb = await stage.boundingBox()
  const cx = bb.x + bb.width / 2
  const cy = bb.y + bb.height / 2
  await p.mouse.move(cx, cy)
  await p.mouse.down()
  for (let k = 1; k <= 12; k++) await p.mouse.move(cx + k * 25, cy, { steps: 2 })
  await p.mouse.up()
  await p.waitForTimeout(400)
  await p.screenshot({ path: `${out}/${kind}-4-dragged.png` })
  await p.waitForTimeout(5500)
  await p.screenshot({ path: `${out}/${kind}-5-rest.png` })
  dragOk = true
}
const ledeEnd = await ledeH()
const overflowX = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)

// Fallback: ?3d=0 never loads the 3D chunk or the model.
const p2 = await ctx.newPage()
const reqs2 = []
p2.on('request', (r) => reqs2.push(r.url()))
const errs2 = []
p2.on('pageerror', (e) => errs2.push(String(e)))
await p2.goto(base + '/?3d=0', { waitUntil: 'networkidle' })
await p2.waitForTimeout(4000)
await p2.screenshot({ path: `${out}/${kind}-6-fallback.png` })
const fb3d = reqs2.some((u) => /ShoeStage|aerform-01\.glb/.test(u))

console.log(
  JSON.stringify(
    {
      kind,
      renderer,
      loadEventMs: loadMs,
      threeRequestedBeforeLoadEvent: has3dAtLoad,
      glbRequestedAfterMs: glbReq ? glbReq.t - t0 : null,
      liveReadyMsFromMount: ready && Math.round(ready),
      fps,
      chips: chips.length,
      dragOk,
      overflowX,
      ledeHeightLiveEnd: [ledeLive, ledeEnd],
      fallbackLoaded3d: fb3d,
      errors: errs.concat(errs2),
      warnings: warns.filter((w) => !/GPU stall|Automatic fallback to software WebGL/.test(w)).slice(0, 8),
    },
    null,
    1,
  ),
)
await b.close()
