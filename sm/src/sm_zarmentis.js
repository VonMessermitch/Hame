/* =====================================================================
   sm_zarmentis · ASALTO ANFIBIO DE ZHENG-HUA SOBRE LA COSTA ZARMENTIS (nivel 23, fase I)
   Solo reutiliza modelos y sistemas que ya existen en el juego:
   · flota fondeada: acorazado ZH-01 «Tianlong» y destructores Zheng-Hua (v28_ships, misión del fiordo)
   · lanchas de desembarco Zheng-Hua con rampa (mkLanding15)
   · tanques, cañones antitanque de las Tres Cruces y morteros (VEH32 de v32_veh) con sus
     dotaciones animadas de v37_veh; disparan con su propio motor balístico
   · Flak 88 del fiordo (flak88_30) servido por artilleros de Argentum: apuntador sentado con las
     manos en el volante (IK de MRAE) y cargador que trae el proyectil después de cada disparo
   · zapadores enemigos (cuerpo y tijera de alambre del catálogo «zapador»): cortan la alambrada
     de la estepa y vuelan el portón norte con carga de zapa (W.damage → brecha() de sm_mundo)
   Todo se crea en ZAR.start() y se borra en ZAR.clear() (reintento de fase, cambio de fase).
   ===================================================================== */
(function () {
  'use strict';
  var SM = window.SM = window.SM || {};
  var ZAR = SM.ZAR = { on: false, ships: [], boats: [], veh: [], flak: null, sap: [], cuts: 0, t: 0 };
  var T3 = THREE, PI = Math.PI;
  function A() { return SM.M && SM.M._api; }
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function rnd() { return Math.random(); }
  function pp() { return P.g.position; }
  function ok(f) { return typeof window[f] === 'function' || (function () { try { return typeof eval(f) === 'function'; } catch (e) { return false; } })(); }
  function fn(f) { try { return eval(f); } catch (e) { return null; } }

  /* --------------------------------------------------------------- flota */
  var FLEET = [{ k: 'tianlong', x: 760, z: 30, ry: 0.08 }, { k: 'destroyer', x: 690, z: -170, ry: -0.05 }, { k: 'destroyer', x: 700, z: 220, ry: 0.12 }];
  function mkShip(o) {
    var f = fn(o.k === 'tianlong' ? 'mkTianlong15' : 'mkDestroyer15'); if (!f) return null;
    var g; try { g = f(); } catch (e) { console.warn('[ZAR] barco', e); return null; }
    g.position.set(o.x, 0, o.z); g.rotation.y = o.ry; g.userData.sm = true; scene.add(g);
    return { g: g, k: o.k, x: o.x, z: o.z, cd: 8 + rnd() * 10, ph: rnd() * 6 };
  }
  /* fuego naval: salvas sobre la playa, la muralla costera y el adarve (aviso con el silbido) */
  function shipTick(s, dt) {
    s.ph += dt; s.g.position.y = Math.sin(s.ph * 0.4) * 0.25; s.g.rotation.z = Math.sin(s.ph * 0.3) * 0.012;
    s.cd -= dt; if (s.cd > 0) return; s.cd = (s.k === 'tianlong' ? 22 : 16) + rnd() * 10;
    var a = A(); if (!a) return;
    var tx = 372 + rnd() * 40, tz = -230 + rnd() * 420, fx = s.g.position.x - 30, fy = 8, fz = s.g.position.z + (rnd() - 0.5) * 40;
    try { burst(fx, fy, fz, 0xffc070, 14, 0.5, 8); smoke && smoke(fx, fy, fz, 3, 3, 0x8a8a84, 0.9, 1.2); } catch (e) { }
    try { var d = hyp(pp().x - fx, pp().z - fz); snd(55, 0.6, 'sawtooth', 0.12 * Math.max(0.1, 1 - d / 900)); } catch (e) { }
    a.later(2600, function () {
      try { snd(1300, 0.7, 'sine', 0.04); } catch (e) { }
      a.later(800, function () {
        var y = tx > 377 && tx < 383 ? 9 : 0;
        try { burst(tx, y + 1, tz, 0xff8a20, 22, 0.8, 9); burst(tx, y + 1, tz, 0x555555, 12, 1.1, 5); snd(60, 0.4, 'sawtooth', 0.16); } catch (e) { }
        a.aoe(tx, tz, 5, 20, 'arg', 'zh'); var p = pp(); var dp = hyp(p.x - tx, p.z - tz); if (dp < 7 && Math.abs(p.y - y) < 4) a.hitP(40 * (1 - dp / 7)); if (dp < 40) try { shake = Math.max(shake, 0.8 * (1 - dp / 40)); } catch (e) { }
        try { if (SM.W && SM.W.humo && rnd() < 0.3) SM.W.humo(tx, y + 0.5, tz, 1); } catch (e) { }
      });
    });
  }

  /* ---------------------------------------------------- lanchas de desembarco */
  /* b = { from:[x,z], to:[x,z], cargo:[{rol,n,goal}], tank:true|false, wid } */
  ZAR.boat = function (b, wid) {
    var a = A(), f = fn('mkLanding15'), g = null;
    if (f) { try { g = f(); } catch (e) { g = null; } }
    if (!g) return false;
    g.userData.sm = true; g.position.set(b.from[0], 0.05, b.from[1]); g.rotation.y = Math.atan2(b.to[0] - b.from[0], b.to[1] - b.from[1]); scene.add(g);
    var o = { g: g, to: b.to, cargo: b.cargo || [], tank: b.tank, wid: wid, landed: false, t: 0, hp: 260, rm: 0, ramp: g.userData.ramp };
    ZAR.boats.push(o); a.S.boats.push(o);   /* el sistema de oleadas cuenta las lanchas vivas */
    return true;
  };
  function unload(o) {
    var a = A(), p = o.g.position, ry = o.g.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry);
    o.landed = true; o.done = true; o.rm = 45; try { snd(90, 0.3, 'square', 0.08); } catch (e) { }
    o.cargo.forEach(function (c) {
      for (var k = 0; k < c.n; k++) {
        var x = p.x + fx * (6 + rnd() * 3) + (rnd() - 0.5) * 3, z = p.z + fz * (6 + rnd() * 3) + (rnd() - 0.5) * 3;
        var u = a.addUnit('zh', c.rol, x, z, { wave: o.wid, goal: c.goal ? [c.goal[0] + (rnd() - 0.5) * 10, c.goal[1] + (rnd() - 0.5) * 22, 5] : null });
        u.assault = !!c.assault;
      }
    });
    if (o.tank) spawnVeh('tank', p.x + fx * 9, p.z + fz * 9, ry, o.wid, [[400, p.z], [392, p.z + (rnd() - 0.5) * 30]]);
  }
  function boatTick(o, dt) {
    o.t += dt; var p = o.g.position;
    if (o.sunk) { o.sk += dt; p.y -= dt * 0.9; o.g.rotation.z += dt * 0.3; if (o.sk > 6) { scene.remove(o.g); o.gone = true; } return; }
    if (!o.landed) {
      var dx = o.to[0] - p.x, dz = o.to[1] - p.z, d = hyp(dx, dz);
      if (d > 1.5) { var v = Math.min(8, 2 + d * 0.05); p.x += dx / d * v * dt; p.z += dz / d * v * dt; p.y = 0.05 + Math.sin(o.t * 2) * 0.1; o.g.rotation.z = Math.sin(o.t * 1.6) * 0.04; }
      else unload(o);
    } else {
      if (o.ramp) o.ramp.rotation.x += (1.35 - o.ramp.rotation.x) * Math.min(1, dt * 2);
      o.rm -= dt; if (o.rm <= 0) { scene.remove(o.g); o.gone = true; }
    }
  }
  /* impacto de flak / MG pesada sobre una lancha: se hunde con toda la carga */
  function sinkBoat(o, by) {
    if (o.sunk || o.landed) return; o.sunk = true; o.sk = 0; o.done = true; var a = A(), p = o.g.position;
    try { burst(p.x, 1.5, p.z, 0xff8a20, 26, 0.9, 9); burst(p.x, 1, p.z, 0xc8d8e0, 20, 1.2, 7); snd(60, 0.5, 'sawtooth', 0.18); } catch (e) { }
    var n = 0; o.cargo.forEach(function (c) { n += c.n; }); a.S.stats.bajas += n; if (by === 'jugador') a.S.stats.bajasJug += n;
    a.feed('★ Lancha de desembarco hundida' + (n ? ' · ' + n + ' marinos al agua' : '') + (o.tank ? ' con su tanque' : ''));
  }
  ZAR.hitBoat = function (x, y, z, dmg, by) {
    for (var i = 0; i < ZAR.boats.length; i++) { var o = ZAR.boats[i]; if (o.sunk || o.landed || o.gone) continue; var p = o.g.position; if (hyp(p.x - x, p.z - z) < 6 && y < 4) { o.hp -= dmg; if (o.hp <= 0) sinkBoat(o, by); return true; } }
    return false;
  };

  /* ------------------------------------- tanques, antitanques y morteros (VEH32) */
  function vehReady() { return typeof VEH32 !== 'undefined' && typeof vehSpawn32 === 'function' && typeof tank32 === 'function'; }
  function vehWire() {
    if (!vehReady()) return false;
    var a = A();
    if (VEH32.origin) VEH32.origin(0); else VEH32.X = 0;
    VEH32.floor = function (x, z) { return a.groundY(x, z); };
    VEH32.allies = function () { var r = []; for (var i = 0; i < a.U.length; i++) { var u = a.U[i]; if (!u.dead && u.fac === 'arg') r.push(u); } return r; };
    VEH32.onAllyHit = function (n, d) { if (n && n.fac === 'arg' && !n.dead) a.hurt(n, d * 0.4, 'zh'); return true; };   /* la tropa tras el parapeto: daño reducido */
    VEH32.onKill = function (v) { if (v && v.zar) { a.S.stats.bajas++; a.feed('★ ' + (v.type === 'tank' ? 'Tanque' : v.type === 'mortar' ? 'Mortero' : 'Cañón antitanque') + ' de Zheng-Hua destruido'); } };
    return true;
  }
  function spawnVeh(kind, x, z, ry, wid, path) {
    if (!vehWire()) return null; var v = null;
    try { v = kind === 'tank' ? tank32('veyrn', 'medium') : kind === 'at' ? atgun32('veyrn') : mortar32('veyrn'); } catch (e) { console.warn('[ZAR] veh', e); return null; }
    try {
      vehSpawn32(v, x, z, ry || 0); v.zar = true; v.wid = wid; v.name = kind === 'tank' ? 'el tanque de Zheng-Hua' : kind === 'at' ? 'el antitanque de Zheng-Hua' : 'el mortero de Zheng-Hua';
      if (kind !== 'tank' && typeof gunCrew32 === 'function') gunCrew32(v, { n: v.crew.length, abandon: false });
      if (kind === 'tank' && path && typeof vehOrder32 === 'function') vehOrder32(v, { mode: 'advance', path: path });
    } catch (e) { console.warn('[ZAR] spawn', e); return null; }
    var o = { v: v, kind: kind, wid: wid, adv: kind === 'at' ? path : null, smk: kind === 'mortar' ? 18 + rnd() * 10 : 0 };
    ZAR.veh.push(o); return o;
  }
  ZAR.vehicle = spawnVeh;
  /* el antitanque avanza a brazo entre disparos; el mortero alterna fuego y cortinas de humo */
  function vehTick(o, dt) {
    var v = o.v; if (!v.alive) return;
    if (o.adv && o.adv.length) {
      var p = v.g.position, t = o.adv[0], dx = t[0] - p.x, dz = t[1] - p.z, d = hyp(dx, dz), m = v.mounts[0];
      if (d < 1.5) o.adv.shift();
      else if (!(m && m.tgt) || m.cd > 2) { var s = 0.9 * dt; p.x += dx / d * s; p.z += dz / d * s; v.g.rotation.y = Math.atan2(dx, dz); try { p.y = A().groundY(p.x, p.z); vhObUpd32(v); } catch (e) { } }
    }
    if (o.kind === 'mortar') {
      o.smk -= dt; if (o.smk <= 0) { o.smk = 26 + rnd() * 14;
        var tx = 300 + rnd() * 90, tz = -320 + rnd() * 60; if (v.g.position.x > 380) { tx = 400 + rnd() * 20; tz = -150 + rnd() * 280; }
        try { if (typeof vhSmoke32 === 'function') vhSmoke32(v, tx, tz); else if (SM.W && SM.W.humo) SM.W.humo(tx, 0.5, tz, 2); } catch (e) { }
        try { if (SM.W && SM.W.humo) SM.W.humo(tx, 0.5, tz, 2); } catch (e) { }
        A().feed('Morteros de Zheng-Hua: cortina de humo frente a la muralla'); }
    }
  }

  /* -------------------------------------------------- Flak 88 sobre la muralla costera */
  var FK = { x: 380, z: 70 };
  function shell() { var m = new T3.Mesh(new T3.CylinderGeometry(0.055, 0.055, 0.62, 8), new T3.MeshLambertMaterial({ color: 0xb08a3a })); m.rotation.x = PI / 2; m.visible = false; return m; }
  function flakInit() {
    var a = A(), mk = fn('flak88_30'); if (!mk) return null; var m;
    try { m = mk({}); } catch (e) { console.warn('[ZAR] flak', e); return null; }
    m.position.set(FK.x, 9, FK.z); m.rotation.y = PI / 2; m.userData.sm = true; scene.add(m);
    var y = m.userData.yaw, pt = m.userData.pitch;
    var lay = a.addUnit('arg', 'artillero', FK.x - 1, FK.z - 1.4, { y: 9, hold: [FK.x - 1, FK.z - 1.4], yaw: PI / 2, noFire: true, flag: 'flak', name: 'Apuntador' });
    var ld = a.addUnit('arg', 'artillero', FK.x - 1.6, FK.z + 2.4, { y: 9, hold: [FK.x - 1.6, FK.z + 2.4], yaw: PI / 2, noFire: true, flag: 'flak', name: 'Cargador' });
    [lay, ld].forEach(function (u) { u.frozen = true; u.noRef = true; var g = u.g.userData; if (g && g.mR) g.mR.children.forEach(function (c) { c.visible = false; }); });
    var sh = shell(); if (ld.g.userData.ch) { ld.g.userData.ch.add(sh); sh.position.set(0, 0.22, 0.32); }
    var F = { m: m, y: y, pt: pt, lay: lay, ld: ld, sh: sh, cd: 5, tgt: null, ls: 0, lk: 0, t: 0, kick: 0, crank: 0, yaw0: 0 };
    lay.poseFn = function (u, dt) { pose(u, 'lay', F, dt); }; ld.poseFn = function (u, dt) { pose(u, 'ld', F, dt); };
    /* manos del apuntador en el volante de dirección (IK de 2 huesos del MRAE) */
    try {
      if (window.MRAE && MRAE.hold) {
        var vR = new T3.Vector3(), vL = new T3.Vector3();
        MRAE.hold(lay.g.userData, 'R', function () { return y.localToWorld(vR.set(-0.8, 0.7 + Math.sin(F.crank) * 0.08, 0.1 + Math.cos(F.crank) * 0.08)); }, function () { return !ZAR.on ? 'drop' : !lay.dead; });
        MRAE.hold(lay.g.userData, 'L', function () { return y.localToWorld(vL.set(-0.56, 0.64, 0.06)); }, function () { return !ZAR.on ? 'drop' : !lay.dead; });
      }
    } catch (e) { }
    return F;
  }
  /* poses tomadas de la dotación del fiordo (ACT30 flaklay / flakload) sobre el esqueleto común */
  function pose(u, role, F, dt) {
    var ud = u.g.userData; if (!ud || !ud.l1) return; var k = Math.min(1, dt * 10), L = function (o, ax, v) { if (o) o.rotation[ax] += (v - o.rotation[ax]) * k; };
    if (role === 'lay') {
      var w = new T3.Vector3(); F.y.localToWorld(w.set(-0.68, -0.25, -0.22)); u.g.position.copy(w); u.g.rotation.y = F.m.rotation.y + F.y.rotation.y;
      L(ud.l1, 'x', -1.45); L(ud.l2, 'x', -1.45); L(ud.k1, 'x', 1.55); L(ud.k2, 'x', 1.55); L(ud.b || ud.ch, 'x', 0.12 + F.kick * 0.1);
      L(ud.aR, 'x', -1.1); L(ud.aL, 'x', -1.0); L(ud.eR, 'x', -0.5); L(ud.eL, 'x', -0.5);
    } else {
      var lz = F.ls === 3 ? -1.55 + 0.35 * F.lk : F.ls === 1 ? -2.4 : -2.1, lx = F.ls === 1 ? 1.5 : 0.9, w2 = new T3.Vector3();
      F.y.localToWorld(w2.set(lx, -0.65, lz)); w2.y = 9; u.g.position.lerp(w2, Math.min(1, dt * 4)); u.g.rotation.y = F.m.rotation.y + F.y.rotation.y + (F.ls === 1 ? PI / 2 : 0);
      var crouch = F.ls === 1 ? 1 : 0, carry = F.ls === 2 || F.ls === 3 ? 1 : 0;
      L(ud.l1, 'x', -0.9 * crouch); L(ud.l2, 'x', -0.9 * crouch); L(ud.k1, 'x', 1.6 * crouch); L(ud.k2, 'x', 1.6 * crouch);
      L(ud.aR, 'x', carry ? -1.25 : crouch ? -1.0 : -0.15); L(ud.aL, 'x', carry ? -1.2 : crouch ? -0.9 : -0.1); L(ud.eR, 'x', carry ? -0.7 : -0.3); L(ud.eL, 'x', carry ? -0.7 : -0.3);
      F.sh.visible = carry === 1;
    }
  }
  function flakPick(F) {
    var p = F.m.position, best = null, bd = 900, i;
    for (i = 0; i < ZAR.boats.length; i++) { var o = ZAR.boats[i]; if (o.landed || o.sunk || o.gone) continue; var d = hyp(o.g.position.x - p.x, o.g.position.z - p.z); if (d < bd) { bd = d; best = { b: o }; } }
    for (i = 0; i < ZAR.veh.length; i++) { var w = ZAR.veh[i].v; if (!w.alive || !w.on) continue; var q = w.g.position; if (q.x < 386) continue; var d2 = hyp(q.x - p.x, q.z - p.z) * (ZAR.veh[i].kind === 'tank' ? 0.6 : 0.9); if (d2 < bd) { bd = d2; best = { v: w }; } }
    if (!best) for (i = 0; i < ZAR.ships.length; i++) { var sg = ZAR.ships[i].g.position, d3 = hyp(sg.x - p.x, sg.z - p.z); if (d3 < 1400 && (!best || d3 < bd)) { bd = d3; best = { s: ZAR.ships[i] }; } }   /* sin blancos cercanos: hostiga a la flota */
    return best;
  }
  function flakTick(F, dt) {
    var a = A(); if (F.lay.dead && F.ld.dead) return; F.t += dt; F.kick = Math.max(0, F.kick - dt * 2.5);
    var g = F.y, pt = F.pt, tg = F.tgt;
    if (!tg || (tg.b && (tg.b.landed || tg.b.sunk)) || (tg.v && !tg.v.alive) || (tg.s && (ZAR.boats.some(function (o) { return !o.landed && !o.sunk && !o.gone; }) || ZAR.veh.some(function (q) { return q.v.alive && q.v.on && q.v.g.position.x >= 386; })))) tg = F.tgt = flakPick(F);
    if (tg && !F.lay.dead) {
      var tp = tg.b ? tg.b.g.position : tg.s ? tg.s.g.position : tg.v.g.position, wp = new T3.Vector3(); F.m.getWorldPosition(wp);
      var want = Math.atan2(tp.x - wp.x, tp.z - wp.z) - F.m.rotation.y, cur = g.rotation.y, dd = ((want - cur + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
      var st = Math.max(-1.4 * dt, Math.min(1.4 * dt, dd)); g.rotation.y += st; F.crank += Math.abs(st) * 18;
      if (pt) pt.rotation.x += ((-0.02 - hyp(tp.x - wp.x, tp.z - wp.z) * 0.00004) - pt.rotation.x) * Math.min(1, dt * 3);
      F.cd -= dt;
      if (F.cd <= 0 && Math.abs(dd) < 0.1 && F.ls === 0) {
        F.cd = 4.2 + rnd() * 1.5; F.kick = 1; F.shots = (F.shots || 0) + 1; F.ls = 1; F.lk = 0; F.m.userData.kick = 1;
        try { var mz = (F.m.userData.muzzles && F.m.userData.muzzles[0]) || pt || g, mp = new T3.Vector3(); mz.getWorldPosition(mp); burst(mp.x, mp.y, mp.z, 0xffd080, 16, 0.5, 8); snd(70, 0.35, 'sawtooth', 0.2); shake = Math.max(shake, 0.35); } catch (e) { }
        var tt = tg, dist = hyp(tp.x - wp.x, tp.z - wp.z), hx = tp.x, hz = tp.z, hit = rnd() < 0.62;
        a.later(300 + dist * 1.1, function () {
          var x = hit ? hx : hx + (rnd() - 0.5) * 14, z = hit ? hz : hz + (rnd() - 0.5) * 14;
          try { burst(x, 1.4, z, 0xff8a20, 20, 0.8, 9); burst(x, 1.2, z, x > 430 ? 0xc8d8e0 : 0x555555, 14, 1.1, 6); snd(60, 0.4, 'sawtooth', 0.12); } catch (e) { }
          if (hit && tt.b) sinkBoat(tt.b, 'flak');
          else if (hit && tt.v && typeof vhVehDmg32 === 'function') { try { vhVehDmg32(tt.v, tt.v.type === 'tank' ? 420 : 300, 'he', wp.x, wp.z); } catch (e) { } }
          a.aoe(x, z, 6, 120, 'zh', 'flak');
        });
      }
    }
    /* ciclo del cargador tras el disparo: cajón → recámara */
    if (F.ls) { F.lk += dt; var dur = F.ls === 1 ? 0.9 : F.ls === 2 ? 0.8 : 0.7; if (F.lk >= dur) { F.lk = 0; F.ls = F.ls === 3 ? 0 : F.ls + 1; } }
  }

  /* ------------------------------------------------------------ zapadores */
  /* rol 'zapador' de Zheng-Hua (cuerpo del catálogo, con tijera de alambre). Van a la alambrada,
     la cortan (agachados, 4 s) y abren el paso; los que llegan al portón norte plantan la carga. */
  var WIRE_Z = [-352, -364, -376];
  ZAR.sapper = function (u) {
    u.sap = { st: 'wire', row: WIRE_Z.length - 1, t: 0 }; u.noFire = true; u.noRush = true; u.assault = true;   /* no se paran a tirotearse */ u.assault = false; u.hunt = false; u.goals = null;
    u.goal = [u.g.position.x, WIRE_Z[WIRE_Z.length - 1] - 1.5, 1.2]; ZAR.sap.push(u);
  };
  function cutWire(x, z) {
    /* abre 4 m de alambrada: se quitan los colisionadores de ese tramo */
    var n = 0; for (var i = obstB.length - 1; i >= 0; i--) { var b = obstB[i]; if (b.h < 1.4 && Math.abs(b.z - z) < 2.5 && Math.abs(b.x - x) < b.hw + 2 && b.hw < 70 && b.hd < 3) {
      if (b.hw > 4) { var L = { x: b.x - b.hw, r: x - 2 }, R = { x: x + 2, r: b.x + b.hw }; obstB.splice(i, 1); if (L.r - L.x > 0.5) obstB.push(Object.assign({}, b, { x: (L.x + L.r) / 2, hw: (L.r - L.x) / 2 })); if (R.r - R.x > 0.5) obstB.push(Object.assign({}, b, { x: (R.x + R.r) / 2, hw: (R.r - R.x) / 2 })); }
      else obstB.splice(i, 1); n++; } }
    try { burst(x, 0.6, z, 0xcfc8b8, 6, 0.3, 2); snd(2400, 0.05, 'square', 0.03); } catch (e) { }
    ZAR.cuts++; return n;
  }
  function sapTick(u, dt) {
    var s = u.sap, a = A(), p = u.g.position, ud = u.g.userData;
    if (s.st === 'wire') {
      var gz = WIRE_Z[s.row] - 1.5;
      if (!u.goal) { u.goal = [p.x, gz, 1.2]; u.st = 'adv'; u.hold = null; }
      if (Math.abs(p.z - gz) < 2.2) { s.st = 'cut'; s.t = 0; u.noFire = true; u.pause = 5; }
    } else if (s.st === 'cut' || s.st === 'plant') {
      s.t += dt; u.pause = 1; if (ud && ud.l1) { ud.l1.rotation.x = -1.2; ud.l2.rotation.x = -0.4; if (ud.k1) ud.k1.rotation.x = 1.9; if (ud.k2) ud.k2.rotation.x = 1.0; ud.aR.rotation.x = -0.9 + Math.sin(s.t * 9) * 0.25; ud.aL.rotation.x = -0.8; }
      if (s.st === 'cut' && s.t > 4) {
        cutWire(p.x, WIRE_Z[s.row]);
        if (s.row === WIRE_Z.length - 1 && !ZAR.cutMsg) { ZAR.cutMsg = 1; a.alerta('Zapadores de Zheng-Hua cortan la alambrada de la estepa', 3600); }
        s.row--; u.st = 'adv'; u.hold = null; u.arrived = false; if (s.row >= 0) { s.st = 'wire'; u.goal = [p.x, WIRE_Z[s.row] - 1.5, 1.2]; }
        else { s.st = 'gate'; u.noFire = true; u.goal = [(rnd() - 0.5) * 6, SM.MAPA.muralla.z - 5, 1.2]; }
      }
      if (s.st === 'plant' && s.t > 5) {
        s.st = 'done'; u.noFire = false; u.assault = false; u.st = 'adv'; u.hold = null; u.goal = [p.x, p.z - 30, 4];
        try { burst(p.x, 1.5, p.z + 2, 0xff8a20, 30, 1, 10); burst(p.x, 1.5, p.z + 2, 0x555555, 18, 1.4, 6); snd(50, 0.6, 'sawtooth', 0.22); shake = Math.max(shake, 1.0); } catch (e) { }
        a.aoe(p.x, p.z + 2, 6, 140, 'arg', 'zh');
        try { if (SM.W && SM.W.damage) { var d = SM.W.damage('puerta_norte', 45); if (d >= 40 && !ZAR.breachMsg) { ZAR.breachMsg = 1; a.alerta('¡Brecha en el portón norte! ¡Tapen la brecha!', 4200); a.radio('¡Volaron el portón! ¡Todos a la puerta norte, que no pase nadie!', 4.5); } else a.alerta('Carga de zapa contra el portón norte', 3000); } } catch (e) { }
      }
    } else if (s.st === 'gate') {
      if (!s.gx) s.gx = u.goal ? u.goal[0] : p.x; var gzz = SM.MAPA.muralla.z - 5;
      if (!u.goal) { u.goal = [s.gx, gzz, 1.2]; u.st = 'adv'; u.hold = null; }
      if (hyp(p.x - s.gx, p.z - gzz) < 3) { s.st = 'plant'; s.t = 0; u.pause = 6; if (!ZAR.plantMsg) { ZAR.plantMsg = 1; a.alerta('¡Zapadores en el portón! ¡Bajen a esos zapadores!', 3600); } }
    }
  }

  /* ---------------------------------------------------------------- ciclo */
  ZAR.start = function () {
    ZAR.clear(); ZAR.on = true; ZAR.t = 0; ZAR.cuts = 0; ZAR.cutMsg = ZAR.plantMsg = ZAR.breachMsg = 0;
    FLEET.forEach(function (o) { var s = mkShip(o); if (s) ZAR.ships.push(s); });
    ZAR.flak = flakInit();
  };
  ZAR.tick = function (dt) {
    if (!ZAR.on) return; ZAR.t += dt; var i;
    for (i = 0; i < ZAR.ships.length; i++) shipTick(ZAR.ships[i], dt);
    for (i = ZAR.boats.length - 1; i >= 0; i--) { boatTick(ZAR.boats[i], dt); if (ZAR.boats[i].gone) { var a = A(), k = a.S.boats.indexOf(ZAR.boats[i]); if (k >= 0) a.S.boats.splice(k, 1); ZAR.boats.splice(i, 1); } }
    for (i = ZAR.sap.length - 1; i >= 0; i--) { var u = ZAR.sap[i]; if (u.dead) { ZAR.sap.splice(i, 1); continue; } sapTick(u, dt); }
    if (ZAR.flak) try { flakTick(ZAR.flak, dt); } catch (e) { console.warn('[ZAR] flak', e); ZAR.flak = null; }
    for (i = 0; i < ZAR.veh.length; i++) vehTick(ZAR.veh[i], dt);
    if (ZAR.veh.length && typeof vehUpd32 === 'function') { try { if (VEH32.origin && VEH32.X !== 0) VEH32.origin(0); vehUpd32(dt); } catch (e) { if (!ZAR.ve) { ZAR.ve = 1; console.warn('[ZAR] vehUpd32', e); } } }
  };
  ZAR.alive = function (wid) { var n = 0; ZAR.veh.forEach(function (o) { if (o.v.alive && o.wid === wid) n++; }); return n; };
  ZAR.clear = function () {
    ZAR.on = false;
    ZAR.ships.forEach(function (s) { scene.remove(s.g); }); ZAR.ships = [];
    ZAR.boats.forEach(function (o) { scene.remove(o.g); }); ZAR.boats = [];
    if (ZAR.flak) { scene.remove(ZAR.flak.m); ZAR.flak = null; }
    try { if (typeof vhVehClear32 === 'function' && ZAR.veh.length) vhVehClear32(); } catch (e) { }
    ZAR.veh = []; ZAR.sap = [];
  };
})();
