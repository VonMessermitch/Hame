// Uso: cd <carpeta con node_modules de @gltf-transform/{core,extensions,functions}, meshoptimizer y sharp> && node convertir_flak88.mjs 0.3 flak88_rig.glb 512   (lee in.glb = GLB original de Sketchfab)
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {metalRough,simplify,weld,prune,dedup,textureCompress,quantize} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const doc=await io.read('in.glb');
await doc.transform(metalRough());
const S=1.75,AX=[-0.49,0.02],TRUN=[-0.40,1.01],BORE=1.11,YAWY=0.9;
// modelo -> juego: centrar en eje de giro, rotar -90° (cañón a +z), escalar
const toG=w=>[-(w[2]-AX[1])*S, w[1]*S, (w[0]-AX[0])*S];
const rotN=n=>[-n[2],n[1],n[0]];
const PIV={base:[0,0,0],yaw:[0,YAWY,0]};PIV.pitch=[0,TRUN[1]*S,(TRUN[0]-AX[0])*S];PIV.barrel=PIV.pitch;
const root=doc.getRoot(),buf=root.listBuffers()[0],scene=root.listScenes()[0];
const parts={base:[],yaw:[],pitch:[],barrel:[]};
for(const n of root.listNodes()){const m=n.getMesh();if(!m)continue;const W=n.getWorldMatrix();
 for(const p of m.listPrimitives()){const mat=p.getMaterial(),nm=mat.getName();const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),U=p.getAttribute('TEXCOORD_0'),I=p.getIndices();
  const wp=[];const v=[0,0,0];for(let i=0;i<P.getCount();i++){P.getElement(i,v);wp.push([0,1,2].map(k=>W[k]*v[0]+W[4+k]*v[1]+W[8+k]*v[2]+W[12+k]))}
  const wn=[];for(let i=0;i<N.getCount();i++){N.getElement(i,v);const r=[0,1,2].map(k=>W[k]*v[0]+W[4+k]*v[1]+W[8+k]*v[2]);const l=Math.hypot(...r)||1;wn.push(r.map(x=>x/l))}
  const G={};const idx=I.getArray();
  for(let t=0;t<idx.length;t+=3){const a=idx[t],b=idx[t+1],c=idx[t+2];const cx=(wp[a][0]+wp[b][0]+wp[c][0])/3,cy=(wp[a][1]+wp[b][1]+wp[c][1])/3,cz=(wp[a][2]+wp[b][2]+wp[c][2])/3;
   let g;if(nm.startsWith('Mat_pied'))g='base';else if(nm==='mat_sous_haut')g=(cx<-0.8&&cy>0.72)?'pitch':'yaw';else g=(Math.hypot(cy-BORE,cz-0.0)<0.1&&cx>-0.25)?'barrel':'pitch';
   (G[g]=G[g]||[]).push(a,b,c)}
  for(const g in G){const used=[...new Set(G[g])],map=new Map(used.map((o,i)=>[o,i]));const pv=PIV[g];
   const pos=new Float32Array(used.length*3),nor=new Float32Array(used.length*3),uv=new Float32Array(used.length*2);
   used.forEach((o,i)=>{const q=toG(wp[o]);pos.set([q[0]-pv[0],q[1]-pv[1],q[2]-pv[2]],i*3);nor.set(rotN(wn[o]),i*3);U.getElement(o,v);uv.set([v[0],v[1]],i*2)});
   const ind=new Uint32Array(G[g].map(o=>map.get(o)));
   const np=doc.createPrimitive().setMaterial(mat).setIndices(doc.createAccessor().setType('SCALAR').setArray(ind).setBuffer(buf))
    .setAttribute('POSITION',doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buf)).setAttribute('NORMAL',doc.createAccessor().setType('VEC3').setArray(nor).setBuffer(buf)).setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setArray(uv).setBuffer(buf));
   parts[g].push(np)}}}
for(const n of root.listNodes())n.dispose();for(const m of root.listMeshes())m.dispose();
const rootN=doc.createNode('flak88');scene.addChild(rootN);
for(const g in parts){const me=doc.createMesh('f88_'+g);parts[g].forEach(p=>me.addPrimitive(p));const nd=doc.createNode('f88_'+g).setMesh(me).setTranslation(PIV[g]);rootN.addChild(nd)}
await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:+process.argv[2]||0.3,error:0.002,lockBorder:false}),dedup(),prune(),
 textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[+process.argv[4]||512,+process.argv[4]||512],quality:78}));
for(const m of root.listMaterials()){m.setMetallicFactor(.15);m.setRoughnessFactor(.85);m.setNormalScale?.(1)}
for(const me of root.listMeshes()){let t=0;for(const p of me.listPrimitives())t+=p.getIndices().getCount()/3;console.log(me.getName(),me.listPrimitives().length,'prims',t,'tris')}
console.log('pivots',JSON.stringify(PIV));
for(const t of root.listTextures())console.log(t.getMimeType(),t.getImage().length);
await io.write(process.argv[3]||'f88.glb',doc);
