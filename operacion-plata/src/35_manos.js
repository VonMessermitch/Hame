/* MANOS · brazos en primera persona (mismos brazos y mismo cierre de dedos que The Veil Below) con Mannlicher, Steyr y Bergmann.
   Espacio del arma: cañón a -Z, origen en la palma derecha. El arma manda; las manos la siguen y la sueltan para recargar. */
'use strict';
const GLB = {}, FP = { g: new T.Group(), R: null, L: null, arm: null, mats: [], p: {}, ap: 0, apv: 0, saca: 1 };
const DEDOS = ['point', 'middle', 'ring', 'pink', 'thumb'], CARNE = .0085, PALMA = .020;
function clonarPiel(o) { const c = o.clone(), A = [], B = []; o.traverse((n) => A.push(n)); c.traverse((n) => B.push(n)); A.forEach((n, i) => { if (n.isSkinnedMesh) { const s = n.skeleton.clone(); s.bones = n.skeleton.bones.map((h) => B[A.indexOf(h)]); B[i].bind(s, n.bindMatrix); } }); return c; }
/* la malla termina en una tapa a 17 cm del codo: se prolonga la manga para que el corte nunca entre en cuadro */
function alargarManga(m, l) {
  const g = m.geometry, P = g.attributes.position; if (g.userData.larga) return; g.userData.larga = 1;
  const s = l === 'R' ? 1 : -1, E = new T.Vector3(.221 * s, -.012, -.025), A = new T.Vector3(.164 * s, .05, .169).sub(E).normalize(), v = new T.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const h = v.clone().sub(E).dot(A); if (h > -.2) { /* la manga venía inflada y tapaba la mira: se afina hacia el codo */ const q = E.clone().addScaledVector(A, h); v.sub(q).multiplyScalar(lerp(1, .74, tramo(h, -.2, -.02))).add(q); if (h > .12) v.addScaledVector(A, .35); P.setXYZ(i, v.x, v.y, v.z); } }
  P.needsUpdate = true;
}
function hacerBrazo(l) {
  const c = clonarPiel(GLB.brazos_fp), o = l === 'R' ? 'L' : 'R', H = {}; c.traverse((n) => { H[n.name.replace(/_0*\d+$/, '')] = n; }); c.children.slice().forEach((n) => { if (n.name.startsWith(o + '_') || n.name === 'malla_' + o || n.name === 'brazo_' + o) c.remove(n); });
  c.position.set(0, 0, 0); c.updateMatrixWorld(true); const hu = (n) => H[l + '_' + n], wp = (n) => new T.Vector3().setFromMatrixPosition(hu(n).matrixWorld), wq = (n) => { const q = new T.Quaternion(); n.matrixWorld.decompose(new T.Vector3(), q, new T.Vector3()); return q; };
  const W = wp('wrist'), F = wp('middle1').sub(W), S = wp('point1').sub(wp('pink1')).normalize(), fl = F.length(); F.normalize(); S.addScaledVector(F, -S.dot(F)).normalize(); const Nn = new T.Vector3().crossVectors(F, S); if (Nn.y > 0) Nn.negate();
  const C = W.clone().addScaledVector(F, fl * .98).addScaledVector(Nn, PALMA + .012), Z = F.clone().negate(), X = new T.Vector3().crossVectors(S, Z), m = new T.Matrix4().makeBasis(X, S, Z).setPosition(C).invert(), pv = new T.Group(), inn = new T.Group(); inn.applyMatrix4(m); inn.add(c); pv.add(inn);
  pv.traverse((q) => { if (q.isMesh) { alargarManga(q, l); const v = q.material, nm = TEX[61]; nm.flipY = false; q.material = new T.MeshStandardMaterial({ map: v.map, normalMap: nm, normalScale: new T.Vector2(.55, -.55), skinning: true, color: 0xb8b0a4, roughness: .88, metalness: 0, envMapIntensity: .35 }); q.material.onBeforeCompile = (s) => { Object.assign(s.uniforms, LUZ.U); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));float r=smoothstep(.1,.3,diffuseColor.r-diffuseColor.b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l)*vec3(1.22,.95,.8),r*.6);}'); }; q.frustumCulled = false; FP.mats.push(q.material); } });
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
  const Q_D = {}, cad = (D, qs) => { const P = [D.p[0]]; for (let i = 0; i < 3; i++) P.push(D.p[i + 1].clone().sub(D.p[i]).applyQuaternion(qs[i]).add(P[i])); return P; }, aa = (e, a) => new T.Quaternion().setFromAxisAngle(e, a);
  for (const d of DEDOS) {
    const D = u.D[d]; let qs = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()];
    if (d === 'thumb') {   /* pulgar: cadena corta hacia un punto del lado opuesto */
      const M_ = s.pul ? loc(s.pul) : C.clone().addScaledVector(nor, (r + CARNE) * .8).add(V3(0, .016, -.012)); for (let it = 0; it < 22; it++) for (let i = 2; i >= 0; i--) { const P = cad(D, qs), a = P[3].clone().sub(P[i]).normalize(), b = M_.clone().sub(P[i]).normalize(), g = a.angleTo(b); if (g < .01) continue; const R_ = new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(a, b), Math.min(1, [.1, .07, .05][i] / g)); for (let k = i; k < 3; k++) qs[k].premultiply(R_); }
    } else if (d === 'point' && s.gat) {   /* índice: busca el gatillo */
      const G_ = loc(s.gat); let m = 1e9, w = null; for (let a = -.45; a <= .46; a += .09) for (let b = 0; b < 1.25; b += .09) for (let c_ = 0; c_ < 1.5; c_ += .1) { const q1 = aa(nor, a).multiply(aa(eje, b)), q2 = q1.clone().multiply(aa(eje, c_)), Q_ = [q1, q2, q2.clone().multiply(aa(eje, c_ * .55))], e = cad(D, Q_)[3].distanceToSquared(G_) + (a * a * 2 + b * b * .3 + c_ * c_ * .3) * .00002; if (e < m) { m = e; w = Q_; } } qs = w;
    } else {
      let ac = new T.Quaternion(); for (let i = 0; i < 3; i++) { const lim = [1.55, 1.8, 1.25][i] * max; let g = 0; for (; g < lim; g += .05) { const z = ac.clone().multiply(aa(eje, g + .05)), v = D.p[i + 1].clone().sub(D.p[i]).applyQuaternion(z), P0 = cad(D, qs)[i]; if (sd(P0.clone().addScaledVector(v, .55)) < 0 || sd(P0.clone().addScaledVector(v, 1)) < (i === 0 ? .002 : 0)) break; } ac = ac.clone().multiply(aa(eje, g)); for (let k = i; k < 3; k++) qs[k] = ac.clone(); }
    }
    Q_D[d] = qs; let pad = D.Q0.clone(); for (let i = 0; i < 3; i++) { const w = qs[i].clone().multiply(D.Q[i]); out.push(pad.clone().invert().multiply(w)); pad = w; }
  }
  return { p, q, d: out, c, qs: Q_D };
}
const _pq = new T.Quaternion(), _pp = new T.Vector3();
/* coloca la mano entre dos agarres (k 0..1), corrida (dx,dy,dz) en el espacio del arma, sobre el grupo base */
function mano(pv, base, A, B, k, d) {
  _pp.copy(A.p); _pq.copy(A.q); if (B && k > 0) { _pp.lerp(B.p, k); _pq.slerp(B.q, k); } if (d) { _pp.x += d[0]; _pp.y += d[1]; _pp.z += d[2]; } _pp.applyQuaternion(base.quaternion).add(base.position); pv.position.copy(_pp); pv.quaternion.copy(base.quaternion).multiply(_pq);
  let i = 0; for (const n of DEDOS) for (const b of pv.userData.D[n].b) { b.quaternion.copy(A.d[i]); if (B && k > 0) b.quaternion.slerp(B.d[i], k); i++; }
}


/* ------------------------------------------------------------------ acero, nogal y cuero: relieve y metal de cada modelo, con el cielo del mapa reflejado */
const FPMAT = { t40: { n: 53, o: 54, e: 1.5 }, t19: { c: 50, n: 51, o: 52, e: 1.35 }, t13: { n: 57, o: 58, e: 1.2 }, t16: { n: 55, o: 56, e: 1.15 }, t18: { n: 59, o: 60, e: .8 }, t14: { m: .9, r: .32, e: 1.2 }, t15: { m: .9, r: .32, e: 1.2 }, t17: { m: 0, r: .8, e: .5 }, /* Mauser: acero pavonado, acero claro y nogal */ t10: { c: 13, n: 57, o: 58, e: 1.2 }, t11: { c: 16, n: 55, o: 56, e: 1.15 }, t12: { c: 18, n: 59, o: 60, e: .8 } }, FPM = {};
function matFP(k) {
  if (FPM[k]) return FPM[k]; const D = FPMAT[k] || { m: .5, r: .5, e: .8 }, o = { vertexColors: true, roughness: D.r === undefined ? 1 : D.r, metalness: D.m === undefined ? 1 : D.m, envMapIntensity: D.e }; if (/^t\d+$/.test(k)) o.map = TEX[D.c || +k.slice(1)]; if (D.n) { o.normalMap = TEX[D.n]; o.roughnessMap = o.metalnessMap = TEX[D.o]; } const m = FPM[k] = new T.MeshStandardMaterial(o); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, LUZ.U); s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\ndiffuseColor.rgb*=mix(vec3(.56,.47,.4),vec3(1.),metalnessFactor);'); }; /* la madera no se lava con el cielo */ FP.mats.push(m); return m;
}
function modeloFP(n) { const g = modelo(n), M = {}; for (const q of CAB[n].p) for (const m of q.m) M[geoDe(m).uuid] = m.m; g.traverse((m) => { if (m.isMesh) m.material = matFP(M[m.geometry.uuid]); }); return g; }
/* cielo reducido para los reflejos: horizonte, suelo y dos ventanas de luz que corren por el cañón */
function reflejos() {
  if (FP.hora === MUN.hora || !REN || !FP.mats.length) return; FP.hora = MUN.hora; const H = HORAS[MUN.hora], S = new T.Scene(), g = new T.SphereGeometry(10, 20, 14), P = g.attributes.position, C = [], a = new T.Color(H.a), h = new T.Color(H.h), s = new T.Color(H.su).multiplyScalar(.45), c = new T.Color(); for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 10; if (y > 0) c.copy(h).lerp(a, Math.pow(y, .6)); else c.copy(h).multiplyScalar(.75).lerp(s, Math.min(1, -y * 5)); C.push(c.r, c.g, c.b); } g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); S.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const luz = (d, w, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, w * 1.6), new T.MeshBasicMaterial({ color: new T.Color(H.sol).multiplyScalar(k * (.4 + H.i)), side: T.DoubleSide })); m.position.set(...d).normalize().multiplyScalar(7); m.lookAt(0, 0, 0); S.add(m); }; luz(H.d, 3.4, 3.2); luz([-H.d[0], .7, -H.d[2]], 3, 1.1); const G = new T.PMREMGenerator(REN), rt = G.fromScene(S, .03); G.dispose(); S.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); if (FP.env) FP.env.dispose(); FP.env = rt; for (const m of FP.mats) { m.envMap = rt.texture; m.needsUpdate = true; }
}
const CODO_R0 = [.4, -.56, .06], CODO_L0 = [-.4, -.56, .06], _cR = [0, 0, 0], _cL = [0, 0, 0];
const DER = [-1, 0, 0], IZQ = [1, 0, 0];
const FUEGO = {
  /* Mannlicher M95: cerrojo recto y peine de cinco */
  fusil: { base: [.09, -.108, -.15, .078, .185, .04], /* recargando o con la bayoneta, a la distancia de antes: si no, la culata tapa todo */ lejos: [.115, -.172, -.32, .075, .15, .05], codoR: [.52, -.36, .14], codoL: [-.34, -.5, .1], mira: [0, -.088, -.42], mp: .02, boca: [0, .046, -1.03], R: { emp: { c: [.002, -.004, -.01], F: [.05, -.02, -1], N: [-.95, .3, -.05], r: .0205, gat: [.004, -.024, -.09], pul: [-.024, .022, -.05] }, cerr: { c: [.056, .05, -.083], F: [-.25, .2, -.95], N: [-.9, -.1, .2], r: .012 }, peine: { c: [.004, .135, -.16], F: [-.88, -.18, -.44], N: [-.12, -.95, .25], eje: [0, 1, 0], r: .013 }, saco: { c: [.16, -.36, .06], F: [0, -.6, -.8], N: DER, r: .013 } },
    L: { sop: { c: [0, .005, -.35], F: [.72, .12, -.68], N: [.22, .97, 0], eje: [0, 0, 1], r: .0205, pul: [-.027, .034, -.405] } } },
  subfusil: { base: [.125, -.225, -.27, .05, .09, .03], mira: [0, -.1186, -.36], mp: -.015, boca: [0, .0997, -.681], R: { emp: { c: [0, .004, 0], F: [.04, .02, -1], N: [-.96, .22, -.05], r: .019, gat: [.003, .036, -.056], pul: [-.018, .04, -.02] }, cerr: { c: [.05, .1, -.2], F: [-.25, .2, -.95], N: [-.9, -.1, .2], r: .012 } },
    L: { sop: { c: [0, .045, -.36], F: [.82, .1, -.57], N: [0, 1, 0], eje: [0, 0, 1], r: .023, pul: [-.03, .06, -.39] }, carg: { c: [0, 0, -.28], F: [.5, .2, -.8], N: [.8, .1, .3], eje: [0, 1, 0], r: .018 }, saco: { c: [-.2, -.42, 0], F: [.4, -.2, -.8], N: [.8, .3, 0], eje: [0, 1, 0], r: .018 } } },
  /* Mauser C10/22: cargador fijo delante del guardamonte, peine de diez por arriba */
  pistola: { base: [.115, -.15, -.38, .05, .07, .02], mira: [0, -.119, -.4], mp: .016, boca: [0, .099, -.285], R: { emp: { c: [0, .004, .002], F: [0, .12, -.99], N: DER, r: .0175, gat: [.003, .05, -.055], pul: [-.016, .052, -.03] } },
    L: { sop: { c: [-.004, -.014, -.006], F: [.55, .1, -.8], N: [.8, .1, -.4], eje: [0, 1, 0], r: .032, max: .8 }, carga: { c: [-.03, .142, -.122], F: [.93, .2, -.3], N: [.12, -.2, .97], eje: [0, 1, 0], r: .012 }, saco: { c: [-.12, -.34, .1], F: [.4, -.5, -.6], N: [0, -1, 0], r: .012 }, cerr: { c: [-.006, .118, .004], F: [.75, .1, -.6], N: [.1, -.95, .2], eje: [0, 0, 1], r: .012 } } },
  granada: { base: [.24, -.26, -.42, 0, .1, 0], mira: [.24, -.26, -.42], boca: [0, 0, 0], R: { emp: { c: [0, 0, 0], F: [0, .1, -1], N: DER, r: .02 } }, L: { saco: { c: [-.2, -.42, 0], F: [.4, -.2, -.8], N: [.8, .3, 0], eje: [0, 1, 0], r: .018 } } }
};
/* las manos se dibujan delante de todo: así el arma no se hunde en la pared */
function alFrente(g) { g.traverse((m) => { if (m.isMesh || m.isSprite) { m.onBeforeRender = (q) => q.getContext().depthRange(0, .08); m.onAfterRender = (q) => q.getContext().depthRange(0, 1); m.frustumCulled = false; } }); }
function hacerFP() {
  FP.R = hacerBrazo('R'); FP.L = hacerBrazo('L'); FP.arm = new T.Group(); FP.g.add(FP.R, FP.L, FP.arm); CAM.add(FP.g); FP.g.visible = false; for (const k in FUEGO) { const A = FUEGO[k], z = k === 'subfusil' ? ESCA[k] : 1; /* medida real del arma: los agarres sobre ella, la mira y la boca se corren con el modelo */ if (z !== 1 && !A.med) { A.med = z; A.mira[1] *= z; A.boca = A.boca.map((v) => v * z); for (const M of [A.R, A.L]) for (const n in M) if (!/^saco/.test(n)) { const G = M[n]; G.c = G.c.map((v) => v * z); for (const h of ['gat', 'pul']) if (G[h]) G[h] = G[h].map((v) => v * z); } } A.aR = {}; A.aL = {}; for (const n in A.R) A.aR[n] = agarre(FP.R, A.R[n]); for (const n in A.L) A.aL[n] = agarre(FP.L, A.L[n]); }
  FP.M = {}; for (const k of ['fusil', 'pistola', 'subfusil']) { const m = FP.M[k] = modeloFP({ fusil: 'mannlicher' }[k] || k); if (k === 'subfusil') m.scale.setScalar(ESCA[k]); } const ho = FP.hoja = modeloFP('hoja3'); ho.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive = new T.Color(0x2a2d32); } }); ho.position.set(0, .024, -.985); ho.rotation.x = HP; ho.visible = false;  FP.M.fusil.add(ho); const gr = FP.M.granada = new T.Group(); gr.add(meshU([[gC, 0x6a4a2c, 0, -.02, 0, 0, 0, 0, .026, .2, .026], [gC, 0x4a4f40, 0, .12, 0, 0, 0, 0, .062, .1, .062], [gC, 0x33362c, 0, .172, 0, 0, 0, 0, .05, .012, .05]])); gr.p = {};
  const pe = FP.peine = meshU([[gB, 0x4a4a4c, 0, 0, 0, 0, 0, 0, .013, .05, .05]].concat([0, 1, 2, 3, 4].map((i) => [gC, 0xb08a3c, 0, -.018 + i * .0105, -.012, HP, 0, 0, .0105, .062, .0105]))); pe.visible = false; { const L = [[gB, 0x5a5a5c, 0, 0, .012, 0, 0, 0, .0068, .092, .003]]; FP.nB = (n) => FP.peine10.geometry.setDrawRange(0, gB.index.count + 2 * n * gC.index.count); for (let i = 0; i < 10; i++) L.push([gC, 0xb08a3c, 0, -.041 + i * .0091, -.001, HP, 0, 0, .0088, .025, .0088], [gC, 0x9a6038, 0, -.041 + i * .0091, -.018, HP, 0, 0, .006, .011, .006]); FP.peine10 = meshU(L); FP.peine10.visible = false; } alFrente(FP.g);
  /* vainas servidas */ FP.va = []; for (const [n, l, r] of [['l', .05, .011], ['c', .024, .009]]) for (let i = 0; i < 7; i++) { const q = new T.Mesh(gC, FP.laton || (FP.laton = new T.MeshStandardMaterial({ color: 0xc79a4a, metalness: .9, roughness: .3 }))); q.scale.set(r, l, r); q.visible = false; q.t = 0; q.tipo = n; q.v = new T.Vector3(); ESC.add(q); FP.va.push(q); } FP.mats.push(FP.laton); hacerFogonazo();
}
function ponerArma(k) { const P = FP.arm; while (P.children.length) P.remove(P.children[0]); P.add(FP.M[k], FP.peine, FP.peine10, FP.fog); FP.fog.visible = false; FP.fogT = FP.cal = 0; AGI.k.fill(0); AGI.kv.fill(0); FP.peine.visible = FP.peine10.visible = false; FP.p = FP.M[k].p; for (const n in FP.p) { const q = FP.p[n]; if (q.isObject3D && !q.o) q.o = q.position.clone(); } FP.k = k; FP.F = FUEGO[k]; FP.saca = 1; alFrente(P); }
/* qué hace cada mano al tirar y al recargar. k: recarga 0..1, tk: ciclo del tiro 0..1. Devuelve el corrimiento del arma */
const MANEJO = {
  fusil(k, tk) {
    const F = FP.F, p = FP.p, c = .086, pe = FP.peine; let h = 0, z = 0, w = 0; pe.visible = false;
    if (k > 0) { z = c * ida(k, .1, .18, .76, .84); if (k < .2) h = tramo(k, 0, .08); else if (k < .66) { const s = tramo(k, .22, .33), v = tramo(k, .36, .47), m = tramo(k, .5, .57); if (k < .345) mano(FP.R, FP.arm, F.aR.cerr, F.aR.saco, s, [0, 0, z * (1 - s)]); else { mano(FP.R, FP.arm, F.aR.saco, F.aR.peine, v, [0, -.055 * m, 0]); pe.visible = k < .6; pe.position.set(lerp(.15, .001, v), lerp(-.3, .112, v) - .06 * m, lerp(.05, -.163, v)); } h = -1; } else { const v = tramo(k, .62, .74); mano(FP.R, FP.arm, F.aR.peine, F.aR.cerr, v, [0, -.055 * (1 - v), z * v]); h = k < .75 ? -1 : 1 - tramo(k, .87, .97); } w = ida(k, 0, .12, .86, 1); }
    else if (tk > 0) { h = ida(tk, .2, .33, .74, .9); z = c * ida(tk, .35, .48, .54, .7); w = h * .7; }
    if (p.cerrojo) { p.cerrojo.position.z = p.cerrojo.o.z + z; } if (h >= 0) mano(FP.R, FP.arm, F.aR.emp, F.aR.cerr, h, [0, 0, z * h]); mano(FP.L, FP.arm, F.aL.sop); return [-.02 * w, .015 * w, .03 * w + z * .12, .12 * w, .1 * w, -.2 * w];
  },
  subfusil(k, tk) {
    const F = FP.F, C = FP.p.cargador, B = FP.p.cerrojo; const vac = JUG.bal.subfusil ? 0 : 1, mo = vac * ida(k, .84, .89, .9, .93); if (B) B.position.z = B.o.z + (tk > 0 ? .05 * (1 - tk) : 0) + .07 * mo; C.position.copy(C.o); C.visible = true; mano(FP.R, FP.arm, F.aR.emp, F.aR.cerr, vac * ida(k, .78, .84, .92, .98), [0, 0, .07 * mo]); if (k <= 0) { mano(FP.L, FP.arm, F.aL.sop); return [0, 0, 0, 0, 0, 0]; }
    const sale = tramo(k, .16, .26), baja = tramo(k, .26, .4), sube = tramo(k, .48, .62), mete = tramo(k, .62, .7), dy = -.12 * (k < .45 ? sale : 1 - mete), b = k < .45 ? baja : 1 - sube; C.visible = k < .4 || k > .48; C.position.y += dy - .34 * b; C.position.x -= .2 * b; C.position.z += .26 * b; if (k < .15) mano(FP.L, FP.arm, F.aL.sop, F.aL.carg, tramo(k, 0, .14)); else if (k < .72) mano(FP.L, FP.arm, F.aL.carg, F.aL.saco, b, [0, dy * (1 - b), 0]); else mano(FP.L, FP.arm, F.aL.carg, F.aL.sop, tramo(k, .72, .8)); const w = ida(k, 0, .14, .84, 1); return [-.02 * w, .085 * w, -.03 * w, .24 * w, .12 * w, .34 * w];
  },
  pistola(k, tk) {
    const F = FP.F, p = FP.p, B = p.cerrojo, pe = FP.peine10; mano(FP.R, FP.arm, F.aR.emp); const ab = k > 0 ? ida(k, .02, .1, .8, .85) : tk > 0 ? 1 - tramo(tk, .1, .6) : 0; if (B) B.position.z = B.o.z + .0225 * ab; if (p.martillo) p.martillo.rotation.x = -.7 * ab; pe.visible = false; if (k <= 0) { mano(FP.L, FP.arm, F.aL.sop); return [0, 0, 0, 0, 0, 0]; }
    const v = tramo(k, .28, .48), m = tramo(k, .52, .64); FP.nB(Math.max(1, Math.min(ARMAS.pistola.cap - (JUG.bal.pistola || 0), JUG.res.pistola || 0))); if (k < .22) mano(FP.L, FP.arm, F.aL.sop, F.aL.saco, tramo(k, .04, .2)); else if (k < .72) { mano(FP.L, FP.arm, F.aL.saco, F.aL.carga, v, [0, .02 - .04 * m, 0]); pe.visible = k < .68; pe.position.set(lerp(-.12, 0, v), lerp(-.32, .152, v) - .062 * m, lerp(.08, -.111, v)); pe.rotation.y = -1.15 * (1 - tramo(k, .47, .56)); /* las balas a la vista hasta calzarlo */ } else mano(FP.L, FP.arm, F.aL.carga, F.aL.sop, tramo(k, .74, .92)); const w = ida(k, 0, .14, .86, 1); return [-.04 * w, .02 * w, .06 * w, .35 * w, .2 * w, .3 * w];
  },
  granada() { mano(FP.R, FP.arm, FP.F.aR.emp); mano(FP.L, FP.arm, FP.F.aL.saco); return [0, 0, 0, 0, 0, 0]; }
};
const AGI = { r: [.135, -.3, -.33, 0, 0, 0], w: [0, 0, 0, 0, 0, 0], k: [0, 0, 0, 0], kv: [0, 0, 0, 0], t: 0 };
function golpeArma(z, rx, ry, rz) { AGI.kv[0] += z; AGI.kv[1] += rx; AGI.kv[2] += ry; AGI.kv[3] += rz || 0; }
/* ------------------------------------------------------------------ cómo se siente cada arma, todo en una tabla
   peso: inercia al girar · w, z: resorte del retroceso (rad/s y amortiguación) · kz, kx, kr: golpe atrás, cabeceo y ladeo del arma
   sube: cuánto sube la mira por tiro (con retro = 1) · vuelve: qué parte se recupera sola y a qué ritmo (vv) · pat: deriva lateral tiro a tiro
   cam: empujón de cámara (no cambia a dónde se apunta) · humo, calor: humo de boca · fl: tamaño del fogonazo · largo: desde el ojo, para bajarla contra una pared */
const SENSA = {
  m95: { peso: 1.2, w: 16, z: .5, kz: 2.0, kx: 3.6, kr: 1.0, sube: .017, vuelve: .7, vv: 4.5, pat: [.4, -.2, .7, -.5, .1], cam: 1, humo: 4, calor: .7, fl: 1.25, largo: 1.35 },
  mauser: { peso: 1.3, w: 15, z: .48, kz: 2.2, kx: 3.9, kr: 1.3, sube: .019, vuelve: .65, vv: 4, pat: [.6, -.1, .8, -.6, .2], cam: 1.15, humo: 4, calor: .7, fl: 1.35, largo: 1.4 },
  pistola: { peso: .65, w: 24, z: .5, kz: 1.4, kx: 6.5, kr: 1.8, sube: .017, vuelve: .75, vv: 8, pat: [.2, .5, -.3, -.6, .4], cam: .45, humo: 2, calor: .35, fl: .85, largo: .85 },
  subfusil: { peso: .95, w: 27, z: .42, kz: 2.6, kx: 3.0, kr: 2.6, sube: .017, vuelve: .5, vv: 5, pat: [0, .4, .8, 1, .5, -.3, -.9, -1, -.4, .2, .7, .1, -.6], cam: .35, humo: 1, calor: .3, fl: 1.0, largo: 1.0 },
  granada: { peso: .6, w: 19, z: .55, largo: 0 },
  /* desde un vehículo: solo la cámara */ torreta: { cam: .4 }, pieza: { cam: 2.6 }, tambor: { cam: .22 }, mirilla: { cam: .55 }
};
const sensa = () => SENSA[JUG.lanza > 0 ? 'granada' : JUG.arma === 'fusil' ? CE.k : JUG.arma] || SENSA.pistola;
/* empujón de cámara: atrás y un ladeo, sin tocar la línea de tiro */
function golpeCam(k) { JUG.cj = Math.min(1.6, (JUG.cj || 0) + k * (AJ.sac ? .35 : 1)); JUG.cjS = JUG.cjS > 0 ? -1 : 1; }
/* retroceso del tiro a pie o a caballo. r = retro del arma (ya reducido si apunta) */
function retroceso(j, r) {
  const S = sensa(); if (RELOJ - (FP.ult || 0) > .45) FP.n = 0; FP.ult = RELOJ; const p = S.pat[FP.n++ % S.pat.length];
  golpeArma(S.kz * r, S.kx * r, (p * .7 + (R() - .5)) * 1.6 * r, (R() - .5) * S.kr * 2 * r);
  const dp = S.sube * r * (1 + R() * .5), dy = (p * .006 + (R() - .5) * .005) * r, p0 = j.pit; j.pit = cl(j.pit + dp, -1.45, 1.45); j.yaw += dy; j.rp = (j.rp || 0) + (j.pit - p0) * S.vuelve; j.ry = (j.ry || 0) + dy * S.vuelve; j.vv = S.vv;
  golpeCam(S.cam * r); FX.temb = Math.min(1, FX.temb + .05 * r); FP.fogT = .05; FP.fogK = S.fl; FP.cal = Math.min(4, (FP.cal || 0) + S.calor);
}
/* la mira vuelve sola hacia donde estaba (si el jugador no la bajó ya con el dedo) */
function recupera(j, dt) { if (!j.rp && !j.ry) return; const k = 1 - Math.exp(-dt * (j.vv || 5)), a = (j.rp || 0) * k, b = (j.ry || 0) * k; j.pit -= a; j.yaw -= b; j.rp -= a; j.ry -= b; if (Math.abs(j.rp) + Math.abs(j.ry) < 2e-4) j.rp = j.ry = 0; }
/* humo que se queda en el aire delante de la boca, y el hilo que sale del cañón caliente */
function humoBoca(n, hilo) {
  if (!FP.F) return; CAM.updateWorldMatrix(true, false); FP.g.updateMatrixWorld(); const b = bocaFP(_v1), d = CAM.getWorldDirection(_v2);
  for (let i = 0; i < n; i++) { const a = hilo ? .06 : .35 + i * .2, v = hilo ? .04 : .5 - i * .08; FX.h.pon(b.x + d.x * a + (R() - .5) * .04, b.y + d.y * a + (R() - .5) * .03, b.z + d.z * a + (R() - .5) * .04, d.x * v + (R() - .5) * .08, d.y * v + .05, d.z * v + (R() - .5) * .08, hilo ? .9 + R() * .5 : 1.8 + R() * 1.1, hilo ? .012 : .045, hilo ? .09 : .3 + i * .08 + R() * .1, hilo ? 0xc4c2bc : 0xaeaaa0, hilo ? .2 : .3, hilo ? .16 : .08, hilo ? .8 : 1.5); }
}
/* fogonazo en el espacio del arma: el de las partículas queda detrás del acero */
function hacerFogonazo() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.translate(32, 32); const G = x.createRadialGradient(0, 0, 0, 0, 0, 30); G.addColorStop(0, 'rgba(255,250,225,1)'); G.addColorStop(.3, 'rgba(255,190,80,.85)'); G.addColorStop(1, 'rgba(255,110,20,0)'); x.fillStyle = G; x.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, r = i % 2 ? 9 : [31, 19, 25, 17, 29, 21, 23][i >> 1]; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill();
  const m = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }), g = new T.PlaneGeometry(1, 1), F = FP.fog = new T.Group(), a = new T.Mesh(g, m), b = new T.Mesh(g, m), c2 = new T.Mesh(g, m); b.rotation.y = HP; b.scale.set(1.9, .55, 1); b.position.z = -.7; c2.rotation.x = HP; c2.scale.set(.55, 1.9, 1); c2.position.z = -.7; F.add(a, b, c2); F.visible = false; alFrente(F); F.traverse((o) => { o.renderOrder = 8; });
}
function pasoBoca(dt, F) {
  const f = FP.fog; if (FP.fogT > 0) { if (!f.visible) { const s = .16 * FP.fogK * (1 - .45 * FP.ap); f.visible = true; f.position.set(F.boca[0], F.boca[1], F.boca[2] - .03); f.rotation.z = R() * 6.28; f.scale.setScalar(s * ra(.8, 1.2)); humoBoca(Math.max(1, Math.round(sensa().humo * [.35, .6, 1][CAL.v])), 0); if (FX.luz.intensity < 1) { bocaFP(FX.luz.position); FX.luz.intensity = 1.1; } } FP.fogT -= dt; } else f.visible = false;
  FP.cal = Math.max(0, (FP.cal || 0) - dt * .9); if (FP.cal > .25 && CAL.v > 0 && RELOJ - (FP.ult || 0) > .12 && RELOJ > (FP.hiloT || 0)) { FP.hiloT = RELOJ + (CAL.v > 1 ? .07 : .13); humoBoca(1, 1); }
}
/* lo cercano que estalla sacude la cámara y el arma, aunque no hiera (el daño sigue en explota) */
{ const e0 = estallido; estallido = function (x, y, z, r, tipo) { e0(x, y, z, r, tipo); if (JUG.st === 'cine') return; const C = CAM.position, d = hyp(x - C.x, y - C.y, z - C.z), R_ = 6 + r * 4; if (d >= R_) return; const k = Math.pow(1 - d / R_, 1.5) * Math.min(1.2, r / 5); /* el temblor del mundo ya lo da explota; acá, el arma */ golpeArma(.9 * k, -2.6 * k, (R() - .5) * 3 * k, (R() - .5) * 4 * k); golpeCam(k); }; }
/* ------------------------------------------------------------------ inercia: resortes de giro, marcha, salto, respiración y pared */
const INE = { x: 0, y: 0, z: 0, l: 0, vx: 0, vy: 0, vz: 0, vl: 0, yaw: 0, pit: 0, vy0: 0, ag: 0, run: 0, br: 0, cans: 0, par: 0, parT: 0 };
function resorte(o, k, v, meta, w, z, h) { o[v] += ((meta - o[k]) * w * w - o[v] * 2 * z * w) * h; o[k] += o[v] * h; }
function pasoInercia(dt, vel, S) {
  const j = JUG, I = INE; let gy = angD(I.yaw, j.yaw), gp = j.pit - I.pit; if (Math.abs(gy) > .7 || Math.abs(gp) > .7) gy = gp = 0; /* salto de cámara, no un giro */ I.yaw = j.yaw; I.pit = j.pit; const d = Math.max(dt, .004);
  const s = Math.sin(j.yaw), c = Math.cos(j.yaw), lado = j.st === 'pie' ? j.vx * c - j.vz * s : 0, ade = j.st === 'pie' ? -j.vx * s - j.vz * c : 0;
  /* caída: el arma flota al subir, se levanta al bajar y pega abajo al pisar */
  const vy = j.st === 'pie' ? j.vy : 0; if (vy > 3 && I.vy0 <= 0) { I.vy -= .22; golpeArma(0, -.7, 0, 0); } else if (!vy && I.vy0 < -2) { const k = Math.min(1.4, -I.vy0 / 6); I.vy -= .55 * k; golpeArma(.3 * k, -2.2 * k, 0, (R() - .5) * k); golpeCam(.3 * k); } I.vy0 = vy;
  if (j.ag - I.ag > .02 * dt * 60 || I.ag - j.ag > .02 * dt * 60) I.vy += (j.ag - I.ag) * .12; I.ag = j.ag;
  const tx = cl(-(-gy / d) * .011, -.045, .045) * S.peso - lado * .0035, ty = cl(-gp / d * .009, -.035, .035) * S.peso - cl(vy * .007, -.04, .04), w = 13 / Math.sqrt(S.peso);
  for (let q = dt; q > 0; q -= .012) { const h = Math.min(q, .012); resorte(I, 'x', 'vx', tx, w, .55, h); resorte(I, 'y', 'vy', ty, w, .5, h); resorte(I, 'z', 'vz', ade * .0045, 9, .5, h); resorte(I, 'l', 'vl', -lado * .016 + cl(gy / d * .012, -.07, .07), 10, .6, h); }
  I.run += ((j.corre && vel > 3 ? 1 : 0) - I.run) * Math.min(1, dt * 5); I.cans = cl(I.cans + dt * (j.corre && vel > 3 ? .22 : -.14), 0, 1); I.br += dt * (1.5 + I.cans * 2.8);
  /* pared: si el cañón va a tocar, el arma se baja y se recoge (apuntando o tirando, casi nada) */
  if ((CUADRO & 3) === 0 && S.largo) { const C = CAM.position, f = CAM.getWorldDirection(_v1), L = rayo(C.x, C.y, C.z, f.x, f.y, f.z, S.largo); I.parT = cl((S.largo - L) / .5, 0, 1); }
  I.par += (I.parT * (1 - FP.ap /* apuntando no se corre: la mira quedaba 3 grados al costado junto a una pared */) * (j.recarga ? 0 : j.fuego || j.tiroT > 0 ? .35 : 1) - I.par) * Math.min(1, dt * 9);
}
const EXPU = { fusil: [.03, .06, -.12, 'l', .44], pistola: [.004, .125, -.06, 'c', .01], subfusil: [.03, .09, -.12, 'c', .01] };
function echarVaina(k) { const D = EXPU[k], q = FP.va.filter((v) => v.tipo === D[3]).sort((a, b) => a.t - b.t)[0]; FP.arm.updateMatrixWorld(true); const M = FP.arm.matrixWorld; q.position.set(D[0], D[1], D[2]).applyMatrix4(M); q.quaternion.setFromRotationMatrix(M); q.rotateX(HP); q.v.set(k === 'pistola' ? .5 + R() * .4 : 1.5 + R() * .7, 1.5 + R() * .7, .3 + R() * .4).transformDirection(M).multiplyScalar(2 + R() * .5); q.v.x += JUG.vx; q.v.z += JUG.vz; q.t = 3.5; q.visible = true; q.son = 0; q.quieta = 0; q.gy = ra(9, 18); q.gz = ra(-12, 12); q.piso = JUG.st === 'pie' ? suelo(q.position.x, q.position.z, JUG.y) + .007 : -1e9; }
function pasoVainas(dt) { for (const q of FP.va) if (q.t > 0) { q.t -= dt; if (q.t <= 0) { q.visible = false; continue; } if (q.quieta) continue; q.v.y -= 9.8 * dt; q.position.addScaledVector(q.v, dt); q.rotation.x += q.gy * dt; q.rotation.z += q.gz * dt; if (q.position.y < q.piso) { q.position.y = q.piso; if (q.son++ < 3 && q.v.y < -.5) SON.ui('fz_vaina', .26 / q.son, .14); if (q.v.y > -.6) { q.quieta = 1; q.rotation.set(HP, 0, q.rotation.z); } q.v.y *= -.38; q.v.x = q.v.x * .55 + ra(-.25, .25); q.v.z = q.v.z * .55 + ra(-.25, .25); q.gy *= .5; q.gz *= -.6; } } }
/* desde la cadera el cañón apunta de verdad a la cruz: la línea del ánima se cruza con la de la vista a CRUCE metros. El lugar del arma y el ladeo son los de base; el giro sale de la cuenta */
const CRUCE = { fusil: 4.5, subfusil: 4, pistola: 3 };
function enCruz(F) { if (F.enC) return F.enC; const b = F.base, D = CRUCE[FP.k]; if (!D) return b; const P = b.slice(), c = Math.cos(b[5]), s = Math.sin(b[5]), x = b[0] + F.boca[0] * c - F.boca[1] * s, y = b[1] + F.boca[0] * s + F.boca[1] * c; P[3] = -y / D; P[4] = x / D; return F.enC = P; }
function pasoManos(dt, vel) {
  reflejos(); pasoVainas(dt); { const a = ARMAS[JUG.arma], x = JUG.tiroT > 0 ? 1 - JUG.tiroT / a.vel : 0, u = EXPU[JUG.arma]; if (x < (FP.tbA || 0)) FP.sol = 0; FP.tbA = x; if (!FP.sol && x > 0 && x >= u[4] && !(JUG.lanza > 0)) { FP.sol = 1; if (FP.k === JUG.arma) echarVaina(JUG.arma); } }
  const j = JUG, gr = j.lanza > 0; if (FP.k !== (gr ? 'granada' : j.arma)) ponerArma(gr ? 'granada' : j.arma); const F = FP.F, a = ARMAS[j.arma], tb = j.tiroT > 0 ? 1 - j.tiroT / a.vel : 0, ap = j.ap && !j.recarga && !gr && !(j.arma === 'fusil' && tb > .16 && tb < .92) && !j.corre;
  /* la mira sube con arranque y freno (resorte crítico), tarda lo mismo que antes en quedar a tiro */ for (let q = dt; q > 0; q -= .012) { const h = Math.min(q, .012); FP.apv += ((ap - FP.ap) * 272 - FP.apv * 33) * h; FP.ap = cl(FP.ap + FP.apv * h, 0, 1); }
  FP.saca = Math.max(0, FP.saca - dt * 3); const S_ = sensa(), I = INE; if (j.st === 'cab' && j.cab) vel = Math.abs(j.cab.v) * .55; pasoInercia(dt, vel, S_);
  const red = AJ.sac ? .5 : 1, fz = (1 - FP.ap * .86) * red; AGI.t += dt * (1.6 + vel * 1.75) * (vel > .3 ? 1 : 0); const bb = Math.min(1, vel / 4) * (j.salta ? .2 : 1), bm = 1 + .7 * I.run, bx = Math.sin(AGI.t) * .015 * bb * bm, by = Math.abs(Math.cos(AGI.t)) * .016 * bb * bm, gi = Math.sin(AGI.t) * bb;
  const P = enCruz(F).slice(); { const m = !F.lejos ? 0 : j.recarga > 0 ? 1 : Math.max(tb > .1 && tb < .9 ? .3 : 0, (j.bayT || 0) > 0 ? .85 * Math.min(1, j.bayT * 3) : 0); FP.lj = (FP.lj || 0) + (m - (FP.lj || 0)) * (1 - Math.exp(-dt * 9)); if (F.lejos) for (let i = 0; i < 6; i++) P[i] = lerp(P[i], F.lejos[i], FP.lj); } for (let i = 0; i < 3; i++) { P[i] = lerp(P[i], F.mira[i], FP.ap); P[i + 3] *= 1 - FP.ap; } P[3] += (F.mp || 0) * FP.ap; if (j.corre && !j.recarga && vel > 3 && j.st === 'pie') { P[0] -= .01; P[1] -= .05; P[3] -= .32; P[4] += .62; P[5] += .12; } const kr = 1 - Math.pow(.00002, dt); for (let i = 0; i < 6; i++) AGI.r[i] += (P[i] - AGI.r[i]) * kr;
  for (let q = dt; q > 0; q -= .012) { const h = Math.min(q, .012); for (let i = 0; i < 4; i++) { AGI.kv[i] += (-AGI.k[i] * S_.w * S_.w - AGI.kv[i] * 2 * S_.z * S_.w) * h; AGI.k[i] += AGI.kv[i] * h; } }
  const r = AGI.r, K = AGI.k, S = FP.saca * FP.saca, q_ = 4 * FP.ap * (1 - FP.ap), sx = I.x * fz, sy = I.y * fz, A = FP.arm;
  /* respiración: en la cadera sube y baja; en la mira deriva apenas, más si viene de correr */ const br = lerp(.0024 + .004 * I.cans, .0006 + .0014 * I.cans, FP.ap), rx_ = Math.sin(I.br * .5) * br * .6, ry_ = Math.sin(I.br) * br;
  A.position.set(r[0] + bx * fz + sx + rx_, r[1] - by * fz + sy + ry_ - S * .36 - .012 * q_, r[2] + K[0] + I.z * fz); A.rotation.set(r[3] + K[1] - S * .8 + sy * 1.6 + ry_ * 1.2 * FP.ap + Math.cos(AGI.t * 2) * .016 * bb * I.run, r[4] + K[2] - sx * 2.0 + gi * (.012 + .05 * I.run) * fz, r[5] + K[3] + bx * fz - sx * 1.1 + I.l * fz + gi * (.016 + .02 * I.run) * fz + .06 * q_);
  if (I.par > .002) { const k = I.par, u = j.arma === 'pistola' ? 1 : 0; A.position.z += .07 * k; A.position.y -= .012 * k; A.position.x -= .012 * k; A.rotation.x -= (.24 - .7 * u) * k; A.rotation.y += (.5 - .3 * u) * k; A.rotation.z += .15 * k; }
  if (j.cuT > 0) { /* culatazo: toma carrera y entra de costado */ const t = 1 - j.cuT / .55, c_ = ida(t, 0, .25, .3, .45), g = ida(t, .3, .48, .6, .95); A.position.z += .08 * c_ - .16 * g; A.position.x += .03 * c_ - .09 * g; A.position.y += .03 * g; A.rotation.x += .7 * g + .15 * c_; A.rotation.y += -.25 * c_ + .5 * g; A.rotation.z += .2 * c_ - .7 * g; }
  if (gr) { const t = 1 - j.lanza / .7; A.rotation.x += .9 * ida(t, 0, .45, .5, .66) - 1.2 * tramo(t, .5, .7); A.position.z += .16 * ida(t, 0, .45, .5, .6) - .3 * tramo(t, .5, .68); A.position.y += .26 * ida(t, 0, .45, .62, .95); FP.M.granada.visible = j.lanza > .28; /* sale de la mano el mismo cuadro en que aparece en el aire */ }
  if (!gr && j.arma === 'fusil') { const b = j.bayT || 0; FP.hoja.visible = b > .55; if (b > 0 && b < 1) { /* baja el fusil y la calza en la boca */ const w = ida(b, 0, .28, .72, 1), m = ida(b, .5, .56, .6, .68); A.position.y -= .17 * w; A.position.z += .1 * w + .03 * m; A.position.x -= .02 * w; A.rotation.x += .3 * w; A.rotation.y += .12 * w; A.rotation.z += .25 * w; } if (b >= .72) { /* en guardia, con la hoja a la vista */ const w = tramo(b, .72, 1) * (1 - FP.ap); { const g = w * (1 - .75 * (j.esT > 0 ? ida(1 - j.esT / .62, 0, .25, .6, 1) : 0)); A.rotation.x += .16 * g; A.rotation.y += .42 * g; A.position.x += .11 * g; A.position.y += .015 * g; A.position.z += .1 * g; } } if (j.esT > 0) { const t = 1 - j.esT / .62, a = ida(t, 0, .2, .24, .36), g = ida(t, .24, .4, .48, .95); A.position.z += .13 * a - .2 * g; A.position.x -= .06 * g; A.position.y -= .02 * g; A.rotation.x -= .02 * g; A.rotation.y += .03 * g; } }
  A.updateMatrix(); const k = j.recarga > 0 ? cl(1 - j.recarga / a.rec, .001, 1) : 0, L = MANEJO[FP.k](k, tb), q = 1 - Math.pow(.00005, dt); for (let i = 0; i < 6; i++) AGI.w[i] += (L[i] - AGI.w[i]) * q; const w = AGI.w; A.position.x += w[0]; A.position.y += w[1]; A.position.z += w[2]; A.rotation.x += w[3]; A.rotation.y += w[4]; A.rotation.z += w[5]; MANEJO[FP.k](k, tb); pasoBoca(dt, F); { const u = FP.k === 'pistola' ? 1 : 0; const cx = FP.codo || 0; const r = _cR, l = _cL; for (let i = 0; i < 3; i++) { r[i] = lerp((F.codoR || CODO_R0)[i], CODO_R0[i], Math.max(FP.ap, FP.lj || 0)); l[i] = lerp((F.codoL || CODO_L0)[i], CODO_L0[i], Math.max(FP.ap, FP.lj || 0)); } /* cada arma dice dónde va el codo: de eso depende que la muñeca quede derecha */ FP.R.userData.codo.set(r[0] - .12 * u + .2 * cx, r[1] - .1 * FP.ap - .2 * u + .15 * cx, r[2] + .04 * u + .02 * cx); FP.L.userData.codo.set(l[0] + .1 * u, l[1] - .1 * FP.ap - .2 * u, l[2] + .04 * u); } antebrazo(FP.R); antebrazo(FP.L);
}
/* boca del arma en el mundo */
function bocaFP(o) { FP.arm.updateMatrixWorld(true); return o.set(...FP.F.boca).applyMatrix4(FP.arm.matrixWorld); }
try { window.createImageBitmap = undefined; } catch (e) { }   /* GLTFLoader usa <img>, algunos visores bloquean fetch(blob:) */
async function cargarBrazos() { const ab = await inflar('glb_brazos_fp'); await new Promise((ok, mal) => new T.GLTFLoader().parse(ab, '', (g) => { GLB.brazos_fp = g.scene; ok(); }, mal)); }
