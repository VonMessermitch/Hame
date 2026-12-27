/* CALLE DE 1938 · la plancha de calle y los cuatro vecinos de Tripo (recursos/calle_1938, recursos/civiles_1938) puestos en las misiones de ciudad.
   Los objetos entran por los rincones de 97f, que buscan lugar libre y avisan a la navegación. La gente es quieta (46_desfile.js): respira, se mueve apenas y sigue
   con la cabeza al jugador. Va solo donde un vecino puede estar: lejos de la línea de fuego, esperando el camión, en un patio o detrás de las tropas. */
'use strict';
const VECINOS = ['h_tr_joven', 'h_tr_senora', 'h_tr_nene', 'h_tr_obrero'].flatMap((n) => [n, n + '_l']);
{ const mas = (L, ...K) => { for (const k of K) if (PIDE[k]) PIDE[k] = Array.isArray(PIDE[k][0]) ? PIDE[k].map((x) => [...new Set([...x, ...L])]) : [...new Set([...PIDE[k], ...L])]; };
  mas(['k_buzon', 'k_surtidor', 'k_sulky', 'k_moto', 'k_carrete', 'k_armon'], 'p3', 'p4', 'p5', 'p7', 'p8'); mas(['k_buzon', 'k_surtidor', 'k_sulky', 'k_moto', 'k_carrete', 'k_armon', 'k_zorra', 'k_pozo', 'k_horno'], 'f4'); mas(['k_buzon', 'k_surtidor', 'k_sulky', 'k_moto', 'k_carrete', 'k_pozo'], 'f5'); mas(['k_buzon', 'k_surtidor', 'k_sulky', 'k_moto', 'k_carrete', 'k_pozo', 'k_horno'], 'col1');
  mas(VECINOS, 'p3', 'p4', 'p8', 'f4', 'f5', 'col1'); }
Object.assign(TIPOR, { k_buzon: 'metal', k_surtidor: 'metal', k_moto: 'metal', k_zorra: 'madera', k_sulky: 'madera', k_carrete: 'madera', k_armon: 'madera', k_pozo: 'muro', k_horno: 'muro' });
Object.assign(LOD.tope, { k_buzon: .5, k_surtidor: .6, k_moto: .7, k_zorra: .7, k_sulky: .7, k_carrete: .5, k_armon: .7, k_pozo: .7, k_horno: .7 });
/* los objetos por código de 87c quedan de reserva */
for (const [k, n, dy, o] of [['buzon', 'k_buzon', 0, { col: 1 }], ['surtidor', 'k_surtidor', 0, { col: 1 }], ['zorra', 'k_zorra', .17, { col: 1, cub: 1 }], ['sulky', 'k_sulky', 0, { col: 1, cub: 1 }]]) { const v = CALLE[k]; CALLE[k] = function (O, x, z, ry) { if (!CAB[n]) return v(O, x, z, ry); O.mod(n, x, dy, z, ry || 0, 1, o); }; }
Object.assign(RINCON, {
  buzon: { r: .5, L: [['k_buzon', 0, 0, 0, 0, 1, { col: 1 }]] }, surtidor: { r: .8, L: [['k_surtidor', 0, 0, 0, 0, 1, { col: 1 }], ['c_barril', 1.1, 0, -.1, .5, 1, { col: 1 }]] },
  sulky: { r: 1.7, L: [['k_sulky', 0, 0, 0, 0, 1, { col: 1, cub: 1 }]] }, moto: { r: 1.1, L: [['k_moto', 0, 0, 0, 0, 1, { col: 1, cub: 1 }]] }, armon: { r: 1.7, L: [['k_armon', 0, 0, 0, 0, 1, { col: 1, cub: 1 }], ['c_cajon', 1.6, 0, -.3, .3, 1, { col: 1 }]] },
  /* tendido de teléfono: el carrete y un cajón al lado */ cable: { r: .9, L: [['k_carrete', 0, 0, 0, 0, 1, { col: 1 }], ['c_cajon', 1.3, 0, .1, .4, 1, { col: 1 }]] },
  aljibe: { r: 1.5, L: [['k_pozo', 0, 0, 0, 0, 1, { col: 1, cub: 1 }], ['f_tinaja', 1.5, 0, .5, 1, .9, { col: 1 }]] }, 
  /* vecinos: madre con el hijo · los cuatro · uno solo */
  madre: { r: 1, L: [['*civil', -.32, 0, 0, .1, 'tr_senora'], ['*civil', .34, 0, .12, -.15, 'tr_nene']] }, familia: { r: 1.5, L: [['*civil', -.9, 0, 0, .35, 'tr_senora'], ['*civil', -.24, 0, .24, .1, 'tr_nene'], ['*civil', .5, 0, -.1, -.2, 'tr_joven'], ['*civil', 1.25, 0, .1, -.5, 'tr_obrero']] },
  obrero: { r: .6, L: [['*civil', 0, 0, 0, 0, 'tr_obrero']] }, joven: { r: .6, L: [['*civil', 0, 0, 0, 0, 'tr_joven']] }, pareja: { r: 1, L: [['*civil', -.45, 0, 0, .5, 'tr_joven'], ['*civil', .45, 0, .1, -.6, 'tr_obrero']] }
});
/* solo: misiones en las que va · y: altura de la vereda · fijo: sin buscar lugar (la vereda cuenta como obstáculo). Nada sobre el camino de los tanques, los P-28 y los camiones de cada guion */
REPARTO.ciudad.L.push(['buzon', -7, 12, -HP, { y: .16, fijo: 1 }], ['buzon', 7, -50.4, HP, { y: .16, fijo: 1 }], ['surtidor', -10.6, -72, HP], ['sulky', -57.6, -38, .1], ['sulky', 40, 4.2, HP], ['moto', 24, -90, .5], ['moto', 64.4, -106, .1, { y: .16, fijo: 1 }], ['cable', 19.6, -89, .3], ['armon', 50, -76, .1],
  ['familia', 24.6, -79, -HP, { solo: ['p3'] }], ['obrero', -49, -64.6, 0, { solo: ['p3', 'p4'] }], ['madre', 47, -108, -.6, { solo: ['p4'] }], ['joven', 49.6, -106.6, -.9, { solo: ['p4'] }]);
REPARTO.plaza.L.push(['buzon', 36, 27, 0], ['surtidor', -56.6, 60, HP], ['sulky', 56, -36, .1], ['moto', 24, 44, .7], ['cable', 20, 41, .2], ['armon', 54, 72, .1], ['familia', -34, 89.6, PI], ['madre', 38, 89.6, PI]);
REPARTO.formosa.L.push(['moto', -58, -409, .4], ['cable', -58.6, -414.4, .2], ['armon', 46, -401, 1.4], ['madre', -45, -244, 2.4], ['pareja', 47, -151.5, -2.2], ['familia', -45, -152, 2]);
REPARTO.asuncion.L.push(['buzon', -6.2, -4, HP], ['surtidor', 8.4, -52, -HP], ['sulky', -49.4, -20, .1], ['moto', 5.4, -14.4, .3], ['cable', 9, -110.6, .4], ['aljibe', -27, -18, .5], ['pareja', -31, -34, .5]);
/* los vecinos miran al que pasa */
function vecinoMira() { if (MUN._vm === MUN.g) return; MUN._vm = MUN.g; MUN.anim.push(() => DESFILE.mira.set(CAM.position.x, 1.5, CAM.position.z, .85)); }
/* Colonia tiene su propio armado (87d) y busca lugar en calles de verdad: se pone al final, con el mapa hecho y antes de la navegación */
const COL38 = [['k_buzon', 211, -186.4, 0], ['k_buzon', 30, -96, 0], ['k_surtidor', 228, -186.6, 0], ['k_sulky', 262, -170, 1.4], ['k_moto', -47, -258, .6], ['k_carrete', 126, -186, .4], ['k_pozo', -30, 12, .3], ['k_horno', 44, 52, 2], ['tr_obrero', 34, 84, 2.6]];
{ const c0 = colRinde; colRinde = function (O) {
  const R = { k_sulky: 1.8, k_horno: 1.7, k_pozo: 1.1, k_moto: 1.2 }; MUN.col38 = [];
  for (const [n, x0, z0, ry] of COL38) { if (n[0] === 'k' ? !CAB[n] : !DESFILE.hay(n)) continue; let x, z, ok = 0; for (let i = 0; i < 200 && !ok; i++) { const d = Math.sqrt(i) * .6, a = i * 2.4; x = x0 + Math.cos(a) * d; z = z0 + Math.sin(a) * d; ok = !colCasa(x, z) && MUN.alt(x, z) > -.1 && colCalle(x, z)[0] > 2.2 && libreEn(x, z, R[n] || .6); } MUN.col38.push([n, x, z, ok]); if (!ok) continue; const y = MUN.alt(x, z);
    if (n[0] === 'k') O.mod(n, x, y + .02, z, ry, 1, { col: 1, cub: /buzon|surt/.test(n) ? 0 : 1 }); else { DESFILE.civil(n, x, y + .02, z, ry); caja(x, z, .5, .5, y, y + 1.6, 0, { ray: 0, piso: 0 }); vecinoMira(); } } c0(O); }; }
