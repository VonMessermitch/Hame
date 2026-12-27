/* CERCANÍA · de cerca se dibuja el modelo del autor, entero; de lejos, donde ya no se distingue, su copia liviana. Así los originales pesados entran en el teléfono.
   Vale para los objetos (Obra.mod), las armas de los soldados y los cuerpos chilenos, que traen casi cien mil triángulos cada uno. */
'use strict';
const LOD = { L: new Set(), min: 2500, k: 0, ult: {}, cu: {}, tex: [], n: 0, /* piedra y nieve repetidas de a decenas: el detalle deja de verse antes de lo que diría su tamaño */ tope: { q_roca: 1.1, q_roca_n: 1.1, q_nieve: 1, /* las piezas de Tripo tienen de diez a treinta mil triángulos y se repiten por todo el frente */ r_bolsas: .5, r_muro: .55, r_carga: .6, r_carro: .6, r_muebles: .6, r_esquina: .6, r_escombros: .6, r_adoquines: .6, f_sacos: .55, f_cajon: .7, f_fogon: .7, f_carreta: .6 } };
const conLod = (n) => n[0] !== 'c' && CAB[n].ori && CAB[n].tri > LOD.min && ORI.liv[n];
function copiaDe(M, tono) { const g = new T.Group(); for (const m of M.p[0].m) g.add(new T.Mesh(geoDe(m), mat(m.m, tono))); return g; }
/* grupo con las dos versiones; sirve igual quieto o en la mano de alguien */
function dosDistancias(n, tono) { const g = new T.Group(), a = copiaDe(CAB[n], tono), b = copiaDe(ORI.liv[n], tono); g.name = 'lod'; g.userData.n = n; g.userData.t = LOD.tope[n] || 6; g.userData.r = hyp(...tamano(n).getSize(_va).toArray()) / 2; g.userData.c = tamano(n).getCenter(_vb).toArray(); for (const m of a.children) { m._lz = 1; m.castShadow = false; m.receiveShadow = !m.material.transparent; } for (const m of b.children) m.frustumCulled = true; g.add(a, b); a.visible = false; g.p = { raiz: g }; LOD.L.add(g); return g; }
const modeloL = (n) => conLod(n) ? dosDistancias(n) : modelo(n);
/* de cerca la copia liviana no se ve, pero sigue dando la sombra: así la malla entera se dibuja una sola vez. Va apenas encogida para no manchar al original */
const SOMB = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, fog: false }), SOMBP = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, fog: false, skinning: true });
function cambiaLod(g, on) { const [a, b] = g.children, k = on ? .975 : 1; a.visible = on; for (const m of b.children) { if (on) { m.matL = m.material; m.material = SOMB; } else if (m.matL) m.material = m.matL; } b.scale.setScalar(k); b.position.fromArray(g.userData.c).multiplyScalar(1 - k); b.updateMatrix(); }
/* una copia de un grupo ya armado (los tramos del canal) también tiene que entrar en la lista */
function anotaLod(g) { g.traverse((o) => { if (o.name === 'lod') { for (const m of o.children[0].children) { m._lz = 1; m.castShadow = false; } LOD.L.add(o); } }); return g; }
const _ld = new T.Vector3(), _lw = new T.Vector3(), _lf = new T.Vector3();
function pasoLod(ya) {
  if (!ya && LOD.k++ % 6) return; const D = [26, 38, 60][CAL.v], C = _lw.setFromMatrixPosition(CAM.matrixWorld);
  for (const g of LOD.L) { let p = g, v = 1; while (p.parent) { v = v && p.visible; p = p.parent; } if (p !== ESC && p !== CAM) { if (LOD.k % 60 === 1 && g.visto) LOD.L.delete(g); continue; } g.visto = 1; if (!v) continue; const e = g.matrixWorld.elements, s = hyp(e[0], e[1], e[2]), d = _ld.fromArray(g.userData.c).applyMatrix4(g.matrixWorld).distanceTo(C) - g.userData.r * s, m = D * cl(Math.pow(g.userData.r * s / 1.2, .6), .5, g.userData.t), on = d < (g.children[0].visible ? m + 2.5 : m); if (on !== g.children[0].visible) cambiaLod(g, on); if (on) LOD.ult[g.userData.n] = RELOJ; }
  if (LOD.k % 120 < 6) liberaTex();
  pasoCuerpos(C); pasoKits(C);
}
/* las texturas grandes de lo que quedó lejos hace rato dejan la memoria de video; si se vuelve, entran de nuevo solas. Solo modelos que nunca van sueltos */
const LIBERA = ['q_camion', 'q_camion_r', 'q_cama', 'q_estufa', 'q_deposito', 'k_tranvia', 'k_neo', 'k_neo_e', 'k_carreta', 'k_rancho'];
function liberaTex() { const V = {}; for (const n of LIBERA) if (ORI_T[n] && LOD.ult[n] !== undefined) V[ORI_T[n].f] = Math.max(V[ORI_T[n].f] || 0, LOD.ult[n]); for (const n of LIBERA) { if (LOD.ult[n] === undefined || !ORI.on[n] || RELOJ - V[ORI_T[n].f] < 15) continue; delete LOD.ult[n]; for (const m of CAB[n].p[0].m) { const x = MAT[m.m]; for (const k in x) if (x[k] && x[k].isTexture && x[k] !== ORI.env) x[k].dispose(); } } }
/* cuerpos: el original se lo llevan los que están más cerca y delante de la cámara; comparte esqueleto con el liviano */
function pasoCuerpos(C) {
  if (!LOD.n && LOD.hd !== 1) return; const D = [6, 9, 13][CAL.v], N = [1, 2, 3][CAL.v], Q = []; CAM.getWorldDirection(_lf);
  for (const e of ENT) { const g = e.g; if (!g || !g.malla || !LOD.cu[g.nom]) continue; _ld.setFromMatrixPosition(g.malla.matrixWorld); _ld.y += .9; _ld.sub(C); const d = _ld.length(), cer = g.malla.geometry === LOD.cu[g.nom].geo; if (g.visible && d < (cer ? D + 1 : D) && (d < 1.5 || _ld.dot(_lf) > d * .3)) Q.push([d - (cer ? .7 : 0), g]); else if (cer) cuerpoCerca(g, 0); }
  Q.sort((a, b) => a[0] - b[0]).forEach(([, g], i) => cuerpoCerca(g, i < N));
}
function cuerpoCerca(g, on) { const c = LOD.cu[g.nom], m = g.malla; if (on === (m.geometry === c.geo) || !on && !g.liv || on && c.vale && !c.vale(g)) return; if (on) { g.liv = [m.geometry, m.material]; m.geometry = c.geo; m.material = c.mat ? c.mat(g) : telaMat(c.m, g.uni, 0); m._lz = 1; m.castShadow = false; m.receiveShadow = true; if (!g.som2) { const q = g.som2 = new T.SkinnedMesh(g.liv[0], SOMBP); q.bind(m.skeleton, m.bindMatrix); q.frustumCulled = m.frustumCulled; q._lz = 1; q.castShadow = true; m.parent.add(q); } g.som2.visible = true; } else { [m.geometry, m.material] = g.liv; m.castShadow = true; g.som2.visible = false; } }
/* modelos/soldados_chile.bin (tools/soldados_chile.py DIR completo): la malla entera con los pesos ya medidos, y sus dos texturas de 2048 */
async function bajaCuerpos() {
  if (LOD.n) return; const r = await fetch('modelos/soldados_chile.bin'); if (!r.ok) throw Error('soldados ' + r.status); const b = await abreGz(await r.arrayBuffer()), h = new DataView(b).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h)));
  const X = await Promise.all(J.tex.map((f) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; ok(t); }; i.onerror = () => no(Error(f)); i.src = 'modelos/' + f; })));
  X.forEach((t, i) => { TEX[200 + i] = t; });
  for (const k in J.c) {
    const q = J.c[k], M = CAB[k], n = q.n, P = new Uint16Array(b, q.P, n * 3), N = new Int8Array(b, q.N, n * 3), U = new Uint16Array(b, q.U, n * 2), p = new Float32Array(n * 3), nn = new Float32Array(n * 3), u = new Float32Array(n * 2); for (let i = 0; i < n * 3; i++) { p[i] = q.lo[i % 3] + P[i] / 65535 * q.es[i % 3]; nn[i] = N[i] / 127; } for (let i = 0; i < n * 2; i++) u[i] = U[i] / 65535;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3)); g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(b, q.C, n * 3).slice(), 3, true)); g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(new Uint8Array(b, q.J, n * 4)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(b, q.W, n * 4).slice(), 4, true)); g.setIndex(new T.BufferAttribute(new Uint32Array(b, q.I, q.k), 1));
    /* mismas articulaciones que el cuerpo liviano, así el esqueleto sirve para los dos */ const Jn = junturas(JSON.parse(JSON.stringify(M.J))), M2 = { piel: { nv: 1 }, J: Jn }; M2.nom = k; pesar(g, Jn, M2, 0); abreBoca(g, Jn, M2); pielCara(g, Jn, M2); const c = g.attributes.color, y = g.attributes.position; for (let i = 0; i < c.count; i++) if (y.getY(i) > Jn.neck[1] + .01 && y.getY(i) < Jn.neck[1] + .2 && y.getZ(i) > -.12 && Math.abs(y.getX(i)) < .13 || y.getY(i) < .37) c.setX(i, 0);
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.9); LOD.cu[k] = { geo: g, m: 't' + (200 + q.t) }; await new Promise((ok) => setTimeout(ok)); }
  LOD.n = 1;
}
function sueltaCuerpos() { for (const e of ENT) if (e.g && e.g.liv && LOD.cu[e.g.nom] && !LOD.cu[e.g.nom].hd) cuerpoCerca(e.g, 0); for (const k in LOD.cu) { if (LOD.cu[k].hd) continue; LOD.cu[k].geo.dispose(); for (const id in PIEL) if (id.startsWith(LOD.cu[k].m)) { PIEL[id].dispose(); delete PIEL[id]; } } for (const i of [200, 201]) if (TEX[i]) { TEX[i].dispose(); delete TEX[i]; } for (const k in LOD.cu) if (!LOD.cu[k].hd) delete LOD.cu[k]; LOD.n = 0; }
{ const p0 = pasoLuz; pasoLuz = function (dt) { pasoLod(); return p0(dt); }; }
