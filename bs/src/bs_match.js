/* =============================================================================
   Aethrion · Operation Black Sky — bs_match.js · MENÚ, PARTIDA, HUD, RESULTADOS
   · Botón «OPERATION BLACK SKY» en el menú del códice (v26) -> pantalla de preparación (bots 1-30, 16 por defecto,
     dificultad, lanzar).
   · Arranque: VARESK21.start({mode:'bs'}) (mapa XXI sin misión) + bots + botín + inserción desde el zepelín.
   · Partida: todos contra todos (jugador incluido), contador de supervivientes, feed de bajas, muerte del jugador ->
     resultado (puesto, bajas, tiempo) con espectador simple del bot que te mató, victoria si quedás último en pie,
     estadísticas finales, volver al menú limpia todo (scene, obstB, enemies, NPC11, bullets, HUD).
   · Ganchos del motor (sólo activos con BSM.on): update, fire, swap, jump, interact, swordAtk/bayAtk, boom, end, toggleMG.
   · Daño, muertes y estado de partida: SIEMPRE por BSAUTH (bs_auth.js), listo para un servidor futuro.
   Bots locales; no es online.
   ============================================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.BSM) return;
  var A = window.BSAUTH, U = window.BSU, L = window.BSLOOT, B = window.BSBOT, Z = window.BSZEP, hyp = Math.hypot;
  var M = window.BSM = {
    on: false, phase: 'idle', t: 0, cfg: null, match: null, rnd: null, hooked: false, spec: null, shown: null,
    perf: { sum: 0, max: 0, n: 0 }, stats: { dmgDealt: 0, dmgTaken: 0, shots: 0 }, leak0: null, melee: null, lastHit: null, resultOpen: false
  };
  var $ = function (id) { return document.getElementById(id); };
  var DIFF = { easy: 'Fácil', normal: 'Normal', hard: 'Difícil' };

  /* ---------------------------------------------------------------- menú y preparación */
  var CSS = '#bsPrep{position:fixed;inset:0;z-index:10050;display:none;align-items:center;justify-content:center;background:rgba(8,6,4,.88);font-family:Georgia,serif;color:#f1e4c0}#bsPrep .c{width:min(560px,92vw);max-height:94vh;overflow:auto;border:2px solid #8a6a2a;background:#17110a;padding:22px 26px;box-shadow:0 0 40px #000}#bsPrep h1{margin:0 0 4px;font-size:26px;letter-spacing:5px;color:#ffd98a;font-weight:normal}#bsPrep .s{color:#b89a60;font-size:12px;letter-spacing:3px;margin-bottom:12px}#bsPrep p{font-size:14px;line-height:1.5;color:#d8c9a2;margin:8px 0}#bsPrep label{display:block;margin:14px 0 4px;letter-spacing:2px;font-size:13px;color:#e0c888}#bsPrep input[type=range]{width:100%}#bsPrep select{width:100%;padding:9px;background:#302417;color:#f3e6c4;border:1px solid #a77b35;font:15px Georgia}#bsPrep .r{display:flex;gap:10px;margin-top:20px}#bsPrep button{flex:1;padding:13px 10px;font:bold 15px Georgia;letter-spacing:3px;text-transform:uppercase;cursor:pointer;border:2px solid #a77b35;background:#2a1e10;color:#f3e6c4}#bsPrep button.go{background:linear-gradient(#e8c060,#b8862a);color:#1c1408;border-color:#fff0b8}#cbBS{border-color:#c0523a!important;color:#ffb89a!important}#cbBS small{color:#c99a80!important}#bsRes{position:fixed;inset:0;z-index:10040;display:none;align-items:center;justify-content:center;background:rgba(6,4,3,.78);font-family:Georgia,serif;color:#f1e4c0}#bsRes .c{width:min(520px,92vw);max-height:94vh;overflow:auto;border:2px solid #8a6a2a;background:#17110a;padding:22px 26px;text-align:center}#bsRes h1{margin:0;font-size:34px;letter-spacing:6px;color:#ffd98a;font-weight:normal}#bsRes .pl{font-size:60px;color:#fff;margin:6px 0}#bsRes table{width:100%;font-size:14px;margin:10px 0;border-collapse:collapse}#bsRes td{padding:4px 6px;border-bottom:1px solid #3a2c1a;text-align:left}#bsRes td+td{text-align:right;color:#ffd98a}#bsRes .r{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}#bsRes button{flex:1;min-width:130px;padding:12px 8px;font:bold 14px Georgia;letter-spacing:2px;text-transform:uppercase;cursor:pointer;border:2px solid #a77b35;background:#2a1e10;color:#f3e6c4}#bsRes button.go{background:linear-gradient(#e8c060,#b8862a);color:#1c1408}#bsHud{position:fixed;left:16px;top:312px;z-index:23;pointer-events:none;font-family:Georgia,serif;text-align:left;line-height:1.15;color:#f3e6c4;text-shadow:0 2px 6px #000;letter-spacing:2px;display:none}#bsHud b{font-size:26px;color:#ffd98a}#bsSpec{position:fixed;left:50%;bottom:9%;transform:translateX(-50%);z-index:10041;display:none;text-align:center;font-family:Georgia,serif;color:#f1e4c0;text-shadow:0 2px 6px #000;letter-spacing:2px}#bsSpec button{pointer-events:auto;margin:6px 4px;padding:10px 16px;font:bold 13px Georgia;letter-spacing:2px;background:#2a1e10;color:#f3e6c4;border:2px solid #a77b35;text-transform:uppercase}#bsLoad{position:fixed;inset:0;z-index:10060;display:none;align-items:center;justify-content:center;background:#080604;color:#e8c878;font:22px Georgia;letter-spacing:6px}';
  function mkDom() {
    if ($('bsPrep')) return;
    var st = document.createElement('style'); st.id = 'bsCss'; st.textContent = CSS; document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'bsPrep';
    d.innerHTML = '<div class="c"><h1>OPERATION BLACK SKY</h1><div class="s">VARESK · LA NOCHE DESPUÉS DE LA EVACUACIÓN</div><p>Al ponerse la luna Ámbar, el cielo sobre el puerto se abrió. El zepelín de Eisenmark es ahora un transporte mercenario que suelta combatientes sobre Varesk: desertores, saqueadores y soldados perdidos de todos los bandos. <b>Nadie es aliado de nadie.</b> Saltá, buscá un arma y quedá último en pie.</p><p style="font-size:12px;color:#a89870">Bots locales (no es una partida online). Aterrizás con el sable de abordaje: el resto del armamento y la munición hay que encontrarlos en cofres y cajas.</p><label>COMBATIENTES (bots, sin contarte): <b id="bsNv">16</b></label><input id="bsN" type="range" min="1" max="30" value="16"><label>DIFICULTAD</label><select id="bsD"><option value="easy">Fácil</option><option value="normal" selected>Normal</option><option value="hard">Difícil</option></select><label>MODO</label><select id="bsMo"><option value="bs">Black Sky · último en pie</option><option value="ba">Black Auferstehung · resurgimiento, engendros y dracos</option></select><label>MAPA</label><select id="bsMa"><option value="21">XXI · Varesk</option><option value="18">XVIII · Varnholt (Martillo de Nieve)</option></select><div class="r"><button id="bsBack" type="button">Volver</button><button id="bsGo" class="go" type="button">Lanzar</button></div></div>';
    document.body.appendChild(d);
    var r = document.createElement('div'); r.id = 'bsRes'; r.innerHTML = '<div class="c"></div>'; document.body.appendChild(r);
    var h = document.createElement('div'); h.id = 'bsHud'; document.body.appendChild(h);
    var sp = document.createElement('div'); sp.id = 'bsSpec'; document.body.appendChild(sp);
    var ld = document.createElement('div'); ld.id = 'bsLoad'; ld.textContent = 'PREPARANDO EL DESPLIEGUE…'; document.body.appendChild(ld);
    var n = $('bsN'), nv = $('bsNv'); n.addEventListener('input', function () { nv.textContent = n.value; });
    $('bsBack').addEventListener('click', function () { d.style.display = 'none'; });
    $('bsGo').addEventListener('click', function () { d.style.display = 'none'; M.start({ n: +n.value, diff: $('bsD').value, aufer: $('bsMo').value === 'ba', map: +$('bsMa').value }); });
  }
  function addButton() {
    var Lc = $('codL'); if (!Lc) return false;
    mkDom();
    if ($('cbBS')) return true;
    var b = document.createElement('button'); b.className = 'cb'; b.id = 'cbBS'; b.type = 'button'; b.setAttribute('data-p', 'bs');
    b.innerHTML = 'OPERATION BLACK SKY<small>Battle Royale · salto desde el zepelín · bots locales</small>';
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); M.openPrep(); }, true);
    var ref = Lc.querySelector('.cb[data-p="cpL"]') || Lc.querySelector('.cb');
    if (ref) Lc.insertBefore(b, ref); else Lc.appendChild(b);
    return true;
  }
  M.openPrep = function () { mkDom(); $('bsPrep').style.display = 'flex'; };
  (function boot() { var n = 0, iv = setInterval(function () { try { if (addButton() || ++n > 160) clearInterval(iv); } catch (e) { if (++n > 160) clearInterval(iv); } }, 250); })();

  /* ---------------------------------------------------------------- ganchos del motor */
  function install() {
    if (M.hooked) return; M.hooked = true;
    var w = window;
    var _upd = w.update;
    w.update = function (dt) {
      if (!M.on) return _upd.apply(this, arguments);
      var d = Math.min(dt, 0.05), t0 = performance.now(), i;
      M.t += d;
      prePass(d);
      var t1 = performance.now();
      _upd.apply(this, arguments);
      var t2 = performance.now();
      postPass(d);
      var ms = (t1 - t0) + (performance.now() - t2);
      M.perf.sum += ms; M.perf.n++; if (ms > M.perf.max) M.perf.max = ms;
      M.perf.base = (M.perf.base || 0) + (t2 - t1);
    };
    var _fire = w.fire;
    w.fire = function () {
      if (!M.on) return _fire.apply(this, arguments);
      if (!M.groundOK() || M.melee && M.melee.lock) return;
      if (!L.owned(P.cur)) return;
      if (P.cur === 'sword') return _fire.apply(this, arguments);
      var n0 = bullets.length, m0 = P.weapons[P.cur].mag;
      if (L.heal) L.cancelHeal('Curación interrumpida');
      _fire.apply(this, arguments);
      if (bullets.length > n0 && P.weapons[P.cur].mag < m0) onPlayerShot(bullets[bullets.length - 1]);
    };
    /* revisión del arma: R con el cargador lleno (como en los niveles 13-18) */
    var _rel = w.reload;
    if (typeof _rel === 'function') w.reload = function () {
      if (M.on && P.cur !== 'sword' && M.groundOK()) { var ww = P.weapons[P.cur]; if (ww && ww.mag >= ww.max && !(P.rel > 0)) { try { VM13.ins = 2.4; } catch (e) { } return; } }
      return _rel.apply(this, arguments);
    };
    var _swap = w.swap;
    w.swap = function () {
      if (!M.on) return _swap.apply(this, arguments);
      if (!M.groundOK() || P.roll > 0 || P.swT >= 0) return;
      var lst = L.ownedList(); if (lst.length < 2) { U.say('Sólo tenés el sable.', 1.4); return; }
      var i = lst.indexOf(P.cur); P.cur = lst[(i + 1) % lst.length]; P.rel = 0; P.reloading = null;
      U.tone('square', 500, 400, 0.06, 0.03); U.say(A.WEAPONS[P.cur].n, 1.4);
    };
    var _jump = w.jump;
    w.jump = function () {
      if (!M.on) return _jump.apply(this, arguments);
      if (Z.ps === 'board' || Z.ps === 'fall') { Z.action(); return; }
      if (Z.ps !== 'ground') return;
      return _jump.apply(this, arguments);
    };
    /* primera persona (la vista la dibuja VEYRN_FP.vista21 vía vmUpd13): sable 'sb', pistola de reglamento 'P', escopeta 'Sg' (rig propio de VM32);
       fusil, subfusil y ametralladora ligera son los GLB de Veyrn (V98, Sturm V22K, V-MG 19) que monta veyrn_fp.js sobre el slot */
    if (typeof w.vmKey32 === 'function') { var _vk = w.vmKey32; w.vmKey32 = function () { if (M.on && !P.mg) { if (P.cur === 'sword') return 'sb'; if (P.cur === 'shotgun') return 'Sg'; if (P.cur === 'revolver') return 'P'; } return _vk.apply(this, arguments); }; }
    var _int = w.interact;
    w.interact = function () {
      if (!M.on) return _int.apply(this, arguments);
      if (Z.ps === 'board' || Z.ps === 'fall') { Z.action(); return; }
      if (Z.ps !== 'ground') return;
      if (window.BSAUF && BSAUF.on && BSAUF.use()) return;
      if (L.usePlayer()) return;
      return _int.apply(this, arguments);
    };
    var _tmg = w.toggleMG;
    if (typeof _tmg === 'function') w.toggleMG = function () { if (M.on && !P.mg) { try { if (!nearMG()) return; } catch (e) { return; } } return _tmg.apply(this, arguments); };
    var _sw = w.swordAtk;
    w.swordAtk = function () { var s0 = P.swT; var r = _sw.apply(this, arguments); if (M.on && M.groundOK()) meleeStart(A.WEAPONS.sword.dmg, 0.2); return r; };
    var _bay = w.bayAtk;
    w.bayAtk = function () { var r = _bay.apply(this, arguments); if (M.on && M.groundOK()) meleeStart(42, 0.22); return r; };
    var _boom = w.boom;
    w.boom = function (pos) { var r = _boom.apply(this, arguments); if (M.on) { try { B.blast(pos.x, pos.z, 7.5, 130, 'P'); } catch (e) { } } return r; };
    var _end = w.end;
    w.end = function (win) {
      if (!M.on) return _end.apply(this, arguments);
      if (!win) { M.playerDead(); return; }
      return;
    };
  }
  function meleeStart(dmg, delay) {
    if (M.melee && M.melee.t > 0) return;
    M.melee = { t: delay, dmg: dmg, lock: 0 };
  }
  function onPlayerShot(b0) {
    var def = A.WEAPONS[P.cur], i, sp = b0.v.length();
    M.stats.shots++;
    if (def.kind === 'shotgun') {
      for (i = 0; i < def.pellets; i++) {
        var bb = i === 0 ? b0 : { m: new THREE.Mesh(b0.m.geometry, b0.m.material), v: b0.v.clone(), life: b0.life, dmg: b0.dmg };
        if (i) { bb.m.position.copy(b0.m.position); scene.add(bb.m); bullets.push(bb); }
        bb.v.x += (Math.random() - 0.5) * def.spread * sp; bb.v.y += (Math.random() - 0.5) * def.spread * sp * 0.7; bb.v.z += (Math.random() - 0.5) * def.spread * sp;
        bb.v.setLength(sp * (0.9 + Math.random() * 0.1)); bb.dmg = def.dmg; bb.w = 'shotgun';
      }
      U.snd('escopeta', 0.9, P.g.position.x, P.g.position.z, { reach: 90, max: 600 });
    } else if (def.kind === 'lmg') {
      b0.v.x += (Math.random() - 0.5) * def.spread * sp; b0.v.y += (Math.random() - 0.5) * def.spread * sp * 0.5; b0.v.z += (Math.random() - 0.5) * def.spread * sp; b0.v.setLength(sp);
      b0.w = 'lmg'; U.snd('ametralladora', 0.7, P.g.position.x, P.g.position.z, { reach: 90, max: 600 });
    } else b0.w = P.cur;
    b0.dmg = def.dmg;
    B.noiseAt(P.g.position.x, P.g.position.z, { rifle: 230, lmg: 220, smg: 150, shotgun: 170, revolver: 105 }[P.cur] || 120, 'P');
  }

  /* ---------------------------------------------------------------- utilidades de estado */
  M.playerOnGround = function () { return M.on && Z.ps === 'ground' && M.phase === 'ground' && P.hp > 0; };
  M.groundOK = function () { return M.on && (Z.ps === 'ground') && M.phase === 'ground'; };
  M.alive = function () { return M.match ? A.aliveCount(M.match) : 0; };

  /* ---------------------------------------------------------------- arranque */
  M.start = function (cfg) {
    if (M.on) return;
    cfg = cfg || {}; cfg.n = Math.max(1, Math.min(30, cfg.n | 0 || 16)); cfg.diff = cfg.diff || 'normal'; cfg.map = +cfg.map === 18 ? 18 : 21; cfg.aufer = !!cfg.aufer;
    mkDom(); var ld = $('bsLoad'); ld.style.display = 'flex';
    M.cfg = cfg;
    setTimeout(function () { try { M._start(cfg); } catch (e) { try { console.error('BS start', e); } catch (e2) { } ld.style.display = 'none'; M.err = e && e.stack || String(e); } ld.style.display = 'none'; }, 60);
  };
  M._start = function (cfg) {
    var seed = (cfg.seed != null ? cfg.seed : (Math.random() * 4294967296)) >>> 0;
    M.seed = seed; M.rnd = A.rng(seed); U.rnd = M.rnd;
    /* snapshot para comprobar fugas al volver al menú */
    M.leak0 = { scene: scene.children.length, obstB: obstB.length, enemies: enemies.length, npc: typeof NPC11 !== 'undefined' ? NPC11.length : 0, bullets: bullets.length };
    try { difficulty = cfg.diff; } catch (e) { }
    try { if ($('difficulty')) $('difficulty').value = cfg.diff; } catch (e) { }
    try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); } if (ac && ac.state === 'suspended') ac.resume(); if (typeof startMusic === 'function') startMusic(); } catch (e2) { }
    var mEl = $('menu'); if (mEl) mEl.style.display = 'none';
    if (P && P.g) P.g.visible = true;
    try { cam.fov = 65; cam.updateProjectionMatrix(); } catch (e3) { }
    if (cfg.map === 18 && window.BSMAP18) BSMAP18.start(cfg); else { if (window.BSMAP18) BSMAP18.on = false; VARESK21.start({ mode: 'bs' }); }
    U.init();
    install();
    L.startPlayer();
    var names = [], pool = [], i; for (i = 0; i < 40; i++) pool.push(i);
    for (i = 0; i < cfg.n; i++) names.push('');
    /* nombres sin repetir */
    var NM = ['Brandt', 'Hallmann', 'Stein', 'Vogt', 'Lenk', 'Merten', 'Auer', 'Brenner', 'Dorn', 'Ehlert', 'Fink', 'Gerlach', 'Kühn', 'Marek', 'Nowak', 'Ostermann', 'Lutz', 'Koller', 'Rask', 'Drovna', 'Sokol', 'Orlov', 'Petrov', 'Varga', 'Halvard', 'Isk', 'Tormund', 'Wessel', 'Ravn', 'Kessler', 'Maren', 'Dolan', 'Quill', 'Ferro', 'Salk', 'Ybarra'];
    for (i = NM.length - 1; i > 0; i--) { var j = Math.floor(M.rnd() * (i + 1)), t = NM[i]; NM[i] = NM[j]; NM[j] = t; }
    var pn = 'Vos';
    var all = [pn]; for (i = 0; i < cfg.n; i++) all.push(NM[i % NM.length]);
    M.match = A.newMatch(cfg.n + 1, all, 'P');
    B.reset();
    var bots = [];
    for (i = 0; i < cfg.n; i++) { var bt = B.create(i, 'B' + (i + 1), NM[i % NM.length], M.rnd); M.match.ents[bt.id].name = bt.name; B.add(bt); bots.push(bt); }
    M.match.ents.P.name = 'Vos';
    L.build(M.rnd);
    if (window.BSFR) BSFR.start(M.rnd, U.geo().zone);
    /* Black Sky también usa el motor de criaturas, en modo liviano: solo la custodia de las extracciones */
    if (window.BSAUF) BSAUF.start(cfg.aufer ? cfg : { lite: true, n: cfg.n, diff: cfg.diff, map: cfg.map }, M.rnd);
    if (window.BSEXT) { BSEXT.start(); BSEXT.hookMM(); }
    M.extracted = null;
    M.t = 0; M.phase = 'board'; M.on = true; M.spec = null; M.resultOpen = false; M.lastHit = null; M.melee = null;
    M.stats = { dmgDealt: 0, dmgTaken: 0, shots: 0 }; M.perf = { sum: 0, max: 0, n: 0 };
    Z.begin(M.rnd, bots, cfg);
    B.on = true;
    P.hp = 100; P.inv = 0;
    try { playing = true; var tc = $('tc'); if (tc) tc.style.display = 'block'; } catch (e4) { }
    $('bsHud').style.display = 'block';
    try { if (rend && rend.domElement && rend.domElement.requestPointerLock) rend.domElement.requestPointerLock(); } catch (e5) { }
    refreshHud(true);
  };

  /* ---------------------------------------------------------------- por fotograma */
  var hudT = 0, objT = 0, zoneT = 0;
  function prePass(dt) {
    /* posiciones previas de balas del jugador (impacto con segmento) */
    for (var i = 0; i < bullets.length; i++) { var b = bullets[i]; if (b.p0x === undefined) { b.p0x = b.m.position.x - b.v.x * dt; b.p0y = b.m.position.y - b.v.y * dt; b.p0z = b.m.position.z - b.v.z * dt; } }
    Z.pre(dt);
    /* memoria de posiciones para el bucle del motor */
    for (i = 0; i < bullets.length; i++) { b = bullets[i]; b.q0x = b.m.position.x; b.q0y = b.m.position.y; b.q0z = b.m.position.z; }
  }
  function scanBullets(dt) {
    for (var i = bullets.length - 1; i >= 0; i--) {
      var b = bullets[i], q = b.m.position, ax = b.q0x === undefined ? q.x - b.v.x * dt : b.q0x, ay = b.q0y === undefined ? q.y - b.v.y * dt : b.q0y, az = b.q0z === undefined ? q.z - b.v.z * dt : b.q0z;
      var h = B.hitSegment(ax, ay, az, q.x, q.y, q.z);
      if (h && U.los(ax, ay, az, h.x, h.y, h.z)) {
        var def = A.WEAPONS[b.w || P.cur] || A.WEAPONS.rifle, d = hyp(h.x - P.g.position.x, h.z - P.g.position.z);
        var wq = L.wq(b.w || P.cur), dm = A.shotDamage({ wid: b.w || P.cur, dist: d, head: h.head, q: wq });
        var dmg = (def.pellets > 1 ? def.dmg * A.QUALITY[wq].dmgMul * (h.head ? 1.5 : 1) * Math.max(0.35, 1 - d / (def.range * 1.4)) : dm.dmg);
        M.hurt(h.bot.id, dmg, 'P', b.w || P.cur, h.head, 1);
        try { burst(h.x, h.y, h.z, 0xaa1a10, 4, 0.3, 3); var cr = $('cr'); if (cr) { cr.classList.add(h.head ? 'head' : 'hit'); setTimeout(function () { cr.classList.remove('hit', 'head'); }, 120); } } catch (e) { }
        scene.remove(b.m); bullets.splice(i, 1);
      }
    }
  }
  var stormT = 0;
  function stormTick() {
    var Zn = B.zone, X = U.X, k = 1.2 + 4 * Math.min(1, Math.max(0, (M.t - 120) / 500));
    for (var i = 0; i < B.list.length; i++) {
      var b = B.list[i]; if (!b.alive || b.mode !== 'ground') continue;
      if (hyp(b.p.x - X - Zn.cx, b.p.z - Zn.cz) > Zn.r) M.hurt(b.id, k, 'ZONA', 'zona');
    }
    if (M.phase === 'ground' && P.hp > 0 && hyp(P.g.position.x - X - Zn.cx, P.g.position.z - Zn.cz) > Zn.r) M.hurt('P', k, 'ZONA', 'zona');
  }
  function postPass(dt) {
    Z.post(dt);
    var gOK = M.groundOK() || Z.ps === 'land';
    if (M.phase === 'board' && (Z.ps === 'fall' || Z.ps === 'chute')) M.phase = 'air';
    if (Z.ps === 'ground' && (M.phase === 'air' || M.phase === 'board')) { M.phase = 'ground'; }
    /* la Fractura (cerco por fases); sin el módulo, el cerco viejo */
    if (window.BSFR && BSFR.on) BSFR.tick(dt, M.phase !== 'over');
    else {
      B.zone.r = Math.max(45, 560 - 515 * Math.min(1, Math.max(0, (M.t - 70) / 520)));
      stormT -= dt; if (stormT <= 0 && M.groundOK() && M.t > 120) { stormT = 1; stormTick(); }
    }
    if (window.BSAUF && BSAUF.on) BSAUF.tick(dt);
    if (window.BSEXT && BSEXT.on) { BSEXT.rehook(); BSEXT.tick(dt); }
    var invB = M.groundOK() && P.hp > 0; if (invB !== M._invB) { M._invB = invB; L.showInvButton(invB); }
    B.hunt = (window.BSFR && BSFR.on) ? (BSFR.ph >= 4 || (BSFR.ph >= 2 && A.aliveCount(M.match) <= 4)) : (M.t > 300 || (M.t > 150 && A.aliveCount(M.match) <= 4));
    B.tick(dt, M.rnd);
    L.tick(dt, M.groundOK());
    scanBullets(dt);
    /* melé del jugador */
    if (M.melee) {
      M.melee.t -= dt;
      if (M.melee.t <= 0 && !M.melee.done) { M.melee.done = 1; var fx = -Math.sin(yaw), fz = -Math.cos(yaw); var n = B.meleeP(2.9, 0.45, M.melee.dmg, fx, fz); if (n) { U.tone('square', 260, 160, 0.08, 0.06); } M.melee.cool = 0.4; }
      if (M.melee.done) { M.melee.cool -= dt; if (M.melee.cool <= 0) M.melee = null; }
    }
    if (M.phase === 'dead' || M.phase === 'over') specCam(dt);
    else {
      if (P.hp > 0) L.hudAmmo();
    }
    hudT -= dt; if (hudT <= 0) { hudT = 0.25; refreshHud(false); }
    /* el motor base reescribe #obj en cada cuadro: se fija acá, después */
    var ot = M.phase === 'ground' ? (M.cfg.aufer ? 'BLACK AUFERSTEHUNG · ' : 'ÚLTIMO EN PIE · ') + 'quedan ' + A.aliveCount(M.match) + (window.BSFR && BSFR.on ? (BSFR.outside ? ' · ¡FUERA DEL PERÍMETRO!' : '') : (B.zone.r < 300 ? ' · el cerco se cierra' : '')) : (M.phase === 'dead' || M.phase === 'over' || M.phase === 'resp' ? (window.BSAUF && BSAUF.on && BSAUF.waitText ? BSAUF.waitText() : '') : (Z.objText || ''));
    var oe = $('obj'); if (oe && oe.textContent !== ot) oe.textContent = ot;
    /* brújula: centro de la zona */
    if (M.groundOK()) { try { var xt = window.BSEXT && BSEXT.target(); L9.obj = xt ? [xt.x, xt.z] : [U.X + B.zone.cx, B.zone.cz]; } catch (e) { } }
  }
  function refreshHud(force) {
    if (!M.match) return;
    var m = M.match, left = A.aliveCount(m), k = m.ents.P.kills, el = $('bsHud');
    var s = '<b>' + left + '</b> <span style="font-size:13px;color:#c8b890">/ ' + m.n + ' VIVOS</span><br><span style="font-size:12px;color:#c8b890">BAJAS ' + k + '</span>';
    if (window.BSFR && BSFR.on) s += '<br><span style="font-size:12px;color:' + (BSFR.outside ? '#ff9ad8' : '#d8b0ff') + '">' + BSFR.status() + '</span>';
    if (window.BSAUF && BSAUF.on) s += BSAUF.hud();
    if (window.BSEXT && BSEXT.on) s += BSEXT.hud();
    if (el && el._h !== s) { el._h = s; el.innerHTML = s; }
  }

  /* ---------------------------------------------------------------- daño y muertes (todo por BSAUTH) */
  var KDEF = null;
  M.hurt = function (id, dmg, by, wid, head, hits, kind) {
    var m = M.match; if (!m || m.over) return;
    if (typeof id === 'string' && id.charAt(0) === 'E') { if (window.BSAUF && BSAUF.on) BSAUF.hurt(id, dmg, by, wid, head); return; }
    if (id === 'P') {
      if (!M.playerOnGround() && Z.ps !== 'land') return;
      var ab = A.absorb(L.pinv(), dmg, head, wid);
      if (ab.abs > 0) { dmg = ab.dmg; U.tone('square', 1400, 900, 0.05, 0.03); }
      if (ab.broke) U.say(ab.broke === 'casco' ? '¡Se te partió el casco!' : '¡Se te rompió el chaleco!', 1.8);
      if (L.heal && wid !== 'fractura') L.cancelHeal('Curación interrumpida');
      M.lastHit = { by: by, w: wid, t: M.t }; M.stats.dmgTaken += dmg;
      try { var hp0 = P.hp; hitP(dmg); } catch (e) { }
      return;
    }
    var bot = B.byId(id); if (!bot || !bot.alive || bot.mode === 'fall' || bot.mode === 'zep') return;
    var r = A.applyDamage(bot, dmg, by, wid, head);
    if (bot.healT > 0 && wid !== 'fractura') { bot.healT = 0; bot.st = 'idle'; }
    if (by === 'P') M.stats.dmgDealt += r.dealt;
    try { burst(bot.p.x, bot.p.y + 1.2, bot.p.z, 0xcc2a1a, 3, 0.25, 2); } catch (e2) { }
    if (r.dead) { M.killBot(bot, by, wid); return; }
    /* reacción: se vuelve contra quien lo hirió */
    var att = by === 'P' ? null : B.byId(by);
    if ((by === 'P' || att) && bot.st !== 'fight' && bot.mode === 'ground') {
      var src = by === 'P' ? P.g.position : att.p;
      bot.st = 'fight'; bot.tgt = { ref: att, x: src.x, z: src.z, y: src.y, d: hyp(src.x - bot.p.x, src.z - bot.p.z) }; bot.seenT = M.t; bot.aimT = bot.react * 0.5;
    }
  };
  M.killBot = function (bot, by, wid) {
    if (window.BSAUF && BSAUF.on && BSAUF.botDown(bot, by, wid)) { refreshHud(true); return; }
    var m = M.match, res = A.registerDeath(m, bot.id, by === 'P' ? 'P' : by, wid, M.t);
    if (!res) return;
    U.feed(res.text);
    B.onDeath(bot);
    try { L.dropBag(bot.p.x, bot.p.z, bot.inv, bot); } catch (e) { }
    var kb = B.byId(by); if (kb) kb.kills++;
    if (by === 'P') { try { score += 100; U.tone('sine', 660, 880, 0.12, 0.06); } catch (e2) { } }
    if (res.over) finish();
    refreshHud(true);
  };
  M.playerDead = function () {
    if (M.phase === 'dead' || M.phase === 'over' || !M.match) return;
    var by = M.lastHit ? M.lastHit.by : null, w = M.lastHit ? M.lastHit.w : null;
    L.cancelHeal(null); L.closeInv();
    if (window.BSAUF && BSAUF.on && BSAUF.playerDown(by, w)) return;
    var res = A.registerDeath(M.match, 'P', by, w, M.t);
    if (res) U.feed(res.text);
    M.phase = 'dead'; M.deadAt = M.t; M.killer = by;
    P.hp = 1; P.inv = 9999; P.g.visible = false; P.vy = 0;
    try { firing = false; var tc = $('tc'); if (tc) tc.style.display = 'none'; } catch (e) { }
    M.spec = { id: by && B.byId(by) ? by : null };
    if (res && res.over) { M.phase = 'over'; }
    showResult();
  };
  /* victoria por extracción (bs_extract) */
  M.extractWin = function (name) {
    if (M.phase === 'over' || M.phase === 'dead' || !M.match) return;
    M.extracted = name || 'el camión'; M.phase = 'over'; M.victory = true; P.inv = 9999;
    try { firing = false; L.cancelHeal(null); L.closeInv(); score += 1500; } catch (e) { }
    showResult();
  };
  function finish() {
    var m = M.match;
    if (m.winner === 'P') { M.phase = 'over'; M.victory = true; try { firing = false; } catch (e) { } showResult(); }
    else { if (M.phase !== 'over') { M.phase = 'over'; } showResult(); }
  }

  /* ---------------------------------------------------------------- pantalla de resultado */
  function fmt(t) { var s = Math.max(0, Math.round(t)), mm = Math.floor(s / 60); return mm + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
  function showResult() {
    var m = M.match, e = m.ents.P, el = $('bsRes'), c = el.querySelector('.c');
    var ext = M.extracted, won = m.winner === 'P' || !!ext, st = A.standings(m).slice(0, 6), KN = { FRACTURA: 'la Fractura', ENGENDRO: 'un engendro', DRACO: 'un draco', GUARDIA: 'un guardia de la Autoridad', CORAZA: 'la Coraza de la Autoridad', MAYOR: 'el Bruto Mayor' }, killer = e.by && m.ents[e.by] ? m.ents[e.by].name : (KN[e.by] || null);
    var t = (e.diedAt || M.t) - (M.jumpT0 || 0);
    var rows = ''; for (var i = 0; i < st.length; i++) rows += '<tr><td>' + (st[i].place || '—') + '.º ' + st[i].name + (st[i].human ? ' (vos)' : '') + '</td><td>' + st[i].kills + ' bajas</td></tr>';
    var title = ext ? 'EXTRAÍDO' : won ? 'VICTORIA' : (m.over ? 'PARTIDA TERMINADA' : 'ABATIDO');
    var place = ext ? A.aliveCount(m) : won ? 1 : e.place;
    c.innerHTML = '<h1>' + title + '</h1>' + (ext ? '<div class="pl" style="color:#9aff9a">A SALVO</div>' : '<div class="pl">#' + place + '<span style="font-size:20px;color:#b89a60"> de ' + m.n + '</span></div>') +
      (ext ? '<div style="color:#9aff9a">Saliste de ' + (U.geo().name || 'Varesk') + ' en el camión de ' + ext + ' (+1500) con ' + Math.max(0, A.aliveCount(m) - 1) + ' rivales todavía en pie.</div>' : won ? '<div style="color:#ffd98a">Último en pie en ' + (U.geo().name || 'Varesk') + '.</div>' : (killer ? '<div style="color:#e8b090">Te abatió ' + killer + (e.byW ? ' · ' + A.WEAPONS[e.byW].n : '') + '</div>' : '<div style="color:#e8b090">Caíste.</div>')) +
      (m.over && !won && m.winner ? '<div style="color:#c8b890;margin-top:4px">Ganó ' + m.ents[m.winner].name + '</div>' : '') +
      '<table><tr><td>Bajas</td><td>' + e.kills + '</td></tr><tr><td>Tiempo de partida</td><td>' + fmt(e.alive ? M.t - (M.jumpT0 || 0) : t) + '</td></tr><tr><td>Daño infligido</td><td>' + Math.round(M.stats.dmgDealt) + '</td></tr><tr><td>Daño recibido</td><td>' + Math.round(M.stats.dmgTaken) + '</td></tr><tr><td>Cajas abiertas</td><td>' + L.opened + '</td></tr><tr><td>Ámbar lunar</td><td>' + (L.stats.amber || 0) + '</td></tr>' + (window.BSAUF && BSAUF.on ? BSAUF.resultRows() : '') + (window.BSEXT && BSEXT.stats.opened ? '<tr><td>Custodias abatidas (mini bosses)</td><td>' + ((BSAUF.stats && BSAUF.stats.bKills) || 0) + '</td></tr>' : '') + '</table><table>' + rows + '</table>' +
      '<div class="r">' + (!m.over && !won ? '<button id="bsSpecB" type="button">Espectar</button>' : '') + '<button id="bsAgain" class="go" type="button">Otra partida</button><button id="bsMenu" type="button">Menú</button></div>';
    el.style.display = 'flex'; M.resultOpen = true; try { if (typeof V16 !== 'undefined') V16.hadLock = false; document.exitPointerLock && document.exitPointerLock(); } catch (e2) { }
    var sb = $('bsSpecB'); if (sb) sb.onclick = function () { el.style.display = 'none'; M.resultOpen = false; startSpec(); };
    $('bsAgain').onclick = function () { var cfg = M.cfg; M.cleanup(true); setTimeout(function () { M.start({ n: cfg.n, diff: cfg.diff, map: cfg.map, aufer: cfg.aufer }); }, 80); };
    $('bsMenu').onclick = function () { M.cleanup(true); };
    M.shownResult = { title: title, place: place };
  }
  function startSpec() {
    var sp = $('bsSpec');
    sp.innerHTML = '<div id="bsSpT"></div><button id="bsSpN" type="button">Siguiente</button><button id="bsSpR" type="button">Resultado</button><button id="bsSpM" type="button">Menú</button>';
    sp.style.display = 'block';
    $('bsSpN').onclick = function () { cycleSpec(); };
    $('bsSpR').onclick = function () { showResult(); sp.style.display = 'none'; };
    $('bsSpM').onclick = function () { M.cleanup(true); };
    M.specOn = true;
  }
  function cycleSpec() {
    var live = B.list.filter(function (b) { return b.alive && b.mode === 'ground'; });
    if (!live.length) return;
    var i = M.spec && M.spec.id ? live.findIndex(function (b) { return b.id === M.spec.id; }) : -1;
    M.spec = { id: live[(i + 1) % live.length].id };
  }
  var specY = 0;
  function specCam(dt) {
    P.hp = 1; P.inv = 9999; P.g.visible = false;
    try { for (var k in keys) keys[k] = false; } catch (e) { }
    if (!M.specOn) return;
    var t = M.spec && M.spec.id ? B.byId(M.spec.id) : null;
    if (!t || !t.alive || t.mode !== 'ground') {
      var live = B.list.filter(function (b) { return b.alive && b.mode === 'ground'; });
      if (!live.length) return;
      var best = live[0], bd = 1e9; for (var i = 0; i < live.length; i++) { var d = hyp(live[i].p.x - P.g.position.x, live[i].p.z - P.g.position.z); if (d < bd) { bd = d; best = live[i]; } }
      t = best; M.spec = { id: t.id };
    }
    var h = t.g.rotation.y, tx = t.p.x - Math.sin(h) * 4.2, tz = t.p.z - Math.cos(h) * 4.2;
    cam.position.x += (tx - cam.position.x) * Math.min(1, dt * 5); cam.position.z += (tz - cam.position.z) * Math.min(1, dt * 5);
    cam.position.y += (t.p.y + 2.5 - cam.position.y) * Math.min(1, dt * 5);
    cam.lookAt(t.p.x, t.p.y + 1.3, t.p.z);
    var te = $('bsSpT'); if (te) { var s = 'ESPECTANDO · ' + t.name + ' · ' + A.WEAPONS[t.cur].n + ' · PS ' + Math.round(t.hp); if (te._h !== s) { te._h = s; te.textContent = s; } }
  }

  /* ---------------------------------------------------------------- limpieza total */
  M.cleanup = function (toMenu) {
    if (!M.on && !M.match) return;
    M.on = false; M.phase = 'idle'; M.specOn = false;
    try { Z.end(); } catch (e) { }
    try { if (window.BSFR) BSFR.end(); } catch (eF) { }
    try { if (window.BSEXT) BSEXT.end(); } catch (eX) { }
    try { if (window.BSAUF && BSAUF.on) BSAUF.end(); } catch (eA) { }
    try { L.showInvButton(false); M._invB = false; } catch (eI) { }
    try { B.clear(); } catch (e1) { }
    try { L.clear(); L.endPlayer(); } catch (e2) { }
    for (var i = bullets.length - 1; i >= 0; i--) { try { scene.remove(bullets[i].m); } catch (e3) { } } bullets.length = 0;
    try { for (i = enemies.length - 1; i >= 0; i--) scene.remove(enemies[i].g); enemies.length = 0; } catch (e4) { }
    try { L9.obj = null; } catch (e5) { }
    try { if (window.BSMAP18 && BSMAP18.on) BSMAP18.leave(); else VARESK21.leave(); } catch (e6) { }
    try { playing = false; firing = false; } catch (e7) { }
    ['bsHud', 'bsRes', 'bsSpec', 'bsLoad'].forEach(function (id) { var e = $(id); if (e) { e.style.display = 'none'; if (id !== 'bsHud') e.innerHTML = id === 'bsRes' ? '<div class="c"></div>' : ''; } });
    var pr = $('pr'); if (pr) pr.textContent = '';
    try { P.g.visible = true; P.hp = 100; P.inv = 0; P.vy = 0; P.rel = 0; P.reloading = null; P.cur = 'rifle'; cam.fov = 65; cam.updateProjectionMatrix(); } catch (e8) { }
    try { var tc = $('tc'); if (tc) tc.style.display = 'none'; ambStop && ambStop(); } catch (e9) { }
    U.navDirty();
    M.match = null; M.spec = null; M.resultOpen = false; M.victory = false;
    if (toMenu) {
      var me = $('menu'); if (me) me.style.display = 'flex';
      try { document.exitPointerLock && document.exitPointerLock(); } catch (e10) { }
      try { if (typeof codShow === 'function') codShow('cpL'); } catch (e11) { }
    }
  };
  M.leak = function () {
    var l0 = M.leak0 || {};
    return { scene: scene.children.length - (l0.scene || 0), obstB: obstB.length - (l0.obstB || 0), enemies: enemies.length - (l0.enemies || 0), npc: (typeof NPC11 !== 'undefined' ? NPC11.length : 0) - (l0.npc || 0), bullets: bullets.length - (l0.bullets || 0) };
  };
  M.report = function () {
    var m = M.match; return { phase: M.phase, t: +M.t.toFixed(1), left: m ? A.aliveCount(m) : null, winner: m && m.winner, ps: Z.ps, perf: { ms: +(M.perf.sum / Math.max(1, M.perf.n)).toFixed(3), max: +M.perf.max.toFixed(2), n: M.perf.n, baseMs: +((M.perf.base || 0) / Math.max(1, M.perf.n)).toFixed(3) } };
  };
  M.onJump = function () { M.jumpT0 = M.t; };
  M.onGround = function () { };
})();
