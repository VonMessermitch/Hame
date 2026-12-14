/* ============================================================================
   UNIFORMES · Biblioteca de uniformes de Aethrion (Argentum, Zheng-Hua, Volskaya, Eisenmark 1899)
   recurso reutilizable: sólo necesita THREE r128 como global. Si el motor trae mkSoldier, crear() lo usa;
   si no (galería suelta), arma un esqueleto idéntico (mismos nombres y pivotes) para poder mostrar todo.
   ----------------------------------------------------------------------------------------------
   Todo cuelga de window.UNIFORMES. Primera misión que lo usa: «El Último Bastión de Sarmiento» (nivel 23, invierno 1899).

   API
     UNIFORMES.list(fac?)                 -> [{id, nombre, fac, ref, arma, unidad}]   (fac: 'arg'|'zh'|'vol'|'eis')
     UNIFORMES.get(id)                    -> ficha completa (colores, equipo, cabeza, arma, referencia del creador)
     UNIFORMES.vestir(sold, id, opts)     -> viste un soldado existente (mkSoldier o esqueleto propio). Devuelve sold.
     UNIFORMES.crear(id, opts)            -> Group listo: mkSoldier + uniforme + casco/gorra + equipo + arma. g.userData = esqueleto del motor
     UNIFORMES.personaje(nombre, opts)    -> personajes con nombre: rios sarmiento isabel keller quiroga lenz volkov gao
     UNIFORMES.PERSONAJES                 -> tabla de personajes (uniforme + rasgos fijos)
     UNIFORMES.ARMAS                      -> tabla por arma: hombreras, vivos, números de regimiento (datos reutilizables)
     UNIFORMES.arma(id, opts)             -> Mesh de arma suelta: fusil_arg fusil_zh carabina ametra lanzallamas pistola granada
                                             sable (Argentum) katana (Zheng-Hua) aserrada (zapador) lanza baston; filo emisivo azul
     UNIFORMES.empunar(sold, arma) / UNIFORMES.colgar(sold, arma, lado)  -> en la mano derecha / al cinto
     UNIFORMES.caballo(opts)              -> caballo blindado de catafracto {g, body, neck, head, legs} (mismos campos que mkHorse9: cavAnim sirve)
     UNIFORMES.montar(caballo, jinete)    -> sienta al jinete (mkSoldier vestido) sobre el caballo
     UNIFORMES.bandera(opts)              -> bandera en canvas con ondulación por shader. opts {pais:'arg'|'zh'|'vol'|'eis'|'arg_cab', w, h, alto, poste}
     UNIFORMES.lod(sold, camara?)         -> fuerza la actualización de nivel de detalle (se llama sola en cada render)
     UNIFORMES.stats(id, nivel?)          -> vértices/triángulos por nivel y por articulación
     UNIFORMES.medir(sold)                -> triángulos y draw calls reales de un soldado ya armado
     UNIFORMES.config                     -> {detail:2, nieve:0.35, cacheMax}; G.detail del motor manda si existe
     UNIFORMES.limpiar()                  -> libera geometrías en caché (al cambiar de misión)

   opts de vestir/crear
     seed        número: misma semilla = mismo soldado (anti-clones deterministas)
     detail      0|1|2 (por defecto G.detail del motor): 2 = alto+medio+bajo+mono, 1 = medio+bajo+mono, 0 = bajo+mono
     nieve       true/false (nieve en hombros, casco y mochila). Por defecto, al azar según config.nieve
     desgaste    0|1|2 (barro, roces). Por defecto, al azar
     arma        false = sin arma | id de arma | 'cinto'
     equipo      array de fichas extra o {sin:[fichas]} para quitar equipo opcional
     escala      altura relativa (por defecto .95-1.05 al azar)
     rostro      {piel, cara, pelo, barba} para fijar rasgos
     lod         false = sin cambio automático de nivel

   Costos (ver UNIFORMES.stats): una articulación = una malla fusionada por material. Un soldado = 1 material propio (clon),
   11 mallas articuladas + arma (1) + sombra (1). A distancia > 70 m pasa a UNA sola malla (modo mono: 1 draw call).
   Geometrías cacheadas por uniforme+variante+nivel: decenas de soldados comparten buffers.
   Canon: ver docs/SARMIENTO_1899.md §5. Argentum: sol de ocho puntas (nada de águilas). Zheng-Hua: estrella roja con dragón.
   ========================================================================== */
(function (W) {
  'use strict';
  var T = W.THREE;
  if (!T) { try { console.warn('[UNIFORMES] falta THREE'); } catch (e) { } return; }
  var VERSION = '1.0.0';
  var UN = { VERSION: VERSION, config: { detail: 2, nieve: 0.35, lodDist: [16, 38, 70] } };

  /* ------------------------------------------------------------------ utilidades */
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function hash3(x, y, z) { var h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
  function shade(c, k) { return (Math.min(255, ((c >> 16) & 255) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k); }
  function mixc(a, b, k) { return ((lerp((a >> 16) & 255, (b >> 16) & 255, k) | 0) << 16) | ((lerp((a >> 8) & 255, (b >> 8) & 255, k) | 0) << 8) | (lerp(a & 255, b & 255, k) | 0); }
  function pick(r, a) { return a[(r() * a.length) | 0]; }
  function detailNow() { try { if (typeof G !== 'undefined' && G && typeof G.detail === 'number') return clamp(G.detail | 0, 0, 2); } catch (e) { } return UN.config.detail; }
  var _e = new T.Euler(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(1, 1, 1);
  function mat(x, y, z, rx, ry, rz, sx, sy, sz) {
    _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e); _p.set(x || 0, y || 0, z || 0);
    _s.set(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz);
    return new T.Matrix4().compose(_p, _q, _s);
  }

  /* ------------------------------------------------------------------ acumulador de geometría (color por vértice, UV proyectada) */
  function Acc() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.base = null; this.dens = 2.4; this.seed = 1; this.k = 0; }
  var _v = new T.Vector3(), _n = new T.Vector3(), _col = new T.Color(), _nm = new T.Matrix3(), _m2 = new T.Matrix4();
  /* hex puede ser un número o f(x,y,z) -> número (camuflaje, malla, degradado) */
  Acc.prototype.add = function (g, hex, m4, jit) {
    if (!g.attributes.normal) g.computeVertexNormals();
    var pa = g.attributes.position, na = g.attributes.normal, ia = g.index, base = this.p.length / 3, i, d = this.dens, fn = typeof hex === 'function';
    if (this.base) { _m2.multiplyMatrices(this.base, m4); m4 = _m2; }
    _nm.getNormalMatrix(m4);
    var j = jit === undefined ? .05 : jit, k = 1 + (hash3(this.seed + (this.k++) * 7.13, 3.1, 9.7) - .5) * 2 * j;
    if (!fn) _col.setHex(hex);
    for (i = 0; i < pa.count; i++) {
      _v.fromBufferAttribute(pa, i).applyMatrix4(m4); _n.fromBufferAttribute(na, i).applyMatrix3(_nm).normalize();
      this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z);
      if (fn) _col.setHex(hex(_v.x, _v.y, _v.z));
      this.c.push(Math.min(1, _col.r * k), Math.min(1, _col.g * k), Math.min(1, _col.b * k));
      var ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
      if (ay >= ax && ay >= az) this.u.push(_v.x * d, _v.z * d); else if (ax >= az) this.u.push(_v.z * d, _v.y * d); else this.u.push(_v.x * d, _v.y * d);
    }
    if (ia) for (i = 0; i < ia.count; i++) this.i.push(base + ia.getX(i)); else for (i = 0; i < pa.count; i++) this.i.push(base + i);
    g.dispose(); return this;
  };
  Acc.prototype.box = function (w, h, d, hex, x, y, z, rx, ry, rz, jit) { return this.add(new T.BoxGeometry(w, h, d), hex, mat(x, y, z, rx, ry, rz), jit); };
  Acc.prototype.cyl = function (rt, rb, h, seg, hex, x, y, z, rx, ry, rz, sx, sz, jit) { return this.add(new T.CylinderGeometry(rt, rb, h, seg || 8, 1), hex, mat(x, y, z, rx, ry, rz, sx || 1, 1, sz || 1), jit); };
  Acc.prototype.sph = function (r, seg, hex, x, y, z, sx, sy, sz, rx, ry, rz) { return this.add(new T.SphereGeometry(r, seg || 8, Math.max(3, (seg || 8) >> 1)), hex, mat(x, y, z, rx, ry, rz, sx || 1, sy || sx || 1, sz || sx || 1)); };
  Acc.prototype.dome = function (r, seg, hex, x, y, z, sx, sy, sz) { return this.add(new T.SphereGeometry(r, seg || 10, Math.max(3, (seg || 10) >> 2), 0, 6.2832, 0, 1.5708), hex, mat(x, y, z, 0, 0, 0, sx || 1, sy || sx || 1, sz || sx || 1)); };
  Acc.prototype.cone = function (r, h, seg, hex, x, y, z, rx, ry, rz) { return this.add(new T.ConeGeometry(r, h, seg || 6, 1), hex, mat(x, y, z, rx, ry, rz)); };
  Acc.prototype.tor = function (R, r, rs, ts, hex, x, y, z, rx, ry, rz, arc, sx, sy, sz) { return this.add(new T.TorusGeometry(R, r, rs || 5, ts || 12, arc || 6.2832), hex, mat(x, y, z, rx, ry, rz, sx, sy, sz)); };
  /* transforma todo lo que se agregue dentro de fn (emblemas sobre superficies inclinadas, espejos) */
  Acc.prototype.sub = function (x, y, z, rx, ry, rz, sx, sy, sz, fn) {
    var old = this.base, m = mat(x, y, z, rx, ry, rz, sx, sy, sz); this.base = old ? new T.Matrix4().multiplyMatrices(old, m) : m; fn(this); this.base = old; return this;
  };
  Acc.prototype.geo = function () {
    if (!this.p.length) return null;
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.p.length / 3 > 65000 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); return g;
  };
  Acc.prototype.count = function () { return this.p.length / 3; };
  /* mezcla con otro acumulador aplicando una matriz (modo mono) */
  Acc.prototype.merge = function (o, m4) {
    var base = this.p.length / 3, i, nm = new T.Matrix3().getNormalMatrix(m4);
    for (i = 0; i < o.p.length; i += 3) { _v.set(o.p[i], o.p[i + 1], o.p[i + 2]).applyMatrix4(m4); this.p.push(_v.x, _v.y, _v.z); _n.set(o.n[i], o.n[i + 1], o.n[i + 2]).applyMatrix3(nm).normalize(); this.n.push(_n.x, _n.y, _n.z); }
    for (i = 0; i < o.c.length; i++) this.c.push(o.c[i]); for (i = 0; i < o.u.length; i++) this.u.push(o.u[i]); for (i = 0; i < o.i.length; i++) this.i.push(base + o.i[i]); return this;
  };
  /* barro por altura local */
  Acc.prototype.mud = function (y0, y1, amt, hex, seed) {
    var i, n = this.p.length / 3, m = new T.Color(hex || 0x4a3a28), a, b;
    for (i = 0; i < n; i++) {
      var y = this.p[i * 3 + 1]; a = clamp((y1 - y) / (y1 - y0), 0, 1); a = a * a * amt * (.55 + hash3(this.p[i * 3] * 41 + (seed || 0), y * 37, this.p[i * 3 + 2] * 29) * .9); a = clamp(a, 0, .8);
      this.c[i * 3] += (m.r - this.c[i * 3]) * a; this.c[i * 3 + 1] += (m.g - this.c[i * 3 + 1]) * a; this.c[i * 3 + 2] += (m.b - this.c[i * 3 + 2]) * a;
    }
    return this;
  };

  /* ------------------------------------------------------------------ superficies de revolución y lofts */
  /* orienta las normales hacia afuera del centro del volumen (cascos, lofts, cualquier forma casi convexa) */
  function orient(g) {
    var pa = g.attributes.position, na = g.attributes.normal, n = pa.count, i, cx = 0, cy = 0, cz = 0, s = 0;
    g.computeBoundingBox(); var bb = g.boundingBox; cx = (bb.min.x + bb.max.x) / 2; cy = (bb.min.y + bb.max.y) / 2; cz = (bb.min.z + bb.max.z) / 2;
    for (i = 0; i < n; i++) s += (pa.getX(i) - cx) * na.getX(i) + (pa.getZ(i) - cz) * na.getZ(i) + (pa.getY(i) - cy) * na.getY(i) * .3;
    if (s < 0) {
      var ix = g.index; for (i = 0; i < ix.count; i += 3) { var t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); }
      for (i = 0; i < n; i++) na.setXYZ(i, -na.getX(i), -na.getY(i), -na.getZ(i));
    }
    return g;
  }
  /* loft superelíptico a lo largo de Y. secs: [{y, a, b, x, z, e}]; e = exponente (2 = elipse, 4 = caja redondeada) */
  function loft(secs, seg, e0, capTop, capBot) {
    var R = secs.length, pos = [], idx = [], i, j, th, ct, st, s, e;
    seg = seg || 10;
    for (j = 0; j < R; j++) {
      s = secs[j]; e = s.e || e0 || 2.6;
      for (i = 0; i <= seg; i++) {
        th = i / seg * 6.2832; ct = Math.cos(th); st = Math.sin(th);
        pos.push((s.x || 0) + s.a * (ct < 0 ? -1 : 1) * Math.pow(Math.abs(ct), 2 / e), s.y, (s.z || 0) + s.b * (st < 0 ? -1 : 1) * Math.pow(Math.abs(st), 2 / e));
      }
    }
    for (j = 0; j < R - 1; j++) for (i = 0; i < seg; i++) { var a = j * (seg + 1) + i, b = (j + 1) * (seg + 1) + i; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    function cap(jr) { var base = pos.length / 3, s2 = secs[jr], k; pos.push(s2.x || 0, s2.y, s2.z || 0); for (k = 0; k <= seg; k++) { var o3 = (jr * (seg + 1) + k) * 3; pos.push(pos[o3], pos[o3 + 1], pos[o3 + 2]); } for (k = 0; k < seg; k++) idx.push(base, base + 1 + k, base + 2 + k); }
    if (capTop) cap(R - 1); if (capBot) cap(0);
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return orient(g);
  }
  /* revolución: perfil [[r,y],...] de abajo hacia arriba */
  function lathe(prof, seg) { var g = new T.LatheGeometry(prof.map(function (p) { return new T.Vector2(p[0], p[1]); }), seg || 12); return orient(g); }
  Acc.prototype.loft = function (secs, seg, e, hex, capT, capB, x, y, z, rx, ry, rz) { return this.add(loft(secs, seg, e, capT, capB), hex, mat(x, y, z, rx, ry, rz), .03); };
  Acc.prototype.lathe = function (prof, seg, hex, x, y, z, sx, sy, sz, rx, ry, rz) { return this.add(lathe(prof, seg), hex, mat(x, y, z, rx, ry, rz, sx || 1, sy || 1, sz || 1), .03); };
  /* correa plana siguiendo puntos [x,y,z] apoyada en una superficie de normal nrm */
  Acc.prototype.strap = function (pts, w, t, hex, nrm, jit) {
    var i, a, b, d = new T.Vector3(), up = new T.Vector3(), xa = new T.Vector3(), za = new T.Vector3(), m = new T.Matrix4(), c = new T.Vector3(), L;
    for (i = 0; i < pts.length - 1; i++) {
      a = pts[i]; b = pts[i + 1]; d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); L = d.length(); if (L < 1e-5) continue; d.normalize();
      za.set(nrm ? nrm[0] : 0, nrm ? nrm[1] : 0, nrm ? nrm[2] : 1); if (nrm && typeof nrm === 'function') za.copy(nrm(a, b));
      xa.crossVectors(d, za).normalize(); za.crossVectors(xa, d).normalize();
      m.makeBasis(xa, d, za); c.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.setPosition(c);
      var g = new T.BoxGeometry(w, L * 1.06, t); this.add(g, hex, m, jit === undefined ? .04 : jit);
    }
    return this;
  };
  /* cordón: cilindros finos siguiendo puntos */
  Acc.prototype.cord = function (pts, r, hex, seg) {
    var i, a, b, d = new T.Vector3(), m = new T.Matrix4(), c = new T.Vector3(), L, q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
    for (i = 0; i < pts.length - 1; i++) {
      a = pts[i]; b = pts[i + 1]; d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); L = d.length(); if (L < 1e-5) continue; d.normalize();
      q.setFromUnitVectors(Y, d); c.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.compose(c, q, new T.Vector3(1, 1, 1));
      this.add(new T.CylinderGeometry(r, r, L * 1.05, seg || 5, 1), hex, m, .02);
    }
    return this;
  };
  /* curva suave (Catmull-Rom) a puntos densos */
  function curve(pts, n) {
    var c = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })), out = [], i;
    for (i = 0; i <= n; i++) { var v = c.getPoint(i / n); out.push([v.x, v.y, v.z]); } return out;
  }
  /* dígitos 3x5 hechos con cajitas (números de regimiento) */
  var GL = { '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111' };
  Acc.prototype.num = function (txt, x, y, z, sz, hex, rx, ry, rz) {
    var s = String(txt), n = s.length, self = this, w = sz * 4 * n;
    this.sub(x, y, z, rx, ry, rz, 1, 1, 1, function () {
      for (var k = 0; k < n; k++) { var gl = GL[s.charAt(k)]; if (!gl) continue; for (var j = 0; j < 15; j++) if (gl.charAt(j) === '1') self.box(sz, sz, sz * .5, hex, -w / 2 + sz * 2 + k * sz * 4 + (j % 3 - 1) * sz, (2 - ((j / 3) | 0)) * sz, 0, 0, 0, 0, 0); }
    });
    return this;
  };
  /* estrella de n puntas extruida (centrada, mirando +z) */
  var STAR_CACHE = {};
  function starGeo(n, R, r, depth) {
    var k = n + '|' + R + '|' + r + '|' + depth; if (STAR_CACHE[k]) return STAR_CACHE[k].clone();
    var sh = new T.Shape(), i; for (i = 0; i < n * 2; i++) { var a = i / (n * 2) * 6.2832 + 1.5708, rr = i % 2 ? r : R; if (i) sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    sh.closePath(); var g = new T.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); STAR_CACHE[k] = g; return g.clone();
  }
  Acc.prototype.star = function (n, R, r, depth, hex, x, y, z, rx, ry, rz) { return this.add(starGeo(n, R, r, depth), hex, mat(x, y, z, rx, ry, rz), .02); };
  /* sol de ocho puntas de Argentum (nada de águilas): disco + 8 rayos rectos y 8 ondulados más cortos; mira a +z */
  Acc.prototype.sol8 = function (R, hex, x, y, z, rx, ry, rz, lo) {
    var self = this;
    this.sub(x, y, z, rx, ry, rz, 1, 1, 1, function () {
      self.cyl(R * .5, R * .5, R * .12, lo ? 6 : 10, hex, 0, 0, 0, 1.5708, 0, 0);
      for (var k = 0; k < 8; k++) { var a = k / 8 * 6.2832; self.cone(R * .15, R * .62, 3, hex, Math.cos(a) * R * .72, Math.sin(a) * R * .72, 0, 0, 0, a - 1.5708); }
    });
    return this;
  };
  /* estrella roja de Zheng-Hua con dragón dorado (trazo en S) */
  Acc.prototype.zhEmblema = function (R, red, gold, x, y, z, rx, ry, rz, lo) {
    var self = this;
    this.sub(x, y, z, rx, ry, rz, 1, 1, 1, function () {
      self.star(5, R, R * .42, R * .14, red, 0, 0, 0);
      if (!lo) { var pts = curve([[-.5, -.35, 1], [-.15, -.05, 1], [.1, -.28, 1], [.45, .1, 1], [.15, .35, 1]], 8).map(function (p) { return [p[0] * R * .6, p[1] * R * .6, R * .1]; }); self.cord(pts, R * .05, gold, 4); self.sph(R * .09, 5, gold, pts[8][0], pts[8][1], R * .1); }
    });
    return this;
  };

  /* ------------------------------------------------------------------ paleta (SM.PAL manda cuando existe) */
  var SMP = (W.SM && W.SM.PAL) || {};
  var PAL = {
    verde: SMP.arg ? SMP.arg.guerrera : 0x3f524a, celeste: SMP.arg ? SMP.arg.vivo : 0x4f86c6, estuario: SMP.arg ? SMP.arg.estuario : 0x27384d, plata: SMP.arg ? SMP.arg.plata : 0xd6dfe8,
    cuero: 0x6a3c20, cueroOsc: 0x3e2414, cuero2: 0x4f2e18, latonA: 0xb08a3a, acero: 0x4e5648, aceroClaro: 0x8a9096, bota: 0x241812, guante: 0x3a2a20, lona: 0x8a8460, lonaOsc: 0x6a6a4c,
    nocheArt: SMP.arg_art ? SMP.arg_art.guerrera : 0x1c2436, rojoArt: SMP.arg_art ? SMP.arg_art.vivo : 0xa8242a, negroCab: 0x15161a, gorroCab: 0xa8242a,
    gris: SMP.arg_exp ? SMP.arg_exp.guerrera : 0x8c8f86, caqui: SMP.arg_exp ? SMP.arg_exp.pantalon : 0xa48a5a, salacot: SMP.arg_exp ? SMP.arg_exp.salacot : 0xcdbb8e,
    zhMarron: SMP.zh ? SMP.zh.guerrera : 0x5a3a26, granate: SMP.zh ? SMP.zh.vivo : 0x7a1e2a, zhPant: SMP.zh ? SMP.zh.pantalon : 0x5f7184, zhRojo: SMP.zh ? SMP.zh.estrella : 0xc8322a, zhCasco: SMP.zh ? SMP.zh.casco : 0x4e5a3c,
    marAzul: SMP.zh_mar ? SMP.zh_mar.blusa : 0x2a3466, marCuello: SMP.zh_mar ? SMP.zh_mar.cuello : 0x4f6fc8, blanco: 0xeeeeee, marChaleco: SMP.zh_mar ? SMP.zh_mar.chaleco : 0x5c5e44, oro: 0xc8a030,
    camo: SMP.zh_caz ? SMP.zh_caz.camo : [0x6a6a38, 0x3e4a2a, 0xa08a48], peto: SMP.zh_caz ? SMP.zh_caz.peto : 0xc8c2b0, rojoCaz: SMP.zh_caz ? SMP.zh_caz.rojo : 0x8a2420, cazPant: SMP.zh_caz ? SMP.zh_caz.pantalon : 0x2c3448,
    nieve: 0xe4e9ee, aether: SMP.aether || 0x9ad8ff,
    hech: 0x404a56, hechCasco: 0x3a4148, burdeos: 0x7a1a24, ocre: 0xc9a23a,                      /* Eisenmark */
    vol: 0x4a4a3e, volSolapa: 0xa02a2a, volNegro: 0x1c1c20, madera: 0x5a3a22, negro: 0x16161a, cuero3: 0x2a1a10, hueso: 0xe6dcc8, habito: 0x181a24, azul: 0x1f3fa8
  };
  UN.PAL = PAL;

  /* ------------------------------------------------------------------ TABLA por arma: hombreras, vivos y números (reutilizable) */
  /* campo = color del paño; vivo = filete; num = número de regimiento/batallón; borde = galón de la hombrera; emb = emblema de la gorguera */
  UN.ARMAS = {
    linea: { n: 'Infantería de línea (9.º de Línea)', fac: 'arg', campo: PAL.verde, vivo: PAL.celeste, num: '9', hombrera: 'tira', borde: PAL.celeste },
    alpino: { n: 'Cuerpo Alpino de San Miguel', fac: 'arg', campo: PAL.verde, vivo: PAL.celeste, num: '7', hombrera: 'tira', borde: PAL.plata },
    caballeria: { n: 'Caballería «Santo Jorge»', fac: 'arg', campo: PAL.negroCab, vivo: PAL.plata, num: '2', hombrera: 'cordon', borde: PAL.plata },
    explorador: { n: 'Exploradores Australes', fac: 'arg', campo: PAL.gris, vivo: PAL.caqui, num: '5', hombrera: 'tira', borde: PAL.caqui },
    zapador: { n: 'Zapadores de Argentum', fac: 'arg', campo: PAL.verde, vivo: 0x1a1a1e, num: '1', hombrera: 'tira', borde: PAL.latonA },
    artilleria: { n: 'Artillería de la Fe', fac: 'arg', campo: PAL.nocheArt, vivo: PAL.rojoArt, num: '3', hombrera: 'trenzada', borde: PAL.plata },
    elite: { n: 'Guardia Embozada «Sol de Hierro» (élite)', fac: 'arg', campo: PAL.estuario, vivo: PAL.oro, num: '', hombrera: 'trenzada', borde: PAL.oro, faja: PAL.celeste, lamela: PAL.cuero },
    antidraco: { n: 'Sección Antidracónica «Escama de Hierro»', fac: 'arg', campo: PAL.verde, vivo: PAL.azul, num: '8', hombrera: 'tira', borde: PAL.azul },
    ametrallador: { n: 'Ametralladores', fac: 'arg', campo: PAL.verde, vivo: 0xd8c040, num: '4', hombrera: 'tira', borde: 0xd8c040 },
    santeros: { n: 'Santeros y Orden de la Cruz', fac: 'arg', campo: PAL.habito, vivo: PAL.blanco, num: '', hombrera: 'ninguna', borde: PAL.blanco },
    estado_mayor: { n: 'Estado Mayor de Argentum', fac: 'arg', campo: PAL.estuario, vivo: PAL.plata, num: '', hombrera: 'trenzada', borde: PAL.oro },
    zh_infanteria: { n: '7.º Ejército de la Gran Muralla', fac: 'zh', campo: PAL.zhMarron, vivo: PAL.granate, num: '7', hombrera: 'tira', borde: PAL.granate },
    zh_marina: { n: 'Infantería de Marina del Mar Oriental', fac: 'zh', campo: PAL.marAzul, vivo: PAL.blanco, num: '', hombrera: 'ninguna', borde: PAL.blanco },
    zh_elite: { n: 'Infantería de élite (Qipao)', fac: 'zh', campo: 0x6a1c24, vivo: PAL.oro, num: '', hombrera: 'ninguna', borde: PAL.oro },
    zh_cazadragones: { n: 'Cazadragones «Escama Roja»', fac: 'zh', campo: PAL.camo[0], vivo: PAL.rojoCaz, num: '', hombrera: 'ninguna', borde: PAL.rojoCaz },
    zh_dragones: { n: '1.ª División de Dragones Celestiales', fac: 'zh', campo: 0x2a2e3a, vivo: PAL.oro, num: '1', hombrera: 'ninguna', borde: PAL.oro },
    zh_guardia: { n: 'Guardia del Emperador', fac: 'zh', campo: 0x6a1418, vivo: PAL.oro, num: '', hombrera: 'ninguna', borde: PAL.oro },
    zh_monjes: { n: 'Monjes Guerreros', fac: 'zh', campo: 0xb8741c, vivo: 0x6a1c24, num: '', hombrera: 'ninguna', borde: PAL.oro },
    zh_estado_mayor: { n: 'Estado Mayor de la Operación', fac: 'zh', campo: PAL.zhMarron, vivo: PAL.granate, num: '', hombrera: 'trenzada', borde: PAL.oro },
    vol: { n: 'Voluntarios volskayanos', fac: 'vol', campo: PAL.vol, vivo: PAL.volSolapa, num: '', hombrera: 'tira', borde: PAL.volSolapa },
    eis: { n: 'Misión militar de Eisenmark', fac: 'eis', campo: PAL.hech, vivo: PAL.burdeos, num: '', hombrera: 'trenzada', borde: PAL.ocre }
  };
  UN.vivos = function (arma) { return UN.ARMAS[arma] || null; };
  /* rangos: n galones/estrellas sobre la hombrera */
  UN.RANGOS = { soldado: 0, cabo: 1, sargento: 2, subteniente: 1, teniente: 2, capitan: 3, mayor: 1, coronel: 3, general: 4 };

  /* ================================================================== CATÁLOGO
     Cada ficha describe el uniforme; los constructores (más abajo) la interpretan.
       sil     silueta del cuerpo: tunica capote chaqueta dolman blusa qipao habito lamelar
       leg     recto | bombacha | jinete          boot  alta | media | baja | sandalia      pol  color de polainas (o null)
       falda   {len, col} faldón largo sobre las piernas (capote, hábito, qipao)
       cuello  alto | marinero | mandarin | solapas | cuello_abierto      cu = {col, num}
       head    casco/gorra: stahl funda gorra_plato chaco salacot husar kepi zh_casco zh_gorra marino conico yelmo_lam yelmo_catafracto
               cuero_vuelo velo capucha sombrero_ala gorra_vol gorra_tanque ninguno
       eq      fichas de equipo (ver EQ). Las marcadas con ? son opcionales y se sortean por soldado (anti-clones).
       gun     arma en mano (ver armas) · cinto = arma colgada
       piel    juego de tonos: lat eu zh · sex m|f
     ===================================================================== */
  var SK = { lat: [0xd2a679, 0xc8986a, 0xb88a5e, 0xdcb48a, 0xa87850], eu: [0xe6bf9a, 0xdcb08a, 0xd2a679, 0xefcfae, 0xc8986a], zh: [0xe0bc90, 0xd8b080, 0xcfa478, 0xe6c8a0, 0xc89c70] };
  var HAIR = { oscuro: [0x1a1410, 0x2a1c12, 0x3a2616, 0x4a3420], mixto: [0x2a1c12, 0x4a3420, 0x6a5030, 0x8a7a6a, 0x1a1410], canoso: [0xb8b4aa, 0x9a968c, 0xd8d4ca], rubio: [0x8a6a3a, 0xa88a50, 0x6a5030], negro: [0x0e0c0c, 0x16120e, 0x1c1814] };
  var CAT = {};
  function S(id, o) { o.id = id; o.sil = o.sil || 'tunica'; o.leg = o.leg || 'recto'; o.boot = o.boot || 'alta'; o.sex = o.sex || 'm'; o.piel = o.piel || 'lat'; o.pelo = o.pelo || 'mixto'; o.eq = o.eq || []; o.cuello = o.cuello || 'alto'; o.cu = o.cu || {}; o.rank = o.rank || 0; CAT[id] = o; return o; }
  var C = PAL;

  /* ---------------- ARGENTUM ---------------- */
  S('arg_linea_1899', {
    nombre: 'Infante del 9.º de Línea (marcha 1899)', fac: 'arg', ref: '10 (equipo) + 01 (corte)', arma: 'linea', rol: 'infanteria', unidad: 'Regimiento 9.º de Línea',
    c: { coat: C.verde, vivo: C.celeste, pants: shade(C.verde, .95), boot: C.bota, leather: C.cuero, glove: C.guante, metal: C.latonA, hat: 0x7a7a66, pack: C.cuero2 },
    leg: 'bombacha', pol: C.lona, cu: { col: C.celeste, num: '9' }, head: 'funda', headC: 0x74745e,
    eq: ['cruzado', 'cinto', 'cart2', 'canteen', 'mochila', 'pala', 'bayo', 'hombreras', 'botones', 'manta?', 'bolsa_pan?', 'granada?'], gun: 'fusil_arg'
  });
  S('arg_granadero', {
    nombre: 'Alpino de San Miguel (granadero de montaña)', fac: 'arg', ref: '01', arma: 'alpino', rol: 'asalto', unidad: 'Cuerpo Alpino de San Miguel',
    c: { coat: C.verde, vivo: C.celeste, pants: shade(C.verde, .92), boot: C.bota, leather: C.cuero, glove: C.guante, metal: C.latonA, hat: 0x3c4438, pack: 0x4a3a28 },
    leg: 'bombacha', pol: 0x8a8460, cu: { col: C.celeste, num: '7' }, head: 'stahl', headC: 0x3c4438,
    eq: ['cruzado', 'cinto', 'cart2', 'canteen', 'botones', 'hombreras', 'vivo_manga', 'granada', 'mochila_alpina?', 'bufanda?'], gun: 'fusil_arg'
  });
  S('arg_oficial', {
    nombre: 'Oficial de Argentum (campaña)', fac: 'arg', ref: '02', arma: 'linea', rol: 'oficial', unidad: 'Estado Mayor de Línea',
    c: { coat: shade(C.verde, 1.05), vivo: C.celeste, pants: shade(C.verde, .9), boot: 0x1a120c, leather: 0x4a2a16, glove: 0x6a5a4a, metal: C.latonA, hat: shade(C.verde, 1.02) },
    leg: 'jinete', boot: 'alta', cu: { col: C.celeste, num: '' }, head: 'gorra_plato', headC: shade(C.verde, 1.02), rank: 2,
    eq: ['cinto', 'sambrowne', 'cart2', 'pistolera', 'prism?', 'mapas?', 'botones', 'hombreras', 'guantes_mano?'], gun: 'cinto_sable', sable: true, faces: [0, 1, 1, 5, 2]
  });
  S('arg_antidraco', {
    nombre: 'Antidracónico «Escama de Hierro»', fac: 'arg', ref: '03', arma: 'antidraco', rol: 'antidraco', unidad: 'Sección Antidracónica «Escama de Hierro»',
    c: { coat: shade(C.verde, .9), vivo: C.azul, pants: shade(C.verde, .85), boot: 0x3a2214, leather: 0x6a3a1e, glove: C.guante, metal: 0x6a6e6a, hat: 0x4a4c46, escama: 0x5a5e5c, malla: 0x7a7e80 },
    leg: 'bombacha', cu: { col: C.azul, num: '8' }, head: 'stahl_remache', headC: 0x4a4c46, boot: 'alta',
    eq: ['escamas', 'cofia', 'mascara', 'cruzado', 'cinto', 'cart3', 'brazaletes', 'rodilleras', 'botas_correas', 'granada_mango', 'hombreras', 'vivo_manga'], gun: 'fusil_arg'
  });
  S('arg_artillero', {
    nombre: 'Artillero de la Fe (campaña)', fac: 'arg', ref: '06 (colores) + 10', arma: 'artilleria', rol: 'artillero', unidad: 'Artillería de la Fe',
    c: { coat: C.verde, vivo: C.rojoArt, pants: C.nocheArt, boot: C.bota, leather: C.cuero, glove: C.guante, metal: C.latonA, hat: 0x7a7a66 },
    leg: 'recto', boot: 'media', pol: null, cu: { col: C.rojoArt, num: '3' }, head: 'funda', headC: 0x74745e,
    eq: ['cinto', 'cart2', 'canteen', 'bolsa_pan', 'botones', 'hombreras', 'guantes_cuero', 'delantal?'], gun: 'fusil_arg'
  });
  S('arg_artillero_gala', {
    nombre: 'Artillero de la Fe (uniforme de gala)', fac: 'arg', ref: '06', arma: 'artilleria', rol: 'artillero', unidad: 'Artillería de la Fe · gala',
    c: { coat: C.nocheArt, vivo: C.rojoArt, pants: shade(C.nocheArt, .75), boot: 0x101014, leather: 0xe8e8e8, glove: 0xe0e0e0, metal: C.plata, hat: C.nocheArt },
    leg: 'recto', boot: 'baja', cu: { col: C.rojoArt, num: '' }, head: 'kepi', headC: C.nocheArt,
    eq: ['cinto_blanco', 'aiguillette', 'botones_plata', 'hombreras', 'puños_rojos', 'vivo_frente', 'guantes_blancos'], gun: 'cinto_sable', sable: true, faces: [1, 1, 5, 5, 0]
  });
  S('arg_explorador', {
    nombre: 'Explorador Austral', fac: 'arg', ref: '08', arma: 'explorador', rol: 'explorador', unidad: 'Exploradores Australes',
    c: { coat: C.gris, vivo: C.caqui, pants: C.caqui, boot: 0x3a2a1a, leather: 0x6a4a2a, glove: 0x5a4a3a, metal: C.latonA, hat: C.salacot, pol: 0x8a7a52 },
    leg: 'bombacha', pol: 0x8a7a52, boot: 'media', cu: { col: C.caqui, num: '5' }, cuello: 'cuello_abierto', head: 'salacot', headC: C.salacot,
    eq: ['cruzado', 'cinto', 'cart2', 'canteen', 'prism?', 'mochila_ligera', 'bolsillos', 'botones'], gun: 'carabina'
  });
  S('arg_zapador', {
    nombre: 'Zapador (lanzallamas y aserrada)', fac: 'arg', ref: '11', arma: 'zapador', rol: 'zapador', unidad: 'Zapadores de Argentum',
    c: { coat: C.verde, vivo: 0x1a1a1e, pants: shade(C.verde, .8), boot: 0x2a1a10, leather: 0x4a2e1a, glove: 0x5a4a38, metal: 0x6a6e70, hat: 0x3c4438 },
    leg: 'bombacha', pol: 0x5a5440, boot: 'alta', cu: { col: 0x1a1a1e, num: '1' }, head: 'stahl', headC: 0x3c4438,
    eq: ['cinto', 'tanques', 'herramientas', 'rodilleras', 'guantes_cuero', 'mascara_cuello?', 'hombreras', 'botones', 'delantal'], gun: 'lanzallamas'
  });
  S('arg_ametrallador', {
    nombre: 'Ametrallador ligero', fac: 'arg', ref: '11', arma: 'ametrallador', rol: 'ametrallador', unidad: 'Ametralladoras · Regimiento 9.º',
    c: { coat: C.verde, vivo: 0xd8c040, pants: shade(C.verde, .9), boot: C.bota, leather: C.cuero, glove: C.guante, metal: 0x5a5e60, hat: 0x3c4438 },
    leg: 'bombacha', pol: C.lona, cu: { col: 0xd8c040, num: '4' }, head: 'stahl', headC: 0x3c4438,
    eq: ['cinto', 'cintas_mg', 'cajas_mun', 'canteen', 'cart2', 'rodilleras', 'hombreras', 'botones'], gun: 'ametra'
  });
  S('arg_catafracto', {
    nombre: 'Catafracto de «Santo Jorge» (jinete con coraza)', fac: 'arg', ref: 'lámina 00 + 18', arma: 'caballeria', rol: 'caballeria', unidad: 'Caballería «Santo Jorge»',
    c: { coat: C.negroCab, vivo: C.plata, pants: C.negroCab, boot: 0x14100c, leather: 0x2a1a10, glove: 0x2a2220, metal: 0x8a9096, hat: 0x7a8086, tabardo: C.celeste },
    sil: 'coraza', leg: 'jinete', boot: 'alta', cu: { col: C.plata, num: '2' }, cuello: 'cuello_abierto', head: 'yelmo_catafracto', headC: 0x7a8086,
    eq: ['coraza', 'tabardo', 'hombreras_placa', 'cinto', 'espuelas'], gun: 'sable', sable: true
  });
  S('arg_husar_gala', {
    nombre: 'Húsar de «Santo Jorge» (gala)', fac: 'arg', ref: '18', arma: 'caballeria', rol: 'caballeria', unidad: 'Caballería «Santo Jorge» · gala',
    c: { coat: C.negroCab, vivo: C.plata, pants: C.negroCab, boot: 0x0e0c0a, leather: 0x1a1210, glove: 0xe0e0e0, metal: C.plata, hat: C.negroCab, gorro: C.gorroCab },
    sil: 'dolman', leg: 'jinete', boot: 'alta', cu: { col: C.plata, num: '' }, cuello: 'alto', head: 'husar', headC: C.negroCab,
    eq: ['alamares', 'cinto_plata', 'cordon_hombro', 'hombreras', 'guantes_blancos', 'sabretache'], gun: 'cinto_sable', sable: true, faces: [1, 5, 5, 1, 0]
  });
  S('arg_santero', {
    nombre: 'Santero (capellán de campaña)', fac: 'arg', ref: 'lámina 00', arma: 'santeros', rol: 'capellan', unidad: 'Santeros y Orden de la Cruz',
    c: { coat: C.habito, vivo: 0xe8e4d8, pants: C.habito, boot: 0x1a1210, leather: 0x2a1a10, glove: 0, metal: C.oro, hat: 0x101014 },
    sil: 'habito', leg: 'recto', boot: 'baja', cuello: 'alto', cu: { col: 0xeeeeee }, head: 'ninguno', falda: { len: .9, col: C.habito },
    eq: ['cruz_pecho', 'rosario', 'cinto_cuerda', 'estola', 'biblia'], gun: null, faces: [0, 2, 3, 4]
  });
  S('arg_isabel', {
    nombre: 'Hermana Isabel de Valdés (Orden de la Cruz)', fac: 'arg', ref: 'lámina 00', arma: 'santeros', rol: 'capellan', unidad: 'Orden de la Cruz', sex: 'f',
    c: { coat: 0x1a2030, vivo: 0xeeeeee, pants: 0x1a2030, boot: 0x1a1210, leather: 0x2a1a10, glove: 0, metal: C.oro, hat: 0x1a2030 },
    sil: 'habito', leg: 'recto', boot: 'baja', cuello: 'alto', cu: { col: 0xeeeeee }, head: 'velo', falda: { len: .92, col: 0x1a2030 }, piel: 'eu', pelo: 'oscuro',
    eq: ['cruz_pecho', 'cruz_gran', 'rosario', 'cinto_cuerda', 'escapulario'], gun: null
  });
  /* Guardia Embozada «Sol de Hierro»: élite de Argentum (ver docs/ARGENTUM_ELITE.md). Paño estuario casi negro, vivos oro, faja celeste,
     coraza laminar de cuero, embozo de paño negro, casco de acero pavonado con el sol de ocho rayos. Tres variantes de rol. */
  S('arg_elite', {
    nombre: 'Embozado del Sol de Hierro (asalto)', fac: 'arg', ref: 'argentum_elite 01-04', arma: 'elite', rol: 'asalto', unidad: 'Guardia Embozada «Sol de Hierro»',
    c: { coat: shade(C.estuario, .72), vivo: C.oro, pants: shade(C.estuario, .6), boot: 0x14100c, leather: C.cuero, glove: 0x141418, metal: C.latonA, hat: 0x1c2230, lamela: C.cuero, faja: C.celeste, embozo: C.negroCab },
    leg: 'bombacha', boot: 'alta', cu: { col: C.oro, num: '' }, head: 'stahl', headC: 0x1c2230,
    eq: ['lamelar_arg', 'faja_celeste', 'embozo', 'cruzado', 'cinto', 'cart2', 'vivo_manga', 'hombreras', 'brazaletes', 'granada?'], gun: 'fusil_arg', faces: [0]
  });
  S('arg_elite_sable', {
    nombre: 'Embozado del Sol de Hierro (sable y revólver)', fac: 'arg', ref: 'argentum_elite 01-02', arma: 'elite', rol: 'asalto_cqb', unidad: 'Guardia Embozada «Sol de Hierro»',
    c: { coat: shade(C.estuario, .72), vivo: C.oro, pants: shade(C.estuario, .6), boot: 0x14100c, leather: C.cuero, glove: 0x141418, metal: C.latonA, hat: 0x1c2230, lamela: shade(C.negroCab, 1.4), faja: C.celeste, embozo: C.negroCab },
    leg: 'jinete', boot: 'alta', cu: { col: C.oro, num: '' }, head: 'stahl', headC: 0x1c2230,
    eq: ['lamelar_arg', 'faja_celeste', 'embozo', 'cinto', 'pistolera', 'vivo_manga', 'hombreras', 'brazaletes'], gun: 'cinto_sable', sable: true, faces: [0]
  });
  S('arg_elite_oficial', {
    nombre: 'Capitán del Sol de Hierro (alamares de oro)', fac: 'arg', ref: 'argentum_elite 03', arma: 'elite', rol: 'oficial', unidad: 'Guardia Embozada «Sol de Hierro»',
    c: { coat: shade(C.estuario, .72), vivo: C.oro, pants: C.celeste, boot: 0x14100c, leather: C.cuero, glove: 0x141418, metal: C.oro, hat: 0x1c2230, faja: C.celeste },
    leg: 'recto', boot: 'alta', cu: { col: C.oro, num: '' }, head: 'stahl', headC: 0x1c2230, rank: 3,
    eq: ['alamares_oro', 'faja_celeste', 'cinto', 'sambrowne', 'pistolera', 'vivo_manga', 'hombreras', 'brazaletes'], gun: 'cinto_sable', sable: true, faces: [1, 5]
  });
  S('arg_ceremonia_chaco', {
    nombre: 'Granadero de ceremonia (chacó)', fac: 'arg', ref: '07', arma: 'linea', rol: 'ceremonia', unidad: 'Granaderos de ceremonia',
    c: { coat: shade(C.verde, 1.12), vivo: 0xf2f2f2, pants: 0xe8e8e0, boot: 0x14100c, leather: 0xf0f0f0, glove: 0xf0f0f0, metal: C.latonA, hat: shade(C.verde, 1.05) },
    leg: 'recto', boot: 'alta', cu: { col: 0xf2f2f2, num: '' }, head: 'chaco', headC: shade(C.verde, 1.05),
    eq: ['cruzado_blanco', 'cinto_blanco', 'botones', 'hombreras_flecos', 'solapas_blancas', 'cordones_pecho', 'guantes_blancos'], gun: 'fusil_arg', faces: [1, 1, 5, 4, 0]
  });

  /* ---------------- ZHENG-HUA ---------------- */
  S('zh_soldado', {
    nombre: 'Soldado del 7.º Ejército', fac: 'zh', ref: '14', arma: 'zh_infanteria', rol: 'infanteria', unidad: '7.º Ejército de la Gran Muralla', piel: 'zh', pelo: 'negro',
    c: { coat: C.zhMarron, vivo: C.granate, pants: C.zhPant, boot: 0x2a1a10, leather: C.cuero, glove: 0, metal: 0x8a7a50, hat: C.zhCasco, pack: 0x5a4a30, estrella: C.zhRojo },
    leg: 'bombacha', pol: 0x4f5f72, cu: { col: C.granate, num: '' }, head: 'zh_casco', headC: C.zhCasco,
    eq: ['cruzado', 'cinto', 'cart2', 'canteen', 'mochila', 'pala?', 'botones', 'hombreras', 'estrella_cuello', 'manta?'], gun: 'fusil_zh', faces: [0, 0, 0, 1, 3]
  });
  S('zh_oficial', {
    nombre: 'Oficial de Zheng-Hua', fac: 'zh', ref: '13', arma: 'zh_estado_mayor', rol: 'oficial', unidad: 'Estado Mayor de la Operación', piel: 'zh', pelo: 'negro',
    c: { coat: shade(C.zhMarron, 1.1), vivo: C.granate, pants: C.zhPant, boot: 0x1a120c, leather: 0x4a2a16, glove: 0x6a5a4a, metal: C.oro, hat: shade(C.zhMarron, 1.0), estrella: C.zhRojo },
    leg: 'jinete', boot: 'alta', cu: { col: C.granate }, head: 'zh_gorra', headC: shade(C.zhMarron, 1.0), rank: 2,
    eq: ['cinto', 'sambrowne', 'pistolera', 'puños_granate', 'botones', 'hombreras', 'prism?', 'mapas?'], gun: 'cinto_katana', sable: true, faces: [0, 1, 3, 0]
  });
  S('zh_marino', {
    nombre: 'Infante de Marina del Mar Oriental', fac: 'zh', ref: '09', arma: 'zh_marina', rol: 'marino', unidad: 'Infantería de Marina del Mar Oriental', piel: 'zh', pelo: 'negro',
    c: { coat: C.marAzul, vivo: C.blanco, pants: 0x2a3050, boot: 0x1a1410, leather: 0x4a3a28, glove: 0, metal: C.oro, hat: 0x4a5a6a, chaleco: C.marChaleco },
    sil: 'blusa', leg: 'recto', boot: 'media', pol: 0xb8b09a, cuello: 'marinero', cu: { col: C.marCuello }, head: 'marino', headC: 0x4a5a6a,
    eq: ['chaleco_carg', 'cinto', 'canteen', 'bolsa_pan', 'galones_manga', 'bayo'], gun: 'fusil_zh', faces: [0, 0, 1, 3]
  });
  S('zh_qipao', {
    nombre: 'Infante de élite (Qipao)', fac: 'zh', ref: '13/14 (corte propio de élite)', arma: 'zh_elite', rol: 'elite', unidad: 'Infantería de élite (Qipao)', piel: 'zh', pelo: 'negro',
    c: { coat: 0x6a1c24, vivo: C.oro, pants: 0x2a2630, boot: 0x1a1410, leather: 0x3a2214, glove: 0x1a1410, metal: C.oro, hat: 0x2a2a30, estrella: C.zhRojo },
    sil: 'qipao', leg: 'recto', boot: 'media', cuello: 'mandarin', cu: { col: C.oro }, head: 'conico', headC: 0x2a2a30, falda: { len: .5, col: 0x6a1c24 },
    eq: ['frogs', 'cinto_faja', 'cart2', 'brazales', 'estrella_pecho'], gun: 'fusil_zh', faces: [0, 0, 1, 3]
  });
  S('zh_cazadragones', {
    nombre: 'Cazadragón «Escama Roja»', fac: 'zh', ref: '12', arma: 'zh_cazadragones', rol: 'asalto', unidad: 'Cazadragones «Escama Roja»', piel: 'zh', pelo: 'negro',
    c: { coat: 'camo', vivo: C.rojoCaz, pants: C.cazPant, boot: 0x1e1812, leather: 0x4a3a28, glove: 0x2a2420, metal: C.peto, hat: 0x3c4036, peto: C.peto, rojo: C.rojoCaz },
    sil: 'chaqueta', leg: 'recto', boot: 'alta', cuello: 'cuello_abierto', cu: { col: 0x14141a }, head: 'zh_casco_mascara', headC: 0x3c4036,
    eq: ['peto_placas', 'tirantes', 'cart3x2', 'brazaletes_rojos', 'mascara_zh', 'guantes_sin_dedos', 'cinto'], gun: 'fusil_zh', faces: [0, 0, 0, 3]
  });
  S('zh_jinete', {
    nombre: 'Jinete del Dragón Celestial', fac: 'zh', ref: '12/14 (arnés propio)', arma: 'zh_dragones', rol: 'jinete', unidad: '1.ª División de Dragones Celestiales', piel: 'zh', pelo: 'negro',
    c: { coat: 0x2a2e3a, vivo: C.oro, pants: 0x1e222c, boot: 0x2a1a10, leather: 0x5a3a20, glove: 0x4a3220, metal: C.oro, hat: 0x5a3a20, estrella: C.zhRojo },
    sil: 'chaqueta', leg: 'jinete', boot: 'alta', cuello: 'cuello_abierto', cu: { col: C.zhRojo }, head: 'cuero_vuelo', headC: 0x5a3a20,
    eq: ['arnes', 'cinto', 'gafas', 'bufanda_roja', 'guantes_largos', 'cuerda', 'estrella_pecho'], gun: 'pistola', faces: [0, 0, 1, 3]
  });
  S('zh_guardia', {
    nombre: 'Guardia del Emperador', fac: 'zh', ref: '13/14 (armadura laminar propia)', arma: 'zh_guardia', rol: 'guardia', unidad: 'Guardia del Emperador', piel: 'zh', pelo: 'negro',
    c: { coat: 0x6a1418, vivo: C.oro, pants: 0x3a0e12, boot: 0x14100c, leather: 0x2a1a10, glove: 0x2a1a10, metal: 0xb8a060, hat: 0x7a1c1c, lamela: 0x2a2630, estrella: C.zhRojo },
    sil: 'lamelar', leg: 'recto', boot: 'alta', cuello: 'mandarin', cu: { col: C.oro }, head: 'yelmo_lam', headC: 0x2a2630,
    eq: ['lamelar', 'faldar', 'hombreras_lam', 'cinto_faja', 'estrella_pecho', 'brazales'], gun: 'katana', sable: true, faces: [0, 0, 1, 3]
  });
  S('zh_monje', {
    nombre: 'Monje Guerrero', fac: 'zh', ref: 'lámina 00 (monjes guerreros)', arma: 'zh_monjes', rol: 'monje', unidad: 'Monjes Guerreros', piel: 'zh', pelo: 'negro',
    c: { coat: 0xb8741c, vivo: 0x6a1c24, pants: 0x4a3a28, boot: 0x3a2a1a, leather: 0x4a3220, glove: 0, metal: 0xb8a060, hat: 0xb8741c, vendas: 0xd8ccb0 },
    sil: 'habito', leg: 'recto', boot: 'sandalia', cuello: 'cuello_abierto', cu: { col: 0x6a1c24 }, head: 'rapado', falda: { len: .55, col: 0x8a4a14 },
    eq: ['tunica_monje', 'vendas', 'cuentas', 'cinto_cuerda', 'hombro_desnudo'], gun: 'baston', faces: [0, 0, 1, 3, 4]
  });

  /* ---------------- VOLSKAYA y EISENMARK ---------------- */
  S('vol_capote', {
    nombre: 'Voluntario volskayano (capote de solapas rojas)', fac: 'vol', ref: '15', arma: 'vol', rol: 'mercenario', unidad: 'Voluntarios volskayanos a sueldo de Zheng-Hua', piel: 'eu', pelo: 'mixto',
    c: { coat: C.vol, vivo: C.volSolapa, pants: 0x3a3a30, boot: 0x1a1410, leather: 0x3a2414, glove: 0x2a2018, metal: 0x8a8a7a, hat: 0x4a4a3a },
    sil: 'capote', leg: 'recto', boot: 'alta', cuello: 'solapas', cu: { col: C.volSolapa }, head: 'gorra_vol', headC: 0x4a4a3a, falda: { len: .72, col: C.vol },
    eq: ['cinto', 'cart2', 'canteen', 'bolsa_pan', 'botones_doble', 'hombreras', 'bandolera'], gun: 'fusil_zh', faces: [1, 2, 5, 5, 2]
  });
  S('vol_tanquista', {
    nombre: 'Tanquista volskayano (capote negro)', fac: 'vol', ref: '16', arma: 'vol', rol: 'mercenario', unidad: 'Volskaya · tripulación blindada (biblioteca)', piel: 'eu', pelo: 'mixto',
    c: { coat: C.volNegro, vivo: C.volSolapa, pants: 0x222226, boot: 0x14100c, leather: 0x1a1410, glove: 0x1a1410, metal: 0x6a6a6a, hat: 0x1a1a1e },
    sil: 'capote', leg: 'recto', boot: 'alta', cuello: 'solapas', cu: { col: 0x2a2a30 }, head: 'gorra_tanque', headC: 0x1a1a1e, falda: { len: .72, col: C.volNegro },
    eq: ['cinto', 'pistolera', 'botones_doble', 'gafas_frente', 'prism?'], gun: 'cinto', faces: [0, 1, 5, 2]
  });
  S('eis_observador_1899', {
    nombre: 'Observador de Eisenmark (Capitán Keller)', fac: 'eis', ref: 'lámina 00 (Keller)', arma: 'eis', rol: 'observador', unidad: 'Misión militar de la Marca de Eisenmark', piel: 'eu', pelo: 'rubio',
    c: { coat: C.hech, vivo: C.burdeos, pants: 0x2e3640, boot: 0x1a120c, leather: 0x3a2414, glove: 0x4a3a2a, metal: C.ocre, hat: C.hechCasco },
    leg: 'jinete', boot: 'alta', cu: { col: C.burdeos }, head: 'stahl_ocre', headC: C.hechCasco, rank: 3,
    eq: ['cinto', 'sambrowne', 'pistolera', 'prism', 'mapas', 'botones', 'hombreras', 'bufanda', 'cuaderno'], gun: 'cinto', faces: [1, 2, 5]
  });

  /* ------------------------------------------------------------------ PERSONAJES con nombre (rasgos fijos) */
  UN.PERSONAJES = {
    rios: { nombre: 'Teniente Santiago Ríos', uni: 'arg_granadero', rank: 2, seed: 1899, rostro: { piel: 2, cara: 1, pelo: 1 }, gun: 'fusil_arg', extra: ['prism', 'pistolera'], desgaste: 1, nieve: true },
    sarmiento: { nombre: 'General Ildefonso Sarmiento', uni: 'arg_oficial', rank: 4, seed: 1811, rostro: { piel: 3, cara: 2, pelo: 2 }, over: { head: 'gorra_plato_gen', c: { coat: C.estuario, pants: shade(C.estuario, .8), vivo: C.oro, hat: C.estuario } }, gun: 'cinto_sable', extra: ['aiguillette', 'banda_gen'], desgaste: 0, escala: 1.04 },
    isabel: { nombre: 'Hermana Isabel de Valdés', uni: 'arg_isabel', seed: 77, rostro: { piel: 0, cara: 0, pelo: 0 } },
    keller: { nombre: 'Capitán Ernst Keller', uni: 'eis_observador_1899', rank: 3, seed: 1922, rostro: { piel: 1, cara: 5, pelo: 0 }, desgaste: 1, escala: 1.03 },
    quiroga: { nombre: 'Teniente Elena Quiroga', uni: 'arg_zapador', sex: 'f', rank: 2, seed: 404, rostro: { piel: 1, cara: 0, pelo: 2 }, over: { head: 'stahl', eq: ['gafas_frente', 'cuaderno'], c: {} }, gun: 'pistola', desgaste: 1, escala: .96 },
    lenz: { nombre: 'Capitán Lenz', uni: 'arg_artillero', rank: 3, seed: 31, rostro: { piel: 0, cara: 5, pelo: 3 }, over: { head: 'kepi', c: { coat: C.nocheArt, pants: shade(C.nocheArt, .75), hat: C.nocheArt }, eq: ['aiguillette', 'sambrowne', 'prism'] }, gun: 'cinto_sable', desgaste: 1 },
    volkov: { nombre: 'Sargento Mikhail Volkov', uni: 'vol_capote', rank: 2, seed: 15, rostro: { piel: 1, cara: 5, pelo: 0 }, over: { head: 'sombrero_ala' }, gun: 'fusil_zh', desgaste: 2, escala: 1.06, extra: ['prism'] },
    gao: { nombre: 'Almirante Gao Renshu', uni: 'zh_oficial', rank: 4, seed: 1840, rostro: { piel: 3, cara: 2, pelo: 0 }, over: { head: 'zh_gorra', c: { coat: 0x1c2438, pants: 0x1c2438, vivo: C.oro, hat: 0x1c2438 }, eq: ['aiguillette', 'banda_gen'] }, gun: 'cinto_katana', desgaste: 0, escala: 1.02 }
  };

  /* ================================================================== CONSTRUCTORES (cuerpo)
     Medidas del esqueleto del motor (mkSoldier): cadera y=.8 (l1 x=-.16, l2 x=+.16), rodilla -.4, torso ch en y=.15 sobre b, cabeza +.74,
     hombros en x=±.45 (y=.58 sobre ch), codo -.36, mano -.42. Frente = +z. Brazo derecho = x negativo (aR, eR, mR).
     L: 0 alto · 1 medio · 2 bajo. Una acumuladora por articulación; el equipo se pega en la articulación que lo mueve. */
  var JT = ['l1', 'k1', 'l2', 'k2', 'b', 'ch', 'hd', 'aR', 'eR', 'aL', 'eL'];
  var SEG = [10, 8, 6];
  function mkCtx(S, v, L) {
    var A = {}, X = { S: S, c: S.c, v: v, L: L, A: A, hi: L === 0, mid: L <= 1, lo: L === 2, seg: SEG[L], r: rng(v.seed * 31 + L), has: null };
    JT.forEach(function (j, i) { var a = new Acc(); a.seed = v.seed * 13 + i * 5 + 1; A[j] = a; });
    X.skin = v.skinC;
    X.has = function (t) { return v.eq.indexOf(t) >= 0; };
    return X;
  }
  function camoFn(pal) { return function (x, y, z) { var n = Math.sin(x * 17.3 + y * 5.1) * Math.cos(z * 15.7 + y * 8.9) + Math.sin(y * 13.1 + x * 3.3 + z * 4.1) * .6; return n > .5 ? pal[1] : n < -.42 ? pal[2] : pal[0]; }; }
  function coatCol(X) { return X.c.coat === 'camo' ? camoFn(PAL.camo) : X.c.coat; }

  /* ---- torso: secciones por silueta; tz(x,y) = z de la superficie del frente, tzb = espalda (para pegar correas) ---- */
  function torsoSecs(S) {
    var sil = S.sil;
    if (sil === 'dolman') return [{ y: -.04, a: .30, b: .2 }, { y: .1, a: .29, b: .195 }, { y: .32, a: .335, b: .205 }, { y: .55, a: .345, b: .195 }, { y: .66, a: .3, b: .17 }, { y: .71, a: .16, b: .13 }];
    if (sil === 'capote') return [{ y: -.2, a: .34, b: .24 }, { y: .04, a: .325, b: .215 }, { y: .3, a: .345, b: .21 }, { y: .55, a: .355, b: .2 }, { y: .66, a: .31, b: .175 }, { y: .72, a: .17, b: .135 }];
    if (sil === 'habito') return [{ y: -.14, a: .32, b: .225 }, { y: .05, a: .31, b: .21 }, { y: .3, a: .32, b: .205 }, { y: .55, a: .335, b: .195 }, { y: .66, a: .3, b: .17 }, { y: .72, a: .16, b: .13 }];
    if (sil === 'coraza') return [{ y: -.1, a: .30, b: .205 }, { y: .1, a: .315, b: .2 }, { y: .3, a: .335, b: .2 }, { y: .55, a: .345, b: .195 }, { y: .66, a: .3, b: .17 }, { y: .72, a: .16, b: .13 }];
    return [{ y: -.12, a: .31, b: .215 }, { y: .05, a: .315, b: .205 }, { y: .3, a: .335, b: .2 }, { y: .55, a: .345, b: .195 }, { y: .66, a: .3, b: .17 }, { y: .72, a: .16, b: .13 }];
  }
  var TE = 2.6;
  function tAt(secs, y) { for (var i = 0; i < secs.length - 1; i++) { var s0 = secs[i], s1 = secs[i + 1]; if (y <= s1.y) { var k = clamp((y - s0.y) / (s1.y - s0.y), 0, 1); return [lerp(s0.a, s1.a, k), lerp(s0.b, s1.b, k)]; } } var l = secs[secs.length - 1]; return [l.a, l.b]; }
  function tz(X, x, y, back) { var ab = tAt(X.secs, y), a = ab[0], b = ab[1], u = clamp(Math.abs(x) / a, 0, .999); return (back ? -1 : 1) * b * Math.pow(1 - Math.pow(u, TE), 1 / TE); }
  function tnorm(X, x, y, back) { return function (p, q) { var z = tz(X, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, back), ab = tAt(X.secs, (p[1] + q[1]) / 2), nx = (x === undefined ? (p[0] + q[0]) / 2 : x) / (ab[0] * ab[0]) * .5; return new T.Vector3(nx, 0, back ? -1 : 1).normalize(); }; }
  /* puntos sobre la superficie del torso para una correa que va de (x0,y0) a (x1,y1) */
  function onTorso(X, x0, y0, x1, y1, n, off, back) { var out = [], i; for (i = 0; i <= n; i++) { var k = i / n, x = lerp(x0, x1, k), y = lerp(y0, y1, k); out.push([x, y, tz(X, x, y, back) + (back ? -off : off)]); } return out; }
  function strapT(X, acc, x0, y0, x1, y1, w, hex, back, off) {
    var pts = onTorso(X, x0, y0, x1, y1, X.hi ? 6 : 3, off === undefined ? .01 : off, back);
    var nf = function (p, q) { var x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, ab = tAt(X.secs, y), z = tz(X, x, y, back); return new T.Vector3(x / (ab[0] * ab[0]) * .6, 0, back ? -1 : 1).normalize(); };
    acc.strap(pts, w, .018, hex, nf); return pts;
  }
  function buckle(acc, x, y, z, hex, rz, sz) { acc.box(sz || .05, (sz || .05) * 1.2, .022, hex, x, y, z + .004, 0, 0, rz || 0, .02); acc.box((sz || .05) * .6, (sz || .05) * .8, .026, shade(hex, .45), x, y, z + .006, 0, 0, rz || 0, 0); }
  function button(acc, x, y, z, hex, r) { acc.cyl(r || .014, r || .014, .012, 5, hex, x, y, z, 1.5708, 0, 0, 1, 1, .02); }

  function buildLegs(X) {
    var S = X.S, c = X.c, kind = S.leg, v = X.v, sg = X.seg, wr = v.wear, mud = v.mudC;
    [['l1', 'k1', -1], ['l2', 'k2', 1]].forEach(function (pr) {
      var A1 = X.A[pr[0]], A2 = X.A[pr[1]], sd = pr[2], pc = c.pants, bt = c.boot, boot = S.boot, pol = S.pol;
      var secs = kind === 'bombacha' ? [{ y: .05, a: .15, b: .16 }, { y: -.1, a: .178, b: .176 }, { y: -.28, a: .162, b: .16 }, { y: -.42, a: .118, b: .125 }]
        : kind === 'jinete' ? [{ y: .05, a: .15, b: .16 }, { y: -.1, a: .19, b: .175 }, { y: -.26, a: .15, b: .15 }, { y: -.42, a: .11, b: .115 }]
          : [{ y: .05, a: .146, b: .156 }, { y: -.2, a: .14, b: .15 }, { y: -.42, a: .122, b: .127 }];
      if (X.lo) secs = [secs[0], secs[secs.length - 1]];
      A1.loft(secs, sg, 2.4, pc, false, false);
      if (X.hi && kind !== 'recto') { /* costura lateral */ A1.box(.012, .4, .02, shade(pc, .78), sd * (kind === 'recto' ? .13 : .17), -.2, 0); }
      if (X.hi) { A1.box(.1, .06, .04, shade(pc, .9), sd * .07, -.02, .165, 0, 0, 0); }   /* pliegue de bolsillo */
      /* falda (capote, hábito, qipao): cono que sigue a la pierna */
      if (S.falda) {
        var fl = S.falda.len * .8, fc = S.falda.col, hemT = Math.max(-.42, -fl), fs = [{ y: .08, a: .19, b: .22 }, { y: hemT, a: .2 + (fl < .42 ? .03 : 0), b: .235 }];
        A1.loft(fs, sg, 2.2, fc, false, false, 0, 0, 0);
        if (fl > .42) { var hs = -fl + .4; A2.loft([{ y: .04, a: .205, b: .235 }, { y: hs, a: .225 + fl * .03, b: .25 }], sg, 2.2, fc, false, false); if (X.hi) A2.box(.4, .02, .02, shade(fc, .7), 0, hs + .01, .25 * .98); }
      }
      /* caña / botas */
      var boots = boot === 'alta', top = boots ? .05 : boot === 'media' ? -.2 : -.3;
      var pcShin = kind === 'bombacha' ? .125 : .112;
      if (!boots) {
        var pts = [{ y: .03, a: pcShin, b: pcShin + .008 }, { y: top, a: .102, b: .108 }];
        if (!S.falda) A2.loft(X.lo ? [pts[0], pts[1]] : pts, sg, 2.3, pc, false, false);
      }
      if (!boots && pol) {                       /* polainas (vendas): bandas inclinadas */
        var py0 = -.02, py1 = -.3; if (boot === 'media') py1 = -.27;
        A2.loft([{ y: py0, a: .108, b: .114 }, { y: py1, a: .104, b: .11 }], sg, 2.3, pol, false, false);
        if (X.hi) for (var i = 0; i < 7; i++) A2.tor(.109, .011, 4, 12, shade(pol, i % 2 ? .78 : .9), 0, py0 - .035 - i * .038, .0, 1.5708 + .22 * (i % 2 ? 1 : -1), 0, 0, 6.2832, 1, 1.05, 1);
        else if (X.mid) for (var i2 = 0; i2 < 3; i2++) A2.cyl(.108, .108, .01, 8, shade(pol, .75), 0, py0 - .06 - i2 * .09, 0, 0, 0, 0, 1, 1.05);
      }
      if (boots) {                               /* bota alta */
        var bs = [{ y: .06, a: .122, b: .132 }, { y: -.05, a: .105, b: .115 }, { y: -.2, a: .1, b: .106 }, { y: -.34, a: .1, b: .108 }];
        A2.loft(X.lo ? [bs[0], bs[3]] : bs, sg, 2.4, bt, false, false);
        if (X.hi) { A2.cyl(.128, .122, .03, 10, shade(bt, 1.25), 0, .05, 0, 0, 0, 0, 1, 1.08); A2.box(.03, .22, .014, shade(bt, .7), 0, -.16, .105 + .01, 0, 0, 0); }
        if (X.mid && v.botasCorreas) {           /* botas con correas y hebillas (antidraco) */
          [-.02, -.14, -.25].forEach(function (yy) { A2.cyl(.108, .108, .028, X.hi ? 10 : 6, c.leather, 0, yy, 0, 0, 0, 0, 1, 1.08); if (X.hi) buckle(A2, sd * .11, yy, 0, PAL.latonA, 1.5708, .036); });
        }
      } else if (boot === 'media' || boot === 'baja') {
        A2.loft([{ y: -.27, a: .104, b: .112 }, { y: -.36, a: .102, b: .11 }], sg, 2.3, bt, false, false);
      }
      /* pie */
      if (boot === 'sandalia') {
        A2.loft([{ y: -.06, a: .09, b: .095 }, { y: -.34, a: .082, b: .088 }], sg, 2.3, v.skinC, false, false);
        A2.box(.17, .06, .3, v.skinC, 0, -.385, .07); A2.box(.19, .035, .34, shade(c.boot, .9), 0, -.415, .06);
        if (X.mid) { for (var q = 0; q < 2; q++) A2.box(.19, .014, .02, 0xd8ccb0, 0, -.36, .03 + q * .09); }
      } else {
        if (X.lo) A2.box(.2, .12, .34, bt, 0, -.36, .06);
        else {
          A2.box(.2, .09, .27, bt, 0, -.375, .09); A2.sph(.095, 8, bt, 0, -.385, .2, 1, .7, 1.1);
          A2.box(.215, .03, .37, shade(bt, .45), 0, -.415, .07); A2.box(.2, .04, .1, shade(bt, .4), 0, -.405, -.11);
          if (X.hi) { for (var l = 0; l < 3; l++) A2.box(.13, .01, .012, 0xb8a880, 0, -.33, .06 + l * .05, .5, 0, 0); A2.box(.1, .1, .03, shade(bt, 1.15), 0, -.32, .05, .3, 0, 0); }
        }
      }
      if (wr) A2.mud(-.42, -.02, .38 * wr, mud, sd + 3);
      if (wr && X.mid) A1.mud(-.42, -.1, .18 * wr, mud, sd);
    });
  }

  /* ---- torso ---- */
  function buildTorso(X) {
    var S = X.S, c = X.c, v = X.v, A = X.A.ch, B = X.A.b, sg = X.seg + 2, cc = coatCol(X), secs = X.secs = torsoSecs(S);
    var cu = S.cu || {}, ar = UN.ARMAS[S.arma] || {};
    /* pelvis (pantalón visible bajo la guerrera) y cinturón base */
    B.loft([{ y: -.12, a: .27, b: .19 }, { y: .1, a: .285, b: .2 }, { y: .22, a: .29, b: .205 }], sg, 2.6, c.pants, false, false);
    if (X.hi && S.sil !== 'capote' && S.sil !== 'habito') { B.box(.2, .09, .03, shade(c.pants, .85), 0, -.02, .19); }
    A.loft(X.lo ? [secs[0], secs[3], secs[5]] : secs, sg, TE, cc, true, true);
    if (X.mid) A.cyl(.14, .15, .08, X.hi ? 10 : 7, shade(cc, .9), 0, .73, 0, 0, 0, 0, 1, .95);              /* base del cuello */
    /* cuello */
    var col = cu.col || c.vivo;
    if (S.cuello === 'alto' || S.cuello === 'mandarin' || S.cuello === 'solapas') {
      A.loft([{ y: .7, a: .15, b: .13 }, { y: .78, a: .14, b: .12 }], sg, 2.4, S.cuello === 'mandarin' ? col : cc, false, false);
      if (X.mid && S.cuello === 'alto' && cu.col) { for (var s = -1; s <= 1; s += 2) { A.box(.07, .06, .02, col, s * .06, .745, tz(X, s * .06, .74) * .72 + .06, 0, s * .35, 0); if (X.hi && cu.num) A.num(cu.num, s * .06, .745, tz(X, s * .06, .74) * .72 + .075, .0085, shade(col, 1.7), 0, s * .35, 0); } }
      if (S.cuello === 'solapas' && X.mid) { for (var s2 = -1; s2 <= 1; s2 += 2) { A.box(.14, .34, .02, col, s2 * .12, .5, .192, 0, 0, s2 * -.24); A.box(.13, .1, .02, shade(col, .85), s2 * .15, .66, .17, 0, 0, s2 * .5); } }
    } else if (S.cuello === 'marinero') {
      A.box(.42, .02, .34, col, 0, .665, -.04); A.box(.43, .008, .34, PAL.blanco, 0, .672, -.04); A.box(.3, .02, .06, col, 0, .66, -.22); /* esclavina */
      if (X.mid) for (var q = 0; q < 2; q++) A.box(.4, .006, .012, PAL.blanco, 0, .677, -.12 - q * .05);
      for (var s3 = -1; s3 <= 1; s3 += 2) A.box(.09, .02, .3, col, s3 * .08, .675, .08, .5 * s3 * 0, .0, s3 * -.12);
      A.box(.03, .02, .1, shade(col, .8), 0, .66, .17);
    } else if (S.cuello === 'cuello_abierto') {
      A.loft([{ y: .7, a: .16, b: .14 }, { y: .75, a: .15, b: .13 }], sg, 2.4, cc, false, false);
    }
    /* botones y filete frontal */
    if (X.has('botones') || X.has('botones_plata') || X.has('botones_doble')) {
      var bh = X.has('botones_plata') ? PAL.plata : X.has('botones_doble') ? PAL.latonA : (c.metal || PAL.latonA), n = X.lo ? 0 : X.hi ? 6 : 3;
      for (var i = 0; i < n; i++) { var y = .62 - i * (X.hi ? .11 : .2); button(A, 0, y, tz(X, 0, y) + .006, bh, .016); if (X.has('botones_doble')) { button(A, .09, y, tz(X, .09, y) + .006, bh, .015); button(A, -.09, y, tz(X, -.09, y) + .006, bh, .015); } }
    }
    if (X.has('vivo_frente') && X.mid) A.box(.016, .72, .012, col, 0, .3, tz(X, 0, .3) + .004);
    if (X.has('solapas_blancas') && X.mid) for (var s4 = -1; s4 <= 1; s4 += 2) A.box(.11, .5, .014, PAL.blanco, s4 * .105, .38, tz(X, s4 * .105, .38) + .004, 0, 0, s4 * -.1);
    /* bolsillos con tapa (alto detalle) */
    if (X.hi && (S.sil === 'tunica' || S.sil === 'chaqueta' || S.sil === 'capote') && !X.has('escamas') && !X.has('peto_placas')) {
      for (var s5 = -1; s5 <= 1; s5 += 2) { var py = .42, pz = tz(X, s5 * .2, py) + .008; A.box(.13, .12, .016, shade(cc, .92), s5 * .2, py, pz); A.box(.135, .035, .022, shade(cc, .8), s5 * .2, py + .05, pz + .004); button(A, s5 * .2, py + .03, pz + .014, c.metal || PAL.latonA, .012); }
      for (var s6 = -1; s6 <= 1; s6 += 2) { var pz2 = tz(X, s6 * .24, -.0) + .008; A.box(.15, .13, .016, shade(cc, .9), s6 * .24, -.02, pz2, 0, 0, 0); A.box(.155, .035, .02, shade(cc, .78), s6 * .24, .04, pz2 + .004); }
    }
    /* hombreras / charreteras (tabla por arma) */
    shoulderBoards(X);
    /* costura de la espalda, arrugas */
    if (X.hi) { A.box(.014, .6, .012, shade(cc, .82), 0, .3, tz(X, 0, .3, true) - .004); }
    /* desgaste: barro en la falda; nieve en los hombros */
    if (v.wear) A.mud(-.14, .2, .35 * v.wear, v.mudC, 5);
    if (v.snow && X.mid) { A.sph(.12, 6, PAL.nieve, .25, .71, 0, 1.4, .35, 2.3); A.sph(.12, 6, PAL.nieve, -.25, .71, 0, 1.4, .35, 2.3); }
  }
  function shoulderBoards(X) {
    var S = X.S, A = X.A.ch, ar = UN.ARMAS[S.arma] || {}, cc = coatCol(X);
    if (!(X.has('hombreras') || X.has('hombreras_flecos') || X.has('hombreras_placa')) || X.lo) return;
    var kind = ar.hombrera || 'tira', campo = ar.campo || X.c.coat, vivo = ar.vivo || PAL.plata, num = ar.num, rk = S.rank || 0;
    if (typeof campo !== 'number' || X.c.coat === 'camo') campo = X.c.vivo;
    for (var s = -1; s <= 1; s += 2) {
      A.sub(s * .255, .682, 0, 0, 0, s * -.26, 1, 1, 1, function (q) {
        if (X.has('hombreras_placa')) { q.sph(.12, 8, X.c.metal, 0, .01, 0, 1.0, .35, 1.4); return; }
        if (kind === 'trenzada' || X.has('hombreras_flecos')) {
          q.box(.15, .02, .26, kind === 'trenzada' ? PAL.oro : PAL.plata, 0, .0, 0);
          if (X.hi) { for (var i = 0; i < 5; i++) q.box(.15, .012, .012, shade(PAL.oro, .8), 0, .012, -.1 + i * .05); if (X.has('hombreras_flecos')) for (var j = 0; j < 7; j++) q.cyl(.008, .008, .09, 4, PAL.plata, -.07 + j * .023, -.02, .17, 1.4, 0, 0); }
          q.cyl(.03, .03, .02, 6, PAL.oro, 0, .015, .1, 0, 0, 0);
        } else if (kind === 'cordon') {
          q.box(.13, .016, .24, ar.campo, 0, 0, 0); if (X.hi) for (var k = 0; k < 4; k++) q.cord([[-.06, .012, -.1 + k * .06], [.06, .012, -.07 + k * .06]], .008, PAL.plata);
        } else {
          q.box(.15, .018, .27, campo, 0, 0, 0); q.box(.155, .02, .022, vivo, 0, .002, .125); q.box(.155, .02, .022, vivo, 0, .002, -.125);
          q.box(.014, .021, .25, vivo, .07, .002, 0); q.box(.014, .021, .25, vivo, -.07, .002, 0);
          if (X.hi && num) q.num(num, 0, .012, -.035, .0125, shade(vivo, 1.4), -1.5708, 0, 0);
          if (X.hi && rk) for (var r = 0; r < Math.min(rk, 4); r++) q.sph(.014, 5, PAL.oro, -.05 + r * .033, .014, .075);
        }
        if (X.hi) q.cyl(.014, .014, .02, 6, X.c.metal || PAL.latonA, 0, .014, .12, 0, 0, 0);
      });
    }
  }

  /* ---- brazos ---- */
  function buildArms(X) {
    var S = X.S, c = X.c, v = X.v, sg = X.seg, cc = coatCol(X), ar = UN.ARMAS[S.arma] || {};
    [['aR', 'eR', -1], ['aL', 'eL', 1]].forEach(function (pr) {
      var A1 = X.A[pr[0]], A2 = X.A[pr[1]], sd = pr[2], bare = X.has('hombro_desnudo') && sd === -1, sleeve = bare ? v.skinC : cc;
      var wide = S.sil === 'capote' || S.sil === 'habito' || S.sil === 'blusa' ? 1.12 : 1;
      var s1 = [{ y: .08, a: .115 * wide, b: .12 * wide }, { y: -.1, a: .104 * wide, b: .11 * wide }, { y: -.37, a: .092 * wide, b: .098 * wide }];
      A1.loft(X.lo ? [s1[0], s1[2]] : s1, sg, 2.4, sleeve, false, false);
      var cuffC = X.has('puños_granate') ? PAL.granate : X.has('puños_rojos') ? PAL.rojoArt : null, cuffH = .06;
      var f1 = [{ y: .03, a: .095 * wide, b: .102 * wide }, { y: -.18, a: .084 * wide, b: .09 * wide }, { y: -.34, a: .076, b: .082 }];
      var fc = (X.has('vendas') && !bare) || (X.has('vendas') && bare) ? (sd === -1 ? PAL.hueso : sleeve) : sleeve;
      if (X.has('vendas')) fc = c.vendas || PAL.hueso;
      A2.loft(X.lo ? [f1[0], f1[2]] : f1, sg, 2.4, fc, false, false);
      if (cuffC && X.mid) { A2.loft([{ y: -.2, a: .084, b: .09 }, { y: -.34, a: .08, b: .086 }], sg, 2.4, cuffC, false, false); if (X.hi) for (var i = 0; i < 3; i++) button(A2, 0, -.25 - i * .03, .08, PAL.plata, .01); }
      else if (X.mid && S.sil !== 'habito' && !X.has('vendas')) A2.loft([{ y: -.28, a: .08, b: .086 }, { y: -.34, a: .078, b: .084 }], sg, 2.4, shade(fc, .78), false, false);
      /* vivo de manga (franja exterior) */
      if (X.has('vivo_manga') && X.mid) { A1.box(.014, .42, .02, ar.vivo || c.vivo, sd * .098, -.16, .0); A2.box(.014, .35, .02, ar.vivo || c.vivo, sd * .088, -.16, .0); }
      if (X.has('galones_manga') && X.mid) for (var g = 0; g < 3; g++) A1.box(.215, .012, .23, PAL.blanco, 0, -.14 - g * .035, 0, 0, 0, 0);
      /* mano */
      var hc = (c.glove === 0 || c.glove === undefined || X.has('guantes_sin_dedos')) ? v.skinC : c.glove;
      if (X.has('guantes_blancos')) hc = 0xf0f0ea; if (X.has('guantes_cuero')) hc = 0x5a3a24; if (X.has('guantes_mano') || X.has('guantes_mano?')) hc = c.glove || hc;
      if (X.lo) A2.box(.13, .16, .13, hc, 0, -.41, .01);
      else {
        A2.box(.125, .1, .1, hc, 0, -.39, .01); A2.box(.12, .08, .09, hc, 0, -.46, .03, -.3, 0, 0);
        if (X.mid) { A2.box(.04, .1, .05, hc, -sd * .085, -.4, .045, 0, 0, sd * .4); A2.sph(.045, 5, hc, 0, -.43, .0); }
        if (X.hi) for (var f = 0; f < 4; f++) A2.box(.022, .06, .03, shade(hc, .93), -.045 + f * .03, -.5, .055, -.5, 0, 0);
        if (X.hi && X.has('guantes_sin_dedos')) A2.box(.13, .03, .1, 0x2a2420, 0, -.37, .01);
      }
      if (X.has('hombro_desnudo') && X.hi) { /* tono muscular */ }
      if (v.snow && X.mid && sd !== 0) { }
    });
    /* brazaletes (antidraco: correas de cuero; cazadragones: banda roja) */
    ['aR', 'aL'].forEach(function (j, i) {
      var A1 = X.A[j], sd = i ? 1 : -1;
      if (X.has('brazaletes') && X.mid) { [-.12, -.22].forEach(function (yy) { A1.loft([{ y: yy + .02, a: .11, b: .116 }, { y: yy - .02, a: .109, b: .115 }], X.seg, 2.4, c.leather, false, false); if (X.hi) buckle(A1, 0, yy, .118, PAL.latonA, 0, .036); }); }
      if (X.has('brazaletes_rojos') && X.mid) X.A[i ? 'eL' : 'eR'].loft([{ y: -.13, a: .088, b: .094 }, { y: -.17, a: .087, b: .093 }], X.seg, 2.4, PAL.rojoCaz, false, false);
    });
  }

  /* ================================================================== CABEZA, ROSTRO Y TOCADOS (articulación hd: base del cuello en y=0, cráneo centrado en y≈.17) */
  function latheP(acc, prof, seg, hex, x, y, z, sx, sy, sz, rx, ry, rz, phi0, phiL) {
    var g = new T.LatheGeometry(prof.map(function (p) { return new T.Vector2(p[0], p[1]); }), seg || 12, phi0 === undefined ? 0 : phi0, phiL === undefined ? 6.2832 : phiL);
    g.computeVertexNormals(); orient(g); return acc.add(g, hex, mat(x, y, z, rx, ry, rz, sx || 1, sy || 1, sz || 1), .03);
  }
  function chinStrap(q, col, hi, w) {
    for (var s = -1; s <= 1; s += 2) q.box(.016, .26, .012, col, s * .165, .13, .07, 0, 0, s * .05);
    q.box(.2, .02, .04, col, 0, .0, .16, 0, 0, 0); if (hi) { q.box(.03, .03, .014, PAL.latonA, .1, .0, .185); }
  }
  function headgear(X, q) {
    var S = X.S, c = X.c, v = X.v, h = S.head, hc = S.headC || c.hat, hi = X.hi, sg = hi ? 14 : X.mid ? 10 : 7, nv = v.snow, ar = UN.ARMAS[S.arma] || {}, lo = X.lo;
    if (v.headOver) h = v.headOver;
    var snow = function (r, y, z) { if (nv && X.mid) q.sph(r, 6, PAL.nieve, 0, y, z || 0, 1, .32, 1.05); };
    switch (h) {
      case 'stahl': case 'stahl_remache': case 'stahl_ocre': case 'zh_casco': case 'zh_casco_mascara': case 'marino': {
        var rem = h === 'stahl_remache', col = hc;
        latheP(q, [[.212, .245], [.226, .28], [.218, .325], [.185, .37], [.11, .402], [.035, .418], [0, .42]], sg, col, 0, 0, 0, 1, 1, 1.08, 0, 0, 0);
        if (!lo) latheP(q, [[.22, .25], [.235, .18], [.262, .1], [.29, .05], [.30, .065], [.275, .115], [.245, .195], [.226, .26]], sg, col, 0, 0, -.01, 1, 1, 1.05, 0, 0, 0, 1.85, 2.6);       /* guardanuca */
        if (X.mid) for (var sf = -1; sf <= 1; sf += 2) q.box(.022, .15, .13, shade(col, .92), sf * .212, .18, .0, 0, 0, sf * -.1);                                                     /* orejeras */
        q.box(.33, .02, .08, shade(col, .85), 0, .262, .222, .25, 0, 0);                                                                                                               /* visera corta */
        if (hi) { for (var s = -1; s <= 1; s += 2) { q.cyl(.02, .02, .03, 6, 0x6a6a60, s * .226, .3, .0, 0, 0, 1.5708); q.cyl(.014, .014, .035, 5, shade(col, 1.3), s * .21, .345, .08, 0, 0, 1.5708); } chinStrap(q, 0x2a1a10, true); }
        else if (X.mid) chinStrap(q, 0x2a1a10, false);
        if (rem) { q.tor(.216, .012, 4, 14, 0x2a2c2a, 0, .262, 0, 1.5708, 0, 0, 6.2832, 1, 1.1, 1); if (hi) for (var i = 0; i < 8; i++) { var a = i / 8 * 6.2832; q.sph(.011, 4, 0x8a8a80, Math.sin(a) * .222, .27, Math.cos(a) * .24); } }
        if (hi && rem) { q.box(.07, .13, .016, shade(col, .8), 0, .33, .225, .35, 0, 0); q.box(.12, .014, .02, shade(col, .75), 0, .262, .24); }              /* cresta frontal */
        if (h === 'stahl') q.sol8(.05, PAL.latonA, 0, .31, .225, -.1, 0, 0, !hi);
        if (h === 'stahl_ocre') q.sub(0, .31, .226, -.1, 0, 0, 1, 1, 1, function (z) { z.cyl(.028, .028, .01, 8, PAL.ocre, 0, 0, 0, 1.5708, 0, 0); z.cyl(.012, .012, .014, 6, 0x1a1a1a, 0, 0, 0, 1.5708, 0, 0); });
        if (h === 'zh_casco' || h === 'zh_casco_mascara') q.zhEmblema(.048, PAL.zhRojo, PAL.oro, 0, .31, .226, -.1, 0, 0, !hi);
        if (h === 'marino') {   /* ancla del Mar Oriental */
          q.sub(0, .31, .226, -.1, 0, 0, 1, 1, 1, function (z) { z.box(.012, .1, .012, PAL.oro, 0, 0, 0); z.box(.06, .012, .012, PAL.oro, 0, .03, 0); z.tor(.03, .007, 4, 8, PAL.oro, 0, -.03, 0, 0, 0, 0, 3.14, 1, 1, 1); z.tor(.012, .005, 4, 7, PAL.oro, 0, .06, 0); });
        }
        snow(.17, .41, 0);
        break;
      }
      case 'funda': {    /* casco de punta con funda de tela (ref 10) */
        latheP(q, [[.215, .25], [.228, .28], [.215, .335], [.165, .385], [.08, .425], [.03, .445], [.012, .49]], sg, hc, 0, 0, 0, 1, 1, 1.08, 0, 0, 0);
        q.cyl(.03, .035, .04, 6, hc, 0, .45, 0); q.box(.3, .02, .1, 0x2a1a10, 0, .262, .212, .25, 0, 0); q.box(.26, .02, .08, 0x2a1a10, 0, .26, -.22, -.25, 0, 0);
        if (hi) { q.num(UN.ARMAS[S.arma] ? UN.ARMAS[S.arma].num || '' : '', 0, .31, .232, .011, 0xb03030, -.05, 0, 0); q.cord([[-.215, .2, .02], [-.21, .24, .08]], .006, shade(hc, .6)); chinStrap(q, 0x2a1a10, true); q.tor(.016, .004, 4, 8, PAL.celeste, .105, .3, .206, 0, 0, 0); }
        else if (X.mid) chinStrap(q, 0x2a1a10, false);
        snow(.14, .42, 0); break;
      }
      case 'gorra_plato': case 'gorra_plato_gen': {
        var gen = h === 'gorra_plato_gen', bandC = gen ? PAL.oro : (c.vivo || 0x1a1a1a), crown = hc;
        q.cyl(.2, .205, .075, sg, bandC === PAL.oro ? shade(crown, .8) : shade(crown, .75), 0, .3, 0, .12, 0, 0, 1, 1.08);
        latheP(q, [[.19, .335], [.245, .365], [.235, .39], [.1, .395], [0, .395]], sg, crown, 0, 0, 0, 1, 1, 1.08, .12, 0, 0);
        q.box(.27, .018, .12, 0x0e0c0a, 0, .275, .245, .32, 0, 0, .01);
        if (gen || hi) { q.box(.26, .006, .02, PAL.oro, 0, .285, .3, .32); q.tor(.19, .007, 3, 14, PAL.oro, 0, .318, 0, 1.5708 + .12, 0, 0, 6.2832, 1, 1.08, 1); }
        q.sol8(.045, PAL.oro, 0, .32, .222, .0, 0, 0, !hi);
        if (hi) { q.cyl(.012, .012, .01, 5, PAL.oro, .12, .33, .19, 1.5708, 0, 0); q.cyl(.012, .012, .01, 5, PAL.oro, -.12, .33, .19, 1.5708, 0, 0); q.box(.26, .012, .016, 0x14100c, 0, .24, .16, 0, 0, 0); }
        snow(.2, .4, 0); break;
      }
      case 'chaco': {
        latheP(q, [[.19, .2], [.2, .26], [.19, .44], [.17, .52]], sg, hc, 0, 0, 0, 1, 1, 1.05, .05, 0, 0);
        q.cyl(.172, .172, .03, sg, 0xf2f2ee, 0, .52, 0, .05, 0, 0, 1, 1.05); q.cyl(.19, .19, .02, sg, 0xf2f2ee, 0, .215, 0, .05, 0, 0, 1, 1.05);
        q.box(.27, .016, .09, 0x14100c, 0, .205, .225, .25, 0, 0);
        q.sph(.055, 8, 0xf6f6f0, 0, .59, .0, 1, 1.4, 1); q.cyl(.014, .02, .07, 5, PAL.latonA, 0, .54, 0);
        q.cyl(.05, .05, .012, 8, PAL.latonA, 0, .36, .2, 1.5708 + .05, 0, 0); q.cyl(.03, .03, .014, 8, PAL.celeste, 0, .36, .205, 1.5708, 0, 0);
        if (hi) { q.cord([[-.12, .49, .17], [-.2, .42, .12], [-.22, .33, .0], [-.2, .27, -.06]], .008, 0xf0f0ea); q.cord([[.12, .49, .17], [.2, .42, .12], [.22, .33, .0], [.2, .27, -.06]], .008, 0xf0f0ea); for (var s2 = -1; s2 <= 1; s2 += 2) q.box(.014, .24, .01, PAL.latonA, s2 * .165, .13, .08, 0, 0, s2 * .06); q.box(.2, .02, .01, PAL.latonA, 0, 0, .17); }
        snow(.17, .53, 0); break;
      }
      case 'salacot': {
        latheP(q, [[.37, .275], [.33, .29], [.25, .305], [.21, .33], [.205, .38], [.15, .44], [.07, .475], [.02, .49], [0, .495]], sg + 2, hc, 0, 0, 0, 1, 1, 1.0, .04, 0, 0);
        q.tor(.205, .018, 4, 14, shade(hc, .55), 0, .335, 0, 1.5708 + .04, 0, 0, 6.2832, 1, 1.0, 1); q.cyl(.02, .02, .035, 5, shade(hc, .7), 0, .5, 0);
        if (hi) { q.box(.16, .035, .012, 0x7a6a44, 0, .36, .205); q.sol8(.025, PAL.latonA, 0, .365, .212, 0, 0, 0, false); chinStrap(q, 0x3a2a1a, false); }
        snow(.18, .47, 0); break;
      }
      case 'husar': {
        q.cyl(.15, .17, .3, sg, 0x1a1a1c, 0, .33, 0, .05, 0, 0, 1, 1.05); q.dome(.152, sg, 0x1a1a1c, 0, .48, 0, 1, .4, 1.05);
        var bag = [[.12, .42, .06], [.18, .3, .02], [.16, .16, -.02]]; q.box(.14, .26, .08, PAL.gorroCab, .12, .35, .06, 0, 0, -.28);
        q.cord([[-.1, .2, .15], [-.17, .27, .12], [-.1, .38, .15], [.0, .45, .15]], .01, PAL.plata); if (hi) { q.cord([[.1, .2, .15], [.17, .27, .12], [.1, .38, .15], [0, .45, .15]], .01, PAL.plata); q.cord([[-.15, .2, .1], [-.19, .15, .0], [-.19, .15, -.1], [.19, .15, -.1], [.19, .15, 0], [.15, .2, .1]], .01, PAL.plata); }
        q.cone(.02, .2, 5, 0xf2f2ee, .02, .64, .08, .15, 0, 0); q.cyl(.026, .026, .06, 6, PAL.plata, .02, .53, .09, 0, 0, 0);
        q.box(.14, .1, .014, PAL.plata, 0, .27, .17); q.box(.27, .02, .08, 0x14100c, 0, .18, .17, .35, 0, 0);
        if (hi) { for (var k = -1; k <= 1; k += 2) { q.box(.014, .22, .014, 0xc8ccd0, k * .16, .1, .06, 0, 0, k * .06); for (var j = 0; j < 5; j++) q.box(.016, .02, .02, PAL.plata, k * .162, .02 + j * .045, .07); } }
        snow(.16, .66, 0); break;
      }
      case 'kepi': {
        latheP(q, [[.205, .25], [.22, .31], [.19, .44]], sg, hc, 0, 0, 0, 1, 1, 1.08, .08, 0, 0); q.cyl(.215, .21, .05, sg, PAL.rojoArt, 0, .275, 0, .08, 0, 0, 1, 1.08);
        q.cyl(.19, .19, .016, sg, shade(hc, .8), 0, .44, -.02, .08, 0, 0, 1, 1.08); q.box(.26, .016, .1, 0x0e0c0a, 0, .252, .236, .3, 0, 0);
        q.sol8(.035, PAL.plata, 0, .33, .226, .08, 0, 0, !hi); if (hi) { q.cord([[-.1, .4, .17], [.1, .4, .17]], .007, PAL.plata); q.cyl(.014, .014, .018, 5, PAL.plata, 0, .47, -.02); q.box(.015, .015, .015, PAL.plata, .21, .29, .06); }
        snow(.17, .44, 0); break;
      }
      case 'zh_gorra': {
        var gg = hc; q.cyl(.2, .205, .075, sg, shade(gg, .72), 0, .3, 0, .1, 0, 0, 1, 1.08);
        latheP(q, [[.19, .335], [.245, .365], [.235, .385], [.1, .39], [0, .39]], sg, gg, 0, 0, 0, 1, 1, 1.08, .1, 0, 0);
        q.box(.27, .018, .12, 0x0e0c0a, 0, .275, .245, .32, 0, 0, .01); q.zhEmblema(.055, PAL.zhRojo, PAL.oro, 0, .325, .222, .0, 0, 0, !hi);
        if (hi) { q.cord([[-.2, .27, .08], [-.1, .255, .19], [.1, .255, .19], [.2, .27, .08]], .008, PAL.oro); }
        snow(.2, .4, 0); break;
      }
      case 'conico': {
        latheP(q, [[.215, .245], [.2, .31], [.14, .39], [.07, .47], [.02, .56], [0, .58]], sg, hc, 0, 0, 0, 1, 1, 1.05, 0, 0, 0);
        q.tor(.205, .016, 4, 14, PAL.oro, 0, .3, 0, 1.5708, 0, 0, 6.2832, 1, 1.05, 1); q.cyl(.012, .012, .05, 4, PAL.oro, 0, .6, 0);
        q.cord([[0, .6, 0], [.02, .52, .0], [.03, .4, -.12], [.03, .28, -.2]], .014, PAL.zhRojo);
        q.box(.3, .02, .09, shade(hc, .8), 0, .255, .215, .3, 0, 0); if (hi) q.zhEmblema(.04, PAL.zhRojo, PAL.oro, 0, .34, .2, -.2, 0, 0, false);
        snow(.12, .5, 0); break;
      }
      case 'yelmo_lam': {
        latheP(q, [[.212, .25], [.226, .29], [.205, .35], [.14, .41], [.05, .445], [0, .455]], sg, hc, 0, 0, 0, 1, 1, 1.08, 0, 0, 0);
        q.tor(.215, .016, 4, 14, PAL.oro, 0, .262, 0, 1.5708, 0, 0, 6.2832, 1, 1.08, 1);
        for (var r = 0; r < (hi ? 5 : 2); r++) { latheP(q, [[.225 + r * .012, .25 - r * .055], [.235 + r * .012, .215 - r * .055], [.24 + r * .012, .2 - r * .055]], 8, r % 2 ? shade(hc, 1.5) : hc, 0, 0, -.01, 1, 1, 1.05, 0, 0, 0, 1.6, 3.0); }
        for (var s3 = -1; s3 <= 1; s3 += 2) for (var r2 = 0; r2 < (hi ? 4 : 1); r2++) q.box(.016, .06, .15, r2 % 2 ? shade(hc, 1.5) : hc, s3 * (.225 + r2 * .006), .22 - r2 * .055, .0, 0, 0, s3 * .12);
        q.box(.02, .1, .36, PAL.zhRojo, 0, .5, -.02, -.1, 0, 0); if (hi) { for (var p = 0; p < 7; p++) q.box(.016, .09, .018, PAL.zhRojo, 0, .5 - Math.abs(p - 3) * .015, -.16 + p * .045, 0, 0, 0); q.zhEmblema(.04, PAL.zhRojo, PAL.oro, 0, .33, .222, -.05, 0, 0, false); }
        q.box(.03, .12, .02, PAL.oro, 0, .26, .222); snow(.12, .46, 0); break;
      }
      case 'yelmo_catafracto': {
        latheP(q, [[.212, .25], [.228, .29], [.215, .35], [.16, .405], [.07, .44], [0, .45]], sg, hc, 0, 0, 0, 1, 1, 1.1, 0, 0, 0);
        q.box(.03, .035, .38, shade(hc, 1.2), 0, .45, -.02, 0, 0, 0); q.box(.022, .22, .02, shade(hc, 1.1), 0, .16, .215, 0, 0, 0);      /* cresta y nasal */
        q.box(.33, .025, .1, shade(hc, .9), 0, .262, .215, .15, 0, 0);
        for (var s4 = -1; s4 <= 1; s4 += 2) { q.box(.02, .2, .17, shade(hc, .95), s4 * .205, .14, .02, 0, 0, s4 * -.1); if (hi) q.box(.02, .17, .02, shade(hc, 1.3), s4 * .19, .1, .16, 0, 0, 0); }
        latheP(q, [[.226, .25], [.25, .15], [.27, .06], [.285, .0]], 10, shade(hc, .9), 0, 0, -.02, 1, 1, 1, 0, 0, 0, 1.9, 2.6);   /* cubrenuca */
        q.cone(.03, .17, 5, PAL.celeste, 0, .56, -.09, -.3, 0, 0); if (hi) q.sph(.03, 5, 0xf2f2f2, 0, .66, -.13);
        snow(.17, .45, 0); break;
      }
      case 'cuero_vuelo': {
        latheP(q, [[.2, .17], [.215, .24], [.195, .31], [.13, .36], [.05, .385], [0, .39]], sg, hc, 0, 0, 0, 1, 1, 1.07, -.3, 0, 0);
        for (var s5 = -1; s5 <= 1; s5 += 2) { q.box(.03, .17, .15, shade(hc, .85), s5 * .2, .13, .02); if (hi) q.box(.016, .02, .012, PAL.oro, s5 * .21, .1, .06); }
        q.box(.03, .045, .3, shade(hc, 1.2), 0, .37, 0); q.zhEmblema(.03, PAL.zhRojo, PAL.oro, 0, .3, .205, 0, 0, 0, !hi);
        if (X.has('gafas')) { q.box(.36, .035, .012, 0x2a2018, 0, .275, .19, 0, 0, 0); for (var s6 = -1; s6 <= 1; s6 += 2) { q.cyl(.055, .055, .035, 10, 0x4a4238, s6 * .075, .265, .195, 1.5708, 0, 0); q.cyl(.043, .043, .012, 10, 0x9ad8ff, s6 * .075, .265, .215, 1.5708, 0, 0); } }
        chinStrap(q, 0x2a1a10, false); snow(.15, .36, 0); break;
      }
      case 'velo': {
        q.box(.3, .055, .03, 0xf2f2ee, 0, .255, .175, .0, 0, 0); q.loft([{ y: -.03, a: .115, b: .115 }, { y: .1, a: .12, b: .12 }], sg, 2.2, 0xf2f2ee, false, false, 0, 0, -.0);
        latheP(q, [[.188, .22], [.2, .3], [.15, .37], [.06, .4], [0, .405]], sg, c.hat, 0, 0, -.015, 1, 1, 1.06, .08, 0, 0);
        for (var s7 = -1; s7 <= 1; s7 += 2) q.box(.03, .34, .3, c.hat, s7 * .195, .08, -.06, 0, 0, s7 * -.04);
        q.box(.4, .48, .05, c.hat, 0, .0, -.19, .0, 0, 0); q.box(.44, .1, .1, c.hat, 0, -.2, -.19, .0, 0, 0);
        snow(.17, .4, -.01); break;
      }
      case 'sombrero_ala': {
        latheP(q, [[.38, .19], [.34, .195], [.22, .2], [.17, .22], [.16, .34], [.13, .375], [.05, .385], [0, .38]], sg + 2, 0x5a4630, 0, 0, 0, 1, 1, 1, -.07, 0, .05);
        q.tor(.165, .012, 4, 14, 0x2a1a10, 0, .25, 0, 1.5708, 0, 0, 6.2832, 1, 1, 1); if (hi) { q.sph(.02, 5, PAL.latonA, .165, .25, 0); }
        snow(.17, .38, 0); break;
      }
      case 'gorra_vol': {
        q.cyl(.2, .205, .075, sg, shade(hc, .8), 0, .3, 0, .1, 0, 0, 1, 1.08);
        latheP(q, [[.19, .335], [.23, .365], [.225, .385], [.1, .39], [0, .39]], sg, hc, 0, 0, 0, 1, 1, 1.08, .1, 0, 0);
        q.box(.27, .018, .12, 0x1a1210, 0, .275, .245, .32, 0, 0); q.cyl(.03, .03, .012, 8, PAL.volSolapa, 0, .31, .215, 1.5708, 0, 0); q.cyl(.016, .016, .014, 6, 0xd8d0b0, 0, .31, .218, 1.5708, 0, 0);
        if (hi) q.box(.3, .012, .02, PAL.volSolapa, 0, .28, .18, .1, 0, 0);
        snow(.2, .4, 0); break;
      }
      case 'gorra_tanque': {
        latheP(q, [[.205, .17], [.22, .24], [.2, .31], [.14, .365], [.06, .39], [0, .395]], sg, hc, 0, 0, 0, 1, 1, 1.08, -.3, 0, 0);
        for (var s8 = -1; s8 <= 1; s8 += 2) q.box(.04, .2, .16, shade(hc, .9), s8 * .205, .1, .02); for (var i2 = 0; i2 < 3; i2++) q.box(.03, .3, .014, shade(hc, 1.2), (i2 - 1) * .1, .27, .0, 0, 0, 0);
        if (X.has('gafas_frente')) { q.box(.34, .03, .012, 0x2a2018, 0, .275, .19, 0, 0, 0); for (var s9 = -1; s9 <= 1; s9 += 2) { q.cyl(.05, .05, .03, 10, 0x3a3a3a, s9 * .075, .3, .2, 1.5708, 0, 0); q.cyl(.038, .038, .012, 10, 0x8ab0c0, s9 * .075, .3, .216, 1.5708, 0, 0); } }
        snow(.15, .36, 0); break;
      }
      default: break;
    }
    if (X.has('gafas_frente') && h !== 'gorra_tanque' && h !== 'cuero_vuelo' && X.mid) {        /* antiparras sobre el casco o la frente */
      q.box(.34, .03, .012, 0x2a2018, 0, .325, .19, -.3, 0, 0); for (var s10 = -1; s10 <= 1; s10 += 2) { q.cyl(.05, .05, .03, 10, 0x4a4238, s10 * .075, .335, .2, 1.2, 0, 0); q.cyl(.038, .038, .012, 10, 0x9ad8ff, s10 * .075, .338, .214, 1.2, 0, 0); }
    }
    /* cofia de malla (antidraco) y máscara de gas */
    if (X.has('cofia') && X.mid) {
      var mail = function (x, y, z) { return (Math.floor(y * 38) + Math.floor(Math.atan2(x, z) * 9)) % 2 ? shade(c.malla || 0x7a7e80, .72) : (c.malla || 0x7a7e80); };
      latheP(q, [[.2, .14], [.235, .08], [.255, .0], [.262, -.07]], sg, mail, 0, 0, -.01, 1, 1, 1.05, 0, 0, 0, 0, 6.2832);
      q.box(.3, .1, .02, shade(c.malla || 0x7a7e80, .8), 0, .02, .2);
    }
    if (X.has('mascara') || X.has('mascara_zh')) maskGas(X, q);
    if (X.has('embozo')) embozo(X, q);
    if (X.has('cuentas') && X.mid) { }
  }
  function maskGas(X, q) {
    var hi = X.hi, g = X.S.fac === 'zh' ? 0x2c2a28 : 0x3a3a34, hc = X.S.fac === 'zh' ? 0x4a4036 : 0x4a4a3c;
    q.sph(.185, hi ? 10 : 7, g, 0, .15, .02, 1, 1.0, 1.03); q.box(.3, .2, .02, shade(g, .8), 0, .1, .12);            /* careta sobre el rostro */
    for (var s = -1; s <= 1; s += 2) { q.cyl(.05, .05, .04, hi ? 12 : 7, 0x1a1c1c, s * .075, .215, .185, 1.5708, 0, 0); q.cyl(.038, .038, .014, hi ? 12 : 7, 0xc0a878, s * .075, .215, .205, 1.5708, 0, 0); q.cyl(.036, .036, .06, 8, hc, s * .15, .02, .15, 0, 0, 1.4, 1, 1); }
    q.cyl(.05, .06, .1, hi ? 10 : 7, hc, 0, .06, .215, 1.5708, 0, 0); q.cyl(.055, .055, .03, hi ? 10 : 7, shade(hc, .7), 0, .06, .27, 1.5708, 0, 0);
    if (hi) { for (var k = 0; k < 5; k++) q.box(.075, .006, .012, 0x1a1a1a, 0, .06 + (k - 2) * .012, .287); q.box(.35, .02, .01, 0x2a2a2a, 0, .25, -.15); }
  }

  /* ---- rostro anti-clones: v.skinC, v.cara (0 limpio,1 bigote,2 barba,3 perilla,4 patillas,5 manubrio,6 cicatriz), v.hairC, v.hairS (femenino 0 moño,1 melena corta,2 trenza) ---- */
  function buildHead(X) {
    var q = X.A.hd, S = X.S, v = X.v, sk = v.skinC, hairc = v.hairC, hi = X.hi, sg = hi ? 12 : X.mid ? 9 : 6, fem = S.sex === 'f', cara = v.cara, covers = headCovers(S.head, v);
    q.sph(.165, sg, sk, 0, .17, 0, fem ? .92 : .97, 1.1, 1.0);                                 /* cráneo */
    q.box(fem ? .17 : .22, fem ? .1 : .12, .2, sk, 0, .07, .025, 0, 0, 0, .01);               /* mandíbula */
    q.cyl(.07, .08, .13, 7, shade(sk, .92), 0, -.03, 0);                                          /* cuello */
    q.box(.05, .08, .055, shade(sk, .93), 0, .13, .175);                                         /* nariz */
    if (X.mid) {
      for (var s = -1; s <= 1; s += 2) {
        q.box(.04, .022, .01, 0x15110e, s * .072, .205, .162); if (hi) { q.box(.052, .03, .008, 0xe8e0d0, s * .072, .205, .158); q.box(.065, .014, .014, hairc, s * .073, .243, .16, 0, 0, s * -.1); q.sph(.028, 5, shade(sk, .95), s * .168, .16, 0, .5, 1, 1); }
        else q.box(.065, .014, .014, hairc, s * .073, .243, .16);
      }
      q.box(.075, .012, .01, fem ? 0xa83a3a : shade(sk, .6), 0, .078, .172);
      if (hi) { q.box(.04, .03, .03, shade(sk, .88), 0, .105, .2); q.box(.06, .016, .01, fem ? 0x8a2a2a : shade(sk, .7), 0, .06, .17); }
    }
    if (fem) {
      if (X.mid) for (var s2 = -1; s2 <= 1; s2 += 2) { q.box(.06, .012, .012, 0x1a1210, s2 * .072, .19, .165, 0, 0, 0); if (hi) q.box(.04, .03, .008, 0xe0a090, s2 * .1, .12, .155); }
      if (!covers.hair) {
        var hs = v.hairS;
        q.dome(.185, sg, hairc, 0, .165, -.01, 1, .98, 1.05); q.box(.34, .06, .03, hairc, 0, .27, .165, .2, 0, 0);
        if (hs === 0) { q.sph(.1, 7, hairc, 0, .22, -.2); q.box(.33, .3, .08, hairc, 0, .17, -.17); }
        else if (hs === 1) { for (var s3 = -1; s3 <= 1; s3 += 2) q.box(.05, .3, .32, hairc, s3 * .185, .08, -.02); q.box(.38, .32, .08, hairc, 0, .1, -.18); }
        else { q.box(.34, .22, .08, hairc, 0, .18, -.17); for (var i = 0; i < 5; i++) q.sph(.05, 5, hairc, 0, .1 - i * .085, -.23 - i * .004); }
      }
      return;
    }
    if (!covers.hair) {
      q.dome(.18, sg, hairc, 0, .175, -.005, 1, .94, 1.04); q.box(.34, .2, .06, hairc, 0, .15, -.16); q.box(.35, .045, .04, hairc, 0, .275, .15, .3, 0, 0);
      if (hi) for (var s4 = -1; s4 <= 1; s4 += 2) q.box(.03, .09, .1, hairc, s4 * .17, .2, .0);
    } else if (X.mid) q.box(.34, .12, .06, hairc, 0, .1, -.165);
    if (cara === 1 && X.mid) q.box(.14, .026, .03, hairc, 0, .098, .182);
    else if (cara === 2 && X.mid) { q.box(.27, .14, .09, hairc, 0, .035, .125); q.box(.15, .04, .04, hairc, 0, .095, .185); if (hi) q.box(.06, .08, .05, hairc, 0, -.03, .19); }
    else if (cara === 3 && X.mid) { q.box(.05, .09, .05, hairc, 0, .005, .185); q.box(.12, .022, .03, hairc, 0, .098, .182); }
    else if (cara === 4 && X.mid) { for (var s5 = -1; s5 <= 1; s5 += 2) q.box(.03, .16, .06, hairc, s5 * .165, .1, .06); }
    else if (cara === 5 && X.mid) { q.box(.16, .028, .035, hairc, 0, .1, .182); for (var s6 = -1; s6 <= 1; s6 += 2) q.box(.07, .02, .03, hairc, s6 * .1, .115, .178, 0, 0, s6 * .5); }
    else if (cara === 6 && X.mid) { q.box(.012, .1, .01, 0xe0c0a8, .07, .17, .17, 0, 0, .5); }
  }
  function headCovers(h, v) { h = v.headOver || h; return { hair: !!(h && ({ stahl: 1, stahl_remache: 1, stahl_ocre: 1, zh_casco: 1, zh_casco_mascara: 1, marino: 1, funda: 1, gorra_plato: 0, gorra_plato_gen: 0, husar: 1, chaco: 1, yelmo_lam: 1, yelmo_catafracto: 1, cuero_vuelo: 1, conico: 1, rapado: 1, gorra_tanque: 1, velo: 1, salacot: 0 })[h]) }; }

  /* ================================================================== EQUIPO (fichas). Cada una recibe X y se pega en la articulación que la mueve. */
  var EQ = {};
  function pouch(A, x, y, z, w, h, d, col, metal, hi) {
    A.box(w, h, d, col, x, y, z); A.box(w * 1.02, h * .36, d * 1.14, shade(col, .82), x, y + h * .34, z + d * .04); if (hi) button(A, x, y + h * .2, z + d * .6, metal || PAL.latonA, .012);
  }
  function beltRing(X, col, h, hex) { X.A.b.loft([{ y: .17 - h / 2, a: .3, b: .217 }, { y: .17 + h / 2, a: .3, b: .217 }], X.seg + 2, 2.6, col, false, false); }
  EQ.cinto = function (X) { var m = X.c.metal || PAL.latonA; beltRing(X, X.c.leather, .07); if (X.mid) { X.A.b.box(.1, .085, .02, m, 0, .17, .225, 0, 0, 0, .02); X.A.b.box(.06, .05, .024, shade(m, .45), 0, .17, .227, 0, 0, 0, 0); } };
  EQ.cinto_blanco = function (X) { beltRing(X, 0xf2f2ee, .08); if (X.mid) X.A.b.box(.1, .085, .02, PAL.plata, 0, .17, .225); };
  EQ.cinto_plata = function (X) { beltRing(X, PAL.plata, .05); if (X.mid) X.A.b.box(.1, .06, .02, PAL.plata, 0, .17, .225); };
  EQ.cinto_faja = function (X) { beltRing(X, X.c.vivo === PAL.oro ? PAL.oro : X.c.vivo, .11); if (X.mid) { X.A.b.box(.14, .14, .03, shade(X.c.vivo, .8), 0, .17, .228); X.A.b.sph(.05, 6, PAL.oro, 0, .17, .24); } };
  EQ.cinto_cuerda = function (X) { var A = X.A.b; A.tor(.295, .016, 4, X.hi ? 18 : 10, 0xd8ccb0, 0, .15, 0, 1.5708, 0, 0, 6.2832, 1, .72, 1); if (X.mid) { A.cord([[.04, .15, .22], [.07, .0, .25], [.08, -.2, .24]], .012, 0xd8ccb0); A.cord([[.0, .15, .22], [-.03, -.05, .24], [-.04, -.24, .23]], .012, 0xd8ccb0); } };
  EQ.cruzado = function (X) {
    var A = X.A.ch, lea = X.c.leather, m = X.c.metal || PAL.latonA, S = X.S; if (S.fac === 'zh') lea = shade(lea, 1.1);
    var p1 = strapT(X, A, -.2, .66, .26, .04, .05, lea, false), p2 = strapT(X, A, .2, .66, -.26, .04, .05, shade(lea, .9), false, .016);
    if (X.mid) { strapT(X, A, -.2, .66, .26, .04, .05, lea, true); strapT(X, A, .2, .66, -.26, .04, .05, shade(lea, .9), true, .016); }
    if (X.mid) buckle(A, 0, .35, tz(X, 0, .35) + .03, m, 0, .05);
    if (X.hi) { buckle(A, p1[2][0], p1[2][1], p1[2][2] + .01, m, .5, .036); buckle(A, p2[4][0], p2[4][1], p2[4][2] + .016, m, -.5, .036); }
  };
  EQ.cruzado_blanco = function (X) { var A = X.A.ch, w = 0xf2f2ee; strapT(X, A, -.2, .66, .26, .04, .06, w, false); strapT(X, A, .2, .66, -.26, .04, .06, shade(w, .95), false, .016); if (X.mid) buckle(A, 0, .35, tz(X, 0, .35) + .03, PAL.latonA, 0, .06); };
  EQ.sambrowne = function (X) { var A = X.A.ch; strapT(X, A, .28, .03, -.2, .66, .045, X.c.leather, false); if (X.mid) { strapT(X, A, .28, .03, -.2, .66, .045, X.c.leather, true); buckle(A, -.12, .52, tz(X, -.12, .52) + .02, X.c.metal || PAL.latonA, .5, .04); } };
  EQ.cart2 = function (X) { var A = X.A.b, l = X.c.leather; for (var s = -1; s <= 1; s += 2) { pouch(A, s * .14, .15, .245, .12, .13, .07, l, X.c.metal, X.hi); if (X.mid) pouch(A, s * .14 + s * .0, .15, .245, .0, .0, .0, l); } if (X.hi) for (var s2 = -1; s2 <= 1; s2 += 2) A.box(.1, .02, .075, shade(l, .7), s2 * .14, .08, .245); };
  EQ.cart3 = function (X) { var A = X.A.b, l = X.c.leather; for (var i = 0; i < 3; i++) pouch(A, .16 + i * .062 - .06, .1, .248, .058, .2, .07, shade(l, 1 - i * .04), X.c.metal, X.hi); A.box(.2, .02, .08, shade(l, .7), .16, .21, .25); pouch(A, -.15, .15, .245, .1, .13, .07, l, X.c.metal, X.hi); };
  EQ.cart3x2 = function (X) { var A = X.A.b, l = shade(X.c.leather, 1.2); for (var s = -1; s <= 1; s += 2) for (var i = 0; i < 3; i++) pouch(A, s * (.17 + i * .052 - .05), .08, .247, .05, .2, .07, shade(0x6a6648, 1 - i * .05), X.c.metal, false); };
  EQ.canteen = function (X) {
    var A = X.A.b, s = X.v.flip ? -1 : 1, cov = 0x74745a;
    A.cyl(.075, .08, .22, X.hi ? 10 : 6, cov, s * .31, -.04, -.1, 0, 0, 0, .8, 1.3); A.cyl(.04, .04, .05, 6, PAL.aceroClaro, s * .31, .1, -.1);
    if (X.mid) { A.box(.04, .16, .1, X.c.leather, s * .34, .0, -.1); A.cyl(.07, .07, .05, 8, PAL.aceroClaro, s * .31, .13, -.1, 0, 0, 0, .8, 1.3); }
    if (X.hi) A.box(.02, .24, .02, X.c.leather, s * .31, -.02, -.02);
  };
  EQ.bolsa_pan = function (X) { var A = X.A.b, s = X.v.flip ? 1 : -1; A.box(.07, .2, .22, 0x8a8460, s * .31, -.05, -.02); if (X.mid) { A.box(.075, .07, .23, shade(0x8a8460, .8), s * .31, .04, -.02); A.box(.02, .22, .02, X.c.leather, s * .31, -.04, .1); } };
  EQ.bayo = function (X) { var A = X.A.b, s = X.v.flip ? -1 : 1; A.box(.03, .32, .045, 0x2a2420, s * .26, -.18, .07, .15, 0, s * -.08); A.box(.035, .06, .05, 0x4a3a2a, s * .24, 0.02, .09, .15, 0, s * -.08); if (X.hi) A.sph(.02, 5, PAL.latonA, s * .235, .05, .1); };
  EQ.pala = function (X) { var A = X.A.b, s = X.v.flip ? 1 : -1; A.box(.15, .21, .014, 0x4a4e52, s * .26, -.12, -.17, .12, 0, 0); A.box(.03, .17, .03, PAL.madera, s * .26, -.0, -.17, .12, 0, 0); if (X.hi) { A.box(.17, .02, .02, 0x2a2420, s * .26, -.02, -.17); A.cyl(.012, .012, .02, 5, PAL.latonA, s * .26, -.02, -.155, 1.5708, 0, 0); } };
  EQ.granada = function (X) { var A = X.A.b; A.sph(.045, 6, 0x4a5a3a, .1, .11, -.24, 1, 1.2, 1); A.cyl(.02, .02, .03, 5, 0x2a2a2a, .1, .17, -.24); };
  EQ.granada_mango = function (X) { var A = X.A.ch; A.sub(.15, .3, .25, 0, 0, .62, 1, 1, 1, function (q) { q.cyl(.014, .014, .3, 5, PAL.madera, 0, -.06, 0); q.cyl(.045, .045, .12, X.hi ? 8 : 5, 0x5a6a48, 0, .14, 0); if (X.hi) { q.cyl(.046, .046, .014, 8, 0x3a3a30, 0, .12, 0); q.cyl(.046, .046, .014, 8, 0x3a3a30, 0, .17, 0); } }); };
  EQ.manta = function (X) { var A = X.A.ch; A.cyl(.075, .075, .6, X.hi ? 8 : 5, shade(X.c.hat || PAL.lonaOsc, .8), 0, .69, -.32, 0, 0, 1.5708); if (X.mid) { A.cyl(.077, .077, .03, 8, X.c.leather, -.2, .69, -.32, 0, 0, 1.5708); A.cyl(.077, .077, .03, 8, X.c.leather, .2, .69, -.32, 0, 0, 1.5708); } };
  function packStraps(X) { var A = X.A.ch, l = X.c.leather; for (var s = -1; s <= 1; s += 2) { strapT(X, A, s * .2, .68, s * .2, .06, .05, l, false, .012); if (X.mid) buckle(A, s * .2, .2, tz(X, s * .2, .2) + .02, X.c.metal || PAL.latonA, 0, .04); } if (X.mid) { strapT(X, A, -.2, .5, .2, .5, .03, shade(l, .9), false, .02); } }
  EQ.mochila = function (X) {                       /* ref 10: mochila de piel de marcha con cantimplora de rancho arriba y manta enrollada */
    var A = X.A.ch, pk = X.c.pack || PAL.cuero2, fur = function (x, y, z) { return shade(pk, .9 + hash3(x * 60, y * 60, z * 60) * .3); };
    A.box(.46, .44, .2, X.hi ? fur : pk, 0, .38, -.3); if (X.mid) { A.box(.48, .06, .22, shade(pk, .75), 0, .6, -.3); A.box(.26, .12, .06, PAL.aceroClaro, 0, .45, -.42); A.box(.28, .02, .07, shade(pk, .6), 0, .38, -.42); }
    A.cyl(.08, .08, .5, X.hi ? 9 : 6, shade(X.c.hat || PAL.lonaOsc, .75), 0, .72, -.3, 0, 0, 1.5708); if (X.mid) { A.cyl(.082, .082, .03, 8, X.c.leather, -.14, .72, -.3, 0, 0, 1.5708); A.cyl(.082, .082, .03, 8, X.c.leather, .14, .72, -.3, 0, 0, 1.5708); }
    if (X.hi) { A.box(.05, .02, .02, PAL.latonA, .18, .5, -.42); A.box(.05, .02, .02, PAL.latonA, -.18, .5, -.42); A.cyl(.04, .04, .1, 8, PAL.aceroClaro, .15, .12, -.38, 0, 0, 0); }
    if (X.v.snow && X.mid) A.sph(.2, 6, PAL.nieve, 0, .8, -.3, 1.1, .3, .9);
    packStraps(X);
  };
  EQ.mochila_alpina = function (X) {
    var A = X.A.ch, pk = X.c.pack || 0x4a3a28; A.box(.38, .52, .2, pk, 0, .34, -.3); if (X.mid) { A.box(.4, .1, .22, shade(pk, .8), 0, .62, -.3); for (var s = -1; s <= 1; s += 2) A.box(.08, .2, .08, shade(pk, 1.1), s * .24, .2, -.3); A.tor(.1, .02, 4, 10, 0xb0a070, 0, .35, -.43, 0, 0, 0, 6.2832, 1, 1.3, 1); }
    if (X.hi) { A.cyl(.012, .012, .7, 5, PAL.madera, -.18, .4, -.42, .0, 0, .06); A.box(.1, .02, .03, 0x6a6e70, -.2, .76, -.42); }
    if (X.v.snow && X.mid) A.sph(.17, 6, PAL.nieve, 0, .62, -.3, 1.1, .3, .95);
    packStraps(X);
  };
  EQ.mochila_ligera = function (X) { var A = X.A.ch, pk = X.c.pack || 0x6a5a3c; A.box(.36, .3, .16, pk, 0, .38, -.27); A.cyl(.07, .07, .42, 7, shade(pk, .8), 0, .56, -.27, 0, 0, 1.5708); if (X.mid) A.box(.3, .06, .17, shade(pk, .75), 0, .5, -.27); packStraps(X); };
  EQ.mochila_zap = EQ.mochila_ligera;
  EQ.tirantes = function (X) { var A = X.A.ch, l = X.c.leather; for (var s = -1; s <= 1; s += 2) { strapT(X, A, s * .17, .68, s * .24, .1, .06, l, false, .01); strapT(X, A, s * .17, .68, s * .24, .1, .06, l, true, .01); if (X.hi) { buckle(A, s * .2, .4, tz(X, s * .2, .4) + .02, PAL.latonA, 0, .04); } } };
  EQ.rodilleras = function (X) { ['k1', 'k2'].forEach(function (k) { var A = X.A[k]; A.sph(.1, X.hi ? 8 : 5, X.c.leather || 0x5a3a24, 0, .02, .115, 1.0, .95, .48); if (X.hi) { A.box(.2, .02, .04, shade(X.c.leather, .7), 0, .11, .12); A.box(.2, .02, .04, shade(X.c.leather, .7), 0, -.07, .12); } }); };
  EQ.bufanda = function (X) { var A = X.A.ch; A.loft([{ y: .68, a: .18, b: .16 }, { y: .78, a: .16, b: .15 }], X.seg, 2.2, X.c.vivo === PAL.celeste ? 0xd8d4c8 : X.c.vivo, false, false); if (X.mid) A.box(.09, .36, .02, X.c.vivo === PAL.celeste ? 0xd8d4c8 : X.c.vivo, .08, .52, tz(X, .08, .5) + .03, 0, 0, .04); };
  EQ.bufanda_roja = function (X) { var A = X.A.ch; A.loft([{ y: .68, a: .18, b: .16 }, { y: .78, a: .16, b: .15 }], X.seg, 2.2, PAL.zhRojo, false, false); if (X.mid) { A.box(.09, .4, .02, PAL.zhRojo, .09, .5, tz(X, .09, .5) + .03, 0, 0, .04); A.box(.09, .3, .02, shade(PAL.zhRojo, .8), -.12, .5, -.2, 0, 0, .1); } };
  EQ.delantal = function (X) { X.A.b.box(.32, .32, .02, X.c.leather, 0, -.12, .225, .05, 0, 0); if (X.hi) { X.A.b.box(.14, .1, .026, shade(X.c.leather, .8), 0, -.08, .238); } };
  EQ.herramientas = function (X) {
    var A = X.A.b; A.box(.04, .26, .05, PAL.madera, -.22, -.04, -.22, .2, 0, 0); A.box(.13, .06, .05, 0x4a4e52, -.22, .1, -.22, .2, 0, 0);   /* martillo */
    A.box(.14, .015, .22, 0x4a4e52, .14, .08, -.24, 0, 0, 0); A.box(.015, .24, .03, 0x2a2420, .2, -.02, -.24); A.box(.015, .24, .03, 0x2a2420, .08, -.02, -.24);                                 /* alicate */
    if (X.mid) pouch(A, .0, .12, -.235, .14, .12, .07, X.c.leather, X.c.metal, X.hi);
  };
  EQ.tanques = function (X) {                      /* ref 11: lanzallamas: dos tanques de combustible y botella de presión, manguera */
    var A = X.A.ch, m = 0x5a5e52, sg = X.hi ? 12 : 8;
    for (var s = -1; s <= 1; s += 2) { A.cyl(.1, .1, .58, sg, m, s * .13, .34, -.32); A.sph(.1, sg, shade(m, 1.1), s * .13, .63, -.32, 1, .5, 1); A.sph(.1, sg, shade(m, .9), s * .13, .05, -.32, 1, .5, 1); if (X.mid) { A.tor(.102, .012, 4, 10, 0x2a2a2a, s * .13, .2, -.32, 1.5708, 0, 0); A.tor(.102, .012, 4, 10, 0x2a2a2a, s * .13, .5, -.32, 1.5708, 0, 0); } }
    A.cyl(.07, .07, .4, sg, 0x7a2a20, 0, .42, -.45); A.sph(.07, 8, 0x7a2a20, 0, .62, -.45); if (X.mid) { A.cyl(.025, .025, .06, 6, PAL.latonA, 0, .7, -.45); A.cord([[.13, .64, -.32], [.2, .7, -.4], [.3, .55, -.34], [.4, .3, -.2], [.36, .15, .0]], .018, 0x1a1a1a, 5); }
    strapT(X, A, -.2, .66, -.2, .08, .05, X.c.leather, false, .012); strapT(X, A, .2, .66, .2, .08, .05, X.c.leather, false, .012);
  };
  EQ.cintas_mg = function (X) {
    var A = X.A.ch, br = PAL.latonA; [[-.2, .66, .26, .04, 1], [.2, .66, -.26, .04, 1]].forEach(function (p, i) {
      var pts = strapT(X, A, p[0], p[1], p[2], p[3], .06, 0x6a6a50, false, .012 + i * .012);
      if (X.mid) for (var k = 0; k < (X.hi ? 12 : 5); k++) { var t = (k + .5) / (X.hi ? 12 : 5), x = lerp(p[0], p[2], t), y = lerp(p[1], p[3], t); A.cyl(.012, .012, .035, 4, br, x, y, tz(X, x, y) + .028 + i * .012, 1.5708, 0, 0); }
    });
  };
  EQ.cajas_mun = function (X) { var A = X.A.b; A.box(.2, .17, .12, 0x5a5e4a, -.28, -.02, -.1); A.box(.04, .04, .12, X.c.leather, -.28, .1, -.1); if (X.hi) { A.box(.2, .02, .125, 0x3a3e30, -.28, .06, -.1); A.box(.2, .17, .12, 0x5a5e4a, .28, -.04, -.14); } };
  EQ.hombreras = function () { };       /* las dibuja shoulderBoards() */
  EQ.hombreras_flecos = EQ.hombreras_placa = EQ.vivo_manga = EQ.vivo_frente = EQ.solapas_blancas = EQ.botones = EQ.botones_plata = EQ.botones_doble = EQ.guantes_cuero = EQ.guantes_blancos = EQ.guantes_sin_dedos = EQ.guantes_mano = EQ['puños_granate'] = EQ['puños_rojos'] = EQ.galones_manga = EQ.brazaletes = EQ.brazaletes_rojos = EQ.botas_correas = EQ.cofia = EQ.mascara = EQ.mascara_zh = EQ.hombro_desnudo = EQ.vendas = EQ.gafas = EQ.gafas_frente = EQ.espuelas = EQ.bolsillos = EQ.mascara_cuello = EQ.cuerda_ = EQ.faldar_ = function () { };
  EQ.pistolera = function (X) { var A = X.A.b, s = X.v.flip ? 1 : -1; A.box(.09, .2, .13, 0x2a1a10, s * .27, -.1, .1, 0, 0, s * .06); A.box(.095, .05, .135, 0x1a1008, s * .27, .0, .1); if (X.hi) { button(A, s * .27, -.03, .17, PAL.latonA, .012); A.box(.012, .06, .03, 0x6a4a2a, s * .27, .06, .06); } };
  EQ.prism = function (X) { var A = X.A.ch; for (var s = -1; s <= 1; s += 2) { A.cyl(.04, .05, .15, X.hi ? 8 : 5, 0x1a1a1c, s * .05, .27, tz(X, s * .05, .27) + .07, 1.5708, 0, 0); A.cyl(.052, .052, .03, 7, 0x2a2a2e, s * .05, .27, tz(X, s * .05, .27) + .15, 1.5708, 0, 0); } A.box(.1, .04, .1, 0x1a1a1c, 0, .29, tz(X, 0, .29) + .06); if (X.mid) A.strap([[-.12, .72, .05], [-.03, .3, tz(X, -.03, .3) + .05], [.03, .3, tz(X, .03, .3) + .05], [.12, .72, .05]], .02, .012, 0x2a1a10, [0, 0, 1]); };
  EQ.mapas = function (X) { var A = X.A.b, s = X.v.flip ? -1 : 1; A.box(.04, .24, .18, 0x8a6a3a, s * .31, -.06, .0); A.box(.045, .06, .185, 0x5a4020, s * .31, .06, .0); };
  EQ.cuaderno = function (X) { X.A.ch.box(.1, .13, .02, 0xd8d0b0, .2, .42, tz(X, .2, .42) + .025, 0, 0, .1); X.A.ch.box(.02, .13, .022, PAL.burdeos, .152, .42, tz(X, .15, .42) + .03, 0, 0, .1); };
  EQ.bandolera = function (X) { var A = X.A.ch, pts = strapT(X, A, .2, .66, -.26, .04, .06, X.c.leather, false, .012); if (X.mid) for (var k = 0; k < (X.hi ? 12 : 4); k++) { var t = (k + .5) / (X.hi ? 12 : 4), x = lerp(.2, -.26, t), y = lerp(.66, .04, t); A.cyl(.013, .013, .045, 4, PAL.latonA, x, y, tz(X, x, y) + .03, 1.5708, 0, 0.0); } };

  /* ---- armaduras y piezas especiales ---- */
  function scaleRows(X, back) {
    var A = X.A.ch, col = X.c.escama || 0x5a5e5c, n = X.hi ? 6 : 4, ys = .62, rows = X.hi ? 7 : 4;
    var shadeF = function (x, y, z) { return mixc(col, 0x8a8e90, hash3(Math.floor(x * 25), Math.floor(y * 25), Math.floor(z * 25)) * .35); };
    for (var r = 0; r < rows; r++) {
      var y = ys - r * (.6 / rows), ab = tAt(X.secs, y), a = ab[0] - .02, cnt = Math.round(a * 2 / .067), off = (r % 2) * .033;
      for (var i = 0; i < cnt; i++) {
        var x = -a + (i + .5) * (2 * a / cnt) + off * 0; var z = tz(X, x, y, back) + (back ? -.02 : .022), u = clamp(Math.abs(x) / ab[0], 0, .98), rotY = Math.asin(u * .9) * (x < 0 ? -1 : 1);
        A.cyl(.04, .04, .012, 6, shadeF, x, y, z, 1.5708 + (back ? .35 : -.35), (back ? 3.1416 : 0) + (back ? -rotY : rotY), 0, 1, 1.15, .03);
      }
    }
    A.loft([{ y: .02, a: tAt(X.secs, .02)[0] + .012, b: tAt(X.secs, .02)[1] + .012 }, { y: .66, a: tAt(X.secs, .66)[0] + .004, b: tAt(X.secs, .66)[1] + .004 }], X.seg, TE, shade(col, .55), false, false);
  }
  EQ.escamas = function (X) {
    var A = X.A.ch, col = X.c.escama || 0x5a5e5c;
    if (X.hi) { scaleRows(X, false); scaleRows(X, true); }
    else if (X.mid) { for (var r = 0; r < 5; r++) { var y = .6 - r * .12, ab = tAt(X.secs, y); A.loft([{ y: y + .06, a: ab[0] + .014, b: ab[1] + .014 }, { y: y - .06, a: ab[0] + .026, b: ab[1] + .026 }], X.seg, TE, r % 2 ? shade(col, .8) : shade(col, 1.15), false, false); } }
    else A.loft([{ y: .02, a: .345, b: .225 }, { y: .64, a: .335, b: .21 }], X.seg, TE, col, false, false);
    if (X.mid) { A.loft([{ y: .66, a: .2, b: .16 }, { y: .74, a: .17, b: .15 }], X.seg, 2.4, shade(col, 1.1), false, false); }          /* gorguera */
    var lea = X.c.leather; for (var s = -1; s <= 1; s += 2) { strapT(X, A, s * .19, .68, s * .21, .04, .045, lea, false, .035); }
    strapT(X, A, -.2, .66, .26, .04, .05, lea, false, .04); if (X.hi) buckle(A, .0, .35, tz(X, 0, .35) + .05, PAL.latonA, 0, .05);
  };
  EQ.peto_placas = function (X) {
    var A = X.A.ch, cr = X.c.peto, rj = X.c.rojo || PAL.rojoCaz;
    A.loft([{ y: .1, a: tAt(X.secs, .1)[0] + .012, b: tAt(X.secs, .1)[1] + .012 }, { y: .62, a: tAt(X.secs, .62)[0] + .008, b: tAt(X.secs, .62)[1] + .008 }], X.seg, TE, rj, false, false);
    var ys = X.hi ? [.55, .43, .31, .19] : [.52, .34];
    for (var i = 0; i < ys.length; i++) { var y = ys[i], ab = tAt(X.secs, y); A.loft([{ y: y + .07, a: ab[0] + .02 + i * .004, b: ab[1] + .026 }, { y: y - .07, a: ab[0] + .03 + i * .004, b: ab[1] + .034 }], X.seg, TE, i % 2 ? shade(cr, .85) : cr, false, false); }
    if (X.mid) { A.sph(.2, X.hi ? 9 : 6, cr, 0, .6, .13, 1.2, .5, .75); A.box(.03, .4, .03, shade(cr, .75), 0, .38, tz(X, 0, .38) + .04); }
    if (X.hi) for (var k = 0; k < 6; k++) { var yy = .56 - (k >> 1) * .12, xx = (k % 2 ? 1 : -1) * .2; A.cyl(.012, .012, .012, 5, 0x6a6a60, xx, yy, tz(X, xx, yy) + .036, 1.5708, 0, 0); }
    for (var s = -1; s <= 1; s += 2) { strapT(X, A, s * .17, .72, s * .2, .1, .06, 0x6a5a38, false, .05); strapT(X, A, s * .17, .72, s * .2, .1, .06, 0x6a5a38, true, .02); if (X.mid) buckle(A, s * .2, .42, tz(X, s * .2, .42) + .055, PAL.latonA, 0, .04); }
  };
  EQ.chaleco_carg = function (X) {
    var A = X.A.ch, cv = X.c.chaleco || 0x5c5e44;
    A.loft([{ y: .12, a: tAt(X.secs, .12)[0] + .012, b: tAt(X.secs, .12)[1] + .014 }, { y: .6, a: tAt(X.secs, .6)[0] + .01, b: tAt(X.secs, .6)[1] + .012 }], X.seg, TE, cv, false, false);
    for (var s = -1; s <= 1; s += 2) for (var r = 0; r < (X.hi ? 3 : 2); r++) for (var c = 0; c < 2; c++) pouch(A, s * (.1 + c * .09), .36 - r * .0 - (X.hi ? 0 : 0) + (c ? .0 : 0) - r * .0, tz(X, s * (.1 + c * .09), .36) + .045, .08, .14, .07, shade(cv, .95 - c * .05), PAL.latonA, X.hi);
    if (X.mid) for (var s2 = -1; s2 <= 1; s2 += 2) strapT(X, A, s2 * .15, .68, s2 * .2, .1, .05, shade(cv, .8), false, .04);
  };
  EQ.arnes = function (X) {
    var A = X.A.ch, l = X.c.leather, m = PAL.oro; strapT(X, A, -.2, .66, .26, .04, .065, l, false, .012); strapT(X, A, .2, .66, -.26, .04, .065, l, false, .02); strapT(X, A, -.15, .24, .15, .24, .06, l, false, .014);
    if (X.mid) { A.tor(.035, .01, 4, 10, m, 0, .35, tz(X, 0, .35) + .035, 0, 0, 0); A.tor(.03, .008, 4, 10, m, -.16, .5, tz(X, -.16, .5) + .03, 0, 0, 0); A.tor(.03, .008, 4, 10, m, .16, .5, tz(X, .16, .5) + .03, 0, 0, 0); }
    strapT(X, A, -.2, .66, .26, .04, .065, l, true, .012); strapT(X, A, .2, .66, -.26, .04, .065, l, true, .02);
    if (X.hi) { A.box(.1, .1, .06, 0x2a2420, 0, .5, -.24); A.tor(.07, .012, 4, 10, m, 0, .65, -.22, 0, 0, 0); }
    if (X.mid) { X.A.b.tor(.1, .014, 4, 10, m, .28, .06, .0, 0, 1.5708, 0); }
  };
  EQ.cuerda = function (X) { X.A.b.tor(.09, .03, 4, X.hi ? 12 : 7, 0xb0a070, -.3, .0, .05, 0, 1.5708, 0, 6.2832, 1, 1, 1.6); };
  EQ.guantes_largos = function () { };
  EQ.lamelar = function (X) {
    var A = X.A.ch, lam = X.c.lamela || 0x2a2630, red = PAL.zhRojo, rows = X.hi ? 7 : X.mid ? 4 : 1;
    for (var i = 0; i < rows; i++) { var y = .6 - i * (.56 / rows), ab = tAt(X.secs, y), h = .56 / rows; A.loft([{ y: y + h * .52, a: ab[0] + .014, b: ab[1] + .016 }, { y: y - h * .52, a: ab[0] + .026, b: ab[1] + .03 }], X.seg + 2, TE, i % 2 ? shade(lam, 1.5) : lam, false, false); if (X.hi) A.loft([{ y: y - h * .5, a: ab[0] + .03, b: ab[1] + .034 }, { y: y - h * .56, a: ab[0] + .03, b: ab[1] + .034 }], X.seg, TE, red, false, false); }
    if (X.mid) { A.loft([{ y: .64, a: .22, b: .17 }, { y: .74, a: .17, b: .15 }], X.seg, 2.4, shade(lam, 1.2), false, false); A.box(.14, .2, .02, PAL.oro, 0, .42, tz(X, 0, .42) + .036); A.zhEmblema(.06, PAL.zhRojo, PAL.oro, 0, .42, tz(X, 0, .42) + .05, 0, 0, 0, !X.hi); }
  };
  EQ.faldar = function (X) { ['l1', 'l2'].forEach(function (j) { var A = X.A[j], rows = X.hi ? 4 : 2; for (var i = 0; i < rows; i++) A.loft([{ y: .06 - i * .1, a: .185 + i * .01, b: .2 + i * .01 }, { y: -.03 - i * .1, a: .19 + i * .014, b: .205 + i * .014 }], X.seg, 2.4, i % 2 ? shade(X.c.lamela || 0x2a2630, 1.5) : X.c.lamela || 0x2a2630, false, false); }); };
  EQ.hombreras_lam = function (X) { ['aR', 'aL'].forEach(function (j) { var A = X.A[j], rows = X.hi ? 3 : 2; for (var i = 0; i < rows; i++) A.loft([{ y: .12 - i * .07, a: .13 + i * .012, b: .14 + i * .012 }, { y: .06 - i * .07, a: .135 + i * .012, b: .145 + i * .012 }], X.seg, 2.4, i % 2 ? shade(X.c.lamela || 0x2a2630, 1.5) : X.c.lamela || 0x2a2630, false, false); if (X.mid) A.sph(.05, 5, PAL.oro, 0, .14, 0); }); };
  EQ.brazales = function (X) { ['eR', 'eL'].forEach(function (j) { X.A[j].loft([{ y: -.1, a: .088, b: .094 }, { y: -.3, a: .08, b: .086 }], X.seg, 2.4, X.c.metal, false, false); if (X.hi) X.A[j].tor(.088, .008, 4, 10, PAL.oro, 0, -.1, 0, 1.5708, 0, 0); }); };
  EQ.coraza = function (X) {
    var A = X.A.ch, m = X.c.metal, mm = shade(m, .8), ab;
    A.loft([{ y: .12, a: tAt(X.secs, .12)[0] + .018, b: tAt(X.secs, .12)[1] + .024 }, { y: .34, a: tAt(X.secs, .34)[0] + .03, b: tAt(X.secs, .34)[1] + .036 }, { y: .6, a: tAt(X.secs, .6)[0] + .024, b: tAt(X.secs, .6)[1] + .03 }, { y: .68, a: .28, b: .17 }], X.seg + 2, TE, m, false, false);
    if (X.mid) { A.box(.03, .5, .03, shade(m, 1.2), 0, .38, tz(X, 0, .38) + .06); for (var i = 0; i < (X.hi ? 3 : 1); i++) A.loft([{ y: .1 - i * .07, a: .34 + i * .01, b: .235 + i * .01 }, { y: .02 - i * .07, a: .345 + i * .012, b: .24 + i * .012 }], X.seg, TE, i % 2 ? mm : m, false, false); A.loft([{ y: .66, a: .22, b: .17 }, { y: .75, a: .17, b: .15 }], X.seg, 2.4, mm, false, false); }
    ['aR', 'aL'].forEach(function (j) { if (X.mid) { X.A[j].sph(.15, X.hi ? 9 : 6, m, 0, .08, 0, 1.1, .8, 1.15); if (X.hi) X.A[j].loft([{ y: .0, a: .125, b: .13 }, { y: -.1, a: .12, b: .125 }], X.seg, 2.4, mm, false, false); } });
    ['eR', 'eL'].forEach(function (j) { if (X.mid) X.A[j].loft([{ y: -.06, a: .09, b: .097 }, { y: -.3, a: .082, b: .09 }], X.seg, 2.4, m, false, false); if (X.hi) X.A[j].sph(.07, 6, m, 0, .0, .0, 1, .8, 1.1); });
    ['l1', 'l2'].forEach(function (j) { if (X.mid) X.A[j].loft([{ y: -.0, a: .152, b: .165 }, { y: -.3, a: .122, b: .136 }], X.seg, 2.4, m, false, false); });
    ['k1', 'k2'].forEach(function (j) { if (X.mid) { X.A[j].loft([{ y: .0, a: .108, b: .122 }, { y: -.26, a: .102, b: .112 }], X.seg, 2.4, m, false, false); X.A[j].sph(.095, 6, m, 0, .0, .08, 1, .9, .8); } });
  };
  EQ.tabardo = function (X) { var A = X.A.ch, tc = X.c.tabardo || PAL.celeste; A.box(.4, .62, .02, tc, 0, .28, tz(X, 0, .28) + .07, .02, 0, 0); A.box(.4, .62, .02, tc, 0, .28, tz(X, 0, .28, true) - .07, -.02, 0, 0); if (X.mid) { A.sol8(.075, 0xf2f2ee, 0, .38, tz(X, 0, .38) + .085, 0, 0, 0, !X.hi); A.box(.4, .03, .022, PAL.plata, 0, -.02, tz(X, 0, .0) + .07); } };
  EQ.alamares = function (X) {                    /* ref 18: alamares de plata sobre el dolmán negro */
    var A = X.A.ch, hi = X.hi; for (var i = 0; i < (hi ? 7 : 4); i++) {
      var y = .62 - i * (hi ? .088 : .15), w = .22 - i * .004, z = tz(X, 0, y) + .012;
      A.cord([[-w, y, tz(X, -w, y) + .012], [-w * .5, y + .004, tz(X, -w * .5, y) + .012], [0, y, z], [w * .5, y + .004, tz(X, w * .5, y) + .012], [w, y, tz(X, w, y) + .012]], .009, PAL.plata);
      if (X.mid) { button(A, -w * .45, y, z + .003, PAL.plata, .017); button(A, w * .45, y, z + .003, PAL.plata, .017); button(A, 0, y, z + .003, PAL.plata, .017); }
      if (hi) { A.tor(.02, .005, 4, 8, PAL.plata, -w - .005, y, tz(X, -w, y) + .014, 0, 0, 0); A.tor(.02, .005, 4, 8, PAL.plata, w + .005, y, tz(X, w, y) + .014, 0, 0, 0); }
    }
    if (X.mid) { A.loft([{ y: -.05, a: .3, b: .205 }, { y: -.02, a: .3, b: .205 }], X.seg, TE, PAL.plata, false, false); A.loft([{ y: .7, a: .152, b: .132 }, { y: .74, a: .152, b: .132 }], X.seg, 2.4, PAL.plata, false, false); }
  };
  /* --- élite «Sol de Hierro» --- */
  EQ.lamelar_arg = function (X) {            /* coraza laminar de cuero con cordón de oro y sol de ocho rayos en el pecho */
    var A = X.A.ch, lam = X.c.lamela || PAL.cuero, rows = X.hi ? 6 : X.mid ? 3 : 1;
    for (var i = 0; i < rows; i++) { var y = .62 - i * (.5 / rows), ab = tAt(X.secs, y), h = .5 / rows; A.loft([{ y: y + h * .52, a: ab[0] + .012, b: ab[1] + .016 }, { y: y - h * .52, a: ab[0] + .022, b: ab[1] + .028 }], X.seg + 2, TE, i % 2 ? shade(lam, 1.18) : lam, false, false); if (X.hi) A.loft([{ y: y - h * .5, a: ab[0] + .026, b: ab[1] + .031 }, { y: y - h * .56, a: ab[0] + .026, b: ab[1] + .031 }], X.seg, TE, PAL.oro, false, false); }
    if (X.mid) A.sol8(.05, PAL.latonA, 0, .48, tz(X, 0, .48) + .045, 0, 0, 0, !X.hi);
  };
  EQ.faja_celeste = function (X) {           /* faja de seda celeste anudada a la izquierda, con caída */
    var col = X.c.faja || PAL.celeste; beltRing(X, col, .13);
    if (X.mid) { X.A.b.box(.1, .1, .04, shade(col, .85), -.17, .16, tz(X, -.17, .17) + .02); X.A.b.box(.07, .3, .015, col, -.19, .02, tz(X, -.19, .1) + .03, .05, 0, -.12); if (X.hi) X.A.b.box(.06, .24, .015, shade(col, .9), -.13, .0, tz(X, -.13, .1) + .028, .03, 0, .1); }
  };
  function embozo(X, q) {                   /* embozo de paño: tapa nariz, boca y cuello; deja los ojos (se llama desde buildHead) */
    var col = X.c.embozo || PAL.negroCab, sg = X.hi ? 12 : 8;
    q.sph(.19, sg, col, 0, .095, .015, 1.02, .6, 1.1); q.box(.25, .17, .07, col, 0, .1, .15); q.box(.2, .07, .05, col, 0, .145, .185);
    q.cyl(.09, .1, .14, sg, shade(col, 1.1), 0, -.02, 0);
    if (X.hi) q.box(.24, .012, .03, shade(col, .7), 0, .185, .16);
  }
  EQ.alamares_oro = function (X) {           /* alamares de oro del capitán (ref 03): cinco pasadas con botón esférico */
    var A = X.A.ch, hi = X.hi; for (var i = 0; i < (hi ? 6 : 3); i++) {
      var y = .6 - i * (hi ? .085 : .16), w = .17 - i * .006, z = tz(X, 0, y) + .012;
      A.cord([[-w, y, tz(X, -w, y) + .012], [0, y + .004, z], [w, y, tz(X, w, y) + .012]], .011, PAL.oro);
      if (X.mid) { A.sph(.016, 5, PAL.oro, -w * .5, y, z); A.sph(.016, 5, PAL.oro, w * .5, y, z); }
    }
  };
  EQ.cordon_hombro = function (X) { var A = X.A.ch, pts = curve([[-.25, .7, .02], [-.2, .6, tz(X, -.2, .6) + .02], [-.05, .45, tz(X, -.05, .45) + .02], [.08, .38, tz(X, .08, .38) + .02], [.1, .3, tz(X, .1, .3) + .02]], 8); A.cord(pts, .011, PAL.plata); A.cyl(.012, .012, .05, 5, PAL.plata, .1, .27, tz(X, .1, .27) + .02, 0, 0, 0); };
  EQ.aiguillette = function (X) {
    var A = X.A.ch, c = X.c.vivo === PAL.rojoArt || X.S.fac === 'arg' ? PAL.plata : PAL.oro, hi = X.hi;
    [.0, .04].forEach(function (o, k) { var pts = curve([[-.27, .68, .02], [-.2, .5 - o, tz(X, -.2, .5) + .025], [-.06, .4 - o, tz(X, -.06, .4) + .03], [.1, .45 - o, tz(X, .1, .45) + .028], [.17, .56 - o, tz(X, .17, .56) + .022]], hi ? 8 : 4); A.cord(pts, .01, c); });
    if (X.mid) { A.cord([[.15, .53, tz(X, .15, .53) + .03], [.17, .4, tz(X, .17, .4) + .03]], .007, c); A.cyl(.012, .01, .05, 5, c, .17, .38, tz(X, .17, .4) + .03); A.cyl(.012, .01, .05, 5, c, .14, .39, tz(X, .14, .4) + .03); }
  };
  EQ.cordones_pecho = function (X) { var A = X.A.ch; for (var s = -1; s <= 1; s += 2) { var pts = curve([[s * .26, .68, .0], [s * .2, .55, tz(X, s * .2, .55) + .02], [s * .06, .45, tz(X, s * .06, .45) + .02], [s * .04, .28, tz(X, s * .04, .28) + .02]], 6); A.cord(pts, .01, 0xf0f0ea); A.sph(.02, 5, 0xf0f0ea, s * .04, .26, tz(X, s * .04, .26) + .02); } };
  EQ.banda_gen = function (X) { var A = X.A.ch; strapT(X, A, .24, .66, -.26, .04, .09, 0x6aa0d8, false, .03); strapT(X, A, .24, .66, -.26, .04, .09, 0x6aa0d8, true, .03); if (X.mid) A.sol8(.045, PAL.oro, -.2, .08, tz(X, -.2, .08) + .045, 0, 0, 0, !X.hi); };
  EQ.sabretache = function (X) { X.A.l2.box(.03, .26, .2, PAL.negro, .2, -.18, .0, 0, 0, 0); if (X.hi) X.A.l2.box(.032, .08, .12, PAL.plata, .22, -.18, 0); };
  EQ.cruz_pecho = function (X) { var A = X.A.ch, z = tz(X, 0, .42) + .02; A.box(.035, .2, .012, PAL.oro, 0, .42, z); A.box(.12, .035, .012, PAL.oro, 0, .47, z); };
  EQ.cruz_gran = function (X) { var A = X.A.ch, z = tz(X, 0, .32) + .03, pts = curve([[-.1, .7, tz(X, -.1, .7)], [-.06, .55, tz(X, -.06, .55) + .02], [0, .38, z]], 5); A.cord(pts, .007, PAL.oro, 4); A.cord(curve([[.1, .7, tz(X, .1, .7)], [.06, .55, tz(X, .06, .55) + .02], [0, .38, z]], 5), .007, PAL.oro, 4); A.box(.04, .15, .018, PAL.oro, 0, .31, z + .006); A.box(.1, .04, .018, PAL.oro, 0, .35, z + .006); if (X.hi) A.sph(.02, 5, 0xb02a2a, 0, .33, z + .018); };
  EQ.rosario = function (X) { var A = X.A.b, n = X.hi ? 10 : 4; for (var i = 0; i < n; i++) A.sph(.016, 5, 0x3a2414, -.12 + i * .014, .1 - i * .03, .225 + Math.sin(i * .3) * .01); A.box(.02, .06, .01, PAL.oro, -.12 + (n - 1) * .014, .1 - n * .03 - .02, .228); A.box(.05, .016, .01, PAL.oro, -.12 + (n - 1) * .014, .1 - n * .03 - .01, .228); };
  EQ.estola = function (X) { var A = X.A.ch; for (var s = -1; s <= 1; s += 2) A.box(.07, .7, .02, 0x6a2a8a, s * .09, .38, tz(X, s * .09, .38) + .018, 0, 0, s * .03); if (X.hi) for (var s2 = -1; s2 <= 1; s2 += 2) A.box(.075, .02, .022, PAL.oro, s2 * .09, .1, tz(X, s2 * .09, .1) + .02); };
  EQ.biblia = function (X) { X.A.b.box(.09, .13, .04, 0x3a1a14, .1, .05, .22, 0, 0, .0); if (X.hi) X.A.b.box(.06, .01, .042, PAL.oro, .1, .08, .222); };
  EQ.escapulario = function (X) { var A = X.A.ch; A.box(.26, .6, .018, shade(X.c.coat, .55), 0, .3, tz(X, 0, .3) + .016); A.box(.26, .6, .018, shade(X.c.coat, .55), 0, .3, tz(X, 0, .3, true) - .016); };
  EQ.tunica_monje = function (X) { var A = X.A.ch; strapT(X, A, -.22, .68, .1, .1, .12, shade(X.c.coat, .65), false, .024); strapT(X, A, .22, .68, -.1, .1, .12, shade(X.c.coat, .8), false, .03); if (X.mid) A.box(.62, .09, .4, 0x6a1c24, 0, .06, 0); if (X.hi) A.sph(.03, 5, 0x6a1c24, .1, .06, .21); };
  EQ.cuentas = function (X) { var A = X.A.ch, n = X.hi ? 18 : 7; for (var i = 0; i < n; i++) { var a = i / n * 6.2832, x = Math.sin(a) * .13, y = .5 - (1 - Math.cos(a)) * .1 + .0; if (Math.cos(a) < -.2 && !X.hi) continue; A.sph(.02, 4, 0x3a2414, x, .58 - (1 - Math.cos(a)) * .16, Math.cos(a) * .16 + .02); } };
  EQ.frogs = function (X) {
    var A = X.A.ch, g = PAL.oro; strapT(X, A, -.12, .7, .24, .48, .035, g, false, .014); strapT(X, A, .24, .48, .25, .02, .035, g, false, .014);
    for (var i = 0; i < (X.hi ? 5 : 3); i++) { var t = i / 4, x = lerp(-.1, .23, Math.min(1, t * 1.3)), y = lerp(.66, .46, Math.min(1, t * 1.3)) - Math.max(0, t - .76) * 1.8; if (i > 2) { x = .245; y = .42 - (i - 3) * .17; } A.tor(.022, .006, 4, 8, g, x, y, tz(X, x, y) + .024, 0, 0, 0); button(A, x, y, tz(X, x, y) + .03, g, .012); }
    if (X.mid) A.loft([{ y: -.1, a: .31, b: .215 }, { y: -.07, a: .314, b: .219 }], X.seg, TE, g, false, false);
  };
  EQ.estrella_pecho = function (X) { X.A.ch.zhEmblema(.055, PAL.zhRojo, PAL.oro, .18, .5, tz(X, .18, .5) + .02, 0, 0, 0, !X.hi); };
  EQ.estrella_cuello = function (X) { if (X.mid) X.A.ch.zhEmblema(.026, PAL.zhRojo, PAL.oro, .06, .75, tz(X, .06, .74) * .75 + .07, 0, .0, 0, true); };
  EQ.sable_cinto = function () { };

  function applyEquip(X) { X.v.eq.forEach(function (t) { var f = EQ[t]; if (f) f(X); }); }

  /* ================================================================== ARMAS (pivote en la empuñadura, caño hacia -y como mkGun del motor) */
  var WOOD = 0x6a4226, WOOD2 = 0x4a2e1a, STEEL = 0x2e3236, STEEL2 = 0x6a7076, BRASS = 0xb08a3a;
  var WB = {};          /* id -> function(acc, glowAcc, o) */
  function rifleBody(q, o) {
    var L = o.len || 1, wd = o.wood || WOOD, st = o.steel || STEEL;
    q.cyl(.014, .014, .95 * L, 7, st, 0, -.6 * L, 0);                                           /* caño */
    q.box(.052, .5 * L, .05, wd, 0, -.4 * L, -.012); q.box(.04, .46 * L, .035, shade(wd, .8), 0, -.42 * L, .02);    /* guardamanos */
    q.box(.055, .22, .062, st, 0, 0, 0); q.box(.04, .14, .05, shade(st, .8), 0, -.12, .0);  /* caja de mecanismo */
    q.box(.05, .19, .055, wd, 0, .06, -.01); q.box(.062, .44, .1, wd, 0, .4, -.03, -.16, 0, 0); q.box(.064, .12, .11, 0x2a2420, 0, .66, -.075, -.16, 0, 0);    /* culata */
    q.cyl(.01, .01, .065, 5, st, .05, -.02, 0, 0, 0, 1.5708); q.sph(.02, 5, st, .09, -.02, 0);                         /* palanca del cerrojo */
    q.tor(.04, .005, 3, 8, st, 0, .14, .0, 0, 1.5708, 0, 3.2); q.box(.03, .1, .06, st, 0, -.1, -.05);                         /* guardamonte y cargador */
    for (var i = 0; i < (o.hi ? 3 : 1); i++) q.box(.062, .012, .062, STEEL2, 0, -.3 * L - i * .16, 0);
    q.box(.01, .03, .01, st, 0, -1.07 * L, .018);                                                  /* mira */
    if (o.hi) { q.cord([[.034, -.5, .03], [.034, -.05, .05], [.03, .25, .05], [.034, .52, -.02]], .004, 0x3a2a1a); q.cyl(.007, .007, .03, 4, BRASS, .034, -.3, .03); }
    if (o.bayo) { q.box(.012, .32, .006, 0xb8bcc0, 0, -1.22 * L, .02); q.box(.03, .05, .03, 0x2a2a2a, 0, -1.06 * L, .02); }
  }
  WB.fusil_arg = function (q, g, o) { rifleBody(q, { len: 1, hi: o.hi, bayo: o.hi }); };
  WB.fusil_zh = function (q, g, o) { rifleBody(q, { len: 1.04, hi: o.hi, bayo: true, wood: WOOD2, steel: 0x26292c }); q.box(.03, .03, .1, 0x8a2a20, 0, .3, .055); };
  WB.carabina = function (q, g, o) { rifleBody(q, { len: .78, hi: o.hi, bayo: false, wood: 0x7a5230 }); };
  WB.ametra = function (q, g, o) {
    q.cyl(.014, .014, .3, 6, STEEL, 0, -.82, 0); q.cyl(.04, .04, .55, o.hi ? 10 : 6, 0x3a3e40, 0, -.42, 0); q.cyl(.045, .045, .03, 8, 0x2a2e30, 0, -.15, 0); q.cyl(.03, .03, .1, 6, 0x4a4e50, 0, -.72, 0);
    q.box(.07, .26, .08, 0x2a2e30, 0, .0, 0); q.cyl(.12, .12, .04, o.hi ? 14 : 8, 0x4a4e48, 0, -.02, .09, 1.5708, 0, 0); if (o.hi) q.cyl(.03, .03, .05, 6, 0x6a6e60, 0, -.02, .095, 1.5708, 0, 0);
    q.box(.06, .4, .09, WOOD, 0, .35, -.03, -.1, 0, 0); q.box(.04, .12, .05, WOOD, 0, .08, -.07, .3, 0, 0); q.box(.04, .08, .05, STEEL, 0, -.1, .05);
    for (var s = -1; s <= 1; s += 2) { q.cyl(.008, .008, .36, 4, STEEL, s * .05, -.55, .05, .0, 0, s * .3); } if (o.hi) { q.box(.06, .02, .08, STEEL, 0, -.2, 0); q.cord([[.04, -.12, .09], [.1, -.15, .13], [.08, -.28, .12]], .01, 0x2a2420); }
  };
  WB.lanzallamas = function (q, g, o) {
    q.cyl(.02, .02, .95, 7, 0x4a4e50, 0, -.55, 0); q.cyl(.034, .026, .12, 8, 0x2a2e30, 0, -1.06, 0); q.cone(.026, .06, 6, 0x1a1a1a, 0, -1.13, 0, 3.1416, 0, 0);
    q.cyl(.04, .04, .22, 8, 0x5a5e52, 0, -.2, 0); q.box(.04, .14, .05, WOOD, 0, .03, -.05, .25, 0, 0); q.box(.03, .1, .04, WOOD, 0, .0, .08); q.cyl(.016, .016, .18, 5, 0x2a2e30, 0, -.5, .07);
    q.cyl(.013, .013, .05, 5, 0x1a1a1a, 0, .1, .0); q.cord([[0, .12, -.04], [.08, .26, -.1], [.2, .3, -.2]], .014, 0x1a1a1a);
    if (g) { g.sph(.026, 6, 0xff8a30, 0, -1.15, 0, 1, 1.6, 1); g.cone(.02, .09, 5, 0xffcc60, 0, -1.2, 0, 3.1416, 0, 0); }
  };
  WB.pistola = function (q, g, o) {
    q.box(.05, .14, .07, 0x3a2414, 0, .02, -.02, .22, 0, 0); q.box(.045, .1, .09, 0x2a2e30, 0, -.07, .0); q.cyl(.014, .014, .2, 6, 0x2a2e30, 0, -.2, .02); q.cyl(.03, .03, .08, 8, 0x3a3e40, 0, -.08, .0, 0, 0, 0);
    q.box(.012, .02, .012, STEEL2, 0, -.3, .035); q.tor(.025, .004, 3, 8, 0x2a2e30, 0, -.02, .0, 0, 1.5708, 0, 3.2);
  };
  WB.granada = function (q, g, o) { q.cyl(.016, .016, .32, 5, PAL.madera, 0, .1, 0); q.cyl(.05, .05, .13, 8, 0x5a6a48, 0, -.12, 0); q.cyl(.052, .052, .012, 8, 0x2a2a2a, 0, -.1, 0); };
  WB.baston = function (q, g, o) {
    q.cyl(.022, .022, 1.7, 7, 0x6a4a2a, 0, -.5, 0); q.cyl(.028, .028, .08, 6, 0x6a6e70, 0, -1.34, 0); q.cyl(.028, .028, .08, 6, 0x6a6e70, 0, .34, 0);
    for (var i = 0; i < 3; i++) q.cyl(.025, .025, .04, 6, 0xd8ccb0, 0, -.6 + i * .5, 0);
  };
  WB.lanza = function (q, g, o) {
    q.cyl(.02, .024, 2.4, 6, PAL.madera, 0, -.9, 0); q.cone(.035, .24, 6, 0xb8bcc0, 0, -2.22, 0, 3.1416, 0, 0); q.cyl(.03, .03, .1, 6, 0x6a6e70, 0, -2.08, 0); q.box(.1, .008, .3, PAL.celeste, .06, -1.9, 0, 0, 0, 0); q.box(.1, .008, .3, 0xf2f2ee, .06, -1.9, -.12, 0, 0, 0);
    q.cyl(.03, .03, .2, 6, STEEL2, 0, .26, 0); q.sph(.03, 5, BRASS, 0, .36, 0);
  };
  /* Armas Sagradas de Aether: hoja de metal antiguo (Veridio / Acero Blanco / Mithril) con filo emisivo azul */
  function edgeGlow(g, x0, y0, y1, w, hi) { g.box(w, Math.abs(y1 - y0), w * 1.4, PAL.aether, x0, (y0 + y1) / 2, 0, 0, 0, 0, 0); }
  WB.sable = function (q, g, o) {
    var vaina = o.vaina, bl = o.hi ? 0xc8d0d8 : 0xb8c0c8;
    q.cyl(.016, .016, .13, 6, 0x1a1208, 0, -.02, 0); q.sph(.025, 6, BRASS, 0, .06, 0, 1, 1.2, 1); q.box(.14, .018, .045, BRASS, 0, -.1, 0);
    q.tor(.065, .008, 3, 9, BRASS, 0, -.075, .0, 0, 1.5708, 0, 3.4, 1, 1, 1); q.box(.012, .06, .05, BRASS, .0, -.12, .0);
    if (vaina) { q.box(.04, .8, .02, 0x1e1a18, 0, -.58, 0); q.box(.045, .06, .025, BRASS, 0, -.2, 0); q.box(.045, .05, .025, BRASS, 0, -.8, 0); q.cone(.022, .06, 4, BRASS, 0, -1.0, 0, 3.1416, 0, 0); if (g) g.box(.004, .04, .026, PAL.aether, 0, -.19, 0); return; }
    q.box(.032, .82, .008, bl, 0, -.57, 0); q.cone(.021, .08, 4, bl, 0, -1.02, 0, 3.1416, .0, 0); q.box(.008, .78, .012, shade(bl, .75), 0, -.57, 0);
    if (g) { g.box(.004, .8, .012, PAL.aether, .018, -.57, 0, 0, 0, 0, 0); g.box(.004, .8, .012, PAL.aether, -.018, -.57, 0, 0, 0, 0, 0); g.box(.004, .7, .02, PAL.aether, 0, -.55, 0, 0, 0, 0, 0); g.cone(.012, .07, 4, PAL.aether, 0, -1.03, 0, 3.1416, 0, 0); }
  };
  WB.katana = function (q, g, o) {
    var vaina = o.vaina, bl = 0xd2d8de;
    q.cyl(.017, .017, .22, 6, 0x1a1a1e, 0, .0, 0); for (var i = 0; i < (o.hi ? 6 : 2); i++) q.box(.036, .02, .02, 0x8a1c1c, 0, .06 - i * .035, .0, 0, 0, .0); q.cyl(.022, .022, .016, 6, BRASS, 0, .12, 0); q.cyl(.07, .07, .012, 10, 0x2a2420, 0, -.12, 0, 0, 0, 0); q.tor(.07, .005, 3, 12, BRASS, 0, -.12, 0, 1.5708, 0, 0);
    if (vaina) { for (var s = 0; s < 6; s++) q.box(.036, .17, .022, 0x14100c, Math.sin(s * .12) * .0, -.22 - s * .17, 0, 0, 0, -.017 * s); q.cone(.018, .05, 4, BRASS, .0, -1.24, 0, 3.1416, 0, 0); if (g) g.box(.004, .04, .026, PAL.aether, 0, -.13, 0); return; }
    var n = o.hi ? 8 : 4, px = 0, py = -.13, ang = 0, seg = .9 / n;
    for (var k = 0; k < n; k++) { ang += .018; var dx = Math.sin(ang) * seg, dy = -Math.cos(ang) * seg; q.box(.03, seg * 1.06, .008, bl, px + dx / 2, py + dy / 2, 0, 0, 0, -ang + 0); if (g) { g.box(.004, seg * 1.06, .01, PAL.aether, px + dx / 2 - .015 * Math.cos(ang), py + dy / 2, 0, 0, 0, -ang); g.box(.004, seg * 1.06, .016, PAL.aether, px + dx / 2 + .0, py + dy / 2, 0, 0, 0, -ang); } px += dx; py += dy; }
    q.cone(.016, .06, 4, bl, px + .01, py - .02, 0, 3.1416, 0, -ang);
  };
  WB.aserrada = function (q, g, o) {
    q.cyl(.018, .018, .15, 6, 0x2a1a10, 0, -.01, 0); q.sph(.026, 6, 0x4a4e50, 0, .08, 0); q.box(.12, .02, .05, 0x4a4e50, 0, -.1, 0); q.box(.02, .08, .05, 0x4a4e50, .05, -.13, 0);
    q.box(.07, .72, .01, 0xb0b8c0, 0, -.5, 0); q.box(.06, .06, .012, 0xb0b8c0, 0, -.88, 0, 0, 0, .0); q.cone(.04, .1, 4, 0xb0b8c0, 0, -.9, 0, 3.1416, 0, 0);
    for (var i = 0; i < (o.hi ? 16 : 7); i++) { var y = -.16 - i * (o.hi ? .045 : .1); q.cone(.014, .04, 3, 0xd0d8e0, .042, y, 0, 0, 0, -1.5708); if (g) g.cone(.011, .036, 3, PAL.aether, .046, y, 0, 0, 0, -1.5708); }
    if (g) { g.box(.004, .7, .014, PAL.aether, -.034, -.5, 0, 0, 0, 0, 0); g.box(.006, .6, .016, PAL.aether, 0, -.5, 0, 0, 0, 0, 0); }
  };
  var WCACHE = {};
  var AETHER_WEAPONS = { sable: 1, katana: 1, aserrada: 1 };
  function weaponGeo(id, vaina, hi) {
    var k = id + (vaina ? 'v' : '') + (hi ? 'h' : ''); if (WCACHE[k]) return WCACHE[k];
    var f = WB[id]; if (!f) return null; var q = new Acc(), g = AETHER_WEAPONS[id] ? new Acc() : null; q.seed = 7; g && (g.seed = 9);
    f(q, g, { hi: hi, vaina: vaina }); WCACHE[k] = { geo: q.geo(), glow: g && g.count() ? g.geo() : null, tris: q.count() }; return WCACHE[k];
  }
  var _glowMats = [];
  function glowMat() { var m = new T.MeshBasicMaterial({ color: PAL.aether, transparent: true, opacity: .92, blending: T.AdditiveBlending, depthWrite: false, fog: false }); _glowMats.push(m); return m; }
  /* arma suelta: Mesh con el casco (Lambert por vértices) y, si es de Aether, un hijo emisivo azul. opts: {vaina, detail, mat} */
  UN.arma = function (id, opts) {
    opts = opts || {}; var hi = (opts.detail === undefined ? detailNow() : opts.detail) >= 1, w = weaponGeo(id, !!opts.vaina, hi);
    if (!w) { try { console.warn('[UNIFORMES] arma desconocida: ' + id); } catch (e) { } return null; }
    var m = new T.Mesh(w.geo, opts.mat || ownMat()); m.name = 'arma_' + id; m.userData.arma = id;
    if (w.glow) { var gm = new T.Mesh(w.glow, glowMat()); gm.name = 'filo_aether'; gm.renderOrder = 3; m.add(gm); m.userData.filo = gm; m.userData.setGlow = function (k) { gm.material.opacity = clamp(k, 0, 1) * .92; gm.visible = k > .02; }; }
    return m;
  };
  UN.ARMAS_LISTA = ['fusil_arg', 'fusil_zh', 'carabina', 'ametra', 'lanzallamas', 'pistola', 'granada', 'sable', 'katana', 'aserrada', 'lanza', 'baston'];
  UN.empunar = function (sold, arma) {
    var u = sold.userData || sold.u; if (!u || !u.mR || !arma) return arma; if (arma.parent) arma.parent.remove(arma);
    var us = u.uni; if (us && us.mat) arma.material = us.mat; arma.position.set(0, 0, 0); arma.rotation.set(0, 0, 0); u.mR.add(arma); u.arma = arma; return arma;
  };
  UN.colgar = function (sold, arma, lado) {
    var u = sold.userData || sold.u; if (!u || !u.b || !arma) return arma; if (arma.parent) arma.parent.remove(arma);
    var us = u.uni; if (us && us.mat) arma.material = us.mat; var s = lado === 'der' ? -1 : 1;
    arma.position.set(s * .33, .12, .0); arma.rotation.set(.32, 0, s * .06); u.b.add(arma); u.armaCinto = arma; return arma;
  };

  /* ================================================================== MATERIALES, CACHÉ Y VESTIDO */
  var FAB = null;
  function fabTex() {
    if (FAB) return FAB;
    try { if (typeof VCM !== 'undefined' && VCM && VCM.map) return (FAB = VCM.map); } catch (e) { }
    if (typeof document !== 'undefined') {
      var cv = document.createElement('canvas'); cv.width = cv.height = 32; var x = cv.getContext('2d'), i, y, r = rng(5);
      x.fillStyle = '#fff'; x.fillRect(0, 0, 32, 32); for (i = 0; i < 260; i++) { var vv = 200 + r() * 55 | 0; x.fillStyle = 'rgb(' + vv + ',' + vv + ',' + vv + ')'; x.fillRect(r() * 32 | 0, r() * 32 | 0, 1 + (r() * 2 | 0), 1); }
      for (y = 0; y < 32; y += 3) { x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(0, y, 32, 1); }
      FAB = new T.CanvasTexture(cv); FAB.wrapS = FAB.wrapT = T.RepeatWrapping; FAB.magFilter = T.LinearFilter;
    }
    return FAB;
  }
  /* material PROPIO por soldado (un material compartido ya tiñó a todos con el frenesí) */
  function ownMat(tint) { var m = new T.MeshLambertMaterial({ vertexColors: true, map: fabTex() }); if (tint) m.color.copy(tint); return m; }
  UN._ownMat = ownMat;

  var GEO = {}, GEO_BYTES = 0;
  function frozen(g) { g.userData.shared = true; var real = g.dispose; g.userData._dispose = real; g.dispose = function () { }; return g; }
  function strHash(s) { var h = 2166136261 >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }

  /* ---- ficha resuelta (alias, personajes con modificaciones) ---- */
  var ALIAS = { isabel: 'arg_isabel', arg_artillero_campana: 'arg_artillero', arg_artillero_gala: 'arg_artillero_gala', granadero: 'arg_granadero', santero: 'arg_santero', oficial: 'arg_oficial', cazadragones: 'zh_cazadragones', catafracto: 'arg_catafracto', qipao: 'zh_qipao', marino: 'zh_marino', keller: 'eis_observador_1899' };
  var DERIV = {};
  function resolve(id, o) {
    id = ALIAS[id] || id; var S = CAT[id]; if (!S) return null;
    var ov = o && o._over, sex = o && o.sex, rank = o && o.rank;
    if (!ov && !sex && rank === undefined && !(o && o.head)) return S;
    var key = id + '#' + (ov ? JSON.stringify(ov) : '') + (sex || '') + (rank === undefined ? '' : rank) + (o && o.head || ''), D = DERIV[key];
    if (D) return D;
    D = {}; for (var k in S) D[k] = S[k]; D.id = key; D.base = id; D.c = {}; for (var c in S.c) D.c[c] = S.c[c];
    if (ov) { if (ov.c) for (var c2 in ov.c) D.c[c2] = ov.c[c2]; if (ov.head) D.head = ov.head; if (ov.eq) D.eq = S.eq.concat(ov.eq); }
    if (sex) D.sex = sex; if (rank !== undefined) D.rank = rank; if (o && o.head) D.head = o.head;
    return (DERIV[key] = D);
  }

  /* ---- variantes anti-clones ---- */
  function makeVar(S, o) {
    o = o || {}; var seed = o.seed === undefined ? (Math.random() * 1e9) | 0 : o.seed | 0, r = rng(seed * 7 + 3), v = { seed: seed }, rs = o.rostro || {};
    var pool = SK[S.piel] || SK.lat, si = rs.piel !== undefined ? rs.piel % pool.length : (r() * pool.length) | 0; v.skinI = si; v.skinC = pool[si];
    var faces = S.faces || [0, 1, 2, 3, 4, 5, 0, 1]; v.cara = S.sex === 'f' ? 0 : rs.cara !== undefined ? rs.cara : faces[(r() * faces.length) | 0];
    var hp = HAIR[S.pelo] || HAIR.mixto, hi = rs.pelo !== undefined ? rs.pelo % hp.length : (r() * hp.length) | 0; v.hairI = hi; v.hairC = hp[hi]; v.hairS = S.sex === 'f' ? (rs.pelo !== undefined ? rs.pelo % 3 : (r() * 3) | 0) : 0;
    v.wear = o.desgaste === undefined ? ((r() * 3) | 0) : clamp(o.desgaste | 0, 0, 2); v.snow = o.nieve === undefined ? r() < UN.config.nieve : !!o.nieve;
    var nb = UN.config.variantes || 4, b = (r() * nb) | 0; v.bucket = b; v.flip = ((b + 1) >> 1) & 1;
    v.mudC = v.snow ? 0x7a7a74 : 0x4a3a28;
    var eq = [], opt = 0;
    S.eq.forEach(function (t) { if (t.charAt(t.length - 1) === '?') { if (((b * 3 + opt * 5) % 6) < 3) eq.push(t.slice(0, -1)); opt++; } else eq.push(t); });
    if (o.extra) o.extra.forEach(function (t) { if (eq.indexOf(t) < 0) eq.push(t); });
    if (o.equipo) { if (o.equipo.forEach) o.equipo.forEach(function (t) { if (eq.indexOf(t) < 0) eq.push(t); }); if (o.equipo.sin) o.equipo.sin.forEach(function (t) { var i = eq.indexOf(t); if (i >= 0) eq.splice(i, 1); }); }
    v.eq = eq; v.botasCorreas = eq.indexOf('botas_correas') >= 0; v.headOver = o.head || null;
    v.key = [v.wear, v.snow ? 1 : 0, v.flip, strHash(eq.join(',')), S.rank].join('.');
    v.hkey = [v.skinI, v.cara, v.hairI, v.hairS, v.snow ? 1 : 0, v.headOver || '', strHash(eq.join(','))].join('.');
    return v;
  }

  function bodySet(S, v, L) {
    var key = S.id + '|b|' + L + '|' + v.key, s = GEO[key]; if (s) return s;
    var X = mkCtx(S, v, L); buildLegs(X); buildTorso(X); buildArms(X); applyEquip(X);
    s = {}; JT.forEach(function (j) { if (j !== 'hd') { var g = X.A[j].geo(); if (g) { frozen(g); GEO_BYTES += g.attributes.position.count * 44; } s[j] = g; } });
    return (GEO[key] = s);
  }
  function headGeo(S, v, L) {
    var key = S.id + '|h|' + L + '|' + v.hkey, g = GEO[key]; if (g) return g;
    var X = mkCtx(S, v, L); buildHead(X); headgear(X, X.A.hd); g = X.A.hd.geo(); frozen(g); GEO_BYTES += g.attributes.position.count * 44; return (GEO[key] = g);
  }
  /* posiciones de reposo de cada articulación respecto de la raíz (para el modo mono) */
  var REST = (function () {
    var R = {}, M = function (x, y, z) { return new T.Matrix4().makeTranslation(x, y, z); };
    R.l1 = M(-.16, .8, 0); R.l2 = M(.16, .8, 0); R.k1 = R.l1.clone().multiply(M(0, -.4, 0)); R.k2 = R.l2.clone().multiply(M(0, -.4, 0));
    R.b = M(0, .8, 0); R.ch = R.b.clone().multiply(M(0, .15, 0)); R.hd = R.ch.clone().multiply(M(0, .74, 0));
    R.aR = R.ch.clone().multiply(M(-.45, .58, 0)); R.aL = R.ch.clone().multiply(M(.45, .58, 0)); R.eR = R.aR.clone().multiply(M(0, -.36, 0)); R.eL = R.aL.clone().multiply(M(0, -.36, 0));
    return R;
  })();
  function mergeGeos(list) {
    var nv = 0, ni = 0, i; list.forEach(function (it) { nv += it.g.attributes.position.count; ni += it.g.index.count; });
    var pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint16Array(ni), vo = 0, io = 0, v = new T.Vector3(), nm = new T.Matrix3();
    list.forEach(function (it) {
      var g = it.g, pa = g.attributes.position, na = g.attributes.normal, ca = g.attributes.color, ua = g.attributes.uv; nm.getNormalMatrix(it.m);
      for (i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i).applyMatrix4(it.m); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
        v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
        col[(vo + i) * 3] = ca.getX(i); col[(vo + i) * 3 + 1] = ca.getY(i); col[(vo + i) * 3 + 2] = ca.getZ(i); uv[(vo + i) * 2] = ua.getX(i); uv[(vo + i) * 2 + 1] = ua.getY(i);
      }
      for (i = 0; i < g.index.count; i++) idx[io++] = g.index.getX(i) + vo; vo += pa.count;
    });
    var bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(pos, 3)); bg.setAttribute('normal', new T.BufferAttribute(nor, 3)); bg.setAttribute('color', new T.BufferAttribute(col, 3)); bg.setAttribute('uv', new T.BufferAttribute(uv, 2)); bg.setIndex(new T.BufferAttribute(idx, 1)); bg.computeBoundingSphere(); return bg;
  }
  /* modo mono: TODO el soldado (nivel bajo, pose de reposo) en una sola malla: 1 draw call a más de 70 m */
  function monoGeo(S, v) {
    var key = S.id + '|m|' + v.key + '|' + v.hkey, g = GEO[key]; if (g) return g;
    var body = bodySet(S, v, 2), list = [];
    JT.forEach(function (j) { var gg = j === 'hd' ? headGeo(S, v, 2) : body[j]; if (gg) list.push({ g: gg, m: REST[j] }); });
    g = frozen(mergeGeos(list)); GEO_BYTES += g.attributes.position.count * 44; return (GEO[key] = g);
  }
  UN.limpiar = function () { Object.keys(GEO).forEach(function (k) { var g = GEO[k]; var d = function (x) { if (x && x.userData && x.userData._dispose) x.userData._dispose.call(x); }; if (g && g.attributes) d(g); else if (g) Object.keys(g).forEach(function (j) { d(g[j]); }); }); GEO = {}; GEO_BYTES = 0; Object.keys(WCACHE).forEach(function (k) { }); };
  UN.memoria = function () { return { geometrias: Object.keys(GEO).length, bytesAprox: GEO_BYTES }; };

  /* ---- rig propio (galería suelta): mismos nombres y pivotes que mkSoldier ---- */
  function mkRig() {
    var g = new T.Group(), u = {};
    function grp(par, x, y, z) { var o = new T.Group(); o.position.set(x, y, z); if (par) par.add(o); return o; }
    u.l1 = grp(g, -.16, .8, 0); u.l2 = grp(g, .16, .8, 0); u.k1 = grp(u.l1, 0, -.4, 0); u.k2 = grp(u.l2, 0, -.4, 0);
    u.b = grp(g, 0, .8, 0); u.ch = grp(u.b, 0, .15, 0); u.hd = grp(u.ch, 0, .74, 0);
    u.aR = grp(u.ch, -.45, .58, 0); u.aL = grp(u.ch, .45, .58, 0); u.aR.rotation.order = u.aL.rotation.order = 'YXZ';
    u.eR = grp(u.aR, 0, -.36, 0); u.eL = grp(u.aL, 0, -.36, 0); u.mR = grp(u.eR, 0, -.42, 0); u.mL = grp(u.eL, 0, -.42, 0);
    u.ak = 0; u.ay = 0; g.userData = u; return g;
  }
  var _sh = null;
  function shadowBlob() { if (!_sh) { _sh = new T.Mesh(new T.CircleGeometry(.5, 10), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .28, depthWrite: false })); _sh.rotation.x = -1.5708; _sh.position.y = .03; } return _sh.clone(); }

  function clearJoints(u) {
    JT.forEach(function (j) {
      var p = u[j]; if (!p) return;
      p.children.slice().forEach(function (c) { if (c.isMesh && !(c.userData && c.userData.keep)) { p.remove(c); if (c.geometry && !(c.geometry.userData && c.geometry.userData.shared)) { try { c.geometry.dispose(); } catch (e) { } } } });
    });
    if (u.g20) u.g20 = null;
  }
  function minLevel(det) { return 2 - clamp(det, 0, 2); }
  function setLevel(sold, want, renderer, force) {
    var u = sold.userData, I = u.uni; if (!I || I.lvl === want) return;
    if (want === 3) {
      var mg = monoGeo(I.S, I.v); if (!I.mono) { I.mono = new T.Mesh(mg, I.mat); I.mono.name = 'mono'; I.mono.userData.uni = true; sold.add(I.mono); } else I.mono.geometry = mg;
      I.mono.visible = true; JT.forEach(function (j) { if (I.meshes[j]) I.meshes[j].visible = false; }); if (u.arma) u.arma.visible = false; if (u.armaCinto) u.armaCinto.visible = false; I.lvl = 3; return;
    }
    var fr = renderer && renderer.info ? renderer.info.render.frame : -1;
    var key = I.S.id + '|b|' + want + '|' + I.v.key, cached = !!GEO[key] && !!GEO[I.S.id + '|h|' + want + '|' + I.v.hkey];
    if (!cached && !force) { if (fr >= 0 && UN._bf === fr) return; UN._bf = fr; }
    var set = bodySet(I.S, I.v, want), hg = headGeo(I.S, I.v, want);
    JT.forEach(function (j) { var m = I.meshes[j]; if (!m) return; var g = j === 'hd' ? hg : set[j]; if (g) { m.geometry = g; m.visible = true; } else m.visible = false; });
    if (I.mono) I.mono.visible = false; if (u.arma) u.arma.visible = true; if (u.armaCinto) u.armaCinto.visible = true; I.lvl = want;
  }
  function lodUpdate(sold, cam, renderer, force) {
    var u = sold.userData, I = u && u.uni; if (!I || I.lod === false) return;
    var ce = cam.matrixWorld.elements, ge = sold.matrixWorld.elements, dx = ce[12] - ge[12], dy = ce[13] - ge[13], dz = ce[14] - ge[14], d = Math.sqrt(dx * dx + dy * dy + dz * dz), ld = UN.config.lodDist;
    var det = I.det === undefined ? detailNow() : I.det, mn = minLevel(det), want = d < ld[0] ? 0 : d < ld[1] ? 1 : d < ld[2] ? 2 : 3;
    if (want < mn) want = mn;
    if (!force && I.lvl !== undefined && I.lvl !== want) { var cur = I.lvl; if (want > cur) { if (d < ld[cur] * 1.06) return; } else if (d > ld[want] * .94) return; }
    setLevel(sold, want, renderer, force);
  }
  UN.lod = function (sold, camara) {
    var c = camara || UN.camera; if (!c) { try { if (typeof cam !== 'undefined') c = cam; } catch (e) { } } if (!c) return;
    c.updateMatrixWorld(); sold.updateMatrixWorld(true); lodUpdate(sold, c, null, true);
  };

  /* ================================================================== VESTIR */
  UN.get = function (id) { var S = CAT[ALIAS[id] || id]; return S ? JSON.parse(JSON.stringify(S, function (k, val) { return typeof val === 'function' ? undefined : val; })) : null; };
  UN.list = function (fac) { return Object.keys(CAT).filter(function (k) { return !fac || CAT[k].fac === fac; }).map(function (k) { var S = CAT[k]; return { id: k, nombre: S.nombre, fac: S.fac, ref: S.ref, arma: S.arma, unidad: S.unidad, rol: S.rol }; }); };
  UN.CAT = CAT;

  UN.vestir = function (sold, id, opts) {
    opts = opts || {}; var g = sold && sold.g && sold.g.isObject3D ? sold.g : sold, u = g && g.userData, S = resolve(id, opts);
    if (!S) { try { console.warn('[UNIFORMES] uniforme desconocido: ' + id); } catch (e) { } return sold; }
    if (!u || !u.l1 || !u.ch || !u.hd) { try { console.warn('[UNIFORMES] el soldado no tiene el esqueleto del motor'); } catch (e) { } return sold; }
    var v = makeVar(S, opts), det = opts.detail === undefined ? detailNow() : clamp(opts.detail | 0, 0, 2), r = rng(v.seed * 3 + 11);
    if (u.uni && u.uni.mat && !opts.mat) { try { u.uni.mat.dispose(); } catch (e) { } }
    clearJoints(u);
    var tint = new T.Color(1 + (r() - .5) * .12, 1 + (r() - .5) * .1, 1 + (r() - .5) * .12), mat = opts.mat || ownMat(tint);
    var I = u.uni = { id: S.id, base: S.base || S.id, S: S, v: v, mat: mat, meshes: {}, lvl: undefined, det: det, lod: opts.lod !== false, mono: null, version: VERSION };
    var l0 = opts.lod === false ? minLevel(det) : 2; if (opts.lod === false && det === 2) l0 = 0;
    var set = bodySet(S, v, l0), hg = headGeo(S, v, l0);
    JT.forEach(function (j) { var gg = j === 'hd' ? hg : set[j]; if (!gg || !u[j]) return; var m = new T.Mesh(gg, mat); m.userData.uni = true; m.name = 'uni_' + j; u[j].add(m); I.meshes[j] = m; });
    I.lvl = l0;
    if (I.lod && I.meshes.ch) { var ch = I.meshes.ch; ch.onBeforeRender = function (renderer, scene, camera) { if (camera && camera.isPerspectiveCamera) lodUpdate(g, camera, renderer, false); }; }
    /* arma */
    var gun = opts.arma === undefined ? S.gun : opts.arma; if (opts._gun) gun = opts._gun;
    if (u.arma && u.arma.userData && u.arma.userData.arma) { if (u.arma.parent) u.arma.parent.remove(u.arma); u.arma = null; }
    if (u.armaCinto) { if (u.armaCinto.parent) u.armaCinto.parent.remove(u.armaCinto); u.armaCinto = null; }
    if (gun !== false && gun !== null && gun !== undefined) {
      if (u.mR && gun !== 'cinto' && gun.indexOf('cinto_') !== 0) { while (u.mR.children.length) u.mR.remove(u.mR.children[0]); }
      var a = armaPara(gun, S, det, mat); if (a) { if (a.cinto) UN.colgar(g, a.mesh, 'izq'); else UN.empunar(g, a.mesh); }
    }
    if (S.sable && gun && gun.indexOf && gun.indexOf('cinto') < 0 && !opts.sinSable) { }
    g.userData.uniforme = S.id; I.stats = null;
    return sold;
  };
  function armaPara(gun, S, det, mat) {
    if (typeof gun === 'object' && gun && gun.isObject3D) return { mesh: gun, cinto: false };
    var id = gun, cinto = false;
    if (gun === 'cinto') { id = S.fac === 'zh' ? 'katana' : 'sable'; cinto = true; if (S.id.indexOf('tanq') >= 0 || S.id.indexOf('vol_') === 0) id = 'pistola'; if (id === 'pistola') return null; }
    else if (gun === 'cinto_sable') { id = 'sable'; cinto = true; } else if (gun === 'cinto_katana') { id = 'katana'; cinto = true; }
    var m = UN.arma(id, { vaina: cinto, detail: det, mat: mat }); return m ? { mesh: m, cinto: cinto } : null;
  }

  UN.crear = function (id, opts) {
    opts = opts || {}; var S = resolve(id, opts); if (!S) { try { console.warn('[UNIFORMES] uniforme desconocido: ' + id); } catch (e) { } return null; }
    var r = rng(((opts.seed === undefined ? (Math.random() * 1e9) | 0 : opts.seed) | 0) * 5 + 1), g;
    if (typeof mkSoldier === 'function' && opts.rigPropio !== true) {
      try { g = mkSoldier({ coat: typeof S.c.coat === 'number' ? S.c.coat : 0x5a5a3a, pants: S.c.pants, pack: false, scale: 1 }); } catch (e) { g = null; }
    }
    if (!g) { g = mkRig(); g.add(shadowBlob()); }
    var o2 = {}; for (var k in opts) o2[k] = opts[k]; if (o2.seed === undefined) o2.seed = (r() * 1e9) | 0;
    UN.vestir(g, id, o2);
    g.scale.setScalar(opts.escala || S.escala || (.95 + r() * .1)); g.name = 'soldado_' + S.id;
    return g;
  };
  UN.personaje = function (nombre, opts) {
    var P = UN.PERSONAJES[nombre]; if (!P) { try { console.warn('[UNIFORMES] personaje desconocido: ' + nombre); } catch (e) { } return null; }
    var o = { seed: P.seed, rostro: P.rostro, rank: P.rank, desgaste: P.desgaste, nieve: P.nieve, escala: P.escala, arma: P.gun, extra: P.extra, _over: P.over, sex: P.sex };
    if (opts) for (var k in opts) o[k] = opts[k];
    if (o.arma === undefined) delete o.arma; var g = UN.crear(P.uni, o); if (g) { g.name = P.nombre; g.userData.personaje = nombre; } return g;
  };

  /* ---- medición ---- */
  UN.medir = function (obj) {
    var tris = 0, dc = 0, verts = 0; obj.traverse(function (o) { if (!o.isMesh || !o.visible) return; var p = o.parent, ok = true; while (p && p !== obj.parent) { if (p.visible === false) { ok = false; break; } p = p.parent; } if (!ok) return; var g = o.geometry; if (!g || !g.attributes.position) return; dc++; verts += g.attributes.position.count; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; });
    return { drawCalls: dc, triangulos: Math.round(tris), vertices: verts };
  };
  UN.stats = function (id, nivel) {
    var S = resolve(id, {}); if (!S) return null; var v = makeVar(S, { seed: 1, nieve: false, desgaste: 1 }), out = {};
    function count(L) { var b = bodySet(S, v, L), h = headGeo(S, v, L), tot = 0, por = {}; JT.forEach(function (j) { var g = j === 'hd' ? h : b[j]; if (g) { por[j] = g.attributes.position.count; tot += por[j]; } }); return { vertices: tot, triangulos: 0, porArticulacion: por }; }
    [0, 1, 2].forEach(function (L) { var c = count(L); var t = 0; var b = bodySet(S, v, L), h = headGeo(S, v, L); JT.forEach(function (j) { var g = j === 'hd' ? h : b[j]; if (g) t += g.index.count / 3; }); c.triangulos = Math.round(t); c.drawCalls = Object.keys(c.porArticulacion).length; out[['alto', 'medio', 'bajo'][L]] = c; });
    var mg = monoGeo(S, v); out.mono = { vertices: mg.attributes.position.count, triangulos: Math.round(mg.index.count / 3), drawCalls: 1 };
    var w = S.gun && S.gun.indexOf('cinto') < 0 ? weaponGeo(S.gun, false, true) : null; out.arma = w ? { vertices: w.geo.attributes.position.count, triangulos: Math.round(w.geo.index.count / 3) + (w.glow ? Math.round(w.glow.index.count / 3) : 0) } : null;
    return nivel === undefined ? out : out[nivel];
  };
  UN.precalentar = function (ids, det) {
    ids = ids ? [].concat(ids) : Object.keys(CAT); det = det === undefined ? detailNow() : det;
    ids.forEach(function (id) { var S = resolve(id, {}); if (!S) return; for (var b = 0; b < (UN.config.variantes || 4); b++) { var v = makeVar(S, { seed: b * 977 + 3, desgaste: 1, nieve: false }); for (var L = minLevel(det); L <= 2; L++) { bodySet(S, v, L); headGeo(S, v, L); } monoGeo(S, v); } });
  };

  /* ================================================================== CABALLO BLINDADO (catafracto). Mismos campos que mkHorse9: {g, body, neck, head, legs:[[muslo, caña]]} */
  var COATS = { bayo: [0x5a3a22, 0x1a1410], tordillo: [0x8a8e94, 0x4a4e54], negro: [0x26211f, 0x0e0c0c], alazan: [0x8a4a28, 0x3a2418], percheron: [0x6a6a6c, 0x2a2a2e], criollo: [0x7a5a3a, 0x2a1c12] };
  UN.caballo = function (opts) {
    opts = opts || {}; var pel = COATS[opts.pelaje] || COATS[['tordillo', 'bayo', 'percheron', 'negro', 'criollo', 'alazan'][((opts.seed || 0) % 6 + 6) % 6]], coat = pel[0], mn = pel[1], hi = (opts.detail === undefined ? detailNow() : opts.detail) >= 1;
    var steel = 0x8a9096, steel2 = 0x6a7076, cloth = PAL.celeste, trim = 0xf2f2ee, sg = hi ? 12 : 8, mat = ownMat();
    var g = new T.Group(), body = new T.Group(), neck = new T.Group(), head = new T.Group(), legs = [];
    body.position.y = 1.5; g.add(body);
    var q = new Acc(); q.seed = 3;
    q.cyl(.44, .42, 1.9, sg, coat, 0, 0, 0, 1.5708, 0, 0); q.sph(.46, sg, coat, 0, .03, .82, 1, 1, 1.1); q.sph(.44, sg, coat, 0, .06, -.86);
    q.box(.1, .6, .16, mn, 0, -.25, -1.3, .45, 0, 0); q.cyl(.03, .01, .5, 5, mn, 0, -.4, -1.35, .3, 0, 0);                                       /* cola */
    /* silla y manta de montar */
    q.box(.5, .12, .6, 0x3a2414, 0, .46, .05); q.box(.54, .14, .12, 0x2a1a0e, 0, .54, -.24); q.box(.3, .1, .1, 0x2a1a0e, 0, .54, .34); for (var s = -1; s <= 1; s += 2) { q.box(.03, .55, .05, 0x2a1a0e, s * .5, .1, .08); q.box(.1, .04, .14, 0x8a8a80, s * .5, -.2, .08); }
    /* barda: peytral, flanqueras, grupera y faldones de tela */
    q.sph(.5, sg, steel, 0, .0, .98, .98, 1.02, .6); q.tor(.45, .03, 4, sg, steel2, 0, .0, 1.02, 0, 0, 0, 6.2832, 1, 1.05, 1);
    for (var s2 = -1; s2 <= 1; s2 += 2) { q.box(.05, .55, .95, steel, s2 * .45, .12, -.12, 0, 0, s2 * -.06); q.box(.04, .06, .97, steel2, s2 * .47, -.15, -.12); q.box(.035, .5, 1.1, cloth, s2 * .47, -.4, -.08, 0, 0, s2 * -.05); q.box(.04, .04, 1.1, trim, s2 * .48, -.64, -.08); if (hi) for (var i = 0; i < 4; i++) q.sph(.02, 4, PAL.latonA, s2 * .485, .26, -.5 + i * .24); }
    q.sph(.5, sg, steel, 0, .1, -.86, .98, .92, .72); q.box(.3, .04, .5, steel2, 0, .53, -.82); q.box(.5, .05, .3, cloth, 0, .3, .5); q.box(.5, .04, .04, trim, 0, .3, .64);
    q.cone(.04, .12, 5, steel2, 0, .56, .9, 0, 0, 0);
    q.sub(0, .1, 1.3, 0, 0, 0, 1, 1, 1, function (z) { z.sol8(.12, PAL.latonA, 0, 0, 0, 0, 0, 0, !hi); });
    var bm = new T.Mesh(frozen2(q.geo()), mat); body.add(bm);
    neck.position.set(0, .3, .95); neck.rotation.x = -.55; body.add(neck); var n = new Acc(); n.seed = 4;
    n.loft([{ y: -.05, a: .2, b: .26 }, { y: .5, a: .15, b: .2 }, { y: .95, a: .12, b: .17 }], sg, 2.4, coat, false, false);
    for (var k = 0; k < (hi ? 6 : 3); k++) n.box(.26, .2, .05, k % 2 ? steel2 : steel, 0, .12 + k * (hi ? .15 : .3), -.15 - k * .004, .15, 0, 0);       /* crinera de placas */
    for (var s3 = -1; s3 <= 1; s3 += 2) n.box(.03, .9, .3, cloth, s3 * .15, .42, .02, 0, 0, s3 * -.04);
    n.box(.08, .9, .1, mn, 0, .45, -.2);
    neck.add(new T.Mesh(frozen2(n.geo()), mat));
    head.position.set(0, .92, .05); head.rotation.x = .75; neck.add(head); var h = new Acc(); h.seed = 5;
    h.box(.27, .3, .66, coat, 0, 0, .24); h.box(.24, .22, .22, shade(coat, .85), 0, -.06, .58);
    for (var s4 = -1; s4 <= 1; s4 += 2) { h.box(.06, .14, .05, coat, s4 * .09, .2, -.02, 0, 0, s4 * .2); h.box(.02, .03, .03, 0x111111, s4 * .14, .06, .32); }
    h.box(.3, .34, .5, steel, 0, .0, .3, 0, 0, 0); h.box(.26, .1, .2, steel2, 0, -.05, .6); h.cone(.03, .14, 5, steel2, 0, .2, .4, 0, 0, 0); if (hi) { h.box(.02, .3, .02, shade(steel, 1.2), 0, .02, .56); for (var s5 = -1; s5 <= 1; s5 += 2) h.cyl(.04, .04, .02, 8, 0x111111, s5 * .155, .06, .32, 0, 0, 1.5708); }
    head.add(new T.Mesh(frozen2(h.geo()), mat));
    [[-.24, .78], [.24, .78], [-.24, -.8], [.24, -.8]].forEach(function (p) {
      var up = new T.Group(); up.position.set(p[0], -.18, p[1]); body.add(up); var a = new Acc(); a.seed = 6;
      a.loft([{ y: .1, a: .1, b: .14 }, { y: -.58, a: .07, b: .09 }], 8, 2.4, coat, false, false); a.box(.2, .32, .27, steel, 0, -.18, 0); if (hi) a.box(.22, .04, .29, steel2, 0, -.34, 0);
      up.add(new T.Mesh(frozen2(a.geo()), mat)); var lo = new T.Group(); lo.position.y = -.6; up.add(lo); var b = new Acc(); b.seed = 7;
      b.box(.11, .56, .13, shade(coat, .9), 0, -.28, 0); b.box(.15, .26, .17, steel, 0, -.22, .0); b.box(.16, .1, .2, 0x1a1612, 0, -.6, .02); b.box(.13, .06, .15, 0xd8d0c0, 0, -.5, 0);
      lo.add(new T.Mesh(frozen2(b.geo()), mat)); legs.push([up, lo]);
    });
    var sh = shadowBlob(); sh.scale.set(1.3, 2.6, 1); g.add(sh);
    g.userData.horse = true; g.userData.mat = mat;
    return { g: g, body: body, neck: neck, head: head, legs: legs, mat: mat };
  };
  function frozen2(g) { return frozen(g); }
  UN.montar = function (cab, jinete) {
    var u = jinete.userData || jinete.g.userData, r = jinete.g || jinete;
    r.children.forEach(function (c) { if (c.isMesh && c.geometry && c.geometry.type === 'CircleGeometry') c.visible = false; if (c.isMesh && c.rotation.x === -1.5708 && c.position.y < .1) c.visible = false; });
    u.l1.rotation.set(-.55, 0, -.45); u.l2.rotation.set(-.55, 0, .45); u.k1.rotation.x = u.k2.rotation.x = .9; r.position.set(0, 1.25, .05); cab.g.add(r); cab.rider = r; return cab;
  };

  /* ================================================================== BANDERAS (canvas + ondulación por shader) */
  function hexS(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }
  function paintFlag(pais, Wd, Hd) {
    if (typeof document === 'undefined') return null;
    var cv = document.createElement('canvas'); cv.width = Wd; cv.height = Hd; var x = cv.getContext('2d'), r = rng(11), i, j;
    if (pais === 'arg' || pais === 'arg_cab') {
      x.fillStyle = '#7fb2dd'; x.fillRect(0, 0, Wd, Hd); x.fillStyle = '#f4f6f8'; x.fillRect(0, Hd / 3, Wd, Hd / 3);
      var cx = Wd * .5, cy = Hd * .5, R = Hd * .28; x.fillStyle = '#e8b830'; x.strokeStyle = '#a8761a'; x.lineWidth = 2;
      for (i = 0; i < 8; i++) { var a = i / 8 * 6.2832; x.beginPath(); x.moveTo(cx + Math.cos(a - .2) * R * .55, cy + Math.sin(a - .2) * R * .55); x.lineTo(cx + Math.cos(a) * R * 1.35, cy + Math.sin(a) * R * 1.35); x.lineTo(cx + Math.cos(a + .2) * R * .55, cy + Math.sin(a + .2) * R * .55); x.closePath(); x.fill(); x.stroke(); }
      x.beginPath(); x.arc(cx, cy, R * .6, 0, 6.2832); x.fill(); x.stroke(); x.fillStyle = '#a8761a'; x.beginPath(); x.arc(cx - R * .18, cy - R * .08, R * .07, 0, 6.2832); x.arc(cx + R * .18, cy - R * .08, R * .07, 0, 6.2832); x.fill(); x.beginPath(); x.arc(cx, cy + R * .15, R * .22, .2, 2.9); x.lineWidth = 3; x.stroke();
    } else if (pais === 'zh') {
      x.fillStyle = '#a8202a'; x.fillRect(0, 0, Wd, Hd); for (j = 0; j < Hd; j += 3) { x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(0, j, Wd, 1); }
      x.strokeStyle = '#d8a830'; x.lineWidth = Hd * .03; x.strokeRect(Hd * .04, Hd * .04, Wd - Hd * .08, Hd - Hd * .08);
      x.strokeStyle = '#e0b238'; x.lineCap = 'round'; x.lineWidth = Hd * .07; x.beginPath(); x.moveTo(Wd * .12, Hd * .72); x.bezierCurveTo(Wd * .25, Hd * .15, Wd * .4, Hd * .95, Wd * .52, Hd * .5); x.bezierCurveTo(Wd * .62, Hd * .1, Wd * .75, Hd * .55, Wd * .86, Hd * .32); x.stroke();
      x.lineWidth = Hd * .03; for (i = 0; i < 16; i++) { var t = i / 16, px = lerp(Wd * .14, Wd * .84, t), py = Hd * .5 + Math.sin(t * 9) * Hd * .22; x.beginPath(); x.moveTo(px, py - Hd * .06); x.lineTo(px + Wd * .015, py + Hd * .06); x.stroke(); }
      x.fillStyle = '#e0b238'; x.beginPath(); x.arc(Wd * .86, Hd * .3, Hd * .08, 0, 6.2832); x.fill(); x.fillStyle = '#a8202a'; x.beginPath(); x.arc(Wd * .88, Hd * .28, Hd * .02, 0, 6.2832); x.fill();
      x.strokeStyle = '#e0b238'; x.lineWidth = Hd * .025; x.beginPath(); x.moveTo(Wd * .84, Hd * .24); x.lineTo(Wd * .8, Hd * .1); x.moveTo(Wd * .88, Hd * .23); x.lineTo(Wd * .92, Hd * .1); x.stroke();
      x.fillStyle = '#e0b238'; x.beginPath(); for (i = 0; i < 10; i++) { var rr = i % 2 ? Hd * .035 : Hd * .085, aa = i / 10 * 6.2832 - 1.5708; x.lineTo(Wd * .16 + Math.cos(aa) * rr, Hd * .22 + Math.sin(aa) * rr); } x.closePath(); x.fill();
    } else if (pais === 'vol') {
      x.fillStyle = '#1c1c20'; x.fillRect(0, 0, Wd, Hd); x.fillStyle = '#a02a2a'; x.beginPath(); x.moveTo(0, Hd); x.lineTo(Wd * .45, 0); x.lineTo(Wd * .7, 0); x.lineTo(Wd * .25, Hd); x.closePath(); x.fill(); x.strokeStyle = '#d8d0b0'; x.lineWidth = Hd * .02; x.strokeRect(Hd * .04, Hd * .04, Wd - Hd * .08, Hd - Hd * .08);
    } else {
      x.fillStyle = '#404a56'; x.fillRect(0, 0, Wd, Hd); x.fillStyle = '#7a1a24'; x.fillRect(0, Hd * .4, Wd, Hd * .2); x.fillStyle = '#c9a23a'; x.beginPath(); x.moveTo(Wd * .5, Hd * .12); x.lineTo(Wd * .62, Hd * .5); x.lineTo(Wd * .5, Hd * .88); x.lineTo(Wd * .38, Hd * .5); x.closePath(); x.fill();
    }
    for (i = 0; i < 90; i++) { x.fillStyle = 'rgba(0,0,0,' + (.03 + r() * .05) + ')'; x.fillRect(r() * Wd, r() * Hd, 6 + r() * 30, 1 + r() * 2); }
    var t2 = new T.CanvasTexture(cv); t2.anisotropy = 2; return t2;
  }
  UN.bandera = function (o) {
    o = o || {}; var pais = o.pais || 'arg', w = o.w || 1.5, h = o.h || (pais === 'arg_cab' ? .5 : 1), g = new T.Group(), uTime = { value: 0 }, alto = o.alto || 3.2;
    var tex = paintFlag(pais, 512, pais === 'arg_cab' ? 180 : 340), mt = new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide });
    mt.onBeforeCompile = function (sh) {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float wv = uv.x;\n float ph = position.x * 5.0 - uTime * 4.0 + position.y * 1.7;\n transformed.z += (sin(ph) * 0.085 + sin(position.x * 11.0 - uTime * 6.5) * 0.022) * wv;\n transformed.y += sin(position.x * 4.0 - uTime * 3.0) * 0.02 * wv;\n transformed.x -= (1.0 - cos(sin(ph) * 0.25)) * 0.1 * wv;');
    };
    var pg = new T.PlaneGeometry(w, h, 28, 12); pg.translate(w / 2, 0, 0);
    var fm = new T.Mesh(pg, mt); fm.position.set(.03, alto - h / 2 - .04, 0); fm.name = 'bandera_tela'; fm.frustumCulled = false;
    fm.onBeforeRender = function () { uTime.value = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000 + (o.fase || 0); };
    g.add(fm);
    if (o.poste !== false) {
      var pm = new T.MeshLambertMaterial({ color: PAL.madera }), pole = new T.Mesh(new T.CylinderGeometry(.022, .028, alto, 8), pm); pole.position.y = alto / 2; g.add(pole);
      var fin = new T.Mesh(new T.SphereGeometry(.045, 10, 8), new T.MeshLambertMaterial({ color: PAL.latonA })); fin.position.y = alto + .03; g.add(fin);
    }
    g.userData.bandera = { pais: pais, uTime: uTime, tela: fm, mat: mt }; return g;
  };

  /* compatibilidad: UNIFORMES.mkRig para la galería y pruebas */
  UN.rig = mkRig;
  W.UNIFORMES = UN;
  try { console.info('[UNIFORMES] v' + VERSION + ' · ' + Object.keys(CAT).length + ' uniformes · ' + Object.keys(UN.PERSONAJES).length + ' personajes'); } catch (e) { }
})(typeof window !== 'undefined' ? window : globalThis);
