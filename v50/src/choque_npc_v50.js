/* ============================================================================
   v52 · choque_npc_v50 — el jugador ya no atraviesa a los soldados
   El motor solo chocaba contra cajas (obstB); los soldados (NPC11, enemigos, aliados) eran fantasmas.
   Después de cada update() se separa al jugador de cualquier cuerpo vivo a menos de 0,62 m (radio
   jugador + soldado), empujándolo sobre el plano. Si el empuje lo metiera dentro de una pared,
   se deshace. Vale para todos los niveles de campaña; en Black Sky se aplica a los bots en tierra;
   en Battlefield lo resuelve conquista. Coste: una pasada por listas cortas, sin asignaciones.
   ============================================================================ */
(function () {
  'use strict';
  if (typeof update !== 'function' || typeof P === 'undefined' || !P.g) return;
  var R = 0.62, R2 = R * R;
  var CH = window.CHOQUE_NPC = { on: true, n: 0 };
  function vivo(n) {
    if (!n || !n.g || !n.g.visible) return false;
    if (n.g.parent && typeof scene !== 'undefined' && n.g.parent !== scene) return false;   // tripulantes de botes, etc.
    if (n.dead || n.down || n.ko || (typeof n.hp === 'number' && n.hp <= 0)) return false;
    if (typeof n.lv === 'number' && typeof level !== 'undefined' && n.lv !== level) return false;
    return true;
  }
  function enPared(x, z, y) {
    if (typeof obstB === 'undefined') return false;
    for (var i = 0; i < obstB.length; i++) {
      var o = obstB[i]; if (!o) continue;
      var y0 = o.y0 || 0; if (o.h !== undefined && (o.h < y + .35 || y0 > y + 1.7)) continue;
      if (Math.abs(x - o.x) < (o.hw || 0) + .3 && Math.abs(z - o.z) < (o.hd || 0) + .3) return true;
    }
    return false;
  }
  function sep(n, p) {
    if (!vivo(n)) return;
    var q = n.g.position, dx = p.x - q.x, dz = p.z - q.z;
    if (Math.abs(p.y - q.y) > 1.4) return;
    var d2 = dx * dx + dz * dz; if (d2 >= R2) return;
    var d = Math.sqrt(d2);
    if (d < 1e-3) { dx = Math.sin(typeof yaw !== 'undefined' ? yaw : 0); dz = Math.cos(typeof yaw !== 'undefined' ? yaw : 0); d = 1; d2 = 0; }
    var k = (R - Math.sqrt(d2)) / d, nx = p.x + dx * k, nz = p.z + dz * k;
    if (enPared(nx, nz, p.y)) return;
    p.x = nx; p.z = nz; CH.n++;
  }
  function lista(a, p) { if (!a || !a.length) return; for (var i = 0; i < a.length; i++) sep(a[i], p); }
  var _u = update;
  update = function (dt) {
    var r = _u.apply(this, arguments);
    try {
      if (!CH.on || typeof playing === 'undefined' || !playing || P.veh || P.mg) return r;
      if (window.CQ50 && CQ50.on) return r;
      var p = P.g.position;
      if (window.BSM && BSM.on) { var BL = window.BSBOT && BSBOT.list; if (BL) for (var i = 0; i < BL.length; i++) { var b = BL[i]; if (b && b.alive && b.mode === 'ground' && b.n) sep(b.n, p); } return r; }
      if (typeof NPC11 !== 'undefined') lista(NPC11, p);
      if (typeof enemies !== 'undefined') lista(enemies, p);
      if (typeof allies !== 'undefined') lista(allies, p);
    } catch (e) { }
    return r;
  };
})();
