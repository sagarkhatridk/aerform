// Splits the single Shopify shoe primitive into one primitive per connected component (welded by position).
// Writes assets-src/debug-components.glb (analysis only).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
export async function components(doc){
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const pos = prim.getAttribute('POSITION').getArray(); const idx = prim.getIndices().getArray();
  const nv=pos.length/3, nt=idx.length/3, map=new Map(), wid=new Int32Array(nv);
  for(let i=0;i<nv;i++){const k=`${pos[3*i].toFixed(5)},${pos[3*i+1].toFixed(5)},${pos[3*i+2].toFixed(5)}`; if(!map.has(k))map.set(k,map.size); wid[i]=map.get(k);}
  const par=new Int32Array(map.size).map((_,i)=>i); const f=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x];}return x;};
  for(let t=0;t<nt;t++){const a=f(wid[idx[3*t]]); par[f(wid[idx[3*t+1]])]=a; par[f(wid[idx[3*t+2]])]=a;}
  const groups=new Map(); for(let t=0;t<nt;t++){const r=f(wid[idx[3*t]]); if(!groups.has(r))groups.set(r,[]); groups.get(r).push(t);}
  return { prim, groups:[...groups.values()].sort((a,b)=>b.length-a.length) };
}
if (process.argv[1].endsWith('split-components.mjs')) {
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc=await io.read('assets-src/MaterialsVariantsShoe.glb');
  const { prim, groups } = await components(doc);
  const idx=prim.getIndices().getArray(); const mesh=doc.getRoot().listMeshes()[0];
  groups.forEach((tris,i)=>{
    const p=prim.clone(); const a=new Uint32Array(tris.length*3); tris.forEach((t,j)=>{a[3*j]=idx[3*t];a[3*j+1]=idx[3*t+1];a[3*j+2]=idx[3*t+2];});
    p.setIndices(doc.createAccessor().setType('SCALAR').setArray(a)); p.setName('c'+i); mesh.addPrimitive(p);
  });
  mesh.removePrimitive(prim);
  await io.write('assets-src/debug-components.glb', doc); console.log('wrote', groups.length);
}
