/* COLONIA · lo que se suma a la planta de 87d: tres cruces de manzana por zaguanes y patios, una casa de zaguán que se recorre por dentro, la vida de los patios,
   los cables de la avenida, el frente del cuartel y el dibujo por distancia. Todo lo de acá es «aproximación»: la casa con zaguán, piezas en hilera y aljibe en el patio
   es un tipo corriente en el Plata, pero ninguno de estos pasos está documentado en esas manzanas ni en 1938. Se usa desde mapaColonia(). */
'use strict';
/* zaguanes: corren de norte a sur (z creciente). za y zb son las paredes que perforan; x cae en una columna de la grilla de paso (1,6 m) */
const COL_PASOS = [
  { x: 81.6, za: -165.3, zb: -145.9 },                                  /* de la avenida al fondo de la iglesia */
  { x: 246.4, za: -170.9, zb: -165.6 },                                 /* de la avenida al patio del aljibe */
  { x: 246.4, za: -147.2, zb: -117.3, casa: 1 },                        /* la casa que se cruza de patio a patio */
  { x: 246.4, za: -94, zb: -83.9 },                                     /* del corralón a la calle del sur */
  { x: 22.4, za: -51.8, zb: -39.2 }, { x: 22.4, za: -26.35, zb: -15.6 } /* de la calle de la Playa a la plaza Mayor */
];
const COL_ZW = 2.8, COL_CASA = [241.5, 251, -141, -124];   /* ancho de zaguán; las piezas de la casa: x0, x1, z0, z1 */
const colPaso = (x, z) => COL_PASOS.some((p) => Math.abs(x - p.x) < COL_ZW / 2 && z > p.za - .6 && z < p.zb + .6) || x > COL_CASA[0] && x < COL_CASA[1] && z > COL_CASA[2] && z < COL_CASA[3];
/* un lado de manzana partido donde lo atraviesa un zaguán: [a, b, paso] */
function colTramoZ(a, b) {
  const h = COL_ZW / 2 + .02, dx = b[0] - a[0]; if (Math.abs(dx) < COL_ZW + .2) return [[a, b]];
  for (const p of COL_PASOS) { const t = (p.x - a[0]) / dx, z = lerp(a[1], b[1], t); if (t <= 0 || t >= 1 || Math.abs(z - p.za) > .8 && Math.abs(z - p.zb) > .8) continue; const s = sgn(dx), en = (x) => [x, lerp(a[1], b[1], (x - a[0]) / dx)], q0 = en(p.x - s * h), q1 = en(p.x + s * h); return [...(Math.abs(q0[0] - a[0]) > .02 ? [[a, q0]] : []), [q0, q1, p], ...(Math.abs(b[0] - q1[0]) > .02 ? [[q1, b]] : [])]; }
  return [[a, b]];
}
/* la boca de un zaguán en la fachada: dintel, pared de arriba, marco y umbral. n mira afuera */
function colBoca(O, a, b, nx, nz, ry) {
  const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, L = hyp(b[0] - a[0], b[1] - a[1]), H = 3.7;
  O.cuadro([a[0], 2.7, a[1]], [b[0], 2.7, b[1]], [b[0], H, b[1]], [a[0], H, a[1]], [.1, .55, .75, .9], 0xd8d2c4, 'col_cal_ciega');
  O.caja(mx - nx * .12, H, mz - nz * .12, L + .2, .2, .36, 0x6e685e, { ry }); caja(mx - nx * .25, mz - nz * .25, L, .5, 2.7, 7, ry, { tipo: 'muro', piso: 0 });
  vanoF(O, mx + nx * .03, 0, mz + nz * .03, L - .06, 2.7, ry, { col: 0xa8a092 }); O.caja(mx + nx * .1, -.02, mz + nz * .1, L, .11, .5, 0x8a857a, { ry });
}
/* luz de adentro: llama, charco chico y claridad en la pared (d: hacia dónde corre esa pared). Cuenta para la vigilancia */
function colVela(luz, x, y, z, r, pared) { luz.halo.push(x, y, z); luz.piso.push([x, z, r * .8]); if (pared) luz.pared.push([pared[0], y - .5, pared[1], pared[2], pared[3], r * .5]); COLG.lamp.push({ x, y: y + .1, z, r }); }
/* farolito colgado de una ménsula en una pared; (nx, nz) hacia afuera */
function colAplique(O, luz, x, z, nx, nz, r) { O.caja(x + nx * .16, 2.62, z + nz * .16, .04, .04, .34, 0x24221f, { ry: Math.atan2(nx, nz) }); O.mod('q_farol', x + nx * .3, 2.18, z + nz * .3, 0, 1); colVela(luz, x + nx * .34, 2.34, z + nz * .34, r, [x + nx * .05, z + nz * .05, nz, -nx]); }
function colMaceta(O, x, z, s) { s = s || 1; O.forma(gC, x, .2 * s, z, .34 * s, .4 * s, .34 * s, 0x9a5638); O.forma(gC, x, .4 * s, z, .42 * s, .06, .42 * s, 0xa8603c); yuyo(O, 'pasto', x, z, .42 * s, .4 * s); caja(x, z, .4 * s, .4 * s, 0, .5 * s, 0, { piso: 0 }); }
/* soga con ropa entre dos horcones; la ropa queda por encima de la cabeza */
function colTendal(O, x0, z0, x1, z1) {
  const L = hyp(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), P = (u) => [lerp(x0, x1, u), 2.75 - Math.sin(PI * u) * .22, lerp(z0, z1, u)];
  for (const [x, z] of [[x0, z0], [x1, z1]]) { O.forma(gC6, x, 1.4, z, .1, 2.9, .1, 0x6a5640); caja(x, z, .16, .16, 0, 2.8, 0, { piso: 0, tipo: 'madera' }); }
  const n = 8; for (let i = 0; i < n; i++) { const a = P(i / n), b = P((i + 1) / n); O.caja((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, L / n + .02, .018, .018, 0x3a342c, { ry, rz: Math.atan2(b[1] - a[1], L / n) }); }
  /* sábanas, camisas (colgadas del ruedo) y calzoncillos largos: paños con pliegues, más oscuros abajo porque están húmedos */
  const dx = (x1 - x0) / L, dz = (z1 - z0) / L, pano = (a, b, y0, y1, c, amp, f) => { const N = Math.max(2, Math.round((b - a) / .11)), q = (s, y) => { const p = P(s / L), o = Math.sin(s * 17 + f) * amp * (y0 - y) / .7; return [p[0] - dz * o, p[1] + y, p[2] + dx * o]; };
    for (let i = 0; i < N; i++) { const s0 = lerp(a, b, i / N), s1 = lerp(a, b, (i + 1) / N), k = .62 + .3 * (.5 + .5 * Math.cos(s0 * 17 + f)), t = _ca.setHex(c).multiplyScalar(k).getHex(), g = [q(s0, y1), q(s1, y1), q(s1, y0), q(s0, y0)]; O.cuadro(g[0], g[1], g[2], g[3], [s0, 0, s1, 1], t, 'lona'); O.cuadro(g[1], g[0], g[3], g[2], [s1, 0, s0, 1], t, 'lona'); } };
  for (let s = .5, k = 0; s < L - 1.2; k++) { const f = rsa(0, 6), t = rs(), c = elige([0xa8a396, 0x8f8b80, 0x6c7684, 0x7c5a4e, 0x9a907a, 0x59635a], rs); let w;
    if (t < .34) { w = Math.min(1.5, L - s - .3); pano(s, s + w, 0, -rsa(1, 1.15), 0xa8a396, .07, f); } else if (t < .74) { w = .56; pano(s, s + w, 0, -.68, c, .035, f); pano(s - .13, s + .03, -.5, -1.02, c, .02, f); pano(s + w - .03, s + w + .13, -.5, -1.02, c, .02, f + 2); } else { w = .46; pano(s, s + w, 0, -.3, c, .03, f); pano(s, s + .2, -.29, -.98, c, .03, f); pano(s + w - .2, s + w, -.29, -.98, c, .03, f + 1); }
    s += w + rsa(.22, .5); }
}
/* un zaguán: dos paredes con zócalo, piso de ladrillo, cielo raso con tirantes y la hoja del portón abierta */
function colZaguan(O, p, za, zb) {
  const w = COL_ZW, L = zb - za, zc = (za + zb) / 2;
  O.caja(p.x, -.12, zc, w + .04, .19, L + .1, 0x8a6a58, { t: 'ladrillo', m: 1.6 });
  for (const s of [-1, 1]) { const x = p.x + s * (w / 2 + .15); O.caja(x, 0, zc, .3, 2.9, L - .08, 0xbcb29c, { t: 'muro', m: 3 }); caja(x, zc, .3, L - .08, 0, 2.9, 0, { tipo: 'muro', piso: 0 }); O.caja(p.x + s * (w / 2 - .012), .06, zc, .03, .9, L - .14, 0x6a5a48, { t: 'muro', m: 2 }); }
  O.caja(p.x, 2.9, zc, w + .6, .16, L - .06, 0x7a6248, { t: 'madera', m: 1.4 }); caja(p.x, zc, w + .6, L - .06, 2.9, 3.1, 0, { piso: 0 });
  for (let z = za + .9; z < zb - .5; z += 1.7) O.caja(p.x, 2.76, z, w, .14, .14, 0x4a3826);
  O.caja(p.x - w / 2 + .07, .08, za + .85, .06, 2.45, 1.25, 0x54402c, { t: 'madera', m: 1.1 });
}
/* la casa de zaguán: zaguán, sala, comedor con cocina y zaguán del fondo. Las puertas están corridas para que no se vea de punta a punta */
function colCasaPasante(O, luz, p) {
  const [x0, x1, z0, z1] = COL_CASA, zm = -132, cx = (x0 + x1) / 2, W = x1 - x0, cal = 0xc4b8a0, H = 2.9, g = { g: .3, t: 'muro' };
  colZaguan(O, p, p.za, z0); colZaguan(O, p, z1, p.zb);
  O.caja(cx, -.12, (z0 + z1) / 2, W, .19, z1 - z0, 0x9a6a50, { t: 'ladrillo', m: 1.8 });
  muro(O, x0, z0, x1, z0, 0, H, [[p.x - cx, COL_ZW, 2.7]], cal, g); muro(O, x0, z1, x1, z1, 0, H, [[p.x - cx, COL_ZW, 2.7]], cal, g);
  muro(O, x0, zm, x1, zm, 0, H, [[243.2 - cx, 2, 2.35]], 0xb8a890, g);
  muro(O, x0, z0, x0, z1, 0, H, [], cal, g); muro(O, x1, z0, x1, z1, 0, H, [], cal, g);
  for (const [x, z, w, d] of [[cx, (z0 + zm) / 2, W, zm - z0], [cx, (zm + z1) / 2, W, z1 - zm]]) { O.caja(x, H, z, w + .3, .16, d, 0x8a7458, { t: 'madera', m: 1.6 }); caja(x, z, w, d, H, H + .2, 0, { piso: 0 }); for (let u = x0 + 1; u < x1; u += 1.6) O.caja(u, H - .13, z, .13, .13, d, 0x4a3826); }
  for (const [z, s_] of [[z0, 1], [z1, -1]]) for (const [a, b] of [[x0, p.x - COL_ZW / 2], [p.x + COL_ZW / 2, x1]]) O.caja((a + b) / 2, .07, z + s_ * .165, b - a, .85, .02, 0x5e6a5c, { t: 'muro', m: 2 }); for (const x of [x0 + .165, x1 - .165]) O.caja(x, .07, (z0 + z1) / 2, .02, .85, z1 - z0 - .3, 0x5e6a5c, { t: 'muro', m: 2 });
  O.caja(248.6, .075, -137.2, 3.2, .012, 2.6, 0x7a6448, { t: 'lona', m: .9 }); O.caja(244, .07, z0 + .45, 1.7, .95, .55, 0x5a3e28, { t: 'madera', m: 1.2, col: 1, cub: 1 }); for (let i = 0; i < 5; i++) O.forma(gC, 243.4 + i * .28, 1.16, z0 + .4, .17, rsa(.16, .28), .17, elige([0x9a9484, 0x6a7a74, 0x8a5a3a], rs));
  vanoF(O, 243.2, 0, zm - .16, 1.96, 2.3, PI, { col: 0x6a5238 }); O.caja(242.18, .02, zm + .62, .07, 2.25, 1.0, 0x54402c, { t: 'madera', m: 1 });
  /* sala: mesa con farol, sillas, ropero, catre y un cuadro */
  O.mod('f_mesa', 249, .07, -137.6, 0, 1, { col: 1, cub: 1 }); O.mod('r_silla', 249, .07, -136.3, PI, 1); O.mod('r_silla', 247.9, .07, -137.8, HP, 1); O.mod('q_farol', 249.2, .85, -137.6, 0, 1); colVela(luz, 249.2, 1.05, -137.6, 4.5, [x1 - .17, -137.6, 0, 1]);
  O.caja(x0 + .5, .07, -137.5, .65, 2.05, 1.5, 0x4a3222, { t: 'madera', m: 1.2, col: 1, tipo: 'madera' }); O.caja(x0 + .84, .1, -137.5, .02, 1.9, .03, 0x241a12);
  O.mod('f_catre', 249.4, .07, -133.6, 0, 1, { col: 1 }); O.caja(x1 - .18, 1.45, -134, .04, .7, .55, 0x3a2a1c); O.caja(x1 - .2, 1.53, -134, .02, .54, .4, 0x9a9484);
  /* comedor y cocina: estufa, fogón de ladrillo, estante y bolsas */
  O.mod('q_estufa', x0 + .9, .07, -125.4, HP, .9, { col: 1 }); O.caja(x1 - .55, .07, -127.5, .8, .85, 2.2, 0xa8705a, { t: 'ladrillo', m: 1.2, col: 1, cub: 1 }); O.caja(x1 - .55, .92, -127.5, .9, .07, 2.3, 0x4a443c);
  for (const y of [1.35, 1.8]) { O.caja(x1 - .29, y, -127.5, .28, .05, 2, 0x5a3e28); for (let i = 0; i < 6; i++) O.forma(gC, x1 - .29, y + .14, -128.3 + i * .32, .17, rsa(.14, .24), .17, elige([0x8a5a3a, 0x9a9484, 0x3c4a40], rs)); }
  O.mod('f_mesa', 242.9, .07, -128.2, HP, 1, { col: 1, cub: 1 }); O.mod('q_farol', 242.9, .85, -128.2, 0, 1); colVela(luz, 242.9, 1.05, -128.2, 4, [x0 + .17, -128.2, 0, -1]);
  O.mod('f_sacos', 249.3, .07, -124.9, 0, 1, { col: 1, cub: 1 });
}
/* patios y corralones: aljibe, ropa tendida, macetas, leña y algo donde cubrirse */
function colPatios(O, luz) {
  const m = (n, x, z, r, s) => { if (CAB[n]) O.mod(n, x, MUN.alt(x, z), z, r, s || 1, { col: 1, cub: 1 }); };
  const lenia = (x, z, ry) => { const c = Math.cos(ry), n = Math.sin(ry); for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - j; i++) { const u = (i - (5 - j) / 2) * .2, X = x + c * u, Z = z - n * u, L = rsa(.68, .82), y = .1 + j * .17; O.forma(gC6, X, y, Z, .19, L, .19, elige([0x9a7a54, 0x86684a, 0xa88a62], rs), { rx: HP, ry }); for (const k of [-1, 1]) O.forma(gC6, X + n * k * L / 2, y, Z + c * k * L / 2, .15, .02, .15, 0xc8aa7a, { rx: HP, ry }); } caja(x, z, 1.2, .8, 0, .75, ry, { cub: 1, tipo: 'madera' }); };
  /* patio del aljibe (avenida) */
  m('e_pozo', 237, -156, 0); colTendal(O, 229, -160.5, 236.5, -160); colTendal(O, 249.5, -152, 254.5, -156);
  for (const [x, z, s] of [[244.4, -164.9, 1], [248.4, -165, 1.2], [244.3, -147.9, 1.1], [248.6, -148.1, .8], [227, -158, 1], [227.1, -156.8, .8]]) colMaceta(O, x, z, s);
  lenia(252.5, -148.6, 0); m('c_barril', 243.6, -148.3, 0); m('c_cajon', 242, -159, .4); m('e_banco', 232, -148, PI);
  colAplique(O, luz, 248.6, -147.3, 0, -1, 4.5); colAplique(O, luz, 244.2, -165.5, 0, 1, 3.5);
  /* corralón del sur */
  m('k_carreta', 233, -104, .5); m('e_carretilla', 256, -99, 2.3); m('e_sacos', 240.5, -108, 1.3); m('c_barril', 248.9, -116, 0); m('c_barril', 249.6, -115.4, 1); m('c_cajon', 244, -96, .2); lenia(256, -105.5, HP);
  colTendal(O, 236, -113, 244, -112); colTendal(O, 252, -108, 260, -109); colAplique(O, luz, 248.8, -117.1, 0, 1, 4);
  /* patio de la calle de la Playa (la parte del oeste: entre x 33 y 41 un cuerpo de la casa casi lo cierra) */
  m('e_pozo', 29.5, -33.5, 0); colTendal(O, 27, -30.4, 32.6, -30.8);
  for (const [x, z, s] of [[20.4, -38.6, 1], [24.6, -38.5, 1.1], [20.3, -27, .9], [24.8, -29, 1], [13, -37, 1.2], [13.1, -35.8, .8], [58, -29.4, 1]]) colMaceta(O, x, z, s);
  lenia(15.2, -38.2, 0); m('c_barril', 32, -37.8, 0); m('c_barril', 32.4, -36.8, 1); m('c_cajon', 62, -30.5, .5); m('e_banco', 19.2, -30, HP);
  colAplique(O, luz, 24.6, -39.1, 0, 1, 4.5); colAplique(O, luz, 20.2, -26.4, 0, -1, 4);
  /* fondo de la iglesia, a la salida del primer zaguán */
  m('e_sacos', 78.5, -143.5, .2); m('c_barril', 85, -144.8, 0); colMaceta(O, 79.8, -145.3, 1.1); colMaceta(O, 83.4, -145.3, .9); colAplique(O, luz, 83.6, -145.8, 0, 1, 4);
}
/* cables de la línea que sale de la central (los postes los planta colCentral) */
function colCables(O) {
  if (!CAB.q_poste) return; const y = tamano('q_poste').max.y - .28, [x, z] = COL_.central;
  const tramo_ = (a, b, comba) => { let p = a; for (let i = 1; i <= 7; i++) { const u = i / 7, q = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(PI * u) * comba, lerp(a[2], b[2], u)], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], h = hyp(dx, dz); O.caja((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, hyp(h, dy) + .01, .022, .022, 0x121314, { ry: Math.atan2(-dz, dx), rz: Math.atan2(dy, h) }); p = q; } };
  for (let i = 0; i < 8; i++) for (const d of [-.3, .3]) tramo_([x + 11 + i * 30, y, z + 5.4 - i * .4 + d], [x + 41 + i * 30, y, z + 5 - i * .4 + d], .55);
  tramo_([x + 11, y, z + 5.4], [x + 6, 4.55, z + 4.8], .15);
}
/* cuartel del batallón: cuerpo largo y bajo al norte de la garita, sin interior. Se mira de lejos para contar camiones */
function colCuartel(O, luz) {
  const x0 = -76, x1 = -44, z = -271, d = 8, H = 4.1, n = 10, cw = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const a = x0 + i * cw, k = i === 4 || i === 5 ? 'fachada' : i % 3 === 1 ? 'col_cal_reja' : 'col_cal_ventana'; O.cuadro([a, -.1, z], [a + cw, -.1, z], [a + cw, H, z], [a, H, z], k === 'fachada' ? celda(5) : [0, 0, 1, 1], k === 'fachada' ? 0x8a8478 : 0xd0ccc0, k); if (i === 2 || i === 7) { luz.vent.push([a + cw / 2, 1.95, z + .05, 1, 0, cw * .5, 1.6]); luz.halo.push(a + cw / 2, 1.95, z + .2); } }
  for (const [a, b] of [[[x1, z], [x1, z - d]], [[x1, z - d], [x0, z - d]], [[x0, z - d], [x0, z]]]) O.cuadro([a[0], -.1, a[1]], [b[0], -.1, b[1]], [b[0], H, b[1]], [a[0], H, a[1]], [0, 0, hyp(b[0] - a[0], b[1] - a[1]) / 5, 1], 0xc4beb0, 'col_cal_ciega');
  O.caja((x0 + x1) / 2, H - .08, z - d / 2, x1 - x0 + .2, .16, d + .2, 0x56524a); O.caja((x0 + x1) / 2, H - .1, z - .05, x1 - x0 + .5, .34, .36, 0x8a857a); O.caja((x0 + x1) / 2, H + .2, z - .1, 7, .9, .3, 0xb4ac9a, { t: 'muro', m: 3 });
  for (let i = 0; i <= n; i += 2) O.caja(x0 + i * cw, -.1, z + .06, .45, H, .16, 0xa8a292, { t: 'muro', m: 3 });
  O.caja((x0 + x1) / 2, -.05, z + .7, x1 - x0, .13, 1.4, 0x86827a, { t: 'vereda', m: 2.4 });
  caja((x0 + x1) / 2, z - d / 2, x1 - x0, d, -1, H, 0, { tipo: 'muro' });
  colAplique(O, luz, (x0 + x1) / 2 - 3.3, z, 0, 1, 5);
}
function colVida(O, luz) {
  for (const p of COL_PASOS) p.casa ? colCasaPasante(O, luz, p) : colZaguan(O, p, p.za, p.zb);
  /* una luz a media altura en los zaguanes largos, para que de la calle se adivine que hay paso */
  for (const [i, z] of [[0, -156], [1, -168], [3, -89], [4, -45.5], [5, -21]]) { const p = COL_PASOS[i]; colAplique(O, luz, p.x + COL_ZW / 2, z, -1, 0, 3.2); }
  colPatios(O, luz); colCables(O); colCuartel(O, luz);
  /* un farol en cada boca de calle: por ahí se pasa */ for (const [x, z, nz] of [[79.9, -165.4, -1], [248.8, -171, -1], [248.8, -83.8, 1], [24.6, -51.9, -1], [24.6, -15.6, 1]]) colAplique(O, luz, x, z, 0, nz, 3);
}
/* ------------------------------------------------ dibujo por distancia: la niebla de la noche tapa todo a partir de 165 m, y lo repetido va en instancias */
function colRinde(O) {
  const G = {}; for (const e of O.lod) { const k = e[0] + '|' + (e[1] === undefined ? '' : e[1]); (G[k] = G[k] || []).push(e); }
  O.lod = O.lod.filter((e) => G[e[0] + '|' + (e[1] === undefined ? '' : e[1])].length < 4); O.cierra();
  /* lo alto (el faro, la iglesia) no se apaga nunca: su silueta se recorta contra el cielo */
  const C = new Map(), alto = (m) => (m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox)).max.y > 13 && !(m.material.defines && m.material.defines.LZ_HOJA);
  for (const m of MUN.g.children) if (m.isMesh && !m.matrixAutoUpdate && m.geometry.propia) { if (!alto(m)) C.set(m, m.geometry.boundingSphere); } else if (m.name === 'lod' && m.userData.r * m.scale.x < 6) C.set(m, { center: new T.Vector3().fromArray(m.userData.c).applyMatrix4(m.matrix.compose(m.position, m.quaternion, m.scale)), radius: m.userData.r * m.scale.x });
  for (const m of COLG.inst || []) if (m.dispose) m.dispose(); COLG.inst = [];
  const I = [];
  for (const k in G) { const L = G[k]; if (L.length < 4) continue; const [n, tono] = L[0], S = {}; for (const [, , M] of L) { const q = Math.floor(M.elements[12] / 90) + '|' + Math.floor(M.elements[14] / 90); (S[q] = S[q] || []).push(M.clone()); }
    const r = hyp(...tamano(n).getSize(_va).toArray()) / 2, cen = tamano(n).getCenter(new T.Vector3());
    for (const q in S) { const Ms = S[q], P = Ms.map((M) => { const c = cen.clone().applyMatrix4(M); return { M, c, s: hyp(M.elements[0], M.elements[1], M.elements[2]), on: 0 }; }), es = new T.Sphere(); es.center.set(0, 0, 0); for (const p of P) es.center.add(p.c); es.center.divideScalar(P.length); es.radius = Math.max(...P.map((p) => p.c.distanceTo(es.center) + r * p.s));
      const hacer = (src) => src.p[0].m.map((q_) => { const g0 = geoDe(q_), g = new T.BufferGeometry(); for (const a in g0.attributes) g.setAttribute(a, g0.attributes[a]); g.setIndex(g0.index); g.boundingSphere = es; g.propia = 1; const m = new T.InstancedMesh(g, mat(q_.m, tono), P.length); m.count = 0; m._lz = 1; m.castShadow = false; m.receiveShadow = !m.material.transparent; MUN.g.add(m); COLG.inst.push(m); return m; });
      I.push({ n, P, es, r, cerca: hacer(CAB[n]), liv: hacer(ORI.liv[n]) }); } }
  let k = 0, cam = null;
  const paso = () => { const c = CAM.position, F = (ESC.fog ? ESC.fog.far : 400) + 4, D = [26, 38, 60][CAL.v];
    for (const [m, s] of C) m.visible = c.distanceTo(s.center) - s.radius < F;
    for (const g of I) { let na = 0, nb = 0; if (c.distanceTo(g.es.center) - g.es.radius < F) for (const p of g.P) { const d = c.distanceTo(p.c) - g.r * p.s; if (d > F) continue; const lim = D * cl(Math.pow(g.r * p.s / 1.2, .6), .5, LOD.tope[g.n] || 6); p.on = d < (p.on ? lim + 2.5 : lim); if (p.on) { for (const m of g.cerca) m.setMatrixAt(na, p.M); na++; } else { for (const m of g.liv) m.setMatrixAt(nb, p.M); nb++; } } for (const [L, v] of [[g.cerca, na], [g.liv, nb]]) for (const m of L) { m.count = v; m.visible = v > 0; m.instanceMatrix.needsUpdate = true; } } };
  MUN.anim.push(() => { if (k++ % 6 && cam && cam.distanceTo(CAM.position) < 4) return; cam = (cam || new T.Vector3()).copy(CAM.position); paso(); });
}
