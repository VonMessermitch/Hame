/* =============================================================================
   Aethrion · Operation Black Sky — bs_zep.js · INSERCIÓN DESDE EL ZEPELÍN
   · Reutiliza el modelo del zepelín de la misión XXI (V.zep, vía VARESK21.zep()) y le cuelga una plataforma de salto
     (compuerta bajo la góndola, barandas, soldados esperando con uniformes al azar).
   · Ruta recta sobre el mapa con dirección al azar por partida, dibujada en un mapa de papel con distancia restante.
   · Salto manual (botón SALTAR / Espacio / E) o expulsión automática al final de la ruta; los bots saltan repartidos a
     lo largo de la ruta hacia destinos (POIs) elegidos al azar ponderado.
   · Caída libre con control (joystick / WASD), altímetro y velocidad de descenso; paracaídas manual o automático a baja
     altura (CORE_VGAI.stepParatrooperPhysics + canopy30 de v30); aterrizaje fuera de colisiones con
     CORE_VGAI.findSafeLandingSpot y recuperación del control con animación de cámara.
   · Sonido: motores y viento con tn18/nz18 (sintetizados), samp34 para el golpe de aterrizaje.
   Estados del jugador (Z.ps): board -> fall -> chute -> land -> ground.
   ============================================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.BSZEP) return;
  var A = window.BSAUTH, U = window.BSU, hyp = Math.hypot;
  var ALT = 380, SPEED = 36, AUTO_OPEN = 100, PRE = 340, WIND = { x: 1.2, z: -0.5 };
  var Z = window.BSZEP = {
    on: false, ps: 'idle', route: null, s: 0, deck: null, slots: [], t: 0, jumped: 0, hud: null, schedule: [],
    st: null, landT: 0, jumpT: 0, stats: { botJumps: 0, botLand: 0, tele: 0, openAuto: 0, openManual: 0, ejected: 0, water: 0 }
  };
  var T = null;

  function dir() { var r = Z.route; return [r.dx, r.dz]; }
  function routePos(s) { var r = Z.route; return [r.ax + r.dx * s, r.az + r.dz * s]; }

  /* ---------------------------------------------------------------- ruta */
  Z.plan = function (rnd, center) {
    var G = U.geo(), C = center || G.C, tries = 0, r = null, LIM = G.lim, MINL = G.minLen || 560;
    while (tries++ < 40) {
      var a = rnd() * 6.283, dx = Math.cos(a), dz = Math.sin(a), nx = -dz, nz = dx, off = (rnd() - 0.5) * 260;
      var qx = C[0] + nx * off, qz = C[1] + nz * off, t0 = -1e9, t1 = 1e9;
      var lim = [[LIM[0][0], LIM[0][1], qx, dx], [LIM[1][0], LIM[1][1], qz, dz]];
      for (var i = 0; i < 2; i++) {
        var lo = lim[i][0], hi = lim[i][1], q = lim[i][2], d = lim[i][3];
        if (Math.abs(d) < 1e-6) { if (q < lo || q > hi) { t0 = 1e9; } continue; }
        var ta = (lo - q) / d, tb = (hi - q) / d; if (ta > tb) { var tt = ta; ta = tb; tb = tt; }
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
      }
      if (t1 - t0 >= MINL) { r = { dx: dx, dz: dz, ang: a, ax: qx + dx * (t0 - PRE), az: qz + dz * (t0 - PRE), sB: PRE, sE: PRE + (t1 - t0), len: t1 - t0 }; break; }
    }
    if (!r) { var wL = LIM[0][1] - LIM[0][0]; r = { dx: 1, dz: 0, ang: 0, ax: LIM[0][0] - PRE, az: C[1], sB: PRE, sE: PRE + wL, len: wL }; }
    r.heading = Math.atan2(r.dx, r.dz);
    return r;
  };

  /* destinos: POIs ponderados */
  var ZW = { pescadores: 6, estacion: 6, fortaleza: 5, plaza: 5, almacenes: 4, carretera: 2 };
  Z.pickDest = function (rnd) {
    var br = U.map().br, r = Z.route, cand = [], tot = 0, i;
    for (i = 0; i < br.pois.length; i++) {
      var p = br.pois[i], rx = p.x - r.ax, rz = p.z - r.az, u = rx * r.dx + rz * r.dz, perp = Math.abs(-rx * r.dz + rz * r.dx);
      if (perp > 300 || u < r.sB - 120 || u > r.sE + 120) continue;
      var w = ((window.BSMAP18 && BSMAP18.on ? p.w : ZW[p.id]) || (p.tags && p.tags.indexOf('building') >= 0 ? 1.4 : 1)) / (1 + perp / 140);
      cand.push([p, u, perp, w]); tot += w;
    }
    if (!cand.length) { var qx = r.ax + r.dx * (r.sB + r.len * rnd()), qz = r.az + r.dz * (r.sB + r.len * rnd()); return { x: U.X + qx + (rnd() - 0.5) * 80, z: qz + (rnd() - 0.5) * 80, name: 'campo abierto', u: r.sB + r.len * rnd() }; }
    var k = rnd() * tot, c = cand[0];
    for (i = 0; i < cand.length; i++) { k -= cand[i][3]; if (k <= 0) { c = cand[i]; break; } }
    var P0 = c[0], a = rnd() * 6.283, rr = rnd() * Math.min(P0.r * 0.6, 40);
    return { x: U.X + P0.x + Math.cos(a) * rr, z: P0.z + Math.sin(a) * rr, name: P0.name, u: c[1] };
  };

  /* ---------------------------------------------------------------- modelo: el zepelín de la misión XI (Cielo de Acero)
     Se oculta el casco del zep21 y se monta el de mkZep12 (casco segmentado, anillos, quilla, aletas, emblema, góndolas
     de motor con hélices y luces) más una góndola de mando con su estilo; la plataforma de salto cuelga debajo como antes.
     Si mkZep12 no existe en la página queda el zep21. */
  function xiLook(zg) {
    if (zg.userData.xi !== undefined) return zg.userData.xi;
    zg.userData.xi = null;
    if (typeof mkZep12 !== 'function' || typeof X12 === 'undefined') return null;
    var r; try { r = mkZep12(); } catch (e) { return null; }
    var Zx = r.Z; if (Zx.parent) Zx.parent.remove(Zx);
    var OY = 8.6;                                                  /* centro del casco: la pasarela (y 5,9 del XI) queda sobre la góndola */
    var box = new THREE.Group(); box.name = 'zepXI'; box.position.set(-X12, OY - (r.HY || 22), 0); box.add(Zx); zg.add(box);
    for (var i = 0; i < zg.children.length; i++) { var c = zg.children[i]; if (c.name === 'zep21') c.visible = false; }
    /* góndola de mando estilo XI (la del zep21 iba en el mismo mesh que su casco) */
    var C = typeof ZC !== 'undefined' ? ZC : { gray: 0x5e6a72, iron: 0x4a5258, blue: 0x2e3e58, gar: 0x7a1a24, brass: 0xb08a30, dk: 0x1e2226 };
    var q = PB(), y0 = -8.7;
    pBox(q, 3.6, 2.4, 18, C.gray, 0, y0, 1.5); pBox(q, 3.8, 0.24, 18.4, C.iron, 0, y0 + 1.25, 1.5); pBox(q, 3.8, 0.2, 18.4, C.iron, 0, y0 - 1.25, 1.5);
    pBox(q, 3.0, 1.6, 2.4, C.gray, 0, y0 - 0.1, 11.6, -0.35, 0, 0);                          /* proa acristalada */
    for (var w = 0; w < 7; w++) for (var s = -1; s <= 1; s += 2) pBox(q, 0.06, 0.6, 1.1, 0xffe0a0, s * 1.81, y0 + 0.25, -5.5 + w * 2.3);
    pBox(q, 0.1, 0.5, 3.6, C.gar, 1.82, y0 - 0.6, -1); pBox(q, 0.1, 0.5, 3.6, C.gar, -1.82, y0 - 0.6, -1);
    var gm = pbMesh(q, box.parent === zg ? zg : zg, typeof VCV !== 'undefined' ? VCV : undefined); if (gm) gm.name = 'zepXIgond';
    zg.userData.xi = { box: box, ENG: r.ENG || [] };
    return zg.userData.xi;
  }
  function xiSpin(zg, dt) { var x = zg && zg.userData.xi; if (!x) return; for (var i = 0; i < x.ENG.length; i++) x.ENG[i].pr.rotation.z += dt * 30; }

  /* ---------------------------------------------------------------- plataforma de salto */
  function buildDeck(zg) {
    var g = new THREE.Group(), q = PB();
    var y = -10.2;
    /* plataforma: dos placas con una compuerta en el medio */
    pBox(q, 4.4, 0.16, 3.2, 0x3a3e34, 0, y, 5.2);
    pBox(q, 4.4, 0.16, 5.6, 0x3a3e34, 0, y, -4.1);
    pBox(q, 1.3, 0.16, 1.6, 0x3a3e34, -1.55, y, 0);
    pBox(q, 1.3, 0.16, 1.6, 0x3a3e34, 1.55, y, 0);
    /* marco de la compuerta con franjas */
    for (var i = 0; i < 6; i++) { pBox(q, 0.3, 0.05, 0.12, i % 2 ? 0x1a1a18 : 0xd8a830, -0.9 + i * 0.36, y + 0.1, 0.9); pBox(q, 0.3, 0.05, 0.12, i % 2 ? 0x1a1a18 : 0xd8a830, -0.9 + i * 0.36, y + 0.1, -0.9); }
    /* barandas laterales y trasera */
    for (var s = -1; s <= 1; s += 2) {
      pBox(q, 0.06, 0.06, 9.6, 0x8a8a80, s * 2.15, y + 1.05, 0.2);
      for (var k = -4; k <= 5; k++) pBox(q, 0.05, 1.05, 0.05, 0x6a6a62, s * 2.15, y + 0.52, k * 0.95);
      pBox(q, 0.05, 0.05, 9.6, 0x6a6a62, s * 2.15, y + 0.5, 0.2);
    }
    pBox(q, 4.3, 0.06, 0.06, 0x8a8a80, 0, y + 1.05, -6.85);
    /* luces de compuerta */
    pBox(q, 0.18, 0.18, 0.18, 0xff3a22, -1.3, y + 0.2, 0); pBox(q, 0.18, 0.18, 0.18, 0xff3a22, 1.3, y + 0.2, 0);
    /* escalerilla a la góndola */
    pBox(q, 0.5, 0.8, 0.06, 0x2e3228, 0, y + 0.5, 6.8);
    var m = pbMesh(q, g, typeof VCM !== 'undefined' ? VCM : undefined);
    zg.add(g);
    /* faro de la compuerta: lámpara roja (barata) */
    var lamp = new THREE.PointLight(0xff4a30, 1.2, 14); lamp.position.set(0, y + 0.8, 0); g.add(lamp);
    g.userData.lamp = lamp;
    return g;
  }
  var SLOTS = (function () { var a = []; for (var s = -1; s <= 1; s += 2) for (var k = 0; k < 5; k++) a.push({ x: s * 1.55, z: -6 + k * 1.5 + (k > 1 ? 1.4 : 0) + (s > 0 ? 0.3 : 0), bot: null }); return a; })();
  var DECKY = -10.1;

  /* ---------------------------------------------------------------- cámaras/HUD */
  function mkHud() {
    var d = document.createElement('div'); d.id = 'bsz';
    d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:24;font-family:Georgia,serif;color:#f3e6c4';
    d.innerHTML = '<style>#bsz .bsb{position:absolute;left:50%;top:146px;transform:translateX(-50%);pointer-events:auto;min-width:170px;padding:14px 22px;font:bold 18px Georgia,serif;letter-spacing:3px;color:#1c1408;background:linear-gradient(#e8c060,#b8862a);border:2px solid #fff0b8;border-radius:8px;text-transform:uppercase;box-shadow:0 0 18px #000a;touch-action:none}#bsz .bsb.dis{opacity:.45;filter:grayscale(.6)}#bsz .bsa{position:absolute;left:50%;bottom:30%;transform:translateX(-50%);text-align:center;text-shadow:0 2px 6px #000;letter-spacing:2px}#bsz .bsa b{font-size:30px;color:#ffd98a;display:block}#bsz .bsa i{font-style:normal;font-size:15px;color:#d8c8a0}#bsz .bst{position:absolute;top:84px;left:50%;transform:translateX(-50%);text-align:center;font-size:17px;letter-spacing:2px;text-shadow:0 2px 6px #000;max-width:70%}#bsz canvas{position:absolute;left:10px;top:178px;border:2px solid #7a5a2a;border-radius:4px;background:#d8c9a0cc;box-shadow:0 0 10px #000a}</style><div class="bst" id="bszT"></div><div class="bsa" id="bszA" style="display:none"></div><button class="bsb" id="bszB" type="button">SALTAR</button><canvas id="bszM" width="250" height="125"></canvas>';
    document.body.appendChild(d);
    var b = d.querySelector('#bszB');
    var fire = function (e) { e.preventDefault(); e.stopPropagation(); Z.action(); };
    b.addEventListener('click', fire); b.addEventListener('touchstart', fire, { passive: false });
    return { root: d, t: d.querySelector('#bszT'), a: d.querySelector('#bszA'), b: b, m: d.querySelector('#bszM'), mt: 0, lastB: '', lastT: '' };
  }
  function drawMap(dt) {
    var h = Z.hud; if (!h || !Z.route) return;
    h.mt -= dt; if (h.mt > 0) return; h.mt = 0.12;
    var MAP = U.geo().map, BR = U.map().br;
    if (!h.fit) { h.fit = 1; var asp = (MAP.z1 - MAP.z0) / (MAP.x1 - MAP.x0); if (asp > 0.75) { h.m.height = Math.min(300, Math.round(h.m.width * asp)); if (h.m.height > 260) { h.m.width = Math.round(260 / asp); h.m.height = 260; } } }
    var c = h.m.getContext('2d'), W = h.m.width, H = h.m.height, sx = W / (MAP.x1 - MAP.x0), sz = H / (MAP.z1 - MAP.z0);
    var X = function (x) { return (x - MAP.x0) * sx; }, Y = function (z) { return (z - MAP.z0) * sz; };
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#c9b98e'; c.fillRect(0, 0, W, H);
    /* mar */
    try {
      var co = BR.bounds.coast, i;
      if (co && co.length) {
        c.fillStyle = '#6f8aa0'; c.beginPath(); c.moveTo(0, H);
        c.lineTo(X(co[0][0]), Y(co[0][1])); for (i = 1; i < co.length; i++) c.lineTo(X(co[i][0]), Y(co[i][1]));
        c.lineTo(W, Y(co[co.length - 1][1])); c.lineTo(W, H); c.closePath(); c.fill();
        c.strokeStyle = '#5a7a90'; c.lineWidth = 1; c.beginPath(); c.moveTo(X(co[0][0]), Y(co[0][1])); for (i = 1; i < co.length; i++) c.lineTo(X(co[i][0]), Y(co[i][1])); c.stroke();
      }
      var cn = BR.bounds.canal; if (cn && cn.x0 < 1e8) { c.fillStyle = '#6f8aa0'; c.fillRect(X(cn.x0), Y(cn.z0), X(cn.x1) - X(cn.x0), Y(cn.z1) - Y(cn.z0)); }
      var rv = BR.bounds.river; if (rv) { c.fillStyle = '#6f8aa0'; c.fillRect(X(rv.x0), Y(rv.z0), X(rv.x1) - X(rv.x0), Y(rv.z1) - Y(rv.z0)); }
    } catch (e) { }
    /* POIs */
    c.font = '9px Georgia'; c.textAlign = 'center';
    try {
      var zs = BR.zones; for (i = 0; i < zs.length; i++) { c.fillStyle = '#7a5a2a88'; c.beginPath(); c.arc(X(zs[i].cx), Y(zs[i].cz), zs[i].r * sx, 0, 6.283); c.fill(); c.fillStyle = '#2a1a08'; c.fillText(zs[i].name.replace(/^(Barrio|Plaza|Distrito|Estación|Fortaleza|Carretera) (de los |de la |de )?/, ''), X(zs[i].cx), Y(zs[i].cz) + 3); }
    } catch (e2) { }
    var r = Z.route;
    /* extras del modo (Auferstehung: alcantarillas, radios; extracción) */
    try { if (window.BSLOOT && BSLOOT.mapExtra) BSLOOT.mapExtra(c, X, Y); } catch (eX) { }
    /* la Fractura: círculo actual y siguiente */
    try { var F = window.BSFR && BSFR.on ? BSFR : null; if (F) { c.strokeStyle = '#8a30d0'; c.lineWidth = 2; c.beginPath(); c.arc(X(F.cur.cx), Y(F.cur.cz), F.cur.r * sx, 0, 6.283); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.arc(X(F.next.cx), Y(F.next.cz), F.next.r * sx, 0, 6.283); c.stroke(); c.setLineDash([]); } } catch (eF) { }
    /* ruta */
    var a0 = routePos(r.sB), a1 = routePos(r.sE), ex = routePos(Math.max(0, Z.s - 200)), zp = routePos(Z.s);
    c.strokeStyle = '#a02818'; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(X(a0[0]), Y(a0[1])); c.lineTo(X(a1[0]), Y(a1[1])); c.stroke(); c.setLineDash([]);
    var ah = Math.atan2((a1[1] - a0[1]) * sz, (a1[0] - a0[0]) * sx); c.fillStyle = '#a02818'; c.save(); c.translate(X(a1[0]), Y(a1[1])); c.rotate(ah); c.beginPath(); c.moveTo(7, 0); c.lineTo(-3, -5); c.lineTo(-3, 5); c.fill(); c.restore();
    /* bots en el aire / zepelín */
    c.fillStyle = '#403018';
    for (i = 0; i < BSBOT.list.length; i++) { var b = BSBOT.list[i]; if (b.alive && b.mode === 'fall' && b.fall) { c.fillRect(X(b.fall.x - U.X) - 1, Y(b.fall.z) - 1, 2, 2); } }
    if (Z.s < r.sE + 700) { c.fillStyle = '#e8b030'; c.strokeStyle = '#000'; c.lineWidth = 1; c.beginPath(); c.arc(X(zp[0]), Y(zp[1]), 4.5, 0, 6.283); c.fill(); c.stroke(); }
    /* jugador */
    var pp = P.g.position, px = X(pp.x - U.X), py = Y(pp.z);
    if (Z.ps === 'fall' || Z.ps === 'chute') { c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.beginPath(); c.arc(px, py, 4, 0, 6.283); c.fill(); c.stroke(); }
    /* destino marcado */
    if (Z.dest) { c.strokeStyle = '#1a6a2a'; c.lineWidth = 2; c.beginPath(); c.arc(X(Z.dest.x - U.X), Y(Z.dest.z), 5, 0, 6.283); c.stroke(); }
    c.strokeStyle = '#5a3a14'; c.lineWidth = 2; c.strokeRect(0, 0, W, H);
  }

  /* ---------------------------------------------------------------- audio sintetizado (tn18/nz18) */
  var AUD = { t: 0, tw: 0 };
  function audioTick(dt, dist, speed) {
    AUD.t -= dt; AUD.tw -= dt;
    var near = Math.max(0, 1 - dist / 140);
    if (AUD.t <= 0 && near > 0.03) { AUD.t = 0.34; U.tone('sawtooth', 54, 50, 0.42, 0.05 * near); U.tone('square', 108, 100, 0.36, 0.016 * near); }
    if (AUD.tw <= 0) { AUD.tw = 0.3; var w = Math.min(1, speed / 55); try { if (typeof nz18 === 'function') nz18(0.06, 0.34, 'bandpass', 500 + w * 900, 300 + w * 400, 0.05 + 0.13 * w); } catch (e) { } }
  }

  /* ---------------------------------------------------------------- inicio */
  Z.begin = function (rnd, bots, cfg) {
    T = THREE; U.init();
    var MP = U.map(); MP.zep && (MP.V.zep || MP.zep());
    var V = MP.V, zg = V.zep.g;
    if (!zg.parent) scene.add(zg);
    V.zepHold = true; zg.visible = true;
    Z.route = Z.plan(rnd); Z.s = 0; Z.t = 0; Z.on = true; Z.ps = 'board'; Z.jumped = 0; Z.bots = bots; Z.rnd = rnd; Z.dest = null;
    try { xiLook(zg); } catch (e) { }
    Z.deck = buildDeck(zg);
    for (var i = 0; i < SLOTS.length; i++) SLOTS[i].bot = null;
    /* programar saltos */
    var r = Z.route, sched = [], n = bots.length;
    for (i = 0; i < n; i++) {
      var d = Z.pickDest(rnd), lead = 65 + rnd() * 25, sj = d.u - lead + (rnd() - 0.5) * 60;
      sj = Math.max(r.sB - 40, Math.min(r.sE - 40, sj));
      bots[i].dest = d; bots[i].jumpS = sj; sched.push(bots[i]);
    }
    sched.sort(function (a, b) { return a.jumpS - b.jumpS; });
    for (i = 1; i < sched.length; i++) if (sched[i].jumpS < sched[i - 1].jumpS + 5) sched[i].jumpS = sched[i - 1].jumpS + 5 + rnd() * 3;
    /* si el empuje lleva a algunos más allá del final de la ruta, comprimir */
    var over = sched.length ? sched[sched.length - 1].jumpS - (r.sE - 20) : 0;
    if (over > 0) for (i = 0; i < sched.length; i++) sched[i].jumpS -= over * (i + 1) / sched.length;
    Z.schedule = sched; Z.next = 0;
    /* los primeros en saltar esperan en cubierta */
    for (i = 0; i < SLOTS.length && i < sched.length; i++) seat(sched[i], SLOTS[i]);
    Z.ni = Math.min(SLOTS.length, sched.length);
    /* jugador */
    Z.hud = mkHud(); Z.hud.root.style.display = 'block';
    var pp = P.g.position; Z.st = null; Z.jumpAt = 0;
    posZep(0, 0);
    placePlayerDeck();
    yaw = r.heading + Math.PI; pitch = 0.42;
    P.g.visible = false;
    try { fpv = true; } catch (e) { }
    Z.objText = 'TRANSPORTE MERCENARIO · SALTÁ sobre ' + (U.geo().name || 'Varesk');
    var eP = routePos(r.sE); try { L9.obj = [eP[0] + U.X, eP[1]]; } catch (e3) { }
  };
  function seat(bot, slot) {
    slot.bot = bot; bot.slot = slot;
    var g = bot.g; if (g.parent) g.parent.remove(g);
    Z.deck.add(g); g.visible = true;
    g.position.set(slot.x, DECKY, slot.z);
    g.rotation.set(0, slot.x > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
    bot.n.act = ['idle', 'idle', 'smoke', 'argue', 'idle'][(Math.random() * 5) | 0];
    bot.n.vx = bot.n.vz = 0; bot.mode = 'zep';
  }
  function posZep(dt, s) {
    var V = U.map().V, g = V.zep.g, r = Z.route, p = routePos(Z.s), tt = Z.t;
    g.position.set(U.X + p[0], ALT + Math.sin(tt * 0.7) * 1.4, p[1]);
    g.rotation.set(0, r.heading, Math.sin(tt * 0.9) * 0.018);
    xiSpin(g, dt || 0);
    g.updateMatrixWorld(true);
  }
  function deckWorld(lx, lz) {
    var v = new THREE.Vector3(lx, DECKY, lz); U.map().V.zep.g.localToWorld(v); return v;
  }
  function placePlayerDeck() {
    var w = deckWorld(0.2, 5.9); P.g.position.copy(w); P.vy = 0;
  }

  /* ---------------------------------------------------------------- física de caída */
  function floorFn(x, z) { return U.terr(x, z); }
  /* aterrizaje seguro: findSafeLandingSpot (≤ 40 m) y, si no hubo tierra libre, espiral ampliada de 6 en 6 m */
  function safeSpot(x, z) {
    var sp = CORE_VGAI.findSafeLandingSpot(x, z, floorFn, blockFn, 40);
    if (!blockFn(sp.x, sp.z, 0.65)) return sp;
    for (var r = 6; r <= 240; r += 6) for (var a = 0; a < 6.283; a += 0.5) { var nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r; if (!blockFn(nx, nz, 0.65)) return { x: nx, z: nz, y: floorFn(nx, nz), adjusted: true }; }
    return sp;
  }
  function blockFn(x, z, r) { return U.blocked(x, z, r) || !U.landOK(x, z); }
  function ffStep(s, dt, ix, iz, f) {
    var HS = 19, fa = Math.max(0, f), fb = Math.max(0, -f);
    var tvx = ix * HS * (1 + 0.2 * fa) + WIND.x * 0.4, tvz = iz * HS * (1 + 0.2 * fa) + WIND.z * 0.4;
    var k = Math.min(1, dt * 1.3); s.vx += (tvx - s.vx) * k; s.vz += (tvz - s.vz) * k;
    var tvy = -(44 + 10 * fa - 10 * fb); s.vy += (tvy - s.vy) * Math.min(1, dt * 1.15);
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.phaseTime = (s.phaseTime || 0) + dt;
    var gy = floorFn(s.x, s.z); if (s.y <= gy + 0.5) { s.y = gy; s.landedFF = true; }
  }
  function chuteStep(s, dt, ix, iz) {
    s.steerX = ix; s.steerZ = iz;
    CORE_VGAI.stepParatrooperPhysics(s, dt, WIND, floorFn, blockFn, null);
  }
  function openChute(s) { s.open = true; s.inflation = 0.05; s.phaseTime = 0; s.vy = Math.max(s.vy, -60); }
  function newFall(x, y, z, vx, vz, seed) { return { x: x, y: y, z: z, vx: vx, vy: 0, vz: vz, open: false, inflation: 0, phaseTime: 0, seed: seed || 0, landed: false }; }

  /* ---------------------------------------------------------------- bots */
  function botJump(bot) {
    var slot = bot.slot, g = bot.g, w;
    if (slot) { w = new THREE.Vector3(); g.getWorldPosition(w); slot.bot = null; bot.slot = null; Z.deck.remove(g); }
    else w = deckWorld((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2);
    scene.add(g); g.visible = true; g.position.copy(w); g.rotation.set(0, Z.route.heading, 0);
    var sp = SPEED;
    bot.fall = newFall(w.x, w.y, w.z, Z.route.dx * sp, Z.route.dz * sp, Math.random() * 6);
    bot.fall.openAlt = 70 + Math.random() * 45; bot.mode = 'fall'; bot.st = 'fall';
    var u = bot.n.u;
    try { u.aR.rotation.z = -1.3; u.aL.rotation.z = 1.3; u.l1.rotation.z = 0.25; u.l2.rotation.z = -0.25; u.aR.rotation.x = -0.5; u.aL.rotation.x = -0.5; } catch (e) { }
    Z.stats.botJumps++; Z.jumped++;
    /* siguiente soldado a cubierta */
    if (slot && Z.ni < Z.schedule.length) { seat(Z.schedule[Z.ni], slot); Z.ni++; }
  }
  function botFallTick(bot, dt) {
    var s = bot.fall, d = bot.dest, ix = 0, iz = 0;
    var tx = d.x - s.x, tz = d.z - s.z, dd = hyp(tx, tz);
    if (dd > 3) { var k = Math.min(1, dd / 70); ix = tx / dd * k; iz = tz / dd * k; }
    if (!s.open) {
      ffStep(s, dt, ix, iz, 0.4);
      if (s.y - floorFn(s.x, s.z) <= s.openAlt || s.landedFF) {
        openChute(s);
        var cn = canopy30(COL[(Math.random() * COL.length) | 0]); cn.scale.setScalar(0.65); bot.g.add(cn); bot.canopy = cn;
        var u = bot.n.u; try { u.aR.rotation.z = 0; u.aL.rotation.z = 0; u.l1.rotation.z = 0; u.l2.rotation.z = 0; u.aR.rotation.x = -2.7; u.aL.rotation.x = -2.7; } catch (e) { }
      }
    } else {
      chuteStep(s, dt, ix, iz);
      if (bot.canopy) { var sc = 0.65 * (0.55 + 0.45 * s.inflation); bot.canopy.scale.set(sc, 0.8 + 0.2 * s.inflation, sc); bot.canopy.rotation.x = s.swayPitch || 0; bot.canopy.rotation.z = -(s.swayRoll || 0); }
    }
    bot.g.position.set(s.x, s.y, s.z);
    bot.g.rotation.y = Math.atan2(s.vx, s.vz);
    if (s.landed || (s.landedFF && s.open)) botLand(bot);
  }
  var COL = [0x7a7a5c, 0x6a7a8a, 0x8a6a4a, 0x5a6a4a, 0x9a8a6a, 0x4a5a6a];
  function botLand(bot) {
    var s = bot.fall, sp = safeSpot(s.x, s.z);
    bot.g.position.set(sp.x, sp.y, sp.z);
    if (bot.canopy) { bot.g.remove(bot.canopy); bot.canopy = null; }
    var u = bot.n.u; try { u.aR.rotation.z = u.aL.rotation.z = u.l1.rotation.z = u.l2.rotation.z = 0; } catch (e) { }
    bot.fall = null; bot.mode = 'ground'; bot.st = 'idle'; bot.thinkT = 0.2 + Math.random(); bot.n.vx = bot.n.vz = 0;
    bot.lastX = sp.x; bot.lastZ = sp.z; Z.stats.botLand++;
    bot.landedAt = typeof time === 'number' ? time : 0;
    try { var cp = cam.position; if (hyp(sp.x - cp.x, sp.z - cp.z) < 60) burst(sp.x, sp.y + 0.2, sp.z, 0xb0a080, 4, 0.5, 3); } catch (e2) { }
  }

  /* ---------------------------------------------------------------- jugador */
  Z.canJump = function () { return Z.ps === 'board' && Z.s >= Z.route.sB - 70; };
  Z.action = function () {
    if (!Z.on) return false;
    if (Z.ps === 'board') { if (Z.canJump()) { doJump(false); return true; } U.say('Todavía no: esperá a sobrevolar ' + (U.geo().name || 'Varesk') + '.', 1.6); return true; }
    if (Z.ps === 'fall') { if (Z.t - Z.jumpAt > 1.0) { doOpen(false); } return true; }
    return false;
  };
  function doJump(auto) {
    var w = deckWorld(0.2, 0.0); P.g.position.copy(w);
    var r = Z.route;
    Z.st = newFall(w.x, w.y, w.z, r.dx * SPEED, r.dz * SPEED, 1.3);
    Z.ps = 'fall'; Z.jumpAt = Z.t; Z.dest = null;
    pitch = 1.05; P.g.visible = false; Z.jumps = (Z.jumps || 0) + 1;
    if (auto) { Z.stats.ejected++; U.say('¡EXPULSIÓN AUTOMÁTICA! Fuera del transporte.', 2.4); }
    U.tone('sawtooth', 160, 60, 0.5, 0.07);
    try { nz18(0.05, 0.9, 'lowpass', 1200, 300, 0.2); } catch (e) { }
    try { shake = Math.max(shake, 1.2); } catch (e2) { }
    Z.objText = 'CAÍDA LIBRE · mové para elegir dónde aterrizar';
    if (window.BSM) BSM.onJump && BSM.onJump(auto);
  }
  function doOpen(auto) {
    if (Z.ps !== 'fall') return;
    openChute(Z.st); Z.ps = 'chute'; Z.openAt = Z.t; Z.pitchEase = 1.6;
    if (auto) Z.stats.openAuto++; else Z.stats.openManual++;
    U.tone('triangle', 300, 90, 0.5, 0.09);
    try { nz18(0.02, 0.5, 'highpass', 800, 3000, 0.22); } catch (e) { }
    try { shake = Math.max(shake, 1.0); } catch (e2) { }
    Z.canopyP = canopy30(0x7a7a5c); Z.canopyP.scale.setScalar(0.1); scene.add(Z.canopyP);
    U.say(auto ? 'Paracaídas abierto automáticamente' : 'Paracaídas abierto', 1.6);
    Z.objText = 'DESCENSO CON PARACAÍDAS';
  }
  function inputVec() {
    var f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    try { if (typeof tmOn !== 'undefined' && tmOn) { f = -tm.y; r = tm.x; } } catch (e) { }
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    var sx = fx * f + rx * r, sz = fz * f + rz * r, l = hyp(sx, sz); if (l > 1) { sx /= l; sz /= l; }
    return { x: sx, z: sz, f: f };
  }
  function clearMoveKeys() { try { keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; if (typeof tmOn !== 'undefined' && tmOn) { tm.x = 0; tm.y = 0; } } catch (e) { } }

  /* ---------------------------------------------------------------- bucle: antes del update base */
  Z.pre = function (dt) {
    if (!Z.on) return;
    Z.t += dt;
    var V = U.map().V, r = Z.route, i;
    /* zepelín */
    if (V.zepHold) { Z.s += SPEED * dt; posZep(dt, Z.s); }
    /* saltos de bots */
    while (Z.next < Z.schedule.length && Z.s >= Z.schedule[Z.next].jumpS) { botJump(Z.schedule[Z.next]); Z.next++; }
    for (i = 0; i < Z.bots.length; i++) { var b = Z.bots[i]; if (b.mode === 'fall' && b.alive) botFallTick(b, dt); }
    /* soldados de cubierta: animación idle */
    for (i = 0; i < SLOTS.length; i++) { var sb = SLOTS[i].bot; if (sb && (Z.ps === 'board' || Z.s < r.sE)) { try { npcAnim11(sb.n, dt); } catch (e) { } } }
    /* jugador */
    if (Z.ps === 'board') {
      clearMoveKeys(); placePlayerDeck(); P.vy = 0;
      if (Z.s >= r.sE - 15) doJump(true);
    } else if (Z.ps === 'fall' || Z.ps === 'chute') {
      clearMoveKeys();
      var s = Z.st, iv = inputVec();
      if (Z.pitchEase > 0) { Z.pitchEase -= dt; pitch += (0.3 - pitch) * Math.min(1, dt * 2.5); }
      if (Z.ps === 'fall') {
        ffStep(s, dt, iv.x, iv.z, iv.f);
        var agl = s.y - floorFn(s.x, s.z);
        if (agl <= AUTO_OPEN || s.landedFF) doOpen(true);
      } else {
        chuteStep(s, dt, iv.x, iv.z);
        if (Z.canopyP) { var sc = 0.65 * (0.55 + 0.45 * s.inflation); Z.canopyP.scale.set(sc, 0.8 + 0.2 * s.inflation, sc); Z.canopyP.rotation.x = s.swayPitch || 0; Z.canopyP.rotation.z = -(s.swayRoll || 0); Z.canopyP.position.set(s.x, s.y, s.z); }
      }
      P.g.position.set(s.x, s.y, s.z); P.vy = 0;
      if (s.landed || (s.landedFF && Z.ps === 'chute')) landPlayer();
    } else if (Z.ps === 'land') {
      clearMoveKeys();
      Z.landT += dt; if (Z.landT >= 1.15) { Z.ps = 'ground'; V.bsGround = true; if (window.BSM) BSM.onGround && BSM.onGround(); }
    }
    /* el zepelín sigue de largo y se libera lejos del mapa */
    if (V.zepHold && Z.s > r.sE + 800) { V.zepHold = false; }
    if (Z.ps === 'fall' || Z.ps === 'chute' || Z.ps === 'board') {
      var wd = hyp(P.g.position.x - V.zep.g.position.x, P.g.position.z - V.zep.g.position.z), spd = Z.st ? hyp(Z.st.vy, 0) : 0;
      audioTick(dt, Z.ps === 'board' ? 0 : wd, Z.ps === 'board' ? 20 : spd);
    }
    /* vista: FOV y vibración */
    if (Z.ps === 'board') { try { shake = Math.max(shake, 0.12); } catch (e) { } }
    if (Z.ps === 'fall') { try { cam.fov = 65 + Math.min(22, hyp(Z.st.vy, 0) * 0.45); cam.updateProjectionMatrix(); shake = Math.max(shake, 0.28); } catch (e) { } }
    else if (cam.fov !== 65 && Z.ps !== 'idle') { try { cam.fov += (65 - cam.fov) * Math.min(1, dt * 4); if (Math.abs(cam.fov - 65) < 0.3) cam.fov = 65; cam.updateProjectionMatrix(); } catch (e) { } }
    /* culling de sectores a más alcance mientras se está en el aire */
    V.cullLim = (Z.ps === 'board' || Z.ps === 'fall' || Z.ps === 'chute') ? 560 : 0;
  };
  function landPlayer() {
    var s = Z.st, sp = safeSpot(s.x, s.z);
    P.g.position.set(sp.x, sp.y, sp.z); P.vy = 0;
    if (Z.canopyP) { scene.remove(Z.canopyP); Z.canopyP = null; }
    Z.ps = 'land'; Z.landT = 0; Z.landed = { x: sp.x, z: sp.z }; if (sp.adjusted) Z.stats.tele++;
    try { shake = Math.max(shake, 1.1); } catch (e) { }
    U.tone('sine', 90, 40, 0.3, 0.12); U.snd('rifle', 0.05, sp.x, sp.z, { reach: 5, max: 20 });
    try { burst(sp.x, sp.y + 0.2, sp.z, 0xb0a080, 8, 0.6, 4); } catch (e2) { }
    U.say('Aterrizaste. Buscá un arma.', 2.2);
    P.g.visible = false; Z.st = null;
    Z.objText = '';
  }

  /* ---------------------------------------------------------------- después del update base */
  /* la cámara del motor base se calcula antes de reubicar al jugador: se corrige acá */
  function airCam() {
    var p = P.g.position, e = cam.position, dy = p.y + 1.7 - e.y;
    if (Math.abs(dy) > 0.01) e.y += dy;
    e.x = p.x; e.z = p.z;
  }
  Z.post = function (dt) {
    if (!Z.on) return;
    var V = U.map().V;
    if (Z.ps === 'board') { placePlayerDeck(); P.vy = 0; airCam(); }
    else if (Z.ps === 'fall' || Z.ps === 'chute') { P.g.position.set(Z.st.x, Z.st.y, Z.st.z); P.vy = 0; airCam(); }
    else if (Z.ps === 'land') {
      /* animación de cámara: agacharse y levantarse (cámara con ligero rodar) */
      var k = Z.landT / 1.15, dip = Math.sin(Math.min(1, k) * Math.PI) * 0.7 * (1 - k * 0.4);
      cam.position.y -= dip; cam.rotation.z += Math.sin(k * Math.PI) * 0.07;
      pitch += (0.02 - pitch) * Math.min(1, dt * 3);
    }
    /* HUD */
    var h = Z.hud; if (!h) return;
    var show = Z.ps === 'board' || Z.ps === 'fall' || Z.ps === 'chute' || Z.ps === 'land';
    h.root.style.display = show || Z.hud.mapOn ? 'block' : 'none';
    var r = Z.route, txt = '', btn = '', dis = false, a = '';
    var eP = routePos(r.sE), rem = Math.max(0, Math.round(r.sE - Z.s));
    if (Z.ps === 'board') {
      if (Z.canJump()) { btn = 'SALTAR'; txt = 'RUTA · quedan ' + rem + ' m · expulsión automática al final · [ESPACIO / E / SALTAR]'; }
      else { btn = 'SALTAR'; dis = true; txt = 'APROXIMACIÓN A ' + (U.geo().name || 'Varesk').toUpperCase() + ' · ' + Math.max(0, Math.round(r.sB - 70 - Z.s)) + ' m para la zona de salto'; }
      if (r.sE - Z.s < 220) txt = 'EXPULSIÓN AUTOMÁTICA EN ' + Math.max(0, Math.ceil((r.sE - 15 - Z.s) / SPEED)) + ' s';
    } else if (Z.ps === 'fall') {
      var agl = Math.max(0, Z.st.y - floorFn(Z.st.x, Z.st.z));
      btn = 'ABRIR PARACAÍDAS'; dis = Z.t - Z.jumpAt < 1.0; txt = '';
      a = '<b>' + Math.round(agl) + ' m</b><i>DESCENSO ' + Math.round(-Z.st.vy) + ' m/s · apertura automática a ' + AUTO_OPEN + ' m</i>';
      if (agl < AUTO_OPEN + 60) a = '<b style="color:#ff8a5a">' + Math.round(agl) + ' m</b><i>¡ABRÍ EL PARACAÍDAS!</i>';
    } else if (Z.ps === 'chute') {
      var agl2 = Math.max(0, Z.st.y - floorFn(Z.st.x, Z.st.z)); btn = ''; a = '<b>' + Math.round(agl2) + ' m</b><i>DESCENSO ' + Math.round(-Z.st.vy) + ' m/s · orientá con el joystick</i>';
    }
    if (btn !== h.lastB || h.b.classList.contains('dis') !== dis) { h.lastB = btn; h.b.textContent = btn; h.b.style.display = btn ? 'block' : 'none'; h.b.classList.toggle('dis', dis); }
    if (txt !== h.lastT) { h.lastT = txt; h.t.textContent = txt; }
    var ad = h.a; if (a) { ad.style.display = 'block'; if (ad._h !== a) { ad._h = a; ad.innerHTML = a; } } else if (ad.style.display !== 'none') ad.style.display = 'none';
    h.m.style.display = (Z.ps === 'board' || Z.ps === 'fall' || Z.ps === 'chute') ? 'block' : 'none';
    if (h.m.style.display === 'block') drawMap(dt);
    /* marcador de brújula: fin de ruta durante el vuelo */
    if (Z.ps === 'board') { try { L9.obj = [eP[0] + U.X, eP[1]]; } catch (e) { } }
    else if (Z.ps === 'fall' || Z.ps === 'chute') { try { L9.obj = [U.X + B.zone.cx, B.zone.cz]; } catch (e) { } }
  };

  Z.end = function () {
    Z.on = false; Z.ps = 'idle';
    try { if (Z.hud) { Z.hud.root.remove(); Z.hud = null; } } catch (e) { }
    try { if (Z.deck && Z.deck.parent) { Z.deck.parent.remove(Z.deck); } Z.deck = null; } catch (e2) { }
    try { if (Z.canopyP) { scene.remove(Z.canopyP); Z.canopyP = null; } } catch (e3) { }
    try { var V = U.map().V; V.zepHold = false; V.cullLim = 0; if (window.BSMAP18 && BSMAP18.on && V.zep && V.zep.g && V.zep.g.parent) V.zep.g.parent.remove(V.zep.g); } catch (e4) { }
    try { cam.fov = 65; cam.updateProjectionMatrix(); } catch (e5) { }
    for (var i = 0; i < SLOTS.length; i++) SLOTS[i].bot = null;
    Z.schedule = []; Z.bots = []; Z.st = null;
  };
  /* resurgimiento (Black Auferstehung): nueva pasada del zepelín sobre center (local) y el jugador vuelve a cubierta */
  Z.redeploy = function (rnd, center) {
    var V = U.map().V; if (!V.zep) { var MP = U.map(); MP.zep && MP.zep(); V = MP.V; }
    var zg = V.zep.g; if (!zg.parent) scene.add(zg); zg.visible = true; try { xiLook(zg); } catch (e) { }
    var r = Z.route;
    if (!(V.zepHold && r && Z.s > r.sB - 200 && Z.s < r.sE - 260)) { Z.route = Z.plan(rnd || Math.random, center); Z.s = Z.route.sB - 140; }
    V.zepHold = true; Z.on = true;
    if (!Z.deck || !Z.deck.parent) Z.deck = buildDeck(zg);
    Z.ps = 'board'; Z.st = null; Z.dest = null; Z.landT = 0;
    if (Z.canopyP) { scene.remove(Z.canopyP); Z.canopyP = null; }
    posZep(0, Z.s); placePlayerDeck();
    yaw = Z.route.heading + Math.PI; pitch = 0.42; P.g.visible = false;
    try { fpv = true; } catch (e) { }
    if (Z.hud) Z.hud.root.style.display = 'block';
    Z.objText = 'RESURGIMIENTO · SALTÁ DE NUEVO';
  };
  /* posición de la compuerta (para los bots que resurgen) o null si el zepelín no está sobre el mapa */
  Z.deckPos = function () {
    try { var V = U.map().V, r = Z.route; if (!V.zepHold || !r || Z.s < r.sB - 60 || Z.s > r.sE + 60) return null; return deckWorld((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2); } catch (e) { return null; }
  };
  /* arranque del jugador desde 'land' (para pruebas) */
  Z.report = function () { return { ps: Z.ps, s: Math.round(Z.s), route: Z.route && { len: Math.round(Z.route.len), ang: +Z.route.ang.toFixed(2) }, stats: Z.stats, jumped: Z.jumped }; };
  Z.alt = ALT; Z.speed = SPEED; Z.autoOpen = AUTO_OPEN;
})();
