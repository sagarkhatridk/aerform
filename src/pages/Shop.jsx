import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import PageIntro from '../components/sections/PageIntro.jsx'
import FilterSortBar, { sortEditions } from '../components/sections/FilterSortBar.jsx'
import EditionGrid from '../components/sections/EditionGrid.jsx'
import { audienceOf, unknownAudience } from '../components/navigation/active.js'
import { PRODUCTS, COLLECTIONS } from '../data/products.js'
import { render, renderSet } from '../utils/format.js'

const TITLE = { all: 'All editions', men: 'Men', women: 'Women' }
// Men and Women are views of the same catalogue: every edition is offered to everyone.
// "EU 36–46" never breaks at the dash.
const SIZE_RUN = (
  <>
    One size run, <span className="whitespace-nowrap">EU 36–46</span>.
  </>
)
const LEDE = {
  all: <>AERFORM 01 in six editions. {SIZE_RUN}</>,
  men: <>The same six editions, offered to everyone. {SIZE_RUN}</>,
  women: <>The same six editions, offered to everyone. {SIZE_RUN}</>,
}
const STUDIO = '/studio/aerform-01-chalk'

/** True where the device can hover with a fine pointer (a mouse or trackpad), tracked live. */
function useCanHover() {
  const query = '(hover: hover) and (pointer: fine)'
  const [can, setCan] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches)
  useEffect(() => {
    const m = matchMedia(query)
    const on = () => setCan(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return can
}

/** The Customisation Studio, offered as the last item of the listing; always shown, whatever the filter. */
function DesignTile() {
  return (
    <article data-design-tile>
      <Link to={STUDIO} className="group studio-sweep grid items-center gap-6 overflow-hidden px-[6%] py-10 outline-offset-4 sm:grid-cols-2 sm:py-12" style={{ '--sweep-x': '72%', '--sweep-y': '50%' }}>
        <div className="max-w-md">
          <p className="label text-[var(--muted)]">Customisation Studio</p>
          <h3 className="display-s mt-3">
            <span className="link-line-hover">Design your own</span>
          </h3>
          <p className="mt-4 text-[15px] leading-relaxed text-[var(--muted)]">Start from any edition and restyle ten regions using the colours and finishes of the six editions.</p>
          <span className="label mt-6 inline-flex items-center gap-2">
            Open the studio <ArrowUpRight size={13} strokeWidth={1.5} aria-hidden="true" />
          </span>
        </div>
        <img
          src={render('chalk', 'float', true)}
          srcSet={renderSet('chalk', 'float')}
          sizes="(min-width: 640px) 40vw, 90vw"
          alt=""
          aria-hidden="true"
          width="1600"
          height="1200"
          loading="lazy"
          decoding="async"
          className="mx-auto w-full max-w-[520px] object-contain transition-transform duration-[1100ms] ease-[var(--ease-out-expo)] group-hover:-translate-y-[2%] group-focus-visible:-translate-y-[2%]"
        />
      </Link>
    </article>
  )
}

/**
 * /shop, /shop?for=men, /shop?for=women: one page, one catalogue. The audience lives in the URL and only
 * changes the heading, the intro and the current tab. The collection filter and the sort are page state.
 * An audience the shop does not have (?for=kids) is cleaned out of the URL rather than half-honoured.
 * No scroll reveals on the listing: a filter change must never leave a tile hidden until the next scroll.
 * A change of filter or sort fades the listing in (opacity only).
 */
export default function Shop() {
  const { search } = useLocation()
  const audience = audienceOf(search)
  const [collection, setCollection] = useState(null)
  const [sort, setSort] = useState('edition')
  const canHover = useCanHover()
  useEffect(() => {
    const before = document.title
    document.title = `${TITLE[audience]} | AERFORM`
    return () => {
      document.title = before
    }
  }, [audience])
  if (unknownAudience(search)) return <Navigate to="/shop" replace />
  const list = sortEditions(collection ? PRODUCTS.filter((p) => p.collection === collection) : PRODUCTS, sort)
  const listName = collection ? `${COLLECTIONS.find((c) => c.slug === collection).name} editions` : 'All editions'
  return (
    <>
      <PageIntro eyebrow="Shop" title={TITLE[audience]} lede={LEDE[audience]} />
      <section data-tone="light" aria-labelledby="shop-list" className="bg-chalk pb-[14vh] pt-[6vh]">
        <div className="frame">
          <h2 id="shop-list" className="sr-only">
            Editions
          </h2>
          <FilterSortBar audience={audience} count={list.length} sort={sort} onSort={setSort} collections={COLLECTIONS} collection={collection} onCollection={setCollection} />
          <div key={`${collection}|${sort}`} className="list-fade mt-10">
            <EditionGrid products={list} layout="editorial" label={listName} hoverAngle={canHover ? 'side' : null} detail="full">
              <DesignTile />
            </EditionGrid>
          </div>
          <p className="mt-14 text-[13px] text-[var(--muted)]">Prices are illustrative. AERFORM is a concept by ActoElevate, and nothing is sold.</p>
        </div>
      </section>
    </>
  )
}
