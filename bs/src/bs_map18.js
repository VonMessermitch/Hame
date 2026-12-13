/* =============================================================================
   Aethrion · Operation Black Sky — bs_map18.js · ADAPTADOR DEL MAPA XVIII (Varnholt · Falkenbrück)
   Carga el escenario de «Martillo de Nieve» (startLevel18 + buildVarn18) SIN la misión, igual que la Conquista:
   se intercepta go18 y se anula updT18 (sólo efectos, límites y suelo). Expone la misma interfaz que VARESK21
   para los módulos de Black Sky (bs_loot/bs_bots/bs_zep/bs_match):
     X, vfl(lx,z), landOK(lx,z), br{zones,pois,loot_spawn,cover,bounds{coast,canal,river}}, V (estado del zepelín),
     zep() (reutiliza el zepelín del XXI), start(cfg), leave(), bs{C,lim,minLen,map,zone,name}.
   Coordenadas locales: x relativo a X18 (200000), z absoluto (el sur en +z, Falkenbrück hacia -z).
   ============================================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.BSMAP18) return;
  var X = 200000;
  try { if (typeof X18 !== 'undefined') X = X18; } catch (e) { }
  var RIVER = [-843, -819], DITCH = [-177, -167], BRIDGES = [[0, 6.5], [-130, 3]], DCROSS = [-35, 5], LAKE = { x: -200, z: 0, rx: 62, rz: 49 };
  var B = { x0: -300, x1: 300, z0: -900, z1: 100 };
  var HOUSES = [];
  /* registro de casas (para cofres de interior): se envuelve house18 antes de que buildVarn18 corra */
  (function wrapHouse() {
    try {
      if (typeof house18 !== 'function') return;
      var _h = house18;
      house18 = function (o) { try { HOUSES.push({ x: o.x, z: o.z, w: o.w, d: o.d, a: o.a || 0, int: !!o.int, fl: o.fl || 1, doors: o.doors || [], dh: o.dh || 2.3 }); } catch (e) { } return _h.apply(this, arguments); };
    } catch (e) { }
  })();
  var ZONES = [
    { id: 'cabana', name: 'Claro de Dravik', short: 'Dravik', cx: -75, cz: -5, r: 40, dens: 0.9 },
    { id: 'lineas', name: 'Trincheras del foso', short: 'Trincheras', cx: 0, cz: -205, r: 70, dens: 1.0 },
    { id: 'cota', name: 'Cota 214', short: 'Cota 214', cx: 70, cz: -250, r: 55, dens: 1.15 },
    { id: 'capilla', name: 'Capilla de la colina', short: 'Capilla', cx: 150, cz: -300, r: 32, dens: 1.15 },
    { id: 'granja', name: 'Granja de Borgoña', short: 'Granja', cx: -60, cz: -365, r: 45, dens: 1.3 },
    { id: 'bateria', name: 'Batería de la granja', short: 'Batería', cx: -40, cz: -410, r: 28, dens: 1.4 },
    { id: 'puerta', name: 'Puerta Sur', short: 'Puerta Sur', cx: 0, cz: -560, r: 40, dens: 1.2 },
    { id: 'cuartel', name: 'Cuartel de Falkenbrück', short: 'Cuartel', cx: 110, cz: -575, r: 35, dens: 1.45 },
    { id: 'plaza', name: 'Plaza de Falkenbrück', short: 'Plaza', cx: 0, cz: -650, r: 45, dens: 1.5 },
    { id: 'estacion', name: 'Estación del ferrocarril', short: 'Estación', cx: -125, cz: -705, r: 50, dens: 1.5 },
    { id: 'fabrica', name: 'Fábrica de Municiones', short: 'Fábrica', cx: 110, cz: -690, r: 48, dens: 1.65 },
    { id: 'aerodromo', name: 'Aeródromo de los grifos', short: 'Aeródromo', cx: 230, cz: -720, r: 55, dens: 1.4 },
    { id: 'ciudadela', name: 'Ciudadela', short: 'Ciudadela', cx: 0, cz: -790, r: 42, dens: 1.75 },
    { id: 'norte', name: 'Orilla norte', short: 'Orilla N.', cx: 0, cz: -875, r: 38, dens: 0.9 }
  ];
  var ZW18 = { plaza: 6, fabrica: 6, ciudadela: 5, estacion: 5, granja: 4, cuartel: 4, cota: 3, aerodromo: 3, capilla: 2, puerta: 3, lineas: 2, cabana: 1, bateria: 2, norte: 1 };
  function water(lx, z) {
    if (z > RIVER[0] && z < RIVER[1]) { for (var i = 0; i < BRIDGES.length; i++) if (Math.abs(lx - BRIDGES[i][0]) < BRIDGES[i][1]) return false; return true; }
    var ex = (lx - LAKE.x) / LAKE.rx, ez = (z - LAKE.z) / LAKE.rz; if (ex * ex + ez * ez < 1) return true;
    return false;
  }
  var M = window.BSMAP18 = {
    on: false, X: X, X21: X, built: false, pend: false, houses: HOUSES,
    bs: { C: [0, -420], lim: [[-290, 290], [-890, 80]], minLen: 520, map: { x0: -320, x1: 320, z0: -920, z1: 120 }, zone: { cx: 0, cz: -400, r: 650 }, name: 'Varnholt' },
    V: null,
    br: { zones: ZONES, pois: [], loot_spawn: [], cover: [], bounds: { coast: [], canal: { x0: 1e9, x1: 1e9, z0: 0, z1: 0, bridges: [] }, river: { x0: -320, x1: 320, z0: RIVER[0], z1: RIVER[1] } } },
    vfl: function (lx, z) { try { return floor18(lx, z); } catch (e) { return 0; } },
    landOK: function (lx, z) {
      if (lx < B.x0 || lx > B.x1 || z < B.z0 || z > B.z1) return false;
      if (water(lx, z)) return false;
      if (z > DITCH[0] && z < DITCH[1] && Math.abs(lx - DCROSS[0]) > DCROSS[1]) return false;
      return true;
    },
    landClamp: function (lx, z) { return [Math.max(B.x0, Math.min(B.x1, lx)), Math.max(B.z0, Math.min(B.z1, z))]; },
    zep: function () { var V = window.VARESK21 && VARESK21.V; if (V && !V.zep && VARESK21.zep) VARESK21.zep(); return V && V.zep; }
  };
  /* ---------------------------------------------------------------- datos de partida desde el escenario construido */
  function collect() {
    var br = M.br, i, k;
    br.pois.length = 0; br.loot_spawn.length = 0; br.cover.length = 0;
    for (i = 0; i < ZONES.length; i++) { var z = ZONES[i]; br.pois.push({ id: z.id, name: z.name, x: z.cx, z: z.cz, r: z.r, tags: ['building'] }); ZW18[z.id] && (br.pois[i].w = ZW18[z.id]); }
    /* casas con interior: 1-3 puntos en planta baja (y en la alta si la hay); el resto, junto a la fachada */
    for (i = 0; i < HOUSES.length; i++) {
      var h = HOUSES[i], ca = Math.cos(h.a), sa = Math.sin(h.a), pts = h.int ? [[-0.28, -0.25], [0.28, 0.22], [0, 0.3]] : [[0, 0.5 + 1.4 / Math.max(2, h.d)]];
      var nn = h.int ? Math.min(3, 1 + Math.floor(h.w * h.d / 60)) : 1;
      for (k = 0; k < nn; k++) {
        var ox = pts[k][0] * h.w, oz = pts[k][1] * h.d, x = h.x + ox * ca + oz * sa, zz = h.z - ox * sa + oz * ca;
        br.loot_spawn.push({ x: x, z: zz, y: 0, int: h.int });
      }
    }
    /* puntos extra por zona (el pueblo tiene edificios hechos con otras funciones: iglesia, fábrica, estación…) */
    var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(1822);
    for (i = 0; i < ZONES.length; i++) {
      var Z = ZONES[i], n = Math.round(3 + Z.dens * 4);
      for (k = 0; k < n; k++) { var a = rnd() * 6.283, r = Z.r * (0.25 + rnd() * 0.65); br.loot_spawn.push({ x: Z.cx + Math.cos(a) * r, z: Z.cz + Math.sin(a) * r, y: 0 }); }
    }
    /* barajar y limitar (Varnholt tiene casi 200 casas: el botín tiene que escasear como en Varesk) */
    var ls = br.loot_spawn; for (i = ls.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = ls[i]; ls[i] = ls[j]; ls[j] = t; }
    ls.sort(function (a, b) { return (b.int ? 1 : 0) - (a.int ? 1 : 0); }); if (ls.length > 95) ls.length = 95;
    try { var cv = K18.cover; for (i = 0; i < cv.length; i++) br.cover.push({ x: cv[i].x !== undefined ? cv[i].x : cv[i][0], z: cv[i].z !== undefined ? cv[i].z : cv[i][1] }); } catch (e) { }
    for (i = 0; i < ZONES.length; i++) { var Q = ZONES[i]; for (k = 0; k < 8; k++) { var aa = k / 8 * 6.283; br.cover.push({ x: Q.cx + Math.cos(aa) * Q.r * 0.8, z: Q.cz + Math.sin(aa) * Q.r * 0.8 }); } }
  }

  /* ---------------------------------------------------------------- puertas reales de las casas con interior
     house18(int) corta el vano en el muro (puerta «open = 2»: sólo el marco, sin hoja) y el interior quedaba abierto a la calle: sin puerta
     que se abra con E ni colisión que la siga. Se pone una hoja de DOORS_VGAI (una malla fusionada, ver VARESK21.liteDoor) en cada vano
     de hasta 2,6 m; los portones anchos (fábrica, hangares) se dejan abiertos. Las casas de Varnholt son de una planta caminable: no
     tienen escaleras (el «fl» de hs18 sólo cambia la fachada), así que aquí no hay nada que subir. */
  M.doors = [];
  function houseDoors() {
    var D = window.DOORS_VGAI; if (!D || !D.addDoor || M.doorsBuilt) return;
    M.doorsBuilt = true;
    var t = 0.26, n = 0;
    for (var i = 0; i < HOUSES.length; i++) {
      var h = HOUSES[i]; if (!h.int || !h.doors) continue;
      var c = Math.cos(h.a), s = Math.sin(h.a);
      for (var k = 0; k < h.doors.length; k++) {
        var q = h.doors[k], face = q[0], al = q[1], dw = q[2]; if (!(dw > 0.8 && dw <= 2.6)) continue;
        var ns = face === 'n' || face === 's', sg = (face === 's' || face === 'e') ? 1 : -1;
        var u = ns ? al : sg * (h.w / 2 - t / 2), v = ns ? sg * (h.d / 2 - t / 2) : al;
        var x = X + h.x + u * c + v * s, z = h.z - u * s + v * c;
        var ry = ns ? h.a : h.a - Math.PI / 2;
        var inx = ns ? -sg * s : -sg * c, inz = ns ? -sg * c : sg * s;     /* hacia dentro de la casa */
        var sw = 1, best = -9;
        [1, -1].forEach(function (cand) { var ang = ry + cand * 1.62, dd = Math.cos(ang) * inx - Math.sin(ang) * inz; if (dd > best) { best = dd; sw = cand; } });
        var y = 0; try { y = floor18(x - X, z) || 0; } catch (e) { }
        var d = D.addDoor({ id: 'bs18_' + (n++), level: 18, kind: 'wood', x: x, y: y, z: z, width: dw, height: Math.min(h.dh, 2.6), ry: ry, swing: sw, open: false });
        if (d) { try { if (window.VARESK21 && VARESK21.liteDoor) VARESK21.liteDoor(d, 0x4a3424, false); } catch (e2) { } M.doors.push(d); }
      }
    }
  }
  /* ---------------------------------------------------------------- arranque / salida */
  M.start = function (cfg) {
    M.pend = true; M.on = true;
    if (window.VARESK21 && VARESK21.V) M.V = VARESK21.V;
    startLevel18();               /* construye Varnholt y llama a go18 -> begin() */
    if (M.pend) begin();          /* por si go18 no pasó por el gancho */
    collect();
    try { houseDoors(); } catch (eD) { if (window.console) console.warn('[BSMAP18] puertas', eD); }
    M.built = true;
  };
  function begin() {
    M.pend = false; level = 18;
    try { clearAll18(); N18.arm = []; N18.ot = ''; } catch (e) { }
    try { L9.cine = 0; L9.tick = null; L9.obj = null; L9.tgts = []; L9.def = false; L13.tq = []; L13.ev = {}; } catch (e1) { }
    try { sky18('morning'); } catch (e2) { }
    try { $('fade12').style.opacity = 0; $('tc').style.display = 'block'; } catch (e3) { }
    playing = true;
    try { P.g.position.set(X, 0, 40); P.vy = 0; } catch (e4) { }
  }
  M.leave = function () {
    M.on = false;
    try { var V = M.V; if (V) { V.zepHold = false; V.cullLim = 0; if (V.zep && V.zep.g && V.zep.g.parent) V.zep.g.parent.remove(V.zep.g); } } catch (e) { }
    try { leave18(); } catch (e2) { }
  };
  /* ---------------------------------------------------------------- ganchos (sólo con BSMAP18.on) */
  try { var _g = go18; go18 = function () { if (M.on && M.pend) return begin(); return _g.apply(this, arguments); }; } catch (e) { }
  try {
    var _u = updT18;
    updT18 = function (dt) {
      if (!(M.on && level === 18)) return _u.apply(this, arguments);
      try { fx18(dt, false); } catch (e) { }
      try { if (window.VARESK21 && VARESK21.botDoors) VARESK21.botDoors(dt, 18); } catch (eB) { }
      var pp = P.g.position, gr = window.BSZEP && BSZEP.ps === 'ground';
      if (gr) { pp.x = Math.max(X - 315, Math.min(X + 315, pp.x)); pp.z = Math.max(-915, Math.min(118, pp.z)); }
      var f = M.vfl(pp.x - X, pp.z); if (gr && pp.y < f) { pp.y = f; P.vy = Math.max(0, P.vy); P.gnd = true; }
    };
  } catch (e5) { }
  M.report = function () { return { on: M.on, houses: HOUSES.length, loot: M.br.loot_spawn.length, cover: M.br.cover.length }; };
})();
