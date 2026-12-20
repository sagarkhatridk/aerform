import { useCallback, useEffect, useRef, useState } from 'react'
import { COLOURWAYS, COLOURWAY_BY_ID } from '../../data/colourways.js'
import { useColourway } from '../../state/look.js'
import { blendSweep } from '../../three/sweep.js'
import { Button } from '../ui/primitives.jsx'
import LiveStage from '../3d/LiveStage.jsx'

export default function Hero() {
  const [id, setId] = useColourway()
  const cw = COLOURWAY_BY_ID[id]
  const [live, setLive] = useState(false)
  const [tone, setTone] = useState(cw.env.tone)
  const section = useRef(null)
  // Set once; afterwards the sweep colours are written directly (CSS transition, or by the 3D scene per frame).
  const initialStyle = useRef({ '--bg': cw.env.bg, '--sweep': cw.env.sweep, '--sweep-x': '64%', '--sweep-y': '48%' })

  // Still-render mode: the studio colours follow the chosen edition with a CSS transition.
  useEffect(() => {
    if (live) return
    section.current?.style.setProperty('--bg', cw.env.bg)
    section.current?.style.setProperty('--sweep', cw.env.sweep)
    setTone(cw.env.tone)
  }, [cw, live])

  // Live mode: the scene reports its colourway blend, so the studio and the shoe change as one.
  const onEnvBlend = useCallback((envA, envB, p) => {
    const s = blendSweep(envA, envB, p)
    section.current?.style.setProperty('--bg', s.bg)
    section.current?.style.setProperty('--sweep', s.sweep)
    setTone(s.tone)
  }, [])

  // Tell the header its background changed under it.
  useEffect(() => {
    window.dispatchEvent(new Event('aerform:tone'))
  }, [tone])

  return (
    <section
      ref={section}
      data-tone={tone}
      data-driven={live ? '' : undefined}
      aria-labelledby="hero-title"
      className="studio-sweep relative isolate flex min-h-[100svh] flex-col overflow-hidden text-[var(--ink)] transition-[color] duration-500"
      style={initialStyle.current}
    >
      {/* Ground: measured line under the product. */}
      <div className="ruler absolute bottom-[12vh] left-[30vw] right-[6vw] z-0 hidden lg:block" />

      <div className="frame relative flex flex-1 flex-col pb-6 pt-[calc(var(--header-h)+4vh)] lg:justify-end lg:pb-8">
        <div className="pointer-events-none relative z-20">
          <p className="label hero-line mb-6 flex items-center gap-3 text-[var(--muted)]" style={{ '--d': '0ms' }}>
            <span className="inline-block h-1.5 w-1.5 bg-champagne" /> AERFORM 01 — Six editions
          </p>
          <h1 id="hero-title" className="display-xl pointer-events-auto w-fit">
            <span className="hero-mask"><span className="hero-line" style={{ '--d': '120ms' }}>Engineered</span></span>
            <span className="hero-mask"><span className="hero-line" style={{ '--d': '220ms' }}>for what's</span></span>
            <span className="hero-mask"><span className="hero-line" style={{ '--d': '320ms' }}>next.</span></span>
          </h1>
        </div>

        {/* Studio stage: the live 3D shoe (or its still render). Same box as the Phase 2 composition. */}
        <div className="relative z-10 -mx-[var(--gutter)] my-4 h-[34svh] sm:h-[40svh] lg:absolute lg:inset-x-auto lg:right-[2vw] lg:top-[calc(var(--header-h)+4vh)] lg:bottom-[13vh] lg:mx-0 lg:my-0 lg:h-auto lg:w-[64vw]">
          <LiveStage colourway={id} onEnvBlend={onEnvBlend} onLive={setLive} hostRef={section} />
          <span className="crop-marks pointer-events-none hidden lg:block" />
          <p className="label pointer-events-none absolute right-0 top-0 hidden -translate-y-[calc(100%+10px)] text-[var(--muted)] lg:block" aria-live="polite">
            <span className="label-num mr-3">FIG. 01</span>AERFORM 01 — {cw.code} {cw.name}
          </p>
          {live && (
            <p className="label pointer-events-none absolute bottom-1 right-[var(--gutter)] text-[var(--muted)] lg:hidden">Swipe to turn</p>
          )}
        </div>

        <div className="pointer-events-none relative z-20">
          <div className="flex flex-col gap-7 lg:mt-10 lg:flex-row lg:items-end lg:gap-14">
            <p className="lede hero-line pointer-events-auto" style={{ '--d': '420ms' }}>
              Precision design. Effortless form. Made for movement.
            </p>
            <div className="hero-line pointer-events-auto flex flex-wrap items-center gap-x-8 gap-y-4" style={{ '--d': '520ms' }}>
              <Button to="/shop">Shop the collection</Button>
              <Button to={`/product/aerform-01-${id}`} variant="line">
                Explore the shoe
              </Button>
            </div>
          </div>
        </div>

        <div className="pointer-events-none relative z-20 mt-auto flex items-end justify-between gap-6 pt-8 lg:mt-16 lg:pt-0">
          <div className="flex items-center gap-3">
            <span className="relative block h-10 w-px overflow-hidden bg-[var(--rule)]">
              <span className="absolute inset-x-0 top-0 h-3 animate-[scrollcue_2.4s_var(--ease-in-out-quint)_infinite] bg-[var(--ink)]" />
            </span>
            <span className="label">Scroll</span>
          </div>
          <div className="pointer-events-auto flex items-center gap-1" role="group" aria-label="Choose an edition">
            {COLOURWAYS.map((c) => (
              <button
                key={c.id}
                type="button"
                title={c.name}
                aria-label={c.name}
                aria-pressed={c.id === id}
                onClick={() => setId(c.id)}
                className="group grid h-8 w-8 place-items-center sm:h-7 sm:w-7"
              >
                <span
                  className={`block h-3.5 w-3.5 border transition-[transform,border-color] duration-300 group-hover:scale-110 ${
                    c.id === id ? 'scale-110 border-[var(--ink)]' : 'border-[var(--rule)]'
                  }`}
                  style={{ background: c.parts.upper.color }}
                />
              </button>
            ))}
            <span className="label ml-2 hidden text-[var(--muted)] sm:inline">{COLOURWAYS.length} editions</span>
          </div>
          <p className={`label hidden text-[var(--muted)] transition-opacity duration-700 lg:block ${live ? 'opacity-100' : 'opacity-0'}`} aria-hidden={!live}>
            Drag to explore · 360°
          </p>
        </div>
      </div>
      <style>{`@keyframes scrollcue{0%{transform:translateY(-100%)}60%,100%{transform:translateY(340%)}}`}</style>
    </section>
  )
}
