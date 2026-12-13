/* =========================================================================
   v40/src/fisica_v42.js — contacto con el suelo del ragdoll (v42).

   Qué corrige
   -----------
   El ragdoll de la v39 (`mkRag` / `updRag`) tumba el cuerpo girando el grupo
   raíz sobre el eje X. Ese grupo tiene su origen en los pies, así que al
   quedar boca arriba la espalda, la mochila y el casco se hunden bajo el
   plano del suelo: medido en el navegador, 18 cm por debajo de y=0.

   Esta capa envuelve `mkRag` y `updRag` (sin reescribirlos) y:
     · al arrancar el ragdoll, deja en reposo las articulaciones nuevas del
       esqueleto v42 (cadera, columna, cuello, clavículas y torsión de muslo),
       para que el cadáver no conserve un vaivén congelado de la marcha;
     · eleva el cadáver lo justo para que la parte más baja quede sobre el
       suelo, en función del ángulo de caída (0 m de pie, 0,19 m tumbado).

   Reglas
   ------
     · No cambia velocidades, masas, límites articulares ni tiempos de
       desaparición del ragdoll original.
     · No toca la animación de los vivos: sólo actúa sobre los cadáveres.
     · `?fisica=0` desactiva la capa; `AETH.v42.fisica.estado()` informa.

   Se inyecta desde v40/tools/build_v40.py en la v42 y posteriores.
   ========================================================================= */
(function (g) {
  'use strict';

  var AETH = (g.AETH = g.AETH || {});
  var V = (AETH.v42 = AETH.v42 || {});
  var T = g.THREE;

  var consulta = (g.location && g.location.search) || '';
  var activo = !/[?&]fisica=0\b/.test(consulta);

  var registro = {
    activo: false,
    instalados: [],
    cadaveres: 0,
    elevados: 0,
    maxElevacion: 0,
    errores: []
  };

  /* El grupo raíz gira sobre los pies: al tumbarse, la mitad delantera del
     torso (pecho, brazos, mochila) queda por debajo del plano del suelo. La
     altura necesaria depende de la profundidad real de cada figura, así que
     se mide con su caja envolvente y se recalcula sólo cuando el ángulo de
     caída cambia (un puñado de veces por cadáver, no cada frame). */
  var PASO_MEDIDA = 0.06;

  function anotar(e) {
    if (registro.errores.length < 12) registro.errores.push(String(e && e.message || e));
  }

  /* Deja el esqueleto ampliado en reposo y marca la figura como cadáver para
     que la capa de esqueleto no la siga poseyendo. */
  function preparar(cadaver) {
    var grupo = cadaver && cadaver.g;
    if (!grupo || !grupo.userData) return;
    if (cadaver.__fis42) return;
    cadaver.__fis42 = 1;
    registro.cadaveres++;

    var u = grupo.userData;
    u.esq42Cadaver = 1;

    var rig = u.esq42;
    if (rig) {
      if (u.b) {
        u.b.rotation.z = 0;
        u.b.position.x = 0;
      }
      var ejes = [rig.sp1, rig.sp2, rig.nk, rig.cvR, rig.cvL, rig.sh1, rig.sh2];
      for (var i = 0; i < ejes.length; i++) {
        if (ejes[i]) ejes[i].rotation.set(0, 0, 0);
      }
    }
  }

  /* Caja del CUERPO, sin las armas. El fusil cuelga de la mano y su bayoneta
     puede quedar más de un metro por debajo de los pies: si se incluyera en
     la medición, el cadáver flotaría sobre la punta del arma. Se excluyen las
     manos (`mR`/`mL`, de donde cuelgan las armas del jugador y de la IA) y
     cualquier grupo con las marcas de arma del juego (bolt, mag, knob, cyl,
     bay, sabre). */
  function cajaCuerpo(grupo) {
    var u = grupo.userData || {};
    var caja = new T.Box3(), tmp = new T.Box3();
    var excluir = [u.mR, u.mL];
    grupo.updateWorldMatrix(true, true);

    function recorrer(o) {
      if (!o || excluir.indexOf(o) >= 0) return;
      var d = o.userData;
      if (d && (d.bolt || d.mag || d.knob || d.cyl || d.bay || d.sabre)) return;
      if (o.isMesh && o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        if (o.geometry.boundingBox) {
          tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
          caja.union(tmp);
        }
      }
      for (var i = 0; i < (o.children || []).length; i++) recorrer(o.children[i]);
    }

    var articulaciones = [u.b, u.ch, u.hd, u.aR, u.aL, u.eR, u.eL, u.l1, u.l2, u.k1, u.k2];
    for (var i = 0; i < articulaciones.length; i++) recorrer(articulaciones[i]);
    return caja;
  }

  /* Cuánto sobresale el cuerpo por debajo del origen con el giro actual. La
     caja se toma respecto de `position.y`, así que no depende de la elevación
     ya aplicada. Tope de seguridad: la profundidad real del torso es 0,52 m. */
  function hundimiento(grupo) {
    if (!T) return 0;
    var caja = cajaCuerpo(grupo);
    if (!isFinite(caja.min.y) || caja.isEmpty()) return 0;
    var bajo = caja.min.y - grupo.position.y;
    if (bajo >= 0) return 0;
    return Math.min(0.62, -bajo);
  }

  function elevar(cadaver) {
    var grupo = cadaver && cadaver.g;
    if (!grupo) return;
    var giro = grupo.rotation.x || 0;
    var n = (cadaver.__q42N = (cadaver.__q42N || 0) + 1);
    /* Además del ángulo de caída, las articulaciones siguen moviéndose unos
       segundos: mientras el cuerpo está en el suelo se vuelve a medir cada
       pocos frames para que ningún brazo quede dentro de la arena. */
    var medir = cadaver.__q42Giro === undefined ||
      Math.abs(giro - cadaver.__q42Giro) > PASO_MEDIDA ||
      (cadaver.y <= 0 && cadaver.t < 3 && n % 5 === 0);
    if (medir) {
      cadaver.__q42Giro = giro;
      cadaver.__q42Alto = hundimiento(grupo);
      if (cadaver.__q42Alto > registro.maxElevacion) registro.maxElevacion = cadaver.__q42Alto;
    }
    var alto = cadaver.__q42Alto || 0;
    if (!(cadaver.y <= 0)) return;
    /* updRag acaba de escribir position.y = c.y (o su hundimiento final). */
    grupo.position.y = cadaver.y + alto;
    registro.elevados++;
  }

  function envolver(nombre, despues) {
    var original = g[nombre];
    if (typeof original !== 'function' || original.__fis42) return false;
    var envuelto = function () {
      var r = original.apply(this, arguments);
      try {
        despues(r, arguments);
      } catch (e) {
        anotar(nombre + ': ' + (e && e.message));
      }
      return r;
    };
    envuelto.__fis42 = true;
    envuelto.__original42 = original;
    g[nombre] = envuelto;
    registro.instalados.push(nombre);
    return true;
  }

  function cadaveres() {
    var lista = [];
    try {
      if (typeof corpses !== 'undefined' && corpses) {
        for (var i = 0; i < corpses.length; i++) lista.push(corpses[i]);
      }
    } catch (e) { /* sin cadáveres todavía */ }
    return lista;
  }

  function repasar() {
    var lista = cadaveres();
    for (var i = 0; i < lista.length; i++) {
      preparar(lista[i]);
      elevar(lista[i]);
    }
    return lista.length;
  }

  function instalar() {
    if (registro.activo || !activo) return registro;
    registro.activo = true;

    /* mkRag: marca en el mismo instante de la muerte. */
    envolver('mkRag', function (c) {
      preparar(c);
    });

    /* updRag: tras la integración del juego, corrige el contacto del suelo. */
    envolver('updRag', function () {
      var lista = cadaveres();
      for (var i = 0; i < lista.length; i++) {
        preparar(lista[i]);
        elevar(lista[i]);
      }
    });

    /* Cadáveres anteriores a esta capa (raro, pero posible con el nivel ya
       cargado): se marcan una vez. */
    repasar();

    if (g.console && console.info) {
      console.info('[fisica v42] ragdoll: contacto con el suelo activo · ' + registro.cadaveres + ' cadáveres');
    }
    return registro;
  }

  function estado() {
    return {
      activo: registro.activo,
      disponibles: activo,
      instalados: registro.instalados.slice(),
      cadaveres: registro.cadaveres,
      elevados: registro.elevados,
      maxElevacion: +registro.maxElevacion.toFixed(3),
      errores: registro.errores.slice()
    };
  }

  V.fisica = {
    version: '1.0.0',
    instalar: instalar,
    estado: estado,
    repasar: repasar,
    cajaCuerpo: cajaCuerpo,
    hundimiento: hundimiento
  };

  if (activo) {
    try {
      instalar();
    } catch (e) {
      registro.errores.push('instalación: ' + (e && e.message));
      if (g.console) console.warn('[fisica v42] no se pudo instalar:', e);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
