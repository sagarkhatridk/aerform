import { useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import PageIntro from '../../components/sections/PageIntro.jsx'
import SectionHeader from '../../components/sections/SectionHeader.jsx'
import EditionGrid from '../../components/sections/EditionGrid.jsx'
import FilterSortBar, { sortEditions } from '../../components/sections/FilterSortBar.jsx'
import CollectionBand from '../../components/sections/CollectionBand.jsx'
import { Button } from '../../components/ui/primitives.jsx'
import { audienceOf } from '../../components/navigation/active.js'
import { COLLECTIONS, PRODUCTS } from '../../data/products.js'
import { useScrollMotion } from '../../motion/useScrollMotion.js'

/**
 * DEVELOPMENT ONLY (/dev/foundation, registered only when import.meta.env.DEV): the Phase 6 shared
 * components side by side, for review and screenshots before the pages that use them exist.
 * Not part of the production build.
 */
export default function Foundation() {
  const ref = useRef(null)
  useScrollMotion(ref)
  const [sort, setSort] = useState('edition')
  const audience = audienceOf(useLocation().search)
  const list = sortEditions(PRODUCTS, sort)
  return (
    <>
      <PageIntro n="00" eyebrow="Development preview" title="Shared components" lede="PageIntro, SectionHeader, FilterSortBar, EditionGrid and CollectionBand, with catalogue data only." />
      <section ref={ref} data-tone="light" aria-labelledby="dev-grid" className="bg-chalk py-[12vh]">
        <div className="frame">
          <SectionHeader n="01" eyebrow="SectionHeader" id="dev-grid" title="Edition grid." aside={<Button to="/shop" variant="line">An aside action</Button>} />
          <FilterSortBar audience={audience} count={list.length} sort={sort} onSort={setSort} className="mt-[6vh]" />
          <EditionGrid products={list} label="All editions" className="mt-10" />
        </div>
      </section>
      <CollectionBand n="02" collection={COLLECTIONS[1]} tone="dark" ground="var(--color-graphite-2)" mirror lead="electric" photo="night-tunnel" closeup={['electric', 'heelMacro', 'Electric, heel']} products={PRODUCTS.filter((p) => p.collection === 'night')} />
    </>
  )
}
