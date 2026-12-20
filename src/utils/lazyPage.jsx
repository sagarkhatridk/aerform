import { lazy, useState } from 'react'

/**
 * A lazily loaded route page whose code can be fetched ahead of navigation.
 *
 * Why not plain React.lazy: the router commits navigations synchronously (useTransitions={false} in
 * main.jsx), so a page that suspends blanks the content area, and React then holds that fallback for
 * about 300 ms. React.lazy suspends on its first render even when the chunk is already downloaded,
 * because it reads the promise asynchronously. Here, once the chunk has loaded, the page renders
 * directly and never suspends. React.lazy remains the path for a page opened before its chunk arrives
 * (a direct visit or a very early click), with the usual Suspense fallback.
 *
 * One import promise per page, shared by preloading and rendering, so a chunk is requested once.
 * A failed load is forgotten so a later attempt can retry.
 */
export function lazyPage(load, name) {
  let promise = null
  let Loaded = null
  const preload = () =>
    (promise ??= load().then(
      (m) => {
        Loaded = m.default
        return m
      },
      (e) => {
        promise = null
        throw e
      },
    ))
  const Lazy = lazy(preload)
  function Page(props) {
    // Decided once per mount: switching between Lazy and Loaded later would remount the page
    // (on the product page that would reset the viewer when only the edition changes).
    const [Ready] = useState(() => Loaded)
    return Ready ? <Ready {...props} /> : <Lazy {...props} />
  }
  Page.displayName = name
  Page.preload = preload
  return Page
}

/**
 * Fetches the given pages' code ahead of time:
 * - on intent: a pointer over, a touch on or keyboard focus on a same-site link to one of them;
 * - once the first page is idle (after `load`, in an idle callback), one after another in list order,
 *   so put the smallest and most likely first.
 * `pages` is a list of [path prefix, preload, options]; '/shop' matches /shop, /shop?for=men and /shop/....
 * options.idle = false: on intent only, never in the idle queue (for pages that aren't likely first exits).
 * Not on the reel capture route, which must stay deterministic.
 */
export function preloadPages(pages) {
  if (typeof window === 'undefined') return
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  if (location.pathname.startsWith(`${base}/showcase`)) return
  const find = (path) => pages.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))?.[1]
  const quiet = (preload) => preload().catch(() => {})
  const onIntent = (e) => {
    const a = e.target instanceof Element ? e.target.closest('a[href]') : null
    if (!a || a.origin !== location.origin || !a.pathname.startsWith(base)) return
    const preload = find(a.pathname.slice(base.length) || '/')
    if (preload) quiet(preload)
  }
  for (const type of ['pointerover', 'touchstart', 'focusin']) document.addEventListener(type, onIntent, { capture: true, passive: true })
  // One at a time, in list order: fired together they compete with the first page's own downloads, and
  // on a slow connection a page clicked early then waits behind the others (measured: +300 ms).
  const all = () => pages.filter(([, , o]) => o?.idle !== false).reduce((prev, [, preload]) => prev.then(() => quiet(preload)), Promise.resolve())
  const whenIdle = () => (window.requestIdleCallback ? requestIdleCallback(all, { timeout: 4000 }) : setTimeout(all, 2000))
  if (document.readyState === 'complete') whenIdle()
  else addEventListener('load', whenIdle, { once: true })
}
