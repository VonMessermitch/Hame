/* MANOS · brazos en primera persona (mismos brazos y mismo cierre de dedos que The Veil Below) con Mannlicher, Steyr y Bergmann.
   Espacio del arma: cañón a -Z, origen en la palma derecha. El arma manda; las manos la siguen y la sueltan para recargar. */
'use strict';
const GLB = {}, FP = { g: new T.Group(), R: null, L: null, arm: null, mats: [], p: {}, ap: 0, saca: 1 };
const DEDOS = ['point', 'middle', 'ring', 'pink', 'thumb'], CARNE = .0085, PALMA = .020;
function clonarPiel(o) { const c = o.clone(), A = [], B = []; o.traverse((n) => A.push(n)); c.traverse((n) => B.push(n)); A.forEach((n, i) => { if (n.isSkinnedMesh) { const s = n.skeleton.clone(); s.bones = n.skeleton.bones.map((h) => B[A.indexOf(h)]); B[i].bind(s, n.bindMatrix); } }); return c; }
/* la malla termina en una tapa a 17 cm del codo: se prolonga la manga para que el corte nunca entre en cuadro */
function alargarManga(m, l) {
  const g = m.geometry, P = g.attributes.position; if (g.userData.larga) return; g.userData.larga = 1;
  const s = l === 'R' ? 1 : -1, E = new T.Vector3(.221 * s, -.012, -.025), A = new T.Vector3(.164 * s, .05, .169).sub(E).normalize(), v = new T.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (v.clone().sub(E).dot(A) > .12) { v.addScaledVector(A, .35); P.setXYZ(i, v.x, v.y, v.z); } }
  P.needsUpdate = true;
}
function hacerBrazo(l) {
  const c = clonarPiel(GLB.brazos_fp), o = l === 'R' ? 'L' : 'R', H = {}; c.traverse((n) => { H[n.name.replace(/_0*\d+$/, '')] = n; }); c.children.slice().forEach((n) => { if (n.name.startsWith(o + '_') || n.name === 'malla_' + o || n.name === 'brazo_' + o) c.remove(n); });
  c.position.set(0, 0, 0); c.updateMatrixWorld(true); const hu = (n) => H[l + '_' + n], wp = (n) => new T.Vector3().setFromMatrixPosition(hu(n).matrixWorld), wq = (n) => { const q = new T.Quaternion(); n.matrixWorld.decompose(new T.Vector3(), q, new T.Vector3()); return q; };
  const W = wp('wrist'), F = wp('middle1').sub(W), S = wp('point1').sub(wp('pink1')).normalize(), fl = F.length(); F.normalize(); S.addScaledVector(F, -S.dot(F)).normalize(); const Nn = new T.Vector3().crossVectors(F, S); if (Nn.y > 0) Nn.negate();
  const C = W.clone().addScaledVector(F, fl * .98).addScaledVector(Nn, PALMA + .012), Z = F.clone().negate(), X = new T.Vector3().crossVectors(S, Z), m = new T.Matrix4().makeBasis(X, S, Z).setPosition(C).invert(), pv = new T.Group(), inn = new T.Group(); inn.applyMatrix4(m); inn.add(c); pv.add(inn);
  pv.traverse((q) => { if (q.isMesh) { alargarManga(q, l); const v = q.material; q.material = new T.MeshPhongMaterial({ map: v.map, skinning: true, color: 0xb0a090, shininess: 8, specular: 0x181410 }); q.frustumCulled = false; FP.mats.push(q.material); } });
  /* esqueleto de los dedos en el espacio de la palma, para calcular el cierre sin tocar la escena */
  const qm = new T.Quaternion().setFromRotationMatrix(m), D = {}; for (const d of DEDOS) { const b = [1, 2, 3].map((i) => hu(d + i)), p = [1, 2, 3].map((i) => wp(d + i).applyMatrix4(m)); p.push(p[2].clone().add(p[2].clone().sub(p[1]).multiplyScalar(.92))); D[d] = { b, p, Q: b.map((n) => qm.clone().multiply(wq(n))), Q0: qm.clone().multiply(wq(b[0].parent)) }; }
  /* antebrazo: gira en la muñeca para que el codo quede siempre abajo y fuera de cuadro */
  const a = hu('arm'), e = hu('elbow'), w = hu('wrist'), E0 = c.worldToLocal(wp('elbow')), W0 = c.worldToLocal(wp('wrist')), qc = wq(c).invert();
  pv.userData = { l, D, sN: Math.sign(Nn.dot(X)), a, w, c, W0, d0: W0.clone().sub(E0).normalize(), len: W0.distanceTo(E0), ea: E0.clone().sub(a.position), qa: a.quaternion.clone(), qe: qc.clone().multiply(wq(e)), qw: qc.clone().multiply(wq(w)), codo: new T.Vector3(l === 'R' ? .4 : -.4, -.56, .06) }; return pv;
}
const _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), _v1 = new T.Vector3(), _v2 = new T.Vector3(), _m1 = new T.Matrix4(), _eu = new T.Euler();
function antebrazo(pv) { const u = pv.userData; pv.updateMatrix(); const inn = pv.children[0]; _m1.multiplyMatrices(pv.matrix, inn.matrix).multiply(u.c.matrix).invert(); _v1.copy(u.codo).applyMatrix4(_m1); _v2.copy(u.W0).sub(_v1).normalize(); _q1.setFromUnitVectors(u.d0, _v2); u.a.quaternion.copy(_q1).multiply(u.qa); _v1.copy(u.W0).addScaledVector(_v2, -u.len); u.a.position.copy(_v1).sub(_v2.copy(u.ea).applyQuaternion(_q1)); _q2.copy(_q1).multiply(u.qe).invert(); u.w.quaternion.copy(_q2).multiply(u.qw); }

/* ------------------------------------------------------------------ cierre de los dedos */
/* s: { c centro, F hacia dónde apuntan los nudillos, N hacia dónde mira la palma, eje, r radio, gat gatillo, pul punta del pulgar, max tope de cierre } en espacio del arma */
function agarre(pv, s) {
  const u = pv.userData, F = V3(s.F).normalize(), N = V3(s.N); N.addScaledVector(F, -N.dot(F)).normalize(); const Z = F.clone().negate(), X = N.clone().multiplyScalar(u.sN), Y = new T.Vector3().crossVectors(Z, X), q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)), c = V3(s.c), r = s.r || .018, p = c.clone().addScaledVector(N, PALMA - r), iq = q.clone().invert(), loc = (v) => V3(v).sub(p).applyQuaternion(iq), C = loc(s.c), E = s.eje ? V3(s.eje).normalize().applyQuaternion(iq) : new T.Vector3(0, 1, 0), t = new T.Vector3();
  const sd = (v) => { t.copy(v).sub(C); return Math.sqrt(Math.max(0, t.lengthSq() - Math.pow(t.dot(E), 2))) - r - CARNE; }, eje = new T.Vector3(0, -u.sN, 0), nor = new T.Vector3(u.sN, 0, 0), out = [], max = s.max === undefined ? 1 : s.max;
  const cad = (D, qs) => { const P = [D.p[0]]; for (let i = 0; i < 3; i++) P.push(D.p[i + 1].clone().sub(D.p[i]).applyQuaternion(qs[i]).add(P[i])); return P; }, aa = (e, a) => new T.Quaternion().setFromAxisAngle(e, a);
  for (const d of DEDOS) {
    const D = u.D[d]; let qs = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()];
    if (d === 'thumb') {   /* pulgar: cadena corta hacia un punto del lado opuesto */
      const M_ = s.pul ? loc(s.pul) : C.clone().addScaledVector(nor, (r + CARNE) * .8).add(V3(0, .016, -.012)); for (let it = 0; it < 22; it++) for (let i = 2; i >= 0; i--) { const P = cad(D, qs), a = P[3].clone().sub(P[i]).normalize(), b = M_.clone().sub(P[i]).normalize(), g = a.angleTo(b); if (g < .01) continue; const R_ = new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(a, b), Math.min(1, [.1, .07, .05][i] / g)); for (let k = i; k < 3; k++) qs[k].premultiply(R_); }
    } else if (d === 'point' && s.gat) {   /* índice: busca el gatillo */
      const G_ = loc(s.gat); let m = 1e9, w = null; for (let a = -.45; a <= .46; a += .09) for (let b = 0; b < 1.25; b += .09) for (let c_ = 0; c_ < 1.5; c_ += .1) { const q1 = aa(nor, a).multiply(aa(eje, b)), q2 = q1.clone().multiply(aa(eje, c_)), Q_ = [q1, q2, q2.clone().multiply(aa(eje, c_ * .55))], e = cad(D, Q_)[3].distanceToSquared(G_) + (a * a * 2 + b * b * .3 + c_ * c_ * .3) * .00002; if (e < m) { m = e; w = Q_; } } qs = w;
    } else {
      let ac = new T.Quaternion(); for (let i = 0; i < 3; i++) { const lim = [1.55, 1.8, 1.25][i] * max; let g = 0; for (; g < lim; g += .05) { const z = ac.clone().multiply(aa(eje, g + .05)), v = D.p[i + 1].clone().sub(D.p[i]).applyQuaternion(z), P0 = cad(D, qs)[i]; if (sd(P0.clone().addScaledVector(v, .55)) < 0 || sd(P0.clone().addScaledVector(v, 1)) < (i === 0 ? .002 : 0)) break; } ac = ac.clone().multiply(aa(eje, g)); for (let k = i; k < 3; k++) qs[k] = ac.clone(); }
    }
    let pad = D.Q0.clone(); for (let i = 0; i < 3; i++) { const w = qs[i].clone().multiply(D.Q[i]); out.push(pad.clone().invert().multiply(w)); pad = w; }
  }
  return { p, q, d: out, c };
}
const _pq = new T.Quaternion(), _pp = new T.Vector3();
/* coloca la mano entre dos agarres (k 0..1), corrida (dx,dy,dz) en el espacio del arma, sobre el grupo base */
function mano(pv, base, A, B, k, d) {
  _pp.copy(A.p); _pq.copy(A.q); if (B && k > 0) { _pp.lerp(B.p, k); _pq.slerp(B.q, k); } if (d) { _pp.x += d[0]; _pp.y += d[1]; _pp.z += d[2]; } _pp.applyQuaternion(base.quaternion).add(base.position); pv.position.copy(_pp); pv.quaternion.copy(base.quaternion).multiply(_pq);
  let i = 0; for (const n of DEDOS) for (const b of pv.userData.D[n].b) { b.quaternion.copy(A.d[i]); if (B && k > 0) b.quaternion.slerp(B.d[i], k); i++; }
}


const DER = [-1, 0, 0], IZQ = [1, 0, 0];
const FUEGO = {
  /* Mannlicher M95: cerrojo recto y peine de cinco */
  fusil: { base: [.125, -.195, -.26, .055, .1, .03], mira: [0, -.088, -.42], mp: .02, boca: [0, .046, -1.03], R: { emp: { c: [.002, -.004, .004], F: [.03, -.46, -.89], N: [-.92, .38, -.1], r: .0205, gat: [.004, -.028, -.073], pul: [-.02, .03, -.03] }, cerr: { c: [.056, .05, -.083], F: [-.25, .2, -.95], N: [-.9, -.1, .2], r: .012 }, peine: { c: [.004, .135, -.16], F: [-.5, -.6, -.6], N: [-.5, -.6, .5], eje: [0, 1, 0], r: .013 }, saco: { c: [.16, -.36, .06], F: [0, -.6, -.8], N: DER, r: .013 } },
    L: { sop: { c: [0, .002, -.37], F: [.82, .1, -.57], N: [0, 1, 0], eje: [0, 0, 1], r: .0225, pul: [-.028, .012, -.41] } } },
  subfusil: { base: [.125, -.225, -.27, .05, .09, .03], mira: [0, -.146, -.36], boca: [0, .085, -.7], R: { emp: { c: [0, .004, 0], F: [.02, -.4, -.9], N: [-.94, .3, -.1], r: .019, gat: [.003, .036, -.056], pul: [-.018, .04, -.02] }, cerr: { c: [.05, .1, -.2], F: [-.25, .2, -.95], N: [-.9, -.1, .2], r: .012 } },
    L: { sop: { c: [0, .045, -.36], F: [.82, .1, -.57], N: [0, 1, 0], eje: [0, 0, 1], r: .023, pul: [-.03, .06, -.39] }, carg: { c: [0, 0, -.28], F: [.5, .2, -.8], N: [.8, .1, .3], eje: [0, 1, 0], r: .018 }, saco: { c: [-.2, -.42, 0], F: [.4, -.2, -.8], N: [.8, .3, 0], eje: [0, 1, 0], r: .018 } } },
  /* Steyr M1912: corredera, peine de ocho por arriba */
  pistola: { base: [.14, -.15, -.47, .04, .03, .02], mira: [0, -.107, -.42], boca: [0, .091, -.178], R: { emp: { c: [0, -.012, .002], F: [0, -.2, -.98], N: DER, r: .0175, gat: [.003, .05, -.042], pul: [-.016, .046, -.028] } },
    L: { sop: { c: [-.004, -.03, -.006], F: [.55, -.1, -.8], N: [.8, .1, -.4], eje: [0, 1, 0], r: .032, max: .8 }, carga: { c: [.004, .132, -.05], F: [.6, -.5, -.6], N: [.1, -.9, .3], eje: [0, 1, 0], r: .01 }, saco: { c: [-.12, -.34, .1], F: [.4, -.5, -.6], N: [0, -1, 0], r: .012 } } },
  granada: { base: [.24, -.26, -.42, 0, .1, 0], mira: [.24, -.26, -.42], boca: [0, 0, 0], R: { emp: { c: [0, 0, 0], F: [0, .1, -1], N: DER, r: .02 } }, L: { saco: { c: [-.2, -.42, 0], F: [.4, -.2, -.8], N: [.8, .3, 0], eje: [0, 1, 0], r: .018 } } }
};
/* las manos se dibujan delante de todo: así el arma no se hunde en la pared */
function alFrente(g) { g.traverse((m) => { if (m.isMesh || m.isSprite) { m.onBeforeRender = (q) => q.getContext().depthRange(0, .08); m.onAfterRender = (q) => q.getContext().depthRange(0, 1); m.frustumCulled = false; } }); }
function hacerFP() {
  FP.R = hacerBrazo('R'); FP.L = hacerBrazo('L'); FP.arm = new T.Group(); FP.g.add(FP.R, FP.L, FP.arm); CAM.add(FP.g); FP.g.visible = false; for (const k in FUEGO) { const A = FUEGO[k], z = k === 'subfusil' ? ESCA[k] : 1; /* medida real del arma: los agarres sobre ella, la mira y la boca se corren con el modelo */ if (z !== 1 && !A.med) { A.med = z; A.mira[1] *= z; A.boca = A.boca.map((v) => v * z); for (const M of [A.R, A.L]) for (const n in M) if (!/^saco/.test(n)) { const G = M[n]; G.c = G.c.map((v) => v * z); for (const h of ['gat', 'pul']) if (G[h]) G[h] = G[h].map((v) => v * z); } } A.aR = {}; A.aL = {}; for (const n in A.R) A.aR[n] = agarre(FP.R, A.R[n]); for (const n in A.L) A.aL[n] = agarre(FP.L, A.L[n]); }
  FP.M = {}; for (const k of ['fusil', 'pistola', 'subfusil']) { const m = FP.M[k] = modelo({ fusil: 'mannlicher', pistola: 'steyr' }[k] || k); if (k === 'subfusil') m.scale.setScalar(ESCA[k]); } const ho = FP.hoja = modelo('hoja3'); ho.position.set(0, .024, -.985); ho.rotation.x = HP; ho.visible = false; ho.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive = new T.Color(0x34373c); } }); FP.M.fusil.add(ho); const gr = FP.M.granada = new T.Group(); gr.add(meshU([[gC, 0x6a4a2c, 0, -.02, 0, 0, 0, 0, .026, .2, .026], [gC, 0x4a4f40, 0, .12, 0, 0, 0, 0, .062, .1, .062], [gC, 0x33362c, 0, .172, 0, 0, 0, 0, .05, .012, .05]])); gr.p = {};
  const pe = FP.peine = meshU([[gB, 0x4a4a4c, 0, 0, 0, 0, 0, 0, .013, .05, .05]].concat([0, 1, 2, 3, 4].map((i) => [gC, 0xb08a3c, 0, -.018 + i * .0105, -.012, HP, 0, 0, .0105, .062, .0105]))); pe.visible = false; alFrente(FP.g);
}
function ponerArma(k) { const P = FP.arm; while (P.children.length) P.remove(P.children[0]); P.add(FP.M[k], FP.peine); FP.peine.visible = false; FP.p = FP.M[k].p; for (const n in FP.p) { const q = FP.p[n]; if (q.isObject3D && !q.o) q.o = q.position.clone(); } FP.k = k; FP.F = FUEGO[k]; FP.saca = 1; alFrente(P); }
/* qué hace cada mano al tirar y al recargar. k: recarga 0..1, tk: ciclo del tiro 0..1. Devuelve el corrimiento del arma */
const MANEJO = {
  fusil(k, tk) {
    const F = FP.F, p = FP.p, c = .086, pe = FP.peine; let h = 0, z = 0, w = 0; pe.visible = false;
    if (k > 0) { z = c * ida(k, .1, .18, .76, .84); if (k < .2) h = tramo(k, 0, .08); else if (k < .66) { const s = tramo(k, .22, .33), v = tramo(k, .36, .47), m = tramo(k, .5, .57); if (k < .345) mano(FP.R, FP.arm, F.aR.cerr, F.aR.saco, s, [0, 0, z * (1 - s)]); else { mano(FP.R, FP.arm, F.aR.saco, F.aR.peine, v, [0, -.055 * m, 0]); pe.visible = k < .6; pe.position.set(lerp(.15, .001, v), lerp(-.3, .112, v) - .06 * m, lerp(.05, -.163, v)); } h = -1; } else { const v = tramo(k, .62, .74); mano(FP.R, FP.arm, F.aR.peine, F.aR.cerr, v, [0, -.055 * (1 - v), z * v]); h = k < .75 ? -1 : 1 - tramo(k, .87, .97); } w = ida(k, 0, .12, .86, 1); }
    else if (tk > 0) { h = ida(tk, .2, .33, .74, .9); z = c * ida(tk, .35, .48, .54, .7); w = h * .7; }
    if (p.cerrojo) { p.cerrojo.position.z = p.cerrojo.o.z + z; } if (h >= 0) mano(FP.R, FP.arm, F.aR.emp, F.aR.cerr, h, [0, 0, z * h]); mano(FP.L, FP.arm, F.aL.sop); return [-.02 * w, .015 * w, .03 * w + z * .12, .12 * w, .1 * w, -.2 * w];
  },
  subfusil(k, tk) {
    const F = FP.F, C = FP.p.cargador, B = FP.p.cerrojo; if (B) B.position.z = B.o.z + (tk > 0 ? .05 * (1 - tk) : 0) + .07 * ida(k, .84, .89, .9, .93); C.position.copy(C.o); C.visible = true; mano(FP.R, FP.arm, F.aR.emp, F.aR.cerr, ida(k, .78, .84, .92, .98), [0, 0, .07 * ida(k, .84, .89, .9, .93)]); if (k <= 0) { mano(FP.L, FP.arm, F.aL.sop); return [0, 0, 0, 0, 0, 0]; }
    const sale = tramo(k, .16, .26), baja = tramo(k, .26, .4), sube = tramo(k, .48, .62), mete = tramo(k, .62, .7), dy = -.12 * (k < .45 ? sale : 1 - mete), b = k < .45 ? baja : 1 - sube; C.visible = k < .4 || k > .48; C.position.y += dy - .34 * b; C.position.x -= .2 * b; C.position.z += .26 * b; if (k < .15) mano(FP.L, FP.arm, F.aL.sop, F.aL.carg, tramo(k, 0, .14)); else if (k < .72) mano(FP.L, FP.arm, F.aL.carg, F.aL.saco, b, [0, dy * (1 - b), 0]); else mano(FP.L, FP.arm, F.aL.carg, F.aL.sop, tramo(k, .72, .8)); const w = ida(k, 0, .14, .84, 1); return [.01 * w, .05 * w, .02 * w, .3 * w, -.1 * w, .3 * w];
  },
  pistola(k, tk) {
    const F = FP.F, p = FP.p, B = p.cerrojo, pe = FP.peine; mano(FP.R, FP.arm, F.aR.emp); const ab = k > 0 ? ida(k, .02, .1, .8, .85) : tk > 0 ? 1 - tramo(tk, .1, .6) : 0; if (B) B.position.z = B.o.z + .045 * ab; if (p.martillo) p.martillo.rotation.x = -.7 * ab; pe.visible = false; if (k <= 0) { mano(FP.L, FP.arm, F.aL.sop); return [0, 0, 0, 0, 0, 0]; }
    const v = tramo(k, .28, .48), m = tramo(k, .52, .64); if (k < .22) mano(FP.L, FP.arm, F.aL.sop, F.aL.saco, tramo(k, .04, .2)); else if (k < .72) { mano(FP.L, FP.arm, F.aL.saco, F.aL.carga, v, [0, .02 - .04 * m, 0]); pe.visible = k < .68; pe.position.set(lerp(-.12, 0, v), lerp(-.32, .142, v) - .05 * m, lerp(.08, -.055, v)); } else mano(FP.L, FP.arm, F.aL.carga, F.aL.sop, tramo(k, .74, .92)); const w = ida(k, 0, .14, .86, 1); return [-.04 * w, .02 * w, .06 * w, .35 * w, .2 * w, .3 * w];
  },
  granada() { mano(FP.R, FP.arm, FP.F.aR.emp); mano(FP.L, FP.arm, FP.F.aL.saco); return [0, 0, 0, 0, 0, 0]; }
};
const AGI = { r: [.135, -.3, -.33, 0, 0, 0], w: [0, 0, 0, 0, 0, 0], k: [0, 0, 0], kv: [0, 0, 0], x: 0, y: 0, t: 0 };
function golpeArma(z, rx, ry) { AGI.kv[0] += z; AGI.kv[1] += rx; AGI.kv[2] += ry; }
function pasoManos(dt, vel) {
  const j = JUG, gr = j.lanza > 0; if (FP.k !== (gr ? 'granada' : j.arma)) ponerArma(gr ? 'granada' : j.arma); const F = FP.F, a = ARMAS[j.arma], tb = j.tiroT > 0 ? 1 - j.tiroT / a.vel : 0, ap = j.ap && !j.recarga && !gr && !(j.arma === 'fusil' && tb > .16 && tb < .92) && !j.corre; FP.ap += ((ap ? 1 : 0) - FP.ap) * (1 - Math.pow(.0003, dt)); FP.saca = Math.max(0, FP.saca - dt * 3); const fz = 1 - FP.ap * .86; AGI.t += dt * (1.6 + vel * 1.75) * (vel > .3 ? 1 : 0); const bb = Math.min(1, vel / 4), bx = Math.sin(AGI.t) * .016 * bb, by = Math.abs(Math.cos(AGI.t)) * .016 * bb;
  const P = F.base.slice(); for (let i = 0; i < 3; i++) { P[i] = lerp(P[i], F.mira[i], FP.ap); P[i + 3] *= 1 - FP.ap; } P[3] += (F.mp || 0) * FP.ap; if (j.corre && !j.recarga && vel > 3) { P[0] -= .01; P[1] -= .05; P[3] -= .32; P[4] += .62; P[5] += .12; } const kr = 1 - Math.pow(.00002, dt); for (let i = 0; i < 6; i++) AGI.r[i] += (P[i] - AGI.r[i]) * kr;
  AGI.x *= Math.pow(.001, dt); AGI.y *= Math.pow(.001, dt); const sx = cl(AGI.x, -.05, .05) * fz, sy = cl(AGI.y, -.05, .05) * fz; for (let q = dt; q > 0; q -= .012) { const h = Math.min(q, .012); for (let i = 0; i < 3; i++) { AGI.kv[i] += (-AGI.k[i] * 361 - AGI.kv[i] * 21) * h; AGI.k[i] += AGI.kv[i] * h; } }
  const r = AGI.r, S = FP.saca * FP.saca, re = Math.sin(RELOJ * 1.3) * .002 * fz, A = FP.arm; A.position.set(r[0] + bx * fz + sx, r[1] - by * fz + sy + re - S * .36, r[2] + AGI.k[0]); A.rotation.set(r[3] + AGI.k[1] - S * .8 + sy * 1.6, r[4] + AGI.k[2] + sx * 2.2, r[5] + bx * fz + sx * 1.2); if (gr) { const t = 1 - j.lanza / .7; A.rotation.x += .9 * ida(t, 0, .45, .5, .66) - 1.2 * tramo(t, .5, .7); A.position.z += .16 * ida(t, 0, .45, .5, .6) - .3 * tramo(t, .5, .68); A.position.y += .26 * ida(t, 0, .45, .62, .95); FP.M.granada.visible = t < .62; }
  if (!gr && j.arma === 'fusil') { const b = j.bayT || 0; FP.hoja.visible = b > .55; if (b > 0 && b < 1) { /* baja el fusil y la calza en la boca */ const w = ida(b, 0, .28, .72, 1), m = ida(b, .5, .56, .6, .68); A.position.y -= .17 * w; A.position.z += .1 * w + .03 * m; A.position.x -= .02 * w; A.rotation.x += .3 * w; A.rotation.y += .12 * w; A.rotation.z += .25 * w; } if (b >= .72) { /* en guardia, con la hoja a la vista */ const w = tramo(b, .72, 1) * (1 - FP.ap); A.rotation.x += .13 * w; A.rotation.y += .13 * w; A.position.x += .03 * w; } if (j.esT > 0) { const t = 1 - j.esT / .62, a = ida(t, 0, .2, .24, .36), g = ida(t, .24, .4, .48, .95); A.position.z += .13 * a - .2 * g; A.position.x -= .06 * g; A.position.y -= .02 * g; A.rotation.x -= .02 * g; A.rotation.y += .03 * g; } }
  A.updateMatrix(); const k = j.recarga > 0 ? cl(1 - j.recarga / a.rec, .001, 1) : 0, L = MANEJO[FP.k](k, tb), q = 1 - Math.pow(.00005, dt); for (let i = 0; i < 6; i++) AGI.w[i] += (L[i] - AGI.w[i]) * q; const w = AGI.w; A.position.x += w[0]; A.position.y += w[1]; A.position.z += w[2]; A.rotation.x += w[3]; A.rotation.y += w[4]; A.rotation.z += w[5]; MANEJO[FP.k](k, tb); FP.R.userData.codo.set(.4, -.56 - .1 * FP.ap, .06); FP.L.userData.codo.set(-.4, -.56 - .1 * FP.ap, .06); antebrazo(FP.R); antebrazo(FP.L);
}
/* boca del arma en el mundo */
function bocaFP(o) { FP.arm.updateMatrixWorld(true); return o.set(...FP.F.boca).applyMatrix4(FP.arm.matrixWorld); }
try { window.createImageBitmap = undefined; } catch (e) { }   /* GLTFLoader usa <img>, algunos visores bloquean fetch(blob:) */
async function cargarBrazos() { const ab = await inflar('glb_brazos_fp'); await new Promise((ok, mal) => new T.GLTFLoader().parse(ab, '', (g) => { GLB.brazos_fp = g.scene; ok(); }, mal)); }
