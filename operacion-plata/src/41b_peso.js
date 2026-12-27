/* PESO Y ROCE · lo que le faltaba al cuerpo para que se sienta de carne:
     libraBrazos   ningún brazo entra en el torso, en el correaje, en la mochila ni en los muslos. Con el fusil en las manos gira el codo (la mano no se mueve); suelto, el brazo se aparta
     pesoTronco    el tronco se atrasa al arrancar, se va al frenar, se inclina en la curva y jadea después de correr
     caeVivo       el que baja de un borde cae con la gravedad y dobla las piernas al llegar
     munieco       el muerto se acomoda al terreno: once puntos con peso, unidos, que tienden a la caída de captura y chocan con el piso y las paredes
     sueltaCasco   los cascos sueltos saltan, rebotan y ruedan; sacude: las explosiones levantan a los caídos
   PESO.on = 0 lo apaga entero (para comparar) */
'use strict';
const PESO = { on: 1, pase: .4, cerca: 34 }, PERF = {}, PF = { y0: .8, dy: .055, n: 13, s: 16 }, TORSO_ = /^(b|es|ch|mo|y1|y2|v[RL]|w[RL])$/;
/* contorno del torso con lo que lleva puesto: radio por altura y por rumbo, medido en la malla (también adentro de cada triángulo) */
function perfilDe(e) {
  const K = e.g.H.kit, id = e.g.nom + (K ? '|' + K.id + K.vr : ''); if (PERF[id]) return PERF[id]; const { n, s } = PF, R_ = new Float32Array(n * s), pon = (x, y, z) => { const j = Math.round((y - PF.y0) / PF.dy); if (j < 0 || j >= n) return; const r = hyp(x, z); if (r > .42) return; const k = ((Math.round(Math.atan2(x, z) / (2 * PI) * s) % s) + s) % s; if (r > R_[j * s + k]) R_[j * s + k] = r; };
  const mete = (g, si) => { const P = g.attributes.position, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, T_ = new Uint8Array(P.count), X = g.index.array, L = g.drawRange.count === Infinity ? X.length : g.drawRange.count; for (let i = 0; i < P.count; i++) { let w = 0; for (let j = 0; j < 4; j++) if (si(I[i * 4 + j])) w += W[i * 4 + j]; T_[i] = w > .6 ? 1 : 0; } for (let t = 0; t < L; t += 3) { const [a, b, c] = [X[t], X[t + 1], X[t + 2]]; if (!(T_[a] && T_[b] && T_[c])) continue; for (const [u, v] of [[1, 0], [0, 1], [0, 0], [.5, .5], [.5, 0], [0, .5], [.33, .33]]) { const w = 1 - u - v; pon(P.getX(a) * u + P.getX(b) * v + P.getX(c) * w, P.getY(a) * u + P.getY(b) * v + P.getY(c) * w, P.getZ(a) * u + P.getZ(b) * v + P.getZ(c) * w); } } };
  mete(e.g.malla.geometry, (b) => TORSO_.test(HUE[b])); if (K) mete(K.G.g2, (b) => !/^a[RL]$/.test(EQB[b])); /* huecos: del vecino */ for (let v = 0; v < 3; v++) for (let j = 0; j < n; j++) for (let k = 0; k < s; k++) if (!R_[j * s + k]) R_[j * s + k] = Math.max(R_[j * s + (k + 1) % s], R_[j * s + (k + s - 1) % s], j ? R_[(j - 1) * s + k] : 0) * .97; return PERF[id] = R_;
}
const _wq = nQ(12), _wv = nV(14), _wo = { q: {}, p: {} }; for (const k of ['b', 'es', 'ch', 'cR', 'aR', 'eR', 'cL', 'aL', 'eL', 'l1', 'l2']) { _wo.q[k] = new T.Quaternion(); _wo.p[k] = new T.Vector3(); }
/* giros y lugares de las articulaciones, desde los giros locales ya resueltos */
function armadura(e) {
  const H = e.g.H, L = H.L, { q, p } = _wo; q.b.copy(H.b.quaternion); p.b.copy(H.pel.position); q.es.copy(q.b).multiply(H.es.quaternion); p.es.set(0, YES - HIP, 0).applyQuaternion(q.b).add(p.b); q.ch.copy(q.es).multiply(H.ch.quaternion); p.ch.set(0, CHY - YES, 0).applyQuaternion(q.es).add(p.es);
  for (const k of ['R', 'L']) { const l = L[k], n = k === 'R' ? 'l1' : 'l2'; q['c' + k].copy(q.ch).multiply(H['c' + k].quaternion); p['c' + k].copy(l.cl).applyQuaternion(q.ch).add(p.ch); q['a' + k].copy(q['c' + k]).multiply(H['a' + k].quaternion); p['a' + k].copy(l.s).applyQuaternion(q['c' + k]).add(p['c' + k]); q['e' + k].copy(q['a' + k]).multiply(H['e' + k].quaternion); q[n].copy(H[n].quaternion); p[n].copy(H[n].position).add(p.b); }
}
const _hn = new T.Vector3(), _hv2 = new T.Vector3(), _hq2 = new T.Quaternion();
/* cuánto entra un punto de grosor r en el torso o en un muslo; _hn queda apuntando para afuera */
function hunde(R_, P, r, lado) {
  const { q, p } = _wo; let y = 0, B = null; for (const [k, y0, a] of [['ch', CHY, CHY - .03], ['es', YES, YES - .02], ['b', HIP, -9]]) { _hv2.copy(P).sub(p[k]).applyQuaternion(_hq2.copy(q[k]).invert()); y = y0 + _hv2.y; if (y > a) { B = q[k]; break; } } let m = 0;
  const f = (y - PF.y0) / PF.dy; if (f > -.5 && f < PF.n - .5) { const s = PF.s, d = hyp(_hv2.x, _hv2.z), a = (Math.atan2(_hv2.x, _hv2.z) / (2 * PI) + 1) * s, k = Math.floor(a), t = a - k, j0 = cl(Math.floor(f), 0, PF.n - 1), j1 = Math.min(PF.n - 1, j0 + 1), u = cl(f - j0, 0, 1), g = (j) => lerp(R_[j * s + k % s], R_[j * s + (k + 1) % s], t), R0 = lerp(g(j0), g(j1), u); m = R0 + r - d; if (m > 0) { _hn.set(_hv2.x + lado * .06, 0, _hv2.z).normalize().applyQuaternion(B); m = Math.min(m, .22); } else m = 0; }
  for (const n of ['l1', 'l2']) { const l = _hv2.set(0, -1, 0).applyQuaternion(q[n]), a = p[n], c = .47; const x = P.x - a.x, yy = P.y - a.y, z = P.z - a.z, t = cl((x * l.x + yy * l.y + z * l.z) / c, .15, 1), ju = (x * l.x + yy * l.y + z * l.z) / c, dx = x - l.x * c * t, dy = yy - l.y * c * t, dz = z - l.z * c * t, d = hyp(dx, dy, dz), w = lerp(.09, .074, t) + r * .8 - d; if (ju < 1.08 && w > m) { m = w; _hn.set(dx, dy, dz).divideScalar(d || 1); } }
  return m;
}
const MUESTRAS = [[0, .62, .034], [0, 1, .038], [1, .5, .032], [1, .88, .026]];
function rocesDe(R_, S, qa, qe, l, sg, qm) { let c = 0, m = 0; for (const [b, t, r] of MUESTRAS) { _wv[0].set(0, -l.lA * (b ? 1 : t), 0).applyQuaternion(qa).add(S); if (b) _wv[0].add(_wv[1].set(0, -l.lB * t, 0).applyQuaternion(qe)); const h = hunde(R_, _wv[0], r, sg); c += h * h; m = Math.max(m, h); } if (qm) { _wv[0].add(_wv[1].set(0, -l.lB * .12, 0).applyQuaternion(qe)).add(_wv[1].set(0, -.085, 0).applyQuaternion(qm)); m = Math.max(m, hunde(R_, _wv[0], .02, sg)); } rocesDe.m = m; return c; }
/* suelto = 1: el brazo no agarra nada, se puede correr entero. 0: la mano está en su lugar y solo gira el codo */
function libraBrazos(e, dt, suelto) {
  if (!PESO.on || e.lej !== undefined && e.lej > (CAL.px < 1 ? 20 : PESO.cerca) || e.tuS > .4 && !e.toma) return; const H = e.g.H, R_ = perfilDe(e); armadura(e); const { q, p } = _wo, G = e.giC || (e.giC = [0, 0]), qd = Math.min(1, (dt || .05) * 9) * (e.nS && e.nx < 1 ? PESO.pase : 1); /* mientras pasa de una postura a otra el roce es de paso: si se corría del todo, el arma quedaba apartada varios segundos */ _wv[13].set(0, 0, 0); let nh = 0, hondo = 0;
  for (let i = 0; i < 2; i++) {
    const k = i ? 'L' : 'R', sg = i ? 1 : -1, l = H.L[k], S = p['a' + k], qa = q['a' + k], qe = q['e' + k], qm = _wq[0].copy(qe).multiply(H['m' + k].quaternion), qr = _wq[1].copy(qe).multiply(H['r' + k].quaternion); let toca = 0;
    if ((suelto || e.nS && e.lib & (i ? 2 : 1)) && !(i === 0 && e.pega)) { /* con el arma en una sola mano, la otra está suelta */
      G[i] = 0; for (let v = 0; v < 3; v++) { let mv = 0; for (const [b, t, r] of [...MUESTRAS, [1, 1.32, .02]]) { const E = _wv[2].set(0, -l.lA, 0).applyQuaternion(qa).add(S), P = b ? _wv[3].set(0, -l.lB * t, 0).applyQuaternion(qe).add(E) : _wv[3].set(0, -l.lA * t, 0).applyQuaternion(qa).add(S), h = hunde(R_, P, r, sg); if (h < .003) continue; mv = Math.max(mv, h); toca = 1; const O = b ? E : S, u = _wv[4].copy(P).sub(O), w = _wv[5].copy(u).addScaledVector(_hn, h * (b ? .75 : 1)); const g = _wq[2].setFromUnitVectors(u.normalize(), w.normalize()); if (b) { qe.premultiply(g); qm.premultiply(g); qr.premultiply(g); if (h > .02) { /* también abre un poco el hombro */ const g2 = _wq[3].identity().slerp(g, .35); qa.premultiply(g2); } } else { qa.premultiply(g); qe.premultiply(g); qm.premultiply(g); qr.premultiply(g); } } if (mv < .006) break; }
    } else {
      const c0 = rocesDe(R_, S, qa, qe, l, sg); fondo(R_, S, qa, qe, l, sg, G[i], qm); if (_fo.m > .008) { _wv[13].addScaledVector(_fo.n, _fo.m); nh++; hondo = Math.max(hondo, _fo.m); } if (c0 < 2e-5 && Math.abs(G[i]) < .01) { G[i] = 0; continue; } const E = _wv[6].set(0, -l.lA, 0).applyQuaternion(qa).add(S), W = _wv[7].set(0, -l.lB, 0).applyQuaternion(qe).add(E), ax = _wv[8].copy(W).sub(S); if (ax.lengthSq() < 1e-4) continue; ax.normalize(); let mj = c0 + G[i] * G[i] * 4e-5, an = 0; for (let j = 1; j < 15; j++) { const a = (j + 1 >> 1) * .17 * (j & 1 ? 1 : -1) * -sg, g = _wq[2].setFromAxisAngle(ax, a), c = rocesDe(R_, S, _wq[4].copy(qa).premultiply(g), _wq[5].copy(qe).premultiply(g), l, sg) + a * a * 6e-5 + (a - G[i]) * (a - G[i]) * 4e-5 /* entre dos salidas parecidas se queda del lado en que ya estaba: si no, el codo iba y venía */; if (c < mj * .97) { mj = c; an = a; } }
      G[i] += (an - G[i]) * Math.min(1, (dt || .1) * 11); if (Math.abs(G[i]) < .004) continue; const g = _wq[2].setFromAxisAngle(ax, G[i]); qa.premultiply(g); qe.premultiply(g); qr.premultiply(g); toca = 1; /* la mano (qm) queda como estaba */
    }
    if (!toca) continue; H['a' + k].quaternion.copy(_wq[6].copy(q['c' + k]).invert()).multiply(qa); _wq[6].copy(qa).invert(); H['e' + k].quaternion.copy(_wq[6]).multiply(qe); _wq[6].copy(qe).invert(); H['m' + k].quaternion.copy(_wq[6]).multiply(qm); H['r' + k].quaternion.copy(_wq[6]).multiply(qr);
  }
  if (!suelto && e.arma3 && e.apS < .5) { /* el arma tampoco atraviesa el cuerpo ni la pierna */ const W = e.arma3, B = W.userData.lar || (W.userData.lar = largoDe(W)); let m = .012; for (let j = 0; j < 9; j++) { _wv[0].copy(B[0]).lerp(B[1], j / 8).multiplyScalar(W.scale.x).applyQuaternion(W.quaternion).add(W.position); const h = hunde(R_, _wv[0], .012, sgn(_wv[0].x) || -1); if (h > m) { m = h; _wv[12].copy(_hn); } } if (m > .012) { _wv[13].addScaledVector(_wv[12], m * Math.max(1, nh)); nh = Math.max(1, nh); hondo = Math.max(hondo, m * .4); } }
  if (!suelto && e.arma3) { const A = e.apar || (e.apar = new T.Vector3()); if (nh) { _wv[13].divideScalar(nh).applyQuaternion(_wq[6].copy(q.ch).invert()); if (nh > 1) _wv[13].z += hondo * .9; /* hacia adelante: una mano no empuja contra la otra */ else { _wv[13].x *= 1.5; _wv[13].z *= .5; } /* un solo brazo cruzado sobre el pecho: el arma se corre hacia ese lado y el brazo se despega */ A.addScaledVector(_wv[13], qd); A.x = cl(A.x, -.13, .15); A.y = cl(A.y, -.08, .08); A.z = cl(A.z, -.05, .18); } else A.multiplyScalar(1 - Math.min(1, (dt || .05) * .25)); }
}
/* eje del arma: del extremo de la culata a la boca, en sus medidas */
function largoDe(W) { const b = new T.Box3(), m = new T.Matrix4(), q = new T.Matrix4(); W.updateWorldMatrix(true, true); q.copy(W.matrixWorld).invert(); const c = new T.Box3(); W.traverse((o) => { if (!o.geometry || !o.visible) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(c.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(q, o.matrixWorld))); }); const y = (b.min.y + b.max.y) / 2, x = (b.min.x + b.max.x) / 2; return b.isEmpty() ? [new T.Vector3(), new T.Vector3()] : [new T.Vector3(x, y, b.max.z), new T.Vector3(x, y, b.min.z)]; }
/* si ni girando el codo alcanza, lo que queda lo paga el arma: se despega del cuerpo con las dos manos */
const _fo = { m: 0, n: new T.Vector3() };
function fondo(R_, S, qa, qe, l, sg, gi, qm) { const E = _wv[6].set(0, -l.lA, 0).applyQuaternion(qa).add(S), ax = _wv[8].set(0, -l.lB, 0).applyQuaternion(qe).add(E).sub(S).normalize(), g = _wq[2].setFromAxisAngle(ax, gi), a = _wq[4].copy(qa).premultiply(g), b = _wq[5].copy(qe).premultiply(g); _fo.m = 0; for (const [h, t, r] of [[0, 1, .038], [1, .5, .032], [1, .88, .026], [1, 1, .02]]) { _wv[0].set(0, -l.lA, 0).applyQuaternion(a).add(S).add(_wv[1].set(0, -l.lB * (h ? t : 0), 0).applyQuaternion(b)); if (t === 1 && h) _wv[0].add(_wv[1].set(0, -.085, 0).applyQuaternion(qm)); const w = hunde(R_, _wv[0], r, sg); if (w > _fo.m) { _fo.m = w; _fo.n.copy(_hn); } } }
/* lo más hondo que entra algún brazo, en metros (para las pruebas) */
function mideRoce(e) { const R_ = perfilDe(e); armadura(e); let m = 0; for (const k of ['R', 'L']) { rocesDe(R_, _wo.p['a' + k], _wo.q['a' + k], _wo.q['e' + k], e.g.H.L[k], k === 'L' ? 1 : -1, _wq[0].copy(_wo.q['e' + k]).multiply(e.g.H['m' + k].quaternion)); m = Math.max(m, rocesDe.m); } return m; }

/* ------------------------------------------------------------------ inercia */
const _we = new T.Euler(0, 0, 0, 'YXZ');
function pesoTronco(e, dt, v, ap, mo, tu) {
  if (!PESO.on || dt <= 0) return; const P = e.pesoS || (e.pesoS = { x: 0, z: 0, a: 0, b: 0, p: 0, vp: 0, r: 0, vr: 0, f: 0, h: 0, vh: 0, n: 0 }), s = Math.sin(e.yaw), c = Math.cos(e.yaw), X = e.vf * s + e.vl * c, Z = e.vf * c - e.vl * s, d = Math.min(dt, .05), w = Math.min(1, dt * 12); if (!P.n) { P.n = 1; P.x = X; P.z = Z; }
  const ax = (X - P.x) / dt, az = (Z - P.z) / dt; P.x = X; P.z = Z; P.a += (cl(ax * s + az * c, -16, 16) - P.a) * w; P.b += (cl(ax * c - az * s, -16, 16) - P.b) * w; const car = /^(fm|mg)$/.test(e.arma || '') || e.act && /saco|camilla/.test(e.act.k) ? 1 : 0, k = car ? 62 : 95, z_ = car ? 8.5 : 11, q = mo && mo !== 'quieto' ? .3 : 1 - ap * .65;
  /* resorte: arranca hacia adelante, frena hacia atrás y se pasa apenas antes de quedar derecho */ P.vp += ((cl(P.a * .036, -.26, .24) * q - P.p) * k - P.vp * z_) * d; P.p += P.vp * d; P.vr += ((cl(-P.b * .032, -.24, .24) * q - P.r) * k - P.vr * z_) * d; P.r += P.vr * d;
  P.f = cl(P.f + (v > 3 ? dt * (car ? .16 : .09) : -dt * .07), 0, 1); const re = Math.sin(RELOJ * (3.4 + P.f * 2) + e.id) * .028 * P.f * (1 - tu) * (1 - ap * .7);
  P.vh += (-P.h * 130 - P.vh * 15) * d; P.h += P.vh * d; if (P.h > .001) e.g.H.pel.position.y -= Math.min(.34, P.h) * (1 - tu); const hh = Math.max(0, P.h) * 1.1;
  if (Math.abs(P.p) + Math.abs(P.r) + Math.abs(re) + hh < .002) return; GQ.ch.multiply(_wq[7].setFromEuler(_we.set(P.p + re + hh, 0, P.r))); GQ.b.multiply(_wq[7].setFromEuler(_we.set(P.p * .3 + hh * .35, 0, P.r * .35)));
}
/* el que baja un borde: gravedad, y las piernas absorben el golpe */
function caeVivo(e, s, dt) {
  const d = e.y - s; if (d <= 0) { e.vc = 0; e.y = Math.min(s, e.y + dt * 5); return; } if (d < .34 && !e.vc) { e.y = Math.max(s, e.y - dt * 3.4); return; } e.vc = (e.vc || 0) + 9.8 * dt; e.y -= e.vc * dt; if (e.y > s) return; e.y = s; const v = e.vc; e.vc = 0; if (e.pesoS) e.pesoS.vh += Math.min(5.2, v * .8); if (v > 2.4 && e.lej < 30) SON.en('caida', e.x, e.y, e.z, .3 + v * .05); if (v > 6.4 && e.lej < 60 && !e.inm) herir(e, (v - 6) * 14, {}); if (v > 5 && !e.muerto && libreToma(e)) hacer(e, azar(['voltereta2', 'cae_corriendo3', 'cuerpo_tierra']) || 'x', { vel: 1.4, funde: .1 });
}

/* ------------------------------------------------------------------ el caído: once puntos con peso */
const MU_P = [['b', 0, 0, .11, 3], ['cu', 0, 0, .1, 3], ['hd', .16, .02, .1, 1.3], ['eR', 0, 0, .05, 1], ['gR', 0, 0, .035, .6], ['eL', 0, 0, .05, 1], ['gL', 0, 0, .035, .6], ['k1', 0, 0, .062, 1.6], ['p1', 0, 0, .055, 1], ['k2', 0, 0, .062, 1.6], ['p2', 0, 0, .055, 1]], MU_U = [[0, 1], [1, 2], [1, 3], [3, 4], [1, 5], [5, 6], [0, 7], [7, 8], [0, 9], [9, 10], [0, 2], [3, 5], [7, 9]], MU_A = [['b', 0, 1, .7], ['cu', 1, 2, .8], ['aR', -1, 3, 1.1], ['eR', 3, 4, 1.1], ['aL', -1, 5, 1.1], ['eL', 5, 6, 1.1], ['l1', -1, 7, 1], ['k1', 7, 8, 1], ['l2', -1, 9, 1], ['k2', 9, 10, 1]];
const _wm = nV(11), _wb = { x: 0, y: 0, z: 0 };
function apuntaH(h, D, tope) { /* gira el hueso para que lo que cuelga de él vaya de su lugar hacia D */ h.updateWorldMatrix(true, false); const o = _wv[9].setFromMatrixPosition(h.matrixWorld), a = _wv[10].copy(D.de).sub(o), b = _wv[11].copy(D.a).sub(o); if (a.lengthSq() < 1e-5 || b.lengthSq() < 1e-5) return; const g = _wq[8].setFromUnitVectors(a.normalize(), b.normalize()), an = 2 * Math.acos(Math.min(1, Math.abs(g.w))); if (an < .004) return; if (an > tope) g.slerp(_wq[9].identity(), 1 - tope / an); girarMundo(h, g); }
function munieco(e, dt) {
  if (!PESO.on || e.en || e.lej > 48 || dt <= 0 || e.act) return; const H = e.g.H, L = (n) => { const [h, y, z] = MU_P[n]; return _wm[n].set(0, y, z).applyMatrix4(H[h].matrixWorld); }; e.g.position.set(e.x, e.y, e.z); e.g.updateMatrixWorld(true); for (let i = 0; i < 11; i++) L(i); const M = e.mu || (e.mu = { p: _wm.map((v) => v.clone()), a: _wm.map((v) => v.clone()) });
  const t = e.mt, K = lerp(240, 70, tramo(t, .3, 1.6)), C = 2 * Math.sqrt(K) * .72, n = Math.max(1, Math.min(4, Math.ceil(dt / .017))), h = Math.min(dt, .07) / n, aire = e.vy !== undefined && e.y - suelo(e.x, e.z, e.y) > .06 ? 1 : 0;
  /* la caída de captura supone el piso parejo: cada punto baja o sube lo que cambie el terreno debajo de él */ if (!aire) for (let i = 0; i < 11; i++) { const v = _wm[i], ds = cl(suelo(v.x, v.z, e.y + .3) - e.y, -1.3, .5); v.y += ds * (1 - cl((v.y - e.y - .25) / .8, 0, 1)); }
  if (M.t) for (let i = 0; i < 11; i++) M.t[i].sub(_wm[i]).divideScalar(-Math.max(dt, .005)); const Tv = M.t || _wm.map(() => new T.Vector3());
  for (let s = 0; s < n; s++) {
    for (let i = 0; i < 11; i++) { const p = M.p[i], a = M.a[i], g = _wm[i], w = Tv[i]; const vx = (p.x - a.x) / (M.h || h), vy = (p.y - a.y) / (M.h || h), vz = (p.z - a.z) / (M.h || h); a.copy(p); p.x += (vx + ((g.x - p.x) * K + (w.x - vx) * C) * h) * h; p.y += (vy + ((g.y - p.y) * K + (w.y - vy) * C - 9.8 * (1 - aire)) * h) * h; p.z += (vz + ((g.z - p.z) * K + (w.z - vz) * C) * h) * h; }
    M.h = h; for (let v = 0; v < 4; v++) { for (const [i, j] of MU_U) { const a = M.p[i], b = M.p[j], d0 = _wm[i].distanceTo(_wm[j]), dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = hyp(dx, dy, dz) || 1, mi = 1 / MU_P[i][4], mj = 1 / MU_P[j][4], f = (d - d0) / d / (mi + mj); a.x += dx * f * mi; a.y += dy * f * mi; a.z += dz * f * mi; b.x -= dx * f * mj; b.y -= dy * f * mj; b.z -= dz * f * mj; }
      for (let i = 0; i < 11; i++) { const p = M.p[i], r = MU_P[i][3], y = suelo(p.x, p.z, Math.max(p.y, e.y) + .1) + r; if (p.y < y) { p.y = Math.min(y, p.y + .12); /* el piso frena */ const q = M.a[i]; q.x += (p.x - q.x) * .5; q.z += (p.z - q.z) * .5; if (q.y < p.y) q.y = p.y; } } }
  }
  if (t > .5) for (const i of [2, 4, 6, 8, 10]) { const p = M.p[i]; _wb.x = p.x; _wb.z = p.z; _wb.y = p.y - .3; empuja(_wb, MU_P[i][3], .4); p.x = _wb.x; p.z = _wb.z; }
  M.t = Tv; for (let i = 0; i < 11; i++) M.t[i].copy(_wm[i]);
  /* de los puntos a los huesos: el giro propio de la captura se conserva, cambia para dónde va cada tramo */
  H.pel.position.copy(e.g.inn.worldToLocal(_wv[12].copy(M.p[0]))); H.pel.updateMatrixWorld(true); const D = { de: _wv[13], a: null };
  for (const [k, , j, tope] of MU_A) { const [hb, y, z] = MU_P[j]; H[hb].updateWorldMatrix(true, false); D.de.set(0, y, z).applyMatrix4(H[hb].matrixWorld); D.a = M.p[j]; apuntaH(H[k], D, tope); if (k === 'b') for (const i of [1, 2]) H['l' + i].position.set(H.L[i === 1 ? 'R' : 'L'].px, H.L[i === 1 ? 'R' : 'L'].py, 0).applyQuaternion(H.b.quaternion); }
  for (const i of [1, 2]) piernaSana(H, i, H.L[i === 1 ? 'R' : 'L']); medios(H);
}
/* al acomodarse al piso la rodilla no se dobla al revés: el tobillo queda donde está y la rodilla pasa para adelante; el muslo gira sobre sí para que la bisagra quede en su plano */
const _psl = nQ(2);
function piernaSana(H, i, l) {
  const h = H['l' + i], k = H['k' + i], p = H['p' + i], [A, B] = _psl; A.copy(h.quaternion); B.copy(A).multiply(k.quaternion); const K = _wv[9].set(0, -l.c, 0).applyQuaternion(A), P = _wv[10].set(0, -l.d, 0).applyQuaternion(B).add(K), z = _wv[11].set(0, 0, 1).applyQuaternion(A), L2 = P.lengthSq(), u = K.dot(P) / Math.max(1e-6, L2); if (L2 < .05) return; /* talón contra el glúteo: no hay plano que leer */ K.addScaledVector(P, -u); const f = K.dot(z); if (f < 0) K.addScaledVector(z, -2 * f); K.addScaledVector(z, .03);
  p.quaternion.premultiply(B); dosHuesos(_wv[8].set(0, 0, 0), P, l.c, l.d, K, A, B, 1); h.quaternion.copy(A); k.quaternion.copy(A.invert()).multiply(B); p.quaternion.premultiply(B.invert());
}

/* ------------------------------------------------------------------ lo que se suelta */
const SUELTOS = [];
function sueltaCasco(e, o) { const c = e.g.H && e.g.H.casco; if (!PESO.on || !c || e.lej > 45 || R() > (o.cab ? .9 : o.expl ? .8 : .35)) return; e.g.H.casco = null; MUN.g.attach(c); const f = o.expl ? 3.2 : 1.3; SUELTOS.push({ o: c, r: .1, vx: (o.dx || 0) * f + ra(-.6, .6), vy: o.expl ? ra(2.5, 4.5) : ra(1, 2.2), vz: (o.dz || 0) * f + ra(-.6, .6), w: ra(5, 11), ax: new T.Vector3(ra(-1, 1), ra(-.3, .3), ra(-1, 1)).normalize(), t: 0, n: 0 }); }
/* la onda sacude a los que ya cayeron: vuelven a tener peso un rato (posar + munieco), así brazos y piernas quedan atrás y al bajar se acomodan de nuevo al terreno. Cinco como mucho por explosión */
function sacude(x, y, z, r) {
  if (!PESO.on) return; let n = 0; const f = cl(r / 7.5, .6, 1.25), M = CAL.px < 1 ? 3 : 5; for (const e of ENT) if (e.muerto && !e.fuera && !e.en && e.mt > 2.4 && e.lej < 45 && !e.balc && !e.act && n < M) { const d = hyp(e.x - x, e.z - z); if (d > r * .9 || Math.abs(e.y - y) > 2) continue; n++; const k = (1 - d / r) * f; e.kx = (e.x - x) / (d || 1) * 4.6 * k; e.kz = (e.z - z) / (d || 1) * 4.6 * k; e.vy = .9 + 2 * k; e.mt = 1.2; e.mq2 = 0; e.mFin = 1; e.mu = null; e.gyr = ra(-2.6, 2.6) * k; }
}
function pasoSueltos(dt) {
  for (let i = SUELTOS.length - 1; i >= 0; i--) { const s = SUELTOS[i], p = s.o.position; s.t += dt; if (s.t > 7 || !s.o.parent) { SUELTOS.splice(i, 1); continue; } s.vy -= 9.8 * dt; p.x += s.vx * dt; p.y += s.vy * dt; p.z += s.vz * dt; s.o.rotateOnWorldAxis(s.ax, s.w * dt); const y = suelo(p.x, p.z, p.y + .1) + s.r;
    if (p.y < y) { p.y = y; s.n++; if (s.n < 4 && Math.abs(s.vy) > 1 && hyp(p.x - CAM.position.x, p.z - CAM.position.z) < 25) SON.en('metal' + (1 + s.n % 3), p.x, p.y, p.z, .25); s.vy = Math.abs(s.vy) > .7 ? -s.vy * .36 : 0; s.vx *= .6; s.vz *= .6; s.w *= .55; if (!s.vy && hyp(s.vx, s.vz) < .15) { const q = _wq[10].setFromEuler(_we.set(s.ax.x > 0 ? 2.8 : .25, s.ax.z * 3, .12)); s.o.quaternion.slerp(q, .35); if (s.o.quaternion.angleTo(q) > .05) continue; SUELTOS.splice(i, 1); } } }
}
{ const p0 = pasoEnt; pasoEnt = function (dt) { p0(dt); if (SUELTOS.length) pasoSueltos(dt); }; }
