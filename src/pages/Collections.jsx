import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import PageIntro from '../components/sections/PageIntro.jsx'
import SectionHeader from '../components/sections/SectionHeader.jsx'
import CollectionBand, { collectionAnchor } from '../components/sections/CollectionBand.jsx'
import { Button } from '../components/ui/primitives.jsx'
import { COLLECTIONS, PRODUCTS } from '../data/products.js'
import { useSectionScroll } from '../hooks/useSectionScroll.js'
import { useScrollMotion } from '../motion/useScrollMotion.js'
import { pad, price, render, renderSet } from '../utils/format.js'
import NotFound from './NotFound.jsx'

const NAME = Object.fromEntries(COLLECTIONS.map((c) => [c.slug, c.name]))

// Each collection's band (Phase 6 plan, section 3): its own light, the same structure, Night mirrored.
// Grounds are the editions' own studio colours (src/data/colourways.js), picked so no tile sits on
// its own colour. Photographs: CREDITS.md. Close-ups: our renders.
const BANDS = {
  studio: { tone: 'light', ground: 'var(--color-warm)', lead: 'chalk', photo: 'studio-ribs', closeup: ['silver', 'laceMacro', 'Silver, laces and eyelets'] },
  night: { tone: 'dark', ground: 'var(--color-graphite-2)', mirror: true, lead: 'electric', photo: 'night-tunnel', closeup: ['electric', 'heelMacro', 'Electric, heel'] },
  terrain: { tone: 'light', ground: '#F3EEE4', lead: 'sandstone', photo: 'terrain-dunes', closeup: ['forest', 'soleMacro', 'Forest, sole edge'] },
}

/**
 * /collections and /collections/:slug (studio, night, terrain): one page, opened at the named
 * collection (also on refresh). Unknown slugs are a 404. Built only from existing data: the editions,
 * their renders, and the credited mood photographs. Prices are illustrative.
 */
export default function Collections() {
  const { slug } = useParams()
  const collection = slug ? COLLECTIONS.find((c) => c.slug === slug) : null
  useSectionScroll(collection ? collectionAnchor(collection.slug) : null)
  useEffect(() => {
    const before = document.title
    document.title = `${collection ? `${collection.name} collection` : 'Collections'} | AERFORM`
    return () => {
      document.title = before
    }
  }, [collection])
  if (slug && !collection) return <NotFound />
  return (
    <>
      <PageIntro
        eyebrow="Collections"
        ghost="03"
        title={
          <>
            Three collections.
            <br />
            Six editions.
          </>
        }
        lede="AERFORM 01 in six editions, two in each collection."
      >
        <nav aria-label="Collections on this page">
          <ul className="flex flex-wrap gap-x-8 gap-y-2">
            {COLLECTIONS.map((c, i) => (
              <li key={c.slug}>
                <Link to={`/collections/${c.slug}`} className="label inline-flex min-h-11 items-center gap-3" aria-current={c.slug === slug ? 'location' : undefined}>
                  <span className="label-num text-[var(--muted)]">{pad(i + 1)}</span>
                  <span className={c.slug === slug ? 'link-line' : 'link-line-hover'}>{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </PageIntro>

      {COLLECTIONS.map((c, i) => (
        <CollectionBand key={c.slug} collection={c} n={pad(i + 1)} products={PRODUCTS.filter((p) => p.collection === c.slug)} {...BANDS[c.slug]} />
      ))}

      <Compare />
    </>
  )
}

/** All six editions side by side, in edition order: side view, code, name, collection and price. */
function Compare() {
  const ref = useRef(null)
  useScrollMotion(ref)
  return (
    <section ref={ref} data-tone="light" aria-labelledby="compare-title" className="bg-chalk py-[14vh]" data-compare>
      <div className="frame">
        <SectionHeader
          n="04"
          eyebrow="All editions"
          id="compare-title"
          title="Side by side."
          aside={<p className="max-w-[26em] text-[14px] leading-relaxed text-[var(--muted)] md:text-right">One shoe, AERFORM 01, in six editions. One size run, EU 36–46. Prices are illustrative; nothing is sold.</p>}
        />
        <ul aria-label="All six editions" className="mt-[7vh] grid grid-cols-2 gap-x-[clamp(12px,1.6vw,24px)] gap-y-10 md:grid-cols-3 xl:grid-cols-6" data-stagger>
          {PRODUCTS.map((p) => (
            <li key={p.slug} data-reveal>
              <Link to={`/product/${p.slug}`} className="group block outline-offset-4">
                <div data-tone={p.cw.env.tone} className="studio-sweep relative aspect-[4/3] overflow-hidden" style={{ '--bg': p.cw.env.bg, '--sweep': p.cw.env.sweep, '--sweep-x': '50%', '--sweep-y': '55%' }}>
                  <img
                    src={render(p.colourway, 'side', true)}
                    srcSet={renderSet(p.colourway, 'side')}
                    sizes="(min-width: 1280px) 15vw, (min-width: 768px) 30vw, 46vw"
                    alt={`${p.title} in ${p.cw.name}, side view. Render.`}
                    width="1600"
                    height="1200"
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-contain p-[4%] transition-transform duration-[1100ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.03] group-focus-visible:scale-[1.03]"
                  />
                </div>
                <div className="mt-3 border-t border-[var(--rule)] pt-3">
                  <p className="label flex justify-between gap-2 text-[var(--muted)]">
                    <span className="label-num">{p.cw.code}</span>
                    <span>{NAME[p.collection]}</span>
                  </p>
                  <p className="mt-1.5 flex items-start justify-between gap-2">
                    <span className="font-display text-[17px] font-medium leading-tight tracking-[-0.015em]">
                      <span className="link-line-hover">{p.cw.name}</span>
                    </span>
                    <ArrowUpRight size={14} strokeWidth={1.5} className="mt-1 shrink-0 opacity-50 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                  </p>
                  <p className="label-num mt-1 text-[13px]">{price(p.price)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-[10vh] flex flex-col items-start gap-6 border-t border-[var(--rule)] pt-10 sm:flex-row sm:items-center sm:gap-10">
          <Button to="/shop">Shop all editions</Button>
          <Button to="/studio/aerform-01-chalk" variant="line" className="min-h-11">Open the studio</Button>
        </div>
      </div>
    </section>
  )
}
