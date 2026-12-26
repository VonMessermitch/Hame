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
{ const s = document.createElement('style'); s.textContent = '.meta2{position:absolute;left:0;top:0;width:90px;margin:-8px 0 0 -45px;text-align:center;font-size:12px;font-weight:700;color:#cfd8c8;text-shadow:0 0 2px #000,0 1px 3px #000;pointer-events:none}.meta2 i{display:block;width:9px;height:9px;margin:0 auto 4px;border:2px solid #cfd8c8;transform:rotate(45deg);box-shadow:0 0 3px #000}#hud.cine .meta2{display:none}'; document.head.append(s);
  const pinta = () => { if (COLM.pinta) return COLM.pinta(); /* el HUD (99s) las acomoda sin tapar mandos */ const L = COLM.L; while (COLM.el.length < L.length) { const d = document.createElement('div'); d.className = 'meta2'; d.append(document.createElement('i'), document.createElement('span')); $('#hud').append(d); COLM.el.push(d); }
    COLM.el.forEach((d, i) => { const q = L[i]; d.hidden = !q || JUG.st === 'cine' || hyp(q.x - JUG.x, q.z - JUG.z) < 3.5; if (d.hidden) return; const D = hyp(q.x - CAM.position.x, q.z - CAM.position.z), a = angD(0, JUG.yaw - (Math.atan2(q.x - CAM.position.x, q.z - CAM.position.z) - PI)); _va.set(q.x, suelo(q.x, q.z) + 1.8, q.z).project(CAM); const v = Math.abs(a) < 1.3 && _va.z < 1 && Math.abs(_va.x) < .86;
      const X = v ? (_va.x * .5 + .5) * innerWidth : a > 0 ? innerWidth * .9 : innerWidth * .1, Y = v ? cl((-_va.y * .5 + .5) * innerHeight, innerHeight * .2, innerHeight * .66) : innerHeight * (.36 + i * .1); d.style.transform = 'translate(' + X + 'px,' + Y + 'px)'; d.lastChild.textContent = (v ? '' : a > 0 ? '› ' : '‹ ') + q.t + ' ' + Math.round(D) + ' m'; }); };
  const p0 = IA.paso; IA.paso = (dt) => { p0(dt); if ((COLM.L.length || COLM.el.length) && JUEGO.on) pinta(); };
  const v0 = vaciar; vaciar = function (...a) { COLM.L = []; for (const d of COLM.el) d.hidden = true; return v0(...a); }; }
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
    if (va || v.al || !vivos()) return; va = 1; colDesmarca(marca); SON.ui('g_lanza', .5);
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
