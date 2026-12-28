/* REPERTORIO · dónde se usa cada captura: maneras de andar y de estar según quién es y qué le pasa, y lo que hace el cuerpo solo
   (tirarse al piso, levantarse, esquivar una granada, llegar barriéndose a la cobertura, patear al que se le vino encima, quedarse sin aire, hablar con las manos).
   La lista de capturas y de dónde salen está en docs/ANIMACIONES.md */
'use strict';
const ROL = { /* por cómo es cada uno */
  oficial: ['p_tieso', 'p_orgulloso', 'p_manos_atras', 'p_zancadas', 'c_orgulloso', 'p_jarra'], pesado: ['p_pesado', 'c_pesado', 'p_piernas_abiertas', 'l_camina2'], civil: ['p_apurado', 'p_viejo', 'p_hombros', 'p_gentio', 'c_viejo', 'p_cubierto', 'p_baston', 'c_apurado', 'p_abatido'], mujer: ['p_neutro', 'p_cubierto', 'c_neutro', 'p_apurado', 'p_abatido'],
  noche: ['p_sigilo', 'p_puntillas', 'p_oscuridad', 'c_agachado', 'p_sigilo'], alerta: ['p_asalto', 'c_neutro', 'p_agachado', 'l_camina3', 'p_asalto'], tropa: ['l_camina', 'p_pesado', 'c_neutro', 'l_camina2', 'p_canchero', 'p_marcha', 'l_camina3', 'p_neutro', 'c_contento', 'p_echado_atras', 'p_hombros', 'p_bolsillos', 0], bajo: ['p_seguido', 'c_seguido', 'p_encorvado', 'p_agachado'], herido: ['p_rengo_i', 'p_rengo_d', 'p_arrastra', 'c_rengo'], atras: ['a_neutro', 'a_apurado', 'a_neutro'] };
const deId = (L, e, k) => L[((e.id || 0) * 7 + (k || 0)) % L.length], esCivil = (e) => /^(civ|sal|pue|pub|her)(_|$)/.test(e.uni);
/* solo los pasos cuya zancada da para esa velocidad: si no, el muñeco pedalea */
const cabePaso = (n, v) => { const m = MV[n]; return m && v / m.v < 1.5 && v / m.v > .45; }, deVel = (L, e, v) => { for (let k = 0; k < L.length; k++) { const n = L[((e.id || 0) * 7 + k) % L.length]; if (n && cabePaso(n, v)) return n; } return 0; };
function andarRol(e, v, atras) {
  if (atras) return e.sup > .6 ? 'a_seguido' : deVel(ROL.atras, e, v); if (e.hp < e.hpM * .42 && !e.inm) return v > 1.4 ? 'c_rengo' : deVel(ROL.herido, e, v); if (e.muj) return e.sup > .4 || v > 2.4 ? 'c_apurado' : deVel(ROL.mujer, e, v); if (esCivil(e)) return e.sup > .4 || v > 2.4 ? 'c_apurado' : deVel(ROL.civil, e, v);
  if (e.sup > .7) return deVel(ROL.bajo, e, v); if (/_of$/.test(e.uni) && !e.obj) return deVel(ROL.oficial, e, v); if (/^(fm|mg)$/.test(e.arma || '')) return deVel(ROL.pesado, e, v); if (MUN.sigilo || e.sigilo) return deVel(ROL.noche, e, v); if (e.obj || RELOJ - (e.veoT || -99) < 12) return deVel(ROL.alerta, e, v); return deVel(ROL.tropa, e, v);
}
const corridaRol = (e) => e.g.J.prop && (e.carga || e.sup > .9 || e.orden && e.orden.t === 'ret') && MV[e.id % 2 ? 'l_pique' : 'l_pique2'] || 0;
/* cómo está parado el que no hace nada. e.q0 lo fija un guion ('q_jarra', 'q_cruzado'…; 0 = la de siempre) */
const PARADO = { oficial: ['q_manos_atras', 'q_jarra', 'q_orgulloso'], mujer: ['q_cruzado', 'q_neutro', 'q_abatido', 'q_mira_arriba'], civil: ['q_bolsillos', 'q_viejo', 'q_cruzado', 'q_abatido', 'q_neutro'], tropa: ['q_neutro', 'q_bolsillos', 'q_mira_arriba', 'q_jarra', 'q_neutro', 'q_manos_atras', 'q_cruzado'] };
function descansoDe(e, mo, mv) {
  e.desc = 0; if (!PESO.on || !e.g.J.prop || mo && mo !== 'quieto' || e.arma3 && !e.sinArma && !e.colgada || e.mg || e.mgun || e.radio || e.q0 === 0 || mv > .9) return null; const n = e.q0 || paradoDe(e, PARADO[/_of$/.test(e.uni) ? 'oficial' : e.muj ? 'mujer' : esCivil(e) ? 'civil' : 'tropa']), c = TOMAS[n]; if (c) e.desc = 1; return c || null;
}
const ocioDe = (e) => { const L = OCIOS.filter((q) => TOMAS[q[0]] && (!/_of$/.test(e.uni) || /estira|q_|dolor/.test(q[0])) && (!MUN.nieve || !/piso|recost|codo/.test(q[0]))); return L.length ? L[R() * L.length | 0] : OCIOS[3]; };
/* una captura que no cierra se usa ida y vuelta */
function idaVuelta(n) { const c = TOMAS[n]; if (!c || c.m || c.b) return n; const k = n + '~'; if (TOMAS[k]) return k; const A = c.n, B = Math.max(1, A * 2 - 2), q = new Float32Array(B * NB * 4), h = c.h && new c.h.constructor(B * 3); for (let i = 0; i < B; i++) { const j = i < A ? i : 2 * A - 2 - i; for (let b = 0; b < NB * 4; b++) q[i * NB * 4 + b] = c.q[j * NB * 4 + b]; if (h) for (let b = 0; b < 3; b++) h[i * 3 + b] = c.h[j * 3 + b]; } TOMAS[k] = Object.assign({}, c, { n: B, d: c.d * B / A, q, h: h || c.h, b: 1 }); return k; }
/* queda haciendo algo hasta nuevo aviso: vida(e, 'come'), 'charla', 'cosecha', 'arregla', 'baranda', 'telefono', 'baila'… */
function vida(e, n, o) { if (!TOMAS[n]) return null; o = Object.assign({ bucle: 1, quieto: 1, funde: .4, arma: 0, vel: ra(.9, 1.08) }, o); return hacer(e, idaVuelta(n), o); }
/* el que habla mueve las manos y la cabeza según lo que dice; y mueve la boca aunque no sea de la escuadra */
function gestoHabla(q, t, d) {
  OJOS.h = null; const N = QUIEN[q] && QUIEN[q][0], e = typeof ESQ !== 'undefined' && ESQ && ESQ[q] || ENT.find((x) => x.voz === q || x.n && !x.muerto && N && N.includes(x.n)); if (!e || e.muerto || e.fuera) return; OJOS.h = e; e.voz = q; if (!PESO.on || e.toma || e.gC || e.act || e.es || !e.g.J.prop || e.modo && e.modo !== 'quieto' || e.arma3 && !e.sinArma && !e.colgada && e.arma !== 'pistola' || e.en || e.vf > .3 || e.lej > 30) return;
  const n = /^(no|nunca|nadie|ni )\b/i.test(t.replace(/^[¡¿]/, '')) ? 'dice_no' : /^(sí|bien|bueno|gracias|está bien|vamos)\b/i.test(t.replace(/^[¡¿]/, '')) ? 'dice_si' : /^¡/.test(t) ? 'q_enojado' : R() < .75 ? 'charla' : null; if (!n || !TOMAS[n]) return; const z = vida(e, n, { bucle: 0, seg: Math.max(1.2, d - .2), funde: .45, vel: .9 }); if (z && e.mira) e.miraT = e.mira === JUG ? JUG : e.mira;
}
const OCUPA = { mujer: ['charla', 'q_mira_arriba', 'dice_no', 'q_abatido', 'q_cruzado', 'dice_si', 'arregla'], hombre: ['charla', 'brazos_cruzados', 'q_viejo', 'dice_no', 'q_mira_arriba', 'q_bolsillos', 'q_enojado', 'dolor_espalda', 'arregla'] };
/* ---------- la mirada: quién habla, dónde reventó, el que se acerca. Mueve la cabeza (e.mirY) y nada más: el cuerpo sigue en lo suyo */
const OJOS = { h: null };
function mirada(e, dt) {
  let x, z, k = 0, v = 5; if (e.sobT > RELOJ) { x = e.sobX; z = e.sobZ; k = 1; v = 9; }
  else if (!e.obj && !(e.ap || e.rec > 0 || e.carga) && !(e.sup > .7)) { const H = OJOS.h;
    if (H && RELOJ < VOZ.hasta && !H.muerto && !H.fuera) { if (H !== e) { if (hyp(H.x - e.x, H.z - e.z) < 11 && (e.b === H.b || e.b === 'C')) { x = H.x; z = H.z; k = .85; } } else if (hyp(JUG.x - e.x, JUG.z - e.z) < 9) { x = JUG.x; z = JUG.z; k = .9; } }
    else if (JUG.st === 'pie' && e.vf < .4) { const d = hyp(JUG.x - e.x, JUG.z - e.z); if (d < 3.4 && (RELOJ + (e.id || 0) * 1.7) % 9 < 2.6) { x = JUG.x; z = JUG.z; k = .8; } }
    if (!k && e.vf > 1 && e.vf < 3 && (e.id || 0) % 2 === 0) { /* de marcha, ojea ventanas y costados */ const q = Math.sin(RELOJ * .5 + (e.id || 0) * 2.1); e.mirY = (e.mirY || 0) + ((Math.abs(q) > .6 ? sgn(q) * .75 : 0) - (e.mirY || 0)) * Math.min(1, dt * 2.5); return; } }
  let a = 0; if (k) { a = angD(e.yaw, Math.atan2(x - e.x, z - e.z)); a = Math.abs(a) > 2.3 ? 0 : cl(a, -1.1, 1.1) * k; } e.mirY = (e.mirY || 0) + (a - (e.mirY || 0)) * Math.min(1, dt * v); if (Math.abs(e.mirY) < .002) e.mirY = 0;
}
/* ---------- sobresalto: la bala que pasa rozando o la explosión que no lo tocó lo encogen hacia el otro lado. f fuerza, (x, z) de dónde vino */
function sobresalta(e, f, x, z, dur) {
  if (!PESO.on || e.muerto || e.fuera || e.lej > (CAL.px < 1 ? 22 : 40) || RELOJ < (e.sobN || 0) && !(f > (e.sobF || 0) * 1.4)) return; const P = e.pesoS, dx = e.x - x, dz = e.z - z, d = hyp(dx, dz) || 1, s = Math.sin(e.yaw), c = Math.cos(e.yaw); e.sobN = RELOJ + ra(.55, 1.1); e.sobF = f; e.sob = Math.max(e.sob || 0, Math.min(1, f)); e.sobA = (dx * c - dz * s) / d; e.sobB = (dx * s + dz * c) / d; if (dur) { e.sobT = RELOJ + dur; e.sobX = x; e.sobZ = z; }
  if (P && !e.en && !e.montura) { P.vh += 1.5 * f; P.vp += e.sobB * 1.5 * f + .7 * f; P.vr -= e.sobA * 1.7 * f; }
}
{ const s0 = silbar; silbar = function (ax, ay, az, dx, dy, dz, d, b) { s0(ax, ay, az, dx, dy, dz, d, b); for (const e of ENT) { if (e.muerto || e.lej > 40 || !enemigo(e.b, b)) continue; const t = cl((e.x - ax) * dx + (e.z - az) * dz, 0, d); if (t < 3) continue; const x = ax + dx * t, z = az + dz * t, q = hyp(x - e.x, z - e.z); if (q < 1.5 && Math.abs(ay + dy * t - e.y - 1.2) < 1.3) sobresalta(e, .75 - q * .3, q > .05 ? x : ax, q > .05 ? z : az); } }; }
{ const s0 = estallido; estallido = function (x, y, z, r, tipo) { s0(x, y, z, r, tipo); for (const e of ENT) { if (e.muerto || e.lej > 40) continue; const d = hyp(e.x - x, e.z - z), R0 = r * 5; if (d < R0) sobresalta(e, cl(1.25 * (1 - d / R0), .15, 1), x, z, d > r ? ra(.7, 1.5) : 0); } }; }
const EMPU = [];   /* golpes que llegan dentro de un instante */
function patea(e, o) { const n = azar(['patada', 'patada2', 'pina_cruz', 'pina_jab', 'pelea1', 'gancho', 'empuja_fuerte']); if (!n) return 0; const X = o.x - e.x, Z = o.z - e.z, D = hyp(X, Z) || 1; const c = TOMAS[n], v = c.d > 2 ? 1.7 : 1.15; if (!hacer(e, n, { vel: v, funde: .1, hasta: c.d > 2.6 ? .62 : 1, quieto: 1, gira: Math.atan2(X, Z) })) return 0; EMPU.push({ t: Math.min(.5, c.d / v * .4), e, o, X: X / D, Z: Z / D }); e.cuN = RELOJ + 2.4; if (e.lej < 30) SON.en('g_tira', e.x, e.y + 1.2, e.z, .4, .15); return 1; }
const cercaV = (e) => e.lej < (CAL.px < 1 ? 30 : 48) && !e.muerto && !e.fuera && e.g.J.prop;
function pasoRepertorio(dt) {
  for (let i = EMPU.length - 1; i >= 0; i--) { const q = EMPU[i]; if ((q.t -= dt) > 0) continue; EMPU.splice(i, 1); const { e, o } = q; if (e.muerto || o.muerto || hyp(o.x - e.x, o.z - e.z) > 1.9) continue; SON.en('caida', o.x, o.y + 1, o.z, .7); if (o === JUG) danoJug(16, e.x, e.z, e); else { herir(o, o.inm ? 6 : 46, { dx: q.X, dz: q.Z, por: e }); if (!o.muerto && libreToma(o)) { const n = azar(['empujado', 'empujado3', 'empujado4', 'golpes_doblado', 'empujado_cae']); if (n) hacer(o, n, { vel: 1.25, funde: .1, hasta: n === 'golpes_doblado' ? .45 : 1 }); } } }
  for (const e of ENT) {
    if (!cercaV(e)) { e.tumA = e.tum; continue; } if (e.sob) e.sob = Math.max(0, e.sob - dt * 2.4); mirada(e, dt);
    /* al piso y de vuelta arriba */
    if (!!e.tum !== !!e.tumA && !e.toma) { e.tumA = e.tum; if (libreToma(e) && !(e.rec > 0)) { const n = e.tum ? azar(['cuerpo_tierra', 'cuerpo_tierra2']) : azar(['alza_tierra', 'alza_tierra2']); if (n) { const c = e.tum; hacer(e, n, { vel: e.tum ? 2.1 : 2.3, funde: .16 }); e.tuS = c ? 1 : 0; continue; } } }
    if (esCivil(e) && !e.toma && !e.act && !e.es && !e.modo && !e.ruta && !e.en && e.vf < .1 && e.sup < .1 && !(e.arma3 && !e.sinArma) && VOZ.hasta < RELOJ && JUG.st !== 'cine') { e.vidT = (e.vidT === undefined ? ra(1, 7) : e.vidT) - dt; if (e.vidT < 0) { e.vidT = ra(9, 22); const n = azar(e.muj ? OCUPA.mujer : OCUPA.hombre); if (n) vida(e, n, { seg: ra(5, 10), quieto: 0 }); continue; } }
    if (!libreToma(e) || e.tum) continue;
    /* granada cerca: se tira para el otro lado */
    if (GRA.length) { let g = null; for (const q of GRA) if (q.t < 2 && q !== e.graE && hyp(q.x - e.x, q.z - e.z) < 5 && Math.abs(q.y - e.y) < 1.5) g = q; if (g) { e.graE = g; if (R() < .75) { const n = azar(['voltereta', 'voltereta2', 'cae_corriendo3', 'cuerpo_tierra']); if (n) { hacer(e, n, { gira: Math.atan2(e.x - g.x, e.z - g.z), vel: 1.75, funde: .14, hasta: n === 'voltereta' ? .6 : 1 }); continue; } } } }
    /* llega a la cobertura baja barriéndose */
    const c = e.cub; if (c && c.bajo && e.ruta && e.vf > 3.2 && e.barr !== c) { const d = hyp(c.x - e.x, c.z - e.z); if (d < 2.7 && d > 1.5) { e.barr = c; if (R() < .55 && TOMAS.desliza_ini && Math.abs(angD(e.yaw, Math.atan2(c.x - e.x, c.z - e.z))) < .5) { hacer(e, 'desliza_ini', { vel: 1.15, funde: .2, sigue: [['desliza_fin', { vel: 1.2 }]] }); e.cub = c; c.oc = e; if (e.lej < 30) SON.en('arrastra' in SON ? 'arrastra' : 'equipo', e.x, e.y, e.z, .5); continue; } } }
    /* encima y sin bayoneta: patada, trompada o empujón */
    const o = e.obj; if (o && !o.esVeh && !o.muerto && !o.fuera && e.veo && e.bay !== 2 && !blanca(e) && !(e.saca > 0) && RELOJ > (e.cuN || 0) && Math.abs(o.y - e.y) < .8 && hyp(o.x - e.x, o.z - e.z) < 1.4 && R() < dt * 5) { patea(e, o); continue; }
    if (e.pesoS && e.pesoS.f > .8 && e.vf < .2 && !o && e.sup < .1 && !e.eC) { e.pesoS.f = .35; const n = azar(['sin_aire', 'dolor_espalda', 'q_abatido']); if (n) hacer(e, n, { bucle: TOMAS[n].m || TOMAS[n].b ? 1 : 0, seg: 4.5, quieto: 1, funde: .5 }); }
  }
}
{ const p0 = pasoEnt; pasoEnt = function (dt) { p0(dt); if (PESO.on) pasoRepertorio(dt); }; }
