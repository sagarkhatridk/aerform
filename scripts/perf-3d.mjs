// Load and runtime cost of the live 3D hero, measured in desktop Chromium (headless).
// These are NOT real-device results: a phone-sized window on a desktop GPU says nothing about a phone.
// Usage: node scripts/perf-3d.mjs <baseUrl> [runs=3] [gpu]
//
// Per cold run (fresh browser context, empty cache):
//   - main-thread long tasks (>50 ms) from navigation until 1 s after the live scene is ready;
//   - time until the live scene reports ready; bytes transferred for the 3D code and model;
//   - frames the scene processes in 2 s on-screen, then in 2 s scrolled off-screen (should be 0);
//   - JS heap after ready (Chromium only).
import { chromium } from 'playwright'

const [base = 'http://localhost:5192', runs = '3', gpu] = process.argv.slice(2)
const args = gpu ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-precise-memory-info'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info']
const out = []
for (let i = 0; i < +runs; i++) {
  // A fresh browser per run: no HTTP cache and no GPU shader cache, i.e. a genuine first visit.
  const b = await chromium.launch({ args })
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } })
  await ctx.addInitScript(() => {
    window.__longtasks = []
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__longtasks.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true })
  })
  const p = await ctx.newPage()
  const cdp = await ctx.newCDPSession(p)
  await cdp.send('Performance.enable')
  const taskSeconds = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value
  await p.goto(base + '/', { waitUntil: 'load' })
  await p.waitForFunction(() => window.__aerformHero?.stats, null, { timeout: 30000 })
  await p.waitForTimeout(3500) // past the hand-over
  // Main-thread busy share over 3 s: live shoe idling on screen, then scrolled out of view.
  const c0 = await taskSeconds()
  await p.waitForTimeout(3000)
  const c1 = await taskSeconds()
  await p.evaluate(() => window.scrollTo(0, innerHeight * 2.5))
  await p.waitForTimeout(600)
  const c2 = await taskSeconds()
  await p.waitForTimeout(3000)
  const c3 = await taskSeconds()
  await p.evaluate(() => window.scrollTo(0, 0))
  await p.waitForTimeout(600)
  const cpu = { cpuOnScreenPct: Math.round(((c1 - c0) / 3) * 100), cpuOffScreenPct: Math.round(((c3 - c2) / 3) * 100) }
  const r = await p.evaluate(async () => {
    const wait = (ms) => new Promise((res) => setTimeout(res, ms))
    const ready = window.__aerformHero.readyAt
    const lt = window.__longtasks.filter(([s]) => s < ready + 1000)
    const res = performance.getEntriesByType('resource').filter((e) => /ShoeStage|aerform-01\.glb/.test(e.name))
    const f0 = window.__aerformHero.stats().frames
    await wait(2000)
    const f1 = window.__aerformHero.stats().frames
    window.scrollTo(0, innerHeight * 2.5)
    await wait(600) // IntersectionObserver settles
    const f2 = window.__aerformHero.stats().frames
    await wait(2000)
    const f3 = window.__aerformHero.stats().frames
    window.scrollTo(0, 0)
    await wait(600)
    const f4 = window.__aerformHero.stats().frames
    await wait(1000)
    const f5 = window.__aerformHero.stats().frames
    return {
      readyMs: Math.round(ready),
      longTasks: lt.length,
      longTaskTotalMs: lt.reduce((a, [, d]) => a + d, 0),
      longestTaskMs: Math.max(0, ...lt.map(([, d]) => d)),
      kb3d: Math.round(res.reduce((a, e) => a + e.transferSize, 0) / 1024),
      framesOnScreen2s: f1 - f0,
      framesOffScreen2s: f3 - f2,
      framesAfterReturn1s: f5 - f4,
      heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
      ...window.__aerformHero.stats(),
      marks: performance.getEntriesByType('mark').filter((m) => m.name.startsWith('aer:')).map((m) => `${m.name.slice(4)} ${Math.round(m.startTime)}`).join(', '),
      tasks: lt.map(([s, d]) => `${s}+${d}`).join(' '),
    }
  })
  out.push({ ...r, ...cpu })
  await b.close()
}
console.log(JSON.stringify(out))
