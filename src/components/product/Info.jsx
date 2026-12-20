// Product information and further information. Only what the 3D model shows or what this concept
// actually is: no performance, comfort, durability, certification or sustainability claims, no care
// section (no material specification exists), and no invented shipping terms.
import { useRef } from 'react'
import { Eyebrow } from '../ui/primitives.jsx'
import { useScrollMotion } from '../../motion/useScrollMotion.js'
import { price } from '../../utils/format.js'
import { COLLECTIONS } from '../../data/products.js'

const CONSTRUCTION = [
  ['Upper', 'Knit-textured shell with cut-outs for the overlay panels and eyelets.'],
  ['Tongue', 'A separate piece, coloured with the upper; bound edge and pull loop.'],
  ['Overlays', 'Two panels on each side.'],
  ['Heel', 'A patch at the back of the collar and a pull loop.'],
  ['Lacing', 'Seven lace segments through eight eyelets, four on each side.'],
  ['Lining', 'Seen inside the collar.'],
  ['Sole', 'A continuous midsole from heel to toe, with an outsole beneath.'],
]

const FAQ = [
  ['Can I buy AERFORM 01?', 'No. AERFORM is a concept brand and nothing is sold. The bag works in this browser so the experience can be tried; checkout is not available.'],
  ['Are the prices real?', 'No. They are illustrative, chosen to show how the page would work.'],
  ['Why can’t I choose any colour in the Studio?', 'Each part offers the colours and finishes the six editions already use for it. That keeps every option one the 3D shoe shows exactly, and keeps a custom design within the collection’s palette.'],
  ['Are the colours on screen accurate?', 'They are rendered from the 3D model under studio light. Screens differ, and no physical sample exists to compare against.'],
  ['Can the left and right shoe differ?', 'No. One shoe is shown and both shoes of a pair are made the same.'],
  ['Is my design saved?', 'Your current design, saved designs, bag and wishlist are stored in this browser only. Clearing site data removes them.'],
]

export default function Info({ product, info, custom }) {
  const ref = useRef(null)
  useScrollMotion(ref)
  const collection = COLLECTIONS.find((c) => c.slug === product.collection)
  const rows = [
    ['Name', 'AERFORM 01'],
    ['Category', 'Low-top lace-up sneaker'],
    ['Edition', custom ? `Custom design. ${info.basis}` : `${info.edition}, ${collection?.name} collection`],
    ['Code', info.code],
    ['Sizes', `EU ${product.sizes[0]}–${product.sizes[product.sizes.length - 1]}, men’s and women’s`],
    ['Price', `${price(info.price)} (illustrative)`],
  ]
  return (
    <section ref={ref} aria-labelledby="info-title" className="py-[12vh]" data-tone="light">
      <div className="frame grid-12 gap-y-12">
        <div className="col-span-12 lg:col-span-4">
          <div data-reveal>
            <Eyebrow n="03">Product information</Eyebrow>
          </div>
          <h2 id="info-title" data-reveal className="display-m mt-6">
            AERFORM 01
          </h2>
          <dl className="mt-8 divide-y divide-[var(--rule)] border-y border-[var(--rule)] text-[14px]" data-stagger>
            {rows.map(([k, v]) => (
              <div key={k} data-reveal className="grid grid-cols-[7rem_1fr] gap-4 py-3">
                <dt className="label pt-0.5 text-[var(--muted)]">{k}</dt>
                <dd className={k === 'Code' ? 'label-num' : ''}>{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="col-span-12 lg:col-span-7 lg:col-start-6">
          <Accordion title="Materials and construction" open>
            <p>
              What the 3D model shows. Materials have not been specified for this concept, so none are named, and no care instructions are given. The finishes named in the Customisation Studio (matte, satin, gloss, metal) describe how each part is rendered.
            </p>
            <dl className="mt-5 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
              {CONSTRUCTION.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[7rem_1fr] gap-4 py-2.5">
                  <dt className="label pt-0.5 text-[var(--ink)]">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </Accordion>
          <Accordion title="Shipping and returns (illustrative)">
            <p>Nothing ships: this is a concept. A real store would set out delivery options, times and costs here, with the returns window and how to start a return.</p>
          </Accordion>
          <div className="mt-12">
            <p className="label">Questions</p>
            <div className="mt-3 border-t border-[var(--rule)]">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group border-b border-[var(--rule)]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] [&::-webkit-details-marker]:hidden">
                    {q}
                    <span aria-hidden="true" className="label-num text-[var(--muted)] transition-transform duration-300 group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="max-w-[40em] pb-5 text-[14px] leading-relaxed text-[var(--muted)]">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function Accordion({ title, children, open = false }) {
  return (
    <details open={open} className="group border-b border-[var(--rule)] first:border-t">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
        <span className="display-s">{title}</span>
        <span aria-hidden="true" className="label-num text-[var(--muted)] transition-transform duration-300 group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="max-w-[44em] pb-7 text-[14px] leading-relaxed text-[var(--muted)]">{children}</div>
    </details>
  )
}
