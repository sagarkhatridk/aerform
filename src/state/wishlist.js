// Wishlist: design keys, in localStorage. A frontend prototype, like the bag.
import { createStore } from './store.js'
import { designKey, parseKey } from '../data/customise.js'

const valid = (list) => (Array.isArray(list) ? [...new Set(list.filter((k) => typeof k === 'string' && designKey(parseKey(k)) === k))].slice(0, 50) : null)
export const wishlistStore = createStore('aerform.wishlist', [], valid)

export const wishlist = {
  toggle(key) {
    let added = false
    wishlistStore.set((list) => {
      added = !list.includes(key)
      return added ? [key, ...list] : list.filter((k) => k !== key)
    })
    return added
  },
}
