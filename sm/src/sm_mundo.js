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
