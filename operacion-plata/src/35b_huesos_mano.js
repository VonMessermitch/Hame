/* HUESOS DE FORMA DE LAS MANOS · tres más por mano en primera persona (19 → 22). No mueven dedos, palma ni arma: solo reparten la piel entre los que ya estaban
     carpo   muñeca: la mitad de lo que se quiebra la mano contra el antebrazo, para que el puño no se aplaste (medido: antebrazo() no deja torsión, solo quiebre, hasta 97°)
     tenar   base del pulgar: la mitad de lo que gira el pulgar, para que la membrana y el pulpejo no se corten
     nudos   fila de nudillos: la mitad de lo que se cierran los dedos; el dorso dobla redondo y la palma no se aplasta contra los dedos
   HMANO.on = 0 los deja quietos (para comparar) */
'use strict';
const HMANO = { on: 1 };
function huesosMano(pv) {
  const u = pv.userData, l = u.l, H = {}; let m = null; pv.traverse((n) => { if (n.isSkinnedMesh) m = n; const k = n.name.replace(/_0*\d+$/, '').replace(l + '_', ''); if (n.isBone) H[k] = n; }); if (!m || !H.wrist || !H.thumb1) return;
  const S = m.skeleton, B = S.bones.slice(), V = S.boneInverses.map((q) => q.clone()), de = (h) => V[B.indexOf(h)].clone().invert(), W = de(H.wrist), r = Math.random; let s = 7;
  const pone = (n, pa, p, q) => { const b = new T.Bone(); b.name = l + '_' + n; b.position.copy(p); b.quaternion.copy(q); pa.add(b); const w = de(pa).multiply(new T.Matrix4().compose(p, q, new T.Vector3(1, 1, 1))); B.push(b); V.push(w.invert()); return b; };
  Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; /* los nombres internos no gastan azar del juego */ let G, N, P0 = new T.Vector3(); try {
    G = pone('carpo', H.elbow, H.wrist.position, H.wrist.quaternion);
    N = pone('tenar', H.wrist, H.thumb1.position, H.thumb1.quaternion); /* centro de la fila de nudillos, en la muñeca */ const iw = W.clone().invert(), v = new T.Vector3(); for (const d of ['point1', 'middle1', 'ring1', 'pink1']) P0.add(v.setFromMatrixPosition(de(H[d])).applyMatrix4(iw)); P0.multiplyScalar(.25); u.forma = { G, N, K: pone('nudos', H.wrist, P0, H.middle1.quaternion), H, r0: H.wrist.quaternion.clone(), t0: H.thumb1.quaternion.clone(), k0: H.middle1.quaternion.clone() }; } finally { Math.random = r; }
  /* pesos: lo que ya había, con el tramo del medio pasado al hueso de forma */
  const g = m.geometry; if (!g.userData.forma) {
    g.userData.forma = 1; const A = g.attributes, P = A.position, SI = A.skinIndex, SW = A.skinWeight, I = (n) => B.indexOf(n), iE = I(H.elbow), iW = I(H.wrist), iP = I(H.palm), iT = I(H.thumb1), iD = ['point1', 'middle1', 'ring1', 'pink1'].map((d) => I(H[d])), iG = I(G), iN = I(N), iK = I(u.forma.K), w = new Float32Array(B.length), n = P.count, J = new Uint16Array(n * 4), Q = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      w.fill(0); for (let j = 0; j < 4; j++) w[SI.array[i * 4 + j]] += SW.array[i * 4 + j];
      const pa = w[iW] + w[iP], medio = (a, b, h, c) => { const A_ = a.reduce((x, q) => x + w[q], 0), B_ = b.reduce((x, q) => x + w[q], 0), z = Math.min(A_, B_) * c; if (z < .01) return; for (const q of a) w[q] *= 1 - z / A_; for (const q of b) w[q] *= 1 - z / B_; w[h] += 2 * z; }; if (pa > .01) { medio([iE], [iW, iP], iG, .8); medio([iW, iP], [iT], iN, .75); medio([iW, iP], iD, iK, .7); }
      const o = []; for (let q = 0; q < w.length; q++) if (w[q] > .004) o.push([w[q], q]); o.sort((a, b) => b[0] - a[0]); o.length = Math.min(4, o.length); let z = 0; for (const q of o) z += q[0]; o.forEach((q, j) => { J[i * 4 + j] = q[1]; Q[i * 4 + j] = q[0] / z; });
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(Q, 4)); }
  m.bind(new T.Skeleton(B, V), m.bindMatrix);
}
function formaMano(pv) {
  const F = pv.userData.forma; if (!F) return; const k = HMANO.on ? .5 : 0; F.G.quaternion.copy(F.r0).slerp(F.H.wrist.quaternion, k); F.N.quaternion.copy(F.t0).slerp(F.H.thumb1.quaternion, k); F.K.quaternion.copy(F.k0).slerp(F.H.middle1.quaternion, k);
}
{ const h0 = hacerBrazo; hacerBrazo = function (l) { const pv = h0(l); huesosMano(pv); return pv; }; const a0 = antebrazo; antebrazo = function (pv) { a0(pv); formaMano(pv); }; }
