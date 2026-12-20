// Showcase sequences: declarative keyframes, evaluated as a pure function of time.
// The same time always gives the same frame, so a sequence can be played live, seeked or captured
// frame by frame (there is no recorder here: capture is done externally, e.g. scripts/capture-showcase.mjs).
//
// Track key: { at, dur = 0, v | shot | cw, ease = 'power2.inOut' }.
// A key animates from the previous key's value to its own value over [at, at + dur].
import gsap from 'gsap'
import { COLOURWAYS } from '../data/colourways.js'

const TAU = Math.PI * 2

/** Base framing for each output format. */
export const FORMATS = {
  desktop: { shot: 'float', wide: 'floatWide', aspect: 16 / 9, width: 1920, height: 1080 },
  vertical: { shot: 'floatTall', wide: 'floatTallWide', aspect: 9 / 16, width: 1080, height: 1920 },
}

const ids = COLOURWAYS.map((c) => c.id)

export const SEQUENCES = {
  reveal: (f, cw = 'chalk') => ({
    duration: 6,
    shot: [{ at: 0, shot: f.shot }],
    cw: [{ at: 0, cw }],
    light: [{ at: 0, v: 0.12 }, { at: 0.2, dur: 1.8, v: 1, ease: 'power2.out' }],
    revealYaw: [{ at: 0, v: -1.1 }, { at: 0.3, dur: 2.6, v: 0, ease: 'expo.out' }],
    lift: [{ at: 0, v: -0.06 }, { at: 0.2, dur: 2.4, v: 0, ease: 'power3.out' }],
    idle: [{ at: 0, v: 1 }],
  }),
  turntable: (f, cw = 'chalk') => ({
    duration: 8,
    shot: [{ at: 0, shot: f.wide }],
    cw: [{ at: 0, cw }],
    turntable: [{ at: 0, v: 0 }, { at: 0, dur: 8, v: TAU, ease: 'none' }],
    idle: [{ at: 0, v: 0 }],
  }),
  // Every edition in turn, 1.7 s each, starting from `cw`.
  colourways: (f, cw = 'chalk') => {
    const order = [...ids.slice(ids.indexOf(cw)), ...ids.slice(0, ids.indexOf(cw))]
    const step = 1.7
    return {
      duration: order.length * step + 0.6,
      shot: [{ at: 0, shot: f.shot }],
      cw: order.map((id, i) => (i === 0 ? { at: 0, cw: id } : { at: i * step, dur: 1.1, cw: id })),
      idle: [{ at: 0, v: 1 }],
    }
  },
  // Camera moves between the real detail shots of the model.
  details: (f, cw = 'chalk') => ({
    duration: 12,
    shot: [
      { at: 0, shot: f.shot },
      { at: 1.2, dur: 1.6, shot: 'side' },
      { at: 3.8, dur: 1.6, shot: 'heelMacro' },
      { at: 6.4, dur: 1.6, shot: 'laceMacro' },
      { at: 9.0, dur: 1.6, shot: f.shot },
    ],
    cw: [{ at: 0, cw }],
    idle: [{ at: 0, v: 0.5 }],
  }),
}

const easeCache = {}
const easeOf = (name = 'power2.inOut') => (easeCache[name] ??= gsap.parseEase(name))

/** Evaluate a track at time t. `mix(a, b, k)` interpolates values; `key` picks a key's value. */
function track(keys, t, key, mix) {
  if (!keys?.length) return undefined
  let value = key(keys[0])
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i]
    const dur = k.dur ?? 0
    if (t >= k.at + dur) {
      value = key(k)
      continue
    }
    if (t > k.at) value = mix(value, key(k), easeOf(k.ease)((t - k.at) / dur))
    break
  }
  return value
}

const num = (keys, t) => track(keys, t, (k) => k.v, (a, b, e) => a + (b - a) * e)

/**
 * Sample a sequence at time t.
 * Returns plain values: { shotA, shotB, shotK, cwA, cwB, cwP, light, revealYaw, lift, turntable, idle }.
 */
export function sample(seq, t) {
  const shot = track(seq.shot, t, (k) => ({ a: k.shot, b: k.shot, k: 1 }), (a, b, e) => ({ a: a.b, b: b.b, k: e }))
  const cw = track(seq.cw, t, (k) => ({ a: k.cw, b: k.cw, p: 1 }), (a, b, e) => ({ a: a.b, b: b.b, p: e }))
  return {
    shotA: shot.a,
    shotB: shot.b,
    shotK: shot.k,
    cwA: cw.a,
    cwB: cw.b,
    cwP: cw.p,
    light: num(seq.light, t) ?? 1,
    revealYaw: num(seq.revealYaw, t) ?? 0,
    lift: num(seq.lift, t) ?? 0,
    turntable: num(seq.turntable, t) ?? 0,
    idle: num(seq.idle, t) ?? 1,
  }
}
