// Close-ups from our own renders of the edition. Captions describe only what the geometry shows.
// Markers sit where scripts/render-parts.mjs measured the part in that exact view (the geometry is the
// same in every edition, so the anchors hold for all six).
import { useRef } from 'react'
import { Box } from 'lucide-react'
import { render, renderSet } from '../../utils/format.js'
import { PART_ANCHORS } from '../../data/partAnchors.js'
import { Eyebrow } from '../ui/primitives.jsx'
import { useScrollMotion } from '../../motion/useScrollMotion.js'

const VIEWS = [
  { angle: 'side', title: 'Side', text: 'Two overlay panels on each side of a knit-textured upper, over one continuous sole.', shot: 'side', wide: true },
  { angle: 'top', title: 'From above', text: 'Seven lace segments close the upper over a separate tongue.' },
  { angle: 'heel', title: 'Heel', text: 'A heel patch and a pull loop finish the back of the collar.', shot: 'heel', anchors: 'chalk-heel', marks: [['heel', 'Heel patch, pull loop']] },
  { angle: 'laceMacro', title: 'Lacing', text: 'Laces run through eight eyelets, four on each side, with the tongue’s bound edge and pull loop between them.', shot: 'laceMacro', anchors: 'chalk-laceMacro', marks: [['laces', 'Lace'], ['eyelets', 'Eyelet']] },
  { angle: 'soleMacro', title: 'Sole', text: 'The midsole runs heel to toe in one piece; the outsole sits beneath it.', shot: 'soleMacro', anchors: 'forest-soleMacro', marks: [['midsole', 'Midsole'], ['outsole', 'Outsole']] },
  { angle: 'heelMacro', title: 'Heel, close', text: 'The heel patch overlays the knit at the back of the collar.', shot: 'heelMacro' },
  { angle: 'knit', title: 'Surface', text: 'The knit texture of the upper, around the eyelets and an overlay panel.', shot: 'knit' },
]

export default function Details({ cw, custom, onView3D, live }) {
  const ref = useRef(null)
  useScrollMotion(ref, [cw.id])
  return (
    <section ref={ref} aria-labelledby="details-title" className="bg-warm py-[12vh]" data-tone="light">
      <div className="frame">
        <div className="grid-12 items-end gap-y-6">
          <div className="col-span-12 md:col-span-7">
            <div data-reveal>
              <Eyebrow n="02">Details</Eyebrow>
            </div>
            <h2 id="details-title" data-reveal className="display-m mt-6">
              Seen up close.
            </h2>
          </div>
          <p data-reveal className="col-span-12 text-[14px] leading-relaxed text-[var(--muted)] md:col-span-4 md:col-start-9">
            Studio renders of {cw.code} {cw.name}, from the same 3D model as the viewer above.
            {custom && ' They show the edition your design is based on; your changes appear in the 3D view.'}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-x-[clamp(12px,1.6vw,28px)] gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {VIEWS.map((v) => (
            <figure key={v.angle} className={v.wide ? 'md:col-span-2 lg:col-span-2' : ''} data-detail={v.angle}>
              <div data-reveal="mask" className="relative overflow-hidden" style={{ background: cw.env.bg, aspectRatio: v.wide ? '8 / 3' : '4 / 3' }}>
                <img
                  key={cw.id}
                  src={render(cw.id, v.angle)}
                  srcSet={renderSet(cw.id, v.angle)}
                  sizes={v.wide ? '(min-width: 1024px) 64vw, (min-width: 768px) 92vw, 100vw' : '(min-width: 1024px) 31vw, (min-width: 768px) 46vw, 100vw'}
                  alt={`${v.title} view of AERFORM 01 in ${cw.name}`}
                  className={`fade-in absolute inset-0 h-full w-full ${v.wide ? 'object-cover object-[50%_58%]' : 'object-contain'}`}
                  loading="lazy"
                  decoding="async"
                />
                {v.marks?.map(([group, label]) => {
                  const a = PART_ANCHORS[v.anchors]?.[group]
                  if (!a) return null
                  const dark = cw.env.tone === 'dark'
                  return (
                    <span key={group} className="pointer-events-none absolute" style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%` }}>
                      <span data-reveal="fade" data-delay="0.5" data-at="figure" className="block -translate-x-1/2 -translate-y-1/2">
                        <span className={`marker block ${dark ? 'text-chalk' : 'text-graphite'}`} />
                      </span>
                      <span data-reveal="fade" data-delay="0.65" data-at="figure" className={`label absolute left-3 top-[-6px] whitespace-nowrap px-1.5 py-0.5 ${dark ? 'bg-graphite/70 text-chalk' : 'bg-chalk/80 text-graphite'}`}>
                        {label}
                      </span>
                    </span>
                  )
                })}
                <span className="crop-marks" />
              </div>
              <figcaption className="mt-4 flex items-start justify-between gap-4">
                <span>
                  <span className="label block">{v.title}</span>
                  <span className="mt-1.5 block max-w-[30em] text-[13px] leading-relaxed text-[var(--muted)]">{v.text}</span>
                </span>
                {v.shot && live && (
                  <button type="button" onClick={() => onView3D(v.shot)} className="label inline-flex shrink-0 items-center gap-1.5 pt-0.5 opacity-75 hover:opacity-100" data-view3d={v.shot}>
                    <Box size={13} strokeWidth={1.5} /> View in 3D
                  </button>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
