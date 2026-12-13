/* SM.CN · CAÑONES · «El Último Bastión de Sarmiento» (nivel 23)
   ======================================================================================================
   · Batería antidracónica de San Jorge (montar con E): cañón de fuego rápido de 75 mm, munición de FRAGMENTACIÓN con espoleta de
     proximidad y ADELANTO DE TIRO (la marca del visor indica dónde estará el dragón; si hay un dragón cerca de la mira, el
     proyectil sale hacia ese punto).
   · C.A.D. 380/95 «San Martín» (montar en la cúpula): CONDENSACIÓN de Aether (mantener el disparo: resplandor azul blanquecino y filamentos
     eléctricos que crecen), disparo con ESTELA luminosa y DESCARGA DE RESONANCIA al impactar. No mata a cualquier dragón de un tiro:
     hace daño directo fuerte y una descarga en área que rompe alas y escamas. También puede disparar a la FLOTA (SM.CN.flota).
     Gira la cúpula que da SM.W.cupula('martin') si existe (si no, usa una cúpula propia de respaldo).

   API (window.SM.CN)
     SM.CN.mount(id)        'jorge' | 'martin'   (el jugador queda fijo en la estación; la mira es la cámara del motor)
     SM.CN.dismount()
     SM.CN.tick(dt)         lo llama SM.M cada fotograma
     SM.CN.cargado          true cuando la condensación del San Martín está al 100 %
     SM.CN.mounted          id montado o null
     SM.CN.battery          { jorge:{mun,max,res,reload}, martin:{carga,enfria,disparos} }
     SM.CN.flotaSpawn(n)    crea n buques de Zheng-Hua en la bahía como blancos del San Martín;  SM.CN.flota lista;  SM.CN.flotaClear()
     SM.CN.reset()
   CALLBACKS: SM.CN.onExplosion(x,y,z,r,dmg,quien)  (para dañar infantería)   SM.CN.estacion(id) -> [x,y,z] (por defecto SM.MAPA.pts)
   EVENTOS: 'canon:disparo' {id}, 'canon:cargado', 'flota:hundido' {n}, 'cristal'
   ====================================================================================================== */
(function () {
  'use strict';
  window.SM = window.SM || {};
  var SM = window.SM, T3 = window.THREE;
  if (!T3) { console.warn('[SM.CN] sin THREE'); return; }
  var CN = SM.CN = SM.CN || {};
  CN.mounted = null; CN.cargado = false; CN.flota = [];
  CN.battery = { jorge: { mun: 10, max: 10, res: 140, reload: 0 }, martin: { carga: 0, enfria: 0, disparos: 0 } };
  var hyp = Math.hypot, rnd = Math.random, PI = Math.PI;
  var emit = function (ev, d) { try { if (SM.emit) SM.emit(ev, d); } catch (e) { } };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sc() { try { return scene; } catch (e) { return null; } }
  function gY(x, z) { try { if (SM.W && SM.W.groundY) return SM.W.groundY(x, z) || 0; } catch (e) { } return 0; }
  function sfx(f, d, t, v) { try { if (typeof snd === 'function') snd(f, d, t || 'sawtooth', v === undefined ? 0.1 : v); } catch (e) { } }
  function parts(x, y, z, c, n, l, s) { try { if (typeof burst === 'function') burst(x, y, z, c, n, l, s); } catch (e) { } }
  function $c(id) { return document.getElementById(id); }

  /* ------------------------------------------------------------------ estaciones */
  CN.estacion = function (id) {
    var pts = (SM.MAPA && SM.MAPA.pts) || {};
    var p = id === 'martin' ? pts.canon_martin : pts.torre_jorge; if (!p) return [0, 0, 0];
    var y = p[2] !== undefined ? p[2] : gY(p[0], p[1]);
    if (id === 'martin' && SM.W && SM.W.pts && SM.W.pts.plateau_canon) { var q = SM.W.pts.plateau_canon; return [q[0], q[2], q[1]]; }
    if (id === 'jorge' && SM.W) { try { y = Math.max(y, floorAt({ x: p[0], y: 40, z: p[1] })); } catch (e) { } }
    return [p[0], y, p[1]];
  };
  /* parámetros de las armas */
  var JORGE = { cd: 0.26, vel: 170, dmg: 85, rad: 11, prox: 9, spread: 0.006, life: 3.2 };
  var MARTIN = { carga: 3.2, enfria: 5.5, directo: 320, resonancia: 140, radio: 42, alcance: 2400 };
  CN.JORGE = JORGE; CN.MARTIN = MARTIN;

  /* ------------------------------------------------------------------ HUD */
  var hud = null;
  function mkHud() {
    if (hud) return hud;
    var d = document.createElement('div'); d.id = 'smCn';
    d.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);z-index:21;display:none;pointer-events:none;text-align:center;font:700 13px/1.25 Georgia,serif;color:#e8f4ff;text-shadow:0 1px 3px #000;min-width:210px';
    d.innerHTML = '<div id="smCnN" style="letter-spacing:.14em;font-size:12px;opacity:.9"></div><div style="height:9px;margin:4px 0;background:#0008;border:1px solid #9ad8ff88;border-radius:5px;overflow:hidden"><i id="smCnB" style="display:block;height:100%;width:0;background:linear-gradient(90deg,#4a9bff,#e8f8ff)"></i></div><div id="smCnT" style="font-size:12px"></div>';
    document.body.appendChild(d);
    var mk = document.createElement('div'); mk.id = 'smLead'; mk.style.cssText = 'position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border:2px solid #ffd25a;border-radius:50%;z-index:20;display:none;pointer-events:none;box-shadow:0 0 8px #ffd25a99,inset 0 0 6px #ffd25a55';
    mk.innerHTML = '<i style="position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;background:#ffd25a;border-radius:50%"></i>'; document.body.appendChild(mk);
    var ov = document.createElement('div'); ov.id = 'smGlow'; ov.style.cssText = 'position:fixed;inset:0;z-index:19;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 55%,rgba(220,245,255,.0) 20%,rgba(120,190,255,.55) 70%,rgba(60,120,255,.85) 100%);mix-blend-mode:screen'; document.body.appendChild(ov);
    var fl = document.createElement('div'); fl.id = 'smFlash'; fl.style.cssText = 'position:fixed;inset:0;z-index:22;pointer-events:none;opacity:0;background:#eaf6ff;transition:opacity .5s'; document.body.appendChild(fl);
    hud = { root: d, n: $c('smCnN'), b: $c('smCnB'), t: $c('smCnT'), lead: mk, glow: ov, flash: fl }; return hud;
  }
  function flash(k, ms) { var h = mkHud(); h.flash.style.transition = 'none'; h.flash.style.opacity = k; void h.flash.offsetWidth; h.flash.style.transition = 'opacity ' + (ms || 600) + 'ms'; h.flash.style.opacity = 0; }

  /* ------------------------------------------------------------------ modelo en primera persona */
  var gun = null, gunKind = '';
  function mkGun(id) {
    var g = new T3.Group(), met = new T3.MeshLambertMaterial({ color: id === 'martin' ? 0x2a3038 : 0x3a4038 }), dark = new T3.MeshLambertMaterial({ color: 0x14181c });
    function bx(w, h, d, m, x, y, z) { var q = new T3.Mesh(new T3.BoxGeometry(w, h, d), m); q.position.set(x, y, z); g.add(q); return q; }
    function cy(r, l, m, x, y, z) { var q = new T3.Mesh(new T3.CylinderGeometry(r, r * 1.1, l, 10), m); q.rotation.x = PI / 2; q.position.set(x, y, z); g.add(q); return q; }
    if (id === 'jorge') {
      cy(0.07, 3.6, met, -0.18, 0, -2.0); cy(0.07, 3.6, met, 0.18, 0, -2.0); cy(0.1, 0.5, dark, -0.18, 0, -3.8); cy(0.1, 0.5, dark, 0.18, 0, -3.8);
      bx(0.7, 0.45, 0.9, met, 0, -0.05, -0.4); bx(0.9, 0.08, 0.5, dark, 0, 0.3, -0.3); bx(0.05, 0.4, 0.05, dark, 0, 0.15, -1.3);
      var shield = bx(1.7, 1.0, 0.06, met, 0, 0.1, -1.0); shield.rotation.x = -0.1;
    } else {
      cy(0.28, 7.5, met, 0, 0, -4.5); cy(0.34, 0.8, dark, 0, 0, -8.4); cy(0.4, 1.2, met, 0, 0, -1.2);
      for (var i = 0; i < 4; i++) { var r = new T3.Mesh(new T3.TorusGeometry(0.34, 0.035, 5, 14), new T3.MeshBasicMaterial({ color: 0x8ad0ff })); r.position.z = -2.5 - i * 1.6; g.add(r); }
    }
    g.userData.muzzleZ = id === 'jorge' ? -4.1 : -8.8; return g;
  }
  function showGun(id) {
    hideGun(); gunKind = id; gun = mkGun(id); var s = sc(); if (s) s.add(gun);
  }
  function hideGun() { if (gun && gun.parent) gun.parent.remove(gun); gun = null; gunKind = ''; }
  var _fw = new T3.Vector3(), _up = new T3.Vector3(), _rt = new T3.Vector3(), _q = new T3.Vector3();
  function placeGun() {
    if (!gun) return;
    try { cam.getWorldDirection(_fw); } catch (e) { return; }
    _rt.set(-_fw.z, 0, _fw.x).normalize(); _up.set(0, 1, 0);
    var off = gunKind === 'martin' ? 1.1 : 0.9;
    gun.position.copy(cam.position).addScaledVector(_fw, gunKind === 'martin' ? 1.6 : 1.2).addScaledVector(_up, -off).addScaledVector(_rt, 0);
    gun.quaternion.copy(cam.quaternion);
    if (CN._rec) { gun.position.addScaledVector(_fw, -CN._rec * 0.5); }
  }
  function muzzle(out) {
    if (!gun) { out.copy(cam.position); return out; }
    gun.updateMatrixWorld(true); out.set(0, 0, gun.userData.muzzleZ).applyMatrix4(gun.matrixWorld); return out;
  }

  /* ------------------------------------------------------------------ montar / desmontar */
  var cupFB = null;
  function cupula() {
    try { if (SM.W && SM.W.cupula) { var c = SM.W.cupula('martin'); if (c) return c; } } catch (e) { }
    return null;
  }
  CN.mount = function (id) {
    if (CN.mounted) return false;
    if (id !== 'jorge' && id !== 'martin') return false;
    var st = CN.estacion(id); CN._prev = { x: P.g.position.x, y: P.g.position.y, z: P.g.position.z, cur: P.cur };
    CN.mounted = id; CN.st = st; P.g.position.set(st[0], st[1], st[2]); P.vy = 0; P.mvx = P.mvz = 0;
    try { fpv = true; P.g.visible = false; } catch (e) { }
    showGun(id); mkHud(); hud.root.style.display = 'block'; hud.n.textContent = id === 'jorge' ? 'BATERÍA ANTIDRACÓNICA · SAN JORGE · 75 mm' : 'C.A.D. 380/95 «SAN MARTÍN»';
    if (id === 'martin') { CN.battery.martin.carga = 0; if (!cupula() && !cupFB) { cupFB = new T3.Group(); cupFB.position.set(st[0], st[1], st[2]); sc().add(cupFB); } }
    CN.firePrev = false; CN.cargado = false;
    try { if (typeof say === 'function') say(id === 'jorge' ? 'San Jorge: mantené el disparo, la marca dorada es el adelanto de tiro. [E] bajar' : 'San Martín: mantené FUEGO para condensar el Aether; soltá con el 100 %. [E] bajar', 5); } catch (e) { }
    emit('canon:montado', { id: id }); return true;
  };
  CN.dismount = function () {
    if (!CN.mounted) return false;
    var id = CN.mounted; CN.mounted = null; CN.cargado = false; hideGun();
    if (hud) { hud.root.style.display = 'none'; hud.lead.style.display = 'none'; hud.glow.style.opacity = 0; }
    stopHum(); if (glowSp) glowSp.visible = false; if (mzLight) mzLight.intensity = 0; fil.forEach(function (l) { l.visible = false; });
    try { P.g.visible = false; if (CN._prev) { P.cur = CN._prev.cur || P.cur; } } catch (e) { }
    emit('canon:desmontado', { id: id }); return true;
  };

  /* ------------------------------------------------------------------ zumbido de la condensación */
  var humO = null, humG = null;
  function startHum() {
    if (humO) return; try { if (typeof ac === 'undefined' || !ac) return; humO = ac.createOscillator(); humG = ac.createGain(); humO.type = 'sawtooth'; humO.frequency.value = 60; humG.gain.value = 0; humO.connect(humG); humG.connect(ac.destination); humO.start(); } catch (e) { humO = null; }
  }
  function setHum(k) { if (!humO) return; try { humO.frequency.value = 55 + k * 420; humG.gain.value = 0.015 + k * 0.05; } catch (e) { } }
  function stopHum() { if (!humO) return; try { humG.gain.value = 0; humO.stop(); } catch (e) { } humO = humG = null; }

  /* ------------------------------------------------------------------ resplandor y filamentos */
  var glowSp = null, mzLight = null, fil = [];
  function glowTex() {
    if (CN._gt) return CN._gt;
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(200,235,255,.9)'); g.addColorStop(0.55, 'rgba(90,160,255,.35)'); g.addColorStop(1, 'rgba(40,90,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); CN._gt = new T3.CanvasTexture(c); return CN._gt;
  }
  function mkFX() {
    if (glowSp) return; var s = sc();
    glowSp = new T3.Sprite(new T3.SpriteMaterial({ map: glowTex(), blending: T3.AdditiveBlending, transparent: true, depthWrite: false })); glowSp.visible = false; s.add(glowSp);
    mzLight = new T3.PointLight(0x9ad8ff, 0, 60, 1.6); s.add(mzLight);
    for (var i = 0; i < 12; i++) {
      var g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(new Float32Array(7 * 3), 3));
      var l = new T3.Line(g, new T3.LineBasicMaterial({ color: 0xcdeeff, blending: T3.AdditiveBlending, transparent: true, depthWrite: false })); l.frustumCulled = false; l.visible = false; s.add(l); fil.push(l);
    }
  }
  function updFilaments(mz, k, dt) {
    var n = Math.round(2 + k * 10);
    for (var i = 0; i < fil.length; i++) {
      var l = fil[i]; if (i >= n || k < 0.05) { l.visible = false; continue; } l.visible = true;
      var a = l.geometry.attributes.position.array, ang = rnd() * 6.28, len = 0.8 + k * 3.2 + rnd(), tx = mz.x + Math.cos(ang) * len * 0.6, ty = mz.y + Math.sin(ang) * len * 0.6, tz = mz.z - 0.0;
      /* los filamentos se curvan a lo largo del cañón (hacia atrás) y saltan lateralmente */
      _fw.set(0, 0, 0); try { cam.getWorldDirection(_fw); } catch (e) { }
      for (var j = 0; j < 7; j++) { var u = j / 6; a[j * 3] = mz.x - _fw.x * u * len * 2.2 + (rnd() - 0.5) * 0.5 * k + Math.cos(ang) * u * 0.8; a[j * 3 + 1] = mz.y - _fw.y * u * len * 2.2 + (rnd() - 0.5) * 0.5 * k + Math.sin(ang) * u * 0.8 * (1 - u * 0.4); a[j * 3 + 2] = mz.z - _fw.z * u * len * 2.2 + (rnd() - 0.5) * 0.5 * k; }
      l.geometry.attributes.position.needsUpdate = true; l.material.opacity = 0.5 + rnd() * 0.5;
    }
  }

  /* ------------------------------------------------------------------ proyectiles de San Jorge */
  var shells = [], pool = [];
  function mkShell() {
    var m = new T3.Mesh(new T3.SphereGeometry(0.18, 6, 5), new T3.MeshBasicMaterial({ color: 0xffd890 })); var tr = new T3.Mesh(new T3.BoxGeometry(0.06, 0.06, 1.6), new T3.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.7, blending: T3.AdditiveBlending, depthWrite: false })); tr.position.z = -0.9; m.add(tr); return m;
  }
  function leadTarget(from, dir, vs) {
    var DR = SM.DR, best = null, ba = 0.13; if (!DR || !DR.list) return null;
    DR.list.forEach(function (d) {
      if (d.muerto || d.retirado) return;
      var p = d.root.position, cx = p.x, cy = p.y + 1.5, cz = p.z, dx = cx - from.x, dy = cy - from.y, dz = cz - from.z, L = hyp(dx, dy, dz);
      if (L > 700 || L < 8) return;
      var c = (dx * dir.x + dy * dir.y + dz * dir.z) / L; var a = Math.acos(clamp(c, -1, 1)); if (a < ba) {
        var vx = Math.sin(d.hdg) * d.vel, vz = Math.cos(d.hdg) * d.vel, vy = d.vy, t = L / vs, lx = cx, ly = cy, lz = cz;
        for (var i = 0; i < 3; i++) { lx = cx + vx * t; ly = cy + vy * t; lz = cz + vz * t; t = hyp(lx - from.x, ly - from.y, lz - from.z) / vs; }
        ba = a; best = { d: d, x: lx, y: ly, z: lz };
      }
    });
    return best;
  }
  function fireJorge() {
    var B = CN.battery.jorge; if (B.reload > 0 || B.cdT > 0) return;
    if (B.mun <= 0) { if (B.res > 0) { B.reload = 2.6; B.mun = 0; sfx(300, 0.2, 'square', 0.05); } return; }
    B.mun--; B.cdT = JORGE.cd; var mz = muzzle(new T3.Vector3()); try { cam.getWorldDirection(_fw); } catch (e) { }
    var dir = _fw.clone(), tg = leadTarget(cam.position, dir, JORGE.vel);
    if (tg) { dir.set(tg.x - mz.x, tg.y - mz.y, tg.z - mz.z).normalize(); }
    dir.x += (rnd() - 0.5) * JORGE.spread * 2; dir.y += (rnd() - 0.5) * JORGE.spread * 2; dir.z += (rnd() - 0.5) * JORGE.spread * 2; dir.normalize();
    var m = pool.pop() || mkShell(); m.position.copy(mz); m.lookAt(mz.clone().add(dir)); sc().add(m);
    shells.push({ m: m, v: dir.clone().multiplyScalar(JORGE.vel), life: JORGE.life, tg: tg ? tg.d : null });
    parts(mz.x, mz.y, mz.z, 0xffcc66, 6, 0.3, 4); sfx(110, 0.12, 'sawtooth', 0.09); sfx(60, 0.1, 'square', 0.06);
    try { if (typeof shake !== 'undefined') shake = Math.max(shake, 0.45); fovKick = 1.2; } catch (e) { } CN._rec = 1;
    emit('canon:disparo', { id: 'jorge' });
    if (B.mun <= 0 && B.res > 0) B.reload = 2.6;
  }
  function burstFlak(x, y, z) {
    parts(x, y, z, 0xffb040, 14, 0.5, 8); parts(x, y, z, 0x555555, 8, 0.8, 5); sfx(70, 0.3, 'sawtooth', 0.07);
  }
  function tickShells(dt) {
    var DR = SM.DR;
    for (var i = shells.length - 1; i >= 0; i--) {
      var s = shells[i], p = s.m.position; s.life -= dt; p.addScaledVector(s.v, dt); s.v.y -= 1.2 * dt;
      var boom = false, gnd = gY(p.x, p.z);
      if (DR && DR.list) {
        for (var k = 0; k < DR.list.length && !boom; k++) {
          var d = DR.list[k]; if (d.retirado || d.muerto) continue; var q = d.root.position;
          if (Math.abs(q.y - p.y) < 14 && hyp(q.x - p.x, q.z - p.z) < 14) {
            d.root.updateMatrixWorld(true);
            var z = ['cuerpo', 'alaI', 'alaD', 'cabeza']; for (var j = 0; j < 4 && !boom; j++) { var v = new T3.Vector3(); (j === 0 ? d.o.bd : j === 1 ? d.o.wings[0].el : j === 2 ? d.o.wings[1].el : d.o.head).getWorldPosition(v); if (v.distanceTo(p) < JORGE.prox * 0.55 + d.o.sc * 1.6) boom = true; }
          }
        }
      }
      if (p.y <= gnd + 0.3) boom = true;
      if (boom || s.life <= 0) {
        burstFlak(p.x, p.y, p.z);
        if (DR && DR.splash) DR.splash(p.x, p.y, p.z, JORGE.rad, JORGE.dmg, 'jorge', { falloff: 0.5 });
        try { if (CN.onExplosion && p.y < gnd + 8) CN.onExplosion(p.x, p.y, p.z, 6, 120, 'jorge'); } catch (e) { }
        if (s.m.parent) s.m.parent.remove(s.m); pool.push(s.m); shells.splice(i, 1);
      }
    }
  }

  /* ------------------------------------------------------------------ flota de Zheng-Hua (blancos del San Martín) */
  function mkShip(kind) {
    var g = new T3.Group(), hull = new T3.MeshLambertMaterial({ color: 0x3a4048 }), dk = new T3.MeshLambertMaterial({ color: 0x24282c }), red = new T3.MeshLambertMaterial({ color: 0x8a2420 });
    function bx(w, h, d, m, x, y, z) { var q = new T3.Mesh(new T3.BoxGeometry(w, h, d), m); q.position.set(x, y, z); g.add(q); return q; }
    var L = kind === 'acorazado' ? 70 : 46;
    bx(L, 7, 11, hull, 0, 3, 0); bx(L * 0.5, 2, 9, dk, 0, 7.5, 0); bx(10, 9, 8, hull, L * 0.1, 12, 0); bx(2.2, 8, 2.2, dk, -L * 0.1, 17, 0); bx(2.2, 8, 2.2, dk, -L * 0.2, 16, 0);
    bx(L * 0.12, 1, 6, red, L * 0.38, 7.7, 0); var tu = bx(4, 2, 4, dk, L * 0.28, 9, 0); var ba = bx(7, 0.9, 0.9, dk, L * 0.28 + 3.4, 9.5, 0);
    g.userData.L = L; return g;
  }
  CN.flotaSpawn = function (n) {
    CN.flotaClear(); var pts = (SM.MAPA && SM.MAPA.pts) || {}, c = pts.bahia_desembarco || [560, 60], s = sc(); if (!s) return;
    for (var i = 0; i < n; i++) {
      var k = i === 0 ? 'acorazado' : 'crucero', g = mkShip(k), x = c[0] + 260 + (i % 3) * 90, z = c[1] - 260 + i * 140 / Math.max(1, n - 1) * 3;
      g.position.set(x, 0.2, z); g.rotation.y = -PI / 2 + (rnd() - 0.5) * 0.3; s.add(g);
      CN.flota.push({ g: g, hp: k === 'acorazado' ? 520 : 300, max: k === 'acorazado' ? 520 : 300, vivo: true, kind: k, x: x, z: z, bob: rnd() * 6, hund: 0 });
    }
  };
  CN.flotaClear = function () { CN.flota.forEach(function (f) { if (f.g.parent) f.g.parent.remove(f.g); }); CN.flota.length = 0; };
  function tickFlota(dt) {
    for (var i = 0; i < CN.flota.length; i++) {
      var f = CN.flota[i]; f.bob += dt; if (f.vivo) { f.g.position.y = 0.2 + Math.sin(f.bob * 0.8) * 0.4; f.g.rotation.z = Math.sin(f.bob * 0.6) * 0.02; }
      else { f.hund += dt; f.g.position.y -= dt * 1.6; f.g.rotation.z += dt * 0.08; f.g.rotation.x += dt * 0.03; if (f.hund > 14 && f.g.parent) f.g.parent.remove(f.g); if (rnd() < 0.2) parts(f.g.position.x + (rnd() - 0.5) * 30, f.g.position.y + 10, f.g.position.z + (rnd() - 0.5) * 8, 0x333333, 2, 1, 4); }
    }
  }
  function dmgFlota(x, z, r, dmg) {
    CN.flota.forEach(function (f) {
      if (!f.vivo) return; if (hyp(f.g.position.x - x, f.g.position.z - z) < r + f.g.userData.L * 0.4) {
        f.hp -= dmg; parts(f.g.position.x, 8, f.g.position.z, 0xff7a20, 16, 0.9, 10);
        if (f.hp <= 0) { f.vivo = false; var n = CN.flota.filter(function (q) { return !q.vivo; }).length; emit('flota:hundido', { n: n, f: f }); sfx(45, 1.2, 'sawtooth', 0.2); }
      }
    });
  }

  /* ------------------------------------------------------------------ San Martín: disparo con estela y resonancia */
  var trails = [], rings = [];
  function rayHit(o, dir) {
    var DR = SM.DR, best = null;
    /* 1. dragones: el diapasón los «encuentra»: tolerancia de 5 m alrededor de cada zona */
    if (DR && DR.list) DR.list.forEach(function (d) {
      if (d.muerto || d.retirado) return; d.root.updateMatrixWorld(true);
      ['cuerpo', 'cabeza', 'alaI', 'alaD'].forEach(function (zn) {
        if ((zn === 'alaI' && d.alaI <= 0) || (zn === 'alaD' && d.alaD <= 0)) return;
        var v = new T3.Vector3(); (zn === 'cuerpo' ? d.o.bd : zn === 'cabeza' ? d.o.head : zn === 'alaI' ? d.o.wings[0].el : d.o.wings[1].el).getWorldPosition(v);
        var rx = v.x - o.x, ry = v.y - o.y, rz = v.z - o.z, t = rx * dir.x + ry * dir.y + rz * dir.z; if (t < 5 || t > MARTIN.alcance) return;
        var px = o.x + dir.x * t - v.x, py = o.y + dir.y * t - v.y, pz = o.z + dir.z * t - v.z, r = (zn === 'cuerpo' ? 2.1 : zn === 'cabeza' ? 1 : 2.5) * d.o.sc * (d.o.base || 1) + 5 + t * 0.006;
        if (px * px + py * py + pz * pz < r * r && (!best || t < best.t)) best = { t: t, d: d, zona: zn === 'cabeza' ? 'cuerpo' : zn };
      });
    });
    /* 2. flota */
    CN.flota.forEach(function (f) {
      if (!f.vivo) return; var rx = f.g.position.x - o.x, ry = 8 - o.y, rz = f.g.position.z - o.z, t = rx * dir.x + ry * dir.y + rz * dir.z; if (t < 5 || t > MARTIN.alcance) return;
      var px = o.x + dir.x * t - f.g.position.x, py = o.y + dir.y * t - 8, pz = o.z + dir.z * t - f.g.position.z; if (px * px + py * py + pz * pz < Math.pow(f.g.userData.L * 0.45 + 8, 2) && (!best || t < best.t)) best = { t: t, f: f };
    });
    if (best) return best;
    /* 3. terreno: marcha del rayo */
    for (var t2 = 20; t2 < MARTIN.alcance; t2 += Math.max(10, t2 * 0.04)) { var x = o.x + dir.x * t2, y = o.y + dir.y * t2, z = o.z + dir.z * t2; if (y <= gY(x, z)) return { t: t2, suelo: true }; if (y < 0) return { t: t2, suelo: true }; }
    return { t: 1200, cielo: true };
  }
  function mkTrail(a, b) {
    var L = a.distanceTo(b), m = new T3.Mesh(new T3.CylinderGeometry(0.5, 0.9, L, 8, 1, true), new T3.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.85, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide }));
    var mid = a.clone().add(b).multiplyScalar(0.5); m.position.copy(mid); m.lookAt(b); m.rotateX(PI / 2);
    var core = new T3.Mesh(new T3.CylinderGeometry(0.16, 0.22, L, 6, 1, true), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: T3.AdditiveBlending, depthWrite: false })); m.add(core);
    sc().add(m); trails.push({ m: m, t: 0.9, max: 0.9 });
  }
  function mkRing(p) {
    var g = new T3.Mesh(new T3.SphereGeometry(1, 16, 12), new T3.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.8, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide }));
    g.position.copy(p); sc().add(g); var arcs = [];
    for (var i = 0; i < 10; i++) { var gg = new T3.BufferGeometry(); gg.setAttribute('position', new T3.Float32BufferAttribute(new Float32Array(6 * 3), 3)); var l = new T3.Line(gg, new T3.LineBasicMaterial({ color: 0xe8f8ff, blending: T3.AdditiveBlending, transparent: true, depthWrite: false })); l.frustumCulled = false; sc().add(l); arcs.push(l); }
    rings.push({ g: g, t: 0, max: 1.1, p: p.clone(), arcs: arcs });
  }
  function fireMartin() {
    var B = CN.battery.martin; B.disparos++; B.carga = 0; B.enfria = MARTIN.enfria; CN.cargado = false; setHum(0);
    var mz = muzzle(new T3.Vector3()); try { cam.getWorldDirection(_fw); } catch (e) { }
    var o = cam.position.clone(), dir = _fw.clone(), h = rayHit(o, dir), end = o.clone().addScaledVector(dir, h.t);
    mkTrail(mz, end); flash(0.55, 700);
    try { if (typeof shake !== 'undefined') shake = Math.max(shake, 2.6); fovKick = -3; } catch (e) { } CN._rec = 1.4;
    sfx(38, 1.4, 'sawtooth', 0.25); sfx(700, 0.35, 'sine', 0.07); sfx(90, 0.9, 'square', 0.12);
    emit('canon:disparo', { id: 'martin' });
    /* impacto con un pequeño retardo (la estela tarda en llegar) */
    var delay = clamp(h.t / 900, 0.05, 1.2) * 1000;
    setTimeout(function () { impacto(end, h); }, delay);
  }
  function impacto(p, h) {
    mkRing(p); parts(p.x, p.y, p.z, 0xbfe6ff, 30, 0.9, 14); parts(p.x, p.y, p.z, 0xffffff, 12, 0.5, 9); sfx(34, 1.6, 'sawtooth', 0.22); sfx(1200, 0.4, 'sine', 0.05);
    var DR = SM.DR;
    if (DR) {
      if (h.d) DR.hit(h.d, MARTIN.directo, 'martin', h.zona || 'cuerpo', [p.x, p.y, p.z]);
      /* descarga de resonancia: el cristal «canta» y rompe alas y escamas en el radio */
      DR.splash(p.x, p.y, p.z, MARTIN.radio, MARTIN.resonancia, 'resonancia', { falloff: 0.55 });
    }
    if (h.f) { dmgFlota(p.x, p.z, 20, 300); }
    dmgFlota(p.x, p.z, 38, 140);
    try { if (CN.onExplosion) CN.onExplosion(p.x, p.y, p.z, 26, 400, 'martin'); } catch (e) { }
    var pp = P.g.position; if (hyp(pp.x - p.x, pp.z - p.z) < 25 && !CN.mounted) { try { hitP(30); } catch (e) { } }
  }
  function tickFX(dt) {
    for (var i = trails.length - 1; i >= 0; i--) { var t = trails[i]; t.t -= dt; var k = t.t / t.max; t.m.material.opacity = k * 0.85; t.m.scale.x = t.m.scale.z = 0.4 + k * 0.8; if (t.t <= 0) { t.m.parent.remove(t.m); trails.splice(i, 1); } }
    for (i = rings.length - 1; i >= 0; i--) {
      var r = rings[i]; r.t += dt; var k2 = r.t / r.max; r.g.scale.setScalar(2 + k2 * MARTIN.radio * 0.9); r.g.material.opacity = (1 - k2) * 0.7;
      r.arcs.forEach(function (l, j) { var a = l.geometry.attributes.position.array, ang = rnd() * 6.28, el = (rnd() - 0.3) * 1.2, R = 3 + k2 * MARTIN.radio; for (var q = 0; q < 6; q++) { var u = q / 5, rr = R * (0.3 + 0.7 * u); a[q * 3] = r.p.x + Math.cos(ang) * Math.cos(el) * rr + (rnd() - 0.5) * 2; a[q * 3 + 1] = r.p.y + Math.sin(el) * rr + (rnd() - 0.5) * 2; a[q * 3 + 2] = r.p.z + Math.sin(ang) * Math.cos(el) * rr + (rnd() - 0.5) * 2; } l.geometry.attributes.position.needsUpdate = true; l.material.opacity = (1 - k2); });
      if (r.t >= r.max) { r.g.parent.remove(r.g); r.arcs.forEach(function (l) { l.parent.remove(l); }); rings.splice(i, 1); }
    }
  }

  /* ------------------------------------------------------------------ bucle */
  var _p3 = new T3.Vector3();
  CN.tick = function (dt) {
    dt = Math.min(dt || 0.016, 0.05);
    try {
      tickShells(dt); tickFX(dt); tickFlota(dt);
      CN._rec = Math.max(0, (CN._rec || 0) - dt * 4);
      var B = CN.battery;
      if (B.jorge.cdT > 0) B.jorge.cdT -= dt;
      if (B.jorge.reload > 0) { B.jorge.reload -= dt; if (B.jorge.reload <= 0) { var n = Math.min(B.jorge.max, B.jorge.res); B.jorge.mun = n; B.jorge.res -= n; } }
      if (B.martin.enfria > 0) B.martin.enfria -= dt;
      var id = CN.mounted; if (!id) return;
      mkFX(); mkHud();
      /* el jugador queda fijo en la estación */
      var st = CN.st; P.g.position.set(st[0], st[1], st[2]); P.vy = 0; P.mvx = P.mvz = 0; try { P.g.visible = false; fpv = true; } catch (e) { }
      placeGun();
      var down = false; try { down = !!firing; } catch (e) { }
      if (id === 'jorge') {
        if (down) fireJorge();
        var j = B.jorge; hud.b.style.width = (100 * j.mun / j.max) + '%'; hud.t.textContent = j.reload > 0 ? 'RECARGANDO…' : 'Granadas de fragmentación ' + j.mun + ' / ' + j.res;
        /* marca de adelanto */
        try { cam.getWorldDirection(_fw); var tg = leadTarget(cam.position, _fw, JORGE.vel); if (tg) { _p3.set(tg.x, tg.y, tg.z).project(cam); if (_p3.z < 1) { hud.lead.style.display = 'block'; hud.lead.style.left = ((_p3.x * 0.5 + 0.5) * innerWidth) + 'px'; hud.lead.style.top = ((-_p3.y * 0.5 + 0.5) * innerHeight) + 'px'; } else hud.lead.style.display = 'none'; } else hud.lead.style.display = 'none'; } catch (e) { hud.lead.style.display = 'none'; }
      } else {
        var m = B.martin, k;
        var cup = cupula(); try { var c = cup || cupFB; if (c) { c.rotation.y = yaw; var ba = null; c.traverse && c.traverse(function (o) { if (!ba && o.name && /canon|barril|barrel|tubo/i.test(o.name)) ba = o; }); if (ba) ba.rotation.x = -pitch; } } catch (e) { }
        if (m.enfria > 0) { k = 0; hud.t.textContent = 'ENFRIANDO CÁMARA · ' + Math.ceil(m.enfria) + ' s'; hud.b.style.width = (100 * (1 - m.enfria / MARTIN.enfria)) + '%'; m.carga = 0; setHum(0); }
        else {
          if (down) { startHum(); m.carga = Math.min(1, m.carga + dt / MARTIN.carga); if (m.carga >= 1 && !CN.cargado) { CN.cargado = true; emit('canon:cargado', {}); sfx(900, 0.25, 'sine', 0.08); if (!CN._cr) { CN._cr = 1; emit('cristal', {}); } } }
          else { if (CN.cargado) { fireMartin(); m.carga = 0; } else m.carga = Math.max(0, m.carga - dt * 1.4); }
          k = m.carga; setHum(k);
          hud.b.style.width = (100 * k) + '%'; hud.t.textContent = CN.cargado ? '¡CONDENSACIÓN AL 100 %! · SOLTÁ PARA DISPARAR' : (down ? 'Condensando Aether… ' + Math.round(k * 100) + ' %' : 'Mantené FUEGO para condensar el Aether');
        }
        k = k || 0; m.vis = k;
        muzzle(_p3); glowSp.visible = k > 0.02; glowSp.position.copy(_p3); glowSp.scale.setScalar(1.2 + k * (CN.cargado ? 9 + Math.sin(performance.now() * 0.02) * 1.5 : 8)); glowSp.material.opacity = 0.35 + k * 0.65;
        mzLight.position.copy(_p3); mzLight.intensity = k * 5.5; updFilaments(_p3, k, dt); hud.glow.style.opacity = Math.min(0.9, k * 0.85);
      }
    } catch (e) { if (!CN._e) { CN._e = 1; console.warn('[SM.CN] tick', e); } }
  };
  CN.reset = function () {
    CN.dismount(); shells.forEach(function (s) { if (s.m.parent) s.m.parent.remove(s.m); }); shells.length = 0;
    trails.forEach(function (t) { if (t.m.parent) t.m.parent.remove(t.m); }); trails.length = 0; rings.forEach(function (r) { if (r.g.parent) r.g.parent.remove(r.g); r.arcs.forEach(function (l) { if (l.parent) l.parent.remove(l); }); }); rings.length = 0;
    CN.battery.jorge = { mun: 10, max: 10, res: 140, reload: 0 }; CN.battery.martin = { carga: 0, enfria: 0, disparos: 0 }; CN._cr = 0; CN.flotaClear();
    if (cupFB && cupFB.parent) cupFB.parent.remove(cupFB); cupFB = null;
  };
  console.info('[SM] sm_canon listo');
})();
