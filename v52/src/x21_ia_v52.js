/* ============================================================================
   v52 · x21_ia_v52 — IA de combate, flujo de misión y audio del nivel XXI «Las Dos Lunas» (Varesk)
   Módulo único que envuelve a window.VARESK21 y a los sistemas globales (update, melee, shootSol, fire30,
   AI33.assign, VEH32.allies/onAllyHit/onKill). NO agrega otra máquina de estados: reutiliza AI33 (v33_ai),
   A33/NPC11 (v33_ally), RIF50/BAY50 (bayoneta), VEH32 (blindados), EISBANK50/samp34 (audio) y navGrid/blockedAt.
   Solo actúa con level===21 && VARESK21.V.on.

   Causas raíz que corrige (ver informe):
   1. npcUpd11 no se llamaba en el nivel 21 → la escuadra jamás caminaba (n.tgt se asignaba y nadie lo movía).
   2. vehUpd32 no se llamaba → blindados sin IA (ni giro, ni disparo, ni percepción); VEH32.allies apuntaba a L13.sq.
   3. spFoe21 alternaba la facción por contador (V.fc++ % 2) → Eisenmark y Volskaya mezcladas en cada sector.
      Ahora la facción sale de la tabla FAC (faction_id, sector_id, spawn_group, objective_owner).
   4. El depósito de Panzerfaust se marcaba done=true para siempre y fireFaust21 consumía las 2 cargas.
   5. Los «cargadores» a bayoneta eran enemigos de updE (no NPC11): e.tgt/e.sp se ignoraban → nunca cargaban.
   6. smokeUpd/tracerUpd/fireUpd/lightsUpd tampoco se llamaban (humo eterno, llamas congeladas).
   Métricas: X21IA.stats() (ms de lógica por sección, eventos).
   ============================================================================ */
(function () {
  'use strict';
  if (window.X21IA) return;
  var W = window;
  var hyp = Math.hypot, rnd = Math.random;
  var D = function (a, b, c) { var d = typeof difficulty !== 'undefined' ? difficulty : 'normal'; return d === 'easy' ? a : (d === 'hard' ? c : b); };

  /* ------------------------------------------------------------------------------------------------
     TABLA DE FACCIONES POR SECTOR / OLEADA
     {faction_id, sector_id, spawn_group, objective_owner}
       sector_id  = índice de acto (0..7) y su numeral romano; spawn_group = regex sobre el tag del spawn
       (p0, p1b, mg2, chg0, amb, ...). objective_owner = quién sostiene el objetivo del sector.
     Una sola facción por sector. ÚNICA coincidencia justificada: acto VIII (último muelle): la oleada
     inicial es Volskaya (llega por la carretera) y las oleadas p7b/p7c son la marina de Eisenmark, que desembarca por la dársena
     cuando suena el trigger de tiempo V.T>10 / V.T>24 («¡Más por la dársena!»): pinza coordinada sobre el camión.
     ------------------------------------------------------------------------------------------------ */
  var FAC = [
    /* Reparto (directiva del capítulo 21/1): Eisenmark es potencia naval y DESEMBARCA (infantería de marina y marineros
       con los uniformes de Kaltfjord); Volskaya ataca POR TIERRA (Aduana, Curtidores, Estación, Carretera) con sus blindados. */
    { faction_id: 'eis',   sector_id: 0, sector: 'I',    spawn_group: '^(p0|p0b|mg0)$',       objective_owner: 'eis',   nota: 'desembarco de la infantería de marina de Eisenmark en el barrio' },
    { faction_id: 'volsk', sector_id: 1, sector: 'II',   spawn_group: '^(p1|mg1)$',           objective_owner: 'volsk', nota: 'Aduana: vanguardia de Volskaya llegada por tierra' },
    { faction_id: 'volsk', sector_id: 2, sector: 'III',  spawn_group: '.*',                   objective_owner: 'volsk', nota: 'curtidores: infantería de Volskaya' },
    { faction_id: 'eis',   sector_id: 3, sector: 'IV',   spawn_group: '.*',                   objective_owner: 'mixto', nota: 'almacenes: desembarco de Eisenmark; el blindado Sokol de Volskaya baja por la calle del depósito' },
    { faction_id: 'volsk', sector_id: 4, sector: 'V',    spawn_group: '.*',                   objective_owner: 'volsk', nota: 'estación: Volskaya con blindado medio' },
    { faction_id: 'eis',   sector_id: 5, sector: 'VI',   spawn_group: '.*',                   objective_owner: 'eis',   nota: 'fortaleza del muelle: marina de Eisenmark' },
    { faction_id: 'volsk', sector_id: 6, sector: 'VII',  spawn_group: '.*',                   objective_owner: 'volsk', nota: 'carretera de evacuación: Volskaya por tierra' },
    { faction_id: 'volsk', sector_id: 7, sector: 'VIII', spawn_group: '^(p7|mg7)$',           objective_owner: 'mixto', nota: 'Volskaya llega al último muelle por la carretera' },
    { faction_id: 'eis',   sector_id: 7, sector: 'VIII', spawn_group: '^(p7b|p7c)$',          objective_owner: 'mixto', nota: 'TRIGGER dársena (V.T>10 / V.T>24): la marina de Eisenmark desembarca por la dársena; única mezcla permitida', trigger: 'dársena' }
  ];
  FAC.forEach(function (r) { r.re = new RegExp(r.spawn_group); });

  var S = {
    v: 'v52.x21ia.1', on: false, installed: false, inited: false, T: 0,
    cfg: {
      slotBack: 4.5, slotSide: 3.4, leash: 7.0, stillWin: 2.5, stillDist: 0.6, nudgeAfter: 5.0, teleAfter: 9.0, teleFar: 70,
      minSpawnD: 30, viewD: 75, sepAlly: 1.35, sepEnemy: 1.8,
      pzfCooldown: 28, pzfMax: 4, bayCdP: 1.9, bayCdA: 1.5, bayRange: 2.4, chargeRange: 42, chargeFix: 18,
      nearDead: 60, goneDead: 140, phaseCap: { 2: 210, 4: 260 }, mortarCap: 240,
      audio: { wind: 0.16, wave: 0.12, fire: 0.07, farMin: 7, farMax: 19 }
    },
    ms: { n: 0, sum: 0, max: 0, smax: {}, sec: { npc: 0, aud2: 0, eng: 0, ally: 0, chg: 0, bay: 0, aud: 0, wd: 0, hud: 0, pzf: 0, tank: 0 } },
    ev: { replan: 0, nudge: 0, tele: 0, stuck: 0, plan: 0, planMs: 0, planMsMax: 0, sepPush: 0, blockedShot: 0, spawnFix: 0, spawnView: 0, spawnStack: 0, spawnNear: 0,
          wdRelocate: 0, wdKill: 0, phaseGuard: 0, chgStart: 0, chgThrust: 0, chgHit: 0, allyThrust: 0, allyHit: 0, pPlayerBay: 0, pPlayerHit: 0, butt: 0,
          pzfRestock: 0, pzfPick: 0, tankShots: 0, audio: {} },
    chg: [], seen: null, nextAudit: 0, wd: { t: 0, i: 0 }, hud: { t: 0 }, tel: [],
    aud: { loops: [], t: 0, farT: 6, radT: 12, metT: 9, dec: {} },
    pzf: { d: [], cd: 0, picks: 0, lastUsed: 0, fired: 0, hadFor: 0 },
    last: { px: 0, pz: 0, hx: 0, hz: -1, sp: 0 }
  };
  W.X21IA = S;
  S.facTable = FAC;
  S.on21 = on21;

  /* ------------------------------------------------------------------ utilidades */
  function lv() { try { return level === 21; } catch (e) { return false; } }
  function on21() {
    try { return level === 21 && W.VARESK21 && VARESK21.V && VARESK21.V.on && typeof playing !== 'undefined' && playing; } catch (e) { return false; }
  }
  function X() { return VARESK21.X21; }
  function VV() { return VARESK21.V; }
  function mstat(k, t0) { var d = performance.now() - t0; S.ms.sec[k] += d; if (d > (S.ms.smax[k] || 0)) S.ms.smax[k] = d; return d; }
  function blocked(x, z, r) { try { return blockedAt(x, z, r === undefined ? 0.5 : r); } catch (e) { return false; } }
  function segFree(x0, z0, x1, z1, r) {
    var d = hyp(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 1.0));
    for (var i = 1; i <= n; i++) { var t = i / n; if (blocked(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, r)) return false; }
    return true;
  }
  function alive(e) { return e && e.hp > 0 && e.g && e.g.parent; }
  function squadAlive(n) { return n && n.g && n.g.visible && !n.down17 && !n.dead17; }
  var CV = { t: -1, f: null, rays: 0 };
  function camView(x, y, z, maxD) {
    /* ¿el punto se ve desde la cámara? cono (barato) + línea de visión (tope de rayos por fotograma: presupuesto de CPU) */
    try {
      var cp = cam.position, dx = x - cp.x, dz = z - cp.z, dy = y - cp.y, L = hyp(dx, dy, dz) || 1;
      if (L > (maxD || 120)) return false;
      if (CV.t !== performance.now() >> 4) { CV.t = performance.now() >> 4; CV.rays = 0; if (!CV.f) CV.f = new THREE.Vector3(); cam.getWorldDirection(CV.f); }
      var f = CV.f, c = (dx * f.x + dy * f.y + dz * f.z) / L;
      if (c < 0.42) return false;
      if (L < 6) return true;
      if (CV.rays++ > 24) return true;                          /* sin presupuesto: se asume visible (conservador) */
      if (typeof losClear === 'function' && !losClear(cp.x, cp.y, cp.z, x, y + 1.2, z)) return false;
      return true;
    } catch (e) { return false; }
  }
  function say2(t, d) { try { if (typeof say === 'function') say(t, d || 2.4); } catch (e) { } }
  function feed2(t) { try { if (typeof feed === 'function') feed(t); } catch (e) { } }
  function allyHandle(n) {
    try { var T = L9.tgts; for (var i = 0; i < T.length; i++) if (T[i].p === n.g.position) return T[i]; } catch (e) { }
    return null;
  }
  function hurtAllyX(n, d) { var h = allyHandle(n); if (h) { try { h.h(d); return true; } catch (e) { } } return false; }
  function freeSpot(cx, cz, rmax, ok) {
    var budget = 70;
    for (var r = 0; r <= rmax; r += 2.5) {
      var na = r === 0 ? 1 : Math.min(16, Math.round(r * 1.4) + 6);
      var a0 = rnd() * 6.283;
      for (var k = 0; k < na; k++) {
        var a = a0 + k / na * 6.283, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        if (blocked(x, z, 0.8)) continue;
        if (ok && budget-- <= 0) return null;
        if (ok && !ok(x, z)) continue;
        return [x, z];
      }
    }
    return null;
  }

  /* ================================================================== 0. FACCIONES */
  S.facFor = function (kind, x, z, tag, o) {
    var V = VV(), ph = V.ph;
    for (var i = 0; i < FAC.length; i++) {
      var r = FAC[i];
      if (r.sector_id === ph && r.re.test(tag || '')) { S.ev.audio.facTag = 1; return r.faction_id; }
    }
    return null;
  };
  S.sectorOwner = function (ph) {
    for (var i = 0; i < FAC.length; i++) if (FAC[i].sector_id === ph) return FAC[i].objective_owner;
    return '';
  };
  S.facName = function (f) { return { eis: 'Eisenmark', volsk: 'Volskaya', mixto: 'Eisenmark + Volskaya' }[f] || f; };
  S.validate = function () {
    /* una facción por sector (salvo VIII) */
    var by = {}, bad = [];
    FAC.forEach(function (r) { (by[r.sector_id] = by[r.sector_id] || {})[r.faction_id] = 1; });
    for (var k in by) if (Object.keys(by[k]).length > 1 && +k !== 7) bad.push(k);
    return { ok: !bad.length, bad: bad, sectors: Object.keys(by).length };
  };

  /* perfiles de IA (AI33.assign): Recluta→Élite según acto + temperamento según rol/facción */
  function installProfiles() {
    if (typeof AI33 === 'undefined' || AI33._x21) return;
    AI33._x21 = 1;
    var prev = AI33.assign;
    AI33.assign = function (e, role) {
      try {
        if (level === 21 && e && e.kind21) {
          var ph = VV().ph, df = typeof difficulty !== 'undefined' ? difficulty : 'normal', r = rnd();
          var tier = ph <= 1 ? 0 : ph <= 3 ? 1 : ph <= 5 ? 2 : 3;          /* 0 recluta … 3 élite */
          if (df === 'hard') tier = Math.min(3, tier + 1); else if (df === 'easy') tier = Math.max(0, tier - 1);
          var sk = ['RECLUTA', 'REGULAR', 'VETERANO', 'ELITE'][Math.max(0, Math.min(3, tier + (r < 0.2 ? -1 : r > 0.85 ? 1 : 0)))];
          if (role === 'leader' || role === 'marksman') sk = sk === 'RECLUTA' ? 'REGULAR' : sk === 'REGULAR' ? 'VETERANO' : 'ELITE';
          var tp = null;
          if (e.chg21 || role === 'assault') tp = 'AGRESIVO';
          else if (role === 'mg' || e.hold) tp = 'DEFENSIVO';
          else if (e.faction === 'eis') tp = rnd() < 0.5 ? 'CAUTELOSO' : null;     /* doctrina Eisenmark: método */
          else tp = rnd() < 0.4 ? 'AGRESIVO' : null;                              /* Volskaya: empuje */
          return { sk: sk, tp: tp };
        }
      } catch (er) { }
      return prev ? prev.apply(this, arguments) : null;
    };
  }

  /* ================================================================== 1. MOTOR (ticks que el nivel 21 no llamaba) */
  function engine(dt) {
    var t0 = performance.now();
    try { if (typeof smokeUpd === 'function') smokeUpd(dt); } catch (e) { }
    try { if (typeof tracerUpd === 'function') tracerUpd(dt); } catch (e) { }
    try { if (typeof fireUpd === 'function') fireUpd(dt); } catch (e) { }
    try { if (typeof lightsUpd === 'function') lightsUpd(dt); } catch (e) { }
    try { if (typeof fbUpd12 === 'function') fbUpd12(dt); } catch (e) { }
    mstat('eng', t0);
  }
  function tankTick(dt) {
    var t0 = performance.now(), V = VV();
    try {
      if (typeof VEH32 !== 'undefined' && VEH32.list && VEH32.list.length && typeof vehUpd32 === 'function') {
        if (VEH32.X !== X() && VEH32.origin) VEH32.origin(X());
        if (!S.hookV) hookVeh();
        /* el casco del propio blindado (obstB, h = 0,85·altura·escala) cubría la línea de tiro de su torreta (y+0,3):
           vhPick32→losClear fallaba siempre en el Sokol. Durante la IA del vehículo los cascos no cuentan para la LOS. */
        var sv = [], vl = VEH32.list, i;
        for (i = 0; i < vl.length; i++) if (vl[i].ob) { sv.push(vl[i].ob, vl[i].ob.h); vl[i].ob.h = 0; }
        try { vehUpd32(dt); } finally { for (i = 0; i < sv.length; i += 2) sv[i].h = sv[i + 1]; }
        var v = V.tank;
        if (v && !v.dead21 && !v.alive) { v.dead21 = 1; onTankDown(v); }
      }
    } catch (e) { if (!S.vwarn) { S.vwarn = 1; console.warn('x21 vehUpd32', e); } }
    mstat('tank', t0);
  }
  function hookVeh() {
    S.hookV = 1;
    var pa = VEH32.allies, ph = VEH32.onAllyHit, pk = VEH32.onKill;
    VEH32.allies = function () {
      if (level === 21) { var o = []; var sq = VV().sq; for (var i = 0; i < sq.length; i++) if (squadAlive(sq[i])) o.push(sq[i]); return o; }
      return pa ? pa() : ((typeof L13 !== 'undefined' && L13.sq) || []);
    };
    VEH32.onAllyHit = function (n, d) {
      if (level === 21) { hurtAllyX(n, d); return; }
      if (ph) return ph(n, d);
      n.hp = (n.hp === undefined ? 100 : n.hp) - d; if (n.hp <= 0) n.hp = 25;
    };
    VEH32.onKill = function (v) { try { if (pk) pk(v); } catch (e) { } };
  }
  function onTankDown(v) {
    var V = VV();
    V.tankDown = 1;
    try { if (typeof score !== 'undefined') score += 800; } catch (e) { }
    feed2('★ Blindado destruido · ' + (v.name21 || (v.fac21 === 'eis' ? 'Kampfwagen E-2 (Eisenmark)' : 'Sokol (Volskaya)')));
    S.pzf.cd = Math.min(S.pzf.cd, 0);
  }

  /* ================================================================== 2. ALIADOS: formación abierta, trabado, ruta, separación, teletransporte */
  var Q = { tv: null };
  function heading(dt) {
    var pp = P.g.position, L = S.last;
    var vx = (pp.x - L.px) / Math.max(dt, 1e-3), vz = (pp.z - L.pz) / Math.max(dt, 1e-3);
    L.px = pp.x; L.pz = pp.z;
    var sp = hyp(vx, vz);
    if (sp > 1.6 && sp < 30) { L.hx += (vx / sp - L.hx) * Math.min(1, dt * 2.5); L.hz += (vz / sp - L.hz) * Math.min(1, dt * 2.5); }
    else if (sp < 0.5) { var fy = typeof yaw !== 'undefined' ? yaw : 0; L.hx += (-Math.sin(fy) - L.hx) * Math.min(1, dt * 0.6); L.hz += (-Math.cos(fy) - L.hz) * Math.min(1, dt * 0.6); }
    var l = hyp(L.hx, L.hz) || 1; L.hx /= l; L.hz /= l; L.sp = sp;
  }
  /* formación abierta (columna en cuña de 6 puestos, separados ≥3 m) */
  var SLOTS = [[-2.5, 3.5], [2.5, 4.0], [-5.0, 6.0], [5.0, 6.5], [0, 8.5], [-7.5, 8.0]];   /* [lateral, atrás] en metros (≤11 m del jugador) */
  function slotOf(i) {
    var L = S.last, s = SLOTS[i % SLOTS.length], pp = P.g.position, A = S.adv;
    if (A && A.on && !A.offRoute) {                   /* avance autónomo: formación alrededor del ancla */
      var hx = A.hx, hz = A.hz;
      return [A.x - hz * s[0] - hx * (s[1] - 5), A.z + hx * s[0] - hz * (s[1] - 5)];
    }
    var rx = -L.hz, rz = L.hx;                      /* derecha del rumbo */
    return [pp.x + rx * s[0] - L.hx * s[1], pp.z + rz * s[0] - L.hz * s[1]];
  }

  /* ---------------------------------------------------------------------------------------------
     AVANCE AUTÓNOMO DE LA ESCUADRA
     La escuadra no espera a que el jugador abra camino: un «ancla» recorre la ruta del acto
     (K21.routes, orientada hacia el objetivo) y la formación se arma alrededor de ella.
       · Avanza a paso de marcha; bajo fuego (enemigos vivos a ≤24 m del ancla) progresa a saltos lentos.
       · Si el jugador queda >25 m atrás, se detiene, se cubre y lo llama; si el jugador se adelanta,
         el ancla salta a su altura (la escuadra lo sigue).
       · Se detiene a 4 m del final de la ruta (el avance de acto lo sigue disparando el jugador).
     --------------------------------------------------------------------------------------------- */
  var ACTK = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  S.adv = { on: false, ph: -1, path: null, cum: null, s: 0, x: 0, z: 0, hx: 0, hz: -1, waitT: 0, callT: 0, cfg: { lead: 30, spd: 2.3, spdFire: 1.1, fireR: 24 } };
  function advBuild(ph) {
    /* todas las variantes de ruta del acto, orientadas para terminar en el objetivo */
    var A = S.adv, V = VV(), Xo = X(), R = VARESK21.routes || {}, key = ACTK[ph], obj = V.obj ? [V.obj[0] - Xo, V.obj[1]] : null;
    var vars = [], rk = R[key], ref = obj || [P.g.position.x - Xo, P.g.position.z];
    if (rk) for (var v in rk) {
      var r = rk[v]; if (!r || r.length < 2) continue;
      var a0 = r[0], a1 = r[r.length - 1];
      var rr = hyp(a0[0] - ref[0], a0[1] - ref[1]) < hyp(a1[0] - ref[0], a1[1] - ref[1]) ? r.slice().reverse() : r.slice();
      vars.push(rr);
    }
    if (!vars.length && obj) vars.push([[P.g.position.x - Xo, P.g.position.z], obj]);
    if (!vars.length) { A.on = false; return; }
    A.vars = vars.map(function (pts) {
      pts = pts.map(function (q) { return [q[0] + Xo, q[1]]; });
      if (obj && hyp(pts[pts.length - 1][0] - Xo - obj[0], pts[pts.length - 1][1] - obj[1]) > 6) pts.push([obj[0] + Xo, obj[1]]);
      var cum = [0];
      for (var i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      return { path: pts, cum: cum };
    });
    A.ph = ph; A.on = true; A.waitT = 0; A.vi = -1; A.pickT = 0;
    advPick(true);
  }
  /* la escuadra va por la variante de ruta más cercana al jugador; lejos de todas, lo sigue a él */
  function advPick(force) {
    var A = S.adv, pp = P.g.position, best = -1, bd = 1e9;
    for (var i = 0; i < A.vars.length; i++) {
      A.path = A.vars[i].path; A.cum = A.vars[i].cum;
      var sp = advProj(pp.x, pp.z), q = advAt(sp), d = hyp(q[0] - pp.x, q[1] - pp.z);
      if (d < bd) { bd = d; best = i; }
    }
    A.offRoute = bd > 30;
    if (best !== A.vi || force) {
      A.vi = best; A.path = A.vars[best].path; A.cum = A.vars[best].cum;
      A.s = Math.max(0, advProj(pp.x, pp.z) - 3);
    } else { A.path = A.vars[A.vi].path; A.cum = A.vars[A.vi].cum; }
    advPlace();
  }
  function advAt(s) {
    var A = S.adv, P_ = A.path, i = 0;
    while (i + 2 < P_.length && A.cum[i + 1] < s) i++;
    var L = A.cum[i + 1] - A.cum[i] || 1, t = Math.max(0, Math.min(1, (s - A.cum[i]) / L));
    return [P_[i][0] + (P_[i + 1][0] - P_[i][0]) * t, P_[i][1] + (P_[i + 1][1] - P_[i][1]) * t];
  }
  function advProj(x, z) {               /* abscisa del punto (x,z) proyectado sobre la ruta */
    var A = S.adv, P_ = A.path, best = 0, bd = 1e9;
    for (var i = 0; i + 1 < P_.length; i++) {
      var ax = P_[i][0], az = P_[i][1], dx = P_[i + 1][0] - ax, dz = P_[i + 1][1] - az, L2 = dx * dx + dz * dz || 1;
      var t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), qx = ax + dx * t, qz = az + dz * t, d = hyp(x - qx, z - qz);
      if (d < bd) { bd = d; best = A.cum[i] + t * (A.cum[i + 1] - A.cum[i]); }
    }
    return best;
  }
  function advPlace() {
    var A = S.adv, P_ = A.path, s = A.s, i = 0;
    while (i + 2 < P_.length && A.cum[i + 1] < s) i++;
    var L = A.cum[i + 1] - A.cum[i] || 1, t = Math.max(0, Math.min(1, (s - A.cum[i]) / L));
    var dx = P_[i + 1][0] - P_[i][0], dz = P_[i + 1][1] - P_[i][1], l = hyp(dx, dz) || 1;
    var x = P_[i][0] + dx * t, z = P_[i][1] + dz * t;
    A.hx += (dx / l - A.hx) * 0.15; A.hz += (dz / l - A.hz) * 0.15; var hl = hyp(A.hx, A.hz) || 1; A.hx /= hl; A.hz /= hl;
    if (blocked(x, z, 0.8)) { var fs = freeSpot(x, z, 6, function () { return true; }); if (fs) { x = fs[0]; z = fs[1]; } }
    A.x = x; A.z = z;
  }
  var CALLS = ['¡Por aquí! ¡Te cubrimos!', '¡Muévete, marine! ¡No te quedes atrás!', '¡Aquí! ¡Te esperamos!', '¡Vamos, que se va el convoy!'];
  function advTick(dt) {
    var A = S.adv, V = VV();
    if (V.ending || V.ph >= 7) { A.on = false; return; }
    if (A.ph !== V.ph || !A.vars) { advBuild(V.ph); if (!A.on) return; }
    A.pickT -= dt; if (A.pickT <= 0) { A.pickT = 1.5; advPick(false); }
    var pp = P.g.position, total = A.cum[A.cum.length - 1], sP = advProj(pp.x, pp.z);
    if (A.offRoute) { A.waiting = false; return; }      /* fuera de las rutas: formación sobre el jugador */
    /* el jugador se adelanta: la escuadra lo alcanza */
    if (sP > A.s + 3) A.s = Math.min(total - 4, sP - 3);
    var dPl = hyp(pp.x - A.x, pp.z - A.z), behind = A.s - sP;
    /* fuego enemigo cerca del ancla */
    var fire = false;
    try { for (var i = 0; i < enemies.length; i++) { var e = enemies[i]; if (e.hp > 0 && hyp(e.g.position.x - A.x, e.g.position.z - A.z) < A.cfg.fireR) { fire = true; break; } } } catch (e2) { }
    /* que la escuadra no se estire: el ancla espera a los propios */
    var lag = 0, nAl = 0;
    for (var k = 0; k < V.sq.length; k++) { var n = V.sq[k]; if (!squadAlive(n)) continue; nAl++; lag += hyp(n.g.position.x - A.x, n.g.position.z - A.z); }
    lag = nAl ? lag / nAl : 0;
    var wait = behind > A.cfg.lead || dPl > A.cfg.lead + 12;
    if (wait) {
      A.waitT += dt; A.callT -= dt;
      if (A.waitT > 4 && A.callT <= 0) {
        A.callT = 18 + rnd() * 8;
        var who = V.sq.filter(squadAlive)[0];
        if (who) { try { if (typeof say === 'function') say(who.name + ': «' + CALLS[(rnd() * CALLS.length) | 0] + '»', 2.6); } catch (e3) { } }
      }
    } else A.waitT = 0;
    S.adv.waiting = wait;
    if (!wait && lag < 9 && A.s < total - 4) {
      A.s = Math.min(total - 4, A.s + (fire ? A.cfg.spdFire : A.cfg.spd) * dt);
    }
    advPlace();
    /* en espera o bajo fuego: agachados en sus puestos */
    if (wait || fire) for (var j = 0; j < V.sq.length; j++) { var m = V.sq[j]; if (squadAlive(m) && m.s21 && !m.s21.moving && m.act !== 'crouchaim') m.act = 'crouchaim'; }
  }
  S.advTick = advTick;


  /* ---------------------------------------------------------------------------------------------
     COMBATE EN AVANCE · fuego y maniobra (estilo CoD1 / Gears)
     Antes la orden de fuego se evaluaba cada ~1,5 s y fire30 descuenta su enfriamiento sólo cuando se
     lo llama: un aliado tardaba decenas de segundos en disparar. Ahora:
       · cada aliado elige un blanco con línea de tiro (≤90 m) cada 0,5 s y fire30 corre cada fotograma;
       · en marcha dispara a media cadencia; parado o a cubierto, a cadencia completa;
       · en contacto la escuadra se parte en dos binomios: uno salta a la cobertura siguiente y el otro
         lo cubre agachado; se alternan cada 3,5-5 s. Nadie tira si el jugador está en la línea de fuego.
     --------------------------------------------------------------------------------------------- */
  S.cmb = { team: 0, t: 0, contact: false, thr: null, cfg: { range: 90, contactR: 60, moveFire: 0.5 }, ev: { shots: 0, bounds: 0, cover: 0 } };
  function cmbPre(dt) {
    var C = S.cmb, pp = P.g.position, A = S.adv, best = null, bd = C.cfg.contactR;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i]; if (!alive(e)) continue;
      var d = Math.min(hyp(e.g.position.x - pp.x, e.g.position.z - pp.z), A && A.on ? hyp(e.g.position.x - A.x, e.g.position.z - A.z) : 1e9);
      if (d < bd) { bd = d; best = e; }
    }
    var was = C.contact; C.contact = !!best;
    if (best) C.thr = [best.g.position.x, best.g.position.z];
    if (!C.contact) return;
    C.t -= dt;
    if (!was || C.t <= 0) {
      C.team ^= 1; C.t = 3.5 + rnd() * 1.5; C.ev.bounds++;
      var V = VV(); for (var k = 0; k < V.sq.length; k++) if (V.sq[k] && V.sq[k].s21) { V.sq[k].s21.slotT = 0; V.sq[k].s21.cvp = null; }
    }
  }
  /* puesto en combate: el binomio que cubre se queda en una cobertura cercana; el que avanza busca
     la cobertura más próxima a su puesto de formación */
  var usedCv = [];
  function cmbSlot(i, n, st, s0) {
    var C = S.cmb; if (!C.contact || !C.thr || typeof cover33 !== 'function') { st.ow = false; return s0; }
    var p = n.g.position, ow = (i % 2) !== C.team, pp = P.g.position;
    /* si el jugador ya se fue lejos, nadie se queda clavado en una cobertura: se sigue la formación */
    if (hyp(pp.x - p.x, pp.z - p.z) > 28 || hyp(pp.x - s0[0], pp.z - s0[1]) > 28) { st.ow = false; st.cvp = null; return s0; }
    st.ow = ow;
    if (!st.cvp) {
      if (i === 0) usedCv.length = 0;
      var c = ow ? cover33(p.x, p.z, C.thr[0], C.thr[1], usedCv, 6) : cover33(s0[0], s0[1], C.thr[0], C.thr[1], usedCv, 7);
      st.cvp = c ? [c[0], c[1]] : (ow ? [p.x, p.z] : null);
      if (c) { usedCv.push([c[0], c[1]]); S.cmb.ev.cover++; }
    }
    return st.cvp || s0;
  }
  function cmbPost(dt) {
    var C = S.cmb, V = VV(), pp = P.g.position;
    for (var i = 0; i < V.sq.length; i++) {
      var n = V.sq[i]; if (!squadAlive(n)) continue;
      var st = n.s21; if (!st || st.melee || (n.dive21 && n.dive21 > V.T)) continue;
      if (n.role21 === 'medic' && n.healT > 0) continue;
      armSquad(n);
      var p = n.g.position;
      st.tgT = (st.tgT || rnd() * 0.5) - dt;
      if (st.tgT <= 0) {
        st.tgT = 0.45 + rnd() * 0.2; st.tg = null;
        var bd = n.role21 === 'mg' ? 110 : C.cfg.range;
        for (var j = 0; j < enemies.length; j++) {
          var e = enemies[j]; if (!alive(e)) continue;
          var d = hyp(e.g.position.x - p.x, e.g.position.z - p.z);
          if (d >= bd) continue;
          if (typeof losClear === 'function' && !losClear(p.x, p.y + 1.35, p.z, e.g.position.x, e.g.position.y + 1.2, e.g.position.z)) continue;
          bd = d; st.tg = e;
        }
      }
      var t = st.tg; if (!alive(t)) { st.tg = null; continue; }
      var q = t.g.position, dist = hyp(q.x - p.x, q.z - p.z);
      if (typeof plf33 === 'function' && plf33(p, q)) continue;          /* el jugador está en la línea de fuego */
      var mv = st.moving && n.tgt;
      if (!mv) { n.f = Math.atan2(q.x - p.x, q.z - p.z); n.g.rotation.y = n.f; if (n.act !== 'crouch') n.act = st.ow || C.contact ? 'crouchaim' : 'aim'; }
      if (n.rl > 0) continue;
      var cd0 = n.cd;
      try { fire30(n, t, dist, mv ? dt * C.cfg.moveFire : dt); } catch (er) { }
      if (n.cd > (cd0 || 0) + 0.2) C.ev.shots++;
    }
  }
  S.cmbPre = cmbPre; S.cmbPost = cmbPost;
  /* cola de efectos diferidos (later13): fire30 resuelve cada bala ahí (trazadora, sonido e impacto).
     Los niveles 13-18 la vacían en su fxNN; el XXI no la vaciaba nunca, así que los disparos de la
     escuadra quedaban encolados sin efecto (y la cola crecía sin fin). */
  function drainQ(dt) {
    try {
      if (typeof L13 === 'undefined' || !L13.tq || !L13.tq.length) return;
      var q = L13.tq, due = [], keep = [];
      for (var i = 0; i < q.length; i++) { q[i].t -= dt; (q[i].t <= 0 ? due : keep).push(q[i]); }
      L13.tq = keep;
      for (var j = 0; j < due.length; j++) { try { due[j].f(); } catch (e) { S.ev.qErr = (S.ev.qErr || 0) + 1; } }
      S.ev.qRun = (S.ev.qRun || 0) + due.length;
    } catch (e2) { }
  }
  /* armas de la escuadra: el sargento lleva pistola (se la desenfunda), subfusil y MG con cargador real */
  function armSquad(n) {
    if (n.wpn === 'p' && !n.pis) { try { if (typeof draw12 === 'function') draw12(n, true); } catch (e) { } if (!n.pis && n.rif) n.wpn = 'r'; }
    if (n.mag == null || n.mag !== n.mag) { try { n.mag = (typeof MAG30 !== 'undefined' && MAG30[n.wpn]) || (n.wpn === 'lmg' ? 50 : n.wpn === 'smg' ? 32 : 5); } catch (e) { n.mag = 5; } }
  }


  /* A* sobre blockedAt (celdas de 1,6 m, caja acotada, tope de expansiones) */
  function plan(x0, z0, x1, z1, rad) {
    var t0 = performance.now();
    if (hyp(x1 - x0, z1 - z0) > 70) { S.ev.planFar = (S.ev.planFar || 0) + 1; return null; }   /* lejos: lo resuelve el reagrupe fuera de cámara */
    var C = 1.6, pad = 22;
    var minx = Math.min(x0, x1) - pad, minz = Math.min(z0, z1) - pad;
    var nx = Math.ceil((Math.max(x0, x1) + pad - minx) / C) + 1, nz = Math.ceil((Math.max(z0, z1) + pad - minz) / C) + 1;
    while (nx * nz > 12000) { C *= 1.25; nx = Math.ceil((Math.max(x0, x1) + pad - minx) / C) + 1; nz = Math.ceil((Math.max(z0, z1) + pad - minz) / C) + 1; }
    var N = nx * nz, g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), cl = new Uint8Array(N), bl = new Int8Array(N);
    function cx(i) { return minx + (i % nx) * C; } function cz(i) { return minz + Math.floor(i / nx) * C; }
    function isB(i) { if (bl[i] === 0) bl[i] = blocked(cx(i), cz(i), rad) ? 2 : 1; return bl[i] === 2; }
    function idx(x, z) { return Math.max(0, Math.min(nz - 1, Math.round((z - minz) / C))) * nx + Math.max(0, Math.min(nx - 1, Math.round((x - minx) / C))); }
    var s = idx(x0, z0), t = idx(x1, z1);
    /* meta libre más cercana */
    if (isB(t)) { var bt = -1, bd = 1e9; for (var dz = -4; dz <= 4; dz++) for (var dx = -4; dx <= 4; dx++) { var ix = (t % nx) + dx, iz = Math.floor(t / nx) + dz; if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) continue; var q = iz * nx + ix; if (!isB(q) && dx * dx + dz * dz < bd) { bd = dx * dx + dz * dz; bt = q; } } if (bt >= 0) t = bt; }
    var heap = [], push = function (i, f) { heap.push([f, i]); var k = heap.length - 1; while (k > 0) { var p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; var tmp = heap[p]; heap[p] = heap[k]; heap[k] = tmp; k = p; } };
    var pop = function () { var top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; var k = 0; for (; ;) { var l = 2 * k + 1, r = l + 1, m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; var tmp = heap[m]; heap[m] = heap[k]; heap[k] = tmp; k = m; } } return top; };
    var tx = cx(t), tz = cz(t);
    g[s] = 0; push(s, hyp(cx(s) - tx, cz(s) - tz));
    var exp = 0, found = false, DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
    while (heap.length && exp < 2000) {
      var cur = pop()[1]; if (cl[cur]) continue; cl[cur] = 1; exp++;
      if (cur === t) { found = true; break; }
      var ci = cur % nx, cj = Math.floor(cur / nx);
      for (var k = 0; k < 8; k++) {
        var ni = ci + DX[k], nj = cj + DZ[k]; if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
        var nq = nj * nx + ni; if (cl[nq] || isB(nq)) continue;
        if (k >= 4 && (isB(cj * nx + ni) || isB(nj * nx + ci))) continue;
        var ng = g[cur] + (k < 4 ? 1 : 1.414);
        if (ng < g[nq]) { g[nq] = ng; from[nq] = cur; push(nq, ng + hyp(cx(nq) - tx, cz(nq) - tz)); }
      }
    }
    var path = null;
    if (found) {
      var pts = [], c = t; while (c !== -1 && c !== s) { pts.push([cx(c), cz(c)]); c = from[c]; } pts.reverse();
      /* estirado (string pulling) */
      var out = [], ax = x0, az = z0, i = 0;
      while (i < pts.length) { var j = pts.length - 1; while (j > i && !segFree(ax, az, pts[j][0], pts[j][1], rad)) j--; out.push(pts[j]); ax = pts[j][0]; az = pts[j][1]; i = j + 1; }
      path = out;
    }
    if (!path) S.ev.planFail = (S.ev.planFail || 0) + 1;
    var d = performance.now() - t0; S.ev.plan++; S.ev.planMs += d; if (d > S.ev.planMsMax) S.ev.planMsMax = d;
    return path;
  }
  S.plan = plan;

  function safeTeleport(n, why) {
    /* último recurso: punto de navegación libre, fuera de cámara, cerca del jugador, sin pisar a otros */
    var pp = P.g.position, L = S.last, V = VV(), best = null;
    for (var pass = 0; pass < 2 && !best; pass++) {
      for (var k = 0; k < 40 && !best; k++) {
        var r = 6 + rnd() * 10, a = Math.atan2(-L.hz, -L.hx) + (rnd() - 0.5) * (pass ? 6.28 : 3.6);   /* detrás del rumbo */
        var x = pp.x + Math.cos(a) * r, z = pp.z + Math.sin(a) * r;
        if (blocked(x, z, 0.9)) continue;
        if (!segFree(pp.x, pp.z, x, z, 0.4) && pass === 0) continue;                                 /* alcanzable a pie */
        if (camView(x, 1.4, z, 200) && pass === 0) continue;                                          /* fuera de cámara */
        var ok = true;
        for (var i = 0; i < V.sq.length && ok; i++) { var q = V.sq[i]; if (q !== n && q && q.g && hyp(q.g.position.x - x, q.g.position.z - z) < 1.8) ok = false; }
        for (var j = 0; j < enemies.length && ok; j++) { var e = enemies[j]; if (e && e.hp > 0 && hyp(e.g.position.x - x, e.g.position.z - z) < 7) ok = false; }
        if (ok) best = [x, z];
      }
    }
    if (!best) return false;
    n.g.position.set(best[0], pp.y, best[1]);
    n.vx = n.vz = 0; n.tgt = null;
    var st = n.s21; if (st) { st.path = null; st.hist.length = 0; st.stuckT = 0; st.lvl = 0; }
    S.ev.tele++;
    S.tel.push([Math.round(V.T), n.name, why, Math.round(best[0] - X()), Math.round(best[1])]);
    if (S.tel.length > 12) S.tel.shift();
    return true;
  }

  function allyInit(n) {
    return { hist: [], t: 0, stuckT: 0, lvl: 0, path: null, pi: 0, pgoal: null, moving: false, slot: null, slotT: 0, planReq: 0, still: 0, stillMax: 0, bayCd: 0, foe: null, foeT: 0 };
  }
  function allyTick(dt) {
    var t0 = performance.now(), V = VV(), pp = P.g.position;
    heading(dt);
    try { advTick(dt); } catch (eA) { S.adv.on = false; }
    try { cmbPre(dt); } catch (eC) { S.cmb.contact = false; }
    var sq = V.sq, i, n, st, planned = 0;
    for (i = 0; i < sq.length; i++) {
      n = sq[i];
      if (!squadAlive(n)) continue;
      st = n.s21 || (n.s21 = allyInit(n));
      if (n.dive21 && n.dive21 > V.T) continue;                       /* se tiran cuerpo a tierra (guion) */
      if (n.act === 'crouch' && n.role21 === 'medic' && n.healT > 0) continue;   /* sanitario curando */
      var p = n.g.position;
      /* puesto en la formación (se revalida cada 0,7 s: si cae en un obstáculo, punto libre más cercano) */
      st.slotT -= dt;
      if (st.slotT <= 0 || !st.slot) {
        st.slotT = 0.7;
        var s0 = slotOf(i);
        if (blocked(s0[0], s0[1], 0.6)) { var fs = freeSpot(s0[0], s0[1], 8, function (x, z) { return true; }); if (fs) s0 = fs; }
        st.slot = cmbSlot(i, n, st, s0);
      }
      var dS = hyp(st.slot[0] - p.x, st.slot[1] - p.z), dP = hyp(pp.x - p.x, pp.z - p.z);
      st.moving = st.moving ? dS > (st.cvp ? 0.9 : 2.2) : dS > (st.cvp ? 1.6 : S.cfg.leash);
      /* cuerpo a cuerpo: si hay un enemigo a ≤6 m se acerca a rematarlo con la bayoneta */
      var foe = st.foe && alive(st.foe) ? st.foe : null, fd = foe ? hyp(foe.g.position.x - p.x, foe.g.position.z - p.z) : 1e9;
      if (foe && fd < 6 && fd > 1.6 && dP < 40) { n.tgt = [foe.g.position.x, foe.g.position.z]; n.sp = 5.2; n.act = 'run'; st.melee = true; continue; }
      st.melee = false;
      if (!st.moving) { if (n.tgt) n.tgt = null; st.path = null; if (n.act === 'run') n.act = 'crouchaim'; st.hist.length = 0; st.stuckT = 0; st.lvl = 0; st.t = 0; continue; }
      /* ruta: directa si está libre; si no, A* (máx. 1 por fotograma) */
      var wp;
      if (segFree(p.x, p.z, st.slot[0], st.slot[1], 0.5)) { st.path = null; wp = st.slot; }
      else {
        if (!st.path || !st.pgoal || hyp(st.pgoal[0] - st.slot[0], st.pgoal[1] - st.slot[1]) > 7 || st.pi >= st.path.length) {
          if (planned < 1 && time >= (st.planReq || 0)) {
            planned++; st.planReq = time + 1.2;
            st.path = plan(p.x, p.z, st.slot[0], st.slot[1], 0.55); st.pi = 0; st.pgoal = st.slot.slice();
          }
        }
        wp = st.path && st.pi < st.path.length ? st.path[st.pi] : st.slot;
        if (st.path && hyp(wp[0] - p.x, wp[1] - p.z) < 1.4 && st.pi < st.path.length) { st.pi++; wp = st.pi < st.path.length ? st.path[st.pi] : st.slot; }
      }
      n.tgt = [wp[0], wp[1]];
      n.sp = dS > 30 ? 6.6 : dS > 12 ? 5.0 : st.cvp ? 5.4 : 4.0;
      n.act = 'run';
      /* detección de trabado por desplazamiento en el tiempo (ventana de 2,5 s) */
      st.t += dt;
      if (st.t >= 0.5) {
        st.t = 0; st.hist.push([p.x, p.z]); if (st.hist.length > 8) st.hist.shift();
        var w = Math.round(S.cfg.stillWin / 0.5);
        if (st.hist.length > w) {
          var h0 = st.hist[st.hist.length - 1 - w], disp = hyp(p.x - h0[0], p.z - h0[1]);
          if (disp < S.cfg.stillDist) {
            st.stuckT += 0.5;
            if (st.lvl === 0) { st.lvl = 1; S.ev.stuck++; S.ev.replan++; st.path = plan(p.x, p.z, st.slot[0], st.slot[1], 0.8); st.pi = 0; st.pgoal = st.slot.slice(); st.planReq = time + 1.5; }
            else if (st.stuckT >= S.cfg.nudgeAfter && st.lvl === 1) {
              st.lvl = 2; S.ev.nudge++;
              var fs2 = freeSpot(p.x, p.z, 4, function (x, z) { return hyp(x - st.slot[0], z - st.slot[1]) < dS + 1; });
              if (fs2) { p.x = fs2[0]; p.z = fs2[1]; }
              n.nav = null; st.path = null;
            }
            if (st.stuckT >= S.cfg.teleAfter && (dS > 10 || dP > 14)) {
              if (!safeTeleport(n, 'trabado ' + st.stuckT.toFixed(0) + 's')) st.stuckT = S.cfg.teleAfter - 2;
            }
          } else { st.stuckT = Math.max(0, st.stuckT - 1.0); if (st.stuckT === 0) st.lvl = 0; }
        }
        /* demasiado lejos y fuera de cámara: reagrupar sin pop-in */
        if (dP > S.cfg.teleFar && !camView(p.x, 1.4, p.z, 400)) safeTeleport(n, 'rezagado ' + Math.round(dP) + ' m');
      }
    }
    /* separación entre bots (y con el jugador) */
    for (i = 0; i < sq.length; i++) {
      var a = sq[i]; if (!squadAlive(a)) continue;
      var ap = a.g.position;
      for (var j = i + 1; j < sq.length; j++) {
        var b = sq[j]; if (!squadAlive(b)) continue;
        var bp = b.g.position, dx = bp.x - ap.x, dz = bp.z - ap.z, d = hyp(dx, dz);
        if (d < S.cfg.sepAlly) {
          if (d < 0.01) { dx = rnd() - 0.5; dz = rnd() - 0.5; d = hyp(dx, dz); }
          var k = Math.min(0.06, (S.cfg.sepAlly - d) * 0.5 * Math.min(1, dt * 8)) / d;
          var ax = ap.x - dx * k, az = ap.z - dz * k, bx = bp.x + dx * k, bz = bp.z + dz * k;
          if (!blocked(ax, az, 0.4)) { ap.x = ax; ap.z = az; }
          if (!blocked(bx, bz, 0.4)) { bp.x = bx; bp.z = bz; }
          S.ev.sepPush++;
        }
      }
      var dpx = ap.x - pp.x, dpz = ap.z - pp.z, dd = hyp(dpx, dpz);
      if (dd < 0.9 && dd > 0.01) { var kk = (0.9 - dd) * 0.3 / dd; var nx2 = ap.x + dpx * kk, nz2 = ap.z + dpz * kk; if (!blocked(nx2, nz2, 0.4)) { ap.x = nx2; ap.z = nz2; } }
    }
    mstat('ally', t0);
  }

  /* fuego aliado: nadie dispara contra su propio parapeto (comprobación de boca de cañón como AI33) */
  function hookFire30() {
    if (typeof fire30 !== 'function' || fire30._x21) return;
    var _f = fire30;
    fire30 = function (n, e, d, dt) {
      try {
        if (level === 21 && n && n.lv === 21 && e && e.g && typeof muzE33 === 'function') {
          var p = n.g.position;
          if (!muzE33(p.x, 1.35, p.z, e.g.position.x, 1.2, e.g.position.z)) { n.cd = 0.35; S.ev.blockedShot++; return; }
        }
      } catch (er) { }
      return _f.apply(this, arguments);
    };
    fire30._x21 = 1;
  }

  /* ================================================================== 3. BAYONETA */
  function pickTarget(e, rng) {
    /* objetivo de la carga: el más cercano entre jugador y aliados vivos */
    var p = e.g.position, pp = P.g.position, V = VV();
    var best = { o: P, x: pp.x, z: pp.z, d: hyp(pp.x - p.x, pp.z - p.z), pl: true };
    for (var i = 0; i < V.sq.length; i++) {
      var n = V.sq[i]; if (!squadAlive(n)) continue;
      var d = hyp(n.g.position.x - p.x, n.g.position.z - p.z);
      if (d < best.d - 2) best = { o: n, x: n.g.position.x, z: n.g.position.z, d: d, pl: false };
    }
    return best.d < rng ? best : null;
  }
  function chgAdopt() {
    var V = VV(), c = V.chargers;
    if (c && c.length) {
      for (var i = c.length - 1; i >= 0; i--) {
        var e = c[i]; c.splice(i, 1);
        if (!e || e.chg21 || !alive(e)) continue;
        e.chg21 = { cd: 0.6, fix: false, t: 0, still: 0, lx: e.g.position.x, lz: e.g.position.z };
        e.kcd = 9; e.bayo21 = true;
        try { if (window.BAY50) BAY50.mark(e, true); } catch (er) { }
        S.chg.push(e); S.ev.chgStart++;
      }
    }
  }
  function chgPre() {
    for (var i = 0; i < S.chg.length; i++) { var e = S.chg[i], c = e.chg21; if (c && e.g) { c.px = e.g.position.x; c.pz = e.g.position.z; } }
  }
  function chgPost(dt) {
    var t0 = performance.now();
    chgAdopt();
    for (var i = S.chg.length - 1; i >= 0; i--) {
      var e = S.chg[i], c = e.chg21;
      if (!alive(e) || !c) { try { if (window.LOCO50 && e && e.g) LOCO50.setMode(e, 'auto'); } catch (er) { } S.chg.splice(i, 1); continue; }
      var p = e.g.position;
      e.kcd = 9; e.cd = Math.max(e.cd || 0, 1.5); e.burst = 0;
      var tg = pickTarget(e, S.cfg.chargeRange);
      c.cd -= dt;
      if (!tg) { c.on = false; continue; }
      /* con línea de visión o a menos de 8 m: carga */
      if (!c.on && !(tg.d < 8 || (typeof losClear === 'function' && losClear(p.x, 1.4, p.z, tg.x, 1.4, tg.z)))) continue;
      if (e.unaware) { e.unaware = false; e.active = true; }
      c.on = true;
      var dx = tg.x - p.x, dz = tg.z - p.z, d = tg.d || 1;
      /* bayoneta calada durante la carrera */
      var bs = 'fixed';
      try { if (window.BAY50) bs = BAY50.state(e); } catch (er) { }
      if (tg.d < S.cfg.chargeFix && bs === 'sheathed' && !c.fix) { c.fix = true; try { BAY50.fix(e); } catch (er) { } }
      try { if (window.LOCO50 && tg.d > S.cfg.bayRange && bs === 'fixed') LOCO50.setMode(e, 'charge'); } catch (er) { }
      e.st = 'adv'; e.tm = 0; e.alert = 0; e.fled = false; e.hold = null;
      if (d > S.cfg.bayRange - 0.4) {
        /* movimiento cinemático sobre el desplazamiento del fotograma (anula lo que haya hecho updE) */
        var sp = (d > 12 ? 5.2 : 4.4) * D(0.88, 1, 1.1);
        var s0 = steer(e, dx, dz, dt), px = (c.px !== undefined ? c.px : p.x), pz = (c.pz !== undefined ? c.pz : p.z);
        p.x = px + s0[0] * sp * dt; p.z = pz + s0[1] * sp * dt;
        try { resolve(p, 0.45); } catch (er) { }
        e.g.rotation.y = angL(e.g.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 9));
        /* anti-trabado del cargador: si no avanza en 3 s, reubicar hacia el objetivo */
        c.still = (hyp(p.x - c.lx, p.z - c.lz) < 0.25 * dt * 30) ? c.still + dt : 0; c.lx = p.x; c.lz = p.z;
        if (c.still > 3) { c.still = 0; var fs = freeSpot(p.x + dx / d * 3, p.z + dz / d * 3, 3); if (fs) { p.x = fs[0]; p.z = fs[1]; } }
      } else {
        p.x = c.px !== undefined ? c.px : p.x; p.z = c.pz !== undefined ? c.pz : p.z;
        e.g.rotation.y = angL(e.g.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 12));
        if (c.cd <= 0) {
          c.cd = D(S.cfg.bayCdP * 1.1, S.cfg.bayCdP, S.cfg.bayCdP * 0.8);
          S.ev.chgThrust++;
          var hit = true;
          try { if (window.BAY50 && BAY50.state(e) === 'fixed') hit = BAY50.thrust(e, tg.pl ? { g: P.g } : tg.o); else hit = rnd() < 0.7; } catch (er) { hit = true; }
          if (hit) {
            S.ev.chgHit++;
            var dm = D(20, 26, 32);
            if (tg.pl) {
              var parry = rnd() < 0.2; if (parry) say2('¡Forcejeo! ¡Aparta el fusil!', 1.4);
              try { hitP(parry ? dm * 0.5 : dm); } catch (er) { }
              try { shake = Math.max(shake || 0, 0.8); } catch (er) { }
            } else hurtAllyX(tg.o, dm * 2.2);
            try { burst(tg.x, 1.3, tg.z, 0xd02020, 6, 0.25, 4); } catch (er) { }
            sfxMetal(tg.x, tg.z, 0.8);
          } else sfxMetal(tg.x, tg.z, 0.4);
        }
      }
    }
    mstat('chg', t0);
  }
  function sfxMetal(x, z, vol) {
    try {
      if (typeof samp34 === 'function' && typeof ac !== 'undefined' && ac) { samp34(Math.random() < 0.5 ? 'ld_metal' : 'ex_metal', vol || 0.6, 1.1, x, z); S.ev.audio.metal = (S.ev.audio.metal || 0) + 1; }
      else if (typeof snd === 'function') snd(240, 0.1, 'square', 0.06);
    } catch (e) { }
  }
  /* bots: estocada con BAY50 al enemigo a ≤2,6 m */
  var bayT = 0;
  function allyBay(dt) {
    bayT -= dt; if (bayT > 0) return; bayT = 0.2;
    var t0 = performance.now(), V = VV();
    for (var i = 0; i < V.sq.length; i++) {
      var n = V.sq[i]; if (!squadAlive(n)) continue;
      var st = n.s21; if (!st) continue;
      st.bayCd = Math.max(0, st.bayCd - 0.2);
      var p = n.g.position, best = null, bd = 9;
      for (var j = 0; j < enemies.length; j++) { var e = enemies[j]; if (!alive(e)) continue; var d = hyp(e.g.position.x - p.x, e.g.position.z - p.z); if (d < bd) { bd = d; best = e; } }
      st.foe = best;
      if (!best) continue;
      if (bd < 6) { try { if (window.BAY50 && BAY50.state(n) === 'sheathed') { BAY50.mark(n, true); BAY50.fix(n); } } catch (er) { } }
      if (bd <= S.cfg.bayRange + 0.3 && st.bayCd <= 0) {
        st.bayCd = D(S.cfg.bayCdA * 1.2, S.cfg.bayCdA, S.cfg.bayCdA * 0.85);
        S.ev.allyThrust++;
        var hit = true;
        try { if (window.BAY50 && BAY50.state(n) === 'fixed') hit = BAY50.thrust(n, best); else hit = rnd() < 0.6; } catch (er) { }
        n.g.rotation.y = Math.atan2(best.g.position.x - p.x, best.g.position.z - p.z);
        if (hit) {
          S.ev.allyHit++;
          try { hurt(best, D(50, 62, 70), 'm', { name: n.name, g: n.g }); best.stun = 0.4; burst(best.g.position.x, 1.2, best.g.position.z, 0xaa2a1a, 4, 0.25, 2); } catch (er) { }
          sfxMetal(best.g.position.x, best.g.position.z, 0.7);
        }
      }
    }
    mstat('bay', t0);
  }
  /* jugador: MEL con cualquier arma (con fusil = bayoneta original; con subfusil/pistola = culatazo) */
  var buttCd = 0;
  function hookMelee() {
    if (typeof melee !== 'function' || melee._x21) return;
    var _m = melee;
    melee = function () {
      if (level === 21 && playing) {
        S.ev.pPlayerBay++;
        if (P.cur !== 'rifle') { butt(); return; }
        var hp0 = 0; for (var i = 0; i < enemies.length; i++) hp0 += enemies[i].hp;
        S.pend = { t: time + 0.8, hp0: hp0 };
      }
      return _m.apply(this, arguments);
    };
    melee._x21 = 1;
  }
  function butt() {
    if (time < buttCd || P.roll > 0) return;
    buttCd = time + 0.8;
    var pp = P.g.position, fx = -Math.sin(yaw), fz = -Math.cos(yaw), hit = 0;
    for (var i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i]; if (!alive(e)) continue;
      var dx = e.g.position.x - pp.x, dz = e.g.position.z - pp.z, d = hyp(dx, dz) || 1;
      if (d < 2.7 && (dx * fx + dz * fz) / d > 0.35) { hurt(e, 42, 'm'); e.stun = 0.35; hit++; try { burst(e.g.position.x, 1.3, e.g.position.z, 0xff4433, 5, 0.3, 4); } catch (er) { } }
    }
    S.ev.butt++; if (hit) S.ev.pPlayerHit += hit;
    try { P.bt = -1; shake = Math.max(shake || 0, hit ? 0.5 : 0.2); snd(hit ? 220 : 160, 0.1, 'square', 0.07); } catch (er) { }
    if (hit) sfxMetal(pp.x + fx, pp.z + fz, 0.6);
  }
  function hookShoot() {
    if (typeof shootSol !== 'function' || shootSol._x21) return;
    var _s = shootSol;
    shootSol = function (e) { if (level === 21 && e && e.chg21) return; return _s.apply(this, arguments); };
    shootSol._x21 = 1;
  }

  /* ================================================================== 4. PANZERFAUST */
  function pzfDepots() {
    /* depósitos del acto: el original (marcador «Coger Panzerfaust») + uno propio en el acto V */
    var V = VV(), ph = V.ph, d = S.pzf.d;
    for (var i = d.length - 1; i >= 0; i--) if (d[i].ph !== ph) d.splice(i, 1);
    if (d.length) return;
    for (var k = 0; k < V.works.length; k++) { var w = V.works[k]; if (/Panzerfaust/.test(w.lbl || '')) d.push({ w: w, ph: ph, own: false, rest: 0 }); }
    if (ph === 4 && !d.length) {
      var c = VARESK21.CPS21[4], sp = freeSpot(X() + c[0] + 8, c[1] - 6, 14);
      if (sp) {
        var mesh = null;
        try {
          mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.6, 10), new THREE.MeshBasicMaterial({ color: 0x9ad06a, transparent: true, opacity: 0.6 }));
          mesh.position.set(sp[0], 0.9, sp[1]); V.g.add(mesh);
        } catch (e) { }
        var w2 = { x: sp[0], z: sp[1], r: 3.2, lbl: '[E] Coger Panzerfaust (depósito de la estación)', done: false, mesh: mesh, t: 0, dur: 1.2, onDone: function () { S.pzf.give(); } };
        V.works.push(w2); d.push({ w: w2, ph: ph, own: true, rest: 0 });
      }
    }
    S.pzf.picks = 0; S.pzf.cd = 0;
    /* el onDone original fija P.pzf = 2 (que fireFaust21 consumía entero): se normaliza a 1 carga por recogida */
    for (var j = 0; j < d.length; j++) if (!d[j].own && !d[j].wrapped) {
      (function (dd) {
        var od = dd.w.onDone; dd.wrapped = true;
        dd.w.onDone = function () { try { od(); } catch (e) { } S.pzf.give(); };
      })(d[j]);
    }
  }
  S.pzf.give = function () {
    try { P.pzf = 1; P.pzfOn = true; } catch (e) { }
    S.pzf.picks++; S.ev.pzfPick++;
    try { feed2('★ Panzerfaust recogido (' + S.pzf.picks + '/' + S.cfg.pzfMax + ' en este acto)'); } catch (e) { }
  };
  var lastUsed = 0, rocketT = 0;
  function pzfTick(dt) {
    var t0 = performance.now(), V = VV(), Z = S.pzf;
    if (V.ph !== 3 && V.ph !== 4) { Z.d.length = 0; return; }
    pzfDepots();
    if (P.pzf > 1) P.pzf = 1;                     /* una carga por recogida: sin acumular */
    if (V.pzfUsed > lastUsed) {
      lastUsed = V.pzfUsed; Z.fired = time; rocketT = time;
      Z.cd = S.cfg.pzfCooldown;
      try { P.pzf = 0; P.pzfOn = false; } catch (e) { }
      feed2('Panzerfaust gastado · depósito se repone en ' + S.cfg.pzfCooldown + ' s');
    }
    if (Z.cd > 0) Z.cd -= dt;
    /* reposición: el depósito vuelve a estar disponible tras el cooldown, si no llevás uno, no hay otro cohete en vuelo,
       el blindado sigue vivo y no se superó el tope por acto (sin duplicar infinitos) */
    var tankLive = V.tank && V.tank.alive;
    for (var i = 0; i < Z.d.length; i++) {
      var dp = Z.d[i], w = dp.w;
      if (w.done && !(P.pzf > 0) && Z.cd <= 0 && time - rocketT > 5 && tankLive && Z.picks < S.cfg.pzfMax && V.pzfUsed >= Z.picks) {
        w.done = false; if (w.mesh) w.mesh.visible = true;
        S.ev.pzfRestock++; feed2('Depósito de municiones repuesto: hay otro Panzerfaust');
      }
    }
    /* el depósito habilitado solo se muestra si hace falta */
    for (var j = 0; j < Z.d.length; j++) { var ww = Z.d[j].w; if (!ww.done && ww.mesh) ww.mesh.visible = true; }
    mstat('pzf', t0);
  }

  /* ================================================================== 5. SPAWNS (auditoría al nacer) */
  var EXEMPT = /^(p2d|amb|wnd|chg\d*|mg\w*)$/;
  function auditSpawns() {
    var t0 = performance.now();
    if (!S.seen) S.seen = new WeakSet();
    var pp = P.g.position, V = VV(), any = false;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i]; if (!e || !e.g || S.seen.has(e)) continue;
      S.seen.add(e); any = true;
      var tag = e.t13 || '';
      if (EXEMPT.test(tag) || e.hold || e.lock) continue;
      var p = e.g.position, d = hyp(p.x - pp.x, p.z - pp.z);
      var needNear = d < S.cfg.minSpawnD;
      var needView = d < S.cfg.viewD && camView(p.x, 1.4, p.z, S.cfg.viewD);
      var stacked = false;
      for (var j = 0; j < enemies.length && !stacked; j++) { var o = enemies[j]; if (o !== e && o && o.g && S.seen.has(o) && hyp(o.g.position.x - p.x, o.g.position.z - p.z) < S.cfg.sepEnemy) stacked = true; }
      if (!needNear && !needView && !stacked) continue;
      var sp = freeSpot(p.x, p.z, 28, function (x, z) {
        if (hyp(x - pp.x, z - pp.z) < S.cfg.minSpawnD) return false;
        if (hyp(x - pp.x, z - pp.z) < S.cfg.viewD && camView(x, 1.4, z, S.cfg.viewD)) return false;
        for (var k = 0; k < enemies.length; k++) { var q = enemies[k]; if (q !== e && q && q.g && hyp(q.g.position.x - x, q.g.position.z - z) < S.cfg.sepEnemy) return false; }
        return true;
      });
      if (sp) { p.x = sp[0]; p.z = sp[1]; S.ev.spawnFix++; if (needNear) S.ev.spawnNear++; if (needView) S.ev.spawnView++; if (stacked) S.ev.spawnStack++; }
    }
    mstat('aud2', t0);
  }
  S.auditNow = auditSpawns;

  /* ================================================================== 6. FLUJO DE MISIÓN (watchdog + guardas de fase) */
  function relocateEnemy(e, why) {
    var pp = P.g.position, V = VV(), r = V.ph, names = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VII'];
    var routes = VARESK21.routes[names[r]] || VARESK21.routes.VII, pts = [];
    for (var k in routes) for (var i = 0; i < routes[k].length; i++) pts.push(routes[k][i]);
    var best = null, bd = 1e9;
    for (var j = 0; j < pts.length; j++) {
      var x = X() + pts[j][0], z = pts[j][1], d = hyp(x - pp.x, z - pp.z);
      if (d < S.cfg.minSpawnD + 6 || d > 140) continue;
      if (d < S.cfg.viewD && camView(x, 1.4, z, S.cfg.viewD)) continue;
      if (d < bd) { bd = d; best = [x, z]; }
    }
    if (!best) return false;
    var fs = freeSpot(best[0], best[1], 8);
    if (!fs) return false;
    e.g.position.set(fs[0], 0, fs[1]); e.vx = e.vz = 0; S.ev.wdRelocate++;
    return true;
  }
  function slay(e, why) {
    S.ev.wdKill++;
    try { hurt(e, 99999, 'x'); } catch (er) { }
    feed2('(un enemigo atascado fuera de combate se da por abatido)');
  }
  function watchdog(dt) {
    var t0 = performance.now(), V = VV(), pp = P.g.position, W0 = null;
    S.wd.t -= dt; if (S.wd.t > 0) return; S.wd.t = 0.5;
    var n = enemies.length; if (!n) { mstat('wd', t0); return; }
    var per = Math.max(2, Math.ceil(n / 4));
    for (var c = 0; c < per; c++) {
      S.wd.i = (S.wd.i + 1) % n; var e = enemies[S.wd.i]; if (!e || !e.g || e.hp <= 0) continue;
      var p = e.g.position, w = e.wd21 || (e.wd21 = { x: p.x, z: p.z, t: time, born: time });
      var fell = !isFinite(p.x + p.y + p.z) || p.y < -3 || hyp(p.x - WC.x, p.z - WC.z) > WC.r - 4 || p.y > 40;
      if (fell) { if (!relocateEnemy(e, 'caído')) { e.g.position.set(w.x, 0, w.z); } continue; }
      if (hyp(p.x - w.x, p.z - w.z) > 1.5) { w.x = p.x; w.z = p.z; w.t = time; continue; }
      var still = time - w.t;
      if (e.hold || e.lock || e.wound21 || (e.chg21 && !e.chg21.on)) continue;      /* puestos fijos legítimos */
      var dP = hyp(p.x - pp.x, p.z - pp.z);
      var vis = dP < 60 && camView(p.x, 1.4, p.z, 70);
      var legit = e.st === 'cover' || e.st === 'hide' || e.st === 'peek' || e.st === 'fire' || (e.a33 && /COVER|HOLD|SUPPRESS|AIM|FIRE|PEEK|RIF|MELEE/.test(String(e.a33.s)));
      if (still > S.cfg.nearDead && !vis && dP > 20 && !legit) {
        /* quieto largo rato y fuera de vista: reubicar hacia una ruta del sector; si persiste, se da por muerto */
        if (!w.rel) { w.rel = 1; w.t = time; if (relocateEnemy(e, 'trabado')) continue; }
        else if (still > S.cfg.goneDead - S.cfg.nearDead + 20) { slay(e, 'trabado'); continue; }
      }
    }
    /* guardas de fase: ninguna condición de avance depende de un enemigo atascado o de un fallo de los morteros */
    var alive = 0; for (var q = 0; q < enemies.length; q++) if (enemies[q] && enemies[q].hp > 0) alive++;
    var cap = S.cfg.phaseCap[V.ph];
    if (cap && V.T > cap && !V.ev.cap21) {
      var thr = V.ph === 2 ? 3 : V.ph === 4 ? 5 : 99;
      if (alive > thr) {
        V.ev.cap21 = 1; S.ev.phaseGuard++;
        var list = enemies.filter(function (e2) { return e2 && e2.hp > 0 && !e2.chg21; }).sort(function (a, b) { return hyp(b.g.position.x - pp.x, b.g.position.z - pp.z) - hyp(a.g.position.x - pp.x, a.g.position.z - pp.z); });
        var kill = Math.max(0, alive - thr);
        for (var z = 0; z < list.length && kill > 0; z++, kill--) slay(list[z], 'cap');
        feed2('El mando da por neutralizados a los rezagados del sector · avanzad');
      }
    }
    if (V.ph === 6 && !V.mortarUsed && V.T > S.cfg.mortarCap && !V.ev.mortCap21) {
      V.ev.mortCap21 = 1; V.mortarUsed = 1; S.ev.phaseGuard++;
      radio21b('Apoyo de morteros asumido por la batería. Seguid hacia el muelle.');
    }
    mstat('wd', t0);
  }
  function radio21b(t) { try { if (typeof talk === 'function') talk([['RADIO', t, 3.6]]); else say2('RADIO: ' + t, 3.6); } catch (e) { } try { if (window.AUDIO_VGAI) AUDIO_VGAI.playEvent('radio_call', { vol: 0.6 }); } catch (e2) { } }

  /* El marcador/brújula debe apuntar a lo que realmente hace avanzar el acto (zonas de advanceCheck21):
       I: la zona exige x>-158 (el marcador original estaba en -165); VI/VII: la zona está en S7p(60,-904)=(427,-228),
       a 31,3 m del marcador original (radio 30) → nunca se cumplía parado en el marcador.
       II tras radio+MG: ir al este; IV: primero el blindado, luego la salida este. */
  function objFix() {
    var V = VV(), ph = V.ph, x = null, z = null, key = '';
    if (V.T < 1.2) S.objKey = '';
    if (ph === 0) { x = -140; z = -258; key = 'a'; }
    else if (ph === 1 && V.radioDone && V.mgDown) { x = -25; z = -300; key = 'b'; }
    else if (ph === 3) {
      var tk = V.tank, hasP = P.pzf > 0;
      if (tk && tk.alive) { if (hasP) { x = tk.g.position.x - X(); z = tk.g.position.z; key = 't' + ((x / 12) | 0); } }
      else { x = 150; z = -150; key = 'e'; }
    }
    else if (ph === 6) { x = 427; z = -228; key = 'f'; }
    if (x === null) { S.objKey = ''; return; }
    var kk = ph + key; if (S.objKey === kk) return; S.objKey = kk;
    try { obj9(V.ot, X() + x, z); V.obj = [X() + x, z]; } catch (e) { }
  }

  /* HUD de objetivos: texto del acto + estado vivo (cada 0,5 s) */
  function hudTick(dt) {
    S.hud.t -= dt; if (S.hud.t > 0) return; S.hud.t = 0.5;
    var t0 = performance.now(), V = VV();
    try { objFix(); } catch (e0) { }
    try {
      var oe = document.getElementById('obj'); if (!oe || !V.ot || V.work) return;
      var alive = 0; for (var i = 0; i < enemies.length; i++) if (enemies[i] && enemies[i].hp > 0) alive++;
      var ph = V.ph, ex = [], own = S.sectorOwner(ph);
      if (own) ex.push('Fuerza: ' + S.facName(own));
      if (ph === 0) ex.push('Enemigos: ' + alive + (alive > 3 ? ' (limpiad hasta 3 o cruzad la plaza)' : ' · cruzad a la Plaza'));
      else if (ph === 1) ex.push('Radio ' + (V.radioDone ? '✔' : '✘') + ' · MG08 ' + (V.mgDown ? '✔' : '✘'));
      else if (ph === 2) ex.push('Enemigos: ' + alive + ' (hasta 3 para salir)');
      else if (ph === 3 || ph === 4) {
        var tk = V.tank, Z = S.pzf;
        ex.push('Blindado ' + (tk ? (tk.alive ? 'VIVO ' + Math.max(0, Math.round(tk.hp / tk.maxhp * 100)) + '%' : 'DESTRUIDO ✔') : '—'));
        if (tk && tk.alive) ex.push(P.pzf > 0 ? 'Panzerfaust en mano (Q arma/FUEGO)' : (Z.cd > 0 ? 'Depósito se repone en ' + Math.ceil(Z.cd) + ' s' : 'Panzerfaust: volved al depósito [E]'));
        if (ph === 4) ex.push('Enemigos: ' + alive);
      } else if (ph === 5) ex.push('Defensa: ' + Math.max(0, Math.round(V.holdGoal - V.holdT)) + ' s');
      else if (ph === 6) ex.push('Morteros: ' + (V.mortarMax - V.mortarAsk) + '/' + V.mortarMax + (V.mortarUsed ? ' · fuego pedido ✔' : ' · pedid fuego [E]'));
      else if (ph === 7) { var dd = hyp(P.g.position.x - (X() + 375), P.g.position.z + 170); ex.push('Camión a ' + Math.round(dd) + ' m'); }
      var txt = V.ot + '  ·  ' + ex.join(' · ');
      if (oe.textContent !== txt) oe.textContent = txt;
    } catch (e) { }
    mstat('hud', t0);
  }

  /* ================================================================== 7. AUDIO AMBIENTAL */
  /* Pistas usadas (todas existentes en el repo; ninguna nueva):
       SND35B  amb_wind, amb_wave, amb_fire  — bucles continuos (viento siempre; oleaje en costa/muelle; fuego en barrio/almacenes)
       SND35B  ex_far1..3                    — guerra lejana (cañoneo, 7-19 s, posicional a 160-300 m)
       SND35B  ex_metal / ld_metal           — metal (bayoneta, gates, estación: golpe/entrechocar)
       EISBANK50 eis_clang, eis_hammer       — metal de la estación y los muelles (golpes lejanos, vol bajo)
       EISBANK50 eis_whistle                 — silbato de oficial antes de las cargas a bayoneta
       AUDIO_VGAI 'radio_call'               — estática/radio en los actos II y V-VII (cada ~25-45 s, bajo)
     Mezcla: techo por capa (viento .16, oleaje .12, fuego .07), ducking −45% con diálogo (DLG50) y −30% en combate
     intenso, límites de voces de samp34 (sfxOK/MAXV34) y nunca 2 eventos de guerra lejana a la vez. */
  var AMBN = ['amb_wind', 'amb_wave', 'amb_fire', 'ex_far1', 'ex_far2', 'ex_far3', 'ex_metal', 'ld_metal'];
  function audioOK() { try { return typeof ac !== 'undefined' && ac && typeof samp34 === 'function'; } catch (e) { return false; } }
  function decOwn50(n) {
    try {
      if (S.aud.dec[n] || !window.EISBANK50 || !EISBANK50[n] || !audioOK()) return;
      S.aud.dec[n] = 1;
      var s = atob(EISBANK50[n]), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      if (typeof VOL34 !== 'undefined' && VOL34[n] == null) VOL34[n] = 0.6;
      ac.decodeAudioData(u.buffer, function (b) { SND34.buf[n] = b; }, function () { S.aud.dec[n] = 0; });
    } catch (e) { }
  }
  function audioStart() {
    if (!audioOK() || S.aud.loops.length) return;
    try { for (var i = 0; i < AMBN.length; i++) if (typeof dec35 === 'function') dec35(AMBN[i]); } catch (e) { }
    decOwn50('eis_clang'); decOwn50('eis_hammer'); decOwn50('eis_whistle');
    var mk = function (n) { var a = samp34(n, 0.0001, 1, null, null, { loop: true }); if (a && a.gn) { a.n = n; S.aud.loops.push(a); } };
    mk('amb_wind'); mk('amb_wave'); mk('amb_fire');
    S.aud.started = S.aud.loops.length;
  }
  function audioStop() {
    try { for (var i = 0; i < S.aud.loops.length; i++) { var a = S.aud.loops[i]; try { a.gn.gain.setTargetAtTime(0, ac.currentTime, 0.4); a.s.stop(ac.currentTime + 1.5); } catch (e) { } } } catch (e2) { }
    S.aud.loops.length = 0;
  }
  function duck() {
    var k = 1;
    try { var s = window.DLG50 && DLG50.state && DLG50.state(); if (s && s.cur) k *= 0.55; } catch (e) { }
    try { if (typeof AI33 !== 'undefined' && AI33.dbg && time - (AI33.pShot || -99) < 3) k *= 0.7; } catch (e) { }
    return k;
  }
  function audioTick(dt) {
    var t0 = performance.now(), V = VV(), A = S.aud, c = S.cfg.audio;
    A.t -= dt; if (A.t > 0) return; A.t = 0.5;
    if (!audioOK()) { S.ev.audio.noctx = 1; return; }
    if (!A.loops.length && !A.failed) { audioStart(); if (!A.loops.length) { A.try = (A.try || 0) + 1; if (A.try > 8) A.failed = 1; } }
    var pp = P.g.position, px = pp.x - X(), pz = pp.z, k = duck(), ph = V.ph;
    /* zonas: costa/muelle al sur y este; fuego en barrio y almacenes; viento siempre */
    var coast = Math.max(0, Math.min(1, (pz + 150) / 120));                         /* z > -150 → costa sur */
    var east = Math.max(0, Math.min(1, (px - 330) / 120));
    var wave = Math.max(coast, east, ph >= 6 ? 0.7 : 0);
    var fire = (ph === 0 || ph === 3 || ph === 5) ? 1 : 0.35;
    for (var i = 0; i < A.loops.length; i++) {
      var a = A.loops[i], tgt = a.n === 'amb_wind' ? c.wind : a.n === 'amb_wave' ? c.wave * wave : c.fire * fire;
      try { a.gn.gain.setTargetAtTime(Math.max(0.0001, tgt * k * (G.vol == null ? 0.8 : G.vol)), ac.currentTime, 0.8); } catch (e) { }
    }
    /* guerra lejana */
    A.farT -= 0.5;
    if (A.farT <= 0) {
      A.farT = c.farMin + rnd() * (c.farMax - c.farMin);
      var an = rnd() * 6.283, r = 160 + rnd() * 140, nm = 'ex_far' + (1 + ((rnd() * 3) | 0));
      var ok = samp34(nm, 0.5 * k, 0.9 + rnd() * 0.2, pp.x + Math.cos(an) * r, pp.z + Math.sin(an) * r, { max: 420, reach: 70 });
      S.ev.audio.far = (S.ev.audio.far || 0) + 1; S.ev.audio.lastFar = nm;
    }
    /* radio (actos II, V, VI, VII) */
    A.radT -= 0.5;
    if (A.radT <= 0) {
      A.radT = 25 + rnd() * 20;
      if ((ph === 1 || ph >= 4) && window.AUDIO_VGAI) { try { AUDIO_VGAI.playEvent('radio_call', { vol: 0.28 * k }); S.ev.audio.radio = (S.ev.audio.radio || 0) + 1; } catch (e) { } }
    }
    /* metal de estación/muelles */
    A.metT -= 0.5;
    if (A.metT <= 0) {
      A.metT = 11 + rnd() * 14;
      if (ph === 4 || ph === 5 || ph === 7) {
        var nn = ['eis_clang', 'eis_hammer', 'ex_metal'][(rnd() * 3) | 0], an2 = rnd() * 6.283;
        samp34(nn, 0.35 * k, 0.9 + rnd() * 0.3, pp.x + Math.cos(an2) * (50 + rnd() * 80), pp.z + Math.sin(an2) * (50 + rnd() * 80), { max: 220, reach: 30 });
        S.ev.audio.metalAmb = (S.ev.audio.metalAmb || 0) + 1;
      }
    }
    mstat('aud', t0);
  }
  S.whistle = function (x, z) { try { if (audioOK()) samp34('eis_whistle', 0.5, 1, x, z, { max: 160 }); } catch (e) { } };

  /* ================================================================== 8. ARMAS: V98 principal, nombres */
  function loadout() {
    try {
      if (!P || !P.weapons) return;
      P.weapons.rifle.n = 'Fusil Veyrn V98';
      if (P.weapons.smg) P.weapons.smg.n = 'Subfusil Sturm V22K';
      if (P.weapons.revolver) P.weapons.revolver.n = 'Pistola V-08';
      if (!P.mg && P.cur !== 'rifle' && !S.cfg.keepWeaponOnRespawn) P.cur = 'rifle';
    } catch (e) { }
  }

  /* ================================================================== 9. BUCLE */
  function onEnter() {
    S.inited = true; S.on = true; S.T = 0;
    S.chg.length = 0; S.seen = new WeakSet(); S.pzf.d.length = 0; S.pzf.cd = 0; S.pzf.picks = 0; lastUsed = VV().pzfUsed || 0;
    S.aud.loops.length = 0; S.aud.try = 0; S.aud.failed = 0; S.aud.farT = 5; S.aud.radT = 15;
    S.last.px = P.g.position.x; S.last.pz = P.g.position.z;
    installProfiles(); hookFire30(); hookShoot(); hookMelee();
    if (typeof VEH32 !== 'undefined' && !S.hookV) hookVeh();
    loadout();
    S.nextPhase = -1;
  }
  function onLeave() {
    S.on = false; audioStop(); S.chg.length = 0;
  }
  function pre(dt) { chgPre(); }
  function post(dt) {
    var t0 = performance.now();
    var V = VV();
    if (!S.on) onEnter();
    S.T += dt;
    if (V.ph !== S.nextPhase) { S.nextPhase = V.ph; S.chg.length = 0; S.pzf.d.length = 0; S.seen = new WeakSet(); loadout(); S.phT = 0; }
    auditSpawns();
    engine(dt);
    allyTick(dt);
    chgPost(dt);
    allyBay(dt);
    drainQ(dt);
    try { cmbPost(dt); } catch (eP) { if (!S.cwarn) { S.cwarn = 1; console.warn('x21 cmbPost', eP); } }
    var tn = performance.now();
    try { npcUpd11(dt); } catch (e) { if (!S.nwarn) { S.nwarn = 1; console.warn('x21 npcUpd11', e); } }
    mstat('npc', tn);
    tankTick(dt);
    pzfTick(dt);
    watchdog(dt);
    hudTick(dt);
    audioTick(dt);
    /* medición del daño real de la bayoneta del jugador (vs. suma de hp antes) */
    if (S.pend && time >= S.pend.t) { var hp1 = 0; for (var i = 0; i < enemies.length; i++) hp1 += enemies[i].hp; if (hp1 < S.pend.hp0 - 0.5) S.ev.pPlayerHit++; S.pend = null; }
    var d = performance.now() - t0; S.ms.n++; S.ms.sum += d; if (d > S.ms.max) S.ms.max = d;
  }
  function install() {
    if (S.installed) return;
    if (typeof update !== 'function' || !W.VARESK21 || !VARESK21.V) return;
    S.installed = true;
    var _u = update;
    update = function (dt) {
      var go = false;
      try { go = on21(); } catch (e) { }
      if (go) { try { pre(dt); } catch (e) { fail('pre', e); } }
      var r = _u.apply(this, arguments);
      var now = false;
      try { now = on21(); } catch (e) { }
      if (now) { try { post(dt); } catch (e) { fail('post', e); } }
      else if (S.on && !lv()) { try { onLeave(); } catch (e) { } }
      return r;
    };
    update._x21 = 1;
  }
  function fail(w, e) { if (!S.err) S.err = []; if (S.err.length < 5) { S.err.push(w + ': ' + (e && e.stack || e)); try { console.warn('x21ia', w, e); } catch (e2) { } } }

  S.stats = function () {
    var m = S.ms;
    return {
      avgMs: +(m.sum / Math.max(1, m.n)).toFixed(3), maxMs: +m.max.toFixed(2), frames: m.n,
      sec: Object.keys(m.sec).reduce(function (o, k) { o[k] = +(m.sec[k] / Math.max(1, m.n)).toFixed(3); return o; }, {}),
      secMax: Object.keys(m.smax).reduce(function (o, k) { o[k] = +m.smax[k].toFixed(2); return o; }, {}),
      ev: S.ev, tel: S.tel, err: S.err || null
    };
  };
  S.selfTest = function () {
    var o = { ok: true, steps: [] };
    function c(n, v, x) { o.steps.push({ n: n, ok: !!v, x: x }); if (!v) o.ok = false; }
    c('instalado', S.installed); c('tabla de facciones', S.validate().ok, S.validate());
    c('AI33.assign', !!(typeof AI33 !== 'undefined' && AI33._x21));
    c('motor 21 activo', S.on); c('sin errores', !S.err, S.err);
    return o;
  };

  /* instalación diferida: el nivel envuelve update/fire en DOMContentLoaded; nosotros vamos por fuera */
  function boot() { setTimeout(install, 1200); setTimeout(install, 2500); }
  if (document.readyState === 'complete') boot(); else addEventListener('load', boot);
  /* respaldo: si nadie lo instaló y el nivel arranca, instalar en el primer intento */
  var iv = setInterval(function () { if (S.installed) { clearInterval(iv); return; } try { if (level === 21) install(); } catch (e) { } }, 500);
})();
