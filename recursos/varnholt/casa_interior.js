/* =============================================================================
   recursos/varnholt/casa_interior.js · INTERIOR CAMINABLE DE UNA CASA  (Falkenbrück · nivel 18)
   Global: VarnCasa.interior(K, ctx, o) -> { items, obs, rooms }

   Amuebla la planta baja de una casa cuyas paredes huecas ya levantó house18(): piso de tablas con alfombra,
   techo a la altura de la planta (h/fl), tabique con vano si la casa es grande, estufa, mesa con taburetes, cama,
   alacena y cajones. Parches de luz de ventana en el piso bajo cada ventana de planta baja y farol colgado.
   Los muebles no tapan nunca los recorridos puerta-vano (zonas libres de 2,2 m desde cada puerta) y todos tienen
   colisión de la misma caja que se ve.
   K: kit de casa (K.b(w,h,d,col,u,y,v,rx,ry,rz,m), K.ob(u,v,hu,hv,h,y0)); ctx: { rnd, D, shade }.
   o: { w, d, h, fl, wall, doors:[[lado,off,ancho],..], faces:'nsew', ws (separación de ventanas), ww (ancho de ventana), lit }
   ============================================================================= */
(function (G) {
  'use strict';
  var T = .26;                                              // espesor de las paredes (igual que house18)
  function interior(K, ctx, o) {
    var w = o.w, d = o.d, h = o.h, fl = o.fl || 1, D = ctx.D, rnd = ctx.rnd, shade = ctx.shade;
    var U = w / 2 - T, V = d / 2 - T, Hc = h / fl, doors = o.doors || [];
    var out = { items: 0, obs: [], rooms: 1 };
    var ob = function (u, v, hu, hv, hh, y0) { out.obs.push(K.ob(u, v, hu, hv, hh, y0)); };
    var wallC = o.wall || 0x9a9080, ceilC = 0xb8b0a0, floorC = 0x5a4632;
    // ---- piso, techo, alfombra, tablas
    K.b(2 * U, .08, 2 * V, floorC, 0, .04, 0, 0, 0, 0, 'r');
    K.b(2 * U, .12, 2 * V, ceilC, 0, Hc - .06, 0, 0, 0, 0, 'r');
    var nPl = Math.max(2, Math.min(6, Math.floor(2 * V / 1.6)));
    if (D > 0) for (var i = 0; i < nPl; i++) K.b(2 * U - .1, .018, .05, shade(floorC, .72), 0, .089, -V + (i + .5) * 2 * V / nPl, 0, 0, 0, 'r');
    // ---- zonas libres (puertas) como rectángulos [u0,u1,v0,v1]
    var free = [];
    doors.forEach(function (q) {
      var f = q[0], off = q[1], dw = q[2] + .8, dp = 2.4;
      if (f === 'n') free.push([off - dw / 2, off + dw / 2, -V, -V + dp]);
      else if (f === 's') free.push([off - dw / 2, off + dw / 2, V - dp, V]);
      else if (f === 'w') free.push([-U, -U + dp, off - dw / 2, off + dw / 2]);
      else free.push([U - dp, U, off - dw / 2, off + dw / 2]);
    });
    var rects = [];
    var hit = function (a, b) { return a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2]; };
    var ok = function (r) { for (var i = 0; i < free.length; i++) if (hit(r, free[i])) return false; for (var j = 0; j < rects.length; j++) if (hit([r[0] - .35, r[1] + .35, r[2] - .35, r[3] + .35], rects[j])) return false; return r[0] >= -U && r[1] <= U && r[2] >= -V && r[3] <= V; };
    // ---- tabique con vano en el eje largo (casas grandes)
    var longU = U >= V, big = (longU ? 2 * U : 2 * V) >= 8.4 && Math.min(2 * U, 2 * V) >= 5.6;
    var part = null;
    if (big) {
      var L = longU ? U : V, pos = L * .34, sgn = 1, k;
      // lado más alejado de las puertas
      var score = [-1, 1].map(function (sg) { var m = 1e9; doors.forEach(function (q) { var p = (q[0] === 'e' || q[0] === 'w') ? (q[0] === 'e' ? U : -U) : q[1], pp = longU ? p : (q[0] === 'n' ? -V : q[0] === 's' ? V : q[1]); m = Math.min(m, Math.abs(pp - sg * pos)); }); return m; });
      sgn = score[1] >= score[0] ? 1 : -1; var pc = sgn * pos, gapC = (longU ? V : U) * (rnd() < .5 ? -.45 : .45), gw = 1.2;
      var span = longU ? V : U, tt = .14, y0 = 2.2;
      var seg = function (a0, a1, yy0, yy1) {
        if (a1 - a0 < .05 || yy1 - yy0 < .05) return; var m = (a0 + a1) / 2, l = a1 - a0, cy = (yy0 + yy1) / 2, hh = yy1 - yy0;
        if (longU) { K.b(tt, hh, l, shade(wallC, .96), pc, cy, m, 0, 0, 0, 'r'); ob(pc, m, tt / 2 + .04, l / 2, yy1, yy0 <= 0 ? 0 : yy0); }
        else { K.b(l, hh, tt, shade(wallC, .96), m, cy, pc, 0, 0, 0, 'r'); ob(m, pc, l / 2, tt / 2 + .04, yy1, yy0 <= 0 ? 0 : yy0); }
      };
      seg(-span, gapC - gw / 2, 0, Hc); seg(gapC + gw / 2, span, 0, Hc); seg(gapC - gw / 2, gapC + gw / 2, y0, Hc);
      part = { longU: longU, pc: pc, gapC: gapC, sgn: sgn };
      // zonas: banda del tabique + paso libre
      if (longU) { rects.push([pc - .3, pc + .3, -V, V]); free.push([pc - 1.4, pc + 1.4, gapC - .9, gapC + .9]); }
      else { rects.push([-U, U, pc - .3, pc + .3]); free.push([gapC - .9, gapC + .9, pc - 1.4, pc + 1.4]); }
      out.rooms = 2;
    }
    // ---- muebles
    var place = function (hu, hv, hh, col, bf, wall) {
      // intenta pegar el mueble a una pared; wall: 0 n,1 s,2 w,3 e (o aleatorio)
      for (var tryN = 0; tryN < 26; tryN++) {
        var ws = wall === undefined ? (rnd() * 4 | 0) : wall, u, v;
        if (ws === 0) { u = (rnd() * 2 - 1) * (U - hu); v = -V + hv; } else if (ws === 1) { u = (rnd() * 2 - 1) * (U - hu); v = V - hv; }
        else if (ws === 2) { u = -U + hu; v = (rnd() * 2 - 1) * (V - hv); } else { u = U - hu; v = (rnd() * 2 - 1) * (V - hv); }
        var r = [u - hu, u + hu, v - hv, v + hv];
        if (!ok(r)) continue;
        rects.push(r); K.b(hu * 2, hh, hv * 2, col, u, hh / 2 + .08, v, 0, 0, 0, 'r'); ob(u, v, hu, hv, hh + .08, 0);
        if (bf) bf(u, v, hu, hv);
        out.items++; return [u, v];
      }
      return null;
    };
    var mid = function (hu, hv, hh, col, bf) {                  // mueble exento (mesa) cerca del centro del cuarto principal
      for (var tryN = 0; tryN < 30; tryN++) {
        var u = (rnd() * 2 - 1) * U * .55, v = (rnd() * 2 - 1) * V * .5, r = [u - hu, u + hu, v - hv, v + hv];
        if (part) { if (part.longU && Math.sign(u - part.pc) === part.sgn) continue; if (!part.longU && Math.sign(v - part.pc) === part.sgn) continue; }
        if (!ok(r)) continue;
        rects.push(r); K.b(hu * 2, .07, hv * 2, col, u, .78 + .08, v, 0, 0, 0, 'r'); K.b(.12, .78, hv * 2 - .2, shade(col, .8), u - hu + .25, .39 + .08, v, 0, 0, 0, 'r'); K.b(.12, .78, hv * 2 - .2, shade(col, .8), u + hu - .25, .39 + .08, v, 0, 0, 0, 'r');
        ob(u, v, hu, hv, .86, 0); out.items++; if (bf) bf(u, v, hu, hv); return [u, v];
      }
      return null;
    };
    var tbl = mid(.7, .45, .86, 0x6a4a30, function (u, v, hu, hv) {
      for (var s2 = -1; s2 <= 1; s2 += 2) { var r2 = [u + s2 * .4 - .2, u + s2 * .4 + .2, v + hv + .2, v + hv + .6]; if (ok(r2)) { rects.push(r2); K.b(.4, .45, .4, 0x5a3e28, u + s2 * .4, .08 + .225, v + hv + .4, 0, 0, 0, 'r'); ob(u + s2 * .4, v + hv + .4, .2, .2, .55, 0); out.items++; } }
    });
    // estufa de hierro (+ conducto) en una pared de la sala principal
    place(.4, .4, 1.15, 0x2c2c2e, function (u, v) { K.b(.16, .9, .16, 0x2a2a2c, u, 1.15 + .08 + .45, v, 0, 0, 0, 'r'); });
    place(.25, .75, 1.9, 0x5a4230);                             // alacena
    place(.5, 1.0, .55, 0x7a6a54, function (u, v, hu, hv) { K.b(hu * 2 - .1, .12, hv * 2 - .1, 0xcfc8b8, u, .55 + .08 + .06, v, 0, 0, 0, 'r'); });   // cama con colchón
    if (big) place(.5, 1.0, .55, 0x7a6a54, function (u, v, hu, hv) { K.b(hu * 2 - .1, .12, hv * 2 - .1, 0xb8a888, u, .55 + .08 + .06, v, 0, 0, 0, 'r'); });
    for (var c = 0; c < (big ? 3 : 2); c++) place(.45, .35, .6, [0x5a4a32, 0x4a5a3a, 0x6a5236][c % 3]);
    // alfombra: rectángulo plano en una zona libre del centro
    var rw = Math.min(2.6, U * .9), rl = Math.min(1.8, V * .7);
    for (var tr = 0; tr < 8; tr++) { var ru = (rnd() * 2 - 1) * U * .3, rv = (rnd() * 2 - 1) * V * .3, rr = [ru - rw / 2, ru + rw / 2, rv - rl / 2, rv + rl / 2]; if (part && ((part.longU && Math.abs(ru - part.pc) < rw / 2 + .5) || (!part.longU && Math.abs(rv - part.pc) < rl / 2 + .5))) continue; if (rr[0] >= -U && rr[1] <= U && rr[2] >= -V && rr[3] <= V) { K.b(rw, .018, rl, [0x7a2e2a, 0x2e4a6a, 0x6a5a2a][(rnd() * 3) | 0], ru, .091, rv, 0, 0, 0, 'r'); break; } }
    // ---- luz de ventana (parches en el piso) y farol
    var ws = o.ws || 3.2, ww = o.ww || 1, faces = o.faces || 'nsew';
    for (var fi = 0; fi < faces.length; fi++) {
      var face = faces[fi], ns = face === 'n' || face === 's', Lf = ns ? w : d, n = Math.max(1, Math.floor((Lf - 1) / ws));
      for (var q = 0; q < n; q++) {
        var al = -Lf / 2 + (q + .5) * Lf / n, bl = doors.some(function (dq) { return dq[0] === face && Math.abs(dq[1] - al) < dq[2] / 2 + ww / 2 + .3; });
        if (bl) continue;
        var lw = ww + .1, ln = 1.5, sg = (face === 's' || face === 'e') ? 1 : -1;
        if (ns) { var vv = sg * (V - ln / 2); if (Math.abs(al) + lw / 2 <= U) K.b(lw, .024, ln, o.lit > .3 ? 0xe6d29a : 0xc4d0d8, al, .092, vv, 0, 0, 0, 'r'); }
        else { var uu = sg * (U - ln / 2); if (Math.abs(al) + lw / 2 <= V) K.b(ln, .024, lw, o.lit > .3 ? 0xe6d29a : 0xc4d0d8, uu, .092, al, 0, 0, 0, 'r'); }
      }
    }
    K.b(.04, .6, .04, 0x2a2a2a, 0, Hc - .42, 0, 0, 0, 0, 'r'); K.b(.22, .24, .22, 0xffe2a0, 0, Hc - .8, 0, 0, 0, 0, 'r');
    return out;
  }
  G.VarnCasa = { version: 1, interior: interior };
})(typeof window !== 'undefined' ? window : globalThis);
