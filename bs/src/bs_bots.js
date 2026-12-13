/* =============================================================================
   Aethrion · Operation Black Sky — bs_bots.js · BOTS INDIVIDUALES (todos contra todos)
   Cada bot es un soldado con uniforme al azar entre TODOS los modelos existentes:
     veyrn32 (rifle assault gren mg officer eng crew scout naval storm knight) · volsk32 (rifle mg officer medic sapper
     mortar observer cav winter r11 r12 r12off frust pilot) · tropas EIS50 (todos los roles) · 'jedive' (human() de v15) ·
     reclutas de campamento (npc11 + mkSoldier).
   IA escalonada por distancia a la cámara:
     tier 0 (< 75 m)  completa: piensa cada ~0,2 s, animación, trazadoras y sonido;
     tier 1 (< 180 m) piensa cada ~0,5 s, animación cada 2 cuadros;
     tier 2 (resto)   piensa cada ~1,3 s, pasos agregados (≥ 0,3 s), sin animación ni trazadoras (el combate se resuelve igual).
   Percepción: vista (cono + LOS barata sobre NV) y oído (eventos de ruido por arma). Memoria del último punto visto.
   Navegación: steer() del juego (evita obstáculos, detecta atasco) + A* de X21IA.plan para rodeos + anti-trabado con
   teletransporte SÓLO fuera de cámara. El daño, la muerte y el botín los resuelve BSAUTH vía BSM.
   ============================================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.BSBOT) return;
  var A = window.BSAUTH, U = window.BSU, L = window.BSLOOT, hyp = Math.hypot;
  var B = window.BSBOT = {
    list: [], noise: [], on: false, corpses: [], frame: 0, losLeft: 0, planLeft: 0,
    stats: { shots: 0, hits: 0, botKills: 0, plans: 0, planFail: 0, tele: 0, stuck: 0, thinks: 0, melee: 0, heals: 0, loots: 0, hear: 0, cover: 0 },
    perf: { sum: 0, max: 0, n: 0 }, zone: { cx: 0, cz: -290, r: 560 },
    extra: []      /* otros blancos para los bots (engendros y dracos de Black Auferstehung): {id,p,alive,mode:'ground',spd} */
  };

  var NAMES1 = ['Brandt', 'Hallmann', 'Stein', 'Vogt', 'Lenk', 'Merten', 'Auer', 'Brenner', 'Dorn', 'Ehlert', 'Fink', 'Gerlach', 'Kühn', 'Marek', 'Nowak', 'Ostermann', 'Lutz', 'Koller', 'Rask', 'Drovna', 'Sokol', 'Orlov', 'Petrov', 'Varga', 'Halvard', 'Isk', 'Tormund', 'Wessel', 'Ravn', 'Kessler', 'Maren', 'Dolan', 'Quill', 'Ferro', 'Salk', 'Ybarra'];
  var RANK = { veyrn: ['Marinero', 'Cabo', 'Sargento'], volsk: ['Ryadovoy', 'Sapper', 'Yefreytor'], eis: ['Gefreiter', 'Jäger', 'Unteroffizier'], base: ['Mercenario', 'Desertor', 'Saqueador'] };
  var COATS = [0x5a6068, 0x4e5a4a, 0x6a5a48, 0x4a4e58, 0x5c5646, 0x3e4a52, 0x6b6a58];

  /* ---------------------------------------------------------------- catálogo de uniformes */
  var CAT = null;
  function catalog() {
    if (CAT) return CAT;
    CAT = [];
    var kE = (window.LIB32 && LIB32.kindsE) || ['rifle', 'naval'], kV = (window.LIB32 && LIB32.kindsV) || ['rifle'], roles = [];
    try { roles = Object.keys(EIS50.mod.tropas.ROLES); } catch (e) { }
    kE.forEach(function (k) { CAT.push({ fac: 'veyrn', kind: k, w: k === 'naval' ? 2.4 : 1 }); });
    kV.forEach(function (k) { CAT.push({ fac: 'volsk', kind: k, w: 1 }); });
    roles.forEach(function (r) { if (r !== 'verwundet') CAT.push({ fac: 'eis', kind: r, w: 0.8 }); });
    CAT.push({ fac: 'base', kind: 'jedive', w: 1.4 }, { fac: 'base', kind: 'recluta', w: 1.2 });
    return CAT;
  }
  B.catalog = catalog;
  var FW = { veyrn: 0.30, volsk: 0.28, eis: 0.30, base: 0.12 };
  function pickCat(rnd) {
    var c = catalog(), f = rnd(), fac = 'veyrn', acc = 0, k;
    for (k in FW) { acc += FW[k]; if (f <= acc) { fac = k; break; } }
    var sub = c.filter(function (x) { return x.fac === fac; }), t = 0, i; for (i = 0; i < sub.length; i++) t += sub[i].w;
    var r = rnd() * t; for (i = 0; i < sub.length; i++) { r -= sub[i].w; if (r <= 0) return sub[i]; } return sub[0];
  }
  function detach(n) { try { var i = NPC11.indexOf(n); if (i >= 0) NPC11.splice(i, 1); } catch (e) { } n.lv = -1; return n; }
  function makeModel(c, x, z, name, rnd) {
    var n = null, coat = COATS[(rnd() * COATS.length) | 0];
    try {
      if (c.fac === 'veyrn') { n = npc11(x, z, { name: name, coat: coat, hat: 'helm', hatC: 0x2c3032, face: (rnd() * 5) | 0, f: rnd() * 6.28 }); veyrn32(n, c.kind, {}); }
      else if (c.fac === 'volsk') { n = npc11(x, z, { name: name, coat: 0x5c6878, hat: 'helm', hatC: 0x4a4a32, face: (rnd() * 5) | 0, f: rnd() * 6.28 }); volsk32(n, c.kind, {}); }
      else if (c.fac === 'eis') { n = EIS50.mod.tropas.make(c.kind, { x: x, z: z, name: name, ry: rnd() * 6.28 }); }
      else if (c.kind === 'jedive') {
        var g = human(0xd8c9a0, 0x8a7a55, 0xb03030); g.position.set(x, 0, z); scene.add(g);
        n = { g: g, u: g.userData, act: 'idle', t: rnd() * 9, f: 0, name: name, vx: 0, vz: 0, tgt: null, lv: -1 };
      } else n = npc11(x, z, { name: name, coat: coat, hat: 'cap', face: (rnd() * 5) | 0, f: rnd() * 6.28 });
    } catch (e) { n = null; B.stats.mkErr = (B.stats.mkErr || 0) + 1; B.stats.lastErr = c.fac + ':' + c.kind + ' ' + (e && e.message); }
    if (!n) { n = npc11(x, z, { name: name, coat: coat, hat: 'cap', f: 0 }); c = { fac: 'base', kind: 'recluta' }; }
    detach(n); n.u = n.u || n.g.userData; n.vx = n.vx || 0; n.vz = n.vz || 0; n.act = 'idle'; n.hp = 100;
    return n;
  }

  /* armas en mano */
  function wmesh(model) {
    try {
      if (model === 'sword') { var s = mkSword(); s.scale.setScalar(0.8); return s; }
      if (model === 'pistol') return mkC10();
      if (model === 'shotgun') return mkShotgun();
      return wp8(model);
    } catch (e) { return null; }
  }
  function hold(bot, wid) {
    var def = A.WEAPONS[wid], u = bot.n.u; if (!def || !u || !u.mR) return;
    if (!bot.wm) { bot.wm = {}; while (u.mR.children.length) u.mR.remove(u.mR.children[0]); }
    for (var k in bot.wm) if (bot.wm[k]) bot.wm[k].visible = false;
    var m = bot.wm[def.model];
    if (m === undefined) { m = bot.wm[def.model] = wmesh(def.model); if (m) u.mR.add(m); }
    if (m) m.visible = true;
    bot.held = wid;
  }

  /* ---------------------------------------------------------------- alta */
  B.create = function (idx, id, name, rnd) {
    var cat = pickCat(rnd);
    var nm = (RANK[cat.fac] ? RANK[cat.fac][(rnd() * 3) | 0] : 'Soldado') + ' ' + name;
    var n = makeModel(cat, 0, -2000, nm, rnd);
    n.g.visible = false;
    var bot = {
      id: id, name: nm, cat: cat, n: n, g: n.g, p: n.g.position, hp: A.START_HP, alive: true, armor: 0, inv: A.newInv(), cur: 'sword',
      mode: 'zep', st: 'idle', tgt: null, tier: 2, thinkT: rnd() * 1.2, acc: 0, cd: 0, reloadT: 0, kills: 0,
      skill: 0.55 + rnd() * 0.35, aggr: 0.3 + rnd() * 0.7, greed: 0.5 + rnd() * 0.5, react: 0.35 + rnd() * 0.5,
      seenT: -9, lastSeenAt: 0, heard: null, loot: null, goal: null, goalT: 0, path: null, pi: 0, stuckT: 0, lastX: 0, lastZ: 0, progT: 0, strafe: 1, strafeT: 0,
      coverP: null, coverT: 0, healT: 0, tele: 0, burst: 0, fr: 0, swing: 0, aimT: 0, spd: 0, down: 0, fall: null, dest: null
    };
    bot.p.set(0, -2000, 0);
    hold(bot, 'sword');
    return bot;
  };
  B.reset = function () { B.clear(); B.on = true; };
  B.add = function (b) { B.list.push(b); return b; };
  B.byId = function (id) { for (var i = 0; i < B.list.length; i++) if (B.list[i].id === id) return B.list[i]; return null; };
  B.aliveGround = function () { var a = []; for (var i = 0; i < B.list.length; i++) { var b = B.list[i]; if (b.alive && b.mode === 'ground') a.push(b); } return a; };
  B.aliveCount = function () { var c = 0; for (var i = 0; i < B.list.length; i++) if (B.list[i].alive) c++; return c; };

  /* ruido: x,z mundo, r radio de audición */
  B.noiseAt = function (x, z, r, src) {
    var t = (typeof time === 'number' ? time : 0);
    B.noise.push({ x: x, z: z, r: r, src: src, t: t });
    if (B.noise.length > 80) B.noise.shift();
  };

  /* ---------------------------------------------------------------- inventario del bot */
  function ammoFor(bot, wid) { var d = A.WEAPONS[wid]; return d.ammo ? bot.inv.ammo[d.ammo] : 0; }
  function usable(bot, wid) { var w = bot.inv.weapons[wid], d = A.WEAPONS[wid]; if (!w) return false; if (!d.ammo) return true; return w.mag > 0 || bot.inv.ammo[d.ammo] > 0; }
  var PREF = { rifle: 55, lmg: 45, smg: 26, shotgun: 9, revolver: 17, sword: 1.6 };
  function bestWeapon(bot, dist) {
    var best = 'sword', bs = -1e9, ord = A.WEAPON_ORDER;
    for (var i = 0; i < ord.length; i++) {
      var id = ord[i]; if (!usable(bot, id)) continue;
      var d = A.WEAPONS[id], pref = PREF[id], s = d.dmg / d.cd * (id === 'sword' ? 0.35 : 1);
      s -= Math.abs(dist - pref) * (id === 'sword' ? 6 : 2.2);
      if (s > bs) { bs = s; best = id; }
    }
    return best;
  }
  function equip(bot, wid) { if (bot.cur === wid && bot.held === wid) return; bot.cur = wid; hold(bot, wid); bot.reloadT = 0; }
  function hasGun(bot) { for (var k in bot.inv.weapons) if (k !== 'sword' && usable(bot, k)) return true; return false; }
  function needAmmo(bot) {   /* tiene arma sin balas */
    for (var k in bot.inv.weapons) { if (k === 'sword') continue; var d = A.WEAPONS[k]; if (!usable(bot, k) && d.ammo) return d.ammo; }
    return null;
  }
  /* un bot toma un contenedor (misma lógica que el jugador, vía BSAUTH) */
  B.lootFrom = function (bot, c) {
    var left = [], got = 0, inv = bot.inv;
    for (var i = 0; i < c.items.length; i++) {
      var it = c.items[i], r = A.pickItem(inv, it);
      if (r.ok) { got++; if (it.kind === 'weapon' && r.equip) { var w = A.WEAPONS[it.key]; inv.weapons[it.key].mag = w.mag; } } else left.push(it);
    }
    c.items = left; c.opened = true; if (c.lid) c.lid.rotation.x = -1.25; if (c.lamp) c.lamp.visible = !!left.length;
    if (got) B.stats.loots++;
    return got;
  };

  /* ---------------------------------------------------------------- navegación */
  function walkable(x, z) { return !U.blocked(x, z, 0.38) && U.landOK(x, z); }
  function stepMove(bot, tx, tz, sp, dt) {
    var p = bot.p, n = bot.n, dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz);
    if (d < 0.25) { n.vx *= 0.6; n.vz *= 0.6; bot.spd = 0; return d; }
    var s = steer(n, dx, dz, dt), tvx = s[0] * sp, tvz = s[1] * sp, k = Math.min(1, dt * 7);
    n.vx += (tvx - n.vx) * k; n.vz += (tvz - n.vz) * k;
    var nx = p.x + n.vx * dt, nz = p.z + n.vz * dt;
    if (walkable(nx, nz)) { p.x = nx; p.z = nz; }
    else if (walkable(nx, p.z)) { p.x = nx; n.vz *= 0.3; }
    else if (walkable(p.x, nz)) { p.z = nz; n.vx *= 0.3; }
    else { n.vx *= 0.2; n.vz *= 0.2; }
    bot.spd = hyp(n.vx, n.vz);
    return d;
  }
  /* separación entre bots (sólo cerca de cámara) */
  function separate(bot) {
    var p = bot.p;
    for (var i = 0; i < B.list.length; i++) {
      var o = B.list[i]; if (o === bot || !o.alive || o.mode !== 'ground') continue;
      var dx = p.x - o.p.x, dz = p.z - o.p.z, d = dx * dx + dz * dz;
      if (d < 0.64 && d > 1e-4) { d = Math.sqrt(d); var f = (0.8 - d) * 0.5; if (walkable(p.x + dx / d * f, p.z + dz / d * f)) { p.x += dx / d * f; p.z += dz / d * f; } }
    }
  }
  /* el canal (x 121..135) sólo se cruza por los puentes: subdestino intermedio */
  var CAN = null;
  function canal() { if (CAN) return CAN; try { var c = U.map().br.bounds.canal; CAN = { x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1, br: c.bridges }; } catch (e) { CAN = { x0: 1e9, x1: 1e9, z0: 0, z1: 0, br: [] }; } return CAN; }
  function canalSide(x) { var c = canal(), lx = x - U.X; return lx < c.x0 ? -1 : lx > c.x1 ? 1 : 0; }
  B.canalCross = function (ax, az, bx, bz) { var c = canal(), sa = canalSide(ax), sb = canalSide(bx); return sa * sb === -1 && ((az < c.z1 && az > c.z0) || (bz < c.z1 && bz > c.z0)); };
  function via(p, tx, tz) {
    var c = canal(), X = U.X, px = p.x - X, ttx = tx - X, i, bi = -1, bd = 1e9;
    for (i = 0; i < c.br.length; i++) { var bz = c.br[i][0], hw = c.br[i][1]; if (Math.abs(p.z - bz) < hw + 2 && px > c.x0 - 9 && px < c.x1 + 9) { var far = ttx < (c.x0 + c.x1) / 2 ? c.x0 - 7 : c.x1 + 7; if (Math.abs(px - far) > 2) return [X + far, bz]; } }
    var sp = canalSide(p.x), st = canalSide(tx);
    if (sp === 0 || st === 0 || sp === st) return null;
    if (!((p.z < c.z1 && p.z > c.z0) || (tz < c.z1 && tz > c.z0))) return null;
    for (i = 0; i < c.br.length; i++) { var d2 = Math.abs(p.z - c.br[i][0]) + Math.abs(tz - c.br[i][0]); if (d2 < bd) { bd = d2; bi = i; } }
    if (bi < 0) return null;
    return [X + (sp < 0 ? c.x0 - 7 : c.x1 + 7), c.br[bi][0]];
  }
  /* seguir un destino con carrots de ≤ 55 m, rodeos con A* y anti-trabado */
  function goTo(bot, tx, tz, sp, dt) {
    var p = bot.p, vv = via(p, tx, tz); if (vv) { tx = vv[0]; tz = vv[1]; }
    var d = hyp(tx - p.x, tz - p.z);
    if (bot.path && bot.pi < bot.path.length) {
      var w = bot.path[bot.pi];
      if (hyp(w[0] - p.x, w[1] - p.z) < 1.3) { bot.pi++; if (bot.pi >= bot.path.length) bot.path = null; }
      else { stepMove(bot, w[0], w[1], sp, dt); progress(bot, tx, tz, dt); return d; }
    }
    var cx = tx, cz = tz;
    if (d > 55) { cx = p.x + (tx - p.x) / d * 55; cz = p.z + (tz - p.z) / d * 55; }
    stepMove(bot, cx, cz, sp, dt);
    progress(bot, tx, tz, dt);
    return d;
  }
  function progress(bot, tx, tz, dt) {
    bot.progT += dt;
    if (bot.progT < 1.4) return;
    var p = bot.p, mv = hyp(p.x - bot.lastX, p.z - bot.lastZ); bot.lastX = p.x; bot.lastZ = p.z; bot.progT = 0;
    if (mv > 0.6) { bot.stuckT = Math.max(0, bot.stuckT - 1); return; }
    bot.stuckT++; B.stats.stuck++;
    if (bot.stuckT >= 2 && B.planLeft > 0 && window.X21IA && X21IA.plan && !(window.BSMAP18 && BSMAP18.on)) {
      B.planLeft--; B.stats.plans++;
      var dd = hyp(tx - p.x, tz - p.z), qx = tx, qz = tz;
      if (dd > 55) { qx = p.x + (tx - p.x) / dd * 55; qz = p.z + (tz - p.z) / dd * 55; }     /* X21IA.plan sólo resuelve ≤ 70 m */
      var path = null; try { path = X21IA.plan(p.x, p.z, qx, qz, 0.55); } catch (e) { }
      if (path && path.length) { bot.path = path; bot.pi = 0; } else B.stats.planFail++;
    }
    if (bot.stuckT >= 5) {          /* último recurso: sólo fuera de cámara */
      var cp = cam.position;
      if (hyp(p.x - cp.x, p.z - cp.z) > 45) {
        var f = null;
        for (var r = 2; r < 18 && !f; r += 2) for (var a = 0; a < 6.28; a += 0.8) { var x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (walkable(x, z)) { f = [x, z]; break; } }
        if (f) { p.x = f[0]; p.z = f[1]; B.stats.tele++; }
      }
      bot.stuckT = 2; bot.path = null;
    }
  }
  function face(bot, ax, az, k) { var g = bot.g; g.rotation.y = angL(g.rotation.y, Math.atan2(ax - bot.p.x, az - bot.p.z), k); }

  /* ---------------------------------------------------------------- objetivos / percepción */
  function tierOf(d) { return d < 75 ? 0 : d < 180 ? 1 : 2; }
  function sightRange(bot) { var w = bot.cur; return (w === 'rifle' || w === 'lmg') ? 105 : 85; }
  /* mejor enemigo visible: {ent,id,x,z,d,isP}; ent = bot o 'P' */
  function scan(bot, now) {
    var p = bot.p, rng = sightRange(bot), best = null, bd = 1e9, i, hd = bot.g.rotation.y, fx = Math.sin(hd), fz = Math.cos(hd), cand = [];
    var ps = BSM_playerAlive() ? P.g.position : null;
    if (ps) { var dp = hyp(ps.x - p.x, ps.z - p.z); if (dp < rng) cand.push([dp, null, ps]); }
    for (i = 0; i < B.list.length; i++) {
      var o = B.list[i]; if (o === bot || !o.alive || o.mode !== 'ground') continue;
      var dd = hyp(o.p.x - p.x, o.p.z - p.z); if (dd < rng) cand.push([dd, o, o.p]);
    }
    for (i = 0; i < B.extra.length; i++) {
      var ex = B.extra[i]; if (!ex.alive || ex.mode !== 'ground') continue;
      var de = hyp(ex.p.x - p.x, ex.p.z - p.z); if (de < rng * 0.8) cand.push([de * (ex.threat || 1), ex, ex.p]);
    }
    if (!cand.length) return null;
    cand.sort(function (a, b) { return a[0] - b[0]; });
    for (i = 0; i < cand.length && i < 3; i++) {
      var c = cand[i], d = c[0], q = c[2], dx = q.x - p.x, dz = q.z - p.z;
      /* cono de visión ±75° (cerca: todo alrededor) */
      if (d > 12 && (dx * fx + dz * fz) / (d || 1) < 0.25) { if (!(bot.tgt && bot.tgt.ref === c[1] && now - bot.seenT < 2.5)) continue; }
      if (B.losLeft <= 0) { if (bot.tgt && bot.tgt.ref === c[1] && now - bot.seenT < 1.2) { return { ref: c[1], x: q.x, z: q.z, d: d, y: q.y }; } continue; }
      B.losLeft--;
      if (U.los(p.x, p.y + 1.5, p.z, q.x, q.y + 1.3, q.z)) return { ref: c[1], x: q.x, z: q.z, d: d, y: q.y };
    }
    return null;
  }
  function BSM_playerAlive() { return window.BSM && BSM.playerOnGround && BSM.playerOnGround(); }

  /* ---------------------------------------------------------------- disparo */
  var NOISE_R = { rifle: 230, lmg: 220, smg: 150, shotgun: 170, revolver: 105, sword: 12 };
  var TRC = 0xffd070;
  function shoot(bot, tg, now) {
    var wid = bot.cur, def = A.WEAPONS[wid], w = bot.inv.weapons[wid], p = bot.p, i;
    if (def.kind === 'melee') return meleeBot(bot, tg, now);
    w.mag--; B.stats.shots++;
    bot.cd = def.cd * (1 + Math.random() * 0.3);
    if (def.kind === 'smg' || def.kind === 'lmg') { bot.burst++; if (bot.burst >= 6 + ((Math.random() * 4) | 0)) { bot.burst = 0; bot.cd += 0.45 + Math.random() * 0.5; } }
    var tx = tg.x, tz = tg.z, ty = (tg.y || 0) + 1.2, d = tg.d, ent = tg.ref;
    var ch = A.hitChance(wid, d, { moving: bot.spd > 1.2, targetMoving: ent ? ent.spd > 1.2 : (typeof keys !== 'undefined' && (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD)), skill: bot.skill * (ent ? 1 : ({ easy: 0.8, normal: 1, hard: 1.15 }[difficulty] || 1)) });
    var hits = 0, head = false;
    for (i = 0; i < def.pellets; i++) if (Math.random() < ch * (def.pellets > 1 ? 0.8 : 1)) { hits++; if (Math.random() < 0.1 && def.pellets === 1) head = true; }
    var dmg = 0;
    if (hits) { var one = A.shotDamage({ wid: wid, dist: d, head: head, q: w.q || 'comun' }).dmg; dmg = one * hits; }
    /* efectos sólo con cámara cerca */
    var cp = cam.position, dc = hyp(p.x - cp.x, p.z - cp.z), org = bot.p;
    if (dc < 170 || d < 40) {
      var o = new THREE.Vector3(org.x + Math.sin(bot.g.rotation.y) * 0.6, org.y + 1.4, org.z + Math.cos(bot.g.rotation.y) * 0.6);
      var e = new THREE.Vector3(tx + (hits ? 0 : (Math.random() - 0.5) * 3), ty + (hits ? 0 : (Math.random() - 0.5) * 2), tz + (hits ? 0 : (Math.random() - 0.5) * 3));
      try { trc16(o, e, TRC); burst(o.x, o.y, o.z, 0xffe0a0, 2, 0.1, 2); } catch (er) { }
    }
    if (dc < 420) U.snd(def.snd || 'rifle', def.kind === 'smg' ? 0.55 : 0.8, p.x, p.z, { reach: def.kind === 'shotgun' ? 50 : 70, max: 520 });
    B.noiseAt(p.x, p.z, NOISE_R[wid] || 120, bot.id);
    bot.aimT = 0.3;
    if (hits && window.BSM) BSM.hurt(ent ? ent.id : 'P', dmg, bot.id, wid, head, hits);
    if (hits) B.stats.hits++;
    if (w.mag <= 0) { bot.reloadT = 0; }
  }
  function meleeBot(bot, tg, now) {
    var def = A.WEAPONS.sword; bot.cd = def.cd * (1 + Math.random() * 0.3); B.stats.melee++;
    bot.swing = 0.25;
    if (tg.d > def.range + 0.5) return;
    var ent = tg.ref, dmg = A.shotDamage({ wid: 'sword', dist: tg.d, head: false }).dmg;
    try { var q = tg; burst(q.x, (q.y || 0) + 1.2, q.z, 0xff3322, 3, 0.25, 2); U.tone('square', 220, 140, 0.08, 0.05); } catch (e) { }
    B.noiseAt(bot.p.x, bot.p.z, 14, bot.id);
    if (window.BSM) BSM.hurt(ent ? ent.id : 'P', dmg, bot.id, 'sword', false, 1);
  }

  /* ---------------------------------------------------------------- decisión */
  var POI = null;
  function randomPoint(bot, rnd) {
    var Z = B.zone, X = U.X;
    for (var k = 0; k < 10; k++) {
      var a = rnd() * 6.283, r = Math.sqrt(rnd()) * Z.r * 0.85, x = X + Z.cx + Math.cos(a) * r, z = Z.cz + Math.sin(a) * r;
      if (walkable(x, z)) return [x, z];
    }
    return [X + Z.cx, Z.cz];
  }
  function lootTarget(bot) {
    var p = bot.p, needW = !hasGun(bot), na = needAmmo(bot), best = null, bs = 1e9;
    var maxD = needW ? 170 : na ? 130 : 60 * bot.greed;
    for (var i = 0; i < L.list.length; i++) {
      var c = L.list[i]; if (bot.ban && bot.ban[c.id] || !c.items.length || c.y > 1.2 || c.claimed && c.claimed !== bot.id && Math.random() < 0.7) continue;
      var d = hyp(c.x - p.x, c.z - p.z); if (d > maxD) continue;
      var sc = d + (B.canalCross(p.x, p.z, c.x, c.z) ? 140 : 0);
      var hasW = false, hasA = false;
      for (var j = 0; j < c.items.length; j++) { var it = c.items[j]; if (it.kind === 'weapon') hasW = true; else if (it.kind === 'ammo') hasA = true; else if (it.kind === 'heal' && bot.hp < 70) sc -= 10; else if (it.kind === 'armor' && !(bot.inv.arm && bot.inv.arm[it.key])) sc -= 12; else if (it.kind === 'amber') sc -= 5; }
      if (needW && hasW) sc -= 40; else if (na && hasA) sc -= 25;
      if (c.kind === 'bolsa') sc -= 18;
      if (sc < bs) { bs = sc; best = c; }
    }
    return best;
  }

  function think(bot, dt, now, rnd) {
    B.stats.thinks++;
    var p = bot.p, tg = scan(bot, now), Z = B.zone, X = U.X;
    /* percepción de ruido */
    if (!tg) {
      for (var i = B.noise.length - 1; i >= 0; i--) {
        var nz = B.noise[i]; if (nz.src === bot.id || now - nz.t > 7) continue;
        var dd = hyp(nz.x - p.x, nz.z - p.z);
        if (dd < nz.r && dd > 6 && (!bot.heard || nz.t > bot.heard.t + 1)) {
          var go = hasGun(bot) ? 0.75 : 0.25 + 0.2 * bot.aggr;       /* los desarmados evitan las peleas */
          if (Math.random() < go * (0.6 + bot.aggr * 0.5)) { bot.heard = { x: nz.x + (Math.random() - 0.5) * 10, z: nz.z + (Math.random() - 0.5) * 10, t: now }; B.stats.hear++; }
          break;
        }
      }
    }
    if (tg) { bot.tgt = tg; bot.seenT = now; bot.lastSeenAt = now; if (bot.st !== 'fight') { bot.st = 'fight'; bot.aimT = bot.react; bot.coverP = null; } }
    else if (bot.st === 'fight' && now - bot.seenT > 6) { bot.st = 'idle'; bot.tgt = null; }
    var armed = hasGun(bot);
    /* curación */
    if (bot.hp < 55 && (bot.inv.heal.botiquin + bot.inv.heal.venda) > 0 && (!tg || tg.d > 28) && bot.healT <= 0) { bot.healT = A.HEAL[bot.inv.heal.botiquin > 0 ? 'botiquin' : 'venda'].t; bot.st = 'heal'; }
    if (bot.st === 'heal') return;
    if (bot.st === 'fight') {
      /* un desarmado sólo pelea de cerca; si no, sigue buscando */
      if (!armed && bot.tgt && (tg ? tg.d : 99) > 14) { if (!(Math.random() < 0.3 * bot.aggr)) { bot.st = 'idle'; bot.tgt = null; } }
      else {
        var d = tg ? tg.d : (bot.tgt ? hyp(bot.tgt.x - p.x, bot.tgt.z - p.z) : 99);
        var want = bestWeapon(bot, d); if (want !== bot.cur && bot.reloadT <= 0) equip(bot, want);
        /* cobertura cuando está herido o recargando */
        if ((bot.hp < 60 || (bot.reloadT > 0)) && !bot.coverP && bot.tgt && now > bot.coverT) {
          var cv = null; try { cv = coverNear(p.x, p.z, bot.tgt.x, bot.tgt.z, 22); } catch (e) { }
          bot.coverT = now + 3 + Math.random() * 2;
          if (cv && hyp(cv.x - bot.tgt.x, cv.z - bot.tgt.z) > 6) { bot.coverP = cv; B.stats.cover++; }
        }
        if (bot.coverP && (bot.hp >= 75 && bot.reloadT <= 0) && Math.random() < 0.3) bot.coverP = null;
        return;
      }
    }
    if (bot.heard && now - bot.heard.t < 22 && (armed || Math.random() < 0.3)) { bot.st = 'invest'; return; }
    bot.heard = null;
    var needG = !armed;
    var outside = hyp(p.x - (X + Z.cx), p.z - Z.cz) > Z.r;
    if (outside && !needG) { bot.st = 'zone'; bot.goal = [X + Z.cx + (rnd() - 0.5) * Z.r * 0.6, Z.cz + (rnd() - 0.5) * Z.r * 0.6]; return; }
    /* saquear */
    var lt = bot.loot;
    if (!lt || !lt.items.length || lt.claimed !== bot.id) {
      lt = bot.loot = lootTarget(bot);
      if (lt) lt.claimed = bot.id;
    }
    if (lt && (needG || needAmmo(bot) || hyp(lt.x - p.x, lt.z - p.z) < 50 * bot.greed)) { bot.st = 'loot'; return; }
    bot.loot = null;
    /* tiempo de partida: desplazarse hacia el centro */
    if (bot.st !== 'roam' || !bot.goal || now > bot.goalT || hyp(bot.goal[0] - p.x, bot.goal[1] - p.z) < 4) { bot.goal = randomPoint(bot, rnd); bot.goalT = now + 35 + rnd() * 50; bot.path = null;
      if (B.hunt) {   /* fin de partida: rastrea al rival vivo más cercano */
        var bd = 1e9, hb = null;
        for (var hi = 0; hi < B.list.length; hi++) { var o = B.list[hi]; if (o === bot || !o.alive || o.mode !== 'ground') continue; var dd2 = hyp(o.p.x - p.x, o.p.z - p.z); if (dd2 < bd) { bd = dd2; hb = o; } }
        if (BSM_playerAlive() && hyp(P.g.position.x - p.x, P.g.position.z - p.z) < bd) { hb = null; bot.goal = [P.g.position.x, P.g.position.z]; }
        else if (hb) bot.goal = [hb.p.x, hb.p.z];
        bot.goalT = now + 14;
      } }
    bot.st = 'roam';
  }

  /* acción por frame (o por paso agregado en tier 2) */
  function act(bot, dt, now, rnd) {
    var p = bot.p, run = 5.2 * (0.92 + bot.skill * 0.15);
    if (bot.healT > 0) {
      bot.healT -= dt; bot.n.vx *= 0.5; bot.n.vz *= 0.5; bot.spd = 0;
      if (bot.healT <= 0) { var key = bot.inv.heal.botiquin > 0 ? 'botiquin' : 'venda'; bot.inv.heal[key]--; A.heal(bot, A.HEAL[key].hp); B.stats.heals++; bot.st = 'idle'; }
      return;
    }
    if (bot.swing > 0) bot.swing -= dt;
    if (bot.reloadT > 0) { bot.reloadT -= dt; if (bot.reloadT <= 0) finishReload(bot); }
    bot.cd -= dt;
    var st = bot.st;
    if (st === 'fight' && bot.tgt) {
      var tg = bot.tgt, seen = now - bot.seenT < 0.6, tp = tg.ref ? tg.ref.p : (BSM_playerAlive() ? P.g.position : null);
      if (tp) { tg.x = tp.x; tg.z = tp.z; tg.y = tp.y; }
      var d = hyp(tg.x - p.x, tg.z - p.z); tg.d = d;
      face(bot, tg.x, tg.z, Math.min(1, dt * 8));
      var def = A.WEAPONS[bot.cur], pref = PREF[bot.cur] || 20;
      if (tg.ref && !tg.ref.alive) { bot.st = 'idle'; bot.tgt = null; return; }
      if (!tg.ref && !BSM_playerAlive()) { bot.st = 'idle'; bot.tgt = null; return; }
      if (bot.coverP) { var cd2 = goTo(bot, bot.coverP.x, bot.coverP.z, run, dt); if (cd2 < 1.2) bot.spd = 0; }
      else if (def.kind === 'melee') { if (d > 1.7) goTo(bot, tg.x, tg.z, run * 1.05, dt); else { bot.spd = 0; } }
      else if (d > pref + 10) goTo(bot, tg.x, tg.z, run, dt);
      else if (d < pref * 0.45 && def.kind !== 'shotgun') { var ax = p.x - (tg.x - p.x), az = p.z - (tg.z - p.z); stepMove(bot, ax, az, run * 0.8, dt); }
      else {   /* strafe */
        bot.strafeT -= dt; if (bot.strafeT <= 0) { bot.strafeT = 0.8 + Math.random() * 1.6; bot.strafe = Math.random() < 0.5 ? 1 : -1; }
        var px = -(tg.z - p.z) / (d || 1), pz = (tg.x - p.x) / (d || 1);
        stepMove(bot, p.x + px * bot.strafe * 4, p.z + pz * bot.strafe * 4, run * 0.55, dt);
      }
      /* disparo */
      if (bot.aimT > 0) bot.aimT -= dt;
      var w = bot.inv.weapons[bot.cur];
      if (bot.reloadT <= 0 && bot.cd <= 0 && bot.aimT <= 0 && seen) {
        if (def.kind === 'melee') { if (d < def.range + 0.4) shoot(bot, tg, now); }
        else if (w.mag > 0) { if (d < def.range * 1.25) shoot(bot, tg, now); }
        else if (bot.inv.ammo[def.ammo] > 0) bot.reloadT = def.reload;
      }
      return;
    }
    if (st === 'invest' && bot.heard) {
      var h = bot.heard, dh = goTo(bot, h.x, h.z, run * 0.85, dt);
      face(bot, h.x, h.z, Math.min(1, dt * 5));
      if (dh < 5) { bot.heard = null; bot.st = 'idle'; }
      return;
    }
    if (st === 'loot' && bot.loot) {
      var c = bot.loot, dl = hyp(c.x - p.x, c.z - p.z);
      bot.lootT = (bot.lootT || 0) + dt;
      if (bot.lootT > 22 && dl > 3.2) { (bot.ban = bot.ban || {})[c.id] = 1; c.claimed = null; bot.loot = null; bot.st = 'idle'; bot.lootT = 0; bot.thinkT = 0; return; }
      if (dl < 3.0) { bot.lootT = 0; B.lootFrom(bot, c); c.claimed = null; bot.loot = null; bot.st = 'idle'; bot.n.vx = bot.n.vz = 0; var wn = bestWeapon(bot, 25); equip(bot, wn); bot.thinkT = 0; }
      else goTo(bot, c.x, c.z, run, dt);
      return;
    }
    if (st === 'zone' || st === 'roam') {
      if (bot.goal) { goTo(bot, bot.goal[0], bot.goal[1], st === 'zone' ? run : run * 0.72, dt); if (st === 'zone' && hyp(bot.goal[0] - p.x, bot.goal[1] - p.z) < 6) bot.st = 'idle'; }
      return;
    }
    bot.spd = 0; bot.n.vx *= 0.7; bot.n.vz *= 0.7;
  }
  function finishReload(bot) {
    var def = A.WEAPONS[bot.cur], w = bot.inv.weapons[bot.cur]; if (!def.ammo) return;
    var n = Math.min(def.mag - w.mag, bot.inv.ammo[def.ammo]); w.mag += n; bot.inv.ammo[def.ammo] -= n;
  }

  /* ---------------------------------------------------------------- animación */
  function animate(bot, dt, tier) {
    var n = bot.n, a = 'idle';
    if (bot.st === 'fight' && bot.cur !== 'sword' && bot.reloadT <= 0 && bot.spd < 2.6) a = 'aim';
    else if (bot.reloadT > 0 || bot.healT > 0) a = 'crouch';
    else if (bot.spd > 3.4) a = 'run';
    else if (bot.spd > 0.4) a = 'walk';
    if (bot.swing > 0) a = 'aim';
    n.act = a; n.f = bot.g.rotation.y;
    if (tier === 0 || (bot.fr++ & 1) === 0) { try { npcAnim11(n, tier === 0 ? dt : dt * 2); } catch (e) { B.stats.animErr = (B.stats.animErr || 0) + 1; } }
  }

  /* ---------------------------------------------------------------- tick global */
  B.tick = function (dt, rnd) {
    if (!B.on) return;
    var t0 = performance.now(), now = (typeof time === 'number' ? time : 0), cp = cam.position, i;
    B.frame++; B.losLeft = 22; B.planLeft = 1;
    for (i = B.noise.length - 1; i >= 0; i--) if (now - B.noise[i].t > 9) B.noise.splice(i, 1);
    for (i = 0; i < B.list.length; i++) {
      var bot = B.list[i];
      if (!bot.alive || bot.mode !== 'ground') continue;
      var p = bot.p, dc = hyp(p.x - cp.x, p.z - cp.z), tier = tierOf(dc); bot.tier = tier;
      var vis = dc < 260;
      if (bot.g.visible !== vis) bot.g.visible = vis;
      bot.thinkT -= dt; bot.acc += dt;
      if (tier === 2 && bot.acc < 0.3 && bot.st !== 'fight') { continue; }
      var sdt = tier === 2 ? bot.acc : dt; bot.acc = 0; if (sdt > 0.5) sdt = 0.5;
      if (bot.thinkT <= 0) { bot.thinkT = (tier === 0 ? 0.16 : tier === 1 ? 0.42 : 1.1) * (0.8 + Math.random() * 0.5); think(bot, sdt, now, Math.random); }
      act(bot, sdt, now, Math.random);
      if (tier === 0) separate(bot);
      p.y = U.terr(p.x, p.z);
      if (tier < 2) animate(bot, sdt, tier); else bot.n.act = 'idle';
    }
    var ms = performance.now() - t0; B.perf.sum += ms; B.perf.n++; if (ms > B.perf.max) B.perf.max = ms;
  };

  /* ---------------------------------------------------------------- muerte / cadáver */
  B.onDeath = function (bot) {
    bot.alive = false; bot.mode = 'dead'; bot.st = 'dead';
    bot.n.act = 'faint'; bot.g.visible = true; bot.n.vx = bot.n.vz = 0;
    try { npcAnim11(bot.n, 0.4); } catch (e) { }
    bot.g.rotation.x = -1.5; bot.g.position.y = U.terr(bot.p.x, bot.p.z) + 0.2;
    if (bot.canopy) { bot.g.remove(bot.canopy); bot.canopy = null; }
    B.corpses.push(bot);
    /* los cadáveres con botín sin saquear NO se retiran (hasta 40); primero se van los ya saqueados, el más viejo primero */
    var L0 = window.BSLOOT;
    while (B.corpses.length > 22) {
      var k = -1, i;
      for (i = 0; i < B.corpses.length - 1; i++) if (!(L0 && L0.lootable && L0.lootable(B.corpses[i]))) { k = i; break; }
      if (k < 0) { if (B.corpses.length <= 40) break; k = 0; }
      var o = B.corpses.splice(k, 1)[0];
      try { if (o.bag && o.bag.grp) o.bag.grp.visible = false; scene.remove(o.g); } catch (e2) { }
    }
    if (bot.loot) { bot.loot.claimed = null; bot.loot = null; }
    B.stats.botKills++;
  };
  B.blast = function (x, z, r, pw, by) {
    for (var i = 0; i < B.list.length; i++) {
      var b = B.list[i]; if (!b.alive || b.mode !== 'ground') continue;
      var d = hyp(b.p.x - x, b.p.z - z); if (d < r && window.BSM) BSM.hurt(b.id, pw * (1 - d / r * 0.6), by || 'P', 'sword', false, 1, 'grenade');
    }
  };
  /* impacto de una bala del jugador (segmento prev->pos) */
  B.hitSegment = function (ax, ay, az, bx, by, bz) {
    var best = null, bt = 2;
    for (var i = 0; i < B.list.length; i++) {
      var o = B.list[i]; if (!o.alive || o.mode !== 'ground') continue;
      var cx = o.p.x, cz = o.p.z, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = 0;
      if (L2 > 1e-6) t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / L2));
      var qx = ax + dx * t, qz = az + dz * t, qy = ay + (by - ay) * t;
      if (hyp(qx - cx, qz - cz) < 0.5 && qy > o.p.y && qy < o.p.y + 1.95 && t < bt) { bt = t; best = { bot: o, head: qy > o.p.y + 1.55, x: qx, y: qy, z: qz }; }
    }
    return best;
  };
  B.meleeP = function (range, arcCos, dmg, fx, fz) {
    var pp = P.g.position, n = 0;
    for (var i = 0; i < B.list.length; i++) {
      var o = B.list[i]; if (!o.alive || o.mode !== 'ground') continue;
      var dx = o.p.x - pp.x, dz = o.p.z - pp.z, d = hyp(dx, dz);
      if (d < range && d > 0.01 && (dx * fx + dz * fz) / d > arcCos && Math.abs(o.p.y - pp.y) < 2) { if (window.BSM) BSM.hurt(o.id, dmg, 'P', 'sword', false, 1); n++; }
    }
    return n;
  };

  B.clear = function () {
    for (var i = 0; i < B.list.length; i++) { try { scene.remove(B.list[i].g); } catch (e) { } try { var k = NPC11.indexOf(B.list[i].n); if (k >= 0) NPC11.splice(k, 1); } catch (e2) { } }
    B.list.length = 0; B.noise.length = 0; B.corpses.length = 0; B.on = false;
  };
  B.report = function () {
    var by = {}, tiers = [0, 0, 0], alive = 0;
    for (var i = 0; i < B.list.length; i++) { var b = B.list[i]; by[b.cat.fac] = (by[b.cat.fac] || 0) + 1; if (b.alive) { alive++; tiers[b.tier]++; } }
    return { n: B.list.length, alive: alive, tiers: tiers, fac: by, stats: B.stats, ms: +(B.perf.sum / Math.max(1, B.perf.n)).toFixed(3), msMax: +B.perf.max.toFixed(2) };
  };
  B.hold = hold; B.equip = equip; B.bestWeapon = bestWeapon; B.hasGun = hasGun;
})();
