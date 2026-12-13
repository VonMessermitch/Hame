/* =====================================================================
   v50 · gear_v50 · PERSONAJES Y EQUIPO por facción (cascos, correaje, mochilas, peso)
   Reutiliza mkSoldier / npc11 / volsk32 / veyrn32 / kinds de v38_lib (no hay esqueleto nuevo):
   todo lo nuevo es geometría fusionada (PB) cacheada y compartida, pegada a las articulaciones
   (ch, b, hd, aL…) y fundida en la malla de cada hueso (0 mallas nuevas por soldado).
   API: window.GEAR50 = { weight(s) → kg, load(s) → 0..1, dress(s,fac,kind,o), cost(s), stats(),
        kit(fac,kind), items(s), ver, on }   ·   s.g.userData.load50 = carga relativa
   ===================================================================== */
(function () {
'use strict';
if (typeof T === 'undefined' || typeof volsk32 !== 'function' || typeof veyrn32 !== 'function' || typeof latheL32 !== 'function' || typeof pbGeo !== 'function' || typeof partEL32 !== 'function' || typeof partVL32 !== 'function') return;
if (window.GEAR50) return;
const W = window;
const GE = W.GEAR50 = { ver: '1.0', on: true, n: 0, err: 0, last: '', dressed: 0 };
const PI = Math.PI;
const dtl = () => (G.detail | 0);
const rnd = () => Math.random();

/* contexto de construcción (qué soldado/kind/look se está horneando): lo fijan las envolturas de part*() */
const CUR = { L: null, kind: null, side: null };
const withCtx = (side, orig, strip) => function (kind, bone, L, D, q) {
  const pL = CUR.L, pk = CUR.kind, ps = CUR.side; CUR.L = L; CUR.kind = kind; CUR.side = side;
  try { const r = orig.apply(this, arguments); if (strip && strip[kind] && (bone === 'ch' || bone === 'b')) q.L = q.L.filter(p => !(p.z <= -.235 && Math.abs(p.x) < .34)); return r; }
  finally { CUR.L = pL; CUR.kind = pk; CUR.side = ps; }
};
/* el equipo trasero heredado (mochila/rollo/pala/cantimplora de v32/v38) lo reemplaza GEAR50 para no duplicar volúmenes */
const STRIP_V = { rifle: 1, r11: 1, winter: 1 }, STRIP_E = { rifle: 1, naval: 1, eng: 1, gren: 1, scout: 1, storm: 1 };

/* =====================================================================
   1 · CASCOS DE VEYRN  — acero oscuro, perfil facetado, comba central, visera y nuquera acampanadas,
   orejeras angulares, escudete con alas de grifo (ocre), correa de cuero con hebilla.
   Variantes (L.hv): 0 liso · 1 banda ocre y cresta dorada · 2 funda de lona · 3 red con hojas
   Infantería de marina: cúpula redonda con ala corta y banda blanca.
   ===================================================================== */
const VE = VEYRN32;
const E_TINT = [.92, 1, 1.1, 1.2];
const COVER = [0x6a6a50, 0x8a8470, 0x5a5e66, 0xcfcfc6];
function chin50(q, lea, brass, D, y0) {   /* barbuquejo: una tira por lado + copa (+ hebillas en detalle alto) */
  y0 = y0 === undefined ? .1 : y0;
  for (const s of [-1, 1]) {
    pBox(q, .02, .27, .022, lea, s * .185, y0 - .06, .09, -.12, 0, s * .22);
    if (D > 1) pBox(q, .034, .03, .03, brass, s * .165, y0 - .09, .12);
  }
  pBox(q, .21, .022, .03, lea, 0, y0 - .2, .165);
}
function wingBadge50(q, y, z, tilt, D, col, base) {   /* escudete con alas de grifo */
  pBox(q, .1, .085, .014, base, 0, y, z, tilt, 0, 0);
  for (const s of [-1, 1]) {
    pBox(q, .07, .016, .016, col, s * .075, y + .018, z - .008, tilt, 0, s * -.3);
    if (D > 1) pBox(q, .05, .014, .016, col, s * .07, y - .004, z - .008, tilt, 0, s * -.15);
  }
  if (D) pBox(q, .022, .05, .016, col, 0, y, z + .002, tilt, 0, 0);
}
function helmE50(q, D, c, brow) {
  const X = CUR, L = X.L || {}, kind = X.kind || 'rifle', nav = kind === 'naval', hv = (L.hv | 0) & 3, hc = (L.hc | 0) & 3;
  const seg = D > 1 ? 16 : D ? 12 : 8, lea = VE.lea, brass = 0xa08a4a;
  let C = shade(c || (nav ? VE.helmN : VE.helm), E_TINT[hc]);
  if (nav) {
    const Lh = latheL32('lhN50' + seg, [[0, .31], [.09, .3], [.18, .265], [.235, .2], [.258, .12], [.266, .05], [.27, .0], [.31, -.01], [.325, -.024], [.31, -.03], [.262, -.006], [.248, .06], [0, .13]], seg,
      (x, y, z) => { if (y > .0) return y; const r = Math.hypot(x, z) || 1, b = Math.max(0, -z / r); return y - .07 * b + (z > 0 ? .012 : 0); });
    pa(q, Lh, hv === 1 ? 0xdcdad0 : hv === 3 ? 0x2a3550 : C, 0, .205, 0, 0, 0, 0, 1.02, 1, 1.06, .03);
    pa(q, gCyl(.2, .2, .026, seg), hv === 2 ? 0x9a2a2a : 0xe6e4da, 0, .43, 0, 0, 0, 0);   /* franja/botón de cima */
    pa(q, gTor(.262, .014, 4, seg, 6.2832), hv === 2 ? VE.ochre : 0xe6e4da, 0, .31, 0, 1.5708, 0, 0, 1.02, 1.06, 1);   /* banda blanca */
    pBox(q, .1, .085, .014, hv === 1 ? 0x3c434c : 0x1b2236, 0, .365, .277, -.4, 0, 0);
    if (D > 1) pBox(q, .016, .06, .016, VE.ochre, 0, .365, .287, -.4, 0, 0), pBox(q, .06, .014, .016, VE.ochre, 0, .38, .287, -.4, 0, 0);
    chin50(q, 0xcfccbc, 0xb0a070, D, .1);
    return;
  }
  const Lh = latheL32('lhE50' + seg, [[0, .35], [.07, .342], [.16, .3], [.228, .235], [.256, .15], [.268, .06], [.278, -.012], [.262, -.022], [.248, .05], [.238, .1], [0, .13]], seg,
    (x, y, z) => { if (y > .06) return y; const r = Math.hypot(x, z) || 1, b = Math.max(0, -z / r); return y - .06 * b; });
  const dome = hv === 2 ? COVER[hc] : C;
  pa(q, Lh, dome, 0, .205, 0, 0, 0, 0, hv === 2 ? 1.06 : 1.02, hv === 2 ? 1.03 : 1, hv === 2 ? 1.1 : 1.08, .03);
  /* visera delantera inclinada + nuquera acampanada con nervaduras */
  pBox(q, .37, .02, .14, shade(C, .94), 0, .222, .292, .26, 0, 0);
  pBox(q, .36, .012, .016, hv === 1 ? VE.ochre : shade(C, 1.25), 0, .206, .352, .26, 0, 0);
  pBox(q, .42, .02, .17, shade(C, .92), 0, .17, -.3, -.42, 0, 0);
  if (D > 1) for (const x of [-.1, 0, .1]) pBox(q, .016, .012, .15, shade(C, 1.2), x, .182, -.305, -.42, 0, 0);
  /* orejeras angulares con respiradero */
  for (const s of [-1, 1]) {
    pBox(q, .036, .15, .2, shade(C, .96), s * .262, .105, -.01, 0, 0, s * -.1);
    if (D > 1) pCyl(q, .02, .02, .014, 0x15171a, s * .285, .12, .0, 0, 0, 1.5708, 6);
  }
  if (hv !== 2) {
    pa(q, gTor(.2, .028, 4, D ? 12 : 7, 3.1416), hv === 1 ? VE.ochre : shade(C, 1.18), 0, .375, 0, 0, 1.5708, 0, 1, 1.2, .7);    /* comba */
    pBox(q, .032, .024, .4, hv === 1 ? VE.ochre : shade(C, 1.18), 0, .56, 0);
    wingBadge50(q, .37, .283, -.45, D, VE.badge, shade(C, .8));
  } else {
    pa(q, gTor(.262, .012, 4, seg, 6.2832), 0x2a2a26, 0, .26, 0, 1.5708, 0, 0, 1.04, 1.1, 1);    /* cordel de la funda */
    if (D) for (let i = 0; i < 3; i++) pBox(q, .05, .02, .02, 0x2a2a26, -.1 + i * .1, .5, .12 - i * .03);
  }
  if (hv === 1) pa(q, gTor(.262, .012, 4, seg, 6.2832), VE.ochre, 0, .235, 0, 1.5708, 0, 0, 1.03, 1.06, 1);
  if (hv === 3) {   /* red + hojas */
    const lc = [0x3c4a2c, 0x56603a, 0x6a5a34];
    for (let i = 0; i < (D > 1 ? 9 : 4); i++) { const a = i * 2.4, rr = .13 + (i % 3) * .05; pBox(q, .06, .016, .035, lc[i % 3], Math.sin(a) * rr, .52 - rr * .5, Math.cos(a) * rr - .01, .3 * Math.cos(a), a, .3 * Math.sin(a)); }
  }
  if (brow) { pBox(q, .4, .12, .03, VE.armor, 0, .335, .292, -.3, 0, 0); for (const s of [-1, 1]) pCyl(q, .016, .016, .02, 0x1a1a1a, s * .16, .335, .307, 1.27, 0, 0, 6); }
  chin50(q, lea, brass, D, .1);
}
/* gorra de montaña (explorador / tropas de montaña): orejeras plegadas, visera corta, alas de grifo, pluma */
function softE50(q, c, D) {
  const X = CUR, L = X.L || {}, hv = (L.hv | 0) & 3, seg = D ? 12 : 8, lea = VE.lea;
  c = shade(c, E_TINT[(L.hc | 0) & 3]);
  pCyl(q, .26, .26, .075, shade(c, .85), 0, .37, 0, 0, 0, 0, seg);
  pCyl(q, .275, .245, .1, c, 0, .445, -.01, -.1, 0, 0, seg);
  pBox(q, .26, .02, .1, 0x14141a, 0, .338, .245, .38, 0, 0);
  wingBadge50(q, .41, .262, 0, D, VE.ochre, shade(c, .7));
  for (const s of [-1, 1]) {
    if (hv === 1) { pBox(q, .036, .15, .2, shade(c, .8), s * .262, .2, -.01, 0, 0, s * -.06); pBox(q, .02, .1, .022, lea, s * .16, .04, .13, -.2, 0, s * .4); }   /* orejeras bajas */
    else { pBox(q, .036, .07, .2, shade(c, .8), s * .268, .32, -.01, 0, 0, s * .04); if (D) pCyl(q, .014, .014, .014, VE.badge, s * .29, .34, .06, 0, 0, 1.5708, 6); }   /* orejeras plegadas */
  }
  if (hv === 1 && D) pBox(q, .21, .02, .03, lea, 0, -.0, .165);
  if (hv === 2) { pBox(q, .4, .04, .4, 0x2a2420, 0, .36, -.01); for (const s of [-1, 1]) { pCyl(q, .05, .05, .04, 0x6a6a5a, s * .085, .38, .24, 1.25, 0, 0, D ? 10 : 6); pCyl(q, .038, .038, .045, 0x3a5a62, s * .085, .38, .245, 1.25, 0, 0, D ? 10 : 6); } }   /* antiparras sobre la gorra */
  if (hv === 3 && D) { pBox(q, .012, .012, .12, 0xe6e2d6, .22, .5, -.08, 0, 0, 0); pa(q, gCone(.018, .26, 5), 0xe6e2d6, .17, .55, -.07, -.3, 0, -.5); }   /* pluma */
  else if (hv === 1 && D) pa(q, gCone(.016, .22, 5), 0x8a2a22, .17, .52, -.04, -.25, 0, -.45);
  pBox(q, .46, .018, .018, VE.ochre, 0, .405, .0, 0, 0, 0);
}
/* tanquista: casco acolchado con costuras, orejeras con auriculares, antiparras y correa (compartido por Veyrn y Volskaya) */
function tankHelm(q, D, o) {
  const c = o.c, hv = (o.hv | 0) & 3, seg = D > 1 ? 14 : D ? 10 : 8, lea = o.strap, fl = o.flap;
  pa(q, gSph(.245, seg, D ? 6 : 4, 0, 1.3), c, 0, .2, 0, 0, 0, 0, 1.06, 1.08, 1.12, .04);
  pBox(q, .4, .27, .07, c, 0, .2, -.19);
  pBox(q, .34, .1, .05, shade(c, .8), 0, .06, -.23, -.25, 0, 0);          /* cubrenuca */
  /* acolchado: tres costillas longitudinales + aro */
  for (const x of (D > 1 ? [-.11, 0, .11] : [0])) { const k = Math.sqrt(Math.max(.1, 1 - (x / .27) * (x / .27))); pa(q, gTor(.25, .018, 4, D ? 12 : 8, 2.45), shade(c, x ? .7 : 1.55), x, .2, 0, 0, 1.5708, 0, k * 1.1, k * 1.08, 1); }
  if (D > 1) pa(q, gTor(.262, .02, 4, seg, 6.2832), o.pipe, 0, .27, 0, 1.5708, 0, 0, 1.03, 1.12, 1); else pBox(q, .42, .035, .02, o.pipe, 0, .27, .255);
  /* orejeras con auricular */
  for (const s of [-1, 1]) {
    pBox(q, .05, .27, .21, c, s * .2, .12, -.0);
    pCyl(q, .066, .066, .05, 0x24211e, s * .232, .14, .0, 0, 0, 1.5708, D > 1 ? 10 : 6);
    if (fl && D > 1) pBox(q, .04, .09, .17, fl, s * .214, .0, .01);
  }
  /* antiparras */
  const y = hv === 1 ? .205 : .34, z = hv === 1 ? .205 : .235;
  pBox(q, .42, .04, .4, o.gStrap || 0x2a2420, 0, y + .0, -.01);
  for (const s of [-1, 1]) {
    pCyl(q, .058, .058, .04, o.gF, s * .082, y + .005, z, 1.5708 - (hv === 1 ? 0 : .3), 0, 0, D > 1 ? 10 : 7);
    if (D > 1) pCyl(q, .044, .044, .046, o.gL, s * .082, y + .005, z + .004, 1.5708 - (hv === 1 ? 0 : .3), 0, 0, 10); else pCyl(q, .04, .04, .044, o.gL, s * .082, y + .005, z + .003, 1.5708 - (hv === 1 ? 0 : .3), 0, 0, 7);
  }
  pBox(q, .05, .02, .03, o.gStrap || 0x2a2420, 0, y + .005, z);
  chin50(q, lea, o.buckle, D, .1);
  if (o.badge) o.badge(q, D);
}
function crewE50(q, D) {
  const L = CUR.L || {}, hv = (L.hv | 0) & 3, c = [0x3a2a1c, 0x2e2a26, 0x4a3a28, 0x3a3a34][(L.hc | 0) & 3];
  tankHelm(q, D, { c, hv: hv & 1, pipe: 0x2a2622, strap: 0x2a2622, flap: hv === 2 ? 0x6a5a48 : 0, gF: 0x6a6a5a, gL: [0x1e3a44, 0x3a2a14, 0x1e3a44, 0x4a2a22][hv], buckle: 0x8a8670,
    badge: (qq, d) => { pBox(qq, .1, .06, .014, VE.badge, 0, .4, .262, -.55, 0, 0); if (d) wingBadge50(qq, .4, .27, -.55, 0, VE.ochre, 0x1a1814); } });
}
GE.orig = { hgHelmE32: W.hgHelmE32, hgSoft32: W.hgSoft32, hgCrew32: W.hgCrew32, hgLeather38: W.hgLeather38 };
W.hgHelmE32 = helmE50; W.hgSoft32 = softE50; W.hgCrew32 = crewE50;
W.partEL32 = withCtx('E', W.partEL32, STRIP_E);
W.partVL32 = withCtx('V', W.partVL32, STRIP_V);
if (typeof W.partE38 === 'function') W.partE38 = withCtx('E', W.partE38, STRIP_E);
{ const lk = W.lookEL32; W.lookEL32 = function (kind, o) { const L = lk.apply(this, arguments); L.hv = (rnd() * 4) | 0; L.hc = (rnd() * 4) | 0; return L; }; }
if (typeof W.lookE38 === 'function') { const lk = W.lookE38; W.lookE38 = function (kind, o) { const L = lk.apply(this, arguments); L.hv = (rnd() * 4) | 0; L.hc = (rnd() * 4) | 0; return L; }; }

/* =====================================================================
   2 · CASCO DEL TRIPULANTE DE VOLSKAYA (dotaciones y FRUST). El casco M22 de la infantería NO se toca.
   ===================================================================== */
{
  const orig = W.hgLeather38;
  W.hgLeather38 = function (q, c, D, flaps) {
    if (flaps) return orig.apply(this, arguments);      /* pilotos y caballeros: como estaban */
    const L = CUR.L || {}, P = VOLSK38;
    c = [0x4a3220, 0x2c2826, 0x5a4228, 0x3a3a30][(L.hv | 0) & 3];
    tankHelm(q, D, { c, hv: (L.hv | 0) & 3, pipe: (L.hv & 1) ? P.crim : 0x5a4a3a, strap: P.leaD, flap: P.fur, gF: P.gog, gL: P.lens, gStrap: 0x3a2e22, buckle: P.brass,
      badge: (qq, d) => { pBox(qq, .08, .07, .014, P.brass, 0, .42, .245, -.6, 0, 0); if (d) { pBox(qq, .012, .05, .016, P.blk, 0, .42, .253, -.6, 0, 0); pBox(qq, .05, .012, .016, P.blk, 0, .42, .253, -.6, 0, 0); } } });
  };
  W.partV38 = withCtx('V', W.partV38, null);
  const lk = W.lookV38; W.lookV38 = function (kind, o) { const L = lk.apply(this, arguments); L.hv = (rnd() * 4) | 0; return L; };
  /* volsk32(t,'crew') → artillero/tripulante FRUST de casco de cuero; los artilleros de dotación (gunCrew32) también */
  const vz = W.volsk32;
  W.volsk32 = function (t, kind, o) {
    o = o || {};
    if (kind === 'crew' || (kind === 'rifle' && t && t.name === 'Artillero' && !o.hat)) { kind = 'frust'; o = Object.assign({ hat: 'leather' }, o); }
    return vz.call(this, t, kind, o);
  };
}
GE.helm = { helmE50, softE50, crewE50, tankHelm };
/* costo de vértices de un casco (nuevo vs. original) para QA: GEAR50.helmCost('rifle'|'naval'|'scout'|'crew'|'vcrew', variante 0..3, detalle) */
GE.helmCost = function (kind, hv, D) {
  D = D === undefined ? dtl() : D; const pk = CUR.kind, pl = CUR.L; CUR.kind = kind === 'vcrew' ? 'frust' : kind; CUR.L = { hv: hv | 0, hc: 0 };
  const cnt = fn => { const q = PB(); fn(q); return q.L.length ? pbGeo(q).attributes.position.count : 0; };
  try {
    const O = GE.orig;
    if (kind === 'naval' || kind === 'rifle') return { nuevo: cnt(q => helmE50(q, D, undefined, false)), antes: cnt(q => O.hgHelmE32(q, D, kind === 'naval' ? VE.helmN : VE.helm, false)) };
    if (kind === 'scout') return { nuevo: cnt(q => softE50(q, VE.tunicB, D)), antes: cnt(q => O.hgSoft32(q, VE.tunicB, D)) };
    if (kind === 'crew') return { nuevo: cnt(q => crewE50(q, D)), antes: cnt(q => O.hgCrew32(q, D)) };
    if (kind === 'vcrew') return { nuevo: cnt(q => W.hgLeather38(q, 0x2c2826, D, false)), antes: cnt(q => O.hgLeather38(q, 0x2c2826, D, false)) };
  } finally { CUR.kind = pk; CUR.L = pl; }
  return null;
};

/* =====================================================================
   3 · EQUIPO POR FACCIÓN — correaje, cinturón, granadas, mochila, manta, cantimplora, pala
   Todo vive en el espacio de la articulación: 'ch' (pecho/espalda) y 'b' (cintura/cadera).
   ===================================================================== */
const PAL = {
  V: { web: 0x6a4426, webD: 0x3a2414, pouch: 0x5a3820, pouchF: 0x4a2c18, brass: 0xb0903a, canv: [0x8a7e58, 0x7a7650, 0x6e6a4a], roll: 0x5e5a42, cover: 0x6a6e58, steel: 0x5a5e5e, wood: 0x6a4a2a, egg: 0x4a5a38, stick: 0x6a4a2a, tin: 0x6a6e58 },
  E: { web: 0x5b5a3c, webD: 0x2a2820, pouch: 0x4e4e34, pouchF: 0x3e3e2a, brass: 0x8a8670, canv: [0x6a6a4e, 0x5a604a, 0x707058], roll: 0x7a7a60, cover: 0x4a4a42, steel: 0x3a3e3a, wood: 0x6a4a2a, egg: 0x3a3e3a, stick: 0x6a4a2a, tin: 0x4a4e44 },
  N: { web: 0xdedcd2, webD: 0xb8b6a8, pouch: 0xcfccbc, pouchF: 0xb8b4a2, brass: 0xb0a070, canv: [0x3c434c, 0x35404c, 0x424850], roll: 0xdedcd2, cover: 0x2e3a52, steel: 0x3a3e3a, wood: 0x6a4a2a, egg: 0x3a3e3a, stick: 0x6a4a2a, tin: 0x4a4e44 },
  S: { web: 0x3a2414, webD: 0x241608, pouch: 0x3a2818, pouchF: 0x2a1c10, brass: 0xc9a23a, canv: [0x4a4e3a, 0x4f5440, 0x585a44], roll: 0x6a6a50, cover: 0x4a4e3a, steel: 0x3a3e3a, wood: 0x5a3820, egg: 0x3a3e3a, stick: 0x5a3820, tin: 0x5a5e50 },   /* Eisenmark (complemento) */
  P: { web: 0x4a3c2c, webD: 0x2a2018, pouch: 0x5a4a38, pouchF: 0x44382a, brass: 0x9a8a5a, canv: [0x7a7a66, 0x6a6e5c, 0x82806a], roll: 0x6a6a58, cover: 0x5a5e50, steel: 0x4a4e4a, wood: 0x6a4a2a, egg: 0x4a4e3a, stick: 0x6a4a2a, tin: 0x5a5e50 },   /* Praga (nivel 13) */
  X: { web: 0x5a4a30, webD: 0x3a2e1c, pouch: 0x5a4a30, pouchF: 0x4a3c26, brass: 0x9a8a5a, canv: [0x6a5a3c, 0x5e5a42, 0x707058], roll: 0x5a5a48, cover: 0x5a5e50, steel: 0x4a4e4a, wood: 0x6a4a2a, egg: 0x3a3e3a, stick: 0x6a4a2a, tin: 0x5a5e50 }
};
GE.fac = { V: 'Volskaya', E: 'Veyrn', N: 'Veyrn · infantería de marina', S: 'Eisenmark (complemento)', P: 'Principado de Praga', X: 'genérica' };
/* correa entre dos puntos (plano xy de la articulación) a profundidad z */
function st(q, x1, y1, x2, y2, z, w, col, dz) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
  pBox(q, w, L, dz || .028, col, (x1 + x2) / 2, (y1 + y2) / 2, z, 0, 0, Math.atan2(-dx, dy), 0);
}
/* fila de n cartucheras: un cuerpo + una tapa (+ costuras y botones según el detalle) */
function pouchRow(q, x0, dir, n, w, y, z, h, d, col, colF, brass, D) {
  const W_ = n * w + (n - 1) * .01, xc = x0 + dir * W_ / 2;
  pBox(q, W_, h, d, col, xc, y, z, 0, 0, 0, .05);
  pBox(q, W_ + .008, h * .36, d + .014, colF, xc, y + h * .32, z + .002, 0, 0, 0, .05);
  if (D > 1) for (let i = 0; i < n; i++) pBox(q, .022, .028, .014, brass, x0 + dir * (w * (i + .5) + i * .01), y + h * .2, z + d * .55 + .006);
}
function eggNade(q, x, y, z, P, D) {
  if (D) { pa(q, gSph(.036, D > 1 ? 7 : 5, D > 1 ? 5 : 4), P.egg, x, y, z, 0, 0, 0, 1, 1.25, 1, .05); pBox(q, .016, .05, .016, 0x2a2a2a, x, y + .06, z); }
  else pBox(q, .07, .09, .07, P.egg, x, y, z, 0, 0, 0, .05);
  if (D > 1) pBox(q, .012, .06, .012, P.steel, x + .02, y + .02, z, 0, 0, -.1);
}
function stickNade(q, x, y, z, P, D, tilt) {
  const t = tilt || 0, hx = x - Math.sin(t) * .1;
  if (D) { pBox(q, .028, .19, .028, P.stick, x, y - .04, z, 0, 0, t); pCyl(q, .036, .036, .1, P.steel, hx, y + .1, z, 0, 0, t, D > 1 ? 8 : 5); }
  else { pBox(q, .028, .19, .028, P.stick, x, y - .04, z, 0, 0, t); pBox(q, .07, .1, .07, P.steel, hx, y + .1, z, 0, 0, t); }
}
function canteen(q, P, D, style, c) {   /* en el espacio de la cadera */
  if (style === 0) {   /* redonda con funda de lana */
    pCyl(q, .1, .1, .07, c, 0, 0, 0, 1.5708, 0, 0, D > 1 ? 10 : 6); pBox(q, .03, .05, .03, P.steel, 0, .1, 0);
    if (D > 1) pBox(q, .035, .16, .012, P.webD, -.02, .06, .04, 0, 0, .3);
  } else {            /* alta con funda de fieltro y tapa */
    pCyl(q, .058, .066, .22, c, 0, 0, 0, 0, 0, 0, D > 1 ? 9 : 6); pBox(q, .05, .035, .05, P.steel, 0, .125, 0);
    if (D > 1) pBox(q, .07, .028, .07, P.webD, 0, .06, 0);
  }
}
function spade(q, P, D, x, y, z, rz) {   /* pala corta de zapador: mango de madera + hoja de acero */
  const t = PB();
  pBox(t, .036, .3, .036, P.wood, 0, 0, 0); pBox(t, .16, .18, .018, P.steel, 0, -.22, 0);
  if (D > 1) pBox(t, .06, .035, .045, P.wood, 0, .165, 0);
  for (const it of t.L) q.L.push(Object.assign({}, it, { x: it.x * Math.cos(rz) - it.y * Math.sin(rz) + x, y: it.x * Math.sin(rz) + it.y * Math.cos(rz) + y, z: z, rz: (it.rz || 0) + rz }));
}
/* ---- tronco: tirantes, cruces, granadas de pecho, mochila, manta ---- */
function chestParts(q, fac, S, P, D) {
  const web = P.web, z = .228;
  if (S.h === 1) {          /* tirantes en Y */
    for (const s of [-1, 1]) { st(q, s * .2, .695, s * .035, .3, z, .056, web); st(q, s * .2, .695, s * .06, .3, -z, .056, web); pBox(q, .058, .026, .43, web, s * .2, .695, 0); }
    st(q, 0, .31, 0, .015, z, .062, web); if (D > 1) { st(q, 0, .3, 0, .015, -z, .062, web); pBox(q, .09, .05, .03, P.brass, 0, .3, z + .004); }
  } else if (S.h === 2) {   /* cruzados */
    st(q, -.2, .695, .21, .03, z, .058, web); st(q, .2, .695, -.21, .03, z + .016, .058, web);
    st(q, -.2, .695, .2, .03, -z, .058, web); st(q, .2, .695, -.2, .03, -z - .016, .058, web);
    pBox(q, .058, .026, .43, web, -.2, .695, 0); pBox(q, .058, .026, .43, web, .2, .695, 0);
    if (D > 1) pBox(q, .07, .06, .03, P.brass, 0, .365, z + .026);
  } else if (S.h === 3) {   /* bandolera (oficial / cartuchos) */
    const hc = S.hc || P.webD;
    st(q, -.18, .695, .24, .03, z, .07, hc); if (D > 1) st(q, -.18, .695, .24, .03, -z, .07, hc); pBox(q, .07, .026, .43, hc, -.18, .695, 0);
    for (let i = 0; i < (D > 1 ? 5 : 0); i++) { const t = (i + .6) / (D > 1 ? 5.6 : 3.6); pBox(q, .052, .085, .04, P.pouchF, -.18 + t * .42, .695 - t * .665, z + .03, 0, 0, Math.atan2(-.42, .665), .04); }
  }
  /* granadas colgadas del correaje (pecho izquierdo) */
  for (let i = 0; i < (S.gc | 0); i++) { const x = -.12 - i * .075, y = .35 - (i % 2) * .03; if (S.gt === 1) stickNade(q, x, y, z + .03, P, D, 0); else eggNade(q, x, y, z + .03, P, D); }
  /* mochila / morral */
  const cc = P.canv[S.cc | 0], cd = shade(cc, .78);
  if (S.k === 1) {   /* morral pequeño */
    pBox(q, .34, .28, .13, cc, 0, .27, -.275); pBox(q, .35, .1, .14, cd, 0, .4, -.28);
    if (D > 1) pBox(q, .05, .12, .02, P.webD, 0, .38, -.352);
  } else if (S.k >= 2) { /* mochila */
    const big = S.k === 3, w = big ? .5 : .44, h = big ? .52 : .44, dd = big ? .24 : .2;
    pBox(q, w, h, dd, cc, 0, .36, -.3, 0, 0, 0, .05); pBox(q, w + .01, .1, dd + .02, cd, 0, .36 + h / 2 - .02, -.3);
    if (D) for (const s of [-1, 1]) pBox(q, .1, .26, .08, cd, s * (w / 2 + .04), .22, -.3);
    if (D > 1) { for (const s of [-1, 1]) st(q, s * .12, .62, s * .12, .08, -.3 - dd / 2 - .012, .04, P.webD); pBox(q, .08, .04, .02, P.brass, 0, .5, -.3 - dd / 2 - .006); }
    if (big && D > 1) for (let i = 0; i < 2; i++) pBox(q, w + .012, .016, dd + .012, shade(cc, .65), 0, .18 + i * .16, -.3);
  }
  if (S.k) {
    const top = S.k === 1 ? .52 : (S.k === 3 ? .66 : .62), bz = S.k === 1 ? -.28 : -.3, ex = S.k === 1 ? 0 : .02;
    if (S.rl === 2) { pCyl(q, .075, .075, .54, P.roll, 0, top + .06, bz - .02, 0, 0, 1.5708, D > 1 ? 9 : 6); if (D > 1) for (const x of [-.18, .18]) pBox(q, .02, .17, .17, P.webD, x, top + .06, bz - .02); }
    if (S.tn && D) pBox(q, .21, .13, .08, P.tin, 0, .2, bz - .15 - ex);
    if (S.sh === 2) spade(q, P, D, .2, .3, bz - .13 - (S.k === 1 ? .01 : .06), .08);
  }
  if (S.rl === 1) bedrollL32(q, P.roll, D > 1 ? 1 : 0);
}
/* ---- cintura: cartucheras, cantimplora, pala, granadas de cinturón ---- */
function beltParts(q, fac, S, P, D) {
  const col = P.pouch, colF = P.pouchF, br = P.brass, n = S.p | 0;
  if (n) { const w = fac === 'E' || fac === 'N' ? .085 : .1, tall = fac === 'V' ? .17 : .15; for (const s of [-1, 1]) pouchRow(q, s * (.075 + (n === 1 ? .03 : 0)), s, n, w, .17, .27, tall, .075, col, colF, br, D); }
  if (fac !== 'S') pBox(q, .62, .045, .45, S.belt || P.webD, 0, .13, 0, 0, 0, 0, .03);           /* cinto reforzado */
  if (D > 1) pBox(q, .08, .06, .02, br, 0, .16, .23);
  if (S.r && D > 1) for (const s of [-1, 1]) pouchRow(q, s * .045, s, 1, .11, .13, -.23, .13, .06, col, colF, br, D);   /* riñoneras */
  /* cantimplora al costado trasero */
  if (S.cn) {
    const t = PB(); canteen(t, P, D, S.cs | 0, S.cv ? P.cover : shade(P.cover, 1.2));
    const x = S.cs ? -.26 : -.21, y = -.02, z = S.cs ? -.12 : -.22;
    for (const it of t.L) q.L.push(Object.assign({}, it, { x: it.x + x, y: it.y + y, z: it.z + z }));
    if (D > 1) pBox(q, .03, .12, .03, P.webD, x, .1, z);
  }
  if (S.sh === 1) { if (fac === 'S') spade(q, P, D, -.06, -.1, -.235, 0); else spade(q, P, D, .27, -.12, -.1, .12); }
  for (let i = 0; i < (S.gb | 0); i++) { if (S.gt === 1) stickNade(q, -.08 + i * .075, .15, .3, P, D, 0); else eggNade(q, -.08 + i * .075, .09, .27, P, D); }
}
GE.parts = { chestParts, beltParts, PAL };

/* =====================================================================
   4 · KITS POR FACCIÓN Y ROL (variación por soldado) + montaje en los huesos
   spec: h (0 nada · 1 Y · 2 cruzado · 3 bandolera) · p (cartucheras por lado) · r (riñoneras) · gc/gb (granadas en pecho/cinto) · gt (0 huevo · 1 palo)
         k (0 · 1 morral · 2 mochila · 3 mochila grande) · rl (0 · 1 manta en herradura · 2 rollo sobre la mochila) · cn/cs/cv (cantimplora, estilo, funda)
         sh (0 · 1 pala en la cadera · 2 pala en la mochila) · tn (gamela) · cc (tono de lona)
   ===================================================================== */
const pickW = a => { let r = rnd(), t = 0; for (const [v, p] of a) { t += p; if (r < t) return v; } return a[a.length - 1][0]; };
const bern = p => rnd() < p ? 1 : 0;
function specFor(fac, kind, L) {
  L = L || {}; const S = { h: 0, p: 0, r: 0, gc: 0, gb: 0, gt: 0, k: 0, rl: 0, cn: 0, cs: 0, cv: bern(.5), sh: 0, tn: 0, cc: (rnd() * 3) | 0, hc: 0 };
  if (fac === 'V') {
    S.gt = 0; S.cs = 0;
    if (kind === 'rifle' || kind === 'r11' || kind === 'winter') {
      S.h = pickW([[1, .5], [2, .3], [0, .2]]); S.p = rnd() < .5 ? 2 : 1; S.r = bern(.35); S.gc = bern(.3) * (1 + ((rnd() * 2) | 0)); S.gb = bern(.3);
      S.k = kind === 'winter' ? 2 : pickW([[2, .4], [1, .4], [0, .2]]);
      S.rl = L.roll ? 0 : (S.k >= 2 ? (bern(.5) ? 2 : 0) : bern(.3)); S.cn = 1; S.tn = (L.tin || rnd() < .4) ? 1 : 0; S.sh = (L.shovel || rnd() < .25) ? (S.k ? 2 : 1) : 0;
      if (S.rl === 1 && S.k) S.rl = 0;
    } else if (kind === 'mg') { S.h = 1; S.r = 1; S.cn = 1; S.gb = bern(.3); }
    else if (kind === 'officer') { S.h = 3; S.hc = 0x3a2414; S.cn = 1; S.cs = 1; }
    else if (kind === 'medic') { S.cn = 1; S.h = 0; S.p = 0; }
    else if (kind === 'sapper') { S.h = 1; S.p = 2; S.gc = 2; S.cn = 1; }
    else if (kind === 'mortar' || kind === 'observer') { S.h = 1; S.cn = 1; S.p = bern(.5); }
    else if (kind === 'cav') { S.cn = 1; S.cs = 1; }
    else if (kind === 'r12') { S.gc = bern(.4); S.cn = 1; S.cs = 0; S.gb = bern(.3); }
    else if (kind === 'r12off') { S.cn = 1; S.cs = 1; }
    else if (kind === 'frust') { S.cn = bern(.4); S.cs = 1; }
  } else if (fac === 'E' || fac === 'N') {
    S.gt = 1; S.cs = 1;
    if (kind === 'rifle') { S.h = 2; S.p = rnd() < .5 ? 3 : 2; S.r = bern(.4); S.gc = bern(.35); S.gb = bern(.4) * (1 + bern(.5)); S.k = pickW([[3, .4], [2, .4], [1, .2]]); S.rl = S.k >= 2 ? (bern(.8) ? 2 : 0) : 0; S.cn = 1; S.tn = bern(.5); S.sh = bern(.45) ? (S.k ? 2 : 1) : 0; }
    else if (kind === 'assault') { S.h = 1; S.p = 2; S.gc = 3; S.gb = 2; S.k = bern(.5); S.cn = 1; }
    else if (kind === 'gren') { S.h = 1; S.p = 1; S.gc = 3; S.gb = 2; S.k = 1; S.cn = 1; }
    else if (kind === 'mg') { S.h = 1; S.r = 1; S.cn = 1; S.p = 0; }
    else if (kind === 'officer') { S.h = 3; S.hc = 0x2a2820; S.cn = 1; S.cs = 1; }
    else if (kind === 'eng') { S.h = 2; S.p = 2; S.gc = 1; S.k = 2; S.sh = 2; S.cn = 1; S.tn = 1; }
    else if (kind === 'scout') { S.h = 2; S.p = 2; S.k = 2; S.rl = 2; S.cn = 1; S.sh = bern(.3) ? 2 : 0; }
    else if (kind === 'naval') { S.h = 0; S.p = 2; S.k = pickW([[1, .5], [2, .5]]); S.rl = S.k >= 2 ? 2 : 0; S.cn = 1; S.gb = bern(.3); S.cc = (rnd() * 3) | 0; }
    else if (kind === 'storm') { S.h = 0; S.gc = 3; S.gb = 2; S.k = 1; S.cn = 1; }
    else if (kind === 'knight') { S.cn = 1; }
    else if (kind === 'crew') { S.cn = bern(.3); S.cs = 1; }
  } else if (fac === 'S') {   /* Eisenmark: sólo lo que falta (cantimplora de fieltro, pala, manta) */
    S.cn = 0; S.sh = kind === 'pionier' ? 1 : bern(.5); S.rl = 0;   /* ya traen cantimplora, bolsa de pan y bayoneta (gear20) */
  } else if (fac === 'P') {   /* Praga: el soldado base ya trae mochila y rollo; sólo correaje, cartucheras, granadas y cantimplora */
    S.cs = 0; S.h = pickW([[1, .5], [2, .3], [0, .2]]); S.p = kind === 'mg' ? 0 : 1 + bern(.5); S.gc = bern(.3); S.gb = bern(.3); S.cn = 1; S.sh = bern(.3);
    if (kind === 'officer') { S.h = 3; S.hc = 0x2a1a0e; S.p = 0; S.gc = 0; S.gb = 0; S.sh = 0; }
  } else { S.h = 1; S.p = 1; S.cn = 1; S.k = 1; }
  return S;
}
const specKey = S => [S.h, S.p, S.r, S.gc, S.gb, S.gt, S.k, S.rl, S.cn, S.cs, S.cv, S.sh, S.tn, S.cc, S.hc | 0].join('.');
function gearGeo(fac, bone, S, D) {
  const P = PAL[fac] || PAL.X, key = 'G50|' + fac + '|' + bone + '|' + D + '|' + specKey(S);
  return pqL32(key, q => { if (bone === 'ch') chestParts(q, fac, S, P, D); else beltParts(q, fac, S, P, D); });
}
/* funde la geometría en la malla de color-por-vértice de la articulación (0 mallas nuevas) */
function bodyMesh(bone, mat) {
  let best = null;
  for (const c of bone.children) { if (!c.isMesh || c.u27 || c.userData.k50 || c.userData.bay50 || c.userData.sheath50 || c.userData.gx50 || !c.geometry.attributes.color || !c.geometry.attributes.uv) continue; if (mat && c.material !== mat && c.material !== VCM) continue; if (!best || c.u32) best = c; }
  return best;
}
function mergeGear(t, bone, geo) {
  if (!geo || !bone) return 0;
  const mat = (t.mat50 || (t.g.userData && t.g.userData.mat50)) || null;
  const m = bodyMesh(bone, mat);
  if (m) { m.geometry = catL32([m.geometry, geo]); }
  else { const mm = new T.Mesh(geo, mat || VCM); mm.userData.gx50 = 1; mm.u32 = 1; bone.add(mm); GE.meshAdded = (GE.meshAdded | 0) + 1; (GE.addLog = GE.addLog || []).length < 6 && GE.addLog.push(bone.children.map(c => (c.isMesh ? 'M' : 'G') + (c.u27 ? 'u27' : '') + (c.u32 ? 'u32' : '') + (c.material === VCM ? 'V' : c.material && c.material === mat ? 'O' : '?') + (c.geometry && c.geometry.attributes.color ? 'c' : '') + (c.geometry && c.geometry.attributes.uv ? 'v' : '') + (c.userData.k50 ? 'k' : '')).join(',')); }
  return geo.attributes.position.count;
}
function ownMat(t) {
  const u = t.g.userData; let m = t.mat50 || u.mat50; if (!m) m = VCM.clone();
  t.g.traverse(o => { if (o.isMesh && o.material === VCM) o.material = m; });
  t.mat50 = u.mat50 = m; return m;
}
GE.ownMat = true;
function dress(t, fac, kind, o) {
  o = o || {};
  const g = t && t.g, u = g && g.userData; if (!u || !u.ch || !u.b) return null;
  const D = dtl(), S = o.spec || specFor(fac, kind, u.lk50), bl = fac === 'S' ? [] : ['ch', 'b'];
  let nv = 0;
  if (GE.on) {
    if (GE.ownMat && !(t.mat50 && fac === 'S')) ownMat(t);
    if (fac === 'S') { const b = t.g.userData.b, ge = S.sh ? gearGeo('S', 'b', S, D) : null; if (b && ge) nv += mergeGear(t, b, ge); }
    else for (const bn of bl) nv += mergeGear(t, u[bn], gearGeo(fac, bn, S, D));
  }
  u.gear50 = { fac, kind, spec: S, verts: nv, look: u.lk50 ? { coat: !!u.lk50.coat, roll: !!u.lk50.roll, hat: u.lk50.hat } : null };
  GE.dressed++; GE.n = GE.dressed;
  const kg = weight(t); u.load50 = load(t);
  return u.gear50;
}
GE.dress = dress; GE.specFor = specFor;

/* captura del look (cantimplora/rollo heredados) y vestido final de los constructores existentes */
for (const nm of ['bakeL32', 'bake38']) {
  const f = W[nm]; if (typeof f !== 'function') continue;
  W[nm] = function (u, side, kind, L) { const r = f.apply(this, arguments); u.lk50 = L; return r; };
}
{
  const vf = W.volsk32;
  W.volsk32 = function (t, kind, o) {
    const r = vf.apply(this, arguments);
    try { const u = t && t.g && t.g.userData, vk = u && u.v32 && u.v32.kind; if (u && vk && GE.on) dress(t, 'V', vk, o); } catch (e) { GE.err++; GE.last = 'V:' + e.message; }
    return r;
  };
  const ef = W.veyrn32;
  W.veyrn32 = function (t, kind, o) {
    const r = ef.apply(this, arguments);
    try { const u = t && t.g && t.g.userData, vk = u && u.v32 && u.v32.kind; if (u && vk && GE.on) dress(t, vk === 'naval' ? 'N' : 'E', vk, o); } catch (e) { GE.err++; GE.last = 'E:' + e.message; }
    return r;
  };
}
/* Praga (nivel 13): enemigos de spawnE vestidos por prg13 */
if (typeof W.prg13 === 'function') {
  const pf = W.prg13;
  W.prg13 = function (e, role) { const r = pf.apply(this, arguments); try { if (e && e.g && e.g.userData && e.g.userData.ch && GE.on) dress(e, 'P', role === 'lmg' ? 'mg' : role === 'off' ? 'officer' : 'rifle', {}); } catch (er) { GE.err++; GE.last = 'P:' + er.message; } return r; };
}
/* Eisenmark: sólo complementa (nivel 11 y galería viva). No toca los roles congelados. */
if (W.EIS50 && EIS50.mod && EIS50.mod.tropas && typeof EIS50.mod.tropas.make === 'function') {
  const M = EIS50.mod.tropas, mk = M.make;
  M.make = function (role, o) {
    const n = mk.apply(this, arguments);
    try { if (n && n.g && n.u && !(o && o.stat) && n.mat50 && GE.on) { const cfg = M.ROLES[n.role] || {}; if (cfg.gear && cfg.gear.web && !cfg.officer && ['linie', 'uffz', 'grenadier', 'jaeger', 'sturm', 'pionier', 'panzerabwehr'].indexOf(n.role) >= 0) dress(n, 'S', n.role, {}); else { n.g.userData.gear50 = { fac: 'S', kind: n.role, spec: specFor('S', n.role), verts: 0 }; weight(n); n.g.userData.load50 = load(n); } } } catch (e) { GE.err++; GE.last = 'S:' + e.message; }
    return n;
  };
}

/* =====================================================================
   5 · PESO SIMULADO  — kg reales del equipo que lleva · carga relativa 0..1
   ===================================================================== */
const WT = {   /* kg */
  uniforme: 3.0, casco_acero: 1.1, casco_gorra: .4, casco_tanque: .9, capote: 2.6, correaje: .7, cartuchera: .62, granada_huevo: .55, granada_palo: .62,
  morral: 1.6, mochila: 3.4, mochila_grande: 5.2, manta: 1.8, rollo_lona: 1.4, cantimplora: 1.15, pala: 1.0, gamela: .45,
  fusil: 4.3, carabina: 3.5, subfusil: 4.5, ametralladora: 13.0, cintas_mg: 7.5, pistola: 1.3, radio: 11.5, radio_pecho: 5.5, carrete: 4.0, prismaticos: .9, botiquin: 3.4,
  herramientas: 5.2, morteros_proy: 3.0, panzerfaust: 6.2, coraza: 6.0, camilla: 5.2, sable: 1.0, capa: 1.4, bayoneta: .5, mortero: 1.5, mapas: .8
};
GE.WT = WT;
function weaponKey(t) {
  let k = t.wpn || t.k8 || t.wk || '', v = t.v32k || '';
  if (t.role && window.EIS50 && EIS50.mod && EIS50.mod.tropas && EIS50.mod.tropas.ROLES && EIS50.mod.tropas.ROLES[t.role]) { const cg = EIS50.mod.tropas.ROLES[t.role].gun; return cg == null || cg === 'stick' ? 'nada' : /smg/.test(cg) ? 'subfusil' : cg === 'c10' ? 'pistola' : cg === 'pzf' ? 'panzerfaust' : 'fusil'; }
  if (typeof k === 'string') {
    if (/^(lmg|bar|mg)/.test(k)) return 'ametralladora';
    if (/smg|stv|stick/.test(k)) return k === 'stick' ? 'nada' : 'subfusil';
    if (/^(c10|p$|revolver|pistol)/.test(k)) return 'pistola';
    if (/pzf/.test(k)) return 'panzerfaust';
    if (/^(carb)/.test(k)) return 'carabina';
    if (/^(r9|r$|mosin|rifle|r9s|gren)/.test(k) && k !== 'gren') return 'fusil';
  }
  if (t.mg9) return 'ametralladora';
  const kind = v.slice(2);
  if (kind === 'mg') return 'ametralladora'; if (kind === 'assault' || kind === 'storm') return 'subfusil';
  if (kind === 'officer' || kind === 'crew' || kind === 'knight' || kind === 'r12off' || kind === 'frust' || kind === 'pilot' || kind === 'medic') return 'pistola';
  if (kind === 'cav' || kind === 'scout') return 'carabina';
  return 'fusil';
}
const KEXTRA = {   /* extras propios del rol que ya llevan los constructores existentes */
  mg: { cintas_mg: 1, pistola: 0 }, mortar: { morteros_proy: 3, mortero: 0 }, observer: { prismaticos: 1, mapas: 1 }, medic: { botiquin: 1 }, sapper: { herramientas: 1 },
  officer: { prismaticos: 1, mapas: 1, sable: 1 }, assault: { coraza: 1 }, eng: { herramientas: 1 }, gren: {}, cav: { sable: 1 }, scout: { prismaticos: 1 }
};
const EISX = { radio: { radio: 1 }, chestradio: { radio_pecho: 1 }, reel: { carrete: 1 }, medic: { botiquin: 1 }, stretcherRoll: { camilla: 1 }, pack_pio: { herramientas: 1 }, shell: { morteros_proy: 3 }, pzfbag: { granada_palo: 2 }, camo: { capa: 1 }, cuirass: { coraza: 1 }, capote: { capote: 1 }, sabre: { sable: 1 }, nades: { granada_palo: 4 }, sturmbags: { cartuchera: 2, granada_palo: 2 }, binoc: { prismaticos: 1 }, holster: { pistola: 1 }, gunbag: { cintas_mg: 1 }, tube: { mapas: 1 }, apron: {} };
function items(t) {
  const u = (t && (t.g || t).userData) || {}, G5 = u.gear50, out = {}, add = (k, n) => { if (n) out[k] = (out[k] || 0) + n; };
  const sd = (typeof t.v32k === 'string' ? t.v32k : '') || (G5 ? (G5.fac === 'V' ? 'V:' : G5.fac === 'P' ? 'P:' : 'E:') + G5.kind : ''), fac = sd.charAt(0), kind = sd.slice(2);
  add('uniforme', 1);
  const L = u.lk50 || {}; if (L.coat || kind === 'winter') add('capote', 1);
  const hat = L.hat; add(hat === 'helm' || hat === 'm22' || hat === 'steel' || !hat ? 'casco_acero' : hat === 'leather' || hat === 'crew' || hat === 'flight' ? 'casco_tanque' : 'casco_gorra', 1);
  if (kind === 'crew' || kind === 'frust') { out.casco_acero = 0; out.casco_tanque = 1; out.casco_gorra = 0; }
  if (G5 && G5.spec) {
    const S = G5.spec;
    if (S.h) add('correaje', 1);
    add('cartuchera', (S.p | 0) * 2 + (S.r ? 2 : 0) + (kind === 'rifle' && !S.p ? 2 : 0));
    add(S.gt === 1 ? 'granada_palo' : 'granada_huevo', (S.gc | 0) + (S.gb | 0));
    add(['', 'morral', 'mochila', 'mochila_grande'][S.k | 0] || '', S.k ? 1 : 0);
    if (S.rl === 1) add('manta', 1); else if (S.rl === 2) add('rollo_lona', 1);
    if (S.cn) add('cantimplora', 1); if (S.sh) add('pala', 1); if (S.tn) add('gamela', 1);
  }
  if (fac === 'V' && (kind === 'r12' || kind === 'rifle') && L.roll) add('manta', 1);
  if (fac === 'V' && kind === 'r12' && !L.roll) add('cartuchera', 2);
  if (fac === 'P') { add('mochila', 1); add('rollo_lona', 1); add('cartuchera', 2); }
  const ex = KEXTRA[kind]; if (ex) for (const k in ex) add(k, ex[k]);
  /* Eisenmark: equipo por rol (eis_tropas) */
  if (t.role && window.EIS50 && EIS50.mod && EIS50.mod.tropas && EIS50.mod.tropas.ROLES) {
    const cfg = EIS50.mod.tropas.ROLES[t.role];
    if (cfg) { for (const e of cfg.eq || []) { const x = EISX[e]; if (x) for (const k in x) add(k, x[k]); } if (cfg.gear && cfg.gear.web) { add('correaje', 1); add('cartuchera', 6); } if (cfg.pack) add('morral', 1); if (cfg.officer) add('sable', 0); add('bayoneta', cfg.bay ? 1 : 0); add('casco_acero', cfg.helm === 'none' ? -1 : 0); }
  }
  if (typeof P !== 'undefined' && t === P) { add('granada_huevo', Math.max(0, P.grenades | 0)); add('cantimplora', 1); add('cartuchera', 4); }
  const w = weaponKey(t); if (w && w !== 'nada') add(w, 1);
  if (w === 'fusil' || w === 'carabina') add('bayoneta', 1);
  if (typeof t.mag === 'number' && isFinite(t.mag) && w === 'ametralladora') add('cintas_mg', 0);
  return out;
}
function weight(t) {
  if (!t) return 0; const it = items(t); let kg = 0; for (const k in it) kg += (WT[k] || 0) * it[k];
  kg = Math.round(kg * 10) / 10; const u = (t.g || t).userData; if (u) { u.kg50 = kg; u.items50 = it; } return kg;
}
const L0 = 6, L1 = 40;   /* 6 kg ≈ sin carga · 40 kg ≈ sobrecarga */
function load(t) { const kg = weight(t); const v = Math.max(0, Math.min(1, (kg - L0) / (L1 - L0))); const u = (t.g || t).userData; if (u) u.load50 = v; return Math.round(v * 1000) / 1000; }
GE.weight = weight; GE.load = load; GE.items = items;
GE.speedMul = t => 1 - .16 * load(t);   /* ayuda opcional para locomoción: 1.00 sin carga · 0.84 a tope */

/* costo de un soldado: mallas y vértices */
GE.cost = function (t) {
  const g = t && (t.g || t); let meshes = 0, verts = 0, own = 0; if (!g) return null;
  g.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.position) { meshes++; verts += o.geometry.attributes.position.count; } });
  const u = g.userData || {}; return { meshes, verts, gear: (u.gear50 && u.gear50.verts) | 0, kg: u.kg50, load: u.load50, ownMat: !!(t.mat50 || u.mat50) };
};
GE.stats = () => ({ ver: GE.ver, dressed: GE.dressed, err: GE.err, last: GE.last, meshAdded: GE.meshAdded | 0, detail: dtl() });
})();
