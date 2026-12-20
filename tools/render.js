// Product render tool: renders AERFORM 01 in a colourway from a named shot on a transparent background.
// Uses the site's own model config, materials, studio lighting and camera presets, so stills match the live shoe.
// Driven by scripts/render-products.mjs.
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { MODELS, DEFAULT_MODEL } from '/src/config/models.js'
import { COLOURWAY_BY_ID } from '/src/data/colourways.js'
import { prepareShoe, resolveLook, setLook } from '/src/three/shoeMaterials.js'
import { SHOTS } from '/src/three/shots.js'
import { partOverrides } from '/src/data/customise.js'
import { createStudioEnvironment, studioFor, KEY_POS, RIM_POS } from '/src/three/studio.js'
import { createContactShadow, CONTACT_SHADOW } from '/src/three/contactShadow.js'

const q = new URLSearchParams(location.search)
const W = +(q.get('w') || 1600), H = +(q.get('h') || 1200)
const model = MODELS[q.get('model') || DEFAULT_MODEL]
const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true })
r.setPixelRatio(1); r.setSize(W, H)
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap
const s = new THREE.Scene()
const cw = COLOURWAY_BY_ID[q.get('cw') || 'chalk']
const studio = studioFor(cw.env)
s.environment = createStudioEnvironment(r)
s.environmentIntensity = studio.envIntensity
const key = new THREE.DirectionalLight(studio.key.color, studio.key.intensity); key.position.set(...KEY_POS); key.castShadow = true
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 0.1, far: 6 }); key.shadow.radius = 8; key.shadow.bias = -0.0004
s.add(key)
const rim = new THREE.DirectionalLight(studio.rim.color, studio.rim.intensity); rim.position.set(...RIM_POS); s.add(rim)
// The sole view looks up from below: light it from below too, like turning the shoe over on the set.
if (q.get('a') === 'sole') { key.position.y *= -1; rim.position.y *= -1 }
const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder)
const g = await L.loadAsync('/' + model.url)
const shoe = prepareShoe(g.scene, model)
// ?ov=<region:edition,region:edition>: a Customisation Studio design on top of the base edition.
const ov = Object.fromEntries((q.get('ov') || '').split(',').filter(Boolean).map((x) => x.split(':')))
setLook(shoe, resolveLook(cw, partOverrides({ base: cw.id, overrides: ov })), model)
const box = new THREE.Box3().setFromObject(g.scene)
const ground = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.22 }))
ground.rotation.x = -Math.PI / 2; ground.position.y = box.min.y - 0.002; ground.receiveShadow = true
const angle = q.get('a') || 'hero'
const shot = SHOTS[angle]
// Shoe sits in a yaw group with the shot's pose inside it: the same hierarchy as the live scene.
const yaw = new THREE.Group(), pose = new THREE.Group()
pose.add(g.scene); yaw.add(pose); s.add(yaw)
if (shot.pose) pose.rotation.set(...shot.pose)
if (shot.ground) s.add(ground)
// Exploded view preview (Phase 4 animates this): offsets per canonical part, in shoe lengths.
const EXPLODE = { outsole: [0, -0.42, 0], midsole: [0, -0.22, 0], upper: [0, 0, 0], lining: [0, 0, 0], accents: [0, 0, 0.2], heelCounter: [-0.22, 0.02, 0], heelTab: [-0.26, 0.16, 0], tongue: [0.04, 0.26, 0], tongueTrim: [0.04, 0.32, 0], eyelets: [0, 0.38, 0], laces: [0, 0.52, 0] }
// Variant 'stack' (?x=stack): the upper stays one assembly; only the layers that really stack separate.
const EXPLODE_STACK = { outsole: [0, -0.34, 0], midsole: [0, -0.17, 0], eyelets: [0, 0.2, 0], laces: [0, 0.34, 0] }
const explode = q.get('x') === 'stack' ? EXPLODE_STACK : EXPLODE
if (angle === 'exploded') for (const [part, d] of Object.entries(explode)) shoe.parts[part]?.meshes.forEach((m) => m.position.add(new THREE.Vector3(...d)))
// ?ao=<0..1>: ambient-occlusion strength (the baked AO describes the assembled shoe).
if (q.get('ao')) for (const { material } of Object.values(shoe.parts)) material.aoMapIntensity = +q.get('ao')
// ?only=<part,part>: draw only these parts, pixel-aligned with the full render of the same shot.
// The other parts still write depth (and are drawn first), so whatever hides the part in the full
// render hides it here too. Used for the Anatomy highlights and the Design in Motion callouts.
const only = q.get('only')?.split(',')
if (only) {
  const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false })
  for (const [part, { meshes }] of Object.entries(shoe.parts)) {
    if (only.includes(part)) continue
    meshes.forEach((m) => { m.material = depthOnly; m.renderOrder = -1 })
  }
  ground.visible = false
}
const cam = new THREE.PerspectiveCamera(shot.fov, W / H, 0.01, 20)
cam.position.set(...shot.pos)
if (shot.roll) cam.up.set(1, 0, 0)
cam.lookAt(...shot.look)
// Floating shots: the live hero's contact shadow and no shadow-map self-shadowing, exactly as the live scene.
if (shot.contactShadow && !only) {
  r.shadowMap.enabled = false
  const cs = createContactShadow(CONTACT_SHADOW)
  s.add(cs.group)
  s.updateMatrixWorld(true)
  cs.update(r, s)
}
r.render(s, cam)
document.title = 'ready'
