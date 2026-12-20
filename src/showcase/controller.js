// One controller per live shoe scene. The hero uses its interactive half (colourway transitions,
// reveal, shots); the /showcase route also uses the sequence half (play, seek, capture).
// GSAP animates site transitions; showcase sequences are pure functions of time (sequences.js).
import gsap from 'gsap'
import { SHOTS, SHOT_ASPECT } from '../three/shots.js'
import { SEQUENCES, FORMATS, sample } from './sequences.js'
import { ZOOM_MAX } from '../three/rig.js'

export function createController({ rig, look, applyBlend, resolve, shotValues, reducedMotion, invalidate, advance, setCapture, stats }) {
  const tweens = new Set()
  const track = (tw) => {
    for (const old of tweens) if (!old.isActive()) tweens.delete(old)
    tweens.add(tw)
    return tw
  }
  const cache = {}
  const res = (id) => (cache[id] ??= resolve(id))
  let pending = null
  const listeners = new Set()
  const emit = () => listeners.forEach((f) => f(api.state()))

  // ---------- colourway ----------
  function setColourway(id, { duration } = {}) {
    if (look.tween) {
      // A transition is running: finish it quickly, then go to the latest choice.
      pending = id
      look.tween.timeScale(3)
      return
    }
    if (id === look.idB) return
    const r = res(id)
    look.idA = look.idB
    look.A = look.B
    look.sA = look.sB
    look.idB = id
    look.B = r.look
    look.sB = r.studio
    look.p = 0
    applyBlend()
    emit()
    look.tween = track(
      gsap.to(look, {
        p: 1,
        duration: duration ?? (reducedMotion ? 0.35 : 1.1),
        ease: reducedMotion ? 'none' : 'power2.inOut',
        onUpdate: applyBlend,
        onComplete: () => {
          look.tween = null
          if (pending && pending !== look.idB) {
            const next = pending
            pending = null
            setColourway(next)
          } else pending = null
        },
      }),
    )
  }

  function setColourwayNow(id) {
    look.tween?.kill()
    look.tween = null
    pending = null
    const r = res(id)
    look.idA = look.idB = id
    look.A = look.B = r.look
    look.sA = look.sB = r.studio
    look.p = 1
    applyBlend()
  }

  // ---------- camera ----------
  function setShot(name, { duration = 1.2, ease = 'power3.inOut' } = {}) {
    const v = shotValues(name)
    rig.ref = SHOTS[name].ref ?? SHOT_ASPECT
    if (!duration) {
      Object.assign(rig.cam, v.cam)
      Object.assign(rig.pose, v.pose)
      invalidate()
      return
    }
    track(gsap.to(rig.cam, { ...v.cam, duration, ease, onUpdate: invalidate }))
    track(gsap.to(rig.pose, { ...v.pose, duration, ease }))
  }

  // ---------- product viewer: zoom, view reset, auto-turn ----------
  function setZoom(z, { duration = 0.35 } = {}) {
    const v = Math.max(1, Math.min(ZOOM_MAX, z))
    gsap.killTweensOf(rig, 'zoom')
    rig.lastInput = rig.t
    rig.zoomTarget = v
    if (!duration || reducedMotion) {
      rig.zoom = v
      invalidate()
    } else track(gsap.to(rig, { zoom: v, duration, ease: 'power2.out', onUpdate: invalidate }))
    emit()
  }
  /** The product viewer's composed view: its home shot, facing front (nearest full turn), no zoom. */
  function resetView({ shot = rig.home ?? 'float' } = {}) {
    const d = reducedMotion ? 0 : 0.9
    gsap.killTweensOf(rig, 'dragYaw,dragPitch,zoom')
    rig.vel = 0
    rig.lastInput = rig.t
    const yaw = Math.round(rig.dragYaw / (Math.PI * 2)) * Math.PI * 2
    rig.zoomTarget = 1
    if (d) track(gsap.to(rig, { dragYaw: yaw, dragPitch: 0, zoom: 1, duration: d, ease: 'power3.inOut', onUpdate: invalidate }))
    else Object.assign(rig, { dragYaw: yaw, dragPitch: 0, zoom: 1 })
    setShot(shot, { duration: d })
    emit()
  }
  /** The shot resetView() returns to (the viewer picks it from its own aspect ratio). */
  function setHome(name) {
    rig.home = name
  }
  function setAutoTurn(on) {
    rig.autoTurn = on && !reducedMotion ? 1 : 0
    rig.lastInput = rig.t
    invalidate()
    emit()
  }

  /** Back to the composed pose: no drag, no reveal offsets, clock at 0 (idle terms are 0 there). */
  function reset() {
    Object.assign(rig, { t: 0, dragYaw: 0, dragPitch: 0, vel: 0, cx: 0, cy: 0, tcx: 0, tcy: 0, revealYaw: 0, lift: 0, turntable: 0, light: 1, lastInput: -1e9 })
    invalidate()
  }

  // ---------- hand-over from the still (hero) ----------
  /** Start at the still's exact pose (composed pose, full light, no idle or cursor offset), then
   *  let idle and cursor motion ease in once the canvas has faded in over the still. */
  function hold() {
    reset()
    rig.idle = 0
    rig.cursor = 0
  }
  function takeOver({ delay = 0.3 } = {}) {
    killTweens()
    reset()
    rig.idle = 0
    rig.cursor = 0
    if (reducedMotion) return
    track(gsap.to(rig, { idle: 1, cursor: 1, duration: 2.4, delay, ease: 'power1.inOut' }))
  }

  // ---------- opening reveal (hero) ----------
  function reveal() {
    reset()
    if (reducedMotion) return Promise.resolve()
    rig.light = 0.15
    rig.revealYaw = -1.1
    rig.lift = -0.06
    return new Promise((done) => {
      const tl = gsap.timeline({ onComplete: done })
      tl.to(rig, { light: 1, duration: 1.6, ease: 'power2.out' }, 0)
        .to(rig, { revealYaw: 0, duration: 2.4, ease: 'expo.out' }, 0.1)
        .to(rig, { lift: 0, duration: 2.2, ease: 'power3.out' }, 0)
      track(tl)
    })
  }

  // ---------- sequences (showcase) ----------
  let seq = null
  let seqName = null
  let format = 'desktop'
  let seqT = 0
  let playing = false
  let tickerFn = null
  let capture = false

  function load(name, { format: f = format, cw = look.idB } = {}) {
    if (!SEQUENCES[name]) throw new Error(`Unknown sequence "${name}". Available: ${Object.keys(SEQUENCES).join(', ')}`)
    format = FORMATS[f] ? f : 'desktop'
    seqName = name
    seq = SEQUENCES[name](FORMATS[format], cw)
    killTweens()
    reset()
    seek(0)
    return seq.duration
  }

  /** Apply the sequence's state at time t (seconds). Deterministic. */
  function seek(t) {
    if (!seq) return
    seqT = Math.max(0, Math.min(seq.duration, t))
    const s = sample(seq, seqT)
    const a = shotValues(s.shotA)
    const b = shotValues(s.shotB)
    for (const k in a.cam) rig.cam[k] = a.cam[k] + (b.cam[k] - a.cam[k]) * s.shotK
    for (const k in a.pose) rig.pose[k] = a.pose[k] + (b.pose[k] - a.pose[k]) * s.shotK
    const ra = SHOTS[s.shotA].ref ?? SHOT_ASPECT
    const rb = SHOTS[s.shotB].ref ?? SHOT_ASPECT
    rig.ref = ra + (rb - ra) * s.shotK
    Object.assign(rig, { t: seqT, light: s.light, revealYaw: s.revealYaw, lift: s.lift, turntable: s.turntable, idle: s.idle })
    Object.assign(rig, { dragYaw: 0, dragPitch: 0, vel: 0, cx: 0, cy: 0, tcx: 0, tcy: 0 })
    look.tween?.kill()
    look.tween = null
    const A = res(s.cwA)
    const B = res(s.cwB)
    Object.assign(look, { idA: s.cwA, idB: s.cwB, A: A.look, B: B.look, sA: A.studio, sB: B.studio, p: s.cwP })
    applyBlend()
    emit()
  }

  function play({ from = 0, loop = false } = {}) {
    if (!seq) return
    pause()
    rig.manualClock = true
    playing = true
    const start = gsap.ticker.time - from
    tickerFn = () => {
      let t = gsap.ticker.time - start
      if (t >= seq.duration) {
        if (loop) t %= seq.duration
        else {
          seek(seq.duration)
          pause()
          return
        }
      }
      seek(t)
    }
    gsap.ticker.add(tickerFn)
    emit()
  }

  function pause() {
    if (tickerFn) gsap.ticker.remove(tickerFn)
    tickerFn = null
    playing = false
    if (!capture) rig.manualClock = false
    emit()
  }

  /** Capture mode: the scene only renders when renderFrame() is called (no real-time clock). */
  function setCaptureMode(on) {
    capture = !!on
    rig.manualClock = capture || playing
    if (capture) pause()
    setCapture(capture)
  }

  /** Seek and render one frame synchronously; the canvas then holds exactly the frame for time t. */
  function renderFrame(t) {
    seek(t)
    advance(seqT) // frameloop 'never': the timestamp (seconds) is the sequence time
    return seqT
  }

  function killTweens() {
    tweens.forEach((tw) => tw.kill())
    tweens.clear()
    look.tween = null
    pending = null
  }

  const api = {
    setColourway,
    setColourwayNow,
    setShot,
    setZoom,
    resetView,
    setHome,
    setAutoTurn,
    reset,
    reveal,
    takeOver,
    hold,
    load,
    seek,
    play,
    pause,
    renderFrame,
    setCapture: setCaptureMode,
    stats,
    state: () => ({
      colourway: look.idB,
      from: look.idA,
      progress: look.p,
      sequence: seqName,
      format,
      time: seqT,
      duration: seq?.duration ?? 0,
      playing,
      capture,
      zoom: rig.zoomTarget ?? rig.zoom,
      autoTurn: !!rig.autoTurn,
    }),
    /** Direct input (pinch, wheel) changed the view: tell subscribers. */
    notify: () => emit(),
    subscribe(f) {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    dispose() {
      pause()
      killTweens()
      listeners.clear()
    },
  }
  return api
}
