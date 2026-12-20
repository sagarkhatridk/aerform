/**
 * Lookbook photography: assets-src/photos/<name>.jpg -> public/images/photos/<name>[-sm].webp (1200 / 640 wide)
 * Sources and licences: CREDITS.md ("Photography"). Run: node scripts/optimise-photos.mjs [name name ...]
 * With names, only those photos are (re)built; without, all of them.
 * GRADE: optional per-photo adjustment so third-party photos sit inside the AERFORM palette.
 */
import sharp from 'sharp'
import fs from 'node:fs'

const SRC = 'assets-src/photos', OUT = 'public/images/photos'
const GRADE = {
  // Saturated orange trails pulled toward the champagne accent and darkened slightly.
  'light-trails': (img) => img.modulate({ saturation: 0.55, brightness: 0.92 }),
  // Faint warm cast on the wall photo removed so it sits on Chalk.
  'wall-light': (img) => img.modulate({ saturation: 0.6 }),
  // Phase 6 collection photographs: the strongest colours pulled toward the palette.
  'night-colonnade': (img) => img.modulate({ saturation: 0.7 }),
  'terrain-dunes': (img) => img.modulate({ saturation: 0.75 }),
  // Moss: its fine grain is costly to encode; a 0.6 px softening trims the file by about a fifth (247 -> 201 KB).
  'terrain-moss': (img) => img.modulate({ saturation: 0.7 }).blur(0.6),
}
const ONLY = process.argv.slice(2)
fs.mkdirSync(OUT, { recursive: true })
for (const f of fs.readdirSync(SRC).filter((f) => f.endsWith('.jpg') && (!ONLY.length || ONLY.includes(f.replace(/\.jpg$/, ''))))) {
  const name = f.replace(/\.jpg$/, '')
  for (const [w, suffix] of [[1200, ''], [640, '-sm']]) {
    let img = sharp(`${SRC}/${f}`).rotate().resize({ width: w, withoutEnlargement: true })
    if (GRADE[name]) img = GRADE[name](img)
    const info = await img.webp({ quality: 70, effort: 6 }).toFile(`${OUT}/${name}${suffix}.webp`)
    console.log(`${name}${suffix}.webp ${info.width}x${info.height} ${(info.size / 1024).toFixed(0)} KB`)
  }
}
