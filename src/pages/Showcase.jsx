// /showcase: a clean, repeatable stage for capturing the reel and promotional footage.
// Not linked from the site and outside the site layout. It does not record anything itself:
// it gives a screen recorder (or scripts/capture-showcase.mjs) a deterministic scene to capture.
//
// URL parameters
//   format=desktop|vertical   16:9 or 9:16 frame (letterboxed to fit the window)
//   cw=<colourway id>         starting edition (default chalk)
//   seq=reveal|turntable|colourways|details   sequence to load
//   autoplay=1                play the sequence on load (otherwise it waits at t = 0)
//   loop=1                    loop playback
//   ui=clean|brand            clean: shoe and studio only; brand: wordmark and edition caption
//   controls=1                operator panel (never part of the frame)
//   capture=1                 manual clock: frames render only via window.__aerform.renderFrame(t)
//   matte=1                   flat green background, for the automated framing check only
//
// window.__aerform: ready, state(), load(seq, {format, cw}), play({from, loop}), pause(), seek(t),
//   renderFrame(t), setColourway(id), setColourwayNow(id), setShot(name, {duration}), reset(), setCapture(on)
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { COLOURWAYS, COLOURWAY_BY_ID, DEFAULT_COLOURWAY } from '../data/colourways.js'
import { SHOTS } from '../three/shots.js'
import { blendSweep } from '../three/sweep.js'
import { SEQUENCES, FORMATS } from '../showcase/sequences.js'
import { hasWebGL } from '../hooks/useCapabilities.js'
import Logo from '../components/ui/Logo.jsx'
import { BRAND } from '../config/brand.js'

const ShoeStage = lazy(() => import('../components/3d/ShoeStage.jsx'))

export default function Showcase() {
  const [q] = useSearchParams()
  const format = FORMATS[q.get('format')] ? q.get('format') : 'desktop'
  const startCw = COLOURWAY_BY_ID[q.get('cw')] ? q.get('cw') : DEFAULT_COLOURWAY
  const seqName = SEQUENCES[q.get('seq')] ? q.get('seq') : 'reveal'
  const ui = q.get('ui') === 'brand' ? 'brand' : 'clean'
  const controls = q.get('controls') === '1'
  const matte = q.get('matte') === '1' // framing check: flat green background (scripts/check-framing.mjs)
  const F = FORMATS[format]

  const frame = useRef(null)
  const ctl = useRef(null)
  const [state, setState] = useState(null)
  const [webgl] = useState(() => hasWebGL())

  const onEnvBlend = useCallback((a, b, p) => {
    const s = blendSweep(a, b, p)
    frame.current?.style.setProperty('--bg', s.bg)
    frame.current?.style.setProperty('--sweep', s.sweep)
    frame.current?.setAttribute('data-tone', s.tone)
  }, [])

  const onReady = useCallback(
    (c) => {
      ctl.current = c
      c.subscribe(setState)
      c.load(seqName, { format, cw: startCw })
      if (q.get('capture') === '1') c.setCapture(true)
      else if (q.get('autoplay') === '1') c.play({ loop: q.get('loop') === '1' })
      window.__aerform = { ...c, ready: true }
      setState(c.state())
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  )

  useEffect(() => {
    document.title = 'AERFORM | Showcase'
    return () => {
      delete window.__aerform
    }
  }, [])

  const env = COLOURWAY_BY_ID[startCw].env
  // The caption changes edition halfway through the colour wipe, with the shoe and the studio.
  const shown = COLOURWAY_BY_ID[state && state.progress < 0.5 ? state.from : (state?.colourway ?? startCw)]

  return (
    <div className="fixed inset-0 grid place-items-center bg-[#0b0c0d]">
      <div
        ref={frame}
        data-tone={env.tone}
        data-driven=""
        className={`${matte ? '' : 'studio-sweep'} relative overflow-hidden text-[var(--ink)] [container-type:inline-size]`}
        style={{
          aspectRatio: `${F.width} / ${F.height}`,
          width: `min(100vw, calc(100vh * ${F.width / F.height}))`,
          '--bg': env.bg,
          '--sweep': env.sweep,
          '--sweep-x': '50%',
          '--sweep-y': format === 'vertical' ? '40%' : '48%',
          ...(matte ? { background: '#00ff00' } : {}),
        }}
      >
        {webgl ? (
          <Suspense fallback={null}>
            <ShoeStage
              colourway={startCw}
              shot={F.shot}
              mode="showcase"
              interactive={false}
              onReady={onReady}
              onEnvBlend={onEnvBlend}
              label="AERFORM 01 showcase"
            />
          </Suspense>
        ) : (
          <p className="label absolute inset-0 grid place-items-center">WebGL is not available in this browser.</p>
        )}

        {ui === 'brand' && format === 'vertical' && (
          // 9:16: wordmark top-left; caption under the shoe, clear of the bottom ~20% and the right
          // edge, where Instagram's own interface sits. Sizes in container units scale with the frame.
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-[7%] top-[5.5%]">
              <Logo size="3.4cqw" />
            </div>
            <div className="absolute left-[7%] right-[20%] top-[66.5%]">
              <p className="label-num text-[var(--muted)]" style={{ fontSize: '2.3cqw', letterSpacing: '0.18em' }}>
                {shown.code} · AERFORM 01
              </p>
              <p className="mt-[1.6cqw] font-display font-medium uppercase leading-[0.92] tracking-[-0.02em]" style={{ fontSize: '9cqw' }}>
                {shown.name}
              </p>
              <span className="mt-[3.4cqw] block h-px w-[14cqw] bg-[var(--rule)]" />
              <p className="mt-[3cqw] uppercase text-[var(--muted)]" style={{ fontSize: '2.3cqw', letterSpacing: '0.22em' }}>
                {BRAND.tagline}
              </p>
            </div>
          </div>
        )}
        {ui === 'brand' && format !== 'vertical' && (
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-[5%]">
            <Logo />
            <div className="flex items-end justify-between gap-6">
              <p className="label">
                <span className="label-num mr-3">{shown.code}</span>
                AERFORM 01 — {shown.name}
              </p>
              <p className="label text-[var(--muted)]">{BRAND.tagline}</p>
            </div>
          </div>
        )}
      </div>

      {controls && state && <Panel ctl={ctl.current} state={state} format={format} />}
    </div>
  )
}

function Panel({ ctl, state, format }) {
  const btn = 'border border-white/20 px-2 py-1 hover:bg-white/10 aria-pressed:bg-white aria-pressed:text-black'
  return (
    <div className="label fixed bottom-3 left-3 z-50 flex max-w-[calc(100vw-24px)] flex-wrap items-center gap-2 bg-black/80 p-3 text-white">
      {Object.keys(SEQUENCES).map((s) => (
        <button key={s} className={btn} aria-pressed={state.sequence === s} onClick={() => ctl.load(s, { format, cw: state.colourway })}>
          {s}
        </button>
      ))}
      <span className="mx-1 opacity-40">|</span>
      <button className={btn} onClick={() => (state.playing ? ctl.pause() : ctl.play({ from: state.time >= state.duration ? 0 : state.time }))}>
        {state.playing ? 'Pause' : 'Play'}
      </button>
      <input
        type="range"
        min={0}
        max={state.duration}
        step={1 / 60}
        value={state.time}
        onChange={(e) => {
          ctl.pause()
          ctl.seek(+e.target.value)
        }}
        className="w-40"
        aria-label="Sequence time"
      />
      <span className="label-num w-24">
        {state.time.toFixed(2)} / {state.duration.toFixed(1)} s
      </span>
      <span className="mx-1 opacity-40">|</span>
      {COLOURWAYS.map((c) => (
        <button key={c.id} title={c.name} aria-label={c.name} aria-pressed={state.colourway === c.id} className="h-5 w-5 border border-white/30" style={{ background: c.parts.upper.color }} onClick={() => ctl.setColourway(c.id)} />
      ))}
      <span className="mx-1 opacity-40">|</span>
      {['float', 'floatTall', 'side', 'heel', 'heelMacro', 'laceMacro', 'soleMacro'].filter((s) => SHOTS[s]).map((s) => (
        <button key={s} className={btn} onClick={() => ctl.setShot(s)}>
          {s}
        </button>
      ))}
    </div>
  )
}
