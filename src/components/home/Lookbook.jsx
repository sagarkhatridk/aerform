import { useRef } from 'react'
import { render, renderSet, photo, photoSet } from '../../utils/format.js'
import { Eyebrow } from '../ui/primitives.jsx'
import { useScrollMotion } from '../../motion/useScrollMotion.js'

/**
 * Campaign 01: our renders of the shoe set against photographs of the world it is designed for
 * (concrete, knit, light, movement). Two kinds of image, never combined in one frame, and every
 * caption says which it is. The photographs show no footwear, people or marks (CREDITS.md, "Photography").
 */
const R = (cw, angle, alt, caption) => ({ kind: 'Render', src: render(cw, angle), srcSet: renderSet(cw, angle), alt: `${alt}. Render.`, caption, w: 1600, h: 1200 })
const PH = (name, alt, caption, by, w, h) => ({ kind: 'Photograph', src: photo(name), srcSet: photoSet(name), alt: `${alt}. Photograph by ${by}.`, caption, by, w, h })

const F = {
  heel: R('graphite', 'heelMacro', 'AERFORM 01 Graphite Black heel under a single studio light', 'Graphite, heel'),
  blocks: PH('concrete-blocks', 'Board-marked concrete blocks stacked in a dark interior, lit from one side', 'Board-marked concrete', 'uve sanchez', 1200, 1600),
  knit: PH('knit-macro', 'Close-up of white knitted fabric, two stitch patterns meeting', 'Knit, two structures', 'engin akyurt', 1200, 800),
  laces: R('sandstone', 'laceMacro', 'AERFORM 01 Sandstone laces and bronze eyelets, close up', 'Sandstone, lacing'),
  wall: PH('wall-light', 'Two bands of daylight on a pale plaster wall', 'Daylight on plaster', 'Bernard Hermant', 1200, 1800),
  stairs: PH('concrete-stairs', 'Concrete stairs rising into light inside a raw concrete stairwell', 'Stairwell, raking light', 'Jimmy Liu', 1200, 801),
  trails: PH('light-trails', 'Long-exposure light trails crossing a dark frame', 'Long exposure', 'Rob Farella', 1200, 1800),
  profile: R('electric', 'side', 'AERFORM 01 Electric Blue in profile', 'Electric, profile'),
}

function Frame({ f, n, aspect, sizes, reveal, parallax, className = '', fit = 'cover', bg = 'bg-graphite', wideCaption = false, children }) {
  return (
    <figure className={className}>
      <div data-reveal={reveal} className={`relative overflow-hidden ${bg} ${aspect}`}>
        <img
          src={f.src}
          srcSet={f.srcSet}
          sizes={sizes}
          alt={f.alt}
          width={f.w}
          height={f.h}
          loading="lazy"
          decoding="async"
          data-parallax={parallax}
          className={`absolute left-0 w-full ${parallax ? '-top-[6%] h-[112%]' : 'top-0 h-full'} ${fit === 'cover' ? 'object-cover' : 'object-contain p-[4%]'}`}
        />
        {children}
      </div>
      {/* Narrow frames: the credit drops to its own line rather than truncating the caption. */}
      <figcaption className="label mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1.5 text-chalk/55">
        <span className="label-num shrink-0 text-chalk/80">{n}</span>
        <span className="min-w-0">{f.caption}</span>
        <span className={`basis-full text-chalk/40 ${wideCaption ? 'sm:ml-auto sm:basis-auto' : 'lg:ml-auto lg:basis-auto'}`}>{f.kind === 'Render' ? 'Render' : `Photo, ${f.by}`}</span>
      </figcaption>
    </figure>
  )
}

export default function Lookbook() {
  const ref = useRef(null)
  useScrollMotion(ref)
  return (
    <section ref={ref} data-tone="dark" aria-labelledby="lb-title" className="bg-graphite-2 py-[14vh] text-chalk">
      <div className="frame grid-12 gap-y-12 md:gap-y-[10vh]">
        {/* Spread 1: the product, and the material world beside it */}
        <Frame f={F.heel} wideCaption n="01" reveal="mask" aspect="aspect-[4/5]" sizes="(min-width: 768px) 56vw, 100vw" className="col-span-12 md:col-span-7" />
        <div className="col-span-12 flex flex-col justify-between gap-12 md:col-span-4 md:col-start-9">
          <div data-stagger>
            <div data-reveal>
              <Eyebrow n="06">Campaign 01</Eyebrow>
            </div>
            <h2 id="lb-title" data-reveal className="display-l mt-8">
              Studio
              <br />
              light.
            </h2>
            <p data-reveal className="lede mt-6">
              The shoe under one light, beside the surfaces it was drawn from: concrete, knit and moving light.
            </p>
          </div>
          <Frame f={F.blocks} n="02" reveal="fade" parallax="5" aspect="aspect-[4/5]" sizes="(min-width: 768px) 30vw, 66vw" className="ml-auto w-2/3 md:w-full" />
        </div>

        {/* Spread 2: material triptych, centre frame dropped */}
        <Frame f={F.knit} n="03" reveal="fade" aspect="aspect-[4/5]" sizes="(min-width: 768px) 30vw, 50vw" className="col-span-6 md:col-span-4" />
        <Frame f={F.laces} n="04" reveal="fade" aspect="aspect-[4/5]" sizes="(min-width: 768px) 30vw, 50vw" bg="bg-[#E2D8C6]" className="col-span-6 mt-[8vh] md:col-span-4 md:mt-[10vh]" />
        <Frame f={F.wall} n="05" reveal="fade" aspect="aspect-[4/5]" sizes="(min-width: 768px) 30vw, 66vw" className="col-span-8 col-start-3 md:col-span-4 md:col-start-auto" />

        {/* Spread 3: architecture and movement */}
        <Frame f={F.stairs} wideCaption n="06" reveal="mask" aspect="aspect-[3/2]" sizes="(min-width: 768px) 62vw, 100vw" className="col-span-12 md:col-span-8" />
        <Frame f={F.trails} n="07" reveal="fade" parallax="5" aspect="aspect-[3/4] md:aspect-auto md:min-h-[320px]" sizes="(min-width: 768px) 30vw, 66vw" className="col-span-8 col-start-5 flex flex-col md:col-span-4 md:col-start-9 md:[&>div]:flex-1" />

        {/* Closing band: the edition in profile, in its own studio colour */}
        <Frame
          wideCaption
          f={F.profile}
          n="08"
          reveal="mask"
          fit="contain"
          aspect="aspect-[4/3] sm:aspect-[21/9]"
          sizes="100vw"
          bg="bg-[#10152E]"
          className="col-span-12"
        >
          <p className="label absolute right-5 top-5 text-chalk/60">Signal, CW 04</p>
        </Frame>
      </div>
    </section>
  )
}
