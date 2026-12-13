/* =============================================================================
   Aethrion · Black Auferstehung — bs_aufer.js · RESURGIMIENTO + ENGENDROS DE LA FRACTURA + DRACOS
   Modo hermano de Black Sky (mismo motor de partida, BSM con cfg.aufer). Mapas XXI (Varesk) y XVIII (Varnholt).
   1. RESURGIMIENTO (fases I–III de la Fractura): al caer, tu PLACA queda en el suelo junto a tu bolsa y volvés a
      saltar en paracaídas desde el zepelín, que hace una nueva pasada. Las ESTACIONES DE RADIO (USAR) transmiten tu
      posición y acortan la espera (−8 s cada una, mínimo 10 s), pero hacen ruido. Desde la fase IV: clausurado.
      Los bots resurgen con las mismas reglas (sin radio). Las placas ajenas valen puntos.
   2. ENGENDROS: orcos y trasgos corrompidos (venas negras, ojos que brillan, ceniza), rastreros con ballesta que
      salen de las alcantarillas, brutos con una puerta arrancada como escudo (frontal casi inmune).
   3. DRACOS de la Fractura: ceniciento (aliento de ceniza en cono), acorazado (placas: medio daño salvo la cabeza;
      embestida), explorador (rápido, chilla y llama a los engendros).
   Todos atacan a cualquiera (jugador y bots); el ruido (disparos, radio) y el ÁMBAR LUNAR los atraen.
   Daño siempre por BSM.hurt (ids 'E…' para criaturas). Las criaturas NO entran en enemies[] (el motor base no
   las mueve): se animan con animE / patas de mkDraco10 desde acá.
   API: window.BSAUF { on, start(cfg,rnd), tick(dt), end(), hurt(id,…), botDown(bot,…), playerDown(by,w), use(),
        hud(), waitText(), resultRows(), report() }
   ============================================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.BSAUF) return;
  var A = window.BSAUTH, U = window.BSU, L = window.BSLOOT, B = window.BSBOT, Z = window.BSZEP, hyp = Math.hypot;
  var RESP_BASE = 30, RESP_MIN = 10, RADIO_CUT = 8, RESP_PH = 3, CAP_E = 16, CAP_D = 3;
  var AU = window.BSAUF = {
    on: false, cfg: null, ents: [], radios: [], sewers: [], tags: [], wait: [], pResp: null, nid: 0, rnd: Math.random,
    radioCut: 0, spT: 20, dT: 70, closedSaid: false,
    stats: { spawned: 0, eKills: 0, dKills: 0, pDowns: 0, bDowns: 0, respawns: 0, tags: 0, radios: 0, eDmgP: 0, eDmgB: 0 }
  };
  var $ = function (id) { return document.getElementById(id); };
  function now() { return typeof time === 'number' ? time : performance.now() / 1000; }
  AU.canRespawn = function () { var F = window.BSFR; return !F || !F.on || (F.ph < RESP_PH && F.st !== 'end'); };
  AU.respT = function () { return Math.max(RESP_MIN, RESP_BASE - AU.radioCut); };

  /* ================================================================= mallas compartidas */
  var MAT = {};
  function lam(c) { return MAT['l' + c] || (MAT['l' + c] = new THREE.MeshLambertMaterial({ color: c })); }
  function bas(c, o) { var k = 'b' + c + (o || ''); return MAT[k] || (MAT[k] = new THREE.MeshBasicMaterial(o ? { color: c, transparent: true, opacity: o, depthWrite: false } : { color: c })); }
  var GB = null; function gbox() { return GB || (GB = new THREE.BoxGeometry(1, 1, 1)); }
  function mb(parent, w, h, d, m, x, y, z) { var o = new THREE.Mesh(gbox(), m); o.scale.set(w, h, d); o.position.set(x, y, z); parent.add(o); return o; }

  /* ---------------------------------------------------------------- alcantarillas */
  function mkSewer(wx, wz) {
    var g = new THREE.Group(), y = U.terr(wx, wz);
    var rim = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.08, 14), lam(0x3a3a38)); rim.position.y = 0.04; g.add(rim);
    var hole = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.02, 14), bas(0x120a16)); hole.position.y = 0.085; g.add(hole);
    for (var i = -2; i <= 2; i++) mb(g, 0.05, 0.04, 1.15, lam(0x2a2a2c), i * 0.22, 0.1, 0);
    var glow = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.01, 12), bas(0x7a30c0, 0.35)); glow.position.y = 0.095; g.add(glow);
    g.position.set(wx, y, wz); scene.add(g);
    return { x: wx, z: wz, y: y, g: g, glow: glow, last: -99 };
  }
  /* ---------------------------------------------------------------- estación de radio */
  function mkRadio(wx, wz, name) {
    var g = new THREE.Group(), y = U.terr(wx, wz);
    mb(g, 1.3, 0.06, 0.7, lam(0x5a4632), 0, 0.82, 0);
    for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) mb(g, 0.06, 0.82, 0.06, lam(0x4a3a28), sx * 0.58, 0.41, sz * 0.3);
    mb(g, 0.62, 0.36, 0.34, lam(0x3a4038), -0.2, 1.03, 0);
    mb(g, 0.5, 0.05, 0.02, lam(0xd8c890), -0.2, 1.1, 0.18);
    for (var i = 0; i < 3; i++) mb(g, 0.05, 0.05, 0.03, bas(0xffd070), -0.36 + i * 0.12, 0.97, 0.18);
    mb(g, 0.26, 0.2, 0.22, lam(0x2a2a2a), 0.35, 0.95, 0);
    mb(g, 0.06, 4.2, 0.06, lam(0x6a6a62), 0.55, 2.1, -0.25);
    for (i = 0; i < 4; i++) mb(g, 0.6 - i * 0.12, 0.03, 0.03, lam(0x8a8a80), 0.55, 3.2 + i * 0.28, -0.25);
    var lamp = mb(g, 0.12, 0.12, 0.12, bas(0xff3a22), 0.55, 4.28, -0.25);
    for (i = 0; i < 4; i++) mb(g, 0.5, 0.3, 0.3, lam(0x7a6a48), Math.cos(i * 1.57) * 1.1, 0.15, Math.sin(i * 1.57) * 1.1).rotation.y = i * 1.57;
    g.position.set(wx, y, wz); g.rotation.y = AU.rnd() * 6.283; scene.add(g);
    var ob = { x: wx, z: wz, hw: 0.7, hd: 0.45, h: 1.1, bsAuf: 1 }; obstB.push(ob);
    return { x: wx, z: wz, y: y, g: g, lamp: lamp, used: false, name: name, ob: ob, t: AU.rnd() * 3 };
  }
  /* ---------------------------------------------------------------- placa (chapa de identificación) */
  function mkTag(wx, wz, owner, name) {
    var g = new THREE.Group(), y = U.terr(wx, wz);
    var pl = mb(g, 0.16, 0.02, 0.1, bas(owner === 'P' ? 0xffe080 : 0xd0d4d8), 0, 0.06, 0);
    var halo = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), bas(owner === 'P' ? 0xffc040 : 0x9ab0ff, 0.25)); halo.position.y = 0.12; g.add(halo);
    var col = mb(g, 0.03, 1.6, 0.03, bas(owner === 'P' ? 0xffd060 : 0x8aa0ff, 0.5), 0, 0.8, 0);
    g.position.set(wx + 0.6, y, wz + 0.3); scene.add(g);
    return { x: wx + 0.6, z: wz + 0.3, g: g, halo: halo, owner: owner, name: name, t: 0, col: col };
  }

  /* ================================================================= engendros */
  var KIND = {
    orco:     { base: 'orcoH',  hp: 190, sp: 4.4, dmg: 22, rng: 1.9, cd: 1.15, sc: 1.22, n: 'orco corrompido' },
    trasgo:   { base: 'trasgo', hp: 85,  sp: 5.6, dmg: 12, rng: 1.6, cd: 0.7,  sc: 0.9,  n: 'trasgo corrompido' },
    rastrero: { base: 'trasgo', hp: 95,  sp: 4.8, dmg: 24, rng: 42,  cd: 2.4,  sc: 0.92, n: 'rastrero', ranged: true },
    bruto:    { base: 'orcoH',  hp: 460, sp: 3.4, dmg: 36, rng: 2.3, cd: 1.7,  sc: 1.48, n: 'bruto', shield: true },
    /* v53 · custodia de las extracciones (Black Sky y Auferstehung) */
    guardia:  { base: 'sol',    hp: 170, sp: 4.2, dmg: 15, rng: 62,  cd: 1.5,  sc: 1.0,  n: 'guardia de la Autoridad', ranged: true, human: true, wid: 'fusil', trc: 0xffd070, snd: 'rifle', pts: 90 },
    coraza:   { base: 'sol',    hp: 1700, sp: 2.9, dmg: 9, rng: 70,  cd: 2.6,  sc: 1.32, n: 'Coraza de la Autoridad', art: 'a la ', ranged: true, human: true, boss: true, armor: 0.38, burst: 7, bi: 0.11, wid: 'ametralladora', trc: 0xff9050, snd: 'ametralladora', pts: 900 },
    mayor:    { base: 'orcoH',  hp: 1600, sp: 3.6, dmg: 48, rng: 2.9, cd: 1.8,  sc: 1.9,  n: 'Bruto Mayor', shield: true, boss: true, slam: 30, pts: 900 }
  };
  var DRACO = {
    ceniciento: { base: 'rastreo', hp: 720, sp: 6.2, dmg: 30, sc: 1.2, cA: 0x58545a, cB: 0x262228, n: 'draco ceniciento' },
    acorazado:  { base: 'pesado',  hp: 1500, sp: 4.3, dmg: 46, sc: 1.25, cA: 0x3e3c44, cB: 0x1c1a20, n: 'draco acorazado', armor: 0.5 },
    explorador: { base: 'rastreo', hp: 380, sp: 9.2, dmg: 18, sc: 0.85, cA: 0x6a5a4a, cB: 0x2a221c, n: 'draco explorador' }
  };
  function corrupt(e) {
    var u = e.g.userData, vein = bas(0x0c0612), eye = bas(0xd27aff), i;
    try {
      for (i = 0; i < 3; i++) { mb(u.ch, 0.025, 0.42, 0.02, vein, -0.18 + i * 0.17, 0.35 + (i % 2) * 0.1, 0.24).rotation.z = (i - 1) * 0.5; }
      [u.aR, u.aL, u.l1, u.l2].forEach(function (lb, k) { if (!lb) return; mb(lb, 0.02, 0.5, 0.02, vein, (k % 2 ? 1 : -1) * 0.07, -0.25, 0.09).rotation.z = 0.25; });
      for (var s = -1; s <= 1; s += 2) mb(u.hd, 0.07, 0.04, 0.03, eye, s * 0.085, 0.1, 0.2);
      var halo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), bas(0xa040ff, 0.18)); halo.position.set(0, 0.1, 0.2); u.hd.add(halo);
    } catch (er) { }
  }
  /* Autoridad de Ocupación: capote negro, brazal rojo, máscara de gas; la Coraza lleva placas, yelmo con visor y ojos rojos */
  function authority(e, heavy) {
    var u = e.g.userData, blk = lam(0x18181c), red = lam(0x9a1a14), st = lam(0x3a3c40), eye = bas(0xff3a22);
    try {
      mb(u.ch, 0.5, 0.62, 0.34, blk, 0, 0.12, 0);
      [u.aR, u.aL].forEach(function (a, k) { if (a) mb(a, 0.13, 0.1, 0.13, red, 0, -0.12, 0); });
      mb(u.hd, 0.2, 0.16, 0.09, lam(0x2a2a2a), 0, -0.02, 0.15);
      var f = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 8), st); f.rotation.x = 1.57; f.position.set(0, -0.07, 0.23); u.hd.add(f);
      for (var s2 = -1; s2 <= 1; s2 += 2) mb(u.hd, 0.06, 0.05, 0.02, heavy ? eye : bas(0x9ab0a0, 0.7), s2 * 0.06, 0.05, 0.2);
      if (heavy) {
        mb(u.hd, 0.34, 0.3, 0.34, st, 0, 0.08, 0); mb(u.hd, 0.3, 0.035, 0.03, bas(0xff2a1a), 0, 0.05, 0.18);
        mb(u.ch, 0.56, 0.5, 0.12, st, 0, 0.15, 0.2); mb(u.ch, 0.56, 0.5, 0.1, st, 0, 0.15, -0.2);
        [u.aR, u.aL].forEach(function (a, k) { if (a) mb(a, 0.22, 0.16, 0.22, st, 0, 0.02, 0); });
        [u.l1, u.l2].forEach(function (l) { if (l) mb(l, 0.17, 0.32, 0.17, st, 0, -0.2, 0.03); });
        var drum = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), st); drum.position.set(0, -0.32, 0.3); drum.rotation.z = 1.57; u.mR && u.mR.add(drum);
      }
    } catch (er) { }
  }
  function crossbow() {
    var g = new THREE.Group();
    mb(g, 0.06, 0.07, 0.62, lam(0x3a2a1a), 0, 0, 0.18);
    mb(g, 0.62, 0.03, 0.04, lam(0x4a4a48), 0, 0.02, 0.42).rotation.y = 0;
    mb(g, 0.6, 0.01, 0.01, lam(0xd8d0c0), 0, 0.03, 0.34);
    mb(g, 0.02, 0.02, 0.4, bas(0x2a2a2a), 0, 0.06, 0.3);
    return g;
  }
  function door() {
    var g = new THREE.Group(), w = lam(0x5a4028);
    mb(g, 0.95, 1.85, 0.07, w, 0, 0, 0);
    for (var i = 0; i < 3; i++) mb(g, 0.98, 0.1, 0.09, lam(0x2a2a2c), 0, -0.7 + i * 0.7, 0.02);
    mb(g, 0.08, 0.08, 0.06, lam(0xb8943a), 0.35, 0, 0.06);
    return g;
  }
  function spawnEng(kind, wx, wz, emerge) {
    var K = KIND[kind], e0 = null;
    try { e0 = spawnE(K.base, wx, wz); } catch (er) { return null; }
    var ix = enemies.indexOf(e0); if (ix >= 0) enemies.splice(ix, 1);
    var u = e0.g.userData;
    e0.g.scale.setScalar(K.sc); e0.s = K.sc;
    if (kind === 'rastrero' || kind === 'trasgo') { try { while (u.mR.children.length) u.mR.remove(u.mR.children[0]); } catch (er2) { } }
    if (kind === 'rastrero') { var cb = crossbow(); cb.rotation.x = -1.4; u.mR.add(cb); }
    if (kind === 'bruto' || kind === 'mayor') { var d = door(); d.position.set(0.05, -0.35, 0.22); d.rotation.set(0, 0.25, 0); (u.eL || u.aL).add(d); }
    if (K.human) authority(e0, kind === 'coraza'); else corrupt(e0);
    if (kind === 'mayor') { try { var cr = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), bas(0xc040ff, 0.22)); cr.position.set(0, 0.15, 0); u.hd.add(cr); } catch (er3) { } }
    var e = {
      id: 'E' + (++AU.nid), kind: kind, K: K, e: e0, g: e0.g, p: e0.g.position, hp: K.hp * ({ easy: 0.8, normal: 1, hard: 1.2 }[difficulty] || 1), max: K.hp, alive: true, mode: 'ground', spd: 0,
      tgt: null, st: emerge ? 'emerge' : 'hunt', em: emerge ? 1.4 : 0, cd: 1 + AU.rnd(), thinkT: 0, ashT: AU.rnd(), dead: 0, vx: 0, vz: 0, threat: kind === 'bruto' || K.boss ? 0.8 : 1.15, isD: false, wander: null, stuck: 0, home: null, bn: 0, slamCd: 4
    };
    e.p.y = U.terr(wx, wz) - (emerge ? 1.8 * K.sc : 0);
    e0.hp = e.hp;
    AU.ents.push(e); AU.stats.spawned++;
    return e;
  }
  function spawnDraco(kind, wx, wz) {
    var K = DRACO[kind], D = null;
    try { D = mkDraco10(K.base, K.cA, K.cB); } catch (er) { return null; }
    D.g.scale.setScalar(K.sc * (K.base === 'pesado' ? 1 / 1.5 * 1.35 : 1 / 0.8));
    D.g.position.set(wx, U.terr(wx, wz), wz);
    /* ojos corrompidos y ceniza */
    try { D.head.traverse(function (o) { if (o.material && o.material.type === 'MeshBasicMaterial') o.material = bas(0xc060ff); }); var hh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), bas(0x9a40ff, 0.2)); hh.position.set(0, 0.1, 0.5); D.head.add(hh); } catch (er2) { }
    var e = {
      id: 'E' + (++AU.nid), kind: kind, K: K, D: D, g: D.g, p: D.g.position, hp: K.hp * ({ easy: 0.8, normal: 1, hard: 1.2 }[difficulty] || 1), max: K.hp, alive: true, mode: 'ground', spd: 0,
      tgt: null, st: 'hunt', cd: 2, thinkT: 0, ashT: 0, dead: 0, vx: 0, vz: 0, threat: 0.7, isD: true, t: 0, atk: 0, breath: 0, breathCd: 6 + AU.rnd() * 3, charge: 0, chargeCd: 8, screechCd: 6, wander: null, stuck: 0
    };
    AU.ents.push(e); AU.stats.spawned++;
    roar(e, 0.7);
    return e;
  }
  function roar(e, v) {
    var cp = cam.position, d = hyp(e.p.x - cp.x, e.p.z - cp.z); if (d > 160) return;
    var k = (v || 1) * Math.max(0.15, 1 - d / 160);
    U.tone('sawtooth', e.isD ? 120 : 210, e.isD ? 55 : 110, e.isD ? 0.9 : 0.4, 0.06 * k);
    try { if (typeof nz18 === 'function') nz18(0.02, e.isD ? 0.8 : 0.35, 'bandpass', 400, 160, 0.06 * k); } catch (er) { }
  }

  /* ---------------------------------------------------------------- objetivos */
  function pAlive() { return window.BSM && BSM.playerOnGround(); }
  function targets() {
    var a = [];
    if (pAlive()) a.push({ ref: null, id: 'P', p: P.g.position, amber: L.amber() });
    for (var i = 0; i < B.list.length; i++) { var b = B.list[i]; if (b.alive && b.mode === 'ground') a.push({ ref: b, id: b.id, p: b.p, amber: b.inv.amber || 0 }); }
    return a;
  }
  function think(e, T) {
    var best = null, bs = 1e9, i, p = e.p, sight = e.isD ? 95 : e.kind === 'rastrero' || e.K.human ? 70 : 55, H = e.home;
    for (i = 0; i < T.length; i++) {
      var t = T[i], d = hyp(t.p.x - p.x, t.p.z - p.z), smell = t.amber ? 55 + 22 * Math.min(6, t.amber) : 0;
      if (H && hyp(t.p.x - H.x, t.p.z - H.z) > H.r + (e.K.ranged ? 45 : 14)) continue;   /* custodia: no persigue fuera de su puesto */
      var sc = d - (t.amber ? 18 * Math.min(4, t.amber) : 0);
      if (d > sight && d > smell) continue;
      if (d > 14 && d > smell && B.losLeft > 0) { B.losLeft--; if (!U.los(p.x, p.y + 1.4, p.z, t.p.x, t.p.y + 1.3, t.p.z)) continue; }
      if (sc < bs) { bs = sc; best = t; }
    }
    if (best) { e.tgt = best; e.st = 'hunt'; e.wander = null; return; }
    if (H) { e.tgt = null; if (!e.wander || hyp(e.wander[0] - p.x, e.wander[1] - p.z) < 1.5) { var ha = AU.rnd() * 6.283, hr = Math.sqrt(AU.rnd()) * H.r * 0.6; e.wander = [H.x + Math.cos(ha) * hr, H.z + Math.sin(ha) * hr]; } e.st = 'guard'; return; }
    /* ruido reciente */
    var tn = now();
    for (i = B.noise.length - 1; i >= 0; i--) {
      var nz = B.noise[i]; if (tn - nz.t > 8) continue;
      var dn = hyp(nz.x - p.x, nz.z - p.z);
      if (dn < nz.r * 1.4 && dn > 4) { e.wander = [nz.x + (AU.rnd() - 0.5) * 8, nz.z + (AU.rnd() - 0.5) * 8]; e.tgt = null; e.st = 'noise'; return; }
    }
    e.tgt = null;
    if (!e.wander || hyp(e.wander[0] - p.x, e.wander[1] - p.z) < 3) {
      var F = window.BSFR, cx = U.X + (F && F.on ? F.cur.cx : B.zone.cx), cz = F && F.on ? F.cur.cz : B.zone.cz, r = F && F.on ? F.cur.r : B.zone.r;
      var a = AU.rnd() * 6.283, rr = Math.sqrt(AU.rnd()) * r * 0.7; e.wander = [cx + Math.cos(a) * rr, cz + Math.sin(a) * rr];
      if (hyp(e.wander[0] - p.x, e.wander[1] - p.z) > 90) { var dx = e.wander[0] - p.x, dz = e.wander[1] - p.z, dl = hyp(dx, dz); e.wander = [p.x + dx / dl * 60, p.z + dz / dl * 60]; }
    }
    e.st = 'wander';
  }
  function walk(e, tx, tz, sp, dt, stopAt) {
    var p = e.p, dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz);
    if (d < (stopAt || 0.3)) { e.vx *= 0.6; e.vz *= 0.6; e.spd = 0; return d; }
    var ux = dx / d, uz = dz / d, rr = e.isD ? 1.1 * e.K.sc : 0.42;
    var k = Math.min(1, dt * 6); e.vx += (ux * sp - e.vx) * k; e.vz += (uz * sp - e.vz) * k;
    var nx = p.x + e.vx * dt, nz = p.z + e.vz * dt, ok = function (x, z) { return !U.blocked(x, z, rr) && U.landOK(x, z); };
    if (ok(nx, nz)) { p.x = nx; p.z = nz; e.stuck = 0; }
    else {
      /* rodeo: probar ±60° */
      var done = false;
      for (var s = -1; s <= 1 && !done; s += 2) {
        var a = Math.atan2(uz, ux) + s * 1.05, qx = p.x + Math.cos(a) * sp * dt, qz = p.z + Math.sin(a) * sp * dt;
        if (ok(qx, qz)) { p.x = qx; p.z = qz; done = true; }
      }
      if (!done) { e.vx *= 0.2; e.vz *= 0.2; e.stuck += dt; if (e.stuck > 3) { e.wander = null; e.stuck = 0; e.tgt = null; } }
    }
    e.spd = hyp(e.vx, e.vz);
    var want = Math.atan2(e.vx, e.vz); if (e.spd > 0.3) e.g.rotation.y = angLerp(e.g.rotation.y, want, Math.min(1, dt * 8));
    return d;
  }
  function angLerp(a, b, k) { var d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * k; }
  function face(e, x, z, k) { e.g.rotation.y = angLerp(e.g.rotation.y, Math.atan2(x - e.p.x, z - e.p.z), k); }
  function hitTarget(e, t, dmg, wid) {
    if (!t) return;
    var who = e.isD ? 'DRACO' : e.K.human ? (e.K.boss ? 'CORAZA' : 'GUARDIA') : e.kind === 'mayor' ? 'MAYOR' : 'ENGENDRO';
    if (t.id === 'P') { AU.stats.eDmgP += dmg; BSM.hurt('P', dmg, who, wid || (e.isD ? 'draco' : 'engendro')); return; }
    var b = t.ref; if (!b || !b.alive) return;
    AU.stats.eDmgB += dmg; BSM.hurt(b.id, dmg, who, wid || (e.isD ? 'draco' : 'engendro'));
    if (b.alive && b.st !== 'fight') { b.st = 'fight'; b.tgt = { ref: e, x: e.p.x, z: e.p.z, y: e.p.y, d: hyp(e.p.x - b.p.x, e.p.z - b.p.z) }; b.seenT = now(); b.aimT = b.react * 0.6; }
  }

  function slam(e, far) {
    var p = e.p;
    for (var i = 0; i < TG.length; i++) { var t = TG[i], d = hyp(t.p.x - p.x, t.p.z - p.z); if (d < 4.6) hitTarget(e, t, Math.round(e.K.slam * (1 - d / 9)), 'pisoton'); }
    if (!far) { try { burst(p.x, p.y + 0.2, p.z, 0x5a3a2a, 18, 0.9, 7); burst(p.x, p.y + 0.3, p.z, 0x9a40ff, 8, 0.6, 5); U.tone('sawtooth', 90, 40, 0.5, 0.09); var dc = hyp(P.g.position.x - p.x, P.g.position.z - p.z); if (dc < 18 && typeof shake !== 'undefined') shake = Math.max(shake, 0.9 * (1 - dc / 18)); } catch (er) { } }
    roar(e, 0.8);
  }
  /* ---------------------------------------------------------------- comportamiento por cuadro */
  var TG = [];
  function engTick(e, dt, far) {
    var K = e.K, p = e.p;
    if (e.st === 'emerge') {
      e.em -= dt; var gy = U.terr(p.x, p.z); p.y = gy - Math.max(0, e.em) / 1.4 * 1.8 * K.sc;
      if (!far && Math.random() < dt * 8) try { burst(p.x, gy + 0.2, p.z, 0x2a1a30, 2, 0.6, 2); } catch (er) { }
      if (e.em <= 0) { e.st = 'hunt'; p.y = gy; roar(e, 0.6); }
      animE(e.e, 0, 0, dt, false); return;
    }
    e.thinkT -= dt; if (e.thinkT <= 0) { e.thinkT = far ? 0.9 : 0.35 + Math.random() * 0.2; think(e, TG); }
    e.cd -= dt; if (e.e.atk > 0) e.e.atk = Math.max(0, e.e.atk - dt); if (e.e.aim > 0) e.e.aim = Math.max(0, e.e.aim - dt);
    var ax = 0, az = 0, t = e.tgt;
    if (t && (t.id === 'P' ? !pAlive() : !(t.ref && t.ref.alive && t.ref.mode === 'ground'))) { e.tgt = t = null; }
    var H = e.home, out = H && hyp(p.x - H.x, p.z - H.z) > H.r;
    if (t) {
      var d = hyp(t.p.x - p.x, t.p.z - p.z);
      if (K.ranged) {
        if (out) walk(e, H.x, H.z, K.sp, dt, 1);
        else if (d > (H ? 45 : 30)) walk(e, t.p.x, t.p.z, K.sp, dt, 0); else if (d < (K.human ? 7 : 12)) walk(e, p.x - (t.p.x - p.x), p.z - (t.p.z - p.z), K.sp * 0.8, dt, 0);
        else { e.vx *= 0.8; e.vz *= 0.8; e.spd = hyp(e.vx, e.vz); face(e, t.p.x, t.p.z, Math.min(1, dt * 6)); }
        if (d < K.rng && e.cd <= 0) {
          if (K.burst) { e.bn++; e.cd = e.bn < K.burst ? K.bi : K.cd * (0.85 + Math.random() * 0.3); if (e.bn >= K.burst) e.bn = 0; }
          else e.cd = K.cd * (0.85 + Math.random() * 0.3);
          face(e, t.p.x, t.p.z, 1); e.e.aim = 0.6;
          var los = U.los(p.x, p.y + 1.3, p.z, t.p.x, t.p.y + 1.3, t.p.z);
          if (los) {
            var hit = Math.random() < Math.max(K.burst ? 0.1 : 0.12, (K.burst ? 0.42 : 0.62) - d / 110);
            try { var o = new THREE.Vector3(p.x, p.y + 1.3 * K.sc, p.z), q = new THREE.Vector3(t.p.x + (hit ? 0 : (Math.random() - 0.5) * 3), t.p.y + 1.2, t.p.z + (hit ? 0 : (Math.random() - 0.5) * 3)); if (!far) trc16(o, q, K.trc || 0x5a3a7a); } catch (er) { }
            if (K.snd) { try { U.snd(K.snd, 0.8, p.x, p.z, { reach: 70, max: 520 }); } catch (er4) { } } else if (!far) U.tone('triangle', 640, 220, 0.12, 0.03);
            if (hit) hitTarget(e, t, K.dmg, K.wid || 'ballesta');
          }
        }
      } else {
        var stop = K.rng * 0.8;
        if (out && d > K.rng * 3) walk(e, H.x, H.z, K.sp, dt, 1);
        else if (d > stop) walk(e, t.p.x, t.p.z, K.sp * (d > 20 ? 1 : 1.12), dt, stop); else { e.vx *= 0.6; e.vz *= 0.6; e.spd = 0; face(e, t.p.x, t.p.z, Math.min(1, dt * 8)); }
        /* Bruto Mayor: pisotón en área */
        if (K.slam) { e.slamCd -= dt; if (d < 5 && e.slamCd <= 0) { e.slamCd = 6 + Math.random() * 2; e.e.atk = 0.8; slam(e, far); } }
        if (d < K.rng && e.cd <= 0) {
          e.cd = K.cd * (0.85 + Math.random() * 0.3); e.e.atk = 0.55;
          if (!far) { U.tone('square', 180, 90, 0.12, 0.05); try { burst(t.p.x, t.p.y + 1.1, t.p.z, 0xaa1a10, 3, 0.25, 2); } catch (er) { } }
          hitTarget(e, t, K.dmg, 'engendro');
        }
      }
    } else if (e.wander) walk(e, e.wander[0], e.wander[1], K.sp * (e.st === 'noise' ? 0.95 : 0.5), dt, 2);
    else { e.vx *= 0.8; e.vz *= 0.8; e.spd = 0; }
    p.y = U.terr(p.x, p.z);
    ax = e.vx; az = e.vz;
    e.e.vx = e.vx; e.e.vz = e.vz;
    if (!far) {
      e.e.t += dt * (0.6 + e.spd * 0.28);
      try { animE(e.e, e.spd > 0.4 ? ax : 0, e.spd > 0.4 ? az : 0, dt, false); } catch (er) { }
      if (!K.human) { e.ashT -= dt; if (e.ashT <= 0) { e.ashT = 0.5 + Math.random() * 0.6; try { burst(p.x, p.y + 1.4 * K.sc, p.z, 0x3a2a44, 2, 0.9, 0.6); } catch (er2) { } } }
    }
  }
  function dracoTick(e, dt, far) {
    var K = e.K, p = e.p, D = e.D;
    e.thinkT -= dt; if (e.thinkT <= 0) { e.thinkT = far ? 0.8 : 0.3; think(e, TG); }
    e.cd -= dt; e.breathCd -= dt; e.chargeCd -= dt; e.screechCd -= dt; e.t += dt;
    var t = e.tgt;
    if (t && (t.id === 'P' ? !pAlive() : !(t.ref && t.ref.alive && t.ref.mode === 'ground'))) { e.tgt = t = null; }
    if (e.breath > 0) {   /* aliento de ceniza: cono de 14 m, 60° */
      e.breath -= dt; e.vx *= 0.7; e.vz *= 0.7; e.spd = 0;
      if (t) face(e, t.p.x, t.p.z, Math.min(1, dt * 3));
      var fx = Math.sin(e.g.rotation.y), fz = Math.cos(e.g.rotation.y), hx = p.x + fx * 2.6 * K.sc, hz = p.z + fz * 2.6 * K.sc;
      if (!far) try { for (var bi = 0; bi < 3; bi++) { var rr = 2 + Math.random() * 12; burst(hx + fx * rr + (Math.random() - 0.5) * rr * 0.6, p.y + 1.2 + Math.random(), hz + fz * rr + (Math.random() - 0.5) * rr * 0.6, Math.random() < 0.5 ? 0x5a4a66 : 0x2a2230, 2, 0.8, 1.5); } } catch (er) { }
      e.bTick = (e.bTick || 0) - dt;
      if (e.bTick <= 0) {
        e.bTick = 0.5;
        for (var i = 0; i < TG.length; i++) { var q = TG[i], dx = q.p.x - hx, dz = q.p.z - hz, dd = hyp(dx, dz); if (dd < 14 && dd > 0.1 && (dx * fx + dz * fz) / dd > 0.5) hitTarget(e, q, 8, 'ceniza'); }
      }
    } else if (e.charge > 0) {   /* embestida del acorazado */
      e.charge -= dt; var cx = Math.sin(e.g.rotation.y), cz = Math.cos(e.g.rotation.y);
      walk(e, p.x + cx * 6, p.z + cz * 6, K.sp * 2.4, dt, 0); e.g.rotation.y = Math.atan2(cx, cz);
      for (i = 0; i < TG.length; i++) { var q2 = TG[i]; if (!q2.hitC && hyp(q2.p.x - p.x, q2.p.z - p.z) < 2.6 * K.sc) { q2.hitC = 1; hitTarget(e, q2, 42, 'draco'); try { shake = Math.max(shake, q2.id === 'P' ? 1.4 : shake); } catch (er3) { } } }
      if (e.charge <= 0) for (i = 0; i < TG.length; i++) TG[i].hitC = 0;
    } else if (t) {
      var d = hyp(t.p.x - p.x, t.p.z - p.z), reach = 3.3 * K.sc;
      if (e.kind === 'ceniciento' && d < 13 && d > 4 && e.breathCd <= 0) { e.breath = 2.0; e.breathCd = 7 + Math.random() * 3; e.bTick = 0.3; roar(e, 1); }
      else if (e.kind === 'acorazado' && d > 9 && d < 26 && e.chargeCd <= 0) { face(e, t.p.x, t.p.z, 1); e.charge = 1.3; e.chargeCd = 9 + Math.random() * 4; roar(e, 1.2); }
      else if (e.kind === 'explorador' && e.screechCd <= 0 && d < 60) {   /* chillido: llama a los engendros cercanos */
        e.screechCd = 14 + Math.random() * 6; roar(e, 1.3); B.noiseAt(t.p.x, t.p.z, 120, e.id);
        for (i = 0; i < AU.ents.length; i++) { var o = AU.ents[i]; if (o !== e && o.alive && !o.isD && hyp(o.p.x - p.x, o.p.z - p.z) < 110) { o.tgt = t; o.st = 'hunt'; o.thinkT = 2; } }
      }
      if (d > reach * 0.85) walk(e, t.p.x, t.p.z, K.sp, dt, reach * 0.8); else { e.vx *= 0.6; e.vz *= 0.6; e.spd = 0; face(e, t.p.x, t.p.z, Math.min(1, dt * 5)); }
      if (d < reach && e.cd <= 0) { e.cd = 1.5 + Math.random() * 0.6; e.atk = 0.5; hitTarget(e, t, K.dmg, 'draco'); if (!far) U.tone('square', 140, 70, 0.18, 0.06); }
    } else if (e.wander) walk(e, e.wander[0], e.wander[1], K.sp * 0.45, dt, 3);
    p.y = U.terr(p.x, p.z);
    if (far) return;
    /* animación (patas, cola, mandíbula, cuello) como los dracos del capítulo X */
    var v = e.spd, ph = e.t * (2 + v * 0.9), kk = Math.min(1, v / 9);
    D.legs.forEach(function (l, li) { var off = [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5][li]; l[0].rotation.x = v > 0.4 ? Math.sin(ph + off) * (0.3 + kk * 0.4) : 0; l[1].rotation.x = v > 0.4 ? Math.max(0, Math.sin(ph + off + 1)) * (0.5 + kk * 0.3) : 0; });
    for (var ti = 0; ti < D.tail.length; ti++) D.tail[ti].rotation.y = Math.sin(e.t * 1.6 - ti * 0.6) * 0.18;
    e.atk = Math.max(0, e.atk - dt);
    if (e.atk > 0) { var qa = 1 - e.atk / 0.5; D.jaw.rotation.x = qa < 0.4 ? 0.7 * qa / 0.4 : 0.7 * (1 - (qa - 0.4) / 0.6); D.neck.rotation.x = -0.35 + Math.sin(qa * Math.PI) * 0.45; }
    else if (e.breath > 0) { D.jaw.rotation.x = 0.6; D.neck.rotation.x = -0.15; }
    else { D.jaw.rotation.x = Math.max(0, Math.sin(e.t * 0.7)) * 0.12; D.neck.rotation.x += (-0.35 - D.neck.rotation.x) * Math.min(1, dt * 4); }
    D.bd.position.y = 1.5 + Math.sin(ph * 2) * 0.05 * kk;
    e.ashT -= dt; if (e.ashT <= 0) { e.ashT = 0.35; try { burst(p.x, p.y + 2 * K.sc, p.z, 0x3a2a44, 2, 1, 0.8); } catch (er4) { } }
  }

  /* ---------------------------------------------------------------- daño y muerte de criaturas */
  function byId(id) { for (var i = 0; i < AU.ents.length; i++) if (AU.ents[i].id === id) return AU.ents[i]; return null; }
  AU.hurt = function (id, dmg, by, wid, head) {
    var e = byId(id); if (!e || !e.alive) return;
    if (e.st === 'emerge') dmg *= 0.5;
    if (head) dmg *= e.isD ? 1.4 : 1.6;
    if (e.K.armor && !head) dmg *= e.K.armor;
    /* bruto: la puerta para casi todo lo que viene de frente */
    if (e.K.shield) {
      var src = by === 'P' ? P.g.position : (B.byId(by) || {}).p;
      if (src) { var fx = Math.sin(e.g.rotation.y), fz = Math.cos(e.g.rotation.y), dx = src.x - e.p.x, dz = src.z - e.p.z, dl = hyp(dx, dz) || 1; if ((dx * fx + dz * fz) / dl > 0.45 && wid !== 'sword') { dmg *= 0.22; try { burst(e.p.x + fx * 0.6, e.p.y + 1.3 * e.K.sc, e.p.z + fz * 0.6, 0xd8c8a0, 3, 0.2, 3); U.tone('square', 1100, 700, 0.04, 0.02); } catch (er) { } } }
    }
    dmg = Math.min(dmg, Math.max(0, e.hp)); e.hp -= dmg; e.e && (e.e.flash = 0.08);
    try { burst(e.p.x, e.p.y + (e.isD ? 1.8 : 1.2) * e.K.sc, e.p.z, 0x3a1450, 3, 0.3, 2); } catch (er2) { }
    /* se vuelve contra quien lo hirió */
    if (by === 'P' && pAlive()) e.tgt = { ref: null, id: 'P', p: P.g.position, amber: L.amber() };
    else { var bb = B.byId(by); if (bb && bb.alive) e.tgt = { ref: bb, id: bb.id, p: bb.p, amber: bb.inv.amber || 0 }; }
    if (e.st === 'wander' || e.st === 'noise') e.st = 'hunt';
    if (by === 'P') try { BSM.stats.dmgDealt += dmg; } catch (er3) { }
    if (e.hp <= 0) killEnt(e, by);
  };
  function killEnt(e, by) {
    e.alive = false; e.dead = 0.01; e.mode = 'dead';
    if (e.isD) AU.stats.dKills++; else AU.stats.eKills++;
    var pts = e.K.pts || (e.isD ? 400 : e.kind === 'bruto' ? 120 : 60), art = e.K.art || (e.K.boss ? 'al ' : 'a un ');
    if (e.K.boss) AU.stats.bKills = (AU.stats.bKills || 0) + 1;
    if (by === 'P') { try { score += pts; } catch (er) { } U.feed('Abatiste ' + art + e.K.n + ' (+' + pts + ')'); U.tone('sine', 520, 780, 0.15, 0.05); }
    else { var bb = B.byId(by); if (bb) U.feed(bb.name + ' abatió ' + art + e.K.n); }
    /* botín: los dracos dejan ámbar (y a veces algo más); los engendros, a veces */
    var inv = A.newInv(); delete inv.weapons.sword;
    if (e.isD) { inv.amber = 2 + ((AU.rnd() * 2) | 0); if (AU.rnd() < 0.6) inv.arm.chaleco = { q: 'superior', dur: A.ARMOR.chaleco.dur.superior, max: A.ARMOR.chaleco.dur.superior }; if (AU.rnd() < 0.5) inv.heal.botiquin = 1; }
    else if (e.K.boss) {   /* mini boss: botín de oficial */
      try { var bi = A.rollContainer(AU.rnd, 'chest', 1, 'oficial'); for (var j = 0; j < bi.length; j++) A.pickItem(inv, bi[j]); } catch (er5) { }
      inv.arm.chaleco = { q: 'reliquia', dur: A.ARMOR.chaleco.dur.reliquia, max: A.ARMOR.chaleco.dur.reliquia }; inv.arm.casco = { q: 'superior', dur: A.ARMOR.casco.dur.superior, max: A.ARMOR.casco.dur.superior };
      inv.heal.botiquin = (inv.heal.botiquin || 0) + 2; inv.amber = 3 + ((AU.rnd() * 3) | 0);
      if (e.kind === 'coraza') { try { A.pickItem(inv, A.mkItem('weapon', 'lmg', 1, 'excepcional')); A.pickItem(inv, A.mkItem('ammo', 'mg', 120)); } catch (er7) { } }
    }
    else if (e.K.human) { if (AU.rnd() < 0.6) inv.ammo.rifle = 15; if (AU.rnd() < 0.35) inv.heal.venda = 1; if (AU.rnd() < 0.15) try { A.pickItem(inv, A.mkItem('weapon', 'rifle', 1, 'militar')); } catch (er8) { } }
    else { if (AU.rnd() < 0.18) inv.amber = 1; if (AU.rnd() < 0.2) inv.heal.venda = 1; if (e.kind === 'rastrero' && AU.rnd() < 0.5) inv.ammo.pistol = 12; }
    try { L.dropBag(e.p.x, e.p.z, inv, e); } catch (er2) { }
    try { if (AU.onKill) AU.onKill(e, by); } catch (er6) { }
    roar(e, 0.5);
    for (var i = 0; i < B.list.length; i++) { var b = B.list[i]; if (b.tgt && b.tgt.ref === e) { b.tgt = null; if (b.st === 'fight') b.st = 'idle'; } }
  }
  function deadTick(e, dt) {
    e.dead += dt;
    if (e.isD) { e.g.rotation.z = Math.min(1.4, e.dead * 1.6); }
    else e.g.rotation.x = -Math.min(1.5, e.dead * 3.2);
    if (e.dead > 5) e.p.y -= dt * 0.6;
    if (e.dead > 7.5 && !(e.bag && L.lootable(e) && e.dead < 60)) { try { burst(e.p.x, e.p.y + 0.6, e.p.z, 0x3a2a44, 6, 0.9, 1.5); } catch (er) { } return true; }
    return false;
  }

  /* ---------------------------------------------------------------- impactos del jugador contra criaturas */
  function segHit(ax, ay, az, bx, by, bz) {
    var best = null, bt = 2;
    for (var i = 0; i < AU.ents.length; i++) {
      var e = AU.ents[i]; if (!e.alive) continue;
      var sc = e.K.sc, cx = e.p.x, cz = e.p.z, rad = e.isD ? 1.25 * sc : 0.5 * sc, hgt = e.isD ? 2.6 * sc : 1.95 * sc;
      if (e.isD) { cx += Math.sin(e.g.rotation.y) * 0.6 * sc; cz += Math.cos(e.g.rotation.y) * 0.6 * sc; }
      var dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = 0;
      if (L2 > 1e-6) t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / L2));
      var qx = ax + dx * t, qz = az + dz * t, qy = ay + (by - ay) * t;
      if (hyp(qx - cx, qz - cz) < rad && qy > e.p.y && qy < e.p.y + hgt && t < bt) {
        var head = e.isD ? hyp(qx - (e.p.x + Math.sin(e.g.rotation.y) * 2.7 * sc), qz - (e.p.z + Math.cos(e.g.rotation.y) * 2.7 * sc)) < 0.9 * sc : qy > e.p.y + 1.55 * sc;
        bt = t; best = { e: e, head: head, x: qx, y: qy, z: qz };
      }
    }
    return best;
  }
  function scanBullets(dt) {
    for (var i = bullets.length - 1; i >= 0; i--) {
      var b = bullets[i], q = b.m.position, ax = b.q0x === undefined ? q.x - b.v.x * dt : b.q0x, ay = b.q0y === undefined ? q.y - b.v.y * dt : b.q0y, az = b.q0z === undefined ? q.z - b.v.z * dt : b.q0z;
      var h = segHit(ax, ay, az, q.x, q.y, q.z);
      if (h) {
        var wid = b.w || P.cur, def = A.WEAPONS[wid] || A.WEAPONS.rifle, d = hyp(h.x - P.g.position.x, h.z - P.g.position.z), wq = L.wq(wid);
        var dmg = def.pellets > 1 ? def.dmg * A.QUALITY[wq].dmgMul * Math.max(0.35, 1 - d / (def.range * 1.4)) : A.shotDamage({ wid: wid, dist: d, head: false, q: wq }).dmg;
        AU.hurt(h.e.id, dmg, 'P', wid, h.head);
        try { var cr = $('cr'); if (cr) { cr.classList.add(h.head ? 'head' : 'hit'); setTimeout(function () { cr.classList.remove('hit', 'head'); }, 120); } } catch (er) { }
        scene.remove(b.m); bullets.splice(i, 1);
      }
    }
  }
  /* sable/bayoneta y granadas del jugador también alcanzan a las criaturas */
  var HOOKED = false;
  function hookB() {
    if (HOOKED) return; HOOKED = true;
    var _m = B.meleeP;
    B.meleeP = function (range, arcCos, dmg, fx, fz) {
      var n = _m.apply(this, arguments);
      if (!AU.on) return n;
      var pp = P.g.position;
      for (var i = 0; i < AU.ents.length; i++) {
        var e = AU.ents[i]; if (!e.alive) continue;
        var dx = e.p.x - pp.x, dz = e.p.z - pp.z, d = hyp(dx, dz), rr = range + (e.isD ? 1.3 * e.K.sc : 0.3);
        if (d < rr && d > 0.01 && (dx * fx + dz * fz) / d > arcCos - 0.15) { AU.hurt(e.id, dmg, 'P', 'sword', false); n++; }
      }
      return n;
    };
    var _b = B.blast;
    B.blast = function (x, z, r, pw, by) {
      _b.apply(this, arguments);
      if (!AU.on) return;
      for (var i = 0; i < AU.ents.length; i++) { var e = AU.ents[i]; if (!e.alive) continue; var d = hyp(e.p.x - x, e.p.z - z); if (d < r + (e.isD ? 1.5 : 0)) AU.hurt(e.id, pw * (1 - d / (r + 1.5) * 0.6), by || 'P', 'granada', false); }
    };
  }

  /* ================================================================= aparición */
  function freeSite(wx, wz, r0, r1) {
    for (var k = 0; k < 16; k++) { var a = AU.rnd() * 6.283, r = r0 + AU.rnd() * (r1 - r0), x = wx + Math.cos(a) * r, z = wz + Math.sin(a) * r; if (!U.blocked(x, z, 1) && U.landOK(x, z)) return [x, z]; }
    return null;
  }
  function phase() { var F = window.BSFR; return F && F.on ? F.ph : Math.min(5, Math.floor(BSM.t / 90)); }
  function pickKind(ph) {
    var r = AU.rnd();
    if (ph >= 2 && r < 0.14) return 'bruto';
    if (ph >= 1 && r < 0.38) return 'rastrero';
    return r < 0.68 ? 'trasgo' : 'orco';
  }
  function insideF(x, z, m) { var F = window.BSFR; return !F || !F.on || F.inside(x, z, m || 0); }
  function focusPoint() {
    var T = targets(); if (!T.length) return null;
    var useP = T[0].id === 'P' && AU.rnd() < 0.55;
    /* el ámbar atrae: preferir portadores */
    var best = useP ? T[0] : T[(AU.rnd() * T.length) | 0];
    for (var i = 0; i < T.length; i++) if (T[i].amber > (best.amber || 0) && AU.rnd() < 0.5) best = T[i];
    return best;
  }
  function spawnWave() {
    var alive = 0, i; for (i = 0; i < AU.ents.length; i++) if (AU.ents[i].alive && !AU.ents[i].isD) alive++;
    var ph = phase(), cap = Math.min(CAP_E, 6 + ph * 2);
    if (alive >= cap) return;
    var f = focusPoint(); if (!f) return;
    /* alcantarilla a 30–120 m del foco, dentro de la Fractura, fuera de la vista inmediata */
    var cand = [], cp = cam.position;
    for (i = 0; i < AU.sewers.length; i++) { var s = AU.sewers[i], d = hyp(s.x - f.p.x, s.z - f.p.z); if (d > 30 && d < 120 && hyp(s.x - cp.x, s.z - cp.z) > 22 && insideF(s.x, s.z, 4) && now() - s.last > 12) cand.push(s); }
    var n = Math.min(cap - alive, 2 + ((AU.rnd() * 2.6) | 0) + (ph >= 3 ? 1 : 0));
    if (cand.length) {
      var sw = cand[(AU.rnd() * cand.length) | 0]; sw.last = now();
      for (i = 0; i < n; i++) { var k = pickKind(ph); var e = spawnEng(k, sw.x + (AU.rnd() - 0.5) * 1.4, sw.z + (AU.rnd() - 0.5) * 1.4, true); if (e) { e.em += i * 0.6; e.tgt = f; } }
      try { burst(sw.x, sw.y + 0.3, sw.z, 0x4a2a5a, 10, 0.9, 3); } catch (er) { }
      var dd = hyp(sw.x - cp.x, sw.z - cp.z); if (dd < 90) { U.tone('sawtooth', 90, 40, 1.2, 0.05 * (1 - dd / 90)); }
      B.noiseAt(sw.x, sw.z, 40, 'E');
    } else {
      /* sin alcantarilla cerca: salen de la ceniza, en campo abierto */
      var fs = freeSite(f.p.x, f.p.z, 45, 90); if (!fs || !insideF(fs[0], fs[1], 4)) return;
      for (i = 0; i < Math.max(1, n - 1); i++) { var e2 = spawnEng(pickKind(ph) === 'rastrero' ? 'trasgo' : pickKind(ph), fs[0] + (AU.rnd() - 0.5) * 3, fs[1] + (AU.rnd() - 0.5) * 3, true); if (e2) e2.tgt = f; }
    }
  }
  function spawnDracoWave() {
    var ph = phase(), alive = 0, i; for (i = 0; i < AU.ents.length; i++) if (AU.ents[i].alive && AU.ents[i].isD) alive++;
    if (ph < 1 || alive >= Math.min(CAP_D, 1 + Math.floor(ph / 2))) return;
    var f = focusPoint(); if (!f) return;
    var kinds = ['explorador']; if (ph >= 2) kinds.push('ceniciento'); if (ph >= 3) kinds.push('acorazado');
    var k = kinds[(AU.rnd() * kinds.length) | 0];
    /* los dracos salen del muro violeta, del lado del foco */
    var F = window.BSFR, cx = U.X + (F && F.on ? F.cur.cx : B.zone.cx), cz = F && F.on ? F.cur.cz : B.zone.cz, r = F && F.on ? F.cur.r : B.zone.r;
    var dx = f.p.x - cx, dz = f.p.z - cz, dl = hyp(dx, dz) || 1, rr = Math.max(10, Math.min(r - 6, dl + 70));
    var sx = cx + dx / dl * rr, sz = cz + dz / dl * rr, fs = freeSite(sx, sz, 0, 14) || freeSite(f.p.x, f.p.z, 60, 100);
    if (!fs) return;
    var e = spawnDraco(k, fs[0], fs[1]); if (e) { e.tgt = f; U.feed('⚠ Un ' + e.K.n + ' salió de la Fractura'); }
  }

  /* ================================================================= resurgimiento */
  AU.playerDown = function (by, w) {
    if (AU.lite) return false;
    if (!AU.on || !AU.canRespawn()) return false;
    var m = BSM.match, res = A.registerDown(m, 'P', by && m.ents[by] ? by : null, w, BSM.t);
    if (res) U.feed(res.text);
    var pp = P.g.position, inv = L.pinv();
    try { L.dropBag(pp.x, pp.z, inv, { name: 'tus cosas' }); } catch (e) { }
    AU.tags.push(mkTag(pp.x, pp.z, 'P', 'Vos'));
    L.endPlayer(); L.startPlayer();
    AU.stats.pDowns++;
    BSM.phase = 'resp'; P.hp = 100; P.inv = 9999; P.g.visible = false; P.vy = 0;
    try { firing = false; var tc = $('tc'); if (tc) tc.style.display = 'none'; } catch (e2) { }
    AU.pResp = { t: 0, T: AU.respT(), x: pp.x, y: pp.y, z: pp.z, by: by };
    U.say('Caíste. Tu placa queda en el suelo · el zepelín vuelve en ' + AU.pResp.T + ' s', 3);
    return true;
  };
  AU.botDown = function (bot, by, wid) {
    if (AU.lite) return false;
    if (!AU.on || !AU.canRespawn()) return false;
    var m = BSM.match, res = A.registerDown(m, bot.id, by === 'P' ? 'P' : (m.ents[by] ? by : null), wid, BSM.t);
    if (!res) return false;
    U.feed(res.text);
    B.onDeath(bot);
    try { L.dropBag(bot.p.x, bot.p.z, bot.inv, bot); } catch (e) { }
    AU.tags.push(mkTag(bot.p.x, bot.p.z, bot.id, bot.name));
    var kb = B.byId(by); if (kb) kb.kills++;
    if (by === 'P') { try { score += 60; U.tone('sine', 660, 880, 0.12, 0.06); } catch (e2) { } }
    AU.wait.push({ bot: bot, t: RESP_BASE + AU.rnd() * 8 });
    AU.stats.bDowns++;
    return true;
  };
  function reviveBot(bot) {
    var k = B.corpses.indexOf(bot); if (k >= 0) B.corpses.splice(k, 1);
    bot.bag = null;     /* la bolsa queda en el suelo (se puede saquear) pero ya no está atada al cuerpo que resurge */
    if (!bot.g.parent) scene.add(bot.g);
    bot.alive = true; bot.hp = A.START_HP; bot.inv = A.newInv(); bot.cur = 'sword'; bot.st = 'fall'; bot.tgt = null; bot.loot = null; bot.heard = null; bot.path = null; bot.coverP = null; bot.healT = 0; bot.reloadT = 0;
    try { B.hold(bot, 'sword'); } catch (e) { }
    bot.g.rotation.set(0, 0, 0); bot.g.visible = true; bot.n.act = 'idle';
    /* cae del zepelín si está pasando; si no, desde lo alto sobre la zona */
    var F = window.BSFR, cx = U.X + (F && F.on ? F.next.cx : B.zone.cx), cz = F && F.on ? F.next.cz : B.zone.cz, rr = F && F.on ? Math.max(20, F.next.r * 0.8) : 200;
    var a = AU.rnd() * 6.283, dr = Math.sqrt(AU.rnd()) * rr, dx = cx + Math.cos(a) * dr, dz = cz + Math.sin(a) * dr;
    var sp = Z.deckPos ? Z.deckPos() : null, x0 = sp ? sp.x : dx + (AU.rnd() - 0.5) * 60, y0 = sp ? sp.y : 300, z0 = sp ? sp.z : dz + (AU.rnd() - 0.5) * 60;
    bot.dest = { x: dx, z: dz, name: '' };
    bot.fall = { x: x0, y: y0, z: z0, vx: 0, vy: 0, vz: 0, open: false, inflation: 0, phaseTime: 0, seed: AU.rnd() * 6, landed: false, openAlt: 70 + AU.rnd() * 40 };
    bot.mode = 'fall';
    var u = bot.n.u; try { u.aR.rotation.z = -1.3; u.aL.rotation.z = 1.3; } catch (e2) { }
    var me = BSM.match.ents[bot.id]; if (me) me.respawns = (me.respawns || 0) + 1;
    AU.stats.respawns++;
  }
  function respawnPlayer() {
    var F = window.BSFR, c = F && F.on ? [F.next.cx, F.next.cz] : [B.zone.cx, B.zone.cz];
    P.hp = 100; P.inv = 0; P.vy = 0;
    BSM.phase = 'board'; BSM.lastHit = null;
    try { var tc = $('tc'); if (tc) tc.style.display = 'block'; } catch (e) { }
    Z.redeploy(AU.rnd, c);
    AU.pResp = null; AU.stats.respawns++;
    U.say('RESURGIMIENTO · el zepelín pasa sobre ' + (U.geo().name || 'la ciudad') + ' · ¡SALTÁ!', 2.6);
  }
  function respTick(dt) {
    /* jugador caído: cámara que se eleva sobre la placa */
    if (AU.pResp) {
      var R = AU.pResp; R.t += dt;
      var k = Math.min(1, R.t / 3);
      try {
        for (var kk in keys) keys[kk] = false; try { if (typeof tmOn !== 'undefined' && tmOn) { tm.x = 0; tm.y = 0; } } catch (et) { }
        cam.position.set(R.x + 3, R.y + 3 + k * 9 + R.t * 0.4, R.z + 5 + k * 4); cam.lookAt(R.x, R.y + 0.3, R.z);
        P.hp = 100; P.inv = 9999; P.g.visible = false;
      } catch (e) { }
      if (R.t >= R.T) respawnPlayer();
    }
    for (var i = AU.wait.length - 1; i >= 0; i--) { var w = AU.wait[i]; w.t -= dt; if (w.t <= 0) { AU.wait.splice(i, 1); reviveBot(w.bot); } }
    /* en cuanto se cierra el resurgimiento, avisar por megáfono */
    if (!AU.closedSaid && !AU.canRespawn()) { AU.closedSaid = true; try { BSFR.announce('RESURGIMIENTO CLAUSURADO · EL ZEPELÍN NO VOLVERÁ · LOS CAÍDOS QUEDAN DONDE CAEN'); } catch (e2) { } }
  }

  /* ================================================================= USAR: placas y radios */
  function nearest(list, x, z, r, f) { var best = null, bd = r; for (var i = 0; i < list.length; i++) { var o = list[i]; if (f && !f(o)) continue; var d = hyp(o.x - x, o.z - z); if (d < bd) { bd = d; best = o; } } return best; }
  AU.use = function () {
    if (AU.lite) return false;
    if (!AU.on || !BSM.groundOK()) return false;
    var pp = P.g.position, tg = nearest(AU.tags, pp.x, pp.z, 2.2);
    if (tg) {
      scene.remove(tg.g); AU.tags.splice(AU.tags.indexOf(tg), 1); AU.stats.tags++;
      var pts = tg.owner === 'P' ? 250 : 100; try { score += pts; } catch (e) { }
      U.feed(tg.owner === 'P' ? 'Recuperaste tu placa (+' + pts + ')' : 'Placa de ' + tg.name + ' recogida (+' + pts + ')'); U.tone('sine', 700, 1050, 0.2, 0.05);
      return true;
    }
    var rd = nearest(AU.radios, pp.x, pp.z, 2.8);
    if (rd) {
      if (rd.used) { U.say('Esta estación ya transmitió tu posición.', 1.4); return true; }
      if (!AU.canRespawn()) { U.say('Sólo estática: el resurgimiento está clausurado.', 1.6); return true; }
      rd.used = true; AU.radioCut = Math.min(RESP_BASE - RESP_MIN, AU.radioCut + RADIO_CUT); AU.stats.radios++;
      U.feed('📻 ' + rd.name + ': posición transmitida · resurgimiento ' + AU.respT() + ' s');
      U.tone('square', 1200, 1250, 0.4, 0.03); try { nz18(0.01, 0.8, 'bandpass', 1800, 2400, 0.05); } catch (e2) { }
      B.noiseAt(rd.x, rd.z, 150, 'P');   /* la radio se oye: atrae engendros y rivales */
      return true;
    }
    return false;
  };
  function hintTick() {
    var pp = P.g.position, h = '';
    if (BSM.groundOK()) {
      var tg = nearest(AU.tags, pp.x, pp.z, 2.2), rd = tg ? null : nearest(AU.radios, pp.x, pp.z, 2.8);
      if (tg) h = '[E] recoger la placa ' + (tg.owner === 'P' ? 'tuya' : 'de ' + tg.name);
      else if (rd) h = rd.used ? 'Estación de radio · ya transmitida' : AU.canRespawn() ? '[E] TRANSMITIR · resurgimiento −' + RADIO_CUT + ' s (hace ruido)' : 'Estación de radio · sólo estática';
    }
    L.extraHint = h;
  }

  /* ================================================================= ciclo */
  AU.start = function (cfg, rnd) {
    AU.end(true);
    AU.on = true; AU.lite = !!(cfg && cfg.lite); AU.cfg = cfg; AU.rnd = rnd || Math.random; AU.radioCut = 0; AU.spT = 35; AU.dT = 95; AU.closedSaid = false; AU.pResp = null; AU.nid = 0;
    AU.stats = { spawned: 0, eKills: 0, dKills: 0, pDowns: 0, bDowns: 0, respawns: 0, tags: 0, radios: 0, eDmgP: 0, eDmgB: 0 };
    B.extra = AU.ents;
    hookB();
    /* modo liviano (Black Sky): solo las criaturas/guardias que otro módulo pida (extracción custodiada) */
    if (AU.lite) { L.mapExtra = mapExtra; hookMM(); return; }
    var br = U.map().br, zs = br.zones.slice(), X = U.X, i;
    /* alcantarillas: 2–3 por zona + algunas sueltas */
    for (i = 0; i < zs.length; i++) {
      var z = zs[i], n = 2 + (z.r > 50 ? 1 : 0);
      for (var k = 0; k < n; k++) { var fs = freeSite(X + z.cx, z.cz, z.r * 0.2, z.r * 0.95); if (fs) AU.sewers.push(mkSewer(fs[0], fs[1])); }
    }
    /* estaciones de radio: 4, en zonas distintas */
    zs.sort(function () { return AU.rnd() - 0.5; });
    var NM = ['Estación Ámbar', 'Estación Cuervo', 'Estación Faro', 'Estación Yunque', 'Estación Sauce'];
    for (i = 0; i < zs.length && AU.radios.length < 4; i++) { var f2 = freeSite(X + zs[i].cx, zs[i].cz, 4, zs[i].r * 0.6); if (f2) AU.radios.push(mkRadio(f2[0], f2[1], NM[AU.radios.length] + ' · ' + (zs[i].short || zs[i].name))); }
    U.navDirty();
    L.mapExtra = mapExtra; L.invExtra = invExtra; hookMM();
    try { Z.objText = 'BLACK AUFERSTEHUNG · SALTÁ sobre ' + (U.geo().name || 'la ciudad'); } catch (e) { }
  };
  AU.tick = function (dt) {
    if (!AU.on) return;
    var cp = cam.position, i;
    TG = targets();
    if (BSM.phase !== 'over' && !AU.lite) {
      AU.spT -= dt; if (AU.spT <= 0) { AU.spT = Math.max(14, 30 - phase() * 3) + AU.rnd() * 10; if (BSM.t > 40) spawnWave(); }
      AU.dT -= dt; if (AU.dT <= 0) { AU.dT = Math.max(45, 90 - phase() * 8) + AU.rnd() * 30; spawnDracoWave(); }
    }
    for (i = AU.ents.length - 1; i >= 0; i--) {
      var e = AU.ents[i];
      if (!e.alive) { if (deadTick(e, dt)) { scene.remove(e.g); AU.ents.splice(i, 1); } continue; }
      var dc = hyp(e.p.x - cp.x, e.p.z - cp.z), far = dc > 140;
      e.g.visible = dc < 260;
      if (far) { e.acc = (e.acc || 0) + dt; if (e.acc < 0.25) continue; var sdt = Math.min(0.5, e.acc); e.acc = 0; if (e.isD) dracoTick(e, sdt, true); else engTick(e, sdt, true); }
      else if (e.isD) dracoTick(e, dt, false); else engTick(e, dt, false);
    }
    scanBullets(dt);
    if (!AU.lite) { respTick(dt); hintTick(); }
    /* placas y radios: brillo */
    var tt = now();
    for (i = 0; i < AU.tags.length; i++) { var tg = AU.tags[i]; tg.halo.scale.setScalar(1 + Math.sin(tt * 4 + i) * 0.25); }
    for (i = 0; i < AU.radios.length; i++) { var rd = AU.radios[i]; rd.lamp.visible = rd.used ? true : Math.sin(tt * 5 + i) > 0; }
    for (i = 0; i < AU.sewers.length; i++) { var s = AU.sewers[i]; s.glow.material = tt - s.last < 6 ? bas(0xc060ff, 0.6) : bas(0x7a30c0, 0.35); }
  };
  AU.end = function (soft) {
    for (var i = 0; i < AU.ents.length; i++) try { scene.remove(AU.ents[i].g); } catch (e) { }
    for (i = 0; i < AU.sewers.length; i++) try { scene.remove(AU.sewers[i].g); } catch (e2) { }
    for (i = 0; i < AU.radios.length; i++) { try { scene.remove(AU.radios[i].g); var k = obstB.indexOf(AU.radios[i].ob); if (k >= 0) obstB.splice(k, 1); } catch (e3) { } }
    for (i = 0; i < AU.tags.length; i++) try { scene.remove(AU.tags[i].g); } catch (e4) { }
    AU.ents.length = 0; AU.sewers.length = 0; AU.radios.length = 0; AU.tags.length = 0; AU.wait.length = 0; AU.pResp = null;
    try { B.extra = []; } catch (e5) { }
    if (L.mapExtra === mapExtra) L.mapExtra = null; if (L.invExtra === invExtra) L.invExtra = null; L.extraHint = '';
    if (!soft) { AU.on = false; U.navDirty(); }
  };

  /* ================================================================= HUD, mapa y resultado */
  AU.hud = function () {
    if (AU.lite) return '';
    var n = 0, d = 0; for (var i = 0; i < AU.ents.length; i++) if (AU.ents[i].alive) { if (AU.ents[i].isD) d++; else n++; }
    var c = AU.canRespawn();
    return '<br><span style="font-size:12px;color:' + (c ? '#9ad0ff' : '#ff9a8a') + '">RESURGIMIENTO ' + (c ? AU.respT() + ' s' : 'CLAUSURADO') + '</span><br><span style="font-size:12px;color:#c890ff">ENGENDROS ' + n + (d ? ' · DRACOS ' + d : '') + '</span>';
  };
  AU.waitText = function () { if (!AU.pResp) return ''; return 'RESURGIMIENTO EN ' + Math.max(0, Math.ceil(AU.pResp.T - AU.pResp.t)) + ' s' + (AU.radioCut ? ' · radio −' + AU.radioCut + ' s' : '') + ' · tu placa quedó en el suelo'; };
  AU.resultRows = function () {
    if (AU.lite) return AU.stats.eKills - (AU.stats.bKills || 0) > 0 ? '<tr><td>Guardias abatidos</td><td>' + (AU.stats.eKills - (AU.stats.bKills || 0)) + '</td></tr>' : '';
    var s = AU.stats, e = BSM.match && BSM.match.ents.P;
    return '<tr><td>Derribos sufridos</td><td>' + ((e && e.downs) || 0) + '</td></tr><tr><td>Engendros abatidos</td><td>' + s.eKills + '</td></tr><tr><td>Dracos abatidos</td><td>' + s.dKills + '</td></tr><tr><td>Placas recogidas</td><td>' + s.tags + '</td></tr><tr><td>Radios transmitidas</td><td>' + s.radios + '</td></tr>';
  };
  /* alcantarillas: aro violeta (más vivo si escupió engendros hace poco) */
  function sewerMark(c, x, y, rr, hot) {
    c.fillStyle = hot ? '#d070ff' : '#5a2a80'; c.strokeStyle = hot ? '#fff' : '#c8a0f0'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(x, y, rr, 0, 6.283); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x - rr * .6, y); c.lineTo(x + rr * .6, y); c.moveTo(x, y - rr * .6); c.lineTo(x, y + rr * .6); c.stroke();
  }
  /* minimapa redondo (mm27): alcantarillas y radios cercanas, en la misma proyección girada del motor */
  function mmOverlay() {
    var c = document.getElementById('mm27'); if (!c || c.style.display === 'none') return;
    /* misma proyección que hud_compass_vgai (RA 50 m, rumbo = -yaw) */
    var x = c.getContext('2d'), W = 300, C = W / 2, RA = 50, sc = C / RA, pp = P.g.position, hd = -yaw;
    var rx = Math.cos(hd), rz = Math.sin(hd), fx = Math.sin(hd), fz = -Math.cos(hd), tt = now(), i;
    var mp = function (wx, wz) { var dx = wx - pp.x, dz = wz - pp.z; return [C + sc * (rx * dx + rz * dz), C - sc * (fx * dx + fz * dz)]; };
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.beginPath(); x.arc(C, C, C - 4, 0, 6.283); x.clip();
    for (i = 0; i < AU.sewers.length; i++) { var sw = AU.sewers[i]; if (hyp(sw.x - pp.x, sw.z - pp.z) > RA + 4) continue; var q = mp(sw.x, sw.z); sewerMark(x, q[0], q[1], 7, tt - sw.last < 6); }
    for (i = 0; i < AU.radios.length; i++) { var rd = AU.radios[i]; if (hyp(rd.x - pp.x, rd.z - pp.z) > RA + 4) continue; var q2 = mp(rd.x, rd.z); x.fillStyle = rd.used ? '#777' : '#2a6ad0'; x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.fillRect(q2[0] - 6, q2[1] - 6, 12, 12); x.strokeRect(q2[0] - 6, q2[1] - 6, 12, 12); }
    x.restore();
  }
  /* se engancha al iniciar (el HUD vGAI reemplaza mm27 al cargar la página) */
  function hookMM() {
    if (typeof window.mm27 !== 'function' || window.mm27.__au) return;
    var o = window.mm27, w = function (dt) { var r = o.apply(this, arguments); if (AU.on) { try { mmOverlay(); } catch (e) { } } return r; };
    w.__au = 1; w._vgai = o._vgai; w._cq = o._cq; window.mm27 = w;
  }
  function mapExtra(c, X, Y) {
    var i, tt = now();
    for (i = 0; i < AU.sewers.length; i++) { var sw = AU.sewers[i]; sewerMark(c, X(sw.x - U.X), Y(sw.z), 3.2, tt - sw.last < 6); }
    for (i = 0; i < AU.radios.length; i++) { var r = AU.radios[i]; c.fillStyle = r.used ? '#777' : '#2a6ad0'; c.fillRect(X(r.x - U.X) - 3, Y(r.z) - 3, 6, 6); }
    for (i = 0; i < AU.tags.length; i++) { var t = AU.tags[i]; if (t.owner !== 'P') continue; c.fillStyle = '#ffd040'; c.beginPath(); c.arc(X(t.x - U.X), Y(t.z), 4, 0, 6.283); c.fill(); }
    var pp = P.g.position;
    for (i = 0; i < AU.ents.length; i++) { var e = AU.ents[i]; if (!e.alive || !e.isD || hyp(e.p.x - pp.x, e.p.z - pp.z) > 140) continue; c.fillStyle = '#c02020'; c.beginPath(); c.moveTo(X(e.p.x - U.X), Y(e.p.z) - 5); c.lineTo(X(e.p.x - U.X) + 4, Y(e.p.z) + 3); c.lineTo(X(e.p.x - U.X) - 4, Y(e.p.z) + 3); c.fill(); }
  }
  function invExtra() {
    return '<h3>RESURGIMIENTO</h3><div class="r"><span>' + (AU.canRespawn() ? 'Activo · espera ' + AU.respT() + ' s' : 'Clausurado desde la fase IV') + ' <small>· radios usadas ' + AU.stats.radios + '/' + AU.radios.length + ' (cuadros azules en el mapa) · tu placa en amarillo · alcantarillas: aros violetas (brillan si escupieron engendros)</small></span></div>';
  }
  AU.report = function () {
    var e = 0, d = 0; for (var i = 0; i < AU.ents.length; i++) if (AU.ents[i].alive) { if (AU.ents[i].isD) d++; else e++; }
    return { on: AU.on, eng: e, dracos: d, sewers: AU.sewers.length, radios: AU.radios.length, tags: AU.tags.length, wait: AU.wait.length, resp: AU.pResp ? +(AU.pResp.T - AU.pResp.t).toFixed(1) : null, can: AU.canRespawn(), stats: AU.stats };
  };
  /* custodia: guardias y mini bosses atados a un puesto (extracción) */
  AU.spawnGuard = function (kind, wx, wz, home) {
    var e = DRACO[kind] ? spawnDraco(kind, wx, wz) : spawnEng(kind, wx, wz, false);
    if (e) { e.home = home || { x: wx, z: wz, r: 12 }; e.st = 'guard'; e.g.rotation.y = AU.rnd() * 6.283; }
    return e;
  };
  AU.alive = function (f) { var n = 0; for (var i = 0; i < AU.ents.length; i++) if (AU.ents[i].alive && (!f || f(AU.ents[i]))) n++; return n; };
  /* para pruebas */
  AU.spawnTest = function (kind, dist) {
    var pp = P.g.position, a = yaw, x = pp.x - Math.sin(a) * (dist || 14), z = pp.z - Math.cos(a) * (dist || 14);
    return DRACO[kind] ? spawnDraco(kind, x, z) : spawnEng(kind || 'orco', x, z, true);
  };
})();
