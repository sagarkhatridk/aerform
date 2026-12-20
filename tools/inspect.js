
import * as THREE from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
const r=new THREE.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true}); const s=new THREE.Scene(); s.background=new THREE.Color('#ddd');
s.add(new THREE.HemisphereLight(0xffffff,0x666666,2.2)); const d=new THREE.DirectionalLight(0xffffff,1.5); d.position.set(2,3,2); s.add(d);
const cam=new THREE.PerspectiveCamera(30,1.6,0.1,100);
const q=new URLSearchParams(location.search); const view=q.get('v')||'side', only=q.get('only');
const g=await new GLTFLoader().loadAsync('/assets-src/debug-components.glb'); const root=g.scene;
const pal=['#e6194b','#3cb44b','#ffe119','#4363d8','#f58231','#911eb4','#46f0f0','#f032e6','#bcf60c','#fabebe','#008080','#e6beff','#9a6324','#fffac8','#800000','#aaffc3','#808000','#ffd8b1','#000075','#808080','#ffffff','#000000','#a9a9a9','#00ff7f','#ff1493'];
const labels=[];
root.traverse(o=>{ if(o.isMesh){ const i=+o.geometry.userData?.name?.slice?.(1); } });
let k=0; root.traverse(o=>{ if(o.isMesh){ const n=k++; o.material=new THREE.MeshStandardMaterial({color:pal[n%pal.length],roughness:.6,side:THREE.DoubleSide}); o.visible= only==null || only.split(',').includes(String(n)); labels.push([n,o]); } });
s.add(root); root.updateMatrixWorld(true); const bb=new THREE.Box3().setFromObject(root); const sz=bb.getSize(new THREE.Vector3()).length(); const cc=bb.getCenter(new THREE.Vector3()); root.position.sub(cc); root.updateMatrixWorld(true); const SC=sz/2.3;
const P={side:[0,0.3,4.2],other:[0,0.3,-4.2],top:[0,4.5,0.01],bottom:[0,-4.5,0.01],front:[4.5,0.4,0],back:[-4.5,0.4,0],three:[2.6,1.6,3]};
cam.position.set(...P[view].map(x=>x*SC)); cam.lookAt(0,0,0); r.render(s,cam);
const ctx=document.createElement('canvas'); // label overlay
const o=document.createElement('div'); o.style.cssText='position:absolute;inset:0;font:bold 18px monospace'; document.body.appendChild(o);
for(const [n,c] of labels){ if(only!=null && !only.split(',').includes(String(n))) continue; const v=new THREE.Box3().setFromObject(c).getCenter(new THREE.Vector3()).project(cam); const e=document.createElement('span'); e.textContent=n; e.style.cssText=`position:absolute;left:${(v.x+1)/2*1600}px;top:${(1-v.y)/2*1000}px;background:#000c;color:#fff;padding:1px 4px`; o.appendChild(e);}
document.title='ready';
