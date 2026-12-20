import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ShoppingBag, Menu, X } from 'lucide-react'
import Logo from '../ui/Logo.jsx'
import { NAV } from '../../config/brand.js'
import { bag, bagStore, drawer } from '../../state/bag.js'
import { isActive } from './active.js'

/**
 * Transparent over the hero, solid once the page scrolls. Ink colour follows the tone
 * (data-tone="light|dark") of whichever section sits under the header.
 */
export default function Header() {
  const [solid, setSolid] = useState(false)
  const [tone, setTone] = useState('light')
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const location = useLocation()
  const { pathname, search } = location

  // Men -> Women keeps the pathname (/shop), so the menu also closes when only the query changes.
  useEffect(() => {
    setOpen(false)
  }, [pathname, search])
  useEffect(() => {
    let raf = 0
    const check = () => {
      raf = 0
      const h = ref.current?.getBoundingClientRect().bottom ?? 100
      setSolid(window.scrollY > 24)
      const el = document.elementFromPoint(window.innerWidth / 2, h + 2)
      setTone(el?.closest('[data-tone]')?.getAttribute('data-tone') || 'light')
    }
    const on = () => !raf && (raf = requestAnimationFrame(check))
    check()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    // Sections whose tone changes in place (the hero follows the colourway) announce it.
    window.addEventListener('aerform:tone', on)
    return () => {
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
      window.removeEventListener('aerform:tone', on)
      cancelAnimationFrame(raf)
    }
  }, [pathname])

  const dark = tone === 'dark'
  const ink = dark ? 'text-chalk' : 'text-graphite'
  const bg = solid ? (dark ? 'bg-graphite/80 backdrop-blur-md' : 'bg-chalk/80 backdrop-blur-md') : 'bg-transparent'
  const rule = solid ? (dark ? 'border-chalk/10' : 'border-graphite/10') : 'border-transparent'

  return (
    <header
      ref={ref}
      data-tone={tone}
      className={`sticky top-0 z-30 border-b transition-[background-color,border-color,color] duration-500 ${ink} ${bg} ${rule}`}
      style={{ height: 'var(--header-h)', marginBottom: 'calc(var(--header-h) * -1)' }}
    >
      <div className="frame grid h-full grid-cols-[1fr_auto_1fr] items-center">
        <Link to="/" aria-label="AERFORM home" className="justify-self-start">
          <Logo />
        </Link>
        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-9">
            {NAV.primary.map((n) => {
              const current = isActive(n.to, location)
              // Current page: full opacity and an underline (not colour alone), and aria-current for assistive tech.
              return (
                <li key={n.label}>
                  <Link
                    to={n.to}
                    aria-current={current ? 'page' : undefined}
                    data-nav-active={current || undefined}
                    className={`label inline-block py-2 transition-opacity hover:opacity-100 ${current ? 'underline decoration-1 underline-offset-[7px] opacity-100' : 'opacity-80'}`}
                  >
                    {n.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
        <div className="col-start-3 flex items-center justify-self-end gap-1 sm:gap-2">
          <BagButton />
          <button className="inline-flex h-10 w-10 items-center justify-center lg:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <Menu size={19} strokeWidth={1.4} />
          </button>
        </div>
      </div>
      {open && <MobileMenu location={location} onClose={() => setOpen(false)} />}
    </header>
  )
}

// Opens the mini-bag drawer. The count is the number of pairs in the bag (stored in this browser).
function BagButton() {
  const n = bag.count(bagStore.use())
  return (
    <button
      aria-label={`Shopping bag, ${n} ${n === 1 ? 'item' : 'items'}`}
      aria-haspopup="dialog"
      className="relative inline-flex h-10 w-10 items-center justify-center"
      onClick={() => drawer.open()}
      data-bag-count={n}
    >
      <ShoppingBag size={17} strokeWidth={1.4} />
      <span className="label-num absolute right-1 top-1.5 text-[9px]">{n}</span>
    </button>
  )
}

function MobileMenu({ location, onClose }) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 flex flex-col bg-graphite text-chalk" data-tone="dark">
      <div className="frame flex items-center justify-between" style={{ height: 'var(--header-h)' }}>
        <Logo />
        <button aria-label="Close menu" className="inline-flex h-10 w-10 items-center justify-center" onClick={onClose}>
          <X size={20} strokeWidth={1.4} />
        </button>
      </div>
      <nav className="frame mt-10 flex-1" aria-label="Mobile">
        <ul>
          {NAV.primary.map((n, i) => {
            const current = isActive(n.to, location)
            return (
              <li key={n.label} className="border-b border-chalk/10">
                <Link
                  to={n.to}
                  onClick={onClose}
                  aria-current={current ? 'page' : undefined}
                  data-nav-active={current || undefined}
                  className="flex items-baseline gap-4 py-4"
                >
                  <span className={`label-num ${current ? 'text-champagne' : 'text-silver'}`}>0{i + 1}</span>
                  <span className={`display-m ${current ? 'underline decoration-2 underline-offset-[10px]' : ''}`}>{n.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
        <div className="label mt-10 flex gap-6 text-silver">
          <Link to="/studio/aerform-01-chalk" className="inline-block py-2">Design studio</Link>
        </div>
      </nav>
    </div>
  )
}
