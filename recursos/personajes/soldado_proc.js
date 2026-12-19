/* ============================================================================
   SOLDADO PROCEDURAL v2 · una sola malla con piel y proporciones realistas, generada por código.
   Proporciones tomadas de los 32 modelos FPSC medidos (hombro .81 H, cuello .86 H, cadera .50 H, rodilla .27 H).
   En lugar de cajas: tubos «loft» (anillos elípticos unidos) para torso, brazos, piernas y cabeza; tornos para
   cascos y gorras; cajas finas sólo para correaje, botones y bolsillos. Color por vértice con oclusión
   pintada (sin texturas: un material para todos). Se piela con FPSC.enlazar sobre las 13 articulaciones de
   mkSoldier, así los animadores del motor lo mueven igual que a los demás.

   Escala: la cadera debe quedar a .8 (la fijan los animadores), por eso la figura mide 1,60 en coordenadas
   del soldado y el Group se agranda ×1,2 -> 1,92 de alto en el mundo (lo mismo que antes).

   API window.SOLDPROC
     SOLDPROC.vestir(sold, o)      viste un mkSoldier. o: {coat, pants, skin, hair, leather, boots, puttee,
                                    hat:'stahl'|'adrian'|'brodie'|'cap'|'kepi'|'none', hatC, trim,
                                    officer, pack, bigote, seed}
     SOLDPROC.crear(o)             mkSoldier + vestir
     SOLDPROC.FAC                  paletas por facción: volskaya, veyrn, eisenmark, zhenghua, argentum
   ============================================================================ */
(function (g) {
  'use strict';
  var T = g.THREE; if (!T || g.SOLDPROC) return;
  var SP = g.SOLDPROC = { n: 0, cache: {}, ESC: 1.2 };
  var BI = { b: 0, ch: 1, hd: 2, aR: 3, eR: 4, mR: 5, aL: 6, eL: 7, mL: 8, l1: 9, k1: 10, l2: 11, k2: 12 };

  SP.FAC = {
    volskaya: { coat: 0x5e6236, pants: 0x585c34, hat: 'adrian', hatC: 0x464c2c, trim: 0xb02a22 },
    veyrn: { coat: 0x40464f, pants: 0x34383f, boots: 0x15130f, hat: 'stahl', hatC: 0x3b4148, trim: 0x2f5a9a },
    eisenmark: { coat: 0x4c5560, pants: 0x3a4048, boots: 0x15130f, hat: 'stahl', hatC: 0x3a4148, trim: 0xc9a23a },
    zhenghua: { coat: 0x7a7050, pants: 0x6c6448, puttee: 0x6c6448, hat: 'brodie', hatC: 0x6e6a48, trim: 0xb02020 },
    argentum: { coat: 0x2c3a5a, pants: 0x3a3a40, boots: 0x15130f, hat: 'kepi', hatC: 0x2c3a5a, trim: 0xd8b850 }
  };

  /* ---------------- constructor de malla ---------------- */
  function Malla() { this.p = []; this.c = []; this.si = []; this.sw = []; this.ix = []; }
  var _c = new T.Color();
  Malla.prototype.v = function (x, y, z, col, w) {
    this.p.push(x, y, z); _c.setHex(col);
    if (this.mott) { var hsh = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + this.seed) * 43758.5453; var f = 1 + ((hsh - Math.floor(hsh)) - .5) * this.mott; _c.multiplyScalar(f); }   // moteado de tela gastada
    this.c.push(_c.r, _c.g, _c.b);
    var a = w.slice(0, 4); while (a.length < 4) a.push([0, 0]);
    var t = 0; a.forEach(function (q) { t += q[1]; });
    a.forEach(function (q) { this.si.push(q[0]); this.sw.push(t ? q[1] / t : 0); }, this);
    return this.p.length / 3 - 1;
  };
  Malla.prototype.tri = function (a, b, c) { this.ix.push(a, b, c); };
  /* loft: anillos {p:[x,y,z], a:[eje], rx, rz, col, w, sh?(t)->[mx,mz]} ; n lados ; tapas opcionales */
  Malla.prototype.loft = function (R, n, tapa0, tapa1) {
    var base = [], self = this, uw = null;
    R.forEach(function (r) {
      var a = new T.Vector3().fromArray(r.a || [0, 1, 0]).normalize(), z = new T.Vector3(0, 0, 1);
      var u = Math.abs(a.z) > .9 ? new T.Vector3(1, 0, 0) : new T.Vector3().crossVectors(a, z).normalize();
      if (u.x < 0) u.negate();
      var w = new T.Vector3().crossVectors(u, a).normalize(); if (Math.abs(a.z) <= .9 && w.z < 0) w.negate();
      var row = []; if (!uw) uw = new T.Vector3().crossVectors(u, w);
      for (var i = 0; i < n; i++) {
        var t = i / n * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t), m = r.sh ? r.sh(t, ct, st) : [1, 1];
        var x = r.p[0] + u.x * r.rx * ct * m[0] + w.x * r.rz * st * m[1], y = r.p[1] + u.y * r.rx * ct * m[0] + w.y * r.rz * st * m[1], zz = r.p[2] + u.z * r.rx * ct * m[0] + w.z * r.rz * st * m[1];
        row.push(self.v(x, y, zz, typeof r.col === 'function' ? r.col(t, ct, st) : r.col, r.w));
      }
      base.push(row);
    });
    /* el sentido de las caras depende de hacia dónde avanzan los anillos respecto del marco: se corrige para que
       las normales siempre miren hacia afuera (los anillos de brazos y piernas van de arriba hacia abajo) */
    var p0 = R[0].p, p1 = R[R.length - 1].p, inv0 = uw.x * (p1[0] - p0[0]) + uw.y * (p1[1] - p0[1]) + uw.z * (p1[2] - p0[2]) > 1e-6;
    for (var k = 0; k < base.length - 1; k++) for (var i = 0; i < n; i++) {
      var a0 = base[k][i], a1 = base[k][(i + 1) % n], b0 = base[k + 1][i], b1 = base[k + 1][(i + 1) % n];
      if (inv0) { this.tri(a0, a1, b0); this.tri(a1, b1, b0); } else { this.tri(a0, b0, a1); this.tri(a1, b0, b1); }
    }
    var tapa = function (row, r, inv) {
      var c = self.v(r.p[0], r.p[1], r.p[2], typeof r.col === 'function' ? r.col(0, 1, 0) : r.col, r.w);
      for (var i = 0; i < n; i++) { if (inv) self.tri(c, row[(i + 1) % n], row[i]); else self.tri(c, row[i], row[(i + 1) % n]); }
    };
    if (tapa0) tapa(base[0], R[0], !inv0); if (tapa1) tapa(base[base.length - 1], R[R.length - 1], inv0);
    return this;
  };
  /* caja orientable (correaje, botones, bolsillos, mochila) */
  Malla.prototype.caja = function (cx, cy, cz, sx, sy, sz, col, w, rz, rx) {
    var e = new T.Euler(rx || 0, 0, rz || 0), q = new T.Quaternion().setFromEuler(e), v = new T.Vector3(), id = [];
    for (var i = 0; i < 8; i++) { v.set((i & 1 ? .5 : -.5) * sx, (i & 2 ? .5 : -.5) * sy, (i & 4 ? .5 : -.5) * sz).applyQuaternion(q); id.push(this.v(cx + v.x, cy + v.y, cz + v.z, col, w)); }
    var F = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
    F.forEach(function (f) { this.tri(id[f[0]], id[f[1]], id[f[2]]); this.tri(id[f[0]], id[f[2]], id[f[3]]); }, this);
    return this;
  };
  Malla.prototype.geo = function () {
    var G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); G.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    G.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); G.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4));
    G.setIndex(this.ix); G.computeVertexNormals();
    /* oclusión horneada: lo que mira hacia abajo se oscurece (axilas, bajo el casco, entrepierna) */
    var N = G.attributes.normal, C = G.attributes.color; for (var q = 0; q < N.count; q++) { var f = .8 + .2 * N.getY(q); C.setXYZ(q, C.getX(q) * f, C.getY(q) * f, C.getZ(q) * f); } G.boundingSphere = new T.Sphere(new T.Vector3(0, .85, 0), 1.45);
    return G;
  };

  var sombra = function (hex, k) { _c.setHex(hex); _c.multiplyScalar(k); return _c.getHex(); };
  var W = function (a, b, t) { return t <= 0 ? [[BI[a], 1]] : t >= 1 ? [[BI[b], 1]] : [[BI[a], 1 - t], [BI[b], t]]; };

  /* ---------------- marcas del esqueleto (coordenadas del soldado, H = 1,60) ---------------- */
  var H = 1.6, HIP = .8, NECK = 1.37, SHY = 1.30, SHX = .178, LUP = .27, LFO = .245, HIPX = .09, KNEE = .43, ANG = .06;
  function marcas() {
    var J = { neck: [0, NECK], top: 1.62, cab: 1.62 - NECK, headW: .16, headD: .2, headZ: .005 };
    [['R', -1], ['L', 1]].forEach(function (q) {
      var s = q[1], dx = Math.sin(ANG) * s, dy = -Math.cos(ANG);
      J['sh' + q[0]] = [SHX * s, SHY]; J['el' + q[0]] = [SHX * s + dx * LUP, SHY + dy * LUP]; J['ha' + q[0]] = [SHX * s + dx * (LUP + LFO), SHY + dy * (LUP + LFO)];
      J['hp' + q[0]] = [HIPX * s, HIP]; J['kn' + q[0]] = [HIPX * s, KNEE]; J['an' + q[0]] = [HIPX * s, .07];
    });
    return J;
  }

  /* ---------------- el cuerpo ----------------
     Referencia de silueta: «Russian soldier» de Chernov-Egor (CC-BY 4.0, sólo como referencia de proporciones
     y corte, no se usa su malla): guerrera larga hasta medio muslo, cinturón alto, pantalón de montar que se
     abre en el muslo y entra en botas altas, correaje en Y con dos cartucheras, bandolera cruzada con bolso
     a la cadera izquierda y macuto de lona a la espalda. Escala: 1 m de la referencia = .885 del soldado. */
  function construir(o) {
    var M = new Malla(), coat = o.coat, pants = o.pants || sombra(coat, .92), skin = o.skin || 0xc8a080, hair = o.hair == null ? 0x3a2a1c : o.hair;
    var lea = o.leather || 0x3e2a1a, boots = o.boots || 0x1a1612, trim = o.trim || 0xb02a22, put = o.puttee, lona = o.lona || sombra(coat, 1.18);
    M.mott = .09; M.seed = (o.seed || 1) * 7.13;
    var dk = function (h, y0, y1, y) { return sombra(h, .7 + .3 * Math.min(1, Math.max(0, (y - y0) / (y1 - y0)))); };
    var sucio = function (h, y) { return sombra(h, y < .5 ? .78 + y * .44 : 1); };          // barro abajo
    /* guerrera: del faldón (medio muslo) al cuello; pecho más lleno, espalda plana, cintura apenas marcada */
    var pecho = function (t, ct, st) { return [1, st > 0 ? 1.05 : .95]; };
    var tor = [[.765, .186, .128, 0], [.81, .178, .122, 0], [.88, .166, .114, .1], [.95, .16, .108, .35], [1.0, .161, .108, .6], [1.06, .17, .113, .9], [1.13, .184, .12, 1], [1.2, .19, .119, 1], [1.255, .19, .112, 1], [1.295, .18, .1, 1], [1.322, .145, .088, 1], [1.338, .09, .074, 1]];
    M.loft(tor.map(function (r) { return { p: [0, r[0], 0], rx: r[1], rz: r[2], sh: pecho, col: dk(coat, .76, 1.0, r[0]), w: W('b', 'ch', r[3]) }; }), 16, true, false);
    /* faldón abierto: tapa la ingle y acompaña a las piernas */
    M.loft([{ p: [0, .81, 0], rx: .18, rz: .124, sh: pecho, col: coat, w: W('b', 'b', 0) }, { p: [0, .75, .004], rx: .186, rz: .13, sh: pecho, col: sombra(coat, .74), w: [[BI.b, .6], [BI.l1, .2], [BI.l2, .2]] }], 16, false, false);
    /* tapeta con tres botones, cuello alto con vivo, hombreras */
    M.caja(0, 1.255, .113, .032, .12, .006, sombra(coat, .9), W('ch', 'ch', 0));
    for (var bt = 0; bt < 3; bt++) M.caja(0, 1.21 + bt * .036, .118, .012, .012, .007, 0x8a7a50, W('ch', 'ch', 0));
    M.loft([{ p: [0, 1.32, .006], rx: .068, rz: .068, col: coat, w: W('ch', 'ch', 0) }, { p: [0, 1.372, .008], rx: .061, rz: .062, col: coat, w: W('ch', 'hd', .3) }, { p: [0, 1.378, .008], rx: .061, rz: .062, col: trim, w: W('ch', 'hd', .3) }], 12, false, false);
    [-1, 1].forEach(function (s) {
      M.caja(s * .045, 1.35, .062, .026, .02, .006, trim, W('ch', 'ch', 0), s * .1);                       // parches del cuello
      M.caja(s * .135, 1.298, 0, .1, .01, .05, o.officer ? (o.trim || 0xd8b850) : sombra(coat, .78), W('ch', 'ch', 0), s * -.3);   // hombrera
    });
    /* cinturón alto con hebilla */
    M.loft([{ p: [0, .955, 0], rx: .164, rz: .111, sh: pecho, col: lea, w: W('b', 'ch', .4) }, { p: [0, .99, 0], rx: .164, rz: .111, sh: pecho, col: lea, w: W('b', 'ch', .6) }], 16, false, false);
    M.caja(0, .972, .119, .046, .036, .01, 0x9a8a5a, W('b', 'ch', .5));
    if (o.equipo !== false) {
      /* correaje en Y: dos tirantes adelante que se juntan atrás */
      [-1, 1].forEach(function (s) {
        M.caja(s * .07, 1.12, .122, .024, .3, .007, sombra(lona, .8), W('ch', 'ch', 0), s * -.16);
        M.caja(s * .05, 1.12, -.11, .024, .3, .007, sombra(lona, .8), W('ch', 'ch', 0), s * .2);
        /* cartucheras de lona con tapa y presilla */
        M.caja(s * .075, .955, .128, .085, .085, .045, lona, W('b', 'b', 0)).caja(s * .075, .99, .132, .088, .026, .05, sombra(lona, .82), W('b', 'ch', .4)).caja(s * .075, .975, .156, .012, .03, .004, lea, W('b', 'b', 0));
      });
      /* bandolera: hombro derecho -> cadera izquierda, bolso con tapa */
      M.caja(.01, 1.1, .123, .026, .52, .007, sombra(lona, .78), W('ch', 'ch', 0), -.66);
      M.caja(.01, 1.1, -.111, .026, .52, .007, sombra(lona, .78), W('ch', 'ch', 0), .66);
      M.caja(.175, .86, .03, .07, .17, .17, lona, W('b', 'b', 0)).caja(.178, .925, .03, .074, .05, .174, sombra(lona, .84), W('b', 'b', 0));
    }
    if (o.pack !== false && !o.officer) {
      /* macuto de lona: saco con cuello atado y dos correas */
      var sac = [[1.0, .1, .045], [1.05, .14, .068], [1.13, .148, .074], [1.19, .13, .066], [1.235, .1, .05], [1.255, .05, .03], [1.268, .035, .024]];
      M.loft(sac.map(function (r, i) { return { p: [0, r[0], -.158 - (i > 4 ? .008 : 0)], rx: r[1], rz: r[2], col: i > 4 ? sombra(lona, .8) : (i % 2 ? lona : sombra(lona, .94)), w: W('ch', 'ch', 0) }; }), 12, true, true);
      [-1, 1].forEach(function (s) { M.caja(s * .085, 1.16, -.105, .022, .26, .006, sombra(lona, .75), W('ch', 'ch', 0), s * -.1); });
    }
    if (o.officer) { M.caja(-.1, 1.12, .125, .022, .4, .006, 0x2a1a0e, W('ch', 'ch', 0), -.5); M.caja(.16, .9, .06, .05, .13, .1, 0x2a1a0e, W('b', 'b', 0)); }
    /* cuello (piel) */
    M.loft([{ p: [0, 1.33, .008], rx: .048, rz: .05, col: sombra(skin, .8), w: W('ch', 'ch', 0) }, { p: [0, 1.40, .012], rx: .047, rz: .05, col: skin, w: W('ch', 'hd', .7) }], 10, false, false);
    cabeza(M, o, skin, hair);
    gorro(M, o, o.hat || 'none', o.hatC || sombra(coat, .9), trim);
    /* brazos: manga amplia, puño con botón, mano con pulgar */
    [['R', -1], ['L', 1]].forEach(function (q) {
      var k = q[0], s = q[1], a = 'a' + k, e = 'e' + k, m = 'm' + k, d = [Math.sin(ANG) * s, -Math.cos(ANG), 0];
      var P = function (t, dz) { return [SHX * s + d[0] * t, SHY + d[1] * t, dz || 0]; };
      var A = [[-.052, .018, .03, W('ch', a, .4)], [-.038, .044, .05, W('ch', a, .5)], [-.012, .058, .06, W('ch', a, .75)], [.04, .06, .06, W(a, a, 0)], [.13, .055, .056, W(a, a, 0)], [.22, .051, .053, W(a, e, .15)], [.27, .049, .051, W(a, e, .5)], [.315, .05, .052, W(e, e, 0)], [.41, .045, .046, W(e, e, 0)], [.46, .043, .045, W(e, m, .1)]];
      M.loft(A.map(function (r) { return { p: P(r[0]), a: d, rx: r[1], rz: r[2], col: dk(coat, -.05, .12, r[0]), w: r[3] }; }), 10, true, false);
      M.loft([{ p: P(.445), a: d, rx: .047, rz: .048, col: sombra(coat, .86), w: W(e, e, 0) }, { p: P(.485), a: d, rx: .046, rz: .047, col: sombra(coat, .8), w: W(e, m, .1) }], 10, false, false);
      M.caja(SHX * s + d[0] * .47 + s * .044, SHY + d[1] * .47, 0, .006, .01, .01, 0x8a7a50, W(e, e, 0));
      var hand = [[.475, .03, .024, W(e, m, .4)], [.5, .034, .026, W(e, m, .7)], [.54, .04, .023, W(m, m, 0)], [.585, .038, .02, W(m, m, 0)], [.615, .03, .016, W(m, m, 0)], [.632, .014, .011, W(m, m, 0)]];
      M.loft(hand.map(function (r) { return { p: P(r[0], .006), a: d, rx: r[1], rz: r[2], col: o.glove || skin, w: r[3] }; }), 8, false, true);
      M.loft([{ p: [SHX * s + d[0] * .51 - s * .01, SHY + d[1] * .51, .028], a: [0, -.6, .8], rx: .011, rz: .011, col: o.glove || skin, w: W(m, m, 0) }, { p: [SHX * s + d[0] * .55 - s * .012, SHY + d[1] * .55, .05], a: [0, -.6, .8], rx: .009, rz: .009, col: o.glove || skin, w: W(m, m, 0) }], 6, false, true);
    });
    /* piernas: pantalón de montar (se abre en el muslo), rodilla, bota alta o polainas; pie con puntera */
    [['1', -1], ['2', 1]].forEach(function (q) {
      var l = 'l' + q[0], k = 'k' + q[0], s = q[1], x = HIPX * s, cano = !put;
      var abre = function (t, ct, st) { return [ct * s > 0 ? 1.12 : 1, 1]; };                  // el ensanche va hacia afuera
      var L = [[.86, .092, .096, W('b', l, .45), 0], [.78, .1, .098, W(l, l, 0), 1], [.69, .102, .094, W(l, l, 0), 1], [.6, .085, .082, W(l, l, 0), 1], [.51, .066, .07, W(l, k, .1), 0], [.445, .058, .064, W(l, k, .5), 0], [.4, .057, .063, W(k, k, 0), 0], [.34, .054, .06, W(k, k, 0), 0]];
      M.loft(L.map(function (r) { return { p: [x, r[0], r[0] < .45 ? .006 : 0], rx: r[1], rz: r[2], sh: r[4] ? abre : null, col: sucio(dk(pants, .72, .88, r[0]), r[0]), w: r[3] }; }), 10, false, false);
      var cana = cano ? [[.355, .066, .072, 1.3], [.33, .064, .07, 1], [.25, .058, .064, 1], [.18, .052, .058, .9], [.135, .05, .057, 1.1], [.1, .046, .055, .9], [.075, .044, .054, 1], [.045, .043, .053, .85]] : [[.345, .059, .065, 1], [.29, .055, .061, .82], [.23, .05, .056, 1], [.17, .046, .052, .82], [.12, .043, .05, 1], [.08, .042, .05, .82]];
      M.loft(cana.map(function (r) { return { p: [x, r[0], .008], rx: r[1], rz: r[2], col: sombra(cano ? boots : put, r[3] * (r[0] < .2 ? .92 : 1)), w: W(k, k, 0) }; }), 10, true, false);
      var Pz = [[-.055, .038, .05], [.0, .047, .058], [.06, .048, .05], [.12, .044, .036], [.165, .036, .025], [.19, .02, .016]];
      M.loft(Pz.map(function (r) { return { p: [x, .05 + (r[0] > .1 ? -(r[0] - .1) * .12 : 0), r[0]], a: [0, 0, 1], rx: r[1], rz: r[2], col: boots, w: W(k, k, 0) }; }), 8, true, true);
      M.caja(x, .008, .065, .104, .016, .28, 0x0e0a08, W(k, k, 0));
      M.caja(x, .012, -.04, .08, .024, .07, 0x0e0a08, W(k, k, 0));                         // taco
    });
    return M.geo();
  }

  function cabeza(M, o, skin, hair) {
    /* anillos de mentón a coronilla; la cara (adelante) más plana, mandíbula marcada */
    var cara = function (t, ct, st) { return [1, st > 0 ? .92 : 1.02]; };
    var R = [[1.395, .043, .048, .03], [1.415, .064, .078, .014], [1.44, .072, .088, .006], [1.475, .078, .096, .002], [1.51, .08, .1, 0], [1.54, .081, .101, -.002], [1.565, .078, .097, -.004], [1.59, .066, .084, -.006], [1.61, .038, .05, -.006], [1.617, .008, .01, -.006]];
    var pelo = function (y) { return function (t, ct, st) { if (y < 1.53) return (y > 1.47 && st < -.2) ? hair : skin; if (st > .55 && y < 1.565) return skin; return hair; }; };
    M.loft(R.map(function (r) { return { p: [0, r[0], r[3]], rx: r[1], rz: r[2], sh: cara, col: pelo(r[0]), w: W('hd', 'hd', 0) }; }), 14, true, true);
    var hw = W('hd', 'hd', 0), zf = .088;
    /* nariz, ojos, cejas, boca, orejas, bigote */
    var a = M.v(-.012, 1.505, zf + .002, skin, hw), b = M.v(.012, 1.505, zf + .002, skin, hw), c = M.v(0, 1.468, zf + .026, sombra(skin, .95), hw), d = M.v(-.015, 1.462, zf + .006, sombra(skin, .85), hw), e = M.v(.015, 1.462, zf + .006, sombra(skin, .85), hw);
    M.tri(a, c, b); M.tri(a, d, c); M.tri(b, c, e); M.tri(d, e, c);
    [-1, 1].forEach(function (s) {
      M.caja(s * .031, 1.508, zf + .003, .022, .009, .004, 0x1a1410, hw);                 // ojo
      M.caja(s * .032, 1.524, zf + .006, .028, .007, .006, hair, hw, s * .12);            // ceja
      M.caja(s * .079, 1.495, -.004, .014, .04, .028, sombra(skin, .9), hw);              // oreja
    });
    M.caja(0, 1.438, zf - .002, .03, .005, .004, sombra(skin, .68), hw);                   // boca
    if (o.bigote) M.caja(0, 1.452, zf + .006, .05, .011, .008, hair, hw);
  }

  function gorro(M, o, kind, col, trim) {
    var hw = W('hd', 'hd', 0), z0 = -.004, n = 16;
    var torno = function (P, cz) { M.loft(P.map(function (r) { return { p: [0, r[1], z0], rx: r[0], rz: r[0] * (r[2] || 1.12), col: r[3] || col, w: hw }; }), n, true, true); };
    if (kind === 'ssh') {        /* casco de cuenco con ala apenas abierta (como el de la referencia) */
      torno([[.112, 1.5, 1.1, sombra(col, .78)], [.106, 1.51, 1.1], [.1, 1.525, 1.12], [.1, 1.56, 1.13], [.094, 1.59, 1.12], [.078, 1.613, 1.1], [.05, 1.63, 1.06], [.016, 1.638, 1.02], [.003, 1.64, 1]]);
      M.caja(0, 1.575, .108, .022, .022, .005, trim, hw);
    } else if (kind === 'stahl') {
      torno([[.122, 1.47, 1.1, sombra(col, .75)], [.112, 1.49, 1.1], [.104, 1.515, 1.12], [.101, 1.545, 1.13], [.097, 1.575, 1.12], [.084, 1.6, 1.1], [.058, 1.622, 1.08], [.025, 1.633, 1.05], [.004, 1.636, 1]]);
      [-1, 1].forEach(function (s) { M.caja(s * .1, 1.555, -.01, .01, .016, .016, sombra(col, 1.2), hw); });   // tetones de ventilación
    } else if (kind === 'adrian') {
      torno([[.148, 1.535, 1.12, sombra(col, .8)], [.142, 1.545, 1.12], [.1, 1.55, 1.12], [.098, 1.575, 1.12], [.088, 1.6, 1.1], [.064, 1.622, 1.08], [.03, 1.634, 1.05], [.004, 1.637, 1]]);
      M.caja(0, 1.632, z0, .014, .03, .19, sombra(col, .9), hw);                          // cresta
      M.caja(0, 1.585, .11, .03, .03, .006, trim, hw);                                     // escarapela
    } else if (kind === 'brodie') {
      torno([[.158, 1.555, 1.06, sombra(col, .8)], [.155, 1.562, 1.06], [.092, 1.568, 1.1], [.088, 1.595, 1.1], [.074, 1.618, 1.08], [.04, 1.632, 1.05], [.004, 1.636, 1]]);
    } else if (kind === 'cap' || kind === 'kepi') {
      var kp = kind === 'kepi';
      torno(kp ? [[.085, 1.53, 1.15, trim], [.086, 1.56, 1.15], [.088, 1.62, 1.12], [.087, 1.63, 1.12], [.002, 1.632, 1]] : [[.086, 1.535, 1.15, sombra(col, .6)], [.087, 1.565, 1.15, trim], [.094, 1.575, 1.15], [.108, 1.605, 1.12], [.106, 1.617, 1.1], [.004, 1.62, 1]]);
      M.caja(0, 1.532, .118, .13, .008, .07, 0x121010, hw, 0, -.3);                         // visera
      if (o.officer || kp) M.caja(0, 1.555, .098, .03, .03, .006, 0xd8b850, hw);
    }
  }

  /* ---------------- vestir ---------------- */
  var MAT = null;
  SP.material = function () { return MAT || (MAT = new T.MeshLambertMaterial({ vertexColors: true, skinning: true })); };
  SP.vestir = function (sold, o) {
    var F = g.FPSC; if (!F || !F.enlazar || !sold || !sold.userData || !sold.userData.ch) return null;
    o = Object.assign({}, o && o.fac ? SP.FAC[o.fac] : null, o || {});
    if (o.coat == null) o.coat = 0x5c6648;
    var key = JSON.stringify(o), R = SP.cache[key];
    if (!R) { R = SP.cache[key] = { geo: construir(o), J: marcas() }; try { if (typeof WGC === 'object') WGC['_sp_' + SP.n] = R.geo; } catch (e) { } }
    if (!sold.userData.spEsc) { sold.scale.multiplyScalar(SP.ESC); sold.userData.spEsc = 1; }
    var sk = F.enlazar(sold, R, SP.material(), {}, 'proc');
    if (sk) { sk.name = 'soldado_proc'; SP.n++; }
    return sk;
  };
  SP.crear = function (o) { if (typeof g.mkSoldier !== 'function') return null; var s = g.mkSoldier({ hat: 'none' }); SP.vestir(s, o); return s; };
  SP.stats = function (o) { var G = construir(Object.assign({ coat: 0x5c6648 }, o || {})); return { tris: G.index.count / 3, verts: G.attributes.position.count }; };
})(typeof window !== 'undefined' ? window : globalThis);
