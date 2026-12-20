// Framework-agnostic material handling for any shoe model in src/config/models.js.
// Used by the React Three Fiber scene, the showcase and the product render tool, so all three match.
import * as THREE from 'three'

const WHITE = new THREE.Color('#ffffff')
const SHEEN_MIX = 0.12

/**
 * Replaces the GLB's materials with one MeshPhysicalMaterial per canonical part, and gives every
 * vertex a 0..1 heel-to-toe coordinate (`aWipe`) for the colourway wipe.
 * Returns { parts: { [partId]: { meshes, material } } }.
 */
export function prepareShoe(root, model) {
  const meshToPart = Object.fromEntries(Object.entries(model.parts).map(([part, mesh]) => [mesh, part]))
  const parts = {}
  const meshes = []
  root.traverse((o) => {
    if (!o.isMesh) return
    const part = meshToPart[o.material?.name] || meshToPart[o.name]
    if (!part) return
    if (!parts[part]) {
      const src = o.material
      const m = new THREE.MeshPhysicalMaterial({
        color: '#cccccc',
        normalMap: src.normalMap || null,
        normalScale: src.normalScale?.clone() || new THREE.Vector2(1, 1),
        roughnessMap: src.roughnessMap || null,
        aoMap: src.aoMap || null,
        aoMapIntensity: 1,
        roughness: 1,
        metalness: 0,
        sheen: model.textile?.includes(part) ? 0.25 : 0,
        sheenRoughness: 0.75,
        sheenColor: new THREE.Color('#ffffff'),
        clearcoat: 0,
        clearcoatRoughness: 0.3,
      })
      m.name = part
      installWipe(m)
      parts[part] = { meshes: [], material: m }
    }
    o.material = parts[part].material
    o.castShadow = true
    o.receiveShadow = true
    parts[part].meshes.push(o)
    meshes.push(o)
  })
  addWipeCoordinate(root, meshes)
  return { parts }
}

// ---------- colourway wipe ----------
// The new colour travels from heel to toe across the real parts, with a soft edge.
// Pure in (from, to, progress), so a transition can be seeked frame by frame for capture.
function installWipe(m) {
  m.userData.wipeFrom = { value: new THREE.Color() }
  m.userData.wipeP = { value: 10 } // > 1: wipe finished, the material shows its own colour
  // Part highlight (Customisation Studio): uDim 0..1 fades this part towards uDimTo (the studio
  // background, display colour). At 0 the output is unchanged, so the hero and renders are not affected.
  m.userData.dim = { value: 0 }
  m.userData.dimTo = { value: new THREE.Vector3(0.92, 0.91, 0.88) }
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uWipeFrom = m.userData.wipeFrom
    shader.uniforms.uWipeP = m.userData.wipeP
    shader.uniforms.uDim = m.userData.dim
    shader.uniforms.uDimTo = m.userData.dimTo
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aWipe;\nvarying float vWipe;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWipe = aWipe;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uWipeFrom;\nuniform float uWipeP;\nuniform float uDim;\nuniform vec3 uDimTo;\nvarying float vWipe;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uDimTo, uDim * 0.78);')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n{ float k = smoothstep(uWipeP - 0.07, uWipeP + 0.07, vWipe); diffuseColor.rgb = mix(diffuseColor.rgb, uWipeFrom, k); }',
      )
  }
  m.customProgramCacheKey = () => 'aerform-shoe-wipe'
}

function addWipeCoordinate(root, meshes) {
  root.updateMatrixWorld(true)
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
  const rel = new THREE.Matrix4()
  const v = new THREE.Vector3()
  let lo = Infinity
  let hi = -Infinity
  const xs = meshes.map((mesh) => {
    rel.multiplyMatrices(inv, mesh.matrixWorld)
    const pos = mesh.geometry.attributes.position
    const arr = new Float32Array(pos.count)
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(rel)
      arr[i] = v.x
      if (v.x < lo) lo = v.x
      if (v.x > hi) hi = v.x
    }
    return arr
  })
  meshes.forEach((mesh, k) => {
    const arr = xs[k]
    for (let i = 0; i < arr.length; i++) arr[i] = (arr[i] - lo) / (hi - lo || 1)
    mesh.geometry.setAttribute('aWipe', new THREE.BufferAttribute(arr, 1))
  })
}

// ---------- looks ----------
/** Resolve a look (colourway + optional per-part overrides) to per-part specs. */
export function resolveLook(colourway, overrides = {}) {
  const out = {}
  for (const [part, spec] of Object.entries(colourway.parts)) out[part] = { ...spec, ...(overrides[part] || {}) }
  return out
}

function targetOf(spec, textile) {
  return {
    color: new THREE.Color(spec.color),
    roughness: spec.roughness ?? 1,
    metalness: spec.metalness ?? 0,
    sheen: textile ? spec.sheen ?? 0.25 : 0,
    clearcoat: spec.clearcoat ?? 0,
  }
}

/** Set materials immediately (no transition). */
export function setLook(shoe, look, model) {
  blendLooks(shoe, look, look, 1, model)
}

const lerp = (a, b, t) => a + (b - a) * t

/**
 * Show the blend between look A and look B at progress t (0 = A, 1 = B).
 * Colour wipes heel to toe; roughness, metalness, sheen and clearcoat ease uniformly.
 */
export function blendLooks(shoe, lookA, lookB, t, model) {
  const p = -0.1 + t * 1.2
  for (const [part, entry] of Object.entries(shoe.parts)) {
    const a = lookA[part]
    const b = lookB[part]
    if (!a || !b) continue
    const textile = model.textile?.includes(part)
    const A = targetOf(a, textile)
    const B = targetOf(b, textile)
    const m = entry.material
    m.color.copy(B.color)
    m.userData.wipeFrom.value.copy(A.color)
    m.userData.wipeP.value = t >= 1 ? 10 : p
    m.roughness = lerp(A.roughness, B.roughness, t)
    m.metalness = lerp(A.metalness, B.metalness, t)
    m.sheen = lerp(A.sheen, B.sheen, t)
    m.clearcoat = lerp(A.clearcoat, B.clearcoat, t)
    m.sheenColor.copy(A.color).lerp(B.color, t).lerp(WHITE, SHEEN_MIX)
  }
}

// ---------- highlight ----------
const SRGB = new THREE.Color()
/** Sets the colour dimmed parts fade towards (a CSS hex, e.g. the studio background). */
export function setDimColour(shoe, hex) {
  SRGB.set(hex).convertLinearToSRGB()
  for (const { material } of Object.values(shoe.parts)) material.userData.dimTo.value.set(SRGB.r, SRGB.g, SRGB.b)
}
