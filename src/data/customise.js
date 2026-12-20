// Customisation Studio data: which regions of AERFORM 01 can be changed, and with what.
//
// Regions: each is real, separate geometry in the model (verified by rendering every part alone,
// docs/phase5/test-report.md). A region may cover more than one part when every edition treats them
// as one (the tongue is a slightly different shade from the upper in each edition, and changes with it).
//
// Options: ONLY the colour-and-finish combinations the six official editions already define for that
// region. An option is identified by the edition it comes from, and applies that edition's exact
// specs to the region's parts. Editions whose specs for the region are visually the same (every part
// within a small colour difference, same finish) are merged into one option that lists them all.
import { COLOURWAYS, COLOURWAY_BY_ID } from './colourways.js'
import { MODELS, DEFAULT_MODEL } from '../config/models.js'

// shot: where the viewer turns when the region is selected (wide enough to see the part in context).
const EXTRA = {
  upper: { shot: 'float', note: 'The knit shell and the tongue. Every edition gives the tongue a slightly different shade from the upper.' },
  accents: { shot: 'side', note: 'Two panels on each side. All four change together.' },
  tongueTrim: { shot: 'hero', noun: 'binding', note: 'The bound edge of the tongue and its pull loop.' },
  laces: { shot: 'hero', noun: 'lace', note: 'All seven lace segments change together.' },
  eyelets: { shot: 'hero', noun: 'eyelet', note: 'All eight eyelets change together.' },
  heelCounter: { shot: 'heel', note: 'A small overlay at the back of the collar.' },
  heelTab: { shot: 'heel', note: 'The pull loop at the heel.' },
  lining: { shot: 'heel', note: 'Seen only inside the collar.' },
  midsole: { shot: 'side', noun: 'midsole', note: 'One continuous piece, heel to toe.' },
  outsole: { shot: 'soleMacro', note: 'Mostly underneath: from the side it shows only as a thin edge.' },
}
export const REGIONS = MODELS[DEFAULT_MODEL].customise.map((r) => ({ ...r, ...EXTRA[r.id] }))
export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r]))

// ---------- colour difference (CIE76 in Lab; enough to merge near-identical edition colours) ----------
function lab(hex) {
  const n = parseInt(hex.slice(1), 16)
  const lin = (c) => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  const [r, g, b] = [lin((n >> 16) & 255), lin((n >> 8) & 255), lin(n & 255)]
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116)
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047)
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b)
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
export const deltaE = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]))
// Below this difference two edition colours read as the same colour on the rendered shoe (checked on
// the option sheets in docs/phase5/options): the five off-white laces (1.5–7.9) and the four off-white
// midsoles (1.5–6.5). The closest pair that does read as different is 9.4 (heel loop, CW 02 vs CW 06).
export const MERGE_DELTA_E = 8

/** The finish a spec describes, from its material values (what the 3D shoe actually renders). */
export function finishOf(spec) {
  if ((spec.metalness ?? 0) >= 0.7) return (spec.roughness ?? 1) <= 0.25 ? 'Mirror metal' : 'Metal'
  if ((spec.metalness ?? 0) >= 0.4) return 'Satin metal'
  if ((spec.clearcoat ?? 0) > 0) return 'Gloss'
  if ((spec.sheen ?? 0) > 0.4) return 'Lustre'
  if ((spec.roughness ?? 1) <= 0.6) return 'Satin'
  return 'Matte'
}

// Plain colour words for each option, written against its actual hex value (keyed by the edition the
// option comes from). Descriptive only; the swatch and the 3D shoe show the colour itself.
const NAMES = {
  upper: { chalk: 'Chalk', graphite: 'Graphite', silver: 'Metallic silver', electric: 'Electric blue', sandstone: 'Sandstone', forest: 'Forest green' },
  accents: { chalk: 'Bone', graphite: 'Black', silver: 'Silver', sandstone: 'Cream', forest: 'Sage' },
  tongueTrim: { chalk: 'Champagne', graphite: 'Charcoal', silver: 'Grey', electric: 'White', sandstone: 'Brown', forest: 'Sage' },
  laces: { chalk: 'Off-white', graphite: 'Black' },
  eyelets: { chalk: 'Champagne', graphite: 'Steel', silver: 'Silver', electric: 'Navy', sandstone: 'Bronze', forest: 'Dark green' },
  heelCounter: { chalk: 'Stone', graphite: 'Black', silver: 'Silver', electric: 'Navy', sandstone: 'Tan', forest: 'Dark green' },
  heelTab: { chalk: 'Champagne', graphite: 'Silver grey', silver: 'Charcoal', electric: 'White', sandstone: 'Brown', forest: 'Sage' },
  lining: { chalk: 'Stone', graphite: 'Charcoal', silver: 'Grey', electric: 'Navy', sandstone: 'Taupe', forest: 'Dark green' },
  midsole: { chalk: 'Off-white', graphite: 'Charcoal' },
  outsole: { chalk: 'Warm grey', graphite: 'Black', silver: 'Grey', electric: 'Navy', sandstone: 'Taupe', forest: 'Dark green' },
}

const sameSpec = (a, b) => deltaE(a.color, b.color) < MERGE_DELTA_E && finishOf(a) === finishOf(b)

function optionsFor(region) {
  const out = []
  for (const cw of COLOURWAYS) {
    const specs = region.parts.map((p) => cw.parts[p])
    const hit = out.find((o) => o.specs.every((s, i) => sameSpec(s, specs[i])))
    if (hit) hit.from.push(cw.id)
    else out.push({ id: cw.id, from: [cw.id], specs, color: specs[0].color, finish: finishOf(specs[0]) })
  }
  return out.map((o) => ({ ...o, name: NAMES[region.id][o.id], label: `${NAMES[region.id][o.id]}, ${o.finish.toLowerCase()}` }))
}

/** region id -> [{ id (edition it comes from), from [edition ids], specs per part, color, finish, label }] */
export const OPTIONS = Object.fromEntries(REGIONS.map((r) => [r.id, optionsFor(r)]))

/** The option a region shows for a design: the override, or the one containing the base edition. */
export function currentOption(regionId, design) {
  const opts = OPTIONS[regionId]
  const id = design.overrides[regionId]
  return opts.find((o) => o.id === id) || opts.find((o) => o.from.includes(design.base))
}

// resolveLook merges an override over the base spec, so an override must be complete: a value it leaves
// out would otherwise leak in from the base edition (gloss from CW 02 on a matte option, for example).
// Defaults are those of shoeMaterials.targetOf.
const complete = (s) => ({ color: s.color, roughness: s.roughness ?? 1, metalness: s.metalness ?? 0, clearcoat: s.clearcoat ?? 0, sheen: s.sheen ?? 0.25 })

/** Per-part spec overrides for the 3D material system (shoeMaterials.resolveLook). */
export function partOverrides(design) {
  const out = {}
  for (const [regionId, optionId] of Object.entries(design.overrides)) {
    const region = REGION_BY_ID[regionId]
    const opt = OPTIONS[regionId]?.find((o) => o.id === optionId)
    if (!region || !opt) continue
    region.parts.forEach((part, i) => (out[part] = complete(opt.specs[i])))
  }
  return out
}

// ---------- look keys ----------
// A design as one string, so the 3D controller can treat it like an edition id (transition, cache):
// 'chalk' for an edition, 'chalk|laces:graphite,eyelets:silver' for a custom design (regions sorted).
/** Overrides with only valid regions and options, and none that equal the base edition's own option. */
export function cleanOverrides(base, overrides = {}) {
  const out = {}
  for (const region of REGIONS) {
    const id = overrides[region.id]
    const opt = OPTIONS[region.id].find((o) => o.id === id)
    if (opt && !opt.from.includes(base)) out[region.id] = opt.id
  }
  return out
}

export function designKey({ base, overrides = {} }) {
  const o = cleanOverrides(base, overrides)
  const parts = Object.keys(o).sort().map((k) => `${k}:${o[k]}`)
  return parts.length ? `${base}|${parts.join(',')}` : base
}

export function parseKey(key) {
  const [base, rest = ''] = String(key).split('|')
  const overrides = Object.fromEntries(rest.split(',').filter(Boolean).map((x) => x.split(':')))
  const b = COLOURWAY_BY_ID[base] ? base : 'chalk'
  return { base: b, overrides: cleanOverrides(b, overrides) }
}

export const isCustom = (design) => Object.keys(cleanOverrides(design.base, design.overrides)).length > 0

/** Short code for a custom design, stable for the same selections: 'CU 02-7F3A'. Edition designs keep their code. */
export function designCode(design) {
  const cw = COLOURWAY_BY_ID[design.base]
  if (!isCustom(design)) return cw.code
  let h = 2166136261
  for (const c of designKey(design)) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return `CU ${cw.code.slice(3)}-${(h >>> 0).toString(16).slice(-4).toUpperCase().padStart(4, '0')}`
}
