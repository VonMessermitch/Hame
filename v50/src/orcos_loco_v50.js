/* ============================================================================
   v52 · orcos_loco_v50 — marcha procedural de los orcos (orcoE, orcoH, trasgos)
   Antes: piernas con un seno rígido a fase fija (e.t·10), sin transición entre quieto y en marcha,
   rodillas que saltaban de 0 a 0,8 y cadera muerta → «se mueven muy toscos».
   Ahora (adaptado del esqueleto de Koruna IV, pero con otro carácter: pesado, encorvado, de pisada ancha):
     · la fase avanza por DISTANCIA recorrida (zancada ≈1,9 m × escala), así el pie no patina;
     · mezcla suave quieto↔marcha (sin chasquidos) y suavizado propio de todas las articulaciones;
     · apoyo con la rodilla siempre algo flexionada y la tibia casi vertical (el pie queda plano sin
       hueso de tobillo), balanceo con rodilla alta;
     · cadera que baja en cada pisada, balanceo lateral y torsión del torso en fase con los pasos;
     · contrabalanceo del brazo libre; en reposo, cambio de peso lento y respiración.
   Ataques, carga, rugido, aturdimiento, agachado y apuntado siguen siendo del motor: aquí solo se
   toca lo que no está ocupado. Sin asignaciones por cuadro.
   ============================================================================ */
(function () {
  'use strict';
  if (typeof animE !== 'function') return;
  var OL = window.ORCOS_LOCO = { on: true, n: 0 };
  var TAU = Math.PI * 2;
  function esOrco(e) { return e && (e.orc || e.type === 'orcoE' || e.type === 'orcoH' || e.type === 'trasgo'); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  var _a = animE;
  animE = function (e, ax, az, dt, crouch) {
    var r = _a.apply(this, arguments);
    try {
      if (!OL.on || !esOrco(e) || !e.g || !e.g.visible || !(e.hp > 0) || crouch) return r;
      var u = e.g.userData; if (!u || !u.l1 || !u.l2 || !u.k1 || !u.k2 || !u.b) return r;
      dt = Math.min(dt || .016, .1);
      var p = e.g.position, s = e._ol;
      if (!s) { s = e._ol = { x: p.x, z: p.z, ph: Math.random() * TAU, bl: 0, l1: 0, l2: 0, k1: .2, k2: .2, by: u.b.position.y, bz: 0, cy: 0, aL: null, aR: null, t: Math.random() * 9 }; OL.n++; }
      var dx = p.x - s.x, dz = p.z - s.z, d = Math.sqrt(dx * dx + dz * dz); s.x = p.x; s.z = p.z;
      if (d > 3) d = 0;                                            // teletransporte o reaparición
      var sc = e.g.scale.x || 1, v = d / dt;
      s.bl = lerp(s.bl, Math.min(1, v / (1.1 * sc)), Math.min(1, dt * 6));
      s.ph = (s.ph + d / (1.9 * sc) * TAU) % TAU; s.t += dt;
      var bl = s.bl, ph = s.ph, A = (.34 + .22 * Math.min(1, v / (4 * sc))) * bl;   // amplitud crece al correr
      var busy = e.atk > 0 || e.ch > 0 || e.roar > 0 || e.stun > 0 || e.lunge > 0;
      /* piernas: h = ángulo de cadera (negativo = adelante); apoyo cuando cos(fase) > 0 */
      var run = Math.min(1, v / (4 * sc)), kh = 1.05 + .35 * run;
      function hip(f) { return A * Math.sin(f) - .1 * bl - .06; }
      function knee(f, h) { var c = Math.cos(f); return c > 0 ? Math.max(.14, .26 - h * .7 + .12 * bl * Math.max(0, Math.cos(2 * f))) : .26 + kh * bl * (-c); }
      var hL = hip(ph), hR = hip(ph + Math.PI), kL = knee(ph, hL), kR = knee(ph + Math.PI, hR);
      if (bl < .02) { var w = Math.sin(s.t * 1.3); hL = -.05 + .03 * w; hR = -.05 - .03 * w; kL = .16 + .04 * w; kR = .16 - .04 * w; }
      var k = Math.min(1, dt * 16);
      s.l1 = lerp(s.l1, hL, k); s.l2 = lerp(s.l2, hR, k); s.k1 = lerp(s.k1, kL, k); s.k2 = lerp(s.k2, kR, k);
      u.l1.rotation.x = s.l1; u.l2.rotation.x = s.l2; u.k1.rotation.x = s.k1; u.k2.rotation.x = s.k2;
      /* cadera: baja en cada pisada (dos por ciclo) y se mece hacia la pierna de apoyo */
      var drop = (.035 + .03 * run) * bl * (1 - Math.abs(Math.sin(ph))), base = .8 - .05 * bl;
      var by = base - drop + (bl < .02 ? .008 * Math.sin(s.t * 2.1) : 0);
      s.by = lerp(s.by, by, k); u.l1.position.y = u.l2.position.y = s.by; u.b.position.y = s.by;
      if (!busy) {
        s.bz = lerp(s.bz, .075 * Math.sin(ph) * bl + (bl < .02 ? .025 * Math.sin(s.t * 1.3) : 0), k); u.b.rotation.z = s.bz;
        if (u.ch) { s.cy = lerp(s.cy, -.13 * Math.sin(ph) * bl, k); u.ch.rotation.y = s.cy; u.ch.rotation.x += (.12 * bl) * Math.min(1, dt * 6); }
        /* brazo libre: el hachero balancea el izquierdo; el trasgo ambos */
        if (u.aL && e.type === 'orcoH') u.aL.rotation.x += -.32 * Math.sin(ph) * bl;
        if (e.type === 'trasgo' && u.aL && u.aR && !(e.aim > 0)) { u.aL.rotation.x += -.4 * Math.sin(ph) * bl; u.aR.rotation.x += .4 * Math.sin(ph) * bl; }
      }
    } catch (er) { OL.err = String(er && er.message || er); }
    return r;
  };
})();
