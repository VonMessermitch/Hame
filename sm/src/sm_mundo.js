/* SM · «El Último Bastión de Sarmiento» · MUNDO (SM.W)
   Cumple el contrato de sm_datos.js: { ready, build(), groundY(x,z), sector(x,z), pts, update(px,pz,dt), tick(dt), setWeather(k),
   cupula(id), damage(id,n), los(...), colliders }.
   Terreno de 1600 m (plano en la zona jugable, montañas/acantilados/arrecifes como bloques con colisión idéntica a lo visual),
   Gran Muralla, fuertes de acero con túneles, torres, Búnker «Sarmiento», Reino Subterráneo (macizo con galerías y cámara del cristal),
   costa y Puerto Valdés, península, ferrocarril y estación. Piezas del kit: recursos/fortificaciones/fort_kit.js (FORTKIT).
   Sectores fusionados (FORTKIT.Builder: una malla por material y sector, InstancedMesh para lo repetido), mostrar/ocultar por distancia.
   Extras (SM.W.pts): nudo_tuneles, estacion_canon, plateau_canon, deposito_ferro, vestibulo, generador, galeria_cristal.
   Convención de colisión del motor: obstB {x,z,hw,hd,h,y0,step}; superficie pisable F => h=F-0.45. */
(function () {
  'use strict';
  window.SM = window.SM || {};
  var SM = window.SM, TH = window.THREE || T, FK = window.FORTKIT;
  var PI = Math.PI, abs = Math.abs, min = Math.min, max = Math.max, sin = Math.sin, cos = Math.cos;
  var W = SM.W = { ready: false, sectors: {}, pts: {}, colliders: [], piv: {}, flags: [], cur: 'estepa', weather: 'niebla', fase: 'muralla', inside: false, dmg: {} };
  var MP = SM.MAPA, PT = MP.pts;
  function det() { try { var d = +G.detail; return d >= 0 && d <= 2 ? d : 1; } catch (e) { return 1; } }
  function rng(s) { s = (s >>> 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function hsh(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
  function vn(x, y) { var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (hsh(xi, yi) * (1 - u) + hsh(xi + 1, yi) * u) * (1 - v) + (hsh(xi, yi + 1) * (1 - u) + hsh(xi + 1, yi + 1) * u) * v; }
  function fbm(x, y) { return vn(x, y) * 0.5 + vn(x * 2.1, y * 2.1) * 0.25 + vn(x * 4.3, y * 4.3) * 0.125 + vn(x * 8.7, y * 8.7) * 0.0625; }

  /* ---- puntos (los de sm_datos + extras propios) ---- */
  var k; for (k in PT) W.pts[k] = PT[k].slice();
  W.pts.nudo_tuneles = [0, -25]; W.pts.estacion_canon = [-290, 128, 56]; W.pts.plateau_canon = [-300, 120, 56]; W.pts.deposito_ferro = [-60, 185];
  W.pts.vestibulo = [-250, 40]; W.pts.generador = [-318, 44]; W.pts.galeria_cristal = [-358, 120]; W.pts.paso_fuerte = [-450, 260];

  /* ======================================================= máscara y relieve */
  var CELL = 20, NC = 80, OX = -800, OZ = -800;
  var RECTS = [[-380, -700, 440, 340], [440, -260, 740, 340], [440, -700, 560, -260], [-380, 340, 160, 640], [-800, 240, -380, 280], [-400, 20, -380, 200]];
  var walk = [], dist = [], rimTipo = {};
  function inRects(x, z) { for (var i = 0; i < RECTS.length; i++) { var r = RECTS[i]; if (x >= r[0] && x < r[2] && z >= r[1] && z < r[3]) return true; } return false; }
  (function () {
    var i, j; for (i = 0; i < NC; i++) { walk[i] = []; dist[i] = []; for (j = 0; j < NC; j++) { walk[i][j] = inRects(OX + (i + 0.5) * CELL, OZ + (j + 0.5) * CELL); dist[i][j] = walk[i][j] ? 0 : 9999; } }
    for (var pass = 0; pass < 2; pass++) for (i = 0; i < NC; i++) for (j = 0; j < NC; j++) { var a = pass ? NC - 1 - i : i, b = pass ? NC - 1 - j : j;
      for (var di = -1; di <= 1; di++) for (var dj = -1; dj <= 1; dj++) { var ii = a + di, jj = b + dj; if (ii < 0 || jj < 0 || ii >= NC || jj >= NC) continue; var c = dist[ii][jj] + (di && dj ? 28.3 : 20); if (c < dist[a][b]) dist[a][b] = c; } }
  })();
  function distAt(x, z) { var fx = (x - OX) / CELL - 0.5, fz = (z - OZ) / CELL - 0.5, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    function d(a, b) { a = max(0, min(NC - 1, a)); b = max(0, min(NC - 1, b)); return dist[a][b]; }
    return (d(i, j) * (1 - u) + d(i + 1, j) * u) * (1 - v) + (d(i, j + 1) * (1 - u) + d(i + 1, j + 1) * u) * v; }
  function esMar(x, z) { return x >= 436 || z >= 636 || (z >= 336 && x > 156); }
  function tipoRim(x, z) { return x < -372 ? 'cord' : z < -690 ? 'norte' : 'mar'; }
  /* altura del terreno visual: 0 en lo jugable (y -0.35 en el lecho del mar), bloques de roca en el borde, montañas más allá */
  function HT(x, z) {
    var d = distAt(x, z); if (d < 1) return esMar(x, z) ? -0.35 : 0;
    var t = tipoRim(x, z), n = fbm(x * 0.004, z * 0.004);
    if (t === 'cord') return d <= 40 ? 41 : min(340, 41 + (d - 40) * (0.5 + 0.5 * n) + n * 40);
    if (t === 'norte') return d <= 40 ? 19 : 19 + (d - 40) * 0.2 + n * 14;
    return -0.35 + (d > 120 ? 0 : 0);
  }

  /* ======================================================= materiales propios */
  var M = null;
  function mats() {
    if (M) return M; var Mk = FK.mats(); M = {};
    var cvs = document.createElement('canvas'); cvs.width = 256; cvs.height = 128; var x = cvs.getContext('2d'), r = rng(5), i;
    x.fillStyle = '#6a665e'; x.fillRect(0, 0, 256, 128); for (i = 0; i < 60; i++) { x.fillStyle = 'rgba(0,0,0,' + (0.05 + r() * 0.1) + ')'; x.fillRect(r() * 256, r() * 128, 10 + r() * 30, 2 + r() * 6); }
    x.strokeStyle = '#2a2824'; x.lineWidth = 3; x.lineCap = 'round';
    x.beginPath(); x.arc(52, 30, 8, 0, 7); x.moveTo(52, 38); x.lineTo(52, 78); x.moveTo(52, 50); x.lineTo(32, 70); x.moveTo(52, 50); x.lineTo(74, 62); x.moveTo(52, 78); x.lineTo(40, 112); x.moveTo(52, 78); x.lineTo(66, 112); x.stroke();      /* humano */
    x.beginPath(); x.moveTo(150, 100); x.bezierCurveTo(160, 60, 190, 90, 200, 50); x.bezierCurveTo(206, 30, 226, 40, 236, 24); x.moveTo(200, 50); x.lineTo(186, 28); x.moveTo(190, 80); x.lineTo(176, 108); x.stroke();                      /* dragón */
    x.fillStyle = '#9ad8ff'; x.beginPath(); x.moveTo(108, 46); x.lineTo(118, 30); x.lineTo(128, 46); x.lineTo(118, 78); x.fill();                                                                                         /* cristal */
    x.strokeStyle = '#2a2824'; x.lineWidth = 1.5; for (i = 0; i < 14; i++) { x.strokeRect(8 + i * 17, 6, 10, 10); x.beginPath(); x.moveTo(10 + i * 17, 11); x.lineTo(16 + i * 17, 11); x.stroke(); }
    var gt = new TH.CanvasTexture(cvs); gt.wrapS = gt.wrapT = TH.RepeatWrapping;
    Mk.glifos = new TH.MeshLambertMaterial({ map: gt, vertexColors: true });
    M.terr = new TH.MeshLambertMaterial({ vertexColors: true, map: FK.tex.snow() });
    var wv = document.createElement('canvas'); wv.width = wv.height = 128; var wx = wv.getContext('2d'); wx.fillStyle = '#26404e'; wx.fillRect(0, 0, 128, 128);
    for (i = 0; i < 90; i++) { wx.strokeStyle = 'rgba(190,220,235,' + (0.05 + r() * 0.12) + ')'; wx.lineWidth = 1 + r() * 2; wx.beginPath(); var yy = r() * 128, xx = r() * 128; wx.moveTo(xx, yy); wx.quadraticCurveTo(xx + 14, yy - 5, xx + 28, yy); wx.stroke(); }
    var wt = new TH.CanvasTexture(wv); wt.wrapS = wt.wrapT = TH.RepeatWrapping; wt.repeat.set(120, 120); W.waveTex = wt;
    M.sea = new TH.MeshLambertMaterial({ map: wt, color: 0xb8d0e0, transparent: true, opacity: 0.86, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 });
    return M;
  }

  /* ======================================================= terreno + bloques del borde */
  function buildTerrain(sec) {
    var d = det(), S = d === 2 ? 10 : 20, n = 1600 / S + 1, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), nor = new Float32Array(n * n * 3), i, j, c = new TH.Color();
    var H = new Float32Array(n * n);
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) H[j * n + i] = HT(-800 + i * S, -800 + j * S);
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      var x = -800 + i * S, z = -800 + j * S, h = H[j * n + i], o = j * n + i, hx = H[j * n + min(n - 1, i + 1)] - H[j * n + max(0, i - 1)], hz = H[min(n - 1, j + 1) * n + i] - H[max(0, j - 1) * n + i], sl = Math.hypot(hx, hz) / (2 * S);
      pos[o * 3] = x; pos[o * 3 + 1] = h; pos[o * 3 + 2] = z; uv[o * 2] = x / 10; uv[o * 2 + 1] = z / 10;
      var nm = fbm(x * 0.02, z * 0.02), sn;
      if (h > 20) { sn = sl > 0.7 ? 0.1 : sl > 0.4 ? 0.45 : 0.95; c.setHex(0x55534f).lerp(new TH.Color(0xeef3f8), sn * (0.7 + 0.4 * nm)); }
      else if (h < -0.2) c.setHex(esMar(x, z) && x < 440 ? 0x6a6a62 : 0x1d3040).lerp(new TH.Color(0x3a5668), nm * 0.4);
      else { var sal = Math.hypot(x - 260, z + 620) < 100; if (sal) c.setHex(0xdde6ee).lerp(new TH.Color(0xc4d2de), nm); else { c.setHex(0x8a8460).lerp(new TH.Color(0xe6ebf0), min(1, 0.45 + nm * 0.9)); if (x > 380 && x < 440) c.lerp(new TH.Color(0x7a786e), 0.7); } }
      col[o * 3] = c.r; col[o * 3 + 1] = c.g; col[o * 3 + 2] = c.b; nor[o * 3 + 1] = 1;
    }
    var idx = new Uint32Array((n - 1) * (n - 1) * 6), q = 0; for (j = 0; j < n - 1; j++) for (i = 0; i < n - 1; i++) { var a = j * n + i; idx[q++] = a; idx[q++] = a + n; idx[q++] = a + 1; idx[q++] = a + 1; idx[q++] = a + n; idx[q++] = a + n + 1; }
    var g = new TH.BufferGeometry(); g.setAttribute('position', new TH.BufferAttribute(pos, 3)); g.setAttribute('color', new TH.BufferAttribute(col, 3)); g.setAttribute('uv', new TH.BufferAttribute(uv, 2)); g.setIndex(new TH.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
    var m = new TH.Mesh(g, mats().terr); m.matrixAutoUpdate = false; sec.g.add(m); sec.tris += idx.length / 3; sec.draws++;
    var sea = new TH.Mesh(new TH.PlaneGeometry(3200, 3200), mats().sea); sea.rotation.x = -PI / 2; sea.position.y = -0.03; sec.g.add(sea); sec.draws++; sec.tris += 2; W.sea = sea;
  }
  /* bloques de roca de la franja de 40 m alrededor de lo jugable: la colisión ES el bloque */
  function buildRim(B) {
    var i, j, rims = {}, cr = rng(77);
    for (i = 0; i < NC; i++) for (j = 0; j < NC; j++) if (!walk[i][j] && dist[i][j] <= 40) rims[i + ',' + j] = true;
    var done = {};
    for (j = 0; j < NC; j++) for (i = 0; i < NC; i++) {
      var key = i + ',' + j; if (!rims[key] || done[key]) continue; var cx = OX + (i + 0.5) * CELL, cz = OZ + (j + 0.5) * CELL, t = tipoRim(cx, cz);
      if (t === 'mar') { var h = 5 + hsh(i, j) * 12 + (dist[i][j] > 20 ? 3 : 0); done[key] = 1; B.box('rock', cx, h / 2 - 0.3, cz, CELL - 1.5 + hsh(j, i) * 3, h + 0.6, CELL - 1.5 + hsh(i + 5, j) * 3, 0x585a5c, { tile: 6, pared: true, jit: 0.2 }); B.nieve(cx, h - 0.3, cz, CELL - 4, CELL - 4, { h: 0.3 }); continue; }
      var top = t === 'cord' ? 40 : 18, w = 1, hh = 1;
      while (rims[(i + w) + ',' + j] && !done[(i + w) + ',' + j] && tipoRim(OX + (i + w + 0.5) * CELL, cz) === t) w++;
      var ok = true; while (ok) { for (var a = 0; a < w; a++) { var k2 = (i + a) + ',' + (j + hh); if (!rims[k2] || done[k2] || tipoRim(OX + (i + a + 0.5) * CELL, OZ + (j + hh + 0.5) * CELL) !== t) { ok = false; break; } } if (ok) hh++; }
      for (var b = 0; b < hh; b++) for (a = 0; a < w; a++) done[(i + a) + ',' + (j + b)] = 1;
      var x0 = OX + i * CELL, z0 = OZ + j * CELL, bw = w * CELL, bd = hh * CELL;
      B.box('rock', x0 + bw / 2, top / 2 - 0.5, z0 + bd / 2, bw, top + 1, bd, t === 'cord' ? 0x66656a : 0x6a6860, { tile: 8, pared: true, jit: 0.1, ao: 0.3 }); B.nieve(x0 + bw / 2, top - 0.5, z0 + bd / 2, bw - 3, bd - 3, { h: 0.6 });
    }
  }

  /* ======================================================= sectores: contenido */
  var SEC = null;
  function okp(x, z) { return !SEC || !SEC.f || SEC.f(x, z); }
  var D$ = function (B, n, o) { if (!okp(o.x || 0, o.z || 0)) return; return FK.dibujar(n, B, o); };
  /* tramos largos en cortes de 60 m (cada corte pertenece al sector donde cae su inicio); esc: posiciones absolutas de escaleras */
  function tramo(B, n, x0, z0, L, o, eje, esc) { for (var a = 0; a < L; a += 60) { var l = min(60, L - a), oo = {}, kk; for (kk in o) oo[kk] = o[kk]; oo.L = l; oo.x = eje === 'z' ? x0 : x0 + a; oo.z = eje === 'z' ? z0 + a : z0;
      /* esc: posiciones ABSOLUTAS (x o z del mundo); antes se restaba solo el offset del tramo y las negativas se descartaban */ if (esc) oo.escaleras = esc.map(function (e) { return e - (eje === 'z' ? z0 : x0) - a; }).filter(function (e) { return e > 2 && e < l - 2; }); D$(B, n, oo); } }
  function torre(B, id, v, ry, extra) { var p = PT[id]; var o = { x: p[0], z: p[1], ry: ry || 0, variante: v, nombre: id.replace('torre_', '').replace('mando_', '') }; if (extra) for (var k in extra) o[k] = extra[k]; return D$(B, 'torre', o); }
  function fuerte(B, p, ry, lado, id, extra) {
    if (!okp(p[0], p[1])) return;
    B.push(p[0], 0, p[1], ry || 0);
    var E = FK.edificio(B, { w: 30, d: 20, th: 1.4, niveles: [4.4], vent: 'aspilleras', puertas: [{ lado: lado, a: 0, w: 4.4, h: 3.4, nivel: 0 }].concat(extra || []), col: 0x7a7872, parapeto: 1.2 });
    var R = E.roof; for (var i = -1; i <= 1; i += 2) FK.cupulaP(B, { r: 3.0, y0: R, nombre: id + '_c' + (i < 0 ? 1 : 2), canones: i < 0 ? 2 : 1, calibre: 0.1, largo: 4.2, col: 0x6a7076 });
    D$(B, 'periscopio', { x: 0, y: R, z: 3, h: 1.6 }); D$(B, 'bandera', { x: -13, y: R, z: 8, h: 6, tipo: 'arg', w: 2.6 });
    B.pop(); return E;
  }
  function galeria(B, x, z, th, L, o) { o = o || {}; o.L = L; D$(B, 'tunel', { x: x, z: z, ry: th, L: L, w: o.w || 5.4, gaps: o.gaps, riel: o.riel, h: o.h || 4.2 }); }
  function wireField(B, x, z, L, rows, ry) { for (var i = 0; i < rows; i++) D$(B, 'alambrada', { x: x, z: z + i * 3.5, L: L, ry: ry || 0, filas: 2 }); }

  /* ---------------- relleno R3: material de guerra con primitivas del kit y flora del recurso FLORA (por sector) ---------------- */
  function cajones(B, x, z, ry, n) {   /* cajones de munición apilados (tres por fila, en pisos) */
    B.push(x, 0, z, ry || 0); n = n || 6;
    for (var i = 0; i < n; i++) { var c = i % 3, f = (i / 3) | 0, cx = (c - 1) * 0.95, y = 0.23 + f * 0.47; B.box('wood', cx, y, 0, 0.9, 0.45, 0.55, i % 4 === 1 ? 0x4e5236 : 0x5a4a2a, { c: 0, tile: 1 }); if (B.D > 0) B.box('steel', cx, y, 0.28, 0.92, 0.05, 0.02, 0x2a2a28, { c: 0 }); }
    B.cb(0, 0, 3.0, 0.7, 0.47 * Math.ceil(n / 3) + 0.02, 0, {}); B.pop();
  }
  function carpa(B, x, z, ry, col) {   /* carpa de campaña de dos aguas */
    B.push(x, 0, z, ry || 0); col = col || 0x5e604a;
    B.box('wood', 0, 0.06, 0, 3.4, 0.04, 4.2, 0x4a3a28, { c: 0 });
    for (var k = -1; k <= 1; k += 2) B.box('wood', k * 0.85, 1.0, 0, 0.06, 2.2, 4.4, col, { c: 0, rz: k * 0.66 });
    B.cyl('wood', 0, 1.0, 2.15, 0.04, 2.0, 0x3a2a1a, { c: 0, seg: 5 }); B.cyl('wood', 0, 1.0, -2.15, 0.04, 2.0, 0x3a2a1a, { c: 0, seg: 5 });
    B.cb(0, 0, 3.2, 4.4, 1.9, 0, { pared: true }); B.pop();
  }
  function carro(B, x, z, ry) {   /* carro de abastecimiento de dos ruedas con varas */
    B.push(x, 0, z, ry || 0);
    B.box('wood', 0, 0.95, 0, 1.5, 0.12, 2.4, 0x5a4026, { c: 0 }); for (var k = -1; k <= 1; k += 2) { B.box('wood', k * 0.72, 1.2, 0, 0.06, 0.4, 2.4, 0x4a3420, { c: 0 }); B.cyl('wood', k * 0.85, 0.62, 0.1, 0.62, 0.1, 0x3a2a1a, { c: 0, rz: PI / 2, seg: 12 }); B.box('wood', k * 0.42, 0.85, 2.3, 0.07, 0.07, 2.4, 0x4a3420, { c: 0 }); }
    cajones(B, 0, -0.4, 0, 3); B.box('wood', 0, 1.25, 0.7, 1.3, 0.5, 0.7, 0x6a6a52, { c: 0 });
    B.cb(0, 0, 1.8, 2.6, 1.6, 0, {}); B.pop();
  }
  function barriles(B, x, z, n) { for (var i = 0; i < (n || 3); i++) { var a = i * 2.1, bx = x + Math.cos(a) * 0.7, bz = z + Math.sin(a) * 0.7; B.cyl('steel', bx, 0.45, bz, 0.3, 0.9, i % 2 ? 0x3a4a3a : 0x5a4a30, { c: 0, seg: 10 }); } B.cb(x, z, 2.0, 2.0, 0.95, 0, {}); }
  /* flora: matas, arbustos y árboles del catálogo de Aethrion acordes a una estepa fría junto al mar */
  function flora(spec) {
    if (!window.FLORA || !FLORA.bosque || !SEC || !SEC.g) return 0;
    var b = FLORA.bosque({ parcela: 120, D: Math.min(1, (function () { try { return +G.detail; } catch (e) { return 1; } })()) }), r = rng(spec.seed || 7), i, n = 0;
    spec.items.forEach(function (it) {
      for (i = 0; i < it.n; i++) { var x = it.x0 + r() * (it.x1 - it.x0), z = it.z0 + r() * (it.z1 - it.z0); if (!okp(x, z) || (spec.skip && spec.skip(x, z))) continue;
        var id = it.ids[(r() * it.ids.length) | 0], y = 0; try { y = W.groundY(x, z) || 0; } catch (e) { }
        b.add(id, x, y, z, (it.s || 1) * (0.75 + r() * 0.5), r() * 6.28, 0.85 + r() * 0.25); n++;
        if (FLORA.SP[id] && FLORA.SP[id].tipo === 'arbol') SEC.col.push(cbTree(x, z, y)); }
    });
    try { b.build(SEC.g); } catch (e) { } return n;
  }
  function cbTree(x, z, y) { return { x: x, z: z, hw: 0.35, hd: 0.35, h: y + 5, y0: y, tag: 'arbol' }; }
  var BUILD = {};
  /* --- muralla: Gran Muralla, torres miguel y bárbara, puerta norte con portón, foso --- */
  BUILD.muralla = function (B) {
    var BQ = { banqueta: true };   /* banqueta de tiro de 0,4 m al pie del parapeto */
    tramo(B, 'muro', -384, -260, 248 + 11.5, BQ, 'x', [-360, -250, -190]); tramo(B, 'muro', -124.5, -260, 113.5, BQ, 'x', [-60]); tramo(B, 'muro', 11, -260, 352.5, BQ, 'x', [60, 250, 330]); tramo(B, 'muro', 374.5, -260, 8.5, { baranda: false, banqueta: true }, 'x');
    /* esquina noreste: el tramo norte llega hasta la cara exterior de la costera (x 383) y la costera arranca en z -257,
       así sus barandas no cortan el paso entre la torre y el adarve costero; parapeto en la cara este y baranda al patio */
    if (okp(380, -260)) { B.pared(382.7, -263, 382.7, -257, 9, 10.3, 0.6, 'conc', 0x8e8c86, [], { c: 1 }); B.baranda(374.5, -257.15, 377.15, -257.15, 9, 1.1, undefined, { c: 1 }); }
    /* San Miguel en el ángulo noreste (muralla norte + muralla costera): domina la estepa y la playa de Zarmentis.
       Un piso más que la muralla (azotea 12,6 m) para tirar por encima del parapeto costero. */
    /* puertas: planta baja al patio (+z) y, al nivel del adarve (piso 2 = 9,2 m), una al adarve norte (-x) y otra al tramo que
       empalma con la muralla costera (+x); el eje del muro (z -260) cae a +2 m del centro de la torre (z -262) */
    torre(B, 'torre_miguel', 'mg', 0, { niveles: [4.8, 4.4, 3.4], mgs: false, puertas: [{ lado: '+z', a: 0, w: 2.4, h: 3.1, nivel: 0 }, { lado: '-x', a: 2, w: 2.2, h: 2.6, nivel: 2 }, { lado: '+x', a: 2, w: 2.2, h: 2.6, nivel: 2 }] }); torre(B, 'torre_barbara', 'art', 0, { nombre: 'barbara' });
    D$(B, 'portal', { x: 0, y: 0, z: -260, ry: PI, w: 8, h: 6.5, texto: 'SARMIENTO' });
    tramo(B, 'foso', -250, -282, 235, {}, 'x'); tramo(B, 'foso', 15, -282, 235, {}, 'x');
    D$(B, 'postesCadena', { x: -10, z: -275, L: 8, h: 2.6 }); D$(B, 'postesCadena', { x: 2, z: -275, L: 8, h: 2.6 });
    /* sin nidos de sacos ni trincheras detrás de la muralla (no tenían tiro por encima de 9 m de hormigón): las ametralladoras
       y antiaéreos van sobre el adarve (sm_asedio.js); detrás quedan las banderas */
    for (var x = -330; x < 340; x += 130) D$(B, 'bandera', { x: x + 40, z: -250, h: 9, tipo: 'arg', w: 3.2 });
    D$(B, 'bandera', { x: -20, z: -266, h: 12, tipo: 'arg', w: 4 });
  };
  /* --- estepa: trinchera norte, posiciones avanzadas, alambradas, anticarro, salinas --- */
  BUILD.estepa = function (B) {
    tramo(B, 'trinchera', -110, -330, 220, {}, 'x');
    for (var r = 0; r < 3; r++) tramo(B, 'alambrada', -140, -352 - r * 12, 280, { filas: 1 }, 'x');
    D$(B, 'anticarro', { x: -40, z: -312, n: 8 }); D$(B, 'anticarro', { x: 60, z: -312, n: 8 }); D$(B, 'frisa', { x: -120, z: -340, n: 6 }); D$(B, 'frisa', { x: 80, z: -340, n: 6 });
    var pa = PT.posiciones_avanzadas, outs = [[pa[0], pa[1]], [60, -440], [-210, -405], [190, -425], [-30, -480], [330, -400]];
    outs.forEach(function (p, i) { D$(B, 'casamata', { x: p[0], z: p[1], ry: PI, nido: i % 2 === 0, cupula: i === 0 ? 'avanz' : false }); D$(B, 'trinchera', { x: p[0] - 22, z: p[1] + 10, L: 44 }); wireField(B, p[0] - 25, p[1] - 14, 50, 2); D$(B, 'sacos', { x: p[0] + 12, z: p[1] + 4, L: 5, nido: true }); });
    D$(B, 'bandera', { x: pa[0] + 6, z: pa[1] + 6, h: 7, tipo: 'arg', w: 2.6 });
    D$(B, 'frisa', { x: 220, z: -380, n: 5 }); D$(B, 'anticarro', { x: 250, z: -350, n: 6 }); wireField(B, 200, -370, 130, 1);
    var cr = rng(31); for (var i = 0; i < 24; i++) { var x = -300 + cr() * 800, z = -650 + cr() * 280; if (okp(x, z)) B.box('rock', x, 0.5, z, 1.6 + cr() * 2, 1.0 + cr(), 1.6 + cr() * 2, 0x5a5a58, { tile: 3, ry: cr() * 3, jit: 0.2 }); }
    /* relleno R3: depósitos de las posiciones avanzadas y flora de estepa (hierba de octubre, brezo, cardo, árboles calcinados por la artillería) */
    outs.forEach(function (p, i) { if (!okp(p[0], p[1])) return; cajones(B, p[0] - 8, p[1] + 16, 0.1 * i, 6); if (i % 2) barriles(B, p[0] + 20, p[1] + 14, 3); });
    flora({ seed: 51, skip: function (x, z) { return Math.abs(z + 330) < 4 || (z > -380 && z < -345); }, items: [
      { ids: ['hierba', 'hierba', 'brezo', 'cardo'], n: 170, x0: -380, x1: 360, z0: -700, z1: -300 },
      { ids: ['calcinado', 'tocon', 'tocon'], n: 26, x0: -360, x1: 340, z0: -700, z1: -390, s: 1.1 },
      { ids: ['retama', 'espino'], n: 24, x0: -380, x1: 360, z0: -700, z1: -400 } ] });
  };
  /* --- fuertes de acero + túneles + torres santiago y jorge --- */
  BUILD.fuertes = function (B) {
    fuerte(B, PT.fuerte_n, 0, '+z', 'fn', [{ lado: '-z', a: 0, w: 3.2, h: 3.0, nivel: 0 }, { lado: '-x', a: 0, w: 3.0, h: 3.0, nivel: 0 }, { lado: '+x', a: 0, w: 3.0, h: 3.0, nivel: 0 }]);   /* fuerte norte: se entra por los cuatro lados */ fuerte(B, PT.fuerte_e, 0, '-x', 'fe'); fuerte(B, PT.fuerte_o, 0, '+x', 'fo');
    B.push(0, 0, -25, 0); FK.edificio(B, { w: 18, d: 16, th: 1.2, niveles: [4.6], vent: 'ninguna', puertas: [{ lado: '-z', a: 0, w: 4.4, h: 3.4 }, { lado: '+x', a: 5, w: 4.4, h: 3.4 }], col: 0x74726c }); B.pop();
    galeria(B, 0, -129.5, -PI / 2, 96, { gaps: { r: [[66, 72]] } }); galeria(B, 154.5, -20, PI, 145.5, {}); galeria(B, -154.5, -60, 0, 150.8, {});
    torre(B, 'torre_santiago', 'obs', 0, { nombre: 'santiago' }); torre(B, 'torre_jorge', 'aa', 0, { nombre: 'jorge' });
    D$(B, 'sacos', { x: 215, z: -112, L: 6, nido: true }); D$(B, 'trinchera', { x: 190, z: -150, L: 60 }); wireField(B, 190, -165, 70, 2);
    D$(B, 'trinchera', { x: -90, z: -185, L: 70 }); D$(B, 'bandera', { x: 10, z: -110, h: 9, tipo: 'arg', w: 3.4 });
    /* relleno R3: campamento de la guarnición entre los fuertes */
    carpa(B, -40, -186, 0); carpa(B, -28, -186, 0); carpa(B, 40, -189, 0); carpa(B, 52, -189, 0); carpa(B, 100, -60, PI / 2); carpa(B, 100, -48, PI / 2);
    cajones(B, -70, -150, 0.3, 9); cajones(B, 80, -120, 0, 6); cajones(B, 120, -60, 0.5, 6); carro(B, -30, -100, 0.7); carro(B, 60, -75, -0.6); barriles(B, -60, -120, 4); barriles(B, 140, -100, 3);
    flora({ seed: 71, skip: function (x, z) { return Math.abs(x) < 4 || Math.abs(z + 20) < 4 || Math.abs(z + 60) < 4; }, items: [
      { ids: ['hierba', 'hierba', 'brezo', 'cardo'], n: 110, x0: -255, x1: 295, z0: -198, z1: 38 },
      { ids: ['serbal', 'roble'], n: 7, x0: -240, x1: 280, z0: -60, z1: 35, s: 0.9 } ] });
  };
  /* --- valle sur: torres gabriel e inmaculada, ferrocarril subterráneo hasta San Rafael --- */
  BUILD.valle = function (B) {
    torre(B, 'torre_gabriel', 'senal', 0, { nombre: 'gabriel' }); torre(B, 'mando_inmaculada', 'mando', 0, { nombre: 'inmaculada' });
    galeria(B, -114, 163.4, 0, 54, { riel: false, gaps: {} });
    B.push(-60, 0, 185, 0); FK.edificio(B, { w: 22, d: 16, th: 1.2, niveles: [5.2], vent: 'aspilleras', puertas: [{ lado: '+x', a: 0, w: 4, h: 3.4 }, { lado: '-x', a: -8, w: 3, h: 3 }, { lado: '+z', a: 0, w: 6, h: 5 }], col: 0x7a7872 }); B.pop();
    galeria(B, -60, 193, PI / 2, 92, { w: 6, riel: true, h: 5, gaps: {} });
    D$(B, 'trinchera', { x: -30, z: 60, L: 80 }); D$(B, 'sacos', { x: 40, z: 100, L: 6, nido: true }); D$(B, 'sacos', { x: 80, z: 140, L: 6, nido: true }); wireField(B, 20, 150, 60, 2);
    D$(B, 'bandera', { x: -100, z: 140, h: 9, tipo: 'cruz', w: 3 });
  };
  /* --- sur: torre San Rafael, corredor ferroviario, estación, relevo --- */
  BUILD.sur = function (B) {
    torre(B, 'torre_rafael', 'ferro', PI / 2, { nombre: 'rafael' });
    var a = [-60, 296], b = [-40, 510], L = Math.hypot(b[0] - a[0], b[1] - a[1]), th = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    B.push(a[0], 0, a[1], th);
    B.put('steel', FK.GEO.box(), L / 2, 0.025, 0, L, 0.05, 8, 0, 0, 0, 0x3a3e42, { tile: 3, ao: 0 });
    for (var s = -1; s <= 1; s += 2) { B.box('conc', L / 2, 1.6, s * 4.6, L, 3.2, 1.0, 0x7a7872, { tile: 4, pared: true }); B.nieve(L / 2, 3.2, s * 4.6, L, 0.9); for (var x = 0; x < L; x += 24) D$(B, 'sacos', { x: x + 12, z: s * 3.6, L: 4, cursos: 2, nido: false }); }
    B.box('steel', L / 2, 0.1, -0.72, L, 0.1, 0.09, 0x6a6a6e, { c: 0, ao: 0 }); B.box('steel', L / 2, 0.1, 0.72, L, 0.1, 0.09, 0x6a6a6e, { c: 0, ao: 0 });
    var sl = FK.GEO.box(); for (x = 0.5; x < L; x += 0.9) B.inst('wood', sl, x, 0.05, 0, 0.2, 0.08, 2.0, 0, 0, 0, 0x4a3828);
    B.pop();
    var e = PT.estacion_sur; B.push(e[0], 0, e[1], th + PI / 2 * 0);
    B.box('conc', 0, 0.55, 11, 40, 1.1 + 0.0, 4, 0x7a7872, { tile: 3, piso: true }); B.nieve(0, 1.1, 11, 40, 4);
    FK.edificio(B, { w: 26, d: 12, th: 1.0, niveles: [4.4], vent: 'ventanas', puertas: [{ lado: '-z', a: 0, w: 3, h: 3 }], col: 0x7e7c76, x: 0 }); 
    B.pop();
    D$(B, 'frisa', { x: -20, z: 440, n: 4 }); D$(B, 'anticarro', { x: -10, z: 470, n: 6 });
    var rc = PT.relevo_caballeria; D$(B, 'trinchera', { x: rc[0] - 20, z: rc[1], L: 40 }); D$(B, 'bandera', { x: rc[0], z: rc[1], h: 8, tipo: 'arg', w: 3 }); D$(B, 'sacos', { x: rc[0] + 20, z: rc[1] + 10, L: 6, nido: true });
    wireField(B, -200, 380, 100, 2);
    /* relleno R3 del patio detrás de la muralla: depósito de la puerta norte, carpas, carros y cajones de munición al pie de los tramos */
    cajones(B, -18, -238, 0, 9); cajones(B, 16, -240, 0.2, 9); carro(B, -26, -229, 0.4); carro(B, 24, -226, -0.3); barriles(B, -8, -230, 4);
    D$(B, 'sacos', { x: -36, z: -245, L: 6 }); D$(B, 'sacos', { x: 30, z: -245, L: 6 });
    carpa(B, -44, -220, 0); carpa(B, -56, -220, 0); carpa(B, 44, -221, 0);
    cajones(B, -200, -248, 0, 6); cajones(B, -300, -246, 0, 6); carpa(B, -250, -222, 0); carpa(B, -150, -224, 0.1); carro(B, -100, -232, 1.2); barriles(B, -320, -232, 3);
    cajones(B, 100, -246, 0, 6); cajones(B, 205, -246, 0, 6); carpa(B, 250, -224, 0); carpa(B, 118, -222, 0); carro(B, 290, -232, 1.1); cajones(B, 318, -247, 0, 6);
    flora({ seed: 61, skip: function (x, z) { return z < -249 || Math.abs(x) < 70 && z < -215; }, items: [{ ids: ['hierba', 'hierba', 'brezo'], n: 70, x0: -380, x1: 370, z0: -248, z1: -195 }] });
  };
  /* --- costa: muro marítimo, playa, Puerto Valdés y botes de desembarco --- */
  BUILD.costa = function (B) {
    /* muro marítimo partido por el portón costero (mismo portal que la puerta norte, de cara a la playa) */
    tramo(B, 'muro', 380, -257, 167.5, { ry: -PI / 2, banqueta: true }, 'z', [-190]); tramo(B, 'muro', 380, -70.5, 290.5, { ry: -PI / 2, banqueta: true }, 'z', [-40, 130]);
    D$(B, 'portal', { x: 380, y: 0, z: -80, ry: PI / 2, w: 8, h: 6.5, texto: 'PUERTA DEL MAR', pivote: 'mar', tag: 'porton_mar' });
    if (okp(368, -100)) { cajones(B, 368, -100, PI / 2, 6); carro(B, 366, -62, 0.2); barriles(B, 370, -110, 3); }
    flora({ seed: 81, items: [{ ids: ['junco', 'junco', 'hierba'], n: 60, x0: 384, x1: 400, z0: -250, z1: 220 }] });
    for (var z = -200; z < 200; z += 70) { D$(B, 'anticarro', { x: 396, z: z, n: 5, ry: PI / 2 }); wireField(B, 410, z + 20, 40, 2, PI / 2); }
    B.push(380, 0, 0, 0); B.pop();
    var pv = PT.puerto_valdes, i;
    if (okp(436, pv[1])) { B.stairs(436, pv[1], 4, 3 * 0.9, 0, 1.2, 'x', 1, 'wood', 0x6a5238, {});
    B.box('wood', 436 + 3 + 45, 1.2 - 0.15, pv[1], 90, 0.3, 6, 0x6a5238, { tile: 2, piso: true }); for (i = 0; i < 23; i++) { B.cyl('wood', 440 + i * 4, 0.4, pv[1] - 2.6, 0.22, 1.0, 0x4a3828, { seg: 6 }); B.cyl('wood', 440 + i * 4, 0.4, pv[1] + 2.6, 0.22, 1.0, 0x4a3828, { seg: 6 }); }
    B.baranda(439, pv[1] - 3, 526, pv[1] - 3, 1.2, 1.0, 0x6a5238); B.baranda(439, pv[1] + 3, 526, pv[1] + 3, 1.2, 1.0, 0x6a5238); }
    if (okp(410, pv[1])) { B.push(410, 0, pv[1] - 25, PI / 2); FK.edificio(B, { w: 14, d: 9, niveles: [3.8], vent: 'ventanas', col: 0x75736d, puertas: [{ lado: '+z', a: 0, w: 2.4, h: 3 }] }); B.pop();
    B.push(410, 0, pv[1] + 30, PI / 2); FK.edificio(B, { w: 12, d: 9, niveles: [3.8], vent: 'ventanas', col: 0x75736d }); B.pop(); }
    D$(B, 'bandera', { x: 520, z: pv[1] - 2, y: 1.2, h: 8, tipo: 'arg', w: 3 });
    var br = rng(9); for (i = 0; i < 7; i++) { var bx = 470 + br() * 90, bz = -60 + i * 28 + br() * 10, a = br() * 0.5 - 0.25; if (!okp(bx, bz)) continue;
      B.tbox('wood', bx, 0.9, bz, 3.0, 9, 2.2, 7, 1.8, 0x4a3a2c, { tile: 2, ry: a, pared: true }); B.box('steel', bx, 0.15, bz, 2.2, 0.2, 5, 0x3a3e42, { c: 0, ry: a }); }
  };
  /* --- cordillera: Paso de Valdés --- */
  BUILD.cordillera = function (B) {
    var p = PT.paso_valdes; D$(B, 'casamata', { x: -430, z: 228, ry: PI / 2 * 0, nido: true }); D$(B, 'casamata', { x: -430, z: 292, ry: PI, nido: true });
    wireField(B, -470, 255, 40, 1, PI / 2); D$(B, 'trinchera', { x: -520, z: 250, L: 60 }); D$(B, 'anticarro', { x: -500, z: 262, n: 4 }); D$(B, 'bandera', { x: -410, z: 260, h: 9, tipo: 'arg', w: 3.2 });
    var cr = rng(15); for (var i = 0; i < 14; i++) B.box('rock', -540 - cr() * 200, 0.7, 246 + cr() * 28, 1.8 + cr() * 2, 1.4, 1.8 + cr() * 2, 0x5c5c5e, { tile: 3, ry: cr() * 3, jit: 0.2 });
  };

  /* --- Reino Subterráneo: macizo de hormigón por celdas de 2 m; galerías, salas, pozo con escalera y ascensor, cañón San Martín --- */
  var HX0 = -400, HZ0 = 20, HX1 = -228, HZ1 = 200, HC = 2;
  var OPEN = [   /* [x0,z0,x1,z1,techo,nombre] las galerías y salas (piso y=0). techo 0 = pozo abierto hasta la plataforma */
    [-238, 28.5, -223, 51.5, 7.0, 'portal'], [-262, 30, -238, 50, 5.2, 'vestibulo'], [-268, 58, -236, 86, 4.6, 'bunker'], [-254, 50, -250, 58, 4.2, 'g_bunker'],
    [-300, 38, -262, 42, 4.2, 'g1'], [-336, 24, -300, 64, 8.0, 'generadores'], [-254, 86, -250, 114, 4.2, 'g2'], [-278, 110, -252, 114, 4.2, 'g2b'],
    [-298, 102, -282, 118, 0, 'pozo'], [-318, 104, -298, 108, 4.2, 'l2'], [-318, 96, -312, 108, 4.2, 'l1'], [-352, 84, -312, 96, 6.0, 'galeria_antigua'],
    [-356, 84, -350, 152, 4.2, 'c3'], [-364, 146, -350, 154, 4.2, 'c4'], [-396, 134, -364, 166, 9.0, 'cristal']
  ];
  var ROOMS = OPEN.map(function (o) { return { x0: o[0], z0: o[1], x1: o[2], z1: o[3], ceil: o[4], n: o[5] }; });
  W.interiores = ROOMS;
  function topH(x, z) { if (x > -346 && x < -262 && z > 72 && z < 168) return 56; if (x > -372 && x < -262 && z > 50 && z < 180) return 44; if (x > -388 && x < -246 && z > 36 && z < 184) return 30; return 14; }
  function openAt(x, z) { for (var i = 0; i < ROOMS.length; i++) { var r = ROOMS[i]; if (x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1) return r; } return null; }
  BUILD.reino = function (B, sec) {
    var nx = (HX1 - HX0) / HC, nz = (HZ1 - HZ0) / HC, i, j, vis = [], cls = [], c;
    for (i = 0; i < nx; i++) { cls[i] = []; for (j = 0; j < nz; j++) { var x = HX0 + (i + 0.5) * HC, z = HZ0 + (j + 0.5) * HC, r = openAt(x, z), t = topH(x, z); cls[i][j] = r ? 'O' + r.ceil + '|' + t : 'S' + t; } }
    for (i = 0; i < nx; i++) vis[i] = [];
    for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) {
      if (vis[i][j]) continue; c = cls[i][j]; var w = 1, h = 1, a, b2;
      while (i + w < nx && !vis[i + w][j] && cls[i + w][j] === c) w++;
      var ok = true; while (ok && j + h < nz) { for (a = 0; a < w; a++) if (vis[i + a][j + h] || cls[i + a][j + h] !== c) { ok = false; break; } if (ok) h++; }
      for (b2 = 0; b2 < h; b2++) for (a = 0; a < w; a++) vis[i + a][j + b2] = 1;
      var x0 = HX0 + i * HC, z0 = HZ0 + j * HC, bw = w * HC, bd = h * HC, cx = x0 + bw / 2, cz = z0 + bd / 2;
      if (c[0] === 'S') { var top = +c.slice(1); B.box('conc', cx, top / 2, cz, bw, top, bd, top === 56 ? 0x8a8882 : top === 44 ? 0x82807a : top === 30 ? 0x7e7c76 : 0x76746e, { tile: 6, pared: top !== 56, piso: top === 56, ao: 0.12 }); }
      else { var p = c.slice(1).split('|'), ce = +p[0], tp = +p[1]; if (ce > 0) B.box('conc', cx, (ce + tp) / 2, cz, bw, tp - ce, bd, 0x6e6c66, { tile: 5, pared: true, ao: 0.1 }); }
    }
    /* suelos y luces de cada sala */
    ROOMS.forEach(function (r) { var w = r.x1 - r.x0, d = r.z1 - r.z0; B.put('steel', FK.GEO.box(), (r.x0 + r.x1) / 2, 0.03, (r.z0 + r.z1) / 2, w, 0.06, d, 0, 0, 0, r.n === 'galeria_antigua' || r.n === 'cristal' ? 0x4a463e : 0x3a3e42, { tile: 3, ao: 0, jit: 0.04 });
      if (r.ceil > 0) for (var lx = r.x0 + 3; lx < r.x1 - 1; lx += 8) for (var lz = r.z0 + 3; lz < r.z1 - 1; lz += 12) B.put('luz', FK.GEO.box(), lx, r.ceil - 0.08, lz, 0.7, 0.08, 0.35, 0, 0, 0, r.n === 'cristal' ? 0x9ad8ff : 0xffd890, { ao: 0 }); });
    /* fachada este: portal, contrafuertes, bandas de acero, ventanas con luz */
    D$(B, 'portal', { x: -230, z: 40, ry: PI / 2, w: 8, h: 6.5, texto: 'REINO SUBTERRÁNEO' });
    for (var zz = 70; zz < 190; zz += 22) { B.wedge('conc', HX1 + 1.2, 3, zz, 2.2, 6, 2.4, 0x76746e, { ry: PI / 2 }); }
    [[14, -228, 20, 200], [30, -246, 36, 184], [44, -262, 50, 180], [56, -262, 72, 168]].forEach(function (f) { B.box('steel', f[1] + 0.2, f[0] - 0.4, (f[2] + f[3]) / 2, 0.5, 0.8, f[3] - f[2], 0x4a4e52, { c: 0 }); });
    for (zz = 56; zz < 180; zz += 14) { B.put('luz', FK.GEO.box(), -245.8, 24, zz, 0.06, 0.7, 3.4, 0, 0, 0, 0xffc870, { ao: 0 }); B.put('luz', FK.GEO.box(), -261.8, 38, zz + 4, 0.06, 0.7, 3.4, 0, 0, 0, 0xffc870, { ao: 0 }); }
    for (var q = 0; q < 6; q++) B.put('luz', FK.GEO.box(), -228.06, 7, 60 + q * 24, 0.06, 0.8, 4, 0, 0, 0, 0xffc870, { ao: 0 });
    B.nieve(-314, 14, 110, 150, 150, { h: 0.5 }); B.nieve(-314, 30, 110, 120, 120, { h: 0.5 }); B.nieve(-317, 44, 115, 100, 100, { h: 0.5 });
    /* vestíbulo y búnker «Sarmiento» */
    FK.dibujar('bandera', B, { x: -241, z: 33, h: 4.2, tipo: 'arg', w: 2, fry: 0 }); B.rotulo('BÚNKER SARMIENTO', -252, 3.6, 58.1, 5, 1.0, PI);
    B.box('wood', -252, 0.55, 72, 5.5, 1.1, 2.4, 0x6a4a2c, { tile: 1.5, piso: true }); B.box('steel', -262, 0.9, 64, 1.0, 1.8, 3, 0x3a3e42, { tile: 2 }); B.box('wood', -244, 0.4, 82, 1.2, 0.8, 1.2, 0x5a3a22, { tile: 1.5 }); B.box('wood', -258, 0.4, 82, 1.2, 0.8, 1.2, 0x5a3a22, { tile: 1.5, ry: 0.5 });
    B.box('wood', -252, 0.4, 42, 3, 0.8, 1.2, 0x5a3a22, { tile: 1.5 }); B.box('steel', -246, 0.5, 34, 1.4, 1.0, 1.0, 0x3a3e42, { tile: 1.5 });
    /* generador de Aether */
    var gx = -318, gz = 44; B.cyl('steel', gx, 0.4, gz, 4.2, 0.8, 0x3c4044, { seg: 14, piso: true }); B.cyl('aether', gx, 4.0, gz, 2.6, 6.5, 0x9ad8ff, { seg: 12, ao: 0, jit: 0, pared: true }); B.cyl('steel', gx, 7.5, gz, 3.0, 0.8, 0x3c4044, { seg: 14, c: 0 });
    for (i = 0; i < 4; i++) { var ga = i * PI / 2 + 0.4; B.tube('aether', [[gx + sin(ga) * 2.6, 6, gz + cos(ga) * 2.6], [gx + sin(ga) * 5.2, 7.6, gz + cos(ga) * 5.2], [gx + sin(ga) * 9, 7.6, gz + cos(ga) * 9], [gx + sin(ga) * 14, 3, gz + cos(ga) * 14]], 0.18, 0x9ad8ff, { rad: 5 }); }
    for (i = 0; i < 5; i++) B.box('steel', -332 + (i % 2) * 0, 0.9, 28 + i * 8, 1.4, 1.8, 2.4, 0x3a3e42, { tile: 2 }); B.box('wood', -304, 0.5, 58, 2, 1, 1.4, 0x5a3a22, { tile: 1.5 });
    /* galería antigua: columnas de piedra, paneles con inscripciones de humano y dragón */
    for (i = 0; i < 4; i++) { B.cyl('rock', -340 + i * 9, 3.0, 87, 0.7, 6, 0x7a766c, { seg: 8, tile: 3 }); B.cyl('rock', -340 + i * 9, 3.0, 93, 0.7, 6, 0x7a766c, { seg: 8, tile: 3 }); }
    for (i = 0; i < 5; i++) { B.put('glifos', FK.GEO.quad(), -344 + i * 7.5, 2.6, 84.05, 6, 2.6, 1, 0, 0, 0, 0xd0ccc0, { jit: 0, ao: 0 }); B.put('glifos', FK.GEO.quad(), -344 + i * 7.5, 2.6, 95.95, 6, 2.6, 1, 0, PI, 0, 0xd0ccc0, { jit: 0, ao: 0 }); }
    for (i = 0; i < 6; i++) B.put('glifos', FK.GEO.quad(), -355.95, 2.2, 90 + i * 9, 6, 2.6, 1, 0, PI / 2, 0, 0xd0ccc0, { jit: 0, ao: 0 });
    /* cámara del cristal */
    var cx = -380, cz = 150; B.cyl('rock', cx, 0.5, cz, 6, 1.0, 0x6a665e, { seg: 12, piso: true, tile: 3 });
    var cr = rng(3); for (i = 0; i < 9; i++) { var an = i / 9 * PI * 2, rr = i === 0 ? 0 : 2.2 + cr() * 1.4, hh = i === 0 ? 7 : 2.5 + cr() * 3; B.cone('aether', cx + sin(an) * rr, 1.0 + hh / 2, cz + cos(an) * rr, 0.9 + cr() * 0.5, hh, 0x9ad8ff, { seg: 5, rz: (cr() - 0.5) * 0.4, rx: (cr() - 0.5) * 0.4, ao: 0, jit: 0.2 }); }
    B.cb(cx, cz, 4, 4, 8, 1, { pared: true }); for (i = 0; i < 4; i++) B.put('glifos', FK.GEO.quad(), cx + 15.95, 3, cz - 12 + i * 8, 7, 3, 1, 0, -PI / 2, 0, 0xd0ccc0, { jit: 0, ao: 0 });
    /* pozo: escalera en espiral (2 vueltas, 56 m) y ascensor */
    var pcx = -290, pcz = 110, hf = 8, sw = 2.2, ln = 2 * hf - 2 * sw, k;
    for (k = 0; k < 8; k++) { var s = k % 4, h0 = 7 * k, h1 = 7 * (k + 1), mid = hf - sw / 2;
      if (s === 0) B.stairs(pcx, pcz - mid, sw, ln, h0, h1, 'x', 1, 'steel', 0x5a5e62, { hueco: true, base: h0 }); else if (s === 1) B.stairs(pcx + mid, pcz, sw, ln, h0, h1, 'z', 1, 'steel', 0x5a5e62, { hueco: true, base: h0 });
      else if (s === 2) B.stairs(pcx, pcz + mid, sw, ln, h0, h1, 'x', -1, 'steel', 0x5a5e62, { hueco: true, base: h0 }); else B.stairs(pcx - mid, pcz, sw, ln, h0, h1, 'z', -1, 'steel', 0x5a5e62, { hueco: true, base: h0 });
      var lx = [pcx - mid, pcx + mid, pcx + mid, pcx - mid][s === 0 ? 1 : s === 1 ? 2 : s === 2 ? 3 : 0], lz = [pcz - mid, pcz - mid, pcz + mid, pcz + mid][s === 0 ? 1 : s === 1 ? 2 : s === 2 ? 3 : 0];
      B.box('steel', lx, h1 - 0.2, lz, sw, 0.4, sw, 0x5a5e62, { piso: true, tile: 2 }); }
    B.box('steel', pcx - 4, 28, pcz - 4, 0.3, 56, 0.3, 0x3a3e42, { c: 0 }); B.box('steel', pcx + 4, 28, pcz + 4, 0.3, 56, 0.3, 0x3a3e42, { c: 0 });
    B.baranda(-282, 102, -282, 118, 56, 1.1); B.baranda(-298, 118, -282, 118, 56, 1.1); B.baranda(-295.8, 102, -282, 102, 56, 1.1); B.baranda(-298, 106.4, -298, 118, 56, 1.1);
    /* plataforma superior: cañón San Martín en su cúpula, baranda perimetral */
    D$(B, 'granTorre', { x: -300, y: 56, z: 120, base: false, nombre: 'martin' });
    B.baranda(-346, 72, -262, 72, 56, 1.1); B.baranda(-346, 168, -262, 168, 56, 1.1); B.baranda(-346, 72, -346, 168, 56, 1.1); B.baranda(-262, 72, -262, 168, 56, 1.1);
    B.box('steel', -290, 57.2, 128, 3.0, 2.4, 2.4, 0x4a4e52, { tile: 2, pared: true }); B.box('luz', -290, 58, 126.75, 2.2, 0.6, 0.05, 0x9ac0d0, { c: 0, ao: 0 });
    B.nieve(-300, 56, 144, 80, 40, { h: 0.2 });
    for (i = 0; i < 3; i++) { B.cyl('aether', -262 + i * 0, 59, 96 + i * 14, 0.7, 6, 0x9ad8ff, { seg: 8, ao: 0, jit: 0, pared: true }); }
    /* ascensor: plataforma móvil (colisión dinámica) y luz del cristal */
    var plat = new TH.Mesh(new TH.BoxGeometry(5, 0.4, 5), new TH.MeshLambertMaterial({ color: 0x5a5e62 })); plat.position.set(pcx, 0.2, pcz); sec.g.add(plat);
    var pc = { x: pcx, z: pcz, hw: 2.5, hd: 2.5, h: -0.05, y0: 0, tag: 'ascensor' }; sec.col.push(pc); pc.sm = 'reino'; W.ascensor = { y: 0, dest: 0, v: 5, auto: true, mesh: plat, col: pc, t: 0 };
    var lt = new TH.PointLight(0x9ad8ff, 1.0, 40, 2); lt.position.set(cx, 4, cz); sec.g.add(lt); W.luzCristal = lt;
  };

  /* ======================================================= sectores y vista */
  var SECT = [
    { id: 'lejos', lg: 'lejos', bb: [-800, 800, -800, 800], always: true }, { id: 'estepa_o', lg: 'estepa', B: 'estepa', bb: [-460, 62, -720, -335], f: function (x) { return x < 60; } },
    { id: 'estepa_e', lg: 'estepa', B: 'estepa', bb: [58, 600, -720, -335], f: function (x) { return x >= 60; } },
    { id: 'muralla_o', lg: 'muralla', B: 'muralla', bb: [-420, 2, -345, -190], f: function (x) { return x < 0; } }, { id: 'muralla_e', lg: 'muralla', B: 'muralla', bb: [-2, 400, -345, -190], f: function (x) { return x >= 0; } },
    { id: 'fuertes', lg: 'fuertes', bb: [-260, 300, -200, 40] }, { id: 'reino', lg: 'reino', bb: [-410, -215, 10, 215] }, { id: 'valle', lg: 'valle', bb: [-230, 200, 40, 320] },
    { id: 'costa_n', lg: 'costa', B: 'costa', bb: [360, 780, -280, -28], f: function (x, z) { return z < -30; } }, { id: 'costa_s', lg: 'costa', B: 'costa', bb: [360, 780, -32, 340], f: function (x, z) { return z >= -30; } },
    { id: 'sur', lg: 'sur', bb: [-420, 200, 300, 660] }, { id: 'cordillera', lg: 'cordillera', bb: [-800, -380, 200, 330] }
  ];
  function bdist(s, x, z) { var b = s.bb; return Math.hypot(max(b[0] - x, 0, x - b[1]), max(b[2] - z, 0, z - b[3])); }
  function buildSector(s) {
    var t0 = performance.now(); s.g = new TH.Group(); s.g.name = 'sm_' + s.id; s.g.visible = false; s.col = s.col || []; s.tris = 0; s.draws = 0; s.verts = 0; s.inst = 0;
    var B = new FK.Builder({ seed: s.id.charCodeAt(0) * 131 + s.id.length });
    SEC = s; if (s.id === 'lejos') { buildTerrain(s); buildRim(B); horizonte(B); } else BUILD[s.B || s.id](B, s); SEC = null;
    var r = B.flush(s.g); s.tris += r.tris; s.verts += r.verts; s.draws += r.draws; s.inst = r.instanced; s.meshes = s.g.children.length;
    s.col = s.col.concat(B.col); s.col.forEach(function (c) { c.sm = s.id; });
    for (var k in r.pivotes) W.piv[k] = r.pivotes[k]; r.flags.forEach(function (f) { W.flags.push(f); f.userData.sec = s.id; });
    s.built = true; s.ms = +(performance.now() - t0).toFixed(1); try { scene.add(s.g); } catch (e) { }
  }
  function horizonte(B) {   /* cumbres lejanas alrededor del mapa (sin colisión: están fuera de lo jugable) */
    var r = rng(41), i; for (i = 0; i < 16; i++) { var a = i / 16 * PI * 2, R = 700 + r() * 80, h = 90 + r() * 140; if (a > 0.9 && a < 2.4) continue; var x = Math.sin(a) * R, z = Math.cos(a) * R;
      B.put('rock', FK.GEO.tbox(0.1, 0.1), x, h / 2 - 10, z, 160 + r() * 80, h, 160 + r() * 80, 0, r() * 3, 0, 0x5a5a60, { c: 0, tile: 30, ao: 0.2 }); B.put('snow', FK.GEO.tbox(0.05, 0.05), x, h * 0.8 - 10, z, 70, h * 0.4, 70, 0, 0, 0, 0xeef3f8, { tile: 30, ao: 0 }); }
  }
  function setShown(s, on) {
    if (s.shown === on) return; s.shown = on; s.g.visible = on; var i;
    if (on) { for (i = 0; i < s.col.length; i++) if (obstB.indexOf(s.col[i]) < 0) obstB.push(s.col[i]); } else { for (i = obstB.length - 1; i >= 0; i--) if (obstB[i].sm === s.id) obstB.splice(i, 1); }
    rehash();
  }
  var HASH = {};
  function rehash() {
    HASH = {}; W.colliders.length = 0;
    for (var id in W.sectors) { var s = W.sectors[id]; if (!s.shown) continue; for (var i = 0; i < s.col.length; i++) { var c = s.col[i]; W.colliders.push(c);
      for (var gx = Math.floor((c.x - c.hw) / 16); gx <= Math.floor((c.x + c.hw) / 16); gx++) for (var gz = Math.floor((c.z - c.hd) / 16); gz <= Math.floor((c.z + c.hd) / 16); gz++) (HASH[gx + ',' + gz] || (HASH[gx + ',' + gz] = [])).push(c); } }
  }
  function near(x, z) { return HASH[Math.floor(x / 16) + ',' + Math.floor(z / 16)] || []; }

  /* ======================================================= consultas */
  W.sector = function (x, z) { var best = 'estepa', bd = 1e9; SECT.forEach(function (s) { if (s.always) return; var d = bdist(s, x, z); if (d < bd) { bd = d; best = s.lg; } }); return best; };
  /* altura de la superficie pisable en (x,z) alcanzable desde la altura y (por omisión 0.6: a pie de tierra; y grande = la más alta) */
  W.groundY = function (x, z, y) {
    if (y === undefined) y = 0.6; var f = 0, a = near(x, z);
    for (var i = 0; i < a.length; i++) { var b = a[i]; if (abs(x - b.x) < b.hw && abs(z - b.z) < b.hd && (y >= b.h - 0.5 || (b.step && b.h - y <= 1.05 && y >= (b.y0 || 0) - 0.1)) && b.h + 0.45 > f) f = b.h + 0.45; }
    return f;
  };
  W.los = function (ax, ay, az, bx, by, bz) {
    var dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz), n = max(2, Math.ceil(L / 0.7));
    for (var i = 1; i < n; i++) { var t = i / n, x = ax + dx * t, y = ay + dy * t, z = az + dz * t, a = near(x, z);
      for (var j = 0; j < a.length; j++) { var o = a[j]; if (abs(x - o.x) < o.hw && abs(z - o.z) < o.hd && y < o.h + 0.3 && y >= (o.y0 || 0)) return false; } }
    return true;
  };
  W.cupula = function (id) { return W.piv[id] || null; };

  /* ======================================================= cielo, luz y clima */
  var HORA = {
    muralla: { top: '#4a5f82', hor: '#f0b890', fog: 0xb6b4bc, hs: 0xb0bcd4, hg: 0x6a6a74, hi: 0.85, sun: 0xffc088, si: 0.7, sp: [-300, 60, 120], est: 0 },
    dragones: { top: '#6f8fb8', hor: '#c8d8e8', fog: 0xb8c4d0, hs: 0xc4d0e0, hg: 0x707880, hi: 1.0, sun: 0xfff0d8, si: 0.9, sp: [200, 150, -100], est: 0 },
    fuertes: { top: '#8a96a4', hor: '#c8ced6', fog: 0xc4cad2, hs: 0xcdd4de, hg: 0x7a8088, hi: 1.05, sun: 0xffffff, si: 0.5, sp: [0, 200, 0], est: 0 },
    reino: { top: '#6a7088', hor: '#d8b090', fog: 0xa8a4a4, hs: 0xb8b8c8, hg: 0x68666a, hi: 0.9, sun: 0xffd0a0, si: 0.6, sp: [250, 80, 150], est: 0 },
    martin: { top: '#2e2a4a', hor: '#e8784a', fog: 0x7a6060, hs: 0x9a8aa8, hg: 0x4a4448, hi: 0.8, sun: 0xff8850, si: 0.8, sp: [300, 30, 200], est: 0.2 },
    corredor: { top: '#04060e', hor: '#1c2844', fog: 0x1a2236, hs: 0x5a6a90, hg: 0x2a2e3c, hi: 0.75, sun: 0x8aa0d0, si: 0.25, sp: [-100, 200, -100], est: 1 }
  };
  var WEA = { niebla: { n: 18, f: 200, sn: 0.15, vi: 0.5 }, viento: { n: 50, f: 420, sn: 0.3, vi: 1.3 }, nevada: { n: 12, f: 230, sn: 1, vi: 0.8 }, interior: { n: 6, f: 90, sn: 0, vi: 0 }, tormenta: { n: 10, f: 220, sn: 0.7, vi: 1.7 }, ventisca: { n: 5, f: 120, sn: 1.6, vi: 2.3 } };
  var FX = { t: 0, flash: 0, skyDirty: true };
  function ensureFX() {
    if (FX.ok) return; FX.ok = true; var d = det();
    FX.hemi = new TH.HemisphereLight(0xb0bcd4, 0x6a6a74, 0.9); scene.add(FX.hemi); FX.sun = new TH.DirectionalLight(0xffc088, 0.7); scene.add(FX.sun);
    var cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; FX.skyCv = cv; FX.skyTex = new TH.CanvasTexture(cv);
    FX.sky = new TH.Mesh(new TH.SphereGeometry(430, 16, 10), new TH.MeshBasicMaterial({ map: FX.skyTex, side: TH.BackSide, fog: false, depthWrite: false })); FX.sky.renderOrder = -10; FX.sky.frustumCulled = false; scene.add(FX.sky);
    var n = [300, 600, 900][d], p = new Float32Array(n * 3), i; for (i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 70; p[i * 3 + 1] = Math.random() * 35; p[i * 3 + 2] = (Math.random() - 0.5) * 70; }
    var g = new TH.BufferGeometry(); g.setAttribute('position', new TH.BufferAttribute(p, 3)); FX.snow = new TH.Points(g, new TH.PointsMaterial({ color: 0xffffff, size: 0.3, transparent: true, opacity: 0.85, depthWrite: false })); FX.snow.frustumCulled = false; scene.add(FX.snow); FX.nSnow = n;
    var sc = document.createElement('canvas'); sc.width = sc.height = 32; var sx = sc.getContext('2d'), gr = sx.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(70,66,62,.8)'); gr.addColorStop(1, 'rgba(70,66,62,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 32, 32);
    var m = 90, sp = new Float32Array(m * 3); FX.smN = m; FX.sm = []; for (i = 0; i < m; i++) { sp[i * 3 + 1] = -999; FX.sm.push({ life: 0 }); }
    var g2 = new TH.BufferGeometry(); g2.setAttribute('position', new TH.BufferAttribute(sp, 3)); FX.smoke = new TH.Points(g2, new TH.PointsMaterial({ map: new TH.CanvasTexture(sc), size: 9, transparent: true, depthWrite: false, opacity: 0.8 })); FX.smoke.frustumCulled = false; scene.add(FX.smoke); FX.src = [];
  }
  function paintSky() {
    var h = HORA[W.fase] || HORA.muralla, c = FX.skyCv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, h.top); g.addColorStop(0.55, h.hor); g.addColorStop(1, h.hor); c.fillStyle = g; c.fillRect(0, 0, 128, 256);
    var r = rng(8), i; if (h.est) for (i = 0; i < 90; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + r() * 0.6) + ')'; c.fillRect(r() * 128, r() * 110, 1, 1); }
    var th = WEA[W.weather] || WEA.niebla, ov = (W.weather === 'nevada' || W.weather === 'ventisca' || W.weather === 'niebla' || W.weather === 'tormenta') ? 0.75 : 0.35;
    for (i = 0; i < 26; i++) { c.fillStyle = 'rgba(' + (W.fase === 'corredor' ? '40,48,70' : '210,214,222') + ',' + (ov * (0.1 + r() * 0.25)) + ')'; c.beginPath(); c.ellipse(r() * 128, 40 + r() * 140, 20 + r() * 40, 5 + r() * 9, 0, 0, 7); c.fill(); }
    FX.skyTex.needsUpdate = true;
  }
  function applyEnv() {
    if (!FX.ok) return; var h = HORA[W.fase] || HORA.muralla, w = WEA[W.inside ? 'interior' : W.weather] || WEA.niebla;
    var fc = new TH.Color(h.fog); if (W.inside) fc.setHex(0x14161a);
    scene.background = fc; if (scene.fog) { scene.fog.color.copy(fc); scene.fog.near = w.n; scene.fog.far = w.f; }
    FX.hemi.color.setHex(W.inside ? 0x7a8090 : h.hs); FX.hemi.groundColor.setHex(h.hg); FX.hemi.intensity = W.inside ? 0.8 : h.hi; FX.sun.color.setHex(h.sun); FX.sun.intensity = W.inside ? 0.15 : h.si * (W.weather === 'ventisca' || W.weather === 'tormenta' ? 0.5 : 1);
    FX.sun.position.set(h.sp[0], h.sp[1], h.sp[2]); FX.sky.visible = !W.inside; FX.snow.visible = !W.inside && w.sn > 0; FX.snow.material.opacity = min(1, 0.5 + w.sn * 0.3); FX.wind = w.vi; FX.snowK = w.sn;
  }
  W.hideEngine = function () {
    try { skyMesh.visible = false; gr.visible = false; sunL.visible = false; hemi.visible = false; mLight.visible = false; } catch (e) { }
    if (FX.hid) return; FX.hid = []; var keep = [FX.sky, FX.snow, FX.smoke, FX.hemi, FX.sun];
    scene.children.slice().forEach(function (c) { if (c.isLight || c.isCamera || keep.indexOf(c) >= 0 || (c.name && c.name.indexOf('sm_') === 0)) return; try { if (c === P.g || c === blob) return; } catch (e) { } if (c.visible && (c.isMesh || c.isGroup || c.isPoints || c.isLine || c.isSprite)) { c.visible = false; FX.hid.push(c); } });
  };
  W.setWeather = function (k) { if (!WEA[k]) k = 'niebla'; W.weather = k; ensureFX(); paintSky(); applyEnv(); };
  W.setFase = function (id) { if (!HORA[id]) return; W.fase = id; var f = SM.FASES.filter(function (x) { return x.id === id; })[0]; ensureFX(); W.weather = f ? f.clima : W.weather; paintSky(); applyEnv(); };
  if (SM.on) SM.on('fase', function (d) { if (d && d.id && W.ready) W.setFase(d.id); });

  /* ======================================================= daño visual */
  var DSRC = { torre_miguel: [369, 17, -262], torre_barbara: [150, 14, -247], torre_santiago: [-60, 18, -170], torre_jorge: [230, 14, -130], torre_gabriel: [40, 14, 120], torre_rafael: [-60, 14, 290], mando_inmaculada: [-120, 16, 160], puerta_norte: [0, 12, -262], muralla: [-60, 10, -260] };
  W.damage = function (id, n) {
    ensureFX(); if (!DSRC[id] && DSRC['torre_' + id]) id = 'torre_' + id; if (!DSRC[id] && id === 'inmaculada') id = 'mando_inmaculada'; var s = DSRC[id]; if (!s) return 0;
    var d = (W.dmg[id] = (W.dmg[id] || 0) + (n === undefined ? 25 : n)); FX.src = FX.src.filter(function (q) { return q.id !== id; });
    if (d >= 20) FX.src.push({ id: id, x: s[0], y: s[1], z: s[2], rate: d >= 60 ? 3 : 1, k: d >= 60 ? 1.6 : 1 });
    if (id === 'puerta_norte' && d >= 40 && !W.brecha) W.brecha = brecha();
    if (id.indexOf('torre_') === 0 || id === 'mando_inmaculada') if (d >= 100 && !W.dmg[id + '!']) { W.dmg[id + '!'] = 1; if (SM.emit) SM.emit('torre:caida', { id: id }); }
    return d;
  };
  function brecha() {   /* portón destruido, escombros que dejan un paso de 3 m: fase III */
    var s = W.sectors.muralla_e, B = new FK.Builder({ seed: 5 }), cr = rng(12), i;
    if (W.piv.puertaI) W.piv.puertaI.parent.visible = false; if (W.piv.puertaD) W.piv.puertaD.parent.visible = false;
    for (i = s.col.length - 1; i >= 0; i--) if (s.col[i].tag === 'porton') { var k = obstB.indexOf(s.col[i]); if (k >= 0) obstB.splice(k, 1); s.col.splice(i, 1); }
    for (i = 0; i < 16; i++) { var side = i % 2 ? 1 : -1, x = side * (3.2 + cr() * 5), z = -266 - cr() * 12, h = 1 + cr() * 3; B.box('conc', x, h / 2, z, 2 + cr() * 2.5, h, 2 + cr() * 2.5, 0x5a5854 + ((cr() * 20) | 0) * 0x010101, { ry: cr() * 3, tile: 2, pared: true, jit: 0.2 }); }
    var r = B.flush(s.g); B.col.forEach(function (c) { c.sm = 'muralla_e'; s.col.push(c); if (s.shown) obstB.push(c); }); rehash(); return r;
  }
  W.humo = function (x, y, z, rate) { ensureFX(); FX.src.push({ id: 'h' + FX.src.length, x: x, y: y, z: z, rate: rate || 1, k: 1 }); };

  /* ======================================================= ciclo */
  var cur = 'estepa', lastShow = -9;
  W.update = function (px, pz, dt) {
    cur = W.sector(px, pz); W.cur = cur; var R = [170, 230, 290][det()], k, inn = false;
    SECT.forEach(function (s) { if (s.built) setShown(s, s.always || bdist(s, px, pz) < R); });
    if (px < -224 && px > -400 && pz > 20 && pz < 200) { var r = openAt(px, pz); inn = !!r && r.n !== 'portal' ? true : !!(r && r.n === 'portal'); } else { var d0 = [0, -25]; }
    if (!inn) { if (abs(px) < 3.2 && pz > -129 && pz < -34 || pz > -22 && pz < -18 && px > 9 && px < 154 || (pz > -62.7 && pz < -57.3 && px > -154 && px < 0) || (pz > 76 && pz < 82 && false)) inn = true; if (px > -9 && px < 9 && pz > -33 && pz < -17) inn = true; if (abs(px + 60) < 2.7 && pz > 193 && pz < 285) inn = true; }
    if (inn !== W.inside) { W.inside = inn; applyEnv(); }
    return cur;
  };
  var _p = new TH.Vector3();
  W.tick = function (dt) {
    if (!W.ready) return; dt = min(dt || 0.016, 0.1); FX.t += dt; var t = FX.t, pp = null; try { pp = P.g.position; } catch (e) { pp = { x: 0, y: 0, z: 0 }; }
    if (W.waveTex) W.waveTex.offset.set(t * 0.004, t * 0.002);
    FX.sky.position.set(pp.x, 0, pp.z);
    if (FX.snow.visible) { var a = FX.snow.geometry.attributes.position, n = FX.nSnow, wv = FX.wind || 0.5, fall = 3 + (FX.snowK || 1) * 2.5; FX.snow.position.set(pp.x, pp.y, pp.z);
      for (var i = 0; i < n; i++) { var y = a.getY(i) - dt * fall, x = a.getX(i) + dt * wv * 5, z = a.getZ(i) + dt * wv * 1.5; if (y < -2) y += 36; if (x > 35) x -= 70; if (z > 35) z -= 70; a.setXYZ(i, x, y, z); } a.needsUpdate = true; }
    /* humo */
    var sa = FX.smoke.geometry.attributes.position, i2, q;
    FX.src.forEach(function (s) { s.acc = (s.acc || 0) + dt * s.rate * 2; while (s.acc > 1) { s.acc -= 1; for (var j = 0; j < FX.smN; j++) if (FX.sm[j].life <= 0) { FX.sm[j] = { life: 5 + Math.random() * 3, x: s.x + (Math.random() - 0.5) * 3, y: s.y, z: s.z + (Math.random() - 0.5) * 3, vy: 2 + Math.random() }; break; } } });
    for (i2 = 0; i2 < FX.smN; i2++) { q = FX.sm[i2]; if (q.life > 0) { q.life -= dt; q.y += q.vy * dt; q.x += (FX.wind || 0.5) * dt * 2; sa.setXYZ(i2, q.x, q.y, q.z); } else sa.setY(i2, -999); } sa.needsUpdate = true;
    var wnd = 0.5 + (FX.wind || 0.5); if (W.flags.length) FK.flamear(W.flags.filter(function (f) { var s = W.sectors[f.userData.sec]; return s && s.shown; }), t, wnd);
    FK.brillo(0.8 + 0.2 * Math.sin(t * 2.3), 1); if (W.luzCristal) W.luzCristal.intensity = 0.9 + 0.3 * Math.sin(t * 2.3);
    if (W.weather === 'tormenta' && !W.inside) { FX.flash -= dt; if (FX.flash < -3 && Math.random() < dt * 0.4) FX.flash = 0.25; if (FX.flash > 0) FX.hemi.intensity = 2.2; else if (FX.flash > -3) { FX.flash = -4; applyEnv(); } }
    var A = W.ascensor; if (A) { var onP = abs(pp.x - A.col.x) < 2.4 && abs(pp.z - A.col.z) < 2.4 && pp.y >= A.y - 0.3 && pp.y < A.y + 2; if (A.auto && onP && A.y === A.dest) { A.esperando = (A.esperando || 0) + dt; if (A.esperando > 1.2) { A.dest = A.y < 28 ? 56 : 0; A.esperando = 0; } } else if (!onP) A.esperando = 0;
      if (A.y !== A.dest) { var st = A.v * dt; A.y = abs(A.dest - A.y) <= st ? A.dest : A.y + Math.sign(A.dest - A.y) * st; A.mesh.position.y = A.y + 0.2; A.col.h = A.y - 0.05; A.col.y0 = A.y; } }
  };
  W.ascender = function (arriba) { if (W.ascensor) W.ascensor.dest = arriba === false ? 0 : 56; };

  /* ======================================================= construcción */
  W.stats = function () {
    var o = { sectores: {}, total: { tris: 0, verts: 0, draws: 0, col: 0 } }, vis = { tris: 0, draws: 0, col: 0 };
    SECT.forEach(function (s) { if (!s.built) return; o.sectores[s.id] = { tris: s.tris | 0, verts: s.verts | 0, draws: s.draws, instancias: s.inst, mallas: s.meshes, colisionadores: s.col.length, ms: s.ms, visible: !!s.shown };
      o.total.tris += s.tris; o.total.verts += s.verts; o.total.draws += s.draws; o.total.col += s.col.length; if (s.shown) { vis.tris += s.tris; vis.draws += s.draws; vis.col += s.col.length; } });
    o.visibles = vis; try { o.render = { calls: rend.info.render.calls, tris: rend.info.render.triangles }; } catch (e) { } o.obstB = obstB.length; return o;
  };
  W.build = function () {
    if (W.ready) return W; if (!FK) { SM.warn && SM.warn('fk', 'FORTKIT ausente: sm_mundo no puede construir'); return W; }
    var t0 = performance.now(); mats(); ensureFX(); W.hideEngine();
    SECT.forEach(function (s) { W.sectors[s.id] = s; try { buildSector(s); } catch (e) { console.error('[SM] sector ' + s.id, e); s.built = false; } });
    W.ready = true; W.buildMs = +(performance.now() - t0).toFixed(0); W.setFase(W.fase); W.update(PT.inicio[0], PT.inicio[1], 0); return W;
  };
  W.reset = function () { SECT.forEach(function (s) { if (s.built) setShown(s, false); }); W.dmg = {}; if (FX.src) FX.src.length = 0; };
  console.info('[SM] sm_mundo listo');
})();
