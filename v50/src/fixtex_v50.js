/* v50 · fixtex_v50 · textura/marco de puertas de edificios
   Causa: door17/door18 (kit Karsk/Varnholt) dibujaban el "marco" como UNA losa crema maciza
   (dw+.32 x dh+.18, 7 cm) que cubría todo el vano: tapaba la hoja nueva de doors_all_v50
   (retranqueada 13 cm dentro del muro) y se veía como un panel liso estirado con la textura
   de ruido del muro. Ahora el marco se construye como 2 jambas + dintel (vano libre).
   Sin geometría extra: se reemplaza 1 caja por 3 (misma llamada de dibujo fusionada). */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  var W = window, FX = { version: 'v50.fx1', frames: 0, errs: 0 };
  W.FIXTEX_V50 = FX;

  function frameKit(K, o, dw) {
    if (!K || typeof K.b !== 'function' || K._fx) return K;
    var dh = o.dh || 2.3, tc = o.trim || 0xcfc8b8, W0 = dw + 0.32, H0 = dh + 0.18, kb = K.b;
    var K2 = Object.create(K); K2._fx = 1;
    K2.b = function (w, h, d, col, u, y, v, rx, ry, rz, m) {
      var isNS = Math.abs(w - W0) < 1e-4 && Math.abs(d - 0.07) < 1e-4, isEW = Math.abs(d - W0) < 1e-4 && Math.abs(w - 0.07) < 1e-4;
      if (col === tc && Math.abs(h - H0) < 1e-4 && (isNS || isEW)) {
        var al = isNS ? u : v, s = dw / 2 + 0.08, t = (isNS ? d : w);
        for (var k = -1; k <= 1; k += 2) {
          var a = al + k * s;
          if (isNS) kb(0.16, h, t, col, a, y, v, rx, ry, rz, m); else kb(t, h, 0.16, col, u, y, a, rx, ry, rz, m);
        }
        var ly = dh + 0.06, lh = 0.16;   // dintel entre jambas
        if (isNS) kb(dw, lh, t, col, al, ly, v, rx, ry, rz, m); else kb(t, lh, dw, col, u, ly, al, rx, ry, rz, m);
        FX.frames++; return;
      }
      return kb.apply(this, arguments);
    };
    return K2;
  }
  function wrapDoor(name) {
    var o = W[name];
    if (typeof o !== 'function' || o._fx) return;
    W[name] = function (K, ob, face, al, dw) {
      var a = arguments;
      try { if (ob && dw > 0) { a = Array.prototype.slice.call(arguments); a[0] = frameKit(K, ob, dw); } } catch (e) { FX.errs++; a = arguments; }
      return o.apply(this, a);
    };
    W[name]._fx = true; W[name]._d50 = W[name]._d50 || o._d50; W[name]._d50orig = o._d50orig;
  }
  wrapDoor('door17'); wrapDoor('door18');
})();
