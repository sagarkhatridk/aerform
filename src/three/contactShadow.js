// Soft contact shadow under the shoe: the scene is rendered from below into a small target as a
// height-faded silhouette, blurred twice and shown on a ground plane. The same technique as drei's
// <ContactShadows>, in plain three.js so the live scene and the still-render tool share it exactly
// (the hero's still must be indistinguishable from the first live frame).
import * as THREE from 'three'
import { HorizontalBlurShader } from 'three/examples/jsm/shaders/HorizontalBlurShader.js'
import { VerticalBlurShader } from 'three/examples/jsm/shaders/VerticalBlurShader.js'

/** The hero's shadow settings, used by the live scene and the render tool. */
export const CONTACT_SHADOW = { y: -0.34, size: 1.5, resolution: 512, blur: 3, far: 0.55, opacity: 0.26 }

export function createContactShadow({ size, resolution, blur, far, opacity, y }, color = '#000000') {
  const target = new THREE.WebGLRenderTarget(resolution, resolution)
  const targetBlur = new THREE.WebGLRenderTarget(resolution, resolution)
  target.texture.generateMipmaps = targetBlur.texture.generateMipmaps = false

  const group = new THREE.Group()
  group.position.y = y
  group.rotation.x = Math.PI / 2 // the shadow camera looks up (+Y) from the ground

  const geometry = new THREE.PlaneGeometry(size, size).rotateX(Math.PI / 2)
  const plane = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ map: target.texture, transparent: true, opacity, depthWrite: false }),
  )
  plane.scale.set(1, -1, 1)
  plane.rotation.x = -Math.PI / 2
  group.add(plane)

  const camera = new THREE.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, 0, far)
  group.add(camera)

  // Silhouette, darker where the shoe is closest to the ground.
  const depth = new THREE.MeshDepthMaterial()
  depth.depthTest = depth.depthWrite = false
  depth.onBeforeCompile = (shader) => {
    shader.uniforms.ucolor = { value: new THREE.Color(color) }
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec3 ucolor;\nvoid main() {')
      .replace('vec4( vec3( 1.0 - fragCoordZ ), opacity );', 'vec4( ucolor * fragCoordZ * 2.0, ( 1.0 - fragCoordZ ) * 1.0 );')
  }

  const blurPlane = new THREE.Mesh(geometry)
  const hBlur = new THREE.ShaderMaterial(HorizontalBlurShader)
  const vBlur = new THREE.ShaderMaterial(VerticalBlurShader)
  hBlur.depthTest = vBlur.depthTest = false

  function blurPass(renderer, amount) {
    blurPlane.material = hBlur
    hBlur.uniforms.tDiffuse.value = target.texture
    hBlur.uniforms.h.value = amount / 256
    renderer.setRenderTarget(targetBlur)
    renderer.render(blurPlane, camera)
    blurPlane.material = vBlur
    vBlur.uniforms.tDiffuse.value = targetBlur.texture
    vBlur.uniforms.v.value = amount / 256
    renderer.setRenderTarget(target)
    renderer.render(blurPlane, camera)
  }

  return {
    group,
    /** Re-render the shadow for the scene as it is now (call before the main render). */
    update(renderer, scene) {
      const prevTarget = renderer.getRenderTarget()
      const prevOverride = scene.overrideMaterial
      const prevBackground = scene.background
      group.visible = false
      scene.overrideMaterial = depth
      scene.background = null
      renderer.setRenderTarget(target)
      renderer.clear()
      renderer.render(scene, camera)
      blurPass(renderer, blur)
      blurPass(renderer, blur * 0.4)
      renderer.setRenderTarget(prevTarget)
      scene.overrideMaterial = prevOverride
      scene.background = prevBackground
      group.visible = true
    },
    dispose() {
      target.dispose()
      targetBlur.dispose()
      geometry.dispose()
      plane.material.dispose()
      depth.dispose()
      hBlur.dispose()
      vBlur.dispose()
    },
  }
}
