/* ===========================================================================
   kd_codice · Operación Koruna IV — Códice de las Escrituras y coleccionables
   - 18 fragmentos de «Las Crónicas de las Dos Coronas» repartidos por los sectores (datos en
     assets/lore/escrituras.json, que el build inyecta como window.KD_ESCRITURAS).
   - Cada fragmento es una tablilla de piedra con un brillo ámbar. [E] o USAR cerca la recoge.
   - El Códice (botón CÓDICE o tecla C) lista los siete libros; cada libro muestra sus fragmentos
     hallados y, completo, la nota del Compilador. Se guarda en localStorage y vale para todas las partidas.
   - API global para otros modos: window.AETHRION_CODICE { found(), add(id), has(id), count(), total() }.
   Depende de kd_mision (KD.M) y kd_mundo (KD.W). Todo con guardas.
   =========================================================================== */
(function () {
  'use strict';
  var KD = window.KD; if (!KD || !KD.M || !KD.W) return;
  var M = KD.M, W = KD.W, T3 = window.THREE;
  var DATA = window.KD_ESCRITURAS || { fragmentos: [], libros: [] };
  var KEY = 'aethrion_codice_v1';
  var C = { objs: [], on: {}, found: {}, t: 0 };
  KD.CODICE = C;

  /* ---------------------------------------------------------------- persistencia */
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (s && typeof s === 'object') C.found = s; } catch (e) { C.found = {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(C.found)); } catch (e) { } }
  load();
  function byId(id) { for (var i = 0; i < DATA.fragmentos.length; i++) if (DATA.fragmentos[i].id === id) return DATA.fragmentos[i]; return null; }
  function bookFrags(n) { return DATA.fragmentos.filter(function (f) { return f.libro === n; }); }
  function bookDone(n) { var a = bookFrags(n); return a.length > 0 && a.every(function (f) { return C.found[f.id]; }); }
  function count() { var n = 0; DATA.fragmentos.forEach(function (f) { if (C.found[f.id]) n++; }); return n; }

  window.AETHRION_CODICE = {
    found: function () { return Object.keys(C.found); },
    has: function (id) { return !!C.found[id]; },
    add: function (id) { if (!byId(id) || C.found[id]) return false; C.found[id] = 1; save(); return true; },
    count: count, total: function () { return DATA.fragmentos.length; }
  };

  /* ---------------------------------------------------------------- utilidades de mundo */
  function loc(sid, x, z) { var s = W.sectors[sid]; if (!s || !s.def || !W.R) return null; var d = s.def, r = W.R(d.rot, x, z); return [d.ox + r[0], d.oz + r[1]]; }
  function gy(x, z) { try { return W.groundY(x, z, 2) || 0; } catch (e) { return 0; } }
  function walkable(x, z) { try { return W.walk(x, z, .5, gy(x, z)); } catch (e) { return true; } }
  function sub(t, s) { try { window.say(t, s || 4); } catch (e) { } }
  function feedI(t) { try { if (typeof feed === 'function') feed(t); } catch (e) { } }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* ---------------------------------------------------------------- la tablilla en el mundo */
  var MAT = null;
  function mats() {
    if (MAT) return MAT;
    MAT = { stone: new T3.MeshLambertMaterial({ color: 0x6c6a66 }), dark: new T3.MeshLambertMaterial({ color: 0x3a3a3c }),
      glow: new T3.MeshBasicMaterial({ color: 0xffa84a, transparent: true, opacity: .85, depthWrite: false }),
      halo: new T3.MeshBasicMaterial({ color: 0xffa84a, transparent: true, opacity: .22, depthWrite: false, side: T3.DoubleSide }) };
    return MAT;
  }
  function mkTablet(f, x, z) {
    var m = mats(), y = gy(x, z), g = new T3.Group();
    var base = new T3.Mesh(new T3.BoxGeometry(.7, .12, .45), m.dark); base.position.y = .06; g.add(base);
    var slab = new T3.Mesh(new T3.BoxGeometry(.5, .66, .09), m.stone); slab.position.set(0, .45, 0); slab.rotation.x = -.14; g.add(slab);
    for (var i = 0; i < 4; i++) {   /* líneas de glifos que brillan */
      var ln = new T3.Mesh(new T3.BoxGeometry(.34 - (i % 2) * .08, .028, .012), m.glow); ln.position.set(0, .66 - i * .1, .052); ln.rotation.x = -.14; g.add(ln);
    }
    var halo = new T3.Mesh(new T3.CircleGeometry(.62, 14), m.halo); halo.position.set(0, .45, .08); g.add(halo);
    g.position.set(x, y, z); g.rotation.y = (f.id.charCodeAt(2) * 1.7) % 6.28;
    g.userData.halo = halo; scene.add(g); return g;
  }
  function spawn(sid) {
    if (C.on[sid]) return; C.on[sid] = true;
    DATA.fragmentos.forEach(function (f) {
      if (f.sector !== sid || C.found[f.id] || f.m) return;
      var p = loc(sid, f.l[0], f.l[1]); if (!p) return;
      if (!walkable(p[0], p[1])) {
        var ok = false;
        for (var r = 2.5; r <= 10 && !ok; r += 2.5) for (var a = 0; a < 8; a++) { var q = [p[0] + Math.cos(a * .785) * r, p[1] + Math.sin(a * .785) * r]; if (walkable(q[0], q[1])) { p = q; ok = true; break; } }
      }
      f.x = p[0]; f.z = p[1]; f.m = mkTablet(f, p[0], p[1]); C.objs.push(f.m);
    });
  }
  function clearAll() {
    C.objs.forEach(function (o) { try { if (o.parent) o.parent.remove(o); } catch (e) { } });
    C.objs = []; C.on = {}; DATA.fragmentos.forEach(function (f) { f.m = null; f.x = f.z = undefined; });
  }

  /* ---------------------------------------------------------------- recoger */
  var cardT = 0;
  function card(f) {
    var d = $('kdCodCard');
    if (!d) {
      d = document.createElement('div'); d.id = 'kdCodCard';
      d.style.cssText = 'position:fixed;left:50%;bottom:16%;transform:translateX(-50%);width:min(520px,90vw);background:#17120ce6;color:#f3e6c4;border:1px solid #c8a030;border-radius:6px;padding:12px 16px;font:15px/1.45 Georgia,serif;z-index:58;display:none;pointer-events:none;box-shadow:0 6px 30px #000a';
      document.body.appendChild(d);
    }
    var bk = DATA.libros.filter(function (l) { return l.n === f.libro; })[0];
    d.innerHTML = '<div style="font-size:11px;letter-spacing:2px;color:#c8a030">LIBRO ' + f.libro + ' · ' + esc(bk ? bk.titulo : '') + '</div>' +
      '<div style="font-weight:bold;margin:2px 0 6px">' + esc(f.titulo) + ' <span style="opacity:.6;font-weight:normal">(' + esc(f.tipo) + ')</span></div>' +
      '<div style="font-style:italic">«' + esc(f.texto) + '»</div>' +
      '<div style="margin-top:6px;font-size:12px;opacity:.7">Códice: ' + count() + ' / ' + DATA.fragmentos.length + ' · [C] abrir</div>';
    d.style.display = 'block'; cardT = 9;
  }
  C.take = function (f) {
    if (!f || C.found[f.id]) return;
    C.found[f.id] = 1; save();
    if (f.m && f.m.parent) f.m.parent.remove(f.m);
    card(f);
    feedI('✦ Códice: ' + f.titulo);
    try { if (typeof snd === 'function') { snd(523, .09, 'sine', .04); setTimeout(function () { snd(784, .14, 'sine', .04); }, 110); } } catch (e) { }
    if (bookDone(f.libro)) {
      var bk = DATA.libros.filter(function (l) { return l.n === f.libro; })[0];
      setTimeout(function () { sub('Libro ' + f.libro + ' completo: ' + (bk ? bk.titulo : '') + '. Nota del Compilador en el Códice.', 5); }, 1400);
    }
    if (count() === DATA.fragmentos.length) setTimeout(function () { sub('Códice completo: las Dos Coronas, por fin, se leen juntas.', 6); }, 3200);
    renderIfOpen();
  };

  /* ---------------------------------------------------------------- panel del Códice */
  function ui() {
    if ($('kdCod')) return;
    var d = document.createElement('div'); d.id = 'kdCod';
    d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(600px,94vw);max-height:80vh;overflow:auto;background:#1b150e;color:#f3e6c4;border:2px solid #c8a030;border-radius:6px;padding:14px 18px;font:14px/1.45 Georgia,serif;z-index:61;display:none;box-shadow:0 8px 40px #000d;-webkit-overflow-scrolling:touch;touch-action:pan-y';
    document.body.appendChild(d);
    var b = document.createElement('button'); b.id = 'kdCodBtn'; b.textContent = 'CÓDICE [C]';
    b.style.cssText = 'position:fixed;left:8px;top:calc(52% + 42px);z-index:55;background:#3a2616cc;color:#f3e6c4;border:1px solid #c8a030;border-radius:4px;padding:8px 10px;font:12px sans-serif;display:none';
    b.onclick = function (e) { e.stopPropagation(); toggle(); }; b.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
    document.body.appendChild(b);
    addEventListener('keydown', function (e) { if (e.code === 'KeyC' && M.running && !e.ctrlKey && !e.metaKey) toggle(); });
  }
  function render() {
    var d = $('kdCod'); if (!d) return;
    var h = '<div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1px solid #c8a030;margin-bottom:8px"><b style="font-size:18px;color:#ffd54a">Códice de las Dos Coronas</b><span style="opacity:.7">' + count() + ' / ' + DATA.fragmentos.length + '</span></div>';
    DATA.libros.forEach(function (bk) {
      var fr = bookFrags(bk.n), got = fr.filter(function (f) { return C.found[f.id]; }).length;
      h += '<div style="margin:10px 0"><div style="color:#c8a030"><b>Libro ' + bk.n + ' · ' + esc(bk.titulo) + '</b> <span style="opacity:.7">(' + got + '/' + fr.length + ')</span></div>';
      fr.forEach(function (f) {
        if (C.found[f.id]) h += '<div style="margin:4px 0 4px 10px"><b>' + esc(f.titulo) + '</b> <span style="opacity:.55;font-size:12px">· ' + esc(f.donde) + '</span><br><i>«' + esc(f.texto) + '»</i></div>';
        else h += '<div style="margin:4px 0 4px 10px;opacity:.45">▒▒▒ fragmento sin hallar · ' + esc(f.sector === 'pro' ? 'Campamento' : 'Sector ' + f.sector) + '</div>';
      });
      if (got === fr.length) h += '<div style="margin:6px 0 0 10px;padding:6px 8px;background:#2a1c0c;border-left:3px solid #c8a030;font-size:13px">' + esc(bk.nota) + '</div>';
      h += '</div>';
    });
    h += '<div style="margin-top:10px;font-size:12px;opacity:.6">[C] cerrar · se guarda en este dispositivo</div>';
    d.innerHTML = h;
  }
  function renderIfOpen() { var d = $('kdCod'); if (d && d.style.display !== 'none') render(); }
  function toggle(on) {
    ui(); var d = $('kdCod'); if (!d) return;
    var show = on === undefined ? d.style.display === 'none' : on;
    if (show) { render(); try { document.exitPointerLock(); } catch (e) { } }
    d.style.display = show ? 'block' : 'none';
  }
  C.toggle = toggle;

  /* ---------------------------------------------------------------- ciclo */
  C.tick = function (dt) {
    ui(); var b = $('kdCodBtn'); if (b) b.style.display = M.running ? 'block' : 'none';
    if (cardT > 0) { cardT -= dt || .016; if (cardT <= 0) { var c = $('kdCodCard'); if (c) c.style.display = 'none'; } }
    var S = M._S && M._S(); if (!S || !M.running) return;
    var sid = S.cur; if (!sid) return;
    if (!C.on[sid]) spawn(sid);
    var px = P.g.position.x, pz = P.g.position.z, t = (C.t += dt || .016);
    for (var i = 0; i < DATA.fragmentos.length; i++) {
      var f = DATA.fragmentos[i]; if (!f.m || C.found[f.id]) continue;
      var h = f.m.userData.halo; if (h) h.material.opacity = .16 + .1 * Math.sin(t * 2.2 + i);
      if (!S.pick && Math.hypot(px - f.x, pz - f.z) < 2.4) {
        var pr = $('pr'); if (pr) pr.textContent = '[E] Leer tablilla: ' + f.titulo;
        S.pick = { codex: f };
      }
    }
  };
  C.reset = function () { clearAll(); toggle(false); var c = $('kdCodCard'); if (c) c.style.display = 'none'; };
  C.total = DATA.fragmentos.length;
})();
