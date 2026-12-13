/* =========================================================================
   v50/src/rifleman_v50.js — FUSILEROS (clase FUSILERO ESTANDAR, aliados y enemigos)

   Capa delgada sobre la IA existente. No agrega una segunda maquina de estados de
   combate: AI33 (v33_ai.js) y A33 (v33_ally.js) siguen decidiendo cobertura, fuego y
   formacion; esta capa aporta lo que faltaba al fusilero:
     · MUNICION REAL por soldado (peines de 5 de cerrojo, reserva 45-75, sin cargadores
       modernos); recarga no instantanea; deteccion de municion baja/agotada.
     · DISPARO INTELIGENTE: cadencia de cerrojo, nada de fuego a ciegas ni sin municion,
       alcance util segun pericia, ahorro cuando queda poco.
     · REABASTECIMIENTO desde cajas EXISTENTES del juego (RIF50.crates, finitas por caja),
       con evaluacion de seguridad y regreso a la orden.
     · ARBOL SIN MUNICION A-E: A reabastecer / B mantener-replegarse-reagrupar /
       C bayoneta si hay amenaza cercana viable / D carga por orden del oficial /
       E cuerpo a cuerpo.
     · BAYONETA contextual (BAY50 si existe; si no, temporizadores equivalentes sin
       modelo): enfundada en patrulla/marcha; se acopla por orden, carga, amenaza
       cercana o sin municion. La estocada la resuelve esta capa (dano propio).
     · ORDENES con estado/prioridad/condicion de fin y reaccion escalonada.
   FSM (etiqueta unica por soldado en o.r50.st, derivada del estado de AI33/A33 mas
   los sub-estados propios): Idle Patrol Move Alert SeekCover Aim Fire Reload LowAmmo
   OutOfAmmo SearchAmmo Resupply ReturnToPosition EquipBayonet BayonetReady Melee
   BayonetCharge Retreat Regroup FollowOrder Dead. Los sub-estados propios usan UN
   solo estado de AI33 ('RIF', agregado a SELFE33) mientras duran; el resto sigue en
   AI33. Un validador (RIF50.stats().bad) cuenta combinaciones contradictorias.
   Cerebro Aethrion (BRAIN50): si esta activo, miedo/disciplina/rendicion de e.b50
   modulan obediencia, riesgo al reabastecerse y carga; apagado (RIF50.brain(false)),
   la capa usa solo los perfiles AI33 (ver RIF50.doc).
   ========================================================================= */
(function (W) {
  'use strict';
  if (typeof AI33 === 'undefined' || typeof shootSol !== 'function' || typeof thinkE33 !== 'function' || typeof fire30 !== 'function') {
    if (W.console) console.warn('[rifleman_v50] falta AI33/fire30: capa inactiva');
    return;
  }
  var HYP = Math.hypot, MAX = Math.max, MIN = Math.min;
  var cl = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var rnd = function (a, b) { return a + R() * (b - a); };

  /* ------------------------------------------------------------------ */
  /* 1. Configuracion                                                    */
  /* ------------------------------------------------------------------ */
  var RT = {            /* tipos de fusil de cerrojo con peine de 5 */
    mannlicher: { name: 'Mannlicher M.95 (peine en bloque de 5)', cap: 5, enbloc: true, rel: 2.9, cyc: 1.15, rng: 70 },
    volsk:      { name: 'Fusil Volsk de cerrojo (peine de 5)', cap: 5, enbloc: false, rel: 3.3, cyc: 1.35, rng: 75 },
    veyrn:      { name: 'Fusil Veyrn V98 de cerrojo (tubular de 8)', cap: 8, enbloc: false, rel: 3.0, cyc: 1.25, rng: 75 }
  };
  var RIF = {
    version: 'v50.rif.1', on: true,
    cfg: {
      thinkNear: 0.28, thinkFar: 0.9, perFrame: 10, lowTotal: 15, resMin: 45, resMax: 75,
      crateRangeE: 55, crateRangeA: 48, takeMax: 30, crateSlots: 2, safeFoeDist: 14, exposeDist: 38,
      bayThreatD: 11, chargeRange: 34, thrustDmg: 62, thrustPlayer: 26, thrustAlly: 45, calmUnfix: 14
    },
    diff: {
      easy:   { resE: 52, resA: 70, relE: 1.15, relA: .9,  cycE: 1.2,  spread: .08, foeCrate: .8 },
      normal: { resE: 60, resA: 62, relE: 1.0,  relA: 1.0, cycE: 1.0,  spread: .12, foeCrate: 1 },
      hard:   { resE: 68, resA: 55, relE: .9,   relA: 1.1, cycE: .88,  spread: .16, foeCrate: 1.2 }
    },
    crates: [], list: [], ords: [], RT: RT,
    stats0: function () {
      return { shotsE: 0, shotsA: 0, killsA: 0, killsE: 0, relE: 0, relA: 0, resup: 0, resupAbort: 0, resupAsk: 0, crateEmpty: 0, ammoTaken: 0,
        noAmmoBlock: 0, firedAtZero: 0, blind: 0, range: 0, cadence: 0, saved: 0, chargesOrd: 0, chargeUnits: 0, chargeRef: 0, fix: 0, unfix: 0,
        thrust: 0, thrustHit: 0, melee: 0, bad: 0, stuck: 0, ord: 0, ordDone: 0, ordSkip: 0, outA: 0, outB: 0, outC: 0, outD: 0, outE: 0,
        hitsOnP: 0, why: {}, init: 0, ticks: 0, ms: 0, msMax: 0, frames: 0, st: {} };
    },
    stats_: null, brainPlay: null, ms: 0
  };
  RIF.stats_ = RIF.stats0();
  var S = RIF.stats_;
  W.RIF50 = RIF;

  var lvSeen = -1, tSeen = 0, scanT = 0, foeT = 0, crT = 0, fEn = [], fAl = [], lastBark = -99, rr = 0, sceneScanLv = -1, sceneScanT = 0, RAY = 0;

  /* ------------------------------------------------------------------ */
  /* 2. Utilidades                                                       */
  /* ------------------------------------------------------------------ */
  function hasB() { return typeof BAY50 !== 'undefined' && BAY50 && typeof BAY50.fix === 'function'; }
  function hasL() { return typeof LOCO50 !== 'undefined' && LOCO50 && typeof LOCO50.setMode === 'function'; }
  function isDown(n) { return !n || n.hp <= 0 || n.down29 || n.down17 || n.dead17 || n.dead; }
  function dfk() { return RIF.diff[difficulty] || RIF.diff.normal; }
  function say(o, txt, key, gap) {
    if (time - lastBark < (gap || 3.5)) return; lastBark = time;
    try {
      if (o && o.name && typeof aiSay30 === 'function' && o.r50 && o.r50.side === 'a') { AI30.lines = -99; aiSay30(o, txt, 0); return; }
      if (typeof DLG50 !== 'undefined' && DLG50 && DLG50.say) { DLG50.say(txt, { who: (o && o.name) || 'Soldado', prio: 'low', dur: 2 }); return; }
      if (typeof feed === 'function') feed(txt);
    } catch (er) { }
  }
  function facKey(o, side) {
    var k = '';
    try { if (hasB() && BAY50.faction) k = String(BAY50.faction(o) || '').toLowerCase(); } catch (er) { }
    if (k === 'volsk') return 'volsk'; if (k === 'veyrn') return 'veyrn';
    if (k === 'austro' || k === 'hiero' || k === 'eisen' || k === 'praga' || k === 'zheng') return 'mannlicher';
    if (level <= 16) return side === 'e' && level >= 13 ? 'volsk' : 'mannlicher';
    if (level === 17 || level === 18) return side === 'e' ? 'veyrn' : 'volsk';
    return side === 'e' ? 'volsk' : 'veyrn';
  }
  function getMag(o, r) { return r.side === 'e' ? o.a33.mag : (o.mag === undefined ? r.mag : o.mag); }
  function setMag(o, r, v) { if (r.side === 'e') o.a33.mag = v; o.mag = r.side === 'a' ? v : o.mag; r.mag = v; }

  /* ------------------------------------------------------------------ */
  /* 3. Cajas de municion EXISTENTES como fuentes finitas                 */
  /* ------------------------------------------------------------------ */
  function addCrate(x, z, lv, kind, rounds, ref) {
    if (!isFinite(x) || !isFinite(z)) return null;
    var C = RIF.crates;
    for (var i = 0; i < C.length; i++) {
      var c = C[i];
      if (c.lv === lv && HYP(c.x - x, c.z - z) < (ref && ref === c.ref ? 99 : 3.2)) {
        if (kind === 'generic' && c.kind === 'generic' && c.n < 6) { c.n++; c.max += rounds; c.rounds += rounds; }
        else if (kind === 'ammo' && c.kind !== 'ammo') { c.kind = 'ammo'; c.max = c.rounds = rounds; }
        return c;
      }
    }
    var cr = { x: x, z: z, lv: lv, kind: kind, rounds: rounds, max: rounds, n: 1, res: 0, uses: 0, empty: false, ref: ref || null };
    C.push(cr); return cr;
  }
  /* Los envoltorios usan asignacion directa a los globales (como brain_v50). */
  if (typeof PR !== 'undefined' && PR && typeof PR.crate === 'function') {
    var _pc = PR.crate;
    PR.crate = function (x, z, r, s) { try { addCrate(x, z, level, 'generic', 24); } catch (er) { } return _pc.apply(this, arguments); };
  }
  if (typeof crate12 === 'function') { var _c12 = crate12; crate12 = function (x, z, k) { try { if (k !== 'b') addCrate(x, z, level, 'generic', 30); } catch (er) { } return _c12.apply(this, arguments); }; }
  if (typeof crate31_12 === 'function') { var _c312 = crate31_12; crate31_12 = function (q, x, z, n) { try { addCrate(x, z, level, 'generic', 30); } catch (er) { } return _c312.apply(this, arguments); }; }
  if (typeof crates18 === 'function') { var _c18 = crates18; crates18 = function (x, z, n, col) { try { addCrate(x + 1, z, level, 'generic', 18 * (n || 1)); } catch (er) { } return _c18.apply(this, arguments); }; }
  function scanCrates() {
    var i, c;
    try { if (typeof CRT !== 'undefined') for (i = 0; i < CRT.length; i++) { c = CRT[i]; if (c.lv === level) addCrate(c.x, c.z, level, 'ammo', 180, c); } } catch (er) { }
    try { if (typeof N17 !== 'undefined' && N17.crates) for (i = 0; i < N17.crates.length; i++) { c = N17.crates[i]; addCrate(c.x, c.z, level, 'ammo', 220, c); } } catch (er) { }
    if (level === 13 && typeof X13 !== 'undefined') { var g = [[-36, -511], [22, -513], [-13, -537]]; for (i = 0; i < 3; i++) addCrate(X13 + g[i][0] + .5, g[i][1], 13, 'ammo', 150, 'l13' + i); }
    /* cajas de V.GAI (placeCrateCluster es privada): se reconocen en la escena por su forma */
    if (sceneScanLv !== level && time - sceneScanT > 1.5 && typeof scene !== 'undefined') {
      sceneScanLv = level; sceneScanT = time;
      try {
        var ch = scene.children;
        for (i = 0; i < ch.length; i++) {
          var o = ch[i];
          if (o.type === 'Group' && o.children.length === 4 && o.children[0].geometry && o.children[0].geometry.parameters && o.children[0].geometry.parameters.width === 1.15 && o.children[0].geometry.parameters.height === .95)
            addCrate(o.position.x + .25, o.position.z, level, 'ammo', 140, o);
        }
      } catch (er) { }
    }
  }
  function crateReset() { for (var i = 0; i < RIF.crates.length; i++) { var c = RIF.crates[i]; if (c.lv === level) { c.rounds = c.max; c.res = 0; c.empty = false; } } }

  /* ------------------------------------------------------------------ */
  /* 4. Alta de soldados                                                 */
  /* ------------------------------------------------------------------ */
  function stdE(e) {
    var a = e.a33;
    return a && a.pf && a.W && a.role === 'rifle' && a.wc === 'rifle' && e.hp > 0 && e.type === 'sol' && !e.xbow && e.k8 !== 'bar' && e.k8 !== 'stv' && e.k8 !== 'gren';
  }
  function stdA(n) {
    return n && n.g && n.wpn === 'r' && !n.officer && !n.of50 && n.name && !isDown(n) && n.lv === level && n.kind17 !== 'mg' && n.kind17 !== 'marksman' && n.kind17 !== 'medic' && n.kind17 !== 'at';
  }
  function mkR(o, side) {
    var d = dfk(), fk = facKey(o, side), rt = RT[fk], sp = d.spread;
    var base = side === 'e' ? d.resE : d.resA;
    var res = cl(Math.round(base * (1 + (R() * 2 - 1) * sp * 1.2)), RIF.cfg.resMin, RIF.cfg.resMax);
    var v = { rel: 1 + (R() * 2 - 1) * sp, cyc: 1 + (R() * 2 - 1) * sp, cons: R(), bold: (R() * 2 - 1) * sp * 2, react: 1 + (R() * 2 - 1) * sp };
    var r = {
      side: side, fac: fk, rt: rt, cap: rt.cap, res: res, resCap: res, rel: 0, relMax: 0, mag: rt.cap, v: v,
      st: 'Idle', stT: time, lastShotT: -99, outT: 0, sub: null, subT: time, busy: false, mode: '', bay: 'sheathed', bayT: 0, bayCb: null, calmT: time,
      nextT: time + R() * .5, nextShot: 0, ord: null, ordQ: [], home: null, crate: null, goal: null, ammoSt: 'ok', lowSaid: 0, outSaid: 0,
      noCrate: 0, resBlock: 0, thrustT: 0, ftgt: null, lastHp: o.hp, hitT: -99, mov: side === 'e', hold0: undefined, shots: 0, kills: 0, rels: 0, resups: 0, chargeT: 0, charges: 0
    };
    S.init++;
    return r;
  }
  function initE(e) {
    var r = mkR(e, 'e'), a = e.a33, d = dfk();
    e.r50 = r; try { if (typeof BAY50 !== 'undefined' && BAY50.mark) BAY50.mark(e, true); } catch (er) { }
    var cyc = r.rt.cyc * (.55 + a.pf.react * .45) * r.v.cyc * d.cycE;
    r.cyc = cyc;
    a.W = Object.assign({}, a.W, { mag: r.cap, kb: 1, kcd: cyc, kc2: cyc * 1.12, rel: r.rt.rel, rng: MIN(a.W.rng, r.rt.rng) });
    e.kb = 1; e.kcd = cyc; e.kc2 = cyc * 1.12;
    a.mag = r.cap; a.bl = 0;
    RIF.list.push(e);
    return r;
  }
  function initA(n) {
    var r = mkR(n, 'a'), d = dfk();
    n.r50 = r; try { if (typeof BAY50 !== 'undefined' && BAY50.mark) BAY50.mark(n, true); } catch (er) { }
    r.cyc = r.rt.cyc * 1.3 * r.v.cyc;
    n.mag = r.cap;
    RIF.list.push(n);
    return r;
  }
  function purge() {
    for (var i = RIF.list.length - 1; i >= 0; i--) {
      var o = RIF.list[i], r = o.r50;
      var gone = r.side === 'e' ? (o.hp <= 0 || enemies.indexOf(o) < 0) : (isDown(o) || o.lv !== level);
      if (gone) { r.st = 'Dead'; r.sub = null; r.busy = false; if (r.crate) { r.crate.res = MAX(0, r.crate.res - 1); r.crate = null; } if (r.side === 'e') S.killsE++; RIF.list.splice(i, 1); }
    }
  }
  function scan() {
    var i, e, n, L;
    for (i = 0; i < AI33.list.length; i++) { e = AI33.list[i]; if (e && !e.r50 && e.hp > 0 && stdE(e) && enemies.indexOf(e) >= 0) initE(e); }
    if (time - scanT < .6) return;
    scanT = time;
    var seen = [];
    if (typeof A33 !== 'undefined' && A33.L) for (i = 0; i < A33.L.length; i++) seen.push(A33.L[i]);
    if (typeof NPC11 !== 'undefined') for (i = 0; i < NPC11.length; i++) { n = NPC11[i]; if (n.lv === level && n.g && n.g.visible && n.wpn === 'r') seen.push(n); }
    for (i = 0; i < seen.length; i++) { n = seen[i]; if (!n.r50 && stdA(n)) initA(n); }
    var al = typeof A33 !== 'undefined' && A33.L ? A33.L : [];
    for (i = 0; i < RIF.list.length; i++) { o = RIF.list[i]; if (o.r50.side === 'a') o.r50.mov = al.indexOf(o) >= 0; }
    var o;
    purge();
  }
  function foes() {
    if (time - foeT < .5) return; foeT = time;
    fEn.length = 0; fAl.length = 0;
    var i, n;
    fEn.push({ o: P, p: P.g.position, isP: true });
    if (typeof NPC11 !== 'undefined') for (i = 0; i < NPC11.length; i++) { n = NPC11[i]; if (n.lv === level && n.g && n.g.visible && !isDown(n) && n.name && !n.officer) fEn.push({ o: n, p: n.g.position, isP: false }); }
    for (i = 0; i < enemies.length; i++) { var e = enemies[i]; if (e.hp > 0 && e.g.visible !== false && (e.active || e.a33)) fAl.push({ o: e, p: e.g.position }); }
  }
  /* amenaza mas cercana de un soldado (con vista o memoria) */
  var FI = { d: 999, x: 0, z: 0, vis: false, o: null, isP: false, n: 0 };
  function foeInfo(o, r) {
    var p = o.g.position, i, F, d, bd = 999, bo = null, bp = null, n = 0;
    if (r.side === 'e') {
      var a = o.a33;
      for (i = 0; i < fEn.length; i++) { F = fEn[i]; d = HYP(F.p.x - p.x, F.p.z - p.z); if (d < 60) n++; if (d < bd) { bd = d; bo = F.o; bp = F.p; } }
      FI.vis = !!(a.vis && time - a.visT < .8);
      if (!bp) { FI.d = 999; FI.o = null; FI.n = 0; return FI; }
      FI.d = bd; FI.x = bp.x; FI.z = bp.z; FI.o = bo; FI.isP = bo === P; FI.n = n;
      if (a.T && a.T.p && a.vis) { FI.d = a.d; FI.x = a.T.p.x; FI.z = a.T.p.z; }
    } else {
      var t = o.tg && o.tg.hp > 0 && enemies.indexOf(o.tg) >= 0 ? o.tg : null;
      for (i = 0; i < fAl.length; i++) { F = fAl[i]; d = HYP(F.p.x - p.x, F.p.z - p.z); if (d < 60) n++; if (d < bd) { bd = d; bo = F.o; bp = F.p; } }
      if (t && HYP(t.g.position.x - p.x, t.g.position.z - p.z) < bd + 6) { bo = t; bp = t.g.position; bd = HYP(bp.x - p.x, bp.z - p.z); }
      FI.vis = !!(t && time - (o.vis33 || -9) < 1.4);
      if (!bp) { FI.d = 999; FI.o = null; FI.n = 0; return FI; }
      FI.d = bd; FI.x = bp.x; FI.z = bp.z; FI.o = bo; FI.isP = false; FI.n = n;
    }
    return FI;
  }

  /* ------------------------------------------------------------------ */
  /* 5. Municion, recarga y disparo (envoltorios de fuego)                */
  /* ------------------------------------------------------------------ */
  function total(o, r) { return getMag(o, r) + r.res; }
  function ammoState(o, r) {
    var t = total(o, r);
    var s = t <= 0 ? 'out' : (t <= RIF.cfg.lowTotal || r.res <= 5 && getMag(o, r) <= 2) ? 'low' : 'ok';
    if (s !== r.ammoSt) {
      r.ammoSt = s;
      if (s === 'low' && !r.lowSaid) { r.lowSaid = 1; say(o, r.side === 'a' ? '¡Me quedan pocos cartuchos!' : '«¡Poca munición!»', 'low'); }
      if (s === 'out' && !r.outSaid) { r.outSaid = 1; say(o, r.side === 'a' ? '¡Sin munición!' : '«¡Sin balas!»', 'out'); }
      if (s === 'ok') { r.lowSaid = 0; r.outSaid = 0; }
    }
    return s;
  }
  function reloadTime(o, r) {
    var d = dfk(), k = r.side === 'e' ? d.relE : d.relA, pf = o.a33 && o.a33.pf;
    var t = r.rt.rel * r.v.rel * k * (pf ? cl(pf.react, .8, 1.25) : 1);
    return t;
  }
  /* inicia una recarga de peine; devuelve true si arranco */
  function startReload(o, r, topup) {
    if (r.rel > 0 || r.res <= 0) return false;
    var mag = getMag(o, r), load = MIN(r.cap - mag, r.res);
    if (topup && r.rt.enbloc) topup = false;
    if (!topup) { if (mag > 0 && r.rt.enbloc) { load = MIN(r.cap, r.res); mag = 0; } else load = MIN(r.cap - mag, r.res); }
    if (load <= 0) return false;
    var t = reloadTime(o, r) * (topup ? (.4 + .12 * load) : 1);
    locoReload(o, r, t);
    r.rel = r.relMax = t; r.load = load; r.baseMag = mag; r.res -= load; r.rels++;
    if (r.side === 'e') { S.relE++; var a = o.a33; a.W.mag = mag + load; a.rel = t; a.mag = mag; }
    else { S.relA++; o.rl = t; o.mag = mag; }
    return true;
  }
  function finishReload(o, r) {
    r.rel = 0; setMag(o, r, r.baseMag + r.load);
    if (r.side === 'a') o.rl = 0;
  }
  function blindOK(o, r, a) {
    /* a ciegas solo con municion de sobra, memoria fresca y orden de supresion o escuadra al limite */
    var tot = total(o, r);
    return a.s === 'SUPPRESS' && tot >= 25 && getMag(o, r) >= 2 && time - a.lkT < 1.2 && r.v.cons < .7;
  }
  function effRange(o, r, a) {
    var pf = a.pf, k = cl(1.05 - pf.acc * .22, .55, 1);   /* RECLUTA 1.4 -> ~.74, ELITE .7 -> ~.9 */
    var rg = a.W.rng * k;
    if (r.ammoSt === 'low') rg = MIN(rg, 45);
    return rg;
  }
  var _ss = shootSol;
  shootSol = function (e, p) {
    var r = e && e.r50;
    if (!r || !RIF.on || !e.a33) return _ss(e, p);
    var a = e.a33;
    if (r.busy || r.sub) return;
    var mag = a.mag;
    if (a.rel > 0 || r.rel > 0) return;
    if (mag <= 0) { if (r.res > 0) startReload(e, r, false); else { S.noAmmoBlock++; ammoState(e, r); } return; }
    if (time < r.nextShot) { S.cadence++; return; }
    var vis = a.vis && time - a.visT < .5;
    if (!vis && !blindOK(e, r, a)) { S.blind++; return; }
    if (vis && a.d > effRange(e, r, a)) { S.range++; return; }
    if (vis && r.ammoSt === 'low' && a.d > 28 && time - a.acq < a.pf.aimT * .8) { S.saved++; return; }
    var n0 = ebul.length, m0 = a.mag;
    _ss(e, p);
    if (ebul.length > n0) {
      if (m0 <= 0) S.firedAtZero++;
      if (a.mag > m0) a.mag = m0;
      if (a.mag === m0) a.mag = m0 - 1;
      S.shotsE++; r.shots++;
      r.nextShot = time + r.cyc * (.92 + R() * .2);
      if (a.mag <= 0) { a.mag = 0; if (r.res > 0) startReload(e, r, false); else ammoState(e, r); }
    } else if (a.mag < m0) a.mag = m0;       /* disparo abortado por la IA: no gasta */
  };
  var _f30 = fire30;
  fire30 = function (n, e, d, dt) {
    var r = n && n.r50;
    if (!r || !RIF.on) return _f30(n, e, d, dt);
    n.mag = r.mag = MAX(0, r.mag);
    if (r.busy || r.sub || r.rel > 0) return;
    if (r.mag <= 0) { if (r.res > 0) startReload(n, r, false); else { S.noAmmoBlock++; ammoState(n, r); } return; }
    if (time < r.nextShot) { S.cadence++; return; }
    var rg = 62 * cl(1.1 - (r.v.cons - .5) * .2, .8, 1.1);
    if (r.ammoSt === 'low') rg = 42;
    if (d > rg) { S.range++; return; }
    if (r.ammoSt === 'low' && d > 28 && r.v.cons > .35) { S.saved++; return; }
    var m0 = r.mag, rl0 = n.rl;
    _f30(n, e, d, dt);
    if (n.mag < m0) {
      if (m0 <= 0) S.firedAtZero++;
      r.mag = MAX(0, m0 - 1); n.mag = r.mag; S.shotsA++; r.shots++; r.lastShotT = time;
      r.nextShot = time + r.cyc * (.9 + R() * .25);
      n.rl = rl0 > 0 ? rl0 : 0;
      if (r.mag <= 0) { if (r.res > 0) startReload(n, r, false); else ammoState(n, r); }
    }
  };
  /* fuego de supresion y disparos de la guarnicion: tambien consumen del mismo almacen */
  function mkGate(f0, blindFire) {
    return function (n) {
      var r = n && n.r50;
      if (!r || !RIF.on) return f0.apply(this, arguments);
      n.mag = r.mag = MAX(0, r.mag);
      if (r.busy || r.sub || r.rel > 0 || r.mag <= 1 || time < r.nextShot || (blindFire && (total(n, r) < 24 || r.v.cons > .6))) {
        if (r.mag <= 0) S.noAmmoBlock++; if (blindFire) S.blind++;
        return blindFire && f0 === _sup ? false : undefined;
      }
      var m0 = r.mag, rl0 = n.rl;
      var res = f0.apply(this, arguments);
      if (n.mag < m0) {
        r.mag = MAX(0, n.mag); S.shotsA += m0 - n.mag; r.shots += m0 - n.mag; r.lastShotT = time; r.nextShot = time + r.cyc * .8; n.rl = rl0 > 0 ? rl0 : 0;
        if (r.mag <= 0) { if (r.res > 0) startReload(n, r, false); else ammoState(n, r); }
      }
      return res;
    };
  }
  var _sup = typeof sup33 === 'function' ? sup33 : null;
  if (_sup) sup33 = mkGate(_sup, true);
  if (typeof gShot17 === 'function') { var _gs = gShot17; gShot17 = mkGate(_gs, false); }
  if (typeof gSup17 === 'function') { var _gu = gSup17; gSup17 = mkGate(_gu, true); }

  /* ------------------------------------------------------------------ */
  /* 6. Bayoneta (BAY50 si existe; si no, equivalente temporizado)        */
  /* ------------------------------------------------------------------ */
  function syncBay(o, r) {
    if (hasB() && !r.bsim && typeof BAY50.state === 'function') {
      var st = BAY50.state(o);
      r.bay = st === 'fixed' ? 'fixed' : (st === 'drawing' || st === 'fixing') ? 'fixing' : (st === 'unfixing' || st === 'returning') ? 'unfixing' : 'sheathed';
    } else {
      if (r.bay === 'fixing' && time >= r.bayT) { r.bay = 'fixed'; var cb = r.bayCb; r.bayCb = null; if (cb) cb(); }
      else if (r.bay === 'unfixing' && time >= r.bayT) { r.bay = 'sheathed'; var cb2 = r.bayCb; r.bayCb = null; if (cb2) cb2(); }
    }
  }
  function bayFix(o, r, cb) {
    if (r.bay === 'fixed') { if (cb) cb(); return; }
    if (r.bay === 'fixing') { r.bayCb = cb || r.bayCb; return; }
    S.fix++;
    r.bay = 'fixing';
    if (hasB() && !r.bsim) { try { if (BAY50.fix(o, function () { r.bay = BAY50.state(o) === 'fixed' ? 'fixed' : r.bay; if (r.bay === 'fixed' && cb) cb(); }) === false) { r.bsim = true; } else return; } catch (er) { r.bsim = true; } }
    r.bayT = time + rnd(1.5, 2.5) * r.v.react; r.bayCb = cb || null;
  }
  function bayUnfix(o, r) {
    if (r.bay === 'sheathed' || r.bay === 'unfixing') return;
    S.unfix++;
    r.bay = 'unfixing';
    if (hasB() && !r.bsim && typeof BAY50.unfix === 'function') { try { BAY50.unfix(o, function () { r.bay = 'sheathed'; }); return; } catch (er) { } }
    r.bayT = time + rnd(1.0, 1.6); r.bayCb = null;
  }
  function hurtAlly(n, d) {
    if (typeof hurtA17 === 'function' && (n.lv === 17 || n.lv === 18 || n.gar17 !== undefined || n.kind17)) { try { hurtA17(n, d); return; } catch (er) { } }
    n.hp = (n.hp === undefined ? 100 : n.hp) - d; if (n.hp <= 0) n.down29 = true;
  }
  /* estocada: el golpe lo resuelve BAY50.thrust (animacion y contacto); el dano lo aplicamos aqui */
  function thrust(o, r, F) {
    if (time < r.thrustT) return false;
    r.thrustT = time + rnd(.95, 1.5) * (r.side === 'e' ? dfk().cycE : 1);
    S.thrust++;
    var hit = false, tg = F.o;
    if (!tg) return false;
    if (hasB() && !r.bsim && typeof BAY50.thrust === 'function') { try { hit = !!BAY50.thrust(o, tg); } catch (er) { hit = R() < .7; } }
    else hit = R() < (.55 + (r.side === 'e' ? .12 : .2) * cl(1.2 - (o.a33 ? o.a33.pf.react - .65 : 0) * .4, .6, 1.3));
    if (!hit) return false;
    S.thrustHit++;
    try {
      if (tg === P) hitP(RIF.cfg.thrustPlayer);
      else if (tg.a33 || (tg.type === 'sol')) { hurt(tg, RIF.cfg.thrustDmg, 'm', { name: o.name || 'Soldado', g: o.g }); tg.stun = .4; }
      else hurtAlly(tg, RIF.cfg.thrustAlly);
      burst(tg.g.position.x, 1.2, tg.g.position.z, 0xaa2a1a, 4, .25, 2);
    } catch (er) { }
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* 7. Movimiento (reutiliza los mecanismos existentes de AI33 / A33)    */
  /* ------------------------------------------------------------------ */
  function moveTo(o, r, x, z, why) {
    var p = o.g.position;
    r.goal = { x: x, z: z };
    if (r.side === 'e') {
      var a = o.a33, c = { x: x, z: z, ox: NaN, oz: NaN, low: 1 };
      a.cov = c; o.cv = { x: x, z: z }; a.cvRef = a.cvPend = o.cv; o.st = 'cover'; o.alert = 0; a.cvT = time; a.s = why || 'TAKE_COVER'; a.sT = time; a.decT = time + 6;
    } else if (r.mov) {
      if (AI30.ord === 'hold') o.dp33 = [x, z, false]; else { o.ov33 = [x, z]; o.ovT = time + 1.8; }
    }
  }
  function stopHere(o, r) {
    if (r.side === 'e') { var a = o.a33; a.s = 'RIF'; a.decT = time + 5; a.cov = null; a.look.set(o.g.position.x + Math.sin(o.g.rotation.y) * 8, o.g.position.y, o.g.position.z + Math.cos(o.g.rotation.y) * 8); a.mx = a.mz = 0; }
    else if (r.mov) moveTo(o, r, o.g.position.x, o.g.position.z);
  }
  function face(o, r, x, z) {
    if (r.side === 'e') { var a = o.a33; a.look.set(x, 1.2, z); }
    else { o.f = Math.atan2(x - o.g.position.x, z - o.g.position.z); }
  }
  function release(o, r) {
    r.sub = null; r.busy = false; r.goal = null;
    if (r.crate) { r.crate.res = MAX(0, r.crate.res - 1); r.crate = null; }
    if (r.side === 'e') { var a = o.a33; if (a.s === 'RIF' || MOVEE_(a.s)) { a.s = 'ALERT'; a.decT = 0; a.ph = 'hide'; } a.cov = (a.s === 'ALERT' ? null : a.cov); if (r.hold0 !== undefined) { o.hold = r.hold0; r.hold0 = undefined; } }
    else { if (AI30.ord === 'hold') o.dp33 = null; o.ov33 = null; }
  }
  function MOVEE_(s) { return typeof MOVEE33 !== 'undefined' && MOVEE33[s]; }
  function setSub(o, r, sub) { r.sub = sub; r.subT = time; r.busy = true; }

  /* ------------------------------------------------------------------ */
  /* 8. Reabastecimiento                                                  */
  /* ------------------------------------------------------------------ */
  function exposedAt(r, x, z, list, selfObj) {
    /* ¿algun adversario con linea de vista al punto (x,z) a distancia peligrosa? */
    var i, F, d, nr = 0, fc = dfk().foeCrate;
    if (RAY > 24) return 0;
    for (i = 0; i < list.length; i++) {
      F = list[i]; if (F.o === selfObj) continue;
      d = HYP(F.p.x - x, F.p.z - z);
      if (d < RIF.cfg.safeFoeDist) return 2;
      if (d < RIF.cfg.exposeDist * fc && nr < 3) { nr++; RAY++; if (typeof losClear === 'function' && losClear(F.p.x, 1.4, F.p.z, x, 1, z)) return 1; }
    }
    return 0;
  }
  function pickCrate(o, r) {
    var p = o.g.position, best = null, bs = 1e9, rg = r.side === 'e' ? RIF.cfg.crateRangeE : RIF.cfg.crateRangeA, list = r.side === 'e' ? fEn : fAl, i, c, d, ex;
    var b = o.b50, fear = b ? b.fear : 0;
    if (o.hold) rg = MIN(rg, 16);
    for (i = 0; i < RIF.crates.length; i++) {
      c = RIF.crates[i];
      if (c.lv !== level || c.rounds < 5 || c.res >= RIF.cfg.crateSlots) continue;
      if (r.bad && r.bad[i] > time) continue;
      d = HYP(c.x - p.x, c.z - p.z);
      if (d > rg || (r.side === 'a' && r.mov && HYP(c.x - A33.ax, c.z - A33.az) > 36)) continue;
      ex = exposedAt(r, c.x, c.z, list, o);
      if (ex === 2) continue;                    /* adversario encima de la caja */
      if (ex === 1 && fear > .45) continue;      /* con miedo no se cruza una zona batida */
      var s = d + (ex ? 35 : 0) + c.res * 12;
      if (s < bs) { bs = s; best = c; best.idx = i; }
    }
    return best;
  }
  function approachPt(c, p) {
    var dx = p.x - c.x, dz = p.z - c.z, l = HYP(dx, dz) || 1;
    return [c.x + dx / l * 1.3, c.z + dz / l * 1.3];
  }
  function beginSearch(o, r, why) {
    if (r.sub) return false;
    r.home = { x: o.g.position.x, z: o.g.position.z };
    setSub(o, r, 'search'); r.subWait = time + rnd(.4, 1.3) * r.v.react; r.why = why || 'ammo';
    S.resupAsk++; stopHere(o, r); return true;
  }

  /* ------------------------------------------------------------------ */
  /* 9. Ordenes                                                          */
  /* ------------------------------------------------------------------ */
  var PRIO = { follow: 2, cover: 3, advance: 3, hold: 3, resupply: 2, regroup: 4, fixbay: 4, retreat: 6, charge: 7 };
  var TTL = { follow: 6, cover: 10, advance: 20, hold: 40, resupply: 20, regroup: 14, fixbay: 12, retreat: 10, charge: 14 };
  function giveUnit(o, k, o2) {
    var r = o.r50; if (!r || o.hp <= 0) return false;
    if (r.side === 'a' && !r.mov && k !== 'fixbay' && k !== 'hold') { S.ordSkip++; return false; }
    var pr = PRIO[k] || 3, cur = r.ord;
    if (cur && cur.state !== 'done' && cur.prio > pr) { S.ordSkip++; return false; }
    var b = o.b50, fear = b ? b.fear : 0, comply = 1;
    if (RIF.brainOn()) comply = cl((o.a33 ? o.a33.pf.brave : .85) * (1 - fear * .7) + (k === 'charge' ? 0 : .2), 0, 1);
    var d = rnd(.25, 1.1) * (o.a33 ? cl(o.a33.pf.react, .7, 1.4) : 1) + (o2 && o2.dist ? o2.dist / 60 : 0);
    r.ord = { k: k, prio: pr, t0: time + d, ttl: (o2 && o2.ttl) || TTL[k] || 12, state: 'pending', src: (o2 && o2.src) || 'api', comply: R() < comply, tgt: (o2 && o2.tgt) || null, born: time };
    S.ord++;
    return true;
  }
  function unitsOf(t) {
    var out = [], i;
    if (!t || t === 'allies' || t === 'enemies') { for (i = 0; i < RIF.list.length; i++) if (RIF.list[i].r50.side === (t === 'enemies' ? 'e' : 'a')) out.push(RIF.list[i]); return out; }
    if (t.m && t.m.length) { for (i = 0; i < t.m.length; i++) if (t.m[i].r50) out.push(t.m[i]); return out; }
    if (Array.isArray(t)) return t.filter(function (x) { return x && x.r50; });
    if (t.r50) return [t];
    return out;
  }
  RIF.order = function (target, k, opts) {
    if (!PRIO[k]) return 0;
    var us = unitsOf(target), c = 0, i;
    opts = opts || {};
    if (target === 'allies' || (us.length && us[0].r50.side === 'a' && target !== us[0] && !Array.isArray(target))) {
      if (k === 'advance' || k === 'hold') { AI30.ord = k; if (typeof A33 !== 'undefined') { A33.reT = 0; for (i = 0; i < A33.L.length; i++) { A33.L[i].dp33 = null; A33.L[i].ov33 = null; } } }
    }
    if (k === 'charge') S.chargesOrd++;
    for (i = 0; i < us.length; i++) {
      if (giveUnit(us[i], k, { src: opts.src || 'api', ttl: opts.ttl || TTL[k], dist: 0 })) { c++; if (k === 'charge') us[i].r50.ord.t0 = time + rnd(.3, 1.4); }
    }
    return c;
  };
  /* orden del jugador (T / ORD): se refleja como orden de escuadra con reaccion escalonada */
  if (typeof orderLt === 'function') {
    var _o = orderLt;
    orderLt = function () {
      var o0 = AI30.ord, res = _o.apply(this, arguments);
      if (AI30.ord !== o0 && RIF.on) { var us = unitsOf('allies'); for (var i = 0; i < us.length; i++) giveUnit(us[i], AI30.ord === 'hold' ? 'hold' : AI30.ord === 'advance' ? 'advance' : 'follow', { src: 'player' }); }
      return res;
    };
  }
  function procOrder(o, r, F) {
    var od = r.ord; if (!od || od.state === 'done') return;
    if (od.state === 'pending') {
      if (time < od.t0) return;
      if (!od.comply) { od.state = 'done'; S.chargeRef += od.k === 'charge' ? 1 : 0; r.ord = null; return; }
      od.state = 'active'; od.t1 = time;
      if (od.k === 'fixbay') bayFix(o, r);
      if (od.k === 'resupply') { r.resBlock = 0; if (!r.sub) beginSearch(o, r, 'order'); }
      if (od.k === 'charge') { S.chargeUnits++; r.charges++; }
    }
    var left = od.ttl - (time - od.t1);
    var end = left <= 0;
    switch (od.k) {
      case 'fixbay': if (r.bay === 'fixed') end = true; break;
      case 'hold': if (r.side === 'e' && !r.sub) { if (r.hold0 === undefined) { r.hold0 = o.hold; o.hold = true; } } break;
      case 'retreat': case 'regroup': case 'cover': case 'advance':
        if (!od.did) {
          od.did = 1;
          if (r.side === 'e') {
            var a = o.a33;
            if (!r.sub) { if (od.k === 'retreat') { a.ret = 0; moveE33(o, a, 'far', 'RETREAT', 4); } else if (od.k === 'regroup') { var cc = a.sq ? centroidE33(a.sq) : [o.g.position.x, o.g.position.z]; a.rgx = cc[0]; a.rgz = cc[1]; moveE33(o, a, 'regroup', 'REGROUP', 4); } else if (od.k === 'cover') moveE33(o, a, 'near', 'TAKE_COVER', 3); else { a.ord = 'bound'; if (!o.hold) moveE33(o, a, 'adv', 'ADVANCE', 3); } }
          } else if (r.mov && !r.sub) {
            var p = o.g.position, ex = F.d < 900 ? F : null;
            if (od.k === 'retreat' || od.k === 'regroup') { var ux = ex ? p.x - ex.x : -Math.sin(yaw), uz = ex ? p.z - ex.z : -Math.cos(yaw), l = HYP(ux, uz) || 1, tx = od.k === 'retreat' ? p.x + ux / l * 16 : A33.ax, tz = od.k === 'retreat' ? p.z + uz / l * 16 : A33.az; moveTo(o, r, tx, tz); od.mv = [tx, tz]; }
          }
        }
        if (od.mv && r.side === 'a' && !r.sub) { if (HYP(od.mv[0] - o.g.position.x, od.mv[1] - o.g.position.z) < 2.5) end = true; else moveTo(o, r, od.mv[0], od.mv[1]); }
        if (od.k === 'retreat' && r.side === 'e' && o.a33.s !== 'RETREAT' && time - od.t1 > 2) end = true;
        break;
      case 'charge': break;
      default: break;
    }
    if (end || (od.k === 'charge' && F.d > 900 && time - od.t1 > 3)) { od.state = 'done'; S.ordDone++; if (od.k === 'hold' && r.hold0 !== undefined) { o.hold = r.hold0; r.hold0 = undefined; } if (od.k !== 'charge') r.ord = null; else r.ord = null; }
  }
  /* oficial: decide cargas con bayoneta (orden fixbay + charge) para su escuadra */
  function officerOf(sq) { var l = sq.ld; return l && l.hp > 0 && l.a33 && l.a33.role === 'leader' ? l : null; }
  function officerTick() {
    var i, j, sq, ld, us, out, near, lowN, n, e, cd;
    /* enemigos: escuadras de AI33 con jefe real */
    for (i = 0; i < AI33.sqL.length; i++) {
      sq = AI33.sqL[i]; ld = officerOf(sq); if (!ld) continue;
      if (sq.r50 && time < sq.r50.cd) continue;
      us = []; lowN = 0;
      for (j = 0; j < sq.m.length; j++) { e = sq.m[j]; if (e.r50 && e.hp > 0) { us.push(e); if (e.r50.ammoSt !== 'ok') lowN++; } }
      if (us.length < 3) continue;
      /* el jefe no es fusilero estandar (sin r50): usa su propia vista */
      var a = ld.a33, dP = a.d, vis = a.vis;
      var cand = vis && dP < RIF.cfg.chargeRange;
      var b = ld.b50, shaken = b && b.fear > .5;
      var spent = lowN >= MAX(2, us.length * .5);
      if (!sq.r50) sq.r50 = { cd: time + 8 };
      if (cand && !shaken && (spent || (us.length >= 4 && dP < 22 && sq.mor > .6 && R() < .25))) {
        sq.r50.cd = time + 50;
        RIF.order(us, 'charge', { src: 'oficial', ttl: 14 });
        say(ld, '«¡Calen bayonetas! ¡Al ataque!»', 'chg', 1);
      } else sq.r50.cd = time + 2.5 + R() * 2;
    }
    /* aliados: oficial (npc) cercano a la escuadra */
    var off = null;
    if (typeof NPC11 !== 'undefined') for (i = 0; i < NPC11.length; i++) { n = NPC11[i]; if (n.lv === level && (n.officer || n.of50) && !isDown(n) && n.g.visible) { off = n; break; } }
    if (off && time > (RIF.offCd || 0)) {
      var p = off.g.position; us = [];
      for (i = 0; i < RIF.list.length; i++) { n = RIF.list[i]; if (n.r50.side === 'a' && HYP(n.g.position.x - p.x, n.g.position.z - p.z) < 35) us.push(n); }
      if (us.length >= 3) {
        var nf = null, bd = 99;
        for (i = 0; i < fAl.length; i++) { var dd = HYP(fAl[i].p.x - p.x, fAl[i].p.z - p.z); if (dd < bd) { bd = dd; nf = fAl[i]; } }
        lowN = us.filter(function (u) { return u.r50.ammoSt !== 'ok'; }).length;
        RIF.offCd = time + 6 + R() * 4;
        if (nf && bd < 26 && (lowN >= MAX(2, us.length * .5)) && fAl.length <= us.length) { RIF.offCd = time + 60; RIF.order(us, 'charge', { src: 'oficial', ttl: 14 }); say(off, '¡Bayonetas caladas! ¡Adelante!', 'chg', 1); }
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* 10. Decision por soldado                                             */
  /* ------------------------------------------------------------------ */
  function tgtPos(r, F) { return F.o ? F.o.g.position : null; }
  function viable(o, r, F) {
    if (!F.o || F.d > 14) return false;
    var b = o.b50, fear = b ? b.fear : 0, pf = o.a33 ? o.a33.pf : { brave: .85 };
    if (RIF.brainOn() && (fear > .55 || (b && b.sur))) return false;
    if (o.hp !== undefined && o.hp < (o.max || 100) * .3) return false;
    if (F.n > 4 && F.d > 6) return false;
    var friends = 0, i, q, p = o.g.position;
    for (i = 0; i < RIF.list.length; i++) { q = RIF.list[i]; if (q !== o && q.r50.side === o.r50.side && HYP(q.g.position.x - p.x, q.g.position.z - p.z) < 16) friends++; }
    if (friends < 1 && F.d > 5) return false;
    return R() < cl(pf.brave * .9 + r.v.bold + .1, .1, 1);
  }
  function stepSub(o, r, F, dt) {
    var p = o.g.position, a = o.a33, e = r.side === 'e', sub = r.sub, hurtNow = o.hp < r.lastHp - 1;
    if (hurtNow) r.hitT = time; r.lastHp = o.hp;
    var b = o.b50;
    if (b && b.sur && RIF.brainOn()) { release(o, r); return false; }
    switch (sub) {
      case 'search': {
        if (time < r.subWait) return true;
        var c = pickCrate(o, r);
        if (!c) { S.resupAbort++; S.why.nocrate = (S.why.nocrate || 0) + 1; r.noCrate = time + rnd(4, 8); r.resBlock = time + 5; release(o, r); return false; }
        r.crate = c; c.res++;
        var ap = approachPt(c, p);
        setSub(o, r, 'resupply'); moveTo(o, r, ap[0], ap[1], 'TAKE_COVER');
        return true;
      }
      case 'resupply': {
        var c2 = r.crate;
        if (!c2 || c2.rounds < 5) { S.resupAbort++; S.why.empty = (S.why.empty || 0) + 1; release(o, r); r.resBlock = time + 3; return false; }
        var d = HYP(c2.x - p.x, c2.z - p.z);
        var danger = (time - r.hitT < 1.2) || (F.vis && F.d < 9 && total(o, r) === 0 && viable(o, r, F));
        if (danger || time - r.subT > 30) { S.resupAbort++; var wy = danger ? 'danger' : 'timeout'; S.why[wy] = (S.why[wy] || 0) + 1; (r.bad || (r.bad = {}))[c2.idx] = time + 20; release(o, r); r.resBlock = time + 6; return false; }
        if (d < (r.side === 'a' ? 3.4 : 2.4)) { setSub(o, r, 'take'); r.takeT = time + rnd(1.2, 2.2); stopHere(o, r); face(o, r, c2.x, c2.z); locoReload(o, r, 1.6); return true; }
        if (e && (o.a33.s !== 'TAKE_COVER' || time - r.subT > 6) && time - (r.rm || 0) > 2) { r.rm = time; var ap2 = approachPt(c2, p); moveTo(o, r, ap2[0], ap2[1], 'TAKE_COVER'); }
        else if (!e) moveTo(o, r, c2.x, c2.z);
        return true;
      }
      case 'take': {
        if (time < r.takeT) { stopHere(o, r); return true; }
        var c3 = r.crate;
        if (c3 && c3.rounds > 0) {
          var need = MAX(0, r.resCap - r.res), tk = MIN(need, RIF.cfg.takeMax, c3.rounds);
          if (r.side === 'a' && r.res > 40) tk = MIN(tk, 10);
          tk = MAX(tk, MIN(c3.rounds, 10));
          tk = MIN(tk, c3.rounds);
          c3.rounds -= tk; r.res += tk; c3.uses++; S.resup++; S.ammoTaken += tk; r.resups++;
          if (c3.rounds <= 0 && !c3.empty) { c3.empty = true; S.crateEmpty++; }
        }
        setSub(o, r, 'return');
        if (r.home) moveTo(o, r, r.home.x, r.home.z, 'TAKE_COVER');
        if (r.crate) { r.crate.res = MAX(0, r.crate.res - 1); r.crate = null; }
        r.resBlock = time + 8; ammoState(o, r);
        return true;
      }
      case 'return': {
        var h = r.home, dh = h ? HYP(h.x - p.x, h.z - p.z) : 0;
        if (!h || dh < 2.6 || time - r.subT > 16 || (r.side === 'a')) { if (r.side === 'a' && h && dh > 2.6 && time - r.subT < 5) { moveTo(o, r, h.x, h.z); return true; } release(o, r); return false; }
        if (e && o.a33.s !== 'TAKE_COVER' && time - (r.rm || 0) > 2) { r.rm = time; moveTo(o, r, h.x, h.z, 'TAKE_COVER'); }
        return true;
      }
      case 'equip': {
        stopHere(o, r);
        if (r.bay === 'fixed') { setSub(o, r, 'bready'); r.readyT = time; return true; }
        if (time - r.subT > 10) { release(o, r); return false; }
        return true;
      }
      case 'bready': {
        stopHere(o, r);
        var od = r.ord;
        if (od && od.k === 'charge' && od.state === 'active') { setSub(o, r, 'charge'); return true; }
        if (F.vis && F.d <= 2.6) { setSub(o, r, 'melee'); return true; }
        if (F.o && F.vis && F.d < RIF.cfg.bayThreatD && total(o, r) === 0 && viable(o, r, F)) { setSub(o, r, 'charge'); r.auto = time; S.outC++; return true; }
        if (time - r.readyT > 8 + r.v.cons * 6 && !(od && od.state !== 'done') && !(F.vis && F.d < 18)) { bayUnfix(o, r); release(o, r); return false; }
        if (F.o) face(o, r, F.x, F.z);
        return true;
      }
      case 'charge': {
        var od2 = r.ord, ordered = od2 && od2.k === 'charge' && od2.state === 'active';
        var maxD = ordered ? RIF.cfg.chargeRange + 10 : 16, maxT = ordered ? 14 : 8;
        if (!F.o || F.d > maxD || time - r.subT > maxT) { if (ordered) { od2.state = 'done'; r.ord = null; S.ordDone++; } setSub(o, r, 'bready'); r.readyT = time; return true; }
        if (F.d <= 2.4) { setSub(o, r, 'melee'); return true; }
        var tp = tgtPos(r, F);
        if (tp && time - (r.rm || 0) > .35) { r.rm = time; var l = HYP(tp.x - p.x, tp.z - p.z) || 1; moveTo(o, r, tp.x - (tp.x - p.x) / l * 1.2, tp.z - (tp.z - p.z) / l * 1.2, 'ADVANCE'); }
        return true;
      }
      case 'melee': {
        stopHere(o, r);
        if (!F.o || F.d > 3.6) { setSub(o, r, (r.ord && r.ord.k === 'charge' && r.ord.state === 'active') ? 'charge' : 'bready'); r.readyT = time; return true; }
        face(o, r, F.x, F.z);
        S.melee += (r.mt === Math.floor(time) ? 0 : 1); r.mt = Math.floor(time);
        thrust(o, r, F);
        if (time - r.subT > 12) { setSub(o, r, 'bready'); r.readyT = time; }
        return true;
      }
    }
    release(o, r); return false;
  }
  function think(o, r, dt) {
    var p = o.g.position, e = r.side === 'e', a = e ? o.a33 : null;
    syncBay(o, r);
    var mag = getMag(o, r), as = ammoState(o, r);
    if (r.rel <= 0) r.rel = 0;
    var F = foeInfo(o, r);
    if (F.vis || F.d < 20) r.calmT = time;
    if (o.hp < r.lastHp - 1) r.hitT = time;
    r.lastHp = o.hp;
    var b = o.b50;
    /* ordenes */
    procOrder(o, r, F);
    var od = r.ord;
    /* sub-estados propios */
    if (r.sub) { if (stepSub(o, r, F, dt)) return; }
    /* recarga tactica fuera de contacto */
    if (r.rel <= 0 && r.res > 0 && mag <= 2 && !F.vis && time - r.calmT > 2.5 && (!e || (a.cov && HYP(p.x - a.cov.x, p.z - a.cov.z) < 2.5) || r.side === 'a')) startReload(o, r, true);
    if (mag <= 0 && r.rel <= 0 && r.res > 0) startReload(o, r, false);
    /* mag vacio con peine de reserva y enemigo pegado: bayoneta antes que recargar */
    if (mag <= 0 && r.rel > 0 && F.vis && F.d < 6 && r.mov && !r.sub && r.bay !== 'fixed' && viable(o, r, F)) { setSub(o, r, 'equip'); bayFix(o, r); return; }
    /* peticion de carga: acoplar */
    if (od && od.state === 'active' && od.k === 'charge' && !r.sub) { if (r.bay === 'fixed') { setSub(o, r, 'charge'); return; } setSub(o, r, 'equip'); bayFix(o, r); stopHere(o, r); return; }
    if (od && od.state === 'active' && od.k === 'fixbay' && r.bay !== 'fixed' && !r.sub && r.bay !== 'fixing') { bayFix(o, r); }
    /* soldados de guion/guarnicion (sin movimiento propio): toman de una caja solo si pasan a <4 m */
    if (!r.mov && r.res < r.resCap * .7 && time > r.resBlock) {
      for (var ci = 0; ci < RIF.crates.length; ci++) { var cc0 = RIF.crates[ci]; if (cc0.lv === level && cc0.rounds >= 5 && HYP(cc0.x - p.x, cc0.z - p.z) < 4) { var tk0 = MIN(r.resCap - r.res, RIF.cfg.takeMax, cc0.rounds); cc0.rounds -= tk0; r.res += tk0; cc0.uses++; S.resup++; S.ammoTaken += tk0; if (cc0.rounds <= 0 && !cc0.empty) { cc0.empty = true; S.crateEmpty++; } r.resBlock = time + 10; break; } }
    }
    /* ARBOL SIN MUNICION */
    if (as === 'out' && r.rel <= 0) {
      if (time < r.outT) return; r.outT = time + rnd(.8, 1.8);
      /* E cuerpo a cuerpo */
      if (F.vis && F.d <= 2.6) { S.outE++; if (r.bay === 'fixed' && r.mov) setSub(o, r, 'melee'); return; /* sin bayoneta: culatazo de AI33 (MELEE) */ }
      /* A reabastecer */
      if (r.mov && time > r.resBlock && time > r.noCrate && !(F.vis && F.d < 7)) { S.outA++; if (beginSearch(o, r, 'out')) return; }
      /* C bayoneta si amenaza cercana viable */
      if (r.mov && F.vis && F.d < RIF.cfg.bayThreatD && viable(o, r, F)) { S.outC++; setSub(o, r, 'equip'); bayFix(o, r); stopHere(o, r); return; }
      /* B mantener / replegarse / reagrupar */
      S.outB++;
      if (e && !o.hold && !(F.vis && F.d < 4)) { if (a.s !== 'RETREAT' && a.s !== 'REGROUP' && !MOVEE_(a.s)) { var ok = false; if (F.vis || time - a.lkT < 6) ok = moveE33(o, a, 'far', 'RETREAT', 4); else { var cc = a.sq ? centroidE33(a.sq) : null; if (cc) { a.rgx = cc[0]; a.rgz = cc[1]; ok = moveE33(o, a, 'regroup', 'REGROUP', 3); } } } }
      return;
    }
    /* municion baja y tranquilidad: ir por una caja segura */
    if (as === 'low' && r.mov && r.rel <= 0 && time > r.resBlock && time > r.noCrate && !F.vis && time - r.calmT > 3 && !(od && od.state === 'active' && od.k !== 'resupply') && !(a && a.s === 'GUARD' && o.hold) && (r.v.cons > .25 || r.res <= 5)) {
      if (r.res <= 15 && R() < .8) { if (beginSearch(o, r, 'low')) return; }
      r.resBlock = time + 5;
    }
    /* bayoneta contextual: amenaza cercana y sin ganas de recargar */
    if (r.bay === 'fixed' && !r.sub && time - r.calmT > RIF.cfg.calmUnfix && !(od && od.state === 'active')) bayUnfix(o, r);
    if (r.bay === 'sheathed' && !r.sub && F.vis && F.d < 7 && as !== 'ok' && r.mov && viable(o, r, F)) { setSub(o, r, 'equip'); bayFix(o, r); stopHere(o, r); }
    /* v53: enemigo encima (<6 m) aunque haya munición: estocada si está calada, si no calar ya (también guarnición fija) */
    if (!r.sub && F.vis && F.o && F.d < 6 && viable(o, r, F)) {
      if (r.bay === 'fixed') { setSub(o, r, F.d < 3.4 || !r.mov ? 'melee' : 'charge'); S.closeMelee = (S.closeMelee || 0) + 1; }
      else if (r.bay === 'sheathed' && F.d > 2) { setSub(o, r, 'equip'); bayFix(o, r); }
    }
  }

  /* ------------------------------------------------------------------ */
  /* 11. Etiqueta FSM + intencion de locomocion                          */
  /* ------------------------------------------------------------------ */
  function label(o, r) {
    if (o.hp <= 0 || isDown(o)) return 'Dead';
    if (r.sub) {
      switch (r.sub) {
        case 'search': return 'SearchAmmo'; case 'resupply': case 'take': return 'Resupply'; case 'return': return 'ReturnToPosition';
        case 'equip': return 'EquipBayonet'; case 'bready': return 'BayonetReady'; case 'charge': return 'BayonetCharge'; case 'melee': return 'Melee';
      }
    }
    if (r.rel > 0) return 'Reload';
    var e = r.side === 'e', a = e ? o.a33 : null, sp = HYP(o.vx || 0, o.vz || 0);
    var od = r.ord && r.ord.state === 'active' ? r.ord.k : '';
    if (e && r.ammoSt === 'out') { var s0 = a.s; if (s0 === 'MELEE') return 'Melee'; if (s0 === 'RETREAT' || a.ret) return 'Retreat'; if (s0 === 'REGROUP') return 'Regroup'; }
    if (r.ammoSt === 'out') return 'OutOfAmmo';
    if (e) {
      var s = a.s;
      if (s === 'MELEE') return 'Melee';
      if (s === 'RETREAT' || a.ret) return 'Retreat'; if (s === 'REGROUP') return 'Regroup';
      if (od === 'retreat') return 'Retreat'; if (od === 'regroup') return 'Regroup'; if (od) return 'FollowOrder';
      if (s === 'TAKE_COVER' || s === 'PANIC' || s === 'EVADE') return 'SeekCover';
      if (s === 'ADVANCE' || s === 'FLANK') return 'Move';
      if (s === 'GUARD') return sp > .6 ? 'Patrol' : 'Idle';
      if (s === 'INVESTIGATE' || s === 'SEARCH') return 'Alert';
      if (a.vis && time - a.visT < .8) {
        if (time - a.lastShot < .9) return 'Fire';
        if (r.ammoSt === 'low') return 'LowAmmo';
        return 'Aim';
      }
      return r.ammoSt === 'low' ? 'LowAmmo' : 'Alert';
    }
    var st = o.st30 || '';
    if (od === 'retreat') return 'Retreat'; if (od === 'regroup') return 'Regroup';
    if (od && od !== 'hold' && od !== 'advance') return 'FollowOrder';
    if (st === 'SEEK_COVER') return 'SeekCover';
    if (st === 'REGROUP') return 'Regroup';
    if (st === 'ENGAGE') { if (time - r.lastShotT < .9) return 'Fire'; return r.ammoSt === 'low' ? 'LowAmmo' : 'Aim'; }
    if (st === 'ADVANCE') return 'Move';
    if (st === 'ALERT') return r.ammoSt === 'low' ? 'LowAmmo' : 'Alert';
    if (st === 'DEFEND') return od === 'hold' ? 'FollowOrder' : 'Idle';
    return sp > .8 ? 'Move' : 'Idle';
  }
  /* intencion de locomocion para ANIMACION (LOCO50): 'auto' deja que ella decida por velocidad */
  var MODE = { Idle: 'auto', Patrol: 'auto', Move: 'auto', Alert: 'auto', SeekCover: 'auto', Aim: 'aim', Fire: 'aim', Reload: 'auto', LowAmmo: 'aim', OutOfAmmo: 'auto', SearchAmmo: 'auto', Resupply: 'auto', ReturnToPosition: 'auto', EquipBayonet: 'auto', BayonetReady: 'auto', Melee: 'charge', BayonetCharge: 'charge', Retreat: 'auto', Regroup: 'auto', FollowOrder: 'auto', Dead: 'auto' };
  function setMode(o, r, m) {
    if (r.mode === m) return; r.mode = m;
    if (hasL()) { try { LOCO50.setMode(o, m); } catch (er) { } }
  }
  function locoReload(o, r, dur) { if (hasL()) { try { LOCO50.setMode(o, 'reload', { dur: dur }); } catch (er) { } } }
  function validate(o, r) {
    var st = r.st, mag = getMag(o, r), bad = false;
    if (st === 'Fire' && (mag <= 0 || r.rel > 0 || r.sub)) bad = true;
    if (st === 'Reload' && !(r.rel > 0)) bad = true;
    if (st === 'OutOfAmmo' && total(o, r) > 0) bad = true;
    if ((st === 'BayonetReady' || st === 'BayonetCharge' || st === 'Melee') && r.sub && r.bay !== 'fixed') bad = true;
    if (st === 'EquipBayonet' && r.bay === 'sheathed' && time - r.subT > 1) bad = true;
    if (st === 'Dead' && o.hp > 0 && !isDown(o)) bad = true;
    if (r.sub && r.sub !== 'search' && r.sub !== 'resupply' && r.sub !== 'take' && r.sub !== 'return' && !r.busy) bad = true;
    if (bad) S.bad++;
    return bad;
  }
  var LIM = { Reload: 14, Resupply: 40, SearchAmmo: 6, EquipBayonet: 12, BayonetCharge: 30, Melee: 20, ReturnToPosition: 25, BayonetReady: 40 };

  /* ------------------------------------------------------------------ */
  /* 12. Hilos de integracion                                            */
  /* ------------------------------------------------------------------ */
  var _te = thinkE33;
  thinkE33 = function (e, a, dt) {
    var r = e.r50;
    if (r && RIF.on && r.sub) { seeE33(e, a, dt); hearE33(e, a); return; }
    return _te(e, a, dt);
  };
  if (typeof SELFE33 !== 'undefined') SELFE33.RIF = 1;
  if (typeof fire30 === 'function') { /* ya envuelto arriba */ }

  function preFrame(dt) {
    if (!RIF.on) return;
    var i, o, r;
    for (i = 0; i < RIF.list.length; i++) {
      o = RIF.list[i]; r = o.r50;
      if (r.side === 'a') {
        o.mag = r.mag;
        if (r.rel > 0) { r.rel -= dt; if (r.rel <= 0) finishReload(o, r); else o.rl = MAX(o.rl || 0, .45); }
        if (r.side === 'a' && r.sub && r.sub !== 'search') o.act = o.act === 'run' ? 'run' : o.act;
      } else {
        if (r.rel > 0) { r.rel = MAX(0, o.a33.rel); if (!(o.a33.rel > 0)) { r.rel = 0; o.a33.mag = r.baseMag + r.load; } }
      }
    }
  }
  function frame(dt) {
    var t0 = performance.now();
    if (level !== lvSeen || time < tSeen - 1) { RIF.reset(); }
    tSeen = time;
    RAY = 0; scan(); foes();
    if (time - crT > 2) { crT = time; scanCrates(); }
    var n = RIF.list.length, done = 0, i, o, r, guard = 0;
    while (done < RIF.cfg.perFrame && guard < n) {
      guard++;
      rr = (rr + 1) % n; o = RIF.list[rr]; if (!o) break; r = o.r50;
      if (time < r.nextT) continue;
      var far = HYP(o.g.position.x - cam.position.x, o.g.position.z - cam.position.z) > 90;
      r.nextT = time + (far ? RIF.cfg.thinkFar : RIF.cfg.thinkNear) * (.85 + R() * .3);
      done++; S.ticks++;
      try { think(o, r, MAX(dt, .1)); } catch (er) { if (!RIF.err) { RIF.err = er; if (W.console) console.warn('[rifleman_v50] think', er); } r.sub = null; r.busy = false; }
      var lb = label(o, r);
      if (lb !== r.st) { if (r.st) S.st[r.st] = (S.st[r.st] || 0) + (time - r.stT); r.st = lb; r.stT = time; r.stStart = time; }
      setMode(o, r, MODE[lb] || 'idle');
      validate(o, r);
      if (LIM[lb] && time - r.stT > LIM[lb]) { S.stuck++; r.stT = time; if (r.sub) release(o, r); r.rel = r.side === 'a' ? 0 : r.rel; }
    }
    if (time - (RIF.offT || 0) > 1.5) { RIF.offT = time; officerTick(); }
    /* mejoras de marca para allies con orden pendiente */
    var ms = performance.now() - t0; S.ms += ms; S.frames++; if (ms > S.msMax) S.msMax = ms;
  }
  RIF.reset = function () {
    lvSeen = level; for (var i = 0; i < RIF.list.length; i++) { var o = RIF.list[i]; if (o.r50) { o.r50.sub = null; o.r50.busy = false; } }
    RIF.list.length = 0; crateReset(); sceneScanLv = -1; sceneScanT = -99; scanT = 0; foeT = 0; crT = -9; fEn.length = 0; fAl.length = 0;
    for (var j = RIF.crates.length - 1; j >= 0; j--) if (RIF.crates[j].lv !== level && RIF.crates[j].lv !== undefined && RIF.crates.length > 400) RIF.crates.splice(j, 1);
  };
  var _upd = update;
  update = function (dt) {
    if (typeof playing !== 'undefined' && playing && RIF.on) { try { preFrame(dt); } catch (er) { if (!RIF.err) { RIF.err = er; if (W.console) console.warn('[rifleman_v50] pre', er); } } }
    var res = _upd(dt);
    if (typeof playing !== 'undefined' && playing && RIF.on) { try { frame(dt); } catch (er) { if (!RIF.err) { RIF.err = er; if (W.console) console.warn('[rifleman_v50] frame', er); } } }
    return res;
  };

  /* bajas atribuidas y golpes al jugador (metricas) */
  if (typeof kill === 'function') { var _k = kill; kill = function (e) { try { if (e && e.hp <= 0 && e.lastBy && e.lastBy.name) { for (var i = 0; i < RIF.list.length; i++) { var n = RIF.list[i]; if (n.r50.side === 'a' && n.name === e.lastBy.name) { n.r50.kills++; S.killsA++; break; } } } } catch (er) { } return _k.apply(this, arguments); }; }
  if (typeof hitP === 'function') { var _hp = hitP; hitP = function (d) { try { if (typeof ebul !== 'undefined') S.hitsOnP++; } catch (er) { } return _hp.apply(this, arguments); }; }

  /* ------------------------------------------------------------------ */
  /* 13. API publica                                                     */
  /* ------------------------------------------------------------------ */
  RIF.ammo = function (o) {
    var r = o && o.r50; if (!r) return null;
    return { mag: MAX(0, getMag(o, r)), res: r.res, max: r.cap, state: r.ammoSt, rt: r.rt.name };
  };
  RIF.state = function (o) { return o && o.r50 ? o.r50.st : null; };
  RIF.brainOn = function () { return typeof BRAIN50 !== 'undefined' && !!BRAIN50 && !!BRAIN50.on; };
  RIF.brain = function (v) { if (typeof BRAIN50 !== 'undefined' && BRAIN50 && BRAIN50.setOn) return BRAIN50.setOn(!!v); return false; };
  RIF.stats = function () {
    var d = Object.assign({}, S); d.st = Object.assign({}, S.st); d.why = Object.assign({}, S.why);
    d.managed = RIF.list.length; d.msAvg = +(S.ms / MAX(1, S.frames)).toFixed(3); d.msMax = +S.msMax.toFixed(2); d.ms = +S.ms.toFixed(1);
    d.crates = RIF.crates.filter(function (c) { return c.lv === level; }).length;
    d.cratesEmpty = RIF.crates.filter(function (c) { return c.lv === level && c.empty; }).length;
    d.shotsPerKillA = S.killsA ? +(S.shotsA / S.killsA).toFixed(1) : null;
    d.err = RIF.err ? String(RIF.err.message || RIF.err) : null;
    d.brain = RIF.brainOn();
    return d;
  };
  RIF.resetStats = function () { RIF.stats_ = RIF.stats0(); S = RIF.stats_; };
  RIF.dump = function () {
    return RIF.list.map(function (o) { var r = o.r50; return { n: o.name || o.k8 || 'e', side: r.side, st: r.st, sub: r.sub, mag: getMag(o, r), res: r.res, bay: r.bay, ord: r.ord ? r.ord.k + ':' + r.ord.state : '' }; });
  };
  RIF.doc = 'Cerebro ON: obediencia, riesgo de cruzar zonas batidas, carga y bayoneta dependen de miedo/disciplina/rendicion de e.b50 (BRAIN50); los soldados asustados rechazan cargas y no cruzan zonas expuestas. Cerebro OFF (RIF50.brain(false)): solo perfiles AI33; obediencia fija por pf.brave, sin miedo ni rendicion.';
  RIF.version = 'v50.rif.1';
})(window);
