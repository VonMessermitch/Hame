/* apuntado_v42.js — alinea el cañón del arma del jugador con la cámara.
 *
 * Problema: el arma cuelga de la mano (mR), así que el cañón hereda la pose
 * del brazo y queda ~25° fuera de la línea de disparo (el disparo sale de la
 * cámara, el cañón apunta a otro lado).
 *
 * Solución aditiva: un pivote invisible entre la mano y el arma. Mientras el
 * jugador apunta (P.aim > 0, P.g.userData.ak > 0) el pivote gira en espacio
 * mundial lo justo para que el eje -Y local del arma (el cañón) coincida con
 * la dirección de la cámara. Al dejar de apuntar vuelve suave a identidad.
 * No cambia la posición del arma: sigue en la mano.
 *
 * ?apuntado=0 desactiva la capa.
 */
(function () {
  'use strict';
  if (typeof window.AETH !== 'object' || !window.AETH) return;
  var V = AETH.v42 = AETH.v42 || {};
  if (V.apuntado) return;

  var T = window.THREE;
  if (!T) return;

  var ACTIVO = !/[?&]apuntado=0/.test(location.search);
  var pivote = null, errores = 0, correcciones = 0, ultimoAng = 0;
  var qId = new T.Quaternion(), qCorr = new T.Quaternion(), qPadre = new T.Quaternion();
  var qLocal = new T.Quaternion(), qAplic = new T.Quaternion(), qObj = new T.Quaternion();
  var canon = new T.Vector3(), meta = new T.Vector3();

  function armaActual() {
    if (typeof pW !== 'object' || !pW) return null;
    if (typeof P === 'undefined' || !P) return null;
    var w = P.cur === 'smg' ? pW.smg : P.cur === 'revolver' ? pW.rev : pW.rifle;
    return w && w.visible ? w : null;
  }

  /* Crea el pivote y mueve dentro las armas de la mano derecha. Se repite en
     cada frame por si otra capa reemplaza un arma (p. ej. la MP38 del nivel 9). */
  function preparar() {
    if (typeof P === 'undefined' || !P.g || !P.g.userData) return false;
    var mR = P.g.userData.mR;
    if (!mR) return false;
    if (!pivote) {
      pivote = new T.Group();
      pivote.name = 'v42_apuntado';
      mR.add(pivote);
    } else if (pivote.parent !== mR) {
      mR.add(pivote);
    }
    if (typeof pW !== 'object' || !pW) return false;
    var nombres = ['rifle', 'smg', 'rev'];
    for (var i = 0; i < nombres.length; i++) {
      var w = pW[nombres[i]];
      if (w && w.parent && w.parent !== pivote) pivote.add(w);
    }
    return true;
  }

  function angulo() { return ultimoAng; }

  function paso(dt) {
    if (!ACTIVO) return;
    try {
      if (typeof P === 'undefined' || typeof cam === 'undefined') return;
      if (!preparar()) return;
      var w = armaActual();
      var ak = P.g && P.g.userData ? (P.g.userData.ak || 0) : 0;
      var apuntando = !!w && P.aim > 0 && ak > 0.02 && !P.mg && !P.gun9;
      if (!apuntando) {
        pivote.quaternion.slerp(qId, Math.min(1, dt * 6));
        return;
      }
      cam.getWorldDirection(meta);
      if (meta.lengthSq() < 1e-6) return;
      meta.normalize();
      pivote.updateWorldMatrix(true, false);
      pivote.getWorldQuaternion(qObj);
      canon.set(0, -1, 0).applyQuaternion(qObj).normalize();
      ultimoAng = canon.angleTo(meta);
      qCorr.setFromUnitVectors(canon, meta);
      pivote.parent.getWorldQuaternion(qPadre);
      qLocal.copy(qPadre).invert().multiply(qCorr).multiply(qPadre);
      qAplic.copy(qId).slerp(qLocal, Math.min(1, dt * 10) * Math.min(1, ak * 1.4));
      pivote.quaternion.premultiply(qAplic);
      correcciones++;
    } catch (e) {
      errores++;
      if (errores < 4 && window.console) console.warn('[v42 apuntado]', e);
    }
  }

  /* Enganche con el bucle del juego: corre después de animP, cuando la pose
     del brazo ya está aplicada. */
  V.apuntado = {
    activo: ACTIVO,
    estado: function () {
      return {
        activo: ACTIVO,
        pivote: !!pivote,
        armas: pivote ? pivote.children.length : 0,
        correcciones: correcciones,
        angulo: +(ultimoAng * 180 / Math.PI).toFixed(2),
        errores: errores
      };
    },
    preparar: preparar,
    paso: paso
  };

  /* Dos vías: la capa de esqueleto ya expone posarGrupo(), y además se
     engancha requestAnimationFrame como red de seguridad. */
  var previo = window.__v42apuntadoRAF;
  if (!previo) {
    window.__v42apuntadoRAF = true;
    var ultimo = 0;
    (function bucle(t) {
      var dt = ultimo ? Math.min(0.05, (t - ultimo) / 1000) : 0.016;
      ultimo = t;
      paso(dt);
      requestAnimationFrame(bucle);
    })(performance.now());
  }
})();
