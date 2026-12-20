import { useRef } from 'react'
import { PRODUCT_BY_SLUG as P } from '../../data/products.js'
import EditionTile from '../product/EditionTile.jsx'
import { Button } from '../ui/primitives.jsx'
import SectionHeader from '../sections/SectionHeader.jsx'
import { useScrollMotion } from '../../motion/useScrollMotion.js'

export default function FeaturedCollection() {
  const ref = useRef(null)
  useScrollMotion(ref)
  return (
    <section ref={ref} data-tone="light" aria-labelledby="fc-title" className="bg-chalk py-[14vh]">
      <div className="frame">
        <SectionHeader
          n="05"
          eyebrow="The editions"
          id="fc-title"
          title={
            <>
              Six editions.
              <br />
              <span className="text-arch">One form.</span>
            </>
          }
          aside={
            <>
              <Button to="/shop" variant="line">View all editions</Button>
              <p className="label text-[var(--muted)]">Concept prices, for illustration</p>
            </>
          }
        />

        <div className="grid-12 mt-[9vh] gap-y-14">
          <EditionTile product={P['aerform-01-graphite']} large fill sizes="(min-width: 768px) 58vw, 100vw" className="col-span-12 md:col-span-7 md:row-span-2" aspect="aspect-[4/5] md:aspect-auto md:min-h-[520px]" />
          <EditionTile product={P['aerform-01-chalk']} sizes="(min-width: 768px) 42vw, (min-width: 640px) 50vw, 100vw" className="col-span-12 sm:col-span-6 md:col-span-5" aspect="aspect-[5/4]" />
          <EditionTile product={P['aerform-01-electric']} sizes="(min-width: 768px) 42vw, (min-width: 640px) 50vw, 100vw" className="col-span-12 sm:col-span-6 md:col-span-5" aspect="aspect-[5/4]" />
          <EditionTile product={P['aerform-01-sandstone']} angle="side" sizes="(min-width: 768px) 34vw, (min-width: 640px) 50vw, 100vw" className="col-span-12 sm:col-span-6 md:col-span-4 md:mt-[6vh]" aspect="aspect-[4/5]" />
          <EditionTile product={P['aerform-01-silver']} sizes="(min-width: 768px) 34vw, (min-width: 640px) 50vw, 100vw" className="col-span-12 sm:col-span-6 md:col-span-4" aspect="aspect-[4/5]" />
          <EditionTile product={P['aerform-01-forest']} angle="side" sizes="(min-width: 768px) 34vw, 100vw" className="col-span-12 md:col-span-4 md:mt-[12vh]" aspect="aspect-[4/5]" />
        </div>
      </div>
    </section>
  )
}
