import { useEffect } from 'react'

/**
 * Scroll to the element with this id once the page has rendered: for URLs that name a section of a
 * page, such as /collections/night. Works on a direct visit and on refresh, because it runs on mount.
 *
 * It waits two frames: Layout scrolls to the top on every new pathname in its own effect, which React
 * runs after this one (parent effects run after their children's), so scrolling at once would be undone.
 * Instant, not smooth: the page is arriving, not moving. The target's scroll-margin clears the header.
 */
export function useSectionScroll(id) {
  useEffect(() => {
    if (!id) return
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' })
      })
    })
    return () => cancelAnimationFrame(raf)
  }, [id])
}
