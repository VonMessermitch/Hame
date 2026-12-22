/* ANIMACIÓN · cada articulación es un resorte: las poses son metas y el cuerpo llega con peso, se pasa y vuelve.
   Ataques por claves (anticipación, impacto, arrastre, vuelta), marcha sin patinar, golpes con dirección y muertes distintas.
   L<0 pierna adelante · K>0 rodilla · AR/AL<0 brazo adelante y arriba · ER/EL<0 codo · BX>0 inclina · CY<0 hombro derecho atrás · Y altura · RX vuelco */
'use strict';
const GDL = ['L1', 'L2', 'K1', 'K2', 'AR', 'AL', 'ER', 'EL', 'ARY', 'ALY', 'BY', 'BX', 'BZ', 'HX', 'HY', 'Y', 'RX', 'CY'], GD0 = { BY: .8 }, g0 = (o, n) => o[n] === undefined ? GD0[n] || 0 : o[n];
const mezcla = (a, b, k) => { const o = {}; for (const n of GDL) o[n] = lerp(g0(a, n), g0(b, n), k); return o; }, espejo = (o) => { const p = Object.assign({}, o), s = (a, b) => { p[a] = g0(o, b); p[b] = g0(o, a); }; s('L1', 'L2'); s('K1', 'K2'); s('AR', 'AL'); s('ER', 'EL'); p.ARY = -g0(o, 'ALY'); p.ALY = -g0(o, 'ARY'); p.CY = -g0(o, 'CY'); p.BZ = -g0(o, 'BZ'); p.HY = -g0(o, 'HY'); return p; };
/* guardias */
const GUARDIA = { AR: -.95, ER: -.95, AL: -.75, EL: -1.05, L2: -.34, K2: .46, L1: .24, K1: .4, BX: .1, BY: .78, Y: -.06, CY: -.22 };
const AGAZAPO = { L1: -.75, L2: -.85, K1: 1.4, K2: 1.4, AR: -.75, AL: -.6, ER: -1.0, EL: -.9, BX: .58, HX: -.45, BY: .66, Y: -.17 };
/* claves: 0 arranque · 1 fin de la anticipación · 2 impacto · 3 arrastre · 4 vuelta a la guardia */
const ESTOCADA = { L2: -.7, K2: .62, L1: .52, K1: .2, Y: -.13 }, ATQ = {
  tajo: [{ AR: -2.55, ARY: -.4, ER: -1.15, AL: -.95, EL: -.7, CY: -.7, BX: -.14, BZ: -.07, L2: -.3, K2: .3, L1: .34, K1: .4, Y: -.05 }, { ...ESTOCADA, AR: -1.2, ARY: .3, ER: -.12, AL: .1, EL: -.9, CY: .45, BX: .34 }, { ...ESTOCADA, AR: -.3, ARY: .75, ER: -.25, AL: .4, EL: -.7, CY: .85, BX: .5, BZ: .08 }],
  escudazo: [{ AL: -.55, EL: -1.7, AR: -.5, ER: -1.2, CY: .6, BX: -.08, L2: -.2, K2: .45, L1: .25, K1: .5, Y: -.09 }, { ...ESTOCADA, AL: -1.45, EL: -.3, AR: .2, ER: -1, CY: -.6, BX: .36 }, { ...ESTOCADA, AL: -1.3, EL: -.5, AR: .3, ER: -.9, CY: -.75, BX: .42 }],
  empuje: [{ AR: -.75, AL: -.75, ER: -1.75, EL: -1.75, BX: -.22, L2: -.2, K2: .4, L1: .3, K1: .4, Y: -.07 }, { ...ESTOCADA, AR: -1.55, AL: -1.55, ER: -.06, EL: -.06, BX: .4 }, { ...ESTOCADA, AR: -1.4, AL: -1.4, ER: -.2, EL: -.2, BX: .5 }],
  maza: [{ AR: -2.8, AL: -2.6, ARY: .15, ALY: -.25, ER: -.75, EL: -.75, BX: -.34, HX: .22, CY: -.25, L2: -.15, K2: .2, L1: .3, K1: .5, Y: -.05 }, { AR: -.85, AL: -.85, ER: -.12, EL: -.12, BX: .72, HX: -.5, L2: -.75, K2: .85, L1: .45, K1: .4, Y: -.18, CY: .1 }, { AR: -.55, AL: -.55, ER: -.2, EL: -.2, BX: .86, HX: -.55, L2: -.78, K2: .95, L1: .45, K1: .5, Y: -.22, CY: .15 }],
  lanza: [{ AR: .3, ER: -1.35, AL: -.95, EL: -.8, CY: -.6, BX: -.06, L2: -.3, K2: .3, L1: .4, K1: .45, Y: -.06 }, { ...ESTOCADA, AR: -1.45, ER: -.08, AL: -.4, EL: -1.1, CY: .55, BX: .4 }, { ...ESTOCADA, AR: -1.35, ER: -.15, AL: -.2, EL: -1.1, CY: .62, BX: .46 }],
  garra: [{ AR: -2.35, ARY: -.55, ER: -1, AL: -1.1, EL: -.8, BX: .34, CY: -.65, HX: -.35, L1: -.85, K1: 1.6, L2: -.6, K2: 1.4, Y: -.25, BY: .66 }, { AR: -1.35, ARY: .45, ER: -.1, AL: -.2, EL: -.6, BX: .7, CY: .55, HX: -.65, L1: .6, K1: .3, L2: -.85, K2: .7, Y: -.04, BY: .7 }, { AR: -.55, ARY: .85, ER: -.25, AL: .3, EL: -.5, BX: .85, CY: .95, HX: -.7, L1: .5, K1: .5, L2: -.85, K2: 1, Y: -.16, BY: .68 }],
  tiro: [{ L2: -.36, K2: .3, L1: .3, K1: .2, CY: -.4, BX: .03, Y: -.05 }, { L2: -.36, K2: .3, L1: .3, K1: .2, CY: -.4, BX: -.02, Y: -.05 }, { L2: -.3, K2: .35, L1: .3, K1: .3, CY: -.3, BX: .1, HX: .25, Y: -.06 }]
}; ATQ.empujon = ATQ.empuje; ATQ.golpe = ATQ.maza;
const AVANCE = { tajo: .45, garra: .9, lanza: .55, escudazo: .6, empuje: .5, empujon: .6, maza: .5, golpe: .4 };
function poseAtaque(e, base) { const a = e.atk.d, K = ATQ[e.atk.n] || ATQ.tajo, t = e.atk.t + .045, w = a.w, h = a.h, s = h + .17, f = h + .17 + (a.t - h - .17) * .3, m = (o) => e.atk.esp ? espejo(o) : o; if (t < w) return mezcla(base, m(K[0]), tramo(t, 0, w * .8)); if (t < h) return mezcla(m(K[0]), m(K[1]), Math.pow(cl((t - w) / (h - w), 0, 1), 1.6)); if (t < s) return mezcla(m(K[1]), m(K[2]), tramo(t, h, s)); if (t < f) return m(K[2]); return mezcla(m(K[2]), base, tramo(t, f, a.t)); }

/* ------------------------------------------------------------------ marcha: la fase avanza lo que avanza el pie apoyado, así no patina */
const PASOS = { kirrik: { a: 1.25, k: 1.5, tw: .28, sal: .09 }, desollado: { a: 1.1, k: 1.3, tw: .3, sal: .05, cojo: 1 }, drunvak: { bz: .085, tw: .2 }, bharuk: { bz: .1, tw: .24, br: .7, bx: .1 }, seklag: { tw: .16 }, durmiente: { duro: 1, tw: .05, br: .3 }, vigia: { duro: 1, bz: .06, tw: .08, br: .35 }, compa: { tw: .17 } };
const zancada = (v) => cl(.2 + v * .125, .22, .82);
function marcha(e, v) {
  const C = PASOS[e.tipo] || PASOS.compa, a = zancada(v) * (C.a || 1) * .92, c = cl((v - 2.6) / 1.6, 0, 1); let ph = e.ph; if (C.duro) ph += Math.sin(ph * 2) * .28; /* la piedra se frena en cada apoyo */ const s = Math.sin(ph), q = Math.cos(ph), rod = (p) => .1 * a + Math.max(0, Math.sin(p - 1)) * a * (1.35 + c * .75) * (C.k ? 1.1 : 1), co = C.cojo ? .55 : 1, br = (.3 + c * .42) * (C.br || 1);
  return { L1: s * a - .06 * c, L2: -s * a * co - .06 * c, K1: rod(ph), K2: rod(ph + PI) * co + (C.cojo ? .12 : 0), AR: -s * br - c * .1, AL: s * br - c * .1, ER: -.32 - c * .85 - Math.max(0, s) * .2, EL: -.32 - c * .85 - Math.max(0, -s) * .2, ARY: .06 * c, ALY: -.06 * c, BX: .05 + c * .17 + (C.bx || 0), BZ: q * (C.bz || .03) + (C.cojo ? s * .07 : 0), CY: s * (C.tw || .15) * (1 + c * .5), HX: -.03 - c * .1, BY: .8, Y: -(1 - Math.cos(a * s)) * .62 + (C.sal || 0) * c * Math.abs(q) };
}
/* ------------------------------------------------------------------ qué postura corresponde */
function poseDe(e, v) {
  const t = e.t, tp = e.tipo, enc = tp === 'kirrik' || tp === 'desollado', n = Math.sin(t * 1.25 + e.id), id = e.id * 1.7;
  if (e.st === 'caido') return { Y: -.55, L1: -1.5, K1: 1.7, L2: .2, K2: 1.5, BX: .8 + Math.sin(t * 2) * .06, BZ: Math.sin(t * .8) * .05, HX: .4, AR: -.7, AL: -.9, ER: -.7, EL: -.7 };
  if (e.st === 'dormido') return tp === 'vigia' ? { AR: -.12, AL: -.12, ER: -.3, HX: .3 } : tp === 'durmiente' ? { Y: -.5, L1: -1.55, K1: 1.6, L2: .05, K2: 1.5, BX: .12, HX: .45, AR: -.6, AL: -.6, ER: -.9, EL: -.9 } : { L1: -1.2, L2: -1.2, K1: 1.9, K2: 1.9, AR: -.6, AL: -.6, ER: -1, EL: -1, BX: .8 + n * .03, HX: .3, BY: .55, Y: -.35 };
  if (e.aturd > 0) { /* se va para atrás buscando el piso con el pie */ const k = Math.sin(t * 9 + id); return { BX: enc ? .1 : -.26 + k * .06, BZ: Math.sin(t * 5 + id) * .1, AR: -.75 + k * .25, AL: -.6 - k * .25, ARY: -.5, ALY: .5, ER: -.55, EL: -.55, HX: enc ? -.5 : -.25, HY: k * .3, L1: .42, K1: .5, L2: -.24, K2: .5, Y: -.1, BY: enc ? .68 : .79, CY: k * .15 }; }
  if (e.ciego > 0) return { AR: -2.15, AL: -1.7, ARY: .6, ALY: -.5, ER: -1.5, EL: -1.5, BX: -.12 + (enc ? .4 : 0) + n * .06, HX: .35, HY: .5 + Math.sin(t * 6) * .25, L1: .35, K1: .45, L2: -.15, K2: .4, Y: -.08, CY: .35, BY: enc ? .68 : .79 };
  if (e.st === 'cura') return { Y: -.5, L1: -1.5, K1: 1.6, L2: .05, K2: 1.5, BX: .5, HX: .3, AR: -1.1 + Math.sin(t * 5) * .15, AL: -1.1 + Math.cos(t * 5) * .1, ER: -.5, EL: -.5 };
  if (e.st === 'aviso') { const g = Math.max(0, Math.sin(t * 6)); return { AR: -1.5 - g * .8, ER: -.7, AL: -.75, EL: -1.1, HX: -.12, BX: .04 + g * .1, CY: -.2 + g * .2, L2: -.25, K2: .3, L1: .2, K1: .25, Y: -.03 }; }
  let P; const mov = tramo(v, .12, .5);
  if (enc) {
    const tic = Math.pow(Math.max(0, Math.sin(t * .83 + id) * Math.sin(t * 2.9 + id)), 6); P = { ...AGAZAPO, BX: .58 + n * .03, HY: Math.sin(t * .9 + id) * .7 + tic * .5, HX: -.42 + tic * .5, BZ: tic * .16, CY: Math.sin(t * .6 + id) * .12 };
    if (tp === 'kirrik') { /* olfatea y se rasca */ const o = Math.sin(t * .41 + id); if (o > .72 && !e.combate) { P.HX = -.7 + Math.sin(t * 11) * .09; P.BX = .42; P.Y = -.1; } else if (o < -.8 && !e.combate) { P.AL = -1.9; P.EL = -2 + Math.sin(t * 16) * .22; P.HY = -.4; } } else P.AR -= tic * .5;
    if (e.combate) { P.AR = -1.15 + n * .1; P.AL = -1.0 - n * .1; P.HY = 0; P.L1 = -.5; P.L2 = -.95; }
  } else if (e.combate || e.st === 'huye' && 0) { P = { ...GUARDIA, BX: .1 + n * .025, Y: -.06 + Math.sin(t * 2.6 + id) * .012, AR: -.95 + n * .06, AL: -.75 - n * .05 }; if (tp === 'durmiente') { P.AR = -1; P.ER = -.7; } if (tp === 'vigia') { P.AR = P.AL = -.45; P.ER = P.EL = -.5; } }
  else { const o = Math.sin(t * .23 + id), pe = tramo(Math.abs(o), .2, .6) * Math.sign(o); /* cambia el peso de pierna */ P = { AR: .05 + n * .03, ER: -.24, AL: .05 - n * .02, EL: -.24, ARY: -.08, ALY: .08, BX: .03 + n * .022, BZ: pe * .035, HY: Math.sin(t * .37 + id) * .5, HX: Math.sin(t * .29 + id) * .08, L1: pe > 0 ? -.12 * pe : 0, K1: pe > 0 ? .24 * pe : 0, L2: pe < 0 ? .12 * pe : 0, K2: pe < 0 ? -.24 * pe : 0, CY: Math.sin(t * .37 + id) * .1 }; if (tp === 'vigia' || tp === 'durmiente') P.HY *= .5; if (tp === 'drunvak' && Math.sin(t * .31 + id) > .86) { P.AL = -1.7; P.EL = -1.9; P.HY = -.3; } }
  if (mov > 0) { const W = marcha(e, v); if (enc) { W.BX = .6 + (W.BX - .05) * .6; W.HX = -.55; W.BY = .67; W.L1 -= .35; W.L2 -= .35; W.K1 += .55; W.K2 += .55; W.Y -= .1; W.AR = -.95 + W.AR * 1.3; W.AL = -.95 + W.AL * 1.3; if (tp === 'desollado' && e.combate) { W.AR = -1.45 + W.AR * .25; W.AL = -1.2 + W.AL * .25; W.ER = W.EL = -.35; } } else if (e.combate || tp === 'durmiente') { const s = W.AR; W.AR = -1.0 + s * .3; W.ER = -.85; W.AL = -.75 - s * .25; W.EL = -1; } P = mezcla(P, W, mov); }
  if (e.atk) P = poseAtaque(e, P);
  if (e.gri > 0) { /* aviso al ver al enemigo: pecho afuera, brazos abiertos */ const k = Math.sin(cl(e.gri / .7, 0, 1) * PI) * .85, G = tp === 'vigia' || tp === 'durmiente' ? { ...P, AR: -.5, AL: -.5, BX: .15, HX: -.15 } : { ...P, AR: -1.2, AL: -1.0, ARY: -1.1, ALY: 1.1, ER: -.6, EL: -.6, BX: g0(P, 'BX') - .32, HX: -.35, HY: 0, CY: 0 }; P = mezcla(P, G, k); }
  return P;
}
/* ------------------------------------------------------------------ muertes */
const CAIDA_ = { atras: .62, frente: .7, rodillas: 1.35, lado: .8 };
function poseMuerte(e) {
  const m = e.muerte || 'atras', t = e.stT, T_ = CAIDA_[m] * (e.C.masa > 2 ? 1.35 : 1), k = Math.pow(cl(t / T_, 0, 1), 2.3), b = t > T_ ? Math.exp(-(t - T_) * 7) * Math.sin((t - T_) * 17) * .07 : 0;
  if (m === 'rodillas') { const r = tramo(t, 0, T_ * .38), c = Math.pow(cl((t - T_ * .55) / (T_ * .45), 0, 1), 2.2); return { RX: c * 1.47 - b, Y: -.46 * r * (1 - c), piso: c, L1: lerp(.02 * r, .1, c), L2: lerp(-.1 * r, -.06, c), K1: 1.62 * r * (1 - c * .75), K2: 1.55 * r * (1 - c * .9), BX: .25 * r * (1 - c), BZ: .08 * r, HX: .5 * r - c * .5, HY: .6 * c, AR: lerp(.1, -2.3, c), AL: lerp(.15, -.5, c), ER: -.3 - c * .5, EL: -.3 - c * .4 }; }
  if (m === 'frente') return { RX: k * 1.47 - b, piso: k, L1: .3 * (1 - k) + .05, K1: .5 * (1 - k) + .1, L2: -.3 * (1 - k) - .05, K2: .7 * (1 - k) + .3 * k, BX: .4 * (1 - k), HX: -.2 * k, HY: -.7 * k, AR: -1.3 - k, AL: -.9 + .5 * k, ER: -.7, EL: -.9, CY: .2 * (1 - k) };
  return { RX: -k * 1.48 + b, piso: k, L1: -.5 * (1 - k) + .12, K1: .5 * (1 - k) + (m === 'lado' ? .9 : .12) * k, L2: .3 * (1 - k) - .16 - (m === 'lado' ? .5 : 0) * k, K2: .3 + .15 * k, BX: -.2 * (1 - k), BZ: m === 'lado' ? .25 * k : 0, HX: -.35 * (1 - k) + .2 * k, HY: .6 * k, AR: -1.4 * (1 - k) - .3, AL: -1.6 * (1 - k) - .1, ARY: -.9 * k, ALY: (m === 'lado' ? .4 : 1) * k, ER: -.4, EL: -.6, CY: m === 'lado' ? .35 * k : 0 };
}
/* golpe con dirección: empuja los resortes hacia donde venía */
function sacudir(e, dx, dz, f) { const s = e.sp; if (!s) return; const c = Math.cos(e.yaw), n = Math.sin(e.yaw), ad = dx * n + dz * c, la = dx * c - dz * n; f = cl(f, .3, 1.8); s.v.BX += ad * 5.5 * f; s.v.HX -= ad * 7 * f; s.v.BZ -= la * 4.5 * f; s.v.CY += (la * 5 + (R() - .5) * 5) * f; s.v.HY += (R() - .5) * 9 * f; s.v.Y -= .5 * f; s.v.AR += (R() - .5) * 8 * f; s.v.AL += (R() - .5) * 8 * f; }
function morir(e, o) { const dx = o && o.dx || 0, dz = o && o.dz || 0, ad = dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw), r = R(); e.muerte = ad < -.3 ? (r < .6 ? 'atras' : r < .82 ? 'lado' : 'rodillas') : ad > .3 ? 'frente' : r < .5 ? 'rodillas' : 'lado'; if (e.C.masa > 2) e.muerte = r < .6 ? 'rodillas' : 'atras'; }

/* ------------------------------------------------------------------ resortes. d: segundos; d >= 1 coloca la pose de golpe */
const RIG_W = { HX: .8, HY: .7, BX: .8, BZ: .7, CY: .85, Y: 1.1, L1: 1.3, L2: 1.3, K1: 1.4, K2: 1.4 };
function posar(e, d, v) {
  const mu = e.st === 'muerto', P = mu ? poseMuerte(e) : poseDe(e, v), s = e.sp || (e.sp = { x: {}, v: {} }), X = s.x, V = s.v, ini = d >= 1 || X.L1 === undefined, mv = v > .4 && !e.atk;
  const w0 = e.atk ? (e.atk.t > e.atk.d.w && e.atk.t < e.atk.d.h + .2 ? 34 : 17) : mu ? 15 : e.st === 'dormido' ? 9 : mv ? 22 : e.aturd > 0 ? 15 : 11, z = mu ? .7 : mv ? .95 : e.atk ? .72 : .68, pi = e.C.duro || e.banda === 'orun' ? 1.25 : 1;
  for (const n of GDL) { let g = g0(P, n); if (n === 'HY') g -= g0(P, 'CY') * .8; if (ini) { X[n] = g; V[n] = 0; continue; } if (mu && n === 'RX') { X[n] = g; V[n] = 0; continue; } const w = w0 * (RIG_W[n] || 1), zz = Math.min(1.1, z * pi), m = Math.ceil(d / .012), h = d / m; if (d > .13) { const k = 1 - Math.exp(-w * d * .7); X[n] += (g - X[n]) * k; V[n] = 0; } else for (let i = 0; i < m; i++) { V[n] += ((g - X[n]) * w * w - V[n] * 2 * zz * w) * h; X[n] += V[n] * h; } }
  const st = e.pose; st.byo = e.byo; X.HX = cl(X.HX, -1.1, 1); X.HY = cl(X.HY, -1.2, 1.2); X.K1 = Math.max(-.02, X.K1); X.K2 = Math.max(-.02, X.K2); X.ER = Math.min(.05, X.ER); X.EL = Math.min(.05, X.EL); B.pose(e.in, e.u, X, 1, st); e.u.ch.rotation.y = X.CY; if (e.tipo === 'durmiente' && e.cuerpo.weapon && !mu) { /* en guardia da vuelta la lanza: la moharra al frente */ const q = e.cuerpo.weapon.rotation, m = e.st !== 'dormido' && (e.combate || e.atk || e.gri > 0) ? PI : 0; q.x += (m - q.x) * Math.min(1, d * 9); } const es = e.in.scale.y || 1; e.in.position.y = mu ? lerp(X.Y * es * (e.alt / 1.75), .13 + e.r * .12, P.piso) : X.Y * es * (e.ad ? e.alt / 1.75 : e.alt > 2.5 ? 1.5 : 1);
}
/* ------------------------------------------------------------------ manos de los enemigos sobre el arma */
const _wa = new T.Quaternion(), _wb = new T.Quaternion(), _wm = new T.Matrix4(), _wv = new T.Vector3();
function manosArma(e, d) {
  if (!e.ad || !e.armaM || e.D > 17 || e.st === 'muerto' || e.st === 'caido') return; const p = e.armaM;
  if (e.tipo === 'bharuk') { if (e.aturd > 0 || e.ciego > 0 || e.gri > 0) return; e.g.updateMatrixWorld(true); e.ad.alcanzar('L', p.localToWorld(_wv.set(0, .46, 0)).clone(), new T.Vector3(1, -.5, .1)); return; }
  if (e.tipo !== 'seklag') return; const a = e.atk && e.atk.d.tiro ? e.atk : null, q = e.obj; let ap = 0, re = 0; if (a) { ap = a.t < a.d.h ? tramo(a.t, 0, .45) : 1 - tramo(a.t, a.d.h + .25, a.d.h + .7); re = a.t > a.d.h ? Math.exp(-(a.t - a.d.h) * 9) : 0; } if (e.atk && !a || e.aturd > 0 || e.ciego > 0) return;
  e.apu = e.apu === undefined ? ap : e.apu + (ap - e.apu) * Math.min(1, d * 14); ap = e.apu; let pit = -.55; if (q) pit = Math.atan2(q.y + 1.2 - e.y - e.alt * .82, Math.max(1, hyp(q.x - e.x, q.z - e.z))); const cg = a && a.t > a.d.h + .7 && a.t < a.d.t - .25 ? Math.sin((a.t - a.d.h - .7) / (a.d.t - a.d.h - .95) * PI) : 0, pt = lerp(-.5, pit, ap) + re * .16 - cg * .5, gi = lerp(.62, 0, ap), cp = Math.cos(pt), sp = Math.sin(pt);
  /* cañón hacia el blanco cuando apunta; cruzada sobre el pecho cuando no */
  const F = new T.Vector3(Math.sin(gi) * cp, sp, Math.cos(gi) * cp), U_ = new T.Vector3(0, 1, 0).addScaledVector(F, -sp).normalize(), Z = new T.Vector3().crossVectors(F, U_), h = e.alt, C = new T.Vector3(lerp(-.16, -.1, ap) * h / 1.7, h * lerp(.6, .76, ap) - cg * .06, h * lerp(.17, .17, ap) - re * .06); e.g.updateMatrixWorld(true); const wq = e.g.getWorldQuaternion(new T.Quaternion()), gw = (v) => v.clone().applyQuaternion(wq);
  e.ad.alcanzar('R', e.g.localToWorld(C.clone()), new T.Vector3(-1, -.55, -.3), e.ad.manoHacia('R', gw(F.clone().addScaledVector(U_, -.5)), gw(Z.clone().multiplyScalar(-1).addScaledVector(U_, .3))));
  /* pieza: +Y cañón, -Z arriba → base del mundo */
  _wm.makeBasis(new T.Vector3().crossVectors(F, U_.clone().negate()), F, U_.clone().negate()); _wa.setFromRotationMatrix(_wm).premultiply(wq); p.parent.getWorldQuaternion(_wb).invert(); p.quaternion.copy(_wb.multiply(_wa)); p.updateMatrixWorld(true);
  if (cg > 0) e.ad.alcanzar('L', p.localToWorld(new T.Vector3(0, .27 - cg * .16, -.06)), new T.Vector3(1, -.5, 0)); else e.ad.alcanzar('L', p.localToWorld(new T.Vector3(0, .25, .03)), new T.Vector3(1, -.6, 0), e.ad.manoHacia('L', gw(Z.clone().multiplyScalar(-.75).addScaledVector(F, .65)), gw(U_)));
}
