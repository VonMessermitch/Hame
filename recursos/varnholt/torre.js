/* =============================================================================
   recursos/varnholt/torre.js · TORRE DE MURALLA CON CUERPO DE GUARDIA TRANSITABLE  (Falkenbrück · nivel 18)
   Global: VarnTorre.construir(ctx, o) -> { id, puertas, adarve:[{a,b}], parapetos:[{x,y,z,f,lado}], ... }

   Torre cuadrada de lado `s`: base maciza hasta la cota del adarve (colisión h-.45, el pie queda en `hA`),
   sobre ella un cuerpo de guardia hueco (muros de .6 m, puertas al adarve por los lados que reciben muralla,
   aspilleras REALES en los lados sin puerta a la altura del tirador: .0-1.15 y 1.95-fin macizos), techo plano con
   pretil, mobiliario mínimo (cajón, banco, farol) sin tapar los recorridos puerta-puerta.
   Colisión = visual: cada pieza de muro, el techo y el pretil tienen obstáculo propio.
   ctx: ver escalera_muro.js. o: { id, x, z, s, h (cota del techo), hA (cota del adarve), col,
        puertas:[{lado:'n'|'s'|'e'|'w', off, ancho=2}]  // off = desplazamiento sobre la cara respecto al centro
   Lados: n = -z, s = +z, e = +x, w = -x.  f (ángulo de cara) = atan2(dx,dz) del vector hacia afuera.
   ============================================================================= */
(function (G) {
  'use strict';
  var TW = .6, DH = 2.4, SY0 = 1.15, SY1 = 1.95;
  var DIR = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
  function construir(ctx, o) {
    var x = o.x, z = o.z, s = o.s, h = o.h, hA = o.hA, col = o.col || 0x9a9488, D = ctx.D, SN = ctx.SN;
    var colC = ctx.shade(col, .88), colR = ctx.shade(col, .8), top = h - .5, hr = top - hA;
    var out = { id: o.id, puertas: [], adarve: [], parapetos: [], obs: [], x: x, z: z, s: s, hA: hA, h: h };
    var door = {}; (o.puertas || []).forEach(function (p) { door[p.lado] = { off: p.off || 0, ancho: p.ancho || 2 }; });
    // ---- base maciza y cornisas
    ctx.box(s, hA, s, col, x, hA / 2, z, 'c'); out.obs.push(ctx.ob(x, z, s / 2, s / 2, hA - .45, 0));
    if (D > 0) { ctx.box(s + .3, .28, s + .3, colC, x, hA - .4, z, 'c'); ctx.box(s + .24, .5, s + .24, colC, x, 1.2, z, 'c'); }
    // ---- cuerpo de guardia: piezas de muro por lado
    var piece = function (lado, u0, u1, y0, y1) {          // u0..u1 sobre la cara (relativo al centro), y0..y1 sobre hA
      if (u1 - u0 < .04 || y1 - y0 < .04) return;
      var d = DIR[lado], c = (u0 + u1) / 2, L = u1 - u0, hh = y1 - y0, cy = hA + y0 + hh / 2;
      var f = s / 2 - TW / 2;
      var px = d[0] ? x + d[0] * f : x + c, pz = d[0] ? z + c : z + d[1] * f;
      if (d[0]) { ctx.box(TW, hh, L, col, px, cy, pz, 'c'); out.obs.push(ctx.ob(px, pz, TW / 2, L / 2, hA + y1, hA + y0 - (y0 <= 0 ? .45 : 0))); }
      else { ctx.box(L, hh, TW, col, px, cy, pz, 'c'); out.obs.push(ctx.ob(px, pz, L / 2, TW / 2, hA + y1, hA + y0 - (y0 <= 0 ? .45 : 0))); }
    };
    var inner = s - 2 * TW;
    ['n', 's', 'e', 'w'].forEach(function (lado) {
      var ns = lado === 'n' || lado === 's', L = ns ? s : inner, a0 = -L / 2, a1 = L / 2, dd = door[lado];
      if (dd) {                                             // vano al adarve + dintel
        var d0 = dd.off - dd.ancho / 2, d1 = dd.off + dd.ancho / 2;
        piece(lado, a0, d0, 0, hr); piece(lado, d1, a1, 0, hr); piece(lado, d0, d1, DH, hr);
        var dir = DIR[lado]; out.puertas.push({ lado: lado, x: x + dir[0] * s / 2, z: z + dir[1] * s / 2, off: dd.off });
      } else {                                              // aspillera real al centro
        var sw = .5; piece(lado, a0, -sw / 2, 0, hr); piece(lado, sw / 2, a1, 0, hr); piece(lado, -sw / 2, sw / 2, 0, SY0); piece(lado, -sw / 2, sw / 2, SY1, hr);
        var dr = DIR[lado], q = TW + .6;
        out.parapetos.push({ x: x + dr[0] * (s / 2 - q), y: hA, z: z + dr[1] * (s / 2 - q), f: Math.atan2(dr[0], dr[1]), lado: 'ext' });
        if (D > 0) { // marco de la aspillera (sobresale .04)
          var bx = x + dr[0] * (s / 2 + .02), bz = z + dr[1] * (s / 2 + .02);
          if (dr[0]) { ctx.box(.06, SY1 - SY0 + .3, .7, colC, bx, hA + (SY0 + SY1) / 2, bz, 'c'); } else { ctx.box(.7, SY1 - SY0 + .3, .06, colC, bx, hA + (SY0 + SY1) / 2, bz, 'c'); }
        }
      }
    });
    // ---- techo plano + pretil con nieve
    ctx.box(s + .3, .5, s + .3, colR, x, top + .25, z, 'c'); out.obs.push(ctx.ob(x, z, s / 2 + .15, s / 2 + .15, top + .5 - .0, top - .1));
    for (var sd = -1; sd <= 1; sd += 2) {
      ctx.box(s + .3, 1.0, .3, col, x, top + .5 + .5, z + sd * (s / 2 + 0), 'c'); out.obs.push(ctx.ob(x, z + sd * (s / 2), (s + .3) / 2, .15, top + 1.5, top + .5));
      ctx.box(.3, 1.0, s - .3, col, x + sd * (s / 2), top + 1.0, z, 'c'); out.obs.push(ctx.ob(x + sd * (s / 2), z, .15, (s - .3) / 2, top + 1.5, top + .5));
    }
    if (D > 0) ctx.box(s - .1, .06, s - .1, SN, x, top + .53, z);
    // ---- recorridos puerta-puerta (carril del adarve) y mobiliario que no los tapa
    var pts = out.puertas.map(function (p) { return [p.lado === 'e' || p.lado === 'w' ? p.x : p.x + p.off, p.lado === 'e' || p.lado === 'w' ? p.z + p.off : p.z]; });
    var c0 = [x, z];
    pts.forEach(function (p) { out.adarve.push({ a: [p[0], hA, p[1]], b: [c0[0], hA, c0[1]] }); });
    var ci = inner / 2 - .55, best = null, bd = -1, segs = pts.map(function (p) { return [p, c0]; });
    var dseg = function (px, pz, A, B) { var vx = B[0] - A[0], vz = B[1] - A[1], l2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((px - A[0]) * vx + (pz - A[1]) * vz) / l2)); return Math.hypot(px - A[0] - vx * t, pz - A[1] - vz * t); };
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (cq) {
      var cx = x + cq[0] * ci, cz = z + cq[1] * ci, m = 1e9;
      segs.forEach(function (sg) { m = Math.min(m, dseg(cx, cz, sg[0], sg[1])); });
      if (m > bd) { bd = m; best = [cx, cz, cq]; }
    });
    if (best && bd > 1.15 && inner >= 2.6) {
      var q = best[2];
      ctx.box(.9, .7, .7, 0x5a4632, best[0], hA + .35, best[1], 'r'); out.obs.push(ctx.ob(best[0], best[1], .45, .35, hA + .7 - .0, hA - .45));
      if (D > 0) ctx.box(.12, .2, .12, 0xffd890, best[0], hA + .8, best[1], 'r');
    }
    out.W = null;
    return out;
  }
  G.VarnTorre = { version: 1, construir: construir };
})(typeof window !== 'undefined' ? window : globalThis);
