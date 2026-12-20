// The AERFORM studio: one lighting description for the live scene and the render tool.
// Neutral softbox environment (three's RoomEnvironment, no HDR download), a key light and a rim light.
// Colourways tint the key and rim (their `env.key` / `env.fill`), never the environment itself,
// the way a real studio uses gels on a white softbox setup.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export const KEY_POS = [1.2, 2.2, 1.4]
export const RIM_POS = [-1.6, 0.8, -1.4]

export function createStudioEnvironment(renderer) {
  const pm = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const tex = pm.fromScene(room, 0.04).texture
  pm.dispose()
  room.traverse((o) => o.geometry?.dispose())
  return tex
}

/**
 * The same environment, with the room's shaders compiled in parallel first (in the state
 * PMREMGenerator renders them in: linear, no tone mapping, half-float target). The bake still compiles
 * three's own three PMREM filter shaders synchronously (about 0.3 s on a desktop GPU); avoiding that
 * would mean a pre-baked environment asset.
 */
export async function createStudioEnvironmentAsync(renderer) {
  const room = new RoomEnvironment()
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })
  const toneMapping = renderer.toneMapping
  const target = renderer.getRenderTarget()
  renderer.toneMapping = THREE.NoToneMapping
  renderer.setRenderTarget(rt)
  try {
    await renderer.compileAsync(room, new THREE.PerspectiveCamera(90, 1, 0.1, 100))
  } catch {
    /* compiles during the bake instead */
  } finally {
    renderer.toneMapping = toneMapping
    renderer.setRenderTarget(target)
    rt.dispose()
  }
  await new Promise((r) => setTimeout(r, 0))
  const pm = new THREE.PMREMGenerator(renderer)
  const tex = pm.fromScene(room, 0.04).texture
  pm.dispose()
  room.traverse((o) => o.geometry?.dispose())
  return tex
}

/** Light values for a colourway's environment. Dark sets get a stronger rim to hold the silhouette. */
export function studioFor(env) {
  const dark = env.tone === 'dark'
  return {
    envIntensity: dark ? 0.5 : 0.55,
    key: { color: new THREE.Color(env.key), intensity: dark ? 2.6 : 2.4 },
    rim: { color: new THREE.Color(env.fill), intensity: dark ? 1.5 : 1.2 },
  }
}

/** Pure blend between two studio setups (used for colourway transitions and seekable capture). */
export function blendStudio(a, b, t, out) {
  out.envIntensity = a.envIntensity + (b.envIntensity - a.envIntensity) * t
  out.key.color.copy(a.key.color).lerp(b.key.color, t)
  out.key.intensity = a.key.intensity + (b.key.intensity - a.key.intensity) * t
  out.rim.color.copy(a.rim.color).lerp(b.rim.color, t)
  out.rim.intensity = a.rim.intensity + (b.rim.intensity - a.rim.intensity) * t
  return out
}

export { blendSweep } from './sweep.js'
