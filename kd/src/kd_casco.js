/* ============================================================================
   PRAGA_CASCO · casco praguense vz.20 «Koruna»  (recurso reutilizable, SIN dependencias de KD)
   ----------------------------------------------------------------------------------------------
   Requiere únicamente THREE (r128) como global. Todo cuelga de `window.PRAGA_CASCO`.

   Referencia visual: casco danés M23 (docs/img/ref_casco_vz20_base_m23.webp). Canon de Praga:
   acero gris 0x5a5e5a, cúpula alta redondeada, ala ancha acampanada y continua (más ancha atrás y a los
   costados, más corta al frente), barbuquejo de cuero marrón con hebilla de latón, remaches laterales,
   forro de cuero visible bajo el ala e insignia de latón al frente: escudo con ÁGUILA DE PERFIL CON LAS
   ALAS PLEGADAS, corona de cuatro puntas arriba y ramas de tilo a los lados (nada de alas abiertas,
   nada de granate, nada de runas ni calaveras: ver docs/PRAGA_EJERCITO.md §7).

   API
     PRAGA_CASCO.make({variant, detail, strap, seed, own, lodScale})  -> THREE.Group
         variant : 'liso' | 'oficial' | 'abollado' | 'herram' | 'funda'      (alias: kordek, keller, kryger, vetr)
                   liso     = limpio de línea (Kordek, soldado raso)
                   oficial  = insignia más fina y dorada + franja amarilla corona en la base de la cúpula (Kordek)
                   abollado = abolladuras en cúpula y ala, más óxido (Keller)
                   herram   = marcas de herramienta: gubias, rayones, golpes de pala (Kryger)
                   funda    = funda de tela caqui con cordón y ramitas de camuflaje (Vetr)
         detail  : 0 = barato (1 nivel, Lambert, sin texturas de relieve)
                   1 = LOD medio/lejano con Lambert
                   2 = LOD completo; el nivel cercano usa MeshStandardMaterial con normalMap + roughnessMap  [por defecto]
         strap   : 'down' (bajo el mentón) | 'up' (levantado sobre la cúpula, atrás) | 'hang' (suelto) | 'auto'
         seed    : entero; da inclinación, escala, rotación y tinte de pintura propios (anti-clones)
         own     : true = materiales PROPIOS de esta instancia (clonados; se pueden teñir sin afectar a otros).
                   Por defecto se comparten y se cachean geometrías y materiales por variante/nivel.
         lodScale: multiplica las distancias de cambio de LOD (7 m y 22 m)
       El grupo se centra en el origen de la cabeza de mkSoldier: el borde de la falda queda a y≈0.16 (costados) y ≈0.22 (frente, a las cejas), la cúpula
       llega a y≈0.59 (unidades del motor; cabeza = cubo de 0.34).
     PRAGA_CASCO.fit(head, opts)   -> monta el casco en `head` (el grupo `hd` de mkSoldier), quitando el casco viejo
         (los triángulos del casco viejo van fusionados con la cabeza: se filtran; opts.strip=false lo evita).
         Guarda el resultado en head.userData.casco. opts = los de make().
     PRAGA_CASCO.stats(opts)       -> vértices por nivel y variante (para informar el costo)
     PRAGA_CASCO.detail            -> nivel por defecto (se puede cambiar desde opciones del juego)
     PRAGA_CASCO.setDetail(n)      -> idem
     PRAGA_CASCO.insignia(opts)    -> sólo la insignia de latón (Group) por si se quiere usar aparte
     PRAGA_CASCO.dispose()         -> libera geometrías, texturas y materiales cacheados
     PRAGA_CASCO.VARIANTS, VERSION

   Costo medido con PRAGA_CASCO.stats() (vértices por casco, barbuquejo 'down'): cercano 5.2k (6.5k con funda), medio 0.9k (1.3k),
   lejano 148 (226). Cambia de nivel a 7 m y a 22 m (THREE.LOD, lo actualiza el propio renderer). Texturas 256x256 por variante
   (color + normal + rugosidad) generadas la primera vez que se usa la variante; cada casco son 3-4 mallas (acero, latón, cuero, funda).
   ========================================================================== */
(function (G) {
  'use strict';
  var T = G.THREE;
  if (!T) { try { console.warn('[PRAGA_CASCO] falta THREE'); } catch (e) { } return; }
  var VERSION = '1.0.0';

  /* ------------------------------------------------------------------ utilidades */
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function hasDoc() { return typeof document !== 'undefined' && document.createElement; }

  /* ------------------------------------------------------------------ perfil de la campana
     [r, y] desde el vértice hacia afuera; después borde enrollado, cara inferior del ala y pared interior.
     r > 0.255 es "ala" y se escala por el factor angular (más corta al frente, más ancha atrás). */
  var KEYS = [
    [0, .665], [.1, .655], [.175, .625], [.232, .575], [.27, .51], [.292, .44], [.301, .365], [.303, .30],  /* 0..7  cúpula ancha, casi vertical (7 = arranque de la falda) */
    [.318, .268], [.345, .238], [.372, .206], [.393, .178], [.408, .158],                                   /* 8..12 falda: campana continua, ~40-45° bajo la horizontal */
    [.417, .15], [.413, .142],                                                                               /* 13,14 borde apenas vuelto */
    [.396, .143], [.365, .172], [.33, .215], [.3, .255], [.272, .285],                                      /* 15..19 cara inferior */
    [.26, .31]                                                                                               /* 20 pared interior */
  ];
  var CUM = [0], i0;
  for (i0 = 1; i0 < KEYS.length; i0++) CUM.push(CUM[i0 - 1] + Math.hypot(KEYS[i0][0] - KEYS[i0 - 1][0], KEYS[i0][1] - KEYS[i0 - 1][1]));
  var CTOT = CUM[CUM.length - 1];
  function vKey(i) { return CUM[i] / CTOT; }
  var ANCH = { base: vKey(7), edge: (vKey(13) + vKey(14)) / 2, top0: vKey(9), under0: vKey(15), inner: vKey(19), stripe: (vKey(6) + vKey(7)) / 2 };
  function vAtY(y) { for (var i = 0; i < 7; i++) if (y <= KEYS[i][1] && y >= KEYS[i + 1][1]) { var t = (KEYS[i][1] - y) / (KEYS[i][1] - KEYS[i + 1][1]); return (CUM[i] + (CUM[i + 1] - CUM[i]) * t) / CTOT; } return ANCH.base; }
  function domeR(y) { for (var i = 0; i < 7; i++) if (y <= KEYS[i][1] && y >= KEYS[i + 1][1]) { var t = (KEYS[i][1] - y) / (KEYS[i][1] - KEYS[i + 1][1]); return KEYS[i][0] + (KEYS[i + 1][0] - KEYS[i][0]) * t; } return y > KEYS[0][1] ? 0 : KEYS[7][0]; }

  /* posición 3D de un punto del perfil en el ángulo th (0 = frente +z) */
  function place(r, y, th, out) {
    var c = Math.cos(th), s = Math.sin(th), rd = Math.min(r, .305), e = 1 + .06 * Math.abs(c);
    var bf = 1 - .4 * Math.max(c, 0) + .12 * Math.max(-c, 0);
    var R = rd * e + (r - rd) * bf, wb = clamp((r - .305) / .11, 0, 1.05);
    out.x = R * s; out.z = R * c; out.y = y + wb * (.065 * Math.max(c, 0) * Math.max(c, 0) - .025 * Math.max(-c, 0));
    return out;
  }
  function crom(p0, p1, p2, p3, t) { var t2 = t * t, t3 = t2 * t; return .5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); }
  function rowsOf(sel, n) {
    var P = sel.map(function (i) { return KEYS[i]; }), cu = sel.map(function (i) { return CUM[i]; }), rows = [], k, s;
    for (k = 0; k < P.length - 1; k++) {
      var a = P[Math.max(k - 1, 0)], b = P[k], c = P[k + 1], d = P[Math.min(k + 2, P.length - 1)];
      for (s = 0; s < n; s++) { var t = s / n; rows.push({ r: Math.max(0, crom(a[0], b[0], c[0], d[0], t)), y: crom(a[1], b[1], c[1], d[1], t), v: (cu[k] + (cu[k + 1] - cu[k]) * t) / CTOT }); }
    }
    var l = P[P.length - 1]; rows.push({ r: l[0], y: l[1], v: 1 });
    return rows;
  }
  function ALL(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  var LODS = {
    hi: { seg: 40, sel: ALL(KEYS.length), n: 2 },
    mid: { seg: 22, sel: ALL(KEYS.length), n: 1 },
    lo: { seg: 12, sel: [0, 3, 5, 7, 9, 12, 13, 14, 16, 18, 20], n: 1 }
  };
  /* abolladuras de Keller: [ángulo, altura, profundidad, sigma] */
  var DENTS = [[-.95, .53, .026, .09], [1.75, .44, .014, .065], [-2.55, .37, .012, .07]];

  /* malla de la campana. opts: {dent, cutRow (última fila incluida), off (empuje por la normal), clothTop} */
  function shellGeo(lod, dent, upTo, off) {
    var L = LODS[lod], rows = rowsOf(L.sel, L.n), seg = L.seg, R = rows.length, i, j, tmp = new T.Vector3();
    if (upTo !== undefined) { var lim = vKey(upTo) + 1e-6; rows = rows.filter(function (r) { return r.v <= lim; }); R = rows.length; }
    var pos = new Float32Array(R * (seg + 1) * 3), uv = new Float32Array(R * (seg + 1) * 2), idx = [], k = 0, ku = 0;
    for (j = 0; j < R; j++) for (i = 0; i <= seg; i++) {
      var th = i / seg * Math.PI * 2; place(rows[j].r, rows[j].y, th, tmp);
      if (dent && rows[j].r <= .31) {
        for (var d = 0; d < DENTS.length; d++) {
          var D = DENTS[d], dth = Math.atan2(Math.sin(th - D[0]), Math.cos(th - D[0])), dy = tmp.y - D[1], dd = (dth * .25) * (dth * .25) + dy * dy, f = D[2] * Math.exp(-dd / (D[3] * D[3]));
          if (f > 1e-5) { var vx = -tmp.x, vy = .3 - tmp.y, vz = -tmp.z, l = Math.hypot(vx, vy, vz) || 1; tmp.x += vx / l * f; tmp.y += vy / l * f; tmp.z += vz / l * f; }
        }
      }
      if (dent && rows[j].r > .34) { var ec = Math.atan2(Math.sin(th + 2.45), Math.cos(th + 2.45)); tmp.y -= .022 * Math.exp(-ec * ec / .09) * clamp((rows[j].r - .34) / .07, 0, 1); }
      pos[k++] = tmp.x; pos[k++] = tmp.y; pos[k++] = tmp.z; uv[ku++] = i / seg; uv[ku++] = 1 - rows[j].v;
    }
    for (j = 0; j < R - 1; j++) for (i = 0; i < seg; i++) {
      var a = j * (seg + 1) + i, b = (j + 1) * (seg + 1) + i, c = a + 1, e = b + 1;
      idx.push(a, b, c, c, b, e);
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals();
    var nr = g.attributes.normal, n3 = new T.Vector3(), n4 = new T.Vector3();
    for (j = 0; j < R; j++) {   /* costura y vértice: promedio de normales */
      var s0 = j * (seg + 1), s1 = s0 + seg; n3.fromBufferAttribute(nr, s0).add(n4.fromBufferAttribute(nr, s1)).normalize(); nr.setXYZ(s0, n3.x, n3.y, n3.z); nr.setXYZ(s1, n3.x, n3.y, n3.z);
    }
    if (rows[0].r === 0) for (i = 0; i <= seg; i++) nr.setXYZ(i, 0, 1, 0);
    if (off) { for (j = 0; j < R; j++) for (i = 0; i <= seg; i++) { var q = j * (seg + 1) + i; pos[q * 3] += nr.getX(q) * off; pos[q * 3 + 1] += nr.getY(q) * off; pos[q * 3 + 2] += nr.getZ(q) * off; } }
    g.computeBoundingSphere(); return g;
  }

  /* ------------------------------------------------------------------ acumulador de geometría con color por vértice */
  function Acc() { this.p = []; this.n = []; this.c = []; this.i = []; }
  var _v = new T.Vector3(), _n = new T.Vector3(), _col = new T.Color();
  Acc.prototype.add = function (g, hex, m4, bend) {
    var pa = g.attributes.position, na = g.attributes.normal, ia = g.index, base = this.p.length / 3, nm = new T.Matrix3().getNormalMatrix(m4), i;
    _col.setHex(hex);
    for (i = 0; i < pa.count; i++) {
      _v.fromBufferAttribute(pa, i); if (bend) _v.z -= _v.x * _v.x * bend;
      _v.applyMatrix4(m4); this.p.push(_v.x, _v.y, _v.z);
      _n.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); this.n.push(_n.x, _n.y, _n.z);
      this.c.push(_col.r, _col.g, _col.b);
    }
    if (ia) for (i = 0; i < ia.count; i++) this.i.push(base + ia.getX(i)); else for (i = 0; i < pa.count; i++) this.i.push(base + i);
    g.dispose();
  };
  Acc.prototype.geo = function () {
    if (!this.p.length) return null;
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  };
  var _M = new T.Matrix4(), _Q = new T.Quaternion(), _E = new T.Euler(), _P = new T.Vector3(), _S = new T.Vector3(1, 1, 1);
  function mat(x, y, z, rx, ry, rz, s) { _E.set(rx || 0, ry || 0, rz || 0, 'XYZ'); _Q.setFromEuler(_E); _P.set(x || 0, y || 0, z || 0); _S.set(s || 1, s || 1, s || 1); return new T.Matrix4().compose(_P, _Q, _S); }

  /* ------------------------------------------------------------------ insignia de latón */
  var BRASS = 0x86692a, BRASS_HI = 0x9c803a, BRASS_LO = 0x3e3016, GILD = 0xa8883c;   /* latón viejo apagado; BRASS_LO = suciedad en los huecos */
  /* águila de perfil con las alas plegadas, mira a la izquierda (mm; la escala se aplica al armar) */
  var EAGLE = [[-8, 31], [-2, 31], [2, 27], [6, 21], [10, 13], [15, 4], [20, -8], [26, -24], [24, -32], [15, -27], [9, -20], [5, -27], [3, -32], [-6, -32], [-8, -27], [-10, -20], [-14, -12], [-17, -3], [-16, 5], [-12, 11], [-13, 15], [-18, 17], [-21, 15], [-22.5, 12.5], [-24, 18], [-19, 24], [-13, 29]];
  var WING = [[-10, 12], [0, 15], [8, 9], [15, -2], [22, -18], [20, -27], [12, -18], [6, -8], [-4, 0], [-12, 4]];
  function polyShape(pts, k, ox, oy) { var s = new T.Shape(); pts.forEach(function (p, i) { var x = p[0] * k + (ox || 0), y = p[1] * k + (oy || 0); if (i) s.lineTo(x, y); else s.moveTo(x, y); }); s.closePath(); return s; }
  function shieldShape(sc) {
    var s = new T.Shape(); sc = sc || 1;
    s.moveTo(-.043 * sc, .047 * sc); s.lineTo(.043 * sc, .047 * sc); s.lineTo(.043 * sc, 0);
    s.bezierCurveTo(.043 * sc, -.03 * sc, .02 * sc, -.043 * sc, 0, -.052 * sc); s.bezierCurveTo(-.02 * sc, -.043 * sc, -.043 * sc, -.03 * sc, -.043 * sc, 0); s.closePath(); return s;
  }
  function crownShape() {
    var xs = [-.0195, -.0065, .0065, .0195], hs = [.021, .027, .027, .021], pts = [[-.026, 0], [.026, 0], [.026, .012]], k;
    for (k = 3; k >= 0; k--) pts.push([xs[k] + .004, .012], [xs[k], hs[k]], [xs[k] - .004, .012]);
    pts.push([-.026, .012]); return polyShape(pts, 1);
  }
  var LEAF = [[-.0078, 0], [-.003, .0032], [.003, .0034], [.0088, 0], [.003, -.0034], [-.003, -.0032]];
  function ext(shape, depth, curve) { return new T.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: false, curveSegments: curve || 3 }); }
  function flat(shape, curve) { return new T.ShapeGeometry(shape, curve || 3); }

  /* arma la insignia en su plano local (x derecha, y arriba, z hacia afuera) dentro del acumulador `A` con la matriz `M`.
     style: {fine, lod} */
  function buildInsignia(A, M0, style) {
    var fine = !!style.fine, sc = (fine ? .86 : 1) * 1.012, lod = style.lod, hi = lod === 'hi', col = fine ? GILD : BRASS, col2 = fine ? BRASS_HI : BRASS_HI, bend = 2.0, k, s;
    function put(g, hex, z, x, y, rz, k) { A.add(g, hex, new T.Matrix4().multiplyMatrices(M0, mat(x || 0, y || 0, z || 0, 0, 0, rz || 0, k || 1)), bend); }
    if (lod === 'lo') { put(flat(shieldShape(sc), 1), col, .002); return; }
    /* escudo (placa + campo hundido) */
    if (hi) {
      put(ext(shieldShape(sc), .004, 3), col, 0);
      put(ext(shieldShape(sc * .82), .0016, 3), BRASS_LO, .004);
    } else { put(flat(shieldShape(sc), 2), col, .003); put(flat(shieldShape(sc * .82), 2), BRASS_LO, .0035); }
    /* águila de perfil, alas plegadas */
    var ek = .00085 * sc;
    if (hi) { put(ext(polyShape(EAGLE, ek), .003, 1), col2, .0056, 0, -.002 * sc); put(ext(polyShape(WING, ek), .0014, 1), col, .0086, 0, -.002 * sc); }
    else put(flat(polyShape(EAGLE, ek), 1), col2, .0045, 0, -.002 * sc);
    /* corona de cuatro puntas sobre el escudo */
    var cy = .0515 * sc;
    if (hi) {
      put(ext(crownShape(), .004, 1), fine ? GILD : BRASS_HI, 0, 0, cy, 0, sc * .72);
      var xs = [-.0195, -.0065, .0065, .0195], hs = [.021, .027, .027, .021];
      for (k = 0; k < 4; k++) A.add(new T.OctahedronGeometry(.0024 * sc, 0), BRASS_HI, new T.Matrix4().multiplyMatrices(M0, mat(xs[k] * sc * .72, cy + (hs[k] * .72 + .002) * sc, .002)), bend);
      A.add(new T.BoxGeometry(.042 * sc, .004 * sc, .005), BRASS_LO, new T.Matrix4().multiplyMatrices(M0, mat(0, cy - .001 * sc, .002)), bend);
    } else put(flat(crownShape(), 1), fine ? GILD : BRASS_HI, .003, 0, cy, 0, sc * .72);
    /* ramas de tilo (hojas en arco abierto por arriba) */
    var nL = lod === 'mid' ? 4 : 8, step = lod === 'mid' ? 30 : 15, R = .056 * sc, cyb = -.004 * sc;
    for (s = -1; s <= 1; s += 2) for (k = 0; k < nL; k++) {
      var a = (8 + k * step) * Math.PI / 180, px = s * R * Math.sin(a), py = cyb - R * Math.cos(a), tx = s * Math.cos(a), ty = Math.sin(a), tang = Math.atan2(ty, tx);
      for (var side = -1; side <= 1; side += 2) {
        var nx = -ty * side, ny = tx * side, ang = tang + side * s * .5 * (s > 0 ? 1 : 1);
        ang = tang + side * .5; var lk = (fine ? .8 : 1) * (lod === 'mid' ? 1.5 : 1);
        if (hi) put(ext(polyShape(LEAF, 1), .0016, 1), k % 2 ? BRASS : BRASS_HI, .0006, px + nx * .0038 * sc, py + ny * .0038 * sc, ang, lk);
        else if (side > 0) put(flat(polyShape(LEAF, 1), 1), BRASS, .0014, px + nx * .0038 * sc, py + ny * .0038 * sc, ang, lk);
      }
    }
    if (hi) A.add(new T.BoxGeometry(.012 * sc, .007 * sc, .004), BRASS_LO, new T.Matrix4().multiplyMatrices(M0, mat(0, (cyb - R - .004) * sc, .001)), bend);   /* moño de las ramas */
  }
  function insigniaMatrix(off) {
    var cy = .48, r = domeR(cy), slope = (domeR(cy + .02) - domeR(cy - .02)) / .04, a = Math.atan(-slope);
    return mat(0, cy, r * 1.06 + (off || 0) - .0025, -a, 0, 0);
  }

  /* ------------------------------------------------------------------ remaches, barbuquejo, forro y accesorios */
  var LEATHER = 0x4a3018, LEATHER_D = 0x3a2412, TAN = 0x6e5030;
  function surf(th, y, off) { var c = Math.cos(th), R = domeR(y) * (1 + .06 * Math.abs(c)) + off; return new T.Vector3(R * Math.sin(th), y, R * c); }
  function ribbon(A, a, b, w, t, hex, hint) {
    var z = b.clone().sub(a), len = z.length(); if (len < 1e-5) return; z.divideScalar(len);
    var y = hint.clone().sub(z.clone().multiplyScalar(hint.dot(z))).normalize(), x = new T.Vector3().crossVectors(y, z).normalize(), m = new T.Matrix4().makeBasis(x, y, z);
    m.setPosition(a.clone().add(b).multiplyScalar(.5)); A.add(new T.BoxGeometry(w, t, len + .006), hex, m);
  }
  function buckle(A, p, hint, along, hi) {
    var m = new T.Matrix4(), z = along.clone().normalize(), y = hint.clone().normalize(), x = new T.Vector3().crossVectors(y, z).normalize();
    function bar(ox, oz, w, d) { var mm = new T.Matrix4().makeBasis(x, y, z); mm.setPosition(p.clone().add(x.clone().multiplyScalar(ox)).add(z.clone().multiplyScalar(oz)).add(y.clone().multiplyScalar(.004))); A.add(new T.BoxGeometry(w, .0045, d), BRASS_HI, mm); }
    if (!hi) { bar(0, 0, .03, .024); return; }
    bar(-.014, 0, .0045, .026); bar(.014, 0, .0045, .026); bar(0, -.011, .03, .0045); bar(0, .011, .03, .0045); bar(0, 0, .0035, .022);
  }
  function buildTrim(vk, strap, lod, Abrass, Asoft) {
    var hi = lod === 'hi', mid = lod === 'mid', off = vk.funda ? .008 : 0, s, k;
    /* insignia */
    buildInsignia(Abrass, insigniaMatrix(off), { fine: vk.fine, lod: lod });
    if (lod === 'lo') return;
    /* remaches laterales de la cúpula (hebillas del barbuquejo) */
    for (s = -1; s <= 1; s += 2) {
      var rp = surf(s * Math.PI / 2, .312, .001 + off);
      Abrass.add(new T.CylinderGeometry(.0125, .0125, .009, hi ? 8 : 5, 1), BRASS_HI, mat(rp.x + s * .003, rp.y, rp.z, 0, 0, Math.PI / 2));
      if (hi) Abrass.add(new T.TorusGeometry(.011, .0028, 4, 8), BRASS, mat(s * (.272 + off), .258, .045, 0, Math.PI / 2, 0));   /* anilla bajo el ala */
    }
    /* forro de cuero bajo el ala */
    var lp = [new T.Vector2(.268, .22), new T.Vector2(.264, .24), new T.Vector2(.262, .295)], lg = new T.LatheGeometry(lp, hi ? 28 : 14); lg.scale(1, 1, 1.06);
    Asoft.add(lg, TAN, new T.Matrix4());
    var lg2 = new T.LatheGeometry([new T.Vector2(.2685, .222), new T.Vector2(.2695, .214)], hi ? 28 : 14); lg2.scale(1, 1, 1.06); Asoft.add(lg2, LEATHER_D, new T.Matrix4());   /* canto cosido */
    /* barbuquejo */
    var w = vk.fine ? .024 : .03, th = .006, col = vk.fine ? LEATHER_D : LEATHER;
    for (s = -1; s <= 1; s += 2) {
      var hint = new T.Vector3(s, 0, 0), pts;
      if (strap === 'up') {
        pts = [rp0(s), surf(s * 1.85, .37, .0075 + off), surf(s * 2.2, .385, .0075 + off), surf(s * 2.55, .4, .0075 + off), surf(s * 2.9, .41, .0075 + off), surf(s * 3.14159, .412, .0075 + off)];
        for (k = 0; k < pts.length - 1; k++) {
          var hh = new T.Vector3(pts[k].x, pts[k].y - .25, pts[k].z).normalize();
          ribbon(Asoft, pts[k], pts[k + 1], w, th, col, hh);
        }
        if (s > 0) buckle(Abrass, surf(2.75, .405, .0095 + off), new T.Vector3(.35, .35, -.9), new T.Vector3(-.2, 0, -1), hi);
        continue;
      }
      if (strap === 'hang') {
        pts = [new T.Vector3(s * .272, .256, .045), new T.Vector3(s * .31, .17, .05), new T.Vector3(s * .33, .07, .055), new T.Vector3(s * .32, -.03, .06)];
      } else {
        pts = [new T.Vector3(s * .272, .256, .045), new T.Vector3(s * .205, .15, .072), new T.Vector3(s * .185, .06, .105), new T.Vector3(s * .14, -.022, .148), new T.Vector3(s * .06, -.028, .192), new T.Vector3(0, -.03, .196)];
      }
      var use = mid ? [0, 1, 3, pts.length - 1].filter(function (v, i, a) { return v < pts.length && a.indexOf(v) === i; }) : ALL(pts.length);
      for (k = 0; k < use.length - 1; k++) ribbon(Asoft, pts[use[k]], pts[use[k + 1]], w, th, col, hint);
      if (strap !== 'hang' && s > 0) { var bp = pts[3].clone().lerp(pts[4], .5); buckle(Abrass, bp, new T.Vector3(.2, -1, .3), pts[4].clone().sub(pts[3]), hi); }
      if (strap === 'hang' && s > 0) buckle(Abrass, pts[2].clone().lerp(pts[3], .5), hint, pts[3].clone().sub(pts[2]), hi);
    }
    function rp0(s) { return surf(s * Math.PI / 2, .312, .004 + off); }
    /* funda de tela: cordón elástico y ramitas de camuflaje */
    if (vk.funda) {
      var tg = new T.TorusGeometry(.305, .0065, 4, hi ? 30 : 14); tg.rotateX(Math.PI / 2); tg.scale(1, 1, 1.07); Asoft.add(tg, 0x3a2a1a, mat(0, .3, 0));
      var rr = rng(77);
      for (k = 0; k < (hi ? 7 : 3); k++) {
        var th2 = (k / 7 + .08 * rr()) * Math.PI * 2 + .6, p = surf(th2, .3, .012);
        var lg3 = new T.ShapeGeometry(polyShape(LEAF, 1, 0, .0), 1), m3 = mat(p.x, p.y + .004, p.z, -.9 + rr() * .4, th2, rr() * 1.2 - .6, 2.6 + rr());
        Asoft.add(lg3, k % 2 ? 0x4a5a30 : 0x6a6a3a, m3);
      }
    }
  }

  /* ------------------------------------------------------------------ texturas procedurales (canvas) */
  var VAR = {
    liso:     { seed: 11, wear: .30, rust: .25, scratch: 14, fine: false, label: 'Liso' },
    oficial:  { seed: 23, wear: .12, rust: .08, scratch: 6,  fine: true,  stripe: true, label: 'Oficial' },
    abollado: { seed: 37, wear: .62, rust: .62, scratch: 26, fine: false, dent: true, label: 'Abollado' },
    herram:   { seed: 41, wear: .50, rust: .35, scratch: 22, fine: false, tools: true, label: 'Marcas de herramienta' },
    funda:    { seed: 53, wear: .35, rust: .20, scratch: 8,  fine: false, funda: true, label: 'Funda de tela' }
  };
  var ALIAS = { kordek: 'oficial', keller: 'abollado', kryger: 'herram', vetr: 'funda', limpio: 'liso', tela: 'funda', herramienta: 'herram', abollada: 'abollado' };
  function mkNoise(seed, g) {
    var r = rng(seed), a = new Float32Array(g * g), i; for (i = 0; i < a.length; i++) a[i] = r();
    return function (x, y) {
      var fx = x * g, fy = y * g, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      var x0 = ((ix % g) + g) % g, x1 = (x0 + 1) % g, y0 = ((iy % g) + g) % g, y1 = (y0 + 1) % g;
      return (a[y0 * g + x0] * (1 - tx) + a[y0 * g + x1] * tx) * (1 - ty) + (a[y1 * g + x0] * (1 - tx) + a[y1 * g + x1] * tx) * ty;
    };
  }
  function mkCanvas(n) { if (!hasDoc()) return null; var c = document.createElement('canvas'); c.width = c.height = n; return c; }
  function paintSet(variant, N) {
    var cfg = VAR[variant], cv = mkCanvas(N), cn = mkCanvas(N), cr = mkCanvas(N); if (!cv || !cn || !cr) return null;
    var cx = cv.getContext('2d'), nx = cn.getContext('2d'), rx = cr.getContext('2d'), r = rng(cfg.seed), S = cfg.seed;
    var nA = mkNoise(S + 1, 5), nB = mkNoise(S + 2, 14), nC = mkNoise(S + 3, 36), nD = mkNoise(S + 4, 90), nW = mkNoise(S + 5, 11), nR = mkNoise(S + 6, 8);
    var img = cx.createImageData(N, N), H = new Float32Array(N * N), RG = new Float32Array(N * N), x, y, i;
    var BASE = [.17, .185, .18], STEEL = [.30, .32, .32], RUST = [.42, .26, .15], YEL = [.78, .63, .19];
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var u = (x + .5) / N, v = (y + .5) / N,   /* v = parámetro del perfil: 0 vértice -> 1 pared interior (uv.v = 1 - v) */
         a = nA(u, v), b = nB(u, v), c = nC(u, v), d = nD(u, v), fine = r() - .5;
      var h = .3 * b + .3 * c + .25 * d + .15 * (fine + .5); H[y * N + x] = h;
      var m = (a - .5) * .3 + (b - .5) * .12 + fine * .08 + (d - .5) * .1;
      var col = [BASE[0] * (1 + m), BASE[1] * (1 + m), BASE[2] * (1 + m)], under = v > ANCH.under0 - .004, inner = v > ANCH.inner;
      if (under) { col[0] *= .8; col[1] *= .82; col[2] *= .74; }
      if (inner) { col[0] *= .55; col[1] *= .55; col[2] *= .5; }
      var dist = Math.abs(v - ANCH.edge), edgeK = Math.pow(clamp(1 - dist / .085, 0, 1), 1.4);
      var val = edgeK * cfg.wear * 1.05 + (nW(u, v) - .5) * .85 * (.2 + .8 * edgeK) + (c - .5) * .3 * (.3 + .7 * edgeK) + (d > .84 ? cfg.wear * .5 : 0) - .1;
      var worn = sstep(.42, .58, val + .08), rv = sstep(.3, .85, nR(u, v) * 1.2), rust = rv * (worn * .85 + .12) * cfg.rust * (under ? 1.2 : 1);
      var rough = .74 + (c - .5) * .12 + (under ? .05 : 0);
      if (worn > 0) { var sk = .86 + .3 * c; col[0] += (STEEL[0] * sk - col[0]) * worn; col[1] += (STEEL[1] * sk - col[1]) * worn; col[2] += (STEEL[2] * sk - col[2]) * worn; rough -= .18 * worn; }
      if (rust > 0) { var rk = .8 + .4 * d; col[0] += (RUST[0] * rk - col[0]) * rust; col[1] += (RUST[1] * rk - col[1]) * rust; col[2] += (RUST[2] * rk - col[2]) * rust; rough += .1 * rust; }
      if (cfg.stripe && Math.abs(v - ANCH.stripe) < .0075 && !inner) {
        var py = .9 + .2 * c, sp = 1 - worn * .7; col[0] += (YEL[0] * py - col[0]) * sp; col[1] += (YEL[1] * py - col[1]) * sp; col[2] += (YEL[2] * py - col[2]) * sp; rough = .78;
      }
      var o = (y * N + x) * 4; img.data[o] = clamp(col[0], 0, 1) * 255; img.data[o + 1] = clamp(col[1], 0, 1) * 255; img.data[o + 2] = clamp(col[2], 0, 1) * 255; img.data[o + 3] = 255; RG[y * N + x] = clamp(rough, .58, 1);
    }
    /* marcas: rayones, gubias, golpes (se estampan en altura y en color) */
    var lines = [], nL = cfg.scratch;
    for (i = 0; i < nL; i++) { var ang = r() * 6.283, ln = 8 + r() * 30, x0 = r() * N, y0 = (.05 + r() * .6) * N; lines.push([x0, y0, x0 + Math.cos(ang) * ln, y0 + Math.sin(ang) * ln * .6, .5 + r() * .5, 'rgba(168,172,170,.4)', 1]); }
    if (cfg.tools) {
      for (i = 0; i < 4; i++) { var gx = r() * N, gy = (.12 + r() * .35) * N, ga = -.6 + r() * 1.2; for (var q = 0; q < 3; q++) lines.push([gx + q * 3, gy, gx + q * 3 + Math.cos(ga) * (24 + r() * 14), gy + Math.sin(ga) * (24 + r() * 14), 1.4, 'rgba(190,194,192,.75)', 1.4]); }   /* gubias paralelas */
      for (i = 0; i < 9; i++) { var hx = r() * N, hy = (.1 + r() * .55) * N; lines.push([hx - 3, hy - 3, hx + 3, hy + 3, 1.2, 'rgba(30,32,30,.65)', 1.6]); lines.push([hx - 3, hy + 3, hx + 3, hy - 3, 1.2, 'rgba(30,32,30,.65)', 1.6]); }   /* golpes de pala */
    }
    if (cfg.dent) {   /* desconchones alrededor de las abolladuras */
      DENTS.forEach(function (D) { var dx = ((D[0] / 6.2832) + 1) % 1 * N, dy = vAtY(D[1]) * N; for (var j = 0; j < 12; j++) { var cx0 = dx + (r() - .5) * 40, cy0 = dy + (r() - .5) * 40; lines.push([cx0, cy0, cx0 + 1.5, cy0 + .5, 1.2, 'rgba(170,175,172,.7)', 2.6]); } });
    }
    function lineH(l) { var n = Math.ceil(Math.hypot(l[2] - l[0], l[3] - l[1])) + 1; for (var t = 0; t <= n; t++) { var px = Math.round(l[0] + (l[2] - l[0]) * t / n), py = Math.round(l[1] + (l[3] - l[1]) * t / n); if (px >= 0 && py >= 0 && px < N && py < N) { H[py * N + px] -= .55 * l[6]; RG[py * N + px] -= .25; } } }
    lines.forEach(lineH);
    cx.putImageData(img, 0, 0);
    lines.forEach(function (l) { cx.strokeStyle = l[5]; cx.lineWidth = l[6]; cx.beginPath(); cx.moveTo(l[0], l[1]); cx.lineTo(l[2], l[3]); cx.stroke(); });
    /* mapa normal desde la altura; mapa de rugosidad en el canal G */
    var ni = nx.createImageData(N, N), ri = rx.createImageData(N, N), K = 2.2;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var xm = H[y * N + (x + N - 1) % N], xp = H[y * N + (x + 1) % N], ym = H[((y + N - 1) % N) * N + x], yp = H[((y + 1) % N) * N + x];
      var ax = -(xp - xm) * K, ay = (yp - ym) * K, il = 1 / Math.hypot(ax, ay, 1), o2 = (y * N + x) * 4;
      ni.data[o2] = (ax * il * .5 + .5) * 255; ni.data[o2 + 1] = (ay * il * .5 + .5) * 255; ni.data[o2 + 2] = (il * .5 + .5) * 255; ni.data[o2 + 3] = 255;
      var rg = clamp(RG[y * N + x], .1, 1) * 255; ri.data[o2] = ri.data[o2 + 1] = ri.data[o2 + 2] = rg; ri.data[o2 + 3] = 255;
    }
    nx.putImageData(ni, 0, 0); rx.putImageData(ri, 0, 0);
    function tex(c) { var t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 4; return t; }
    return { map: tex(cv), normal: tex(cn), rough: tex(cr) };
  }
  function clothTex() {
    var N = 128, cv = mkCanvas(N); if (!cv) return null;
    var cx = cv.getContext('2d'), im = cx.createImageData(N, N), r = rng(91), nA = mkNoise(5, 8), nB = mkNoise(6, 24), x, y;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var u = x / N, v = y / N, w = (((x >> 1) + (y >> 1)) & 1) ? 1 : .9, m = (nA(u, v) - .5) * .35 + (nB(u, v) - .5) * .2 + (r() - .5) * .08, o = (y * N + x) * 4;
      var dap = nA(u + .3, v + .6) > .6 ? .8 : (nB(u, v + .2) > .72 ? .9 : 1);   /* manchas de camuflaje */
      im.data[o] = clamp(.44 * (1 + m) * w * dap, 0, 1) * 255; im.data[o + 1] = clamp(.42 * (1 + m) * w * dap, 0, 1) * 255; im.data[o + 2] = clamp(.31 * (1 + m) * w * dap, 0, 1) * 255; im.data[o + 3] = 255;
    }
    cx.putImageData(im, 0, 0); var t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(16, 6); return t;
  }

  /* ------------------------------------------------------------------ cachés */
  var C = { geo: {}, tex: {}, mat: {}, cloth: null };
  function vname(v) { v = String(v || 'liso').toLowerCase(); v = ALIAS[v] || v; return VAR[v] ? v : 'liso'; }
  function texFor(v) { if (!(v in C.tex)) { var N = PC.texSize || 256; try { C.tex[v] = paintSet(v, N); } catch (e) { C.tex[v] = null; } } return C.tex[v]; }
  function geoOf(key, f) { return C.geo[key] || (C.geo[key] = f()); }
  var TINT = [1, .93, 1.07];
  function matsFor(v, rich, tint) {
    var key = v + (rich ? ':R:' : ':L:') + tint; if (C.mat[key]) return C.mat[key];
    var t = texFor(v), steel;
    if (rich) steel = new T.MeshStandardMaterial({ map: t && t.map, normalMap: t && t.normal, roughnessMap: t && t.rough, roughness: 1, metalness: .06, color: 0xffffff });
    else steel = new T.MeshLambertMaterial({ map: t && t.map, color: 0xffffff });
    steel.color.setScalar(TINT[tint % 3]); if (steel.normalScale) steel.normalScale.set(.55, .55);
    return (C.mat[key] = steel);
  }
  function trimMats(rich) {
    var k = rich ? 'T:R' : 'T:L'; if (C.mat[k]) return C.mat[k];
    var brass = rich ? new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .4, emissive: 0x060401 }) : new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x060401 });
    var soft = rich ? new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0 }) : new T.MeshLambertMaterial({ vertexColors: true });
    return (C.mat[k] = { brass: brass, soft: soft });
  }
  function clothMat(rich) {
    var k = 'cloth:' + rich; if (C.mat[k]) return C.mat[k];
    if (!C.cloth && hasDoc()) C.cloth = clothTex();
    return (C.mat[k] = rich ? new T.MeshStandardMaterial({ map: C.cloth, roughness: 1, metalness: 0 }) : new T.MeshLambertMaterial({ map: C.cloth }));
  }

  /* ------------------------------------------------------------------ armado */
  function levelGroup(v, vk, strap, lod, tint, own, mats) {
    var g = new T.Group(), rich = lod === 'hi' && PC._rich !== false, mk = rich ? 1 : 0;
    var steel = matsFor(v, !!rich, tint), tm = trimMats(!!rich), cl = vk.funda ? clothMat(!!rich) : null;
    if (own) { steel = steel.clone(); tm = { brass: tm.brass.clone(), soft: tm.soft.clone() }; if (cl) cl = cl.clone(); mats.push(steel, tm.brass, tm.soft); if (cl) mats.push(cl); }
    var sg = geoOf('shell:' + (vk.dent ? 1 : 0) + ':' + lod, function () { return shellGeo(lod, vk.dent); }); var sm = new T.Mesh(sg, steel); sm.name = 'casco_acero'; g.add(sm);
    if (vk.funda) { var cg = geoOf('cloth:' + lod, function () { return shellGeo(lod, false, 12, .008); }); var cm = new T.Mesh(cg, cl); cm.name = 'casco_funda'; g.add(cm); }
    var tk = 'trim:' + v + ':' + strap + ':' + lod;
    var tg = geoOf(tk, function () { var A = new Acc(), B = new Acc(); buildTrim(vk, strap, lod, A, B); return { brass: A.geo(), soft: B.geo() }; });
    if (tg.brass) { var bm = new T.Mesh(tg.brass, tm.brass); bm.name = 'casco_laton'; g.add(bm); }
    if (tg.soft) { var fm = new T.Mesh(tg.soft, tm.soft); fm.name = 'casco_cuero'; g.add(fm); }
    return g;
  }
  function countVerts(o) { var n = 0; o.traverse(function (m) { if (m.isMesh && m.geometry && m.geometry.attributes.position) n += m.geometry.attributes.position.count; }); return n; }

  function make(o) {
    o = o || {};
    var v = vname(o.variant), vk = VAR[v], detail = o.detail === undefined ? PC.detail : o.detail, seed = o.seed === undefined ? (Math.random() * 1e9) | 0 : o.seed, r = rng(seed);
    var strap = o.strap || 'down'; if (strap === 'auto') strap = ['down', 'down', 'down', 'up', 'hang'][(r() * 5) | 0]; if (strap !== 'up' && strap !== 'hang') strap = 'down';
    var tint = (r() * 3) | 0, own = !!o.own, mats = [], root = new T.Group(), piv = new T.Group();
    root.name = 'casco_vz20_' + v; piv.position.set(0, .22, 0);
    piv.rotation.set((r() - .5) * .07, (r() - .5) * .1, (r() - .5) * .07); piv.scale.setScalar(.975 + r() * .05);
    var inner = new T.Group(); inner.position.set(0, -.22, 0); piv.add(inner); root.add(piv);
    var sc = o.lodScale || 1, verts = {};
    if (detail <= 0) inner.add(levelGroup(v, vk, strap, 'lo', tint, own, mats));
    else {
      var lod = new T.LOD(), names = detail >= 2 ? ['hi', 'mid', 'lo'] : ['mid', 'lo'], dist = { hi: 0, mid: 7, lo: 22 };
      names.forEach(function (nm, k) { var lg = levelGroup(v, vk, strap, nm, tint, own, mats); verts[nm] = countVerts(lg); lod.addLevel(lg, k === 0 ? 0 : dist[nm] * sc); });
      inner.add(lod);
    }
    root.userData.casco = { variant: v, strap: strap, detail: detail, seed: seed, mats: mats, verts: verts, version: VERSION };
    root.userData.isCasco = true;
    return root;
  }

  /* quita los triángulos del casco viejo de mkSoldier (van fusionados con la cabeza) */
  function strip(head) {
    var n = 0, u = null, p = head;
    head.children.slice().forEach(function (m) {
      if (!m.isMesh || m.userData.isCasco || !m.geometry || !m.geometry.index || m.geometry.userData.sinCasco) return;
      var g = m.geometry, pa = g.attributes.position, ia = g.index, keep = [], bad = [], i;
      for (i = 0; i < pa.count; i++) { var x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); bad.push(y > .375 || Math.hypot(x, z) > .27);   /* .24 se comía las esquinas del cráneo (.240) y del pelo (.255) */ }
      for (i = 0; i < ia.count; i += 3) { var a = ia.getX(i), b = ia.getX(i + 1), c = ia.getX(i + 2); if (bad[a] && bad[b] && bad[c]) n++; else keep.push(a, b, c); }
      if (keep.length < ia.count) { g.setIndex(keep); g.computeBoundingSphere(); }
      g.userData.sinCasco = true;
    });
    while (p) { if (p.userData && p.userData.g20) { u = p.userData; break; } p = p.parent; }
    if (u) u.g20 = u.g20.filter(function (m) { if (m.parent === head) { head.remove(m); return false; } return true; });
    return n;
  }
  function fit(head, o) {
    o = o || {}; if (!head) return null;
    var old = head.userData && head.userData.casco; if (old && old.parent) old.parent.remove(old);
    var removed = o.strip === false ? 0 : strip(head), h = make(o);
    if (o.position) h.position.copy(o.position);
    head.add(h); head.userData = head.userData || {}; head.userData.casco = h; h.userData.casco.stripped = removed; return h;
  }
  function insignia(o) {
    o = o || {}; var A = new Acc(), g = new T.Group(); buildInsignia(A, new T.Matrix4(), { fine: !!o.fine, lod: o.lod || 'hi' });
    var geo = A.geo(); if (geo) { var m = new T.Mesh(geo, trimMats(true).brass); g.add(m); } return g;
  }
  function stats(o) {
    o = o || {}; var out = {}, vs = o.variant ? [vname(o.variant)] : Object.keys(VAR), prevRich = PC._rich;
    vs.forEach(function (v) { var h = make({ variant: v, detail: 2, strap: o.strap || 'down', seed: 1 }), c = h.userData.casco.verts; out[v] = { hi: c.hi, mid: c.mid, lo: c.lo }; });
    return out;
  }
  function dispose() {
    Object.keys(C.geo).forEach(function (k) { var g = C.geo[k]; if (g && g.dispose) g.dispose(); else if (g) { if (g.brass) g.brass.dispose(); if (g.soft) g.soft.dispose(); } });
    Object.keys(C.tex).forEach(function (k) { var t = C.tex[k]; if (t) { t.map.dispose(); t.normal.dispose(); t.rough.dispose(); } });
    Object.keys(C.mat).forEach(function (k) { var m = C.mat[k]; if (m.dispose) m.dispose(); else { m.brass.dispose(); m.soft.dispose(); } });
    if (C.cloth) C.cloth.dispose(); C = { geo: {}, tex: {}, mat: {}, cloth: null };
  }

  var PC = G.PRAGA_CASCO = {
    VERSION: VERSION, VARIANTS: Object.keys(VAR), detail: 2, texSize: 256,
    make: make, fit: fit, stats: stats, insignia: insignia, dispose: dispose,
    setDetail: function (n) { PC.detail = n | 0; },
    /* para depurar y para capturas: acceso a los textos y geometría base */
    _shell: shellGeo, _paint: paintSet, _anch: ANCH
  };
})(typeof window !== 'undefined' ? window : globalThis);
