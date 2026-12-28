/* CLIPS DEL NIVEL 17 · reproduce sobre el esqueleto de Plata la biblioteca de infantería de Aethrion (39_nivel17.js) y elige qué hace cada soldado.
   Un cuadro (89 números): 16 giros globales [pelvis, pecho, cabeza, brazo-antebrazo-mano D e I, muslo-pierna-pie D e I, arma], cadera, arma respecto del
   pecho, tobillos, punto del arma que toca cada palma, cuánto la agarra cada mano, cierre de los dedos, y al final cuánto manda el blanco (1 = apunta). */
'use strict';
const CN = {}, NC = 89, U17 = 1.112, TIPO = { fusil: 'fusil', subfusil: 'smg', fm: 'mg', mg: 'mg', pistola: 'pistola', machete: 'sable', sable: 'sable' }, APU = { apuntar: 1, apuntar_ag: 1, asoma: 1, lado_i: 1, lado_d: 1, tumbado: 1, proteger: 1, ciego: 1, cerrojo: 1, tiro_asoma: 1, recarga: .8, recarga_cub: .5, mg_apoyo: 1, mg_apoyo_tiro: 1, mg_apoyo_recarga: .5, bipode: 1, yt_alerta: 1, yt_fuego: 1, yt_vigila: .4 };
for (const k of ['rodilla', 'sentado', 'cobertura', 'codo_alto', 'codo_bajo', 'adelante', 'atras']) APU['ap_' + k] = 1; for (const k of ['rapida', 'tanteo', 'cuidadosa', 'alta', 'golpe', 'revision']) APU['recarga_' + k] = .6;
for (const k in N17) {
  const m = N17[k], b = Uint8Array.from(atob(m.q), (c) => c.charCodeAt(0)), s = new Int16Array(b.buffer), F = new Float32Array(m.n * NC), a = APU[k.split('.')[1]] || 0;
  for (let f = 0; f < m.n; f++) { const o = f * NC, i = f * 88; for (let j = 0; j < 64; j++) F[o + j] = s[i + j] / 32767; for (let j = 64; j < 88; j++) F[o + j] = s[i + j] / 8192; F[o + 88] = a; }
  CN[k] = { c: m.c, d: m.d, n: m.n, F };
}
/* agachado tras la cobertura baja el fusil quedaba acostado hacia atrás, con el caño asomando por la espalda y la mano izquierda metida en la panza: se lo para adelante del
   pecho, con las dos manos. d: hacia dónde mira la boca · w: lugar del arma respecto del pecho */
const reacomoda = (id, d, w) => {
  const c = CN[id]; if (!c || c.re) return; c.re = 1; const F = c.F, q = new T.Quaternion(), v = new T.Vector3(), g = (f, i) => q.set(F[f + i], F[f + i + 1], F[f + i + 2], F[f + i + 3]), R_ = new T.Quaternion().setFromUnitVectors(v.set(0, 0, -1).applyQuaternion(g(0, 60)), new T.Vector3(...d).normalize()), w0 = [F[67], F[68], F[69]];
  for (let k = 0; k < c.n; k++) { const f = k * NC; for (const i of [20, 32, 60]) { g(f, i).premultiply(R_); F[f + i] = q.x; F[f + i + 1] = q.y; F[f + i + 2] = q.z; F[f + i + 3] = q.w; } v.set(F[f + 67] - w0[0], F[f + 68] - w0[1], F[f + 69] - w0[2]).applyQuaternion(R_); F[f + 67] = w[0] + v.x; F[f + 68] = w[1] + v.y; F[f + 69] = w[2] + v.z; }
};
reacomoda('fusil.cub_bajo', [.3, .92, .2], [-.2, -.12, .3]); reacomoda('mg.cub_bajo', [.28, .93, .18], [-.19, -.14, .3]);
/* poses quietas con un salto de 20 cm del arma a mitad del ciclo (la metía en el cuerpo): brazos y arma quedan como en el primer cuadro; respira el tronco */
for (const id of ['fusil.cub_bajo_esp', 'smg.cub_bajo', 'smg.cub_bajo_esp']) if (CN[id]) { const F = CN[id].F; for (let f = NC; f < F.length; f += NC) for (const i of [12, 60, 67, 76]) F.copyWithin(f + i, i, i === 12 ? 36 : i === 60 ? 64 : i === 67 ? 70 : 88); }
/* culatazos: el arma daba media vuelta en un solo cuadro de la captura; se reparte en los vecinos sin tocar el principio ni el final */
for (const id of ['fusil.culatazo', 'fusil.culatazo_v', 'fusil.combo']) if (CN[id]) { const c = CN[id]; for (let v = 0; v < 2; v++) { const G = c.F.slice(), t = new Float32Array(NC); for (let k = 1; k < c.n - 1; k++) { mezF(t, G, (k - 1) * NC, G, (k + 1) * NC, .5); mezF(c.F.subarray(k * NC, k * NC + NC), G, k * NC, t, 0, .5); } } }
const hayC = (tp, n) => CN[tp + '.' + n] ? tp + '.' + n : tp === 'sable' && CN['pistola.' + n] ? 'pistola.' + n : CN['fusil.' + n] ? 'fusil.' + n : null;
/* mezcla de dos cuadros: O = A + (B - A)·k, con los giros por el camino corto */
function mezF(O, A, ia, B, ib, k) {
  for (let q = 0; q < 64; q += 4) { const a = ia + q, b = ib + q, s = A[a] * B[b] + A[a + 1] * B[b + 1] + A[a + 2] * B[b + 2] + A[a + 3] * B[b + 3] < 0 ? -k : k, r = 1 - k, x = A[a] * r + B[b] * s, y = A[a + 1] * r + B[b + 1] * s, z = A[a + 2] * r + B[b + 2] * s, w = A[a + 3] * r + B[b + 3] * s, l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); O[q] = x * l; O[q + 1] = y * l; O[q + 2] = z * l; O[q + 3] = w * l; }
  for (let i = 64; i < NC; i++) O[i] = A[ia + i] + (B[ib + i] - A[ia + i]) * k;
}
/* t en segundos (o fase 0..1 en las marchas) */
function cuadroC(O, id, t) { const c = CN[id]; let f; if (c.c === 'm') { f = ((t % 1) + 1) % 1 * c.n; const i = f | 0; mezF(O, c.F, i * NC, c.F, (i + 1) % c.n * NC, f - i); return; } const N = c.n - 1; if (c.c === 'b') { f = t / c.d % 2; if (f < 0) f += 2; f = (f > 1 ? 2 - f : f) * N; } else f = cl(t / c.d, 0, 1) * N; const i = Math.min(f | 0, N - 1); mezF(O, c.F, i * NC, c.F, (i + 1) * NC, f - i); }
const _f1 = new Float32Array(NC), _f2 = new Float32Array(NC), ALTO = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 60, 61, 62, 63, 67, 68, 69, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88];
const qF = (q, F, i) => q.set(F[i * 4], F[i * 4 + 1], F[i * 4 + 2], F[i * 4 + 3]), vF = (v, F, i) => v.set(F[i], F[i + 1], F[i + 2]);
/* ¿está puesto en su cobertura? */
const enCub = (e) => e.cub && !e.ruta && hyp(e.x - e.cub.x, e.z - e.cub.z) < 1.9;
/* qué clip toca ahora: [piernas y tronco bajo, tronco alto y arma, tiempo propio de cada uno (o undefined)] */
const _el = [null, null, undefined, undefined];
/* cómo recarga cada uno: apurado si le están tirando, con cuidado si está solo, y si no, según su maña. D: lo que tarda */
const RECD = { recarga_rapida: 2, recarga_tanteo: 2.8, recarga_cuidadosa: 3.4, yt_canon: 4 }, MANA = { fusil: ['recarga', 'recarga_alta', 'recarga_tanteo'], subfusil: ['recarga', 'recarga_golpe', 'recarga_alta', 'recarga_revision'], fm: ['recarga', 'recarga_golpe', 'recarga_revision'], pistola: ['recarga', 'recarga_tanteo'] };
function manaRec(e, ag) { const cal = !e.obj && e.sup < .1 && RELOJ - (e.veoT || -99) > 5; e.recs = (e.recs || 0) + 1; const n = e.arma === 'fm' && ag && !(e.arma3 && e.arma3.clave === 'q_madsen') ? (e.recs % 4 === 0 ? 'yt_canon' : 'yt_cinta') : ag ? 'recarga_cub' : e.sup > .5 ? 'recarga_rapida' : cal ? (e.id % 2 ? 'recarga_cuidadosa' : 'recarga_tanteo') : (MANA[e.arma] || MANA.fusil)[(e.id + e.recs) % (MANA[e.arma] || MANA.fusil).length]; e.recD = RECD[n] || 0; return n; }
const PUNTA = { fusil: ['apuntar', 'ap_codo_bajo', 'ap_adelante', 'apuntar', 'ap_codo_alto', 'ap_atras'], subfusil: ['apuntar', 'ap_codo_alto'] }, PUNTAG = { fusil: ['ap_rodilla', 'proteger', 'ap_sentado', 'apuntar_ag'], subfusil: ['ap_rodilla', 'apuntar_ag'] };
function elegir(e, v, mv) {
  const E = _el, sup = e.sup || 0, ag = e.ag > .5, hayE = e.obj && RELOJ - e.objT < 9 || sup > .25, c = enCub(e) ? e.cub : null, ap = e.ap; let lo, up, tl, tu, bl = blanca(e), fm = e.arma === 'fm', P_; if (!(e.rec > 0)) e.recN = null; else if (!e.recN) e.recN = manaRec(e, ag);
  if (e.salto) { E[0] = E[1] = e.salto.k; E[2] = E[3] = e.salto.t; return E; }
  if (e.cargMG) lo = up = sup > .9 ? 'carg_agacha' : e.cargMG.rec > 0 ? (e.id % 2 ? 'carg_cinta' : 'carg_canon') : e.cargMG.raf > 0 ? 'carg_alimenta' : 'carg_vigila';
  else if (e.tum && !e.modo) { lo = up = mv > .3 ? 'arrastre' : 'tumbado'; if (mv > .3) tl = tu = e.fase * 1.6; else if (e.rec > 0) up = 'tumbado'; else if (fm && ap) lo = up = 'bipode'; }
  else if (bl && !e.zafra && (e.carga || hayE && !ag)) { /* arma blanca: en guardia, avanza cubierto o carga con el brazo arriba */ if (mv > .5 || v > .5) { lo = 'guardia'; up = e.carga && v > 2.4 ? 'carga' : 'avance_guardia'; tu = e.fase; } else lo = up = e.arenga > RELOJ ? 'alzado' : 'guardia'; }
  else if (bl && e.zafra) { lo = up = 'zafra'; tl = tu = (RELOJ + e.id * .37) % 1.5; }
  else if (bl && e.abre && v > .3) { /* abre la picada: camina y corta */ lo = 'caminar'; up = 'zafra'; tl = e.fase; tu = (RELOJ + e.id * .37) % 1.5; }
  else if (e.bay === 2 && (!(e.balas > 0) || e.carga) && !(e.rec > 0) && !(ag && !e.carga) && (e.carga || hayE)) { /* en guardia, avance o carga a la bayoneta */ if (mv > .5 || v > .5) { lo = 'guardia'; up = v > 2.4 ? 'carga' : 'avance_guardia'; tu = e.fase; } else lo = up = 'guardia'; }
  else if (mv > .5 || v > .5) { lo = e.nL || 'alerta'; if (lo === 'arrastre') lo = 'agachado'; up = e.rec > 0 ? (/_cub|yt_/.test(e.recN) ? 'recarga' : e.recN) : e.abast ? (e.abast > 0 ? 'carg_vuelve' : 'carg_busca') : CUBRE.on && c && !c.bajo && e.eC && !ap && v < 2.4 ? 'cub_alto_i' /* de la pared a la esquina, el arma va parada contra el pecho */ : ap && v < 3 ? (ag ? 'apuntar_ag' : 'apuntar') : ag ? 'avance_ag' : v > 2.4 ? 'trotar' : hayE || e.cauto ? 'cauteloso' : e.arma === 'pistola' && !hayE ? 'paseo' : 'caminar'; if (!(e.rec > 0) && !ap) tu = e.fase; }
  else if (c && c.bajo) { if (e.rec > 0) lo = up = fm && !ag ? 'mg_apoyo_recarga' : 'recarga_cub'; else if (ag) lo = up = e.ciego > 0 ? 'ciego' : e.eC && e.esp ? 'cub_bajo_esp' : 'cub_bajo'; else lo = up = c.h > .98 ? (ap ? (e.id % 2 ? 'ap_cobertura' : 'apuntar') : 'cauteloso') : fm ? (e.raf > 0 ? 'mg_apoyo_tiro' : 'mg_apoyo') : 'asoma'; if (up === 'cauteloso') { lo = 'alerta'; tu = .1; } }
  else if (c && !c.bajo) { if (asomado(e)) lo = up = c.lz > 0 ? 'lado_i' : 'lado_d'; else { lo = up = e.eC && e.esp ? 'cub_alto_d' : 'cub_alto_i'; if (e.rec > 0) up = 'recarga_cub'; } }
  else if (sup > 1.15 && !e.fijoCara && !ap) lo = up = 'suprimido';
  else if (ag) { lo = up = ap ? fm ? (e.raf > 0 ? 'yt_fuego' : 'yt_alerta') : (P_ = PUNTAG[e.arma]) ? P_[e.id % P_.length] : 'apuntar_ag' : fm && hayE && sup < .6 ? 'yt_vigila' : 'agachado'; if (e.rec > 0) { lo = 'agachado'; up = /_cub|yt_/.test(e.recN) ? e.recN : 'recarga_cub'; if (fm) lo = up; } }
  else if (e.rec > 0) lo = up = /_cub|yt_/.test(e.recN) ? 'recarga' : e.recN;
  else if (ap) lo = up = (P_ = PUNTA[e.arma]) ? P_[e.id % P_.length] : 'apuntar';
  else if (hayE || REPOSO.on && e.repo && e.repo.al > .5) { lo = 'alerta'; up = REPOSO.on && e.arma !== 'pistola' ? 'guardia' : 'cauteloso'; tu = .1 + Math.sin(RELOJ * .8 + e.id) * .04; }
  else if (e.cansado) lo = up = 'exhausto'; else if (REPOSO.on) { E[3] = undefined; porteDe(e, E); lo = E[0]; up = E[1]; tu = E[3]; } else lo = up = e.arma !== 'fusil' ? (e.id % 2 ? 'idle' : 'alerta') : ['idle', 'descanso', 'reorg', 'alerta'][e.id % 4];
  if (e.rec > 0 && /recarga|yt_ca|yt_ci/.test(up)) { tu = -(1 - e.rec); if (lo === up) tl = tu; }
  /* seña u otro gesto suelto: manda el tronco; si está quieto, todo el cuerpo */
  if (e.gesto) { const g = e.gesto; if (ap && !g.f || e.rec > 0 || e.tum) e.gesto = null; else { up = g.n; tu = g.t; if (mv < .4 && !ag && !c || g.f) { lo = up; tl = tu; } } }
  E[0] = lo; E[1] = up; E[2] = tl; E[3] = tu; return E;
}
function gesto(e, n, f) { if (e.muerto || e.modo || !e.arma || e.sinArma || e.colgada) return; const id = hayC(TIPO[e.arma], n); if (id) { /* repetir el mismo gesto también funde: si no, el brazo saltaba al primer cuadro */ if (e.gesto && e.gesto.n === n) e.nu = null; e.gesto = { n, t: 0, d: CN[id].d, f }; } }
/* avanza la capa y devuelve el cuadro del soldado; al cambiar de clip funde desde la pose en que estaba */
function capa(e, dt, v, mv) {
  const tp = TIPO[e.arma] || 'fusil', E = elegir(e, v, mv), lo = hayC(tp, E[0]) || hayC(tp, 'idle'), up = hayC(tp, E[1]) || hayC(tp, 'idle'); if (e.gesto) { e.gesto.t += dt; if (e.gesto.t > e.gesto.d) e.gesto = null; }
  if (!e.nS) { e.nS = new Float32Array(NC); e.nF = new Float32Array(NC); e.nx = 1; e.nL = E[0]; e.nl = lo; e.nu = up; e.nt = R() * 6; } else if (lo !== e.nl || up !== e.nu) { e.nF.set(e.nS); e.nx = 0; e.nd = /arrastre|tumbado/.test(lo + e.nl) ? .5 : /cub_|recarga_cub/.test(lo + e.nl) && !/lado|asoma/.test(lo + e.nl) ? .34 : .26; e.nl = lo; e.nu = up; e.nL = E[0]; }
  e.nt += dt; const T_ = (id, t) => t === undefined ? e.nt : t < 0 ? -t * CN[id].d : t; cuadroC(_f1, lo, T_(lo, E[2])); if (up !== lo || E[2] !== E[3]) { cuadroC(_f2, up, T_(up, E[3])); for (const i of ALTO) _f1[i] = _f2[i]; }
  if (e.cer > 0 && e.arma === 'fusil' && !(e.rec > 0)) { /* cerrojo: las manos de su clip, sobre el arma como esté */ cerNPC(_f2, 1 - e.cer, esArg(e.fac)); const A = qF(_c1, _f1, 15), B = qF(_c2, _f2, 15).invert(), M = qF(_c3, _f2, 5).premultiply(B).premultiply(A); _f1[20] = M.x; _f1[21] = M.y; _f1[22] = M.z; _f1[23] = M.w; for (let i = 76; i < 79; i++) _f1[i] = _f2[i]; _f1[82] = 1; _f1[84] = _f2[84]; }
  if (e.nx < 1) { e.nx = Math.min(1, e.nx + dt / e.nd); mezF(e.nS, e.nF, 0, _f1, 0, e.nx * e.nx * (3 - 2 * e.nx)); } else e.nS.set(_f1); return e.nS;
}
const _c1 = new T.Quaternion(), _c2 = new T.Quaternion(), _c3 = new T.Quaternion();
/* empuñe propio de cada arma, tomado del clip de puntería: punto y giro de cada mano respecto del arma */
const EMP = {}; for (const a in TIPO) { const F = CN[TIPO[a] + (TIPO[a] === 'sable' ? '.guardia' : '.apuntar')].F, W = qF(new T.Quaternion(), F, 15).invert(); EMP[a] = { R: vF(new T.Vector3(), F, 76), L: vF(new T.Vector3(), F, 79), qR: qF(new T.Quaternion(), F, 5).premultiply(W), qL: qF(new T.Quaternion(), F, 8).premultiply(W) }; }
