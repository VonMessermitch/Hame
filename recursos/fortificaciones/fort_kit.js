/* =========================================================================
   recursos/fortificaciones/fort_kit.js — KIT DE FORTIFICACIÓN DE AETHRION · window.FORTKIT
   Three.js r128 (global THREE). Sin dependencias del motor ni del nivel 23: sirve en cualquier mapa.
   Galería para ver las piezas: recursos/fortificaciones/galeria.html

   FILOSOFÍA
     · Todo se FUSIONA: una BufferGeometry por material (y por trozo de <=60000 vértices). Lo repetido (remaches, eslabones de cadena,
       espiras de alambre de púas, sacos terreros) va en InstancedMesh (un draw call por tipo). Sin límite de vértices de modelado:
       el costo en el teléfono se controla con el NIVEL DE DETALLE y mostrando/ocultando por sector (lo hace quien usa el kit).
     · COLISIÓN IDÉNTICA A LO VISUAL: cada pieza que modela un volumen sólido escribe sus colisionadores (cajas alineadas a los ejes,
       formato del motor: {x,z,hw,hd,h,y0,step}) a partir de la misma geometría. Convención del motor: una superficie pisable a altura F
       lleva h = F - 0.45 (los escalones llevan step:true); los muros altos llevan h = su techo; y0 = base (los techos con y0>=2 se
       pasan por debajo). Lo que no es recto (cilindros, cuñas, troncos de pirámide, diagonales) se aproxima con tiras/lonchas de cajas
       con error < 0.3 m; las rampas visuales se convierten en escalones de 0.35 m (se documenta en cada pieza).
     · Nivel de detalle: FORTKIT.detalle (0/1/2) o, si es null, G.detail del motor (0 bajo, 1 medio, 2 alto).
         0: sin remaches/cadenas reales (textura), alambre como lámina con alfa, pocos segmentos.
         1: remaches en lo cercano, cadenas con eslabones, alambre en espiras livianas.
         2: remaches en todas las placas, alambre de espiras densas con púas, escotillas y escaleras de gato completas.

   API
     FORTKIT.detalle                      null | 0 | 1 | 2 (override del nivel de detalle)
     FORTKIT.det()                        nivel efectivo
     FORTKIT.mats()                       materiales compartidos { conc, steel, rock, snow, wood, sack, wire, aether, luz, vidrio, hielo }
                                          (aether y luz son MeshBasic: animá su .color para el resplandor; steel es DoubleSide para cúpulas huecas)
     FORTKIT.tex                          fábricas de texturas canvas {conc,steel,rock,snow,wood,sack,wire,hielo}; FORTKIT.banderaTex('arg'|'zh'|'cruz')
     FORTKIT.Builder(opts)                acumulador fusionado: primitivas (box, cyl, cone, dome, sph, wedge, tbox, tube, quad), instancias
                                          (inst), colisión (cb, cc), sub-grupos móviles (sub), marcadores (marker), banderas (flag), pared con
                                          huecos (pared), losa con huecos (losa), escalera (stairs), baranda, remaches, nieve, rótulos.
                                          B.flush(padre) → { group, tris, verts, draws, instanced, pivotes, marcas, flags }
     FORTKIT.PIEZAS                       catálogo { nombre: { fn, desc, opts } }
     FORTKIT.dibujar(nombre, B, o)        dibuja una pieza en el builder B (para fusionar muchas en un sector). o.x,o.y,o.z,o.ry posicionan.
     FORTKIT.pieza(nombre, o)             pieza suelta → { group, colliders, pivotes, emisivos, marcas, flags, stats, bbox }
     FORTKIT.flamear(flags, t, viento)    anima las banderas devueltas por flush/pieza (llamar una vez por cuadro)
     FORTKIT.limpiar(res)                 libera geometrías de una pieza suelta

   PIEZAS (todas paramétricas; o = opciones, valores por defecto entre paréntesis)
     edificio      volumen hueco con pisos, puertas, ventanas/aspilleras, escaleras interiores y parapeto (base de torres, casamatas y fuertes)
     torre         torre blindada. o.variante: 'mg' (ametralladoras pesadas) | 'obs' (observación con periscopios y telémetro) |
                   'senal' (señales: mástil, antena y lámpara) | 'mando' (puesto de mando con mástiles) | 'art' (cúpula de campaña) |
                   'aa' (cúpula antidracónica de cuatro caños) | 'ferro' (acceso ferroviario con arco pasante)
     cupula        cúpula giratoria de cañón. Pivotes: B.pivotes[nombre] = Object3D yaw (rotation.y) con userData.elev (rotation.x = -elevación)
                   y userData.bocas (marcadores de boca). o.nombre, o.cañones (1|2|4), o.calibre, o.largo
     casamata      búnker de hormigón con aspilleras, glacis en cuña y cúpula opcional (o.cupula) o nido de ametralladora en el techo
     granTorre     gran torre del cañón doble de 380 mm («San Martín»): base escalonada, ventanas con luz, barbeta, cúpula con dos caños,
                   conductos de aether (material emisivo 'aether'), pararrayos. res.emisivos = { aether, luz }
     muro          muro de hormigón con contrafuertes, parapeto con aspilleras, pasarela, nieve y alambre de púas encima
     portal        portal fortificado: pilonos, dintel, portón de dos hojas (pivotes puertaI/puertaD), estandartes con cruz
     postesCadena  dos postes con argolla y cadena colgante en catenaria, eslabón por eslabón
     trinchera     trinchera con parapetos de sacos, tablones, escalón de tirador y nieve
     alambrada     alambrada de púas en espiral (concertina) con piquetes
     frisa         caballos de frisa (tramo en línea)
     anticarro     dientes de dragón y erizos de acero
     foso          foso con parapetos, hielo y estacas
     escalera      escalera recta con barandas; rampa (se vuelve escalones de 0.35 m en la colisión)
     tunel         galería de hormigón con nervaduras, lámparas, cañerías y (opcional) vía férrea
     sacos         muro de sacos terreros, con nido de ametralladora opcional
     ametralladora ametralladora pesada con escudo (decorativa, colisión pequeña)
     periscopio    periscopio de techo
     bandera       mástil con bandera ('arg' celeste y blanca con sol, 'zh' roja con dragón dorado, 'cruz' granate con cruz)
   ========================================================================= */
(function () {
  'use strict';
  if (typeof THREE === 'undefined') return;
  var T = THREE;
  var FK = window.FORTKIT = window.FORTKIT || {};
  FK.version = '1.0';
  FK.detalle = null;
  function det() { if (FK.detalle !== null && FK.detalle !== undefined) return FK.detalle | 0; try { var d = +G.detail; return d >= 0 && d <= 2 ? d : 1; } catch (e) { return 1; } }
  FK.det = det;
  function RNG(seed) { var s = (seed >>> 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  FK.rnd = RNG;
  var PI = Math.PI, abs = Math.abs, cos = Math.cos, sin = Math.sin, sqrt = Math.sqrt, max = Math.max, min = Math.min;

  /* ------------------------------------------------------------ texturas --- */
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function mkTex(c) { var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
  function noise(x, w, h, amp, r) { var id = x.getImageData(0, 0, w, h), d = id.data; for (var i = 0; i < d.length; i += 4) { var n = (r() - 0.5) * amp; d[i] += n; d[i + 1] += n; d[i + 2] += n; } x.putImageData(id, 0, 0); }
  var TXC = {};
  function memo(k, fn) { return TXC[k] || (TXC[k] = fn()); }
  var TX = FK.tex = {
    /* hormigón manchado: juntas de encofrado, agujeros de tensores, chorreaduras de óxido y humedad (4 m por repetición) */
    conc: function () { return memo('conc', function () {
      var r = RNG(7), c = cv(256, 256), x = c.getContext('2d'), i; x.fillStyle = '#b6b4ae'; x.fillRect(0, 0, 256, 256);
      for (i = 0; i < 90; i++) { x.fillStyle = 'rgba(' + (r() < 0.55 ? '70,66,58' : '226,224,216') + ',' + (0.04 + r() * 0.08) + ')'; x.beginPath(); x.ellipse(r() * 256, r() * 256, 6 + r() * 34, 4 + r() * 22, r() * 3, 0, 7); x.fill(); }
      for (i = 0; i < 34; i++) { var px = r() * 256, g = x.createLinearGradient(0, 0, 0, 60 + r() * 100); g.addColorStop(0, 'rgba(' + (r() < 0.5 ? '120,84,52' : '50,52,56') + ',' + (0.16 + r() * 0.16) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px, r() * 160, 1 + r() * 3, 120); }
      x.strokeStyle = 'rgba(40,40,38,.6)'; x.lineWidth = 2; x.strokeRect(1, 1, 254, 254); x.lineWidth = 1; x.beginPath(); x.moveTo(0, 128); x.lineTo(256, 128); x.moveTo(128, 0); x.lineTo(128, 256); x.stroke();
      x.fillStyle = 'rgba(30,30,28,.75)'; for (i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { x.beginPath(); x.arc(32 + i * 64, 32 + j * 64, 2.6, 0, 7); x.fill(); }
      noise(x, 256, 256, 28, r); return mkTex(c); }); },
    /* acero remachado: placas de 64 px con costuras, remaches con brillo, óxido en las uniones */
    steel: function () { return memo('steel', function () {
      var r = RNG(21), c = cv(256, 256), x = c.getContext('2d'), i, j; x.fillStyle = '#80868c'; x.fillRect(0, 0, 256, 256);
      for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) { var v = 120 + ((r() * 26) | 0); x.fillStyle = 'rgb(' + v + ',' + (v + 4) + ',' + (v + 8) + ')'; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
      x.strokeStyle = 'rgba(20,22,26,.85)'; x.lineWidth = 2; for (i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 256); x.moveTo(0, i * 64); x.lineTo(256, i * 64); x.stroke(); }
      for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) for (var k = 0; k < 4; k++) for (var e = 0; e < 4; e++) { var rx = i * 64 + (e < 2 ? 8 : 56), ry = j * 64 + 8 + k * 0; if (k > 0) continue; ry = j * 64 + (e % 2 ? 8 : 56); x.fillStyle = 'rgba(25,26,30,.85)'; x.beginPath(); x.arc(rx, ry, 3.2, 0, 7); x.fill(); x.fillStyle = 'rgba(200,205,210,.6)'; x.beginPath(); x.arc(rx - 0.8, ry - 0.8, 1.4, 0, 7); x.fill(); }
      for (i = 0; i < 40; i++) { x.strokeStyle = 'rgba(' + (r() < 0.6 ? '110,64,34' : '30,30,34') + ',' + (0.1 + r() * 0.2) + ')'; x.lineWidth = 1 + r() * 2; var sx = r() * 256, sy = r() * 256; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + (r() - 0.5) * 6, sy + 14 + r() * 40); x.stroke(); }
      noise(x, 256, 256, 22, r); return mkTex(c); }); },
    rock: function () { return memo('rock', function () {
      var r = RNG(33), c = cv(256, 256), x = c.getContext('2d'), i; x.fillStyle = '#7a7876'; x.fillRect(0, 0, 256, 256);
      for (i = 0; i < 26; i++) { var v = 80 + ((r() * 70) | 0); x.fillStyle = 'rgba(' + v + ',' + (v - 2) + ',' + (v - 6) + ',.55)'; x.fillRect(0, i * 10 + r() * 6, 256, 4 + r() * 8); }
      x.strokeStyle = 'rgba(20,20,22,.5)'; for (i = 0; i < 30; i++) { x.lineWidth = 1 + r() * 1.5; var px = r() * 256, py = r() * 256; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 70, py + (r() - 0.3) * 50); x.stroke(); }
      for (i = 0; i < 50; i++) { x.fillStyle = 'rgba(230,236,242,' + (0.12 + r() * 0.2) + ')'; x.beginPath(); x.ellipse(r() * 256, r() * 256, 4 + r() * 16, 2 + r() * 4, 0, 0, 7); x.fill(); }
      noise(x, 256, 256, 30, r); return mkTex(c); }); },
    snow: function () { return memo('snow', function () {
      var r = RNG(44), c = cv(128, 128), x = c.getContext('2d'), i; x.fillStyle = '#e9eef3'; x.fillRect(0, 0, 128, 128);
      for (i = 0; i < 60; i++) { x.fillStyle = 'rgba(' + (190 + (r() * 40 | 0)) + ',' + (205 + (r() * 35 | 0)) + ',' + (225 + (r() * 30 | 0)) + ',.35)'; x.beginPath(); x.ellipse(r() * 128, r() * 128, 4 + r() * 14, 3 + r() * 8, r() * 3, 0, 7); x.fill(); }
      noise(x, 128, 128, 12, r); return mkTex(c); }); },
    wood: function () { return memo('wood', function () {
      var r = RNG(55), c = cv(128, 128), x = c.getContext('2d'), i; for (i = 0; i < 4; i++) { var v = 90 + ((r() * 40) | 0); x.fillStyle = 'rgb(' + (v + 20) + ',' + (v - 4) + ',' + (v - 38) + ')'; x.fillRect(0, i * 32, 128, 32); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, i * 32, 128, 2); }
      for (i = 0; i < 70; i++) { x.strokeStyle = 'rgba(40,24,10,' + (0.1 + r() * 0.2) + ')'; x.lineWidth = 1; var y0 = r() * 128; x.beginPath(); x.moveTo(0, y0); x.lineTo(128, y0 + (r() - 0.5) * 4); x.stroke(); }
      noise(x, 128, 128, 18, r); return mkTex(c); }); },
    sack: function () { return memo('sack', function () {
      var r = RNG(66), c = cv(64, 64), x = c.getContext('2d'), i; x.fillStyle = '#b39e6e'; x.fillRect(0, 0, 64, 64);
      x.strokeStyle = 'rgba(70,52,26,.35)'; x.lineWidth = 1; for (i = 0; i < 64; i += 3) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); }
      x.fillStyle = 'rgba(60,44,20,.4)'; x.fillRect(0, 30, 64, 3); noise(x, 64, 64, 30, r); return mkTex(c); }); },
    /* alambre de púas en espiral: lámina con alfa (nivel 0 y fondo) */
    wire: function () { return memo('wire', function () {
      var c = cv(128, 64), x = c.getContext('2d'), i; x.clearRect(0, 0, 128, 64); x.strokeStyle = '#8c8c8a'; x.lineWidth = 2.2;
      for (i = 0; i < 6; i++) { x.beginPath(); x.ellipse(10 + i * 21, 32, 20, 24, 0, 0, 7); x.stroke(); } x.strokeStyle = '#555'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, 32); x.lineTo(128, 32); x.stroke();
      var t = mkTex(c); return t; }); },
    hielo: function () { return memo('hielo', function () {
      var r = RNG(77), c = cv(128, 128), x = c.getContext('2d'), i; x.fillStyle = '#b8d0e0'; x.fillRect(0, 0, 128, 128);
      for (i = 0; i < 40; i++) { x.strokeStyle = 'rgba(255,255,255,' + (0.2 + r() * 0.4) + ')'; x.lineWidth = 1; x.beginPath(); var px = r() * 128, py = r() * 128; x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 60, py + (r() - 0.5) * 60); x.stroke(); }
      noise(x, 128, 128, 14, r); return mkTex(c); }); }
  };
  /* banderas: celeste y blanca con sol de ocho puntas de Argentum; roja con dragón dorado de Zheng-Hua; granate con cruz de la Orden */
  var BANT = {};
  FK.banderaTex = function (tipo) {
    if (BANT[tipo]) return BANT[tipo];
    var c = cv(192, 128), x = c.getContext('2d'), i;
    if (tipo === 'arg') {
      x.fillStyle = '#6fa8dc'; x.fillRect(0, 0, 192, 128); x.fillStyle = '#f4f6f8'; x.fillRect(0, 43, 192, 42);
      x.translate(96, 64); x.fillStyle = '#e8b830'; for (i = 0; i < 16; i++) { x.rotate(PI / 8); x.beginPath(); x.moveTo(11, -2.4); x.lineTo(i % 2 ? 24 : 30, 0); x.lineTo(11, 2.4); x.fill(); }
      x.beginPath(); x.arc(0, 0, 11, 0, 7); x.fill(); x.fillStyle = '#b0781a'; x.beginPath(); x.arc(-3, -2, 1.4, 0, 7); x.arc(3, -2, 1.4, 0, 7); x.fill(); x.setTransform(1, 0, 0, 1, 0, 0);
    } else if (tipo === 'zh') {
      x.fillStyle = '#a3141c'; x.fillRect(0, 0, 192, 128); x.strokeStyle = '#d6a21a'; x.lineWidth = 4; x.strokeRect(6, 6, 180, 116);
      x.strokeStyle = '#e0b030'; x.lineCap = 'round'; x.lineWidth = 9; x.beginPath(); x.moveTo(30, 96); x.bezierCurveTo(50, 40, 80, 110, 100, 64); x.bezierCurveTo(116, 30, 140, 80, 150, 50); x.stroke();
      x.lineWidth = 4; x.beginPath(); x.moveTo(150, 50); x.lineTo(166, 40); x.stroke(); x.fillStyle = '#e0b030'; x.beginPath(); x.moveTo(150, 42); x.lineTo(170, 34); x.lineTo(160, 56); x.fill();
      x.fillStyle = '#a3141c'; x.beginPath(); x.arc(158, 44, 1.8, 0, 7); x.fill(); x.strokeStyle = '#e0b030'; x.lineWidth = 2.5; [[62, 72], [96, 70], [124, 66]].forEach(function (p) { x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] - 6, p[1] + 12); x.moveTo(p[0], p[1]); x.lineTo(p[0] + 6, p[1] + 12); x.stroke(); });
    } else {
      x.fillStyle = '#7a1e2a'; x.fillRect(0, 0, 192, 128); x.strokeStyle = '#4a1018'; x.lineWidth = 4; x.strokeRect(2, 2, 188, 124);
      x.fillStyle = '#ece6d8'; x.fillRect(88, 26, 16, 76); x.fillRect(66, 48, 60, 16);
      [[88, 26], [104, 26], [88, 102], [104, 102]].forEach(function (p) { x.fillRect(p[0] - 5, p[1] - 3, 10, 3); });
    }
    var t = new T.CanvasTexture(c); t.anisotropy = 1; return (BANT[tipo] = t);
  };

  /* ---------------------------------------------------------- materiales --- */
  var MAT = null, MATI = {};
  FK.mats = function () {
    if (MAT) return MAT; MAT = {};
    var L = function (map, o) { var p = { vertexColors: true }; if (map) p.map = map; for (var k in (o || {})) p[k] = o[k]; return new T.MeshLambertMaterial(p); };
    MAT.conc = L(TX.conc()); MAT.steel = L(TX.steel(), { side: T.DoubleSide }); MAT.rock = L(TX.rock()); MAT.snow = L(TX.snow());
    MAT.wood = L(TX.wood()); MAT.sack = L(TX.sack());
    MAT.wire = L(TX.wire(), { transparent: true, alphaTest: 0.4, side: T.DoubleSide });
    MAT.aether = new T.MeshBasicMaterial({ vertexColors: true }); MAT.luz = new T.MeshBasicMaterial({ vertexColors: true });
    MAT.vidrio = L(null, { emissive: 0x0a1822 });
    MAT.hielo = L(TX.hielo(), { transparent: true, opacity: 0.88 });
    return MAT;
  };
  /* variante sin colores por vértice, para InstancedMesh (el color va por instancia) */
  function matI(key) {
    if (MATI[key]) return MATI[key]; var m = FK.mats()[key].clone(); m.vertexColors = false; m.needsUpdate = true; return (MATI[key] = m);
  }

  /* ----------------------------------------------- geometrías plantilla --- */
  var GC = {};
  function gm(k, fn) { return GC[k] || (GC[k] = fn()); }
  var GEO = {
    box: function () { return gm('box', function () { return new T.BoxGeometry(1, 1, 1); }); },
    cyl: function (seg, rt, open) { return gm('cyl' + seg + '|' + rt + '|' + (open ? 1 : 0), function () { var g = new T.CylinderGeometry(0.5 * rt, 0.5, 1, seg, 1, !!open); g.userData.cyl = 1; return g; }); },
    cone: function (seg) { return gm('cone' + seg, function () { var g = new T.ConeGeometry(0.5, 1, seg); g.userData.cyl = 1; return g; }); },
    dome: function (seg) { return gm('dome' + seg, function () { var g = new T.SphereGeometry(0.5, seg, max(3, seg >> 1), 0, PI * 2, 0, PI / 2); g.userData.cyl = 1; return g; }); },
    sph: function (seg) { return gm('sph' + seg, function () { var g = new T.SphereGeometry(0.5, seg, max(3, seg >> 1)); g.userData.cyl = 1; return g; }); },
    torus: function (R, r, s1, s2) { return gm('tor' + R + '|' + r + '|' + s1 + '|' + s2, function () { var g = new T.TorusGeometry(R, r, s1, s2); g.userData.cyl = 1; return g; }); },
    /* cuña: vertical atrás (z=-0.5), desciende hasta 0 adelante (z=+0.5) */
    wedge: function () { return gm('wedge', function () { var g = new T.BufferGeometry(), p = [], n = [];
      function tri(a, b, c) { var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1; [a, b, c].forEach(function (q) { p.push(q[0], q[1], q[2]); n.push(nx / l, ny / l, nz / l); }); }
      var A = [-0.5, -0.5, -0.5], B = [0.5, -0.5, -0.5], C = [-0.5, 0.5, -0.5], D = [0.5, 0.5, -0.5], E = [-0.5, -0.5, 0.5], F = [0.5, -0.5, 0.5];
      tri(A, C, D); tri(A, D, B); tri(A, B, F); tri(A, F, E); tri(A, E, C); tri(B, D, F); tri(C, E, F); tri(C, F, D);
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); return g; }); },
    /* tronco de pirámide cuadrada, base 1x1 y tapa (rw x rd) */
    tbox: function (rw, rd) { rw = Math.round(rw * 20) / 20; rd = Math.round(rd * 20) / 20; return gm('tbox' + rw + '|' + rd, function () { var g = new T.BufferGeometry(), p = [], n = [];
      var b = [[-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5]], t = [[-0.5 * rw, 0.5, -0.5 * rd], [0.5 * rw, 0.5, -0.5 * rd], [0.5 * rw, 0.5, 0.5 * rd], [-0.5 * rw, 0.5, 0.5 * rd]];
      function quad(a, b2, c, d) { var ux = b2[0] - a[0], uy = b2[1] - a[1], uz = b2[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1; [a, b2, c, a, c, d].forEach(function (q) { p.push(q[0], q[1], q[2]); n.push(nx / l, ny / l, nz / l); }); }
      quad(b[1], b[0], t[0], t[1]); quad(b[2], b[1], t[1], t[2]); quad(b[3], b[2], t[2], t[3]); quad(b[0], b[3], t[3], t[0]);   /* lados (normales hacia afuera por el orden) */
      quad(t[3], t[2], t[1], t[0]); quad(b[0], b[1], b[2], b[3]);
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); return g; }); },
    quad: function () { return gm('quad', function () { return new T.PlaneGeometry(1, 1); }); }
  };
  FK.GEO = GEO;
  function SEG(a, b, c) { var d = det(); return d === 0 ? a : d === 1 ? b : c; }

  /* --------------------------------------------------------- BUILDER ------ */
  var _m = new T.Matrix4(), _t = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _n3 = new T.Matrix3(), _c = new T.Color();
  function Builder(o) {
    o = o || {}; this.buf = {}; this.ins = {}; this.col = o.col || []; this.subs = []; this.marks = []; this.flags = []; this.labels = [];
    this.M = new T.Matrix4(); this.stk = []; this.r = RNG(o.seed || 1234); this.D = det(); this.glow = {}; this.tag = o.tag; this.pivotes = {};
  }
  FK.Builder = Builder;
  var BP = Builder.prototype;
  BP.push = function (x, y, z, ry) { this.stk.push(this.M.clone()); _t.makeRotationY(ry || 0); _t.setPosition(x || 0, y || 0, z || 0); this.M.multiply(_t); return this; };
  BP.pop = function () { this.M.copy(this.stk.pop()); return this; };
  BP.at = function (x, y, z, ry, fn) { this.push(x, y, z, ry); try { fn(this); } finally { this.pop(); } return this; };
  BP.chunk = function (key, add) {
    var a = this.buf[key] || (this.buf[key] = []), c = a[a.length - 1];
    if (!c || c.v + add > 60000) { c = { p: [], n: [], u: [], c: [], i: [], v: 0 }; a.push(c); } return c;
  };
  /* geo plantilla -> buffers del material 'key'. o: {tile (m por repetición, 4), ao (oscurecer la base 0..1), jit (variación de color)} */
  BP.put = function (key, geo, x, y, z, sx, sy, sz, rx, ry, rz, col, o) {
    o = o || {}; var P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, ix = geo.index, b = this.chunk(key, P.count), i, k;
    _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); _m.premultiply(this.M);
    _n3.getNormalMatrix(_m); var e = _m.elements, nn = _n3.elements, tile = o.tile || 4, own = geo.userData.cyl, ao = o.ao === undefined ? 0.2 : o.ao;
    var jt = 1 + (this.r() - 0.5) * (o.jit === undefined ? 0.1 : o.jit); _c.setHex(col === undefined ? 0x808080 : col);
    var cr = min(1, _c.r * jt), cg = min(1, _c.g * jt), cb = min(1, _c.b * jt), circ = PI * (sx + sz) * 0.5, uo = (x * 0.31 + z * 0.17), vo = (y * 0.23);
    var bp = b.p, bn = b.n, bu = b.u, bc = b.c;
    for (i = 0; i < P.count; i++) {
      var px = P.getX(i), py = P.getY(i), pz = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), u, v, ax = abs(nx), ay = abs(ny), az = abs(nz);
      if (own && ay < 0.7) { u = U.getX(i) * circ / tile; v = (py + 0.5) * sy / tile; }
      else if (ax >= ay && ax >= az) { u = pz * sz / tile; v = py * sy / tile; } else if (ay >= az) { u = px * sx / tile; v = pz * sz / tile; } else { u = px * sx / tile; v = py * sy / tile; }
      bp.push(e[0] * px + e[4] * py + e[8] * pz + e[12], e[1] * px + e[5] * py + e[9] * pz + e[13], e[2] * px + e[6] * py + e[10] * pz + e[14]);
      var wx = nn[0] * nx + nn[3] * ny + nn[6] * nz, wy = nn[1] * nx + nn[4] * ny + nn[7] * nz, wz = nn[2] * nx + nn[5] * ny + nn[8] * nz, l = sqrt(wx * wx + wy * wy + wz * wz) || 1;
      bn.push(wx / l, wy / l, wz / l); bu.push(u + uo, v + vo);
      var sh = 1 - ao * (0.5 - py) * (ay > 0.5 && ny < 0 ? 1.3 : 1); if (sh > 1) sh = 1; bc.push(cr * sh, cg * sh, cb * sh);
    }
    if (ix) for (i = 0; i < ix.count; i++) b.i.push(ix.getX(i) + b.v); else for (i = 0; i < P.count; i++) b.i.push(b.v + i);
    b.v += P.count; return this;
  };
  /* instancia (un InstancedMesh por clave+geometría). col: color hex por instancia */
  BP.inst = function (key, geo, x, y, z, sx, sy, sz, rx, ry, rz, col) {
    var id = key + '|' + (geo.uuid), I = this.ins[id] || (this.ins[id] = { key: key, geo: geo, m: [], c: [] });
    _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); _m.premultiply(this.M);
    for (var i = 0; i < 16; i++) I.m.push(_m.elements[i]); _c.setHex(col === undefined ? 0x808080 : col); var j = 1 + (this.r() - 0.5) * 0.12; I.c.push(min(1, _c.r * j), min(1, _c.g * j), min(1, _c.b * j)); return this;
  };

  /* ---- colisión: AABBs en el marco local del builder ---- */
  /* caja local centrada en (x,z) de w x d (giro propio o.ry), techo visual 'top' y base y0. o: {step, tag, piso (superficie pisable: h=top-0.45), pared (fuerza h=top)} */
  BP.cb = function (x, z, w, d, top, y0, o) {
    o = o || {}; var e = this.M.elements, th = o.ry || 0, yaw = Math.atan2(e[8], e[0]), a = yaw + th, ca = cos(a), sa = sin(a), by = e[13];
    top += by; y0 = (y0 || 0) + by; var wx = e[0] * x + e[8] * z + e[12], wz = e[2] * x + e[10] * z + e[14];
    var hh = (o.piso || (!o.pared && top - by <= 3.2 && y0 - by <= 0.6)) ? top - 0.45 : top, yb = y0 > 0.6 ? y0 : 0;
    /* el motor apoya el pie en h+0.45: en losas y peldaños finos (espesor < 0.45) h quedaba por debajo de y0 y la caja era inválida
       (el jugador atravesaba el escalón: «al llegar al 3.er piso te tira abajo»). La base baja lo justo para que h > y0. */
    if (yb > 0 && yb > hh - 0.1) yb = max(0, hh - 0.1);
    var q = Math.round(a / (PI / 2)), axis = abs(a - q * PI / 2) < 0.02, hw = w / 2, hd = d / 2;
    if (axis) { if (q & 1) { var t = hw; hw = hd; hd = t; } this.col.push(mk(wx, wz, hw, hd, hh, yb, o)); return; }
    var long = w >= d, L = long ? w : d, S = long ? d : w, n = max(1, min(40, Math.ceil(L / max(0.8, S * 1.1)))), l = L / n, ux = long ? ca : sa, uz = long ? -sa : ca;
    for (var i = 0; i < n; i++) {
      var off = -L / 2 + l * (i + 0.5), cx = wx + ux * off, cz = wz + uz * off, ll = l / 2, ss = S / 2;
      var hx = long ? abs(ca) * ll + abs(sa) * ss : abs(sa) * ss + abs(ca) * ll, hz = long ? abs(sa) * ll + abs(ca) * ss : abs(ca) * ss + abs(sa) * ll;
      this.col.push(mk(cx, cz, hx, hz, hh, yb, o));
    }
  };
  function mk(x, z, hw, hd, h, y0, o) { var c = { x: x, z: z, hw: hw, hd: hd, h: h, y0: y0 }; if (o.step) c.step = true; if (o.tag) c.tag = o.tag; return c; }
  /* círculo local (x,z,r) aproximado con tiras de cajas; error < r*0.07 */
  BP.cc = function (x, z, r, top, y0, o) {
    o = o || {}; var n = r < 0.9 ? 1 : max(3, min(11, Math.ceil(r / 0.9))), i;
    if (n === 1) { this.cb(x, z, r * 1.7, r * 1.7, top, y0, o); return; }
    for (i = 0; i < n; i++) { var zc = -r + (i + 0.5) * 2 * r / n, zz = max(abs(zc) - r / n, 0), hw = sqrt(max(0, r * r - zz * zz)); this.cb(x, z + zc, hw * 2, 2 * r / n, top, y0, o); }
  };

  /* ---- primitivas (centradas en x,y,z; o: {c:0 sin colisión, ry, rx, rz, tile, ao, jit, step, piso, pared, tag}) ---- */
  BP.box = function (key, x, y, z, w, h, d, col, o) {
    o = o || {}; this.put(key, GEO.box(), x, y, z, w, h, d, o.rx, o.ry, o.rz, col, o);
    if (o.c !== 0 && !o.rx && !o.rz) this.cb(x, z, w, d, y + h / 2, y - h / 2, o); return this;
  };
  BP.cyl = function (key, x, y, z, r, h, col, o) {
    o = o || {}; var seg = o.seg || SEG(8, 12, 16), rt = o.rt === undefined ? 1 : o.rt;
    this.put(key, GEO.cyl(seg, rt, o.open), x, y, z, r * 2, h, r * 2, o.rx, o.ry, o.rz, col, o);
    if (o.c !== 0 && !o.rx && !o.rz) this.cc(x, z, r * (rt < 1 ? (1 + rt) / 2 : 1), y + h / 2, y - h / 2, o); return this;
  };
  BP.cone = function (key, x, y, z, r, h, col, o) { o = o || {}; this.put(key, GEO.cone(o.seg || SEG(6, 8, 10)), x, y, z, r * 2, h, r * 2, o.rx, o.ry, o.rz, col, o); return this; };
  BP.dome = function (key, x, y, z, r, h, col, o) { o = o || {}; this.put(key, GEO.dome(o.seg || SEG(8, 12, 16)), x, y, z, r * 2, h * 2, r * 2, o.rx, o.ry, o.rz, col, o); return this; };
  BP.sph = function (key, x, y, z, r, col, o) { o = o || {}; this.put(key, GEO.sph(o.seg || SEG(6, 8, 10)), x, y, z, r * 2, r * 2, r * 2, o.rx, o.ry, o.rz, col, o); return this; };
  BP.quad = function (key, x, y, z, w, h, col, o) { o = o || {}; this.put(key, GEO.quad(), x, y, z, w, h, 1, o.rx, o.ry, o.rz, col, { jit: 0, ao: 0, tile: o.tile || 1 }); return this; };
  /* cuña (rampas, contrafuertes, glacis): alto h en el borde -z, 0 en +z. Colisión: n franjas de cajas (error <= h/(2n)); con o.step y n=ceil(h/0.35) sirve de rampa */
  BP.wedge = function (key, x, y, z, w, h, d, col, o) {
    o = o || {}; this.put(key, GEO.wedge(), x, y, z, w, h, d, 0, o.ry, 0, col, o);
    if (o.c !== 0) {
      var n = max(2, min(14, Math.ceil(h / (o.step ? 0.35 : 1.5)))), ry = o.ry || 0, ca = cos(ry), sa = sin(ry);
      for (var i = 0; i < n; i++) {
        var zc = -d / 2 + d * (i + 0.5) / n, top = y - h / 2 + h * (1 - (i + 0.5) / n);
        this.cb(x + zc * sa, z + zc * ca, w, d / n, top, y - h / 2, { ry: ry, step: o.step, tag: o.tag, piso: o.step });
      }
    } return this;
  };
  /* tronco de pirámide (torres, glacis, pilonos). base wb x db, tapa wt x dt. Colisión: lonchas con el tamaño medio de cada tramo */
  BP.tbox = function (key, x, y, z, wb, db, wt, dt, h, col, o) {
    o = o || {}; this.put(key, GEO.tbox(wt / wb, dt / db), x, y, z, wb, h, db, 0, o.ry, 0, col, o);
    if (o.c !== 0) { var n = max(1, min(6, Math.ceil(h / 2.5))); for (var i = 0; i < n; i++) { var f0 = i / n, f1 = (i + 1) / n, w = wb + (wt - wb) * (f0 + f1) / 2 * 0 + (wt - wb) * f0, d = db + (dt - db) * f0; /* conservador: ancho de la base del tramo */
      this.cb(x, z, w, d, y - h / 2 + h * f1, y - h / 2 + h * f0, { ry: o.ry, tag: o.tag, pared: o.pared, piso: o.piso && i === n - 1 }); } } return this;
  };
  /* tubo a lo largo de una polilínea [[x,y,z],...] de radio r (sección radial 'rad') */
  BP.tube = function (key, pts, r, col, o) {
    o = o || {}; var rad = o.rad || SEG(4, 6, 8), n = pts.length, i, j, b = this.chunk(key, n * rad), e = this.M.elements;
    var base = b.v, up = new T.Vector3(0, 1, 0), tg = new T.Vector3(), nm = new T.Vector3(), bn = new T.Vector3(), p = new T.Vector3(), jt = 1 + (this.r() - 0.5) * 0.1; _c.setHex(col === undefined ? 0x808080 : col);
    for (i = 0; i < n; i++) {
      var a = pts[max(0, i - 1)], c2 = pts[min(n - 1, i + 1)]; tg.set(c2[0] - a[0], c2[1] - a[1], c2[2] - a[2]).normalize();
      bn.crossVectors(tg, abs(tg.y) > 0.95 ? new T.Vector3(1, 0, 0) : up).normalize(); nm.crossVectors(bn, tg).normalize();
      for (j = 0; j < rad; j++) {
        var ang = j / rad * PI * 2, cx = cos(ang), sx = sin(ang), nx = nm.x * cx + bn.x * sx, ny = nm.y * cx + bn.y * sx, nz = nm.z * cx + bn.z * sx;
        p.set(pts[i][0] + nx * r, pts[i][1] + ny * r, pts[i][2] + nz * r).applyMatrix4(this.M); b.p.push(p.x, p.y, p.z);
        p.set(nx, ny, nz).transformDirection(this.M); b.n.push(p.x, p.y, p.z); b.u.push(j / rad * 2, i * 0.5); b.c.push(min(1, _c.r * jt), min(1, _c.g * jt), min(1, _c.b * jt));
      }
    }
    for (i = 0; i < n - 1; i++) for (j = 0; j < rad; j++) { var a0 = base + i * rad + j, a1 = base + i * rad + (j + 1) % rad, b0 = a0 + rad, b1 = a1 + rad; b.i.push(a0, b0, a1, a1, b0, b1); }
    b.v += n * rad;
    if (o.col) for (i = 0; i < n - 1; i++) { var A = pts[i], Bq = pts[i + 1], len = Math.hypot(Bq[0] - A[0], Bq[2] - A[2]); if (len > 0.05 || abs(Bq[1] - A[1]) > 0.05) this.cb((A[0] + Bq[0]) / 2, (A[2] + Bq[2]) / 2, abs(Bq[0] - A[0]) + r * 2, abs(Bq[2] - A[2]) + r * 2, max(A[1], Bq[1]) + r, min(A[1], Bq[1]) - r, o); }
    return this;
  };

  /* marcadores (Object3D vacíos que viajan con el grupo / pivote) y banderas */
  BP.marker = function (name, x, y, z) { _p.set(x, y, z).applyMatrix4(this.M); this.marks.push({ name: name, x: _p.x, y: _p.y, z: _p.z }); return this; };
  BP.flag = function (tipo, x, y, z, w, h, ry) { _p.set(x, y, z).applyMatrix4(this.M); this.flags.push({ tipo: tipo, x: _p.x, y: _p.y, z: _p.z, w: w, h: h, ry: (ry || 0) + Math.atan2(this.M.elements[8], this.M.elements[0]) }); return this; };
  /* rótulo con texto grabado (una malla por texto distinto) */
  var LABT = {};
  function labTex(txt, bg, fg) { var k = txt + bg + fg; if (LABT[k]) return LABT[k]; var c = cv(256, 64), x = c.getContext('2d'); x.fillStyle = bg || '#4a4944'; x.fillRect(0, 0, 256, 64); x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 3; x.strokeRect(2, 2, 252, 60);
    x.fillStyle = fg || '#d8d2c0'; x.font = 'bold 34px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 34); var t = new T.CanvasTexture(c); return (LABT[k] = t); }
  BP.rotulo = function (txt, x, y, z, w, h, ry, bg, fg) { _p.set(x, y, z).applyMatrix4(this.M); this.labels.push({ txt: txt, x: _p.x, y: _p.y, z: _p.z, w: w, h: h, ry: (ry || 0) + Math.atan2(this.M.elements[8], this.M.elements[0]), bg: bg, fg: fg }); return this; };
  /* sub-grupo móvil: devuelve otro Builder cuyo origen es (x,y,z) con giro ry en el marco actual. flush() arma anchor→pivote. */
  BP.sub = function (name, x, y, z, ry) {
    var s = new Builder({ col: this.col, seed: 99 + this.subs.length }); s.D = this.D; s.name = name; s.parent = this; s.M0 = this.M.clone(); _t.makeRotationY(ry || 0); _t.setPosition(x || 0, y || 0, z || 0); s.M0.multiply(_t); this.subs.push(s); return s;
  };
  /* ---- volcado: crea mallas fusionadas e InstancedMesh dentro de un Group ---- */
  BP.flush = function (parent, o) {
    o = o || {}; var M = FK.mats(), grp = new T.Group(), self = this, st = { tris: 0, verts: 0, draws: 0, instanced: 0 }, key, i;
    for (key in this.buf) this.buf[key].forEach(function (b) {
      if (!b.v) return; var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(b.n), 3));
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(b.u), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(b.c), 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(b.i), 1)); g.computeBoundingSphere();
      var m = new T.Mesh(g, M[self.matOverride && self.matOverride[key] || key] || M.conc); m.matrixAutoUpdate = false; m.userData.fk = key; if (key === 'hielo') m.renderOrder = 1; grp.add(m);
      st.tris += b.i.length / 3; st.verts += b.v; st.draws++;
    });
    for (var id in this.ins) { var I = this.ins[id], n = I.m.length / 16, im = new T.InstancedMesh(I.geo, matI(I.key), n); im.instanceMatrix.array.set(I.m);
      im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(I.c), 3); im.frustumCulled = false; im.matrixAutoUpdate = false; im.userData.fk = I.key; grp.add(im);
      st.draws++; st.instanced += n; st.tris += n * (I.geo.index ? I.geo.index.count / 3 : I.geo.attributes.position.count / 3); st.verts += n * I.geo.attributes.position.count; }
    var piv = {}, marks = [], flags = [], allm = [];
    this.marks.forEach(function (m) { var ob = new T.Object3D(); ob.name = m.name; ob.position.set(m.x, m.y, m.z); grp.add(ob); marks.push(ob); allm.push(ob); });
    this.flags.forEach(function (f) { var fm = FK.crearBandera(f.tipo, f.w, f.h); fm.position.set(f.x, f.y, f.z); fm.rotation.y = f.ry; fm.userData.ry0 = f.ry; grp.add(fm); flags.push(fm); st.draws++; st.tris += fm.geometry.index.count / 3; });
    this.labels.forEach(function (l) { var mm = new T.Mesh(new T.PlaneGeometry(l.w, l.h), new T.MeshLambertMaterial({ map: labTex(l.txt, l.bg, l.fg) })); mm.position.set(l.x, l.y, l.z); mm.rotation.y = l.ry; mm.matrixAutoUpdate = false; mm.updateMatrix(); grp.add(mm); st.draws++; st.tris += 2; });
    this.subs.forEach(function (s) {
      var anchor = new T.Group(); anchor.matrixAutoUpdate = true; s.M0.decompose(anchor.position, anchor.quaternion, anchor.scale); anchor.name = 'anchor_' + s.name;
      var pv = new T.Group(); pv.name = s.name; anchor.add(pv); var r2 = s.flush(pv, o); grp.add(anchor); st.tris += r2.tris; st.verts += r2.verts; st.draws += r2.draws; st.instanced += r2.instanced;
      piv[s.name] = pv; for (var k in r2.pivotes) { piv[k] = r2.pivotes[k]; if (k === s.name + '_elev') pv.userData.elev = r2.pivotes[k]; } r2.allMarks.forEach(function (m) { allm.push(m); });
      pv.userData.bocas = r2.allMarks.filter(function (m) { return m.name.indexOf('boca') === 0; }); pv.userData.marcas = r2.allMarks;
      pv.userData.anchor = anchor; r2.flags.forEach(function (f) { flags.push(f); });
    });
    for (var pk in piv) self.pivotes[pk] = piv[pk];
    (parent || grp) !== grp && parent.add(grp);
    return { group: grp, tris: st.tris, verts: st.verts, draws: st.draws, instanced: st.instanced, pivotes: piv, marks: marks, allMarks: allm, flags: flags };
  };

  /* -------------------------------------------------- banderas animadas --- */
  var BANTX = {};
  FK.crearBandera = function (tipo, w, h) {
    w = w || 2.4; h = h || 1.6; var g = new T.PlaneGeometry(w, h, 8, 4); g.translate(w / 2, 0, 0); var P = g.attributes.position; g.userData.p0 = P.array.slice();
    var tk = tipo === 'cruzv' ? 'cruzv' : tipo;
    var m = BANTX[tk] || (BANTX[tk] = new T.MeshLambertMaterial({ map: tk === 'cruzv' ? bannerV() : FK.banderaTex(tipo), side: T.DoubleSide }));
    var mesh = new T.Mesh(g, m); mesh.userData.flag = { w: w, h: h, vertical: tk === 'cruzv' }; return mesh;
  };
  var BV = null;
  function bannerV() { if (BV) return BV; var c = cv(128, 192), x = c.getContext('2d'); x.fillStyle = '#7a1e2a'; x.fillRect(0, 0, 128, 192); x.strokeStyle = '#4a1018'; x.lineWidth = 5; x.strokeRect(2, 2, 124, 188);
    x.fillStyle = '#ece6d8'; x.fillRect(54, 40, 20, 100); x.fillRect(32, 68, 64, 18); [[54, 40], [74, 40], [54, 140], [74, 140], [32, 68], [32, 86], [96, 68], [96, 86]].forEach(function (p) { x.fillRect(p[0] - 4, p[1] - 4, 8, 8); });
    x.fillStyle = '#c8a050'; x.fillRect(0, 176, 128, 6); return (BV = new T.CanvasTexture(c)); }
  /* flags: array de mallas devueltas por flush/pieza. t: segundos. v: viento 0..2 (amplitud) */
  FK.flamear = function (flags, t, v) {
    v = v === undefined ? 1 : v; if (!flags) return;
    for (var f = 0; f < flags.length; f++) {
      var m = flags[f], g = m.geometry, P = g.attributes.position, p0 = g.userData.p0, info = m.userData.flag, ph = m.position.x * 0.3 + m.position.z * 0.2;
      for (var i = 0; i < P.count; i++) { var x0 = p0[i * 3], y0 = p0[i * 3 + 1], k = info.vertical ? (1 - (y0 / info.h + 0.5)) : x0 / info.w; P.setZ(i, sin(x0 * 2.2 + y0 * 1.1 - t * 4.2 + ph) * 0.22 * v * (k * 0.9 + 0.05) * (info.vertical ? 1 : info.w * 0.45)); }
      P.needsUpdate = true;
    }
  };
  /* resplandor del aether y de las luces: k 0..1.4 */
  FK.brillo = function (k, kLuz) { var M = FK.mats(); M.aether.color.setRGB(k, k, k); M.luz.color.setRGB(kLuz === undefined ? 1 : kLuz, kLuz === undefined ? 1 : kLuz, kLuz === undefined ? 1 : kLuz); };

  /* ------------------------------------------------- ayudas de obra (Builder) --- */
  /* segmento: caja de grosor 'th' y alto h entre dos puntos del plano (x0,z0)-(x1,z1), base en y */
  BP.seg = function (key, x0, z0, x1, z1, y, h, th, col, o) {
    o = o || {}; var dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), a = Math.atan2(-dz, dx); o.ry = a;
    this.put(key, GEO.box(), (x0 + x1) / 2, y + h / 2, (z0 + z1) / 2, L, h, th, 0, a, 0, col, o);
    if (o.c !== 0) this.cb((x0 + x1) / 2, (z0 + z1) / 2, L, th, y + h, y, { ry: a, step: o.step, tag: o.tag, piso: o.piso, pared: o.pared }); return this;
  };
  /* pared recta con huecos. (x1,z1)-(x2,z2) sobre un eje; y0..y1; th. huecos: [[a,b,ya,yb]] en la coordenada del eje. o.marcos: marco de acero en cada hueco */
  BP.pared = function (x1, z1, x2, z2, y0, y1, th, key, col, hu, o) {
    o = o || {}; var ax = abs(x2 - x1) >= abs(z2 - z1), a0 = ax ? min(x1, x2) : min(z1, z2), a1 = ax ? max(x1, x2) : max(z1, z2), fix = ax ? z1 : x1, B = this;
    hu = (hu || []).slice().sort(function (p, q) { return p[0] - q[0]; });
    function piece(s, e, ya, yb) {
      if (e - s < 0.03 || yb - ya < 0.03) return; var mid = (s + e) / 2, my = (ya + yb) / 2, L = e - s, hh = yb - ya, op = { c: o.c, pared: !o.piso, piso: o.piso, tile: o.tile, ao: o.ao, jit: o.jit, tag: o.tag };
      if (ax) { B.put(key, GEO.box(), mid, my, fix, L, hh, th, 0, 0, 0, col, op); if (o.c !== 0) B.cb(mid, fix, L, th, yb, ya, op); }
      else { B.put(key, GEO.box(), fix, my, mid, th, hh, L, 0, 0, 0, col, op); if (o.c !== 0) B.cb(fix, mid, th, L, yb, ya, op); }
    }
    var cur = a0; hu.forEach(function (h) { piece(cur, h[0], y0, y1); piece(h[0], h[1], y0, h[2]); piece(h[0], h[1], h[3], y1); cur = h[1];
      if (o.marcos && D() > 0) { var f = 0.14, tt = th + 0.1, mc = 0x44484c, pc = { c: 0, ao: 0, jit: 0.05 }; // marco de acero alrededor del hueco (visual)
        var mx = (h[0] + h[1]) / 2, my2 = (h[2] + h[3]) / 2, ww = h[1] - h[0], hh2 = h[3] - h[2];
        if (ax) { B.put('steel', GEO.box(), mx, h[2] - f / 2, fix, ww + 2 * f, f, tt, 0, 0, 0, mc, pc); B.put('steel', GEO.box(), mx, h[3] + f / 2, fix, ww + 2 * f, f, tt, 0, 0, 0, mc, pc); B.put('steel', GEO.box(), h[0] - f / 2, my2, fix, f, hh2, tt, 0, 0, 0, mc, pc); B.put('steel', GEO.box(), h[1] + f / 2, my2, fix, f, hh2, tt, 0, 0, 0, mc, pc); }
        else { B.put('steel', GEO.box(), fix, h[2] - f / 2, mx, tt, f, ww + 2 * f, 0, 0, 0, mc, pc); B.put('steel', GEO.box(), fix, h[3] + f / 2, mx, tt, f, ww + 2 * f, 0, 0, 0, mc, pc); B.put('steel', GEO.box(), fix, my2, h[0] - f / 2, tt, hh2, f, 0, 0, 0, mc, pc); B.put('steel', GEO.box(), fix, my2, h[1] + f / 2, tt, hh2, f, 0, 0, 0, mc, pc); } } });
    piece(cur, a1, y0, y1); return this;
  };
  function D() { return det(); }
  /* losa con huecos: superficie en F, espesor t. huecos: [[x0,z0,x1,z1]] */
  BP.losa = function (x0, z0, x1, z1, F, t, key, col, hu, o) {
    o = o || {}; hu = hu || []; var xs = [x0, x1], i, j; hu.forEach(function (h) { xs.push(max(x0, min(x1, h[0])), max(x0, min(x1, h[2]))); }); xs.sort(function (a, b) { return a - b; });
    for (i = 0; i < xs.length - 1; i++) {
      var a = xs[i], b = xs[i + 1]; if (b - a < 0.02) continue; var zs = [], cz = z0, mid = (a + b) / 2, ov = hu.filter(function (h) { return mid > h[0] && mid < h[2]; }).sort(function (p, q) { return p[1] - q[1]; });
      ov.forEach(function (h) { if (h[1] > cz) zs.push([cz, h[1]]); cz = max(cz, h[3]); }); if (cz < z1) zs.push([cz, z1]);
      zs.forEach(function (r) { if (r[1] - r[0] < 0.02) return; this.put(key, GEO.box(), mid, F - t / 2, (r[0] + r[1]) / 2, b - a, t, r[1] - r[0], 0, 0, 0, col, { tile: o.tile, ao: 0.05 }); if (o.c !== 0) this.cb(mid, (r[0] + r[1]) / 2, b - a, r[1] - r[0], F, F - t, { piso: true }); }, this);
    } return this;
  };
  /* escalera recta (como las del motor): sube de F0 a F1 a lo largo de 'axis' ('x'|'z'); dir +1 sube hacia +axis. ancho w, largo len.
     Contrahuella <= 0.45 con colisión step por peldaño. o.base: cota del piso de abajo (peldaños macizos hasta ahí); o.hueco: peldaños de 0.4 de espesor */
  BP.stairs = function (cx, cz, w, len, F0, F1, axis, dir, key, col, o) {
    o = o || {}; var n = max(1, Math.ceil(abs(F1 - F0) / 0.45)), run = len / n, base = o.base === undefined ? min(F0, F1) : o.base;
    for (var i = 0; i < n; i++) {
      var S = F0 + (F1 - F0) * (i + 1) / n, pos = -len / 2 + run * (i + 0.5); if (dir < 0) pos = -pos; var bt = o.hueco ? S - 0.4 : base, hh = S - bt; if (hh < 0.04) continue;
      var x = axis === 'x' ? cx + pos : cx, z = axis === 'z' ? cz + pos : cz, ww = axis === 'x' ? run : w, dd = axis === 'z' ? run : w;
      this.put(key || 'conc', GEO.box(), x, bt + hh / 2, z, ww, hh, dd, 0, 0, 0, col === undefined ? 0x77746e : col, { tile: 3, ao: 0.1, jit: 0.06 });
      if (o.c !== 0) this.cb(x, z, ww, dd, S, bt, { step: true, piso: true, tag: o.tag });
    } return n;
  };
  /* baranda: postes cada 1.8 m, pasamanos y travesaño. Colisión: una caja fina. o.c:0 sin colisión */
  BP.baranda = function (x0, z0, x1, z1, y, h, col, o) {
    o = o || {}; h = h || 1.1; col = col === undefined ? 0x55585c : col; var dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), a = Math.atan2(-dz, dx), n = max(1, Math.round(L / 1.8)), i, d = this.D, op = { c: 0, ao: 0.1, jit: 0.05 };
    for (i = 0; i <= n; i++) { if (d === 0 && i > 0 && i < n) continue; var t = i / n; this.put('steel', GEO.box(), x0 + dx * t, y + h / 2, z0 + dz * t, 0.07, h, 0.07, 0, a, 0, col, op); }
    this.put('steel', GEO.box(), (x0 + x1) / 2, y + h, (z0 + z1) / 2, L, 0.06, 0.06, 0, a, 0, col, op);
    if (d > 0) this.put('steel', GEO.box(), (x0 + x1) / 2, y + h * 0.55, (z0 + z1) / 2, L, 0.04, 0.04, 0, a, 0, col, op);
    if (o.c !== 0) this.cb((x0 + x1) / 2, (z0 + z1) / 2, L, 0.12, y + h, y, { ry: a, pared: true, tag: o.tag }); return this;
  };
  /* remaches instanciados en línea (nivel >=1). nx,ny,nz: normal de la placa (los remaches asoman 0.03). */
  BP.remaches = function (x0, y0, z0, x1, y1, z1, n, r, col) {
    if (this.D === 0) return this; if (this.D === 1) n = max(2, n >> 1); var g = GEO.sph(this.D === 1 ? 5 : 6), i;
    for (i = 0; i < n; i++) { var t = n === 1 ? 0.5 : i / (n - 1); this.inst('steel', g, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, r * 2, r * 1.2, r * 2, 0, 0, 0, col === undefined ? 0x585c60 : col); } return this;
  };
  /* capa de nieve (sin colisión): casquete aplanado sobre una superficie horizontal de w x d en (x,y,z) */
  BP.nieve = function (x, y, z, w, d, o) {
    o = o || {}; var hh = o.h || 0.22 + this.r() * 0.12; this.put('snow', GEO.tbox(0.82, 0.82), x, y + hh / 2, z, w, hh, d, 0, o.ry, 0, o.col || 0xf2f5f9, { ao: 0, jit: 0.03, tile: 3 }); return this;
  };
  BP.ring = function (x, z, r, th, top, y0, n, o) {   /* anillo hueco de colisión (muro circular) */
    n = n || max(10, Math.ceil(r * 2)); var L = 2 * PI * r / n * 1.04;
    for (var i = 0; i < n; i++) { var a = i / n * PI * 2; this.cb(x + sin(a) * r, z + cos(a) * r, L, th, top, y0, { ry: a, pared: true, tag: o && o.tag }); } return this;
  };

  /* =========================================================== PIEZAS ===== */
  var PIEZAS = FK.PIEZAS = {};
  function reg(name, desc, fn, opts) { PIEZAS[name] = { fn: fn, desc: desc, opts: opts || {} }; }
  FK.dibujar = function (name, B, o) { o = o || {}; var p = PIEZAS[name]; if (!p) throw new Error('FORTKIT: pieza desconocida ' + name); B.push(o.x || 0, o.y || 0, o.z || 0, o.ry || 0); try { return p.fn(B, o); } finally { B.pop(); } };
  var C = { conc: 0x8c8a84, conc2: 0x77756f, acero: 0x565a5f, acero2: 0x44484c, oxido: 0x6a4a36, madera: 0x6a4a2c, saco: 0xb8a272, hierro: 0x2e3034, nieve: 0xf0f4f8, vidrio: 0x2a3a4a, luz: 0xffd890, aether: 0x9ad8ff };
  FK.COL = C;

  /* ---- sacos terreros: línea de sacos con núcleo (colisión = caja) ---- */
  function sackLine(B, x0, z0, x1, z1, courses, o) {
    o = o || {}; var dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), a = Math.atan2(-dz, dx), d = B.D, ch = 0.4, th = o.th || 0.9, hh = courses * ch, ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    B.put('sack', GEO.box(), (x0 + x1) / 2, hh / 2 + (o.y || 0), (z0 + z1) / 2, L, hh, th * (d < 2 ? 1 : 0.45), 0, a, 0, 0xb8a272, { tile: 1.4, ao: 0.3, jit: 0.16 });
    B.cb((x0 + x1) / 2, (z0 + z1) / 2, L, th, hh + (o.y || 0), o.y || 0, { ry: a, tag: o.tag });
    if (d > 1) {
      var len = 0.8, cnt = Math.max(1, Math.round(L / len)), g = GEO.sph(d === 1 ? 5 : 7), cc;
      for (cc = 0; cc < courses; cc++) for (var i = 0; i < cnt; i++) for (var side = -1; side <= 1; side += 2) {
        var t = (i + 0.5 + (cc % 2) * 0.5) / cnt; if (t > 1) continue; var px = x0 + dx * t + nx * side * th * 0.3, pz = z0 + dz * t + nz * side * th * 0.3;
        B.inst('sack', g, px, (o.y || 0) + ch * (cc + 0.5), pz, len * 1.0, ch * 0.95, th * 0.55, 0, a + (B.r() - 0.5) * 0.15, (B.r() - 0.5) * 0.12, 0xb8a272);
      }
    }
    if (o.nieve !== false && d > 0) B.nieve((x0 + x1) / 2, hh + (o.y || 0), (z0 + z1) / 2, L, th, { ry: a });
  }
  FK.sackLine = sackLine;
  reg('sacos', 'Muro de sacos terreros (o.L, o.cursos), con nido de ametralladora opcional (o.nido)', function (B, o) {
    var L = o.L || 6, cur = o.cursos || 3;
    if (o.nido) { sackLine(B, -L / 2, 0, L / 2, 0, cur, o); sackLine(B, -L / 2, 0, -L / 2 - 1.8, 1.6, cur, o); sackLine(B, L / 2, 0, L / 2 + 1.8, 1.6, cur, o); dib('ametralladora', B, { x: 0, y: cur * 0.4 + 0.02, z: 0.5, ry: 0 }); } else sackLine(B, -L / 2, 0, L / 2, 0, cur, o);
  }, { L: 6, cursos: 3, nido: true });
  function dib(n, B, o) { return FK.dibujar(n, B, o); }

  reg('ametralladora', 'Ametralladora pesada con escudo de acero sobre trípode', function (B, o) {
    var y = o.y0 || 0.35, k = o.k || 1;
    for (var i = 0; i < 3; i++) { var a = i * 2.094 + 0.5; B.put('steel', GEO.box(), sin(a) * 0.3 * k, y / 2 + 0.0, cos(a) * 0.3 * k, 0.05, y * 1.15, 0.05, 0.3 * cos(a), 0, -0.3 * sin(a), C.hierro, { c: 0, ao: 0 }); }
    B.cyl('steel', 0, y + 0.15, 0, 0.09 * k, 0.3, C.acero2, { c: 0, seg: 8 }); B.box('steel', 0, y + 0.4, 0.1 * k, 0.16 * k, 0.2 * k, 0.5 * k, C.acero, { c: 0 });
    B.cyl('steel', 0, y + 0.42, 0.6 * k, 0.07 * k, 0.5 * k, 0x7a7e82, { c: 0, rx: PI / 2, seg: 8 }); B.cyl('steel', 0, y + 0.42, 1.1 * k, 0.035 * k, 0.7 * k, C.hierro, { c: 0, rx: PI / 2, seg: 6 });
    B.box('steel', 0, y + 0.5, 0.78 * k, 0.8 * k, 0.55 * k, 0.04, C.acero, { c: 0 }); B.box('steel', 0.2 * k, y + 0.24, 0.1, 0.22, 0.2, 0.14, C.oxido, { c: 0 });
    B.cb(0, 0.4, 0.9 * k, 1.4 * k, y + 0.9, 0, {});
  }, {});

  reg('periscopio', 'Periscopio de techo con cabezal acorazado', function (B, o) {
    var h = o.h || 1.3; B.cyl('steel', 0, 0.12, 0, 0.26, 0.24, C.acero2, { c: 0 }); B.cyl('steel', 0, 0.12 + h / 2, 0, 0.065, h, C.hierro, { c: 0, seg: 6 });
    B.box('steel', 0, 0.12 + h, 0.1, 0.2, 0.2, 0.34, C.acero, { c: 0 }); B.box('luz', 0, 0.12 + h, 0.285, 0.14, 0.1, 0.02, 0x9ac0d0, { c: 0, ao: 0 });
    B.cb(0, 0, 0.5, 0.5, 0.4, 0, {});
  }, {});

  reg('bandera', 'Mástil con bandera: o.tipo = arg | zh | cruz | cruzv', function (B, o) {
    var h = o.h || 8, t = o.tipo || 'arg', fw = o.w || 3, fh = o.fh || fw * 0.62;
    B.cyl('steel', 0, 0.15, 0, 0.28, 0.3, C.conc2, { c: 1, seg: 6 }); B.cyl('steel', 0, h / 2, 0, 0.05, h, 0x9a9ea2, { c: 0, seg: 6 }); B.sph('steel', 0, h + 0.07, 0, 0.1, 0xd0b050, { c: 0 });
    B.flag(t, 0.05, h - fh / 2 - 0.2, 0, fw, fh, o.fry || 0);
  }, { tipo: 'arg' });

  /* ---- edificio: base de torres, casamatas y fuertes ---- */
  function edificio(B, o) {
    o = o || {}; var w = o.w || 11, d = o.d || 11, th = o.th || 1.0, key = o.key || 'conc', col = o.col || C.conc, niv = o.niveles || [4.6], hw = w / 2, hd = d / 2, n = niv.length, F = [0], i, j, y = 0;
    niv.forEach(function (h) { y += h; F.push(y); }); var H = y, dd = B.D;
    var vent = o.vent === undefined ? 'mixto' : o.vent, lados = ['+z', '-z', '+x', '-x'], pu = o.puertas === undefined ? [{ lado: '+z', a: 0, w: 2.4, h: 3.1, nivel: 0 }] : o.puertas, pasaje = o.pasaje;
    var holes = { '+z': [], '-z': [], '+x': [], '-x': [] };
    pu.forEach(function (p) { holes[p.lado].push([p.a - p.w / 2, p.a + p.w / 2, F[p.nivel || 0], F[p.nivel || 0] + p.h]); });
    if (pasaje) { var pw = pasaje.ancho || 6, ph = pasaje.alto || 5.2; ['+x', '-x'].forEach(function (s) { if (pasaje.eje === 'x') holes[s].push([-pw / 2, pw / 2, 0, ph]); }); if (pasaje.eje === 'z') ['+z', '-z'].forEach(function (s) { holes[s].push([-pw / 2, pw / 2, 0, ph]); }); }
    function vOf(l) { return typeof vent === 'object' ? (vent[l] || 'ninguna') : vent; }
    lados.forEach(function (l) {
      var len = (l[1] === 'z') ? w : d, kind = vOf(l), cnt = max(0, Math.floor((len - 3.2) / 3.4));
      for (var lv = 0; lv < n; lv++) {
        var tipo = kind === 'mixto' ? (lv === 0 ? 'aspilleras' : 'ventanas') : kind; if (tipo === 'ninguna') continue;
        /* la escalera de este nivel va pegada a la pared -z (nivel par) o +z (impar): sin ventanas ahí, o la colisión empuja al que sube
           por el hueco y lo tira afuera (bug «al llegar al 3.er piso te tira abajo») */
        if (o.escalera !== false && l === (lv % 2 === 0 ? '-z' : '+z')) continue;
        for (var k = 0; k < cnt; k++) { var a = cnt === 1 ? 0 : -(cnt - 1) * 1.7 + k * 3.4, ww = tipo === 'aspilleras' ? 1.3 : 1.3, yb = F[lv] + (tipo === 'aspilleras' ? 1.45 : 1.3), yt = yb + (tipo === 'aspilleras' ? 0.38 : 1.25), ok = true;
          holes[l].forEach(function (h) { if (a + ww / 2 + 0.4 > h[0] && a - ww / 2 - 0.4 < h[1] && yb < h[3]) ok = false; }); if (ok) holes[l].push([a - ww / 2, a + ww / 2, yb, yt]); }
      }
    });
    var po = { marcos: true, tag: o.tag };
    B.pared(-hw, hd, hw, hd, 0, H, th, key, col, holes['+z'], po); B.pared(-hw, -hd, hw, -hd, 0, H, th, key, col, holes['-z'], po);
    B.pared(hw, -hd, hw, hd, 0, H, th, key, col, holes['+x'], po); B.pared(-hw, -hd, -hw, hd, 0, H, th, key, col, holes['-x'], po);
    /* piso interior visual (sin colisión) */
    B.put('steel', GEO.box(), 0, 0.03, 0, w - th, 0.06, d - th, 0, 0, 0, 0x3c4044, { tile: 3, ao: 0, jit: 0.05 });
    /* escaleras interiores: nivel par a lo largo de la pared -z (sube hacia +x); impar contra +z (sube hacia -x) */
    var holesSlab = []; for (j = 0; j < n; j++) holesSlab.push([]);
    var iw = w - th, run = min(0.9, (iw - 2.6) / max(1, Math.ceil(niv[0] / 0.45))), sw = 1.5;
    for (j = 0; j < n; j++) {
      var ns = Math.ceil(niv[j] / 0.45), len = ns * run, even = (j % 2 === 0), zc = even ? -hd + th / 2 + sw / 2 : hd - th / 2 - sw / 2, xEnd = even ? hw - th / 2 - 1.0 : -hw + th / 2 + 1.0, xc = xEnd + (even ? -len / 2 : len / 2);
      if (o.escalera !== false) {
        B.stairs(xc, zc, sw, len, F[j], F[j + 1], 'x', even ? 1 : -1, 'conc', 0x6e6c66, { hueco: j > 0, base: j > 0 ? F[j] : 0 });
        var hl = len + 0.3;   /* hueco de escalera en todo el tramo: el motor pide 2 m libres sobre la cabeza (si no, empuja al jugador afuera) */ holesSlab[j] = [even ? xEnd - hl : xEnd - 0.1, zc - sw / 2 - 0.05, even ? xEnd + 0.1 : xEnd + hl, zc + sw / 2 + 0.05];
        B.baranda(xc - len / 2, zc + (even ? sw / 2 : -sw / 2), xc + len / 2, zc + (even ? sw / 2 : -sw / 2), F[j], 1.0, undefined, { c: 0 });   /* antes quedaba siempre a y=0 */
        /* baranda alrededor del hueco en el piso de llegada (también la azotea): lado largo interior y extremo del pie de la escalera;
           la salida (extremo alto, contra xEnd, y el último 1,8 m del lado largo) queda libre. Evita caerse por el hueco al cruzar el piso. */
        if (!(j === n - 1 && o.cerrado)) {
          var zi = zc + (even ? sw / 2 + 0.08 : -sw / 2 - 0.08), xa = even ? xEnd - hl : xEnd + hl, xb = even ? xEnd - 1.8 : xEnd + 1.8, zw = zc + (even ? -sw / 2 : sw / 2);
          B.baranda(xa, zi, xb, zi, F[j + 1], 1.0, undefined, {}); B.baranda(xa, zw, xa, zi, F[j + 1], 1.0, undefined, {});
        }
      }
    }
    /* forjados (losas con hueco de escalera) y techo */
    for (j = 0; j < n; j++) { var last = j === n - 1, hs = o.escalera !== false ? [holesSlab[j]] : []; B.losa(-hw + th / 2, -hd + th / 2, hw - th / 2, hd - th / 2, F[j + 1], last ? 0.7 : 0.5, last ? 'conc' : 'steel', last ? 0x7a7872 : 0x50545a, last ? (o.escalera !== false && !o.cerrado ? hs : []) : hs); }
    if (n > 1 || true) { /* luces interiores */ for (j = 0; j < n; j++) for (i = 0; i < max(1, Math.round(w / 6)); i++) B.put('luz', GEO.box(), -hw + w * (i + 0.5) / max(1, Math.round(w / 6)), F[j + 1] - 0.58, 0, 0.5, 0.08, 0.3, 0, 0, 0, 0xffd890, { ao: 0 }); }
    /* cornisa y contrafuertes en cuña */
    B.box(key, 0, H - 0.3, 0, w + 0.8, 0.6, d + 0.8, col, { ao: 0.1, c: 0, tile: 3 });   /* sin colisión: era una losa maciza que tapaba el hueco de la escalera a la azotea; la azotea ya tiene su losa */
    if (o.contrafuertes !== false) for (i = -1; i <= 1; i += 2) { B.wedge(key, i * (hw - 1.2), 1.75, hd + 0.75, 1.3, 3.5, 1.5, col, { ry: 0 }); B.wedge(key, i * (hw - 1.2), 1.75, -hd - 0.75, 1.3, 3.5, 1.5, col, { ry: PI });
      B.wedge(key, hw + 0.75, 1.75, i * (hd - 1.2), 1.5, 3.5, 1.3, col, { ry: PI / 2 }); B.wedge(key, -hw - 0.75, 1.75, i * (hd - 1.2), 1.5, 3.5, 1.3, col, { ry: -PI / 2 }); }
    /* mobiliario */
    if (o.mobiliario !== false) { B.box('wood', hw - 2.2, 0.55, hd - 2.4, 1.1, 1.1, 1.1, C.madera, { tile: 1.5, ry: 0.3 }); B.box('steel', -hw + 2.3, 0.6, hd - 1.8, 1.0, 1.2, 0.8, C.acero2, { tile: 2 }); }
    /* parapeto de azotea con aspilleras */
    var pa = o.parapeto === undefined ? 1.2 : o.parapeto, R = F[n];
    if (pa > 0) { var asp = []; for (var q = -hw + 3; q < hw - 2; q += 4.2) asp.push([q, q + 0.5, R + 0.55, R + 0.95]); var asz = []; for (q = -hd + 3; q < hd - 2; q += 4.2) asz.push([q, q + 0.5, R + 0.55, R + 0.95]);
      var pa2 = o.parapetoSolido ? [] : null;
      B.pared(-hw + 0.25, hd - 0.25, hw - 0.25, hd - 0.25, R, R + pa, 0.5, key, col, pa2 || asp, { c: 1 }); B.pared(-hw + 0.25, -hd + 0.25, hw - 0.25, -hd + 0.25, R, R + pa, 0.5, key, col, pa2 || asp, { c: 1 });
      B.pared(hw - 0.25, -hd + 0.25, hw - 0.25, hd - 0.25, R, R + pa, 0.5, key, col, pa2 || asz, { c: 1 }); B.pared(-hw + 0.25, -hd + 0.25, -hw + 0.25, hd - 0.25, R, R + pa, 0.5, key, col, pa2 || asz, { c: 1 }); }
    if (dd > 0) { B.remaches(-hw, H - 0.3, hd + 0.42, hw, H - 0.3, hd + 0.42, Math.round(w * 1.2), 0.05); B.remaches(-hw, 0.5, hd + 0.52, hw, 0.5, hd + 0.52, Math.round(w), 0.05); }
    if (o.nieve !== false) { B.nieve(0, R + 0.0, 0, w - 1.5, d - 1.5, { h: 0.18 }); B.nieve(0, R + pa, hd - 0.25, w - 0.2, 0.7); B.nieve(0, R + pa, -hd + 0.25, w - 0.2, 0.7); B.nieve(hw - 0.25, R + pa, 0, 0.7, d - 0.2); B.nieve(-hw + 0.25, R + pa, 0, 0.7, d - 0.2); }
    return { H: H, F: F, roof: R, w: w, d: d, hw: hw, hd: hd };
  }
  FK.edificio = edificio;
  reg('edificio', 'Volumen hueco con pisos, puertas, ventanas, escaleras interiores y parapeto. o.w,d,niveles,vent,puertas,pasaje', function (B, o) { return edificio(B, o); }, { w: 11, d: 11, niveles: [4.6, 4.4] });

  /* ---- cúpula giratoria ---- */
  function cupulaP(B, o) {
    o = o || {}; var r = o.r || 2.6, nm = o.nombre || 'cupula', nc = o.canones || o['cañones'] || 1, K = o.kh || 1, rb = o.calibre || 0.11, L = o.largo || 4.6, d = B.D, y0 = o.y0 || 0, hueca = !!o.hueca, sp = o.sep || (rb * 3.4 + 0.1);
    var colSh = o.col || 0x6a7076;
    /* barbeta fija (anillo de rodadura) */
    B.cyl('steel', 0, y0 + 0.3, 0, r * 1.1, 0.6, 0x45494e, { c: 0, seg: SEG(10, 14, 18) });
    if (hueca) B.ring(0, 0, r * 1.05, 0.5, y0 + 0.6 + 1.9 * K, y0, SEG(12, 16, 20), { }); else B.cc(0, 0, r * 1.02, y0 + 0.6 + 1.9 * K, y0, { pared: true });
    if (d > 0) { var gr = GEO.sph(5), nrv = d === 1 ? 14 : 26; for (var i = 0; i < nrv; i++) { var a = i / nrv * PI * 2; B.inst('steel', gr, sin(a) * r * 1.1, y0 + 0.5, cos(a) * r * 1.1, 0.11, 0.07, 0.11, 0, 0, 0, 0x2e3034); } }
    var Y = B.sub(nm, 0, y0 + 0.6, 0, 0);
    /* casco: tambor facetado + techo con chaflán, todo sin colisión (gira) */
    var seg = SEG(8, 10, 12);
    Y.cyl('steel', 0, 0.7 * K, 0, r, 1.4 * K, colSh, { c: 0, seg: seg, rt: 0.94, open: hueca }); Y.cyl('steel', 0, 1.55 * K, 0, r * 0.94, 0.32 * K, 0x4a4e53, { c: 0, seg: seg, rt: 0.78, open: hueca }); Y.cyl('steel', 0, 1.78 * K, 0, r * 0.74, 0.14, 0x5a5e63, { c: 0, seg: seg });
    Y.cyl('steel', 0, 0.06, 0, r * 0.99, 0.12, 0x3a3e42, { c: 0, seg: seg });
    if (hueca) { Y.cyl('steel', 0, 1.7 * K, 0, r * 0.88, 0.1, 0x3e4246, { c: 0, seg: seg }); }
    /* frente: mantelete blindado */
    Y.box('steel', 0, 1.0 * K, r * 0.92, r * 0.9 + 0.3, 0.9 * K, 0.5 * Math.min(2, K), 0x4c5056, { c: 0 }); Y.wedge('steel', 0, 1.55 * K, r * 0.9, r * 0.86, 0.5 * K, 0.6, 0x50545a, { c: 0, ry: 0 });
    /* escotilla, periscopios, anillos de remache en el casco */
    Y.cyl('steel', -r * 0.25, 1.92 * K, -r * 0.15, 0.42 * Math.min(2, K), 0.12, 0x6a6e72, { c: 0, seg: 10 }); Y.cyl('steel', -r * 0.25, 2.0 * K, -r * 0.15, 0.06, 0.1, 0x2a2c30, { c: 0, seg: 6 });
    Y.cyl('steel', r * 0.3, 2.05 * K, -r * 0.1, 0.05, 0.5, C.hierro, { c: 0, seg: 6 }); Y.box('luz', r * 0.3, 2.28 * K, -r * 0.1 + 0.05, 0.14, 0.08, 0.16, 0x8ab0c0, { c: 0, ao: 0 });
    if (d > 0) { var nr = d === 1 ? 18 : 30, g2 = GEO.sph(5); for (i = 0; i < nr; i++) { var aa = i / nr * PI * 2; Y.inst('steel', g2, sin(aa) * r * 0.99, 0.28 * K, cos(aa) * r * 0.99, 0.1, 0.07, 0.1, 0, 0, 0, 0x2a2c30); if (d > 1) Y.inst('steel', g2, sin(aa) * r * 0.97, 1.1 * K, cos(aa) * r * 0.97, 0.1, 0.07, 0.1, 0, 0, 0, 0x2a2c30); } }
    /* escalera de gato trasera */
    if (d > 0) { Y.box('steel', -0.25, 0.8, -r - 0.02, 0.05, 1.5, 0.05, 0x3a3c40, { c: 0 }); Y.box('steel', 0.25, 0.8, -r - 0.02, 0.05, 1.5, 0.05, 0x3a3c40, { c: 0 }); for (i = 0; i < (d > 1 ? 6 : 3); i++) Y.box('steel', 0, 0.2 + i * (d > 1 ? 0.28 : 0.55), -r - 0.02, 0.5, 0.04, 0.04, 0x4a4c50, { c: 0 }); }
    /* cañones: pivote de elevación en la muñonera */
    var E = Y.sub(nm + '_elev', 0, 1.05 * K, r * 1.05, 0), i2;
    for (i2 = 0; i2 < nc; i2++) {
      var ox = (i2 - (nc - 1) / 2) * sp * (nc === 4 ? 0.7 : 1), oy = nc === 4 && i2 > 1 ? 0.0 : 0, off = nc === 4 ? (i2 % 2 === 0 ? -0.25 : 0.25) : 0;
      if (nc === 4) { ox = (i2 % 2 ? 1 : -1) * sp * 0.8; oy = i2 > 1 ? sp * 0.8 : -sp * 0.2; }
      E.cyl('steel', ox, oy, L / 2 - 0.1, rb, L, 0x3c4044, { c: 0, rx: PI / 2, seg: SEG(8, 10, 14), jit: 0.05 });
      E.cyl('steel', ox, oy, 0.55, rb * 1.7, 1.1, 0x4a4e52, { c: 0, rx: PI / 2, seg: SEG(8, 10, 14) });
      E.cyl('steel', ox, oy, L - 0.05, rb * 1.45, 0.34, 0x30343a, { c: 0, rx: PI / 2, seg: SEG(8, 10, 12) });
      E.cyl('luz', ox, oy, L + 0.14, rb * 0.55, 0.04, 0x050608, { c: 0, rx: PI / 2, seg: 6, ao: 0 });
      if (d > 0) for (var bnd = 1; bnd <= 3; bnd++) E.cyl('steel', ox, oy, 1.1 + bnd * L * 0.2, rb * 1.22, 0.1, 0x6a5a40, { c: 0, rx: PI / 2, seg: SEG(8, 10, 12) });
      E.marker('boca' + i2, ox, oy, L + 0.2);
      if (o.aether) { var tg = GEO.torus(0.5, 0.06, 5, SEG(8, 10, 14)); for (var q = 0; q < 3; q++) E.inst('aether', tg, ox, oy, 1.6 + q * L * 0.25, rb * 3.2, rb * 3.2, rb * 3.2, 0, 0, 0, C.aether); }
    }
    if (nc > 1) E.box('steel', 0, 0, 0.35, (nc - 1) * sp + rb * 4, rb * 5, 0.5, 0x4a4e52, { c: 0 });
    return { pivote: nm };
  }
  reg('cupula', 'Cúpula giratoria de cañón (pivote yaw + elevación). o.nombre, o.cañones (1|2|4), o.calibre, o.largo, o.r', function (B, o) { return cupulaP(B, o); }, { nombre: 'cupula', canones: 2, r: 2.6 });
  FK.cupulaP = cupulaP;

  /* escalera de gato pegada a un muro (sin colisión: va al ras de la cara) */
  function escGato(B, x, z, h, ry, y0) {
    y0 = y0 || 0; B.push(x, y0, z, ry || 0); B.box('steel', -0.25, h / 2, 0, 0.05, h, 0.06, 0x3a3c40, { c: 0 }); B.box('steel', 0.25, h / 2, 0, 0.05, h, 0.06, 0x3a3c40, { c: 0 });
    var st = B.D === 2 ? 0.3 : B.D === 1 ? 0.5 : 1.0; for (var y = 0.3; y < h; y += st) B.box('steel', 0, y, 0.03, 0.5, 0.035, 0.035, 0x4a4c50, { c: 0 }); B.pop();
  }
  FK.escGato = escGato;

  /* ---- torre blindada ---- */
  reg('torre', 'Torre blindada con interior caminable. o.variante: mg | obs | senal | mando | art | aa | ferro', function (B, o) {
    var v = o.variante || 'mg', d = B.D, w = o.w || (v === 'ferro' ? 12 : 11), dp = o.d || (v === 'ferro' ? 13 : 11), nm = o.nombre || 'torre', E;
    E = edificio(B, { w: w, d: dp, niveles: o.niveles || [4.8, 4.4], vent: o.vent || 'mixto', col: o.col || C.conc, puertas: o.puertas || (v === 'ferro' ? [{ lado: '+z', a: 3.6, w: 2.2, h: 3, nivel: 0 }] : undefined), pasaje: v === 'ferro' ? { eje: 'x', ancho: 6, alto: 5.2 } : null, parapeto: v === 'senal' || v === 'obs' ? 1.1 : 1.3 });
    var R = E.roof, hw = E.hw, hd = E.hd, i;
    escGato(B, -hw + 1.5, hd + 0.45, E.H, 0, 0);
    if (d > 0) { B.remaches(-hw, E.F[1] + 0.2, hd + 0.52, hw, E.F[1] + 0.2, hd + 0.52, Math.round(w * 1.3), 0.05); }
    if (v === 'mg' && o.mgs === false) {
      /* azotea libre: las ametralladoras las pone la misión (MG 08 con servidores); sólo cajón y bandera */
      dib('bandera', B, { x: -hw + 1.0, y: R, z: hd - 1.0, h: 6.5, tipo: 'arg', w: 2.6 });
    } else if (v === 'mg') {
      /* las dos ametralladoras del frente miran a -z (al frente de la torre; en la Gran Muralla, la estepa) y la salida de la escalera
         queda libre: la escalera del último nivel llega a la azotea pegada a +z */
      for (i = -1; i <= 1; i += 2) { dib('ametralladora', B, { x: i * 2.6, y: R, z: -hd + 1.3, ry: PI }); sackLine(B, i * 2.6 - 1.0, -hd + 2.3, i * 2.6 + 1.0, -hd + 2.3, 2, { y: R, nieve: false }); dib('ametralladora', B, { x: hw - 1.3, y: R, z: i * 2.6, ry: PI / 2 }); }
      B.box('steel', hw - 2.4, R + 0.5, hd - 1.6, 1.3, 1.0, 1.0, C.acero2, { tile: 1.5, piso: true }); B.box('wood', hw - 2.4, R + 0.4, -0.2, 0.9, 0.8, 0.9, C.madera, { tile: 1.5, piso: true });
      dib('bandera', B, { x: -hw + 1.0, y: R, z: hd - 1.0, h: 6.5, tipo: 'arg', w: 2.6 });
    } else if (v === 'obs') {
      var cw = 3.0, ch = 3.0, hs = [[-0.7, 0.7, R, R + 2.1], [-2.6, -1.2, R + 0.9, R + 2.3], [1.2, 2.6, R + 0.9, R + 2.3]], hq = [[-2.6, 2.6, R + 0.9, R + 2.3]];
      B.pared(-cw, cw, cw, cw, R, R + ch, 0.4, 'steel', 0x50555a, hs, { marcos: true, piso: false }); B.pared(-cw, -cw, cw, -cw, R, R + ch, 0.4, 'steel', 0x50555a, hq, { marcos: true });
      B.pared(cw, -cw, cw, cw, R, R + ch, 0.4, 'steel', 0x50555a, hq, { marcos: true }); B.pared(-cw, -cw, -cw, cw, R, R + ch, 0.4, 'steel', 0x50555a, hq, { marcos: true });
      B.box('steel', 0, R + ch + 0.15, 0, cw * 2 + 0.9, 0.3, cw * 2 + 0.9, 0x44484c, { tile: 2 }); B.cone('steel', 0, R + ch + 1.1, 0, cw * 1.55, 1.6, 0x4c5056, { seg: 4, ry: PI / 4 }); B.nieve(0, R + ch + 0.3, 0, cw * 2 + 0.4, cw * 2 + 0.4);
      B.box('steel', 0, R + 0.9, 0, 1.2, 1.0, 0.8, 0x3a3e42, { tile: 1.5 });
      for (i = -1; i <= 1; i++) dib('periscopio', B, { x: i * 1.8, y: R + ch + 0.5, z: i === 0 ? -0.5 : 1.0, h: 1.6 });
      B.cyl('steel', 0, R + ch + 1.75, 0, 0.12, 4.0, 0x2e3034, { c: 0, rz: PI / 2, seg: 8 }); B.box('steel', -2.1, R + ch + 1.75, 0, 0.4, 0.4, 0.4, 0x3c4044, { c: 0 }); B.box('steel', 2.1, R + ch + 1.75, 0, 0.4, 0.4, 0.4, 0x3c4044, { c: 0 }); B.cyl('steel', 0, R + ch + 1.3, 0, 0.1, 0.9, C.hierro, { c: 0 });
      dib('bandera', B, { x: 0, y: R + ch + 1.9, z: 0, h: 5, tipo: 'arg', w: 2.4 });
    } else if (v === 'senal') {
      var Hm = 14, nb = d === 0 ? 3 : 6, ly = [], k, corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      corners.forEach(function (c) { B.tube('steel', [[c[0] * 1.2, R, c[1] * 1.2], [c[0] * 0.28, R + Hm, c[1] * 0.28]], 0.07, 0x5a5e62, { rad: 5 }); });
      for (k = 1; k <= nb; k++) { var t = k / (nb + 0.5), yy = R + Hm * t, s2 = 1.2 + (0.28 - 1.2) * t; for (var c2 = 0; c2 < 4; c2++) { var a = corners[c2], b2 = corners[(c2 + 1) % 4]; B.tube('steel', [[a[0] * s2, yy, a[1] * s2], [b2[0] * s2, yy, b2[1] * s2]], 0.035, 0x4a4e52, { rad: 4 }); if (d > 0) B.tube('steel', [[a[0] * s2, yy, a[1] * s2], [b2[0] * (s2 * 0.9), yy + Hm / (nb + 0.5) * 0.9, b2[1] * (s2 * 0.9)]], 0.025, 0x4a4e52, { rad: 4 }); } }
      B.cb(0, 0, 2.6, 2.6, R + 3, R, { pared: true });
      for (k = 0; k < 3; k++) { B.box('steel', 0, R + 9 + k * 1.6, 0, 4.2 - k * 0.8, 0.08, 0.08, 0x3c4044, { c: 0 }); B.cyl('steel', -(2.1 - k * 0.4), R + 9 + k * 1.6, 0, 0.05, 0.3, 0xcfd2c8, { c: 0, seg: 5 }); B.cyl('steel', (2.1 - k * 0.4), R + 9 + k * 1.6, 0, 0.05, 0.3, 0xcfd2c8, { c: 0, seg: 5 }); }
      B.sph('steel', 1.7, R + 6.5, 0.9, 0.7, 0x9a9ea2, { c: 0 }); B.box('luz', 0, R + Hm + 0.5, 0.3, 0.5, 0.4, 0.4, 0xffe8a0, { c: 0, ao: 0 }); B.box('steel', 0, R + Hm + 0.5, 0, 0.7, 0.5, 0.45, 0x2e3034, { c: 0 });
      corners.forEach(function (c) { B.tube('steel', [[c[0] * 0.28, R + Hm - 0.3, c[1] * 0.28], [c[0] * (hw - 0.8), R + 1.2, c[1] * (hd - 0.8)]], 0.02, 0x2a2a2a, { rad: 3 }); });
      B.box('steel', hw - 2.2, R + 1.2, -hd + 2.0, 2.6, 2.4, 2.6, C.acero2, { tile: 2, piso: true }); dib('bandera', B, { x: -hw + 1, y: R, z: hd - 1, h: 6, tipo: 'arg', w: 2.4 });
    } else if (v === 'mando') {
      var hs2 = [[-0.7, 0.7, R, R + 2.1], [-3.0, -1.3, R + 0.9, R + 2.2], [1.3, 3.0, R + 0.9, R + 2.2]];
      B.pared(-3.8, 2.5, 3.8, 2.5, R, R + 2.9, 0.4, 'conc', 0x7a7872, hs2, { marcos: true }); B.pared(-3.8, -2.5, 3.8, -2.5, R, R + 2.9, 0.4, 'conc', 0x7a7872, [[-3.0, 3.0, R + 0.9, R + 2.2]], { marcos: true });
      B.pared(-3.8, -2.5, -3.8, 2.5, R, R + 2.9, 0.4, 'conc', 0x7a7872, null, {}); B.pared(3.8, -2.5, 3.8, 2.5, R, R + 2.9, 0.4, 'conc', 0x7a7872, [[-1.5, 1.5, R + 0.9, R + 2.2]], { marcos: true });
      B.box('steel', 0, R + 3.1, 0, 8.6, 0.4, 5.8, 0x4a4e52, { tile: 2 }); B.nieve(0, R + 3.3, 0, 8.4, 5.6); B.box('wood', 0, R + 0.5, 0, 2.6, 1.0, 1.2, C.madera, { tile: 1.5, piso: true });
      dib('bandera', B, { x: hw - 1.0, y: R, z: hd - 1.0, h: 9, tipo: 'arg', w: 3.4 }); dib('bandera', B, { x: -hw + 1.0, y: R, z: hd - 1.0, h: 9, tipo: 'cruz', w: 3.0 });
      B.tube('steel', [[0, R + 3.3, 0], [0, R + 8, 0]], 0.05, 0x9a9ea2, { rad: 4 }); B.box('steel', 0, R + 7.2, 0, 2.2, 0.06, 0.06, 0x9a9ea2, { c: 0 });
    } else if (v === 'art') {
      cupulaP(B, { r: 3.1, y0: R, nombre: nm, canones: 1, calibre: 0.13, largo: 5.6, col: 0x68707a, aether: false });
      /* el cajón iba en la salida de la escalera a la azotea (-x,+z) y trababa al jugador: va a la esquina -x,-z */
      B.box('wood', -hw + 1.8, R + 0.4, -hd + 1.8, 1.0, 0.8, 1.0, C.madera, { tile: 1.5, piso: true }); B.box('steel', hw - 1.8, R + 0.45, hd - 1.8, 1.0, 0.9, 1.4, C.acero2, { tile: 1.5, piso: true });
    } else if (v === 'aa') {
      cupulaP(B, { r: 3.1, y0: R, nombre: nm, canones: 4, calibre: 0.075, largo: 3.9, sep: 0.34, col: 0x4c5156 });
      B.cyl('steel', hw - 1.6, R + 0.5, -hd + 1.6, 0.55, 1.0, C.acero2, { seg: 10, piso: true }); B.cyl('luz', hw - 1.6, R + 1.12, -hd + 1.6, 0.46, 0.2, 0xe8f0ff, { c: 0, ao: 0 });
      dib('ametralladora', B, { x: -hw + 1.6, y: R, z: -hd + 1.6, k: 1 });
    } else if (v === 'ferro') {
      for (var q = -1; q <= 1; q += 2) B.box('steel', 0, 0.13, 0, 0.1, 0.12, hw * 2 + 14, 0x5a4a40, { c: 0, ao: 0 });
      B.box('steel', -0.72, 0.1, 0, 0.08, 0.1, w + 14, 0x6a6a6e, { c: 0, ao: 0, ry: 0 }); B.box('steel', 0.72, 0.1, 0, 0.08, 0.1, w + 14, 0x6a6a6e, { c: 0, ao: 0 });
      /* (los rieles corren en el eje x: giro 90 grados) */
      B.cyl('steel', 0, R + 3, 0, 0.07, 6, 0x6a6e72, { c: 0, seg: 6 }); B.box('luz', 0, R + 5.8, 0.15, 0.3, 0.3, 0.2, 0xff7040, { c: 0, ao: 0 }); B.box('steel', 0, R + 5.2, 0, 1.6, 0.06, 0.06, 0x3c4044, { c: 0 });
      dib('bandera', B, { x: hw - 1, y: R, z: hd - 1, h: 6, tipo: 'arg', w: 2.4 });
    }
    return E;
  }, { variante: 'mg' });

  /* ---- casamata ---- */
  reg('casamata', 'Búnker de hormigón con aspilleras, glacis y puerta trasera. o.cupula (nombre) o o.nido; o.w, o.d', function (B, o) {
    /* la puerta va en el rincón libre al pie de la escalera interior (pared -z, la escalera sube hacia +x):
       centrada caía sobre los peldaños altos y el búnker quedaba cerrado */
    var w = o.w || 9, dp = o.d || 7, E = edificio(B, { w: w, d: dp, niveles: [o.h || 3.4], th: 1.2, vent: { '+z': 'aspilleras', '+x': 'aspilleras', '-x': 'aspilleras' }, puertas: [{ lado: '-z', a: -w / 2 + 2.55, w: 1.2, h: 2.3, nivel: 0 }], parapeto: o.cupula ? 0.5 : 0.9, contrafuertes: true, col: o.col || 0x85837d });
    B.wedge('conc', 0, 0.55, E.hd + 1.4, w - 0.6, 1.1, 2.0, 0x7a7872, { ry: 0 });
    var R = E.roof;
    if (o.cupula) cupulaP(B, { r: min(w, dp) * 0.34, y0: R, nombre: o.cupula === true ? 'cupula' : o.cupula, canones: o.canones || 1, calibre: 0.1, largo: 3.6 });
    else if (o.nido !== false) { sackLine(B, -1.6, 0.6, 1.6, 0.6, 2, { y: R, nieve: true }); dib('ametralladora', B, { x: 0, y: R, z: 1.4 }); }
    escGato(B, E.hw + 0.05, 0, E.H, -PI / 2, 0);
    return E;
  }, { cupula: false });

  /* ---- gran torre del cañón de 380 mm ---- */
  reg('granTorre', 'Gran torre del cañón doble C.A.D. 380/95: base escalonada, cúpula con dos caños y conductos de aether (res.emisivos). o.base:false = sólo barbeta y cúpula', function (B, o) {
    var d = B.D, y = 0, i, nm = o.nombre || 'martin', col = 0x8a8882;
    if (o.base !== false) {
      B.tbox('conc', 0, 4.25, 0, 38, 32, 34, 28, 8.5, col, { tile: 5, piso: true });
      B.box('conc', 0, 12.0, 0, 30, 7, 24, 0x817f79, { tile: 5, pared: true }); B.box('steel', 0, 15.15, 0, 30.6, 0.7, 24.6, 0x4a4e52, { tile: 3, pared: true }); B.box('steel', 0, 8.9, 0, 30.6, 0.8, 24.6, 0x4a4e52, { tile: 3, pared: true });
      B.cyl('conc', 0, 18.0, 0, 10.5, 5, 0x7d7b75, { seg: SEG(8, 8, 12), pared: true, tile: 5 }); B.cyl('steel', 0, 20.9, 0, 11.2, 0.8, 0x494d52, { seg: SEG(8, 8, 12), piso: true });
      for (var s = -1; s <= 1; s += 2) for (i = -2; i <= 2; i++) { if (d === 0 && (i === -2 || i === 2)) continue; B.box('luz', i * 5.6, 12.0, s * 12.04, 3.2, 0.75, 0.06, 0xffc870, { c: 0, ao: 0 }); B.box('luz', s * 15.04, 12.0, i * 4.4, 0.06, 0.75, 2.6, 0xffc870, { c: 0, ao: 0 }); }
      B.nieve(0, 15.5, 0, 28, 22, { h: 0.5 }); B.nieve(0, 8.5, 0, 14, 4, { h: 0.3 });
      /* escalera al techo de la base y descanso */
      var sl = Math.ceil(8.5 / 0.45) * 0.9; B.stairs(-10, 14 + sl / 2 + 1.2, 3.2, sl, 0, 8.5, 'z', -1, 'conc', 0x6e6c66, { hueco: false }); B.box('conc', -10, 8.5 - 0.3, 15.2, 3.2, 0.6, 2.8, 0x6e6c66, { piso: true }); B.baranda(-11.7, 14.4, -11.7, 14 + sl + 1.2, 0, 1.1); B.baranda(-8.3, 14.4, -8.3, 14 + sl + 1.2, 0, 1.1);
      B.baranda(-19, -16, 19, -16, 8.5, 1.1); B.baranda(19, -16, 19, 16, 8.5, 1.1); B.baranda(-19, 16, -11.8, 16, 8.5, 1.1); B.baranda(-8.2, 16, 19, 16, 8.5, 1.1); B.baranda(-19, -16, -19, 16, 8.5, 1.1);
      for (i = -1; i <= 1; i += 2) { B.wedge('conc', i * 18, 2.0, 15.5, 5, 4, 4, 0x77756f, { ry: 0 }); B.wedge('conc', i * 18, 2.0, -15.5, 5, 4, 4, 0x77756f, { ry: PI }); B.wedge('conc', 20.5, 2.0, i * 13, 4, 4, 5, 0x77756f, { ry: PI / 2 }); B.wedge('conc', -20.5, 2.0, i * 13, 4, 4, 5, 0x77756f, { ry: -PI / 2 }); }
      escGato(B, 6, 12.1, 7, 0, 8.5); escGato(B, 15.1, -5, 7, PI / 2, 8.5);
      /* cámaras de condensación de aether sobre la base y conductos */
      for (i = -1; i <= 1; i += 2) { B.cyl('steel', i * 12, 8.9 + 0.2, 8, 1.15, 0.4, 0x3a3e42, { seg: 10, pared: true }); B.cyl('aether', i * 12, 11, 8, 0.9, 4.2, C.aether, { seg: SEG(8, 10, 12), ao: 0, jit: 0, c: 1, pared: true }); B.cyl('steel', i * 12, 13.2, 8, 1.15, 0.4, 0x3a3e42, { seg: 10, c: 0 }); }
      var cx = [[-15.6, -12.5], [15.6, -12.5], [15.6, 12.5], [-15.6, 12.5]];
      cx.forEach(function (c, k) { var pts = [[c[0], 0.6, c[1]], [c[0], 3, c[1]], [c[0] * 0.96, 4.5, c[1] * 1.0], [c[0], 6, c[1]], [c[0], 15.6, c[1]]]; B.tube('aether', pts, 0.13, C.aether, { rad: 5 }); });
      B.tube('aether', [[-12, 13.4, 8], [-12, 15.7, 8], [-6, 15.9, 6], [0, 17, 0], [0, 21.2, 0]], 0.13, C.aether, { rad: 5 }); B.tube('aether', [[12, 13.4, 8], [12, 15.7, 8], [6, 15.9, 6], [0, 17, 0]], 0.13, C.aether, { rad: 5 });
      var tg = GEO.torus(0.5, 0.025, 5, SEG(10, 14, 20)); for (i = 0; i < 3; i++) B.inst('aether', tg, 0, 16.2 + i * 1.8, 0, 21.4, 21.4, 21.4, PI / 2, 0, 0, C.aether);
      if (d > 0) { B.remaches(-15, 15.15, 12.5, 15, 15.15, 12.5, 40, 0.07); B.remaches(-15, 8.9, 12.5, 15, 8.9, 12.5, 40, 0.07); B.remaches(-15, 15.15, -12.5, 15, 15.15, -12.5, 40, 0.07); }
      y = 21.3;
      /* pararrayos con chispa */
      for (i = -1; i <= 1; i += 2) { B.cyl('steel', i * 9.5, y + 3.5, -2, 0.08, 7, 0x6a6e72, { c: 0, seg: 5 }); B.sph('aether', i * 9.5, y + 7.1, -2, 0.22, C.aether, { c: 0, ao: 0 }); }
    }
    cupulaP(B, { r: 7.2, y0: y, kh: 3.2, nombre: nm, canones: 2, calibre: 0.55, largo: 21, sep: 2.5, col: 0x6a7076, aether: true, hueca: !!o.hueca });
    return { y: y };
  }, { base: true });

  /* ---- muro ---- */
  reg('muro', 'Muro de hormigón con contrafuertes, parapeto con aspilleras, pasarela, nieve y alambre. Corre en +x, o.L largo, o.h alto, o.th grosor. Cara enemiga = -z', function (B, o) {
    var L = o.L || 40, h = o.h || 9, th = o.th || 6, d = B.D, col = o.col || 0x85837d, i, hz = th / 2;
    B.box('conc', L / 2, h / 2, 0, L, h, th, col, { tile: 5, piso: true });
    B.wedge('conc', L / 2, 1.2, -hz - 0.8, L, 2.4, 1.6, 0x7a7872, { ry: PI });
    var asp = []; for (i = 3; i < L - 2; i += 9) asp.push([i, i + 0.5, h + 0.5, h + 0.95]);
    B.pared(0, -hz + 0.3, L, -hz + 0.3, h, h + 1.3, 0.6, 'conc', 0x8e8c86, asp, { c: 1 });
    var sLen = Math.ceil(h / 0.45) * 0.8, gaps = (o.escaleras || []).map(function (xs) { return [xs + sLen / 2 - 4.6, xs + sLen / 2 + 0.7]; }).sort(function (a, b) { return a[0] - b[0]; });
    /* baranda interior por tramos: queda abierta en la llegada de cada escalera (o.baranda:false para empalmes en esquina) */
    if (o.baranda !== false) { var bx = 0; gaps.forEach(function (g) { if (g[0] > bx + 0.3) B.baranda(bx, hz - 0.15, g[0], hz - 0.15, h, 1.1, undefined, { c: 1 }); bx = Math.max(bx, g[1]); }); if (L > bx + 0.3) B.baranda(bx, hz - 0.15, L, hz - 0.15, h, 1.1, undefined, { c: 1 }); }
    /* banqueta de tiro: escalón de 0.4 m al pie del parapeto para asomarse y disparar por encima (o.banqueta) */
    if (o.banqueta) { B.box('conc', L / 2, h + 0.2, -hz + 1.0, L, 0.4, 0.8, 0x7c7a74, { tile: 3, step: true, piso: true }); if (B.D > 0) B.box('steel', L / 2, h + 0.41, -hz + 1.38, L, 0.03, 0.06, 0x46494e, { c: 0 }); }
    var nearStair = function (x) { return (o.escaleras || []).some(function (xs) { return Math.abs(x - xs) < sLen / 2 + 1.4; }); };
    for (i = 7; i < L - 3; i += 14) { if (nearStair(i)) continue; B.box('conc', i, (h - 0.3) / 2, hz + 1.3, 1.8, h - 0.3, 2.6, 0x7e7c76, { tile: 4, pared: true }); B.wedge('conc', i, 2.0, hz + 3.3, 1.8, 4, 1.4, 0x7a7872, { ry: 0 }); B.box('steel', i, h - 0.2, hz + 1.3, 2.0, 0.2, 2.8, 0x46494e, { c: 0 }); }
    if (d > 0) { B.remaches(0, h + 0.1, -hz - 0.02, L, h + 0.1, -hz - 0.02, Math.round(L * 0.9), 0.05); B.remaches(0, 2.4, -hz - 1.6, L, 2.4, -hz - 1.6, Math.round(L * 0.5), 0.06); }
    B.nieve(L / 2, h, 0, L - 0.6, th - 1.2, { h: 0.16 }); B.nieve(L / 2, h + 1.3, -hz + 0.3, L, 0.8, {});
    if (o.alambre !== false) dib('alambrada', B, { x: 0, y: h + 1.3, z: -hz - 0.1, L: L, filas: 1, c: 0, piquetes: false, alto: 0.9 });
    if (o.escaleras) o.escaleras.forEach(function (xs) { var len = Math.ceil(h / 0.45) * 0.8; B.stairs(xs, hz + 0.9, 1.8, len, 0, h, 'x', 1, 'conc', 0x6e6c66, {}); B.baranda(xs - len / 2, hz + 1.9, xs + len / 2, hz + 1.9, 0, 1.0); });
  }, { L: 40, h: 9, th: 6 });

  /* ---- alambrada ---- */
  reg('alambrada', 'Alambrada de púas en espiral (concertina) con piquetes. Corre en +x. o.L, o.filas (1|2), o.alto, o.c:0 sin colisión', function (B, o) {
    var L = o.L || 12, d = B.D, filas = o.filas || 2, hh = o.alto || 1.15, i;
    if (o.piquetes !== false) for (i = 0; i <= L / 2.4; i++) { var px = min(L, i * 2.4); B.cyl('steel', px, hh * 0.7, 0, 0.03, hh * 1.4, 0x3a3c40, { c: 0, seg: 5 }); if (d > 0) { B.box('steel', px, hh * 1.05, 0, 0.04, hh * 0.9, 0.04, 0x3a3c40, { c: 0, rx: 0.7 }); B.box('steel', px, hh * 1.05, 0, 0.04, hh * 0.9, 0.04, 0x3a3c40, { c: 0, rx: -0.7 }); } }
    var rows = filas === 1 ? [[0, hh * 0.5]] : [[-0.4, hh * 0.45], [0.4, hh * 0.45], [0, hh * 1.05]];
    if (d === 0) rows.forEach(function (r) { B.put('wire', GEO.quad(), L / 2, r[1], r[0], L, hh * 0.9, 1, 0, 0, 0, 0x9a9a98, { jit: 0, ao: 0, tile: 1 }); B.put('wire', GEO.quad(), L / 2, r[1], r[0], L, hh * 0.9, 1, 0, 0, 0, 0x9a9a98, { jit: 0, ao: 0, tile: 1, rx: 0 }); });
    else { var g = GEO.torus(0.5, d === 1 ? 0.02 : 0.014, 3, d === 1 ? 8 : 10), sp = d === 1 ? 1.8 : 0.7; rows.forEach(function (r) { for (var x = 0.2; x < L; x += sp) B.inst('steel', g, x, r[1], r[0], hh * 0.95, hh * 0.95, hh * 0.95, 0, PI / 2 + (B.r() - 0.5) * 0.25, (B.r() - 0.5) * 0.2, 0x8c8c8a); }); }
    if (o.c !== 0) B.cb(L / 2, 0, L, filas === 1 ? 0.8 : 1.5, hh * 1.2, 0, {});
  }, { L: 12, filas: 2 });

  /* ---- caballos de frisa ---- */
  reg('frisa', 'Caballos de frisa en línea (cada unidad 2.4 m). o.n', function (B, o) {
    var n = o.n || 3, i, d = B.D;
    for (i = 0; i < n; i++) { var x = i * 2.5 + 1.2; B.box('wood', x, 0.62, 0, 2.4, 0.14, 0.14, 0x4a3a2a, { c: 0 });
      for (var k = 0; k < (d === 0 ? 2 : 4); k++) { var a = k * (d === 0 ? PI / 2 : PI / 4); B.box('wood', x - 0.7, 0.62, 0, 0.1, 1.5, 0.1, 0x4a3a2a, { c: 0, rx: a }); B.box('wood', x + 0.7, 0.62, 0, 0.1, 1.5, 0.1, 0x4a3a2a, { c: 0, rx: a }); }
      if (d > 0) { B.cone('steel', x - 0.7, 1.36, 0, 0.07, 0.22, 0x3a3c40, { seg: 4 }); B.cone('steel', x + 0.7, 1.36, 0, 0.07, 0.22, 0x3a3c40, { seg: 4 }); B.cone('steel', x - 0.7, 0.62 - 0.74, 0, 0.0001, 0.001, 0x3a3c40); }
      B.cb(x, 0, 2.4, 1.5, 1.5, 0, {}); }
  }, { n: 3 });

  /* ---- anticarro ---- */
  reg('anticarro', 'Dientes de dragón (tres filas escalonadas) y erizos de acero. o.n dientes por fila, o.erizos', function (B, o) {
    var n = o.n || 6, i, r;
    for (r = 0; r < 3; r++) for (i = 0; i < n; i++) B.tbox('conc', i * 1.15 + (r % 2) * 0.57, 0.5 + 0.0, r * 1.0, 1.0, 1.0, 0.25, 0.25, 1.05, 0x7d7b75, { tile: 2, jit: 0.2, pared: true });
    for (i = 0; i < (o.erizos === undefined ? 3 : o.erizos); i++) { var x = i * 1.6 + 0.8, z = -2.1; B.box('steel', x, 0.75, z, 1.7, 0.16, 0.16, 0x4a4e52, { c: 0, ry: 0.4 }); B.box('steel', x, 0.75, z, 0.16, 1.7, 0.16, 0x4a4e52, { c: 0, ry: 0.4 }); B.box('steel', x, 0.75, z, 0.16, 0.16, 1.7, 0x4a4e52, { c: 0, ry: 0.4 }); B.cb(x, z, 1.3, 1.3, 1.5, 0, {}); }
  }, { n: 6 });

  /* ---- foso ---- */
  reg('foso', 'Foso: canal helado entre dos parapetos de hormigón con estacas. Corre en +x. o.L, o.w ancho interior, o.gap [a,b] paso sobre el canal', function (B, o) {
    var L = o.L || 20, w = o.w || 5, d = B.D, gap = o.gap, i;
    function lip(z, a, b) { B.box('conc', (a + b) / 2, 0.65, z, b - a, 1.3, 0.9, 0x7a7872, { tile: 3, pared: true }); B.nieve((a + b) / 2, 1.3, z, b - a, 0.8); }
    [-1, 1].forEach(function (s) { if (gap) { lip(s * (w / 2 + 0.45), 0, gap[0]); lip(s * (w / 2 + 0.45), gap[1], L); } else lip(s * (w / 2 + 0.45), 0, L); });
    B.put('hielo', GEO.box(), L / 2, 0.035, 0, L, 0.07, w, 0, 0, 0, 0xc8dcea, { tile: 4, ao: 0, jit: 0.04 });
    var sp = d === 0 ? 3.2 : 1.7; for (var x = 1.0; x < L; x += sp) for (var z = -w / 2 + 0.9; z < w / 2 - 0.5; z += sp) { if (gap && x > gap[0] - 0.6 && x < gap[1] + 0.6) continue; B.cone('wood', x, 0.5, z, 0.1, 1.0, 0x5a4026, { seg: 5 }); B.cb(x, z, 0.28, 0.28, 0.95, 0, {}); }
  }, { L: 20, w: 5 });

  /* ---- trinchera ---- */
  reg('trinchera', 'Trinchera con parapetos de sacos, tablones y escalón de tirador. Corre en +x. o.L, o.w ancho interior', function (B, o) {
    var L = o.L || 20, w = o.w || 1.8, d = B.D, i, hw = w / 2 + 0.45;
    sackLine(B, 0, -hw, L, -hw, 3, { th: 0.9 }); sackLine(B, 0, hw, L, hw, 3, { th: 0.9 });
    B.put('wood', GEO.box(), L / 2, 0.04, 0, L, 0.08, w, 0, 0, 0, 0x6a5238, { tile: 1.5, ao: 0, jit: 0.05 });
    B.box('wood', L / 2, 0.17, hw - 0.9, L - 0.3, 0.34, 0.5, 0x5e4630, { tile: 1.5, c: 1 });
    for (i = 1.2; i < L; i += 2.4) { B.box('wood', i, 0.6, -hw + 0.55, 0.14, 1.2, 0.14, 0x4a3a28, { c: 0 }); B.box('wood', i, 0.6, hw - 0.55, 0.14, 1.2, 0.14, 0x4a3a28, { c: 0 }); }
    for (i = 4; i < L - 2; i += 8) { B.box('wood', i, 0.3, -hw + 0.9, 0.9, 0.6, 0.6, C.madera, { tile: 1.5, ry: 0.2 }); }
    if (d > 1) for (i = 3; i < L - 2; i += 9) dib('periscopio', B, { x: i, y: 1.2, z: -hw, h: 0.9 });
  }, { L: 20 });

  /* ---- postes con cadena ---- */
  reg('postesCadena', 'Dos postes de hormigón con argolla y cadena colgante en catenaria, eslabón por eslabón. Corre en +x. o.L, o.h, o.sag', function (B, o) {
    var L = o.L || 8, h = o.h || 2.8, sag = o.sag === undefined ? 0.1 * L : o.sag, d = B.D, i, yTop = h - 0.35;
    [0, L].forEach(function (x) { B.tbox('conc', x, h / 2, 0, 1.1, 1.1, 0.8, 0.8, h, 0x85837d, { tile: 2, pared: true }); B.box('conc', x, h + 0.1, 0, 1.0, 0.2, 1.0, 0x6e6c66, { c: 0 }); B.nieve(x, h + 0.2, 0, 0.9, 0.9);
      B.put('steel', GEO.torus(0.5, 0.1, 5, 10), x + (x === 0 ? 0.52 : -0.52), yTop, 0, 0.7, 0.7, 0.7, 0, PI / 2, 0, 0x3a3c40, {}); });
    var pitch = 0.3, tl = 0; var pts = [], N = 40; for (i = 0; i <= N; i++) { var t = i / N; pts.push([0.52 + (L - 1.04) * t, yTop - sag * 4 * t * (1 - t)]); }
    for (i = 1; i < pts.length; i++) tl += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    var nl = max(4, Math.round(tl / (d === 0 ? 0.5 : pitch))), gH = GEO.torus(0.5, 0.17, d === 0 ? 4 : 6, d === 0 ? 8 : 10), gV = gm('torusV' + d, function () { var g = GEO.torus(0.5, 0.17, d === 0 ? 4 : 6, d === 0 ? 8 : 10).clone(); g.rotateX(PI / 2); return g; });
    var acc = 0, seg = 1, k, minY = 1e9, maxY = -1e9;
    for (k = 0; k < nl; k++) { var target = (k + 0.5) / nl * tl; while (seg < pts.length - 1 && acc + Math.hypot(pts[seg][0] - pts[seg - 1][0], pts[seg][1] - pts[seg - 1][1]) < target) { acc += Math.hypot(pts[seg][0] - pts[seg - 1][0], pts[seg][1] - pts[seg - 1][1]); seg++; }
      var a = pts[seg - 1], b = pts[seg], sl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = max(0, min(1, (target - acc) / sl)), x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      var s = (tl / nl) * 1.28; B.inst('steel', k % 2 ? gV : gH, x, y, 0, s, s * 0.7, s * 0.7, 0, 0, ang, 0x3c3a38); minY = min(minY, y); maxY = max(maxY, y); }
    if (minY < 2.2 && o.c !== 0) { for (var q = 0; q < 4; q++) { var xa = 0.52 + (L - 1.04) * q / 4, xb = 0.52 + (L - 1.04) * (q + 1) / 4, ya = yTop - sag * 4 * (q / 4) * (1 - q / 4), yb = yTop - sag * 4 * ((q + 1) / 4) * (1 - (q + 1) / 4);
      B.cb((xa + xb) / 2, 0, xb - xa, 0.4, max(ya, yb) + 0.3, min(ya, yb) - 0.3, { pared: true }); } }
  }, { L: 8 });

  /* ---- escalera y rampa ---- */
  reg('escalera', 'Escalera recta con barandas, sube hacia +x. o.h altura, o.w ancho', function (B, o) {
    var h = o.h || 3, w = o.w || 2, len = Math.ceil(h / 0.45) * (o.huella || 0.8); B.stairs(len / 2, 0, w, len, 0, h, 'x', 1, 'conc', 0x77746e, {});
    B.baranda(0, w / 2 + 0.05, len, w / 2 + 0.05, 0, 1.0); B.baranda(0, -w / 2 - 0.05, len, -w / 2 - 0.05, 0, 1.0);
    // las barandas siguen la pendiente: se acompañan con un pasamanos inclinado
    B.seg('steel', 0, w / 2 + 0.05, len, w / 2 + 0.05, 0, 0.05, 0.05, 0x55585c, { c: 0, ry: 0 });
  }, { h: 3, w: 2 });
  reg('rampa', 'Rampa en cuña; la colisión son escalones de 0.35 m. Sube hacia +x. o.h, o.len, o.w', function (B, o) {
    var h = o.h || 1.4, len = o.len || 6, w = o.w || 3; B.wedge('conc', len / 2, h / 2, 0, w, h, len, 0x7a7872, { ry: -PI / 2 + PI, step: true });
  }, { h: 1.4, len: 6 });

  /* ---- galería / túnel ---- */
  reg('tunel', 'Galería de hormigón con nervaduras, lámparas, cañerías y vía opcional. Corre en +x, o.L, o.w interior, o.h alto, o.gaps {l:[[a,b]],r:[[a,b]]}, o.riel', function (B, o) {
    var L = o.L || 30, w = o.w || 5.4, h = o.h || 4.2, th = 1.0, d = B.D, gp = o.gaps || {}, col = o.col || 0x7d7b75, i, mkh = function (a) { return (a || []).map(function (g) { return [g[0], g[1], 0, h]; }); };
    B.pared(0, -w / 2 - th / 2, L, -w / 2 - th / 2, 0, h + 0.8, th, 'conc', col, mkh(gp.l), {}); B.pared(0, w / 2 + th / 2, L, w / 2 + th / 2, 0, h + 0.8, th, 'conc', col, mkh(gp.r), {});
    B.box('conc', L / 2, h + 0.4, 0, L, 0.8, w + 2 * th, 0x716f69, { tile: 4, piso: true });
    B.put('steel', GEO.box(), L / 2, 0.025, 0, L, 0.05, w, 0, 0, 0, 0x34383c, { tile: 3, ao: 0, jit: 0.04 });
    for (i = 3; i < L - 1; i += 6) { B.put('luz', GEO.box(), i, h - 0.08, -w * 0.22, 0.6, 0.08, 0.25, 0, 0, 0, 0xffd890, { ao: 0 }); B.put('luz', GEO.box(), i, h - 0.08, w * 0.22, 0.6, 0.08, 0.25, 0, 0, 0, 0xffd890, { ao: 0 }); if (d > 0) B.put('conc', GEO.box(), i + 3, h - 0.2, 0, 0.5, 0.4, w, 0, 0, 0, 0x6a6862, { c: 0, tile: 2 }); }
    if (d > 0) { B.tube('steel', [[0.1, h - 0.3, -w / 2 + 0.25], [L - 0.1, h - 0.3, -w / 2 + 0.25]], 0.09, 0x3a3c40, { rad: 6 }); B.tube('steel', [[0.1, h - 0.55, w / 2 - 0.25], [L - 0.1, h - 0.55, w / 2 - 0.25]], 0.06, 0x7a4a30, { rad: 5 }); }
    B.nieve(L / 2, h + 0.8, 0, L, w + 2 * th, { h: 0.3 });
    if (o.riel) { var gs = GEO.box(); B.box('steel', L / 2, 0.1, -0.72, L, 0.1, 0.09, 0x6a6a6e, { c: 0, ao: 0 }); B.box('steel', L / 2, 0.1, 0.72, L, 0.1, 0.09, 0x6a6a6e, { c: 0, ao: 0 }); for (i = 0.4; i < L; i += 0.85) B.inst('wood', gs, i, 0.05, 0, 0.2, 0.08, 2.0, 0, 0, 0, 0x4a3828); }
  }, { L: 30, w: 5.4 });

  /* ---- portal ---- */
  reg('portal', 'Portal fortificado: pilonos con estandartes de cruz, dintel con rótulo, portón de dos hojas (pivotes puertaI/puertaD). Eje +z hacia el exterior. o.w, o.h, o.abierto, o.texto', function (B, o) {
    var W = o.w || 8, H = o.h || 6.5, P = o.prof || 7, pw = 5.5, hw = W / 2, d = B.D, i, col = 0x85837d, ph = H + 6;
    [-1, 1].forEach(function (s) { var cx = s * (hw + pw / 2); B.tbox('conc', cx, ph / 2, 0, pw + 1.2, P + 1, pw, P - 0.4, ph, col, { tile: 5, pared: true }); B.box('steel', cx, ph + 0.15, 0, pw + 0.4, 0.4, P + 0.2, 0x4a4e52, { tile: 3, pared: true }); B.nieve(cx, ph + 0.35, 0, pw, P - 0.4);
      B.box('conc', cx, ph + 1.0, 0, pw - 1.0, 1.2, P - 1.2, col, { tile: 3, pared: true }); B.box('luz', cx, H - 1.0, P / 2 + 0.06 - 0.35, 0.5, 0.9, 0.06, 0xffc070, { c: 0, ao: 0 });
      B.flag('cruzv', cx - 1.0 + 0, H + 3.6 + 1.8, P / 2 - 0.3 + 0.45, 2.0, 4.2, 0); });
    B.box('conc', 0, H + 2.5, 0, W, 5, P - 0.4, col, { tile: 4, pared: true }); B.box('steel', 0, H + 0.2, 0.0, W + 0.4, 0.4, P - 0.2, 0x44484c, { c: 0, tile: 2 });
    B.box('steel', 0, H + 5.2, 0, W + 2 * pw, 0.6, P + 0.4, 0x4a4e52, { tile: 3, pared: true }); B.baranda(-hw - pw, P / 2 + 0.1, hw + pw, P / 2 + 0.1, H + 5.5, 1.1); B.baranda(-hw - pw, -P / 2 - 0.1, hw + pw, -P / 2 - 0.1, H + 5.5, 1.1); B.nieve(0, H + 5.5, 0, W + 2 * pw - 1, P - 0.6);
    B.rotulo(o.texto || 'SARMIENTO', 0, H + 2.9, P / 2 - 0.2 + 0.07, W - 1.2, 1.2, 0, '#55534e', '#d8d2c0');
    var f = 0.35, mc = 0x46494e; B.box('steel', 0, H + f / 2, P / 2 - 0.2, W + 2 * f, f, 0.5, mc, { c: 0 }); B.box('steel', -hw - f / 2, H / 2, P / 2 - 0.2, f, H, 0.5, mc, { c: 0 }); B.box('steel', hw + f / 2, H / 2, P / 2 - 0.2, f, H, 0.5, mc, { c: 0 });
    if (d > 0) { B.remaches(-hw, H + 0.2, P / 2 + 0.1, hw, H + 0.2, P / 2 + 0.1, 20, 0.06); B.remaches(-hw - pw * 0.8, 3, P / 2 + 0.1, -hw - pw * 0.2, 3, P / 2 + 0.1, 5, 0.05); B.remaches(hw + pw * 0.2, 3, P / 2 + 0.1, hw + pw * 0.8, 3, P / 2 + 0.1, 5, 0.05); }
    for (i = -1; i <= 1; i += 2) { B.put('luz', GEO.box(), i * (hw - 0.3), H - 0.4, 0, 0.3, 0.3, 0.3, 0, 0, 0, 0xffd890, { ao: 0 }); }
    B.put('steel', GEO.box(), 0, 0.03, 0, W, 0.06, P, 0, 0, 0, 0x36393d, { tile: 3, ao: 0, jit: 0.04 });
    /* portón: dos hojas con bisagras en los pilonos */
    var pre = o.pivote || 'puerta', pI = B.sub(pre + 'I', -hw, 0, P / 2 - 0.5, o.abierto ? 1.2 : 0), pD = B.sub(pre + 'D', hw, 0, P / 2 - 0.5, o.abierto ? -1.2 : 0);   /* o.pivote: prefijo para un segundo portón en el mismo mapa */
    [[pI, 1], [pD, -1]].forEach(function (p) { var s = p[0], k = p[1]; s.box('steel', k * hw / 2, H / 2, 0, hw - 0.05, H, 0.35, 0x4f5358, { c: 0, tile: 2 }); for (var j = 1; j < 4; j++) s.box('steel', k * hw / 2, H * j / 4, 0.2, hw - 0.2, 0.22, 0.1, 0x3a3e42, { c: 0 }); s.box('steel', k * hw * 0.95, H / 2, 0.2, 0.2, H, 0.12, 0x3a3e42, { c: 0 }); s.box('steel', k * hw * 0.5, H / 2, 0.2, 0.12, H, 0.1, 0x3a3e42, { c: 0 });
      if (d > 0) s.remaches(k * 0.2, H - 0.3, 0.27, k * hw * 0.95, H - 0.3, 0.27, 10, 0.05); });
    if (!o.abierto) B.cb(0, P / 2 - 0.5, W, 0.4, H, 0, { pared: true, tag: o.tag || 'porton' });
  }, { w: 8, h: 6.5 });

  /* ===================================================== piezas sueltas ===== */
  function bboxOf(group) { var b = new T.Box3().setFromObject(group); return { min: [b.min.x, b.min.y, b.min.z], max: [b.max.x, b.max.y, b.max.z] }; }
  FK.pieza = function (name, o) {
    o = o || {}; var p = PIEZAS[name]; if (!p) throw new Error('FORTKIT: pieza desconocida ' + name);
    var B = new Builder({ seed: o.seed || 1234, tag: name }), info = p.fn(B, o), r = B.flush(null);
    var ob = o.sinBbox ? null : bboxOf(r.group);
    return { group: r.group, colliders: B.col, pivotes: r.pivotes, emisivos: { aether: FK.mats().aether, luz: FK.mats().luz }, marcas: r.marks, flags: r.flags, info: info,
      stats: { tris: r.tris, verts: r.verts, draws: r.draws, instanciados: r.instanced, colliders: B.col.length }, bbox: ob, nombre: name };
  };
  FK.limpiar = function (res) { if (!res || !res.group) return; res.group.traverse(function (m) { if (m.geometry && !m.isInstancedMesh && !(m.userData && m.userData.flag)) m.geometry.dispose(); else if (m.geometry && m.userData && m.userData.flag) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); }); if (res.group.parent) res.group.parent.remove(res.group); };
})();
