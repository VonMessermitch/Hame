/* =====================================================================
   sm_asedio · DEFENSA DE LA GRAN MURALLA BAJO ASEDIO (nivel 23, fase I)
   Solo reutiliza modelos y sistemas que ya existen en el juego:
   · MG 08 Maxim del motor (mkMG08 + mg08_v50: cerrojo, cinta, calor, casquillos). La de la azotea de
     San Miguel la usa el jugador (toggleMG / nearMG del motor); las demás las sirven dotaciones de
     Argentum (apuntador arrodillado con las manos en las empuñaduras, IK de MRAE, y cargador).
   · Flak doble de 2 cm de la torpedera Wolf (nvGun15, misma pieza de mkWolf15) sobre plataformas del
     adarve: apuntador sentado con las manos en las empuñaduras de hombro y cargador. Tiran a los
     dragones (SM.DR.hit por zonas) y a los hidroaviones.
   · Hidroaviones de ataque de Zheng-Hua (mkSeaplane15('att')): pasadas de ametrallamiento y bombas a
     lo largo del adarve; registrados en HIT9 para que las balas del jugador los derriben.
   · Asedio: humo de incendios (SM.W.humo), artillería propia sobre la estepa, granadas de la flota en
     el patio, puesto de socorro con bandera de la Orden (FORTKIT 'cruz'), heridos y sanitario,
     correos que cruzan el patio y oficiales que dan voces.
   · Más tropa en los adarves: fusileros, cabos y oficiales con los cuerpos del juego (Veyrn).
   Todo se crea en AS.start() y se borra en AS.clear() (reintento o cambio de fase).
   ===================================================================== */
(function () {
  'use strict';
  var SM = window.SM = window.SM || {};
  var AS = SM.AS = { on: false, mgs: [], aa: [], planes: [], fx: [], misc: [], amb: [], tower: null, t: 0 };
  var T3 = THREE, PI = Math.PI;
  function A() { return SM.M && SM.M._api; }
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function rnd() { return Math.random(); }
  function pp() { return P.g.position; }
  function fn(f) { try { var r = eval(f); return typeof r === 'function' ? r : null; } catch (e) { return null; } }
  function det() { try { var d = +G.detail; return d >= 0 && d <= 2 ? d : 1; } catch (e) { return 1; } }
  function wrap(a) { return ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function near(x, y, z, r) { var p = pp(); return Math.abs(p.x - x) < r && Math.abs(p.z - z) < r; }
  var v0 = new T3.Vector3(), v1 = new T3.Vector3(), v2 = new T3.Vector3();
  var WY = 9;                         /* adarve del kit (muro de 9 m) */
  var NZ = -261.2, CXP = 381.2;       /* pivotes de las MG: junto al parapeto norte / costero */

  /* ------------------------------------------------------------ bases */
  var MAT = {};
  function mat(k, c) { return MAT[k] || (MAT[k] = new T3.MeshLambertMaterial({ color: c })); }
  function box(par, w, h, d, c, x, y, z, ry) { var m = new T3.Mesh(new T3.BoxGeometry(w, h, d), mat('c' + c, c)); m.position.set(x, y, z); if (ry) m.rotation.y = ry; par.add(m); return m; }
  /* tarima de tablones sobre sacos (la MG y su dotación quedan por encima del parapeto de 1,3 m) */
  function tarima(x, y, z, ry, w, d, h) {
    var g = new T3.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); AS.misc.push(g);
    box(g, w, h - 0.08, d, 0x8a7a58, 0, (h - 0.08) / 2, 0); box(g, w + 0.05, 0.08, d + 0.05, 0x6a5236, 0, h - 0.04, 0);
    for (var i = 0; i < 3; i++) box(g, 0.6, 0.28, 0.4, 0x9a8a62, -w / 2 + 0.4 + i * (w - 0.8) / 2, h + 0.14, d / 2 - 0.25);   /* sacos de costado */
    return g;
  }

  /* ------------------------------------------------ MG 08 del jugador (azotea de San Miguel) */
  function towerMG() {
    var mk = fn('mkMG08'); if (!mk) return null; var a = A(), tm = a.PT('torre_miguel'), x = tm[0] + 4.1, z = tm[1] - 1.0, y = 12.6;
    tarima(x, y, z, PI * 0.75, 1.6, 1.6, 0.45);
    var o = mk(x, z, y + 0.45, 23); o.g.rotation.y = PI * 0.75;
    if (o.mg50) { o.mg50.rest = PI * 0.75; o.mg50.lim = 1.6; }
    o.smTower = true; AS.misc.push(o.g); AS.tower = o; return o;
  }

  /* ------------------------------------------------ MG 08 con dotación de Argentum */
  var GL = [0.13, -0.01, -0.58], GR = [-0.13, -0.01, -0.58];
  function nest(x, z, ry, y0, arc) {
    var mk = fn('mkMG08'), a = A(); if (!mk) return null; var H = 0.45, y = y0 + H;
    var fx = Math.sin(ry), fz = Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry);
    tarima(x - fx * 0.5, y0, z - fz * 0.5, ry, 2.6, 2.6, H);
    var o = mk(x, z, y, 23); o.g.rotation.y = ry; if (o.mg50) { o.mg50.rest = ry; o.mg50.lim = arc; }
    AS.misc.push(o.g);
    var op = a.addUnit('arg', 'mg', x - fx * 1.2, z - fz * 1.2, { y: y, yaw: ry, noFire: true, flag: 'mgc', name: 'Ametrallador' });
    var ld = a.addUnit('arg', 'infanteria', x + rx * 0.95 - fx * 0.3, z + rz * 0.95 - fz * 0.3, { y: y, yaw: ry - PI / 2, noFire: true, flag: 'mgc', name: 'Cargador' });
    var N = { o: o, x: x, z: z, y: y, ry: ry, arc: arc, op: op, ld: ld, tg: null, ts: rnd(), burst: 0, cd: 1 + rnd() * 3, sht: 0, rl: 0, yaw: ry, pit: 0, t: rnd() * 9, thT: rnd(), hp0: 0, shot: 0 };
    /* cabeza de la dotación: recurso reutilizable recursos/armas/mg08_dotacion.js (calor, cinta, ráfagas, factor humano) */
    if (window.MG08D) N.S = MG08D.nuevo('mg08', { veterania: 0.25 + rnd() * 0.6 });
    [op, ld].forEach(function (u) {
      u.frozen = true; u.noRef = true; u.noRush = true; var ud = u.g.userData; if (ud && ud.mR) ud.mR.children.forEach(function (c) { c.visible = false; });
      u.poseFn = function (uu, dt) { poseCrew(N, uu, dt); };
    });
    try {
      if (window.MRAE && MRAE.hold) {
        var alive = function (u) { return function () { return !AS.on ? 'drop' : !u.dead && !N.player; }; };
        MRAE.hold(op.g.userData, 'L', function () { return o.bar.localToWorld(v1.set(GL[0], GL[1], GL[2])); }, alive(op));
        /* cambio de cinta: el apuntador abre la tapa (mano derecha arriba) y el proveedor mete la cinta nueva */
        MRAE.hold(op.g.userData, 'R', function () { var c = N.S && (N.S.fase === 'cinta' || N.S.fase === 'interrupción'); return c ? o.bar.localToWorld(v2.set(-0.02, 0.2 + Math.sin(N.t * 3) * 0.04, -0.28)) : o.bar.localToWorld(v2.set(GR[0], GR[1], GR[2])); }, alive(op));
        MRAE.hold(ld.g.userData, 'L', function () { var c = N.S && N.S.fase === 'cinta'; return o.bar.localToWorld(v1.set(0.16 + (c ? Math.sin(N.t * 2.2) * 0.12 : 0), -0.06 + (c ? 0.08 : 0), -0.12 + Math.sin(N.t * 9) * (N.burst > 0 ? 0.03 : 0))); }, alive(ld));
      }
    } catch (e) { }
    AS.mgs.push(N); return N;
  }
  /* postura del mg08_v50 (poseOp): arrodillado sobre la rodilla derecha, torso hacia las empuñaduras */
  function poseCrew(N, u, dt) {
    var ud = u.g.userData; if (!ud || !ud.l1) return; var k = Math.min(1, dt * 10), L = function (o, ax, v) { if (o) o.rotation[ax] += (v - o.rotation[ax]) * k; };
    var r = N.o.g.rotation.y, op = u === N.op, fire = N.burst > 0, p = u.g.position;
    if (op) {
      var side = N.player ? 1.1 : 0;   /* el jugador usa la MG: el apuntador se corre a un lado */
      p.x = N.x - Math.sin(r) * 1.2 + Math.cos(r) * side; p.z = N.z - Math.cos(r) * 1.2 - Math.sin(r) * side; u.g.rotation.y = r;
    } else { p.x = N.x + Math.cos(r) * 0.95 - Math.sin(r) * 0.3; p.z = N.z - Math.sin(r) * 0.95 - Math.cos(r) * 0.3; u.g.rotation.y = r - PI / 2; }
    p.y = N.y;
    var cub = N.S && N.S.fase === 'cubierto' && !N.player, by = cub ? 0.42 : 0.58;   /* bajo fuego: se agachan detrás del escudo */
    ud.l1.position.y = ud.l2.position.y = 0.58; if (ud.b) ud.b.position.y += (by - ud.b.position.y) * k;
    L(ud.l1, 'x', 0.05); L(ud.k1, 'x', 1.55); L(ud.l2, 'x', -1.05); L(ud.k2, 'x', 1.05);
    L(ud.b || ud.ch, 'x', (op ? 0.2 : 0.32) + (fire && op ? 0.03 : 0));
    if (ud.ch) ud.ch.rotation.x = Math.sin(N.t * 1.8) * 0.012 + (fire && op ? (rnd() - 0.5) * 0.02 : 0);
    if (ud.hd) { L(ud.hd, 'y', op ? 0 : -0.5 + Math.sin(N.t * 0.6) * 0.4); L(ud.hd, 'x', cub ? 0.65 : op ? 0.1 : 0.25); }
    if (N.player || !op) { L(ud.aR, 'x', -0.4); L(ud.eR, 'x', -0.6); if (N.player) { L(ud.aL, 'x', -0.3); L(ud.eL, 'x', -0.5); } }
  }
  function pickGround(N) {
    var a = A(), best = null, bd = 330, U = a.U, north = Math.abs(N.ry - PI) < 0.5 || Math.abs(N.ry + PI) < 0.5;
    for (var i = 0; i < U.length; i++) {
      var u = U[i]; if (u.dead || u.fac !== 'zh') continue; var q = u.g.position;
      if (N.field ? q.z > N.z + 4 : north ? q.z > -265 : q.x < 385) continue;                        /* sólo lo que está delante del parapeto */
      var d = hyp(q.x - N.x, q.z - N.z); if (d > bd || d < 6) continue;
      var ang = Math.atan2(q.x - N.x, q.z - N.z); if (Math.abs(wrap(ang - N.ry)) > N.arc) continue;
      best = u; bd = d;
    }
    return best;
  }
  /* sonido real del repo (samp34: muestras del usuario) con respaldo sintetizado */
  function sfx(n, vol, rate, x, z, o) { try { if (typeof samp34 === 'function' && samp34(n, vol, rate, x, z, o)) return true; } catch (e) { } return false; }
  function boom(x, z, k) { try { if (typeof snd12boom === 'function') { snd12boom(x, z, k); return; } } catch (e) { } try { snd(50, 0.6, 'sawtooth', 0.12 * k); } catch (e) { } }
  /* amenaza sobre la dotación: enemigos cerca del frente y heridas propias (factor humano) */
  function threat(N) {
    var a = A(), U = a.U, best = 1e9;
    for (var i = 0; i < U.length; i++) { var u = U[i]; if (u.dead || u.fac !== 'zh') continue; var q = u.g.position, d = hyp(q.x - N.x, q.z - N.z); if (d < best) best = d; }
    var k = best < 45 ? 0.16 : best < 90 ? 0.07 : best < 150 ? 0.025 : 0;
    var hp = (N.op.dead ? 0 : N.op.hp) + (N.ld.dead ? 0 : N.ld.hp); if (N.hp0 && hp < N.hp0 - 1) k += 0.45; N.hp0 = hp;
    return k;
  }
  function mgTick(N, dt) {
    var a = A(), o = N.o, st = o.mg50, S = N.S; N.t += dt;
    N.player = typeof curMG !== 'undefined' && curMG === o && P.mg;
    if (N.player) { N.burst = 0; return; }
    if (N.op.dead) { if (!N.ld.dead) { var t = N.op; N.op = N.ld; N.ld = t; } else return; }   /* muere el apuntador: el cargador toma la MG */
    var srv = (N.op.dead ? 0 : 1) + (N.ld.dead ? 0 : 1);
    N.ts -= dt; var nuevo = false; if (N.ts <= 0) { N.ts = 0.5 + rnd() * 0.3; var ot = N.tg; if (!N.tg || N.tg.dead || rnd() < 0.2) N.tg = pickGround(N); nuevo = N.tg && N.tg !== ot; }
    var tg = N.tg && !N.tg.dead ? N.tg : null;
    var want = tg ? Math.atan2(tg.g.position.x - N.x, tg.g.position.z - N.z) : N.ry + Math.sin(N.t * 0.3) * 0.35;
    var turn = (S && S.fase === 'cubierto') ? 0 : 1.6 * (srv > 1 ? 1 : 0.7);
    N.yaw += clamp(wrap(want - N.yaw), -turn * dt, turn * dt);
    var pit = 0, d = 100; if (tg) { var q = tg.g.position; d = hyp(q.x - N.x, q.z - N.z); pit = Math.atan2((q.y + 1.1) - (N.y + 1.15), d); }
    N.pit += (pit - N.pit) * Math.min(1, dt * 5);
    var rec = S ? S.rec : { y: 0, p: 0 };
    o.g.rotation.y = N.yaw + rec.y; o.bar.rotation.x = -clamp(N.pit + rec.p, -0.6, 0.5);
    var n;
    if (S) {
      N.thT -= dt; var am = 0; if (N.thT <= 0) { N.thT = 0.5; am = threat(N); }
      n = MG08D.paso(S, dt, { blanco: !!tg, nuevo: nuevo, alineado: Math.abs(wrap(want - N.yaw)) < 0.05, dist: d, servidores: srv, amenaza: am });
      o.belt = S.cinta; o.heat = S.calor; N.burst = S.fase === 'fuego' ? 1 : 0; N.rl = S.fase === 'cinta' ? 1 : 0;
      /* vapor de la camisa de agua cuando hierve */
      if (S.vapor && rnd() < dt * 3 && near(N.x, 0, N.z, 160)) try { o.bar.updateWorldMatrix(true, false); o.bar.localToWorld(v0.set(0, 0.12, 0.55)); smoke(v0.x, v0.y, v0.z, 1, 0.35, 0xe8eef0, 0.35, 1.2); } catch (e) { }
      if (S.fase === 'cinta' && !N.cintaSnd) { N.cintaSnd = 1; if (near(N.x, 0, N.z, 60)) sfx('flak_reload', 0.5, 1.3, N.x, N.z, { reach: 10 }); } else if (S.fase !== 'cinta') N.cintaSnd = 0;
      if (S.fase === 'interrupción' && !N.jamMsg) { N.jamMsg = 1; if (near(N.x, 0, N.z, 40)) try { a.sub('Ametrallador: «¡Interrupción! ¡Tirá de la palanca!»', 2); } catch (e) { } } else if (S.fase !== 'interrupción') N.jamMsg = 0;
    } else {
      /* respaldo sin recurso: ráfagas simples */
      n = 0; if (N.rl > 0) { N.rl -= dt; if (N.rl <= 0) o.belt = 250; }
      else { N.cd -= dt; if (N.burst <= 0) { if (tg && N.cd <= 0) { N.burst = 8 + (rnd() * 12 | 0); N.sht = 0; } } else { N.sht -= dt; if (N.sht <= 0) { N.sht = 0.133; N.burst--; n = 1; if (N.burst <= 0) N.cd = 1 + rnd() * 2; if (--o.belt <= 0) { N.rl = 9; N.burst = 0; } } } }
    }
    for (var k = 0; k < n; k++) {
      N.shot++;
      if (st) { st.k = 1; st.adv = (st.adv || 0) + 1; if (st.fl) { st.fl.visible = true; st.flashT = 0.04; } }
      if (!tg) continue;
      o.bar.updateWorldMatrix(true, false); o.bar.localToWorld(v0.set(0, 0.09, 1.05));
      var q2 = tg.g.position, e = S ? MG08D.error(S, d) : { h: (rnd() - 0.5) * (0.6 + d * 0.012) * 2, v: 0 };
      var fx = (q2.x - N.x) / (d || 1), fz = (q2.z - N.z) / (d || 1);
      var hx = q2.x - fz * e.h + fx * (rnd() - 0.5) * 3, hy = q2.y + 0.9 + e.v, hz = q2.z + fx * e.h + fz * (rnd() - 0.5) * 3;
      if (N.shot % 2 === 0) a.tracer(v0.x, v0.y, v0.z, hx, hy, hz, 'arg');
      var ph = S ? MG08D.impacto(S, d, { mueve: tg.mv > 0.4, expuesto: tg.st === 'hold' ? 0.5 : 0.7 }) : (d < 90 ? 0.08 : d < 180 ? 0.04 : 0.02);
      if (rnd() < ph) a.hurt(tg, 30, 'arg');
      else if (N.shot % 5 === 0 && near(hx, 0, hz, 140)) try { burst(hx, a.groundY(hx, hz) + 0.1, hz, 0xd8d4c8, 2, 0.25, 2); } catch (e2) { }   /* pique en la nieve */
      if (near(N.x, 0, N.z, 120) && N.shot % 3 === 0) try { burst(v0.x, v0.y, v0.z, 0xffd080, 2, 0.1, 3); } catch (e3) { }
      /* MG 08 real: muestra «ametralladora» del repo, más grave (rate 0,82) y posicional; un tiro de cada dos para no saturar voces */
      if (N.shot % 2 === 0 && near(N.x, 0, N.z, 320)) { if (!sfx('ametralladora', 0.55, 0.82, N.x, N.z, { reach: 26, max: 320 }) && near(N.x, 0, N.z, 70)) try { snd(140, 0.05, 'square', 0.025); } catch (e4) { } }
    }
  }

  /* ------------------------------------------------ Flak doble de 2 cm de la torpedera Wolf */
  function aaGun(x, z, ry) {
    var a = A(), nv = fn('nvGun15'), PBf = fn('PB'), pBf = fn('pBox'), pCf = fn('pCyl'), paf = fn('pa'), gT = fn('gTor'), bake = fn('pbMesh'); if (!nv || !PBf || !bake) return null;
    var HC = 0x606c64, DS = 0x34383c, ST = 0x6a6e70, g = new T3.Group(); g.position.set(x, WY, z); g.rotation.y = ry; scene.add(g); AS.misc.push(g);
    var VC = (function () { try { return eval('VCV'); } catch (e) { return mat('vc', 0x777777); } })();
    var q = PBf(); pCf(q, 1.35, 1.4, 0.6, ST, 0, 0.3, 0, 0, 0, 0, 12); pCf(q, 1.36, 1.36, 0.05, 0x3a3e42, 0, 0.62, 0, 0, 0, 0, 12); bake(q, g, VC);
    var gun = nv(g, 0, 0.62, 0, 0.62, 0, { n: 2, sp: 0.3, len: 1.7, r: 0.045, b0: 0.35, col: 0x2c2c2c },
      function (qy) { pCf(qy, .25, .32, .5, DS, 0, .25, 0, 0, 0, 0, 10); pBf(qy, .62, .1, .42, DS, 0, .5, 0); for (var k of [1, -1]) pBf(qy, .06, .35, .3, DS, k * .33, .64, 0); pBf(qy, .26, .05, .26, 0x2a2a2a, 0, .55, -.7); pBf(qy, .05, .5, .05, DS, 0, .3, -.7); pBf(qy, .92, .5, .03, HC, 0, .88, .52, -.15, 0, 0); },
      function (qp) { for (var k of [1, -1]) { pBf(qp, .14, .2, .7, 0x2c2c2c, k * .15, 0, 0); pBf(qp, .12, .26, .3, 0x4a4a3a, k * .15, .22, -.05); pCf(qp, .045, .045, .45, 0x555555, k * .15, -.06, .3, PI / 2, 0, 0, 6); pBf(qp, .1, .15, .25, 0x3a2a1a, k * .36, -.1, -.42); } if (paf && gT) paf(qp, gT(.12, .012, 3, 10), 0x222222, 0, .24, .42); pBf(qp, .02, .24, .02, 0x222222, 0, .14, .42); });
    var gn = a.addUnit('arg', 'artillero', x, z, { y: WY + 0.62, yaw: ry, noFire: true, flag: 'aac', name: 'Apuntador antiaéreo' });
    var ld = a.addUnit('arg', 'artillero', x + 1, z, { y: WY + 0.62, yaw: ry, noFire: true, flag: 'aac', name: 'Cargador' });
    var F = { g: g, gun: gun, x: x, z: z, ry: ry, gn: gn, ld: ld, tg: null, ts: 0, cd: 2, burst: 0, sht: 0, mzI: 0, t: rnd() * 9, kick: 0, mag: 20, rl: 0, last: null };
    [gn, ld].forEach(function (u) { u.frozen = true; u.noRef = true; u.noRush = true; var ud = u.g.userData; if (ud && ud.mR) ud.mR.children.forEach(function (c) { c.visible = false; }); u.poseFn = function (uu, dt) { poseAA(F, uu, dt); }; });
    try {
      if (window.MRAE && MRAE.hold) {
        var al = function (u) { return function () { return !AS.on ? 'drop' : !u.dead; }; };
        MRAE.hold(gn.g.userData, 'R', function () { return gun.pitch.localToWorld(v1.set(-0.36, -0.08, -0.45)); }, al(gn));
        MRAE.hold(gn.g.userData, 'L', function () { return gun.pitch.localToWorld(v2.set(0.36, -0.08, -0.45)); }, al(gn));
        MRAE.hold(ld.g.userData, 'R', function () { return gun.pitch.localToWorld(v1.set(0.15, 0.36 + (F.rl > 0 ? Math.sin(F.t * 6) * 0.08 : 0), -0.05)); }, al(ld));
      }
    } catch (e) { }
    AS.aa.push(F); return F;
  }
  /* apuntador sentado en el asiento del afuste (postura del flak del fiordo); cargador de pie a la derecha */
  function poseAA(F, u, dt) {
    var ud = u.g.userData; if (!ud || !ud.l1) return; var k = Math.min(1, dt * 10), L = function (o, ax, v) { if (o) o.rotation[ax] += (v - o.rotation[ax]) * k; };
    var y = F.gun.yaw; y.updateWorldMatrix(true, false);
    if (u === F.gn) {
      y.localToWorld(v0.set(0, -0.33, -0.74)); u.g.position.copy(v0); u.g.rotation.y = F.ry + y.rotation.y;
      L(ud.l1, 'x', -1.45); L(ud.l2, 'x', -1.45); L(ud.k1, 'x', 1.55); L(ud.k2, 'x', 1.55); L(ud.b || ud.ch, 'x', 0.05 - F.gun.pitch.rotation.x * 0.25 + F.kick * 0.05);
      if (ud.hd) L(ud.hd, 'x', F.gun.pitch.rotation.x * 0.6);
    } else {
      y.localToWorld(v0.set(0.95, -0.62, 0.1)); v0.y = WY + 0.62; u.g.position.lerp(v0, Math.min(1, dt * 6)); u.g.rotation.y = F.ry + y.rotation.y - PI / 2;
      L(ud.l1, 'x', 0); L(ud.l2, 'x', 0); L(ud.k1, 'x', 0.1); L(ud.k2, 'x', 0.1); L(ud.aL, 'x', F.rl > 0 ? -1.0 : -0.2); L(ud.eL, 'x', -0.5);
      if (ud.hd) L(ud.hd, 'x', -0.35);
    }
  }
  function airTargets() {
    var r = [], i, DR = SM.DR;
    if (DR && DR.list) for (i = 0; i < DR.list.length; i++) { var d = DR.list[i]; if (d.muerto || d.retirado) continue; r.push({ d: d, p: d.root.position }); }
    for (i = 0; i < AS.planes.length; i++) { var pl = AS.planes[i]; if (pl.hp > 0) r.push({ pl: pl, p: pl.g.position }); }
    return r;
  }
  function aaTick(F, dt) {
    var a = A(), gun = F.gun; F.t += dt; F.kick = Math.max(0, F.kick - dt * 6);
    if (F.gn.dead) { if (!F.ld.dead) { var t = F.gn; F.gn = F.ld; F.ld = t; } else return; }
    F.ts -= dt;
    if (F.ts <= 0) { F.ts = 0.6; var best = null, bd = 720, L = airTargets(); for (var i = 0; i < L.length; i++) { var p = L[i].p, d = hyp(p.x - F.x, p.z - F.z); if (d < bd && p.y > WY + 8) { bd = d; best = L[i]; } } if (!best || !F.tg || (F.tg.d && (F.tg.d.muerto || F.tg.d.retirado)) || (F.tg.pl && F.tg.pl.hp <= 0)) { F.tg = best; F.last = null; } }
    var tg = F.tg, wy = F.ry, wp = 0.05;
    if (tg) {
      var p = tg.p, vx = 0, vy = 0, vz = 0; if (F.last) { vx = (p.x - F.last[0]) / Math.max(dt, 0.01); vy = (p.y - F.last[1]) / Math.max(dt, 0.01); vz = (p.z - F.last[2]) / Math.max(dt, 0.01); } F.last = [p.x, p.y, p.z];
      var dist = hyp(p.x - F.x, p.z - F.z), tt = dist / 820, ax = p.x + vx * tt, ay = p.y + vy * tt + dist * dist * 0.000004, az = p.z + vz * tt;
      wy = Math.atan2(ax - F.x, az - F.z); wp = Math.atan2(ay - (WY + 1.3), hyp(ax - F.x, az - F.z)); F.aim = [ax, ay, az, dist];
    } else { wy = F.ry + Math.sin(F.t * 0.25) * 0.9; wp = 0.35 + Math.sin(F.t * 0.4) * 0.15; }
    var cy = gun.yaw.rotation.y, dy = wrap(wy - F.ry - cy); gun.yaw.rotation.y = cy + clamp(dy, -1.4 * dt, 1.4 * dt);
    var cp = -gun.pitch.rotation.x, tp = clamp(wp, -0.05, 1.0); gun.pitch.rotation.x = -(cp + clamp(tp - cp, -1.1 * dt, 1.1 * dt));
    if (F.rl > 0) { F.rl -= dt; if (F.rl <= 0) F.mag = 20; return; }
    F.cd -= dt;
    if (F.burst <= 0) { if (tg && F.cd <= 0 && Math.abs(dy) < 0.08 && Math.abs(tp - cp) < 0.08 && F.aim[3] < 650) { F.burst = 6 + (rnd() * 6 | 0); F.sht = 0; } return; }
    F.sht -= dt; if (F.sht > 0) return; F.sht = 0.11; F.burst--; F.mag--; F.kick = 1; if (F.burst <= 0) F.cd = 0.7 + rnd() * 1.2; if (F.mag <= 0) { F.rl = 3.2; F.burst = 0; }
    var mz = gun.muzzles[F.mzI++ % gun.muzzles.length]; mz.getWorldPosition(v0);
    var am = F.aim || [v0.x, v0.y + 100, v0.z, 500], d2 = am[3], spr = 2 + d2 * 0.02, ex = am[0] + (rnd() - 0.5) * spr, ey = am[1] + (rnd() - 0.5) * spr, ez = am[2] + (rnd() - 0.5) * spr;
    a.tracer(v0.x, v0.y, v0.z, ex, ey, ez, 'zh');
    var hit = rnd() < (d2 < 200 ? 0.11 : d2 < 400 ? 0.07 : 0.035);
    if (hit && tg) {
      if (tg.d && SM.DR) { var z = rnd(); SM.DR.hit(tg.d, 16, 'aa', z < 0.5 ? 'cuerpo' : z < 0.75 ? 'alaI' : 'alaD', [ex, ey, ez]); }
      else if (tg.pl) planeDmg(tg.pl, 18, 'aa');
    }
    if (near(F.x, 0, F.z, 500)) {
      try { if (F.mzI % 2 === 0) burst(v0.x, v0.y, v0.z, 0xffc070, 3, 0.15, 4); if (F.mzI % 3 === 0) burst(ex, ey, ez, 0x2a2a2a, 3, 0.6, 1.5); if (near(F.x, 0, F.z, 420) && !sfx('Flak_single', 0.5, 1.15 + rnd() * 0.1, F.x, F.z, { reach: 30, max: 420 }) && near(F.x, 0, F.z, 140)) snd(95, 0.07, 'square', 0.035); } catch (e) { }
    }
  }

  /* ------------------------------------------------ hidroaviones de ataque de Zheng-Hua */
  var RUNS = [
    { a: [420, 36, -262], b: [-320, 36, -262] }, { a: [-320, 36, -261], b: [420, 36, -261] },
    { a: [380, 36, 260], b: [380, 36, -300] }, { a: [379, 36, -300], b: [379, 36, 260] }
  ];
  function spawnPlane(z0) {
    var mk = fn('mkSeaplane15'), a = A(); if (!mk) return null; var g;
    try { g = mk('att'); } catch (e) { return null; }
    g.rotation.order = 'YXZ'; g.position.set(980, 85, z0); g.rotation.y = -PI / 2; scene.add(g);
    var hp = 140 * a.DK(0.8, 1, 1.25);
    var pl = { g: g, hp: hp, max: hp, st: 'in', run: RUNS[(rnd() * RUNS.length) | 0], runs: 0, hd: -PI / 2, sp: 42, bank: 0, pch: 0, t: 0, gunT: 0, bombs: 2, smk: 0, dead: false };
    pl.hit = { foe: true, x: function () { return pl.g.position.x; }, z: function () { return pl.g.position.z; }, get y0() { return pl.g.position.y - 2.5; }, get y1() { return pl.g.position.y + 3; }, r: 7, ok: function () { return pl.hp > 0 && AS.on; }, dmg: function (v) { planeDmg(pl, v, 'jugador'); } };
    try { HIT9.push(pl.hit); } catch (e) { }
    AS.planes.push(pl); return pl;
  }
  function planeDmg(pl, v, by) {
    if (pl.hp <= 0) return; pl.hp -= v;
    try { burst(pl.g.position.x, pl.g.position.y, pl.g.position.z, 0xffd890, 3, 0.25, 4); } catch (e) { }
    if (pl.hp <= 0) {
      pl.st = 'fall'; pl.t = 0; pl.spin = (rnd() < 0.5 ? -1 : 1) * (1 + rnd());
      var a = A(); a.feed('★ Hidroavión de Zheng-Hua derribado' + (by === 'jugador' ? ' por el Teniente' : by === 'aa' ? ' por la antiaérea' : ''));
      try { a.S.stats.aviones = (a.S.stats.aviones || 0) + 1; if (by === 'jugador') a.S.stats.bajasJug++; } catch (e) { }
      if (!AS.firstDown) { AS.firstDown = 1; a.radio('¡Cayó uno! ¡Sigan tirándole a esos aviones, que vuelven!', 3.5); }
    }
  }
  function steer(pl, tx, ty, tz, dt, turn) {
    var p = pl.g.position, want = Math.atan2(tx - p.x, tz - p.z), d = wrap(want - pl.hd), st = clamp(d, -turn * dt, turn * dt);
    pl.hd += st; pl.bank += (clamp(-d * 1.4, -0.9, 0.9) - pl.bank) * Math.min(1, dt * 3);
    var dy = ty - p.y; p.y += clamp(dy, -14 * dt, 10 * dt); pl.pch += (clamp(-dy * 0.03, -0.35, 0.35) - pl.pch) * Math.min(1, dt * 3);
    p.x += Math.sin(pl.hd) * pl.sp * dt; p.z += Math.cos(pl.hd) * pl.sp * dt;
    pl.g.rotation.y = pl.hd; pl.g.rotation.x = pl.pch; pl.g.rotation.z = pl.bank;
    return hyp(tx - p.x, tz - p.z);
  }
  function planeTick(pl, dt) {
    var a = A(), p = pl.g.position, u = pl.g.userData; pl.t += dt; if (u && u.prop) u.prop.rotation.z += dt * 45;
    if (pl.st === 'fall') {
      pl.sp = Math.max(28, pl.sp - dt * 4); pl.pch = Math.min(1.0, pl.pch + dt * 0.5); pl.bank += pl.spin * dt;
      p.x += Math.sin(pl.hd) * pl.sp * dt; p.z += Math.cos(pl.hd) * pl.sp * dt; p.y -= (10 + pl.t * 9) * dt; pl.g.rotation.x = pl.pch; pl.g.rotation.z = pl.bank;
      pl.smk -= dt; if (pl.smk <= 0) { pl.smk = 0.08; try { smoke(p.x, p.y, p.z, 1, 2.5, 0x2a2a2a, 0.8, 1.6); if (rnd() < 0.4) burst(p.x, p.y, p.z, 0xff7a20, 2, 0.3, 2); } catch (e) { } }
      var gy = p.x > 430 ? 0 : a.groundY(p.x, p.z);
      if (p.y < gy + 1) {
        try { burst(p.x, gy + 1, p.z, 0xff8a20, 30, 1.2, 12); burst(p.x, gy + 1, p.z, p.x > 430 ? 0xd0dce4 : 0x333333, 20, 1.6, 8); boom(p.x, p.z, 1.2); if (near(p.x, 0, p.z, 160)) shake = Math.max(shake, 0.6); } catch (e) { }
        if (p.x < 430) a.aoe(p.x, p.z, 8, 120, 'arg', 'zh');
        pl.dead = true;
      }
      return;
    }
    var R = pl.run;
    if (pl.st === 'in') {   /* se alinea con la entrada de la pasada, desde lejos */
      var ex = R.a[0] + (R.a[0] - R.b[0]) * 0.35, ez = R.a[2] + (R.a[2] - R.b[2]) * 0.35;
      if (steer(pl, ex, 70, ez, dt, 0.55) < 40) { pl.st = 'run'; pl.gunT = 0; if (!AS.planeMsg || pl.runs === 0) { AS.planeMsg = 1; a.alerta('¡Hidroaviones de Zheng-Hua en pasada sobre el adarve! ¡Cuerpo a tierra!', 3200); } }
    } else if (pl.st === 'run') {
      var dRem = steer(pl, R.b[0], R.b[1], R.b[2], dt, 0.35), dTot = hyp(R.b[0] - R.a[0], R.b[2] - R.a[2]);
      var on = hyp(p.x - R.a[0], p.z - R.a[2]) < dTot + 60 && dRem < dTot + 40 && p.y < 60;
      if (on) {
        pl.gunT -= dt; if (pl.gunT <= 0) {
          pl.gunT = 0.09; var fx = Math.sin(pl.hd), fz = Math.cos(pl.hd), tx = p.x + fx * 55 + (rnd() - 0.5) * 5, tz = p.z + fz * 55 + (rnd() - 0.5) * 5, ty = WY + 0.2;
          a.tracer(p.x + fz * 3, p.y - 0.3, p.z - fx * 3, tx, ty, tz, 'zh'); a.tracer(p.x - fz * 3, p.y - 0.3, p.z + fx * 3, tx - fz * 2, ty, tz + fx * 2, 'zh');
          if (rnd() < 0.5) try { burst(tx, ty, tz, 0xbfb6a0, 2, 0.3, 3); } catch (e) { }
          var U = a.U; for (var i = 0; i < U.length; i++) { var w = U[i]; if (w.dead || w.fac !== 'arg') continue; var q = w.g.position; if (Math.abs(q.x - tx) < 2.5 && Math.abs(q.z - tz) < 2.5 && rnd() < 0.16) a.hurt(w, 28, 'zh'); }
          var pq = pp(); if (Math.abs(pq.x - tx) < 2.2 && Math.abs(pq.z - tz) < 2.2 && rnd() < 0.3) a.hitP(9);
          if (near(p.x, 0, p.z, 260) && rnd() < 0.5) try { if (!sfx('mg15', 0.6, 1.05, p.x, p.z, { reach: 30, max: 300 })) snd(160, 0.04, 'square', 0.03); } catch (e) { }
        }
        if (pl.bombs > 0 && dRem < dTot * (pl.bombs === 2 ? 0.7 : 0.35)) {
          pl.bombs--; var bx = p.x + Math.sin(pl.hd) * 18, bz = p.z + Math.cos(pl.hd) * 18;
          a.later(900, function () {
            var gy2 = a.groundY(bx, bz), y = Math.abs(bz + 260) < 3.5 || Math.abs(bx - 380) < 3.5 ? WY : gy2;
            try { burst(bx, y + 1, bz, 0xff8a20, 22, 1, 10); burst(bx, y + 1, bz, 0x555555, 14, 1.4, 6); boom(bx, bz, 1); if (near(bx, 0, bz, 40)) shake = Math.max(shake, 0.8); } catch (e) { }
            a.aoe(bx, bz, 6.5, 110, 'arg', 'zh'); var q = pp(); if (hyp(q.x - bx, q.z - bz) < 6) a.hitP(35);
          });
        }
      }
      if (dRem < 30) { pl.runs++; pl.st = pl.runs >= 3 ? 'away' : 'loop'; pl.bombs = 1; pl.loopT = 0; pl.run = RUNS[(rnd() * RUNS.length) | 0]; }
    } else if (pl.st === 'loop') {   /* vuelve sobre el mar para otra pasada */
      pl.loopT += dt; steer(pl, 820, 90, pl.g.position.z * 0.3, dt, 0.5); if (pl.loopT > 14) pl.st = 'in';
    } else if (pl.st === 'away') {
      steer(pl, 1600, 140, p.z, dt, 0.4); if (p.x > 1400) pl.dead = true;
    }
  }
  function removePlane(pl) { scene.remove(pl.g); try { var k = HIT9.indexOf(pl.hit); if (k >= 0) HIT9.splice(k, 1); } catch (e) { } }

  /* ------------------------------------------------ vida del asedio */
  var FIRES = [[-96, 2, -238], [118, 3, -232], [262, 2, -226], [36, 2, -200], [-210, 2, -236], [300, 6, -150]];
  function flameMat() { return MAT.fl || (MAT.fl = new T3.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.85, blending: T3.AdditiveBlending, depthWrite: false })); }
  function fire(x, y, z, s) {
    var a = A(), gy = a.groundY(x, z), g = new T3.Group(); g.position.set(x, Math.max(gy, y > 3 ? y : gy), z); scene.add(g); AS.misc.push(g);
    var f = []; for (var i = 0; i < 4; i++) { var m = new T3.Mesh(new T3.ConeGeometry(0.5 * s, 1.8 * s, 6), flameMat()); m.position.set((rnd() - 0.5) * 1.6 * s, 0.9 * s, (rnd() - 0.5) * 1.6 * s); g.add(m); f.push(m); }
    box(g, 2.4 * s, 0.3, 1.6 * s, 0x2a2420, 0, 0.15, 0, rnd() * 3);   /* escombros carbonizados */
    try { if (SM.W && SM.W.humo) SM.W.humo(x, g.position.y + 1.5, z, 1.4); } catch (e) { }
    AS.fx.push({ g: g, f: f, ph: rnd() * 9 });
  }
  function fireTick(dt) {
    for (var i = 0; i < AS.fx.length; i++) { var o = AS.fx[i]; o.ph += dt * 9; for (var j = 0; j < o.f.length; j++) { var m = o.f[j], k = 0.75 + 0.35 * Math.sin(o.ph + j * 1.7) + 0.15 * Math.sin(o.ph * 2.3 + j); m.scale.set(1, k, 1); m.rotation.y += dt * 2; } }
  }
  function aidPost(x, z) {
    var a = A(), FK = window.FORTKIT; if (FK && FK.Builder) { try { var B = new FK.Builder({ seed: 23 }); FK.dibujar('bandera', B, { x: x + 3, y: a.groundY(x + 3, z - 2), z: z - 2, h: 6, tipo: 'cruz', w: 2.2 }); var r = B.flush(null); scene.add(r.group); AS.misc.push(r.group); AS.flags = r.flags; } catch (e) { } }
    var gy = a.groundY(x, z);
    box(scene, 6, 0.06, 4, 0x6a6650, x, gy + 0.03, z); AS.misc.push(scene.children[scene.children.length - 1]);   /* lona del puesto */
    for (var i = 0; i < 3; i++) {
      var w = a.addUnit('arg', 'infanteria', x - 2 + i * 2, z + (i % 2 ? 0.5 : -0.5), { yaw: PI / 2, noFire: true, flag: 'herido', name: 'Herido' });
      w.frozen = true; w.noRef = true; w.noCount = true; w.hp = 30; (function (u, k) { u.poseFn = function (uu, dt) { var g = uu.g, ud = g.userData; g.rotation.x = -PI / 2 + 0.05; g.position.y = gy + 0.25; if (ud && ud.aR) { ud.aR.rotation.x = k ? -0.3 : 0.4 + Math.sin(AS.t * 0.7 + k) * 0.1; ud.aL.rotation.x = 0.2; } }; })(w, i);
      var ud = w.g.userData; if (ud && ud.mR) ud.mR.children.forEach(function (c) { c.visible = false; });
    }
    var md = a.addUnit('arg', 'infanteria', x - 1, z + 1.4, { yaw: PI, noFire: true, flag: 'sanitario', name: 'Sanitario' });
    md.frozen = true; md.noRef = true; md.noCount = true; var mud = md.g.userData; if (mud && mud.mR) mud.mR.children.forEach(function (c) { c.visible = false; });
    md.poseFn = function (u, dt) {
      var ud = u.g.userData; if (!ud || !ud.l1) return; var t = AS.t, slot = ((t / 9) | 0) % 3, tx = x - 2 + slot * 2; u.g.position.x += (tx - u.g.position.x) * Math.min(1, dt * 1.5); u.g.position.y = gy;
      ud.l1.rotation.x = -1.2; ud.l2.rotation.x = 0.1; if (ud.k1) ud.k1.rotation.x = 1.9; if (ud.k2) ud.k2.rotation.x = 1.4; if (ud.b || ud.ch) (ud.b || ud.ch).rotation.x = 0.5;
      ud.aR.rotation.x = -0.9 + Math.sin(t * 4) * 0.25; ud.aL.rotation.x = -0.7 + Math.cos(t * 3) * 0.2;
    };
  }
  /* correos y camilleros que cruzan el patio entre la torre, el portón y las escaleras del adarve */
  var ROUTE = [[340, -232], [250, -250], [60, -252], [-20, -236], [130, -238], [330, -248]];
  function runners() {
    var a = A(); for (var i = 0; i < 3; i++) {
      var k = (i * 2) % ROUTE.length, r = a.addUnit('arg', i === 0 ? 'oficial' : 'infanteria', ROUTE[k][0], ROUTE[k][1], { yaw: 0, noFire: true, flag: 'correo', name: i === 0 ? 'Ayudante' : 'Correo' });
      r.noRef = true; r.noCount = true; r.rk = k; r.goal = ROUTE[(k + 1) % ROUTE.length].concat([3]); r.st = 'adv'; r.sp = 5.2; AS.amb.push(r);
    }
  }
  function runnerTick() {
    for (var i = 0; i < AS.amb.length; i++) { var r = AS.amb[i]; if (r.dead) continue; if (!r.goal) { r.rk = (r.rk + 1) % ROUTE.length; r.goal = ROUTE[(r.rk + 1) % ROUTE.length].concat([3]); r.st = 'adv'; r.hold = null; r.arrived = false; } }
  }
  /* voces de mando: el oficial más cercano al jugador grita órdenes durante las oleadas */
  var VOCES = ['¡Fuego a discreción sobre la alambrada!', '¡Cabo, munición al tramo tres!', '¡Cabezas abajo, que viene la flota!', '¡Ametralladoras, barran la playa!',
    '¡Antiaérea, los aviones por el este!', '¡Camilleros al adarve!', '¡Nadie retrocede! ¡El Testigo nos mira!', '¡Apunten a los zapadores, que no lleguen al portón!', '¡Recarguen y aguanten!'];
  function vozTick(dt) {
    AS.vozT = (AS.vozT || 12) - dt; if (AS.vozT > 0) return; AS.vozT = 16 + rnd() * 14;
    var a = A(), p = pp(), U = a.U, best = null, bd = 32;
    for (var i = 0; i < U.length; i++) { var u = U[i]; if (u.dead || u.fac !== 'arg' || (u.rol !== 'oficial' && u.rol !== 'cabo')) continue; var q = u.g.position, d = hyp(q.x - p.x, q.z - p.z) + Math.abs(q.y - p.y); if (d < bd) { bd = d; best = u; } }
    if (!best) return; a.sub((best.rol === 'oficial' ? 'Oficial: ' : 'Cabo: ') + VOCES[(rnd() * VOCES.length) | 0], 2.6); best.aim = 1.2;
  }
  /* artillería propia sobre la estepa y granadas de la flota que caen en el patio */
  function artTick(dt) {
    var a = A(); AS.artT = (AS.artT || 5) - dt;
    if (AS.artT <= 0) {
      AS.artT = 7 + rnd() * 6; var x = -260 + rnd() * 520, z = -360 - rnd() * 200, gy = a.groundY(x, z);   /* fuego de hostigamiento: la batería no barre sola la estepa */
      if (rnd() < 0.5) sfx('Flak88Fire1', 0.3, 0.62, 150, -236, { reach: 40, max: 700 });   /* disparo lejano de la batería de Santa Bárbara */
      try { burst(x, gy + 1, z, 0xff9a30, 14, 0.9, 9); burst(x, gy + 1, z, 0x5a5650, 12, 1.5, 5); boom(x, z, 0.7); } catch (e) { }
      a.aoe(x, z, 7, 75, 'zh', 'arg');
    }
    AS.shT = (AS.shT || 30) - dt;
    if (AS.shT <= 0) {
      AS.shT = 22 + rnd() * 18; var p = pp(), sx = clamp(p.x + (rnd() - 0.5) * 120, -280, 340), sz = -250 + rnd() * 60;
      if (hyp(sx - p.x, sz - p.z) < 14) sx += 22;
      try { if (typeof tn18 === 'function' && near(sx, 0, sz, 160)) { tn18('sine', 1900, 520, 1.05, 0.05); } else snd(900, 0.9, 'sine', 0.02); } catch (e) { }
      a.later(1100, function () {
        var gy = a.groundY(sx, sz); try { burst(sx, gy + 1, sz, 0xff8a20, 22, 1.1, 11); burst(sx, gy + 1, sz, 0x4a4844, 16, 1.6, 6); boom(sx, sz, 1); if (near(sx, 0, sz, 50)) shake = Math.max(shake, 0.7); } catch (e) { }
        a.aoe(sx, sz, 6, 90, 'arg', 'zh'); AS.mgs.forEach(function (N) { if (N.S && hyp(N.x - sx, N.z - sz) < 35) MG08D.susto(N.S, 0.55); }); var q = pp(); if (hyp(q.x - sx, q.z - sz) < 6 && q.y < 3) a.hitP(25);
      });
    }
  }

  /* ------------------------------------------------ tropa de los adarves */
  var ROLES = ['fusilero', 'fusilero', 'cabo', 'fusilero', 'explorador', 'fusilero', 'oficial'];
  function freeSpot(x, z) {
    for (var i = 0; i < AS.mgs.length; i++) if (hyp(AS.mgs[i].x - x, AS.mgs[i].z - z) < 4.5) return false;
    for (i = 0; i < AS.aa.length; i++) if (hyp(AS.aa[i].x - x, AS.aa[i].z - z) < 4) return false;
    return true;
  }
  /* poses de los soldados del nivel 18 (npcAnim11: 'crouch', 'aim', 'point') aplicadas a la tropa del adarve:
     se cubre agachado detrás del parapeto 0,8–1,6 s, sube a la banqueta y se asoma a tirar 2–3,5 s (ciclo de MURALLA_IA);
     el teniente alterna señalar al enemigo y arengar con tirar con la pistola */
  var TEN = ['Ibarra', 'Quiroga', 'Saavedra', 'Ocampo', 'Arenales', 'Pringles', 'Necochea', 'Lamadrid', 'Olavarría'];
  function bl(o, ax, v, k) { if (o) o.rotation[ax] += (v - o.rotation[ax]) * k; }
  function wallPose(u, dt) {
    var g = u.g, ud = g.userData, W = u.wl, p = g.position; if (!ud || !ud.l1) return;
    g.rotation.y += wrap(u.yawT - g.rotation.y) * Math.min(1, dt * 6);
    W.t -= dt; W.k += dt;
    if (W.t <= 0) {
      if (W.ph === 'duck') { W.ph = u.rol === 'oficial' && rnd() < 0.45 ? 'point' : 'peek'; W.t = W.ph === 'point' ? 2.4 + rnd() : 2 + rnd() * 1.5; if (W.ph === 'point' && near(p.x, 0, p.z, 30)) try { A().sub(u.name + ': «' + VOCES[(rnd() * VOCES.length) | 0] + '»', 2.2); } catch (e) { } }
      else { W.ph = 'duck'; W.t = 0.8 + rnd() * 0.8 + (W.hadT ? 0 : 2 + rnd() * 3); }
    }
    var up = W.ph !== 'duck'; if (up && u.tgt) W.hadT = 1; else if (!up) W.hadT = 0;
    u.noFire = W.ph !== 'peek';                     /* sólo tira asomado */
    var k = Math.min(1, dt * 7), ty = W.y0 + (up ? W.dy : 0), off = up ? 0 : W.off;
    p.y += (ty - p.y) * k; u.fixY = p.y;
    p.x += (W.bx + W.ix * off - p.x) * k; p.z += (W.bz + W.iz * off - p.z) * k;
    var L1 = 0, L2 = 0, K1 = 0, K2 = 0, AR = -0.15, AL = -0.15, ER = -0.2, EL = -0.2, ARY = 0, ALY = 0, BY = 0.8, BX = 0, HX = 0, HY = 0;
    if (W.ph === 'duck') { L1 = -1.2; L2 = -0.35; K1 = 1.5; K2 = 1.7; BY = 0.45; AR = -0.7; AL = -0.85; ER = -1.0; EL = -1.1; HX = 0.3; }      /* 'crouch' */
    else if (W.ph === 'point') { AR = -1.5; ARY = -0.2; ER = -0.05; AL = 0.25; EL = -0.6; HY = Math.sin(W.k * 2.2) * 0.25; }               /* 'point' del teniente */
    else if (u.tgt || u.aim > 0) { AR = -1.42; ER = -0.15; AL = -1.35; ALY = -0.55; EL = -0.2; HY = -0.08; if (u.flash > 0) { BX = -0.06; u.flash -= dt; } }   /* 'aim' */
    else { AR = -0.3; AL = -0.6; ER = -0.9; EL = -1.0; HY = Math.sin(W.k * 0.5) * 0.5; }                                                  /* vigía: escudriña la estepa */
    bl(ud.l1, 'x', L1, k); bl(ud.l2, 'x', L2, k); bl(ud.k1, 'x', K1, k); bl(ud.k2, 'x', K2, k); bl(ud.aR, 'x', AR, k); bl(ud.aL, 'x', AL, k); bl(ud.aR, 'y', ARY, k); bl(ud.aL, 'y', ALY, k);
    bl(ud.eR, 'x', ER, k); bl(ud.eL, 'x', EL, k); if (ud.b) { ud.b.position.y += (BY - ud.b.position.y) * k; bl(ud.b, 'x', BX, k); } bl(ud.hd, 'x', HX, k); bl(ud.hd, 'y', HY, k);
  }
  function wallMan(rol, x, z, yaw, ix, iz, o) {
    o = o || {}; var y0 = o.y0 === undefined ? WY : o.y0, dy = o.dy === undefined ? 0.4 : o.dy;
    var a = A(), u = a.addUnit('arg', rol, x, z, { hold: [x, z], yaw: yaw, flag: o.flag || 'def', y: y0 + dy }); if (!u) return null;
    u.wl = { ph: 'duck', t: rnd() * 2, k: rnd() * 9, bx: x, bz: z, ix: ix, iz: iz, y0: y0, dy: dy, off: o.off === undefined ? 0.75 : o.off }; u.poseFn = wallPose; u.noRef = true;
    if (rol === 'oficial') u.name = 'Teniente ' + TEN[(rnd() * TEN.length) | 0]; else if (rol === 'cabo') u.name = 'Cabo ' + TEN[(rnd() * TEN.length) | 0];
    return u;
  }
  function wallTroops() {
    var sp = [40, 28, 22][det()], n = 0, x, z, i = 0;
    /* banqueta norte: z -262 (pie del parapeto); se cubre hacia el patio (+z). Costera: x 382, se cubre hacia -x */
    for (x = -320; x <= 345; x += sp) { var xx = x + (rnd() - 0.5) * 4; if (Math.abs(xx) < 12 || !freeSpot(xx, -262)) continue; if (wallMan(ROLES[i++ % ROLES.length], xx, -262.0, PI, 0, 1)) n++; }
    for (z = -240; z <= 235; z += sp) { var zz = z + (rnd() - 0.5) * 4; if (Math.abs(zz + 80) < 11 || !freeSpot(382, zz)) continue; if (wallMan(ROLES[i++ % ROLES.length], 382.0, zz, PI / 2, -1, 0)) n++; }
    return n;
  }
  /* defensas de la estepa: trinchera principal (z -330) y posiciones avanzadas (casamatas con trinchera y nido de sacos).
     Los fusileros tiran desde el escalón de la trinchera; en las casamatas pares hay una MG 08 con su dotación */
  function steppeTroops() {
    var a = A(), d = det(), n = 0, i, x; var R2 = ['fusilero', 'fusilero', 'cabo', 'fusilero', 'explorador', 'fusilero', 'fusilero', 'oficial'];
    var st = d === 0 ? 50 : 26;
    for (x = -100; x <= 100; x += st) { var gx = x + (rnd() - 0.5) * 3; if (wallMan(R2[n % R2.length], gx, -329.6, PI, 0, 0, { y0: a.groundY(gx, -329.6) + 0.34, dy: 0, off: 0, flag: 'est' })) n++; }
    var pa = a.PT('posiciones_avanzadas') || [-120, -420], outs = [[pa[0], pa[1]], [60, -440], [-210, -405], [190, -425], [-30, -480], [330, -400]];
    for (i = 0; i < outs.length; i++) {
      var p = outs[i], per = d === 0 ? 1 : 3;
      for (var k = 0; k < per; k++) { var tx = p[0] - 16 + k * 11 + (rnd() - 0.5) * 2, tz = p[1] + 10.45; if (wallMan(R2[(n + k) % R2.length], tx, tz, PI, 0, 0, { y0: a.groundY(tx, tz) + 0.34, dy: 0, off: 0, flag: 'est' })) n++; }
      if (i % 2 === 0 && (d > 0 || i === 0)) { var gy = a.groundY(p[0] + 12, p[1] + 4); var N = nest(p[0] + 12, p[1] + 3.2, PI, gy, 1.3); if (N) { N.op.flag = N.ld.flag = 'est'; N.field = true; } }
    }
    return n;
  }

  /* ---------------------------------------------------------------- ciclo */
  AS.start = function () {
    AS.clear(); AS.on = true; AS.t = 0; AS.firstDown = 0; AS.planeMsg = 0; AS.planeT = 95; AS.vozT = 14; AS.artT = 6; AS.shT = 40;
    var d = det(), i;
    towerMG();
    var tm = A().PT('torre_miguel');
    nest(tm[0] - 3.6, tm[1] - 4.2, PI, 12.6, 1.2);   /* azotea de San Miguel: frente norte */
    var NX = d === 0 ? [-215, 40, 210] : [-330, -215, -120, 40, 120, 210, 290];
    for (i = 0; i < NX.length; i++) nest(NX[i], NZ, PI, WY, 1.15);
    var CZ = d === 0 ? [-110, 90] : [-210, -110, -10, 90, 190];
    for (i = 0; i < CZ.length; i++) nest(CXP, CZ[i], PI / 2, WY, 1.15);
    aaGun(-160, -259.8, PI); aaGun(175, -259.8, PI); aaGun(379.8, -160, PI / 2); if (d > 0) { aaGun(379.8, 40, PI / 2); aaGun(379.8, 150, PI / 2); }
    var nf = d === 0 ? 3 : FIRES.length; for (i = 0; i < nf; i++) fire(FIRES[i][0], FIRES[i][1], FIRES[i][2], 0.8 + rnd() * 0.6);
    aidPost(336, -224); runners();
    AS.troops = wallTroops(); try { AS.estepa = steppeTroops(); } catch (e) { console.warn('[AS] estepa', e); }
  };
  /* oleadas: el asedio aéreo crece con la batalla (lo llama la misión) */
  AS.wave = function (i) { AS.waveI = i; if (i >= 1) AS.planeT = Math.min(AS.planeT, 20); };
  AS.tick = function (dt) {
    if (!AS.on) return; AS.t += dt; var i;
    for (i = 0; i < AS.mgs.length; i++) try { mgTick(AS.mgs[i], dt); } catch (e) { if (!AS.e1) { AS.e1 = 1; console.warn('[AS] mg', e); } }
    for (i = 0; i < AS.aa.length; i++) try { aaTick(AS.aa[i], dt); } catch (e) { if (!AS.e2) { AS.e2 = 1; console.warn('[AS] aa', e); } }
    for (i = AS.planes.length - 1; i >= 0; i--) { var pl = AS.planes[i]; try { planeTick(pl, dt); } catch (e) { pl.dead = true; if (!AS.e3) { AS.e3 = 1; console.warn('[AS] avión', e); } } if (pl.dead) { removePlane(pl); AS.planes.splice(i, 1); } }
    /* hidroaviones: de a pares desde la segunda oleada; nunca más de 3 en el aire */
    if ((AS.waveI || 0) >= 1) { AS.planeT -= dt; if (AS.planeT <= 0) { AS.planeT = 70 + rnd() * 30; var n = AS.planes.length < 2 ? 2 : 1; for (i = 0; i < n && AS.planes.length < 3; i++) spawnPlane(-200 + rnd() * 400); } }
    fireTick(dt); runnerTick(); vozTick(dt); artTick(dt);
    if (AS.flags && window.FORTKIT && FORTKIT.flamear) try { FORTKIT.flamear(AS.flags, AS.t, 1); } catch (e) { }
  };
  AS.clear = function () {
    AS.on = false;
    try { if (typeof curMG !== 'undefined' && curMG && (curMG.smTower || AS.mgs.some(function (n) { return n.o === curMG; }))) { P.mg = false; curMG = null; } } catch (e) { }
    var all = AS.mgs.map(function (n) { return n.o; }); if (AS.tower) all.push(AS.tower);
    try { all.forEach(function (o) { var k = MGS.indexOf(o); if (k >= 0) MGS.splice(k, 1); }); } catch (e) { }
    AS.misc.forEach(function (g) { if (g.parent) g.parent.remove(g); });
    AS.planes.forEach(removePlane);
    AS.mgs = []; AS.aa = []; AS.planes = []; AS.fx = []; AS.misc = []; AS.amb = []; AS.tower = null; AS.flags = null;
  };
  AS.usingTower = function () { return !!(AS.tower && typeof curMG !== 'undefined' && curMG === AS.tower && P.mg); };

  /* =====================================================================
     CABALLADA · caballos ensillados junto al punto de partida (mkHorse9 del motor) para recorrer el mapa.
     USAR al lado de un caballo: montar · USAR montado: desmontar. Al galope ~2,4× la marcha; no suben escaleras.
     Dura toda la misión (no depende de la fase I) y se rearma si se reinicia el nivel.
     ===================================================================== */
  var CAB = SM.CAB = { built: false, list: [], riding: null, g: null, last: null, kmul: 2.4 };
  var HP = [[345.5, -241.6], [349.2, -241.6], [352.9, -241.6], [356.6, -241.6]];
  CAB.build = function () {
    var mk = fn('mkHorse9'); if (!mk || CAB.built) return; CAB.built = true; CAB.list = [];
    var g = CAB.g = new T3.Group(); g.name = 'sm_caballada'; scene.add(g);
    /* palenque: postes y travesaño, bebedero */
    box(g, 13.4, 0.12, 0.12, 0x4a3420, 351, 1.15, -243.4); for (var k = 0; k < 5; k++) box(g, 0.14, 1.25, 0.14, 0x3a2a18, 344.6 + k * 3.2, 0.62, -243.4);
    box(g, 3.2, 0.55, 0.7, 0x5a4026, 351, 0.28, -245.0); box(g, 3.0, 0.05, 0.55, 0x6a8a9a, 351, 0.54, -245.0);
    var COATS = [0x5a3a22, 0x3a2618, 0x6a5a4a, 0x2a2220];
    HP.forEach(function (p, i) {
      var H = mk(COATS[i % 4], 0x3a4450); H.g.position.set(p[0], 0, p[1]); H.g.rotation.y = PI; g.add(H.g);
      CAB.list.push({ H: H, t: rnd() * 9, v: 0, int: null, i: i });
    });
  };
  CAB.reset = function () { if (CAB.riding) CAB.dismount(true); if (CAB.g && CAB.g.parent) CAB.g.parent.remove(CAB.g); CAB.g = null; CAB.built = false; CAB.list = []; };
  CAB.mount = function (h) {
    if (CAB.riding || !h) return; try { if (P.mg) return; } catch (e) { }
    var p = pp(), q = h.H.g.position; p.x = q.x; p.z = q.z; CAB.riding = h; CAB.last = { x: p.x, z: p.z };
    try { A().sub('A caballo: movete como siempre; al galope recorrés el fuerte. USAR para desmontar.', 3.2); } catch (e) { }
    try { if (typeof tn18 === 'function') { tn18('sawtooth', 420, 260, 0.35, 0.04); tn18('sawtooth', 380, 220, 0.3, 0.03, 0.18); } } catch (e) { }
  };
  CAB.dismount = function (quiet) {
    var h = CAB.riding; if (!h) return; CAB.riding = null; var p = pp(), yw = 0; try { yw = yaw; } catch (e) { }
    /* bajarse a la izquierda del caballo */
    p.x += Math.cos(yw) * -1.1; p.z += -Math.sin(yw) * -1.1; try { resolve(p, 0.42, p.y); } catch (e) { }
    h.v = 0; if (!quiet) try { A().sub('Desmontaste. El caballo queda acá.', 1.6); } catch (e) { }
  };
  CAB.tick = function (dt) {
    var a = A(); if (!a) return; if (!CAB.built) CAB.build(); if (!CAB.built) return;
    var S_ = SM.M && SM.M._S ? SM.M._S() : null, i;
    for (i = 0; i < CAB.list.length; i++) {
      var h = CAB.list[i], H = h.H, q = H.g.position;
      if (S_ && S_.ints && (!h.int || S_.ints.indexOf(h.int) < 0)) (function (hh) { hh.int = a.addInt({ x: q.x, z: q.z, r: 2.6, label: 'Montar a caballo', mark: false, once: false, ok: function () { return !CAB.riding; }, fn: function () { CAB.mount(hh); } }); })(h);
      if (h.int) { h.int.x = q.x; h.int.z = q.z; }
      if (h !== CAB.riding) { h.t += dt; h.v *= 0.9; H.legs.forEach(function (l) { l[0].rotation.x *= 0.85; l[1].rotation.x *= 0.85; }); if (H.neck) H.neck.rotation.x = -0.55 + Math.sin(h.t * 0.7 + h.i) * 0.08 + (Math.sin(h.t * 0.13 + h.i * 2) > 0.6 ? 0.5 : 0); H.g.position.y = 0; }
    }
    var r = CAB.riding; if (!r) return;
    var p = pp(), gy = 0; try { gy = a.groundY(p.x, p.z) || 0; } catch (e) { }
    if (p.y > gy + 1.2 || (typeof P !== 'undefined' && P.mg)) { CAB.dismount(); return; }   /* escaleras, adarves o MG: a pie */
    /* la marcha del motor ya movió al jugador: el caballo la multiplica */
    var dx = p.x - CAB.last.x, dz = p.z - CAB.last.z, d = Math.hypot(dx, dz);
    if (d > 0.0001 && d < 2) { p.x += dx * (CAB.kmul - 1); p.z += dz * (CAB.kmul - 1); try { resolve(p, 0.7, p.y); } catch (e) { } }
    var sp = Math.hypot(p.x - CAB.last.x, p.z - CAB.last.z) / Math.max(dt, 1e-3); CAB.last.x = p.x; CAB.last.z = p.z;
    r.v += (sp - r.v) * Math.min(1, dt * 5);
    var yw = 0; try { yw = yaw; } catch (e) { }
    var H2 = r.H; H2.g.position.set(p.x - Math.sin(yw) * 0.15, gy, p.z - Math.cos(yw) * 0.15); H2.g.rotation.y = yw + PI;
    r.t += dt * (1.2 + r.v * 0.55); var ph = r.t * 2.4, gal = Math.min(1, r.v / 12), trot = r.v > 0.6 ? 1 : 0;
    H2.legs.forEach(function (l, k) { var o = [0, 0.5, 1.6, 2.1][k]; l[0].rotation.x = trot * Math.sin(ph + o) * (0.35 + gal * 0.4); l[1].rotation.x = trot * Math.max(0, Math.sin(ph + o + 1.2)) * (0.6 + gal * 0.4); });
    if (H2.body) H2.body.position.y = 1.5 + trot * Math.abs(Math.sin(ph)) * 0.08 * (0.5 + gal);
    if (H2.neck) H2.neck.rotation.x = -0.55 - gal * 0.25 + Math.sin(ph * 2) * 0.05 * trot;
    /* cascos: golpe sordo al galope */
    r.hoof = (r.hoof || 0) - dt; if (trot && r.hoof <= 0) { r.hoof = 0.9 / (1.2 + r.v * 0.55); try { if (typeof nz18 === 'function') nz18(0.01, 0.06, 'lowpass', 300, 120, 0.05 + gal * 0.05); } catch (e) { } }
  };
  CAB.useE = function () { if (CAB.riding) { CAB.dismount(); return true; } return false; };
})();
