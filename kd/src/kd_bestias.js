/* ============================================================================
   ORUN_BESTIAS · biblioteca reutilizable de criaturas de Orun (v1.0)
   ----------------------------------------------------------------------------
   Sin dependencias de KD: sólo THREE (r128) y document (canvas 2D). Pensada para reusarse en otros proyectos
   (Koruna IV, un futuro editor, un visor de bestiario...). Se carga ANTES de kd_mundo/kd_criaturas.

   QUÉ TRAE
   - Texturas procedurales en canvas (tileables, con mapa de relieve y de emisión):
       'piedra'   piedra tallada gris azulada: grano, vetas, cinceladas, glifos de ondas/anillos concéntricos (sin runas)
       'bronce'   bronce de Orun con pátina verdosa, golpes de martillo, relieve de anillos
       'piel'     piel pálida de Remanente: venas, manchas, cicatrices
       'escamas'  escamas húmedas del Drakhar (rombos solapados con brillo)
       'fundido'  basalto + bronce + carne fundidos (Mariscal), con vetas de aetherita
   - Materiales cacheados (B.mat) con atributo por vértice «aGlow»: las juntas/ranuras/núcleos/ojos emiten el color de
     la aetherita (azul verdoso frío) con B.mat(...).emissiveIntensity; los glifos de la textura también brillan un poco.
     Calidad 'alta' (Phong + relieve), 'media' (Lambert), 'baja' (Lambert sin mapa de emisión): B.setCalidad().
   - Constructor de mallas fusionadas (B.builder): cajas, troncos de pirámide, cilindros, esferas, con UV por tamaño real,
     color por vértice (se indica el color FINAL deseado: la textura sólo aporta relieve), oclusión falsa y brillo.
     Geometrías cacheadas por clave: varias criaturas comparten la misma BufferGeometry.
   - Esqueletos / jerarquías animables: B.rig (humanoide con los mismos nombres de huesos que el motor v50:
     l1 l2 k1 k2 b ch hd aR aL eR eL mR mL), B.pose (aplica ángulos con suavizado) y B.chain (cadenas de segmentos).
   - Criaturas: B.vigia, B.durmiente, B.desollado, B.drakhar, B.mariscal, y props: B.espadaPiedra.

   API (resumen; ver docs/CATALOGO_PIEZAS.md, sección «ORUN_BESTIAS»)
     var v = ORUN_BESTIAS.vigia({statue:true})          -> {g, u, byo, seam, core, cracks, sword?, ...}
     var d = ORUN_BESTIAS.durmiente({hood:true, sword:false})   -> {g, u, byo, seam, spear|weapon, ...}
     var r = ORUN_BESTIAS.desollado({seed:3})            -> {g, u, byo, ...}
     var k = ORUN_BESTIAS.drakhar({})                    -> {g, segs[14], eyeM, jaw, animate(t,v,lunge,breath), ...}
     var m = ORUN_BESTIAS.mariscal({})                   -> {g, u, byo, seam, sword, shield, ...}
     ORUN_BESTIAS.setSeam(c, 0..1.4)                     enciende/apaga las juntas luminosas de una criatura
     ORUN_BESTIAS.stats()                                {tex, mats, geos, tris}
     ORUN_BESTIAS.liberar()                              libera texturas, materiales y geometrías cacheados
   Todas las medidas están en metros locales sin escala (el llamador escala el grupo raíz g). Los modelos miran a +Z.
   ========================================================================== */
(function (root) {
  'use strict';
  var T = root.THREE;
  if (!T) { try { console.warn('[ORUN_BESTIAS] falta THREE'); } catch (e) { } return; }
  var B = root.ORUN_BESTIAS = root.ORUN_BESTIAS || {};
  B.version = '1.0';
  B.cfg = { tex: 256, calidad: 'alta', aniso: 4 };
  var TEX = {}, MATS = {}, GEO = {}, INFO = {}, uidn = 1;

  /* ------------------------------------------------------------------ paleta (colores FINALES; la textura aporta el relieve) */
  var PAL = B.PAL = {
    s0: 0x2c2e34, s1: 0x40434b, s2: 0x575b64, s3: 0x70747d, sd: 0x0a0b0e, seamA: 0x2e8296, core: 0x58b0ff, aeth: 0x62e6e0,
    br0: 0x2f4d3f, br1: 0x437058, br2: 0x71805a, brG: 0x94834a, cloth: 0x2b2e2a, cloth2: 0x3b3e35, leather: 0x3b342a, dry: 0x5c4c40, steel: 0x80918a, wood: 0x3b3128,
    sk0: 0x8f897b, sk1: 0x7a7468, sk2: 0x655f55, raw: 0x84423c, nail: 0xd0cab7, hair: 0x6e695d, milk: 0xe8e8de, rag: 0x3a372f,
    m0: 0x202127, m1: 0x33353c, m2: 0x484b54,
    h0: 0x2d3d39, h1: 0x3d4f49, h2: 0x212d2b, belly: 0x838670, bone: 0xb4ae96, tooth: 0xdad6c3, gill: 0x9c706a, mem: 0x252a2d
  };

  /* ------------------------------------------------------------------ utilidades de textura */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function mkc(n) { var c = document.createElement('canvas'); c.width = c.height = n; return c; }
  function rgba(r, g, b, a) { return 'rgba(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ',' + a + ')'; }
  /* ejecuta f(x,y) en (x,y) y en las copias envueltas si toca el borde: la textura queda tileable */
  function wrapDo(n, x, y, r, f) {
    var xs = [x], ys = [y]; if (x < r) xs.push(x + n); if (x > n - r) xs.push(x - n); if (y < r) ys.push(y + n); if (y > n - r) ys.push(y - n);
    for (var i = 0; i < xs.length; i++) for (var j = 0; j < ys.length; j++) f(xs[i], ys[j]);
  }
  function avgOf(c) {
    var t = mkc(16), x = t.getContext('2d'); x.drawImage(c, 0, 0, 16, 16); var d = x.getImageData(0, 0, 16, 16).data, r = 0, g = 0, b = 0, k = d.length / 4;
    for (var i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } return [r / k / 255, g / k / 255, b / k / 255];
  }
  /* contexto de dibujo triple: color (c), relieve (h) y emisión (e) */
  function ctx3(n, base, hbase) {
    var o = { n: n, c: mkc(n), h: mkc(n), e: mkc(n) }; o.x = o.c.getContext('2d'); o.hx = o.h.getContext('2d'); o.ex = o.e.getContext('2d');
    o.x.fillStyle = base; o.x.fillRect(0, 0, n, n); o.hx.fillStyle = hbase || '#808080'; o.hx.fillRect(0, 0, n, n); o.ex.fillStyle = '#000'; o.ex.fillRect(0, 0, n, n); return o;
  }
  function blots(o, R, k, rmin, rmax, cols, amin, amax, hv) {
    for (var i = 0; i < k; i++) {
      var r = rmin + R() * (rmax - rmin), x = R() * o.n, y = R() * o.n, c = cols[(R() * cols.length) | 0], a = amin + R() * (amax - amin);
      wrapDo(o.n, x, y, r, function (px, py) {
        o.x.fillStyle = rgba(c[0], c[1], c[2], a); o.x.beginPath(); o.x.arc(px, py, r, 0, 6.2832); o.x.fill();
        if (hv !== undefined) { o.hx.fillStyle = rgba(hv, hv, hv, a * .8); o.hx.beginPath(); o.hx.arc(px, py, r, 0, 6.2832); o.hx.fill(); }
      });
    }
  }
  function grain(o, R, k, light, dark, a) {
    for (var i = 0; i < k; i++) { var x = R() * o.n | 0, y = R() * o.n | 0, l = R() < .5, c = l ? light : dark; o.x.fillStyle = rgba(c[0], c[1], c[2], a * (.4 + R() * .6)); o.x.fillRect(x, y, 1 + (R() < .15 ? 1 : 0), 1); }
  }
  function line(o, pts, lw, cc, hc, ec, lc) {   /* trazo grabado: oscuro + borde claro + relieve hundido + emisión opcional */
    var P = function (ctx, w, col, dx) { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(pts[0][0] + dx, pts[0][1] + dx); for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] + dx, pts[i][1] + dx); ctx.stroke(); };
    o.x.lineCap = o.hx.lineCap = o.ex.lineCap = 'round';
    if (cc) P(o.x, lw, cc, 0); if (lc) P(o.x, lw * .5, lc, 1.1); if (hc) P(o.hx, lw * 1.3, hc, 0); if (ec) P(o.ex, lw * .8, ec, 0);
  }
  function arcPts(cx, cy, r, a0, a1, st) { var p = [], a; for (a = a0; a <= a1; a += st || .2) p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); return p; }
  /* glifos de Orun: anillos concéntricos (con tramos interrumpidos) y bandas de ondas. Nunca runas. */
  function glyphs(o, R, ec, strong) {
    var n = o.n, sets = [[n * .27, n * .3, [7, 13, 19, 25, 31]], [n * .76, n * .7, [6, 11, 16, 22]]], i, j, p;
    for (i = 0; i < sets.length; i++) {
      var cx = sets[i][0], cy = sets[i][1], rs = sets[i][2];
      for (j = 0; j < rs.length; j++) {
        var a0 = R() * 6.28, span = 2.6 + R() * 3.4;
        wrapDo(n, cx, cy, rs[j] + 4, function (px, py) { line(o, arcPts(px, py, rs[j], a0, a0 + span, .15), 2.2, 'rgba(14,16,22,.55)', 'rgba(30,30,30,.9)', ec, 'rgba(225,232,240,.2)'); });
      }
      /* punto central y marca radial corta */
      wrapDo(n, cx, cy, 6, function (px, py) { o.x.fillStyle = 'rgba(14,16,22,.6)'; o.x.beginPath(); o.x.arc(px, py, 2.5, 0, 6.2832); o.x.fill(); o.hx.fillStyle = '#303030'; o.hx.beginPath(); o.hx.arc(px, py, 2.5, 0, 6.2832); o.hx.fill(); if (ec) { o.ex.fillStyle = ec; o.ex.beginPath(); o.ex.arc(px, py, 2, 0, 6.2832); o.ex.fill(); } });
    }
    for (j = 0; j < 3; j++) {   /* banda de ondas */
      p = []; for (var x = -4; x <= n + 4; x += 4) p.push([x, n * .9 + j * 5 + Math.sin(x * .14 + j) * 3]);
      line(o, p, 1.8, 'rgba(14,16,22,.5)', 'rgba(40,40,40,.85)', ec, 'rgba(225,232,240,.16)');
    }
  }

  /* ------------------------------------------------------------------ generadores */
  var GEN = {};
  GEN.piedra = function (n, R, o) {
    o = o || ctx3(n, '#7d8088'); var x = o.x, i;
    blots(o, R, 420, 3, 19, [[195, 200, 212], [36, 38, 46], [120, 112, 100], [90, 100, 112]], .03, .09, 128);
    for (i = 0; i < 8; i++) {   /* vetas de estrato */
      var y0 = R() * n, pts = []; for (var xx = -4; xx <= n + 4; xx += 8) pts.push([xx, y0 + Math.sin(xx * .05 + i) * 5 + Math.sin(xx * .17) * 1.4]);
      line(o, pts, 1 + R() * 3, 'rgba(20,22,30,' + (.05 + R() * .07) + ')', null);
    }
    for (i = 0; i < 26; i++) {   /* cinceladas: golpes paralelos cortos */
      var bx = R() * n, by = R() * n, an = .5 + R() * .5, len = 12 + R() * 14, k;
      for (k = 0; k < 6; k++) { var ox = bx - Math.sin(an) * k * 3, oy = by + Math.cos(an) * k * 3; wrapDo(n, ox, oy, len, function (px, py) { line(o, [[px, py], [px + Math.cos(an) * len, py + Math.sin(an) * len]], 1, 'rgba(18,20,26,.17)', 'rgba(60,60,60,.7)'); }); }
    }
    for (i = 0; i < 46; i++) { var px = R() * n, py = R() * n, rr = 1 + R() * 2.4; wrapDo(n, px, py, rr, function (a, b) { x.fillStyle = 'rgba(12,14,20,.38)'; x.beginPath(); x.ellipse(a, b, rr, rr * .7, 0, 0, 6.2832); x.fill(); o.hx.fillStyle = 'rgba(40,40,40,.8)'; o.hx.beginPath(); o.hx.ellipse(a, b, rr, rr * .7, 0, 0, 6.2832); o.hx.fill(); }); }
    grain(o, R, 3200, [215, 220, 232], [22, 24, 32], .16);
    glyphs(o, R, 'rgba(98,230,224,.55)');
    return o;
  };
  GEN.bronce = function (n, R) {
    var o = ctx3(n, '#8c7842'), x = o.x, i;
    blots(o, R, 70, 12, 34, [[66, 150, 120], [58, 130, 108], [90, 165, 135]], .12, .3, 150);   /* verdín */
    blots(o, R, 90, 4, 16, [[60, 44, 24], [40, 34, 20], [150, 120, 60]], .06, .16, 118);
    for (i = 0; i < 34; i++) {   /* chorreaduras verdosas */
      var sx = R() * n, sy = R() * n, ln = 18 + R() * 50, w = 1 + R() * 3;
      wrapDo(n, sx, sy, ln, function (px, py) { var gr = x.createLinearGradient(0, py, 0, py + ln); gr.addColorStop(0, 'rgba(70,158,126,.28)'); gr.addColorStop(1, 'rgba(70,158,126,0)'); x.fillStyle = gr; x.fillRect(px, py, w, ln); });
    }
    for (i = 0; i < 120; i++) { var dx = R() * n, dy = R() * n, dr = 2 + R() * 4; wrapDo(n, dx, dy, dr, function (a, b) { x.strokeStyle = 'rgba(30,24,12,.22)'; x.lineWidth = 1.2; x.beginPath(); x.arc(a, b, dr, 0, 6.2832); x.stroke(); x.strokeStyle = 'rgba(240,226,160,.15)'; x.beginPath(); x.arc(a + 1, b + 1, dr, .6, 2.4); x.stroke(); o.hx.fillStyle = 'rgba(70,70,70,.5)'; o.hx.beginPath(); o.hx.arc(a, b, dr, 0, 6.2832); o.hx.fill(); }); }
    for (i = 0; i < 80; i++) { var ax = R() * n, ay = R() * n, aa = R() * 6.28, al = 6 + R() * 22; wrapDo(n, ax, ay, al, function (px, py) { line(o, [[px, py], [px + Math.cos(aa) * al, py + Math.sin(aa) * al]], .8, 'rgba(235,225,170,.2)', null); }); }
    /* relieve de anillos concéntricos y friso de ondas */
    var rc = [[n * .5, n * .5, [14, 22, 30, 38, 46, 56]]];
    rc.forEach(function (c) { c[2].forEach(function (r, k) { wrapDo(n, c[0], c[1], r + 3, function (px, py) { line(o, arcPts(px, py, r, 0, 6.3, .12), 2 + (k % 2), 'rgba(24,30,18,.45)', 'rgba(210,210,210,.9)', null, 'rgba(240,232,180,.28)'); }); }); });
    for (i = 0; i < 2; i++) { var p = []; for (var xx = -4; xx <= n + 4; xx += 4) p.push([xx, n * (.1 + i * .8) + Math.sin(xx * .16) * 3.4]); line(o, p, 2, 'rgba(24,30,18,.4)', 'rgba(210,210,210,.9)', null, 'rgba(240,232,180,.25)'); }
    grain(o, R, 2800, [255, 240, 190], [20, 20, 10], .15);
    return o;
  };
  GEN.piel = function (n, R) {
    var o = ctx3(n, '#bdb3a2'), x = o.x, i;
    blots(o, R, 160, 6, 26, [[150, 160, 172], [210, 160, 156], [120, 110, 98], [226, 216, 200]], .04, .1, 120);
    for (i = 0; i < 16; i++) {   /* venas */
      var px = R() * n, py = R() * n, a = R() * 6.28, pts = [[px, py]], k;
      for (k = 0; k < 18; k++) { a += (R() - .5) * 1.1; px += Math.cos(a) * 6; py += Math.sin(a) * 6; pts.push([px, py]); }
      line(o, pts, 1.1, 'rgba(96,120,160,.3)', null);
    }
    for (i = 0; i < 9; i++) { var sx = R() * n, sy = R() * n, a2 = R() * 6.28, l = 8 + R() * 14; wrapDo(n, sx, sy, l, function (a, b) { line(o, [[a, b], [a + Math.cos(a2) * l, b + Math.sin(a2) * l]], 1.2, 'rgba(176,96,96,.42)', null, null, 'rgba(240,220,210,.2)'); }); }
    blots(o, R, 36, 6, 22, [[70, 52, 40], [90, 80, 66]], .05, .1);
    grain(o, R, 2400, [240, 232, 220], [60, 50, 44], .12);
    return o;
  };
  GEN.escamas = function (n, R) {
    var o = ctx3(n, '#3c4a46', '#707070'), x = o.x, cols = 12, s = n / cols, rows = 20, dy = n / rows, r, c;
    for (r = -1; r < rows + 1; r++) for (c = -1; c < cols + 1; c++) {
      var cx = (c + (r & 1 ? .5 : 0)) * s + s * .5, cy = r * dy + s * .45, v = R(), rr = 52 + v * 34, gg = 66 + v * 40, bb = 60 + v * 32;
      wrapDo(n, cx, cy, s, function (px, py) {
        var gr = x.createRadialGradient(px, py - s * .1, 1, px, py, s * .62); gr.addColorStop(0, rgba(rr + 34, gg + 36, bb + 30, 1)); gr.addColorStop(.6, rgba(rr, gg, bb, 1)); gr.addColorStop(1, rgba(rr * .5, gg * .55, bb * .5, 1));
        x.fillStyle = gr; x.beginPath(); x.moveTo(px - s * .52, py - s * .2); x.quadraticCurveTo(px - s * .5, py + s * .62, px, py + s * .66); x.quadraticCurveTo(px + s * .5, py + s * .62, px + s * .52, py - s * .2); x.quadraticCurveTo(px, py - s * .42, px - s * .52, py - s * .2); x.fill();
        x.strokeStyle = 'rgba(14,22,20,.8)'; x.lineWidth = 1.3; x.stroke();
        x.strokeStyle = 'rgba(210,235,230,.3)'; x.lineWidth = 1; x.beginPath(); x.arc(px - s * .1, py + s * .05, s * .28, 3.4, 4.5); x.stroke();   /* brillo de humedad */
        var hg = o.hx.createRadialGradient(px, py, 1, px, py, s * .6); hg.addColorStop(0, 'rgba(235,235,235,1)'); hg.addColorStop(1, 'rgba(60,60,60,1)'); o.hx.fillStyle = hg; o.hx.beginPath(); o.hx.arc(px, py + s * .1, s * .55, 0, 6.2832); o.hx.fill();
      });
    }
    blots(o, R, 40, 8, 26, [[20, 30, 28], [150, 160, 140]], .05, .1);
    grain(o, R, 1800, [200, 230, 225], [10, 16, 14], .12);
    return o;
  };
  GEN.fundido = function (n, R) {
    var o = ctx3(n, '#5a5d66'), x = o.x, i;
    GEN.piedra(n, R, o);
    blots(o, R, 40, 10, 30, [[84, 150, 116], [150, 130, 70]], .12, .26, 140);       /* bronce fundido en la piedra */
    blots(o, R, 18, 12, 28, [[120, 72, 64], [92, 60, 56]], .2, .34, 110);              /* carne fundida con la armadura */
    for (i = 0; i < 9; i++) {   /* vetas de aetherita en grietas */
      var px = R() * n, py = R() * n, a = R() * 6.28, pts = [[px, py]], k;
      for (k = 0; k < 14; k++) { a += (R() - .5) * 1.4; px += Math.cos(a) * 7; py += Math.sin(a) * 7; pts.push([px, py]); }
      line(o, pts, 2, 'rgba(8,10,14,.75)', 'rgba(30,30,30,1)', 'rgba(98,230,224,.9)', null);
    }
    return o;
  };

  /* contraste de cada textura (1 = completo): se mezcla con el color medio para que el relieve no «centellee» de lejos */
  var CONTRAST = { piedra: .62, bronce: .5, piel: .6, escamas: .72, fundido: .6 }, BUMP = { piedra: .5, bronce: .4, escamas: .8, fundido: .5 };
  /* devuelve {map,bump,emis,avg}; cacheado por tipo */
  B.tex = function (kind) {
    if (TEX[kind]) return TEX[kind];
    var n = B.cfg.tex, seed = { piedra: 11, bronce: 23, piel: 37, escamas: 51, fundido: 67 }[kind] || 5, R = rng(seed), o = GEN[kind](n, R);
    var av = avgOf(o.c), cx = o.c.getContext('2d'); cx.fillStyle = rgba(av[0] * 255, av[1] * 255, av[2] * 255, 1 - (CONTRAST[kind] || .6)); cx.fillRect(0, 0, n, n);   /* atenúa el contraste */
    /* relieve suavizado (copias en mosaico para que el desenfoque sea tileable) */
    var big = mkc(n * 3), bx = big.getContext('2d'), i, j; for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) bx.drawImage(o.h, i * n, j * n);
    var hb = mkc(n), hx = hb.getContext('2d'); try { hx.filter = 'blur(1px)'; } catch (e) { } hx.drawImage(big, -n, -n); hx.filter = 'none';
    var mk = function (c) { var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = B.cfg.aniso; return t; };
    var r = { map: mk(o.c), bump: mk(hb), emis: kind === 'bronce' || kind === 'piel' || kind === 'escamas' ? null : mk(o.e), avg: avgOf(o.c) };
    TEX[kind] = r; return r;
  };

  /* ------------------------------------------------------------------ materiales */
  /* Brillo de aetherita: uniforme propio uGlow (el emissiveIntensity de Phong/Lambert no existe en r128). Cada material
     tiene su valor: m.emissiveIntensity (0..1.5) lo controla. Las piezas con aGlow=1 brillan entero; el mapa de emisión
     de la textura (glifos, vetas) brilla con el mismo uniforme. */
  function addGlow(m, col) {
    var uG = { value: 0 }, uC = { value: new T.Color(col === undefined ? PAL.aeth : col) };
    m.userData.uG = uG; m.userData.uC = uC;
    Object.defineProperty(m, 'emissiveIntensity', { get: function () { return uG.value; }, set: function (v) { uG.value = v; }, configurable: true });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uGlow = uG; sh.uniforms.uGlowCol = uC;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;\nuniform float uGlow;\nuniform vec3 uGlowCol;')
        .replace('#include <emissivemap_fragment>', '#ifdef USE_EMISSIVEMAP\ntotalEmissiveRadiance += uGlowCol * uGlow * texture2D(emissiveMap, vUv).rgb;\n#endif\ntotalEmissiveRadiance += uGlowCol * uGlow * vGlow;');
    };
    m.customProgramCacheKey = function () { return 'orunGlow'; };
  }
  var SPEC = { piedra: [0x0e0f10, 10, 1], bronce: [0x1c1c14, 24, 1], piel: [0x000000, 1, 0], escamas: [0x586866, 50, 1], fundido: [0x1c1e20, 14, 1] };
  /* B.mat(tipo,{own:true}) -> material compartido (o propio, para animar la emisión sin afectar a otras criaturas) */
  B.mat = function (kind, o) {
    o = o || {}; var key = kind + '|' + B.cfg.calidad; if (!o.own && MATS[key]) return MATS[key];
    var t = B.tex(kind), q = B.cfg.calidad, sp = SPEC[kind], opt = { map: t.map, vertexColors: true };
    if (t.emis && q !== 'baja') opt.emissiveMap = t.emis;
    var m;
    if (q === 'alta' && sp[2] > 0) { opt.bumpMap = t.bump; opt.bumpScale = BUMP[kind] || .5; opt.specular = new T.Color(sp[0]); opt.shininess = sp[1]; m = new T.MeshPhongMaterial(opt); }
    else m = new T.MeshLambertMaterial(opt);
    addGlow(m); m.emissiveIntensity = o.seam === undefined ? 0 : o.seam; m.userData.kind = kind; if (!o.own) MATS[key] = m; else m.userData.own = true;
    return m;
  };
  B.setCalidad = function (q) { B.cfg.calidad = q; };
  /* material de color plano emisivo (núcleo, ojos): no depende de la luz */
  B.glowMat = function (col, o) { o = o || {}; return new T.MeshBasicMaterial({ color: col, fog: false, transparent: !!o.opacity, opacity: o.opacity === undefined ? 1 : o.opacity }); };

  /* ------------------------------------------------------------------ constructor de mallas fusionadas */
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _n3 = new T.Matrix3(), _v = new T.Vector3(), _nn = new T.Vector3();
  function Builder(kind) {
    this.kind = kind; var t = B.tex(kind); this.avg = t.avg; this.P = []; this.N = []; this.C = []; this.UV = []; this.G = []; this.I = []; this.cnt = 0; this.tile = 1;
  }
  function hash3(x, y, z) { var h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return h - Math.floor(h); }
  /* o: s [sx,sy,sz] escala previa | glow 0..1 | k factor de brillo | ao oscurecimiento inferior | t tamaño de baldosa | m modo UV 'box'|'cyl'|'sph' | r radio (cyl/sph) | hh semialtura */
  Builder.prototype.add = function (g, col, x, y, z, rx, ry, rz, o) {
    o = o || {}; var s = o.s, sx = s ? s[0] : 1, sy = s ? s[1] : 1, sz = s ? s[2] : 1, mode = o.m || 'box', tile = o.t || this.tile;
    _e.set(rx || 0, ry || 0, rz || 0, 'XYZ'); _q.setFromEuler(_e); _p.set(x || 0, y || 0, z || 0); _s.set(sx, sy, sz); _m.compose(_p, _q, _s); _n3.getNormalMatrix(_m);
    var pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, ia = g.index, base = this.cnt, i, k = o.k === undefined ? 1 : o.k, ao = o.ao === undefined ? .24 : o.ao;
    var cr = ((col >> 16) & 255) / 255 / this.avg[0] * k, cg = ((col >> 8) & 255) / 255 / this.avg[1] * k, cb = (col & 255) / 255 / this.avg[2] * k;
    var ou = hash3(x || 0, y || 0, z || 0), ov = hash3(z || 0, x || 0, (y || 0) + 3), hh = o.hh || 0, glow = o.glow || 0, circ = 6.2832 * (o.r || .1) * ((sx + sz) * .5);
    if (!hh) { g.computeBoundingBox(); hh = Math.max(.001, (g.boundingBox.max.y - g.boundingBox.min.y) * .5 * sy); }
    var cy0 = (g.boundingBox ? (g.boundingBox.max.y + g.boundingBox.min.y) * .5 : 0) * sy;
    for (i = 0; i < pa.count; i++) {
      var lx = pa.getX(i) * sx, ly = pa.getY(i) * sy, lz = pa.getZ(i) * sz;
      _nn.set(na.getX(i) / sx, na.getY(i) / sy, na.getZ(i) / sz).normalize(); var ax = Math.abs(_nn.x), ay = Math.abs(_nn.y), az = Math.abs(_nn.z), u, v;
      if (mode === 'cyl' && ay < .9) { u = ua.getX(i) * circ / tile; v = ly / tile; }
      else if (mode === 'sph') { u = ua.getX(i) * circ / tile; v = ua.getY(i) * 3.1416 * (o.r || .1) / tile; }
      else if (ax >= ay && ax >= az) { u = lz / tile; v = ly / tile; } else if (ay >= az) { u = lx / tile; v = lz / tile; } else { u = lx / tile; v = ly / tile; }
      this.UV.push(u + ou, v + ov);
      _v.set(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(_m); this.P.push(_v.x, _v.y, _v.z);
      _n.set(na.getX(i), na.getY(i), na.getZ(i)).applyMatrix3(_n3).normalize(); this.N.push(_n.x, _n.y, _n.z);
      var sh = 1 - ao * (1 - (ly - cy0 + hh) / (2 * hh)); sh = sh < .55 ? .55 : sh > 1 ? 1 : sh;
      this.C.push(cr * sh, cg * sh, cb * sh); this.G.push(glow);
    }
    for (i = 0; i < ia.count; i++) this.I.push(base + ia.getX(i));
    this.cnt += pa.count; g.dispose();
  };
  var _n = new T.Vector3();
  Builder.prototype.box = function (w, h, d, col, x, y, z, rx, ry, rz, o) { o = o || {}; var s = o.s; o.s = [w * (s ? s[0] : 1), h * (s ? s[1] : 1), d * (s ? s[2] : 1)]; this.add(new T.BoxGeometry(1, 1, 1), col, x, y, z, rx, ry, rz, o); return this; };
  Builder.prototype.cyl = function (rt, rb, h, col, x, y, z, rx, ry, rz, seg, o) { o = o || {}; o.m = 'cyl'; o.r = (rt + rb) * .5; o.hh = h * .5; this.add(new T.CylinderGeometry(rt, rb, h, seg || 8, 1), col, x, y, z, rx, ry, rz, o); return this; };
  Builder.prototype.sph = function (r, col, x, y, z, sx, sy, sz, seg, o) { o = o || {}; o.m = 'sph'; o.r = r; o.s = [sx || 1, sy || 1, sz || 1]; o.hh = r * (sy || 1); this.add(new T.SphereGeometry(r, seg || 8, Math.max(4, (seg || 8) >> 1)), col, x, y, z, 0, 0, 0, o); return this; };
  /* tronco de caja: ancho/fondo superiores (wt,dt) e inferiores (wb,db) distintos, altura h centrada en el origen */
  Builder.prototype.fr = function (wt, dt, wb, db, h, col, x, y, z, rx, ry, rz, o) {
    var g = new T.BoxGeometry(1, 1, 1), pa = g.attributes.position, i; for (i = 0; i < pa.count; i++) { var up = pa.getY(i) > 0; pa.setXYZ(i, pa.getX(i) * (up ? wt : wb), pa.getY(i) * h, pa.getZ(i) * (up ? dt : db)); }
    g.computeVertexNormals(); o = o || {}; o.hh = h * .5; this.add(g, col, x, y, z, rx, ry, rz, o); return this;
  };
  Builder.prototype.geometry = function () {
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.UV, 2)); g.setAttribute('aGlow', new T.Float32BufferAttribute(this.G, 1)); g.setIndex(this.I); g.computeBoundingSphere(); return g;
  };
  B.builder = function (kind) { return new Builder(kind); };
  /* geometría cacheada: clave -> fn(builder); el llamador agrega un Mesh con el material que quiera */
  B.geo = function (key, kind, fn) {
    var k = kind + ':' + key; if (GEO[k]) return GEO[k]; var b = new Builder(kind); fn(b); return (GEO[k] = b.geometry());
  };
  function part(parent, key, kind, mat, fn) { var m = new T.Mesh(B.geo(key, kind, fn), mat); parent.add(m); return m; }
  B.part = part;

  /* ------------------------------------------------------------------ esqueletos */
  B.rig = function (s) {
    s = Object.assign({ hipY: .8, hipX: .17, thigh: .4, chestY: .15, neckY: .74, shX: .46, shY: .58, upper: .36, fore: .42 }, s || {});
    var g = new T.Group(), u = {}, G = function (par, x, y, z) { var o = new T.Group(); o.position.set(x, y, z); par.add(o); return o; };
    u.l1 = G(g, -s.hipX, s.hipY, 0); u.l2 = G(g, s.hipX, s.hipY, 0); u.k1 = G(u.l1, 0, -s.thigh, 0); u.k2 = G(u.l2, 0, -s.thigh, 0);
    u.b = G(g, 0, s.hipY, 0); u.ch = G(u.b, 0, s.chestY, 0); u.hd = G(u.ch, 0, s.neckY, 0);
    u.aR = G(u.ch, -s.shX, s.shY, 0); u.aL = G(u.ch, s.shX, s.shY, 0); u.aR.rotation.order = u.aL.rotation.order = 'YXZ';
    u.eR = G(u.aR, 0, -s.upper, 0); u.eL = G(u.aL, 0, -s.upper, 0); u.mR = G(u.eR, 0, -s.fore, 0); u.mL = G(u.eL, 0, -s.fore, 0);
    g.userData = u; return { g: g, u: u, byo: s.hipY - .8, spec: s };
  };
  var DEF = { L1: 0, L2: 0, K1: 0, K2: 0, AR: 0, AL: 0, ER: 0, EL: 0, ARY: 0, ALY: 0, BY: .8, BX: 0, HX: 0, HY: 0, Y: 0, RX: 0, BZ: 0 };
  /* pose: mismos nombres que U.applyPose del motor (L1 L2 K1 K2 AR AL ER EL ARY ALY BY BX BZ HX HY Y RX); k = suavizado 0..1 */
  B.pose = function (g, u, o, k, st) {
    var G = function (n) { return o[n] !== undefined ? o[n] : DEF[n]; }, b = function (a, t) { return a + (t - a) * k; };
    u.l1.rotation.x = b(u.l1.rotation.x, G('L1')); u.l2.rotation.x = b(u.l2.rotation.x, G('L2')); u.k1.rotation.x = b(u.k1.rotation.x, G('K1')); u.k2.rotation.x = b(u.k2.rotation.x, G('K2'));
    u.aR.rotation.x = b(u.aR.rotation.x, G('AR')); u.aL.rotation.x = b(u.aL.rotation.x, G('AL')); u.aR.rotation.y = b(u.aR.rotation.y, G('ARY')); u.aL.rotation.y = b(u.aL.rotation.y, G('ALY'));
    u.eR.rotation.x = b(u.eR.rotation.x, G('ER')); u.eL.rotation.x = b(u.eL.rotation.x, G('EL'));
    u.b.position.y = b(u.b.position.y, G('BY') + (st.byo || 0)); u.b.rotation.x = b(u.b.rotation.x, G('BX')); u.b.rotation.z = b(u.b.rotation.z, G('BZ'));
    u.hd.rotation.x = b(u.hd.rotation.x, G('HX')); u.hd.rotation.y = b(u.hd.rotation.y, G('HY')); st.yo = b(st.yo || 0, G('Y')); g.rotation.x = b(g.rotation.x, G('RX'));
  };
  /* cadena de segmentos: n grupos con {g,len,w}; fn(i) -> {len,w} */
  B.chain = function (n, fn, parent) { var segs = [], i; for (i = 0; i < n; i++) { var d = fn(i), g = new T.Group(); if (parent) parent.add(g); segs.push({ g: g, len: d.len, w: d.w, x: 0, y: 0, z: 0, yaw: 0 }); } return segs; };
  B.setSeam = function (c, v) { if (c && c.seam) c.seam.emissiveIntensity = v; };

  /* ================================================================== VIGÍA DE ORUN */
  var SEAMA = PAL.seamA;
  function seam(b, w, h, d, x, y, z, rx, ry, rz, gl) { b.box(w, h, d, SEAMA, x, y, z, rx || 0, ry || 0, rz || 0, { glow: gl === undefined ? 1 : gl, ao: 0 }); }
  /* espada de piedra clavada (origen en el remate del pomo, hoja hacia -Y) */
  B.espadaPiedra = function (len) {
    len = Math.round((len || 1.6) * 20) / 20; var m = B.mat('piedra'), g = new T.Group();
    part(g, 'espada' + len, 'piedra', m, function (b) {
      b.cyl(.11, .11, .06, PAL.s3, 0, -.02, 0, 0, 0, 0, 10); b.cyl(.075, .075, .05, PAL.s1, 0, -.065, 0, 0, 0, 0, 10); b.cyl(.04, .045, .34, PAL.s0, 0, -.25, 0, 0, 0, 0, 7);
      b.cyl(.06, .06, .05, PAL.s2, 0, -.2, 0, 0, 0, 0, 8); b.cyl(.06, .06, .05, PAL.s2, 0, -.34, 0, 0, 0, 0, 8);
      b.box(.84, .13, .17, PAL.s2, 0, -.48, 0); b.box(.14, .17, .21, PAL.s3, .42, -.48, 0); b.box(.14, .17, .21, PAL.s3, -.42, -.48, 0); b.box(.2, .06, .2, PAL.s3, 0, -.55, 0);
      b.fr(.24, .075, .2, .07, len - .72, PAL.s2, 0, -.55 - (len - .72) / 2, 0); b.fr(.2, .07, 0.04, .05, .22, PAL.s3, 0, -len + .08, 0, 0, 0, 0, { ao: 0 });
      b.box(.03, len - 1.05, .08, PAL.s0, 0, -.55 - (len - .72) / 2 - .04, 0, 0, 0, 0, { ao: 0 }); b.box(.05, .6, .02, PAL.s3, 0, -.9, .045, 0, 0, 0, { ao: 0 });
    });
    return g;
  };

  B.vigia = function (o) {
    o = o || {}; var M = B.mat('piedra', { own: true, seam: o.statue ? 0 : .9 }), R = B.rig({ hipY: 1.35, hipX: .25, thigh: .62, upper: .5, fore: .72 }), u = R.u, P = PAL, vk = 'vg', c = { g: R.g, u: u, byo: R.byo, seam: M, mat: M, type: 'vigia' };
    [[u.l1, u.k1, -1], [u.l2, u.k2, 1]].forEach(function (a) {
      var sg = a[2], sk = sg < 0 ? 'r' : 'l';
      part(a[0], vk + 'l' + sk, 'piedra', M, function (b) {
        b.box(.5, .12, .52, P.s3, 0, -.04, 0); b.fr(.44, .48, .4, .44, .52, P.s1, 0, -.32, 0); b.box(.36, .38, .1, P.s2, 0, -.3, .26, .06); b.box(.08, .4, .36, P.s2, sg * .25, -.3, 0); b.box(.38, .4, .08, P.s0, 0, -.3, -.25);
        b.box(.1, .3, .1, P.s3, sg * .22, -.2, .25, 0, 0, sg * .1);
        seam(b, .3, .06, .36, 0, -.6, 0, 0, 0, 0, 1); b.box(.34, .18, .16, P.s3, 0, -.58, .22, -.1); seam(b, .02, .3, .02, sg * .2, -.3, .27);
      });
      part(a[1], vk + 'k' + sk, 'piedra', M, function (b) {
        b.fr(.38, .42, .48, .5, .54, P.s1, 0, -.33, 0); b.box(.32, .46, .1, P.s2, 0, -.34, .28, .05); b.box(.34, .4, .08, P.s0, 0, -.33, -.27); b.box(.08, .34, .34, P.s2, sg * .26, -.32, 0);
        b.cyl(.23, .25, .1, P.s2, 0, -.62, 0, 0, 0, 0, 8); b.cyl(.235, .235, .03, SEAMA, 0, -.585, 0, 0, 0, 0, 8, { glow: .9, ao: 0 });
        b.box(.52, .13, .64, P.s1, 0, -.67, .1); b.box(.44, .1, .24, P.s2, 0, -.68, .5); b.box(.4, .12, .16, P.s0, 0, -.66, -.27); for (var i = -1; i <= 1; i++) b.box(.1, .07, .14, P.s3, i * .15, -.7, .62);
      });
    });
    part(u.b, vk + 'b', 'piedra', M, function (b) {
      b.box(.88, .2, .56, P.s1, 0, .02, 0); b.box(.94, .1, .6, P.s3, 0, .16, 0); seam(b, .7, .035, .5, 0, .22, 0, 0, 0, 0, .8);
      b.box(.3, .54, .09, P.s2, -.28, -.22, .29, .08); b.box(.3, .54, .09, P.s2, .28, -.22, .29, .08); b.box(.26, .6, .09, P.s3, 0, -.25, .3, .08); b.box(.62, .56, .09, P.s0, 0, -.22, -.29);
      b.box(.1, .4, .42, P.s1, -.5, -.08, 0); b.box(.1, .4, .42, P.s1, .5, -.08, 0);
      b.cyl(.09, .09, .03, SEAMA, 0, -.1, .345, 1.5708, 0, 0, 10, { glow: 1, ao: 0 });
    });
    part(u.ch, vk + 'c', 'piedra', M, function (b) {
      b.box(.74, .36, .5, P.s0, 0, .12, 0);
      b.fr(.42, .22, .48, .26, .64, P.s2, -.27, .5, .22, 0, .12, 0); b.fr(.42, .22, .48, .26, .64, P.s2, .27, .5, .22, 0, -.12, 0);      /* placas pectorales separadas por la grieta */
      b.box(.16, .62, .3, P.sd, 0, .5, .12); seam(b, .025, .56, .03, -.085, .5, .3); seam(b, .025, .56, .03, .085, .5, .3); seam(b, .02, .3, .02, -.05, .22, .3, 0, 0, .2, .7); seam(b, .02, .26, .02, .05, .78, .3, 0, 0, -.3, .7);
      b.box(.7, .2, .1, P.s1, 0, .16, .26); b.cyl(.2, .2, .04, P.s2, 0, .22, .3, 1.5708, 0, 0, 12); b.cyl(.16, .16, .045, SEAMA, 0, .22, .3, 1.5708, 0, 0, 12, { glow: .7, ao: 0 }); b.cyl(.11, .11, .05, P.s3, 0, .22, .3, 1.5708, 0, 0, 12);
      b.box(1.5, .22, .74, P.s1, 0, .78, 0); b.box(1.04, .1, .52, P.s3, 0, .92, -.02); b.box(.84, .06, .54, P.s2, 0, .86, .02, -.1);
      [-1, 1].forEach(function (sg) {
        b.box(.54, .14, .62, P.s3, sg * .86, .88, 0, 0, 0, -sg * .16); b.box(.48, .14, .56, P.s2, sg * .9, .74, 0, 0, 0, -sg * .14); b.box(.42, .14, .5, P.s1, sg * .94, .62, 0, 0, 0, -sg * .12);
        seam(b, .3, .03, .3, sg * .46, .66, 0, 0, 0, 0, .9);
      });
      b.fr(.94, .14, .9, .16, .84, P.s0, 0, .42, -.31); b.box(.12, .94, .14, P.s2, 0, .5, -.4); seam(b, .56, .028, .03, 0, .66, -.48); seam(b, .4, .028, .03, 0, .42, -.48); seam(b, .02, .6, .03, .14, .5, -.45, 0, 0, .1, .7); seam(b, .02, .6, .03, -.14, .5, -.45, 0, 0, -.1, .7);
      b.cyl(.2, .26, .16, P.s0, 0, .93, .0, 0, 0, 0, 8);
    });
    part(u.hd, vk + 'h', 'piedra', M, function (b) {
      b.cyl(.14, .17, .18, P.s0, 0, .0, 0, 0, 0, 0, 8); b.box(.5, .5, .32, P.s1, 0, .26, -.1); b.box(.08, .42, .42, P.s1, -.23, .22, .0); b.box(.08, .42, .42, P.s1, .23, .22, .0);
      b.box(.54, .1, .52, P.s3, 0, .48, .0, -.05); b.cyl(.02, .34, .4, P.s2, 0, .62, -.04, 0, .785, 0, 4); b.box(.3, .32, .1, P.sd, 0, .2, .2); b.box(.34, .1, .3, P.s2, 0, .0, .12);
      seam(b, .11, .03, .02, -.09, .24, .254); seam(b, .11, .03, .02, .09, .24, .254); seam(b, .3, .02, .03, 0, .5, .26, 0, 0, 0, .5);
      for (var i = 0; i < 4; i++) { var a = i * 1.5708 + .78; b.cyl(0, .045, .13, P.s3, Math.cos(a) * .2, .56, Math.sin(a) * .2 - .04, 0, 0, 0, 5); }   /* cuatro coronas */
    });
    [[u.aR, u.eR, u.mR, -1], [u.aL, u.eL, u.mL, 1]].forEach(function (a) {
      var sg = a[3], sk = sg < 0 ? 'r' : 'l';
      part(a[0], vk + 'a' + sk, 'piedra', M, function (b) { b.fr(.38, .38, .32, .32, .46, P.s1, 0, -.25, 0); b.box(.08, .34, .3, P.s2, sg * .2, -.26, 0); b.box(.34, .12, .34, P.s3, 0, .02, 0); seam(b, .28, .04, .28, 0, -.5, 0, 0, 0, 0, 1); b.box(.3, .1, .1, P.s2, 0, -.2, .18); });
      part(a[1], vk + 'e' + sk, 'piedra', M, function (b) {
        b.box(.36, .12, .36, P.s0, 0, -.02, 0); b.fr(.32, .32, .42, .4, .58, P.s2, 0, -.34, 0); b.box(.46, .26, .46, P.s3, 0, -.58, 0); b.box(.1, .3, .3, P.s1, sg * .22, -.34, 0);
        b.box(.34, .26, .22, P.s1, 0, -.82, 0); b.box(.38, .08, .26, P.s3, 0, -.7, 0); for (var i = -1; i <= 1; i++) b.box(.075, .3, .1, P.s0, i * .11, -1.02, .02, .1 + (i === 0 ? .05 : 0));   /* manos largas de tres dedos */
        b.box(.08, .2, .09, P.s0, -sg * .2, -.86, .06, 0, 0, sg * .5);
      });
    });
    /* núcleo de resonancia dentro de la grieta del pecho */
    var cm = B.glowMat(PAL.core), core = new T.Mesh(new T.OctahedronGeometry(.1, 0), cm); core.scale.set(.8, 1.5, .8); core.position.set(0, .42, .3); u.ch.add(core);
    c.core = { m: cm, mesh: core };
    /* grietas del despertar (ocultas hasta que la piedra se resquebraja) */
    c.cracks = [];
    var ck = function (bone, key, fn) { var m = part(bone, 'ck' + key, 'piedra', M, fn); m.visible = false; c.cracks.push(m); };
    ck(u.ch, 'c', function (b) { seam(b, .03, .5, .02, -.4, .5, .38, 0, 0, .3); seam(b, .03, .34, .02, .38, .3, .38, 0, 0, -.5); seam(b, .02, .3, .02, .1, .72, .39, 0, 0, .8); b.box(.04, .3, .02, P.sd, -.48, .4, .385, 0, 0, .2); });
    ck(u.hd, 'h', function (b) { seam(b, .025, .26, .02, .1, .34, .262, 0, 0, .4); seam(b, .02, .18, .02, -.14, .28, .262, 0, 0, -.5); });
    ck(u.b, 'b', function (b) { seam(b, .03, .4, .02, .3, -.2, .35, 0, 0, .25); seam(b, .02, .24, .02, -.2, -.1, .35, 0, 0, -.4); });
    ck(u.k1, 'k1', function (b) { seam(b, .025, .34, .02, .1, -.3, .33, 0, 0, .3); });
    ck(u.eL, 'eL', function (b) { seam(b, .025, .4, .02, .0, -.34, .21, 0, 0, .2); });
    /* espada de piedra clavada: se coloca al aire, delante, con las dos manos en el pomo (la ubica quien la use) */
    if (o.statue) c.sword = B.espadaPiedra(o.swordLen || 1.4);
    return c;
  };

  /* ================================================================== DURMIENTE DE LA GUARDIA */
  B.durmiente = function (o) {
    o = o || {}; var M = B.mat('bronce', { own: true, seam: .0 }), R = B.rig({ hipX: .16 }), u = R.u, P = PAL, hood = o.hood !== false, sword = !!o.sword, vk = 'dm' + (hood ? 'h' : 'c') + (sword ? 's' : 'l');
    var c = { g: R.g, u: u, byo: R.byo, seam: M, mat: M, type: 'durmiente', hood: hood, sword: sword };
    [[u.l1, u.k1, -1], [u.l2, u.k2, 1]].forEach(function (a) {
      var sg = a[2], sk = sg < 0 ? 'r' : 'l';
      part(a[0], 'dm.l' + sk, 'bronce', M, function (b) {
        b.fr(.3, .32, .24, .26, .42, P.cloth, 0, -.2, 0); b.fr(.3, .12, .26, .1, .32, P.br1, 0, -.18, .16); b.box(.06, .3, .24, P.br0, sg * .15, -.2, 0);
        b.box(.24, .12, .16, P.br2, 0, -.4, .1, -.2); b.sph(.1, P.br2, 0, -.41, .13, 1.1, .8, .7, 6);
      });
      part(a[1], 'dm.k' + sk, 'bronce', M, function (b) {
        b.fr(.26, .28, .3, .32, .4, P.br0, 0, -.2, 0); b.fr(.2, .08, .24, .1, .38, P.br1, 0, -.2, .17); b.box(.05, .34, .22, P.br2, sg * .14, -.2, 0); b.box(.3, .08, .3, P.br2, 0, -.37, 0);
        b.box(.26, .1, .4, P.leather, 0, -.4, .08); b.box(.24, .06, .12, P.br0, 0, -.43, .24, .0);
      });
    });
    part(u.b, 'dm.b', 'bronce', M, function (b) {
      b.box(.58, .2, .4, P.cloth, 0, .04, 0); b.box(.62, .1, .44, P.br2, 0, .16, 0); seam(b, .1, .06, .02, 0, .16, .225, 0, 0, 0, 1);
      b.cyl(.28, .44, .56, P.cloth, 0, -.28, 0, 0, 0, 0, 8);
      for (var i = -3; i <= 3; i++) { var an = i * .3; b.box(.14, .36, .03, i % 2 ? P.br1 : P.br0, Math.sin(an) * .4, -.3, Math.cos(an) * .4, .1, an, 0); }   /* pteruges de bronce */
      for (var j = -2; j <= 2; j++) b.box(.12, .28, .03, P.br0, j * .12, -.46, -.32 + Math.abs(j) * .0, -.05, 0, 0);
      b.box(.07, .5, .09, P.leather, .34, -.2, .08, 0, 0, -.18); b.box(.1, .12, .1, P.br2, .36, .06, .1);   /* vaina de la espada corta */
      if (!sword) b.box(.05, .1, .06, P.brG, .39, -.03, .12);
    });
    part(u.ch, 'dm.c', 'bronce', M, function (b) {
      b.fr(.68, .4, .6, .38, .66, P.cloth, 0, .33, 0);
      b.fr(.58, .1, .52, .1, .54, P.br1, 0, .38, .2); for (var i = 0; i < 4; i++) b.box(.6 - i * .02, .03, .1, P.br0, 0, .16 + i * .12, .24);
      b.cyl(.12, .12, .04, P.br2, 0, .45, .27, 1.5708, 0, 0, 10); b.cyl(.085, .085, .05, P.brG, 0, .45, .27, 1.5708, 0, 0, 10); b.cyl(.04, .04, .06, P.br0, 0, .45, .27, 1.5708, 0, 0, 8);
      seam(b, .12, .02, .02, 0, .26, .265, 0, 0, 0, .6);
      b.cyl(.2, .26, .16, P.br2, 0, .7, 0, 0, 0, 0, 8); b.cyl(.14, .14, .08, P.dry, 0, .72, 0, 0, 0, 0, 7);
      [-1, 1].forEach(function (sg) {
        b.box(.36, .07, .42, P.br1, sg * .42, .72, 0, 0, 0, -sg * .34); b.box(.34, .07, .4, P.br0, sg * .46, .66, 0, 0, 0, -sg * .3); b.box(.32, .07, .38, P.br1, sg * .5, .6, 0, 0, 0, -sg * .26);
        b.box(.12, .12, .1, P.dry, sg * .36, .52, 0);
      });
      b.fr(.62, .04, .56, .04, .66, P.cloth2, 0, .12, -.25);
      if (hood) { b.fr(.4, .1, .56, .12, .72, P.cloth2, 0, .1, -.28, 0, 0, 0); b.cyl(.14, .4, .46, P.cloth, 0, .62, -.1, -.35, 0, 0, 7); }
      else { b.box(.5, .7, .06, P.cloth2, 0, .14, -.27); }
    });
    part(u.hd, 'dm.h' + (hood ? 'h' : 'c'), 'bronce', M, function (b) {
      b.cyl(.1, .12, .14, P.dry, 0, -.0, 0, 0, 0, 0, 7);
      if (hood) {
        b.sph(.24, P.cloth2, 0, .22, -.03, 1.05, 1.15, 1.08, 9); b.sph(.2, P.cloth, 0, .36, -.1, 1, .8, 1, 7);
        b.fr(.3, .08, .3, .1, .32, P.br1, 0, .14, .19); b.box(.22, .03, .02, P.sd, 0, .2, .245); b.box(.04, .3, .02, P.br0, 0, .12, .245);
        seam(b, .1, .02, .02, -.07, .2, .252, 0, 0, 0, 1); seam(b, .1, .02, .02, .07, .2, .252, 0, 0, 0, 1);
      } else {
        b.sph(.22, P.br1, 0, .26, 0, 1, .95, 1.1, 9); b.fr(.34, .3, .38, .34, .34, P.br0, 0, .12, .02);
        b.box(.04, .22, .04, P.sd, 0, .14, .21); b.box(.3, .05, .06, P.sd, 0, .22, .2); b.box(.04, .04, .04, P.br2, 0, .3, .22);
        b.box(.05, .26, .1, P.br2, -.19, .1, .1); b.box(.05, .26, .1, P.br2, .19, .1, .1);
        seam(b, .08, .02, .02, -.08, .22, .212, 0, 0, 0, 1); seam(b, .08, .02, .02, .08, .22, .212, 0, 0, 0, 1);
        b.box(.04, .22, .5, P.cloth2, 0, .5, -.04, -.18); b.box(.03, .3, .06, P.cloth, 0, .46, .24, 0, 0, 0);   /* cresta */
        b.box(.14, .03, .02, P.brG, 0, .36, .235);
      }
    });
    [[u.aR, u.eR, -1], [u.aL, u.eL, 1]].forEach(function (a) {
      var sg = a[2], sk = sg < 0 ? 'r' : 'l';
      part(a[0], 'dm.a' + sk, 'bronce', M, function (b) { b.fr(.26, .26, .2, .22, .36, P.cloth, 0, -.18, 0); b.box(.26, .1, .26, P.br1, 0, -.02, 0); b.box(.08, .18, .22, P.br0, sg * .12, -.12, 0); });
      part(a[1], 'dm.e' + sk, 'bronce', M, function (b) {
        b.fr(.2, .22, .22, .24, .36, P.br0, 0, -.18, 0); b.box(.24, .22, .26, P.br1, 0, -.22, 0); b.box(.06, .28, .2, P.br2, sg * .13, -.2, 0);
        b.box(.2, .16, .2, P.leather, 0, -.46, 0); for (var i = -1; i <= 1; i++) b.box(.04, .1, .06, P.leather, i * .055, -.57, .02);
      });
    });
    /* escudo redondo en el antebrazo izquierdo: anillos concéntricos grabados */
    part(u.eL, 'dm.sh', 'bronce', M, function (b) {
      b.cyl(.4, .4, .06, P.br2, .14, -.26, .24, 1.5708, 0, 0, 16); b.cyl(.36, .36, .08, P.br1, .14, -.26, .24, 1.5708, 0, 0, 16); b.cyl(.26, .26, .09, P.br0, .14, -.26, .24, 1.5708, 0, 0, 16);
      b.cyl(.2, .2, .1, P.br1, .14, -.26, .24, 1.5708, 0, 0, 16); b.cyl(.12, .06, .12, P.br2, .14, -.26, .29, 1.5708, 0, 0, 12); b.sph(.05, P.brG, .14, -.26, .36, 1, 1, 1, 6);
      b.cyl(.31, .31, .095, SEAMA, .14, -.26, .24, 1.5708, 0, 0, 16, { glow: .35, ao: 0, k: .6 }); b.box(.04, .3, .06, P.leather, .0, -.26, .08);
    }).userData.shield = true;
    /* arma en la mano derecha */
    var sp = new T.Group(); u.mR.add(sp);
    if (sword) part(sp, 'dm.sw', 'bronce', M, function (b) { b.fr(.07, .015, .06, .014, .66, P.steel, 0, -.4, 0, 0, 0, 0, { ao: 0 }); b.fr(.05, .015, .07, .015, .14, P.steel, 0, -.78, 0); b.box(.26, .05, .07, P.br2, 0, -.05, 0); b.cyl(.025, .025, .14, P.leather, 0, .04, 0, 0, 0, 0, 6); b.sph(.035, P.br2, 0, .13, 0, 1, 1, 1, 6); b.box(.015, .5, .02, P.br1, 0, -.4, .02, 0, 0, 0, { ao: 0 }); });
    else part(sp, 'dm.sp', 'bronce', M, function (b) {
      b.cyl(.025, .028, 2.9, P.wood, 0, .55, 0, 0, 0, 0, 6); b.fr(.06, .014, .1, .02, .42, P.steel, 0, 2.2, 0, 0, 0, 0, { ao: 0 }); b.cyl(.04, .05, .12, P.br2, 0, 1.97, 0, 0, 0, 0, 6);
      b.cyl(.04, .04, .24, P.br0, 0, -.9, 0, 0, 0, 0, 6); b.cyl(0, .035, .12, P.br1, 0, -1.08, 0, 0, 0, 0, 5); b.box(.07, .3, .07, P.cloth, 0, 1.78, 0, 0, 0, .0); b.box(.2, .04, .2, P.br2, 0, 1.0, 0);
    });
    c.weapon = sp;
    return c;
  };

  /* ================================================================== DESOLLADO (REMANENTE) */
  B.desollado = function (o) {
    o = o || {}; var M = B.mat('piel'), R = B.rig({ hipX: .12, thigh: .42, chestY: .14, neckY: .64, shX: .27, shY: .52, upper: .4, fore: .55 }), u = R.u, P = PAL, c = { g: R.g, u: u, byo: R.byo, mat: M, type: 'desollado' };
    [[u.l1, u.k1, -1], [u.l2, u.k2, 1]].forEach(function (a) {
      var sg = a[2], sk = sg < 0 ? 'r' : 'l';
      part(a[0], 'ds.l' + sk, 'piel', M, function (b) { b.fr(.16, .17, .11, .12, .44, P.sk0, 0, -.21, 0); b.sph(.065, P.sk1, 0, -.43, .01, 1, 1, 1, 6); b.box(.03, .3, .03, P.sk2, sg * .03, -.2, .08, 0, 0, 0, { ao: .1 }); });
      part(a[1], 'ds.k' + sk, 'piel', M, function (b) {
        b.fr(.11, .12, .08, .09, .4, P.sk1, 0, -.2, 0); b.sph(.045, P.sk0, sg * .02, -.38, 0, 1, 1, 1, 5);
        b.box(.11, .045, .2, P.sk0, 0, -.395, .08);   /* pie descalzo */
        for (var k = -2; k <= 2; k++) b.box(.02, .018, .07 + (k === -2 ? .02 : 0), P.nail, k * .022, -.4, .2 + (k === 0 ? .01 : 0), .0, 0, 0, { ao: 0 });
        b.box(.1, .04, .08, P.sk1, 0, -.385, -.06);
      });
    });
    part(u.b, 'ds.b', 'piel', M, function (b) {
      b.box(.28, .2, .18, P.sk1, 0, .04, 0); b.sph(.045, P.sk0, -.15, .06, .03, 1, 1, 1, 5); b.sph(.045, P.sk0, .15, .06, .03, 1, 1, 1, 5);
      b.fr(.3, .2, .34, .22, .3, P.rag, 0, -.1, .02); b.box(.1, .3, .02, P.rag, .1, -.22, .13, .05, 0, .1); b.box(.08, .24, .02, P.rag, -.1, -.2, .13, .05, 0, -.1); b.box(.12, .22, .02, P.rag, 0, -.18, -.12, -.05);
    });
    part(u.ch, 'ds.c', 'piel', M, function (b) {
      b.fr(.38, .22, .3, .19, .56, P.sk0, 0, .28, 0); for (var i = 0; i < 5; i++) b.fr(.38 - i * .01, .26, .38 - i * .01, .26, .03, P.sk1, 0, .12 + i * .09, .01 + (i === 0 ? 0 : 0));
      b.box(.4, .04, .06, P.sk0, 0, .54, .05, 0, 0, .0); b.sph(.05, P.sk0, -.2, .56, 0, 1, 1, 1, 5); b.sph(.05, P.sk0, .2, .56, 0, 1, 1, 1, 5);
      for (var j = 0; j < 6; j++) b.sph(.028, P.sk1, 0, .1 + j * .09, -.115, 1, 1.2, 1, 5);   /* columna vertebral marcada */
      b.box(.13, .24, .015, P.raw, .08, .3, .105, 0, 0, .2, { ao: 0 }); b.box(.08, .16, .015, P.raw, -.1, .2, -.12, 0, 0, -.3, { ao: 0 }); b.box(.1, .1, .015, P.raw, -.12, .4, .1, 0, 0, .6, { ao: 0 });
      b.cyl(.045, .055, .12, P.sk1, 0, .62, 0, 0, 0, 0, 6);
    });
    part(u.hd, 'ds.h', 'piel', M, function (b) {
      b.fr(.2, .22, .16, .17, .3, P.sk0, 0, .15, .02); b.box(.15, .08, .16, P.sk1, 0, .01, .06); b.sph(.1, P.sk0, 0, .28, -.01, 1, .9, 1.05, 7);
      b.box(.12, .026, .03, P.sd, 0, .08, .11); b.box(.1, .014, .02, P.raw, 0, .07, .125, 0, 0, 0, { ao: 0 });   /* boca entreabierta */
      b.box(.05, .1, .05, P.sk1, 0, .15, .125, .3);   /* nariz */
      for (var s = -1; s <= 1; s += 2) {
        b.box(.075, .06, .04, P.sk2, s * .06, .2, .1, 0, 0, 0, { ao: 0 }); b.sph(.027, P.milk, s * .06, .2, .115, 1, 1, .7, 5, { ao: 0, k: 1.1 });   /* ojos lechosos hundidos */
        b.box(.02, .12, .075, P.sk1, s * .11, .17, -.01, 0, 0, s * .25);   /* orejas grandes */
      }
      for (var h = 0; h < 6; h++) b.box(.01, .22 + (h % 3) * .06, .01, P.hair, -.07 + h * .028, .26, -.14, .2, 0, 0, { ao: 0 });
    });
    [[u.aR, u.eR, -1], [u.aL, u.eL, 1]].forEach(function (a) {
      var sg = a[2], sk = sg < 0 ? 'r' : 'l';
      part(a[0], 'ds.a' + sk, 'piel', M, function (b) { b.fr(.1, .11, .08, .09, .42, P.sk0, 0, -.2, 0); b.sph(.045, P.sk1, 0, 0, 0, 1, 1, 1, 5); });
      part(a[1], 'ds.e' + sk, 'piel', M, function (b) {
        b.fr(.085, .09, .07, .075, .5, P.sk1, 0, -.25, 0); b.sph(.04, P.sk0, 0, -.01, 0, 1, 1, 1, 5); b.box(.1, .13, .07, P.sk0, 0, -.58, 0); b.box(.02, .1, .04, P.raw, sg * .03, -.3, .035, 0, 0, 0, { ao: 0 });
        for (var k = -2; k <= 1; k++) { b.box(.018, .2, .022, P.sk1, k * .028 + .014, -.73, .01, .12, 0, 0); b.box(.016, .045, .018, P.nail, k * .028 + .014, -.84, .03, .12, 0, 0, { ao: 0 }); }
        b.box(.02, .13, .024, P.sk1, -sg * .06, -.62, .03, 0, 0, sg * .5);
      });
    });
    return c;
  };

  /* ================================================================== MARISCAL SIN ROSTRO */
  B.mariscal = function (o) {
    o = o || {}; var M = B.mat('fundido', { own: true, seam: .12 }), R = B.rig({ hipX: .24, thigh: .42, shX: .58, upper: .42, fore: .5, neckY: .72 }), u = R.u, P = PAL, vk = 'ms', c = { g: R.g, u: u, byo: R.byo, seam: M, mat: M, type: 'mariscal' };
    [[u.l1, u.k1, -1], [u.l2, u.k2, 1]].forEach(function (a) {
      var sg = a[2], sk = sg < 0 ? 'r' : 'l';
      part(a[0], vk + '.l' + sk, 'fundido', M, function (b) {
        b.fr(.5, .5, .4, .42, .48, P.m0, 0, -.22, 0); b.fr(.44, .12, .36, .1, .36, P.br1, 0, -.2, .22); b.box(.1, .38, .4, P.m2, sg * .22, -.2, 0); b.box(.46, .12, .46, P.m1, 0, -.01, 0);
        b.sph(.2, P.m2, 0, -.43, .06, 1.1, .9, 1, 8); seam(b, .34, .035, .36, 0, -.43, 0, 0, 0, 0, 1);
      });
      part(a[1], vk + '.k' + sk, 'fundido', M, function (b) {
        b.fr(.36, .38, .44, .46, .44, P.m1, 0, -.22, 0); b.fr(.26, .08, .34, .1, .42, P.br0, 0, -.22, .24); b.box(.08, .34, .36, P.m2, sg * .24, -.2, 0); b.box(.46, .08, .48, P.m2, 0, -.4, 0);
        b.box(.44, .15, .6, P.m0, 0, -.5, .1); b.box(.38, .12, .2, P.m2, 0, -.5, .44); b.box(.5, .05, .1, P.br2, 0, -.43, .3);
      });
    });
    part(u.b, vk + '.b', 'fundido', M, function (b) {
      b.box(.74, .24, .5, P.m0, 0, .06, 0); b.box(.82, .1, .56, P.br1, 0, .2, 0); seam(b, .6, .03, .5, 0, .26, 0, 0, 0, 0, .8);
      for (var i = -2; i <= 2; i++) b.fr(.2, .08, .18, .07, .66 - Math.abs(i) * .05, i % 2 ? P.m1 : P.m2, i * .16, -.34, .26, .06, 0, 0);   /* faldón monumental de lamas */
      b.fr(.74, .08, .9, .1, .84, P.m0, 0, -.4, -.3, -.04); b.fr(.18, .06, .24, .08, .72, P.m1, -.38, -.34, -.34); b.fr(.18, .06, .24, .08, .72, P.m1, .38, -.34, -.34);
      b.box(.34, .1, .08, P.brG, 0, .02, .27, 0, 0, 0, { k: .9 });
      b.sph(.11, P.dry, -.4, .0, .22, 1, 1.4, 1, 6); b.sph(.1, P.dry, .42, .02, .2, 1, 1.3, 1, 6);   /* carne fundida en los flancos */
    });
    part(u.ch, vk + '.c', 'fundido', M, function (b) {
      b.fr(.9, .52, .76, .48, .78, P.m0, 0, .36, 0); b.fr(.74, .1, .66, .1, .58, P.br1, 0, .4, .28); for (var i = 0; i < 4; i++) b.box(.82 - i * .04, .035, .1, P.br0, 0, .14 + i * .14, .35);
      b.cyl(.2, .2, .05, P.br2, 0, .46, .36, 1.5708, 0, 0, 14); b.cyl(.15, .15, .06, SEAMA, 0, .46, .36, 1.5708, 0, 0, 14, { glow: .8, ao: 0 }); b.cyl(.1, .1, .07, P.m2, 0, .46, .36, 1.5708, 0, 0, 14);
      seam(b, .025, .66, .03, -.34, .4, .36, 0, 0, .1); seam(b, .025, .66, .03, .34, .4, .36, 0, 0, -.1); seam(b, .5, .03, .03, 0, .74, .34); seam(b, .02, .4, .03, .6, .2, .22, 0, 0, .3, .7);
      b.fr(.95, .4, 1.1, .46, .24, P.m1, 0, .74, 0);   /* collar */
      b.cyl(.24, .34, .2, P.m2, 0, .9, 0, 0, 0, 0, 8);
      /* hombreras asimétricas: la izquierda (del escudo) es una torre de lamas */
      b.box(.62, .08, .66, P.m2, -.78, .98, 0, 0, 0, .3); b.box(.58, .08, .62, P.br0, -.82, .88, 0, 0, 0, .3); b.box(.54, .08, .58, P.m2, -.86, .78, 0, 0, 0, .28); b.box(.5, .08, .54, P.m1, -.9, .68, 0, 0, 0, .26);
      b.box(.52, .08, .56, P.m2, .78, .96, 0, 0, 0, -.3); b.box(.48, .08, .52, P.br0, .82, .86, 0, 0, 0, -.3); b.box(.44, .08, .48, P.m1, .86, .76, 0, 0, 0, -.28);
      b.cyl(0, .09, .3, P.brG, -.7, 1.18, 0, 0, 0, .3, 5); b.cyl(0, .08, .24, P.brG, .66, 1.1, .1, 0, 0, -.3, 5);
      seam(b, .36, .03, .36, -.64, .62, 0, 0, 0, 0, 1); seam(b, .36, .03, .36, .64, .62, 0, 0, 0, 0, 1);
      b.sph(.14, P.dry, -.5, .62, .18, 1, 1, 1, 6); b.sph(.12, P.dry, .5, .6, .2, 1, 1, 1, 6);
      b.fr(1.1, .06, 1.0, .06, 1.3, P.m0, 0, .0, -.42); b.fr(.86, .16, .9, .18, .94, P.m1, 0, .46, -.34); b.box(.16, 1.1, .12, P.m2, 0, .2, -.52);      /* capa de piedra fundida a la espalda */
      seam(b, .5, .03, .03, 0, .7, -.58); seam(b, .4, .03, .03, 0, .38, -.58); seam(b, .02, .6, .03, 0, .5, -.6, 0, 0, 0, .8);
    });
    part(u.hd, vk + '.h', 'fundido', M, function (b) {
      b.cyl(.2, .26, .2, P.m1, 0, .0, 0, 0, 0, 0, 8);
      b.sph(.31, P.m1, 0, .27, 0, 1, 1.15, 1.04, 10); b.box(.42, .5, .08, P.m2, 0, .24, .24, 0, 0, 0, { ao: .05 });   /* máscara lisa, sin rostro */
      b.box(.3, .05, .02, P.m0, 0, .08, .285, 0, 0, 0, { ao: 0 }); seam(b, .02, .34, .02, .0, .22, .288, 0, 0, 0, .35);
      b.cyl(.02, .46, .56, P.m0, 0, .52, -.06, -.1, .785, 0, 4);
      b.cyl(.31, .31, .09, P.brG, 0, .58, 0, 0, 0, .12, 10, { k: .9 }); b.cyl(.28, .28, .1, P.m0, 0, .58, 0, 0, 0, .12, 10);   /* aro de la corona */
      b.cyl(0, .06, .26, P.brG, .24, .74, .04, 0, 0, -.08, 4); b.cyl(0, .06, .34, P.brG, -.02, .78, .27, .1, 0, .0, 4); b.cyl(0, .06, .12, P.brG, -.26, .66, -.06, 0, 0, .35, 4); b.cyl(0, .06, .3, P.brG, .06, .76, -.28, -.1, 0, 0, 4);   /* cuatro puntas, la quinta caída */
      b.box(.08, .1, .05, P.brG, -.12, .63, .3, .2, .2, .1);   /* esquirla de la corona rota */
    });
    [[u.aR, u.eR, -1], [u.aL, u.eL, 1]].forEach(function (a) {
      var sg = a[2], sk = sg < 0 ? 'r' : 'l';
      part(a[0], vk + '.a' + sk, 'fundido', M, function (b) { b.fr(.46, .42, .38, .36, .44, P.m0, 0, -.22, 0); b.box(.12, .32, .38, P.m2, sg * .22, -.22, 0); b.sph(.17, P.m2, 0, 0, 0, 1, 1, 1, 7); seam(b, .3, .035, .3, 0, -.45, 0, 0, 0, 0, 1); b.sph(.1, P.dry, sg * -.16, -.34, .1, 1, 1.2, 1, 5); });
      part(a[1], vk + '.e' + sk, 'fundido', M, function (b) {
        b.sph(.16, P.m2, 0, -.02, 0, 1, 1, 1, 7); b.fr(.34, .34, .44, .42, .5, P.m1, 0, -.27, 0); b.box(.54, .2, .5, P.m2, 0, -.54, 0); b.box(.1, .3, .4, P.br1, sg * .26, -.3, 0);
        b.box(.36, .3, .3, P.m0, 0, -.76, 0); for (var i = -1; i <= 1; i++) b.box(.1, .06, .32, P.m2, i * .12, -.84, .02);
      });
    });
    /* espada de piedra y metal (a lo largo de -Y desde la mano derecha) */
    var sw = new T.Group(); u.mR.add(sw);
    part(sw, vk + '.sw', 'fundido', M, function (b) {
      b.fr(.2, .06, .22, .07, 2.0, P.m2, 0, -1.2, 0, 0, 0, 0, { ao: .1 }); b.fr(.03, .09, .03, .09, 2.0, P.steel, .115, -1.2, 0, 0, 0, 0, { ao: 0 }); b.fr(.03, .09, .03, .09, 2.0, P.steel, -.115, -1.2, 0, 0, 0, 0, { ao: 0 });
      b.fr(.22, .07, .01, .06, .3, P.steel, 0, -2.35, 0, 0, 0, 0, { ao: 0 }); seam(b, .03, 1.5, .075, 0, -1.2, 0, 0, 0, 0, .6);
      b.box(.74, .14, .16, P.m1, 0, -.08, 0); b.box(.14, .2, .2, P.brG, .38, -.08, 0, 0, 0, 0, { k: .9 }); b.box(.14, .2, .2, P.brG, -.38, -.08, 0, 0, 0, 0, { k: .9 }); b.cyl(.045, .045, .3, P.dry, 0, .14, 0, 0, 0, 0, 6); b.sph(.08, P.m2, 0, .32, 0, 1, 1, 1, 6);
    });
    c.sword = sw;
    /* escudo monumental (antebrazo izquierdo): torre de piedra y bronce con anillos concéntricos y las cuatro coronas */
    part(u.eL, vk + '.sh', 'fundido', M, function (b) {
      b.fr(.18, .74, .2, .8, 1.9, P.m0, .3, -.3, .22); b.fr(.14, .64, .16, .7, 1.76, P.br1, .38, -.3, .22); b.fr(.1, .3, .1, .3, .3, P.m2, .46, -.1, .26);
      b.cyl(.2, .2, .08, P.m2, .46, -.3, .26, 0, 0, 1.5708, 14); b.cyl(.14, .14, .1, SEAMA, .46, -.3, .26, 0, 0, 1.5708, 14, { glow: .7, ao: 0 }); b.cyl(.09, .09, .12, P.brG, .46, -.3, .26, 0, 0, 1.5708, 12, { k: .9 });
      for (var i = 0; i < 4; i++) { var an = i * 1.5708 + .785; b.cyl(0, .06, .22, P.brG, .46, -.3 + Math.cos(an) * .36, .26 + Math.sin(an) * .22, 0, 0, 1.5708, 4, { k: .9 }); }
      b.box(.2, 1.9, .06, P.m2, .3, -.3, .74); b.box(.2, 1.9, .06, P.m2, .3, -.3, -.22); b.box(.2, .06, .96, P.m2, .3, .66, .26); b.box(.2, .06, .96, P.m2, .3, -1.26, .26);
      seam(b, .02, 1.5, .02, .58, -.3, .26, 0, 0, 0, .5);
    });
    c.shield = true;
    /* destellos de las juntas (fase 2): el llamador sólo conmuta .visible y modula .m.opacity */
    c.jointFx = { g: new T.Object3D(), m: { opacity: .8 } }; c.jointFx.g.visible = false; c.g.add(c.jointFx.g);
    return c;
  };

  /* ================================================================== DRAKHAR DE LAS PROFUNDIDADES */
  B.DR_N = 14;
  B.drakhar = function (o) {
    o = o || {}; var M = B.mat('escamas', { own: true, seam: .5 }), P = PAL, g = new T.Group(), N = B.DR_N, i;
    var segs = B.chain(N, function (i) { var w = i === 0 ? .9 : i < 4 ? .55 + i * .08 : i < 9 ? 1.3 - Math.abs(i - 6) * .08 : Math.max(.2, .8 - (i - 8) * .13), len = i === 0 ? 1.7 : i < 4 ? .9 : i < 9 ? 1.25 : .9; return { len: len, w: w }; }, g);
    var c = { g: g, root: g, segs: segs, seam: M, mat: M, type: 'drakhar', limbs: [], barbs: [], gills: [], fin: null, jaw: null, n: N };
    for (i = 0; i < N; i++) {
      (function (i) {
        var s = segs[i], w = s.w, hh = w * .75, len = s.len;
        if (i === 0) {
          part(s.g, 'dk0', 'escamas', M, function (b) {
            b.sph(.5, P.h0, 0, .0, -.18, 1, .62, 1.12, 10); b.fr(.34, .2, .72, .4, 1.1, P.h0, 0, -.02, .62, 1.5708, 0, 0); b.fr(.3, .14, .5, .26, .5, P.h1, 0, .06, 1.1, 1.5708, 0, 0);   /* cráneo y hocico largo */
            b.box(.74, .08, .5, P.bone, 0, .27, -.02, 0.0); b.box(.5, .06, .56, P.bone, 0, .22, .5, -.06);
            for (var k = -1; k <= 1; k += 2) {
              b.box(.2, .12, .34, P.bone, k * .3, .2, .1, 0, k * .2, 0);   /* ceja ósea sobre un ojo hundido */
              b.cyl(.0, .1, .9, P.bone, k * .34, .36, -.5, -1.15, 0, k * -.35, 6);       /* cuernos hacia atrás */
              b.cyl(0, .05, .4, P.bone, k * .46, .26, -.4, -1.0, 0, k * -.9, 5); b.cyl(0, .04, .3, P.bone, k * .4, .12, -.7, -1.1, 0, k * -.5, 5);
              for (var q = 0; q < 8; q++) b.sph(.028, P.aeth, k * (.2 + q * .016), -.0 + (q % 2) * .02, .46 + q * .1, 1, 1, 1, 4, { glow: 1, ao: 0 });   /* fosetas sensibles a la vibración */
              b.box(.04, .04, .05, P.sd, k * .06, .3, 1.28, 0, 0, 0, { ao: 0 });
            }
            b.box(.3, .1, .3, P.h1, 0, .1, 1.22);
            for (var t = 0; t < 7; t++) { b.cyl(0, .022, .13, P.tooth, -(.3 - t * .022), -.2, .25 + t * .14, Math.PI, 0, 0, 4); b.cyl(0, .022, .13, P.tooth, .3 - t * .022, -.2, .25 + t * .14, Math.PI, 0, 0, 4); }
          });
          /* mandíbula articulada (bisagra bajo el cráneo) */
          var jaw = new T.Group(); jaw.position.set(0, -.14, -.05); s.g.add(jaw); c.jaw = jaw;
          part(jaw, 'dkj', 'escamas', M, function (b) {
            b.fr(.24, .12, .6, .24, 1.1, P.h1, 0, -.05, .58, 1.5708, 0, 0); b.fr(.18, .06, .46, .12, .9, P.belly, 0, -.12, .5, 1.5708, 0, 0); b.box(.3, .08, .16, P.bone, 0, -.06, 1.16);
            for (var t = 0; t < 7; t++) { b.cyl(0, .024, .15, P.tooth, -(.24 - t * .018), .1, .3 + t * .12, 0, 0, 0, 4); b.cyl(0, .024, .15, P.tooth, .24 - t * .018, .1, .3 + t * .12, 0, 0, 0, 4); }
            for (var q = 0; q < 6; q++) { b.sph(.026, P.aeth, -.26, -.04, .3 + q * .12, 1, 1, 1, 4, { glow: 1, ao: 0 }); b.sph(.026, P.aeth, .26, -.04, .3 + q * .12, 1, 1, 1, 4, { glow: 1, ao: 0 }); }
          });
          /* barbillas sensoriales del hocico y branquias en abanico */
          [-1, 1].forEach(function (k) {
            var bg = new T.Group(); bg.position.set(k * .16, -.12, 1.3); s.g.add(bg); c.barbs.push(bg);
            part(bg, 'dkb' + k, 'escamas', M, function (b) { b.cyl(.012, .03, .7, P.gill, 0, 0, .3, 1.5708, 0, 0, 5); b.cyl(.006, .012, .4, P.gill, 0, -.05, .85, 1.7, 0, 0, 4); });
            var gg = new T.Group(); gg.position.set(k * .34, .06, -.45); s.g.add(gg); c.gills.push(gg);
            part(gg, 'dkg' + k, 'escamas', M, function (b) { for (var q = 0; q < 4; q++) b.cyl(0, .04, .7 - q * .1, P.gill, k * (.22 + q * .03), .1 - q * .09, -.1, 0, 0, -k * (1.1 + q * .2), 4, { ao: 0 }); });
          });
          /* ojos casi ciegos: pequeños, lechosos */
          var eg = new T.SphereGeometry(.06, 6, 4), em = new T.MeshBasicMaterial({ color: 0xc8d8b8, fog: false }); c.eyeM = em;
          [-1, 1].forEach(function (k) { var m = new T.Mesh(eg, em); m.position.set(k * .36, .18, .46); s.g.add(m); });
        } else {
          part(s.g, 'dk' + i, 'escamas', M, function (b) {
            b.sph(.5, P.h0, 0, 0, 0, w, hh, len * 1.15, 9); b.sph(.5, P.belly, 0, -hh * .22, 0, w * .8, hh * .6, len * 1.1, 8); b.fr(w * .4, len * .9, w * .56, len * .9, .08, P.bone, 0, hh * .5 - .01, 0, 0, 0, 0);
            if (i > 3 && i < 12) { for (var k2 = -1; k2 <= 1; k2++) b.cyl(0, .09, .32 - Math.abs(i - 6) * .02, P.bone, 0, hh * .5 + .12, k2 * len * .28, 0, 0, 0, 4); for (var sd = -1; sd <= 1; sd += 2) b.cyl(0, .06, .2, P.h2, sd * w * .36, hh * .4, 0, 0, 0, -sd * .8, 4); }
            if (i < 4) for (var sd2 = -1; sd2 <= 1; sd2 += 2) { b.box(.06, hh * .5, len * .6, P.h1, sd2 * w * .48, 0, 0, 0, 0, sd2 * .2); b.sph(.03, P.aeth, sd2 * w * .45, hh * .1, len * .2, 1, 1, 1, 4, { glow: 1, ao: 0 }); }
            if (i === 5) for (var wg = -1; wg <= 1; wg += 2) {   /* alas atrofiadas, plegadas contra el lomo */
              b.cyl(.025, .05, 1.1, P.bone, wg * (w * .3), hh * .5 + .1, -.1, 1.45, 0, wg * .5, 5); b.cyl(.02, .03, .8, P.bone, wg * (w * .42), hh * .5 + .14, .4, 1.35, 0, wg * .3, 5);
              b.fr(.02, .8, .02, .9, .02, P.mem, wg * (w * .36), hh * .5 + .05, .25, 0, 0, wg * .4);
            }
            if (i > 8) { b.box(.035, hh * .9 - (i - 9) * .06, len * .9, P.mem, 0, hh * .5 + .1, 0, 0, 0, 0, { ao: 0 }); }
            if (i === N - 1) { b.box(.05, 1.0, 1.0, P.mem, 0, 0, -.6, .0); b.box(.05, .6, .9, P.h1, 0, .0, -.4, .2); }
          });
          if (i === 5 || i === 8) [-1, 1].forEach(function (k) {   /* patas cortas palmeadas: articuladas */
            var lg = new T.Group(); lg.position.set(k * (w * .5 + .02), -hh * .25, 0); s.g.add(lg); c.limbs.push({ g: lg, side: k, seg: i });
            part(lg, 'dkp' + k + i, 'escamas', M, function (b) {
              b.fr(.34, .36, .22, .22, .66, P.h0, k * .1, -.3, 0, 0, 0, k * .4); b.box(.18, .1, .46, P.h1, k * .3, -.64, .1, 0, 0, 0);
              for (var f = -1; f <= 1; f++) { b.cyl(0, .035, .24, P.bone, k * .3 + f * .12, -.64, .4, 1.5708, f * .3, 0, 4); b.box(.05, .03, .3, P.mem, k * .3 + f * .06, -.66, .32, 0, 0, 0, { ao: 0 }); }
            });
          });
        }
      })(i);
    }
    /* animación de las partes articuladas: t seg, v velocidad, lunge 0..1 (mordisco), br respiración 0..1 */
    c.animate = function (t, v, lunge, br) {
      if (c.jaw) c.jaw.rotation.x = .1 + (br || 0) * .04 + (lunge || 0) * .85 + Math.max(0, Math.sin(t * .7)) * .03;
      for (var q = 0; q < c.barbs.length; q++) { c.barbs[q].rotation.y = Math.sin(t * 1.3 + q * 2) * .25; c.barbs[q].rotation.x = Math.sin(t * 1.7 + q) * .12 + .08; }
      for (q = 0; q < c.gills.length; q++) c.gills[q].rotation.z = Math.sin(t * 2.2 + q * 3) * .12 * (c.gills[q].position.x > 0 ? 1 : -1);
      for (q = 0; q < c.limbs.length; q++) { var L = c.limbs[q]; L.g.rotation.x = Math.sin(t * (v > .5 ? 4 : 1.2) + L.seg + L.side) * (v > .5 ? .5 : .12); L.g.rotation.z = L.side * (.2 + Math.sin(t * 1.4 + L.seg) * .05); }
      var k = 1 + Math.sin(t * 1.1) * .018 * (br === undefined ? 1 : br + .4);
      for (q = 4; q < 9; q++) { segs[q].g.scale.set(k, 1 + (k - 1) * 1.3, 1); }
    };
    return c;
  };

  /* ------------------------------------------------------------------ mantenimiento */
  B.stats = function () { var n = 0, tr = 0, k; for (k in GEO) { n++; tr += (GEO[k].index ? GEO[k].index.count / 3 : 0); } return { tex: Object.keys(TEX).length, mats: Object.keys(MATS).length, geos: n, tris: tr | 0 }; };
  B.liberar = function () {
    var k; for (k in GEO) GEO[k].dispose(); for (k in MATS) MATS[k].dispose();
    for (k in TEX) { var t = TEX[k]; if (t.map) t.map.dispose(); if (t.bump) t.bump.dispose(); if (t.emis) t.emis.dispose(); } GEO = {}; MATS = {}; TEX = {};
  };
})(typeof window !== 'undefined' ? window : this);
