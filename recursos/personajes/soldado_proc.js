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
                                    Opciones de mkSoldier respetadas: coat, pants, hat ('helm' = casco de la facción,
                                    'cap', 'kepi', 'fez', 'none'), hatC, trim, tab (parches de cuello), rank (1..3 uves en
                                    la manga izquierda, 4+ galón dorado en la bocamanga), pack, puttee (polainas), glove,
                                    leather, cuff, roll (número: color de la manta; true: manga arremangada), scale, face
                                    (0..4, SP.CARAS), hair, skin, officer.
                                    Propias: receta (SP.RECETAS), sucio, desg, corp, arremangado, vendaje ('brazo'|'cabeza'),
                                    bufanda (color), funda ('funda'|'tela'), gala, calavera, kit, equipo:false.
                                    Sin receta ni opciones, la semilla elige piel, pelo, cara, rasgos, barro, desgaste,
                                    venda, bufanda, guantes, manga, escala (±4 %) y corpulencia (±5 %).
     SOLDPROC.resolver(o)          opciones finales (facción -> receta -> semilla -> explícitas)
     SOLDPROC.RECETAS / CARAS      tablas editables de familias y caras
     SOLDPROC.crear(o)             mkSoldier + vestir
     SOLDPROC.FAC                  paletas por facción: volskaya, veyrn, eisenmark, zhenghua, argentum
   ============================================================================ */
(function (g) {
  'use strict';
  var T = g.THREE; if (!T || g.SOLDPROC) return;
  var SP = g.SOLDPROC = { n: 0, cache: {}, ESC: 1.2 };
  var BI = { b: 0, ch: 1, hd: 2, aR: 3, eR: 4, mR: 5, aL: 6, eL: 7, mL: 8, l1: 9, k1: 10, l2: 11, k2: 12, an1: 13, to1: 14, an2: 15, to2: 16, dR1: 17, dR2: 18, pR: 19, dL1: 20, dL2: 21, pL: 22, bayV: 23,
    sp1: 24, sp2: 25, cu: 26, clR: 27, clL: 28, rR: 29, rL: 30, iR1: 31, iR2: 32, iL1: 33, iL2: 34, pR2: 35, pL2: 36, moch: 37 };
  /* huesos de apoyo en orden de índice: [nombre, padre] */
  var EXTRA = [['an1', 'k1'], ['to1', 'an1'], ['an2', 'k2'], ['to2', 'an2'], ['dR1', 'mR'], ['dR2', 'dR1'], ['pR', 'mR'], ['dL1', 'mL'], ['dL2', 'dL1'], ['pL', 'mL'], ['bayV', 'b'],
    ['sp1', 'b'], ['sp2', 'sp1'], ['cu', 'ch'], ['clR', 'ch'], ['clL', 'ch'], ['rR', 'eR'], ['rL', 'eL'], ['iR1', 'mR'], ['iR2', 'iR1'], ['iL1', 'mL'], ['iL2', 'iL1'], ['pR2', 'pR'], ['pL2', 'pL'], ['moch', 'ch']];
  /* huesos de deformación (rig 38): no cambian la jerarquía de mkSoldier (motor, MRAE, ragdoll siguen igual); SP.aux los
     gira cada cuadro con una fracción del giro real: columna lumbar y dorsal (1/3 y 2/3 del pecho respecto de la cadera),
     cuello (1/2 de la cabeza), clavículas (1/5 del brazo), giro del antebrazo (1/2 del giro de la muñeca sobre su eje)
     y la mochila con un resorte (inercia). Dedos: índice suelto (iR1/iR2), medio-anular-meñique (dR1/dR2), pulgar en dos
     falanges (pR/pR2). */
  /* huesos de apoyo del pie (misma convención que LOCO2: an* ← k*, to* ← an*): tobillo y punta, en coordenadas del soldado */
  var ANK = { y: .07, z: 0 }, TOE = { y: .03, z: .125 };
  var MUD = 0x4a3e2c, GALA = 0xe4e0d2, VENDA = 0xddd6c4, RANGO = 0xe0d0a0;

  SP.FAC = {
    volskaya: { coat: 0x5e6236, pants: 0x585c34, hat: 'adrian', hatC: 0x464c2c, trim: 0xb02a22, lona: 0x8a8462 },
    veyrn: { coat: 0x40464f, pants: 0x34383f, boots: 0x15130f, hat: 'stahl', hatC: 0x3b4148, trim: 0x2f5a9a },
    eisenmark: { coat: 0x4c5560, pants: 0x3a4048, boots: 0x15130f, hat: 'stahl', hatC: 0x3a4148, trim: 0xc9a23a },
    zhenghua: { coat: 0x7a7050, pants: 0x6c6448, puttee: 0x6c6448, hat: 'brodie', hatC: 0x6e6a48, trim: 0xb02020 },
    argentum: { coat: 0x2c3a5a, pants: 0x3a3a40, boots: 0x15130f, hat: 'kepi', hatC: 0x2c3a5a, trim: 0xd8b850 }
  };

  /* ---------------- constructor de malla ---------------- */
  function Malla() { this.p = []; this.c = []; this.si = []; this.sw = []; this.ix = []; }
  var _c = new T.Color();
  Malla.prototype.v = function (x, y, z, col, w) {
    if (this.wfn) w = this.wfn(x, y, z, w);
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
    /* tapa en abanico: su normal tiene que mirar hacia afuera del tubo (dir = -avance en la primera, +avance en la última) */
    var dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
    var tapa = function (row, r, sg) {
      var c = self.v(r.p[0], r.p[1], r.p[2], typeof r.col === 'function' ? r.col(0, 1, 0) : r.col, r.w), P = self.p;
      var a = row[0], b = row[1 % n], ux = P[a * 3] - P[c * 3], uy = P[a * 3 + 1] - P[c * 3 + 1], uz = P[a * 3 + 2] - P[c * 3 + 2], vx = P[b * 3] - P[c * 3], vy = P[b * 3 + 1] - P[c * 3 + 1], vz = P[b * 3 + 2] - P[c * 3 + 2];
      var inv = ((uy * vz - uz * vy) * dx + (uz * vx - ux * vz) * dy + (ux * vy - uy * vx) * dz) * sg < 0;
      for (var i = 0; i < n; i++) { if (inv) self.tri(c, row[(i + 1) % n], row[i]); else self.tri(c, row[i], row[(i + 1) % n]); }
    };
    if (tapa0) tapa(base[0], R[0], -1); if (tapa1) tapa(base[base.length - 1], R[R.length - 1], 1);
    return this;
  };
  /* cilindro (cantimplora, mango, rollo de manta): eje a, radios r (x) y rz */
  Malla.prototype.cil = function (c, a, r, rz, h, n, col, w) {
    var l = Math.hypot(a[0], a[1], a[2]), u = [a[0] / l * h / 2, a[1] / l * h / 2, a[2] / l * h / 2];
    return this.loft([{ p: [c[0] - u[0], c[1] - u[1], c[2] - u[2]], a: a, rx: r, rz: rz, col: col, w: w }, { p: [c[0] + u[0], c[1] + u[1], c[2] + u[2]], a: a, rx: r, rz: rz, col: col, w: w }], n, true, true);
  };
  /* cara de cuatro vértices con la normal hacia nOut (correas: el orden de los puntos no importa) */
  Malla.prototype.quad = function (a, b, c, d, nO) {
    var P = this.p, ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nO[0] + ny * nO[1] + nz * nO[2] >= 0) { this.tri(a, b, c); this.tri(a, c, d); } else { this.tri(a, c, b); this.tri(a, d, c); }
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
    /* corpulencia: ensancha el tronco (todo lo que pesa sobre todo a cadera/pecho/columna/mochila) entre la cadera y el
       hombro, sin mover huesos ni tocar brazos, piernas y cabeza (el ensanche se apaga en el cuello y en la ingle) */
    if (this.corp && Math.abs(this.corp - 1) > 1e-3) {
      var kx = this.corp, kz = 1 + (kx - 1) * .7, P = this.p, si = this.si, sw = this.sw, TB = {};
      [BI.b, BI.ch, BI.sp1, BI.sp2, BI.moch, BI.bayV, BI.clR, BI.clL, BI.cu].forEach(function (q) { TB[q] = 1; });
      for (var i = 0, nv = P.length / 3; i < nv; i++) {
        var tw = 0; for (var j = 0; j < 4; j++) if (TB[si[i * 4 + j]]) tw += sw[i * 4 + j];
        if (tw < .5) continue;
        var y = P[i * 3 + 1], f = sst01((y - .74) / .12) * (1 - sst01((y - 1.27) / .08)); if (f <= 0) continue;
        P[i * 3] *= 1 + (kx - 1) * f; P[i * 3 + 2] *= 1 + (kz - 1) * f;
      }
    }
    var G = new T.BufferGeometry();
    G.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); G.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    G.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); G.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4));
    G.setIndex(this.ix); G.computeVertexNormals();
    /* oclusión horneada: lo que mira hacia abajo se oscurece (axilas, bajo el casco, entrepierna) */
    var N = G.attributes.normal, C = G.attributes.color; for (var q = 0; q < N.count; q++) { var f = .8 + .2 * N.getY(q); C.setXYZ(q, C.getX(q) * f, C.getY(q) * f, C.getZ(q) * f); } G.boundingSphere = new T.Sphere(new T.Vector3(0, .85, 0), 1.45);
    return G;
  };

  var sombra = function (hex, k) { _c.setHex(hex); _c.multiplyScalar(k); return _c.getHex(); };
  var _c2 = new T.Color();
  var mez = function (a, b, t) { if (t <= 0) return a; _c.setHex(a); _c2.setHex(b); _c.lerp(_c2, Math.min(1, t)); return _c.getHex(); };
  /* azar determinista por semilla y canal (anti-clones: el mismo soldado sale igual cada vez) */
  var hh = function (seed, k) { var x = Math.sin(seed * 12.9898 + k * 78.233 + 1.7) * 43758.5453; return x - Math.floor(x); };
  var W = function (a, b, t) { return t <= 0 ? [[BI[a], 1]] : t >= 1 ? [[BI[b], 1]] : [[BI[a], 1 - t], [BI[b], t]]; };

  /* ---------------- marcas del esqueleto (coordenadas del soldado, H = 1,60) ---------------- */
  var H = 1.6, HIP = .8, NECK = 1.37, SHY = 1.30, SHX = .15, LUP = .27, LFO = .245, HIPX = .09, KNEE = .43, ANG = .11;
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
  /* ---------------- repesado para el rig de 38 huesos ----------------
     se aplica a cada vértice al construir: toma los pesos de 2 huesos con que se modeló y los reparte en los huesos de
     deformación según la posición (coordenadas del soldado en la pose de enlace) */
  var DA = [Math.sin(ANG), -Math.cos(ANG)];
  function cl01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function sst01(x) { x = cl01(x); return x * x * (3 - 2 * x); }
  /* columna: [y, b, sp1, sp2, ch] */
  var COL = [[.86, 1, 0, 0, 0], [.92, .62, .38, 0, 0], [.98, .2, .8, 0, 0], [1.04, 0, .55, .45, 0], [1.1, 0, .12, .78, .1], [1.16, 0, 0, .55, .45], [1.22, 0, 0, .16, .84], [1.26, 0, 0, 0, 1]];
  function wCol(y) {
    if (y <= COL[0][0]) return [[BI.b, 1]]; var n = COL.length; if (y >= COL[n - 1][0]) return [[BI.ch, 1]];
    for (var i = 0; i < n - 1; i++) if (y <= COL[i + 1][0]) {
      var a = COL[i], b = COL[i + 1], k = (y - a[0]) / (b[0] - a[0]), out = [], ids = [BI.b, BI.sp1, BI.sp2, BI.ch];
      for (var j = 0; j < 4; j++) { var v = a[j + 1] + (b[j + 1] - a[j + 1]) * k; if (v > .001) out.push([ids[j], v]); }
      return out;
    }
    return [[BI.ch, 1]];
  }
  function repesar(x, y, z, w) {
    var has = {}, n = 0, i; for (i = 0; i < w.length; i++) { has[w[i][0]] = (has[w[i][0]] || 0) + w[i][1]; n++; }
    var only = function (L) { for (var q in has) if (L.indexOf(+q) < 0) return false; return true; };
    /* 1. tronco (guerrera, correaje, cinto, cartucheras): de la cadera al pecho por las dos vértebras */
    if (only([BI.b, BI.ch]) && y > .86 && y < 1.26) { w = wCol(y); has = {}; for (i = 0; i < w.length; i++) has[w[i][0]] = w[i][1]; }
    /* 2. cuello: pecho -> cuello -> cabeza */
    if (has[BI.ch] && only([BI.ch, BI.hd]) && Math.abs(x) < .085 && y > 1.32 && y < 1.43 && (has[BI.hd] || y > 1.33)) {
      var s = cl01((y - 1.33) / .08); w = []; has = {};
      var wc = Math.max(0, 1 - 2 * s), wu = 1 - Math.abs(2 * s - 1), wh = Math.max(0, 2 * s - 1);
      if (wc > .001) { w.push([BI.ch, wc]); has[BI.ch] = wc; } if (wu > .001) { w.push([BI.cu, wu]); has[BI.cu] = wu; } if (wh > .001) { w.push([BI.hd, wh]); has[BI.hd] = wh; }
    }
    /* 3. clavícula: lo que va al pecho por encima de 1,2 y hacia el hombro sigue en parte a la clavícula */
    if (has[BI.ch] && y > 1.2 && Math.abs(x) > .05) {
      var f = .7 * sst01((Math.abs(x) - .05) / .07) * sst01((y - 1.2) / .08), cl = x < 0 ? BI.clR : BI.clL;
      if (f > .001) { var tot = 0; w = w.map(function (q) { if (q[0] === BI.ch) { tot = q[1] * f; return [q[0], q[1] - tot]; } return q; }); w.push([cl, tot]); }
    }
    /* 4. antebrazo: el giro de la muñeca se reparte a lo largo del antebrazo (sin «caramelo») */
    var sd = x < 0 ? -1 : 1, e = sd < 0 ? BI.eR : BI.eL, m = sd < 0 ? BI.mR : BI.mL, r = sd < 0 ? BI.rR : BI.rL;
    if (has[e] && only([e, m])) {
      var t = (x - SHX * sd) * DA[0] * sd + (y - SHY) * DA[1], rr = sst01((t - .3) / .17);
      if (rr > .001) { var we = has[e], wm = has[m] || 0; w = [[e, we * (1 - rr)], [r, we * rr]]; if (wm) w.push([m, wm]); }
    }
    return w;
  }
  function construir(o) {
    var M = new Malla(), coat = o.coat, pants = o.pants || sombra(coat, .92), skin = o.skin || 0xc8a080, hair = o.hair == null ? 0x3a2a1c : o.hair;
    var lea = o.leather || 0x3e2a1a, boots = o.boots || 0x1a1612, trim = o.trim || 0xb02a22, put = o.puttee, lona = o.lona || sombra(coat, 1.18);
    var desg = o.desg == null ? .4 : o.desg, sk = o.sucio == null ? .45 : o.sucio, tab = o.tab || trim;
    M.mott = .05 + .1 * desg; M.seed = (o.seed || 1) * 7.13; M.wfn = o.rig13 ? null : repesar; M.corp = o.corp || 1;
    var dk = function (h, y0, y1, y) { return sombra(h, .7 + .3 * Math.min(1, Math.max(0, (y - y0) / (y1 - y0)))); };
    /* barro: oscurece y tiñe de tierra de abajo hacia arriba; cuanto más sucio, más alto llega (0 = limpio de gala) */
    var ym = .3 + .45 * sk, kd = Math.min(1, sk / .45);
    var sucio = function (h, y) { if (sk <= 0) return h; var c = sombra(h, y < .5 ? 1 - (.5 - y) * .44 * kd : 1); return y < ym ? mez(c, MUD, (1 - y / ym) * (.15 + .55 * sk)) : c; };
    /* guerrera: del faldón (medio muslo) al cuello; pecho más lleno, espalda plana, cintura apenas marcada */
    var pecho = function (t, ct, st) { return [1, st > 0 ? 1.05 : .95]; };
    var tor = [[.765, .164, .124, 0], [.81, .156, .118, 0], [.88, .146, .11, .1], [.95, .14, .104, .35], [1.0, .141, .104, .6], [1.06, .148, .108, .9], [1.13, .16, .114, 1], [1.2, .165, .113, 1], [1.255, .165, .107, 1], [1.295, .158, .096, 1], [1.322, .128, .085, 1], [1.338, .082, .072, 1]];
    M.loft(tor.map(function (r) { return { p: [0, r[0], 0], rx: r[1], rz: r[2], sh: pecho, col: sucio(dk(coat, .76, 1.0, r[0]), r[0] - .3), w: W('b', 'ch', r[3]) }; }), 16, true, false);
    /* faldón abierto: tapa la ingle y acompaña a las piernas */
    M.loft([{ p: [0, .81, 0], rx: .158, rz: .12, sh: pecho, col: coat, w: W('b', 'b', 0) }, { p: [0, .75, .004], rx: .164, rz: .126, sh: pecho, col: sombra(coat, .74), w: [[BI.b, .6], [BI.l1, .2], [BI.l2, .2]] }], 16, false, false);
    /* tapeta con tres botones, cuello alto con vivo, hombreras */
    M.caja(0, 1.255, .113, .032, .12, .006, sombra(coat, .9), W('ch', 'ch', 0));
    for (var bt = 0; bt < 3; bt++) M.caja(0, 1.21 + bt * .036, .118, .012, .012, .007, 0x8a7a50, W('ch', 'ch', 0));
    M.loft([{ p: [0, 1.32, .006], rx: .068, rz: .068, col: coat, w: W('ch', 'ch', 0) }, { p: [0, 1.372, .008], rx: .061, rz: .062, col: coat, w: W('ch', 'hd', .3) }, { p: [0, 1.378, .008], rx: .061, rz: .062, col: trim, w: W('ch', 'hd', .3) }], 12, false, false);
    [-1, 1].forEach(function (s) {
      M.caja(s * .045, 1.35, .062, .026, .02, .006, tab, W('ch', 'ch', 0), s * .1);                        // parches del cuello (tab)
      M.caja(s * .118, 1.302, 0, .085, .01, .05, o.officer ? (o.trim || 0xd8b850) : sombra(coat, .78), W('ch', 'ch', 0), s * -.3);   // hombrera
    });
    /* cinturón alto con hebilla */
    var cinto = o.gala ? GALA : lea;
    M.loft([{ p: [0, .955, 0], rx: .144, rz: .107, sh: pecho, col: cinto, w: W('b', 'ch', .4) }, { p: [0, .99, 0], rx: .144, rz: .107, sh: pecho, col: cinto, w: W('b', 'ch', .6) }], 16, false, false);
    M.caja(0, .972, .114, .046, .036, .01, o.gala ? 0xd8c070 : 0x9a8a5a, W('b', 'ch', .5));
    equipo(M, o, { tor: tor, lea: lea, lona: lona, coat: coat });
    /* cuello (piel) */
    M.loft([{ p: [0, 1.33, .008], rx: .048, rz: .05, col: sombra(skin, .8), w: W('ch', 'ch', 0) }, { p: [0, 1.40, .012], rx: .047, rz: .05, col: skin, w: W('ch', 'hd', .7) }], 10, false, false);
    /* bufanda: dos vueltas sobre el cuello alto y una punta que cae sobre el pecho */
    if (o.bufanda) {
      var bf = o.bufanda;
      M.loft([{ p: [0, 1.318, .004], rx: .082, rz: .08, col: sombra(bf, .85), w: W('ch', 'ch', 0) }, { p: [0, 1.345, .008], rx: .079, rz: .078, col: bf, w: W('ch', 'ch', 0) }, { p: [0, 1.372, .01], rx: .072, rz: .072, col: sombra(bf, .92), w: W('ch', 'hd', .3) }, { p: [0, 1.39, .012], rx: .062, rz: .064, col: sombra(bf, .8), w: W('ch', 'hd', .4) }], 12, false, false);
      M.caja(.035, 1.25, .1, .045, .12, .012, sombra(bf, .95), W('ch', 'ch', 0), -.12, -.18);
      M.caja(.037, 1.19, .107, .046, .012, .013, sombra(bf, .7), W('ch', 'ch', 0), -.12, -.18);
    }
    cabeza(M, o, skin, hair);
    if (o.vendaje === 'cabeza' && /^(none|cap|fez)$/.test(o.hat || 'none')) {          // venda en la frente (sin casco)
      M.loft([{ p: [0, 1.525, -.004], rx: .084, rz: .104, sh: function (t, ct, st) { return [1, st > 0 ? .93 : 1.02]; }, col: VENDA, w: W('hd', 'hd', 0) }, { p: [0, 1.555, -.004], rx: .084, rz: .104, sh: function (t, ct, st) { return [1, st > 0 ? .93 : 1.02]; }, col: sombra(VENDA, .93), w: W('hd', 'hd', 0) }], 14, false, false);
      M.caja(-.04, 1.54, .094, .02, .018, .006, 0x7a1a14, W('hd', 'hd', 0));
    }
    gorro(M, o, o.hat || 'none', o.hatC != null && !(o.hat === 'fez' && o.hatC === (SP.FAC[o.fac] || {}).hatC) ? o.hatC : o.hat === 'fez' ? 0x8a1a1a : sombra(coat, .9), trim);
    /* brazos: manga amplia, puño con botón, mano con pulgar */
    [['R', -1], ['L', 1]].forEach(function (q) {
      var k = q[0], s = q[1], a = 'a' + k, e = 'e' + k, m = 'm' + k, d = [Math.sin(ANG) * s, -Math.cos(ANG), 0];
      var P = function (t, dz) { return [SHX * s + d[0] * t, SHY + d[1] * t, dz || 0]; };
      var A = [[-.05, .016, .026, W('ch', a, .4)], [-.036, .04, .045, W('ch', a, .5)], [-.012, .052, .054, W('ch', a, .75)], [.04, .053, .055, W(a, a, 0)], [.1, .052, .054, W(a, a, 0)], [.2, .044, .047, W(a, e, .12)], [.255, .041, .045, W(a, e, .5)], [.3, .046, .049, W(e, e, 0)], [.36, .045, .046, W(e, e, 0)], [.42, .038, .039, W(e, e, 0)], [.46, .037, .038, W(e, m, .1)]];
      /* manga arremangada: del codo para abajo se ve el antebrazo (piel, más fino) y el doblez de la manga hace un rodete */
      if (o.arremangado) {
        A = A.filter(function (r) { return r[0] < .255; }).concat([[.268, .05, .053, W(e, e, 0), sombra(coat, .9)], [.292, .05, .053, W(e, e, 0), sombra(coat, .78)], [.3, .036, .038, W(e, e, 0), sombra(skin, .9)], [.36, .036, .037, W(e, e, 0), skin], [.42, .031, .032, W(e, e, 0), skin], [.46, .03, .031, W(e, m, .1), skin], [.485, .03, .031, W(e, m, .1), skin]]);
      }
      M.loft(A.map(function (r) { return { p: P(r[0]), a: d, rx: r[1], rz: r[2], col: r[4] != null ? r[4] : sucio(dk(coat, -.05, .12, r[0]), .55 - r[0] * .2), w: r[3] }; }), 10, true, false);
      if (!o.arremangado) {
        M.loft([{ p: P(.445), a: d, rx: .042, rz: .043, col: o.cuff || sombra(coat, .86), w: W(e, e, 0) }, { p: P(.485), a: d, rx: .041, rz: .042, col: o.cuff ? sombra(o.cuff, .9) : sombra(coat, .8), w: W(e, m, .1) }], 10, false, false);
        M.caja(SHX * s + d[0] * .47 + s * .044, SHY + d[1] * .47, 0, .006, .01, .01, 0x8a7a50, W(e, e, 0));
        /* oficial (rank >= 4): galón dorado en la bocamanga */
        if ((o.rank || 0) >= 4) M.loft([{ p: P(.452), a: d, rx: .0445, rz: .0455, col: 0xd8b850, w: W(e, e, 0) }, { p: P(.462), a: d, rx: .0445, rz: .0455, col: 0xb89838, w: W(e, e, 0) }], 10, false, false);
      }
      /* galones de clase (rank 1..3): uves en la manga izquierda, sobre el lado de afuera del brazo */
      var rk = Math.min(3, o.rank || 0);
      if (k === 'L' && rk > 0 && rk < 4) {
        var ox = Math.cos(ANG) * s, oy = Math.sin(ANG);
        for (var cv = 0; cv < rk; cv++) {
          var tt = .15 + cv * .022, rr = .0505 - cv * .0012, cx = SHX * s + d[0] * tt + ox * rr, cy = SHY + d[1] * tt + oy * rr;
          M.caja(cx, cy + .006, .011, .004, .006, .027, RANGO, W(a, a, 0), 0, -.55);
          M.caja(cx, cy + .006, -.011, .004, .006, .027, RANGO, W(a, a, 0), 0, .55);
        }
      }
      /* venda en el brazo derecho */
      if (o.vendaje === 'brazo' && k === 'R') {
        M.loft([{ p: P(.165), a: d, rx: .051, rz: .053, col: VENDA, w: W(a, a, 0) }, { p: P(.215), a: d, rx: .048, rz: .05, col: sombra(VENDA, .9), w: W(a, e, .12) }], 10, false, false);
        M.caja(SHX * s + d[0] * .19 - Math.cos(ANG) * .05, SHY + d[1] * .19, .012, .004, .016, .014, 0x7a1a14, W(a, a, 0));
      }
      /* mano: palma fina en x (la palma mira al muslo) y ancha en z (del pulgar al meñique); dos grupos de dedos
         (índice-medio, anular-meñique) de dos falanges pesadas a los huesos de dedo d*1/d*2, y pulgar al hueso p*.
         Los dedos cierran alrededor de la empuñadura (ANIMSOLD gira d*1, d*2 y p*). */
      var d1 = 'd' + k + '1', d2 = 'd' + k + '2', pk = 'p' + k, hc = o.glove || skin, ux = -s;      // ux: lado de la palma en x
      var PL = function (t, dx, dz) { return [SHX * s + d[0] * t + ux * (dx || 0), SHY + d[1] * t, (dz || 0) + .006]; };
      M.loft([[.472, .024, .03, W(e, m, .4)], [.5, .022, .037, W(e, m, .75)], [.53, .02, .041, W(m, m, 0)], [.556, .019, .042, W(m, m, 0)], [.57, .017, .04, W(m, d1, .6)]].map(function (r) { return { p: PL(r[0]), a: d, rx: r[1], rz: r[2], col: hc, w: r[3] }; }), 8, false, true);
      /* cuatro dedos: el índice va a sus huesos (gatillo, fuera del guardamonte); medio, anular y meñique cierran juntos */
      var i1 = 'i' + k + '1', i2 = 'i' + k + '2';
      [[.027, 0, .0098, i1, i2], [.009, .006, .0102, d1, d2], [-.009, 0, .0098, d1, d2], [-.026, -.013, .0088, d1, d2]].forEach(function (fd) {
        var z0 = fd[0], dl = fd[1], rz = fd[2], b1 = fd[3], b2 = fd[4];
        var F = [[.556, .016, W(m, b1, .3)], [.575, .016, W(b1, b1, 0)], [.6 + dl * .4, .015, W(b1, b2, .5)], [.612 + dl * .5, .014, W(b2, b2, 0)], [.634 + dl, .012, W(b2, b2, 0)], [.642 + dl, .007, W(b2, b2, 0)]];
        M.loft(F.map(function (r, i) { return { p: PL(r[0], .002, z0), a: d, rx: r[1], rz: i === 5 ? rz * .6 : rz, col: hc, w: r[2] }; }), 6, false, true);
      });
      var ta = [ux * .3, -.62, .72], tl = Math.hypot(ta[0], ta[1], ta[2]); ta = ta.map(function (q) { return q / tl; });
      var t0 = PL(.5, .006, .034);
      var pk2 = pk + '2'; M.loft([[0, .014, W(m, pk, .5)], [.02, .013, W(pk, pk, 0)], [.032, .012, W(pk, pk2, .5)], [.045, .011, W(pk2, pk2, 0)], [.056, .006, W(pk2, pk2, 0)]].map(function (r) { return { p: [t0[0] + ta[0] * r[0], t0[1] + ta[1] * r[0], t0[2] + ta[2] * r[0]], a: ta, rx: r[1], rz: r[1], col: hc, w: r[2] }; }), 6, true, true);
    });
    /* piernas: pantalón de montar (se abre en el muslo), rodilla, bota alta o polainas; pie con puntera */
    [['1', -1], ['2', 1]].forEach(function (q) {
      var l = 'l' + q[0], k = 'k' + q[0], s = q[1], x = HIPX * s, cano = !put;
      var abre = function (t, ct, st) { return [ct * s > 0 ? 1.12 : 1, 1]; };                  // el ensanche va hacia afuera
      var L = [[.86, .092, .096, W('b', l, .45), 0], [.78, .1, .098, W(l, l, 0), 1], [.69, .102, .094, W(l, l, 0), 1], [.6, .085, .082, W(l, l, 0), 1], [.51, .066, .07, W(l, k, .1), 0], [.445, .058, .064, W(l, k, .5), 0], [.4, .057, .063, W(k, k, 0), 0], [.34, .054, .06, W(k, k, 0), 0]];
      M.loft(L.map(function (r) { return { p: [x, r[0], r[0] < .45 ? .006 : 0], rx: r[1], rz: r[2], sh: r[4] ? abre : null, col: sucio(dk(pants, .72, .88, r[0]), r[0]), w: r[3] }; }), 10, false, false);
      var cana = cano ? [[.355, .066, .072, 1.3], [.33, .064, .07, 1], [.25, .058, .064, 1], [.18, .052, .058, .9], [.135, .05, .057, 1.1], [.1, .046, .055, .9], [.075, .044, .054, 1], [.05, .043, .053, .85]] : [[.345, .059, .065, 1], [.29, .055, .061, .82], [.23, .05, .056, 1], [.17, .046, .052, .82], [.12, .043, .05, 1], [.08, .042, .05, .82]];
      /* la caña pasa del gemelo (k) al tobillo (an) entre ,15 y ,06: el pie gira sin quebrar la bota */
      var an = 'an' + q[0], to = 'to' + q[0], wAn = function (y) { return W(k, an, Math.min(1, Math.max(0, (.15 - y) / .09))); };
      M.loft(cana.map(function (r) { return { p: [x, r[0], .008], rx: r[1], rz: r[2], col: sucio(sombra(cano ? boots : put, r[3] * (r[0] < .2 ? .92 : 1)), r[0] * (cano ? 1.6 : 1)), w: wAn(r[0]) }; }), 10, true, true);
      /* pie: suela plana (y = ,02), empeine que baja hacia la puntera; la caña entra en el pie. Talón y empeine al
         tobillo, la puntera a la punta (dobla al arrodillarse o al tumbarse) */
      var Pz = [[-.064, .04, .036], [-.05, .045, .046], [-.01, .045, .05], [.04, .047, .043], [.1, .046, .034], [.15, .041, .025], [.18, .032, .018], [.198, .016, .01]];
      M.loft(Pz.map(function (r) { return { p: [x, .02 + r[2], r[0] + .01], a: [0, 0, 1], rx: r[1], rz: r[2], col: boots, w: W(an, to, Math.min(1, Math.max(0, (r[0] + .01 - (TOE.z - .045)) / .08))) }; }), 10, true, true);
      M.caja(x, .011, .025, .097, .02, .19, 0x0e0a08, W(an, an, 0));                        // suela (talón y planta)
      M.caja(x, .011, .163, .095, .02, .086, 0x0e0a08, W(to, to, 0));                       // suela (puntera)
      M.caja(x, .016, -.03, .088, .03, .072, 0x0e0a08, W(an, an, 0));                        // taco
    });
    return M.geo();
  }

  /* ---------------- correaje y equipo ----------------
     Piezas tomadas de los uniformes viejos (recursos/uniformes/uniformes_aethrion.js: cart3, cart3x2, canteen,
     bolsa_pan, bayo, pala, granada_mango, bandolera, cruzado, sambrowne, pistolera, mapas, manta) y llevadas a
     este cuerpo: las correas ya no son tablas sueltas, siguen la superficie de la guerrera (hombro incluido)
     y cada pieza cuelga del cinturón a la altura y profundidad reales del torso. */
  var KIT = {
    volskaya: { y: 'lona', cart: 'doble', cant: 1, pan: 'bandolera', pala: 1, manta: 0 },
    veyrn: { y: 'cuero', cart: 'triple', cant: 1, pan: 'cinto', pala: 1, bayo: 1, gran: 1, gas: 1 },
    eisenmark: { y: 'cuero', cart: 'triple', cant: 1, pan: 'cinto', pala: 1, bayo: 1 },
    zhenghua: { y: 'cruz', cart: 'doble', cant: 1, pan: 'bandolera', bando: 1, bayo: 1 },
    argentum: { y: 'cruz', cart: 'doble', cant: 1, pan: 'cinto', bayo: 1 }
  };
  function equipo(M, o, X) {
    var tor = X.tor, lea = X.lea, lona = X.lona, K = Object.assign({}, KIT[o.fac] || KIT.volskaya, o.kit || {});
    if (o.equipo === false) K = {};
    if (o.officer) K = { sam: 1, pist: 1, mapa: 1, cant: K.cant };
    try { o.kitF = K; } catch (e) { }   // el equipo que quedó (ANIMSOLD: bayoneta del modelo en la vaina, portacareta de Veyrn)
    var correaC = K.y === 'lona' ? sombra(lona, .8) : lea, metal = o.officer ? 0xc8a850 : 0x8a7a50;
    /* torso: radios a la altura y, z de la superficie, normal hacia afuera */
    var rad = function (y) { for (var i = 0; i < tor.length - 1; i++) if (y <= tor[i + 1][0]) { var k = Math.max(0, (y - tor[i][0]) / (tor[i + 1][0] - tor[i][0])); return [tor[i][1] + (tor[i + 1][1] - tor[i][1]) * k, tor[i][2] + (tor[i + 1][2] - tor[i][2]) * k]; } var l = tor[tor.length - 1]; return [l[1], l[2]]; };
    var sup = function (x, y, back) { var r = rad(y), u = Math.min(.999, Math.abs(x) / r[0]); return (back ? -.95 : 1.05) * r[1] * Math.sqrt(1 - u * u); };
    var wT = function (y) { var t = y < .88 ? 0 : y < .95 ? .1 + (y - .88) / .07 * .25 : y < 1.0 ? .35 + (y - .95) / .05 * .25 : y < 1.06 ? .6 + (y - 1.0) / .06 * .3 : y < 1.13 ? .9 + (y - 1.06) / .07 * .1 : 1; return W('b', 'ch', t); };
    var nrm = function (q) { var r = rad(q[1]), nx = q[0] / (r[0] * r[0]), nz = q[2] / (r[1] * r[1]), ny = q[1] > 1.3 ? (q[1] - 1.3) * 260 : 0, l = Math.hypot(nx, ny, nz) || 1; return [nx / l, ny / l, nz / l]; };
    /* recorrido sobre la guerrera: puntos [x, y, atrás?]; por arriba del hombro se pasa por y = 1,338 */
    var ruta = function (L, off) {
      var out = [];
      for (var i = 0; i < L.length - 1; i++) {
        var A = L[i], B = L[i + 1], n = Math.max(2, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / .05));
        if (A[2] !== B[2]) {                                        // cruce del hombro: arco de adelante hacia atrás
          for (var j = 0; j <= 6; j++) { var t = j / 6, x = A[0] + (B[0] - A[0]) * t, zf = sup(x, 1.31, false), zb = sup(x, 1.31, true), z = zf + (zb - zf) * t, y = 1.31 + Math.sin(t * Math.PI) * .03 + off; out.push([x, y, z * (1 + off * 6)]); }
          continue;
        }
        for (var j2 = (out.length ? 1 : 0); j2 <= n; j2++) { var t2 = j2 / n, x2 = A[0] + (B[0] - A[0]) * t2, y2 = A[1] + (B[1] - A[1]) * t2; out.push([x2, y2, sup(x2, y2, A[2]) + (A[2] ? -off : off)]); }
      }
      return out;
    };
    var correa = function (L, w, col, off, th) {
      var Pt = ruta(L, off || .007); th = th || .006;
      var rows = Pt.map(function (q, i) {
        var a = Pt[Math.max(0, i - 1)], b = Pt[Math.min(Pt.length - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = nrm(q);
        var sx = t[1] * n[2] - t[2] * n[1], sy = t[2] * n[0] - t[0] * n[2], sz = t[0] * n[1] - t[1] * n[0], l = Math.hypot(sx, sy, sz) || 1; sx *= w / 2 / l; sy *= w / 2 / l; sz *= w / 2 / l;
        var ww = wT(q[1]), c2 = sombra(col, .9);
        return { n: n, a: M.v(q[0] + sx + n[0] * th, q[1] + sy + n[1] * th, q[2] + sz + n[2] * th, col, ww), b: M.v(q[0] - sx + n[0] * th, q[1] - sy + n[1] * th, q[2] - sz + n[2] * th, col, ww), c: M.v(q[0] + sx, q[1] + sy, q[2] + sz, c2, ww), d: M.v(q[0] - sx, q[1] - sy, q[2] - sz, c2, ww), s: [sx, sy, sz] };
      });
      for (var i = 0; i < rows.length - 1; i++) {
        var r0 = rows[i], r1 = rows[i + 1];
        M.quad(r0.a, r0.b, r1.b, r1.a, r0.n);
        M.quad(r0.a, r1.a, r1.c, r0.c, r0.s);
        M.quad(r0.b, r0.d, r1.d, r1.b, [-r0.s[0], -r0.s[1], -r0.s[2]]);
      }
      return Pt;
    };
    var hebilla = function (x, y, back, sz) { var z = sup(x, y, back); M.caja(x, y, z + (back ? -.011 : .011), sz || .03, (sz || .03) * 1.15, .006, metal, wT(y)); M.caja(x, y, z + (back ? -.014 : .014), (sz || .03) * .55, (sz || .03) * .6, .004, sombra(metal, .45), wT(y)); };
    var zc = function (x, y, back) { return sup(x, y, back); };
    /* bolsa con tapa contra el cuerpo: (x, y) del centro, ancho, alto, fondo */
    var bolsa = function (x, y, back, w, h, d, col, rz) {
      var z = zc(x, y, back) + (back ? -d / 2 : d / 2), sg = back ? -1 : 1, ww = W('b', 'b', 0);
      M.caja(x, y, z, w, h, d, col, ww, rz); M.caja(x, y + h * .36, z + sg * d * .06, w * 1.04, h * .34, d * 1.1, sombra(col, .8), ww, rz);
      M.caja(x, y + h * .12, z + sg * (d * .61), .012, .016, .004, metal, ww);
    };
    /* correaje en Y (Volskaya, Veyrn, Eisenmark): dos tirantes adelante, cruzan el hombro y se juntan atrás en una anilla */
    if (K.y === 'lona' || K.y === 'cuero') {
      [-1, 1].forEach(function (s) {
        correa([[s * .08, .99, false], [s * .09, 1.2, false], [s * .092, 1.3, false], [s * .088, 1.3, true], [s * .03, 1.12, true], [0, 1.06, true]], .03, correaC);
        hebilla(s * .082, 1.04, false, .024);
      });
      correa([[0, 1.07, true], [0, .99, true]], .03, correaC); M.caja(0, 1.07, zc(0, 1.07, true) - .012, .03, .03, .008, metal, wT(1.07));
    }
    /* cruzado (Zheng-Hua, Argentum): dos correas en X sobre el pecho */
    if (K.y === 'cruz') {
      correa([[-.13, .99, false], [.095, 1.27, false], [.09, 1.3, false], [.09, 1.3, true], [-.11, .99, true]], .034, lea, .007);
      correa([[.13, .99, false], [-.095, 1.27, false], [-.09, 1.3, false], [-.09, 1.3, true], [.11, .99, true]], .034, sombra(lea, .9), .012);
      hebilla(0, 1.13, false, .028);
    }
    /* bandolera con cartuchos de latón (Zheng-Hua) */
    if (K.bando) {
      var bp = correa([[-.092, 1.3, true], [-.092, 1.3, false], [.11, 1.0, false]], .05, 0x6a6a50, .012);
      for (var k = 2; k < bp.length - 1; k++) { var q = bp[k], nn = nrm(q); M.caja(q[0] + nn[0] * .008, q[1], q[2] + nn[2] * .008, .012, .03, .01, 0xb89848, wT(q[1]), -.7); }
    }
    /* cartucheras: dobles de lona (Mosin) o triples de cuero (Gew 98) a cada lado de la hebilla */
    if (K.cart === 'doble') [-1, 1].forEach(function (s) { bolsa(s * .072, .95, false, .092, .08, .04, K.y === 'lona' ? lona : sombra(lea, 1.1)); });
    if (K.cart === 'triple') [-1, 1].forEach(function (s) { for (var i = 0; i < 3; i++) bolsa(s * (.046 + i * .041), .95, false, .043, .072, .036, sombra(lea, 1 - i * .05), s * -.06); });
    /* cinto de cargadores de subfusil: tres bolsas altas y finas a cada lado (tommy) */
    if (K.cart === 'smg') [-1, 1].forEach(function (s) { for (var i = 0; i < 3; i++) bolsa(s * (.05 + i * .036), .925, false, .032, .112, .03, i % 2 ? lona : sombra(lona, .9), s * -.05); });
    /* bolsas de cargadores de ametralladora: dos cajones de cuero en la cadera (ametrallador) */
    if (K.cart === 'mg') [-1, 1].forEach(function (s) { bolsa(s * .098, .915, false, .086, .1, .056, sombra(lea, 1.05)); });
    /* cartucheras de pecho sobre los tirantes (asalto) */
    if (K.pecho) [-1, 1].forEach(function (s) { var x = s * (K.y === 'cruz' ? .062 : .086); bolsa(x, 1.135, false, .042, .05, .028, K.y === 'lona' ? sombra(lona, .92) : sombra(lea, 1.08)); });
    /* cantimplora con funda (cadera derecha, atrás) */
    if (K.cant) {
      var cx = -.13, cz = -.08, ww = W('b', 'b', 0);
      M.loft([[.82, .038, .03], [.85, .052, .036], [.92, .056, .038], [.97, .05, .034], [.99, .03, .022], [1.005, .014, .014]].map(function (r, i) { return { p: [cx, r[0], cz], rx: r[1], rz: r[2], col: i < 5 ? sombra(0x6e6c50, i % 2 ? 1 : .92) : 0x7a7a74, w: ww }; }), 10, true, false);
      M.cil([cx, 1.015, cz], [0, 1, 0], .016, .016, .025, 8, 0x5a5a56, ww);
      M.caja(cx - .055, .94, cz, .008, .1, .03, lea, ww);
    }
    /* bolso de pan: colgado de la bandolera (Volskaya, Zheng-Hua) o del cinto (Veyrn, Eisenmark, Argentum) */
    if (K.pan) {
      var px = .138, pz = -.07, ww2 = W('b', 'b', 0);
      M.caja(px, .87, pz, .06, .15, .15, sombra(lona, .97), ww2, 0, -.5); M.caja(px + .002, .925, pz, .064, .045, .154, sombra(lona, .82), ww2, 0, -.5);
      M.caja(px + .022, .88, pz + .02, .004, .016, .012, metal, ww2, 0, -.5);
      if (K.pan === 'bandolera') correa([[-.09, 1.3, true], [-.09, 1.3, false], [.12, 1.0, false], [.135, .95, false]], .026, sombra(lona, .78), .006);
      
    }
    /* bayoneta en su vaina (cadera izquierda) */
    if (K.bayo) { var ww3 = W('b', 'b', 0); M.caja(.128, .82, -.045, .018, .28, .03, 0x2a2420, ww3, -.12, .1); M.caja(.13, .965, -.035, .026, .05, .04, sombra(lea, .9), W('bayV', 'bayV', 0), .1, .12); }   // la empuñadura va a su hueso: al calar se oculta (ANIMSOLD)
    /* pala de zapador (atrás a la izquierda, mango hacia abajo) */
    if (K.pala) { var ww4 = W('b', 'b', 0); M.caja(.085, .88, -.135, .11, .14, .012, 0x4a4e52, ww4, -.1, .1); M.caja(.085, .88, -.142, .115, .15, .008, sombra(lona, .8), ww4, -.1, .1); M.caja(.097, .755, -.128, .022, .15, .022, 0x6a4a2a, ww4, -.1, .1); M.caja(.1, .96, -.13, .03, .04, .03, lea, ww4); }
    /* granada de mango metida en el cinto (Veyrn) */
    if (K.gran) {                                    // 1..3 granadas de mango metidas en el cinto
      var ww5 = W('b', 'b', 0), GP = [[-.118, .095, .1, .25], [.118, .095, -.1, .25], [-.158, .02, .05, .08]];
      for (var gi = 0; gi < Math.min(3, K.gran | 0 || 1); gi++) { var gp = GP[gi], ax = [gp[2], 1, gp[3]], al = Math.hypot(ax[0], 1, ax[2]); M.cil([gp[0], .86, gp[1]], ax, .031, .031, .085, 8, 0x5a6a48, ww5); M.cil([gp[0] + ax[0] / al * .14, .86 + .14 / al, gp[1] + ax[2] / al * .14], ax, .011, .011, .2, 6, 0x8a6a3a, ww5); }
    }
    /* saco de granadas de lona colgado al costado izquierdo, con su correa al hombro derecho (asalto) */
    if (K.saco) {
      var ww8 = W('b', 'b', 0); M.caja(.15, .86, .05, .055, .13, .12, sombra(lona, .88), ww8, .05); M.caja(.152, .925, .05, .058, .03, .124, sombra(lona, .7), ww8, .05);
      correa([[-.09, 1.3, true], [-.09, 1.3, false], [.12, 1.02, false], [.14, .96, false]], .024, sombra(lona, .72), .009);
    }
    /* morral grande a la cadera izquierda, colgado en bandolera (tommy) */
    if (K.morral) {
      var ww9 = W('b', 'b', 0); M.caja(.142, .855, -.05, .07, .18, .17, sombra(lona, .95), ww9, 0, -.4); M.caja(.144, .925, -.05, .074, .05, .174, sombra(lona, .78), ww9, 0, -.4);
      M.caja(.18, .87, -.03, .004, .02, .014, metal, ww9, 0, -.4);
      correa([[-.095, 1.3, true], [-.095, 1.3, false], [.12, 1.0, false], [.14, .95, false]], .032, sombra(lona, .75), .008);
    }
    /* correaje de gala (guardia): tirante blanco cruzado y cordón trenzado del hombro derecho al pecho */
    if (K.gala) {
      correa([[.13, .99, false], [-.095, 1.27, false], [-.09, 1.3, false], [-.09, 1.3, true], [.11, .99, true]], .036, GALA, .008); hebilla(0, 1.13, false, .026);
      correa([[-.125, 1.29, false], [-.08, 1.18, false], [-.02, 1.22, false]], .008, 0xd8b850, .014);
      correa([[-.13, 1.28, false], [-.09, 1.14, false], [-.03, 1.19, false]], .007, 0xc8a840, .016);
    }
    /* manta enrollada en herradura sobre el hombro izquierdo (opcional) */
    if (K.manta) {
      var mc = typeof o.roll === 'number' ? o.roll : sombra(X.coat, .72);
      M.loft([[.2, 1.0, .0], [.15, 1.33, .02], [.0, 1.25, .1], [-.13, 1.08, .12], [-.19, .97, .07]].map(function (r) { return { p: [r[0], r[1], r[2]], a: [1, -1.2, 0], rx: .045, rz: .045, col: mc, w: wT(r[1]) }; }), 8, true, true);
    }
    /* oficial: correa Sam Browne, pistolera y portamapas */
    if (K.sam) { correa([[-.13, .99, false], [.095, 1.27, false], [.09, 1.3, false], [.09, 1.3, true], [-.11, .99, true]], .03, 0x2a1a0e, .007); hebilla(.06, 1.2, false, .022); }
    if (K.pist) { var ww6 = W('b', 'b', 0); M.caja(-.14, .89, .03, .045, .13, .1, 0x2a1a0e, ww6, .06); M.caja(-.14, .95, .03, .049, .035, .104, 0x1a1008, ww6, .06); M.caja(-.14, .925, .084, .01, .012, .004, metal, ww6); }
    if (K.mapa) { var ww7 = W('b', 'b', 0); M.caja(.152, .85, 0, .035, .19, .15, 0x6a4a2a, ww7); M.caja(.154, .93, 0, .038, .045, .154, 0x4a3018, ww7); }
    /* macuto de lona a la espalda (no para oficiales) con dos correas que siguen el hombro */
    if (o.pack !== false && !o.officer) {
      var sac = [[1.01, .082, .042], [1.055, .112, .062], [1.13, .12, .067], [1.19, .107, .06], [1.235, .1, .05], [1.255, .05, .03], [1.268, .035, .024]];
      M.loft(sac.map(function (r, i) { return { p: [0, r[0], -.152 - (i > 4 ? .008 : 0)], rx: r[1], rz: r[2], col: i > 4 ? sombra(lona, .8) : (i % 2 ? lona : sombra(lona, .94)), w: W('moch', 'moch', 0) }; }), 12, true, true);
      M.cil([0, 1.252, -.157], [1, 0, 0], .018, .02, .1, 6, typeof o.roll === 'number' ? o.roll : sombra(lona, .7), W('moch', 'moch', 0));
      if (K.y !== 'lona' && K.y !== 'cuero') [-1, 1].forEach(function (s) { correa([[s * .08, 1.0, false], [s * .09, 1.2, false], [s * .092, 1.3, false], [s * .088, 1.3, true], [s * .07, 1.2, true]], .026, sombra(lona, .75)); });
    }
  }

  /* caras: el tipo (o.face, mismo sentido que en mkSoldier: 0 lampiño, 1 bigote, 2 barba, 3 bigote y perilla,
     4 bigote káiser) elige el vello; la semilla cambia nariz, mandíbula, cejas, orejas, pómulos y la línea del pelo */
  SP.CARAS = ['lampiño', 'bigote', 'barba de días', 'bigote y perilla', 'bigote káiser'];
  function rasgos(o) {
    var sd = (o.seed || 1) + 101, r = function (k, a, b) { return a + (b - a) * hh(sd, k); };
    return { nz: r(1, .8, 1.3), nl: r(2, .85, 1.2), nw: r(3, .8, 1.25), jw: r(4, .9, 1.12), jy: r(5, -.006, .006), ce: r(6, .75, 1.5), ca: r(7, -.12, .3), oy: r(8, .8, 1.25), ox: r(9, .9, 1.5), pm: r(10, .97, 1.06), pl: r(11, -.012, .02), ra: hh(sd, 12) < .14, dia: hh(sd, 13) < .3, oj: r(14, .9, 1.12) };
  }
  function cabeza(M, o, skin, hair) {
    var F = rasgos(o), fa = o.face == null ? (o.bigote ? 1 : 0) : ((o.face | 0) % 5 + 5) % 5, cal = !!o.calavera;
    if (o.rapado) F.ra = true;
    /* anillos de mentón a coronilla; la cara (adelante) más plana, mandíbula marcada (ancho de mandíbula por semilla) */
    var cara = function (t, ct, st) { return [1, st > 0 ? .92 : 1.02]; };
    var R = [[1.395, .043, .048, .03], [1.415, .064, .078, .014], [1.44, .072, .088, .006], [1.475, .078, .096, .002], [1.51, .08, .1, 0], [1.54, .081, .101, -.002], [1.565, .078, .097, -.004], [1.59, .066, .084, -.006], [1.61, .038, .05, -.006], [1.617, .008, .01, -.006]];
    R = R.map(function (r) { var j = r[0] < 1.47 ? F.jw : r[0] < 1.53 ? F.pm : 1; return [r[0] + (r[0] < 1.42 ? F.jy : 0), r[1] * (cal && r[0] < 1.47 ? .86 : j), r[2], r[3]]; });
    /* vello: barba de días (piel teñida del color del pelo en mentón, mejillas y bozo), barba, pelo rapado */
    var hy = 1.53 + F.pl, pelado = F.ra ? mez(skin, hair, .45) : hair, barbaD = fa === 2 || F.dia, rb = fa === 2 ? .55 : .3, cerda = mez(sombra(hair, .5), 0x1a1410, .4);
    var pelo = function (y) {
      return function (t, ct, st) {
        if (cal) return y > 1.57 ? sombra(skin, .9) : skin;
        if (y < hy) { if (y > 1.47 && st < -.2) return pelado; if (barbaD && y < 1.46 && st > -.35) return mez(skin, cerda, rb * (y < 1.43 ? 1 : .7)); return skin; }
        if (st > .55 && y < hy + .035) return skin; return pelado;
      };
    };
    M.loft(R.map(function (r) { return { p: [0, r[0], r[3]], rx: r[1], rz: r[2], sh: cara, col: pelo(r[0]), w: W('hd', 'hd', 0) }; }), 14, true, true);
    var hw = W('hd', 'hd', 0), zf = .088;
    /* nariz (largo, punta y ancho por semilla) */
    var ny = 1.505 - .037 * F.nl, nzp = zf + .026 * F.nz, nwd = .015 * F.nw, nc = cal ? 0x1a1410 : sombra(skin, .95), nd = cal ? 0x0e0a08 : sombra(skin, .85);
    var a = M.v(-.012, 1.505, zf + .002, cal ? 0x2a2418 : skin, hw), b = M.v(.012, 1.505, zf + .002, cal ? 0x2a2418 : skin, hw), c = M.v(0, ny, cal ? zf + .004 : nzp, nc, hw), d = M.v(-nwd, ny - .006, zf + .006, nd, hw), e = M.v(nwd, ny - .006, zf + .006, nd, hw);
    M.tri(a, c, b); M.tri(a, d, c); M.tri(b, c, e); M.tri(d, e, c);
    [-1, 1].forEach(function (s) {
      if (cal) M.caja(s * .031, 1.506, zf + .001, .03, .024, .004, 0x0a0806, hw);                     // cuencas
      else M.caja(s * .031 * F.oj, 1.508, zf + .003, .022, .009, .004, 0x1a1410, hw);                // ojo
      if (!cal) M.caja(s * .032 * F.oj, 1.524 + (F.ce - 1) * .002, zf + .006, .028, .007 * F.ce, .006, hair, hw, s * F.ca);   // ceja
      M.caja(s * (.079 + (F.ox - 1) * .006), 1.495, -.004, .014 * F.ox, .04 * F.oy, .028 * F.oy, sombra(skin, .9), hw, s * (F.ox - 1) * .5);   // oreja
    });
    if (cal) {                                                                                      // dientes
      M.caja(0, 1.44, zf - .004, .05, .016, .006, 0xe8e0c8, hw);
      for (var q = -2; q <= 2; q++) M.caja(q * .01, 1.44, zf - .0005, .0015, .017, .002, 0x2a2418, hw);
      return;
    }
    M.caja(0, 1.438, zf - .002, .03, .005, .004, sombra(skin, .68), hw);                           // boca
    /* bigotes y barbas: cajas finas apoyadas en la cara */
    if (fa === 1 || fa === 3) M.caja(0, 1.452, zf + .006, .05, .011, .008, hair, hw);
    if (fa === 3) M.caja(0, 1.416, zf - .004, .022, .028, .012, hair, hw);                         // perilla
    if (fa === 4) { M.caja(0, 1.453, zf + .007, .03, .011, .008, hair, hw); [-1, 1].forEach(function (s) { M.caja(s * .028, 1.458, zf + .004, .03, .008, .008, hair, hw, s * .55); M.caja(s * .043, 1.47, zf + .0, .01, .012, .006, hair, hw, s * .9); }); }
    if (fa === 2 && hh((o.seed || 1) + 7, 3) < .5) { M.caja(0, 1.452, zf + .005, .046, .009, .006, mez(hair, skin, .25), hw); M.caja(0, 1.41, zf - .012, .07, .03, .03, mez(hair, skin, .2), hw); }   // barba corta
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
    } else if (kind === 'fez') {
      torno([[.083, 1.53, 1.12], [.082, 1.58, 1.1], [.074, 1.64, 1.08], [.073, 1.647, 1.08, sombra(col, .85)], [.002, 1.648, 1]]);
      M.caja(.03, 1.6, -.07, .006, .06, .006, 0x1a1410, hw, .2);                                    // borla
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
  /* ---------------- recetas por familia (las mismas familias que FPSC) ----------------
     Tabla editable. Cada receta pisa la paleta de la facción y la variación por semilla, y las opciones explícitas
     de vestir() pisan la receta. Campos: kit (se suma al KIT de la facción), pack, hat (texto o lista: elige la semilla),
     sucio y desg (0..1), arrem (probabilidad de manga arremangada), funda (casco con funda: 'funda' | 'tela' | 'auto'),
     manta (probabilidad), corp (corpulencia fija), gala, officer, equipo, y cualquier opción de mkSoldier.
     visor: 1 = sólo en el visor (fuera del reparto del juego). */
  SP.RECETAS = {
    tropa: { nombre: 'Tropa', sucio: .45 },
    asalto: { nombre: 'Asalto', pack: false, sucio: .55, arrem: .3, kit: { pecho: 1, gran: 3, saco: 1, pala: 1, bayo: 1, pan: 0, cant: 1 } },
    casco: { nombre: 'Casco de trinchera', sucio: .9, desg: .85, funda: 'auto', manta: .5 },
    oficial: { nombre: 'Oficial', officer: true, hat: 'cap', sucio: .2, desg: .25, arrem: 0 },
    guardia: { nombre: 'Guardia', hat: ['kepi', 'cap'], pack: false, sucio: 0, desg: .08, gala: 1, arrem: 0, sinVar: 1, kit: { y: 0, gala: 1, pan: 0, pala: 0, gran: 0, manta: 0 } },
    tommy: { nombre: 'Tommy (subfusil)', pack: false, sucio: .5, kit: { cart: 'smg', morral: 1, pan: 0, pala: 0, bayo: 0, gran: 0 } },
    ametrallador: { nombre: 'Ametrallador', pack: false, sucio: .55, leather: 0x1e140c, kit: { cart: 'mg', pist: 1, pan: 0, pala: 0, bayo: 0, gran: 0 } },
    'maton': { nombre: 'Matón', visor: 1, pack: false, equipo: false, corp: 1.14, hat: ['cap', 'none'], arrem: 1, face: 2, sucio: .6, coat: 0x3a3630, pants: 0x2c2a28, gw: false },
    esqueleto: { nombre: 'Esqueleto', visor: 1, pack: false, calavera: 1, sucio: 1, desg: 1, skin: 0xd6ceb2, hair: 0xd6ceb2, face: 0, kit: { cant: 0, pan: 0, pala: 0, bayo: 0, gran: 0 } }
  };
  var ALIAS_R = { 'matón': 'maton', officer: 'oficial', soldado: 'tropa', fusilero: 'tropa', mg: 'ametrallador', smg: 'tommy', subfusil: 'tommy' };
  SP.receta = function (k) { return SP.RECETAS[k] || SP.RECETAS[ALIAS_R[k]] || null; };
  var SKL = [0xd2a679, 0xc8986a, 0xb88a5e, 0xdcb48a, 0xa87850], HAIRL = [0x2a1c12, 0x4a3420, 0x1a1410, 0x6a5030, 0x8a7a6a];
  var BUF = [0x6a5a44, 0x4a4e44, 0x7a2a22, 0x5a5448, 0x3a3a40], GUA = [0x4a3a2a, 0x3a3a30, 0x5a4a38, 0x2a2420];
  var FUNDA = { funda: [0x9a8c66, 0x6e6448], tela: [0x6e5a3a, 0x4a3c26] };
  /* opciones finales: facción -> receta -> variación por semilla (sólo lo que nadie fijó) -> opciones explícitas */
  SP.resolver = function (o0) {
    o0 = o0 || {}; var Rc = o0.receta ? SP.receta(o0.receta) : null, seed = o0.seed || 1, h = function (k) { return hh(seed, k); };
    var r = Object.assign({}, o0.fac ? SP.FAC[o0.fac] : null), q;
    if (o0.hat === 'helm') o0 = Object.assign({}, o0, { hat: undefined });               // 'helm' de mkSoldier = el casco de la facción
    var lst = function (L, k) { return L[Math.floor(h(k) * L.length) % L.length]; };
    if (Rc) for (q in Rc) if (!/^(nombre|visor|kit|arrem|funda|manta|sinVar|sucio|desg)$/.test(q)) r[q] = Array.isArray(Rc[q]) ? lst(Rc[q], 1) : Rc[q];
    r.kit = Object.assign({}, Rc && Rc.kit || {});
    var V = {};                                                                           // anti-clones
    if (typeof SK !== 'undefined' && SK && SK.length) SKL = SK;                           // la misma lista de piel que mkSoldier
    V.skin = lst(SKL, 2); V.hair = lst(HAIRL, 3); V.face = Math.floor(h(4) * 5);
    var s0 = Rc && Rc.sucio != null ? Rc.sucio : .45, d0 = Rc && Rc.desg != null ? Rc.desg : .45;
    V.sucio = s0 <= 0 ? 0 : Math.max(0, Math.min(1, s0 + (h(5) - .5) * .3)); V.desg = Math.max(0, Math.min(1, d0 + (h(6) - .5) * .4));
    V.varEsc = 1 + (h(12) - .5) * .08; V.corp = 1 + (h(13) - .5) * .1;
    if (!(Rc && Rc.sinVar)) {
      if (h(7) < .08) V.vendaje = h(8) < .6 ? 'brazo' : 'cabeza';
      if (h(9) < .13) V.bufanda = lst(BUF, 10);
      if (h(11) < .14) V.glove = lst(GUA, 14);
      var pa = Rc && Rc.arrem != null ? Rc.arrem : .12; if (h(15) < pa) V.arremangado = true;
      var pm = Rc && Rc.manta != null ? Rc.manta : .1; if (h(16) < pm && r.pack !== false) r.kit.manta = 1;
    }
    if (Rc && Rc.funda) V.funda = Rc.funda === 'auto' ? (h(17) < .55 ? 'funda' : 'tela') : Rc.funda;
    /* tocado viejo de mkSoldier (v32/v38) para la variedad: sólo si nadie fijó el gorro */
    var rk = o0.receta ? (SP.RECETAS[o0.receta] ? o0.receta : ALIAS_R[o0.receta]) : 'tropa', LV = SP.VIEJOS_FAC[o0.fac] && SP.VIEJOS_FAC[o0.fac][rk];
    if (o0.hatV === undefined && !o0.hat && LV && h(18) < (SP.PVIEJO[rk] || 0)) { var kv = lst(LV, 19); if (SP.viejoOk(kv)) V.hatV = kv; }
    for (q in V) if (r[q] === undefined) r[q] = V[q];
    for (q in o0) if (o0[q] !== undefined && q !== 'kit') r[q] = o0[q];
    if (o0.kit) Object.assign(r.kit, o0.kit);
    if (o0.roll === true || o0.roll === 'manga') { r.arremangado = true; delete r.roll; }  // roll de mkSoldier = color de la manta; true = manga arremangada
    if (o0.face != null) r.face = o0.face;
    if (r.calavera) r.face = 0;
    if (r.officer && !o0.hat && !(Rc && Rc.hat)) r.hat = 'cap';
    if (r.hatV) { r.hat = 'none'; r.gw = false; if (r.vendaje === 'cabeza') r.vendaje = 'brazo'; delete r.funda; }
    if (r.officer) { r.arremangado = false; r.vendaje = r.vendaje === 'cabeza' ? 0 : r.vendaje; }
    if (r.funda && FUNDA[r.funda]) r.hatC = FUNDA[r.funda][0];
    if (!Object.keys(r.kit).length) delete r.kit;
    return r;
  };
  SP.vestir = function (sold, o) {
    var F = g.FPSC; if (!F || !F.enlazar || !sold || !sold.userData || !sold.userData.ch) return null;
    o = SP.resolver(o);
    if (o.coat == null) o.coat = 0x5c6648;
    /* casco ya modelado (CASCOS_GW): la malla procedural se arma sin gorro y el casco va al hueso de la cabeza */
    var gw = o.gw !== false && GWF[o.fac] && !/^(cap|kepi|fez|none)$/.test(o.hat || '') && g.CASCOS_GW && g.CASCOS_GW.listo;
    if (gw) { o.hat = 'none'; if (o.vendaje === 'cabeza') o.vendaje = 'brazo'; }
    var esc = (o.scale || 1) * (o.varEsc || 1), oc = Object.assign({}, o); delete oc.scale; delete oc.varEsc; delete oc.receta;
    var key = JSON.stringify(oc), R = SP.cache[key];
    if (!R) { R = SP.cache[key] = { geo: construir(oc), J: marcas(), kit: oc.kitF || null }; try { if (typeof WGC === 'object') WGC['_sp_' + SP.n] = R.geo; } catch (e) { } }
    o.kitF = R.kit;   // el equipo que quedó en la malla (la construcción usa una copia de las opciones y va a la caché)
    /* escala: base (opción scale de mkSoldier, 1 si no la hay) por la variación de la semilla (±4 %), y ×1,2 del
       soldado procedural. Se fija una sola vez; PROCSOLD conserva la variación si otro reescribe la escala. */
    if (!sold.userData.spEsc) { sold.scale.setScalar(SP.ESC * esc); sold.userData.spEsc = 1; sold.userData.spVarEsc = o.varEsc || 1; }
    var u0 = sold.userData; pies(u0);
    var sk = F.enlazar(sold, R, SP.material(), {}, 'proc');
    if (sk) { sk.name = 'soldado_proc'; SP.n++; ampliar(sk, u0); }
    var u = sold.userData; (u.hd.children || []).slice().forEach(function (c) { if (c.userData && (c.userData.cascoGW || c.userData.spViejo)) u.hd.remove(c); });
    if (sk && o.hatV) SP.viejo(u.hd, o.hatV, o.coat);
    if (sk && gw) {
      var fc = GWF[o.fac], P0 = g.CASCOS_GW.PALETAS && g.CASCOS_GW.PALETAS[fc];
      if (o.funda && FUNDA[o.funda] && P0) fc = Object.assign({}, P0, { base: FUNDA[o.funda][0], borde: FUNDA[o.funda][1], insignia: false });
      var c = g.CASCOS_GW.poner(u.hd, fc, { semilla: o.seed || 1, sucio: o.sucio == null ? .5 : Math.min(1, o.sucio * 1.1) }); if (c) SP.casco(c);
    }
    u.spOpc = o; u.spReceta = o.receta ? (SP.RECETAS[o.receta] ? o.receta : ALIAS_R[o.receta] || o.receta) : 'tropa';
    return sk;
  };
  /* tobillo y punta: Groups hijos de la rodilla (si LOCO2 ya los creó se reusan y se llevan a la medida de este pie) */
  function pies(u) {
    ['1', '2'].forEach(function (i) {
      var k = u['k' + i]; if (!k) return;
      var an = u['an' + i], to = u['to' + i];
      if (!an) { an = new T.Group(); an.name = 'an' + i; k.add(an); u['an' + i] = an; }
      if (!to) { to = new T.Group(); to.name = 'to' + i; an.add(to); u['to' + i] = to; }
      an.position.set(0, ANK.y - KNEE, ANK.z); to.position.set(0, TOE.y - ANK.y, TOE.z - ANK.z);
      an.rotation.set(0, 0, 0); to.rotation.set(0, 0, 0); an.userData.spPie = to.userData.spPie = 1;
    });
    /* dedos: nudillos en t = ,57 del brazo, falange distal en ,605, base del pulgar en ,5 (t medido desde el hombro).
       En el enlace el brazo cuelga girado ±ANG en z: se pasa del espacio del soldado al de la muñeca. */
    [['R', -1], ['L', 1]].forEach(function (q) {
      var k = q[0], s = q[1], m = u['m' + k]; if (!m) return;
      var mk = function (nm, par) { var b = u[nm]; if (!b) { b = new T.Group(); b.name = nm; u[nm] = b; } if (b.parent !== par) par.add(b); b.rotation.set(0, 0, 0); b.userData.spMano = 1; return b; };
      var c = Math.cos(-s * ANG), sn = Math.sin(-s * ANG), loc = function (x, y) { return [x * c - y * sn, x * sn + y * c]; };
      var a = mk('d' + k + '1', m), b = mk('d' + k + '2', a), p = mk('p' + k, m);
      a.position.set(0, -(.57 - .515), .006); b.position.set(0, -(.605 - .57), 0);
      var dx = Math.sin(ANG) * s * -.015 + -s * .006, dy = -Math.cos(ANG) * -.015, l = loc(dx, dy); p.position.set(l[0], l[1], .04);
    });
    /* rig 38: huesos de deformación (sin giro en el enlace; posición local respecto del padre en la pose de enlace) */
    var mk2 = function (nm, par, x, y, z) { if (!par) return null; var b = u[nm]; if (!b) { b = new T.Group(); b.name = nm; u[nm] = b; } if (b.parent !== par) par.add(b); b.position.set(x, y, z); b.rotation.set(0, 0, 0); b.scale.set(1, 1, 1); b.userData.spMano = 1; b.userData.spAux = 1; return b; };
    var cw = new T.Vector3(0, HIP, 0); for (var q = u.ch; q && q !== u.b && q.parent; q = q.parent) cw.add(q.position);   // pecho en la pose de enlace
    var s1 = mk2('sp1', u.b, 0, .95 - HIP, 0); mk2('sp2', s1, 0, .15, 0);
    mk2('cu', u.ch, 0, 1.335 - cw.y, .006 - cw.z);
    mk2('clR', u.ch, -.035, 1.305 - cw.y, .01 - cw.z); mk2('clL', u.ch, .035, 1.305 - cw.y, .01 - cw.z);
    mk2('moch', u.ch, 0, 1.24 - cw.y, -.13 - cw.z);
    [['R', -1], ['L', 1]].forEach(function (q2) {
      var k = q2[0], s = q2[1], e = u['e' + k], m = u['m' + k], p = u['p' + k];
      mk2('r' + k, e, 0, -(.40 - LUP), 0);                                    // mitad del antebrazo (el brazo va por -y local)
      var i1 = mk2('i' + k + '1', m, 0, -(.57 - .515), .033); mk2('i' + k + '2', i1, 0, -(.605 - .57), 0);
      /* segunda falange del pulgar: a ,03 sobre su eje, desde la base del pulgar (espacio de la muñeca) */
      if (p) { var ux = -s, ta = [ux * .3, -.62, .72], tl = Math.hypot(ta[0], ta[1], ta[2]), c = Math.cos(-s * ANG), sn = Math.sin(-s * ANG);
        var dx = ta[0] / tl * .03, dy = ta[1] / tl * .03; mk2('p' + k + '2', p, dx * c - dy * sn, dx * sn + dy * c, ta[2] / tl * .03); }
    });
    /* empuñadura de la bayoneta en la vaina: hueso propio hijo de la cadera (escala 0 = bayoneta fuera de la vaina) */
    if (u.b) { var bh = u.bayV; if (!bh) { bh = new T.Group(); bh.name = 'bayV'; u.bayV = bh; } if (bh.parent !== u.b) u.b.add(bh); bh.position.set(.13, .965 - HIP, -.035); bh.rotation.set(0, 0, 0); bh.scale.setScalar(1); bh.userData.spMano = 1; }
  }
  /* esqueleto de 24 huesos: los 13 de FPSC.B + tobillo y punta (an1, to1, an2, to2), dedos (dR1, dR2, pR, dL1, dL2, pL) y la empuñadura de la bayoneta (bayV). En la pose de enlace el pie no tiene giro
     respecto de la rodilla, así que la inversa de cada hueso nuevo es la de su rodilla desplazada (sin recalcular
     nada del enlace de FPSC). */
  var _mI = new T.Matrix4();
  function ampliar(sk, u) {
    var S0 = sk.skeleton; if (!S0 || S0.bones.length !== 13) return;
    var bones = S0.bones.slice(), inv = S0.boneInverses.map(function (m) { return m.clone(); }), idx = {};
    for (var q in BI) if (BI[q] < 13) idx[q] = BI[q];
    for (var i = 0; i < EXTRA.length; i++) {
      var nm = EXTRA[i][0], pa = EXTRA[i][1], b = u[nm];
      if (!b || idx[pa] == null) return;                     // falta un hueso: queda el esqueleto de 13 (la malla igual se ve)
      idx[nm] = bones.length; bones.push(b);
      inv.push(_mI.makeTranslation(-b.position.x, -b.position.y, -b.position.z).clone().multiply(inv[idx[pa]]));
    }
    sk.bind(new T.Skeleton(bones, inv), sk.bindMatrix); u.spPies = 1; u.spDedos = 1; u.spBay = 1; u.spRig = bones.length;
    /* giro relativo de enlace padre -> hijo (de las matrices de enlace) para los huesos de deformación */
    var Bw = function (n) { var j = bones.indexOf(n); return j < 0 ? null : new T.Matrix4().copy(inv[j]).invert(); };
    var AUX = [['sp1', 'b', 'ch', 1 / 3], ['sp2', 'b', 'ch', 1 / 3], ['cu', 'ch', 'hd', .5], ['clR', 'ch', 'aR', .2], ['clL', 'ch', 'aL', .2], ['rR', 'eR', 'mR', .5, 1], ['rL', 'eL', 'mL', .5, 1]];
    u.spAux = [];
    AUX.forEach(function (a) {
      var h = u[a[0]], P = u[a[1]], X = u[a[2]]; if (!h || !P || !X) return;
      var mp = Bw(P), mx = Bw(X); if (!mp || !mx) return;
      var rel = new T.Matrix4().copy(mp).invert().multiply(mx), qb = new T.Quaternion(), pp = new T.Vector3(), sc = new T.Vector3(); rel.decompose(pp, qb, sc);
      u.spAux.push({ h: h, P: P, X: X, f: a[3], tw: !!a[4], qbi: qb.clone().invert(), ax: pp.clone().normalize() });
    });
    if (u.moch) u.spMoch = { a: 0, v: 0, p: null };
  }
  /* huesos de deformación: cada cuadro, después del animador (ANIMSOLD lo llama solo; para las figuras que anima otro,
     el ragdoll o el motor, lo llama PROCSOLD). Sin asignaciones. */
  var _q = new T.Quaternion(), _q2 = new T.Quaternion(), _qi = new T.Quaternion(), _v3 = new T.Vector3(), _v4 = new T.Vector3();
  function cadena(P, X, out) { out.copy(X.quaternion); for (var n = X.parent; n && n !== P; n = n.parent) out.premultiply(n.quaternion); return !!n; }
  SP.aux = function (sold) {
    var u = sold && sold.userData, L = u && u.spAux; if (!L) return false;
    for (var i = 0; i < L.length; i++) {
      var a = L[i]; if (!cadena(a.P, a.X, _q)) continue;
      _q.multiply(a.qbi);                                             // giro del hijo respecto del enlace, en el marco del padre
      if (a.tw) { _v3.set(_q.x, _q.y, _q.z); var d = _v3.dot(a.ax); _q.set(a.ax.x * d, a.ax.y * d, a.ax.z * d, _q.w); var l = Math.hypot(_q.x, _q.y, _q.z, _q.w); if (l < 1e-6) _q.identity(); else { _q.x /= l; _q.y /= l; _q.z /= l; _q.w /= l; } }
      a.h.quaternion.copy(_qi.identity()).slerp(_q, a.f);
    }
    /* mochila: resorte sobre la aceleración del pecho (cabeceo hacia atrás al arrancar, adelante al frenar) */
    var M = u.spMoch, ch = u.ch;
    if (M && u.moch && ch) {
      ch.getWorldPosition(_v4);
      if (M.p) { var vz = _v4.distanceTo(M.p) * 60; var tgt = Math.max(-.22, Math.min(.22, (vz - (M.vz || 0)) * -.02)); M.vz = vz; M.v += ((tgt - M.a) * 90 - M.v * 11) / 60; M.a += M.v / 60; M.a = Math.max(-.25, Math.min(.25, M.a)); }
      else M.p = new T.Vector3();
      M.p.copy(_v4); u.moch.rotation.set(M.a + Math.sin(M.a * 7) * .01, 0, 0);
    }
    return true;
  };
  SP.HUESOS = function () { return Object.keys(BI); };
  /* casco GW a la medida de la cabeza procedural (ancho .162, coronilla a 1,617, hueso hd en 1,37):
     ancho del ala respecto de la cabeza y altura del punto más bajo (faldón del Stahlhelm, nuca del Adrian, ala del Brodie) */
  var GWF = { volskaya: 'volskaya', veyrn: 'veyrn', eisenmark: 'eisenmark', zhenghua: 'zhenghua' };
  SP.FIT = { Stahlhelm: { w: 1.62, y: 1.468, dz: -.008 }, Adrian: { w: 1.72, y: 1.5, dz: -.006 }, Brodie: { w: 2.0, y: 1.535, dz: 0 } };
  SP.casco = function (c) {
    var tp = (c.userData.cascoGW && c.userData.cascoGW.tipo) || 'Adrian', f = SP.FIT[tp] || SP.FIT.Adrian;
    if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
    var bb = c.geometry.boundingBox, sc = .162 * f.w / Math.max(1e-3, bb.max.x - bb.min.x);
    c.scale.setScalar(sc); c.position.set(-(bb.min.x + bb.max.x) / 2 * sc, f.y - NECK - bb.min.y * sc, -(bb.min.z + bb.max.z) / 2 * sc + f.dz);
    c.userData.spFit = tp; return c;
  };
  /* ---------------- tocados viejos de mkSoldier (v32 / v38) ----------------
     Las piezas procedurales de cabeza de los soldados viejos (hg*32 de v32_lib, hg*38 de v38_lib) se hornean con su
     propio código (pqL32) y se cuelgan del hueso de la cabeza, llevadas a la cabeza del soldado procedural: la cabeza
     vieja mide el doble (centro (0,,175,,012), radio ,2) que la nueva (centro (0,,135,,006), radio ,088; medido en el
     espacio de hd). Geometría del repo, sin modelos nuevos. SP.VIEJOS: tipo -> función; SP.VIEJOS_FAC: por facción y
     familia, la lista entre la que elige la semilla (anti-clones) con probabilidad SP.PVIEJO. */
  var VJ_D = 2, VJ_C = [0, .175, .012], VJ_N = [0, .135, .006], VJ_S = [.45, .5, .45];
  /* ajuste fino por tipo [dy, escala] (medido en la hoja t8: gorras y papaja quedaban altas o grandes) */
  var VJ_AJ = { pilotka: [-.022, 1], plato_v: [-.03, 1], plato_e: [-.03, 1], cuadrada: [-.035, 1], gorra_e: [-.022, 1], papaja: [-.045, .86], tanquista: [-.01, 1] };
  SP.VIEJOS = {
    casco_v: function (q) { hgHelmV32(q, VJ_D); },
    casco_e: function (q) { hgHelmE32(q, VJ_D); },
    casco_e_asalto: function (q) { hgHelmE32(q, VJ_D, undefined, true); },
    pilotka: function (q, c) { hgSide32(q, c, 1, VJ_D); },
    plato_v: function (q, c) { hgPeak32(q, c, VOLSK32.blue, 'v', VJ_D); },
    plato_e: function (q) { hgPeak32(q, 0x3a3e46, VEYRN32.band, 'e', VJ_D); },
    papaja: function (q) { hgPapakha32(q, VJ_D); },
    tanquista: function (q) { hgCrew32(q, VJ_D); },
    gorra_e: function (q, c) { hgSoft32(q, c, VJ_D); },
    m22: function (q) { hgM22(q, VJ_D); },
    cuadrada: function (q, c) { hgSquare38(q, c, VJ_D); }
  };
  SP.VIEJOS_FAC = {
    volskaya: { tropa: ['casco_v', 'pilotka', 'm22'], asalto: ['casco_v', 'm22'], casco: ['casco_v', 'm22'], tommy: ['pilotka', 'casco_v'], ametrallador: ['casco_v'], oficial: ['plato_v', 'papaja'] },
    veyrn: { tropa: ['casco_e', 'gorra_e'], asalto: ['casco_e_asalto', 'casco_e'], casco: ['casco_e'], tommy: ['gorra_e', 'casco_e'], ametrallador: ['casco_e'], oficial: ['plato_e'] }
  };
  SP.PVIEJO = { tropa: .35, asalto: .35, casco: .3, tommy: .4, ametrallador: .3, oficial: .5 };
  SP.viejoOk = function (k) {
    try {
      if (typeof pqL32 !== 'function') return false;
      var f = { casco_v: typeof hgHelmV32, casco_e: typeof hgHelmE32, casco_e_asalto: typeof hgHelmE32, pilotka: typeof hgSide32, plato_v: typeof hgPeak32, plato_e: typeof hgPeak32, papaja: typeof hgPapakha32, tanquista: typeof hgCrew32, gorra_e: typeof hgSoft32, m22: typeof hgM22, cuadrada: typeof hgSquare38 }[k];
      return f === 'function' && (k !== 'plato_v' || typeof VOLSK32 !== 'undefined') && (k !== 'plato_e' || typeof VEYRN32 !== 'undefined');
    } catch (e) { return false; }
  };
  SP.viejoLOD = [45, 240];
  var VJ_LO = {};
  function viejoBajo(key, geo) {
    if (VJ_LO[key] !== undefined) return VJ_LO[key];
    try {
      geo.computeBoundingBox(); var bb = geo.boundingBox, sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z;
      var G = new T.SphereGeometry(.5, 10, 4, 0, Math.PI * 2, 0, Math.PI * .55);
      var ky = sy / (.5 - .5 * Math.cos(Math.PI * .55));
      G.scale(sx, ky, sz); G.translate((bb.min.x + bb.max.x) / 2, bb.min.y - .5 * Math.cos(Math.PI * .55) * ky, (bb.min.z + bb.max.z) / 2);
      var C = geo.attributes.color, r = 0, gg = 0, b = 0, n = C ? C.count : 0; for (var i = 0; i < n; i++) { r += C.getX(i); gg += C.getY(i); b += C.getZ(i); }
      if (n) { r /= n; gg /= n; b /= n; } else { r = gg = b = .4; }
      var cc = new Float32Array(G.attributes.position.count * 3); for (i = 0; i < cc.length; i += 3) { cc[i] = r; cc[i + 1] = gg; cc[i + 2] = b; }
      G.setAttribute('color', new T.BufferAttribute(cc, 3)); G.computeBoundingSphere();
      try { if (typeof WGC === 'object') WGC['_spV_lo_' + key] = G; } catch (e) { }
      return (VJ_LO[key] = G);
    } catch (e) { return (VJ_LO[key] = null); }
  }
  SP.viejo = function (hd, k, col) {
    if (!hd || !SP.VIEJOS[k] || !SP.viejoOk(k)) return null;
    var geo = pqL32('spV|' + k + '|' + (col >>> 0), function (q) { SP.VIEJOS[k](q, col); }); if (!geo) return null;
    var mat = typeof VCM !== 'undefined' ? VCM : new T.MeshLambertMaterial({ vertexColors: true }), m0 = new T.Mesh(geo, mat); m0.castShadow = true;
    /* tanda 9: LOD propio (el tocado viejo tiene cientos de triángulos): a 45 m un casquete de 80 triángulos con su color medio,
       a 240 m nada (la cabeza ya es un punto) */
    var m = m0;
    if (SP.viejoLOD && T.LOD) { var lo = viejoBajo(k + '|' + (col >>> 0), geo); if (lo) { m = new T.LOD(); m.addLevel(m0, 0); var ml = new T.Mesh(lo, mat); ml.castShadow = true; m.addLevel(ml, SP.viejoLOD[0]); m.addLevel(new T.Object3D(), SP.viejoLOD[1]); } }
    m.name = 'tocado_viejo'; m.userData.animPeine = 1; m.userData.spViejo = k; m.castShadow = true;
    var aj = VJ_AJ[k] || [0, 1], e = aj[1];
    m.scale.set(VJ_S[0] * e, VJ_S[1] * e, VJ_S[2] * e);
    m.position.set(VJ_N[0] - VJ_C[0] * VJ_S[0] * e, VJ_N[1] - VJ_C[1] * VJ_S[1] * e + aj[0], VJ_N[2] - VJ_C[2] * VJ_S[2] * e);
    hd.add(m); return m;
  };
  SP.crear = function (o) { if (typeof g.mkSoldier !== 'function') return null; var s = g.mkSoldier({ hat: 'none' }); SP.vestir(s, o); return s; };
  SP.stats = function (o) { var r = SP.resolver(o || {}); if (r.coat == null) r.coat = 0x5c6648; var G = construir(r); return { tris: G.index.count / 3, verts: G.attributes.position.count }; };
})(typeof window !== 'undefined' ? window : globalThis);
