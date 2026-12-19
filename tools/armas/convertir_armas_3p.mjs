/* Armas para tercera persona (NPC): versión liviana de los GLB de primera persona.
   Une mallas por material, simplifica con meshoptimizer, deja sólo el color base a 256 px JPEG y conserva
   los nodos vacíos de referencia (agarre_palma, agarre_guardamanos, boca) que usa recursos/armas/armas_3p.js.
   Uso: node tools/armas/convertir_armas_3p.mjs   (necesita @gltf-transform/core|extensions|functions, meshoptimizer, sharp) */
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {prune,dedup,flatten,join,weld,simplify,textureCompress} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';
const D='assets/models/weapons/', io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const L={veyrn_v98:.55,eisenmark_c10_22:.4,veyrn_vmg19:.5,veyrn_sturm_v22k:.45,sable_caballeria:.25};
await MeshoptSimplifier.ready;
for(const [f,ratio] of Object.entries(L)){const doc=await io.read(D+f+'.glb');const r=doc.getRoot();
 const refs={};for(const n of r.listNodes()){const nm=n.getName();if(/^(agarre_palma|agarre_guardamanos|agarre_cargador|boca|punta_culata)$/.test(nm)){const w=n.getWorldMatrix();refs[nm]=[w[12],w[13],w[14]].map(x=>+x.toFixed(4))}}
 for(const m of r.listMaterials()){m.setNormalTexture(null);m.setMetallicRoughnessTexture(null);m.setOcclusionTexture(null);m.setEmissiveTexture(null);m.setMetallicFactor(0);m.setRoughnessFactor(.85)}
 await doc.transform(flatten(),join({keepNamed:false}),weld({tolerance:.0005}),simplify({simplifier:MeshoptSimplifier,ratio,error:.004}),prune(),dedup(),textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[256,256],quality:78}));
 r.listScenes()[0].setExtras({refs});
 let t=0;for(const m of r.listMeshes())for(const p of m.listPrimitives())t+=p.getIndices().getCount()/3;
 await io.write(D+'3p/'+f+'_3p.glb',doc);console.log(f,'tris',t,'mallas',r.listMeshes().length,JSON.stringify(refs))}
