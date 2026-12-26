/* DIRECCIÓN DE «PATHFINDER» (col1): que los compañeros se porten como personas y que no haya tramos muertos. Todo corre solo en ese capítulo.
   Sin voces nuevas: se expresa con gesto, mirada, lugar y un renglón de texto. Nada de esto cambia a quién se ve ni quién dispara, salvo dos ayudas declaradas:
   la nube que tapa la luna acorta un poco la vista de las rondas y, con DeLara malherido, las granadas uruguayas se demoran.
   El director usa su propio azar con semilla (mismas decisiones en cada prueba) y el reloj del juego. DIRC.off lo apaga para comparar. */
'use strict';
const DIRC = { off: 0, ult: 0, sem: 1, log: [] };
const dircAz = () => (DIRC.sem = (DIRC.sem * 48271) % 2147483647) / 2147483647;
function dircCero() {
  dircFarolFuera(); dircNubeFuera(); Object.assign(DIRC, { ult: RELOJ, prox: RELOJ + 12, ev: 0, n: {}, ahoraT: 0, sem: 1938, t: 0, al: 0, seña: null, prox_ni: 0, ahora: null, rutaT: RELOJ + 20, quieto: 0, jx: 0, jz: 0, cubreT: 0, cubre: 0, mir: 0, vec: [], vecina: null, rend: new Set(), pot: {}, dicho2: 0, niebla: null, txtT: 0, combate: -99, gui: 0, despues: 0 }); DIRC.vis = new Map(); if (DIRC.el) DIRC.el.hidden = true;
}
const dircCol = () => JUEGO.on && !DIRC.off && typeof COLCAP !== 'undefined' && JUEGO.cap === COLCAP;
/* un renglón de acotación: lo que se ve hacer a alguien */
{ const s = document.createElement('style'); s.textContent = '#dirc{position:absolute;left:50%;transform:translateX(-50%);bottom:5%;max-width:38vw;width:max-content;text-align:center;font-size:13.5px;font-style:italic;color:#d9d6c6;text-shadow:0 0 3px #000,0 1px 3px #000;pointer-events:none}'; document.head.append(s); const d = DIRC.el = document.createElement('div'); d.id = 'dirc'; d.hidden = true; $('#hud').append(d); }
function dircTxt(t, seg) { if (!dircCol() || !t) return; DIRC.el.textContent = t; DIRC.el.hidden = false; DIRC.txtT = RELOJ + (seg || 4); DIRC.ult = RELOJ; DIRC.log.push([+RELOJ.toFixed(1), JUEGO.fase, t]); }
/* ---------------------------------------------------------------- cuerpo y mirada */
const dircMira = (e, x, z, s) => { if (e && !e.muerto && !e.fuera) { e.sobT = RELOJ + (s || 2); e.sobX = x; e.sobZ = z; } };   /* solo la cabeza */
const dircGira = (e, x, z) => { if (e && !e.muerto && !e.fuera) e.mira = { x, z, dirc: 1 }; }, dircSuelta = (e) => { if (e && e.mira && e.mira.dirc) e.mira = null; };
const dircGesto = (e, g) => { if (e && !e.muerto && !e.fuera) { if (e.toma) dejaToma(e); gesto(e, g); } };
const dircLado = (x, z) => { const dx = x - JUG.x, dz = z - JUG.z, c = Math.cos(JUG.yaw), s = Math.sin(JUG.yaw), a = Math.atan2(dx * c - dz * s, -dx * s - dz * c); return Math.abs(a) < .6 ? 'adelante' : Math.abs(a) > 2.4 ? 'atrás' : a > 0 ? 'a la derecha' : 'a la izquierda'; };
const dircLibre = (x, z) => !(MUN.nav && MUN.nav.C[navK(x, z)]) && ve(JUG.x, JUG.y + .8, JUG.z, x, suelo(x, z, JUG.y) + .8, z);
/* un lugar al hombro de DeLara, apenas adelante y del lado de lo que señala, para que la seña se vea */
function dircHombro(x, z) {
  const fx = -Math.sin(JUG.yaw), fz = -Math.cos(JUG.yaw), rx = -fz, rz = fx, l = (x - JUG.x) * rx + (z - JUG.z) * rz > 0 ? 1 : -1;
  for (const [a, b] of [[2.3, 1.5], [1.8, 1.7], [2.3, -1.5], [1.8, -1.7], [.8, 1.6], [.8, -1.6]]) { const X = JUG.x + fx * a + rx * b * l, Z = JUG.z + fz * a + rz * b * l; if (dircLibre(X, Z)) return [X, Z]; }
  return null;
}
/* que no repita la misma acotación */
const dircVar = (k, L) => { const n = DIRC.n['t' + k] || 0; DIRC.n['t' + k] = n + 1; return L[n % L.length]; };
/* Nievas hace una seña: se arrima, gira hacia el punto, gesto y renglón */
function dircSena(e, x, z, g, t, o) {
  o = o || {}; const p = dircHombro(x, z); DIRC.seña = { e, x, z, g, p, hecho: 0, t: RELOJ, hasta: RELOJ + (o.seg || 4), ag: o.ag === undefined ? 1 : o.ag }; DIRC.prox_ni = RELOJ + (o.seg || 4) + 5; dircMira(e, x, z, o.seg || 4); dircTxt(t, (o.seg || 4) + .5);
}
{ const n0 = colNievas; colNievas = function (e, p0) {
  if (!dircCol()) return n0(e, p0);
  /* malherido y a los tiros: se pone entre él y lo que viene */
  if (!e.mudo && DIRC.cubre) { const L = e.orden, u = DIRC.cubre, d = hyp(u.x - JUG.x, u.z - JUG.z) || 1, dx = (u.x - JUG.x) / d, dz = (u.z - JUG.z) / d; let x = JUG.x + dx * 1.5 - dz * 1.1, z = JUG.z + dz * 1.5 + dx * 1.1; if (!dircLibre(x, z)) { x = JUG.x + dx * 1.5 + dz * 1.1; z = JUG.z + dz * 1.5 - dx * 1.1; } if (dircLibre(x, z)) { e.vMax = 4; e.orden = { t: 'def', x, z, r: .7 }; p0(e); if (e.orden && e.orden.t === 'def') e.orden = L; return; } }
  const s = DIRC.seña; if (s && s.e === e && e.mudo && RELOJ < s.hasta && VIGC.vel < 2.6 && (s.p = dircHombro(s.x, s.z))) { e.obj = null; e.veo = false; /* el hombro se vuelve a buscar: DeLara puede seguir andando */ if (hyp(e.x - s.p[0], e.z - s.p[1]) > (s.hecho ? 1.6 : .7)) { e.vMax = Math.max(3.6, VIGC.vel + 1.8); irA(e, s.p[0], s.p[1]); return; } e.ruta = null; e.dx = undefined; return; }
  n0(e, p0);
}; }
/* la guardia más cercana de una ronda que todavía no dio la alarma */
function dircRonda() {
  let m = null, md = 1e9, mg = null; for (const v of VIG.L) { if (v.al) continue; for (const g of v.G) { if (g.muerto || g.fuera) continue; const d = hyp(g.x - JUG.x, g.z - JUG.z); if (d < md) { md = d; m = v; mg = g; } } }
  return m && { v: m, g: mg, d: md };
}
/* ---------------------------------------------------------------- Nievas, fuera del combate */
function dircNievas(ni, R_) {
  if (R_ && R_.d < 36) { const { v, g, d } = R_, q = DIRC.vis.get(v) || DIRC.vis.set(v, { t: -99, est: 'ronda', ahora: 0, gx: 0 }).get(v), visible = d < 20 || ve(JUG.x, JUG.y + 1.5, JUG.z, g.x, g.y + 1.5, g.z), n = vigVivos(v).length, quien = n > 1 ? 'dos hombres' : 'un hombre';
    if ((v.est === 'duda' || v.est === 'busca' || v.est === 'cuerpo') && q.est !== v.est && q.est === 'ronda') { dircSena(ni, g.x, g.z, 'sena_abajo', 'Nievas baja la palma: algo oyeron.', { seg: 3.5 }); }
    else if (visible && RELOJ - q.t > 40 && RELOJ > DIRC.prox_ni) { q.t = RELOJ; q.ahora = 0; dircSena(ni, g.x, g.z, d < 16 ? 'sena_abajo' : 'sena_alto', (d < 16 ? dircVar('c', ['Nievas se agacha', 'Nievas baja la palma', 'Nievas señala, agachado']) : dircVar('l', ['Nievas levanta la mano', 'Nievas se toca la oreja y después señala', 'Nievas se frena y marca con la palma', 'Nievas te busca los ojos y después mira'])) + ': ' + quien + ', ' + dircLado(g.x, g.z) + '.'); }
    else if (q.t > 0 && !q.ahora && v.est === 'ronda' && v.s < .02 && RELOJ - q.t > 6 && d > 11 && RELOJ > DIRC.prox_ni && RELOJ > DIRC.ahoraT && vigVivos(v).every((w) => Math.abs(angD(w.yaw, Math.atan2(JUG.x - w.x, JUG.z - w.z))) > 1.9)) { q.ahora = 1; DIRC.ahoraT = RELOJ + 55; dircSena(ni, g.x, g.z, 'conmigo', dircVar('a', ['Nievas te hace seña: ahora.', 'Se dieron vuelta. Ahora.', 'Nievas te hace seña de cruzar.']), { seg: 2.8, ag: 0 }); }
    q.est = v.est; return; }
  /* parado un rato sin nada cerca: señala por dónde seguir */
  if (DIRC.quieto > 9 && RELOJ > DIRC.rutaT && RELOJ > DIRC.prox_ni && GUI.obj && GUI.obj.x !== undefined && hyp(GUI.obj.x - JUG.x, GUI.obj.z - JUG.z) > 14) {
    const L = ruta(JUG.x, JUG.z, GUI.obj.x, GUI.obj.z); if (L) { const p = L.find((w) => hyp(w[0] - JUG.x, w[1] - JUG.z) > 8) || L[L.length - 1]; DIRC.rutaT = RELOJ + 40; dircSena(ni, p[0], p[1], 'sena_adelante', 'Nievas señala por dónde seguir: ' + dircLado(p[0], p[1]) + '.', { ag: 0 }); } }
  /* esperando, mira: no se queda clavado mirando al frente */
  else if (DIRC.quieto > 4 && RELOJ > DIRC.mir) { DIRC.mir = RELOJ + 3 + dircAz() * 4; const a = JUG.yaw + PI + (dircAz() - .5) * 3.6; dircMira(ni, ni.x + Math.sin(a) * 8, ni.z + Math.cos(a) * 8, 1.4); }
}
/* ---------------------------------------------------------------- lo que pasa en los ratos muertos. Cada uno devuelve 0 si no puede */
const dircHacia = (R_, D) => { const a = R_ && R_.d < 120 ? Math.atan2(R_.g.x - JUG.x, R_.g.z - JUG.z) : JUG.yaw + PI + (dircAz() - .5) * 2; return [JUG.x + Math.sin(a) * D, JUG.z + Math.cos(a) * D, R_ && R_.d < 120]; };
function dircFarolFuera() { const f = DIRC.farol; if (f) { for (const m of f.M) if (m.parent) m.parent.remove(m); DIRC.farol = null; } }
function dircNubeFuera() { const n = DIRC.nube; if (n) { SOL.intensity = n.sol; CIE.intensity = n.cie; if (LUZ.U && n.lz) LUZ.U.lzS.value.copy(n.lz); for (const [v, w] of n.vis) v.o.vista = w; DIRC.nube = null; } }
const DIRC_EV = {
  perro(ni, R_) { const [x, z, hay] = dircHacia(R_, 24); SON.en('a_perro' + (1 + (dircAz() * 4 | 0)), x, 1, z, 1.3, .12); if (ni) { dircSena(ni, x, z, 'sena_alto', hay && R_.d < 60 ? dircVar('p', ['Un perro, del lado de la patrulla.', 'Ladra otra vez, para donde anda la ronda.']) : dircVar('q', ['Un perro ' + dircLado(x, z) + '. Nievas gira la cabeza y escucha.', '', '']), { seg: 3, ag: 0 }); } return 1; },
  farol(ni) {
    if (DIRC.n.farol >= 2) return 0; const fx = -Math.sin(JUG.yaw), fz = -Math.cos(JUG.yaw); for (const [D, lat] of [[38, -6], [38, 6], [30, -5], [46, 8], [30, 5], [46, -8]]) { const x = JUG.x + fx * D - fz * lat, z = JUG.z + fz * D + fx * lat, dx = -fz * -sgn(lat) * .9, dz = fx * -sgn(lat) * .9, x1 = x + dx * 9, z1 = z + dz * 9;
      if (x < MUN.lim[0] || x > MUN.lim[1] || z < MUN.lim[2] || z > MUN.lim[3] || (MUN.nav && (MUN.nav.C[navK(x, z)] || MUN.nav.C[navK(x1, z1)])) || !ve(JUG.x, JUG.y + 1.5, JUG.z, x, suelo(x, z) + 1, z) || !ve(x, suelo(x, z) + 1, z, x1, suelo(x1, z1) + 1, z1)) continue;
      const q = modelo('q_farol'), h = new T.Sprite(new T.SpriteMaterial({ map: LIENZO.pue_brillo, color: 0xffb060, transparent: true, depthWrite: false, blending: T.AdditiveBlending })), p = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-HP), new T.MeshBasicMaterial({ map: LIENZO.pue_brillo, color: 0xffa858, transparent: true, opacity: .4, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); h._lz = p._lz = 1; p.scale.set(6, 1, 6); p.geometry.propia = 1; for (const m of [q, h, p]) MUN.g.add(m);
      DIRC.n.farol = (DIRC.n.farol || 0) + 1; DIRC.farol = { M: [q, h, p], x, z, dx, dz, t: 0 }; dircFarolPaso(0); if (ni) dircSena(ni, x, z, 'sena_abajo', 'Un farol cruza a lo lejos.', { seg: 4 }); return 1; }
    return 0;
  },
  /* un gesto de él, no del mundo: el miedo y el cansancio */
  propio(ni) { if (!ni) return 0; const q = dircVar('n', [['reorg', ''], ['descanso', ''], ['cauteloso', ''], ['reorg', '']]); dircGesto(ni, q[0]); dircMira(ni, JUG.x, JUG.z, 2); dircTxt(q[1]); return 1; },
  nube(ni, R_) {
    if (DIRC.nube || DIRC.n.nube >= 2) return 0; DIRC.n.nube = (DIRC.n.nube || 0) + 1; DIRC.nube = { t: 0, sol: SOL.intensity, cie: CIE.intensity, lz: LUZ.U && LUZ.U.lzS ? LUZ.U.lzS.value.clone() : null, vis: VIG.L.map((v) => [v, v.o.vista]) }; for (const [v, w] of DIRC.nube.vis) v.o.vista = w * .75; const [x, z] = dircHacia(R_, 20);
    if (ni) dircSena(ni, x, z, 'conmigo', 'Una nube tapa la luna: aprovechá.', { seg: 3.2, ag: 0 }); else dircTxt('Una nube tapa la luna.'); return 1;
  },
  niebla(ni) { if (DIRC.niebla || DIRC.n.niebla) return 0; DIRC.n.niebla = 1; DIRC.niebla = { t: RELOJ + 20, n: CLIMA.niebla, b: CLIMA.banco }; clima({ niebla: CLIMA.niebla + .45, banco: .75 }, 5); if (ni) dircMira(ni, ni.x - 20, ni.z, 3); dircTxt('Sube niebla del río.'); return 1; },
  campana(ni) { if (DIRC.n.campana) return 0; DIRC.n.campana = 1; const [x, z] = COL_.iglesia; SON.en('campana_lejos', JUG.x + cl(x - JUG.x, -30, 30), 9, JUG.z + cl(z - JUG.z, -30, 30), 1.3, 0); if (ni) { dircMira(ni, x, z, 3.5); dircGira(ni, x, z); } dircTxt('Una campanada. Falta poco.'); return 1; },
};
const DIRC_ORDEN = { 1: ['perro', 'propio', 'nube', 'farol', 'niebla'], 2: ['propio', 'perro'], 3: ['campana', 'farol', 'perro', 'propio', 'nube', 'perro', 'niebla'] };
function dircFarolPaso(dt) {
  const f = DIRC.farol; if (!f) return; f.t += dt; const [q, h, p] = f.M, x = f.x + f.dx * f.t, z = f.z + f.dz * f.t, y = suelo(x, z), b = Math.abs(Math.sin(f.t * 3.4)) * .07; q.position.set(x, y + .7 + b, z); h.position.set(x, y + .9 + b, z); h.scale.setScalar(1.7 + Math.sin(f.t * 11) * .07); p.position.set(x, y + .07, z); if (f.t > 9 || hyp(x - JUG.x, z - JUG.z) < 24) dircFarolFuera();
}
function dircTiempo(dt) {
  dircFarolPaso(dt); const n = DIRC.nube; if (n) { n.t += dt; const k = tramo(n.t, 0, 3) * (1 - tramo(n.t, 13, 17)); SOL.intensity = n.sol * (1 - .7 * k); CIE.intensity = n.cie * (1 - .3 * k); if (n.lz) LUZ.U.lzS.value.copy(n.lz).multiplyScalar(1 - .3 * k); if (n.t > 17) dircNubeFuera(); }
  const b = DIRC.niebla; if (b && RELOJ > b.t) { clima({ niebla: b.n, banco: b.b }, 6); DIRC.niebla = null; }
  if (DIRC.txtT && RELOJ > DIRC.txtT) { DIRC.el.hidden = true; DIRC.txtT = 0; }
}
/* ¿pasa algo que se note? voz, aviso, orden nueva, ronda inquieta, patrulla a la vista */
function dircNovedad(R_) {
  if (RELOJ < VOZ.hasta || UI.avisando() || GUI.t !== DIRC.gui) return 1; if (VIG.L.some((v) => !v.al && (v.s > .05 || v.est !== 'ronda'))) return 1; return !!(R_ && R_.d < 26 && enPantalla(R_.g));
}
/* ---------------------------------------------------------------- continuidad: quién recuerda qué */
function dircRecuerdo(ni) {
  if (JUEGO.fase !== 2 || DIRC.dicho2 || hyp(JUG.x - CAMC.puesto[0], JUG.z - CAMC.puesto[1]) > 17) return; DIRC.dicho2 = 1; const E = colEst(), [gx, gz] = CAMC.galpon;
  lateral((function* () { yield () => RELOJ > VOZ.hasta && !UI.avisando(); if (E.mu) { dircTxt(''); if (!ni.toma && !ni.fijo) hacer(ni, 'q_abatido', { seg: 3.5, quieto: 1, funde: .4 }); yield 5; }
    if (E.cu === 1) { dircSena(ni, gx, gz, 'sena_ami', 'Nievas mira para el galpón, donde quedó Cufré.', { ag: 0 }); } else if (E.cu === 0) { dircSena(ni, gx, gz, 'sena_alto', 'Nievas se queda mirando atrás, hacia el galpón. Cufré sigue allá solo.', { ag: 0 }); } })());
}
/* los rendidos: no miran, se sientan cuando pasa el tiroteo; si DeLara los sigue apuntando, levantan más la cara */
function dircRendidos(ni) {
  for (const e of ENT) { if (!e.rend || e.fuera || e.muerto) continue; const d = hyp(e.x - JUG.x, e.z - JUG.z);
    if ((e.uni || '').startsWith('gua') && JUEGO.fase === 2) { /* los guardias civiles del puesto: ya estaban rendidos cuando llega DeLara */ if (d < 6) { dircMira(e, JUG.x, JUG.z, 1.2); if (!DIRC.rend.has('g')) { DIRC.rend.add('g'); lateral((function* () { yield () => RELOJ > VOZ.hasta + .5; dircTxt('El otro guardia baja la vista.'); })()); } } continue; }
    if (!DIRC.rend.has(e.id)) { if (d < 20) { DIRC.rend.add(e.id); e.dircT = RELOJ; dircTxt('Un soldado levanta las manos.'); dircMira(ni, e.x, e.z, 3); } continue; }
    if (d < 7 && JUG.ap && !e.dircAp && Math.abs(angD(JUG.yaw, Math.atan2(-(e.x - JUG.x), -(e.z - JUG.z)))) < .25) { e.dircAp = 1; dircMira(e, JUG.x, JUG.z, 3); if (ni) { dircMira(ni, JUG.x, JUG.z, 3); dircTxt('Nievas te mira hasta que bajás el caño: ya se rindió.'); } }
    else if (d < 9) dircMira(e, JUG.x, JUG.z, 1);
    if (e.modo === 'manos' && RELOJ - e.dircT > 9 && !ENT.some((q) => q.b === 'U' && !q.muerto && !q.fuera && q.veo && hyp(q.x - e.x, q.z - e.z) < 30)) e.modo = 'sent'; }
}
/* vecinos: alguien se asoma a la puerta, mira y vuelve adentro */
const DIRC_VEC = [{ cerca: [233, -181], civ: { muj: 1, c: 0x8d8a80, s: 0x8d8a80, pol: 0x6a675e, pelo: 0x4a4038, h: .95, w: 1.02 }, t: 'Una mujer se asoma, los ve y cierra.' },
  { cerca: [-44, 44], civ: { c: 0x6a6258, s: 0xb0a890, p: 0x2e2a26, h: .96, w: 1, viejo: 1 }, t: 'Un viejo se asoma, los mira y no dice nada.' }];
function dircVecinos(ni) {
  const v = DIRC.vecina; if (v) { const d = hyp(v.e.x - JUG.x, v.e.z - JUG.z); dircMira(v.e, JUG.x, JUG.z, 1); if (RELOJ > v.t && (!enPantalla(v.e) || RELOJ > v.t + 9 || d > 30) || v.al !== VIG.al) { quitarEnt(v.e); SON.en('cruje1', v.e.x, 1.2, v.e.z, .7, .1); DIRC.vecina = null; } return; }
  if (JUEGO.fase !== 3 || VIG.al) return; DIRC_VEC.forEach((q, i) => { if (DIRC.vec[i] || DIRC.vecina || hyp(JUG.x - q.cerca[0], JUG.z - q.cerca[1]) > 15) return; const fx = -Math.sin(JUG.yaw), fz = -Math.cos(JUG.yaw);
    const puertas = []; for (const l of [1, -1]) for (let a = 10; a >= 6; a -= 2) { const rx = -fz * l, rz = fx * l; let k = 1.5; while (k < 14 && !colCasa(JUG.x + fx * a + rx * k, JUG.z + fz * a + rz * k)) k += .25; if (k < 14) puertas.push([k, a, rx, rz]); }
    for (const [k, a, rx, rz] of puertas.sort((p, q) => p[0] - q[0])) { const x = JUG.x + fx * a + rx * (k - .55), z = JUG.z + fz * a + rz * (k - .55); if (!ve(JUG.x, JUG.y + 1.5, JUG.z, x, suelo(x, z) + 1.3, z)) continue;
      const e = soldado('civ', x, z, { modo: 'quieto', fijo: 1, inm: 1, yaw: Math.atan2(-rx, -rz), civ: q.civ, arma: null }); DIRC.vec[i] = 1; DIRC.vecina = { e, t: RELOJ + 5, al: VIG.al }; DIRC.prox_ni = RELOJ + 6; luz_(e); dircTxt(q.t, 5); dircMira(ni, x, z, 2.5); return; } });
  function luz_(e) { const h = new T.Sprite(new T.SpriteMaterial({ map: LIENZO.pue_brillo, color: 0xffb468, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending })); h._lz = 1; h.scale.set(1.6, 2.4, 1); h.position.set(e.x - Math.sin(e.yaw) * .25, e.y + 1.2, e.z - Math.cos(e.yaw) * .25); MUN.g.add(h); const e0 = e; MUN.anim.push(() => { if (e0.fuera) h.visible = false; }); }
}
/* ---------------------------------------------------------------- el potrero: Barrionuevo y los dos soldados */
function dircPotrero(S) {
  const ba = S.barrionuevo, so = [S.a, S.b].filter((e) => e && !e.muerto), P = DIRC.pot, ni = S.nievas, U = ENT.filter((e) => e.b === 'U' && !e.muerto && !e.fuera);
  if (!P.vio && !U.length && RELOJ > DIRC.mir) { DIRC.mir = RELOJ + 3.5; for (const e of [...so, ni]) if (e && !e.fijo && dircAz() < .7) dircMira(e, 15 + (dircAz() - .5) * 30, -70, 2.5); }
  if (!P.cam) { const v = VEH.find((q) => q.b === 'U' && Math.abs(q.v || 0) > .5 && hyp(q.x - JUG.x, q.z - JUG.z) < 110); if (v) { P.cam = 1; dircGira(ba, v.x, v.z); dircGesto(ba, 'sena_abajo'); for (const e of so) dircMira(e, v.x, v.z, 4); dircTxt('Barrionuevo: cabezas abajo hasta que estén cerca.'); } }
  else if (P.cam === 1 && U.some((e) => hyp(e.x - JUG.x, e.z - JUG.z) < 45)) { P.cam = 2; P.vio = 1; dircSuelta(ba); }
  if (!P.oeste) { const w = U.find((e) => e.x < -22 && e.z < -150); if (w) { P.oeste = 1; dircGira(ba, w.x, w.z); dircGesto(ba, 'sena_adelante'); for (const e of [...so, ni]) dircMira(e, w.x, w.z, 4); dircTxt('Barrionuevo señala hacia el río.'); lateral((function* () { yield 2.5; dircSuelta(ba); })()); } }
  /* a uno le pegan: el de al lado lo mira y le hace señas */
  for (const e of [ba, ...so, ni, S.cufre]) { if (!e || e.muerto) continue; if (e.dircHp === undefined) e.dircHp = e.hp; if (e.hp < e.dircHp - 25 && RELOJ > (P.her || 0)) { const o = [ba, ...so, ni].filter((q) => q && q !== e && !q.muerto).sort((a, b) => hyp(a.x - e.x, a.z - e.z) - hyp(b.x - e.x, b.z - e.z))[0]; if (o && hyp(o.x - e.x, o.z - e.z) < 30) { P.her = RELOJ + 25; dircMira(o, e.x, e.z, 3); dircGesto(o, 'sena_ami'); if (o === ba) dircTxt('Cayó uno de los nuestros.'); } } e.dircHp = e.hp; }
  if (JUG.hp < 40 && RELOJ > (P.tu || 0) && ba && !ba.muerto) { P.tu = RELOJ + 30; dircMira(ba, JUG.x, JUG.z, 3); if (hyp(ba.x - JUG.x, ba.z - JUG.z) < 25 && !DIRC.cubre) { dircGesto(ba, 'sena_abajo'); dircTxt('Barrionuevo te marca el piso: agachate y aguantá.'); } }
}
/* ---------------------------------------------------------------- reloj: cinco veces por segundo */
function dircPiensa(dt) {
  const S = ESQ || {}, ni = S.nievas && !S.nievas.muerto && !S.nievas.fuera ? S.nievas : null, f = JUEGO.fase;
  const v = hyp(JUG.x - DIRC.jx, JUG.z - DIRC.jz) / dt; DIRC.jx = JUG.x; DIRC.jz = JUG.z; DIRC.quieto = v < .25 ? DIRC.quieto + dt : 0;
  if (JUG.st === 'cine') { DIRC.ult = RELOJ; return; }
  const R_ = dircRonda(), pelea = VIG.L.some((w) => w.al === 1 && w.G.some((g) => !g.muerto && !g.fuera && hyp(g.x - JUG.x, g.z - JUG.z) < 60)) || f === 4 && !!DIRC.pot.cam && quedan('U') > 0; if (pelea) DIRC.combate = RELOJ;
  if (dircNovedad(R_)) DIRC.ult = RELOJ; DIRC.gui = GUI.t;
  dircRendidos(ni); dircVecinos(ni);
  /* cubrir al malherido */
  if (pelea && JUG.hp < (DIRC.cubre ? 70 : 45)) { let m = null, md = 55; for (const e of ENT) { if (e.b !== 'U' || e.muerto || e.fuera || e.en || e.vig && !e.vig.al) continue; const d = hyp(e.x - JUG.x, e.z - JUG.z); if (d < md) { md = d; m = e; } } DIRC.cubre = m && ni && !ni.mudo && hyp(ni.x - JUG.x, ni.z - JUG.z) < 14 ? m : 0; if (DIRC.cubre && RELOJ > DIRC.cubreT) { DIRC.cubreT = RELOJ + 25; dircTxt('Nievas te cubre.'); } } else DIRC.cubre = 0;
  if (pelea && JUG.hp < 45) for (const e of ENT) if (e.b === 'U' && e.gran && e.granT < RELOJ + 7) e.granT = RELOJ + 7 + (e.id % 3);
  /* la alarma */
  if (VIG.al > DIRC.al) { if (ni && f < 4) { DIRC.seña = null; const c = R_ ? R_.g : ENT.find((e) => e.b === 'U' && !e.muerto && hyp(e.x - JUG.x, e.z - JUG.z) < 60); if (c) { dircMira(ni, c.x, c.z, 2.5); dircGesto(ni, 'avisar'); } if (!DIRC.al) dircTxt('Los oyeron. Nievas se echa el fusil a la cara.'); } DIRC.al = VIG.al; }
  if (f === 4) { dircPotrero(S); return; }
  dircRecuerdo(ni); const s = DIRC.seña;
  if (s && (RELOJ > s.hasta || !s.e.mudo)) { dircSuelta(s.e); DIRC.seña = null; }
  else if (s) { if (!s.hecho && (!s.p || hyp(s.e.x - s.p[0], s.e.z - s.p[1]) < .9 || RELOJ - s.t > 1.3)) { s.hecho = 1; dircGira(s.e, s.x, s.z); dircGesto(s.e, s.g); } if (RELOJ - s.t < 1.2) dircMira(s.e, JUG.x, JUG.z, .25); /* primero te mira, después señala */ else dircMira(s.e, s.x, s.z, .4); }
  if (ni && ni.mira && ni.mira.dirc && !DIRC.seña) dircSuelta(ni);
  if (JUG.st !== 'pie' || pelea || f < 1) return;
  if (ni && ni.mudo && !ni.fijo && ni.orden && ni.orden.t === 'seg' && !DIRC.seña) dircNievas(ni, R_);
  /* tensión: si hace rato que no pasa nada, y no hay nadie encima, algo pasa */
  const quieto = RELOJ - DIRC.ult, cerca_ = R_ && (R_.d < 22 || R_.v.s > .02);
  if (quieto > 13 && RELOJ > DIRC.prox && !cerca_ && RELOJ - DIRC.combate > 20 && !DIRC.seña && !DIRC.farol && !DIRC.nube && !USOS.some((u) => hyp((u.e || u).x - JUG.x, (u.e || u).z - JUG.z) < u.r + 2)) {
    const L = DIRC_ORDEN[f] || []; for (let k = 0; k < L.length; k++) { const n = L[DIRC.ev++ % L.length]; if (DIRC_EV[n](ni && ni.mudo && !ni.fijo ? ni : null, R_)) { DIRC.log.push([+RELOJ.toFixed(1), f, 'evento ' + n]); DIRC.ult = RELOJ; DIRC.prox = RELOJ + 17 + dircAz() * 7; break; } }
  }
}
{ const p0 = IA.paso; IA.paso = (dt) => {
  p0(dt); if (!dircCol()) return; dircTiempo(dt); const S = ESQ || {}, ni = S.nievas;
  /* se agacha por su cuenta cuando hay alguien cerca, aunque DeLara siga parado: se lo pide a colCalla (95y), que es quien le pone la postura */
  if (ni && !ni.muerto && !ni.fuera && ni.mudo && !ni.fijo && JUEGO.fase >= 1 && JUEGO.fase <= 3) { const s = DIRC.seña; if (DIRC.ronda !== undefined && DIRC.ronda < 24 || s && s.e === ni && s.ag > .5 && s.hecho) ni.dirAg = RELOJ + .5; }
  DIRC.t -= dt; if (DIRC.t > 0) return; DIRC.t = .2; const r = dircRonda(); DIRC.ronda = r ? r.d : 1e9; dircPiensa(.2);
};
  const v0 = vaciar; vaciar = function (...a) { dircCero(); return v0(...a); };
  /* la primera baja hecha por DeLara queda anotada: después se le nota a Nievas */
  const h0 = herir; herir = function (e, d, o) { const m = e.muerto, r = h0(e, d, o); if (dircCol() && !m && e.muerto && e.b === 'U' && o && o.por === JUG) { colEst().mu = (colEst().mu || 0) + 1; guardar(); } return r; }; }
/* ---------------------------------------------------------------- escena de unión: la llegada al potrero, con lo que quedó de la ciudad. Salteable */
function* dircLlegada(E) {
  if (DIRC.off || JUEGO.fase !== 4) return; const S = ESQ, ba = S.barrionuevo, ni = S.nievas, k = JUEGO.rapido ? .15 : 1, x = JUG.x, z = JUG.z, yaw = JUG.yaw, h = (a, b) => MUN.alt(a, b), dice = (t, s) => { DIRC.el.textContent = t; DIRC.el.hidden = false; DIRC.txtT = RELOJ + s; DIRC.log.push([+RELOJ.toFixed(1), 4, t]); };
  yield* CINE.escena((function* () {
    lateral(fundido(0, .9, '')); SON.ambiente({ viento: .22, grillos: .07 });
    ba.yaw = ba.cy = Math.atan2(1, 58); CINE.plano({ de: [ba.x - 2.1, h(ba.x - 2.1, ba.z - 2.6) + 1.85, ba.z - 2.6], a: [ba.x - 1.7, h(ba.x - 1.7, ba.z - 2.2) + 1.8, ba.z - 2.2], mira: [15, h(15, -74) + 1, -74], lente: 48, seg: 5 * k }); yield .8 * k; dircGesto(ba, 'sena_adelante'); dice('El camino, vacío todavía.', 4.2 * k); yield 4.2 * k;
    ni.yaw = ni.cy = 2.4; hacer(ni, 'sin_aire', { seg: 4.5, quieto: 1, funde: .3 }); CINE.plano({ de: [ni.x + 2, h(ni.x + 2, ni.z - 2) + 1.35, ni.z - 2], a: [ni.x + 1.6, h(ni.x + 1.6, ni.z - 1.6) + 1.3, ni.z - 1.6], mira: () => [ni.x, ni.y + 1.05, ni.z], lente: 40, seg: 4 * k }); dice(E.mu ? 'Nievas llega sin aire. No pregunta cuántos fueron.' : 'Nievas llega sin aire. Todavía no le tiró a nadie.', 3.8 * k); yield 4 * k; dejaToma(ni);
    if (E.cu === 1 && S.cufre) { const c = S.cufre; c.yaw = c.cy = PI; CINE.plano({ de: [c.x + 2.4, h(c.x + 2.4, c.z - 2.4) + 1.6, c.z - 2.4], mira: () => [c.x, c.y + 1.1, c.z], lente: 40, seg: 4 * k }); dircGesto(c, 'sena_ami'); dice('Cufré, con la pierna vendada, llegó hasta la pirca.', 3.8 * k); yield 4 * k; }
    { CINE.plano({ de: [x + 3, h(x + 3, z - 5) + 2.4, z - 5], a: [x + 2, h(x + 2, z - 5) + 3, z - 5], mira: [-150, 14, -40], lente: 44, seg: 4.5 * k }); if (E.al === 1) { SON.en('campana_lejos', CAM.position.x - 18, 8, CAM.position.z + 8, 1.4, 0); dice('Del lado de Colonia sigue la campana. Ya saben.', 4 * k); } else dice(E.al === 0 ? 'Del lado de Colonia, nada. El faro sigue girando.' : 'A lo lejos, el faro de Colonia sigue girando.', 4 * k); yield 4.3 * k; }
  })(), () => { CINE.suelta(); cineOff(x, z, yaw); DIRC.el.hidden = true; dejaToma(ni); SON.ambiente({ viento: .16, grillos: .06 }); NEG.style.opacity = 0; });
}
/* ---------------------------------------------------------------- después del repliegue, antes de los aviones: sin festejo */
function* dircDespues(ni, ba) {
  if (DIRC.off) return; const R_ = JUEGO.rapido, S = ESQ, caido = ENT.filter((e) => e.muerto && !e.fuera && (e.uni || '').startsWith('uru') && hyp(e.x - JUG.x, e.z - JUG.z) < 45).sort((a, b) => hyp(a.x - JUG.x, a.z - JUG.z) - hyp(b.x - JUG.x, b.z - JUG.z))[0];
  for (const e of [S.a, S.b]) if (e && !e.muerto) { e.orden = null; e.ruta = null; e.fijo = 1; e.mudo = 1; hacer(e, 'sin_aire', { seg: 6, quieto: 1, funde: .5 }); }
  ba.mudo = 1; dircTxt(''); dircGesto(ba, 'sena_abajo'); yield R_ ? .2 : 4.5;
  if (ni && !ni.muerto && caido) { ni.mudo = 1; ni.fijo = 0; ni.cub = null; ni.vMax = 2.2; ni.orden = null; ni.ruta = null; ni.dx = undefined; const t = RELOJ; yield () => { if (!ni.ruta) { ni.dx = undefined; irA(ni, caido.x + .7, caido.z + .3); } return hyp(ni.x - caido.x, ni.z - caido.z) < 1.3 || RELOJ - t > (R_ ? .5 : 9); }; const llego = hyp(ni.x - caido.x, ni.z - caido.z) < 1.7; ni.orden = null; ni.ruta = null; ni.fijo = 1; ni.yaw = Math.atan2(caido.x - ni.x, caido.z - ni.z); if (llego) hacer(ni, 'arrodilla', { quieto: 1, funde: .4 }); else dircMira(ni, caido.x, caido.z, 5);
    dircTxt(llego ? 'Nievas se arrodilla junto a un soldado uruguayo.' : 'Nievas se queda mirando a un soldado uruguayo que quedó en el pasto.'); yield R_ ? .2 : 4.5; }
}
dircCero();
