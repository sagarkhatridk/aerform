// The bag: a frontend prototype. Lines are kept in localStorage; nothing is sent anywhere, and there
// is no checkout. A line is one design in one size: the same design and size adds to the quantity,
// anything else (another edition, any customisation, another size) is a separate line.
import { createStore } from './store.js'
import { designKey, parseKey } from '../data/customise.js'
import { PRODUCTS } from '../data/products.js'
import { COLOURWAY_BY_ID } from '../data/colourways.js'
import { QTY_MAX } from './design.js'

const SIZES = PRODUCTS[0].sizes
const lineId = (key, size) => `aerform-01|${key}|${size}`

const validLines = (list) =>
  Array.isArray(list)
    ? list
        .map((x) => {
          if (!x || !SIZES.includes(x.size) || !COLOURWAY_BY_ID[String(x.key).split('|')[0]]) return null
          // Strict: a key that is not exactly a valid design is dropped, never reinterpreted (an unknown
          // option must not turn a custom line into an official edition).
          const key = designKey(parseKey(x.key))
          if (key !== x.key) return null
          const qty = Math.max(1, Math.min(QTY_MAX, x.qty | 0))
          const thumb = typeof x.thumb === 'string' && x.thumb.startsWith('data:image/') ? x.thumb : null
          return { id: lineId(key, x.size), key, size: x.size, qty, thumb, addedAt: Number(x.addedAt) || 0 }
        })
        .filter(Boolean)
    : null

export const bagStore = createStore('aerform.bag', [], validLines)

// Drawer state, in memory only: open, and the line just added (announced and marked in the drawer).
let dstate = { open: false, added: null }
const dsubs = new Set()
export const drawer = {
  get: () => dstate,
  open(added = null) {
    dstate = { open: true, added }
    dsubs.forEach((f) => f())
  },
  close() {
    if (!dstate.open) return
    dstate = { open: false, added: null }
    dsubs.forEach((f) => f())
  },
  subscribe(f) {
    dsubs.add(f)
    return () => dsubs.delete(f)
  },
}

export const bag = {
  /** Adds a design. Returns { ok, line } or { ok: false, error } (no size, bad quantity). */
  add(d, thumb = null) {
    if (!SIZES.includes(d.size)) return { ok: false, error: 'size' }
    const qty = d.qty | 0
    if (qty < 1 || qty > QTY_MAX) return { ok: false, error: 'qty' }
    const key = designKey(d)
    const id = lineId(key, d.size)
    let line
    bagStore.set((lines) => {
      const hit = lines.find((l) => l.id === id)
      if (hit) {
        line = { ...hit, qty: Math.min(QTY_MAX, hit.qty + qty), thumb: thumb || hit.thumb }
        return lines.map((l) => (l.id === id ? line : l))
      }
      line = { id, key, size: d.size, qty, thumb, addedAt: Date.now() }
      return [line, ...lines]
    })
    return { ok: true, line, capped: line.qty === QTY_MAX }
  },
  setQty(id, q) {
    bagStore.set((lines) => lines.map((l) => (l.id === id ? { ...l, qty: Math.max(1, Math.min(QTY_MAX, q | 0)) } : l)))
  },
  remove(id) {
    bagStore.set((lines) => lines.filter((l) => l.id !== id))
  },
  count: (lines) => lines.reduce((n, l) => n + l.qty, 0),
}
