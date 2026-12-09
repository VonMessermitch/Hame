/* ===========================================================================
   kd_botin · Operación Koruna IV — cadáveres de la patrulla de Eisenmark y su botín
   - La patrulla de Eisenmark (aviso del prólogo) entró antes que el destacamento y la ciudad la deshizo.
   - Los cadáveres usan la tropa canónica de Eisenmark del motor (EIS50.mod.tropas: Jäger, Pioniere, Sturmtrupp).
   - Botín:
       · peines de 7,4 mm Koruna con el sello de la expedición Koruna III (1921): la patrulla saqueó su depósito
         abandonado, por eso sirven para el Praga vz.19 del teniente;
       · cargadores de MP 22 (sirven cuando aparece el subfusil);
       · antes del jefe: un Sturmtrupp con su MP 22 de tambor y una bolsa con 6 Stielhandgranaten.
   - [E] o USAR junto al cadáver para registrarlo. Las granadas se lanzan con el botón GRA (o G).
   Depende de kd_mision (KD.M) y kd_mundo (KD.W). Todo con guardas.
   =========================================================================== */
(function () {
  'use strict';
  var KD = window.KD; if (!KD || !KD.M || !KD.W) return;
  var M = KD.M, W = KD.W, T3 = window.THREE;
  var LIST = {
    C: [{ id: 'c1', l: [-10, -11], role: 'jaeger', ry: .6, face: 'up', loot: { rifle: 10 }, t: 'Jäger de Eisenmark', msg: '2 peines de 7,4 Koruna con el sello «Koruna III · 1921». Los saquearon del depósito de la expedición anterior.' },
        { id: 'c2', l: [6, -45], role: 'pionier', ry: -1.9, face: 'down', loot: { smg: 50 }, t: 'Pionier de Eisenmark', msg: '1 tambor de MP 22. No es de nuestro calibre… salvo que encuentre el arma.' }],
    D: [{ id: 'd1', l: [7, 58], role: 'jaeger', ry: 2.4, face: 'up', loot: { rifle: 10 }, t: 'Jäger de Eisenmark', msg: '2 peines Koruna III. La armadura está partida de un solo golpe.' },
        { id: 'd2', l: [-6, -60], role: 'uffz', ry: -.4, face: 'down', loot: { rifle: 5, smg: 50 }, t: 'Unteroffizier de Eisenmark', msg: '1 peine Koruna III y 1 tambor de MP 22.' }],
    E: [{ id: 'e1', l: [9, 64], role: 'jaeger', ry: 1.2, face: 'up', loot: { rifle: 10 }, t: 'Jäger de Eisenmark', msg: '2 peines Koruna III, mojados pero sanos.' }],
    F: [{ id: 'f1', l: [5, -28], role: 'jaeger', ry: -2.6, face: 'up', loot: { rifle: 15 }, t: 'Jäger de Eisenmark', msg: '3 peines Koruna III. El último que entró en los sepulcros.' },
        { id: 'f2', l: [-5, -40], role: 'sturm', ry: .9, face: 'up', loot: { smgGun: 1, smg: 50, nades: 6 }, smgDrop: true, bag: true, t: 'Sturmtrupp de Eisenmark', msg: 'Subfusil MP 22 de tambor y una bolsa con 6 granadas de mango. Lo que sea que hay más adelante, él no llegó a usarlas.' }]
  };
  var B = { on: {}, objs: [], looted: {}, smgRes: 0, hasSmg: false };
  KD.BOTIN = B;
  function loc(sid, x, z) { var s = W.sectors[sid]; if (!s || !s.def || !W.R) return null; var d = s.def, r = W.R(d.rot, x, z); return [d.ox + r[0], d.oz + r[1]]; }
  function gy(x, z) { try { return W.groundY(x, z, 2) || 0; } catch (e) { return 0; } }
  function walkable(x, z) { try { return W.walk(x, z, .5, gy(x, z)); } catch (e) { return true; } }
  function sub(t, s) { try { window.say(t, s || 4); } catch (e) { } }
  function feedI(t) { try { if (typeof feed === 'function') feed(t); } catch (e) { } }

  /* ----------------------------------------------------------- modelo del cadáver */
  function corpse(c, x, z) {
    var y = gy(x, z), T = window.EIS50 && EIS50.mod && EIS50.mod.tropas, n = null, g = null;
    try { if (T && T.make) n = T.make(c.role, { x: x, z: z, ry: c.ry, seed: c.id.charCodeAt(0) * 31 + c.id.charCodeAt(1) * 7 }); } catch (e) { n = null; }
    if (n) { g = n.g; try { var k = NPC11.indexOf(n); if (k >= 0) NPC11.splice(k, 1); } catch (e) { } }
    else if (typeof mkSoldier === 'function') { g = mkSoldier({ coat: 0x4f6272, pants: 0x2e3640, hat: 'helm', hatC: 0x3a4148 }); scene.add(g); }
    if (!g) return null;
    var u = g.userData, up = c.face !== 'down';
    /* tendido: de espaldas o boca abajo, brazos y piernas sueltos, cabeza ladeada */
    g.rotation.set(0, 0, 0); g.rotation.order = 'YXZ'; g.rotation.y = c.ry; g.rotation.x = up ? -1.5708 : 1.5708;
    g.position.set(x, y + .14, z);
    try {
      u.aR.rotation.set(up ? -2.6 : -.3, 0, -.5); u.aL.rotation.set(up ? -.4 : -2.4, 0, .7); if (u.eR) u.eR.rotation.x = -.5; if (u.eL) u.eL.rotation.x = -.9;
      u.l1.rotation.set(-.1, 0, .18); u.l2.rotation.set(.25, 0, -.12); u.k1.rotation.x = .35; u.k2.rotation.x = .05; u.hd.rotation.set(up ? .1 : -.2, up ? .7 : -.6, 0); u.b.rotation.x = 0;
    } catch (e) { }
    var parts = [g], gun = n && n.gun50;
    /* el arma queda en el suelo junto a la mano (la del Sturmtrupp se puede recoger) */
    if (gun && gun.parent) { gun.parent.remove(gun); if (c.smgDrop || c.role !== 'sturm') { gun.position.set(x + Math.cos(c.ry) * .7, y + .06, z - Math.sin(c.ry) * .7); gun.rotation.set(1.5708, 0, c.ry + .9); gun.scale.multiplyScalar(1.0); scene.add(gun); parts.push(gun); c.gunM = gun; } }
    /* charco oscuro y casquillos */
    var bl = new T3.Mesh(new T3.CircleGeometry(.75, 10), new T3.MeshLambertMaterial({ color: 0x2a0a0c, transparent: true, opacity: .78, depthWrite: false })); bl.rotation.x = -1.5708; bl.position.set(x - Math.sin(c.ry) * (up ? .6 : .5), y + .02, z - Math.cos(c.ry) * .6); scene.add(bl); parts.push(bl);
    if (c.bag) {   /* bolsa de lona con granadas de mango asomando */
      var bg = new T3.Group(), mt = new T3.MeshLambertMaterial({ color: 0x5a5440 }), mw = new T3.MeshLambertMaterial({ color: 0x6a4a2a }), mh = new T3.MeshLambertMaterial({ color: 0x3a3e40 });
      var sack = new T3.Mesh(new T3.BoxGeometry(.42, .26, .3), mt); sack.position.y = .13; bg.add(sack);
      for (var i = 0; i < 3; i++) { var st = new T3.Mesh(new T3.CylinderGeometry(.025, .025, .32, 6), mw); st.position.set(-.1 + i * .1, .32, (i % 2) * .06); st.rotation.z = (i - 1) * .25; bg.add(st); var hd = new T3.Mesh(new T3.CylinderGeometry(.045, .045, .1, 8), mh); hd.position.set(-.1 + i * .1 + Math.sin((i - 1) * .25) * -.16, .5, (i % 2) * .06); bg.add(hd); }
      bg.position.set(x - Math.cos(c.ry) * .8, y, z + Math.sin(c.ry) * .8); bg.rotation.y = c.ry; scene.add(bg); parts.push(bg); c.bagM = bg;
    }
    return parts;
  }
  function spawn(sid) {
    var L = LIST[sid]; if (!L || B.on[sid]) return; B.on[sid] = true;
    L.forEach(function (c) {
      var p = loc(sid, c.l[0], c.l[1]); if (!p) return;
      if (!walkable(p[0], p[1])) { for (var a = 0; a < 8; a++) { var q = [p[0] + Math.cos(a * .785) * 2.5, p[1] + Math.sin(a * .785) * 2.5]; if (walkable(q[0], q[1])) { p = q; break; } } }
      c.x = p[0]; c.z = p[1]; var o = corpse(c, p[0], p[1]); if (o) B.objs = B.objs.concat(o);
    });
  }
  function clearAll() { B.objs.forEach(function (o) { try { if (o.parent) o.parent.remove(o); } catch (e) { } }); B.objs = []; B.on = {}; B.looted = {}; for (var k in LIST) LIST[k].forEach(function (c) { c.gunM = c.bagM = null; }); }

  /* ----------------------------------------------------------- botín */
  function give(c) {
    var L = c.loot, w = P.weapons, got = [];
    if (L.rifle) { w.rifle.reserve += L.rifle; got.push('+' + L.rifle + ' cartuchos 7,4 Koruna'); }
    if (L.smgGun) {
      B.hasSmg = true; Object.assign(w.smg, { n: 'MP 22 (Eisenmark)', mag: 50, max: 50, reserve: B.smgRes + (L.smg || 0), cd: .085, dmg: 17, reload: 2.7, fov: 1 }); B.smgRes = 0;
      P.cur = 'smg'; P.rel = 0; P.reloading = null; got.push('subfusil MP 22 · 50 + ' + w.smg.reserve);
      if (c.gunM && c.gunM.parent) c.gunM.parent.remove(c.gunM);
    } else if (L.smg) { if (B.hasSmg) w.smg.reserve += L.smg; else B.smgRes += L.smg; got.push('+1 tambor de MP 22' + (B.hasSmg ? '' : ' (guardado)')); }
    if (L.nades) { P.grenades = (P.grenades | 0) + L.nades; got.push('+' + L.nades + ' granadas de mango'); if (c.bagM && c.bagM.parent) c.bagM.parent.remove(c.bagM); }
    feedI('✚ ' + c.t + ': ' + got.join(' · ')); sub(c.msg, 4.5);
    try { if (typeof snd === 'function') { snd(330, .06, 'square', .03); setTimeout(function () { snd(440, .06, 'square', .03); }, 80); } } catch (e) { }
    B.looted[c.id] = true;
    if (L.smgGun) { try { KD.SQ && KD.SQ.say && KD.SQ.say('keller', 'Un MP 22 y granadas de la Marca. Úselas, teniente: allá abajo no hay que ahorrar nada.'); } catch (e) { } }
  }
  B.tick = function () {
    var S = M._S && M._S(); if (!S || !M.running) return;
    var sid = S.cur; if (LIST[sid] && !B.on[sid]) spawn(sid);
    if (S.pick) return;
    var L = LIST[sid]; if (!L) return; var px = P.g.position.x, pz = P.g.position.z;
    for (var i = 0; i < L.length; i++) { var c = L[i]; if (B.looted[c.id] || c.x === undefined) continue;
      if (Math.hypot(px - c.x, pz - c.z) < 2.4) { var pr = document.getElementById('pr'); if (pr) pr.textContent = '[E] Registrar: ' + c.t; S.pick = { loot: c }; return; } }
  };
  B.take = function (c) { if (!B.looted[c.id]) give(c); };
  B.reset = function () { clearAll(); B.hasSmg = false; B.smgRes = 0; };
  B.list = LIST;
})();
