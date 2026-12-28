/* CAMPAMENTO DE 1938 Y GENTE DE CAMPO · dos planchas de Tripo (recursos/campamento_1938, recursos/campo_1939): fogata, llama, pava, tienda y saco de dormir; paisano, arriero, mujer y canoero.
   Todos los fogones del juego pasan a la fogata nueva: las chispas y el humo de fogon() siguen igual y la llama de Tripo se mueve entre los leños. La gente es quieta, como los vecinos de 97fa:
   respira y sigue con la cabeza al que pasa. Cada cosa busca lugar libre cerca del punto pedido y entra en el mapa antes de la navegación. */
'use strict';
const ACAMPE = ['t_fogata', 't_llama', 't_pava', 't_tienda', 't_saco'], GENTE_C = (...L) => L.flatMap((n) => ['h_cm_' + n, 'h_cm_' + n + '_l']);
/* [qué, x, z, giro, { y, pegado }]   qué: tienda · saco · fogon · pava · o una persona */
const CAMPO = {
  m1: [['tienda', -37, -33, .9], ['tienda', -40, -30, 1.2], ['saco', -34.6, -31.6, .5], ['cm_mujer', 93.4, 104.4, 1.2], ['cm_paisano', 93.6, 107.6, 1.5], ['cm_canoero', 97.4, 109.6, 2.2]],
  m2: [['tienda', -37, -33, .9], ['tienda', -40, -30, 1.2], ['saco', -34.6, -31.6, .5]], m3: [['tienda', -37, -33, .9], ['tienda', -40, -30, 1.2], ['saco', -34.6, -31.6, .5]],
  f1: [['cm_mujer', -48, 31, .9], ['cm_canoero', -45.6, 28.6, .4], ['saco', -17, 5, .3]], f2: [['tienda', 28, 61, -.8], ['tienda', 31, 63.6, -.9], ['saco', 25.4, 60, .4]], f3: [['cm_paisano', -47.6, 64, 1.1], ['cm_mujer', -48.6, 66, 1.2], ['tienda', 45, -56, -.4], ['saco', 42.4, -55, .5]],
  f6: [['tienda', 25, 52, -.7], ['tienda', 28, 54, -.8], ['saco', 23, 52, .6]],
  r1: [['cm_arriero', 38.6, 37, -1.2], ['cm_paisano', 37.4, 39.6, -1.7], ['saco', -28, 14.6, .3]], r2: [['tienda', -146, -72, -.5], ['tienda', -143, -74, -.7], ['saco', -148.6, -73.4, .4], ['fogon', -146.4, -76.4, 0]]
};
{ const mas = (L, k) => { L = L.filter((n) => ORI_T[n]); if (PIDE[k]) PIDE[k] = Array.isArray(PIDE[k][0]) ? PIDE[k].map((x) => [...new Set([...x, ...L])]) : [...new Set([...PIDE[k], ...L])]; };
  for (const k in PIDE) { const t = PIDE[k].flat(); if (t.includes('f_fogon')) mas(['t_fogata', 't_llama', 't_pava'], k); }
  for (const k in CAMPO) mas([...ACAMPE, ...GENTE_C(...CAMPO[k].filter((q) => q[0][2] === '_').map((q) => q[0].slice(3)))], k); }
Object.assign(TIPOR, { t_tienda: 'madera', t_pava: 'metal', t_fogata: 'madera' }); Object.assign(LOD.tope, { t_fogata: .7, t_tienda: .9, t_saco: .6, t_pava: .4 });
const hayT = (n) => !!(CAB[n] && CAB[n].ori);
/* la llama: se tuerce y sube con el tiempo, más cuanto más alto, y se vuelve transparente en los bordes */
const FUEGO38 = { t: { value: 0 }, m: null };
function llama38(x, y, z, s, ry) {
  if (!hayT('t_llama')) return null; const q = CAB.t_llama.p[0].m[0], map = MAT[q.m].map;
  if (!FUEGO38.m || FUEGO38.m.map !== map) { const m = FUEGO38.m = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.DoubleSide }); m.onBeforeCompile = (h) => { h.uniforms.fT = FUEGO38.t; h.vertexShader = 'uniform float fT;varying float fA;varying float fH;\n' + h.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  float fo=modelMatrix[3].x*1.7+modelMatrix[3].z*2.3,fy=clamp(position.y/.47,0.,1.),fk=fy*fy;
  transformed.y*=.86+.16*sin(fT*7.3+fo+position.x*9.)+.1*sin(fT*12.1+fo*2.+position.z*11.);
  transformed.x+=fk*(.07*sin(fT*5.1+fo-fy*5.)+.03*sin(fT*11.7-fy*9.));transformed.z+=fk*(.07*sin(fT*4.3+fo*1.3-fy*4.)+.03*sin(fT*9.9+fo-fy*8.));
  vec3 fn=normalize(mat3(modelMatrix)*normal),fv=normalize(cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz);fA=abs(dot(fn,fv));fH=fy;`); h.fragmentShader = 'varying float fA;varying float fH;\n' + h.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=1.25;diffuseColor.a*=smoothstep(.02,.75,fA)*(1.-.62*fH)*.85;'); }; m.customProgramCacheKey = () => 'fuego38'; }
  const w = new T.Mesh(q.g, FUEGO38.m); w.position.set(x, y, z); w.rotation.y = ry || 0; w.scale.setScalar(s || 1); w.renderOrder = 4; w.castShadow = false; MUN.g.add(w); if (MUN._f38 !== MUN.g) { MUN._f38 = MUN.g; MUN.anim.push((t) => { FUEGO38.t.value = t; }); } return w;
}
/* misma llamada de siempre, con la fogata nueva y la pava arrimada a las brasas */
{ const cambia = (O, x, z, s) => { const o = Object.create(O); o.mod = (n, X, Y, Z, r, e, q) => n === 'f_fogon' ? O.mod('t_fogata', X, Y, Z, r, e * (s || 1), q) : O.mod(n, X, Y, Z, r, e, q); return o; };
  const f0 = fogon; fogon = function (O, x, z, y) { if (!hayT('t_fogata')) return f0(O, x, z, y); f0(cambia(O), x, z, y); const y0 = _al(x, z, y); llama38(x, y0 + .13, z, 1.05, x * 3); if (hayT('t_pava')) { const a = x * 1.3 + z * 2.1, u = x + Math.cos(a) * .62, v = z + Math.sin(a) * .62; O.mod('t_pava', u, _al(u, v, y), v, a, 1); } };
  const g0 = fogon22frio; fogon22frio = function (O, x, z) { return g0(hayT('t_fogata') ? cambia(O) : O, x, z); }; }
function acampa(id) {
  const O = new Obra(26), GE = [], A = (x, z) => MUN.alt ? MUN.alt(x, z) : 0, R0 = { tienda: 1.35, saco: .95, fogon: .8 }; MUN.campo = [];
  const seco = (x, z) => MUN.nivel === undefined || !MUN.agua || A(x, z) > MUN.nivel + .35;
  for (const [n, x0, z0, ry] of CAMPO[id]) { const g = n[2] === '_' && n[1] === 'm'; if (g ? !DESFILE.hay(n) : !hayT(n === 'fogon' ? 't_fogata' : 't_' + n)) continue; const r = R0[n] || .55; let x, z, ok = 0;
    for (let i = 0; i < 220 && !ok; i++) { const d = Math.sqrt(i) * .45, a = i * 2.4; x = x0 + Math.cos(a) * d; z = z0 + Math.sin(a) * d; ok = libreEn(x, z, r) && seco(x, z) && !JUGcerca(x, z, r) && Math.abs(A(x + r, z) - A(x - r, z)) + Math.abs(A(x, z + r) - A(x, z - r)) < (g ? .7 : r * .7); }
    MUN.campo.push([n, x, z, ok ? 1 : 0]); if (!ok) continue; const y = A(x, z);
    if (g) { GE.push([n, x, y, z, ry]); caja(x, z, .5, .5, y, y + 1.6, 0, { ray: 0, piso: 0 }); } else if (n === 'fogon') fogon(O, x, z);
    else { const c = Math.cos(ry), s = Math.sin(ry), l = n === 'saco' ? .85 : 1, p = Math.atan2(A(x - s * l, z - c * l) - A(x + s * l, z + c * l), 2 * l); O.mod('t_' + n, x, y - (n === 'saco' ? 0 : .04), z, ry, 1, n === 'tienda' ? { col: [[0, 0, 1.5, 1.9, 0, 1.1]] } : { rx: p }); if (n === 'saco') caja(x, z, .7, 1.8, y, y + .25, ry, { ray: 0 }); } }
  if (GE.length) { DESFILE.gentio(GE); vecinoMira(); } const g = new T.Group(); O.cierra(g); MUN.g.add(g);
}
{ const n0 = hacerNav; let hecho = null; hacerNav = function (p) { const id = CAPS[JUEGO.cap] && CAPS[JUEGO.cap].id; if (CAMPO[id] && hecho !== MUN.g) { hecho = MUN.g; acampa(id); } return n0(p); }; }
