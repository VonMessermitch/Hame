/* =========================================================================
   v40/src/esqueleto_v42.js — esqueleto ampliado de todos los soldados (v42).

   Qué hace
   --------
   La v39 articula cada figura con 13 grupos: cadera (b), torso (ch), cabeza
   (hd), hombros (aR/aL), codos (eR/eL), manos (mR/mL), muslos (l1/l2) y
   rodillas (k1/k2). Es un esqueleto correcto pero rígido: toda la inclinación
   cae en la cadera, el cuello no existe y los hombros no acompañan al brazo.

   Esta capa, sin tocar ninguna malla, inserta articulaciones nuevas EN MEDIO
   de esa jerarquía:

     b → sp1 → sp2 → ch     columna en dos tramos (flexión y giro repartidos)
     ch → nk → hd           cuello
     ch → cvR/cvL → aR/aL   clavículas
     l1 → sh1 → k1          torsión del muslo
     l2 → sh2 → k2

   Después, en cada frame, mueve SÓLO esos grupos nuevos (más el alabeo de
   cadera en ejes que el juego no usa, b.rotation.z y b.position.x) a partir
   del paso que el propio juego ya calcula: la amplitud de la marcha sale de
   la ALTERNANCIA entre los muslos (giran en sentidos opuestos al caminar), y
   de ahí se derivan el contrapeso de la cadera, la flexión de la columna, la
   nivelación de la cabeza, el encogimiento de hombros y la orientación de las
   rodillas. Las figuras sentadas o agachadas (dos piernas adelante) no
   alternan y por tanto no reciben vaivén; los cadáveres quedan en manos del
   ragdoll (v40/src/fisica_v42.js) y esta capa no los toca.

   Reglas
   ------
     · No reemplaza geometría, nombres, tamaños ni `userData` existentes.
     · No escribe en las articulaciones que anima el juego (l1, k1, aR, eR,
       hd…), sólo en las nuevas: animación, ragdoll, fusión de mallas
       (`mergeHuman`) y apuntado siguen funcionando igual.
     · Nunca lanza: si algo falla, la figura queda como estaba.
     · `?esqueleto=0` desactiva la capa; `AETH.v42.esqueleto.estado()` dice
       cuántos esqueletos se ampliaron y si hubo errores.

   Se inyecta desde v40/tools/build_v40.py en la v42 y posteriores.
   ========================================================================= */
(function (g) {
  'use strict';

  var AETH = (g.AETH = g.AETH || {});
  var V = (AETH.v42 = AETH.v42 || {});

  var T = g.THREE;
  if (!T || !T.Group) {
    if (g.console) console.warn('[esqueleto v42] falta THREE: capa desactivada');
    return;
  }

  var consulta = (g.location && g.location.search) || '';
  var activo = !/[?&]esqueleto=0\b/.test(consulta);

  var registro = {
    activo: false,
    esqueletos: 0,
    huesos: 0,
    instalados: [],
    errores: []
  };

  var contador = 0;

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  /* ------------------------------------------------------- articulaciones */
  /* Convierte `hijo` en el eje de un grupo nuevo colocado en su posición
     actual: la malla no se mueve, pero gana un eje de giro propio. */
  function pivotar(padre, hijo) {
    if (!padre || !hijo) return null;
    var p = new T.Group();
    p.position.copy(hijo.position);
    p.rotation.order = hijo.rotation.order || 'XYZ';
    padre.add(p);
    hijo.position.set(0, 0, 0);
    p.add(hijo);
    registro.huesos++;
    return p;
  }

  function esqueletoDe(grupo) {
    var u = grupo && grupo.userData;
    if (!u || u.esq42) return null;
    if (!u.l1 || !u.l2 || !u.k1 || !u.k2) return null;
    if (!u.b || !u.ch || !u.hd || !u.aR || !u.aL || !u.eR || !u.eL) return null;

    var b = u.b, ch = u.ch;
    if (!b.children || !ch.parent) return null;

    /* columna: dos vértebras entre la cadera y el torso, en la misma altura
       que ocupaba el torso (0.15 en human(), 0.15 en mkSoldier). */
    var alto = ch.position.y || 0.15;
    var sp1 = new T.Group();
    sp1.position.set(0, alto * 0.55, 0);
    sp1.rotation.order = 'YXZ';
    var sp2 = new T.Group();
    sp2.position.set(0, alto * 0.45, 0);
    sp2.rotation.order = 'YXZ';
    b.remove(ch);
    b.add(sp1);
    sp1.add(sp2);
    sp2.add(ch);
    ch.position.set(0, 0, 0);
    registro.huesos += 2;

    var nk = pivotar(ch, u.hd);
    var cvR = pivotar(ch, u.aR);
    var cvL = pivotar(ch, u.aL);
    var sh1 = pivotar(u.l1, u.k1);
    var sh2 = pivotar(u.l2, u.k2);

    contador++;
    var rig = {
      g: grupo,
      u: u,
      sp1: sp1,
      sp2: sp2,
      nk: nk,
      cvR: cvR,
      cvL: cvL,
      sh1: sh1,
      sh2: sh2,
      ph: (contador * 1.37) % 6.283,
      fase: (contador * 2.11) % 6.283,
      amp: 0
    };
    /* no enumerable: Object3D.copy/clone copia userData con JSON.stringify y
       rig.g apunta al propio grupo (ciclo -> «Maximum call stack size» al clonar
       vehículos con tripulación, p. ej. el obús y el tractor del nivel 18). */
    Object.defineProperty(u, 'esq42', { value: rig, writable: true, configurable: true, enumerable: false });
    registro.esqueletos++;
    return rig;
  }

  /* ------------------------------------------------------------- postura */
  /* Se ejecuta después del frame del juego y antes de que el navegador
     pinte: lee el paso ya calculado y mueve las articulaciones nuevas. */
  function posar(rig, dt, ahora) {
    var u = rig.u, b = u.b;
    if (!b) return;
    /* Un cadáver lo gobierna el ragdoll (v40/src/fisica_v42.js): no se toca. */
    if (u.esq42Cadaver) return;

    /* Amplitud de la marcha: 0 quieto, 1 corriendo. Se mide por ALTERNANCIA
       entre las piernas (l1 y l2 giran en sentidos opuestos al caminar), no
       por el valor absoluto: así una figura agachada, sentada o con las dos
       piernas adelante (conductor, artillero, puesto de rodillas) no recibe
       vaivén de paso. Se suaviza para que idle↔walk no dé un salto. */
    var objetivo = clamp(Math.abs(u.l1.rotation.x - u.l2.rotation.x) * 0.7, 0, 1);
    rig.amp += (objetivo - rig.amp) * Math.min(1, dt * 8);
    var amp = rig.amp;
    rig.ph += dt * (1.6 + 10 * amp);
    var ph = rig.ph;
    var sw = Math.sin(ph), cw = Math.cos(ph);
    var resp = Math.sin(ahora * 1.5 + rig.fase);

    /* cadera: alabeo y desplazamiento del peso (ejes que el juego no toca) */
    /* Las piernas cuelgan de `g`, no de `b`: desplazar la cadera en X separa
       el torso de la pelvis. Sólo un apoyo mínimo, con el giro haciendo el
       trabajo del contrapeso. */
    var roll = sw * 0.05 * amp;
    b.rotation.z = roll;
    b.position.x = sw * 0.008 * amp;

    /* columna: reparte la inclinación del torso en dos tramos y le suma el
       contoneo del paso y la respiración */
    var lean = b.rotation.x || 0;
    rig.sp1.rotation.x = lean * 0.10 + cw * 0.010 * amp + resp * 0.006;
    rig.sp2.rotation.x = lean * 0.14 + cw * 0.016 * amp;
    rig.sp1.rotation.y = sw * 0.030 * amp;
    rig.sp2.rotation.y = sw * 0.045 * amp;
    rig.sp1.rotation.z = -roll * 0.30;
    rig.sp2.rotation.z = -roll * 0.25;

    /* cuello: la cabeza se nivela contra la inclinación del torso */
    var flex = lean + rig.sp1.rotation.x + rig.sp2.rotation.x;
    rig.nk.rotation.x = clamp(-flex * 0.40 + resp * 0.005, -0.18, 0.18);
    rig.nk.rotation.y = Math.sin(ahora * 0.55 + rig.fase) * 0.022 -
      (rig.sp1.rotation.y + rig.sp2.rotation.y) * 0.25;
    rig.nk.rotation.z = -roll * 0.5;

    /* clavículas: el hombro acompaña al brazo en vez de quedar fijo */
    rig.cvR.rotation.x = clamp(u.aR.rotation.x, -1.7, 0.7) * 0.09 + resp * 0.004;
    rig.cvL.rotation.x = clamp(u.aL.rotation.x, -1.7, 0.7) * 0.09 - resp * 0.004;
    rig.cvR.rotation.z = -0.015 - resp * 0.005;
    rig.cvL.rotation.z = 0.015 + resp * 0.005;

    /* muslos: la rodilla gira hacia el lado del paso */
    rig.sh1.rotation.y = -0.05 - sw * 0.09 * amp;
    rig.sh2.rotation.y = 0.05 - sw * 0.09 * amp;
  }

  /* --------------------------------------------------------- recolección */
  function soldados() {
    var out = [];
    try {
      if (typeof P === 'object' && P && P.g) out.push(P.g);
    } catch (e) { /* P aún no existe */ }
    try {
      if (typeof officer !== 'undefined' && officer && officer.g) out.push(officer.g);
    } catch (e) { /* sin oficial */ }
    try {
      if (typeof allies !== 'undefined' && allies) {
        for (var i = 0; i < allies.length; i++) if (allies[i] && allies[i].g) out.push(allies[i].g);
      }
    } catch (e) { /* sin aliados */ }
    try {
      if (typeof enemies !== 'undefined' && enemies) {
        for (var j = 0; j < enemies.length; j++) if (enemies[j] && enemies[j].g) out.push(enemies[j].g);
      }
    } catch (e) { /* sin enemigos */ }
    try {
      if (typeof npcs !== 'undefined' && npcs) {
        for (var k = 0; k < npcs.length; k++) if (npcs[k] && npcs[k].g) out.push(npcs[k].g);
      }
    } catch (e) { /* sin paisanos */ }
    return out;
  }

  function paso(ahora, dt) {
    var lista = soldados();
    for (var i = 0; i < lista.length; i++) {
      var grupo = lista[i];
      var rig = grupo.userData && grupo.userData.esq42;
      if (!rig) {
        try {
          rig = esqueletoDe(grupo);
        } catch (e) {
          if (registro.errores.length < 10) registro.errores.push('esqueleto: ' + (e && e.message));
          continue;
        }
      }
      if (rig) {
        try {
          posar(rig, dt || 0.016, ahora || 0);
        } catch (e) {
          if (registro.errores.length < 10) registro.errores.push('postura: ' + (e && e.message));
        }
      }
    }
  }

  /* ------------------------------------------------------------- enganche */
  function envolver(nombre) {
    var original = g[nombre];
    if (typeof original !== 'function' || original.__esq42) return false;
    var envuelto = function () {
      var r = original.apply(this, arguments);
      try {
        if (r) esqueletoDe(r);
      } catch (e) {
        if (registro.errores.length < 10) registro.errores.push(nombre + ': ' + (e && e.message));
      }
      return r;
    };
    envuelto.__esq42 = true;
    envuelto.__original42 = original;
    g[nombre] = envuelto;
    registro.instalados.push(nombre);
    return true;
  }

  function instalar() {
    if (registro.activo || !activo) return registro;
    registro.activo = true;

    envolver('human');
    envolver('mkSoldier');

    /* Enganche en el bucle de dibujo. El juego se re-registra en cada frame,
       así que el envoltorio corre después de su actualización: las
       articulaciones nuevas se ajustan antes de que el navegador pinte. */
    var rafOriginal = g.requestAnimationFrame;
    if (typeof rafOriginal === 'function' && !rafOriginal.__esq42) {
      var ultimo = 0;
      var raf = function (cb) {
        return rafOriginal.call(g, function (ts) {
          var r, ahora = (ts || 0) / 1000;
          var dt = ultimo ? clamp(ahora - ultimo, 0.001, 0.05) : 0.016;
          ultimo = ahora;
          try {
            r = cb(ts);
          } finally {
            try {
              paso(ahora, dt);
            } catch (e) {
              if (registro.errores.length < 10) registro.errores.push('bucle: ' + (e && e.message));
            }
          }
          return r;
        });
      };
      raf.__esq42 = true;
      g.requestAnimationFrame = raf;
      registro.instalados.push('requestAnimationFrame');
    }

    /* Figuras ya creadas (jugador, escuadra y oficial del nivel en curso). */
    var ya = soldados();
    for (var i = 0; i < ya.length; i++) {
      try { esqueletoDe(ya[i]); } catch (e) { /* se reintenta en el frame */ }
    }

    if (g.console && console.info) {
      console.info(
        '[esqueleto v42] articulaciones nuevas por figura: 8 · esqueletos ampliados: ' +
        registro.esqueletos
      );
    }
    return registro;
  }

  function estado() {
    return {
      activo: registro.activo,
      disponibles: activo,
      esqueletos: registro.esqueletos,
      huesos: registro.huesos,
      instalados: registro.instalados.slice(),
      errores: registro.errores.slice()
    };
  }

  V.esqueleto = {
    version: '1.0.0',
    instalar: instalar,
    estado: estado,
    paso: paso,
    /* Posa una figura concreta una vez (QA y herramientas de depuración). */
    posarGrupo: function (grupo, dt, ahora) {
      try {
        var rig = grupo && grupo.userData && grupo.userData.esq42;
        if (!rig) rig = esqueletoDe(grupo);
        if (!rig) return false;
        posar(rig, dt || 1 / 60, ahora || 0);
        return true;
      } catch (e) {
        registro.errores.push('posarGrupo: ' + (e && e.message));
        return false;
      }
    },
    aplicar: function (grupo) {
      try {
        return esqueletoDe(grupo) ? true : false;
      } catch (e) {
        registro.errores.push('aplicar: ' + (e && e.message));
        return false;
      }
    },
    huesos: ['sp1', 'sp2', 'nk', 'cvR', 'cvL', 'sh1', 'sh2', 'b.rotation.z'],
    articulaciones: ['sp1', 'sp2', 'nk', 'cvR', 'cvL', 'sh1', 'sh2']
  };

  if (activo) {
    try {
      instalar();
    } catch (e) {
      registro.errores.push('instalación: ' + (e && e.message));
      if (g.console) console.warn('[esqueleto v42] no se pudo instalar:', e);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
