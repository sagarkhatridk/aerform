import { useRef } from 'react'
import { render, renderSet } from '../../utils/format.js'
import { PART_ANCHORS } from '../../data/partAnchors.js'
import { Eyebrow } from '../ui/primitives.jsx'
import { useScrollMotion } from '../../motion/useScrollMotion.js'

// Three close-ups of the one model, each with one point of focus. Copy describes only what the
// geometry shows (see DESIGN.md, "Claims"): no performance, cushioning, grip or durability claims.
// Markers sit where scripts/render-parts.mjs measured each part in that exact render.
const BEATS = [
  {
    title: ['Every line', 'begins at', 'the heel.'],
    body: 'A heel overlay and a pull loop finish the back of the collar. From there, the lines of the shoe run forward.',
    cw: 'chalk',
    angle: 'heel',
    marks: [['heel', 'Heel overlay, pull loop']],
    alt: 'Close-up render of the AERFORM 01 heel overlay and pull loop in Chalk White',
    caption: 'Heel, three-quarter rear, CW 01',
  },
  {
    title: ['Laced,', 'eyelet to', 'eyelet.'],
    body: 'Lace segments run through metal eyelets set into the knit: seven segments, eight eyelets, four on each side.',
    cw: 'chalk',
    angle: 'laceMacro',
    marks: [['laces', 'Lace segment'], ['eyelets', 'Metal eyelet']],
    alt: 'Close-up render of lace segments and champagne eyelets on AERFORM 01 in Chalk White',
    caption: 'Lacing and eyelets, CW 01',
  },
  {
    title: ['One line,', 'heel to', 'toe.'],
    body: 'The midsole is a single continuous piece from heel to toe. Beneath it, the outsole carries an angled tread.',
    cw: 'forest',
    angle: 'soleMacro',
    // The outsole marker sits on the dark tread: it takes a light leader.
    marks: [['midsole', 'Midsole'], ['outsole', 'Outsole', 'dark']],
    alt: 'Close-up render of the AERFORM 01 midsole and outsole in Forest Green',
    caption: 'Midsole and outsole, CW 06',
  },
]

export default function DesignInMotion() {
  const ref = useRef(null)
  useScrollMotion(ref)
  return (
    <section ref={ref} data-tone="light" aria-labelledby="dim-title" className="bg-warm py-[14vh]">
      <div className="frame">
        <div className="grid-12 items-end gap-y-8" data-stagger>
          <div className="col-span-12 md:col-span-6">
            <div data-reveal>
              <Eyebrow n="03">Design in motion</Eyebrow>
            </div>
            <h2 id="dim-title" data-reveal className="display-l mt-8">
              Shaped by
              <br />
              the stride.
            </h2>
          </div>
          <p data-reveal className="lede col-span-12 md:col-span-4 md:col-start-9">
            Three details, seen up close: where the lines start, how the shoe closes, and what it stands on.
          </p>
        </div>

        <div className="mt-[12vh] space-y-[14vh]">
          {BEATS.map((b, k) => {
            const flip = k % 2 === 1
            const anchors = PART_ANCHORS[`${b.cw}-${b.angle}`]
            return (
              <article key={b.angle} className="grid-12 items-center gap-y-10">
                <div className={`col-span-12 md:col-span-5 ${flip ? 'md:order-2 md:col-start-8' : ''}`} data-stagger>
                  <div data-reveal className="flex items-center gap-4">
                    <span className="label-num text-arch">0{k + 1} / 03</span>
                    <span className="h-px w-10 bg-[var(--rule)]" />
                    <span className="label text-arch">{b.marks.map((m) => m[1]).join(' · ')}</span>
                  </div>
                  <h3 data-reveal className="display-m mt-5 uppercase">
                    {b.title.map((t) => (
                      <span key={t} className="block">{t}</span>
                    ))}
                  </h3>
                  <p data-reveal className="lede mt-6">{b.body}</p>
                </div>

                <figure className={`col-span-12 md:col-span-6 ${flip ? 'md:order-1 md:col-start-1' : 'md:col-start-7'}`}>
                  <div data-reveal="mask" className="relative aspect-[4/3] overflow-hidden bg-chalk">
                    <img
                      src={render(b.cw, b.angle)}
                      srcSet={renderSet(b.cw, b.angle)}
                      sizes="(min-width: 768px) 50vw, 100vw"
                      alt={b.alt}
                      width="1600"
                      height="1200"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                    <span className="crop-marks" />
                    {b.marks.map(([group, label, onDark], m) => {
                      const a = anchors?.[group]
                      if (!a) return null
                      const right = a.x > 0.62
                      return (
                        // Outer span: placement (its own transform). Inner span: the reveal, so the two never collide.
                        <span
                          key={group}
                          aria-hidden="true"
                          className="pointer-events-none absolute"
                          style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%`, transform: `translate(${right ? '-100%' : '0'}, -50%)` }}
                        >
                          <span data-reveal="fade" data-at="figure" data-delay={0.9 + m * 0.15} className="flex items-center" style={{ flexDirection: right ? 'row-reverse' : 'row' }}>
                          <span className={`marker ${right ? '-mr-[5px]' : '-ml-[5px]'}`} />
                          <span className={`h-px w-6 sm:w-10 ${onDark ? 'bg-warm/80' : 'bg-graphite/50'}`} />
                          <span className="label bg-warm/90 px-2 py-1 text-graphite">{label}</span>
                          </span>
                        </span>
                      )
                    })}
                  </div>
                  <figcaption className="label mt-3 flex items-baseline gap-3 text-[var(--muted)]">
                    <span className="label-num shrink-0 whitespace-nowrap">FIG. 0{k + 2}</span>
                    <span className="min-w-0">{b.caption}</span>
                    <span className="ml-auto shrink-0">Render</span>
                  </figcaption>
                </figure>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
