// The live 3D shoe. Loaded lazily (own chunk) by LiveStage (hero) and ProductViewer (product page);
// never imported directly elsewhere.
// `colourway` is a look key: an edition id ('chalk') or a custom design ('chalk|laces:graphite', see
// data/customise.js). Product mode adds zoom, a viewer that stays where it was turned, an idle
// auto-turn and part highlighting.
// One Canvas, sized to the stage box it sits in. GSAP drives timelines; useFrame drives per-frame motion.
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import { MODELS, DEFAULT_MODEL } from '../../config/models.js'
import { COLOURWAY_BY_ID } from '../../data/colourways.js'
import { prepareShoe, resolveLook, setLook, blendLooks, setDimColour } from '../../three/shoeMaterials.js'
import { parseKey, partOverrides } from '../../data/customise.js'
import { createStudioEnvironmentAsync, studioFor, blendStudio, KEY_POS, RIM_POS } from '../../three/studio.js'
import { createContactShadow, CONTACT_SHADOW } from '../../three/contactShadow.js'
import { createRig, stepRig, shoeTransform, shotValues, ZOOM_MAX } from '../../three/rig.js'
import { SHOTS, fitDistanceScale, SHOT_ASPECT } from '../../three/shots.js'
import { createController } from '../../showcase/controller.js'
import { asset } from '../../utils/format.js'

const model = MODELS[DEFAULT_MODEL]
const URL_GLB = asset(model.url)
const baseOf = (key) => COLOURWAY_BY_ID[parseKey(key).base]
function resolveKey(key) {
  const d = parseKey(key)
  const cw = COLOURWAY_BY_ID[d.base]
  return { look: resolveLook(cw, partOverrides(d)), studio: studioFor(cw.env) }
}
useGLTF.preload(URL_GLB, false, true)
performance.mark('aer:chunk')

export default function ShoeStage({
  colourway,
  shot = 'float',
  mode = 'hero', // 'hero' | 'showcase' | 'product'
  highlight = null, // product: canonical parts to show, the rest fade back (Customisation Studio)
  active = true,
  interactive = true,
  instantColour = false,
  reducedMotion = false,
  coarse = false,
  label = 'AERFORM 01, interactive 3D view',
  onReady,
  onError,
  onEnvBlend,
  controllerRef,
}) {
  const product = mode === 'product'
  const rig = useMemo(() => {
    const r = Object.assign(createRig({ shot, reducedMotion, product }), { ref: SHOTS[shot].ref ?? SHOT_ASPECT, home: shot })
    if (product) r.cursor = 0 // no cursor parallax while choosing options
    return r
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [capture, setCapture] = useState(false)
  const maxDpr = coarse ? 1.75 : 2
  const [dpr, setDpr] = useState(maxDpr)
  const wrap = useRef(null)
  const invalidateRef = useRef(() => {})

  // frameloop: paused off-screen; on demand for reduced motion (nothing moves by itself); manual in capture.
  const [warm, setWarm] = useState(false) // materials, textures and shaders prepared
  const frameloop = !warm || !active || capture ? 'never' : reducedMotion ? 'demand' : 'always'

  // ---- drag, keyboard and cursor (DOM events on the stage) ----
  useEffect(() => {
    const el = wrap.current
    if (!el || !interactive) return
    let lastX = 0
    let lastY = 0
    let lastT = 0
    let id = null
    // Product mode: two fingers pinch to zoom (and do not rotate).
    const touches = new Map()
    let pinch = null
    const spread = () => {
      const [a, b] = [...touches.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    const down = (e) => {
      if (e.button !== 0) return
      if (product && e.pointerType === 'touch') {
        touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (touches.size === 2) {
          pinch = { d: spread(), z: rig.zoom }
          rig.dragging = false
          id = null
          return
        }
      }
      id = e.pointerId
      el.setPointerCapture(id)
      rig.dragging = true
      rig.vel = 0
      lastX = e.clientX
      lastY = e.clientY
      lastT = performance.now()
      el.style.cursor = 'grabbing'
    }
    // Cursor parallax: follows the mouse anywhere over the page, relative to the stage centre.
    const hover = (e) => {
      if (e.pointerType !== 'mouse') return
      const r = el.getBoundingClientRect()
      rig.tcx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)))
      rig.tcy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)))
    }
    const move = (e) => {
      const r = el.getBoundingClientRect()
      if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pinch && touches.size === 2) {
        rig.zoom = rig.zoomTarget = Math.max(1, Math.min(ZOOM_MAX, pinch.z * (spread() / pinch.d)))
        rig.lastInput = rig.t
        controllerRef?.current?.notify()
        invalidateRef.current()
        return
      }
      if (!rig.dragging || e.pointerId !== id) return
      const now = performance.now()
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      const dt = Math.max(1, now - lastT) / 1000
      const k = 7.5 / Math.max(320, r.width) // a full stage-width drag turns about 1.4 turns
      rig.dragYaw += dx * k
      rig.vel = rig.vel * 0.6 + ((dx * k) / dt) * 0.4
      if (e.pointerType !== 'touch') rig.dragPitch = Math.max(-0.35, Math.min(0.35, rig.dragPitch + dy * k * 0.5))
      rig.lastInput = rig.t
      lastX = e.clientX
      lastY = e.clientY
      lastT = now
      invalidateRef.current()
    }
    const up = (e) => {
      touches.delete(e.pointerId)
      if (touches.size < 2) pinch = null
      if (e.pointerId !== id) return
      rig.dragging = false
      rig.lastInput = rig.t
      if (reducedMotion) rig.vel = 0
      id = null
      el.style.cursor = 'grab'
      invalidateRef.current()
    }
    const leave = () => {
      rig.tcx = 0
      rig.tcy = 0
    }
    window.addEventListener('pointermove', hover, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    const key = (e) => {
      const ctl = controllerRef?.current
      if (product && ctl && ['+', '=', '-', '_', '0'].includes(e.key)) {
        e.preventDefault()
        if (e.key === '0') ctl.resetView()
        else ctl.setZoom(rig.zoom + (e.key === '-' || e.key === '_' ? -0.3 : 0.3))
        return
      }
      if (product && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault()
        rig.dragPitch = Math.max(-0.35, Math.min(0.35, rig.dragPitch + (e.key === 'ArrowUp' ? -0.12 : 0.12)))
        rig.lastInput = rig.t
        invalidateRef.current()
        return
      }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      rig.dragYaw += e.key === 'ArrowLeft' ? -0.35 : 0.35
      rig.lastInput = rig.t
      invalidateRef.current()
    }
    // Product mode: wheel zoom only with Ctrl/Cmd (also trackpad pinch) or in fullscreen, so the page
    // still scrolls over the viewer.
    const wheel = (e) => {
      if (!product || !(e.ctrlKey || e.metaKey || document.fullscreenElement)) return
      e.preventDefault()
      gsap.killTweensOf(rig, 'zoom')
      rig.zoom = rig.zoomTarget = Math.max(1, Math.min(ZOOM_MAX, rig.zoom * Math.exp(-e.deltaY * 0.0025)))
      rig.lastInput = rig.t
      controllerRef?.current?.notify()
      invalidateRef.current()
    }
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointermove', hover)
      document.documentElement.removeEventListener('pointerleave', leave)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('keydown', key)
      el.removeEventListener('wheel', wheel)
    }
  }, [interactive, rig, reducedMotion, product, controllerRef])

  return (
    <div
      ref={wrap}
      className="absolute inset-0"
      style={{ touchAction: 'pan-y', cursor: interactive ? 'grab' : 'default', userSelect: 'none', WebkitUserSelect: 'none' }}
      tabIndex={interactive ? 0 : -1}
      role={interactive ? 'img' : undefined}
      aria-label={
        interactive
          ? product
            ? `${label}. Drag or use the arrow keys to turn the shoe. Plus and minus zoom, 0 resets the view.`
            : `${label}. Drag, or use the left and right arrow keys, to rotate.`
          : undefined
      }
    >
      <Canvas
        dpr={dpr}
        frameloop={frameloop}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: mode === 'showcase' }}
        camera={{ fov: rig.cam.fov, near: 0.02, far: 20, position: [rig.cam.px, rig.cam.py, rig.cam.pz] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1
          gl.outputColorSpace = THREE.SRGBColorSpace
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault()
            onError?.(new Error('WebGL context lost'))
          })
        }}
      >
        <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(1, d - 0.5))} />
        <Suspense fallback={null}>
          <Scene
            rig={rig}
            colourway={colourway}
            instantColour={instantColour}
            warm={warm}
            setWarm={setWarm}
            reducedMotion={reducedMotion}
            onReady={onReady}
            onEnvBlend={onEnvBlend}
            controllerRef={controllerRef}
            setCapture={setCapture}
            invalidateRef={invalidateRef}
            highlight={highlight}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}

function Scene({ rig, colourway, instantColour, reducedMotion, onReady, onEnvBlend, controllerRef, setCapture, invalidateRef, warm, setWarm, highlight }) {
  const { gl, scene, camera, size, invalidate, advance } = useThree()
  const { scene: gltfScene } = useGLTF(URL_GLB, false, true)
  if (!performance.getEntriesByName('aer:gltf').length) performance.mark('aer:gltf')
  const yawRef = useRef()
  const poseRef = useRef()
  const keyRef = useRef()
  const rimRef = useRef()
  const ready = useRef(false)
  const frameCount = useRef(0) // frames actually processed (QA: proves the loop stops off-screen)
  const lastPose = useRef('')
  invalidateRef.current = invalidate

  // Shoe: own copy of the scene graph, our materials, crisp textures.
  const shoe = useMemo(() => {
    const root = gltfScene.clone(true)
    const s = prepareShoe(root, model)
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy())
    for (const { material } of Object.values(s.parts)) {
      for (const t of [material.normalMap, material.roughnessMap, material.aoMap]) if (t) t.anisotropy = aniso
    }
    s.root = root
    performance.mark('aer:prepared')
    return s
  }, [gltfScene, gl])

  const shadow = useMemo(() => createContactShadow(CONTACT_SHADOW), [])
  useEffect(() => () => shadow.dispose(), [shadow])

  // Colourway state: A -> B at progress p (pure blend; also what the showcase seeks).
  const look = useMemo(() => {
    const r = resolveKey(colourway)
    return { idA: colourway, idB: colourway, A: r.look, B: r.look, sA: r.studio, sB: r.studio, p: 1, studio: studioFor(baseOf(colourway).env), tween: null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const applyBlend = () => {
    blendLooks(shoe, look.A, look.B, look.p, model)
    blendStudio(look.sA, look.sB, look.p, look.studio)
    onEnvBlend?.(baseOf(look.idA).env, baseOf(look.idB).env, look.p)
    invalidate()
  }

  // Place shoe, camera and lights for the rig's current state (every frame, and once before warm-up).
  const place = () => {
    const tr = shoeTransform(rig)
    yawRef.current.rotation.set(tr.pitch, tr.yaw, 0)
    yawRef.current.position.y = tr.y
    poseRef.current.rotation.set(rig.pose.x, rig.pose.y, rig.pose.z + tr.roll)
    // camera: composed shot, pulled back when the viewport is narrower than the shot was composed for
    const k = fitDistanceScale(size.width / size.height, rig.ref ?? SHOT_ASPECT) / rig.zoom
    camera.position.set(
      rig.cam.lx + (rig.cam.px - rig.cam.lx) * k,
      rig.cam.ly + (rig.cam.py - rig.cam.ly) * k,
      rig.cam.lz + (rig.cam.pz - rig.cam.lz) * k,
    )
    camera.up.set(0, 1, 0)
    camera.lookAt(rig.cam.lx, rig.cam.ly, rig.cam.lz)
    if (camera.fov !== rig.cam.fov) {
      camera.fov = rig.cam.fov
      camera.updateProjectionMatrix()
    }
    // lights follow the colourway blend and the reveal's light level
    const st = look.studio
    const L = rig.light
    scene.environmentIntensity = st.envIntensity * (0.2 + 0.8 * L)
    keyRef.current.color.copy(st.key.color)
    keyRef.current.intensity = st.key.intensity * L
    rimRef.current.color.copy(st.rim.color)
    rimRef.current.intensity = st.rim.intensity * (0.4 + 0.6 * L)
    // The contact shadow is only re-rendered when the shoe has actually moved.
    const key = `${tr.yaw.toFixed(5)}|${tr.pitch.toFixed(5)}|${tr.y.toFixed(5)}|${tr.roll.toFixed(5)}|${rig.pose.x.toFixed(5)}|${rig.pose.y.toFixed(5)}|${rig.pose.z.toFixed(5)}`
    if (key !== lastPose.current) {
      lastPose.current = key
      shadow.update(gl, scene)
    }
  }

  // Warm-up, before the first visible frame, in separate tasks so the page stays responsive:
  // studio environment -> texture upload -> shader compile (parallel where the driver allows).
  useEffect(() => {
    let cancelled = false
    let env = null
    const yieldTask = () => new Promise((r) => setTimeout(r, 0))
    ;(async () => {
      await yieldTask()
      if (cancelled) return
      env = await createStudioEnvironmentAsync(gl)
      if (cancelled) return env.dispose()
      scene.environment = env
      setLook(shoe, look.B, model)
      performance.mark('aer:env')
      await yieldTask()
      if (cancelled) return
      for (const { material } of Object.values(shoe.parts)) {
        for (const t of [material.normalMap, material.roughnessMap, material.aoMap]) if (t) gl.initTexture(t)
      }
      performance.mark('aer:textures')
      await yieldTask()
      if (cancelled) return
      place()
      try {
        await gl.compileAsync(scene, camera)
      } catch {
        /* older drivers: shaders compile on the first frame instead */
      }
      if (cancelled) return
      performance.mark('aer:compiled')
      setWarm(true)
    })()
    return () => {
      cancelled = true
      scene.environment = null
      env?.dispose()
    }
  }, [gl, scene, shoe]) // eslint-disable-line react-hooks/exhaustive-deps

  // Draw the first frame as soon as warm-up is done (needed when the loop runs on demand).
  useEffect(() => {
    if (warm) invalidate()
  }, [warm, invalidate])

  // Controller: colourway and shot changes, reveal, showcase sequences and capture.
  const ctl = useMemo(
    () =>
      createController({
        rig,
        look,
        applyBlend,
        resolve: resolveKey,
        shotValues,
        reducedMotion,
        invalidate,
        advance,
        setCapture,
        stats: () => ({ frames: frameCount.current, programs: gl.info.programs?.length ?? 0, textures: gl.info.memory.textures, geometries: gl.info.memory.geometries }),
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  )
  useEffect(() => {
    if (controllerRef) controllerRef.current = ctl
    return () => ctl.dispose()
  }, [ctl, controllerRef])

  // External colourway prop: animated once the shoe is on screen; before that, set directly so the
  // live scene appears in exactly the edition the still shows.
  useEffect(() => {
    if (colourway === look.idB) return
    if (instantColour) ctl.setColourwayNow(colourway)
    else ctl.setColourway(colourway)
  }, [colourway, ctl, look, instantColour])

  // Part highlight: every other part fades towards the studio background.
  const hlKey = highlight?.join(',') ?? ''
  const dimBase = parseKey(colourway).base
  useEffect(() => {
    setDimColour(shoe, COLOURWAY_BY_ID[dimBase].env.bg)
    invalidate()
  }, [shoe, dimBase, invalidate])
  useEffect(() => {
    const on = hlKey ? hlKey.split(',') : null
    const dims = Object.entries(shoe.parts).map(([part, { material }]) => [material.userData.dim, on && !on.includes(part) ? 1 : 0])
    if (dims.every(([u, v]) => u.value === v)) return
    if (reducedMotion) {
      dims.forEach(([u, v]) => (u.value = v))
      invalidate()
      return
    }
    const tw = gsap.to(
      dims.map(([u]) => u),
      { value: (i) => dims[i][1], duration: 0.45, ease: 'power2.out', onUpdate: invalidate },
    )
    return () => tw.kill()
  }, [shoe, hlKey, reducedMotion, invalidate])

  // Bag thumbnail: the current design at the composed product pose (as the 4:3 float render), without
  // highlight, cropped from the live canvas. Returns a JPEG data URL on the studio background.
  useEffect(() => {
    ctl.snapshot = ({ width = 360 } = {}) => {
      look.tween?.progress(1)
      const keep = { t: rig.t, dragYaw: rig.dragYaw, dragPitch: rig.dragPitch, zoom: rig.zoom, cx: rig.cx, cy: rig.cy, ref: rig.ref, cam: { ...rig.cam }, pose: { ...rig.pose } }
      const dims = Object.values(shoe.parts).map(({ material }) => [material.userData.dim, material.userData.dim.value])
      const v = shotValues('float')
      Object.assign(rig, { t: 0, dragYaw: 0, dragPitch: 0, zoom: 1, cx: 0, cy: 0, ref: SHOTS.float.ref ?? SHOT_ASPECT })
      Object.assign(rig.cam, v.cam)
      Object.assign(rig.pose, v.pose)
      dims.forEach(([u]) => (u.value = 0))
      place()
      gl.render(scene, camera)
      const src = gl.domElement
      const A = SHOT_ASPECT
      const sw = src.width / src.height > A ? src.height * A : src.width
      const sh = sw / A
      const out = document.createElement('canvas')
      out.width = width
      out.height = Math.round(width / A)
      const c2 = out.getContext('2d')
      c2.fillStyle = baseOf(look.idB).env.bg
      c2.fillRect(0, 0, out.width, out.height)
      c2.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, out.width, out.height)
      const url = out.toDataURL('image/jpeg', 0.84)
      Object.assign(rig, { t: keep.t, dragYaw: keep.dragYaw, dragPitch: keep.dragPitch, zoom: keep.zoom, cx: keep.cx, cy: keep.cy, ref: keep.ref })
      Object.assign(rig.cam, keep.cam)
      Object.assign(rig.pose, keep.pose)
      dims.forEach(([u, val]) => (u.value = val))
      place()
      gl.render(scene, camera)
      invalidate()
      return url
    }
    // Read-only state for the QA scripts: live material values per part, highlight, view.
    ctl.inspect = () => ({
      parts: Object.fromEntries(
        Object.entries(shoe.parts).map(([part, { material: m }]) => [
          part,
          { color: '#' + m.color.getHexString(), roughness: +m.roughness.toFixed(3), metalness: +m.metalness.toFixed(3), clearcoat: +m.clearcoat.toFixed(3), sheen: +m.sheen.toFixed(3), dim: +m.userData.dim.value.toFixed(3), wipe: m.userData.wipeP.value },
        ]),
      ),
      view: { yaw: rig.dragYaw, pitch: rig.dragPitch, zoom: rig.zoom, autoTurn: rig.autoTurn, home: rig.home, cam: { ...rig.cam } },
      key: look.idB,
      progress: look.p,
    })
  }) // re-bound every render: place() reads the current canvas size

  useFrame((state, dt) => {
    if (!warm) return
    frameCount.current++
    if (frameCount.current === 1) performance.mark('aer:frame1')
    stepRig(rig, Math.max(0, Math.min(dt, 0.05)))
    place()
    if (!ready.current) {
      // Ready once two frames have been drawn (the first with every texture and program in place),
      // reported after the browser has presented them.
      if (frameCount.current < 2) invalidate()
      else {
        ready.current = true
        performance.mark('aer:ready')
        requestAnimationFrame(() => onReady?.(ctl))
      }
    }
  })

  return (
    <>
      <directionalLight ref={keyRef} position={KEY_POS} />
      <directionalLight ref={rimRef} position={RIM_POS} />
      <group ref={yawRef}>
        <group ref={poseRef}>
          <primitive object={shoe.root} />
        </group>
      </group>
      <primitive object={shadow.group} />
    </>
  )
}
