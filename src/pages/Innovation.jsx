import { useEffect, useRef, useState } from 'react'
import PageIntro from '../components/sections/PageIntro.jsx'
import SectionHeader from '../components/sections/SectionHeader.jsx'
import Plate from '../components/sections/Plate.jsx'
import ProductViewer from '../components/product/ProductViewer.jsx'
import { Button } from '../components/ui/primitives.jsx'
import { COLOURWAY_BY_ID } from '../data/colourways.js'
import { OPTIONS, REGION_BY_ID } from '../data/customise.js'
import { PART_ANCHORS } from '../data/partAnchors.js'
import { MODELS, DEFAULT_MODEL } from '../config/models.js'
import { useScrollMotion } from '../motion/useScrollMotion.js'
import { pad } from '../utils/format.js'

/**
 * /innovation (Phase 6.3): the anatomy of AERFORM 01 told on the real 3D model, as a design study.
 * Nothing here is a measured, tested or engineered property: every line describes what the model's
 * geometry or its rendered finish shows (DESIGN.md, "Claims"; "Known limits of the prototype model").
 */

// The anatomy is shown on CW 02 Graphite Black, and the outsole on CW 03 Metallic Silver. The highlight fades
// the other parts towards the edition's studio colour (the Studio's behaviour, unchanged); compared across the
// editions in Phase 6.3, Graphite shows six of the seven parts clearly, but its black outsole disappears into
// its dark studio, while Silver's grey outsole reads strongly on its pale one. The caption names the edition.
const BASE = 'graphite'

// The seven anatomy steps (Phase 6 plan, section 3). parts: canonical parts lit in the 3D view (the rest
// fade back, as in the Customisation Studio); shot: the camera (src/three/shots.js), null = the viewer's
// own composed view. Shots follow the Studio's region shots, which were checked against the model.
// cw: the edition for that step, when not the base (see BASE).
const STEPS = [
  { id: 'upper', name: 'Upper', parts: ['upper', 'tongue'], shot: null, text: 'One knit-textured shell over an inner lining, with a separate tongue. The tongue is a slightly different shade from the upper in each edition.' },
  { id: 'panels', name: 'Side panels', parts: ['accents'], shot: 'side', text: 'Two panels on each side of the upper. All four take the same colour and finish.' },
  { id: 'lacing', name: 'Lacing', parts: ['laces', 'tongueTrim'], shot: 'hero', text: 'Seven lace segments cross the tongue, whose bound edge ends in a pull loop at the top.' },
  { id: 'eyelets', name: 'Eyelets', parts: ['eyelets'], shot: 'hero', text: 'Eight rings, four on each side, set into the upper.' },
  { id: 'heel', name: 'Heel', parts: ['heelCounter', 'heelTab'], shot: 'heel', text: 'A patch at the back of the collar, and a loop above it to pull the shoe on.' },
  { id: 'midsole', name: 'Midsole', parts: ['midsole'], shot: 'side', text: 'One continuous piece, heel to toe, under the whole upper.' },
  { id: 'outsole', name: 'Outsole', parts: ['outsole'], shot: 'soleMacro', cw: 'silver', text: 'An angled tread across the footprint. From the side it shows only as a thin edge. Shown on CW 03 Metallic Silver, whose grey outsole stands out.' },
]

// Close-ups with markers on the parts' measured positions in each render (scripts/render-parts.mjs).
const CLOSEUPS = [
  { cw: 'chalk', angle: 'heel', anchors: 'chalk-heel', caption: 'Chalk, heel', marks: [['heel', '05', 'Heel patch and loop']] },
  { cw: 'chalk', angle: 'laceMacro', anchors: 'chalk-laceMacro', caption: 'Chalk, lacing', marks: [['laces', '03', 'Lace'], ['eyelets', '04', 'Eyelet']] },
  { cw: 'forest', angle: 'soleMacro', anchors: 'forest-soleMacro', caption: 'Forest, sole', marks: [['midsole', '06', 'Midsole'], ['outsole', '07', 'Outsole']] },
]

// Finishes as the Customisation Studio names them: derived from each option's material values
// (customise.js, finishOf), so the list is exactly what the 3D shoe renders. Images: our close-ups.
const FAMILY = { Matte: 'Matte', Satin: 'Satin', Gloss: 'Gloss', Lustre: 'Lustre', Metal: 'Metal', 'Satin metal': 'Metal', 'Mirror metal': 'Metal' }
const FINISHES = [
  { id: 'Matte', text: 'No strong highlight: the colour reads evenly.', img: ['chalk', 'knit', 'Chalk, matte'] },
  { id: 'Satin', text: 'A soft sheen that follows the curve of the part.', img: ['electric', 'knit', 'Electric, satin panel'] },
  { id: 'Gloss', text: 'A clear, sharp highlight over the colour.', img: ['graphite', 'heelMacro', 'Graphite, gloss'] },
  { id: 'Lustre', text: 'A soft, pearly sheen across the whole upper.', img: ['silver', 'knit', 'Silver, lustre'] },
  { id: 'Metal', text: 'Reflects the studio light, in three degrees: satin metal, metal and mirror metal.', img: ['silver', 'laceMacro', 'Silver, mirror metal'] },
]
// Per part (Studio region): which editions render it in this finish, and the exact finishes (Metal has three).
const ORDER = Object.keys(COLOURWAY_BY_ID)
const finishUses = (family) => {
  const out = []
  for (const [regionId, opts] of Object.entries(OPTIONS)) {
    const hits = opts.filter((o) => FAMILY[o.finish] === family)
    if (!hits.length) continue
    const ids = [...new Set(hits.flatMap((o) => o.from))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))
    out.push({ region: REGION_BY_ID[regionId].label, finishes: [...new Set(hits.map((o) => o.finish))], codes: ids.map((id) => COLOURWAY_BY_ID[id].code.replace('CW ', '')) })
  }
  return out
}

export default function Innovation() {
  useEffect(() => {
    const before = document.title
    document.title = 'Innovation | AERFORM'
    return () => {
      document.title = before
    }
  }, [])
  return (
    <>
      <PageIntro eyebrow="Innovation" title="A study in form." lede="AERFORM 01, part by part, on the same 3D model that every render on this site comes from." />
      <Anatomy3D />
      <Closeups />
      <Finishes />
      <Honest />
    </>
  )
}

/** The 3D viewer, pinned, while the seven steps scroll past. Each step turns the camera and lights its part. */
function Anatomy3D() {
  const viewer = useRef(null)
  const [step, setStep] = useState(0)
  const [live, setLive] = useState(false)
  const stepRefs = useRef([])
  const s = STEPS[step]
  const CW = COLOURWAY_BY_ID[s.cw ?? BASE]

  // The step whose text crosses the middle band of the screen is the current one.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setStep(+e.target.dataset.step)
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    stepRefs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])
  // The live viewer arrives later than the page: frame the current step once it does.
  useEffect(() => {
    if (live) return
    const id = setInterval(() => {
      if (viewer.current?.live()) {
        setLive(true)
        clearInterval(id)
      }
    }, 300)
    return () => clearInterval(id)
  }, [live])
  useEffect(() => {
    if (live) viewer.current?.frame(s.shot)
  }, [live, s.shot, step])
  // The viewer's tone changes in place (Graphite to Silver): tell the header, as the hero does.
  useEffect(() => {
    window.dispatchEvent(new Event('aerform:tone'))
  }, [CW.env.tone])

  return (
    <section data-tone="light" aria-labelledby="anatomy-title" className="bg-warm pt-[12vh]" data-anatomy>
      <div className="frame">
        <SectionHeader n="01" eyebrow="Anatomy in 3D" id="anatomy-title" title="Part by part." aside={<p className="max-w-[24em] text-[14px] leading-relaxed text-[var(--muted)] md:text-right">Scroll through the seven parts. The 3D view turns to each and lights it; you can also drag it to turn the shoe.</p>} />
        <div className="mt-[6vh] grid grid-cols-1 lg:grid-cols-12 lg:gap-x-[clamp(16px,2vw,32px)]">
          {/* The viewer: pinned under the header. Below 1024 px a short strip (viewer-pinned, not on short screens); there
              the wrapper is display: contents, so the sticky viewer's containing block is the whole grid. */}
          <div className="max-lg:contents lg:relative lg:z-10 lg:col-span-7 lg:col-start-6 lg:row-start-1">
            <div
              className="viewer-pinned studio-sweep tone-shift relative z-10 -mx-[var(--gutter)] h-[52svh] lg:mx-0 min-h-[300px] px-[var(--gutter)] text-[var(--ink)] lg:sticky lg:top-[calc(var(--header-h)+2vh)] lg:h-[calc(100svh-var(--header-h)-4vh)] lg:max-h-[900px] lg:px-5"
              style={{ '--bg': CW.env.bg, '--sweep': CW.env.sweep }}
              data-tone={CW.env.tone}
              data-innovation-viewer
            >
              <ProductViewer ref={viewer} lookKey={CW.id} highlight={s.parts} autoTurn={false} title={`AERFORM 01 in ${CW.name}, ${s.name.toLowerCase()} highlighted`} />
              <p className="label pointer-events-none absolute right-[var(--gutter)] top-3 text-[var(--ink)] lg:right-5" aria-hidden="true" data-step-caption>
                <span className="label-num mr-2 text-champagne">{pad(step + 1)}</span>
                {s.name}
                <span className="ml-2 opacity-60">· {CW.code}</span>
              </p>
            </div>
          </div>

          <ol className="relative lg:col-span-5 lg:row-start-1 lg:pb-[30vh]" aria-label="Parts">
            {STEPS.map((x, i) => (
              <li
                key={x.id}
                ref={(el) => (stepRefs.current[i] = el)}
                data-step={i}
                data-step-id={x.id}
                aria-current={i === step ? 'step' : undefined}
                className="flex min-h-[46svh] flex-col justify-center border-t border-[var(--rule)] py-10 lg:min-h-[72svh]"
              >
                <p className={`label-num transition-colors duration-500 ${i === step ? 'text-champagne' : 'text-[var(--muted)]'}`}>{pad(i + 1)} / 07</p>
                <h3 className={`display-s mt-3 transition-opacity duration-500 ${i === step ? 'opacity-100' : 'opacity-60'}`}>{x.name}</h3>
                <p className={`mt-3 max-w-[30em] text-[15px] leading-relaxed transition-opacity duration-500 ${i === step ? 'text-[var(--ink)] opacity-85' : 'text-[var(--muted)]'}`}>{x.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

/** Macro renders with markers on the measured part positions, numbered as the steps above. */
function Closeups() {
  const ref = useRef(null)
  useScrollMotion(ref)
  return (
    <section ref={ref} data-tone="dark" aria-labelledby="closeups-title" className="bg-graphite py-[14vh] text-chalk">
      <div className="frame">
        <SectionHeader n="02" eyebrow="Close-ups" id="closeups-title" title="Seen closer." aside={<p className="max-w-[24em] text-[14px] leading-relaxed text-chalk/60 md:text-right">Studio renders from the same model. Numbers match the parts above.</p>} />
        <div className="mt-[7vh] grid grid-cols-1 gap-x-[clamp(12px,1.6vw,28px)] gap-y-12 md:grid-cols-3">
          {CLOSEUPS.map((c) => (
            <Plate key={c.anchors} cw={c.cw} angle={c.angle} caption={c.caption} aspect="aspect-[4/3]" sizes="(min-width: 768px) 31vw, 100vw">
              {c.marks.map(([group, n, label]) => {
                const a = PART_ANCHORS[c.anchors]?.[group]
                if (!a) return null
                const flip = a.x > 0.62
                return (
                  <span
                    key={group}
                    data-marker={group}
                    className="pointer-events-none absolute flex items-center"
                    style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%`, transform: `translate(${flip ? '-100%' : '0'}, -50%)`, flexDirection: flip ? 'row-reverse' : 'row' }}
                  >
                    <span className={`marker ${flip ? '-mr-[5px]' : '-ml-[5px]'}`} />
                    <span className="h-px w-5 bg-graphite/50" />
                    <span className="label whitespace-nowrap bg-warm/90 px-2 py-1 text-graphite">
                      <span className="label-num mr-1.5">{n}</span>
                      {label}
                    </span>
                  </span>
                )
              })}
            </Plate>
          ))}
        </div>
      </div>
    </section>
  )
}

/** The finishes the Studio offers, with the parts and editions that use each, from the option data. */
function Finishes() {
  const ref = useRef(null)
  useScrollMotion(ref)
  return (
    <section ref={ref} data-tone="light" aria-labelledby="finishes-title" className="bg-chalk py-[14vh]">
      <div className="frame">
        <SectionHeader
          n="03"
          eyebrow="Finishes"
          id="finishes-title"
          title="Five finishes."
          aside={<p className="max-w-[26em] text-[14px] leading-relaxed text-[var(--muted)] md:text-right">How each part is rendered, as the Customisation Studio names it, with the editions that use it. These describe the look of the 3D shoe, not a material.</p>}
        />
        <div className="mt-[7vh] grid grid-cols-1 gap-x-[clamp(12px,1.6vw,28px)] gap-y-14 sm:grid-cols-2 lg:grid-cols-5">
          {FINISHES.map((f) => {
            const uses = finishUses(f.id)
            return (
              <article key={f.id} data-finish-family={f.id} data-reveal className="flex flex-col">
                <Plate cw={f.img[0]} angle={f.img[1]} caption={f.img[2]} aspect="aspect-square" reveal="fade" sizes="(min-width: 1024px) 18vw, (min-width: 640px) 46vw, 100vw" />
                <h3 className="display-s mt-6">{f.id}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[var(--muted)]">{f.text}</p>
                <ul className="mt-4 border-t border-[var(--rule)]" aria-label={`Parts in ${f.id.toLowerCase()}`}>
                  {uses.map((u) => (
                    <li key={u.region} className="flex justify-between gap-3 border-b border-[var(--rule)] py-2 text-[13px]" data-finish-use>
                      <span>
                        {u.region}
                        {(u.finishes.length > 1 || u.finishes[0] !== f.id) && <span className="text-[var(--muted)]"> ({u.finishes.map((x) => x.toLowerCase()).join(', ')})</span>}
                      </span>
                      <span className="label-num shrink-0 text-[var(--muted)]" aria-label={`Editions ${u.codes.join(', ')}`}>CW {u.codes.join(' ')}</span>
                    </li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/** What the model is and isn't, and why there is no exploded view. Then on to the Studio. */
function Honest() {
  const ref = useRef(null)
  useScrollMotion(ref)
  const credit = MODELS[DEFAULT_MODEL].credit
  const POINTS = [
    ['A prototype model', 'The 3D shoe is a prototype, not the final AERFORM design. It is adapted from a generic knit runner, then segmented and recoloured for the six editions.'],
    ['Outer parts only', 'The model shows the shoe’s visible outer parts, plus a lining that also runs beneath the foot. It does not include an insole or foam core.'],
    ['No exploded view', 'The model stays assembled. An exploded view would suggest an internal construction that this prototype does not represent.'],
    ['A design study', 'Nothing here is a measured or tested property. Each part is described by what its geometry and its rendered finish show.'],
  ]
  return (
    <section ref={ref} data-tone="dark" aria-labelledby="honest-title" className="bg-graphite-2 py-[14vh] text-chalk">
      <div className="frame grid-12 gap-y-12">
        <div className="col-span-12 lg:col-span-5">
          <SectionHeader n="04" eyebrow="The model" id="honest-title" title="As it is." />
          <p data-reveal className="mt-8 max-w-[30em] text-[14px] leading-relaxed text-chalk/60" data-credit>
            {credit.text} (
            <a className="underline hover:text-chalk" href={credit.licence} target="_blank" rel="noreferrer">
              licence
            </a>
            ,{' '}
            <a className="underline hover:text-chalk" href={credit.source} target="_blank" rel="noreferrer">
              source
            </a>
            ). Segmented, recoloured and cleaned for AERFORM.
          </p>
        </div>
        <ol className="col-span-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:col-span-6 lg:col-start-7" data-stagger>
          {POINTS.map(([t, d], i) => (
            <li key={t} data-reveal className="relative pt-5">
              <span data-reveal="line" className="absolute inset-x-0 top-0 h-px bg-chalk/20" />
              <p className="label-num text-champagne">{pad(i + 1)}</p>
              <h3 className="display-s mt-3">{t}</h3>
              <p className="mt-3 text-[14px] leading-relaxed text-chalk/65">{d}</p>
            </li>
          ))}
        </ol>
        <div className="col-span-12 mt-[6vh] flex flex-col items-start gap-6 border-t border-chalk/15 pt-10 sm:flex-row sm:items-center sm:gap-10">
          <Button to="/studio/aerform-01-chalk">
            Open the studio
          </Button>
          <Button to="/collections" variant="line" className="min-h-11">
            See the collections
          </Button>
        </div>
      </div>
    </section>
  )
}
