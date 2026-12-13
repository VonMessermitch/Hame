/* =========================================================================
   recursos/flora/flora_aethrion.js — FLORA DE AETHRION · biblioteca reutilizable (window.FLORA)

   Especies procedurales (Three.js r128, sin texturas) inventadas dentro del canon de Aethrion: año de 410 días,
   dos soles y dos lunas (la Ámbar y la Pálida), Fe del Hacedor y sus santos (Bran, Corvus, Ogmar, Alda, Nerea).
   Fichas, lore y API: docs/FLORA_AETHRION.md · galería: recursos/flora/galeria.html

   Diseño
     · Cada especie es una función (rnd, D) → piezas; se fusionan en UNA BufferGeometry no indexada con
       posición, normal (facetada, estilo low-poly del juego) y color por vértice (variación por cara + degradé de altura).
     · Geometrías cacheadas por especie·variante·detalle (D 0 bajo, 1 medio, 2 alto).
     · FLORA.bosque(): plantaciones instanciadas (InstancedMesh por especie·variante·parcela) con tinte por ejemplar,
       esfera de recorte por parcela y viento suave en el vertex shader (un solo uniforme de tiempo).
     · Sin dependencias del motor: el que la usa decide colisión (radio de tronco en FLORA.SP[id].tronco) y sitio.

   API
     FLORA.SP                      catálogo { id: { n, lore, donde, tipo:'arbol'|'arbusto'|'mata', alto, tronco, ... } }
     FLORA.geo(id, v, D)           BufferGeometry cacheada (v = variante 0..2)
     FLORA.mat()                   material compartido (Lambert + colores por vértice + viento)
     FLORA.bosque({ parcela })     → { add(id, x, y, z, s, ry, tinte), build(padre) → { mallas, n }, dispose() }
     FLORA.tick(t)                 avanza el viento (llamar una vez por cuadro; barato)
     FLORA.rnd(seed)               generador determinista
     FLORA.malla(id, v, D)         malla suelta (galería, piezas de catálogo)
   Integraciones: flora_varesk21.js (mapa XXI y sus modos) · flora_mapa18.js (bosque de Dravik, treeGeo18)
   ========================================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof THREE === 'undefined') return;
  var T = THREE;
  var F = window.FLORA = window.FLORA || {};
  F.v = 1;

  /* ---------------------------------------------------------------- utilidades */
  F.rnd = function (seed) { var s = (seed >>> 0) || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
  function hash3(x, y, z) { var h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color(), _up = new T.Vector3(0, 1, 0);

  /* Constructor de geometría fusionada: piezas con color base, matriz, ruido de forma y degradé */
  function GB() { this.p = []; this.n = []; this.c = []; }
  /* o: { col, col2 (color de arriba), x,y,z, rx,ry,rz, sx,sy,sz, jit (ruido de forma, m), dark (oscurecer base 0..1), shade (variación por cara) } */
  GB.prototype.add = function (geo, o) {
    var g = geo.index ? geo.toNonIndexed() : geo.clone();
    var pos = g.attributes.position, i, n = pos.count;
    if (o.jit) {
      for (i = 0; i < n; i++) {
        var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = o.jit;
        pos.setXYZ(i, x + (hash3(x, y, z) - 0.5) * k, y + (hash3(y, z, x) - 0.5) * k, z + (hash3(z, x, y) - 0.5) * k);
      }
    }
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _q.setFromEuler(_e);
    _v.set(o.x || 0, o.y || 0, o.z || 0); _s.set(o.sx || 1, o.sy || 1, o.sz || 1);
    _m.compose(_v, _q, _s); g.applyMatrix4(_m);
    if (o.at) g.translate(o.at.x, o.at.y, o.at.z);
    g.computeVertexNormals();
    var nor = g.attributes.normal; pos = g.attributes.position; n = pos.count;
    var c0 = new T.Color(o.col), c1 = new T.Color(o.col2 === undefined ? o.col : o.col2), ymin = 1e9, ymax = -1e9;
    for (i = 0; i < n; i++) { var yy = pos.getY(i); if (yy < ymin) ymin = yy; if (yy > ymax) ymax = yy; }
    var span = Math.max(0.001, ymax - ymin), sh = o.shade === undefined ? 0.16 : o.shade, dk = o.dark || 0;
    for (i = 0; i < n; i += 3) {
      /* una variación por cara: el facetado se lee como hojas/corteza */
      var cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3, cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      var f = 1 - sh / 2 + sh * hash3(cx * 3.1, cy * 2.7, cz * 3.3);
      for (var j = 0; j < 3; j++) {
        var t = (pos.getY(i + j) - ymin) / span;
        _c.copy(c0).lerp(c1, t).multiplyScalar(f * (1 - dk * (1 - t)));
        this.p.push(pos.getX(i + j), pos.getY(i + j), pos.getZ(i + j));
        this.n.push(nor.getX(i + j), nor.getY(i + j), nor.getZ(i + j));
        this.c.push(_c.r, _c.g, _c.b);
      }
    }
    g.dispose();
    return this;
  };
  /* rama/tronco cilíndrico de A a B */
  GB.prototype.limb = function (ax, ay, az, bx, by, bz, r0, r1, col, seg, col2) {
    var dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 0.001;
    var g = new T.CylinderGeometry(r1, r0, L, seg || 5, 1, true);
    g.translate(0, L / 2, 0);
    var q = new T.Quaternion().setFromUnitVectors(_up, new T.Vector3(dx / L, dy / L, dz / L));
    g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q)); g.translate(ax, ay, az);
    return this.add(g, { col: col, col2: col2, shade: 0.22 });
  };
  GB.prototype.geo = function () {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  };
  /* formas base */
  function blob(D) { return new T.IcosahedronGeometry(1, D > 1 ? 1 : 0); }
  function cone(r, h, seg) { return new T.ConeGeometry(r, h, seg || 7, 1, false); }
  function pick(r, a) { return a[(r() * a.length) | 0]; }

  /* copa de racimos: n bolas alrededor de un centro, con ramas que las sostienen */
  function crown(b, r, o) {
    var n = o.n, cx = o.x || 0, cy = o.y, cz = o.z || 0, R = o.R, cols = o.cols, i;
    for (i = 0; i < n; i++) {
      var a = i / n * 6.283 + r() * 0.8, rr = R * (0.35 + r() * 0.55), up = (r() - 0.3) * R * 0.55;
      var px = cx + Math.cos(a) * rr, pz = cz + Math.sin(a) * rr, py = cy + up, s = R * (0.42 + r() * 0.3) * (o.k || 1);
      if (o.limbs) b.limb(cx * 0.3, o.base, cz * 0.3, px * 0.8, py - s * 0.3, pz * 0.8, o.limbs, o.limbs * 0.5, o.bark, 4);
      b.add(blob(o.D), { col: pick(r, cols), col2: o.top, x: px, y: py, z: pz, sx: s * (o.fx || 1), sy: s * (o.fy || 0.82), sz: s * (o.fz || 1), ry: r() * 6, jit: s * 0.28 });
    }
    /* racimo central para tapar el hueco */
    b.add(blob(o.D), { col: pick(r, cols), col2: o.top, x: cx, y: cy + R * 0.25, z: cz, sx: R * 0.62, sy: R * 0.55, sz: R * 0.62, jit: R * 0.2 });
  }

  /* ---------------------------------------------------------------- CATÁLOGO */
  var SP = F.SP = {};
  function def(id, o, fn) { o.id = id; o.fn = fn; SP[id] = o; }

  /* --- árboles --- */
  def('tilo', { n: 'Tilo de San Bran', tipo: 'arbol', alto: 9, tronco: 0.34, donde: 'plazas, avenidas y ribera',
    lore: 'Bajo los tilos de la plaza se armaban las fraguas de feria de San Bran, patrono de herreros y máquinas. En octubre la copa se vuelve ocre y deja una alfombra de hojas.' },
  function (r, D) {
    var b = new GB(), h = 3.2 + r() * 0.8;
    b.add(new T.CylinderGeometry(0.2, 0.32, h, 7, 1, true), { col: 0x4a3a2c, col2: 0x5a4834, y: h / 2, shade: 0.25 });
    b.add(cone(0.55, 0.6, 7), { col: 0x3e3024, y: 0.25 });                       /* raíces */
    crown(b, r, { D: D, n: D ? 7 : 5, y: h + 2.3, R: 2.9, cols: [0xa08a36, 0x8f7c30, 0xb09a40, 0x8a7a34, 0x9a6a2a], top: 0xc8b050, limbs: 0.11, base: h - 0.4, bark: 0x4a3a2c });
    b.add(new T.CircleGeometry(2.4, 9), { col: 0x8a6a2a, col2: 0x8a6a2a, rx: -Math.PI / 2, y: 0.03, shade: 0.4 });   /* hojarasca */
    return b;
  });
  def('sauce', { n: 'Sauce de Santa Nerea', tipo: 'arbol', alto: 7.5, tronco: 0.38, donde: 'orillas del canal y del puerto',
    lore: 'Santa Nerea cuida a marineros y ahogados: las viudas de pescadores atan cintas a sus ramas colgantes.' },
  function (r, D) {
    var b = new GB(), h = 2.6 + r() * 0.6, lx = (r() - 0.5) * 0.9;
    b.limb(0, 0, 0, lx, h, 0, 0.36, 0.26, 0x3e3428, 6, 0x4a3e30);
    var cx = lx, cy = h + 1.2, n = D ? 14 : 9, i;
    crown(b, r, { D: D, n: D ? 5 : 4, x: cx, y: cy, R: 2.6, cols: [0x6a7a5a, 0x5e7050, 0x76866a], top: 0x8a9a74, fy: 0.6, limbs: 0.1, base: h - 0.2, bark: 0x3e3428 });
    for (i = 0; i < n; i++) {   /* cortinas: tiras que cuelgan casi hasta el suelo */
      var a = i / n * 6.283 + r() * 0.3, rr = 2.0 + r() * 0.9, L = 2.6 + r() * 1.6;
      b.add(new T.PlaneGeometry(0.55, L, 1, 3), { col: pick(r, [0x6a7a5a, 0x7e8e6a, 0x5a6a4a]), col2: 0x8a9a70, x: cx + Math.cos(a) * rr, y: cy + 0.3 - L / 2, z: Math.sin(a) * rr, ry: -a + 1.57, rz: (r() - 0.5) * 0.15, jit: 0.12, shade: 0.3 });
    }
    /* cinta de las viudas */
    b.add(new T.PlaneGeometry(0.08, 0.9), { col: pick(r, [0xb02a2a, 0xe8e0d0, 0x2a5ab0]), x: cx + 1.6, y: cy - 0.8, z: 0.4, ry: 0.4 });
    return b;
  });
  def('pino', { n: 'Pino de Ogmar', tipo: 'arbol', alto: 13, tronco: 0.3, donde: 'colinas del norte y bordes del oeste',
    lore: 'San Ogmar, patrono de mineros y derrumbes: con su madera se apuntalan las galerías. Huele a resina en todo el barrio alto.' },
  function (r, D) {
    var b = new GB(), H = 11 + r() * 3, i, n = D ? 6 : 4;
    b.add(new T.CylinderGeometry(0.12, 0.3, H, 6, 1, true), { col: 0x3a2c22, col2: 0x6a4a30, y: H / 2 });
    for (i = 0; i < n; i++) {
      var t = i / n, rr = 3.0 * (1 - t * 0.78) * (0.85 + r() * 0.3), hh = 2.6 - t * 0.8, y = 3.2 + t * (H - 3.6);
      b.add(cone(rr, hh, D ? 8 : 6), { col: pick(r, [0x223428, 0x2a3c2c, 0x1e2e24]), col2: 0x3a5038, y: y + hh / 2, ry: r() * 6, jit: rr * 0.18, dark: 0.35, sx: 1 + (r() - 0.5) * 0.2, sz: 1 + (r() - 0.5) * 0.2 });
    }
    b.add(cone(0.5, 1.4, 5), { col: 0x2a3c2c, y: H + 0.4 });
    return b;
  });
  def('fresno', { n: 'Fresno ámbar', tipo: 'arbol', alto: 12, tronco: 0.3, donde: 'patios, solares altos y bordes de la ciudad vieja',
    lore: 'Dicen que bebe la luz de la luna Ámbar: en octubre su copa se vuelve dorada y, en las noches de Ámbar llena, sus sámaras brillan como brasas. Los niños las juntan «para la suerte».' },
  function (r, D) {
    var b = new GB(), h = 5 + r(), i;
    b.limb(0, 0, 0, 0.2, h, 0.1, 0.3, 0.2, 0x6a6458, 6, 0x8a8476);
    for (i = 0; i < 3; i++) { var a = i * 2.1 + r(); b.limb(0.2, h - 0.5, 0.1, Math.cos(a) * 2.2, h + 2.4 + r(), Math.sin(a) * 2.2, 0.14, 0.07, 0x6a6458, 4); }
    crown(b, r, { D: D, n: D ? 8 : 6, y: h + 3.2, R: 3.3, cols: [0xd09a28, 0xc08a20, 0xe0b040, 0xb07a1e], top: 0xf0c860, fy: 0.7, k: 0.85 });
    /* sámaras que brillan (colores saturados: con niebla y de noche se leen como brasas) */
    for (i = 0; i < (D ? 10 : 5); i++) { var a2 = r() * 6.283, rr = 1 + r() * 2.6; b.add(new T.OctahedronGeometry(0.16, 0), { col: 0xffb030, col2: 0xffe080, x: Math.cos(a2) * rr, y: h + 1.8 + r() * 2.8, z: Math.sin(a2) * rr, shade: 0 }); }
    return b;
  });
  def('abedul', { n: 'Abedul de las Dos Lunas', tipo: 'arbol', alto: 10, tronco: 0.2, donde: 'claros, bordes de bosque y jardines',
    lore: 'Corteza blanca con marcas negras en forma de media luna, siempre de a pares: «una por la Ámbar y otra por la Pálida». Con su corteza se escriben las cartas a los que están en el frente.' },
  function (r, D) {
    var b = new GB(), n = 1 + ((r() * 2.2) | 0), i, k;
    for (k = 0; k < n; k++) {
      var a = k * 2.3 + r(), ox = k ? Math.cos(a) * 0.5 : 0, oz = k ? Math.sin(a) * 0.5 : 0, H = 7 + r() * 3 - k, tx = ox * 2.2, tz = oz * 2.2;
      b.limb(ox, 0, oz, tx, H, tz, 0.17 - k * 0.03, 0.08, 0xe8e4da, 6, 0xd8d4ca);
      for (i = 0; i < (D > 1 ? 5 : D ? 3 : 2); i++) {   /* medias lunas negras de a pares */
        var t = 0.15 + i * 0.16, mx = ox + (tx - ox) * t, mz = oz + (tz - oz) * t, my = H * t, ang = r() * 6.283;
        b.add(new T.BoxGeometry(0.16, 0.05, 0.05), { col: 0x1a1a1a, x: mx + Math.cos(ang) * 0.15, y: my, z: mz + Math.sin(ang) * 0.15, ry: -ang, shade: 0 });
        b.add(new T.BoxGeometry(0.1, 0.04, 0.05), { col: 0x1a1a1a, x: mx + Math.cos(ang) * 0.14, y: my + 0.1, z: mz + Math.sin(ang) * 0.14, ry: -ang, shade: 0 });
      }
      crown(b, r, { D: D, n: D ? 5 : 3, x: tx, y: H - 0.6, z: tz, R: 1.9, cols: [0xd8c860, 0xc8b84a, 0xe0d070, 0xb8b048], top: 0xf0e090, fy: 1.1, k: 0.85 });
    }
    return b;
  });
  def('roble', { n: 'Roble negro de Veyrn', tipo: 'arbol', alto: 11, tronco: 0.62, donde: 'colinas, cementerios y patios de cuartel',
    lore: 'El árbol de los juramentos de Veyrn: bajo sus ramas se firmaban levas y paces. Su corteza casi negra «guarda los nombres» tallados de los que se fueron.' },
  function (r, D) {
    var b = new GB(), h = 3.4 + r() * 0.6, i;
    b.add(new T.CylinderGeometry(0.5, 0.72, h, 8, 1, true), { col: 0x221c18, col2: 0x2e2620, y: h / 2, jit: 0.12 });
    for (i = 0; i < 4; i++) { var a = i * 1.57 + r() * 0.6; b.limb(0, 0.2, 0, Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2, 0.3, 0.1, 0x221c18, 4); }   /* raíces */
    var nb = D ? 5 : 4;
    for (i = 0; i < nb; i++) { var a2 = i / nb * 6.283 + r() * 0.5, L = 3 + r() * 1.5; b.limb(0, h - 0.3, 0, Math.cos(a2) * L, h + 1.6 + r() * 1.2, Math.sin(a2) * L, 0.26, 0.12, 0x221c18, 5); }
    crown(b, r, { D: D, n: D ? 9 : 6, y: h + 3.0, R: 4.4, cols: [0x2e3a24, 0x34421e, 0x5a4a24, 0x3a4626], top: 0x6a6a34, fy: 0.62 });
    b.add(new T.CircleGeometry(3.2, 9), { col: 0x4a3a20, rx: -Math.PI / 2, y: 0.03, shade: 0.4 });
    return b;
  });
  def('serbal', { n: 'Serbal de Corvus', tipo: 'arbol', alto: 6, tronco: 0.2, donde: 'junto a cuarteles, hospitales y ruinas',
    lore: 'San Corvus vela por soldados y heridos. Sus bayas rojas «como gotas de sangre» se mascan para el dolor; se planta junto a los hospitales de campaña.' },
  function (r, D) {
    var b = new GB(), h = 2.4 + r() * 0.6, i;
    b.limb(0, 0, 0, 0.15, h, 0, 0.18, 0.12, 0x5a4a3a, 6);
    crown(b, r, { D: D, n: D ? 6 : 4, y: h + 1.4, R: 2.0, cols: [0xb0502a, 0xc06a30, 0x9a4a28, 0xa86a2a], top: 0xd08a40, limbs: 0.07, base: h - 0.3, bark: 0x5a4a3a });
    for (i = 0; i < (D ? 9 : 5); i++) { var a = r() * 6.283, rr = 0.8 + r() * 1.3; b.add(new T.DodecahedronGeometry(0.2, 0), { col: 0xc01818, col2: 0xe02a20, x: Math.cos(a) * rr, y: h + 0.7 + r() * 1.6, z: Math.sin(a) * rr, sy: 0.8, shade: 0.1 }); }
    return b;
  });
  def('alerce', { n: 'Alerce de Ogmar', tipo: 'arbol', alto: 14, tronco: 0.3, donde: 'laderas altas y bosques del norte',
    lore: 'El único «pino» que pierde las agujas: en octubre se vuelve oro viejo. Los mineros dicen que avisa los derrumbes porque cruje antes que la roca.' },
  function (r, D) {
    var b = new GB(), H = 12 + r() * 3, i, n = D ? 7 : 5;
    b.add(new T.CylinderGeometry(0.1, 0.32, H, 6, 1, true), { col: 0x4a3426, col2: 0x6a4a34, y: H / 2 });
    for (i = 0; i < n; i++) {
      var t = i / n, rr = 2.6 * (1 - t * 0.8), y = 2.6 + t * (H - 3.2);
      b.add(cone(rr, 1.9 - t * 0.5, D ? 9 : 6), { col: pick(r, [0xb88a2a, 0xc89a34, 0xa87a24]), col2: 0xe0b04a, y: y + 0.9, ry: r() * 6, jit: rr * 0.22, dark: 0.3, sy: 0.9 });
    }
    return b;
  });
  def('cipres', { n: 'Ciprés de Nerea', tipo: 'arbol', alto: 9, tronco: 0.22, donde: 'cementerios, capillas y miradores al mar',
    lore: 'Se planta junto a las tumbas vacías de los ahogados: apunta al cielo «para que el alma encuentre el camino aunque el cuerpo siga en el mar».' },
  function (r, D) {
    var b = new GB(), H = 7.5 + r() * 2.5;
    b.add(new T.CylinderGeometry(0.1, 0.2, 1.2, 5, 1, true), { col: 0x3a2c22, y: 0.6 });
    b.add(new T.IcosahedronGeometry(1, D > 1 ? 1 : 0), { col: 0x1e3024, col2: 0x2e4630, y: 1 + H * 0.45, sx: 1.0, sy: H * 0.55, sz: 1.0, jit: 0.25, dark: 0.3 });
    b.add(cone(0.6, 1.6, 6), { col: 0x243a2a, y: 1 + H * 0.92 });
    return b;
  });
  def('olmo', { n: 'Olmo del Hacedor', tipo: 'arbol', alto: 12, tronco: 0.4, donde: 'calles anchas, avenidas y frente a iglesias',
    lore: '«Lo que el Hacedor sostiene, el olmo lo cobija»: copa en forma de copa de vino, abierta hacia arriba. Era el árbol de las avenidas antes de la guerra.' },
  function (r, D) {
    var b = new GB(), h = 3.6 + r() * 0.6, i, n = D ? 5 : 4;
    b.add(new T.CylinderGeometry(0.28, 0.42, h, 7, 1, true), { col: 0x4a4038, col2: 0x5a5046, y: h / 2 });
    for (i = 0; i < n; i++) { var a = i / n * 6.283 + r() * 0.4, L = 2.4 + r() * 0.8; b.limb(0, h - 0.2, 0, Math.cos(a) * L, h + 4 + r() * 1.5, Math.sin(a) * L, 0.18, 0.08, 0x4a4038, 5); }
    crown(b, r, { D: D, n: D ? 8 : 6, y: h + 5.0, R: 3.6, cols: [0x8a9a3a, 0x9aa848, 0x7a8a34, 0xa8a040], top: 0xc8c060, fy: 0.55 });
    return b;
  });
  def('calcinado', { n: 'Árbol calcinado', tipo: 'arbol', alto: 7, tronco: 0.32, donde: 'frentes, cráteres y barrios bombardeados',
    lore: 'Lo que queda después de la artillería: tronco negro partido y ramas peladas. Los soldados le dicen «el centinela».' },
  function (r, D) {
    var b = new GB(), h = 4 + r() * 3, i;
    b.add(new T.CylinderGeometry(0.2, 0.34, h, 6, 1, true), { col: 0x141210, col2: 0x2a2420, y: h / 2, rz: (r() - 0.5) * 0.15, jit: 0.08 });
    b.add(cone(0.24, 0.8, 5), { col: 0x1a1816, x: 0.05, y: h + 0.3, rz: 0.5 });
    for (i = 0; i < (D ? 5 : 3); i++) { var a = r() * 6.283, y = h * (0.45 + r() * 0.45), L = 1 + r() * 1.6; b.limb(0, y, 0, Math.cos(a) * L, y + 0.6 + r(), Math.sin(a) * L, 0.08, 0.02, 0x1a1816, 4); }
    return b;
  });
  def('tocon', { n: 'Tocón', tipo: 'mata', alto: 0.7, tronco: 0.35, donde: 'leñeras, bordes de bosque, barricadas',
    lore: 'Árbol talado para leña o para barricadas: el invierno de Veyrn dura 140 días.' },
  function (r, D) {
    var b = new GB(), h = 0.4 + r() * 0.4;
    b.add(new T.CylinderGeometry(0.32, 0.42, h, 8, 1, false), { col: 0x4a3a2a, col2: 0x8a6a40, y: h / 2, jit: 0.04 });
    return b;
  });

  /* --- arbustos y matas --- */
  def('espino', { n: 'Espino lunar', tipo: 'arbusto', alto: 2.2, tronco: 0.3, donde: 'setos, cercos de huertas y escombros',
    lore: 'Arbusto espinoso de flor violeta pálida que abre de noche bajo las dos lunas. Las abuelas lo ponen en los cercos «para que la Fractura no entre».' },
  function (r, D) {
    var b = new GB(), i, n = D ? 5 : 3;
    for (i = 0; i < n; i++) { var a = i / n * 6.283 + r(), rr = 0.4 + r() * 0.5, s = 0.6 + r() * 0.4; b.add(blob(D), { col: pick(r, [0x2e3a2a, 0x34402c, 0x283424]), col2: 0x3a4a34, x: Math.cos(a) * rr, y: 0.7 + r() * 0.6, z: Math.sin(a) * rr, sx: s, sy: s * 0.85, sz: s, jit: 0.25 }); }
    for (i = 0; i < (D ? 12 : 6); i++) { var a2 = r() * 6.283, rr2 = 0.4 + r() * 0.8; b.add(new T.OctahedronGeometry(0.09, 0), { col: 0xc8b0f0, col2: 0xe8d8ff, x: Math.cos(a2) * rr2, y: 0.9 + r() * 0.9, z: Math.sin(a2) * rr2, shade: 0 }); }
    return b;
  });
  def('retama', { n: 'Retama de Alda', tipo: 'arbusto', alto: 1.6, tronco: 0, donde: 'taludes, vías del tren y bordes de camino',
    lore: 'Flor amarilla de Santa Alda, patrona de la sanación y los partos: con sus ramas se barren las casas de las parturientas.' },
  function (r, D) {
    var b = new GB(), i, n = D > 1 ? 14 : D ? 10 : 7;
    for (i = 0; i < n; i++) { var a = r() * 6.283, L = 1 + r() * 0.8; b.limb(0, 0, 0, Math.cos(a) * L * 0.5, L, Math.sin(a) * L * 0.5, 0.03, 0.015, 0x3a5a2a, 3); b.add(blob(0), { col: pick(r, [0xd8b830, 0xe8c840, 0xc8a828]), x: Math.cos(a) * L * 0.5, y: L, z: Math.sin(a) * L * 0.5, sx: 0.2, sy: 0.16, sz: 0.2, shade: 0.1 }); }
    return b;
  });
  def('brezo', { n: 'Brezo lunar', tipo: 'mata', alto: 0.5, tronco: 0, donde: 'solares, escombros y laderas',
    lore: 'Mata baja de flor violácea pálida: abre de noche y se dice que «guarda la luz» de la Ámbar.' },
  function (r, D) {
    var b = new GB(), i, n = D ? 6 : 4;
    for (i = 0; i < n; i++) {   /* cojines bajos de hoja oscura */
      var dx = (r() - 0.5) * 1.4, dz = (r() - 0.5) * 1.4, s = 0.28 + r() * 0.2;
      b.add(blob(0), { col: pick(r, [0x3a3a2a, 0x34382a, 0x42402e]), col2: 0x5a5440, x: dx, y: s * 0.3, z: dz, sx: s * 1.5, sy: s * 0.75, sz: s * 1.4, jit: 0.08, ry: r() * 6 });
    }
    for (i = 0; i < (D ? 12 : 6); i++) {   /* espigas de flor pequeñas */
      var a = r() * 6.283, rr = r() * 0.75, h = 0.32 + r() * 0.2;
      b.add(new T.ConeGeometry(0.05, 0.22, 4), { col: pick(r, [0x8a6aa8, 0x9a7ab8, 0x7a5a98]), col2: 0xc8b0e0, x: Math.cos(a) * rr, y: h, z: Math.sin(a) * rr, shade: 0.1 });
    }
    return b;
  });
  def('cardo', { n: 'Cardo de Corvus', tipo: 'mata', alto: 1.2, tronco: 0, donde: 'escombros y bordes quemados',
    lore: 'Tallo alto de cabeza negra-morada: «crece donde cayó un soldado» (San Corvus).' },
  function (r, D) {
    var b = new GB(), i, n = 2 + ((r() * 3) | 0);
    for (i = 0; i < n; i++) {
      var dx = (r() - 0.5) * 0.8, dz = (r() - 0.5) * 0.8, h = 0.8 + r() * 0.6, tl = (r() - 0.5) * 0.3;
      b.limb(dx, 0, dz, dx + tl * h, h, dz, 0.025, 0.02, 0x4a5236, 3);
      b.add(new T.DodecahedronGeometry(0.1, 0), { col: 0x3a1a30, col2: 0x6a3a6a, x: dx + tl * h, y: h + 0.05, z: dz, sy: 1.2, shade: 0.1 });
      b.add(new T.BoxGeometry(0.34, 0.02, 0.1), { col: 0x56603e, x: dx, y: h * 0.4, z: dz, ry: r() * 3, rz: 0.5 });
    }
    return b;
  });
  def('junco', { n: 'Junco eirhama', tipo: 'mata', alto: 1.6, tronco: 0, donde: 'costa, orillas del canal y charcas',
    lore: 'Los eirhama trenzan con él cestos y techos; en la costa marca dónde el suelo deja de ser firme.' },
  function (r, D) {
    var b = new GB(), i, n = D ? 12 : 7;
    for (i = 0; i < n; i++) {
      var dx = (r() - 0.5) * 1.5, dz = (r() - 0.5) * 1.1, h = 0.9 + r() * 0.9, tl = (r() - 0.5) * 0.3;
      b.limb(dx, 0, dz, dx + tl * h * 0.5, h, dz + (r() - 0.5) * 0.2, 0.022, 0.012, pick(r, [0x8a8a5a, 0x7a7a4a, 0x9a9466]), 3, 0xb0a870);
      if (r() < 0.35) b.add(new T.CylinderGeometry(0.045, 0.045, 0.18, 5), { col: 0x5a4026, x: dx + tl * h * 0.5, y: h + 0.05, z: dz });
    }
    return b;
  });
  def('helecho', { n: 'Helecho de Ogmar', tipo: 'mata', alto: 1.1, tronco: 0, donde: 'sotobosque, bocas de mina y muros húmedos',
    lore: 'En otoño se vuelve color óxido. Los mineros lo ponen en la entrada de las galerías: si se marchita de golpe, hay gas.' },
  function (r, D) {
    var b = new GB(), i, n = D ? 9 : 6;
    for (i = 0; i < n; i++) {
      var a = i / n * 6.283 + r() * 0.3, L = 0.9 + r() * 0.4;
      var g = new T.PlaneGeometry(0.34, L, 1, 2); g.translate(0, L / 2, 0); g.rotateX(-0.9 - r() * 0.3); g.rotateY(-a + 1.57);
      b.add(g, { col: pick(r, [0x8a5a2a, 0x7a6a2e, 0x4a5a2a, 0x9a6a30]), col2: 0xb08a40, jit: 0.06, shade: 0.25 });
    }
    return b;
  });
  def('hierba', { n: 'Hierba de octubre', tipo: 'mata', alto: 0.7, tronco: 0, donde: 'en todos lados donde no pisan los carros',
    lore: 'Pasto alto ya amarillo por el frío; entre las matas suele haber vainas vacías.' },
  function (r, D) {
    var b = new GB(), i, n = D ? 8 : 5;
    for (i = 0; i < n; i++) {
      var a = r() * 6.283, h = 0.45 + r() * 0.4, g = new T.ConeGeometry(0.16, h, 3, 1, true); g.translate(0, h / 2, 0); g.rotateZ((r() - 0.5) * 0.5);
      b.add(g, { col: pick(r, [0x8a8448, 0x9a904e, 0x6a7a3a]), col2: 0xc0b070, x: Math.cos(a) * r() * 0.5, z: Math.sin(a) * r() * 0.5, ry: r() * 6, shade: 0.2 });
    }
    return b;
  });

  /* --- especies de invierno (mapa 18 y niveles nevados) --- */
  def('abeto_nevado', { n: 'Abeto de Ogmar con nieve', tipo: 'arbol', alto: 13, tronco: 0.3, donde: 'bosques nevados',
    lore: 'El mismo pino de Ogmar en pleno invierno de Veyrn: la nieve se acumula en cada piso.' },
  function (r, D) {
    var b = new GB(), H = 11 + r() * 2, i, n = D > 1 ? 5 : D ? 4 : 3;
    b.add(new T.CylinderGeometry(0.12, 0.26, 3.2, 6, 1, true), { col: 0x4a3a2a, y: 1.6 });
    for (i = 0; i < n; i++) {
      var t = i / n, rr = 3.0 * (1 - t * 0.72), hh = 4.2 - t * 1.6, y = 2 + t * (H - 4.2);
      b.add(cone(rr, hh, D ? 8 : 7), { col: pick(r, [0x24382a, 0x2a4030, 0x30462e]), col2: 0x3a5038, y: y + hh / 2, ry: i * 0.4, jit: rr * 0.12, dark: 0.3 });
      if (D || i >= n - 2) b.add(cone(rr * 0.8, hh * 0.42, D ? 8 : 7), { col: 0xe4eaf2, col2: 0xffffff, y: y + hh * 0.66, ry: i * 0.4 + 0.2, jit: rr * 0.08, shade: 0.06 });
    }
    return b;
  });
  def('pino_silvestre', { n: 'Pino rojo de Dravik con escarcha', tipo: 'arbol', alto: 13, tronco: 0.26, donde: 'bosque de Dravik, caminos nevados',
    lore: 'Tronco alto y desnudo que arriba se vuelve rojo-anaranjado; la copa es una mesa de ramas donde la nieve se asienta. Los guardabosques de Dravik marcaban con él los caminos.' },
  function (r, D) {
    var b = new GB(), H = 10, i;
    b.add(new T.CylinderGeometry(0.14, 0.26, H, 6, 1, true), { col: 0x5a4434, col2: 0xb8683a, y: H / 2, shade: 0.2 });
    for (i = 0; i < (D ? 4 : 2); i++) { var a = i * 1.9 + r(), y = 7.4 + i * 0.6; b.limb(0, y, 0, Math.cos(a) * 1.8, y + 1.1, Math.sin(a) * 1.8, 0.08, 0.04, 0xa8603a, 4); }
    var n = D > 1 ? 5 : D ? 4 : 2;
    for (i = 0; i < n; i++) {
      var a2 = i / n * 6.283 + r() * 0.5, rr = i ? 1.3 + r() * 0.5 : 0, s = i ? 1.4 + r() * 0.4 : 2.4, cy = 10.1 + (i ? -0.7 + r() * 0.9 : 0);
      b.add(blob(0), { col: pick(r, [0x2e4630, 0x34502e, 0x283e2a]), col2: 0x3a5434, x: Math.cos(a2) * rr, y: cy, z: Math.sin(a2) * rr, sx: s, sy: s * 0.48, sz: s, jit: 0.3, dark: 0.3 });
      if (D || !i) b.add(blob(0), { col: 0xe4e9ef, col2: 0xffffff, x: Math.cos(a2) * rr, y: cy + s * 0.32, z: Math.sin(a2) * rr, sx: s * 0.85, sy: s * 0.2, sz: s * 0.85, jit: 0.15, shade: 0.05 });
    }
    return b;
  });

  /* ---------------------------------------------------------------- geometrías cacheadas */
  var CACHE = {};
  F.geo = function (id, v, D) {
    v = v | 0; D = D === undefined ? 1 : D | 0;
    var k = id + '|' + v + '|' + D;
    if (CACHE[k]) return CACHE[k];
    var sp = SP[id]; if (!sp) return null;
    var seed = 0; for (var i = 0; i < id.length; i++) seed = seed * 31 + id.charCodeAt(i);
    var b = sp.fn(F.rnd(seed * 7 + v * 1013 + 17), D);
    return (CACHE[k] = b.geo());
  };
  F.verts = function (id, D) { var g = F.geo(id, 0, D); return g ? g.attributes.position.count : 0; };

  /* ---------------------------------------------------------------- material con viento */
  var MAT = null, U = { uT: { value: 0 }, uW: { value: 1 } };
  F.mat = function () {
    if (MAT) return MAT;
    MAT = new T.MeshLambertMaterial({ vertexColors: true });
    MAT.onBeforeCompile = function (sh) {
      sh.uniforms.uT = U.uT; sh.uniforms.uW = U.uW;
      sh.vertexShader = 'uniform float uT;\nuniform float uW;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n' +
        '#ifdef USE_INSTANCING\n' +
        '  float fh = max(0.0, position.y - 1.2);\n' +
        '  float fp = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17;\n' +
        '  transformed.x += sin(uT * 1.3 + fp) * 0.018 * fh * uW;\n' +
        '  transformed.z += cos(uT * 1.1 + fp * 1.3) * 0.014 * fh * uW;\n' +
        '#endif\n');
    };
    MAT.customProgramCacheKey = function () { return 'flora_aethrion_v1'; };
    return MAT;
  };
  F.tick = function (t) { U.uT.value = t; };
  var _lastW = 0;
  function windClock() { var t = performance.now(); if (t !== _lastW) { _lastW = t; U.uT.value = t / 1000; } }
  F._wind = windClock;
  F.wind = function (k) { U.uW.value = k; };

  /* ---------------------------------------------------------------- plantaciones instanciadas */
  F.bosque = function (opt) {
    opt = opt || {};
    /* NV variantes por especie de árbol (cada variante es un dibujo más por parcela: 2 es buen equilibrio en móvil) */
    var P = opt.parcela || 200, D = opt.D === undefined ? 1 : opt.D, NV = opt.variantes || 2, list = [], out = { mallas: [], n: 0, cull: [] };
    return {
      add: function (id, x, y, z, s, ry, tint, v) { if (SP[id]) list.push([id, v === undefined ? (SP[id].tipo === 'arbol' ? (Math.abs(Math.floor(x * 7.31 + z * 3.17)) % NV) : 0) : v, x, y, z, s || 1, ry || 0, tint || 1]); return list.length; },
      n: function () { return list.length; },
      list: list,
      build: function (parent) {
        var groups = {}, i;
        for (i = 0; i < list.length; i++) { var it = list[i], k = it[0] + '|' + (SP[it[0]].tipo === 'mata' ? 0 : it[1]) + '|' + Math.floor(it[2] / P) + '|' + Math.floor(it[4] / P); (groups[k] || (groups[k] = [])).push(it); }
        var mat = F.mat(), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(), c = new T.Color();
        for (var k in groups) {
          var a = groups[k], parts = k.split('|'), base = F.geo(parts[0], +parts[1], D); if (!base) continue;
          var g = base.clone(), x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, ymax = 0;
          for (i = 0; i < a.length; i++) { x0 = Math.min(x0, a[i][2]); x1 = Math.max(x1, a[i][2]); z0 = Math.min(z0, a[i][4]); z1 = Math.max(z1, a[i][4]); ymax = Math.max(ymax, a[i][3]); }
          var R = (base.boundingSphere ? base.boundingSphere.radius : 8) * 1.4;
          g.boundingSphere = new T.Sphere(new T.Vector3((x0 + x1) / 2, ymax + 4, (z0 + z1) / 2), Math.hypot(x1 - x0, z1 - z0) / 2 + R);
          var im = new T.InstancedMesh(g, mat, a.length);
          for (i = 0; i < a.length; i++) {
            var t = a[i]; e.set(0, t[6], 0); q.setFromEuler(e); v.set(t[2], t[3], t[4]);
            var sx = t[5] * (0.92 + ((i * 37) % 17) / 100); sc.set(sx, t[5], sx);
            m4.compose(v, q, sc); im.setMatrixAt(i, m4); c.setRGB(t[7], t[7], t[7]); im.setColorAt(i, c);
          }
          im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
          im.onBeforeRender = windClock;
          im.name = 'flora_' + parts[0]; im.userData.flora = parts[0];
          (parent || scene).add(im); out.mallas.push(im); out.cull.push({ m: im, c: g.boundingSphere.center, r: g.boundingSphere.radius }); out.n += a.length;
        }
        return out;
      },
      dispose: function () { for (var i = 0; i < out.mallas.length; i++) { var m = out.mallas[i]; if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.dispose && m.dispose(); } out.mallas.length = 0; out.cull.length = 0; }
    };
  };
  /* para la galería y pruebas: una malla suelta */
  F.malla = function (id, v, D) { var m = new T.Mesh(F.geo(id, v, D), F.mat()); m.name = 'flora_' + id; return m; };
})();
