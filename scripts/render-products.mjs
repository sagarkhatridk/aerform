// Renders product images from our own 3D model: public/images/renders/<colourway>-<angle>.webp
// Needs the dev server running (npm run dev). Usage: node scripts/render-products.mjs [baseUrl] [cw,cw] [angle,angle]
// Existing renders are never overwritten unless FORCE=1. RENDER_OUT=<dir> writes elsewhere (to check the pipeline
// against the committed renders without touching them).
import { chromium } from 'playwright'
import sharp from 'sharp'
import fs from 'fs'
const base = process.argv[2] || 'http://localhost:5191'
const cws = (process.argv[3] || 'chalk,graphite,silver,electric,sandstone,forest').split(',')
const angles = (process.argv[4] || 'hero,side,medial,heel,top,sole,float').split(',')
const OUT = process.env.RENDER_OUT || 'public/images/renders'
fs.mkdirSync(OUT, { recursive: true })
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1600, height: 1200 } })
p.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text()))
for (const cw of cws) for (const a of angles) {
  if (!process.env.FORCE && (fs.existsSync(`${OUT}/${cw}-${a}.webp`) || fs.existsSync(`${OUT}/${cw}-${a}-sm.webp`))) {
    console.log('SKIP existing', cw, a)
    continue
  }
  await p.goto(`${base}/tools/render.html?cw=${cw}&a=${a}&w=1600&h=1200`)
  await p.waitForFunction(() => document.title === 'ready', null, { timeout: 120000 })
  let png = await p.locator('canvas').screenshot({ omitBackground: true })
  // Plan, sole and exploded views are cropped to the product so layouts can measure it.
  if (['top', 'sole', 'exploded'].includes(a)) png = await sharp(png).trim({ threshold: 1 }).extend({ top: 8, bottom: 8, left: 8, right: 8, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
  await sharp(png).webp({ quality: 86, alphaQuality: 90 }).toFile(`${OUT}/${cw}-${a}.webp`)
  await sharp(png).resize(800).webp({ quality: 82, alphaQuality: 85 }).toFile(`${OUT}/${cw}-${a}-sm.webp`)
  console.log(cw, a)
}
await b.close()
