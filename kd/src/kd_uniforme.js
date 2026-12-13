/* ============================================================================
   PRAGA_UNIFORME · uniformes del Ejército Principesco de Praga, 1922  (recurso reutilizable, SIN dependencias de KD)
   ----------------------------------------------------------------------------------------------
   Requiere únicamente THREE (r128) como global. Todo cuelga de `window.PRAGA_UNIFORME`. Mismo estilo de API que PRAGA_CASCO.

   Qué hace: viste un esqueleto humanoide (el de mkSoldier del motor o el U.rig de kd_escuadra: l1 l2 k1 k2 b ch hd aR aL eR eL mR mL)
   con mallas propias por segmento: guerrera con cuello, bolsillos con tapa, botones, hombreras y pliegues (lofts elípticos, no cajas),
   pantalón, polainas o botas, correaje, cartucheras, cantimplora, mochila y manta enrollada, pala, herramientas, insignias de rango
   y de región, y una MANO real (palma + dedos + pulgar) colgada de mR/mL con poses (fist, grip, relax, open, point) y sockets nombrados.
   Cada rol lleva un nombre propio del lore de Praga (ver docs/PRAGA_UNIFORMES.md). Praga usa amarillo corona 0xc8a030 y plata:
   NO hay granate (0x7a1a24 es de Eisenmark); PRAGA_UNIFORME.checkCanon() lo audita.

   API
     PRAGA_UNIFORME.make({rol, region, seed, detail, own, lodScale, head, casco})  -> THREE.Group  (soldado suelto con su propio rig; g.userData = rig)
     PRAGA_UNIFORME.dress(rigOrGroup, opts)       -> viste un rig existente (reemplaza las mallas de los segmentos). opts como make() + {keepHead:true}
     PRAGA_UNIFORME.upgradeMk(g, {rol, region, seed, detail, own, casco})  -> toma un soldado de mkSoldier (+gear20) y lo re-viste con
                                                    PRAGA_UNIFORME + PRAGA_CASCO sin tocar animación, hitboxes ni escala. Devuelve g.
     PRAGA_UNIFORME.setHandPose(u, 'der'|'izq'|'ambas', 'fist'|'grip'|'relax'|'open'|'point')
     PRAGA_UNIFORME.sockets(u)                    -> garantiza y devuelve los anclajes {mano_der, mano_izq, cabeza, espalda, cadera_izq, cadera_der, pecho}
     PRAGA_UNIFORME.bandera({region, w, h, poste, estandarte}) -> Group con bandera en canvas y ondulación por shader (sin hook externo)
     PRAGA_UNIFORME.adaptar(gltfScene, opts)      -> modelos externos .glb/.gltf (delegado a PRAGA_MODELOS, kd_modelos.js)
     PRAGA_UNIFORME.ROLES, REGIONS, roles(), stats(opts), checkCanon(), setDetail(n), dispose(), VERSION
       roles: kordek keller kryger vetr fusilero milicia montado estadomayor
       detail: 0 = sólo LOD bajo, Lambert    1 = LOD medio/bajo (Lambert con paño)    2 = alto/medio/bajo, MeshStandard con normalMap+roughnessMap  [por defecto]
       own: true = materiales PROPIOS de la instancia (clonados; se pueden teñir sin afectar a los demás). make/upgradeMk lo ponen en true por defecto.
   Costo de vértices por soldado: ver PRAGA_UNIFORME.stats() y docs/CATALOGO_PIEZAS.md.
   ========================================================================== */
(function (G) {
  'use strict';
  var T = G.THREE;
  if (!T) { try { console.warn('[PRAGA_UNIFORME] falta THREE'); } catch (e) { } return; }
  var VERSION = '1.0.0';

  /* ------------------------------------------------------------------ utilidades */
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function hasDoc() { return typeof document !== 'undefined' && document.createElement; }
  function hash3(x, y, z) { var h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
  function shade(c, k) { var r = ((c >> 16) & 255) * k, g = ((c >> 8) & 255) * k, b = (c & 255) * k; return (Math.min(255, r) << 16) | (Math.min(255, g) << 8) | Math.min(255, b); }
  function mixc(a, b, k) { var r = lerp((a >> 16) & 255, (b >> 16) & 255, k), g = lerp((a >> 8) & 255, (b >> 8) & 255, k), bl = lerp(a & 255, b & 255, k); return ((r | 0) << 16) | ((g | 0) << 8) | (bl | 0); }
  var _e = new T.Euler(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(1, 1, 1);
  function mat(x, y, z, rx, ry, rz, sx, sy, sz) {
    _e.set(rx || 0, ry || 0, rz || 0, 'XYZ'); _q.setFromEuler(_e); _p.set(x || 0, y || 0, z || 0);
    var k = sx === undefined ? 1 : sx; _s.set(k, sy === undefined ? k : sy, sz === undefined ? k : sz);
    return new T.Matrix4().compose(_p, _q, _s);
  }

  /* ------------------------------------------------------------------ paleta (canon: docs/PRAGA_EJERCITO.md §7; SIN granate) */
  var PAL = {
    piedra: 0x5e5c56, pizarra: 0x3e4a48, alpino: 0x34403e, alpinoClaro: 0x6a6a64, oliva: 0x5a5a3a, azulGuardia: 0x1e4650, capote: 0x1e1e20, pantalon: 0x4a4a4c,
    corona: 0xc8a030, plata: 0xc0c4c8, cuero: 0x3a2616, cuero2: 0x4a3420, cueroOsc: 0x2a1a10, laton: 0x9a7a30, acero: 0x7a8084, bota: 0x1e1812, guante: 0x2a1e14,
    carbon: 0x3c3e40, lona: 0x6a6648, lonaOsc: 0x4a4a38, madera: 0x5a3a22, camoA: 0x3a4a2a, camoB: 0x4a4430, camoC: 0x2a3424, barro: 0x4a3a28
  };
  var GRANATE = 0x7a1a24;
  var REGIONS = {
    vltara: { nombre: 'Vltara', col: 0x2e5a78, col2: PAL.plata, sym: 'ondas' },
    sedma: { nombre: 'Sedmá', col: 0xb08a3a, col2: PAL.pizarra, sym: 'meseta' },
    bosque: { nombre: 'Bosque Norte', col: 0x3a5a2e, col2: PAL.corona, sym: 'pino' },
    marca: { nombre: 'Marca Fronteriza', col: 0x8a8e92, col2: PAL.capote, sym: 'torre' },
    coronas: { nombre: 'Cuatro Coronas', col: PAL.corona, col2: 0xe8e4d8, sym: 'corona' }
  };

  /* ------------------------------------------------------------------ roles (uniformes con nombre propio) */
  var ROLES = {
    kordek: {
      id: 'kordek', nombre: 'Oficial de Exploración vz.21 «Vltara»', patron: 'vz.21 «Vltara»', unidad: 'Sección de Exploración Especial n.º 4, 1.º Alpino «Águilas de Koruna»',
      cuerpo: 'oficial', region: 'vltara', rango: { t: 'estrella', n: 2 }, coat: PAL.pizarra, pants: PAL.pantalon, leather: 0x2e1c10, boot: PAL.bota, glove: PAL.guante, skin: 0xc09a78, hair: 0x2a2018,
      helm: { variant: 'oficial', strap: 'down', seed: 101 }, boots: 'alta', polaina: null, pack: 'mapas', packC: 0x4a4a38, wear: 'limpio', ww: 1,
      gear: ['sambrowne', 'pistola', 'mapas', 'prism', 'bufanda', 'silbato', 'lampara', 'cart2', 'brujula'], pipe: PAL.corona, tabs: 'plata'
    },
    keller: {
      id: 'keller', nombre: 'Sargento Alpino vz.20 «Zvon»', patron: 'vz.20 «Zvon»', unidad: '2.º Alpino «Cazadores del Pico Zvon»',
      cuerpo: 'alpino', region: 'coronas', rango: { t: 'galon', n: 3 }, coat: PAL.alpino, pants: PAL.alpinoClaro, leather: PAL.cuero, boot: PAL.bota, glove: PAL.guante, skin: 0xa88262, hair: 0x3a2a1a,
      helm: { variant: 'abollado', strap: 'down', seed: 202 }, boots: 'montana', polaina: 'vendas', polC: 0x5a5440, pack: 'radio', packC: 0x3a4036, wear: 'barro', ww: 1.08,
      gear: ['cart3', 'canteen', 'bayo', 'granadas', 'silbato', 'cuerda', 'lampara', 'pantalonBolsillo', 'codos'], pipe: PAL.corona, tabs: 'corona'
    },
    kryger: {
      id: 'kryger', nombre: 'Zapador de Fortificación vz.20 «Durn»', patron: 'vz.20 «Durn»', unidad: 'Zapadores de Altura, Ingenieros Principescos',
      cuerpo: 'zapador', region: 'marca', rango: { t: 'galon', n: 1 }, coat: PAL.pizarra, pants: PAL.piedra, leather: PAL.cuero, boot: PAL.bota, glove: 0x4a3a24, skin: 0xb08a6a, hair: 0x8a6a3a,
      helm: { variant: 'herram', strap: 'up', seed: 303 }, boots: 'montana', polaina: 'lona', polC: 0x6a6648, pack: 'zapador', packC: 0x4a3a24, wear: 'barro', ww: .94,
      gear: ['cart2', 'canteen', 'pala', 'pico', 'herram', 'alambre', 'carga', 'rodilleras', 'codos', 'lampara', 'cizalla'], pipe: PAL.corona, tabs: 'plata'
    },
    vetr: {
      id: 'vetr', nombre: 'Tirador de Frontera vz.21 «Bosque Norte»', patron: 'vz.21 «Bosque Norte»', unidad: 'Cazadores de Frontera, 4.º Regimiento (Cazadores del Bosque Norte)',
      cuerpo: 'tirador', region: 'bosque', rango: { t: 'ninguno', n: 0 }, coat: 0x3a4232, pants: 0x4a4a3c, leather: PAL.cuero, boot: PAL.bota, glove: 0, skin: 0xb89272, hair: 0x7a5a3a,
      helm: { variant: 'funda', strap: 'down', seed: 404 }, boots: 'montana', polaina: 'lona', polC: 0x4a4a38, pack: 'tirador', packC: 0x3a4030, wear: 'barro', ww: .9,
      gear: ['cart2', 'canteen', 'manta', 'prism', 'camo', 'estucheMira', 'lampara'], pipe: 0x7a8a4a, tabs: 'verde'
    },
    fusilero: {
      id: 'fusilero', nombre: 'Fusilero de Línea vz.19 «Sedmá»', patron: 'vz.19 «Sedmá»', unidad: '3.º Regimiento de Sedmá (Infantería Principesca)',
      cuerpo: 'linea', region: 'sedma', rango: { t: 'ninguno', n: 0 }, coat: PAL.piedra, pants: PAL.pantalon, leather: PAL.cuero, boot: PAL.bota, glove: 0, skin: 0xb89272, hair: 0x3a2a1a,
      helm: { variant: 'liso', strap: 'down', seed: 505 }, boots: 'montana', polaina: 'vendas', polC: 0x5a5440, pack: 'linea', packC: 0x5a5a40, wear: 'usado', ww: 1,
      gear: ['cart3', 'canteen', 'pala', 'bayo', 'manta', 'pan'], pipe: PAL.corona, tabs: 'corona'
    },
    milicia: {
      id: 'milicia', nombre: 'Milicia Territorial vz.14 «Valle»', patron: 'vz.14 «Valle»', unidad: 'Milicia Territorial (reservistas por valle; no sale de su región)',
      cuerpo: 'milicia', region: 'vltara', rango: { t: 'ninguno', n: 0 }, coat: 0x585a50, pants: 0x504e44, leather: 0x4a3420, boot: 0x2a2018, glove: 0, skin: 0xb08a6a, hair: 0x4a3a2a,
      helm: null, cap: 'lana', capC: 0x4e5046, boots: 'baja', polaina: 'lona', polC: 0x5a5440, pack: 'milicia', packC: 0x6a6648, wear: 'barro', ww: 1.04,
      gear: ['cart2', 'canteen', 'pan', 'manta', 'brazalete', 'remiendos'], pipe: 0x8a7a4a, tabs: 'ninguna'
    },
    montado: {
      id: 'montado', nombre: 'Fusilero Montado vz.19 «Marca»', patron: 'vz.19 «Marca»', unidad: '3.º Regimiento de Fusileros Montados de Praga',
      cuerpo: 'montado', region: 'marca', rango: { t: 'ninguno', n: 0 }, coat: PAL.oliva, pants: 0x6a6a4a, leather: PAL.cuero2, boot: 0x2a1a10, glove: PAL.guante, skin: 0xb89272, hair: 0x3a2a1a,
      helm: { variant: 'liso', strap: 'down', seed: 606 }, boots: 'alta', polaina: null, pack: 'montado', packC: 0x5a5a3a, wear: 'usado', ww: 1,
      gear: ['bandolera', 'canteen', 'manta', 'cart2', 'espuelas'], pipe: PAL.corona, tabs: 'corona', vivos: PAL.corona
    },
    estadomayor: {
      id: 'estadomayor', nombre: 'Oficial de Estado Mayor vz.21 «Hrad»', patron: 'vz.21 «Hrad»', unidad: 'Estado Mayor, Comandancia de Praga (Hrad-Koruna)',
      cuerpo: 'estado', region: 'coronas', rango: { t: 'estrella', n: 3 }, coat: PAL.piedra, pants: PAL.pantalon, leather: 0x2e1c10, boot: 0x14100c, glove: 0xb8b8b0, skin: 0xc09a78, hair: 0x4a4a4a,
      helm: null, cap: 'plato', capC: PAL.piedra, boots: 'alta', polaina: null, pack: null, wear: 'limpio', ww: 1,
      gear: ['sambrowne', 'pistola', 'mapas', 'aiguillette', 'prism'], pipe: PAL.plata, tabs: 'plata', vivos: PAL.plata
    }
  };
  var ALIAS = { oficial: 'kordek', sargento: 'keller', cabo: 'kryger', zapador: 'kryger', tirador: 'vetr', linea: 'fusilero', miliciano: 'milicia', jinete: 'montado', estado: 'estadomayor' };
  function rname(r) { r = String(r || 'fusilero'); r = ALIAS[r] || r; return ROLES[r] ? r : 'fusilero'; }
  function hasGear(S, f) { return S.gear.indexOf(f) >= 0; }

  /* ------------------------------------------------------------------ acumulador de geometría (color por vértice + UV proyectada) */
  function Acc() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.dens = 3.1; }
  var _v = new T.Vector3(), _n = new T.Vector3(), _col = new T.Color();
  Acc.prototype.add = function (g, hex, m4, jit) {
    if (!g.attributes.normal) g.computeVertexNormals();
    var pa = g.attributes.position, na = g.attributes.normal, ia = g.index, base = this.p.length / 3, nm = new T.Matrix3().getNormalMatrix(m4), i, d = this.dens, j = jit === undefined ? .04 : jit;
    _col.setHex(hex);
    for (i = 0; i < pa.count; i++) {
      _v.fromBufferAttribute(pa, i).applyMatrix4(m4); _n.fromBufferAttribute(na, i).applyMatrix3(nm).normalize();
      this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z);
      var k = 1 + (hash3(_v.x * 53, _v.y * 53, _v.z * 53) - .5) * 2 * j;
      this.c.push(_col.r * k, _col.g * k, _col.b * k);
      var ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
      if (ay >= ax && ay >= az) this.u.push(_v.x * d, _v.z * d); else if (ax >= az) this.u.push(_v.z * d, _v.y * d); else this.u.push(_v.x * d, _v.y * d);
    }
    if (ia) for (i = 0; i < ia.count; i++) this.i.push(base + ia.getX(i)); else for (i = 0; i < pa.count; i++) this.i.push(base + i);
    g.dispose(); return this;
  };
  Acc.prototype.box = function (w, h, d, hex, x, y, z, rx, ry, rz, jit) { return this.add(new T.BoxGeometry(w, h, d), hex, mat(x, y, z, rx, ry, rz), jit); };
  Acc.prototype.rbox = function (w, h, d, r, hex, x, y, z, rx, ry, rz, jit) { return this.add(rboxGeo(w, h, d, r), hex, mat(x, y, z, rx, ry, rz), jit); };
  Acc.prototype.cyl = function (rt, rb, h, seg, hex, x, y, z, rx, ry, rz, jit, sx, sz) { return this.add(new T.CylinderGeometry(rt, rb, h, seg || 8, 1), hex, mat(x, y, z, rx, ry, rz, sx || 1, 1, sz || 1), jit); };
  Acc.prototype.sph = function (r, seg, hex, x, y, z, sx, sy, sz) { return this.add(new T.SphereGeometry(r, seg || 8, Math.max(3, (seg || 8) >> 1)), hex, mat(x, y, z, 0, 0, 0, sx || 1, sy || sx || 1, sz || sx || 1)); };
  Acc.prototype.shape = function (sh, depth, hex, x, y, z, rx, ry, rz, k) { return this.add(new T.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: false, curveSegments: 2 }), hex, mat(x, y, z, rx, ry, rz, k || 1)); };
  Acc.prototype.geo = function () {
    if (!this.p.length) return null;
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  };
  Acc.prototype.count = function () { return this.p.length / 3; };
  /* mezcla el contenido de otro acumulador (para el LOD bajo: todo en una malla) */
  Acc.prototype.merge = function (o) { var base = this.p.length / 3, i; for (i = 0; i < o.p.length; i++) this.p.push(o.p[i]); for (i = 0; i < o.n.length; i++) this.n.push(o.n[i]); for (i = 0; i < o.c.length; i++) this.c.push(o.c[i]); for (i = 0; i < o.u.length; i++) this.u.push(o.u[i]); for (i = 0; i < o.i.length; i++) this.i.push(base + o.i[i]); return this; };
  /* ensucia con barro por altura (y local) */
  Acc.prototype.mud = function (y0, y1, amt, seed, hex) {
    var i, n = this.p.length / 3, m = new T.Color(hex || PAL.barro);
    for (i = 0; i < n; i++) {
      var y = this.p[i * 3 + 1], t = sstep(y0, y1, y) * amt * (.5 + hash3(this.p[i * 3] * 37 + seed, y * 41, this.p[i * 3 + 2] * 29) * .9); t = clamp(t, 0, .85);
      this.c[i * 3] += (m.r - this.c[i * 3]) * t; this.c[i * 3 + 1] += (m.g - this.c[i * 3 + 1]) * t; this.c[i * 3 + 2] += (m.b - this.c[i * 3 + 2]) * t;
    }
    return this;
  };

  /* caja redondeada (esquinas con radio r) */
  function rboxGeo(w, h, d, r, seg) {
    seg = seg || 3; r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
    var g = new T.BoxGeometry(w, h, d, seg, seg, seg), pa = g.attributes.position, na = g.attributes.normal, i, v = new T.Vector3(), c = new T.Vector3(), hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
    for (i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i); c.set(clamp(v.x, -hw, hw), clamp(v.y, -hh, hh), clamp(v.z, -hd, hd)); var o = v.clone().sub(c);
      if (o.lengthSq() > 1e-10) { o.normalize(); pa.setXYZ(i, c.x + o.x * r, c.y + o.y * r, c.z + o.z * r); na.setXYZ(i, o.x, o.y, o.z); }
    }
    return g;
  }

  /* ------------------------------------------------------------------ loft elíptico y barrido de tubos */
  /* secs: [{c:[x,y,z], a, b, e}] ; axis 'y' (anillo en XZ) | 'z' (anillo en XY). o.fold(th,j,sec) = factor radial aditivo; o.capTop/capBottom */
  function loft(secs, seg, axis, o) {
    o = o || {}; var R = secs.length, i, j, pos = [], idx = [], th, ct, st, e, cx, sy, f, s;
    for (j = 0; j < R; j++) {
      s = secs[j]; e = s.e || 2;
      for (i = 0; i <= seg; i++) {
        th = i / seg * Math.PI * 2; ct = Math.cos(th); st = Math.sin(th);
        cx = (ct < 0 ? -1 : 1) * Math.pow(Math.abs(ct), 2 / e); sy = (st < 0 ? -1 : 1) * Math.pow(Math.abs(st), 2 / e);
        f = 1 + (o.fold ? o.fold(th, j, s) : 0);
        if (axis === 'z') pos.push(s.c[0] + s.a * f * cx, s.c[1] + s.b * f * sy, s.c[2]); else pos.push(s.c[0] + s.a * f * cx, s.c[1], s.c[2] + s.b * f * sy);
      }
    }
    for (j = 0; j < R - 1; j++) for (i = 0; i < seg; i++) { var a = j * (seg + 1) + i, b = (j + 1) * (seg + 1) + i; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    function cap(jr, up) {
      var base = pos.length / 3, s2 = secs[jr], k;
      pos.push(s2.c[0], s2.c[1], s2.c[2]);
      for (k = 0; k <= seg; k++) { var o3 = (jr * (seg + 1) + k) * 3; pos.push(pos[o3], pos[o3 + 1], pos[o3 + 2]); }
      for (k = 0; k < seg; k++) { if (up) idx.push(base, base + 1 + k, base + 2 + k); else idx.push(base, base + 2 + k, base + 1 + k); }
    }
    if (o.capTop) cap(R - 1, true); if (o.capBottom) cap(0, false);
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    /* orientación: la normal del primer triángulo debe mirar hacia afuera */
    var A = new T.Vector3(pos[0], pos[1], pos[2]), B = new T.Vector3(pos[(seg + 1) * 3], pos[(seg + 1) * 3 + 1], pos[(seg + 1) * 3 + 2]), C = new T.Vector3(pos[3], pos[4], pos[5]);
    var nrm = B.clone().sub(A).cross(C.clone().sub(A)), cc = new T.Vector3(secs[0].c[0], secs[0].c[1], secs[0].c[2]);
    if (nrm.dot(A.clone().sub(cc)) < 0) { for (i = 0; i < idx.length; i += 3) { var t3 = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t3; } g.setIndex(idx); }
    g.computeVertexNormals();
    var nr = g.attributes.normal, v1 = new T.Vector3(), v2 = new T.Vector3();
    for (j = 0; j < R; j++) { var s0 = j * (seg + 1), s1 = s0 + seg; v1.fromBufferAttribute(nr, s0).add(v2.fromBufferAttribute(nr, s1)).normalize(); nr.setXYZ(s0, v1.x, v1.y, v1.z); nr.setXYZ(s1, v1.x, v1.y, v1.z); }
    g.computeBoundingSphere(); return g;
  }
  function crom(p0, p1, p2, p3, t) { var t2 = t * t, t3 = t2 * t; return .5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); }
  /* tubo por una polilínea/curva de puntos [x,y,z]; rad: número o f(t) ; rseg lados; Catmull-Rom con `sub` subdivisiones por tramo */
  function sweep(pts, rad, rseg, sub, closed) {
    var P = pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); }), path = [], i, k, n = P.length;
    sub = sub || 1;
    function at(i2) { return closed ? P[(i2 % n + n) % n] : P[clamp(i2, 0, n - 1)]; }
    var last = closed ? n : n - 1;
    for (i = 0; i < last; i++) for (k = 0; k < sub; k++) { var t = k / sub, p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2); path.push(new T.Vector3(crom(p0.x, p1.x, p2.x, p3.x, t), crom(p0.y, p1.y, p2.y, p3.y, t), crom(p0.z, p1.z, p2.z, p3.z, t))); }
    if (!closed) path.push(P[n - 1].clone());
    var m = path.length, pos = [], idx = [], tan = new T.Vector3(), nrm = new T.Vector3(0, 1, 0), bn = new T.Vector3(), j;
    for (i = 0; i < m; i++) {
      tan.copy(path[Math.min(i + 1, m - 1)]).sub(path[Math.max(i - 1, 0)]); if (closed && i === 0) tan.copy(path[1]).sub(path[m - 1]); if (tan.lengthSq() < 1e-12) tan.set(0, 0, 1); tan.normalize();
      if (Math.abs(tan.dot(nrm)) > .98) nrm.set(1, 0, 0);
      bn.crossVectors(tan, nrm).normalize(); nrm.crossVectors(bn, tan).normalize();
      var r = typeof rad === 'function' ? rad(i / (m - 1)) : rad;
      for (j = 0; j <= rseg; j++) { var th = j / rseg * Math.PI * 2, c = Math.cos(th) * r, s = Math.sin(th) * r; pos.push(path[i].x + nrm.x * c + bn.x * s, path[i].y + nrm.y * c + bn.y * s, path[i].z + nrm.z * c + bn.z * s); }
    }
    for (i = 0; i < m - 1; i++) for (j = 0; j < rseg; j++) { var a = i * (rseg + 1) + j, b = (i + 1) * (rseg + 1) + j; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    if (!closed) {
      [0, m - 1].forEach(function (ri) { var base = pos.length / 3, o3 = ri * (rseg + 1) * 3, q; pos.push(path[ri].x, path[ri].y, path[ri].z); for (q = 0; q <= rseg; q++) pos.push(pos[o3 + q * 3], pos[o3 + q * 3 + 1], pos[o3 + q * 3 + 2]); for (q = 0; q < rseg; q++) { if (ri === 0) idx.push(base, base + 2 + q, base + 1 + q); else idx.push(base, base + 1 + q, base + 2 + q); } });
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    var mid = Math.floor(m / 2), o4 = mid * (rseg + 1) * 3, nr2 = g.attributes.normal, oi = mid * (rseg + 1);
    var outv = new T.Vector3(pos[o4] - path[mid].x, pos[o4 + 1] - path[mid].y, pos[o4 + 2] - path[mid].z), nv = new T.Vector3(nr2.getX(oi), nr2.getY(oi), nr2.getZ(oi));
    if (nv.dot(outv) < 0) { for (i = 0; i < idx.length; i += 3) { var tt = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = tt; } g.setIndex(idx); g.computeVertexNormals(); }
    g.computeBoundingSphere(); return g;
  }
  function polyShape(pts, k, ox, oy) { var s = new T.Shape(); pts.forEach(function (p, i) { var x = p[0] * (k || 1) + (ox || 0), y = p[1] * (k || 1) + (oy || 0); if (i) s.lineTo(x, y); else s.moveTo(x, y); }); s.closePath(); return s; }
  function shieldShape(sc) {
    var s = new T.Shape(); sc = sc || 1;
    s.moveTo(-.022 * sc, .03 * sc); s.lineTo(.022 * sc, .03 * sc); s.lineTo(.022 * sc, 0); s.bezierCurveTo(.022 * sc, -.02 * sc, .01 * sc, -.03 * sc, 0, -.038 * sc); s.bezierCurveTo(-.01 * sc, -.03 * sc, -.022 * sc, -.02 * sc, -.022 * sc, 0); s.closePath(); return s;
  }
  function crown4(k) { /* corona de cuatro puntas */
    var xs = [-.0105, -.0035, .0035, .0105], hs = [.011, .015, .015, .011], pts = [[-.014, 0], [.014, 0], [.014, .006]], q;
    for (q = 3; q >= 0; q--) pts.push([xs[q] + .0022, .006], [xs[q], hs[q]], [xs[q] - .0022, .006]); pts.push([-.014, .006]); return polyShape(pts, k || 1);
  }

  /* ------------------------------------------------------------------ niveles de detalle */
  var LV = {
    hi: { name: 'hi', hi: true, mid: true, seg: 26, rs: 7, n: 2 },
    mid: { name: 'mid', hi: false, mid: true, seg: 14, rs: 5, n: 1 },
    lo: { name: 'lo', hi: false, mid: false, seg: 8, rs: 4, n: 0 }
  };

  /* ------------------------------------------------------------------ superficie del torso (marco ch: x lateral, y arriba, z al frente) */
  /* [y, rx, rz] de la guerrera: faldón, cintura, pecho, hombros, base del cuello */
  var TR = [[-.13, .302, .214], [-.03, .292, .201], [.06, .283, .193], [.20, .301, .198], [.36, .326, .205], [.50, .348, .206], [.575, .376, .192], [.63, .33, .16], [.675, .2, .12], [.71, .098, .096]];
  function ringAt(y) {
    if (y <= TR[0][0]) return [TR[0][1], TR[0][2]]; if (y >= TR[TR.length - 1][0]) return [TR[TR.length - 1][1], TR[TR.length - 1][2]];
    for (var i = 0; i < TR.length - 1; i++) if (y <= TR[i + 1][0]) { var t = (y - TR[i][0]) / (TR[i + 1][0] - TR[i][0]); return [lerp(TR[i][1], TR[i + 1][1], t), lerp(TR[i][2], TR[i + 1][2], t)]; }
  }
  /* punto y normal sobre la superficie en (x,y); side +1 frente, -1 espalda */
  function surf(x, y, side) {
    var r = ringAt(y), a = r[0], b = r[1], xx = clamp(x, -a * .98, a * .98), z = side * b * Math.sqrt(1 - (xx / a) * (xx / a)), d = .01, r2 = ringAt(y + d), r1 = ringAt(y - d);
    function F(rr, yy) { return (xx / rr[0]) * (xx / rr[0]) + (z / rr[1]) * (z / rr[1]); }
    var dFdy = (F(r2) - F(r1)) / (2 * d), n = new T.Vector3(xx / (a * a), dFdy / 2, z / (b * b)).normalize();
    return { p: new T.Vector3(x, y, z), n: n };
  }
  var _zv = new T.Vector3(0, 0, 1);
  /* matriz de base sobre el torso: +z local = normal saliente; rz = giro sobre la normal */
  function surfM(x, y, side, off, rz, sc) {
    var s = surf(x, y, side), q = new T.Quaternion().setFromUnitVectors(_zv, s.n);
    if (rz) q.multiply(new T.Quaternion().setFromAxisAngle(_zv, rz));
    var p = s.p.clone().add(s.n.clone().multiplyScalar(off || 0));
    return new T.Matrix4().compose(p, q, new T.Vector3(sc || 1, sc || 1, sc || 1));
  }
  Acc.prototype.addL = function (M0, geo, hex, lm, jit) { return this.add(geo, hex, new T.Matrix4().multiplyMatrices(M0, lm || new T.Matrix4()), jit); };
  /* cinta entre dos puntos con una normal de referencia */
  function ribbon(A, a, b, w, t, hex, hint, jit) {
    var z = b.clone().sub(a), len = z.length(); if (len < 1e-5) return; z.divideScalar(len);
    var y = hint.clone().sub(z.clone().multiplyScalar(hint.dot(z))); if (y.lengthSq() < 1e-8) y.set(0, 1, 0); y.normalize();
    var x = new T.Vector3().crossVectors(y, z).normalize(), m = new T.Matrix4().makeBasis(x, y, z); m.setPosition(a.clone().add(b).multiplyScalar(.5));
    A.add(new T.BoxGeometry(w, t, len + .004), hex, m, jit === undefined ? .02 : jit);
  }
  /* cinta que sigue la superficie del torso entre (x0,y0) y (x1,y1) */
  function strapOn(A, x0, y0, x1, y1, side, w, t, hex, n, off) {
    var pts = [], i; for (i = 0; i <= n; i++) { var k = i / n, s = surf(lerp(x0, x1, k), lerp(y0, y1, k), side); pts.push({ p: s.p.clone().add(s.n.clone().multiplyScalar((off || 0) + t / 2)), n: s.n }); }
    for (i = 0; i < n; i++) ribbon(A, pts[i].p, pts[i + 1].p, w, t, hex, pts[i].n);
  }
  function btn(A, M0, hex, r) { A.addL(M0, new T.CylinderGeometry(r || .0095, r || .0095, .008, 8, 1), hex, mat(0, 0, .004, Math.PI / 2, 0, 0), 0); }
  function btnLow(A, M0, hex) { A.addL(M0, new T.BoxGeometry(.016, .016, .008), hex, mat(0, 0, .004), 0); }

  /* bolsillo con tapa: parche + tapa con punta + botón (+ pliegue de fuelle) */
  function pocket(A, M0, w, h, col, L, o) {
    o = o || {}; var hi = L.hi, flap = o.flapCol || shade(col, .92), br = o.btn || PAL.laton;
    if (hi) A.addL(M0, rboxGeo(w, h, .016, .005, 2), col, mat(0, 0, .008));
    else A.addL(M0, new T.BoxGeometry(w, h, .014), col, mat(0, 0, .007));
    var fy = h * .5 - h * .13;
    if (hi) { var sh = new T.Shape(); sh.moveTo(-w * .54, .5 * h * .38); sh.lineTo(w * .54, .5 * h * .38); sh.lineTo(w * .54, -.5 * h * .1); sh.lineTo(0, -.5 * h * .38); sh.lineTo(-w * .54, -.5 * h * .1); sh.closePath(); A.addL(M0, new T.ExtrudeGeometry(sh, { depth: .008, bevelEnabled: false }), flap, mat(0, fy - h * .06, .014)); }
    else A.addL(M0, new T.BoxGeometry(w * 1.06, h * .34, .01), flap, mat(0, fy, .018));
    if (hi) { btn(A, new T.Matrix4().multiplyMatrices(M0, mat(0, fy - h * .17, .02)), br, .008); }
    if (o.pleat && hi) { A.addL(M0, new T.BoxGeometry(.004, h * .8, .01), shade(col, .7), mat(-w * .22, 0, .016), 0); A.addL(M0, new T.BoxGeometry(.004, h * .8, .01), shade(col, .7), mat(w * .22, 0, .016), 0); }
    if (o.stitch && hi) { var th = shade(col, 1.25); A.addL(M0, new T.BoxGeometry(w * .94, .0025, .003), th, mat(0, -h * .5 + .006, .017), 0); A.addL(M0, new T.BoxGeometry(.0025, h * .9, .003), th, mat(-w * .47, 0, .017), 0); A.addL(M0, new T.BoxGeometry(.0025, h * .9, .003), th, mat(w * .47, 0, .017), 0); }
  }

  /* ------------------------------------------------------------------ cuerpo: guerrera (ch) */
  function buildTorso(A, S, L, R) {
    var C = A.ch.cloth, Gr = A.ch.gear, hi = L.hi, rn = R, ph = R() * 6.28, wk = 1 + (S.ww - 1) * .5, s, i, k;
    var sleek = S.cuerpo === 'oficial' || S.cuerpo === 'estado' ? .985 : 1, baggy = S.cuerpo === 'milicia' ? 1.05 : 1;
    var secs = TR.map(function (r) { return { c: [0, r[0], 0], a: r[1] * wk * sleek * baggy, b: r[2] * baggy, e: r[0] > .1 && r[0] < .55 ? 2.25 : 2 }; });
    var coat = S.coat;
    C.add(loft(secs, L.seg, 'y', { fold: function (th, j) { if (!hi) return 0; var kk = j <= 1 ? .022 : j === 2 ? .02 : j === 3 ? .012 : j === 6 ? .006 : .004; return kk * Math.sin(th * 7 + ph + j * 1.7) + (j <= 2 ? .01 * Math.sin(th * 3 + 1.2) : 0); }, capBottom: false }), coat, new T.Matrix4(), .045);
    /* cuello alto de la guerrera + nuca */
    var cs = [{ c: [0, .70, 0], a: .1, b: .098 }, { c: [0, .735, 0], a: .092, b: .094 }, { c: [0, .775, .002], a: .086, b: .09 }];
    C.add(loft(cs, L.seg > 14 ? 16 : 9, 'y', { capTop: false }), shade(coat, 1.02), new T.Matrix4(), .03);
    if (hi) { Gr.add(new T.TorusGeometry(.088, .0035, 4, 18), shade(coat, 1.2), mat(0, .775, .002, Math.PI / 2, 0, 0, 1, 1, 1.05)); }   /* ribete del cuello */
    /* piel del cuello dentro del cuello */
    Gr.cyl(.066, .072, .09, 8, S.skin, 0, .74, .002, 0, 0, 0, 0);
    /* tapeta central y botones */
    var by = S.cuerpo === 'milicia' ? [.60, .46, .32, .18] : [.62, .50, .38, .26, .14];
    if (hi) strapOn(C, 0, .08, 0, .70, 1, .052, .007, shade(coat, 1.07), 6, .0); else if (L.mid) strapOn(C, 0, .08, 0, .70, 1, .05, .006, shade(coat, 1.07), 2, 0);
    for (i = 0; i < by.length; i++) { var M = surfM(0, by[i], 1, .006, 0); if (hi) btn(Gr, M, PAL.laton, .0105); else if (L.mid) btnLow(Gr, M, PAL.laton); }
    /* costura central de la espalda y laterales */
    if (hi) { strapOn(C, 0, .02, 0, .68, -1, .008, .004, shade(coat, .8), 5, 0); }
    /* bolsillos del pecho y de la falda */
    var pw = S.cuerpo === 'alpino' ? .15 : .135, plc = shade(coat, .96);
    for (s = -1; s <= 1; s += 2) {
      if (L.mid || hi) {
        pocket(C, surfM(s * .155, .44, 1, .004, 0), pw, .115, plc, L, { pleat: S.cuerpo === 'alpino' || S.cuerpo === 'zapador', stitch: true });
        pocket(C, surfM(s * .205, .13, 1, .004, 0), pw + .015, .15, plc, L, { pleat: S.cuerpo === 'alpino' || S.cuerpo === 'zapador', stitch: true });
      }
    }
    /* hombreras (hombrera de cuello al hombro, con vivo y distintivo de rango) */
    if (S.cuerpo !== 'milicia' && S.cuerpo !== 'tirador') {
      var pipe = S.pipe, rk = S.rango, bd = S.cuerpo === 'estado' ? PAL.plata : S.cuerpo === 'oficial' ? shade(coat, 1.05) : shade(coat, .95);
      for (s = -1; s <= 1; s += 2) {
        var M2 = new T.Matrix4().compose(new T.Vector3(s * .212, .657, 0), new T.Quaternion().setFromEuler(new T.Euler(0, 0, -s * .36)), new T.Vector3(1, 1, 1));
        if (S.cuerpo === 'oficial' || S.cuerpo === 'estado') { C.addL(M2, new T.BoxGeometry(.062, .008, .15), bd, mat(0, 0, 0)); Gr.addL(M2, new T.BoxGeometry(.066, .005, .154), pipe, mat(0, -.005, 0), 0); }
        else { C.addL(M2, new T.BoxGeometry(.06, .012, .14), bd, mat(0, .002, 0)); if (hi || L.mid) Gr.addL(M2, new T.BoxGeometry(.064, .004, .144), pipe, mat(0, -.004, 0), 0); }
        if (hi) { btn(Gr, new T.Matrix4().multiplyMatrices(M2, mat(0, .008, .05, -Math.PI / 2, 0, 0)), PAL.laton, .008); }
        if (rk.t === 'estrella' && (L.mid || hi)) { for (i = 0; i < rk.n; i++) Gr.addL(M2, starGeo(hi), pipe === PAL.plata ? PAL.corona : PAL.plata, mat(0, .008, -.025 + i * .036 - (rk.n - 2) * .018, -Math.PI / 2, 0, 0, 1), 0); }
      }
    }
    /* alamar del Estado Mayor (cordón doble plata y amarillo corona) */
    if (hasGear(S, 'aiguillette') && L.mid) {
      var ax = -.2, p0 = surf(ax, .62, 1), cord = [[-.21, .66, -.02], [-.215, .6, .13], [-.15, .5, .2], [-.05, .43, .212], [.04, .4, .214]];
      Gr.add(sweep(cord, .0065, 5, hi ? 3 : 1), PAL.plata, new T.Matrix4(), 0); Gr.add(sweep(cord.map(function (q) { return [q[0] + .008, q[1] - .008, q[2] + .004]; }), .0055, 5, hi ? 3 : 1), PAL.corona, new T.Matrix4(), 0);
      Gr.cyl(.007, .004, .035, 5, PAL.plata, .035, .38, .212, 0, 0, .3, 0); Gr.cyl(.007, .004, .035, 5, PAL.corona, .05, .385, .214, 0, 0, .1, 0);
      Gr.add(sweep([[-.215, .6, .13], [-.19, .47, .205], [-.12, .36, .215]], .006, 5, hi ? 3 : 1), PAL.plata, new T.Matrix4(), 0);
    }
    /* pestañas del cuello (distintivo de arma) y corona de cuatro puntas */
    if (S.tabs !== 'ninguna' && L.mid) {
      var tc = S.tabs === 'plata' ? PAL.plata : S.tabs === 'verde' ? 0x5a6a3a : PAL.corona;
      for (s = -1; s <= 1; s += 2) {
        var Mt = new T.Matrix4().compose(new T.Vector3(s * .068, .745, .062), new T.Quaternion().setFromEuler(new T.Euler(0, -s * .72, 0)), new T.Vector3(1, 1, 1));
        C.addL(Mt, new T.BoxGeometry(.05, .03, .006), shade(coat, .8), mat(0, 0, .0), 0); Gr.addL(Mt, new T.BoxGeometry(.044, .024, .004), tc, mat(0, 0, .004), 0);
        if (hi && S.tabs === 'corona') Gr.addL(Mt, new T.ExtrudeGeometry(crown4(.9), { depth: .003, bevelEnabled: false }), 0x3a2e10, mat(-0.0, -.009, .008), 0);
      }
    }
    /* corona de cuatro puntas sobre el bolsillo izquierdo (arma/regimiento) */
    if (L.mid && S.cuerpo !== 'milicia') { var Mc = surfM(.155, .525, 1, .006, 0); Gr.addL(Mc, new T.ExtrudeGeometry(crown4(1.2), { depth: .004, bevelEnabled: false }), S.pipe === PAL.plata ? PAL.plata : PAL.corona, mat(-.0, -.01, 0), 0); }
    /* insignia de región (escudo en el pecho derecho para el nivel medio; la manga la lleva el brazo izquierdo) */
    /* correaje */
    buildWeb(A, S, L, R);
    /* bufanda de Kordek: gris carbón con franja amarilla corona */
    if (hasGear(S, 'bufanda')) buildScarf(A, S, L);
    /* silbato con cadena */
    if (hasGear(S, 'silbato') && L.mid) { Gr.cyl(.007, .007, .04, 6, PAL.plata, .115, .5, .215, 0, 0, Math.PI / 2, 0); if (hi) Gr.add(sweep([[.115, .5, .213], [.07, .55, .214], [.03, .63, .2], [0, .7, .1]], .0016, 3, 2), PAL.plata, new T.Matrix4(), 0); }
    /* faldones: borde inferior de la guerrera (dobladillo) */
    if (hi) { var hem = [{ c: [0, -.128, 0], a: secs[0].a + .006, b: secs[0].b + .006 }, { c: [0, -.108, 0], a: secs[0].a + .008, b: secs[0].b + .008 }]; C.add(loft(hem, L.seg, 'y', {}), shade(coat, .85), new T.Matrix4(), .03); }
  }
  function starGeo(hi) {
    var sh = new T.Shape(), k, a, r; for (k = 0; k < 10; k++) { a = k / 10 * Math.PI * 2 - Math.PI / 2; r = k % 2 ? .006 : .0135; if (k) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath();
    return new T.ExtrudeGeometry(sh, { depth: .003, bevelEnabled: false });
  }
  function buildScarf(A, S, L) {
    var C = A.ch.cloth, Gr = A.ch.gear, hi = L.hi, ring = [{ c: [0, .70, .004], a: .122, b: .122 }, { c: [0, .735, .006], a: .13, b: .13 }, { c: [0, .775, .008], a: .125, b: .125 }];
    C.add(loft(ring, L.seg > 14 ? 18 : 10, 'y', {}), PAL.carbon, new T.Matrix4(), .03);
    if (hi) { C.add(new T.TorusGeometry(.128, .012, 5, 20), PAL.carbon, mat(0, .737, .006, Math.PI / 2, 0, 0, 1, 1, 1), .03); C.add(new T.TorusGeometry(.126, .0045, 4, 20), PAL.corona, mat(0, .765, .008, Math.PI / 2, 0, 0, 1, 1, 1), 0); }
    else C.box(.27, .016, .26, PAL.corona, 0, .748, 0, 0, 0, 0, 0);
    var M = surfM(.09, .62, 1, .012, .08);   /* cola que cuelga sobre el pecho */
    C.addL(M, new T.BoxGeometry(.075, .24, .016), PAL.carbon, mat(0, -.06, 0), .03); if (L.mid) C.addL(M, new T.BoxGeometry(.076, .016, .018), PAL.corona, mat(0, -.15, .001), 0);
    if (hi) { C.addL(M, new T.BoxGeometry(.076, .006, .018), PAL.corona, mat(0, -.12, .001), 0); C.addL(M, new T.BoxGeometry(.06, .05, .03), PAL.carbon, mat(-.01, .045, -.002), .03); }
  }
  /* correaje: tirantes en Y, cinturón con hebilla, cartucheras, bayoneta, cantimplora, pala, bandolera */
  function buildWeb(A, S, L, R) {
    var C = A.ch.cloth, Gr = A.ch.gear, hi = L.hi, lea = S.leather, s, i, k, M, n = hi ? 6 : L.mid ? 3 : 1;
    /* cinturón */
    var bt = [{ c: [0, -.025, 0], a: S.cuerpo === 'milicia' ? .312 : .3, b: .212 }, { c: [0, .052, 0], a: .297, b: .203 }];
    var wk2 = 1 + (S.ww - 1) * .5; bt.forEach(function (q) { q.a *= wk2 * (S.cuerpo === 'oficial' || S.cuerpo === 'estado' ? .985 : 1); });
    Gr.add(loft(bt, L.seg, 'y', { capTop: false }), lea, new T.Matrix4(), .03);
    if (hi) { Gr.add(loft([{ c: [0, -.027, 0], a: bt[0].a + .002, b: bt[0].b + .002 }, { c: [0, -.022, 0], a: bt[0].a + .003, b: bt[0].b + .003 }], L.seg, 'y', {}), shade(lea, .6), new T.Matrix4(), 0); }
    /* hebilla: corona de cuatro puntas sobre marco de latón */
    M = surfM(0, .014, 1, .014, 0);
    if (hi) { Gr.addL(M, new T.BoxGeometry(.08, .05, .008), PAL.laton, mat(0, 0, 0), .02); Gr.addL(M, new T.BoxGeometry(.06, .032, .01), shade(PAL.laton, .5), mat(0, 0, .002), 0); Gr.addL(M, new T.ExtrudeGeometry(crown4(1.15), { depth: .004, bevelEnabled: false }), PAL.corona, mat(0, -.012, .006), 0); }
    else if (L.mid) Gr.addL(M, new T.BoxGeometry(.075, .045, .01), PAL.laton, mat(0, 0, 0), 0);
    /* tirantes en Y: de la espalda y del pecho (o Sam Browne para oficiales) */
    if (hasGear(S, 'sambrowne')) {
      strapOn(Gr, -.2, .6, .17, .03, 1, .04, .008, lea, n, .006);               /* diagonal del hombro derecho a la cadera izquierda */
      strapOn(Gr, -.15, .6, -.12, .04, -1, .035, .007, lea, n, .004);           /* tirante trasero */
      strapOn(Gr, .12, .6, .02, .04, -1, .035, .007, lea, n, .004);
      if (L.mid) { M = surfM(-.16, .5, 1, .012, 0); Gr.addL(M, new T.BoxGeometry(.036, .03, .01), PAL.laton, mat(0, 0, 0), 0); }
    } else {
      strapOn(Gr, -.2, .62, -.1, .04, 1, .045, .008, lea, n, .006); strapOn(Gr, .2, .62, .1, .04, 1, .045, .008, lea, n, .006);
      strapOn(Gr, -.17, .62, -.05, .04, -1, .045, .008, lea, n, .004); strapOn(Gr, .17, .62, .05, .04, -1, .045, .008, lea, n, .004);
      if (L.mid) for (s = -1; s <= 1; s += 2) { M = surfM(s * .19, .56, 1, .014, 0); Gr.addL(M, new T.BoxGeometry(.04, .028, .01), PAL.laton, mat(0, 0, 0), 0); }
    }
    /* bandolera de cartuchos (Fusilero Montado) */
    if (hasGear(S, 'bandolera')) {
      strapOn(Gr, .22, .62, -.2, .03, 1, .06, .007, shade(lea, 1.15), n + 1, .014);
      if (L.mid) for (i = 0; i < (hi ? 11 : 5); i++) { var kk = (i + .5) / (hi ? 11 : 5), bs = surf(lerp(.22, -.2, kk), lerp(.62, .03, kk), 1); var Mb = new T.Matrix4().compose(bs.p.clone().add(bs.n.clone().multiplyScalar(.026)), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), bs.n), new T.Vector3(1, 1, 1)); Gr.addL(Mb, new T.CylinderGeometry(.0075, .0075, .03, 5), PAL.laton, mat(0, 0, 0), 0); }
    }
    /* cartucheras al frente del cinturón */
    var np = hasGear(S, 'cart3') ? 3 : hasGear(S, 'cart2') ? 2 : 0;
    for (s = -1; s <= 1; s += 2) for (i = 0; i < np; i++) {
      var xc = s * (.085 + i * .068), Mp = surfM(xc, .095, 1, .026, s * .04);
      if (hi) { Gr.addL(Mp, rboxGeo(.062, .088, .05, .008, 2), lea, mat(0, 0, 0), .03); Gr.addL(Mp, rboxGeo(.066, .036, .054, .006, 2), shade(lea, 1.1), mat(0, .03, .002), .03); btn(Gr, new T.Matrix4().multiplyMatrices(Mp, mat(0, .03, .026)), PAL.laton, .007); }
      else if (L.mid) Gr.addL(Mp, new T.BoxGeometry(.062, .088, .05), lea, mat(0, 0, 0), 0);
    }
    /* flancos del cinturón: cantimplora, bayoneta, pala, funda, bolsa de pan */
    if (L.mid) buildHipGear(A, S, L, R);
    /* mochila y equipo de la espalda */
    buildPack(A, S, L, R);
  }
  /* cantimplora: cilindro achatado forrado de fieltro, corcho y taza metálica */
  function canteen(A, L, x, y, z, ry, felt) {
    var Gr = A.ch.gear, C = A.ch.cloth, hi = L.hi;
    C.add(new T.CylinderGeometry(.062, .062, .075, hi ? 14 : 8, 1), felt, mat(x, y, z, Math.PI / 2, ry || 0, 0, 1, 1, 1).multiply(mat(0, 0, 0, 0, 0, 0, 1, 1, .78)), .04);
    if (L.mid) { Gr.cyl(.016, .018, .03, 6, 0x8a6a3a, x, y + .074, z, 0, ry || 0, 0, 0); Gr.cyl(.066, .066, .055, hi ? 12 : 7, 0x8a8e90, x, y - .055, z, 0, ry || 0, 0, .02); }
    if (hi) Gr.add(new T.TorusGeometry(.063, .006, 4, 14), shade(felt, .7), mat(x, y, z, 0, 0, 0, 1, 1, 1));
  }
  function buildHipGear(A, S, L, R) {
    var Gr = A.ch.gear, C = A.ch.cloth, hi = L.hi, lea = S.leather, s;
    if (hasGear(S, 'canteen')) { canteen(A, L, -.24, -.12, -.15, 0.0, shade(PAL.lona, .85)); Gr.box(.04, .03, .02, lea, -.24, -.03, -.15); }
    if (hasGear(S, 'bayo')) { Gr.box(.036, .26, .014, 0x6a7074, .31, -.14, .05, -.05, 0, .06); Gr.box(.05, .08, .022, lea, .3, -.04, .05, 0, 0, .06); if (hi) Gr.box(.03, .035, .026, PAL.laton, .31, -.27, .045); }
    if (hasGear(S, 'pala') && !hasGear(S, 'pico')) { Gr.box(.2, .22, .02, lea, .24, -.15, -.15, 0, 0, .1); Gr.cyl(.011, .011, .12, 5, PAL.madera, .27, -.02, -.15, 0, 0, .1, .02); }
    if (hasGear(S, 'pistola')) { Gr.rbox(.06, .13, .09, .01, shade(lea, .85), -.3, -.06, .09, 0, 0, -.06); Gr.box(.054, .035, .092, shade(lea, 1.05), -.3, .01, .09, 0, 0, -.06); if (hi) { Gr.box(.02, .05, .035, 0x2a2018, -.3, .06, .1, 0, 0, -.06); Gr.add(sweep([[-.29, .04, .13], [-.22, .1, .2], [-.1, .2, .222], [0, .42, .215]], .0035, 3, 2), PAL.cueroOsc, new T.Matrix4(), 0); } }
    if (hasGear(S, 'mapas')) { Gr.add(rboxGeo(.2, .24, .035, .008, 2), 0x4a3420, mat(.25, -.1, .06, 0, 0, .12)); Gr.box(.2, .05, .04, 0x3a2414, .25, -.01, .06, 0, 0, .12); if (hi) { Gr.add(sweep([[.3, -.02, .08], [.36, .3, .1], [.2, .62, .02]], .007, 3, 3), lea, new T.Matrix4(), 0); C.box(.15, .02, .03, 0xcfc8a8, .245, -.12, .09, 0, 0, .12); } }
    if (hasGear(S, 'pan')) { C.add(rboxGeo(.22, .2, .08, .012, 2), shade(PAL.lona, 1.0), mat(.24, -.12, -.12, 0, 0, .1)); Gr.box(.22, .06, .09, lea, .24, -.04, -.12, 0, 0, .1); }
    if (hasGear(S, 'herram')) { Gr.cyl(.011, .011, .36, 5, PAL.madera, .3, -.16, .02, .1, 0, .06, .02); Gr.box(.12, .045, .045, 0x4a4e54, .31, .0, .02, 0, 0, .06); if (hi) { Gr.box(.016, .22, .006, PAL.acero, -.31, -.14, .04, 0, 0, .1); Gr.box(.016, .22, .006, PAL.acero, -.31, -.14, .04, 0, 0, -.1); } }
    if (hasGear(S, 'cizalla')) { Gr.box(.012, .26, .006, 0x5a5e62, -.29, -.15, .13, 0, 0, .08); Gr.box(.012, .26, .006, 0x5a5e62, -.29, -.15, .13, 0, 0, -.08); Gr.box(.02, .1, .012, lea, -.29, -.27, .13, 0, 0, 0); }
    if (hasGear(S, 'granadas')) for (s = 0; s < 2; s++) { Gr.cyl(.036, .04, .1, hi ? 8 : 5, 0x4a5240, -.28 - s * .02, -.05, .1 + s * .09, 0, 0, 0, .03); Gr.cyl(.012, .012, .03, 5, PAL.corona, -.28 - s * .02, .02, .1 + s * .09, 0, 0, 0, 0); }
    if (hasGear(S, 'lampara')) { Gr.cyl(.04, .05, .12, 8, PAL.laton, .31, -.07, .17, 0, 0, 0, .02); Gr.cyl(.028, .04, .045, 8, shade(PAL.laton, .7), .31, .005, .17, 0, 0, 0, 0); }
    if (hasGear(S, 'prism') && L.mid) { for (s = -1; s <= 1; s += 2) { Gr.cyl(.026, .03, .1, 7, 0x1a1a1c, .06 * s, .45, .235, Math.PI / 2 - .15, 0, 0, 0); } Gr.box(.1, .03, .05, 0x1a1a1c, 0, .46, .225); if (hi) Gr.add(sweep([[-.06, .47, .23], [-.1, .62, .2], [-.04, .72, .12]], .004, 3, 3), lea, new T.Matrix4(), 0); }
    if (hasGear(S, 'brujula') && hi) { Gr.cyl(.022, .022, .01, 10, PAL.laton, .19, .27, .215, Math.PI / 2, 0, 0, 0); }
    if (hasGear(S, 'estucheMira') && L.mid) { Gr.cyl(.03, .03, .26, 7, shade(lea, 1.1), .3, -.08, -.05, 0, 0, .05, .02); Gr.cyl(.034, .034, .02, 7, PAL.laton, .3, -.21, -.05, 0, 0, .05, 0); }
    if (hasGear(S, 'espuelas')) { /* en las botas */ }
  }
  /* mochila / equipo de la espalda según rol */
  function buildPack(A, S, L, R) {
    var C = A.ch.cloth, Gr = A.ch.gear, hi = L.hi, lea = S.leather, pc = S.packC, p = S.pack, i, s;
    if (!p) return;
    function box(w, h, d, hx, x, y, z, rr, jit) { if (hi) C.rbox(w, h, d, rr || .02, hx, x, y, z, 0, 0, 0, jit); else C.box(w, h, d, hx, x, y, z, 0, 0, 0, jit); }
    function bedroll(ypos, zpos, col, w) {
      var pts = [[-.23, ypos - .42, zpos + .03], [-.26, ypos - .2, zpos], [-.22, ypos, zpos - .02], [0, ypos + .1, zpos - .02], [.22, ypos, zpos - .02], [.26, ypos - .2, zpos], [.23, ypos - .42, zpos + .03]];
      C.add(sweep(pts, .05, hi ? 8 : 5, hi ? 3 : 1), col, new T.Matrix4(), .04);
      if (L.mid) for (i = 0; i < 3; i++) { var bx = [-.26, 0, .26][i], by = [ypos - .2, ypos + .1, ypos - .2][i]; }
      if (hi) { [[-.256, ypos - .26, zpos], [-.236, ypos - .06, zpos - .015], [.236, ypos - .06, zpos - .015], [.256, ypos - .26, zpos]].forEach(function (q, k2) { Gr.add(new T.TorusGeometry(.052, .0065, 4, 10), lea, mat(q[0], q[1], q[2], 0, Math.PI / 2, 0), 0); }); }
    }
    function straps(zb) { for (s = -1; s <= 1; s += 2) { Gr.box(.04, .1, .012, lea, s * .1, .42, zb + .01, 0, 0, 0, 0); if (hi) Gr.box(.036, .02, .016, PAL.laton, s * .1, .44, zb + .012, 0, 0, 0, 0); } }
    if (p === 'linea' || p === 'montado') {
      var zb = -.3;
      box(.4, .36, .16, pc, 0, .26, zb, .022); box(.42, .12, .19, shade(pc, .85), 0, .47, zb, .02); straps(zb - .09);
      if (L.mid) { Gr.cyl(.075, .075, .13, hi ? 10 : 6, 0x7a7e80, 0, .1, zb - .02, 0, 0, Math.PI / 2, 0); }   /* gamela */
      if (S.cuerpo === 'linea' || hasGear(S, 'manta')) bedroll(.66, -.28, shade(PAL.lonaOsc, 1.05));
      if (hasGear(S, 'pala') && hi) { Gr.box(.2, .2, .014, lea, .2, .12, zb - .09, 0, 0, .0); Gr.cyl(.012, .012, .12, 5, PAL.madera, .2, .24, zb - .09, 0, 0, 0, .02); }
    } else if (p === 'radio') {
      box(.44, .52, .22, pc, 0, .33, -.33, .018); Gr.box(.42, .08, .23, shade(pc, .7), 0, .6, -.33, 0, 0, 0, .02);
      if (L.mid) { for (i = 0; i < 3; i++) Gr.cyl(.03, .03, .03, hi ? 10 : 6, 0x1a1a1a, -.12 + i * .12, .4, -.455, Math.PI / 2, 0, 0, 0); Gr.box(.3, .12, .012, 0x8a8a70, 0, .24, -.45, 0, 0, 0, .02); }
      if (hi) { for (i = 0; i < 4; i++) Gr.sph(.012, 5, PAL.laton, -.12 + i * .08, .3, -.462); Gr.box(.34, .012, .012, 0x2a2a2a, 0, .5, -.45); }
      Gr.add(sweep([[.17, .6, -.4], [.17, 1.0, -.44], [.17, 1.45, -.5]], .006, 4, hi ? 3 : 1), 0x222222, new T.Matrix4(), 0);
      Gr.cyl(.02, .02, .06, 6, 0x111111, .17, .62, -.4, 0, 0, 0, 0);
      /* cuerda alpina en vueltas sobre la radio */
      if (L.mid) for (i = 0; i < (hi ? 4 : 2); i++) Gr.add(new T.TorusGeometry(.13, .016, 4, hi ? 18 : 10), 0x8a7a50, mat(0, .67 + i * .028, -.33, Math.PI / 2, 0, 0, 1, 1, .85), .03);
      for (s = -1; s <= 1; s += 2) Gr.box(.05, .5, .012, lea, s * .15, .4, -.215, 0, 0, s * .04);
    } else if (p === 'zapador') {
      box(.52, .5, .2, pc, 0, .3, -.33, .02); box(.5, .1, .2, shade(pc, .8), 0, .6, -.33, .015); straps(-.43);
      /* pala vz.20: mango de madera y hoja en funda de cuero */
      Gr.cyl(.016, .018, .9, 6, PAL.madera, .27, .35, -.46, 0, 0, 0, .03); Gr.box(.2, .26, .014, lea, .27, .86, -.46, 0, 0, 0, .02); if (hi) { Gr.box(.17, .02, .02, PAL.acero, .27, .72, -.46); Gr.box(.17, .22, .006, 0x5a6068, .27, .87, -.472, 0, 0, 0, .04); }
      /* pico de zapador */
      Gr.cyl(.015, .017, .8, 6, PAL.madera, -.27, .38, -.46, 0, 0, 0, .03);
      if (L.mid) Gr.add(sweep([[-.42, .72, -.46], [-.34, .79, -.46], [-.27, .79, -.46], [-.2, .79, -.46], [-.12, .72, -.46]], hi ? .02 : .025, 5, hi ? 3 : 1), 0x4a4e54, new T.Matrix4(), 0.02);
      /* rollo de alambre */
      if (L.mid) for (i = 0; i < (hi ? 3 : 1); i++) Gr.add(new T.TorusGeometry(.12, .012, 4, hi ? 16 : 9), 0x3a3d42, mat(0, .72 + i * .028, -.31, Math.PI / 2, 0, 0, 1, 1, .9), 0);
      /* bolsa de cargas de demolición al flanco */
      if (L.mid) { if (hi) Gr.rbox(.24, .2, .1, .015, 0x4a4a38, -.2, -.1, -.19, 0, 0, 0, .03); else Gr.box(.24, .2, .1, 0x4a4a38, -.2, -.1, -.19); Gr.box(.25, .07, .11, shade(lea, 1.2), -.2, -.02, -.19, 0, 0, 0, .02); }
    } else if (p === 'tirador') {
      box(.34, .32, .15, pc, 0, .27, -.29, .02); box(.36, .1, .17, shade(pc, .85), 0, .46, -.29, .018);
      if (L.mid) { Gr.cyl(.06, .06, .38, hi ? 10 : 6, shade(PAL.lonaOsc, 1.1), 0, .55, -.3, 0, 0, Math.PI / 2, .03); }
      if (hi) { for (s = -1; s <= 1; s += 2) Gr.cyl(.062, .062, .016, 8, lea, s * .1, .55, -.3, 0, 0, Math.PI / 2, 0); }
      straps(-.375);
    } else if (p === 'milicia') {
      box(.36, .3, .14, pc, 0, .22, -.29, .02); box(.38, .1, .16, shade(pc, .8), 0, .38, -.29, .02);
      if (L.mid) { var rp = [[-.2, .62, .02], [-.12, .5, .2], [.0, .34, .245], [.2, .06, .23], [.3, .04, .02], [.25, .08, -.2], [0, .3, -.25], [-.22, .6, -.15]]; C.add(sweep(rp, hi ? .042 : .05, hi ? 7 : 5, hi ? 3 : 1, true), shade(PAL.lonaOsc, 1.15), new T.Matrix4(), .05); }
    } else if (p === 'mapas') {
      box(.3, .26, .1, pc, 0, .26, -.26, .015); Gr.box(.28, .06, .11, lea, 0, .4, -.26, 0, 0, 0, .02); if (L.mid) C.box(.22, .04, .02, 0xcfc8a8, 0, .3, -.33, 0, 0, 0, 0);
      if (hi) Gr.cyl(.03, .03, .3, 6, 0x5a4a38, 0, .5, -.28, 0, 0, Math.PI / 2, 0);
    }
    /* tiras de camuflaje (tirador): hojas de tela cosidas a los hombros y la espalda */
    if (hasGear(S, 'camo') && L.mid) {
      var rr = rng(7), cn = hi ? 16 : 7, cols = [PAL.camoA, PAL.camoB, PAL.camoC];
      for (i = 0; i < cn; i++) {
        var sx = (rr() - .5) * .6, sy = .15 + rr() * .5, sd = rr() < .75 ? -1 : 1, sf = surf(sx, sy, sd), len = .12 + rr() * .14;
        var Mq = new T.Matrix4().compose(sf.p.clone().add(sf.n.clone().multiplyScalar(.012 + (i % 3) * .004)), new T.Quaternion().setFromUnitVectors(_zv, sf.n).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, (rr() - .5) * .5))), new T.Vector3(1, 1, 1));
        C.addL(Mq, new T.PlaneGeometry(.035 + rr() * .02, len, 1, 2), cols[i % 3], mat(0, -len / 2, 0, -.15 + rr() * .1, 0, 0), .08);
        C.addL(Mq, new T.PlaneGeometry(.035, len, 1, 1), cols[(i + 1) % 3], mat(0, -len / 2, 0, -.15 + rr() * .1, Math.PI, 0), .08);
      }
    }
  }

  /* ------------------------------------------------------------------ pelvis, piernas, botas (marco de cada segmento: y hacia arriba, origen en la articulación) */
  function buildPelvis(A, S, L) {
    var C = A.b.cloth, w = 1 + (S.ww - 1) * .5, m = S.cuerpo === 'montado' ? 1.06 : 1;
    C.add(loft([{ c: [0, -.07, 0], a: .262 * w, b: .184 }, { c: [0, .04, 0], a: .272 * w * m, b: .192 }, { c: [0, .14, 0], a: .268 * w, b: .19 }, { c: [0, .2, 0], a: .262 * w, b: .186 }], L.seg, 'y', {}), S.pants, new T.Matrix4(), .04);
  }
  function buildLeg(A, S, L, side, R) {
    var idx = side < 0 ? 'l1' : 'l2', kdx = side < 0 ? 'k1' : 'k2', C = A[idx].cloth, Gr = A[idx].gear, hi = L.hi, ph = R() * 6.28, i, k;
    var mt = S.cuerpo === 'montado', pc = S.pants;
    var th = mt ? [[.05, .142, .152], [-.08, .162, .156], [-.2, .15, .13], [-.32, .108, .112], [-.4, .097, .102]] : [[.05, .13, .143], [-.08, .13, .14], [-.2, .108, .118], [-.32, .099, .106], [-.4, .095, .1]];
    C.add(loft(th.map(function (r) { return { c: [0, r[0], 0], a: r[1], b: r[2] }; }), L.seg, 'y', { fold: function (t, j) { if (!hi) return 0; return j >= 3 ? .018 * Math.sin(t * 5 + ph + j) : .008 * Math.sin(t * 4 + ph); } }), pc, new T.Matrix4(), .045);
    /* bolsillo de cartera del pantalón alpino/zapador en el muslo exterior */
    if ((hasGear(S, 'pantalonBolsillo') || S.cuerpo === 'zapador' || S.cuerpo === 'linea') && L.mid) {
      var ox = side * .118, M = new T.Matrix4().compose(new T.Vector3(ox, -.17, .02), new T.Quaternion().setFromEuler(new T.Euler(0, side * Math.PI / 2, 0)), new T.Vector3(1, 1, 1));
      if (hi) { C.addL(M, rboxGeo(.12, .13, .02, .005, 2), shade(pc, 1.0), mat(0, 0, .006)); C.addL(M, new T.BoxGeometry(.126, .04, .012), shade(pc, .9), mat(0, .05, .02)); btn(Gr, new T.Matrix4().multiplyMatrices(M, mat(0, .034, .027)), PAL.laton, .008); }
      else C.addL(M, new T.BoxGeometry(.12, .13, .02), shade(pc, 1.0), mat(0, 0, .006));
    }
    /* rodillera de cuero (zapador) sobre la espinilla alta */
    if (hasGear(S, 'rodilleras')) { Gr.add(rboxGeo(.15, .13, .05, .02, 2), shade(S.leather, 1.2), mat(0, -.4, .095, .1, 0, 0)); }
    /* ---- pierna inferior (k1/k2) ---- */
    var K = A[kdx], KC = K.cloth, KG = K.gear, ps = S.polaina, bt = S.boots, bc = S.boot, pcol = S.polC || PAL.lonaOsc;
    var cs = [[.0, .097, .102], [-.1, .098, .108], [-.2, .083, .09], [-.3, .07, .077], [-.4, .069, .075]];
    KC.add(loft(cs.map(function (r) { return { c: [0, r[0], 0], a: r[1], b: r[2] }; }), L.seg, 'y', {}), pc, new T.Matrix4(), .04);
    if (bt === 'alta') {   /* bota alta de montar o de oficial hasta bajo la rodilla */
      var bs = [[-.06, .1, .108], [-.14, .102, .114], [-.24, .086, .094], [-.34, .077, .084], [-.4, .073, .08]];
      KG.add(loft(bs.map(function (r) { return { c: [0, r[0], 0], a: r[1], b: r[2] }; }), L.seg, 'y', { capTop: false }), bc, new T.Matrix4(), .03);
      if (hi) { KG.add(new T.TorusGeometry(.104, .008, 4, 18), shade(bc, 1.4), mat(0, -.06, .003, Math.PI / 2, 0, 0, 1, 1, 1.08)); for (k = 0; k < 3; k++) KG.box(.05, .006, .004, shade(bc, .6), 0, -.12 - k * .08, -.1 + 0 * k, 0, 0, 0, 0); }
      if (L.mid) KG.add(rboxGeo(.07, .09, .02, .006, 2), shade(bc, 1.35), mat(0, -.075, .114));   /* lengüeta de tiro */
    } else if (ps === 'vendas') {   /* vendas de paño enrolladas en espiral (puttees) */
      if (hi) { var pts = [], turns = 9, np = turns * 6; for (i = 0; i <= np; i++) { var t = i / np, y = lerp(-.355, -.1, t), rr = lerp(.077, .098, t) + .008; pts.push([Math.cos(t * turns * 6.283) * (rr * 1.0), y, Math.sin(t * turns * 6.283) * rr * 1.07]); } KC.add(sweep(pts, .0125, 4, 1), shade(pcol, .92), new T.Matrix4(), .06); }
      else KC.add(loft([{ c: [0, -.1, 0], a: .108, b: .114 }, { c: [0, -.2, 0], a: .093, b: .1 }, { c: [0, -.36, 0], a: .082, b: .088 }], L.seg, 'y', { capTop: false }), pcol, new T.Matrix4(), .05);
      if (L.mid) KG.add(new T.TorusGeometry(.085, .006, 4, hi ? 16 : 8), shade(pcol, .6), mat(0, -.36, 0, Math.PI / 2, 0, 0, 1, 1, 1.07));
    } else if (ps === 'lona') {   /* polaina de lona con botones laterales y correas */
      var gs = [[-.1, .108, .114], [-.2, .093, .1], [-.36, .083, .088]];
      KC.add(loft(gs.map(function (r) { return { c: [0, r[0], 0], a: r[1] + .004, b: r[2] + .004 }; }), L.seg, 'y', { capTop: false, fold: function (t, j) { return hi ? .01 * Math.sin(t * 6 + ph) * (j === 1 ? 1 : .3) : 0; } }), pcol, new T.Matrix4(), .05);
      if (hi) { for (i = 0; i < 6; i++) { var yy = -.13 - i * .038, rx = ((yy + .1) / -.26) * -.02; btn(KG, new T.Matrix4().compose(new T.Vector3(side * (.1 - i * .004), yy, .0), new T.Quaternion().setFromEuler(new T.Euler(0, side * Math.PI / 2, 0)), new T.Vector3(1, 1, 1)), PAL.laton, .007); } KG.add(new T.TorusGeometry(.094, .008, 4, 18), S.leather, mat(0, -.16, 0, Math.PI / 2, 0, 0, 1, 1, 1.07)); KG.add(new T.TorusGeometry(.086, .008, 4, 18), S.leather, mat(0, -.3, 0, Math.PI / 2, 0, 0, 1, 1, 1.07)); }
    } else if (L.mid) {   /* caña baja de cuero */
      KG.add(loft([{ c: [0, -.25, 0], a: .076, b: .083 }, { c: [0, -.4, 0], a: .076, b: .082 }], L.seg, 'y', { capTop: false }), bc, new T.Matrix4(), .03);
    }
    /* ---- bota: caña + pie ---- */
    var shaft = bt === 'alta' ? null : [[-.22, .078, .086], [-.31, .08, .088], [-.37, .08, .09]];
    if (shaft) KG.add(loft(shaft.map(function (r) { return { c: [0, r[0], 0], a: r[1], b: r[2] }; }), L.seg, 'y', { capTop: false }), bc, new T.Matrix4(), .03);
    var foot = [{ c: [0, -.34, -.098], a: .066, b: .08 }, { c: [0, -.355, -.04], a: .075, b: .088 }, { c: [0, -.372, .06], a: .084, b: .066 }, { c: [0, -.388, .16], a: .09, b: .05 }, { c: [0, -.397, .24], a: .078, b: .037 }, { c: [0, -.404, .285], a: .05, b: .026 }];
    foot.forEach(function (f) { f.e = 2.4; });
    KG.add(loft(foot, L.seg > 14 ? 14 : 8, 'z', { capTop: true, capBottom: true }), bc, new T.Matrix4(), .03);
    var sole = [{ c: [0, -.43, -.106], a: .07, b: .014, e: 4 }, { c: [0, -.432, .0], a: .08, b: .012, e: 4 }, { c: [0, -.432, .15], a: .092, b: .012, e: 4 }, { c: [0, -.43, .265], a: .078, b: .012, e: 4 }, { c: [0, -.428, .295], a: .045, b: .012, e: 4 }];
    KG.add(loft(sole, L.seg > 14 ? 14 : 8, 'z', { capTop: true, capBottom: true }), 0x0e0a08, new T.Matrix4(), .02);
    if (L.mid) KG.box(.13, .03, .07, 0x0a0806, 0, -.414, -.065, 0, 0, 0, .02);   /* tacón */
    if (hi) {
      KG.add(rboxGeo(.07, .016, .1, .006, 2), shade(bc, 1.2), mat(0, -.376, .08, -.25, 0, 0));   /* lengüeta */
      for (i = 0; i < 5; i++) { for (k = -1; k <= 1; k += 2) KG.sph(.0042, 4, PAL.laton, k * .026, -.372 - i * .006 + .006 * (4 - i) * 0 - .0, .02 + i * .033); }
      KG.box(.18, .012, .12, shade(bc, .5), 0, -.424, .08, 0, 0, 0, 0);
    }
    if (hasGear(S, 'espuelas') && L.mid) { KG.cyl(.012, .012, .05, 5, PAL.acero, 0, -.37, -.12, 0, 0, Math.PI / 2, 0); KG.cyl(.018, .018, .006, hi ? 10 : 6, PAL.acero, 0, -.37, -.155, 0, 0, Math.PI / 2, 0); }
    /* barro en piernas y botas: sube desde el suelo */
    var mud = S.wear === 'barro' ? .8 : S.wear === 'usado' ? .35 : .05;
    K.cloth.mud(-.12, -.44, mud, S.id.length * 7, PAL.barro); K.gear.mud(-.22, -.44, mud * 1.05, 3, 0x4a3c2a);
  }

  /* ------------------------------------------------------------------ brazos (aR/aL, eR/eL) */
  function buildArm(A, S, L, side, R) {
    var ad = side < 0 ? 'aR' : 'aL', ed = side < 0 ? 'eR' : 'eL', hi = L.hi, ph = R() * 6.28, i, coat = S.coat;
    var U = A[ad], F = A[ed], out = side;    /* hacia afuera: x * side */
    var us = [[.085, .098, .108], [.0, .108, .115], [-.1, .098, .103], [-.2, .09, .096], [-.3, .086, .091], [-.375, .083, .088]];
    U.cloth.add(loft(us.map(function (r, j) { return { c: [-side * (j === 0 ? .045 : j === 1 ? .035 : j === 2 ? .014 : 0), r[0], 0], a: r[1] * (j < 2 ? 1.1 : 1), b: r[2] * (j < 2 ? 1.06 : 1) }; }), L.seg > 14 ? 16 : 9, 'y', { capTop: true, fold: function (t, j) { return hi ? .012 * Math.sin(t * 4 + ph + j) * (j >= 4 ? 1.4 : .5) : 0; } }), coat, new T.Matrix4(), .045);
    var fs = [[.0, .088, .09], [-.1, .081, .083], [-.22, .07, .073], [-.34, .062, .064], [-.395, .06, .062]];
    F.cloth.add(loft(fs.map(function (r) { return { c: [0, r[0], 0], a: r[1], b: r[2] }; }), L.seg > 14 ? 16 : 9, 'y', { fold: function (t, j) { return hi && j <= 1 ? .016 * Math.sin(t * 5 + ph) : 0; } }), coat, new T.Matrix4(), .045);
    /* puño de la bocamanga con botón y vivo */
    var cuff = shade(coat, .8);
    F.cloth.add(loft([{ c: [0, -.33, 0], a: .066, b: .068 }, { c: [0, -.41, 0], a: .064, b: .066 }], L.seg > 14 ? 16 : 9, 'y', { capTop: false }), cuff, new T.Matrix4(), .03);
    if (S.vivos && L.mid) F.gear.add(new T.TorusGeometry(.066, .0045, 4, hi ? 16 : 8), S.vivos, mat(0, -.33, 0, Math.PI / 2, 0, 0, 1, 1, 1.03));
    if (hi) { btn(F.gear, new T.Matrix4().compose(new T.Vector3(0, -.37, .067), new T.Quaternion(), new T.Vector3(1, 1, 1)), PAL.laton, .008); F.cloth.add(new T.TorusGeometry(.081, .005, 4, 16), shade(coat, .7), mat(0, -.01, 0, Math.PI / 2, 0, 0, 1, 1, 1.03), 0); }
    /* parche de codo de cuero */
    if (hasGear(S, 'codos') && L.mid) { if (hi) F.gear.add(rboxGeo(.11, .13, .022, .01, 2), shade(S.leather, 1.15), mat(0, -.05, -.082, .1, 0, 0)); else F.gear.box(.11, .13, .022, shade(S.leather, 1.15), 0, -.05, -.082); }
    /* distintivos de manga: región (brazo izquierdo) y galones de rango (ambas mangas) */
    var reg = REGIONS[S.region] || REGIONS.coronas;
    if (side > 0 && L.mid) {
      var Mp = new T.Matrix4().compose(new T.Vector3(.103, -.1, 0), new T.Quaternion().setFromEuler(new T.Euler(0, Math.PI / 2, 0)), new T.Vector3(1, 1, 1));
      U.cloth.addL(Mp, new T.ShapeGeometry(shieldShape(1.45), 3), shade(coat, .7), mat(0, 0, .0), 0);
      U.gear.addL(Mp, hi ? new T.ExtrudeGeometry(shieldShape(1.25), { depth: .003, bevelEnabled: false, curveSegments: 3 }) : new T.ShapeGeometry(shieldShape(1.25), 2), reg.col, mat(0, .001, .0015), 0);
      if (hi) regionSym(U.gear, Mp, reg);
    }
    if (S.rango.t === 'galon' && L.mid) {
      for (i = 0; i < S.rango.n; i++) {
        var Mg = new T.Matrix4().compose(new T.Vector3(side * .099, -.17 - i * .028, 0), new T.Quaternion().setFromEuler(new T.Euler(0, side * Math.PI / 2, 0)), new T.Vector3(1, 1, 1));
        U.gear.addL(Mg, chevGeo(hi), S.pipe, mat(0, 0, .0), 0);
      }
    }
    /* brazalete amarillo de la Milicia Territorial con la insignia de su región */
    if (hasGear(S, 'brazalete') && side < 0 && L.mid) {
      U.cloth.add(loft([{ c: [0, -.1, 0], a: .108, b: .114 }, { c: [0, -.2, 0], a: .099, b: .105 }], L.seg > 14 ? 16 : 9, 'y', { capTop: false }), reg.col, new T.Matrix4(), .03);
      if (hi) U.gear.add(new T.TorusGeometry(.108, .004, 4, 16), PAL.corona, mat(0, -.1, 0, Math.PI / 2, 0, 0, 1, 1, 1.06));
    }
    /* remiendos cosidos (Milicia) */
    if (hasGear(S, 'remiendos') && L.mid) { F.cloth.box(.09, .08, .018, shade(coat, 1.15), 0, -.13, .074, 0, 0, side * .15, .02); if (hi) F.gear.box(.1, .004, .02, 0x2a2a2a, 0, -.168, .078, 0, 0, side * .15, 0); }
  }
  function chevGeo(hi) { var s = new T.Shape(); s.moveTo(-.034, 0); s.lineTo(0, .022); s.lineTo(.034, 0); s.lineTo(.034, -.01); s.lineTo(0, .012); s.lineTo(-.034, -.01); s.closePath(); return hi ? new T.ExtrudeGeometry(s, { depth: .003, bevelEnabled: false }) : new T.ShapeGeometry(s); }
  function regionSym(Acc_, M0, reg) {
    var c2 = reg.col2, sym = reg.sym, g;
    if (sym === 'corona') g = new T.ExtrudeGeometry(crown4(1.3), { depth: .0025, bevelEnabled: false });
    else if (sym === 'pino') g = new T.ExtrudeGeometry(polyShape([[0, .02], [.013, -.002], [.006, -.002], [.016, -.02], [.003, -.02], [.003, -.028], [-.003, -.028], [-.003, -.02], [-.016, -.02], [-.006, -.002], [-.013, -.002]]), { depth: .0025, bevelEnabled: false });
    else if (sym === 'torre') g = new T.ExtrudeGeometry(polyShape([[-.012, -.02], [.012, -.02], [.012, .004], [.016, .004], [.016, .018], [.009, .018], [.009, .012], [.003, .012], [.003, .018], [-.003, .018], [-.003, .012], [-.009, .012], [-.009, .018], [-.016, .018], [-.016, .004], [-.012, .004]]), { depth: .0025, bevelEnabled: false });
    else if (sym === 'meseta') g = new T.ExtrudeGeometry(polyShape([[-.018, -.014], [.018, -.014], [.018, -.002], [.012, .004], [-.012, .004], [-.018, -.002]]), { depth: .0025, bevelEnabled: false });
    else g = new T.ExtrudeGeometry(polyShape([[-.018, .004], [-.009, .012], [0, .004], [.009, -.004], [.018, .004], [.018, -.002], [.009, -.01], [0, -.002], [-.009, .006], [-.018, -.002]]), { depth: .0025, bevelEnabled: false });
    Acc_.addL(M0, g, c2, mat(0, 0, .0042), 0);
  }

  /* ------------------------------------------------------------------ MANO: palma, dedos y pulgar (marco de mR/mL: origen en el centro de la palma, y hacia el codo)
     Cadena de cada dedo en el plano XY: sale del nudillo hacia -y y se enrosca hacia la palma (+q); q = +1 mano derecha, -1 mano izquierda.
     POSES: curl = [MCF, IFP, IFD] en radianes por dedo; pulgar [CMC, MCP]; spread en z. */
  var HPOSE = {
    fist: { f: [[1.35, 1.7, 1.1], [1.4, 1.75, 1.1], [1.45, 1.75, 1.05], [1.5, 1.7, 1.0]], t: [.55, .8, .6], sp: 0 },
    grip: { f: [[1.0, 1.35, .9], [1.1, 1.45, .95], [1.2, 1.5, .95], [1.25, 1.5, .9]], t: [.4, .45, .4], sp: .02 },
    relax: { f: [[.35, .5, .3], [.42, .6, .35], [.5, .7, .4], [.58, .8, .45]], t: [.12, .15, .1], sp: .05 },
    open: { f: [[.05, .05, .03], [.04, .04, .03], [.04, .05, .03], [.06, .05, .03]], t: [-.35, -.05, 0], sp: .16 },
    point: { f: [[.04, .03, .02], [1.35, 1.7, 1.1], [1.4, 1.75, 1.1], [1.45, 1.7, 1.0]], t: [.45, .6, .5], sp: .03 }
  };
  /* geometría de una mano. glove: tiene puño largo. Devuelve BufferGeometry con colores blancos (el material pone el color) */
  function handGeo(side, pose, L, glove) {
    var A = new Acc(), q = -side, hi = L.hi, P = HPOSE[pose] || HPOSE.relax, i, k, W = 0xffffff;
    A.dens = 6;
    var px = -q * .046, pw = .09, ph = .084, pt = .04;
    /* palma + dorso */
    if (hi) A.add(rboxGeo(pt, ph, pw, .012, 3), W, mat(px, .02, 0), .02); else if (L.mid) A.add(rboxGeo(pt, ph, pw, .01, 1), W, mat(px, .02, 0), .02); else A.box(pt, ph, pw, W, px, .02, 0, 0, 0, 0, 0);
    /* eminencia del pulgar */
    if (L.mid) A.add(new T.SphereGeometry(.026, hi ? 8 : 5, hi ? 6 : 4), W, mat(px + q * .004, .012, .03, 0, 0, 0, .7, 1.05, 1.0), .02);
    /* muñeca / puño del guante */
    A.add(new T.CylinderGeometry(glove ? .052 : .04, glove ? .056 : .043, glove ? .09 : .05, hi ? 12 : 7, 1), W, mat(px * .6, glove ? .105 : .085, 0, 0, 0, 0, 1, 1, 1), .02);
    /* dedos */
    var zk = [.032, .0105, -.0105, -.0295], ls = [1, 1.08, 1, .82], rad = [.0118, .0122, .0116, .0102], seg = hi ? 5 : 4;
    for (i = 0; i < 4; i++) {
      var lens = [.044 * ls[i], .03 * ls[i], .024 * ls[i]], cv = P.f[i], pos = new T.Vector3(px, -.019, zk[i] + P.sp * (i - 1.5) * -.6), ang = 0, pts = [pos.clone()], rd = [rad[i]];
      for (k = 0; k < 3; k++) {
        ang += cv[k]; var d = new T.Vector3(q * Math.sin(ang), -Math.cos(ang), 0), sub = hi ? 2 : 1, kk;
        for (kk = 1; kk <= sub; kk++) { pts.push(pos.clone().add(d.clone().multiplyScalar(lens[k] * kk / sub))); rd.push(rad[i] * (1 - .13 * (k + kk / sub))); }
        pos.add(d.clone().multiplyScalar(lens[k]));
      }
      if (L.mid) { var rr = rd.slice(); A.add(sweep(pts.map(function (p) { return [p.x, p.y, p.z]; }), function (t) { var f = t * (rr.length - 1), j2 = Math.min(rr.length - 2, Math.floor(f)); return lerp(rr[j2], rr[j2 + 1], f - j2) * (t > .96 ? .6 : 1); }, seg, 1), W, new T.Matrix4(), .02); }
      else { var pa0 = pts[0], pb = pts[pts.length - 1]; A.add(new T.BoxGeometry(.022, .05, .021), W, mat(lerp(pa0.x, pb.x, .5), lerp(pa0.y, pb.y, .5), pa0.z, 0, 0, q * ang * .4)); }
    }
    /* pulgar: sale del lado delantero (+z) y se cierra sobre los dedos */
    var tp = new T.Vector3(px + q * .004, .018, .04), tl = [.036, .03, .024], tang = P.t, tdir0 = new T.Vector3(q * .1, -.35, .93).normalize(), tpts = [tp.clone()], pos2 = tp.clone(), d2;
    for (k = 0; k < 3; k++) {
      var rot = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -q * tang[k]), rot2 = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -tang[k] * .9);
      tdir0.applyQuaternion(rot).applyQuaternion(rot2); pos2.add(tdir0.clone().multiplyScalar(tl[k])); tpts.push(pos2.clone());
    }
    if (L.mid) A.add(sweep(tpts.map(function (p) { return [p.x, p.y, p.z]; }), function (t) { return .0135 * (1 - .22 * t) * (t > .96 ? .6 : 1); }, seg, hi ? 2 : 1), W, new T.Matrix4(), .02);
    else A.box(.024, .05, .024, W, tpts[1].x, tpts[1].y, tpts[1].z, 0, 0, 0, 0);
    var gg = A.geo(); gg.scale(1.3, 1.3, 1.3); return gg;
  }
  var HAND_CACHE = {};
  function handGeoCached(side, pose, lod, glove) { var key = side + pose + lod + (glove ? 'g' : 's'); return HAND_CACHE[key] || (HAND_CACHE[key] = handGeo(side, pose, LV[lod], glove)); }

  /* ------------------------------------------------------------------ cabeza (sólo para make(): upgradeMk conserva la cabeza de mkSoldier) y gorras */
  function buildHead(S, L, R) {
    var A = new Acc(), sk = S.skin, hr = S.hair, hi = L.hi, seg = hi ? 20 : L.mid ? 12 : 8;
    var sc = [[.0, .05, .06, .03], [.05, .1, .115, .02], [.13, .15, .155, .0], [.24, .165, .17, -.004], [.31, .145, .15, -.006], [.345, .085, .09, -.004], [.36, .02, .02, -.004]];
    A.add(loft(sc.map(function (r) { return { c: [0, r[0], r[3]], a: r[1], b: r[2] }; }), seg, 'y', { capTop: true, capBottom: true }), sk, new T.Matrix4(), .02);
    A.box(.044, .075, .06, shade(sk, .95), 0, .13, .178, -.2, 0, 0, 0);                  /* nariz */
    if (L.mid) { for (var s = -1; s <= 1; s += 2) { A.sph(.04, 6, shade(sk, .95), s * .165, .16, -.005, .45, 1.1, .9); A.box(.052, .016, .014, 0x1a1208, s * .075, .205, .158, 0, 0, 0, 0); A.box(.026, .014, .012, 0xe8e0d0, s * .075, .185, .16, 0, 0, 0, 0); A.box(.075, .014, .02, hr, s * .075, .225, .165, 0, 0, s * .1, 0); } A.box(.09, .01, .014, 0x5a2a20, 0, .062, .165, 0, 0, 0, 0); }
    if (hr) { var hs = [[.2, .172, .178, -.004], [.28, .172, .175, -.01], [.335, .14, .146, -.012], [.358, .05, .05, -.01]]; A.add(loft(hs.map(function (r) { return { c: [0, r[0], r[3]], a: r[1] + .004, b: r[2] + .004 }; }), seg, 'y', { capTop: true }), hr, new T.Matrix4(), .1); A.box(.3, .13, .06, hr, 0, .22, -.14, 0, 0, 0, .1); }
    if (S.id === 'keller' && L.mid) A.box(.17, .035, .035, 0x5a3a20, 0, .09, .175, 0, 0, 0, 0);
    if (S.id === 'kryger' && L.mid) A.box(.28, .12, .07, 0x6e5a36, 0, .035, .15, 0, 0, 0, .1);
    return A;
  }
  function buildCap(S, L, R) {
    var A = new Acc(), c = S.capC || PAL.piedra, hi = L.hi, seg = hi ? 22 : L.mid ? 14 : 8;
    if (S.cap === 'plato') {   /* gorra de plato del Estado Mayor: banda plata, plato recto, visera de cuero */
      var cs = [{ c: [0, .27, 0], a: .182, b: .186 }, { c: [0, .31, 0], a: .19, b: .194 }, { c: [0, .355, 0], a: .222, b: .225 }, { c: [0, .385, 0], a: .24, b: .242 }, { c: [0, .392, 0], a: .0, b: .0 }];
      A.add(loft(cs.slice(0, 4), seg, 'y', { capTop: true }), c, new T.Matrix4(), .03);
      A.add(loft([{ c: [0, .27, 0], a: .196, b: .2 }, { c: [0, .32, 0], a: .204, b: .208 }], seg, 'y', {}), PAL.plata, new T.Matrix4(), .02);
      if (L.mid) { A.add(new T.TorusGeometry(.238, .005, 4, hi ? 24 : 12), shade(c, 1.4), mat(0, .386, 0, Math.PI / 2, 0, 0, 1, 1, 1.02)); }
      var vs = new T.Shape(); vs.moveTo(-.11, 0); vs.quadraticCurveTo(0, .13, .11, 0); vs.lineTo(.09, -.012); vs.lineTo(-.09, -.012); vs.closePath();
      A.add(new T.ExtrudeGeometry(vs, { depth: .008, bevelEnabled: false, curveSegments: 4 }), 0x14100c, mat(0, .268, .185, Math.PI / 2 - .35, 0, 0), 0);
      if (L.mid) { var Mb = mat(0, .318, .196, -.04, 0, 0); A.add(new T.ExtrudeGeometry(shieldShape(1.4), { depth: .004, bevelEnabled: false }), PAL.plata, Mb, 0); A.add(new T.ExtrudeGeometry(crown4(1.5), { depth: .004, bevelEnabled: false }), PAL.corona, mat(0, .3, .2, -.04, 0, 0), 0); }
    } else {   /* gorra de lana de la Milicia: copa blanda, visera corta y escarapela */
      var ws = [{ c: [0, .25, 0], a: .184, b: .188 }, { c: [0, .31, 0], a: .196, b: .2 }, { c: [0, .375, -.008], a: .19, b: .2 }, { c: [0, .415, -.02], a: .15, b: .17 }, { c: [0, .43, -.03], a: .06, b: .08 }];
      A.add(loft(ws, seg, 'y', { capTop: true, fold: function (t, j) { return hi ? .01 * Math.sin(t * 5 + j) : 0; } }), c, new T.Matrix4(), .08);
      var vs2 = new T.Shape(); vs2.moveTo(-.1, 0); vs2.quadraticCurveTo(0, .09, .1, 0); vs2.lineTo(.08, -.01); vs2.lineTo(-.08, -.01); vs2.closePath();
      A.add(new T.ExtrudeGeometry(vs2, { depth: .008, bevelEnabled: false, curveSegments: 3 }), shade(c, .6), mat(0, .262, .185, Math.PI / 2 - .5, 0, 0), 0);
      if (L.mid) { A.cyl(.024, .024, .006, 8, PAL.corona, 0, .32, .2, Math.PI / 2 - .08, 0, 0, 0); A.cyl(.012, .012, .008, 8, shade(PAL.corona, .6), 0, .32, .203, Math.PI / 2 - .08, 0, 0, 0); }
      if (hi) A.sph(.014, 5, shade(c, 1.3), 0, .43, -.03);
    }
    return A;
  }

  /* ------------------------------------------------------------------ texturas de paño (canvas): trama de sarga, costuras, desgaste, remiendos y barro */
  function mkNoise(seed, g) {
    var r = rng(seed), a = new Float32Array(g * g), i; for (i = 0; i < a.length; i++) a[i] = r();
    return function (x, y) {
      var fx = x * g, fy = y * g, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      var x0 = ((ix % g) + g) % g, x1 = (x0 + 1) % g, y0 = ((iy % g) + g) % g, y1 = (y0 + 1) % g;
      return (a[y0 * g + x0] * (1 - tx) + a[y0 * g + x1] * tx) * (1 - ty) + (a[y1 * g + x0] * (1 - tx) + a[y1 * g + x1] * tx) * ty;
    };
  }
  function mkCanvas(n) { if (!hasDoc()) return null; var c = document.createElement('canvas'); c.width = c.height = n; return c; }
  var WEAR = { limpio: { wear: .1, mud: 0, stain: .05, patch: 0, seed: 5 }, usado: { wear: .38, mud: .12, stain: .22, patch: 2, seed: 9 }, barro: { wear: .55, mud: .55, stain: .4, patch: 3, seed: 13 } };
  function paintCloth(variant, N) {
    var cfg = WEAR[variant] || WEAR.usado, cv = mkCanvas(N), cn = mkCanvas(N), cr = mkCanvas(N); if (!cv || !cn || !cr) return null;
    var cx = cv.getContext('2d'), nx = cn.getContext('2d'), rx = cr.getContext('2d'), r = rng(cfg.seed), S = cfg.seed;
    var nA = mkNoise(S + 1, 4), nB = mkNoise(S + 2, 11), nC = mkNoise(S + 3, 37), nM = mkNoise(S + 4, 6), nW = mkNoise(S + 5, 9);
    var img = cx.createImageData(N, N), H = new Float32Array(N * N), RG = new Float32Array(N * N), P = Math.max(4, Math.round(N / 40)), x, y;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var u = (x + .5) / N, v = (y + .5) / N, low = nA(u, v), mid = nB(u, v), fine = nC(u, v);
      var d = ((x + y) % P) / P, rid = Math.abs(d - .5) * 2, wx = Math.sin(x / P * 12.566) * .5 + .5, wy = Math.sin(y / P * 12.566) * .5 + .5, nz = r() - .5;
      var h = .55 * rid + .22 * wx * wy + .18 * nz + .1 * fine; H[y * N + x] = h;
      var lum = .86 + (low - .5) * .16 + (mid - .5) * .12 + (fine - .5) * .06 + (h - .5) * .16 + nz * .04;
      var wearM = sstep(.58, .78, nW(u, v) + (mid - .5) * .35) * cfg.wear;       /* zonas desteñidas */
      lum += wearM * .14; var rough = .86 - wearM * .12 + (fine - .5) * .08;
      var stain = sstep(.62, .82, nB(u + .31, v + .67)) * cfg.stain; lum *= 1 - .34 * stain; rough += stain * .06;
      var cr_ = lum, cg = lum * .985, cb = lum * .95;
      var mud = sstep(.5, .74, nM(u + .5, v + .2) + (fine - .5) * .35) * cfg.mud;
      if (mud > 0) { cr_ = lerp(cr_, .60, mud); cg = lerp(cg, .47, mud); cb = lerp(cb, .33, mud); rough += mud * .1; }
      var o = (y * N + x) * 4; img.data[o] = clamp(cr_, 0, 1) * 255; img.data[o + 1] = clamp(cg, 0, 1) * 255; img.data[o + 2] = clamp(cb, 0, 1) * 255; img.data[o + 3] = 255; RG[y * N + x] = clamp(rough, .5, 1);
    }
    cx.putImageData(img, 0, 0);
    /* remiendos cosidos y costuras: rectángulos de paño de otro tono con puntada */
    var q, np = cfg.patch;
    for (q = 0; q < np; q++) {
      var pw = N * (.1 + r() * .08), ph = N * (.08 + r() * .08), px = r() * (N - pw), py = r() * (N - ph), tone = .78 + r() * .3;
      cx.fillStyle = 'rgba(' + ((tone * 235) | 0) + ',' + ((tone * 232) | 0) + ',' + ((tone * 222) | 0) + ',.92)'; cx.fillRect(px, py, pw, ph);
      cx.strokeStyle = 'rgba(30,26,20,.6)'; cx.lineWidth = 1; cx.setLineDash([3, 2]); cx.strokeRect(px + 2, py + 2, pw - 4, ph - 4); cx.setLineDash([]);
      var yy, xx; for (yy = py; yy < py + ph; yy++) for (xx = px | 0; xx < px + pw; xx += 1) H[(yy | 0) * N + (xx | 0)] += .06;
    }
    var stitch = 3 + (r() * 3 | 0);
    for (q = 0; q < stitch; q++) { var sy = r() * N; cx.strokeStyle = 'rgba(22,20,16,.45)'; cx.lineWidth = 1; cx.setLineDash([4, 3]); cx.beginPath(); cx.moveTo(0, sy); cx.lineTo(N, sy + (r() - .5) * 3); cx.stroke(); cx.setLineDash([]); }
    var ni = nx.createImageData(N, N), ri = rx.createImageData(N, N), K = 3.2;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var xm = H[y * N + (x + N - 1) % N], xp = H[y * N + (x + 1) % N], ym = H[((y + N - 1) % N) * N + x], yp = H[((y + 1) % N) * N + x];
      var ax = -(xp - xm) * K, ay = (yp - ym) * K, il = 1 / Math.hypot(ax, ay, 1), o2 = (y * N + x) * 4;
      ni.data[o2] = (ax * il * .5 + .5) * 255; ni.data[o2 + 1] = (ay * il * .5 + .5) * 255; ni.data[o2 + 2] = (il * .5 + .5) * 255; ni.data[o2 + 3] = 255;
      var rg = clamp(RG[y * N + x], .1, 1) * 255; ri.data[o2] = ri.data[o2 + 1] = ri.data[o2 + 2] = rg; ri.data[o2 + 3] = 255;
    }
    nx.putImageData(ni, 0, 0); rx.putImageData(ri, 0, 0);
    function tex(c) { var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }
    return { map: tex(cv), normal: tex(cn), rough: tex(cr) };
  }

  /* ------------------------------------------------------------------ cachés y materiales */
  var C = { geo: {}, tex: {}, mat: {}, hand: {}, flag: {} };
  function texFor(w) { if (!(w in C.tex)) { try { C.tex[w] = paintCloth(w, PU.texSize || 256); } catch (e) { C.tex[w] = null; } } return C.tex[w]; }
  function baseMats(lod, wear) {
    var key = lod + ':' + wear; if (C.mat[key]) return C.mat[key];
    var t = lod === 'lo' ? null : texFor(wear), cloth, gear;
    if (lod === 'hi') {
      cloth = new T.MeshStandardMaterial({ map: t && t.map, normalMap: t && t.normal, roughnessMap: t && t.rough, roughness: 1, metalness: 0, vertexColors: true });
      if (cloth.normalScale) cloth.normalScale.set(.9, .9); cloth.color.setScalar(1.12);
      gear = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .2 });
    } else if (lod === 'mid') { cloth = new T.MeshLambertMaterial({ map: t && t.map, vertexColors: true }); cloth.color.setScalar(1.12); gear = new T.MeshLambertMaterial({ vertexColors: true }); }
    else { cloth = gear = new T.MeshLambertMaterial({ vertexColors: true }); }
    return (C.mat[key] = { cloth: cloth, gear: gear });
  }
  function ownMats(m, tint, list) {
    var cl = m.cloth.clone(), ge = m.gear === m.cloth ? cl : m.gear.clone(); if (tint) { cl.color.multiply(tint); if (ge !== cl) ge.color.multiply(tint); }
    list.push(cl); if (ge !== cl) list.push(ge); return { cloth: cl, gear: ge };
  }
  /* material de la mano: color único (piel o guante) */
  function handMat(lod, hex, glove) {
    var m = lod === 'hi' ? new T.MeshStandardMaterial({ color: hex, roughness: glove ? .6 : .72, metalness: 0 }) : new T.MeshLambertMaterial({ color: hex });
    return m;
  }

  /* ------------------------------------------------------------------ armado de las mallas de un rol */
  var JOINTS = ['l1', 'l2', 'k1', 'k2', 'b', 'ch', 'aR', 'aL', 'eR', 'eL'];
  function variantSpec(S, bucket) {
    if (!bucket) return S;
    var o = {}, k; for (k in S) o[k] = S[k];
    var f = [1, .94, 1.07][bucket % 3], f2 = [1, 1.06, .93][bucket % 3];
    o.coat = shade(S.coat, f); o.pants = shade(S.pants, f2); o.ww = S.ww * [1, .97, 1.03][bucket % 3]; o.polC = S.polC ? shade(S.polC, f2) : S.polC;
    if (bucket === 2 && S.gear.indexOf('pan') >= 0) o.gear = S.gear.filter(function (g) { return g !== 'pan'; });
    return o;
  }
  function buildSet(role, bucket, lod) {
    var key = 'g:' + role + ':' + bucket + ':' + lod; if (C.geo[key]) return C.geo[key];
    var S = variantSpec(ROLES[role], bucket), L = LV[lod], R = rng(role.length * 131 + bucket * 977 + 17), A = {}, j;
    JOINTS.forEach(function (n) { A[n] = { cloth: new Acc(), gear: new Acc() }; });
    buildPelvis(A, S, L); buildTorso(A, S, L, R); buildLeg(A, S, L, -1, R); buildLeg(A, S, L, 1, R); buildArm(A, S, L, -1, R); buildArm(A, S, L, 1, R);
    /* desgaste por suciedad en el faldón y las mangas */
    if (S.wear !== 'limpio') { A.ch.cloth.mud(-.0, -.16, S.wear === 'barro' ? .5 : .2, 5, PAL.barro); A.eR.cloth.mud(-.1, -.42, S.wear === 'barro' ? .35 : .12, 8); A.eL.cloth.mud(-.1, -.42, S.wear === 'barro' ? .35 : .12, 9); }
    var out = { verts: 0 };
    JOINTS.forEach(function (n) {
      var c = A[n].cloth, g = A[n].gear;
      if (lod === 'lo') { var m = new Acc().merge(c).merge(g); out[n] = { cloth: null, gear: m.geo() }; } else out[n] = { cloth: c.geo(), gear: g.geo() };
      out.verts += c.count() + g.count();
    });
    var cap = S.cap ? buildCap(S, L, R) : null; out.cap = cap ? cap.geo() : null; if (cap) out.verts += cap.count();
    return (C.geo[key] = out);
  }
  function headSet(role, lod) { var key = 'h:' + role + ':' + lod; if (C.geo[key]) return C.geo[key]; var A = buildHead(ROLES[role], LV[lod], rng(5)); return (C.geo[key] = { geo: A.geo(), verts: A.count() }); }

  /* LOD por segmento: cada segmento es un THREE.LOD (alto/medio/bajo) con malla de paño y malla de equipo */
  function levelsFor(detail) { return detail >= 2 ? ['hi', 'mid', 'lo'] : detail === 1 ? ['mid', 'lo'] : ['lo']; }
  var DIST = { hi: 0, mid: 9, lo: 26 };
  function mountSeg(parent, name, gOf, mats, detail, lodScale) {
    var lv = levelsFor(detail), lod = lv.length > 1 ? new T.LOD() : null, last = null;
    lv.forEach(function (l, k) {
      var gs = gOf(l), grp = new T.Group(), m = mats[l]; grp.name = name + '_' + l;
      if (gs.cloth) { var a = new T.Mesh(gs.cloth, m.cloth); a.name = name + '_paño'; grp.add(a); }
      if (gs.gear) { var b = new T.Mesh(gs.gear, m.gear); b.name = name + '_equipo'; grp.add(b); }
      if (lod) lod.addLevel(grp, k === 0 ? 0 : DIST[l] * (lodScale || 1)); else last = grp;
    });
    var o = lod || last; o.name = 'uni_' + name; o.userData.uniforme = true; parent.add(o); return o;
  }
  function countVerts(o) { var n = 0; o.traverse(function (m) { if (m.isMesh && m.geometry && m.geometry.attributes.position) n += m.geometry.attributes.position.count; }); return n; }

  /* ------------------------------------------------------------------ MANOS: malla propia bajo mR/mL con poses */
  function mountHand(u, side, S, detail, lodScale, own, matList) {
    var par = side < 0 ? u.mR : u.mL; if (!par) return null;
    var glove = !!S.glove, hex = glove ? S.glove : S.skin, lv = levelsFor(detail), lod = lv.length > 1 ? new T.LOD() : null, grp0 = null, meshes = [], name = side < 0 ? 'mano_der' : 'mano_izq';
    var hnd = { side: side, pose: 'relax', meshes: meshes, glove: glove, setPose: null, grp: null };
    lv.forEach(function (l, k) {
      var m = new T.Mesh(handGeoCached(side, 'relax', l, glove), handMat(l, hex, glove)); m.userData.lod = l; m.name = name + '_malla'; if (matList) matList.push(m.material); meshes.push(m);
      var g = new T.Group(); g.add(m); if (lod) lod.addLevel(g, k === 0 ? 0 : (l === 'mid' ? 6 : 16) * (lodScale || 1)); else grp0 = g;
    });
    var o = lod || grp0; o.name = name + '_lod'; o.userData.uniforme = true; par.add(o); hnd.grp = o;
    hnd.setPose = function (p) { if (!HPOSE[p]) return; hnd.pose = p; meshes.forEach(function (m) { m.geometry = handGeoCached(side, p, m.userData.lod, glove); }); };
    return hnd;
  }
  function setHandPose(u, which, pose) {
    var w = which === 'der' || which === 'R' ? ['mano_der'] : which === 'izq' || which === 'L' ? ['mano_izq'] : ['mano_der', 'mano_izq'];
    if (!u.manos) return false; w.forEach(function (n) { var h = n === 'mano_der' ? u.manos.der : u.manos.izq; if (h && h.pose !== pose) h.setPose(pose); }); return true;
  }

  /* Empuñe: gira la malla de cada mano para que el eje del puño (z local de la mano: el pulgar) coincida con el eje de agarre del arma.
     El arma cuelga de mR (derecha) y la izquierda la toma por el guardamano; gun.userData.agarre = eje del cuello de la culata en el marco local del arma
     (por defecto -y, como los fusiles del motor). Sólo gira las manos en poses 'grip' o 'fist'; el resto queda en neutro. Se llama cada fotograma desde la escuadra. */
  var _a = new T.Vector3(), _qa = new T.Quaternion(), _qb = new T.Quaternion(), _Z = new T.Vector3(0, 0, 1), DEF_AX = new T.Vector3(0, -1, 0);
  function alignGrip(u, gun) {
    if (!u || !u.manos) return;
    function one(h, par) {
      if (!h || !h.grp) return; var grp = h.grp;
      if (!gun || !par || (h.pose !== 'grip' && h.pose !== 'fist')) { if (grp.quaternion.w !== 1) grp.quaternion.set(0, 0, 0, 1); return; }
      _a.copy((gun.userData && gun.userData.agarre) || DEF_AX).normalize();
      if (gun.parent === par) _a.applyQuaternion(gun.quaternion);
      else { gun.getWorldQuaternion(_qa); par.getWorldQuaternion(_qb).invert(); _a.applyQuaternion(_qa).applyQuaternion(_qb); }
      if (_a.dot(_Z) < -.3) _a.negate();
      grp.quaternion.setFromUnitVectors(_Z, _a);
    }
    one(u.manos.der, u.mR); one(u.manos.izq, u.mL);
  }

  /* ------------------------------------------------------------------ sockets (anclajes nombrados; ver docs/MODELOS_SOLDADOS_IMPORTAR.md: contrato de esqueleto) */
  var SOCKETS = {
    mano_der: ['mR', 0, 0, 0], mano_izq: ['mL', 0, 0, 0], cabeza: ['hd', 0, .36, 0], espalda: ['ch', 0, .38, -.3], pecho: ['ch', 0, .5, .22],
    cadera_izq: ['b', .31, .08, 0], cadera_der: ['b', -.31, .08, 0]
  };
  function sockets(u) {
    u.sockets = u.sockets || {};
    for (var n in SOCKETS) { var d = SOCKETS[n], par = u[d[0]]; if (!par || (u.sockets[n] && u.sockets[n].parent)) continue; var o = new T.Object3D(); o.name = 'socket_' + n; o.position.set(d[1], d[2], d[3]); par.add(o); u.sockets[n] = o; }
    return u.sockets;
  }

  /* ------------------------------------------------------------------ vestir un rig */
  /* quita los triángulos del casco viejo que mkSoldier fusiona con la cabeza (misma lógica que PRAGA_CASCO) */
  function stripHead(head) {
    head.children.slice().forEach(function (m) {
      if (!m.isMesh || m.userData.isCasco || !m.geometry || !m.geometry.index || m.geometry.userData.sinCasco) return;
      var g = m.geometry, pa = g.attributes.position, ia = g.index, keep = [], bad = [], i;
      for (i = 0; i < pa.count; i++) bad.push(pa.getY(i) > .375 || Math.hypot(pa.getX(i), pa.getZ(i)) > .27);   /* .24 se comía las esquinas del cráneo y del pelo */
      for (i = 0; i < ia.count; i += 3) { var a = ia.getX(i), b = ia.getX(i + 1), c = ia.getX(i + 2); if (!(bad[a] && bad[b] && bad[c])) keep.push(a, b, c); }
      if (keep.length < ia.count) { g.setIndex(keep); g.computeBoundingSphere(); }
      g.userData.sinCasco = true;
    });
  }
  function clearSeg(par, onlyUni) {
    if (!par) return;
    par.children.slice().forEach(function (c) { if ((c.isMesh && !onlyUni) || (c.userData && c.userData.uniforme)) { par.remove(c); if (c.isMesh && c.geometry && !onlyUni) c.geometry.dispose(); } });
  }
  function dress(target, o) {
    o = o || {}; var g = target && target.g ? target.g : target, u = target && target.u ? target.u : (g && g.userData), role = rname(o.rol || o.role), S = ROLES[role];
    if (!u || !u.l1 || !u.ch) return null;
    var detail = o.detail === undefined ? PU.detail : o.detail, seed = o.seed === undefined ? (Math.random() * 1e9) | 0 : o.seed, r = rng(seed), bucket = (r() * 3) | 0, own = o.own !== false, lodScale = o.lodScale || 1;
    var region = o.region || S.region, S2 = S;
    if (region !== S.region) { S2 = {}; for (var kk in S) S2[kk] = S[kk]; S2.region = region; }
    /* limpia lo anterior (nuestro o el de mkSoldier) */
    if (u.uni) { u.uni.mats.forEach(function (m) { if (m.dispose) m.dispose(); }); }
    JOINTS.forEach(function (n) { clearSeg(u[n]); });
    if (u.g20) u.g20 = u.g20.filter(function (m) { return !!m.parent; });
    clearSeg(u.mR, true); clearSeg(u.mL, true);
    var mats = [], tint = new T.Color(1 + (r() - .5) * .1, 1 + (r() - .5) * .08, 1 + (r() - .5) * .1);
    var set = {}; levelsFor(detail).forEach(function (l) { set[l] = buildSet(role, bucket, l); });
    var wear = S.wear, M = {}; levelsFor(detail).forEach(function (l) { var b = baseMats(l, wear); M[l] = own ? ownMats(b, tint, mats) : b; });
    var verts = 0;
    JOINTS.forEach(function (n) { mountSeg(u[n], n, function (l) { return set[l][n]; }, M, detail, lodScale); });
    /* región distinta a la del rol: sólo cambia la insignia -> se reconstruye el brazo izquierdo */
    var manos = { der: mountHand(u, -1, S, detail, lodScale, own, mats), izq: mountHand(u, 1, S, detail, lodScale, own, mats) };
    u.manos = manos; sockets(u);
    /* cabeza y casco / gorra */
    var hd = u.hd;
    if (o.head && !o.keepHead) { clearSeg(hd); var hs = {}; levelsFor(detail).forEach(function (l) { hs[l] = headSet(role, l); }); var hm = {}; levelsFor(detail).forEach(function (l) { hm[l] = { cloth: null, gear: hs[l].geo }; }); var hmM = {}; levelsFor(detail).forEach(function (l) { hmM[l] = { cloth: M[l].gear, gear: M[l].gear }; }); mountSeg(hd, 'cabeza', function (l) { return hm[l]; }, hmM, detail, lodScale); }
    else if (o.mk || o.stripHelm) stripHead(hd);
    var cascoOpt = o.casco === false ? null : S.helm;
    if (S.helm && o.casco !== false && G.PRAGA_CASCO) {
      var oldC = hd.userData && hd.userData.casco; if (oldC && oldC.parent) oldC.parent.remove(oldC);
      G.PRAGA_CASCO.fit(hd, { variant: S.helm.variant, strap: S.helm.strap, seed: S.helm.seed + (o.seedCasco || 0), own: true, detail: detail, strip: false });
    } else if (S.cap) {
      var cg = {}; levelsFor(detail).forEach(function (l) { cg[l] = { cloth: null, gear: null, cap: set[l].cap }; });
      var capM = {}; levelsFor(detail).forEach(function (l) { var gm = (M[l].cloth); capM[l] = { cloth: gm, gear: gm }; });
      var capG = {}; levelsFor(detail).forEach(function (l) { capG[l] = { cloth: set[l].cap, gear: null }; });
      var co = mountSeg(hd, 'gorra', function (l) { return capG[l]; }, capM, detail, lodScale); co.userData.gorra = true; hd.userData = hd.userData || {}; hd.userData.casco = co;
    }
    u.uni = { role: role, nombre: S.nombre, patron: S.patron, region: region, seed: seed, bucket: bucket, detail: detail, mats: mats, version: VERSION };
    g.userData.uniforme = u.uni; u.uni.verts = countVerts(g);
    return g;
  }

  /* soldado suelto con su propio rig (misma jerarquía y pivotes que U.rig / mkSoldier) */
  function mkRig() {
    var g = new T.Group(), u = {};
    function grp(par, x, y, z) { var o = new T.Group(); o.position.set(x, y, z); if (par) par.add(o); return o; }
    u.l1 = grp(g, -.16, .8, 0); u.l2 = grp(g, .16, .8, 0); u.k1 = grp(u.l1, 0, -.4, 0); u.k2 = grp(u.l2, 0, -.4, 0);
    u.b = grp(g, 0, .8, 0); u.ch = grp(u.b, 0, .15, 0); u.hd = grp(u.ch, 0, .74, 0);
    u.aR = grp(u.ch, -.46, .58, 0); u.aL = grp(u.ch, .46, .58, 0); u.aR.rotation.order = u.aL.rotation.order = 'YXZ';
    u.eR = grp(u.aR, 0, -.36, 0); u.eL = grp(u.aL, 0, -.36, 0); u.mR = grp(u.eR, 0, -.42, 0); u.mL = grp(u.eL, 0, -.42, 0);
    g.userData = u; return { g: g, u: u };
  }
  function make(o) {
    o = o || {}; var rg = mkRig(), role = rname(o.rol || o.role);
    var opt = {}; for (var k in o) opt[k] = o[k]; opt.head = o.head !== false; opt.keepHead = false;
    dress(rg, opt); rg.g.name = 'soldado_' + role; return rg.g;
  }
  /* mkSoldier (+gear20) del motor -> uniforme y casco praguenses sin tocar animación, hitboxes ni escala */
  function upgradeMk(g, o) {
    o = o || {}; if (!g || !g.userData || !g.userData.l1) return g;
    var opt = {}; for (var k in o) opt[k] = o[k]; opt.mk = true; opt.head = false; opt.keepHead = true;
    var gl = g.userData.glow; dress(g, opt); return g;
  }
  function checkCanon() {
    var bad = [], nc = new T.Color(GRANATE);
    function chk(nm, hx) { if (typeof hx !== 'number') return; var c = new T.Color(hx), d = Math.hypot(c.r - nc.r, c.g - nc.g, c.b - nc.b); if (d < .12) bad.push(nm + ' ' + hx.toString(16)); }
    Object.keys(PAL).forEach(function (k) { chk('PAL.' + k, PAL[k]); }); Object.keys(REGIONS).forEach(function (k) { chk('REG.' + k, REGIONS[k].col); chk('REG2.' + k, REGIONS[k].col2); });
    Object.keys(ROLES).forEach(function (k) { var S = ROLES[k]; ['coat', 'pants', 'leather', 'boot', 'glove', 'polC', 'packC', 'pipe', 'vivos', 'capC'].forEach(function (f) { chk(k + '.' + f, S[f]); }); });
    return { ok: bad.length === 0, granateProhibido: '0x7a1a24', ofensores: bad };
  }
  function stats(o) {
    o = o || {}; var out = {}, rs = o.rol ? [rname(o.rol)] : Object.keys(ROLES);
    rs.forEach(function (rl) {
      var e = {}; ['hi', 'mid', 'lo'].forEach(function (l) {
        var s = buildSet(rl, 0, l), h = 0; var lv = LV[l];
        ['der', 'izq'].forEach(function () { var gg = handGeoCached(-1, 'relax', l, !!ROLES[rl].glove); h += gg.attributes.position.count; });
        var cap = s.cap ? s.cap.attributes.position.count : 0, head = headSet(rl, l).verts, hv = ROLES[rl].helm, cs = 0;
        if (hv && G.PRAGA_CASCO) { var st = G.PRAGA_CASCO.stats({ variant: hv.variant, strap: hv.strap }), kk = Object.keys(st)[0]; cs = (st[kk] || {})[l] || 0; }
        e[l] = { cuerpo: s.verts - cap, manos: h, gorra: cap, cabezaPropia: head, total: s.verts + h, conCasco: s.verts + h + cs, casco: cs };
      }); out[rl] = e;
    }); return out;
  }
  function dispose() {
    Object.keys(C.geo).forEach(function (k) { var g = C.geo[k]; if (!g) return; if (g.dispose) g.dispose(); else if (g.geo) g.geo.dispose(); else Object.keys(g).forEach(function (j) { var q = g[j]; if (q && q.cloth) q.cloth.dispose(); if (q && q.gear) q.gear.dispose(); if (q && q.dispose) q.dispose(); }); });
    Object.keys(HAND_CACHE).forEach(function (k) { if (HAND_CACHE[k]) HAND_CACHE[k].dispose(); }); HAND_CACHE = {};
    Object.keys(C.tex).forEach(function (k) { var t = C.tex[k]; if (t) { t.map.dispose(); t.normal.dispose(); t.rough.dispose(); } });
    Object.keys(C.mat).forEach(function (k) { var m = C.mat[k]; if (m.cloth) m.cloth.dispose(); if (m.gear && m.gear !== m.cloth) m.gear.dispose(); });
    C = { geo: {}, tex: {}, mat: {}, hand: {}, flag: {} };
  }

  /* ------------------------------------------------------------------ banderas en canvas con ondulación por shader */
  var EAGLE = [[-8, 31], [-2, 31], [2, 27], [6, 21], [10, 13], [15, 4], [20, -8], [26, -24], [24, -32], [15, -27], [9, -20], [5, -27], [3, -32], [-6, -32], [-8, -27], [-10, -20], [-14, -12], [-17, -3], [-16, 5], [-12, 11], [-13, 15], [-18, 17], [-21, 15], [-22.5, 12.5], [-24, 18], [-19, 24], [-13, 29]];
  function paintFlag(region, W, H, mode) {
    var cv = mkCanvas(W); if (!cv) return null; cv.height = H; var x = cv.getContext('2d'), reg = REGIONS[region] || REGIONS.coronas, hex = function (n) { return '#' + ('000000' + n.toString(16)).slice(-6); };
    var r = rng(11), i, j;
    /* campo azul petróleo con paño tejido, borde plata y franja de región */
    x.fillStyle = hex(PAL.azulGuardia); x.fillRect(0, 0, W, H);
    for (j = 0; j < H; j += 3) { x.fillStyle = 'rgba(0,0,0,' + (.04 + (j % 6 ? .02 : 0)) + ')'; x.fillRect(0, j, W, 1); }
    for (i = 0; i < W; i += 3) { x.fillStyle = 'rgba(255,255,255,' + (i % 6 ? .015 : .03) + ')'; x.fillRect(i, 0, 1, H); }
    for (i = 0; i < 160; i++) { x.fillStyle = 'rgba(0,0,0,' + (.04 + r() * .06) + ')'; x.fillRect(r() * W, r() * H, 6 + r() * 30, 1 + r() * 2); }
    x.strokeStyle = hex(PAL.plata); x.lineWidth = H * .035; x.strokeRect(H * .035, H * .035, W - H * .07, H - H * .07);
    x.fillStyle = hex(reg.col); x.fillRect(H * .07, H * .8, W - H * .14, H * .13);
    x.fillStyle = hex(reg.col2); x.fillRect(H * .07, H * .8 + H * .045, W - H * .14, H * .02);
    /* águila de perfil con las alas plegadas, posada sobre la corona de cuatro puntas (nunca de alas abiertas) */
    var cx = W * .5, cy = H * .43, k = H * .0078;
    x.fillStyle = hex(PAL.corona); x.beginPath(); EAGLE.forEach(function (p, q) { var px = cx + p[0] * k * -1.0, py = cy - p[1] * k + H * .06 - 0; if (q) x.lineTo(px, py); else x.moveTo(px, py); }); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(60,44,10,.7)'; x.lineWidth = 1.5; x.stroke();
    var crx = cx, cry = cy + 34 * k * .8 + H * .06, cw = 20 * k;
    x.fillStyle = hex(PAL.corona); x.beginPath(); x.moveTo(crx - cw, cry); x.lineTo(crx - cw, cry - 8 * k); [-.75, -.25, .25, .75].forEach(function (f) { x.lineTo(crx + cw * f - 3 * k, cry - 8 * k); x.lineTo(crx + cw * f, cry - 17 * k); x.lineTo(crx + cw * f + 3 * k, cry - 8 * k); }); x.lineTo(crx + cw, cry - 8 * k); x.lineTo(crx + cw, cry); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = hex(PAL.plata); x.font = 'bold ' + ((H * .09) | 0) + 'px serif'; x.textAlign = 'center'; x.fillText(reg.nombre.toUpperCase(), W * .5, H * .895);
    var t = new T.CanvasTexture(cv); t.anisotropy = 4; return t;
  }
  function bandera(o) {
    o = o || {}; var w = o.w || 1.4, h = o.h || .9, g = new T.Group(), region = o.region || 'coronas', seg = 28;
    var tex = paintFlag(region, 512, 320), uTime = { value: 0 };
    var mt = new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide, color: 0xffffff });
    mt.onBeforeCompile = function (sh) {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float wv = uv.x;\n float ph = position.x * 5.0 - uTime * 4.0 + position.y * 1.7;\n transformed.z += (sin(ph) * 0.085 + sin(position.x * 11.0 - uTime * 6.5) * 0.022) * wv;\n transformed.y += sin(position.x * 4.0 - uTime * 3.0) * 0.02 * wv;\n transformed.x -= (1.0 - cos(sin(ph) * 0.25)) * 0.5 * wv * 0.2;');
    };
    var pg = new T.PlaneGeometry(w, h, seg, 14); pg.translate(w / 2, 0, 0);
    var fm = new T.Mesh(pg, mt); fm.position.set(.03, (o.alto || 3.2) - h / 2 - .04, 0); fm.name = 'bandera_tela'; fm.frustumCulled = false;
    fm.onBeforeRender = function () { uTime.value = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000 + (o.fase || 0); };
    g.add(fm);
    if (o.poste !== false) {
      var pm = new T.MeshStandardMaterial({ color: PAL.madera, roughness: .8 }), ph2 = o.alto || 3.2;
      var pole = new T.Mesh(new T.CylinderGeometry(.022, .028, ph2, 8), pm); pole.position.y = ph2 / 2; g.add(pole);
      var fin = new T.Mesh(new T.SphereGeometry(.045, 10, 8), new T.MeshStandardMaterial({ color: PAL.corona, roughness: .4, metalness: .5 })); fin.position.y = ph2 + .03; g.add(fin);
      var cap = new T.Mesh(new T.CylinderGeometry(.03, .03, .05, 8), fin.material); cap.position.y = ph2 - .01; g.add(cap);
    }
    g.userData.bandera = { region: region, uTime: uTime, tela: fm, mat: mt };
    return g;
  }

  /* ------------------------------------------------------------------ API pública */
  var PU = G.PRAGA_UNIFORME = {
    VERSION: VERSION, detail: 2, texSize: 256, ROLES: ROLES, REGIONS: REGIONS, PAL: PAL, ALIAS: ALIAS, HAND_POSES: Object.keys(HPOSE),
    make: make, dress: dress, upgradeMk: upgradeMk, setHandPose: setHandPose, alignGrip: alignGrip, sockets: sockets, bandera: bandera, stats: stats, checkCanon: checkCanon, dispose: dispose,
    roles: function () { return Object.keys(ROLES).map(function (k) { return { id: k, nombre: ROLES[k].nombre, patron: ROLES[k].patron, unidad: ROLES[k].unidad, region: ROLES[k].region }; }); },
    setDetail: function (n) { PU.detail = n | 0; },
    adaptar: function (scene, opts) { if (!G.PRAGA_MODELOS) { try { console.warn('[PRAGA_UNIFORME] falta PRAGA_MODELOS (kd_modelos.js)'); } catch (e) { } return null; } return G.PRAGA_MODELOS.adaptar(scene, opts); },
    /* para depurar y capturas */
    _handGeo: handGeoCached, _buildSet: buildSet, _headSet: headSet, _loft: loft, _sweep: sweep, _Acc: Acc, _surf: surf
  };
})(typeof window !== 'undefined' ? window : globalThis);
