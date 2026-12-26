/* PASOS CON PESO Y PASES DE POSTURA · cinco enganches chicos sobre lo que ya había, sin huesos nuevos:
     plantaPie   al quedarse quieto la planta se aplana contra el piso: guardaba la inclinación con que frenó y la punta quedaba hundida hasta 4 cm
     pesoTronco  cada pie que cae empuja la cadera hacia abajo; la rodilla de apoyo cede y el resorte la devuelve. Más fuerte corriendo, con más carga y sobre el arma pesada
     capa        el fundido entre dos posturas dura lo que las manos y el arma tienen que girar y la cadera que bajar, no siempre lo mismo
     asienta     cuando el arma tiene que girar mucho, pasa por afuera del cuerpo
     brazos      la mano no gira respecto del antebrazo más rápido de lo que puede una muñeca
   PISADA.on = 0 lo apaga entero (para comparar) */
'use strict';
const PISADA = { on: 1, lejos: 30, anda: .3, corre: .48, gira: 7.2, mano: 13, baja: 1.3, arco: [-.06, .27], tope: { fm: .32 } /* la ametralladora pasa del piso al hombro cruzando el cuerpo: cuanto menos dure, mejor */ }, _piq = nQ(4), _piv = nV(2);
{ const p0 = plantaPie; plantaPie = function (e, i, P, qf, dt) {
  if (!PISADA.on) return p0(e, i, P, qf, dt); const Y = _piv[1].set(0, 1, 0).applyQuaternion(qf); p0(e, i, P, qf, dt); const f = e.pieF[i];
  if (f.k >= 1) { /* apoyado: conserva hacia dónde apunta, pero toma la inclinación que le toca a la postura */ const a = _piv[0].set(0, 1, 0).applyQuaternion(qf); if (a.dot(Y) < .99995) { const g = _piq[0].setFromUnitVectors(a, Y); g.slerp(_piq[1].identity(), Math.exp(-dt * 14)); const r = _piv[0].set(0, -TOB, .03).applyQuaternion(qf), x = r.x, z = r.z; qf.premultiply(g); r.set(0, -TOB, .03).applyQuaternion(qf); /* gira sobre la planta, no sobre el tobillo */ const dx = x - r.x, dz = z - r.z, c = Math.cos(e.yaw), s = Math.sin(e.yaw); P.x += dx; P.z += dz; f.wx += (dx * c + dz * s) * KS; f.wz += (-dx * s + dz * c) * KS; f.q.copy(_piq[2].setFromAxisAngle(EJY, e.yaw)).multiply(qf); } }
  const su = suelaDe(P, qf); if (su < 0) P.y -= su;
}; }
{ const p0 = pesoTronco; pesoTronco = function (e, dt, v, ap, mo, tu) {
  if (PISADA.on && dt > 0 && dt < .2 && e.mvS > .4 && !mo && tu < .1 && !(e.lej > PISADA.lejos)) { const S = e.pisS || (e.pisS = [0, 0]), M = PESO_ARMA[e.arma] || 1;
    for (let i = 0; i < 2; i++) { const h = ALZ.h[i]; if (h > .035) S[i] = 1; else if (S[i] && h < .014) { S[i] = 0; e.pisI = (e.pisI || 0) + lerp(PISADA.anda * tramo(v, .5, 1.6), PISADA.corre, e.corS || 0) * (.88 + M * .12) * (1 - ap * .45) * (1 - (e.agS || 0) * .4); } }
    if (e.pisI > .004 && e.pesoS) { /* el golpe entra en unos 60 ms, no en un cuadro */ const q = e.pisI * Math.min(1, dt * 22); e.pisI -= q; e.pesoS.vh += q; } } else e.pisI = 0;
  p0(e, dt, v, ap, mo, tu);
}; }
{ const p0 = capa; capa = function (e, dt, v, mv) {
  const l = e.nl, u = e.nu, s = e.nS, r = p0(e, dt, v, mv); if (!PISADA.on || !s || l === e.nl && u === e.nu || !(e.nx < 1)) return r;
  let m = 0; for (const i of [5, 8, 15]) m = Math.max(m, qF(_piq[2], e.nF, i).angleTo(qF(_piq[3], _f1, i))); let d = cl(m / PISADA.gira, e.nd, e.ap ? .32 : PISADA.tope[e.arma] || .46); const b = Math.min(e.ap ? .4 : .5, Math.abs(e.nF[65] - _f1[65]) / PISADA.baja); /* agacharse o sentarse: nadie baja 60 cm en un cuarto de segundo */ d = Math.max(d, b); if (d > e.nd) { e.nx *= e.nd / d; e.nd = d; } e.arco = e.lej > PISADA.lejos || e.arma !== 'fm' || e.rec > 0 || e.ap ? 0 : tramo(m, 1.5, 2.4); return r;
}; }
{ const p0 = brazos; brazos = function (e, dt, o) {
  p0(e, dt, o); if (!PISADA.on || e.lej > PISADA.lejos) return; const F = e.munA || (e.munA = [new T.Quaternion(), new T.Quaternion()]), ok = e.munN !== undefined && dt > 0 && dt < .15; e.munN = 1;
  for (let i = 0; i < 2; i++) { const E = GQ[i ? 'eL' : 'eR'], M = GQ[i ? 'mL' : 'mR'], q = _piq[0].copy(E).invert().multiply(M); if (ok) { const a = F[i].angleTo(q), m = PISADA.mano * dt; if (a > m) { q.copy(_piq[1].copy(F[i]).slerp(q, m / a)); M.copy(E).multiply(q); } } F[i].copy(q); }
}; }
{ const p0 = asienta; asienta = function (e, W, w, a, qc, C, dt) { /* del piso al hombro el arma da la vuelta por afuera, no a través del cuerpo */
  p0(e, W, w, a, qc, C, dt); if (!PISADA.on || !e.arco || !(e.nx < 1)) return; const v = _piv[0].set(PISADA.arco[0], 0, PISADA.arco[1]).multiplyScalar(e.arco * Math.sin(e.nx * PI)).applyQuaternion(qc); w.add(v); ASD.add(v);
}; }
