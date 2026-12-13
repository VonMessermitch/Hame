/* =========================================================================
   recursos/flora/flora_varesk21.js — FLORA DE AETHRION en el mapa XXI (Varesk) y sus modos
   (capítulo XXI, Capítulo 21/1, Black Sky y Black Auferstehung sobre el mapa 21).

   · Reemplaza las palmeras/helechos/ravenalas/olivos de la primera versión del mapa (cola FLQ21 de vGAI) por
     especies del norte: Varesk es un puerto frío de Veyrn a fines de octubre.
   · Rellena la tierra vacía con criterio de bioma: colinas del norte (pinar de Ogmar con alerces, abedules y robles),
     borde oeste (pinos y abedules), costa y canal (sauces de Nerea, juncos), barrios (tilos, olmos, serbales,
     fresnos ámbar, espinos), escombros (árboles calcinados y cardos), avenidas arboladas y el cerco de tilos de la plaza.
   · Respeta calles, rutas de la IA, puntos de control, puertas, edificios, canal, costa y todo obstáculo existente.
   · Todo instanciado (FLORA.bosque), con recorte por distancia en V.cull y colisión de tronco (obstB) en los árboles.
   API: window.FLORA21 = { stats, plant(id, x, z, s), flush() }   (coords locales del mapa, x sin X21)
   ========================================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  var F21 = window.FLORA21 = { stats: null, _pend: [] };

  function det() { try { return (typeof G !== 'undefined' && G.detail !== undefined) ? +G.detail : 1; } catch (e) { return 1; } }

  /* ---------------------------------------------------------------- rejilla de ocupación */
  var CS = 4, GX0 = -560, GZ0 = -600, GW = Math.ceil(1120 / CS), GH = Math.ceil(620 / CS), OCC = null;
  function cell(x, z) { var i = Math.floor((x - GX0) / CS), j = Math.floor((z - GZ0) / CS); return (i < 0 || j < 0 || i >= GW || j >= GH) ? -1 : j * GW + i; }
  function markRect(x0, z0, x1, z1, G0) {
    var GR = G0 || OCC;
    var i0 = Math.max(0, Math.floor((x0 - GX0) / CS)), i1 = Math.min(GW - 1, Math.floor((x1 - GX0) / CS));
    var j0 = Math.max(0, Math.floor((z0 - GZ0) / CS)), j1 = Math.min(GH - 1, Math.floor((z1 - GZ0) / CS));
    for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) GR[j * GW + i] = 1;
  }
  function freeR(x, z, r) {
    var i0 = Math.floor((x - r - GX0) / CS), i1 = Math.floor((x + r - GX0) / CS), j0 = Math.floor((z - r - GZ0) / CS), j1 = Math.floor((z + r - GZ0) / CS);
    for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) { if (i < 0 || j < 0 || i >= GW || j >= GH) return false; if (OCC[j * GW + i]) return false; }
    return true;
  }
  /* ruido de valor suave para los bosquecillos (sin dependencias) */
  function h2(x, z) { var h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return h - Math.floor(h); }
  function vn(x, z) {
    var xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi; fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
    var a = h2(xi, zi), b = h2(xi + 1, zi), c = h2(xi, zi + 1), d = h2(xi + 1, zi + 1);
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  }
  function grove(x, z) { return vn(x / 46, z / 46) * 0.65 + vn(x / 13 + 7, z / 13 - 3) * 0.35; }

  function build(K) {
    var FL = window.FLORA; if (!FL || !FL.bosque) return;
    var t0 = performance.now(), X21 = K.X21 || 240000, D = det();
    var rnd = FL.rnd(21021), i, j;
    var FOR = FL.bosque({ parcela: 300, D: D > 1 ? 2 : D > 0 ? 1 : 0 });
    var low = D === 0, ST = { arboles: 0, matas: 0, reemplazos: 0, avenida: 0, plaza: 0, por: {} };
    function cnt(id) { ST.por[id] = (ST.por[id] || 0) + 1; }

    /* 1) ocupación: obstáculos existentes, edificios con margen, calles, rutas, canal, puertas y puntos de control */
    OCC = new Uint8Array(GW * GH);
    var OCC0 = [];   /* rectángulos exactos [x0,z0,x1,z1] sólo obras (edificios, vallas, muros, calles): los reemplazos de la cola se comparan contra esto, no contra troncos */
    var OB = K.obstB ? K.obstB() : (typeof obstB !== 'undefined' ? obstB : []);
    for (i = 0; i < OB.length; i++) { var b = OB[i], bx = b.x - X21; if (b.h < 0.25 && !b.step) continue; markRect(bx - b.hw - 0.8, b.z - b.hd - 0.8, bx + b.hw + 0.8, b.z + b.hd + 0.8); if (b.bid || b.hw > 0.7 || b.hd > 0.7) OCC0.push([bx - b.hw - 0.3, b.z - b.hd - 0.3, bx + b.hw + 0.3, b.z + b.hd + 0.3]); }
    try { if (typeof obst !== 'undefined') for (i = 0; i < obst.length; i++) { var o = obst[i]; markRect(o.x - X21 - o.r - 0.6, o.z - o.r - 0.6, o.x - X21 + o.r + 0.6, o.z + o.r + 0.6); } } catch (e) { }
    var BL = K.bld || [];
    for (i = 0; i < BL.length; i++) {
      var e = BL[i]; if (!e || !isFinite(e.x) || !e.w) continue;
      markRect(e.x - e.w / 2 - 1.6, e.z - e.d / 2 - 1.6, e.x + e.w / 2 + 1.6, e.z + e.d / 2 + 1.6);
      OCC0.push([e.x - e.w / 2 - 0.5, e.z - e.d / 2 - 0.5, e.x + e.w / 2 + 0.5, e.z + e.d / 2 + 0.5]);
      if (e.dp) markRect(e.dp[0] - 4, e.dp[1] - 4, e.dp[0] + 4, e.dp[1] + 4);
    }
    /* vallas de cierre por fase (gate21): se construyen después de la flora y los árboles quedaban dentro del alambre */
    var GT = K.gates || [];
    for (i = 0; i < GT.length; i++) { var gt = GT[i], gh = Math.abs(Math.sin(gt[3])) > 0.5; var gr = [gt[0] - (gh ? 2.8 : gt[2] / 2 + 2), gt[1] - (gh ? gt[2] / 2 + 2 : 2.8), gt[0] + (gh ? 2.8 : gt[2] / 2 + 2), gt[1] + (gh ? gt[2] / 2 + 2 : 2.8)]; markRect(gr[0], gr[1], gr[2], gr[3]); OCC0.push(gr); }
    var CPS = K.cps || [];
    for (i = 0; i < CPS.length; i++) markRect(CPS[i][0] - 8, CPS[i][1] - 8, CPS[i][0] + 8, CPS[i][1] + 8);
    var RD = (K.roads || []).concat(K.streets1 || []), RT = K.routeList ? K.routeList() : [];
    markRect(K.canal.x0 - 4, K.canal.z0 - 2, K.canal.x1 + 4, K.canal.z1 + 2);
    function roadClear(x, z, m) {
      for (var k = 0; k < RD.length; k++) if (K.segD(x, z, RD[k])[0] < RD[k][4] / 2 + m) return false;
      for (var q = 0; q < RT.length; q++) if (K.segD(x, z, RT[q])[0] < 4.5) return false;
      return true;
    }
    function freeAt0(x, z, r) {
      for (var q = 0; q < OCC0.length; q++) { var a = OCC0[q]; if (x > a[0] - r && x < a[2] + r && z > a[1] - r && z < a[3] + r) return false; }
      return true;
    }
    function land(x, z, m) { return K.landOK(x, z) && K.coastZ(x) - z > (m || 3); }

    function tree(id, x, z, s, tint) {
      var sp = FL.SP[id]; if (!sp) return;
      var y = K.vfl(x, z), ry = rnd() * 6.283;
      FOR.add(id, x, y - 0.05, z, s, ry, tint || (0.86 + rnd() * 0.22));
      if (sp.tronco > 0 && z > -533) { try { K.ob(x, z, sp.tronco * s, sp.tronco * s, sp.alto * s * 0.7); } catch (e2) { } }
      markRect(x - (sp.tipo === 'arbol' ? 2.2 : 0.8) * s, z - (sp.tipo === 'arbol' ? 2.2 : 0.8) * s, x + (sp.tipo === 'arbol' ? 2.2 : 0.8) * s, z + (sp.tipo === 'arbol' ? 2.2 : 0.8) * s);
      if (sp.tipo === 'arbol') ST.arboles++; else ST.matas++;
      cnt(id);
    }
    function pickW(tab) { var t = 0, k; for (k = 0; k < tab.length; k += 2) t += tab[k + 1]; var r = rnd() * t; for (k = 0; k < tab.length; k += 2) { r -= tab[k + 1]; if (r <= 0) return tab[k]; } return tab[0]; }

    /* 2) reemplazos de la cola tropical */
    var Q = K.floraQ ? K.floraQ() : null;
    if (Q) {
      for (i = 0; i < Q.length; i++) {
        var it = Q[i], x = it[1], z = it[2];
        if (it[4] && K.tf) { var p = K.tf(it[4], x, z); x = p[0]; z = p[1]; }
        /* un reemplazo que cae dentro de un edificio, valla, calle o ruta se descarta (los árboles de la primera versión se plantaban a ciegas) */
        if (!freeAt0(x, z, 1.0) || !roadClear(x, z, 0.4)) { ST.descartados = (ST.descartados || 0) + 1; continue; }
        var north = z < -470, id;
        if (it[0] === 'fern') id = north ? pickW(['helecho', 5, 'hierba', 2, 'tocon', 1]) : pickW(['espino', 3, 'helecho', 2, 'retama', 2]);
        else if (it[0] === 'cypress') id = 'cipres';
        else if (it[0] === 'olive') id = pickW(['roble', 2, 'tilo', 2]);
        else if (north) id = pickW(['pino', 5, 'alerce', 3, 'abedul', 2, 'roble', 1]);
        else if (x < -470) id = pickW(['pino', 3, 'abedul', 2]);
        else if (z > -215 && z < -190 && x > -150 && x < -5) id = 'tilo';
        else id = pickW(['tilo', 3, 'fresno', 2, 'serbal', 2, 'abedul', 2, 'olmo', 1]);
        var sp0 = FL.SP[id], hs = it[0] === 'fern' ? 1 : Math.max(0.75, Math.min(1.3, (it[3] || 8) / 8 * (8 / sp0.alto) * 1.25));
        if (sp0.tipo !== 'arbol') hs = 0.8 + rnd() * 0.5;
        var y = K.vfl(x, z);
        FOR.add(id, x, y - 0.05, z, hs, rnd() * 6.283, 0.86 + rnd() * 0.22);
        markRect(x - 2, z - 2, x + 2, z + 2);
        if (sp0.tipo === 'arbol') ST.arboles++; else ST.matas++;
        ST.reemplazos++; cnt(id);
      }
      Q.length = 0;
    }

    /* 3) cerco de tilos de San Bran alrededor de la plaza (lado interior, dejando las esquinas libres) */
    var PZ = K.plaza;
    for (var side = 0; side < 4; side++) {
      var horiz = side < 2, L = horiz ? PZ.x1 - PZ.x0 : PZ.z1 - PZ.z0;
      for (var d = 12; d < L - 10; d += 15) {
        var px = horiz ? PZ.x0 + d : (side === 2 ? PZ.x0 + 2.6 : PZ.x1 - 2.6), pz = horiz ? (side === 0 ? PZ.z0 + 2.6 : PZ.z1 - 2.6) : PZ.z0 + d;
        if (!freeR(px, pz, 0.9) || !roadClear(px, pz, 1.0)) continue;
        tree('tilo', px, pz, 0.85 + rnd() * 0.2); ST.plaza++;
      }
    }

    /* la plaza queda abierta (es el campo de batalla del capítulo II): solo el cerco de tilos */
    markRect(PZ.x0 + 4, PZ.z0 + 4, PZ.x1 - 4, PZ.z1 - 4);

    /* 4) avenidas: olmos y tilos en la vereda de las calles anchas */
    for (i = 0; i < RD.length; i++) {
      var r = RD[i], LL = Math.hypot(r[2] - r[0], r[3] - r[1]); if (r[4] < 10 || LL < 50) continue;
      var nx = -(r[3] - r[1]) / LL, nz = (r[2] - r[0]) / LL, off = r[4] / 2 + 2.4, avId = (i % 3) ? 'olmo' : 'tilo';
      for (var dd = 10; dd < LL - 8; dd += low ? 30 : 19) {
        for (var sd = -1; sd <= 1; sd += 2) {
          var ax = r[0] + (r[2] - r[0]) * dd / LL + nx * off * sd, az = r[1] + (r[3] - r[1]) * dd / LL + nz * off * sd;
          if (!land(ax, az, 5) || !freeR(ax, az, 1.4)) continue;
          var ok = true;
          for (var k2 = 0; k2 < RD.length && ok; k2++) if (k2 !== i && K.segD(ax, az, RD[k2])[0] < RD[k2][4] / 2 + 2) ok = false;
          for (var q2 = 0; q2 < RT.length && ok; q2++) if (K.segD(ax, az, RT[q2])[0] < 3.2) ok = false;
          if (!ok) continue;
          tree(avId, ax, az, 0.8 + rnd() * 0.25); ST.avenida++;
        }
      }
    }

    /* 4b) riberas: sauces de Nerea y juncales a lo largo del canal (fuera de los puentes) y de la costa */
    var CN = K.canal;
    for (var cz2 = CN.z0 + 8; cz2 < CN.z1 - 6; cz2 += low ? 22 : 13) {
      for (var cs2 = -1; cs2 <= 1; cs2 += 2) {
        var wx = (cs2 < 0 ? CN.x0 - 6.6 : CN.x1 + 6.6) + (rnd() - 0.3) * cs2, wz = cz2 + (rnd() - 0.5) * 5;
        if (!land(wx, wz, 4) || !roadClear(wx, wz, 1.2) || !freeR(wx, wz, 0.6)) continue;
        if (rnd() < 0.55) { tree('sauce', wx, wz, 0.8 + rnd() * 0.3); ST.ribera = (ST.ribera || 0) + 1; }
        else tree('junco', wx, wz, 0.9 + rnd() * 0.4);
      }
    }
    for (var kx = -540; kx < 540; kx += low ? 16 : 9) {
      var kz = K.coastZ(kx) - 3.4 - rnd() * 4;
      if (!K.landOK(kx, kz) || !roadClear(kx, kz, 0.8) || !freeR(kx, kz, 0.6)) continue;
      var rr2 = rnd();
      if (rr2 < 0.16 && freeR(kx, kz, 2.2)) tree('sauce', kx, kz, 0.75 + rnd() * 0.3);
      else if (rr2 < 0.7) tree('junco', kx, kz, 0.8 + rnd() * 0.5);
      else tree('hierba', kx, kz, 0.9 + rnd() * 0.4);
    }

    /* 5) relleno por biomas en la tierra vacía */
    var STEP = low ? 10 : 7, maxT = (low ? 300 : 620) + ST.arboles, maxM = low ? 500 : 1200;
    for (var gz = -531; gz < -40; gz += STEP) {
      for (var gx = -543; gx < 543; gx += STEP) {
        if (ST.arboles >= maxT && ST.matas >= maxM) break;
        var cx = gx + (rnd() - 0.5) * STEP * 0.9, cz = gz + (rnd() - 0.5) * STEP * 0.9;
        if (!land(cx, cz, 2.5)) continue;
        var cst = K.coastZ(cx) - cz, nCanal = Math.abs(cx - 128) < 16 && cz > K.canal.z0 && cz < K.canal.z1;
        var y0 = K.vfl(cx, cz), rubble = y0 > 0.35, gv = grove(cx, cz);
        var biome = cz < -455 ? 'norte' : cx < -480 ? 'oeste' : (cst < 16 || nCanal) ? 'agua' : rubble ? 'escombro' : 'ciudad';
        /* densidad por bioma (bosque cerrado arriba, árboles sueltos en la ciudad) */
        var pT = { norte: 0.62, oeste: 0.5, agua: 0.22, escombro: 0.16, ciudad: 0.14 }[biome] * (0.35 + gv * 1.3);
        var pM = { norte: 0.45, oeste: 0.4, agua: 0.55, escombro: 0.55, ciudad: 0.3 }[biome];
        var roll = rnd();
        if (roll < pT && ST.arboles < maxT && freeR(cx, cz, 2.6) && roadClear(cx, cz, 2.0)) {
          var tid = biome === 'norte' ? pickW(['pino', 6, 'alerce', 3, 'abedul', 3, 'roble', 2, 'calcinado', 0.4])
            : biome === 'oeste' ? pickW(['pino', 4, 'abedul', 3, 'alerce', 1, 'roble', 1])
              : biome === 'agua' ? pickW(['sauce', 5, 'abedul', 1, 'cipres', cst < 10 ? 1 : 0.2])
                : biome === 'escombro' ? pickW(['calcinado', 5, 'serbal', 1, 'abedul', 1])
                  : pickW(['tilo', 3, 'fresno', 2, 'serbal', 2, 'abedul', 2, 'olmo', 1, 'roble', 1, 'calcinado', 0.6]);
          tree(tid, cx, cz, 0.78 + rnd() * 0.42);
          /* un bosquecillo pide compañía baja */
          if (ST.matas < maxM && rnd() < 0.5) {
            var ua = rnd() * 6.283, ux = cx + Math.cos(ua) * 3.2, uz = cz + Math.sin(ua) * 3.2;
            if (land(ux, uz, 2) && freeR(ux, uz, 0.8) && roadClear(ux, uz, 0.8)) tree(biome === 'norte' || biome === 'oeste' ? pickW(['helecho', 3, 'hierba', 2, 'tocon', 1]) : pickW(['hierba', 3, 'espino', 1, 'brezo', 1]), ux, uz, 0.8 + rnd() * 0.4);
          }
        } else if (roll < pT + pM * 0.5 && ST.matas < maxM && freeR(cx, cz, 0.9) && roadClear(cx, cz, 0.9)) {
          var mid = biome === 'norte' ? pickW(['helecho', 3, 'hierba', 3, 'brezo', 2, 'tocon', 1, 'espino', 1])
            : biome === 'oeste' ? pickW(['retama', 2, 'hierba', 3, 'helecho', 1, 'brezo', 1])
              : biome === 'agua' ? pickW(['junco', 6, 'hierba', 2])
                : biome === 'escombro' ? pickW(['cardo', 4, 'brezo', 2, 'hierba', 1, 'tocon', 1])
                  : pickW(['hierba', 3, 'brezo', 2, 'espino', 2, 'retama', 2, 'cardo', 1]);
          tree(mid, cx, cz, 0.75 + rnd() * 0.5);
        }
      }
    }
    /* 6) fondo: un pinar continuo detrás del límite norte (z < -532), para que el horizonte no sea vacío */
    for (var bxx = -560; bxx < 560; bxx += low ? 14 : 9) {
      for (var row = 0; row < (low ? 2 : 3); row++) {
        var fx = bxx + (rnd() - 0.5) * 6, fz = -538 - row * 9 - rnd() * 6;
        if (fx > 236 && fx < 266) continue;   /* boca del túnel del tren */
        FOR.add(pickW(['pino', 5, 'alerce', 3, 'abedul', 1]), fx, -0.1, fz, 0.9 + rnd() * 0.5, rnd() * 6.283, 0.8 + rnd() * 0.2);
        ST.arboles++;
      }
    }

    var out = FOR.build(K.V.g);
    place(out, X21, K);
    ST.mallas = out.mallas.length; ST.ms = Math.round(performance.now() - t0);
    F21.stats = ST; F21.forest = FOR; F21.out = out; F21.K = K;
  }

  /* las mallas van con origen local (x - X21) y se corren a X21: con X21 = 240000 el float32 de las matrices de instancia
     cuantizaría los vértices a ~1,6 cm (el mismo motivo por el que merge21 usa origen local) */
  function place(out, X21, K) {
    for (var i = 0; i < out.mallas.length; i++) { var m = out.mallas[i]; m.position.x = X21; m.matrixAutoUpdate = false; m.updateMatrix(); }
    for (var j = 0; j < out.cull.length; j++) { var c = out.cull[j]; K.V.cull.push({ m: c.m, c: { x: c.c.x + X21, y: c.c.y, z: c.c.z }, r: c.r }); }
  }
  /* --- plantación externa (p. ej. c211_flora): se acumula y se instancia en flush() --- */
  F21.plant = function (id, x, z, s, noOb) {
    var FL = window.FLORA, K = F21.K || (window.VARESK21 && VARESK21.kit); if (!FL || !FL.SP[id] || !K) return false;
    var sp = FL.SP[id];
    F21._pend.push([id, x, K.vfl(x, z) - 0.05, z, s || 1, Math.random() * 6.283, 0.86 + Math.random() * 0.22]);
    if (!noOb && sp.tronco > 0) { try { K.ob(x, z, sp.tronco * (s || 1), sp.tronco * (s || 1), sp.alto * (s || 1) * 0.7); } catch (e) { } }
    if (OCC) markRect(x - 2, z - 2, x + 2, z + 2);
    return true;
  };
  F21.flush = function () {
    var FL = window.FLORA, K = F21.K || (window.VARESK21 && VARESK21.kit); if (!FL || !K || !F21._pend.length) return 0;
    var f = FL.bosque({ parcela: 300, D: det() > 1 ? 2 : det() > 0 ? 1 : 0 });
    for (var i = 0; i < F21._pend.length; i++) { var p = F21._pend[i]; f.add(p[0], p[1], p[2], p[3], p[4], p[5], p[6]); }
    var n = F21._pend.length; F21._pend.length = 0;
    var out = f.build(K.V.g);
    place(out, K.X21 || 240000, K);
    if (F21.stats) F21.stats.externos = (F21.stats.externos || 0) + n;
    return n;
  };

  function reg() {
    if (!window.VARESK21 || !VARESK21.ext) return false;
    VARESK21.ext({
      id: 'flora21',
      build: function () { try { build(VARESK21.kit); } catch (e) { if (window.console) console.warn('[flora21]', e); } },
      load: function () { try { F21.flush(); } catch (e) { } }
    });
    return true;
  }
  if (!reg()) { var tries = 0, iv = setInterval(function () { if (reg() || ++tries > 60) clearInterval(iv); }, 100); }
})();
