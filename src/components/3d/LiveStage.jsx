// Decides between the still render and the live 3D shoe, and hands over from one to the other.
//
//  - The still is always shown first and plays the opening reveal. It stays fully visible until the
//    live scene is genuinely ready: model decoded, textures uploaded, shaders compiled and two frames
//    drawn (ShoeStage's warm-up), and the still's own entrance animation has finished.
//  - The live scene holds the still's exact composed pose, lighting and contact shadow (the still is
//    rendered by the same code), and the two are swapped in a single frame. A crossfade is avoided on
//    purpose: two identical semi-transparent layers (the shadow, anti-aliased edges) darken while they
//    overlap. Measured with scripts/qa-handover.mjs.
//  - No WebGL, Save-Data, a WebGL error, or ?3d=0: the still only. Nothing 3D is downloaded.
//  - Large screen with a fine pointer: the 3D starts loading at once. Phones and tablets: on the first
//    touch of the hero, or once the page has been idle for a moment. Paused whenever off-screen.
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import Boundary from './Boundary.jsx'
import { getCapabilities } from '../../hooks/useCapabilities.js'
import { COLOURWAYS, COLOURWAY_BY_ID } from '../../data/colourways.js'
import { asset, render } from '../../utils/format.js'
import { MODELS, DEFAULT_MODEL } from '../../config/models.js'

const ShoeStage = lazy(() => import('./ShoeStage.jsx'))
const IDLE_LOAD = 2500 // ms after the load event on touch devices
const POSTER_IN = 1600 // ms: the still's entrance animation

export default function LiveStage({ colourway, onEnvBlend, onLive, hostRef }) {
  const [caps] = useState(() => (typeof window === 'undefined' ? null : getCapabilities()))
  const [load, setLoad] = useState(() => !!(caps?.webgl && caps.eager))
  const [ready, setReady] = useState(false) // live scene warmed up and drawing
  const [settled, setSettled] = useState(() => !!caps?.reducedMotion) // still's entrance finished
  const [failed, setFailed] = useState(false)
  const [active, setActive] = useState(true)
  const wrap = useRef(null)
  const ctl = useRef(null)
  const mountT = useRef(typeof performance !== 'undefined' ? performance.now() : 0)
  const live = ready && settled && !failed

  // The still's entrance (CSS) must finish before the hand-over, or the live shoe would jump.
  useEffect(() => {
    if (settled) return
    const id = setTimeout(() => setSettled(true), POSTER_IN + 50)
    return () => clearTimeout(id)
  }, [settled])

  // Deferred load on touch / small screens: first touch of the hero, or idle after load.
  useEffect(() => {
    if (!caps?.webgl || load) return
    const host = hostRef?.current ?? wrap.current
    let idleId = 0
    let timer = 0
    const go = () => setLoad(true)
    const onLoad = () => {
      timer = setTimeout(() => {
        idleId = window.requestIdleCallback ? requestIdleCallback(go, { timeout: 2000 }) : setTimeout(go, 0)
      }, IDLE_LOAD)
    }
    host?.addEventListener('pointerdown', go, { once: true, passive: true })
    if (document.readyState === 'complete') onLoad()
    else window.addEventListener('load', onLoad, { once: true })
    return () => {
      host?.removeEventListener('pointerdown', go)
      window.removeEventListener('load', onLoad)
      clearTimeout(timer)
      if (window.cancelIdleCallback && idleId) cancelIdleCallback(idleId)
    }
  }, [caps, load, hostRef])

  // Fetch the model in parallel with the 3D code (otherwise it waits for the chunk to download and parse).
  useEffect(() => {
    if (!load) return
    const href = asset(MODELS[DEFAULT_MODEL].url)
    if (document.querySelector(`link[rel="preload"][href="${href}"]`)) return
    const l = Object.assign(document.createElement('link'), { rel: 'preload', as: 'fetch', href, crossOrigin: 'anonymous' })
    document.head.appendChild(l)
  }, [load])

  // Only render frames while the stage is on screen.
  useEffect(() => {
    const el = wrap.current
    if (!el || !load) return
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    return () => io.disconnect()
  }, [load])

  const onReady = useCallback((controller) => {
    ctl.current = controller
    const waited = performance.now() - mountT.current
    controller.hold() // the still's pose, until the swap
    window.__aerformHero = { readyAt: waited, stats: controller.stats, takeOver: controller.takeOver } // read by the QA scripts
    setReady(true)
  }, [])

  // Hand-over: the live shoe starts at the still's exact pose, then idle and cursor motion ease in.
  useEffect(() => {
    if (!live) return
    ctl.current?.takeOver()
    if (window.__aerformHero) window.__aerformHero.liveAt = performance.now() - mountT.current
    onLive?.(true)
  }, [live, onLive])

  const onError = useCallback(
    (err) => {
      console.warn('[aerform] live 3D unavailable, showing the still render.', err)
      setFailed(true)
      setLoad(false)
      onLive?.(false)
    },
    [onLive],
  )

  const cw = COLOURWAY_BY_ID[colourway]

  return (
    <div ref={wrap} className="absolute inset-0">
      {/* The still: the opening reveal, the fallback, and the frame the live scene fades in over. */}
      <div aria-hidden={live} className={`absolute inset-0 ${live ? 'invisible' : ''}`}>
        <div className="absolute inset-0 animate-[poster-in_1.6s_var(--ease-out-expo)_both]">
          {COLOURWAYS.map((c) =>
            c.id === colourway || c.id === 'chalk' ? (
              <img
                key={c.id}
                src={render(c.id, 'float')}
                alt={c.id === colourway ? `AERFORM 01 in ${cw.name}, floating in the studio` : ''}
                className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-1000 ${c.id === colourway ? 'opacity-100' : 'opacity-0'}`}
                fetchPriority={c.id === 'chalk' ? 'high' : 'auto'}
                draggable={false}
              />
            ) : null,
          )}
        </div>
      </div>

      {load && !failed && (
        <div className="absolute inset-0" style={{ opacity: live ? 1 : 0 }}>
          <Boundary onError={onError}>
            <Suspense fallback={null}>
              <ShoeStage
                colourway={colourway}
                active={active}
                reducedMotion={!!caps?.reducedMotion}
                coarse={!!caps?.coarse}
                interactive={live}
                instantColour={!live}
                label={`AERFORM 01 in ${cw.name}`}
                onReady={onReady}
                onError={onError}
                onEnvBlend={onEnvBlend}
              />
            </Suspense>
          </Boundary>
        </div>
      )}
      <style>{`@keyframes poster-in{from{opacity:0;transform:translate3d(-3%,2%,0) rotate(-2deg)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){@keyframes poster-in{from{opacity:0}to{opacity:1}}}`}</style>
    </div>
  )
}
