import { useRef, useState } from 'react'
import { render, renderSet, partRender, partSet } from '../../utils/format.js'
import { PART_ANCHORS } from '../../data/partAnchors.js'
import { Eyebrow, Button } from '../ui/primitives.jsx'
import { useScrollMotion } from '../../motion/useScrollMotion.js'

// The eight component groups that exist as separate geometry in the model (see CREDITS.md, "What we
// changed"). Each description says only what the geometry and its material show: no internal
// structures, no specifications, no performance claims.
const PARTS = [
  { id: 'laces', name: 'Lace segments', text: 'Seven lace segments, run eyelet to eyelet.' },
  { id: 'eyelets', name: 'Eyelets', text: 'Eight metal rings, four on each side, set into the knit.' },
  { id: 'tongue', name: 'Tongue and trim', text: 'A tongue with a bound edge and a pull loop at the top.' },
  { id: 'upper', name: 'Knit upper and lining', text: 'One knitted shell over an inner lining.' },
  { id: 'accents', name: 'Overlay panels', text: 'Two panels on each side, laid over the knit.' },
  { id: 'heel', name: 'Heel overlay and loop', text: 'A patch at the back of the collar, with a loop to pull the shoe on.' },
  { id: 'midsole', name: 'Midsole', text: 'One continuous piece, heel to toe.' },
  { id: 'outsole', name: 'Outsole', text: 'An angled tread across the footprint, seen here only at its edge.' },
]
const VIEW = ['chalk', 'medial']
const ANCHORS = PART_ANCHORS[VIEW.join('-')]
const SIZES = '(min-width: 1024px) 60vw, 100vw'

/**
 * Assembled view (the exploded view stays held back: DESIGN.md, "Exploded view").
 * Selecting a component dims the render and lays that component's own pixel-aligned render on top
 * (scripts/render-parts.mjs), with a marker on its measured position. Hover (mouse) and keyboard focus
 * preview; click or Enter pins; Escape clears. On small screens the image stays in view above the list.
 */
export default function Anatomy() {
  const ref = useRef(null)
  const [selected, setSelected] = useState(null)
  const [preview, setPreview] = useState(null)
  useScrollMotion(ref)
  const shown = preview ?? selected
  const k = PARTS.findIndex((p) => p.id === shown)
  const part = PARTS[k]
  const a = shown && ANCHORS?.[shown]
  const flip = a && a.x > 0.62

  return (
    <section
      ref={ref}
      data-tone="dark"
      aria-labelledby="anat-title"
      className="relative bg-graphite pb-[14vh] pt-[14vh] text-chalk lg:pb-[2vh]"
      onKeyDown={(e) => e.key === 'Escape' && (setSelected(null), setPreview(null))}
    >
      <div className="frame grid-12 gap-y-10 lg:gap-y-0">
        <div className="col-span-12 lg:col-span-4 lg:row-start-1" data-stagger>
          <div data-reveal>
            <Eyebrow n="04">Engineering and anatomy</Eyebrow>
          </div>
          <h2 id="anat-title" data-reveal className="display-l mt-8">
            Built in
            <br />
            eight parts.
          </h2>
          <p data-reveal className="lede mt-8">
            Eight separate components, from the lace segments to the outsole. Select one to see where it sits.
          </p>
        </div>

        <figure className="sticky top-[var(--header-h)] z-10 col-span-12 -mx-[var(--gutter)] bg-graphite px-[var(--gutter)] pb-3 pt-2 lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:self-start lg:px-0 lg:pt-0 lg:top-[calc(var(--header-h)+4vh)]">
          <div
            data-reveal="mask"
            className="relative mx-auto aspect-[4/3] w-full max-w-[min(100%,calc(46svh*4/3))] lg:max-w-[min(100%,calc((100svh-var(--header-h)-13rem)*4/3))]"
          >
            <img
              src={render(...VIEW)}
              srcSet={renderSet(...VIEW)}
              sizes={SIZES}
              alt="AERFORM 01 in Chalk White, inner side. Render."
              width="1600"
              height="1200"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-contain transition-[opacity,filter] duration-500"
              style={{ opacity: shown ? 0.22 : 1, filter: shown ? 'saturate(0)' : 'none' }}
            />
            {PARTS.map((p) => (
              <img
                key={p.id}
                src={partRender(...VIEW, p.id, true)}
                srcSet={partSet(...VIEW, p.id)}
                sizes={SIZES}
                alt=""
                aria-hidden="true"
                width="1600"
                height="1200"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-500"
                style={{ opacity: shown === p.id ? 1 : 0 }}
              />
            ))}
            {a && (
              <span
                key={shown}
                aria-hidden="true"
                className="fade-in pointer-events-none absolute flex items-center"
                style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%`, transform: `translate(${flip ? '-100%' : '0'}, -50%)`, flexDirection: flip ? 'row-reverse' : 'row' }}
              >
                <span className={`marker ${flip ? '-mr-[5px]' : '-ml-[5px]'}`} />
                <span className="h-px w-6 bg-champagne/70 sm:w-12" />
                <span className="label-num bg-graphite px-2 py-1 text-champagne">0{k + 1}</span>
              </span>
            )}
            <span className="crop-marks" />
          </div>
          <figcaption className="label mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-chalk/50">
            <span aria-live="polite" className="text-chalk/80">{part ? `0${k + 1}  ${part.name}` : 'Inner side, CW 01'}</span>
            <span>Render, parts from the model</span>
          </figcaption>
        </figure>

        {/* Desktop: the bottom padding lives inside the grid, so the sticky image stays fully in view while the
            last parts are selected (instead of being pushed up by the end of the section). */}
        <div className="col-span-12 lg:col-span-4 lg:row-start-2 lg:pb-[24vh] lg:pt-10">
          <ol className="border-b border-chalk/12" aria-label="Components" data-stagger onPointerLeave={() => setPreview(null)}>
            {PARTS.map((p, i) => {
              const on = selected === p.id
              const lit = shown === p.id
              return (
                <li key={p.id} data-reveal>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSelected(on ? null : p.id)}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setPreview(p.id)}
                    onFocus={(e) => e.currentTarget.matches(':focus-visible') && setPreview(p.id)}
                    onBlur={() => setPreview(null)}
                    className="group grid w-full grid-cols-[2.5rem_1fr_auto] items-start gap-x-3 border-t border-chalk/12 py-4 text-left focus-visible:outline-offset-[-1px]"
                  >
                    <span className={`label-num pt-px transition-colors duration-300 ${lit ? 'text-champagne' : 'text-chalk/45'}`}>0{i + 1}</span>
                    <span>
                      <span className={`label block transition-colors duration-300 ${lit ? 'text-chalk' : 'text-chalk/80 group-hover:text-chalk'}`}>{p.name}</span>
                      <span className={`mt-1.5 block text-[13.5px] transition-colors duration-300 ${lit ? 'text-chalk/75' : 'text-chalk/55'}`}>{p.text}</span>
                    </span>
                    <span className={`mt-1.5 h-px bg-champagne transition-[width] duration-500 ease-[var(--ease-out-expo)] ${on ? 'w-6' : lit ? 'w-3' : 'w-0'}`} />
                  </button>
                </li>
              )
            })}
          </ol>
          <div className="mt-10 flex min-h-6 flex-wrap items-center gap-x-8 gap-y-4">
            <Button to="/innovation" variant="line">Explore the design study</Button>
            {selected && (
              <button type="button" onClick={() => setSelected(null)} className="label text-chalk/55 transition-colors hover:text-chalk">
                Clear selection
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
