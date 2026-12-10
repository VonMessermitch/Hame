/* ===== dialog_v50 · DLG50 — cola única de diálogos (sin superposición) =====
   Todo lo que el juego dice por talk()/say()/story()/sayN13()/aiSay30()/feed() pasa por esta cola.
   - Carriles separados: SUBTÍTULO (#sub: voz de generales, oficiales, radio, aliados) y
     LUGAR/HORA/NARRACIÓN (#story, arriba, no compite con el subtítulo).
   - Prioridades crit > high > normal > low. Un mensaje nuevo nunca pisa al actual, salvo 'crit'
     (y 'high' puede cortar a uno 'low').
   - Duración = clip de voz VOZ40 (si existe) o 0,065 s/carácter (mín. 1,6 s, máx. 7 s).
   - Reloj propio alimentado por update(dt): se congela en pausa/menú, no depende de setTimeout.
   - Limpieza: cambio de nivel, reinicio de fase Veyrn, entrada/salida de cinemática, fin de misión.
   API: DLG50.say(texto,{who,prio,dur,voice,force,scope}) · DLG50.clear(scope) · DLG50.state() · DLG50.stats */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.DLG50) return;
  var W = window, doc = document;
  var RANK = { crit: 0, high: 1, normal: 2, low: 3 };
  var CFG = { cps: 0.065, min: 1.6, max: 7, gap: 0.3, maxQ: 6, staleN: 14, staleL: 4, dedup: 6, dedupLow: 10, voiceMax: 14 };
  var Q = [];                 /* pendientes (también expuesto como DLG.q para subFree() del cerebro) */
  var cur = null, clock = 0, nextAt = 0, seq = 0;
  var recent = Object.create(null);   /* clave -> instante de último disparo (dedupe) */
  var ST = { shown: 0, queued: 0, dropped: 0, dedup: 0, preempt: 0, cleared: 0, maxVisible: 0, stale: 0, voiced: 0 };
  var lastLv = null, lastCine = false, lastVY = null, lastChk = 0;
  var elSub = null, elStory = null, wEl = null, tEl = null;
  var lane = { txt: '', t: 0, end: 0, tok: 0, on: false };
  var durCache = Object.create(null);

  /* ---------- estilos: legibilidad, contraste, márgenes seguros, transiciones suaves ---------- */
  try {
    var st = doc.createElement('style');
    st.id = 'dlg50css';
    st.textContent =
      'html body #sub.d50{position:fixed!important;left:50%!important;right:auto!important;top:auto!important;' +
      'bottom:calc(var(--sb,0px) + var(--u,4px)*15)!important;width:min(46vw,640px)!important;max-width:calc(100vw - 2*(var(--sl,0px) + var(--sr,0px)) - 24px);' +
      'transform:translateX(-50%) translateY(6px);text-align:center;font-style:normal!important;font-size:clamp(14px,calc(var(--u,4px)*3.4),22px)!important;' +
      'line-height:1.28;color:#f6edd6;padding:.38em .9em .42em;border-radius:7px;background:rgba(8,6,4,.58);' +
      'box-shadow:0 2px 14px rgba(0,0,0,.45);text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.8);opacity:0;transition:opacity .25s ease,transform .25s ease;' +
      'pointer-events:none;z-index:9;box-sizing:border-box}' +
      'html body #sub.d50.on{transform:translateX(-50%) translateY(0)}' +
      'html body #sub.d50 .w50{color:#ffd27a;font-weight:700;letter-spacing:.04em;margin-right:.35em}' +
      'html body #sub.d50 .t50{font-style:italic}' +
      '@media (orientation:portrait){html body #sub.d50{width:92vw!important;bottom:calc(var(--sb,0px) + 22vh)!important}}' +
      'html body.d50c #sub.d50{bottom:calc(11% + 1.6vh)!important;width:min(70vw,820px)!important}' +
      'html body #story.d50{position:fixed!important;top:calc(var(--st,0px) + var(--u,4px)*22)!important;bottom:auto!important;left:50%!important;right:auto!important;' +
      'width:min(62vw,800px)!important;max-width:calc(100vw - 24px);transform:translateX(-50%);box-sizing:border-box;text-align:center;font-style:normal!important;' +
      'font-size:clamp(15px,calc(var(--u,4px)*3.7),26px)!important;letter-spacing:.07em;line-height:1.3;color:#f6e9c6;padding:.35em 1.4em;' +
      'background:linear-gradient(90deg,transparent,rgba(0,0,0,.52) 16%,rgba(0,0,0,.52) 84%,transparent);text-shadow:0 1px 3px #000,0 0 10px #000;' +
      'transition:opacity .55s ease!important;z-index:9;pointer-events:none}' +
      '@media (orientation:portrait){html body #story.d50{top:calc(var(--st,0px) + 18vh)!important;width:92vw!important}}' +
      'html body.d50c #story.d50{top:calc(11% + 2vh)!important;width:min(70vw,860px)!important}';
    (doc.head || doc.documentElement).appendChild(st);
  } catch (e) {}

  function $e(id) { return doc.getElementById(id); }
  function ensureEls() {
    if (!elSub || !elSub.isConnected) {
      elSub = $e('sub');
      if (elSub) {
        elSub.classList.add('d50');
        elSub.textContent = '';
        wEl = doc.createElement('span'); wEl.className = 'w50';
        tEl = doc.createElement('span'); tEl.className = 't50';
        elSub.appendChild(wEl); elSub.appendChild(tEl);
      }
    }
    if (!elStory || !elStory.isConnected) { elStory = $e('story'); if (elStory) elStory.classList.add('d50'); }
  }

  /* ---------- utilidades ---------- */
  function curLevel() { try { return typeof level !== 'undefined' ? level : null; } catch (e) { return null; } }
  function cineFlag() {
    try { if (typeof L9 !== 'undefined' && L9 && L9.cine) return true; } catch (e) {}
    try { if (typeof L8 !== 'undefined' && L8 && L8.cine) return true; } catch (e) {}
    return false;
  }
  function vyRef() { try { return typeof VY !== 'undefined' && VY ? VY.S : null; } catch (e) { return null; } }
  function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9áéíóúñü]+/g, ' ').trim(); }
  function nmx(t) { try { return typeof NMX === 'function' ? NMX(t) : t; } catch (e) { return t; } }
  function textDur(n) { return Math.min(CFG.max, Math.max(CFG.min, n * CFG.cps)); }

  /* duración de un clip mp3 base64 (cabecera Xing/Info o CBR); null si no se puede */
  var BR1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0], BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
  var SR = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
  function clipDur(id) {
    if (durCache[id] !== undefined) return durCache[id];
    var d = null;
    try {
      var V = W.VOZ40, b64 = V && V.datos && V.datos[id];
      if (V && V.dur && V.dur[id] > 0) d = V.dur[id]; /* unificado: duración precalculada (el mp3 va suelto) */
      else if (b64) {
        var h = atob(b64.slice(0, 2048)), i = 0, n = h.length;
        for (; i < n - 4; i++) if (h.charCodeAt(i) === 255 && (h.charCodeAt(i + 1) & 224) === 224) break;
        var b1 = h.charCodeAt(i + 1), b2 = h.charCodeAt(i + 2), ver = (b1 >> 3) & 3, lay = (b1 >> 1) & 3;
        var sr = SR[ver] && SR[ver][(b2 >> 2) & 3], br = (ver === 3 ? BR1 : BR2)[b2 >> 4], spf = ver === 3 ? 1152 : 576;
        if (lay === 1 && sr) {
          var x = h.indexOf('Xing', i), x2 = h.indexOf('Info', i);
          if (x < 0 || (x2 >= 0 && x2 < x)) x = x2;
          if (x > 0 && x < i + 60 && (h.charCodeAt(x + 7) & 1)) {
            var fr = (h.charCodeAt(x + 8) << 24 | h.charCodeAt(x + 9) << 16 | h.charCodeAt(x + 10) << 8 | h.charCodeAt(x + 11)) >>> 0;
            d = fr * spf / sr;
          } else if (br) d = (Math.floor(b64.length * 3 / 4) - i) * 8 / (br * 1000);
        }
      }
    } catch (e) { d = null; }
    if (!(d > 0.2 && d < 40)) d = null;
    durCache[id] = d;
    return d;
  }
  function voiceId(txt) { try { return W.VOZ40 && W.VOZ40.porTexto ? W.VOZ40.porTexto(txt) : null; } catch (e) { return null; } }

  /* separa «Hablante: «texto»» */
  function parse(full) {
    var m = /^([^:«“"¡!¿?.]{1,44}):\s*[«“"]?([\s\S]*?)[»”"]?\s*$/.exec(full);
    if (m && m[2]) return { who: m[1].trim(), text: m[2].trim() };
    return { who: '', text: full.replace(/^[«“"]|[»”"]$/g, '').trim() };
  }

  /* ---------- cola ---------- */
  function dropOne() {
    /* quita el más viejo de menor prioridad (nunca crit) */
    for (var r = 3; r >= 2; r--) for (var i = 0; i < Q.length; i++) if (RANK[Q[i].prio] === r) { Q.splice(i, 1); ST.dropped++; return true; }
    return false;
  }
  function insert(e) {
    var r = RANK[e.prio], i = Q.length;
    while (i > 0 && RANK[Q[i - 1].prio] > r) i--;
    Q.splice(i, 0, e);
  }
  function clearScope(scope) {
    scope = scope || 'all';
    var n = 0, i;
    for (i = Q.length - 1; i >= 0; i--) {
      var e = Q[i];
      if (scope === 'all' || e.scope === scope || e.src === scope || (scope === 'low' && e.prio === 'low')) { Q.splice(i, 1); n++; }
    }
    if (cur && (scope === 'all' || cur.scope === scope || cur.src === scope || (scope === 'low' && cur.prio === 'low'))) { hideSub(); cur = null; nextAt = clock + 0.1; n++; }
    if (scope === 'all' || scope === 'story') hideStory(true);
    if (scope === 'all') { for (var k in recent) delete recent[k]; clearFeed(); }
    ST.cleared += n;
    return n;
  }
  function clearFeed() { try { var f = $e('feed'); if (f) while (f.firstChild) f.removeChild(f.firstChild); } catch (e) {} }

  function sync() {
    var lv = curLevel(), c = cineFlag(), vy = vyRef();
    if (lastLv === null) { lastLv = lv; lastCine = c; lastVY = vy; return; }
    if (lv !== lastLv || vy !== lastVY) { lastLv = lv; lastVY = vy; lastCine = c; clearScope('all'); document.body.classList.toggle('d50c', c); return; }
    if (c !== lastCine) {
      lastCine = c;
      if (c) clearScope('play'); else clearScope('cine');
      try { doc.body.classList.toggle('d50c', c); } catch (e) {}
    }
  }

  function enqueue(text, o) {
    o = o || {};
    if (text == null) return 0;
    text = String(text);
    if (!text.trim()) return 0;
    sync();
    var who = o.who, body = text;
    if (who) body = text.replace(/^[«“"]|[»”"]$/g, '');
    else { var p = parse(nmx(text)); who = p.who; body = p.text; }
    if (who) who = nmx(who);
    var prio = RANK[o.prio] !== undefined ? o.prio : 'normal';
    var key = norm((who || '') + ' ' + body);
    if (!key) return 0;
    var now = clock;
    if (!o.force) {
      if ((cur && cur.key === key) || (recent[key] !== undefined && now - recent[key] < (prio === 'low' ? CFG.dedupLow : CFG.dedup))) { ST.dedup++; return 0; }
      for (var i = 0; i < Q.length; i++) if (Q[i].key === key) { ST.dedup++; return 0; }
    }
    /* los 'low' (ladridos) solo entran si el carril está libre */
    if (prio === 'low' && (cur || Q.length)) { ST.dropped++; return 0; }
    var vid = o.voice === false ? null : voiceId(body);
    var cd = vid ? clipDur(vid) : null;
    var dur = o.dur > 0 ? Math.min(12, o.dur) : (cd ? Math.min(CFG.voiceMax, cd + 0.45) : textDur(body.length));
    var e = { id: ++seq, who: who || '', text: body, prio: prio, dur: dur, key: key, scope: o.scope || (cineFlag() ? 'cine' : 'play'), src: o.src || 'say', t0: now, vid: vid, voice: o.voice !== false, start: 0, end: 0 };
    /* acumulación: si hay mucha cola, se acorta un poco (nunca bajo el mínimo) */
    if (Q.length >= 3 && !o.dur && !cd) e.dur = Math.max(CFG.min, e.dur * 0.82);
    ST.queued++;
    if (prio === 'crit' && cur) {
      if (cur.prio !== 'crit' && RANK[cur.prio] >= 1 && cur.prio !== 'high') { ST.preempt++; hideSub(); cur = null; nextAt = now + 0.08; }
      else if (cur.prio === 'high') { ST.preempt++; var back = cur; hideSub(); cur = null; nextAt = now + 0.08; if (back.end - now > back.dur * 0.5) { back.dur = Math.max(CFG.min, back.end - now); Q.unshift(back); } }
    } else if (prio === 'high' && cur && cur.prio === 'low') { hideSub(); cur = null; nextAt = now + 0.05; }
    insert(e);
    while (Q.length > CFG.maxQ) if (!dropOne()) break;
    pump();
    return e.id;
  }

  function showSub(e) {
    ensureEls();
    if (!elSub) return;
    wEl.textContent = e.who ? e.who + ':' : '';
    wEl.style.display = e.who ? '' : 'none';
    tEl.textContent = e.who ? '«' + e.text + '»' : e.text;
    elSub.style.opacity = '1';
    elSub.classList.add('on');
  }
  function hideSub() { if (elSub) { elSub.style.opacity = '0'; elSub.classList.remove('on'); } }

  /* arranca el siguiente si el carril está libre */
  function pump() {
    var guard = 0;
    while (!cur && Q.length && guard++ < 8) {
      var e = Q[0];
      if (e.fn) { /* función de talk([..., fn]): se ejecuta en orden, sin duración */
        if (clock < nextAt) return;
        Q.shift(); try { e.fn(); } catch (er) {} continue;
      }
      if (clock < nextAt) return;
      Q.shift();
      if (clock - e.t0 > (e.prio === 'low' ? CFG.staleL : CFG.staleN) && e.prio !== 'crit' && e.prio !== 'high') { ST.stale++; continue; }
      cur = e; e.start = Math.max(clock, nextAt); e.end = e.start + e.dur;
      recent[e.key] = e.start;
      showSub(e); ST.shown++;
      if (e.voice && e.vid) { try { if (W.VOZ40 && W.VOZ40.decir) { W.VOZ40.decir(e.vid); ST.voiced++; } } catch (er) {} }
      var vis = (elSub && +elSub.style.opacity > 0.5 ? 1 : 0); if (vis > ST.maxVisible) ST.maxVisible = vis;
    }
  }

  /* avanza el reloj dt segundos procesando los eventos en orden (también al ponerse al día) */
  function tick(dt) {
    if (!(dt > 0)) return;
    var target = clock + Math.min(dt, 60), guard = 0;
    while (guard++ < 200) {
      if (cur) {
        if (cur.end <= target) { clock = Math.max(clock, cur.end); hideSub(); nextAt = cur.end + CFG.gap; cur = null; continue; }
        clock = target; break;
      }
      if (Q.length) {
        if (nextAt <= target) { clock = Math.max(clock, nextAt); var n0 = Q.length; pump(); if (!cur && Q.length === n0) { clock = target; break; } continue; }
        clock = target; break;
      }
      clock = target; break;
    }
    if (!lastChk || clock - lastChk > 0.2) { lastChk = clock; sync(); gc(); }
    if (lane.on && clock >= lane.end) hideStory(false);
  }
  /* el reloj sigue a la variable global `time` del juego (avanza en juego y cinemáticas, se congela en pausa/menú) */
  var lastTime = null;
  function poll() {
    var t; try { t = typeof time !== 'undefined' ? time : null; } catch (e) { t = null; }
    if (t === null) return;
    if (lastTime !== null && t > lastTime) tick(t - lastTime);
    lastTime = t;
  }
  function gc() { for (var k in recent) if (clock - recent[k] > 30) delete recent[k]; }

  /* ---------- carril de lugar / hora / narración ---------- */
  function showStory(s) {
    ensureEls();
    if (!elStory) return;
    var tk = ++lane.tok;
    if (lane.on && lane.txt === s) { lane.end = clock + laneDur(s); return; }
    var apply = function () { if (tk !== lane.tok) return; elStory.textContent = s; elStory.style.opacity = '1'; lane.on = true; lane.txt = s; lane.end = clock + laneDur(s); };
    if (lane.on) { elStory.style.opacity = '0'; lane.on = false; setTimeout(apply, 380); } else apply();
  }
  function laneDur(s) { return Math.min(8, Math.max(3.2, s.length * CFG.cps + 1.6)); }
  function hideStory(now) {
    lane.tok++; lane.on = false; lane.txt = '';
    if (elStory) { elStory.style.opacity = '0'; }
  }
  /* ¿es diálogo (hablante + cita)? */
  function isDialogue(s) { return /^[«“"]/.test(s) || /^[^:«»“”"]{1,44}:\s*[«“"]/.test(s); }

  /* ---------- envoltorios de las funciones del juego ---------- */
  function wrapAll() {
    var oTalk = W.talk, oSay = W.say, oStory = W.story, oFeed = W.feed;
    ensureEls();
    if (typeof oTalk === 'function' && !oTalk._d50) {
      var nt = function (lines, clear) {
        try {
          sync();
          if (clear) {
            /* talk(...,true) = «reemplazá lo pendiente»: se descarta la cola; el actual termina pronto */
            clearScope('talk');
            if (cur && cur.end - clock > 1.2) cur.end = clock + 1.2;
          }
          if (lines && lines.length) for (var i = 0; i < lines.length; i++) {
            var l = lines[i];
            if (typeof l === 'function') { insertFn(l); continue; }
            if (!l) continue;
            var pr = /^(¡?(al suelo|cubrite|agachate|artiller[ií]a|granada)|alerta)/i.test(String(l[1] || '')) ? 'high' : 'normal';
            enqueue(l[0] ? nmx(l[0] + ': «' + l[1] + '»') : nmx('«' + l[1] + '»'), { src: 'talk', prio: pr, force: false });
          }
          if (cur && cur.who === 'Koller' && typeof KOL !== 'undefined' && KOL) KOL.act = KOL.act === 'behind' || KOL.act === 'idle' ? 'point' : KOL.act;
        } catch (e) { try { console.warn('DLG50 talk', e); } catch (_) {} }
      };
      nt._d50 = true; W.talk = nt; try { talk = nt; } catch (e) {}
    }
    if (typeof oSay === 'function' && !oSay._d50) {
      var ns = function (t, s) {
        try {
          if (typeof t !== 'string') t = t == null ? '' : String(t);
          /* ladridos del cerebro (1,9 s) = baja prioridad; avisos de ALERTA = alta */
          var pr = s === 1.9 ? 'low' : (/^(¡?alerta|¡?al suelo)/i.test(t) ? 'high' : 'normal');
          enqueue(t, { src: 'say', prio: pr });
        } catch (e) { try { console.warn('DLG50 say', e); } catch (_) {} }
      };
      ns._d50 = true; W.say = ns; try { say = ns; } catch (e) {}
    }
    if (typeof oStory === 'function' && !oStory._d50) {
      var nst = function (s) {
        try {
          sync();
          if (!s) { hideStory(false); return; }
          s = nmx(String(s));
          if (isDialogue(s)) enqueue(s, { src: 'story', prio: 'normal' });
          else showStory(s);
        } catch (e) { try { console.warn('DLG50 story', e); } catch (_) {} }
      };
      nst._d50 = true; W.story = nst; try { story = nst; } catch (e) {}
    }
    if (typeof oFeed === 'function' && !oFeed._d50) {
      var nf = function (t) {
        try {
          if (typeof t !== 'string') return oFeed(t);
          var k = 'f:' + norm(t);
          if (recent[k] !== undefined && clock - recent[k] < 4) { ST.dedup++; return; }
          recent[k] = clock;
          var f = $e('feed');
          if (f && f.children.length > 3) f.removeChild(f.firstChild);
          return oFeed(t);
        } catch (e) { try { return oFeed(t); } catch (_) {} }
      };
      nf._d50 = true; W.feed = nf; try { feed = nf; } catch (e) {}
    }
    /* sayN13: los diálogos de Quedaron-25 / cinemáticas llevan hablante explícito */
    if (typeof W.sayN13 === 'function' && !W.sayN13._d50) {
      var nn = function (w, t, d) { try { enqueue(nmx(w + ': «' + t + '»'), { src: 'sayN13', prio: 'normal' }); } catch (e) {} };
      nn._d50 = true; try { sayN13 = nn; } catch (e) {}
    }
    /* aiSay30: ladridos de aliados (baja prioridad, con su propio enfriamiento) */
    if (typeof W.aiSay30 === 'function' && !W.aiSay30._d50) {
      var na = function (n, t, w) {
        try {
          if (typeof AI30 !== 'undefined' && typeof time !== 'undefined') { if (time - AI30.lines < (w || 2.5)) return; AI30.lines = time; }
          enqueue(nmx(n.name.split(' ').pop() + ': «' + t + '»'), { src: 'aiSay30', prio: 'low' });
        } catch (e) {}
      };
      na._d50 = true; try { aiSay30 = na; } catch (e) {}
    }
    /* dlgUpd original: ya no se usa (la cola es la nuestra); se deja inerte */
    if (typeof W.dlgUpd === 'function' && !W.dlgUpd._d50) { var nd = function (dt) {}; nd._d50 = true; try { dlgUpd = nd; } catch (e) {} }
    /* fin de misión / menú: limpia todo */
    if (typeof W.end === 'function' && !W.end._d50) {
      var oEnd = W.end, ne = function () { try { clearScope('all'); } catch (e) {} return oEnd.apply(this, arguments); };
      ne._d50 = true; try { end = ne; } catch (e) {}
    }
    /* cinemática: al terminar se limpian sus subtítulos antes del callback de fin */
    if (typeof W.cineEnd9 === 'function' && !W.cineEnd9._d50) {
      var oCE = W.cineEnd9, nce = function () { try { clearScope('cine'); hideStory(false); } catch (e) {} return oCE.apply(this, arguments); };
      nce._d50 = true; try { cineEnd9 = nce; } catch (e) {}
    }
    if (typeof W.cine9 === 'function' && !W.cine9._d50) {
      var oC9 = W.cine9, nc9 = function () { try { clearScope('play'); } catch (e) {} return oC9.apply(this, arguments); };
      nc9._d50 = true; try { cine9 = nc9; } catch (e) {}
    }
    /* reloj: se alimenta con el dt de update() (congelado en pausa/menú) */
    if (typeof W.update === 'function' && !W.update._d50) {
      var oUp = W.update, nu = function (dt) { var r = oUp.apply(this, arguments); try { poll(); } catch (e) {} return r; };
      nu._d50 = true; try { update = nu; } catch (e) {}
    }
  }
  function insertFn(fn) { Q.push({ fn: fn, prio: 'normal', scope: 'play', src: 'talk', key: '', t0: clock }); }

  /* intro y pantallas sin update(): el reloj avanza con rAF para que el carril de lugar no quede congelado */
  var lastRaf = 0;
  function raf(ts) {
    try {
      var dt = lastRaf ? (ts - lastRaf) / 1000 : 0; lastRaf = ts;
      poll();
      var pl = typeof playing !== 'undefined' ? playing : true;
      if (!pl && dt > 0 && dt < 0.5) {
        var paused = false; try { paused = !!(typeof V16 !== 'undefined' && V16 && V16.paused); } catch (e) {}
        var menu = $e('menu'); var menuOn = menu && menu.style.display === 'flex';
        var intr = false; try { intr = !!(typeof intro !== 'undefined' && intro); } catch (e) {}
        if (menuOn && !intr) { if (cur || Q.length || lane.on) clearScope('all'); }
        else if (!paused && intr) tick(dt);
      }
    } catch (e) {}
    W.requestAnimationFrame(raf);
  }

  /* ---------- API pública ---------- */
  W.DLG50 = {
    version: '50.1',
    say: function (t, o) { return enqueue(t, o); },
    clear: function (scope) { return clearScope(scope); },
    state: function () { return { cur: cur ? { who: cur.who, text: cur.text, prio: cur.prio, dur: cur.dur, left: Math.max(0, cur.end - clock), vid: cur.vid } : null, q: Q.map(function (e) { return e.fn ? 'fn' : (e.prio + ':' + e.text.slice(0, 30)); }), story: lane.on ? lane.txt : '', clock: clock }; },
    tick: tick,
    poll: poll,
    clipDur: clipDur,
    textDur: textDur,
    stats: ST,
    cfg: CFG
  };
  try { if (typeof DLG !== 'undefined' && DLG) { DLG.q = Q; } } catch (e) {}
  try { wrapAll(); } catch (e) { try { console.warn('DLG50 init', e); } catch (_) {} }
  W.requestAnimationFrame(raf);
})();
