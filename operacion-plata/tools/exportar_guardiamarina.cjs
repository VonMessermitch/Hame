/* Guarda el guardiamarina como recurso: recursos/guardiamarina/guardiamarina.glb (malla, esqueleto, pesos, fusil y movimientos), con sus láminas originales adentro.
   Uso: python3 build.py && node tools/exportar_guardiamarina.cjs      (necesita playwright; reusa exportar.cjs y exportar_soldados.cjs) */
const LIB = require('./solo_libres.cjs'), { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http'), A = path.dirname(__dirname), R = path.join(A, 'recursos', 'guardiamarina');
const X = fs.readFileSync(path.join(__dirname, 'exportar.cjs'), 'utf8'), base = X.slice(X.indexOf('  JUEGO.manual = 1'), X.indexOf('  iniciar(4, 0)')), Y = fs.readFileSync(path.join(__dirname, 'exportar_soldados.cjs'), 'utf8');
let G = Y.slice(Y.indexOf('function guarda('), Y.indexOf("if (process.argv[2] === 'junta')"));
const cambia = (a, b) => { if (G.split(a).length !== 2) throw Error('cambió exportar_soldados.cjs: ' + a); G = G.replace(a, () => b); };
/* un movimiento más, con el cuerpo en la pose en que se pegó a los huesos */
cambia('  const e = nuevo(); U.c = c0;', "  { const e = nuevo(); e.g.updateMatrixWorld(true); for (const o of [e.g.inn, e.g.H.pel]) { o.position.set(0, 0, 0); o.quaternion.set(0, 0, 0, 1); o.scale.set(1, 1, 1); } e.g.malla.skeleton.pose(); const f = foto(e); C.push(graba('reposo', [f, f], 1)); quitarEnt(e); }\n  const e = nuevo(); U.c = c0;");
cambia('  const g = e.g; g.name = n;', '  e.g.malla.geometry = e.g.gm.c; const g = e.g; g.name = n;');
cambia('map: new T.CanvasTexture(cv), skinning: true', 'map: TEX[334], skinning: true');
/* pone las láminas del juego sin recomprimir, más el relieve y la aspereza */
async function laminas(b, p) {
  const nj = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + nj).toString()), bin = b.slice(28 + nj), mt = J.materials.find((m) => m.name === 'uniforme'), B = J.bufferViews.map((v) => bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)), lee = (f) => fs.readFileSync(path.join(A, 'modelos', f + '.jpg'));
  /* la hoja de brillo ya es aspereza: glTF la quiere en el verde, con el metal (azul) en cero */ const da = (f) => p.evaluate(async (u) => { const i = new Image(); i.src = 'data:image/jpeg;base64,' + u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); { const d = x.getImageData(0, 0, c.width, c.height), q = d.data; for (let k = 0; k < q.length; k += 4) { q[k] = 255; q[k + 2] = 0; } x.putImageData(d, 0, 0); } return c.toDataURL('image/jpeg', .93).split(',')[1]; }, lee(f).toString('base64')).then((s) => Buffer.from(s, 'base64'));
  const im = J.textures[mt.pbrMetallicRoughness.baseColorTexture.index].source; B[J.images[im].bufferView] = lee('skin_gmar_1'); J.images[im].name = 'skin_gmar_1'; const mas = (n, u) => { B.push(u); J.bufferViews.push({ buffer: 0 }); J.images.push({ name: n, mimeType: 'image/jpeg', bufferView: B.length - 1 }); J.textures.push({ sampler: 0, source: J.images.length - 1 }); return { index: J.textures.length - 1 }; };
  mt.normalTexture = mas('relieve_gmar', lee('relieve_gmar')); mt.pbrMetallicRoughness.metallicRoughnessTexture = mas('aspereza_gmar', await da('brillo_gmar')); mt.pbrMetallicRoughness.roughnessFactor = 1;
  /* las otras dos caras, como variantes del mismo material */
  const V = [mt]; for (const k of [2, 3]) { const m = JSON.parse(JSON.stringify(mt)); m.name = 'uniforme_cara_' + k; m.pbrMetallicRoughness.baseColorTexture = mas('skin_gmar_' + k, lee('skin_gmar_' + k)); V.push(m); J.materials.push(m); }
  J.extensionsUsed = [...(J.extensionsUsed || []), 'KHR_materials_variants']; J.extensions = { KHR_materials_variants: { variants: [1, 2, 3].map((k) => ({ name: 'cara ' + k })) } }; for (const me of J.meshes) for (const q of me.primitives) if (J.materials[q.material] === mt) q.extensions = { KHR_materials_variants: { mappings: V.map((m, k) => ({ material: J.materials.indexOf(m), variants: [k] })) } };
  J.asset.copyright = 'Cuerpo: Blush Bunny Girl, «Character models from FPS Creator Classic», CC BY 4.0. Fusil: Vasikle, «Mannlicher M95», CC BY 4.0. Uniforme: Operación Plata'; J.asset.copyright += '.' + LIB.credito; J.asset.generator = 'Operación Plata, exportar_guardiamarina.cjs';
  let n = 0; const P = []; B.forEach((u, i) => { J.bufferViews[i].byteOffset = n; J.bufferViews[i].byteLength = u.length; P.push(u, Buffer.alloc(-u.length & 3)); n += u.length + (-u.length & 3); }); J.buffers[0].byteLength = n; let js = Buffer.from(JSON.stringify(J)); js = Buffer.concat([js, Buffer.alloc(-js.length & 3, 32)]);
  const h = Buffer.alloc(20), c = Buffer.alloc(8); [0x46546C67, 2, 28 + js.length + n, js.length, 0x4E4F534A].forEach((v, i) => h.writeUInt32LE(v, i * 4)); c.writeUInt32LE(n, 0); c.writeUInt32LE(0x004E4942, 4); return Buffer.concat([h, js, c, ...P]);
}
(async () => {
  const sv = http.createServer((q, r) => { try { r.end(fs.readFileSync(path.join(A, path.normalize('/' + decodeURIComponent(q.url.split('?')[0]))))); } catch (e) { r.statusCode = 404; r.end(); } }); await new Promise((ok) => sv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 200 } }); p.on('pageerror', (e) => console.log('ERROR', e.message));
  try {
    await LIB.corta(p); await p.goto('http://127.0.0.1:' + sv.address().port + '/index.html?d'); await p.waitForFunction('typeof JUEGO!=="undefined"&&JUEGO.listo', null, { timeout: 60000 });
    const r = await p.evaluate('(async()=>{' + base + "await pideOri(['skins_gmar']);ORI.fijo=1;iniciar(4,0);for(let i=0;i<5;i++)paso(1/30);await pideOri(['skins_gmar']);vaciar();MUN.alt=()=>0;if(!gmarOn())throw Error('faltan las láminas');" + LIB.codigo + G + ";guarda(['guardiamarina','Guardiamarina de Prefectura','guardiamarina','s_GmASoldier3p','fusil']);return SAL.guardiamarina})()");
    const u = await laminas(Buffer.from(r.b64, 'base64'), p); fs.mkdirSync(R, { recursive: true }); fs.writeFileSync(path.join(R, 'guardiamarina.glb'), u); console.log(r.info.tri, 'tri', u.length >> 10, 'KB', r.info.medida.join(' × '), r.info.clips.join(' '));
  } finally { await b.close(); sv.close(); }
})().catch((e) => { console.log(e.message); process.exitCode = 1; });
