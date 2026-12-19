import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {prune,dedup,textureCompress,weld} from '@gltf-transform/functions';import sharp from 'sharp';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const doc=await io.read('fpsc.glb');const root=doc.getRoot(),buf=root.listBuffers()[0],scene=root.listScenes()[0];
const H=1.86;   // altura del modelo sin gorra (aprox. la del soldado del motor)
const out=[];
for(const n of root.listNodes()){const m=n.getMesh();if(!m)continue;const nm=n.getName().split('_')[0];if(/Skull/.test(nm))continue;const W=n.getWorldMatrix();
 const p=m.listPrimitives()[0],P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),v=[0,0,0];const wp=[],wn=[];
 for(let i=0;i<P.getCount();i++){P.getElement(i,v);wp.push([0,1,2].map(k=>W[k]*v[0]+W[4+k]*v[1]+W[8+k]*v[2]+W[12+k]));N.getElement(i,v);const r=[0,1,2].map(k=>W[k]*v[0]+W[4+k]*v[1]+W[8+k]*v[2]);const l=Math.hypot(...r)||1;wn.push(r.map(x=>x/l))}
 let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(const w of wp)for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],w[k]);mx[k]=Math.max(mx[k],w[k])}
 const cx=(mn[0]+mx[0])/2,cz=(mn[2]+mx[2])/2,s=(/Skeleton/.test(nm)?1.84:2.0)/ (mx[1]-mn[1]) * (/Thug/.test(nm)?0.95:1);
 const pos=new Float32Array(wp.length*3),nor=new Float32Array(wp.length*3);wp.forEach((w,i)=>{pos.set([(w[0]-cx)*s,(w[1]-mn[1])*s,(w[2]-cz)*s],i*3);nor.set(wn[i],i*3)});
 p.setAttribute('POSITION',doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buf));p.setAttribute('NORMAL',doc.createAccessor().setType('VEC3').setArray(nor).setBuffer(buf));
 const me=doc.createMesh(nm).addPrimitive(p);const nd=doc.createNode(nm).setMesh(me);out.push(nd);p.getMaterial().setName(nm)}
for(const n of root.listNodes())if(!out.includes(n))n.dispose();for(const m of root.listMeshes())if(!out.some(n=>n.getMesh()===m))m.dispose();
for(const c of scene.listChildren())scene.removeChild(c);out.sort((a,b)=>a.getName().localeCompare(b.getName(),undefined,{numeric:true}));for(const n of out)scene.addChild(n);
await doc.transform(prune(),dedup(),textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[512,512],quality:80}));
for(const m of root.listMaterials()){m.setMetallicFactor(0);m.setRoughnessFactor(.9)}
await io.write('soldados_fpsc.glb',doc);console.log(out.length,'mallas');
