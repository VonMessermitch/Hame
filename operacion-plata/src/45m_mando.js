/* MANDO · que el oficial mande de verdad (campaña del Plata, capítulos 0 a 8).
   Antes las órdenes eran solo voces: nadie las cumplía y el teniente no tenía cuerpo en el combate. Ahora:
   - El oficial (teniente; si no hay, el sargento Molina; si cae, el que sigue, con demora) mira la situación cada segundo y elige:
     fijar por el fuego, avanzar por saltos, flanquear, frenar ante una ametralladora, reagrupar o replegar.
   - La orden es un «préstamo» (e.mnd) que solo dura unos segundos y solo existe mientras pensar() corre: el guion sigue dueño de e.orden.
   - El teniente se pone atrás de la línea, a cubierto y con vista, mira con prismáticos, hace la seña, va hacia la fracción que la pasa mal y atiende heridos. Casi no tira.
   - En el capítulo VI, los carros: turnos de tiro, nadie se cruza delante del que está tirando y el carro del teniente Baigorria señala blancos.
   El sargento repite en voz alta lo que ordena el teniente (c1 a c6): no hay líneas nuevas grabadas. */
'use strict';
const MANDO = {
  t: 0, ta: 0, g: null, k: '', e: null, ord: '', ordT: 0, etapa: 0, plan: null, post: null, max: 0, listaA: [], voz: {}, uv: -99, sig: -9, relevo: 0, tn: 0, vig: 0,
  n: null, reset() { this.n = { ordenes: 0, asig: 0, cump: 0, fallo: 0, cambiada: 0, mov: 0, movOk: 0, bajas: 0, casos: {}, cae: 0, relevos: 0, heridos: 0, prism: 0, turnos: 0, cruces: 0, senala: 0, voces: 0 }; }
};
MANDO.reset();
/* las órdenes prestadas: se ponen solo durante pensar(), así nada de lo que guarda el guion se pisa */
{ const p0 = pensar; pensar = function (e) { const m = e.mnd; if (!m) return p0(e); const o = e.orden; if (RELOJ > m.hasta || !o || o.t !== 'def' && o.t !== 'seg') { e.mnd = null; return p0(e); } e.orden = m; p0(e); if (e.orden === m) e.orden = o; }; }
{ const d0 = decir; decir = function (id) { MANDO.voz[id] = RELOJ; return d0(id); }; }
/* Molina ya no tira órdenes al azar: las dice cuando se dan. Queda el aviso de Ferreyra al cambiar de cargador */
ordenesMolina = function* () { while (true) { yield ra(6, 9); const f = ESQ && ESQ.ferreyra; if (f && !f.muerto && f.rec > 0 && f.veo && RELOJ > VOZ.hasta + 2 && RELOJ - (MANDO.voz.c11 || -99) > 45) decir('c11'); } };

/* ---------- quién está para qué */
const mandoEntero = (e) => e && !e.muerto && !e.fuera && e.arma && !e.fijo && !e.en && !e.montura && !e.rend && (!e.modo || e.act && e.act.mando);
const esTte = (e) => e && /^Teniente/.test(e.n || '');
function mandoTropa(e, o) { return !e.muerto && !e.fuera && e !== o && e.b === o.b && e.arma && !e.fijo && !e.mg && !e.en && !e.montura && !e.modo && !e.act && !e.drag && !e.salto && !e.mort && !e.cargMG && e.yF === undefined && !e.atC && e.rol !== 'medico' && !e.vaFM && e.orden && (e.orden.t === 'def' || e.orden.t === 'seg') && !IA.adentro(e); }
const mandoSarg = () => { const m = typeof ESQ !== 'undefined' && ESQ && ESQ.molina; return m && m.arma && mandoEntero(m) ? m : null; };
/* una voz de orden: la dice el sargento (o el teniente la suya), sin pisar a nadie y sin repetirse */
function mandoVoz(id, o) {
  if (JUG.b !== 'A' || RELOJ < VOZ.hasta + 1.2 || RELOJ - MANDO.uv < 8 || RELOJ - (MANDO.voz[id] || -99) < (id === 'c9' ? 999 : 38)) return 0;
  const q = id === 'c9' ? esTte(o) && o : mandoSarg(); if (!q || hyp(q.x - JUG.x, q.z - JUG.z) > 32) return 0; MANDO.uv = RELOJ; MANDO.n.voces++; decir(id); return 1;
}
function mandoSena(o, n, x, z) {
  if (o.act && o.act.mando) quitaActo(o); if (x !== undefined) o.yaw = Math.atan2(x - o.x, z - o.z); gesto(o, n, 1); if (o.act) return;
  const s = mandoSarg(); if (s && s !== o && !s.gesto && !s.ap && hyp(s.x - o.x, s.z - o.z) < 25) gesto(s, n === 'senalar' ? 'senalar' : n);
}

/* ---------- el teniente en el terreno: en Pocitos y en la plaza Independencia tenía voz y no tenía cuerpo */
function mandoLlega() {
  const c = JUEGO.cap; if (!(c === 2 || c === 8 && JUEGO.fase < 2) || MANDO.llego || JUG.st !== 'pie' || JUG.b !== 'A' || IA.adentro({ x: JUG.x, y: JUG.y, z: JUG.z })) return; if (!ENT.some((e) => !e.muerto && e.b === 'U' && hyp(e.x - JUG.x, e.z - JUG.z) < 90)) return;
  let p = null; for (const [dx, dz] of [[-7, 9], [8, 10], [-13, 7], [13, 8], [0, 13]]) { const x = JUG.x + dx, z = c === 2 ? Math.min(2, JUG.z + dz) : JUG.z + dz, L = MUN.lim; if (x < L[0] + 1 || x > L[1] - 1 || z < L[2] + 1 || z > L[3] - 1) continue; if (!p) p = [x, z]; if (!aLaVista(x, z)) { p = [x, z]; break; } }
  if (!p) return; MANDO.llego = 1; const e = soldado('arg_of', p[0], p[1], { n: 'Teniente', arma: 'pistola', hp: 150, yaw: PI, orden: { t: 'def', x: p[0], z: p[1], r: 3 } }); e.voz = 'teniente'; e.propio = 1; empuja(e, .35, 1.6);
}

/* ---------- la situación: la tropa que escucha, los enemigos que alguien vio y hacia dónde está el frente */
function mandoMira(o) {
  const T_ = []; for (const e of ENT) if (mandoTropa(e, o) && (hyp(e.x - o.x, e.z - o.z) < 42 || hyp(e.x - JUG.x, e.z - JUG.z) < 28)) T_.push(e);
  T_.sort((a, b) => hyp(a.x - o.x, a.z - o.z) - hyp(b.x - o.x, b.z - o.z)); if (T_.length > 12) T_.length = 12;
  const K = [], suma = (q) => { if (q && q.g && !q.muerto && !q.fuera && !q.esVeh && enemigo(o.b, q.b) && K.length < 14 && !K.includes(q) && hyp(q.x - o.x, q.z - o.z) < 100) K.push(q); };
  for (const e of T_) if (e.obj && RELOJ - e.objT < 5) suma(e.obj); if (o.obj && RELOJ - o.objT < 5) suma(o.obj); if (o.visto && RELOJ - o.vistoT < 8) for (const q of o.visto) suma(q);
  let cx = 0, cz = 0; for (const e of T_) { cx += e.x; cz += e.z; } const n = T_.length || 1; cx = T_.length ? cx / n : o.x; cz = T_.length ? cz / n : o.z;
  let ex = 0, ez = 0, D = 999, mg = null; for (const q of K) { ex += q.x; ez += q.z; const d = hyp(q.x - cx, q.z - cz); if (d < D) D = d; if ((q.arma === 'mg' || q.mg) && d < 68) mg = q; } if (K.length) { ex /= K.length; ez /= K.length; MANDO.ex = ex; MANDO.ez = ez; MANDO.sig = RELOJ; } else { ex = MANDO.ex; ez = MANDO.ez; }
  const l = ex === undefined ? 0 : hyp(ex - cx, ez - cz), fx = l > 1 ? (ex - cx) / l : -Math.sin(JUG.yaw), fz = l > 1 ? (ez - cz) / l : -Math.cos(JUG.yaw); let cl_ = 0, disp = 0; for (const e of T_) { if (e.sup > 1.1) cl_++; disp += hyp(e.x - cx, e.z - cz); }
  return { T: T_, K, cx, cz, ex, ez, fx, fz, D, mg, clav: cl_ / n, disp: disp / n };
}
/* dónde sí puede ir cada uno: dentro del mapa, sin meterse delante del fusil del jugador, sin pasarlo de largo y sin separar a su escuadra */
function mandoLugar(e, x, z, S, esc) {
  const L = MUN.lim; x = cl(x, L[0] + 2, L[1] - 2); z = cl(z, L[2] + 2, L[3] - 2);
  const dj = hyp(S.cx - JUG.x, S.cz - JUG.z); if (dj < 45) { const a = (x - JUG.x) * S.fx + (z - JUG.z) * S.fz; if (a > 9) { x -= S.fx * (a - 9); z -= S.fz * (a - 9); } }
  if (esc) { const d = hyp(x - JUG.x, z - JUG.z); if (d > 16) { x = JUG.x + (x - JUG.x) * 16 / d; z = JUG.z + (z - JUG.z) * 16 / d; } }
  if (IA.tapaJug(x, z, 16)) { const l = sgn((x - JUG.x) * -S.fz + (z - JUG.z) * S.fx) || 1; x += -S.fz * l * 3; z += S.fx * l * 3; }
  if (Math.abs(suelo(x, z, e.y) - e.y) > 2.6 || MUN.agua && suelo(x, z, e.y) < nivelMar(x, z) - .35) return null; return [x, z];
}
function mandoDa(e, p, tipo, seg, r) {
  if (!p) return; const m = e.mnd = { t: tipo === 'va' ? 'ya' : 'def', x: p[0], z: p[1], r: r || 3, hasta: RELOJ + seg, va: tipo === 'va' ? 1 : 0 }; MANDO.n.asig++; if (m.va) MANDO.n.mov++;
  MANDO.listaA.push({ e, m, x: p[0], z: p[1], va: m.va, fin: RELOJ + seg });
}
/* a cubierto cerca de donde está (o del punto pedido), contra el que tira */
function mandoCubre(e, x, z, r, S, seg) {
  e.flanco = e.asalto = 0; const q = e.cub; if (q && enCub(e) && (!S.K.length || -((S.ex - q.x) * q.nx + (S.ez - q.z) * q.nz) > 0)) return mandoDa(e, [q.x, q.z], 'def', seg, 2); /* ya está bien puesto: moverlo solo le corta el fuego */
  const c = S.K.length ? buscaCub(e, x, z, r, S.ex, S.ez) : null;
  if (c && mandoLugar(e, c.x, c.z, S, e.orden.t === 'seg')) { mandoDa(e, [c.x, c.z], 'def', seg, 2); tomar(e, c); } else mandoDa(e, [x, z], 'def', seg, 3);
}
/* base de fuego: tiran sobre el lugar aunque no vean a nadie */
function mandoBase(e, q, seg) {
  if (!q || e.sup > 1.4 || e.arma === 'pistola') return; const d = hyp(q.x - e.x, q.z - e.z); if (d > 72) return; e.base = RELOJ + seg;
  if (!e.veo && d > 8 && e.balas + e.cart > e.cap) { e.ox = q.x + ra(-.8, .8); e.oz = q.z + ra(-.8, .8); e.oy = q.y + .9; e.objT = RELOJ; e.obj = null; e.supr = RELOJ + ra(1.5, Math.min(4, seg)); }
}
const mandoEsc = (e) => e.orden.t === 'seg';
/* la mitad que hace de base (el fusil ametrallador primero) y la mitad que se mueve (los menos castigados) */
function mandoFracciones(S, tn) {
  const L = S.T.filter((e) => e !== mandoSarg()), B = [], M = []; L.sort((a, b) => (b.arma === 'fm') - (a.arma === 'fm') || a.id - b.id);
  L.forEach((e, i) => (e.arma === 'fm' || (i + tn) % 2 === 0 || e.sup > 1 ? B : M).push(e)); if (M.length > 5) M.length = 5; return [B, M];
}
/* un salto: la fracción que se mueve corre a la cobertura de adelante (o de atrás) mientras la otra tira */
function mandoSalto(S, B, M, paso_) {
  const q = S.mg || S.K[0]; for (const e of B) { mandoCubre(e, e.x, e.z, 5, S, 7); mandoBase(e, q, 6); }
  for (const e of M) { if (e.sup > 1.2) continue; /* al clavado no se le pide que corra */ const x = e.x + S.fx * paso_ + ra(-1.5, 1.5), z = e.z + S.fz * paso_ + ra(-1.5, 1.5); let p = mandoLugar(e, x, z, S, mandoEsc(e)); if (!p) continue; const c = S.K.length ? buscaCub(e, p[0], p[1], 4, S.ex, S.ez) : null; if (c) p = mandoLugar(e, c.x, c.z, S, mandoEsc(e)) || p; if (hyp(p[0] - e.x, p[1] - e.z) < 2.5) { mandoDa(e, p, 'def', 7, 2); continue; } if (e.cub) { e.cub.oc = null; e.cub = null; } e.dx = undefined; e.flanco = e.asalto = e.base = 0; mandoDa(e, p, 'va', 8); }
}
function mandoFlanco(S, B, M) {
  const R_ = cl(S.D * .8, 11, 22), q = S.mg || S.K[0], lado0 = MANDO.n.casos.flanquear % 2 ? 1 : -1;
  for (const lado of [lado0, -lado0]) {
    const a = lado * 1.05, c = Math.cos(a), s = Math.sin(a), ux = -S.fx, uz = -S.fz, x = q.x + (ux * c - uz * s) * R_, z = q.z + (ux * s + uz * c) * R_, m = M.filter((e) => !e.inm || !mandoEsc(e)).concat(M.filter((e) => e.inm && mandoEsc(e))).slice(0, 3); let n = 0;
    for (const e of m) { const p = mandoLugar(e, x - S.fx * n * 2 + ra(-1, 1), z - S.fz * n * 2 + ra(-1, 1), S, mandoEsc(e)); if (!p || hyp(p[0] - e.x, p[1] - e.z) < 3 || !ruta(e.x, e.z, p[0], p[1])) continue; if (e.cub) { e.cub.oc = null; e.cub = null; } e.dx = undefined; e.flanco = e.asalto = e.base = 0; mandoDa(e, p, 'va', 11); n++; }
    if (n) { for (const e of B) { mandoCubre(e, e.x, e.z, 5, S, 10); mandoBase(e, q, 9); } return { x, z, izq: (x - S.cx) * S.fz - (z - S.cz) * S.fx > 0 }; }
  }
  return null;
}
/* ---------- la decisión */
function mandoElige(o, S, ataca) {
  if (!S.K.length) return RELOJ - MANDO.sig > 6 && S.disp > 7 && S.T.length > 2 ? 'reagrupar' : '';
  if (S.T.length <= MANDO.max * .4 && MANDO.max >= 5 && S.D < 28) return 'replegar';
  if (S.mg && MANDO.ord !== 'frenar' && MANDO.ord !== 'flanquear' && (S.clav > .2 || S.D < 45)) return 'frenar';
  if (ataca && S.T.length >= 4 && S.D > 13 && S.D < 52 && MANDO.ord !== 'flanquear' && (MANDO.ord === 'frenar' || MANDO.ord === 'fijar' || S.clav > .2 || R() < .3)) return 'flanquear';
  if (ataca && S.T.length >= 3 && S.D > 18 && S.clav < .35 && !S.mg && (MANDO.ord !== 'saltos' || R() < .5)) return 'saltos';
  return S.clav > .5 ? 'cubrirse' : 'fijar';
}
function mandoOrdena(o, S, k) {
  const tn = ++MANDO.tn, [B, M] = mandoFracciones(S, tn); MANDO.ord = k; MANDO.ordT = RELOJ; MANDO.etapa = 0; MANDO.plan = null; let dio = 1;
  if (k === 'saltos') { mandoSalto(S, B, M, 8); MANDO.plan = { t: RELOJ + 7, B: M, M: B, paso: 8 }; mandoSena(o, 'sena_adelante'); SON.en('silbato', o.x, o.y + 1.5, o.z, .6); mandoVoz('c5', o); }
  else if (k === 'replegar') { const L = M.filter((e) => !mandoEsc(e)), Bq = B.filter((e) => !mandoEsc(e)); mandoSalto(S, Bq, L, -10); MANDO.plan = { t: RELOJ + 7, B: L, M: Bq, paso: -10 }; mandoSena(o, 'conmigo'); SON.en('silbato', o.x, o.y + 1.5, o.z, .8); mandoVoz('c6', o); dio = L.length; }
  else if (k === 'flanquear') { const F = mandoFlanco(S, B, M); if (F) { mandoSena(o, 'senalar', F.x, F.z); if (F.izq) mandoVoz('c3', o); else if (ESQ && ESQ.ferreyra && !ESQ.ferreyra.muerto) mandoVoz('c4', o); } else { dio = 0; MANDO.ord = 'fijar'; } }
  else if (k === 'frenar') { for (const e of S.T) { if (e === mandoSarg()) continue; mandoCubre(e, e.x, e.z, 7, S, 9); if (!enCub(e)) e.ag = 1; } for (const e of B) mandoBase(e, S.mg, 8); mandoSena(o, 'sena_abajo'); mandoVoz('c1', o) || mandoVoz('c2', o); }
  else if (k === 'cubrirse') { for (const e of S.T) if (e !== mandoSarg()) { mandoCubre(e, e.x, e.z, 7, S, 8); if (!enCub(e)) e.ag = 1; mandoBase(e, S.K[e.id % S.K.length], 4); } mandoSena(o, 'sena_abajo'); mandoVoz('c2', o) || mandoVoz('c1', o); }
  else if (k === 'fijar') { const q = S.mg || S.K[tn % S.K.length]; for (const e of S.T) if (e !== mandoSarg()) { mandoCubre(e, e.x, e.z, 5, S, 8); mandoBase(e, S.K[(e.id + tn) % S.K.length] || q, 6); } mandoSena(o, 'ordenar', S.ex, S.ez); if (ESQ && ESQ.ferreyra && !ESQ.ferreyra.muerto) mandoVoz('c4', o); }
  else if (k === 'reagrupar') { let i = 0; for (const e of S.T) if (e !== mandoSarg()) { const a = i++ * 2.4, p = mandoLugar(e, o.x + Math.sin(a) * (3 + i % 3) + S.fx * 3, o.z + Math.cos(a) * (3 + i % 3) + S.fz * 3, S, mandoEsc(e)); if (!p || hyp(e.x - o.x, e.z - o.z) < 6) continue; e.dx = undefined; mandoDa(e, p, 'va', 9); } mandoSena(o, 'conmigo'); if (JUEGO.cap === 2 && JUG.z < -30) mandoVoz('c9', o) || mandoVoz('c6', o); else mandoVoz('c6', o); }
  if (dio) { MANDO.n.ordenes++; MANDO.n.casos[MANDO.ord] = (MANDO.n.casos[MANDO.ord] || 0) + 1; }
}
/* lo que se cumplió: el que tenía que moverse llegó; el que tenía que quedarse sigue en su lugar, cubierto, agachado o tirando */
function mandoControla() {
  const L = MANDO.listaA, n = MANDO.n; for (let i = L.length - 1; i >= 0; i--) {
    const a = L[i], e = a.e; if (e.muerto) { n.bajas++; L.splice(i, 1); continue; } if (e.fuera || e.mnd !== a.m && RELOJ < a.fin) { n.cambiada++; L.splice(i, 1); continue; }
    const d = hyp(e.x - a.x, e.z - a.z); if (a.va) { if (d < 2.4) { n.cump++; n.movOk++; if (e.mnd === a.m) { a.m.t = 'def'; a.m.r = 2; e.cubT = 0; } } else if (RELOJ < a.fin) continue; else n.fallo++; }
    else if (RELOJ < a.fin - 2) continue; else if (d < 3.5 && (enCub(e) || e.ag || e.base > RELOJ - 3 || e.veo)) n.cump++; else n.fallo++;
    L.splice(i, 1);
  }
}

/* ---------- el oficial mismo: detrás de la línea, a cubierto y viendo; hacia el que la pasa mal; con los heridos; los prismáticos */
function mandoPuesto(o, S) {
  let fx = S.cx, fz = S.cz, atras = 8, n = 0, mx = 0, mz = 0; for (const e of S.T) if (e.sup > 1 || e.hp < e.hpM * .5) { n++; mx += e.x; mz += e.z; } if (n > 1) { fx = mx / n; fz = mz / n; atras = 5; }
  const dx = fx - S.fx * atras, dz = fz - S.fz * atras, ex = S.ex === undefined ? fx + S.fx * 30 : S.ex, ez = S.ez === undefined ? fz + S.fz * 30 : S.ez; let m = null, mp = 1e9, cub = null, vistos = 0;
  const prueba = (x, z, c) => { const p = mandoLugar(o, x, z, S, 0); if (!p) return; let q = hyp(p[0] - dx, p[1] - dz) + hyp(p[0] - o.x, p[1] - o.z) * .15 + (c ? 0 : 7) + ((p[0] - fx) * S.fx + (p[1] - fz) * S.fz > -3 ? 8 : 0); const y = suelo(p[0], p[1], o.y); if (q < mp && vistos++ < 6 && !ve(p[0], y + 1.55, p[1], ex, suelo(ex, ez, y) + 1.1, ez)) q += 4; if (q < mp) { mp = q; m = p; cub = c; } };
  for (const c of MUN.cub) if (!c.mala && !c.oc && hyp(c.x - dx, c.z - dz) < 12) prueba(c.x, c.z, c); prueba(dx, dz, null); if (!m) return;
  o.post = m; if (o.cub && o.cub !== cub) { o.cub.oc = null; o.cub = null; } if (hyp(m[0] - o.x, m[1] - o.z) > 2.5) { if (o.act) quitaActo(o); o.dx = undefined; o.mnd = { t: 'ya', x: m[0], z: m[1], r: 2, hasta: RELOJ + 9 }; } else if (cub && !o.cub) tomar(o, cub);
}
function mandoHerido(o, S) {
  if (o.cura) { const h = o.cura; if (h.muerto || h.fuera || RELOJ > o.curaT) { o.cura = null; o.mnd = null; o.atT = RELOJ + 18; return 0; } if (hyp(h.x - o.x, h.z - o.z) < 1.7) { o.ruta = null; o.ag = 1; o.yaw = Math.atan2(h.x - o.x, h.z - o.z); if (!o.curo) { o.curo = 1; o.curaT = RELOJ + 3.5; MANDO.n.heridos++; if (h.hp > 0) h.hp = Math.max(h.hp, Math.min(h.hpM * .6, h.hp + 30)); } o.mnd = { t: 'def', x: o.x, z: o.z, r: 2, hasta: o.curaT }; } else o.mnd = { t: 'ya', x: h.x, z: h.z, r: 1, hasta: o.curaT }; return 1; }
  if (RELOJ < (o.atT || 0) || o.sup > .6 || S.D < 16) return 0; for (const e of ENT) if (e !== o && !e.muerto && !e.fuera && (e.b === o.b && !e.inm && e.hp < e.hpM * .4 || e.caidoH && e.bando === o.b) && hyp(e.x - o.x, e.z - o.z) < 13 && Math.abs(e.y - o.y) < 1.2 && !IA.tapaJug(e.x, e.z, 14)) { if (o.act) quitaActo(o); o.cura = e; o.curo = 0; o.curaT = RELOJ + 9; o.dx = undefined; return 1; }
  return 0;
}
/* mira con los prismáticos: ve más lejos que los demás y les pasa el dato */
function mandoObserva(o, S) {
  if (o.act && o.act.mando) { if (RELOJ > o.act.hasta || o.sup > .35 || S.D < 18) { quitaActo(o); o.mira = null; o.obsT = RELOJ + ra(4, 8); } return; }
  if (o.mira) o.mira = null; if (RELOJ < (o.obsT || 0) || o.sup > .2 || S.D < 22 || o.ruta || o.gesto || o.ap || o.modo || o.post && hyp(o.post[0] - o.x, o.post[1] - o.z) > 3 || S.ex === undefined) return;
  o.visto = []; o.vistoT = RELOJ; let n = 0; for (const q of ENT) { if (n >= 8) break; if (q.muerto || q.fuera || !enemigo(o.b, q.b) || hyp(q.x - o.x, q.z - o.z) > 100) continue; n++; if (ve(o.x, o.y + 1.6, o.z, q.x, pecho(q) + .2, q.z, q.caja)) o.visto.push(q); }
  if (o.visto.length) { let k = 0; for (const e of S.T) if (e.ox === undefined || RELOJ - e.objT > 5) { const q = o.visto[k++ % o.visto.length]; e.ox = q.x + ra(-1.5, 1.5); e.oz = q.z + ra(-1.5, 1.5); e.oy = q.y + 1; e.objT = e.ultT = RELOJ; } }
  ponActo(o, 'prismaticos', { mudo: 1, mando: 1, hasta: RELOJ + ra(3, 5) }); o.yaw = Math.atan2(S.ex - o.x, S.ez - o.z); o.mira = { x: S.ex, z: S.ez }; MANDO.n.prism++;
}

/* ---------- quién manda */
function mandoJefe() {
  let tte = null, of = null; for (const e of ENT) { if (e.b !== JUG.b || !mandoEntero(e) || !/_of$/.test(e.uni)) continue; if (esTte(e)) tte = e; else if (e.n !== 'Molina' && !of) of = e; }
  const o = tte || mandoSarg() || of; if (o) return o; if (!MANDO.e) return null;
  /* sin oficial ni sargento: toma la voz el que estaba más cerca */ let m = null, md = 20; for (const e of ENT) if (e.b === JUG.b && mandoEntero(e) && e.orden && (e.orden.t === 'def' || e.orden.t === 'seg') && e.arma !== 'fm' && e.rol !== 'medico') { const d = hyp(e.x - MANDO.e.x, e.z - MANDO.e.z); if (d < md) { md = d; m = e; } } return m;
}
function mandoSuelta() { if (MANDO.e && MANDO.e.act && MANDO.e.act.mando) quitaActo(MANDO.e); for (const e of ENT) { e.mnd = null; e.cura = null; } MANDO.listaA.length = 0; MANDO.plan = null; }
function mandoInfanteria() {
  if (RELOJ < MANDO.t && MANDO.t - RELOJ < 1) return; MANDO.t = RELOJ + .25; mandoControla(); mandoLlega();
  let o = MANDO.e;
  if (o && !mandoEntero(o)) { /* cayó: nadie manda hasta que otro se hace cargo */ MANDO.n.cae++; if (o.act && o.act.mando) o.act = null; o.mnd = o.cura = null; MANDO.relevo = RELOJ + ra(7, 10); MANDO.plan = null; MANDO.ord = ''; MANDO.e0 = o; MANDO.e = null; if (esTte(o) && hyp(o.x - JUG.x, o.z - JUG.z) < 30) UI.aviso('Cayó el teniente', 'La línea queda sin órdenes', 2.6); return; }
  if (RELOJ < MANDO.relevo && MANDO.relevo - RELOJ < 12) return;
  if (!o) { const prev = MANDO.e0; if (prev) MANDO.e = prev; const n = mandoJefe(); MANDO.e = null; if (!n) return; o = MANDO.e = n; if (prev) { MANDO.n.relevos++; MANDO.e0 = null; o.mnd = null; mandoSena(o, 'conmigo'); if (n === mandoSarg()) mandoVoz('c6', n); } }
  else if (!esTte(o)) { const n = mandoJefe(); if (n && esTte(n)) { o = MANDO.e = n; } }
  if (RELOJ < MANDO.ta && MANDO.ta - RELOJ < 2) return; MANDO.ta = RELOJ + 1;
  const S = mandoMira(o), ataca = esArg(o.fac), jefe = esTte(o) || /_of$/.test(o.uni) && o !== mandoSarg(); MANDO.max = Math.max(MANDO.max * .995, S.T.length); MANDO.S = S;
  if (o.propio) o.mudo = S.D > 15 ? 1 : 0; /* el oficial manda, no hace la puntería por nadie */
  /* la segunda mitad del salto */ const P = MANDO.plan; if (P && RELOJ > P.t) { MANDO.plan = null; if (S.K.length) { const vivo = (e) => mandoTropa(e, o); mandoSalto(S, P.B.filter(vivo), P.M.filter(vivo), P.paso); if (jefe) mandoSena(o, P.paso > 0 ? 'sena_adelante' : 'conmigo'); } }
  if (S.T.length >= 2 && !MANDO.plan && !o.cura) { const urge = S.mg && MANDO.ord !== 'frenar' && MANDO.ord !== 'flanquear' && S.clav > .3; if (RELOJ - MANDO.ordT > (urge ? 5 : MANDO.ord === 'flanquear' ? 13 : 10) || MANDO.ordT > RELOJ) { const k = mandoElige(o, S, ataca); if (k) mandoOrdena(o, S, k); } }
  const libre_ = o.orden && o.orden.t !== 'ret' && o.orden.t !== 'ya'; if (!libre_ && o.act && o.act.mando) { quitaActo(o); o.mira = null; } /* si el guion lo manda a otro lado, baja los prismáticos y va */
  if (jefe && libre_ && S.ex !== undefined) { /* hasta que alguien ve al enemigo, se queda donde lo puso el guion */ if (!mandoHerido(o, S)) { if (RELOJ > (o.puT || 0) || o.puT - RELOJ > 9) { o.puT = RELOJ + 5; if (!o.gesto) mandoPuesto(o, S); } if (o.mnd && o.mnd.t === 'ya' && hyp(o.mnd.x - o.x, o.mnd.z - o.z) < 2.3) { o.mnd = { t: 'def', x: o.x, z: o.z, r: 2, hasta: RELOJ + 8 }; } else if (!o.mnd && o.post && o.orden && o.orden.t === 'def') o.mnd = { t: 'def', x: o.post[0], z: o.post[1], r: 2, hasta: RELOJ + 6 }; mandoObserva(o, S); } }
}

/* ---------- capítulo VI: los carros. El del teniente Baigorria es el 5 (si lo pierde, pasa al 4 o al 9) */
function mandoCarros() {
  if (!TV.vk34.mnd) { const t0 = TV.vk34.tira; TV.vk34.tira = function (v, dt, jug) { if (jug || !(v.espera > RELOJ && v.espera < RELOJ + 4)) return t0(v, dt, jug); const m = v.mudo; v.mudo = 1; t0(v, dt, jug); v.mudo = m; }; TV.vk34.mnd = 1; }
  for (const v of VEH) if (v.vk0 !== undefined && (RELOJ > v.altoT || v.altoT - RELOJ > 3)) { if (v.vk === .01) v.vk = v.vk0; v.vk0 = undefined; }
  if (RELOJ < MANDO.t && MANDO.t - RELOJ < 1) return; MANDO.t = RELOJ + .3; if (JUG.st === 'cine') return;
  const P = VEH.filter((v) => v.tipo === 'vk34' && v.hp > 0 && v.b === JUG.b), IAv = P.filter((v) => !(JUG.veh === v && JUG.st === 'veh')); let jefe = null; for (const n of [5, 4, 9]) if ((jefe = IAv.find((v) => v.num === n))) break;
  if (MANDO.jefe && MANDO.jefe !== jefe && MANDO.jefe.hp <= 0) { MANDO.n.cae++; MANDO.relevo = RELOJ + 8; if (jefe) UI.aviso('Perdieron el carro del jefe', 'El ' + jefe.num + ' toma la columna', 3); MANDO.n.relevos += jefe ? 1 : 0; } MANDO.jefe = jefe;
  /* turnos de tiro: hasta dos carros a la vez y con la línea limpia; los otros apuntan y esperan */
  const con = IAv.filter((v) => v.obj && RELOJ - v.objT < 2.5 && !v.mudo); if (RELOJ > (MANDO.turnoT || 0) || MANDO.turnoT - RELOJ > 5) { MANDO.turnoT = RELOJ + 3.2; MANDO.tn++; const libres = con.filter((v) => !tapaAmigo(v, v.x, v.y + 1.6, v.z, v.obj.x, v.obj.y + 1, v.obj.z)), L = libres.length ? libres : con, ok = L.length < 3 ? L : [L[MANDO.tn % L.length], L[(MANDO.tn + 1) % L.length]]; for (const v of con) v.espera = ok.includes(v) ? 0 : RELOJ + 3.2; if (con.length > 2) MANDO.n.turnos++; }
  /* no cruzarse: el carro que está por meterse delante del que tira, frena un momento */
  const tiran = con.filter((v) => !(v.espera > RELOJ) && v.raf > 0).map((v) => [v, v.obj.x, v.obj.z]), mio = JUG.st === 'veh' && JUG.fuego && JUG.veh; if (mio) { const a = mio.yaw + mio.turY; tiran.push([mio, mio.x + Math.sin(a) * 60, mio.z + Math.cos(a) * 60]); }
  for (const m of IAv) { if (Math.abs(m.v) < .5 || m.vk0 !== undefined) continue; const hx = m.x + Math.sin(m.yaw) * sgn(m.v) * 4, hz = m.z + Math.cos(m.yaw) * sgn(m.v) * 4; for (const [s, tx, tz] of tiran) { if (s === m) continue; const D = hyp(tx - s.x, tz - s.z) || 1, ux = (tx - s.x) / D, uz = (tz - s.z) / D, lado = (x, z) => Math.abs((x - s.x) * uz - (z - s.z) * ux), t = (hx - s.x) * ux + (hz - s.z) * uz; if (t > 1 && t < D && lado(hx, hz) < 1.9 && lado(m.x, m.z) >= 1.9) { m.vk0 = m.vk === undefined ? 1 : m.vk; m.vk = .01; m.altoT = RELOJ + 1.4; MANDO.n.cruces++; break; } } }
  mandoSenala(jefe);
}
/* Baigorria marca lo que amenaza y el jugador quizá no vio: bandera en su torreta, una ráfaga sobre el blanco y el aviso */
function mandoSenala(j) {
  if (!j || RELOJ < MANDO.relevo && MANDO.relevo - RELOJ < 12 || RELOJ - (MANDO.senT || -99) < 14 && MANDO.senT <= RELOJ) return; let m = null, mp = 1e9, que = '';
  for (const e of ENT) { if (e.muerto || e.fuera || e.senal_ || !enemigo(JUG.b, e.b)) continue; const k = e.atC ? 0 : e.arma === 'mg' || e.mg ? 1 : e.arma === 'fm' ? 2 : 9; if (k > 2) continue; const d = hyp(e.x - JUG.x, e.z - JUG.z); if (d > 100 || d < 8 || d + k * 40 >= mp) continue; if (!veV(j, j.y + 1.9, e.x, pecho(e), e.z, e.caja)) continue; mp = d + k * 40; m = e; que = ['zapador con carga', 'ametralladora', 'fusil ametrallador'][k]; }
  if (!m) return; m.senal_ = 1; MANDO.senT = RELOJ; MANDO.n.senala++; j.obj = m; j.objT = RELOJ; j.espera = 0;
  const a = Math.atan2(m.x - JUG.x, m.z - JUG.z), r = angD(a, Math.atan2(-Math.sin(JUG.yaw), -Math.cos(JUG.yaw))), donde = Math.abs(r) < .45 ? 'Al frente' : Math.abs(r) > 2.4 ? 'Atrás' : (m.x - JUG.x) * Math.cos(JUG.yaw) - (m.z - JUG.z) * Math.sin(JUG.yaw) > 0 ? 'A la derecha' : 'A la izquierda';
  UI.aviso('Baigorria señala: ' + que, donde + ', a ' + (Math.round(hyp(m.x - JUG.x, m.z - JUG.z) / 5) * 5) + ' metros', 3.2); senal([j], 'linea', 2.2); SON.en('radio_c', JUG.x, JUG.y + 1.5, JUG.z, .5);
}
function pasoMando() {
  if (JUEGO.cap > 8 || !JUEGO.on) return;
  if (MUN.g !== MANDO.g || MANDO.k !== '' + JUEGO.cap) { MANDO.g = MUN.g; MANDO.k = '' + JUEGO.cap; MANDO.t = MANDO.ta = MANDO.ordT = MANDO.relevo = 0; MANDO.turnoT = 0; MANDO.senT = -99; MANDO.e = MANDO.e0 = MANDO.jefe = MANDO.plan = null; MANDO.llego = 0; MANDO.ord = ''; MANDO.max = 0; MANDO.ex = MANDO.ez = undefined; MANDO.sig = RELOJ; MANDO.uv = -99; MANDO.voz = {}; MANDO.listaA.length = 0; }
  if (JUEGO.cap === 6) return mandoCarros();
  if (JUEGO.cap < 2) return;
  if (JUG.st === 'cine') { if (!MANDO.enCine) { MANDO.enCine = 1; mandoSuelta(); } return; } MANDO.enCine = 0;
  mandoInfanteria();
}
{ const p0 = pasoEnt; pasoEnt = function (dt) { p0(dt); pasoMando(); }; }
