/* SM.M · MISIÓN · «El Último Bastión de Sarmiento» (nivel 23)
   ======================================================================================================
   Teniente Santiago Ríos (Cuerpo Alpino de San Miguel, Argentum) defiende la Gran Muralla de Sarmiento, invierno de 1899, contra el
   desembarco de Zheng-Hua (Operación Dragón del Mar Oriental). Modelo de nivel propio del motor, como Koruna IV (kd_mision.js):
   window.startLevel23(cp), menú (#lvsel value 23 + #cp23), ganchos sobre update / fire / interact / end / swap / boom / render.

   FASES (SM.FASES) · cada una se puede repetir sola: la muerte del jugador (o una condición de derrota) reinicia SÓLO la fase.
     muralla   I   · 4 oleadas con aviso por radio y respiro; ametralladora de la torre San Miguel; secundario: artilleros de Santa Bárbara
     dragones  II  · dragones celestiales anunciados; tomar la batería de San Jorge y derribarlos con el cañón de fuego rápido
     fuertes   III · repliegue por los accesos, contraataque al fuerte norte, mini jefe Sargento Volkov, apoyo de Santa Bárbara
     reino     IV  · escolta de la teniente Quiroga hasta la cámara del cristal (monjes guerreros y cazadragones infiltrados)
     martin    V   · ascensor a la cúpula, C.A.D. 380/95 «San Martín», el Gran Dragón del almirante Gao y su escolta (y la flota)
     corredor  VI  · sostener el corredor ferroviario hasta el tren de heridos y la carga de los catafractos de «Santo Jorge»

   NADA DE TELETRANSPORTES: sólo el punto de control (inicio/reintento de fase) coloca al jugador; entre fases se camina por los accesos
   físicos que da SM.W (el ascensor del cañón es una plataforma que sube con el jugador encima).

   API (window.SM.M): start(cp), tick(dt), phase, running, stats, skipPhase() [QA], _S() [QA], addDoc(k), toggleNotebook(), cine(k,o)
   Usa, si existen: SM.W (groundY, update, tick, setWeather, cupula, los, pts), SM.TR.make (soldados), SM.DR (dragones), SM.CN (cañones).
   Si falta alguno, avisa en consola y sigue jugable con respaldos (suelo plano, mkSoldier, sin dragones).
   ====================================================================================================== */
(function () {
  'use strict';
  window.SM = window.SM || {};
  var SM = window.SM, T3 = window.THREE || T;
  var M = SM.M = SM.M || { phase: null, running: false, stats: {} };
  var S = {};                       /* estado de la corrida */
  var $s = function (id) { return document.getElementById(id); };
  var rnd = Math.random, PI = Math.PI, hyp = Math.hypot;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function warn(k, m) { try { SM.warn(k, m); } catch (e) { } }
  function PT(n) { var p = SM.MAPA.pts[n]; if (!p) { warn('pt_' + n, 'punto inexistente: ' + n); return [0, 0]; } return p; }
  function W() { return SM.W && SM.W.ready !== false && SM.W.groundY ? SM.W : null; }
  function dist(ax, az, bx, bz) { return hyp(ax - bx, az - bz); }
  function pp() { return P.g.position; }
  function DK(a, b, c) { return ({ easy: a, normal: b, hard: c }[typeof difficulty !== 'undefined' ? difficulty : 'normal']) || b; }
  function call(o, fn) { try { if (o && typeof o[fn] === 'function') return o[fn].apply(o, Array.prototype.slice.call(arguments, 2)); } catch (e) { console.warn('[SM.M] ' + fn, e); } }
  function later(ms, f) { var tk = S.runId; setTimeout(function () { if (S.runId === tk) { try { f(); } catch (e) { console.warn('[SM.M] later', e); } } }, ms); }

  /* ====================================================================================================
     MUNDO · respaldo mínimo cuando SM.W no existe (suelo plano + marcadores + muralla con portón + torres)
     ==================================================================================================== */
  var FB = { built: false, grp: null };
  function groundY(x, z) {
    var w = W(); if (w) { try { var g = w.groundY(x, z); if (typeof g === 'number' && isFinite(g)) return g; } catch (e) { } return 0; }
    if (FB.built) { var c = PT('canon_martin'); if (Math.abs(x - (c[0] + 5)) < 14 && Math.abs(z - (c[1] - 5)) < 14) return c[2] || 62; }
    return 0;
  }
  /* altura de la superficie pisable más alta bajo y=ymax (azoteas, adarve de la muralla) */
  function topY(x, z, ymax) { var g = groundY(x, z); try { var f = floorAt({ x: x, y: ymax || 30, z: z }); if (f > g) g = f; } catch (e) { } return g; }
  function fallbackWorld() {
    if (FB.built) return; FB.built = true; var g = new T3.Group(); scene.add(g); FB.grp = g; FB.cols = [];
    warn('mundo', 'SM.W no existe: uso suelo plano y marcadores de respaldo (sólo para pruebas)');
    var gr = new T3.Mesh(new T3.PlaneGeometry(2000, 2000), new T3.MeshLambertMaterial({ color: 0xcfd6da })); gr.rotation.x = -PI / 2; gr.position.y = -0.02; g.add(gr);
    var sea = new T3.Mesh(new T3.PlaneGeometry(900, 2000), new T3.MeshLambertMaterial({ color: 0x2c3e4a })); sea.rotation.x = -PI / 2; sea.position.set(870, 0.01, 0); g.add(sea);
    function box(w, h, d, c, x, y, z, solid) { var m = new T3.Mesh(new T3.BoxGeometry(w, h, d), new T3.MeshLambertMaterial({ color: c })); m.position.set(x, y + h / 2, z); g.add(m); if (solid) { var o = { x: x, z: z, hw: w / 2, hd: d / 2, h: y + h, y0: 0, sm: 1 }; obstB.push(o); FB.cols.push(o); } return m; }
    var wz = SM.MAPA.muralla.z; var x0 = SM.MAPA.muralla.x0, x1 = SM.MAPA.muralla.x1;
    box((-10 - x0), 9, 6, 0x7c7a74, (x0 - 10) / 2, 0, wz, true); box((x1 - 10), 9, 6, 0x7c7a74, (x1 + 10) / 2, 0, wz, true);
    box(20, 3, 6, 0x6a6862, 0, 9, wz, false);
    var tw = ['torre_miguel', 'torre_barbara', 'torre_santiago', 'torre_jorge', 'torre_gabriel', 'torre_rafael', 'mando_inmaculada'];
    tw.forEach(function (n) { var p = PT(n); box(7, 14, 7, 0x6c6a66, p[0], 0, p[1] - 6, true); });
    ['fuerte_n', 'fuerte_e', 'fuerte_o'].forEach(function (n) { var p = SM.MAPA.pts[n]; box(14, 5, 14, 0x5a5a56, p[0] + 10, 0, p[1] - 10, true); });
    var cn = PT('canon_martin'); box(28, 61.5, 28, 0x5b5d60, cn[0] + 5, 0, cn[1] - 5, false); var pl = { x: cn[0] + 5, z: cn[1] - 5, hw: 14, hd: 14, h: 61.55, y0: 0, sm: 1 }; obstB.push(pl); FB.cols.push(pl);
    /* postes de color en cada punto con nombre (ayuda de pruebas) */
    for (var k in SM.MAPA.pts) { var p = SM.MAPA.pts[k]; var m = new T3.Mesh(new T3.CylinderGeometry(0.15, 0.15, 5, 5), new T3.MeshBasicMaterial({ color: 0xff9a30 })); m.position.set(p[0], (p[2] || 0) + 2.5, p[1]); g.add(m); }
    /* tren y vía (visual) */
    var rl = PT('corredor'); box(2.4, 0.15, 340, 0x3a3a38, rl[0], 0, rl[1] + 40, false);
  }
  var hiddenBase = null;
  function hideEngine() {
    if (hiddenBase) return; hiddenBase = [];
    scene.children.slice().forEach(function (o) {
      if (o.isLight || o === P.g || o === (typeof blob !== 'undefined' ? blob : null) || o === (typeof mLight !== 'undefined' ? mLight : null) || o === cam || o.userData && o.userData.sm) return;
      if (o.visible) { o.visible = false; hiddenBase.push(o); }
    });
  }
  function worldInit() {
    hideEngine();
    var w = SM.W;
    /* colisiones fantasma: clearStage() no vacía obst/obstB y quedaban cajas y círculos de otros niveles
       (túnel norte cortado, búnkeres trabados). Antes de levantar el mundo de Sarmiento se vacían una vez. */
    if (w && !w.ready) { try { if (typeof obst !== 'undefined') obst.length = 0; if (typeof obstB !== 'undefined') obstB.length = 0; } catch (e) { } }
    if (w && !w.ready && typeof w.build === 'function') { try { w.build(); } catch (e) { console.warn('[SM.W] build', e); } }
    if (!W()) { fallbackWorld(); } else { warn('mundoOK', 'SM.W detectado: uso el mundo real'); }
    if (SM.DR) { SM.DR.groundY = groundY; }
  }
  function setClima(k) {
    var w = SM.W; if (w && w.setWeather) { try { w.setWeather(k); return; } catch (e) { } }
    var cfg = { niebla: [0xb8c4cc, 0.006, 260], viento: [0xa8b8c8, 0.0035, 520], nevada: [0xc8d2da, 0.007, 240], interior: [0x1c1a1a, 0.012, 120], tormenta: [0x4a4658, 0.004, 480], ventisca: [0x9aa6b2, 0.012, 150] }[k] || [0xb8c4cc, 0.005, 300];
    try { scene.fog = new T3.Fog(cfg[0], 20, cfg[2] * 1.6); scene.background = new T3.Color(cfg[0]); if (typeof skyMesh !== 'undefined') skyMesh.visible = false; cam.far = 1500; cam.updateProjectionMatrix(); } catch (e) { }
  }

  /* ====================================================================================================
     DIÁLOGOS · subtítulos · cuaderno
     ==================================================================================================== */
  function say(key) { var l = SM.LINEAS[key]; if (!l) return; try { if (typeof talk === 'function') talk(l.map(function (a) { return [a[0], a[1], a[2]]; })); } catch (e) { } }
  function sub(t, s) { try { window.say(t, s || 4); } catch (e) { } }
  function radio(t, s) { try { talk([[SM.CAST.radio, t, s || 4.5]]); } catch (e) { sub(t, s); } }
  function feed_(t) { try { feed(t); } catch (e) { } }
  function objetivo(txt, pt) { S.objTxt = txt; S.objPt = pt || null; try { if (pt) obj9(txt, pt[0], pt[1]); else obj9(txt); } catch (e) { var o = $s('obj'); if (o) o.textContent = txt; } }
  /* Banners en COLA: uno por vez (nunca uno encima de otro); los repetidos se descartan y la cola guarda como máximo 3.
     El elemento está display:none mientras no se muestra, así no ocupa lugar en la pila de arriba-centro (stack37 en v37_hud.js). */
  var banQ = [], banBusy = false;
  function banShow(it) {
    var b = $s('smBan'); if (!b) { b = document.createElement('div'); b.id = 'smBan'; b.style.cssText = 'position:fixed;left:50%;top:26%;transform:translateX(-50%);z-index:30;text-align:center;pointer-events:none;color:#f3e6c4;font:700 30px/1.15 Georgia,serif;text-shadow:0 2px 8px #000,0 0 18px #000;opacity:0;transition:opacity .5s;max-width:92vw;display:none'; document.body.appendChild(b); }
    banBusy = true; b._txt = it.txt;
    b.innerHTML = it.txt + (it.sub2 ? '<div style="font:italic 16px Georgia,serif;opacity:.85;margin-top:6px">' + it.sub2 + '</div>' : ''); b.style.display = 'block'; void b.offsetWidth; b.style.opacity = 1;
    clearTimeout(b._t); clearTimeout(b._t2);
    b._t = setTimeout(function () {
      b.style.opacity = 0;
      b._t2 = setTimeout(function () { var n = banQ.shift(); if (n) banShow(n); else { banBusy = false; b._txt = null; b.style.display = 'none'; } }, 550);
    }, it.ms);
  }
  function banner(txt, sub2, ms) {
    var it = { txt: txt, sub2: sub2, ms: ms || 3500 }, b = $s('smBan');
    if (banBusy) {
      if (b && b._txt === txt) return;                                  /* el mismo banner ya está en pantalla */
      for (var i = 0; i < banQ.length; i++) if (banQ[i].txt === txt) return;
      banQ.push(it); if (banQ.length > 3) banQ.shift(); return;
    }
    banShow(it);
  }
  function alerta(txt, ms) {
    var b = $s('smAl'); if (!b) { b = document.createElement('div'); b.id = 'smAl'; b.style.cssText = 'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:29;text-align:center;pointer-events:none;color:#ffb0a0;font:700 20px/1.2 Georgia,serif;text-shadow:0 2px 6px #000,0 0 12px #a00;opacity:0;transition:opacity .25s;background:#2a0a08aa;padding:6px 16px;border:1px solid #c8442c;border-radius:4px;max-width:92vw;display:none'; document.body.appendChild(b); }
    b.textContent = '⚠ ' + txt; b.style.display = 'block'; void b.offsetWidth; b.style.opacity = 1; clearTimeout(b._t); clearTimeout(b._t2);
    b._t = setTimeout(function () { b.style.opacity = 0; b._t2 = setTimeout(function () { b.style.display = 'none'; }, 300); }, ms || 3200);
  }
  /* cuaderno [N] */
  function nbUI() {
    if ($s('smNb')) return;
    var d = document.createElement('div'); d.id = 'smNb';
    d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,92vw);max-height:76vh;overflow:auto;background:#e3dcc6;color:#26221a;border:3px solid #3a4a52;border-radius:6px;padding:16px 20px;font:15px/1.45 Georgia,serif;z-index:60;display:none;box-shadow:0 8px 40px #000c;-webkit-overflow-scrolling:touch;touch-action:pan-y';
    document.body.appendChild(d);
    var b = document.createElement('button'); b.id = 'smNbBtn'; b.textContent = (('ontouchstart' in window) || (navigator.maxTouchPoints | 0) > 0) ? 'CUADERNO' : 'CUADERNO [N]';
    b.style.cssText = 'position:fixed;left:8px;top:46%;z-index:55;background:#27384dcc;color:#e8eef2;border:1px solid #9ab0c0;border-radius:4px;padding:8px 10px;font:12px sans-serif;display:none';
    b.onclick = function (e) { e.stopPropagation(); toggleNb(); }; b.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
    document.body.appendChild(b);
  }
  function renderNb() {
    var d = $s('smNb'); if (!d) return;
    var h = '<div style="font-weight:bold;font-size:18px;border-bottom:1px solid #3a4a52;margin-bottom:8px">Cuaderno del Teniente Santiago Ríos</div>';
    if (!M.docs.length) h += '<i>Aún no hay anotaciones. Buscá papeles marcados con una luz dorada.</i>';
    M.docs.forEach(function (k) { var o = SM.DOCS[k]; if (o) h += '<div style="margin:8px 0"><b>' + o.t + '</b><br>' + o.x + '</div>'; });
    h += '<div style="margin-top:10px;font-size:12px;opacity:.7">' + M.docs.length + ' de ' + Object.keys(SM.DOCS).length + ' documentos · [N] cerrar</div>'; d.innerHTML = h;
  }
  function toggleNb(on) { var d = $s('smNb'); if (!d) return; var show = on === undefined ? d.style.display === 'none' : on; if (show) renderNb(); d.style.display = show ? 'block' : 'none'; if (show) { try { document.exitPointerLock(); } catch (e) { } } }
  M.docs = [];
  function addDoc(k, silent) { if (M.docs.indexOf(k) >= 0 || !SM.DOCS[k]) return false; M.docs.push(k); if (!silent) { sub('Cuaderno [N]: ' + SM.DOCS[k].t, 4); feed_('+ Documento: ' + SM.DOCS[k].t); } try { snd(660, 0.12, 'sine', 0.04); } catch (e) { } SM.emit('doc', { id: k }); return true; }
  M.addDoc = addDoc; M.toggleNotebook = toggleNb;

  /* ====================================================================================================
     CINEMÁTICAS CORTAS · no quitan el control · se saltan con botón, Intro o Espacio
     una pulsación sobrante no salta la siguiente: cada cinemática ignora entradas anteriores a su inicio (+600 ms)
     ==================================================================================================== */
  var cineSt = { on: false, until: 0, t0: 0, ignoreBefore: 0, id: null, look: null, lt: 0, onEnd: null };
  function cineUI() {
    if ($s('smCine')) return;
    var c = document.createElement('div'); c.id = 'smCine'; c.style.cssText = 'position:fixed;inset:0;z-index:40;pointer-events:none;display:none';
    c.innerHTML = '<div style="position:absolute;left:0;right:0;top:0;height:9vh;background:#000;box-shadow:0 0 30px #000"></div><div style="position:absolute;left:0;right:0;bottom:0;height:11vh;background:#000;box-shadow:0 0 30px #000"></div>' +
      '<button id="smSkip" style="position:absolute;right:14px;bottom:calc(11vh + 10px);pointer-events:auto;background:#000a;color:#f3e6c4;border:1px solid #c8b078;border-radius:4px;padding:10px 16px;font:700 15px Georgia,serif;min-width:96px">Saltar ▶</button>';
    document.body.appendChild(c);
    var sk = c.querySelector('#smSkip'); var fn = function (e) { e.preventDefault(); e.stopPropagation(); skipCine(e.timeStamp); };
    sk.addEventListener('click', fn); sk.addEventListener('touchend', fn, { passive: false });
  }
  function cine(key, o) {
    o = o || {}; cineUI(); var lines = SM.LINEAS[key] || o.lines || []; var dur = o.dur || Math.max(3.5, lines.reduce(function (a, l) { return a + (l[2] || 3); }, 0) + 0.8);
    var now = performance.now();
    cineSt.on = true; cineSt.id = key; cineSt.t0 = now; cineSt.until = now + dur * 1000; cineSt.ignoreBefore = now + 600; cineSt.look = o.look || null; cineSt.lt = 0; cineSt.onEnd = o.onEnd || null; cineSt.fade = o.fade;
    $s('smCine').style.display = 'block'; try { if (lines.length) talk(lines.map(function (a) { return [a[0], a[1], a[2]]; })); } catch (e) { }
    if (o.sound) { try { snd(o.sound[0], o.sound[1], o.sound[2] || 'sine', o.sound[3] || 0.05); } catch (e) { } }
    SM.emit('cine', { id: key });
  }
  function endCine() {
    if (!cineSt.on) return; cineSt.on = false; var c = $s('smCine'); if (c) c.style.display = 'none'; var f = cineSt.onEnd; cineSt.onEnd = null; cineSt.look = null;
    if (f) { try { f(); } catch (e) { console.warn('[SM.M] onEnd cine', e); } }
  }
  function skipCine(ts) {
    if (!cineSt.on) return; var t = ts || performance.now(); if (t < cineSt.ignoreBefore) return;   /* pulsación sobrante: no salta ESTA cinemática */
    try { talk([], true); } catch (e) { } try { window.say('', 0.01); } catch (e2) { }
    endCine();
  }
  M.cine = cine;
  function cineTick(dt) {
    if (!cineSt.on) return; var now = performance.now();
    if (cineSt.look) {   /* mirada suave hacia el punto de interés los primeros 1,8 s; el jugador puede moverse y mirar */
      cineSt.lt += dt; if (cineSt.lt < 1.8) {
        var p = pp(), dx = cineSt.look[0] - p.x, dz = cineSt.look[1] - p.z, ty = Math.atan2(-dx, -dz), d = ((ty - yaw + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
        yaw += d * Math.min(1, dt * 2.2); if (cineSt.look[2] !== undefined) pitch += (cineSt.look[2] - pitch) * Math.min(1, dt * 2);
      }
    }
    if (now >= cineSt.until) endCine();
  }
  function installCineKeys() {
    if (window.__smCineKeys) return; window.__smCineKeys = 1;
    addEventListener('keydown', function (e) {
      if (level !== 23 || !M.running || !cineSt.on) return;
      if (e.code === 'Enter' || e.code === 'Space') { if (!e.repeat) skipCine(e.timeStamp); e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  /* ====================================================================================================
     SOLDADOS · cuerpo (SM.TR si existe, mkSoldier si no) y unidades con IA propia
     ==================================================================================================== */
  var U = [];                 /* todas las unidades vivas o recién muertas */
  var CORPSES = [];
  var RP = {
    infanteria: { hp: 50, sp: 3.3, rng: 62, dmg: 9, cd: 1.9 }, fusilero: { hp: 50, sp: 3.4, rng: 60, dmg: 9, cd: 1.8 }, asalto: { hp: 62, sp: 4.4, rng: 40, dmg: 8, cd: 1.0 },
    marino: { hp: 55, sp: 3.7, rng: 52, dmg: 9, cd: 1.7 }, elite: { hp: 95, sp: 4.0, rng: 56, dmg: 12, cd: 1.4 }, guardia: { hp: 100, sp: 3.6, rng: 50, dmg: 12, cd: 1.5 },
    monje: { hp: 130, sp: 6.6, rng: 2.4, dmg: 22, cd: 0.85, melee: true }, oficial: { hp: 80, sp: 3.3, rng: 60, dmg: 10, cd: 1.3 }, mg: { hp: 60, sp: 2.2, rng: 95, dmg: 5, cd: 0.16, burst: true },
    volkov: { hp: 900, sp: 3.3, rng: 78, dmg: 15, cd: 0.55, boss: true }, artillero: { hp: 55, sp: 3.4, rng: 55, dmg: 8, cd: 1.9 }, explorador: { hp: 55, sp: 4.4, rng: 72, dmg: 12, cd: 2.3 },
    zapador: { hp: 60, sp: 3.4, rng: 40, dmg: 8, cd: 1.7 }, antidraco: { hp: 70, sp: 3.4, rng: 60, dmg: 11, cd: 1.7 }, capellan: { hp: 60, sp: 3.2, rng: 0, dmg: 0, cd: 9 }, caballeria: { hp: 160, sp: 12, rng: 4, dmg: 60, cd: 0.7 },
    quiroga: { hp: 220, sp: 4.2, rng: 45, dmg: 8, cd: 1.6 }, caz: { hp: 85, sp: 4.6, rng: 52, dmg: 12, cd: 1.15 }
  };
  var REG = { /* rol de la unidad -> rol de SM.TR + unidad de SM.REGIMIENTOS */
    caz: { rol: 'asalto', uni: 'zh_cazadragones' }, marino: { rol: 'marino', uni: 'zh_marino' }, monje: { rol: 'monje', uni: 'zh_monje' }, elite: { rol: 'elite', uni: 'zh_qipao' }, guardia: { rol: 'guardia', uni: 'zh_guardia' },
    volkov: { rol: 'mercenario', uni: 'vol_capote' }
  };
  var PALS = {
    arg: { coat: 0x3f524a, pants: 0x27384d, hatC: 0x3c4438, trim: 0xd6dfe8, tab: 0x4f86c6, leather: 0x5a3820 },
    zh: { coat: 0x5a3a26, pants: 0x5f7184, hatC: 0x4e5a3c, trim: 0xc8322a, tab: 0x7a1e2a, leather: 0x6a4424 }
  };
  function fallbackBody(fac, rol, o) {
    var p = Object.assign({}, PALS[fac] || PALS.arg), q = { coat: p.coat, pants: p.pants, hat: 'helm', hatC: p.hatC, trim: p.trim, tab: p.tab, leather: p.leather, pack: fac === 'arg' };
    if (rol === 'artillero') { q.coat = 0x1c2436; q.tab = 0xa8242a; q.hatC = 0x1c2436; }
    if (rol === 'marino') { q.coat = 0x2a3466; q.hatC = 0x2a3466; q.tab = 0x4f6fc8; }
    if (rol === 'caz') { q.coat = 0x4a5a30; q.hatC = 0x3e4a2a; q.tab = 0x8a2420; }
    if (rol === 'monje') { q.coat = 0x7a1e2a; q.pants = 0x2a2a2a; q.hat = 'cap'; q.hatC = 0x7a1e2a; q.pack = false; }
    if (rol === 'elite') { q.coat = 0x2a2a30; q.pants = 0x2a2a30; q.hatC = 0x2a2a30; q.trim = 0xd8b850; }
    if (rol === 'volkov') { q.coat = 0x4a4a3a; q.hat = 'kepi'; q.hatC = 0x3a3a2c; q.tab = 0xb02020; q.officer = true; q.scale = 1.12; q.pants = 0x2a2e26; }
    if (rol === 'oficial' || rol === 'quiroga') { q.hat = 'kepi'; q.officer = rol === 'oficial'; q.pack = false; if (rol === 'quiroga') { q.coat = 0x3f524a; q.hair = 0x2a1c12; q.scale = 0.98; q.face = 0; } }
    if (rol === 'capellan') { q.coat = 0x1a1a1e; q.pants = 0x1a1a1e; q.hat = 'cap'; q.hatC = 0x1a1a1e; q.pack = false; }
    if (rol === 'caballeria') { q.coat = 0x15161a; q.hatC = 0xa8242a; q.trim = 0xd6dfe8; q.hat = 'cap'; q.pack = false; }
    if (rol === 'zapador') { q.pack = true; q.packC = 0x6a5a3c; }
    var g = null; try { g = mkSoldier(q); } catch (e) { g = null; }
    if (!g) { g = new T3.Group(); var b = new T3.Mesh(new T3.BoxGeometry(0.6, 1.7, 0.4), new T3.MeshLambertMaterial({ color: q.coat })); b.position.y = 0.9; g.add(b); }
    return g;
  }
  var TRK = { arg: { infanteria: 'linea9', fusilero: 'linea9', asalto: 'alpino', caballeria: 'cab', explorador: 'exp', zapador: 'zap', artillero: 'art', antidraco: 'draco', capellan: 'santeros', mg: 'arg:ametrallador', oficial: 'alpino', quiroga: 'quiroga' },
    zh: { zapador: 'ej7', infanteria: 'ej7', fusilero: 'reg32', marino: 'mar', elite: 'qipao', caz: 'caz', asalto: 'caz', guardia: 'guardia', monje: 'monjes', oficial: 'of', mg: 'reg32', volkov: 'volkov' } };
  function trKey(fac, rol) { if (rol === 'capellan' && fac === 'arg') return 'isabel'; return (TRK[fac] && TRK[fac][rol]) || rol; }
  /* Modelos del juego (pedido del creador): Zheng-Hua con la tropa del fiordo (human + prg13 + paleta ZH28, src/v28.js),
     Argentum con el soldado de Veyrn (mkSoldier + veyrn32, src/v32_lib.js). La biblioteca nueva de uniformes (SM.TR /
     recursos/uniformes) queda guardada: SM.MODELOS = 'uniformes' la vuelve a usar; los personajes con nombre la siguen usando. */
  SM.MODELOS = SM.MODELOS || 'juego';
  var PERSONAJES = { quiroga: 1, rios: 1, isabel: 1, sarmiento: 1, lenz: 1, keller: 1, gao: 1, capellan: 1 };
  var VYK = { infanteria: 'rifle', fusilero: 'rifle', cabo: 'rifle', asalto: 'assault', mg: 'mg', oficial: 'officer', zapador: 'eng', explorador: 'scout', artillero: 'gren', antidraco: 'gren', caballeria: 'scout' };
  function gameBody(fac, rol, o) {
    var g = null;
    if (fac === 'zh' && typeof human === 'function' && typeof prg13 === 'function' && typeof ZH28 !== 'undefined') {
      var k = rol === 'mg' ? 'bar' : (rol === 'asalto' || rol === 'caz' || rol === 'elite' || rol === 'marino' || rol === 'guardia') ? 'stv' : 'mosin';
      g = human(0xd8c9a0, 0x8a7a55, 0xb03030); var e = { g: g };
      try { g.userData.mR.add(typeof wp8 === 'function' ? wp8(k) : mkRifle(0x3a2a1a)); } catch (er) { }
      prg13(e, rol === 'oficial' || rol === 'volkov' ? 'off' : rol === 'mg' ? 'lmg' : rol === 'zapador' ? 'grn' : '');
      var coat = ZH28.coat, pants = ZH28.pants;
      if (rol === 'marino') { coat = 0x2e3a48; pants = 0x3a4450; } else if (rol === 'elite') { coat = 0x2c3028; } else if (rol === 'monje') { coat = 0x6a2026; pants = 0x2a2a2a; } else if (rol === 'caz') { coat = 0x4a5430; }
      var M = {}; M[PRG.coat] = coat; M[PRG.pants] = pants; M[PRG.bad] = ZH28.bad; M[PRG.helm] = ZH28.helm;
      g.traverse(function (m) { if (!m.isMesh || !m.material || !m.material.color) return; var h = m.material.color.getHex(); if (M[h] !== undefined) { m.material = m.material.clone(); m.material.color.setHex(M[h]); } });
      try { box(0.22, 0.12, 0.2, 0xa82a1a, 0.33, 0.42, 0, g.userData.ch); } catch (er) { }
      if (rol === 'volkov') g.scale.setScalar(1.12);
    } else if (fac === 'arg' && typeof mkSoldier === 'function' && typeof veyrn32 === 'function') {
      var kind = VYK[rol] || 'rifle', off = kind === 'officer';
      g = mkSoldier({ officer: off, rank: o.rank || (off ? 4 : rol === 'cabo' ? 2 : 0) }); var t = { g: g };
      try { g.userData.mR.add(kind === 'mg' ? wp8('bar') : kind === 'assault' || off ? wp8('stv') : mkRifle(0x5a3a22)); } catch (er) { }
      veyrn32(t, kind, { rank: o.rank || (off ? 4 : rol === 'cabo' ? 2 : 0) });
    }
    return g;
  }
  function bodyFor(fac, rol, o) {
    var g = null, key = rol;
    if (SM.MODELOS === 'juego' && !PERSONAJES[rol]) { try { g = gameBody(fac, rol, o); } catch (e) { warn('gbody', 'modelo del juego falló (' + e.message + ')'); g = null; } if (g) return g; }
    if (SM.TR && typeof SM.TR.make === 'function') {
      try {
        var r = SM.TR.make(trKey(fac, rol), { fac: fac, nombre: o.name, escala: o.scale });
        g = r && (r.g || (r.isObject3D ? r : null)); if (g && g.parent) g.parent.remove(g);
      } catch (e) { warn('trmk', 'SM.TR.make falló (' + e.message + '): uso el respaldo con mkSoldier'); g = null; }
    } else warn('tr0', 'SM.TR no existe: soldados de respaldo con mkSoldier');
    if (!g) g = fallbackBody(fac, rol, o);
    try {
      var u = g.userData; if (u && u.mR && !u.mR.children.length && typeof mkGun === 'function') { var gun = mkGun(rol === 'mg' ? 'mg' : 'rifle'); gun.scale.setScalar(0.85); u.mR.add(gun); }
    } catch (e) { }
    return g;
  }
  var TRAC = [], TRI = 0;
  function tracerInit() {
    if (TRAC.length) return;
    for (var i = 0; i < 64; i++) {
      var gm = new T3.BufferGeometry(); gm.setAttribute('position', new T3.Float32BufferAttribute(new Float32Array(6), 3));
      var l = new T3.Line(gm, new T3.LineBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.9 })); l.frustumCulled = false; l.visible = false; scene.add(l); TRAC.push({ l: l, t: 0 });
    }
  }
  function tracer(ax, ay, az, bx, by, bz, fac) {
    var t = TRAC[TRI++ % TRAC.length]; var a = t.l.geometry.attributes.position.array; a[0] = ax; a[1] = ay; a[2] = az; a[3] = bx; a[4] = by; a[5] = bz; t.l.geometry.attributes.position.needsUpdate = true;
    t.l.material.color.setHex(fac === 'arg' ? 0xd8ecff : 0xffd488); t.l.visible = true; t.t = 0.09;
  }
  function tracerTick(dt) { for (var i = 0; i < TRAC.length; i++) { var t = TRAC[i]; if (t.t > 0) { t.t -= dt; if (t.t <= 0) t.l.visible = false; } } }

  function addUnit(fac, rol, x, z, o) {
    o = o || {}; var rp = RP[rol] || RP.infanteria, g = bodyFor(fac, rol, o);
    var y = o.y !== undefined ? o.y : groundY(x, z);
    g.position.set(x, y, z); g.rotation.y = o.yaw !== undefined ? o.yaw : (fac === 'zh' ? PI : 0); scene.add(g);
    var hpk = fac === 'zh' ? DK(0.85, 1, 1.15) : 1;
    var u = { g: g, fac: fac, rol: rol, hp: (o.hp || rp.hp) * hpk * (o.hpK || 1), sp: (o.sp || rp.sp) * (0.92 + rnd() * 0.16), rng: o.rng || rp.rng, dmg: o.dmg || rp.dmg, cd: 0.4 + rnd() * rp.cd, cdMax: rp.cd, melee: !!rp.melee, burst: !!rp.burst, boss: !!rp.boss,
      goal: o.goal || null, goals: o.goals || null, hold: o.hold || null, st: o.hold ? 'hold' : (o.follow ? 'follow' : 'adv'), tgt: null, tsel: rnd() * 0.5, dead: false, t: rnd() * 6, wave: o.wave || 0, name: o.name || '', ph: rnd() * 6, scl: g.scale.y || 1,
      follow: !!o.follow, fixY: o.y, pin: !!o.pin, vip: !!o.vip, mag: 5, rl: 0, stall: 0, lastX: x, lastZ: z, pause: 0, cav: !!o.cav, noFire: !!o.noFire, flag: o.flag || null, mv: 0, aim: 0, yawT: g.rotation.y, lowHp: false };
    u.max = u.hp; U.push(u); return u;
  }
  function liveUnits(fac) { var n = 0; for (var i = 0; i < U.length; i++) if (!U[i].dead && U[i].fac === fac) n++; return n; }
  function unitsNear(x, z, r, fac) { var a = []; for (var i = 0; i < U.length; i++) { var u = U[i]; if (u.dead || (fac && u.fac !== fac)) continue; var p = u.g.position; if (hyp(p.x - x, p.z - z) < r) a.push(u); } return a; }
  function aliveFlag(flag) { var n = 0; for (var i = 0; i < U.length; i++) if (!U[i].dead && U[i].flag === flag) n++; return n; }

  /* ---------- línea de tiro (obstáculos del motor) ---------- */
  function los(ax, az, bx, bz, ay, by) {
    var w = W(); if (w && w.los) { try { return !!w.los(ax, (ay || 0) + (ay > 5 ? 2.5 : 1.5), az, bx, (by || 0) + (by > 5 ? 2.5 : 1.4), bz); } catch (e) { } }
    var d = hyp(bx - ax, bz - az), n = Math.min(20, Math.ceil(d / 4));
    for (var i = 1; i < n; i++) { var x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; for (var k = 0; k < obstB.length; k++) { var b = obstB[k]; if (b.h > 2.4 && !b.step && Math.abs(x - b.x) < b.hw && Math.abs(z - b.z) < b.hd && !(b.y0 > 0)) return false; } }
    return true;
  }

  /* ---------- muerte ---------- */
  function killUnit(u, by, head) {
    if (u.dead) return; u.dead = true; u.dt = 0; u.hp = 0; u.rot0 = u.g.rotation.y; u.side = rnd() < 0.5 ? -1 : 1;
    if (u.fac === 'zh') { S.stats.bajas++; if (by === 'jugador') S.stats.bajasJug++; else if (by === 'salvaje') S.stats.porSalvajes = (S.stats.porSalvajes || 0) + 1; if (head) S.stats.cabezas++; }
    else { S.stats.aliadosMuertos++; }
    try { burst(u.g.position.x, u.g.position.y + 1.2, u.g.position.z, 0xaa2018, 5, 0.4, 3); } catch (e) { }
    SM.emit('muerto', { fac: u.fac, rol: u.rol, by: by, u: u });
    if (u.onDeath) { try { u.onDeath(u); } catch (e) { } }
    CORPSES.push(u); if (CORPSES.length > 18) { var o = CORPSES.shift(); scene.remove(o.g); var i = U.indexOf(o); if (i >= 0) U.splice(i, 1); }
    if (u.boss) { var bb = $s('bb'); if (bb) bb.style.display = 'none'; }
  }
  function hurtU(u, d, by, head) {
    if (u.dead) return;
    if (u.fac === 'arg' && u.fixY && by !== 'jugador' && SM.ZAR && SM.ZAR.on) d *= 0.45;   /* Zarmentis: el parapeto cubre al defensor del adarve */
    if (u.wl && by !== 'jugador' && by !== 'explosion') d *= u.wl.ph === 'duck' ? 0.25 : 0.6;   /* adarve de Sarmiento: el parapeto cubre al que está agachado */
    u.hp -= d; u.hitT = 0.12; u.lastBy = by;
    if (u.fac === 'zh') { u.alert = 1; if (u.st === 'hold' && by === 'jugador') u.pause = 0; }
    if (u.boss) bossBar(u);
    if (u.hp <= 0) killUnit(u, by, head);
  }
  /* daño de explosión / fuego sobre unidades (granadas, dragones, apoyo de artillería) */
  function aoe(x, z, r, dmg, fac, by) {
    for (var i = 0; i < U.length; i++) { var u = U[i]; if (u.dead || (fac && u.fac !== fac)) continue; var p = u.g.position, d = hyp(p.x - x, p.z - z); if (d < r) hurtU(u, dmg * (1 - d / r * 0.55), by || 'explosion'); }
  }
  function bossBar(u) { var bb = $s('bb'); if (!bb) return; bb.style.display = 'block'; var sp = bb.querySelector('span'); if (sp && u.bossName) sp.textContent = u.bossName; var i = bb.querySelector('i'); if (i) i.style.width = Math.max(0, 100 * u.hp / u.max) + '%'; }

  /* ---------- IA ---------- */
  var losBudget = 0, sndBudget = 0, atkTokens = 0;
  function pickTarget(u) {
    var best = null, bd = u.rng * 1.15, p = u.g.position, i;
    for (i = 0; i < U.length; i++) {
      var o = U[i]; if (o.dead || o.fac === u.fac || o.cav) continue; var q = o.g.position, d = hyp(q.x - p.x, q.z - p.z);
      if (d < bd && (d < 14 || losBudget-- > 0 && los(p.x, p.z, q.x, q.z, p.y, q.y))) { bd = d; best = o; }
    }
    if (u.fac === 'zh' && !u.melee) {
      var pl = pp(), dp = hyp(pl.x - p.x, pl.z - p.z);
      if (!S.mount && dp < u.rng * 1.1 && (dp < bd * 1.1 || !best) && S.atk < DK(3, 4, 5) + 1 && (losBudget-- > 0 && los(p.x, p.z, pl.x, pl.z, p.y, pl.y))) { best = 'p'; bd = dp; }
      else if (S.mount && dp < u.rng * 1.1 && S.mount === 'mg' && (dp < bd || !best) && los(p.x, p.z, pl.x, pl.z, p.y, pl.y)) { best = 'p'; bd = dp; }
    }
    if (u.fac === 'zh' && S.train && S.train.hp > 0) { var tp = S.train.g.position, dt_ = hyp(tp.x - p.x, tp.z - p.z); if (dt_ < u.rng && dt_ < bd) { best = 't'; bd = dt_; } }
    u.tgt = best; u.tdist = bd; return best;
  }
  function tgtPos(t, o) {
    if (t === 'p') { var p = pp(); o.x = p.x; o.y = p.y + (P.cr ? 0.8 : 1.25); o.z = p.z; return o; }
    if (t === 't') { var q = S.train.g.position; o.x = q.x; o.y = q.y + 2; o.z = q.z; return o; }
    var r = t.g.position; o.x = r.x; o.y = r.y + 1.15; o.z = r.z; return o;
  }
  var _tp = { x: 0, y: 0, z: 0 };
  function unitFire(u, dt) {
    var t = u.tgt; if (!t) return; if (t !== 'p' && t !== 't' && t.dead) { u.tgt = null; return; }
    var p = u.g.position; tgtPos(t, _tp); var dx = _tp.x - p.x, dz = _tp.z - p.z, d = hyp(dx, dz);
    u.yawT = Math.atan2(dx, dz);
    if (u.melee) {
      if (d < 2.6 && u.cd <= 0) { u.cd = u.cdMax; u.swing = 0.25; if (t === 'p') { hitP(u.dmg * 0.8); } else hurtU(t, u.dmg * 1.6, u.fac); try { snd(300, 0.06, 'square', 0.04); } catch (e) { } }
      return;
    }
    if (u.rl > 0) { u.rl -= dt; if (u.rl <= 0) u.mag = 5; return; }
    if (u.cd > 0) return;
    u.cd = u.cdMax * (0.8 + rnd() * 0.5); if (!u.burst && --u.mag <= 0) { u.rl = 2.2 + rnd(); u.mag = 5; }
    var acc = clamp(0.62 - d / 140, 0.07, 0.55) * (u.fac === 'zh' ? DK(0.8, 1, 1.18) : 0.95); if (u.boss) acc *= 1.15;
    if (t === 'p') { var mvk = Math.hypot(P.mvx || 0, P.mvz || 0); acc *= mvk > 6 ? 0.6 : 1; if (P.cr) acc *= 0.7; if (S.mount) acc *= 0.9; }
    if (t === 't') acc = 0.5;
    var hit = rnd() < acc, mx = p.x + Math.sin(u.yawT) * 0.7, my = p.y + 1.35, mz = p.z + Math.cos(u.yawT) * 0.7;
    var ex = _tp.x + (hit ? 0 : (rnd() - 0.5) * 4), ey = _tp.y + (hit ? 0 : (rnd() - 0.5) * 2), ez = _tp.z + (hit ? 0 : (rnd() - 0.5) * 4);
    tracer(mx, my, mz, ex, ey, ez, u.fac); u.flash = 0.06; u.aim = 0.6;
    if (sndBudget > 0) { sndBudget--; var dd = hyp(p.x - pp().x, p.z - pp().z); if (dd < 220) { var smp = false; try { if (typeof samp34 === 'function') smp = samp34(u.rol === 'mg' ? 'mg15' : u.rol === 'asalto' || u.rol === 'elite' ? 'pistola' : 'rifle', 0.7, 0.96 + rnd() * 0.08, p.x, p.z, { reach: 18, max: 220 }); } catch (e) { } if (!smp && dd < 150) { try { snd(150 + rnd() * 30, 0.08, 'sawtooth', 0.045 * (1 - dd / 160)); } catch (e) { } } } }   /* muestras reales del repo (samp34) */
    if (hit) { if (t === 'p') hitP(u.dmg * (u.boss ? 1 : 1)); else if (t === 't') { trainHit(u.dmg); } else hurtU(t, u.dmg * (u.fac === 'arg' ? 1.5 : 1.3), u.fac); }
    else if (t === 'p') { var dpl = hyp(ex - pp().x, ez - pp().z); if (dpl < 3) { try { snd(1900, 0.04, 'sine', 0.03); } catch (e) { } } }
  }
  function moveUnit(u, dt, gx, gz, speed) {
    var p = u.g.position, dx = gx - p.x, dz = gz - p.z, d = hyp(dx, dz); if (d < 0.05) return 0;
    var st = Math.min(d, speed * dt), nx = p.x + dx / d * st, nz = p.z + dz / d * st;
    /* separación de vecinos */
    for (var i = 0; i < U.length; i++) { var o = U[i]; if (o === u || o.dead) continue; var q = o.g.position, ex = nx - q.x, ez = nz - q.z, e2 = ex * ex + ez * ez; if (e2 < 0.7 && e2 > 1e-4) { var e = Math.sqrt(e2), k = (0.84 - e) * 0.5; nx += ex / e * k; nz += ez / e * k; } }
    p.x = nx; p.z = nz; try { resolve(p, 0.42, p.y); } catch (e) { }
    u.yawT = Math.atan2(dx, dz); return st / Math.max(dt, 1e-4);
  }
  function unitThink(u, dt, far) {
    if (u.frozen) return;
    var p = u.g.position, pl = pp();
    u.cd -= dt; u.t += dt; u.pause -= dt; if (u.swing > 0) u.swing -= dt; if (u.hitT > 0) u.hitT -= dt;
    u.tsel -= dt; if (u.tsel <= 0 && !u.noFire && (u.rng > 0)) { u.tsel = (far ? 1.4 : 0.45) + rnd() * 0.3; pickTarget(u); }
    if (u.tgt && u.tgt !== 'p' && u.tgt !== 't' && u.tgt.dead) u.tgt = null;
    var spd = 0, haveT = !!u.tgt;
    if (u.cav) return cavThink(u, dt);
    if (u.st === 'hold') {
      if (u.hold) { var hd = hyp(u.hold[0] - p.x, u.hold[1] - p.z); if (hd > 1.2 && !(haveT && u.tdist < u.rng * 0.7)) spd = moveUnit(u, dt, u.hold[0], u.hold[1], u.sp); }
    } else if (u.st === 'follow') {
      var fd = hyp(pl.x - p.x, pl.z - p.z); var fo = u.fdist || 4.5;
      if (fd > fo + 1.5) spd = moveUnit(u, dt, pl.x + Math.sin(u.ph) * 2, pl.z + Math.cos(u.ph) * 2, Math.min(u.sp * (fd > 14 ? 1.5 : 1), 7));
    } else if (u.st === 'pinned') { /* inmovilizado: no se mueve, no dispara */ spd = 0; }
    else if (u.melee) {
      if (u.tgt && u.tgt !== 't') { tgtPos(u.tgt, _tp); var dm = hyp(_tp.x - p.x, _tp.z - p.z); if (dm > 2.0) spd = moveUnit(u, dt, _tp.x, _tp.z, u.sp); } else if (u.goal) spd = moveUnit(u, dt, u.goal[0], u.goal[1], u.sp);
      else { var np = nearestFoeUnit(u, 140, true); if (np) spd = moveUnit(u, dt, np.x, np.z, u.sp); }
    } else {
      /* avance: se frena a disparar cuando tiene blanco a buen alcance; después sigue */
      var engaged = haveT && u.tdist < u.rng * 0.82;
      if (engaged && u.pause <= 0 && rnd() < dt * 0.35) u.pause = 1.2 + rnd() * 2.6;   /* a cubierto un rato */
      if (u.goals && u.goals.length && !u.goal) u.goal = u.goals.shift();
      if (u.goal) {
        var gd = hyp(u.goal[0] - p.x, u.goal[1] - p.z);
        if (gd < (u.goal[2] || 4)) { u.goal = u.goals && u.goals.length ? u.goals.shift() : null; if (!u.goal) { u.arrived = true; if (!u.hunt) { u.st = 'hold'; u.hold = [p.x, p.z]; } } }
        else {
          var stop = engaged && !u.assault && (u.pause > 0 || u.tdist < u.rng * 0.5);
          if (!stop) spd = moveUnit(u, dt, u.goal[0], u.goal[1], u.sp * (engaged && !u.assault ? 0.65 : 1));
        }
      } else if (u.fac === 'zh' || u.hunt) {
        var np2 = nearestFoeUnit(u, 260, true);
        if (np2 && !(engaged && (u.pause > 0 || u.tdist < u.rng * 0.5) && !u.assault)) spd = moveUnit(u, dt, np2.x, np2.z, u.sp * (engaged ? 0.7 : 1));
      }
    }
    u.mv += (clamp(spd / 3, 0, 1.6) - u.mv) * Math.min(1, dt * 8);
    /* atascado: pequeño desvío lateral */
    u.stall += dt; if (u.stall > 1.8) { var mvd = hyp(p.x - u.lastX, p.z - u.lastZ); if (mvd < 0.5 && (u.goal || u.st === 'adv') && !u.tgt && u.st !== 'hold' && u.st !== 'pinned') { var sa = rnd() * 6.28; p.x += Math.cos(sa) * 1.6; p.z += Math.sin(sa) * 1.6; } u.stall = 0; u.lastX = p.x; u.lastZ = p.z; }
    if (!u.noFire && u.st !== 'pinned') unitFire(u, dt);
    else if (u.tgt) { tgtPos(u.tgt, _tp); u.yawT = Math.atan2(_tp.x - p.x, _tp.z - p.z); }
    if (u.fixY === undefined) { var gy = groundY(p.x, p.z); p.y += (gy - p.y) * Math.min(1, dt * 10); }
  }
  function nearestFoeUnit(u, r, incPlayer) {
    var best = null, bd = r, p = u.g.position, i;
    for (i = 0; i < U.length; i++) { var o = U[i]; if (o.dead || o.fac === u.fac || o.cav) continue; var d = hyp(o.g.position.x - p.x, o.g.position.z - p.z); if (d < bd) { bd = d; best = o.g.position; } }
    if (incPlayer && u.fac === 'zh') { var pl = pp(), dp = hyp(pl.x - p.x, pl.z - p.z); if (dp < bd) { bd = dp; best = pl; } }
    return best;
  }
  function cavThink(u, dt) {
    var p = u.g.position; if (u.goal) { var d = hyp(u.goal[0] - p.x, u.goal[1] - p.z); if (d > 3) u.mv = moveUnit(u, dt, u.goal[0], u.goal[1], u.sp) / 3; else { u.goal = u.goals && u.goals.length ? u.goals.shift() : null; if (!u.goal) { u.mv = 0; } } }
    for (var i = 0; i < U.length; i++) { var o = U[i]; if (o.dead || o.fac === u.fac) continue; var q = o.g.position; if (hyp(q.x - p.x, q.z - p.z) < 3.2) { hurtU(o, 220, 'catafracto'); S.stats.catafractos = (S.stats.catafractos || 0) + 1; } }
    p.y = groundY(p.x, p.z);
  }
  /* animación del cuerpo */
  function animUnit(u, dt, now) {
    if (u.poseFn) { try { u.poseFn(u, dt); } catch (e) { u.poseFn = null; } return; }   /* dotación del flak, zapadores trabajando */
    var g = u.g, ud = g.userData, p = g.position;
    var dy = ((u.yawT - g.rotation.y + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; g.rotation.y += dy * Math.min(1, dt * 9);
    if (!ud || !ud.l1) return; u.ph += dt * (3 + u.mv * 5.5); var sw = Math.sin(u.ph) * 0.75 * clamp(u.mv, 0, 1.3);
    ud.l1.rotation.x = sw; ud.l2.rotation.x = -sw; if (ud.k1) { ud.k1.rotation.x = Math.max(0, -sw) * 1.1; ud.k2.rotation.x = Math.max(0, sw) * 1.1; }
    var aim = (u.tgt && !u.melee && !u.noFire) || u.aim > 0; if (u.aim > 0) u.aim -= dt;
    if (u.melee) { var sg = u.swing > 0 ? -2.4 : -0.3 + Math.sin(u.ph) * 0.6 * u.mv; ud.aR.rotation.x += (sg - ud.aR.rotation.x) * Math.min(1, dt * 18); ud.aL.rotation.x += (-0.2 - ud.aL.rotation.x) * Math.min(1, dt * 8); }
    else if (aim) { ud.aR.rotation.x += (-1.4 - ud.aR.rotation.x) * Math.min(1, dt * 10); ud.aL.rotation.x += (-1.25 - ud.aL.rotation.x) * Math.min(1, dt * 10); if (ud.eR) ud.eR.rotation.x = -0.1; if (ud.eL) ud.eL.rotation.x = -0.25; }
    else { ud.aR.rotation.x += (-sw * 0.5 - ud.aR.rotation.x) * Math.min(1, dt * 8); ud.aL.rotation.x += (sw * 0.5 - ud.aL.rotation.x) * Math.min(1, dt * 8); if (ud.eR) ud.eR.rotation.x = -0.2; if (ud.eL) ud.eL.rotation.x = -0.2; }
  }
  function deadAnim(u, dt) {
    u.dt += dt; var k = Math.min(1, u.dt / 0.55), g = u.g; g.rotation.x = -1.5 * k * (u.side > 0 ? 1 : 1); g.rotation.z = 0.25 * k * u.side; g.position.y += (((u.fixY !== undefined && u.fixY !== null ? u.fixY : groundY(g.position.x, g.position.z)) + 0.18) - g.position.y) * Math.min(1, dt * 6);
  }
  M.unitStep = function (dt) {
    losBudget = 10; sndBudget = 6; var pl = pp(), now = performance.now(), i;
    for (i = 0; i < U.length; i++) {
      var u = U[i]; if (u.dead) { if (u.dt < 0.6) deadAnim(u, dt); continue; }
      var d2 = (u.g.position.x - pl.x) * (u.g.position.x - pl.x) + (u.g.position.z - pl.z) * (u.g.position.z - pl.z), far = d2 > 160 * 160;
      if (far) { u.far = (u.far || 0) + dt; if (u.far < 0.25 && !u.cav) continue; var d0 = u.far; u.far = 0; unitThink(u, d0, true); continue; }
      unitThink(u, dt, false); animUnit(u, dt, now);
    }
  };

  /* ====================================================================================================
     OBJETOS INTERACTIVOS [E] y documentos
     ==================================================================================================== */
  function addInt(o) { o.r = o.r || 3; o.t = 0; S.ints.push(o); if (o.mark !== false) markerFor(o); return o; }
  function markerFor(o) {
    var col = o.doc ? 0xffd25a : (o.col || 0x9ad8ff);
    var g = new T3.Group(); var m = new T3.Mesh(o.doc ? new T3.BoxGeometry(0.5, 0.04, 0.38) : new T3.OctahedronGeometry(0.28, 0), new T3.MeshBasicMaterial({ color: col })); g.add(m);
    var h = new T3.Mesh(new T3.CylinderGeometry(0.22, 0.22, 7, 6, 1, true), new T3.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, depthWrite: false, side: T3.DoubleSide })); h.position.y = 3.5; g.add(h);
    var y = o.y !== undefined ? o.y : groundY(o.x, o.z); g.position.set(o.x, y + 1.0, o.z); scene.add(g); o.mk = g; o.mkBase = y + 1.0;
  }
  function intTick(dt) {
    var pr = $s('pr'), p = pp(), best = null, bd = 1e9; S.ctx = null;
    for (var i = S.ints.length - 1; i >= 0; i--) {
      var o = S.ints[i]; if (o.gone) { if (o.mk) scene.remove(o.mk); S.ints.splice(i, 1); continue; }
      if (o.mk) { o.mk.rotation.y += dt * 2; o.mk.children[0].position.y = Math.sin(M.t * 3 + i) * 0.12; }
      if (o.ok && !o.ok()) { if (o.mk) o.mk.visible = false; continue; } else if (o.mk) o.mk.visible = true;
      var d = hyp(p.x - o.x, p.z - o.z); var dy = o.y !== undefined ? Math.abs(p.y - o.y) : 0;
      if (d < o.r && dy < 4 && d < bd) { bd = d; best = o; }
    }
    if (S.hold && (S.hold.o.gone || S.hold.o !== best)) { S.hold = null; S.eLatch = false; }
    var mnt = S.mount || (SM.CN && SM.CN.mounted);
    if (best && !mnt) {
      S.ctx = best;
      if (best.hold) {
        var down = (typeof keys !== 'undefined' && keys.KeyE) || S.eDown || S.eLatch;
        if (!S.hold) S.hold = { o: best, t: 0 };
        if (down) { S.hold.t += dt; if (pr) pr.textContent = best.label + '… ' + Math.round(100 * Math.min(1, S.hold.t / best.hold)) + '%'; if (S.hold.t >= best.hold) { S.hold = null; S.eLatch = false; if (pr) pr.textContent = ''; runInt(best); } }
        else { S.hold.t = Math.max(0, S.hold.t - dt * 2); if (pr) pr.textContent = '[E] ' + best.label + ' (mantené)'; }
      } else if (pr) pr.textContent = '[E] ' + best.label;
    } else if (pr && /^\[E\]|…\s*\d+%$/.test(pr.textContent) && !mnt) pr.textContent = '';
    useBtn(best && !mnt ? best.label : (mnt ? 'BAJAR' : null));
  }
  function runInt(o) { try { if (o.fn) o.fn(o); } catch (e) { console.warn('[SM.M] int', e); } if (o.once !== false) o.gone = true; }
  function docPick(k, x, z) { return addInt({ x: x, z: z, r: 2.8, label: 'Recoger: ' + SM.DOCS[k].t, doc: true, fn: function () { addDoc(k); }, ok: function () { return M.docs.indexOf(k) < 0; } }); }
  function useBtn(lbl) {
    var b = $s('smUse'); if (!b) { b = document.createElement('button'); b.id = 'smUse'; b.style.cssText = 'position:fixed;right:max(14px,env(safe-area-inset-right));top:24%;z-index:22;background:#27384ddd;color:#f2f6f8;border:2px solid #9ad8ff;border-radius:10px;padding:12px 14px;font:700 14px Georgia,serif;display:none;max-width:44vw;text-align:center;touch-action:manipulation'; b.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true }); var f = function (e) { e.preventDefault(); e.stopPropagation(); onE(); }; b.addEventListener('click', f); b.addEventListener('touchend', f, { passive: false }); document.body.appendChild(b); }
    var touch = false; try { touch = (typeof tmOn !== 'undefined') || ('ontouchstart' in window); } catch (e) { }
    if (lbl && touch) { b.style.display = 'block'; if (b._l !== lbl) { b._l = lbl; b.textContent = lbl; } } else b.style.display = 'none';
  }

  /* ====================================================================================================
     OLEADAS · aviso por radio → cuenta atrás → aparición escalonada → respiro
     ==================================================================================================== */
  function spot(at, spread) {
    if (Array.isArray(at)) return [at[0] + (rnd() - 0.5) * (spread || 10), at[1] + (rnd() - 0.5) * (spread || 10)];
    var mz = SM.MAPA.muralla.z;
    if (at === 'estepa') return [(rnd() - 0.5) * 420, -595 - rnd() * 45];
    if (at === 'estepaO') return [-230 + (rnd() - 0.5) * 90, -590 - rnd() * 30];
    if (at === 'estepaE') return [200 + (rnd() - 0.5) * 90, -590 - rnd() * 30];
    if (at === 'costa') return [452 + rnd() * 8, -50 + rnd() * 150];
    if (at === 'norte') return [(rnd() - 0.5) * 120, -430 - rnd() * 40];
    return [0, mz - 300];
  }
  function waveSys(def) { S.W = { def: def, i: -1, st: 'respiro', t: def.pre || 8, q: [], n: 0, total: def.waves.length, done: false, alive: 0 }; }
  function waveAlive(w) { var n = 0; for (var i = 0; i < U.length; i++) { var u = U[i]; if (!u.dead && u.fac === 'zh' && u.wave === w) n++; } return n; }
  function beginWave() {
    var w = S.W, d = w.def; w.i++; if (w.i >= w.total) { w.done = true; w.st = 'fin'; return; }
    var wv = d.waves[w.i]; w.st = 'aviso'; w.t = wv.pre === undefined ? 6 : wv.pre; w.wv = wv; w.start = false; w.t0 = M.t;
    S.stats.oleadas = Math.max(S.stats.oleadas || 0, w.i + 1); SM.emit('oleada', { n: w.i + 1, fase: S.fase.id });
    banner('OLEADA ' + (w.i + 1) + ' / ' + w.total, wv.titulo || '', 3400);
    if (wv.radio) radio(wv.radio, 5);
    if (wv.on) { try { wv.on(w.i); } catch (e) { console.warn(e); } }
    S.sec_.waveId = w.i + 1;
  }
  function queueSpawns(wv, wid) {
    var w = S.W, i, k;
    (wv.spawns || []).forEach(function (sp) {
      var nn = sp.n === undefined ? (sp.veh ? 1 : 0) : sp.n;
      for (i = 0; i < nn; i++) { w.q.push({ sp: sp, delay: (sp.delay || 0) + i * (sp.gap !== undefined ? sp.gap : 0.55) + rnd() * 0.4, wid: wid }); }
    });
    (wv.boats || []).forEach(function (b) { w.q.push({ boat: b, delay: b.delay || 0, wid: wid }); });
    w.q.sort(function (a, b) { return a.delay - b.delay; }); w.qt = 0;
  }
  function spawnFromQ(it, wid) {
    if (it.boat) { if (!(SM.ZAR && SM.ZAR.on && SM.ZAR.boat(it.boat, wid))) mkBoat(it.boat, wid); return true; }
    if (it.sp.veh) { if (SM.ZAR && SM.ZAR.on) SM.ZAR.vehicle(it.sp.veh, it.sp.at[0] + (rnd() - 0.5) * 20, it.sp.at[1], it.sp.ry || PI, wid, it.sp.path ? it.sp.path.map(function (q) { return q.slice(); }) : null); return true; }
    var sp = it.sp, ps = spot(sp.at, sp.spread), z = ps[1];
    var goal = sp.goal ? [sp.goal[0] + (rnd() - 0.5) * (sp.gs || 14), sp.goal[1] + (rnd() - 0.5) * (sp.gs || 14), sp.goal[2] || 5] : null;
    if (!goal && sp.goalFn) goal = sp.goalFn(ps);
    var u = addUnit('zh', sp.rol, ps[0], ps[1], { wave: wid, goal: goal, goals: sp.goals ? sp.goals.map(function (g) { return g.slice(); }) : null, hunt: !!sp.hunt, flag: sp.flag, hpK: sp.hpK });
    u.assault = !!sp.assault; u.hunt = !!sp.hunt; if (sp.goalHold) u.holdAfter = true; if (sp.rol === 'zapador' && SM.ZAR) SM.ZAR.sapper(u); return true;
  }
  function waveTick(dt) {
    var w = S.W; if (!w || w.done) return; var cap = w.def.cap || DK(16, 20, 24);
    if (w.st === 'respiro') {
      w.t -= dt; S.hudW = 'RESPIRO · ' + Math.max(0, Math.ceil(w.t)) + ' s · próxima oleada ' + (w.i + 2) + '/' + w.total;
      if (w.t <= 0) beginWave();
    } else if (w.st === 'aviso') {
      w.t -= dt; S.hudW = 'OLEADA ' + (w.i + 1) + '/' + w.total + ' en ' + Math.max(0, Math.ceil(w.t)) + ' s';
      if (w.t <= 0) { w.st = 'activa'; queueSpawns(w.wv, w.i + 1); w.t0 = M.t; }
    } else if (w.st === 'activa') {
      w.qt += dt;
      while (w.q.length && w.q[0].delay <= w.qt && (liveUnits('zh') < cap || w.q[0].boat || (w.q[0].sp && w.q[0].sp.veh))) { var it = w.q.shift(); try { spawnFromQ(it, w.i + 1); } catch (e) { console.warn('[SM.M] spawn', e); } }
      var al = waveAlive(w.i + 1) + S.boats.filter(function (b) { return !b.done && b.wid === w.i + 1; }).length + (SM.ZAR ? SM.ZAR.alive(w.i + 1) : 0); w.alive = al;
      S.hudW = 'OLEADA ' + (w.i + 1) + '/' + w.total + ' · enemigos: ' + (al + w.q.length);
      /* los rezagados cargan si la ola se alarga */
      /* cadencia fija (costa Zarmentis): la siguiente oleada llega a los def.every s aunque queden enemigos */
      if (w.def.every && M.t - w.t0 >= w.def.every && w.i + 1 < w.total && !w.q.length) { if (w.wv.fin) { try { w.wv.fin(w.i); } catch (e) { } } beginWave(); return; }
      if (M.t - w.t0 > (w.def.rushT || 70) && !w.rush) { w.rush = true; for (var i = 0; i < U.length; i++) { var u = U[i]; if (!u.dead && u.fac === 'zh' && !u.melee && u.wave === w.i + 1 && !u.noRush) { u.assault = true; u.hunt = true; u.goal = null; u.goals = null; u.st = 'adv'; u.hold = null; } } }
      /* salida de seguridad: rezagados trabados lejos del jugador (costa, otro sector) no bloquean la fase */
      if (!w.q.length && M.t - w.t0 > (w.def.valveT || 110) && al > 0) {
        var P0 = pp(), cut = M.t - w.t0 > 170 ? 60 : 130, nk = 0;
        for (var j = 0; j < U.length; j++) { var v = U[j]; if (!v.dead && v.fac === 'zh' && v.wave === w.i + 1 && hyp(v.g.position.x - P0.x, v.g.position.z - P0.z) > cut) { killUnit(v, 'aliado'); nk++; } }
        S.boats.forEach(function (b) { if (!b.done && b.wid === w.i + 1) { b.done = true; b.landed = true; b.rm = 1; } });
        if (nk && !w.limpio) { w.limpio = true; feed_('La guarnición del sector barre a los rezagados de la oleada ' + (w.i + 1)); }
        al = waveAlive(w.i + 1); w.alive = al;
      }
      if (!w.q.length && al <= (w.wv.tol === undefined ? 1 : w.wv.tol)) {
        if (w.wv.fin) { try { w.wv.fin(w.i); } catch (e) { console.warn(e); } }
        if (w.i + 1 >= w.total) { w.done = true; w.st = 'fin'; S.hudW = ''; if (S.W.def.onDone) S.W.def.onDone(); }
        else { w.st = 'respiro'; w.t = (w.wv.respiro || 16); respiroBonus(); radio('Oleada contenida. Cuenten municiones y reagrúpense.', 3.5); }
      }
    }
  }
  function respiroBonus() {
    try { P.hp = Math.min(100, P.hp + 35); var r = P.weapons.rifle, v = P.weapons.revolver; r.reserve = Math.max(r.reserve, 35); v.reserve = Math.max(v.reserve, 18); P.grenades = Math.min(5, Math.max(P.grenades, 2) + 1); } catch (e) { }
    feed_('Respiro: munición y botiquín repuestos');
  }
  /* refuerzos limitados: se suman al flanco trasero cuando las filas se vacían */
  function refuerzos(dt, minN, spotFn, goal) {
    S.refT = (S.refT || 0) - dt; if (S.refT > 0 || S.refuerzos <= 0) return;
    var n = 0; for (var i = 0; i < U.length; i++) if (!U[i].dead && U[i].fac === 'arg' && !U[i].vip && !U[i].noRef) n++;
    if (n >= minN) return; S.refT = 12; var k = Math.min(S.refuerzos, 4); S.refuerzos -= k; var p = spotFn();
    for (i = 0; i < k; i++) { var q = addUnit('arg', i === 0 ? 'oficial' : 'infanteria', p[0] + (rnd() - 0.5) * 8, p[1] + (rnd() - 0.5) * 8, { goal: goal ? [goal[0] + (rnd() - 0.5) * 20, goal[1] + (rnd() - 0.5) * 8, 5] : null, hunt: true, yaw: 0 }); q.hunt = true; if (goal) q.hold = null; }
    radio('Refuerzos del 9.º de Línea en camino · quedan ' + S.refuerzos, 3.5); S.stats.refuerzosUsados = (S.stats.refuerzosUsados || 0) + k;
  }

  /* ---------- botes de desembarco ---------- */
  function mkBoat(b, wid) {
    var g = new T3.Group(), mh = new T3.MeshLambertMaterial({ color: 0x4a3a28 });
    var hull = new T3.Mesh(new T3.BoxGeometry(3.6, 1.2, 9), mh); hull.position.y = 0.5; g.add(hull); var bow = new T3.Mesh(new T3.BoxGeometry(2.4, 1, 3), mh); bow.position.set(0, 0.5, 5.6); bow.rotation.x = 0.2; g.add(bow);
    var rp = new T3.Mesh(new T3.BoxGeometry(3.4, 1.6, 0.2), new T3.MeshLambertMaterial({ color: 0x3a3a3a })); rp.position.set(0, 1.4, 6.3); g.add(rp);
    var x0 = b.from[0], z0 = b.from[1]; g.position.set(x0, 0.2, z0); g.rotation.y = Math.atan2(b.to[0] - x0, b.to[1] - z0); scene.add(g);
    S.boats.push({ g: g, to: b.to, cargo: b.cargo, wid: wid, done: false, landed: false, t: 0, goal: b.goal });
  }
  function boatTick(dt) {
    for (var i = S.boats.length - 1; i >= 0; i--) {
      var b = S.boats[i]; b.t += dt; var p = b.g.position;
      if (!b.landed) {
        var dx = b.to[0] - p.x, dz = b.to[1] - p.z, d = hyp(dx, dz);
        if (d > 2) { p.x += dx / d * 9 * dt; p.z += dz / d * 9 * dt; p.y = 0.2 + Math.sin(b.t * 2) * 0.12; b.g.rotation.z = Math.sin(b.t * 1.7) * 0.05; }
        else {
          b.landed = true; b.done = true; try { snd(90, 0.3, 'square', 0.08); } catch (e) { }
          b.cargo.forEach(function (c) { for (var k = 0; k < c.n; k++) { var u = addUnit('zh', c.rol, p.x - 2 + rnd() * 4 - Math.sin(b.g.rotation.y) * 4, p.z + rnd() * 4 - 2, { wave: b.wid, goal: c.goal ? [c.goal[0] + (rnd() - 0.5) * 16, c.goal[1] + (rnd() - 0.5) * 16, 5] : null }); u.assault = !!c.assault; } });
          b.rm = 40;
        }
      } else { b.rm -= dt; if (b.rm <= 0) { scene.remove(b.g); S.boats.splice(i, 1); } }
    }
  }

  /* ====================================================================================================
     DRAGONES: callbacks hacia SM.DR + oleadas de dragones
     ==================================================================================================== */
  function wireDragons() {
    var DR = SM.DR; if (!DR) { warn('dr0', 'SM.DR no existe: sin dragones'); return false; }
    DR.groundY = groundY;
    DR.getTargets = function () {
      var a = [], p = pp(); a.push({ x: p.x, y: p.y, z: p.z, fac: 'jugador', ref: 'jugador', peso: S.mount === 'martin' || S.mount === 'mg' ? 18 : 0 });
      for (var i = 0; i < U.length; i++) { var u = U[i]; if (u.dead || u.cav) continue; var q = u.g.position; a.push({ x: q.x, y: q.y, z: q.z, fac: u.fac, ref: u, peso: u.vip ? 25 : 0 }); }
      return a;
    };
    DR.onDamage = function (x, z, r, dmg, from, fuego) {
      for (var i = 0; i < U.length; i++) {
        var u = U[i]; if (u.dead) continue; if (from === 'zh' && u.fac === 'zh') continue;
        var q = u.g.position, d = hyp(q.x - x, q.z - z); if (d < r) { hurtU(u, dmg * (fuego ? 1 : 1 - d / r * 0.5), from === 'salvaje' ? 'salvaje' : 'dragon'); }
      }
      if (from === 'salvaje' && !S.salvajeVisto) { for (i = 0; i < U.length; i++) if (U[i].dead && U[i].fac === 'zh' && U[i].lastBy === 'salvaje') { S.salvajeVisto = true; sub('¡El dragón salvaje también quema a los de Zheng-Hua!', 4.5); feed_('Los dragones salvajes atacan a ambos bandos'); break; } }
    };
    DR.onAviso = function (d, txt, rumbo) { alerta(txt, 3600); if (d.tipo === 'gran' && !S.granAviso) { S.granAviso = true; } };
    DR.hookEngine(function () { return level === 23 && M.running; });
    if (DR._smWired) return true; DR._smWired = true;
    var _dh = DR.hit; DR.hit = function (d, dmg, src) { if (src === 'jugador' && level === 23) S.stats.aciertos++; return _dh.apply(this, arguments); };
    SM.on('dragon:abatido', function (e) { if (level !== 23 || !M.running) return; S.stats.dragones++; S.dragKills = (S.dragKills || 0) + 1; sub('¡Dragón abatido! ' + (e.tipo === 'gran' ? 'EL GRAN DRAGÓN CAE' : e.tipo === 'salvaje' ? '(salvaje)' : '(Dragón Celestial)'), 3.5); feed_('Dragones abatidos: ' + S.stats.dragones); });
    SM.on('dragon:jinete', function () { if (level === 23) feed_('Jinete abatido: el pacto se rompe'); });
    SM.on('dragon:ala', function (e) { if (level === 23) feed_('Ala ' + e.lado + ' del dragón destrozada'); });
    return true;
  }
  var DRAG_SPOTS = { este: [620, 70, -200], norte: [-60, 80, -520], noreste: [380, 80, -480], oeste: [-540, 90, 80] };
  function spawnDragon(tipo, o) {
    var DR = SM.DR; if (!DR) return null; o = o || {}; var s = o.from || DRAG_SPOTS.este, c = o.centro || [pp().x, pp().z];
    var d = DR.spawn(tipo, s[0] + (rnd() - 0.5) * 60, s[1] + groundY(s[0], s[2]), s[2] + (rnd() - 0.5) * 60, { centro: c, radio: o.radio || 120, alt: o.alt || 50, pasadas: o.pasadas, cd: o.cd !== undefined ? o.cd : 3 + rnd() * 3, escolta: o.escolta, aterrizar: o.aterrizar, hpK: o.hpK, rider: o.rider, vel: o.vel });
    return d;
  }
  function dragonesVivos() { return SM.DR ? SM.DR.list.filter(function (d) { return !d.muerto && !d.retirado; }).length : 0; }
  function dragonWaves(list, done) { S.DW = { list: list, i: -1, st: 'respiro', t: list[0].pre || 4, done: false, onDone: done, spawned: [] }; }
  function dragonWaveTick(dt) {
    var w = S.DW; if (!w || w.done) return;
    if (w.st === 'respiro') {
      w.t -= dt; S.hudD = 'DRAGONES · próxima pasada en ' + Math.max(0, Math.ceil(w.t)) + ' s';
      if (w.t <= 0) {
        w.i++; if (w.i >= w.list.length) { w.done = true; if (w.onDone) w.onDone(); return; }
        var d = w.list[w.i]; if (d.radio) radio(d.radio, 5); banner(d.titulo || ('PASADA DE DRAGONES ' + (w.i + 1) + '/' + w.list.length), '', 3000);
        w.spawned = []; d.d.forEach(function (x) { var q = spawnDragon(x.tipo, x); if (q) w.spawned.push(q); });
        if (d.on) d.on(w.spawned); w.st = 'activa'; w.t0 = M.t;
      }
    } else if (w.st === 'activa') {
      var vivos = w.spawned.filter(function (q) { return !q.muerto && !q.retirado; }).length; S.hudD = 'DRAGONES · vivos: ' + vivos + ' · abatidos: ' + (S.dragKills || 0);
      if (!vivos) { w.st = 'respiro'; w.t = (w.list[w.i].respiro || 9); if (w.i + 1 < w.list.length) radio('Cielo despejado un instante. Cargue, artillero.', 3); }
    }
  }

  /* ====================================================================================================
     ESTACIONES DEL JUGADOR: ametralladora de la torre San Miguel · ascensor del cañón · tren
     ==================================================================================================== */
  /* La ametralladora de la azotea de San Miguel es la MG 08 Maxim del motor (mkMG08 + mg08_v50), creada en sm_asedio.
     El jugador la monta con USAR (toggleMG/nearMG del motor); acá sólo se sigue el estado para la misión. */
  var mgGun = null;
  function dismountMG() { try { if (P.mg) { P.mg = false; curMG = null; } } catch (e) { } if (S.mount === 'mg') S.mount = null; var h = $s('smHeat'); if (h) h.style.display = 'none'; }
  function mgState() {
    var on = false; try { on = !!(P.mg && curMG); } catch (e) { }
    if (on && !S.mount) S.mount = 'mg'; else if (!on && S.mount === 'mg') S.mount = null;
    if (on && S.fase && S.fase.id === 'muralla' && !S.mgOk && SM.AS && SM.AS.usingTower()) {
      S.mgOk = true; feed_('✔ MG 08 de San Miguel en posición'); objetivo(S.objMuralla || 'Resistí las cuatro oleadas desde la torre San Miguel', null);
      if (S.W && S.W.st === 'respiro' && S.W.i < 0 && S.W.t > 10) S.W.t = 10;
    }
  }
  /* ascensor del cañón: la plataforma sube con el jugador encima (no hay teletransporte) */
  function realLift() { return !!(SM.W && SM.W.ascensor && SM.W.ascender); }
  function liftPos() { if (realLift() && SM.W.ascensor.col) return [SM.W.ascensor.col.x, SM.W.ascensor.col.z]; return PT('ascensor_canon'); }
  function startLift(dir) {
    if (S.lift) return; var a = PT('ascensor_canon'), c = PT('canon_martin'), g0 = groundY(a[0], a[1]), top = (W() && groundY(c[0], c[1]) > 20) ? groundY(c[0], c[1]) : (c[2] || 62);
    var plat = new T3.Mesh(new T3.BoxGeometry(5, 0.4, 5), new T3.MeshLambertMaterial({ color: 0x4a4e52 })); scene.add(plat);
    S.lift = { dir: dir, t: 0, dur: 7.5, a: a, c: c, y0: dir > 0 ? g0 : top, y1: dir > 0 ? top : g0, plat: plat, sx: pp().x, sz: pp().z };
    sub(dir > 0 ? 'El ascensor sube hacia la cúpula…' : 'El ascensor baja…', 3); try { snd(70, 6, 'sawtooth', 0.04); } catch (e) { }
  }
  function liftTick(dt) {
    var L = S.lift; if (!L) return; L.t += dt; var k = clamp(L.t / L.dur, 0, 1), e = k * k * (3 - 2 * k), y = L.y0 + (L.y1 - L.y0) * e;
    var x, z; if (L.dir > 0) { var f = clamp((k - 0.82) / 0.18, 0, 1); x = L.a[0] + (L.c[0] - L.a[0]) * f; z = L.a[1] + (L.c[1] - L.a[1]) * f; } else { var f2 = clamp(k / 0.18, 0, 1); x = L.c[0] + (L.a[0] - L.c[0]) * f2; z = L.c[1] + (L.a[1] - L.c[1]) * f2; }
    P.g.position.set(x, y, z); P.vy = 0; P.mvx = P.mvz = 0; L.plat.position.set(x, y - 0.25, z);
    try { shake = Math.max(shake, 0.08); } catch (e2) { }
    if (L.t >= L.dur) { scene.remove(L.plat); S.lift = null; S.liftDone = L.dir; SM.emit('lift', { dir: L.dir }); }
  }
  /* tren de heridos */
  function mkTrain(x, z) {
    var g = new T3.Group();
    function bx(w, h, d, c, px, py, pz) { var q = new T3.Mesh(new T3.BoxGeometry(w, h, d), new T3.MeshLambertMaterial({ color: c })); q.position.set(px, py, pz); g.add(q); return q; }
    bx(3.2, 3.2, 8, 0x26282c, 0, 2.6, 0); bx(2.4, 2.4, 3, 0x1c1d20, 0, 4.4, 1.8); var ch = new T3.Mesh(new T3.CylinderGeometry(0.4, 0.5, 2.2, 8), new T3.MeshLambertMaterial({ color: 0x151618 })); ch.position.set(0, 5.2, -2.8); g.add(ch);
    for (var i = 0; i < 3; i++) { bx(3.0, 3.4, 9.4, 0xcdc6ae, 0, 2.8, -9.2 - i * 10); bx(3.1, 0.5, 9.5, 0x4a3a28, 0, 1.0, -9.2 - i * 10); bx(0.06, 1.2, 0.6, 0xb02020, 1.55, 3.0, -9.2 - i * 10); bx(0.06, 0.6, 1.2, 0xb02020, 1.55, 3.0, -9.2 - i * 10); }
    g.position.set(x, 0, z); scene.add(g); return { g: g, hp: 700, max: 700, v: 0, st: 'espera', puff: 0 };
  }
  function trainHit(d) { var t = S.train; if (!t || t.hp <= 0) return; t.hp -= d * 1.7; if (t.hp <= 0) failPhase('El tren de heridos fue destruido.'); }
  function trainTick(dt) {
    var t = S.train; if (!t) return; t.puff -= dt; if (t.puff <= 0) { t.puff = 0.25; try { var p = t.g.position; burst(p.x, 8, p.z - 2.8, 0xe8e8e8, 1, 1.2, 1.5); } catch (e) { } }
    if (t.st === 'sale') { t.v = Math.min(9, t.v + dt * 1.6); t.g.position.z += t.v * dt; if (t.g.position.z > PT('estacion_sur')[1] + 10) { t.st = 'fuera'; t.g.visible = false; } }
  }

  /* ====================================================================================================
     FASES
     ==================================================================================================== */
  var PH = {};
  var IDX = {}; SM.FASES.forEach(function (f, i) { IDX[f.id] = i; });
  function yawTo(x, z) { var p = pp(); return Math.atan2(-(x - p.x), -(z - p.z)); }
  function place(x, z, look) { P.g.position.set(x, groundY(x, z), z); P.vy = 0; P.mvx = P.mvz = 0; P.g.scale.y = 1; try { yaw = look ? Math.atan2(-(look[0] - x), -(look[1] - z)) : yaw; pitch = 0.05; } catch (e) { } }
  function failPhase(msg) { if (S.dying || S.finished) return; sub(msg || 'Fase perdida.', 4); P.hp = Math.min(P.hp, 0); }
  /* pasos lineales */
  function runSteps(list) { S.steps = list; S.si = -1; nextStep(); }
  function nextStep() { S.si++; var st = S.steps[S.si]; if (!st) { S.st = null; return phaseDone(); } S.st = st; S.sx = { t: 0 }; if (st.enter) { try { st.enter(S.sx); } catch (e) { console.warn('[SM.M] paso ' + st.id, e); } } }
  function stepTick(dt) { var st = S.st; if (!st) return; S.sx.t += dt; var r = false; try { r = st.tick && st.tick(dt, S.sx); } catch (e) { if (!S._e1) { S._e1 = 1; console.warn('[SM.M] paso ' + st.id, e); } } if (r) nextStep(); }
  function phaseDone() {
    if (S.phDone) return; S.phDone = true; SM.emit('faseFin', { id: S.fase.id });
    var nx = S.fi + 1; if (nx >= SM.FASES.length) { return finalMision(); }
    later(1800, function () { enterPhase(nx, { cont: true }); });
  }
  function cleanup() {
    try { if (SM.ZAR) SM.ZAR.clear(); } catch (e) { } try { if (SM.AS) SM.AS.clear(); } catch (e) { }
    U.forEach(function (u) { scene.remove(u.g); }); U.length = 0; CORPSES.length = 0;
    (S.boats || []).forEach(function (b) { scene.remove(b.g); }); (S.ints || []).forEach(function (o) { if (o.mk) scene.remove(o.mk); });
    if (S.train) scene.remove(S.train.g); (S.misc || []).forEach(function (m) { if (m.parent) m.parent.remove(m); });
    if (SM.DR) { try { SM.DR.clear(); } catch (e) { } } if (SM.CN) { try { SM.CN.reset(); } catch (e) { } }
    dismountMG(); if (S.lift && S.lift.plat) scene.remove(S.lift.plat); var bb = $s('bb'); if (bb) bb.style.display = 'none';
    try { for (var i = 0; i < bullets.length; i++) scene.remove(bullets[i].m); bullets.length = 0; for (i = 0; i < ebul.length; i++) scene.remove(ebul[i].m); ebul.length = 0; } catch (e) { }
  }
  function enterPhase(i, opt) {
    opt = opt || {}; var f = SM.FASES[i]; S.fi = i; S.fase = f; S.phDone = false; M.phase = f.id; S.W = null; S.DW = null; S.steps = null; S.st = null; S.mount = null; S.lift = null; S.hudW = ''; S.hudD = ''; S.hold = null; S.eLatch = false; S.sec_ = {};
    try { if (SM.AS && SM.AS.on) { dismountMG(); var asU = U.filter(function (u) { return u.flag === 'mgc' || u.flag === 'aac' || u.flag === 'herido' || u.flag === 'sanitario' || u.flag === 'correo' || u.flag === 'est'; }); SM.AS.clear(); asU.forEach(function (u) { scene.remove(u.g); var k = U.indexOf(u); if (k >= 0) U.splice(k, 1); }); } } catch (e) { }
    S.boats = S.boats || []; S.misc = S.misc || []; S.dragKills = 0; S.atk = 0; S.refuerzos = 0; S.train = null; S.liftDone = 0;
    /* conserva aliados cercanos entre fases (continuidad); el resto se retira */
    if (opt.cont) { for (var k = U.length - 1; k >= 0; k--) { var u = U[k]; if (u.fac === 'zh' || u.dead || hyp(u.g.position.x - pp().x, u.g.position.z - pp().z) > 70 || u.vip) { scene.remove(u.g); U.splice(k, 1); } else { u.st = u.hold ? 'hold' : 'follow'; u.noRef = true; u.fdist = 7 + rnd() * 6; } } CORPSES.length = 0; (S.boats).forEach(function (b) { scene.remove(b.g); }); S.boats.length = 0; (S.ints || []).forEach(function (o) { if (o.mk) scene.remove(o.mk); }); if (SM.DR) SM.DR.clear(); if (SM.CN) SM.CN.reset(); }
    else { cleanup(); S.boats.length = 0; }
    S.ints = [];
    M.snap = JSON.parse(JSON.stringify(M.stats)); M.snapDocs = M.docs.slice();
    setClima(f.clima); M.cp = f.id;
    if (!opt.cont) { place(PHS[i][0], PHS[i][1], PHS[i][2] ? PT(PHS[i][2]) : [PHS[i][3], PHS[i][4]]); }
    try { var r = P.weapons.rifle, v = P.weapons.revolver; r.mag = r.max; v.mag = v.max; r.reserve = Math.max(r.reserve, SM.ARMAS.rifle.reserve * 0.7); v.reserve = Math.max(v.reserve, SM.ARMAS.revolver.reserve * 0.7); P.grenades = Math.max(P.grenades, 3); P.hp = Math.max(P.hp, 100); P.rel = 0; P.reloading = null; } catch (e) { }
    SM.emit('fase', { id: f.id }); banner('FASE ' + f.n, f.hora + ' · ' + f.obj.split(':')[0], 4200);
    objetivo(f.obj, PT(f.pt));
    try { if (SM.W && SM.W.update) SM.W.update(pp().x, pp().z, 0.016); } catch (e) { }
    if (PH[f.id] && PH[f.id].enter) PH[f.id].enter(opt);
  }
  var PHS = [   /* punto de control de cada fase: [x, z, punto de mira (nombre)] */
    [360, -236, 'torre_miguel'], [-112, -234, 'torre_jorge'], [214, -118, 'fuerte_e'], [2, -126, 'portal_reino'], [-366, 146, 'ascensor_canon'], [-284, 100, 'corredor']
  ];

  /* ---------- I · LA GRAN MURALLA ---------- */
  var SOL = SM.CAST;
  function addLines() {
    var L = SM.LINEAS, C = SM.CAST;
    L.barbara_pide = L.barbara_pide || [[C.radio, 'Santa Bárbara pide auxilio: los artilleros están clavados por una partida de asalto. ¡Teniente, si puede!', 4.5]];
    L.barbara_ok = L.barbara_ok || [[C.lenz, 'Artilleros a salvo, Ríos. Si la muralla cae, Santa Bárbara hablará por usted.', 4]];
    L.barbara_no = L.barbara_no || [[C.radio, 'Santa Bárbara no responde. La batería de campaña se perdió.', 4]];
    L.apoyo = L.apoyo || [[C.lenz, '¡Santa Bárbara, fuego sobre el fuerte norte! ¡Cabeza abajo, Teniente!', 3.5]];
    L.volkov_in = L.volkov_in || [[C.volkov, 'Argentinos... el oro de Zheng-Hua paga bien. Las bestias del cielo no son asunto mío.', 4.5], [C.jugador, 'Un volskayano. Cuidado con sus granadas.', 3]];
    L.volkov_fin = L.volkov_fin || [[C.sarmiento, 'El fuerte norte volvió a ser nuestro. Rápido: Quiroga los espera abajo.', 4]];
    L.tren = L.tren || [[C.sarmiento, 'El tren de heridos sale hacia el sur. Cada minuto que lo cubran son cien vidas.', 4.5]];
    L.cierre = L.cierre || [[C.keller, 'Informaré a Kronstadt: esta muralla es la lección del siglo.', 4]];
  }
  PH.muralla = {
    enter: function () {
      var wz = SM.MAPA.muralla.z, mg = PT('torre_miguel'); S.refuerzos = 8; S.mgOk = false;
      /* defensa bajo asedio (sm_asedio): MG 08 de la azotea para el jugador, MG 08 con dotación en los adarves,
         flak doble de 2 cm de la torpedera Wolf, fusileros/cabos/oficiales en los adarves, incendios, socorro y artillería */
      if (SM.AS) SM.AS.start();
      else { var zz = wz - 1.6, i; for (i = 0; i < 9; i++) { var x = -150 + i * 38; if (Math.abs(x) < 12) x += 26; addUnit('arg', 'fusilero', x, zz, { hold: [x, zz], yaw: PI, flag: 'def', y: 9 }); } }
      S.objMuralla = 'Resistí las cuatro oleadas desde la MG 08 de San Miguel';
      docPick('orden', -9, -226); docPick('zh_carta', 366, -30);
      /* secundario: artilleros de Santa Bárbara clavados en su torre */
      var tb = PT('torre_barbara'), i; S.sec_.art = [];
      for (i = 0; i < 4; i++) { var a = addUnit('arg', 'artillero', tb[0] - 6 + i * 4, tb[1] + 12, { yaw: 0, flag: 'art', noRef: true }); a.st = 'pinned'; a.noFire = true; a.name = 'Artillero'; S.sec_.art.push(a); }
      S.sec_.barb = 'espera';
      /* asalto anfibio de Zheng-Hua sobre la costa Zarmentis: una oleada cada 3 minutos, ~40-45 enemigos cada una
         (infantería por la estepa, zapadores, lanchas con marinos y tanques, antitanques que avanzan y morteros) */
      if (SM.ZAR) SM.ZAR.start();
      var est = function (p) { return [clamp(p[0], -200, 200), wz - 38 - rnd() * 16, 8]; };
      var lanchas = function (n, per, tanks, d0) { var b = [], zs = [-200, -120, -40, 40, 120, 190]; for (var k = 0; k < n; k++) { var z = zs[(k * 2 + (d0 | 0)) % zs.length] + (rnd() - 0.5) * 20; b.push({ from: [930, z + (rnd() - 0.5) * 60], to: [446, z], cargo: [{ rol: 'marino', n: per, goal: [404, z] }], tank: k < tanks, delay: (d0 || 0) + k * 9 }); } return b; };
      waveSys({
        pre: 50, every: 180, cap: DK(38, 48, 54),   /* más desembarco en la costa (R3) */ valveT: 240, rushT: 120, waves: [
          { titulo: 'Infiltración en la niebla', on: function () { if (SM.AS) SM.AS.wave(0); }, radio: 'Botes de Zheng-Hua frente a Zarmentis y columnas por la estepa. ¡Zapadores en la alambrada! ¡Cinturón uno, a sus puestos!',
            spawns: [{ rol: 'zapador', n: 6, at: 'estepa', gap: 1.2 }, { rol: 'infanteria', n: 14, at: 'estepa', goalFn: est }, { rol: 'mg', n: 1, at: 'estepa', goalFn: function (p) { return [clamp(p[0], -100, 100), wz - 48, 8]; } }, { rol: 'oficial', n: 1, at: 'estepa', goalFn: function (p) { return [clamp(p[0], -80, 80), wz - 52, 8]; } }, { veh: 'mortar', at: [30, -560], delay: 8 }],
            boats: lanchas(3, 9, 0, 4), respiro: 14 },
          { titulo: 'Las lanchas en Zarmentis', radio: SM.LINEAS.muralla_ola[0][1], on: function () { if (SM.AS) SM.AS.wave(1); SM.LINEAS.barbara_pide && radio(SM.LINEAS.barbara_pide[0][1], 4.5); sacarAtacantesBarbara(); },
            spawns: [{ rol: 'zapador', n: 4, at: 'estepa', gap: 1.5 }, { rol: 'infanteria', n: 10, at: 'estepa', goalFn: est }, { rol: 'mg', n: 2, at: 'estepa', goalFn: function (p) { return [clamp(p[0], -100, 100), wz - 50, 8]; } },
              { veh: 'at', at: [-70, -570], path: [[-70, -470], [-60, -420]], delay: 6 }, { veh: 'at', at: [120, -570], path: [[120, -470], [110, -425]], delay: 12 }, { veh: 'mortar', at: [-120, -560], delay: 14 }],
            boats: lanchas(4, 9, 1, 2), respiro: 16 },
          { titulo: 'Cazadragones «Escama Roja» y blindados', radio: 'Cazadragones por el flanco oeste y tanques bajando de las lanchas. ¡Flak, a las lanchas!', on: function () { if (SM.AS) SM.AS.wave(2); if (S.sec_.barb === 'espera' || S.sec_.barb === 'ataca') { perderBarbara(); } dragonesMuralla(1); },
            spawns: [{ rol: 'caz', n: 4, at: 'estepaO', assault: true, goal: [-60, wz - 20, 12] }, { rol: 'zapador', n: 4, at: 'estepa', gap: 1.5 }, { rol: 'infanteria', n: 10, at: 'estepa', goalFn: est }, { rol: 'oficial', n: 1, at: 'estepa', goal: [0, wz - 55, 8] },
              { veh: 'at', at: [470, -150], path: [[455, -150], [450, -120]], ry: -PI / 2, delay: 20 }, { veh: 'mortar', at: [480, 60], ry: -PI / 2, delay: 25 }],
            boats: lanchas(4, 9, 2, 0), respiro: 18 },
          { titulo: 'El asalto general', on: function () { if (SM.AS) SM.AS.wave(3); dragonesMuralla(2); }, radio: 'Es el asalto general: élites, zapadores contra el portón y tanques en la playa. ¡No dejen pasar a nadie!',
            spawns: [{ rol: 'elite', n: 3, at: 'estepa', goalFn: function (p) { return [clamp(p[0], -140, 140), wz - 36, 8]; } }, { rol: 'zapador', n: 4, at: 'norte', gap: 1.2 }, { rol: 'infanteria', n: 10, at: 'estepa', goalFn: est }, { rol: 'asalto', n: 4, at: 'norte', assault: true, goal: [0, wz + 6, 6], goals: [[0, wz - 8, 4]] },
              { rol: 'mg', n: 2, at: 'estepa', goalFn: function (p) { return [clamp(p[0], -100, 100), wz - 50, 8]; } }, { rol: 'oficial', n: 2, at: 'estepa', goal: [0, wz - 56, 8] }, { veh: 'mortar', at: [-40, -560], delay: 6 }],
            boats: lanchas(5, 8, 1, 3), tol: 0 }
        ], onDone: function () { S.sec_.fin = true; }
      });
      cine('intro', { look: PT('torre_miguel'), onEnd: function () { S.sec_.paso = 1; objetivo('Entrá a la torre San Miguel y subí por las escaleras a la azotea', [mg[0], mg[1] + 6.5]); sub('La puerta de la torre da al patio. Tres tramos de escalera hasta la azotea.', 4.5); } });
    },
    tick: function (dt) {
      var s = S.sec_, wz = SM.MAPA.muralla.z;
      if (SM.ZAR) SM.ZAR.tick(dt); if (SM.AS) SM.AS.tick(dt);
      /* flujo: torre → azotea → MG 08 → oleadas */
      if (s.paso === 1 && !S.mgOk) { var tq = PT('torre_miguel'), pq = pp(); if (pq.y > 11.5 && Math.abs(pq.x - tq[0]) < 7 && Math.abs(pq.z - tq[1]) < 7) { s.paso = 2; var tw = SM.AS && SM.AS.tower; objetivo('Montá la MG 08 de la azotea (USAR) y batí la estepa y la playa', tw ? [tw.x, tw.z] : tq); sub('Acercate a la MG 08 del rincón noreste y pulsá USAR. Mantené FUEGO; vigilá el calor de la camisa.', 5); } }
      waveTick(dt);
      refuerzos(dt, 8, function () { return [-30 + rnd() * 60, wz + 36]; }, [0, wz + 8]);
      /* artilleros */
      if (s.barb === 'ataca') {
        var tb = PT('torre_barbara'); var vivos = aliveFlag('barbAtk');
        if (!vivos && s.art.some(function (a) { return !a.dead; })) { s.barb = 'libre'; addInt({ x: tb[0], z: tb[1] + 12, r: 4.5, hold: 2, label: 'Liberar a los artilleros de Santa Bárbara', fn: function () { s.barb = 'salvo'; S.sec_.apoyo = true; M.apoyoBarbara = true; s.art.forEach(function (a) { if (!a.dead) { a.st = 'hold'; a.noFire = false; a.hold = [a.g.position.x, a.g.position.z]; } }); say('barbara_ok'); feed_('★ Secundario: artilleros de Santa Bárbara a salvo · dará fuego de apoyo en la fase III'); S.stats.secundarios = (S.stats.secundarios || 0) + 1; } }); feed_('Opcional: liberá a los artilleros de Santa Bárbara (mantené USAR junto a ellos)'); sub('Santa Bárbara despejada: si liberás a los artilleros, apoyan con su cañón (opcional).', 4); }
      }
      if (s.barb === 'ataca' && s.art.every(function (a) { return a.dead; })) perderBarbara();
      /* brecha en el portón */
      var br = 0; for (var i = 0; i < U.length; i++) { var u = U[i]; if (!u.dead && u.fac === 'zh') { var p = u.g.position; if (Math.abs(p.x) < 16 && p.z > wz - 3 && p.z < wz + 40) br++; } }
      s.br = br >= 5 ? (s.br || 0) + dt : Math.max(0, (s.br || 0) - dt); if (s.br > 6) failPhase('La puerta norte cayó. Volvés al inicio de la fase.');
      if (s.fin && !s.fin2) { s.fin2 = true; S.hudW = ''; say('muralla_fin'); objetivo('Muralla sostenida. Escuchá la radio.', null); later(7500, function () { if (!S.phDone) phaseDone(); }); }
    }
  };
  /* dragones Celestiales que avanzan sobre la muralla (la antiaérea de 2 cm y la MG 08 les tiran) */
  function dragonesMuralla(n) {
    var wz = SM.MAPA.muralla.z, F = [DRAG_SPOTS.norte, DRAG_SPOTS.noreste];
    for (var i = 0; i < n; i++) spawnDragon('celestial', { from: F[i % 2], centro: [i ? 260 : 20, wz - 10], radio: 140, alt: 46, pasadas: 3, cd: 6 + i * 5 });
    alerta(n > 1 ? '¡Dragones Celestiales sobre la muralla! ¡Antiaérea, a las alas!' : '¡Un Dragón Celestial avanza desde el norte! ¡Antiaérea, fuego!', 3600);
  }
  function sacarAtacantesBarbara() {
    var s = S.sec_; if (s.barb !== 'espera') return; s.barb = 'ataca'; var tb = PT('torre_barbara');
    for (var i = 0; i < 5; i++) { var u = addUnit('zh', 'asalto', tb[0] - 14 + i * 7, tb[1] - 58 - rnd() * 8, { wave: 0, goal: [tb[0] + (i - 2) * 5, tb[1] - 18, 5], flag: 'barbAtk' }); u.noRush = true; }
    feed_('Opcional: Santa Bárbara está clavada · despejá a sus atacantes'); sub('Santa Bárbara pide ayuda: si podés, despejá a los atacantes de la torre (opcional).', 4);
  }
  function perderBarbara() { var s = S.sec_; if (s.barb === 'salvo' || s.barb === 'perdido') return; s.barb = 'perdido'; S.sec_.apoyo = false; M.apoyoBarbara = false; for (var i = 0; i < s.art.length; i++) if (!s.art[i].dead) { hurtU(s.art[i], 999, 'zh'); } for (var j = 0; j < U.length; j++) if (U[j].flag === 'barbAtk' && !U[j].dead) { U[j].goal = [0, SM.MAPA.muralla.z - 40, 8]; U[j].flag = null; } setTimeout(function () { say('barbara_no'); }, 100); feed_('✖ Santa Bárbara cayó: sin fuego de apoyo en la fase III'); }

  /* ---------- II · ESCAMAS SOBRE LA BAHÍA ---------- */
  PH.dragones = {
    enter: function () {
      var jg = PT('torre_jorge'); wireDragons(); setupArgAllies(6);
      var gs = [PT('torre_jorge')];
      runSteps([
        { id: 'ir', enter: function (x) {
            say('dragones'); objetivo('Corré al fuerte este hasta la torre San Jorge', jg);
            /* escuadra de Zheng-Hua atrincherada en la batería */
            for (var i = 0; i < 6; i++) addUnit('zh', i < 4 ? 'infanteria' : 'asalto', jg[0] + (rnd() - 0.5) * 22, jg[1] + (rnd() - 0.5) * 22, { hold: [jg[0] + (rnd() - 0.5) * 18, jg[1] + (rnd() - 0.5) * 18], flag: 'bat', wave: 1 });
            x.d1 = false; x.d2 = false; docPick('parte', jg[0] - 10, jg[1] + 8);
          },
          tick: function (dt, x) {
            if (!x.d1 && x.t > 7) { x.d1 = true; spawnDragon('celestial', { from: DRAG_SPOTS.noreste, centro: [pp().x + 40, pp().z], pasadas: 2, cd: 0.5, alt: 55 }); }
            if (!x.d2 && x.t > 30) { x.d2 = true; spawnDragon('celestial', { from: DRAG_SPOTS.este, centro: jg, pasadas: 2, cd: 0.5, alt: 52 }); }
            if (x.t > 14 && x.t < 15) { x.t = 15; spawnSquad('marino', 5, 'costa', [jg[0] + 40, jg[1] + 40, 14], 1); }
            if (S.fase && dist(pp().x, pp().z, jg[0], jg[1]) < 55 && aliveFlag('bat') === 0) { return true; } return false;
          } },
        { id: 'tomar', enter: function () { objetivo('Tomá la batería antidracónica de San Jorge (mantené E)', jg); addInt({ x: jg[0], z: jg[1], r: 6, hold: 3, label: 'Tomar la batería de San Jorge', col: 0xffd25a, fn: function () { S.batTomada = true; feed_('Batería de San Jorge en nuestras manos'); } }); },
          tick: function () { return !!S.batTomada; } },
        { id: 'derribar', enter: function () {
            var st = SM.CN ? SM.CN.estacion('jorge') : [jg[0], 0, jg[1]]; S.bat = st;
            addInt({ x: st[0], z: st[2], y: st[1], r: 6, label: 'Montar la batería San Jorge', col: 0xffd25a, once: false, fn: function () { if (SM.CN) SM.CN.mount('jorge'); else sub('SM.CN no existe: sin cañón', 3); } });
            objetivo('Montá el cañón (E) y derribá a los dragones del cielo', jg); S.dragKills = 0; S.dragObj = 4;
            dragonWaves([
              { pre: 5, radio: '¡Dragones Celestiales por el este! Dos pasadas, tienen jinete. ¡Apunten a las alas!', d: [{ tipo: 'celestial', from: DRAG_SPOTS.este, centro: jg, radio: 130, alt: 55, pasadas: 3 }, { tipo: 'celestial', from: DRAG_SPOTS.noreste, centro: jg, radio: 150, alt: 62, pasadas: 3, cd: 6 }], respiro: 10 },
              { pre: 2, titulo: 'DRAGÓN SALVAJE', radio: 'Un dragón salvaje bajó de la cordillera: ataca a todos, también a los de Zheng-Hua. Y más Celestiales.', d: [{ tipo: 'salvaje', from: DRAG_SPOTS.oeste, centro: [jg[0] - 80, jg[1]], radio: 170, alt: 45, pasadas: 4 }, { tipo: 'celestial', from: DRAG_SPOTS.este, centro: jg, radio: 130, alt: 58, pasadas: 3 }, { tipo: 'celestial', from: DRAG_SPOTS.norte, centro: jg, radio: 140, alt: 60, pasadas: 3, cd: 7 }] }
            ], function () { });
          },
          tick: function (dt, x) {
            dragonWaveTick(dt);
            x.sq = (x.sq || 0) + dt; if (x.sq > 30 && liveUnits('zh') < 6) { x.sq = 0; spawnSquad('marino', 4, 'costa', [jg[0] + 30, jg[1] + 30, 14], 1); }
            if ((S.dragKills || 0) >= S.dragObj || (S.DW && S.DW.done && dragonesVivos() === 0)) { if (SM.CN && SM.CN.mounted) { SM.CN.dismount(); } say('dragones_fin'); if (SM.DR) SM.DR.list.forEach(function (d) { if (!d.muerto) d.pasadas = 0; }); return true; }
            return false;
          } }
      ]);
    },
    tick: function (dt) { stepTick(dt); }
  };
  function setupArgAllies(n) {
    var have = 0; for (var i = 0; i < U.length; i++) if (!U[i].dead && U[i].fac === 'arg') have++;
    var p = pp(); for (i = have; i < n; i++) { var u = addUnit('arg', i % 3 === 0 ? 'antidraco' : 'infanteria', p.x - 6 - rnd() * 8, p.z + 4 + rnd() * 8, { follow: true }); u.fdist = 6 + rnd() * 8; u.noRef = true; }
  }
  function spawnSquad(rol, n, at, goal, wid, o) {
    o = o || {}; for (var i = 0; i < n; i++) { var s = spot(at, 20); var u = addUnit('zh', i && rol === 'marino' && i % 4 === 3 ? 'oficial' : rol, s[0], s[1], { wave: wid || 99, goal: goal ? [goal[0] + (rnd() - 0.5) * 16, goal[1] + (rnd() - 0.5) * 16, goal[2] || 6] : null, hunt: !!o.hunt, flag: o.flag }); u.hunt = !!o.hunt; u.assault = !!o.assault; }
  }

  /* ---------- III · LOS FUERTES DE ACERO ---------- */
  PH.fuertes = {
    enter: function () {
      var fe = PT('fuerte_e'), tn = PT('tunel_n'), fn = PT('fuerte_n'); wireDragons(); setupArgAllies(6);
      runSteps([
        { id: 'repliegue', enter: function (x) {
            objetivo('La muralla cayó: replegate al fuerte este por el acceso', fe); radio(SM.LINEAS.dragones_fin[0][1], 5);
            var p = pp(); for (var i = 0; i < 9; i++) { var s = [p.x - 70 + rnd() * 60, p.z - 110 - rnd() * 40]; var u = addUnit('zh', i % 3 === 0 ? 'asalto' : 'infanteria', s[0], s[1], { wave: 1, hunt: true, goal: [fe[0] + rnd() * 20 - 10, fe[1] + rnd() * 30, 8] }); u.assault = true; }
            x.dr = false;
          },
          tick: function (dt, x) {
            if (!x.dr && x.t > 12 && SM.DR) { x.dr = true; spawnDragon('celestial', { from: DRAG_SPOTS.norte, centro: [pp().x, pp().z - 20], pasadas: 2, cd: 0.4, alt: 52 }); }
            refuerzos(dt, 5, function () { return [fe[0] + 20, fe[1] + 60]; }, [fe[0], fe[1]]);
            return dist(pp().x, pp().z, fe[0], fe[1]) < 14;
          } },
        { id: 'tuneles', enter: function () {
            objetivo('Seguí el túnel hasta el fuerte norte', tn); sub('Cuidado: Cazadragones infiltrados en los túneles.', 4);
            var m = [(fe[0] + tn[0]) / 2, (fe[1] + tn[1]) / 2]; for (var i = 0; i < 5; i++) addUnit('zh', 'caz', m[0] + (rnd() - 0.5) * 24, m[1] + (rnd() - 0.5) * 24, { hold: [m[0] + (rnd() - 0.5) * 20, m[1] + (rnd() - 0.5) * 20], wave: 2 });
            docPick('keller', PT('torre_santiago')[0], PT('torre_santiago')[1] + 10);
          },
          tick: function () { return dist(pp().x, pp().z, tn[0], tn[1]) < 22; } },
        { id: 'contra', enter: function (x) {
            say('fuertes'); objetivo('Contraataque: recuperá el fuerte norte', fn); S.refuerzos = 6;
            for (var i = 0; i < 12; i++) { var a = i / 12 * 6.28, r = 8 + rnd() * 14; addUnit('zh', i % 5 === 4 ? 'oficial' : (i % 3 === 0 ? 'marino' : 'infanteria'), fn[0] + Math.cos(a) * r, fn[1] + Math.sin(a) * r * 0.8, { hold: [fn[0] + Math.cos(a) * r, fn[1] + Math.sin(a) * r * 0.8], flag: 'gar', wave: 3 }); }
            addUnit('zh', 'mg', fn[0] - 9, fn[1] - 4, { hold: [fn[0] - 9, fn[1] - 4], flag: 'gar', wave: 3 }); addUnit('zh', 'mg', fn[0] + 9, fn[1] - 4, { hold: [fn[0] + 9, fn[1] - 4], flag: 'gar', wave: 3 });
            var p = pp(); for (i = 0; i < 6; i++) { var q = addUnit('arg', 'infanteria', p.x - 8 + rnd() * 16, p.z + 10 + rnd() * 10, { goal: [fn[0] + (rnd() - 0.5) * 30, fn[1] + 24 + rnd() * 10, 6], hunt: true }); q.noRef = true; }
            x.ap = 8; x.ev = 0;
          },
          tick: function (dt, x) {
            refuerzos(dt, 4, function () { return [tn[0] + (rnd() - 0.5) * 30, tn[1] + 30]; }, [fn[0], fn[1] + 30]);
            /* apoyo de la artillería de Santa Bárbara (si se salvó a los artilleros) */
            if (M.apoyoBarbara) { x.ap -= dt; if (x.ap <= 0) { x.ap = 11 + rnd() * 3; var v = U.filter(function (u) { return !u.dead && u.fac === 'zh' && hyp(u.g.position.x - fn[0], u.g.position.z - fn[1]) < 40; }); if (v.length) { var t = v[(rnd() * v.length) | 0].g.position; barrage(t.x, t.z); if (!x.said) { x.said = 1; say('apoyo'); } } } }
            var left = aliveFlag('gar'); S.hudW = 'Guarnición enemiga: ' + left + (M.apoyoBarbara ? ' · APOYO DE SANTA BÁRBARA' : '');
            return left <= 2 && dist(pp().x, pp().z, fn[0], fn[1]) < 45;
          } },
        { id: 'volkov', enter: function (x) {
            S.hudW = ''; say('volkov_in'); objetivo('Derribá al Sargento Volkov', fn);
            var sp = [fn[0] - 30, fn[1] - 24]; var v = addUnit('zh', 'volkov', sp[0], sp[1], { wave: 4, goal: [fn[0], fn[1] + 6, 6], hunt: true }); v.bossName = 'SARGENTO MIKHAIL VOLKOV'; v.assault = false; v.g.scale.setScalar(1.12); S.volkov = v; bossBar(v);
            for (var i = 0; i < 4; i++) { var e = addUnit('zh', i % 2 ? 'elite' : 'asalto', sp[0] + (rnd() - 0.5) * 14, sp[1] + (rnd() - 0.5) * 14, { wave: 4, goal: [fn[0] + (rnd() - 0.5) * 20, fn[1] + 5, 6] }); e.hunt = true; }
            v.onDeath = function (u) { var p = u.g.position; docPick('volkov', p.x, p.z); sub('Volkov cae. Su contrato queda entre sus cosas.', 4); };
            x.gt = 6;
          },
          tick: function (dt, x) {
            var v = S.volkov; if (v && !v.dead) {
              x.gt -= dt; if (x.gt <= 0) { x.gt = 11 + rnd() * 3; var p = pp(); lobGrenade(v.g.position.x, v.g.position.z, p.x + (rnd() - 0.5) * 3, p.z + (rnd() - 0.5) * 3); }
              bossBar(v);
            }
            return (!v || v.dead) && aliveFlag('gar') <= 2 && liveUnits('zh') <= 3;
          } },
        { id: 'cierre', enter: function () { say('volkov_fin'); objetivo('Fuerte norte recuperado. Reponete: Quiroga espera en el Reino.', null); }, tick: function (dt, x) { return x.t > 7; } }
      ]);
    },
    tick: function (dt) { stepTick(dt); }
  };
  /* granada arrojadiza con aviso (círculo en el suelo) */
  function lobGrenade(x0, z0, x1, z1) {
    var ring = new T3.Mesh(new T3.RingGeometry(3.2, 4.4, 24), new T3.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.6, side: T3.DoubleSide, depthWrite: false })); ring.rotation.x = -PI / 2; ring.position.set(x1, groundY(x1, z1) + 0.15, z1); scene.add(ring);
    var gm = new T3.Mesh(new T3.SphereGeometry(0.2, 6, 5), new T3.MeshBasicMaterial({ color: 0x222222 })); gm.position.set(x0, groundY(x0, z0) + 1.6, z0); scene.add(gm);
    S.misc.push(ring, gm); S.lobs = S.lobs || []; S.lobs.push({ ring: ring, gm: gm, t: 0, x0: x0, z0: z0, x1: x1, z1: z1, T: 2.2 }); alerta('¡Granada de Volkov! Salí del círculo rojo', 2200);
  }
  function lobTick(dt) {
    if (!S.lobs) return; for (var i = S.lobs.length - 1; i >= 0; i--) {
      var l = S.lobs[i]; l.t += dt; var k = l.t / l.T; var y0 = groundY(l.x0, l.z0) + 1.6; l.gm.position.set(l.x0 + (l.x1 - l.x0) * k, y0 + Math.sin(k * PI) * 7 * (1 - k * 0.3), l.z0 + (l.z1 - l.z0) * k); l.ring.material.opacity = 0.3 + 0.3 * Math.abs(Math.sin(l.t * 8));
      if (k >= 1) { try { burst(l.x1, 1, l.z1, 0xff8a20, 20, 0.7, 9); burst(l.x1, 1, l.z1, 0x555555, 10, 1, 4); snd(60, 0.4, 'sawtooth', 0.16); shake = Math.max(shake, 1.2); } catch (e) { } var p = pp(); var d = hyp(p.x - l.x1, p.z - l.z1); if (d < 5) hitP(38 * (1 - d / 5 * 0.5)); aoe(l.x1, l.z1, 5, 40, 'arg', 'volkov'); scene.remove(l.ring); scene.remove(l.gm); S.lobs.splice(i, 1); }
    }
  }
  function barrage(x, z) {
    for (var i = 0; i < 3; i++) (function (i) { later(i * 700, function () { var px = x + (rnd() - 0.5) * 14, pz = z + (rnd() - 0.5) * 14; try { snd(1400, 0.8, 'sine', 0.05); } catch (e) { } later(900, function () { try { burst(px, 1, pz, 0xff8a20, 22, 0.8, 10); burst(px, 1, pz, 0x555555, 12, 1, 5); snd(55, 0.5, 'sawtooth', 0.14); shake = Math.max(shake, hyp(pp().x - px, pp().z - pz) < 40 ? 1 : 0.3); } catch (e) { } aoe(px, pz, 8, 90, 'zh', 'barbara'); var pl = pp(); var d = hyp(pl.x - px, pl.z - pz); if (d < 6) hitP(20 * (1 - d / 6)); }); }); })(i);
  }

  /* ---------- IV · EL REINO SUBTERRÁNEO ---------- */
  PH.reino = {
    enter: function () {
      var pr = PT('portal_reino'), ga = PT('galeria_antigua'), cc = PT('camara_cristal'), st = [pp().x, pp().z]; setupArgAllies(0);
      /* Quiroga e Isabel esperan en el portal */
      var q = addUnit('arg', 'quiroga', pr[0] + 3, pr[1] - 2, { hold: [pr[0] + 3, pr[1] - 2], vip: true, name: 'Teniente Quiroga', hpK: 1 }); q.noRef = true; q.fdist = 4; S.quiroga = q; q.st = 'hold';
      var is = addUnit('arg', 'capellan', pr[0] - 2, pr[1] - 3, { hold: [pr[0] - 2, pr[1] - 3], vip: true, name: 'Hermana Isabel', noFire: true }); is.noRef = true; is.fdist = 6; S.isabel = is;
      runSteps([
        { id: 'portal', enter: function () {
            objetivo('Bajá al Reino: encontrá a la teniente Quiroga en el portal', pr);
            var m1 = [st[0] + (pr[0] - st[0]) * 0.4, st[1] + (pr[1] - st[1]) * 0.4], m2 = [st[0] + (pr[0] - st[0]) * 0.75, st[1] + (pr[1] - st[1]) * 0.75];
            [m1, m2].forEach(function (m, k) { for (var i = 0; i < 3; i++) addUnit('zh', k ? 'caz' : 'asalto', m[0] + (rnd() - 0.5) * 20, m[1] + (rnd() - 0.5) * 20, { hold: [m[0] + (rnd() - 0.5) * 16, m[1] + (rnd() - 0.5) * 16], wave: 1 }); });
            docPick('isabel', pr[0] - 7, pr[1] + 6);
          },
          tick: function () { return dist(pp().x, pp().z, pr[0], pr[1]) < 11; } },
        { id: 'reunion', enter: function (x) { say('reino'); S.quiroga.st = 'follow'; S.quiroga.hold = null; S.isabel.st = 'follow'; S.isabel.hold = null; objetivo('Escoltá a Quiroga hasta la cámara del cristal. Que no caiga.', cc); },
          tick: function (dt, x) { return x.t > 5.5; } },
        { id: 'escolta', enter: function (x) { x.a = x.b = x.c = false; docPick('inscripcion', ga[0] + 4, ga[1] + 7); },
          tick: function (dt, x) {
            var p = pp(); if (S.quiroga.dead) { failPhase('La teniente Quiroga cayó. Reintentás la fase.'); return false; }
            if (!x.a && dist(p.x, p.z, pr[0] - 35, pr[1] + 30) < 45) { x.a = true; alerta('Monjes Guerreros del Imperio: ¡contacto cuerpo a cuerpo!', 3500); for (var i = 0; i < 5; i++) { var u = addUnit('zh', 'monje', pr[0] - 85 + rnd() * 12, pr[1] + 50 + rnd() * 20, { wave: 2, hunt: true }); u.hunt = true; } }
            if (!x.b && dist(p.x, p.z, ga[0], ga[1]) < 50) { x.b = true; alerta('Infiltrados en la galería antigua', 3500); for (i = 0; i < 4; i++) { var u2 = addUnit('zh', 'caz', ga[0] - 20 + rnd() * 10, ga[1] - 40 + rnd() * 14, { wave: 3, hunt: true }); u2.hunt = true; } for (i = 0; i < 3; i++) { var u3 = addUnit('zh', 'monje', ga[0] + 35 + rnd() * 10, ga[1] + 20 + rnd() * 14, { wave: 3, hunt: true }); u3.hunt = true; } }
            S.hudW = 'QUIROGA · ' + Math.max(0, Math.round(100 * S.quiroga.hp / S.quiroga.max)) + ' %';
            return dist(p.x, p.z, cc[0], cc[1]) < 16 && dist(S.quiroga.g.position.x, S.quiroga.g.position.z, cc[0], cc[1]) < 18;
          } },
        { id: 'nucleo', enter: function (x) {
            say('reino_cristal'); objetivo('Mantené E: colocá el núcleo en la cámara mientras Quiroga trabaja', cc); x.on = false; x.w = 0;
            S.quiroga.fdist = 2.2; addInt({ x: cc[0], z: cc[1], r: 7, hold: 6, label: 'Colocar el núcleo de cristal', col: 0x9ad8ff, fn: function () { x.ok = true; } });
          },
          tick: function (dt, x) {
            if (S.quiroga.dead) { failPhase('La teniente Quiroga cayó. Reintentás la fase.'); return false; }
            if (!x.w && x.t > 3) { x.w = 1; alerta('¡Última oleada: infiltrados desde la galería!', 3500); for (var i = 0; i < 10; i++) { var b = i % 3, u = addUnit('zh', b === 0 ? 'monje' : b === 1 ? 'caz' : 'asalto', cc[0] + 50 + rnd() * 30, cc[1] - 40 + rnd() * 40, { wave: 4, hunt: true, goal: [cc[0], cc[1], 6] }); u.hunt = true; } }
            S.hudW = 'QUIROGA · ' + Math.max(0, Math.round(100 * S.quiroga.hp / S.quiroga.max)) + ' %';
            if (x.ok && !x.fin) { x.fin = true; addDoc('quiroga'); cine('reino_cristal', { dur: 5.5, look: [cc[0] - 6, cc[1]], sound: [880, 1.5, 'sine', 0.06] }); SM.emit('cristal', {}); glowCristal(cc); }
            return !!x.fin && x.t > 7 && liveUnits('zh') <= 2 || (!!x.fin && x.t > 22);
          } }
      ]);
    },
    tick: function (dt) { stepTick(dt); }
  };
  function glowCristal(cc) {
    var l = new T3.PointLight(0x9ad8ff, 3.5, 60, 1.5); l.position.set(cc[0], groundY(cc[0], cc[1]) + 4, cc[1]); scene.add(l); S.misc.push(l);
    var m = new T3.Mesh(new T3.OctahedronGeometry(1.4, 0), new T3.MeshBasicMaterial({ color: 0xcdeeff })); m.position.copy(l.position); scene.add(m); S.misc.push(m); S.cristal = m;
  }

  /* ---------- V · EL CAÑÓN SAN MARTÍN ---------- */
  PH.martin = {
    enter: function () {
      var as = liftPos(), cn = PT('canon_martin'); wireDragons(); setupArgAllies(0);
      /* artilleros de la cúpula (decoración viva) */
      addUnit('arg', 'artillero', as[0] + 6, as[1] + 3, { hold: [as[0] + 6, as[1] + 3], noRef: true, name: 'Artillero', yaw: 0 });
      addUnit('arg', 'artillero', as[0] - 6, as[1] + 5, { hold: [as[0] - 6, as[1] + 5], noRef: true, name: 'Artillero' });
      runSteps([
        { id: 'ascensor', enter: function () {
            var la = liftPos(); objetivo('Subí a la cúpula: parate en la plataforma del ascensor del San Martín', la);
            addInt({ x: la[0], z: la[1], r: 7, label: 'Activar el ascensor (parate en la plataforma)', col: 0xffd25a, once: false, fn: function () { if (realLift()) { SM.W.ascender(true); sub('Parate sobre la plataforma: sube sola.', 3); } else startLift(1); } });
            if (SM.CN) SM.CN.flotaSpawn(3);
          },
          tick: function (dt, x) { if (realLift()) { var A = SM.W.ascensor; A.auto = false; var on = dist(pp().x, pp().z, A.col.x, A.col.z) < 2.3 && pp().y < 3; x.st = on ? (x.st || 0) + dt : 0; if (x.st > 1.2 && A.dest === 0) { SM.W.ascender(true); } return pp().y > 50; } return S.liftDone === 1; } },
        { id: 'montar', enter: function () {
            say('aurelio'); objetivo('Montá el C.A.D. 380/95 «San Martín» (E)', cn); var st = SM.CN ? SM.CN.estacion('martin') : [cn[0], cn[2] || 62, cn[1]]; S.mgr = st;
            addInt({ x: st[0], z: st[2], y: st[1], r: 8, label: 'Montar el cañón San Martín', col: 0x9ad8ff, once: false, fn: function () { if (SM.CN) SM.CN.mount('martin'); else sub('SM.CN no existe: sin cañón', 3); } });
          },
          tick: function () { return !!(SM.CN && SM.CN.mounted === 'martin') || (!SM.CN && S.sx.t > 8); } },
        { id: 'dragones', enter: function (x) {
            objetivo('Mantené FUEGO para condensar el Aether y derribá a los dragones; hundí la flota si podés', cn); S.dragKills = 0; x.boss = false;
            var c = [cn[0], cn[1]];
            dragonWaves([
              { pre: 7, radio: '¡Dragones Celestiales sobre la cordillera! Escolta del almirante.', d: [{ tipo: 'celestial', from: DRAG_SPOTS.este, centro: c, radio: 170, alt: 85, pasadas: 4 }, { tipo: 'celestial', from: DRAG_SPOTS.noreste, centro: c, radio: 190, alt: 95, pasadas: 4, cd: 7 }], respiro: 9 },
              { pre: 2, titulo: 'EL CRISTAL LLAMA A LOS SALVAJES', radio: 'El cristal canta: bajan salvajes de la cordillera. Atacan a todos.', d: [{ tipo: 'salvaje', from: DRAG_SPOTS.oeste, centro: c, radio: 130, alt: 80, pasadas: 4 }, { tipo: 'celestial', from: DRAG_SPOTS.este, centro: c, radio: 170, alt: 90, pasadas: 4 }], respiro: 10 },
              { pre: 3, titulo: 'EL GRAN DRAGÓN', radio: SM.LINEAS.aurelio_boss[0][1], on: function (sp) { x.boss = sp[0]; bossBar2(sp[0]); }, d: [{ tipo: 'gran', from: [900, 130, -260], centro: c, radio: 230, alt: 105, pasadas: 99, escolta: 2, cd: 6, hpK: 1 }] }
            ], function () { });
          },
          tick: function (dt, x) {
            dragonWaveTick(dt);
            if (x.boss && x.boss.hpBar !== false) { var d = x.boss; var bb = $s('bb'); if (bb && !d.muerto) { var i = bb.querySelector('i'); if (i) i.style.width = Math.max(0, 100 * d.cuerpo / d.cuerpoMax) + '%'; } }
            var navs = SM.CN ? SM.CN.flota.filter(function (f) { return !f.vivo; }).length : 0; S.stats.flota = navs; if (navs && !x.nv) { x.nv = navs; }
            if (x.boss && x.boss.muerto && !x.bd) { x.bd = true; var bb2 = $s('bb'); if (bb2) bb2.style.display = 'none'; say('aurelio_fin'); banner('EL GRAN DRAGÓN HA CAÍDO', '', 4200); if (SM.DR) SM.DR.list.forEach(function (q) { if (!q.muerto) q.pasadas = 0; }); }
            if (x.bd && x.t > 0) { x.bt = (x.bt || 0) + dt; if (x.bt > 6) return true; }
            return false;
          } },
        { id: 'bajar', enter: function () {
            if (SM.CN && SM.CN.mounted) SM.CN.dismount(); var la = liftPos(); objetivo('Bajá de la cúpula: el ascensor te espera', la); S.liftDone = 0;
            if (realLift()) SM.W.ascensor.auto = false; addInt({ x: la[0], z: la[1], r: 14, y: undefined, label: 'Bajar en el ascensor', col: 0xffd25a, mark: false, once: false, ok: function () { return pp().y > 20 && !S.lift; }, fn: function () { if (realLift()) { SM.W.ascender(false); sub('Parate sobre la plataforma: baja sola.', 3); } else startLift(-1); } });
          },
          tick: function (dt, x) { if (realLift()) { var A = SM.W.ascensor; A.auto = false; var on = dist(pp().x, pp().z, A.col.x, A.col.z) < 2.3 && pp().y > 40; x.st = on ? (x.st || 0) + dt : 0; if (x.st > 1.2 && A.dest !== 0) SM.W.ascender(false); return pp().y < 4 && x.t > 3; } return S.liftDone === -1; } }
    ]);
    },
    tick: function (dt) { stepTick(dt); }
  };
  function bossBar2(d) { var bb = $s('bb'); if (!bb) return; bb.style.display = 'block'; var sp = bb.querySelector('span'); if (sp) sp.textContent = 'GRAN DRAGÓN · ALMIRANTE GAO RENSHU'; var i = bb.querySelector('i'); if (i) i.style.width = '100%'; }

  /* ---------- VI · EL ÚLTIMO CORREDOR ---------- */
  PH.corredor = {
    enter: function () {
      var co = PT('corredor'), tr = PT('torre_rafael'), es = PT('estacion_sur'), rc = PT('relevo_caballeria'); wireDragons(); setupArgAllies(0);
      /* la columna que acompaña desde el cañón */
      var p = pp(); for (var i = 0; i < 4; i++) { var u = addUnit('arg', 'infanteria', p.x + rnd() * 10 - 5, p.z + 8 + rnd() * 6, { follow: true }); u.fdist = 6 + rnd() * 6; u.noRef = true; }
      runSteps([
        { id: 'ir', enter: function () {
            say('corredor'); objetivo('Llegá al corredor ferroviario y sostenelo', co);
            for (var i = 0; i < 6; i++) addUnit('zh', i % 2 ? 'caz' : 'infanteria', tr[0] + (rnd() - 0.5) * 50, tr[1] - 40 + rnd() * 24, { hold: [tr[0] + (rnd() - 0.5) * 40, tr[1] - 30 + rnd() * 20], wave: 1 });
          },
          tick: function () { return dist(pp().x, pp().z, co[0], co[1]) < 28; } },
        { id: 'sostener', enter: function (x) {
            objetivo('Sostené el corredor: cubrí el tren de heridos hasta el relevo', [co[0], co[1] - 20]); S.train = mkTrain(co[0] + 7, co[1] + 30); S.refuerzos = 6; S.sec_.lineY = co[1] - 36;
            for (var i = 0; i < 11; i++) { var xx = co[0] - 40 + i * 8 + rnd() * 3, zz = co[1] - 28 + rnd() * 8; addUnit('arg', i % 5 === 4 ? 'mg' : 'infanteria', xx, zz, { hold: [xx, zz], yaw: PI, flag: 'def', noRef: false }); }
            x.ev = {}; x.cav = [];
          },
          tick: function (dt, x) {
            var t = x.t, ev = x.ev, line = co[1] - 90;
            function once(k, at, fn) { if (!ev[k] && t >= at) { ev[k] = 1; fn(); } }
            refuerzos(dt, 8, function () { return [co[0] + rnd() * 30 - 15, co[1] + 80]; }, [co[0], co[1] - 26]);
            once('w1', 6, function () { banner('OLEADA 1 / 3', 'Infantería y ametralladoras por el norte', 3000); radio('Contacto al norte del corredor. Ametralladoras y fusileros.', 4); S.stats.oleadas = Math.max(S.stats.oleadas || 0, 1); for (var i = 0; i < 9; i++) { var u = addUnit('zh', i === 8 ? 'mg' : i % 4 === 3 ? 'oficial' : 'infanteria', co[0] + (rnd() - 0.5) * 70, line - rnd() * 40, { wave: 1, goal: [co[0] + (rnd() - 0.5) * 40, co[1] - 52 - rnd() * 14, 8] }); } });
            once('w2', 48, function () { banner('OLEADA 2 / 3', 'Cazadragones y Monjes Guerreros', 3000); radio('Cazadragones y monjes por el flanco oeste. ¡Y un salvaje sobre la cordillera!', 4.5); S.stats.oleadas = 2; for (var i = 0; i < 10; i++) { var u = addUnit('zh', i % 3 === 0 ? 'monje' : 'caz', co[0] - 90 - rnd() * 30, co[1] - 70 - rnd() * 40, { wave: 2, hunt: true, goal: [co[0] - 4, co[1] - 38, 8] }); u.hunt = true; if (u.melee) u.goal = null; } if (SM.DR) spawnDragon('salvaje', { from: DRAG_SPOTS.oeste, centro: [co[0], co[1] - 60], radio: 130, alt: 55, pasadas: 3, cd: 2 }); });
            once('tren', 78, function () { say('tren'); S.train.st = 'sale'; objetivo('El tren parte hacia el sur: no dejés que lo alcancen', [co[0], co[1] - 30]); });
            once('w3', 92, function () { banner('OLEADA 3 / 3', 'Marinos, élites y oficiales', 3000); radio('Última oleada. Élites y marinos. ¡El relevo viene por la nieve, aguanten!', 4.5); S.stats.oleadas = 3; for (var i = 0; i < 14; i++) { var r = i % 4; var u = addUnit('zh', r === 0 ? 'elite' : r === 1 ? 'marino' : r === 2 ? 'infanteria' : (i % 8 === 3 ? 'oficial' : 'monje'), co[0] + (rnd() - 0.5) * 90, line - rnd() * 50, { wave: 3, hunt: false, goal: [co[0] + (rnd() - 0.5) * 50, co[1] - 44 - rnd() * 14, 8] }); } });
            once('rel', 140, function () {
              say('relevo'); banner('¡CARGA DE LOS CATAFRACTOS!', 'Caballería «Santo Jorge»', 4000); objetivo('Aguantá: los catafractos de «Santo Jorge» cargan por el flanco', [rc[0] + 60, rc[1] - 40]); S.cavT = t;
              for (var i = 0; i < 9; i++) { var c = addUnit('arg', 'caballeria', rc[0] + (i % 3) * 7, rc[1] + Math.floor(i / 3) * 8, { cav: true, goal: [co[0] - 100 + i * 10, co[1] - 100 + (i % 3) * 14, 6], goals: [[co[0] - 30 + i * 6, co[1] - 70, 6], [co[0] - 40 + i * 6, co[1] - 130, 8]], yaw: 0.9, noRef: true }); mkCavHorse(c); }
              try { snd(120, 1.5, 'sawtooth', 0.12); } catch (e) { }
            });
            var aliveZ = liveUnits('zh'); S.hudW = 'T+' + Math.floor(t) + ' s · enemigos ' + aliveZ + ' · TREN ' + Math.max(0, Math.round(100 * S.train.hp / S.train.max)) + ' %';
            if (S.cavT && t > S.cavT + 12 && aliveZ <= 2) return true; if (S.cavT && t > S.cavT + 45) return true; return false;
          } }
      ]);
    },
    tick: function (dt) { stepTick(dt); trainTick(dt); }
  };
  function mkCavHorse(u) {
    var g = u.g, h = new T3.Group(), mat = new T3.MeshLambertMaterial({ color: 0x3a3c40 }), m2 = new T3.MeshLambertMaterial({ color: 0x8a8e94 });
    function bx(w, hh, d, m, x, y, z) { var q = new T3.Mesh(new T3.BoxGeometry(w, hh, d), m); q.position.set(x, y, z); h.add(q); return q; }
    bx(0.9, 0.9, 2.2, mat, 0, 1.2, 0); bx(0.5, 0.9, 0.7, mat, 0, 1.8, 1.25); bx(0.4, 0.4, 0.9, m2, 0, 2.0, 1.8); bx(1.0, 0.25, 1.4, m2, 0, 1.7, 0.1);
    for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) bx(0.18, 1.0, 0.2, mat, sx * 0.3, 0.5, sz * 0.8);
    g.add(h); g.children.forEach(function (c) { if (c !== h && c.position.y < 0.3 && c.geometry && c.geometry.type === 'CircleGeometry') c.visible = false; }); h.position.y = 0; var ch = g.userData && g.userData.b; g.children.forEach(function (c) { if (c !== h) c.position.y += 0.0; });
    /* el jinete va sobre el lomo: se levanta el cuerpo entero salvo el caballo */
    g.children.forEach(function (c) { if (c !== h) c.position.y += 1.15; }); h.position.y = -0.0; u.hasHorse = true; u.sp = 14;
  }

  /* ====================================================================================================
     FINAL · estadísticas
     ==================================================================================================== */
  function fmtT(s) { s = Math.floor(s); var m = Math.floor(s / 60); return m + ' min ' + ('0' + (s % 60)).slice(-2) + ' s'; }
  function finalMision() {
    if (S.finished) return; S.finished = true; S.hudW = ''; S.hudD = ''; objetivo('El bastión resiste.', null);
    cine('fin', { dur: 9, look: PT('puerta_norte'), onEnd: showEnd }); say('cierre');
  }
  function showEnd() {
    if ($s('smEnd')) return; SM.emit('fin', { ok: true });
    var st = M.stats, prec = st.disparos ? Math.round(100 * Math.min(1, st.aciertos / st.disparos)) : 0, vivos = 0; for (var i = 0; i < U.length; i++) if (!U[i].dead && U[i].fac === 'arg') vivos++;
    var d = document.createElement('div'); d.id = 'smEnd';
    d.style.cssText = 'position:fixed;inset:0;background:radial-gradient(ellipse at 50% 40%,#18222cf0,#06090cf8);color:#e8eef2;display:flex;flex-direction:column;align-items:center;justify-content:safe center;z-index:70;font:17px Georgia,serif;text-align:center;padding:20px;overflow:auto';
    var rows = [['Bajas enemigas', st.bajas + ' (' + st.bajasJug + ' del Teniente Ríos)'], ['Dragones abatidos', st.dragones], ['Precisión', prec + ' %  (' + st.aciertos + ' / ' + st.disparos + ')'], ['Tiempo', fmtT(M.t)], ['Aliados vivos', vivos + '  (caídos: ' + st.aliadosMuertos + ')'], ['Documentos', M.docs.length + ' / ' + Object.keys(SM.DOCS).length], ['Secundarios', (st.secundarios || 0) + ' · Santa Bárbara: ' + (M.apoyoBarbara ? 'a salvo' : 'perdida')], ['Buques hundidos', st.flota || 0], ['Reintentos', st.muertes || 0]];
    d.innerHTML = '<div style="font-size:13px;letter-spacing:.3em;color:#9ab0c0">OPERACIÓN MURALLA DE SAN MIGUEL · COSTA ZARMENTIS · 1899 E. H.</div><div style="font-size:30px;color:#c8d8e4;margin:10px 0 4px">EL BASTIÓN RESISTE</div><div style="max-width:560px;font-style:italic;opacity:.85;margin-bottom:14px">' + SM.LEMAS.mision + '</div>' +
      '<table style="border-collapse:collapse;min-width:min(420px,90vw);text-align:left;font-size:16px">' + rows.map(function (r) { return '<tr><td style="padding:4px 14px 4px 0;color:#9ab0c0">' + r[0] + '</td><td style="padding:4px 0;font-weight:bold">' + r[1] + '</td></tr>'; }).join('') + '</table>' +
      '<div style="margin-top:12px;max-width:560px;font-size:14px;opacity:.8">' + SM.LEMAS.arg + '</div><button id="smEndB" style="margin-top:20px;padding:12px 26px;font-size:17px;border:1px solid #9ab0c0;background:#27384d;color:#fff;border-radius:6px">Volver al menú</button>';
    d.querySelector('#smEndB').onclick = function () { try { if (window.AE && AE.exit) { AE.exit(); return; } } catch (e) { } location.reload(); };
    document.body.appendChild(d); try { document.exitPointerLock(); } catch (e) { }
  }

  /* ====================================================================================================
     MUERTE → ÚLTIMO PUNTO DE CONTROL (sólo la fase)
     ==================================================================================================== */
  function fade(op, dur) { var f = $s('smFade'); if (!f) { f = document.createElement('div'); f.id = 'smFade'; f.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:50;transition:opacity .6s'; document.body.appendChild(f); } f.style.transition = 'opacity ' + (dur || 0.6) + 's'; f.style.opacity = op; }
  function die() {
    if (S.dying) return; S.dying = true; fade(1, 0.8); if (SM.CN && SM.CN.mounted) SM.CN.dismount(); dismountMG();
    var id = S.fase.id, tk = S.runId;
    setTimeout(function () { M.start(id, true); sub('Volvés al último punto de control: ' + SM.FASES[IDX[id]].n, 3.5); }, 1100);
  }
  M.respawn = function () { P.hp = 0; };

  /* ====================================================================================================
     BUCLE
     ==================================================================================================== */
  M.t = 0;
  var camY = 0;
  M.tick = function (dt) {
    if (!M.running || !S.fase) return; M.t += dt;
    var p = pp();
    try { if (W()) { SM.W.update(p.x, p.z, dt); if (SM.W.tick) SM.W.tick(dt); } } catch (e) { if (!S._ew) { S._ew = 1; console.warn('[SM.W]', e); } }
    cineTick(dt);
    if (!S.dying) {
      S.atk = 0; for (var i = 0; i < U.length; i++) if (!U[i].dead && U[i].tgt === 'p') S.atk++;
      M.unitStep(dt); tracerTick(dt); boatTick(dt); lobTick(dt); intTick(dt);
      mgState(); if (S.lift) liftTick(dt); try { if (SM.CAB) SM.CAB.tick(dt); } catch (e) { if (!S._ec) { S._ec = 1; console.warn('[SM.CAB]', e); } }
      var ph = PH[S.fase.id]; if (ph && ph.tick) { try { ph.tick(dt); } catch (e) { if (!S._e2) { S._e2 = 1; console.warn('[SM.M] fase ' + S.fase.id, e); } } }
      if (SM.DR) call(SM.DR, 'tick', dt); if (SM.CN) call(SM.CN, 'tick', dt);
      if (S.cristal) { S.cristal.rotation.y += dt; S.cristal.scale.setScalar(1 + Math.sin(M.t * 3) * 0.08); }
    }
    /* HUD */
    try {
      var cn = SM.CN && SM.CN.mounted, w = P.weapons[P.cur], am = $s('ammo');
      if (am && !P.mg) am.textContent = cn || S.mount ? (S.mount ? 'AMETRALLADORA PESADA' : 'CAÑÓN') : (w ? (w.n || P.cur) + (P.rel > 0 ? ' · RECARGANDO' : ' · ' + w.mag + ' / ' + w.reserve) : '');
      var arg = 0, k; for (k = 0; k < U.length; k++) if (!U[k].dead && U[k].fac === 'arg' && !U[k].noCount) arg++;
      var gc = $s('gc'); if (gc) gc.textContent = 'GRANADAS · ' + (P.grenades | 0) + ' · ALIADOS · ' + arg + (S.refuerzos > 0 ? ' · REFUERZOS · ' + S.refuerzos : '');
      var o = $s('obj'); if (o && S.objTxt) { var tx = S.objTxt + (S.hudW ? '  ▸ ' + S.hudW : '') + (S.hudD && S.fase.id !== 'muralla' ? '  ▸ ' + S.hudD : ''); if (o.textContent !== tx) o.textContent = tx; }
    } catch (e) { }
    if (P.hp <= 0 && !S.dying) die();
  };
  M.skipPhase = function () { if (S.steps) { S.si = S.steps.length - 1; nextStep(); } else if (S.W) { S.W.done = true; S.sec_.fin = true; } else phaseDone(); };    /* QA */
  M.qa = { addInt: addInt, banner: banner, alerta: alerta, use: useBtn, sub: sub, radio: radio, feed: feed_, obj: objetivo, boss: function () { bossBar2({}); }, S: S };    /* QA: dispara los elementos del HUD a mano (capturas y pruebas de superposición) */
  M._api = { addUnit: addUnit, aoe: aoe, hurt: hurtU, kill: killUnit, U: U, get S() { return S; }, groundY: groundY, later: later, alerta: alerta, feed: feed_, radio: radio, banner: banner, hitP: function (d) { try { hitP(d); } catch (e) { } }, tracer: tracer, sub: sub, objetivo: objetivo, PT: PT, live: liveUnits, los: los, addInt: addInt, DK: DK };
  M._S = function () { return S; }; M._U = function () { return U; }; M._PH = PH; M._hurt = hurtU; M._spawnDragon = spawnDragon; M._place = place;

  /* ====================================================================================================
     ARRANQUE
     ==================================================================================================== */
  var RUN = 0, started = false;
  function freshStats() { return { bajas: 0, bajasJug: 0, cabezas: 0, aliadosMuertos: 0, disparos: 0, aciertos: 0, dragones: 0, muertes: 0, secundarios: 0, oleadas: 0, flota: 0 }; }
  M.start = function (cp, respawn) {
    banQ.length = 0;
    cp = cp || 'muralla'; if (IDX[cp] === undefined) cp = 'muralla'; var idx = IDX[cp];
    addLines(); started = true;
    var prev = S; S = { runId: ++RUN, ints: [], boats: [], misc: prev && prev.misc || [], atk: 0 };
    if (respawn && M.snap) { M.stats = JSON.parse(JSON.stringify(M.snap)); M.stats.muertes = (M.stats.muertes || 0) + 1; M.docs = (M.snapDocs || []).slice(); }
    else { M.stats = freshStats(); M.docs = []; M.t = 0; M.apoyoBarbara = false; M.snap = null; }
    S.stats = M.stats; M.running = true;
    try { level = 23; clearStage(); } catch (e) { }
    try { WC.x = 0; WC.z = 0; WC.r = 840; if (typeof mobs !== 'undefined') mobs.length = 0; } catch (e) { }
    try {
      Object.assign(P.weapons.rifle, SM.ARMAS.rifle); Object.assign(P.weapons.revolver, SM.ARMAS.revolver); Object.assign(P.weapons.smg, { mag: 0, reserve: 0 });
      P.cur = 'rifle'; P.hp = 100; P.pzf = 0; P.pzfOn = false; P.rel = 0; P.reloading = null; P.mg = false; if (!respawn || P.grenades < SM.ARMAS.granadas) P.grenades = SM.ARMAS.granadas;
      fpv = true; playing = true; var tc = $s('tc'); if (tc) tc.style.display = 'block'; P.g.visible = false; var md = $s('menu'); if (md) md.style.display = 'none'; var fd = $s('fade12'); if (fd) fd.style.opacity = 0;
      cam.fov = 70; cam.far = 1500; cam.updateProjectionMatrix();
    } catch (e) { }
    try { if (typeof ambStart === 'function') ambStart(); } catch (e) { }
    nbUI(); var nb = $s('smNbBtn'); if (nb) nb.style.display = 'block'; fade(0, 0.5); tracerInit(); cineUI(); installCineKeys();
    cleanupUnits();
    worldInit(); wireDragons();
    S.dying = false; S.finished = false; S.fi = idx;
    enterPhase(idx, { cont: false }); SM.emit('start', { cp: cp });
  };
  function cleanupUnits() { try { if (SM.CAB) SM.CAB.reset(); } catch (e) { } try { if (SM.ZAR) SM.ZAR.clear(); } catch (e) { } try { if (SM.AS) SM.AS.clear(); } catch (e) { } U.forEach(function (u) { scene.remove(u.g); }); U.length = 0; CORPSES.length = 0; try { if (SM.DR) SM.DR.clear(); if (SM.CN) SM.CN.reset(); } catch (e) { } dismountMG(); endCineSilent(); var bb = $s('bb'); if (bb) bb.style.display = 'none'; var en = $s('smEnd'); if (en) en.remove(); }
  function endCineSilent() { cineSt.on = false; cineSt.onEnd = null; var c = $s('smCine'); if (c) c.style.display = 'none'; }

  /* ====================================================================================================
     ENTRADA [E] · ganchos del motor
     ==================================================================================================== */
  function onE() {
    if (SM.CN && SM.CN.mounted) { SM.CN.dismount(); return; }
    try { if (SM.CAB && SM.CAB.useE()) return; } catch (e) { }
    try { if (P.mg || (typeof nearMG === 'function' && nearMG())) { toggleMG(); mgState(); return; } } catch (e) { }
    if (S.lift || cineSt.on && false) return;
    var c = S.ctx; if (!c) { sub('No hay nada para usar acá.', 1.2); return; }
    if (c.hold) { if ('ontouchstart' in window) S.eLatch = true; return; }
    runInt(c);
  }
  var vmDone = false;
  function vm23(dt) {
    if (typeof vmUpd13 !== 'function' || typeof VM13 === 'undefined') return;
    if (S.mount || (SM.CN && SM.CN.mounted)) { if (VM13.scene) VM13.scene.visible = false; return; } else if (VM13.scene && VM13.scene.visible === false) VM13.scene.visible = true;
    if (!VM13.scene && typeof vmInit13 === 'function') { try { vmInit13(); } catch (e) { return; } }
    var lv = level, on0 = typeof N18 !== 'undefined' ? N18.on : false, pal = typeof VM32 !== 'undefined' && VM32.pal ? VM32.pal : null, p18 = pal ? pal[18] : null, b18 = pal && pal.bay ? pal.bay[18] : undefined;
    try { level = 18; if (typeof N18 !== 'undefined') N18.on = true; if (pal) { pal[18] = pal[23]; if (pal.bay) pal.bay[18] = false; } vmUpd13(dt); }
    catch (e) { } finally { level = lv; if (typeof N18 !== 'undefined') N18.on = on0; if (pal) { pal[18] = p18; if (pal.bay) pal.bay[18] = b18; } }
  }
  function drawMapExtra() {
    try {
      var c = $s('mm27'); if (!c || c.style.display === 'none') return; var x = c.getContext('2d'), C = 150, RA = 45, s = C / RA, p = pp(), rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      x.setTransform(1, 0, 0, 1, 0, 0);
      function mk(wx, wz) { var dx = wx - p.x, dz = wz - p.z; return [C + (dx * rx + dz * rz) * s, C - (dx * fx + dz * fz) * s]; }
      x.fillStyle = '#e03a2a'; for (var i = 0; i < U.length; i++) { var u = U[i]; if (u.dead || u.fac !== 'zh') continue; var q = u.g.position, dx = q.x - p.x, dz = q.z - p.z; if (dx * dx + dz * dz > RA * RA) continue; var m = mk(q.x, q.z); x.beginPath(); x.arc(m[0], m[1], u.boss ? 8 : 5, 0, 6.283); x.fill(); }
      if (SM.DR) { x.fillStyle = '#ffa030'; SM.DR.list.forEach(function (d) { if (d.muerto) return; var q = d.root.position, dx = q.x - p.x, dz = q.z - p.z, dd = Math.hypot(dx, dz); if (dd > 400) return; var m = mk(p.x + dx / dd * Math.min(dd, RA - 6), p.z + dz / dd * Math.min(dd, RA - 6)); x.beginPath(); x.moveTo(m[0], m[1] - 8); x.lineTo(m[0] + 7, m[1]); x.lineTo(m[0], m[1] + 8); x.lineTo(m[0] - 7, m[1]); x.closePath(); x.fill(); }); }
    } catch (e) { }
  }
  function installHooks() {
    if (window.__smHooks) return; window.__smHooks = 1;
    var _upd = window.update;
    window.update = function (dt) {
      _upd(dt);
      if (level === 23 && M.running && playing) {
        var d = Math.min(dt || 0.016, 0.05);
        try { fpv = true; var y = P.g.position.y, mgAbs = P.mg && typeof curMG !== 'undefined' && curMG && curMG.mg50;   /* la MG 08 (mg08_v50) ya deja la cámara en coordenadas del mundo */
          if (!mgAbs && (y > 0.01 || S.lift)) cam.position.y += y; if (SM.CAB && SM.CAB.riding) cam.position.y += 1.15; } catch (e) { }
        try { M.tick(d); } catch (e) { console.warn('[SM.M] tick', e); } try { vm23(d); } catch (e2) { }
      }
    };
    try { if (typeof VM32 !== 'undefined' && VM32.pal) { VM32.pal[23] = { gl: 0x2a1e14, sl: 0x3f524a }; VM32.pal.bay = VM32.pal.bay || {}; } } catch (e) { }
    if (typeof rend !== 'undefined' && !rend._sm23) {
      var _rr = rend.render.bind(rend);
      rend.render = function (sc, c) { _rr.apply(null, arguments); if (sc === scene && level === 23 && M.running && typeof VM13 !== 'undefined' && VM13.on && VM13.scene && VM13.scene.visible !== false && !S.mount) { VM13.cam.aspect = cam.aspect; VM13.cam.updateProjectionMatrix(); var ac_ = rend.autoClear; rend.autoClear = false; rend.clearDepth(); _rr(VM13.scene, VM13.cam); rend.autoClear = ac_; } };
      rend._sm23 = 1;
    }
    var _rs = window.resolve; window.resolve = function (p, r, py) { if (py === undefined && level === 23 && p && typeof p.y === 'number' && isFinite(p.y)) py = p.y; return _rs(p, r, py); };
    try { var _fa = window.floorAt; window.floorAt = function (q) { var f = _fa(q); if (level === 23 && M.running && W()) { try { var g = SM.W.groundY(q.x, q.z); if (typeof g === 'number' && g > f && q.y > g - 2.5) return g; } catch (e) { } } return f; }; } catch (e) { }
    var _end = window.end; window.end = function (w) { if (level === 23 && M.running) { if (!w && !S.dying) { P.hp = Math.min(P.hp, 0); } return; } return _end.apply(this, arguments); };
    var _sw = window.swap; window.swap = function () {
      if (level === 23 && M.running && playing) { if (S.mount || (SM.CN && SM.CN.mounted) || P.roll > 0) return; var AR = ['rifle', 'revolver']; P.cur = AR[(AR.indexOf(P.cur) + 1) % AR.length]; P.rel = 0; P.reloading = null; sub(P.weapons[P.cur].n + ' · cargador de ' + P.weapons[P.cur].max, 1.4); return; } return _sw.apply(this, arguments);
    };
    var _fire = window.fire; window.fire = function () {
      if (level === 23 && M.running) { if (P.mg) return _fire.apply(this, arguments); if (S.mount || (SM.CN && SM.CN.mounted) || S.lift) return; var w = P.weapons[P.cur], m0 = w ? w.mag : 0; var r = _fire.apply(this, arguments); if (w && w.mag < m0) S.stats.disparos++; return r; } return _fire.apply(this, arguments);
    };
    /* el «espectáculo del cielo» del menú (dragón perseguido por dos aviones, girando sobre el origen) quedaba volando sobre
       la fortaleza durante la misión: en el nivel 23 se oculta y no se actualiza (los dragones y aviones de verdad son SM.DR y sm_asedio) */
    var _sky = window.skyUpdate; if (typeof _sky === 'function') window.skyUpdate = function (dt) {
      if (level === 23 && M.running) { try { if (typeof SHOW !== 'undefined') SHOW.forEach(function (o) { o.d.visible = false; o.ps.forEach(function (q) { q.visible = false; }); }); } catch (e) { } return; }
      try { if (typeof SHOW !== 'undefined') SHOW.forEach(function (o) { o.ps.forEach(function (q) { q.visible = true; }); }); } catch (e) { }
      return _sky.apply(this, arguments);
    };
    var _int = window.interact; window.interact = function () { if (level === 23 && M.running) { onE(); return; } return _int.apply(this, arguments); };
    var _bm = window.boom; if (_bm) window.boom = function (pos) { var r = _bm.apply(this, arguments); if (level === 23 && M.running && pos) { try { aoe(pos.x, pos.z, 7.5, 130, 'zh', 'jugador'); if (SM.DR) SM.DR.splash(pos.x, pos.y, pos.z, 9, 110, 'jugador'); } catch (e) { } } return r; };
    /* balas del jugador contra los soldados de esta misión */
    try {
      var _v9 = v9Hit;
      v9Hit = function (b) {
        if (level === 23 && M.running && !b.by) {
          var pos = b.m.position, pr = b._smp; if (!pr) pr = b._smp = new T3.Vector3().copy(pos).addScaledVector(b.v, -0.017);
          var ax = pr.x, az = pr.z, ay = pr.y, bx = pos.x, bz = pos.z, by = pos.y, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
          for (var i = 0; i < U.length; i++) {
            var u = U[i]; if (u.dead || u.fac !== 'zh') continue; /* sin fuego amigo: la bala pasa entre los propios */ var q = u.g.position, sc = (u.g.scale.y || 1);
            var t = L2 > 1e-6 ? clamp(((q.x - ax) * dx + (q.z - az) * dz) / L2, 0, 1) : 0, cx = ax + dx * t, cz = az + dz * t, cy = ay + (by - ay) * t;
            if (hyp(cx - q.x, cz - q.z) < 0.55 * sc * (u.hasHorse ? 1.4 : 1) && cy > q.y - 0.1 && cy < q.y + (u.hasHorse ? 3.3 : 1.95 * sc)) {
              var head = cy > q.y + 1.55 * sc; hurtU(u, b.dmg * (head ? 2.2 : 1), 'jugador', head); S.stats.aciertos++;
              var cr = $s('cr'); if (cr) { cr.classList.add(head ? 'head' : 'hit'); setTimeout(function () { cr.classList.remove('hit', 'head'); }, 120); }
              try { burst(cx, cy, cz, 0xaa2018, 3, 0.25, 3); } catch (e) { } return true;
            }
          }
          pr.copy(pos);
        }
        return _v9(b);
      };
    } catch (e) { console.warn('[SM.M] sin v9Hit', e); }
    if (typeof mm27 === 'function' && !mm27._sm) {
      var _m = mm27, wr = function (dt) {
        if (level !== 23 || !M.running) return _m.apply(this, arguments);
        var lv = level, sq = L13.sq, ld = L13.loud, list = []; for (var i = 0; i < U.length; i++) { var u = U[i]; if (!u.dead && u.fac === 'arg' && !u.noCount) { if (!u._sq) u._sq = { on: true, g: u.g }; list.push(u._sq); } }
        level = 13; L13.sq = list; L13.loud = false;
        try { var r = _m.apply(this, arguments); } finally { level = lv; L13.sq = sq; L13.loud = ld; }
        if (!cineSt.on) drawMapExtra(); return r;
      }; wr._sm = 1; wr._vgai = _m._vgai; mm27 = wr;
    }
    addEventListener('keydown', function (e) {
      if (level !== 23 || !M.running) return;
      if (e.code === 'KeyN') toggleNb(); if (e.code === 'KeyE') S.eDown = true;
      if (e.code === 'KeyV') { try { fpv = true; } catch (x) { } }
    });
    addEventListener('keyup', function (e) { if (e.code === 'KeyE') S.eDown = false; });
  }

  /* ---------- menú: opción de nivel 23 y botón de entrada ---------- */
  function installMenu() {
    var lvs = $s('lvsel'); if (!lvs || $s('opt_sm_23')) return !!lvs;
    lvs.insertAdjacentHTML('beforeend', '<option id="opt_sm_23" value="23">XXIII · El Último Bastión de Sarmiento (1899 E. H.)</option>');
    var lab = document.createElement('label'); lab.id = 'cp23l'; lab.style.display = 'none';
    lab.innerHTML = 'PUNTO DE CONTROL SARMIENTO <select id="cp23" style="background:#27384d;color:#e8eef2;padding:10px;border:1px solid #9ab0c0">' + SM.CPS.map(function (c, i) { return '<option value="' + c.id + '">' + c.n + (i ? '' : ' (misión completa)') + '</option>'; }).join('') + '</select>';
    var cm = $s('cmCP'); if (cm) cm.appendChild(lab); else lvs.parentElement.insertAdjacentElement('afterend', lab);
    var sync = function () { lab.style.display = lvs.value === '23' ? '' : 'none'; }; lvs.addEventListener('change', sync); sync();
    var go = $s('go'); if (go && !go._sm) {
      var _go = go.onclick;
      go.onclick = function () {
        if (lvs.value !== '23') return _go ? _go.apply(this, arguments) : undefined;
        try { difficulty = $s('difficulty') ? $s('difficulty').value : 'normal'; ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); if (typeof startMusic === 'function') startMusic(); } catch (e) { }
        window.startLevel23(($s('cp23') || {}).value || 'muralla');
        try { if (rend && rend.domElement) rend.domElement.requestPointerLock(); } catch (e) { }
      }; go._sm = 1;
    }
    return true;
  }
  window.startLevel23 = function (cp) { installHooks(); M.start(cp || 'muralla'); };
  var nTry = 0, ivm = setInterval(function () { if (installMenu() || ++nTry > 80) clearInterval(ivm); }, 250);
  installHooks();
  console.info('[SM] sm_mision listo. W=' + !!SM.W + ' TR=' + !!SM.TR + ' DR=' + !!SM.DR + ' CN=' + !!SM.CN);
})();
