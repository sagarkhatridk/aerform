// The product page's 3D viewer: the still render first, the live shoe (ShoeStage, product mode) as
// soon as it is ready, and the still again if 3D is unavailable. One canvas on the page.
//  - Loads straight away unless there is no WebGL or Save-Data is on (?3d=0 forces the still).
//  - Renders only while on screen and the tab is visible.
//  - Controls sit in a strip under the stage, so they never cover the shoe.
//  - Used by the product page and, since Phase 6.3, the Innovation page. autoTurn={false} starts with the
//    slow auto-turn paused (Innovation composes a view per step); frame(shot) turns to a shot and resets
//    drag and zoom. Both are additive: the product page uses neither.
import { lazy, Suspense, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { Minus, Plus, RotateCcw, Pause, Play, Maximize2, Minimize2 } from 'lucide-react'
import Boundary from '../3d/Boundary.jsx'
import { getCapabilities } from '../../hooks/useCapabilities.js'
import { MODELS, DEFAULT_MODEL } from '../../config/models.js'
import { asset, render, renderSet } from '../../utils/format.js'
import { parseKey } from '../../data/customise.js'
import { COLOURWAY_BY_ID } from '../../data/colourways.js'
import { ZOOM_MAX } from '../../three/rig.js'

const ShoeStage = lazy(() => import('../3d/ShoeStage.jsx'))

export default function ProductViewer({ lookKey, highlight, title, custom, autoTurn = true, ref }) {
  const [caps] = useState(() => getCapabilities())
  const [state, setState] = useState(caps.webgl ? 'loading' : 'still') // loading | live | still | error
  const [active, setActive] = useState(true)
  const [view, setView] = useState({ zoom: 1, autoTurn: !caps.reducedMotion })
  const [full, setFull] = useState(false)
  const [home, setHomeShot] = useState('float')
  const box = useRef(null)
  const frame = useRef(null)
  const ctl = useRef(null)
  const base = parseKey(lookKey).base
  const cw = COLOURWAY_BY_ID[base]
  const live = state === 'live'
  const canFull = typeof document !== 'undefined' && !!document.fullscreenEnabled

  // The model downloads alongside the 3D code.
  useEffect(() => {
    if (!caps.webgl) return
    const href = asset(MODELS[DEFAULT_MODEL].url)
    if (document.querySelector(`link[rel="preload"][href="${href}"]`)) return
    document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'preload', as: 'fetch', href, crossOrigin: 'anonymous' }))
  }, [caps])

  // Frames only while visible: on screen and tab in front.
  useEffect(() => {
    const el = box.current
    if (!el || !caps.webgl) return
    let onScreen = true
    const update = () => setActive(onScreen && document.visibilityState === 'visible')
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting
      update()
    })
    io.observe(el)
    document.addEventListener('visibilitychange', update)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [caps])

  // Composition for the stage's shape: the tall framing in portrait boxes (phones).
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect
      setHomeShot(width / height < 0.95 ? 'floatTall' : 'float')
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    if (!ctl.current) return
    ctl.current.setHome(home)
    ctl.current.resetView({ shot: home })
  }, [home])

  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === frame.current)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])

  const onReady = useCallback(
    (c) => {
      ctl.current = c
      c.setHome(home)
      c.setShot(home, { duration: 0 })
      if (!autoTurn) c.setAutoTurn(false)
      c.subscribe((s) => setView({ zoom: s.zoom, autoTurn: s.autoTurn }))
      window.__aerformProduct = { ctl: c, stats: c.stats } // read by the QA scripts
      setState('live')
    },
    [home, autoTurn],
  )
  const onError = useCallback((err) => {
    console.warn('[aerform] live 3D unavailable, showing the still render.', err)
    setState('error')
  }, [])

  // For the page: camera moves (details, Studio regions) and the bag thumbnail.
  useImperativeHandle(
    ref,
    () => ({
      live: () => state === 'live' && !!ctl.current,
      showShot(shot) {
        if (!ctl.current) return false
        if (shot) ctl.current.setShot(shot)
        else ctl.current.resetView()
        return true
      },
      // Turn to a shot (null: the viewer's own home framing), resetting drag and zoom. Instant with reduced motion.
      frame(shot) {
        if (!ctl.current) return false
        ctl.current.resetView(shot ? { shot } : undefined)
        return true
      },
      snapshot: () => (state === 'live' ? ctl.current?.snapshot?.() ?? null : null),
      focus: () => box.current?.querySelector('[tabindex="0"]')?.focus({ preventScroll: true }),
      element: () => frame.current,
    }),
    [state],
  )

  const zoom = (d) => ctl.current?.setZoom(view.zoom + d)
  const toggleFull = () => (full ? document.exitFullscreen() : frame.current.requestFullscreen().catch(() => {}))

  return (
    <div ref={frame} className={`flex h-full flex-col ${full ? 'bg-[var(--bg)]' : ''}`}>
      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden" data-viewer-state={state}>
        {/* Still: shown first, kept as the fallback. */}
        <img
          src={render(base, 'float')}
          srcSet={renderSet(base, 'float')}
          sizes="(min-width: 1024px) 64vw, 100vw"
          alt={live ? '' : `${title}, studio render`}
          aria-hidden={live}
          className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${live ? 'opacity-0' : 'opacity-100'}`}
          fetchPriority="high"
          draggable={false}
        />
        {caps.webgl && state !== 'error' && (
          <div className={`absolute inset-0 transition-opacity duration-500 ${live ? 'opacity-100' : 'opacity-0'}`}>
            <Boundary onError={onError}>
              <Suspense fallback={null}>
                <ShoeStage
                  mode="product"
                  colourway={lookKey}
                  highlight={highlight}
                  active={active}
                  interactive={live}
                  instantColour={!live}
                  reducedMotion={caps.reducedMotion}
                  coarse={caps.coarse}
                  label={title}
                  controllerRef={ctl}
                  onReady={onReady}
                  onError={onError}
                />
              </Suspense>
            </Boundary>
          </div>
        )}
        <p role="status" className="label pointer-events-none absolute left-0 top-3 text-[var(--muted)]">
          {state === 'loading' && 'Loading 3D view…'}
          {state === 'error' && '3D view unavailable. Showing the studio render.'}
          {state === 'still' && 'Studio render'}
        </p>
        {!live && custom && (
          <p className="label pointer-events-none absolute bottom-2 left-0 text-[var(--muted)]">Render shows {cw.code}. Your changes appear in the 3D view.</p>
        )}
      </div>

      {/* Controls: under the stage, never over the shoe. */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-t border-[var(--rule)]" aria-label="3D view controls" role="toolbar">
        <p className="label hidden text-[var(--muted)] sm:block">{live ? (caps.coarse ? 'Drag to turn · pinch to zoom' : 'Drag to turn') : ''}</p>
        <p className="label text-[var(--muted)] sm:hidden">{live ? 'Drag · pinch' : ''}</p>
        <div className="flex items-center">
          <Ctl label="Zoom out" disabled={!live || view.zoom <= 1.001} onClick={() => zoom(-0.3)}>
            <Minus size={15} strokeWidth={1.5} />
          </Ctl>
          <Ctl label="Zoom in" disabled={!live || view.zoom >= ZOOM_MAX - 0.001} onClick={() => zoom(0.3)}>
            <Plus size={15} strokeWidth={1.5} />
          </Ctl>
          <Ctl label="Reset view" disabled={!live} onClick={() => ctl.current?.resetView()}>
            <RotateCcw size={15} strokeWidth={1.5} />
          </Ctl>
          {!caps.reducedMotion && (
            <Ctl label={view.autoTurn ? 'Pause auto-turn' : 'Resume auto-turn'} disabled={!live} onClick={() => ctl.current?.setAutoTurn(!view.autoTurn)}>
              {view.autoTurn ? <Pause size={15} strokeWidth={1.5} /> : <Play size={15} strokeWidth={1.5} />}
            </Ctl>
          )}
          {canFull && (
            <Ctl label={full ? 'Exit full screen' : 'Full screen'} onClick={toggleFull}>
              {full ? <Minimize2 size={15} strokeWidth={1.5} /> : <Maximize2 size={15} strokeWidth={1.5} />}
            </Ctl>
          )}
        </div>
      </div>
    </div>
  )
}

function Ctl({ label, children, disabled, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-11 w-11 items-center justify-center transition-opacity hover:opacity-100 disabled:opacity-25 [&:not(:disabled)]:opacity-75"
    >
      {children}
    </button>
  )
}
