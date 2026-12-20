import { useRef } from 'react'
import SectionHeader from './SectionHeader.jsx'
import EditionGrid from './EditionGrid.jsx'
import Plate from './Plate.jsx'
import { pad, render, renderSet } from '../../utils/format.js'
import { useScrollMotion } from '../../motion/useScrollMotion.js'

/** The element id of a collection's band: /collections/<slug> scrolls to it (useSectionScroll). */
export const collectionAnchor = (slug) => `collection-${slug}`

/**
 * One collection as a full-width section in its own light (Phase 6.2): its header, a large floating
 * render of one edition, the collection's edition tiles, and a mood photograph paired with a close-up.
 * It is the scroll target for /collections/<slug>, so it clears the overlaid header when scrolled to.
 *
 * - ground: the section's background colour. Taken from the editions' own studio colours, and chosen so
 *   an edition tile never sits on its own colour (a Graphite tile on a graphite ground would vanish).
 * - mirror: the same structure, flipped (the Night band).
 * - lead: the edition shown floating; photo: a PHOTOS key; closeup: [edition, render angle, caption].
 * - The collection's one-line description is not shown: that copy is still awaiting approval
 *   (docs/phase6-0/copy-review.md, section 2).
 */
export default function CollectionBand({ collection, products, n, tone = 'light', ground, mirror = false, lead, photo, closeup }) {
  const ref = useRef(null)
  useScrollMotion(ref)
  const id = collectionAnchor(collection.slug)
  const dark = tone === 'dark'
  const leadP = products.find((p) => p.colourway === lead) ?? products[0]
  const names = products.map((p) => p.cw.name).join(' and ')
  const codes = products.map((p) => p.cw.code).join(' · ')
  // Desktop: two rows on a 12-column grid. Row 1 the float render (8) and the photograph (4); row 2 the
  // tiles (8) and the close-up (4). Mirrored: the narrow column moves to the left. Phones: one column
  // (float, photograph, tiles, close-up), every image whole; the photograph and the close-up inset to two thirds (right, then left), as in the Lookbook.
  const wide = mirror ? 'lg:col-span-8 lg:col-start-5' : 'lg:col-span-8'
  const narrow = mirror ? 'lg:col-span-4 lg:col-start-1' : 'lg:col-span-4 lg:col-start-9'
  return (
    <section
      ref={ref}
      id={id}
      data-tone={tone}
      data-collection={collection.slug}
      aria-labelledby={`${id}-title`}
      className={`scroll-mt-[var(--header-h)] py-[14vh] ${dark ? 'text-chalk' : ''}`}
      style={{ background: ground }}
    >
      <div className="frame">
        <SectionHeader
          n={n}
          eyebrow="Collection"
          id={`${id}-title`}
          title={collection.name}
          aside={
            <div className="label text-[var(--muted)] md:text-right">
              <p>
                <span className="label-num text-[var(--ink)]">{pad(products.length)}</span> {products.length === 1 ? 'edition' : 'editions'}
              </p>
              <p className="mt-1.5 normal-case tracking-normal text-[14px]">{names}</p>
              <p className="label-num mt-1.5">{codes}</p>
            </div>
          }
        />

        <div className="mt-[8vh] grid grid-cols-1 gap-x-[clamp(16px,2vw,32px)] gap-y-10 lg:grid-cols-12 lg:gap-y-[8vh]">
          <figure className={`${wide} lg:row-start-1`} data-collection-lead={leadP.colourway}>
            <div
              data-reveal="mask"
              data-tone={leadP.cw.env.tone}
              className="studio-sweep relative aspect-[4/3] overflow-hidden"
              style={{ '--bg': leadP.cw.env.bg, '--sweep': leadP.cw.env.sweep, '--sweep-x': '50%', '--sweep-y': '52%' }}
            >
              <img
                src={render(leadP.colourway, 'float')}
                srcSet={renderSet(leadP.colourway, 'float')}
                sizes="(min-width: 1024px) 62vw, 100vw"
                alt={`AERFORM 01 in ${leadP.cw.name}, floating, three-quarter view. Render.`}
                width="1600"
                height="1200"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-contain p-[4%]"
              />
              <span className="crop-marks" />
              <p className="label absolute left-4 top-4 text-[var(--ink)] opacity-70">
                <span className="label-num mr-3">{leadP.cw.code}</span>
                {leadP.cw.name}
              </p>
            </div>
            <figcaption className="label mt-3 flex justify-between gap-3 text-[var(--muted)]">
              <span>{collection.name}, {leadP.cw.short} floating</span>
              <span className="opacity-75">Render</span>
            </figcaption>
          </figure>

          <Plate
            photo={photo}
            reveal="fade"
            sizes="(min-width: 1024px) 30vw, 100vw"
            className={`${narrow} w-2/3 justify-self-end lg:w-auto lg:justify-self-auto lg:row-start-1 lg:self-end`}
          />

          <div className={`${wide} lg:row-start-2`}>
            <EditionGrid products={products} columns={2} label={`${collection.name} editions`} />
          </div>

          <Plate
            cw={closeup[0]}
            angle={closeup[1]}
            caption={closeup[2]}
            aspect="aspect-[4/3]"
            reveal="fade"
            sizes="(min-width: 1024px) 30vw, 100vw"
            className={`${narrow} w-2/3 lg:w-auto lg:row-start-2 lg:self-start lg:mt-[10vh]`}
          />
        </div>
      </div>
    </section>
  )
}
