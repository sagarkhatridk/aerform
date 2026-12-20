// AERFORM 01 product page: /product/aerform-01-<edition>. Lazy route (own chunk); the 3D viewer is a
// further lazy chunk. Edition, Customisation Studio, size and quantity live in the design store
// (state/design.js); the bag is separate (state/bag.js).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import NotFound from './NotFound.jsx'
import ProductViewer from '../components/product/ProductViewer.jsx'
import BuyPanel from '../components/product/BuyPanel.jsx'
import Studio from '../components/product/Studio.jsx'
import SavedDesigns from '../components/product/SavedDesigns.jsx'
import Details from '../components/product/Details.jsx'
import Info from '../components/product/Info.jsx'
import { PRODUCT_BY_SLUG } from '../data/products.js'
import { REGION_BY_ID, designKey, isCustom } from '../data/customise.js'
import { describe } from '../data/describe.js'
import { designStore, design as actions } from '../state/design.js'
import { bag, drawer } from '../state/bag.js'
import { price } from '../utils/format.js'

export default function Product() {
  const { slug } = useParams()
  const product = PRODUCT_BY_SLUG[slug]
  return product ? <ProductPage key="product" product={product} /> : <NotFound />
}

function ProductPage({ product }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const d = designStore.use()
  // The URL names the edition: the design follows it (a customisation on another edition is saved first).
  const [switchMsg, setSwitchMsg] = useState('')
  useEffect(() => {
    const saved = actions.open(product.colourway)
    if (saved) {
      setSwitchMsg('Your custom design was saved. Restore it from Saved designs.')
      setSavedOpen(true)
    }
  }, [product.colourway])
  const design = d.base === product.colourway ? d : { ...d, base: product.colourway, overrides: {} }
  const info = describe(design)
  const key = designKey(design)
  const cw = info.cw

  const [studioOpen, setStudioOpen] = useState(() => params.get('studio') === '1')
  const [savedOpen, setSavedOpen] = useState(false)
  const [region, setRegion] = useState('upper')
  const [highlightOn, setHighlightOn] = useState(true)
  const [sizeError, setSizeError] = useState(false)
  const viewer = useRef(null)
  const addRef = useRef(null)
  const [live, setLive] = useState(false)

  useEffect(() => {
    document.title = `${info.custom ? 'AERFORM 01, custom design' : product.title} | AERFORM`
  }, [info.custom, product.title])

  // /studio/:slug lands here with ?studio=1: open the Studio and bring it into view.
  useEffect(() => {
    if (params.get('studio') !== '1') return
    setStudioOpen(true)
    requestAnimationFrame(() => document.getElementById('studio')?.scrollIntoView({ block: 'start' }))
    setParams((p) => (p.delete('studio'), p), { replace: true })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Is the live viewer up? (Details offer "View in 3D" only then.)
  useEffect(() => {
    const id = setInterval(() => {
      const on = !!viewer.current?.live()
      setLive(on)
      if (on) clearInterval(id)
    }, 400)
    return () => clearInterval(id)
  }, [])

  // Studio region -> camera and highlight.
  const pickRegion = useCallback((id) => {
    setRegion(id)
    viewer.current?.showShot(REGION_BY_ID[id].shot === 'float' ? null : REGION_BY_ID[id].shot)
  }, [])
  const toggleStudio = () => {
    const next = !studioOpen
    setStudioOpen(next)
    if (next) {
      viewer.current?.showShot(REGION_BY_ID[region].shot === 'float' ? null : REGION_BY_ID[region].shot)
      // Below 1024 px the Studio's top lands just under the pinned viewer (scroll-margin in index.css).
      requestAnimationFrame(() => document.getElementById('studio')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: matchMedia('(max-width: 1023.98px)').matches ? 'start' : 'nearest' }))
    } else viewer.current?.showShot(null)
  }
  const highlight = useMemo(() => (studioOpen && highlightOn ? REGION_BY_ID[region].parts : null), [studioOpen, highlightOn, region])

  // Restore a saved design: its edition's page (the URL names the edition), with the Studio open.
  const restoreSaved = (entry) => {
    const r = actions.restore(entry)
    if (!r) return null
    if (r.design.base !== product.colourway) navigate(`/product/aerform-01-${r.design.base}`, { replace: true, state: { keepScroll: true } })
    setStudioOpen(true)
    viewer.current?.showShot(null)
    return r
  }

  const pickEdition = (id) => {
    if (id === design.base) return
    navigate(`/product/aerform-01-${id}`, { replace: true, state: { keepScroll: true } })
  }

  const add = () => {
    if (!design.size) {
      setSizeError(true)
      const first = document.querySelector('[data-sizes] [tabindex="0"]')
      first?.scrollIntoView({ block: 'center', behavior: 'auto' })
      first?.focus({ preventScroll: true })
      return
    }
    const thumb = isCustom(design) ? viewer.current?.snapshot() : null
    const res = bag.add(design, thumb)
    if (res.ok) drawer.open(res.line.id)
  }

  const viewIn3D = (shot) => {
    viewer.current?.showShot(shot)
    const el = viewer.current?.element()
    el?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    viewer.current?.focus()
  }

  // Mobile: a compact Add to Bag bar once the main button has scrolled out of view above.
  const [showBar, setShowBar] = useState(false)
  // A position check on scroll, not an IntersectionObserver: a fast fling (or a jump) can carry the
  // button from below the fold to above it without it ever intersecting, and no callback would fire.
  useEffect(() => {
    let raf = 0
    const check = () => {
      raf = 0
      const el = addRef.current
      if (el) setShowBar(el.getBoundingClientRect().bottom < 0)
    }
    const on = () => !raf && (raf = requestAnimationFrame(check))
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    check()
    return () => {
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
      cancelAnimationFrame(raf)
    }
  }, [])

  // While the Studio is open the bar is not shown: the viewer is already pinned, and the Studio has its
  // own Add to Bag button below 1024 px. One sticky layer fewer, more room for the options.
  const bar = showBar && !studioOpen

  return (
    <div className="bg-chalk">
      <section aria-label={`${info.title}, ${info.edition}`} className="frame grid-12 pt-[var(--header-h)]">
        {/* Viewer: first on mobile; sticky beside the panel from 1024 px. While the Studio is open on a
            phone it stays pinned (shorter) so the shoe is visible while choosing. */}
        {/* Below 1024 px the wrapper is display: contents, so the viewer's sticky containing block is
            the whole section (it would have no room to stick inside a wrapper of its own height). */}
        <div className="col-span-12 max-lg:contents lg:col-span-7 xl:col-span-8">
          <div
            data-tone={cw.env.tone}
            className={`studio-sweep tone-shift col-span-12 -mx-[var(--gutter)] h-[62svh] min-h-[340px] px-[var(--gutter)] text-[var(--ink)] lg:sticky lg:top-[var(--header-h)] lg:mx-0 lg:h-[calc(100svh-var(--header-h)-16px)] lg:max-h-[980px] lg:px-5 ${studioOpen ? 'viewer-pinned' : ''}`}
            style={{ '--bg': cw.env.bg, '--sweep': cw.env.sweep, '--sweep-x': '50%', '--sweep-y': '46%' }}
            data-viewer
          >
            <ProductViewer ref={viewer} lookKey={key} highlight={highlight} title={`AERFORM 01, ${info.custom ? `custom design ${info.code}` : info.edition}`} custom={info.custom} />
          </div>
        </div>

        <div className="col-span-12 pb-16 pt-8 lg:col-span-5 lg:pl-[clamp(8px,2vw,40px)] lg:pt-10 xl:col-span-4">
          <BuyPanel
            product={product}
            info={info}
            design={design}
            onPickEdition={pickEdition}
            studioOpen={studioOpen}
            onToggleStudio={toggleStudio}
            onAdd={add}
            addRef={addRef}
            sizeError={sizeError}
            setSizeError={setSizeError}
          />
          <SavedDesigns currentKey={key} open={savedOpen} setOpen={setSavedOpen} onRestore={restoreSaved} />
          <p role="status" className={`text-[12px] text-[var(--muted)] ${switchMsg ? 'mt-3' : ''}`}>
            {switchMsg}
          </p>
          {studioOpen && (
            <div className="mt-8">
              <Studio design={design} region={region} setRegion={pickRegion} highlightOn={highlightOn} setHighlightOn={setHighlightOn} onAdd={add} addLabel={`Add to Bag · ${price(info.price * design.qty)}`} onSaved={() => setSavedOpen(true)} />
            </div>
          )}
        </div>
      </section>

      <Details cw={cw} custom={info.custom} live={live} onView3D={viewIn3D} />
      <Info product={product} info={info} custom={info.custom} />

      {/* Mobile Add to Bag bar */}
      <div
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-[var(--rule)] bg-chalk/95 backdrop-blur-md transition-transform duration-300 lg:hidden ${bar ? 'translate-y-0' : 'translate-y-full'}`}
        aria-hidden={!bar}
        inert={!bar ? true : undefined}
        data-sticky-bar
      >
        <div className="frame flex h-16 items-center justify-between gap-3">
          <span className="min-w-0">
            <span className="block truncate text-[13px]">{info.custom ? `Custom design ${info.code}` : info.edition}</span>
            <span className="label-num text-[12px] text-[var(--muted)]">
              {price(info.price)} {design.size ? `· EU ${design.size}` : '· choose a size'}
            </span>
          </span>
          <button type="button" onClick={add} className="label h-11 shrink-0 bg-graphite px-5 text-chalk">
            Add to Bag
          </button>
        </div>
      </div>
    </div>
  )
}
