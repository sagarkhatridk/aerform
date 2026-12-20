import { useRef } from 'react'
import { render } from '../../utils/format.js'
import { Eyebrow } from '../ui/primitives.jsx'
import { useScrollMotion } from '../../motion/useScrollMotion.js'

// Design intent, not specifications: nothing here is a measured or tested claim.
const PRINCIPLES = [
  ['Precision', 'Every line is drawn on purpose, and nothing is left to chance.'],
  ['Proportion', 'Sole, upper and heel are balanced as one silhouette, from the side and from above.'],
  ['Form', 'One continuous shape, heel to toe, with nothing added to it.'],
  ['Movement', 'Lines that run forward, so the shoe reads as moving even at rest.'],
]

export default function Philosophy() {
  const ref = useRef(null)
  useScrollMotion(ref)
  return (
    <section ref={ref} data-tone="light" aria-labelledby="ph-title" className="relative overflow-hidden bg-warm py-[16vh]">
      <div className="frame grid-12 gap-y-14">
        <div className="col-span-12 lg:col-span-8">
          <div data-stagger>
            <div data-reveal>
              <Eyebrow n="07">Philosophy</Eyebrow>
            </div>
            <h2 id="ph-title" data-reveal className="display-xl mt-10">
              Form
              <br />
              follows
              <br />
              <span className="text-champagne">movement.</span>
            </h2>
          </div>
          <ol className="mt-16 grid gap-x-8 gap-y-10 sm:grid-cols-2 xl:grid-cols-4" data-stagger>
            {PRINCIPLES.map(([t, d], k) => (
              <li key={t} data-reveal className="relative pt-5">
                <span data-reveal="line" className="absolute inset-x-0 top-0 h-px bg-graphite/20" />
                <p className="label-num text-arch">0{k + 1}</p>
                <p className="display-s mt-3">{t}</p>
                <p className="mt-3 max-w-[22em] text-[14px] leading-relaxed text-[var(--muted)]">{d}</p>
              </li>
            ))}
          </ol>
        </div>

        {/* Plan view with drawing guides: a graphic device, not dimensions (nothing here is measured). */}
        <figure data-reveal className="relative col-span-12 mx-auto w-full max-w-[360px] lg:col-span-3 lg:col-start-10 lg:max-w-none lg:self-center">
          <div className="relative mx-auto w-[58%]">
            <img src={render('chalk', 'top')} alt="AERFORM 01 in Chalk White, seen from above. Render." width="360" height="921" className="block h-auto w-full" loading="lazy" decoding="async" />
            {/* Length guide, left */}
            <span className="absolute -left-6 inset-y-0 w-px bg-graphite/30" />
            <span className="absolute -left-[30px] top-0 h-px w-3 bg-graphite/30" />
            <span className="absolute -left-[30px] bottom-0 h-px w-3 bg-graphite/30" />
            <span className="label absolute -left-12 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 whitespace-nowrap text-arch">Heel to toe</span>
            {/* Width guide, top */}
            <span className="absolute -top-6 inset-x-0 h-px bg-graphite/30" />
            <span className="absolute -top-[30px] left-0 h-3 w-px bg-graphite/30" />
            <span className="absolute -top-[30px] right-0 h-3 w-px bg-graphite/30" />
            <span className="label absolute -top-11 left-1/2 -translate-x-1/2 whitespace-nowrap text-arch">Width</span>
            {/* Centre line */}
            <span className="absolute inset-y-[-4%] left-1/2 w-px border-l border-dashed border-graphite/20" />
          </div>
          <figcaption className="label mt-6 text-[var(--muted)]">
            <span className="label-num mr-3">FIG. 05</span>Plan view, CW 01
            <span className="mt-1.5 block normal-case tracking-normal text-[12px] text-[var(--muted)]">Guides are drawn for the composition, not measured.</span>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
