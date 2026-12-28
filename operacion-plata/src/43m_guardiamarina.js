/* GUARDIAMARINA · conscripto de Prefectura: gorra de marinero blanca con cinta y leyenda, blusa azul con cuello de tres vivos, pañuelo negro, cinturón y polainas de lona blanca.
   Malla y láminas: tools/guardiamarina.py. Base: Soldier3 de Blush Bunny Girl (CC BY 4.0). Del cuerpo del juego quedan la cabeza, la boca, los ojos y las manos (con sus gestos); toda la ropa es malla
   nueva pegada al mismo esqueleto y en la MISMA malla: un solo dibujo por hombre. Tres caras. Se usa en cualquier misión con soldado('guardiamarina', x, z, {...}) si su PIDE incluye 'skins_gmar';
   sin esas láminas sale el marinero de siempre. En la campaña del Miriñay lo viste el uniforme `pre` (94s1_mirinay_mapas.js). */
'use strict';
ORI_T.skins_gmar = { f: 'skins_gmar', skins: { 334: 'skin_gmar_1', 335: 'skin_gmar_2', 336: 'skin_gmar_3', 337: 'relieve_gmar', 338: 'brillo_gmar' } };
/* el oficial va aparte: así las misiones que solo lo usan a él no cargan los dos marineros de la flota */
ORI_T.skins_pre = { f: 'skins_pre', skins: { 339: 'skin_mar_of' } };
const GMAR = { c: ['s_GmASoldier3', 's_GmBSoldier3', 's_GmCSoldier3'], sk: { s_GmASoldier3p: 334, s_GmBSoldier3p: 335, s_GmCSoldier3p: 336 }, G: {}, lim: [5, 8, 12], n: [2, 4, 6], u: { value: 0 } }, esGmar = (n) => /^s_Gm[ABC]Soldier3p$/.test(n), gmarOn = () => !!TEX[334] && !!CAB.m_gmar;
Object.assign(UNI, { guardiamarina: { bay: 1, c: GMAR.c, t: 0x343a42, k: .9, sk: GMAR.sk } });   /* su bando, en FAC: 94s1_mirinay_mapas.js */
/* tres copias del cuerpo, con las medidas corregidas de siempre (40b_proporcion.js): cada una con su cara */
function gmarCopias() {
  if (CAB[GMAR.c[0]]) return; for (const k of GMAR.c) { const o = 's_Soldier3'; CAB[k] = Object.assign({}, CAB[o], { piel: Object.assign({}, CAB[o].piel), J: JSON.parse(JSON.stringify(CAB[o].J)) }); delete CAB[k].cara; delete CAB[k].inv; delete CAB[k].nom; delete CAB[k].piel.g; delete CAB[k].J.prop; VIEJO3[k] = 1; LABIOS[k] = LABIOS[o]; OJO_CARA[k] = OJO_CARA[o]; }
  UNI.guardiamarina.pr = 1; UNI.guardiamarina.c = cuerposPropios(GMAR.c);
}
/* cabeza y manos del cuerpo + ropa. ce: 'c' de cerca, 'l' de lejos */
function gmarGeo(n, g0, ce) {
  const K = n + ce; if (GMAR.G[K]) return GMAR.G[K]; const A = g0.attributes, P = A.position, U = A.uv, C = A.color, I = g0.index.array, W = 2048, px = (i) => { const u = U.getX(i), v = -U.getY(i); return [(u - Math.floor(u)) * W, (v - Math.floor(v)) * W]; }, id = new Map(), L = [], T_ = [];
  for (let i = 0; i < I.length; i += 3) { let boca = 0, cab = 1, man = 1; for (let j = 0; j < 3; j++) { const k = I[i + j], [x, y] = px(k); if (C.getY(k) > (C.normalized ? 1 : 0)) boca = 1; if (x < 1125 || y > 566 || P.getY(k) < 1.62) cab = 0; if (x > 436 || y < 1786 || Math.abs(P.getX(k)) < .34) man = 0; } if (boca || cab || man) for (let j = 0; j < 3; j++) { const k = I[i + j]; if (!id.has(k)) { id.set(k, L.length); L.push(k); } T_.push(id.get(k)); } }
  const R_ = geoDe(CAB[ce === 'c' ? 'm_gmar' : 'm_gmar3'].p[0].m[0]), n0 = L.length, n1 = R_.attributes.position.count, g = new T.BufferGeometry();
  for (const k in A) { const a = A[k], s = a.itemSize, b = R_.attributes[k], X = new a.array.constructor((n0 + n1) * s); for (let i = 0; i < n0; i++) for (let c = 0; c < s; c++) X[i * s + c] = a.array[L[i] * s + c]; if (b) { /* unos pesos vienen en bytes y otros en decimales */ const f = (b.array instanceof Uint8Array && b.normalized ? 1 / 255 : 1) * (a.array instanceof Uint8Array && a.normalized ? 255 : 1); for (let i = 0; i < n1 * s; i++) X[n0 * s + i] = b.array[i] * f; } g.setAttribute(k, new T.BufferAttribute(X, s, a.normalized)); }
  const J = new Uint16Array(T_.length + R_.index.count); J.set(T_); for (let i = 0; i < R_.index.count; i++) J[T_.length + i] = R_.index.array[i] + n0; g.setIndex(new T.BufferAttribute(J, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.9); return GMAR.G[K] = g;
}
{ const c0 = cuerpo; cuerpo = function (uni) {
  const U = UNI[uni]; if (!U || U.sk !== GMAR.sk) return c0.apply(this, arguments); if (!gmarOn()) return c0.call(this, 'gmar_viejo'); gmarCopias(); const g = c0.apply(this, arguments), g0 = g.malla.geometry; g.malla.geometry = gmarGeo(g.nom, g0, 'l'); g.gm = { l: gmarGeo(g.nom, g0, 'l'), c: gmarGeo(g.nom, g0, 'c'), so: null, on: 0, m: g.malla.material }; if (g.H.va) { g.H.va.position.x += .046; g.H.va.position.y -= .012; } return g;
}; }
/* sin las láminas (archivo suelto, sin conexión) */ UNI.gmar_viejo = { bay: 1, c: ['s_Soldier3'], t: 0x343a42, k: .9 };
function gmarModo(g, on) {
  const q = g.gm, m = g.malla; if (q.on === on) return; q.on = on; if (on) { q.m = m.material; m.geometry = q.c; if (TEX[337] && TEX[338]) m.material = matHd(q.m, TEX[337], TEX[338]); m.castShadow = false; if (!q.so) { const s = q.so = new T.SkinnedMesh(q.l, SOMBP); s.bind(m.skeleton, m.bindMatrix); s.bindMode = m.bindMode; s.frustumCulled = m.frustumCulled; s._lz = 1; s.castShadow = true; m.parent.add(s); } } else { m.geometry = q.l; m.material = q.m; m.castShadow = true; } if (q.so) q.so.visible = !!on;
}
const _gmQ = [];
{ const p0 = pasoCuerpos; pasoCuerpos = function (C) {
  p0(C); if (!TEX[334]) return; const D = GMAR.lim[CAL.v], N = GMAR.n[CAL.v]; _gmQ.length = 0; CAM.getWorldDirection(_lf);
  for (const e of ENT) { const g = e.g, q = g && g.gm; if (!q) continue; _ld.setFromMatrixPosition(g.malla.matrixWorld); _ld.y += .9; _ld.sub(C); const d = _ld.length(); if (g.visible && d < (q.on ? D + 1 : D) && (d < 1.5 || _ld.dot(_lf) > d * .3)) { q.d = d - (q.on ? .7 : 0); _gmQ.push(g); } else gmarModo(g, 0); }
  if (_gmQ.length > 1) _gmQ.sort((a, b) => a.gm.d - b.gm.d); for (let i = 0; i < _gmQ.length; i++) gmarModo(_gmQ[i], i < N ? 1 : 0);
}; }
/* el relieve y el brillo se leen con el renglón de arriba primero, como los del cuerpo fino */
{ const b0 = bajaSkins; bajaSkins = async function (D) { await b0(D); if (D.f === 'skins_gmar') for (const k of [337, 338]) if (TEX[k] && TEX[k].flipY) { TEX[k].flipY = false; TEX[k].needsUpdate = true; } }; }
/* correaje: el cinturón blanco ya está en la malla. Los bandos 'pre' y 'guardiamarina' no llevan equipo (ponerKit los saltea); esto vale para otro bando que lo vista: apenas una cartuchera o dos */
{ const TD = ['u_cartucheras', 'es', -.155, 1.165], TI = ['u_cartucheras', 'es', .155, 1.165], k0 = kitPara; KITS.gmar = [{ c: [], p: [TD, TI] }, { c: [], p: [TD] }, { c: [], p: [TI] }]; kitPara = function (e) { return UNI[e.uni] && UNI[e.uni].sk === GMAR.sk ? 'gmar' : k0(e); }; }
{ const a0 = arma3; arma3 = function (k, fac, uni) { return a0.call(this, k, fac === 'guardiamarina' ? 'arg' : fac, uni); }; }
/* primera persona: manga azul marino y manos desnudas (el guante de la hoja pasa a piel, como con la chichonera en 43g). Lo prende jugador() según el uniforme */
{ const f0 = hacerFP; hacerFP = function () { f0(); for (const m of FP.mats) if (m.skinning && !m.gmar) { m.gmar = 1; const b0 = m.onBeforeCompile; m.onBeforeCompile = (s) => { b0(s); s.uniforms.uGm = GMAR.u; s.fragmentShader = 'uniform float uGm;\nfloat gmPi=0.;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif(uGm>.5){vec3 t_=texture2D(map,vUv).rgb;float man_=step(vUv.x,.62)*step(.35,vUv.y),tela_=1.-smoothstep(.04,.1,t_.r-t_.b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.118,.124,.158)*(.45+1.4*t_.g),tela_*man_);gmPi=tela_*(1.-man_);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.355,.265)*(.72+.5*texture2D(map,vUv,2.).g)*(1.+.05*sin(vUv.x*173.+3.*sin(vUv.y*91.))*sin(vUv.y*211.+2.*sin(vUv.x*67.))),gmPi);}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,geometryNormal,gmPi*.55));'); }; m.needsUpdate = true; } }; }
