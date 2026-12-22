/* MANOS · brazos en primera persona. Cada agarre dice qué sostiene la mano (centro, eje, radio, gatillo)
   y los dedos se cierran hasta tocarlo. El arma manda; las manos la siguen, y cada una puede soltarla para recargar.
   Espacio del arma: cañón u hoja al frente en -Z (fuego) o arriba en +Y (mano), origen en la palma derecha. */
'use strict';
const FP = { g: new T.Group(), R: null, L: null, arm: null, iz: null, izq: '', mats: [], p: {}, lib: 0, res: {} };
const DEDOS = ['point', 'middle', 'ring', 'pink', 'thumb'], CARNE = .0085, PALMA = .020;
const V3 = (a, b, c) => Array.isArray(a) ? new T.Vector3(a[0], a[1], a[2]) : new T.Vector3(a, b, c), tramo = (k, a, b) => { k = cl((k - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, ida = (k, a, b, c, d) => tramo(k, a, b) * (1 - tramo(k, c, d));
function hacerBrazo(l) {
  const c = clonarPiel(GLB.brazos_fp), o = l === 'R' ? 'L' : 'R', H = {}; c.traverse((n) => { H[n.name.replace(/_0*\d+$/, '')] = n; }); c.children.slice().forEach((n) => { if (n.name.startsWith(o + '_') || n.name === 'malla_' + o || n.name === 'brazo_' + o) c.remove(n); });
  c.position.set(0, 0, 0); c.updateMatrixWorld(true); const hu = (n) => H[l + '_' + n], wp = (n) => new T.Vector3().setFromMatrixPosition(hu(n).matrixWorld), wq = (n) => { const q = new T.Quaternion(); n.matrixWorld.decompose(new T.Vector3(), q, new T.Vector3()); return q; };
  const W = wp('wrist'), F = wp('middle1').sub(W), S = wp('point1').sub(wp('pink1')).normalize(), fl = F.length(); F.normalize(); S.addScaledVector(F, -S.dot(F)).normalize(); const Nn = new T.Vector3().crossVectors(F, S); if (Nn.y > 0) Nn.negate();
  const C = W.clone().addScaledVector(F, fl * .98).addScaledVector(Nn, PALMA + .012), Z = F.clone().negate(), X = new T.Vector3().crossVectors(S, Z), m = new T.Matrix4().makeBasis(X, S, Z).setPosition(C).invert(), pv = new T.Group(), inn = new T.Group(); inn.applyMatrix4(m); inn.add(c); pv.add(inn);
  pv.traverse((q) => { if (q.isMesh) { const v = q.material; q.material = matPhong({ map: v.map, skinning: true, color: 0xb0a090 }, true); q.frustumCulled = false; FP.mats.push(q.material); } });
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

/* ------------------------------------------------------------------ piezas */
/* corte de la pieza a la altura y: centro y grosor reales del mango (los mangos de la plancha no están centrados) */
function corte(g, y) { const p = g.attributes.position, I = g.index, b = [9, -9, 9, -9]; for (let i = 0; i < I.count; i += 3) for (let k = 0; k < 3; k++) { const a = I.getX(i + k), c = I.getX(i + (k + 1) % 3), ya = p.getY(a) - y, yc = p.getY(c) - y; if (ya * yc > 0 || ya === yc) continue; const t = ya / (ya - yc), x = lerp(p.getX(a), p.getX(c), t), z = lerp(p.getZ(a), p.getZ(c), t); b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], z); } return b[1] < b[0] ? { x: 0, z: 0, r: .018 } : { x: (b[0] + b[1]) / 2, z: (b[2] + b[3]) / 2, r: (b[1] - b[0] + b[3] - b[2]) / 4 }; }
/* armas de mano: y del puño sobre el eje, flip si vino con la hoja abajo, giro para que el filo mire al frente */
const AGARRE = { espada: { y: .355, flip: 1, ry: 0 }, hacha: { y: -.24, ry: HP }, hacha_drun: { y: -.27, ry: HP }, martillo: { y: -.24, ry: HP }, lanza: { y: -.1, ry: 0 } };
function mangoCentrado(n) { const G = AGARRE[n], P = PIEZA[n], a = corte(P.geo, G.y), m = malla(n), g = new T.Group(), h = new T.Group(); m.position.set(-a.x, -G.y, -a.z); h.add(m); if (G.flip) h.rotation.z = PI; g.add(h); g.rotation.y = G.ry; g.userData.r = a.r; return g; }
/* armas de tiro: agarres por mano. gat = gatillo; los demás son paradas de la recarga */
const DER = [-1, 0, 0], IZQ = [1, 0, 0];
const FUEGO = {
  pistola: { base: [.155, -.17, -.52, .05, .02, .03], mira: [0, -.1, -.42], boca: [0, .055, -.27], R: { emp: { c: [0, 0, 0], F: [0, -.42, -.9], N: DER, r: .02, gat: [.004, .012, -.066] } },
    L: { baq: { c: [0, .055, -.34], F: [.75, .1, -.65], N: [0, -1, 0], eje: [0, 0, 1], r: .006 } } },
  revolver: { base: [.155, -.175, -.52, .04, .02, .03], mira: [0, -.106, -.44], boca: [0, .078, -.235], R: { emp: { c: [0, 0, .001], F: [0, -.24, -.97], N: DER, r: .0165, gat: [.003, .026, -.055], pul: [-.012, .034, -.03] } },
    L: { carga: { c: [.004, .082, -.022], F: [.72, -.35, -.6], N: [.1, -.85, .35], eje: [.3, .1, 1], r: .005, max: .75 }, saco: { c: [-.12, -.34, .1], F: [.4, -.5, -.6], N: [0, -1, 0], r: .012 } } },
  mannlicher: { base: [.135, -.175, -.33, .035, .07, 0], mira: [0, -.088, -.4], boca: [0, .046, -1.03], R: { emp: { c: [.002, -.004, .004], F: [.03, -.46, -.89], N: [-.92, .38, -.1], r: .0205, gat: [.004, -.028, -.073], pul: [-.02, .03, -.03] }, cerr: { c: [.056, .05, -.083], F: [-.25, .2, -.95], N: [-.9, -.1, .2], r: .012 }, peine: { c: [.004, .135, -.16], F: [-.5, -.6, -.6], N: [-.5, -.6, .5], eje: [0, 1, 0], r: .013 }, saco: { c: [.16, -.36, .06], F: [0, -.6, -.8], N: DER, r: .013 } },
    L: { sop: { c: [0, .002, -.37], F: [.82, .1, -.57], N: [0, 1, 0], eje: [0, 0, 1], r: .0225, pul: [-.028, .012, -.41] } } },
  sten: { base: [.13, -.2, -.36, .035, .06, 0], mira: [-.001, -.131, -.36], boca: [0, .094, -.48], R: { emp: { c: [0, -.004, 0], F: [0, -.08, -1], N: DER, r: .0185, gat: [.003, .036, -.047], pul: [-.016, .03, -.012] } },
    L: { sop: { c: [0, .022, -.338], F: [0, .1, -1], N: IZQ, r: .0185, pul: [.014, .05, -.345] }, carg: { c: [-.2, .096, -.248], F: [.55, .1, -.83], N: [0, 1, 0], eje: [1, 0, 0], r: .02 }, saco: { c: [-.26, -.36, .02], F: [.4, -.2, -.8], N: [0, 1, 0], eje: [1, 0, 0], r: .02 } } },
  ballesta: { base: [.12, -.2, -.34, .03, .06, 0], mira: [0, -.115, -.42], boca: [0, .05, -.42], R: { emp: { c: [0, 0, 0], F: [.03, -.42, -.9], N: [-.92, .38, -.1], r: .02, gat: [.004, -.012, -.07], pul: [-.02, .026, -.03] }, cuerda: { c: [.03, .058, -.36], F: [-.7, -.2, -.68], N: [-.1, -.5, .85], eje: [1, 0, 0], r: .006 }, virote: { c: [.012, .066, -.2], F: [-.6, -.5, -.6], N: [-.5, -.8, .1], eje: [0, 0, 1], r: .005 }, saco: { c: [.16, -.36, .06], F: [0, -.6, -.8], N: DER, r: .013 } },
    L: { sop: { c: [0, .004, -.27], F: [.82, .1, -.57], N: [0, 1, 0], eje: [0, 0, 1], r: .022, pul: [-.028, .014, -.31] } } }
};
/* objetos de la mano izquierda. El farol cuelga del asa y se balancea; el escudo tiene manija detrás del umbo */
const IZDA = { farol: { c: [0, 0, 0], F: [.1, -.3, -.95], N: [0, -1, 0], eje: [1, 0, 0], r: .0105 }, escudo: { c: [0, 0, 0], F: [.45, 0, -.9], N: IZQ, r: .015 } };
function piezasFuego() {
  const u = (L) => { const g = unir(L); return { geo: g, mat: mColor() }; };
  PIEZA.revolver.mat.color.setScalar(2.6); PIEZA.revolver_tambor.mat.color.setScalar(2.6); PIEZA.sten.mat.color.setScalar(1.25); PIEZA.peine = u([[gB, 0x4a4a4c, 0, 0, 0, 0, 0, 0, .013, .05, .052]].concat([0, 1, 2, 3, 4].map((i) => [gC, 0xb08a3c, 0, -.018 + i * .0105, -.012, HP, 0, 0, .0105, .062, .0105]), [0, 1, 2, 3, 4].map((i) => [gK, 0x9a6a48, 0, -.018 + i * .0105, -.056, -HP, 0, 0, .0085, .028, .0085])));
  PIEZA.cartucho = u([[gC, 0xb08a3c, 0, 0, 0, HP, 0, 0, .0105, .036, .0105], [gS, 0x8a7a70, 0, 0, -.018, 0, 0, 0, .0095, .0095, .014]]); PIEZA.baqueta = u([[gC6, 0x7a7a7c, 0, 0, 0, HP, 0, 0, .007, .3, .007], [gC6, 0x5a4a34, 0, 0, .14, HP, 0, 0, .012, .03, .012]]);
  PIEZA.asa = u([-1, 1].map((k) => [gC6, 0x8a7a48, k * .05, -.06, 0, 0, 0, k * .22, .006, .13, .006]).concat([[gC6, 0x8a7a48, 0, 0, 0, 0, 0, HP, .006, .085, .006], [gC, 0x5c3c22, 0, 0, 0, 0, 0, HP, .02, .078, .02]]));
  PIEZA.manija = u([[gC, 0x2c1a0f, 0, 0, 0, 0, 0, 0, .029, .2, .029], [gB, 0x4a3c20, 0, .11, -.035, 0, 0, 0, .035, .022, .1], [gB, 0x4a3c20, 0, -.11, -.035, 0, 0, 0, .035, .022, .1], [gB, 0x22150c, 0, 0, -.085, 0, 0, 0, .06, .44, .012], [gB, 0x22150c, 0, 0, -.082, 0, 0, 0, .4, .05, .012]].concat([-.05, 0, .05].map((y) => [gC, 0x150c06, 0, y, 0, 0, 0, 0, .0315, .008, .0315])));
  /* ballesta: cureña, nuez, estribo y palas; la cuerda va aparte porque se tensa */
  PIEZA.ballesta_c = u([[gB, 0x2e1c10, 0, .012, -.14, 0, 0, 0, .042, .05, .52], [gB, 0x39241a, 0, .038, -.17, 0, 0, 0, .03, .008, .44], [gB, 0x2e1c10, 0, -.004, .06, .22, 0, 0, .036, .046, .14], [gB, 0x2a190e, 0, -.034, .18, .16, 0, 0, .04, .085, .17], [gB, 0x3e3c38, 0, .016, -.39, 0, 0, 0, .052, .05, .05], [gC, 0x6e6450, 0, .034, -.115, 0, 0, HP, .036, .026, .036], [gB, 0x2a2a2c, 0, -.03, -.03, .35, 0, 0, .008, .006, .13], [gB, 0x2a2a2c, 0, -.028, -.072, .3, 0, 0, .007, .04, .008], [gT, 0x34343a, 0, .012, -.448, HP, 0, 0, .085, .1, .16]].concat([-1, 1].flatMap((k) => [[gB, 0x2c2d32, k * .085, .018, -.392, 0, k * -.1, 0, .16, .03, .017], [gB, 0x2c2d32, k * .215, .018, -.363, 0, k * -.36, 0, .13, .024, .013], [gB, 0x2c2d32, k * .295, .018, -.32, 0, k * -.7, 0, .07, .018, .01]])));
  const cu = mColor(); PIEZA.hilo = { geo: unir([[gC6, 0x9a8c70, 0, .5, 0, 0, 0, 0, .005, 1, .005]]), mat: cu };
  /* versiones para el suelo y para otras manos: todas las partes en un grupo, cañón a +Y como las demás piezas largas */
  const junto = (n, partes, y) => { PIEZA[n] = { fn: () => { const g = new T.Group(), h = new T.Group(); partes.forEach((q) => h.add(malla(q))); if (n === 'ballesta') h.add(...hilos(h, .11)); h.rotation.set(-HP, 0, 0, 'ZXY'); h.rotation.set(HP, 0, 0); h.position.y = y || 0; g.add(h); g.material = h.children[0].material; return g; } }; };
  junto('revolver_i', ['revolver', 'revolver_tambor']); junto('mannlicher_i', ['mannlicher', 'mannlicher_cerrojo']); junto('sten_i', ['sten', 'sten_cargador']); junto('ballesta', ['ballesta_c']);
}
/* cuerda de la ballesta: dos tramos desde las palas hasta la nuez (t: cuánto está tensada, en metros) */
function hilos(g, t) { const H_ = [-1, 1].map(() => malla('hilo')); H_.poner = (d) => H_.forEach((m, i) => { const a = V3((i ? 1 : -1) * .315, .034, -.298), b = V3(0, .036, -.298 + d), v = b.clone().sub(a); m.position.copy(a); m.scale.set(1, v.length(), 1); m.quaternion.setFromUnitVectors(V3(0, 1, 0), v.normalize()); }); H_.poner(t); return H_; }

/* las manos se dibujan delante de todo: así el arma no se hunde en la pared */
function alFrente(g) { g.traverse((m) => { if (m.isMesh || m.isSprite) { m.onBeforeRender = (q) => q.getContext().depthRange(0, .08); m.onAfterRender = (q) => q.getContext().depthRange(0, 1); m.frustumCulled = false; } }); }
function hacerFP(cam) {
  FP.mats = []; FP.R = hacerBrazo('R'); FP.L = hacerBrazo('L'); FP.arm = new T.Group(); FP.iz = new T.Group(); FP.g.add(FP.R, FP.L, FP.arm, FP.iz); cam.add(FP.g); FP.fog = brillo(0xffd890, .34, 1); FP.fog.visible = false; FP.g.add(FP.fog); alFrente(FP.g);
  /* los agarres se calculan una sola vez, al cargar */
  for (const k in FUEGO) { const A = FUEGO[k]; A.aR = {}; A.aL = {}; for (const n in A.R) A.aR[n] = agarre(FP.R, A.R[n]); for (const n in A.L || {}) A.aL[n] = agarre(FP.L, A.L[n]); }
  for (const k in AGARRE) AGARRE[k].ag = agarre(FP.R, { c: [0, 0, 0], F: [0, -.12, -1], N: DER, r: cl(corte(PIEZA[k].geo, AGARRE[k].y).r * .86, .011, .026) }); for (const k in IZDA) IZDA[k].ag = agarre(FP.L, IZDA[k]);
}
function materiales(g, marca) { g.traverse((m) => { if (m.isMesh && m.material.userData.uAmb) { m.material[marca] = 1; FP.mats.push(m.material); } }); }
function ponerArma(k) {
  JUG.arma = k; const P = FP.arm, A = ARMAS[k], n = A.pieza; P.clear(); FP.mats = FP.mats.filter((q) => !q.arma); FP.p = {}; FP.acc = null; FP.F = FUEGO[n] || null;
  if (!A.tiro) { const h = mangoCentrado(n); h.scale.setScalar(.86); P.add(h); FP.ag = AGARRE[n].ag; }
  else {
    if (n === 'pistola') { const m = malla('pistola'), g = new T.Group(), c = corte(PIEZA.pistola.geo, -.075); m.position.set(-c.x, .075, -c.z); g.add(m); g.matrixAutoUpdate = false; g.matrix.makeBasis(V3(0, 1, 0), V3(0, 0, -1), V3(-1, 0, 0)); P.add(g); FP.p.baqueta = malla('baqueta'); FP.p.baqueta.visible = false; P.add(FP.p.baqueta); }
    else if (n === 'ballesta') { P.add(malla('ballesta_c')); FP.p.hilo = hilos(P, 0); P.add(...FP.p.hilo); FP.p.virote = malla('virote'); FP.p.virote.rotation.y = PI; FP.p.virote.scale.setScalar(.72); P.add(FP.p.virote); }
    else { P.add(malla(n)); if (n === 'mannlicher') { P.add(FP.p.cerrojo = malla('mannlicher_cerrojo'), FP.p.peine = malla('peine')); FP.p.peine.visible = false; } if (n === 'sten') P.add(FP.p.cargador = malla('sten_cargador')); if (n === 'revolver') { const t = malla('revolver_tambor'), g = new T.Group(); g.position.set(0, .0715, 0); t.position.y = -.0715; g.add(t); P.add(FP.p.tambor = g, FP.p.cartucho = malla('cartucho')); FP.p.cartucho.visible = false; } }
  }
  alFrente(P); materiales(P, 'arma'); JUG.atk = null; JUG.recarga = 0; JUG.tiroT = 0; FP.saca = 1; if (A.tiro && !JUG.bal) recargar(); UI.arma && UI.arma();
}
function ponerIzq() {
  const P = FP.iz; P.clear(); FP.mats = FP.mats.filter((q) => !q.izq); FP.izq = CAMP.equipo.escudo ? 'escudo' : 'farol'; FP.farolM = FP.llama = null; FP.pe = { x: 0, z: 0, vx: 0, vz: 0 };
  if (FP.izq === 'escudo') { const m = malla('escudo'); m.rotation.y = PI; m.position.z = -.1; m.scale.setScalar(1.12); P.add(m, malla('manija')); }
  else { const h = FP.cuelga = new T.Group(), m = malla('farol'); m.scale.setScalar(.74); m.position.y = -.318; h.add(m, malla('asa')); FP.farolM = m.material; const s = FP.llama = brillo(0xffa040, .34, .8); s.position.set(0, -.215, 0); h.add(s); P.add(h); }
  materiales(P, 'izq'); alFrente(P);
}

/* ------------------------------------------------------------------ poses del cuerpo a cuerpo */
/* claves de pose: [t, px,py,pz, rx,ry,rz] del puño derecho. rx<0 inclina la hoja hacia adelante */
const RD = [.27, -.27, -.5, -.5, .16, -.14], POSES = {
  tajoA: [[0, ...RD], [.16, .34, -.16, -.44, .1, -.2, -.55], [.34, .4, .0, -.38, .42, -.5, -.95], [.5, .1, -.12, -.64, -1.15, .5, .25], [.62, -.2, -.29, -.52, -1.5, 1.05, .9], [.76, -.16, -.34, -.46, -1.3, .9, .8], [1, ...RD]],
  tajoB: [[0, ...RD], [.16, .06, -.18, -.44, -.2, .5, .5], [.34, -.18, -.04, -.42, .25, .9, 1.05], [.5, .16, -.12, -.64, -1.2, .1, -.1], [.62, .42, -.29, -.48, -1.45, -.75, -.8], [.76, .4, -.33, -.46, -1.2, -.6, -.6], [1, ...RD]],
  alto: [[0, ...RD], [.2, .26, -.05, -.42, .3, .1, -.15], [.44, .19, .15, -.31, .95, .1, -.12], [.56, .12, -.02, -.64, -.95, .05, 0], [.66, .08, -.36, -.6, -1.85, 0, 0], [.8, .1, -.38, -.54, -1.7, .04, -.02], [1, ...RD]],
  punta: [[0, .27, -.24, -.34, -1.25, .12, 0], [.32, .3, -.2, -.16, -1.42, .06, 0], [.49, .1, -.13, -.94, -1.52, .1, 0], [.6, .1, -.14, -.9, -1.5, .1, 0], [1, .27, -.24, -.34, -1.25, .12, 0]],
  patada: [[0, ...RD], [.4, .36, -.32, -.4, -.2, .2, -.3], [1, ...RD]]
};
const _p = [0, 0, 0, 0, 0, 0]; function claves(K, t) { let i = 0; while (i < K.length - 2 && K[i + 1][0] < t) i++; const a = K[i], b = K[i + 1]; let k = cl((t - a[0]) / (b[0] - a[0]), 0, 1); k = k * k * (3 - 2 * k); for (let j = 0; j < 6; j++) _p[j] = lerp(a[j + 1], b[j + 1], k); return _p; }

/* ------------------------------------------------------------------ manejo: qué hace cada mano al tirar y al recargar. Devuelve el corrimiento del arma */
const MANEJO = {
  revolver(j, a, k, tk) {
    const F = FP.F, p = FP.p, T_ = FP.lib; FP.gira = lerp(FP.gira || 0, (a.cap - j.bal) * PI * 2 / 7, .35); p.tambor.rotation.z = FP.gira; mano(FP.R, FP.arm, F.aR.emp); p.cartucho.visible = false; if (T_ < .5) return [0, 0, 0, 0, 0, 0];
    const m = ida(k, .12, .42, .6, .9), d = [-.035 * (1 - m), .05 * (1 - m), .05 * (1 - m)]; mano(FP.L, FP.arm, F.aL.saco, F.aL.carga, tramo(T_, .5, 1), d); p.cartucho.visible = k > .02 && k < .56 && T_ > .8; p.cartucho.position.set(.004 + d[0], .082 + d[1], -.036 + d[2]); return [-.06, .05, .03, .5, .28, .42];
  },
  mannlicher(j, a, k, tk) {
    const F = FP.F, p = FP.p, c = .086; let h = 0, z = 0, w = 0, B = F.aR.cerr; p.peine.visible = false;
    if (k > 0) { /* cerrojo atrás, baja a la cartuchera, mete el peine por arriba, cierra */
      z = c * ida(k, .1, .18, .76, .84); if (k < .2) h = tramo(k, 0, .08); else if (k < .66) { const s = tramo(k, .22, .33), v = tramo(k, .36, .47), m = tramo(k, .5, .57); if (k < .345) mano(FP.R, FP.arm, F.aR.cerr, F.aR.saco, s, [0, 0, z * (1 - s)]); else { mano(FP.R, FP.arm, F.aR.saco, F.aR.peine, v, [0, -.055 * m, 0]); const y = lerp(-.3, 0, v); p.peine.visible = k < .6; p.peine.position.set(lerp(.15, .001, v), lerp(-.3, .112, v) - .06 * m, lerp(.05, -.163, v)); } h = -1; } else { const v = tramo(k, .62, .74); mano(FP.R, FP.arm, F.aR.peine, F.aR.cerr, v, [0, -.055 * (1 - v), z * v]); h = k < .75 ? -1 : 1 - tramo(k, .87, .97); } w = ida(k, 0, .12, .86, 1);
    } else if (tk > 0) { h = ida(tk, .2, .33, .74, .9); z = c * ida(tk, .35, .48, .54, .7); w = h * .7; }
    p.cerrojo.position.z = z; if (h >= 0) mano(FP.R, FP.arm, F.aR.emp, B, h, [0, 0, z * h]); return [-.02 * w, .015 * w, .03 * w + z * .12, .12 * w, .1 * w, -.2 * w];
  },
  sten(j, a, k, tk) {
    const F = FP.F, p = FP.p, C = p.cargador; mano(FP.R, FP.arm, F.aR.emp); C.visible = true; C.position.set(0, 0, 0); if (k <= 0) { if (FP.lib >= .5) mano(FP.L, FP.arm, F.aL.saco, F.aL.sop, tramo(FP.lib, .5, 1)); return [0, 0, 0, 0, 0, 0]; }
    const sale = tramo(k, .16, .28), baja = tramo(k, .27, .4), sube = tramo(k, .5, .66), mete = tramo(k, .67, .76), dx = -.13 * (k < .5 ? sale : 1 - mete); C.visible = k < .4 || k > .5; const b = k < .5 ? baja : 1 - sube; C.position.set(dx - .06 * b, -.45 * b, .25 * b); if (k < .15) mano(FP.L, FP.arm, F.aL.sop, F.aL.carg, tramo(k, 0, .14)); else if (k < .8) mano(FP.L, FP.arm, F.aL.carg, F.aL.saco, b, [dx * (1 - b), 0, 0]); else mano(FP.L, FP.arm, F.aL.carg, F.aL.sop, tramo(k, .82, .95)); const w = ida(k, 0, .14, .84, 1), t = ida(k, .72, .76, .77, .84); return [.02 * w + t * .02, .03 * w, .02 * w, .16 * w, -.28 * w, .34 * w];
  },
  pistola(j, a, k, tk) {
    const F = FP.F, p = FP.p, w = ida(k, 0, .12, .88, 1); mano(FP.R, FP.arm, F.aR.emp); const on = k > 0 && FP.lib > .5; p.baqueta.visible = on && k > .3 && k < .86; if (on) { const m = k > .34 && k < .8 ? .5 - .5 * Math.cos((k - .34) / .46 * PI * 6) : 0, z = lerp(-.1, .05, m); mano(FP.L, FP.arm, F.aL.baq, null, 0, [0, 0, z - lerp(.25, 0, tramo(FP.lib, .5, 1))]); p.baqueta.position.set(0, .055, -.34 + z + .1); } return [-.05 * w, -.02 * w, .06 * w, 1.0 * w, .35 * w, .1 * w];
  },
  ballesta(j, a, k, tk) {
    const F = FP.F, p = FP.p, lleno = .183; let t = j.bal ? lleno : 0, h = 0; p.virote.visible = !!j.bal; p.virote.position.set(0, .05, -.27); if (j.bal && !k) mano(FP.R, FP.arm, F.aR.emp); else if (!k) mano(FP.R, FP.arm, F.aR.emp);
    if (k > 0) { t = lleno * tramo(k, .16, .46); if (k < .15) mano(FP.R, FP.arm, F.aR.emp, F.aR.cuerda, tramo(k, 0, .13)); else if (k < .48) mano(FP.R, FP.arm, F.aR.cuerda, null, 0, [0, 0, t * .96]); else if (k < .62) mano(FP.R, FP.arm, F.aR.cuerda, F.aR.saco, tramo(k, .49, .6), [0, 0, t * .96 * (1 - tramo(k, .49, .6))]); else if (k < .86) { const v = tramo(k, .63, .78); mano(FP.R, FP.arm, F.aR.saco, F.aR.virote, v); p.virote.visible = true; p.virote.position.set(lerp(.15, 0, v), lerp(-.3, .05, v), lerp(0, -.27, v)); } else { p.virote.visible = true; mano(FP.R, FP.arm, F.aR.virote, F.aR.emp, tramo(k, .87, .98)); } }
    p.hilo.poner(t); const w = ida(k, 0, .12, .84, 1), e = ida(k, .16, .3, .4, .5); return [-.03 * w, -.03 * w - .02 * e, .02 * w - .03 * e, -.22 * w, .12 * w, -.08 * w];
  }
};
/* ------------------------------------------------------------------ cuadro de manos */
const AGI = { y: 0, x: 0, r: [...RD], l: [-.3, -.5, -.5, 0, 0, 0], paso: 0, k: [0, 0, 0], kv: [0, 0, 0], rx: 0, ry: 0 };
const resorte = (x, v, i, w, z, dt) => { v[i] += (-x[i] * w * w - v[i] * 2 * z * w) * dt; x[i] += v[i] * dt; };
function golpeArma(z, rx, ry) { AGI.kv[0] += z; AGI.kv[1] += rx; AGI.kv[2] += ry; }
function pasoManos(dt, bx, by, bb) {
  const j = JUG, a = ARMAS[j.arma], F = FP.F, blo = j.bloq > 0, ap = apuntando() && !(j.recarga > 0) && !(j.arma === 'mannlicher' && j.tiroT > 0 && j.tiroT < a.vel * .8); FP.ap = lerp(FP.ap || 0, ap ? 1 : 0, 1 - Math.pow(.0004, dt)); FP.saca = Math.max(0, (FP.saca || 0) - dt * 3.2);
  /* reposo, golpe, guardia o puntería */
  let P; if (j.atk) P = claves(POSES[j.atk.n], j.atk.t / j.atk.T); else if (F) { P = F.base.slice(); for (let i = 0; i < 3; i++) { P[i] = lerp(P[i], F.mira[i], FP.ap); P[i + 3] *= 1 - FP.ap; } if (j.correrA && !ap) { P[0] -= .02; P[1] -= .05; P[3] -= .25; P[4] += .45; } } else P = j.arma === 'lanza' ? [.27, -.24, -.34, -1.25, .12, 0] : blo && FP.izq !== 'escudo' ? [.1, -.17, -.47, -.12, .3, 1.0] : j.correrA ? [.3, -.33, -.44, -.3, .1, -.3] : RD;
  const kr = j.atk ? 1 : 1 - Math.pow(F ? .00002 : .0006, dt); for (let i = 0; i < 6; i++) AGI.r[i] += (P[i] - AGI.r[i]) * kr;
  /* inercia: el arma se atrasa al girar y patea al tirar */
  ENT_CAM.x *= Math.pow(.001, dt); ENT_CAM.y *= Math.pow(.001, dt); const fz = 1 - FP.ap * .75, sx = cl(ENT_CAM.x, -.05, .05) * fz, sy = cl(ENT_CAM.y, -.05, .05) * fz; for (let q = dt; q > 0; q -= .012) for (let i = 0; i < 3; i++) resorte(AGI.k, AGI.kv, i, 19, .55, Math.min(q, .012));
  const re = Math.sin(AGI.t * .8) * .0022 * fz, r = AGI.r, S = FP.saca * FP.saca, bo = fz; FP.arm.position.set(r[0] + bx * .6 * bo + sx, r[1] - Math.abs(by) * .7 * bo + sy + re - S * .34, r[2] + AGI.k[0]); FP.arm.rotation.set(r[3] + AGI.k[1] - S * .7 + sy * 1.6, r[4] + AGI.k[2] + sx * 2.2, r[5] + bx * .9 * bo + sx * 1.2);
  /* ¿la izquierda está ocupada con el arma? */
  const k = j.recarga > 0 ? cl(1 - j.recarga / j.recT, .001, 1) : 0, tk = j.tiroT > 0 ? 1 - j.tiroT / a.vel : 0, lib = F && (a.dos || k > 0 || j.recT0 > RELOJ) ? 1 : 0; FP.lib += cl(lib - FP.lib, -dt * 3.4, dt * 3.4); let W = null;
  if (F) { FP.arm.updateMatrix(); W = MANEJO[a.pieza](j, a, k, tk); FP.w = FP.w || [0, 0, 0, 0, 0, 0]; const q = 1 - Math.pow(.00005, dt), L = a.dos || FP.lib > .4 ? W : [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 6; i++) FP.w[i] += (L[i] - FP.w[i]) * q; const w = FP.w; FP.arm.position.x += w[0]; FP.arm.position.y += w[1]; FP.arm.position.z += w[2]; FP.arm.rotation.x += w[3]; FP.arm.rotation.y += w[4]; FP.arm.rotation.z += w[5]; MANEJO[a.pieza](j, a, k, tk); if (a.dos && a.pieza !== 'sten' && FP.lib >= .5) mano(FP.L, FP.arm, F.aL.sop, null, 0, [-.05 * (1 - tramo(FP.lib, .5, 1)), -.3 * (1 - tramo(FP.lib, .5, 1)), 0]); } else mano(FP.R, FP.arm, FP.ag);
  /* farol o escudo */
  const es = FP.izq === 'escudo', Lp = es ? (blo && !F || blo && F && !a.dos && FP.lib < .3 ? [-.11, -.27, -.47, -.1, -.02, .05] : [-.33, -.33, -.5, .1, .42, .14]) : [-.285, (j.farol ? -.07 : -.17) + (blo ? -.05 : 0), -.6, 0, .12, 0]; if (j.atk && j.atk.patada) Lp[1] -= .1; if (j.atk && !j.atk.patada) { Lp[0] -= .05; Lp[1] -= .03; } if (UI.libro) Lp[1] -= .3; const kl = 1 - Math.pow(es && j.bloqT < .2 ? .000001 : .0008, dt), l = AGI.l; for (let i = 0; i < 6; i++) l[i] += (Lp[i] - l[i]) * kl;
  const f = tramo(FP.lib, 0, .5); AGI.g = Math.max(0, (AGI.g || 0) - dt * 5); FP.iz.position.set(l[0] + bx * .6 + sx - f * .12, l[1] + Math.abs(by) * .5 + sy - f * .55, l[2] + AGI.g * .09); FP.iz.rotation.set(l[3] + AGI.g * .22, l[4], l[5]); FP.iz.visible = f < .99; if (FP.lib < .5) mano(FP.L, FP.iz, IZDA[FP.izq].ag);
  if (!es) { /* péndulo: cuelga del asa, lo mueven el paso, el giro y los golpes */ const p = FP.pe, g = 46; for (let q = dt; q > 0; q -= .016) { const h = Math.min(q, .016); p.vz += (-p.z * g - p.vz * 2.1 + Math.sin(AGI.t) * bb * 9 + ENT_CAM.x * 420) * h; p.vx += (-p.x * g - p.vx * 2.1 + Math.sin(AGI.t * 2) * bb * 6 + ((j.vz || 0) * Math.cos(j.yaw) + (j.vx || 0) * Math.sin(j.yaw)) * -1.3 + j.temblor * (R() - .5) * 160) * h; p.x = cl(p.x + p.vx * h, -.9, .9); p.z = cl(p.z + p.vz * h, -.9, .9); } FP.cuelga.rotation.set(p.x, 0, p.z); }
  FP.R.userData.codo.set(.4 + (F && a.dos ? .12 * FP.ap : 0), -.56 - .1 * FP.ap, .06); antebrazo(FP.R); antebrazo(FP.L); FP.g.visible = j.st === 'vivo' && !UI.campamento;
  j.fogT = Math.max(0, (j.fogT || 0) - dt); FP.fog.visible = j.fogT > 0; if (F && FP.fog.visible) { FP.arm.updateMatrix(); FP.fog.position.set(...F.boca).applyMatrix4(FP.arm.matrix); FP.fog.scale.setScalar(.2 + R() * .22); FP.fog.material.rotation = R() * 6; }
}
