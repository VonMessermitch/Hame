/* =========================================================================
   c211/src/c211_ciudad.js — Capítulo 21/1 «Varesk sitiada» · CIUDAD
   Se engancha al nivel XXI (VARESK21.ext) SIN reemplazar el mapa: añade escenografía de asedio por
   barrios, puerto enriquecido, puesto de socorro, interiores nuevos, recompensas y documentos.

   Rendimiento (Moto G84): toda la utilería estática se dibuja con el sistema de lotes del nivel
   (VARESK21.kit.bx/cy → merge21: una malla por sector y material, con recorte por distancia), con
   materiales del propio nivel. Sólo unas pocas piezas animadas o con textura propia son mallas sueltas.
   Colisiones simplificadas (cajas) sólo para lo que mide más de ~0,8 m; lo bajo no estorba.
   ========================================================================= */
(function () {
  'use strict';
  var C = window.C211 = window.C211 || {};
  C.version = '21/1 · Fase I';
  C.stats = { props: 0, boxes0: 0, big: 0, laundry: 0, poles: 0, posters: 0, marks: 0, interiors: 0, picks: 0, docs: 0, buildMs: 0 };
  C.mods = C.mods || [];        /* vida, sonido… se registran aquí */
  var K = null, X = 240000, ROUTES = [];

  /* ---------------------------------------------------------------- utilidades */
  var SEED = 21011;
  function rn() { SEED = (SEED * 1103515245 + 12345) & 0x7fffffff; return SEED / 0x7fffffff; }
  function pick(a) { return a[(rn() * a.length) | 0]; }
  function lod() { try { return (typeof G !== 'undefined' && G.detail !== undefined) ? +G.detail : 1; } catch (e) { return 1; } }
  C.rn = rn; C.pick = pick;

  /* barrio por posición (mapa XXI: Pescadores O, Plaza, ribera norte, Curtidores, puerto S, Estación, Fortaleza, Evacuación) */
  C.dist = function (x, z) {
    if (x < -172) return 'pesc';
    if (z < -382) return 'norte';
    if (x < -5 && z < -195) return 'plaza';
    if (x < 120 && z < -170) return 'curt';
    if (x < 170 && z >= -170) return 'puerto';
    if (x < 330) return 'est';
    if (z < -290) return 'fort';
    return 'evac';
  };

  /* utilería propia sin colisión: se apunta para no amontonar */
  var MINE = [];
  function freeMine(x, z, r) {
    for (var i = 0; i < MINE.length; i++) { var m = MINE[i]; if (Math.abs(m[0] - x) < m[2] + r && Math.abs(m[1] - z) < m[2] + r) return false; }
    return true;
  }
  function ok(x, z, r) { return freeMine(x, z, r) && K.freeSpot(x, z, r, ROUTES, true); }
  function okLoose(x, z, r) { /* para cosas planas (charcos, papeles): sólo tierra y sin pisar lo ya puesto */
    return K.landOK(x, z) && K.coastZ(x) - z > 3 && freeMine(x, z, r) && !(x > K.canal.x0 - 3 && x < K.canal.x1 + 3);
  }
  function mark(x, z, r) { MINE.push([x, z, r]); C.stats.props++; }
  C.okF = function (x, z, r) { return ok(x, z, r); }; C.okLooseF = function (x, z, r) { return okLoose(x, z, r); }; C.freeMineF = freeMine; C.markF = mark; C.secF = function (x, z) { sec(x, z); };
  function sec(x, z) {   /* sector de lote por barrio y cuadrante de 120 m: recorte por distancia útil */
    K.sec('c' + C.dist(x, z) + ((Math.floor((x + 600) / 120)) * 10 + Math.floor((z + 600) / 120)));
  }
  /* caja girada alrededor de un punto: u a lo largo, v a lo ancho */
  function kb(x, z, ry, w, h, d, col, u, y, v, rx, rz, m) {
    var c = Math.cos(ry), s = Math.sin(ry);
    K.bx(w, h, d, col, x + u * c + v * s, y, z - u * s + v * c, rx || 0, ry, rz || 0, m);
  }
  function kc(x, z, ry, r1, r2, h, col, u, y, v, rx, rz, sg, m) {
    var c = Math.cos(ry), s = Math.sin(ry);
    K.cy(r1, r2, h, col, x + u * c + v * s, y, z - u * s + v * c, rx || 0, ry, rz || 0, sg || 8, m);
  }
  function obRot(x, z, ry, hu, hv, h, y0) {   /* colisión alineada aproximada a una caja girada */
    var c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
    return K.ob(x, z, hu * c + hv * s, hu * s + hv * c, h, y0);
  }

  /* ---------------------------------------------------------------- piezas (todas por lotes) */
  var WOOD = [0x5a4630, 0x6a5236, 0x4a3a28, 0x7a6040], CLOTH = [0x8a3a30, 0x3a4a6a, 0xb0a888, 0x5a6a4a, 0x7a5a7a, 0xd8d0c0, 0x6a4a2a, 0x2a3a4a];
  var LEATHER = [0x5a3a22, 0x6a4628, 0x3a2a1a, 0x7a5a3a], STONE = [0x7a766a, 0x6a665c, 0x8a8478, 0x5a564e], BRICK = [0x8a4a34, 0x7a4030, 0x9a5a40];

  /* coche de 1920 destrozado (volcado de lado si flip) */
  function car(x, z, ry, burnt, flip) {
    var y = K.vfl(x, z), body = burnt ? 0x2a2622 : pick([0x2a3a2a, 0x3a2a22, 0x22262a, 0x4a3a2a]), dk = burnt ? 0x1a1816 : 0x1a1a1a;
    var rz = flip ? 1.45 : (rn() - 0.5) * 0.08, yy = flip ? y + 0.85 : y;
    K.mt('ru', function () {
      kb(x, z, ry, 3.9, 0.55, 1.62, body, 0, yy + 0.72, 0, 0, rz, 'c');          /* bastidor y caja */
      kb(x, z, ry, 1.5, 0.5, 1.4, body, 1.25, yy + 1.18, 0, 0, rz, 'c');          /* capó */
      kb(x, z, ry, 0.12, 0.6, 1.3, dk, 2.0, yy + 1.18, 0, 0, rz);                /* radiador */
      kb(x, z, ry, 1.9, 0.08, 1.62, dk, -0.6, yy + 1.62, 0, 0, rz);              /* techo de lona caído */
      for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) {
        if (burnt && a > 0 && b > 0) continue;                                    /* le falta una rueda */
        kc(x, z, ry, 0.38, 0.38, 0.16, 0x161616, a * 1.35, yy + 0.38, b * 0.86, 1.5708, rz, 10);
      }
      kb(x, z, ry, 3.6, 0.06, 0.24, dk, 0, yy + 0.62, 0.92, 0, rz);              /* estribos */
      kb(x, z, ry, 3.6, 0.06, 0.24, dk, 0, yy + 0.62, -0.92, 0, rz);
      if (!burnt) kb(x, z, ry, 0.06, 0.45, 1.4, 0x9ab0b8, 0.45, yy + 1.4, 0, 0, rz);  /* parabrisas */
    });
    if (burnt) K.mt('gr', function () { kb(x, z, ry, 5.2, 0.03, 3.0, 0x14120f, 0, y + 0.03, 0, 0, 0); });   /* mancha de hollín */
    obRot(x, z, ry, 2.0, 0.85, 1.4);
    K.cv(x, z, 2.2); mark(x, z, 2.4); C.stats.big++;
  }
  /* carro de mano o carreta volcada con la carga desparramada */
  function cartOver(x, z, ry) {
    var y = K.vfl(x, z);
    K.mt('wd', function () {
      kb(x, z, ry, 2.4, 1.0, 0.1, 0x5a4630, 0, y + 0.55, 0.5, 0, 0, 'c');        /* plataforma de canto */
      kb(x, z, ry, 2.4, 0.45, 0.08, 0x4a3a28, 0, y + 1.0, 0.1, 1.2, 0);
      kb(x, z, ry, 0.08, 0.06, 1.9, 0x4a3a28, 1.6, y + 0.15, -0.6, 0, 0.1);     /* varas */
      kb(x, z, ry, 0.08, 0.06, 1.9, 0x4a3a28, 1.6, y + 0.15, 0.2, 0, -0.1);
      kc(x, z, ry, 0.55, 0.55, 0.1, 0x3a2a1a, -0.6, y + 0.06, -0.2, 0, 0, 12); /* rueda caída */
      kc(x, z, ry, 0.55, 0.55, 0.1, 0x3a2a1a, 0.6, y + 0.6, 0.62, 1.5708, 0, 12);
    });
    K.mt('cl', function () {
      for (var i = 0; i < 5; i++) kb(x, z, ry, 0.55, 0.32, 0.42, pick([0xb0a488, 0x9a8a68, 0x8a7a58]), -1.4 + rn() * 2.4, y + 0.16, -0.6 - rn() * 1.2, 0.1, rn() * 0.4);
    });
    obRot(x, z, ry, 1.25, 0.35, 1.1); K.cv(x, z, 1.6); mark(x, z, 2.0); C.stats.big++;
  }
  /* barricada de muebles: armario tumbado, mesa del revés, sillas, colchón y una puerta */
  function furnBarricade(x, z, ry, len) {
    var y = K.vfl(x, z), n = Math.max(2, Math.round(len / 1.6));
    K.mt('wd', function () {
      for (var i = 0; i < n; i++) {
        var u = -len / 2 + (i + 0.5) * len / n, k = i % 4;
        if (k === 0) kb(x, z, ry, 1.6, 0.6, 0.55, pick(WOOD), u, y + 0.3, 0, 0, 0, 'c');                  /* armario tumbado */
        else if (k === 1) { kb(x, z, ry, 1.4, 0.06, 0.9, pick(WOOD), u, y + 0.75, 0, 0, 0.05, 'c');       /* mesa del revés */
          for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) kb(x, z, ry, 0.06, 0.7, 0.06, 0x4a3a28, u + a * 0.6, y + 0.38, b * 0.38); }
        else if (k === 2) { kb(x, z, ry, 0.9, 1.9, 0.08, pick(WOOD), u, y + 0.62, 0.1, 0.9, 0.1, 'c'); }  /* puerta apoyada */
        else { kb(x, z, ry, 0.45, 0.45, 0.45, pick(WOOD), u, y + 0.22, 0.3, 0, 0.3); kb(x, z, ry, 0.45, 0.5, 0.06, pick(WOOD), u, y + 0.6, 0.5, 0.4, 0.3); }
      }
    });
    K.mt('cl', function () { kb(x, z, ry, 1.9, 0.22, 0.9, pick([0xb8a888, 0x9a8a70]), len / 2 - 0.6, y + 0.9, 0, 0.5, 0.2); });   /* colchón */
    K.mt('sb', function () { for (var j = 0; j < n; j++) kb(x, z, ry, 0.6, 0.3, 0.42, 0xa09070, -len / 2 + (j + 0.5) * len / n, y + 1.05, -0.05, 0, rn() * 0.3); });
    obRot(x, z, ry, len / 2, 0.4, 1.15); K.cv(x, z, len / 2 + 0.5); mark(x, z, len / 2 + 0.6); C.stats.big++;
  }
  function luggage(x, z, ry) {
    var y = K.vfl(x, z), n = 2 + ((rn() * 4) | 0);
    K.mt('wd', function () {
      for (var i = 0; i < n; i++) {
        var w = 0.55 + rn() * 0.3, h = 0.18 + rn() * 0.12;
        kb(x, z, ry + rn() * 0.6, w, h, 0.36 + rn() * 0.1, pick(LEATHER), (rn() - 0.5) * 0.9, y + h / 2 + (i > 2 ? 0.22 : 0), (rn() - 0.5) * 0.8, 0, (rn() - 0.5) * 0.3);
      }
    });
    K.mt('cl', function () { kb(x, z, ry, 0.5, 0.35, 0.4, pick(CLOTH), 0.6, y + 0.17, 0.3, 0, 0.2); });   /* hatillo */
    mark(x, z, 0.8);
  }
  function mailbags(x, z, ry) {
    var y = K.vfl(x, z), n = 3 + ((rn() * 3) | 0);
    K.mt('cl', function () {
      for (var i = 0; i < n; i++) kb(x, z, ry + rn(), 0.48, 0.62, 0.4, pick([0x6a5a3a, 0x5a4a32, 0x7a6a48]), (i % 3) * 0.5 - 0.5, y + 0.3 + ((i / 3) | 0) * 0.35, ((i / 3) | 0) * 0.3, 0.2, (rn() - 0.5) * 0.6);
    });
    K.mt('pl', function () { kb(x, z, ry, 0.12, 0.08, 0.01, 0xe8e0c8, 0, y + 0.45, 0.21); });
    mark(x, z, 0.9);
  }
  function rubble(x, z, s, big) {
    var y = K.vfl(x, z), n = Math.round((big ? 14 : 8) * (lod() > 0 ? 1 : 0.6));
    K.mt('st', function () {
      for (var i = 0; i < n; i++) {
        var a = rn() * 6.28, d = rn() * s, sz = 0.2 + rn() * (big ? 0.7 : 0.4);
        K.bx(sz, sz * (0.5 + rn() * 0.6), sz * (0.6 + rn() * 0.6), rn() < 0.4 ? pick(BRICK) : pick(STONE),
          x + Math.cos(a) * d, y + sz * 0.3 + (s - d) * (big ? 0.25 : 0.1), z + Math.sin(a) * d, rn() * 0.6, rn() * 3, rn() * 0.6, i < 3 ? 'c' : 'r');
      }
    });
    K.mt('wd', function () { for (var j = 0; j < (big ? 3 : 1); j++) K.bx(1.6 + rn(), 0.1, 0.14, 0x4a3a28, x + (rn() - 0.5) * s, y + 0.35, z + (rn() - 0.5) * s, rn() * 0.5, rn() * 3, 0.3); });
    if (big) { K.ob(x, z, s * 0.6, s * 0.6, 0.9); K.cv(x, z, s); }
    mark(x, z, s);
  }
  function glass(x, z) {
    var y = K.vfl(x, z);
    K.mt('gl', function () { for (var i = 0; i < 7; i++) K.bx(0.08 + rn() * 0.18, 0.01, 0.06 + rn() * 0.14, 0x9ab4bc, x + (rn() - 0.5) * 1.6, y + 0.16, z + (rn() - 0.5) * 1.2, 0, rn() * 3, 0); });
  }
  function bricks(x, z) {
    var y = K.vfl(x, z);
    K.mt('bk', function () { for (var i = 0; i < 5; i++) K.bx(0.24, 0.07, 0.12, pick(BRICK), x + (rn() - 0.5) * 1.4, y + 0.17, z + (rn() - 0.5) * 1.4, rn() * 0.3, rn() * 3, 0); });
  }
  function bollard(x, z) { K.mt('ru', function () { K.cy(0.2, 0.24, 0.6, 0x2a2a26, x, K.vfl(x, z) + 0.3, z, 0, 0, 0, 8); K.cy(0.26, 0.26, 0.08, 0x2a2a26, x, K.vfl(x, z) + 0.62, z, 0, 0, 0, 8); }); }
  function chain(x0, z0, x1, z1, y, sag) {
    var n = 6;
    for (var i = 0; i < n; i++) {
      var t0 = i / n, t1 = (i + 1) / n;
      K.bm(0x2a2824, x0 + (x1 - x0) * t0, y - Math.sin(t0 * Math.PI) * sag, z0 + (z1 - z0) * t0, x0 + (x1 - x0) * t1, y - Math.sin(t1 * Math.PI) * sag, z0 + (z1 - z0) * t1, 0.06);
    }
  }
  function pole(x, z, tilt) {
    var y = K.vfl(x, z), H = 7.2;
    K.mt('wd', function () {
      K.cy(0.12, 0.15, H, 0x4a3a2a, x, y + H / 2, z, tilt, 0, tilt * 0.4, 6, 'c');
      K.bx(1.6, 0.12, 0.12, 0x4a3a2a, x + Math.sin(tilt * 0.4) * -H * 0.95, y + H - 0.6, z + Math.sin(tilt) * H * 0.95, 0, 0, 0);
    });
    K.mt('gl', function () { for (var k = -1; k <= 1; k += 2) K.cy(0.05, 0.06, 0.12, 0xd8e0d0, x + k * 0.7 + Math.sin(tilt * 0.4) * -H * 0.95, y + H - 0.48, z + Math.sin(tilt) * H * 0.95, 0, 0, 0, 6); });
    K.ob(x, z, 0.25, 0.25, 4); mark(x, z, 0.5); C.stats.poles++;
    return [x + Math.sin(tilt * 0.4) * -H * 0.95, y + H - 0.48, z + Math.sin(tilt) * H * 0.95];
  }
  function puddle(x, z, r) { K.puddle(x, z, r); mark(x, z, r * 0.6); }
  function scorch(x, z, r) { K.mt('gr', function () { K.bx(r * 2, 0.02, r * 1.6, 0x15130f, x, K.vfl(x, z) + 0.13, z, 0, rn() * 3, 0); }); }
  function papers(x, z) {
    var y = K.vfl(x, z);
    K.mt('pl', function () { for (var i = 0; i < 6; i++) K.bx(0.22, 0.005, 0.3, pick([0xe8e0c8, 0xd8ccb0, 0xc8b8a0]), x + (rn() - 0.5) * 2.2, y + 0.15, z + (rn() - 0.5) * 2.2, 0, rn() * 3, 0); });
  }
  function ammoCrates(x, z, ry) {
    var y = K.vfl(x, z), n = 3 + ((rn() * 4) | 0);
    K.mt('wd', function () {
      for (var i = 0; i < n; i++) kb(x, z, ry, 0.8, 0.32, 0.4, 0x4a5a3a, (i % 3) * 0.85 - 0.85, y + 0.16 + ((i / 3) | 0) * 0.33, 0, 0, 0, 'c');
    });
    K.mt('pl', function () { for (var j = 0; j < Math.min(n, 3); j++) kb(x, z, ry, 0.3, 0.12, 0.01, 0xd8d0b0, j * 0.85 - 0.85, y + 0.18, 0.205); });
    obRot(x, z, ry, 1.3, 0.25, 0.7); mark(x, z, 1.3);
  }
  function sandbagWall(x, z, ry, len) {
    var y = K.vfl(x, z), n = Math.round(len / 0.62);
    K.mt('sb', function () {
      for (var r = 0; r < 3; r++) for (var i = 0; i < n; i++) kb(x, z, ry, 0.6, 0.3, 0.42, 0x9b8b69, -len / 2 + (i + 0.5 + (r % 2) * 0.5) * len / n, y + 0.15 + r * 0.3, 0, 0, (rn() - 0.5) * 0.08);
    });
    obRot(x, z, ry, len / 2, 0.25, 0.9); K.cv(x, z, len / 2 + 0.4); mark(x, z, len / 2 + 0.4);
  }
  /* puesto de vigilancia: anillo de sacos, techo de chapa sobre cuatro postes */
  function watchPost(x, z, ry) {
    var y = K.vfl(x, z);
    sandbagWall(x + Math.sin(ry) * 1.2, z + Math.cos(ry) * 1.2, ry, 3.0);
    K.mt('wd', function () { for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) kb(x, z, ry, 0.12, 2.3, 0.12, 0x4a3a28, a * 1.3, y + 1.15, b * 1.0); });
    K.mt('ru', function () { kb(x, z, ry, 3.0, 0.06, 2.4, 0x4a4a42, 0, y + 2.32, 0, 0.08, 0, 'c'); });
    C.stats.big++;
  }
  function laundry(x0, z0, x1, z1, y) {
    K.wire(x0, y, z0, x1, y, z1, 0.5, 0x2a2a26);
    var n = 3 + ((rn() * 5) | 0), L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0);
    K.mt('cl', function () {
      for (var i = 0; i < n; i++) {
        var t = (i + 0.6 + rn() * 0.5) / (n + 1), sg = Math.sin(t * Math.PI) * 0.5, w = 0.4 + rn() * 0.5, h = 0.4 + rn() * 0.6;
        K.bx(w, h, 0.02, pick(CLOTH), x0 + (x1 - x0) * t, y - sg - h / 2, z0 + (z1 - z0) * t, (rn() - 0.5) * 0.15, ry, 0);
      }
    });
    C.stats.laundry++;
  }

  /* ---------------------------------------------------------------- pasada de calles */
  var KINDS = {
    pesc: ['net', 'cart', 'lug', 'lug', 'rub', 'crate', 'drum', 'bike', 'mail', 'pud', 'furn', 'glass', 'pap'],
    norte: ['rub', 'rub', 'cart', 'bike', 'lug', 'pud', 'furn', 'glass', 'bricks', 'car'],
    plaza: ['furn', 'cart', 'rub', 'glass', 'pap', 'lug', 'mail', 'car'],
    curt: ['drum', 'drum', 'rub', 'pud', 'pud', 'bricks', 'crate', 'glass'],
    puerto: ['crate', 'crate', 'drum', 'net', 'pallet', 'mail', 'sack', 'lug'],
    est: ['mail', 'mail', 'sack', 'crate', 'lug', 'cart', 'pap', 'car'],
    fort: ['ammo', 'ammo', 'sbw', 'rub', 'drum', 'wire', 'watch'],
    evac: ['lug', 'lug', 'cart', 'car', 'crate', 'pap', 'mail']
  };
  function place(kind, x, z, ry, nx, nz) {
    switch (kind) {
      case 'net': if (ok(x, z, 2.2)) { K.net(x, z, 2.0, ry); mark(x, z, 2.2); } break;
      case 'cart': if (ok(x, z, 1.8)) cartOver(x, z, ry + (rn() - 0.5) * 0.8); break;
      case 'lug': if (ok(x, z, 0.8)) luggage(x, z, ry); break;
      case 'rub': if (ok(x, z, 1.6)) rubble(x, z, 1.4 + rn(), rn() < 0.25); break;
      case 'crate': if (ok(x, z, 2.0)) { K.crate(x, z, 1 + ((rn() * 5) | 0), pick([0x5a4a32, 0x4a3a28, 0x6a5a3a]), ry); mark(x, z, 2.0); } break;
      case 'drum': if (ok(x, z, 1.6)) { K.drum(x, z, 1 + ((rn() * 4) | 0)); mark(x, z, 1.6); } break;
      case 'bike': if (ok(x, z, 1.0)) { K.bicycle(x, z, ry); mark(x, z, 1.0); } break;
      case 'mail': if (ok(x, z, 0.9)) mailbags(x, z, ry); break;
      case 'pud': if (okLoose(x, z, 1.2)) puddle(x, z, 1.2 + rn() * 1.6); break;
      case 'furn': if (ok(x, z, 2.6)) furnBarricade(x, z, ry, 3.2 + rn() * 2); break;
      case 'glass': if (okLoose(x, z, 0.8)) { glass(x, z); mark(x, z, 0.8); } break;
      case 'pap': if (okLoose(x, z, 1.1)) { papers(x, z); mark(x, z, 1.1); } break;
      case 'bricks': if (okLoose(x, z, 0.8)) { bricks(x, z); mark(x, z, 0.8); } break;
      case 'pallet': if (ok(x, z, 1.0)) { K.pallet(x, z, ry); mark(x, z, 1.0); } break;
      case 'sack': if (ok(x, z, 1.3)) { K.sacks(x, z, 2 + ((rn() * 5) | 0)); mark(x, z, 1.3); } break;
      case 'ammo': if (ok(x, z, 1.4)) ammoCrates(x, z, ry); break;
      case 'sbw': if (ok(x, z, 2.2)) sandbagWall(x, z, ry, 3 + rn() * 2); break;
      case 'wire': if (ok(x, z, 2.4)) { K.barbed(x - Math.cos(ry) * 2.2, z + Math.sin(ry) * 2.2, x + Math.cos(ry) * 2.2, z - Math.sin(ry) * 2.2, 1.0); mark(x, z, 2.4); } break;
      case 'watch': if (ok(x, z, 2.8)) watchPost(x, z, ry); break;
      case 'car': if (ok(x, z, 2.6)) car(x, z, ry + (rn() - 0.5) * 0.4, rn() < 0.55, rn() < 0.15); break;
    }
  }
  function streetPass() {
    var segs = K.roads.concat(K.streets1), lim = lod() > 0 ? 1 : 0.6;
    for (var i = 0; i < segs.length; i++) {
      var r = segs[i], L = Math.hypot(r[2] - r[0], r[3] - r[1]);
      if (L < 12) continue;
      var ux = (r[2] - r[0]) / L, uz = (r[3] - r[1]) / L, nx = -uz, nz = ux, w = r[4], ry = Math.atan2(-uz, ux);
      for (var d = 6 + rn() * 6; d < L - 6; d += 7 + rn() * 9) {
        for (var sd = -1; sd <= 1; sd += 2) {
          if (rn() > 0.55 * lim) continue;
          var off = w / 2 - 1.0 - rn() * 0.5, x = r[0] + ux * d + nx * off * sd, z = r[1] + uz * d + nz * off * sd;
          var D = C.dist(x, z);
          sec(x, z);
          place(pick(KINDS[D]), x, z, ry, nx * sd, nz * sd);
        }
        /* superficie: cráteres pequeños, charcos y hollín en la calzada (no estorban) */
        if (rn() < 0.12 * lim) {
          var cx = r[0] + ux * d + nx * (rn() - 0.5) * w * 0.5, cz = r[1] + uz * d + nz * (rn() - 0.5) * w * 0.5;
          if (okLoose(cx, cz, 2.2)) { sec(cx, cz); if (rn() < 0.5) scorch(cx, cz, 1.2 + rn()); else puddle(cx, cz, 1.4 + rn()); mark(cx, cz, 1.6); }
        }
      }
    }
  }
  /* tendederos entre fachadas, sobre calles estrechas de los barrios viejos */
  function laundryPass() {
    var segs = K.streets1.concat(K.roads);
    for (var i = 0; i < segs.length; i++) {
      var r = segs[i], L = Math.hypot(r[2] - r[0], r[3] - r[1]);
      if (r[4] > 10 || L < 30) continue;
      var ux = (r[2] - r[0]) / L, uz = (r[3] - r[1]) / L, nx = -uz, nz = ux;
      for (var d = 14 + rn() * 10; d < L - 10; d += 22 + rn() * 26) {
        var x = r[0] + ux * d, z = r[1] + uz * d, D = C.dist(x, z);
        if (D !== 'pesc' && D !== 'norte' && D !== 'curt') continue;
        var half = r[4] / 2 + 2.5;
        if (!wallNear(x + nx * half, z + nz * half) || !wallNear(x - nx * half, z - nz * half)) continue;
        sec(x, z);
        laundry(x + nx * (half - 0.6), z + nz * (half - 0.6), x - nx * (half - 0.6), z - nz * (half - 0.6), 5.2 + rn() * 1.2);
      }
    }
  }
  function wallNear(x, z) {
    for (var i = 0; i < obstB.length; i++) {
      var b = obstB[i];
      if (b.h < 4.5 || (b.y0 || 0) > 1) continue;
      if (Math.abs(X + x - b.x) < b.hw + 1.2 && Math.abs(z - b.z) < b.hd + 1.2) return true;
    }
    return false;
  }
  /* postes del telégrafo con cables, algunos tumbados por la metralla */
  function polePass() {
    var R = K.roads;
    for (var i = 0; i < R.length; i++) {
      var r = R[i], L = Math.hypot(r[2] - r[0], r[3] - r[1]);
      if (r[4] < 10 || L < 60) continue;
      var ux = (r[2] - r[0]) / L, uz = (r[3] - r[1]) / L, nx = -uz, nz = ux, prev = null;
      for (var d = 20; d < L - 15; d += 34 + rn() * 10) {
        var off = r[4] / 2 + 0.4, x = r[0] + ux * d + nx * off, z = r[1] + uz * d + nz * off;
        if (!ok(x, z, 0.7)) { prev = null; continue; }
        sec(x, z);
        var broken = rn() < 0.25, top = pole(x, z, broken ? 0.18 + rn() * 0.15 : (rn() - 0.5) * 0.04);
        if (prev && !broken) K.wire(prev[0], prev[1], prev[2], top[0], top[1], top[2], 0.7, 0x1c1c1a);
        if (broken) { K.wire(top[0], top[1], top[2], top[0] + ux * 6, K.vfl(x, z) + 0.15, top[2] + uz * 6, 0.2, 0x1c1c1a); prev = null; }
        else prev = top;
      }
    }
  }
  /* fachadas: hollín, impactos de bala, escombro al pie, cristales y carteles rasgados */
  var FACE = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
  function facadePass() {
    var B = VARESK21.buildings, posters = 0;
    for (var i = 0; i < B.length; i++) {
      var b = B[i];
      if (b.rot || !FACE[b.door] || !b.w) continue;
      var f = FACE[b.door], half = f[0] ? b.w / 2 : b.d / 2, span = f[0] ? b.d : b.w;
      var fx = b.x + f[0] * (half + 0.03), fz = b.z + f[1] * (half + 0.03), tx = -f[1], tz = f[0], ry = Math.atan2(f[0], f[1]);
      if (!K.landOK(fx + f[0] * 2, fz + f[1] * 2)) continue;
      sec(fx, fz);
      if (rn() < 0.4) {   /* hollín sobre una ventana */
        var u = (rn() - 0.5) * span * 0.6, hy = 2.8 + rn() * 2.5;
        K.mt('pl', function () { K.bx(1.4 + rn(), 1.6 + rn(), 0.02, 0x1a1814, fx + tx * u, hy, fz + tz * u, 0, ry, 0); });
        C.stats.marks++;
      }
      if (rn() < 0.55) {  /* ráfaga de impactos */
        var u2 = (rn() - 0.5) * span * 0.7, h2 = 1.2 + rn() * 2.4;
        K.mt('pl', function () { for (var k = 0; k < 7; k++) K.bx(0.07 + rn() * 0.06, 0.07 + rn() * 0.06, 0.025, 0x2a2620, fx + tx * (u2 + (rn() - 0.5) * 1.8), h2 + (rn() - 0.5) * 0.9, fz + tz * (u2 + (rn() - 0.5) * 1.8), 0, ry, rn()); });
        C.stats.marks++;
      }
      if (rn() < 0.3) {   /* escombro y cristales al pie */
        var u3 = (rn() - 0.5) * span * 0.6, px = fx + f[0] * 1.1 + tx * u3, pz = fz + f[1] * 1.1 + tz * u3;
        if (ok(px, pz, 0.9)) { rubble(px, pz, 0.9, false); glass(px + f[0] * 0.6, pz + f[1] * 0.6); }
      }
      if (rn() < 0.22 && posters < (lod() > 0 ? 26 : 12)) {   /* cartel (textura del nivel) o restos rasgados */
        var u4 = (rn() - 0.5) * span * 0.5;
        if (rn() < 0.5) { K.poster(fx + tx * u4 + f[0] * 0.02, 1.7 + rn() * 0.3, fz + tz * u4 + f[1] * 0.02, ry, 0.8, 1.1, pick(['a', 'b', 'c'])); posters++; C.stats.posters++; }
        else K.mt('pl', function () { for (var k2 = 0; k2 < 4; k2++) K.bx(0.3 + rn() * 0.3, 0.2 + rn() * 0.4, 0.015, pick([0xd8ccb0, 0xb83a2a, 0xc8b8a0, 0x3a4a6a]), fx + tx * (u4 + (rn() - 0.5) * 0.8), 1.4 + rn() * 0.9, fz + tz * (u4 + (rn() - 0.5) * 0.8), 0, ry, (rn() - 0.5) * 0.5); });
      }
    }
  }

  /* ---------------------------------------------------------------- escenas fijas */
  var CROSS_TEX = null;
  function crossTex() {
    if (CROSS_TEX) return CROSS_TEX;
    var c = document.createElement('canvas'); c.width = 128; c.height = 96;
    var x = c.getContext('2d'); x.fillStyle = '#ece6d6'; x.fillRect(0, 0, 128, 96);
    x.fillStyle = 'rgba(120,100,80,.25)'; for (var i = 0; i < 40; i++) x.fillRect(Math.random() * 128, Math.random() * 96, 2, 6);
    x.fillStyle = '#b8231c'; x.fillRect(52, 14, 24, 68); x.fillRect(30, 36, 68, 24);
    CROSS_TEX = new THREE.CanvasTexture(c); return CROSS_TEX;
  }
  C.flags = [];
  function crossFlag(x, z, h) {
    var y = K.vfl(x, z);
    K.mt('wd', function () { K.cy(0.06, 0.08, h, 0x4a3a2a, x, y + h / 2, z, 0, 0, 0, 6, 'c'); });
    try {
      var g = new THREE.PlaneGeometry(1.6, 1.1, 6, 1);
      var m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: crossTex(), side: THREE.DoubleSide }));
      m.position.set(X + x + 0.82, y + h - 0.6, z);
      VARESK21.V.g.add(m);
      C.flags.push({ m: m, g: g, base: g.attributes.position.array.slice(0), t: rn() * 6 });
    } catch (e) { }
  }
  /* puesto de socorro de campaña: tienda, catres, cajas médicas, farol, bandera y cartel */
  C.aid = null;
  function aidPost(x, z) {
    var y = K.vfl(x, z), ry = 0;
    sec(x, z);
    K.mt('wd', function () {
      for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) kb(x, z, ry, 0.1, 2.5, 0.1, 0x4a3a28, a * 3.0, y + 1.25, b * 2.0);
      kb(x, z, ry, 0.1, 0.1, 4.2, 0x4a3a28, 0, y + 3.05, 0);
    });
    K.mt('cl', function () {
      kb(x, z, ry, 6.4, 0.05, 2.5, 0xd0c8b0, 0, y + 2.75, -1.05, 0.42, 0, 'c');
      kb(x, z, ry, 6.4, 0.05, 2.5, 0xd0c8b0, 0, y + 2.75, 1.05, -0.42, 0, 'c');
      kb(x, z, ry, 6.4, 2.4, 0.05, 0xc8c0a8, 0, y + 1.2, -2.05, 0, 0, 'c');           /* lona trasera */
      kb(x, z, ry, 1.4, 1.4, 0.02, 0xece6d6, 0, y + 2.3, -2.0);                       /* cruz pintada */
      kb(x, z, ry, 0.36, 1.1, 0.03, 0xb8231c, 0, y + 2.3, -1.97); kb(x, z, ry, 1.1, 0.36, 0.03, 0xb8231c, 0, y + 2.3, -1.97);
    });
    /* catres de campaña */
    K.mt('wd', function () {
      for (var i = -1; i <= 1; i += 2) {
        kb(x, z, ry, 0.75, 0.06, 1.95, 0x8a8460, i * 1.6, y + 0.55, -0.4);
        for (var a2 = -1; a2 <= 1; a2 += 2) for (var b2 = -1; b2 <= 1; b2 += 2) kb(x, z, ry, 0.05, 0.55, 0.05, 0x3a3a3a, i * 1.6 + a2 * 0.32, y + 0.28, -0.4 + b2 * 0.9);
      }
      /* cajas médicas blancas con cruz roja */
      for (var c2 = 0; c2 < 4; c2++) kb(x, z, ry, 0.6, 0.4, 0.42, 0xe8e2d4, 2.4 - (c2 % 2) * 0.65, y + 0.2 + ((c2 / 2) | 0) * 0.41, 1.4);
    });
    K.mt('pl', function () {
      for (var c3 = 0; c3 < 2; c3++) { kb(x, z, ry, 0.3, 0.08, 0.01, 0xb8231c, 2.4 - c3 * 0.65, y + 0.2, 1.62); kb(x, z, ry, 0.08, 0.3, 0.01, 0xb8231c, 2.4 - c3 * 0.65, y + 0.2, 1.62); }
      kb(x, z, ry, 0.5, 0.18, 0.4, 0x9a9a92, -2.5, y + 0.09, 1.3);            /* palangana */
      kb(x, z, ry, 0.9, 0.55, 0.5, 0x6a5236, -2.4, y + 0.27, 0.6);            /* mesa baja */
      kb(x, z, ry, 0.16, 0.24, 0.16, 0xffd890, -2.4, y + 0.67, 0.6);          /* farol */
    });
    /* montón de botas y vendas: lo que queda de los que no salieron */
    K.mt('cl', function () { for (var k = 0; k < 6; k++) kb(x, z, ry, 0.28, 0.18, 0.12, 0x2a1e14, 3.6 + rn() * 0.6, y + 0.09 + (k > 3 ? 0.12 : 0), -1.2 + rn() * 0.8, 0, rn()); });
    obRot(x, z, ry, 3.1, 0.15, 2.4, 0);    /* lona trasera */
    K.signPost(x + 4.2, 2.6, z + 2.2, 0, 2.6, 0.6, 'PUESTO DE SOCORRO', 0xe8e2d4);
    crossFlag(x - 3.6, z + 2.4, 5.2);
    C.glows.push([x - 2.4, y + 0.9, z + 0.6, 0xffc070, 1.4]);
    C.aid = { x: x, z: z, ry: ry, cots: [[x - 1.6, y + 0.62, z - 0.4], [x + 1.6, y + 0.62, z - 0.4]] };
    mark(x, z, 4.2); C.stats.big++;
  }
  /* puerto: norays, cadenas, grúas, redes, cajones y barcos amarrados; vapor de evacuación frente al Muelle 8 */
  function portPass() {
    for (var x = -58; x < 104; x += 8.5 + rn() * 3) {
      var z = K.coastZ(x) - 1.3;
      if (!okLoose(x, z, 0.4)) continue;
      sec(x, z);
      bollard(x, z); mark(x, z, 0.4);
      if (rn() < 0.4) chain(x, z, x + 4, z + 0.2, K.vfl(x, z) + 0.6, 0.35);
    }
    var cranes = [[-34, 0], [62, 0.2]];
    for (var i = 0; i < cranes.length; i++) {
      var cx = cranes[i][0], cz = K.coastZ(cx) - 3.6;
      if (ok(cx, cz, 2.6)) { sec(cx, cz); K.crane(cx, cz, 18 + rn() * 4, cranes[i][1]); mark(cx, cz, 2.6); C.stats.big++; }
    }
    for (var j = 0; j < 9; j++) {
      var px = -50 + rn() * 150, pz = K.coastZ(px) - 4.5 - rn() * 2.5;
      sec(px, pz);
      place(pick(['crate', 'crate', 'net', 'drum', 'pallet', 'sack', 'mail']), px, pz, rn() * 0.3, 0, -1);
    }
    var boats = [[-40, 0x3a4a4a], [14, 0x4a3a2a], [70, 0x2a3a4a], [372, 0x3a3a3a], [392, 0x4a4a3a]];
    for (var b = 0; b < boats.length; b++) {
      var bx = boats[b][0], bz = K.coastZ(bx) + 6 + rn() * 3;
      try { K.boat(bx, bz, 1.5708 + (rn() - 0.5) * 0.3, boats[b][1]); } catch (e) { }
    }
    steamer(440, -112, 0.12);
    /* faroles de puerto en los espigones de los Pescadores (rojo / verde) */
    for (var p = 0; p < K.piers.length; p++) {
      var pr = K.piers[p], lx = (pr[0] + pr[1]) / 2, lz = pr[3] - 0.6;
      K.sec('cport'); K.mt('ru', function () { K.cy(0.08, 0.1, 2.2, 0x2a2a26, lx, 1.1, lz, 0, 0, 0, 6, 'r'); K.bx(0.3, 0.36, 0.3, p % 2 ? 0x30a040 : 0xc02a20, lx, 2.35, lz, 0, 0, 0, 'r'); });
      C.glows.push([lx, 2.35, lz, p % 2 ? 0x40ff60 : 0xff3020, 2.2]);
    }
  }
  /* «Santa Orsola»: vapor de pasajeros requisado, una sola malla por lotes propios */
  C.ship = null;
  function steamer(x, z, ry) {
    try {
      var g = new THREE.Group(), q = PB(), Y = K.seaY;
      pBox(q, 9.5, 4.2, 58, 0x1c2024, 0, 1.6, 0);                   /* casco */
      pa(q, gCone(4.75, 9, 6), 0x1c2024, 0, 1.6, 33.4, 1.5708, 0, 0, 1, 1, 0.9);
      pBox(q, 9.6, 0.5, 58, 0x6a2a22, 0, -0.2, 0);                  /* línea de flotación */
      pBox(q, 9.7, 0.3, 58.4, 0xc8c0a8, 0, 3.75, 0);                /* regala */
      pBox(q, 7.5, 2.6, 26, 0xd8d0bc, 0, 5.1, -2);                  /* superestructura */
      pBox(q, 6.2, 2.2, 14, 0xd0c8b4, 0, 7.5, -4);
      pBox(q, 4.0, 1.6, 5, 0xc8c0aa, 0, 9.4, 4);                    /* puente */
      for (var i = 0; i < 2; i++) { pCyl(q, 1.2, 1.3, 6.5, 0x2a2622, 0, 11.2, -6 - i * 8, 0, 0, 0, 10); pCyl(q, 1.32, 1.32, 0.9, 0xb83a2a, 0, 13.6, -6 - i * 8, 0, 0, 0, 10); }
      pCyl(q, 0.16, 0.2, 16, 0x4a3a2a, 0, 12, 20, 0, 0, 0, 6); pCyl(q, 0.16, 0.2, 14, 0x4a3a2a, 0, 11, -24, 0, 0, 0, 6);
      for (var k = 0; k < 9; k++) pBox(q, 7.6, 0.5, 0.6, 0x2a3a4a, 0, 5.1, -12 + k * 2.6);   /* ojos de buey en fila */
      for (var l = 0; l < 4; l++) pBox(q, 1.6, 0.9, 3.2, 0xece6d6, (l % 2 ? 4.6 : -4.6), 5.4, -10 + ((l / 2) | 0) * 9);  /* botes */
      pbMesh(q, g, VCM);
      g.position.set(X + x, Y + 0.2, z); g.rotation.y = ry + 1.5708;
      scene.add(g);
      C.ship = { g: g, t: 0, ry: ry + 1.5708, x: x, z: z };
      C.glows.push([x - 2, Y + 9.6, z, 0xffd890, 3.5], [x + 22, Y + 12, z, 0xff3020, 2.0]);
      K.sec('cevac'); K.signPost(452, 3.4, -176, -0.5, 3.6, 0.7, 'VAPOR «SANTA ORSOLA» · MUELLE 8', 0xd8d0bc);
    } catch (e) { if (window.console) console.warn('[C211] vapor', e); }
  }

  /* ---------------------------------------------------------------- interiores nuevos en solares libres
     (no se derriba nada: se buscan huecos que la cuadrícula de casas dejó vacíos junto a una calle) */
  C.newBld = [];
  function rectFree(x, z, hw, hd) {
    for (var i = 0; i < obstB.length; i++) {
      var b = obstB[i];
      if (b.step || (b.y0 || 0) >= 1.6 || b.h < 0.5) continue;
      if (Math.abs(X + x - b.x) < b.hw + hw && Math.abs(z - b.z) < b.hd + hd) return false;
    }
    for (var j = 0; j < obst.length; j++) if (Math.abs(X + x - obst[j].x) < obst[j].r + hw && Math.abs(z - obst[j].z) < obst[j].r + hd) return false;
    for (var m = 0; m < MINE.length; m++) if (Math.abs(MINE[m][0] - x) < MINE[m][2] + hw && Math.abs(MINE[m][1] - z) < MINE[m][2] + hd) return false;
    return true;
  }
  function findLot(box, w, d, label) {
    var best = null, bs = 1e9, segs = K.roads.concat(K.streets1);
    for (var x = box[0]; x <= box[2]; x += 3) for (var z = box[1]; z <= box[3]; z += 3) {
      var hw = w / 2, hd = d / 2;
      if (!K.landOK(x - hw, z - hd) || !K.landOK(x + hw, z + hd) || !K.landOK(x - hw, z + hd) || !K.landOK(x + hw, z - hd)) continue;
      if (K.coastZ(x) - (z + hd) < 8 || (x + hw > K.canal.x0 - 4 && x - hw < K.canal.x1 + 4)) continue;
      var nr = null, nd = 1e9, bad = false;
      for (var s = 0; s < segs.length; s++) {
        var sd = K.segD(x, z, segs[s]);
        if (sd[0] < segs[s][4] / 2 + Math.max(hw, hd) + 0.8) { bad = true; break; }
        if (sd[0] - segs[s][4] / 2 < nd) { nd = sd[0] - segs[s][4] / 2; nr = sd; }
      }
      if (bad || nd > 9) continue;
      var rd = 1e9;
      for (var r = 0; r < ROUTES.length; r++) rd = Math.min(rd, K.segD(x, z, ROUTES[r])[0]);
      if (rd < Math.max(hw, hd) + 5) continue;
      if (!rectFree(x, z, hw + 2.0, hd + 2.0)) continue;
      var sc = rd + nd * 2;             /* cerca de la ruta del jugador (que se vea), pegado a una calle */
      if (sc < bs) { bs = sc; best = { x: x, z: z, near: nr }; }
    }
    if (!best) { if (window.console) console.info('[C211] sin solar para', label); return null; }
    var vx = best.near[1] - best.x, vz = best.near[2] - best.z;
    best.face = Math.abs(vx) / (w / 2) > Math.abs(vz) / (d / 2) ? (vx > 0 ? 'e' : 'w') : (vz > 0 ? 's' : 'n');
    return best;
  }
  var INTERIORS = [
    { label: 'FARMACIA DEL MUELLE', box: [-505, -395, -180, -104], w: 13, d: 11, furn: 'curtiembre', wall: 0xc8b898, kind: 'farmacia' },
    { label: 'CORREOS Y TELÉGRAFOS', box: [-240, -520, 108, -402], w: 16, d: 12, furn: 'aduana', wall: 0xb8a888, kind: 'correos' },
    { label: 'HOSPITAL DE SANGRE', box: [140, -250, 320, -142], w: 16, d: 13, furn: 'estacion', wall: 0xd0c4a8, kind: 'hospital' },
    { label: 'PUESTO DE MANDO', box: [300, -430, 540, -300], w: 14, d: 12, furn: 'fortaleza', wall: 0xa49478, kind: 'mando' }
  ];
  function interiorsPass() {
    for (var i = 0; i < INTERIORS.length; i++) {
      var o = INTERIORS[i], L = findLot(o.box, o.w, o.d, o.label);
      if (!L) continue;
      sec(L.x, L.z);
      var n0 = VARESK21.buildings.length;
      K.hollow({ x: L.x, z: L.z, w: o.w, d: o.d, h: 6.8, fl: 2, door: L.face, dOff: 0, int: true, wall: o.wall, mat: 'pl', floor: 'ti', floor2: 'fl',
        quoin: true, furn: o.furn, shop: { face: L.face, wide: 5.0, sign: o.label, off: 0 } });
      var b = VARESK21.buildings[VARESK21.buildings.length - 1];
      if (VARESK21.buildings.length > n0 && b) { b.c211 = o.kind; b.name = o.label; }
      C.newBld.push({ kind: o.kind, label: o.label, x: L.x, z: L.z, face: L.face, b: b });
      mark(L.x, L.z, Math.max(o.w, o.d) / 2 + 1);
      C.stats.interiors++;
    }
  }

  /* ---------------------------------------------------------------- recompensas y documentos */
  C.picks = [];
  var PICK_G = null;
  function pickMesh(kind) {
    var T = THREE, g = new T.Group();
    PICK_G = PICK_G || {
      ammo: new T.BoxGeometry(0.42, 0.22, 0.26), med: new T.BoxGeometry(0.38, 0.22, 0.3), band: new T.CylinderGeometry(0.08, 0.08, 0.14, 8),
      gren: new T.CylinderGeometry(0.05, 0.05, 0.3, 8), doc: new T.BoxGeometry(0.3, 0.01, 0.22), mA: new T.MeshLambertMaterial({ color: 0x4a5a3a }),
      mM: new T.MeshLambertMaterial({ color: 0xe8e2d4 }), mR: new T.MeshBasicMaterial({ color: 0xb8231c }), mB: new T.MeshLambertMaterial({ color: 0xf0ece0 }),
      mG: new T.MeshLambertMaterial({ color: 0x3a4a2a }), mD: new T.MeshLambertMaterial({ color: 0xe8dcc0, emissive: 0x3a3428 }), cr: new T.BoxGeometry(0.2, 0.06, 0.012)
    };
    var P_ = PICK_G, m;
    if (kind === 'ammo') { m = new T.Mesh(P_.ammo, P_.mA); g.add(m); var l = new T.Mesh(P_.cr, P_.mB); l.position.set(0, 0, 0.135); g.add(l); }
    else if (kind === 'med') { g.add(new T.Mesh(P_.med, P_.mM)); var c1 = new T.Mesh(P_.cr, P_.mR); c1.position.z = 0.156; g.add(c1); var c2 = c1.clone(); c2.rotation.z = 1.5708; g.add(c2); }
    else if (kind === 'band') { for (var i = 0; i < 3; i++) { var b = new T.Mesh(P_.band, P_.mB); b.position.x = (i - 1) * 0.18; g.add(b); } }
    else if (kind === 'gren') { for (var j = 0; j < 2; j++) { var gr = new T.Mesh(P_.gren, P_.mG); gr.rotation.z = 1.5708; gr.position.z = (j - 0.5) * 0.12; g.add(gr); } }
    else { var d1 = new T.Mesh(P_.doc, P_.mD); g.add(d1); var d2 = new T.Mesh(P_.doc, P_.mD); d2.position.set(0.05, 0.012, 0.03); d2.rotation.y = 0.3; g.add(d2); }
    return g;
  }
  function addPick(kind, x, y, z, o) {
    o = o || {};
    var g = pickMesh(kind);
    g.position.set(X + x, y, z); g.rotation.y = rn() * 6;
    g.visible = false;
    VARESK21.V.g.add(g);
    var p = { kind: kind, x: x, y: y, z: z, g: g, doc: o.doc || null, taken: false, label: o.label || '' };
    C.picks.push(p); C.stats.picks++;
    if (kind === 'doc') C.stats.docs++;
    return p;
  }
  /* soporte bajo el objeto (mesita) por lotes, para que no quede en el suelo */
  function stand(x, z, y0) { K.mt('wd', function () { K.bx(0.7, 0.55, 0.5, pick(WOOD), x, y0 + 0.275, z, 0, rn() * 3, 0); }); }
  var SUPPLY = ['ammo', 'med', 'ammo', 'band', 'gren', 'ammo', 'med', 'band'];
  function lootPass() {
    var B = VARESK21.buildings.filter(function (b) { return b.kind === 'hollow' && b.loot && b.loot.length >= 4; });
    var docs = C.DOCS.slice(), di = 0, si = 0;
    /* documentos repartidos por barrio, en orden aproximado de la ruta del jugador */
    var order = B.slice().sort(function (a, b) { return a.x - b.x; });
    var fixedDoc = { farmacia: 'd11', correos: 'd15', hospital: 'd06', mando: 'd14' }, used = {};
    for (var k in fixedDoc) used[fixedDoc[k]] = 1;
    (C.RESERVED || []).forEach(function (id) { used[id] = 1; });
    var free = docs.filter(function (d) { return !used[d.id]; });
    for (var i = 0; i < order.length; i++) {
      var b = order[i], L = b.loot;
      sec(b.x, b.z);
      /* suministro en planta baja (sobre una mesita) */
      var s = L[0], kind = SUPPLY[si++ % SUPPLY.length];
      stand(s[0], s[2], s[1] - 0.2);
      addPick(kind, s[0], s[1] + 0.42, s[2]);
      /* documento: arriba si hay planta alta (premia subir), si no en planta baja */
      var doc = b.c211 ? C.DOCS.filter(function (d) { return d.id === fixedDoc[b.c211]; })[0] : free[di++];
      if (!doc) continue;
      var dp = L[3] || L[1];
      stand(dp[0], dp[2], dp[1] - 0.1);
      addPick('doc', dp[0], dp[1] + 0.47, dp[2], { doc: doc });
      if (rn() < 0.5 && L[2]) { var e = L[2]; addPick(pick(['ammo', 'band']), e[0], e[1] + 0.1, e[2]); }
    }
    C.freeDocs = free.slice(di).concat(docs.filter(function (d) { return (C.RESERVED || []).indexOf(d.id) >= 0; }));
  }
  C.addPickF = function (k, x, y, z, o) { return addPick(k, x, y, z, o); };
  /* documentos al aire libre, en escenas (se colocan desde vida.js con C.placeDoc) */
  C.placeDoc = function (x, y, z, id) {
    var d = (id && typeof id === 'object') ? id : C.DOCS.filter(function (q) { return q.id === id; })[0];
    if (!d) { d = (C.freeDocs || []).shift(); if (!d) return null; }
    else if (C.freeDocs) C.freeDocs = C.freeDocs.filter(function (q) { return q.id !== d.id; });
    return addPick('doc', x, y, z, { doc: d });
  };

  /* ---------------------------------------------------------------- lector de documentos (no pausa el combate) */
  var READ = { el: null, t: 0 };
  function readerEl() {
    if (READ.el) return READ.el;
    var st = document.createElement('style');
    st.textContent = '#c211doc{position:fixed;left:12px;bottom:110px;width:min(420px,78vw);max-height:46vh;overflow:auto;z-index:60;background:#e8dcc0;color:#2a2218;' +
      'font:14px/1.45 Georgia,serif;padding:14px 16px 12px;border:1px solid #6a5a40;box-shadow:0 6px 24px rgba(0,0,0,.55);display:none;-webkit-overflow-scrolling:touch;touch-action:pan-y}' +
      '#c211doc h3{margin:0 0 2px;font-size:16px;letter-spacing:.04em}#c211doc .m{font-size:12px;color:#5a4a34;margin-bottom:8px;font-style:italic}' +
      '#c211doc p{margin:0;white-space:pre-wrap}#c211doc .x{position:absolute;right:8px;top:6px;border:0;background:none;font:20px Georgia,serif;color:#5a4a34;padding:4px 8px}' +
      '#c211doc .n{margin-top:8px;font-size:11px;color:#6a5a40;text-align:right}';
    document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'c211doc';
    d.innerHTML = '<button class="x" type="button" aria-label="Cerrar">×</button><h3></h3><div class="m"></div><p></p><div class="n"></div>';
    d.querySelector('.x').addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); C.closeDoc(); });
    ['touchstart', 'pointerdown', 'mousedown'].forEach(function (ev) { d.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
    document.body.appendChild(d); READ.el = d; return d;
  }
  C.readDoc = function (doc) {
    var d = readerEl();
    d.querySelector('h3').textContent = doc.t;
    d.querySelector('.m').textContent = doc.f + ' · ' + doc.d;
    d.querySelector('p').textContent = doc.x;
    d.querySelector('.n').textContent = 'Documento ' + C.docCount() + ' de ' + C.DOCS.length + ' · se cierra solo en 25 s';
    d.style.display = 'block'; d.scrollTop = 0; READ.t = 25;
  };
  C.closeDoc = function () { if (READ.el) READ.el.style.display = 'none'; READ.t = 0; };
  C.docCount = function () { var n = 0; for (var k in C.got) if (C.got[k]) n++; return n; };
  C.got = {};
  try { C.got = JSON.parse(localStorage.getItem('c211docs') || '{}') || {}; } catch (e) { C.got = {}; }

  function take(p) {
    p.taken = true; p.g.visible = false;
    try {
      if (p.kind === 'ammo') {
        for (var k in P.weapons) { var w = P.weapons[k]; if (w && w.max) w.reserve = (w.reserve || 0) + Math.max(4, Math.round(w.max * (k === P.cur ? 2 : 1))); }
        feed('★ Munición recogida'); sfxUi('rel_end');
      } else if (p.kind === 'med') { P.hp = Math.min(100, P.hp + 50); feed('★ Botiquín · +50 de salud'); sfxUi('ld_hurt'); }
      else if (p.kind === 'band') { P.hp = Math.min(100, P.hp + 25); feed('★ Vendas · +25 de salud'); sfxUi('ld_hurt'); }
      else if (p.kind === 'gren') { P.grenades = Math.min(6, (P.grenades || 0) + 2); feed('★ Dos granadas'); sfxUi('g_pin'); }
      else if (p.doc) {
        C.got[p.doc.id] = 1;
        try { localStorage.setItem('c211docs', JSON.stringify(C.got)); } catch (e2) { }
        C.readDoc(p.doc);
        feed('★ Documento: «' + p.doc.t + '» (' + C.docCount() + '/' + C.DOCS.length + ')');
        sfxUi('fs_wood1');
      }
    } catch (e) { }
    if (p.onTake) { try { p.onTake(p); } catch (e3) { } }
  }
  function sfxUi(n) { try { if (typeof samp34 === 'function') samp34(n, 0.7, 1); } catch (e) { } }

  /* ---------------------------------------------------------------- USAR / indicación en pantalla */
  C.talkers = [];      /* vida.js añade {x,z,name,key,i,npc} */
  var PROMPT = { on: false };
  function nearest() {
    var pp = P.g.position, best = null, bd = 9;
    for (var i = 0; i < C.picks.length; i++) {
      var p = C.picks[i]; if (p.taken) continue;
      var d = Math.hypot(pp.x - X - p.x, pp.z - p.z) + Math.abs(pp.y - p.y) * 0.6;
      if (d < 1.9 && d < bd) { bd = d; best = { pick: p }; }
    }
    for (var j = 0; j < C.talkers.length; j++) {
      var t = C.talkers[j]; if (!t.on) continue;
      var n = t.npc && t.npc.g ? t.npc.g.position : null, tx = n ? n.x - X : t.x, tz = n ? n.z : t.z;
      var d2 = Math.hypot(pp.x - X - tx, pp.z - tz);
      if (d2 < 2.6 && d2 < bd) { bd = d2; best = { talk: t }; }
    }
    return best;
  }
  var LABEL = { ammo: 'Recoger munición', med: 'Recoger botiquín', band: 'Recoger vendas', gren: 'Recoger granadas', doc: 'Leer documento' };
  function promptTick() {
    var pr = document.getElementById('pr'); if (!pr) return;
    try { if (VARESK21.V.work) return; } catch (e) { }
    var n = nearest();
    if (n) {
      var txt = n.pick ? '[E / USAR] ' + LABEL[n.pick.kind] : '[E / USAR] Hablar con ' + n.talk.name;
      if (pr.textContent !== txt) pr.textContent = txt;
      PROMPT.on = true; PROMPT.txt = txt;
    } else if (PROMPT.on) { if (pr.textContent === PROMPT.txt) pr.textContent = ''; PROMPT.on = false; }
  }
  C.use = function () {
    var n = nearest();
    if (!n) return false;
    if (n.pick) { take(n.pick); return true; }
    var t = n.talk, L = C.TALK[t.key] || [];
    if (!L.length) return false;
    var ln = L[t.i % L.length]; t.i++;
    try { K.say(ln[0], ln[1], Math.min(6, 2.4 + ln[1].length / 22)); } catch (e) { try { say(ln[0] + ': ' + ln[1], 4); } catch (e2) { } }
    if (t.onTalk) try { t.onTalk(t); } catch (e3) { }
    return true;
  };
  function hookInteract() {
    if (window.__c211int || typeof window.interact !== 'function') return;
    var _i = window.interact;
    window.interact = function () {
      try { if (level === 21 && playing && C.on && C.use()) return; } catch (e) { }
      return _i.apply(this, arguments);
    };
    window.__c211int = 1;
  }

  /* ---------------------------------------------------------------- luces baratas (sprites aditivos, sin luces reales) */
  C.glows = [];
  var GLOW_T = null;
  function glowSprites() {
    try {
      if (!GLOW_T) {
        var c = document.createElement('canvas'); c.width = c.height = 64;
        var x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = gr; x.fillRect(0, 0, 64, 64); GLOW_T = new THREE.CanvasTexture(c);
      }
      C.glowS = [];
      for (var i = 0; i < C.glows.length; i++) {
        var g = C.glows[i];
        var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_T, color: g[3], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
        s.position.set(X + g[0], g[1], g[2]); s.scale.setScalar(g[4]);
        VARESK21.V.g.add(s); C.glowS.push(s);
      }
    } catch (e) { }
  }

  /* ---------------------------------------------------------------- construcción */
  function build() {
    var t0 = performance.now();
    K = VARESK21.kit; X = VARESK21.X21;
    ROUTES = K.routeList();
    SEED = 21011;
    C.glows.length = 0; C.picks.length = 0; C.flags.length = 0; C.newBld.length = 0; MINE.length = 0;
    try { interiorsPass(); } catch (e0) { warn('interiores', e0); }
    try { aidPost(-142, -321); } catch (e1) { warn('socorro', e1); }
    try { portPass(); } catch (e2) { warn('puerto', e2); }
    try { polePass(); } catch (e3) { warn('postes', e3); }
    try { streetPass(); } catch (e4) { warn('calles', e4); }
    try { laundryPass(); } catch (e5) { warn('tendederos', e5); }
    try { facadePass(); } catch (e6) { warn('fachadas', e6); }
    try { lootPass(); } catch (e7) { warn('recompensas', e7); }
    for (var i = 0; i < C.mods.length; i++) if (C.mods[i].build) { try { C.mods[i].build(K); } catch (e8) { warn('mod build', e8); } }
    try { glowSprites(); } catch (e9) { }
    C.stats.buildMs = Math.round(performance.now() - t0);
    C.built = true;
  }
  function warn(w, e) { C.errs = C.errs || []; C.errs.push(w + ': ' + (e && e.message)); if (window.console) console.warn('[C211]', w, e); }

  /* ---------------------------------------------------------------- bucle */
  var acc = 0;
  function tick(dt, pp) {
    if (!C.built || VARESK21.V.mode === 'bs') return;
    C.on = true;
    var t0 = performance.now();
    acc += dt;
    if (acc > 0.12) {    /* visibilidad de recompensas y banderas: 8 veces por segundo basta */
      var px = pp.x - X, pz = pp.z;
      for (var i = 0; i < C.picks.length; i++) {
        var p = C.picks[i];
        p.g.visible = !p.taken && Math.abs(px - p.x) < 40 && Math.abs(pz - p.z) < 40;
      }
      acc = 0;
      promptTick();
    }
    var T = (VARESK21.V.T || 0);
    for (var j = 0; j < C.picks.length; j++) { var q = C.picks[j]; if (q.g.visible) { q.g.rotation.y += dt * 0.8; q.g.position.y = q.y + Math.sin(T * 2 + j) * 0.03; } }
    for (var f = 0; f < C.flags.length; f++) {   /* bandera que ondea (6 segmentos) */
      var F = C.flags[f], a = F.g.attributes.position, b = F.base; F.t += dt * 3;
      if (Math.abs(pp.x - F.m.position.x) > 90 || Math.abs(pp.z - F.m.position.z) > 90) continue;
      for (var v = 0; v < a.count; v++) { var u = (b[v * 3] + 0.8) / 1.6; a.array[v * 3 + 2] = b[v * 3 + 2] + Math.sin(F.t + u * 4) * 0.12 * u; }
      a.needsUpdate = true;
    }
    if (C.ship) { C.ship.t += dt; C.ship.g.rotation.z = Math.sin(C.ship.t * 0.5) * 0.012; C.ship.g.position.y = K.seaY + 0.2 + Math.sin(C.ship.t * 0.7) * 0.12; }
    if (READ.t > 0) { READ.t -= dt; if (READ.t <= 0) C.closeDoc(); }
    for (var m = 0; m < C.mods.length; m++) if (C.mods[m].tick) { try { C.mods[m].tick(dt, pp); } catch (e) { warn('mod tick', e); C.mods[m].tick = null; } }
    var ms = performance.now() - t0; C.stats.ms = (C.stats.ms || 0) * 0.95 + ms * 0.05; C.stats.msMax = Math.max(C.stats.msMax || 0, ms);
  }
  function load(ph, cp) {
    if (VARESK21.V.mode === 'bs') return;
    C.ph = ph;
    if (ph === 0 && !cp) {
      try { setTimeout(function () { try { say('CAPÍTULO 21/1 · VARESK SITIADA · 19 DE OCTUBRE DE 1922', 5.0); } catch (e) { } }, 5200); } catch (e) { }
    }
    for (var m = 0; m < C.mods.length; m++) if (C.mods[m].load) { try { C.mods[m].load(ph, cp); } catch (e2) { warn('mod load', e2); } }
  }
  function leave() {
    C.on = false; C.closeDoc();
    for (var m = 0; m < C.mods.length; m++) if (C.mods[m].leave) { try { C.mods[m].leave(); } catch (e) { } }
  }

  function endHtml() { var h = ''; for (var m = 0; m < C.mods.length; m++) if (C.mods[m].endHtml) { try { h += C.mods[m].endHtml() || ''; } catch (e) { } } return h; }
  C.ext = { id: 'c211', build: build, tick: tick, load: load, leave: leave, endHtml: endHtml };
  C.selfTest = function () {
    return { built: !!C.built, stats: C.stats, picks: C.picks.length, docsTotal: C.DOCS.length, newBld: C.newBld.map(function (b) { return b.label + '@' + Math.round(b.x) + ',' + Math.round(b.z) + b.face; }),
      aid: !!C.aid, ship: !!C.ship, errs: C.errs || [], mods: C.mods.map(function (m) { return m.id; }) };
  };
  function boot() {
    if (!window.VARESK21 || !VARESK21.ext || !VARESK21.kit) return false;
    VARESK21.ext(C.ext); hookInteract(); return true;
  }
  if (!boot()) { var n = 0, iv = setInterval(function () { if (boot() || ++n > 60) clearInterval(iv); }, 250); }
  setTimeout(hookInteract, 1500);
})();
