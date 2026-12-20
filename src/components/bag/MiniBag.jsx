// Mini-bag drawer (lazy). A frontend prototype: lines live in this browser's storage, nothing is sent
// anywhere, and checkout is not available in this concept.
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { X, Minus, Plus } from 'lucide-react'
import gsap from 'gsap'
import { bag, bagStore, drawer } from '../../state/bag.js'
import { QTY_MAX } from '../../state/design.js'
import { describe } from '../../data/describe.js'
import { parseKey } from '../../data/customise.js'
import { price, render } from '../../utils/format.js'
import { BRAND } from '../../config/brand.js'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function MiniBag() {
  const { open, added } = useSyncExternalStore(drawer.subscribe, drawer.get)
  const lines = bagStore.use()
  const root = useRef(null)
  const panel = useRef(null)
  const shade = useRef(null)
  const closeBtn = useRef(null)
  const opener = useRef(null)
  const count = bag.count(lines)
  const subtotal = lines.reduce((n, l) => n + describe(l.key).price * l.qty, 0)

  // Open and close: GSAP slide (a fade only, with reduced motion). Focus moves in, and back on close.
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const d = reduced() ? 0 : 0.55
    if (open) {
      opener.current = document.activeElement
      el.hidden = false
      document.documentElement.style.overflow = 'hidden'
      gsap.killTweensOf([panel.current, shade.current])
      gsap.fromTo(shade.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: d * 0.8, ease: 'power2.out' })
      gsap.fromTo(panel.current, reduced() ? { autoAlpha: 0 } : { xPercent: 100, autoAlpha: 1 }, { xPercent: 0, autoAlpha: 1, duration: d, ease: 'expo.out' })
      closeBtn.current?.focus({ preventScroll: true })
    } else if (!el.hidden) {
      document.documentElement.style.overflow = ''
      gsap.to(shade.current, { autoAlpha: 0, duration: d * 0.6 })
      gsap.to(panel.current, {
        ...(reduced() ? { autoAlpha: 0 } : { xPercent: 100 }),
        duration: d * 0.7,
        ease: 'power3.in',
        onComplete: () => (el.hidden = true),
      })
      const back = opener.current
      if (back && document.contains(back)) back.focus({ preventScroll: true })
    }
  }, [open])
  useEffect(() => () => (document.documentElement.style.overflow = ''), [])

  // Escape closes; Tab stays inside the drawer.
  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      drawer.close()
      return
    }
    if (e.key !== 'Tab') return
    const f = [...panel.current.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]')]
    if (!f.length) return
    const first = f[0]
    const last = f[f.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const addedLine = added && lines.find((l) => l.id === added)

  return (
    <div ref={root} hidden className="fixed inset-0 z-50" onKeyDown={onKey}>
      <div ref={shade} className="absolute inset-0 bg-graphite/45" onClick={() => drawer.close()} aria-hidden="true" />
      <section
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bag-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-warm text-graphite shadow-[0_0_60px_rgba(17,19,21,0.18)]"
      >
        <header className="flex items-center justify-between border-b border-[var(--rule)] px-6" style={{ height: 'var(--header-h)' }}>
          <h2 id="bag-title" className="label">
            Bag <span className="label-num ml-1.5">({count})</span>
          </h2>
          <button ref={closeBtn} id="bag-close" className="-mr-2 inline-flex h-10 w-10 items-center justify-center" aria-label="Close bag" onClick={() => drawer.close()}>
            <X size={19} strokeWidth={1.4} />
          </button>
        </header>

        <p role="status" className={`border-b border-[var(--rule)] px-6 py-3 text-[13px] ${addedLine ? '' : 'sr-only'}`}>
          {addedLine ? `Added to your bag: ${describe(addedLine.key).title}, EU ${addedLine.size}.` : ''}
        </p>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-5 px-6">
            <p className="display-s">Your bag is empty.</p>
            <Link to="/product/aerform-01-chalk" onClick={() => drawer.close()} className="label link-line">
              Explore AERFORM 01
            </Link>
          </div>
        ) : (
          <ul className="flex-1 overflow-y-auto overscroll-contain px-6" aria-label="Items in your bag">
            {lines.map((l) => (
              <Line key={l.id} line={l} fresh={l.id === added} />
            ))}
          </ul>
        )}

        <footer className="border-t border-[var(--rule)] px-6 pb-6 pt-5">
          <div className="flex items-baseline justify-between">
            <span className="label">Subtotal</span>
            <span className="label-num text-[15px]">{price(subtotal)}</span>
          </div>
          <p className="mt-1.5 text-[12px] text-[var(--muted)]">Concept prices, for illustration. Shipping is not calculated.</p>
          <button
            disabled
            aria-describedby="checkout-note"
            className="label mt-5 flex h-12 w-full cursor-not-allowed items-center justify-center bg-graphite/15 text-graphite/55"
          >
            Checkout
          </button>
          <p id="checkout-note" className="mt-2.5 text-[12px] leading-snug text-[var(--muted)]">
            Checkout is not available in this concept. Your bag is kept in this browser only. {BRAND.conceptNotice}
          </p>
        </footer>
      </section>
    </div>
  )
}

function Line({ line, fresh }) {
  const info = describe(line.key)
  const d = parseKey(line.key)
  const ref = useRef(null)
  useEffect(() => {
    if (!fresh || reduced()) return
    const tw = gsap.fromTo(ref.current, { backgroundColor: 'rgba(201,166,107,0.18)' }, { backgroundColor: 'rgba(201,166,107,0)', duration: 2.2, ease: 'power2.out', delay: 0.3 })
    return () => tw.kill()
  }, [fresh])
  return (
    <li ref={ref} className="-mx-6 flex gap-4 border-b border-[var(--rule)] px-6 py-5 last:border-b-0" data-line={line.id}>
      <div className="relative h-[78px] w-[104px] shrink-0 overflow-hidden" style={{ background: info.cw.env.bg }}>
        <img
          src={line.thumb || render(d.base, 'float', true)}
          alt=""
          className="absolute inset-0 h-full w-full object-contain"
          loading="lazy"
          decoding="async"
        />
        {!line.thumb && info.custom && (
          <span className="label absolute inset-x-0 bottom-0 bg-graphite/70 px-1 py-0.5 text-center text-[8px] text-chalk">Base edition shown</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[14px] font-medium leading-snug">{info.title}</p>
          <p className="label-num whitespace-nowrap text-[13px]">{price(info.price * line.qty)}</p>
        </div>
        <p className="mt-0.5 text-[12px] text-[var(--muted)]">
          <span className="label-num text-[11px]">{info.code}</span>
          {info.custom ? ` · ${info.basis}` : ''}
        </p>
        <p className="mt-0.5 text-[12px] text-[var(--muted)]">EU {line.size}</p>
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center border border-[var(--rule)]" role="group" aria-label={`Quantity, ${info.title}, EU ${line.size}`}>
            <button className="inline-flex h-8 w-8 items-center justify-center disabled:opacity-30" aria-label="Decrease quantity" disabled={line.qty <= 1} onClick={() => bag.setQty(line.id, line.qty - 1)}>
              <Minus size={13} strokeWidth={1.5} />
            </button>
            <span className="label-num w-7 text-center text-[13px]" aria-live="polite">
              {line.qty}
            </span>
            <button className="inline-flex h-8 w-8 items-center justify-center disabled:opacity-30" aria-label="Increase quantity" disabled={line.qty >= QTY_MAX} onClick={() => bag.setQty(line.id, line.qty + 1)}>
              <Plus size={13} strokeWidth={1.5} />
            </button>
          </div>
          <button className="label text-[var(--muted)] underline-offset-4 hover:text-graphite hover:underline" onClick={() => {
              bag.remove(line.id)
              document.getElementById('bag-close')?.focus()
            }} aria-label={`Remove ${info.title}, EU ${line.size}`}>
            Remove
          </button>
        </div>
      </div>
    </li>
  )
}
