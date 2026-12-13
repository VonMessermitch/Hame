/* =========================================================================
   c211/src/c211_fase2.js — Capítulo 21/1 · FASE II
   ACONTECIMIENTOS EN TIEMPO REAL, OBJETIVOS SECUNDARIOS CON CONSECUENCIAS Y MEMORIA DE MISIÓN

   · El jugador nunca pierde el control: todo ocurre en el mundo, sin cortes, sin forzar la cámara.
   · Director por proximidad: un acontecimiento mayor y uno menor como mucho a la vez; cada uno una sola vez.
   · IA contextual compartida (idle · alert · investigate · seekCover · suppressed · retreat · assist · escort ·
     interact · complete) sobre los mismos cuerpos y poses de la vida civil (C.lifeAPI) — no hay una IA por evento.
   · Combate real con el sistema del nivel (VARESK21.kit: spFoe, blast, shell, marker): francotirador, defensa del
     radiotelegrafista, guardias del depósito, bloqueo de los civiles, artillería de apoyo.
   · Memoria (localStorage 'c211mem'): radiotelegraphist_rescued, ammo_depot_destroyed, civilians_evacuated,
     military_documents_recovered, sniper_neutralized, bridge_survivors_helped. Los actos siguientes la consultan.
   · Solo sonidos que ya están en el juego (samp34). Lo que falta se lista en C.F2_MISSING / docs.
   ========================================================================= */
(function () {
  'use strict';
  var C = window.C211 = window.C211 || {};
  var X = 240000, K = null, V = null, A = null, T3 = null;
  var F = C.f2 = { t: 0, ph: 0, mem: {}, ev: {}, running: { major: null, minor: null }, cdMinor: 20, actors: [], fx: [], stats: { started: [], done: [], ms: 0, msMax: 0 }, obj: {}, log: [] };
  var MEMK = ['radiotelegraphist_rescued', 'ammo_depot_destroyed', 'civilians_evacuated', 'military_documents_recovered', 'sniper_neutralized', 'bridge_survivors_helped'];
  C.F2_MISSING = [
    ['ev_puente_crujido.ogg', 'Crujido largo de vigas de madera bajo carga, astillado final', 'Evento A · puente de campaña (hoy: gb_wood/fs_wood con tono grave)'],
    ['ev_derrumbe_fachada.ogg', 'Desplome de mampostería y cascotes (3–4 s)', 'Evento D · derrumbe (hoy: ex_big2 + gb_stone)'],
    ['ev_bengala_encendido.ogg', 'Encendido y siseo de bengala de magnesio', 'Evento C · bengalas del cepelín (hoy: mort_launch agudo + amb_fire)'],
    ['ev_campana_golpe.ogg', 'Campana de bronce golpeada por una bala', 'Evento B · campanario'],
    ['ev_cristales_vibran.ogg', 'Ventanas que vibran / cristales que caen', 'Evento menor · explosión lejana'],
    ['ev_radio_estatica.ogg', 'Estática y pitidos de radio de campaña', 'Objetivo A · radiotelegrafista y apoyo de artillería'],
    ['vox_c211_*.ogg', 'Voces de las líneas nuevas de la Fase II (hoy solo subtítulos)', 'Todos los acontecimientos']
  ];

  var S2 = 9157;
  function rn() { S2 = (S2 * 1103515245 + 12345) & 0x7fffffff; return S2 / 0x7fffffff; }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function bh(b) { return b.h || (b.fl || 2) * 3.4; }
  function pp() { return P.g.position; }
  function dP(x, z) { var p = pp(); return Math.hypot(p.x - X - x, p.z - z); }
  function snd(n, vol, rate, x, z, reach, max) { try { if (typeof samp34 === 'function') return samp34(n, vol, rate || 1, x === undefined ? undefined : X + x, z, { reach: reach || 22, max: max || 320 }); } catch (e) { } return false; }
  function loopSnd(n, vol) { try { if (typeof samp34 === 'function') { var h = samp34(n, 0.001, 1, null, null, { loop: true }); if (h && h.gn) { h.v = vol; return h; } } } catch (e) { } return null; }
  function loopAt(h, x, z, reach) { if (!h) return; try { var g = h.v * ((typeof G !== 'undefined' && G.vol != null) ? G.vol : 0.8) / (1 + dP(x, z) / (reach || 25)); h.gn.gain.setTargetAtTime(g, ac.currentTime, 0.15); } catch (e) { } }
  function loopStop(h) { if (!h) return; try { h.gn.gain.setTargetAtTime(0, ac.currentTime, 0.2); h.s.stop(ac.currentTime + 0.8); } catch (e) { } }
  function sayQ(who, text, dur) { try { K.say(who, text, dur); } catch (e) { } }
  function radio(text, dur) { try { K.radio(text, dur); } catch (e) { } }
  function fd(t) { try { feed(t); } catch (e) { } }
  function vec(x, y, z) { return new THREE.Vector3(X + x, y, z); }
  function tracer(x, y, z, tx, ty, tz, col) { try { if (typeof trc16 === 'function') trc16(vec(x, y, z), vec(tx, ty, tz), col || 0xffe0a0); burst(X + x, y, z, 0xffd080, 2, 0.1, 2); } catch (e) { } }
  function puff(x, y, z, col, n) { try { burst(X + x, y, z, col || 0x8a7a6a, n || 5, 0.4, 3); } catch (e) { } }
  function dust(x, y, z, n, s) { try { if (typeof smoke === 'function') smoke(X + x, y, z, s || 5, 2.5 + (n || 8) * 0.12, 0x6a6052, 1.1, 0.5); } catch (e) { } }
  function shakeAdd(v) { try { shake = Math.max(shake || 0, v); } catch (e) { } }
  function flash(x, y, z, i, d, c) { try { if (typeof flashLight === 'function') flashLight(X + x, y, z, i, d, c); } catch (e) { } }
  function hurtPlayer(d) { try { if (typeof hurtP === 'function') hurtP(d); else P.hp = Math.max(1, P.hp - d); } catch (e) { } }
  /* obstáculos dinámicos (escombros del derrumbe, barricada del radiotelegrafista) */
  function obAdd(x, z, hw, hd, h) { var o = { x: X + x, z: z, hw: hw, hd: hd, h: h, c211: 1 }; obstB.push(o); return o; }
  function obDel(o) { var i = obstB.indexOf(o); if (i >= 0) obstB.splice(i, 1); }
  function freeAt(x, z, r) {
    if (K && K.landOK && !K.landOK(x, z)) return false;
    for (var i = 0; i < obstB.length; i++) { var b = obstB[i]; if (b.step || (b.y0 || 0) >= 1.6 || b.h < 0.4) continue; if (Math.abs(X + x - b.x) < b.hw + r && Math.abs(z - b.z) < b.hd + r) return false; }
    return true;
  }
  function near(x, z, r, maxR) { if (freeAt(x, z, r)) return [x, z]; for (var rr = 1; rr <= (maxR || 8); rr += 1) for (var a = 0; a < 6.28; a += 0.7) { var qx = x + Math.cos(a) * rr, qz = z + Math.sin(a) * rr; if (freeAt(qx, qz, r)) return [qx, qz]; } return null; }
  /* trabajos con barra del nivel ([E] mantenido) */
  function work(x, z, label, dur, fn, col) { try { return K.marker(x, z, label, 2.8, fn, { dur: dur || 0, color: col || 0x7ad0a0 }); } catch (e) { return null; } }
  function unwork(w) { if (!w) return; w.done = true; try { if (w.mesh) V.g.remove(w.mesh); } catch (e) { } var i = V.works.indexOf(w); if (i >= 0) V.works.splice(i, 1); }
  function foeAlive(e) { return e && e.hp > 0 && enemies.indexOf(e) >= 0; }

  /* ---------------------------------------------------------------- memoria de misión */
  function memLoad() { try { F.mem = JSON.parse(localStorage.getItem('c211mem') || '{}') || {}; } catch (e) { F.mem = {}; } F.mem.done = F.mem.done || {}; V.mem21 = F.mem; }
  function memSave() { try { localStorage.setItem('c211mem', JSON.stringify(F.mem)); } catch (e) { } }
  function memSet(k, v) { F.mem[k] = v === undefined ? 1 : v; F.mem[k + '_ph'] = F.ph; memSave(); F.log.push(k); }
  function mem(k) { return !!F.mem[k]; }
  function doneEv(id) { F.mem.done[id] = 1; memSave(); }
  C.mem = function () { return F.mem; };

  /* ---------------------------------------------------------------- IA contextual compartida */
  var SOLD = { coat: 0x3a4048, pants: 0x2e3236, hat: 'helm', hatC: 0x2c3032, trim: 0x2a2e30, puttee: 0x3a3a30, load: 'rifle' };
  function soldier(o) { var b = {}; for (var k in SOLD) b[k] = SOLD[k]; for (var k2 in (o || {})) b[k2] = o[k2]; b.sex = 'm'; return b; }
  function actor(o, x, z, f, st, pose) {
    var n = A.body(o);
    n.soldier = o.load === 'rifle' || !!o.soldier; n.st = st || 'idle'; n.idleP = pose || (n.soldier ? 'guard' : 'idle'); n.react = o.react !== false;
    n.name = o.name || ''; n.dchk = Math.random() * 0.3; n.stT = 0; n.k = Math.random() * 6;
    A.placeN(n, x, z, f || 0, n.idleP); A.show(n, true);
    F.actors.push(n);
    return n;
  }
  function setSt(n, st, goal) { n.st = st; n.stT = 0; if (goal) n.goal = goal; }
  function face(n, x, z, dt) { var a = Math.atan2(x - n.x, z - n.z); n.f += ((((a - n.f + Math.PI) % 6.2832) + 6.2832) % 6.2832 - Math.PI) * Math.min(1, (dt || 0.1) * 8); }
  function moveTo(n, gx, gz, sp, dt) {
    var dx = gx - n.x, dz = gz - n.z, d = Math.hypot(dx, dz);
    if (d > 0.08) { var s = Math.min(d, sp * dt); n.x += dx / d * s; n.z += dz / d * s; face(n, gx, gz, dt); }
    n.y0 = K.vfl(n.x, n.z);
    if (n.onBank !== undefined) n.y0 = n.onBank;
    return d;
  }
  function actorTick(n, dt, px, pz) {
    n.stT += dt; n.dchk -= dt;
    if (n.dchk <= 0) {
      n.dchk = 0.35;
      n.dz = n.react ? A.danger(n.x, n.z) : null;
      if (n.dz && n.react && /^(idle|alert|investigate|interact|complete|retreat)$/.test(n.st)) { n.back = n.st; setSt(n, 'seekCover'); n.cov = A.hideSpot(n.x, n.z); }
    }
    var sp = 0, pose = n.idleP, g = n.goal;
    switch (n.st) {
      case 'idle': pose = n.idleP; break;
      case 'alert': pose = n.soldier ? 'aim' : 'look'; if (n.look) face(n, n.look[0], n.look[1], dt); break;
      case 'investigate': sp = n.spd || 1.6; if (g && moveTo(n, g[0], g[1], sp, dt) < 0.4) { setSt(n, n.then || 'alert'); sp = 0; } pose = sp ? (sp > 2.6 ? (n.soldier ? 'run' : 'flee') : 'walk') : n.idleP; break;
      case 'seekCover':
        sp = 3.4;
        if (n.cov && moveTo(n, n.cov[0], n.cov[1], sp, dt) > 0.5) pose = n.soldier ? 'run' : 'flee';
        else { setSt(n, 'suppressed'); sp = 0; }
        break;
      case 'suppressed': pose = n.soldier ? 'crouchRifle' : 'cower'; if (!n.dz && n.stT > 3.5 && !n.pinned) setSt(n, n.back || 'alert'); break;
      case 'retreat': sp = n.spd || 3.2; if (g && moveTo(n, g[0], g[1], sp, dt) < 0.5) { setSt(n, 'complete'); sp = 0; } pose = sp ? (n.limp ? 'limp' : (n.soldier ? 'run' : 'flee')) : n.idleP; break;
      case 'assist': pose = 'kneelWork'; if (n.look) face(n, n.look[0], n.look[1], dt); break;
      case 'escort': {
        var p = pp(), tx = p.x - X - Math.sin(yaw) * -2.2, tz = p.z - Math.cos(yaw) * -2.2, d = Math.hypot(tx - n.x, tz - n.z);
        sp = d > 6 ? 3.8 : d > 2 ? 2.2 : 0;
        if (sp) { moveTo(n, tx, tz, sp, dt); try { var q = { x: X + n.x, z: n.z, y: n.y0 }; resolve(q, 0.4, n.y0); n.x = q.x - X; n.z = q.z; } catch (e) { } }
        pose = sp ? (sp > 2.6 ? (n.soldier ? 'run' : 'flee') : 'walk') : 'idle';
        if (!sp) face(n, p.x - X, p.z, dt);
        break;
      }
      case 'interact': pose = n.talkP || 'idle'; face(n, px, pz, dt); break;
      case 'complete': pose = n.doneP || n.idleP; break;
    }
    /* combate desde su propio nodo: los soldados armados que no están heridos, inmovilizados, escoltando ni de
       retirada disparan a los enemigos visibles (<= 55 m, con línea de tiro) SIN abandonar su puesto: el nodo es
       el sitio donde los dejó el acontecimiento o la cobertura que buscaron. No siguen al jugador. */
    if (n.soldier && n.load === 'rifle' && !n.hid && !n.pinned && !n.noFight && /^(idle|alert|suppressed|complete|interact)$/.test(n.st) && typeof hurt === 'function') {
      n.ft = (n.ft || 0) - dt;
      if (n.ft <= 0) {
        n.ft = 0.6; n.tgt = null;
        var wp = { x: X + n.x, y: n.y0, z: n.z }, e = K.nearestFoe(wp, 55);
        if (e && e.g && (!K.losOk || K.losOk(wp, { x: e.g.position.x, y: e.g.position.y, z: e.g.position.z }))) n.tgt = e;
      }
      if (n.tgt && foeAlive(n.tgt)) {
        var tp = n.tgt.g.position;
        face(n, tp.x - X, tp.z, dt); pose = n.st === 'suppressed' ? 'crouchRifle' : 'aim';
        n.shT = (n.shT === undefined ? 0.8 + Math.random() * 1.5 : n.shT) - dt;
        if (n.shT <= 0) {
          n.shT = 1.5 + Math.random() * 1.8; n.shots = (n.shots || 0) + 1;
          var my = n.y0 + (pose === 'crouchRifle' ? 1.05 : 1.45), mx = X + n.x + Math.sin(n.f) * 0.7, mz = n.z + Math.cos(n.f) * 0.7;
          try { trc16(new THREE.Vector3(mx, my, mz), new THREE.Vector3(tp.x + (Math.random() - 0.5) * 0.8, tp.y + 1.1, tp.z + (Math.random() - 0.5) * 0.8), 0xffd080); } catch (e1) { }
          try { if (typeof npcShot === 'function') npcShot('rifle', mx, mz); } catch (e2) { }
          var dist = Math.hypot(tp.x - mx, tp.z - mz);
          if (Math.random() < (dist < 20 ? 0.34 : 0.2)) { try { hurt(n.tgt, 40, 'b', { name: n.name || 'Soldado de Veyrn' }); F.npcHits = (F.npcHits || 0) + 1; } catch (e3) { } }
        }
      } else n.tgt = null;
    }
    if (n.poseOv) pose = n.poseOv;
    n.pose = pose;
    var dd = Math.hypot(n.x - px, n.z - pz);
    if (dd < 70) A.anim(n, dt, sp); else { n.g.position.set(X + n.x, n.y0, n.z); }
    A.show(n, dd < 110 && !n.hid);
  }
  function freeActors(list) { (list || []).forEach(function (n) { n.hid = true; A.show(n, false); var i = F.actors.indexOf(n); if (i >= 0) F.actors.splice(i, 1); try { scene.remove(n.g); } catch (e) { } }); }

  /* ---------------------------------------------------------------- recursos visuales compartidos */
  var GLOWTX = null;
  function glowTex() {
    if (GLOWTX) return GLOWTX;
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(0.25, 'rgba(255,230,170,0.75)'); r.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); GLOWTX = new THREE.CanvasTexture(c); return GLOWTX;
  }
  function glowSprite(col, s) { var m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col || 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.scale.set(s, s, 1); scene.add(m); return m; }
  function disc(r, col, op) { var m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -1.5708; scene.add(m); return m; }
  function kill3(m) { if (!m) return; try { scene.remove(m); if (m.geometry && !m.isSprite) m.geometry.dispose(); if (m.material) m.material.dispose(); } catch (e) { } }
  /* fuego persistente barato: una ráfaga de partículas del motor cada ~0,2 s, solo si el jugador está a menos de 120 m */
  function fireAt(x, y, z, life, size) { F.fx.push({ k: 'fire', x: x, y: y, z: z, t: life, s: size || 1, acc: 0, h: null }); }
  function fxTick(dt) {
    for (var i = F.fx.length - 1; i >= 0; i--) {
      var f = F.fx[i]; f.t -= dt; f.acc -= dt;
      if (f.t <= 0) { if (f.h) loopStop(f.h); F.fx.splice(i, 1); continue; }
      var d = dP(f.x, f.z);
      if (d < 120 && f.acc <= 0) {
        f.acc = 0.18;
        try { burst(X + f.x + (Math.random() - 0.5) * f.s, f.y, f.z + (Math.random() - 0.5) * f.s, Math.random() < 0.5 ? 0xff8a30 : 0xffc060, 3, 0.5, 2.2 * f.s); } catch (e) { }
        if (Math.random() < 0.3) dust(f.x, f.y + 1.5, f.z, 3, 4 * f.s);
      }
      if (d < 45 && !f.h) f.h = loopSnd('amb_fire', 0.55);
      if (f.h) { loopAt(f.h, f.x, f.z, 10); if (d > 60) { loopStop(f.h); f.h = null; } }
    }
  }

  /* =====================================================================================================
     EVENTO A — CAMIÓN EN EL PUENTE DE CAMPAÑA (canal, z = −182, actos III–IV)
     Puente de pontoneros con tres tramos; el central (pivote en su extremo este) cede bajo el camión, que sigue
     la inclinación del tablero y hunde el morro en el canal. Supervivientes en la orilla oeste.
     ===================================================================================================== */
  var BR = { z: -182, xW: 121, xE: 135, x0: 123.2, x1: 131.4, top: 0.14, span: null, ang: 0 };
  function buildBridge() {
    K.sec('c2b');
    var cz = BR.z;
    K.mt('wd', function () {
      /* tramos fijos (oeste y este) y caballetes */
      K.bx(BR.x0 - (BR.xW - 1.2), 0.22, 4.0, 0x5a4630, (BR.x0 + BR.xW - 1.2) / 2, BR.top - 0.11, cz);
      K.bx((BR.xE + 1.2) - BR.x1, 0.22, 4.0, 0x5a4630, (BR.xE + 1.2 + BR.x1) / 2, BR.top - 0.11, cz);
      for (var sd = -1; sd <= 1; sd += 2) {
        K.bx(0.14, 0.7, 0.14, 0x4a3a28, BR.x0 - 0.2, -0.3, cz + sd * 1.7); K.bx(0.14, 0.7, 0.14, 0x4a3a28, BR.x1 + 0.2, -0.3, cz + sd * 1.7);
        K.bx(BR.x0 - BR.xW + 1.2, 0.08, 0.08, 0x3a2a1a, (BR.x0 + BR.xW - 1.2) / 2, 0.85, cz + sd * 1.95);
        K.bx(BR.xE + 1.2 - BR.x1, 0.08, 0.08, 0x3a2a1a, (BR.xE + 1.2 + BR.x1) / 2, 0.85, cz + sd * 1.95);
      }
      /* pontones (barcas) bajo los caballetes */
      K.bx(1.4, 0.6, 4.6, 0x3a3226, BR.x0 - 0.2, -1.05, cz); K.bx(1.4, 0.6, 4.6, 0x3a3226, BR.x1 + 0.2, -1.05, cz);
    });
    K.signPost(BR.xW - 4.2, 1.6, cz - 3.2, 1.5708, 2.6, 0.7, 'PUENTE DE CAMPAÑA · 4 t', 0x6a5a3a);
    /* tramo central: malla propia con pivote en el extremo este (no va en los lotes: se mueve) */
    var q = PB(), L = BR.x1 - BR.x0;
    for (var i = 0; i < 12; i++) { var px = -(i + 0.5) * L / 12; pBox(q, L / 12 - 0.05, 0.12, 4.0, i === 6 || i === 7 ? 0x2a2018 : (i % 2 ? 0x5a4630 : 0x624c34), px, -0.06, 0); }
    for (var s2 = -1; s2 <= 1; s2 += 2) { pBox(q, L, 0.16, 0.22, 0x4a3a28, -L / 2, -0.22, s2 * 1.6); pBox(q, L, 0.08, 0.08, 0x3a2a1a, -L / 2, 0.7, s2 * 1.95); for (var k = 0; k < 4; k++) pBox(q, 0.08, 0.8, 0.08, 0x3a2a1a, -0.3 - k * L / 3.3, 0.35, s2 * 1.95); }
    var g = new THREE.Group(); pbMesh(q, g, VCM); g.position.set(X + BR.x1, BR.top, cz); g.rotation.z = 0.018;   /* ya combado */
    V.g.add(g); BR.span = g;
  }
  function deckY(x) { if (x <= BR.x1 && x >= BR.x0) return BR.top - Math.sin(BR.ang) * (BR.x1 - x) - 0.018 * (BR.x1 - x) * 0.5; return BR.top; }
  var EVA = {
    id: 'A_puente', major: true, ph: [2, 3], x: 100, z: -182,
    trig: function (px, pz) { return Math.hypot(px - 110, pz + 182) < 78 && px > 30; },
    start: function () {
      var S = this.S = { t: 0, st: 'drive', path: [[141.2, -236], [141.2, -192], [139.2, -184.2], [136, -182], [110, -182]], i: 1, x: 141.2, z: -236, f: 0, pitch: 0, y: 0, sp: 3.2 };
      var tr = S.truck = mkTruck16({ col: 0x4a5048 }); tr.rotation.order = 'YXZ'; scene.add(tr); tr.position.set(X + S.x, 0, S.z);
      S.eng = loopSnd('tr_move', 0.7);
      /* centinelas de la orilla oeste */
      var a = actor(soldier({ name: 'Soldado Weiler' }), 114.5, -176.5, 1.6, 'idle', 'guard'), b = actor(soldier({ name: 'Cabo Asmus' }), 113.2, -187.2, 1.2, 'idle', 'idle');
      S.guards = [a, b];
      /* los de la caja: conductor zapador y un soldado */
      S.kell = actor(soldier({ name: 'Zapador Kell', load: 'none', coat: 0x4a4a3e }), 0, 0, 0, 'complete', 'idle'); S.kell.hid = true; S.kell.react = false;
      S.ruhl = actor(soldier({ name: 'Soldado Ruhl', load: 'none', bandage: true }), 0, 0, 0, 'complete', 'idle'); S.ruhl.hid = true; S.ruhl.react = false;
      if (dP(130, -182) < 70) sayQ('Cabo Asmus', '¡Despacio con eso, Kell! ¡Ese tablero lo clavamos anoche con lo que había!', 3.4);
    },
    tick: function (dt) {
      var S = this.S, tr = S.truck; S.t += dt;
      loopAt(S.eng, S.x, S.z, 18);
      if (S.st === 'drive') {
        var w = S.path[S.i], dx = w[0] - S.x, dz = w[1] - S.z, d = Math.hypot(dx, dz), onB = S.x < BR.xE + 1.5;
        var sp = onB ? 1.3 : S.sp; if (d < 0.6) { S.i = Math.min(S.path.length - 1, S.i + 1); }
        var st = Math.min(d, sp * dt); if (d > 0.01) { S.x += dx / d * st; S.z += dz / d * st; var fa = Math.atan2(dx, dz); S.f += ((((fa - S.f + Math.PI) % 6.2832) + 6.2832) % 6.2832 - Math.PI) * Math.min(1, dt * 2.5); }
        if (onB && !S.creak) { S.creak = 1; snd('gb_wood1', 0.9, 0.55, 128, -182, 30); }
        if (onB && Math.random() < dt * 1.6) snd(pick(['fs_wood1', 'fs_wood2', 'fs_wood3']), 0.9, 0.45, S.x, S.z, 20);
        var front = S.x + Math.sin(S.f) * 3.8;
        if (front < 127.2) { S.st = 'break'; S.bt = 0; snd('gb_wood2', 1.0, 0.5, 127, -182, 40); snd('gb_wood1', 1.0, 0.42, 127, -182, 40); snd('ex_metal', 0.6, 0.55, 127, -182, 30); puff(127, 0.1, -182, 0x6a5238, 14); try { burst(X + 127, 0, -182, 0x5a4630, 18, 0.9, 6); } catch (e) { } }
      } else if (S.st === 'break') {
        S.bt += dt;
        BR.ang = Math.min(0.24, BR.ang + dt * (0.12 + S.bt * 0.6));
        if (BR.span) BR.span.rotation.z = 0.018 + BR.ang;
        /* el camión resbala hacia delante siguiendo el tablero */
        S.x = Math.max(125.9, S.x - dt * (0.6 + S.bt * 1.6));
        if (BR.ang >= 0.24 && S.x <= 126.0 && !S.hit) {
          S.hit = 1; S.st = 'sunk'; S.ht = 0;
          snd('ex_water', 1.0, 0.8, 122, -182, 40); snd('ex_metal', 1.0, 0.7, 124, -182, 40); shakeAdd(0.5);
          try { burst(X + 121.5, -0.9, -182, 0xa8b8c8, 26, 1.1, 7); burst(X + 121.5, -0.9, -182, 0xffffff, 10, 0.8, 5); } catch (e) { }
          sayQ('Soldado Weiler', '¡El puente! ¡Se ha ido el tramo con el camión dentro!', 2.8);
          S.guards.forEach(function (n, i) { n.goal = [118.8, -181 + i * 2.2]; n.then = 'alert'; n.look = [124, -182]; setSt(n, 'investigate'); n.spd = 3.4; });
        }
      } else if (S.st === 'sunk') {
        S.ht += dt;
        if (S.ht > 1.6 && !S.out) {
          S.out = 1;
          /* salen por la caja y vadean hasta la escalerilla de la orilla oeste */
          S.kell.hid = false; S.ruhl.hid = false;
          A.placeN(S.kell, 124.4, -180.8, -1.5708, 'walk', -0.75); A.placeN(S.ruhl, 124.8, -183.2, -1.5708, 'limp', -0.75);
          S.kell.onBank = -0.75; S.ruhl.onBank = -0.75; S.kell.goal = [119.6, -181]; S.ruhl.goal = [119.6, -183.4];
          setSt(S.kell, 'retreat', S.kell.goal); setSt(S.ruhl, 'retreat', S.ruhl.goal); S.kell.spd = 1.2; S.ruhl.spd = 0.9; S.ruhl.limp = true;
        }
        if (S.ht > 2.6 && !S.boom) {
          S.boom = 1;
          K.blast(X + 124.2, -182, 0.6, 3.5, 60, false); snd('ex_big1', 1, 0.9, 124, -182, 40, 500); flash(124, 2, -182, 8, 0.6, 0xff9040);
          fireAt(123.8, 0.8, -182, 70, 1.2); shakeAdd(0.8);
          sayQ('Cabo Asmus', '¡El depósito de gasolina! ¡Fuera del agua, fuera!', 2.6);
        }
        if (S.out) {
          [S.kell, S.ruhl].forEach(function (n) { if (n.x < 121.2 && n.onBank !== undefined) { delete n.onBank; } });
          if (S.ruhl.st === 'complete' && !S.sat) {
            S.sat = 1; S.ruhl.goal = null; S.ruhl.doneP = 'sitWall'; S.ruhl.x = 117.8; S.ruhl.z = -183.6; S.ruhl.f = 1.5708;
            S.kell.x = 117.6; S.kell.z = -181.6; S.kell.look = [117.8, -183.6]; setSt(S.kell, 'assist');
            S.guards.forEach(function (n, i) { n.look = [117.8, -183.4]; setSt(n, i ? 'assist' : 'alert'); if (!i) { n.x = 116; n.z = -179.2; } else { n.x = 116.4; n.z = -185; } });
            if (!mem('bridge_survivors_helped')) S.w = work(115.6, -182.6, '[E] Ayudar a los supervivientes del puente', 2.2, helpBridge);
          }
        }
        if (S.ht > 16) S.done = true;
      }
      /* colocar el camión: sobre la carretera, sobre el tablero o hundido siguiendo el tramo roto */
      var y = (S.x < BR.xE + 1.0 && S.x > BR.xW - 1.0) ? deckY(S.x) : K.vfl(S.x, S.z);
      var pitch = (S.st === 'drive') ? 0 : BR.ang * 1.05 + (S.hit ? 0.12 : 0);
      if (S.hit) y = Math.min(y, -0.85 + Math.sin(S.ht * 1.3) * 0.03);
      tr.position.set(X + S.x, y, S.z); tr.rotation.y = S.f; tr.rotation.x = pitch; tr.rotation.z = S.hit ? 0.08 : Math.sin(S.t * 9) * 0.004;
      return S.done;
    },
    end: function () { loopStop(this.S && this.S.eng); },
    /* el escenario queda: camión ardiendo y supervivientes en la orilla hasta el acto V */
    keep: function (ph) { var S = this.S; if (!S) return; if (ph >= 5) { freeActors([S.kell, S.ruhl].concat(S.guards)); unwork(S.w); } }
  };
  function helpBridge() {
    var S = EVA.S; memSet('bridge_survivors_helped');
    try { P.grenades = Math.min(6, (P.grenades || 0) + 2); P.hp = Math.min(100, P.hp + 15); } catch (e) { }
    if (S) { S.ruhl.doneP = 'sitWall'; setSt(S.kell, 'interact'); S.kell.talkP = 'point'; }
    sayQ('Zapador Kell', 'Kell, 2.ª de Pontoneros. Le debo una. Llévese estas granadas.', 3.0);
    sayQ('Zapador Kell', 'Escuche: la vanguardia de Volskaya guarda la munición de su blindado entre los dos almacenes grandes del muelle, bajo una lona. Con una carga en las cajas, salta toda la manzana.', 5.2);
    fd('★ Supervivientes del puente atendidos · +2 granadas · Kell te ha señalado el depósito de municiones');
  }

  /* =====================================================================================================
     EVENTO B — FRANCOTIRADOR EN EL CAMPANARIO (Pescadores, actos I–II)
     ===================================================================================================== */
  var TW = null;  /* {x,z, sx,sz (ventana del tirador), cover:[...]} */
  function buildTower() {
    /* en el hueco del lado sur de la calle de los Pescadores (entre casas), con la calle entera a tiro */
    var cands = [[-197, -240], [-196, -238.5], [-198, -242], [-194, -240]], spot = null;
    for (var i = 0; i < cands.length && !spot; i++) { var c = cands[i]; if (K.freeSpot(c[0], c[1], 3.4, [], true) !== false && freeAt(c[0], c[1], 3.2)) spot = c; }
    if (!spot) spot = near(-197, -240, 3.2, 8);
    if (!spot) return;
    var x = spot[0], z = spot[1], sg = 1, H = 10.8, s = 4.6, col = 0x9a9282, dk = 0x6a645a;
    K.sec('c2t');
    K.mt('st', function () {
      K.bx(s + 0.6, 0.8, s + 0.6, dk, x, 0.4, z);
      K.bx(s, H, s, col, x, H / 2 + 0.4, z);
      K.bx(s + 0.3, 0.35, s + 0.3, dk, x, H + 0.55, z);                                     /* suelo del campanario */
      for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) K.bx(0.9, 3.0, 0.9, col, x + a * (s / 2 - 0.45), H + 2.2, z + b * (s / 2 - 0.45));
      K.bx(s + 0.4, 0.4, s + 0.4, dk, x, H + 3.9, z);
      for (var k = 0; k < 4; k++) K.bx(s + 0.2 - k * 1.2, 0.7, s + 0.2 - k * 1.2, 0x5a3a2a, x, H + 4.45 + k * 0.7, z);   /* chapitel escalonado */
      K.bx(0.12, 1.2, 0.12, 0x2a2a28, x, H + 7.6, z); K.bx(0.7, 0.1, 0.1, 0x2a2a28, x, H + 7.8, z);
      K.bx(1.4, 2.4, 0.2, 0x3a2a1a, x, 1.6, z - sg * (s / 2 + 0.05));                                  /* puerta tapiada */
    });
    K.mt('ml', function () { K.cy(0.75, 0.95, 1.1, 0x6a5a30, x, H + 2.6, z, 0, 0, 0, 10); });   /* campana */
    K.ob(x, z, s / 2 + 0.3, s / 2 + 0.3, H + 0.4);
    K.sign(x, 3.6, z - sg * (s / 2 + 0.07), sg > 0 ? Math.PI : 0, 2.6, 0.5, 'CAPILLA DE SANTA VELA', 0x5a5244);
    /* sección inmovilizada en medio de la calle de los Pescadores (z ≈ −258), mirando al campanario, tras un carro y sacos */
    var cx = x - 16, cz = -258.5;
    K.sec('c2t');
    K.handcart(cx - 2.5, cz + sg * 1.0, 0.2); K.sandbag(cx + 0.4, cz + sg * 0.8, cx + 2.2, cz + sg * 0.8, 0.9); K.sandbag(cx + 2.8, cz + sg * 1.2, cx + 4.5, cz + sg * 1.0, 0.9);
    TW = { x: x, z: z, sx: x, sz: z - sg * 1.2, sy: H + 0.73, cx: cx, cz: cz, sg: sg };
  }
  var EVB = {
    id: 'B_campanario', major: true, ph: [0, 1], x: -213, z: -258,
    trig: function (px, pz) { return TW && Math.hypot(px - TW.cx, pz - TW.cz) < 62; },
    start: function () {
      var S = this.S = { t: 0, shotT: 2.0, warn: 0, adv: 0 };
      var c = TW;
      S.dorn = actor(soldier({ name: 'Alférez Dorn', coat: 0x2a3040, hat: 'kepi', hatC: 0x1a2030, trim: 0xc9a23a, load: 'clip' }), c.cx - 0.6, c.cz - c.sg * 1.6, c.sg > 0 ? 0 : Math.PI, 'suppressed', 'crouchLook');
      S.men = [];
      var pos = [[c.cx - 2.4, c.cz - c.sg * 1.2], [c.cx + 1.3, c.cz - c.sg * 1.0], [c.cx + 3.4, c.cz - c.sg * 1.4]];
      var nm = ['Soldado Fenn', 'Soldado Ortl', 'Cabo Brisk'];
      for (var i = 0; i < 3; i++) { var n = actor(soldier({ name: nm[i] }), pos[i][0], pos[i][1], c.sg > 0 ? 0 : Math.PI, 'suppressed', 'crouchRifle'); n.pinned = true; S.men.push(n); }
      S.dorn.pinned = true;
      [S.dorn].concat(S.men).forEach(function (n) { setSt(n, 'suppressed'); n.react = false; });
      /* el tirador: enemigo real del nivel, clavado en el campanario */
      S.e = K.spFoe('rifle', c.sx, c.sz, 'c211sn', { hold: true, y: c.sy, fac: 'eis' });
      if (S.e) { S.e.k8n = 'al tirador del campanario'; S.e.hp *= 0.8; }
      S.glint = glowSprite(0xfff0c0, 0.5); S.glint.position.set(X + c.sx, c.sy + 1.45, c.sz - c.sg * 0.6);
      fd('Disparos de fusil sobre la calle de los Pescadores');
    },
    tick: function (dt) {
      var S = this.S, c = TW; S.t += dt;
      var alive = foeAlive(S.e);
      if (alive) { S.e.g.position.set(X + c.sx, c.sy, c.sz); S.e.hold = [X + c.sx, c.sy, c.sz]; }
      /* destello de la mira cada pocos segundos: se le puede localizar */
      if (S.glint) S.glint.material.opacity = alive ? Math.max(0, Math.sin(S.t * 1.7)) * 0.9 : 0;
      if (alive) {
        S.shotT -= dt;
        if (S.shotT <= 0) {
          S.shotT = 3.2 + Math.random() * 2.6;
          var tgt = pick(S.men.concat([S.dorn])), ix = tgt.x + (Math.random() - 0.5) * 1.6, iz = tgt.z + c.sg * (0.9 + Math.random() * 0.3);
          tracer(c.sx, c.sy + 1.4, c.sz - c.sg * 0.5, ix, 0.9, iz, 0xfff0c0); snd('sniper', 1.0, 1, c.sx, c.sz, 40, 420);
          puff(ix, 0.8, iz, 0x8a8070, 7); snd(pick(['gb_stone1', 'gb_stone2']), 0.7, 1, ix, iz, 14);
          if (dP(ix, iz) < 14) snd('wz' + (1 + ((Math.random() * 6) | 0)), 0.7, 1);
        }
        /* un soldado intenta avanzar y le hacen volver */
        if (S.t > 5 && !S.adv) {
          S.adv = 1; var f = S.men[0]; f.pinned = false; f.goal = [f.x + 1.5, f.z + c.sg * 5]; f.then = 'suppressed'; setSt(f, 'investigate'); f.spd = 3.4;
          sayQ('Soldado Fenn', '¡Voy a por la esquina! ¡Cubridme!', 2.0);
        }
        if (S.adv === 1 && S.men[0].stT > 1.1 && S.men[0].st === 'investigate') {
          S.adv = 2; var f2 = S.men[0];
          tracer(c.sx, c.sy + 1.4, c.sz - c.sg * 0.5, f2.x + 0.4, 0.3, f2.z + c.sg * 0.3, 0xfff0c0); snd('sniper', 1.0, 1, c.sx, c.sz, 40, 420); puff(f2.x + 0.4, 0.2, f2.z + c.sg * 0.3, 0x8a8070, 10);
          f2.cov = [f2.x - 1.5, f2.z - c.sg * 5]; setSt(f2, 'seekCover'); f2.pinned = true; f2.back = 'suppressed';
          sayQ('Alférez Dorn', '¡Fenn, atrás! ¡Nadie asoma la cabeza hasta que caiga ese tirador!', 3.0);
        }
        if (!S.warn && dP(c.cx, c.cz) < 34) {
          S.warn = 1;
          sayQ('Alférez Dorn', '¡Infantería de marina! ¡El campanario de Santa Vela, la ventana de las campanas! Nos tiene clavados desde el amanecer.', 4.6);
          fd('◆ Secundario · Neutraliza al tirador del campanario de Santa Vela');
        }
        return false;
      }
      if (!S.dead) {
        S.dead = 1; S.dt = 0; memSet('sniper_neutralized');
        snd('ld_metal', 0.8, 0.7, c.sx, c.sz, 30);
        fd('★ Tirador del campanario neutralizado · la Sección Dorn avanza');
        sayQ('Alférez Dorn', '¡Ha caído! Buen tiro, marina. La Sección Dorn le debe una.', 3.0);
        sayQ('Alférez Dorn', 'Un consejo: la calle de los Toneleros, al sur de la plaza, la abandonaron al amanecer. Por ahí se llega a la Aduana sin cruzar el fuego de la MG.', 5.0);
        [S.dorn].concat(S.men).forEach(function (n, i) { n.pinned = false; n.look = [c.sx, c.sz]; setSt(n, i ? 'alert' : 'interact'); n.react = true; });
        /* munición del alférez */
        try { C.placeDoc && 0; for (var k in P.weapons) { var w = P.weapons[k]; if (w && w.max) w.reserve = (w.reserve || 0) + Math.round(w.max * 1.5); } fd('★ Dorn te reparte munición'); } catch (e) { }
      }
      S.dt += dt;
      if (S.dt > 9 && !S.go) {
        S.go = 1;
        [S.dorn].concat(S.men).forEach(function (n, i) { n.goal = [-176 + (i % 2) * 1.6, -262.5 + i * 1.1]; setSt(n, 'retreat'); n.spd = 2.8; });
        sayQ('Alférez Dorn', '¡Sección, en pie! ¡A la plaza, por parejas!', 2.4);
      }
      return S.dt > 30;
    },
    end: function () { if (this.S) { kill3(this.S.glint); this.S.glint = null; } },
    keep: function (ph) { var S = this.S; if (S && ph >= 2) freeActors([S.dorn].concat(S.men)); }
  };

  /* =====================================================================================================
     EVENTO C — CEPELÍN CLASE KAISER SOBRE LA CIUDAD (actos II–IV) con bengalas
     Reutiliza mkZep12 (cepelín Kaiser de la misión XI, 150 m). Entra por el horizonte y cruza la ciudad.
     ===================================================================================================== */
  var EVC = {
    id: 'C_kaiser', major: true, ph: [1, 3], x: 0, z: 0,
    trig: function (px, pz) { return F.phT > 25 && (F.ph > 1 || F.phT > 70); },
    start: function () {
      var p = pp(), px = p.x - X, pz = p.z;
      /* rumbo: de suroeste a noreste pasando a ~60 m del jugador; arranca a 1100 m (fuera de la niebla) */
      var dir = [0.62, -0.78], L = Math.hypot(dir[0], dir[1]); dir = [dir[0] / L, dir[1] / L];
      var nx = -dir[1], nz = dir[0], off = 60;
      var S = this.S = { t: 0, a: [px + nx * off - dir[0] * 1100, pz + nz * off - dir[1] * 1100], d: dir, sp: 21, y: 118, flares: [], fl: 0 };
      var outer = new THREE.Group(), made = null;
      try { if (typeof mkZep12 === 'function' && typeof X12 !== 'undefined') made = mkZep12(); } catch (e) { made = null; }
      if (made && made.Z) { scene.remove(made.Z); made.Z.position.set(-X12, -made.HY, 0); outer.add(made.Z); S.eng = made.ENG; S.kaiser = true; }
      else { var z0 = K.zep ? null : null; var g = new THREE.Group(); outer.add(g); S.kaiser = false; try { var zz = VARESK21.zep && VARESK21.zep(); if (zz) { scene.remove(zz); zz.position.set(0, 0, 0); zz.rotation.set(0, 0, 0); outer.add(zz); } } catch (e2) { } }
      outer.rotation.y = Math.atan2(dir[0], dir[1]);
      scene.add(outer); S.g = outer;
      S.shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }));
      S.shadow.rotation.x = -1.5708; S.shadow.scale.set(16, 75, 1); scene.add(S.shadow);
      S.h = loopSnd('zep', 0.9);
    },
    tick: function (dt) {
      var S = this.S; S.t += dt;
      var s = S.t * S.sp, x = S.a[0] + S.d[0] * s, z = S.a[1] + S.d[1] * s, y = S.y + Math.sin(S.t * 0.2) * 1.5;
      S.g.position.set(X + x, y, z); S.g.rotation.z = Math.sin(S.t * 0.35) * 0.015;
      if (S.eng) for (var i = 0; i < S.eng.length; i++) if (S.eng[i].pr) S.eng[i].pr.rotation.z += dt * 18;
      S.shadow.position.set(X + x, 0.2, z); S.shadow.rotation.z = -Math.atan2(S.d[0], S.d[1]);
      var dp = dP(x, z);
      S.shadow.material.opacity = 0.22 * Math.max(0, 1 - dp / 400);
      loopAt(S.h, x, z, 140);
      /* bengalas cuando pasa por encima del sector del jugador */
      if (dp < 260 && S.fl < 4 && S.t > (S.lastFl || 0) + 4.5) {
        S.lastFl = S.t; S.fl++;
        var fx = x + (Math.random() - 0.5) * 40, fz = z + (Math.random() - 0.5) * 40;
        var spr = glowSprite(0xffe8b0, 9), gd = disc(34, 0xffd890, 0.0);
        spr.position.set(X + fx, y - 14, fz);
        S.flares.push({ s: spr, g: gd, x: fx, z: fz, y: y - 14, t: 0, life: 26 });
        snd('mort_launch', 0.8, 1.6, fx, fz, 80, 600); flash(fx, y - 16, fz, 6, 0.5, 0xfff0c0);
        if (S.fl === 1) {
          if (S.kaiser) sayQ('Radiotelegrafista Merten', '¡Arriba! ¡Un clase Kaiser de Eisenmark! ¡Está alumbrando las calles para sus dracos!', 3.4);
          else sayQ('Radiotelegrafista Merten', '¡Cepelín encima! ¡Lanza bengalas!', 2.6);
          C.skyFlare = F.t;
        }
        if (S.fl === 2) sayQ('Sargento Hallmann', '¡Aprovechad la luz! ¡Ahora los veis, ahora os ven: moveos!', 3.0);
      }
      for (var j = S.flares.length - 1; j >= 0; j--) {
        var fl = S.flares[j]; fl.t += dt; fl.y -= dt * 2.6; fl.x += Math.sin(fl.t * 0.7) * dt * 0.8;
        var k = fl.t < 1 ? fl.t : (fl.t > fl.life - 4 ? Math.max(0, (fl.life - fl.t) / 4) : 1), fk = 0.85 + Math.random() * 0.3;
        fl.s.position.set(X + fl.x, fl.y, fl.z); fl.s.scale.setScalar(9 * k * fk); fl.s.material.opacity = k;
        var gy = K.vfl(fl.x, fl.z);
        fl.g.position.set(X + fl.x, gy + 0.25, fl.z); fl.g.material.opacity = 0.16 * k * fk * Math.min(1, 40 / Math.max(10, fl.y - gy));
        if (fl.t > fl.life || fl.y < gy + 3) { kill3(fl.s); kill3(fl.g); S.flares.splice(j, 1); }
      }
      return s > 2300 && !S.flares.length;
    },
    end: function () { var S = this.S; if (!S) return; loopStop(S.h); kill3(S.shadow); try { scene.remove(S.g); } catch (e) { } S.flares.forEach(function (f) { kill3(f.s); kill3(f.g); }); }
  };

  /* =====================================================================================================
     EVENTO D — DERRUMBE DE UNA FACHADA (calle de los Almacenes, acto IV)
     Lienzo de fachada preparado (desplomado y agrietado) que cae girando sobre su base tras el impacto;
     al tocar el suelo se cambia por un montón de escombros de lote y una caja de colisión que estrecha la calle.
     ===================================================================================================== */
  var CL = null;
  function buildCollapse() {
    /* casa ya tocada por la artillería, de pie junto a la calle de los Almacenes: planta baja maciza y la fachada del
       primer piso sin forjado detrás (se ve el cielo por las ventanas), apuntalada con dos vigas. Se busca un hueco libre. */
    var best = null;
    /* hueco entre los almacenes del lado norte (x 38–70) y, si no, del lado sur (x 34–55) */
    [[45, -139.6, 1], [44, -120.4, -1]].forEach(function (c) { if (!best && freeAt(c[0], c[1] + c[2] * 3.5, 3.0)) best = { x: c[0], z: c[1], sg: c[2] }; });
    if (!best) for (var x = -10; x <= 84; x += 4) [[-140.5, 1], [-139, 1], [-120.5, -1], [-119, -1]].forEach(function (c) {
      var z = c[0], sg = c[1];
      if (!freeAt(x, z, 4.4) || !freeAt(x, z + sg * 3.5, 3.0)) return;
      var sc = Math.abs(x - 30);
      if (!best || sc < best.sc) best = { x: x, z: z, sg: sg, sc: sc };
    });
    if (!best) return;
    var x0 = best.x, fz = best.z, sg = best.sg, w = 8.4, y0 = 3.3, h = 4.2, ry = sg > 0 ? 0 : Math.PI, col = 0x9a8e78, dk = 0x6a6050;
    var gy = K.vfl(x0, fz);
    K.sec('c2c');
    K.mt('st', function () {
      K.bx(1.3, y0, 0.55, col, x0 - w / 2 + 0.65, gy + y0 / 2, fz); K.bx(1.3, y0, 0.55, col, x0 + w / 2 - 0.65, gy + y0 / 2, fz);
      K.bx(1.2, y0, 0.55, col, x0, gy + y0 / 2, fz);
      K.bx(w, 0.6, 0.6, dk, x0, gy + y0 - 0.3, fz);
      K.bx(0.5, y0 + 1.2, 3.0, col, x0 - w / 2 + 0.25, gy + (y0 + 1.2) / 2, fz - sg * 1.5);   /* muros laterales rotos */
      K.bx(0.5, y0 + 0.4, 2.2, col, x0 + w / 2 - 0.25, gy + (y0 + 0.4) / 2, fz - sg * 1.1);
    });
    K.mt('wd', function () {
      K.bx(0.2, 0.2, 5.4, 0x4a3424, x0 - 2.2, gy + 2.3, fz + sg * 1.9, sg * 0.75, 0, 0); K.bx(0.2, 0.2, 5.4, 0x4a3424, x0 + 2.2, gy + 2.3, fz + sg * 1.9, sg * 0.75, 0, 0);
      K.bx(2.0, 2.4, 0.08, 0x2a1e14, x0 - 2.0, gy + 1.2, fz + sg * 0.05); K.bx(2.0, 2.4, 0.08, 0x2a1e14, x0 + 2.0, gy + 1.2, fz + sg * 0.05);
    });
    K.ob(x0, fz, w / 2, 0.35, y0);
    var g = new THREE.Group(), q = PB();
    pBox(q, w, h, 0.5, col, 0, h / 2, 0);
    for (var i = 0; i < 3; i++) { var wx = -w / 3 + i * w / 3; pBox(q, 1.15, 1.7, 0.56, 0x10141c, wx, h * 0.5, 0); pBox(q, 1.5, 0.16, 0.66, dk, wx, h * 0.5 - 0.93, 0.05); pBox(q, 1.4, 0.22, 0.6, dk, wx, h * 0.5 + 0.96, 0.02); }
    pBox(q, w + 0.3, 0.35, 0.7, dk, 0, h - 0.15, 0.1);
    for (var c = 0; c < 7; c++) pBox(q, 0.1, 0.9 + Math.random() * 1.2, 0.54, 0x2a2622, -w / 2 + Math.random() * w, 0.4 + Math.random() * (h - 0.8), 0.01, 0, 0, (Math.random() - 0.5) * 1.2);
    pbMesh(q, g, VCM);
    g.position.set(X + x0, gy + y0, fz); g.rotation.order = 'YXZ'; g.rotation.y = ry; g.rotation.x = 0.03;
    V.g.add(g);
    /* escombros (ocultos hasta el derrumbe) */
    var r = new THREE.Group(), q2 = PB();
    pBox(q2, w * 0.95, 0.8, 3.6, 0x7a6e5c, 0, 0.3, 2.6, 0.05, 0, 0); pBox(q2, w * 0.6, 0.7, 2.4, col, 0.5, 0.85, 2.0, -0.06, 0.1, 0.05);
    pBox(q2, w * 0.7, 0.35, 2.6, col, -0.6, 1.1, 4.0, 0.25, 0.2, 0.1);
    for (var k = 0; k < 40; k++) pBox(q2, 0.5 + Math.random() * 1.4, 0.3 + Math.random() * 0.7, 0.5 + Math.random() * 1.1, pick([col, 0x7a6e5c, dk, 0xb0a490]), (Math.random() - 0.5) * w, 0.35 + Math.random() * 0.9, 0.8 + Math.random() * 4.8, Math.random() * 0.6, Math.random() * 3, Math.random() * 0.5);
    for (var m = 0; m < 3; m++) pBox(q2, 0.25, 0.25, 3 + Math.random() * 2, 0x4a3424, (Math.random() - 0.5) * w, 0.9, 2.6, 0.3, Math.random() * 3, 0.2);
    pbMesh(q2, r, VCM); r.position.set(X + x0, gy, fz); r.rotation.y = ry; r.visible = false; V.g.add(r);
    CL = { g: g, r: r, w: w, h: h, y0: gy + y0, fz: fz, x: x0, sg: sg };
  }
  function clz(k) { return CL.fz + CL.sg * k; }
  var EVD = {
    id: 'D_derrumbe', major: true, ph: [3, 4], x: 20, z: -138,
    trig: function (px, pz) { if (!CL) return false; var d = Math.hypot(px - CL.x, pz - clz(4)); return d < 55 && d > 14; },
    start: function () {
      var S = this.S = { t: 0, a: 0.03, v: 0 };
      snd('inc_long1', 1.0, 1, CL.x, clz(3), 60, 500);
    },
    tick: function (dt) {
      var S = this.S; S.t += dt;
      if (S.t > 2.1 && !S.hit) {
        S.hit = 1;
        K.blast(X + CL.x + 1.5, clz(0.8), CL.y0 + CL.h * 0.5, 3, 0, false);
        snd('ex_big2', 1, 0.9, CL.x, CL.fz, 50, 500); dust(CL.x, CL.y0 + 2, clz(1), 14, 9); shakeAdd(1.0);
        try { burst(X + CL.x, CL.y0 + CL.h * 0.5, clz(0.6), 0x8a7e6c, 26, 1.2, 9); } catch (e) { }
        /* fragmentos sueltos (balística simple, sin física) */
        S.frag = [];
        for (var i = 0; i < 7; i++) {
          var m = new THREE.Mesh(new THREE.BoxGeometry(0.3 + Math.random() * 0.6, 0.25 + Math.random() * 0.4, 0.3 + Math.random() * 0.5), new THREE.MeshLambertMaterial({ color: 0x8a7e6c }));
          m.position.set(X + CL.x + (Math.random() - 0.5) * CL.w, CL.y0 + CL.h * (0.4 + Math.random() * 0.5), clz(0.6)); scene.add(m);
          S.frag.push({ m: m, vx: (Math.random() - 0.5) * 3, vy: 1 + Math.random() * 3, vz: CL.sg * (2 + Math.random() * 4), rv: (Math.random() - 0.5) * 8 });
        }
        /* civiles que salen corriendo del portal de al lado */
        S.civ = [];
        for (var c = 0; c < 3; c++) {
          var n = actor({ sex: c === 1 ? 'f' : 'm', load: c === 2 ? 'case' : 'none' }, CL.x + CL.w / 2 + 1.5 + c * 0.6, clz(1.2), CL.sg > 0 ? 0.1 : Math.PI, 'retreat', 'idle');
          n.goal = [CL.x + CL.w / 2 + 6 + c, clz(16)]; setSt(n, 'retreat'); n.spd = 3.4 + c * 0.2; n.react = false; S.civ.push(n);
        }
      }
      if (S.hit && !S.down) {
        S.v += dt * 2.6; S.a += S.v * dt;
        CL.g.rotation.x = S.a;
        if (S.a > 1.42) {
          S.down = 1; S.dt2 = 0;
          CL.g.visible = false; CL.r.visible = true;
          S.ob = obAdd(CL.x, clz(2.8), CL.w / 2 * 0.85, 1.9, 1.3);
          snd('gb_stone1', 1, 0.7, CL.x, clz(2), 30); snd('gb_stone3', 1, 0.6, CL.x - 2, clz(2), 30); snd('ex_far2', 0.8, 1.3, CL.x, CL.fz, 40);
          dust(CL.x, 1.2, clz(3), 18, 10); shakeAdd(0.7);
          var p = pp(), lz = (p.z - CL.fz) * CL.sg; if (Math.abs(p.x - X - CL.x) < CL.w / 2 && lz > 0 && lz < 5) { hurtPlayer(30); p.z = clz(5.6); }
          sayQ('Sargento Hallmann', '¡Atrás! ¡Se viene abajo la casa entera! ¡Por el otro lado de la calle!', 3.0);
        }
      }
      if (S.frag) for (var j = S.frag.length - 1; j >= 0; j--) {
        var f = S.frag[j]; f.vy -= 9.8 * dt; f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; f.m.position.z += f.vz * dt; f.m.rotation.x += f.rv * dt;
        if (f.m.position.y < 0.2) { puff(f.m.position.x - X, 0.2, f.m.position.z, 0x8a7e6c, 4); f.m.position.y = 0.2; f.vx = f.vy = f.vz = f.rv = 0; f.rest = (f.rest || 0) + 1; }
      }
      if (S.down) { S.dt2 += dt; if (S.dt2 > 14) return true; }
      return false;
    },
    end: function () { var S = this.S; if (S && S.frag) S.frag.forEach(function (f) { /* quedan en la calle como cascotes */ }); },
    keep: function (ph) { var S = this.S; if (S && ph >= 5) freeActors(S.civ); }
  };

  /* =====================================================================================================
     EVENTOS MENORES (contextuales): uno a la vez, con pausa entre ellos, según zona y acto
     ===================================================================================================== */
  function chat(lines, list, cb) {   /* conversación ambiental: solo si el jugador está cerca; no se acumula */
    var i = 0, t = 0;
    return function (dt) {
      t -= dt; if (i >= lines.length) return true;
      if (t <= 0) {
        var L = lines[i], who = list[L[0]];
        if (who && dP(who.x, who.z) < 16) { sayQ(who.name, L[1], L[2] || Math.max(2.2, L[1].length * 0.05)); }
        t = (L[2] || Math.max(2.2, L[1].length * 0.05)) + 0.4; i++; if (cb) cb(i);
      }
      return false;
    };
  }
  var MINOR = [
    { id: 'm_discusion', ph: [0, 2], x: -300, z: -253, start: function () {
        var p = near(-300, -253, 0.8, 8) || [-300, -253], a = actor(soldier({ name: 'Cabo Hensel' }), p[0], p[1], 1.2, 'interact', 'argue'), b = actor(soldier({ name: 'Soldado Lutz', load: 'none' }), p[0] + 1.3, p[1] + 0.3, -1.9, 'interact', 'argue');
        a.talkP = b.talkP = 'argue'; a.react = b.react = true; a.f = Math.atan2(1.3, 0.3); b.f = a.f + Math.PI; setSt(a, 'idle'); setSt(b, 'idle'); a.idleP = b.idleP = 'argue';
        this.S = { n: [a, b], c: chat([[0, 'El teniente dijo que defendiéramos la panadería hasta las doce.'], [1, '¡Y el mayor que replegáramos al muelle! ¿A cuál le hacemos caso, a la orden de las doce o a la de las doce y cuarto?'], [0, 'Al que siga vivo, Lutz.']], [a, b]) };
      }, tick: function (dt) { return this.S.c(dt) && dP(this.S.n[0].x, this.S.n[0].z) > 30; }, end: function () { freeActors(this.S.n); } },
    { id: 'm_superviv', ph: [0, 1], x: -360, z: -238, start: function () {
        var p = near(-362, -236, 1.2, 8) || [-362, -236];
        K.sec('c2m'); var o = actor(soldier({ name: 'Teniente Varga', coat: 0x2a3040, hat: 'kepi', hatC: 0x1a2030, load: 'clip' }), p[0], p[1], 0.6, 'idle', 'look');
        var s = actor(soldier({ name: 'Soldado Imre', load: 'none' }), p[0] + 1.4, p[1] - 0.6, 0.2, 'assist', 'kneelWork'); s.look = [p[0] + 1.8, p[1] - 2]; setSt(s, 'assist');
        o.idleP = 'look';
        this.S = { n: [o, s], c: chat([[0, '¿Alguien de la Cuarta Sección? ¡Golpead la pared si me oís!'], [1, 'Aquí hay una mano, mi teniente… está fría.'], [0, 'Apuntad el nombre de la chapa. Seguimos con la siguiente casa.']], [o, s]) };
      }, tick: function (dt) { return this.S.c(dt) && dP(this.S.n[0].x, this.S.n[0].z) > 35; }, end: function () { freeActors(this.S.n); } },
    { id: 'm_cruce', ph: [1, 3], x: -20, z: -207, start: function () {
        var p = pp(), base = [-24, -212];
        var S = this.S = { n: [], t: 0 };
        for (var i = 0; i < 3; i++) { var n = actor({ sex: i === 1 ? 'f' : 'm', load: i === 0 ? 'bundle' : 'none' }, base[0] - 2 + i * 0.8, base[1] - 4 - i * 0.6, 0, 'idle', 'cower'); n.react = false; n.idleP = 'cower'; S.n.push(n); }
        S.mg = [base[0] + 70, 3.5, base[1] + 4];
      }, tick: function (dt) {
        var S = this.S; S.t += dt;
        if (S.t > 1.5 && !S.go) { S.go = 1; S.n.forEach(function (n, i) { n.goal = [n.x + 1.0, n.z + 13]; n.spd = 3.8 + i * 0.3; setSt(n, 'retreat'); }); sayQ('Una mujer', '¡Ahora! ¡Corred!', 1.6); }
        if (S.go && S.t < 6 && Math.random() < dt * 7) { var n = pick(S.n), ix = n.x + (Math.random() - 0.5) * 2, iz = n.z - 1.2 - Math.random(); tracer(S.mg[0], S.mg[1], S.mg[2], ix, 0.4, iz, 0xffd090); puff(ix, 0.2, iz, 0x7a7060, 5); if (Math.random() < 0.4) snd('mg15', 0.6, 1, S.mg[0], S.mg[2], 30, 300); }
        if (S.go && S.t > 2.6 && !S.trip) { S.trip = 1; var t2 = S.n[2]; t2.poseOv = 'cower'; setTimeout(function () { t2.poseOv = null; }, 900); }
        return S.t > 14;
      }, end: function () { freeActors(this.S.n); } },
    { id: 'm_patrulla_bloqueada', ph: [2, 4], x: 20, z: -205, start: function () {
        var S = this.S = { n: [], t: 0 }, p0 = near(40, -200, 0.8, 8) || [40, -200];
        for (var i = 0; i < 3; i++) { var n = actor(soldier({ name: ['Cabo Ritter', 'Soldado Benk', 'Soldado Oller'][i] }), p0[0] + i * 1.2, p0[1] + i * 0.8, -1.5708, 'investigate', 'guard'); n.goal = [p0[0] - 14 + i, p0[1] - 1 + i * 0.6]; n.then = 'alert'; n.look = [p0[0] - 20, p0[1]]; n.spd = 1.7; S.n.push(n); }
      }, tick: function (dt) {
        var S = this.S; S.t += dt;
        if (S.t > 8 && !S.a) { S.a = 1; sayQ('Cabo Ritter', 'Tapiado con un tranvía. Por aquí no pasa ni un gato.', 2.6); }
        if (S.t > 11 && !S.b) { S.b = 1; sayQ('Soldado Benk', '¿Y por los almacenes?', 1.8); S.n.forEach(function (n, i) { n.goal = [n.x + 16, n.z + 2 + i]; setSt(n, 'retreat'); n.spd = 2.2; }); }
        return S.t > 22;
      }, end: function () { freeActors(this.S.n); } },
    { id: 'm_agua', ph: [2, 5], x: 60, z: -170, start: function () {
        var p = near(58, -166, 0.9, 8) || [58, -166], w = actor(soldier({ name: 'Soldado Teodor', load: 'none', bandage: true }), p[0], p[1], 0, 'complete', 'sitWall');
        w.doneP = 'sitWall'; w.react = false;
        var S = this.S = { n: [w], t: 0 };
        S.w = work(p[0] + 0.2, p[1] + 1.2, '[E] Darle agua de la cantimplora', 1.2, function () {
          w.doneP = 'drink'; S.ok = 1;
          sayQ('Soldado Teodor', '…Gracias. Tenga mis cargadores; con esta mano ya no los voy a usar.', 3.0);
          try { for (var k in P.weapons) { var ww = P.weapons[k]; if (ww && ww.max) ww.reserve = (ww.reserve || 0) + ww.max; } } catch (e) { }
          fd('★ Le diste agua a un herido · munición');
        });
      }, tick: function (dt) {
        var S = this.S, w = S.n[0]; S.t += dt;
        if (!S.asked && dP(w.x, w.z) < 9) { S.asked = 1; sayQ('Soldado Teodor', 'Eh… marina. ¿Le queda agua? Desde ayer no bebo.', 2.6); }
        return (S.ok && S.t > 20) || (dP(w.x, w.z) > 90 && S.t > 30);
      }, end: function () { unwork(this.S.w); freeActors(this.S.n); } },
    { id: 'm_camillero', ph: [3, 5], x: -20, z: -126, start: function () {
        var p = near(-22, -128, 1.2, 8) || [-22, -128];
        var w = actor(soldier({ name: 'Soldado herido', load: 'none', bandage: true }), p[0], p[1], 0, 'complete', 'lie'), c = actor(soldier({ name: 'Camillero Abt', load: 'none', arm: 'red' }), p[0] + 1, p[1] + 0.4, -1.5, 'assist', 'kneelWork');
        w.doneP = 'lie'; w.react = c.react = false; c.look = [p[0], p[1]]; setSt(c, 'assist');
        var S = this.S = { n: [w, c], t: 0 };
        S.w = work(p[0] + 1.6, p[1] + 1.4, '[E] Ayudar al camillero a levantarlo', 2.4, function () {
          S.ok = 1; P.hp = Math.min(100, P.hp + 25);
          sayQ('Camillero Abt', '¡Eso es, a la de tres! Gracias. Tome vendas, a usted le harán falta antes que a mí.', 3.2);
          fd('★ Ayudaste a evacuar a un herido · vendas (+25)');
          c.goal = [p[0] - 18, p[1] + 4]; setSt(c, 'retreat'); c.spd = 1.6; w.hid = true;
        });
      }, tick: function (dt) {
        var S = this.S, c = S.n[1]; S.t += dt;
        if (!S.asked && dP(c.x, c.z) < 14) { S.asked = 1; sayQ('Camillero Abt', '¡Usted! ¡Necesito otro par de manos, mi compañero cayó en la esquina!', 3.0); }
        return (S.ok && S.t > 25) || (dP(c.x, c.z) > 100 && S.t > 40);
      }, end: function () { unwork(this.S.w); freeActors(this.S.n); } },
    { id: 'm_ventanas', ph: [0, 6], x: 0, z: 0, any: true, start: function () {
        var p = pp(), S = this.S = { t: 0 }, a = Math.random() * 6.28;
        S.dir = [Math.cos(a), Math.sin(a)];
        snd(pick(['ex_far1', 'ex_far2', 'ex_far3']), 1, 0.75, p.x - X + S.dir[0] * 180, p.z + S.dir[1] * 180, 120, 600);
        flash(p.x - X + S.dir[0] * 320, 30, p.z + S.dir[1] * 320, 6, 0.8, 0xff9040);
      }, tick: function (dt) {
        var S = this.S; S.t += dt;
        if (S.t > 0.6 && !S.d) {
          S.d = 1; shakeAdd(0.35);
          /* polvo y trocitos de las fachadas más cercanas */
          var p = pp(), best = null, bd = 18;
          VARESK21.buildings.forEach(function (b) { if (b.rot) return; var d = Math.hypot(b.x - (p.x - X), b.z - p.z) - Math.max(b.w, b.d) / 2; if (d < bd) { bd = d; best = b; } });
          if (best) { var fx = Math.max(best.x - best.w / 2, Math.min(best.x + best.w / 2, p.x - X)), fz = Math.max(best.z - best.d / 2, Math.min(best.z + best.d / 2, p.z)); puff(fx, 4.5, fz, 0x9a9080, 10); dust(fx, 5, fz, 4, 3); snd('gb_stone2', 0.35, 1.5, fx, fz, 10); }
        }
        return S.t > 4;
      }, end: function () { } },
    { id: 'm_repliegue', ph: [4, 6], x: 0, z: 0, any: true, cond: function () { return F.ph >= 4; }, start: function () {
        var p = pp(), px = p.x - X, pz = p.z, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
        var S = this.S = { n: [], t: 0 }, sx = px + fx * 30, sz = pz + fz * 30, s0 = near(sx, sz, 0.8, 10);
        if (!s0) { S.t = 99; return; }
        for (var i = 0; i < 3; i++) { var n = actor(soldier({ name: ['Cabo Wendt', 'Soldado Pohl', 'Soldado Iser'][i], bandage: i === 1 }), s0[0] + i, s0[1] + i * 0.7, 0, 'retreat', 'guard'); n.goal = [px - fx * 25 + i, pz - fz * 25 + i]; n.spd = i === 1 ? 1.6 : 2.6; n.limp = i === 1; setSt(n, 'retreat'); n.react = false; S.n.push(n); }
        sayQ('Cabo Wendt', '¡Atrás, atrás! ¡Han tomado el andén tres! ¡No vayáis por ahí sin granadas!', 3.2);
      }, tick: function (dt) { this.S.t += dt; return this.S.t > 18; }, end: function () { freeActors(this.S.n); } },
    { id: 'm_mensajero', ph: [1, 2], x: -80, z: -266, start: function () {
        var p = near(-140, -300, 0.8, 8) || [-140, -300], n = actor(soldier({ name: 'Cabo mensajero', load: 'clip' }), p[0], p[1], 0.9, 'retreat', 'idle');
        n.goal = [-20, -232]; n.spd = 4.4; n.react = false; setSt(n, 'retreat');
        this.S = { n: [n], t: 0 };
      }, tick: function (dt) { var S = this.S; S.t += dt; if (!S.a && dP(S.n[0].x, S.n[0].z) < 18) { S.a = 1; sayQ('Cabo mensajero', '¡Paso! ¡Órdenes del Estado Mayor para el mayor Strand!', 2.4); } return S.t > 30 || S.n[0].st === 'complete'; }, end: function () { freeActors(this.S.n); } },
    { id: 'm_mg_ventana', ph: [3, 5], x: 0, z: 0, any: true, cond: function () { return F.ph >= 3; }, start: function () {
        /* MG enemiga que barre una calle lejana desde una ventana alta: se la oye y se ven los trazadores */
        var p = pp(), best = null;
        VARESK21.buildings.forEach(function (b) { if (b.rot || bh(b) < 7) return; var d = Math.hypot(b.x - (p.x - X), b.z - p.z); if (d > 45 && d < 90 && (!best || d < best.d)) best = { b: b, d: d }; });
        var S = this.S = { t: 0, b: best && best.b };
      }, tick: function (dt) {
        var S = this.S; S.t += dt; if (!S.b) return true;
        var b = S.b, wx = b.x, wz = b.z + b.d / 2 + 0.2, wy = bh(b) - 2.2;
        if ((S.t % 4) < 1.4 && Math.random() < dt * 12) { var ix = wx + (Math.random() - 0.5) * 14, iz = wz + 8 + Math.random() * 10; tracer(wx, wy, wz, ix, 0.2, iz, 0xffc070); puff(ix, 0.2, iz, 0x7a7060, 3); if (Math.random() < 0.35) snd('mg15', 0.9, 1, wx, wz, 40, 400); }
        return S.t > 16;
      }, end: function () { } }
  ];

  /* =====================================================================================================
     OBJETIVOS SECUNDARIOS
     ===================================================================================================== */
  /* ---- A · Radiotelegrafista atrapado (actos III–IV, casa del callejón de los Curtidores) → apoyo de artillería real en los actos siguientes ---- */
  var RA = { b: null, st: 'idle' };
  function buildRadio() {
    /* casa hueca dañada cerca de la plaza (con puerta registrada); la entrada queda tapada por una viga y cascotes */
    var best = null;
    VARESK21.buildings.forEach(function (b) { if (b.kind !== 'hollow' || !b.dp || b.c211) return; var d = Math.hypot(b.x - 48, b.z + 196); if (!best || d < best.d) best = { b: b, d: d }; });
    if (!best || best.d > 60) return;
    var b = RA.b = best.b, dp = b.dp, dn = b.dn;
    var bar = new THREE.Group(), q = PB(), ax = dn[0] ? 0 : 1;
    for (var i = 0; i < 9; i++) pBox(q, 0.4 + Math.random() * 0.6, 0.3 + Math.random() * 0.5, 0.4 + Math.random() * 0.5, pick([0x8a7e6c, 0x6a6050, 0x7a6e5c]), (Math.random() - 0.5) * 1.6 * ax + dn[0] * (Math.random() * 0.8), 0.2 + Math.random() * 0.9, (Math.random() - 0.5) * 1.6 * (1 - ax) + dn[1] * (Math.random() * 0.8));
    pBox(q, ax ? 2.2 : 0.25, 0.25, ax ? 0.25 : 2.2, 0x4a3424, 0, 1.3, 0, ax ? 0 : 0.5, 0, ax ? 0.5 : 0);
    pbMesh(q, bar, VCM); bar.position.set(X + dp[0], K.vfl(dp[0], dp[1]), dp[1]); V.g.add(bar);
    RA.bar = bar;
    RA.safe = near(62, -232, 0.8, 8) || [62, -232];
    RA.inside = [b.x + (dn[0] ? -dn[0] * (b.w / 2 - 2.2) : 2.0), b.z + (dn[1] ? -dn[1] * (b.d / 2 - 2.2) : 2.0)];
    /* lámpara de aviso que parpadea en una ventana */
    K.sign(dp[0] + (ax ? 2.6 : dn[0] * 0.2), 2.9, dp[1] + (ax ? dn[1] * 0.08 : 2.6), ax ? (dn[1] > 0 ? 0 : Math.PI) : (dn[0] > 0 ? 1.5708 : -1.5708), 1.6, 0.45, 'SOCORRO · RADIO', 0x7a2a22);
  }
  function radioLoad(ph) {
    if (!RA.b) return;
    if (mem('radiotelegraphist_rescued') || ph > 3) { radioClean(); return; }
    if (ph < 2) return;
    if (!RA.ob && RA.bar && RA.bar.visible) RA.ob = obAdd(RA.b.dp[0], RA.b.dp[1], RA.b.dn[0] ? 0.6 : 1.1, RA.b.dn[0] ? 1.1 : 0.6, 2.2);
    if (!RA.man) {
      RA.man = actor(soldier({ name: 'Radiotelegrafista Ilsen', load: 'none', coat: 0x3a4048, hat: 'cap', hatC: 0x2c3032, bandage: true }), RA.inside[0], RA.inside[1], 0, 'complete', 'radio');
      RA.man.doneP = 'radio'; RA.man.react = false;
      RA.set = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.3), new THREE.MeshLambertMaterial({ color: 0x3a3a2a })); RA.set.position.set(X + RA.inside[0] + 0.6, K.vfl(RA.inside[0], RA.inside[1]) + 0.18, RA.inside[1]); scene.add(RA.set);
    }
    if (RA.st === 'idle' || RA.st === 'blocked') {
      RA.st = RA.bar.visible ? 'blocked' : 'found';
      if (RA.bar.visible) { var dp = RA.b.dp, dn = RA.b.dn; RA.w = work(dp[0] + dn[0] * 1.6, dp[1] + dn[1] * 1.6, '[E] Despejar la viga y los cascotes de la puerta', 3.4, radioClear, 0xd0a060); }
    }
    if (RA.st === 'found' || RA.st === 'talk') { RA.st = 'found'; RA.w = work(RA.inside[0], RA.inside[1] + 1.2, '[E] Atender al radiotelegrafista', 1.4, radioTalk); }
    if (RA.st === 'defend' || RA.st === 'escort') { RA.st = 'escort'; setSt(RA.man, 'escort'); }
  }
  function radioClear() {
    RA.bar.visible = false; obDel(RA.ob); RA.ob = null;
    snd('gb_wood2', 0.9, 0.8, RA.b.dp[0], RA.b.dp[1], 15); dust(RA.b.dp[0], 1, RA.b.dp[1], 8, 4);
    RA.st = 'found';
    sayQ('Radiotelegrafista Ilsen', '¡Aquí! ¡Al fondo, junto a la radio!', 2.0);
    RA.w = work(RA.inside[0], RA.inside[1] + 1.2, '[E] Atender al radiotelegrafista', 1.4, radioTalk);
  }
  function radioTalk() {
    RA.st = 'defend'; RA.dT = 0;
    sayQ('Radiotelegrafista Ilsen', 'Ilsen, enlace de la Batería Norte. La casa se me vino encima con la radio en marcha… ¡Cuidado, vienen por la calle!', 4.2);
    fd('◆ Secundario · Defiende al radiotelegrafista y llévalo con la escuadra al callejón de los Curtidores');
    /* tres enemigos reales que bajan por la calle hacia la casa */
    var dp = RA.b.dp, dn = RA.b.dn, out = [dp[0] + dn[0] * 30, dp[1] + dn[1] * 30];
    RA.foes = [];
    var ks = ['rifle', 'smg', 'rifle'];
    for (var i = 0; i < 3; i++) { var s = near(out[0] + (i - 1) * 4 * (dn[1] ? 1 : 0), out[1] + (i - 1) * 4 * (dn[0] ? 1 : 0), 0.8, 10); if (s) { var e = K.spFoe(ks[i], s[0], s[1], 'c211ra'); if (e) RA.foes.push(e); } }
    RA.man.doneP = 'crouchAim';
  }
  function radioTick(dt) {
    if (!RA.man || RA.st === 'done') return;
    var m = RA.man;
    if (RA.st === 'blocked' && !RA.called && dP(RA.b.dp[0], RA.b.dp[1]) < 30) { RA.called = 1; sayQ('Una voz dentro de la casa', '¡Eh! ¡Aquí dentro! ¡Soy de Veyrn, estoy atrapado!', 2.8); fd('◆ Alguien pide ayuda desde una casa derrumbada'); }
    if (RA.st === 'defend') {
      RA.dT += dt;
      var alive = (RA.foes || []).filter(foeAlive).length;
      if (Math.random() < dt * 0.8 && alive) { var e = (RA.foes || []).filter(foeAlive)[0]; if (e) tracer(m.x, 1.0, m.z, e.g.position.x - X, 1.2, e.g.position.z, 0xffe0a0), snd('pistola', 0.6, 1, m.x, m.z, 15); }
      if (!alive || RA.dT > 32) {
        RA.st = 'escort'; m.doneP = 'idle'; setSt(m, 'escort'); unwork(RA.w);
        sayQ('Radiotelegrafista Ilsen', 'Despejado. Llevo la radio a cuestas; usted marque el paso, yo le sigo.', 3.0);
      }
    }
    if (RA.st === 'escort' && !RA.out) {
      /* primero sale por la puerta (dentro de la casa no puede ir en línea recta hacia el jugador) */
      var b = RA.b, dp = b.dp, dn = b.dn, din = [dp[0] - dn[0] * 1.3, dp[1] - dn[1] * 1.3], dout = [dp[0] + dn[0] * 2.0, dp[1] + dn[1] * 2.0];
      if (m.st !== 'complete') setSt(m, 'complete');
      var g = RA.pass ? dout : din, dd = moveTo(m, g[0], g[1], 2.6, dt);
      m.poseOv = 'walk';
      if (dd < 0.4) { if (!RA.pass) RA.pass = 1; else { RA.out = 1; m.poseOv = null; setSt(m, 'escort'); } }
      return;
    }
    if (RA.st === 'escort') {
      var safe = RA.safe, d = Math.hypot(m.x - safe[0], m.z - safe[1]);
      if (dP(m.x, m.z) > 45 && m.st === 'escort') { setSt(m, 'suppressed'); m.pinned = true; }
      else if (m.st !== 'escort' && dP(m.x, m.z) < 8) { m.pinned = false; setSt(m, 'escort'); }
      if (d < 7) {
        RA.st = 'done'; memSet('radiotelegraphist_rescued'); m.doneP = 'radio'; setSt(m, 'complete'); m.x = safe[0] + 1; m.z = safe[1];
        sayQ('Radiotelegrafista Ilsen', 'Gaviota a Batería Norte, ¿me reciben? …Recibido. Tengo enlace. Cuando me dé coordenadas, la batería dispara.', 4.6);
        fd('★ Radiotelegrafista a salvo · apoyo de artillería disponible en los próximos actos');
      }
    }
  }
  function radioClean() { unwork(RA.w); if (RA.ob) { obDel(RA.ob); RA.ob = null; } if (RA.man && !mem('radiotelegraphist_rescued')) { freeActors([RA.man]); RA.man = null; } if (RA.set && !mem('radiotelegraphist_rescued')) { kill3(RA.set); RA.set = null; } }
  /* consecuencia: una barrera de artillería por acto (IV a VII) sobre las posiciones enemigas del acto */
  function artilleryLoad(ph) {
    F.arty = null;
    if (!mem('radiotelegraphist_rescued')) {
      if (ph === 4 && !F.mem.noArtySaid) { F.mem.noArtySaid = 1; memSave(); K.at(9, function () { sayQ('Radiotelegrafista Merten', 'Nadie contesta en la frecuencia de la Batería Norte. Su enlace no llegó a la plaza.', 3.6); }); }
      return;
    }
    if (ph < 3 || ph > 6 || (F.mem.radiotelegraphist_rescued_ph !== undefined && ph <= F.mem.radiotelegraphist_rescued_ph)) return;
    F.arty = { t: 0, ph: ph, step: 0 };
  }
  function artilleryTick(dt) {
    var A2 = F.arty; if (!A2) return;
    A2.t += dt;
    var tag = 'p' + A2.ph;
    if (A2.step === 0 && A2.t > 10) {
      var foes = enemies.filter(function (e) { return e.hp > 0 && e.t13 === tag && Math.hypot(e.g.position.x - pp().x, e.g.position.z - pp().z) > 26; });
      if (foes.length < 2) { if (A2.t > 40) F.arty = null; return; }
      A2.step = 1; A2.tg = foes.slice(0, 5);
      radio('Gaviota a Batería Norte: grupo enemigo, cuadrícula ' + (40 + A2.ph * 7) + '-' + (12 + A2.ph * 3) + '. Fuego para efecto.', 4.2);
    }
    if (A2.step === 1 && A2.t > 15) { A2.step = 2; radio('Batería Norte a Gaviota: coordenadas confirmadas. Cuatro piezas, una salva. Disparo… ¡disparado!', 4.0); }
    if (A2.step === 2 && A2.t > 19) {
      A2.step = 3;
      A2.tg.forEach(function (e, i) { if (e.hp > 0) K.shell(e.g.position.x + (Math.random() - 0.5) * 3, e.g.position.z + (Math.random() - 0.5) * 3, 5.5, 5 + i * 0.7); });
      fd('★ Apoyo de artillería de la Batería Norte (gracias al radiotelegrafista Ilsen)');
      K.at(9, function () { sayQ('Sargento Hallmann', '¡Eso es artillería de verdad! ¡Adelante mientras siguen con la cabeza en el suelo!', 3.2); });
      F.arty = null;
    }
  }

  /* ---- B · Depósito de municiones (acto IV, entre los almacenes del muelle) ---- */
  var DP = { x: -14.5, z: -106, st: 'idle' };
  function buildDepot() {
    var s = near(DP.x, DP.z, 2.6, 6); if (s) { DP.x = s[0]; DP.z = s[1]; }
    var g = new THREE.Group(), q = PB();
    for (var i = 0; i < 3; i++) for (var j = 0; j < 2; j++) for (var k = 0; k < 2; k++) { pBox(q, 1.1, 0.6, 0.7, 0x4a5a3a, -1.2 + i * 1.2, 0.3 + k * 0.62, -0.4 + j * 0.8); pBox(q, 0.4, 0.2, 0.71, 0xb02a20, -1.2 + i * 1.2, 0.3 + k * 0.62, -0.4 + j * 0.8); }
    for (var m = 0; m < 4; m++) pCyl(q, 0.3, 0.3, 0.9, 0x3a4a2a, 2.2 + (m % 2) * 0.65, 0.45, -0.5 + ((m / 2) | 0) * 0.7, 0, 0, 0, 8);
    pBox(q, 4.6, 0.06, 2.6, 0x5a5a42, 0.2, 1.45, 0, 0.05, 0, 0.06);  /* lona */
    pbMesh(q, g, VCM); g.position.set(X + DP.x, K.vfl(DP.x, DP.z), DP.z); V.g.add(g); DP.g = g;
    var w = new THREE.Group(), q2 = PB();
    for (var n = 0; n < 14; n++) pBox(q2, 0.4 + Math.random() * 0.9, 0.15 + Math.random() * 0.3, 0.3 + Math.random() * 0.7, pick([0x1a1816, 0x2a2420, 0x3a3226]), (Math.random() - 0.5) * 5, 0.1, (Math.random() - 0.5) * 3, 0, Math.random() * 3, 0);
    pbMesh(q2, w, VCM); w.position.copy(g.position); w.visible = false; V.g.add(w); DP.wreck = w;
    DP.ob = obAdd(DP.x, DP.z, 2.6, 1.2, 1.3);
    K.sec('c2d'); K.sandbag(DP.x - 3.4, DP.z + 0.4, DP.x - 3.4, DP.z + 2.6, 0.9); K.sandbag(DP.x + 3.6, DP.z + 0.4, DP.x + 3.6, DP.z + 2.6, 0.9);
    K.sign(DP.x, 2.2, DP.z + 1.36, 0, 2.2, 0.4, 'MUNITION · NICHT RAUCHEN', 0x5a2018);
  }
  function depotLoad(ph) {
    unwork(DP.w); DP.w = null;
    if (mem('ammo_depot_destroyed')) { DP.g.visible = false; DP.wreck.visible = true; if (DP.ob) { obDel(DP.ob); DP.ob = null; } return; }
    if (ph !== 3) return;
    DP.guards = [K.spFoe('rifle', DP.x - 3, DP.z + 4, 'p3dep'), K.spFoe('smg', DP.x + 3.5, DP.z + 3.2, 'p3dep')].filter(Boolean);
    DP.w = work(DP.x, DP.z + 2.2, '[E] Colocar una carga en el depósito (con su propio explosivo)', 2.6, depotCharge, 0xd04030);
    if (mem('bridge_survivors_helped')) K.at(7, function () { sayQ('Sargento Hallmann', 'Kell dijo que el depósito de Volskaya está entre los dos almacenes grandes. Si lo volamos, mañana disparan con cuentagotas.', 4.4); fd('◆ Secundario · Depósito de municiones de Eisenmark entre los almacenes del muelle'); });
  }
  function depotCharge() {
    DP.st = 'fuse'; DP.ft = 10; DP.w = null;
    snd('g_pin', 1, 0.8); fd('★ Carga colocada · ¡aléjate! 10 s');
    sayQ('Sargento Hallmann', '¡Carga puesta! ¡Todos fuera de la manzana, ya!', 2.2);
  }
  function depotTick(dt) {
    if (DP.st !== 'fuse' && DP.st !== 'chain') return;
    if (DP.st === 'fuse') {
      var s0 = Math.ceil(DP.ft); DP.ft -= dt;
      if (Math.ceil(DP.ft) !== s0) snd('fs_metal1', 0.5, 2.0, DP.x, DP.z, 8);
      if (DP.ft <= 0) {
        DP.st = 'chain'; DP.ct = 0; DP.n = 0;
        var y = K.vfl(DP.x, DP.z) + 0.8;
        K.blast(X + DP.x, DP.z, y, 9, 320, true); snd('ex_big1', 1, 0.8, DP.x, DP.z, 80, 700); flash(DP.x, 6, DP.z, 12, 0.9, 0xffa050); shakeAdd(1.6);
        DP.g.visible = false; DP.wreck.visible = true; if (DP.ob) { obDel(DP.ob); DP.ob = null; }
        fireAt(DP.x, y, DP.z, 90, 2.2); dust(DP.x, 4, DP.z, 20, 12);
        memSet('ammo_depot_destroyed');
        fd('★ Depósito de municiones de Volskaya destruido');
      }
    } else {
      DP.ct += dt;
      if (DP.n < 6 && DP.ct > 0.45 * (DP.n + 1)) { DP.n++; var ox = (Math.random() - 0.5) * 6, oz = (Math.random() - 0.5) * 4; snd(pick(['ex_gren1', 'ex_gren2', 'ex_gren3', 'ex_big2']), 0.9, 0.9 + Math.random() * 0.3, DP.x + ox, DP.z + oz, 40, 500); try { burst(X + DP.x + ox, 2, DP.z + oz, 0xffa040, 14, 0.7, 9); } catch (e) { } flash(DP.x + ox, 3, DP.z + oz, 6, 0.3, 0xffb060); }
      if (DP.ct > 4) { DP.st = 'done'; K.at(3, function () { sayQ('Radiotelegrafista Merten', '¡Toda la manzana ardiendo! Eso no lo reponen esta noche.', 2.8); }); }
    }
  }
  /* consecuencias del depósito: menos enemigos, menos munición (disparos que fallan), patrullas y diálogos */
  function depotConsequence(ph) {
    if (!mem('ammo_depot_destroyed') || ph < 4 || ph > 6 || ph <= (F.mem.ammo_depot_destroyed_ph || 0)) return;
    var tag = 'p' + ph, list = enemies.filter(function (e) { return e.t13 === tag && e.kind21 !== 'mg' && e.kind21 !== 'officer'; }), cut = Math.floor(list.length / 3);
    for (var i = 0; i < cut; i++) { var e = list[i * 3]; try { scene.remove(e.g); } catch (er) { } var k = enemies.indexOf(e); if (k >= 0) enemies.splice(k, 1); }
    F.lowAmmo = { ph: ph, cut: cut };
    if (ph === 4) {
      K.at(6, function () { sayQ('Radiotelegrafista Merten', 'Intercepto a Volskaya: la estación pide munición a la columna de la carretera. Les contestan que el depósito del muelle ya no existe.', 4.4); });
      K.at(12, function () { sayQ('Sargento Hallmann', 'Por eso disparan con cuentagotas. Que no se os olvide quién voló ese depósito.', 3.4); });
    }
    fd('El depósito destruido se nota: ' + cut + ' enemigos menos en el sector y fuego más escaso');
  }
  function hookEshoot() {
    if (window.__c211esh || typeof window.eshoot !== 'function') return;
    var _e = window.eshoot;
    window.eshoot = function () {
      try {
        if (level === 21 && F.lowAmmo && F.ph >= F.lowAmmo.ph && Math.random() < 0.3) {
          F.misfire = (F.misfire || 0) + 1;
          if (F.misfire % 9 === 1) { var o = arguments[0]; if (o) snd('rel_start', 0.5, 1.2, o.x - X, o.z, 14); }
          return null;
        }
      } catch (e) { }
      return _e.apply(this, arguments);
    };
    window.__c211esh = 1;
  }

  /* ---- C · Civiles bloqueados en la calle de los Almacenes (acto IV) → corredor del Muelle 8 ---- */
  var EVQ = { st: 'idle', n: [], foes: [] };
  var EVQ_P = [[-56.5, -119.2], [-56.5, -92.2], [0, -91.6], [60, -91.6], [99, -91.4], [112, -91]];
  function evacLoad(ph) {
    if (mem('civilians_evacuated') || ph !== 3) { if (EVQ.n.length && ph > 3) { freeActors(EVQ.n); EVQ.n = []; } return; }
    if (!EVQ.n.length) {
      var base = near(EVQ_P[0][0], EVQ_P[0][1], 0.8, 6) || EVQ_P[0];
      for (var i = 0; i < 6; i++) {
        var n = actor({ sex: i % 2 ? 'f' : 'm', load: pick(['case', 'bundle', 'none']), scale: i === 4 ? 0.62 : undefined, old: i === 5, name: i === 1 ? 'Mujer del almacén' : '' }, base[0] + (i % 3) * 0.7 - 0.7, base[1] + ((i / 3) | 0) * 0.7, Math.PI, 'complete', 'cower');
        n.doneP = 'cower'; n.react = false; EVQ.n.push(n);
      }
    }
    EVQ.st = 'blocked';
    EVQ.foes = [['rifle', -66, -129], ['smg', -47, -133], ['rifle', -61, -137]].map(function (f) { var s = near(f[1], f[2], 0.8, 6); return s ? K.spFoe(f[0], s[0], s[1], 'c211ev') : null; }).filter(Boolean);
  }
  function evacTick(dt) {
    if (EVQ.st === 'idle' || EVQ.st === 'done' || !EVQ.n.length) return;
    var lead = EVQ.n[1];
    if (EVQ.st === 'blocked') {
      if (!EVQ.called && dP(lead.x, lead.z) < 28) { EVQ.called = 1; sayQ('Mujer del almacén', '¡No podemos salir! ¡Disparan a todo lo que se mueve en la calle!', 3.0); fd('◆ Secundario · Asegura la calle para los civiles atrapados y llévalos al corredor del Muelle 8'); }
      if (!EVQ.foes.filter(foeAlive).length && dP(lead.x, lead.z) < 7 && !EVQ.w) {
        EVQ.w = work(lead.x, lead.z + 1.2, '[E] Guiar a los civiles hacia el corredor del Muelle 8', 1.0, function () {
          EVQ.st = 'run'; EVQ.w = null;
          sayQ('Mujer del almacén', '¡Ya le oís, por el muelle! ¡Los críos delante!', 2.4);
          EVQ.n.forEach(function (n, i) { n.pi = 1; n.lag = i * 0.9; n.st = 'retreat'; n.spd = n.old ? 2.0 : 3.1; n.react = false; });
        });
      }
    }
    if (EVQ.st === 'run') {
      var arrived = 0;
      EVQ.n.forEach(function (n) {
        if (n.arr) { arrived++; return; }
        /* si hay un enemigo a menos de 14 m, se agachan donde están */
        var e = K.nearestFoe({ x: X + n.x, y: 0, z: n.z }, 11);
        if (e) { n.poseOv = 'cower'; if (!EVQ.warnT || F.t - EVQ.warnT > 14) { EVQ.warnT = F.t; sayQ('Mujer del almacén', '¡Todavía hay uno ahí delante! ¡No nos movemos hasta que caiga!', 2.8); } return; } n.poseOv = null;
        var w = EVQ_P[n.pi]; n.goal = [w[0], w[1] + (n.lag % 2) * 0.8];
        setSt(n, 'retreat', n.goal); n.st = 'retreat';
        if (Math.hypot(n.x - w[0], n.z - w[1]) < 1.6) { if (n.pi < EVQ_P.length - 1) n.pi++; else { n.arr = 1; n.hid = true; } }
      });
      if (arrived === EVQ.n.length) {
        EVQ.st = 'done'; memSet('civilians_evacuated', EVQ.n.length);
        fd('★ ' + EVQ.n.length + ' civiles llegan al corredor del Muelle 8');
        sayQ('Sargento Hallmann', 'Seis más en el muelle. No sale en ningún parte, pero cuenta.', 3.0);
      }
    }
  }
  /* consecuencias: más gente en el Muelle 8, nuevos diálogos y un estibador que enseña un acceso con un alijo */
  function evacConsequence(ph) {
    if (!mem('civilians_evacuated')) return;
    if (ph >= 4 && ph <= 4 && !F.portExtra) {
      F.portExtra = [];
      for (var i = 0; i < 5; i++) { var s = near(44 + i * 1.3, -95.5 + (i % 2) * 0.9, 0.6, 4); if (!s) continue; var n = actor({ sex: i % 2 ? 'f' : 'm', load: pick(['case', 'bundle']) }, s[0], s[1], 1.6, 'complete', i % 2 ? 'sitWall' : 'look'); n.doneP = n.idleP; F.portExtra.push(n); }
    }
    if (ph >= 5 && !F.evacExtra) {
      F.evacExtra = [];
      var c = [[444, -186.5], [448, -187.2], [452, -186.6], [456, -187.6], [460, -186.4], [450, -189], [446, -189.4]];
      c.forEach(function (q, i) { if (!K.landOK(q[0], q[1])) return; var n = actor({ sex: i % 2 ? 'f' : 'm', load: pick(['case', 'bundle', 'none']), scale: i === 3 ? 0.6 : undefined, name: i === 0 ? 'Estibador Tobber' : '' }, q[0], q[1], 0.2, 'complete', i === 0 ? 'idle' : 'look'); n.doneP = n.idleP; F.evacExtra.push(n); });
      var tob = F.evacExtra[0];
      if (tob) {
        F.tobW = work(tob.x, tob.z - 1.2, '[E] Hablar con el estibador Tobber', 0.6, function () {
          sayQ('Estibador Tobber', 'Usted sacó a mi hija del almacén. Tome: detrás de la lonja de redes, bajo la grúa caída, dejamos munición y vendas para los que vinieran después.', 5.0);
          sayQ('Estibador Tobber', 'Y por la nave de redes se sale a la carretera sin cruzar el patio de la Fortaleza. Ellos no la vigilan.', 4.2);
          cache(); F.tobW = null;
        });
      }
    }
  }
  function cache() {
    var s = near(418, -236, 0.8, 8) || [418, -236];
    var y = K.vfl(s[0], s[1]) + 0.5;
    ['ammo', 'med', 'gren', 'ammo'].forEach(function (k, i) { if (C.addPickF) C.addPickF(k, s[0] + i * 0.6, y, s[1]); });
    fd('◆ Alijo del estibador marcado junto a la grúa caída (detrás de la lonja de redes)');
    var g = glowSprite(0x9ad0ff, 1.2); g.position.set(X + s[0], y + 1.6, s[1]); F.cacheGlow = g;
  }

  /* ---- D · Documentación militar en la Aduana (actos II–III) → posición enemiga revelada y orden cambiada ---- */
  var DOC17 = { id: 'd17', t: 'Orden de despliegue · Columna Sorvin', f: 'Estado Mayor de Volskaya (copia del enlace de la Aduana)', d: '18 de octubre de 1922',
    x: 'Para el 19-X, al ponerse la Ámbar:\n\n1. Ametralladora pesada en el andén 3 de la Estación Ferroportuaria, batiendo el descampado de vías. Que no pase nadie por el centro.\n2. La infantería de marina de Eisenmark ocupa el patio sur de la Fortaleza del Muelle. No disputárselo: que ellos y los de Veyrn se desangren por el muelle.\n3. Depósito avanzado de munición entre los almacenes 2 y 3 del muelle.\n\nEl puerto debe caer antes de que zarpe el último vapor de Veyrn. No se harán prisioneros entre los infantes de marina.\n\n— Coronel Ilya Sorvin' };
  function docsBuild() {
    var b = null; VARESK21.buildings.forEach(function (q) { if (q.name === 'ADUANA DE VARESK' || (Math.abs(q.x + 80) < 1 && Math.abs(q.z + 352) < 1)) b = q; });
    var pt = b && b.loot && b.loot[4] ? b.loot[4] : [-62, 3.17, -357];
    F.docPt = [pt[0] + 0.6, (pt[1] || 3.17) + 0.86, pt[2]];
  }
  function docsLoad(ph) {
    if (mem('military_documents_recovered') || ph < 1 || ph > 2 || F.docPick) return;
    try {
      K.mt && 0;
      F.docPick = C.placeDoc(F.docPt[0], F.docPt[1], F.docPt[2], DOC17);
      if (F.docPick) F.docPick.onTake = function () {
        memSet('military_documents_recovered');
        fd('★ Documentación militar recuperada · Hallmann cambiará las órdenes de avance');
        K.at(8, function () { sayQ('Sargento Hallmann', '¿Una orden de Sorvin? Una MG en el andén tres, y Eisenmark esperándonos en el patio de la Fortaleza. Esto nos cambia el plan.', 4.4); });
      };
    } catch (e) { }
  }
  function docsConsequence(ph) {
    if (!mem('military_documents_recovered')) return;
    if (ph === 4) {
      /* posición enemiga revelada: bengala roja fija sobre la MG del andén y orden de avance modificada (morteros sobre ella) */
      var nest = (V.mgNests || []).filter(function (n) { return n.tag === 'mg4' && !n.down; })[0];
      var nx = nest ? nest.x : 165, nz = nest ? nest.z : -347;
      F.reveal = glowSprite(0xff4030, 3.5); F.reveal.position.set(X + nx, 16, nz);
      fd('◆ Posición enemiga revelada por los documentos: MG pesada en el andén 3');
      K.at(5, function () { sayQ('Sargento Hallmann', 'Cambio de órdenes: nada de cruzar por el descampado. Por el andén cubierto, pegados a los vagones. Merten, que los morteros le den a esa MG.', 5.0); });
      K.at(14, function () { radio('Morteros a Cuervo 3: objetivo del andén tres recibido. Dos proyectiles.', 3.4); try { K.shell(X + nx, nz, 4, 7); K.shell(X + nx + 2, nz - 1, 4, 8.2); } catch (e) { } });
    }
    if (ph === 5) K.at(6, function () { sayQ('Radiotelegrafista Merten', 'Los papeles de la Aduana lo decían: los marinos de Eisenmark salen del patio sur. Que el MG mire hacia allí.', 4.2); });
  }

  /* ---------------------------------------------------------------- inscripciones (narrativa ambiental) */
  var INSCR = ['MUELLE 8 →', 'AQUÍ RESISTIÓ LA 4.ª SECCIÓN · 14-X', 'NO HAY AGUA · NO HAY PAN', 'ANSELM: ESTAMOS EN LA LONJA · ILKA', '¿DÓNDE ESTÁ EL 3.er BATALLÓN?', 'REFUGIO ↓ 40 PERSONAS', 'PROHIBIDO EL PASO · MANDO DE PLAZA', 'VARESK NO SE RINDE', 'LOS DE ORLEV NO VOLVIERON', 'EL ÚLTIMO VAPOR SALE AL PONERSE LA ÁMBAR'];
  function inscriptions() {
    var cand = VARESK21.buildings.filter(function (b) { return b.kind === 'solid' && !b.rot && b.w > 7 && bh(b) > 5; });
    var used = 0, step = Math.max(1, Math.floor(cand.length / INSCR.length));
    for (var i = 0; i < cand.length && used < INSCR.length; i += step) {
      var b = cand[i], fz = b.z + b.d / 2 + 0.05;
      try { K.sign(b.x + (Math.random() - 0.5) * (b.w * 0.4), 1.9 + Math.random() * 0.6, fz, 0, Math.min(b.w * 0.6, 3.6), 0.42, INSCR[used], 0x2a2622); used++; } catch (e) { }
    }
    F.inscr = used;
  }

  /* =====================================================================================================
     DIRECTOR
     ===================================================================================================== */
  var MAJOR = [EVA, EVB, EVC, EVD];
  function evStart(e, kind) {
    try { e.start(); } catch (er) { warn(e.id, er); doneEv(e.id); return; }
    e.on = true; F.running[kind] = e; F.stats.started.push(e.id);
  }
  function evEnd(e, kind) { try { e.end && e.end(); } catch (er) { } e.on = false; doneEv(e.id); F.running[kind] = null; F.stats.done.push(e.id); if (e.keep) F.kept.push(e); if (kind === 'minor') F.cdMinor = 28 + Math.random() * 20; }
  function warn(id, e) { if (window.console) console.warn('[C211 F2]', id, e); (C.errs = C.errs || []).push('f2 ' + id + ': ' + (e && e.message)); }
  function director(dt, px, pz) {
    var M = F.running.major, m = F.running.minor;
    if (M) { var fin = false; try { fin = M.tick(dt); } catch (e) { warn(M.id, e); fin = true; } if (fin || (M.x && Math.hypot(px - M.x, pz - M.z) > 220 && M.id !== 'C_kaiser')) evEnd(M, 'major'); }
    if (m) { var fm = false; try { fm = m.tick(dt); } catch (e) { warn(m.id, e); fm = true; } if (fm) evEnd(m, 'minor'); }
    F.chk -= dt; if (F.chk > 0) return; F.chk = 0.4;
    if (!F.running.major) for (var i = 0; i < MAJOR.length; i++) { var e = MAJOR[i]; if (F.mem.done[e.id] || F.ph < e.ph[0] || F.ph > e.ph[1]) continue; if (e.trig(px, pz)) { evStart(e, 'major'); break; } }
    F.cdMinor -= 0.4;
    if (!F.running.minor && F.cdMinor <= 0 && !(F.running.major && F.running.major.id !== 'C_kaiser')) {
      var best = null, bd = 1e9;
      for (var j = 0; j < MINOR.length; j++) {
        var q = MINOR[j]; if (F.mem.done[q.id] || F.ph < q.ph[0] || F.ph > q.ph[1] || (q.cond && !q.cond())) continue;
        var d = q.any ? 60 + Math.random() * 30 : Math.hypot(px - q.x, pz - q.z);
        if (d < (q.any ? 200 : 55) && d < bd) { bd = d; best = q; }
      }
      if (best) evStart(best, 'minor');
    }
  }

  /* ---------------------------------------------------------------- módulo */
  var MOD = {
    id: 'fase2',
    build: function (kit) {
      K = kit; V = kit.V || VARESK21.V; X = VARESK21.X21; A = C.lifeAPI;
      F.kept = []; F.chk = 0;
      var steps = [buildBridge, buildTower, buildCollapse, buildRadio, buildDepot, docsBuild, inscriptions];
      steps.forEach(function (f) { try { f(); } catch (e) { warn(f.name, e); } });
      memLoad();
    },
    load: function (ph, cp) {
      if (!A) return;
      F.ph = ph; F.phT = 0;
      if (ph === 0 && !cp) {   /* partida nueva: memoria y acontecimientos desde cero */
        F.mem = { done: {} }; memSave(); V.mem21 = F.mem;
        F.portExtra = F.evacExtra = null;
      }
      if (!F.mem.done) F.mem.done = {};
      hookEshoot();
      /* un acontecimiento en curso al recargar un punto de control se da por terminado (no se repite) */
      ['major', 'minor'].forEach(function (k) { if (F.running[k]) evEnd(F.running[k], k); });
      F.kept.forEach(function (e) { try { e.keep(ph); } catch (er) { } });
      F.lowAmmo = null;
      var steps = [radioLoad, depotLoad, evacLoad, docsLoad, artilleryLoad, depotConsequence, evacConsequence, docsConsequence, sniperConsequence];
      steps.forEach(function (f) { try { f(ph); } catch (e) { warn(f.name, e); } });
      if (mem('ammo_depot_destroyed') && ph >= 4) F.lowAmmo = F.lowAmmo || { ph: 4 };
    },
    tick: function (dt, p) {
      if (!A || (V && V.mode === 'bs')) return;
      var t0 = performance.now();
      F.t += dt; F.phT += dt;
      var px = p.x - X, pz = p.z;
      director(dt, px, pz);
      for (var i = F.actors.length - 1; i >= 0; i--) { try { actorTick(F.actors[i], dt, px, pz); } catch (e) { warn('actor', e); F.actors.splice(i, 1); } }
      try { radioTick(dt); } catch (e) { warn('radio', e); }
      try { depotTick(dt); } catch (e) { warn('depot', e); }
      try { evacTick(dt); } catch (e) { warn('evac', e); }
      try { artilleryTick(dt); } catch (e) { warn('arty', e); }
      fxTick(dt);
      if (F.reveal) F.reveal.material.opacity = 0.6 + Math.sin(F.t * 4) * 0.35;
      var ms = performance.now() - t0; F.stats.ms = F.stats.ms * 0.95 + ms * 0.05; F.stats.msMax = Math.max(F.stats.msMax, ms);
    },
    leave: function () {
      ['major', 'minor'].forEach(function (k) { if (F.running[k]) evEnd(F.running[k], k); });
      F.actors.slice().forEach(function (n) { A && A.show(n, false); });
      F.fx.forEach(function (f) { if (f.h) loopStop(f.h); }); F.fx.length = 0;
    },
    endHtml: function () {
      var M = F.mem, y = function (k) { return M[k] ? '<b style="color:#9ad07a">sí</b>' : '<b style="color:#c08a6a">no</b>'; };
      return '<br><b style="color:#e0b050">Decisiones en Varesk</b><br>' +
        '• Radiotelegrafista Ilsen rescatado: ' + y('radiotelegraphist_rescued') + '<br>' +
        '• Depósito de municiones volado: ' + y('ammo_depot_destroyed') + '<br>' +
        '• Civiles del almacén evacuados: ' + y('civilians_evacuated') + '<br>' +
        '• Documentación de Hecht recuperada: ' + y('military_documents_recovered') + '<br>' +
        '• Tirador del campanario neutralizado: ' + y('sniper_neutralized') + '<br>' +
        '• Supervivientes del puente atendidos: ' + y('bridge_survivors_helped') + '<br>';
    }
  };
  /* consecuencia del francotirador: la Sección Dorn limpia el flanco oeste de la plaza en el acto II */
  function sniperConsequence(ph) {
    if (ph !== 1 || !mem('sniper_neutralized')) return;
    var west = enemies.filter(function (e) { return e.t13 === 'p1' && e.g.position.x - X < -95; }).slice(0, 2);
    west.forEach(function (e) { try { scene.remove(e.g); } catch (er) { } var i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1); });
    var sq = [];
    [[-150, -300], [-148.5, -296.5], [-151, -293]].forEach(function (q, i) { var s = near(q[0], q[1], 0.6, 5); if (s) { var n = actor(soldier({ name: i ? 'Soldado de Dorn' : 'Alférez Dorn', load: i ? 'rifle' : 'clip' }), s[0], s[1], 1.4, 'alert', i ? 'crouchAim' : 'point'); n.idleP = i ? 'crouchAim' : 'point'; setSt(n, 'idle'); sq.push(n); } });
    F.dornPlaza = sq;
    if (west.length) K.at(4, function () { sayQ('Alférez Dorn', '¡Marina! La Sección Dorn le cubre el flanco oeste de la plaza. ¡Dos menos por este lado!', 3.6); });
    F.kept.push({ keep: function (p) { if (p >= 2) freeActors(F.dornPlaza || []); } });
  }

  C.mods = C.mods || []; C.mods.push(MOD);
  C.f2Test = function () {
    return { mem: F.mem, running: { major: F.running.major && F.running.major.id, minor: F.running.minor && F.running.minor.id }, done: F.stats.done, started: F.stats.started,
      actors: F.actors.length, fx: F.fx.length, ms: +F.stats.ms.toFixed(3), msMax: +F.stats.msMax.toFixed(1), tower: TW, collapse: CL ? { x: CL.x, fz: CL.fz, w: CL.w, sg: CL.sg } : null, radio: RA.b ? { id: RA.b.id, st: RA.st, dp: RA.b.dp } : null,
      depot: { x: DP.x, z: DP.z, st: DP.st }, evac: EVQ.st, inscr: F.inscr, errs: (C.errs || []).filter(function (e) { return /^f2/.test(e); }) };
  };
  C.f2 = F; C.f2.EV = { A: EVA, B: EVB, C: EVC, D: EVD, minor: MINOR }; F.dbg = function () { return { CL: CL, DP: DP, RA: RA, EVQ: EVQ, BR: BR, TW: TW }; }; F.dbg = function () { return { CL: CL, DP: DP, RA: RA, EVQ: EVQ, BR: BR, TW: TW }; };
})();
