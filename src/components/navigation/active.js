// Which navigation link is the current page. Shared by the header, the mobile menu and the shop's
// audience switch, so they can never disagree.
//
// NavLink matches the pathname only, so on any /shop URL "Men" and "Women" were both active.
// The shop is one route with an audience in the query: /shop (all), /shop?for=men, /shop?for=women.

export const AUDIENCES = [
  { id: 'all', label: 'All' },
  { id: 'men', label: 'Men' },
  { id: 'women', label: 'Women' },
]

/** The audience a query string asks for. Anything other than men or women (missing, misspelt) means all. */
export function audienceOf(search) {
  const v = new URLSearchParams(search).get('for')
  return v === 'men' || v === 'women' ? v : 'all'
}

/** True when the query names an audience the shop does not have (so the URL can be cleaned up). */
export const unknownAudience = (search) => {
  const v = new URLSearchParams(search).get('for')
  return v !== null && v !== 'men' && v !== 'women'
}

export const shopHref = (audience) => (audience === 'men' || audience === 'women' ? `/shop?for=${audience}` : '/shop')

const trim = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : p)

/**
 * Is `to` (a link target, possibly with a query) the current page at `location`?
 * Shop links compare the audience as well; other links match their path and anything below it,
 * so "Collections" stays active on /collections/night.
 */
export function isActive(to, { pathname, search }) {
  const [path, query = ''] = to.split('?')
  const here = trim(pathname)
  if (path === '/shop') return here === '/shop' && audienceOf(search) === audienceOf(query)
  return here === path || here.startsWith(`${path}/`)
}
