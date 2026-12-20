// The design on the product page: which edition it starts from, the Customisation Studio overrides
// per region, size and quantity. One per product model, kept in localStorage so a visitor finds their
// design again. Named saved designs are kept separately (up to MAX_SAVED).
import { createStore } from './store.js'
import { COLOURWAY_BY_ID } from '../data/colourways.js'
import { cleanOverrides, designKey, REGION_BY_ID, OPTIONS } from '../data/customise.js'
import { PRODUCTS } from '../data/products.js'

const SIZES = PRODUCTS[0].sizes
export const QTY_MAX = 10
export const MAX_SAVED = 6

/** A design from untrusted input (storage, URL): invalid fields fall back to safe values. */
export function validDesign(d) {
  if (!d || typeof d !== 'object') return null
  const base = COLOURWAY_BY_ID[d.base] ? d.base : null
  if (!base) return null
  return {
    product: 'aerform-01',
    base,
    overrides: cleanOverrides(base, d.overrides),
    size: SIZES.includes(d.size) ? d.size : null,
    qty: Number.isInteger(d.qty) ? Math.max(1, Math.min(QTY_MAX, d.qty)) : 1,
  }
}

const EMPTY = { product: 'aerform-01', base: 'chalk', overrides: {}, size: null, qty: 1 }
export const designStore = createStore('aerform.design', EMPTY, validDesign)

// Saved designs: { key, base, overrides, savedAt }, newest first (the format since Phase 5).
// Strict, like the bag: an entry naming an unknown edition, part or option is dropped, never
// reinterpreted (that would quietly show a different design under the saved one's name). How many
// were dropped is kept for the interface to say so.
let droppedOnLoad = 0
const savedEntry = (x) => {
  if (!x || typeof x !== 'object' || typeof x.base !== 'string') return null
  const ov = x.overrides ?? {}
  if (typeof ov !== 'object' || Array.isArray(ov)) return null
  if (!Object.entries(ov).every(([r, id]) => REGION_BY_ID[r] && OPTIONS[r].some((o) => o.id === id))) return null
  const d = validDesign({ base: x.base, overrides: ov })
  return d && { key: designKey(d), base: d.base, overrides: d.overrides, savedAt: Number(x.savedAt) || 0 }
}
const validSaved = (list) => {
  if (!Array.isArray(list)) return null
  const ok = list.map(savedEntry)
  droppedOnLoad = ok.filter((x) => !x).length
  const seen = new Set()
  return ok.filter((x) => x && !seen.has(x.key) && seen.add(x.key)).slice(0, MAX_SAVED)
}
/** Saved designs that could not be read when this page loaded (and were removed). */
export const savedDropped = () => droppedOnLoad
export const savedStore = createStore('aerform.designs', [], validSaved)

export const design = {
  /** Open an edition. A customisation made on another edition is saved first (never lost silently);
   *  returns its key then, else null. */
  open(base) {
    const d = designStore.get()
    if (d.base === base) return null
    const custom = Object.keys(cleanOverrides(d.base, d.overrides)).length > 0
    const key = custom ? design.save() : null
    designStore.set({ ...d, base, overrides: {} })
    return key
  },
  setRegion(region, optionId) {
    designStore.set((d) => ({ ...d, overrides: cleanOverrides(d.base, { ...d.overrides, [region]: optionId }) }))
  },
  resetRegion(region) {
    designStore.set((d) => {
      const o = { ...d.overrides }
      delete o[region]
      return { ...d, overrides: o }
    })
  },
  resetAll() {
    designStore.set((d) => ({ ...d, overrides: {} }))
  },
  setSize(size) {
    designStore.set((d) => ({ ...d, size: SIZES.includes(size) ? size : null }))
  },
  setQty(q) {
    designStore.set((d) => ({ ...d, qty: Math.max(1, Math.min(QTY_MAX, q | 0)) }))
  },
  save() {
    const d = designStore.get()
    const key = designKey(d)
    savedStore.set((list) => [{ key, base: d.base, overrides: cleanOverrides(d.base, d.overrides), savedAt: Date.now() }, ...list.filter((x) => x.key !== key)].slice(0, MAX_SAVED))
    return key
  },
  /** Restore a saved design (size and quantity are kept). An unsaved custom design in its place is
   *  saved first, so nothing is lost. Returns { design, savedPrevious } or null. */
  restore(entry) {
    const cur = designStore.get()
    const d = validDesign({ ...cur, base: entry.base, overrides: entry.overrides })
    if (!d) return null
    const curKey = designKey(cur)
    const custom = Object.keys(cleanOverrides(cur.base, cur.overrides)).length > 0
    const savedPrevious = custom && curKey !== designKey(d) && !savedStore.get().some((x) => x.key === curKey)
    if (savedPrevious) design.save()
    designStore.set(d)
    return { design: d, savedPrevious }
  },
  /** Removes a saved design; returns what is needed to undo it. */
  removeSaved(key) {
    const list = savedStore.get()
    const index = list.findIndex((x) => x.key === key)
    if (index < 0) return null
    savedStore.set(list.filter((x) => x.key !== key))
    return { entry: list[index], index }
  },
  undoRemove({ entry, index }) {
    savedStore.set((list) => (list.some((x) => x.key === entry.key) ? list : [...list.slice(0, index), entry, ...list.slice(index)].slice(0, MAX_SAVED)))
  },
}
