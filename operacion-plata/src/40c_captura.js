/* GOLPES, LANZAMIENTO Y MUERTES DE CAPTURA (38b_movimientos_libres.js) para los cuerpos proporcionados de 40b.
   El golpe se suma a la pose que tenga: se usa cuánto se aparta el clip de su primer cuadro, girado hacia donde pegó la bala */
'use strict';
const CAPD = nQ(3), CA0 = nQ(NB), CA1 = nQ(NB), _ch = new T.Vector3(), _cq = nQ(4), _cv = nV(3), unaVez = (c, f, O, h) => muestra(c, cl(f, 0, .9999) * (c.n - 1) / c.n, O, h), SUELTA = .53;
function difiere(c, f, k, yaw) { unaVez(c, 0, CA0, _ch); unaVez(c, f, CA1, _ch); const y = _cq[0].setFromAxisAngle(EJY, yaw), yi = _cq[1].copy(y).invert(); [0, 2, 4].forEach((n, i) => { CAPD[i].copy(CA1[n]).multiply(CA0[n].invert()); if (k < 1) CAPD[i].slerp(_cq[2].identity(), 1 - k); CAPD[i].premultiply(y).multiply(yi); }); }
/* llamada por posar con el tronco ya resuelto; tk: avance del lanzamiento 0..1 */
function golpeCap(e, tk) {
  e.gD = 0; if (e.tira > 0 && !e.modo) { difiere(MV.lanza, faseLanza(tk), (1 - tramo(tk, .82, 1)) * lerp(1, .7, tramo(tk, .5, .65)), 0); e.gD = 1; }
  else if (e.golpe > .04) { const c = e.gCab ? MV.g_cabeza : MV.g_pecho, f = -Math.log(e.golpe) / 5.5 / (c.d * 1.25); if (f < 1) { difiere(c, f, 1, Math.atan2(-(e.gx || 0), -(e.gz || -.01))); e.gD = 1; } }
  if (e.gD) { GQ.b.premultiply(CAPD[0]); GQ.ch.premultiply(CAPD[1]); }
}
/* el clip suelta en LZF; el juego, cuando el gesto va por SUELTA */
const LZF = (() => { let m = -9, f = .5; const c = MV.lanza, al = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -HP), z = (i) => { unaVez(c, i / 40, CA0, _ch); return _cv[0].set(0, -1, 0).applyQuaternion(_cq[0].copy(CA0[17]).multiply(al)).z + _cv[1].set(0, -1, 0).applyQuaternion(_cq[0].copy(CA0[18]).multiply(al)).z; }; for (let i = 1; i < 40; i++) { const v = z(i + 1) - z(i - 1); if (v > m) { m = v; f = i / 40; } } return f; })();
function faseLanza(k) { return k < SUELTA ? k / SUELTA * LZF : lerp(LZF, 1, (k - SUELTA) / (1 - SUELTA)); }
function lanzaCap(e, k, nR, C, qc, conArma, hR) {
  const l = e.g.H.L.R, S = _cv[0].copy(l.cl).add(l.s).applyQuaternion(qc).add(C), al = _cq[3].setFromAxisAngle(_cv[1].set(0, 0, 1), -HP), P = _cv[1].set(0, -l.lA, 0).applyQuaternion(_cq[0].copy(CA1[17]).multiply(al)).add(S); P.add(_cv[2].set(0, -l.lB * .98, 0).applyQuaternion(_cq[0].copy(CA1[18]).multiply(al)));
  const m = tramo(k, 0, .16) * (1 - tramo(k, .8, 1)); if (hR) _cv[2].copy(PALM3.R).applyQuaternion(hR); else _cv[2].set(0, 0, 0); _cv[2].negate().add(nR).lerp(P, m); nR.copy(_cv[2]); DED.R = k < SUELTA ? 1 : lerp(.1, .8, tramo(k, .7, 1));
}
/* caída entera del clip: 6 = se desploma, 7 = lo voltea el golpe */
const MUC = { 6: ['muerte', 1.35], 7: ['g_empuje', 1] };
function caidaCap(e, o, c) { if (e.balc) return c; { const n = muerteToma(e, o, c); if (n > 7) return n; } if (o.expl) return R() < .6 ? 7 : 3; if (c === 0) return R() < .5 ? 7 : 0; if (c === 4 || c === 2) return R() < .6 ? 6 : c; return c; }
function muerteCap(e, dt, t, c) {
  const M = MUC[c], m = M && tomaDe(M[0]); if (!m) return 0; const H = e.g.H, L = H.L, Q = GQ, k = tramo(t, 0, .2); leeToma(m, Math.min(t * M[1], M[2] || m.d) / m.d, e.mEsp && c > 7, CA1, _ch);
  Q.b.copy(CA1[0]); Q.ch.copy(CA1[2]); Q.es.copy(CA1[1]); Q.hd.copy(CA1[4]); Q.cu.copy(CA1[3]); for (const [a, i] of [['l2', 5], ['k2', 6], ['p2', 7], ['d2', 8], ['l1', 9], ['k1', 10], ['p1', 11], ['d1', 12]]) Q[a].copy(CA1[i]);
  for (const [s, i, g] of [['L', 14, HP], ['R', 17, -HP]]) { const al = _cq[0].setFromAxisAngle(_cv[0].set(0, 0, 1), g); Q['c' + s].copy(CA1[i - 1]); Q['a' + s].copy(CA1[i]).multiply(al); Q['e' + s].copy(CA1[i + 1]).multiply(al); Q['m' + s].copy(Q['e' + s]); }
  const LP = L.R.c + L.R.d, y = _ch.y * .863 + .1 * cl(1 - _ch.y, 0, 1); H.pel.position.set(lerp(e.mp.x, _ch.x * LP, k), lerp(e.mp.y, y, k), lerp(e.mp.z, _ch.z * LP, k)); e.g.inn.rotation.set(0, 0, 0); e.g.inn.position.y = 0;
  const pa = { b: 0, es: 'b', ch: 'es', cu: 'ch', hd: 'cu', cR: 'ch', aR: 'cR', eR: 'aR', mR: 'eR', cL: 'ch', aL: 'cL', eL: 'aL', mL: 'eL', l1: 0, k1: 'l1', p1: 'k1', d1: 'p1', l2: 0, k2: 'l2', p2: 'k2', d2: 'p2' }; for (const h of HMU) { const q = _cq[1]; if (pa[h]) q.copy(Q[pa[h]]).invert().multiply(Q[h]); else q.copy(Q[h]); H[h].quaternion.copy(e.mq[h]).slerp(q, k); }
  for (const i of [1, 2]) H['l' + i].position.set(L[i === 1 ? 'R' : 'L'].px, L[i === 1 ? 'R' : 'L'].py, 0).applyQuaternion(H.b.quaternion);
  formas(e, dt, 0, 0); soltarArma(e, dt, c === 7 ? -1 : 1); return 1;
}
/* la mochila apoya en el piso: si queda debajo del cuerpo se aplasta con el peso, levanta el torso y los brazos cuelgan a los costados */
const _apV = nV(5), _apQ = nQ(4);
function cajaMo(g, b) { const u = g.userData; if (u.cajaMo !== undefined) return u.cajaMo; const P = g.attributes.position, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, B = new T.Box3(), v = new T.Vector3(); let n = 0; for (let i = 0; i < P.count; i++) for (let j = 0; j < 4; j++) if (I[i * 4 + j] === b && W[i * 4 + j] > .5) { B.expandByPoint(v.fromBufferAttribute(P, i)); n++; } return u.cajaMo = n ? B : 0; }
function girarMundo(h, q) { /* gira un hueso alrededor de ejes del mundo. El giro del padre se arma multiplicando los de la cadena: sacarlo de la matriz fallaba, porque cada soldado tiene su alto y su ancho (escala despareja) y el resultado salía sin normalizar: hasta un 8 % de hueso deformado */ const P = _apQ[2].copy(h.parent.quaternion); for (let o = h.parent.parent; o; o = o.parent) P.premultiply(o.quaternion); _apQ[3].copy(P).invert(); h.quaternion.premultiply(P).premultiply(q).premultiply(_apQ[3]).normalize(); }
function apoyaMochila(e) {
  const H = e.g.H, K = H.kit, m = K ? K.m : e.g.malla, B = K ? cajaMo(K.G.g1, EQB.indexOf('mo')) : cajaMo(CAB[e.g.nom].piel.nv ? e.g.malla.geometry : SINMO, IH.mo); if (!B) return; const iv = m.skeleton.boneInverses[K ? EQB.indexOf('mo') : IH.mo], [d, c, p, x] = _apV; let to = 0; H.mo.scale.z = 1;
  for (let v = 0; v < 4; v++) {
    H.mo.updateWorldMatrix(true, false); const y0 = e.g.matrixWorld.elements[13]; let bajo = 0, r = .3; d.setFromMatrixPosition(H.ch.matrixWorld); p.setFromMatrixPosition(H.es.matrixWorld); d.sub(p); d.y = 0; if (d.lengthSq() < 1e-4) return; d.normalize();
    for (let i = 0; i < 8; i++) { c.set(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z).applyMatrix4(iv).applyMatrix4(H.mo.matrixWorld); const y = c.y - y0 + .04; if (y < bajo) { bajo = y; r = Math.max(.2, c.sub(p).dot(d)); } }
    if (!v) { if (bajo > -.01) return; H.mo.scale.z = cl(1 + bajo * 2.6, .5, 1); continue; }
    const a = Math.min(.42 - to, Math.asin(Math.min(.5, -bajo / r))); if (a < .01) break; to += a; x.crossVectors(d, EJY).normalize(); for (const [h, f] of [[H.es, .65], [H.ch, .35]]) { girarMundo(h, _apQ[0].setFromAxisAngle(x, a * f)); h.updateMatrixWorld(true); } H.pel.position.y += a * .06; for (const h of [H.aR, H.aL]) { girarMundo(h, _apQ[0].setFromAxisAngle(x, -a * 1.25)); } H.pel.updateMatrixWorld(true);
  }
}
const SINMO = { userData: { cajaMo: 0 } };
/* ningún brazo atraviesa el piso: el codo y la mano se quedan arriba girando desde el hombro y desde el codo */
function apoyaBrazos(e) {
  const H = e.g.H, y0 = e.g.position.y, [a, b, d, x] = _apV, sube = (h, largo, min) => { h.updateWorldMatrix(true, false); a.setFromMatrixPosition(h.matrixWorld); b.set(0, -largo, 0).applyMatrix4(h.matrixWorld); const f = y0 + min - b.y; if (f <= 0) return; d.copy(b).sub(a); const l = d.length(), v0 = Math.asin(cl(d.y / l, -1, 1)), v1 = Math.asin(cl((d.y + f) / l, -1, 1)); d.y = 0; if (d.lengthSq() < 1e-5) d.set(1, 0, 0); d.normalize(); x.crossVectors(d, EJY).normalize(); girarMundo(h, _apQ[0].setFromAxisAngle(x, Math.min(1.5, v1 - v0))); };
  for (const k of ['R', 'L']) { const l = H.L[k]; sube(H['a' + k], l.lA, .05); sube(H['e' + k], l.lB, .045); sube(H['m' + k], .17, .025); }
}
