import { useEffect } from 'react'

/**
 * Scroll motion for one homepage section, declared in markup:
 *   data-reveal            fades and lifts the element in once, as it reaches 88% of the viewport height
 *   data-reveal="fade"     opacity only
 *   data-reveal="mask"     uncovers the element upwards (clip-path); its <img> settles from a slight zoom
 *   data-reveal="line"     draws a hairline from the left (scaleX)
 *   data-delay="0.6"       delays a reveal; data-at="figure" makes the closest ancestor its trigger
 *   data-stagger           on a parent: its plain data-reveal descendants follow each other by 80 ms
 *   data-parallax="6"      drifts the element by ±6% of its height while its parent crosses the viewport,
 *                          eased (0.6 s), from 768 px up only: never on phones
 *
 * Rules that keep it calm and safe:
 * - GSAP is loaded on demand (its own chunk; the main bundle doesn't grow). Its ticker sleeps on its own
 *   once nothing is animating.
 * - ScrollTrigger is deliberately not used: it keeps a requestAnimationFrame loop running for as long as
 *   it is enabled, measured here at about 3% of the main thread with nothing moving (docs/phase4/test-report.md).
 *   Instead, one passive scroll listener checks the pending triggers at most once per frame while you
 *   scroll. With nothing on screen moving, nothing runs.
 * - Only elements still below the fold when the section sets up are animated. Anything already in view
 *   stays as it is, so content never flashes or disappears.
 * - Reveals play once and are never reversed. A fast jump past an element plays it too (the test is "has
 *   reached the line", not "is intersecting"), so every element always ends fully visible.
 * - Transforms, opacity and clip-path only: no layout shift. prefers-reduced-motion: nothing is set up.
 * - Opacity, never visibility (Phase 6.5): content waiting for its reveal stays in the accessibility tree
 *   and in the Tab order. Focus moving into the section plays all of its pending reveals at once, so a
 *   keyboard user never lands on something invisible.
 * - Everything runs in a gsap.context and is reverted on unmount; listeners are removed.
 */
export function useScrollMotion(ref, deps = []) {
  useEffect(() => {
    const root = ref.current
    if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let dead = false
    let cleanup = () => {}
    import('gsap').then(({ gsap }) => {
      if (dead) return
      const fold = innerHeight * 0.92
      const below = (el) => el.getBoundingClientRect().top > fold
      // A bare `data-reveal` in JSX renders as data-reveal="true".
      const plain = (el) => !el.dataset.reveal || el.dataset.reveal === 'true'
      const ease = 'expo.out'
      const pending = new Map() // trigger element -> [play functions]
      const queue = (trigger, play) => pending.set(trigger, [...(pending.get(trigger) || []), play])
      const parallax = []
      const wide = matchMedia('(min-width: 768px)')

      const ctx = gsap.context(() => {
        const grouped = new Set()
        root.querySelectorAll('[data-stagger]').forEach((group) => {
          const items = [...group.querySelectorAll('[data-reveal]')].filter((el) => plain(el) && below(el))
          if (!items.length) return
          items.forEach((el) => grouped.add(el))
          gsap.set(items, { opacity: 0, y: 22 })
          queue(group, () => gsap.to(items, { opacity: 1, y: 0, duration: 1, ease, stagger: 0.08 }))
        })
        root.querySelectorAll('[data-reveal]').forEach((el) => {
          if (grouped.has(el) || !below(el)) return
          const kind = el.dataset.reveal
          const trigger = (el.dataset.at && el.closest(el.dataset.at)) || el
          const delay = +el.dataset.delay || 0
          if (kind === 'mask') {
            const img = el.querySelector('img')
            gsap.set(el, { clipPath: 'inset(100% 0% 0% 0%)' })
            if (img) gsap.set(img, { scale: 1.08 })
            queue(trigger, () => {
              gsap.to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, delay, ease: 'expo.inOut', clearProps: 'clipPath' })
              if (img) gsap.to(img, { scale: 1, duration: 1.6, delay, ease, clearProps: 'scale' })
            })
          } else if (kind === 'line') {
            gsap.set(el, { scaleX: 0, transformOrigin: '0 50%' })
            queue(trigger, () => gsap.to(el, { scaleX: 1, duration: 1.2, delay, ease }))
          } else {
            gsap.set(el, { opacity: 0, y: kind === 'fade' ? 0 : 22 })
            queue(trigger, () => gsap.to(el, { opacity: 1, y: 0, duration: 1, delay, ease }))
          }
        })
        root.querySelectorAll('[data-parallax]').forEach((el) => {
          const d = +el.dataset.parallax || 6
          parallax.push({ el, box: el.parentElement, d, to: gsap.quickTo(el, 'yPercent', { duration: 0.6, ease: 'power3.out' }) })
        })
      }, root)

      let raf = 0
      const check = () => {
        raf = 0
        const vh = innerHeight
        for (const [trigger, plays] of pending) {
          if (trigger.getBoundingClientRect().top > vh * 0.88) continue
          pending.delete(trigger)
          ctx.add(() => plays.forEach((play) => play()))
        }
        if (wide.matches) {
          for (const p of parallax) {
            const r = p.box.getBoundingClientRect()
            if (r.bottom < 0 || r.top > vh) continue
            p.to(p.d - 2 * p.d * Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))))
          }
        }
        // Nothing left to reveal and no parallax: this section no longer needs the scroll at all.
        if (!pending.size && !parallax.length) detach()
      }
      const onScroll = () => {
        raf ||= requestAnimationFrame(check)
      }
      // Keyboard focus inside the section: reveal everything still pending here, now.
      const onFocus = () => {
        for (const [trigger, plays] of pending) {
          pending.delete(trigger)
          ctx.add(() => plays.forEach((play) => play()))
        }
      }
      root.addEventListener('focusin', onFocus)
      const onWidth = () => {
        if (!wide.matches) parallax.forEach((p) => gsap.set(p.el, { yPercent: 0 }))
        onScroll()
      }
      let attached = true
      const detach = () => {
        if (!attached) return
        attached = false
        removeEventListener('scroll', onScroll)
        root.removeEventListener('focusin', onFocus)
        removeEventListener('resize', onScroll)
        wide.removeEventListener('change', onWidth)
      }
      addEventListener('scroll', onScroll, { passive: true })
      addEventListener('resize', onScroll, { passive: true })
      wide.addEventListener('change', onWidth)
      onScroll()

      cleanup = () => {
        detach()
        cancelAnimationFrame(raf)
        ctx.revert()
      }
    })
    return () => {
      dead = true
      cleanup()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
