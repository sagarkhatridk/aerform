// The shoe's motion state, framework-agnostic and deterministic in time `t`.
// Idle float, cursor parallax, drag with inertia and the reveal all add up here; GSAP timelines
// animate the plain numeric fields (light, revealYaw, lift, turntable, cam, pose).
import { SHOTS } from './shots.js'

const TAU = Math.PI * 2
export const ZOOM_MAX = 1.9

export function createRig({ shot = 'float', reducedMotion = false, product = false } = {}) {
  const s = SHOTS[shot]
  return {
    t: 0,
    // Product viewer: the shoe stays where the visitor turned it (no return to rest), can be zoomed,
    // and turns slowly by itself after a pause (never with reduced motion).
    rest: !product,
    zoom: 1, // camera distance divisor, 1..ZOOM_MAX
    autoTurn: product && !reducedMotion ? 1 : 0, // 0 = off; toggled by the viewer's pause control
    autoAfter: 6, // seconds without input before the auto-turn starts
    autoSpeed: 0, // current auto-turn speed (eases in and out)
    manualClock: false, // showcase capture sets t itself
    light: 1, // studio light level 0..1
    revealYaw: 0,
    lift: 0,
    turntable: 0,
    idle: reducedMotion ? 0 : 1,
    cursor: reducedMotion ? 0 : 1,
    // pointer
    tcx: 0,
    tcy: 0,
    cx: 0,
    cy: 0,
    // drag
    dragging: false,
    dragYaw: 0,
    dragPitch: 0,
    vel: 0,
    lastInput: -1e9,
    // camera and pose (tweened between shots)
    cam: { px: s.pos[0], py: s.pos[1], pz: s.pos[2], lx: s.look[0], ly: s.look[1], lz: s.look[2], fov: s.fov },
    pose: { x: s.pose?.[0] ?? 0, y: s.pose?.[1] ?? 0, z: s.pose?.[2] ?? 0 },
  }
}

export function shotValues(name) {
  const s = SHOTS[name]
  return {
    cam: { px: s.pos[0], py: s.pos[1], pz: s.pos[2], lx: s.look[0], ly: s.look[1], lz: s.look[2], fov: s.fov },
    pose: { x: s.pose?.[0] ?? 0, y: s.pose?.[1] ?? 0, z: s.pose?.[2] ?? 0 },
  }
}

const damp = (k, dt) => 1 - Math.exp(-k * dt)

/** Advance the interactive parts (inertia, return-to-rest, cursor smoothing). */
export function stepRig(r, dt) {
  if (!r.manualClock) r.t += dt
  if (!r.dragging) {
    r.dragYaw += r.vel * dt
    r.vel *= Math.exp(-3.2 * dt)
    // Product viewer auto-turn: eases in after a pause, stops at once on input.
    const want = r.autoTurn && r.t - r.lastInput > r.autoAfter ? 0.28 : 0
    r.autoSpeed += (want - r.autoSpeed) * damp(want ? 0.8 : 8, dt)
    if (r.autoSpeed > 1e-4) r.dragYaw += r.autoSpeed * dt
    if (r.rest && r.t - r.lastInput > 2.8) {
      // After a pause, ease back to the composed pose (nearest full turn, so it never spins back).
      const rest = Math.round(r.dragYaw / TAU) * TAU
      r.dragYaw += (rest - r.dragYaw) * damp(1.4, dt)
      r.dragPitch += (0 - r.dragPitch) * damp(1.8, dt)
    }
  }
  r.cx += (r.tcx * r.cursor - r.cx) * damp(3.5, dt)
  r.cy += (r.tcy * r.cursor - r.cy) * damp(3.5, dt)
}

/** The shoe transform at the rig's current time. Idle terms are 0 at t = 0, so t = 0 is the composed pose. */
export function shoeTransform(r) {
  const t = r.t
  const i = r.idle
  return {
    yaw: i * 0.12 * Math.sin((t * TAU) / 14) + r.revealYaw + r.dragYaw + r.turntable + r.cx * 0.22,
    pitch: r.dragPitch + r.cy * 0.07,
    roll: i * 0.018 * Math.sin((t * TAU) / 9),
    y: i * 0.013 * Math.sin((t * TAU) / 5.2) + r.lift,
  }
}
