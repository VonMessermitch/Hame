/* ACTORES DE LA MISIÓN I DE FORMOSA (y de toda canoa, camión o cuesta del juego)
   · rema: la palma va en la pala y la pala en el agua; la misma cuenta mueve a las dos, así no se despegan
   · bajar de la canoa o del camión: se para, camina por adentro, salta la borda y recién ahí recibe su orden. Antes aparecía parado en la orilla
   · cuesta: el tronco se echa contra la subida
   · actoresPuesto(): escuadra en marcha nocturna, Heredia en el piso, Medina de rodillas, Paredes en el telégrafo, guardias y saludo a Ledesma
   Ganchos en 40_soldados.js: e.manT (palmas) y e.incl / e.gir (tronco). Nada de esto toca vida, puntería ni órdenes del guion */
'use strict';
const _afV = nV(8), _afQ = nQ(2);
/* giro de una mano que agarra una barra: la barra corre a lo largo de ej (hacia el pulgar) y los dedos salen hacia de */
function manoBarra(q, ej, de) { const z = _afV[0].copy(ej).normalize(), y = _afV[1].copy(de).negate(); y.addScaledVector(z, -y.dot(z)).normalize(); const x = _afV[2].crossVectors(y, z); return q.setFromRotationMatrix(_M.makeBasis(x, y, z)); }
/* ---------- remo. Medidas en la canoa: x costado, z proa, agua a -0,08. La brazada entra adelante, tira hasta la cadera, sale y vuelve por el aire */
const REMO = { L: 1.42, bajo: .6 }; let _gPala = null;
function pala() {
  const m = meshU([[gC6, 0x9a7c58, 0, -.62, 0, 0, 0, 0, .034, 1.24, .034], [gC6, 0x86694a, 0, 0, 0, 0, 0, HP, .034, .13, .034], [gB, 0x8a6c4c, 0, -1.42, 0, 0, 0, 0, .15, .4, .022], [gB, 0x9a7c58, 0, -1.2, 0, 0, 0, 0, .08, .12, .026]]); m.castShadow = false; return m;
}
/* T_: puño de arriba, D_: hacia la hoja */
function brazada(c, p, T_, D_) {
  const am = c.amR || 0, a = (c.fR || 0) - p.s * .35, sd = p.sd, cz = Math.cos(a), fu = 1 - tramo(Math.sin(a), -.35, .3) * am - (1 - am) * .25;
  T_.set(sd * (.4 + .05 * fu), .92 + .1 * fu, .35 - .07 * cz * am); D_.set(sd * (.74 + .5 * fu), lerp(-.4, .14, fu), .1 + .6 * cz * am).sub(T_).normalize();
}
function rema(e, dt, nR, nL, qR, qL) {
  const p = e.asiento, T_ = _afV[3], D_ = _afV[4], c = p.c; brazada(c, p, T_, D_); T_.x -= p.x || 0; T_.y += .12; T_.multiplyScalar(1 / KS); const R_ = p.sd < 0, alto = R_ ? nL : nR, bajo = R_ ? nR : nL, qa = R_ ? qL : qR, qb = R_ ? qR : qL; alto.copy(T_); bajo.copy(T_).addScaledVector(D_, REMO.bajo / KS);
  /* arriba, la palma sobre la muletilla; abajo, el puño alrededor del palo con el pulgar para arriba */
  const u = _afV[5].set(p.sd * .8, 0, .5); manoBarra(qa, _afV[6].crossVectors(D_, u).multiplyScalar(R_ ? -1 : 1), u); manoBarra(qb, _afV[6].copy(D_).negate(), _afV[5].set(p.sd * .35, -.1, 1)); DED.R = DED.L = 1; return 3;
}
/* tronco del remero: se estira al clavar, gira el hombro de abajo hacia adelante y empuja con la espalda */
function pasoRemero(p, dt) { const e = p.e, c = p.c, a = (c.fR || 0) - p.s * .35, z = Math.cos(a) * (c.amR || 0), k = Math.min(1, dt * 10); e.incl = (e.incl || 0) + (.1 + .17 * z - (e.incl || 0)) * k; e.gir = (e.gir || 0) + (-p.sd * (.1 + .3 * z) - (e.gir || 0)) * k; e.rolB = p.sd * .1; }
{ const s0 = subirCanoa; subirCanoa = function (c, uni, n, o) {
  const n0 = c.gente.length; s0(c, uni, n, o); if (c.rem) { for (const m of c.rem) c.g.remove(m); c.rem = null; }
  for (let s = n0; s < c.gente.length; s++) { const p = c.gente[s], e = p.e; p.c = c; p.s = s; p.rem = s > 0; e.asiento = p; if (!p.rem) continue; /* el de proa vigila con el arma lista; los demás reman, uno por banda, con el fusil a los pies */ p.sd = s % 2 ? -1 : 1; p.x = p.sd * .13; p.m = pala(); c.g.add(p.m); if (e.arma3) { /* acostado en el fondo, al alcance de la mano */ e.colgada = 1; e.sinArma = 1; const W = e.arma3; c.g.add(W); W.visible = true; W.position.set(-p.sd * .24, .06, p.z + .25); W.rotation.set(.1, -.06 * p.sd, HP * .92); } e.nS = null; e.manT = rema; }
}; }
const DESC = [];   /* los que están bajando de algo */
function dejaRemo(e) { const p = e.asiento; if (p && p.m) { /* la pala queda en el fondo */ p.m.position.set((p.sd || 1) * .2, .08, p.z - .2); p.m.rotation.set(HP - .04, 0, .1 * (p.sd || 1)); p.m = null; } e.asiento = null; e.manT = null; e.gir = 0; e.rolB = 0; if (e.colgada) descolgar(e); }
{ const p0 = pasoCan; pasoCan = function (t, dt) {
  p0(t, dt); for (const c of CANS) { if (!c.gente.length) continue; c.amR = (c.amR || 0) + (tramo(c.v, .15, .9) - (c.amR || 0)) * Math.min(1, dt * 3); c.fR = (c.fR === undefined ? c.f : c.fR) + dt * (2.2 + c.v * .9);
    for (const p of c.gente) { const e = p.e; if (!p.c) continue; if (p.x) { e.x += Math.cos(c.yaw) * p.x; e.z -= Math.sin(c.yaw) * p.x; e.g.position.x = e.x; e.g.position.z = e.z; } if (!p.m) continue; if (e.muerto) { dejaRemo(e); continue; } pasoRemero(p, dt); } }
  for (const c of CANS) for (const p of c.gente) if (p.m) { brazada(c, p, _afV[3], _afV[4]); _afV[3].z += p.z; p.m.position.copy(_afV[3]); p.m.quaternion.setFromUnitVectors(_afV[5].set(0, -1, 0), _afV[4]); if (Math.sin((c.fR || 0) - p.s * .35) > .1 && (p.chT || 0) < RELOJ && c.amR > .4 && p.e.lej < 40) { p.chT = RELOJ + 1.1; _afV[5].copy(_afV[3]).addScaledVector(_afV[4], REMO.L).applyMatrix4(c.g.matrixWorld); for (let i = 0; i < 3; i++) FX.h.pon(_afV[5].x, _afV[5].y + .2, _afV[5].z, ra(-.3, .3), .5, ra(-.3, .3), .45, .05, .28, 0xcfd8d4, .35, -3); } }
}; }
/* ---------- bajar. V: canoa o camión; local (x, z) y piso y; se funde desde sentado, camina agachado entre los bancos y salta la borda (clip del salto con apoyo) */
const levantaPose = (e) => { if (e.lej < 45 && !e.atras) { e.sal = fotoPose(e); e.salK = 1; } };
function bajaDe(V, e, i, o) { DESC.push(Object.assign({ V, e, i, k: 0, t: 0 }, o)); e.mudo = 1; }
function pasoDesc(dt) {
  const M_ = _afV[7]; for (let i = DESC.length - 1; i >= 0; i--) {
    const q = DESC[i], e = q.e, V = q.V; if (e.fuera || !MUN.g || V.g.parent !== MUN.g) { DESC.splice(i, 1); continue; }
    if (e.muerto) { dejaRemo(e); e.incl = 0; if (q.k >= 2 || q.alto) e.en = null; DESC.splice(i, 1); continue; }
    q.t += dt; const s = Math.sin(V.yaw), c = Math.cos(V.yaw);
    if (q.k === 0 && q.t > q.esp && Math.abs(V.v || 0) < .5) { q.k = 1; q.t = 0; levantaPose(e); dejaRemo(e); e.modo = null; e.modoA = null; e.ag = 1; e.agS = .85; e.vf = e.vl = 0; }
    if (q.k === 1) { e.ag = 1; if (q.t > .5) { q.k = 2; q.t = 0; } }
    if (q.k === 2) { /* hacia la borda, en fila: no pisa al de adelante */ let v = q.vel; for (const w of DESC) if (w !== q && w.V === V && w.k < 3 && (w.z - q.z) * q.dir > 0 && Math.abs(w.z - q.z) < .85) v = 0; e.ag = q.techo ? 1 : .7; const x0 = q.x; q.x += cl(q.xs - q.x, -dt * .9, dt * .9); q.z += q.dir * Math.min(v * dt, Math.abs(q.zs - q.z)); e.vf += (v - e.vf) * Math.min(1, dt * 8); q.gi += cl(angD(q.gi, q.dir > 0 ? 0 : PI), -dt * 5, dt * 5); if (V.gente && !q.techo) /* la canoa cede bajo cada paso */ e.rolB = Math.sin(e.fase * 2 * PI) * .12;
      if (Math.abs(q.zs - q.z) < .03) { const X = q.xs * q.ab; let Z = q.zs + q.dir * q.lar; if (!q.techo) /* busca menos hondo, sin estirar el salto más de 80 cm */ for (let j = 0; j < 4 && nivelMar(V.x + X * c + Z * s, V.z - X * s + Z * c) - MUN.alt(V.x + X * c + Z * s, V.z - X * s + Z * c) > .8; j++) Z += .2; const x1 = V.x + X * c + Z * s, z1 = V.z - X * s + Z * c, n = hayC(TIPO[e.arma] || 'fusil', 'salto_apoyo') ? 'salto_apoyo' : 'valla', id = hayC(TIPO[e.arma] || 'fusil', n); q.k = 3; e.en = null; e.asiento = null; e.sinSom = 0; e.ag = 0; e.rolB = 0; e.vf = 0; const y1 = suelo(x1, z1, V.y === undefined ? undefined : V.y + .3); e.salto = { k: n, t: 0, d: id ? CN[id].d * .92 : .9, x0: e.x, z0: e.z, y0: e.y, x1, z1, y1, h: q.h, s: [.08, .4, .46, .86], yaw: Math.atan2(x1 - e.x, z1 - e.z) }; if (e.lej < 30) SON.en('madera2', e.x, e.y, e.z, .3, .15); continue; } }
    if (q.k === 3) { e.ag = 0; if (e.salto) continue; /* cayó: flexiona y sale */ e.mudo = 0; e.dx = undefined; e.ruta = null; if (e.pesoS) e.pesoS.vh += 1.6; const ag = nivelMar(e.x, e.z) - e.y; if (ag > .04 && e.lej < 45) { for (let j = 0; j < 9; j++) FX.h.pon(e.x, e.y + ag + .05, e.z, ra(-1.1, 1.1), ra(.8, 1.7), ra(-1.1, 1.1), .6, .06, .34, 0xcfd8d4, .5, -5); } if (e.lej < 30) SON.en('caida', e.x, e.y, e.z, .3, .15); DESC.splice(i, 1); if (q.fn) q.fn(e, q.i, q.n); continue; }
    /* mientras está arriba, su lugar lo pone la canoa o el camión */ M_.set(q.x, q.y0 + (q.suelo ? q.suelo(q.z) : 0) * (q.k > 1 ? 1 : 0), q.z).applyMatrix4(V.g.matrixWorld); e.x = M_.x; e.y = M_.y; e.z = M_.z; e.yaw = V.yaw + (q.gi || 0); e.g.position.copy(M_); e.g.rotation.y = e.yaw;
  }
}
bajarCanoa = function (c, fn) { const G = c.gente, n = G.length; c.gente = []; G.forEach((p, i) => { const e = p.e; if (e.muerto) return; if (e.manT) e.gir = 0; if (p.m) { p.m.position.set((p.sd || 1) * .2, .08, p.z - .2); p.m.rotation.set(HP - .04, 0, .1 * (p.sd || 1)); p.m = null; } const l = i % 2 ? 1 : -1; bajaDe(c, e, i, { x: p.x || 0, z: p.z, y0: -.12, gi: 0, dir: 1, zs: 2.3 - (i % 2) * .12, xs: l * .1, ab: 11 + (i % 3), lar: .75 + (i % 3) * .35, vel: 1.55, h: .62, esp: .15 + i * .32, suelo: (z) => .07 + .24 * Math.pow(Math.abs(cl(z / 3.5, -1, 1)), 3), fn, n }); }); };
{ const b0 = bajarCamion; bajarCamion = function (v, fn) {
  const G = v.gente || [], cerca_ = hyp(v.x - CAM.position.x, v.z - CAM.position.z) < 70; if (!cerca_ || !G.length || G.some((p) => p.e.en !== v || p.e.modo !== 'banco' || p.e.muerto)) return b0(v, fn); v.gente = []; const m = Math.ceil(G.length / 2);
  /* el banco de atrás sale primero, uno por lado; la compuerta se salta con la mano */ G.forEach((p, i) => { const f = m - 1 - (i >> 1), l = i % 2 ? 1 : -1; bajaDe(v, p.e, i, { x: p.x, z: p.z, y0: 1.0, gi: p.a, dir: -1, zs: -3.22, xs: l * .42, ab: 2.1 + (f % 2) * .9, lar: 1.15 + (f % 3) * .4, vel: 1.35, h: .72, esp: .1 + f * .5 + (i % 2) * .28, techo: 1, alto: 1, fn }); });
}; }
/* ---------- cuesta: cada tanto mide el piso adelante y atrás. Solo de cerca */
function cuesta(e, dt) { if (e.asiento || e.en || e.toma) return; if ((CUADRO + e.id) % 5 === 0) { const s = Math.sin(e.yaw), c = Math.cos(e.yaw), w = tramo(e.vf, .3, 1); e.cuO = w > .02 ? cl((MUN.alt(e.x + s * .7, e.z + c * .7) - MUN.alt(e.x - s * .5, e.z - c * .5)) / 1.2 * .75, -.14, .4) * w * (e.yF === undefined ? 1 : 0) : 0; if (Math.abs(e.cuO) < .025) e.cuO = 0; } const o = e.cuO || 0; e.incl = (e.incl || 0) + (o - (e.incl || 0)) * Math.min(1, dt * 4); if (Math.abs(e.incl) < .002) e.incl = 0; }
{ const p0 = pasoEnt; pasoEnt = function (dt) { if (DESC.length) pasoDesc(dt); if (MUN.alt) for (const e of ENT) if (!e.muerto && e.lej < 32) cuesta(e, dt); else if (e.incl && !e.asiento) e.incl = 0; p0(dt); }; }
/* ---------- misión I: quién hace qué */
/* palma hacia n, dedos hacia de (0 derecha, 1 izquierda) */
function manoPalma(q, de, n, i) { const y = _afV[0].copy(de).normalize().negate(), x = _afV[1].copy(n).multiplyScalar(i ? -1 : 1); x.addScaledVector(y, -x.dot(y)).normalize(); return q.setFromRotationMatrix(_M.makeBasis(x, y, _afV[2].crossVectors(x, y))); }
/* el arma queda apoyada donde estaba trabajando; descolgar() la devuelve a las manos */
function apoyaArma(e, x, y, z, rx, ry, rz) { const W = e.arma3; if (!W || !e.arma) return; e.colgada = 1; e.sinArma = 1; MUN.g.add(W); W.visible = true; W.position.set(x, y, z); W.rotation.set(rx, ry, rz, 'YXZ'); }
const _acP = new T.Vector3(), _acD = new T.Vector3(), _acN = new T.Vector3();
function actosPuesto() {
  if (ACTO.atiende) return;
  ACTO.atiende = { pies: 'rodilla', lean: (t, e) => .52 + Math.sin(t * 1.3) * .02 + Math.min(.2, e.sup * .15), hx: (t) => .5 + .08 * Math.sin(t * .6), hy: (t) => { const k = ida(t / 13 % 1, .4, .44, .52, .56); return k * -.5 + (t / 23 % 1 > .86 ? .55 : 0); }, m() {} };
  ACTO.telegrafo = { pies: 'sent', lean: (t, e) => .27 + Math.min(.3, e.sup * .2), hx: (t, e) => .42 - .3 * ida(t / 17 % 1, .8, .84, .92, .96) + Math.min(.2, e.sup * .15), hy: (t) => ida(t / 17 % 1, .8, .84, .92, .96) * .9 + Math.sin(t * .5) * .06, m() {} };
}
/* Medina: la izquierda aprieta sobre la mano del herido, la derecha pasa la venda; cada tanto busca en el bolso */
function manAtiende(e, dt, nR, nL, qR, qL) {
  const h = e.act.her, H = h.g.H, t = RELOJ, g = e.g.inn, k = ida(t / 13 % 1, .4, .45, .52, .58); g.updateWorldMatrix(true, false); H.mR.updateWorldMatrix(true, false); _acP.copy(PALM3.R).applyMatrix4(H.mR.matrixWorld); g.worldToLocal(_acP);
  nL.copy(_acP); nL.y += .035; nL.x += .03; nL.z -= .02; manoPalma(qL, _acD.set(-.25, -.3, 1), _acN.set(0, -1, -.25), 1);
  const a = t * 2.3; nR.copy(_acP); nR.x += -.06 + Math.cos(a) * .055; nR.y += .1 + Math.sin(a) * .045; nR.z += -.03; nR.lerp(_acP.set(-.34, .2, .34), k); manoPalma(qR, _acD.set(.3, -.45, 1), _acN.set(.35, -1, 0), 0); DED.L = .35; DED.R = .75; return 3;
}
/* Paredes: la derecha en el manipulador (o probando la bobina mientras no hay línea), la izquierda sujeta la cinta */
const _tcA = [-.35, .915, .2], _tcL = [_tcA, [.05, .99, .1], _tcA, [-.2, .85, .22]];
function manTelegrafo(e, dt, nR, nL, qR, qL) {
  const G = MUN.tel, g = e.g.inn, t = RELOJ, tr = e.act.tr; g.updateWorldMatrix(true, false); let p = _tcA, y = 0; if (tr) { const m = t * 5.5, n = m | 0, r = (n * 7919 % 13) / 13; y = r > .3 && m - n < (r > .65 ? .75 : .35) ? -.014 : 0; }
  const P = e.act.p || (e.act.p = new T.Vector3(..._tcA)); if (!tr) { p = _tcL[(t / 2.6 | 0) % 4]; y = Math.sin(t * 7) * .004; } P.lerp(_acN.set(...p), Math.min(1, dt * 5)); _acP.copy(P); _acP.y += .012 + y; G.localToWorld(_acP); g.worldToLocal(_acP); _acD.set(.12, -.42, 1).normalize(); nR.copy(_acP).addScaledVector(_acD, -.085); manoPalma(qR, _acD, _acN.set(.25, -1, 0), 0);
  _acP.set(-.02, .8, .3); G.localToWorld(_acP); g.worldToLocal(_acP); nL.copy(_acP); manoPalma(qL, _acD.set(-.35, -.12, 1), _acN.set(0, -1, 0), 1); DED.R = .5; DED.L = .15; return 3;
}
/* venia: la punta de los dedos llega al borde de la visera desde afuera, con el codo levantado; antes la palma le tapaba la cara */
function manVenia(e, dt, nR, nL, qR, qL) {
  const q = e.act, C = _V.c, a = (q.t += dt, ida(q.t / 2.6, 0, .16, .8, 1)); _acD.set(.8, .5, .2).normalize(); _acP.set(-.075, .125, .12).applyQuaternion(GQ.hd).add(C); _acP.y += .47; _acP.addScaledVector(_acD, -.085); nR.set(-.27, -.42, .06).applyQuaternion(GQ.ch).add(C); nR.lerp(_acP, a); nL.set(.27, -.42, .05).applyQuaternion(GQ.ch).add(C);
  manoPalma(qR, _acP.set(.05, -1, .12).lerp(_acD, a), _acN.set(1, 0, 0).lerp(_acP.set(.45, -.75, .3), a), 0); manoPalma(qL, _acD.set(-.05, -1, .12), _acN.set(-1, 0, 0), 1); DED.R = lerp(.35, .04, a); DED.L = .35; if (q.t > 2.7) q.fin = 1; return 3;
}
{ const p0 = ponActo, q0 = quitaActo; ponActo = function (e, k, o) { p0(e, k, o); if (k === 'saluda' && e.act) e.manT = manVenia; return e; }; quitaActo = function (e) { if (e.manT === manVenia) e.manT = null; q0(e); }; }
/* va caminando hasta el lugar justo: la ruta termina medio paso más allá, así frena encima y no se desliza */
function alLugar(e, x, z, dt) { const dx = x - e.x, dz = z - e.z, d = hyp(dx, dz); e.medT = RELOJ + 3; if (d < .1) return 1; if (d < 1.6) { e.ruta = [[x + dx / d * .5, z + dz / d * .5]]; e.ri = 0; e.dx = x; e.dz = z; if (e.pgD !== undefined && d > e.pgD - .002) { if ((e.pgT = (e.pgT || 0) + dt) > .5) { e.pgT = 0; e.pgD = undefined; return d < .45; } } else e.pgT = 0; e.pgD = d; } else { e.pgD = undefined; if (!e.ruta || RELOJ > (e.pgR || 0)) { e.pgR = RELOJ + 1.2; e.dx = undefined; irA(e, x, z); } } e.ag = 0; return 0; }
const peligro = (e, r) => ENT.some((q) => !q.muerto && !q.fuera && enemigo(q.b, e.b) && hyp(q.x - e.x, q.z - e.z) < r);
function sueltaActo(e) { e.manT = null; quitaActo(e); if (e.colgada) descolgar(e); e.fijo = 0; e.mudo = 0; e.nS = null; }
function actoresPuesto() {
  actosPuesto(); const A = MUN.alt(24, 6) + .08, PY = MUN.alt(-6, 2) + .08, S = { t: 0, he: null, rx: 0, rz: -1, px: 0, pz: 0, v: 0, q: 0, sal: 0 };
  /* respaldo del herido y bolso del enfermero abierto a su lado */ { const b = modeloL('f_sacos'); b.position.set(22.22, A, 5); b.rotation.y = HP; MUN.g.add(b); const m = meshU([[gB, 0x6a5c3e, 0, .11, 0, 0, 0, 0, .34, .2, .17], [gB, 0x7a6b48, 0, .2, -.15, .9, 0, 0, .34, .02, .2], [gB, 0xe4ddcc, -.07, .22, .01, 0, .2, 0, .1, .06, .1], [gC, 0xeae4d6, .09, .24, 0, 0, 0, HP, .07, .1, .07]]); m.position.set(21.86, A, 5.42); m.rotation.y = .3; MUN.g.add(m); }
  MUN.anim.push((t, dt) => {
    if (typeof ESQ === 'undefined' || !ESQ || !ESQ.quiroga || !ESQ.paredes) return; S.t -= dt; if (!S.he) { S.he = ENT.find((e) => e.n === 'Heredia'); if (!S.he) return; S.he.suelo = 1; } const he = S.he, { medina: M, paredes: P, quiroga: Q, luna: U, ledesma: D } = ESQ;
    /* no se levanta curado de un balazo en el costado */ if (!he.muerto && he.modo !== 'sent') he.modo = 'sent';
    const lento = S.t <= 0; if (lento) S.t = .4;
    /* Medina */ if (M && !M.muerto) { const o = M.orden, va = o && o.t === 'def' && hyp(o.x - he.x, o.z - he.z) < 5.5 && !he.muerto; if (M.act && M.act.k === 'atiende') { if (lento) { if (!va || peligro(M, 9)) sueltaActo(M); else he.hp = Math.min(he.hpM * .95, he.hp + 6); } } else if (va && !M.toma && !(lento ? S.pm = peligro(M, 13) : S.pm) && alLugar(M, 21.38, 5.73, dt)) { M.x = 21.38; M.z = 5.73; M.yaw = PI; M.ruta = null; M.fijo = 1; levantaPose(M); ponActo(M, 'atiende', { mudo: 1 }); M.modoA = 'acto'; M.act.co = M.act.sa = 0; M.act.her = he; M.manT = manAtiende; apoyaArma(M, 20.6, A + .05, 5.95, 0, .5, HP); } }
    /* Paredes */ if (P && !P.muerto && MUN.tel) { const o = P.orden, va = o && o.t === 'def' && hyp(o.x + .9, o.z) < 5.2 && Math.abs(o.z) < 5; if (P.act && P.act.k === 'telegrafo') { if (VOZ.id === 'k1s') P.act.tr = 1; if (lento && (!va || peligro(P, 6))) sueltaActo(P); } else if (va && !P.toma && !(lento ? S.pp = peligro(P, 8) : S.pp) && alLugar(P, -.95, -.13, dt)) { P.x = -.95; P.z = -.13; P.y = PY; P.yaw = PI; P.ruta = null; P.fijo = 1; levantaPose(P); if (S.ban) MUN.g.remove(S.ban); const n = MUN.g.children.length; ponActo(P, 'telegrafo', { mudo: 1, pies: 'sent' }); S.ban = MUN.g.children[n]; P.modoA = 'acto'; P.act.sa = P.act.co = 0; P.act.tr = S.tr; P.manT = manTelegrafo; apoyaArma(P, .3, PY + .55, -.62, -1.25, .35, 0); } if (P.act) S.tr = P.act.tr; }
    if (JUG.st === 'pie' && JUEGO.fase === 0) marchaNoche(S, dt, [[Q, -1.7, 2.4, ['p_oscuridad', 'paso3', 'l_camina'], 0], [U, 1.9, 5.6, ['p_puntillas', 'c_agachado', 'c_seguido'], .55], [P, -2.9, -1.4, ['p_sigilo', 'c_neutro'], -1.1], [M, 2.2, -3.4, ['p_agachado', 'p_asalto', 'c_pesado', 'paso'], 2.4]]); else if (S.mar) { S.mar = 0; for (const e of [Q, U, P, M]) { e.vMax = 0; e.paso = 0; e.cauto = 0; e.sigilo = 0; if (e.orden && e.orden.marcha) e.orden = { t: 'seg', k: e.k, r: 6 }; } }
    if (JUEGO.fase > 0 && JUG.st === 'pie' && lento) centinelas([M, P, he]);
    /* la venia: primero el sargento, enseguida el teniente. Quedan con el arma al hombro y las manos libres para hablar */
    if (D && !D.muerto) { if (!S.sal) D.vMax = 2.3; if (D.modo === 'quieto' && JUG.st === 'cine' && !S.sal) { S.sal = 1; S.t0 = t; D.vMax = 0; for (const e of [Q, D]) if (e.toma) dejaToma(e); ponActo(Q, 'saluda', { mudo: 1 }); } if (S.sal === 1 && t - S.t0 > .55) { S.sal = 2; ponActo(D, 'saluda', { mudo: 1 }); } if (S.sal === 2 && VOZ.id === 'k1x' && VOZ.hasta - t > 1 && !Q.act) { /* contesta de frente: el «no» de captura lo dejaba mirando el piso */ S.sal = 3; if (Q.toma) dejaToma(Q); Q.q0 = 'q_neutro'; vida(Q, 'charla', { bucle: 0, seg: VOZ.hasta - t - .2, funde: .45, vel: .85 }); } if (S.sal) for (const e of [Q, D]) if (e.act && e.act.k === 'saluda' && e.act.fin) { e.act.co = 0; levantaPose(e); quitaActo(e); e.modo = e.modoA = 'quieto'; if (e === D && VOZ.id === 'k1w' && VOZ.hasta - t > .9) vida(e, 'charla', { bucle: 0, seg: VOZ.hasta - t - .2, funde: .45, vel: .9 }); } }
  });
}
/* de noche, por el monte: columna abierta que copia el paso del cabo, cada uno con su andar y su sector. Al parar, dos rodilla en tierra y dos de pie */
function marchaNoche(S, dt, L) {
  if (!S.mar) { S.mar = 1; S.px = JUG.x; S.pz = JUG.z; } const vx = (JUG.x - S.px) / dt, vz = (JUG.z - S.pz) / dt, v = Math.min(5, hyp(vx, vz)); S.px = JUG.x; S.pz = JUG.z; S.v += (v - S.v) * Math.min(1, dt * 3); if (S.v > .4 && v < 7 && v > .2) { const k = Math.min(1, dt * 1.2); S.rx += (vx / v - S.rx) * k; S.rz += (vz / v - S.rz) * k; const n = hyp(S.rx, S.rz) || 1; S.rx /= n; S.rz /= n; } S.q = S.v < .35 ? S.q + dt : 0; const yaw = Math.atan2(S.rx, S.rz);
  L.forEach(([e, l, f, paso, sec], i) => {
    if (!e || e.muerto || e.toma || e.act || !e.orden) return; if (e.orden.t === 'seg') e.orden = { t: 'def', x: e.x, z: e.z, r: 60, marcha: 1 }; if (!e.orden.marcha || e.obj) { e.vMax = 0; return; }
    const x = JUG.x + S.rx * f - S.rz * l * -1, z = JUG.z + S.rz * f + S.rx * l * -1, dx = x - e.x, dz = z - e.z, d = hyp(dx, dz), ad = dx * S.rx + dz * S.rz; e.orden.x = x; e.orden.z = z;
    if (S.q < .5 || d > 2.4) { if (!e.ruta && d > 1.1 || RELOJ > (e.maT || 0)) { e.maT = RELOJ + .6 + i * .06; e.dx = undefined; /* apunta un poco adelante para no frenar en cada tramo */ { const ad_ = S.q < .5 ? 1.2 + S.v * 1.1 : 0; irA(e, x + S.rx * ad_, z + S.rz * ad_); } } const w = d > 9 ? 4.2 : cl(S.v + ad * .45, .7, 3.4); e.vMax = (e.vMax || w) + (w - (e.vMax || w)) * Math.min(1, dt * 2); } else if (S.q > .5) e.ruta = null;
    const va = e.vf > .4; e.sigilo = 1; if (va && RELOJ > (e.paT || 0)) { /* el andar de los suyos cuya zancada queda más cerca de la velocidad */ let n = 0, m = .5; if (e.vf < 2.7) for (const k of paso) if (MV[k]) { const q = Math.abs(Math.log(e.vf / MV[k].v)) - (k === e.paso ? .12 : 0); if (q < m) { m = q; n = k; } } if (n !== e.paso) { e.paso = n; e.paT = RELOJ + 1.2; } } e.cauto = i ? 0 : 1; e.ag = va ? (i === 1 && e.vf < 1.7 ? 1 : 0) : S.q > 1.2 && (i === 1 || i === 3) ? 1 : 0; e.orden.yaw = yaw + sec;
    if (!va && S.q > .8 && S.q < .9 && i === 0) gesto(e, 'sena_alto');
  });
}
/* miradas a los costados en la marcha y en la guardia: barre su sector, se queda, vuelve al frente. Va después de mirada(), que solo atiende al que habla */
function ojea(e, dt) { const p = RELOJ * .23 + e.id * .61, k = p % 1, l = (Math.floor(p) + e.id) % 3; const a = l === 2 ? 0 : (l ? 1 : -1) * ida(k, .12, .3, .62, .82) * (e.orden && e.orden.marcha ? .95 : .7); e.ojY = (e.ojY || 0) + (a - (e.ojY || 0)) * Math.min(1, dt * 3.5); if (RELOJ > VOZ.hasta || Math.abs(e.mirY || 0) < .05) e.mirY = e.ojY; }
/* el que cuida sin novedad mira hacia afuera del puesto, apoya la rodilla un rato, se estira. Con alarma vuelve a lo suyo solo (ocioAlerta) */
function centinelas(no) { const paz = !ENT.some((e) => e.b === 'U' && !e.muerto && !e.en); for (const e of ENT) {
  if (e.b !== 'A' || e.muerto || no.includes(e) || e.en || e.modo || e.act || !e.orden || e.orden.t !== 'def') continue; e.guardia = paz ? 1 : 0; if (!paz || e.ruta || e.vf > .2 || e.obj || e.sup > .05) { e.guT = RELOJ + ra(2, 7); continue; }
  if (e.orden.yaw === undefined) e.orden.yaw = Math.atan2(e.x - 6, e.z - 8) + ((e.id * 5) % 7 - 3) * .17; if (e.rodT > RELOJ) { e.ag = 1; continue; } if (e.ag && !e.cub) e.ag = 0; if (RELOJ < (e.guT || 0) || e.lej > 45 || VOZ.hasta > RELOJ) continue; e.guT = RELOJ + ra(9, 20); if (R() < .45) { e.rodT = RELOJ + ra(6, 13); continue; } if (/_of$/.test(e.uni) || !libreToma(e)) continue; const n = azar(['estira', 'dolor_espalda', 'q_mira_arriba', 'arrodilla2', 'en_cuclillas']); if (n) { const cic = TOMAS[n].m || TOMAS[n].b, q = hacer(e, n, { bucle: cic ? 1 : 0, seg: ra(6, 11), quieto: 1, funde: .5, espejo: R() < .5 }); if (q) q.ocio = 1; }
} }
{ const m0 = mirada; mirada = function (e, dt) { m0(e, dt); if ((e.guardia || e.orden && e.orden.marcha) && !e.obj && !e.toma) ojea(e, dt); }; }
{ const m0 = mapaPuesto; mapaPuesto = function () { m0(); actoresPuesto(); }; }
