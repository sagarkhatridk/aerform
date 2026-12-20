// The selected colourway, shared by every view of the shoe and kept for the browser session,
// so the choice stays consistent while navigating.
import { useSyncExternalStore } from 'react'
import { COLOURWAY_BY_ID, DEFAULT_COLOURWAY } from '../data/colourways.js'

const KEY = 'aerform.colourway'
const read = () => {
  try {
    const v = sessionStorage.getItem(KEY)
    return COLOURWAY_BY_ID[v] ? v : DEFAULT_COLOURWAY
  } catch {
    return DEFAULT_COLOURWAY
  }
}

let current = typeof window === 'undefined' ? DEFAULT_COLOURWAY : read()
const subs = new Set()

export const lookStore = {
  get: () => current,
  set(id) {
    if (!COLOURWAY_BY_ID[id] || id === current) return
    current = id
    try {
      sessionStorage.setItem(KEY, id)
    } catch {
      /* storage unavailable: keep in memory */
    }
    subs.forEach((f) => f())
  },
  subscribe(f) {
    subs.add(f)
    return () => subs.delete(f)
  },
}

export function useColourway() {
  const id = useSyncExternalStore(lookStore.subscribe, lookStore.get, () => DEFAULT_COLOURWAY)
  return [id, lookStore.set]
}
