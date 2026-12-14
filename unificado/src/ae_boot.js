/* AE_BOOT · arranque de un modo dentro de su página (lo incluye cada HTML de modo, al principio del <body>).
   1) Muestra enseguida la PANTALLA DE CARGA estilo CoD1 (mapa del atlas 1922 con marcador/flecha, título, fecha E. H.,
      lugar, facción y briefing con máquina de escribir).
   2) El build inserta AE.sp(i,n) tras cada script del motor (progreso real de la carga de código) y AE.engineLoaded() al final.
   3) engineLoaded(): el motor ya está en memoria -> elige el nivel (#lvsel + #go, el mismo camino que el menú viejo, sin mostrarlo),
      con el juego en pausa (AE_HOLD) construye la escena, compila los sombreadores (renderer.compile), sube geometrías y
      texturas a la GPU (render de calentamiento), decodifica el audio (manifiesto + voces) y recién entonces muestra «CONTINUAR».
   4) Al terminar una misión o salir (Pausa -> Menú principal) vuelve al launcher (index.html).
   Parámetros: ?m=<id de misión>&cfg=<json>&auto=1 (auto=1: sin botón, para pruebas). */
(function () {
  'use strict';
  if (window.AE) return;
  var Q = new URLSearchParams(location.search);
  var mid = Q.get('m'), cfg = {};
  try { cfg = JSON.parse(Q.get('cfg') || '{}') || {}; } catch (e) { cfg = {}; }
  var D = window.AE_DATA || { misiones: {}, mapas: {} };
  var mis = D.misiones[mid];
  /* sin ?m=: la página se comporta como el HTML viejo del modo (menú del códice, para pruebas y recorridos); no hay pantalla de carga */
  if (!mis) { window.AE = { off: true, sp: function () { }, engineLoaded: function () { }, prog: function () { }, exit: function () { location.href = 'index.html'; } }; return; }
  window.AE_HOLD = true;
  var AE = window.AE = { mid: mid, mis: mis, cfg: cfg, auto: Q.get('auto') === '1', pct: 0, stage: '', ready: false, started: false, done: false, err: null, t0: performance.now(), log: [] };
  function L(s) { AE.log.push(((performance.now() - AE.t0) / 1000).toFixed(2) + ' ' + s); }
  /* aviso de errores en pantalla (sobre todo para el APK, donde no hay consola): toque para cerrar; máximo 4 */
  (function () {
    var box = null, n = 0, vistos = {};
    function show(msg) {
      try {
        if (n >= 4 || vistos[msg]) return; vistos[msg] = 1; n++; AE.errs = (AE.errs || []).concat(msg);
        if (!document.body) return;
        if (!box) { box = document.createElement('div'); box.id = 'aeErr'; box.style.cssText = 'position:fixed;left:6px;bottom:6px;max-width:70vw;z-index:2147483646;background:rgba(60,8,8,.88);color:#ffd9c8;font:11px/1.35 monospace;padding:6px 8px;border:1px solid #c44;border-radius:4px;white-space:pre-wrap;word-break:break-word;pointer-events:auto'; box.onclick = function () { box.remove(); box = null; }; document.body.appendChild(box); }
        box.textContent += (box.textContent ? '\n' : '⚠ Error (tocá para cerrar; mandá captura):\n') + msg.slice(0, 220);
      } catch (e) { }
    }
    window.addEventListener('error', function (ev) { if (!ev || ev.target && ev.target !== window) return; var f = (ev.filename || '').split('/').pop(); show((ev.message || 'error') + (f ? ' @ ' + f + ':' + ev.lineno : '')); });
    window.addEventListener('unhandledrejection', function (ev) { var r = ev && ev.reason; var m = r && (r.message || String(r)) || ''; if (/fetch|Failed to fetch|NetworkError|11434|api\/glb/i.test(m)) return; show('promesa: ' + m); });
  })();
  try { AE_SAVE.pull(); AE_SAVE.apply(); } catch (e) { } /* pull: conserva lo cambiado dentro del juego; apply: opciones globales -> claves del motor */
  try { AE_SAVE.last(mid); } catch (e) { }

  /* ---------------------------------------------------------------- estilos y DOM */
  var css = '#aeLoad{position:fixed;inset:0;z-index:2147483000;background:#0d0b08 radial-gradient(ellipse at 50% 40%,#2b2418 0,#0d0b08 75%);color:#e9dcb5;font-family:"Courier New",Courier,monospace;display:flex;flex-direction:column;padding:2.2vh 2.6vw;box-sizing:border-box;overflow:hidden;user-select:none}' +
    '#aeLoad *{box-sizing:border-box}#aeLoad .al-head{display:flex;align-items:flex-end;justify-content:space-between;border-bottom:2px solid #8a7440;padding-bottom:1vh;margin-bottom:1.6vh}' +
    '#aeLoad .al-op{font-size:clamp(9px,1.6vh,15px);letter-spacing:.45em;color:#b39a58}#aeLoad h1{margin:.2vh 0 0;font:700 clamp(18px,5.2vh,46px)/1.02 Georgia,"Times New Roman",serif;letter-spacing:.06em;color:#f3e6c0;text-transform:uppercase;text-shadow:0 2px 0 #000}' +
    '#aeLoad .al-sec{font-size:clamp(9px,1.5vh,14px);letter-spacing:.3em;color:#9a2a22;border:2px solid #9a2a22;padding:.4vh 1vw;transform:rotate(-3deg);white-space:nowrap}' +
    '#aeLoad .al-main{flex:1;min-height:0;display:grid;grid-template-columns:1.18fr 1fr;gap:2.4vw}' +
    '#aeLoad .al-map{position:relative;min-height:0;border:3px solid #4a3d22;background:#14110b;box-shadow:0 0 0 1px #8a7440,0 1vh 3vh #000}' +
    '#aeLoad canvas{position:absolute!important;left:0!important;top:0!important;right:auto!important;bottom:auto!important;width:100%!important;height:100%!important;display:block;z-index:0}#aeLoad .al-cap{position:absolute;left:0;right:0;bottom:0;padding:.7vh 1vw;background:linear-gradient(0deg,rgba(8,6,3,.9),rgba(8,6,3,0));font-size:clamp(9px,1.5vh,14px);letter-spacing:.25em;color:#cdb877}' +
    '#aeLoad .al-side{display:flex;flex-direction:column;min-height:0;min-width:0}' +
    '#aeLoad .al-info{display:grid;grid-template-columns:auto 1fr;gap:.5vh 1vw;font-size:clamp(10px,1.9vh,17px);margin-bottom:1.6vh;line-height:1.25}#aeLoad .al-info b{color:#b39a58;letter-spacing:.2em;font-weight:400}#aeLoad .al-info span{color:#f3e6c0}' +
    '#aeLoad .al-brief{flex:1;min-height:0;overflow:hidden;background:rgba(233,220,181,.07);border-left:3px solid #8a7440;padding:1.4vh 1.2vw;font-size:clamp(11px,2.15vh,19px);line-height:1.42;color:#e9dcb5;position:relative}' +
    '#aeLoad .al-brief h2{margin:0 0 1vh;font:400 clamp(9px,1.5vh,14px)/1 "Courier New",monospace;letter-spacing:.35em;color:#b39a58}#aeLoad .al-brief p{margin:0 0 1.1vh}' +
    '#aeLoad .al-cur{display:inline-block;width:.55em;height:1em;background:#e9dcb5;vertical-align:-.12em;animation:alBl 1s steps(2) infinite}@keyframes alBl{50%{opacity:0}}' +
    '#aeLoad .al-foot{display:flex;align-items:center;gap:2vw;margin-top:1.8vh}#aeLoad .al-bar{flex:1;height:clamp(14px,3.2vh,28px);border:2px solid #8a7440;background:#0c0a06;position:relative;overflow:hidden}' +
    '#aeLoad .al-bar i{position:absolute;left:0;top:0;bottom:0;width:0;background:repeating-linear-gradient(90deg,#b8962f 0 10px,#8d7220 10px 12px);transition:width .25s}' +
    '#aeLoad .al-bar span{position:absolute;left:1vw;top:50%;transform:translateY(-50%);font-size:clamp(9px,1.6vh,14px);letter-spacing:.15em;color:#fff;text-shadow:0 1px 2px #000,0 0 4px #000;white-space:nowrap}' +
    '#aeLoad .al-go{font:700 clamp(12px,2.6vh,22px) Georgia,serif;letter-spacing:.25em;padding:1vh 2.4vw;background:#c9a24a;color:#14100a;border:0;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .4s}' +
    '#aeLoad .al-go.on{opacity:1;pointer-events:auto;animation:alPu 1.2s ease-in-out infinite}@keyframes alPu{50%{background:#f1cd6e}}' +
    '#aeLoad .al-esc{position:absolute;right:2.6vw;top:1vh;font-size:clamp(9px,1.4vh,13px);color:#8a7440;cursor:pointer;letter-spacing:.2em}' +
    '@media (max-width:700px) and (orientation:portrait){#aeLoad .al-main{grid-template-columns:1fr;grid-template-rows:34% 1fr}}';
  var st = document.createElement('style'); st.id = 'aeCss'; st.textContent = css; document.head.appendChild(st);
  var el = document.createElement('div'); el.id = 'aeLoad';
  var voz = mis.voz === 'okrim' ? (mis.acto === '0' ? 'MEMORIAS DE OKRIM' : 'DE LA LIBRETA DE OKRIM') : 'PARTE DE OPERACIONES';
  var op = mis.acto === '0' ? 'MEMORIAS DE OKRIM · LA EXPEDICIÓN DEL KARANWA' : mis.acto === 'ops' ? 'OPERACIÓN LIBRE' : 'AETHRION 1922 · ' + (mis.faccion || '').split('·')[0].toUpperCase();
  el.innerHTML = '<div class="al-head"><div><div class="al-op"></div><h1></h1></div><div class="al-sec">CONFIDENCIAL</div></div>' +
    '<div class="al-main"><div class="al-map"><canvas id="alMap" width="760" height="560"></canvas><div class="al-cap"></div></div>' +
    '<div class="al-side"><div class="al-info"><b>FECHA</b><span class="f"></span><b>LUGAR</b><span class="l"></span><b>FACCIÓN</b><span class="x"></span></div>' +
    '<div class="al-brief"><h2></h2><div class="tx"></div></div></div></div>' +
    '<div class="al-foot"><div class="al-bar"><i></i><span>Preparando…</span></div><button class="al-go" type="button">CONTINUAR</button></div><div class="al-esc">[ESC] VOLVER AL MENÚ</div>';
  el.querySelector('.al-op').textContent = op; el.querySelector('h1').textContent = mis.titulo;
  el.querySelector('.f').textContent = mis.fecha || ''; el.querySelector('.l').textContent = mis.lugar || ''; el.querySelector('.x').textContent = mis.faccion || '';
  el.querySelector('.al-brief h2').textContent = voz; el.querySelector('.al-cap').textContent = (mis.lugar || '').split('·')[0].toUpperCase() + ' · ATLAS MILITAR 1922';
  (document.body || document.documentElement).appendChild(el);
  var bar = el.querySelector('.al-bar i'), barT = el.querySelector('.al-bar span'), goB = el.querySelector('.al-go');
  el.querySelector('.al-esc').onclick = function () { AE.exit(); };

  /* ---------------------------------------------------------------- mapa (recorte del atlas con marcador y flecha) */
  var cv = el.querySelector('#alMap'), cx = cv.getContext('2d'), img = new Image(), imgOK = false, mp = mis.mapa || { x: 384, y: 680 };
  var AT = (D.mapas && D.mapas.atlas) || { archivo: 'assets/mapas/aethrion_atlas_militar_1922.jpg', ancho: 768, alto: 1364 };
  img.onload = function () { imgOK = true; }; img.src = AT.archivo;
  var tM0 = performance.now(), RW = 250; /* ancho de la ventana final en px del atlas */
  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3); }
  function drawMap(now) {
    if (!el.parentNode) return;
    var W = cv.width, H = cv.height, k = ease((now - tM0) / 3600);
    var tx = (mp.x2 != null ? (mp.x + mp.x2) / 2 : mp.x), ty = (mp.y2 != null ? (mp.y + mp.y2) / 2 : mp.y);
    var rw = AT.ancho * (1 - k) + (RW + (mp.x2 != null ? Math.abs(mp.x2 - mp.x) * 1.6 : 0)) * k, rh = rw * H / W;
    var sx = Math.max(0, Math.min(AT.ancho - rw, (AT.ancho / 2) * (1 - k) + tx * k - rw / 2)), sy = Math.max(0, Math.min(AT.alto - rh, (AT.alto / 2) * (1 - k) + ty * k - rh / 2));
    cx.fillStyle = '#14110b'; cx.fillRect(0, 0, W, H);
    if (imgOK) {
      cx.save(); cx.filter = 'sepia(.55) contrast(1.05) brightness(.92)'; cx.drawImage(img, sx, sy, rw, rh, 0, 0, W, H); cx.restore();
    }
    /* cuadrícula de operaciones */
    cx.strokeStyle = 'rgba(40,30,10,.28)'; cx.lineWidth = 1; var g = W / 8;
    for (var i = 1; i < 8; i++) { cx.beginPath(); cx.moveTo(i * g, 0); cx.lineTo(i * g, H); cx.stroke(); }
    for (var j = 1; j < 6; j++) { cx.beginPath(); cx.moveTo(0, j * g); cx.lineTo(W, j * g); cx.stroke(); }
    var s = W / rw, X = (mp.x - sx) * s, Y = (mp.y - sy) * s;
    if (mp.x2 != null) { /* flecha de avance */
      var X2 = (mp.x2 - sx) * s, Y2 = (mp.y2 - sy) * s, p = Math.min(1, Math.max(0, ((now - tM0) / 1000 - 2.2) / 1.6)), ex = X + (X2 - X) * p, ey = Y + (Y2 - Y) * p;
      cx.strokeStyle = '#a3241c'; cx.lineWidth = 5; cx.setLineDash([16, 10]); cx.lineDashOffset = -now / 40; cx.beginPath(); cx.moveTo(X, Y); cx.lineTo(ex, ey); cx.stroke(); cx.setLineDash([]);
      var a = Math.atan2(Y2 - Y, X2 - X); cx.fillStyle = '#a3241c'; cx.beginPath(); cx.moveTo(ex, ey); cx.lineTo(ex - 26 * Math.cos(a - .4), ey - 26 * Math.sin(a - .4)); cx.lineTo(ex - 26 * Math.cos(a + .4), ey - 26 * Math.sin(a + .4)); cx.fill();
    }
    var pul = 1 + .18 * Math.sin(now / 260);
    cx.strokeStyle = 'rgba(163,36,28,.85)'; cx.lineWidth = 4; cx.beginPath(); cx.arc(X, Y, 30 * pul * Math.min(1, .35 + k), 0, 7); cx.stroke();
    cx.fillStyle = '#c5271d'; cx.beginPath(); cx.arc(X, Y, 9, 0, 7); cx.fill(); cx.strokeStyle = '#1a0a06'; cx.lineWidth = 2; cx.beginPath(); cx.arc(X, Y, 9, 0, 7); cx.stroke();
    /* viñeta y grano */
    var vg = cx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .85); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.65)'); cx.fillStyle = vg; cx.fillRect(0, 0, W, H);
    requestAnimationFrame(drawMap);
  }
  requestAnimationFrame(drawMap);

  /* ---------------------------------------------------------------- máquina de escribir */
  var txEl = el.querySelector('.tx'), full = (mis.texto || []).slice(), pi = 0, ci = 0, cur = null, typed = false, curP = null;
  if (mis.voz === 'okrim') full.push('— Okrim');
  function typeStep() {
    if (typed || !el.parentNode) return;
    if (!curP) { if (pi >= full.length) { typed = true; if (cur) cur.remove(); return; } curP = document.createElement('p'); txEl.appendChild(curP); if (!cur) { cur = document.createElement('span'); cur.className = 'al-cur'; } ci = 0; }
    var s = full[pi], n = Math.min(s.length, ci + 2 + (Math.random() * 2 | 0));
    curP.textContent = s.slice(0, n); curP.appendChild(cur); ci = n;
    if (ci >= s.length) { pi++; curP = null; setTimeout(typeStep, 380); } else setTimeout(typeStep, 22 + (/[.,;:]/.test(s.charAt(ci - 1)) ? 140 : 0));
  }
  setTimeout(typeStep, 600);
  function finishTyping() { if (typed) return; typed = true; txEl.innerHTML = ''; full.forEach(function (s) { var p = document.createElement('p'); p.textContent = s; txEl.appendChild(p); }); }
  el.querySelector('.al-brief').onclick = finishTyping;

  /* ---------------------------------------------------------------- progreso */
  AE.prog = function (label, pct) { if (pct > AE.pct) AE.pct = pct; if (label) AE.stage = label; bar.style.width = Math.min(100, AE.pct) + '%'; barT.textContent = (AE.stage || '') + '  ' + Math.round(Math.min(100, AE.pct)) + '%'; L(AE.stage + ' ' + Math.round(AE.pct)); };
  AE.sp = function (i, n) { AE.prog('Cargando el motor (' + i + '/' + n + ')', 3 + 32 * i / n); };
  AE.prog('Cargando el motor', 3);

  /* ---------------------------------------------------------------- salir / volver al launcher */
  AE.exit = function () { try { AE_SAVE.pull(); } catch (e) { } try { AE_HOLD = false; } catch (e) { } location.href = 'index.html?r=' + encodeURIComponent(mid); };

  /* ---------------------------------------------------------------- utilidades */
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function frame() { return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); }
  function until(fn, ms, step) { return new Promise(function (res) { var t = 0; (function k() { var ok = false; try { ok = fn(); } catch (e) { } if (ok || t >= ms) return res(!!ok); t += step || 100; setTimeout(k, step || 100); })(); }); }
  function loadScript(src) { return new Promise(function (ok) { var s = document.createElement('script'); s.src = src; s.onload = function () { ok(true); }; s.onerror = function () { ok(false); }; document.body.appendChild(s); }); }
  function $(i) { return document.getElementById(i); }
  function g(name) { try { return (0, eval)('typeof ' + name + '!=="undefined"?' + name + ':undefined'); } catch (e) { return undefined; } }

  /* ---------------------------------------------------------------- elegir y arrancar el nivel (camino del menú viejo) */
  function launch() {
    var lv = String(mis.nivel), m = mis.modo;
    if (m === 'blacksky' || m === 'auferstehung') { if (window.BSM && BSM.start) { BSM.start({ n: +(cfg.n || 16), diff: cfg.diff || 'normal', map: +cfg.map === 18 ? 18 : 21, aufer: m === 'auferstehung' }); return true; } throw new Error('Black Sky no está cargado'); }
    if (m === 'battlefield') {
      var pend = null; try { pend = sessionStorage.getItem('cq50'); } catch (e) { }
      if (pend) return true; /* CQ50 se relanza solo tras su propia recarga */
      var c = Object.assign({ map: 17, faction: 'volkskaya', cls: 'assault', spawn: 'base', size: 8 }, cfg);
      if (!window.CQ50) throw new Error('Battlefield no está cargado');
      CQ50.launch(c); return true;
    }
    var sel = $('lvsel'); if (!sel) throw new Error('sin selector de nivel');
    if (!sel.querySelector('option[value="' + lv + '"]')) { var o = document.createElement('option'); o.value = lv; o.textContent = 'Nivel ' + lv; sel.appendChild(o); }
    sel.value = lv; sel.dispatchEvent(new Event('change', { bubbles: true }));
    var cpS = $('cp' + lv) || (lv === '11' ? $('ex11') : null);
    if (cpS && cfg.cp != null && cpS.querySelector('option[value="' + cfg.cp + '"]')) cpS.value = String(cfg.cp);
    if (mis.opciones && mis.opciones.revolver) AE.revolver = true;
    var go = $('go'); if (!go) throw new Error('sin botón de inicio'); go.click(); return true;
  }
  function isStarted() {
    try { if (playing || intro) return true; } catch (e) { }
    try { if (window.BSM && BSM.on) return true; } catch (e) { }
    return false;
  }

  /* ---------------------------------------------------------------- precarga real */
  async function preload() {
    var S = AE.stats = { meshes: 0, geoms: 0, texs: 0, progs: 0, audio: 0, audioN: 0, voz: 0, vozN: 0, glb: 0 };
    /* 1. sombreadores */
    AE.prog('Compilando sombreadores', 52); await frame();
    try {
      var t = performance.now(); rend.compile(scene, cam); if (typeof pScene !== 'undefined') rend.compile(pScene, typeof pCam !== 'undefined' ? pCam : cam);
      L('compile ' + Math.round(performance.now() - t) + ' ms');
    } catch (e) { L('compile ERR ' + e.message); }
    AE.prog('Sombreadores compilados', 68); await frame();
    /* 2. geometrías y texturas a la GPU (dos pasadas de render con el juego en pausa) */
    AE.prog('Subiendo modelos y texturas a la GPU', 70);
    try { scene.traverse(function (o) { if (o.isMesh || o.isPoints || o.isLine) S.meshes++; }); } catch (e) { }
    try { draw(); await frame(); draw(); await frame(); var inf = rend.info; S.geoms = inf.memory.geometries; S.texs = inf.memory.textures; S.progs = inf.programs ? inf.programs.length : 0; } catch (e) { L('warm ERR ' + e.message); }
    AE.prog('Modelos y texturas listos (' + S.meshes + ' mallas)', 78);
    /* 3. modelos GLB declarados en el catálogo del motor */
    try {
      var A = window.AETH && AETH.v40 && AETH.v40.assets;
      if (A && A.catalogo) { var cat = A.catalogo().filter(function (a) { return a.disponible; }); for (var i = 0; i < cat.length; i++) { try { await A.cargar(cat[i].id); S.glb++; } catch (e) { } } }
    } catch (e) { }
    /* 3b. armas de Veyrn (V98, Sturm V22K, V-MG 19): tres GLB como archivos, arma de vista, clones para los soldados y subida a la GPU.
           Si no se pueden leer (file:// sin servidor) la misión sigue con las armas viejas, sin error. */
    if (mis.armasVeyrn && window.VEYRN_FP) {
      AE.prog('Cargando armas de Veyrn', 79);
      try {
        var rv = await Promise.race([VEYRN_FP.precargar(function (k, n, nom) { S.glb++; AE.prog('Armas de Veyrn: ' + nom + ' (' + k + '/' + n + ')', 79 + 1 * k / n); }), sleep(30000)]);
        L('armas Veyrn ' + JSON.stringify(rv || 'tiempo') + (VEYRN_FP.err ? ' ERR ' + VEYRN_FP.err : ''));
      } catch (e) { L('armas Veyrn ERR ' + e.message); }
    }
    /* 4. audio del motor (manifiesto de clips procesados) */
    AE.prog('Decodificando audio', 80);
    try {
      if (!g('ac') && !window._vgaiAC) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) window._vgaiAC = new AC(); }
      if (window.AUDIO_VGAI && AUDIO_VGAI.preloadAll) {
        await Promise.race([AUDIO_VGAI.preloadAll(function (k, n) { S.audio = k; S.audioN = n; AE.prog('Decodificando audio (' + k + '/' + n + ')', 80 + 9 * k / n); }), sleep(25000)]);
      }
    } catch (e) { L('audio ERR ' + e.message); }
    /* 5. voces del modo y del nivel */
    try {
      if (window.VOZ40 && VOZ40.precargar) {
        var pre = (D.vozPrefijos && D.vozPrefijos[String(mis.nivel)]) || [], ids = VOZ40.idsArchivo(['koller', 'brenner', 'falk', 'varsk', 'civil'].concat(pre));
        S.vozN = ids.length;
        if (ids.length) await Promise.race([VOZ40.precargar(ids, function (k, n) { S.voz = k; AE.prog('Decodificando voces (' + k + '/' + n + ')', 89 + 10 * k / n); }), sleep(30000)]);
      }
    } catch (e) { L('voz ERR ' + e.message); }
  }

  /* ---------------------------------------------------------------- continuar */
  function ready() {
    AE.ready = true; AE.prog('Listo', 100);
    goB.classList.add('on');
    if (AE.auto) setTimeout(proceed, 50);
  }
  function proceed() {
    if (AE.done) return; AE.done = true;
    finishTyping();
    try { window.AE_HOLD = false; } catch (e) { }
    try { var a = g('ac'); if (a && a.resume) a.resume(); if (window._vgaiAC && _vgaiAC.resume) _vgaiAC.resume(); } catch (e) { }
    try { if (!('ontouchstart' in window) && !AE.auto && typeof rend !== 'undefined') rend.domElement.requestPointerLock(); } catch (e) { }
    try { if (typeof clock !== 'undefined') clock.getDelta(); } catch (e) { }
    el.style.transition = 'opacity .5s'; el.style.opacity = 0;
    setTimeout(function () { el.remove(); st.remove(); }, 550);
    if (AE.revolver) { var n = 0, iv = setInterval(function () { try { if (playing && level === 1) { P.cur = 'revolver'; P.rel = 0; P.reloading = null; clearInterval(iv); } } catch (e) { } if (++n > 240) clearInterval(iv); }, 250); }
    window.dispatchEvent(new Event('ae-started'));
  }
  goB.onclick = proceed;
  addEventListener('keydown', function (e) {
    if (!el.parentNode || AE.done) return;
    if (e.code === 'Escape') { e.stopImmediatePropagation(); AE.exit(); return; }
    if (AE.ready && (e.code === 'Enter' || e.code === 'Space')) { e.stopImmediatePropagation(); e.preventDefault(); proceed(); }
  }, true);

  /* ---------------------------------------------------------------- pantalla de fin / salida */
  var endEl = null;
  function showEnd(win) {
    if (endEl || !AE.started) return;
    var nx = null;
    if (win) { try { AE_SAVE.complete(mid); AE_SAVE.pull(); nx = AE_SAVE.next(); } catch (e) { } }
    var nm = nx && D.misiones[nx] && (mid in D.misiones) && mis.acto !== 'ops' ? D.misiones[nx] : null;
    endEl = document.createElement('div'); endEl.id = 'aeEnd';
    endEl.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147482000;display:flex;gap:14px;justify-content:center;align-items:center;flex-wrap:wrap;padding:14px;background:linear-gradient(0deg,rgba(6,4,2,.96),rgba(6,4,2,.75));border-top:2px solid #8a7440;font-family:Georgia,serif';
    var B = function (t, f, pri) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = 'font:700 16px Georgia,serif;letter-spacing:.12em;padding:10px 22px;border:0;cursor:pointer;background:' + (pri ? '#c9a24a;color:#14100a' : '#3a2e1a;color:#e9dcb5'); b.onclick = f; endEl.appendChild(b); };
    var lab = document.createElement('div'); lab.style.cssText = 'color:#e9dcb5;font-size:15px;letter-spacing:.1em;margin-right:10px'; lab.textContent = win ? 'MISIÓN CUMPLIDA' : 'MISIÓN TERMINADA'; endEl.appendChild(lab);
    if (nm) B('SIGUIENTE: ' + (nm.corto || nm.titulo).toUpperCase(), function () { try { AE_SAVE.pull(); } catch (e) { } location.href = (window.MODES && MODES.url ? MODES.url(nx) : 'index.html'); }, true);
    B('REINTENTAR', function () { location.reload(); }); B('MENÚ PRINCIPAL', function () { AE.exit(); }, !nm);
    var css2 = document.createElement('style'); css2.textContent = '#codL{display:none!important}'; document.head.appendChild(css2);
    document.body.appendChild(endEl);
  }
  function watchMenu() {
    setInterval(function () {
      if (!AE.started || !AE.done || endEl) return;
      var m = $('menu'); if (!m) return; var vis = getComputedStyle(m).display !== 'none';
      var play = false; try { play = !!playing; } catch (e) { }
      if (vis && !play) { AE._mv = (AE._mv || 0) + 1; if (AE._mv >= 3) showEnd(AE.win); } else AE._mv = 0;
    }, 500);
  }

  /* ---------------------------------------------------------------- engine listo */
  AE.engineLoaded = async function () {
    try {
      AE.prog('Motor cargado', 36);
      /* el motor no debe fallar por el bloqueo de puntero sin gesto */
      try { var P0 = Element.prototype.requestPointerLock; Element.prototype.requestPointerLock = function () { try { var r = P0.apply(this, arguments); if (r && r.catch) r.catch(function () { }); return r; } catch (e) { } }; } catch (e) { }
      /* «Menú principal» de la pausa vuelve al launcher (antes recargaba la página) */
      try { var pm = $('pmenu'); if (pm) pm.onclick = function () { AE.exit(); }; } catch (e) { }
      /* fin de misión */
      try {
        if (typeof end === 'function') { var _e = end; window.end = end = function (w) { var r = _e.apply(this, arguments); /* Battlefield y Black Sky consumen la muerte del jugador (reaparición) y tienen su propia pantalla final */ var own = false; try { own = !!((window.CQ50 && CQ50.on) || (window.BSM && BSM.on)); } catch (e) { } if (AE.started && AE.done && !own) { AE.win = !!w; if (w) { try { AE_SAVE.complete(mid); AE_SAVE.pull(); } catch (e) { } } setTimeout(function () { showEnd(!!w); }, 1600); } return r; }; }
      } catch (e) { }
      if (mis.opciones && mis.opciones.revolver) { await loadScript('js/nagant_data.js'); await loadScript('js/nagant_glb.js'); }
      /* esperar a que los módulos de nivel terminen de registrarse */
      var lv = String(mis.nivel);
      await until(function () { return $('go') && $('lvsel') && (mis.modo === 'battlefield' ? window.CQ50 : (mis.modo === 'blacksky' || mis.modo === 'auferstehung') ? window.BSM : $('lvsel').querySelector('option[value="' + lv + '"]') || lv < 9); }, 12000);
      await sleep(700);
      AE.prog('Preparando la misión', 40);
      if (!mis._noStart) {
        launch();
        var ok = await until(isStarted, 30000, 150);
        if (!ok) throw new Error('el nivel no arrancó');
      }
      AE.started = true;
      /* la escena ya existe: congelada (AE_HOLD) mientras se precarga */
      await sleep(300); AE.prog('Mundo construido', 50);
      await preload();
      watchMenu();
      ready();
    } catch (e) {
      AE.err = (e && e.stack) || String(e); L('ERROR ' + AE.err); try { console.error('[AE]', e); } catch (e2) { }
      barT.textContent = 'No se pudo iniciar: ' + (e && e.message || e); bar.style.background = '#6a1a14'; bar.style.width = '100%';
      goB.textContent = 'VOLVER AL MENÚ'; goB.classList.add('on'); goB.onclick = function () { AE.exit(); };
    }
  };
})();
