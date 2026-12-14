/* =============================================================================
   recursos/varnholt/escalera_muro.js · ESCALERA DE PIEDRA A UN ADARVE  (Falkenbrück · nivel 18)
   Global: VarnEscalera.construir(ctx, o) -> { id, muro, pie:[x,z], cima:[x,y,z], n, alto, ... }

   Escalera maciza de peldaños de piedra pegada a la cara interior de una muralla, con descansillo
   al final y barandilla baja (cantería) del lado abierto. Toda la geometría es
   caja alineada a ejes (se fusiona en el PB del nivel) y TODA tiene colisión igual a lo visible:
   un obstáculo macizo por peldaño (y0 = 0, h = cota - .45, como el resto del motor: el pie
   queda a `cota` sobre la caja), así que el jugador y los NPC que llaman resolve(p,r,p.y) la suben
   con floorAt()/resolve() normales (subida por peldaño <= .45 m; el motor admite hasta 1.05).

   ctx (adaptador del nivel; ver README.md):
     ctx.box(w,h,d,col,x,y,z,mat)      caja visual alineada a ejes (coords locales del mapa)
     ctx.ob(x,z,hw,hd,h,y0,step)       obstáculo de colisión (misma convención que obstB)
     ctx.D                             nivel de detalle 0..2
     ctx.shade(c,k)                    oscurece un color

   o: { id, muro:'nombre', pie:[x,z] (borde inferior, centro del ancho),
        dir:[dx,dz] (eje de subida, ±1/0), lado:[mx,mz] (eje desde la escalera hacia el muro),
        alto (cota del adarve), ancho=1.6, subida=.42, huella=.5, desc=1.4 (descansillo),
        col, lane:[x,z] (punto del carril del adarve a la altura del descansillo; opcional) }
   Devuelve ademas: acceso:{u0,u1,eje} = tramo (a lo largo de `dir`) donde el muro debe dejar libre su
   guardacanto interior; y los datos para el contrato VARN18.
   ============================================================================= */
(function (G) {
  'use strict';
  function construir(ctx, o) {
    var dx = o.dir[0], dz = o.dir[1], mx = o.lado[0], mz = o.lado[1];
    var an = o.ancho || 1.6, hu = o.huella || .5, alto = o.alto;
    var n = o.n || Math.ceil(alto / (o.subida || .42)), r = alto / n, desc = o.desc === undefined ? 1.4 : o.desc;
    var col = o.col || 0x8f8a7e, colT = ctx.shade(col, 1.08), colK = ctx.shade(col, .86);
    var ax = Math.abs(dx) > .5;                       // sube a lo largo de x
    var px = o.pie[0], pz = o.pie[1];
    var D = ctx.D, i;
    // caja a lo largo de la subida: [largo, alto, ancho] segun eje
    var BX = function (L, h, W, c, cx, y, cz) { if (ax) ctx.box(L, h, W, c, cx, y, cz, 'c'); else ctx.box(W, h, L, c, cx, y, cz, 'c'); };
    var OB = function (cx, cz, L, W, h, y0, st) { return ax ? ctx.ob(cx, cz, L / 2, W / 2, h, y0, st) : ctx.ob(cx, cz, W / 2, L / 2, h, y0, st); };
    var ccx = function (t) { return px + dx * t; }, ccz = function (t) { return pz + dz * t; };
    var obs = [];
    // peldaños macizos (cuerpo de piedra desde el suelo) + huella superior algo mas clara
    for (i = 0; i < n; i++) {
      var w = (i + 1) * r, t = (i + .5) * hu, cx = ccx(t), cz = ccz(t);
      BX(hu + .02, w - .06, an, col, cx, (w - .06) / 2, cz);
      if (D > 0) BX(hu + .06, .06, an + .04, colT, cx, w - .03 + .0, cz);          // nariz del peldaño (sobresale .02: sin caras coplanares)
      obs.push(OB(cx, cz, hu + .02, an, w - .45, w - .8, true));   // convención del motor (peldaño volado): se sube sin trabarse
    }
    // macizo bajo los peldaños altos: bloquea al que camina por el suelo (la caja visual es maciza)
    if (n > 5) { var tb0 = 4 * hu, tb1 = n * hu, tbm = (tb0 + tb1) / 2; obs.push(OB(ccx(tbm), ccz(tbm), tb1 - tb0, an, 1.0, 0)); }
    // descansillo a la cota del adarve
    var tl = n * hu + desc / 2, lx = ccx(tl), lz = ccz(tl);
    BX(desc, alto - .06, an, col, lx, (alto - .06) / 2, lz);
    BX(desc + .04, .06, an + .04, colT, lx, alto - .03, lz);
    obs.push(OB(lx, lz, desc, an, alto - .45, 0));
    // barandilla de cantería del lado abierto (de a 2 peldaños, escalonada; la colision cubre lo mismo)
    var ox = -mx * (an / 2 - .12), oz = -mz * (an / 2 - .12);      // la barandilla sobresale 3 cm de la cara del macizo (sin caras coplanares)
    for (i = 0; i < n; i += 2) {
      var j = Math.min(n - 1, i + 1), wa = (i + 1) * r, wb = (j + 1) * r, tt = ((i + .5) * hu + (j + .5) * hu) / 2, L = (j - i + 1) * hu + .02;
      var cx2 = ccx(tt) + ox, cz2 = ccz(tt) + oz;
      BX(L, wb - wa + .62, .3, colK, cx2, wa - .06 + (wb - wa + .62) / 2 + .0, cz2);
      obs.push(OB(cx2, cz2, L, .3, wb + .5, wa - .45));
    }
    var cx3 = lx + ox, cz3 = lz + oz;
    BX(desc + .04, .62, .3, colK, cx3, alto + .25, cz3);
    obs.push(OB(cx3, cz3, desc + .04, .3, alto + .55, alto - .45));
    // tramo (a lo largo de la subida) donde el muro deja libre su guardacanto: últimos 2 peldaños + descansillo
    var ta = n * hu - 2 * hu, tb = tl + desc / 2;
    var ua = ax ? ccx(ta) : ccz(ta), ub = ax ? ccx(tb) : ccz(tb), u0 = Math.min(ua, ub), u1 = Math.max(ua, ub);
    var cima = o.lane ? [o.lane[0], alto, o.lane[1]] : [lx, alto, lz];
    return {
      id: o.id, muro: o.muro, n: n, alto: alto, ancho: an,
      pie: [px - dx * .6, pz - dz * .6],                 // 0,6 m antes del primer peldaño
      cima: cima, base: [px, pz], desc: [lx, lz], dir: [dx, dz], lado: [mx, mz],
      acceso: { eje: ax ? 'x' : 'z', u0: u0 - .2, u1: u1 + .2 },
      obs: obs
    };
  }
  G.VarnEscalera = { version: 1, construir: construir };
})(typeof window !== 'undefined' ? window : globalThis);
