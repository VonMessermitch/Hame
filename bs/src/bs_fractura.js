/* =============================================================================
   Aethrion · Operation Black Sky — bs_fractura.js · LA FRACTURA (cerco por fases)
   · 6 fases: ESPERA (el perímetro siguiente se anuncia y se marca) -> CIERRE (el círculo se encoge y su centro se
     desplaza hacia el siguiente). El centro nuevo siempre cae dentro del círculo actual y en tierra firme.
   · Daño fuera del perímetro que crece por fase (y un poco con la profundidad): jugador y bots por igual, vía BSM.hurt.
   · Visibles: muro violeta (cilindro abierto con textura que fluye, sin niebla), ceniza violeta que cae fuera del
     perímetro alrededor de la cámara, viñeta + grano en pantalla, temblor de cámara y estática de radio (nz18/tn18).
   · Megáfono: anuncios con sirena y «voz» sintetizada distorsionada (sílabas cuadradas con formantes de ruido) y
     cartel en pantalla, al estilo de una autoridad de ocupación.
   · Los bots reciben como zona (BSBOT.zone) el PERÍMETRO SIGUIENTE: se adelantan al cierre.
   API: window.BSFR { start(rnd, zone0), tick(dt, live), end(), status(), inside(wx,wz), cur, next, ph, st, N }
   ============================================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.BSFR) return;
  var U = window.BSU, hyp = Math.hypot;
  /* w: espera (s) · c: cierre (s) · k: radio final / radio inicial · d: daño por segundo fuera */
  var PH = [
    { w: 95, c: 55, k: 0.70, d: 1.0 },
    { w: 60, c: 45, k: 0.48, d: 2.0 },
    { w: 48, c: 40, k: 0.30, d: 3.5 },
    { w: 40, c: 35, k: 0.17, d: 5.5 },
    { w: 32, c: 30, k: 0.08, d: 8.0 },
    { w: 24, c: 28, k: 0.0, d: 12.0 }
  ];
  var ROM = ['I', 'II', 'III', 'IV', 'V', 'VI'];
  var F = window.BSFR = {
    on: false, ph: 0, st: 'idle', t: 0, T: 0, N: PH.length, R0: 560, cur: { cx: 0, cz: 0, r: 560 }, prev: null, next: { cx: 0, cz: 0, r: 400 },
    rnd: Math.random, depth: -1, outside: false, stats: { dmgP: 0, dmgB: 0, ann: 0 }, onPhase: null, PH: PH
  };
  function cp(z) { return { cx: z.cx, cz: z.cz, r: z.r }; }
  function zoneName(cx, cz) {
    try {
      var zs = U.map().br.zones, best = null, bd = 1e9;
      for (var i = 0; i < zs.length; i++) { var d = hyp(zs[i].cx - cx, zs[i].cz - cz) / Math.max(30, zs[i].r); if (d < bd) { bd = d; best = zs[i]; } }
      return best && bd < 2.2 ? best.name : 'campo abierto';
    } catch (e) { return 'campo abierto'; }
  }
  function pickNext(i) {
    var r = Math.max(9, F.R0 * PH[i].k), off = Math.max(0, F.cur.r - r) * 0.85, best = null;
    for (var k = 0; k < 24; k++) {
      var a = F.rnd() * 6.283, d = Math.sqrt(F.rnd()) * off, cx = F.cur.cx + Math.cos(a) * d, cz = F.cur.cz + Math.sin(a) * d;
      if (U.landOK(U.X + cx, cz) && !U.blocked(U.X + cx, cz, 1.5)) { best = { cx: cx, cz: cz, r: r }; break; }
    }
    return best || { cx: F.cur.cx, cz: F.cur.cz, r: r };
  }

  /* ---------------------------------------------------------------- muro */
  var W = null;
  function wallTex() {
    var c = document.createElement('canvas'); c.width = 128; c.height = 128; var x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(140,60,220,0)'); g.addColorStop(0.55, 'rgba(150,70,230,.55)'); g.addColorStop(1, 'rgba(200,120,255,.95)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 26; i++) { var px = Math.random() * 128, w = 1 + Math.random() * 4; x.fillStyle = 'rgba(' + (40 + Math.random() * 60 | 0) + ',10,70,' + (0.25 + Math.random() * 0.4).toFixed(2) + ')'; x.fillRect(px, 0, w, 128); }
    for (i = 0; i < 40; i++) { x.fillStyle = 'rgba(230,200,255,' + (0.2 + Math.random() * 0.5).toFixed(2) + ')'; x.fillRect(Math.random() * 128, Math.random() * 128, 1, 2 + Math.random() * 6); }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  function mkWall() {
    if (W) { scene.add(W.m); W.m.visible = true; return; }
    var tex = wallTex(), geo = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true);
    var mat = new THREE.MeshBasicMaterial({ map: tex, color: 0xb070ff, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    var m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
    W = { m: m, tex: tex, rep: 0 };
  }
  function wallUpd(dt) {
    if (!W) return;
    var c = F.cur, m = W.m, H = 240;
    m.position.set(U.X + c.cx, H * 0.5 - 30, c.cz); m.scale.set(Math.max(1, c.r), H, Math.max(1, c.r));
    var rep = Math.max(1, Math.round(c.r * 6.283 / 46));
    if (rep !== W.rep) { W.rep = rep; W.tex.repeat.set(rep, 1); }
    W.tex.offset.x += dt * 0.012; W.tex.offset.y -= dt * 0.05;
  }

  /* ---------------------------------------------------------------- ceniza violeta (alrededor de la cámara, sólo fuera) */
  var ASH = null, NA = 320, BOX = { x: 44, y: 22, z: 44 };
  function mkAsh() {
    if (ASH) { scene.add(ASH.pts); return; }
    var g = new THREE.BufferGeometry(), pos = new Float32Array(NA * 3), seed = new Float32Array(NA * 3);
    for (var i = 0; i < NA; i++) { seed[i * 3] = (Math.random() - 0.5) * BOX.x; seed[i * 3 + 1] = Math.random() * BOX.y; seed[i * 3 + 2] = (Math.random() - 0.5) * BOX.z; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var mat = new THREE.PointsMaterial({ color: 0x9a78b8, size: 0.16, transparent: true, opacity: 0.85, depthWrite: false });
    var pts = new THREE.Points(g, mat); pts.frustumCulled = false; scene.add(pts);
    ASH = { pts: pts, pos: pos, seed: seed, g: g, t: 0 };
  }
  function ashUpd(dt) {
    if (!ASH) return;
    var near = F.depth > -45 && groundFx();
    ASH.pts.visible = near; if (!near) return;
    ASH.t += dt;
    var cp0 = cam.position, s = ASH.seed, p = ASH.pos, c = F.cur, cx = U.X + c.cx, cz = c.cz, r2 = c.r * c.r, i;
    for (i = 0; i < NA; i++) {
      var k = i * 3;
      s[k + 1] -= dt * (0.9 + (i % 7) * 0.12); if (s[k + 1] < 0) s[k + 1] += BOX.y;
      s[k] += Math.sin(ASH.t * 0.7 + i) * dt * 0.4;
      var x = cp0.x + ((s[k] + BOX.x * 1.5 - (cp0.x % BOX.x)) % BOX.x) - BOX.x * 0.5;
      var z = cp0.z + ((s[k + 2] + BOX.z * 1.5 - (cp0.z % BOX.z)) % BOX.z) - BOX.z * 0.5;
      var dx = x - cx, dz = z - cz;
      if (dx * dx + dz * dz < r2) { p[k] = x; p[k + 1] = -9999; p[k + 2] = z; continue; }
      p[k] = x; p[k + 1] = cp0.y - 6 + s[k + 1]; p[k + 2] = z;
    }
    ASH.g.attributes.position.needsUpdate = true;
  }

  /* ---------------------------------------------------------------- pantalla: viñeta + grano + temblor */
  var OV = null;
  function mkOverlay() {
    if (OV) return;
    var d = document.createElement('div'); d.id = 'bsFr';
    d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:21;opacity:0;transition:opacity .4s;background:radial-gradient(ellipse at center,rgba(60,10,90,0) 38%,rgba(70,16,110,.55) 78%,rgba(30,4,50,.85) 100%)';
    var cv = document.createElement('canvas'); cv.width = 192; cv.height = 108; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;mix-blend-mode:screen';
    d.appendChild(cv);
    var b = document.createElement('div'); b.id = 'bsFrB';
    b.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:27;pointer-events:none;display:none;max-width:min(720px,92vw);padding:10px 18px;text-align:center;font:bold 15px "Courier New",monospace;letter-spacing:3px;color:#f0d8ff;background:rgba(30,6,40,.78);border-top:2px solid #b070ff;border-bottom:2px solid #b070ff;text-shadow:0 0 8px #a040ff';
    document.body.appendChild(d); document.body.appendChild(b);
    OV = { d: d, cv: cv, cx: cv.getContext('2d'), b: b, nt: 0, bt: 0, lastO: -1 };
  }
  function ovUpd(dt) {
    if (!OV) return;
    var gr = groundFx(), k = !gr ? 0 : F.depth > 0 ? Math.min(1, 0.45 + F.depth / 60) : F.depth > -12 ? (12 + F.depth) / 12 * 0.3 : 0;
    var o = Math.round(k * 100) / 100; if (o !== OV.lastO) { OV.lastO = o; OV.d.style.opacity = o; OV.cv.style.opacity = (gr && F.depth > 0 ? 0.05 + 0.07 * k : 0).toFixed(2); }
    if (gr && F.depth > 0) {
      OV.nt -= dt; if (OV.nt <= 0) {
        OV.nt = 0.07; var c = OV.cx, id = c.createImageData(192, 108), a = id.data;
        for (var i = 0; i < a.length; i += 4) { var v = Math.random() * 255 | 0; a[i] = v * 0.8; a[i + 1] = v * 0.5; a[i + 2] = v; a[i + 3] = Math.random() < 0.18 ? 200 : 0; }
        c.putImageData(id, 0, 0);
      }
    }
    if (OV.bt > 0) { OV.bt -= dt; if (OV.bt <= 0) OV.b.style.display = 'none'; }
  }
  function groundFx() { return !!(window.BSM && (BSM.groundOK() || BSM.phase === 'ground')); }
  function camFx(dt) {
    if (F.depth <= 0 || !(window.BSM && BSM.groundOK())) return;
    var k = Math.min(1, 0.4 + F.depth / 50), t = performance.now() / 1000;
    try {
      cam.rotation.z += Math.sin(t * 7.3) * 0.012 * k + Math.sin(t * 17.1) * 0.004 * k;
      var f = 65 + Math.sin(t * 2.1) * 2.2 * k; if (Math.abs(cam.fov - f) > 0.05) { cam.fov = f; cam.updateProjectionMatrix(); }
      if (typeof shake !== 'undefined') shake = Math.max(shake, 0.06 * k);
    } catch (e) { }
  }
  /* estática de radio fuera del perímetro; zumbido grave cerca del muro */
  var AU = { t: 0, h: 0 };
  function audioUpd(dt) {
    AU.t -= dt; AU.h -= dt;
    if (!groundFx()) return;
    if (F.depth > 0 && AU.t <= 0) {
      var k = Math.min(1, 0.35 + F.depth / 60); AU.t = 0.12 + Math.random() * 0.28;
      try { if (typeof nz18 === 'function') nz18(0.005, 0.05 + Math.random() * 0.16, Math.random() < 0.5 ? 'highpass' : 'bandpass', 1800 + Math.random() * 2500, 2400 + Math.random() * 3000, 0.035 * k); } catch (e) { }
      if (Math.random() < 0.25) U.tone('square', 900 + Math.random() * 1400, 700, 0.03, 0.012 * k);
    }
    if (F.depth > -25 && AU.h <= 0) { AU.h = 0.9; U.tone('sawtooth', 46, 42, 0.95, 0.018 * Math.min(1, (F.depth + 25) / 25)); }
  }

  /* ---------------------------------------------------------------- megáfono */
  var MQ = [];
  F.announce = function (txt, siren) {
    mkOverlay(); F.stats.ann++;
    OV.b.textContent = '◢ ' + txt + ' ◣'; OV.b.style.display = 'block'; OV.bt = 6.5;
    try { U.feed('📢 ' + txt); } catch (e) { }
    megaphone(txt, siren !== false);
  };
  function megaphone(txt, siren) {
    for (var i = 0; i < MQ.length; i++) clearTimeout(MQ[i]); MQ.length = 0;
    var t0 = 0;
    if (siren) {
      MQ.push(setTimeout(function () { U.tone('sawtooth', 380, 720, 0.7, 0.05); }, 0));
      MQ.push(setTimeout(function () { U.tone('sawtooth', 720, 380, 0.7, 0.05); }, 700));
      t0 = 1500;
    }
    /* «voz»: una sílaba por cada 2–3 letras, tono bajo de bocina, formantes con ruido de banda */
    var words = txt.split(/\s+/), n = 0;
    for (var w = 0; w < words.length && n < 34; w++) {
      var syl = Math.max(1, Math.round(words[w].length / 2.6));
      for (var s = 0; s < syl && n < 34; s++, n++) {
        (function (k, f, fo) {
          MQ.push(setTimeout(function () {
            U.tone('square', f, f * 0.93, 0.1, 0.045);
            U.tone('sawtooth', f * 2.02, f * 1.9, 0.08, 0.02);
            try { if (typeof nz18 === 'function') nz18(0.004, 0.07, 'bandpass', fo, fo * 1.12, 0.03); } catch (e) { }
          }, t0 + k * 125));
        })(n, 150 + Math.random() * 70 + (s === 0 ? 25 : 0), 700 + Math.random() * 1600);
      }
      n += 0; t0 += 60;
    }
    MQ.push(setTimeout(function () { try { if (typeof nz18 === 'function') nz18(0.01, 0.35, 'highpass', 3000, 5000, 0.03); } catch (e) { } }, t0 + n * 125 + 80));
  }

  /* ---------------------------------------------------------------- ciclo */
  F.start = function (rnd, zone0) {
    F.rnd = rnd || Math.random; U.init();
    F.R0 = zone0.r; F.cur = cp(zone0); F.prev = cp(zone0); F.ph = 0; F.st = 'wait'; F.t = 0; F.T = 0; F.warned = false; F.on = true; F.depth = -1;
    F.stats = { dmgP: 0, dmgB: 0, ann: 0 };
    F.next = pickNext(0);
    mkWall(); mkAsh(); mkOverlay(); wallUpd(0);
    try { BSBOT.zone.cx = F.next.cx; BSBOT.zone.cz = F.next.cz; BSBOT.zone.r = F.cur.r; } catch (e) { }
    F.dmgT = 1;
  };
  F.inside = function (wx, wz, m) { return hyp(wx - U.X - F.cur.cx, wz - F.cur.cz) <= F.cur.r - (m || 0); };
  F.timeLeft = function () { var p = PH[Math.min(F.ph, F.N - 1)]; return F.st === 'wait' ? p.w - F.t : F.st === 'close' ? p.c - F.t : 0; };
  F.status = function () {
    if (!F.on) return '';
    var s = Math.max(0, Math.ceil(F.timeLeft())), mm = Math.floor(s / 60), tt = mm + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
    if (F.st === 'end') return 'LA FRACTURA SE CERRÓ · ' + ROM[F.N - 1] + '/' + ROM[F.N - 1];
    return 'FRACTURA · FASE ' + ROM[F.ph] + '/' + ROM[F.N - 1] + (F.st === 'wait' ? ' · se cierra en ' + tt : ' · CERRÁNDOSE ' + tt);
  };
  F.tick = function (dt, live) {
    if (!F.on) return;
    F.T += dt; F.t += dt;
    var p = PH[Math.min(F.ph, F.N - 1)];
    if (F.st === 'wait') {
      if (F.ph === 0 && !F.saidStart && F.T > 4) { F.saidStart = true; F.announce('AVISO DE LA AUTORIDAD DE OCUPACIÓN · LA FRACTURA HA SIDO DECLARADA · PERMANEZCAN DENTRO DEL PERÍMETRO'); }
      if (!F.warned && p.w - F.t <= 20 && (F.ph > 0 || F.T > 40)) { F.warned = true; F.announce('ATENCIÓN · EL PERÍMETRO SE REDUCE EN 20 SEGUNDOS · DIRÍJANSE A ' + zoneName(F.next.cx, F.next.cz).toUpperCase(), false); }
      if (F.t >= p.w) { F.st = 'close'; F.t = 0; F.prev = cp(F.cur); F.announce(F.ph === F.N - 1 ? 'FASE FINAL · EL CIELO SE CIERRA · NO QUEDA REFUGIO' : 'LA FRACTURA AVANZA · TODO SECTOR FUERA DEL PERÍMETRO QUEDA CLAUSURADO'); if (F.onPhase) try { F.onPhase('close', F.ph); } catch (e) { } }
    } else if (F.st === 'close') {
      var k = Math.min(1, F.t / p.c), e = k * k * (3 - 2 * k);
      F.cur.cx = F.prev.cx + (F.next.cx - F.prev.cx) * e; F.cur.cz = F.prev.cz + (F.next.cz - F.prev.cz) * e; F.cur.r = F.prev.r + (F.next.r - F.prev.r) * e;
      if (k >= 1) {
        F.cur = cp(F.next); F.ph++; F.t = 0; F.warned = false;
        if (F.ph < F.N) { F.st = 'wait'; F.next = pickNext(F.ph); F.announce('FASE ' + ROM[F.ph] + ' DE ' + ROM[F.N - 1] + ' · NUEVO PERÍMETRO: ' + zoneName(F.next.cx, F.next.cz).toUpperCase() + ' · NO HABRÁ EVACUACIÓN', false); }
        else { F.st = 'end'; F.ph = F.N - 1; F.next = cp(F.cur); }
        if (F.onPhase) try { F.onPhase('wait', F.ph); } catch (e2) { }
      }
    } else if (F.st === 'end') {
      /* cerrada del todo: el último anillo se sigue encogiendo despacio */
      F.cur.r = Math.max(3, F.cur.r - dt * 0.25); F.next = cp(F.cur);
    }
    /* zona que persiguen los bots: el perímetro siguiente (si ya están dentro del actual) */
    try { var Bz = BSBOT.zone; Bz.cx = F.next.cx; Bz.cz = F.next.cz; Bz.r = Math.min(F.cur.r, F.next.r + 4); } catch (e3) { }
    /* jugador */
    var pp = P.g.position;
    F.depth = hyp(pp.x - U.X - F.cur.cx, pp.z - F.cur.cz) - F.cur.r;
    F.outside = F.depth > 0;
    /* daño (1 vez por segundo) */
    F.dmgT -= dt;
    if (F.dmgT <= 0 && live) {
      F.dmgT = 1;
      var base = p.d * (F.st === 'end' ? 1.5 : 1);
      try {
        var L = BSBOT.list;
        for (var i = 0; i < L.length; i++) {
          var b = L[i]; if (!b.alive || b.mode !== 'ground') continue;
          var dB = hyp(b.p.x - U.X - F.cur.cx, b.p.z - F.cur.cz) - F.cur.r;
          if (dB > 0) { var dm = base * (1 + Math.min(1, dB / 80) * 0.6); F.stats.dmgB += dm; BSM.hurt(b.id, dm, 'FRACTURA', 'fractura'); }
        }
        if (F.outside && BSM.groundOK() && P.hp > 0) { var dp = base * (1 + Math.min(1, F.depth / 80) * 0.6); F.stats.dmgP += dp; BSM.hurt('P', dp, 'FRACTURA', 'fractura'); }
      } catch (e4) { }
    }
    wallUpd(dt); ashUpd(dt); ovUpd(dt); camFx(dt); audioUpd(dt);
  };
  F.end = function () {
    F.on = false; F.st = 'idle';
    for (var i = 0; i < MQ.length; i++) clearTimeout(MQ[i]); MQ.length = 0;
    try { if (W) scene.remove(W.m); } catch (e) { }
    try { if (ASH) scene.remove(ASH.pts); } catch (e2) { }
    try { if (OV) { OV.d.style.opacity = 0; OV.lastO = 0; OV.b.style.display = 'none'; } } catch (e3) { }
    F.saidStart = false;
  };
  F.report = function () { return { on: F.on, ph: F.ph, st: F.st, t: +F.t.toFixed(1), cur: { cx: Math.round(F.cur.cx), cz: Math.round(F.cur.cz), r: Math.round(F.cur.r) }, next: { cx: Math.round(F.next.cx), cz: Math.round(F.next.cz), r: Math.round(F.next.r) }, depth: Math.round(F.depth), stats: F.stats }; };
})();
