import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import PageIntro from '../components/sections/PageIntro.jsx'
import SectionHeader from '../components/sections/SectionHeader.jsx'
import Plate from '../components/sections/Plate.jsx'
import { Button } from '../components/ui/primitives.jsx'
import { PRODUCTS, COLLECTIONS } from '../data/products.js'
import { MODELS, DEFAULT_MODEL } from '../config/models.js'
import { useScrollMotion } from '../motion/useScrollMotion.js'
import { pad, render, renderSet } from '../utils/format.js'

/**
 * /our-story (Phase 6.4): the brand's voice, not a company history. AERFORM is a fictional concept by
 * ActoElevate: no founders, factory, founding year or history are given, and the page says so plainly.
 * The principles are the homepage's four (Philosophy), taken further with a paired render each.
 */

const NAME = Object.fromEntries(COLLECTIONS.map((c) => [c.slug, c.name]))

// The homepage's principles (components/home/Philosophy.jsx), each with what its render shows.
const PRINCIPLES = [
  { t: 'Precision', d: 'Every line is drawn on purpose, and nothing is left to chance.', more: 'Close up, the eyelets sit in two even rows of four.', img: ['graphite', 'laceMacro', 'Graphite, lacing'] },
  { t: 'Proportion', d: 'Sole, upper and heel are balanced as one silhouette, from the side and from above.', more: 'In profile, sole, upper and heel read as one outline.', img: ['silver', 'side', 'Silver, profile'] },
  { t: 'Form', d: 'One continuous shape, heel to toe, with nothing added to it.', more: 'From the inner side too: one shape, the same line.', img: ['electric', 'medial', 'Electric, inner side'] },
  { t: 'Movement', d: 'Lines that run forward, so the shoe reads as moving even at rest.', more: 'Raised at the toe, the shoe already looks under way.', img: ['forest', 'float', 'Forest, floating'] },
]

export default function OurStory() {
  useEffect(() => {
    const before = document.title
    document.title = 'Our story | AERFORM'
    return () => {
      document.title = before
    }
  }, [])
  return (
    <>
      <PageIntro
        eyebrow="Our story"
        ghost="AER"
        title={
          <>
            Air,
            <br />
            given form.
          </>
        }
        lede="AERFORM brings together aer, Latin for air, and form: a shoe imagined as one continuous, lightweight shape."
      />
      <Vision />
      <Principles />
      <Editions />
      <Moods />
      <Concept />
    </>
  )
}

function Vision() {
  const ref = useRef(null)
  useScrollMotion(ref)
  return (
    <section ref={ref} data-tone="light" aria-labelledby="vision-title" className="bg-warm py-[14vh]">
      <div className="frame grid-12 gap-y-10">
        <div className="col-span-12 lg:col-span-6" data-stagger>
          <SectionHeader n="01" eyebrow="Vision" id="vision-title" title="Form before decoration." />
        </div>
        <div className="col-span-12 space-y-6 lg:col-span-5 lg:col-start-8 lg:pt-[12vh]" data-stagger>
          <p data-reveal className="lede">Start with the silhouette, and add only what it needs.</p>
          <p data-reveal className="max-w-[34em] text-[15px] leading-relaxed text-[var(--muted)]">
            AERFORM 01 is one shape from heel to toe: a knit-textured upper, two panels on each side, a heel patch and pull loop, and one continuous sole. Colour and finish do the rest.
          </p>
          <p data-reveal className="max-w-[34em] text-[15px] leading-relaxed text-[var(--muted)]">
            Every edition keeps that shape and changes only its colours and finishes. Six editions, one form.
          </p>
        </div>
      </div>
    </section>
  )
}

function Principles() {
  const ref = useRef(null)
  useScrollMotion(ref)
  return (
    <section ref={ref} data-tone="light" aria-labelledby="principles-title" className="bg-chalk py-[14vh]">
      <div className="frame">
        <SectionHeader n="02" eyebrow="Principles" id="principles-title" title="Four principles." aside={<p className="max-w-[24em] text-[14px] leading-relaxed text-[var(--muted)] md:text-right">Design intent, not specifications: nothing here is a measured or tested claim.</p>} />
        <ol className="mt-[8vh] space-y-[10vh]">
          {PRINCIPLES.map((p, i) => (
            <li key={p.t} className="grid grid-cols-1 items-center gap-x-[clamp(16px,2vw,32px)] gap-y-8 md:grid-cols-12" data-principle={p.t}>
              <Plate
                cw={p.img[0]}
                angle={p.img[1]}
                caption={p.img[2]}
                aspect="aspect-[4/3]"
                sizes="(min-width: 768px) 56vw, 100vw"
                className={`md:col-span-7 ${i % 2 ? 'md:order-2 md:col-start-6' : ''}`}
              />
              <div className={`md:col-span-4 ${i % 2 ? 'md:order-1 md:col-start-1' : 'md:col-start-9'}`} data-stagger>
                <p data-reveal className="label-num text-arch">{pad(i + 1)}</p>
                <h3 data-reveal className="display-m mt-3">{p.t}</h3>
                <p data-reveal className="mt-4 text-[15px] leading-relaxed">{p.d}</p>
                <p data-reveal className="mt-3 text-[14px] leading-relaxed text-[var(--muted)]">{p.more}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/** One shape, six editions: the edition sequence as an editorial strip, each to its product page. */
function Editions() {
  const ref = useRef(null)
  useScrollMotion(ref)
  return (
    <section ref={ref} data-tone="dark" aria-labelledby="editions-title" className="bg-graphite py-[14vh] text-chalk">
      <div className="frame">
        <SectionHeader n="03" eyebrow="The editions" id="editions-title" title="One shape, six editions." />
        <ul aria-label="The six editions" className="mt-[8vh] grid grid-cols-2 gap-x-[clamp(10px,1.4vw,24px)] gap-y-10 md:grid-cols-3 xl:grid-cols-6" data-stagger>
          {PRODUCTS.map((p, i) => (
            <li key={p.slug} data-reveal className={i % 2 ? 'xl:mt-[8vh]' : ''}>
              <Link to={`/product/${p.slug}`} className="group block outline-offset-4">
                <div data-tone={p.cw.env.tone} className="studio-sweep relative aspect-[3/4] overflow-hidden" style={{ '--bg': p.cw.env.bg, '--sweep': p.cw.env.sweep, '--sweep-x': '50%', '--sweep-y': '50%' }}>
                  <img
                    src={render(p.colourway, 'hero', true)}
                    srcSet={renderSet(p.colourway, 'hero')}
                    sizes="(min-width: 1280px) 15vw, (min-width: 768px) 30vw, 46vw"
                    alt={`${p.title} in ${p.cw.name}, three-quarter view. Render.`}
                    width="1600"
                    height="1200"
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-contain p-[6%] transition-transform duration-[1100ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.03] group-focus-visible:scale-[1.03]"
                  />
                  <p className="label-num absolute left-3 top-3 text-[var(--ink)] opacity-80">{p.cw.code}</p>
                </div>
                <p className="mt-3 font-display text-[17px] font-medium leading-tight tracking-[-0.015em]">
                  <span className="link-line-hover">{p.cw.name}</span>
                </p>
                <p className="label mt-1 text-chalk/50">{NAME[p.collection]}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** The moods behind the three collections: photographs of places, labelled as such, beside renders. */
function Moods() {
  const ref = useRef(null)
  useScrollMotion(ref)
  return (
    <section ref={ref} data-tone="dark" aria-labelledby="moods-title" className="bg-graphite-2 py-[14vh] text-chalk">
      <div className="frame">
        <SectionHeader
          n="04"
          eyebrow="Mood"
          id="moods-title"
          title="Three moods."
          aside={<p className="max-w-[26em] text-[14px] leading-relaxed text-chalk/60 md:text-right">Studio, Night and Terrain, as light and surface. Photographs of places, not of AERFORM, set beside our renders.</p>}
        />
        <div className="mt-[8vh] grid grid-cols-12 gap-x-[clamp(10px,1.6vw,28px)] gap-y-10 md:gap-y-[8vh]">
          <Plate photo="studio-raking-light" n="01" reveal="mask" sizes="(min-width: 768px) 58vw, 100vw" aspect="aspect-[3/2]" className="col-span-12 md:col-span-7" />
          <Plate cw="chalk" angle="heelMacro" n="02" caption="Chalk, heel" reveal="fade" aspect="aspect-[4/3]" sizes="(min-width: 768px) 32vw, 66vw" className="col-span-8 col-start-5 md:col-span-4 md:col-start-9 md:self-end" />
          <Plate photo="night-colonnade" n="03" reveal="fade" aspect="aspect-[2/3]" sizes="(min-width: 768px) 30vw, 50vw" className="col-span-6 md:col-span-4" />
          <Plate photo="terrain-moss" n="04" reveal="fade" aspect="aspect-[2/3]" sizes="(min-width: 768px) 30vw, 50vw" className="col-span-6 mt-[8vh] md:col-span-4 md:mt-[12vh]" />
          <Plate cw="sandstone" angle="soleMacro" n="05" caption="Sandstone, sole edge" reveal="fade" aspect="aspect-[4/3]" sizes="(min-width: 768px) 30vw, 66vw" className="col-span-8 md:col-span-4 md:self-center" />
        </div>
      </div>
    </section>
  )
}

/** About this concept: what AERFORM is and isn't, in plain words. */
function Concept() {
  const ref = useRef(null)
  useScrollMotion(ref)
  const credit = MODELS[DEFAULT_MODEL].credit
  const FACTS = [
    ['A concept', 'AERFORM is a concept brand created by ActoElevate to show what a footwear brand’s site can be. It has no founders, no factory and no history to tell.'],
    ['Nothing is sold', 'The prices are illustrative. The bag and the saved designs work in your browser only; checkout is not available.'],
    ['A prototype shoe', 'The 3D model is a credited prototype, not a final AERFORM design. Every render on the site comes from it.'],
    ['Borrowed light', 'The photographs are from Unsplash, credited on every image. None of them shows AERFORM.'],
  ]
  return (
    <section ref={ref} data-tone="light" aria-labelledby="concept-title" className="bg-chalk py-[14vh]" data-concept>
      <div className="frame grid-12 gap-y-12">
        <div className="col-span-12 lg:col-span-5">
          <SectionHeader n="05" eyebrow="About this concept" id="concept-title" title="Plainly put." />
          <p data-reveal className="mt-8 max-w-[30em] text-[14px] leading-relaxed text-[var(--muted)]" data-credit>
            {credit.text} (
            <a className="underline hover:text-[var(--ink)]" href={credit.licence} target="_blank" rel="noreferrer">
              licence
            </a>
            ,{' '}
            <a className="underline hover:text-[var(--ink)]" href={credit.source} target="_blank" rel="noreferrer">
              source
            </a>
            ).
          </p>
        </div>
        <ol className="col-span-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:col-span-6 lg:col-start-7" data-stagger>
          {FACTS.map(([t, d], i) => (
            <li key={t} data-reveal className="relative pt-5">
              <span data-reveal="line" className="absolute inset-x-0 top-0 h-px bg-graphite/20" />
              <p className="label-num text-arch">{pad(i + 1)}</p>
              <h3 className="display-s mt-3">{t}</h3>
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--muted)]">{d}</p>
            </li>
          ))}
        </ol>
        <div className="col-span-12 mt-[6vh] flex flex-col items-start gap-6 border-t border-[var(--rule)] pt-10 sm:flex-row sm:items-center sm:gap-10">
          <Button to="/shop">Shop all editions</Button>
          <Button to="/collections" variant="line" className="min-h-11">
            See the collections
          </Button>
        </div>
      </div>
    </section>
  )
}
