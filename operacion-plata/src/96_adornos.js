/* ADORNOS · modelos originales repartidos por los mapas de las tres campañas, más PIDE: qué baja cada misión.
   No toca los mapas: se cuelga de hacerNav(), que todos llaman al final, así la navegación ya ve los objetos nuevos. */
'use strict';
Object.assign(PIDE, {
  p0: ['c_cajon', 'c_barril', 'c_botiquin', 'c_faro', 'c_pesquero', 'c_canon150', 'c_reflector', 'c_acordeon', 'c_chaleco'], p1: ['c_cajon', 'c_barril', 'c_botiquin', 'c_faro', 'c_pesquero', 'c_canon150', 'c_reflector'], p2: ['c_cajon', 'c_barril', 'c_botiquin', 'c_faro', 'c_pesquero', 'c_canon150', 'c_reflector'],
  p3: ['c_cajon', 'c_barril', 'c_botiquin', 'c_local', 'c_tanque', 'c_auto'], p4: ['c_cajon', 'c_barril', 'c_botiquin', 'c_local', 'c_tanque', 'c_auto'], p5: ['c_cajon', 'c_barril', 'c_botiquin', 'c_local', 'c_tanque', 'c_auto'], p6: ['c_cajon', 'c_barril', 'c_botiquin', 'c_tanque', 'c_capilla', 'c_pesquero', 'q_helecho'], p7: ['c_cajon', 'c_barril', 'c_botiquin', 'c_local', 'c_tanque', 'c_auto'], p8: ['c_cajon', 'c_barril', 'c_botiquin', 'c_auto', 'c_reflector'],
  f1: ['c_cajon', 'c_barril', 'c_tanque', 'c_bomba', 'c_escritorio', 'c_radio', 'c_papeles', 'q_helecho'], f2: ['c_cajon', 'c_barril', 'c_botiquin', 'c_tanque', 'c_capilla', 'c_pesquero', 'q_helecho'], f3: ['c_cajon', 'c_barril', 'c_tanque', 'c_capilla', 'q_helecho'], f4: ['c_cajon', 'c_barril', 'c_botiquin', 'c_local', 'c_tanque'], f5: ['c_cajon', 'c_barril', 'c_botiquin', 'c_auto', 'c_reflector'], f6: ['c_cajon', 'c_barril', 'c_botiquin', 'c_tanque', 'c_escritorio', 'c_maquina', 'c_papeles', 'q_helecho'],
  a1: ['c_chaleco', 'c_campana', 'c_barril', 'c_acordeon', 'c_retratos', 'c_papeles', 'c_valija'], a4: ['c_cajon', 'c_barril', 'c_botiquin', 'c_retratos', 'c_papeles']
});
/* [modelo, x, z, giro, { fijo: no se corre, y: altura extra, solo: capítulos }] */
const municion = (...L) => L.map(([x, z, r]) => ['c_cajon', x, z, r || 0]);
const DECO = {
  playa: [['c_faro', 64, 17, 0, { fijo: 1, ya: 1.4, roca: 1 }], ['c_pesquero', 50, -1, .5], ['c_canon150', 44, -57, 0, { fijo: 1 }], ['c_reflector', -30, -57, PI], ['c_barril', -34, -47], ['c_barril', -33, -46.4, 1], ['c_barril', 38, -44], ['c_botiquin', -21, -42], ...municion([2.6, -44.4, .2], [-10, -42.5, 1.2], [-18, -39, .1], [28, -30, .4])],
  ciudad: [['c_auto', 4.9, 23, 0], ['c_local', 42, -75, 0, { fijo: 1 }], ['c_tanque', 14, -107, 0, { fijo: 1 }], ['c_barril', -5.6, -56, 0], ['c_barril', 50, -70, 0], ['c_barril', -40, -61, 1], ['c_botiquin', 6.8, -48.6, .3], ...municion([5.4, -54.6, .3], [-24, -58, .8], [15, -100, .2], [4.6, 5.6, 1.4])],
  puente: [['c_capilla', -42, -118, .5, { fijo: 1 }], ['c_tanque', -40, 146, 0, { fijo: 1 }], ['c_pesquero', -34, 17, 1.3], ['c_barril', 42, 156], ['c_barril', 41, 157, 1], ['c_botiquin', -17, 172], ...municion([-10, 29, .2], [10, 29.6, 1], [-12, -31, .3], [13, -33, .2]), ['q_helecho', 0, 0, 0, { n: 16, z: [-60, 70] }]],
  plaza: [['c_auto', -26, 33.5, HP], ['c_reflector', -29, -33, PI], ['c_barril', 28, -34], ['c_barril', -31, -31, 1], ['c_botiquin', 8, 15.5], ...municion([-17, -32, .1], [17.6, -32, .2], [-1, -17.4, .1], [27, -22, .7])],
  puesto: [['c_tanque', 35, 15, 0, { fijo: 1 }], ['c_bomba', -16.4, -3, 0], ['c_escritorio', 21.4, 7.6, HP, { sobre: [['c_radio', -.45, 0, 0], ['c_papeles', .35, .1, .2]] }], ['c_barril', 17, 1], ['c_barril', 17, 13.6, 1], ...municion([-3, -13.4, 0], [7, -12.4, .2], [-12, -11.4, .1], [17, -7.6, .4]), ['q_helecho', 0, 0, 0, { n: 26, z: [-70, 80] }]],
  pilco: [['c_capilla', -22, 88, .3, { fijo: 1 }], ['c_tanque', 46, 55, 0, { fijo: 1 }], ['c_pesquero', -3, -20.6, 1.2], ['c_barril', 17, -8.8], ['c_barril', -44, 58, 1], ['c_botiquin', 9, 118], ...municion([-12, 34.6, 0], [19, 35.4, .2], [4, 36.4, .4], [-1.5, 10.4, .2]), ['q_helecho', 0, 0, 0, { n: 24, z: [-16, 120] }]],
  camino: [['c_capilla', -44, -120, -.4, { fijo: 1 }], ['c_tanque', 44, -262, 0, { fijo: 1 }], ['c_barril', -30, -196], ['c_barril', 58, -58, 1], ...municion([46, -48, .3], [30, -30, .3], [-4, 14.8, .2]), ['q_helecho', 0, 0, 0, { n: 36, z: [-280, 280] }]],
  formosa: [['c_local', -18, -70, 0, { fijo: 1 }], ['c_tanque', -36, -118, 0, { fijo: 1 }], ['c_barril', 23, -61], ['c_barril', -22, -111, 1], ['c_botiquin', 13, -55, .2], ...municion([-8, -83.4, .1], [7, -84.4, .2], [0, -53, 0], [-4, 10.4, .3])],
  asuncion: [['c_auto', -4.4, 14, 0], ['c_reflector', -14, -103.4, PI], ['c_barril', -4.6, -99, 0], ['c_botiquin', 4.6, -99, 0], ...municion([-4, -103.4, .1], [5, -104.4, .2], [2.6, -87.4, .2], [-26, -48, .3])],
  hermanos: [['c_tanque', 46, 48, 0, { fijo: 1 }], ['c_barril', 24, 39.6], ['c_barril', 38, 40, 1], ['c_botiquin', -14, 41, .4], ['c_escritorio', 13, 33, 0, { sobre: [['c_maquina', -.35, 0, 0], ['c_papeles', .4, .05, .3]] }], ...municion([-20, 1, .1], [9, -1, .2], [20, .8, .1], [-28, .6, .3], [22, 33.4, .3]), ['q_helecho', 0, 0, 0, { n: 24, z: [10, 100] }]]
};
let DECOK = '';
/* sitio libre: ningún obstáculo a menos de r */
const libreEn = (x, z, r) => { const L = MUN.lim; if (x < L[0] + r || x > L[1] - r || z < L[2] + r || z > L[3] - r) return false; for (const b of enCel(x, z)) if (hyp(x - b.x, z - b.z) < r + hyp(b.hw, b.hd)) { const dx = x - b.x, dz = z - b.z, a = Math.abs(dx * b.c - dz * b.s) - b.hw, c = Math.abs(dx * b.s + dz * b.c) - b.hd; if (Math.max(a, c) < r) return false; } return true; };
function decora(k) {
  const G = new Obra(80), C = new Obra(26), A = new Obra(80), alt = (x, z) => MUN.alt ? MUN.alt(x, z) : 0; MUN.decoMal = []; MUN.deco = []; semilla(907);
  for (const [n, x0, z0, r, o = {}] of DECO[k]) {
    if (o.n) { for (let i = 0, q = 0; q < o.n && i < 400; i++) { const x = rsa(MUN.lim[0] + 4, MUN.lim[1] - 4), z = rsa(...o.z), y = alt(x, z); if (Math.abs(x) < 7 || y < -.5 || !libreEn(x, z, 1.4)) continue; C.mod(n, x, y - .06, z, rs() * 6.28, rsa(.6, 1)); q++; } continue; }
    let x = x0, z = z0; if (!o.fijo) { const R = n === 'c_auto' || n === 'c_pesquero' ? 1.5 : .62; let ok = 0; for (let i = 0; i < 90 && !ok; i++) { const d = Math.sqrt(i) * .42, a = i * 2.4; x = x0 + Math.cos(a) * d; z = z0 + Math.sin(a) * d; ok = libreEn(x, z, R); } if (!ok) { MUN.decoMal.push(n + ' ' + x0 + ',' + z0); continue; } }
    const O = n === 'c_auto' ? A : /faro|capilla|tanque|local|canon/.test(n) ? G : C; if (o.roca) { for (const [a, b, s] of [[0, 0, 3.4], [3, 2, 2.6], [-3.4, 1, 2.4], [1, -3, 2.2]]) O.mod('q_roca', x + a, -1.6, z + b, a, s); }
    if (o.sobre) for (const [m, a, b, g] of o.sobre) O.mod(m, x + a * Math.cos(r) + b * Math.sin(r), alt(x, z) + tamano(n).max.y + .005, z - a * Math.sin(r) + b * Math.cos(r), r + g, 1);
    MUN.deco.push([n, x, z]); O.mod(n, x, o.ya !== undefined ? o.ya : alt(x, z) + (o.y || 0), z, r || 0, 1, n === 'c_botiquin' ? {} : { col: 1, cub: n === 'c_tanque' ? 0 : 1 });
  }
  G.cierra(); /* los objetos chicos van con toda su malla, pero de lejos no se dibujan ni hacen sombra */ const L = [], cerca_ = (O, v) => { const g = new T.Group(); O.cierra(g); MUN.g.add(g); for (const m of g.children) L.push([m, m.geometry.boundingSphere, v]); }; cerca_(C, 65); cerca_(A, 130); let k_ = 0;
  MUN.anim.push(() => { if (k_++ % 10) return; for (const [m, s, v] of L) { const d = CAM.position.distanceTo(s.center) - s.radius; m.visible = d < v; m.castShadow = d < 35; } });
}
{ const nav0 = hacerNav; hacerNav = function (p) { if (DECOK) { const k = DECOK; DECOK = ''; decora(k); } return nav0(p); }; const con = (k, f) => function (...a) { DECOK = k; try { return f.apply(this, a); } finally { DECOK = ''; } };
  mapaPlaya = con('playa', mapaPlaya); mapaCiudad = con('ciudad', mapaCiudad); mapaPuente = con('puente', mapaPuente); mapaPlaza = con('plaza', mapaPlaza); mapaPuesto = con('puesto', mapaPuesto); mapaPilco = con('pilco', mapaPilco); mapaCamino = con('camino', mapaCamino); mapaFormosa = con('formosa', mapaFormosa); mapaAsuncion = con('asuncion', mapaAsuncion); mapaHermanos = con('hermanos', mapaHermanos); }
/* interiores y barco: lugares fijos, a mano */
{ const pon = (L) => { const O = new Obra(40); for (const [n, x, y, z, r, s, o] of L) O.mod(n, x, y, z, r || 0, s || 1, o || {}); O.cierra(); };
  const b0 = mapaBodega; mapaBodega = function () { b0(); pon([['c_cajon', -3.7, 0, 6.8, HP, 1, { col: 1 }], ['c_barril', 3.7, 0, 7.4, 0, 1, { col: 1 }], ['c_acordeon', 3.2, 0, -5.4, 2, 1], ['c_chaleco', -4.72, 1.35, -3.4, HP], ['c_chaleco', -4.72, 1.35, 2.6, HP]]); };
  const s0 = mapaSollado; mapaSollado = function (c) { s0(c); pon([['c_acordeon', 3.9, .78, 6, -HP], ['c_retratos', 4.94, 1.3, 1.5, -HP], ['c_papeles', 3.85, .785, 6.75, HP], ['c_valija', -4.45, 0, 3.4, HP], ['c_chaleco', -4.94, 1.35, -5.6, HP], ['c_chaleco', -4.94, 1.35, 4.6, HP], ['c_barril', 4.3, 0, 9.6, 0, 1, { col: 1 }]]); };
  const c0 = mapaCubierta; mapaCubierta = function (n, h) { const r = c0(n, h); if (CAPS[JUEGO.cap].id === 'a1') pon([['c_campana', -1.9, PTE, 8.9, 0, 1.5], ['c_chaleco', -.55, 1.5, 7.84, PI], ['c_chaleco', .15, 1.5, 7.84, PI], ['c_barril', -4.7, 0, 32, 0, 1, { col: 1 }]]); return r; }; }
