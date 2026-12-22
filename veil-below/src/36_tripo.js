/* CUERPOS CON PIEL (drunvak, bharûk, seklag y compañeros) · pelvis con peso, pies que quedan donde pisan, mirada, armas a dos manos
   y equipo que cuelga. Usa el modo «fino» de PRAGA_MODELOS (e.ad.fino). Números y criterio en docs/RIG_TRIPO.md */
'use strict';
/* ------------------------------------------------------------------ marcha: cada pierna apoya una fracción «ap» del ciclo y en ese tramo el pie retrocede lo mismo que avanza el cuerpo */
const _mf = { A: 0, ap: 0, W: 0 };
function compas(e, v) { const h = e.alt / 1.8, c = tramo(v / Math.sqrt(h), 1.6, 3.9); _mf.A = cl(.27 + .125 * v / Math.sqrt(h), .24, .64); _mf.ap = lerp(.6, .36, c); if (!e.lp) { const l = e.ad.fino.pies[0]; e.lp = (l.L1 + l.L2) * .97 * (e.in.scale.y || 1); } _mf.W = 2 * PI * v * _mf.ap / (2 * e.lp * Math.sin(_mf.A) + .045 * e.alt); _mf.c = c; return _mf; }
function ritmo(e, v) { return e.ad ? compas(e, v).W : v / (zancada(v) * ((PASOS[e.tipo] || PASOS.compa).a || 1) * e.alt * .5); }
/* una pierna en el punto f (0..1) del ciclo: cadera, rodilla y ángulo del pie. f = 0 es el talón que toca */
const _pn = [0, 0, 0, 0]; function pierna(f, m) {
  const { A, ap, c } = m, sA = Math.sin(A); let L, K, P_, on = f < ap ? 1 : 0;
  if (on) { const q = f / ap; L = Math.asin(cl(-sA + 2 * sA * q, -.95, .95)); K = Math.sin(cl(q / .55, 0, 1) * PI) * lerp(.16, .5, c) + tramo(q, .72, 1) * lerp(.34, .42, c); L -= K * .5; P_ = q < .16 ? -.26 * (1 - q / .16) * (1 - c * .7) : tramo(q, .55, 1) * lerp(.55, .8, c); }
  else { const q = (f - ap) / (1 - ap), k0 = lerp(.34, .42, c); L = lerp(A, -A, tramo(q, 0, .92)) - k0 * .5 * (1 - q) - Math.sin(q * PI) * lerp(.16, .42, c); K = k0 * (1 - q) + Math.sin(Math.pow(q, .8) * PI) * lerp(.78, 1.5, c); P_ = q < .55 ? lerp(lerp(.55, .8, c), 0, tramo(q, 0, .55)) : -.26 * tramo(q, .55, 1) * (1 - c * .7); }
  _pn[0] = L; _pn[1] = K; _pn[2] = P_; _pn[3] = on; return _pn;
}
function marchaFina(e, v) {
  const C = PASOS[e.tipo] || PASOS.compa, m = compas(e, Math.max(v, .15)), c = m.c, f1 = (((e.ph || 0) + HP) / (2 * PI) % 1 + 1) % 1, f2 = (f1 + .5) % 1, n = e.pas || (e.pas = { on: [1, 1], a: [0, 0], q: [0, 0] }); n.q[0] = f1 < m.ap ? 0 : (f1 - m.ap) / (1 - m.ap); n.q[1] = f2 < m.ap ? 0 : (f2 - m.ap) / (1 - m.ap);
  const vm = hyp(e.vf || 0, e.vl || 0), fw = vm > .15 ? (e.vf || 0) / vm : 1, lt = vm > .15 ? (e.vl || 0) / vm : 0, br = (.34 + c * .42) * (C.br || 1), s = Math.sin(e.ph || 0), q = Math.cos(e.ph || 0);
  const av = m.W * .062 / (2 * PI), a = pierna((f1 + av) % 1, m), L1 = a[0], K1 = a[1]; n.a[0] = a[2] * Math.max(0, fw); const b = pierna((f2 + av) % 1, m), L2 = b[0], K2 = b[1]; n.a[1] = b[2] * Math.max(0, fw); n.on[0] = f1 < m.ap ? 1 : 0; n.on[1] = f2 < m.ap ? 1 : 0; /* la pose va adelantada lo que tarda el resorte en llegar */
  /* al ir de costado o para atrás la zancada se parte entre las dos direcciones; la flexión de la rodilla queda igual */
  const fr = 1 - .45 * cl(-(e.ace || 0) / 9, 0, 1), X1 = (L1 + K1 * .5) * fr, X2 = (L2 + K2 * .5) * fr, o = { LZ1: -.05 - X1 * lt * .8, LZ2: .05 - X2 * lt * .8, L1: X1 * fw - K1 * .5, L2: X2 * fw - K2 * .5, K1, K2, WR: .12 + s * .08, WL: .1 - s * .08, AR: -s * br - c * .1, AL: s * br - c * .1, ER: -.32 - c * .85 - Math.max(0, s) * .2, EL: -.32 - c * .85 - Math.max(0, -s) * .2, ARY: .06 * c, ALY: -.06 * c, BX: .05 + c * .19 + (C.bx || 0), CY: s * (C.tw || .15) * (1 + c * .5), HX: -.03 - c * .1, BY: .8, Y: 0 };
  /* pelvis: avanza con la pierna que va adelante, cae del lado que está en el aire y se corre sobre la que apoya; el tronco lo compensa */
  o.PY = -s * (.13 + c * .08) * fw; o.PR = -q * (.05 + (C.bz || .02) * .35) * (1 - c * .35); o.PX = -q * (.016 + (C.bz || .02) * .12) * (1 - c * .5); o.BZ = q * (C.bz || .03) * .8; o.PZ = c * .02;
  e.vue = c > .05 ? Math.max(0, Math.sin((f1 * 2 % 1 - m.ap * 2) / Math.max(.02, 1 - m.ap * 2) * PI)) * (f1 * 2 % 1 > m.ap * 2 ? 1 : 0) * .016 * e.alt * c : 0; return o;
}
/* ------------------------------------------------------------------ lo que se suma a cualquier postura */
function afinar(e, P, d, v) {
  /* arranque y frenada: el cuerpo se adelanta al acelerar y se echa atrás al frenar; en la curva se inclina hacia adentro */
  if (d < 1 && d > 0) { const vf = e.vf || 0, q = Math.min(1, d * 7), a = cl((vf - (e.vfa === undefined ? vf : e.vfa)) / d, -14, 14), w = cl(angD(e.yaa === undefined ? e.yaw : e.yaa, e.yaw) / d, -5, 5); e.vfa = vf; e.yaa = e.yaw; e.ace = (e.ace || 0) + (a - (e.ace || 0)) * q; e.cur = (e.cur_ || 0) + (w - (e.cur_ || 0)) * q; e.cur_ = e.cur; }
  if (!e.atk && e.st !== 'dormido' && e.st !== 'caido') { const a = e.ace || 0; P.BX = g0(P, 'BX') + cl(a * .03, -.2, .15); P.BZ = g0(P, 'BZ') - cl((e.cur_ || 0) * v * .022, -.14, .14); P.PZ = g0(P, 'PZ') + cl(-a * .006, -.03, .04); if (a < -1.5) { const k = cl(-a / 9, 0, 1) * .12; P.K1 = g0(P, 'K1') + k; P.K2 = g0(P, 'K2') + k; P.L1 = g0(P, 'L1') - k * .6; P.L2 = g0(P, 'L2') - k * .6; } }
  if (P.PY === undefined) P.PY = g0(P, 'CY') * .32; if (P.PZ === undefined || e.atk) P.PZ = e.atk ? g0(P, 'BX') * .1 : g0(P, 'BX') * -.06;
  if (!e.combate && !e.atk && v < .15 && e.st !== 'dormido' && e.st !== 'caido' && e.st !== 'cura') { const o = Math.sin(e.t * .23 + e.id * 1.7), pe = tramo(Math.abs(o), .2, .6) * Math.sign(o); P.PX = pe * .03; P.PR = -pe * .045; }
  else if (e.combate && v < .15 && !e.atk) { P.PX = g0(P, 'PX') + Math.sin(e.t * 1.7 + e.id) * .014; P.PZ += Math.sin(e.t * 1.1 + e.id * 2) * .012; }
  if (!e.combate && !e.atk && e.tipo !== 'seklag' && g0(P, 'WR') < .6) P.WR = .6; /* el arma en reposo apunta al suelo, no al que pasa */
  /* la cabeza busca al objetivo aunque el tronco gire o se incline */
  const o = e.obj; if (o && e.combate && !(e.aturd > 0) && !(e.ciego > 0) && !(e.gri > 0)) { const D = Math.max(.6, hyp(o.x - e.x, o.z - e.z)), y = cl(angD(e.yaw, Math.atan2(o.x - e.x, o.z - e.z)), -1.3, 1.3), oj = (o === JUG ? JUG.ojos || 1.6 : (o.alt || 1.7) * .86) + (o.y || 0), p = Math.atan2(oj - e.y - e.alt * .88, D); P.HY = lerp(g0(P, 'HY'), cl(y - g0(P, 'CY') * .2, -1.1, 1.1), .85); P.HX = lerp(g0(P, 'HX'), cl(-p - g0(P, 'BX') * .92, -1, .6), .85); }
}
/* ------------------------------------------------------------------ apoyo: cada pie recuerda dónde pisó y se levanta para dar otro paso si el cuerpo se fue */
function pisadas(e, L, d) {
  const S = e.in.scale, cy = Math.cos(e.yaw), sy = Math.sin(e.yaw), Q = e.pp || (e.pp = [{ on: 0, t: 0, ox: 0, oz: 0 }, { on: 0, t: 0, ox: 0, oz: 0 }]), mov = e.vs > .25 && !e.atk && !(e.aturd > 0), li = e.D < 14 && d < .2, cerca_ = e.D < 9, u = e.alt;
  for (let i = 0; i < 2; i++) {
    const l = L[i], q = Q[i], o = Q[1 - i]; l.oy = 0; if (!li) { q.on = 0; q.t = 0; q.ox = q.oz = 0; l.ox = l.oz = l.yaw = 0; l.suelo = 0; l.pl = mov ? e.pas.on[i] : 1; continue; }
    const X = l.x * S.x, Z = (l.z_ - l.dz) * S.z, wx = e.x + X * cy + Z * sy, wz = e.z - X * sy + Z * cy, ap = mov && e.pas ? e.pas.on[i] : 1; let pl = ap;
    if (q.t > 0) { q.t -= d; if (q.t > 0) pl = 0; else q.t = 0; }
    if (pl) {
      if (!q.on) { q.on = 1; q.x = wx + (q.ox * S.x) * cy + (q.oz * S.z) * sy; q.z = wz - (q.ox * S.x) * sy + (q.oz * S.z) * cy; q.a = e.yaw + (q.yo || 0); }
      const dx = q.x - wx, dz = q.z - wz, D = hyp(dx, dz), ya = angD(e.yaw, q.a), T_ = e.atk ? .12 : .19;
      if (!mov && (D > (e.atk ? .07 : .085) * u || Math.abs(ya) > .42) && (o.t <= 0 || D > .24 * u)) { q.t = q.T = T_; q.on = 0; }
      const tp_ = (mov ? (e.ace < -3 ? .11 : .2) : .3) * u; /* al frenar de golpe suelta antes el pie de atrás: si no, tira la cadera al piso */ if (D > tp_) { const k = tp_ / D; q.x = wx + dx * k; q.z = wz + dz * k; }
      const ex = q.x - wx, ez = q.z - wz; q.ox = (ex * cy - ez * sy) / S.x; q.oz = (ex * sy + ez * cy) / S.z; q.yo = cl(ya, -.6, .6);
    } else { q.on = 0; const f = Math.exp(-d * (q.t > 0 ? 17 : 13)); q.ox *= f; q.oz *= f; q.yo = (q.yo || 0) * f; if (q.t > 0) l.oy = Math.sin(cl(1 - q.t / q.T, 0, 1) * PI) * .045 * u; }
    l.ox = q.ox; l.oz = q.oz; l.yaw = q.yo || 0; l.pl = pl; if (!pl && mov) l.oy = Math.sin(Math.pow(e.pas.q[i], .7) * PI) * .032 * u; /* en el aire: cuánto despeja el suelo */
    if (cerca_ && (CUADRO + i + e.id) % 3 === 0) { const p = piso(q.on ? q.x : wx, q.on ? q.z : wz, e.y + .3), h = isNaN(p) ? 0 : cl((p - e.y) / S.y, -.24, .24); q.s = h; } else if (!cerca_) q.s = 0; l.suelo += ((q.s || 0) - l.suelo) * Math.min(1, d * 14);
  }
}
/* resorte suelto para lo que cuelga */
function cuelga(e, n, g, w, z, d) { const s = e.cu || (e.cu = {}), o = s[n] || (s[n] = { x: g, v: 0 }); if (d > .12) { o.x = g; o.v = 0; return g; } for (let i = 0, m = Math.ceil(d / .02), h = d / m; i < m; i++) { o.v += ((g - o.x) * w * w - o.v * 2 * z * w) * h; o.x += o.v * h; } return o.x; }
/* del resorte al esqueleto: pelvis, pies y colgantes */
function alCuerpo(e, d, X, P, mu) {
  const F = e.ad.fino, es = e.in.scale.y || 1; if (!F) return; F.apoyo = mu ? 0 : 1; if (!e.pas) e.pas = { on: [1, 1], a: [0, 0], q: [0, 0] }; F.suave = d >= 1 || d > .12 ? 1 : 1 - Math.exp(-d * (e.atk ? 16 : 13));
  F.pelvis.set(0, X.PY, X.PR); F.cx = X.PX * e.alt / 1.7; F.cz = X.PZ * e.alt / 1.7; if (mu) { F.pelvis.set(0, 0, 0); F.cx = F.cz = 0; for (const l of F.pies) { l.ox = l.oz = l.oy = l.yaw = l.suelo = l.ang = 0; l.pl = 1; } }
  else { if (!F.alPisar) F.alPisar = (L) => pisadas(e, L, e.dd_ || .016); e.dd_ = d; const mv = e.vs > .25 && !e.atk && !(e.aturd > 0) ? 1 : 0, k = Math.min(1, d * 18), sen = e.st === 'caido' || e.st === 'cura' || e.st === 'dormido'; for (let i = 0; i < 2; i++) { const l = F.pies[i], q = i + 1, g = mv ? e.pas.a[i] : sen ? cl((X['L' + q] + X['K' + q]) * .5, 0, 1.1) : cl((X['L' + q] + X['K' + q] - X.BX * .1 - .42) * .8, 0, .55); l.ang += (g - l.ang) * (d >= 1 ? 1 : k); } if (!mv) e.vue = (e.vue || 0) * Math.exp(-d * 12); }
  const pi = Math.abs(Math.sin(e.ph || 0)) * Math.min(1, (e.vs || 0) / 2); F.faldon = mu ? 0 : cuelga(e, 'f', (e.vf || 0) * .035 + pi * .05 + (e.sp.v.BX || 0) * .02, 9, .3, Math.min(d, .2)); if (e.glb === 'drunvak') { F.barba = mu ? 0 : cuelga(e, 'b', -(X.HX + X.BX * .6) * .55 + pi * .05, 10, .32, Math.min(d, .2)); F.barbaZ = mu ? 0 : cuelga(e, 'z', cl(-(e.sp.v.HY || 0) * .06, -.3, .3), 11, .3, Math.min(d, .2)); }
  e.in.position.y = mu ? lerp(X.Y * es * (e.alt / 1.75), .13 + e.r * .12, P.piso) : (e.salta > 0 ? Math.sin(e.salta / .32 * PI) * .3 : 0) + (e.vue || 0) * es;
}
/* un cuadro completo de un cuerpo vivo */
function animar(e, d) { posar(e, d, e.vs); e.g.position.set(e.x, e.y, e.z); e.g.rotation.y = e.yaw; if (e.ad) e.ad.update(); manosArma(e, d); }
/* ------------------------------------------------------------------ arma de mango largo a dos manos.
   Clave: [mano derecha x,y,z desde el centro de los hombros, en alturas · hacia dónde va la cabeza: x y ángulo en grados (0 adelante, 90 arriba, 180 atrás) · separación de la izquierda] */
const MZ = { guardia: [-.10, -.20, .19, .42, 72, .20], porte: [-.115, -.29, .13, .55, 58, .19], guardia1: [-.145, -.25, .19, .5, 58, .115], porte1: [-.18, -.3, .175, .62, 38, .12], maza: [[-.07, .19, .16, -.16, 152, -.085], [-.06, .235, .17, -.05, 86, -.085], [-.035, -.10, .30, .05, -34, -.085], [-.03, -.17, .27, .06, -30, -.085]], empujon: [[-.115, -.05, .15, .97, 90, .2], [-.115, -.03, .23, .97, 90, .2], [-.11, -.01, .335, .97, 90, .2], [-.11, -.03, .31, .97, 90, .2]] };
/* el tajo de quien lleva el martillo corto a dos manos: diagonal desde el hombro derecho, revés desde el izquierdo, golpe de arriba */
MZ.tajo = [[[-.14, .07, .09, -.42, 142, .075], [-.10, .10, .17, -.28, 84, .07], [-.06, -.11, .21, .12, -8, .065], [-.02, -.21, .17, .4, -34, .065]], [[.02, .02, .14, .5, 132, .075], [-.03, .04, .18, .35, 72, .07], [-.06, -.09, .21, -.05, 2, .065], [-.09, -.16, .17, -.45, -14, .065]], [[-.075, .17, .13, -.12, 150, .075], [-.065, .2, .16, -.06, 86, .07], [-.045, -.09, .22, .04, -16, .065], [-.04, -.18, .19, .06, -36, .065]]];
const _tk = [0, 0, 0, 0, 0, 0], _tC = new T.Vector3(), _tF = new T.Vector3(), _tc = new T.Vector3(), _tq = new T.Quaternion(), _tr = new T.Quaternion(), _tv = new T.Vector3(), POLO = { R: new T.Vector3(-.75, -.75, -.25), L: new T.Vector3(.75, -.75, -.1) };
const klerp = (a, b, k) => { for (let i = 0; i < 6; i++) _tk[i] = lerp(a[i], b[i], k); return _tk; };
function claveMazo(e, base) { let a = e.atk && MZ[e.atk.n]; if (a && a[0][0].length) a = a[(e.atk.k || 0) % 3]; if (!a) return klerp(base, base, 0); const D = e.atk.d, t = e.atk.t + .03, w = D.w, h = D.h, s = h + .14, f = s + (D.t - s) * .35, mi = w + (h - w) * .5; if (t < w) return klerp(base, a[0], tramo(t, 0, w * .86)); if (t < mi) return klerp(a[0], a[1], (t - w) / (mi - w)); if (t < h) return klerp(a[1], a[2], (t - mi) / (h - mi)); if (t < s) return klerp(a[2], a[3], tramo(t, h, s)); if (t < f) return klerp(a[3], a[3], 0); return klerp(a[3], base, tramo(t, f, D.t)); }
function dosManos(e, d) {
  const p = e.armaM, ad = e.ad, gr = e.tipo === 'bharuk', suelta = e.aturd > 0 || e.ciego > 0 || e.gri > 0 || !gr && e.atk && !MZ[e.atk.n] || e.st === 'cura' || e.st === 'dormido', m = e.dm || (e.dm = { w: suelta ? 0 : 1, k: (gr ? MZ.porte : MZ.porte1).slice() });
  m.w += ((suelta ? 0 : 1) - m.w) * (d >= 1 ? 1 : Math.min(1, d * (suelta ? 14 : 6))); if (!m.q) m.q = p.quaternion.clone(); p.quaternion.copy(m.q); if (m.w < .03) return;
  const base = MZ[(e.combate || e.atk ? 'guardia' : 'porte') + (gr ? '' : 1)]; for (let i = 0; i < 6; i++) m.k[i] += (base[i] - m.k[i]) * Math.min(1, d * 7); const K = claveMazo(e, m.k), h = e.alt, B_ = ad.bones;
  e.g.updateMatrixWorld(true); _tC.setFromMatrixPosition(B_.aR.matrixWorld).add(_tv.setFromMatrixPosition(B_.aL.matrixWorld)).multiplyScalar(.5); /* marco del pecho */ B_.ch.getWorldQuaternion(_tq); _tC.add(_tv.set(K[0] * e.in.scale.x, K[1], K[2] * e.in.scale.z).multiplyScalar(h).applyQuaternion(_tq));
  if (!gr && m.falta > .002) _tC.addScaledVector(_tv.set(0, 0, -1).applyQuaternion(_tq), m.falta); const la = (e.med.arma ? e.med.arma.l : 1) * (gr ? 1 : .9), th = K[4] * PI / 180, fx = K[3], r = Math.sqrt(1 - fx * fx), mi = (e.y + (gr ? .16 : .1) - _tC.y) / la; _tF.set(fx, Math.sin(th) * r, Math.cos(th) * r); if (_tF.y < mi && e.D < 24) { const y = Math.min(.2, mi), z = Math.sqrt(Math.max(.01, 1 - fx * fx - y * y)); _tF.y = y; _tF.z = Math.sign(_tF.z || 1) * z; } _tF.normalize().applyQuaternion(e.g.getWorldQuaternion(_tr));
  if (m.w < .97) { _tC.lerp(_tv.setFromMatrixPosition(ad.sockets.mano_der.matrixWorld), 1 - m.w); p.getWorldQuaternion(_tq); _tF.lerp(_tv.set(0, 1, 0).applyQuaternion(_tq), 1 - m.w).normalize(); }
  ad.empunar('R', _tC.clone(), _tF, POLO.R); /* el resto que la muñeca no da lo toma el arma */ p.getWorldQuaternion(_tq); _tv.set(0, 1, 0).applyQuaternion(_tq); _tr.setFromUnitVectors(_tv, _tF).multiply(_tq); p.parent.getWorldQuaternion(_tq).invert(); p.quaternion.copy(_tq.multiply(_tr)); p.updateMatrixWorld(true);
  if (m.w > .55) { _tc.setFromMatrixPosition(p.matrixWorld).addScaledVector(_tF, K[5] * h); if (m.w < .97) _tc.lerp(_tv.setFromMatrixPosition(ad.sockets.mano_izq.matrixWorld), 1 - tramo(m.w, .55, .97)); ad.empunar('L', _tc.clone(), _tF, POLO.L); if (!gr) { ad.g.updateMatrixWorld(true); const f = _tv.setFromMatrixPosition(ad.sockets.mano_izq.matrixWorld).distanceTo(_tc); m.falta = cl((m.falta || 0) * .94 + Math.max(0, f - .012) * .6, 0, .12); } }
}
/* ------------------------------------------------------------------ al morir el arma se suelta, cae y queda acostada */
/* extremos del arma sobre su eje Y y su medio ancho, en metros */
function malla_(o) { const b = new T.Box3(), v = new T.Vector3(), i = o.matrixWorld.clone().invert(), s = o.getWorldScale(new T.Vector3()); o.traverse((m) => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let k = 0; k < p.count; k++) b.expandByPoint(v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld).applyMatrix4(i)); }); return [b.min.y * s.y, b.max.y * s.y, Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) * s.x]; }
function soltarArma(e, d) {
  let s = e.suel; if (s === undefined) { let o = e.armaM; if (!o) e.ad.g.traverse((x) => { if (x.name === 'espada') o = x; }); s = e.suel = o ? { o, t: 0, vy: .6, w: 0 } : null; } if (!s) return; s.t += d; const o = s.o;
  if (!s.li && s.t > (e.C.masa > 2 ? .5 : .28)) { s.li = 1; e.g.updateMatrixWorld(true); e.g.attach(o); s.q0 = o.quaternion.clone(); const y = _tv.set(0, 1, 0).applyQuaternion(s.q0); y.y = 0; /* queda al costado del caído y casi paralela a él: ni sobre las piernas ni debajo */ { const g = e.g, h = e.alt * (e.in.scale.x || 1), gr = malla_(o), L_ = gr[1] - gr[0], c = Math.cos(e.yaw), n = Math.sin(e.yaw), zs = e.muerte === 'atras' || e.muerte === 'lado' ? 1 : -1; let sd = 0; s.p0 = o.position.clone(); const z = cl(o.position.z, -.5 * h, .5 * h); for (const k of [-1, 1]) { const x = k * (.28 * h + gr[2]), w = sueloC(e.x + x * c + z * n, e.z - x * n + z * c); if (!isNaN(w) && Math.abs(w - e.y) < .3) { sd = k; break; } } y.set(sd * .16, 0, zs).normalize(); s.p1 = sd ? new T.Vector3(sd * (.28 * h + gr[2]), 0, z - zs * (gr[0] + L_ * .5)) : null; } s.q1 = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0).applyQuaternion(s.q0), y.normalize()).multiply(s.q0); e.ad.manos(.45, .5); }
  if (s.li && !s.fin) { s.vy -= 9.8 * d; o.position.y += s.vy * d; s.w = Math.min(1, s.w + d * 2.6); o.quaternion.copy(s.q0).slerp(s.q1, tramo(s.w, 0, 1)); if (s.p1) { const k = tramo(s.w, 0, .9); o.position.x = lerp(s.p0.x, s.p1.x, k); o.position.z = lerp(s.p0.z, s.p1.z, k); } const su = e.C.masa > 2 ? .13 : .045; if (o.position.y < su) { o.position.y = su; s.vy = s.vy < -1.2 ? -s.vy * .22 : 0; if (s.w >= 1 && s.vy === 0) s.fin = 1; } }
}
