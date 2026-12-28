/* DEDOS CONTRA LA MALLA · el agarre cierra los dedos sobre un cilindro imaginario; en la garganta de una culata, que cae hacia atrás,
   el meñique y el anular quedaban en el aire (hasta 37 mm). Acá, una sola vez por arma, los tres dedos de abajo de la mano derecha siguen
   cerrando hasta tocar la madera de verdad. Si no hay madera delante, se recogen como en un puño. No toca ni el gatillo ni el pulgar. */
'use strict';
function mallaDelArma(M) {
  const L = [], inv = new T.Matrix4().copy(FP.arm.matrixWorld).invert(), m4 = new T.Matrix4(), c = new T.Vector3();
  M.traverse((m) => { if (!m.isMesh) return; for (let q = m; q && q !== M; q = q.parent) if (!q.visible) return; m4.multiplyMatrices(inv, m.matrixWorld); const P = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) { const t = new T.Triangle(); [t.a, t.b, t.c].forEach((v, k) => v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(m4)); t.getMidpoint(c); if (c.lengthSq() > .09) continue; /* solo lo que la mano alcanza */ t.m = c.clone(); t.r = Math.max(t.a.distanceTo(c), t.b.distanceTo(c), t.c.distanceTo(c)); L.push(t); } });
  return L;
}
function cierraDedos(pv, A, tris) {
  const u = pv.userData, eje = new T.Vector3(0, -u.sN, 0), v = new T.Vector3(), cp = new T.Vector3(), d_ = A.d.slice(), qs_ = Object.assign({}, A.qs);
  /* distancia de un punto de la mano (espacio de la palma) a la malla */
  const dist = (p) => { v.copy(p).applyQuaternion(A.q).add(A.p); let min = .05; for (const t of tris) { if (v.distanceTo(t.m) - t.r > min) continue; t.closestPointToPoint(v, cp); const d = cp.distanceTo(v); if (d < min) min = d; } return min; };
  DEDOS.forEach((n, nd) => {
    if (n !== 'middle' && n !== 'ring' && n !== 'pink') return; const D = u.D[n]; let qs = A.qs[n];
    const cad = (Q) => { const P = [D.p[0]]; for (let i = 0; i < 3; i++) P.push(D.p[i + 1].clone().sub(D.p[i]).applyQuaternion(Q[i]).add(P[i])); return P; };
    const toca = (Q, i) => { const P = cad(Q); let m = 1; for (let k = i; k < 3; k++) for (const f of [.55, 1]) m = Math.min(m, dist(cp.clone().lerpVectors(P[k], P[k + 1], f))); return m; };
    if (toca(qs, 0) < CARNE + .005) return; /* ya apoya */
    for (let i = 0; i < 3; i++) { const lim = [1.5, 1.7, 1.2][i];
      for (let g = 0; g < 30; g++) { if ((i ? qs[i - 1] : _qId).angleTo(qs[i]) + .05 > lim) break; const r = _q1.setFromAxisAngle(eje, .05), Q = qs.map((q, k) => k < i ? q : q.clone().premultiply(r)); if (toca(Q, i) < CARNE - .001) break; qs = Q; } }
    qs_[n] = qs; let pad = D.Q0.clone(); for (let i = 0; i < 3; i++) { const w = qs[i].clone().multiply(D.Q[i]); d_[nd * 3 + i] = pad.clone().invert().multiply(w); pad = w; }
  });
  return { p: A.p, q: A.q, c: A.c, d: d_, qs: qs_ };
}
const _qId = new T.Quaternion();
/* la primera vez que se ve cada fusil o subfusil se ajusta su agarre: así vale también para los que se suman después (1891, Halcón) */
{ const p0 = ponerArma; ponerArma = function (k) { p0(k); if (k !== 'fusil' && k !== 'subfusil') return; const F = FP.F; if (!F.aR || F.aR.tocado || !F.aR.emp.qs) return; FP.arm.updateMatrixWorld(true); F.aR.emp = cierraDedos(FP.R, F.aR.emp, mallaDelArma(FP.M[k])); F.aR.tocado = 1; }; }
