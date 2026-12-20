// Builds public/models/aerform-01.glb from the original Shopify "MaterialsVariantsShoe" (CC BY 4.0).
//
// Our own derivative work, made directly from the Khronos source file (no third-party split used):
//  1. bakes the node transform, centres the shoe and scales it to length 1 (toe +X, up +Y);
//  2. splits the single primitive into named material regions, using the mesh's own connected
//     components, the "midnight" diffuse texture (outer knit vs lining) and face normals (tread);
//  3. drops the three baked colour textures (colour now comes from src/data/colourways.js);
//  4. removes the embossed "///FOAM" lettering and the slash mark on the tongue patch from the normal map;
//  5. compresses: WebP textures, meshopt geometry.
//
// Run: npm run model
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { prune, dedup, weld, reorder, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { components } from './split-components.mjs';

const SRC = 'assets-src/MaterialsVariantsShoe.glb';
const OUT = 'public/models/aerform-01.glb';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await MeshoptEncoder.ready;
const src = await io.read(SRC);
const root = src.getRoot();

// ---- geometry in world space ----
const node = root.listNodes().find((n) => n.getMesh());
const M = node.getWorldMatrix();
const { prim, groups } = await components(src);
const P = prim.getAttribute('POSITION').getArray();
const N = prim.getAttribute('NORMAL').getArray();
const UV = prim.getAttribute('TEXCOORD_0').getArray();
const I = prim.getIndices().getArray();
const nv = P.length / 3;
const wp = new Float32Array(P.length), wn = new Float32Array(N.length);
for (let i = 0; i < nv; i++) {
  const [x, y, z] = [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
  wp[3 * i] = M[0] * x + M[4] * y + M[8] * z + M[12];
  wp[3 * i + 1] = M[1] * x + M[5] * y + M[9] * z + M[13];
  wp[3 * i + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
  const [a, b, c] = [N[3 * i], N[3 * i + 1], N[3 * i + 2]];
  let nx = M[0] * a + M[4] * b + M[8] * c, ny = M[1] * a + M[5] * b + M[9] * c, nz = M[2] * a + M[6] * b + M[10] * c;
  const l = Math.hypot(nx, ny, nz) || 1;
  wn[3 * i] = nx / l; wn[3 * i + 1] = ny / l; wn[3 * i + 2] = nz / l;
}
// Normalise: centre the bounding box, longest axis -> length 1.
const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], wp[3 * i + k]); hi[k] = Math.max(hi[k], wp[3 * i + k]); }
const size = hi.map((h, k) => h - lo[k]);
const long = size.indexOf(Math.max(...size));
const up = 1; // glTF is Y-up; checked visually with tools/inspect.html
const s = 1 / size[long];
for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) wp[3 * i + k] = (wp[3 * i + k] - (lo[k] + hi[k]) / 2) * s;
console.log('source size', size.map((v) => v.toFixed(3)), 'long axis', 'XYZ'[long]);

// ---- region classification ----
// Components are sorted by triangle count; the counts are asserted so a different source file fails loudly.
const EXPECT = [4900, 2760, 2264, 1680, 920, 672, 640, 640, 640, 640, 576, 576, 480, 480, 480, 480, 480, 480, 480, 480, 480, 480, 336, 336, 320];
if (groups.length !== EXPECT.length || groups.some((g, i) => g.length !== EXPECT[i])) throw new Error('Source mesh changed: component layout differs');

const midnight = root.listTextures().find((t) => t.getName().includes('Midnight'));
const md = await sharp(Buffer.from(midnight.getImage())).raw().toBuffer({ resolveWithObject: true });
const sampleMid = (u, v) => {
  const x = Math.min(md.info.width - 1, Math.max(0, Math.floor(u * md.info.width)));
  const y = Math.min(md.info.height - 1, Math.max(0, Math.floor(v * md.info.height)));
  const o = (y * md.info.width + x) * md.info.channels;
  return [md.data[o], md.data[o + 1], md.data[o + 2]];
};
const triUV = (t) => {
  let u = 0, v = 0;
  for (let k = 0; k < 3; k++) { const i = I[3 * t + k]; u += UV[2 * i] / 3; v += UV[2 * i + 1] / 3; }
  return [u, v];
};
const triNormalY = (t) => {
  // geometric face normal (world space), Y component
  const [a, b, c] = [I[3 * t], I[3 * t + 1], I[3 * t + 2]];
  const e1 = [0, 1, 2].map((k) => wp[3 * b + k] - wp[3 * a + k]);
  const e2 = [0, 1, 2].map((k) => wp[3 * c + k] - wp[3 * a + k]);
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  return n[up] / (Math.hypot(...n) || 1);
};

const regions = {};
const add = (r, t) => (regions[r] ||= []).push(t);
groups.forEach((tris, gi) => {
  for (const t of tris) {
    if (gi === 0) {
      // Upper shell: outer knit is blue in the "midnight" texture, the lining is dark grey.
      const [r, g, b] = sampleMid(...triUV(t));
      add(b > r + 25 && b > 70 ? 'upper' : 'lining', t);
    } else if (gi === 1) add('tongueTrim', t);
    else if (gi === 2) {
      // Outsole = the tread island of the texture atlas (diagonal grip lines in the normal map), facing down.
      const [u, v] = triUV(t);
      add(u < 0.225 && v > 0.425 && triNormalY(t) < 0 ? 'outsole' : 'midsole', t);
    }
    else if (gi === 3) add('tongue', t);
    else if (gi === 4) add('heelTab', t);
    else if (gi === 24) add('heelCounter', t);
    else if (gi >= 6 && gi <= 9) add('accents', t);
    else if (gi >= 14 && gi <= 21) add('eyelets', t);
    else add('laces', t); // 5, 10-13, 22, 23 (constant lace grey in every variant)
  }
});
for (const [r, t] of Object.entries(regions)) console.log(r.padEnd(12), t.length, 'tris');

// ---- textures: clean the normal map, keep ORM ----
const texByName = (n) => root.listTextures().find((t) => t.getName().includes(n));
async function cleanNormal(buf) {
  const img = sharp(buf);
  const { width, height } = await img.metadata();
  let raw = await img.removeAlpha().raw().toBuffer();
  const W = width, C = 3;
  // 1) "///FOAM" on the midsole foam strip: clone the same strip from above, with a feathered edge.
  const box = { x0: 1728, x1: 1818, y0: 738, y1: 1018 }, dy = -300, feather = 10;
  // 2) slash mark on the tongue patch: fill from the plain patch area just to its left (same grain).
  const box2 = { x0: 548, x1: 644, y0: 598, y1: 724 }, dx2 = -0, dy2 = 0;
  const out = Buffer.from(raw);
  const blend = (x, y, sx, sy, w) => {
    for (let k = 0; k < C; k++) {
      const o = (y * W + x) * C + k, so = (sy * W + sx) * C + k;
      out[o] = Math.round(raw[o] * (1 - w) + raw[so] * w);
    }
  };
  for (let y = box.y0; y < box.y1; y++) for (let x = box.x0; x < box.x1; x++) {
    const d = Math.min(x - box.x0, box.x1 - 1 - x, y - box.y0, box.y1 - 1 - y);
    blend(x, y, x, y + dy, Math.min(1, d / feather));
  }
  // Patch: replace with a flat normal plus the patch's own fine grain (taken from a plain area above the mark).
  for (let y = box2.y0; y < box2.y1; y++) for (let x = box2.x0; x < box2.x1; x++) {
    const d = Math.min(x - box2.x0, box2.x1 - 1 - x, y - box2.y0, box2.y1 - 1 - y);
    const w = Math.min(1, d / 8);
    const gx = 600 + ((x - box2.x0) % 30), gy = 740 + ((y - box2.y0) % 24); // plain patch sample
    for (let k = 0; k < C; k++) {
      const o = (y * W + x) * C + k, so = (gy * W + gx) * C + k;
      out[o] = Math.round(raw[o] * (1 - w) + raw[so] * w);
    }
  }
  void dx2; void dy2; void height;
  return out;
}
const normalTex = texByName('normal');
const ormTex = texByName('occlusionRougnessMetalness');
const nMeta = await sharp(Buffer.from(normalTex.getImage())).metadata();
const cleaned = await cleanNormal(Buffer.from(normalTex.getImage()));
const normalWebp = await sharp(cleaned, { raw: { width: nMeta.width, height: nMeta.height, channels: 3 } }).webp({ quality: 92 }).toBuffer();
const ormWebp = await sharp(Buffer.from(ormTex.getImage())).resize(1024).webp({ quality: 88 }).toBuffer();
await sharp(cleaned, { raw: { width: nMeta.width, height: nMeta.height, channels: 3 } }).png().toFile('assets-src/normal-cleaned.png');

// ---- write a fresh document ----
const doc = new Document();
doc.createBuffer();
const nT = doc.createTexture('normal').setImage(normalWebp).setMimeType('image/webp');
const oT = doc.createTexture('orm').setImage(ormWebp).setMimeType('image/webp');
const posA = doc.createAccessor('POSITION').setType('VEC3').setArray(wp);
const norA = doc.createAccessor('NORMAL').setType('VEC3').setArray(wn);
const uvA = doc.createAccessor('TEXCOORD_0').setType('VEC2').setArray(new Float32Array(UV));
const mesh = doc.createMesh('AERFORM_01');
const ORDER = ['upper', 'lining', 'tongue', 'tongueTrim', 'heelCounter', 'heelTab', 'accents', 'eyelets', 'laces', 'midsole', 'outsole'];
for (const r of ORDER) {
  const tris = regions[r];
  const idx = new Uint32Array(tris.length * 3);
  tris.forEach((t, j) => { idx[3 * j] = I[3 * t]; idx[3 * j + 1] = I[3 * t + 1]; idx[3 * j + 2] = I[3 * t + 2]; });
  const mat = doc.createMaterial(r).setBaseColorFactor([0.8, 0.8, 0.8, 1])
    .setNormalTexture(nT).setOcclusionTexture(oT).setMetallicRoughnessTexture(oT).setRoughnessFactor(1).setMetallicFactor(1);
  const p = doc.createPrimitive().setAttribute('POSITION', posA).setAttribute('NORMAL', norA).setAttribute('TEXCOORD_0', uvA)
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(idx)).setMaterial(mat);
  // One mesh per region so each can be moved on its own (exploded view).
  const m = doc.createMesh(r).addPrimitive(p);
  doc.getRoot().listScenes()[0] || doc.createScene('AERFORM_01');
  doc.getRoot().listScenes()[0].addChild(doc.createNode(r).setMesh(m));
}
mesh.dispose();
doc.createExtension(EXTTextureWebP).setRequired(true);
await doc.transform(weld(), dedup({ propertyTypes: ['Accessor', 'Texture', 'Mesh'] }), prune(), reorder({ encoder: MeshoptEncoder }), quantize());
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
doc.getRoot().getAsset().copyright = 'Based on "Materials Variants Shoe" (c) 2021 Shopify, CC BY 4.0. Modified for AERFORM (segmented, recoloured, cleaned). See CREDITS.md.';
await io.write(OUT, doc);
const fs = await import('fs');
console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0), 'KB');
