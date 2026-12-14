/* =============================================================================
   recursos/varnholt/muralla_con_adarve.js · MURALLA CON ADARVE (camino de ronda) Y ALMENAS  (Falkenbrück · nivel 18)
   Global: VarnMuralla.construir(ctx, o) -> { segmentos:[{a,b}], parapetos:[{x,y,z,f,lado}], ... }

   Un tramo recto (alineado a un eje) de muralla de piedra:
     · cuerpo macizo (colisión h-.45 => el pie queda a la cota `h` del adarve, convención de floorAt)
     · huecos pasantes (puertas) con dintel: el adarve cruza por encima; bajo el dintel se pasa (y0 = alt)
     · adarve de 2,3 m de ancho útil, parapeto exterior bajo (.7) y almenas (1.0 más, paso 3 m, hueco 1.4 m para
       disparar), guardacanto interior bajo (.35) con huecos donde llegan las escaleras
     · cornisa, contrafuertes exteriores y aspilleras pintadas (solo visuales, salvedades <= .15 m)
   Colisión = visual: cuerpo, dintel, parapeto, cada almena, guardacanto y cada contrafuerte tienen obstáculo propio.
   Se llama una vez por tramo ENTRE torres (la torre cierra los extremos; ver torre.js).

   ctx: ver escalera_muro.js (box/ob/D/shade) más ctx.SN (color de nieve) y ctx.rnd() opcional.
   o: { id, a:[x,z], b:[x,z] (alineado a un eje), interior:[nx,nz] (hacia dónde está la ciudad), h (cota del adarve),
        t=3.2, col, huecos:[{c,w,alt}] (c = coordenada a lo largo del eje, absoluta), accesos:[[u0,u1],..],
        almenas:true, contrafuertes:true, nombre }
   Contrato devuelto: segmentos (eje del carril, y = h), parapetos ext (tras los huecos entre almenas, cada 2) e int.
   ============================================================================= */
(function (G) {
  'use strict';
  var PAR = .6, KER = .3, PITCH = 3.0, MW = 1.6;
  function construir(ctx, o) {
    var a = o.a, b = o.b, H = o.h, t = o.t || 3.2, col = o.col || 0x9a9488, D = ctx.D, SN = ctx.SN;
    var ax = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
    var c = ax ? a[1] : a[0];
    var s = ax ? (o.interior[1] >= 0 ? 1 : -1) : (o.interior[0] >= 0 ? 1 : -1);
    var u0 = ax ? Math.min(a[0], b[0]) : Math.min(a[1], b[1]), u1 = ax ? Math.max(a[0], b[0]) : Math.max(a[1], b[1]);
    var W = function (u, v) { return ax ? [u, c + s * v] : [c + s * v, u]; };
    var B = function (len, h, th, cc, u, y, v, m) { var p = W(u, v); if (ax) ctx.box(len, h, th, cc, p[0], y, p[1], m || 'c'); else ctx.box(th, h, len, cc, p[0], y, p[1], m || 'c'); };
    var O = function (u, v, hu, hv, h, y0) { var p = W(u, v); return ax ? ctx.ob(p[0], p[1], hu, hv, h, y0) : ctx.ob(p[0], p[1], hv, hu, h, y0); };
    var colK = ctx.shade(col, .86), colC = ctx.shade(col, .92), colL = ctx.shade(col, 1.06);
    var huecos = (o.huecos || []).slice().sort(function (p, q) { return p.c - q.c; });
    var i, k, out = { segmentos: [], parapetos: [], huecos: [], obs: 0 };
    var cuenta = function (r) { out.obs++; return r; };
    // ---- cuerpo y dinteles
    var sx = u0;
    var cuerpo = function (e0, e1) {
      var len = e1 - e0; if (len < .05) return;
      var m = (e0 + e1) / 2;
      B(len, H, t, col, m, H / 2, 0); cuenta(O(m, 0, len / 2, t / 2, H - .45, 0));
      // contrafuertes exteriores (cada ~24 m, lejos de los extremos)
      if (o.contrafuertes !== false && len > 12) {
        var nb = Math.floor((len - 6) / 24) + 1, st = len / nb;
        for (var q = 0; q < nb; q++) {
          var ub = e0 + st * (q + .5);
          B(1.4, H - .54, .7, colL, ub, (H - .54) / 2, -(t / 2 + .35)); cuenta(O(ub, -(t / 2 + .35), .7, .35, H - .54 - .45, 0));
          if (D > 0) B(1.5, .1, .8, SN, ub, H - .49, -(t / 2 + .4));
        }
      }
      // aspilleras pintadas (cara exterior), cada ~6 m
      if (D > 0 && len > 8) { var na = Math.floor(len / 6); for (var q2 = 0; q2 < na; q2++) { var ua = e0 + len * (q2 + .5) / na; B(.16, .8, .06, 0x15151a, ua + 1.7, H - 2.4, -(t / 2 + .015)); } }
    };
    for (i = 0; i < huecos.length; i++) {
      var hu = huecos[i], h0 = hu.c - hu.w / 2, h1 = hu.c + hu.w / 2, alt = hu.alt || H - 1.8;
      cuerpo(sx, h0);
      B(hu.w, H - alt, t, col, hu.c, (alt + H) / 2, 0); cuenta(O(hu.c, 0, hu.w / 2, t / 2, H - .45, alt));
      // moldura bajo el dintel (cara exterior e interior), sobresale .08: sin caras coplanares
      if (D > 0) for (var sd of [-1, 1]) B(hu.w, .3, .16, colC, hu.c, alt - .15, sd * (t / 2 + .04));
      out.huecos.push({ c: hu.c, w: hu.w, alt: alt }); sx = h1;
    }
    cuerpo(sx, u1);
    // ---- cornisa (ambos lados), solo visual y dentro de la tolerancia
    if (D > 0) B(u1 - u0, .28, t + .24, colC, (u0 + u1) / 2, H - .4, 0);
    // ---- coronamiento: carril, parapeto exterior, almenas, guardacanto interior
    var len = u1 - u0, mid = (u0 + u1) / 2, vL = (PAR - KER) / 2, vE = -(t / 2 - PAR / 2), vI = t / 2 - KER / 2;
    if (D > 0) B(len - .1, .06, t - PAR - KER, SN, mid, H + .03, vL);                          // nieve ligera sobre el adarve (6 cm: el pie queda en la piedra)
    B(len, .7, PAR, col, mid, H + .35, vE); cuenta(O(mid, vE, len / 2, PAR / 2, H + .7, H - .4));
    var nM = Math.max(1, Math.floor(len / PITCH)), pit = len / nM, gaps = [];
    if (o.almenas !== false) for (k = 0; k < nM; k++) {
      var um = u0 + pit * (k + .5);
      B(MW, 1.0, PAR, col, um, H + 1.2, vE); cuenta(O(um, vE, MW / 2, PAR / 2, H + 1.7, H + .7));
      if (D > 0) B(MW + .06, .06, PAR + .06, SN, um, H + 1.73, vE);
      if (k < nM - 1) gaps.push(um + pit / 2);
    }
    // kerb interior con huecos para las escaleras
    var acc = (o.accesos || []).slice().sort(function (p, q) { return p[0] - q[0]; }), ks = u0;
    var kerb = function (e0, e1) { var l = e1 - e0; if (l < .1) return; var m = (e0 + e1) / 2; B(l, .35, KER, colK, m, H + .175, vI); cuenta(O(m, vI, l / 2, KER / 2, H + .35, H - .45)); };
    for (i = 0; i < acc.length; i++) { kerb(ks, Math.max(ks, acc[i][0])); ks = Math.max(ks, acc[i][1]); }
    kerb(ks, u1);
    // ---- contrato
    var p0 = W(u0, vL), p1 = W(u1, vL);
    out.segmentos.push({ a: [p0[0], H, p0[1]], b: [p1[0], H, p1[1]] });
    var nx = s * (ax ? 0 : 1), nz = s * (ax ? 1 : 0), fE = Math.atan2(-nx, -nz), fI = Math.atan2(nx, nz);
    for (k = 0; k < gaps.length; k += 2) { if (gaps[k] < u0 + 1.5 || gaps[k] > u1 - 1.5) continue; var q = W(gaps[k], -(t / 2 - PAR - .5)); out.parapetos.push({ x: q[0], y: H, z: q[1], f: fE, lado: 'ext' }); }
    for (k = 1; k < gaps.length; k += 4) { if (gaps[k] < u0 + 1.5 || gaps[k] > u1 - 1.5) continue; var q3 = W(gaps[k], t / 2 - KER - .5); out.parapetos.push({ x: q3[0], y: H, z: q3[1], f: fI, lado: 'int' }); }
    out.u0 = u0; out.u1 = u1; out.carril = vL; out.eje = ax ? 'x' : 'z'; out.fExt = fE;
    out.W = W;
    return out;
  }
  G.VarnMuralla = { version: 1, construir: construir, ANCHO_UTIL: 2.3, PARAPETO: PAR, KERB: KER };
})(typeof window !== 'undefined' ? window : globalThis);
