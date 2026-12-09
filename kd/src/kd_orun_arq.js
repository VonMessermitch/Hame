/* ORUN_ARQ · Arquitectura de Orun (kit reutilizable) · v1.0
   Hombres de la Piedra Profunda · «como si las piedras hubieran crecido juntas».

   Lenguaje propio (no es enano, nórdico ni rúnico): sillería poligonal ciclópea encajada sin argamasa, cornisas escalonadas,
   arcos de dovelas, columnas facetadas con anillos de bronce oxidado verdoso, glifos de ondas y de anillos concéntricos
   (la tecnología de Orun funciona por vibración), cuatro coronas, estandartes terracota/rojo desvaído, vetas de aetherita
   (luz mineral azul verdosa fría) y luz cálida de Aether en braseros y lámparas.

   DEPENDENCIAS: sólo THREE (r128). Sin dependencias de KD ni del motor. Un solo archivo, global `ORUN_ARQ`.

   ---------------------------------------------------------------------------------------------------------------------
   MODELO DE USO
   Todas las piezas se dibujan sobre un «sumidero» (sink) con dos métodos:
       sink.put(key, geo, x,y,z, sx,sy,sz, rx,ry,rz, color, tile, jit)   -> acumula geometría en una malla fusionada por material
       sink.col(x, z, hw, hd, top, bot, step, tag)                       -> (opcional) registra un colisionador AABB
       sink.det  (0|1|2)                                                  -> nivel de detalle (G.detail); por defecto 1
   Hay un sumidero listo para usar:   var b = ORUN_ARQ.batch({det:1});  ORUN_ARQ.columna(b,{x:0,z:0,h:8});
                                      scene.add(b.build());  b.cols -> colisionadores; b.stats() -> {verts,tris,meshes}
   KD (kd_mundo.js) implementa su propio sumidero que escribe en los buffers de sector.
   Todas las piezas reciben (sink, o) con o.x,o.y,o.z (origen; y = cota de apoyo) y o.ry (giro en radianes sobre Y).
   Con o.c === 0 la pieza no emite colisión. Las piezas con colisión usan AABB (para giros no múltiplos de 90° se toma el
   rectángulo envolvente). Convención: +z local = frente de la pieza.

   MATERIALES (claves de sillería; el kit crea texturas de canvas la primera vez que se usan y las cachea):
       os  sillería poligonal ciclópea con juntas         (triplanar en metros, tile)
       oe  sillería con escarcha (campamento, boca)       om  sillería con musgo húmedo (lago)
       oR  roca natural estratificada (cavernas)
       ob  bronce oxidado verdoso (pátina)                or  atlas de relieves y glifos (UV de la geometría)
       og  vetas de aetherita (aditivo)                   oc  brillo sólido (cristal, ventanas)
       ot  tela de estandarte (doble cara, alphaTest)     oh  halo aditivo (luz cálida / mineral)

   PIEZAS (todas A.<nombre>(sink, opciones)):
       columna  pilar  arco  arcada  viaducto  muro  escalinata  puerta  estatua  estandarte  brasero  relieve  placas
       cupula  anillos  fuente  torre  estela  barcaza  fachada  marcoPuerta  marcoVentana  cornisa  veta  halo  pedestal
   Auxiliares: A.batch, A.mat(key), A.tex(name), A.geo(name), A.stats(), A.PAL, A.glifos (índices del atlas), A.setQuality.
   Documentación completa en docs/CATALOGO_PIEZAS.md (sección «Kit de arquitectura de Orun»). */
(function (root) {
  'use strict';
  var TH = root.THREE || (typeof T !== 'undefined' ? T : null);
  if (!TH) return;
  var A = { version: '1.0.0' };
  root.ORUN_ARQ = A;

  var PI = Math.PI, HP = Math.PI / 2, cos = Math.cos, sin = Math.sin, abs = Math.abs, floor = Math.floor, min = Math.min, max = Math.max;
  A.PAL = { pie: 0x7a7872, osc: 0x4e4c52, clara: 0x8e8b84, negra: 0x2c2c34, bronce: 0xb8b8b2, azul: 0x46b4d2, azul2: 0x5a9ad8, ambar: 0xffa84a, terra: 0xb0705a, oro: 0xd0b060 };
  var PAL = A.PAL;
  A.Q = 256;   /* resolución base de texturas de sillería (setQuality la baja a 128 o la sube a 512) */
  A.setQuality = function (n) { A.Q = n; };

  /* ----------------------------------------------------------------- ruido y utilidades */
  function hsh(i, j, s) { var h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function sm(t) { return t * t * (3 - 2 * t); }
  function vn(x, y, s, P) {
    var xi = floor(x), yi = floor(y), fx = sm(x - xi), fy = sm(y - yi);
    function g(i, j) { return hsh(((i % P) + P) % P, ((j % P) + P) % P, s); }
    var a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function fbm(u, v, s) { return 0.5 * vn(u * 4, v * 4, s, 4) + 0.3 * vn(u * 8, v * 8, s + 1, 8) + 0.2 * vn(u * 16, v * 16, s + 2, 16); }
  function mkRnd(seed) { var s = (seed | 0) >>> 0 || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function mkcv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  /* ----------------------------------------------------------------- texturas procedurales */
  var TEX = {};
  /* sillería poligonal: celdas de Voronoi tileables con juntas finas, bisel, pendiente por bloque y grano */
  function genStone(kind) {
    var N = kind === 'roc' ? A.Q : A.Q, g = kind === 'roc' ? 4 : 6, seed = kind === 'roc' ? 71 : kind === 'esc' ? 33 : kind === 'mus' ? 55 : 11;
    var c = mkcv(N, N), x = c.getContext('2d'), img = x.createImageData(N, N), D = img.data, cell = N / g, pts = [], gi, gj;
    for (gi = 0; gi < g; gi++) { pts[gi] = []; for (gj = 0; gj < g; gj++) pts[gi][gj] = { x: (gi + 0.12 + 0.76 * hsh(gi, gj, seed)) * cell, y: (gj + 0.12 + 0.76 * hsh(gi, gj, seed + 1)) * cell,
      sh: 0.74 + 0.26 * hsh(gi, gj, seed + 2), wm: hsh(gi, gj, seed + 3), tx: (hsh(gi, gj, seed + 4) - 0.5) * 0.012, ty: (hsh(gi, gj, seed + 5) - 0.5) * 0.012 }; }
    var px, py, di, dj, ci, cj, p, d, d1, d2, best, jw = N / 110 + 0.8, i = 0;
    for (py = 0; py < N; py++) for (px = 0; px < N; px++) {
      d1 = 1e9; d2 = 1e9; best = null; gi = floor(px / cell); gj = floor(py / cell);
      for (di = -1; di <= 1; di++) for (dj = -1; dj <= 1; dj++) {
        ci = gi + di; cj = gj + dj; p = pts[((ci % g) + g) % g][((cj % g) + g) % g]; var ox = (ci - (((ci % g) + g) % g)) / g * N, oy = (cj - (((cj % g) + g) % g)) / g * N;
        var qx = p.x + ox, qy = p.y + oy; d = Math.sqrt((px - qx) * (px - qx) + (py - qy) * (py - qy));
        if (d < d1) { d2 = d1; d1 = d; best = { p: p, x: qx, y: qy }; } else if (d < d2) d2 = d;
      }
      var e = d2 - d1, u = px / N, v = py / N, gr = fbm(u, v, seed + 7) - 0.5, j = sstep(0, jw, e);
      var lum = best.p.sh + (px - best.x) * best.p.tx + (py - best.y) * best.p.ty + gr * 0.34;
      if (kind === 'roc') lum += (vn(u * 2, v * 14, seed + 9, 2) - 0.5) * 0.28;   /* estratos */
      lum = lum * (0.28 + 0.72 * j) + 0.1 * (1 - sstep(jw, jw * 3.2, e)) * j;
      var r, gg, b, w = best.p.wm;
      if (kind === 'roc') { r = 92 + 18 * w; gg = 88 + 12 * w; b = 90 + 6 * w; }
      else { r = 148 + 22 * w; gg = 150 + 8 * w; b = 160 - 8 * w; }
      r *= lum; gg *= lum; b *= lum;
      if (kind === 'esc') { var sn = clamp((fbm(u * 1.0, v * 1.0, seed + 20) - 0.45) * 3.2 + (1 - j) * 0.9, 0, 1); r += (232 - r) * sn; gg += (238 - gg) * sn; b += (248 - b) * sn; }
      if (kind === 'mus') { var mo = clamp((fbm(u, v, seed + 21) - 0.5) * 3.4 + (1 - j) * 0.6, 0, 1); r += (58 * lum + 10 - r) * mo; gg += (104 * lum + 14 - gg) * mo; b += (48 * lum + 8 - b) * mo; }
      i = (py * N + px) * 4; D[i] = clamp(r, 0, 255); D[i + 1] = clamp(gg, 0, 255); D[i + 2] = clamp(b, 0, 255); D[i + 3] = 255;
    }
    x.putImageData(img, 0, 0); return c;
  }
  function genPatina() {
    var N = 128, c = mkcv(N, N), x = c.getContext('2d'), img = x.createImageData(N, N), D = img.data, px, py;
    for (py = 0; py < N; py++) for (px = 0; px < N; px++) {
      var u = px / N, v = py / N, n1 = fbm(u, v, 91), n2 = vn(u * 12, v * 3, 95, 12), d = vn(u * 20, v * 2, 97, 20);
      var gre = clamp((n1 - 0.35) * 2.2, 0, 1), cop = clamp((n2 - 0.62) * 4, 0, 1), dk = clamp((d - 0.55) * 2.5, 0, 1);
      var r = 58 + 28 * gre + 80 * cop - 24 * dk, gg = 96 + 40 * gre + 30 * cop - 30 * dk, b = 84 + 18 * gre + 8 * cop - 24 * dk;
      var i = (py * N + px) * 4; D[i] = clamp(r, 0, 255); D[i + 1] = clamp(gg, 0, 255); D[i + 2] = clamp(b, 0, 255); D[i + 3] = 255;
    }
    x.putImageData(img, 0, 0); return c;
  }
  /* atlas de relieves 1024x512: 4x2 teselas de 256 */
  A.glifos = { ondas: 0, anillos: 1, coronas: 2, friso: 3, placas: 4, greca: 5, emblema: 6, hoja: 7 };
  function crown(x, cx, cy, s) {
    x.beginPath(); x.moveTo(cx - s, cy + s * 0.55); x.lineTo(cx - s, cy - s * 0.2); x.lineTo(cx - s * 0.5, cy + s * 0.15); x.lineTo(cx, cy - s * 0.6);
    x.lineTo(cx + s * 0.5, cy + s * 0.15); x.lineTo(cx + s, cy - s * 0.2); x.lineTo(cx + s, cy + s * 0.55); x.closePath(); x.stroke();
    x.beginPath(); x.moveTo(cx - s, cy + s * 0.55); x.lineTo(cx + s, cy + s * 0.55); x.stroke();
  }
  function genGlifos() {
    var W = 1024, H = 512, c = mkcv(W, H), x = c.getContext('2d'), t, S = 256;
    var img = x.createImageData(W, H), D = img.data, px, py;
    for (py = 0; py < H; py++) for (px = 0; px < W; px++) { var n = fbm((px % S) / S, (py % S) / S, 123) - 0.5, l = 138 + n * 60, i = (py * W + px) * 4; D[i] = l; D[i + 1] = l + 2; D[i + 2] = l + 10; D[i + 3] = 255; }
    x.putImageData(img, 0, 0);
    function tile(i, fn) {
      var ox = (i % 4) * S, oy = floor(i / 4) * S, pass = [['rgba(10,10,18,.62)', 2.6, 2.6], ['rgba(238,238,246,.34)', -1.4, -1.4], ['rgba(70,72,86,.95)', 0, 0]];
      for (var k = 0; k < 3; k++) { x.save(); x.beginPath(); x.rect(ox, oy, S, S); x.clip(); x.translate(ox + pass[k][1], oy + pass[k][2]); x.strokeStyle = pass[k][0]; x.fillStyle = pass[k][0]; x.lineCap = 'round'; x.lineJoin = 'round'; fn(k); x.restore(); }
      x.save(); x.strokeStyle = 'rgba(20,20,30,.55)'; x.lineWidth = 3; x.strokeRect(ox + 1.5, oy + 1.5, S - 3, S - 3); x.restore();
    }
    /* 0 ondas: arcos de vibración que nacen de un punto */
    tile(0, function () { x.lineWidth = 7; for (var r = 1; r <= 6; r++) { x.beginPath(); x.arc(128, 206, r * 30, PI * 1.15, PI * 1.85); x.stroke(); } x.beginPath(); x.arc(128, 206, 8, 0, 7); x.fill();
      x.lineWidth = 5; for (var q = 0; q < 3; q++) { x.beginPath(); for (var u = 0; u <= 40; u++) { var xx = 28 + u * 5, yy = 30 + q * 14 + sin(u * 0.55 + q) * 5; if (u) x.lineTo(xx, yy); else x.moveTo(xx, yy); } x.stroke(); } });
    /* 1 anillos concéntricos con marcas y cuatro puntos */
    tile(1, function () { x.lineWidth = 6; [100, 74, 48, 22].forEach(function (r, k) { x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); });
      x.lineWidth = 5; for (var a = 0; a < 16; a++) { var an = a * PI / 8; x.beginPath(); x.moveTo(128 + cos(an) * 100, 128 + sin(an) * 100); x.lineTo(128 + cos(an) * 114, 128 + sin(an) * 114); x.stroke(); }
      for (a = 0; a < 4; a++) { x.beginPath(); x.arc(128 + cos(a * HP) * 61, 128 + sin(a * HP) * 61, 6, 0, 7); x.fill(); } x.beginPath(); x.arc(128, 128, 9, 0, 7); x.fill(); });
    /* 2 cuatro coronas */
    tile(2, function () { x.lineWidth = 6; [[70, 70], [186, 70], [70, 186], [186, 186]].forEach(function (p) { crown(x, p[0], p[1], 30); }); x.lineWidth = 5; x.beginPath(); x.arc(128, 128, 20, 0, 7); x.stroke(); x.beginPath(); x.arc(128, 128, 44, 0, 7); x.stroke(); });
    /* 3 friso horizontal (se repite con panel por panel): onda + anillo alternados */
    tile(3, function () { x.lineWidth = 7; x.beginPath(); for (var u = 0; u <= 60; u++) { var xx = u * 256 / 60, yy = 128 + sin(u * 0.5) * 26; if (u) x.lineTo(xx, yy); else x.moveTo(xx, yy); } x.stroke();
      x.beginPath(); x.arc(128, 128, 18, 0, 7); x.stroke(); x.beginPath(); x.arc(128, 128, 38, 0, 7); x.stroke(); x.lineWidth = 6; x.beginPath(); x.moveTo(0, 60); x.lineTo(256, 60); x.moveTo(0, 196); x.lineTo(256, 196); x.stroke(); });
    /* 4 placas con nombres: rejilla de placas pequeñas */
    tile(4, function (k) { x.lineWidth = 2.5; var rr = mkRnd(77); for (var gy = 0; gy < 8; gy++) for (var gx = 0; gx < 6; gx++) { var bx = 8 + gx * 40, by = 8 + gy * 30;
      x.strokeRect(bx, by, 36, 25); var nl = 2 + floor(rr() * 2); for (var q = 0; q < nl; q++) { x.beginPath(); var L = 8 + rr() * 18; x.moveTo(bx + 5, by + 7 + q * 6); x.lineTo(bx + 5 + L, by + 7 + q * 6); x.stroke(); } } });
    /* 5 greca escalonada */
    tile(5, function () { x.lineWidth = 8; for (var row = 0; row < 2; row++) { x.beginPath(); var oy = 70 + row * 90; x.moveTo(0, oy + 40); for (var s = 0; s < 4; s++) { var ox = s * 64; x.lineTo(ox, oy); x.lineTo(ox + 32, oy); x.lineTo(ox + 32, oy + 20); x.lineTo(ox + 64, oy + 20); x.lineTo(ox + 64, oy + 40); } x.stroke(); } });
    /* 6 emblema de la cámara: anillos + ocho radios + cuadrado girado */
    tile(6, function () { x.lineWidth = 6; [112, 88, 52].forEach(function (r) { x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); }); for (var a = 0; a < 8; a++) { var an = a * PI / 4; x.beginPath(); x.moveTo(128 + cos(an) * 52, 128 + sin(an) * 52); x.lineTo(128 + cos(an) * 112, 128 + sin(an) * 112); x.stroke(); }
      x.beginPath(); x.moveTo(128, 82); x.lineTo(174, 128); x.lineTo(128, 174); x.lineTo(82, 128); x.closePath(); x.stroke(); x.beginPath(); x.arc(128, 128, 12, 0, 7); x.fill(); });
    /* 7 hoja de puerta: tablones, remaches y anillo central */
    tile(7, function () { x.lineWidth = 5; for (var q = 1; q < 4; q++) { x.beginPath(); x.moveTo(q * 64, 6); x.lineTo(q * 64, 250); x.stroke(); }
      for (var r = 0; r < 6; r++) for (q = 0; q < 4; q++) { x.beginPath(); x.arc(32 + q * 64, 24 + r * 42, 4.5, 0, 7); x.fill(); } x.lineWidth = 9; x.beginPath(); x.arc(128, 128, 34, 0, 7); x.stroke(); x.lineWidth = 5; x.beginPath(); x.arc(128, 128, 54, 0, 7); x.stroke(); });
    return c;
  }
  function genVetas() {
    var N = 256, c = mkcv(N, N), x = c.getContext('2d'), rr = mkRnd(404), k, br;
    x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.lineCap = 'round';
    function vein(px0, py0, ang, len, w, lvl) {
      var px = px0, py = py0, a = ang, s;
      for (s = 0; s < len; s++) {
        a += (rr() - 0.5) * 0.7; var nx = px + cos(a) * 5, ny = py + sin(a) * 5, k2 = 1 - s / len;
        x.shadowColor = 'rgba(120,230,230,.9)'; x.shadowBlur = 8; x.strokeStyle = 'rgba(170,250,244,' + (0.35 + 0.65 * k2) + ')'; x.lineWidth = max(0.8, w * k2);
        x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny;
        if (lvl < 3 && rr() < 0.07) vein(px, py, a + (rr() < 0.5 ? 1 : -1) * (0.5 + rr() * 0.7), len * 0.5 * k2, w * 0.7, lvl + 1);
      }
    }
    for (k = 0; k < 5; k++) vein(rr() * N, N - 4, -HP + (rr() - 0.5) * 0.8, 46 + rr() * 22, 3.2, 0);
    for (k = 0; k < 3; k++) vein(rr() * N, 4, HP + (rr() - 0.5) * 0.8, 20 + rr() * 16, 2.4, 1);
    x.shadowBlur = 0; return c;
  }
  function genTela() {
    var W = 128, H = 256, c = mkcv(W, H), x = c.getContext('2d'), img = x.createImageData(W, H), D = img.data, px, py;
    for (py = 0; py < H; py++) for (px = 0; px < W; px++) {
      var u = px / W, v = py / H, wv = (sin(px * 1.9) * 0.5 + sin(py * 2.3) * 0.5) * 0.06, n = fbm(u, v, 202) - 0.5, wear = clamp((v - 0.55) * 1.3, 0, 1) * (0.5 + n), l = 1 + wv + n * 0.3 - wear * 0.25;
      var edge = (px < 7 || px > W - 8) ? 0.72 : 1, i = (py * W + px) * 4;
      D[i] = clamp(168 * l * edge, 0, 255); D[i + 1] = clamp(92 * l * edge, 0, 255); D[i + 2] = clamp(70 * l * edge, 0, 255);
      D[i + 3] = py > H - 4 - 40 * (1 - 2 * abs(u - 0.5)) ? 0 : 255;
    }
    x.putImageData(img, 0, 0);
    x.strokeStyle = 'rgba(210,170,96,.95)'; x.fillStyle = 'rgba(210,170,96,.95)'; x.lineWidth = 4; x.lineJoin = 'round';
    [[44, 62], [84, 62], [44, 116], [84, 116]].forEach(function (p) { crown(x, p[0], p[1], 15); });
    x.lineWidth = 3; x.beginPath(); x.arc(64, 89, 11, 0, 7); x.stroke(); x.beginPath(); x.arc(64, 89, 4, 0, 7); x.fill();
    x.lineWidth = 3; x.beginPath(); x.moveTo(64, 150); x.lineTo(64, 200); x.stroke(); x.beginPath(); x.arc(64, 160, 14, PI * 1.1, PI * 1.9); x.stroke(); x.beginPath(); x.arc(64, 160, 26, PI * 1.1, PI * 1.9); x.stroke();
    return c;
  }
  function genHalo() { var c = mkcv(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.35, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; }
  var TEXGEN = { sil: function () { return genStone('sil'); }, esc: function () { return genStone('esc'); }, mus: function () { return genStone('mus'); }, roc: function () { return genStone('roc'); },
    pat: genPatina, gli: genGlifos, vet: genVetas, tel: genTela, hal: genHalo };
  A.tex = function (name) {
    if (!TEX[name]) { var c = TEXGEN[name](), t = new TH.CanvasTexture(c); t.wrapS = t.wrapT = (name === 'gli' || name === 'vet' || name === 'tel' || name === 'hal') ? TH.ClampToEdgeWrapping : TH.RepeatWrapping; t.anisotropy = 2; TEX[name] = t; }
    return TEX[name];
  };

  /* ----------------------------------------------------------------- materiales */
  var MAT = {}, INFO = { os: { }, oe: { }, om: { }, oR: { }, ob: { }, or: { uv: 1 }, og: { uv: 1, glow: 1, order: 4 }, oc: { uv: 1, glow: 1 }, ot: { uv: 1 }, oh: { uv: 1, glow: 1, order: 5 } };
  A.keys = INFO;
  A.mat = function (k) {
    if (MAT[k]) return MAT[k]; var m;
    switch (k) {
      case 'os': m = new TH.MeshLambertMaterial({ vertexColors: true, map: A.tex('sil') }); break;
      case 'oe': m = new TH.MeshLambertMaterial({ vertexColors: true, map: A.tex('esc') }); break;
      case 'om': m = new TH.MeshLambertMaterial({ vertexColors: true, map: A.tex('mus') }); break;
      case 'oR': m = new TH.MeshLambertMaterial({ vertexColors: true, map: A.tex('roc') }); break;
      case 'ob': m = new TH.MeshLambertMaterial({ vertexColors: true, map: A.tex('pat') }); break;
      case 'or': m = new TH.MeshLambertMaterial({ vertexColors: true, map: A.tex('gli'), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); break;
      case 'og': m = new TH.MeshBasicMaterial({ vertexColors: true, map: A.tex('vet'), transparent: true, blending: TH.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); break;
      case 'oc': m = new TH.MeshBasicMaterial({ vertexColors: true }); break;
      case 'ot': m = new TH.MeshLambertMaterial({ vertexColors: true, map: A.tex('tel'), side: TH.DoubleSide, alphaTest: 0.5 }); break;
      case 'oh': m = new TH.MeshBasicMaterial({ vertexColors: true, map: A.tex('hal'), transparent: true, blending: TH.AdditiveBlending, depthWrite: false, opacity: 0.85 }); break;
      default: return null;
    }
    MAT[k] = m; return m;
  };

  /* ----------------------------------------------------------------- geometrías plantilla (cacheadas) */
  var GEO = {};
  function G(key, mk) { return GEO[key] || (GEO[key] = mk()); }
  A.geo = function (name) { return GEO[name]; };
  var gBox = function () { return G('b', function () { return new TH.BoxGeometry(1, 1, 1); }); };
  var gCyl = function (seg, rt) { return G('c' + seg + '|' + rt, function () { return new TH.CylinderGeometry(0.5 * rt, 0.5, 1, seg); }); };
  var gCone = function (seg) { return G('k' + seg, function () { return new TH.ConeGeometry(0.5, 1, seg); }); };
  var gDome = function (seg) { return G('d' + seg, function () { return new TH.SphereGeometry(0.5, seg, max(4, seg >> 1), 0, PI * 2, 0, HP); }); };
  var gQuad = function () { return G('q', function () { return new TH.PlaneGeometry(1, 1); }); };
  var gRibArc = function (seg) { return G('ra' + seg, function () { var g = new TH.TorusGeometry(0.5, 0.012, 4, seg, PI); return g; }); };
  var gArcWin = function (asp) {   /* ventana de arco de medio punto: ancho 1, alto asp (>=0.5); arranca en y=0 */
    asp = Math.max(0.5, Math.round(asp * 10) / 10); return G('aw' + asp, function () {
      var s = new TH.Shape(), hs = asp - 0.5; s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0.5, hs); for (var i = 1; i <= 10; i++) { var a = i / 10 * PI; s.lineTo(0.5 * cos(a), hs + 0.5 * sin(a)); } s.lineTo(-0.5, 0);
      var g = new TH.ShapeGeometry(s); var u = g.attributes.uv, p = g.attributes.position; for (var k = 0; k < u.count; k++) u.setXY(k, p.getX(k) + 0.5, p.getY(k) / asp); return g; }); };
  function awin(s, x, yBase, z, w, h, ry, col) { s.put('oc', gArcWin(h / w), x, yBase, z, w, w, 1, 0, ry, 0, col, 1, 0); }
  /* tesela del atlas de relieves sobre un quad o sobre una caja */
  function tileGeo(base, tile, tag) {
    return G('t' + tag + tile, function () { var g = base().clone(), u = g.attributes.uv, c = tile % 4, r = floor(tile / 4);
      for (var i = 0; i < u.count; i++) u.setXY(i, (c + u.getX(i)) * 0.25, 1 - (r + 1 - u.getY(i)) * 0.5); return g; });
  }
  var gQuadT = function (tile) { return tileGeo(gQuad, tile, 'q'); };
  var gBoxT = function (tile) { return tileGeo(gBox, tile, 'b'); };

  /* ----------------------------------------------------------------- horneado a buffers (sumidero propio) */
  var _m = new TH.Matrix4(), _q = new TH.Quaternion(), _e = new TH.Euler(), _p = new TH.Vector3(), _sc = new TH.Vector3(), _v = new TH.Vector3(), _nm = new TH.Matrix3(), _c = new TH.Color();
  function nbuf(buf, key) { return buf[key] || (buf[key] = { p: [], n: [], u: [], c: [], i: [], v: 0 }); }
  function bake(buf, key, geo, x, y, z, sx, sy, sz, rx, ry, rz, col, tile, jit, rf) {
    var b = nbuf(buf, key), uv = INFO[key] && INFO[key].uv;
    _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _sc.set(sx, sy, sz)); _nm.getNormalMatrix(_m);
    var P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, ix = geo.index, i, tl = tile || 5;
    var j = 1 + (rf() - 0.5) * (jit === undefined ? 0.1 : jit); _c.setHex(col === undefined ? 0x777777 : col);
    var cr = min(1, _c.r * j), cg = min(1, _c.g * j), cb = min(1, _c.b * j);
    for (i = 0; i < P.count; i++) {
      var px = P.getX(i), py = P.getY(i), pz = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), u, v, ax = abs(nx), ay = abs(ny), az = abs(nz);
      if (uv) { u = U.getX(i); v = U.getY(i); }
      else { if (ax >= ay && ax >= az) { u = pz * sz; v = py * sy; } else if (ay >= az) { u = px * sx; v = pz * sz; } else { u = px * sx; v = py * sy; } u = u / tl + x * 0.013; v = v / tl + y * 0.017; }
      _v.set(px, py, pz).applyMatrix4(_m); b.p.push(_v.x, _v.y, _v.z); _v.set(nx, ny, nz).applyMatrix3(_nm).normalize(); b.n.push(_v.x, _v.y, _v.z); b.u.push(u, v); b.c.push(cr, cg, cb);
    }
    if (ix) for (i = 0; i < ix.count; i++) b.i.push(ix.getX(i) + b.v); else for (i = 0; i < P.count; i++) b.i.push(b.v + i);
    b.v += P.count;
  }
  A.bake = bake; A.mkRnd = mkRnd;
  /* sumidero autónomo: acumula, fusiona por material y entrega un THREE.Group */
  A.batch = function (opt) {
    opt = opt || {}; var rf = mkRnd(opt.seed || 7), B = { det: opt.det === undefined ? 1 : opt.det, buf: {}, cols: [], verts: 0 };
    B.put = function (key, geo, x, y, z, sx, sy, sz, rx, ry, rz, col, tile, jit) { bake(B.buf, key, geo, x, y, z, sx, sy, sz, rx, ry, rz, col, tile, jit, rf); };
    B.col = function (x, z, hw, hd, top, bot, step, tag) { var o = { x: x, z: z, hw: hw, hd: hd, h: top, y0: bot || 0 }; if (step) o.step = true; if (tag) o.tag = tag; B.cols.push(o); return o; };
    B.build = function () {
      var grp = new TH.Group(); B.verts = 0; B.tris = 0; B.meshes = 0;
      for (var k in B.buf) { var b = B.buf[k]; if (!b.v) continue; var g = new TH.BufferGeometry();
        g.setAttribute('position', new TH.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('normal', new TH.BufferAttribute(new Float32Array(b.n), 3));
        g.setAttribute('uv', new TH.BufferAttribute(new Float32Array(b.u), 2)); g.setAttribute('color', new TH.BufferAttribute(new Float32Array(b.c), 3));
        g.setIndex(new TH.BufferAttribute(b.v > 65000 ? new Uint32Array(b.i) : new Uint16Array(b.i), 1)); g.computeBoundingSphere();
        var m = new TH.Mesh(g, A.mat(k)); if (INFO[k] && INFO[k].order) m.renderOrder = INFO[k].order; grp.add(m); B.verts += b.v; B.tris += b.i.length / 3; B.meshes++; }
      B.buf = {}; return grp;
    };
    B.stats = function () { return { verts: B.verts, tris: B.tris, meshes: B.meshes, cols: B.cols.length }; };
    return B;
  };

  /* ----------------------------------------------------------------- contexto local de pieza */
  function mk(s, o) {
    o = o || {}; var c = { s: s, o: o, x: o.x || 0, y: o.y || 0, z: o.z || 0, ry: o.ry || 0, det: s.det === undefined ? 1 : s.det, cs: 1, sn: 0 };
    c.cs = cos(c.ry); c.sn = sin(c.ry); c.k = o.col === undefined ? PAL.pie : o.col; c.noCol = o.c === 0;
    c.W = function (lx, lz) { return [c.x + lx * c.cs + lz * c.sn, c.z - lx * c.sn + lz * c.cs]; };
    c.b = function (key, lx, ly, lz, w, h, d, col, op) { op = op || {}; var p = c.W(lx, lz), g = op.tile !== undefined && INFO[key] && key === 'or' ? gBoxT(op.tile) : gBox();
      s.put(key, g, p[0], c.y + ly, p[1], w, h, d, op.rx, c.ry + (op.ry || 0), op.rz, col === undefined ? c.k : col, op.t, op.jit); };
    c.cy = function (key, lx, ly, lz, r, h, col, op) { op = op || {}; var p = c.W(lx, lz); s.put(key, gCyl(op.seg || 8, op.rt === undefined ? 1 : op.rt), p[0], c.y + ly, p[1], r * 2, h, r * 2, op.rx, c.ry + (op.ry || 0), op.rz, col === undefined ? c.k : col, op.t, op.jit); };
    c.cone = function (key, lx, ly, lz, r, h, col, op) { op = op || {}; var p = c.W(lx, lz); s.put(key, gCone(op.seg || 6), p[0], c.y + ly, p[1], r * 2, h, r * 2, op.rx, c.ry + (op.ry || 0), op.rz, col === undefined ? c.k : col, op.t || 6, op.jit); };
    c.dome = function (key, lx, ly, lz, r, h, col, op) { op = op || {}; var p = c.W(lx, lz); s.put(key, gDome(op.seg || 12), p[0], c.y + ly, p[1], r * 2, h * 2, r * 2, 0, c.ry, 0, col === undefined ? c.k : col, op.t || 6, op.jit); };
    c.q = function (key, lx, ly, lz, w, h, col, op) { op = op || {}; var p = c.W(lx, lz);
      if (key === 'aw') { awin(s, p[0], c.y + ly - h / 2, p[1], w, h, c.ry + (op.ry || 0), col === undefined ? 0xffffff : col); return; }
      s.put(key, key === 'or' ? gQuadT(op.tile || 0) : gQuad(), p[0], c.y + ly, p[1], w, h, 1, op.rx, c.ry + (op.ry || 0), op.rz, col === undefined ? 0xffffff : col, 1, op.jit === undefined ? 0 : op.jit); };
    c.col = function (lx, lz, hw, hd, top, bot, step, tag) { if (c.noCol || !s.col) return null; var p = c.W(lx, lz), q = abs(c.cs), r = abs(c.sn);
      return s.col(p[0], p[1], q * hw + r * hd, r * hw + q * hd, c.y + top, bot > 0 ? c.y + bot : (c.y > 0 ? c.y : 0), step, tag); };
    c.sub = function (lx, lz, ry, y) { var p = c.W(lx, lz); return mk(s, { x: p[0], z: p[1], y: c.y + (y || 0), ry: c.ry + (ry || 0), col: c.k, c: c.noCol ? 0 : 1 }); };
    return c;
  }
  var STONE = function (c, k) { return k === undefined ? c.k : k; };

  /* ================================================================= PIEZAS ================================================================= */

  /* halo aditivo: dos quads cruzados (luz cálida o mineral) */
  A.halo = function (s, o) { var c = mk(s, o), r = o.r || 1.6, col = o.color === undefined ? PAL.ambar : o.color;
    c.q('oh', 0, 0, 0, r * 2, r * 2, col, { jit: 0 }); c.q('oh', 0, 0, 0, r * 2, r * 2, col, { ry: HP, jit: 0 }); if (c.det > 0) c.q('oh', 0, 0, 0, r * 2, r * 2, col, { rx: -HP, jit: 0 }); };

  /* veta de aetherita: decal aditivo (4 vértices) sobre muro, techo o suelo. o.rx=-PI/2 la acuesta. */
  A.veta = function (s, o) { var c = mk(s, o); c.q('og', 0, 0, 0, o.w || 3, o.h || 3, o.color === undefined ? PAL.azul : o.color, { rx: o.rx, ry: o.ryl, rz: o.rz }); };

  /* cornisa escalonada: franja de 2-3 resaltos a lo largo de (x0,z0)-(x1,z1) a cota y */
  A.cornisa = function (s, o) {
    var dx = o.x1 - o.x0, dz = o.z1 - o.z0, L = Math.sqrt(dx * dx + dz * dz), c = mk(s, { x: (o.x0 + o.x1) / 2, z: (o.z0 + o.z1) / 2, y: o.y || 0, ry: Math.atan2(-dz, dx), col: o.col, c: 0 }), th = o.th || 1, st = o.steps || (c.det === 0 ? 2 : 3);
    for (var i = 0; i < st; i++) c.b('os', 0, -0.13 - i * 0.26, 0, L, 0.26, th + 0.28 * (st - 1 - i), shadeC(c.k, 1.0 + i * 0.05), { t: 3, jit: 0.05 });
  };
  function shadeC(col, k) { _c.setHex(col); _c.multiplyScalar(k); return _c.getHex(); }

  /* columna facetada con anillos de bronce oxidado, capitel escalonado y banda de aetherita opcional */
  A.columna = function (s, o) {
    o = o || {}; var c = mk(s, o), h = o.h || 8, r = o.r || 0.7, sides = c.det === 0 ? 6 : (o.sides || 8), col = o.col === undefined ? PAL.pie : o.col, bh = max(0.5, min(1.3, h * 0.07)), ch = max(0.6, min(1.5, h * 0.09));
    c.b('os', 0, bh * 0.25, 0, r * 2.6, bh * 0.5, r * 2.6, col, { t: 3 }); c.b('os', 0, bh * 0.75, 0, r * 2.1, bh * 0.5, r * 2.1, col, { t: 3 });
    var sh0 = bh, sh1 = h - ch, sl = sh1 - sh0, rb = r * 0.98, rt = 0.84; c.cy('os', 0, sh0 + sl / 2, 0, rb, sl, col, { seg: sides, rt: rt, t: 4 });
    function rad(f) { return rb * (1 - (1 - rt) * f); }
    var nr = o.rings === undefined ? (c.det === 0 ? 1 : 2) : o.rings;
    for (var k = 0; k < nr; k++) { var f = nr === 1 ? 0.5 : 0.18 + k * 0.62 / (nr - 1); c.cy('ob', 0, sh0 + sl * f, 0, rad(f) * 1.13, 0.2, 0xb4b4ac, { seg: sides, t: 2, jit: 0 }); }
    c.cy('ob', 0, sh1 - 0.1, 0, rad(1) * 1.12, 0.22, 0xb4b4ac, { seg: sides, t: 2, jit: 0 });
    c.b('os', 0, h - ch * 0.78, 0, r * 1.75, ch * 0.36, r * 1.75, col, { t: 3 }); c.b('os', 0, h - ch * 0.46, 0, r * 2.15, ch * 0.3, r * 2.15, col, { t: 3 }); c.b('os', 0, h - ch * 0.16, 0, r * 2.6, ch * 0.32, r * 2.6, col, { t: 3 });
    if (o.glow) { var gc = o.glow === true ? PAL.azul : o.glow; c.cy('oc', 0, sh0 + sl * 0.5, 0, rad(0.5) * 1.03, 0.1, gc, { seg: sides, jit: 0 }); if (c.det > 0) c.q('og', 0, sh0 + sl * 0.55, rad(0.55) * 0.99 + 0.02, r * 0.5, sl * 0.6, gc, {}); }
    c.col(0, 0, o.cr || r * 1.3, o.cr || r * 1.3, h, 0, false, o.tag);
  };

  /* pilar cuadrado con chaflán, banda de bronce y veta */
  A.pilar = function (s, o) {
    o = o || {}; var c = mk(s, o), w = o.w || 1.8, h = o.h || 6, col = o.col === undefined ? PAL.pie : o.col, y0 = 0;
    c.b('os', 0, 0.3, 0, w * 1.18, 0.6, w * 1.18, col, { t: 3 }); c.b('os', 0, h / 2, 0, w * 0.86, h, w * 0.86, col, { t: 4 }); if (c.det > 0) { c.b('os', 0, h / 2, 0, w * 0.86, h, w * 0.86, col, { ry: PI / 4, t: 4 }); }
    c.b('ob', 0, h * 0.35, 0, w * 0.95, 0.18, w * 0.95, 0xb4b4ac, { jit: 0 }); c.b('os', 0, h - 0.35, 0, w * 1.0, 0.3, w * 1.0, col, { t: 3 }); c.b('os', 0, h - 0.1, 0, w * 1.3, 0.2, w * 1.3, col, { t: 3 });
    if (o.glow !== false) { var gc = o.glow || PAL.azul; c.q('og', 0, h * 0.62, w * 0.5 + 0.02, w * 0.5, h * 0.7, gc, {}); c.q('og', 0, h * 0.62, -w * 0.5 - 0.02, w * 0.5, h * 0.7, gc, { ry: PI }); }
    c.col(0, 0, o.cw !== undefined ? o.cw : w / 2, o.cw !== undefined ? o.cw : w / 2, h, 0, false, o.tag);
  };

  /* anillo de dovelas de un arco de medio punto: centro (cx,cy) local, radio interior rIn */
  function dovelas(c, cx, cy, lz, rIn, thick, depth, n, col, keyed, a0, a1) {
    a0 = a0 === undefined ? 0 : a0; a1 = a1 === undefined ? PI : a1; var da = (a1 - a0) / n;
    for (var i = 0; i < n; i++) { var t = a0 + da * (i + 0.5), rm = rIn + thick / 2, tl = 2 * rm * sin(da / 2) * 1.05, mid = keyed && i === (n - 1) / 2;
      c.b('os', cx + cos(t) * rm, cy + sin(t) * rm, lz, tl, thick + (mid ? 0.18 : 0), depth + (mid ? 0.2 : 0), mid ? shadeC(col, 1.12) : col, { rz: t - HP, t: 3, jit: 0.08 }); }
  }
  /* arco de dovelas con pilares: o.span (luz), o.h (altura hasta el arranque), o.th (espesor del arco), o.depth, o.fill (altura de muro sobre la clave) */
  A.arco = function (s, o) {
    o = o || {}; var c = mk(s, o), span = o.span || 6, h = o.h || 4, th = o.th || 0.7, dp = o.depth || 1.6, col = o.col === undefined ? PAL.pie : o.col, pw = o.pier === undefined ? 1.2 : o.pier, n = c.det === 0 ? 5 : (c.det === 1 ? 7 : 9);
    if (n % 2 === 0) n++;
    if (pw > 0) { for (var sd = -1; sd <= 1; sd += 2) { c.b('os', sd * (span / 2 + pw / 2), h / 2, 0, pw, h, dp, col, { t: 4 }); c.b('os', sd * (span / 2 + pw / 2 - 0.05), h + 0.12, 0, pw + 0.3, 0.25, dp + 0.25, shadeC(col, 1.08), { t: 3 }); if (o.c !== 0 && s.col) c.col(sd * (span / 2 + pw / 2), 0, pw / 2, dp / 2, h, 0, false, o.tag); } }
    dovelas(c, 0, h, 0, span / 2, th, dp, n, col, true);
    if (o.fill) { var top = h + span / 2 + th + o.fill; c.b('os', 0, h + span / 2 + th + o.fill / 2, 0, span + 2 * pw, o.fill, dp, col, { t: 5 }); }
    if (o.glyph !== false && c.det > 0) c.q('or', 0, h + span / 2 + th + 0.6, dp / 2 + 0.03, 1.2, 1.2, 0xb0b0b8, { tile: A.glifos.anillos });
  };

  /* arcada: fila de n bahías con pilares, arcos y muro sobre ellos; ejes locales x (a lo largo), frente +z. Sirve para fachadas, acueductos y galerías */
  A.arcada = function (s, o) {
    o = o || {}; var c = mk(s, o), n = o.n || 3, span = o.span || 4, pw = o.pier || 1.2, hs = o.h || 3, top = o.top || hs + span / 2 + 1.6, dp = o.depth || 1.4, col = o.col === undefined ? PAL.pie : o.col, r = span / 2, rows = c.det === 0 ? 2 : 3;
    var L = n * span + (n + 1) * pw, x0 = -L / 2, i, k, N = c.det === 0 ? 5 : 7, thk = 0.5;
    for (i = 0; i <= n; i++) { var px = x0 + pw / 2 + i * (span + pw); c.b('os', px, top / 2, 0, pw, top, dp, col, { t: 4 }); }
    for (i = 0; i < n; i++) {
      var cx = x0 + pw + span / 2 + i * (span + pw), cy = hs;
      dovelas(c, cx, cy, 0, r, thk, dp + 0.05, N, col, true);
      var cr = cy + r + thk; if (top > cr + 0.05) c.b('os', cx, (cr + top) / 2, 0, span + 0.04, top - cr, dp, col, { t: 5 });
      for (k = 0; k < rows; k++) { var h0 = (k) * r / rows, h1 = (k + 1) * r / rows, hw0 = Math.sqrt(max(0.0001, r * r - h0 * h0)), wd = r - hw0; if (wd < 0.05) continue;
        c.b('os', cx - r + wd / 2, cy + (h0 + h1) / 2, 0, wd, h1 - h0, dp, col, { t: 5 }); c.b('os', cx + r - wd / 2, cy + (h0 + h1) / 2, 0, wd, h1 - h0, dp, col, { t: 5 }); }
      if (o.fondo !== false) c.b('os', cx, hs / 2 + r / 2, -dp / 2 + 0.05, span, hs + r, 0.1, shadeC(col, 0.45), { t: 5 });
    }
    c.b('os', 0, top + 0.2, 0, L + 0.5, 0.4, dp + 0.5, shadeC(col, 1.1), { t: 3 }); c.b('os', 0, top + 0.5, 0, L + 0.2, 0.25, dp + 0.2, col, { t: 3 });
    if (o.c !== 0 && s.col) for (i = 0; i <= n; i++) c.col(x0 + pw / 2 + i * (span + pw), 0, pw / 2, dp / 2, top, 0, false, o.tag);
    return L;
  };

  /* viaducto de muchos arcos: de (x0,z0) a (x1,z1), tablero a cota o.deck; o.n arcos; pilas con tajamar. Colisión sólo en pilas (o.cp = semilado) */
  A.viaducto = function (s, o) {
    o = o || {}; var dx = o.x1 - o.x0, dz = o.z1 - o.z0, L = Math.sqrt(dx * dx + dz * dz);
    var c = mk(s, { x: (o.x0 + o.x1) / 2, z: (o.z0 + o.z1) / 2, y: o.y || 0, ry: Math.atan2(-dz, dx), col: o.col, c: o.c }), n = o.n || 8, deck = o.deck || 14, w = o.w || 8, col = c.k, span = L / n, pw = o.pier || 3.0, i, k, sd;
    var N = c.det === 0 ? 5 : c.det === 1 ? 7 : 9, th = 0.9, r = (span - pw) / 2, ub = deck - 1.8;
    c.b('os', 0, deck - 0.9, 0, L, 1.8, w, shadeC(col, 0.92), { t: 4 }); c.b('os', 0, deck + 0.15, 0, L, 0.3, w + 0.8, shadeC(col, 1.1), { t: 3 }); c.b('os', 0, ub - 0.12, 0, L, 0.3, w + 0.5, shadeC(col, 1.04), { t: 3 });
    for (sd = -1; sd <= 1; sd += 2) { c.b('os', 0, deck + 0.65, sd * (w / 2 + 0.15), L, 0.7, 0.5, col, { t: 3 }); c.b('os', 0, deck + 1.1, sd * (w / 2 + 0.15), L, 0.2, 0.75, shadeC(col, 1.1), { t: 3 });
      var np = Math.floor(L / (c.det === 0 ? 16 : 8)); for (k = 0; k <= np; k++) c.b('os', -L / 2 + k * L / np, deck + 0.95, sd * (w / 2 + 0.15), 0.7, 1.3, 0.8, shadeC(col, 1.06), { t: 3 }); }
    if (c.det > 0) for (k = 0; k < n; k++) c.q('or', -L / 2 + (k + 0.5) * span, deck - 0.9, w / 2 + 0.02, min(span * 0.5, 5), 1.4, 0xa8a8b0, { tile: A.glifos.friso });
    for (i = 0; i <= n; i++) {
      var px = -L / 2 + i * span;
      c.b('os', px, ub / 2, 0, pw, ub, w * 0.78, col, { t: 4 });
      if (c.det > 0) for (sd = -1; sd <= 1; sd += 2) c.b('os', px, ub / 2, sd * w * 0.39, pw * 0.72, ub, pw * 0.72, shadeC(col, 0.94), { ry: PI / 4, t: 4 });   /* tajamar */
    }
    for (i = 0; i < n; i++) {
      var cx = -L / 2 + (i + 0.5) * span, spring = ub - r - th - 0.3;
      dovelas(c, cx, spring, 0, r, th, w * 0.78 + 0.2, N, col, true);
      var hf = ub - spring - r - th; if (hf > 0.05) c.b('os', cx, spring + r + th + hf / 2, 0, span - pw, hf, w * 0.78, shadeC(col, 0.85), { t: 4 });
      if (c.det > 0) c.b('os', cx, spring + 0.15, 0, span - pw, 0.4, w * 0.8, shadeC(col, 1.05), { t: 3 });
    }
    if (c.det > 0) { var nl = min(n, 6); for (i = 0; i < nl; i++) { var lp = c.W(-L / 2 + (i + 0.5) * L / nl, (i % 2 ? 1 : -1) * (w / 2 + 0.15)); A.brasero(s, { x: lp[0], z: lp[1], y: c.y + deck + 1.5, tipo: 'tripode', h: 0.6, color: 'azul', c: 0, r: 2.2 }); } }
    if (o.cp) for (i = 0; i <= n; i++) c.col(-L / 2 + i * span, 0, o.cp, o.cp, o.cph || (deck - 2), 0, false, o.tag);
  };

  /* muro de sillería; con o.deco sólo agrega ornamento (zócalo, cornisa, pilastras, friso) sobre un muro ya existente.
     Parámetros como el Wall del nivel: (x0,z0)-(x1,z1), y (base), h, th, ops [[a,b,ya,yb]] huecos. */
  A.muro = function (s, o) {
    var ax = abs(o.x1 - o.x0) >= abs(o.z1 - o.z0), a0 = ax ? min(o.x0, o.x1) : min(o.z0, o.z1), a1 = ax ? max(o.x0, o.x1) : max(o.z0, o.z1), fix = ax ? o.z0 : o.x0, th = o.th || 1.4, y0 = o.y || 0, h = o.h || 6, y1 = y0 + h;
    var col = o.col === undefined ? PAL.pie : o.col, ops = (o.ops || []).slice().sort(function (p, q) { return p[0] - q[0]; });
    var c = mk(s, { x: ax ? (a0 + a1) / 2 : fix, z: ax ? fix : (a0 + a1) / 2, y: 0, ry: ax ? 0 : -HP, col: col, c: o.c });   /* eje local x = a lo largo del muro */
    var mid = (a0 + a1) / 2, fsd = 0;
    if (o.face) fsd = ax ? (o.face === '+z' ? 1 : o.face === '-z' ? -1 : 0) : (o.face === '-x' ? 1 : o.face === '+x' ? -1 : 0);   /* cara a decorar (mundo): +z local = +z (muro en x) o -x (muro en z) */
    function seg(sa, sb, ya, yb) { if (sb - sa < 0.05 || yb - ya < 0.05) return; var lm = (sa + sb) / 2 - mid; c.b('os', lm, (ya + yb) / 2, 0, sb - sa, yb - ya, th, col, { t: o.tile || 5 }); c.col(lm, 0, (sb - sa) / 2, th / 2, yb, ya <= 0.6 ? 0 : ya, false, o.tag); }
    if (!o.deco) { var cur = a0; ops.forEach(function (op) { seg(cur, op[0], y0, y1); seg(op[0], op[1], y0, op[2]); seg(op[0], op[1], op[3], y1); cur = op[1]; }); seg(cur, a1, y0, y1); }
    var free = [], cur2 = a0; ops.forEach(function (op) { if (op[0] > cur2) free.push([cur2, op[0]]); cur2 = op[1]; }); if (cur2 < a1) free.push([cur2, a1]);
    free.forEach(function (f) {
      var fl = f[1] - f[0], fm = (f[0] + f[1]) / 2 - mid; if (fl < 1) return;
      for (var sd = -1; sd <= 1; sd += 2) {
        if (fsd && sd !== fsd) continue; var zf = sd * (th / 2);
        if (o.zocalo !== false && h > 3) c.b('os', fm, y0 + 0.45, zf + sd * 0.12, fl, 0.9, 0.24, shadeC(col, 0.92), { t: 3 });
        if (o.cornisa !== false) { c.b('os', fm, y1 - 0.2, zf + sd * 0.14, fl, 0.4, 0.28, shadeC(col, 1.08), { t: 3 }); c.b('os', fm, y1 + 0.08, zf + sd * 0.26, fl, 0.2, 0.52, shadeC(col, 1.14), { t: 3 }); }
        if (c.det > 0 && o.friso !== false && h > 6) { var np = Math.floor(fl / 4.5), y = y0 + h * 0.74; for (var q = 0; q < np; q++) c.q('or', fm - fl / 2 + (q + 0.5) * fl / np, y, zf + sd * 0.012, min(4, fl / np - 0.3), 1.2, 0xa8a8b4, { tile: A.glifos.friso, ry: sd > 0 ? 0 : PI }); }
        if (c.det > 0 && o.pil && h > 3) { var nn = Math.floor(fl / o.pil); for (var p2 = 0; p2 <= nn; p2++) { var px = fm - fl / 2 + (nn ? p2 * fl / nn : fl / 2); c.b('os', px, y0 + (h - 0.4) / 2, zf + sd * 0.12, 0.7, h - 0.4, 0.26, shadeC(col, 1.04), { t: 4 }); } }
      }
    });
  };

  /* escalinata (misma lógica de peldaños que el motor del nivel). deco:true -> sólo balaustrada sobre una escalera existente. axis 'z'|'x', dir +1/-1 */
  A.escalinata = function (s, o) {
    o = o || {}; var c = mk(s, { x: o.x, z: o.z, y: 0, ry: 0, col: o.col, c: o.c }), w = o.w || 6, len = o.len || 6, F0 = o.F0 || 0, F1 = o.F1 === undefined ? 1 : o.F1, axis = o.axis || 'z', dir = o.dir || 1, col = c.k, base = o.base === undefined ? min(F0, F1) : o.base;
    var n = max(1, Math.ceil(abs(F1 - F0) / 0.43)), run = len / n, i;
    if (!o.deco) for (i = 0; i < n; i++) {
      var S = F0 + (F1 - F0) * (i + 1) / n, pos = -len / 2 + run * (i + 0.5); if (dir < 0) pos = -pos; var h = S - base; if (h < 0.05) continue;
      var x = axis === 'x' ? pos : 0, z = axis === 'z' ? pos : 0, ww = axis === 'x' ? run : w, dd = axis === 'z' ? run : w;
      c.b('os', x, base + h / 2, z, ww, h, dd, col, { t: 3, jit: 0.06 }); c.col(x, z, ww / 2, dd / 2, S - 0.45, base, true, o.tag);
    }
    if (o.bal !== false && c.det > 0) {
      var dF = F1 - F0, slope = Math.sqrt(len * len + dF * dF), ang = Math.atan2(dF * dir, len), mid = (F0 + F1) / 2;
      for (var sd = -1; sd <= 1; sd += 2) {
        var off = sd * (w / 2 + 0.25);
        if (axis === 'z') c.b('os', off, mid + 1.0, 0, 0.4, 0.4, slope, shadeC(col, 1.12), { rx: -ang, t: 3 }); else c.b('os', 0, mid + 1.0, off, slope, 0.4, 0.4, shadeC(col, 1.12), { rz: ang, t: 3 });
        [-1, 1].forEach(function (e) { var t = e * len / 2, ph = mid + dF * dir * e / 2 * 1; if (axis === 'z') c.b('os', off, ph + 0.6, t, 0.55, 1.2, 0.55, shadeC(col, 1.1), { t: 3 }); else c.b('os', t, ph + 0.6, off, 0.55, 1.2, 0.55, shadeC(col, 1.1), { t: 3 }); });
      }
    }
  };

  /* pedestal escalonado con banda de glifos */
  A.pedestal = function (s, o) {
    o = o || {}; var c = mk(s, o), w = o.w || 2.2, h = o.h || 1.2, col = o.col === undefined ? PAL.pie : o.col;
    c.b('os', 0, h * 0.22, 0, w, h * 0.44, w, shadeC(col, 0.92), { t: 3 }); c.b('os', 0, h * 0.62, 0, w * 0.82, h * 0.36, w * 0.82, col, { t: 3 }); c.b('os', 0, h * 0.9, 0, w * 0.96, h * 0.2, w * 0.96, shadeC(col, 1.1), { t: 3 });
    if (c.det > 0 && o.glifo !== false) c.q('or', 0, h * 0.62, w * 0.41 + 0.02, w * 0.6, h * 0.34, 0xa8a8b4, { tile: o.tile === undefined ? A.glifos.ondas : o.tile });
    c.col(0, 0, o.cw || w / 2, o.cw || w / 2, h, 0, false, o.tag);
  };

  /* estatua guardiana encapuchada con lanza (tipo 'guardian') o rey coronado (tipo 'rey'). Escala sc; y = cota del suelo */
  A.estatua = function (s, o) {
    o = o || {}; var c = mk(s, o), sc = o.sc || 1, tipo = o.tipo || 'guardian', rob = o.col === undefined ? 0x78746e : o.col, Hp = o.noPed ? 0 : 1.2 * sc, det = c.det, y = Hp;
    if (!o.noPed) { A.pedestal(s, { x: c.x, z: c.z, y: c.y, ry: c.ry, w: 2.1 * sc, h: Hp, col: 0x66625c, c: 0, glifo: det > 0 }); }
    c.cy('os', 0, y + 1.3 * sc, 0, 0.5 * sc, 2.6 * sc, rob, { seg: det === 0 ? 6 : 8, rt: 0.55, t: 3 });
    c.cy('os', 0, y + 0.08 * sc, 0, 0.62 * sc, 0.16 * sc, shadeC(rob, 0.9), { seg: det === 0 ? 6 : 8, t: 3 });
    c.cy('ob', 0, y + 1.25 * sc, 0, 0.46 * sc, 0.12 * sc, 0xb0b0a8, { seg: 8, t: 2, jit: 0 });
    c.b('os', 0, y + 2.18 * sc, 0, 1.05 * sc, 0.36 * sc, 0.6 * sc, rob, { t: 3 });
    if (det > 0) { c.b('os', -0.5 * sc, y + 2.1 * sc, 0, 0.3 * sc, 0.34 * sc, 0.5 * sc, shadeC(rob, 0.95), { rz: 0.5, t: 3 }); c.b('os', 0.5 * sc, y + 2.1 * sc, 0, 0.3 * sc, 0.34 * sc, 0.5 * sc, shadeC(rob, 0.95), { rz: -0.5, t: 3 });
      c.b('os', 0, y + 1.5 * sc, -0.36 * sc, 0.9 * sc, 2.2 * sc, 0.12 * sc, shadeC(rob, 0.86), { rx: 0.1, t: 3 }); for (var f = -1; f <= 1; f++) c.b('os', f * 0.22 * sc, y + 1.0 * sc, 0.3 * sc, 0.1 * sc, 1.9 * sc, 0.1 * sc, shadeC(rob, 0.96), { t: 3, jit: 0.12 }); }
    if (tipo === 'rey') {
      c.b('os', 0, y + 2.78 * sc, 0.02 * sc, 0.5 * sc, 0.62 * sc, 0.5 * sc, shadeC(rob, 1.12), { t: 3 }); c.b('os', 0, y + 2.45 * sc, 0.2 * sc, 0.32 * sc, 0.4 * sc, 0.2 * sc, shadeC(rob, 1.05), { t: 3 });
      c.cy('ob', 0, y + 3.12 * sc, 0, 0.3 * sc, 0.16 * sc, 0xd0c07c, { seg: 8, t: 2, jit: 0 }); for (var q = -1; q <= 1; q++) c.b('ob', q * 0.2 * sc, y + 3.36 * sc, 0, 0.1 * sc, (q ? 0.28 : 0.44) * sc, 0.1 * sc, 0xd0c07c, { t: 2, jit: 0 });
      c.b('os', 0, y + 1.7 * sc, 0.32 * sc, 0.9 * sc, 0.2 * sc, 0.26 * sc, shadeC(rob, 0.98), { t: 3 });
      c.b('ob', 0, y + 1.0 * sc, 0.3 * sc, 0.12 * sc, 2.0 * sc, 0.07 * sc, 0xb4b4ac, { t: 2, jit: 0 }); c.b('ob', 0, y + 1.7 * sc, 0.3 * sc, 0.8 * sc, 0.1 * sc, 0.09 * sc, 0xb4b4ac, { t: 2, jit: 0 });
    } else {
      c.cy('os', 0, y + 2.78 * sc, 0, 0.3 * sc, 0.8 * sc, shadeC(rob, 1.1), { seg: 6, rt: 0.55, t: 3 }); c.cone('os', 0, y + 3.28 * sc, -0.04 * sc, 0.2 * sc, 0.34 * sc, shadeC(rob, 1.1), { seg: 6, t: 3 });
      c.b('os', 0, y + 2.62 * sc, 0.2 * sc, 0.32 * sc, 0.4 * sc, 0.2 * sc, 0x1a1a1e, { jit: 0 });                                  /* hueco de la capucha */
      if (det > 0) { c.b('oc', -0.07 * sc, y + 2.66 * sc, 0.31 * sc, 0.06 * sc, 0.035 * sc, 0.02, PAL.azul, { jit: 0 }); c.b('oc', 0.07 * sc, y + 2.66 * sc, 0.31 * sc, 0.06 * sc, 0.035 * sc, 0.02, PAL.azul, { jit: 0 }); }
      if (o.lanza !== false) {
        c.b('os', 0.55 * sc, y + 2.4 * sc, 0.28 * sc, 0.07 * sc, 5.2 * sc, 0.07 * sc, 0x3a2a1c, { t: 1, jit: 0 });
        c.cone('ob', 0.55 * sc, y + 5.25 * sc, 0.28 * sc, 0.13 * sc, 0.62 * sc, 0xb8b8b0, { seg: 4, t: 2 }); c.cy('ob', 0.55 * sc, y + 4.95 * sc, 0.28 * sc, 0.09 * sc, 0.14 * sc, 0xb8b8b0, { seg: 6, t: 2, jit: 0 });
        c.b('os', 0.38 * sc, y + 1.95 * sc, 0.2 * sc, 0.18 * sc, 0.18 * sc, 0.5 * sc, shadeC(rob, 1.0), { t: 3 });
        if (det > 0) c.q('ot', 0.55 * sc, y + 4.55 * sc, 0.28 * sc, 0.5 * sc, 0.9 * sc, 0xffffff, { ry: HP * 0 });
      }
    }
    c.col(0, 0, 1.0 * sc, 1.0 * sc, 5 * sc, 0, false, o.tag);
  };

  /* estandarte de Orun: terracota desvaído con cuatro coronas; barra de bronce, onda leve y cola de golondrina */
  A.estandarte = function (s, o) {   /* o.y = borde inferior de la tela; o.h = alto de la tela; la barra queda arriba */
    o = o || {}; var c = mk(s, o), w = o.w || 2.2, h = o.h || 5, det = c.det, segs = det === 0 ? 1 : 2, hh = h / segs;
    c.b('ob', 0, h + 0.05, 0, w + 0.5, 0.15, 0.15, 0xb4b4ac, { jit: 0 }); c.cy('ob', -(w + 0.5) / 2, h + 0.05, 0, 0.12, 0.22, 0xd0c07c, { seg: 5, rz: HP, jit: 0 }); c.cy('ob', (w + 0.5) / 2, h + 0.05, 0, 0.12, 0.22, 0xd0c07c, { seg: 5, rz: HP, jit: 0 });
    for (var i = 0; i < segs; i++) {
      var geo = segs === 1 ? gQuad() : G('tqs' + i, function () { var g = gQuad().clone(), u = g.attributes.uv; for (var k = 0; k < u.count; k++) u.setY(k, i === 0 ? 0.5 + u.getY(k) * 0.5 : u.getY(k) * 0.5); return g; });
      var yy = h - hh * (i + 0.5), p = c.W(0, 0.05 + (i ? sin((o.fase || 0) + 1.3) * 0.07 : 0)); s.put('ot', geo, p[0], c.y + yy, p[1], w, hh + 0.005, 1, 0, c.ry, 0, 0xffffff, 1, 0);
    }
    if (o.poste) c.b('os', 0, h / 2 + 0.2, -0.14, 0.12, h + 0.6, 0.12, 0x3a2a1c, { jit: 0 });
  };

  /* brasero / lámpara de aetherita. tipo: 'tripode' | 'columna' | 'colgante' | 'mural'. color: 'azul' (mineral) | 'calido' (Aether) | 'mixto' */
  A.brasero = function (s, o) {
    o = o || {}; var c = mk(s, o), tipo = o.tipo || 'tripode', det = c.det, h = o.h || (tipo === 'columna' ? 3.4 : tipo === 'tripode' ? 1.1 : 0.0), azul = o.color !== 'calido', cal = o.color !== 'azul';
    var cc = azul ? PAL.azul : PAL.ambar, ym = 0;
    if (tipo === 'tripode') {
      for (var i = 0; i < 3; i++) { var a = i * PI * 2 / 3, lx = cos(a) * 0.32, lz = sin(a) * 0.32; c.b('ob', lx, h * 0.45, lz, 0.07, h * 0.95, 0.07, 0xb4b4ac, { rz: -cos(a) * 0.22, rx: sin(a) * 0.22, jit: 0 }); }
      c.cy('ob', 0, h, 0, 0.36, 0.2, 0xb4b4ac, { seg: 8, rt: 1.3, jit: 0 }); ym = h + 0.1;
    } else if (tipo === 'columna') {
      c.cy('os', 0, 0.2, 0, 0.3, 0.4, shadeC(PAL.pie, 0.9), { seg: 6 }); c.cy('os', 0, h / 2, 0, 0.14, h, PAL.pie, { seg: 6, rt: 0.8 }); c.cy('ob', 0, h * 0.5, 0, 0.19, 0.12, 0xb4b4ac, { seg: 6, jit: 0 });
      c.cy('ob', 0, h, 0, 0.34, 0.14, 0xb4b4ac, { seg: 6, rt: 1.3, jit: 0 }); ym = h + 0.12;
      if (o.c !== 0) c.col(0, 0, 0.3, 0.3, h, 0);
    } else if (tipo === 'colgante') {
      c.b('ob', 0, (o.cadena || 3) / 2, 0, 0.05, o.cadena || 3, 0.05, 0x7a8a82, { jit: 0 }); c.cy('ob', 0, 0, 0, 0.3, 0.16, 0xb4b4ac, { seg: 8, rt: 1.4, jit: 0 }); ym = 0.1;
    } else { c.b('ob', 0, 0, -0.1, 0.14, 0.14, 0.34, 0xb4b4ac, { jit: 0 }); c.cy('ob', 0, 0.05, 0.1, 0.2, 0.12, 0xb4b4ac, { seg: 6, rt: 1.3, jit: 0 }); ym = 0.12; }
    var zz = tipo === 'mural' ? 0.1 : 0;
    if (azul) { c.cone('oc', 0, ym + 0.2, zz, 0.12, 0.4, PAL.azul, { seg: 5, jit: 0 }); c.cone('oc', 0, ym + 0.06, zz, 0.12, 0.2, 0x3a90b0, { seg: 5, rx: PI, jit: 0 }); }
    if (cal) { var ox = azul ? 0.16 : 0; c.cone('oc', ox, ym + 0.17, zz, 0.11, 0.42, PAL.ambar, { seg: 5, jit: 0 }); if (det > 0) c.cone('oc', ox, ym + 0.15, zz, 0.06, 0.58, 0xffe0a0, { seg: 4, jit: 0 }); }
    if (det > 0 && o.halo !== false) A.halo(s, { x: c.W(0, zz)[0], z: c.W(0, zz)[1], y: c.y + ym + 0.3, r: o.r || (tipo === 'columna' ? 2.4 : 1.7), color: azul && cal ? 0xa8c8c0 : azul ? 0x48a8c8 : 0xe08a38 });
  };

  /* relieve enmarcado de glifos (o.tile: ondas|anillos|coronas|friso|placas|greca|emblema|hoja) sobre un muro; +z local = cara visible */
  A.relieve = function (s, o) {
    o = o || {}; var c = mk(s, o), w = o.w || 2.4, h = o.h || w, tile = typeof o.tile === 'string' ? A.glifos[o.tile] : (o.tile || 0), col = o.col === undefined ? PAL.pie : o.col;
    if (o.marco !== false) { c.b('os', 0, h / 2 + 0.12, 0, w + 0.5, 0.24, 0.3, shadeC(col, 1.1), { t: 3 }); c.b('os', 0, -h / 2 - 0.12, 0, w + 0.5, 0.24, 0.3, shadeC(col, 1.0), { t: 3 }); c.b('os', -w / 2 - 0.12, 0, 0, 0.24, h, 0.3, col, { t: 3 }); c.b('os', w / 2 + 0.12, 0, 0, 0.24, h, 0.3, col, { t: 3 }); }
    c.q('or', 0, 0, o.marco === false ? 0.01 : 0.12, w, h, o.tinte === undefined ? 0xb4b4be : o.tinte, { tile: tile });
  };

  /* paneles de placas con nombres: una pared de x0,z0 a x1,z1, desde y, alto h; (nx,nz)=normal hacia donde mira */
  A.placas = function (s, o) {
    var dx = o.x1 - o.x0, dz = o.z1 - o.z0, L = Math.sqrt(dx * dx + dz * dz), ry = Math.atan2(o.nx, o.nz), c = mk(s, { x: (o.x0 + o.x1) / 2, z: (o.z0 + o.z1) / 2, y: o.y || 0, ry: ry, c: 0 }), pw = o.pw || 3.6, n = max(1, Math.round(L / pw)), h = o.h || 6, rf = mkRnd(o.seed || 5);
    for (var i = 0; i < n; i++) { var v = 0.72 + rf() * 0.38; c.q('or', -L / 2 + (i + 0.5) * L / n, h / 2, 0, L / n - 0.04, h, shadeC(0xb4b4b0, v), { tile: A.glifos.placas }); }
  };

  /* cúpula de Orun: tambor octogonal con ventanas, cúpula nervada, linterna con cristal y aro mineral. o.r = radio exterior del tambor */
  A.cupula = function (s, o) {
    o = o || {}; var c = mk(s, o), r = o.r || 4, h = o.h || 3, col = o.col === undefined ? PAL.pie : o.col, det = c.det, sides = det === 0 ? 8 : 8, rd = r * 0.9, hd = o.tambor || r * 0.45;
    if (o.cuerpo !== false) { c.b('os', 0, 0.3, 0, r * 2.1, 0.6, r * 2.1, shadeC(col, 0.92), { t: 4 }); c.cy('os', 0, h + hd / 2, 0, rd, hd, col, { seg: sides, t: 4 }); }
    var y0 = h + hd;
    c.cy('os', 0, y0 + 0.14, 0, rd * 1.1, 0.28, shadeC(col, 1.1), { seg: sides, t: 3 });
    if (det > 0) for (var i = 0; i < 8; i++) { var a = i * PI / 4 + PI / 8, p = c.W(cos(a) * rd * 0.93, sin(a) * rd * 0.93); awin(s, p[0], c.y + h + hd * 0.19, p[1], rd * 0.38, hd * 0.62, c.ry + HP - a, i % 2 ? 0xffa84a : PAL.azul); }
    var dr = rd * 0.98; c.dome('os', 0, y0 + 0.28, 0, dr, dr * 0.85, shadeC(col, 0.95), { seg: 12, t: 5 });
    if (det > 0) for (var k = 0; k < 8; k++) { var ak = k * PI / 4; var pp = c.W(0, 0); s.put('ob', gRibArc(12), pp[0], c.y + y0 + 0.28, pp[1], dr * 2 * 1.0, dr * 2 * 0.85 * 1.0, dr * 2 * 1.0 * 0 + dr * 2, 0, c.ry + ak, 0, 0xb4b4ac, 1, 0); }
    var ly = y0 + 0.28 + dr * 0.85; c.cy('os', 0, ly + 0.45, 0, dr * 0.16, 0.9, shadeC(col, 1.1), { seg: 8, t: 3 }); c.cy('oc', 0, ly + 0.48, 0, dr * 0.17, 0.3, PAL.azul, { seg: 8, jit: 0 });
    c.cone('ob', 0, ly + 1.35, 0, dr * 0.2, 0.9, 0xb4b4ac, { seg: 8, t: 2 }); c.cy('ob', 0, ly + 2.0, 0, 0.05, 0.6, 0xd0c07c, { seg: 4, jit: 0 });
    if (det > 0 && o.halo !== false) A.halo(s, { x: c.x, z: c.z, y: c.y + ly + 0.5, r: dr * 0.9, color: 0x48a8c8 });
    if (o.cuerpo !== false) c.col(0, 0, o.cw || r, o.cw || r, h + hd, 0, false, o.tag);
  };

  /* fuente de Orun: cuenca octogonal, bordes de bronce, copa central y cuatro caños; el agua es un disco oscuro con brillo mineral */
  A.fuente = function (s, o) {
    o = o || {}; var c = mk(s, o), r = o.r || 6, det = c.det, col = o.col === undefined ? PAL.pie : o.col, seg = det === 0 ? 8 : 12, hb = o.hb || 1.2;
    c.cy('os', 0, hb / 2, 0, r, hb, col, { seg: seg, t: 4 }); c.cy('os', 0, hb + 0.08, 0, r * 1.04, 0.18, shadeC(col, 1.12), { seg: seg, t: 3 });
    var agua = o.agua === undefined ? 0x0e2a3a : o.agua; c.cy('oc', 0, hb - 0.04, 0, r * 0.9, 0.04, agua || 0x18181c, { seg: seg, jit: 0 }); if (det > 0 && agua) { for (var k = 1; k <= 2; k++) c.cy('og', 0, hb - 0.03, 0, r * (0.9 - k * 0.2), 0.02, PAL.azul, { seg: 16, jit: 0 }); }
    c.cy('ob', 0, hb + 0.2, 0, r * 1.05, 0.08, 0xb4b4ac, { seg: seg, jit: 0 });
    var hh = o.alto || 5; c.cy('os', 0, hb + hh * 0.35, 0, r * 0.2, hh * 0.7, col, { seg: 8, rt: 0.7, t: 3 }); c.cy('os', 0, hb + hh * 0.72, 0, r * 0.42, 0.5, shadeC(col, 1.05), { seg: 10, rt: 1.3, t: 3 });
    c.cy('ob', 0, hb + hh * 0.72 + 0.28, 0, r * 0.4, 0.1, 0xb4b4ac, { seg: 10, jit: 0 }); c.cy('oc', 0, hb + hh * 0.72 + 0.3, 0, r * 0.34, 0.03, agua ? 0x1c5a7a : 0x18181c, { seg: 10, jit: 0 });
    if (det > 0) for (var i = 0; i < 4; i++) { var a = i * HP; c.b('ob', cos(a) * r * 0.99, hb - 0.2, sin(a) * r * 0.99, 0.5, 0.5, 0.5, 0xb4b4ac, { ry: a, jit: 0 }); c.b('os', cos(a) * r * 0.2, hb + hh * 0.22, sin(a) * r * 0.2, 0.2, 0.5, 0.2, shadeC(col, 0.9), { jit: 0 }); }
    if (o.estatua !== false) A.estatua(s, { x: c.x, z: c.z, y: c.y + hb + hh * 0.72 + 0.35, ry: o.ry, sc: o.sc || 1.3, noPed: true, c: 0, col: 0x7e7a72 });
    if (det > 0 && o.glow !== false && agua) A.halo(s, { x: c.x, z: c.z, y: c.y + hb + 0.6, r: r * 0.9, color: 0x3a90b8 });
  };

  /* torre de Orun: fuste octogonal con ventanas, cornisa saliente y techo cónico de bronce */
  A.torre = function (s, o) {
    o = o || {}; var c = mk(s, o), r = o.r || 3, h = o.h || 14, col = o.col === undefined ? PAL.pie : o.col, det = c.det, sd = det === 0 ? 6 : 8;
    c.cy('os', 0, h / 2, 0, r, h, col, { seg: sd, rt: 0.9, t: 5 }); c.cy('os', 0, 0.5, 0, r * 1.15, 1.0, shadeC(col, 0.92), { seg: sd, t: 4 });
    c.cy('os', 0, h + 0.3, 0, r * 1.25, 0.6, shadeC(col, 1.1), { seg: sd, rt: 1.12, t: 3 }); c.cy('ob', 0, h * 0.55, 0, r * 0.98, 0.18, 0xb4b4ac, { seg: sd, jit: 0 });
    if (o.cono !== false) { c.cone('ob', 0, h + 0.6 + (o.hc || r * 1.4), 0, r * 1.2, (o.hc || r * 1.4) * 2, 0xb4b4ac, { seg: sd, t: 3 }); c.cy('ob', 0, h + 0.6 + (o.hc || r * 1.4) * 2 + 0.4, 0, 0.06, 0.8, 0xd0c07c, { seg: 4, jit: 0 }); }
    if (det > 0) for (var i = 0; i < 3; i++) { var yy = h * (0.25 + i * 0.22); for (var k = 0; k < 2; k++) { var a = k * PI + (o.fase || 0), p = c.W(cos(a) * r * 0.9, sin(a) * r * 0.9); awin(s, p[0], c.y + yy, p[1], r * 0.4, min(h * 0.1, r * 0.9), c.ry + HP - a, (i + k) % 3 ? 0xffa84a : PAL.azul); } }
    c.col(0, 0, o.cw || r * 0.95, o.cw || r * 0.95, h, 0, false, o.tag);
  };

  /* estela: lápida alta con glifo y veta; o.tile del atlas */
  A.estela = function (s, o) {
    o = o || {}; var c = mk(s, o), h = o.h || 4.2, w = o.w || 1.3, col = o.col === undefined ? PAL.pie : o.col;
    c.b('os', 0, 0.2, 0, w * 1.5, 0.4, w * 0.9, shadeC(col, 0.9), { t: 3 }); c.b('os', 0, h / 2, 0, w, h, w * 0.55, col, { t: 4 }); c.b('os', 0, h + 0.18, 0, w * 0.8, 0.36, w * 0.45, shadeC(col, 1.1), { t: 3 }); c.b('os', 0, h + 0.46, 0, w * 0.5, 0.22, w * 0.3, shadeC(col, 1.14), { t: 3 });
    var t = typeof o.tile === 'string' ? A.glifos[o.tile] : (o.tile === undefined ? A.glifos.ondas : o.tile);
    c.q('or', 0, h * 0.62, w * 0.28 + 0.02, w * 0.84, w * 0.84, 0xb0b0ba, { tile: t }); c.q('or', 0, h * 0.62, -w * 0.28 - 0.02, w * 0.84, w * 0.84, 0xb0b0ba, { tile: t, ry: PI });
    if (c.det > 0 && o.glow !== false) { c.q('og', 0, h * 0.25, w * 0.28 + 0.03, w * 0.8, h * 0.4, o.color === undefined ? PAL.azul : o.color, {}); }
    c.col(0, 0, w * 0.8, w * 0.55, h, 0, false, o.tag);
  };

  /* puerta monumental: dos pilonos batientes con cornisa escalonada, arco de dovelas sobre tímpano hundido (o dintel recto con o.arco=false),
     glifos (emblema de anillos y cuatro coronas), jambas con veta, braseros y estandartes. Hueco de ancho o.w (luz) y alto o.h hasta el arranque del arco;
     espesor o.depth; ancho de pilono o.pw; altura de pilono o.ph. Colisión opcional sólo en los pilonos (o.cp). El hueco queda libre. */
  A.puerta = function (s, o) {
    o = o || {}; var c = mk(s, o), w = o.w || 8, h = o.h || 9, dp = o.depth || 3, pw = o.pw || 3.2, col = o.col === undefined ? PAL.pie : o.col, det = c.det, arco = o.arco !== false, th = 0.9;
    var ringTop = h + w / 2 + th, ph = o.ph || (arco ? ringTop + 2.5 : h + 6.5), sd;
    for (sd = -1; sd <= 1; sd += 2) { var px = sd * (w / 2 + pw / 2);
      c.b('os', px, ph / 2, 0, pw, ph, dp, col, { t: 4 }); c.b('os', px, 0.45, 0, pw * 1.05, 0.9, dp * 1.05, shadeC(col, 0.9), { t: 3 }); c.b('os', px, ph + 0.25, 0, pw * 1.2, 0.5, dp * 1.2, shadeC(col, 1.1), { t: 3 }); c.b('os', px, ph + 0.7, 0, pw * 1.0, 0.4, dp * 1.0, shadeC(col, 1.16), { t: 3 });
      c.b('ob', px, h * 0.55, 0, pw * 1.03, 0.22, dp * 1.03, 0xb4b4ac, { jit: 0 });
      if (det > 0) { var gs = min(2.6, pw * 0.8); c.q('or', px, min(ph * 0.72, h * 0.5 + gs), dp / 2 + 0.03, gs, gs, 0xb0b0ba, { tile: A.glifos.anillos }); c.q('og', sd * (w / 2 + 0.3), h * 0.4, dp / 2 + 0.04, 0.5, h * 0.7, PAL.azul, {}); }
      if (o.cp) c.col(px, 0, pw / 2, dp / 2, ph, 0, false, o.tag); }
    if (arco) {
      dovelas(c, 0, h, 0, w / 2, th, dp, det === 0 ? 7 : 11, col, true);
      c.b('os', 0, h + w / 4, -0.1, w, w / 2, dp - 0.4, shadeC(col, 0.78), { t: 5 });                                   /* tímpano hundido */
      if (ph - ringTop > 0.3) c.b('os', 0, ringTop - 0.3 + (ph - ringTop + 0.3) / 2, 0, w + 2 * pw, ph - ringTop + 0.3, dp, shadeC(col, 0.98), { t: 5 });
      if (det > 0) { var es = min(w * 0.4, 5.5); c.q('or', 0, h + w * 0.23, dp / 2 - 0.05, es, es, 0xb4b4be, { tile: A.glifos.emblema }); if (o.glifos !== false && ph - ringTop > 2.6) c.q('or', 0, ringTop + (ph - ringTop) / 2, dp / 2 + 0.03, min(4.5, (ph - ringTop) * 1.3), min(4.5, (ph - ringTop)) * 0.8, 0xb4b4be, { tile: A.glifos.coronas }); }
    } else {
      c.b('os', 0, h + 0.7, 0, w, 1.4, dp, shadeC(col, 1.05), { t: 4 }); c.b('os', 0, h + 1.6, 0, w + 0.4, 0.4, dp * 1.06, shadeC(col, 1.12), { t: 3 }); c.b('os', 0, (h + 1.8 + ph) / 2, 0, w + 2 * pw, ph - h - 1.8, dp, shadeC(col, 0.98), { t: 5 });
      if (det > 0) { c.q('or', 0, h + 0.7, dp / 2 + 0.03, min(w * 0.8, 9), 1.3, 0xb4b4be, { tile: A.glifos.friso }); c.q('or', 0, h + 1.8 + (ph - h - 1.8) / 2, dp / 2 + 0.03, min(4.4, ph - h - 2.4), min(4.4, ph - h - 2.4), 0xb4b4be, { tile: A.glifos.emblema }); }
    }
    if (o.braseros !== false && det > 0) for (sd = -1; sd <= 1; sd += 2) { var bp = c.W(sd * (w / 2 + pw + 1.0), dp / 2 + 0.9); A.brasero(s, { x: bp[0], z: bp[1], y: c.y, tipo: 'tripode', color: 'mixto', c: 0, r: 2.6 }); }
    if (o.estandartes && det > 0) for (sd = -1; sd <= 1; sd += 2) { var ep = c.W(sd * (w / 2 + pw / 2), dp / 2 + 0.18); A.estandarte(s, { x: ep[0], z: ep[1], y: c.y + max(2, ph - 9.4), ry: c.ry, w: min(2.4, pw * 0.7), h: 6.4 }); }
  };

  /* marco de puerta (exterior, sin tocar el hueco): jambas, dintel con dovelas y cornisa. Para huecos de casas y túneles. */
  A.marcoPuerta = function (s, o) {
    o = o || {}; var c = mk(s, o), w = o.w || 3.4, h = o.h || 3.4, col = o.col === undefined ? PAL.pie : o.col, e = o.e || 0.5, det = c.det;
    for (var sd = -1; sd <= 1; sd += 2) { c.b('os', sd * (w / 2 + e / 2), h / 2, 0.14, e, h, 0.3, shadeC(col, 1.1), { t: 3 }); c.b('os', sd * (w / 2 + e / 2), h + 0.1, 0.18, e * 1.4, 0.22, 0.38, shadeC(col, 1.18), { t: 3 }); }
    if (o.arco && det > 0) { dovelas(c, 0, h, 0.14, w / 2, e * 0.7, 0.3, 7, shadeC(col, 1.1), true); } else { c.b('os', 0, h + 0.25, 0.16, w + 2 * e + 0.2, 0.5, 0.34, shadeC(col, 1.12), { t: 3 }); c.b('os', 0, h + 0.62, 0.22, w + 2 * e + 0.6, 0.24, 0.46, shadeC(col, 1.18), { t: 3 }); }
    if (det > 0 && o.glifo !== false) c.q('or', 0, h + (o.arco ? w / 2 + e + 0.5 : 1.2), 0.2, 0.9, 0.9, 0xb0b0ba, { tile: A.glifos.anillos });
  };
  /* marco de ventana de arco con alféizar y luz (o.luz = color o 0 para sin luz) */
  A.marcoVentana = function (s, o) {
    o = o || {}; var c = mk(s, o), w = o.w || 1.3, h = o.h || 2.2, col = o.col === undefined ? PAL.pie : o.col, det = c.det, luz = o.luz === undefined ? PAL.ambar : o.luz;
    if (luz) c.q('aw', 0, h / 2 - (w / 2) * 0 + 0.0, 0.02, w, h, luz, { key: 'oc', jit: 0 });
    c.b('os', 0, -0.1, 0.12, w + 0.7, 0.2, 0.34, shadeC(col, 1.12), { t: 3 });
    if (det > 1) { var hs = h - w / 2; c.b('os', -w / 2 - 0.15, hs / 2, 0.08, 0.3, hs, 0.18, shadeC(col, 1.08), { t: 3 }); c.b('os', w / 2 + 0.15, hs / 2, 0.08, 0.3, hs, 0.18, shadeC(col, 1.08), { t: 3 }); dovelas(c, 0, hs, 0.08, w / 2, 0.28, 0.2, 5, shadeC(col, 1.08), true); }
    else if (det > 0) { c.b('os', 0, h + 0.05, 0.08, w + 0.7, 0.3, 0.2, shadeC(col, 1.1), { t: 3 }); c.b('os', 0, h / 2, 0.06, w + 0.5, h, 0.1, shadeC(col, 0.7), { t: 3 }); }
    else c.b('os', 0, h + 0.1, 0.1, w + 0.6, 0.3, 0.2, shadeC(col, 1.1), { t: 3 });
  };

  /* fachada: ornamento sobre la cara +z de un volumen w x h (d = profundidad) centrado en el origen local. No toca colisión.
     Zócalo, pilastras en esquinas, ventanas de arco por pisos con luz, balcones saledizos opcionales, friso de glifos, cornisa escalonada y remate. */
  A.fachada = function (s, o) {
    o = o || {}; var c = mk(s, { x: o.x, z: o.z, y: o.y || 0, ry: o.ry, col: o.col, c: 0 }), w = o.w || 12, d = o.d || 10, h = o.h || 12, col = c.k, det = c.det, rf = mkRnd(o.seed || (Math.round((o.x || 0) * 7 + (o.z || 0) * 13) + 3));
    var zf = d / 2, floorH = o.piso || 5, rows = max(1, Math.floor(h / floorH)), cols = max(1, Math.floor(w / (o.sep || 5))), r, q, y;
    c.b('os', 0, 0.5, zf + 0.12, w + 0.24, 1.0, 0.28, shadeC(col, 0.9), { t: 3 });
    for (var sd = -1; sd <= 1; sd += 2) c.b('os', sd * (w / 2 - 0.25), h / 2, zf + 0.1, 0.6, h, 0.24, shadeC(col, 1.06), { t: 4 });
    for (r = 0; r < rows; r++) {
      y = 1.8 + r * floorH; if (y + 2.4 > h) break;
      if (det > 0 || r < 2) for (q = 0; q < cols; q++) { if (rf() < (det === 0 ? 0.35 : 0.12)) continue; var wx = -w / 2 + (q + 0.5) * w / cols;
        A.marcoVentana(s, { x: c.W(wx, zf)[0], z: c.W(wx, zf)[1], y: c.y + y, ry: c.ry, w: 1.2, h: 2.3, col: col, luz: rf() < 0.6 ? PAL.ambar : 0x4a82c0 }); }
      if (r > 0 && det > 0) c.b('os', 0, y - 0.55, zf + 0.1, w, 0.26, 0.28, shadeC(col, 1.08), { t: 3 });
    }
    if (det > 0 && h > 9) { var nq = Math.max(1, Math.floor(w / 5)); for (q = 0; q < nq; q++) c.q('or', -w / 2 + (q + 0.5) * w / nq, h - 1.5, zf + 0.02, min(3.6, w / nq - 0.4), 1.1, 0xa8a8b4, { tile: A.glifos.friso }); }
    c.b('os', 0, h + 0.1, zf + 0.3, w + 0.8, 0.36, 0.9, shadeC(col, 1.1), { t: 3 }); c.b('os', 0, h + 0.4, zf + 0.35, w + 0.4, 0.26, 0.6, shadeC(col, 1.16), { t: 3 }); c.b('os', 0, h + 0.7, zf + 0.1, w + 0.2, 0.34, d * 0.0 + 0.4, shadeC(col, 1.04), { t: 3 });
    if (o.remate !== false && det > 0) { var nr = Math.floor(w / 6); for (q = 0; q <= nr; q++) c.b('os', -w / 2 + 0.5 + (nr ? q * (w - 1) / nr : 0), h + 1.1, zf - 0.1, 0.8, 0.9, 0.6, shadeC(col, 1.12), { t: 3 }); }
    if (o.banner && det > 0) A.estandarte(s, { x: c.W(w * 0.3, zf + 0.25)[0], z: c.W(w * 0.3, zf + 0.25)[1], y: c.y + min(h - 8, 7), ry: c.ry, w: 2.0, h: 5 });
  };

  /* barcaza antigua de Orun, semihundida (casco de sillería-bronce, proa alta, mástil con estandarte, farolillo) */
  A.barcaza = function (s, o) {
    o = o || {}; var c = mk(s, o), L = o.L || 20, wd = o.w || 3.2, det = c.det, col = o.col === undefined ? 0x4a4a52 : o.col;
    c.b('ob', 0, 0.6, 0, wd, 1.3, L * 0.8, 0xa0a8a0, { t: 3 });
    c.b('ob', 0, 0.95, L * 0.42, wd * 0.8, 1.6, L * 0.2, 0xa0a8a0, { rx: -0.42, t: 3 }); c.b('ob', 0, 1.0, -L * 0.42, wd * 0.8, 1.4, L * 0.18, 0xa0a8a0, { rx: 0.3, t: 3 });
    c.b('os', 0, 1.4, 0, wd * 0.92, 0.3, L * 0.78, col, { t: 3 }); if (det > 0) { for (var i = -3; i <= 3; i++) c.b('ob', 0, 1.15, i * L * 0.11, wd * 1.04, 0.2, 0.3, 0xb4b4ac, { jit: 0 }); }
    c.b('os', 0, 3.3, L * 0.1, 0.2, 4.4, 0.2, 0x3a2a1c, { rz: 0.08 }); c.b('os', 0, 5.2, L * 0.1, 2.6, 0.1, 0.1, 0x3a2a1c);
    if (det > 0) { A.estandarte(s, { x: c.W(0, L * 0.1 + 0.05)[0], z: c.W(0, L * 0.1 + 0.05)[1], y: c.y + 0.4, ry: c.ry, w: 2.2, h: 4.4 }); A.brasero(s, { x: c.W(0, -L * 0.35)[0], z: c.W(0, -L * 0.35)[1], y: c.y + 1.5, tipo: 'tripode', color: 'calido', c: 0, h: 0.9, r: 2 }); }
    c.col(0, 0, wd / 2 + 0.2, L * 0.4 + 0.2, 3.6, 0, false, o.tag);
  };

  /* fragmento de ciudadela anular: anillos concéntricos de muralla-terraza con almenas de cornisa, torres y puertas; el interior es más alto.
     (cx,cz) centro, r0 radio del anillo interior, gap separación, n anillos, a0..a1 ángulos (rad, 0=+x, sentido horario visto desde +y), alto h0 interior y dh por anillo hacia afuera. */
  A.anillos = function (s, o) {
    o = o || {}; var c = mk(s, { x: o.x, z: o.z, y: o.y || 0, ry: 0, col: o.col, c: 0 }), r0 = o.r0 || 20, gap = o.gap || 14, n = o.n || 3, a0 = o.a0 === undefined ? 0 : o.a0, a1 = o.a1 === undefined ? PI : o.a1, det = c.det, h0 = o.h0 || 24, dh = o.dh || 7, col = c.k, rf = mkRnd(o.seed || 17);
    var gates = o.gates || [], segL = o.seg || (det === 0 ? 14 : 9), i, k, hsum = 0;
    for (i = 0; i < n; i++) {
      var R = r0 + i * gap, hi = h0 - i * dh, nseg = max(2, Math.ceil(R * (a1 - a0) / segL)), da = (a1 - a0) / nseg, th = o.th || 4;
      for (k = 0; k < nseg; k++) {
        var a = a0 + (k + 0.5) * da, skip = false; gates.forEach(function (g) { if (abs(a - g) < da * 0.9 && i < n - 0) skip = true; });
        var lx = cos(a) * R, lz = sin(a) * R, ry = -a + HP;   /* ry hace que +x local sea tangente */
        var cc = mk(s, { x: c.x + lx, z: c.z + lz, y: c.y, ry: -a, col: col, c: 0 });   /* eje local x = radial, +z = tangente */
        var sl = 2 * R * sin(da / 2) * 1.03;
        if (!skip) {
          cc.b('os', 0, hi / 2, 0, th, hi, sl, shadeC(col, 0.9 + 0.2 * rf()), { t: 6 });
          cc.b('os', th * 0.5 + 0.2, hi + 0.2, 0, 1.0, 0.5, sl, shadeC(col, 1.12), { t: 3 }); cc.b('os', -th * 0.5 - 0.1, hi + 0.5, 0, 1.0, 0.9, sl, shadeC(col, 1.04), { t: 3 });
          if (det > 0) { var nw = max(1, Math.floor(sl / 9)); for (var q = 0; q < nw; q++) { if (rf() < 0.18) continue; var zz = -sl / 2 + (q + 0.5) * sl / nw;
            for (var rr = 0; rr < Math.floor(hi / 14); rr++) awin(s, c.x + cos(a) * (R + th / 2 + 0.05) - sin(a) * zz, c.y + 3.2 + rr * 7, c.z + sin(a) * (R + th / 2 + 0.05) + cos(a) * zz, 1.3, 2.4, HP - a, rf() < 0.55 ? PAL.ambar : 0x4a82c0); } }
          if (k % 7 === 0 && det > 0) { A.torre(s, { x: c.x + lx + cos(a) * (th / 2), z: c.z + lz + sin(a) * (th / 2), y: c.y, r: 2.4, h: hi + 7, col: col, c: 0, fase: a }); }
        }
      }
    }
    if (o.emblema === true && det > 0) { var Rm = r0 - 6; A.relieve(s, { x: c.x + cos((a0 + a1) / 2) * (r0 - 1.5), z: c.z + sin((a0 + a1) / 2) * (r0 - 1.5), y: c.y + h0 * 0.6, ry: -(a0 + a1) / 2 + HP + HP * 0, w: 9, h: 9, tile: 'emblema', marco: false, tinte: 0x8ac8ff }); }
  };

  /* ----------------------------------------------------------------- estadísticas */
  A.stats = function () { var n = 0, k; for (k in GEO) n++; var t = 0; for (k in TEX) t++; var m = 0; for (k in MAT) m++; return { geometrias: n, texturas: t, materiales: m, version: A.version }; };
  A.piezas = ['columna', 'pilar', 'arco', 'arcada', 'viaducto', 'muro', 'escalinata', 'puerta', 'estatua', 'estandarte', 'brasero', 'relieve', 'placas', 'cupula', 'anillos', 'fuente', 'torre', 'estela', 'barcaza', 'fachada', 'marcoPuerta', 'marcoVentana', 'cornisa', 'veta', 'halo', 'pedestal'];
})(typeof window !== 'undefined' ? window : this);
