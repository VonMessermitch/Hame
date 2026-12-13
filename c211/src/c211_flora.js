/* =========================================================================
   c211/src/c211_flora.js — Capítulo 21/1 · FLORA DE VARESK (universo Aethrion)

   Varesk es un puerto norteño de Veyrn, a fines de octubre (año de 410 días, dos soles y dos lunas).
   La flora se inventa dentro del canon: nombres de la Fe del Hacedor y sus santos, clima frío y húmedo,
   costa eirhama, colinas de Veyrn al norte. Fichas en docs/C211_FLORA.md.

     · Tilo de San Bran      — árbol de plaza y avenida; en octubre, copa ocre (San Bran: herreros y máquinas).
     · Sauce de Santa Nerea  — sauce costero de ramas colgantes (Santa Nerea: marineros y ahogados).
     · Pino de Ogmar         — pino oscuro de montaña; apuntala las minas (San Ogmar: mineros y derrumbes).
     · Brezo lunar           — mata baja de flor violácea pálida que se abre de noche bajo las dos lunas; solares y escombros.
     · Cardo de Corvus       — cardo alto de cabeza negra-morada; «crece donde cayó un soldado» (San Corvus).
     · Hiedra del Hacedor    — trepadora en los muros; en otoño se vuelve roja en parte.
     · Junco eirhama         — juncal de la costa y el canal.
     · Geranio de Santa Alda — macetas y jardineras; hojas para cataplasmas (Santa Alda: sanación y partos).

   Todo va a los lotes por sector (K.sec / K.mt('gr')): pocas llamadas de dibujo. Sin colisión salvo el tronco
   de los árboles (K.ob, r 0,35 m). Calidad baja (G.detail 0) = la mitad.
   ========================================================================= */
(function () {
  'use strict';
  var C = window.C211 = window.C211 || {};
  var X = 240000, K = null, S2 = 922;
  var FL = C.flora = { n: {}, total: 0, ms: 0 };
  function rn() { S2 = (S2 * 1103515245 + 12345) & 0x7fffffff; return S2 / 0x7fffffff; }
  function pick(a) { return a[(rn() * a.length) | 0]; }
  function det() { try { return (typeof G !== 'undefined' && G.detail !== undefined) ? +G.detail : 1; } catch (e) { return 1; } }
  function cnt(k) { FL.n[k] = (FL.n[k] || 0) + 1; FL.total++; }

  /* ---- comprobaciones de sitio: tierra libre, fuera de rutas/edificios y de lo ya puesto ---- */
  var BLD = [];
  function inBld(x, z, r) {
    for (var i = 0; i < BLD.length; i++) { var b = BLD[i]; if (Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r) return true; }
    return false;
  }
  function okTree(x, z, r) { return !inBld(x, z, r + 1.2) && C.freeMineF(x, z, r + 1.5) && K.freeSpot(x, z, r, K.routeList(), false); }
  function okLow(x, z, r) { return !inBld(x, z, r + 0.3) && C.okLooseF(x, z, r); }
  function y0(x, z) { return K.vfl(x, z); }

  /* ---------------------------------------------------------------- piezas */
  function tilo(x, z, s) {
    if (window.FLORA21 && FLORA21.plant('tilo', x, z, s)) { cnt('tilo'); return; }   /* biblioteca flora_aethrion: misma especie, modelo nuevo */
    var y = y0(x, z), h = 2.6 * s, ry = rn() * 6.28;
    K.cy(0.17 * s, 0.26 * s, h, 0x4a3a2c, x, y + h / 2, z, 0, ry, 0, 7);
    var cols = [0xa08a36, 0x8a7a2e, 0xb09a40, 0x7a7a34, 0x9a6a2a];
    K.ge(gSph(2.4 * s, 9, 6), pick(cols), x, y + h + 1.6 * s, z, 0, ry, 0, 1, 0.8, 1);
    K.ge(gSph(1.7 * s, 8, 5), pick(cols), x + 1.1 * s, y + h + 2.6 * s, z - 0.6 * s, 0, ry, 0, 1, 0.85, 1);
    K.ge(gSph(1.5 * s, 8, 5), pick(cols), x - 1.0 * s, y + h + 2.3 * s, z + 0.8 * s, 0, ry, 0, 1, 0.85, 1);
    K.bx(0.08 * s, 1.4 * s, 0.08 * s, 0x4a3a2c, x + 0.5 * s, y + h + 0.5 * s, z, 0, ry, 0.7);
    /* hojas caídas alrededor del tronco */
    K.cy(1.6 * s, 1.6 * s, 0.02, 0x8a6a2a, x, y + 0.02, z, 0, 0, 0, 9);
    try { K.ob(x, z, 0.35, 0.35, h); } catch (e) { }
    cnt('tilo');
  }
  function sauce(x, z, s) {
    if (window.FLORA21 && FLORA21.plant('sauce', x, z, s)) { cnt('sauce'); return; }   /* biblioteca flora_aethrion: misma especie, modelo nuevo */
    var y = y0(x, z), h = 2.2 * s, ry = rn() * 6.28, lean = (rn() - 0.5) * 0.3;
    K.cy(0.2 * s, 0.32 * s, h, 0x3e3428, x, y + h / 2, z, lean, ry, 0, 7);
    var c = pick([0x6a7a5a, 0x5e7050, 0x76866a]);
    K.ge(gSph(2.6 * s, 9, 6), c, x, y + h + 1.0 * s, z, 0, ry, 0, 1.1, 0.55, 1.1);
    /* ramas colgantes: cortinas finas alrededor de la copa */
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * 6.28 + rn() * 0.3, rr = 2.2 * s;
      K.bx(0.5 * s, 2.4 * s, 0.05, i % 2 ? c : 0x7e8e6a, x + Math.sin(a) * rr, y + h - 0.1 * s, z + Math.cos(a) * rr, 0.08, a, 0);
    }
    try { K.ob(x, z, 0.38, 0.38, h); } catch (e) { }
    cnt('sauce');
  }
  function pino(x, z, s) {
    if (window.FLORA21 && FLORA21.plant('pino', x, z, s * 0.85)) { cnt('pino'); return; }   /* biblioteca flora_aethrion: misma especie, modelo nuevo */
    var y = y0(x, z), h = 2.0 * s, ry = rn() * 6.28;
    K.cy(0.15 * s, 0.24 * s, h + 3 * s, 0x3a2c22, x, y + (h + 3 * s) / 2, z, 0, ry, 0, 6);
    var cs = [0x223428, 0x2a3c2c, 0x1e2e24];
    for (var i = 0; i < 4; i++) K.ge(gCone((2.2 - i * 0.45) * s, 2.0 * s, 8), cs[i % 3], x, y + h + i * 1.25 * s + 0.6 * s, z, 0, ry + i, 0);
    try { K.ob(x, z, 0.3, 0.3, h); } catch (e) { }
    cnt('pino');
  }
  function brezo(x, z) {
    if (window.FLORA21 && FLORA21.plant('brezo', x, z, 0.85 + rn() * 0.4, true)) { cnt('brezo'); return; }
    var y = y0(x, z), n = 3 + ((rn() * 3) | 0);
    for (var i = 0; i < n; i++) {
      var dx = (rn() - 0.5) * 1.4, dz = (rn() - 0.5) * 1.4, w = 0.35 + rn() * 0.35, hh = 0.22 + rn() * 0.2;
      K.bx(w, hh, w * (0.8 + rn() * 0.4), pick([0x4a3e4a, 0x3e3a3a, 0x524254]), x + dx, y + hh / 2, z + dz, 0, rn() * 3, 0);
      /* flores pálidas que «guardan la luz de las lunas» */
      K.bx(w * 0.8, 0.05, w * 0.7, pick([0xb8a0d8, 0xc8b8e8, 0x9a80c0]), x + dx, y + hh + 0.02, z + dz, 0, rn() * 3, 0);
    }
    cnt('brezo');
  }
  function cardo(x, z) {
    if (window.FLORA21 && FLORA21.plant('cardo', x, z, 0.85 + rn() * 0.4, true)) { cnt('cardo'); return; }
    var y = y0(x, z), n = 2 + ((rn() * 3) | 0);
    for (var i = 0; i < n; i++) {
      var dx = (rn() - 0.5) * 0.8, dz = (rn() - 0.5) * 0.8, h = 0.7 + rn() * 0.6, tl = (rn() - 0.5) * 0.3;
      K.bx(0.03, h, 0.03, 0x4a5236, x + dx, y + h / 2, z + dz, tl, 0, tl);
      K.ge(gSph(0.09, 6, 4), 0x3a1a30, x + dx + Math.sin(tl) * h * 0.5, y + h, z + dz - Math.sin(tl) * h * 0.5, 0, 0, 0, 1, 1.2, 1);
      K.bx(0.32, 0.03, 0.1, 0x56603e, x + dx, y + h * 0.4, z + dz, 0, rn() * 3, 0.5);
    }
    cnt('cardo');
  }
  function junco(x, z) {
    if (window.FLORA21 && FLORA21.plant('junco', x, z, 0.85 + rn() * 0.4, true)) { cnt('junco'); return; }
    var y = y0(x, z), n = 7 + ((rn() * 6) | 0);
    for (var i = 0; i < n; i++) {
      var dx = (rn() - 0.5) * 1.6, dz = (rn() - 0.5) * 1.2, h = 0.9 + rn() * 0.9;
      K.bx(0.025, h, 0.025, pick([0x8a8a5a, 0x7a7a4a, 0x9a9466]), x + dx, y + h / 2, z + dz, (rn() - 0.5) * 0.25, 0, (rn() - 0.5) * 0.25);
      if (rn() < 0.35) K.bx(0.05, 0.16, 0.05, 0x5a4026, x + dx, y + h + 0.06, z + dz);
    }
    cnt('junco');
  }
  /* hiedra: placas sobre una cara del edificio (sin girar) desde el suelo */
  function hiedra(b) {
    var face = (rn() * 4) | 0, w = 1.4 + rn() * 2.6, h = 2.2 + rn() * 4.5, y = y0(b.x, b.z);
    var u = (rn() - 0.5) * (face < 2 ? b.w : b.d) * 0.7;
    var x, z, ry;
    if (face === 0) { x = b.x + u; z = b.z + b.d / 2 + 0.06; ry = 0; }
    else if (face === 1) { x = b.x + u; z = b.z - b.d / 2 - 0.06; ry = 0; }
    else if (face === 2) { x = b.x + b.w / 2 + 0.06; z = b.z + u; ry = 1.5708; }
    else { x = b.x - b.w / 2 - 0.06; z = b.z + u; ry = 1.5708; }
    var cA = pick([0x2e4a26, 0x3a5a2a, 0x34502a]), cB = rn() < 0.45 ? pick([0x7a2a1a, 0x8a3a1e, 0x6a2a20]) : cA;
    K.bx(w, h, 0.06, cA, x, y + h / 2, z, 0, ry, 0);
    K.bx(w * 0.6, h * 0.45, 0.08, cB, x + (ry ? 0 : w * 0.15), y + h * 0.75, z + (ry ? w * 0.15 : 0), 0, ry, 0);
    K.bx(w * 0.35, 0.9, 0.08, cA, x - (ry ? 0 : w * 0.3), y + h + 0.3, z - (ry ? w * 0.3 : 0), 0, ry, 0);
    cnt('hiedra');
  }
  /* geranio de Santa Alda: maceta de barro o jardinera contra la fachada */
  function geranio(x, z) {
    var y = y0(x, z);
    if (rn() < 0.5) {
      K.cy(0.18, 0.13, 0.3, 0x9a5a3a, x, y + 0.15, z, 0, 0, 0, 8);
      K.ge(gSph(0.24, 7, 5), 0x3a5a2a, x, y + 0.4, z, 0, 0, 0, 1, 0.7, 1);
      for (var i = 0; i < 4; i++) K.bx(0.08, 0.08, 0.08, pick([0xc0282a, 0xd84050, 0xe8e0e0]), x + (rn() - 0.5) * 0.3, y + 0.52, z + (rn() - 0.5) * 0.3);
    } else {
      var ry = rn() < 0.5 ? 0 : 1.5708;
      K.bx(0.9, 0.24, 0.26, 0x6a4a2e, x, y + 0.12, z, 0, ry, 0);
      K.bx(0.84, 0.14, 0.22, 0x3a5a2a, x, y + 0.3, z, 0, ry, 0);
      for (var j = 0; j < 5; j++) { var o = -0.36 + j * 0.18; K.bx(0.08, 0.08, 0.08, pick([0xc0282a, 0xb02030, 0xe0d8d8]), x + (ry ? 0 : o), y + 0.4, z + (ry ? o : 0)); }
    }
    cnt('geranio');
  }

  /* ---------------------------------------------------------------- reparto por barrio */
  function scatter(n, x0, x1, z0, z1, r, test, fn, tries) {
    var placed = 0, t = 0, max = (tries || 14) * n;
    while (placed < n && t++ < max) {
      var x = x0 + rn() * (x1 - x0), z = z0 + rn() * (z1 - z0);
      if (!test(x, z, r)) continue;
      C.secF(x, z); fn(x, z); C.markF(x, z, r); placed++;
    }
    return placed;
  }
  function build(KK) {
    var t0 = performance.now();
    K = KK; X = VARESK21.X21; S2 = 922;
    BLD = (VARESK21.buildings || []).filter(function (b) { return b && isFinite(b.x) && b.w; });
    var q = det() > 0 ? 1 : 0.5, N = function (v) { return Math.max(1, Math.round(v * q)); };
    K.mt('gr', function () {
      /* tilos: Plaza de la Aduana, ribera norte y avenida de la Estación */
      scatter(N(10), -170, -10, -380, -200, 2.6, okTree, function (x, z) { tilo(x, z, 0.85 + rn() * 0.35); });
      scatter(N(6), -10, 300, -420, -300, 2.6, okTree, function (x, z) { tilo(x, z, 0.8 + rn() * 0.3); });
      scatter(N(5), 330, 520, -360, -120, 2.6, okTree, function (x, z) { tilo(x, z, 0.85 + rn() * 0.3); });
      /* sauces: canal y borde del puerto */
      scatter(N(8), 100, 160, -520, -100, 2.4, okTree, function (x, z) { sauce(x, z, 0.85 + rn() * 0.3); });
      scatter(N(6), -40, 170, -140, -40, 2.4, okTree, function (x, z) { sauce(x, z, 0.8 + rn() * 0.3); });
      /* pinos de Ogmar: colinas del norte y borde oeste */
      scatter(N(14), -520, 520, -530, -440, 2.2, okTree, function (x, z) { pino(x, z, 0.9 + rn() * 0.5); });
      scatter(N(8), -540, -420, -440, -120, 2.2, okTree, function (x, z) { pino(x, z, 0.8 + rn() * 0.4); });
      /* brezo lunar y cardos en solares y escombros de toda la ciudad */
      scatter(N(70), -540, 540, -530, -40, 0.9, okLow, brezo, 10);
      scatter(N(45), -540, 540, -530, -40, 0.6, okLow, cardo, 10);
      /* juncal: orilla del mar y del canal */
      var nj = 0, t = 0;
      while (nj < N(34) && t++ < 1400) {
        var x = -530 + rn() * 1060, z = K.coastZ(x) - 1.8 - rn() * 3.5;
        if (rn() < 0.3) { x = 117 + rn() * 3; z = -520 + rn() * 420; if (!K.landOK(x, z)) continue; }
        else if (!K.landOK(x, z)) continue;
        if (inBld(x, z, 1) || !C.freeMineF(x, z, 1)) continue;
        C.secF(x, z); junco(x, z); C.markF(x, z, 0.9); nj++;
      }
      /* hiedra en fachadas de edificios macizos y geranios junto a las puertas */
      var nh = 0;
      for (var i = 0; i < BLD.length && nh < N(60); i++) {
        var b = BLD[i]; if (b.rot || b.w < 6 || rn() > 0.28) continue;
        C.secF(b.x, b.z); hiedra(b); nh++;
      }
      var ng = 0;
      for (var j = 0; j < BLD.length && ng < N(46); j++) {
        var c = BLD[j]; if (!c.dp || rn() > 0.45) continue;
        var dn = c.dn || [0, 1], side = rn() < 0.5 ? 1 : -1;
        var gx = c.dp[0] + dn[0] * 0.5 + (dn[1] ? side * 1.6 : 0), gz = c.dp[1] + dn[1] * 0.5 + (dn[0] ? side * 1.6 : 0);
        if (!K.landOK(gx, gz) || !C.freeMineF(gx, gz, 0.5)) continue;
        C.secF(gx, gz); geranio(gx, gz); C.markF(gx, gz, 0.45); ng++;
      }
    });
    try { if (window.FLORA21) FLORA21.flush(); } catch (eF) { }
    FL.ms = Math.round(performance.now() - t0);
  }

  C.mods = C.mods || []; C.mods.push({ id: 'flora', build: build });
})();
