/* =========================================================================
   recursos/ia/balas_muros.js — LAS BALAS NO ATRAVIESAN MUROS (todos los modos)

   Problema que corrige:
   · Las balas (eshoot del motor, balas del jugador) avanzan 0,5–1,7 m por cuadro y sólo se probaban contra
     los muros en el punto de llegada (inB): un muro de 0,3 m quedaba «saltado» y la bala seguía de largo.
   · losClear (línea de vista de casi toda la IA con disparo instantáneo: campaña, nivel 21, Black Sky…)
     muestreaba cada 1,6 m y se salteaba el último 1,1 m junto al objetivo: pegado a una pared, dentro de una
     casa, el muro no contaba y te podían tirar a través de él.

   Qué hace:
   · Rejilla espacial de las cajas de colisión (obstB) y prueba EXACTA segmento-caja (pendientes / slabs).
   · losClear exacto: sólo se ignoran las cajas que contienen a uno de los dos (ojos dentro de un escalón o techo).
   · Cada bala en vuelo (ebul y bullets) calcula una vez dónde está el primer muro de su trayectoria y,
     al acercarse, se frena para no cruzarlo y desaparece contra él con polvo. Si no hay nada en el camino,
     la bala sigue igual que antes: te puede matar esté donde esté.
   API: window.BALAS = { seg(ax,ay,az,bx,by,bz,e0,e1) -> t∈[0,1] del primer muro o -1, libre(a..b), st }
   ========================================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.BALAS) return;
  var B = window.BALAS = { st: { frenadas: 0, losExactas: 0, rejilla: 0 }, on: true };
  var C = 6, G = new Map(), REF = null, NREF = -1, TREB = 0, MARCA = 0;

  function ob() { try { return typeof obstB !== 'undefined' ? obstB : null; } catch (e) { return null; } }
  function clave(i, j) { return (i + 32768) * 65536 + (j + 32768); }
  function rejilla() {
    var O = ob(); if (!O) return null;
    var ahora = Date.now();
    if (O === REF && O.length === NREF && ahora - TREB < 2500) return G;
    G = new Map(); REF = O; NREF = O.length; TREB = ahora; B.st.rejilla++;
    for (var k = 0; k < O.length; k++) {
      var o = O[k]; if (!o || o.nolos || o.hw === undefined || o.veh32) continue;
      var i0 = Math.floor((o.x - o.hw) / C), i1 = Math.floor((o.x + o.hw) / C), j0 = Math.floor((o.z - o.hd) / C), j1 = Math.floor((o.z + o.hd) / C);
      if ((i1 - i0) * (j1 - j0) > 400) { i1 = i0 + 20; j1 = j0 + 20; }   /* cajas gigantes (suelo): se recortan */
      for (var i = i0; i <= i1; i++) for (var j = j0; j <= j1; j++) { var c = clave(i, j), L = G.get(c); if (!L) G.set(c, L = []); L.push(o); }
    }
    return G;
  }
  /* intervalo [t0, t1] del segmento dentro de la caja, o null */
  var IV = [0, 0];
  function slab(o, ax, ay, az, dx, dy, dz) {
    var t0 = 0, t1 = 1, u0, u1, s;
    if (Math.abs(dx) < 1e-9) { if (ax < o.x - o.hw || ax > o.x + o.hw) return null; }
    else { u0 = (o.x - o.hw - ax) / dx; u1 = (o.x + o.hw - ax) / dx; if (u0 > u1) { s = u0; u0 = u1; u1 = s; } if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1; if (t0 > t1) return null; }
    if (Math.abs(dz) < 1e-9) { if (az < o.z - o.hd || az > o.z + o.hd) return null; }
    else { u0 = (o.z - o.hd - az) / dz; u1 = (o.z + o.hd - az) / dz; if (u0 > u1) { s = u0; u0 = u1; u1 = s; } if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1; if (t0 > t1) return null; }
    var y0 = o.y0 || 0, yh = o.h;
    if (Math.abs(dy) < 1e-9) { if (ay < y0 || ay >= yh) return null; }
    else { u0 = (y0 - ay) / dy; u1 = (yh - ay) / dy; if (u0 > u1) { s = u0; u0 = u1; u1 = s; } if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1; if (t0 > t1) return null; }
    IV[0] = t0; IV[1] = t1; return IV;
  }
  function dentro(o, x, y, z) { return Math.abs(x - o.x) < o.hw && Math.abs(z - o.z) < o.hd && y < o.h && y >= (o.y0 || 0); }
  /* primer muro entre a y b (t∈[0,1]) o -1. Se ignoran sólo las cajas que contienen una de las puntas
     (ojos metidos en un techo bajo, un escalón, el borde de la propia cobertura). e0/e1: metros extra a ignorar. */
  B.seg = function (ax, ay, az, bx, by, bz, e0, e1) {
    var Gm = rejilla(); if (!Gm) return -1;
    var dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz); if (L < 1e-4) return -1;
    var tmin = (e0 || 0) / L, tmax = 1 - (e1 || 0) / L; if (tmin >= tmax) return -1;
    MARCA++;
    var best = 2, n = Math.ceil(Math.hypot(dx, dz) / (C * 0.5)) + 1;
    for (var s = 0; s <= n; s++) {
      var t = s / n; if (t > best + C / L) break;   /* ya hay un muro antes de esta celda */
      var ci = Math.floor((ax + dx * t) / C), cj = Math.floor((az + dz * t) / C);
      for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) {
        var A = Gm.get(clave(ci + a, cj + b)); if (!A) continue;
        for (var k = 0; k < A.length; k++) {
          var o = A[k]; if (o._bm === MARCA) continue; o._bm = MARCA;
          var iv = slab(o, ax, ay, az, dx, dy, dz); if (!iv) continue;
          if (iv[1] < tmin || iv[0] > tmax) continue;
          var da = dentro(o, ax, ay, az), db = dentro(o, bx, by, bz);
          if (da || db) {
            /* escalón o caja apenas rozada en la punta (ojos/caño sobre el borde): no cuenta */
            if (o.step || (da && o.h - ay < 0.3) || (db && o.h - by < 0.3)) continue;
            /* caño metido en un muro: el tiro no sale */
            if (da) { best = 0; continue; }
            continue;
          }
          var th = Math.max(iv[0], tmin);
          if (th < best) best = th;
        }
      }
    }
    return best <= 1 ? best : -1;
  };
  B.libre = function (ax, ay, az, bx, by, bz) { return B.seg(ax, ay, az, bx, by, bz, 0, 0) < 0; };

  /* ---------------------------------------------------------------- línea de vista exacta */
  function enganchar() {
    if (typeof window.losClear === 'function' && !window.losClear._bm) {
      var viejo = window.losClear;
      var nuevo = function (ax, ay, az, bx, by, bz) {
        if (!B.on) return viejo(ax, ay, az, bx, by, bz);
        if (!ob()) return viejo(ax, ay, az, bx, by, bz);
        B.st.losExactas++;
        var L = Math.hypot(bx - ax, bz - az); if (L < 1.2) return true;
        return B.seg(ax, ay, az, bx, by, bz, 0, 0) < 0;
      };
      nuevo._bm = 1; nuevo.viejo = viejo; window.losClear = nuevo;
    }
    /* cada bala enemiga se mide contra los muros en el momento en que nace (antes de su primer paso) */
    if (typeof window.eshoot === 'function' && !window.eshoot._bm) {
      var es = window.eshoot;
      var es2 = function () { var r = es.apply(this, arguments); try { if (B.on) vigilar(arr('e')); } catch (e) { } return r; };
      es2._bm = 1; window.eshoot = es2;
    }
  }

  /* ---------------------------------------------------------------- balas en vuelo */
  var DTMAX = 0.1, PULGA = 0.3;
  function arr(n) { try { if (n === 'e') return typeof ebul !== 'undefined' ? ebul : null; return typeof bullets !== 'undefined' ? bullets : null; } catch (e) { return null; } }
  function polvo(x, y, z) { try { if (typeof burst === 'function') burst(x, y, z, 0xddccaa, 4, 0.3, 3); } catch (e) { } }
  function vigilar(A) {
    if (!A) return;
    for (var i = A.length - 1; i >= 0; i--) {
      var b = A[i]; if (!b || !b.m || !b.v) continue;
      var p = b.m.position;
      if (b._bmW === undefined) {
        /* primera vez: distancia al primer muro en la dirección de vuelo, dentro del alcance */
        var sp = b.v.length(); if (sp < 1) { b._bmW = Infinity; continue; }
        var al = Math.min(200, sp * Math.max(0.2, b.life || 3));
        var ex = p.x + b.v.x / sp * al, ey = p.y + b.v.y / sp * al, ez = p.z + b.v.z / sp * al;
        var t = B.seg(p.x, p.y, p.z, ex, ey, ez, 0, 0);
        b._bmW = t < 0 ? Infinity : t * al; b._bmO = p.clone(); b._bmS = sp;
        if (b._bmW < Infinity) b._bmP = [p.x + b.v.x / sp * b._bmW, p.y + b.v.y / sp * b._bmW, p.z + b.v.z / sp * b._bmW];
      }
      if (b._bmW === Infinity) continue;
      var rec = p.distanceTo(b._bmO), falta = b._bmW - rec;
      if (falta < PULGA + 0.05) {
        /* llegó al muro: se queda ahí */
        try { if (typeof scene !== 'undefined') scene.remove(b.m); } catch (e) { }
        A.splice(i, 1); B.st.frenadas++; polvo(b._bmP[0], b._bmP[1], b._bmP[2]);
        continue;
      }
      /* que el próximo paso, aun con el dt máximo del motor, no cruce el muro */
      var sp2 = b.v.length(), lim = (falta - PULGA) / DTMAX;
      if (sp2 > lim) b.v.multiplyScalar(Math.max(lim, 0.5) / sp2);
      else if (sp2 < b._bmS && lim > sp2) b.v.multiplyScalar(Math.min(b._bmS, lim) / sp2);
    }
  }
  function cuadro() {
    try { enganchar(); if (B.on) { vigilar(arr('e')); vigilar(arr('p')); } } catch (e) { B.err = String(e); }
    requestAnimationFrame(cuadro);
  }
  enganchar();
  requestAnimationFrame(cuadro);
})();
