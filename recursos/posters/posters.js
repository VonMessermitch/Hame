/* =========================================================================
   recursos/posters/posters.js — CARTELES reutilizables (imagen embebida en posters_data.js)

   API: window.POSTERS
     .lista()                          ids disponibles
     .tex(id)                          THREE.Texture compartida (se carga una sola vez, lineal como el resto del motor)
     .mat(id)                          MeshLambertMaterial compartido (DoubleSide)
     .malla(id, alto)                  plano con la proporción del cartel, 'alto' en metros (1.3 por defecto)
     .poner(padre, id, x, y, z, ry, alto)   crea la malla, la ubica y la agrega a 'padre'
     .vestir(malla, id)                cambia la imagen de un plano existente manteniendo su alto
   Mapa XXI (Varesk): al construirse el mapa reemplaza uno de cada dos carteles de canvas del nivel
   («¡Alistaos!») por «Für die Heimat immer» gira 180° los que tenían el frente contra la pared (se leían en espejo) y muda a una fachada libre los que flotaban o tapaban una ventana. Vale para todos los modos que usan el mapa 21
   (Las Dos Lunas, Capítulo 21/1, Black Sky, Black Auferstehung sobre el 21).
   ========================================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  var P = window.POSTERS = { n21: 0, err: null };
  var TEX = {}, MAT = {};
  function datos(id) { return (window.POSTERS_DATA || {})[id] || null; }

  P.lista = function () { return Object.keys(window.POSTERS_DATA || {}); };
  P.tex = function (id) {
    if (TEX[id]) return TEX[id];
    var d = datos(id); if (!d || typeof THREE === 'undefined') return null;
    var t = new THREE.TextureLoader().load(d.src);
    t.anisotropy = 4;
    return (TEX[id] = t);
  };
  P.mat = function (id) {
    if (MAT[id]) return MAT[id];
    var t = P.tex(id); if (!t) return null;
    return (MAT[id] = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
  };
  P.malla = function (id, alto) {
    var d = datos(id), m = P.mat(id); if (!d || !m) return null;
    var h = alto || 1.3;
    var me = new THREE.Mesh(new THREE.PlaneGeometry(h * (d.aspecto || 2 / 3), h), m);
    me.castShadow = false; me.userData.poster = id;
    return me;
  };
  P.poner = function (padre, id, x, y, z, ry, alto) {
    var me = P.malla(id, alto); if (!me) return null;
    me.position.set(x, y, z); me.rotation.y = ry || 0;
    if (padre) padre.add(me);
    return me;
  };
  P.vestir = function (me, id) {
    var d = datos(id), m = P.mat(id); if (!d || !m || !me || !me.geometry) return false;
    var pr = me.geometry.parameters || {};
    if (pr.width && pr.height) me.scale.x = (pr.height * (d.aspecto || 2 / 3)) / pr.width;
    me.material = m; me.userData.poster = id;
    return true;
  };

  /* ---------------------------------------------------------------- mapa XXI */
  function esCartel21(o) {
    if (!o.isMesh || !o.geometry || o.geometry.type !== 'PlaneGeometry' || !o.material || !o.material.map) return false;
    var im = o.material.map.image;
    return !!(im && im.width === 256 && im.height === 352);   /* tamaño del canvas de posterTex21 */
  }
  function vestir21() {
    var V = window.VARESK21 && VARESK21.V; if (!V || !V.g) return;
    var c = [];
    V.g.traverse(function (o) { if (esCartel21(o)) c.push(o); });
    c.sort(function (a, b) { return (a.position.x - b.position.x) || (a.position.z - b.position.z); });
    var n = 0;
    for (var i = 0; i < c.length; i++) if (i % 2 === 0 && P.vestir(c[i], 'fuer_die_heimat')) n++;
    P.n21 = n; P.total21 = c.length; P._c21 = c;
  }
  /* ---------------------------------------------------------------- validación y reubicación por rayos
     Un cartel está bien puesto si detrás de sus 4 esquinas y su centro hay pared plana a menos de 0,3 m y
     delante no hay nada en 1,8 m. Si no (flota en la plaza, cuelga en el hueco de una ventana, quedó tapado),
     se muda a la fachada libre más cercana de un edificio registrado. */
  function Muros(raiz, excl) {
    var L = [], sph = new THREE.Sphere();
    raiz.updateMatrixWorld(true);
    raiz.traverse(function (o) {
      if (!o.isMesh || o.isSprite || excl.indexOf(o) >= 0 || !o.geometry) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      sph.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      L.push({ o: o, c: sph.center.clone(), r: sph.radius });
    });
    return L;
  }
  function cerca(L, p, rad) {
    var out = [];
    for (var i = 0; i < L.length; i++) { var e = L[i]; if (e.c.distanceTo(p) - e.r < rad) out.push(e.o); }
    return out;
  }
  /* Subconjunto de triángulos (en mundo) de las mallas 'objs' que caen en la caja centro±r: así los rayos
     no recorren mallas fusionadas de 80 000 triángulos cada vez. T = { v: Float32Array (9 por tri), o: objeto por tri, n } */
  var _m4 = null, _bx = null, _a = null, _b = null, _c = null;
  function tris(objs, c, r) {
    _m4 = _m4 || new THREE.Matrix4(); _bx = _bx || new THREE.Box3(); _a = _a || new THREE.Vector3(); _b = _b || new THREE.Vector3(); _c = _c || new THREE.Vector3();
    var V = [], O = [];
    for (var k = 0; k < objs.length; k++) {
      var m = objs[k]; if (m.isInstancedMesh || !m.geometry || !m.geometry.attributes.position) continue;
      var g = m.geometry, pos = g.attributes.position, idx = g.index, mw = m.matrixWorld;
      _m4.copy(mw).invert();
      _bx.makeEmpty();
      for (var q = 0; q < 8; q++) { _a.set(c.x + (q & 1 ? r : -r), c.y + (q & 2 ? r : -r), c.z + (q & 4 ? r : -r)).applyMatrix4(_m4); _bx.expandByPoint(_a); }
      var x0 = _bx.min.x, y0 = _bx.min.y, z0 = _bx.min.z, x1 = _bx.max.x, y1 = _bx.max.y, z1 = _bx.max.z, A = pos.array, st = pos.itemSize || 3;
      if (pos.isInterleavedBufferAttribute) { st = pos.data.stride; A = pos.data.array; }
      var off = pos.offset || 0, nt = idx ? idx.count / 3 : pos.count / 3, I = idx ? idx.array : null;
      for (var t = 0; t < nt; t++) {
        var i0 = I ? I[t * 3] : t * 3, i1 = I ? I[t * 3 + 1] : t * 3 + 1, i2 = I ? I[t * 3 + 2] : t * 3 + 2;
        var a0 = i0 * st + off, a1 = i1 * st + off, a2 = i2 * st + off;
        var ax = A[a0], bx = A[a1], cx = A[a2];
        if ((ax < x0 && bx < x0 && cx < x0) || (ax > x1 && bx > x1 && cx > x1)) continue;
        var az = A[a0 + 2], bz = A[a1 + 2], cz = A[a2 + 2];
        if ((az < z0 && bz < z0 && cz < z0) || (az > z1 && bz > z1 && cz > z1)) continue;
        var ay = A[a0 + 1], by = A[a1 + 1], cy = A[a2 + 1];
        if ((ay < y0 && by < y0 && cy < y0) || (ay > y1 && by > y1 && cy > y1)) continue;
        _a.set(ax, ay, az).applyMatrix4(mw); _b.set(bx, by, bz).applyMatrix4(mw); _c.set(cx, cy, cz).applyMatrix4(mw);
        V.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z); O.push(m);
      }
    }
    return { v: new Float32Array(V), o: O, n: O.length };
  }
  var _ray = null, _t0 = null, _t1 = null, _t2 = null, _hp = null;
  /* rayo contra el subconjunto; ambos lados de cada triángulo; {distance, point, object, normal} o null */
  function rayo(T, o, d, far) {
    _ray = _ray || new THREE.Ray(); _t0 = _t0 || new THREE.Vector3(); _t1 = _t1 || new THREE.Vector3(); _t2 = _t2 || new THREE.Vector3(); _hp = _hp || new THREE.Vector3();
    _ray.set(o, d);
    var best = null, bd = far, v = T.v;
    for (var i = 0; i < T.n; i++) {
      var k = i * 9;
      _t0.set(v[k], v[k + 1], v[k + 2]); _t1.set(v[k + 3], v[k + 4], v[k + 5]); _t2.set(v[k + 6], v[k + 7], v[k + 8]);
      if (!_ray.intersectTriangle(_t0, _t1, _t2, false, _hp)) continue;
      var dd = _hp.distanceTo(o); if (dd > bd) continue;
      bd = dd; best = best || {}; best.distance = dd; best.point = _hp.clone(); best.object = T.o[i];
      best.normal = new THREE.Vector3().subVectors(_t1, _t0).cross(_t2.clone().sub(_t0)).normalize();
    }
    return best;
  }
  /* p: centro (mundo), n: normal del frente (horizontal), hw/hh: medio ancho/alto */
  function valido(objs, p, n, hw, hh) {
    var lado = new THREE.Vector3(n.z, 0, -n.x), back = n.clone().negate();
    /* primero lo barato: delante libre, visible desde 1,5 m, pared detrás del centro */
    if (rayo(objs, p.clone().addScaledVector(n, 0.05), n, 1.8)) return false;
    var f2 = p.clone().addScaledVector(n, 0.05); f2.y -= hh * 0.9;
    if (rayo(objs, f2, n, 1.2)) return false;
    var ojo = p.clone().addScaledVector(n, 1.5), hv = rayo(objs, ojo, back, 1.6);
    if (!hv || hv.distance < 1.5 - 0.06) return false;   /* sin pared detrás o algo se cruza (cartel hundido) */
    var obj = hv.object, d0 = hv.distance - 1.5 + 0.12;
    /* 5×5 puntos con un margen del 15 % alrededor del papel, todos sobre el mismo muro y a la misma
       profundidad (±1,5 cm): ni ventanas, ni marcos, ni persianas cerca */
    var orden = [[-2, -2], [2, -2], [-2, 2], [2, 2], [0, -2], [0, 2], [-2, 0], [2, 0]];
    for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) if (Math.abs(a) < 2 && Math.abs(b) < 2) orden.push([a, b]);
    for (var i = 0; i < orden.length; i++) {
      var o = p.clone().addScaledVector(lado, orden[i][0] * .575 * hw); o.y += orden[i][1] * .575 * hh; o.addScaledVector(n, 0.12);
      var h = rayo(objs, o, back, 0.45);
      if (!h || h.object !== obj || Math.abs(h.distance - d0) > 0.015) return false;
    }
    return true;
  }
  function medidas(o) {
    var pr = o.geometry.parameters || {}, s = o.getWorldScale(new THREE.Vector3());
    return [Math.abs((pr.width || 0.9) * s.x) / 2, Math.abs((pr.height || 1.3) * s.y) / 2];
  }
  /* busca una fachada libre en una lista de casas {x,z,a?,w,d,door?|doors?} (coords locales, mundo x = X0 + x).
     Devuelve {p, n} en coordenadas de mundo o null. */
  var EJE_Y = null;
  function buscarLugar(L, casas, usados, hw, hh, X0, suelo, sep) {
    EJE_Y = EJE_Y || new THREE.Vector3(0, 1, 0);
    var caras = [['n', 0, -1], ['s', 0, 1], ['w', -1, 0], ['e', 1, 0]], ts = [-.3, .3, 0, -.15, .15];
    for (var i = 0; i < casas.length; i++) {
      var b = casas[i], ang = b.a || 0, sinPuerta = [].concat(b.door || [], b.doors || []), T = null;
      for (var k = 0; k < 4; k++) {
        var cf = caras[k];
        if (sinPuerta.indexOf(cf[0]) >= 0) continue;   /* la cara de la puerta queda libre para el paso */
        var half = cf[1] ? b.w / 2 : b.d / 2, len = cf[1] ? b.d : b.w;
        var n = new THREE.Vector3(cf[1], 0, cf[2]).applyAxisAngle(EJE_Y, ang);
        for (var t = 0; t < ts.length; t++) {
          var off = new THREE.Vector3(cf[1] ? 0 : ts[t] * len, 0, cf[1] ? ts[t] * len : 0).applyAxisAngle(EJE_Y, ang);
          var px = b.x + n.x * (half + 1.6) + off.x, pz = b.z + n.z * (half + 1.6) + off.z;
          var gy = 0; try { gy = suelo ? +suelo(px, pz) || 0 : 0; } catch (e) { }
          var org = new THREE.Vector3(X0 + px, gy + 1.75, pz);
          /* separación antes de tirar rayos (lo caro) */
          var lejos = true; for (var u0 = 0; u0 < usados.length; u0++) if (usados[u0].distanceTo(org) < (sep || 5) + 2) { lejos = false; break; }
          if (!lejos) continue;
          if (!T) { var cc = new THREE.Vector3(X0 + b.x, org.y, b.z), rr = Math.max(b.w, b.d) / 2 + 5; T = tris(cerca(L, cc, rr), cc, rr); }
          var objs = T;
          var h = rayo(T, org, n.clone().negate(), 3.2); if (!h) continue;
          var fn = h.normal.clone(); if (fn.dot(n) < 0) fn.negate(); fn.y = 0;
          if (fn.lengthSq() < 0.5) continue; fn.normalize();
          if (fn.dot(n) < 0.95) continue;
          var p = h.point.clone().addScaledVector(fn, 0.03);
          if (Math.abs(p.y - org.y) > 0.01) p.y = org.y;
          var ya = false; for (var u = 0; u < usados.length; u++) if (usados[u].distanceTo(p) < (sep || 5)) { ya = true; break; }
          if (ya || !valido(objs, p, fn, hw, hh)) continue;
          return { p: p, n: fn };
        }
      }
    }
    return null;
  }
  function ubicar(raiz, o, p, n) {
    raiz.updateMatrixWorld(true);
    if (o.parent !== raiz) { if (o.parent) o.parent.remove(o); raiz.add(o); }
    var sx = Math.abs(o.scale.x);
    o.position.copy(raiz.worldToLocal(p.clone())); o.rotation.set(0, Math.atan2(n.x, n.z), 0); o.scale.set(sx, 1, 1);
    o.matrixAutoUpdate = true; o.updateMatrix(); o.updateMatrixWorld(true);
  }
  function mudar(V, L, o, usados) {
    var B = (window.VARESK21 && VARESK21.buildings) || [], X21 = VARESK21.X21 || 0;
    var wp = o.getWorldPosition(new THREE.Vector3()), lx = wp.x - X21, m = medidas(o);
    var bs = B.filter(function (b) { return b.w > 4 && b.d > 4; })
      .map(function (b) { return [b, (b.x - lx) * (b.x - lx) + (b.z - wp.z) * (b.z - wp.z)]; })
      .sort(function (a, b) { return a[1] - b[1]; }).slice(0, 30).map(function (e) { return e[0]; });
    var r = buscarLugar(L, bs, usados, m[0], m[1], X21, VARESK21.vfl);
    if (!r) return false;
    ubicar(V.g, o, r.p, r.n); usados.push(r.p);
    return true;
  }
  /* API genérica: cuelga 'cuantos' carteles nuevos en fachadas libres de 'casas', repartidos por el mapa.
     o = { raiz (Object3D donde se agregan), mallas (Object3D o lista con la geometría contra la que se valida),
           casas, X0, suelo(x,z), cuantos, ids:[...], alto, sep } */
  P.colgar = function (o) {
    var raiz = o.raiz, ids = o.ids || P.lista(), alto = o.alto || 1.3, cuantos = o.cuantos || 8, sep = o.sep || 25;
    var L = [], src = Array.isArray(o.mallas) ? o.mallas : [o.mallas || raiz];
    for (var s = 0; s < src.length; s++) L = L.concat(Muros(src[s], []));
    var casas = (o.casas || []).filter(function (b) { return b.w > 4 && b.d > 4; });
    /* orden repartido: barajado determinista para no amontonarlos en la primera manzana */
    casas = casas.map(function (b, i) { return [b, Math.sin(i * 12.9898 + 4.1) * 43758.5453 % 1]; }).sort(function (a, b) { return a[1] - b[1]; }).map(function (e) { return e[0]; });
    var usados = [], out = [], i = 0, fj = (o.fijos || []).slice();
    /* lugares precalculados: solo se validan (barato); si alguno ya no sirve se busca otro en las casas */
    function fijo() {
      var f = fj.shift(), id = ids[out.length % ids.length], d = datos(id); if (!d) return;
      var p = new THREE.Vector3((o.X0 || 0) + f[0], f[1], f[2]), n = new THREE.Vector3(f[3], 0, f[4]);
      if (!valido(tris(cerca(L, p, 3), p, 3), p, n, alto * (d.aspecto || 2 / 3) / 2, alto / 2)) { P.fijosMal = (P.fijosMal || 0) + 1; return; }
      var me = P.malla(id, alto); ubicar(raiz, me, p, n); usados.push(p); out.push(me);
    }
    function una() {
      if (fj.length) return fijo();
      var id = ids[out.length % ids.length], d = datos(id), b = casas[i++]; if (!d || !b) return;
      var r = buscarLugar(L, [b], usados, alto * (d.aspecto || 2 / 3) / 2, alto / 2, o.X0 || 0, o.suelo, sep);
      if (!r) return;
      var me = P.malla(id, alto); ubicar(raiz, me, r.p, r.n); usados.push(r.p); out.push(me);
    }
    if (!o.async) { while ((fj.length || i < casas.length) && out.length < cuantos) una(); if (o.fin) o.fin(out); return out; }
    /* en segundo plano, de a pocas casas por tanda, para no trabar la carga en el teléfono */
    (function tanda() {
      var t0 = Date.now();
      while ((fj.length || i < casas.length) && out.length < cuantos && Date.now() - t0 < 12) una();
      P.cpu = (P.cpu || 0) + Date.now() - t0; P.maxTanda = Math.max(P.maxTanda || 0, Date.now() - t0);
      if ((fj.length || i < casas.length) && out.length < cuantos && !(o.cancelar && o.cancelar())) setTimeout(tanda, 40); else if (o.fin) o.fin(out);
    })();
    return out;
  };

  /* ---------------------------------------------------------------- Varnholt (nivel 18) */
  /* lugares hallados con la búsqueda completa (x, y, z locales sin X18; normal nx, nz): plaza, cuartel, estación, manzanas */
  var FIJOS18 = [[157.491, 1.75, -754.191, 0, 1], [-71.329, 1.75, -678.433, 1, 0], [80.921, 1.75, -634.213, 0, 1], [-79.374, 1.75, -735.51, 0, -1],
    [36.4, 1.75, -882.53, 0, -1], [115.272, 1.75, -634.051, 0, 1], [18.328, 1.75, -734.425, 0, -1], [-18.077, 1.75, -561.584, -1, 0],
    [145.855, 1.75, -590.073, 0, 1], [17.858, 1.75, -567.672, 1, 0], [-98.811, 1.75, -581.814, -1, 0], [46.454, 1.75, -669.304, -1, 0]];
  function varn18() {
    var K = typeof K18 !== 'undefined' ? K18 : null, W = typeof W18 !== 'undefined' ? W18 : null;
    if (!K || !K.casas || !W || !W.ms || P._v18 === W) return;
    P._v18 = W;
    var g = new THREE.Group(); g.name = 'carteles18'; scene.add(g);
    var X = typeof X18 !== 'undefined' ? X18 : 0, t0 = Date.now();
    P.casas18 = K.casas.length;
    P.colgar({ raiz: g, mallas: wrap(W.ms), casas: K.casas, X0: X, cuantos: 12, sep: 30, async: true, fijos: FIJOS18,
      cancelar: function () { return typeof W18 === 'undefined' || W18 !== W; },
      suelo: function (x, z) { return window.VARN18 && VARN18.suelo ? VARN18.suelo(x, z, 3) : 0; },
      fin: function (r) { P.n18 = r.length; P.ms18 = Date.now() - t0; } });
  }
  function wrap(list) { return { traverse: function (f) { list.forEach(function (m) { m.traverse(f); }); }, updateMatrixWorld: function () { list.forEach(function (m) { m.updateMatrixWorld(true); }); } }; }
  (function enganchar18() {
    if (typeof window.buildVarn18 !== 'function') return;
    var orig = window.buildVarn18;
    window.buildVarn18 = function () { var r = orig.apply(this, arguments); try { varn18(); } catch (e) { P.err18 = String(e && e.stack || e); } return r; };
  })();

  /* al cargar la fase (mapa ya fusionado y ubicado): orientación y reubicación */
  function orientar21() {
    var V = window.VARESK21 && VARESK21.V, c = P._c21; if (!V || !V.g || !c || P._or21) return;
    P._or21 = true;
    var giro = 0, mov = 0, fal = 0;
    var L = Muros(V.g, c), usados = [], w = new THREE.Vector3(), q = new THREE.Quaternion(), nz = new THREE.Vector3();
    for (var i = 0; i < c.length; i++) {
      var o = c[i];
      o.getWorldPosition(w); nz.set(0, 0, 1).applyQuaternion(o.getWorldQuaternion(q)); nz.y = 0; nz.normalize();
      if (o.matrixWorld.determinant() < 0) nz.negate();
      var m = medidas(o), objs = tris(cerca(L, w, 3), w, 3);
      if (valido(objs, w, nz, m[0], m[1])) { usados.push(w.clone()); continue; }
      /* ¿al revés? (frente contra la pared: se leía en espejo) */
      var nn = nz.clone().negate();
      if (valido(objs, w, nn, m[0], m[1])) { o.rotation.y += Math.PI; o.updateMatrix(); giro++; usados.push(w.clone()); continue; }
      if (mudar(V, L, o, usados)) mov++; else fal++;
    }
    P.girados21 = giro; P.movidos21 = mov; P.sinLugar21 = fal;
  }
  function reg() {
    if (!window.VARESK21 || !VARESK21.ext) return false;
    VARESK21.ext({ id: 'posters21', build: function () { try { vestir21(); setTimeout(function () { try { orientar21(); } catch (e) { P.err = String(e); } }, 0); } catch (e) { P.err = String(e); } },
      load: function () { try { orientar21(); } catch (e) { P.err = String(e); } } });
    return true;
  }
  if (!reg()) { var k = 0, iv = setInterval(function () { if (reg() || ++k > 60) clearInterval(iv); }, 100); }
})();
