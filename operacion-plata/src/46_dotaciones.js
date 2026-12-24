/* DOTACIONES · ametralladora montada que gira con su tirador, mortero de 81 mm con apuntador y cargador, radista, tiradores de balcón y tropa embarcada */
'use strict';
const MORT = [], _dq = new T.Quaternion(), _dv = new T.Vector3(), _dw = new T.Vector3();
/* --- arma a la espalda / en la mano --- */
function colgar(e) { const W = e.arma3; if (!W) return; e.g.H.ch.add(W); e.colgada = 1; W.visible = true; W.position.set(.1, -.02, esArg(e.fac) ? -.2 : -.4); W.quaternion.setFromEuler(new T.Euler(HP - .06, 0, .5, 'ZXY')); }
function descolgar(e) { if (!e.colgada) return; e.colgada = 0; e.sinArma = 0; e.g.inn.add(e.arma3); }
/* --- ametralladora montada: (x,z) es el pie de la pieza; el tirador va detrás y se mueve con ella --- */
const MGE = .95;
function nidoMG(uni, x, z, yaw, o) {
  o = o || {}; const y = o.y !== undefined ? o.y : MUN.alt(x, z), V = piezaMG(uni), D_ = V ? V.d : .92, g = V ? V.g : modelo('mg08'); g.position.set(x, y, z); g.rotation.y = yaw || 0; g.scale.setScalar(MGE); MUN.g.add(g); g.updateMatrixWorld(true); const c = g.p.g0; if (!V) c.attach(g.p.g3); c.rotation.order = 'YXZ';
  const e = soldado(uni, x - Math.sin(yaw || 0) * D_, z - Math.cos(yaw || 0) * D_, Object.assign({ y, yaw: yaw || 0, arma: 'mg', fijo: 1, sinArma: 1, orden: { t: 'def', x, z } }, o)); e.arma3.visible = false; e.sinArma = 1; const b = V || bocaDe('mg08', 1); e.mg = { g, c, x, z, d: D_, man: V ? V.man : [.085, .02, -.6], yaw: yaw || 0, r: 0, p: 0, boca: V ? V.boca : new T.Vector3(b.x, b.y - 1.15, b.z), cal: 0 }; e.mgun = [new T.Vector3(), new T.Vector3()]; apuntaMG(e, .016); posar(e, .1);
  if (o.y === undefined && !o.solo) { /* servidor de la pieza: rodilla en tierra a la izquierda, alimenta la cinta; si el tirador cae, toma su fusil */ const s = Math.sin(yaw || 0), c = Math.cos(yaw || 0), sx = V ? -.8 : .78, sz = V ? .24 : -.72, q = soldado(uni.replace('_of', ''), x + sx * c + sz * s, z - sx * s + sz * c, { yaw: (yaw || 0) + (V ? 1.6 : 0), fijo: 1, arma: 'fusil', muni: 30, inm: o.inm, orden: { t: 'def', x, z } }); ponerKit(q, 'sirviente'); q.cargMG = e; if (V) q.mgun = [new T.Vector3(), new T.Vector3()]; /* en la Vickers se arrodilla del lado del cajón y guía la cinta */ e.serv = q; q.nx = 1; for (let i = 0; i < 8; i++) posar(q, .1); }
  return e;
}
function apuntaMG(e, dt) {
  const m = e.mg, q = cl(angD(m.yaw, e.yaw), -.8, .8); m.r += (q - m.r) * Math.min(1, dt * 14); m.p += (cl(e.ap ? e.pit : 0, -.5, .4) - m.p) * Math.min(1, dt * 10); e.yaw = m.yaw + m.r; m.c.rotation.set(-m.p + e.ret * .012, m.r, 0); e.x = m.x - Math.sin(e.yaw) * m.d; e.z = m.z - Math.cos(e.yaw) * m.d; e.g.position.set(e.x, e.y, e.z); e.g.rotation.y = e.yaw; if (e.lej < 70) { m.c.updateWorldMatrix(true, false); e.g.inn.updateWorldMatrix(true, false); for (let i = 0; i < 2; i++) e.g.inn.worldToLocal(m.c.localToWorld(e.mgun[i].set(i ? m.man[0] : -m.man[0], m.man[1], m.man[2]))); const q = e.serv; if (q && q.mgun && q.cargMG === e && !q.muerto) { q.g.inn.updateWorldMatrix(true, false); const f = e.raf > 0 ? Math.sin(RELOJ * 26) * .008 : 0; q.g.inn.worldToLocal(m.c.localToWorld(q.mgun[0].set(-.31, .0 + f, .2))); q.g.inn.worldToLocal(m.c.localToWorld(q.mgun[1].set(-.36, -.07, .02))); } }
}
/* boca del arma de un soldado en el mundo, sea de mano o montada; devuelve el eje del cañón en _dw */
function bocaNPC(e, o) { if (e.mg) { const c = e.mg.c; c.updateWorldMatrix(true, false); c.localToWorld(o.copy(e.mg.boca)); _dw.set(0, 0, 1).transformDirection(c.matrixWorld); return o; } const W = e.arma3; W.updateWorldMatrix(true, false); W.localToWorld(o.copy(W.boca)); _dw.set(0, 0, -1).transformDirection(W.matrixWorld); return o; }

/* --- mortero de 81 mm (proporciones del modelo del repositorio: placa, tubo, bípode y cajón) --- */
function morteroOri() {
  const g = new T.Group(), t = g.tubo = new T.Group(); t.position.y = .1; { const m = modelo('k_mortero'); m.position.y = -.1; t.add(m); } g.add(t); g.add(meshU([[gB, 0x5c5a38, -.95, .16, -.34, 0, .2, 0, .62, .32, .4], [gB, 0x3b3a26, -.95, .33, -.34, 0, .2, 0, .64, .02, .42], [gB, 0x5c5a38, -1.02, .14, .3, 0, -.3, 0, .6, .28, .38]])); for (let i = 0; i < 3; i++) { const q = granadaMort(); q.position.set(-1.12 + i * .16, .42, -.34 + (i % 2) * .08); g.add(q); }
  g.boca = new T.Vector3(...MORT_B); g.eje = new T.Vector3(...MORT_E); return g;
}
const MORT_B = [0, 1.17, .19], MORT_E = [0, .966, .259];
function granadaMort() { const m = meshU([[gC, 0x59614a, 0, 0, 0, 0, 0, 0, .072, .15, .072], [gK, 0x59614a, 0, .11, 0, 0, 0, 0, .072, .09, .072], [gC, 0x2a2b28, 0, -.12, 0, 0, 0, 0, .03, .12, .03], [gB, 0x2a2b28, 0, -.17, 0, 0, 0, 0, .075, .05, .008], [gB, 0x2a2b28, 0, -.17, 0, 0, HP, 0, .075, .05, .008]]); return m; }
function hacerMortero() {
  if (CAB.k_mortero) return morteroOri();
  const g = new T.Group(), a = 1.12, t = g.tubo = new T.Group(); g.add(meshU([[gC, 0x3a3c38, 0, .035, -.02, 0, 0, 0, .56, .05, .56], [gB, 0x2e302c, 0, .08, -.02, 0, 0, 0, .2, .07, .3], [gB, 0x2e302c, 0, .07, -.02, 0, .8, 0, .46, .03, .05], [gB, 0x2e302c, 0, .07, -.02, 0, -.8, 0, .46, .03, .05]]));
  t.position.set(0, .1, 0); t.rotation.x = HP - a; g.add(t); t.add(meshU([[gCh, 0x2b2d2b, 0, .6, 0, 0, 0, 0, .1, 1.2, .1], [gC, 0x34362f, 0, .03, 0, 0, 0, 0, .13, .1, .13], [gS, 0x34362f, 0, -.02, 0, 0, 0, 0, .1, .1, .1], [gCh, 0x3c3f39, 0, 1.17, 0, 0, 0, 0, .118, .06, .118], [gC, 0x3c3f39, 0, .78, 0, 0, 0, 0, .135, .07, .135], [gC, 0x0c0c0c, 0, 1.1, 0, 0, 0, 0, .088, .01, .088]])); const L = []; const s = Math.sin(a), c = Math.cos(a), X = .1 + .78 * s, Z = .78 * c;
  for (const k of [-1, 1]) { const P = [k * .05, X - .05, Z + .05], Q = [k * .34, 0, Z + .42], dx = Q[0] - P[0], dy = Q[1] - P[1], dz = Q[2] - P[2], l = hyp(dx, dy, dz), m = new T.Mesh(new T.CylinderGeometry(.019, .019, l, 8), mat('c')); const co = new Float32Array(m.geometry.attributes.position.count * 3).fill(.19); m.geometry.setAttribute('color', new T.BufferAttribute(co, 3)); m.position.set((P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, (P[2] + Q[2]) / 2); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx / l, dy / l, dz / l)); m.geometry.propia = 1; g.add(m); }
  L.push([gB, 0x2c2e2c, 0, X * .42, Z + .24, 0, 0, 0, .42, .025, .025], [gC, 0x2c2e2c, 0, X - .04, Z + .08, 0, 0, HP, .04, .24, .04], [gC, 0x5a5146, .15, X - .04, Z + .08, 0, 0, HP, .1, .02, .1], [gB, 0x2f322d, .1, X + .03, Z - .02, 0, 0, 0, .05, .13, .06]); L.push([gB, 0x5c5a38, -.95, .16, -.34, 0, .2, 0, .62, .32, .4], [gB, 0x3b3a26, -.95, .33, -.34, 0, .2, 0, .64, .02, .42], [gB, 0x5c5a38, -1.02, .14, .3, 0, -.3, 0, .6, .28, .38]); g.add(meshU(L)); for (let i = 0; i < 3; i++) { const q = granadaMort(); q.position.set(-1.12 + i * .16, .42, -.34 + (i % 2) * .08); g.add(q); }
  g.boca = new T.Vector3(0, .1 + 1.2 * s, 1.2 * c); g.eje = new T.Vector3(0, s, c); return g;
}
/* m.dest() → [x, z, opciones de PROY] o null para esperar */
function mortero(uni, x, z, yaw, dest, o) {
  o = o || {}; const y = MUN.alt(x, z), g = hacerMortero(), s = Math.sin(yaw), c = Math.cos(yaw), W = (a, b) => [x + a * c + b * s, z - a * s + b * c]; g.position.set(x, y, z); g.rotation.y = yaw; MUN.g.add(g); g.updateMatrixWorld(true);
  const A = W(.62, .02), B = W(-.52, .36), op = { fijo: 1, arma: 'fusil', muni: 20, hp: 90 }, t = soldado(uni, A[0], A[1], Object.assign({ yaw: yaw - HP + .25, modo: 'mort_tira' }, op)), k = soldado(uni, B[0], B[1], Object.assign({ yaw: yaw + HP + .1, modo: 'mort_carga' }, op)); for (const e of [t, k]) { colgar(e); e.mort = 1; }
  const gr = granadaMort(); gr.visible = false; MUN.g.add(gr); const m = Object.assign({ g, x, y, z, yaw, t, k, gr, dest, f: R() * .3, salva: 3 + (R() * 3 | 0), esp: o.esp === undefined ? ra(1, 4) : o.esp, n: 0, ok: 1, rt: 0 }, o); MORT.push(m); return m;
}
function sueltaMort(e) { if (!e || e.muerto || !e.mort) return; e.mort = 0; e.modo = null; descolgar(e); e.fijo = 0; e.orden = { t: 'def', x: e.x, z: e.z - 1.5, r: 5 }; }
function pasoServ() { for (const e of ENT) if (e.cargMG && (e.cargMG.muerto || e.cargMG.fuera)) { e.cargMG = null; e.fijo = 0; e.tT = 0; } }
function pasoMort(dt) {
  pasoServ();
  for (const m of MORT) {
    if (!m.ok) continue; m.rt *= Math.exp(-dt * 7); m.g.tubo.position.y = .1 - m.rt * .035; const at = !m.t.muerto && m.t.mort, ca = !m.k.muerto && m.k.mort; if (!at && !ca) { m.ok = 0; m.gr.visible = false; if (m.alCallar) m.alCallar(m); continue; }
    /* con el enemigo encima dejan la pieza y toman el fusil */ m.ct = (m.ct || 0) - dt; if (m.ct <= 0) { m.ct = .6; let cer_ = 0; if (enemigo(JUG.b, m.t.b) && JUG.st === 'pie' && hyp(JUG.x - m.x, JUG.z - m.z) < 13) cer_ = 1; for (const q of ENT) if (!q.muerto && !q.fuera && enemigo(q.b, m.t.b) && hyp(q.x - m.x, q.z - m.z) < 9) cer_ = 1; if (cer_) { sueltaMort(m.t); sueltaMort(m.k); continue; } }
    for (const e of [m.t, m.k]) if (!e.muerto) e.susto = Math.max(0, (e.susto || 0) - dt * 1.4); if (!ca) { /* quedó solo el apuntador: pasa a cargar */ if (at) { const e = m.t, s = Math.sin(m.yaw), c = Math.cos(m.yaw); m.k = e; m.t = { muerto: 1 }; e.modo = 'mort_carga'; e.x = m.x - .52 * c + .36 * s; e.z = m.z + .52 * s + .36 * c; e.yaw = m.yaw + HP + .1; m.lento = 1.7; m.f = 0; m.esp = 3; m.gr.visible = false; } continue; }
    const e = m.k; e.bocaL = e.bocaL || new T.Vector3(); _dv.copy(m.g.boca).addScaledVector(m.g.eje, .16); m.g.localToWorld(_dv); e.g.inn.updateWorldMatrix(true, false); e.g.inn.worldToLocal(e.bocaL.copy(_dv));
    if (m.esp > 0) { m.esp -= dt; m.f = 0; e.mk = 0; m.gr.visible = false; if (m.esp <= 0) { m.D = m.dest && m.dest(m); if (!m.D) m.esp = 1; } continue; }
    if (e.sup > 1.7) { m.f = 0; m.esp = .8; e.mk = 0; continue; } const f0 = m.f; m.f += dt / (2.9 * (m.lento || 1)); e.mk = m.f; const cer = m.lej = hyp(m.x - CAM.position.x, m.z - CAM.position.z);
    m.gr.visible = m.f > .14 && m.f < .6 && cer < 90; if (m.gr.visible) { if (m.f < .56) { e.g.H.mR.updateWorldMatrix(true, false); m.gr.position.setFromMatrixPosition(e.g.H.mR.matrixWorld); _dv.copy(m.g.boca).addScaledVector(m.g.eje, .14); m.g.localToWorld(_dv); m.gr.position.lerp(_dv, tramo(m.f, .42, .5)); m.gr.quaternion.setFromUnitVectors(EJY, _dw.copy(m.g.eje).applyQuaternion(m.g.quaternion)); } else m.gr.position.addScaledVector(_dw.copy(m.g.eje).applyQuaternion(m.g.quaternion), -dt * 6); }
    if (f0 < .56 && m.f >= .56 && cer < 60) SON.en('mort_c', m.x, m.y + 1, m.z, .5); if (f0 < .6 && m.f >= .6) m.t.susto = 1;
    if (f0 < .64 && m.f >= .64) { m.gr.visible = false; m.rt = 1; const b = m.g.localToWorld(_dv.copy(m.g.boca)), D = _dw.copy(m.g.eje).applyQuaternion(m.g.quaternion); fogonazo(b.x, b.y, b.z, D.x, D.y, D.z, 2.6); for (let i = 0; i < 7; i++) FX.h.pon(b.x, b.y, b.z, D.x * (1 + i * .7) + ra(-.4, .4), D.y * (1 + i * .7), D.z * (1 + i * .7) + ra(-.4, .4), 1.6 + R(), .35, 1.8, 0xc4bdb0, .5, .1, 1); FX.h.pon(m.x, m.y + .15, m.z, 0, .3, 0, 1.4, .8, 2.6, 0xa89878, .35, 0, 1); SON.en('mort', b.x, b.y, b.z, 1.6, .06); const q = m.dest && m.dest(m) || m.D; if (q) PROY.push(Object.assign({ t: ra(3.1, 3.9), x: q[0], z: q[1], r: 6, mort: 1 }, q[2])); m.n++; }
    if (m.f >= 1) { m.f = 0; e.mk = 0; if (--m.salva <= 0) { m.salva = 3 + (R() * 3 | 0); m.esp = ra(4, 8) * (m.lento || 1); } }
  }
}
/* tiro de mortero que horquilla al jugador: se acerca si se queda quieto, y nunca cae encima sin haber avisado con dos más largos */
function horquilla(o) { o = o || {}; let ax = 0, az = 0, n = 0; return () => { const q = o.en ? o.en() : JUG, mov = hyp(q.x - ax, q.z - az); if (mov > 7) { n = 0; ax = q.x; az = q.z; } n++; const e = Math.max(o.min || 4.5, (o.ini || 17) - n * 3), a = R() * 6.28, x = q.x + Math.cos(a) * e * ra(.8, 1.3), z = q.z + Math.sin(a) * e * ra(.8, 1.3); if (o.zona && !o.zona(x, z)) return null; return [x, z, o.p || { d: 70 }]; }; }

/* --- radista: equipo a la espalda con antena de látigo, microteléfono con cable --- */
function ponerRadio(e) {
  const H = e.g.H, g = new T.Group(); g.add(meshU([[gB, 0x3f4636, 0, 0, 0, 0, 0, 0, .36, .42, .17], [gB, 0x2f3529, 0, .2, 0, 0, 0, 0, .38, .05, .19], [gB, 0x23261f, 0, -.21, 0, 0, 0, 0, .37, .03, .18], [gB, 0x9a9678, 0, .05, -.088, 0, 0, 0, .2, .08, .01], [gC, 0x151515, -.1, -.06, -.09, HP, 0, 0, .045, .03, .045], [gC, 0x151515, 0, -.06, -.09, HP, 0, 0, .045, .03, .045], [gC, 0x151515, .1, -.06, -.09, HP, 0, 0, .045, .03, .045], [gB, 0x53492f, -.1, .03, .1, 0, 0, 0, .05, .4, .03], [gB, 0x53492f, .1, .03, .1, 0, 0, 0, .05, .4, .03], [gC, 0x111111, .14, .25, 0, 0, 0, 0, .03, .08, .03]]));
  const an = g.an = new T.Group(); an.position.set(.14, .28, 0); an.add(meshU([[gC6, 0x1c1c1c, 0, .3, 0, 0, 0, 0, .012, .6, .012], [gC6, 0x1c1c1c, 0, .9, 0, 0, 0, 0, .008, .6, .008]])); g.add(an); g.position.set(0, .02, -.27); H.ch.add(g); ponerKit(e, 'radista'); e.radio = 1; e.pack = g;
  const tl = meshU([[gB, 0x141414, 0, 0, 0, 0, 0, 0, .035, .19, .035], [gC, 0x141414, 0, .085, .025, HP, 0, 0, .06, .035, .06], [gC, 0x141414, 0, -.085, .025, HP, 0, 0, .055, .035, .055]]); H.mL.add(tl); tl.position.set(0, -.09, .03); tl.rotation.set(.2, 0, .3); e.tel = tl; return e;
}

/* --- balcones: los que hizo la obra, ordenados por cercanía a un punto --- */
function balcones(n, x, z, o) {
  o = o || {}; const L = (MUN.balc || []).filter((b) => !b.oc && (!o.f || o.f(b))).map((b) => { const dx = x - b.x, dz = z - b.z, d = hyp(dx, dz) || 1; return { b, d, fr: (dx * b.nx + dz * b.nz) / d }; }).filter((q) => q.fr > (o.fr === undefined ? .35 : o.fr) && q.d < (o.r || 70) && q.d > (o.r0 || 8)).sort((a, b) => a.d + (a.b.y > 9 ? 14 : 0) - b.d - (b.b.y > 9 ? 14 : 0)), S = [];
  for (const q of L) { if (S.length >= n) break; if (S.some((e) => hyp(e.x - q.b.x, e.z - q.b.z) < (o.sep || 6))) continue; const b = q.b, u = o.uni || 'uru', e = soldado(u, b.x, b.z, Object.assign({ y: b.y, yaw: Math.atan2(b.nx, b.nz), fijo: 1, arma: S.length % 4 === 3 ? 'fm' : 'fusil', orden: { t: 'def', x: b.x, z: b.z } }, o.e)); b.oc = 1; e.yF = b.y; e.bax = b.nx; e.baz = b.nz; e.balc = 1; S.push(e); } return S;
}

/* --- tropa embarcada --- */
const SITIOS = [[1.1, 3.45], [-1.1, 3.4], [.22, 2.5], [1.1, 2.5], [-1.1, 2.45], [-.24, 1.55], [1.1, 1.55], [-1.1, 1.5], [1.1, .6], [-1.1, .55], [.26, .45], [1.1, -.35], [-1.1, -.4], [1.1, -1.35], [-1.1, -1.4], [.15, -2.35], [1.1, -2.35], [-1.1, -2.4]];
/* L: lancha, E: soldados con nombre {clave: índice de sitio}, n: total de sitios ocupados */
function embarcar(L, E, n, o) {
  o = o || {}; const us = new Set(); const pon = (e, i, bv) => { us.add(i); const s = SITIOS[i]; e.en = L; e.modo = 'lancha'; e.bv = bv; e.mudo = 1; L.gente.push({ e, x: s[0], z: s[1], y: .4, a: Math.abs(s[0]) > 1 ? ra(-.06, .06) - sgn(s[0]) * .12 : ra(-.15, .15), d: R() * .35 }); };
  for (const k in E || {}) pon(k.e || o.esq[k], E[k], { molina: 3, ferreyra: 0, acosta: 1, benitez: 2, roldan: 0, radista: 0 }[k] || 0); let c = us.size; for (let i = 0; i < SITIOS.length && c < n; i++) { if (us.has(i)) continue; const e = soldado('arg', L.x, L.z, Object.assign({ yaw: L.yaw, arma: i % 7 === 4 ? 'fm' : i % 5 === 3 ? 'subfusil' : 'fusil' }, o.e)); pon(e, i, [0, 1, 0, 2, 0, 4, 1, 0, 3][(i * 5 + (L.k || 0)) % 9]); c++; }
  if (o.pil !== 0) { const p = soldado('arg', L.x, L.z, { arma: null, modo: 'timon', inm: 1 }); p.en = L; L.gente.push({ e: p, x: .9, z: -3.7, y: .4, pil: 1 }); }
}
/* salen por la rampa de adelante hacia atrás; fn(e, i) les da la orden al pisar la arena */
function desembarcar(L, fn) { const G = L.gente.filter((p) => !p.pil && !p.e.muerto).sort((a, b) => b.z - Math.abs(b.x) * .3 - a.z + Math.abs(a.x) * .3); G.forEach((p, i) => { p.sal = RELOJ + .15 + i * .3; p.i = i; p.fn = fn; }); }
const altRampa = (z) => z < 4.75 ? .4 : lerp(.4, .06, tramo(z, 4.75, 6.6));
/* cada cuadro: posición sobre cubierta, equilibrio con el rolido, sobresalto y salida */
function pasoGente(b, dt) {
  const G = b.gente, sus = (b.susT || 0) > RELOJ; for (let i = G.length - 1; i >= 0; i--) {
    const p = G[i], e = p.e; if (!e.en) { G.splice(i, 1); continue; } if (e.muerto) { const q = _va.set(p.x, altRampa(p.z), Math.min(p.z, 5.6)).applyMatrix4(b.g.matrixWorld); e.x = q.x; e.y = q.y; e.z = q.z; e.g.position.copy(q); continue; }
    e.rolB = b.g.rotation.z; e.cabB = b.g.rotation.x; const s = sus && b.susT - RELOJ < 1.5 - (p.d || 0) ? 1 : 0; e.susto = (e.susto || 0) + (s - (e.susto || 0)) * Math.min(1, dt * (s ? 11 : 2.6)); let y = p.y === undefined ? .4 : p.y;
    if (p.sal && RELOJ > p.sal) { if (e.modo) { e.modo = null; e.susto = 0; e.ag = .35; } let v = 3.4; for (const q of G) if (q !== p && q.sal && q.i < p.i && Math.abs(q.x - p.x) < .55 && q.z > p.z && q.z - p.z < .85) v = Math.min(v, 1.1); const tx = p.z < 3.6 && Math.abs(p.x) > .6 ? sgn(p.x) * 1.2 : cl(p.x, -1.05, 1.05) + (p.i % 3 - 1) * .1; const vx = cl(tx - p.x, -1, 1); p.x += vx * dt * 2; p.z += v * dt; p.a = Math.atan2(vx * 2, v) * .5; e.vf = v; e.vl = 0; y = altRampa(p.z); if (p.z > 6.7) { const q = _va.set(p.x, .06, p.z).applyMatrix4(b.g.matrixWorld); e.x = q.x; e.z = q.z; e.y = Math.max(q.y, suelo(q.x, q.z, q.y)); e.yaw = b.yaw; e.en = null; e.mudo = 0; e.ag = 0; e.ruta = null; e.dx = undefined; G.splice(i, 1); if (p.fn) p.fn(e, p.i); continue; } }
    const q = _va.set(p.x, y, p.z).applyMatrix4(b.g.matrixWorld); e.x = q.x; e.y = q.y; e.z = q.z; e.yaw = b.yaw + (p.a || 0); e.g.position.copy(q); e.g.rotation.y = e.yaw;
  }
}
