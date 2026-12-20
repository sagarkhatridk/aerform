import { useRef } from 'react'
import { render, renderSet } from '../../utils/format.js'
import { Button } from '../ui/primitives.jsx'
import { useScrollMotion } from '../../motion/useScrollMotion.js'

export default function FinalStatement() {
  const ref = useRef(null)
  useScrollMotion(ref)
  return (
    <section
      ref={ref}
      data-tone="dark"
      aria-labelledby="fs-title"
      className="relative isolate flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-graphite py-[12vh] text-center text-chalk"
      style={{ background: 'radial-gradient(55% 50% at 50% 52%, #2A2D31 0%, #111315 70%)' }}
    >
      <p aria-hidden="true" data-parallax="8" className="ghost pointer-events-none absolute inset-x-0 top-[16%] select-none font-display text-[23vw] font-medium leading-none tracking-[-0.06em]">
        01
      </p>
      <div data-reveal className="relative z-10 mx-auto aspect-[4/3] w-[86vw] max-w-[980px]">
        <img
          src={render('chalk', 'float')}
          srcSet={renderSet('chalk', 'float')}
          sizes="(min-width: 1140px) 980px, 86vw"
          alt="AERFORM 01 in Chalk White, floating above its shadow. Render."
          width="1600"
          height="1200"
          loading="lazy"
          decoding="async"
          // The float render's baked contact shadow runs off its bottom edge (about 18% opacity there); fade it
          // out here rather than re-render the stills the approved hero also uses.
          className="h-full w-full object-contain [mask-image:linear-gradient(to_bottom,#000_80%,transparent_99%)]"
        />
      </div>
      <div className="frame relative z-10 -mt-[4vh]" data-stagger>
        <p data-reveal className="label text-silver">AERFORM 01</p>
        <h2 id="fs-title" className="display-l mt-5">
          <span className="block overflow-hidden pb-[0.06em]">
            <span data-reveal className="block">The future</span>
          </span>
          <span className="block overflow-hidden pb-[0.06em]">
            <span data-reveal className="block">in motion.</span>
          </span>
        </h2>
        <div data-reveal className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
          <Button to="/shop">Shop AERFORM 01</Button>
          <Button to="/studio/aerform-01-chalk" variant="line">Design your own</Button>
        </div>
      </div>
    </section>
  )
}
