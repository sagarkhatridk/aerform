// Small external store kept in localStorage, read with useSyncExternalStore. Used by the design,
// bag and wishlist state (each its own store, so they stay independent). No backend.
import { useSyncExternalStore } from 'react'

export function createStore(key, initial, validate = (v) => v) {
  const load = () => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? validate(JSON.parse(raw)) ?? initial : initial
    } catch {
      return initial
    }
  }
  let state = typeof window === 'undefined' ? initial : load()
  const subs = new Set()
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {
      /* storage unavailable or full: keep in memory for this visit */
    }
  }
  const store = {
    get: () => state,
    set(next) {
      const v = typeof next === 'function' ? next(state) : next
      if (v === state) return
      state = v
      save()
      subs.forEach((f) => f())
    },
    subscribe(f) {
      subs.add(f)
      return () => subs.delete(f)
    },
    use: () => useSyncExternalStore(store.subscribe, store.get, () => initial),
  }
  // Stored data that did not validate as it was is written back cleaned, so storage and screen agree.
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(key)
      if (raw !== null && raw !== JSON.stringify(state)) save()
    } catch {
      /* ignore */
    }
  }
  // Another tab changed it: follow.
  if (typeof window !== 'undefined')
    window.addEventListener('storage', (e) => {
      if (e.key !== key) return
      state = load()
      subs.forEach((f) => f())
    })
  return store
}
