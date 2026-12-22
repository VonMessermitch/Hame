/* KD.PJ · personajes GLB de Koruna IV (Keller, Kryger, Vetr y el drunvak de galería).
   Los tres praguenses son una «piel»: el soldado del motor sigue decidiendo y animándose (LOCO50, poses de la escuadra) con sus
   mallas ocultas, y el modelo copia su esqueleto cada cuadro. El arma se dibuja en la mano real y la izquierda la busca con IK.
   Si un GLB no carga queda el soldado procedural, y el drunvak no aparece. */
(function () {
  'use strict'; var KD = window.KD = window.KD || {}, T = window.THREE, PJ = KD.PJ = { listo: {}, errores: [] };
  var DIR = 'assets/models/soldiers/', ARCH = { keller: 'praga_keller', kryger: 'praga_kryger', vetr: 'praga_vetr', praga_equipo: 'praga_equipo', drunvak: 'drunvak', drunvak_equipo: 'drunvak_equipo' };
  var ALT = { keller: 1.84, kryger: 1.86, vetr: 1.78 }, espera = [];
  function avisar() { espera = espera.filter(function (e) { if (!e.n.every(function (k) { return PJ.listo[k]; })) return true; try { e.fn(); } catch (x) { console.error('KD.PJ', x); } return false; }); }
  function cargar(k) {
    try {
      new T.GLTFLoader().load(DIR + ARCH[k] + '.glb', function (g) {
        g.scene.traverse(function (o) { if (!o.isMesh) return; o.frustumCulled = false; o.castShadow = true; if (/^correas/.test(o.name)) { o.material = o.material.clone(); o.material.polygonOffset = true; o.material.polygonOffsetFactor = -6; o.material.polygonOffsetUnits = -60; }   /* los tirantes no se cortan en los pliegues */
          var m = o.material; if (m) { if (m.map && typeof rend !== 'undefined' && rend.outputEncoding === T.LinearEncoding) { m.map.encoding = T.LinearEncoding; m.needsUpdate = true; } m.metalness = Math.min(m.metalness || 0, .25); m.roughness = Math.max(m.roughness || 0, .7); } });
        PJ.listo[k] = g.scene; avisar();
      }, undefined, function () { PJ.errores.push(k); console.warn('[KD] no cargó ' + ARCH[k] + '.glb'); });
    } catch (e) { PJ.errores.push(k); console.warn('[KD] sin GLTFLoader', e); }
  }
  PJ.cuando = function (n, fn) { espera.push({ n: n, fn: fn }); avisar(); };
  /* copia con esqueleto propio; geometría, materiales y texturas compartidos */
  function clonar(src) {
    var c = src.clone(true), par = new Map(); (function rec(a, b) { par.set(a, b); for (var i = 0; i < a.children.length; i++) rec(a.children[i], b.children[i]); })(src, c);
    par.forEach(function (b, a) { if (a.isSkinnedMesh) b.bind(new T.Skeleton(a.skeleton.bones.map(function (h) { return par.get(h); }), a.skeleton.boneInverses), a.bindMatrix.clone()); }); return c;
  }
  function crear(k, alt, piezas, extra) { var ad = window.PRAGA_MODELOS.adaptar(clonar(PJ.listo[k]), { altura: alt }); ad.piezas = ad.equipar(PJ.listo[piezas], extra); return ad; }
  function pos(o, v) { return (v || new T.Vector3()).setFromMatrixPosition(o.matrixWorld); }

  /* ---------------------------------------------------------------- piel de un soldado de la escuadra */
  PJ.vestir = function (id, m) { if (ALT[id] && m && m.g) PJ.cuando([id, 'praga_equipo'], function () { poner(id, m); }); return m; };
  function poner(id, m) {
    if (m.piel) return; var cas = null; try { cas = window.PRAGA_CASCO.make({ variant: id, own: true, detail: 2, strap: 'up', seed: 0 }); } catch (e) { }
    var ad = crear(id, ALT[id], 'praga_equipo', cas ? { casco: cas } : null), g = m.g, u = m.u, H = { ad: ad, arma: null, de: null, t: 0 };
    ad.g.scale.set(1 / g.scale.x, 1 / g.scale.y, 1 / g.scale.z); g.add(ad.g); ad.manos(.95, .75); m.piel = H;
    if (m.glow) { if (id === 'kryger') m.glow.position.set(-.13, .08, .2); else m.glow.visible = false; }
    function ocultar() { g.traverse(function (o) { if (!o.isMesh || o.isSprite) return; for (var p = o; p && p !== g; p = p.parent) if (p === ad.g) return; o.layers.set(31); }); }
    ocultar(); var a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), q = new T.Quaternion(), s1 = new T.Vector3(), M = new T.Matrix4();
    var alc = pos(ad.bones.aL).distanceTo(pos(ad.bones.eL)) + pos(ad.bones.eL).distanceTo(pos(ad.bones.mL)) + .06, CODO = { R: new T.Vector3(-.55, -.8, -.25), L: new T.Vector3(.4, -.9, -.05) }, k = ALT[id] / (2.05 * g.scale.y), kx = k * .62, kArma = 1;
    /* punto del soldado del motor (hombros anchos y bajos, cabeza grande) llevado a las proporciones del modelo */
    function traer(v) { g.worldToLocal(v); v.x *= kx * g.scale.x; v.y = v.y * k * g.scale.y; v.z *= k * g.scale.z; return ad.g.localToWorld(v); }
    H.tick = function (wp, dt, loco, apoya) {
      H.t -= dt; if (H.t <= 0) { H.t = 1; ocultar(); }   /* el motor agrega mallas tarde (pies y botas de LOCO2) */
      g.updateMatrixWorld(true); ad.copiar(u, g, loco);
      if (wp !== H.de) {
        if (H.arma) ad.g.remove(H.arma); H.de = wp; H.arma = wp ? wp.clone(true) : null;
        if (H.arma) { H.arma.traverse(function (o) { o.layers.set(0); }); H.arma.position.set(0, 0, 0); H.arma.rotation.set(0, 0, 0); H.arma.scale.set(1, 1, 1); H.arma.updateMatrixWorld(true); var bx = new T.Box3().setFromObject(H.arma), l = Math.max(bx.max.x - bx.min.x, bx.max.y - bx.min.y, bx.max.z - bx.min.z); H.larga = l > .7; kArma = H.larga ? (id === 'keller' ? 1.5 : 1.2) / l : 1 / g.scale.y; ad.g.add(H.arma); }
      }
      var w = H.arma; if (!w) return; w.visible = !!(wp.parent && wp.visible); if (!w.visible) return;
      var der = wp.parent === u.mR, lado = wp.parent === u.mL ? 'L' : 'R', mano = lado === 'L' ? u.mL : u.mR, sk = ad.sockets[lado === 'L' ? 'mano_izq' : 'mano_der'];
      wp.matrixWorld.decompose(a, q, s1); pos(mano, c); a.sub(c).multiplyScalar(kArma / g.scale.y); traer(c); var F = new T.Vector3(0, -1, 0).applyQuaternion(q), A = new T.Vector3(0, 0, 1).applyQuaternion(q), D = new T.Vector3().crossVectors(F, A);   /* cañón, arriba y derecha del arma */
      if (wp.parent === mano) { ad.alcanzar(lado, c, CODO[lado], lado === 'R' && H.larga ? ad.manoHacia('R', F.clone().multiplyScalar(.8).addScaledVector(A, -.1).addScaledVector(D, -.25), D.clone().negate().addScaledVector(A, .35)) : null); pos(sk, c); }
      if (loco) { if (lado === 'L') { pos(u.mR, b); ad.alcanzar('R', traer(b), CODO.R); } else if (!apoya) { pos(u.mL, b); ad.alcanzar('L', traer(b), CODO.L); } }
      M.compose(a.add(c), q, s1.setScalar(kArma)).premultiply(new T.Matrix4().copy(ad.g.matrixWorld).invert()); M.decompose(w.position, w.quaternion, w.scale); w.updateMatrixWorld(true);
      if (der && apoya) { var ho = pos(ad.bones.aL, c); for (var y = H.larga ? -.85 : -.05; ; y += .1) { b.set(0, y, H.larga ? -.02 : 0); w.localToWorld(b); if (y > -.35 || b.distanceTo(ho) < alc) break; } ad.alcanzar('L', b, CODO.L, H.larga ? ad.manoHacia('L', F.clone().multiplyScalar(.75).addScaledVector(D, .55).addScaledVector(A, .1), A) : null); }   /* mano izquierda en el guardamanos */
    };
  }

  /* ---------------------------------------------------------------- drunvak */
  PJ.drunvak = function () {
    var ad = crear('drunvak', 1.55, 'drunvak_equipo'), P = {}; ad.manos(1.05, 1.05);
    ad.g.traverse(function (o) { if (ad.piezas.indexOf(o.name) >= 0 && o.parent && o.parent.name === 'eq_' + o.name) P[o.name] = o; });
    ad.arma = function (pistola) { if (P.espada) P.espada.visible = !pistola; if (P.pistola_mano) P.pistola_mano.visible = !!pistola; if (P.pistola) P.pistola.visible = !pistola; }; ad.arma(false); ad.pz = P;
    return ad;
  };
  Object.keys(ARCH).forEach(cargar);
})();
