/* CAMILLA · dos hombres, una camilla y el herido, resueltos juntos. Un solo paso por cuadro mueve a los tres y recién después los posa: así ninguna mano va un cuadro atrasada de la vara.
     tranquilo   1,4 m/s, espalda derecha, brazos estirados por el peso, paso cruzado (uno pisa con la derecha cuando el otro con la izquierda), de a ratos una mirada al herido
     apurado     2,1 m/s, encorvados, paso corto, la camilla baja, se inclina y sacude; el herido se agarra de las varas
     cubrir      si el fuego arrecia la apoyan, se tiran a los costados sobre él y siguen cuando afloja
   q = camilleros(uni, x, z, yaw, {arma, her, piso}) · q.ir(x, z, fn) · q.apoya(fn) · q.alza() · q.modo = 'tranquilo' | 'apurado' | null (null: decide el fuego) · q.fijo = 1 deja la camilla donde está
   q.A va adelante, q.B atrás, q.W es el herido. Con piso: 1 empieza apoyada y la levantan */
'use strict';
const CAMI = { on: 1, L: 1.16 /* del centro a cada hombre */, M: 1.0 /* del centro al puño */, sep: .3 /* del eje a cada vara */, v: [1.42, 2.1], alto: [.745, .65], piso: .174 /* altura de la vara con la camilla apoyada */, lona: .022, cubre: 1.3, afloja: .55, topeCubre: 6, cada: 8 };
const _cav = nV(8), _caq = nQ(2), _caE = new T.Euler(), CAM_CODO = { R: new T.Vector3(-.75, -.1, -.8), L: new T.Vector3(.75, -.1, -.8) }, CAM_PIE = [[[-.12, -.05, -.16, 0], [.13, .06, .16, 0]], [[-.17, -.2, -.3, .75], [.17, .12, .2, 0]], [[-.17, -.36, -.12, 1], [.17, .06, .16, 0]]];
/* punto del mundo a coordenadas del cuerpo (inn) */
function aCuerpo(e, v) { const s = Math.sin(e.yaw), c = Math.cos(e.yaw), x = v.x - e.x, z = v.z - e.z, k = 1 / (KS * e.g.scale.y); return v.set((x * c - z * s) * k, (v.y - e.y) * k, (x * s + z * c) * k); }
/* palmas a las varas. Se guarda cuánto quedó de separación, para medirlo */
function manCamilla(e, dt, nR, nL, qR, qL) {
  const q = e.en, C = e.cam; if (!q || !C || !q.cam) return 0; manActo(e, nR, nL); const cu = q.cu > .5 && !(q.k > 0); let fa = -9;
  for (let i = 0; i < 2; i++) {
    const sg = i ? 1 : -1, P = i ? nL : nR, h = i ? qL : qR, f = _cav[1], N = _cav[2], a = q.eje(_cav[3]);
    if (cu) { /* sobre el herido: un brazo cruzado por encima, la otra mano sosteniéndolo */ P.set(-sg * C.sd * .1 + C.sd * .02, .3 + (i ? .03 : 0), C.de * .16 + sg * C.sd * -.15).applyQuaternion(q.G.quaternion).add(q.G.position); aCuerpo(e, P); f.set(-sg * .55, -.15, .8); N.set(0, -1, .15); manoHacia(h, f, N, i); DED.R = DED.L = .3; continue; }
    const o = C.u > 0 && C.ma === i ? Math.sin(C.u * PI) : 0; P.set(sg * (CAMI.sep + .014 + o * .05), -.004 - o * .035, C.de * (CAMI.M + C.co[i])).applyQuaternion(q.G.quaternion).add(q.G.position); aCuerpo(e, P); /* puño cerrado alrededor de la vara: dedos para abajo, palma hacia adentro */ f.set(-sg * .12, -1, 0).addScaledVector(a, a.y); N.set(-sg, -.12, 0); manoHacia(h, f, N, i); DED[i ? 'L' : 'R'] = lerp(1, .15, o); { /* cuánto le falta al brazo para llegar */ const l = e.g.H.L[i ? 'L' : 'R']; f.copy(PALM3[i ? 'L' : 'R']).applyQuaternion(h).negate().add(P).sub(N.copy(l.cl).add(l.s).applyQuaternion(GQ.ch).add(_V.c)); fa = Math.max(fa, f.length() - l.lA - l.lB + .014); }
  }
  /* si no llega, de pie sube la vara; al agacharse, bajan más las rodillas */ if (fa > -8) { const g = Math.min(dt, .1), a = q.ks > .5 ? 'al' : 'hb'; C[a] = cl(C[a] + (fa > 0 ? fa * Math.min(1, g * 26) : -Math.min(-fa, g * .05)), 0, .16); C[a === 'al' ? 'hb' : 'al'] *= Math.exp(-g * 3); }
  return q.cu > .02 && q.cu <= .5 || q.libre ? 0 : 3;
}
/* tronco y cabeza de cada camillero */
const camS = (e) => e.cam && e.en && e.en.cam ? 1 - e.en.ks : 0;
function camLean(t, e) { const C = e.cam, q = e.en; if (!C || !q || !q.cam) return .06; if (q.cu > 0) return lerp(.45, 1.12, tramo(q.cu, .55, 1)) + Math.sin(t * 5.4) * .012; const s = camS(e), a = q.ap, an = e.mvS || 0; return lerp(lerp(.035, C.de > 0 ? .4 : .5, a * (.55 + .45 * an)), C.de > 0 ? .3 : .78, s) + Math.sin(t * lerp(1.5, 4.4, a)) * lerp(.008, .016, a); }
function camHx(t, e) { const C = e.cam, q = e.en; if (!C || !q || !q.cam) return .08; if (q.cu > 0) return lerp(.3, .75, q.cu); const s = camS(e); return lerp(.04, -.16 + .1 * Math.sin(t * 1.9 + C.de), q.ap) + C.mw * (C.de < 0 ? .5 : .22) + s * .35 + (e.sob || 0) * .3; }
function camHy(t, e) { const C = e.cam, q = e.en; if (!C || !q || !q.cam) return 0; return C.de > 0 ? C.mw * C.ms * 1.15 : Math.sin(t * .31 + 2) * .16 * (1 - q.ap) * (1 - C.mw) + q.ap * Math.sin(t * 1.27) * .3; }
{ const p0 = asiPLA; asiPLA = function (e, esR) { if (esR === 'camilla') return e.cam ? e.cam.P : PLA.pie; return p0(e, esR); }; }
function camPies(e, q, t) { const C = e.cam, P = C.P, s = camS(e), u = q.cu > 0 ? tramo(q.cu, .55, 1) : 0, b = q.cu > 0 ? 1 - u : s; for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) P[i][j] = lerp(lerp(CAM_PIE[0][i][j], CAM_PIE[1][i][j], b), CAM_PIE[2][i][j], u); P[2] = lerp(lerp(.905 - .1 * q.ap, C.de > 0 ? .43 : .5, s), .42, u); if (q.cu > 0 && u < 1) P[2] = lerp(.68, .42, u); P[2] -= C.hb; P[4] = C.pe * .03 * (1 - s); P[5] = -(C.de > 0 ? .1 : .27) * s * (1 - u) - .1 * u; }
/* el posar que pide pasoEnt se guarda; lo hace camPaso cuando los tres ya están en su lugar */
{ const p0 = posar; posar = function (e, dt) { const q = e.en; if (q && q.G && !q.ya && !q.fijo && !e.muerto && !e.toma) { e.camT = (e.camT || 0) + dt; q.pide = 1; return; } p0(e, dt); }; }
/* los dos con el mismo ciclo de paso: si cada uno llevara el suyo, el cruce se perdería a los diez metros */
{ const p0 = andarDe; andarDe = function (e, v, base, atras) { return e.cam && e.en && e.en.G ? MV.paso : p0(e, v, base, atras); }; }
function camilleros(uni, x, z, yaw, o) {
  o = Object.assign({ arma: 'fusil' }, o); const s = Math.sin(yaw), c = Math.cos(yaw), L = CAMI.L, A = soldado(uni, x + s * L, z + c * L, { yaw, arma: o.arma }), B = soldado(uni, x - s * L, z - c * L, { yaw, arma: o.arma }), W = soldado(o.her || uni.split('_')[0], x, z, { yaw, arma: null }), G = new T.Group(), g = modeloL('f_camilla');
  g.rotation.set(0, HP, .101); g.position.y = -.212; G.add(g); G.rotation.order = 'YXZ'; W.g.rotation.order = 'YXZ'; /* el modelo viene torcido de fábrica: acá queda a nivel, con las varas en y = 0 */
  const q = { A, B, W, g: G, G, cam: 1, k: o.piso ? 0 : 1, ks: 1, sube: o.piso ? 0 : 1, fn: null, via: 0, x, z, yaw, ap: 0, ur: 0, tA: 0, cu: 0, cuT: -99, v: 0, md: yaw, gi: 0, om: 0, est: 'espera', s: (A.id || 0) * 7919 % 2147483646 + 77, yF: undefined, ro: 0, modo: null, libre: 0, gF: 0, gB: 0, atT: 0, atN: 0, ju: 0 };
  q.eje = (v) => v.set(0, 0, 1).applyQuaternion(q.G.quaternion);
  const toma = () => { for (const e of [A, B]) { ponActo(e, 'camilla', { mudo: 1 }); e.en = q; e.cam = { de: e === A ? 1 : -1, sd: e === A ? 1 : -1, P: [[0, 0, 0, 0], [0, 0, 0, 0], .9, 0, 0, 0], al: 0, hb: 0, mw: 0, ms: 1, mt: 3 + repAzar(q) * 7, mq: 0, ma: 0, u: 0, ut: 5 + repAzar(q) * 8, co: [0, 0], pe: 0, px: e.x, pz: e.z }; e.manT = manCamilla; e.codo = CAM_CODO; } };
  q.suelta = () => { for (const e of [A, B]) { if (e.en !== q) continue; e.en = null; e.cam = null; e.manT = null; e.codo = null; e.ag = 0; e.vf = e.vl = 0; if (!e.muerto) { quitaActo(e); e.dx = undefined; e.ruta = null; e.vMax = 0; } } q.libre = 1; };
  toma(); ponActo(W, 'herido'); quitarKit(W); W.en = q; MUN.g.add(G);
  q.ir = (x_, z_, fn) => { if (q.libre) q.alza(); q.via = 1; q.fn = fn; A.dx = undefined; irA(A, x_, z_); q.des = [x_, z_]; };
  q.apoya = (fn) => { q.via = 0; q.fn = fn; q.sol = 1; }; q.alza = () => { if (A.muerto || B.muerto || !(q.k <= 0)) return; if (q.libre) { q.libre = 0; toma(); q.vu = 1; } q.fijo = 0; q.sol = 0; q.sube = 1; };
  camPone(q, .02); MUN.anim.push((t, dt) => camPaso(q, t, dt)); return q;
}
/* decide, mueve, coloca y posa */
function camPaso(q, t, dt) {
  const { A, B, W, G } = q; if (W.fuera) { G.visible = false; if (!q.libre) q.suelta(); return; } if (q.fijo && q.libre) return; if (!(dt > 0)) { q.pide = 0; return; } dt = Math.min(dt, .1);
  if (!q.libre) {
    if (A.muerto || B.muerto || A.fuera || B.fuera) { q.sol = 1; q.via = 0; q.cu = 0; }
    /* apuro: entra enseguida y tarda en irse */ const s = Math.max(A.sup, B.sup, W.sup || 0); if (s > .35) { q.ur = 1; q.tA = 0; } else if (s < .1 && (q.tA += dt) > 3) q.ur = 0; const u = q.modo ? (q.modo === 'apurado' ? 1 : 0) : q.ur; q.ap += cl(u - q.ap, -dt * .7, dt * 2.2);
    /* cubrir */ if (!q.sol && q.est !== 'cubre' && s > CAMI.cubre && t - q.cuT > CAMI.cada && q.modo !== 'tranquilo') { q.est = 'cubre'; q.cuI = t; } if (q.est === 'cubre' && (q.sol || t - q.cuI > 1.6 && s < CAMI.afloja || t - q.cuI > CAMI.topeCubre)) { q.est = 'espera'; q.cuT = t; }
    const ba = q.est === 'cubre', llega = q.vu > 0; if (ba && q.k <= 0) q.cu = Math.min(1, q.cu + dt / 1.05); else if (!ba && q.cu > 0) q.cu = Math.max(0, q.cu - dt / 1.1); if (llega) q.vu = Math.max(0, q.vu - dt / 1.2);
    const obj = q.sol || ba || q.cu > 0 || llega ? 0 : q.sube, vk = A.muerto || B.muerto ? 2.4 : lerp(.72, 1.35, q.ap), quieto = q.v < .12 && Math.abs(q.om) < .1; if (obj > q.k || quieto || A.muerto || B.muerto) q.k = cl(q.k + cl(obj - q.k, -dt * vk, dt * vk), 0, 1);
    camMueve(q, t, dt, obj); camPone(q, dt); if (q.sol && q.k <= 0 && !(q.cu > 0)) { q.suelta(); q.sube = 0; q.fijo = 1; const f = q.fn; q.fn = null; if (f) f(q); }
  } else camPone(q, dt);
  if (q.pide) { q.pide = 0; q.ya = 1; for (const e of [A, B, W]) if (e.camT > 0 && !e.muerto) { posar(e, Math.min(e.camT, .2)); e.camT = 0; } q.ya = 0; }
}
function camMueve(q, t, dt, obj) {
  const { A, B } = q, L = CAMI.L, anda = q.k >= 1 && obj && q.via && !A.toma && !B.toma; let v = 0, om = 0, dif = 0;
  if (anda) {
    const R_ = A.ruta; if (!R_ || A.ri >= R_.length) { q.via = 0; q.sol = 1; A.ruta = null; }
    else { const w = R_[A.ri], dx = w[0] - A.x, dz = w[1] - A.z, d = hyp(dx, dz), ul = A.ri === R_.length - 1; if (d < (ul ? .28 : .8)) A.ri++; dif = angD(q.yaw, Math.atan2(dx, dz)); /* lo que quedó atrás: primero dan la vuelta en el lugar, no caminan contra la camilla */ if (Math.abs(dif) > 1.3) q.gi = 1; if (Math.abs(dif) < .45) q.gi = 0; if (q.gi) om = sgn(dif) * lerp(.62, .95, q.ap); else { v = lerp(CAMI.v[0], CAMI.v[1], q.ap) * (1 - .3 * Math.min(1, Math.abs(dif))); if (ul) v = Math.min(v, Math.sqrt(2 * lerp(.8, 1.6, q.ap) * Math.max(.02, d - .2))); }
      if (JUG.st === 'pie' && q.ju < 3) { const jx = JUG.x - A.x, jz = JUG.z - A.z; if (hyp(jx, jz) < .95 && jx * dx + jz * dz > 0) { v = om = 0; q.ju += dt; } else q.ju = Math.max(0, q.ju - dt * .3); } }
  }
  q.v += cl(v - q.v, -dt * (v ? 1.6 : 2.6), dt * lerp(1.1, 2.2, q.ap)); q.om += cl(om - q.om, -dt * 1.6, dt * 1.6); let cx = q.x, cz = q.z;
  if (Math.abs(q.om) > .01) q.yaw += q.om * dt;
  if (q.v > .01) {
    if (anda) q.md = q.yaw + cl(angD(q.yaw, q.md) + cl(dif - angD(q.yaw, q.md), -dt * 1.7, dt * 1.7), -.75, .75); let ax = cx + Math.sin(q.yaw) * L, az = cz + Math.cos(q.yaw) * L; const bx = cx - Math.sin(q.yaw) * L, bz = cz - Math.cos(q.yaw) * L, ox = ax, oz = az; _cp.x = ax + Math.sin(q.md) * q.v * dt; _cp.z = az + Math.cos(q.md) * q.v * dt; _cp.y = A.y; empuja(_cp, .33, 1.6); ax = _cp.x; az = _cp.z;
    if (hyp(ax - ox, az - oz) < q.v * dt * .3) { if ((q.atT += dt) > .8) { q.atT = 0; if (++q.atN > 4) A.ruta = null; else if (q.des) { A.x = ax; A.z = az; A.dx = undefined; irA(A, q.des[0], q.des[1]); } } } else q.atT = 0;
    q.yaw = Math.atan2(ax - bx, az - bz); cx = ax - Math.sin(q.yaw) * L; cz = az - Math.cos(q.yaw) * L;
  } else q.md = q.yaw;
  q.x = cx; q.z = cz; const r = q.cu * q.cu * (3 - 2 * q.cu);
  for (const e of [A, B]) {
    if (e.muerto || e.en !== q) continue; const C = e.cam; let th = C.de > 0 ? 0 : PI, D = L, yw = q.yaw; if (r > 0) { /* al costado: el de adelante por la izquierda, el de atrás por la derecha */ th += r * 1.15; D = lerp(L, .7, r); yw = q.yaw + (C.de > 0 ? -1 : 1) * HP * r; } else if (C.de > 0) yw = q.yaw + cl(angD(q.yaw, q.md), -.4, .4) * .8; let X = cx + Math.sin(q.yaw + th) * D, Z = cz + Math.cos(q.yaw + th) * D; if (q.vu > 0) { /* vuelven a tomarla */ const k = 1 - q.vu, m = k * k * (3 - 2 * k); X = lerp(C.px, X, m); Z = lerp(C.pz, Z, m); yw = e.yaw + angD(e.yaw, yw) * Math.min(1, dt * 4); }
    const vx = (X - e.x) / dt, vz = (Z - e.z) / dt; e.x = X; e.z = Z; e.yaw = yw; const s = Math.sin(yw), c = Math.cos(yw), k = Math.min(1, dt * 12); e.vf += (vx * s + vz * c - e.vf) * k; e.vl += (vx * c - vz * s - e.vl) * k; if (hyp(e.vf, e.vl) < .03) e.vf = e.vl = 0; const y = suelo(X, Z, e.y); e.y += (y - e.y) * Math.min(1, dt * 12); if (e.muerto) continue; e.ag = q.k >= 1 ? .4 * q.ap : 0; e.g.position.set(e.x, e.y, e.z); e.g.rotation.y = yw; if (e.som) e.som.position.set(e.x, e.y + .025, e.z);
    camVida(e, q, t, dt);
  }
  /* paso cruzado */ if (!A.muerto && !B.muerto) { let f = (A.fase + .5 - B.fase) % 1; f = f > .5 ? f - 1 : f < -.5 ? f + 1 : f; const m = hyp(A.vf, A.vl); B.fase = (B.fase + (m < .12 ? f : cl(f, -dt * .12, dt * .12)) + 1) % 1; }
}
const _cp = { x: 0, y: 0, z: 0 };
/* miradas al herido, cambio de puño y de pierna mientras esperan */
function camVida(e, q, t, dt) {
  const C = e.cam, tr = q.k >= 1 && !(q.cu > 0); C.mt -= dt; if (C.mt <= 0) { if (C.mq) { C.mq = 0; C.mt = lerp(6, 3.5, q.ap) + repAzar(q) * 8; } else if (tr) { C.mq = 1; C.ms = repAzar(q) < .5 ? -1 : 1; C.mt = lerp(1.1, .45, q.ap) + repAzar(q) * .9; } else C.mt = 1; } C.mw += (C.mq - C.mw) * (1 - Math.exp(-dt * 6));
  if (C.u > 0) { C.u += dt / .95; if (C.u >= 1) { C.u = 0; C.ut = 5 + repAzar(q) * 9; } const k = tramo(C.u, .3, .7); if (C.u > 0) C.co[C.ma] = lerp(C.c0, C.c1, k); } else if (tr && q.v < .05 && !q.via && (C.ut -= dt) <= 0) { C.ma = repAzar(q) < .5 ? 0 : 1; C.c0 = C.co[C.ma]; C.c1 = (repAzar(q) - .5) * .05; C.u = .001; }
  const p = q.v < .05 && q.k >= 1 ? Math.sin(t * .43 + C.de * 1.3) + .5 * Math.sin(t * .19 + C.de) : 0; C.pe += (p - C.pe) * (1 - Math.exp(-dt * 1.6)); camPies(e, q, t);
}
/* la camilla: cada punta a la altura de quien la lleva, así en la cuesta cabecea con el terreno */
function camPone(q, dt) {
  if (q.fijo) return; const { A, B, W, G } = q, s = Math.sin(q.yaw), c = Math.cos(q.yaw), M = CAMI.M, y0 = q.yF === undefined ? A.y : q.gF; q.ks = q.k * q.k * (3 - 2 * q.k); const gF = suelo(q.x + s * M, q.z + c * M, y0 + .1), gB = suelo(q.x - s * M, q.z - c * M, (q.yF === undefined ? B.y : q.gB) + .1), kg = q.yF === undefined ? 1 : Math.min(1, dt * 12); q.yF = 1; q.gF += (gF - q.gF) * kg; q.gB += (gB - q.gB) * kg;
  const an = tramo(q.v, .15, .9), H_ = lerp(CAMI.alto[0], CAMI.alto[1], q.ap), am = an * lerp(.011, .024, q.ap) * q.ks, fA = A.fase * 4 * PI, h = lerp(CAMI.piso, H_, q.ks), kA = A.cam ? A.cam.al * KS * q.ks : 0, kB = B.cam ? B.cam.al * KS * q.ks : 0, yF = q.gF + h + kA + Math.sin(fA + 1) * am, yB = q.gB + h + kB + Math.sin(fA + 1.9) * am, t = RELOJ, ro = (Math.sin(A.fase * 2 * PI) * lerp(.012, .035, q.ap) + q.ap * (.03 * Math.sin(t * 1.7) + .02 * Math.sin(t * 4.3 + 1))) * an * q.ks; q.ro += (ro - q.ro) * Math.min(1, dt * 12);
  G.position.set(q.x, (yF + yB) / 2, q.z); G.rotation.set(-Math.asin(cl((yF - yB) / (2 * M), -.7, .7)), q.yaw, q.ro); const sa = q.sac = q.ap * an * q.ks;
  if (W.act) { W.act.sac = Math.max(q.ap * q.ks, q.cu); W.act.sa2 = sa; } /* la espalda sobre la lona, y se corre apenas con la sacudida */ const o = _cav[0].set(Math.sin(fA * .5 + .4) * .008 * sa, CAMI.lona + Math.max(0, Math.sin(fA + 2)) * .012 * sa, .05).applyQuaternion(_caq[0].setFromEuler(G.rotation)).add(G.position); W.x = o.x; W.y = o.y; W.z = o.z; W.yaw = q.yaw; W.g.position.copy(o); W.g.rotation.copy(G.rotation); if (W.som) W.som.position.set(W.x, (q.gF + q.gB) / 2 + .02, W.z);
}
