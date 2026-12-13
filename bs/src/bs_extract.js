/* ============================================================================
   bs_extract.js · Aethrion · Operation Black Sky / Black Auferstehung — EXTRACCIÓN CUSTODIADA (window.BSEXT)
   A mitad de partida (comienzo de la fase III de la Fractura) se autorizan 2 puntos de extracción en zonas de
   difícil acceso dentro del perímetro siguiente. Cada punto es un camión con bengala verde y un aro en el suelo,
   custodiado por un mini boss y su guardia:
     · Black Sky:        Coraza de la Autoridad (blindado, ametralladora en ráfagas) + 3 guardias de la Autoridad.
     · Auferstehung:     Bruto Mayor (puerta-escudo, pisotón en área) + orco y dos rastreros corrompidos.
   Mientras el mini boss vive el aro está ROJO (bloqueado). Abatido el mini boss, el aro se pone VERDE: quedarse
   dentro 12 s (sin salir) gana la partida por EXTRACCIÓN. Si la Fractura deja el punto afuera, se pierde.
   Guardias y bosses los maneja BSAUF (modo liviano en Black Sky): pelean contra el jugador y contra los bots.
   ============================================================================ */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.BSU || !window.BSAUF) return;
  var U = window.BSU, AU = window.BSAUF, L = window.BSLOOT, hyp = Math.hypot;
  var HOLD = 12, RING = 7, LEASH = 15, OPEN_PH = 2;
  var X = window.BSEXT = { on: false, open: false, sites: [], t: 0, prog: 0, cur: null, done: false, stats: { opened: 0, bossKills: 0 } };
  var MAT = {};
  function lam(c) { return MAT['l' + c] || (MAT['l' + c] = new THREE.MeshLambertMaterial({ color: c })); }
  function bas(c, o) { var k = 'b' + c + (o || ''); return MAT[k] || (MAT[k] = new THREE.MeshBasicMaterial(o ? { color: c, transparent: true, opacity: o, depthWrite: false, fog: false } : { color: c })); }
  var GB = null; function gbox() { return GB || (GB = new THREE.BoxGeometry(1, 1, 1)); }
  function mb(p, w, h, d, m, x, y, z) { var o = new THREE.Mesh(gbox(), m); o.scale.set(w, h, d); o.position.set(x, y, z); p.add(o); return o; }
  function now() { return typeof time === 'number' ? time : performance.now() / 1000; }
  function F() { return window.BSFR && BSFR.on ? BSFR : null; }

  /* ---------------------------------------------------------------- modelo: camión de extracción */
  var SMOKE = null;
  function smokeTex() {
    if (SMOKE) return SMOKE;
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(170,255,150,.9)'); g.addColorStop(0.5, 'rgba(90,200,90,.45)'); g.addColorStop(1, 'rgba(60,140,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    SMOKE = new THREE.CanvasTexture(c); return SMOKE;
  }
  function mkTruck(wx, wz, ry) {
    var g = new THREE.Group(), y = U.terr(wx, wz), olive = lam(0x3c4230), dark = lam(0x1c1e1a), canvas = lam(0x5a5a40), i;
    mb(g, 2.3, 0.35, 6.4, dark, 0, 0.75, 0);                         /* chasis */
    mb(g, 2.2, 1.5, 1.8, olive, 0, 1.65, 2.3);                        /* cabina */
    mb(g, 2.24, 0.5, 1.4, lam(0x9ab0b8), 0, 2.05, 2.75).material = bas(0x2a3438);   /* parabrisas */
    mb(g, 2.1, 0.9, 1.0, olive, 0, 1.25, 3.55);                       /* capó */
    mb(g, 2.3, 0.6, 4.1, olive, 0, 1.25, -1.05);                      /* caja */
    for (i = 0; i < 4; i++) { var ar = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.06, 10, 1, true, 0, Math.PI), canvas); ar.rotation.z = Math.PI / 2; ar.rotation.y = Math.PI / 2; ar.position.set(0, 1.55, -2.9 + i * 1.25); g.add(ar); }
    mb(g, 2.22, 0.04, 4.0, canvas, 0, 2.66, -1.05);
    var wg = new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12);
    [[-1.05, 2.4], [1.05, 2.4], [-1.05, -1.6], [1.05, -1.6], [-1.05, -2.6], [1.05, -2.6]].forEach(function (w) { var m = new THREE.Mesh(wg, dark); m.rotation.z = Math.PI / 2; m.position.set(w[0], 0.5, w[1]); g.add(m); });
    /* estrella verde de la evacuación en las puertas */
    mb(g, 0.05, 0.5, 0.5, bas(0x60d060), 1.13, 1.7, 2.3); mb(g, 0.05, 0.5, 0.5, bas(0x60d060), -1.13, 1.7, 2.3);
    /* aro en el suelo */
    var ring = new THREE.Mesh(new THREE.RingGeometry(RING - 0.35, RING, 40), bas(0xff3a22, 0.55)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; ring.renderOrder = 4; g.add(ring);
    /* bengala: columna de humo verde (sprites reciclados) */
    var smoke = [], sm = new THREE.SpriteMaterial({ map: smokeTex(), transparent: true, depthWrite: false, fog: true, color: 0xff5040 });
    for (i = 0; i < 10; i++) { var sp = new THREE.Sprite(sm); sp.position.set(2.6, 0.5 + i * 2.6, -3.2); sp.scale.setScalar(1.6 + i * 0.5); sp.userData.k = i; g.add(sp); smoke.push(sp); }
    var flare = mb(g, 0.15, 0.15, 0.15, bas(0xffe0e0), 2.6, 0.25, -3.2);
    g.position.set(wx, y, wz); g.rotation.y = ry; scene.add(g);
    /* colisión (caja alineada al eje: el camión va paralelo a x o a z) */
    var along = Math.abs(Math.sin(ry)) > 0.7, ob = { x: wx, z: wz, hw: along ? 3.3 : 1.2, hd: along ? 1.2 : 3.3, h: 2.8, bsExt: 1 };
    try { obstB.push(ob); U.navDirty(); } catch (e) { }
    return { g: g, ring: ring, smoke: smoke, sm: sm, flare: flare, ob: ob };
  }

  /* ---------------------------------------------------------------- elección de sitios */
  function freeSpot(cx, cz, r0, r1) {
    for (var k = 0; k < 40; k++) {
      var a = AU.rnd() * 6.283, d = r0 + AU.rnd() * (r1 - r0), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, ok = U.landOK(x, z);
      for (var j = 0; ok && j < 8; j++) { var aa = j * 0.785; if (U.blocked(x + Math.cos(aa) * 4.2, z + Math.sin(aa) * 4.2, 0.6) || !U.landOK(x + Math.cos(aa) * 7, z + Math.sin(aa) * 7)) ok = false; }
      if (ok && !U.blocked(x, z, 1.5)) return [x, z];
    }
    return null;
  }
  function pickSites() {
    var f = F(), br = U.map().br, zs = (br && br.zones ? br.zones : []).slice(), C = f ? f.next : U.geo().zone, out = [], i;
    var inC = function (z) { return hyp(z.cx - C.cx, z.cz - C.cz) < Math.max(20, C.r - 10); };
    var cand = zs.filter(inC);
    if (cand.length < 2 && f) cand = zs.filter(function (z) { return hyp(z.cx - f.cur.cx, z.cz - f.cur.cz) < f.cur.r - 15; });
    /* «de difícil acceso»: las zonas más densas (más botín, más tránsito) y el muelle si existe */
    cand.sort(function (a, b) { var ma = /muelle|puerto|ciudadela|fortaleza/i.test(a.name) ? 1 : 0, mb2 = /muelle|puerto|ciudadela|fortaleza/i.test(b.name) ? 1 : 0; return (mb2 - ma) || ((b.dens || 1) - (a.dens || 1)) || (AU.rnd() - 0.5); });
    for (i = 0; i < cand.length && out.length < 2; i++) {
      var z = cand[i]; if (out.some(function (o) { return hyp(o.lx - z.cx, o.lz - z.cz) < 110; })) continue;
      var sp = freeSpot(U.X + z.cx, z.cz, 4, Math.max(8, z.r * 0.7)); if (!sp) continue;
      out.push({ x: sp[0], z: sp[1], lx: sp[0] - U.X, lz: sp[1], name: z.short || z.name, zone: z.name });
    }
    /* sin zonas útiles: puntos al azar dentro del círculo siguiente */
    for (i = 0; out.length < 2 && i < 30; i++) {
      var a = AU.rnd() * 6.283, d = Math.sqrt(AU.rnd()) * C.r * 0.7, lx = C.cx + Math.cos(a) * d, lz = C.cz + Math.sin(a) * d;
      if (out.some(function (o) { return hyp(o.lx - lx, o.lz - lz) < 110; })) continue;
      var s2 = freeSpot(U.X + lx, lz, 0, 6); if (s2) out.push({ x: s2[0], z: s2[1], lx: s2[0] - U.X, lz: s2[1], name: 'punto ' + (out.length ? 'Beta' : 'Alfa'), zone: '' });
    }
    return out;
  }
  function openSites() {
    var list = pickSites(), aufer = BSM.cfg && BSM.cfg.aufer, i;
    for (i = 0; i < list.length; i++) {
      var s = list[i], ry = AU.rnd() < 0.5 ? 0 : Math.PI / 2;
      s.m = mkTruck(s.x, s.z, ry); s.state = 'locked'; s.guards = []; s.boss = null; s.hold = 0; s.id = i;
      var home = { x: s.x, z: s.z, r: LEASH };
      var crew = aufer ? ['orco', 'rastrero', 'rastrero'] : ['guardia', 'guardia', 'guardia'];
      for (var k = 0; k < crew.length; k++) { var a = k * 2.1 + AU.rnd(), r = 7 + AU.rnd() * 4, g = AU.spawnGuard(crew[k], s.x + Math.cos(a) * r, s.z + Math.sin(a) * r, home); if (g) s.guards.push(g); }
      s.boss = AU.spawnGuard(aufer ? 'mayor' : 'coraza', s.x + 4, s.z - 4, { x: s.x, z: s.z, r: LEASH * 0.7 });
      if (s.boss) s.boss.extSite = s;
      X.sites.push(s); X.stats.opened++;
    }
    X.open = true;
    var names = X.sites.map(function (q) { return q.name.toUpperCase(); }).join(' Y ');
    try { BSFR.announce('EXTRACCIÓN AUTORIZADA · ' + (names || 'DOS PUNTOS') + ' · ZONA CUSTODIADA POR LA AUTORIDAD', true); } catch (e) { U.feed('Extracción autorizada: ' + names); }
    U.feed('Extracción: abatí al ' + (aufer ? 'Bruto Mayor' : 'Coraza de la Autoridad') + ' y quedate ' + HOLD + ' s en el aro del camión.');
  }

  /* ---------------------------------------------------------------- HUD de extracción (barra) */
  var bar = null;
  function mkBar() {
    if (bar) return bar;
    bar = document.createElement('div'); bar.id = 'bsExt';
    bar.style.cssText = 'position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:58;display:none;min-width:260px;padding:6px 12px;background:#0e140ccc;border:1px solid #6ad070;color:#d8ffd0;font:bold 13px Georgia,serif;text-align:center;letter-spacing:2px;pointer-events:none';
    bar.innerHTML = '<div id="bsExtT">EXTRACCIÓN</div><div style="height:7px;background:#1a2a18;margin-top:5px;border:1px solid #3a6a38"><div id="bsExtF" style="height:100%;width:0;background:#7af07a"></div></div>';
    document.body.appendChild(bar); return bar;
  }
  function showBar(txt, k, col) { var b = mkBar(); b.style.display = 'block'; b.style.borderColor = col || '#6ad070'; document.getElementById('bsExtT').textContent = txt; document.getElementById('bsExtF').style.width = Math.round(Math.max(0, Math.min(1, k)) * 100) + '%'; }
  function hideBar() { if (bar) bar.style.display = 'none'; }

  /* ---------------------------------------------------------------- ciclo */
  X.start = function () { X.end(); X.on = true; X.open = false; X.done = false; X.t = 0; X.stats = { opened: 0, bossKills: 0 }; hookMap(); };
  X.tick = function (dt) {
    if (!X.on) return;
    X.t += dt;
    var f = F(), tt = now(), i;
    if (!X.open && BSM.phase !== 'over' && (f ? f.ph >= OPEN_PH : BSM.t > 260)) openSites();
    if (!X.open) return;
    var pp = P.g.position, alive = BSM.playerOnGround && BSM.playerOnGround(), inSite = null;
    for (i = 0; i < X.sites.length; i++) {
      var s = X.sites[i], m = s.m;
      if (s.state !== 'lost' && f && !f.inside(s.x, s.z, 3)) { s.state = 'lost'; m.ring.material = bas(0x6a6a6a, 0.4); try { BSFR.announce('EXTRACCIÓN ' + s.name.toUpperCase() + ' PERDIDA · LA FRACTURA LA CUBRIÓ', false); } catch (e) { } }
      if (s.state === 'locked' && (!s.boss || !s.boss.alive)) {
        s.state = 'ready'; m.ring.material = bas(0x50e060, 0.6); m.sm.color.setHex(0x90ff90); X.stats.bossKills++;
        try { BSFR.announce('CUSTODIA ABATIDA EN ' + s.name.toUpperCase() + ' · EL CAMIÓN ESPERA', false); } catch (e2) { }
      }
      /* humo de la bengala y pulso del aro */
      var vis = hyp(s.x - cam.position.x, s.z - cam.position.z) < 600; m.g.visible = vis;
      if (vis) { for (var k = 0; k < m.smoke.length; k++) { var sp = m.smoke[k], ph = (tt * 0.35 + sp.userData.k / m.smoke.length) % 1; sp.position.set(2.6 + Math.sin(tt * 0.7 + k) * ph * 1.6, 0.5 + ph * 26, -3.2 + Math.cos(tt * 0.5 + k) * ph * 1.2); sp.scale.setScalar(1.2 + ph * 6); } m.flare.visible = Math.sin(tt * 23) > -0.4; m.ring.scale.setScalar(1 + Math.sin(tt * 3) * (s.state === 'ready' ? 0.04 : 0.015)); }
      if (alive && s.state !== 'lost' && hyp(pp.x - s.x, pp.z - s.z) < RING) inSite = s;
    }
    /* el jugador dentro de un aro */
    if (inSite && inSite.state === 'ready' && !X.done) {
      inSite.hold += dt; X.cur = inSite;
      showBar('EXTRACCIÓN · ' + inSite.name.toUpperCase() + ' · ' + Math.max(0, Math.ceil(HOLD - inSite.hold)) + ' s', inSite.hold / HOLD);
      if (inSite.hold >= HOLD) { X.done = true; hideBar(); try { BSFR.announce('EXTRACCIÓN COMPLETADA · ' + inSite.name.toUpperCase(), false); } catch (e3) { } try { BSM.extractWin(inSite.name); } catch (e4) { } }
    } else if (inSite && inSite.state === 'locked') {
      showBar('CUSTODIADO · ABATÍ ' + (BSM.cfg && BSM.cfg.aufer ? 'AL BRUTO MAYOR' : 'A LA CORAZA'), 0, '#e05a40');
    } else {
      for (i = 0; i < X.sites.length; i++) if (X.sites[i].hold > 0) X.sites[i].hold = Math.max(0, X.sites[i].hold - dt * 2);
      hideBar(); X.cur = null;
    }
  };
  X.end = function () {
    for (var i = 0; i < X.sites.length; i++) { var s = X.sites[i]; try { scene.remove(s.m.g); var k = obstB.indexOf(s.m.ob); if (k >= 0) obstB.splice(k, 1); } catch (e) { } }
    if (X.sites.length) try { U.navDirty(); } catch (e2) { }
    X.sites.length = 0; X.open = false; X.on = false; X.cur = null; hideBar(); unhookMap();
  };
  /* sitio más cercano utilizable (para la brújula) */
  X.target = function () {
    if (!X.open) return null; var pp = P.g.position, best = null, bd = 1e9;
    for (var i = 0; i < X.sites.length; i++) { var s = X.sites[i]; if (s.state === 'lost') continue; var d = hyp(s.x - pp.x, s.z - pp.z); if (d < bd) { bd = d; best = s; } }
    return best;
  };
  X.hud = function () {
    if (!X.on) return '';
    if (!X.open) { var f = F(); return f && f.ph < OPEN_PH ? '<br><span style="font-size:12px;color:#9ad09a">EXTRACCIÓN · se autoriza en la fase ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][OPEN_PH] + '</span>' : ''; }
    var t = X.target(); if (!t) return '<br><span style="font-size:12px;color:#aaa">EXTRACCIÓN · perdida</span>';
    var d = Math.round(hyp(t.x - P.g.position.x, t.z - P.g.position.z));
    return '<br><span style="font-size:12px;color:' + (t.state === 'ready' ? '#8aff8a' : '#ff9a7a') + '">EXTRACCIÓN · ' + t.name + ' · ' + d + ' m · ' + (t.state === 'ready' ? 'LIBRE' : 'CUSTODIADA') + '</span>';
  };
  X.report = function () { return { on: X.on, open: X.open, sites: X.sites.map(function (s) { return { name: s.name, st: s.state, hold: +s.hold.toFixed(1), boss: s.boss ? (s.boss.alive ? Math.round(s.boss.hp) : 'muerto') : null, guards: s.guards.filter(function (g) { return g.alive; }).length, x: Math.round(s.x - U.X), z: Math.round(s.z) }; }), stats: X.stats }; };

  /* ---------------------------------------------------------------- dibujo en mapas (mochila, zepelín) y minimapa */
  var prevMap = null, hooked = false;
  function drawSites(c, Xf, Yf) {
    for (var i = 0; i < X.sites.length; i++) {
      var s = X.sites[i], x = Xf(s.x - U.X), y = Yf(s.z), col = s.state === 'ready' ? '#3ad050' : s.state === 'lost' ? '#777' : '#e04030';
      c.fillStyle = col; c.strokeStyle = '#000'; c.lineWidth = 1; c.fillRect(x - 5, y - 3.5, 10, 7); c.strokeRect(x - 5, y - 3.5, 10, 7);
      c.fillStyle = '#fff'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText('EXT', x, y + 2.8);
    }
  }
  function mapHook(c, Xf, Yf, s) { if (prevMap) { try { prevMap(c, Xf, Yf, s); } catch (e) { } } if (X.open) drawSites(c, Xf, Yf); }
  function hookMap() { if (hooked) return; hooked = true; prevMap = L.mapExtra || null; L.mapExtra = mapHook; }
  function unhookMap() { if (!hooked) return; hooked = false; if (L.mapExtra === mapHook) L.mapExtra = prevMap; prevMap = null; }
  /* el módulo de criaturas puede reemplazar L.mapExtra después: lo re-enganchamos en cada tick si hace falta */
  X.rehook = function () { if (X.on && L.mapExtra !== mapHook) { hooked = false; hookMap(); } };
  function mmDraw() {
    if (!X.open) return;
    var c = document.getElementById('mm27'); if (!c || c.style.display === 'none') return;
    var x = c.getContext('2d'), W = 300, C = W / 2, RA = 50, sc = C / RA, pp = P.g.position, hd = -yaw;
    var rx = Math.cos(hd), rz = Math.sin(hd), fx = Math.sin(hd), fz = -Math.cos(hd);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
    for (var i = 0; i < X.sites.length; i++) {
      var s = X.sites[i]; if (s.state === 'lost') continue;
      var dx = s.x - pp.x, dz = s.z - pp.z, sx = rx * dx + rz * dz, sy = -(fx * dx + fz * dz), d = hyp(sx, sy), k = d * sc > C - 16 ? (C - 16) / (d * sc) : 1;
      var qx = C + sx * sc * k, qy = C + sy * sc * k, col = s.state === 'ready' ? '#3ad050' : '#e04030';
      x.fillStyle = col; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(qx, qy, 11, 0, 6.283); x.fill(); x.stroke();
      x.fillStyle = '#fff'; x.font = 'bold 11px sans-serif'; x.textAlign = 'center'; x.fillText('EXT', qx, qy + 4);
    }
    x.restore();
  }
  function hookMM() {
    if (typeof window.mm27 !== 'function' || window.mm27.__ext) return;
    var o = window.mm27, w = function (dt) { var r = o.apply(this, arguments); if (X.on) { try { mmDraw(); } catch (e) { } } return r; };
    w.__ext = 1; w.__au = o.__au; w._vgai = o._vgai; w._cq = o._cq; window.mm27 = w;
  }
  X.hookMM = hookMM;
})();
