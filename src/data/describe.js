// What to call a design and what it costs, in one place (product page, bag, wishlist).
// A custom design is named as such and never takes an edition's name or code, so it cannot be
// mistaken for an official colourway. Prices are illustrative (concept brand).
import { PRODUCTS } from './products.js'
import { COLOURWAY_BY_ID } from './colourways.js'
import { isCustom, designCode, parseKey, cleanOverrides, REGION_BY_ID, OPTIONS } from './customise.js'

export function describe(design) {
  const d = typeof design === 'string' ? parseKey(design) : design
  const product = PRODUCTS.find((p) => p.colourway === d.base)
  const cw = COLOURWAY_BY_ID[d.base]
  const custom = isCustom(d)
  const overrides = cleanOverrides(d.base, d.overrides)
  return {
    product,
    cw,
    custom,
    title: custom ? 'AERFORM 01, custom design' : product.title,
    edition: cw.name,
    code: designCode(d),
    basis: custom ? `Based on ${cw.code} ${cw.name}` : `${cw.code} ${cw.name}`,
    price: product.price,
    changes: Object.entries(overrides).map(([r, id]) => ({ region: REGION_BY_ID[r], option: OPTIONS[r].find((o) => o.id === id) })),
  }
}
