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
   («¡Alistaos!») por «Für die Heimat immer» y gira 180° los que tenían el frente contra la pared (se leían en espejo). Vale para todos los modos que usan el mapa 21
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
  /* al cargar la fase (mapa ya fusionado y ubicado): orientación */
  function orientar21() {
    var V = window.VARESK21 && VARESK21.V, c = P._c21; if (!V || !V.g || !c || P._or21) return;
    P._or21 = true;
    var giro = 0;
    V.g.updateMatrixWorld(true);
    /* el plano es DoubleSide: si su frente (+Z) mira a la pared, desde la calle se ve el reverso en espejo.
       Se busca con un rayo a cada lado qué lado está tapado y se gira el cartel 180° si hace falta. */
    var muros = [];
    V.g.traverse(function (o) { if (o.isMesh && !o.isSprite && c.indexOf(o) < 0) muros.push(o); });
    var rc = new THREE.Raycaster(), w = new THREE.Vector3(), q = new THREE.Quaternion(), nz = new THREE.Vector3();
    function tapado(o, s) {
      rc.set(w.clone().addScaledVector(nz, s * 0.04), nz.clone().multiplyScalar(s)); rc.far = 0.8;
      return rc.intersectObjects(muros, false).length > 0;
    }
    for (var i = 0; i < c.length; i++) {
      var o = c[i];
      o.getWorldPosition(w); nz.set(0, 0, 1).applyQuaternion(o.getWorldQuaternion(q));
      if (o.matrixWorld.determinant() < 0) nz.negate();
      if (tapado(o, 1) && !tapado(o, -1)) { o.rotation.y += Math.PI; o.updateMatrix(); giro++; }
    }
    P.girados21 = giro;
  }
  function reg() {
    if (!window.VARESK21 || !VARESK21.ext) return false;
    VARESK21.ext({ id: 'posters21', build: function () { try { vestir21(); setTimeout(function () { try { orientar21(); } catch (e) { P.err = String(e); } }, 0); } catch (e) { P.err = String(e); } },
      load: function () { try { orientar21(); } catch (e) { P.err = String(e); } } });
    return true;
  }
  if (!reg()) { var k = 0, iv = setInterval(function () { if (reg() || ++k > 60) clearInterval(iv); }, 100); }
})();
