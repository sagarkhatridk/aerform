// Product catalogue. Each product = a model (src/config/models.js) + a colourway (src/data/colourways.js).
// AERFORM is a fictional concept brand: prices are illustrative and nothing is sold.
// finish (short, every edition tile) and finishFull (Shop tiles only) describe how the parts look in the
// render: colour and finish only, never a material or a way of making (docs/phase6-0/copy-review.md).
import { COLOURWAY_BY_ID } from './colourways.js'

export const CURRENCY = { code: 'EUR', locale: 'en-IE' }

export const COLLECTIONS = [
  { slug: 'studio', name: 'Studio', line: 'Light-led neutrals for everyday precision.' },
  { slug: 'night', name: 'Night', line: 'Low-light editions with reflective restraint.' },
  { slug: 'terrain', name: 'Terrain', line: 'Mineral and forest tones, built for the long way round.' },
]

const base = {
  model: 'aerform-01',
  name: 'AERFORM 01',
  sizes: [36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46],
  for: ['men', 'women'],
}

export const PRODUCTS = [
  { ...base, slug: 'aerform-01-chalk', colourway: 'chalk', collection: 'studio', price: 240, finish: 'Chalk, champagne eyelets', finishFull: 'Matte chalk upper, bone satin side panels, champagne metallic-finish eyelets' },
  { ...base, slug: 'aerform-01-graphite', colourway: 'graphite', collection: 'night', price: 240, finish: 'Graphite, gloss black panels', finishFull: 'Matte graphite upper, gloss black side panels, steel-tone eyelets' },
  { ...base, slug: 'aerform-01-silver', colourway: 'silver', collection: 'studio', price: 265, finish: 'Silver lustre, mirror-finish panels', finishFull: 'Silver upper with a lustre finish, mirror-finish side panels and eyelets' },
  { ...base, slug: 'aerform-01-electric', colourway: 'electric', collection: 'night', price: 240, finish: 'Electric blue, bone panels', finishFull: 'Matte electric blue upper, bone satin side panels, navy eyelets' },
  { ...base, slug: 'aerform-01-sandstone', colourway: 'sandstone', collection: 'terrain', price: 250, finish: 'Sandstone, bronze-tone eyelets', finishFull: 'Matte sandstone upper, cream satin side panels, bronze-tone eyelets' },
  { ...base, slug: 'aerform-01-forest', colourway: 'forest', collection: 'terrain', price: 250, finish: 'Forest green, sage panels', finishFull: 'Matte forest green upper, sage satin side panels, dark green eyelets' },
].map((p) => ({ ...p, cw: COLOURWAY_BY_ID[p.colourway], title: `${p.name} ${COLOURWAY_BY_ID[p.colourway].short}` }))

export const PRODUCT_BY_SLUG = Object.fromEntries(PRODUCTS.map((p) => [p.slug, p]))
