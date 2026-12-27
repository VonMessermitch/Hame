/* IA DE LOS BLINDADOS URUGUAYOS · P-28 uruguayos (bando U) que no conduce el jugador. Sigue siendo el mismo vehículo de 50 y 52: acá solo se envuelve
   buscaBlanco (qué ve y a quién elige), torretaP28 (cuándo y cuánto tira) y pasoVeh (cómo se mueve alrededor de la vía del guion).
   - Ve por mirillas: lo que no está delante de la torreta tarda más. Recuerda el último lugar visto y gira hacia el ruido o el golpe.
   - Elige por amenaza y los carros no se amontonan sobre el mismo blanco.
   - Maniobra con préstamos cortos (frenar, retroceder por su propia huella, ir al paso): la vía no se toca y cada vía tiene un tope de demora.
   IABL.on = 0 devuelve el comportamiento anterior. */
'use strict';
const IABL = {
  on: 1,
  k: 1, /* probabilidad de acierto contra la tropa: compensa que ahora frena para tirar */
  demora: 25, alto: 5, libre: 6, atras: 8, huella: 16, /* segundos de demora por vía, frenada máxima, marcha obligada después, metros para atrás */
  cur: null, n: { altos: 0, atras: 0, frente: 0, paso: 0, cede: 0, cubre: 0, memo: 0, mira: 0 }
};
const iablMio = (v) => IABL.on && v.b === 'U' && v.tipo === 'p28' && v.hp > 0 && v.est !== 'abandonado' && JUG.veh !== v && !enemigo(v.b, JUG.b) /* el que es enemigo del jugador (V) queda como era: su dificultad no se toca */;
const iablFalso = (k) => ({ x: 0, y: 0, z: 0, cub: null, modo: '', tuS: 0, agS: 0, inm: 1, [k]: 1 });   /* blanco que no es nadie: solo un lugar */
function iablDe(v) {
  return v.ia || (v.ia = { tb: 0, td: 0, tc: 0, tl: 0, mal: 0, actual: null, cand: null, candT: 0, mem: iablFalso('memo'), memDe: null, memT: -99, mira: iablFalso('mira'),
    ox: 0, oz: 0, oT: -99, gx: 0, gz: 0, gT: -99, gExp: 0, h: new Float32Array(IABL.huella * 2), hn: 0, hi: 0, px: v.x, pz: v.z,
    m: '', hasta: 0, libre: 0, ret: -99, deuda: 0, via: v.via, rod: null, ancla: null, vk: 0, vk0: undefined, puso: 0 });
}

/* ---------- oído y golpes: de dónde vino, nunca el punto justo */
{ const r0 = IA.ruido; IA.ruido = function (x, z, b) { r0(x, z, b); if (!IABL.on) return; for (const v of VEH) { if (!v.ia || !enemigo(v.b, b)) continue; const I = v.ia; if (RELOJ - I.oT < .8 && RELOJ >= I.oT) continue; const d = hyp(x - v.x, z - v.z); if (d > 3 && d < 60) { I.ox = x + ra(-3, 3); I.oz = z + ra(-3, 3); I.oT = RELOJ; } } }; }
{ const d0 = danoVeh; danoVeh = function (v, d, t, x, y, z, por) {
  const h = v.hp, r = d0.apply(this, arguments); if (v.hp < h && iablMio(v)) {
    const I = iablDe(v), u = v.ultDe, q = u && u.x !== undefined && RELOJ - u.t < 1 ? u : por && por.x !== undefined ? por : null;
    if (q) { I.gx = q.x + ra(-3, 3); I.gz = q.z + ra(-3, 3); I.gT = RELOJ; } else if (x !== undefined && hyp(x - v.x, z - v.z) > .4) { const l = 25 / hyp(x - v.x, z - v.z); I.gx = v.x + (x - v.x) * l; I.gz = v.z + (z - v.z) * l; I.gT = RELOJ; }
    if (t === 'expl') I.gExp = RELOJ;
  }
  return r;
}; }

/* ---------- a quién: peso de la amenaza sobre la distancia */
const IABL_N = 6, _iaO = new Array(IABL_N), _iaP = new Float64Array(IABL_N);
let _iaC = 0;
function iablAnota(o, p) { if (_iaC === IABL_N && p <= _iaP[IABL_N - 1]) return; let i = _iaC < IABL_N ? _iaC++ : IABL_N - 1; while (i && _iaP[i - 1] < p) { _iaO[i] = _iaO[i - 1]; _iaP[i] = _iaP[i - 1]; i--; } _iaO[i] = o; _iaP[i] = p; }
function iablAjeno(v, o) { for (const q of VEH) if (q !== v && q.ia && q.ia.actual === o && q.hp > 0 && q.b === v.b && RELOJ - q.objT < 1) return 1; return 0; }
function iablPeso(v, I, o, d, w) {
  let p = w * 40 / (20 + d); if (o === I.actual) p *= 1.35; if (iablAjeno(v, o)) p *= .45; return p;
}
const iablAlto = (o) => o.esVeh ? o.y + 1.1 : pecho(o);
function iablVe(v, o) { return veV(v, v.y + v.D.h * .9, o.x, o.esVeh ? o.y + 1.2 : pecho(o), o.z, o.caja); }
/* cuánto tarda en verlo: por las mirillas de la torreta, por los costados y atrás cuesta más */
function iablDemora(v, I, o) {
  const d = hyp(o.x - v.x, o.z - v.z), a = Math.atan2(o.x - v.x, o.z - v.z), s = Math.abs(angD(v.yaw + v.turY, a));
  let t = (s < .9 ? .05 : s < 1.9 ? .35 : .75) + d / 400; if (d < 12) t *= .5;
  if (RELOJ - I.gT < 4 && Math.abs(angD(a, Math.atan2(I.gx - v.x, I.gz - v.z))) < .7 || RELOJ - I.oT < 3 && Math.abs(angD(a, Math.atan2(I.ox - v.x, I.oz - v.z))) < .5) t *= .4;
  return t;
}
function iablPercibe(v, I) {
  _iaC = 0;
  for (const e of ENT) {
    if (e.muerto || e.fuera || e.rend || !enemigo(v.b, e.b)) continue; const d = hyp(e.x - v.x, e.z - v.z); if (d > 105) continue;
    let w = e.atC || e.cAt ? 6 : e.mg ? 3 : e.arma === 'fm' ? 2.2 : /_of$/.test(e.uni) ? 1.3 : 1; if (d < 22) w *= 2; const q = e.obj; if (q && RELOJ - e.objT < 2 && q.b === v.b) w *= 1.5;
    iablAnota(e, iablPeso(v, I, e, d, w));
  }
  for (const o of VEH) if (o.hp > 0 && enemigo(v.b, o.b) && o.est !== 'abandonado') { const d = hyp(o.x - v.x, o.z - v.z); if (d <= 105) iablAnota(o, iablPeso(v, I, o, d, o.tipo === 'auto' ? 3.5 : o.D.arma === 'canon' ? 2 : .8)); }
  let m = null; for (let i = 0; i < _iaC; i++) if (iablVe(v, _iaO[i])) { m = _iaO[i]; break; }
  for (let i = 0; i < _iaC; i++) _iaO[i] = null;
  if (m && m !== I.actual) { /* lo nuevo tarda en entrar; mientras, sigue con el que tenía */
    if (I.cand !== m) { I.cand = m; I.candT = RELOJ + iablDemora(v, I, m); }
    if (RELOJ < I.candT && I.candT - RELOJ < 2) { const a = I.actual; m = a && !a.muerto && !a.fuera && !a.rend && !(a.hp <= 0) && enemigo(v.b, a.b) && iablVe(v, a) ? a : null; }
  }
  if (m) {
    I.actual = m; I.cand = null; v.obj = m; v.objT = RELOJ; const M = I.mem; M.x = m.x; M.z = m.z; M.y = iablAlto(m) - 1.2; I.memDe = m; I.memT = RELOJ; return;
  }
  I.actual = null;
  const de = I.memDe, edad = RELOJ - I.memT, M = I.mem;
  /* fuego sobre donde lo vio por última vez: solo si hasta ahí no hay pared y queda tambor */
  if (de && !de.muerto && !de.fuera && !de.rend && !(de.hp <= 0) && !de.esVeh && edad >= 0 && edad < 3.5 && (!v.tam || v.tam.b > 60) && hyp(M.x - v.x, M.z - v.z) < 70 && veV(v, v.y + v.D.h * .9, M.x, M.y + 1.2, M.z)) {
    if (v.obj !== M) IABL.n.memo++; v.obj = M; v.objT = RELOJ - 1.6; return;   /* con objT viejo no frena por él (50) */
  }
  const g = RELOJ - I.gT, o = RELOJ - I.oT;
  if (g >= 0 && g < 4 || o >= 0 && o < 3) { const F = I.mira, k = g >= 0 && g < 4; F.x = k ? I.gx : I.ox; F.z = k ? I.gz : I.oz; F.y = v.y + .4; if (v.obj !== F) IABL.n.mira++; v.obj = F; v.objT = RELOJ - 1.6; return; }
  v.obj = null;   /* como antes: sin nadie a la vista no le tira a nadie */
}
{ const b0 = buscaBlanco; buscaBlanco = function (v, dt, jug) {
  if (jug || !iablMio(v)) return b0(v, dt, jug); const I = iablDe(v);
  if (RELOJ < I.tb && I.tb - RELOJ < 1) { if (v.obj && v.obj === I.actual && !v.obj.muerto && !v.obj.fuera && !v.obj.rend) v.objT = RELOJ; return; }
  I.tb = RELOJ + .3 + (v.id % 5) * .012; iablPercibe(v, I);
}; }

/* ---------- el fuego: ráfagas según la distancia; nada contra el parapeto ni con un amigo en el medio */
function iablTapado(v, b) {
  const s = Math.sin(v.yaw + v.turY), c = Math.cos(v.yaw + v.turY), ox = v.x + s * 1.1, oy = v.y + v.D.h * .85, oz = v.z + c * 1.1, by = iablAlto(b), dx = b.x - ox, dy = by - oy, dz = b.z - oz, L = hyp(dx, dy, dz) || 1;
  const a = v.caja.ray; v.caja.ray = 0; const corto = Math.min(3.5, L - 1.5), t = corto > .3 && rayo(ox, oy, oz, dx / L, dy / L, dz / L, corto, v.caja) < corto - .05; v.caja.ray = a;
  return t || tapaAmigo(v, ox, oy, oz, b.x, by, b.z);
}
function iablTira(v, dt, jug, t0) {
  const I = iablDe(v), mudo = v.mudo, raf0 = v.raf;
  if (v.obj && v.obj.g && !v.obj.esVeh && (v.obj.rend || !enemigo(v.b, v.obj.b))) v.obj = null;   /* se rindió: alto el fuego */
  const b = v.obj;
  if (b) { if (RELOJ >= I.tl || I.tl - RELOJ > 1) { I.tl = RELOJ + .15; I.mal = b.mira ? 0 : iablTapado(v, b); } if (b.mira || I.mal) v.mudo = 1; }
  IABL.cur = v; t0(v, dt, jug); IABL.cur = null; v.mudo = mudo; if (I.mal && b) v.raf = 0;
  if (!b) return; const d = hyp(b.x - v.x, b.z - v.z);
  if (raf0 <= 0 && v.raf > 0) { /* ráfaga nueva */
    const n = b.memo ? 4 + R() * 3 : d > 55 ? 6 + R() * 4 : d > 25 ? 9 + R() * 6 : 14 + R() * 6; v.raf = Math.max(1, (n | 0) - 1);
  } else if (raf0 > 0 && v.raf <= 0) v.cdT = b.memo ? ra(2, 3) : d > 55 ? ra(1.3, 2.1) : d < 25 ? ra(.7, 1.3) : ra(1, 2);
  /* economía: con poco tambor y nadie encima, cambia antes de quedarse corto */
  if (v.tam.b < 25 && d > 35 && v.raf <= 0) cambiaTambor(v);
}
{ const t0 = torretaP28; torretaP28 = function (v, dt, jug) { if (jug || !iablMio(v)) return t0(v, dt, jug); iablTira(v, dt, jug, t0); }; }
{ const p0 = tiroNPC; tiroNPC = function (e, ox, oy, oz, tx, ty, tz, prob, dano, b, bl) {
  if (e && e === IABL.cur) { if (bl && bl.memo) { bl = null; prob = 0; } else prob *= IABL.k; }
  return p0(e, ox, oy, oz, tx, ty, tz, prob, dano, b, bl);
}; }

/* ---------- la maniobra */
/* un punto de la propia huella, al menos a L metros: por ahí ya pasó, así que se puede volver */
function iablAtras(v, I, L) {
  const s = Math.sin(v.yaw), c = Math.cos(v.yaw); let x, z, ok = 0;
  for (let k = 1; k <= I.hn; k++) { const i = (I.hi - k + IABL.huella) % IABL.huella, X = I.h[i * 2], Z = I.h[i * 2 + 1]; if ((X - v.x) * s + (Z - v.z) * c > -2.8) continue; if (hyp(X - v.x, Z - v.z) > L + 3) break; x = X; z = Z; ok = 1; if (hyp(X - v.x, Z - v.z) >= L) break; }
  return ok && libreVeh(v, x, z, v) ? [x, z] : null;
}
function iablSuelta(v, I) { if (I.rod && v.rod === I.rod) v.rod = null; I.rod = null; }
function iablPasa(v, I, m, seg) { I.m = m; I.hasta = RELOJ + seg; }
function iablSigue(v, I, libre) { iablSuelta(v, I); I.m = ''; I.libre = RELOJ + libre; I.ancla = null; }
/* ¿se mete delante de un compañero que está tirando? */
function iablCruza(v) {
  const k = sgn(v.v) * 4, hx = v.x + Math.sin(v.yaw) * k, hz = v.z + Math.cos(v.yaw) * k;
  for (const o of VEH) { if (o === v || o.b !== v.b || !(o.raf > 0) || !o.obj || o.hp <= 0) continue; const D = hyp(o.obj.x - o.x, o.obj.z - o.z) || 1, ux = (o.obj.x - o.x) / D, uz = (o.obj.z - o.z) / D, t = (hx - o.x) * ux + (hz - o.z) * uz; if (t > 1 && t < D && Math.abs((hx - o.x) * uz - (hz - o.z) * ux) < 1.9 && Math.abs((v.x - o.x) * uz - (v.z - o.z) * ux) >= 1.9) return 1; }
  return 0;
}
/* uno fija y otro avanza: si un compañero cercano ya está detenido tirando, éste sigue */
function iablOtroFija(v) { for (const o of VEH) if (o !== v && o.b === v.b && o.hp > 0 && o.ia && o.ia.m === 'alto' && hyp(o.x - v.x, o.z - v.z) < 30) return 1; return 0; }
function iablPie(v) { const s = Math.sin(v.yaw), c = Math.cos(v.yaw); for (const e of ENT) { if (e.muerto || e.fuera || e.b !== v.b || !e.arma) continue; const x = e.x - v.x, z = e.z - v.z, f = x * s + z * c; if (f < -1 && f > -14 && Math.abs(x * c - z * s) < 8 && e.vf > .5) return 1; } return 0; }
/* la tropa propia que está al lado se arrima detrás del casco, del lado opuesto al fuego (préstamo de orden, como en 45m) */
function iablCasco(v, q) {
  const D = hyp(q.x - v.x, q.z - v.z) || 1, ux = (q.x - v.x) / D, uz = (q.z - v.z) / D, a = huellaV(v, ux, uz)[0] + .8; let n = 0;
  for (const e of ENT) {
    if (n >= 3) break; if (e.b !== v.b || e.mnd && RELOJ < e.mnd.hasta || hyp(e.x - v.x, e.z - v.z) > 9 || !mandoTropa(e, v)) continue;
    const l = (n - 1) * .85, x = v.x - ux * a - uz * l, z = v.z - uz * a + ux * l, p = { x, z, y: e.y }; empuja(p, .33, 1.6); if (Math.abs(p.x - x) + Math.abs(p.z - z) > .15) continue;
    if (e.cub) { e.cub.oc = null; e.cub = null; } e.dx = undefined; e.mnd = { t: 'def', x, z, r: 1, hasta: RELOJ + 4 }; n++; IABL.n.cubre++;
  }
}
function iablDecide(v, I) {
  const A = v.tam, a = I.actual, anda = v.via && v.vi < v.via.length, w = anda && v.via[v.vi];
  if (a && RELOJ >= I.tc) { I.tc = RELOJ + 2.5; if (Math.abs(v.v) < .5 && hyp(a.x - v.x, a.z - v.z) < 60) iablCasco(v, a); }
  /* no se toca: orden del guion, carro que es objetivo del jugador, marcha atrás guionada, el jugador encima */
  const quieto = v.est !== 'ok' || v.mudo || v.man > 0 /* se está destrabando (52d) */ || v.intocable || w && w[2] === 'r' || JUG.st === 'cine' || !v.plan && v.rod && v.rod.length && v.rod !== I.rod || JUG.st === 'veh' && JUG.veh && hyp(JUG.veh.x - v.x, JUG.veh.z - v.z) < 10;
  if (quieto) { if (I.m) iablSigue(v, I, 3); return; }
  const d = a ? hyp(a.x - v.x, a.z - v.z) : 999, av = v.averia, mal = v.hp < v.hpM * .4 || av && (av.motor > .5 || av.rodado > .5 || av.tirador > .5), golpe = RELOJ - I.gT < 3 && RELOJ >= I.gT;
  const pesado = a && a.esVeh && a.D.arma === 'canon' && d < 70 || RELOJ - I.gExp < 2.5 && RELOJ >= I.gExp, encima = a && !a.esVeh && (d < 9 || (a.atC || a.cAt) && d < 20), seco = A && A.rec > 0 && d < 30;
  if (I.m === 'alto') { if (RELOJ > I.hasta || RELOJ - I.memT > 1.5 || A && A.rec > 0 && !encima) iablSigue(v, I, IABL.libre); else if (pesado || encima) I.m = ''; else return; }
  else if (I.m === 'paso') { if (RELOJ > I.hasta || pesado || encima) iablSigue(v, I, 3); else return; }
  else if (I.m) return;   /* las otras terminan solas en iablPaso */
  if (I.deuda >= IABL.demora) return;
  const parado = !anda; if (parado && (!v.viaA || JUG.st === 'pie' && hyp(JUG.x - v.x, JUG.z - v.z) < 12)) return;
  if (RELOJ < I.libre && I.libre - RELOJ < 20 && !pesado && !encima) return;   /* lo urgente no espera */
  /* mientras la conducción sigue su propio camino (v.plan) se puede frenar, pero no mandarlo a otro lado */
  if (!v.plan && RELOJ - I.ret > 12 && (pesado || encima || seco || mal && (golpe || d < 30))) {
    const p = iablAtras(v, I, mal ? IABL.atras + 3 : IABL.atras);
    if (p) { I.ancla = parado ? [v.x, v.z] : null; v.rod = I.rod = [[p[0], p[1], 'r']]; iablPasa(v, I, 'atras', 6); I.ret = RELOJ; IABL.n.atras++; return; }
  }
  if (parado || RELOJ < I.libre && I.libre - RELOJ < 20) return;
  /* el frente a la amenaza: unos metros de arco hacia ella, si hay lugar */
  if (!v.plan && (golpe || a && a.esVeh) && d < 70) { const x = a ? a.x : I.gx, z = a ? a.z : I.gz, g = angD(v.yaw, Math.atan2(x - v.x, z - v.z)); if (Math.abs(g) > 1 && Math.abs(g) < 2.4) { const h = v.yaw + sgn(g) * .55, X = v.x + Math.sin(h) * 4, Z = v.z + Math.cos(h) * 4; if (libreVeh(v, X, Z, v)) { v.rod = I.rod = [[X, Z]]; iablPasa(v, I, 'frente', 4); IABL.n.frente++; return; } } }
  if (a && d > 8 && d < 55 && (!A || A.rec <= 0 && A.b > 0) && !iablOtroFija(v)) { iablPasa(v, I, 'alto', ra(2.5, IABL.alto)); IABL.n.altos++; return; }
  if (RELOJ - I.memT < 8 && iablPie(v)) { iablPasa(v, I, 'paso', 3); IABL.n.paso++; }
}
function iablPaso(dt) {
  for (const v of VEH) {
    if (!iablMio(v)) { if (v.ia && v.ia.rod) { iablSuelta(v, v.ia); v.ia.m = ''; } continue; }
    const I = iablDe(v);
    if (v.via !== I.via) { I.via = v.via; I.deuda = 0; if (I.m) iablSigue(v, I, 2); }
    /* huella: un punto cada metro y medio; si el guion lo movió de golpe, se borra */
    const m = hyp(v.x - I.px, v.z - I.pz); if (m > 5) { I.hn = 0; I.px = v.x; I.pz = v.z; if (I.m) iablSigue(v, I, 2); } else if (m > 1.5) { if (v.v > 0) { I.h[I.hi * 2] = I.px; I.h[I.hi * 2 + 1] = I.pz; I.hi = (I.hi + 1) % IABL.huella; if (I.hn < IABL.huella) I.hn++; } else if (I.hn) { I.hn--; I.hi = (I.hi - 1 + IABL.huella) % IABL.huella; } I.px = v.x; I.pz = v.z; }
    if (RELOJ >= I.td || I.td - RELOJ > 1) { I.td = RELOJ + .4 + (v.id % 5) * .016; iablDecide(v, I); }
    const vuelta = I.rod && !(v.rod && v.rod.length);
    if (I.m === 'atras') { if (vuelta || RELOJ > I.hasta) { iablSuelta(v, I); iablPasa(v, I, 'tapado', ra(1.5, 3)); } else if (v.rod !== I.rod) iablSigue(v, I, 3); }
    else if (I.m === 'tapado') { if (RELOJ > I.hasta) { if (I.ancla) { v.rod = I.rod = [I.ancla]; iablPasa(v, I, 'vuelve', 8); I.ancla = null; } else iablSigue(v, I, IABL.libre + 1); } }
    else if (I.m === 'frente' || I.m === 'vuelve') { if (vuelta || RELOJ > I.hasta || v.rod !== I.rod) iablSigue(v, I, IABL.libre); }
    else if (I.m === 'cede') { if (RELOJ > I.hasta) iablSigue(v, I, 1); }
    else if (!I.m && Math.abs(v.v) > .5 && I.deuda < IABL.demora && !(v.man > 0) && (v.plan || !(v.rod && v.rod.length)) && iablCruza(v)) { iablPasa(v, I, 'cede', 1.4); IABL.n.cede++; }
    if (I.m) I.deuda += dt * (I.m === 'paso' ? .6 : 1);
    /* el freno es un préstamo: vk se pone solo mientras corre pasoVeh */
    const k = I.m === 'alto' || I.m === 'tapado' || I.m === 'cede' ? .001 : I.m === 'paso' ? .3 : I.m === 'frente' ? .45 : 0;
    if (k) { I.vk0 = v.vk; v.vk = I.m === 'paso' || I.m === 'frente' ? (v.vk || 1) * k : k; I.puso = 1; }
  }
}
/* frenado por la IA no es estar trabado: que la conducción no arranque a destrabarlo ni le corra el reloj del tramo */
if (typeof uruAtasco === 'function') { const a0 = uruAtasco; uruAtasco = function (v, ac, dt) { const I = v.ia; if (IABL.on && I && I.puso && I.m !== 'paso' && I.m !== 'frente') { ac = 0; v.quiso = 0; v.wpT += dt; } a0(v, ac, dt); }; }
{ const p0 = pasoVeh; pasoVeh = function (dt) { if (!IABL.on) { for (const v of VEH) if (v.ia && v.ia.rod) { iablSuelta(v, v.ia); v.ia.m = ''; } return p0(dt); } iablPaso(dt); p0(dt); for (const v of VEH) if (v.ia && v.ia.puso) { v.vk = v.ia.vk0; v.ia.puso = 0; } }; }
