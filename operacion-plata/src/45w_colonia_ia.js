/* IA DE «PATHFINDER» (col1). Todo lo de este archivo corre solo en ese capítulo; la máquina de estados sigue siendo la de 45_ia.js y 45v_vigilia.js.
   · La patrulla que no sospecha no «piensa» combate (ni apunta a Nievas).
   · Nievas va un paso atrás y al costado de DeLara, nunca adelante, y si se pierde en las calles vuelve sin que se vea.
   · De noche y con niebla nadie ve lejos, salvo a la luz de un farol o por el fogonazo.
   · El potrero: las escuadras uruguayas fijan y flanquean; la retirada es por mitades.
   · Una piedra para distraer. */
'use strict';
const VIGC = { obs: null, piedra: null, pT: 0, pV: 0, aviso: 0, t: 0, gran: 0, lado: 1, rumbo: 0, jx: 0, jz: 0, vel: 0, nT: 0, nd: null };
const colIA = () => JUEGO.on && typeof COLCAP !== 'undefined' && JUEGO.cap === COLCAP;
IA.esc = () => colIA() && JUEGO.fase >= 3;
/* ---------------------------------------------------------------- hasta dónde se ve: 40 m de noche, más a la luz, menos agachado en el pasto; el que acaba de tirar se delata por el fogonazo */
function colAlcance(e, o) {
  if (o.tFog !== undefined && RELOJ - o.tFog < 2.5 && RELOJ >= o.tFog) return 68; const ag = o === JUG ? JUG.ag : o.agS || 0; let r = 36 + 34 * vigClaro(o.x, o.z); if (ag > .5) r *= vigPasto(o.x, o.z) ? .45 : .75; if (e && e.obj === o) r *= 1.2; /* al que ya tenía, lo sigue un poco más */ return r;
}
const colTapa0 = (t0) => { const f = (o) => !!(t0 && t0(o)) || colIA() && !!o && !o.tipo && !!VIGC.obs && hyp(o.x - VIGC.obs.x, o.z - VIGC.obs.z) > colAlcance(VIGC.obs, o); f.col = f.vig = 1; return f; };
{ const d0 = dispara; dispara = function (e, bl) { const b = e.balas; d0(e, bl); if (e.balas !== b) e.tFog = RELOJ; };
  const r0 = IA.ruido; IA.ruido = (x, z, b) => { if (colIA() && b === JUG.b && hyp(x - JUG.x, z - JUG.z) < 1.5) JUG.tFog = RELOJ; r0(x, z, b); }; }
/* ---------------------------------------------------------------- Nievas */
/* un lugar atrás y al costado: libre en la grilla y sin pared entre él y DeLara */
function colAtras() {
  const s = Math.sin(VIGC.rumbo), c = Math.cos(VIGC.rumbo), N = MUN.nav, y = JUG.y; /* rumbo: hacia dónde camina (−sin, −cos) */
  for (const [at, lad] of [[1.8, 1.5], [1.8, -1.5], [3, .5], [3.4, -.6], [.6, 1.6], [.6, -1.6], [1.6, 0]]) { const l = lad * VIGC.lado, x = JUG.x + s * at + c * l, z = JUG.z + c * at - s * l; if (N && N.C[navK(x, z)]) continue; if (!ve(JUG.x, y + .8, JUG.z, x, suelo(x, z, y) + .8, z)) continue; if (at < 1 && l !== lad) VIGC.lado = -VIGC.lado; return [x, z]; }
  return null;
}
function colNievas(e, p0) {
  const L = e.orden, d = hyp(e.x - JUG.x, e.z - JUG.z), dt = .2; e.tT = dt; if (!VIGC.nd) VIGC.nd = [e.x, e.z, RELOJ];
  const p = colAtras(), pelea = !e.mudo;
  /* perdida o trabada: reaparece a la espalda, solo si no se la está mirando ni se va a ver llegar */
  if (hyp(e.x - VIGC.nd[0], e.z - VIGC.nd[1]) > .7 || d < 6) VIGC.nd = [e.x, e.z, RELOJ];
  if (p && (d > 24 || d > 8 && RELOJ - VIGC.nd[2] > 3.5) && !enPantalla(e)) { const s = Math.sin(JUG.yaw), c = Math.cos(JUG.yaw); if ((p[0] - JUG.x) * s + (p[1] - JUG.z) * c > 0 || d > 45) { e.x = p[0]; e.z = p[1]; e.y = suelo(p[0], p[1], JUG.y + .5); e.ruta = null; e.dx = undefined; VIGC.nd = [e.x, e.z, RELOJ]; VIGC.tp = (VIGC.tp || 0) + 1; return; } }
  if (pelea) { e.vMax = 0; if (p) { e.orden = { t: 'def', x: p[0], z: p[1], r: 4 }; p0(e); if (e.orden && e.orden.t === 'def') e.orden = L; } else p0(e); return; }
  e.obj = null; e.veo = false; if (!p) return;
  const vel = VIGC.vel, adelante = (e.x - JUG.x) * -Math.sin(VIGC.rumbo) + (e.z - JUG.z) * -Math.cos(VIGC.rumbo) > .4, lejos = hyp(e.x - p[0], e.z - p[1]);
  if (vel < .3 && d < 4.5 && d > 1.2 && !adelante || lejos < .7) { e.ruta = null; e.dx = undefined; return; }
  e.vMax = cl(vel * (adelante && vel > .3 ? .45 : 1) + (lejos > 2.5 ? 1.4 : .2), e.ag > .5 ? 1.2 : 1.5, 4.8); irA(e, p[0], p[1]);
}
/* ---------------------------------------------------------------- quién piensa qué */
{ const p0 = pensar; pensar = function (e) {
  if (!colIA()) return p0(e); VIGC.obs = e;
  if (e.vig && !e.vig.al) { e.tT = ra(.25, .4); const o = e.orden; if (o && hyp(o.x - e.x, o.z - e.z) > (o.r || 1.2)) irA(e, o.x, o.z); return; }
  const o = e.orden; if (ESQ && e === ESQ.nievas && o && o.t === 'seg') return colNievas(e, p0);
  /* retirada ordenada: una mitad aguanta y tira mientras la otra se va */
  if (JUEGO.fase === 4 && e.b === 'U' && o && o.t === 'ret') { if (e.relT === undefined) e.relT = RELOJ + (e.id % 2 ? 0 : 5.5); if (RELOJ < e.relT) { e.orden = { t: 'def', x: e.x, z: e.z, r: 3 }; p0(e); if (e.orden && e.orden.t === 'def') e.orden = o; /* null: se rindió o cayó herido dentro de p0 */ return; } }
  p0(e);
}; }
/* ---------------------------------------------------------------- las escuadras: quién ataca, quién tiene granada y qué saben los que todavía no vieron a nadie */
function colEscuadras() {
  const amigos = ESQ ? Object.values(ESQ) : []; for (const e of amigos) if (e && e.b === JUG.b) e.ataca = 0; let dato = null; const U = [];
  for (const e of ENT) { if (e.muerto || e.fuera || e.b !== 'U' || e.en || e.vig && !e.vig.al) continue; if (e.ataca === undefined) { e.ataca = 1; if (e.arma === 'fusil' && VIGC.gran < 4 && e.id % 4 === 0) { e.gran = 1; e.granT = RELOJ + ra(8, 20); VIGC.gran++; } } U.push(e); if (e.veo && e.obj && (!dato || e.objT > dato.t)) dato = { x: e.ox, z: e.oz, t: e.objT }; }
  /* el que no ve a nadie usa lo que vio otro; y si nadie vio nada, los faroles del potrero, que de noche se ven de lejos: van hacia ahí y tiran sobre la zona */
  if (JUEGO.fase === 4) for (const e of U) { if (e.veo || e.orden && e.orden.t === 'ret' || e.ox !== undefined && RELOJ - e.objT < 5) continue; const [x, z] = dato ? [dato.x, dato.z] : [CAMC.campo[0] + 22, -134]; e.ox = x + ra(-6, 6); e.oz = z + ra(-4, 4); e.oy = undefined; e.objT = RELOJ; }
}
/* el camión parado no figura en la grilla de navegación (es una caja móvil): se lo marca, o los que bajan caminan contra él */
function colVehNav() {
  const N = MUN.nav; if (!N) return; for (const v of VEH) { if (v.enNav || Math.abs(v.v || 0) > .15) { if (!v.enNav) v.quietoT = undefined; continue; } if (v.quietoT === undefined) v.quietoT = RELOJ; if (RELOJ - v.quietoT < 1.5) continue; v.enNav = 1; const s = Math.sin(v.yaw), c = Math.cos(v.yaw); for (let a = -3.2; a <= 3.2; a += .5) for (let l = -1.4; l <= 1.4; l += .5) N.C[navK(v.x + s * a + c * l, v.z + c * a - s * l)] = 1; for (const e of ENT) if (e.ruta && hyp(e.x - v.x, e.z - v.z) < 14) { e.ruta = null; e.dx = undefined; } }
}
/* ---------------------------------------------------------------- la piedra: agachado cerca de una ronda, se tira hacia donde se mira; van a ver donde cae */
function colPiedra() {
  let hay = 0; if (JUEGO.fase >= 1 && JUEGO.fase <= 3 && JUG.st === 'pie' && JUG.ag > .5 && RELOJ > VIGC.pT && VIG.L.some((v) => !v.al && v.G.some((e) => !e.muerto && hyp(e.x - JUG.x, e.z - JUG.z) < 30)) && !USOS.some((u) => u !== VIGC.piedra && hyp((u.e || u).x - JUG.x, (u.e || u).z - JUG.z) < u.r)) hay = 1;
  const u = VIGC.piedra, esta = u && USOS.includes(u); if (!hay) { if (esta) quitarUso(u); return; }
  if (!esta) { VIGC.piedra = uso(JUG.x, JUG.z, 1, 'Tirar una piedra', colTira, { una: 0 }); if (!VIGC.aviso) { VIGC.aviso = 1; UI.aviso('Podés distraerlos', 'Agachado, tirá una piedra hacia donde mirás', 5); } }
  VIGC.piedra.x = JUG.x; VIGC.piedra.z = JUG.z;
}
function colTira() {
  VIGC.pT = RELOJ + 7; quitarUso(VIGC.piedra); const dx = -Math.sin(JUG.yaw), dz = -Math.cos(JUG.yaw), y = JUG.y + 1.3, D = Math.max(2, rayo(JUG.x, y, JUG.z, dx, .12, dz, cl(13 + JUG.pit * 14, 6, 19)) - .5), x = JUG.x + dx * D, z = JUG.z + dz * D, y1 = suelo(x, z, JUG.y + .5) + .06, x0 = JUG.x, z0 = JUG.z, T_ = .35 + D * .04;
  const m = new T.Mesh(gS, new T.MeshLambertMaterial({ color: 0x8a847a })); m.scale.setScalar(.09); MUN.g.add(m); SON.ui('g_tira', .35); let t = 0, ok = 0;
  MUN.anim.push((_, dt) => { if (ok) return; t += dt; const k = Math.min(1, t / T_); m.position.set(lerp(x0, x, k), lerp(y, y1, k) + Math.sin(k * PI) * D * .12, lerp(z0, z, k)); if (k >= 1) { ok = 1; SON.en('g_piedra', x, y1, z, .9, .12); VIGC.pV = vigRuido(x, z, 15); } });
}
/* ---------------------------------------------------------------- reloj propio: cinco veces por segundo */
{ const p0 = IA.paso; IA.paso = (dt) => {
  if (!colIA()) return p0(dt); if (!MUN.tapa || !MUN.tapa.col) MUN.tapa = colTapa0(MUN.tapa); VIGC.obs = null;
  /* rumbo del jugador: el de la marcha; quieto, se conserva */ const vx = JUG.x - VIGC.jx, vz = JUG.z - VIGC.jz, v = hyp(vx, vz) / (dt || 1); VIGC.jx = JUG.x; VIGC.jz = JUG.z; if (v < 9) VIGC.vel += (v - VIGC.vel) * Math.min(1, dt * 6); if (v > .5 && v < 9) VIGC.rumbo += angD(VIGC.rumbo, Math.atan2(-vx, -vz)) * Math.min(1, dt * 3);
  p0(dt); VIGC.t -= dt; if (VIGC.t > 0) return; VIGC.t = .2; colVehNav(); if (JUEGO.fase >= 3) colEscuadras(); colPiedra();
  /* los pasos de quien corre (o camina sin cuidado, pegado) también se oyen */ if (VIG.L.length && JUG.st === 'pie' && RELOJ > VIGC.nT) { const r = VIGC.vel > 4.2 ? 11 : VIGC.vel > 1.2 && JUG.ag < .5 ? 3.2 : 0; if (r && vigRuido(JUG.x, JUG.z, r)) VIGC.nT = RELOJ + 2.5; }
};
  const v0 = vaciar; vaciar = function (...a) { VIGC.piedra = VIGC.nd = null; VIGC.pT = VIGC.nT = VIGC.gran = VIGC.t = 0; JUG.tFog = undefined; return v0(...a); }; }
