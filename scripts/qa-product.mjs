// Product page QA (Phase 5). Runs against a served build: node scripts/qa-product.mjs [origin] [gpu]
// Checks behaviour, the live 3D materials (read back from the scene) and storage. It does not measure
// real-device performance: it runs in desktop Chromium, with phones emulated.
import { chromium } from 'playwright'
import fs from 'fs'
import { REGIONS, OPTIONS, designKey, partOverrides } from '../src/data/customise.js'
import { COLOURWAYS, COLOURWAY_BY_ID } from '../src/data/colourways.js'

const origin = (process.argv[2] || 'http://localhost:5192').replace(/\/$/, '')
const gpu = process.argv[3] === 'gpu'
const b = await chromium.launch({ args: gpu ? ['--use-angle=d3d11', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const out = { origin, gpu, checks: {}, fails: [], notes: [] }
const fail = (m) => (out.fails.push(m), console.log('FAIL', m))
const note = (k, v) => ((out.checks[k] = v), console.log(k, typeof v === 'object' ? JSON.stringify(v) : v))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const allErrors = []

async function open(path, { width = 1440, reduced = false, storage = null, args = {} } = {}) {
  const mobile = width < 600
  const ctx = await b.newContext({ viewport: { width, height: mobile ? 844 : 900 }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: mobile ? 2 : 1, reducedMotion: reduced ? 'reduce' : 'no-preference', ...args })
  if (storage) await ctx.addInitScript((s) => { if (!sessionStorage.getItem('__seeded')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('__seeded', '1') } }, storage)
  await ctx.addInitScript(() => {
    window.__cls = 0
    new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.__cls += e.value))).observe({ type: 'layout-shift', buffered: true })
  })
  const p = await ctx.newPage()
  const errors = []
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  p.on('pageerror', (e) => errors.push(String(e)))
  await p.goto(origin + path, { waitUntil: 'load' })
  return { ctx, p, errors, done: async () => (allErrors.push(...errors.map((e) => `${path}@${width}: ${e}`)), await ctx.close()) }
}
const live = (p, t = 40000) => p.waitForFunction(() => document.querySelector('[data-viewer-state]')?.dataset.viewerState === 'live' && window.__aerformProduct?.ctl?.inspect, null, { timeout: t })
const inspect = (p) => p.evaluate(() => window.__aerformProduct.ctl.inspect())
// Waits until no colour transition or highlight fade is running (and, if given, the shoe shows `key`).
// A short pause first, so a change just requested has started before "settled" is read.
const settle = async (p, key = null) => {
  await sleep(120)
  await p.waitForFunction((k) => { const i = window.__aerformProduct.ctl.inspect(); return (!k || i.key === k) && i.progress >= 1 && Object.values(i.parts).every((x) => x.dim === 0 || x.dim === 1) }, key, { timeout: 8000 })
}
const hex = (c) => c.toLowerCase()
// Expected live specs for a design (same defaults as shoeMaterials.targetOf).
function expected(base, overrides) {
  const cw = COLOURWAY_BY_ID[base]
  const ov = partOverrides({ base, overrides })
  const textile = ['upper', 'lining', 'tongue', 'tongueTrim', 'heelTab', 'laces']
  return Object.fromEntries(Object.entries(cw.parts).map(([part, s0]) => {
    const s = { ...s0, ...(ov[part] || {}) }
    return [part, { color: hex(s.color), roughness: s.roughness ?? 1, metalness: s.metalness ?? 0, clearcoat: s.clearcoat ?? 0, sheen: textile.includes(part) ? s.sheen ?? 0.25 : 0 }]
  }))
}
function compare(live, exp) {
  const bad = []
  for (const [part, e] of Object.entries(exp)) {
    const l = live.parts[part]
    if (l.color !== e.color) bad.push(`${part} colour ${l.color}≠${e.color}`)
    for (const k of ['roughness', 'metalness', 'clearcoat', 'sheen']) if (Math.abs(l[k] - e[k]) > 0.002) bad.push(`${part} ${k} ${l[k]}≠${e[k]}`)
  }
  return bad
}
const bagLines = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('aerform.bag') || '[]'))
const headerCount = (p) => p.evaluate(() => +document.querySelector('[data-bag-count]')?.dataset.bagCount)

// ---------- 4. six editions: page, code, price, live materials; picker switches without scroll jump ----------
{
  const { p, done } = await open('/product/aerform-01-chalk')
  await live(p)
  const res = []
  for (const cw of COLOURWAYS) {
    await p.goto(`${origin}/product/aerform-01-${cw.id}`, { waitUntil: 'load' })
    await live(p)
    await settle(p)
    const i = await inspect(p)
    const h1 = await p.textContent('h1')
    const code = await p.textContent('[data-design-code]')
    const bad = compare(i, expected(cw.id, {}))
    res.push({ cw: cw.id, key: i.key, code, h1ok: h1.includes(cw.name), bad: bad.length })
    if (i.key !== cw.id || code.trim() !== cw.code || !h1.includes(cw.name) || bad.length) fail(`edition ${cw.id}: key ${i.key} code ${code} ${bad.join('; ')}`)
  }
  note('4 editions (direct load)', res)
  // Picker: click each chip, URL and materials follow, scroll position kept.
  await p.goto(`${origin}/product/aerform-01-chalk`, { waitUntil: 'load' })
  await live(p)
  await p.evaluate(() => window.scrollTo(0, 120))
  const pick = []
  for (const cw of [...COLOURWAYS.slice(1), COLOURWAYS[0]]) {
    await p.click(`[role=radiogroup][aria-labelledby=edition-label] [aria-label^="${cw.code}"]`)
    await p.waitForURL(`**/product/aerform-01-${cw.id}`)
    await settle(p, cw.id)
    const i = await inspect(p)
    const y = await p.evaluate(() => scrollY)
    pick.push(`${cw.id}:${i.key === cw.id && !compare(i, expected(cw.id, {})).length ? 'ok' : 'BAD'}:y${y}`)
    if (i.key !== cw.id || compare(i, expected(cw.id, {})).length) fail(`picker ${cw.id}`)
    if (Math.abs(y - 120) > 2) fail(`picker ${cw.id}: scroll jumped to ${y}`)
  }
  note('4 editions (picker)', pick.join(' '))
  await done()
}

// ---------- 5/6. every region and option, highlight, reset region, reset all ----------
{
  const { p, done } = await open('/studio/aerform-01-graphite')
  await live(p)
  if (!p.url().endsWith('/product/aerform-01-graphite')) fail(`studio redirect: ${p.url()}`)
  const studioOpen = await p.isVisible('#studio')
  if (!studioOpen) fail('studio redirect did not open the Studio')
  let checked = 0
  const issues = []
  const regionShots = {}
  for (const r of REGIONS) {
    await p.click(`[data-region=${r.id}]`)
    await sleep(80)
    await settle(p)
    let i = await inspect(p)
    // highlight: the region's parts full, every other part dimmed
    const dimOk = Object.entries(i.parts).every(([part, v]) => v.dim === (r.parts.includes(part) ? 0 : 1))
    if (!dimOk) issues.push(`${r.id}: highlight ${JSON.stringify(Object.fromEntries(Object.entries(i.parts).map(([k, v]) => [k, v.dim])))}`)
    regionShots[r.id] = i.view.cam.fov
    const shown = await p.$$eval('[data-options] [role=radio]', (els) => els.map((e) => e.dataset.option))
    const want = OPTIONS[r.id].map((o) => o.id)
    if (shown.join() !== want.join()) issues.push(`${r.id}: options shown ${shown} ≠ ${want}`)
    for (const o of OPTIONS[r.id]) {
      await p.click(`[data-options] [data-option=${o.id}]`)
      await settle(p)
      i = await inspect(p)
      const ov = o.from.includes('graphite') ? {} : { [r.id]: o.id }
      const wantKey = designKey({ base: 'graphite', overrides: ov })
      const bad = compare(i, expected('graphite', ov))
      if (i.key !== wantKey || bad.length) issues.push(`${r.id}/${o.id}: key ${i.key}≠${wantKey} ${bad.join('; ')}`)
      const checkedOpt = await p.getAttribute(`[data-options] [data-option=${o.id}]`, 'aria-checked')
      if (checkedOpt !== 'true') issues.push(`${r.id}/${o.id}: radio not checked`)
      checked++
    }
    // reset region -> back to the edition's own part
    const resetBtn = p.locator('#studio-options button', { hasText: 'Reset' })
    if (await resetBtn.isEnabled()) await resetBtn.click()
    await settle(p)
    i = await inspect(p)
    if (i.key !== 'graphite' || compare(i, expected('graphite', {})).length) issues.push(`${r.id}: reset region left ${i.key}`)
  }
  note('5 regions × options checked on the live shoe', `${checked} options, ${REGIONS.length} regions`)
  // reset all: three changes, then reset
  for (const [rid, oid] of [['laces', 'chalk'], ['eyelets', 'silver'], ['midsole', 'chalk']]) {
    await p.click(`[data-region=${rid}]`)
    await p.click(`[data-options] [data-option=${oid}]`)
  }
  await settle(p)
  let i = await inspect(p)
  const k3 = i.key
  await p.click('[data-reset-all]')
  await settle(p)
  i = await inspect(p)
  if (k3 !== 'graphite|eyelets:silver,laces:chalk,midsole:chalk' || i.key !== 'graphite' || compare(i, expected('graphite', {})).length) issues.push(`reset all: ${k3} -> ${i.key}`)
  note('6 reset region / reset all', issues.filter((x) => x.includes('reset')).length ? 'FAIL' : 'ok')
  // highlight toggle off -> nothing dimmed; closing the Studio -> nothing dimmed
  await p.click('#studio button[aria-pressed]')
  await settle(p)
  i = await inspect(p)
  if (Object.values(i.parts).some((v) => v.dim !== 0)) issues.push('highlight toggle off still dims')
  if (issues.length) issues.forEach((x) => fail('studio ' + x))
  await done()
}

// ---------- 7. rotate, zoom, reset (pointer + buttons + keyboard) ----------
{
  const { p, done } = await open('/product/aerform-01-chalk')
  await live(p)
  const box = await p.locator('[data-viewer-state] [tabindex="0"]').boundingBox()
  const i0 = await inspect(p)
  await p.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5)
  await p.mouse.down()
  await p.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.5, { steps: 8 })
  await p.mouse.up()
  await sleep(1500)
  const i1 = await inspect(p)
  await p.click('[aria-label="Zoom in"]')
  await p.click('[aria-label="Zoom in"]')
  await sleep(600)
  const i2 = await inspect(p)
  await sleep(3500) // no return to rest in product mode
  const i2b = await inspect(p)
  await p.click('[aria-label="Reset view"]')
  await sleep(1300)
  const i3 = await inspect(p)
  // keyboard
  await p.focus('[data-viewer-state] [tabindex="0"]')
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('+')
  await sleep(500)
  const i4 = await inspect(p)
  await p.keyboard.press('0')
  await sleep(1300)
  const i5 = await inspect(p)
  // wheel: page scrolls without a modifier; Ctrl+wheel zooms
  const y0 = await p.evaluate(() => scrollY)
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await p.mouse.wheel(0, 200)
  await sleep(300)
  const y1 = await p.evaluate(() => scrollY)
  await p.evaluate(() => window.scrollTo(0, 0))
  await sleep(200)
  await p.keyboard.down('Control')
  await p.mouse.wheel(0, -300)
  await p.keyboard.up('Control')
  await sleep(300)
  const i6 = await inspect(p)
  const r = {
    dragTurned: +(i1.view.yaw - i0.view.yaw).toFixed(2),
    zoomIn: +i2.view.zoom.toFixed(2),
    staysTurned: Math.abs(i2b.view.yaw - i1.view.yaw) < 0.5 || i2b.view.autoTurn === 1,
    resetYawFull: Math.abs(Math.sin(i3.view.yaw / 2)) < 0.01,
    resetZoom: i3.view.zoom,
    keyTurn: +(i4.view.yaw - i3.view.yaw).toFixed(2),
    keyPitch: +i4.view.pitch.toFixed(2),
    keyZoom: +i4.view.zoom.toFixed(2),
    key0Reset: i5.view.zoom === 1 && Math.abs(i5.view.pitch) < 0.01,
    wheelScrollsPage: y1 > y0,
    ctrlWheelZoom: +i6.view.zoom.toFixed(2),
  }
  note('7 rotate/zoom/reset', r)
  if (r.dragTurned < 0.3 || r.zoomIn < 1.5 || !r.resetYawFull || r.resetZoom !== 1 || r.keyTurn < 0.3 || r.keyPitch <= 0 || r.keyZoom <= 1 || !r.key0Reset || !r.wheelScrollsPage || r.ctrlWheelZoom <= 1) fail('viewer controls ' + JSON.stringify(r))
  // only one canvas; frames stop off screen
  const canvases = await p.$$eval('canvas', (c) => c.length)
  const f0 = await p.evaluate(() => window.__aerformProduct.stats().frames)
  await sleep(500)
  const f1 = await p.evaluate(() => window.__aerformProduct.stats().frames)
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await sleep(600)
  const g0 = await p.evaluate(() => window.__aerformProduct.stats().frames)
  await sleep(1500)
  const g1 = await p.evaluate(() => window.__aerformProduct.stats().frames)
  note('one canvas / frames on screen / frames off screen', { canvases, onScreen: f1 - f0, offScreen: g1 - g0 })
  if (canvases !== 1) fail(`canvases ${canvases}`)
  if (g1 - g0 > 0) fail(`frames rendered off screen: ${g1 - g0}`)
  await done()
}

// ---------- 8-12. size validation, quantity, add, multiple designs, persistence ----------
{
  const { p, done, ctx } = await open('/product/aerform-01-chalk')
  await live(p)
  await p.evaluate(() => localStorage.removeItem('aerform.bag'))
  // 8: no size
  await p.click('[data-add]')
  await sleep(200)
  const v = await p.evaluate(() => ({
    error: document.getElementById('size-error')?.textContent,
    invalid: document.querySelector('[data-sizes]')?.getAttribute('aria-invalid'),
    focus: document.activeElement?.closest('[data-sizes]') ? 'size' : document.activeElement?.tagName,
    bag: localStorage.getItem('aerform.bag'),
    drawer: !!document.querySelector('[aria-labelledby=bag-title]:not([hidden])') && !document.querySelector('[role=dialog][aria-labelledby=bag-title]')?.closest('[hidden]'),
  }))
  note('8 size validation', v)
  if (!v.error || v.invalid !== 'true' || v.focus !== 'size' || (v.bag && JSON.parse(v.bag).length) || v.drawer) fail('size validation ' + JSON.stringify(v))
  await p.click('[data-sizes] [role=radio]:has-text("42")')
  const errGone = await p.evaluate(() => !document.getElementById('size-error')?.textContent)
  if (!errGone) fail('size error not cleared after choosing')
  // 9: quantity 1..10
  for (let k = 0; k < 12; k++) if (await p.isEnabled('[aria-label="Increase quantity"]')) await p.click('[aria-label="Increase quantity"]')
  const qMax = await p.textContent('[data-qty]')
  const incDisabled = !(await p.isEnabled('[aria-label="Increase quantity"]'))
  for (let k = 0; k < 8; k++) await p.click('[aria-label="Decrease quantity"]')
  const q2 = await p.textContent('[data-qty]')
  note('9 quantity', { max: qMax, plusDisabledAtMax: incDisabled, afterEightDown: q2 })
  if (qMax.trim() !== '10' || !incDisabled || q2.trim() !== '2') fail('quantity')
  // 10: add -> drawer, status, header count
  await p.click('[data-add]')
  await p.waitForSelector('[role=dialog][aria-labelledby=bag-title]', { state: 'visible' })
  await sleep(700)
  const a = await p.evaluate(() => ({
    status: document.querySelector('[role=dialog] [role=status]')?.textContent,
    focus: document.activeElement?.getAttribute('aria-label'),
    lines: JSON.parse(localStorage.getItem('aerform.bag')).map((l) => `${l.key}|${l.size}|${l.qty}`),
  }))
  a.count = await headerCount(p)
  note('10 add to bag', a)
  if (!a.status?.includes('Added') || a.count !== 2 || a.lines.join() !== 'chalk|42|2' || a.focus !== 'Close bag') fail('add to bag ' + JSON.stringify(a))
  // Escape closes, focus returns to Add
  await p.keyboard.press('Escape')
  await sleep(700)
  const back = await p.evaluate(() => ({ hidden: document.querySelector('[role=dialog][aria-labelledby=bag-title]')?.closest('[hidden]') !== null, focus: document.activeElement?.hasAttribute('data-add') }))
  if (!back.hidden || !back.focus) fail('drawer escape/focus ' + JSON.stringify(back))
  // 11: a custom design (separate line, with a 3D thumbnail), same edition other size, same again (merges)
  await p.click('[aria-label="Decrease quantity"]') // qty 1
  await p.click('button[aria-controls=studio]')
  await p.click('[data-region=laces]')
  await p.click('[data-options] [data-option=graphite]')
  await settle(p)
  await p.click('[data-add]')
  await sleep(800)
  await p.keyboard.press('Escape')
  await p.click('[data-reset-all]')
  await p.click('[data-sizes] [role=radio]:has-text("43")')
  await p.click('[data-add]')
  await sleep(800)
  await p.keyboard.press('Escape')
  await p.click('[data-sizes] [role=radio]:has-text("42")')
  await p.click('[data-add]')
  await sleep(800)
  let lines = await bagLines(p)
  const summary = lines.map((l) => `${l.key}|${l.size}|${l.qty}|${l.thumb ? 'thumb' : '-'}`)
  note('11 separate lines', summary)
  const want = ['chalk|42|3|-', 'chalk|43|1|-', 'chalk|laces:graphite|42|1|thumb']
  if (summary.slice().sort().join() !== want.slice().sort().join()) fail('bag lines ' + summary.join(' '))
  // drawer: qty stepper and remove
  const custom = 'aerform-01|chalk|laces:graphite|42'
  await p.click(`[data-line="${custom}"] [aria-label="Increase quantity"]`)
  await p.click(`[data-line="aerform-01|chalk|43"] button:has-text("Remove")`)
  await sleep(300)
  lines = await bagLines(p)
  const after = lines.map((l) => `${l.key}|${l.size}|${l.qty}`).sort().join()
  const count = await headerCount(p)
  note('11 drawer qty/remove', { after, count })
  if (after !== 'chalk|42|3,chalk|laces:graphite|42|2' || count !== 5) fail('drawer stepper/remove ' + after + ' ' + count)
  const thumbSize = lines.find((l) => l.thumb)?.thumb.length
  note('custom line thumbnail (data URL chars)', thumbSize)
  await p.keyboard.press('Escape')
  // 12: persistence: reload -> bag, count, design restored and on the live shoe
  await p.click('[data-region=eyelets]')
  await p.click('[data-options] [data-option=silver]')
  await p.click('#studio button:has-text("Save design")')
  await p.reload({ waitUntil: 'load' })
  await live(p)
  await settle(p)
  let i = await inspect(p)
  const restored = { key: i.key, materialsOk: !compare(i, expected('chalk', { eyelets: 'silver' })).length, count: await headerCount(p), lines: (await bagLines(p)).length }
  // switching edition saves the custom design; restoring brings it back onto the live shoe
  await p.click('[role=radiogroup][aria-labelledby=edition-label] [aria-label^="CW 02"]')
  await p.waitForURL('**/aerform-01-graphite')
  await settle(p)
  const switchMsg = await p.textContent('main [role=status]:has-text("saved")').catch(() => '')
  await p.goto(`${origin}/product/aerform-01-chalk?studio=1`, { waitUntil: 'load' })
  await live(p)
  await p.click('[data-saved-toggle]')
  await p.click('[data-saved] [data-restore]')
  await settle(p)
  i = await inspect(p)
  restored.afterRestore = i.key
  restored.restoreMaterialsOk = !compare(i, expected('chalk', { eyelets: 'silver' })).length
  restored.switchMessage = !!switchMsg
  // corrupt storage is ignored safely
  await p.evaluate(() => {
    localStorage.setItem('aerform.design', '{"base":"nope","overrides":{"laces":"x"},"size":99,"qty":-4}')
    localStorage.setItem('aerform.bag', '[{"key":"chalk|laces:zzz","size":42,"qty":50},{"key":"bogus","size":41,"qty":1},{"size":3}]')
  })
  await p.reload({ waitUntil: 'load' })
  await live(p)
  restored.corrupt = { key: (await inspect(p)).key, lines: (await bagLines(p)).map((l) => `${l.key}|${l.size}|${l.qty}`), count: await headerCount(p) }
  note('12 persistence and restore', restored)
  if (restored.key !== 'chalk|eyelets:silver' || !restored.materialsOk || restored.count !== 5 || restored.lines !== 2 || restored.afterRestore !== 'chalk|eyelets:silver' || !restored.restoreMaterialsOk || !restored.switchMessage) fail('persistence ' + JSON.stringify(restored))
  // Invalid lines are dropped (not reinterpreted) and storage is rewritten cleaned.
  if (restored.corrupt.key !== 'chalk' || restored.corrupt.lines.length !== 0 || restored.corrupt.count !== 0) fail('corrupt storage ' + JSON.stringify(restored.corrupt))
  await done()
}

// ---------- 13. keyboard ----------
{
  const { p, done } = await open('/product/aerform-01-chalk')
  await live(p)
  await p.evaluate(() => localStorage.clear())
  // edition radiogroup: arrow moves and navigates
  await p.focus('[role=radiogroup][aria-labelledby=edition-label] [tabindex="0"]')
  await p.keyboard.press('ArrowRight')
  await p.waitForURL('**/aerform-01-graphite')
  const focusEd = await p.evaluate(() => document.activeElement?.getAttribute('aria-label'))
  await p.keyboard.press('End')
  await p.waitForURL('**/aerform-01-forest')
  // sizes
  await p.focus('[data-sizes] [tabindex="0"]')
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('ArrowRight')
  const size = await p.evaluate(() => document.querySelector('[data-sizes] [aria-checked=true]')?.textContent)
  // studio tabs and options
  await p.focus('button[aria-controls=studio]')
  await p.keyboard.press('Enter')
  await p.focus('[data-regions] [tabindex="0"]')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('ArrowDown')
  const tab = await p.evaluate(() => document.activeElement?.dataset.region)
  await p.keyboard.press('Tab')
  const inPanel = await p.evaluate(() => !!document.activeElement?.closest('[data-options]'))
  await p.keyboard.press('ArrowDown')
  await settle(p)
  const key = (await inspect(p)).key
  // add with Enter, then Tab cycles inside the drawer
  await p.focus('[data-add]')
  await p.keyboard.press('Enter')
  await p.waitForSelector('[role=dialog][aria-labelledby=bag-title]', { state: 'visible' })
  let inside = true
  for (let k = 0; k < 14; k++) {
    await p.keyboard.press('Tab')
    inside &&= await p.evaluate(() => !!document.activeElement?.closest('[role=dialog][aria-labelledby=bag-title]'))
  }
  await p.keyboard.press('Escape')
  const r = { focusEd, size, tab, inPanel, key, trapHolds: inside }
  note('13 keyboard', r)
  if (!focusEd?.startsWith('CW 02') || size?.trim() !== '38' || tab !== 'tongueTrim' || !inPanel || !key.startsWith('forest|tongueTrim:') || !inside) fail('keyboard ' + JSON.stringify(r))
  await done()
}

// ---------- 14. reduced motion ----------
{
  const { p, done } = await open('/product/aerform-01-chalk', { reduced: true })
  await live(p)
  await sleep(800)
  const i = await inspect(p)
  const pauseBtn = await p.$('[aria-label="Pause auto-turn"], [aria-label="Resume auto-turn"]')
  const f0 = await p.evaluate(() => window.__aerformProduct.stats().frames)
  await sleep(1500)
  const f1 = await p.evaluate(() => window.__aerformProduct.stats().frames)
  await p.click('[data-sizes] [role=radio]:has-text("40")')
  await p.click('button[aria-controls=studio]')
  await p.click('[data-region=laces]')
  await p.click('[data-options] [data-option=graphite]')
  await sleep(500)
  const j = await inspect(p)
  const r = { autoTurn: i.view.autoTurn, pauseButton: !!pauseBtn, idleFrames: f1 - f0, colourDone: j.progress >= 1, highlightInstant: Object.values(j.parts).every((x) => x.dim === 0 || x.dim === 1) }
  note('14 reduced motion', r)
  if (r.autoTurn !== 0 || r.pauseButton || r.idleFrames > 2 || !r.colourDone || !r.highlightInstant) fail('reduced motion ' + JSON.stringify(r))
  await done()
}

// ---------- 15. WebGL fallback (?3d=0, and no WebGL at all) ----------
for (const [label, path, args] of [['?3d=0', '/product/aerform-01-electric?3d=0', {}], ['no WebGL', '/product/aerform-01-electric', null]]) {
  let ctx, p, errors
  if (args) ({ ctx, p, errors } = await open(path))
  else {
    const nb = await chromium.launch({ args: ['--disable-gpu', '--disable-software-rasterizer', '--disable-webgl', '--disable-3d-apis'] })
    ctx = await nb.newContext({ viewport: { width: 1440, height: 900 } })
    p = await ctx.newPage()
    errors = []
    p.on('pageerror', (e) => errors.push(String(e)))
    await p.goto(origin + path, { waitUntil: 'load' })
    ctx.__browser = nb
  }
  await sleep(2500)
  const r = await p.evaluate(() => ({
    state: document.querySelector('[data-viewer-state]')?.dataset.viewerState,
    canvas: document.querySelectorAll('canvas').length,
    img: (() => { const i = document.querySelector('[data-viewer-state] img'); return i && i.complete && i.naturalWidth > 0 && getComputedStyle(i).opacity === '1' })(),
    glb: performance.getEntriesByType('resource').some((e) => e.name.endsWith('.glb')),
  }))
  // the page still works: size + add
  await p.click('[data-sizes] [role=radio]:has-text("41")')
  await p.click('[data-add]')
  await sleep(600)
  r.added = await headerCount(p)
  r.errors = errors.length
  note(`15 fallback ${label}`, r)
  if (r.state !== 'still' || r.canvas !== 0 || !r.img || r.glb || r.added !== 1 || r.errors) fail(`fallback ${label} ` + JSON.stringify(r))
  await ctx.close()
  if (ctx.__browser) await ctx.__browser.close()
}

// ---------- 16. widths: overflow, viewer first and visible, controls outside the stage, CLS ----------
for (const width of [390, 768, 1024, 1440]) {
  const { p, done } = await open('/product/aerform-01-sandstone', { width })
  await live(p).catch(() => {})
  await sleep(600)
  const r = await p.evaluate(() => {
    const stage = document.querySelector('[data-viewer-state]').getBoundingClientRect()
    const bar = document.querySelector('[role=toolbar]').getBoundingClientRect()
    const panel = document.querySelector('h1').getBoundingClientRect()
    return {
      overflowX: document.documentElement.scrollWidth - innerWidth,
      stageTop: Math.round(stage.top),
      stageH: Math.round(stage.height),
      stageW: Math.round(stage.width),
      toolbarBelowStage: bar.top >= stage.bottom - 1,
      toolbarVisible: bar.bottom <= innerHeight + 1,
      viewerFirst: innerWidth < 1024 ? stage.top < panel.top : true,
      cls: +window.__cls.toFixed(4),
      stickyBarShown: document.querySelector('[data-sticky-bar]')?.getAttribute('aria-hidden') === 'false',
    }
  })
  // scroll past the Add button (mobile bar appears), and to the end (reveals finish)
  await p.evaluate(() => window.scrollTo(0, document.querySelector('[data-add]').getBoundingClientRect().bottom + scrollY + 200))
  await sleep(500)
  r.stickyBarAfterScroll = await p.evaluate(() => document.querySelector('[data-sticky-bar]')?.getAttribute('aria-hidden') === 'false')
  for (let y = 0; y < 30; y++) {
    await p.mouse.wheel(0, 600)
    await sleep(60)
  }
  await sleep(1500)
  r.hiddenReveals = await p.evaluate(() => [...document.querySelectorAll('[data-reveal]')].filter((e) => +getComputedStyle(e).opacity < 0.99).length)
  r.brokenImages = await p.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src.split('/').pop()))
  r.clsEnd = +(await p.evaluate(() => window.__cls)).toFixed(4)
  note(`16 width ${width}`, r)
  if (r.overflowX > 0 || !r.toolbarBelowStage || !r.viewerFirst || r.clsEnd > 0.1 || r.hiddenReveals || r.brokenImages.length) fail(`width ${width} ` + JSON.stringify(r))
  if (width < 1024 && (r.stickyBarShown || !r.stickyBarAfterScroll)) fail(`width ${width}: mobile bag bar`)
  await p.screenshot({ path: `.qa/p5/w${width}.png` })
  await done()
}

// ---------- 17. homepage: tiles link to the right edition, header count, no errors ----------
{
  const { p, done } = await open('/', { storage: { 'aerform.bag': JSON.stringify([{ key: 'graphite', size: 40, qty: 2 }]) } })
  await sleep(1500)
  const links = await p.$$eval('a[href*="/product/"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')))])
  const count = await headerCount(p)
  await p.click('[data-bag-count]')
  await p.waitForSelector('[role=dialog][aria-labelledby=bag-title]', { state: 'visible' })
  const drawerLines = await p.$$eval('[data-line]', (l) => l.length)
  await p.keyboard.press('Escape')
  // a tile opens its edition
  // Tiles reveal on scroll: bring the tile into view and let the reveal play first.
  await p.evaluate(() => document.querySelector('article a[href$="/product/aerform-01-silver"]').scrollIntoView({ block: 'center' }))
  await sleep(1800)
  await p.locator('article a[href$="/product/aerform-01-silver"]').click()
  await p.waitForURL('**/product/aerform-01-silver')
  await live(p)
  const key = (await inspect(p)).key
  const r = { productLinks: links, count, drawerLines, tileOpens: key }
  note('17 homepage integration', r)
  if (links.length !== 6 || count !== 2 || drawerLines !== 1 || key !== 'silver') fail('homepage integration ' + JSON.stringify(r))
  await done()
}

// ---------- Phase 5.1: mobile Studio layout, Studio Add to Bag, header and announcement bar ----------
{
  // Portrait phone: viewer pinned and compact, no bag bar while the Studio is open, Add from the Studio.
  const { p, done } = await open('/product/aerform-01-forest', { width: 390 })
  await live(p)
  await p.evaluate(() => localStorage.removeItem('aerform.bag'))
  const centre = async (sel) => {
    await p.evaluate((s) => {
      const v = document.querySelector('[data-viewer]')
      const pinned = getComputedStyle(v).position === 'sticky' ? v.getBoundingClientRect().height : 0
      const r = document.querySelector(s).getBoundingClientRect()
      window.scrollBy(0, r.top + r.height / 2 - (68 + pinned + innerHeight) / 2)
    }, sel)
    await sleep(200)
  }
  await centre('button[aria-controls=studio]')
  await p.click('button[aria-controls=studio]')
  await sleep(900)
  const r = await p.evaluate(() => {
    const v = document.querySelector('[data-viewer]')
    const vr = v.getBoundingClientRect()
    const studioTop = document.getElementById('studio').getBoundingClientRect().top
    return { pinned: getComputedStyle(v).position === 'sticky', viewerH: Math.round(vr.height), studioBelowViewer: studioTop >= vr.bottom - 1 && studioTop < vr.bottom + 40, freeShare: +((innerHeight - 68 - vr.height) / innerHeight).toFixed(2) }
  })
  await p.evaluate(() => window.scrollBy(0, 400))
  await sleep(400)
  r.bagBarWhileStudio = await p.evaluate(() => document.querySelector('[data-sticky-bar]').getAttribute('aria-hidden') === 'false')
  r.studioAddVisible = await p.isVisible('[data-studio-add]')
  await centre('[data-studio-add]')
  await p.click('[data-studio-add]')
  await sleep(500)
  r.noSizeError = await p.evaluate(() => !!document.getElementById('size-error')?.textContent && document.activeElement?.closest('[data-sizes]') !== null)
  r.noSizeNoLine = (await bagLines(p)).length === 0
  r.sizeVisibleAfterError = await p.evaluate(() => {
    const s = document.querySelector('[data-sizes]').getBoundingClientRect()
    const v = document.querySelector('[data-viewer]').getBoundingClientRect()
    return s.top >= v.bottom - 1 && s.bottom <= innerHeight
  })
  await p.click('[data-sizes] [role=radio]:has-text("41")')
  await centre('[data-studio-add]')
  await p.click('[data-studio-add]')
  await p.waitForSelector('[role=dialog][aria-labelledby=bag-title]', { state: 'visible' })
  r.added = (await bagLines(p)).map((l) => `${l.key}|${l.size}`).join()
  await p.keyboard.press('Escape')
  // closing the Studio unpins the viewer and brings the bag bar back once the Add button is gone
  await p.click('button[aria-controls=studio]')
  await sleep(300)
  await p.evaluate(() => window.scrollTo(0, document.querySelector('[data-add]').getBoundingClientRect().bottom + scrollY + 300))
  await sleep(500)
  r.unpinnedAfterClose = await p.evaluate(() => getComputedStyle(document.querySelector('[data-viewer]')).position !== 'sticky')
  r.bagBarAfterClose = await p.evaluate(() => document.querySelector('[data-sticky-bar]').getAttribute('aria-hidden') === 'false')
  note('5.1 mobile Studio (390×844)', r)
  if (!r.pinned || r.viewerH > 290 || !r.studioBelowViewer || r.freeShare < 0.55 || r.bagBarWhileStudio || !r.studioAddVisible || !r.noSizeError || !r.noSizeNoLine || !r.sizeVisibleAfterError || r.added !== 'forest|41' || !r.unpinnedAfterClose || !r.bagBarAfterClose) fail('mobile studio ' + JSON.stringify(r))
  await done()
}
{
  // Landscape phone (short screen): the viewer is not pinned, so the Studio keeps the screen.
  const { p, done } = await open('/product/aerform-01-forest', { width: 844, args: { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true } })
  await live(p)
  await p.evaluate(() => document.querySelector('button[aria-controls=studio]').scrollIntoView({ block: 'center' }))
  await p.click('button[aria-controls=studio]')
  await sleep(600)
  const pinned = await p.evaluate(() => getComputedStyle(document.querySelector('[data-viewer]').closest('[data-viewer]')).position === 'sticky')
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  note('5.1 landscape 844×390: viewer pinned', pinned)
  if (pinned || overflow > 0) fail(`landscape studio: pinned ${pinned}, overflow ${overflow}`)
  await done()
}
{
  // Desktop keeps its layout: no Studio add button, no pinning class effect.
  const { p, done } = await open('/product/aerform-01-forest?studio=1')
  await live(p)
  const r = await p.evaluate(() => ({ studioAdd: !!document.querySelector('[data-studio-add]')?.offsetParent, viewerPos: getComputedStyle(document.querySelector('[data-viewer]')).position }))
  note('5.1 desktop Studio unchanged', r)
  if (r.studioAdd || r.viewerPos !== 'sticky') fail('desktop studio ' + JSON.stringify(r))
  await done()
}
for (const width of [1440, 390]) {
  // Header and announcement bar
  const { p, done } = await open('/', { width })
  await sleep(800)
  const r = await p.evaluate(() => ({
    wishlistIcon: !!document.querySelector('header [aria-label="Wishlist"]'),
    freeReturns: /free returns/i.test(document.body.innerText),
    headerTop: Math.round(document.querySelector('header').getBoundingClientRect().top),
    heroTop: Math.round(document.querySelector('main section').getBoundingClientRect().top),
    heroFills: Math.round(document.querySelector('main section').getBoundingClientRect().height) >= innerHeight,
  }))
  note(`5.1 header and bar @${width}`, r)
  if (r.wishlistIcon || r.freeReturns || r.headerTop !== 0 || r.heroTop !== 0 || !r.heroFills) fail(`header/bar @${width} ` + JSON.stringify(r))
  await done()
}

// ---------- Phase 5.2: saved designs (view, restore, delete, persistence, invalid entries) ----------
{
  // Seed: two valid designs in the Phase 5 format (one on another edition), one invalid (unknown option),
  // one invalid (unknown edition), one duplicate.
  const seed = [
    { key: 'graphite|laces:chalk', base: 'graphite', overrides: { laces: 'chalk' }, savedAt: 1766000000000 },
    { key: 'chalk|eyelets:silver,midsole:graphite', base: 'chalk', overrides: { eyelets: 'silver', midsole: 'graphite' }, savedAt: 1765900000000 },
    { key: 'chalk|laces:zzz', base: 'chalk', overrides: { laces: 'zzz' }, savedAt: 1 },
    { key: 'nope', base: 'nope', overrides: {}, savedAt: 2 },
    { key: 'graphite|laces:chalk', base: 'graphite', overrides: { laces: 'chalk' }, savedAt: 3 },
  ]
  const { p, done } = await open('/product/aerform-01-chalk', { storage: { 'aerform.designs': JSON.stringify(seed), 'aerform.design': JSON.stringify({ base: 'chalk', overrides: {}, size: 40, qty: 1 }) } })
  await live(p)
  const r = {}
  r.toggleLabel = (await p.textContent('[data-saved-toggle]')).replace(/\s+/g, ' ').trim()
  r.collapsed = (await p.getAttribute('[data-saved-toggle]', 'aria-expanded')) === 'false' && (await p.isHidden('[data-saved-panel]'))
  // keyboard: Tab-reachable toggle, Enter opens
  await p.focus('[data-saved-toggle]')
  await p.keyboard.press('Enter')
  r.expanded = (await p.getAttribute('[data-saved-toggle]', 'aria-expanded')) === 'true'
  r.items = await p.$$eval('[data-saved-item]', (els) => els.map((e) => e.dataset.savedItem))
  r.droppedNotice = (await p.textContent('[data-saved-dropped]').catch(() => '')).trim()
  r.storageCleaned = await p.evaluate(() => JSON.parse(localStorage.getItem('aerform.designs')).map((x) => x.key))
  r.itemText = (await p.textContent('[data-saved-item="chalk|eyelets:silver,midsole:graphite"]')).replace(/\s+/g, ' ')
  // restore on another edition (graphite): URL, Studio open, live materials
  await p.click('[data-saved-item="graphite|laces:chalk"] [data-restore]')
  await p.waitForURL('**/aerform-01-graphite')
  await settle(p, 'graphite|laces:chalk')
  let i = await inspect(p)
  r.crossRestore = { key: i.key, materialsOk: !compare(i, expected('graphite', { laces: 'chalk' })).length, studioOpen: await p.isVisible('#studio'), sizeKept: await p.evaluate(() => document.querySelector('[data-sizes] [aria-checked=true]')?.textContent) }
  r.showingNow = (await p.textContent('[data-saved-item="graphite|laces:chalk"] [data-restore]')).trim()
  // change it (unsaved), then restore the other one: the unsaved design is saved first
  await p.click('[data-region=eyelets]')
  await p.click('[data-options] [data-option=silver]')
  await settle(p)
  await p.click('[data-saved-item="chalk|eyelets:silver,midsole:graphite"] [data-restore]')
  await p.waitForURL('**/aerform-01-chalk')
  await settle(p, 'chalk|eyelets:silver,midsole:graphite')
  i = await inspect(p)
  r.sameRestore = { key: i.key, materialsOk: !compare(i, expected('chalk', { eyelets: 'silver', midsole: 'graphite' })).length }
  r.previousSaved = await p.evaluate(() => JSON.parse(localStorage.getItem('aerform.designs')).map((x) => x.key))
  r.status = (await p.textContent('[data-saved-status]')).trim()
  // delete with keyboard: focus moves to the next Restore; undo brings it back; bag untouched
  const bagBefore = await p.evaluate(() => localStorage.getItem('aerform.bag'))
  await p.focus('[data-saved-item="graphite|eyelets:silver,laces:chalk"] [data-delete]')
  await p.keyboard.press('Enter')
  await sleep(200)
  r.afterDelete = await p.$$eval('[data-saved-item]', (els) => els.map((e) => e.dataset.savedItem))
  r.focusAfterDelete = await p.evaluate(() => (document.activeElement?.hasAttribute('data-restore') ? document.activeElement.closest('[data-saved-item]')?.dataset.savedItem : document.activeElement?.tagName))
  await p.click('[data-undo]')
  r.afterUndo = await p.$$eval('[data-saved-item]', (els) => els.map((e) => e.dataset.savedItem))
  // persistence: reload keeps the list (and the order)
  await p.reload({ waitUntil: 'load' })
  await live(p)
  await p.click('[data-saved-toggle]')
  r.afterReload = await p.$$eval('[data-saved-item]', (els) => els.map((e) => e.dataset.savedItem))
  r.droppedAfterReload = await p.isVisible('[data-saved-dropped]')
  r.bagUntouched = (await p.evaluate(() => localStorage.getItem('aerform.bag'))) === bagBefore
  // delete all -> empty state, focus on the panel text
  for (let k = 0; k < 6 && (await p.$('[data-delete]')); k++) await p.click('[data-delete] >> nth=0')
  await sleep(200)
  r.empty = await p.isVisible('[data-saved-empty]')
  r.emptyCount = (await p.textContent('[data-saved-toggle]')).includes('(0)')
  r.focusWhenEmpty = await p.evaluate(() => document.activeElement?.closest('[data-saved-panel]') !== null)
  note('5.2 saved designs', r)
  const want = {
    items: 'graphite|laces:chalk,chalk|eyelets:silver,midsole:graphite',
    previousSaved: 'graphite|eyelets:silver,laces:chalk,graphite|laces:chalk,chalk|eyelets:silver,midsole:graphite',
  }
  if (!r.collapsed || !r.expanded || r.items.join() !== want.items || !r.droppedNotice.includes('2 saved designs could not be read') || r.storageCleaned.join() !== want.items) fail('saved view ' + JSON.stringify(r))
  if (!r.itemText.includes('2 changes on CW 01 Chalk White') || !r.itemText.includes('Eyelets: Silver') || !r.itemText.includes('Midsole: Charcoal')) fail('saved item text ' + r.itemText)
  if (r.crossRestore.key !== 'graphite|laces:chalk' || !r.crossRestore.materialsOk || !r.crossRestore.studioOpen || r.crossRestore.sizeKept?.trim() !== '40' || r.showingNow !== 'Showing') fail('cross-edition restore ' + JSON.stringify(r.crossRestore))
  if (r.sameRestore.key !== 'chalk|eyelets:silver,midsole:graphite' || !r.sameRestore.materialsOk || r.previousSaved.join() !== want.previousSaved || !r.status.includes('previous design was saved')) fail('restore/auto-save ' + JSON.stringify(r))
  if (r.afterDelete.join() !== 'graphite|laces:chalk,chalk|eyelets:silver,midsole:graphite' || r.focusAfterDelete !== 'graphite|laces:chalk' || r.afterUndo.join() !== want.previousSaved) fail('delete/undo ' + JSON.stringify(r))
  if (r.afterReload.join() !== want.previousSaved || r.droppedAfterReload || !r.bagUntouched) fail('saved persistence ' + JSON.stringify(r))
  if (!r.empty || !r.emptyCount || !r.focusWhenEmpty) fail('saved empty state ' + JSON.stringify(r))
  await done()
}
{
  // Mobile 390, reduced motion: panel usable, targets ≥ 44 px, region chips ≥ 44 px, no overflow.
  const { p, done } = await open('/product/aerform-01-silver', { width: 390, reduced: true, storage: { 'aerform.designs': JSON.stringify([{ key: 'silver|laces:graphite', base: 'silver', overrides: { laces: 'graphite' }, savedAt: 1766000000000 }]) } })
  await live(p)
  await p.evaluate(() => document.querySelector('[data-saved-toggle]').scrollIntoView({ block: 'center' }))
  await p.click('[data-saved-toggle]')
  await sleep(200)
  const r = await p.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth - innerWidth,
    targets: [...document.querySelectorAll('[data-saved-panel] button, [data-saved-toggle]')].map((b) => Math.round(b.getBoundingClientRect().height)),
  }))
  await p.click('[data-saved] [data-restore]')
  await sleep(400)
  r.key = (await inspect(p)).key
  r.progressInstant = (await inspect(p)).progress
  r.chipHeights = [...new Set(await p.$$eval('[data-regions] [role=tab]', (els) => els.map((e) => Math.round(e.getBoundingClientRect().height))))]
  r.overflowStudio = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  note('5.2 saved designs mobile + reduced motion', r)
  if (r.overflowX || r.overflowStudio || r.targets.some((h) => h < 44) || r.key !== 'silver|laces:graphite' || r.progressInstant < 1 || r.chipHeights.some((h) => h < 44)) fail('saved mobile ' + JSON.stringify(r))
  await done()
}
for (const width of [1440, 768, 390]) {
  // Header: bag (and the menu below 1024 px) only.
  const { p, done } = await open('/', { width })
  await sleep(500)
  const icons = await p.$$eval('header button, header a[aria-label]', (els) => els.filter((e) => e.offsetParent).map((e) => e.getAttribute('aria-label')))
  const lede = await p.evaluate(() => [...document.querySelectorAll('main p')].find((x) => x.textContent.includes('Precision design'))?.textContent.trim())
  note(`5.2 header icons @${width}`, { icons, lede })
  const expectIcons = width >= 1024 ? ['AERFORM home', 'Shopping bag, 0 items'] : ['AERFORM home', 'Shopping bag, 0 items', 'Menu']
  if (icons.join() !== expectIcons.join()) fail(`header icons @${width}: ${icons}`)
  if (lede !== 'Precision design. Effortless form. Made for movement.') fail(`hero lede: ${lede}`)
  await done()
}

// ---------- 404 for an unknown product ----------
{
  const { p, done } = await open('/product/aerform-01-nope')
  await sleep(800)
  const t = await p.textContent('main')
  if (!t.includes('Off the')) fail('unknown slug does not show 404')
  note('unknown product -> 404', t.includes('Off the'))
  await done()
}

out.consoleErrors = allErrors
note('3 console errors', allErrors.length ? allErrors : 'none')
if (allErrors.length) fail('console errors')
fs.mkdirSync('.qa/p5', { recursive: true })
fs.writeFileSync('.qa/p5/qa-product.json', JSON.stringify(out, null, 2))
console.log(out.fails.length ? `\n${out.fails.length} FAIL(S)` : '\nALL PASS')
await b.close()
process.exit(out.fails.length ? 1 : 0)
