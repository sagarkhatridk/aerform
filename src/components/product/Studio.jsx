// Customisation Studio. Regions are real, separate parts of the model; options are only the colour and
// finish combinations the six editions already use for that region (data/customise.js), so every
// choice can be shown exactly on the 3D shoe. A custom design is always labelled as one.
import { useRef, useState } from 'react'
import { RotateCcw, Check } from 'lucide-react'
import { REGIONS, OPTIONS, currentOption } from '../../data/customise.js'
import { COLOURWAY_BY_ID } from '../../data/colourways.js'
import { design as actions } from '../../state/design.js'
import { describe } from '../../data/describe.js'

const codes = (ids) => ids.map((id) => COLOURWAY_BY_ID[id].code).join(', ')

/** Swatch for an option: flat colour, with a sheen for metal and gloss finishes. */
export function Swatch({ option, size = 22 }) {
  const metal = /metal/i.test(option.finish)
  const gloss = option.finish === 'Gloss' || option.finish === 'Lustre'
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        background: metal
          ? `linear-gradient(135deg, color-mix(in oklab, ${option.color} 55%, #fff) 0%, ${option.color} 45%, color-mix(in oklab, ${option.color} 70%, #000) 100%)`
          : gloss
            ? `radial-gradient(circle at 32% 28%, color-mix(in oklab, ${option.color} 60%, #fff) 0%, ${option.color} 38%)`
            : option.color,
        boxShadow: 'inset 0 0 0 1px rgba(17,19,21,0.16)',
      }}
    />
  )
}

export default function Studio({ design, region, setRegion, highlightOn, setHighlightOn, onAdd, addLabel, onSaved }) {
  const info = describe(design)
  const [msg, setMsg] = useState('')
  const tabs = useRef([])
  const active = REGIONS.find((r) => r.id === region) || REGIONS[0]
  const opts = OPTIONS[active.id]
  const cur = currentOption(active.id, design)
  const changed = (id) => !!design.overrides[id]

  const tabKeys = (e) => {
    const i = REGIONS.indexOf(active)
    const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    let n = k ? (i + k + REGIONS.length) % REGIONS.length : e.key === 'Home' ? 0 : e.key === 'End' ? REGIONS.length - 1 : null
    if (n === null) return
    e.preventDefault()
    setRegion(REGIONS[n].id)
    tabs.current[n]?.focus()
  }
  const optKeys = (e) => {
    const i = opts.indexOf(cur)
    const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    if (!k) return
    e.preventDefault()
    const n = (i + k + opts.length) % opts.length
    actions.setRegion(active.id, opts[n].id)
    e.currentTarget.querySelectorAll('[role=radio]')[n]?.focus()
  }

  return (
    <section id="studio" aria-labelledby="studio-title" className="border-t border-[var(--rule)] pt-8">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="studio-title" className="display-s">
          Customisation Studio
        </h2>
        <span className="label-num text-[var(--muted)]" aria-live="polite">
          {info.code}
        </span>
      </div>
      <p className="mt-3 text-[13px] leading-relaxed text-[var(--muted)]">
        Each part can take any colour and finish the six editions already use for it. Every option is shown on the 3D shoe exactly as it would appear.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-5">
        {/* Regions */}
        <div role="tablist" aria-label="Parts" onKeyDown={tabKeys} className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible" data-regions>
          {REGIONS.map((r, k) => {
            const on = r.id === active.id
            const o = currentOption(r.id, design)
            return (
              <button
                key={r.id}
                ref={(el) => (tabs.current[k] = el)}
                role="tab"
                id={`tab-${r.id}`}
                aria-selected={on}
                aria-controls="studio-options"
                tabIndex={on ? 0 : -1}
                onClick={() => setRegion(r.id)}
                data-region={r.id}
                className={`flex min-h-11 shrink-0 items-center gap-2.5 border px-3 py-2 text-left text-[13px] transition-[border-color,background-color] duration-200 ${on ? 'border-[var(--ink)] bg-[color-mix(in_oklab,var(--ink)_5%,transparent)]' : 'border-[var(--rule)] hover:border-[color-mix(in_oklab,var(--ink)_45%,transparent)]'}`}
              >
                <Swatch option={o} size={14} />
                <span className="whitespace-nowrap">{r.label}</span>
                {changed(r.id) && <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-champagne" aria-label="changed" />}
              </button>
            )
          })}
        </div>

        {/* Options for the selected region */}
        <div id="studio-options" role="tabpanel" aria-labelledby={`tab-${active.id}`}>
          <p className="text-[13px] text-[var(--muted)]">{active.note}</p>
          <p className="label mt-4" id="opts-label">
            {opts.length} {opts.length === 1 ? 'option' : 'options'} for {active.label.toLowerCase()}
          </p>
          <div role="radiogroup" aria-labelledby="opts-label" onKeyDown={optKeys} className="mt-2 divide-y divide-[var(--rule)] border-y border-[var(--rule)]" data-options>
            {opts.map((o) => {
              const on = o.id === cur.id
              const own = o.from.includes(design.base)
              return (
                <button
                  key={o.id}
                  role="radio"
                  aria-checked={on}
                  tabIndex={on ? 0 : -1}
                  onClick={() => actions.setRegion(active.id, o.id)}
                  data-option={o.id}
                  className="flex w-full items-center gap-3 py-2.5 text-left"
                >
                  <Swatch option={o} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px]">
                      {o.name} <span className="text-[var(--muted)]">· {o.finish.toLowerCase()}</span>
                    </span>
                    <span className="block text-[11.5px] text-[var(--muted)]">
                      {own ? `Edition default (${codes(o.from)})` : `As on ${codes(o.from)}`}
                    </span>
                  </span>
                  <span className={`inline-flex h-5 w-5 items-center justify-center ${on ? '' : 'invisible'}`}>
                    <Check size={15} strokeWidth={1.6} />
                  </span>
                </button>
              )
            })}
          </div>
          {opts.length <= 2 && (
            <p className="mt-2 text-[12px] leading-snug text-[var(--muted)]">
              Only {opts.length === 2 ? 'two' : 'one'} {active.noun ?? active.label.toLowerCase()} colours exist across the editions{opts[0].from.length > 1 ? `: ${codes(opts[0].from)} use near-identical off-white tones, offered as one` : ''}.
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button type="button" className="label inline-flex items-center gap-2 disabled:opacity-35" disabled={!changed(active.id)} onClick={() => actions.resetRegion(active.id)}>
              <RotateCcw size={12} strokeWidth={1.6} /> Reset {active.label.toLowerCase()}
            </button>
            <button type="button" className="label inline-flex items-center gap-2 text-left" aria-pressed={highlightOn} onClick={() => setHighlightOn(!highlightOn)}>
              <span className={`inline-block h-3 w-3 border border-current ${highlightOn ? 'bg-current' : ''}`} aria-hidden="true" />
              Highlight part on the shoe
            </button>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="mt-8 border border-[var(--rule)] p-4" data-summary>
        <p className="label flex items-baseline justify-between gap-3">
          <span>Your design</span>
          <span className="label-num text-[var(--muted)]">{info.code}</span>
        </p>
        <p className="mt-2 text-[13px]">{info.custom ? `Custom design. ${info.basis}. Not an official edition.` : `${info.basis}, as the edition. No changes yet.`}</p>
        {info.custom && (
          <ul className="mt-3 space-y-1.5 text-[13px]">
            {info.changes.map(({ region: r, option: o }) => (
              <li key={r.id} className="flex items-center gap-2.5">
                <Swatch option={o} size={12} />
                <span className="text-[var(--muted)]">{r.label}:</span>
                <span>
                  {o.name}, {o.finish.toLowerCase()}
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          <button type="button" className="label inline-flex items-center gap-2 disabled:opacity-35" disabled={!info.custom} onClick={() => actions.resetAll()} data-reset-all>
            <RotateCcw size={12} strokeWidth={1.6} /> Reset all
          </button>
          <button
            type="button"
            className="label link-line disabled:opacity-35"
            disabled={!info.custom}
            onClick={() => {
              actions.save()
              setMsg(`Saved ${info.code} in this browser. Find it under Saved designs.`)
              onSaved?.()
            }}
          >
            Save design
          </button>
        </div>
        <p role="status" className="mt-2 min-h-[1.2em] text-[12px] text-[var(--muted)]">
          {msg}
        </p>
        {/* Below 1024 px: add from here, so the Studio needs no extra sticky bar (desktop keeps the
            panel's button beside the viewer). Same handler and size check as the main button. */}
        {onAdd && (
          <button type="button" onClick={onAdd} className="label mt-2 flex h-12 w-full items-center justify-center bg-[var(--ink)] text-[var(--paper)] lg:hidden" data-studio-add>
            {addLabel}
          </button>
        )}
      </div>

      <details className="mt-6 text-[13px]">
        <summary className="label cursor-pointer">What the Studio can and cannot change</summary>
        <ul className="mt-3 list-disc space-y-1.5 pl-4 text-[var(--muted)]">
          <li>Colour and finish only. The knit texture, shapes and construction stay the same.</li>
          <li>Options come from the six editions; no other colours are offered, so every choice is one the 3D shoe can show correctly.</li>
          <li>Parts that are one piece change together: all four overlay panels, all seven lace segments, all eight eyelets. The tongue always takes the upper’s colour, as on every edition.</li>
          <li>One shoe is shown. Both shoes of a pair are made the same; left and right cannot differ.</li>
          <li>The studio light follows the edition the design is based on.</li>
          <li>Close-up renders below show the base edition; your changes appear in the 3D view.</li>
        </ul>
      </details>
    </section>
  )
}
