/* ===========================================================================
   v50 · eis_tropas_v50 · PERSONAJES Y ARMAS de Eisenmark (nivel 11, Campamento Tokovsky)
   Reutiliza npc11 / mkSoldier / gear20 / eis36 (uniforme hechtgrau) y las armas existentes (mkEwR9, mkEwMG12,
   mkMP38d = MP 22, mkC10, mkSabre, mkPzf, mkStretcher29). Todo vive en EIS50.mod.tropas:
     ROLES · kit(role) · make(role,{x,z,ry,act,name,stat,seed}) · named(id) · gallery() (+ .cull(dt)) · label(role)
     wounded(x,z) · stretcher(x,z) · acts[nombre]=(n,u,t,k)=>pose · cost(role) · bayonet(n,on)
   Acciones nuevas de npcAnim11: wounded carry(=stretch) dig sacks saludo present tend binoc radio serve feed
   + atease whistle throw ready pzf mgaim haul pull plans aa (poses de galería). Alias: cavar sacos presentar atender camilla.
   Canon: hechtgrau azulado, carbón, borgoña, ocre, cuero, acero; insignia = dragón de hierro geométrico.
   Prohibido: águilas, esvásticas, runas, calaveras. Nada por cuadro salvo 2 ganchos escalonados (look / cull / herido).
   =========================================================================== */
(function () {
'use strict';
if (typeof T === 'undefined' || !window.EIS50 || typeof npc11 !== 'function' || typeof mkSoldier !== 'function' || typeof gear20 !== 'function' || typeof npcAnim11 !== 'function' || typeof pbGeo !== 'function') return;
const E = window.EIS50; if (E.mod.tropas) return;
const X = E.X, PI = Math.PI, sin = Math.sin, cos = Math.cos, HYP = Math.hypot;
const M = E.mod.tropas = { v: 1, acts: {}, ver: '1.0' };

/* ---------------------------------------------------------------- paleta canon y utilidades */
const C = { hech: 0x404a56, hech2: 0x4f6272, pants: 0x2e3640, helm: 0x3a4148, lea: 0x3a2414, gar: 0x7a1a24, carb: 0x1c1e22, carb2: 0x26292c,
  ocre: 0xc9a23a, ocre2: 0xb08a30, steel: 0x6a6a6a, steel2: 0x8a8a80, sanb: 0x5a7aa0, sigb: 0x4a6a8a, brick: 0x9a3a22, sand: 0x8a7a52, wood: 0x5a3820, olive: 0x4a4e3a };
const BR = { inf: C.gar, pio: C.carb, art: C.brick, cav: C.ocre, san: C.sanb, sig: C.sigb, pz: C.carb, air: C.ocre2 };
const rng = s => { s = (s >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const pick = (rn, a) => a[(rn() * a.length) | 0];
const det = () => G.detail | 0;
const GC = {};
function geo(key, fn) { const k = key + '|' + det(); let g = GC[k]; if (!g) { const q = PB(); fn(q, det()); g = GC[k] = pbGeo(q); } return g; }
function put(n, par, key, fn, mat) { if (!par) return null; const m = new T.Mesh(geo(key, fn), mat || VCM); m.userData.k50 = 1; par.add(m); (n.k50 = n.k50 || []).push(m); return m; }
/* subgrupo transformado (para inclinar insignias, fusiles al hombro, etc.) */
function grp(q, fn, x, y, z, rx, ry, rz, s) {
  const t = PB(); fn(t); const P = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new T.Vector3(s || 1, s || 1, s || 1));
  const Mx = new T.Matrix4(), p = new T.Vector3(), qq = new T.Quaternion(), sc = new T.Vector3(), e = new T.Euler();
  for (const it of t.L) { Mx.compose(new T.Vector3(it.x, it.y, it.z), new T.Quaternion().setFromEuler(new T.Euler(it.rx, it.ry, it.rz, 'YXZ')), new T.Vector3(it.sx, it.sy, it.sz)); Mx.premultiply(P); Mx.decompose(p, qq, sc); e.setFromQuaternion(qq, 'YXZ'); q.L.push(Object.assign({}, it, { x: p.x, y: p.y, z: p.z, rx: e.x, ry: e.y, rz: e.z, sx: sc.x, sy: sc.y, sz: sc.z })); }
}
/* recoloreo multiplicativo de los colores de vértice de un soldado (pantalón, botas, guantes…) */
function recolor(root, from, to, tol) {
  const cf = new T.Color(from), ct = new T.Color(to); tol = tol || .14;
  root.traverse(m => { if (!m.isMesh || m.userData.k50 || !m.geometry.attributes.color) return; const a = m.geometry.attributes.color; let ch = false;
    for (let i = 0; i < a.count; i++) { const r = a.getX(i), g = a.getY(i), b = a.getZ(i); if (Math.abs(r - cf.r) + Math.abs(g - cf.g) + Math.abs(b - cf.b) < tol) { a.setXYZ(i, Math.min(1, ct.r * r / Math.max(.02, cf.r)), Math.min(1, ct.g * g / Math.max(.02, cf.g)), Math.min(1, ct.b * b / Math.max(.02, cf.b))); ch = true; } }
    if (ch) a.needsUpdate = true; });
}

/* ---------------------------------------------------------------- piezas: insignia, cascos, equipo (cada una = 1 geometría cacheada) */
function dragonQ(q, s, col, lite) {   /* dragón de hierro: escudo hexagonal + silueta de líneas rectas (cabeza triangular, cresta de 3 dientes, ala de 2 facetas) */
  pCyl(q, .058 * s, .058 * s, .014 * s, C.steel, 0, 0, 0, PI / 2, 0, 0, 6);
  pBox(q, .05 * s, .018 * s, .012 * s, C.carb2, -.004 * s, -.004 * s, .011 * s, 0, 0, .5);
  pBox(q, .03 * s, .02 * s, .012 * s, C.carb2, .026 * s, .016 * s, .011 * s, 0, 0, -.5);
  if (lite) return;
  for (let i = 0; i < 3; i++) pBox(q, .008 * s, .026 * s, .012 * s, col, (-.02 + i * .016) * s, (.026 + (i === 1 ? .006 : 0)) * s, .011 * s, 0, 0, -.3);
  pBox(q, .034 * s, .011 * s, .012 * s, col, -.02 * s, -.024 * s, .011 * s, 0, 0, -.7); pBox(q, .03 * s, .011 * s, .012 * s, col, .006 * s, -.034 * s, .011 * s, 0, 0, .25);
}
function gogQ(q, y, z, lens) { for (const s of [-1, 1]) { pCyl(q, .05, .05, .035, C.ocre2, s * .085, y, z, PI / 2, 0, 0, 8); pCyl(q, .038, .038, .04, lens || 0x7a96a6, s * .085, y, z + .004, PI / 2, 0, 0, 8); } pBox(q, .06, .03, .03, C.lea, 0, y, z); pBox(q, .4, .035, .36, 0x1a1208, 0, y, z - .19); }
/* Stahlhelm reinterpretado: cúpula facetada, ala corta, nuquera en pala, tapas de oreja angulares, cresta de tres dientes y dragón al frente */
function helmQ(q, kind, col, v, pipe, drc) {
  const sh = k => shade(col, k);
  if (kind === 'cav') {
    pa(q, gSph(.27, 8, 5, 0, PI / 2), C.steel, 0, .24, 0, 0, 0, 0, 1.05, 1.05, 1.12); pCyl(q, .33, .34, .03, C.steel, 0, .24, .02, 0, 0, 0, 8); pBox(q, .36, .04, .1, C.ocre2, 0, .26, .28, -.3);
    pBox(q, .05, .05, .56, C.ocre2, 0, .52, 0); for (let i = 0; i < 6; i++) pBox(q, .05, .05 + i * .03, .06, i % 2 ? C.gar : pipe, 0, .56 + i * .015, -.24 + i * .095, 0, 0, 0);
    for (const s of [-1, 1]) pBox(q, .03, .1, .1, C.ocre2, s * .3, .17, .02, 0, 0, s * .2); grp(q, t => dragonQ(t, .75, C.ocre, 1), 0, .36, .295, -.45, 0, 0, 1); return;
  }
  if (kind === 'pz') {
    pa(q, gSph(.26, 8, 4, 0, PI / 2), 0x2a1a0e, 0, .23, 0, 0, 0, 0, 1.06, .95, 1.14); for (const s of [-1, 1]) { pBox(q, .05, .17, .2, 0x2a1a0e, s * .32, .1, 0, 0, 0, s * .1); pBox(q, .02, .03, .4, 0x1a1008, s * .09, .49, 0); } pBox(q, .04, .03, .44, 0x1a1008, 0, .5, 0);
    pBox(q, .4, .06, .05, 0x2a1a0e, 0, .3, .29); pBox(q, .42, .05, .13, 0x2a1a0e, 0, .15, -.28, .3); gogQ(q, .33, .3, 0x6a7a80); grp(q, t => dragonQ(t, .62, C.gar, 1), 0, .45, .26, -.9, 0, 0, 1); return;
  }
  if (kind === 'flight') {
    pa(q, gSph(.26, 8, 4, 0, PI / 2), 0x5a3a20, 0, .22, 0, 0, 0, 0, 1.06, .95, 1.12); for (const s of [-1, 1]) { pBox(q, .05, .2, .2, 0x4a2e18, s * .32, .08, 0, 0, 0, s * .12); pBox(q, .03, .1, .03, C.steel2, s * .33, -.04, .08); } pBox(q, .04, .03, .44, 0x3a2410, 0, .48, 0); pBox(q, .4, .05, .04, 0x4a2e18, 0, .28, .29);
    gogQ(q, .38, .24, 0x7a96a6); return;
  }
  /* std / sturm */
  pa(q, gSph(.27, 8, 4, 0, PI / 2), col, 0, .235, 0, 0, 0, 0, 1.07, .93, 1.17);
  pCyl(q, .34, .36, .035, col, 0, .24, .02, 0, 0, 0, 8);
  pBox(q, kind === 'sturm' ? .5 : .44, .06, .17, sh(.95), 0, .2, -.27, .5, 0, 0);
  pBox(q, .34, .035, .1, sh(.88), 0, .255, .27, -.3, 0, 0);
  for (const s of [-1, 1]) pBox(q, .04, .11, .13, sh(.8), s * .325, .17, .03, 0, 0, s * .22);
  pBox(q, .04, .035, .5, sh(1.25), 0, .505, 0); for (let i = -1; i <= 1; i++) pBox(q, .03, .05 + (i === 0 ? .02 : 0), .05, sh(1.35), 0, .53, i * .13);
  if (kind === 'sturm') { pBox(q, .3, .08, .03, C.steel, 0, .33, .285, -.45); for (const s of [-1, 1]) pBox(q, .03, .15, .2, sh(.9), s * .335, .08, .02); pBox(q, .3, .04, .03, 0x1a1208, 0, .0, .15); }
  else grp(q, t => dragonQ(t, .85, drc || C.gar, 0), 0, .365, .285, -.5, 0, 0, 1);
  if (v === 1) pCyl(q, .29, .3, .04, 0x5a4a30, 0, .33, 0, 0, 0, 0, 8);
  else if (v === 2) { pBox(q, .03, .04, .56, 0x6a6a50, .1, .49, 0, 0, 0, .12); pBox(q, .03, .04, .56, 0x6a6a50, -.1, .49, 0, 0, 0, -.12); }
  else if (v === 3) for (let i = 0; i < 4; i++) pBox(q, .1, .05, .1, i % 2 ? C.ocre2 : 0x2a2e26, (i - 1.5) * .12, .43, .03 - (i % 2) * .1, .3, i, 0);
  pBox(q, .3, .014, .012, pipe, 0, .275, .3);
}
const EQ = {};
/* ---- parches y cuello */
EQ.patch = (n, u, cx) => { put(n, u.aL, 'patch' + cx.dr, q => grp(q, t => dragonQ(t, .78, cx.dr, 1), .105, -.17, 0, 0, PI / 2, 0, 1), null); };
EQ.collar = (n, u, cx) => { put(n, u.ch, 'col' + cx.pipe, q => { for (const s of [-1, 1]) { pBox(q, .09, .06, .02, cx.pipe, s * .1, .685, .162); pBox(q, .04, .012, .022, C.ocre, s * .1, .685, .165); } }); };
EQ.braid = (n, u, cx) => { put(n, u.aR, 'braid', q => { for (let i = 0; i < 2; i++) { pBox(q, .1, .018, .226, C.steel2, -.01, -.1 - i * .05, 0, 0, 0, .3); } pBox(q, .018, .02, .23, C.steel2, 0, -.02, 0); }); put(n, u.ch, 'tress', q => { for (const s of [-1, 1]) pBox(q, .09, .014, .022, C.steel2, s * .1, .66, .163); }); };
EQ.whistle = (n, u) => { put(n, u.ch, 'whistle', q => { pCyl(q, .014, .014, .07, C.steel2, .13, .46, .2, 0, 0, 1.5708, 6); pBox(q, .02, .018, .02, 0x2a2a2a, .165, .46, .2); for (let i = 0; i < 4; i++) pBox(q, .012, .05, .012, C.steel2, .02 + i * .03, .57 - Math.abs(i - 1.5) * .045 * -1 - .08, .205, 0, 0, i < 2 ? -.5 : .5); }); };
EQ.holster = (n, u) => { put(n, u.b, 'holC10', q => { pBox(q, .09, .2, .15, 0x1a120c, 0, -.1, 0); pBox(q, .095, .03, .16, 0x2a1a0e, 0, 0, 0); pBox(q, .02, .1, .03, C.steel, .0, .04, -.06); }).position.set(-.31, .02, .04); };
EQ.nades = (n, u) => { put(n, u.b, 'gbags', q => { for (const s of [-1, 1]) { pBox(q, .2, .22, .15, C.olive, s * .27, -.02, -.06, 0, 0, s * .06); pBox(q, .21, .05, .16, C.lea, s * .27, .08, -.06); for (let i = 0; i < 3; i++) { pBox(q, .018, .17, .018, C.wood, s * (.22 + i * .04), .2, -.06); pCyl(q, .03, .03, .07, 0x3a3a34, s * (.22 + i * .04), .3, -.06, 0, 0, 0, 6); } } }); };
EQ.sturmbags = (n, u) => { put(n, u.b, 'sbags', q => { for (const s of [-1, 1]) { pBox(q, .17, .2, .12, C.carb2, s * .24, -.02, .2); pBox(q, .17, .04, .13, C.lea, s * .24, .09, .2); } pBox(q, .14, .18, .1, C.olive, -.02, -.02, -.25); for (let i = 0; i < 2; i++) { pBox(q, .018, .16, .018, C.wood, -.05 + i * .06, .13, -.25); pCyl(q, .03, .03, .06, 0x3a3a34, -.05 + i * .06, .23, -.25, 0, 0, 0, 6); } }); };
EQ.binoc = (n, u) => { put(n, u.ch, 'binoc', q => { for (const s of [-1, 1]) pCyl(q, .036, .042, .15, C.carb, s * .045, .43, .26, PI / 2, 0, 0, 7); pBox(q, .05, .04, .06, C.carb2, 0, .43, .26); pBox(q, .012, .3, .012, C.lea, .09, .58, .21, 0, 0, -.2); pBox(q, .012, .3, .012, C.lea, -.09, .58, .21, 0, 0, .2); }); };
EQ.camo = (n, u, cx) => { const col = [0x4a5260, 0x6a5a3c, 0x2e3640, 0x7a6a3a, 0x3a4a3e]; put(n, u.ch, 'camo' + cx.cv, q => {
    pBox(q, .74, .8, .06, col[0], 0, .3, -.26, .08); pBox(q, .44, .12, .44, col[0], 0, .73, -.01); for (const s of [-1, 1]) pBox(q, .06, .62, .4, col[0], s * .37, .38, -.02);
    for (let i = 0; i < 12; i++) { const r = rng(i * 31 + cx.cv * 7)(); pBox(q, .1 + r * .12, .08 + r * .1, .065, col[1 + (i % 4)], -.3 + (i % 6) * .12, .08 + ((i / 6) | 0) * .4 + r * .2, -.3, .08); }
    for (let i = 0; i < 4; i++) pBox(q, .22, .1, .08, col[1 + i % 3], (i - 1.5) * .17, .76, -.18 + i * .1, .3, i * .6, 0); }); };
EQ.hood = (n, u, cx) => { put(n, u.hd, 'hood' + cx.cv, q => { pBox(q, .4, .1, .4, 0x4a5260, 0, .32, -.01); pBox(q, .42, .3, .12, 0x4a5260, 0, .15, -.22); for (let i = 0; i < 8; i++) pBox(q, .08 + (i % 3) * .03, .05, .08, [0x6a5a3c, 0x3a4a3e, 0x7a6a3a][i % 3], -.15 + i * .045, .38 + (i % 2) * .03, -.02 + (i % 4) * .04, 0, i, 0); }); };
EQ.pack_pio = (n, u) => { put(n, u.ch, 'packpio', q => { pBox(q, .52, .5, .24, 0x4a4030, 0, .34, -.34); pBox(q, .54, .08, .26, 0x2e2a20, 0, .6, -.34); pBox(q, .46, .1, .1, 0x3a3428, 0, .18, -.46); pBox(q, .03, .62, .03, C.wood, .2, .5, -.5, 0, 0, .1); pBox(q, .3, .05, .05, C.steel, .25, .84, -.5, 0, 0, .1); pBox(q, .05, .12, .05, C.steel, .38, .82, -.5, 0, 0, .1);
    pBox(q, .22, .26, .03, C.steel2, -.16, .35, -.47); pBox(q, .03, .28, .03, C.carb2, -.26, .32, -.5, 0, 0, .1); pBox(q, .03, .28, .03, C.carb2, -.2, .32, -.5, 0, 0, -.1); pBox(q, .26, .1, .14, C.gar, 0, .62, -.34); }); };
EQ.sling = (n, u, cx) => { /* fusil terciado a la espalda (construcción): barra hacia arriba, correa en bandolera */
  const g = mkEwR9(false); g.rotation.set(PI, 0, .35); g.position.set(.05, .56, -.37); u.ch.add(g); g.userData.k50 = 1; n.sling50 = g; (n.k50 = n.k50 || []).push(g);
  put(n, u.ch, 'strap', q => { pBox(q, .05, .86, .02, C.lea, 0, .4, .2, 0, 0, .55); pBox(q, .05, .9, .02, C.lea, 0, .4, -.2, 0, 0, .55); }); };
EQ.medic = (n, u, cx) => { put(n, u.ch, 'medic', q => { pBox(q, .3, .22, .13, 0xd8d0b0, 0, .15, .26); pBox(q, .04, .12, .012, 0xc02020, 0, .15, .33); pBox(q, .12, .04, .012, 0xc02020, 0, .15, .33); pBox(q, .04, .5, .02, 0xb0a888, .15, .42, .21, 0, 0, -.1); for (let i = 0; i < 3; i++) pCyl(q, .04, .04, .05, 0xe8e4dc, -.12 + i * .1, .02, .22, 0, 0, PI / 2, 6); }); };
EQ.radio = (n, u, cx) => { put(n, u.ch, 'radiopk', q => { pBox(q, .5, .56, .22, 0x3a4036, 0, .38, -.38); pBox(q, .46, .08, .24, 0x2a2e28, 0, .68, -.38); pBox(q, .5, .06, .2, C.sigb, 0, .12, -.38); for (let i = 0; i < 3; i++) pCyl(q, .042, .042, .03, 0x1a1a1a, -.14 + i * .14, .5, -.5, PI / 2, 0, 0, 7); pBox(q, .34, .14, .02, 0x8a8a70, 0, .3, -.5); pBox(q, .08, .08, .12, C.steel2, .3, .3, -.38);
    pCyl(q, .009, .009, 1.9, 0x222222, .18, 1.6, -.46, 0, 0, 0, 4); pCyl(q, .03, .03, .1, 0x111111, .18, .74, -.46, 0, 0, 0, 6); for (const s of [-1, 1]) pBox(q, .05, .5, .03, C.lea, s * .15, .4, -.2); }); };
EQ.reel = (n, u) => { put(n, u.b, 'reel', q => { pCyl(q, .12, .12, .05, C.carb2, .3, .0, -.1, 0, 0, PI / 2, 8); pCyl(q, .2, .2, .018, C.steel2, .335, 0, -.1, 0, 0, PI / 2, 8); pCyl(q, .2, .2, .018, C.steel2, .265, 0, -.1, 0, 0, PI / 2, 8); pCyl(q, .11, .11, .04, C.sigb, .3, 0, -.1, 0, 0, PI / 2, 8); }); };
EQ.chestradio = (n, u) => { put(n, u.ch, 'chrad', q => { pBox(q, .38, .26, .16, 0x3a4036, 0, .26, .28); pBox(q, .34, .06, .17, 0x2a2e28, 0, .4, .28); for (let i = 0; i < 2; i++) pCyl(q, .04, .04, .03, 0x1a1a1a, -.08 + i * .16, .28, .37, PI / 2, 0, 0, 7); pBox(q, .26, .05, .02, 0x8a8a70, 0, .2, .37); pCyl(q, .02, .02, .1, C.steel2, .22, .28, .28, 0, 0, PI / 2, 5); pBox(q, .05, .5, .03, C.lea, .12, .5, .2); pBox(q, .05, .5, .03, C.lea, -.12, .5, .2); pCyl(q, .008, .008, 1.5, 0x222222, .15, 1.0, .1, 0, 0, 0, 4); }); };
EQ.headset = (n, u) => { put(n, u.hd, 'phones', q => { for (const s of [-1, 1]) { pCyl(q, .075, .075, .05, C.carb2, s * .2, .17, 0, 0, 0, PI / 2, 8); } pBox(q, .4, .03, .03, C.carb2, 0, .43, 0); pBox(q, .03, .22, .03, C.carb2, .2, .3, 0); pBox(q, .03, .22, .03, C.carb2, -.2, .3, 0); pBox(q, .02, .02, .1, C.carb2, .1, .06, .14); }); };
EQ.capote = (n, u, cx) => { const c = cx.coatC; for (const [l, k] of [[u.l1, u.k1], [u.l2, u.k2]]) { put(n, l, 'capl', q => { pBox(q, .32, .46, .4, c, 0, -.22, 0); pBox(q, .33, .04, .41, C.gar, 0, -.45, 0); }); put(n, k, 'capk', q => { pBox(q, .31, .22, .38, c, 0, -.06, 0, .03); pBox(q, .32, .04, .39, shade(c, .7), 0, -.18, 0); }); }
  put(n, u.ch, 'capo', q => { for (const s of [-1, 1]) { pBox(q, .08, .7, .03, C.gar, s * .17, .34, .2, 0, 0, s * .06); pBox(q, .17, .18, .05, shade(c, 1.1), s * .15, .64, .16, 0, 0, s * .5); } for (let i = 0; i < 4; i++) for (const s of [-1, 1]) pBox(q, .035, .035, .02, C.ocre, s * .09, .5 - i * .13, .217); pBox(q, .36, .1, .3, shade(c, .95), 0, .76, -.04); }); };
EQ.sabre = (n, u) => { const s = mkSabre(); s.position.set(.3, .1, -.02); s.rotation.set(.1, 0, .12); u.b.add(s); s.userData.k50 = 1; (n.k50 = n.k50 || []).push(s); n.sab50 = s; };
EQ.cuirass = (n, u) => { put(n, u.ch, 'cuir', q => { pBox(q, .66, .5, .05, C.steel2, 0, .42, .21); pBox(q, .04, .5, .06, C.ocre, 0, .42, .215); pBox(q, .66, .5, .05, C.steel2, 0, .42, -.21); for (const s of [-1, 1]) pBox(q, .17, .05, .38, C.steel2, s * .26, .72, 0); pBox(q, .68, .05, .06, C.ocre, 0, .66, .21); }); };
EQ.tallboots = (n, u) => { for (const [l, k] of [[u.l1, u.k1], [u.l2, u.k2]]) { put(n, k, 'tbk', q => pBox(q, .29, .26, .31, 0x1a120c, 0, -.1, 0)); put(n, l, 'tbl', q => { pBox(q, .29, .2, .31, 0x1a120c, 0, -.34, 0); pBox(q, .3, .03, .32, C.ocre2, 0, -.43, 0); }); } };
EQ.spurs = (n, u) => { for (const k of [u.k1, u.k2]) put(n, k, 'spur', q => { pBox(q, .03, .03, .1, C.steel2, 0, -.34, -.2); pCyl(q, .03, .03, .015, C.steel2, 0, -.34, -.26, 0, 0, PI / 2, 6); }); };
EQ.carbine = (n, u) => { const g = mkGun('carb'); g.rotation.set(PI, 0, -.5); g.position.set(-.05, .5, -.3); u.ch.add(g); g.userData.k50 = 1; (n.k50 = n.k50 || []).push(g); n.sling50 = g; };
EQ.lance = (n, u) => { put(n, u.mR, 'lance', q => { pCyl(q, .018, .018, 2.6, C.wood, 0, -.3, 0, 0, 0, 0, 6); pa(q, gCone(.035, .25, 5), C.steel2, 0, -1.7, 0, PI); pBox(q, .22, .16, .01, C.gar, .11, -1.45, 0); pBox(q, .22, .1, .01, C.ocre, .11, -1.45, 0); }); };
EQ.goggles = (n, u) => { put(n, u.hd, 'goggl', q => gogQ(q, .39, .26)); };
EQ.scarf = (n, u, cx) => { put(n, u.ch, 'scarf' + cx.sc, q => { pBox(q, .4, .12, .36, cx.sc, 0, .72, 0); pBox(q, .1, .32, .03, cx.sc, .08, .55, .2); pBox(q, .12, .24, .03, cx.sc, -.04, .58, .2, 0, 0, .1); }); };
EQ.jacket = (n, u, cx) => { put(n, u.ch, 'jack', q => { pBox(q, .7, .1, .44, 0xb8a888, 0, .72, 0); pBox(q, .52, .14, .1, 0xc8b898, 0, .72, .2); pBox(q, .66, .14, .42, 0x4a2e18, 0, .0, 0); for (let i = 0; i < 3; i++) pBox(q, .03, .03, .02, C.ocre2, .0, .55 - i * .16, .204); }); };
EQ.wings = (n, u) => { put(n, u.ch, 'wings', q => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) pBox(q, .14 - i * .02, .022, .015, i ? C.ocre2 : C.ocre, s * (.12 + i * .02), .52 - i * .03 + .0, .207, 0, 0, s * (.15 + i * .1)); pCyl(q, .035, .035, .016, C.steel, 0, .52, .207, PI / 2, 0, 0, 6); pCyl(q, .02, .02, .018, C.gar, 0, .52, .21, PI / 2, 0, 0, 6); }); };
EQ.scale = (n, u) => { put(n, u.aL, 'escama', q => { for (let i = 0; i < 3; i++) pCyl(q, .05 - i * .012, .05 - i * .012, .018, i % 2 ? C.ocre2 : C.ocre, .108 + i * .004, -.17, 0, 0, 0, PI / 2, 6); }); };
EQ.padR = (n, u) => { put(n, u.ch, 'recpad', q => { pBox(q, .2, .06, .4, C.lea, -.25, .73, 0); pBox(q, .1, .04, .38, 0x2a1a0e, -.25, .76, 0); }); };
EQ.kneepads = (n, u) => { for (const k of [u.k1, u.k2]) put(n, k, 'kpad', q => pBox(q, .26, .12, .06, C.lea, 0, .04, .15)); for (const e of [u.eR, u.eL]) put(n, e, 'epad', q => pBox(q, .2, .1, .22, C.lea, 0, -.02, 0)); };
EQ.gloves = (n, u) => { for (const e of [u.eR, u.eL]) put(n, e, 'glove', q => pBox(q, .17, .1, .17, 0x1a120c, 0, -.4, .01)); };
EQ.goggleshelm = EQ.goggles;
EQ.shell = (n, u) => { put(n, u.b, 'shellbag', q => { pBox(q, .28, .3, .16, C.olive, .3, -.06, -.04); pBox(q, .29, .05, .17, C.lea, .3, .1, -.04); for (let i = 0; i < 3; i++) { pCyl(q, .04, .04, .22, C.carb2, .24 + i * .06, .26, -.04, 0, 0, 0, 6); pa(q, gCone(.04, .08, 6), C.ocre2, .24 + i * .06, .41, -.04); } }); };
EQ.apron = (n, u) => { put(n, u.b, 'apron', q => { pBox(q, .46, .56, .03, C.lea, 0, -.22, .2); pBox(q, .5, .04, .04, 0x2a1a0e, 0, .06, .2); }); put(n, u.ch, 'apst', q => pBox(q, .05, .4, .03, C.lea, 0, .52, .2)); };
EQ.gunbag = (n, u) => { put(n, u.b, 'gunbag', q => { pBox(q, .24, .24, .14, C.olive, -.3, -.02, -.06); pBox(q, .25, .05, .15, C.lea, -.3, .1, -.06); }); };
EQ.pzfbag = (n, u) => { put(n, u.ch, 'pzfbag', q => { pBox(q, .36, .5, .2, C.olive, 0, .36, -.36); for (let i = 0; i < 2; i++) pCyl(q, .05, .05, .5, C.carb2, -.08 + i * .16, .3, -.5, 0, 0, 0, 6); }); };
EQ.tube = (n, u) => { put(n, u.ch, 'plantube', q => { pCyl(q, .05, .05, .8, 0x6a5a3c, .0, .4, -.32, 0, 0, .75, 8); pCyl(q, .055, .055, .03, C.ocre2, -.2, .17, -.32, 0, 0, .75, 8); pCyl(q, .055, .055, .03, C.ocre2, .2, .63, -.32, 0, 0, .75, 8); pBox(q, .04, .6, .02, C.lea, 0, .4, .2, 0, 0, -.4); }); put(n, u.b, 'rope', q => { pa(q, gTor(.15, .035, 5, 10), 0x8a7a52, .0, .0, -.22, 0, 0, 0); pa(q, gTor(.15, .035, 5, 10), 0x7a6a42, .0, .06, -.22, 0, 0, 0); }); };
EQ.stretcherRoll = (n, u) => { put(n, u.ch, 'strroll', q => { for (const s of [-1, 1]) pCyl(q, .03, .03, 2.2, 0x6a5236, s * .06, .86, -.02, 1.35, 0, 0, 6); pBox(q, .2, .06, 1.6, 0x8a8460, 0, .86, -.05, 1.35); }); };
EQ.crossHelm = (n, u) => { put(n, u.hd, 'xhelm', q => { for (const s of [-1, 1]) { pCyl(q, .06, .06, .012, 0xe8e4dc, s * .338, .26, .03, 0, 0, PI / 2, 8); pBox(q, .016, .075, .02, 0xc02020, s * .346, .26, .03); pBox(q, .016, .02, .075, 0xc02020, s * .346, .26, .03); } }); };

/* ---- armas auxiliares */
const WP = { r9: () => mkEwR9(false), r9s: () => mkEwR9(true), smg: () => { const w = mkMP38d(); return w; }, mg12: () => mkEwMG12(), c10: () => (typeof mkC10 === 'function' ? mkC10() : mkGun('c96')), carb: () => mkGun('carb'), pzf: () => mkPzf() };
function setGun(n, kind, cfg) {
  const u = n.u; for (const c of u.mR.children.slice()) if (!c.userData.k50 && !c.userData.sheath50 && !c.userData.bay50 && c.userData.k50 === undefined) u.mR.remove(c);
  if (!kind || !WP[kind]) return null; const g = WP[kind](); g.userData.k50 = 1; u.mR.add(g); n.gun50 = g; n.gk50 = kind; (n.k50 = n.k50 || []).push(g); return g;
}
/* props que aparecen sólo durante una acción (se esconden al salir) */
const PROP = {
  shovel: { bone: 'mR', pos: [0, .04, .0], rot: [0, 0, 0], fn: q => { pCyl(q, .017, .017, .95, C.wood, 0, -.46, 0, 0, 0, 0, 6); pBox(q, .2, .03, .03, C.wood, 0, .03, 0); pBox(q, .21, .3, .02, C.steel2, 0, -1.08, 0); pBox(q, .21, .05, .05, C.steel, 0, -.94, .015, .3); } },
  pick: { bone: 'mR', pos: [0, .04, 0], rot: [0, 0, 0], fn: q => { pCyl(q, .018, .018, .9, C.wood, 0, -.4, 0, 0, 0, 0, 6); pBox(q, .06, .06, .5, C.steel, 0, -.86, 0); pa(q, gCone(.03, .14, 5), C.steel, 0, -.86, .3, PI / 2, 0, 0); pa(q, gCone(.03, .14, 5), C.steel, 0, -.86, -.3, -PI / 2, 0, 0); } },
  sack: { bone: 'ch', pos: [-.28, .84, -.04], rot: [0, .3, .7], fn: q => { pBox(q, .3, .52, .2, C.sand, 0, 0, 0); pBox(q, .32, .05, .22, shade(C.sand, .7), 0, .2, 0); pBox(q, .32, .05, .22, shade(C.sand, .7), 0, -.1, 0); pBox(q, .12, .06, .1, shade(C.sand, .6), 0, .29, 0); } },
  sack2: { bone: 'ch', pos: [0, .34, .36], rot: [0, 0, 0], fn: q => { for (let i = 0; i < 2; i++) { pBox(q, .5, .2, .26, C.sand, 0, i * .22, 0); pBox(q, .52, .03, .28, shade(C.sand, .7), 0, i * .22 + .1, 0); } } },
  binoc: { bone: 'hd', pos: [0, .2, .26], rot: [0, 0, 0], fn: q => { for (const s of [-1, 1]) { pCyl(q, .042, .05, .2, C.carb, s * .05, 0, 0, PI / 2, 0, 0, 7); pCyl(q, .05, .05, .05, C.carb2, s * .05, 0, .12, PI / 2, 0, 0, 7); } pBox(q, .06, .04, .08, C.carb2, 0, 0, 0); } },
  shell: { bone: 'ch', pos: [0, .3, .42], rot: [.15, 0, 0], fn: q => { pCyl(q, .055, .055, .34, C.carb2, 0, 0, 0, 0, 0, 0, 8); pCyl(q, .058, .058, .03, C.ocre2, 0, -.1, 0, 0, 0, 0, 8); pa(q, gCone(.055, .12, 8), C.ocre2, 0, .23, 0); pBox(q, .04, .04, .04, C.steel, 0, -.18, 0); } },
  sheet: { bone: 'ch', pos: [0, .38, .44], rot: [-.5, 0, 0], fn: q => { pBox(q, .6, .4, .012, 0xd8cfae, 0, 0, 0); for (let i = 0; i < 4; i++) pBox(q, .5 - i * .06, .012, .014, 0x3a4a6a, 0, .14 - i * .09, .004); pBox(q, .012, .34, .014, 0x7a1a24, .12, 0, .004); } },
  ammo: { bone: 'mR', pos: [0, -.12, .06], rot: [0, 0, 0], fn: q => { pBox(q, .34, .22, .15, C.steel, 0, -.12, 0); pBox(q, .3, .05, .13, C.olive, 0, -.03, 0); pBox(q, .1, .03, .17, C.carb2, 0, .0, 0); pBox(q, .03, .04, .16, C.ocre2, .1, -.08, .0); } },
  ammoL: { bone: 'mL', pos: [0, -.12, .06], rot: [0, 0, 0], fn: q => { pBox(q, .34, .22, .15, C.steel, 0, -.12, 0); pBox(q, .3, .05, .13, C.olive, 0, -.03, 0); pBox(q, .1, .03, .17, C.carb2, 0, .0, 0); } },
  stick: { bone: 'mR', pos: [0, .0, .0], rot: [0, 0, 0], fn: q => { pCyl(q, .017, .017, .3, C.wood, 0, -.12, 0, 0, 0, 0, 6); pCyl(q, .04, .04, .12, 0x3a3a34, 0, .08, 0, 0, 0, 0, 7); } },
  belt: { bone: 'mL', pos: [0, -.1, .08], rot: [0, 0, 0], fn: q => { for (let i = 0; i < 7; i++) pBox(q, .04, .035, .02, C.ocre2, 0, -.05 - i * .045, .0 + (i % 2) * .005); pBox(q, .05, .06, .03, C.carb2, 0, .0, 0); } },
  handset: { bone: 'mR', pos: [0, -.02, .0], rot: [0, 0, 0], fn: q => { pBox(q, .05, .2, .045, C.carb2, 0, -.02, 0); pBox(q, .07, .05, .06, C.carb2, 0, .1, 0); pBox(q, .07, .05, .06, C.carb2, 0, -.14, 0); } },
  rope: { bone: 'mR', pos: [0, -.02, .0], rot: [0, 0, 0], fn: q => { pBox(q, .018, .5, .018, 0x8a7a52, 0, -.3, 0); } },
  bandage: { bone: 'mR', pos: [0, -.04, 0], rot: [0, 0, 0], fn: q => { pCyl(q, .05, .05, .09, 0xe8e4dc, 0, 0, 0, 0, 0, PI / 2, 7); pBox(q, .02, .1, .01, 0xe8e4dc, .06, -.05, 0); } }
};
const MG08 = q => { /* MG 08 compacta de galería: afuste, jackete, escudo y caja de cinta */
  for (const [x, z, r] of [[-.3, -.1, .5], [.3, -.1, -.5], [0, .38, 0]]) pCyl(q, .02, .02, .6, C.carb2, x * .8, .32, z * .5, z > 0 ? -.5 : .45, 0, r * .5, 5);
  pBox(q, .2, .18, .34, C.carb2, 0, .66, 0); pCyl(q, .07, .07, .6, 0x3a3d38, 0, .72, .38, PI / 2, 0, 0, 8); pCyl(q, .024, .024, .24, C.carb, 0, .72, .8, PI / 2, 0, 0, 6);
  pBox(q, .5, .38, .035, C.steel, 0, .78, .58); pBox(q, .08, .05, .04, C.carb, 0, .8, .6); pBox(q, .22, .18, .12, C.steel2, .22, .62, 0); for (let i = 0; i < 5; i++) pBox(q, .03, .03, .02, C.ocre2, .12 - i * .02, .7 - i * .0, -.08 - i * .0 + .0);
  for (const s of [-1, 1]) pBox(q, .03, .1, .1, C.carb, s * .12, .62, -.22); };

/* ---------------------------------------------------------------- ROLES (canon §4) */
const ROLES = M.ROLES = {
  linie:         { de: 'Linieninfanterie', es: 'Infantería de línea', arma: 'Fusil Ew-R9 · bayoneta S 98/05', tier: 1, row: 'A', br: 'inf', coat: C.hech2, helm: 'std', pack: 1, gun: 'r9', bay: 1, eq: ['patch', 'collar'], gear: { web: true }, pose: 'atease' },
  uffz:          { de: 'Unteroffizier', es: 'Suboficial de línea', arma: 'Pistola C10 · silbato', tier: 1, row: 'A', br: 'inf', coat: C.hech2, helm: 'std', pack: 0, gun: 'c10', eq: ['patch', 'collar', 'braid', 'whistle', 'holster', 'binoc'], rank: 2, gear: { web: true }, pose: 'whistle' },
  grenadier:     { de: 'Grenadiergruppe', es: 'Granadero · granadas de palo', arma: 'Granadas de palo · bolsas · MP', tier: 1, row: 'A', br: 'inf', coat: C.hech2, helm: 'std', pack: 0, gun: 'stick', eq: ['patch', 'collar', 'nades'], gear: { web: true, nades: true }, pose: 'throw' },
  jaeger:        { de: 'Jägergruppe', es: 'Jäger · tirador de campo', arma: 'Ew-R9 · capa de camuflaje · prismáticos', tier: 1, row: 'A', br: 'inf', coat: C.hech, helm: 'std', hv: 3, pack: 0, gun: 'r9s', eq: ['patch', 'collar', 'camo', 'binoc', 'sling'], gear: { web: false }, pose: 'binoc', slingGun: 'r9s' },
  sturm:         { de: 'Sturmtrupp', es: 'Tropa de asalto', arma: 'MP 22 de tambor · granadas · casco de asalto', tier: 1, row: 'A', br: 'inf', coat: C.hech2, helm: 'sturm', pack: 0, gun: 'smg', eq: ['patch', 'collar', 'sturmbags'], gear: { web: true, nades: true }, pose: 'ready', gloves: 1 },
  pionier:       { de: 'Pioniere', es: 'Zapador', arma: 'Pala · pico · mochila de herramientas', tier: 1, row: 'A', br: 'pio', coat: C.hech, helm: 'std', pack: 0, gun: null, eq: ['patch', 'collar', 'pack_pio', 'sling'], gear: { web: true, tools: true }, pose: 'dig', dr: C.ocre, slingGun: 'r9' },
  sani_feld:     { de: 'Feldsanitäter', es: 'Sanitario de campaña', arma: 'Brazalete · bolsa médica · vendajes', tier: 1, row: 'A', br: 'san', coat: C.hech2, helm: 'std', pack: 0, gun: null, eq: ['patch', 'collar', 'medic', 'crossHelm'], gear: { web: true, armband: true, medbag: true }, pose: 'tend', dr: C.sanb },
  nachricht:     { de: 'Nachrichtenpatrouille', es: 'Patrulla de transmisiones', arma: 'Radio de campaña · antena · carrete', tier: 1, row: 'A', br: 'sig', coat: C.hech2, helm: 'std', pack: 0, gun: 'c10', eq: ['patch', 'collar', 'radio', 'reel', 'headset', 'holster'], gear: { web: false }, pose: 'radio', dr: C.sigb },
  offizier:      { de: 'Offiziersgruppe', es: 'Oficial · capote', arma: 'Sable · pistola C10 · prismáticos', tier: 1, row: 'A', br: 'inf', coat: C.hech, helm: 'none', pack: 0, officer: 1, gun: 'c10', eq: ['patch', 'collar', 'capote', 'sabre', 'holster'], gear: { web: false, peak: 0x2e3440, monocle: true, mapcase: true }, rank: 3, pose: 'point' },
  mg_schuetze:   { de: 'MG-Trupp · Schütze', es: 'Tirador de MG 08', arma: 'MG 08 en afuste · pistola enfundada', tier: 2, row: 'B', br: 'inf', coat: C.hech2, helm: 'std', pack: 0, gun: null, eq: ['patch', 'collar', 'goggleshelm', 'gloves'], gear: { web: false, belts: true }, pose: 'mgaim', prop: 'mg08', holsterStat: 1 },
  mg_assistent:  { de: 'MG-Trupp · Gurtzieher', es: 'Asistente de cinta', arma: 'Cinta de 250 · pistola enfundada', tier: 2, row: 'B', br: 'inf', coat: C.hech2, helm: 'std', pack: 1, gun: null, eq: ['patch', 'collar'], gear: { web: true, belts: true }, pose: 'feed', holsterStat: 1 },
  mg_munition:   { de: 'MG-Trupp · Munitionsträger', es: 'Municionador', arma: 'Cajas de cinta · bidón de agua', tier: 2, row: 'B', br: 'inf', coat: C.hech2, helm: 'std', pack: 1, gun: null, eq: ['patch', 'collar', 'gunbag'], gear: { web: true }, pose: 'haul' },
  moerser:       { de: 'Mörsergruppe', es: 'Servidor de mortero', arma: 'Mortero · granadas de mortero', tier: 2, row: 'B', br: 'art', coat: C.hech2, helm: 'std', pack: 0, gun: null, eq: ['patch', 'collar', 'shell'], gear: { web: false }, pose: 'serve', dr: C.ocre },
  geschuetz:     { de: 'Feldgeschütz', es: 'Artillero de campaña', arma: 'Cañón de campaña · cordel de disparo', tier: 2, row: 'B', br: 'art', coat: C.hech, helm: 'std', pack: 0, gun: null, eq: ['patch', 'collar', 'apron'], gear: { web: false }, pose: 'pull', dr: C.ocre },
  panzerabwehr:  { de: 'Panzerabwehr', es: 'Antitanque', arma: 'Panzerfaust · granadas de carga hueca', tier: 2, row: 'B', br: 'inf', coat: C.hech2, helm: 'std', pack: 0, gun: 'pzf', eq: ['patch', 'collar', 'pzfbag', 'gloves'], gear: { web: true }, pose: 'pzf' },
  scharfschuetze:{ de: 'Scharfschützen', es: 'Francotirador', arma: 'Ew-R9 con visor · capucha de camuflaje', tier: 2, row: 'B', br: 'inf', coat: C.hech, helm: 'none', pack: 0, gun: 'r9s', eq: ['patch', 'collar', 'camo', 'hood', 'binoc'], gear: { web: false }, pose: 'crouchaim' },
  sanitaet:      { de: 'Sanität', es: 'Camillero', arma: 'Camilla de lona · brazalete', tier: 2, row: 'B', br: 'san', coat: C.hech2, helm: 'std', pack: 0, gun: null, eq: ['patch', 'collar', 'stretcherRoll', 'crossHelm'], gear: { web: true, armband: true }, pose: 'carryroll', dr: C.sanb },
  funker:        { de: 'Funker', es: 'Radiotelegrafista', arma: 'Radio de campaña · auriculares', tier: 2, row: 'B', br: 'sig', coat: C.hech2, helm: 'std', pack: 0, gun: null, eq: ['patch', 'collar', 'chestradio', 'headset'], gear: { web: false }, pose: 'radio', dr: C.sigb },
  bauleitung:    { de: 'Bauleitung', es: 'Jefe de obras', arma: 'Planos · pala · cuerda', tier: 2, row: 'B', br: 'pio', coat: C.hech, helm: 'none', pack: 0, gun: null, eq: ['patch', 'collar', 'tube'], gear: { web: false, peak: 0x1c1e22 }, pose: 'plans', dr: C.ocre },
  flieger:       { de: 'Flieger', es: 'Aviador', arma: 'Pistola Lugy · chaqueta de cuero', tier: 3, row: 'C', br: 'air', coat: 0x5a3a24, pants: 0x3a3228, helm: 'flight', pack: 0, gun: 'c10', eq: ['jacket', 'scarf', 'wings', 'holster', 'tallboots'], gear: { web: false }, pose: 'saludo', plain: 1, sc: 0xe0d8c0 },
  drachenjaeger: { de: 'Drachenjäger', es: 'Cazador de dracos', arma: 'Ew-MG12 antiaérea · escama en la manga', tier: 3, row: 'C', br: 'air', coat: C.hech, helm: 'std', pack: 0, gun: 'mg12', eq: ['patch', 'collar', 'scale', 'padR', 'goggleshelm', 'gloves'], gear: { web: true, belts: true }, pose: 'aa', dr: C.ocre },
  panzerfahrer:  { de: 'Panzerfahrer', es: 'Tripulante de blindado', arma: 'Mono carbón · casco de cuero · Lugy', tier: 3, row: 'C', br: 'pz', coat: C.carb2, pants: C.carb2, helm: 'pz', pack: 0, gun: 'c10', eq: ['collar', 'kneepads', 'gloves', 'holster'], gear: { web: false }, pose: 'behind', plain: 1, dr: C.gar },
  /* caballería (la monta la hace el módulo caballos) */
  reiter:        { de: 'Reitergruppe', es: 'Jinete de caballería', arma: 'Carabina y sable · casco de caballería', tier: 3, row: '-', br: 'cav', coat: C.hech2, helm: 'cav', pack: 0, gun: 'carb', eq: ['patch', 'collar', 'tallboots', 'spurs', 'sabre'], gear: { web: true }, pose: 'saludo', dr: C.gar, slingGun: 'carb' },
  dragoner:      { de: 'Dragoner', es: 'Dragón (desmonta)', arma: 'Fusil Ew-R9 · sable', tier: 3, row: '-', br: 'cav', coat: C.hech2, helm: 'cav', pack: 1, gun: 'r9', bay: 1, eq: ['patch', 'collar', 'tallboots', 'sabre'], gear: { web: true }, pose: 'atease', dr: C.gar },
  kav_aufklaerer:{ de: 'Kavallerie-Aufklärer', es: 'Explorador a caballo', arma: 'Carabina · prismáticos', tier: 3, row: '-', br: 'cav', coat: C.hech, helm: 'std', pack: 0, gun: 'carb', eq: ['patch', 'collar', 'tallboots', 'binoc'], gear: { web: true }, pose: 'binoc', dr: C.gar },
  schwere_reiter:{ de: 'Schwere Reiter', es: 'Jinete pesado (catafracto)', arma: 'Lanza eléctrica · coraza · sable', tier: 3, row: '-', br: 'cav', coat: C.hech, helm: 'cav', pack: 0, gun: null, eq: ['patch', 'collar', 'cuirass', 'tallboots', 'sabre', 'lance'], gear: { web: false }, pose: 'saludo', dr: C.gar },
  verwundet:     { de: 'Verwundeter', es: 'Herido', arma: 'Maniquí de la Verbandplatz', tier: 0, row: '-', br: 'inf', coat: C.hech2, helm: 'none', pack: 0, gun: null, eq: ['collar'], gear: { web: false }, pose: 'wounded', wound: 1 }
};
const ALIAS = { tanquista: 'panzerfahrer', artillero: 'geschuetz', mortero: 'moerser', jinete: 'reiter', aviador: 'flieger', sanitaeter: 'sani_feld', sanitater: 'sani_feld', nachrichten: 'nachricht', infanterie: 'linie', suboficial: 'uffz', pioneer: 'pionier', gallery: 'linie' };
const resolve = r => ROLES[r] ? r : (ALIAS[r] && ROLES[ALIAS[r]] ? ALIAS[r] : null);
M.kit = function (role, o) {
  const id = resolve(role), c = id && ROLES[id]; if (!c) return null; o = o || {}; const pipe = BR[c.br];
  return { role: id, de: c.de, es: c.es, pipe, branch: c.br, dragon: c.dr || (pipe === C.carb ? C.ocre : C.gar),
    soldier: { coat: c.coat, pants: c.pants || C.pants, hat: 'none', hatC: C.helm, trim: c.officer ? C.ocre : C.ocre, tab: C.gar, rank: c.rank || 0, pack: !!c.pack, officer: !!c.officer, puttee: 0x3a3a36, leather: C.lea },
    gear: Object.assign({ pipe, boots: true }, c.gear), helm: { kind: c.helm, col: c.helm === 'sturm' ? 0x2a2e34 : C.helm }, weapon: c.gun, equip: c.eq.slice(), bayonet: !!c.bay, pose: c.pose, tier: c.tier };
};
M.label = role => { const id = resolve(role) || role, c = ROLES[id]; return c ? { de: c.de, es: c.es, arma: c.arma } : { de: String(role), es: '', arma: '' }; };

/* ---------------------------------------------------------------- fusión por hueso (63 mallas → ~25) y recorte "lean" para figuras congeladas */
const BONES = ['l1', 'l2', 'k1', 'k2', 'b', 'ch', 'hd', 'aR', 'aL', 'eR', 'eL'];
function mergeBones(u, om) {
  let removed = 0;
  for (const bn of BONES) { const bo = u[bn]; if (!bo) continue; const by = new Map();
    for (const m of bo.children) if (m.isMesh && m.material && !m.userData.bay50 && !m.userData.sheath50 && m.children.length === 0 && m.geometry.attributes.uv && m.visible) {
      let key = null; if (m.geometry.attributes.color) key = m.material; else if (om && m.material.isMeshLambertMaterial && !m.material.map && !m.material.vertexColors) key = om;
      if (key) { const a = by.get(key) || []; a.push(m); by.set(key, a); } }
    for (const [mat, ms] of by) { if (ms.length < 2) continue; let nv = 0, ni = 0; for (const m of ms) { nv += m.geometry.attributes.position.count; ni += m.geometry.index.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), idx = nv > 65000 ? new Uint32Array(ni) : new Uint16Array(ni), v = new T.Vector3(), nm = new T.Matrix3(); let vo = 0, io = 0;
      for (const m of ms) { m.updateMatrix(); const g = m.geometry, pa_ = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, ca = g.attributes.color; nm.getNormalMatrix(m.matrix);
        for (let i = 0; i < pa_.count; i++) { v.fromBufferAttribute(pa_, i).applyMatrix4(m.matrix); pos.set([v.x, v.y, v.z], (vo + i) * 3); v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (vo + i) * 3); uv.set([ua.getX(i), ua.getY(i)], (vo + i) * 2); if (ca) col.set([ca.getX(i), ca.getY(i), ca.getZ(i)], (vo + i) * 3); else col.set([m.material.color.r, m.material.color.g, m.material.color.b], (vo + i) * 3); }
        for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.getX(i) + vo; vo += pa_.count; }
      const G_ = new T.BufferGeometry(); G_.setAttribute('position', new T.BufferAttribute(pos, 3)); G_.setAttribute('normal', new T.BufferAttribute(nor, 3)); G_.setAttribute('uv', new T.BufferAttribute(uv, 2)); G_.setAttribute('color', new T.BufferAttribute(col, 3)); G_.setIndex(new T.BufferAttribute(idx, 1)); G_.computeBoundingSphere();
      const nmesh = new T.Mesh(G_, mat); bo.add(nmesh); for (const m of ms) { bo.remove(m); removed++; } removed--; if (ms.some(m => m.userData.k50)) nmesh.userData.k50x = 1; }
  }
  return removed;
}
/* recorte: caras hacia abajo, componentes diminutos hasta entrar en el presupuesto (el resto de la figura queda idéntico) */
function lean(mesh, budget) {
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.index, nv = P.count, nt = I.count / 3;
  const par = new Int32Array(nv); for (let i = 0; i < nv; i++) par[i] = i; const fd = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let t = 0; t < nt; t++) { const a = fd(I.getX(t * 3)), b = fd(I.getX(t * 3 + 1)), c = fd(I.getX(t * 3 + 2)); par[b] = a; par[fd(c)] = a; }
  const bb = new Map(); for (let i = 0; i < nv; i++) { const r = fd(i); let o = bb.get(r); if (!o) bb.set(r, o = { x0: 1e9, y0: 1e9, z0: 1e9, x1: -1e9, y1: -1e9, z1: -1e9, n: 0, dn: 0 }); o.x0 = Math.min(o.x0, P.getX(i)); o.x1 = Math.max(o.x1, P.getX(i)); o.y0 = Math.min(o.y0, P.getY(i)); o.y1 = Math.max(o.y1, P.getY(i)); o.z0 = Math.min(o.z0, P.getZ(i)); o.z1 = Math.max(o.z1, P.getZ(i)); o.n++; }
  const keepT = new Uint8Array(nt).fill(1); let verts = nv;
  const down = new Uint8Array(nv); for (let i = 0; i < nv; i++) if (N.getY(i) < -.6) down[i] = 1;
  for (let t = 0; t < nt; t++) if (down[I.getX(t * 3)] && down[I.getX(t * 3 + 1)] && down[I.getX(t * 3 + 2)]) keepT[t] = 0;
  const used = () => { const s = new Uint8Array(nv); let c = 0; for (let t = 0; t < nt; t++) if (keepT[t]) for (let k = 0; k < 3; k++) { const v = I.getX(t * 3 + k); if (!s[v]) { s[v] = 1; c++; } } return [s, c]; };
  let [, cnt] = used();
  if (cnt > budget) { const list = [...bb.entries()].map(([r, o]) => [r, Math.max(o.x1 - o.x0, o.y1 - o.y0, o.z1 - o.z0)]).sort((a, b) => a[1] - b[1]); const drop = new Set();
    for (const [r, sz] of list) { if (cnt <= budget || sz > .075) break; drop.add(r); cnt -= bb.get(r).n * .82; }
    for (let t = 0; t < nt; t++) if (drop.has(fd(I.getX(t * 3)))) keepT[t] = 0; }
  const [sv, c2] = used(), map = new Int32Array(nv).fill(-1); let k = 0; for (let i = 0; i < nv; i++) if (sv[i]) map[i] = k++;
  const pos = new Float32Array(k * 3), nor = new Float32Array(k * 3), uv = new Float32Array(k * 2), cl = g.attributes.color ? new Float32Array(k * 3) : null, idx = [];
  for (let i = 0; i < nv; i++) if (map[i] >= 0) { const o = map[i]; pos[o * 3] = P.getX(i); pos[o * 3 + 1] = P.getY(i); pos[o * 3 + 2] = P.getZ(i); nor[o * 3] = N.getX(i); nor[o * 3 + 1] = N.getY(i); nor[o * 3 + 2] = N.getZ(i); if (g.attributes.uv) { uv[o * 2] = g.attributes.uv.getX(i); uv[o * 2 + 1] = g.attributes.uv.getY(i); } if (cl) { cl[o * 3] = g.attributes.color.getX(i); cl[o * 3 + 1] = g.attributes.color.getY(i); cl[o * 3 + 2] = g.attributes.color.getZ(i); } }
  for (let t = 0; t < nt; t++) if (keepT[t]) idx.push(map[I.getX(t * 3)], map[I.getX(t * 3 + 1)], map[I.getX(t * 3 + 2)]);
  const ng = new T.BufferGeometry(); ng.setAttribute('position', new T.BufferAttribute(pos, 3)); ng.setAttribute('normal', new T.BufferAttribute(nor, 3)); ng.setAttribute('uv', new T.BufferAttribute(uv, 2)); if (cl) ng.setAttribute('color', new T.BufferAttribute(cl, 3));
  ng.setIndex(new T.BufferAttribute(k > 65000 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); ng.computeBoundingSphere(); mesh.geometry.dispose(); mesh.geometry = ng; return k;
}

/* ---------------------------------------------------------------- poses instantáneas y acciones de npcAnim11 */
const PD = { L1: 0, L2: 0, K1: 0, K2: 0, AR: -.15, AL: -.15, ER: -.2, EL: -.2, ARY: 0, ALY: 0, BY: .8, BX: 0, HX: 0, HY: 0 };
const KL = { L1: -1.45, L2: .12, K1: 1.45, K2: 1.7, BY: .5 }, CR = { L1: -1.2, L2: -.35, K1: 1.5, K2: 1.7, BY: .45 };
const ACTS = M.acts, mv = n => HYP(n.vx || 0, n.vz || 0);
const walk = (n, t, amp) => { if (mv(n) < .3) return null; const ph = t * 9, a = amp || .55; return { L1: sin(ph) * a, L2: -sin(ph) * a, K1: Math.max(0, sin(ph + 1.4)) * .8, K2: Math.max(0, sin(ph + 4.5)) * .8 }; };
function prop(n, name, on) {
  const d = PROP[name]; if (!d) return null; const u = n.u, bone = u[d.bone]; if (!bone) return null; n.pr50 = n.pr50 || {}; let m = n.pr50[name];
  if (!m) { m = n.pr50[name] = new T.Mesh(geo('prop_' + name, d.fn), VCM); m.userData.k50 = 1; m.position.set(d.pos[0], d.pos[1], d.pos[2]); m.rotation.set(d.rot[0], d.rot[1], d.rot[2]); bone.add(m); }
  m.visible = on !== false; if (on !== false && (d.bone === 'mR' || d.bone === 'mL') && n.gun50) { n.gun50.visible = false; n.gunH50 = true; } return m;
}
function dropProps(n) { if (n.pr50) for (const k in n.pr50) n.pr50[k].visible = false; if (n.gunH50 && n.gun50) { n.gun50.visible = true; n.gunH50 = false; } if (n.holdG50) { n.holdG50 = false; const g = n.gun50 || n.u.mR.children.find(c => c.isMesh || c.isGroup); if (g) g.rotation.set(0, 0, 0); } }
function holdGun(n, pitch) { const u = n.u, g = n.gun50; if (!g) return; n.holdG50 = true; g.rotation.set(-PI / 2 - (u.aR.rotation.x + u.eR.rotation.x) + (pitch || 0), 0, 0); g.position.set(0, 0, 0); }
const defAct = (name, fn, enter, leave) => { fn.enter = enter; fn.leave = leave || dropProps; ACTS[name] = fn; return fn; };
/* cavar: palada con cuerpo inclinado */
defAct('dig', (n, u, t) => { const p = (sin(t * 3.3) + 1) / 2, w = walk(n, t); return Object.assign({ L1: -.4, L2: .3, K1: .55, K2: .2, BY: .72, BX: .62 - .34 * p, AR: -1.0 - .5 * p, ER: -.5 - .4 * p, ARY: -.1, AL: -1.15 - .35 * p, EL: -.55 - .35 * p, ALY: .25, HX: .25 }, w || {}); }, (n) => { prop(n, 'shovel'); });
/* cargar sacos: un saco al hombro; si se mueve camina inclinado */
defAct('sacks', (n, u, t) => { const w = walk(n, t, .45) || { L1: Math.sin(t * 1.1) * .03 }; return Object.assign({ BX: .22, BY: .78, AR: -2.55, ER: -2.3, ARY: .35, AL: -.5, EL: -.6, HY: .12, HX: .12 }, w); }, (n) => { prop(n, 'sack'); });
defAct('sacks2', (n, u, t) => { const w = walk(n, t, .4) || {}; return Object.assign({ BX: -.1, BY: .78, AR: -1.2, ER: -1.0, ARY: .55, AL: -1.2, EL: -1.0, ALY: -.55, HX: .1 }, w); }, (n) => { prop(n, 'sack2'); });
/* saludo con la mano (cada 4 s sube, sostiene y baja) */
defAct('saludo', (n, u, t) => { const c = t % 4.5, up = c < .5 ? c / .5 : c < 2.4 ? 1 : c < 2.9 ? 1 - (c - 2.4) / .5 : 0; return { AR: -.15 - up * 2.4, ER: -.2 - up * 1.9, ARY: up * .55, HY: up * .08, BY: .8 }; });
/* presentar armas: fusil vertical delante del pecho, taloneando */
defAct('present', (n, u, t) => ({ AR: -1.1, ER: -.55, ARY: .12, AL: -1.0, EL: -.9, ALY: -.4, BY: .8, HX: -.03 }), (n) => { n.hidB50 = true; try { if (window.BAY50 && BAY50.state(n) !== 'sheathed') BAY50.unfix(n); } catch (e) {} const g = n.gun50 || n.u.mR.children.find(c => c.isMesh && !c.userData.bay50 && !c.userData.sheath50); if (g) { n.pgun50 = g; } },
  (n) => { n.pgun50 && n.pgun50.rotation.set(0, 0, 0); n.pgun50 && n.pgun50.position.set(0, 0, 0); n.pgun50 = null; });
/* atender herido: rodilla en tierra y manos que vendan */
defAct('tend', (n, u, t) => Object.assign({}, KL, { BY: .52, BX: .55, AR: -1.15 + sin(t * 5) * .22, ER: -.7, AL: -1.0 + sin(t * 5 + 1.6) * .2, EL: -.6, ALY: -.3, ARY: .2, HX: .3, HY: sin(t * .7) * .12 }), (n) => { prop(n, 'bandage'); });
/* camilla (cargar): manos abajo agarrando los mangos; camina al compás */
defAct('carry', (n, u, t) => { const w = walk(n, t, .42) || {}; return Object.assign({ BX: .06, BY: .78, AR: -.48, ER: -.35, AL: -.48, EL: -.35, ARY: .05, ALY: -.05 }, w); });
ACTS.stretch = ACTS.carry;
/* prismáticos */
defAct('binoc', (n, u, t) => ({ AR: -1.5, ER: -2.05, ARY: .42, AL: -1.5, EL: -2.05, ALY: -.42, BY: .8, HX: -.04, HY: sin(t * .35) * .35 }), (n) => { prop(n, 'binoc'); });
/* radio: auricular al oído y la otra mano sintonizando */
defAct('radio', (n, u, t) => ({ AR: -1.6, ER: -2.2, ARY: .55, AL: -1.0 + sin(t * 1.3) * .04, EL: -1.0, ALY: -.2, HY: .1, HX: .05, BY: .8 }), (n) => { prop(n, 'handset'); });
/* servidor de mortero: levanta la granada, la suelta en el tubo (ciclo de 5 s) */
defAct('serve', (n, u, t) => { const c = (t % 5) / 5, lift = c < .45 ? c / .45 : c < .6 ? 1 : 0, ear = c > .62 && c < .86 ? 1 : 0; return Object.assign({ BX: .15 + (1 - lift) * .1, L1: -.25, L2: .2, K1: .4, K2: .1, AR: -.8 - lift * 1.0 + ear * -1.2, ER: -.9, ARY: .3, AL: -.8 - lift * 1.0 - ear * .9, EL: -.9, ALY: -.3 }); }, (n) => { prop(n, 'shell'); });
/* asistente de cinta: en cuclillas, la mano izquierda guía la cinta mientras la derecha sostiene la caja */
defAct('feed', (n, u, t) => Object.assign({}, CR, { AL: -1.3 + sin(t * 2.6) * .08, EL: -.8, ALY: -.5, AR: -.8, ER: -1.0, ARY: .25, BX: .2, HY: -.2 }), (n) => { prop(n, 'belt'); prop(n, 'ammo'); });
/* herido en el suelo: boca arriba, respira, una mano en el vientre; si lo arrastran, brazos laxos */
const woundPose = (n, u, t) => ({ L1: -.1, L2: -.5, K1: .1, K2: .9, AR: n.drag50 ? -2.7 : -.5, ER: n.drag50 ? -.1 : -1.4, ARY: n.drag50 ? .1 : .5, AL: n.drag50 ? -2.7 : -.15, EL: -.2, ALY: n.drag50 ? -.1 : 0, BY: .8, BX: 0, HX: -.45 + sin(t * 1.4) * .04, HY: sin(t * .5) * .25, grx: -1.5, gy: .22 + sin(t * 1.4) * .006 });
defAct('wounded', woundPose, (n) => { if (n.hurt50) n.hurt50.visible = true; });
ACTS.carryw = woundPose;
/* poses de galería / instructor (también usables como actos) */
defAct('atease', (n, u, t) => ({ AR: -.35, ER: -.15, AL: -.2, EL: -.2, BY: .8 }), (n) => { holdGun(n, 0); const g = n.gun50; if (g) { g.rotation.set(PI, 0, 0); g.position.set(0, -.15, .12); n.holdG50 = true; } });
defAct('whistle', (n, u, t) => ({ AR: -2.0, ER: -2.3, ARY: .3, AL: -1.1, EL: -.3, ALY: -.3, HX: .06, HY: .1, BY: .8 }));
defAct('throw', (n, u, t) => { const c = (t % 3.2) / 3.2, wind = c < .5 ? c / .5 : 1 - Math.min(1, (c - .5) / .12); return { BX: -.18 + (1 - wind) * .25, L1: .3, L2: -.25, K1: .2, AR: .6 + wind * 1.7 - (1 - wind) * 2.0, ER: -.2 - wind * .6, ARY: 0, AL: -1.0, EL: -.5, ALY: -.4, HX: .1 }; }, (n) => { prop(n, 'stick'); });
defAct('ready', (n, u, t) => ({ L1: -.35, L2: .25, K1: .5, K2: .2, BY: .73, BX: .2, AR: -1.2, ER: -.6, ARY: .15, AL: -1.1, EL: -.35, ALY: -.55, HY: sin(t * .5) * .1 }), (n) => { holdGun(n, .45); }, (n) => { n.gun50 && n.gun50.rotation.set(0, 0, 0); n.holdG50 = false; });
defAct('pzf', (n, u, t) => ({ AR: -1.55, ER: -.8, ARY: .1, AL: -1.0, EL: -.5, ALY: -.5, BX: .05, HY: -.12 }), (n) => { const g = n.gun50; if (g) { u_(n).ch.add(g); g.position.set(-.28, .76, .1); g.rotation.set(0, 0, 0); n.pzf50 = true; } }, (n) => { const g = n.gun50; if (g && n.pzf50) { n.u.mR.add(g); g.position.set(0, 0, 0); n.pzf50 = false; } });
defAct('mgaim', (n, u, t) => Object.assign({}, KL, { L1: -1.3, K1: 1.3, L2: .25, K2: 1.6, BY: .52, BX: .3, AR: -1.3, ER: -.3, ARY: .2, AL: -1.3, EL: -.3, ALY: -.2, HY: sin(t * .4) * .1 }));
defAct('haul', (n, u, t) => { const w = walk(n, t, .4) || {}; return Object.assign({ BX: .14, BY: .76, AR: -.2, ER: -.25, AL: -.2, EL: -.25, ARY: -.08, ALY: .08 }, w); }, (n) => { prop(n, 'ammo'); prop(n, 'ammoL'); });
defAct('pull', (n, u, t) => { const c = (t % 4) / 4, p = c < .5 ? 0 : Math.min(1, (c - .5) / .08); return { L1: .3, L2: -.4, K1: .15, K2: .3, BX: -.1 + p * .25, AR: .5 - p * .1, ER: -.8, ARY: -.4, AL: -2.5, EL: -1.9, ALY: .25, HY: .4 }; }, (n) => { prop(n, 'rope'); });
defAct('plans', (n, u, t) => ({ AR: -1.1, ER: -.9, ARY: .3, AL: -1.1, EL: -.9, ALY: -.3, HX: .3, BX: .08 }), (n) => { prop(n, 'sheet'); });
defAct('aa', (n, u, t) => ({ L1: -.3, L2: .3, K1: .4, K2: .2, BX: -.2, AR: -1.7, ER: -.4, ARY: .12, AL: -1.5, EL: -.35, ALY: -.5, HX: -.25 }), (n) => { holdGun(n, -.55); }, (n) => { n.gun50 && n.gun50.rotation.set(0, 0, 0); n.holdG50 = false; });
defAct('carryroll', (n, u, t) => { const w = walk(n, t, .45) || {}; return Object.assign({ AR: -2.6, ER: -1.9, ARY: .3, AL: -.2, EL: -.3, BX: .04 }, w); });
defAct('point2', (n, u, t) => ({ AR: -1.5, ARY: -.2, ER: -.05, AL: .25, EL: -.6 }));
function u_(n) { return n.u; }
const ALIAS_ACT = { cavar: 'dig', sacos: 'sacks', saludo2: 'saludo', presentar: 'present', atender: 'tend', camilla: 'carry', prismaticos: 'binoc', cargar: 'sacks' };
for (const k in ALIAS_ACT) ACTS[k] = ACTS[ALIAS_ACT[k]];
/* envoltorio de npcAnim11: las acciones EIS pisan la pose; el resto sigue la cadena (v21 → v27 → v29 → v32 → LOCO50) */
{ const _na = npcAnim11;
  npcAnim11 = function (n, dt) {
    const a = n.act, f = ACTS[a];
    if (n.a50 !== a) { const pf = n.a50 && ACTS[n.a50]; if (pf && pf.leave && pf !== f) { try { pf.leave(n, n.u); } catch (e) {} } n.a50 = a; if (f && f.enter) { try { f.enter(n, n.u); } catch (e) { E.err.n++; E.err.last = 'act.' + a + ': ' + e.message; } } }
    if (!f) return _na(n, dt);
    const u = n.u, t = (n.t += dt), k = Math.min(1, dt * 7), bl = (x, y) => x + (y - x) * k, p = Object.assign({}, PD, f(n, u, t, k));
    u.l1.rotation.x = bl(u.l1.rotation.x, p.L1); u.l2.rotation.x = bl(u.l2.rotation.x, p.L2); u.k1.rotation.x = bl(u.k1.rotation.x, p.K1); u.k2.rotation.x = bl(u.k2.rotation.x, p.K2);
    u.aR.rotation.x = bl(u.aR.rotation.x, p.AR); u.aL.rotation.x = bl(u.aL.rotation.x, p.AL); u.aR.rotation.y = bl(u.aR.rotation.y, p.ARY); u.aL.rotation.y = bl(u.aL.rotation.y, p.ALY);
    u.eR.rotation.x = bl(u.eR.rotation.x, p.ER); u.eL.rotation.x = bl(u.eL.rotation.x, p.EL); u.b.position.y = bl(u.b.position.y, p.BY); u.b.rotation.x = bl(u.b.rotation.x, p.BX);
    u.hd.rotation.x = bl(u.hd.rotation.x, p.HX); u.hd.rotation.y = bl(u.hd.rotation.y, p.HY);
    if (p.grx !== undefined) { n.g.rotation.x = bl(n.g.rotation.x, p.grx); n.g.position.y = bl(n.g.position.y, p.gy || 0); } else if (n.g.rotation.x) { n.g.rotation.x *= .8; if (Math.abs(n.g.rotation.x) < .02) n.g.rotation.x = 0; n.g.position.y = 0; }
    if (n.holdG50 && (a === 'ready' || a === 'aa')) holdGun(n, a === 'ready' ? .45 : -.55);
  };
}
function setPose(n, act, t) { n.act = act; n.t = (t || 0) - 1; n.vx = n.vz = 0; npcAnim11(n, 1); n.t = (t || 0); }

/* ---------------------------------------------------------------- BAY50 (bayoneta S 98/05 de Eisenmark) */
M.bayonet = function (n, on) { if (!window.BAY50) return false; n.fac50 = 'eisen'; BAY50.mark(n, true); return on === false ? BAY50.unfix(n) : BAY50.fix(n); };

/* ---------------------------------------------------------------- make */
let UID = 1;
const own = n => { const m = VCM.clone(); n.g.traverse(o => { if (o.isMesh && o.material === VCM) o.material = m; }); n.mat50 = m; };   /* material propio por soldado (el frenesí tiñe materiales) */
M.make = function (role, o) {
  o = o || {}; const id = resolve(role), cfg = id && ROLES[id]; if (!cfg) return null;
  const seed = o.seed !== undefined ? o.seed : (UID++ * 7919 + 13), rn = rng(seed), kit = M.kit(id), S = kit.soldier, stat = o.stat === true;
  const jit = c => shade(c, .93 + rn() * .14);
  const n = npc11(o.x || 0, o.z || 0, { name: o.name || cfg.de, hat: 'none', coat: jit(S.coat), rank: S.rank, pack: S.pack, officer: S.officer, face: (rn() * 5) | 0, act: 'idle', f: o.ry || 0, sp: o.sp });
  const u = n.u, g = n.g; n.role = id; n.fac50 = 'eisen'; n.seed50 = seed; n.lv = level;
  if (cfg.plain) { for (const b of [u.ch, u.aR, u.aL, u.eR, u.eL]) for (const m of b.children) if (m.isMesh && m.material !== VCM && !m.userData.k50) m.material = VCM; g.traverse(m => { if (m.isMesh && m.material && m.material.map && m.material !== VCM && m.geometry.attributes.uv && !m.geometry.attributes.color) m.visible = false; }); }
  if (S.pants !== C.pants) { recolor(g, C.pants, S.pants, .16); }
  if (cfg.plain && cfg.coat !== undefined) { /* mono / chaqueta: sin guerrera textil */ }
  if (cfg.helm === 'cav' || cfg.eq.indexOf('tallboots') >= 0) recolor(g, 0x3a3a36, 0x1a120c, .2);
  g.traverse(m => { if (m.isMesh && m.geometry.attributes.uv && !m.geometry.attributes.color && m !== undefined && m.material && m.material !== VCM && m.material.map && !m.userData.k50 && cfg.plain) m.visible = false; });
  const cx = { rn, pipe: kit.pipe, dr: kit.dragon, cv: (rn() * 4) | 0, coatC: shade(S.coat, .85), sc: cfg.sc || pick(rn, [0x6a6a50, C.sand, 0x5a5a5e, C.gar]), cfg };
  gear20(g, Object.assign({}, kit.gear, { boots: true }));
  /* casco: variante anti-clones (liso / banda / correas / camuflaje) */
  /* [cascos_gw] Stahlhelm de la Gran Guerra (recursos/cascos) para el casco de línea y el de asalto */
  const GW = window.CASCOS_GW, gwK = kit.helm.kind === 'std' || kit.helm.kind === 'sturm';
  if (gwK && GW && GW.listo) { const hm = GW.poner(u.hd, kit.helm.col && kit.helm.col !== C.helm ? Object.assign({}, GW.PALETAS.eisenmark, { base: kit.helm.col }) : 'eisenmark', { semilla: 1 + ((rn() * 4) | 0), sucio: kit.helm.kind === 'sturm' ? .75 : .5 }); if (hm) { hm.userData.k50 = 1; hm.name = 'cascoGW'; (n.k50 = n.k50 || []).push(hm); hm.rotation.z = (rn() - .5) * .08; } }
  else if (kit.helm.kind !== 'none') { const hv = cfg.hv !== undefined ? cfg.hv : (rn() < .35 ? 0 : 1 + ((rn() * 3) | 0)); const hm = put(n, u.hd, 'helm|' + kit.helm.kind + '|' + (kit.helm.col | 0) + '|' + hv + '|' + kit.pipe + '|' + kit.dragon, q => helmQ(q, kit.helm.kind, kit.helm.col, hv, kit.pipe, kit.dragon)); hm.rotation.z = (rn() - .5) * .08; hm.rotation.x = (rn() - .5) * .06; }
  for (const e of kit.equip) { const f = EQ[e]; if (f && (e !== 'holster' || !(o.M && cfg.holsterStat))) { try { f(n, u, cx); } catch (er) { E.err.n++; E.err.last = 'eq.' + e + ': ' + er.message; } } }
  /* variación: pañuelo, hombreras sucias, tamaño y porte */
  if (!cfg.officer && cfg.helm !== 'flight' && rn() < .22 && cfg.eq.indexOf('scarf') < 0) EQ.scarf(n, u, cx);
  g.scale.multiplyScalar(.97 + rn() * .06); n.gait50 = .9 + rn() * .2;
  /* arma en mano */
  if (cfg.gun && cfg.gun !== 'stick') setGun(n, cfg.gun === 'pzf' ? 'pzf' : cfg.gun);
  if (cfg.gun === 'stick') { n.gun50 = null; }
  if (cfg.slingGun && n.sling50 && cfg.slingGun !== 'r9') { /* fusil terciado con visor / carabina */ }
  if (cfg.bay) { n.fac50 = 'eisen'; if (window.BAY50) BAY50.mark(n, true); }
  if (cfg.wound) EQ_wound(n, u);
  if (o.M && window.MG50 && (id === 'mg_schuetze' || id === 'mg_assistent' || id === 'mg_munition')) MG50.crew(o.M, n, id === 'mg_schuetze' ? 'op' : 'ld');
  /* colocación y acción */
  g.position.set(o.x || 0, o.y || 0, o.z || 0); g.rotation.y = o.ry || 0; n.f = o.ry || 0;
  if (!stat) { own(n); if (o.act) n.act = o.act; else n.act = cfg.pose === 'whistle' || cfg.pose === 'wounded' ? 'idle' : 'idle'; mergeBones(u, n.mat50); if (o.gunPose !== false && o.act === undefined) n.act = 'idle'; return n; }
  /* figura de galería congelada: pose característica, bayoneta calada, 1 malla */
  return freeze(n, cfg, kit, o);
};
function EQ_wound(n, u) {
  n.hurt50 = put(n, u.ch, 'blood', q => { pBox(q, .26, .22, .02, 0x4a0e14, .12, .18, .206); pBox(q, .14, .16, .022, 0x5e1218, .14, .12, .208); pBox(q, .2, .1, .02, 0x4a0e14, -.1, -.0, .205); });
  n.bnd50 = put(n, u.ch, 'bndg', q => { pBox(q, .3, .08, .24, 0xe8e4dc, .1, .12, 0); pBox(q, .3, .08, .24, 0xdcd6c6, .1, .22, 0); pBox(q, .05, .14, .02, 0xe8e4dc, .22, .02, .2); }); n.bnd50.visible = false;
}
function freeze(n, cfg, kit, o) {
  const u = n.u, g = n.g, id = n.role, pose = o.pose || cfg.pose;
  g.position.set(0, 0, 0); g.rotation.set(0, 0, 0);
  if (cfg.bay) { try { M.bayonet(n, true); for (let i = 0; i < 90 && BAY50.state(n) !== 'fixed'; i++) { n.act = 'idle'; npcAnim11(n, .05); } } catch (e) {} }
  if (pose === 'atease' || pose === 'idle') { for (let i = 0; i < 24; i++) { n.act = 'idle'; npcAnim11(n, .05); } if (pose === 'atease') { if (n.gun50) { n.act = 'atease'; setPose(n, 'atease', 0); } } }
  else if (pose === 'crouchaim') { for (let i = 0; i < 30; i++) { n.act = 'crouchaim'; npcAnim11(n, .05); } }
  else { if (ACTS[pose] && ACTS[pose].enter) { /* enter lo dispara el envoltorio */ } setPose(n, pose, pose === 'throw' ? 1.5 : pose === 'serve' ? 1.6 : pose === 'saludo' ? 1.2 : pose === 'pull' ? 3.0 : .8); if (cfg.prop === 'mg08') { const m = new T.Mesh(geo('mg08lite', MG08), VCM); m.userData.k50 = 1; m.position.set(0, .0, .62); g.add(m); } }
  if (cfg.holsterStat) put(n, u.b, 'holC10', q => { pBox(q, .09, .2, .15, 0x1a120c, 0, -.1, 0); pBox(q, .095, .03, .16, 0x2a1a0e, 0, 0, 0); pBox(q, .02, .1, .03, C.steel, 0, .04, -.06); }).position.set(-.31, .02, .04);
  if (o.plinth !== false) { const m = new T.Mesh(geo('plinth', q => { pCyl(q, .62, .66, .12, 0x3a3e44, 0, .06, 0, 0, 0, 0, 8); pCyl(q, .5, .52, .03, C.carb2, 0, .135, 0, 0, 0, 0, 8); pBox(q, .3, .015, .05, C.ocre2, 0, .152, .46); }), VCM); m.userData.k50 = 1; m.scale.setScalar(1 / g.scale.x); g.add(m); m.position.y = -.0; g.position.y = 0; n.plinth50 = m; }
  g.visible = true; for (const m of n.k50 || []) if (m.userData.hid) m.visible = false;
  const lift = o.plinth !== false ? .15 : 0; if (lift) for (const b of g.children) if (b !== n.plinth50) b.position.y += 0;
  g.updateMatrixWorld(true);
  if (n.pr50) for (const k in n.pr50) { /* sólo lo que la pose dejó visible */ }
  g.traverse(m => { if (m.isMesh && m.material && m.material !== VCM && !m.geometry.attributes.color) m.visible = false; });
  const b = E.bake(g, { flat: true }); const fm = b.children[0]; let nv = 0; if (fm) { nv = lean(fm, det() === 0 ? 2500 : 5200); fm.material = VCM.clone(); }
  /* sacar al NPC temporal del mundo */
  scene.remove(g); const i = NPC11.indexOf(n); if (i >= 0) NPC11.splice(i, 1);
  b.userData = { role: id, lbl: cfg.de, gl: cfg.es + ' · ' + cfg.arma, verts: nv, tier: cfg.tier, row: cfg.row, baked: true, fig50: true };
  b.rotation.y = o.ry || 0; b.position.set(o.x || 0, o.y || 0, o.z || 0); b.scale.copy(g.scale);
  if (o.add !== false) scene.add(b); return b;
}
M.cost = function (role) {   /* vértices y mallas por soldado: animado (fusionado) y figura congelada */
  const id = resolve(role); if (!id) return null; const n = M.make(id, { x: X + 9000, z: 9000 }); let v = 0, m = 0; n.g.traverse(o => { if (o.isMesh && o.geometry.attributes.position) { m++; v += o.geometry.attributes.position.count; } });
  scene.remove(n.g); const i = NPC11.indexOf(n); if (i >= 0) NPC11.splice(i, 1);
  const f = M.make(id, { stat: true, x: X + 9000, z: 9000, add: false }); let fv = 0, fm = 0; f.traverse(o => { if (o.isMesh) { fm++; fv += o.geometry.attributes.position.count; } });
  return { role: id, animVerts: v, animMeshes: m, frozenVerts: fv, frozenMeshes: fm };
};

/* ---------------------------------------------------------------- instructores con nombre */
const NAMED = {
  reuss:   { name: 'Hauptmann Reuss', role: 'offizier', a: 'offiziersschule' }, halm: { name: 'Sanitätsfeldwebel Halm', role: 'sani_feld', a: 'verbandplatz', act: 'idle' },
  hartwig: { name: 'Feldwebel Hartwig', role: 'pionier', a: 'pionierdepot', act: 'dig' }, lindner: { name: 'Cabo Lindner', role: 'mg_schuetze', a: 'mgnest' },
  kovac:   { name: 'Oberleutnant Kovač', role: 'offizier', a: 'moertergrube', helmCol: C.brick }, roth: { name: 'Feldwebel Roth', role: 'panzerfahrer', a: 'panzerpark' },
  varga:   { name: 'Rittmeister Varga', role: 'schwere_reiter', a: 'picadero', act: 'saludo' }, adler: { name: 'Oberleutnant Adler', role: 'flieger', a: 'flakstand' },
  funker:  { name: 'Funker', role: 'funker', a: 'beobachtung', act: 'radio' }
};
const LOOK = [], NT = {};
function nameTag(n, text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 40; const x = c.getContext('2d');
  x.fillStyle = 'rgba(28,30,34,.82)'; x.fillRect(0, 0, 256, 40); x.strokeStyle = '#7a1a24'; x.lineWidth = 3; x.strokeRect(1, 1, 254, 38); x.fillStyle = '#e0c070'; x.font = 'bold 20px sans-serif'; x.textAlign = 'center'; x.fillText(text, 128, 27);
  const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true })); s.scale.set(1.5, .24, 1); s.position.y = 2.25; s.visible = false; n.g.add(s); n.tag50 = s; return s;
}
M.named = function (id, o) {
  o = o || {}; const d = NAMED[id]; if (!d) return null;
  if (id === 'koller' || id === 'koller') { if (typeof KOL !== 'undefined' && KOL) { LOOK.push(KOL); return KOL; } return null; }
  if (NT[id] && NT[id].g.parent) return NT[id];
  const a = E.abs(d.a) || { x: X, z: 0, d: 0 }, n = M.make(d.role, { x: o.x !== undefined ? o.x : a.x, z: o.z !== undefined ? o.z : a.z + a.d / 2 + 2, ry: o.ry || 0, name: d.name, act: d.act });
  if (!n) return null; n.act = o.act || d.act || 'idle'; n.keep = 1; n.eis = 1; n.id50 = id; n.look = true; nameTag(n, d.name); LOOK.push(n); NT[id] = n; return n;
};
/* ---------------------------------------------------------------- herido y camilla */
const WND = [];
M.wounded = function (x, z, o) {
  const n = M.make('verwundet', Object.assign({ x, z, name: 'Herido', ry: PI }, o || {})); if (!n) return null; n.act = 'wounded'; n.keep = 1; n.eis = 1; n.prog50 = 0;
  n.carry = function (on) { n.drag50 = on !== false; n.carrying = n.drag50; if (n.carrying && n.onStr) n.unload(); };
  n.bandage = function (p) { n.prog50 = Math.max(0, Math.min(1, p)); if (n.bnd50) n.bnd50.visible = p > .3; if (n.hurt50) n.hurt50.visible = p < .7; };
  WND.push(n); return n;
};
const STR = [];
M.stretcher = function (x, z, o) {
  o = o || {}; const g = typeof mkStretcher29 === 'function' ? mkStretcher29() : new T.Group(); g.position.set(x, .12, z); g.rotation.y = o.ry || 0;
  const s = { g, patient: null, bearers: [], dest: null, cb: null };
  s.load = w => { if (!w) return; s.patient = w; w.onStr = s; w.drag50 = false; w.carrying = false; scene.remove(w.g); g.add(w.g); w.g.position.set(0, .2, -.75); w.g.rotation.set(-1.5, PI, 0); w.g.updateMatrixWorld(true); if (w.hp !== undefined) w.hp = w.hp; w.unload = () => s.unload(); };
  s.unload = () => { const w = s.patient; if (!w) return; const p = new T.Vector3(); w.g.getWorldPosition(p); g.remove(w.g); scene.add(w.g); w.g.position.set(p.x + 1.3, 0, p.z); w.g.rotation.set(0, PI, 0); w.onStr = null; s.patient = null; };
  s.crew = () => { if (s.bearers.length) return s.bearers; for (const k of [-1, 1]) { const b = M.make('sanitaet', { x: x, z: z + k * 1.55, ry: 0, act: 'carry' }); b.act = 'carry'; b.keep = 1; b.eis = 1; s.bearers.push(b); } return s.bearers; };
  s.carryTo = (dx, dz, cb) => { s.dest = [dx, dz]; s.cb = cb || null; g.position.y = .8; s.crew(); };
  s.update = dt => { const p = g.position; if (s.dest) { const ex = s.dest[0] - p.x, ez = s.dest[1] - p.z, d = HYP(ex, ez); if (d < .3) { s.dest = null; g.position.y = .12; for (const b of s.bearers) { b.vx = b.vz = 0; } if (s.cb) { const f = s.cb; s.cb = null; f(s); } } else { const sp = 1.7; p.x += ex / d * sp * dt; p.z += ez / d * sp * dt; g.rotation.y = Math.atan2(ex, ez); for (const b of s.bearers) { b.vx = ex / d * sp; b.vz = ez / d * sp; } } }
    if (s.bearers.length) { const sy = Math.sin(g.rotation.y), cy = Math.cos(g.rotation.y); s.bearers.forEach((b, i) => { const k = i ? 1 : -1; b.g.position.set(p.x + sy * 1.55 * k, 0, p.z + cy * 1.55 * k); b.g.rotation.y = g.rotation.y; }); } };
  STR.push(s); return s;
};
/* ---------------------------------------------------------------- galería del Ehrenhof */
const GROWS = [['A', ['linie', 'uffz', 'grenadier', 'jaeger', 'sturm', 'pionier', 'sani_feld', 'nachricht', 'offizier'], -27, 3.6], ['B', ['mg_schuetze', 'mg_assistent', 'mg_munition', 'moerser', 'geschuetz', 'panzerabwehr', 'scharfschuetze', 'sanitaet', 'funker', 'bauleitung'], -33, 3.2], ['C', ['flieger', 'drachenjaeger', 'panzerfahrer'], -39, 4.5]];
const GAL = [];
function slots() {
  const C_ = E.mod.campo; if (C_ && C_.ehrenhofSlots) { try { const s = C_.ehrenhofSlots(); if (s && s.length) return s.map(q => Object.assign({ abs: 1, y: .44 }, q)); } catch (e) {} }
  const S = []; for (const [, rl, z, sp] of GROWS) { const ids = rl.filter(r => r !== 'uffz'); ids.forEach((r, i) => S.push({ role: r, x: X + 30 + (i - (ids.length - 1) / 2) * sp, z, ry: 0 })); } return S;
}
M.gallery = function () {
  if (GAL.length) return GAL; const sl = slots();
  for (const s of sl) { const r = resolve(s.role) || s.role; const f = M.make(r, { stat: true, x: s.x, z: s.z, y: s.y || 0, ry: s.ry || 0, plinth: !s.abs, seed: 1000 + GAL.length * 17 }); if (!f) continue; f.userData.slot = s; GAL.push(f); if (!s.abs && typeof obst !== 'undefined') obst.push({ x: f.position.x, z: f.position.z, r: .5 }); }
  return GAL;
};
let cullT = 0;
M.gallery.cull = function (dt) { cullT -= dt || 0; if (cullT > 0) return; cullT = .5; const p = P.g.position; for (const g of GAL) g.visible = HYP(g.position.x - p.x, g.position.z - p.z) < 55; };
/* ---------------------------------------------------------------- ganchos por cuadro (escalonados) */
let lt = 0;
E.sub('frame', dt => {
  for (const s of STR) s.update(dt);
  for (const w of WND) if (w.carrying && !w.onStr) { const p = P.g.position, q = w.g.position, dx = p.x - q.x, dz = p.z - q.z, d = HYP(dx, dz); if (d > 1.4) { const st = Math.min(d - 1.4, (d > 8 ? 99 : 3.6) * dt); q.x += dx / d * st; q.z += dz / d * st; } w.g.rotation.y = Math.atan2(dx, dz) + PI; }
  lt -= dt; if (lt > 0) return; lt = .15; const p = P.g.position;
  for (const n of LOOK) { const q = n.g.position, d = HYP(p.x - q.x, p.z - q.z); if (n.tag50) n.tag50.visible = d < 12; if (d < 14 && (n.act === 'idle' || n.act === 'behind' || n.act === 'saludo')) { let da = Math.atan2(p.x - q.x, p.z - q.z) - n.g.rotation.y; da = Math.atan2(sin(da), cos(da)); n.g.rotation.y += da * .35; } }
  M.gallery.cull(.15);
});
E.sub('reset', () => { GAL.length = 0; LOOK.length = 0; WND.length = 0; STR.length = 0; for (const k in NT) delete NT[k]; });
})();
