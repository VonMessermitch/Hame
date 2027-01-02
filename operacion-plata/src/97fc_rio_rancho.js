/* RÍO, ZAPADORES Y RANCHO DE TROPA · tres planchas de Tripo (recursos/rio_1939, zapadores_1939, rancho_tropa_1939).
   La canoa y la mesa de telégrafo cambian solo la malla: remeros, cuentas y golpes siguen siendo los de siempre. Lo demás se reparte por los campamentos de 97fb: busca lugar libre y entra
   antes de la navegación. De lejos se dibuja la copia _l. Las piezas fueron corregidas una por una contra fotos de época (tools/tripo_piezas.py); los bidones alemanes que dio Tripo son ahora latas de nafta. */
'use strict';
const CAMP39 = { /* pieza: [lugar que necesita, hundido, choca] */
  i_canoa: [1.2, .1, 1], i_carpa: [2, .05, 2], i_hospital: [3.9, .06, 2], i_lenia: [1, .04, 1], i_telegrafo: [.8, 0, 1], i_tripode: [.85, .03, 0], i_red: [1.2, .03, 1], i_remos: [.8, .02, 1], i_barril: [.4, .02, 1], i_bidon_a: [.3, .01, 1], i_bidon_b: [.25, .01, 0],
  z_pala: [.3, .2, 0], z_pico: [.5, -.03, 0, 1], z_hacha: [.45, .03, 1], z_escalera: [.9, -.06, 0, 1], z_periscopio: [.45, -.1, 0, 1], z_carretel: [.65, .02, 1], z_pasarela: [1.1, .1, 0], z_cizalla: [.4, -.03, 0, 1], z_balde: [.25, .01, 0],
  y_cocina: [1.9, .02, 1], y_mesa: [1.2, .02, 1], y_tanque: [.6, .03, 1], y_parrilla: [.75, .02, 1], y_galleta: [.4, .03, 1], y_vajilla: [.45, .02, 1], y_damajuana: [.25, .01, 0], y_lenia: [.5, .03, 1] };
/* [pieza, x, z, giro] */
const RANCHO_T = (x, z, r) => [['y_cocina', x, z, r], ['y_mesa', x + 4, z + 1, r + .2], ['y_tanque', x - 2.6, z + 1.2, r], ['y_parrilla', x + .6, z + 3.4, r], ['y_galleta', x + 1.9, z - 1.2, 1], ['y_vajilla', x + 2, z + .4, .6], ['y_damajuana', x + 1.7, z - 2, 0], ['y_lenia', x - 1.8, z - 1.6, .4]];
const ZAPA_T = (x, z, r) => [['z_carretel', x, z, r], ['z_cizalla', x + 1, z + .7, r + 1], ['z_pala', x - 1, z + .5, .3], ['z_pico', x - 1.4, z - .5, 1.1], ['z_hacha', x - .6, z - 2.2, r], ['z_balde', x + .9, z - .8, 0], ['z_pasarela', x - 2.6, z + 1.4, r], ['z_escalera', x - 3.4, z - 1, r + .5]];
const PUESTO39 = {
  f1: [['i_red', -46.6, 26, .5], ['i_remos', -48.4, 26.6, .9], ['i_lenia', -50, 33, .2], ...ZAPA_T(-20, 8, .5)],
  f2: [['i_canoa', 20, 40, 1.2], ['i_red', 24, 46, .4], ['i_remos', 27, 47, 2], ['i_carpa', 34.6, 66, -.8], ['i_barril', 29, 57, 0], ['i_bidon_a', 29.8, 57.8, .4], ['i_bidon_b', 30.3, 57.2, 1], ...RANCHO_T(36, 58, -.6)],
  f3: [['i_carpa', 48.6, -58, -.4], ['i_lenia', 41, -59, .3], ['i_tripode', 44, -52, 0], ['z_hacha', 42.4, -60.4, .6]],
  f6: [['i_hospital', 34, 60, -.8], ['i_carpa', 31, 50, -.8], ...RANCHO_T(20, 58, -.6), ...ZAPA_T(18, 44, .6), ['i_bidon_a', 20.4, 46, .5], ['z_periscopio', 16, 42, .4]],
  r1: [['i_lenia', -25, 17, .3], ['y_tanque', -30, 17, .4], ['z_hacha', -26, 19, .9]],
  r2: [['i_carpa', -139.6, -76, -.9], ['i_hospital', -138, -66, -.6], ...RANCHO_T(-150, -79, .6), ['i_barril', -152, -74, 0], ['i_bidon_a', -153, -73, .5], ['i_bidon_b', -153.4, -73.8, 1]],
  m1: [['i_red', 99, 106, 1.8], ['i_remos', 98, 104, 1.2], ['i_lenia', -42, -36, .4], ['i_tripode', -36, -29, 0], ['i_barril', -39, -27, 0], ['i_carpa', -43.6, -27, 1.4]],
  m2: [['i_lenia', -42, -36, .4], ['i_tripode', -36, -29, 0], ['i_barril', -39, -27, 0], ['i_carpa', -43.6, -27, 1.4], ['y_galleta', -33.4, -30, 1], ['y_damajuana', -33, -29.4, 0]],
  m3: [['i_lenia', -42, -36, .4], ['i_tripode', -36, -29, 0], ['i_hospital', -47, -24, 1.4], ['i_carpa', -43.6, -33, 1.2], ...RANCHO_T(-38, -23, .6), ...ZAPA_T(-44, -41, .4)]
};
{ const mas = (L, k) => { L = L.flatMap((n) => n === 'y_mesa' ? [n, 'y_banco_a', 'y_banco_b'] : [n]).flatMap((n) => [n, n + '_l']).filter((n) => ORI_T[n]); if (PIDE[k]) PIDE[k] = Array.isArray(PIDE[k][0]) ? PIDE[k].map((x) => [...new Set([...x, ...L])]) : [...new Set([...PIDE[k], ...L])]; };
  for (const k in PUESTO39) mas(PUESTO39[k].map((q) => q[0]), k); for (const k of ['f1', 'f2', 'f3', 'm1', 'm2', 'm3']) mas(['i_canoa'], k); for (const k of ['f4', 'a3p', 'a3']) mas(['i_telegrafo'], k);
  const s0 = sueltaOri; sueltaOri = function (n) { s0(n); if (/^[izy]_/.test(n) && ORI_T[n] && CAB[n] && !ORI.on[n]) { delete CAB[n]; delete ORI.liv[n]; } }; }
for (const n in CAMP39) { LOD.tope[n] = n === 'i_hospital' ? 1.2 : n === 'i_canoa' || n === 'i_carpa' || n === 'y_cocina' ? .85 : .5; TIPOR[n] = /carpa|hospital|galleta/.test(n) ? 'arena' : /cocina|tanque|parrilla/.test(n) ? 'metal' : 'madera'; } for (const n of ['y_banco_a', 'y_banco_b']) { LOD.tope[n] = .5; TIPOR[n] = 'madera'; }
/* está bajada, y su copia de lejos queda enganchada */
function hay39(n) { if (!CAB[n] || !ORI.on[n]) return false; if (ORI.on[n + '_l']) ORI.liv[n] = CAB[n + '_l']; return true; }
function puesto39(id) {
  const O = new Obra(26), A = (x, z) => MUN.alt ? MUN.alt(x, z) : 0, L = MUN.puesto39 = [], seco = (x, z) => MUN.nivel === undefined || !MUN.agua || A(x, z) > MUN.nivel + .3, lat = (x, z, ry, u, v) => [x + Math.cos(ry) * u + Math.sin(ry) * v, z - Math.sin(ry) * u + Math.cos(ry) * v];
  for (const [n, x0, z0, ry] of PUESTO39[id]) { if (!hay39(n)) continue; const [r, h, c, acos] = CAMP39[n]; let x, z, ok = 0;
    for (let i = 0; i < 300 && !ok; i++) { const d = Math.sqrt(i) * .45, a = i * 2.4; x = x0 + Math.cos(a) * d; z = z0 + Math.sin(a) * d; ok = libreEn(x, z, r + (c ? .25 : .05)) && seco(x, z) && !L.some((q) => q[3] && hyp(q[1] - x, q[2] - z) < r + q[4]) && !(MUN.campo || []).some((q) => q[3] && hyp(q[1] - x, q[2] - z) < r + 1) && !JUGcerca(x, z, r) && Math.abs(A(x + r, z) - A(x - r, z)) + Math.abs(A(x, z + r) - A(x, z - r)) < (r > 1 ? r * .34 : r * .6); }
    L.push([n, x, z, ok ? 1 : 0, r]); if (!ok) continue; const s = Math.sin(ry), k = Math.cos(ry), l = Math.max(r * .7, .2), rx = acos || c === 2 ? 0 : Math.atan2(A(x - s * l, z - k * l) - A(x + s * l, z + k * l), 2 * l); let y = A(x, z); if (r > 1.5) for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) y = Math.min(y, A(x + u * r * .6, z + v * r * .6));
    if (acos) { const t = tamano(n); const u = t.max.y / 2, e = -t.min.x; /* de plano: el mango a lo largo del piso y el lado ancho apoyado */ O.mod(n, x + k * u, y + e - .015, z - s * u, ry, 1, { rz: HP }); continue; }
    O.mod(n, x, y - h, z, ry, 1, c === 2 ? { col: n === 'i_hospital' ? [[0, 0, 4.1, 7, 0, 3]] : [[0, 0, 1.7, 2.9, 0, 1.5]] } : c ? { rx, col: 1, cub: r > .6 ? 1 : 0 } : { rx });
    if (n === 'y_mesa') for (const [b, u] of [['y_banco_a', -.72], ['y_banco_b', .72]]) if (hay39(b)) { const [X, Z] = lat(x, z, ry, u, 0); O.mod(b, X, A(X, Z) - .03, Z, ry, 1, { rx, col: 1 }); } }
  const g = new T.Group(); O.cierra(g); MUN.g.add(g);
}
{ const n0 = hacerNav; let hecho = null; hacerNav = function (p) { const id = CAPS[JUEGO.cap] && CAPS[JUEGO.cap].id; if (PUESTO39[id] && hecho !== MUN.g) { hecho = MUN.g; puesto39(id); } return n0(p); }; }
/* la canoa: mismo largo y misma línea de agua que la anterior */
{ const c0 = canoa; canoa = function (x, z, yaw, o) { const c = c0(x, z, yaw, o); if (!hay39('i_canoa')) return c; /* los cuatro asientos ya vienen en la malla */ const v = c.g.children[0], m = modeloL('i_canoa'); m.scale.set(1.06, .98, 7 / 6.2); m.position.y = -.27; v.visible = false; if (c.g.children[1]) c.g.children[1].visible = false; c.g.add(m); return c; }; }
{ const t0 = telegrafo; telegrafo = function (x, y, z, ry, roto) { const g = t0(x, y, z, ry, roto); if (!roto && hay39('i_telegrafo')) { for (const h of g.children) h.visible = false; const m = modeloL('i_telegrafo'); m.rotation.y = -HP; g.add(m); } return g; }; }
