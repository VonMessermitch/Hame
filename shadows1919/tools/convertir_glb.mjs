/* Convierte los GLB pesados de assets/models/gai a la versión liviana de Shadows of 1919: una textura de color chica, simplificados,
   ejes del juego (-z boca, +y arriba) y metros. Necesita @gltf-transform/{core,extensions,functions}, meshoptimizer y sharp.
   Uso: node convertir_glb.mjs <raíz del repo> <salida> */
import { NodeIO, getBounds } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, flatten, join, weld, simplify, textureCompress } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp';
const [, , R, SAL] = process.argv, D = R + '/assets/models/gai/', io = new NodeIO().registerExtensions(ALL_EXTENSIONS); await MeshoptSimplifier.ready;
/* giro: filas = ejes de salida (x,y,z) en función de los de la fuente · largo en metros */
const L = {
  fusil_m95: ['mannlicher_m95_infanterie_repetier-gewehr_m.95', 'boca-x', 1.27, .2, 256], fusil_berthier: ['free_french_berthier_rifle_ww1-ww2_weapon', 'boca+x', 1.3, .08, 512],
  pistola_m12: ['steyr_hahn_m1912_m12_hand_gun', 'boca+x', .216, .4, 256], granada: ['stielhandgranate_-_german_grenade', null, .36, .22, 128], via: ['gleisabschnitt__wwii_railway', null, 0, .9, 512] };
for (const [n, [f, giro, largo, r, tx]] of Object.entries(L)) {
  const doc = await io.read(D + f + '.glb'), root = doc.getRoot(); for (const a of root.listAnimations()) a.dispose();
  for (const m of root.listMaterials()) { m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null).setMetallicFactor(0).setRoughnessFactor(.85); for (const e of m.listExtensions()) e.dispose(); }
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) for (const s of p.listSemantics()) if (!/POSITION|NORMAL|TEXCOORD_0/.test(s)) p.setAttribute(s, null);
  const sc = root.listScenes()[0], b = getBounds(sc), s = b.max.map((v, i) => v - b.min[i]), k = largo ? largo / Math.max(...s) : 1, c = b.max.map((v, i) => (v + b.min[i]) / 2);
  const g = doc.createNode('raiz').setScale([k, k, k]); if (giro) g.setRotation([0, giro === 'boca-x' ? -Math.SQRT1_2 : Math.SQRT1_2, 0, Math.SQRT1_2]); const h = doc.createNode('c').setTranslation(c.map(v => -v)); for (const q of sc.listChildren()) h.addChild(q); g.addChild(h); sc.addChild(g);
  await doc.transform(flatten(), join({ keepNamed: false }), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: r, error: .006 }), prune(), dedup(), textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [tx, tx], quality: 80 }));
  if (n === 'fusil_berthier') for (const x of root.listTextures()) { const { data, info } = await sharp(Buffer.from(x.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }); for (let i = 0; i < data.length; i += 3) if (data[i] > 95 && data[i + 1] > 70) { const q = (data[i] * .3 + data[i + 1] * .6 + data[i + 2] * .1) * .5; data[i] = q; data[i + 1] = q; data[i + 2] = q * 1.06; } x.setImage(await sharp(data, { raw: info }).jpeg({ quality: 82 }).toBuffer()); }   // el herraje venía dorado: acero pavonado
  let t = 0; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) t += p.getIndices().getCount() / 3; await io.write(`${SAL}/${n}.glb`, doc); const e = getBounds(root.listScenes()[0]); console.log(n, 'tris', t, 'mat', root.listMaterials().length, 'fuente', s.map(v => v.toFixed(2)).join(), '->', e.min.map(v => v.toFixed(3)).join(), e.max.map(v => v.toFixed(3)).join());
}
