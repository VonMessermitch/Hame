/* ============================================================================
   v52 · salto_v50 — salto coordinado en todas las misiones
   El salto heredado del juego original era de arcade: 14 m/s con doble salto (≈4 m de altura) y «planeo» al disparar
   en el aire. Ahora es un único salto humano con equipo: ≈1 m de altura (lo justo para subir a un cajón o un parapeto bajo), sin doble salto ni planeo, con una pausa
   corta después de aterrizar para que no se pueda «saltar en conejo». Vale para todos los niveles y modos
   (campaña, Koruna IV, Battlefield, Black Sky…), porque envuelve jump() al final de la cadena del motor; los envoltorios
   anteriores (salir de cuerpo a tierra o de la cobertura, nivel 14, Black Sky) siguen funcionando.
   ============================================================================ */
(function () {
  'use strict';
  if (typeof jump !== 'function' || typeof update !== 'function' || typeof P === 'undefined') return;
  const SALTO = window.SALTO = { v: 7.0, pausa: .28, t: 0, aterrizo: -9, on: true };
  const gyAt = () => { try { return floorAt(P.g.position); } catch (e) { return P.g.position.y; } };
  { const _j = jump; jump = function () {
      if (SALTO.on && typeof playing !== 'undefined' && playing && !P.veh && !P.mg && !P.pr && !P.cover) {
        const enAire = P.jc >= 1 || P.vy > .5 || P.g.position.y > gyAt() + .08;
        if (enAire) return;                                   // sin doble salto
        if (SALTO.t - SALTO.aterrizo < SALTO.pausa) return;   // pausa al aterrizar
      }
      const r = _j.apply(this, arguments);
      if (SALTO.on && P.vy > SALTO.v) { P.vy = SALTO.v; P.hov = 0; if (P.jc > 1) P.jc = 1; }
      return r;
    }; }
  { const _u = update; update = function (dt) {
      const g0 = !!P.gnd; const r = _u.apply(this, arguments);
      SALTO.t += dt || 0;
      if (SALTO.on) { P.hov = 0; if (P.gnd && !g0) SALTO.aterrizo = SALTO.t; }
      return r;
    }; }
})();
