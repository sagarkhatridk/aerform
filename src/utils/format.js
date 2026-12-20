import { CURRENCY } from '../data/products.js'

/** URL of a file in /public, respecting the deploy base path. */
export const asset = (p) => `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`

/** Product render from our own 3D model: public/images/renders/<colourway>-<angle>[-sm].webp */
export const render = (cw, angle = 'hero', small = false) => asset(`images/renders/${cw}-${angle}${small ? '-sm' : ''}.webp`)

/** srcset for a render: -sm (800 w) and full (1600 w). Pair it with a `sizes` that matches the layout. */
export const renderSet = (cw, angle = 'hero') => `${render(cw, angle, true)} 800w, ${render(cw, angle)} 1600w`

/** Lookbook photograph (see CREDITS.md): public/images/photos/<name>[-sm].webp, 640 w and 1200 w. */
export const photo = (name, small = false) => asset(`images/photos/${name}${small ? '-sm' : ''}.webp`)
export const photoSet = (name) => `${photo(name, true)} 640w, ${photo(name)} 1200w`

/** Part overlay for a render (scripts/render-parts.mjs): pixel-aligned with render(cw, angle). */
export const partRender = (cw, angle, group, small = false) => asset(`images/renders/parts/${cw}-${angle}-${group}${small ? '-sm' : ''}.webp`)
export const partSet = (cw, angle, group) => `${partRender(cw, angle, group, true)} 800w, ${partRender(cw, angle, group)} 1600w`

const fmt = new Intl.NumberFormat(CURRENCY.locale, { style: 'currency', currency: CURRENCY.code, maximumFractionDigits: 0 })
export const price = (n) => fmt.format(n)

export const pad = (n, w = 2) => String(n).padStart(w, '0')
