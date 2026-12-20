// Analysis only: connected components of the source shoe + per-component colour stats from the 3 variant textures.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read('assets-src/MaterialsVariantsShoe.glb');
const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
const pos = prim.getAttribute('POSITION').getArray(), uv = prim.getAttribute('TEXCOORD_0').getArray(), nrm = prim.getAttribute('NORMAL').getArray();
const idx = prim.getIndices().getArray();
const nv = pos.length/3, nt = idx.length/3;
// weld by position so UV seams don't split components
const key = i => `${pos[3*i].toFixed(5)},${pos[3*i+1].toFixed(5)},${pos[3*i+2].toFixed(5)}`;
const map = new Map(), wid = new Int32Array(nv);
for (let i=0;i<nv;i++){const k=key(i); if(!map.has(k)) map.set(k,map.size); wid[i]=map.get(k);}
const par = new Int32Array(map.size).map((_,i)=>i);
const f = x => { while(par[x]!==x){par[x]=par[par[x]];x=par[x];} return x; };
for (let t=0;t<nt;t++){const a=f(wid[idx[3*t]]),b=f(wid[idx[3*t+1]]),c=f(wid[idx[3*t+2]]); par[b]=a; par[f(c)]=a;}
const tex = {};
for (const n of ['diffuseStreet','diffuseBeach','diffuseMidnight']) {
  const img = doc.getRoot().listTextures().find(t=>t.getName().startsWith(n)) || doc.getRoot().listTextures().find(t=>(t.getURI()+t.getName()).includes(n));
  const { data, info } = await sharp(Buffer.from(img.getImage())).raw().toBuffer({resolveWithObject:true});
  tex[n] = { data, w: info.width, h: info.height, c: info.channels };
}
console.log('textures', doc.getRoot().listTextures().map(t=>t.getName()));
const sample=(T,u,v)=>{const x=Math.min(T.w-1,Math.max(0,Math.floor(u*T.w))),y=Math.min(T.h-1,Math.max(0,Math.floor(v*T.h)));const o=(y*T.w+x)*T.c;return [T.data[o],T.data[o+1],T.data[o+2]];};
const comps = new Map();
let min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];
for (let i=0;i<nv;i++) for(let k=0;k<3;k++){min[k]=Math.min(min[k],pos[3*i+k]);max[k]=Math.max(max[k],pos[3*i+k]);}
for (let t=0;t<nt;t++){
  const r=f(wid[idx[3*t]]); if(!comps.has(r)) comps.set(r,{tris:0,c:{diffuseStreet:[0,0,0],diffuseBeach:[0,0,0],diffuseMidnight:[0,0,0]},cy:0,cz:0,cx:0});
  const C=comps.get(r); C.tris++;
  let u=0,v=0; for(let k=0;k<3;k++){const i=idx[3*t+k];u+=uv[2*i]/3;v+=uv[2*i+1]/3;C.cx+=pos[3*i]/3;C.cy+=pos[3*i+1]/3;C.cz+=pos[3*i+2]/3;}
  for (const n in tex){const s=sample(tex[n],u,v);for(let k=0;k<3;k++)C.c[n][k]+=s[k];}
}
console.log('verts',nv,'tris',nt,'bbox',min.map(x=>x.toFixed(3)),max.map(x=>x.toFixed(3)));
const out=[...comps.values()].sort((a,b)=>b.tris-a.tris).map(C=>({tris:C.tris, ctr:[C.cx,C.cy,C.cz].map(x=>(x/C.tris).toFixed(3)).join(','), street:C.c.diffuseStreet.map(x=>Math.round(x/C.tris)).join(','), beach:C.c.diffuseBeach.map(x=>Math.round(x/C.tris)).join(','), midnight:C.c.diffuseMidnight.map(x=>Math.round(x/C.tris)).join(',')}));
console.log('components', out.length); console.table(out.slice(0,40));
