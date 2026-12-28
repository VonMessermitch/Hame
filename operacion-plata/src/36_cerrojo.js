/* FUSILES DE CERROJO en primera persona · el gesto sale de un video (36_cerrojo_datos.js); la mecánica, de cada arma real.
   Mannlicher M95: tiro recto (la manija NO se levanta), peine de cinco que entra entero con las balas y cae por abajo al recamarar la última.
   Mauser: levantar, tirar, empujar, bajar; el peine se apoya en la guía, el pulgar baja las cinco balas y la chapita se tira.
   Con el último tiro el cerrojo queda abierto y la recarga sigue desde ahí. */
'use strict';
const CERR = {
  m95: { modelo: 'mannlicher', n: 'Fusil Mannlicher M95', vel: 1.25, rec: 3.1, c: .086, giro: 0, abre: .5, vaina: .5,
    tiro: [[.16, .4, 'ir', 'emp', 'cerr'], [.42, .66, 'tira', 'cerr', 'cerr'], [.74, .88, 'empuja', 'cerr', 'cerr'], [.9, 1.14, 'vuelve', 'cerr', 'emp']],
    rec_: [[0, .22, 'ir', 'emp', 'cerr'], [.24, .46, 'tira', 'cerr', 'cerr'], [.52, .74, 'saco', 'cerr', 'saco'], [.86, 1.26, 'trae', 'saco', 'peine'], [1.27, 1.5, 'asienta', 'peine', 'peineB'], [1.5, 1.72, 'pulgar', 'peineB', 'pulg'], [1.78, 2.02, 'aprieta', 'pulg', 'pulgB'], [2.08, 2.42, 'ir3', 'pulgB', 'cerr'], [2.48, 2.66, 'cierra', 'cerr', 'cerr'], [2.7, 2.98, 'suelta', 'cerr', 'emp']],
    z: { tiro: [1, 2], rec: [1, 8] }, son: { tiro: [[.4, 'fz_manija', .3], [.5, 'fz_abre', .75], [.78, 'fz_empuja', .5], [.85, 'fz_cierra', .8]], rec: [[.2, 'fz_manija', .3], [.32, 'fz_abre2', .7], [1.24, 'fz_peine', .7], [1.92, 'fz_aprieta', .85], [2.54, 'fz_cierra2', .85]] } },
  mauser: { modelo: 'fusil', n: 'Fusil Mauser', vel: 1.45, rec: 3.6, c: .085, giro: 1.32, abre: .62, vaina: .52,
    tiro: [[.16, .4, 'ir', 'emp', 'cerr'], [.4, .55, 'gira', 'cerr', 'alza'], [.56, .8, 'tira', 'alza', 'alza'], [.88, 1.02, 'empuja', 'alza', 'alza'], [1.03, 1.13, 'baja', 'alza', 'cerr'], [1.14, 1.36, 'vuelve', 'cerr', 'emp']],
    rec_: [[0, .22, 'ir', 'emp', 'cerr'], [.22, .36, 'gira', 'cerr', 'alza'], [.37, .58, 'tira', 'alza', 'alza'], [.64, .86, 'saco', 'alza', 'saco'], [.96, 1.36, 'trae', 'saco', 'peine'], [1.37, 1.6, 'asienta', 'peine', 'peineB'], [1.6, 1.82, 'pulgar', 'peineB', 'pulg'], [1.88, 2.12, 'aprieta', 'pulg', 'pulgB'], [2.16, 2.42, 'saca', 'pulgB', 'tirar'], [2.46, 2.78, 'ir3', 'tirar', 'alza'], [2.82, 2.99, 'cierra', 'alza', 'alza'], [3, 3.12, 'baja', 'alza', 'cerr'], [3.16, 3.44, 'suelta', 'cerr', 'emp']],
    z: { tiro: [2, 3], rec: [2, 10] }, g: { tiro: [1, 4], rec: [1, 11] }, son: { tiro: [[.42, 'fz_manija', .5], [.62, 'fz_abre', .75], [.9, 'fz_empuja', .5], [1.0, 'fz_cierra', .8], [1.06, 'fz_baja', .4]], rec: [[.24, 'fz_manija', .5], [.42, 'fz_abre2', .7], [1.36, 'fz_peine', .7], [2.0, 'fz_aprieta', .85], [2.86, 'fz_cierra2', .85], [3.03, 'fz_baja', .5]] } }
};
/* agarres propios: la bola de la manija dentro del puño, el peine entre pulgar y dedos, el pulgar que empuja */
const AGC = {
  m95: { cerr: { c: [.062, .05, -.112], F: [-.35, .1, -.93], N: [-.62, -.76, .12], eje: [.95, -.25, 0], r: .012, pul: [.02, .072, -.13] },
    peine: { c: [.034, 0.122, -.146], F: [-.8, .28, -.52], N: [-.42, -.3, -.86], eje: [0, 1, 0], r: .015, max: .62, pul: [.013, 0.130, -.142] }, pulg: { c: [.034, .108, -.138], F: [-.88, .12, -.46], N: [-.2, -.9, -.38], eje: [.3, 0, 1], r: .017, pul: [.0, .066, -.165] } },
  mauser: { cerr: { c: [.072, .04, -.136], F: [-.3, .15, -.94], N: [-.55, -.82, .1], eje: [1, 0, 0], r: .012, pul: [.03, .062, -.15] }, alza: { c: [.02, .11, -.136], F: [-.25, .12, -.96], N: [-.96, -.1, .25], eje: [.25, .96, 0], r: .012, pul: [-.005, .125, -.12] },
    peine: { c: [.034, 0.102, -.146], F: [-.8, .28, -.52], N: [-.42, -.3, -.86], eje: [0, 1, 0], r: .015, max: .62, pul: [.013, 0.110, -.142] }, pulg: { c: [.034, .088, -.138], F: [-.88, .12, -.46], N: [-.2, -.9, -.38], eje: [.3, 0, 1], r: .017, pul: [.0, .046, -.165] } }
};
/* postura de trabajo: el fusil baja del hombro, se cruza y muestra la recámara. Encima va la sacudida capturada */
const TRABAJO = { tiro: [-.035, .03, -.03, .1, .16, .1], rec: [-.055, .055, -.03, .16, .24, .16] };
const BAJA_P = .056, curvaF = (n, k, j) => { const L = CAPF[n][j], f = cl(k, 0, 1) * (L.length - 1), i = Math.min(L.length - 2, f | 0); return lerp(L[i], L[i + 1], f - i); };
const mecF = (n, k, j) => { const L = CAPF[n], f = cl(k, 0, 1) * (L.length - 1), i = Math.min(L.length - 2, f | 0); return lerp(L[i][j], L[i + 1][j], f - i); };
const CE = { k: 'm95', abierto: 0, uT: 0, uR: 0, cae: null, out: [0, 0, 0, 0, 0, 0], d: [0, 0, 0] };
/* cartucho torneado: culote, vaina, hombro, cuello y bala */
function cartucho(bala, L, r) {
  const P = [[0, 0], [r * 1.02, 0], [r * 1.02, .0016], [r * .86, .0022], [r * .86, .0034], [r * .98, .0042], [r * .92, L * .53], [r * .64, L * .61], [r * .63, L * .7]].concat(bala ? [[r * .56, L * .7], [r * .56, L * .8], [r * .47, L * .89], [r * .28, L * .96], [0, L]] : [[r * .52, L * .7], [r * .5, L * .5]]), g = new T.LatheGeometry(P.map((p) => new T.Vector2(p[0], p[1])), 14).toNonIndexed(), C = [], q = g.attributes.position; for (let i = 0; i < q.count; i += 3) { const b = Math.max(q.getY(i), q.getY(i + 1), q.getY(i + 2)) > L * .705; for (let j = 0; j < 3; j++) b ? C.push(.72, .4, .25) : C.push(.86, .66, .3); } g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.deleteAttribute('uv'); g.rotateX(-HP); /* bala a -z, culote en 0 */ return g;
}
function juntaC(L) { let n = 0; for (const g of L) n += g.attributes.position.count; const o = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const A = new Float32Array(n * 3); let v = 0; for (const g of L) { A.set(g.attributes[k].array, v); v += g.attributes[k].array.length; } o.setAttribute(k, new T.BufferAttribute(A, 3)); } return o; }
function chapa(L) { return juntaC(L.map(([x, y, z, w, h, d]) => { const g = new T.BoxGeometry(w, h, d).toNonIndexed(), n = g.attributes.position.count; g.translate(x, y, z); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 3).fill(.42), 3)); g.deleteAttribute('uv'); return g; })); }
{ const f0 = hacerFP; hacerFP = function () {
  f0(); const mt = (o) => { const m = new T.MeshStandardMaterial(Object.assign({ vertexColors: true, metalness: .85, roughness: .34, envMapIntensity: 1 }, o)); FP.mats.push(m); return m; }, lat = mt({ side: T.DoubleSide }), ace = mt({ roughness: .42 });
  const A5 = (dy) => juntaC([0, 1, 2, 3, 4].map((i) => cartucho(1, .076, .0062).translate((i % 2 - .5) * .0015, -.0262 + i * .0131 + dy, .03)));
  /* juego de cada fusil: balas del peine, chapa, bala de arriba, mano */
  FP.C = {}; for (const k in CERR) {
    const D = CERR[k], M = D.M = k === 'm95' ? FP.M.fusil : modeloFP(D.modelo), G = AGC[k], F = D.F = Object.assign({}, FUEGO.fusil), a = F.aR = Object.assign({}, FUEGO.fusil.aR); if (k === 'mauser') { /* medido en su malla: el guion del Mauser es más bajo y el caño está 11 mm debajo del del Mannlicher */ F.mira = [0, -.0695, -.42]; F.boca = [0, .035, -1.04]; } if (k !== 'm95') { M.add(FP.hojaM = FP.hoja.clone()); FP.hojaM.position.set(0, .012, -.955); }
    for (const n in G) a[n] = agarre(FP.R, G[n]); a.peineB = a.peine; a.pulgB = a.pulg; a.tirar = a.peine;
    const g = D.pe = new T.Group(); g.balas = new T.Mesh(A5(0), lat); g.chapa = new T.Mesh(k === 'm95' ? chapa([[0, 0, .031, .0135, .066, .0014], [-.0072, 0, .018, .0012, .062, .028], [.0072, 0, .018, .0012, .062, .028], [0, -.034, .018, .0135, .0012, .028]]) : chapa([[0, 0, .031, .0125, .07, .0014], [-.0062, 0, .0285, .0012, .07, .006], [.0062, 0, .0285, .0012, .07, .006]]), ace); g.add(g.balas, g.chapa); g.visible = false;
    const t = D.tope = new T.Mesh(cartucho(1, .076, .0062), lat); t.visible = false; M.add(t);
    if (k === 'm95') { /* la malla trae el cajón macizo: ventana de carga, cuerpo del cerrojo y tapa que corre con él */
      const arco = (r, z0, z1, a, mat) => { const c = new T.CylinderGeometry(r, r, z1 - z0, 14, 1, true, PI - a / 2 - .12, a); c.rotateX(HP); c.translate(0, .0445, (z0 + z1) / 2); return new T.Mesh(c, mat); }, neg = new T.MeshStandardMaterial({ color: 0x0b0b0c, roughness: .95, metalness: .1, side: T.DoubleSide }), gris = new T.MeshStandardMaterial({ color: 0x4a4c50, roughness: .3, metalness: .9, side: T.DoubleSide, envMapIntensity: 1.2 }); FP.mats.push(gris); D.vent = arco(.0215, -.232, -.148, 1.2, neg); D.tapa = arco(.0218, -.083, 0, 1.25, gris); D.tapa.position.z = -.15; D.cuerpo = new T.Mesh(new T.CylinderGeometry(.0098, .0098, .13, 16).rotateX(HP).translate(0, .0475, -.165), gris); M.add(D.vent, D.tapa); M.p.cerrojo.add(D.cuerpo); t.position.set(0, .0625, -.15); }
    else t.position.set(0, .034, -.142);
    for (const n in M.p) { const q = M.p[n]; if (q.isObject3D && !q.o) q.o = q.position.clone(); }
  }
  /* la chapa que cae y la vaina larga, torneadas */ CE.cae = new T.Mesh(CERR.m95.pe.chapa.geometry, ace); CE.cae.visible = false; CE.cae.t = 0; CE.cae.v = V3(); CE.cae.frustumCulled = false; ESC.add(CE.cae);
  const gv = cartucho(0, .076, .0062).rotateX(HP).translate(0, -.026, 0); for (const q of FP.va) if (q.tipo === 'l') { q.geometry = gv; q.material = lat; q.scale.set(1, 1, 1); }
  FP.M.fusil_mauser = CERR.mauser.M; tipoFusil();
}; }
/* qué fusil lleva el jugador: los argentinos, Mannlicher; los demás, Mauser */
function tipoFusil(k) { k = CE.k = k || (!JUG.fac || esArg(JUG.fac) ? 'm95' : 'mauser'); const D = CERR[k], A = ARMAS.fusil; A.n = D.n; A.vel = D.vel; A.rec = D.rec; if (!D.M) return; FP.M.fusil = D.M; Object.assign(FUEGO.fusil, { aR: D.F.aR, mira: D.F.mira, boca: D.F.boca, enC: null }); CE.abierto = 0; if (FP.k === 'fusil') ponerArma('fusil'); }
{ const p0 = ponerArma; ponerArma = function (k) { const antes = FP.k; p0(k); if (k === 'fusil') { const D = CERR[CE.k]; FP.arm.add(D.pe); D.pe.visible = false; alFrente(FP.arm); if (antes && antes !== 'fusil' && antes !== 'granada' && JUG.st === 'pie') SON.ui('fz_toma', .4); } }; }
function caeChapa(x, y, z, vx, vy, k) { const q = CE.cae, M = FP.arm.matrixWorld; FP.arm.updateMatrixWorld(true); q.geometry = CERR[k].pe.chapa.geometry; q.position.set(x, y, z).applyMatrix4(M); q.quaternion.setFromRotationMatrix(M); q.v.set(vx, vy, .1).transformDirection(M).multiplyScalar(hyp(vx, vy)); q.t = 1.4; q.son = 0; q.visible = true; }
/* k: recarga 0..1 · tk: ciclo del tiro 0..1 */
MANEJO.fusil = function (k, tk) {
  const D = CERR[CE.k], A = FP.F.aR, p = FP.p, B = p.cerrojo, pe = D.pe, rec = k > 0, n = rec ? 'rec' : 'tiro', S = rec ? D.rec_ : D.tiro, t = rec ? k * D.rec : tk * D.vel, on = rec || tk > 0, bal = JUG.bal.fusil || 0, res = JUG.res.fusil || 0, ult = !rec && !bal && res > 0; let z = 0, g = 0, i = -1, s = 0;
  /* tramo en que está la mano */ if (on) for (let q = 0; q < S.length; q++) if (t >= S[q][0]) i = q; if (ult && i >= D.z.tiro[1]) i = D.z.tiro[1] - 1;
  const h = i >= 0 ? S[i] : null, u = h ? cl((t - h[0]) / (h[1] - h[0]), 0, 1) : 0; if (h) s = curvaF(h[2], u, 0);
  /* cerrojo: atrás en un tramo, adelante en otro; giro solo con el cerrojo cerrado */
  if (on) { const [za, zc] = D.z[n]; z = i < za ? 0 : i === za ? s : i < zc ? 1 : i === zc ? 1 - s : 0; if (D.g) { const [ga, gc] = D.g[n]; g = i < ga ? 0 : i === ga ? s : i < gc ? 1 : i === gc ? 1 - s : 0; } } z *= D.c;
  if (B) { B.position.z = B.o.z + z; B.rotation.z = g * D.giro; if (D.tapa) D.tapa.scale.z = Math.max(.04, 1 - z / .083); }
  /* mano derecha */ const iA = rec ? S.findIndex((q) => q[2] === 'aprieta') : 99, met = !rec ? 0 : i > iA ? 1 : i === iA ? s : 0;
  if (!h) mano(FP.R, FP.arm, A.emp); else {
    const of = (m, o) => { o[0] = o[1] = o[2] = 0; if (m === 'cerr' || m === 'alza') o[2] = z; else if (m === 'peine') o[1] = .03; else if (m === 'pulg') o[1] = .052; else if (m === 'pulgB') o[1] = 0; else if (m === 'tirar') { o[0] = .13; o[1] = -.03; o[2] = .1; } return o; }, a = of(h[3], _oA), b = of(h[4], _oB), d = CE.d; if (h[2] === 'aprieta') { a[1] = .052; b[1] = 0; }
    const w = h[3] === h[4] ? 0 : curvaF(h[2], u, 1) * .09; for (let q = 0; q < 3; q++) d[q] = lerp(a[q], b[q], s); d[0] += w * .5; d[1] += w * .85; if (h[2] === 'gira' || h[2] === 'baja') { const e = Math.sin(s * HP * 2) * .018; d[0] += e; d[1] += e; } mano(FP.R, FP.arm, A[h[3]], A[h[4]], s, d);
  }
  mano(FP.L, FP.arm, FP.F.aL.sop);
  /* peine y balas */ if (rec) {
    const L = (m) => S.findIndex((q) => q[2] === m), t0 = S[L('saco')][1], tr = S[L('trae')], as = S[L('asienta')], sa = L('saca'), y0 = D.tope.position.y, yB = y0 + .036, v = curvaF('trae', (t - tr[0]) / (tr[1] - tr[0]), 0), ar = curvaF('trae', (t - tr[0]) / (tr[1] - tr[0]), 1) * .09, b = t < as[0] ? 0 : curvaF('asienta', (t - as[0]) / (as[1] - as[0]), 0);
    if (D.g) { const n = Math.max(1, Math.min(5 - bal, res)), G = pe.balas.geometry; G.setDrawRange(0, n * G.attributes.position.count / 5); } /* se cargan las que faltan */ pe.visible = t > t0 && (D.g ? i < sa || i === sa && u < .55 : met < .98); pe.position.set(lerp(.16, 0, v) + ar * .5, lerp(-.3, yB + .03, v) + ar * .85 - .03 * b, lerp(.05, -.172, v)); pe.rotation.set(.5 * (1 - v), -.9 * (1 - tramo(v, .4, 1)), -.5 * (1 - v)); pe.balas.visible = met < .97; pe.balas.position.y = D.g ? -.062 * met : 0; pe.chapa.position.set(0, 0, 0); if (!D.g) pe.position.y -= .066 * met; else if (i === sa) { pe.position.x += .13 * s; pe.position.y += .05 * Math.sin(s * 3) - .03 * s; pe.position.z += .1 * s; pe.rotation.z = -1.4 * s; if (u >= .55 && !CE.tiro_) { CE.tiro_ = 1; caeChapa(.09, .12, -.1, 1.1, .7, CE.k); } }
  } else { pe.visible = false; CE.tiro_ = 0; }
  /* Mannlicher a medio cargar: la chapa con lo que quedaba salta antes de meter la nueva */ if (rec && CE.k === 'm95' && bal > 0 && z > .06 && !CE.par) { CE.par = 1; caeChapa(0, -.05, -.17, .1, -.35, 'm95'); } if (!rec) CE.par = 0;
  D.tope.visible = z > .02 && (rec ? met > .9 : bal > 0);
  /* sonido y vaina, una vez por cada cruce */ const uK = rec ? 'uR' : 'uT', t0_ = t < CE[uK] ? 0 : CE[uK]; if (on && t - t0_ < .3) for (const q of D.son[n]) if (t0_ < q[0] && t >= q[0] && !(ult && q[0] > .7)) SON.ui(q[1], q[2], .04);
  if (!rec && on && CE.k === 'm95' && bal === 1 && t0_ < .82 && t >= .82) caeChapa(0, -.05, -.17, .1, -.35, 'm95'); CE[uK] = on ? t : 0;
  /* arma: postura y sacudida */ const o = CE.out, P = TRABAJO[n], T0 = S[0][0] - .04, T1 = S[S.length - 1][1], W = !on ? 0 : ult ? tramo(t, T0, T0 + .26) : tramo(t, rec && CE.abierto ? -.2 : T0, T0 + .28) * (1 - tramo(t, T1 - .3, T1)), kk = on ? cl((t - T0) / (T1 - T0), 0, 1) : 0, m = rec ? 'mecR' : 'mecT';
  for (let q = 0; q < 6; q++) o[q] = P[q] * W; { const c = !rec || !h ? 0 : /trae|asienta|pulgar|aprieta|saca$/.test(h[2]) ? 1 : h[2] === 'ir3' ? 1 - s : 0; FP.codo = (FP.codo || 0) + (c - (FP.codo || 0)) * .12; } if (on) { o[0] += mecF(m, kk, 0) * W; o[1] += mecF(m, kk, 1) * W; o[2] += mecF(m, kk, 3) * W; o[5] += mecF(m, kk, 2) * W; } return o;
};
const _oA = [0, 0, 0], _oB = [0, 0, 0];
{ const p1 = pasoManos; pasoManos = function (dt, vel) {
  const j = JUG, D = CERR[CE.k], q = CE.cae; EXPU.fusil[4] = D.vaina; if (j.arma === 'fusil' && FP.k === 'fusil') {
    if (j.tiroT > 0 && !j.bal.fusil && j.res.fusil > 0 && !j.recarga && (1 - j.tiroT / D.vel) * D.vel > D.tiro[D.z.tiro[1]][0]) { CE.abierto = 1; j.tiroT = 0; SON.ui('fz_tope', .6, .04); }   /* última vaina afuera: queda abierto y se recarga */
    if (j.recarga > 0 && !CE.r0) { CE.r0 = 1; if (CE.abierto) { j.recarga = Math.min(j.recarga, D.rec - D.abre); CE.uR = D.abre; } } if (!j.recarga && CE.r0) CE.r0 = CE.abierto = 0;
    const ap = j.ap && !j.recarga && !j.corre ? 1 : 0; if (ap && !CE.ap) SON.ui('fz_apunta', .22, .05); CE.ap = ap; }
  if (FP.hojaM) FP.hojaM.visible = FP.hoja.visible; p1(dt, vel); if (FP.hojaM) FP.hojaM.visible = FP.hoja.visible;
  if (q && q.t > 0) { q.t -= dt; if (q.t <= 0) q.visible = false; q.v.y -= 9.8 * dt; q.position.addScaledVector(q.v, dt); q.rotation.x += 9 * dt; q.rotation.z += 6 * dt; if (q.position.y < j.y + .01 && j.st === 'pie') { q.position.y = j.y + .01; q.v.y *= -.25; q.v.x *= .4; q.v.z *= .4; if (!q.son) { q.son = 1; SON.ui('fz_vaina', .3, .08); } } }
}; }
/* el mismo gesto en los soldados: giro de la muñeca, del clip; recorrido y ritmo, del video. recto: Mannlicher, sin levantar la manija */
const CERN = { emp: [0, .01, 0, .15], cerr: [.075, .045, -.146, .35], alza: [.056, .078, -.13, .45], atras: .076 };
function cerNPC(F, u, recto) {
  const D = CERR[recto ? 'm95' : 'mauser'], S = D.tiro, t = u * (S[S.length - 1][1] + .04); let i = 0; for (let q = 0; q < S.length; q++) if (t >= S[q][0]) i = q;
  const h = S[i], k = cl((t - h[0]) / (h[1] - h[0]), 0, 1), s = curvaF(h[2], k, 0), a = CERN[h[3]], b = CERN[h[4]], w = h[3] === h[4] ? 0 : curvaF(h[2], k, 1) * .09, [za, zc] = D.z.tiro, z = i < za ? 0 : i === za ? s : i < zc ? 1 : i === zc ? 1 - s : 0;
  cuadroC(F, 'fusil.cerrojo', lerp(a[3], b[3], s)); F[76] = lerp(a[0], b[0], s) + w * .5; F[77] = lerp(a[1], b[1], s) + w * .85; F[78] = lerp(a[2], b[2], s) + z * CERN.atras;
}
