/* =====================================================================================================
   FLAK88GLB · Flak 18/36 de 88 mm con modelo GLB riggeado (recurso reutilizable, todos los modos)
   Modelo: «Flak 18-36 88mm Anti-Aircraft cannon» de bear17 (Sketchfab), CC-BY 4.0. Ver docs/CREDITOS_MODELOS.md.
   Archivo: assets/models/artillery/flak88_rig.glb  (generado con tools/artilleria/convertir_flak88.mjs)

   Esqueleto (nodos del GLB, metros y ejes del juego, cañón hacia +z):
     f88_base   cruz, patas, gatos de nivelación y pedestal    -> raíz del arma (fijo)
     f88_yaw    cureña superior, volantes, asiento y mira      -> userData.yaw    (pivote y = 0,90)
     f88_pitch  cuna, recuperadores, bandeja y arco de elevación-> userData.pitch  (muñones y = 1,77, z = 0,16)
     f88_barrel tubo y culata (retroceso)                      -> userData.barrel
   La boca (userData.muzzles[0]) queda en la punta del tubo.

   Envuelve flak88_30 (src/v30_lib.js) sin cambiarle la API: devuelve el arma procedural al instante (así la
   lógica, la dotación y los colliders funcionan igual) y, cuando el GLB termina de cargar, cambia la malla
   de cada pieza por la del modelo. Reutiliza las animaciones existentes: retroceso (gunKick30), giro y
   elevación (userData.yaw / pitch), poses de la dotación ('lay', 'load88') e IK de las manos del MRAE.
   Si el GLB falla o no hay GLTFLoader, queda el modelo procedural.
   Presupuesto: 14,7 k triángulos (vehículo/artillería: 4k–15k), 6 draw calls, texturas JPEG de 512 px.
   ===================================================================================================== */
(function () {
  'use strict';
  if (typeof flak88_30 !== 'function' || typeof THREE === 'undefined') return;
  var T3 = THREE, URL = 'assets/models/artillery/flak88_rig.glb';
  var PIV_PITCH = new T3.Vector3(0, 0.8675, 0.1575);   // relativo al grupo yaw (y = 0,90)
  var MUZZLE = new T3.Vector3(0, 0.175, 4.46);         // relativo al grupo pitch/barrel
  var F = window.FLAK88GLB = { listo: false, fallo: null, partes: null, pend: [], n: 0 };

  function cargar() {
    if (F.cargando) return; F.cargando = true;
    try {
      if (!T3.GLTFLoader) throw new Error('sin GLTFLoader');
      new T3.GLTFLoader().load(URL, function (gl) {
        try {
          var P = {};
          ['base', 'yaw', 'pitch', 'barrel'].forEach(function (k) {
            var n = gl.scene.getObjectByName('f88_' + k); if (!n) throw new Error('falta f88_' + k);
            n.position.set(0, 0, 0); n.rotation.set(0, 0, 0); n.updateMatrixWorld(true);
            n.traverse(function (o) {
              if (!o.isMesh) return;
              o.castShadow = true; o.receiveShadow = true; o.frustumCulled = true;
              var m = o.material; if (m) { m.metalness = 0.15; m.roughness = 0.85; m.envMapIntensity = 0; m.needsUpdate = true; }
            });
            P[k] = n;
          });
          F.partes = P; F.listo = true;
          var q = F.pend; F.pend = []; q.forEach(aplicar);
        } catch (e) { F.fallo = e.message; console.warn('[FLAK88GLB]', e); }
      }, undefined, function (e) { F.fallo = String(e && e.message || e); console.warn('[FLAK88GLB] no cargó', F.fallo); });
    } catch (e) { F.fallo = e.message; }
  }

  function ocultarProc(grp) { grp.children.forEach(function (c) { if (c.isMesh && !c.userData.f88glb) c.visible = false; }); }
  function poner(grp, parte) { var c = parte.clone(true); c.traverse(function (o) { o.userData.f88glb = 1; }); c.userData.f88glb = 1; grp.add(c); return c; }

  function aplicar(g) {
    var u = g.userData; if (!u || !u.yaw || u.f88glb) return;
    if (u.wheels) return;   // en transporte (con ruedas) se deja el modelo procedural
    var P = F.partes;
    ocultarProc(g); ocultarProc(u.yaw); ocultarProc(u.barrel);
    const bc = poner(g, P.base); if (u.baseRot) bc.rotation.y = u.baseRot; poner(u.yaw, P.yaw); poner(u.pitch, P.pitch); poner(u.barrel, P.barrel);
    u.yaw.position.y = 0.9; u.pitch.position.copy(PIV_PITCH);
    if (u.muzzles && u.muzzles[0]) u.muzzles[0].position.copy(MUZZLE);
    u.f88glb = true; F.n++;
  }

  var orig = flak88_30;
  flak88_30 = function (o) {
    var g = orig.apply(this, arguments);
    try {
      if (o && o.wheels) g.userData.wheels = true;
      if (o && o.proc) return g;   // {proc:true} fuerza el modelo procedural
      if (F.listo) aplicar(g); else { F.pend.push(g); cargar(); }
    } catch (e) { console.warn('[FLAK88GLB]', e); }
    return g;
  };
  if (typeof LIB30 === 'object' && LIB30) LIB30.flak88 = flak88_30;
  F.aplicar = aplicar; F.precargar = cargar;
})();
