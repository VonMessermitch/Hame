/* PATHFINDER · lo que el guion (95y) necesita para que la ciudad tenga decisiones y lo hecho pese después: estado guardado entre fases, el control de la calle Real,
   marcas secundarias en pantalla, oleadas que no se estiran y el cierre. Todo el control y sus distracciones son inventados (aproximación). */
'use strict';
/* lo hecho viaja con el progreso: {al: alarma en Colonia, cu: Cufré atendido, cuart: camiones contados, sub: ya se cortó la línea, sec: secundarios al último punto}. Sin dato = no se sabe (entrada directa) */
const colEst = () => PROG.col || (PROG.col = {});
/* al entrar a una fase: fase 0 borra todo; en las demás los secundarios vuelven a como estaban en el punto (lo del intento fallido no cuenta) */
function colEntra(f) { if (!f) PROG.col = {}; const E = colEst(); if (f !== 3) E.sub = 0; SEC.length = 0; (E.sec || []).forEach((v, i) => { if (v === 0 || v === 1) SEC[i] = v; }); guardar(); }
function colGuarda(o) { Object.assign(colEst(), o, { sec: SEC.slice() }); guardar(); }
/* ---------------------------------------------------------------- marcas secundarias: un rombo pálido sobre el lugar; si queda fuera de la vista, pegado al borde hacia donde hay que girar */
const COLM = { L: [], el: [] };
{ const p0 = IA.paso; IA.paso = (dt) => { p0(dt); if ((COLM.L.length || COLM.el.length) && JUEGO.on) COLM.pinta(); }; /* las dibuja el HUD (99s), sin tapar mandos */
  const v0 = vaciar; vaciar = function (...a) { COLM.L = []; JUG.inv = 0; /* si se sale en la escena final, no queda invulnerable */ for (const d of COLM.el) d.hidden = true; return v0(...a); }; }
const colMarca = (q) => { if (!COLM.L.includes(q)) COLM.L.push(q); }, colDesmarca = (q) => { COLM.L = COLM.L.filter((w) => w !== q); if (!COLM.L.length) for (const d of COLM.el) d.hidden = true; };
/* ---------------------------------------------------------------- control en la calle Real: dos hombres con farol, sacos y un brasero. Se rodea por lo oscuro (al oeste), se distrae con una piedra o se evita yendo por el puerto */
const COL_CONTROL = { puesto: [-37, -28], piedra: [-52, -50], ruido: [-13, -60] };
function colControl(R_) {
  const [px, pz] = COL_CONTROL.puesto, [sx, sz] = COL_CONTROL.piedra, [rx, rz] = COL_CONTROL.ruido, v = R_(['uru', 'uru_sv'], [[px, pz]], { n: 2, fijo: 1, yaw: PI, quien: 'cp36' });
  for (const [n, x, z, r] of [['e_sacos', px + 2.3, pz - 1.4, .1], ['e_cajon', px + 2.5, pz + .6, .5], ['c_barril', px - 3.6, pz - 1, 0]]) { const m = modelo(n); m.position.set(x, MUN.alt(x, z), z); m.rotation.y = r; MUN.g.add(m); caja(x, z, .7, .7, 0, MUN.alt(x, z) + .7, r, { cub: 1, tipo: 'dura' }); }
  colFarolPiso(px + 1.8, pz - 2.4);
  /* parados en el control miran al norte, de donde se espera al que viene */ const mira = () => v.G.forEach((e, k) => { e.mira = { x: px + (k ? -9 : 3), z: pz - 40 }; }); mira(); { const f0 = v.o.fn; v.o.fn = (w) => { for (const e of v.G) e.mira = null; if (f0) f0(w); }; }
  const marca = { x: sx, z: sz, t: 'Piedra' }; let visto = 0, va = 0; const vivos = () => v.G.some((e) => !e.muerto && !e.fuera);
  const u = uso(sx, sz, 3, 'Tirar una piedra contra las chapas', () => {
    if (va || v.al || !vivos()) return; va = 1; colDesmarca(marca); SON.ui('g_tira', .5);
    lateral((function* () { yield .7; SON.en('cr_chapa1', rx, 1, rz, 1.4, .05); SON.en('a_perro1', rx + 3, .6, rz + 2, .9, .2); yield .8; if (v.al) return; decir('cp36');
      const ir = (x, z, fijo) => { for (const e of v.G) e.mira = null; v.via = [[x, z]]; v.i = 0; v.pau = 0; v.q++; v.o.fijo = fijo; }; v.o.vel = 1.7; ir(rx, rz, 0); UI.aviso('Fueron a mirar', 'Pasá por el otro lado mientras están de espaldas', 4);
      let t = RELOJ; yield () => v.al || !vivos() || hyp(v.G[0].x - rx, v.G[0].z - rz) < 3 || RELOJ - t > 42; yield 9; if (v.al) return; v.o.vel = 1.4; ir(px, pz, 0); t = RELOJ; yield () => v.al || !vivos() || hyp(v.G[0].x - px, v.G[0].z - pz) < 2.2 || RELOJ - t > 70; if (v.al) return; v.o.vel = 1.15; v.o.fijo = 1; for (const e of v.G) { e.orden = { t: 'def', x: e.x, z: e.z, r: .5 }; e.dx = undefined; } mira(); va = 0; })());
  }, { dura: .7, una: 0 });
  lateral((function* () { while (true) { yield .5; if (v.al || !vivos()) break; const d = hyp(JUG.x - px, JUG.z - pz); if (!visto && d < 52 && USOS.includes(u)) { visto = 1; UI.aviso('Control en la calle Real', 'Rodealo por lo oscuro, al oeste, o hacé ruido lejos', 6); colMarca(marca); } if (visto && (d > 75 || JUG.z > pz + 16)) { colDesmarca(marca); visto = d > 75 ? 0 : 2; } } colDesmarca(marca); quitarUso(u); })());
  return v;
}
/* ---------------------------------------------------------------- potrero */
/* como «pasa», pero a mitad del plazo los que quedaron lejos o perdidos se arriman: la oleada no se estira buscando a uno */
function* colPasa(n, seg) { const t = RELOJ; let k = 0; yield () => { if (!k && RELOJ - t > seg * .55) { k = 1; for (const e of ENT) if (e.b === 'U' && !e.muerto && !e.fuera && !e.en && !e.rend) { e.fijo = 0; e.orden = { t: 'def', x: lerp(e.x, 14, .6), z: lerp(e.z, -128, .6), r: 9 }; e.dx = undefined; } } return quedan('U') <= n || RELOJ - t > seg; }; }
/* lo que se hizo antes, dicho al llegar: un aviso por cosa */
function* colParte(E) {
  const L = []; if (E.al === 1) L.push(['En Colonia dieron la alarma', 'Van a ser más, y por dos lados']); if (E.al === 0) L.push(['Colonia todavía no avisó', 'Van a llegar menos']);
  if (E.cu === 1) L.push(['Cufré llegó rengueando', 'Un fusil más en la pirca']); if (E.cuart === 1) L.push(['Contaste los camiones del cuartel', 'Barrionuevo cubre el camino. Vas a saber por dónde vienen. Una granada más']);
  for (const [a, b] of L) { yield 4.6; UI.aviso(a, b, 4.2); }
}
/* cierre: secundarios y lo que cambió por cada cosa hecha */
function* colCierre(txt) {
  const c = CAPS[JUEGO.cap], E = colEst(), F = [];
  if (E.al !== undefined) F.push(E.al ? 'Colonia dio la alarma: al potrero llegó más gente, por el camino y por el este.' : 'La ciudad no alcanzó a avisar: al potrero llegó menos gente.');
  if (E.cu !== undefined) F.push(E.cu ? 'Cufré, con la pierna vendada, tiró desde la pirca.' : 'Cufré quedó en el galpón, sin que nadie lo atendiera.');
  if (E.cuart !== undefined || E.al !== undefined) F.push(E.cuart ? 'Los camiones del cuartel se esperaron donde se bajaron.' : 'Nadie contó los camiones del cuartel: aparecieron sin aviso.');
  objetivo(''); yield* fundido(1, 1.4, '<h2>' + c.n + '</h2><p>' + txt + '</p><p>' + c.sec.map((s, i) => (SEC[i] ? '✓ ' : '— ') + s).join('<br>') + '</p>' + (F.length ? '<p style="font-size:.82em;opacity:.8">' + F.join('<br>') + '</p>' : '')); if (!JUEGO.rapido) yield 8;
}
