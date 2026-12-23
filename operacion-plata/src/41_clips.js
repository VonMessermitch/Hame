/* CLIPS DEL NIVEL 17 · reproduce sobre el esqueleto de Plata la biblioteca de infantería de Aethrion (39_nivel17.js) y elige qué hace cada soldado.
   Un cuadro (89 números): 16 giros globales [pelvis, pecho, cabeza, brazo-antebrazo-mano D e I, muslo-pierna-pie D e I, arma], cadera, arma respecto del
   pecho, tobillos, punto del arma que toca cada palma, cuánto la agarra cada mano, cierre de los dedos, y al final cuánto manda el blanco (1 = apunta). */
'use strict';
const CN = {}, NC = 89, U17 = 1.112, TIPO = { fusil: 'fusil', subfusil: 'smg', fm: 'mg', mg: 'mg', pistola: 'pistola' }, APU = { apuntar: 1, apuntar_ag: 1, asoma: 1, lado_i: 1, lado_d: 1, tumbado: 1, proteger: 1, ciego: 1, cerrojo: 1, tiro_asoma: 1, recarga: .8, recarga_cub: .5 };
for (const k in N17) {
  const m = N17[k], b = Uint8Array.from(atob(m.q), (c) => c.charCodeAt(0)), s = new Int16Array(b.buffer), F = new Float32Array(m.n * NC), a = APU[k.split('.')[1]] || 0;
  for (let f = 0; f < m.n; f++) { const o = f * NC, i = f * 88; for (let j = 0; j < 64; j++) F[o + j] = s[i + j] / 32767; for (let j = 64; j < 88; j++) F[o + j] = s[i + j] / 8192; F[o + 88] = a; }
  CN[k] = { c: m.c, d: m.d, n: m.n, F };
}
const hayC = (tp, n) => CN[tp + '.' + n] ? tp + '.' + n : CN['fusil.' + n] ? 'fusil.' + n : null;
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
function elegir(e, v, mv) {
  const E = _el, sup = e.sup || 0, ag = e.ag > .5, hayE = e.obj && RELOJ - e.objT < 9 || sup > .25, c = enCub(e) ? e.cub : null, ap = e.ap; let lo, up, tl, tu;
  if (e.cargMG) lo = up = sup > .9 ? 'carg_agacha' : e.cargMG.raf > 0 || e.cargMG.rec > 0 ? 'carg_alimenta' : 'carg_vigila';
  else if (e.tum && !e.modo) { lo = up = mv > .3 ? 'arrastre' : 'tumbado'; if (mv > .3) tl = tu = e.fase * 1.6; else if (e.rec > 0) up = 'tumbado'; }
  else if (e.bay === 2 && (!(e.balas > 0) || e.carga) && !(e.rec > 0) && !(ag && !e.carga) && (e.carga || hayE)) { /* en guardia, avance o carga a la bayoneta */ if (mv > .5 || v > .5) { lo = 'guardia'; up = v > 2.4 ? 'carga' : 'avance_guardia'; tu = e.fase; } else lo = up = 'guardia'; }
  else if (mv > .5 || v > .5) { lo = e.nL || 'alerta'; if (lo === 'arrastre') lo = 'agachado'; up = e.rec > 0 ? 'recarga' : ap && v < 3 ? (ag ? 'apuntar_ag' : 'apuntar') : ag ? 'avance_ag' : v > 2.4 ? 'trotar' : hayE ? 'cauteloso' : e.arma === 'pistola' && !hayE ? 'paseo' : 'caminar'; if (up !== 'recarga' && !ap) tu = e.fase; }
  else if (c && c.bajo) { if (e.rec > 0) lo = up = 'recarga_cub'; else if (ag) lo = up = e.ciego > 0 ? 'ciego' : (e.id % 3 === 0 && !e.veo && sup < .9) ? 'cub_bajo_esp' : 'cub_bajo'; else lo = up = c.h > .98 ? (ap ? 'apuntar' : 'cauteloso') : 'asoma'; if (up === 'cauteloso') { lo = 'alerta'; tu = .1; } }
  else if (c && !c.bajo) { if (e.saca) lo = up = c.lz > 0 ? 'lado_i' : 'lado_d'; else { lo = up = c.lz > 0 ? 'cub_alto_i' : 'cub_alto_d'; if (e.rec > 0) up = 'recarga_cub'; } }
  else if (sup > 1.15 && !e.fijoCara && !ap) lo = up = 'suprimido';
  else if (ag) { lo = up = ap ? (e.id % 4 === 1 && e.arma === 'fusil' ? 'proteger' : 'apuntar_ag') : 'agachado'; if (e.rec > 0) { lo = 'agachado'; up = 'recarga_cub'; } }
  else if (e.rec > 0) lo = up = 'recarga';
  else if (ap) lo = up = 'apuntar';
  else if (hayE) { lo = 'alerta'; up = 'cauteloso'; tu = .1 + Math.sin(RELOJ * .8 + e.id) * .04; }
  else if (e.cansado) lo = up = 'exhausto'; else lo = up = e.arma !== 'fusil' ? (e.id % 2 ? 'idle' : 'alerta') : ['idle', 'descanso', 'reorg', 'alerta'][e.id % 4];
  if (e.rec > 0 && /recarga/.test(up)) { tu = -(1 - e.rec); if (lo === up) tl = tu; }
  /* seña u otro gesto suelto: manda el tronco; si está quieto, todo el cuerpo */
  if (e.gesto) { const g = e.gesto; if (ap && !g.f || e.rec > 0 || e.tum) e.gesto = null; else { up = g.n; tu = g.t; if (mv < .4 && !ag && !c || g.f) { lo = up; tl = tu; } } }
  E[0] = lo; E[1] = up; E[2] = tl; E[3] = tu; return E;
}
function gesto(e, n, f) { if (e.muerto || e.modo || !e.arma || e.sinArma || e.colgada) return; const id = hayC(TIPO[e.arma], n); if (id) e.gesto = { n, t: 0, d: CN[id].d, f }; }
/* avanza la capa y devuelve el cuadro del soldado; al cambiar de clip funde desde la pose en que estaba */
function capa(e, dt, v, mv) {
  const tp = TIPO[e.arma] || 'fusil', E = elegir(e, v, mv), lo = hayC(tp, E[0]) || tp + '.idle', up = hayC(tp, E[1]) || tp + '.idle'; if (e.gesto) { e.gesto.t += dt; if (e.gesto.t > e.gesto.d) e.gesto = null; }
  if (!e.nS) { e.nS = new Float32Array(NC); e.nF = new Float32Array(NC); e.nx = 1; e.nL = E[0]; e.nl = lo; e.nu = up; e.nt = R() * 6; } else if (lo !== e.nl || up !== e.nu) { e.nF.set(e.nS); e.nx = 0; e.nd = /arrastre|tumbado/.test(lo + e.nl) ? .5 : /cub_|recarga_cub/.test(lo + e.nl) && !/lado|asoma/.test(lo + e.nl) ? .34 : .26; e.nl = lo; e.nu = up; e.nL = E[0]; }
  e.nt += dt; const T_ = (id, t) => t === undefined ? e.nt : t < 0 ? -t * CN[id].d : t; cuadroC(_f1, lo, T_(lo, E[2])); if (up !== lo || E[2] !== E[3]) { cuadroC(_f2, up, T_(up, E[3])); for (const i of ALTO) _f1[i] = _f2[i]; }
  if (e.cer > 0 && e.arma === 'fusil' && !(e.rec > 0)) { /* cerrojo: las manos de su clip, sobre el arma como esté */ cuadroC(_f2, 'fusil.cerrojo', (1 - e.cer) * 1.15); const A = qF(_c1, _f1, 15), B = qF(_c2, _f2, 15).invert(), M = qF(_c3, _f2, 5).premultiply(B).premultiply(A); _f1[20] = M.x; _f1[21] = M.y; _f1[22] = M.z; _f1[23] = M.w; for (let i = 76; i < 79; i++) _f1[i] = _f2[i]; _f1[82] = 1; _f1[84] = _f2[84]; }
  if (e.nx < 1) { e.nx = Math.min(1, e.nx + dt / e.nd); mezF(e.nS, e.nF, 0, _f1, 0, e.nx * e.nx * (3 - 2 * e.nx)); } else e.nS.set(_f1); return e.nS;
}
const _c1 = new T.Quaternion(), _c2 = new T.Quaternion(), _c3 = new T.Quaternion();
/* empuñe propio de cada arma, tomado del clip de puntería: punto y giro de cada mano respecto del arma */
const EMP = {}; for (const a in TIPO) { const F = CN[TIPO[a] + '.apuntar'].F, W = qF(new T.Quaternion(), F, 15).invert(); EMP[a] = { R: vF(new T.Vector3(), F, 76), L: vF(new T.Vector3(), F, 79), qR: qF(new T.Quaternion(), F, 5).premultiply(W), qL: qF(new T.Quaternion(), F, 8).premultiply(W) }; }
