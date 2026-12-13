/* ===========================================================================
   v50 · eis_blindados_v50 · «EISENMARK» — blindados E-1…E-4 (Panzerwagen, Kampfwagen, Stahlpanzer,
   Belagerungspanzer), Panzerpark, dotaciones y conducción. API: EIS50.mod.blindados
   · Modelos cacheados por clase (plantillas VEH32 por tipo/detalle; instancias = clone con geometría compartida).
   · Ruedas motrices/directrices como mallas con giro; ruedas de apoyo fusionadas al casco; orugas con textura desplazable.
   · Registra VEH32.cls (eis1…eis4) y VEH32.eis32(id,side,variant) para usarlos fuera del nivel 11.
   · Conducción (E-1/E-2/E-3) con P.veh={kind:'eis'} reutilizando el esquema de vehUpd11 (joystick + FUEGO + USAR).
   Insignia: dragón de hierro geométrico sobre escudo hexagonal (sin aves).
   =========================================================================== */
(function () {
'use strict';
if (typeof T === 'undefined' || !window.EIS50 || typeof VEH32 === 'undefined' || typeof vhInst32 !== 'function' || typeof vhMount32 !== 'function') return;
const E = window.EIS50; if (E.mod.blindados) return;
const X0 = E.X, HY = Math.hypot, PI = Math.PI, $e = id => document.getElementById(id);
const C = { hg: 0x4f6272, hgD: 0x404a56, hgL: 0x5d7284, coal: 0x1c1e22, iron: 0x26292c, gar: 0x7a1a24, ocre: 0xc9a23a, ocreD: 0xb08a30, steel: 0x6a6a6a, steelL: 0x8a8a80, leather: 0x3a2414, wood: 0x2e2218 };

/* ------------------------------------------------------------------ fichas */
const FICHA = {
  E1: { id: 'E1', de: 'Panzerwagen E-1', es: 'Blindado ligero de ruedas', rol: 'Reconocimiento y enlace', crew: 3, peso: '4,8 t', motor: '60 PS', vel: '40 km/h camino · 25 campo', blind: '8 mm frente · 5 mm resto', arma: '1 Ew-MG12 en torreta', anio: 1917, nota: 'Rápido y liviano: explora, no aguanta fuego pesado.' },
  E2: { id: 'E2', de: 'Kampfwagen E-2', es: 'Carro ligero de apoyo', rol: 'Acompaña a la infantería', crew: 3, peso: '8,5 t', motor: '100 PS', vel: '17 km/h camino · 13 campo', blind: '14 mm frente · 8 mm resto', arma: 'Cañón 37 mm (opcional) + 2 MG', anio: 1918, nota: 'Rompe nidos de ametralladora. Versión solo-MG disponible.' },
  E3: { id: 'E3', de: 'Stahlpanzer E-3', es: 'Carro medio', rol: 'Sostiene el frente', crew: 4, peso: '21 t', motor: '180 PS', vel: '12 km/h camino · 10 campo', blind: '22 mm frente · 14 mm resto', arma: 'Cañón 75 mm + 3 MG (barbetas)', anio: 1919, nota: 'Torre con cañón largo, sponsons laterales remachados.' },
  E4: { id: 'E4', de: 'Belagerungspanzer E-4', es: 'Carro de asedio experimental', rol: 'Reventar líneas fortificadas', crew: 5, peso: '46 t', motor: '2 x 170 PS', vel: '7 km/h camino · 5 campo', blind: '35 mm frente · 25 mm resto', arma: 'Mortero 150 mm + 4 MG', anio: 1921, nota: 'Casco bajo y ancho, 4 orugas. Solo 3 unidades.' }
};
const CLS = {
  E1: { speed: 7, road: 11, acc: 2, brake: 4, turn: .6, steer: .6, wheeled: true, armor: 'light', detect: 160, attack: 130, standoff: 26, tactics: 'recon', retreat: .6, smoke: 1, cover: 16 },
  E2: { speed: 3.6, road: 4.6, acc: .9, brake: 2.2, turn: .6, wheeled: false, armor: 'medium', detect: 140, attack: 150, standoff: 32, tactics: 'assault', retreat: .3, smoke: 2, cover: 14 },
  E3: { speed: 2.8, road: 3.4, acc: .6, brake: 1.7, turn: .38, wheeled: false, armor: 'heavy', detect: 150, attack: 190, standoff: 46, tactics: 'assault', retreat: .25, smoke: 2, cover: 14 },
  E4: { speed: 1.5, road: 1.9, acc: .25, brake: 1, turn: .2, wheeled: false, armor: 'heavy', detect: 130, attack: 300, standoff: 90, tactics: 'assault', retreat: .1, smoke: 2, cover: 18 }
};

/* ------------------------------------------------------------------ utilidades de modelado */
function riv(q, x0, y0, z0, x1, y1, z1, n, col) { const D = vhDet32(); n = Math.max(2, Math.round(n * (D > 1 ? .6 : D ? .45 : .3))); for (let i = 0; i < n; i++) { const t = i / (n - 1); pBox(q, .045, .045, .045, col, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, 0, 0, 0, .02); } }
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', E: 'adefg', '-': 'g' };
const SP = { a: [0, .5, 1], d: [0, -.5, 1], g: [0, 0, 1], b: [.5, .25, 0], c: [.5, -.25, 0], f: [-.5, .25, 0], e: [-.5, -.25, 0] };
const VR = { 'x+': [0, 0, -1], 'x-': [0, 0, 1], 'z+': [1, 0, 0], 'z-': [-1, 0, 0] };
function num(q, txt, face, cx, cy, cz, h, col) { /* números de torreta en 7 segmentos (sin texturas) */
  const w = h * .5, t = h * .15, adv = w + h * .3, tot = (txt.length - 1) * adv, d = VR[face], xf = face[0] === 'x';
  for (let i = 0; i < txt.length; i++) for (const c of SEG[txt[i]] || '') {
    const s = SP[c], u = -tot / 2 + i * adv + s[0] * w, v = s[1] * h, hz = s[2];
    const x = cx + d[0] * u, y = cy + v, z = cz + d[2] * u;
    if (xf) pBox(q, .025, hz ? t : h / 2, hz ? w : t, col, x, y, z, 0, 0, 0, 0); else pBox(q, hz ? w : t, hz ? t : h / 2, .025, col, x, y, z, 0, 0, 0, 0);
  }
}
/* dragón de hierro: triángulos rectos, cabeza hacia +u */
const DRG = [[[-.45, .05], [-.1, .45], [.35, .3]], [[-.45, .05], [.35, .3], [.3, -.1]], [[.35, .3], [.75, .05], [.3, -.1]], [[-.45, .05], [.3, -.1], [0, -.4]], [[-.45, .05], [0, -.4], [-.45, -.35]],
  [[-.1, .45], [-.2, .82], [.08, .4]], [[-.32, .3], [-.55, .68], [-.2, .26]], [[-.45, .1], [-.82, .34], [-.45, -.08]], [[-.4, -.38], [-.88, -.62], [-.5, -.12]], [[-.88, -.62], [-.2, -.9], [-.4, -.38]]];
const DGEO = {};
function dragonGeo(mir) {
  const k = mir ? 1 : 0; if (DGEO[k]) return DGEO[k]; const pos = [], nor = [], uv = [];
  for (const t of DRG) { let p = t.map(a => [mir ? -a[0] : a[0], a[1]]); const ar = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]); if (ar < 0) p = [p[0], p[2], p[1]]; for (const a of p) { pos.push(a[0], a[1], 0); nor.push(0, 0, 1); uv.push(0, 0); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return DGEO[k] = g;
}
const FACE = { 'x+': { n: [1, 0, 0], ry: PI / 2, rz: -PI / 2, m: 1 }, 'x-': { n: [-1, 0, 0], ry: -PI / 2, rz: PI / 2, m: 0 }, 'z+': { n: [0, 0, 1], ry: 0, rx: PI / 2, m: 0 }, 'z-': { n: [0, 0, -1], ry: PI, rx: -PI / 2, m: 0 } };
function insig(q, face, x, y, z, s) {
  const F = FACE[face], n = F.n, pl = (r, col, off) => pa(q, gCyl(1, 1, .03, 6), col, x + n[0] * off, y, z + n[2] * off, F.rx || 0, 0, F.rz || 0, r, 1, r, 0);
  pl(s * 1.08, C.ocreD, 0); pl(s * .94, C.coal, .02);
  pa(q, dragonGeo(F.m), C.ocre, x + n[0] * .052, y, z + n[2] * .052, 0, F.ry, 0, s * .86, s * .86, s * .86, 0);
}
function lid(par, name, x, y, z, r, col) { const gr = new T.Group(); gr.name = name; gr.position.set(x, y, z); const q = PB(); pCyl(q, r, r, .05, col, 0, 0, r, 0, 0, 0, 10); pBox(q, .14, .05, .05, C.iron, 0, .06, r * 1.4); pbMesh(q, gr, VCV); par.add(gr); return gr; }
function hat(par, name, x, y, z) { const o = new T.Object3D(); o.name = name; o.position.set(x, y, z); par.add(o); return o; }
function mgModel(par, x, y, z, base, s) { /* ametralladora de barbeta: bola + camisa de agua */ const S = vhMount32(par, s, x, y, z); S.y.rotation.y = base; const q = PB(); pa(q, gSph(.17, 8, 6), C.hgD, 0, 0, 0); pCyl(q, .05, .05, .62, C.iron, 0, 0, .34, 1.5708, 0, 0, 6); pCyl(q, .02, .02, .24, C.coal, 0, 0, .75, 1.5708, 0, 0, 5); pbMesh(q, S.p); S.m.position.set(0, 0, .88); return S; }
const WG = {};
function wheelGeo(kind, r, w) {
  const k = kind + r + '|' + w + vhDet32(); if (WG[k]) return WG[k]; const q = PB(), D = vhDet32();
  if (kind === 'disc') { pa(q, gTor(r - .08, .08, 6, D ? 16 : 12), C.coal, 0, 0, 0, 0, 1.5708, 0, 1, 1, w / .16); pCyl(q, r - .1, r - .1, w * .7, 0x3c4048, 0, 0, 0, 0, 0, 1.5708, D ? 16 : 10); pCyl(q, r * .3, r * .34, w * 1.05, C.iron, 0, 0, 0, 0, 0, 1.5708, 10); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; pBox(q, w * 1.1, .05, .05, C.steelL, 0, Math.cos(a) * r * .22, Math.sin(a) * r * .22); } }
  else if (kind === 'road') { pCyl(q, r, r, w, C.coal, 0, 0, 0, 0, 0, 1.5708, D ? 14 : 10); pCyl(q, r * .7, r * .7, w * 1.06, 0x3c4048, 0, 0, 0, 0, 0, 1.5708, 10); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.2832; pBox(q, w * 1.15, .05, .05, C.iron, 0, Math.cos(a) * r * .4, Math.sin(a) * r * .4); } }
  else { pCyl(q, r, r, w * .8, C.iron, 0, 0, 0, 0, 0, 1.5708, 14); pCyl(q, r * .6, r * .6, w, 0x3c4048, 0, 0, 0, 0, 0, 1.5708, 10); const n = D ? 12 : 8; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; pBox(q, w * .8, .12, .14, C.coal, 0, Math.cos(a) * r, Math.sin(a) * r, a, 0, 0); } for (let i = 0; i < 4; i++) { const a = i / 4 * 6.2832 + .4; pBox(q, w * 1.1, .06, .06, C.steelL, 0, Math.cos(a) * r * .35, Math.sin(a) * r * .35); } }
  return WG[k] = pbGeo(q);
}
function roadW(q, xs, y, zs, r, w) { /* ruedas de apoyo fusionadas en el casco (sin llamadas extra) */ for (const x of xs) for (const z of zs) { pCyl(q, r, r, w, C.coal, x, y, z, 0, 0, 1.5708, 8); pCyl(q, r * .66, r * .66, w * 1.06, 0x3c4048, x, y, z, 0, 0, 1.5708, 6); } }
function bigW(g, xs, ys, zs, r, w) { const geo = wheelGeo('big', r, w); xs.forEach((x, i) => vhWheel32(g, geo, x, ys[i % ys.length], zs[i], r, null)); }
const TRK = { E2: [[.1, -1.7], [.1, 1.45], [.55, 2.15], [1.2, 2.4], [1.38, 2.05], [1.38, -1.3], [.95, -2], [.4, -2.05], [.1, -1.7]],
  E3: [[.1, -2.9], [.1, 2.3], [.75, 3.15], [1.75, 3.35], [2, 2.9], [2, -2], [1.3, -3.05], [.5, -3.15], [.1, -2.9]],
  E4: [[.1, -3.7], [.1, 3.2], [.8, 4], [1.65, 4.1], [1.85, 3.7], [1.85, -3], [1.2, -3.8], [.5, -3.9], [.1, -3.7]] };
function tracks(g, xs, w, pts) { for (const x of xs) { const m = vhTrackRun32(g, x, w, pts, 'trk'); m.userData.s = Math.sign(x); } }

/* ------------------------------------------------------------------ plantillas */
function tplE1() {
  const A = C.hg, A2 = C.hgD, DK = C.coal, IR = C.iron, g = new T.Group(), q = PB();
  for (const s of [-1, 1]) { pBox(q, .14, .22, 5.2, IR, s * .58, .72, .05); pBox(q, .4, .05, 1.1, A2, s * 1.02, 1.14, 1.75); pBox(q, .4, .05, .5, A2, s * 1.02, 1.04, 2.5, .5); pBox(q, .4, .05, 1.1, A2, s * 1.02, 1.14, -1.5); pBox(q, .4, .05, .5, A2, s * 1.02, 1.04, -2.15, -.5); pBox(q, .28, .05, 2.3, IR, s * 1.1, .8, .12); }
  pCyl(q, .06, .06, 2.1, IR, 0, .52, 1.75, 0, 0, 1.5708, 6); pCyl(q, .06, .06, 2.1, IR, 0, .52, -1.5, 0, 0, 1.5708, 6); pBox(q, 1.3, .2, .2, IR, 0, .6, 2.95);
  /* capó a dos aguas, radiador, faros */
  pBox(q, 1.3, .7, 1.65, A, 0, 1.3, 1.82); for (const s of [-1, 1]) pBox(q, .7, .06, 1.65, A2, s * .32, 1.66, 1.82, 0, 0, -s * .25); pBox(q, 1.25, .75, .08, A, 0, 1.28, 2.68);
  for (let i = 0; i < 5; i++) pBox(q, 1, .04, .04, DK, 0, 1.05 + i * .12, 2.73);
  for (const s of [-1, 1]) { pCyl(q, .13, .1, .22, C.steelL, s * .5, 1.5, 2.7, 1.5708, 0, 0, 8); pCyl(q, .09, .09, .02, 0xfff0c0, s * .5, 1.5, 2.82, 1.5708, 0, 0, 8); }
  /* cabina remachada, visor del conductor, aspilleras */
  pBox(q, 1.76, 1.2, 3, A, 0, 1.55, -.55); pBox(q, 1.76, .9, .1, A, 0, 1.7, .98, -.35); pBox(q, .34, .07, .04, DK, -.4, 1.95, 1.02); pBox(q, .34, .07, .04, DK, .4, 1.95, 1.02);
  for (const s of [-1, 1]) { pBox(q, .04, .12, .45, DK, s * .9, 1.9, .3); pBox(q, .04, .12, .45, DK, s * .9, 1.9, -.9); pBox(q, .03, .08, 3, C.gar, s * .89, 1.42, -.55); }
  pBox(q, 1.7, .08, 2.1, A2, 0, 2.17, -.6); pBox(q, 1.76, .5, .12, A, 0, 1.2, -2.1); pBox(q, .9, .8, .04, A2, 0, 1.5, -2.14);
  pCyl(q, .4, .4, .16, DK, 0, 1.55, -2.26, 1.5708, 0, 0, 12); pCyl(q, .2, .2, .18, C.steel, 0, 1.55, -2.26, 1.5708, 0, 0, 8);
  pCyl(q, .05, .05, 1.8, IR, .78, .98, -.4, 1.5708, 0, 0, 6); pCyl(q, .1, .1, .5, IR, .78, .98, -1.5, 1.5708, 0, 0, 8);
  pBox(q, .05, .05, 1.1, C.wood, -.92, 1.15, -.3); pBox(q, .04, .22, .3, C.steel, -.92, 1.15, .4); pa(q, gTor(.18, .035, 4, 10), C.leather, .92, 1.1, -.6, 0, 1.5708, 0);
  pCyl(q, .012, .012, 1.5, IR, -.7, 2.95, -1.7, 0, 0, .1, 4);
  riv(q, -.89, 1.15, 1, -.89, 1.15, -2, 14, C.iron); riv(q, .89, 1.15, 1, .89, 1.15, -2, 14, C.iron); riv(q, -.89, 2.05, .8, -.89, 2.05, -2, 12, C.iron); riv(q, .89, 2.05, .8, .89, 2.05, -2, 12, C.iron);
  insig(q, 'x-', -.885, 1.62, -.55, .3); insig(q, 'x+', .885, 1.62, -.55, .3);
  pbMesh(q, g, VCV);
  const M = vhMount32(g, '0', 0, 2.15, -.55), tq = PB();
  pa(tq, gCyl(.56, .56, .62, 8), A, 0, .31, 0, 0, .3927); pa(tq, gCyl(.34, .56, .14, 8), A2, 0, .69, 0, 0, .3927); pCyl(tq, .17, .2, .16, A2, -.16, .82, -.14, 0, 0, 0, 10);
  pBox(tq, .07, .2, .07, DK, .2, .88, -.05); pBox(tq, .07, .2, .07, DK, .3, .88, .02); pBox(tq, .26, .06, .04, DK, 0, .4, .53); pBox(tq, .34, .28, .14, A2, 0, .4, .56);
  pBox(tq, .04, .06, .26, DK, .52, .4, .1); pBox(tq, .04, .06, .26, DK, -.52, .4, .1);
  insig(tq, 'x+', .52, .34, 0, .17); insig(tq, 'x-', -.52, .34, 0, .17); num(tq, '07', 'z-', 0, .33, -.53, .24, C.ocre);
  pbMesh(tq, M.y); lid(M.y, 'lid0', -.16, .9, -.32, .18, A2); hat(M.y, 'hat0', -.16, .92, -.14);
  M.p.position.set(0, .4, .62); const gq = PB(); pCyl(gq, .075, .075, .62, IR, 0, 0, .3, 1.5708, 0, 0, 10); pCyl(gq, .026, .03, .55, DK, 0, 0, .9, 1.5708, 0, 0, 6); pBox(gq, .16, .2, .28, A2, 0, 0, -.1); pbMesh(gq, M.p); M.m.position.set(0, 0, 1.25);
  lid(g, 'lid1', -.45, 2.2, .12, .2, A2); hat(g, 'hat1', -.45, 2.22, .32);
  const dg = wheelGeo('disc', .5, .32); for (const s of [-1, 1]) { vhWheel32(g, dg, s * 1.02, .5, 1.75, .5, null, true); vhWheel32(g, dg, s * 1.02, .5, -1.5, .5, null); }
  return { g, spec: { type: 'car', name: 'el Panzerwagen E-1', hp: 700, armB: .14, armX: .9, vmax: 7, turn: .6, acc: 2, wb: 3.3, hw: 1.1, hd: 2.95, h: 2.95, cz: .05, zf: 3, zb: -2.7, crewHp: 300, mounts: [{ n: '0', kind: 'mg', rng: 140, yr: 2.2, arc: 9, cd: 1.2, dmg: 8 }] } };
}
function tplE2(arg) {
  const mgOnly = arg === 'mg', A = C.hg, A2 = C.hgD, DK = C.coal, IR = C.iron, g = new T.Group(), q = PB();
  pBox(q, 1.5, .55, 3.9, DK, 0, .75, .05); pBox(q, 1.5, .55, 3, A, 0, 1.28, -.35); pBox(q, 1.5, .12, 1.5, A, 0, 2.44 - 1, 1.7, .55); pBox(q, 1.5, .12, .9, A2, 0, .95, 2.15, -.7);
  pBox(q, .5, .34, .4, A2, -.42, 1.65, 1.1); pBox(q, .36, .05, .03, DK, -.42, 1.7, 1.32); pBox(q, 1.5, .25, 1.2, A2, 0, 1.45, -1.45);
  for (let i = 0; i < 6; i++) pBox(q, 1.1, .02, .06, DK, 0, 1.59, -1 - i * .15);
  pCyl(q, .07, .07, 1, IR, -.5, 1.55, -2.2, 1.5708, 0, 0, 6); pCyl(q, .12, .12, .45, IR, -.5, 1.55, -2.5, 1.5708, 0, 0, 8); pBox(q, 1.2, .08, .12, IR, 0, .75, -2.55); for (const s of [-1, 1]) pBox(q, .05, .05, .6, IR, s * .5, .75, -2.3);
  for (const s of [-1, 1]) { pBox(q, .05, .18, 4.2, IR, s * 1.28, 1.1, -.1); pBox(q, .06, .06, 1.1, C.wood, s * 1, 1.4, -.3); pBox(q, .2, .12, .5, C.steel, s * 1, 1.4, .4); }
  riv(q, -.74, 1.2, 1.1, -.74, 1.2, -1.8, 10, IR); riv(q, .74, 1.2, 1.1, .74, 1.2, -1.8, 10, IR);
  for (const s of [-1, 1]) { pBox(q, .03, .07, 3, C.gar, s * .76, 1.45, -.35); }
  pBox(q, 1.2, .3, .08, C.gar, 0, 1.05, -2.12);
  insig(q, 'z-', 0, 1.35, -1.96, .26);
  roadW(q, [-1.02, 1.02], .34, [-1.2, -.4, .4, 1.2], .24, .3);
  pbMesh(q, g, VCV); tracks(g, [-1.02, 1.02], .42, TRK.E2); bigW(g, [-1.02, 1.02, -1.02, 1.02], [.75, .75, .78, .78], [-1.6, -1.6, 1.85, 1.85], .42, .3);
  const M = vhMount32(g, '0', 0, 1.55, -.2), tq = PB();
  pa(tq, gCyl(.52, .52, .62, 8), A, 0, .31, 0, 0, .3927); pa(tq, gCyl(.3, .52, .12, 8), A2, 0, .68, 0, 0, .3927); pCyl(tq, .2, .22, .2, A2, .15, .82, -.1, 0, 0, 0, 10);
  pBox(tq, .06, .18, .06, DK, -.2, .84, .05); pBox(tq, .06, .18, .06, DK, -.3, .84, .0); pBox(tq, .7, .4, .35, A2, 0, .32, -.65); pBox(tq, .3, .26, .14, A2, 0, .38, .52);
  insig(tq, 'x+', .48, .38, 0, .16); insig(tq, 'x-', -.48, .38, 0, .16); num(tq, '112', 'x+', .49, .17, -.05, .2, C.ocre); num(tq, '112', 'x-', -.49, .17, -.05, .2, C.ocre);
  pbMesh(tq, M.y); lid(M.y, 'lid0', .15, .92, -.3, .17, A2); hat(M.y, 'hat0', .15, .94, -.1);
  M.p.position.set(0, .38, .55); const gq = PB();
  if (mgOnly) { for (const s of [-1, 1]) { pCyl(gq, .06, .06, .6, IR, s * .12, 0, .35, 1.5708, 0, 0, 8); pCyl(gq, .022, .022, .4, DK, s * .12, 0, .8, 1.5708, 0, 0, 6); } }
  else { pCyl(gq, .08, .09, 1.7, IR, 0, 0, .8, 1.5708, 0, 0, 10); pCyl(gq, .11, .11, .22, DK, 0, 0, 1.65, 1.5708, 0, 0, 8); pCyl(gq, .03, .03, .5, DK, .2, .0, .3, 1.5708, 0, 0, 6); }
  pbMesh(gq, M.p); M.m.position.set(0, 0, mgOnly ? 1.05 : 1.75);
  mgModel(g, .45, 1.46, 1.9, 0, '1'); lid(g, 'lid1', -.42, 1.84, .95, .16, A2); hat(g, 'hat1', -.42, 1.86, 1.1);
  return { g, spec: { type: 'tank', name: 'el Kampfwagen E-2', hp: 1300, armB: .04, armX: .5, vmax: 3.6, turn: .6, acc: .9, hw: 1.3, hd: 2.5, h: 2.5, cz: .05, zf: 2.6, zb: -2.2, crewHp: 300,
    mounts: [{ n: '0', kind: mgOnly ? 'mg' : 'gun', cal: .8, rng: mgOnly ? 130 : 170, yr: 1.2, arc: 9, cd: mgOnly ? 1.4 : 5.5, dmg: mgOnly ? 8 : 70, r: 4.2, vs: 'both' }, { n: '1', kind: 'mg', rng: 110, yr: 1.6, arc: .5, cd: 1.5, dmg: 7 }] } };
}
function tplE3() {
  const A = C.hg, A2 = C.hgD, DK = C.coal, IR = C.iron, g = new T.Group(), q = PB();
  pBox(q, 2, .9, 6, DK, 0, 1, -.1); pBox(q, 2.1, .8, 5, A, 0, 1.9, -.3); pBox(q, 2.1, .12, 1.5, A, 0, 2.0, 2.85, .55); pBox(q, 2.1, .12, 1, A2, 0, 1.25, 3.2, -.8);
  pBox(q, 1.2, .7, 1.2, A2, -.45, 2.65, 1.5); pBox(q, .8, .06, .04, DK, -.45, 2.75, 2.12); pBox(q, 2.1, .1, 2, A2, 0, 2.35, -1.8);
  for (let i = 0; i < 8; i++) pBox(q, 1.5, .03, .08, DK, 0, 2.42, -1 - i * .22);
  for (const s of [-1, 1]) {
    pBox(q, .9, .8, 1.9, A, s * 1.5, 2.55, -.2); pCyl(q, .34, .34, .5, A2, s * 1.95, 2.5, -.2, 0, 0, 1.5708, 10); pCyl(q, .3, .3, .42, IR, s * 1.0, 2.0, -3, 0, 0, 1.5708, 10);
    pBox(q, .22, .22, 5, C.wood, s * 1.36, 2.22, -.3); pCyl(q, .14, .14, .2, C.steelL, s * .6, 1.9, 3.02, 1.5708, 0, 0, 8); pBox(q, .05, .05, .5, IR, s * 1.0, 1.1, 3.25);
    riv(q, s * 1.06, 2.15, 2.1, s * 1.06, 2.15, -2.7, 14, IR); riv(q, s * 1.06, 1.7, 2.1, s * 1.06, 1.7, -2.7, 14, IR); pBox(q, .03, .08, 5, C.gar, s * 1.07, 1.9, -.3);
  }
  riv(q, -.9, 2.4, 3.3, .9, 2.4, 3.3, 8, IR); riv(q, -1, 2.45, -2.75, 1, 2.45, -2.75, 8, IR); pBox(q, 1.2, .4, .5, IR, .3, 2.55, -3);
  pCyl(q, .12, .12, 1.3, IR, -.8, 2.7, -2.7, 0, 0, 0, 8); pCyl(q, .2, .2, .55, IR, -.8, 3.35, -2.7, 0, 0, 0, 8);
  for (const s of [-1, 1]) { insig(q, s > 0 ? 'x+' : 'x-', s * 1.96, 2.55, -.75, .25); num(q, '301', s > 0 ? 'x+' : 'x-', s * 1.97, 2.2, -.2, .2, C.ocre); }
  roadW(q, [-1.35, 1.35], .4, [-2.1, -1.05, 0, 1.05, 2.1], .3, .4);
  pbMesh(q, g, VCV); tracks(g, [-1.35, 1.35], .55, TRK.E3); bigW(g, [-1.35, 1.35, -1.35, 1.35], [.85, .85, .9, .9], [-2.7, -2.7, 2.75, 2.75], .5, .4);
  const M = vhMount32(g, '0', 0, 2.4, .2), tq = PB();
  pa(tq, gCyl(.8, .8, .85, 8), A, 0, .43, 0, 0, .3927); pa(tq, gCyl(.55, .8, .2, 8), A2, 0, .95, 0, 0, .3927); pBox(tq, 1.2, .6, .7, A2, 0, .4, -1.05); pCyl(tq, .3, .34, .28, A2, -.3, 1.15, -.2, 0, 0, 0, 10);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; pBox(tq, .09, .07, .03, DK, -.3 + Math.sin(a) * .33, 1.17, -.2 + Math.cos(a) * .33, 0, a, 0); }
  for (const s of [-1, 1]) pBox(tq, .08, .3, .08, DK, s * .4 + .3, 1.15, .3); pBox(tq, .6, .45, .3, A2, 0, .5, .8); riv(tq, -.65, .85, .74, .65, .85, .74, 8, IR);
  insig(tq, 'x+', .74, .62, .05, .24); insig(tq, 'x-', -.74, .62, .05, .24); num(tq, '301', 'x+', .75, .22, .05, .24, C.ocre); num(tq, '301', 'x-', -.75, .22, .05, .24, C.ocre);
  pbMesh(tq, M.y); lid(M.y, 'lid0', -.3, 1.3, -.45, .22, A2); hat(M.y, 'hat0', -.3, 1.32, -.2);
  M.p.position.set(0, .5, .95); const gq = PB(); pCyl(gq, .16, .16, .8, IR, 0, 0, .3, 1.5708, 0, 0, 10); pCyl(gq, .085, .1, 3.3, IR, 0, 0, 2.2, 1.5708, 0, 0, 10); pCyl(gq, .14, .14, .5, A2, 0, 0, 1.4, 1.5708, 0, 0, 10);
  pCyl(gq, .15, .15, .3, DK, 0, 0, 3.8, 1.5708, 0, 0, 10); for (const s of [-1, 1]) pCyl(gq, .04, .04, 1, IR, 0, s * .2, 1, 1.5708, 0, 0, 6); pbMesh(gq, M.p); M.m.position.set(0, 0, 4);
  mgModel(g, 2.1, 2.5, -.2, 1.5708, '1'); mgModel(g, -2.1, 2.5, -.2, -1.5708, '2'); mgModel(g, .6, 1.9, 3.08, 0, '3');
  lid(g, 'lid1', -.45, 3.0, 1.15, .2, A2); hat(g, 'hat1', -.45, 3.02, 1.35);
  return { g, spec: { type: 'tank', name: 'el Stahlpanzer E-3', hp: 2300, armB: .02, armX: .34, vmax: 2.8, turn: .38, acc: .6, hw: 1.95, hd: 3.4, h: 3.5, cz: .1, zf: 3.5, zb: -3.2, crewHp: 400,
    mounts: [{ n: '0', kind: 'gun', cal: 1.1, rng: 200, yr: .9, arc: 9, cd: 6.5, dmg: 90, r: 5, vs: 'both' }, { n: '1', kind: 'mg', rng: 110, yr: 1.5, arc: 1.1, base: 1.5708, cd: 1.6, dmg: 7 }, { n: '2', kind: 'mg', rng: 110, yr: 1.5, arc: 1.1, base: -1.5708, cd: 1.6, dmg: 7 }, { n: '3', kind: 'mg', rng: 110, yr: 1.5, arc: .6, cd: 1.6, dmg: 7 }] } };
}
function tplE4() {
  const A = C.hg, A2 = C.hgD, DK = C.coal, IR = C.iron, g = new T.Group(), q = PB();
  pBox(q, 1.3, 1, 7.6, DK, 0, .95, .1); pBox(q, 4.3, .95, 6.2, A, 0, 2.4, -.2); pBox(q, 4.3, .14, 1.5, A, 0, 2.44, 3.5, .63); pBox(q, 4.3, .14, 1.1, A, 0, 2.45, -3.3, -.75); pBox(q, 4.1, .1, 5.9, A2, 0, 2.9, -.2);
  pCyl(q, 1.05, 1.15, .45, A2, 0, 3.15, -.6, 0, 0, 0, 12); pCyl(q, .45, .5, .5, A2, -1.2, 3.2, 1.5, 0, 0, 0, 10);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; pBox(q, .14, .05, .04, DK, -1.2 + Math.sin(a) * .5, 3.3, 1.5 + Math.cos(a) * .5, 0, a, 0); }
  pBox(q, .06, .3, .06, DK, -1.0, 3.6, 1.4); pBox(q, .06, .3, .06, DK, -1.35, 3.6, 1.7);
  for (const [x, z] of [[-1.55, 3.55], [1.55, 3.55]]) pCyl(q, .4, .45, .3, A2, x, 2.75, z, 0, 0, 0, 10);
  for (const s of [-1, 1]) { pCyl(q, .4, .45, .3, A2, s * 2.3, 2.45, .4, 0, 0, 1.5708, 10); pBox(q, .05, .95, 1, A2, s * 2.17, 2.35, -1.5); pBox(q, .06, .08, .2, C.steelL, s * 2.2, 2.35, -1.2); pBox(q, .03, .1, 5.8, C.gar, s * 2.16, 2.0, -.2); riv(q, s * 2.16, 2.8, 2.6, s * 2.16, 2.8, -2.9, 16, IR); riv(q, s * 2.16, 2.05, 2.6, s * 2.16, 2.05, -2.9, 16, IR);
    pCyl(q, .13, .15, 1.4, IR, s * .9, 3.4, -3.1, 0, 0, 0, 8); pCyl(q, .22, .22, .9, IR, s * .9, 2.5, -3.9, 1.5708, 0, 0, 8); }
  for (let i = 0; i < 6; i++) pBox(q, 2.2, .03, .08, DK, 0, 2.95, -1.6 - i * .2);
  for (let i = 0; i < 5; i++) pCyl(q, .11, .11, .55, C.steelL, -1.6 + i * .3, 3.2, -2.2, 0, 0, 0, 8);
  pCyl(q, .02, .02, 2.2, IR, 1.7, 4, -2.4, 0, 0, 0, 5); pBox(q, .03, .4, .9, C.gar, 1.7, 4.8, -2.9);
  for (const s of [-1, 1]) { const f = s > 0 ? 'x+' : 'x-'; insig(q, f, s * 2.16, 2.4, 1.3, .45); num(q, '404', f, s * 2.17, 2.4, -.5, .45, C.ocre); }
  roadW(q, [-1.75, -1, 1, 1.75], .38, [-2.4, -.8, .8, 2.4], .28, .4); roadW(q, [-1, 1], .8, [-3.1], .5, .4); roadW(q, [-1, 1], .85, [3.3], .5, .4);
  pbMesh(q, g, VCV); tracks(g, [-1.75, -1, 1, 1.75], .6, TRK.E4); bigW(g, [-1.75, 1.75, -1.75, 1.75], [.8, .8, .85, .85], [-3.1, -3.1, 3.3, 3.3], .5, .4);
  const M = vhMount32(g, '0', 0, 3.4, -.6), tq = PB();
  pCyl(tq, .85, .9, .28, A2, 0, .1, 0, 0, 0, 0, 12); pBox(tq, .8, .6, .7, IR, 0, .4, -.2); for (const s of [-1, 1]) pBox(tq, .15, .4, .9, A2, s * .6, .3, 0); pbMesh(tq, M.y);
  M.p.position.set(0, .4, 0); const gq = PB(); pCyl(gq, .3, .34, 2.4, IR, 0, 0, 1.2, 1.5708, 0, 0, 12); pCyl(gq, .36, .36, .2, A2, 0, 0, 2.2, 1.5708, 0, 0, 12); pCyl(gq, .38, .38, .2, DK, 0, 0, .5, 1.5708, 0, 0, 12); pCyl(gq, .1, .1, 1.2, C.steel, .35, 0, 1, 1.5708, 0, 0, 8); pbMesh(gq, M.p); M.m.position.set(0, 0, 2.5); M.p.rotation.x = -.9;
  mgModel(g, -1.55, 2.95, 3.55, 0, '1'); mgModel(g, 1.55, 2.95, 3.55, 0, '2'); mgModel(g, 2.55, 2.65, .4, 1.5708, '3'); mgModel(g, -2.55, 2.65, .4, -1.5708, '4');
  lid(g, 'lid0', -1.2, 3.45, 1.15, .22, A2); hat(g, 'hat0', -1.2, 3.47, 1.4); lid(g, 'lid1', 1.3, 2.97, -2.2, .2, A2); hat(g, 'hat1', 1.3, 2.99, -2);
  return { g, spec: { type: 'tank', name: 'el Belagerungspanzer E-4', hp: 4200, armB: .01, armX: .25, vmax: 1.5, turn: .2, acc: .25, hw: 2.25, hd: 4.3, h: 3.5, cz: .05, zf: 4.3, zb: -4, crewHp: 500,
    mounts: [{ n: '0', kind: 'mortar', cal: 1.6, rng: 320, yr: .5, arc: 9, cd: 9, dmg: 170, r: 9, vs: 'both' }, { n: '1', kind: 'mg', rng: 120, yr: 1.4, arc: .9, cd: 1.5, dmg: 7 }, { n: '2', kind: 'mg', rng: 120, yr: 1.4, arc: .9, cd: 1.5, dmg: 7 }, { n: '3', kind: 'mg', rng: 120, yr: 1.4, arc: 1.1, base: 1.5708, cd: 1.5, dmg: 7 }, { n: '4', kind: 'mg', rng: 120, yr: 1.4, arc: 1.1, base: -1.5708, cd: 1.5, dmg: 7 }] } };
}
/* decorado de números/insignia grandes del E-4 y E-3 en una pasada propia (usa la geometría de q ya fusionada arriba): se agregan como mallas pequeñas no; ver extras() */
/* v50.10 · el E-4 se veía chico junto al E-3: casco y torreta a escala 1,3 (mismos vértices); caja de impacto y alturas acordes */
const E4K = 1.3;
function tplE4big() { const r = tplE4(); r.g.scale.setScalar(E4K); const sp = r.spec; for (const k of ['hw', 'hd', 'h', 'zf', 'zb']) if (sp[k] !== undefined) sp[k] *= E4K; return r; }
const TPL = { E1: tplE1, E2: tplE2, E3: tplE3, E4: tplE4big };

/* ------------------------------------------------------------------ registro en VEH32 */
for (const id of ['E1', 'E2', 'E3', 'E4']) { VEH32.cls['eis' + id[1]] = CLS[id]; VEH32.clsOf['eis_' + id.toLowerCase()] = 'eis' + id[1]; }
function eis32(id, side, variant) {
  id = String(id).toUpperCase(); if (!TPL[id]) return null;
  const v = vhInst32('eis_' + id.toLowerCase(), vhSideEis(side), (arg, sd) => TPL[id](arg, sd), variant);
  v.eis = { id, lids: [], hats: [], crew: [], lidT: 0 };
  for (const n of ['lid0', 'lid1']) { const l = v.g.getObjectByName(n); if (l) v.eis.lids.push(l); }
  for (const n of ['hat0', 'hat1']) { const h = v.g.getObjectByName(n); if (h) v.eis.hats.push(h); }
  return v;
}
function vhSideEis(s) { return vhSide32(s === undefined ? 'volsk' : s); }
VEH32.eis32 = eis32; window.eis32 = eis32;

/* ------------------------------------------------------------------ animación (ruedas, orugas, tapas) */
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(0, 0, 0, 'YXZ'), _p = new T.Vector3(), _s = new T.Vector3(1, 1, 1), _w = new T.Vector3(), _w2 = new T.Vector3();
let _alT = -1;
function animAll(dt, full) {
  if (!(dt > 0)) return; const t0 = typeof time === 'number' ? time : 0; if (full && _alT === t0) return; if (full) _alT = t0;
  for (const v of VEH32.list) {
    const e = v.eis; if (!e || !v.on || !v.g.visible) continue;
    if (Math.abs(v.g.position.x - cam.position.x) + Math.abs(v.g.position.z - cam.position.z) > 150) continue;
    if (full) {
      const sp = v.v || 0, yr = v.yr || 0;
      for (let i = 0; i < v.wh.length; i++) { v.wh[i].rotation.x += sp * dt / v.whr[i]; if (v.steer.length === 0 && v.wh[i].parent !== v.g) { } }
      for (const s of v.steer) s.rotation.y = v.steerA || 0;
      for (const t of v.trk) if (t.material.map) t.material.map.offset.x -= (sp - (t.userData.s || 0) * yr * 1.2) * dt * .18;
      for (const m of v.mounts) { m.rec = Math.max(0, m.rec - dt * 2.5); if (m.p !== m.y) m.p.position.z = m.p0z - m.rec * .22 * m.cal; }
    }
    const want = e.lidOpen ? -1.45 : 0; for (const l of e.lids) l.rotation.x += (want - l.rotation.x) * Math.min(1, dt * 5);
  }
}
{ const _vu = vehUpd32; vehUpd32 = function (dt) { const r = _vu.apply(this, arguments); try { animAll(Math.min(dt || 0, .05), false); } catch (er) { } return r; }; VEH32.vehUpd32 = vehUpd32; }

/* ------------------------------------------------------------------ dotación (figuras de bajo coste) */
const CRG = {};
function crewGeo(pose) {
  if (CRG[pose]) return CRG[pose]; const q = PB(), coat = C.iron, pant = C.coal, sk = 0xc8986a, bt = 0x16120e, hs = pose === 'head';
  const yo = hs ? -1.42 : 0;
  if (!hs) { pBox(q, .44, .6, .28, coat, 0, 1.18, 0); pBox(q, .46, .07, .3, C.leather, 0, .9, 0); for (const s of [-1, 1]) { pBox(q, .16, .82, .17, pant, s * .12, .44, 0); pBox(q, .17, .32, .19, bt, s * .12, .16, 0); pBox(q, .15, .1, .26, bt, s * .12, .04, .04); } }
  else pBox(q, .44, .5, .28, coat, 0, 1.42 + yo - .12, 0);
  const arm = (s, up) => { if (up) { pBox(q, .12, .12, .34, coat, s * .3, 1.42 + yo, .12); pBox(q, .11, .34, .11, coat, s * .24, 1.62 + yo, .28, 0, 0, s * .25); pBox(q, .1, .1, .1, sk, s * .17, 1.8 + yo, .29); } else { pBox(q, .12, .56, .12, coat, s * .29, 1.15 + yo, 0); pBox(q, .1, .1, .1, sk, s * .29, .84 + yo, 0); } };
  if (!hs) { arm(1, false); arm(-1, pose === 'salute'); } else { arm(1, false); arm(-1, false); }
  pBox(q, .2, .24, .22, sk, 0, 1.6 + yo, 0); pa(q, gSph(.17, 8, 5, 0, 1.5708), C.leather, 0, 1.66 + yo, 0, 0, 0, 0, 1.05, .9, 1.1); pBox(q, .22, .06, .04, C.steel, 0, 1.64 + yo, .12); for (const s of [-1, 1]) pBox(q, .05, .07, .03, C.gar, s * .12, 1.4 + yo, .15);
  return CRG[pose] = pbGeo(q);
}
const CREW_N = { E1: 3, E2: 3, E3: 4, E4: 5 };
function addCrew(v) {
  const e = v.eis, n = CREW_N[e.id], S_ = v.spec; if (e.crew.length) return;
  for (let i = 0; i < n; i++) { const m = new T.Mesh(crewGeo('stand'), VCM); m.visible = false; scene.add(m); e.crew.push({ m, i, st: 'in', t: 0, delay: 0, sal: 0, done: false, lx: (i - (n - 1) / 2) * .95, lz: S_.zf + 1.7 }); }
}
function crewUpd(v, dt) {
  const e = v.eis; if (!e.crew.length) return; const g = v.g, px = P.g.position.x, pz = P.g.position.z, d = HY(px - g.position.x, pz - g.position.z), ry = g.rotation.y, sn = Math.sin(ry), cs = Math.cos(ry);
  const driven = S.drv && S.drv.v === v, wantOut = !driven && v.alive && d < 15, wantIn = driven || !v.alive || d > 40;
  let open = false;
  for (const c of e.crew) {
    const m = c.m, h = e.hats[c.i % Math.max(1, e.hats.length)];
    if (wantOut && c.st === 'in') { c.delay += dt; if (c.delay > c.i * .5) { c.st = 'out'; c.t = 0; } }
    if (wantIn && (c.st === 'stand' || c.st === 'salute')) { c.st = 'back'; c.t = 1; }
    if (wantIn && c.st === 'out') c.st = 'back';
    if (!wantOut) c.delay = 0;
    if (c.st === 'out') { c.t += dt / 1.4; if (c.t >= 1) { c.t = 1; c.st = 'stand'; c.sal = 0; } } else if (c.st === 'back') { c.t -= dt / 1.4; if (c.t <= 0) { c.t = 0; c.st = 'in'; } }
    const sx = g.position.x + c.lx * cs + c.lz * sn, sz = g.position.z - c.lx * sn + c.lz * cs;
    if (c.st === 'in') {
      const showHead = c.i === 0 && !driven && v.alive && h; m.visible = !!showHead; if (showHead) { h.getWorldPosition(_w); m.geometry = crewGeo('head'); m.position.copy(_w); m.rotation.y = ry; open = true; }
    } else if (c.st === 'out' || c.st === 'back') {
      open = true; h && h.getWorldPosition(_w); m.visible = true; const t = c.t;
      if (t < .3) { m.geometry = crewGeo('head'); m.position.set(_w.x, _w.y - .35 + t / .3 * .35, _w.z); } else { const k = (t - .3) / .7, ek = k * k * (3 - 2 * k); m.geometry = crewGeo('stand'); m.position.set(_w.x + (sx - _w.x) * ek, (_w.y - 1.42) * (1 - ek) + Math.sin(PI * k) * .3, _w.z + (sz - _w.z) * ek); }
      m.rotation.y = Math.atan2(sx - _w.x, sz - _w.z) + (c.st === 'back' ? PI : 0);
    } else {
      open = true; m.visible = true; m.position.set(sx, 0, sz); const a = Math.atan2(px - sx, pz - sz); let df = a - m.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); m.rotation.y += df * Math.min(1, dt * 4);
      if (c.st === 'stand' && !c.done && d < 22) { c.done = true; c.st = 'salute'; c.sal = 0; }
      if (c.st === 'salute') { c.sal += dt; m.geometry = crewGeo('salute'); if (c.sal > 3.5) { c.st = 'stand'; } } else m.geometry = crewGeo('stand');
      if (d > 35) c.done = false;
    }
    if (!v.g.visible) m.visible = false;
  }
  e.lidOpen = open || driven;
}

/* ------------------------------------------------------------------ fichas 3D (cartel) y blanco */
function cardMesh(F, x, z, ry) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const k = c.getContext('2d');
  k.fillStyle = '#1c1e22'; k.fillRect(0, 0, 512, 320); k.fillStyle = '#7a1a24'; k.fillRect(0, 0, 512, 62); k.strokeStyle = '#c9a23a'; k.lineWidth = 6; k.strokeRect(5, 5, 502, 310); k.textBaseline = 'middle';
  k.fillStyle = '#e8dcb0'; k.font = 'bold 36px Arial,sans-serif'; k.fillText(F.de, 20, 32); k.fillStyle = '#c9a23a'; k.font = 'bold 25px Arial,sans-serif'; k.fillText(F.es, 20, 88);
  k.fillStyle = '#d6dce2'; k.font = '21px Arial,sans-serif'; [F.rol, 'Tripulación ' + F.crew + ' · ' + F.peso + ' · ' + F.motor, F.vel, 'Blindaje ' + F.blind, F.arma].forEach((s, i) => k.fillText(s, 20, 130 + i * 31));
  k.fillStyle = '#8a8a80'; k.font = 'italic 19px Arial,sans-serif'; k.fillText(F.nota.slice(0, 52), 20, 296);
  const tex = new T.CanvasTexture(c), m = new T.Mesh(CARDG || (CARDG = new T.PlaneGeometry(2.4, 1.5)), new T.MeshBasicMaterial({ map: tex })); m.position.set(x, 1.7, z); m.rotation.y = ry; scene.add(m);
  const q = PB(); for (const s of [-1, 1]) pBox(q, .08, 1.0, .08, C.iron, 0, .5, s * 1.0); const p = pbMesh(q, null, VCV); p.position.set(x, .0, z); p.rotation.y = ry; p.position.x += Math.sin(ry) * -.05; scene.add(p);
  return [m, p];
}
let CARDG = null;
const BL = { g: null, down: false, x: 0, z: 0 };
function blanco(rx, rz) {
  if (BL.g && BL.g.parent) return BL; const x = X0 + (rx === undefined ? 160 : rx), z = rz === undefined ? -100 : rz;
  const q = PB(); pBox(q, 4.2, 1.3, 2.2, C.wood, 0, .75, 0); pBox(q, 2.2, .8, 1.5, 0x6a4a2a, 0, 1.7, -.1); pBox(q, 3.4, 1.8, .08, 0x8a7a5a, 0, 1.4, 1.2); pCyl(q, .7, .7, .06, C.gar, 0, 1.4, 1.26, 1.5708, 0, 0, 14); pCyl(q, .4, .4, .07, 0xd8d0b0, 0, 1.4, 1.27, 1.5708, 0, 0, 14);
  const g = new T.Group(); pbMesh(q, g, VCV); g.position.set(x, 0, z); g.rotation.y = PI; scene.add(g); BL.g = g; BL.x = x; BL.z = z; BL.down = false; return BL;
}
function blancoHit(x, z) { if (!BL.g || BL.down) return false; if (HY(x - BL.x, z - BL.z) > 5) return false; BL.down = true; BL.g.rotation.z = .5; BL.g.position.y = -.4; try { feed('★ Blanco destruido'); } catch (e) { } emit('hit', { x, z }); return true; }

/* ------------------------------------------------------------------ eventos propios */
const EV = {};
function on(evt, fn) { (EV[evt] = EV[evt] || []).push(fn); return fn; }
function emit(evt, d) { for (const f of EV[evt] || []) { try { f(d); } catch (e) { E.err.n++; E.err.last = 'blindados.' + evt + ': ' + e.message; } } try { E.emit('blind_' + evt, d); } catch (e) { } }

/* ------------------------------------------------------------------ estado, make, park */
const S = { list: [], cards: [], drv: null, near: null, parked: false, prShown: false, cd: 0, circ: null, autoCircuit: true, gateM: null, cullT: 0 };
const BAYS = { E1: -10, E2: -25, E3: -41, E4: -58 };
function removeV(v) { if (v.g.parent) v.g.parent.remove(v.g); v.on = false; if (v.ob) { const i = obstB.indexOf(v.ob); if (i >= 0) obstB.splice(i, 1); v.ob = null; } if (v.hit && typeof HIT9 !== 'undefined') { const i = HIT9.indexOf(v.hit); if (i >= 0) HIT9.splice(i, 1); v.hit = null; } const j = VEH32.list.indexOf(v); if (j >= 0) VEH32.list.splice(j, 1); }
function cleanup() {
  for (const h of S.list) { removeV(h.v); for (const c of h.v.eis.crew) if (c.m.parent) c.m.parent.remove(c.m); }
  for (const m of S.cards) if (m.parent) m.parent.remove(m); S.list = []; S.cards = []; S.parked = false; if (BL.g && BL.g.parent) BL.g.parent.remove(BL.g); BL.g = null;
}
function make(id, o) {
  o = o || {}; id = String(id).toUpperCase(); const v = eis32(id, o.side, o.variant); if (!v) return null;
  const ax = o.rel ? X0 + (o.x || 0) : (o.x || 0), az = o.z || 0;
  if (level === 11 && VEH32.X !== X0) VEH32.origin(X0);
  vehSpawn32(v, ax - VEH32.X, az, o.ry || 0); v.g.position.y = 0; vhObUpd32(v);
  if (o.crew !== false) addCrew(v);
  const H = { id, v, g: v.g, turret: v.mounts[0] && v.mounts[0].y, gun: v.mounts[0] && v.mounts[0].p, hatch: v.eis.lids, ficha: FICHA[id],
    board() { return board(H); }, exit() { return exit(); }, fire(x, z) { return fireShell(H, x, z); } };
  v.eisH = H; S.list.push(H); return H;
}
function park() {
  S.parks = (S.parks || 0) + 1;
  if ((level !== 11 && !(window.LAB50 && LAB50.on))) return null; cleanup(); const out = {};
  for (const id of ['E1', 'E2', 'E3', 'E4']) {
    const z = BAYS[id], H = make(id, { x: X0 + 171, z, ry: -PI / 2 }); out[id] = H;
    S.cards.push(...cardMesh(FICHA[id], X0 + 171, z + 4.6, -PI / 2));
  }
  blanco(); S.parked = true; S.cullT = 0;
  try { VEH32.noGoBox(171 - 10 - (VEH32.X - X0), -82, 171 + 10 - (VEH32.X - X0), -76, { tag: 'panzergraben' }); } catch (e) { }
  return out;
}
function find(id) { if (id && id.v) return id; id = String(id).toUpperCase(); return S.list.find(h => h.id === id) || null; }

/* ------------------------------------------------------------------ conducción */
const DRIVABLE = { E1: 1, E2: 1, E3: 1 };
const SEAT = { E1: 2.5, E2: 1.9, E3: 3.1 };
function pointIn(x, z) { for (const b of obstB) if (Math.abs(x - b.x) < b.hw && Math.abs(z - b.z) < b.hd) return true; return false; }
function canBoard() { return S.canBoard ? S.canBoard() : ((level === 11 || (window.LAB50 && LAB50.on)) && playing && !L9.cine && !P.veh && !P.mg && P.hp > 0); }
function board(h, o) {
  h = find(h); if (!h || !canBoard()) return false; if (!DRIVABLE[h.id]) { try { say('El ' + FICHA[h.id].de + ' es experimental: no se maneja.', 2.5); } catch (e) { } return false; }
  try { coverExit(); } catch (e) { } P.pr = false; P.veh = { kind: 'eis', id: h.id }; const v = h.v;
  if (v.ob) { const i = obstB.indexOf(v.ob); if (i >= 0) obstB.splice(i, 1); }
  S.drv = { h, v, cls: CLS[h.id], sp: 0, tcd: 0, cd: 0 }; v.v = 0; v.yr = 0; v.fire = false;
  try { tn18('sawtooth', 60, 90, 1.2, .06); } catch (e) { }
  const auto = o && o.circuit !== undefined ? o.circuit : S.autoCircuit && HY(v.g.position.x - X0 - 171, v.g.position.z + 34) < 45; if (auto) circuit(true);
  emit('board', { id: h.id }); return true;
}
function exit() {
  const D = S.drv; if (!D) { if (P.veh && P.veh.kind === 'eis') P.veh = null; return; } const v = D.v, g = v.g; P.veh = null; S.drv = null; v.v = 0; v.yr = 0;
  const hw = v.spec.hw + 1.4, sn = Math.sin(g.rotation.y), cs = Math.cos(g.rotation.y); let px = g.position.x + cs * hw, pz = g.position.z - sn * hw;
  for (const s of [1, -1]) { const x = g.position.x + cs * hw * s, z = g.position.z - sn * hw * s; if (!pointIn(x, z)) { px = x; pz = z; break; } }
  P.g.position.set(px, 0, pz); P.vy = 0; vhObUpd32(v); if (v.ob && obstB.indexOf(v.ob) < 0) obstB.push(v.ob);
  circuit(false); emit('exit', { id: D.h.id });
}
function drive(dt) {
  const D = S.drv; if (!D) return; const v = D.v, g = v.g, c = D.cls, id = D.h.id; if (!v.alive) { exit(); return; }
  const mx = S.inp ? S.inp[0] : (P.mvx || 0), mz = S.inp ? S.inp[1] : (P.mvz || 0), m = HY(mx, mz); let sp = 0, df = 0;
  const wh = c.wheeled; let yr = 0;
  if (m > .8) {
    const want = Math.atan2(mx, mz); df = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y));
    const rate = c.turn * (wh ? (.25 + Math.min(1, Math.abs(D.sp) / 2)) : 1); yr = Math.max(-rate, Math.min(rate, df / Math.max(dt, .001))); g.rotation.y += yr * dt;
    sp = Math.min(c.road, Math.min(6, m) / 6 * c.road * 1.2) * (Math.abs(df) < 1.2 ? 1 : (wh ? .5 : .15));
  }
  D.sp += Math.max(-c.brake * dt, Math.min(c.acc * dt, sp - D.sp)); v.v = D.sp; v.yr = yr; v.steerA = wh ? Math.max(-.5, Math.min(.5, df * .5)) : 0;
  const p = g.position, ox = p.x, oz = p.z, sn = Math.sin(g.rotation.y), cs = Math.cos(g.rotation.y), step = D.sp * dt; p.x += sn * step; p.z += cs * step;
  const R_ = v.spec.hw * .75, zs = [v.spec.hd * .6, 0, -v.spec.hd * .6];
  for (const k of zs) { const tp = new T.Vector3(p.x + sn * k, 0, p.z + cs * k), bx = tp.x, bz = tp.z; resolve(tp, R_, 0); p.x += tp.x - bx; p.z += tp.z - bz; }
  if (step > .002 && HY(p.x - ox, p.z - oz) < step * .4) D.sp *= .4;
  P.g.position.set(p.x, SEAT[id], p.z); P.vy = 0; P.mvx = P.mvz = 0;
  /* torreta sigue la mira */
  const m0 = v.mounts[0]; if (m0) { cam.getWorldDirection(dv_); const want = Math.atan2(dv_.x, dv_.z) - g.rotation.y; let d = Math.atan2(Math.sin(want - m0.y.rotation.y), Math.cos(want - m0.y.rotation.y)); m0.y.rotation.y += Math.max(-1.3 * dt, Math.min(1.3 * dt, d)); if (m0.kind !== 'mortar') m0.p.rotation.x = -Math.max(-.1, Math.min(.35, -dv_.y * 0.8)) * 0 + Math.min(.15, Math.max(-.3, dv_.y * -.6)); }
  D.cd = Math.max(0, D.cd - dt); D.eT = (D.eT || 0) - dt; if (D.eT <= 0) { D.eT = .4; try { tn18('sawtooth', 50 + Math.abs(D.sp) * 8, 50 + Math.abs(D.sp) * 8, .45, .03); } catch (e) { } }
  if (Math.abs(D.sp) > .5 && R() < dt * 6) smoke(p.x - sn * v.spec.hd * .9, 2.2, p.z - cs * v.spec.hd * .9, 1.2, 1.5, 0x2a2a2a, 1, .4);
  try { $e('ammo').textContent = FICHA[id].de.toUpperCase() + ' · ' + (id === 'E1' ? 'MG LISTA' : D.cd > 0 ? 'CARGANDO…' : 'CAÑÓN LISTO') + ' · USAR para bajar'; $e('pr').textContent = '[USAR] Bajar del ' + FICHA[id].de.split(' ').pop(); } catch (e) { }
  circUpd(dt);
}
const dv_ = new T.Vector3();
function fireShell(h, tx, tz) {
  h = find(h); if (!h) return false; const v = h.v, g = v.g, m = v.mounts[0], D = S.drv && S.drv.h === h ? S.drv : null; if (!m) return false;
  if (D && D.cd > 0) return false;
  if (tx === undefined) { cam.getWorldDirection(dv_); let t = 8; for (; t < 220; t += 2) if (cam.position.y + dv_.y * t < .2) break; tx = cam.position.x + dv_.x * t; tz = cam.position.z + dv_.z * t; }
  const mg = m.kind === 'mg'; if (D) D.cd = mg ? .12 : (h.id === 'E3' ? 3.2 : 2.2);
  m.y.rotation.y = Math.atan2(tx - g.position.x, tz - g.position.z) - g.rotation.y; g.updateMatrixWorld(true); m.m.getWorldPosition(_w2);
  try { burst(_w2.x, _w2.y, _w2.z, 0xffcc66, mg ? 3 : 10, .25, 8); if (!mg) smoke(_w2.x, _w2.y, _w2.z, 1.6, 2, 0xb8b4ac, 1, .5); npcShot(mg ? 'rifle' : 'big', g.position.x, g.position.z); } catch (e) { }
  m.rec = 1; const d = HY(tx - g.position.x, tz - g.position.z), info = { id: h.id, x: tx, z: tz, d };
  const hit = () => { if (level !== 11 && level !== undefined && !h.v.on) return; try { if (mg) burst(tx, .3, tz, 0x8a7a5a, 4, .3, 3); else boom9(tx, tz, 1.1, false); } catch (e) { } info.hit = blancoHit(tx, tz); emit('shot', info); };
  if (typeof later11 === 'function') later11(.25 + d / 260, hit); else setTimeout(hit, 300 + d * 4); return true;
}
function eisFire() { const D = S.drv; if (D) fireShell(D.h); }

/* ------------------------------------------------------------------ circuito corto alrededor del parque */
const GATES = [[160, -20], [160, -52], [182, -52], [182, -20]];
function circuit(on) {
  if (!on) { S.circ = null; if (S.gateM) S.gateM.visible = false; return; }
  if (!S.gateM || !S.gateM.parent) { const q = PB(); for (const [x, z] of GATES) { for (const s of [-1, 1]) pBox(q, .18, 2.6, .18, C.iron, X0 + x + s * 2.6, 1.3, z); pBox(q, 5.4, .5, .12, C.gar, X0 + x, 2.5, z); pBox(q, 5.4, .08, .14, C.ocre, X0 + x, 2.2, z); } S.gateM = pbMesh(q, scene, VCV); }
  S.gateM.visible = true; S.circ = { i: 0, t: 0 }; emit('circuit', { start: true });
}
function circUpd(dt) {
  const c = S.circ; if (!c || !S.drv) return; c.t += dt; const g = GATES[c.i], p = S.drv.v.g.position; try { E.obj('Circuito del Panzerpark · puerta ' + (c.i + 1) + '/' + GATES.length, X0 + g[0], g[1]); } catch (e) { }
  if (HY(p.x - X0 - g[0], p.z - g[1]) < 4.2) { c.i++; try { snd(500, .12, 'sine', .05); } catch (e) { } emit('gate', { i: c.i }); if (c.i >= GATES.length) { S.circ = null; try { feed('★ Circuito completado en ' + Math.round(c.t) + ' s'); } catch (e) { } emit('lap', { t: c.t, id: S.drv.h.id }); } }
}

/* ------------------------------------------------------------------ bucle de nivel 11 */
function nearBoard() {
  let best = null, bd = 2.8; const px = P.g.position.x, pz = P.g.position.z;
  for (const h of S.list) { if (!DRIVABLE[h.id] || !h.v.alive) continue; const g = h.v.g, sn = Math.sin(g.rotation.y), cs = Math.cos(g.rotation.y), dx = px - g.position.x, dz = pz - g.position.z, lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
    const d = HY(Math.max(0, Math.abs(lx) - h.v.spec.hw), Math.max(0, Math.abs(lz) - h.v.spec.hd)); if (d < bd) { bd = d; best = h; } }
  return best;
}
E.sub('build', () => { try { park(); } catch (e) { E.err.n++; E.err.last = 'blindados.park: ' + e.message; } });
/* startLevel11 llama a clearStage() DESPUÉS de build11 y borra el parque: se vuelve a estacionar al terminar el arranque (antes quedaba vacío durante la cinemática de apertura) */
{ const _sl = startLevel11; startLevel11 = function () { const r = _sl.apply(this, arguments); try { if (level === 11 && L11.built) park(); } catch (e) { E.err.n++; E.err.last = 'blindados.start: ' + e.message; } return r; }; }
E.sub('reset', () => { if (S.drv) { P.veh = null; S.drv = null; } S.circ = null; });
E.sub('frame', dt => {
  if ((level !== 11 && !(window.LAB50 && LAB50.on))) return;
  if (L11.built && (!S.parked || !S.list.length || !S.list[0].v.g.parent || !S.list[0].v.on)) { try { park(); } catch (e) { E.err.n++; E.err.last = 'blindados.repark: ' + e.message; } }
  animAll(dt, true);
  /* dotación: al destruirse el blindado sale por la escotilla y pelea a pie unos segundos */
  for (const h of S.list) { if (h.v.alive === false && !h.bailed) { h.bailed = 1; try { bailOut(h); } catch (e) { E.err.n++; E.err.last = 'blindados.bail: ' + e.message; } } }
  for (const c of BAIL) { c.t += dt; for (const n of c.n) { if (c.t > 7 && n.act === 'run') { n.act = 'aim'; n.tgt = null; } } if (c.t > 25) { for (const n of c.n) { const i = NPC11.indexOf(n); if (i >= 0) NPC11.splice(i, 1); if (n.g.parent) n.g.parent.remove(n.g); } c.dead = 1; } }
  for (let i = BAIL.length - 1; i >= 0; i--) if (BAIL[i].dead) BAIL.splice(i, 1);
  S.cullT -= dt; const cull = S.cullT <= 0; if (cull) S.cullT = .5;
  for (const h of S.list) { const v = h.v; if (cull) { const far = HY(v.g.position.x - cam.position.x, v.g.position.z - cam.position.z) > 95; v.g.visible = !far; } if (v.g.visible) crewUpd(v, dt); else for (const c of v.eis.crew) c.m.visible = false; }
  if (cull) { const far = S.list.length && HY(S.list[0].v.g.position.x - cam.position.x, S.list[0].v.g.position.z - cam.position.z) > 110; for (const m of S.cards) m.visible = !far; if (BL.g) BL.g.visible = HY(BL.x - cam.position.x, BL.z - cam.position.z) < 140; }
  if (S.drv) drive(dt);
  else if (playing && !L9.cine && !P.veh) {
    S.near = nearBoard(); const pr = $e('pr');
    if (S.near && canBoard() && pr && (!pr.textContent || S.prShown)) { pr.textContent = '[E / USAR] Subir al ' + FICHA[S.near.id].de; S.prShown = true; } else if (S.prShown && pr) { pr.textContent = ''; S.prShown = false; }
  }
});
{ const _vu = vehUpd11; vehUpd11 = function (dt) { if (P.veh && P.veh.kind === 'eis') return; return _vu.apply(this, arguments); }; }
{ const _ve = vehExit11; vehExit11 = function () { if (P.veh && P.veh.kind === 'eis') { exit(); return; } return _ve.apply(this, arguments); }; }
{ const _in = interact; interact = function () { if ((level === 11 || (window.LAB50 && LAB50.on)) && playing && !L9.cine) { if (P.veh && P.veh.kind === 'eis') { exit(); return; } if (!P.veh && S.near && canBoard() && nearBoard()) { board(S.near); return; } } return _in.apply(this, arguments); }; }
{ const _fi = fire; fire = function () { if ((level === 11 || (window.LAB50 && LAB50.on)) && playing && P.veh && P.veh.kind === 'eis') { eisFire(); return; } return _fi.apply(this, arguments); }; }

const BAIL = [];
function bailOut(h) {
  const T_ = E.mod.tropas; if (!T_ || !T_.make) return; const g = h.v.g.position, n = [];
  const cnt = h.id === 'E1' ? 2 : 3, pl = P.g.position;
  for (let i = 0; i < cnt; i++) { const a = h.v.g.rotation.y + Math.PI / 2 + i * .9, m = T_.make(i === 0 ? 'panzerfahrer' : 'linie', { x: g.x + Math.sin(a) * 2.6, z: g.z + Math.cos(a) * 2.6, ry: a }); if (!m) continue; m.lv = level; m.keep = 1; const dx = pl.x - g.x, dz = pl.z - g.z, d = HY(dx, dz) || 1; m.act = 'run'; m.sp = 4.5; m.tgt = [g.x + Math.sin(a) * 9 + dx / d * 6, g.z + Math.cos(a) * 9 + dz / d * 6]; n.push(m); if (window.LAB50 && level !== 11) LAB50.npcs.push(m); }
  BAIL.push({ n, t: 0 }); try { if (typeof feed === 'function') feed('★ La dotación abandona el ' + h.id); } catch (e) {}
}
/* ------------------------------------------------------------------ API */
E.mod.blindados = {
  v: 1, bail: h => bailOut(h), bailed: () => BAIL.length, ids: ['E1', 'E2', 'E3', 'E4'], FICHA, CLS, GATES, make, park, board, exit, fire: eisFire, shell: fireShell, circuit, blanco, on, eis32,
  ficha: id => FICHA[String(id).toUpperCase()] || null, list: () => S.list, driving: () => S.drv, state: S,
  nearest: r => { let b = null, bd = r || 25; for (const h of S.list) { const d = HY(h.v.g.position.x - P.g.position.x, h.v.g.position.z - P.g.position.z); if (d < bd) { bd = d; b = h; } } return b; },
  works: () => S.list.filter(h => DRIVABLE[h.id]).map(h => ({ x: h.v.g.position.x, z: h.v.g.position.z, r: h.v.spec.hd + 2, dur: .4, lbl: 'Subir al ' + FICHA[h.id].de, fn: () => board(h) })),
  stats: () => S.list.map(h => ({ id: h.id, verts: h.v.verts, kids: (() => { let n = 0; h.v.g.traverse(o => { if (o.isMesh && o.visible) n++; }); return n + h.v.eis.crew.length; })() })),
  debugInput: a => { S.inp = a; }
};
})();
