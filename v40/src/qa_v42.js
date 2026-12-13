/* =========================================================================
   v40/src/qa_v42.js — pruebas de diagnóstico del esqueleto, la fusión de
   mallas, la animación, el apuntado y el ragdoll de la v42.

   Qué hace
   --------
   Expone `AETH.v42.qa.ejecutar()`, que devuelve un informe con una entrada
   por prueba (ok / detalle / datos medidos). No usa mocks: mide las figuras
   reales del nivel en curso y crea figuras desechables con los mismos
   constructores del juego (`human()`, `mergeHuman()`, `mkRag()`, `updRag()`).

   También `AETH.v42.qa.consola()` imprime el informe en tabla.

   Pruebas
   -------
     anatomia    cadena de articulaciones, offsets locales, NaN/Inf, pies
     fusion      mallas antes/después, caja envolvente, pivotes, NaN
     marcha      alternancia de piernas, amplitud, cadera/columna/cuello
     fps         mismo tiempo total a 60 y 120 Hz → misma postura
     reposo      quieto no genera vaivén ni desplazamiento
     sentado     dos piernas adelante (conductor/agachado) no genera paso
     apuntado    arma en la mano, bala = dirección de cámara, ángulo cañón
     ragdoll     activación, articulaciones dentro de límites, sin hundirse
     rendimiento coste por figura de la capa de esqueleto

   Se inyecta desde v40/tools/build_v40.py en la v42 y posteriores.
   ========================================================================= */
(function (g) {
  'use strict';

  var AETH = (g.AETH = g.AETH || {});
  var V = (AETH.v42 = AETH.v42 || {});

  var T = g.THREE;

  function num(v, d) {
    var n = Number(v);
    return isFinite(n) ? +n.toFixed(d === undefined ? 3 : d) : String(v);
  }

  function valido(o) {
    return o && isFinite(o.x) && isFinite(o.y) && isFinite(o.z);
  }

  function mundo(obj) {
    var v = new T.Vector3();
    obj.getWorldPosition(v);
    return v;
  }

  function cajaMinY(obj) {
    obj.updateMatrixWorld(true);
    var b = new T.Box3().setFromObject(obj);
    return isFinite(b.min.y) ? b.min.y : NaN;
  }

  /* Los sistemas del juego (`P`, `cam`, `corpses`, `pW`, `scene`, `rend`,
     `bullets`, `LIM`) se declaran con `const` en el script principal: son
     enlaces léxicos globales, accesibles por nombre, pero NO propiedades de
     `window`. Las funciones (`human`, `mergeHuman`, `fire`, `mkRag`,
     `updRag`…) sí son propiedades. Por eso aquí se usan los nombres directos. */
  function figuras() {
    var out = [];
    function ver(x) {
      if (x && x.userData && x.userData.ch && out.indexOf(x) < 0) out.push(x);
    }
    try { ver(P.g); } catch (e) { /* sin jugador */ }
    try { if (typeof officer !== 'undefined' && officer) ver(officer.g); } catch (e) { /* sin oficial */ }
    try { if (typeof allies !== 'undefined') allies.forEach(function (a) { ver(a && a.g); }); } catch (e) { /* sin aliados */ }
    try { if (typeof enemies !== 'undefined') enemies.forEach(function (e) { ver(e && e.g); }); } catch (e) { /* sin enemigos */ }
    try { if (typeof npcs !== 'undefined') npcs.forEach(function (n) { ver(n && n.g); }); } catch (e) { /* sin paisanos */ }
    return out;
  }

  function desechable() {
    var grupo = g.human(0x4f6272, 0x3b4852, 0x4a5258);
    grupo.position.set(0, 0, 0);
    try { AETH.v42.esqueleto.aplicar(grupo); } catch (e) { /* sin capa */ }
    return grupo;
  }

  function liberar(grupo) {
    try {
      if (grupo.parent) grupo.parent.remove(grupo);
      if (typeof g.disp16 === 'function') g.disp16(grupo);
    } catch (e) { /* nada que liberar */ }
  }

  /* ------------------------------------------------------------- anatomía */
  function anatomia() {
    var lista = figuras(), fallos = [], huesos = 0;
    var esperado = { nk: 0.74, b: 0.8 };
    for (var i = 0; i < lista.length; i++) {
      var g0 = lista[i], u = g0.userData, rig = u.esq42;
      var nombre = 'figura ' + i;
      if (!rig) { fallos.push(nombre + ': sin esqueleto v42'); continue; }

      /* [nombre, padre esperado, hijo esperado] */
      var cadena = [
        ['sp1', u.b, rig.sp1], ['sp2', rig.sp1, rig.sp2], ['ch', rig.sp2, u.ch],
        ['nk', u.ch, rig.nk], ['hd', rig.nk, u.hd],
        ['cvR', u.ch, rig.cvR], ['aR', rig.cvR, u.aR],
        ['cvL', u.ch, rig.cvL], ['aL', rig.cvL, u.aL],
        ['sh1', u.l1, rig.sh1], ['k1', rig.sh1, u.k1],
        ['sh2', u.l2, rig.sh2], ['k2', rig.sh2, u.k2]
      ];
      for (var c = 0; c < cadena.length; c++) {
        var hijo = cadena[c][2], padre = cadena[c][1];
        if (!hijo) { fallos.push(nombre + ': falta ' + cadena[c][0]); continue; }
        if (!padre) { fallos.push(nombre + ': falta el padre de ' + cadena[c][0]); continue; }
        if (hijo.parent !== padre) fallos.push(nombre + ': ' + cadena[c][0] + ' mal colgado');
      }

      var claves = ['l1', 'l2', 'k1', 'k2', 'b', 'ch', 'hd', 'aR', 'aL', 'eR', 'eL', 'mR', 'mL'];
      for (var k = 0; k < claves.length; k++) {
        var o = u[claves[k]];
        if (!o) continue;
        huesos++;
        if (!valido(o.position) || !valido(o.rotation) || !valido(o.scale)) {
          fallos.push(nombre + ': ' + claves[k] + ' con NaN/Inf');
        }
      }
      var extra = AETH.v42.esqueleto.articulaciones || [];
      for (var j = 0; j < extra.length; j++) {
        var p = rig[extra[j]];
        if (p && (!valido(p.position) || !valido(p.rotation))) fallos.push(nombre + ': ' + extra[j] + ' con NaN/Inf');
      }

      /* Offsets locales que fijan la anatomía. La cadera sube y baja con el
         paso (0,8 ± 0,07) y baja al agacharse: se comprueba el rango, no un
         valor fijo. */
      if (Math.abs(rig.nk.position.y - esperado.nk) > 0.02) fallos.push(nombre + ': cuello a ' + num(rig.nk.position.y));
      if (u.b.position.y < 0.25 || u.b.position.y > 0.95) fallos.push(nombre + ': cadera fuera de rango (' + num(u.b.position.y) + ')');
      if (u.hd.position.lengthSq() > 1e-8) fallos.push(nombre + ': cabeza descentrada');
      if (Math.abs(u.aR.position.x + u.aL.position.x) > 0.04) fallos.push(nombre + ': hombros asimétricos');

      /* cabeza por encima del torso y pies en el suelo */
      g0.updateMatrixWorld(true);
      var yHd = mundo(u.hd).y, yCh = mundo(u.ch).y, yPie = cajaMinY(u.k1), yRaiz = g0.position.y;
      if (!(yHd > yCh + 0.45)) fallos.push(nombre + ': cabeza no está sobre el torso');
      if (!(yPie > yRaiz - 0.12 && yPie < yRaiz + 0.6)) fallos.push(nombre + ': pie fuera de rango (' + num(yPie) + ')');
    }
    return {
      ok: fallos.length === 0 && lista.length > 0,
      detalle: lista.length + ' figuras · ' + huesos + ' huesos · ' + fallos.length + ' fallos',
      datos: { figuras: lista.length, huesos: huesos, fallos: fallos.slice(0, 8) }
    };
  }

  /* ---------------------------------------------------------------- fusión */
  function fusion() {
    var g0 = desechable();
    var antes = { mallas: 0, grupos: 0 };
    g0.traverse(function (o) { if (o.isMesh) antes.mallas++; else if (o.type === 'Group') antes.grupos++; });
    g0.updateMatrixWorld(true);
    var caja0 = new T.Box3().setFromObject(g0);
    var rig = g0.userData.esq42;
    var piv0 = {};
    if (rig) for (var i = 0; i < ['sp1', 'nk', 'cvR', 'sh1'].length; i++) {
      var k = ['sp1', 'nk', 'cvR', 'sh1'][i];
      piv0[k] = mundo(rig[k]).toArray();
    }
    var t0 = (g.performance || Date).now();
    var geometrias0 = new Set();
    g0.traverse(function (o) { if (o.isMesh && o.geometry) geometrias0.add(o.geometry.uuid); });
    g.mergeHuman(g0);
    var ms = +((g.performance || Date).now() - t0).toFixed(1);
    g0.updateMatrixWorld(true);
    var despues = { mallas: 0, grupos: 0 };
    g0.traverse(function (o) { if (o.isMesh) despues.mallas++; else if (o.type === 'Group') despues.grupos++; });
    var caja1 = new T.Box3().setFromObject(g0);
    var geom1 = new Set();
    var nan = 0, mats = new Set(), vertexColors = 0;
    g0.traverse(function (o) {
      if (!o.isMesh) return;
      if (o.geometry) {
        geom1.add(o.geometry.uuid);
        var p = o.geometry.attributes.position;
        if (p) for (var q = 0; q < p.count * 3; q++) if (!isFinite(p.array[q])) { nan++; break; }
      }
      var ms2 = Array.isArray(o.material) ? o.material : [o.material];
      ms2.forEach(function (m) { if (m) { mats.add(m.uuid); if (m.vertexColors) vertexColors++; } });
    });
    var deriva = Math.max(
      Math.abs(caja0.min.x - caja1.min.x), Math.abs(caja0.min.y - caja1.min.y), Math.abs(caja0.min.z - caja1.min.z),
      Math.abs(caja0.max.x - caja1.max.x), Math.abs(caja0.max.y - caja1.max.y), Math.abs(caja0.max.z - caja1.max.z)
    );
    var pivDeriva = 0;
    if (rig) for (var j = 0; j < ['sp1', 'nk', 'cvR', 'sh1'].length; j++) {
      var kk = ['sp1', 'nk', 'cvR', 'sh1'][j];
      if (!piv0[kk]) continue;
      var ahora = mundo(rig[kk]).toArray();
      for (var d = 0; d < 3; d++) pivDeriva = Math.max(pivDeriva, Math.abs(piv0[kk][d] - ahora[d]));
    }
    liberar(g0);
    var ok = despues.mallas < antes.mallas && deriva < 0.02 && pivDeriva < 1e-6 && nan === 0 && mats.size > 0 && vertexColors > 0;
    return {
      ok: ok,
      detalle: antes.mallas + '→' + despues.mallas + ' mallas · deriva caja ' + num(deriva, 4) + ' m · pivotes ' + num(pivDeriva, 6) + ' · ' + ms + ' ms',
      datos: {
        antes: antes, despues: despues, geometriasAntes: geometrias0.size, geometriasDespues: geom1.size,
        derivaCaja: num(deriva, 4), derivaPivotes: num(pivDeriva, 6), ms: ms, nan: nan,
        materiales: mats.size, mallasVertexColor: vertexColors
      }
    };
  }

  /* ------------------------------------------------------------ animación */
  function marcha() {
    var grupo = desechable(), u = grupo.userData, rig = u.esq42;
    if (!rig) { liberar(grupo); return { ok: false, detalle: 'sin esqueleto', datos: {} }; }
    u.l1.rotation.x = 0.7;
    u.l2.rotation.x = -0.7;
    var sp = [], hip = [], nk = [], ant = u.l1.rotation.x * u.l2.rotation.x < 0;
    for (var i = 0; i < 40; i++) {
      AETH.v42.esqueleto.posarGrupo(grupo, 1 / 60, 10 + i / 60);
      sp.push(rig.sp1.rotation.y); hip.push(u.b.rotation.z); nk.push(rig.nk.rotation.x);
    }
    var rango = function (a) { return Math.max.apply(null, a) - Math.min.apply(null, a); };
    var amp = rig.amp, limNk = Math.max.apply(null, nk.map(Math.abs));
    var ok = ant && amp > 0.3 && rango(sp) > 0.01 && rango(hip) > 0.01 && isFinite(limNk) && limNk <= 0.1801;
    var r = {
      ok: ok,
      detalle: 'amp ' + num(amp, 2) + ' · columna ' + num(rango(sp), 4) + ' · cadera ' + num(rango(hip), 4) + ' · cuello ' + num(limNk, 3),
      datos: { alternanciaPiernas: ant, amplitud: num(amp, 3), rangoColumna: num(rango(sp), 4), rangoCadera: num(rango(hip), 4), maxCuello: num(limNk, 4) }
    };
    liberar(grupo);
    return r;
  }

  /* La animación es procedural y avanza con dt: a distinto FPS, el mismo
     tiempo real debe dar la misma cantidad de ciclos y la misma amplitud (la
     fase exacta puede diferir por el arranque del suavizado de amplitud). */
  function fps() {
    function correr(dt, pasos) {
      var grupo = desechable(), u = grupo.userData;
      u.l1.rotation.x = 0.7; u.l2.rotation.x = -0.7;
      var codos = [];
      for (var i = 0; i < pasos; i++) {
        AETH.v42.esqueleto.posarGrupo(grupo, dt, 5 + i * dt);
        codos.push(u.b.rotation.z);
      }
      var ciclos = 0, signo = 0, min = 1e9, max = -1e9;
      for (var j = 0; j < codos.length; j++) {
        var v = codos[j];
        min = Math.min(min, v); max = Math.max(max, v);
        var s = v > 0.004 ? 1 : v < -0.004 ? -1 : 0;
        if (s && s !== signo) { signo = s; ciclos++; }
      }
      liberar(grupo);
      return { ciclos: ciclos, amplitud: max - min };
    }
    var a = correr(1 / 60, 120), b = correr(1 / 120, 240);
    var dCiclos = Math.abs(a.ciclos - b.ciclos), dAmp = Math.abs(a.amplitud - b.amplitud);
    return {
      ok: dCiclos <= 1 && dAmp < 0.01,
      detalle: '2 s a 60/120 Hz · ciclos ' + a.ciclos + '/' + b.ciclos + ' · amplitud ' + num(a.amplitud, 4) + '/' + num(b.amplitud, 4),
      datos: { a60: { ciclos: a.ciclos, amplitud: num(a.amplitud, 4) }, a120: { ciclos: b.ciclos, amplitud: num(b.amplitud, 4) }, diferenciaCiclos: dCiclos, diferenciaAmplitud: num(dAmp, 5) }
    };
  }

  function reposo() {
    var grupo = desechable(), u = grupo.userData, rig = u.esq42;
    u.l1.rotation.x = 0; u.l2.rotation.x = 0;
    var maxHip = 0, maxSp = 0, maxX = 0;
    var pos0 = grupo.position.clone();
    for (var i = 0; i < 90; i++) {
      AETH.v42.esqueleto.posarGrupo(grupo, 1 / 60, 20 + i / 60);
      maxHip = Math.max(maxHip, Math.abs(u.b.rotation.z));
      maxSp = Math.max(maxSp, Math.abs(rig.sp1.rotation.y));
      maxX = Math.max(maxX, Math.abs(u.b.position.x));
    }
    var desplaz = grupo.position.distanceTo(pos0);
    var ok = maxHip < 0.002 && maxSp < 0.002 && maxX < 0.001 && desplaz < 1e-6;
    var r = {
      ok: ok,
      detalle: 'cadera ' + num(maxHip, 5) + ' · columna ' + num(maxSp, 5) + ' · desplazamiento ' + num(desplaz, 6),
      datos: { maxCadera: num(maxHip, 5), maxColumna: num(maxSp, 5), maxDesplazamientoX: num(maxX, 5) }
    };
    liberar(grupo);
    return r;
  }

  function sentado() {
    var grupo = desechable(), u = grupo.userData, rig = u.esq42;
    /* Conductor / artillero / agachado: las dos piernas van adelante, no
       alternan. La capa no debe inventar marcha. */
    u.l1.rotation.x = -1.35; u.l2.rotation.x = -1.35;
    var maxHip = 0, maxSp = 0;
    for (var i = 0; i < 90; i++) {
      AETH.v42.esqueleto.posarGrupo(grupo, 1 / 60, 30 + i / 60);
      maxHip = Math.max(maxHip, Math.abs(u.b.rotation.z));
      maxSp = Math.max(maxSp, Math.abs(rig.sp1.rotation.y));
    }
    var ok = rig.amp < 0.02 && maxHip < 0.003 && maxSp < 0.003;
    var r = {
      ok: ok,
      detalle: 'piernas juntas adelante · amplitud ' + num(rig.amp, 4) + ' · cadera ' + num(maxHip, 5) + ' · columna ' + num(maxSp, 5),
      datos: { amplitud: num(rig.amp, 4), maxCadera: num(maxHip, 5), maxColumna: num(maxSp, 5) }
    };
    liberar(grupo);
    return r;
  }

  /* --------------------------------------------------------------- apuntado */
  function apuntado() {
    var u = P.g.userData;
    var dv = new T.Vector3();
    /* En una cinemática la cámara no es la de tercera persona: los disparos
       salen de la cámara del guion y el arma está en pose de reposo. La
       prueba no aplica (se informa como omitida, no como aprobada). */
    var dist = cam.position.distanceTo(P.g.position);
    if (dist > 12) {
      return { ok: true, saltada: true, detalle: 'omitida: cámara de cinemática a ' + num(dist, 1) + ' m del jugador', datos: { distanciaCamara: num(dist, 1) } };
    }
    cam.getWorldDirection(dv);
    var antes = bullets.length;
    var cd0 = P.cd, rel0 = P.rel, roll0 = P.roll;
    P.cd = 0; P.rel = 0; P.roll = 0;
    g.fire();
    P.cd = cd0; P.rel = rel0; P.roll = roll0;
    var b = bullets.length > antes ? bullets[bullets.length - 1] : null;
    var dot = b ? b.v.clone().normalize().dot(dv) : -1;
    /* Se apunta de verdad durante ~0,5 s para que la capa de alineación
       (AETH.v42.apuntado) asiente el cañón sobre la línea de la cámara. */
    var aim0 = P.aim, ak0 = u.ak;
    var alin = AETH.v42.apuntado;
    P.aim = 2; u.ak = 1;
    if (alin) for (var n = 0; n < 30; n++) alin.paso(1 / 60);
    var gq = new T.Quaternion();
    pW.rifle.getWorldQuaternion(gq);
    var canon = new T.Vector3(0, -1, 0).applyQuaternion(gq).normalize();
    var ang = Math.acos(Math.max(-1, Math.min(1, canon.dot(dv)))) * 180 / Math.PI;
    P.aim = aim0; u.ak = ak0;
    if (alin) alin.paso(1 / 60);
    /* El arma cuelga de un pivote dentro de la mano (capa de apuntado):
       sigue en la mano aunque su padre directo ya no sea mR. */
    var agarrada = pW.rifle.parent === u.mR || (pW.rifle.parent && pW.rifle.parent.parent === u.mR);
    /* La dispersión del fusil desvía la bala de la cámara unas milésimas:
       0,999 (≈2,5°) admite esa dispersión y sigue detectando un cañón desviado. */
    var ok = !!b && agarrada && !!alin && dot > 0.999 && ang < 4;
    return {
      ok: ok,
      detalle: 'bala·cámara ' + num(dot, 4) + ' · cañón ' + num(ang, 1) + '° · arma en la mano: ' + agarrada,
      datos: { existeBala: !!b, dotBalaCamara: num(dot, 4), anguloCanonCamara: num(ang, 1), armaEnMano: agarrada, capaApuntado: !!alin }
    };
  }

  /* ---------------------------------------------------------------- ragdoll */
  function ragdoll() {
    var grupo = desechable();
    grupo.position.set(P.g.position.x + 3, 0, P.g.position.z + 2);
    if (grupo.parent) grupo.parent.remove(grupo);
    var fake = { g: grupo, hp: -60, s: 1, type: 'sol' };
    var c = mkRag(fake);
    var lista = corpses;
    lista.push(c);
    var cajaCuerpo = AETH.v42.fisica.cajaCuerpo;
    var cuerpoY = function () { var b = cajaCuerpo(grupo); return b.isEmpty() ? NaN : b.min.y; };
    var minY = 1e9, maxY = -1e9;
    for (var i = 0; i < 90; i++) {
      updRag(1 / 60);
      if (i % 15 === 0) {
        var y = cuerpoY();
        if (isFinite(y)) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
      }
    }
    var fin = cuerpoY();
    var u = grupo.userData, nan = 0, fuera = [];
    var lim = LIM;
    for (var k in lim) {
      if (!u[k]) continue;
      if (!isFinite(u[k].rotation.x)) nan++;
      if (u[k].rotation.x < lim[k][0] - 0.02 || u[k].rotation.x > lim[k][1] + 0.02) fuera.push(k + '=' + num(u[k].rotation.x, 2));
    }
    var rig = u.esq42;
    var relajado = rig ? (Math.abs(rig.sp1.rotation.y) + Math.abs(u.b.rotation.z) + Math.abs(u.b.position.x)) < 1e-6 : true;
    var rot = Math.abs(grupo.rotation.x);
    var idx = lista.indexOf(c);
    if (idx >= 0) lista.splice(idx, 1);
    liberar(grupo);
    var ok = nan === 0 && fuera.length === 0 && fin > -0.03 && fin < 0.12 && rot > 1.0 && relajado;
    return {
      ok: ok,
      detalle: 'caída ' + num(rot, 2) + ' rad · suelo ' + num(fin, 3) + ' m (mín ' + num(minY, 3) + ') · ' + (nan + fuera.length) + ' articulaciones fuera',
      datos: {
        rotacionRad: num(rot, 2), minY: num(fin, 3), minDurante: num(minY, 3), maxDurante: num(maxY, 3),
        fueraDeLimites: fuera, nan: nan, esqueletoRelajado: relajado,
        fisica: AETH.v42.fisica ? AETH.v42.fisica.estado() : null
      }
    };
  }

  /* ------------------------------------------------------------ rendimiento */
  function rendimiento() {
    var grupo = desechable(), u = grupo.userData, rig = u.esq42;
    u.l1.rotation.x = 0.7; u.l2.rotation.x = -0.7;
    var N = 240;
    var t0 = (g.performance || Date).now();
    for (var i = 0; i < N; i++) AETH.v42.esqueleto.posarGrupo(grupo, 1 / 60, 40 + i / 60);
    var ms = (g.performance || Date).now() - t0;
    liberar(grupo);
    var mallas = 0, geos = new Set(), mats = new Set();
    if (typeof scene !== 'undefined') scene.traverse(function (o) {
      if (!o.isMesh) return;
      mallas++;
      if (o.geometry) geos.add(o.geometry.uuid);
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (m) mats.add(m.uuid); });
    });
    var porFigura = ms / N;
    var tropa = figuras().length;
    var ok = porFigura < 0.5;
    return {
      ok: ok,
      detalle: num(porFigura, 4) + ' ms/figura/frame · escena ' + mallas + ' mallas, ' + geos.size + ' geometrías, ' + mats.size + ' materiales',
      datos: {
        msPorFiguraFrame: num(porFigura, 4), msTropaCompleta: num(porFigura * tropa, 3), figurasEnNivel: tropa,
        mallasEscena: mallas, geometriasEscena: geos.size, materialesEscena: mats.size,
        texturas: typeof rend !== 'undefined' && rend.info ? rend.info.memory.textures : null
      }
    };
  }

  var PRUEBAS = [
    ['anatomia', anatomia],
    ['fusion', fusion],
    ['marcha', marcha],
    ['fps', fps],
    ['reposo', reposo],
    ['sentado', sentado],
    ['apuntado', apuntado],
    ['ragdoll', ragdoll],
    ['rendimiento', rendimiento]
  ];

  function ejecutar(solo) {
    var informe = { version: '1.0.0', cuando: new Date().toISOString(), pruebas: [], resumen: {} };
    for (var i = 0; i < PRUEBAS.length; i++) {
      var id = PRUEBAS[i][0];
      if (solo && solo !== id) continue;
      var r;
      try {
        r = PRUEBAS[i][1]();
      } catch (e) {
        r = { ok: false, detalle: 'excepción: ' + (e && e.message), datos: {} };
      }
      informe.pruebas.push({ id: id, ok: !!r.ok, saltada: !!r.saltada, detalle: r.detalle, datos: r.datos });
    }
    informe.resumen = {
      total: informe.pruebas.length,
      pasadas: informe.pruebas.filter(function (p) { return p.ok && !p.saltada; }).length,
      omitidas: informe.pruebas.filter(function (p) { return p.saltada; }).map(function (p) { return p.id; }),
      fallidas: informe.pruebas.filter(function (p) { return !p.ok; }).map(function (p) { return p.id; })
    };
    return informe;
  }

  function consola() {
    var r = ejecutar();
    if (!g.console) return r;
    if (console.table) {
      console.table(r.pruebas.map(function (p) { return { prueba: p.id, ok: p.ok, detalle: p.detalle }; }));
    } else {
      r.pruebas.forEach(function (p) { console.log((p.ok ? 'OK   ' : 'FALLA') + ' ' + p.id + ' — ' + p.detalle); });
    }
    console.log('[qa v42] ' + r.resumen.pasadas + '/' + r.resumen.total + ' pruebas', r.resumen.fallidas.length ? r.resumen.fallidas : '');
    return r;
  }

  V.qa = {
    version: '1.0.0',
    ejecutar: ejecutar,
    consola: consola,
    pruebas: PRUEBAS.map(function (p) { return p[0]; })
  };
})(typeof window !== 'undefined' ? window : globalThis);
