// Camera presets shared by the live scene, the showcase and the product render tool.
// Units: shoe length 1, toe at +X, up +Y. `pose` = rotation of the shoe [x, y, z] for that shot.
// `roll` = camera up is +X (plan and sole views).
export const SHOTS = {
  hero: { pos: [1.3, 0.58, 1.5], look: [0.02, -0.02, 0], fov: 22, ground: true },
  side: { pos: [0, 0.08, 2.55], look: [0, 0, 0], fov: 22, ground: true },
  medial: { pos: [0, 0.08, -2.55], look: [0, 0, 0], fov: 22, ground: true },
  heel: { pos: [-1.7, 0.5, 0.8], look: [-0.1, 0, 0], fov: 24, ground: true },
  top: { pos: [0.001, 2.7, 0.0], look: [0, 0, 0], fov: 26, roll: true },
  sole: { pos: [0.001, -2.7, 0.0], look: [0, 0, 0], fov: 26, roll: true },
  knit: { pos: [0.12, 0.1, 0.62], look: [0.16, -0.02, 0.12], fov: 26 },
  heelMacro: { pos: [-0.78, 0.2, 0.42], look: [-0.42, 0.04, 0.02], fov: 26 },
  laceMacro: { pos: [0.34, 0.5, 0.44], look: [0.1, 0.1, 0.0], fov: 26 },
  soleMacro: { pos: [0.62, -0.42, 0.62], look: [0.18, -0.16, 0.0], fov: 26 },
  exploded: { pos: [2.0, 0.9, 2.65], look: [0, 0.08, 0], fov: 30 },
  // The hero pose: floating, toe raised slightly, turned a touch towards the viewer.
  float: { pos: [1.45, 0.26, 1.75], look: [0, 0.02, 0], fov: 22, pose: [0, -0.15, 0.16], contactShadow: true },
  // 16:9 turntable: the hero framing pulled back and aimed lower, because the heel grows and drops
  // as it swings towards the camera (checked by scripts/check-framing.mjs).
  floatWide: { pos: [1.45, 0.26, 1.75], look: [0, -0.09, 0], fov: 22, pose: [0, -0.15, 0.16], ref: 2.15 },
  // Vertical (9:16, the reel): closer to profile than the hero so the shoe can fill the frame's width,
  // toe raised on a diagonal, and set above centre to leave room for the caption. `ref` sets how much
  // of the width it fills (checked by scripts/check-framing.mjs).
  floatTall: { pos: [1.127, 0.254, 1.98], look: [0.057, -0.156, -0.03], fov: 22, pose: [0, 0, 0.34], ref: 1.166 },
  // The same framing for the turntable: centred on the turning axis and pulled back, because the heel
  // swings towards the camera on the way round.
  floatTallWide: { pos: [1.07, 0.254, 2.01], look: [0, -0.156, 0], fov: 22, pose: [0, 0, 0.34], ref: 1.36 },
}

/** Reference aspect the shots were composed for (the 4:3 product renders). */
export const SHOT_ASPECT = 4 / 3

/**
 * Keeps the framing when the viewport is narrower than the reference: the camera moves back so the
 * shoe's width still fits. Wider viewports keep the composed distance (height-limited).
 */
export function fitDistanceScale(aspect, ref = SHOT_ASPECT) {
  return aspect < ref ? ref / aspect : 1
}
