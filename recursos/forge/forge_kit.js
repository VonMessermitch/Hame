/* =========================================================================
   recursos/forge/forge_kit.js — AETHRION 3D FORGE · CATÁLOGO DE KITS REUTILIZABLES
   window.FORGEKIT · Three.js r128 (global THREE). Medio poly / PS2-era / FPS clásico.
   Sin dependencias del motor ni de un nivel: sirve en cualquier mapa (como fort_kit.js).
   Galería para ver las piezas: recursos/forge/galeria.html

   QUÉ ES
     · 15 kits procedurales con volumen real: ExtrudeGeometry con bisel (cajas
       redondeadas, tablones, tapas), LatheGeometry (faroles, barriles, bidones,
       bolardo), TubeGeometry (cables, correas, cabos, ganchos), TorusGeometry
       (aros, rollos, cintas, abrazaderas), cilindros, conos y esferas.
     · Cada kit se fusiona en UNA BufferGeometry (position, normal, uv, color por
       vértice) con 2 materiales MeshStandardMaterial compartidos por todo el
       catálogo (forge_cuerpo, forge_metal). La geometría se cachea por kit y se
       comparte entre todas las instancias (no se crea geometría durante el juego).
     · Cada pieza declara su huella de colisión (hw, hd, h) y FORGEKIT.crear()
       agrega la caja a obstB con el formato del motor ({x,z,hw,hd,h,y0?}),
       ajustada al giro y a la escala, igual que cualquier pieza de PIEZAS50.

   API
     FORGEKIT.kits                        { id: {id,nombre,cat,hw,hd,h,tris,nota} }
     FORGEKIT.build(id)                   BufferGeometry fusionada y cacheada (o null)
     FORGEKIT.mats()                      { c, m } materiales compartidos
     FORGEKIT.tris(id)                    triángulos del kit
     FORGEKIT.crear(id, x, z, opts)       coloca la pieza; opts={ry,y,escala,colision:true,scene}
                                          -> {key,g,ob,x,z,ry,quitar()}
     FORGEKIT.quitar(r)                   saca la malla de escena y su colisión
     FORGEKIT.libre(id, x, z, opts)       true si la huella no choca con obstB
     FORGEKIT.registrar()                 registra cada kit en PIEZAS50 (id 'forge_'+kit)
     FORGEKIT.selfTest()                  control de calidad de todos los kits
     FORGEKIT.audit()                     piezas colocadas, tris, NaN, errores

   x,z de crear() son ABSOLUTOS (como en PIEZAS50.crear). En galería: opts.scene.
   ========================================================================= */
(function () {
'use strict';
var W = window;
if (W.__FORGEKIT__) return;
var T = W.THREE; if (!T) return;
W.__FORGEKIT__ = true;

var VER = { version: '2.2.0', kits: 0, tris: 0, geoCache: 0, mats: 0, errores: 0, errs: [], piezas: [], colocadas: 0, trisColocados: 0 };

/* ------------------------------------------------------------------ PRNG y paleta */
function rng(seed) { var a = (seed >>> 0) || 1; a ^= a >>> 16; a = Math.imul(a, 0x7feb352d); a ^= a >>> 15; a = Math.imul(a, 0x846ca68b); a ^= a >>> 16;
  return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shade(hex, k) { var r = (hex >> 16 & 255) * k, g = (hex >> 8 & 255) * k, b = (hex & 255) * k;
  function c(v) { return v < 0 ? 0 : v > 255 ? 255 : v | 0; } return (c(r) << 16) | (c(g) << 8) | c(b); }
var C = { LEA: 0x4a3420, LEAD: 0x2c2016, CANV: 0x82714e, CANVD: 0x65573a, STEEL: 0x6a6e74, STEELD: 0x383c40,
  BRASS: 0xb08c3a, COPPER: 0x9a5a32, WOOD: 0x7c5834, WOODD: 0x553a22, WOODL: 0x8f6a40, ROPE: 0xa8946a, OLIVE: 0x565e42,
  KHAKI: 0x8f7f58, IRON: 0x3a3d40, DARK: 0x1a1a18, GOLD: 0xc9a23a, BONE: 0xd8d0b0, PURP: 0x4a2c66, RED: 0x8a2a22,
  GREEN: 0x5a7a3a, GREENK: 0x3a4a22, GREEND: 0x2e3a1c, GLAS: 0xd8c070, GLASD: 0x8a9a8a, PAINT: 0x8a8a4a, WHITE: 0xd8d4c4,
  RUST: 0x6a3e2a, COAL: 0x1e1c1a, TARP: 0x5e6248 };

/* ------------------------------------------------------------------ toolkit de geometría (cacheado) */
var GC = new Map();
function gc(k, fn) { var g = GC.get(k); if (!g) { g = fn(); GC.set(k, g); VER.geoCache = GC.size; } return g; }
function gbox(w, h, d) { return gc('b' + w + '|' + h + '|' + d, function () { return new T.BoxGeometry(w, h, d); }); }
function gcyl(rt, rb, h, s) { return gc('c' + rt + '|' + rb + '|' + h + '|' + s, function () { return new T.CylinderGeometry(rt, rb, h, s || 8); }); }
function gsph(r, ws, hs) { return gc('s' + r + '|' + ws + '|' + hs, function () { return new T.SphereGeometry(r, ws, hs); }); }
function gcone(r, h, s) { return gc('k' + r + '|' + h + '|' + s, function () { return new T.ConeGeometry(r, h, s); }); }
function gtor(r, t, rs, ts) { return gc('t' + r + '|' + t + '|' + rs + '|' + ts, function () { return new T.TorusGeometry(r, t, rs, ts); }); }
function glathe(pts, seg) { return gc('l' + JSON.stringify(pts) + '|' + seg, function () { return new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), seg); }); }
function gtube(pts, r, ts, rs) { return gc('u' + JSON.stringify(pts) + '|' + r + '|' + ts + '|' + rs, function () { return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })), ts, r, rs, false); }); }
function rbox(w, h, d, r) {
  var rr = Math.min(r === undefined ? 0.012 : r, w * 0.45, h * 0.45);
  return gc('r' + w + '|' + h + '|' + d + '|' + rr, function () {
    var sh = new T.Shape(), x = w / 2, y = h / 2;
    sh.moveTo(-x + rr, -y); sh.lineTo(x - rr, -y); sh.quadraticCurveTo(x, -y, x, -y + rr);
    sh.lineTo(x, y - rr); sh.quadraticCurveTo(x, y, x - rr, y);
    sh.lineTo(-x + rr, y); sh.quadraticCurveTo(-x, y, -x, y - rr);
    sh.lineTo(-x, -y + rr); sh.quadraticCurveTo(-x, -y, -x + rr, -y);
    var bt = Math.min(0.008, d * 0.18), bz = Math.min(0.006, rr * 0.5), dz = Math.max(0.002, d - 2 * bt);
    var g = new T.ExtrudeGeometry(sh, { depth: dz, bevelEnabled: true, bevelThickness: bt, bevelSize: bz, bevelSegments: 1, curveSegments: 3 });
    g.translate(0, 0, -dz / 2);
    return g;
  });
}
var M = null;
function mats() {
  if (M) return M;
  M = { c: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.03, name: 'forge_cuerpo' }),
        m: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35, name: 'forge_metal' }) };
  VER.mats = 2; return M;
}

/* ------------------------------------------------------------------ ensamblador de piezas */
function K() {
  var L = [];
  var a = {
    raw: function (geo, col, x, y, z, rx, ry, rz, sx, sy, sz, sh) {
      var s; if (sx === undefined) s = [1, 1, 1]; else if (Array.isArray(sx)) s = sx; else s = [sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz];
      L.push({ g: geo, c: col, p: [x || 0, y || 0, z || 0], r: [rx || 0, ry || 0, rz || 0], s: s, sh: sh === undefined ? 1 : sh }); return a;
    },
    rbox: function (w, h, d, col, x, y, z, rx, ry, rz, sh, r) { return a.raw(rbox(w, h, d, r), col, x, y, z, rx, ry, rz, 1, 1, 1, sh); },
    box: function (w, h, d, col, x, y, z, rx, ry, rz, sh) { return a.raw(gbox(w, h, d), col, x, y, z, rx, ry, rz, 1, 1, 1, sh); },
    cyl: function (rt, rb, h, col, x, y, z, rx, ry, rz, seg, sh) { return a.raw(gcyl(rt, rb, h, seg || 8), col, x, y, z, rx, ry, rz, 1, 1, 1, sh); },
    sph: function (r, col, x, y, z, rx, ry, rz, sx, sy, sz, sh) { return a.raw(gsph(r, 8, 6), col, x, y, z, rx, ry, rz, sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz, sh); },
    cone: function (r, h, col, x, y, z, rx, ry, rz, seg, sh) { return a.raw(gcone(r, h, seg || 6), col, x, y, z, rx, ry, rz, 1, 1, 1, sh); },
    tor: function (r, t, col, x, y, z, rx, ry, rz, rs, ts, sh) { return a.raw(gtor(r, t, rs || 4, ts || 10), col, x, y, z, rx, ry, rz, 1, 1, 1, sh); },
    lathe: function (pts, seg, col, x, y, z, rx, ry, rz, sh) { return a.raw(glathe(pts, seg), col, x, y, z, rx, ry, rz, 1, 1, 1, sh); },
    tube: function (pts, r, col, x, y, z, ts, rs, sh) { return a.raw(gtube(pts, r, ts || 8, rs || 4), col, x, y, z, 0, 0, 0, 1, 1, 1, sh); },
    build: function () { return L; }
  };
  return a;
}
var NI = new WeakMap();
function nonIdx(geo) { var g = NI.get(geo); if (!g) { g = geo.index ? geo.toNonIndexed() : geo; NI.set(geo, g); } return g; }
function tris(g) { return (g.index ? g.index.count : g.attributes.position.count) / 3; }
function mergeParts(parts) {
  var list = [], nv = 0, i;
  for (i = 0; i < parts.length; i++) { var pg = nonIdx(parts[i].g); var n = pg.attributes.position.count; list.push({ g: pg, p: parts[i], n: n }); nv += n; }
  var pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3);
  var m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sv = new T.Vector3(), tv = new T.Vector3();
  var v = new T.Vector3(), nm = new T.Matrix3(), c = new T.Color(); var o = 0;
  for (i = 0; i < list.length; i++) {
    var p = list[i].p, g = list[i].g;
    e.set(p.r[0], p.r[1], p.r[2]); q.setFromEuler(e); sv.set(p.s[0], p.s[1], p.s[2]); tv.set(p.p[0], p.p[1], p.p[2]);
    m.compose(tv, q, sv); nm.getNormalMatrix(m); c.setHex(p.c); var sh = p.sh;
    var P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (var j = 0; j < list[i].n; j++) {
      v.fromBufferAttribute(P, j).applyMatrix4(m);
      pos[(o + j) * 3] = v.x; pos[(o + j) * 3 + 1] = v.y; pos[(o + j) * 3 + 2] = v.z;
      if (N) { v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); nor[(o + j) * 3] = v.x; nor[(o + j) * 3 + 1] = v.y; nor[(o + j) * 3 + 2] = v.z; } else nor[(o + j) * 3 + 1] = 1;
      if (U) { uv[(o + j) * 2] = U.getX(j); uv[(o + j) * 2 + 1] = U.getY(j); }
      col[(o + j) * 3] = c.r * sh; col[(o + j) * 3 + 1] = c.g * sh; col[(o + j) * 3 + 2] = c.b * sh;
    }
    o += list[i].n;
  }
  var out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.BufferAttribute(nor, 3));
  out.setAttribute('uv', new T.BufferAttribute(uv, 2));
  out.setAttribute('color', new T.BufferAttribute(col, 3));
  out.computeBoundingBox(); out.computeBoundingSphere();
  return out;
}
var KG = new Map();
function build(key) {
  var geo = KG.get(key);
  if (!geo) {
    var def = DEFS[key]; if (!def) return null;
    try {
      geo = mergeParts(def.fn());
      if (def.esc && def.esc !== 1) { geo.scale(def.esc, def.esc, def.esc); geo.computeBoundingBox(); geo.computeBoundingSphere(); }
      geo.userData.forgeKit = key; KG.set(key, geo); VER.geoCache = GC.size + KG.size;
    } catch (e) { VER.errores++; if (VER.errs.length < 8) VER.errs.push(key + ': ' + (e && e.message || e)); return null; }
  }
  return geo;
}

/* ------------------------------------------------------------------ perfiles reutilizables */
var LAMP = [[0, 0], [.07, 0], [.085, .02], [.08, .1], [.06, .16], [.035, .19], [.03, .22], [0, .22]];
var BARRIL = [[0, 0], [.2, 0], [.25, .03], [.29, .14], [.3, .32], [.29, .5], [.25, .61], [.2, .64], [0, .64]];
var BOLARDO = [[0, 0], [.2, 0], [.2, .06], [.14, .1], [.12, .2], [.12, .4], [.15, .44], [.15, .5], [.1, .52], [0, .52]];
var BIDON = [[0, 0], [.14, 0], [.16, .02], [.16, .34], [.14, .38], [.06, .4], [.05, .44], [0, .44]];

/* farol de campaña (base + tubo de vidrio + corona + asa) */
function farol(k, x, y, z, s) {
  s = s || 1;
  k.cyl(.09 * s, .1 * s, .05 * s, C.STEELD, x, y + .025 * s, z, 0, 0, 0, 10, .92);
  k.lathe(LAMP, 9, C.GLAS, x, y + .05 * s, z, 0, 0, 0, .95);
  k.cyl(.075 * s, .085 * s, .03 * s, C.STEELD, x, y + .29 * s, z, 0, 0, 0, 9, .9);
  k.tor(.075 * s, .011 * s, C.STEELD, x, y + .32 * s, z, 1.5708, 0, 0, 4, 10, .9);
}
/* bidón de combustible con asa y tapón */
function bidon(k, x, y, z, ry, col, s) {
  s = s || 1;
  k.lathe(BIDON, 8, col || C.OLIVE, x, y, z, 0, ry || 0, 0, s);
  k.rbox(.16 * s, .025 * s, .05 * s, C.STEELD, x, y + .41 * s, z, 0, ry || 0, 0, .9, .01);
  k.cyl(.028 * s, .028 * s, .04 * s, C.BRASS, x + Math.cos(ry || 0) * .09 * s, y + .43 * s, z - Math.sin(ry || 0) * .09 * s, 0, 0, 0, 6, .92);
}
/* caja de munición abierta con cartuchos (base, tapa levantada, herrajes) */
function cajaAbierta(k, x, y, z, ry, n, s) {
  s = s || 1; var i, lx, lz, a = ry || 0, ca = Math.cos(a), sa = Math.sin(a);
  k.rbox(.52 * s, .26 * s, .32 * s, C.OLIVE, x, y + .13 * s, z, 0, a, 0, .94, .02);
  k.rbox(.54 * s, .05 * s, .34 * s, C.WOODD, x, y + .28 * s, z, 0, a, 0, .9, .012);
  k.rbox(.56 * s, .03 * s, .34 * s, C.OLIVE, x - sa * .26 * s, y + .46 * s, z - ca * .26 * s, -1.02, a, 0, .92, .012);
  k.rbox(.1 * s, .04 * s, .03 * s, C.BRASS, x + sa * .17 * s, y + .31 * s, z + ca * .17 * s, 0, a, 0, .9, .008);
  for (i = 0; i < (n || 5); i++) {
    lx = (-.18 + i * (.36 / Math.max(1, (n || 5) - 1))) * s; lz = .02 * s;
    k.cyl(.02 * s, .02 * s, .11 * s, C.BRASS, x + ca * lx - sa * lz, y + .31 * s, z + sa * lx + ca * lz, 0, 0, 0, 6, .95);
    k.cone(.02 * s, .05 * s, C.STEELD, x + ca * lx - sa * lz, y + .39 * s, z + sa * lx + ca * lz, 0, 0, 0, 6, .92);
  }
}

/* ================================================================== KITS */
/* 1 · PUESTO DE MANDO DE CAMPAÑA (mesa de mapas, teléfono, radio, farol, banquetas) */
function buildPuestoMando() {
  var k = K(), sx, sz;
  /* mesa de mapas */
  k.rbox(1.9, .07, 1.0, C.WOOD, 0, .8, 0, 0, 0, 0, .95, .03);
  k.rbox(1.96, .05, .18, C.WOODD, 0, .745, -.44, 0, 0, 0, .9, .015);
  for (sx = -1; sx <= 1; sx += 2) for (sz = -1; sz <= 1; sz += 2) k.rbox(.085, .77, .085, C.WOODD, sx * .84, .385, sz * .38, 0, 0, 0, .93, .02);
  for (sz = -1; sz <= 1; sz += 2) k.rbox(1.64, .05, .06, C.WOODD, 0, .17, sz * .38, 0, 0, 0, .9, .015);
  k.rbox(1.64, .05, .06, C.WOODD, 0, .6, -.38, 0, 0, 0, .9, .015);
  /* mapa con relieve, regla, compás, lápiz y jarro */
  k.rbox(.8, .012, .56, C.BONE, -.32, .842, .02, 0, .1, 0, .97, .008);
  k.rbox(.3, .022, .16, C.GREENK, -.36, .854, .04, 0, .1, 0, .95, .008);
  k.rbox(.14, .03, .12, C.CANV, -.47, .86, .09, 0, .1, 0, .95, .01);
  k.rbox(.2, .016, .05, C.OLIVE, -.17, .856, -.07, 0, .1, 0, .9, .006);
  k.rbox(.22, .014, .035, C.BRASS, .2, .848, .2, 0, -.45, 0, .9, .006);
  k.cyl(.014, .014, .1, C.STEELD, .34, .86, .13, 1.5708, 0, .6, 6, .9);
  k.tor(.045, .008, C.BRASS, -.04, .852, .23, 1.5708, 0, 0, 4, 10, .92);
  k.cyl(.04, .035, .1, C.STEEL, -.72, .895, -.18, 0, 0, 0, 8, .9);
  k.tor(.026, .007, C.STEEL, -.68, .895, -.18, 0, 0, 0, 4, 8, .9);
  /* teléfono de campaña: caja, auricular, manivela, cable hacia la radio */
  k.rbox(.3, .14, .22, C.STEELD, .52, .865, -.06, 0, .1, 0, .92, .02);
  k.rbox(.26, .03, .18, C.OLIVE, .52, .95, -.06, 0, .1, 0, .9, .01);
  k.tube([[.36, .93, -.06], [.42, .99, -.01], [.52, .995, .0], [.64, .99, -.03], [.68, .94, -.08]], .016, C.DARK, 0, 0, 0, 6, 4, .95);
  k.cyl(.014, .014, .09, C.STEEL, .52, .88, .08, 0, 1.5708, 0, 7, .9);
  k.tor(.022, .007, C.STEEL, .67, .88, .07, 0, 0, 0, 4, 8, .9);
  k.tube([[.4, .82, -.14], [.3, .78, -.26], [.1, .8, -.3], [-.1, .84, -.28]], .012, C.LEAD, 0, 0, 0, 6, 4, .9);
  /* estación de radio sobre caja: caja, set, diales, ventana, parlante, auriculares, antena */
  k.rbox(.6, .38, .44, C.OLIVE, .42, .19, -.62, 0, 0, 0, .94, .025);
  k.rbox(.64, .05, .48, C.WOODD, .42, .4, -.62, 0, 0, 0, .9, .015);
  for (sx = -1; sx <= 1; sx += 2) k.rbox(.07, .08, .03, C.BRASS, .42 + sx * .26, .58, -.44, 0, 0, 0, .88, .008);
  k.rbox(.46, .28, .3, C.DARK, .42, .56, -.62, 0, 0, 0, .94, .02);
  for (sx = -1; sx <= 1; sx++) k.cyl(.024, .024, .03, C.BRASS, .42 + sx * .13, .6, -.462, 1.5708, 0, 0, 8, .95);
  k.rbox(.2, .06, .012, C.GLAS, .49, .52, -.464, 0, 0, 0, .9, .004);
  for (sx = 0; sx < 3; sx++) k.rbox(.1, .012, .012, C.STEEL, .27, .56 + sx * .03, -.464, 0, 0, 0, .85, .004);
  k.tor(.05, .01, C.STEELD, .42, .82, -.62, 1.5708, 0, 0, 4, 10, .9);
  for (sx = -1; sx <= 1; sx += 2) k.cyl(.032, .032, .025, C.DARK, .42 + sx * .05, .82, -.6, 0, 0, sx * .2, 8, .9);
  k.cyl(.008, .01, .9, C.STEELD, .62, .52, -.66, 0, 0, 0, 5, .9);
  k.cyl(.006, .009, .9, C.STEELD, .63, 1.42, -.66, 0, 0, .05, 5, .9);
  k.sph(.022, C.STEELD, .655, 1.88, -.66, 0, 0, 0, 1, 1, 1, .9);
  /* farol de campaña */
  farol(k, -.8, 0, .58, 1);
  /* dos banquetas plegables */
  var BS = [[.5, .68, .3], [-.52, .76, -.4]], i, a, bx, bz, br;
  for (i = 0; i < BS.length; i++) {
    bx = BS[i][0]; bz = BS[i][1]; br = BS[i][2];
    k.cyl(.17, .17, .04, C.WOOD, bx, .46, bz, 0, br, 0, 10, .94);
    for (a = 0; a < 3; a++) { var an = br + a * 2.094; k.rbox(.035, .45, .035, C.WOODD, bx + Math.sin(an) * .1, .23, bz + Math.cos(an) * .1, Math.cos(an) * .12, 0, -Math.sin(an) * .12, .9, .012); }
  }
  /* caja de munición junto a la mesa */
  cajaAbierta(k, -.52, 0, .24, .3, 4, .95);
  k.rbox(.6, .02, .05, C.LEA, -.52, .27, .42, 0, .3, 0, .9, .006);
  /* rollo de mapa y estuche de campaña en el piso */
  k.cyl(.05, .05, .95, C.BONE, .98, .05, .62, 0, 0, 1.5708, 9, .93);
  k.tor(.052, .01, C.LEA, .98, .05, .62, 0, 0, 1.5708, 4, 10, .88);
  k.tor(.052, .01, C.LEA, 1.28, .05, .62, 0, 0, 1.5708, 4, 10, .88);
  return k.build();
}

/* 2 · NIDO DE AMETRALLADORA (parapeto de sacos en L con muesca, MG pesada sobre trípode con cinta,
   caja abierta, bidón de agua con manguera, cañón de repuesto, casco y vainas). Frente = +z */
function buildNidoMg() {
  var k = K(), i, j, x, y, my = .9;
  /* parapeto frontal: 3 hiladas completas y 4.ª con muesca para el cañón */
  for (j = 0; j < 3; j++) for (i = 0; i < 4; i++) {
    x = -.78 + i * .52 + (j % 2 ? .05 : 0);
    k.rbox(.52, .2, .3, shade(C.KHAKI, .9 + ((i + j) % 3) * .05), x, .11 + j * .21, .34 + (j % 2) * .03, 0, i % 2 ? .06 : -.05, 0, .95, .09);
  }
  k.rbox(.5, .2, .3, C.CANV, -.78, .74, .34, 0, .04, 0, .94, .09);
  k.rbox(.48, .2, .3, C.KHAKI, -.26, .74, .35, 0, -.05, 0, .93, .09);
  k.rbox(.46, .19, .3, C.KHAKI, .72, .74, .34, 0, .2, 0, .93, .09);
  /* ala izquierda en L (3 hiladas) */
  for (j = 0; j < 3; j++) for (i = 0; i < 2; i++)
    k.rbox(.3, .2, .5, shade(C.CANV, .92 + ((i + j) % 2) * .06), -.94 + (j % 2) * .03, .11 + j * .21, .06 - i * .5, 0, .04, 0, .94, .09);
  /* casco sobre el parapeto */
  k.sph(.13, C.OLIVE, -.52, .9, .35, 0, 0, 0, 1, .72, 1.12, .92);
  k.rbox(.3, .03, .04, C.STEELD, -.52, .83, .35, 0, 0, 0, .9, .01);
  /* ametralladora pesada sobre trípode, apuntando al frente (+z) */
  k.tube([[0, .74, -.22], [-.42, .02, .24]], .024, C.STEELD, 0, 0, 0, 6, 4, .92);
  k.tube([[0, .74, -.22], [.42, .02, .24]], .024, C.STEELD, 0, 0, 0, 6, 4, .92);
  k.tube([[0, .74, -.22], [0, .02, -.72]], .024, C.STEELD, 0, 0, 0, 6, 4, .92);
  k.cyl(.06, .07, .1, C.STEELD, 0, .76, -.22, 0, 0, 0, 8, .9);
  k.rbox(.16, .1, .22, C.STEELD, 0, .83, -.18, 0, 0, 0, .92, .02);
  k.rbox(.17, .17, .44, C.STEELD, 0, my, -.04, 0, 0, 0, .94, .025);
  k.rbox(.19, .05, .3, C.STEELD, 0, my + .09, -.06, 0, 0, 0, .9, .015);
  /* camisa de agua, anillos, boca y apagallamas */
  k.cyl(.075, .075, .62, C.STEELD, 0, my, .46, 1.5708, 0, 0, 10, .93);
  for (i = 0; i < 4; i++) k.tor(.08, .012, C.STEELD, 0, my, .22 + i * .16, 0, 0, 0, 4, 10, .9);
  k.cyl(.05, .07, .1, C.STEELD, 0, my, .8, 1.5708, 0, 0, 10, .9);
  k.cyl(.028, .04, .16, C.DARK, 0, my, .9, 1.5708, 0, 0, 8, .9);
  k.cone(.055, .12, C.DARK, 0, my, 1.0, 1.5708, 0, 0, 8, .9);
  /* culata y empuñaduras de pala */
  k.rbox(.1, .13, .18, C.STEELD, 0, my, -.32, 0, 0, 0, .9, .02);
  for (i = -1; i <= 1; i += 2) k.rbox(.035, .15, .035, C.WOODD, i * .1, my - .02, -.44, .25, 0, 0, .92, .012);
  k.rbox(.12, .03, .03, C.STEELD, 0, my - .06, -.4, 0, 0, 0, .9, .008);
  /* cinta de munición desde la caja abierta hasta la alimentación */
  k.tube([[-.5, .36, -.02], [-.42, .55, -.04], [-.3, .78, -.08], [-.16, .93, -.08], [-.06, .97, -.06]], .03, C.BRASS, 0, 0, 0, 10, 5, .95);
  for (i = 0; i < 5; i++) k.cyl(.018, .018, .09, C.BRASS, -.42 + i * .075, .6 + i * .085, -.07, 0, 0, 1.2, 6, .95);
  cajaAbierta(k, -.62, 0, -.06, .25, 6, 1);
  /* bidón de agua con manguera a la camisa */
  k.cyl(.13, .13, .42, C.OLIVE, .62, .21, -.08, 0, 0, 0, 10, .93);
  k.cyl(.05, .05, .04, C.STEELD, .62, .44, -.08, 0, 0, 0, 8, .9);
  k.tube([[.62, .44, -.08], [.52, .56, -.04], [.36, .62, .06], [.2, .72, .2], [.08, .84, .24]], .016, C.DARK, 0, 0, 0, 8, 4, .9);
  /* cañón de repuesto sobre tacos */
  k.rbox(.12, .06, .3, C.WOODD, .6, .03, -.52, 0, .1, 0, .9, .015);
  k.rbox(.12, .06, .3, C.WOODD, .1, .03, -.56, 0, -.1, 0, .9, .015);
  k.tube([[.78, .12, -.52], [.4, .14, -.54], [.02, .12, -.56]], .032, C.STEEL, 0, 0, 0, 8, 5, .92);
  /* vainas servidas */
  var V = [[-.78, .2], [-.7, -.3], [-.86, -.6], [-.24, .02], [.3, .1]];
  for (i = 0; i < V.length; i++) k.cyl(.018, .015, .075, C.BRASS, V[i][0], .038, V[i][1], 1.5708, i * 1.1, 0, 6, .95);
  return k.build();
}

/* 3 · ANDÉN DE ESTACIÓN (poste de señal, tambores, cajones, rollo de cable, banco, baúl) */
function buildEstacion() {
  var k = K(), i, D;
  /* poste de señal con brazo semáforo, contrapeso y farol */
  k.rbox(.36, .14, .36, C.STEELD, -.15, .07, 0, 0, 0, 0, .92, .02);
  k.cyl(.035, .045, 2.15, C.IRON, -.15, 1.17, 0, 0, 0, 0, 8, .92);
  k.rbox(.95, .07, .07, C.IRON, .3, 2.14, 0, 0, 0, 0, .9, .015);
  k.rbox(.62, .17, .04, C.RED, .5, 2.0, 0, 0, .42, 0, .94, .015);
  k.rbox(.4, .05, .05, C.WHITE, .2, 2.2, 0, 0, .42, 0, .9, .012);
  k.rbox(.16, .2, .1, C.IRON, -.08, 2.04, 0, 0, 0, 0, .9, .02);
  k.sph(.05, C.STEELD, -.08, 1.84, 0, 0, 0, 0, 1, 1, 1, .9);
  k.rbox(.26, .28, .26, C.DARK, -.15, 2.4, 0, 0, 0, 0, .94, .02);
  k.rbox(.18, .18, .02, C.GLAS, -.15, 2.4, .135, 0, 0, 0, .95, .006);
  k.rbox(.18, .18, .02, C.GLAS, -.15, 2.4, -.135, 0, 0, 0, .95, .006);
  k.rbox(.02, .18, .18, C.GLAS, -.285, 2.4, 0, 0, 0, 0, .95, .006);
  k.cone(.21, .17, C.IRON, -.15, 2.63, 0, 0, .7854, 0, 4, .9);
  /* dos tambores de aceite con aros, tapón y abolladura de color */
  var TB = [[.58, .3, C.OLIVE], [.54, .82, C.DARK]];
  for (i = 0; i < TB.length; i++) {
    D = TB[i];
    k.lathe(BARRIL, 10, D[2], D[0], 0, D[1], 0, 0, 0, .95);
    k.tor(.296, .014, C.STEELD, D[0], .2, D[1], 0, 0, 0, 4, 12, .9);
    k.tor(.296, .014, C.STEELD, D[0], .44, D[1], 0, 0, 0, 4, 12, .9);
    k.cyl(.04, .04, .03, C.STEELD, D[0], .66, D[1], 0, 0, 0, 7, .9);
    k.rbox(.2, .14, .02, C.RUST, D[0] + .14, .3, D[1] + .27, 0, .35, 0, .85, .006);
  }
  /* cajones de carga: uno grande, dos encima y etiquetas */
  k.rbox(.9, .5, .62, C.WOOD, 0, .25, -.56, 0, .14, 0, .95, .025);
  k.rbox(.94, .06, .66, C.WOODD, 0, .53, -.56, 0, .14, 0, .9, .015);
  k.rbox(.6, .38, .44, C.CANVD, -.04, .75, -.56, 0, -.2, 0, .94, .02);
  k.rbox(.62, .05, .46, C.WOODD, -.04, .965, -.56, 0, -.2, 0, .9, .012);
  k.rbox(.36, .3, .3, C.WOOD, .68, .68, -.68, 0, .5, 0, .93, .02);
  k.rbox(.38, .04, .32, C.WOODD, .68, .85, -.68, 0, .5, 0, .88, .01);
  for (i = -1; i <= 1; i += 2) k.rbox(.08, .1, .02, C.BRASS, i * .3, .34, -.25 + i * .04, 0, .14, 0, .88, .006);
  k.rbox(.5, .02, .04, C.STEELD, 0, .62, -.56, 0, .14, 0, .88, .006);
  /* rollo de cable telefónico en soporte de madera */
  k.rbox(.5, .06, .08, C.WOODD, .28, .05, .58, 0, .35, 0, .9, .012);
  k.rbox(.5, .06, .08, C.WOODD, .14, .05, .72, 0, .35, 0, .9, .012);
  k.tor(.2, .05, C.ROPE, .21, .07, .65, 1.5708, .35, 0, 5, 14, .93);
  k.tor(.2, .05, C.ROPE, .21, .15, .66, 1.5708, .35, 0, 5, 14, .9);
  k.tor(.18, .045, C.ROPE, .2, .22, .65, 1.5708, .6, .3, 5, 12, .86);
  k.tube([[.38, .2, .62], [.5, .1, .7], [.6, .03, .62], [.72, .03, .5], [.82, .03, .56]], .022, C.LEAD, 0, 0, 0, 8, 4, .9);
  /* banco de andén con respaldo */
  k.rbox(1.2, .07, .34, C.WOOD, .34, .44, 1.08, 0, .06, 0, .94, .02);
  k.rbox(1.2, .07, .2, C.WOOD, .34, .78, 1.23, -.18, .06, 0, .9, .02);
  for (i = -1; i <= 1; i += 2) {
    k.rbox(.08, .44, .3, C.WOODD, .34 + i * .24, .22, 1.08, 0, .06, 0, .9, .015);
    k.rbox(.06, .5, .05, C.IRON, .34 + i * .24, .58, 1.24, -.18, .06, 0, .9, .012);
  }
  /* baúl de viajero con correas y asa */
  k.rbox(.62, .34, .38, C.LEA, -.62, .17, .98, 0, -.18, 0, .94, .03);
  k.rbox(.64, .06, .4, shade(C.LEA, .82), -.62, .36, .98, 0, -.18, 0, .9, .02);
  for (i = -1; i <= 1; i += 2) k.rbox(.06, .36, .4, C.LEAD, -.62 + i * .18, .18, .98, 0, -.18, 0, .9, .012);
  k.tor(.06, .012, C.LEAD, -.62, .4, .98, 0, -.18, 0, 4, 10, .9);
  return k.build();
}

/* 4 · ANDAMIO DE MUELLE (bolardo con cabo, cajas, barril, poste con farol, gancho de estiba) */
function buildAndamio() {
  var k = K(), i;
  /* bolardo con cabo enrollado y cabo que se va al agua */
  k.lathe(BOLARDO, 10, C.IRON, 0, 0, 0, 0, 0, 0, .95);
  k.tor(.3, .05, C.ROPE, 0, .08, 0, 1.5708, 0, 0, 5, 14, .92);
  k.tor(.3, .05, C.ROPE, 0, .16, 0, 1.5708, 0, .2, 5, 14, .9);
  k.tor(.27, .045, C.ROPE, 0, .23, 0, 1.5708, 0, .4, 5, 12, .86);
  k.tube([[.26, .14, .22], [.55, .07, .45], [.9, .04, .62], [1.2, .03, .5]], .03, C.ROPE, 0, 0, 0, 10, 5, .9);
  /* cajas de carga apiladas con correas */
  k.rbox(.8, .3, .5, C.CANV, -.65, .15, .42, 0, .2, 0, .94, .02);
  k.rbox(.84, .05, .54, C.WOODD, -.65, .32, .42, 0, .2, 0, .9, .015);
  k.rbox(.74, .28, .46, C.WOOD, -.62, .62, .44, 0, -.12, 0, .94, .02);
  k.rbox(.78, .05, .5, C.WOODD, -.62, .78, .44, 0, -.12, 0, .9, .015);
  for (i = -1; i <= 1; i += 2) {
    k.rbox(.08, .06, .04, C.BRASS, -.62 + i * .2, .66, .67, 0, -.12, 0, .88, .006);
    k.rbox(.06, .34, .52, C.LEA, -.65 + i * .26, .16, .42, 0, .2, 0, .9, .012);
  }
  k.rbox(.74, .28, .44, C.CANVD, -.64, .16, .98, 0, .55, 0, .92, .02);
  k.rbox(.78, .05, .48, C.WOODD, -.64, .32, .98, 0, .55, 0, .9, .015);
  /* barril de madera con aros, tapa y grifo */
  k.lathe(BARRIL, 10, C.WOODD, .62, 0, .52, 0, 0, 0, 1);
  k.tor(.3, .016, C.IRON, .62, .14, .52, 0, 0, 0, 4, 12, .9);
  k.tor(.305, .016, C.IRON, .62, .46, .52, 0, 0, 0, 4, 12, .9);
  k.cyl(.24, .24, .03, C.WOOD, .62, .65, .52, 0, 0, 0, 10, .93);
  k.cyl(.03, .03, .1, C.STEELD, .9, .3, .52, 0, 0, 1.5708, 6, .9);
  k.rbox(.04, .03, .04, C.BRASS, .96, .3, .52, 0, 0, 0, .9, .006);
  /* poste con farol y brazo */
  k.cyl(.032, .042, 1.8, C.WOODD, -.95, .9, -.15, 0, 0, 0, 8, .93);
  k.rbox(.42, .05, .05, C.WOODD, -.77, 1.74, -.15, 0, 0, 0, .9, .015);
  k.cyl(.012, .012, .12, C.IRON, -.59, 1.66, -.15, 0, 0, 0, 5, .9);
  farol(k, -.59, 1.38, -.15, .82);
  k.cyl(.05, .06, .04, C.STEELD, -.59, 1.58, -.15, 0, 0, 0, 8, .9);
  /* gancho de estiba y argolla */
  k.tube([[.35, .03, .25], [.48, .05, .38], [.62, .08, .36], [.72, .14, .28], [.68, .2, .22]], .02, C.STEELD, 0, 0, 0, 10, 5, .92);
  k.tor(.05, .014, C.STEELD, .35, .04, .25, 1.5708, 0, .4, 4, 10, .9);
  /* tablón suelto y salvavidas de corcho */
  k.rbox(.14, .05, 1.4, C.WOODL, 1.02, .03, .1, 0, .05, 0, .93, .015);
  k.tor(.2, .06, C.WHITE, -.99, .22, .42, 0, 1.5708, 0, 5, 14, .95);
  k.tor(.2, .06, C.RED, -.99, .22, .42, 0, 1.5708, 0, 5, 2, .9);
  return k.build();
}

/* 5 · CAJA DE MUNICIÓN (detalle de crate17) */
function buildCajaMunicion() {
  var k = K(), i;
  cajaAbierta(k, 0, 0, 0, 0, 5, 1.08);
  k.rbox(.1, .04, .03, C.BRASS, -.2, .33, -.17, 0, 0, 0, .9, .008);
  k.rbox(.1, .04, .03, C.BRASS, .2, .33, -.17, 0, 0, 0, .9, .008);
  k.tor(.03, .007, C.STEELD, -.21, .3, .17, 0, 0, 0, 4, 8, .85);
  k.tor(.03, .007, C.STEELD, .21, .3, .17, 0, 0, 0, 4, 8, .85);
  /* lata de espoletas y correa de transporte */
  k.cyl(.085, .085, .15, C.BRASS, .4, .075, .13, 0, 0, 0, 9, .9);
  k.cyl(.08, .08, .022, C.STEELD, .4, .16, .13, 0, 0, 0, 9, .88);
  k.tor(.05, .009, C.STEELD, .4, .18, .13, 1.5708, 0, 0, 4, 10, .88);
  k.rbox(.62, .02, .055, C.LEA, 0, .24, .2, 0, 0, 0, .9, .006);
  k.rbox(.05, .02, .3, C.LEA, .28, .24, .05, 0, 0, 0, .9, .006);
  /* cartucho suelto en el piso */
  k.cyl(.02, .02, .11, C.BRASS, -.46, .02, .12, 0, .4, 1.5708, 6, .95);
  k.cone(.02, .05, C.STEELD, -.52, .02, .09, 0, .4, 1.5708, 6, .92);
  return k.build();
}

/* 6 · KIT DE CAMIÓN mkTruck13 (espacio del vehículo antes de su escala 1.22: +Z adelante, origen en el suelo) */
function buildTruck13Kit() {
  var k = K(), s, i;
  /* antena sobre la capota de la cabina */
  k.cyl(.03, .04, .05, C.DARK, -.55, 2.48, .95, 0, 0, 0, 8, .9);
  k.cyl(.008, .011, 1.35, C.DARK, -.55, 3.16, .95, 0, 0, .04, 5, .9);
  k.sph(.018, C.STEELD, -.578, 3.84, .95, 0, 0, 0, 1, 1, 1, .9);
  /* rueda de repuesto bajo la caja, detrás del eje trasero */
  k.cyl(.42, .42, .2, C.DARK, 0, .62, -3.12, 1.5708, 0, 0, 14, .95);
  k.cyl(.15, .15, .22, C.IRON, 0, .62, -3.12, 1.5708, 0, 0, 10, .9);
  k.rbox(.04, .5, .06, C.STEELD, -.2, .95, -3.0, 0, 0, 0, .85, .01);
  k.rbox(.04, .5, .06, C.STEELD, .2, .95, -3.0, 0, 0, 0, .85, .01);
  /* bidones y caja de herramientas en los estribos */
  bidon(k, -1.04, .74, .48, 0, C.OLIVE, .95);
  bidon(k, -1.04, .74, .86, 0, C.CANVD, .95);
  k.rbox(.3, .28, .85, C.OLIVE, 1.04, .88, .68, 0, 0, 0, .94, .025);
  k.rbox(.32, .045, .87, C.WOODD, 1.04, 1.04, .68, 0, 0, 0, .88, .012);
  for (i = -1; i <= 1; i++) k.rbox(.02, .08, .1, C.BRASS, 1.195, .9, .68 + i * .28, 0, 0, 0, .88, .006);
  /* pala al costado izquierdo de la caja */
  k.rbox(.04, .04, 1.2, C.WOOD, -1.13, 1.3, -1.7, 0, 0, 0, .94, .015);
  k.rbox(.04, .26, .32, C.STEEL, -1.13, 1.3, -2.42, 0, 0, 0, .9, .02);
  k.tor(.035, .01, C.STEELD, -1.13, 1.3, -1.2, 0, 0, 0, 4, 8, .88);
  k.tor(.035, .01, C.STEELD, -1.13, 1.3, -2.1, 0, 0, 0, 4, 8, .88);
  /* cable de remolque colgado del lado derecho con gancho */
  k.tube([[1.12, 1.06, -3.25], [1.17, .96, -2.2], [1.17, 1.0, -1.0], [1.14, 1.06, .1], [1.08, 1.1, 1.2]], .022, C.STEELD, 0, 0, 0, 12, 4, .9);
  k.tor(.05, .014, C.STEELD, 1.08, 1.06, 1.26, 0, 0, .3, 4, 10, .9);
  /* lona enrollada sobre la capota con dos correas */
  k.rbox(1.5, .16, .26, C.CANVD, 0, 2.58, .32, 0, 0, 0, .94, .055);
  k.tor(.135, .012, C.LEAD, -.5, 2.58, .32, 0, 1.5708, 0, 4, 12, .9);
  k.tor(.135, .012, C.LEAD, .5, 2.58, .32, 0, 1.5708, 0, 4, 12, .9);
  /* reja de los faros y matrícula delantera */
  for (s = -1; s <= 1; s += 2) {
    for (i = -1; i <= 1; i++) k.rbox(.025, .26, .025, C.STEELD, s * .82 + i * .075, 1.48, 3.22, 0, 0, 0, .88, .006);
    k.rbox(.3, .03, .025, C.STEELD, s * .82, 1.36, 3.23, 0, 0, 0, .88, .006);
    k.rbox(.3, .03, .025, C.STEELD, s * .82, 1.58, 3.23, 0, 0, 0, .88, .006);
  }
  k.rbox(.5, .13, .03, C.LEAD, 0, .82, 3.7, 0, 0, 0, .9, .012);
  k.rbox(.42, .06, .03, C.BONE, 0, .82, 3.72, 0, 0, 0, .9, .008);
  /* cadenas del portón trasero */
  for (s = -1; s <= 1; s += 2) k.tube([[s * 1.0, 1.42, -3.42], [s * 1.04, 1.2, -3.52], [s * 1.0, 1.02, -3.42]], .014, C.STEELD, 0, 0, 0, 6, 4, .85);
  return k.build();
}

/* 7 · PUESTO DE MUNICIÓN DE CAMPAÑA (caja abierta, cajas cerradas, toldo enrollado, pala, farol) */
function buildPuestoMunicion() {
  var k = K(), i;
  cajaAbierta(k, -.32, 0, 0, 0, 8, 1.2);
  k.rbox(1.26, .07, .74, C.WOOD, -.32, .03, 0, 0, 0, 0, .95, .02);
  /* cajas cerradas apiladas */
  k.rbox(.88, .42, .6, C.WOOD, .9, .21, .1, 0, .22, 0, .95, .03);
  k.rbox(.9, .06, .62, C.WOODD, .9, .45, .1, 0, .22, 0, .9, .015);
  k.rbox(.78, .38, .54, C.CANVD, .9, .68, .1, 0, .42, 0, .94, .025);
  k.rbox(.8, .05, .56, C.WOODD, .9, .89, .1, 0, .42, 0, .9, .015);
  for (i = -1; i <= 1; i += 2) k.rbox(.07, .44, .61, C.IRON, .9 + i * .26, .22, .1, 0, .22, 0, .86, .01);
  /* toldo enrollado con correas */
  k.rbox(1.1, .16, .24, C.TARP, -.3, .86, -.36, 0, 0, 0, .94, .05);
  k.tor(.125, .012, C.LEA, -.62, .86, -.36, 0, 1.5708, 0, 4, 12, .88);
  k.tor(.125, .012, C.LEA, .02, .86, -.36, 0, 1.5708, 0, 4, 12, .88);
  /* pala clavada y cinta de municiones colgando */
  k.rbox(.045, 1.3, .045, C.WOOD, 1.46, .65, -.28, 0, 0, .06, .93, .015);
  k.rbox(.2, .28, .04, C.STEEL, 1.5, .14, -.28, 0, 0, .06, .9, .02);
  k.tube([[.5, .5, .3], [.58, .38, .33], [.7, .3, .32], [.8, .3, .28]], .024, C.BRASS, 0, 0, 0, 8, 4, .94);
  /* farol sobre la caja chica */
  farol(k, -1.08, 0, .24, 1);
  k.rbox(.3, .06, .3, C.WOODD, -1.08, .03, .24, 0, 0, 0, .9, .015);
  return k.build();
}

/* 8 · BARRICADA DE TABLONES Y SACOS (caballos de frisa, tablones, sacos, alambre de púas, trapo rojo) */
function buildBarricada() {
  var k = K(), i, x;
  /* caballetes en X */
  for (x = -1.1; x <= 1.1; x += 2.2) {
    k.rbox(.09, 1.2, .09, C.WOOD, x, .54, .13, 0, 0, .34, .95, .015);
    k.rbox(.09, 1.2, .09, C.WOODD, x, .54, -.13, 0, 0, -.34, .95, .015);
    k.rbox(.95, .09, .12, C.WOODD, x, 1.04, 0, 0, 0, 0, .93, .015);
    k.rbox(.06, .06, .46, C.STEELD, x, .03, 0, 0, 0, 0, .9, .01);
    k.rbox(.42, .07, .1, C.STEELD, x, .34, .19, 0, 0, .34, .86, .01);
  }
  /* tablones cruzados con clavos */
  k.rbox(3.3, .24, .06, C.WOOD, 0, .56, .15, 0, 0, .07, .94, .02);
  k.rbox(3.3, .22, .06, C.WOODD, 0, .94, -.15, 0, 0, -.09, .93, .02);
  k.rbox(3.14, .18, .05, C.WOODL, 0, .2, .16, 0, 0, .03, .9, .02);
  var N = [-1.3, -.6, .6, 1.3];
  for (i = 0; i < 4; i++) { k.sph(.022, C.STEELD, N[i], .56, .195, 0, 0, 0, 1, 1, .5, .9); k.sph(.022, C.STEELD, N[i], .94, -.195, 0, 0, 0, 1, 1, .5, .9); }
  /* sacos de arena */
  var Sx = [-.85, 0, .85];
  for (i = 0; i < 3; i++) { k.rbox(.5, .2, .32, C.KHAKI, Sx[i], .1, .32, 0, 0, 0, .95, .09); k.rbox(.46, .18, .3, C.CANV, Sx[i] + .05, .28, .32, 0, .08, 0, .93, .09); }
  k.rbox(.48, .18, .3, C.KHAKI, .45, .45, .32, 0, -.06, 0, .93, .09);
  /* rollos de alambre de púas en la base */
  k.tor(.22, .03, C.STEELD, -1.2, .24, -.32, 0, .3, 1.5708, 4, 12, .88);
  k.tor(.22, .03, C.STEELD, -1.08, .24, -.36, 0, .34, 1.5708, 4, 12, .82);
  k.tor(.22, .03, C.STEELD, 1.15, .24, -.32, 0, -.3, 1.5708, 4, 12, .88);
  /* trapo rojo de advertencia */
  k.rbox(.3, .2, .02, C.RED, 1.5, .72, .1, 0, 0, -.1, .92, .008);
  return k.build();
}

/* 9 · GARITA DE CENTINELA (cuerpo de 2,3 × 2,3 m: un soldado de 1,8 m entra de pie por una puerta
   real de 1,35 × 2,05 m con la hoja abierta hacia adentro, tronera con postigo, cartel, zócalo,
   techo a cuatro aguas con limas y veleta, banco, repisa, teléfono, farol y fusil). Frente = +z */
function buildGarita() {
  var k = K(), i, j, x, z, c, y, s, cx, cz, dx, dz;
  var R = .28, Y0 = .06; /* 8 hiladas de tablas: y = 0,06 .. 2,30 */
  /* zócalo bajo de piedra y piso de tablas a ras del suelo (el soldado pisa a nivel del suelo) */
  k.rbox(2.36, .06, 2.36, shade(C.STEELD, .82), 0, .03, 0, 0, 0, 0, .95, .02);
  for (i = 0; i < 5; i++) k.rbox(.4, .045, 2.14, i % 2 ? C.WOOD : shade(C.WOODL, .94), -.84 + i * .42, .085, 0, 0, 0, 0, .92, .012);
  /* postes de esquina (0,04 .. 2,36) */
  for (x = -1; x <= 1; x += 2) for (z = -1; z <= 1; z += 2) k.rbox(.14, 2.32, .14, C.WOODD, x * 1.1, 1.2, z * 1.1, 0, 0, 0, .95, .02);
  /* paredes macizas de tablas horizontales: atrás y laterales (8 hiladas de 0,28 m) */
  for (i = 0; i < 8; i++) {
    y = Y0 + (i + .5) * R; c = i % 2 ? C.WOOD : shade(C.WOODL, .92);
    k.rbox(2.06, R - .012, .09, c, 0, y, -1.1, 0, 0, 0, .94, .02);
    k.rbox(.09, R - .012, 2.06, i % 2 ? shade(C.WOODL, .92) : C.WOOD, -1.1, y, 0, 0, 0, 0, .94, .02);
    k.rbox(.09, R - .012, 2.06, c, 1.1, y, 0, 0, 0, 0, .94, .02);
  }
  /* frente izquierdo (x = -1,03 .. -0,47) con tronera en las hiladas 4 y 5 (y = 1,18 .. 1,74) */
  for (i = 0; i < 8; i++) {
    y = Y0 + (i + .5) * R; c = i % 2 ? C.WOOD : shade(C.WOODL, .92);
    if (i === 4 || i === 5) {
      k.rbox(.1, R - .012, .09, c, -.98, y, 1.1, 0, 0, 0, .94, .02);
      k.rbox(.1, R - .012, .09, i % 2 ? shade(C.WOODL, .92) : C.WOOD, -.52, y, 1.1, 0, 0, 0, .94, .02);
    } else k.rbox(.56, R - .012, .09, c, -.75, y, 1.1, 0, 0, 0, .94, .02);
  }
  /* tronera: alféizar, dintel, marco y postigo levantado hacia afuera con puntal */
  k.rbox(.54, .07, .16, C.WOODD, -.75, 1.16, 1.13, 0, 0, 0, .92, .015);
  k.rbox(.54, .07, .16, C.WOODD, -.75, 1.76, 1.13, 0, 0, 0, .92, .015);
  k.rbox(.05, .56, .11, C.WOODD, -1.0, 1.46, 1.12, 0, 0, 0, .9, .012);
  k.rbox(.05, .56, .11, C.WOODD, -.5, 1.46, 1.12, 0, 0, 0, .9, .012);
  k.rbox(.46, .54, .04, C.WOOD, -.75, 1.66, 1.36, -1.05, 0, 0, .94, .015);
  for (j = -1; j <= 1; j += 2) k.rbox(.4, .05, .03, C.WOODD, -.75, 1.66 + j * .065, 1.36 - j * .113, -1.05, 0, 0, .9, .01);
  k.tube([[-.52, 1.74, 1.14], [-.52, 1.7, 1.3], [-.52, 1.62, 1.52]], .012, C.STEELD, 0, 0, 0, 5, 4, .9);
  /* puerta real: vano libre de 1,35 × 2,05 m (x = -0,45 .. 0,90) */
  k.rbox(.1, 2.1, .16, C.WOODD, -.5, 1.09, 1.12, 0, 0, 0, .93, .02);   /* jamba izquierda */
  k.rbox(.1, 2.1, .16, C.WOODD, .95, 1.09, 1.12, 0, 0, 0, .93, .02);   /* jamba derecha */
  k.rbox(1.55, .18, .16, C.WOODD, .225, 2.21, 1.12, 0, 0, 0, .93, .02); /* dintel */
  k.rbox(.07, 2.24, .09, C.WOODD, 1.005, 1.18, 1.1, 0, 0, 0, .9, .015);
  k.rbox(1.35, .04, .16, C.WOODD, .225, .02, 1.12, 0, 0, 0, .9, .012); /* umbral */
  /* hoja de la puerta (1,30 × 2,00 m) abierta hacia adentro, plegada contra la pared derecha */
  var HA = 1.92, hx = .93, hz = 1.17; /* bisagra derecha; giro ≈ 70° hacia adentro (hoja visible en el vano) */
  dx = Math.cos(HA); dz = -Math.sin(HA);
  k.rbox(1.3, 2.0, .05, C.WOOD, hx + dx * .65, 1.08, hz + dz * .65, 0, HA, 0, .94, .02);
  for (i = 0; i < 2; i++) { s = i ? 1.08 : .16; k.rbox(.11, 1.92, .06, C.WOODD, hx + dx * s, 1.08, hz + dz * s, 0, HA, 0, .9, .015); }
  for (i = 0; i < 2; i++) k.rbox(.1, .16, .07, C.STEELD, hx + dx * .03, i ? 1.72 : .5, hz + dz * .03, 0, HA, 0, .9, .012);
  k.sph(.045, C.BRASS, hx + dx * 1.16 + Math.sin(HA) * .06, 1.02, hz + dz * 1.16 + Math.cos(HA) * .06, 0, 0, 0, 1, 1, 1, .92);
  /* cartel sobre la tronera */
  k.rbox(.6, .2, .04, C.BONE, -.75, 2.08, 1.16, 0, 0, 0, .95, .012);
  k.rbox(.4, .05, .02, C.DARK, -.75, 2.11, 1.185, 0, 0, 0, .9, .006);
  k.rbox(.26, .04, .02, C.RED, -.75, 2.03, 1.185, 0, 0, 0, .9, .006);
  /* zunchos laterales y trasero */
  k.rbox(2.2, .08, .045, C.WOODD, 0, 1.9, -1.16, 0, 0, 0, .9, .012);
  k.rbox(.045, .08, 2.2, C.WOODD, -1.16, 1.9, 0, 0, 0, 0, .9, .012);
  k.rbox(.045, .08, 2.2, C.WOODD, 1.16, 1.9, 0, 0, 0, 0, .9, .012);
  /* alero, techo a cuatro aguas, limas, remate y veleta */
  k.rbox(3.0, .09, 3.0, C.WOODD, 0, 2.4, 0, 0, 0, 0, .92, .025);
  k.cone(2.21, 1.0, C.CANVD, 0, 2.95, 0, 0, .7854, 0, 4, .95);
  for (x = -1; x <= 1; x += 2) for (z = -1; z <= 1; z += 2) k.tube([[x * 1.56, 2.46, z * 1.56], [x * .78, 2.96, z * .78], [0, 3.44, 0]], .04, C.WOODD, 0, 0, 0, 6, 4, .9);
  k.sph(.075, C.STEELD, 0, 3.48, 0, 0, 0, 0, 1, 1, 1, .92);
  k.cyl(.018, .018, .38, C.IRON, 0, 3.71, 0, 0, 0, 0, 6, .9);
  k.rbox(.4, .028, .022, C.IRON, .05, 3.84, 0, 0, 0, 0, .9, .006);
  k.cone(.055, .13, C.IRON, .3, 3.84, 0, 0, 0, -1.5708, 6, .9);
  /* interior: banco, repisa con jarro, teléfono de campaña, farol, fusil y rollo de alambre */
  k.rbox(1.5, .07, .36, C.WOOD, -.1, .56, -.84, 0, 0, 0, .93, .02);
  for (x = -1; x <= 1; x += 2) k.rbox(.09, .48, .32, C.WOODD, -.1 + x * .62, .32, -.84, 0, 0, 0, .9, .015);
  k.rbox(.66, .045, .22, C.WOOD, -.62, 1.78, -.94, 0, 0, 0, .9, .012);
  k.cyl(.05, .045, .12, C.STEEL, -.5, 1.86, -.94, 0, 0, 0, 8, .9);
  k.rbox(.3, .38, .12, C.OLIVE, -.74, 1.36, -1.0, 0, 0, 0, .94, .02);
  k.rbox(.22, .05, .04, C.DARK, -.74, 1.51, -.93, 0, 0, 0, .9, .008);
  k.tube([[-.74, 1.22, -.97], [-.72, 1.08, -.95], [-.64, 1.0, -.93], [-.56, 1.04, -.94]], .014, C.DARK, 0, 0, 0, 6, 4, .9);
  farol(k, .46, .6, -.84, .8);
  k.rbox(.05, 1.14, .04, C.WOODD, .92, .68, -.97, 0, 0, .1, .92, .012);
  k.cyl(.018, .022, .5, C.STEELD, .985, 1.48, -.97, 0, 0, .1, 6, .9);
  k.tor(.22, .03, C.STEELD, -.5, .05, -.84, 1.5708, 0, 0, 4, 12, .88);
  k.tor(.2, .028, C.STEELD, -.5, .1, -.84, 1.5708, .3, 0, 4, 12, .84);
  return k.build();
}

/* 10 · POZO ANTITANQUE (parapeto bajo de sacos, cajas de proyectiles, atacador, farol) */
function buildPozoAt() {
  var k = K(), i;
  /* parapeto bajo en L */
  for (i = 0; i < 3; i++) k.rbox(.5, .2, .3, C.KHAKI, -.52 + i * .52, .1, -.32, 0, 0, 0, .95, .09);
  for (i = 0; i < 2; i++) k.rbox(.48, .19, .3, C.CANV, -.26 + i * .52, .29, -.32, 0, .05, 0, .93, .09);
  k.rbox(.32, .2, .5, C.KHAKI, -.72, .1, .2, 0, .1, 0, .94, .09);
  /* caja abierta con 3 proyectiles AT (vaina de latón, ojiva) */
  k.rbox(.62, .26, .4, C.OLIVE, -.15, .13, .14, 0, .1, 0, .94, .025);
  k.rbox(.64, .05, .42, C.WOODD, -.15, .29, .14, 0, .1, 0, .9, .012);
  k.rbox(.66, .03, .42, C.OLIVE, -.28, .48, .02, -1.0, .1, 0, .92, .012);
  for (i = 0; i < 3; i++) {
    var px = -.3 + i * .15, pz = .14 + i * .02;
    k.cyl(.04, .045, .34, C.BRASS, px, .32, pz, 0, .1, 0, 8, .95);
    k.cone(.04, .14, C.STEELD, px, .56, pz, 0, .1, 0, 8, .92);
    k.rbox(.09, .03, .09, C.BRASS, px, .15, pz, 0, .1, 0, .9, .008);
  }
  /* caja cerrada con dos proyectiles parados al lado */
  k.rbox(.56, .3, .4, C.CANVD, .62, .15, .3, 0, -.25, 0, .94, .025);
  k.rbox(.58, .05, .42, C.WOODD, .62, .32, .3, 0, -.25, 0, .9, .012);
  k.rbox(.56, .05, .42, C.CANVD, .62, .5, .34, -1.1, -.25, 0, .9, .012);
  for (i = 0; i < 2; i++) {
    k.cyl(.04, .045, .34, C.BRASS, .5 + i * .13, .17, -.16, 0, 0, 0, 8, .95);
    k.cone(.04, .14, C.STEELD, .5 + i * .13, .41, -.16, 0, 0, 0, 8, .92);
  }
  /* atacador (palo con cabeza cilíndrica) apoyado en el parapeto */
  k.cyl(.028, .032, 1.5, C.WOOD, .78, .55, -.12, 0, 0, -.32, 8, .93);
  k.cyl(.07, .07, .14, C.STEELD, 1.0, .22, -.12, 0, 0, 1.25, 8, .9);
  /* farol en el piso */
  farol(k, -.86, 0, -.02, .9);
  return k.build();
}

/* 11 · BLOQUEO DE VÍA (caballetes de traviesas sobre los rieles, farol rojo, cartel, barril) */
function buildBloqueoVia() {
  var k = K(), i, s;
  /* dos caballetes de traviesa en X */
  for (s = -1.1; s <= 1.1; s += 2.2) {
    k.rbox(.12, 1.5, .12, C.WOODD, s, .7, .22, .36, 0, .3, .93, .02);
    k.rbox(.12, 1.5, .12, C.WOODD, s, .7, -.22, -.36, 0, -.3, .9, .02);
    k.rbox(.12, .1, .72, C.WOOD, s, .74, 0, 0, 0, 0, .92, .015);
    k.rbox(.1, .1, .84, C.WOODD, s, 1.28, 0, 0, 0, 0, .9, .015);
  }
  /* tablones y travesaños con rayas de advertencia */
  for (i = 0; i < 3; i++) k.rbox(3.2, .2, .07, i % 2 ? C.WOOD : C.WOODL, 0, .46 + i * .46, .02 + (i - 1) * .05, 0, 0, (i - 1) * .05, .94, .02);
  for (i = 0; i < 4; i++) k.rbox(.34, .17, .03, i % 2 ? C.RED : C.WHITE, -1.2 + i * .8, 1.1, .11, 0, 0, 0, .92, .008);
  /* farol rojo de vía sobre un poste corto */
  k.cyl(.04, .05, 1.6, C.IRON, 1.72, .8, -.12, 0, 0, 0, 8, .9);
  k.rbox(.2, .05, .2, C.IRON, 1.72, 1.62, -.12, 0, 0, 0, .9, .015);
  k.rbox(.2, .26, .2, C.DARK, 1.72, 1.78, -.12, 0, 0, 0, .94, .02);
  k.rbox(.14, .16, .02, C.RED, 1.72, 1.78, .0, 0, 0, 0, .95, .006);
  k.rbox(.14, .16, .02, C.GLAS, 1.72, 1.78, -.24, 0, 0, 0, .9, .006);
  k.cone(.16, .1, C.IRON, 1.72, 1.95, -.12, 0, .7854, 0, 4, .9);
  /* cartel de madera con letras geométricas y barril */
  k.cyl(.035, .04, 1.1, C.WOODD, -1.7, .55, -.1, 0, 0, 0, 8, .93);
  k.rbox(.8, .42, .05, C.WHITE, -1.7, 1.08, -.1, 0, 0, .04, .92, .015);
  k.rbox(.6, .06, .03, C.DARK, -1.7, 1.16, -.07, 0, 0, .04, .9, .006);
  k.rbox(.44, .06, .03, C.RED, -1.7, 1.03, -.07, 0, 0, .04, .9, .006);
  k.lathe(BARRIL, 10, C.RUST, -2.1, 0, .45, 0, 0, 0, .9);
  k.tor(.27, .014, C.STEELD, -2.1, .16, .45, 0, 0, 0, 4, 12, .88);
  k.tor(.27, .014, C.STEELD, -2.1, .42, .45, 0, 0, 0, 4, 12, .88);
  return k.build();
}

/* 12 · PUESTO DE SOCORRO (camilla sobre cajas, manta, botiquín con cruz, cantimploras, farol, vendas) */
function buildPuestoSocorro() {
  var k = K(), i;
  /* dos cajas como soporte de la camilla */
  k.rbox(.6, .46, .5, C.WOOD, -.62, .23, 0, 0, .08, 0, .94, .025);
  k.rbox(.62, .05, .52, C.WOODD, -.62, .48, 0, 0, .08, 0, .9, .015);
  k.rbox(.6, .44, .5, C.CANVD, .6, .22, 0, 0, -.06, 0, .94, .025);
  /* camilla: varas, lona, travesaños y patas plegadas */
  for (i = -1; i <= 1; i += 2) k.cyl(.022, .022, 2.1, C.WOOD, 0, .57, i * .27, 0, 0, 1.5708, 8, .93);
  k.rbox(1.72, .035, .56, C.CANV, 0, .57, 0, 0, 0, 0, .95, .02);
  k.rbox(.5, .05, .52, C.CANV, .3, .61, .02, .2, .1, 0, .92, .04);
  k.rbox(.46, .04, .5, C.BONE, -.36, .61, .0, -.15, -.1, 0, .95, .04);
  for (i = -1; i <= 1; i += 2) k.rbox(.04, .04, .5, C.WOODD, i * .86, .57, 0, 0, 0, 0, .9, .01);
  /* botiquín con cruz roja geométrica */
  k.rbox(.44, .28, .3, C.WHITE, .06, .14, .56, 0, -.2, 0, .95, .03);
  k.rbox(.05, .17, .02, C.RED, .06, .14, .716, 0, -.2, 0, .95, .006);
  k.rbox(.17, .05, .02, C.RED, .06, .14, .716, 0, -.2, 0, .95, .006);
  k.tor(.06, .01, C.STEELD, .06, .3, .56, 0, -.2, 0, 4, 8, .9);
  /* cantimploras y rollo de vendas */
  k.lathe([[0, 0], [.06, 0], [.085, .03], [.09, .14], [.06, .2], [.03, .21], [0, .21]], 9, C.KHAKI, -.12, .6, .08, 0, .3, .9, .95);
  k.cyl(.028, .03, .03, C.STEELD, -.12, .84, .06, 0, 0, 0, 8, .9);
  k.tor(.04, .008, C.LEAD, -.06, .76, .06, 0, .3, 0, 4, 8, .9);
  k.tor(.07, .028, C.BONE, .72, .74, .02, 1.5708, 0, 0, 4, 12, .94);
  k.tor(.065, .026, C.BONE, .76, .73, .05, 1.5708, .3, 0, 4, 12, .9);
  /* farol y bolsa sanitaria */
  farol(k, 1.02, 0, .58, .9);
  k.rbox(.36, .3, .2, C.CANV, -1.02, .15, .56, 0, .25, 0, .94, .04);
  k.rbox(.38, .08, .22, C.CANVD, -1.02, .3, .56, 0, .25, 0, .9, .02);
  k.tor(.05, .009, C.LEA, -.84, .24, .62, 0, .25, .3, 4, 8, .9);
  return k.build();
}

/* 13 · GRÚA DE MUELLE (pórtico de madera con polea, cable, gancho, cabrestante y carga estibada) */
function buildCargaMuelle() {
  var k = K(), i, s, z;
  /* dos cuadros en A a z = ±.62, con riostras */
  for (z = -1; z <= 1; z += 2) {
    for (s = -1; s <= 1; s += 2) {
      k.rbox(.13, 3.3, .13, C.WOODD, s * .66, 1.56, z * .62, 0, 0, s * .33, .94, .02);
      k.rbox(.24, .08, .34, C.WOODD, s * .55, .04, z * .62, 0, 0, 0, .9, .015);
    }
    k.rbox(.2, .14, .16, C.WOOD, 0, 3.05, z * .62, 0, 0, 0, .92, .02);
    k.rbox(1.16, .1, .1, C.WOOD, 0, 1.5, z * .62, 0, 0, 0, .9, .015);
    k.rbox(.14, .1, 1.34, C.WOODD, 0, 3.16, z * .62, 0, 0, 0, .88, .02);
  }
  /* viga superior, pendolón trasero y tornapuntas */
  k.rbox(.18, .18, 2.1, C.WOODD, 0, 3.22, .28, 0, 0, 0, .94, .025);
  /* pendolón trasero: del cabezal (arriba, z = 0,9) al piso (abajo, z = 2,0) */
  k.rbox(.13, .13, 3.32, C.WOOD, 0, 1.6, 1.45, -1.91, 0, 0, .92, .02);
  k.rbox(.28, .09, .34, C.WOODD, 0, .045, 2.0, 0, 0, 0, .9, .015);
  k.rbox(.16, .16, .22, C.STEELD, 0, 3.22, .9, 0, 0, 0, .88, .015);
  /* polea doble, cable y gancho */
  k.cyl(.2, .2, .09, C.STEELD, 0, 3.02, .9, 0, 0, 1.5708, 12, .9);
  k.cyl(.07, .07, .12, C.IRON, 0, 3.02, .9, 0, 0, 1.5708, 8, .9);
  k.rbox(.05, .4, .1, C.IRON, 0, 3.22, .9, 0, 0, 0, .9, .012);
  k.cyl(.025, .025, 1.9, C.ROPE, 0, 2.0, .92, 0, 0, 0, 6, .9);
  k.tube([[0, 1.02, .92], [.04, .9, .94], [.1, .82, .94], [.14, .88, .94], [.06, .96, .94]], .026, C.STEELD, 0, 0, 0, 10, 4, .92);
  /* cabrestante en la base con manivela */
  k.cyl(.16, .16, .5, C.WOODD, 0, .32, -.86, 0, 0, 1.5708, 10, .92);
  for (s = -1; s <= 1; s += 2) k.rbox(.08, .42, .34, C.WOOD, s * .34, .21, -.86, 0, 0, 0, .9, .015);
  k.tor(.08, .02, C.ROPE, 0, .32, -.86, 0, 0, 1.5708, 4, 12, .9);
  k.tor(.08, .02, C.ROPE, 0, .32, -.78, 0, 0, 1.5708, 4, 12, .88);
  k.cyl(.025, .025, .3, C.STEEL, .34, .32, -.86, 0, 0, 1.5708, 6, .9);
  k.rbox(.04, .2, .04, C.WOODD, .5, .4, -.86, 0, 0, 1.5708, .9, .012);
  k.cyl(.03, .03, .12, C.WOOD, .57, .47, -.86, 0, 0, 1.5708, 6, .93);
  /* carga estibada bajo el pórtico: 2 cajas, barril y eslinga */
  k.rbox(.86, .56, .72, C.WOOD, -.3, .28, .22, 0, .1, 0, .94, .03);
  k.rbox(.9, .07, .76, C.WOODD, -.3, .59, .22, 0, .1, 0, .9, .015);
  for (s = -1; s <= 1; s += 2) k.rbox(.07, .58, .74, C.STEELD, -.3 + s * .3, .29, .22, 0, .1, 0, .86, .01);
  k.rbox(.6, .42, .52, C.CANVD, .5, .21, .1, 0, -.25, 0, .93, .025);
  k.rbox(.62, .06, .54, C.WOODD, .5, .45, .1, 0, -.25, 0, .9, .015);
  k.lathe(BARRIL, 10, C.WOODD, .38, 0, .82, 0, .3, 0, .85);
  k.tor(.255, .014, C.IRON, .38, .12, .82, 0, 0, 0, 4, 12, .9);
  k.tor(.26, .014, C.IRON, .38, .39, .82, 0, 0, 0, 4, 12, .9);
  k.tube([[-.3, .62, .22], [-.48, .78, .02], [-.28, .86, -.06], [0, .84, -.1], [.22, .78, -.06], [.38, .62, .12]], .02, C.ROPE, 0, 0, 0, 10, 4, .9);
  /* tablones del piso de carga */
  for (i = -1; i <= 1; i++) k.rbox(.3, .05, 1.5, i % 2 ? C.WOODL : C.WOOD, -.72 + (i + 1) * .36, .025, .5, 0, .04, 0, .9, .012);
  return k.build();
}

/* 14 · CABALLO DE FRISA (dos marcos en X, larguero, tres estacas en púa hacia +z y alambre de púas) */
function buildChevalFrise() {
  var k = K(), i, s, x;
  for (s = -1; s <= 1; s += 2) {
    k.box(.11, 1.4, .11, C.WOODD, s * .74, .6, 0, 0, 0, .62);
    k.box(.11, 1.4, .11, C.WOOD, s * .74, .6, 0, 0, 0, -.62);
    k.box(.14, .1, .7, C.WOODD, s * .74, .62, 0);
  }
  k.rbox(2.1, .13, .13, C.WOOD, 0, .62, 0, 0, 0, 0, .93, .02);
  for (i = -1; i <= 1; i++) {
    x = i * .62;
    k.box(.08, .08, 1.5, C.WOODD, x, .62, .32, -.38, 0, 0);
    k.cone(.05, .18, C.STEELD, x, .93, 1.1, 1.19, 0, 0, 6, .9);
  }
  k.tube([[-1.02, .98, .5], [-.52, .78, .74], [0, 1.02, .56], [.52, .78, .74], [1.02, .98, .5]], .017, C.STEELD, 0, 0, 0, 10, 4, .92);
  k.tube([[-1.02, .5, .62], [-.5, .34, .84], [0, .52, .66], [.5, .34, .84], [1.02, .5, .62]], .017, C.STEELD, 0, 0, 0, 10, 4, .9);
  for (i = 0; i < 8; i++) {
    x = -.88 + i * .25;
    k.box(.16, .014, .014, C.STEELD, x, .86 + (i % 2) * .06, .66, 0, i * .7, .5);
    k.box(.014, .16, .014, C.STEELD, x, .86 + (i % 2) * .06, .66, .5, i * .7, 0);
  }
  return k.build();
}

/* 15 · TRAMO DE ALAMBRADA (4 postes, 3 hebras con púas, riostras y rollo de concertina) */
function buildAlambrada() {
  var k = K(), i, x, y;
  var PX = [-1.5, -.5, .5, 1.5];
  for (i = 0; i < 4; i++) {
    x = PX[i];
    k.rbox(.1, 1.3, .1, i % 2 ? C.WOODD : C.WOOD, x, .65, 0, 0, i % 2 ? .08 : -.06, i % 2 ? .04 : -.05, .93, .02);
    k.box(.2, .05, .2, C.WOODD, x, 1.28, 0);
  }
  k.box(.07, 1.3, .07, C.WOODD, -1.5, .55, .32, .45, 0, 0);
  k.box(.07, 1.3, .07, C.WOODD, 1.5, .55, -.32, -.45, 0, 0);
  for (i = 0; i < 3; i++) {
    y = .34 + i * .36;
    k.tube([[-1.55, y, .04], [-.75, y - .07, .07], [0, y - .02, -.03], [.75, y - .07, .07], [1.55, y, .04]], .015, C.STEELD, 0, 0, 0, 10, 4, .92);
    for (x = -1.35; x <= 1.36; x += .45) {
      k.box(.13, .012, .012, C.STEELD, x, y - .04, .02, 0, x * 2.1, .6);
      k.box(.012, .13, .012, C.STEELD, x, y - .04, .02, .6, x * 2.1, 0);
    }
  }
  for (i = 0; i < 3; i++) k.tor(.3, .025, C.STEELD, 1.05, .05 + i * .07, .15, 1.5708, 0, i * .4, 4, 12, .9);
  return k.build();
}

/* ================================================================== catálogo */
var DEFS = {
  f17_puesto_mando: { nombre: 'Puesto de mando de campaña', cat: 'utileria', hw: 1.45, hd: 1.0, h: 1.95, nota: 'Mesa de mapas, teléfono, radio, farol, banquetas', fn: buildPuestoMando },
  f17_nido_mg: { nombre: 'Nido de ametralladora', cat: 'fortif', hw: 1.48, hd: 1.19, h: 1.5, esc: 1.3, nota: 'Nido de campaña a escala de soldado (×1,3): parapeto de sacos en L con muesca, MG pesada sobre trípode con cinta, bidón de agua, cañón de repuesto', fn: buildNidoMg },
  f17_estacion: { nombre: 'Andén de estación', cat: 'utileria', hw: 1.15, hd: 1.4, h: 2.85, nota: 'Poste de señal, tambores, cajones, cable, banco, baúl', fn: buildEstacion },
  f17_andamio: { nombre: 'Andamio de muelle', cat: 'utileria', hw: 1.35, hd: 1.2, h: 2.0, nota: 'Bolardo con cabo, cajas, barril, farol, gancho, salvavidas', fn: buildAndamio },
  f17_caja_municion: { nombre: 'Caja de munición abierta', cat: 'utileria', hw: .65, hd: .38, h: .65, nota: 'Detalle de crate17', fn: buildCajaMunicion },
  veh_truck13: { nombre: 'Kit de camión mkTruck13', cat: 'vehiculo', hw: 1.25, hd: 3.65, h: 2.6, nota: 'Antena, repuesto, bidones, pala, cable, lona, reja de faros', fn: buildTruck13Kit, esqueleto: true },
  f17_puesto_municion: { nombre: 'Puesto de munición de campaña', cat: 'utileria', hw: 1.5, hd: .62, h: 1.35, nota: 'Caja abierta, cajas cerradas, toldo, pala, farol', fn: buildPuestoMunicion },
  f17_barricada: { nombre: 'Barricada de tablones y sacos', cat: 'fortif', hw: 1.75, hd: .55, h: 1.2, nota: 'Caballetes, tablones, sacos, alambre, trapo rojo', fn: buildBarricada },
  f17_garita: { nombre: 'Garita de centinela', cat: 'fortif', hw: 1.64, hd: 1.64, h: 3.95, nota: 'Garita de 2,3 × 2,3 m para un soldado de pie: puerta real de 1,35 × 2,05 m con hoja abierta hacia adentro, tronera con postigo, cartel, zócalo, techo a cuatro aguas con veleta, banco, repisa, teléfono, farol y fusil', fn: buildGarita,
    obst: [[0, -1.1, 1.17, .12, 2.45], [-1.1, 0, .12, 1.1, 2.45], [1.1, 0, .12, 1.1, 2.45], [-.835, 1.1, .385, .12, 2.45], [1.06, 1.1, .16, .12, 2.45]] },
  f17_pozo_at: { nombre: 'Pozo antitanque', cat: 'fortif', hw: 1.1, hd: .6, h: 1.1, nota: 'Parapeto de sacos, cajas de proyectiles AT, atacador, farol', fn: buildPozoAt },
  f17_bloqueo_via: { nombre: 'Bloqueo de vía', cat: 'fortif', hw: 2.15, hd: .75, h: 2.1, nota: 'Caballetes sobre rieles, farol rojo, cartel, barril', fn: buildBloqueoVia },
  f17_puesto_socorro: { nombre: 'Puesto de socorro', cat: 'utileria', hw: 1.25, hd: .62, h: .9, nota: 'Camilla sobre cajas, botiquín, vendas, cantimplora, farol', fn: buildPuestoSocorro },
  f17_carga_muelle: { nombre: 'Grúa de muelle', cat: 'utileria', hw: 1.35, hd: 1.75, h: 3.5, nota: 'Pórtico de madera con polea, gancho, cabrestante y carga', fn: buildCargaMuelle },
  f17_cheval_frise: { nombre: 'Caballo de frisa', cat: 'fortif', hw: 1.2, hd: .8, h: 1.2, nota: 'Dos marcos en X, larguero, tres estacas en púa y alambre de púas', fn: buildChevalFrise },
  f17_alambrada: { nombre: 'Tramo de alambrada', cat: 'fortif', hw: 1.6, hd: .65, h: 1.4, nota: '4 postes, 3 hebras con púas, riostras y rollo de concertina', fn: buildAlambrada }
};

/* ================================================================== API de piezas */
var sceneRef = null;
function curScene(opts) { if (opts && opts.scene) return opts.scene; if (sceneRef) return sceneRef; try { if (typeof scene !== 'undefined' && scene && scene.add) return scene; } catch (e) {} return null; }
/* huella real de la pieza: caja que envuelve la geometría fusionada (centrada en su bounding box) */
var FT = {};
function foot(key) {
  if (FT[key]) return FT[key];
  var geo = build(key), def = DEFS[key]; if (!geo) return null;
  var bb = geo.boundingBox; if (!bb) { geo.computeBoundingBox(); bb = geo.boundingBox; }
  var f = { cx: (bb.min.x + bb.max.x) / 2, cz: (bb.min.z + bb.max.z) / 2, hw: (bb.max.x - bb.min.x) / 2, hd: (bb.max.z - bb.min.z) / 2, h: def.h };
  FT[key] = f; return f;
}
function putObst(key, x, z, ry, s, y) {
  var def = DEFS[key]; if (!def || def.esqueleto || !def.h) return null;
  var cs = Math.cos(ry), sn = Math.sin(ry), c = Math.abs(cs), sa = Math.abs(sn);
  /* huella partida en varias cajas (p. ej. garita: paredes, con el vano de la puerta libre) */
  if (def.obst && def.obst.length) {
    var out = [], i, b, o;
    for (i = 0; i < def.obst.length; i++) {
      b = def.obst[i];
      o = { x: x + (b[0] * cs + b[1] * sn) * s, z: z + (-b[0] * sn + b[1] * cs) * s, hw: (c * b[2] + sa * b[3]) * s, hd: (sa * b[2] + c * b[3]) * s, h: b[4] * s + (y || 0) };
      out.push(o);
    }
    try { if (typeof obstB !== 'undefined' && obstB && obstB.push) { for (i = 0; i < out.length; i++) obstB.push(out[i]); return out; } } catch (e) {}
    return null;
  }
  var f = foot(key); if (!f) return null;
  var oo = { x: x + (f.cx * cs + f.cz * sn) * s, z: z + (-f.cx * sn + f.cz * cs) * s, hw: (c * f.hw + sa * f.hd) * s, hd: (sa * f.hw + c * f.hd) * s, h: def.h * s + (y || 0) };
  try { if (typeof obstB !== 'undefined' && obstB && obstB.push) { obstB.push(oo); return oo; } } catch (e) {}
  return null;
}
function crear(key, x, z, opts) {
  opts = opts || {};
  var def = DEFS[key]; if (!def) return null;
  var geo = build(key); if (!geo) return null;
  var ry = opts.ry || 0, s = opts.escala > 0 ? +opts.escala : 1, y = opts.y || 0;
  var g = new T.Group(); g.name = 'forge_' + key;
  var m = new T.Mesh(geo, mats().c);
  m.name = 'fg_' + key; m.userData.forge = 1; m.userData.forgeKit = key; m.userData.forgeV = 2;
  g.add(m); g.position.set(x, y, z); g.rotation.y = ry; if (s !== 1) g.scale.setScalar(s);
  var S = curScene(opts); if (S) S.add(g);
  var ob = null;
  if (opts.colision !== false && opts.colision !== 0) ob = putObst(key, x, z, ry, s, y);
  var obs = !ob ? [] : (Array.isArray(ob) ? ob : [ob]);
  var t = tris(geo); VER.colocadas++; VER.trisColocados += t;
  var r = { key: key, g: g, ob: obs, obs: obs.length <= 1 ? (obs[0] || null) : obs, x: x, z: z, ry: ry, tris: t, quitar: function () {
    if (g.parent) g.parent.remove(g);
    for (var j = 0; j < obs.length; j++) { try { var i = obstB.indexOf(obs[j]); if (i >= 0) obstB.splice(i, 1); } catch (e) {} }
    VER.colocadas = Math.max(0, VER.colocadas - 1); VER.trisColocados -= t;
  } };
  return r;
}
function quitar(r) { if (r && typeof r.quitar === 'function') r.quitar(); }
function libre(key, x, z, opts) {
  opts = opts || {};
  var def = DEFS[key], f = foot(key); if (!def || !f) return false;
  var ry = opts.ry || 0, s = opts.escala > 0 ? +opts.escala : 1, cs = Math.cos(ry), sn = Math.sin(ry), c = Math.abs(cs), sa = Math.abs(sn);
  var mrg = opts.margen === undefined ? 0.15 : opts.margen;
  var px = x + (f.cx * cs + f.cz * sn) * s, pz = z + (-f.cx * sn + f.cz * cs) * s;
  var hw = (c * f.hw + sa * f.hd) * s + mrg, hd = (sa * f.hw + c * f.hd) * s + mrg;
  try {
    if (typeof obstB === 'undefined' || !obstB) return true;
    var ign = opts.ignorar || null;
    var yb = opts.y || 0;
    for (var i = 0; i < obstB.length; i++) {
      var o = obstB[i]; if (ign && ign.indexOf(o) >= 0) continue;
      /* una pieza elevada (p. ej. sobre la plataforma del andén) puede apoyarse sobre un piso bajo */
      if (yb > 0 && (o.h + (o.y0 || 0)) <= yb + 0.01) continue;
      if (Math.abs(o.x - px) < hw + o.hw && Math.abs(o.z - pz) < hd + o.hd) return false;
    }
  } catch (e) { return true; }
  return true;
}
var REG = false;
function registrar() {
  var PZ = W.PIEZAS50;
  if (REG || !PZ || typeof PZ.reg !== 'function') return false;
  REG = true;
  for (var key in DEFS) (function (k) {
    var d = DEFS[k];
    if (d.esqueleto) return;
    try {
      PZ.reg({ id: 'forge_' + k, nombre: d.nombre, cat: d.cat, origen: 'FORGEKIT · recursos/forge/forge_kit.js (procedural)',
        params: { escala: [.8, 1.3] },
        crear: function (x, z, ry, opts) { return crear(k, x, z, Object.assign({}, opts || {}, { ry: ry === undefined ? (opts && opts.ry) || 0 : ry, colision: true })); } });
      VER.piezas.push('forge_' + k);
    } catch (e) { VER.errores++; if (VER.errs.length < 8) VER.errs.push('reg ' + k + ': ' + (e && e.message || e)); }
  })(key);
  return true;
}

/* ================================================================== control de calidad */
function checkGeo(key, geo) {
  var ok = { name: key, tris: Math.round(tris(geo)), verts: geo.attributes.position ? geo.attributes.position.count : 0, ok: false, why: '' };
  var A = geo.attributes;
  if (!A.position || !A.normal || !A.uv || !A.color) { ok.why = 'atributos'; return ok; }
  var P = A.position.array, N = A.normal.array, bad = 0, i;
  for (i = 0; i < P.length; i++) { if (!isFinite(P[i])) bad++; if (!isFinite(N[i])) bad++; }
  if (bad) { ok.why = 'NaN (' + bad + ')'; return ok; }
  var bb = geo.boundingBox; if (!bb) { geo.computeBoundingBox(); bb = geo.boundingBox; }
  var sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z;
  if (!(isFinite(sx) && isFinite(sy) && isFinite(sz)) || sx + sy + sz < 0.05) { ok.why = 'bbox'; return ok; }
  ok.dims = [+sx.toFixed(2), +sy.toFixed(2), +sz.toFixed(2)];
  /* la huella de colisión declarada no debe quedar chica frente a la geometría (margen 10 cm) */
  var d = DEFS[key], ex = (bb.max.x - bb.min.x) / 2, ez = (bb.max.z - bb.min.z) / 2;
  ok.huella = d && d.esqueleto ? 'vehiculo' : (d && (d.hw + 0.02 >= ex && d.hd + 0.02 >= ez) ? 'ok' : 'revisar');
  if (ok.huella === 'revisar') { ok.why = 'huella'; return ok; }
  ok.tris >= 200 && (ok.ok = true);
  return ok;
}
function selfTest() {
  mats();
  var checks = [], lines = [], pass = true;
  for (var key in DEFS) {
    var geo = build(key), c;
    if (!geo) { c = { name: key, ok: false, why: 'build' }; }
    else c = checkGeo(key, geo);
    checks.push(c); if (!c.ok) pass = false;
    lines.push((c.ok ? 'OK ' : 'FAIL ') + key + ' tris=' + c.tris + ' verts=' + c.verts + (c.dims ? ' dims=' + c.dims.join('x') : '') + ' huella=' + (c.huella || '?') + (c.why ? ' (' + c.why + ')' : ''));
  }
  return { pass: pass, total: checks.length, failed: checks.filter(function (c) { return !c.ok; }).length, kits: VER.geoCache, mats: VER.mats, checks: checks, lines: lines };
}
function audit() {
  var sceneForge = 0, bad = 0;
  try {
    scene.traverse(function (o) {
      if (o.isMesh && o.userData && o.userData.forge === 1) {
        sceneForge++;
        var P = o.geometry && o.geometry.attributes && o.geometry.attributes.position;
        if (P) for (var i = 0; i < P.array.length; i += 97) if (!isFinite(P.array[i])) { bad++; break; }
      }
    });
  } catch (e) {}
  var lines = ['FORGEKIT ' + VER.version + ' · recursos/forge/forge_kit.js',
    'kits: ' + Object.keys(DEFS).length + ' | piezas colocadas: ' + VER.colocadas + ' | tris colocados: ' + Math.round(VER.trisColocados),
    'geometrías cacheadas: ' + KG.size + ' (+' + GC.size + ' primitivas) | materiales: ' + VER.mats,
    'en PIEZAS50: ' + (VER.piezas.length ? VER.piezas.join(', ') : '(no registrado)'),
    'mallas forge en escena: ' + sceneForge + ' | NaN: ' + bad,
    'errores: ' + VER.errores + (VER.errs.length ? ' → ' + VER.errs.join(' ; ') : '')];
  return { ok: bad === 0 && VER.errores === 0, lines: lines, value: { version: VER.version, piezas: Object.keys(DEFS).length, colocadas: VER.colocadas, trisColocados: Math.round(VER.trisColocados), piezas50: VER.piezas.slice(), sceneForge: sceneForge, bad: bad, errores: VER.errores, errs: VER.errs.slice() } };
}

W.FORGEKIT = { version: VER.version, VER: VER, C: C, DEFS: DEFS, kits: DEFS, build: build, mats: mats, tris: function (k) { var g = build(k); return g ? Math.round(tris(g)) : 0; },
  crear: crear, quitar: quitar, libre: libre, registrar: registrar, selfTest: selfTest, audit: audit,
  /* toolkit expuesto para capas del juego que quieran armar kits propios con el mismo acabado */
  _: { K: K, rbox: rbox, gbox: gbox, gcyl: gcyl, gsph: gsph, gcone: gcone, gtor: gtor, glathe: glathe, gtube: gtube, mergeParts: mergeParts, nonIdx: nonIdx, farol: farol, bidon: bidon, cajaAbierta: cajaAbierta, shade: shade, rng: rng } };
})();
