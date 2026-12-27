/* REPARTO · que cada modelo descargado se use en todas las misiones donde tiene sentido: rincones armados (mate y acordeón, mesa de mando, campana de alarma,
   carro con caballo, bomba de agua, amarras, mortero, árboles). Cada rincón busca lugar libre cerca de su punto y se arma entero; de lejos no se dibuja.
   Se arma justo después de los adornos (96), dentro de hacerNav(): la navegación ya lo ve. Las piezas pesadas solo van donde la misión ya bajaba ese archivo. */
'use strict';
{ const mas = (L, ...K) => { for (const k of K) PIDE[k] = Array.isArray(PIDE[k][0]) ? PIDE[k].map((x) => [...new Set([...x, ...L])]) : [...new Set([...PIDE[k], ...L])]; }, P = (...L) => L.map((i) => 'p' + i), F = Object.keys(ORI_T).filter((n) => n.startsWith('f_')), CARRO = ['k_carreta', 'k_caballo'];
  mas([...F, 'q_farol', 'c_campana', 'c_acordeon'], ...P(0, 1, 2, 3, 4, 5, 6, 7, 8)); mas(['n_soga', 'n_bote_lona', 'q_mata'], ...P(0, 1, 2)); mas(CARRO, ...P(3, 4, 5, 6, 7, 8), 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'a3');
  mas(['c_reflector'], ...P(3, 4, 5, 6, 7), 'f1', 'f4', 'f6', 'a3'); mas(['c_bomba'], ...P(6), 'f2', 'f3', 'f4', 'f6'); mas(['k_rancho', 'c_papeles', 'c_radio'], 'p6'); mas(['k_perro'], ...P(5, 7, 8)); mas(['c_mapa', 'c_camara', 'c_papeles'], 'p8', 'f6', 'a1');
  mas(['c_campana', 'c_acordeon', 'q_farol'], 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'a3', 'a4'); mas(['k_mortero', 'c_maquina', 'k_rancho'], 'f1'); mas(['k_mortero', 'c_papeles'], 'f2', 'f3'); mas(['k_rancho', 'k_yacare'], 'f3', 'f6'); mas(['q_poste', 'k_rancho', 'c_papeles'], 'f4'); mas(['k_perro', 'c_papeles', 'c_tanque', 'k_camilla'], 'f5'); mas([...F, 'n_soga', 'n_salvavidas', 'c_canon150'], 'a3'); mas(['q_abeto1', 'c_reflector'], 'a4');
  mas([...Object.keys(ORI_T).filter((n) => n.startsWith('e_') && !/cruz|cajon/.test(n)), 'k_farola', 'c_pesquero', 'n_bote'], 'f4'); mas(['e_riel'], ...P(3, 4, 5, 7, 8), 'f5', 'a8'); mas(['e_pozo'], 'f1', 'f2', 'f3', 'f6', 'a3'); mas(['e_cruz1', 'e_cruz2', 'e_cruz3', 'e_cajon'], 'f2', 'f3');
  /* lo que llevan encima los soldados del Plata; la radio, además, donde hay radista */
  mas(['g_radio', 'g_manta', 'g_mochila_a', 'g_mochila_u', 'g_planos', 'g_bolso', 'g_botiquin'], ...P(1, 2, 3, 4, 5, 6, 7, 8)); Object.assign(LOD.tope, { g_radio: .16, g_planos: .1, g_bolso: .1, g_botiquin: .1, g_manta: .09, g_mochila_a: .12, g_mochila_u: .12 });
  mas(['f_mate', 'f_sacos', 'q_farol'], 'a1'); PIDE.a2 = PIDE.a2.map((L, i) => i === 3 ? L : [...new Set([...L, 'q_abeto1'])]); }
/* pieza suelta: [modelo, al costado, altura sobre el piso, adelante, giro, escala, { sup: apoya sobre otra cosa, col: 1 }] */
const RINCON = {
  mate: { r: 1.5, L: [['f_fogon', 0, 0, 0, 0, 1, { col: 1 }], ['r_silla', -1.25, 0, .3, 1.8], ['f_cajon', 1.2, 0, .5, .4, 1, { col: 1 }], ['c_acordeon', -1.2, 0, 1.05, 2.2], ['f_mate', 1.2, .54, .5, 0, 1, { sup: 1 }], ['q_farol', .8, 0, -1, .5]] },
  mando: { r: 1.2, L: [['f_mesa', 0, 0, 0, 0, 1, { col: 1 }], ['c_papeles', -.12, .755, .1, .2, 1, { sup: 1 }], ['q_farol', .4, .75, -.22, .5, 1, { sup: 1 }], ['f_radio', -.24, .75, -.17, 0, 1, { sup: 1 }], ['f_mate', .36, .75, .2, 0, 1, { sup: 1 }], ['r_silla', 0, 0, .85, PI + .2]] },
  plano: { r: 1.2, L: [['f_mesa', 0, 0, 0, 0, 1, { col: 1 }], ['c_mapa', 0, .77, .36, 0, .85, { sup: 1, rx: -HP }], ['q_farol', .42, .75, -.25, .5, 1, { sup: 1 }], ['c_camara', -.4, .77, -.2, .5, 1.1, { sup: 1 }], ['r_silla', .1, 0, .85, PI - .2]] },
  campana: { r: .5, L: [['*caja', 0, 0, 0, .13, 1.45, .13, 0x4c4032], ['*caja', 0, 1.45, 0, .5, .05, .34, 0x4c4032], ['c_campana', 0, 1.5, 0, 0, 1, { sup: 1 }]], col: [.3, .3, 1.5] },
  carro: { r: 2, L: [['k_carreta', 0, 0, 0, 0, 1, { col: 1, cub: 1 }], ['k_caballo', -3, 0, .15, -HP, 1, { col: 1, cub: 1 }], ['f_sacos', 1.6, 0, 1.4, .4, .9, { col: 1 }]] },
  agua: { r: 1, L: [['c_bomba', 0, 0, 0, 0, 1, { col: 1 }], ['f_tinaja', -.8, 0, .9, 0, 1, { col: 1 }], ['f_tinaja', -.75, 0, -.2, 2, .85, { col: 1 }]] },
  amarra: { r: 1.1, L: [['n_soga', 0, 0, 0, 0, 1.2, { tono: 0xb0a890 }], ['c_barril', .9, 0, .2, .6, 1, { col: 1 }], ['n_soga', -.8, 0, .5, 1, .9, { tono: 0xb0a890 }], ['q_farol', .2, 0, -.8, .4]] },
  bote: { r: 2, L: [['n_bote_lona', 0, -.12, 0, 0, 1, { col: 1, cub: 1 }], ['n_soga', 1.6, 0, 1.8, 0, 1, { tono: 0xb0a890 }]] },
  mortero: { r: 1, L: [['k_mortero', 0, 0, 0, 0, 1, { col: 1 }], ['c_cajon', 1, 0, .2, .3, 1, { col: 1 }], ['c_cajon', 1, .35, .2, .5, 1, { sup: 1 }]] },
  pozo: { r: 1.6, L: [['e_pozo', 0, 0, 0, 0, 1, { col: [[0, 0, 1.7, 1.7, 0, .95]], cub: 1 }], ['f_tinaja', 1.5, 0, .5, 1, .9, { col: 1 }]] },
  tumbas: { r: 2.2, L: [['e_cruz1', -1.5, 0, 0, .1, 1], ['e_cruz2', 0, 0, .3, -.1, 1], ['e_cruz3', 1.5, 0, -.1, .15, 1], ['e_cajon', .7, 0, 1.6, HP - .2, 1, { col: 1 }]] },
  luz: { r: 1.4, L: [['c_reflector', 0, 0, 0, PI, 1, { col: 1 }]] }, 
  rancho: { r: 4.4, L: [['k_rancho', 0, 0, 0, 0, 1, { col: 1, cub: 1 }]] }, capilla: { r: 6, L: [['c_capilla', 0, -.1, 0, 0, 1, { col: 1, cub: 1 }]] }, poste: { r: .5, L: [['q_poste', 0, 0, 0, 0, 1, { col: 1 }]] }, tanque: { r: 2, L: [['c_tanque', 0, 0, 0, 0, 1, { col: 1 }]] }, camilla: { r: 1, L: [['k_camilla', 0, .02, 0, 0, 1], ['c_botiquin', 1.5, 0, .1, .4]] }
};
/* [rincón, x, z, giro, { t: tono }]; b: animales [modelo, x, z, giro]; bosque: [modelo, cuántos, x0, x1, z0, z1] */
const REPARTO = {
  playa: { L: [['mate', 33, -46, .4], ['mando', -20.5, -46.5, 0], ['campana', -52, -44, .5], ['campana', 6.5, -46.5, 0], ['amarra', -53, -3.5, .3], ['amarra', 47.5, -5, 1], ['bote', -47, -8.5, 1.1], ['bote', 56, -7, -.6]], bosque: [['q_mata', 14, -66, 66, -50, -44]] },
  ciudad: { L: [['mate', 16, -72, .3], ['mando', 22, -88, 0], ['campana', 12.5, -82, HP], ['luz', 28, -72, 2.6], ['carro', 45, -70, 0] /* en -62 tapaba media calle del recorrido de los P-28 (cap. III) */, ['carro', -36, -1.5, PI], ['camilla', -47, -58, .2]] },
  puente: { L: [['pozo', 40, 120, .3], ['pozo', -42, -152, .8], ['tumbas', -48, -110, .5], ['rancho', 34, 116, 2.4], ['rancho', -48, -160, .6], ['carro', 26, 108, .3], ['carro', -32, -108, 2], ['agua', -36, 150, 0], ['agua', -30, -124, 1], ['mate', -26, 165, .3], ['mando', -14, 176, .3], ['campana', -33.5, -113, .5], ['luz', -23, -33, 0], ['luz', 24, 35, PI], ['mortero', 22, 62, PI]], bosque: [['q_alamo', 14, -66, -46, 90, 190], ['q_alamo', 12, 44, 66, -190, -90]] },
  plaza: { L: [['plano', -5, 38, .3], ['mate', 23, 28, .4], ['mando', -9, -36.8, 0], ['campana', 40, 22, HP], ['carro', -44, 24, HP], ['carro', 46, 52, -HP], ['camilla', 15, 40, .3]] },
  puesto: { L: [['pozo', -46, 32, .5], ['mate', -20, 3, .4], ['campana', -1.5, 13.5, 0], ['mortero', -27, -9, 0], ['luz', 9, -22, 0], ['rancho', -52, 26, .7], ['carro', 36, 34, .5], ['agua', 31, 11, 0]], b: [['k_carpincho', -30, 0, 1], ['k_carpincho', -31.4, 0, 2]] },
  pilco: { L: [['pozo', 34, 74, .4], ['tumbas', -30, 84, .3], ['mate', 23, 57, .4], ['campana', -12, 93, .3], ['agua', 41, 60, .4], ['agua', -38, 55, 1], ['carro', -28, 52, 1], ['mortero', 9, 42, 0], ['mortero', -21, 41, 0], ['mando', 14, 60, 0], ['luz', 24, 5, 0]] },
  camino: { L: [['pozo', -46, 66, .3], ['pozo', 44, 144, 1], ['tumbas', -50, -114, -.4], ['rancho', -52, 60, .5], ['rancho', 50, 150, 2.4], ['agua', -40, -194, .5], ['agua', 52, 142, 1], ['mate', -28, -194, .3], ['mate', 40, -52, .4], ['campana', -36, -116, 0], ['carro', 56, -46, .4], ['carro', 12, 190, 1.2], ['mortero', 50, -40, PI], ['mando', 53, -54, 0]], b: [['k_yacare', 14, 0, .5], ['k_yacare', -38, 0, 2]] },
  formosa: { L: [['campana', 63, -404, 0], ['luz', -10, -426, 0], ['agua', -62, -404, 0], ['carro', 10, -438, 0], ['carro', 18, -120, HP], ['mate', -13, -160, .4], ['mando', -62, -412, 0], ['rancho', 60, 84, .4]] },
  asuncion: { L: [['tanque', -28, -30, 0], ['mate', -24, -6, .3], ['mando', 13, -113, 0], ['campana', -9.5, -112.8, 0], ['carro', -13, 50, .2], ['carro', 50, -78, HP], ['camilla', 18, 32, .4]] },
  hermanos: { L: [['pozo', -38, 58, .4], ['mate', 21, 48, .4], ['plano', -6, 54, 0], ['campana', -7, 43, .3], ['agua', 38, 47, .4], ['luz', -34, 7, 0], ['luz', 40, 7, 0], ['mortero', -16, 16, 0], ['mortero', 34, 22, 0], ['carro', 32, 50, .2], ['rancho', -44, 52, .5]] },
  estancia: { L: [['pozo', 14, -20, .4], ['campana', 6, -17, 0], ['carro', -34, -14, .3], ['carro', 27, -20, 1.3], ['mate', 8.5, -12, .4], ['mando', -25, -16, 0], ['amarra', -19, 33.5, .4], ['luz', 30, -28, .5]] },
  nieve: { L: [['campana', 10.5, 7, 0], ['luz', -9, -78, 0]], bosque: [['q_abeto1', 16, -58, -34, -90, 90], ['q_abeto1', 8, 38, 54, -90, 40]] }
};
let REPK = '';
function reparte(k) {
  const Q = REPARTO[k], O = new Obra(26), G = new Obra(90), alt = (x, z) => MUN.alt ? MUN.alt(x, z) : 0; const RIO = /puente|puesto|pilco|camino/.test(k), seco = (x, z) => !RIO || alt(x, z) > MUN.nivel + .4; MUN.repMal = []; MUN.rep = []; semilla(1313);
  const GE = [], ID = CAPS[JUEGO.cap] && CAPS[JUEGO.cap].id || 'p' + JUEGO.cap;
  for (const [n, x0, z0, ry, o = {}] of Q.L) {
    if (o.solo && !o.solo.includes(ID)) continue;
    const D = RINCON[n]; let x = x0, z = z0, ok = o.fijo || 0; for (let i = 0; i < 150 && !ok; i++) { const d = Math.sqrt(i) * .5, a = i * 2.4; x = x0 + Math.cos(a) * d; z = z0 + Math.sin(a) * d; const c = Math.cos(ry), s = Math.sin(ry); ok = libreEn(x, z, D.r) && seco(x, z) && !JUGcerca(x, z, D.r) && D.L.every((q) => q[0][0] === '*' || libreEn(x + q[1] * c + q[3] * s, z - q[1] * s + q[3] * c, .3)); }
    if (!ok) { MUN.repMal.push(n + ' ' + x0 + ',' + z0); continue; } const c = Math.cos(ry), s = Math.sin(ry), dy = o.y || 0, y0 = alt(x, z) + dy, W = /rancho|capilla|tanque|poste/.test(n) ? G : O; MUN.rep.push([n, x, z]);
    for (const q of D.L) { const u = x + q[1] * c + q[3] * s, v = z - q[1] * s + q[3] * c; if (q[0] === '*caja') { W.caja(u, y0 + q[2], v, q[4], q[5], q[6], q[7], { ry }); continue; } if (q[0] === '*civil') { /* gente de Tripo (97fa): frena el paso, no las balas */ if (DESFILE.hay(q[5])) { GE.push([q[5], u, alt(u, v) + dy, v, ry + q[4]]); caja(u, v, .5, .5, y0, y0 + 1.6, 0, { ray: 0, piso: 0 }); } continue; } if (!CAB[q[0]]) continue; const m = q[6] || {}; W.mod(q[0], u, (m.sup ? y0 : alt(u, v) + dy) + q[2], v, ry + (q[4] || 0), q[5] || 1, m); }
    if (D.col) caja(x, z, D.col[0], D.col[1], y0, y0 + D.col[2], ry);
  }
  for (const [n, N, xa, xb, za, zb] of Q.bosque || []) for (let i = 0, q = 0; q < N && i < 300; i++) { const x = rsa(xa, xb), z = rsa(za, zb); if (!libreEn(x, z, 1.2) || !seco(x, z)) continue; G.mod(n, x, alt(x, z) - .35, z, rs() * 6.28, rsa(.6, 1)); if (n !== 'q_mata') caja(x, z, .5, .5, alt(x, z), alt(x, z) + 6); MUN.rep.push([n, x, z]); q++; }
  if (RIO && k !== 'puente') for (const [n, x, d, r] of Q.b || []) bicho(n, x, orilla(x, 1, n === 'k_yacare' ? .12 : .35), r);
  if (GE.length) { DESFILE.gentio(GE); vecinoMira(); }
  G.cierra(); const g = new T.Group(); O.cierra(g); MUN.g.add(g); const L = g.children.map((m) => [m, m.geometry ? m.geometry.boundingSphere : { center: new T.Vector3().setFromMatrixPosition(m.matrix), radius: m.userData.r || 1 }]); let i = 0; MUN.anim.push(() => { if (i++ % 10) return; for (const [m, s] of L) { const d = CAM.position.distanceTo(s.center) - s.radius; m.visible = d < 70; if (m.isMesh) m.castShadow = d < 35; } });
}
/* nada encima de donde arranca la tropa */
const JUGcerca = (x, z, r) => (MUN.ini || []).some(([a, b]) => hyp(a - x, b - z) < r + 3);
{ const con = (k, f) => function (...a) { REPK = k; try { return f.apply(this, a); } finally { REPK = ''; } };
  mapaPlaya = con('playa', mapaPlaya); mapaCiudad = con('ciudad', mapaCiudad); mapaPuente = con('puente', mapaPuente); mapaPlaza = con('plaza', mapaPlaza); mapaPuesto = con('puesto', mapaPuesto); mapaPilco = con('pilco', mapaPilco); mapaCamino = con('camino', mapaCamino); mapaFormosa = con('formosa', mapaFormosa); mapaAsuncion = con('asuncion', mapaAsuncion); mapaHermanos = con('hermanos', mapaHermanos); mapaEstancia = con('estancia', mapaEstancia); mapaNieve = con('nieve', mapaNieve);
  const s0 = mapaSollado; mapaSollado = function (c) { s0(c); const O = new Obra(40); for (const [n, x, y, z, r, s, o] of [['c_mapa', 4.94, 1.15, -1.6, -HP, 1, { rz: .602 }], ['c_camara', 3.62, .785, 6.1, 2, 1], ['f_mate', 3.7, .785, 5.6, 0, 1], ['f_sacos', -4.2, 0, 10.2, .3, .8]]) O.mod(n, x, y, z, r, s, o || {}); O.cierra(); }; }
Object.assign(LOD.tope, { e_estatua: 1.1, e_loco: 1, e_vagon: .8, e_batea: .6, e_carretilla: .7, e_sacos: .7 });
