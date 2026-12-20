import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { COLOURWAYS } from '../../data/colourways.js'
import { render, renderSet, pad } from '../../utils/format.js'
import { Eyebrow } from '../ui/primitives.jsx'
import { useScrollMotion } from '../../motion/useScrollMotion.js'

const N = COLOURWAYS.length
const PARTS = [
  ['Upper', 'upper', 'upper'],
  ['Overlays', 'accents', 'accents'],
  ['Hardware', 'hardware', 'eyelets'],
]

/**
 * One shoe, six editions. Each edition is a pre-rendered still of the same model under the same studio
 * light (no second WebGL canvas on the page). The room follows the edition: the sweep colours and the
 * ink are registered CSS properties, so background and type move together over 1.1 s.
 * Selection: radio group (arrow keys, Home/End), previous/next buttons, or a horizontal swipe on the shoe.
 * Kept separate from the hero's colourway on purpose: the approved hero is not driven from here.
 */
export default function ColourEvolution() {
  const [i, setI] = useState(1)
  const ref = useRef(null)
  const radios = useRef([])
  const swipe = useRef(null)
  useScrollMotion(ref)
  const cw = COLOURWAYS[i]

  const go = (k, focus = false) => {
    const next = (k + N) % N
    if (next === i) return
    setI(next)
    if (focus) radios.current[next]?.focus()
  }
  const onKey = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (step) go(i + step, true)
    else if (e.key === 'Home') go(0, true)
    else if (e.key === 'End') go(N - 1, true)
    else return
    e.preventDefault()
  }
  const onDown = (e) => (swipe.current = { x: e.clientX, y: e.clientY })
  const onUp = (e) => {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x, dy = e.clientY - s.y
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) go(i + (dx < 0 ? 1 : -1))
  }

  return (
    <section
      ref={ref}
      data-tone={cw.env.tone}
      aria-labelledby="cw-title"
      className="studio-sweep tone-shift relative isolate min-h-[100svh] overflow-hidden text-[var(--ink)]"
      style={{ '--bg': cw.env.bg, '--sweep': cw.env.sweep, '--sweep-x': '50%', '--sweep-y': '52%' }}
    >
      {/* Ghost name behind the product: re-keyed so each edition's name fades in on its own. */}
      <p
        key={cw.id}
        aria-hidden="true"
        className="ghost ghost-in pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none text-center font-display text-[19vw] font-medium uppercase leading-none tracking-[-0.06em] whitespace-nowrap"
      >
        {cw.short}
      </p>

      <div className="frame relative z-10 flex min-h-[100svh] flex-col justify-between gap-6 py-[calc(var(--header-h)+4vh)] pb-10">
        <div className="flex items-start justify-between gap-8">
          <div data-stagger>
            <div data-reveal>
              <Eyebrow n="02">The colour evolution</Eyebrow>
            </div>
            <h2 id="cw-title" data-reveal className="display-m mt-6">
              One form.
              <br />
              Six expressions.
            </h2>
          </div>
          <div className="hidden items-center gap-5 md:flex">
            <p className="label text-right text-[var(--muted)]">
              Edition
              <span className="display-s mt-2 block normal-case tracking-[-0.02em] text-[var(--ink)] tabular-nums">
                {pad(i + 1)} / {pad(N)}
              </span>
            </p>
            <div className="flex gap-1">
              <StepButton onClick={() => go(i - 1)} label="Previous edition"><ArrowLeft size={16} strokeWidth={1.5} /></StepButton>
              <StepButton onClick={() => go(i + 1)} label="Next edition"><ArrowRight size={16} strokeWidth={1.5} /></StepButton>
            </div>
          </div>
        </div>

        {/* Stage: fixed aspect box, so nothing moves while the renders load. Swipe to change edition. */}
        <div
          className="relative mx-auto aspect-[4/3] w-full max-w-[1100px] touch-pan-y select-none md:w-[62vw]"
          onPointerDown={onDown}
          onPointerUp={onUp}
          onPointerCancel={() => (swipe.current = null)}
        >
          {COLOURWAYS.map((c, k) => {
            const on = k === i
            return (
              <img
                key={c.id}
                src={render(c.id, 'side')}
                srcSet={renderSet(c.id, 'side')}
                sizes="(min-width: 768px) 62vw, 100vw"
                alt={on ? `AERFORM 01 in ${c.name}, side profile. Render.` : ''}
                aria-hidden={!on}
                draggable="false"
                width="1600"
                height="1200"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-contain transition-[opacity,transform] duration-[900ms] ease-[var(--ease-out-expo)]"
                style={{ opacity: on ? 1 : 0, transform: on ? 'none' : `translateX(${k < i ? -2.5 : 2.5}%)` }}
              />
            )
          })}
        </div>

        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          {/* Edition name and selector */}
          <div className="min-w-0">
            <p className="label text-[var(--muted)]" aria-live="polite">
              <span className="sr-only">Selected: </span>
              <span key={cw.id} className="fade-in inline-flex items-baseline gap-4">
                <span className="label-num text-[var(--ink)]">{cw.code}</span>
                <span className="display-s normal-case tracking-[-0.02em] text-[var(--ink)]">{cw.name}</span>
              </span>
            </p>
            <div role="radiogroup" aria-label="Edition" className="mt-5 grid grid-cols-3 gap-px sm:grid-cols-6" onKeyDown={onKey}>
              {COLOURWAYS.map((c, k) => {
                const on = k === i
                return (
                  <button
                    key={c.id}
                    ref={(el) => (radios.current[k] = el)}
                    role="radio"
                    aria-checked={on}
                    aria-label={`${c.code}, ${c.name}`}
                    tabIndex={on ? 0 : -1}
                    onClick={() => go(k)}
                    className={`group relative flex min-h-11 items-center gap-2.5 py-2.5 pr-2 text-left transition-opacity duration-300 ${on ? 'opacity-100' : 'opacity-50 hover:opacity-85'}`}
                  >
                    <span className="absolute inset-x-0 top-0 h-px bg-[var(--rule)]" />
                    <span className={`absolute left-0 top-0 h-px bg-[var(--ink)] transition-[width] duration-700 ease-[var(--ease-out-expo)] ${on ? 'w-full' : 'w-0 group-hover:w-6'}`} />
                    <span className="h-3 w-3 shrink-0 border border-[var(--rule)]" style={{ background: c.parts.upper.color }} />
                    <span className="label truncate">{c.short}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-x-6 gap-y-3 border-t border-[var(--rule)] pt-4 lg:min-w-[420px]">
            {PARTS.map(([label, key, part]) => (
              <div key={key} className="min-w-0">
                <dt className="label text-[var(--muted)]">{label}</dt>
                <dd className="mt-2 flex items-center gap-2 text-[13px]">
                  <span className="h-3 w-3 shrink-0 border border-[var(--rule)] transition-colors duration-700" style={{ background: cw.parts[part].color }} />
                  <span key={cw.id} className="fade-in">{cw.materials[key]}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}

function StepButton({ onClick, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid h-11 w-11 place-items-center border border-[var(--rule)] transition-colors duration-300 hover:border-[var(--ink)]"
    >
      {children}
    </button>
  )
}
