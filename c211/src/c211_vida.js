/* =========================================================================
   c211/src/c211_vida.js — Capítulo 21/1 «Varesk sitiada» · VIDA CIVIL Y DE RETAGUARDIA
   Civiles que huyen hacia el Muelle 8 y se esconden cuando hay disparos, camilleros, puesto de socorro,
   prisioneros con custodia (se puede hablar con ellos), vecinos que no se van, la oficial del puerto con las
   familias, heridos y multitud de evacuación.

   IA mínima y barata: máquina de estados por grupo (caminar · esconderse · reagruparse), comprobación de
   peligro 3 veces por segundo, animación por ángulos de articulación. Cuerpos de mkSoldier del juego con
   ropa civil; un fondo fijo de cuerpos para los grupos que caminan (se reutilizan, no se crean y destruyen).
   Las escenas fijas se crean la primera vez que el jugador se acerca y se ocultan cuando se aleja.
   ========================================================================= */
(function () {
  'use strict';
  var C = window.C211 = window.C211 || {};
  var X = 240000, K = null, V = null;
  var L = C.life = { pool: [], groups: [], scenes: {}, q: [], doors: [], stats: { bodies: 0, active: 0, cower: 0, spawnMs: 0 }, ph: 0, t: 0 };
  /* documentos reservados para escenas al aire libre (lootPass no los usa) */
  C.RESERVED = ['d08', 'd09', 'd13', 'd16', 'd10'];

  var S2 = 7331;
  function rn() { S2 = (S2 * 1103515245 + 12345) & 0x7fffffff; return S2 / 0x7fffffff; }
  function pick(a) { return a[(rn() * a.length) | 0]; }
  function det() { try { return (typeof G !== 'undefined' && G.detail !== undefined) ? +G.detail : 1; } catch (e) { return 1; } }

  /* ---------------------------------------------------------------- cuerpos */
  var COAT_M = [0x4a3a2a, 0x3a3a3a, 0x5a4a3a, 0x2a2a32, 0x6a5a48, 0x4a4a52, 0x5a3a2a, 0x3a4a5a, 0x2e2a26];
  var COAT_F = [0x5a2a2a, 0x3a3a4a, 0x4a4a3a, 0x6a5a4a, 0x2a2a2a, 0x5a4a5a, 0x3a4a3a];
  var SKIRT = [0x2a2a2a, 0x3a2a22, 0x4a3a3a, 0x2a3040, 0x5a4a3a];
  var SCARF = [0x8a3a30, 0x6a6a5a, 0x3a4a6a, 0xb0a888, 0x5a3a4a, 0x2a2a2a];
  function add(par, fn) { var q = PB(); fn(q); return pbMesh(q, par, VCM); }
  function body(o) {
    var f = o.sex === 'f', g = mkSoldier({
      coat: o.coat || (f ? pick(COAT_F) : pick(COAT_M)), pants: o.pants || (f ? 0x2a2622 : pick([0x2a2622, 0x3a342c, 0x2a2a30, 0x4a4036])),
      hat: o.hat || (f ? 'none' : pick(['cap', 'cap', 'none', 'kepi'])), hatC: o.hatC || pick([0x2a2a2a, 0x3a3226, 0x4a4036]),
      trim: o.trim || 0x3a3226, tab: o.tab || 0x3a3226, pack: false, face: f ? 0 : undefined, puttee: o.puttee || 0x2a2420, leather: 0x2a1a10, scale: o.scale || (0.95 + rn() * 0.08)
    });
    var u = g.userData;
    if (f) {
      add(u.b, function (q) { pBox(q, 0.6, 0.62, 0.46, o.skirt || pick(SKIRT), 0, -0.34, 0); pBox(q, 0.66, 0.08, 0.5, 0x1a1a1a, 0, -0.62, 0); });
      /* cabeza femenina (v30: moño, melena o trenza, labios y pestañas); el pañuelo sólo en algunas, sobre el pelo */
      try { if (typeof femHead30 === 'function') femHead30({ u: u }, o.fhead !== undefined ? o.fhead : (rn() * 3) | 0); } catch (e) { }
      if (o.scarf || (o.old && rn() < 0.8) || rn() < 0.3) add(u.hd, function (q) { var c = o.scarf || pick(SCARF); pBox(q, 0.42, 0.14, 0.44, c, 0, 0.4, -0.03); pBox(q, 0.4, 0.32, 0.08, c, 0, 0.2, -0.24); });
    }
    if (o.load === 'case') add(u.mR, function (q) { pBox(q, 0.14, 0.38, 0.52, pick([0x5a3a22, 0x3a2a1a, 0x6a4628]), 0, -0.24, 0); pBox(q, 0.04, 0.06, 0.12, 0x1a1a1a, 0, -0.03, 0); });
    else if (o.load === 'bundle') add(u.ch, function (q) { pBox(q, 0.52, 0.42, 0.32, pick([0xb0a888, 0x8a7a5a, 0x6a5a4a]), 0, 0.42, -0.3); });
    else if (o.load === 'cane') add(u.mR, function (q) { pCyl(q, 0.022, 0.022, 0.95, 0x3a2a1a, 0, -0.42, 0.1, 0.2, 0, 0, 5); });
    else if (o.load === 'rifle') u.mR.add(mkGun('rifle'));
    else if (o.load === 'clip') add(u.mL, function (q) { pBox(q, 0.26, 0.34, 0.03, 0x6a5236, 0, -0.12, 0.08); pBox(q, 0.22, 0.28, 0.01, 0xe8e0c8, 0, -0.12, 0.1); });
    if (o.arm === 'red') add(u.aL, function (q) { pBox(q, 0.135, 0.12, 0.135, 0xf2f2ee, 0, -0.12, 0); pBox(q, 0.14, 0.04, 0.14, 0xb8231c, 0, -0.12, 0); pBox(q, 0.04, 0.12, 0.14, 0xb8231c, 0, -0.12, 0); });
    if (o.bandage) add(u.hd, function (q) { pBox(q, 0.4, 0.1, 0.42, 0xece6d6, 0, 0.3, 0); });
    g.visible = false;
    scene.add(g);
    L.stats.bodies++;
    var n = { g: g, u: u, t: rn() * 9, pose: 'idle', f: 0, x: 0, z: 0, y0: 0, sp: o.sp || (f ? 3.0 + rn() * 0.5 : 3.4 + rn() * 0.7), vis: false, sex: o.sex, old: !!o.old, load: o.load, k: 0 };
    if (o.old) n.sp = 1.9 + rn() * 0.3;
    if (o.load === 'case') n.sp *= 0.9;
    return n;
  }

  /* ---------------------------------------------------------------- poses (ángulos de articulación, mezcla suave) */
  var PZ = {
    idle: function (n, t) { return { AR: 0.06 + Math.sin(t * 0.9) * 0.03, AL: 0.06, ER: -0.18, EL: -0.18, HY: Math.sin(t * 0.37) * 0.35, BX: n.old ? 0.22 : 0 }; },
    look: function (n, t) { return { AR: 0.06, AL: 0.06, ER: -0.18, EL: -0.18, HY: Math.sin(t * 0.8) * 0.6, HX: -0.1, BX: n.old ? 0.22 : 0 }; },
    walk: function (n, t, sp) {
      var ph = t * (sp > 2.4 ? 11 : 7.5) * (n.old ? 0.8 : 1), a = sp > 2.4 ? 0.7 : 0.5, s = Math.sin(ph);
      var o = { L1: s * a, L2: -s * a, K1: Math.max(0, Math.sin(ph + 1.4)) * a * 1.3, K2: Math.max(0, Math.sin(ph + 4.54)) * a * 1.3,
        AR: -s * 0.35, AL: s * 0.35, ER: -0.25, EL: -0.25, BY: 0.8 + Math.abs(Math.cos(ph)) * 0.035, BX: n.old ? 0.25 : (sp > 2.4 ? 0.2 : 0.04) };
      if (n.load === 'case') { o.AR = 0.05; o.ER = 0; }
      if (n.load === 'cane') { o.AR = -0.35 - Math.max(0, s) * 0.2; o.ER = -0.2; }
      if (n.load === 'rifle') { o.AR = -0.9; o.ER = -0.8; o.AL = -1.0; o.EL = -0.9; o.ALY = -0.45; }
      return o;
    },
    /* huida: zancada larga, cadencia alta, torso hacia delante, brazos bombeando; quien carga va torcido hacia la valija */
    flee: function (n, t, sp) {
      if (n.old) {   /* anciano: paso corto y rápido, encorvado, bastón por delante */
        var ph0 = t * 9.5, s0 = Math.sin(ph0);
        return { L1: s0 * 0.45, L2: -s0 * 0.45, K1: Math.max(0, Math.sin(ph0 + 1.4)) * 0.7, K2: Math.max(0, Math.sin(ph0 + 4.54)) * 0.7,
          AR: -0.55 - Math.max(0, s0) * 0.3, ER: -0.3, AL: s0 * 0.4 - 0.1, EL: -0.6, BX: 0.42, BY: 0.78 + Math.abs(Math.cos(ph0)) * 0.03, HX: -0.25, HY: n.lookB || 0 };
      }
      var ph = t * (8.5 + sp * 1.25), s = Math.sin(ph), a = 0.78 + Math.min(0.25, (sp - 3) * 0.12);
      var o = { L1: s * a, L2: -s * a, K1: Math.max(0, Math.sin(ph + 1.3)) * a * 1.6, K2: Math.max(0, Math.sin(ph + 4.44)) * a * 1.6,
        AR: -s * 0.85 - 0.25, AL: s * 0.85 - 0.25, ER: -1.35, EL: -1.35, BY: 0.8 + Math.abs(Math.cos(ph)) * 0.07,
        BX: 0.3 + Math.abs(s) * 0.04, HX: -0.22, HY: n.lookB || 0 };
      if (n.load === 'case') { o.AR = 0.12; o.ER = -0.05; o.ARY = 0; o.BX = 0.24; o.AL = s * 1.0 - 0.3; }
      if (n.load === 'bundle') { o.AR = -0.9; o.AL = -0.9; o.ER = -1.6; o.EL = -1.6; }
      if (n.child) { o.AR = -0.4 - s * 0.5; o.AL = -0.9 - s * 0.3; o.HX = -0.1; }
      if (n.lookB) { o.BX *= 0.6; }
      return o;
    },
    carry: function (n, t, sp) { var o = PZ.walk(n, t, sp); o.AR = -0.42; o.AL = -0.42; o.ER = -0.2; o.EL = -0.2; o.BX = 0.08; return o; },
    cower: function (n, t) { return { Y: -0.34, L1: -1.3, L2: -1.25, K1: 2.0, K2: 2.05, BX: 0.6, AR: -2.4, AL: -2.4, ER: -1.6, EL: -1.6, HX: 0.5, HY: Math.sin(t * 3) * 0.08 }; },
    crouchLook: function (n, t) { return { Y: -0.34, L1: -1.3, L2: -1.25, K1: 2.0, K2: 2.05, BX: 0.35, AR: -0.6, AL: -0.5, ER: -0.8, EL: -0.8, HY: Math.sin(t * 0.6) * 0.5 }; },
    sitWall: function (n, t) { return { Y: -0.68, L1: -1.5, L2: -1.45, K1: 0.08, K2: 0.3, BX: -0.12, AR: -0.25, AL: -0.3, ER: -0.7, EL: -0.6, HX: 0.15 + Math.sin(t * 0.3) * 0.05, HY: Math.sin(t * 0.21) * 0.2 }; },
    sitHands: function (n, t) { return { Y: -0.68, L1: -1.5, L2: -1.5, K1: 0.5, K2: 0.45, BX: 0.05, AR: -2.75, AL: -2.75, ER: -1.95, EL: -1.95, ARY: 0.5, ALY: -0.5, HX: 0.25, HY: Math.sin(t * 0.25 + n.k) * 0.25 }; },
    sitChair: function (n, t) { return { Y: -0.33, L1: -1.45, L2: -1.4, K1: 1.45, K2: 1.4, AR: -0.6, AL: -0.6, ER: -0.9, EL: -0.9, BX: n.old ? 0.2 : 0.05, HY: Math.sin(t * 0.3) * 0.3 }; },
    kneelWork: function (n, t) { var w = Math.max(0, Math.sin(t * 5)) * 0.25; return { Y: -0.38, L1: -1.5, K1: 1.55, L2: 0.15, K2: 1.6, AR: -1.25 + w, AL: -1.2 + w * 0.6, ER: -0.45, EL: -0.45, BX: 0.5, HX: 0.45 }; },
    lie: function (n, t) { return { RX: -1.5708, Y: 0.14, AR: 0.15, AL: 0.15, ER: -0.2, EL: -0.25 + Math.sin(t * 0.5) * 0.05, HY: 0.3 }; },
    guard: function (n, t) { return { AR: -0.9, ER: -0.8, AL: -1.0, EL: -0.9, ALY: -0.45, ARY: 0.1, HY: Math.sin(t * 0.35) * 0.4 }; },
    /* Fase II: soldados y personajes de los acontecimientos */
    aim: function (n, t) { return { AR: -1.45, ER: -0.15, AL: -1.5, EL: -0.55, ALY: -0.55, ARY: 0.05, BX: 0.06, HX: 0.05, HY: 0 }; },
    crouchAim: function (n, t) { return { Y: -0.34, L1: -1.3, L2: -1.25, K1: 2.0, K2: 2.05, BX: 0.2, AR: -1.4, ER: -0.2, AL: -1.45, EL: -0.6, ALY: -0.55 }; },
    crouchRifle: function (n, t) { return { Y: -0.34, L1: -1.3, L2: -1.25, K1: 2.0, K2: 2.05, BX: 0.45, AR: -0.9, ER: -0.8, AL: -1.0, EL: -0.9, ALY: -0.45, HX: 0.3, HY: Math.sin(t * 0.9) * 0.2 }; },
    prone: function (n, t) { return { RX: -1.5708, Y: 0.16, AR: -2.6, AL: -2.6, ER: -0.4, EL: -0.5, HX: -0.9 + Math.sin(t * 6) * 0.05 }; },
    wave: function (n, t) { return { AR: -0.4, ER: -0.5, AL: -2.7 + Math.max(0, Math.sin(t * 4)) * 1.2, EL: -0.25, HY: Math.sin(t * 0.8) * 0.3 }; },
    point: function (n, t) { return { AR: -0.3, ER: -0.4, AL: -1.6, EL: 0, ALY: -0.2, HY: 0 }; },
    radio: function (n, t) { return { Y: -0.34, L1: -1.3, L2: -1.25, K1: 2.0, K2: 2.05, BX: 0.15, AR: -2.4, ER: -2.2, AL: -0.9, EL: -1.2, HX: 0.15, HY: -0.3 }; },
    argue: function (n, t) { var s = Math.sin(t * 3.1 + n.k); return { AR: -0.6 - Math.max(0, s) * 0.9, ER: -0.9 + s * 0.3, AL: -0.4, EL: -0.8, BX: 0.08, HY: Math.sin(t * 0.7 + n.k) * 0.25, HX: 0.05 }; },
    drink: function (n, t) { return { Y: -0.68, L1: -1.5, L2: -1.45, K1: 0.08, K2: 0.3, BX: -0.2, AR: -2.2, ER: -2.0, AL: -0.3, EL: -0.5, HX: -0.45 }; },
    limp: function (n, t, sp) { var o = PZ.walk(n, t * 0.8, 1.2); o.AL = -0.9; o.EL = -1.4; o.BX = 0.2; o.K2 = 0.05; o.L2 *= 0.4; return o; },
    run: function (n, t, sp) { var o = PZ.walk(n, t, 3.6); o.BX = 0.28; o.AR = -0.9; o.ER = -0.8; o.AL = -1.0; o.EL = -0.9; o.ALY = -0.45; return o; },
    clip: function (n, t) { return { AL: -0.9, EL: -1.2, AR: -0.3 + Math.sin(t * 1.3) * 0.1, ER: -0.9, HX: 0.2, HY: Math.sin(t * 0.4) * 0.3 }; }
  };
  var DEF = { L1: 0, L2: 0, K1: 0, K2: 0, AR: 0, AL: 0, ER: 0, EL: 0, ARY: 0, ALY: 0, BY: 0.8, BX: 0, HX: 0, HY: 0, Y: 0, RX: 0 };
  function anim(n, dt, sp) {
    var u = n.u, P_ = PZ[n.pose](n, (n.t += dt), sp || 0), k = Math.min(1, dt * 7);
    var g = function (key) { return P_[key] !== undefined ? P_[key] : DEF[key]; };
    var bl = function (a, b) { return a + (b - a) * k; };
    u.l1.rotation.x = bl(u.l1.rotation.x, g('L1')); u.l2.rotation.x = bl(u.l2.rotation.x, g('L2'));
    u.k1.rotation.x = bl(u.k1.rotation.x, g('K1')); u.k2.rotation.x = bl(u.k2.rotation.x, g('K2'));
    u.aR.rotation.x = bl(u.aR.rotation.x, g('AR')); u.aL.rotation.x = bl(u.aL.rotation.x, g('AL'));
    u.aR.rotation.y = bl(u.aR.rotation.y, g('ARY')); u.aL.rotation.y = bl(u.aL.rotation.y, g('ALY'));
    u.eR.rotation.x = bl(u.eR.rotation.x, g('ER')); u.eL.rotation.x = bl(u.eL.rotation.x, g('EL'));
    u.b.position.y = bl(u.b.position.y, g('BY')); u.b.rotation.x = bl(u.b.rotation.x, g('BX'));
    u.hd.rotation.x = bl(u.hd.rotation.x, g('HX')); u.hd.rotation.y = bl(u.hd.rotation.y, g('HY'));
    n.yo = bl(n.yo || 0, g('Y')); n.g.rotation.x = bl(n.g.rotation.x, g('RX'));
    n.g.position.set(X + n.x, n.y0 + n.yo, n.z);
    n.g.rotation.y = n.f;
  }
  function placeN(n, x, z, f, pose, y0) {
    n.x = x; n.z = z; n.f = f || 0; n.pose = pose || 'idle';
    n.y0 = y0 !== undefined ? y0 : K.vfl(x, z);
    n.g.position.set(X + x, n.y0, z); n.g.rotation.y = n.f;
    for (var i = 0; i < 12; i++) anim(n, 0.1);      /* asienta la pose antes de mostrarse */
  }
  function show(n, v) { if (n.vis !== v) { n.vis = v; n.g.visible = v; } }

  /* ---------------------------------------------------------------- peligro: enemigos cerca o balas que pasan */
  function danger(x, z) {
    var wx = X + x, i;
    try {
      for (i = 0; i < enemies.length; i++) {
        var e = enemies[i]; if (!e || !e.g || e.hp <= 0 || e.dead) continue;
        if (Math.abs(e.g.position.x - wx) < 26 && Math.abs(e.g.position.z - z) < 26) return { x: e.g.position.x - X, z: e.g.position.z };
      }
      var B = [typeof bullets !== 'undefined' ? bullets : null, typeof ebul !== 'undefined' ? ebul : null];
      for (var k = 0; k < 2; k++) { var A = B[k]; if (!A) continue; for (i = 0; i < A.length; i++) { var m = A[i].m; if (m && Math.abs(m.position.x - wx) < 9 && Math.abs(m.position.z - z) < 9) return { x: m.position.x - X, z: m.position.z }; } }
      if (C.lastBlast && (L.t - C.lastBlast.t) < 4 && Math.hypot(C.lastBlast.x - x, C.lastBlast.z - z) < 34) return C.lastBlast;
    } catch (e2) { }
    return null;
  }
  /* explosiones: se apuntan al pasar por blast/burst grandes (sin tocar su lógica) */
  function hookBlast() {
    if (window.__c211burst || typeof window.burst !== 'function') return;
    var _b = window.burst;
    window.burst = function (x, y, z, col, n) {
      try { if (level === 21 && n >= 12) C.lastBlast = { x: x - X, z: z, t: L.t }; } catch (e) { }
      return _b.apply(this, arguments);
    };
    window.__c211burst = 1;
  }
  function hideSpot(x, z) {
    var best = null, bd = 11;
    for (var i = 0; i < L.doors.length; i++) { var d = L.doors[i], dd = Math.hypot(d[0] - x, d[1] - z); if (dd < bd) { bd = dd; best = d; } }
    if (best) return best;
    try {
      for (var j = 0; j < covers.length; j++) { var c = covers[j], cx = c.x - X; if (Math.abs(cx - x) > 10 || Math.abs(c.z - z) > 10) continue; var d2 = Math.hypot(cx - x, c.z - z); if (d2 < bd) { bd = d2; best = [cx, c.z, 0]; } }
    } catch (e) { }
    return best;
  }

  /* ---------------------------------------------------------------- columnas de civiles hacia el Muelle 8 */
  var PATHS = [
    { id: 'A', ph: [0, 0], n: [3, 6], pts: [[-468, -188], [-400, -188.6], [-330, -189], [-262, -189.2], [-206, -189.2]] },
    { id: 'B', ph: [0, 1], n: [2, 5], pts: [[-466, -320], [-400, -320.6], [-330, -321], [-260, -321.2], [-207, -321.2]] },
    { id: 'C', ph: [1, 2], n: [2, 4], pts: [[-162, -207.5], [-110, -207.8], [-60, -207.8], [-16, -207]] },
    { id: 'D', ph: [3, 4], n: [3, 7], pts: [[-56, -91.2], [-10, -91.3], [40, -91.3], [98, -91.2]] },
    { id: 'E', ph: [5, 7], n: [3, 8], pts: [[452, -262], [430, -232], [408, -204], [390, -184]] }
  ];
  var POOL_N = 16;
  function fillPool() {
    var n = det() > 0 ? POOL_N : 9;
    for (var i = 0; i < n; i++) {
      var r = i % 8, sex = (r === 1 || r === 4 || r === 6) ? 'f' : 'm';
      var o = { sex: sex };
      if (r === 2) { o.old = true; o.load = 'cane'; o.scale = 0.92; }
      else if (r === 5) { o.scale = 0.6 + rn() * 0.1; o.sp = 3.1; o.child = true; }
      else o.load = pick(['case', 'case', 'bundle', 'none']);
      var b = body(o); b.child = !!o.child;
      L.pool.push(b);
    }
  }
  function takePool(n) {
    var free = L.pool.filter(function (b) { return !b.busy; }), out = [];
    while (out.length < n && free.length) { var i = (rn() * free.length) | 0; out.push(free[i]); free.splice(i, 1); }
    out.forEach(function (b) { b.busy = true; });
    return out;
  }
  function spawnGroup(P_) {
    var cnt = P_.n[0] + ((rn() * (P_.n[1] - P_.n[0] + 1)) | 0);
    var m = takePool(cnt);
    if (m.length < 2) { m.forEach(function (b) { b.busy = false; }); return null; }
    var gr = { P: P_, m: m, i: 1, s: 0, st: 'walk', calm: 0, sp: 9 };
    for (var j = 0; j < m.length; j++) {
      var b = m[j];
      b.lat = ((j % 3) - 1) * 1.1 + (rn() - 0.5) * 0.6; b.lag = ((j / 3) | 0) * 1.8 + rn() * 1.2;
      b.pi = 1; b.done = false; b.lookT = 2 + rn() * 5; b.lookB = 0; b.spk = 0.92 + rn() * 0.16;
      var p0 = P_.pts[0], p1 = P_.pts[1], l0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, u0 = (p1[0] - p0[0]) / l0, v0 = (p1[1] - p0[1]) / l0;
      placeN(b, p0[0] - u0 * b.lag - v0 * b.lat, p0[1] - v0 * b.lag + u0 * b.lat, Math.atan2(u0, v0), 'flee');
      b.hide = null; show(b, true);
    }
        L.groups.push(gr); P_.live = gr;
    return gr;
  }
  function freeGroup(gr) {
    gr.m.forEach(function (b) { b.busy = false; show(b, false); });
    var i = L.groups.indexOf(gr); if (i >= 0) L.groups.splice(i, 1);
    gr.P.live = null; gr.P.cd = 30 + rn() * 35;
  }
  function pathTick(dt, px, pz) {
    for (var i = 0; i < PATHS.length; i++) {
      var P_ = PATHS[i];
      if (P_.cd > 0) P_.cd -= dt;
      var inAct = L.ph >= P_.ph[0] && L.ph <= P_.ph[1];
      if (P_.live) { if (!inAct) freeGroup(P_.live); continue; }
      if (!inAct || P_.cd > 0) continue;
      var a = P_.pts[0], dA = Math.hypot(a[0] - px, a[1] - pz), mid = P_.pts[(P_.pts.length / 2) | 0], dM = Math.hypot(mid[0] - px, mid[1] - pz);
      if (dM < 120 && dA > 32) spawnGroup(P_);
    }
    for (var g = L.groups.length - 1; g >= 0; g--) groupTick(L.groups[g], dt, px, pz);
  }
  function groupTick(gr, dt, px, pz) {
    var P_ = gr.P, pts = P_.pts;
    gr.chk = (gr.chk || 0) - dt;
    var lead = gr.m[0]; for (var q0 = 0; q0 < gr.m.length; q0++) if (!gr.m[q0].done) { lead = gr.m[q0]; break; }
    if (gr.chk <= 0) {
      gr.chk = 0.33;
      var dz = danger(lead.x, lead.z);
      if (dz) { gr.calm = 0; gr.dz = dz; if (gr.st === 'walk' || gr.st === 'regroup') { gr.st = 'hide'; gr.m.forEach(function (b) { b.hide = hideSpot(b.x, b.z); b.hold = 0; }); } }
      else if (gr.st === 'hide') { gr.calm += 0.33; if (gr.calm > 4.5) { gr.st = 'regroup'; } }
    }
    var far = 1e9; gr.m.forEach(function (b) { if (!b.done) far = Math.min(far, Math.hypot(b.x - px, b.z - pz)); });
    if (far > 1e8) far = Math.hypot(lead.x - px, lead.z - pz);
    var vis = far < (det() > 0 ? 75 : 55);
    for (var j = 0; j < gr.m.length; j++) {
      var b = gr.m[j];
      show(b, vis);
      if (gr.st === 'walk' || gr.st === 'regroup') {
        /* cada uno sigue la ruta a su propia velocidad: la columna se estira, los rápidos tiran de los lentos */
        if (b.done) { show(b, false); continue; }
        var w = pts[b.pi], prev = pts[b.pi - 1];
        var L2 = Math.hypot(w[0] - prev[0], w[1] - prev[1]) || 1, ux = (w[0] - prev[0]) / L2, uz = (w[1] - prev[1]) / L2;
        var tx = w[0] - uz * b.lat, tz = w[1] + ux * b.lat;
        var ddx = tx - b.x, ddz = tz - b.z, dd = Math.hypot(ddx, ddz);
        var sp = b.sp * b.spk * (gr.st === 'regroup' ? 1.15 : 1) * (b.lookB ? 0.8 : 1);
        if (dd < 1.4) { if (b.pi < pts.length - 1) b.pi++; else b.done = true; }
        if (dd > 0.05) { var st = Math.min(dd, sp * dt); b.x += ddx / dd * st; b.z += ddz / dd * st; var fa = Math.atan2(ddx, ddz); b.f += ((((fa - b.f + Math.PI) % 6.2832) + 6.2832) % 6.2832 - Math.PI) * Math.min(1, dt * 8); }
        b.pose = 'flee';
        /* mirar por encima del hombro de vez en cuando (miedo a lo que viene detrás) */
        b.lookT -= dt;
        if (b.lookT <= 0) { if (b.lookB) { b.lookB = 0; b.lookT = 2.5 + rn() * 4; } else { b.lookB = (rn() < 0.5 ? -1 : 1) * (0.9 + rn() * 0.4); b.lookT = 0.5 + rn() * 0.4; } }
        b.y0 = K.vfl(b.x, b.z);
        if (vis) anim(b, dt, sp);
      } else {   /* esconderse: correr al portal o a la cobertura más cercana y agacharse mirando a la pared */
        if (b.done) continue;
        if (b.hide) {
          var hx = b.hide[0] + ((j % 3) - 1) * 0.7, hz = b.hide[1] + (((j / 3) | 0) - 0.5) * 0.7;
          var ex = hx - b.x, ez = hz - b.z, ed = Math.hypot(ex, ez);
          if (ed > 0.35) { var hs = Math.max(2.4, b.sp * 1.1), s2 = Math.min(ed, hs * dt); b.x += ex / ed * s2; b.z += ez / ed * s2; b.f = Math.atan2(ex, ez); b.pose = 'flee'; b.lookB = 0; b.y0 = K.vfl(b.x, b.z); if (vis) anim(b, dt, hs); continue; }
        }
        b.pose = (gr.calm > 2 && !b.child) ? 'crouchLook' : 'cower';
        if (gr.dz && b.pose === 'crouchLook') b.f = Math.atan2(gr.dz.x - b.x, gr.dz.z - b.z);
        if (vis) anim(b, dt);
      }
    }
    if (gr.st === 'regroup') {   /* de vuelta en su sitio de la columna: seguir */
      var w2 = pts[Math.min(gr.i, pts.length - 1)];
      var near = Math.hypot(lead.x - (w2[0] - 0), lead.z - w2[1]);
      gr.rg = (gr.rg || 0) + dt;
      if (gr.rg > 3) { gr.st = 'walk'; gr.rg = 0; }
    }
    if (gr.st === 'walk' && gr.m.every(function (b) { return b.done; })) { freeGroup(gr); return; }   /* llegan: se pierden por la calle */
    else if (gr.st === 'walk') {   /* el último que llega al final con el jugador mirando: desaparecen al alejarse */
      var nd = 0; gr.m.forEach(function (b) { if (b.done) nd++; });
      if (nd && Math.hypot(pts[pts.length - 1][0] - px, pts[pts.length - 1][1] - pz) > 40 && nd >= gr.m.length - 1) { freeGroup(gr); return; }
    }
    if (far > 150) freeGroup(gr);
  }

  /* ---------------------------------------------------------------- escenas fijas */
  function scene_(id, ph0, ph1, cx, cz, make) { L.scenes[id] = { id: id, ph: [ph0, ph1], x: cx, z: cz, make: make, n: null, on: false, made: false }; }
  function talk(npc, key, name, i0) { var t = { npc: npc, key: key, name: name, i: i0 || 0, on: false }; C.talkers.push(t); npc.talk = t; return t; }
  function sceneTick(dt, px, pz) {
    for (var id in L.scenes) {
      var s = L.scenes[id], inAct = L.ph >= s.ph[0] && L.ph <= s.ph[1] && (!s.cond || s.cond());
      var d = Math.hypot(s.x - px, s.z - pz), want = inAct && d < (det() > 0 ? 85 : 60);
      if (want && !s.made) { if (L.q.indexOf(s) < 0) L.q.push(s); continue; }
      if (!s.made) continue;
      if (want !== s.on) { s.on = want; s.n.forEach(function (n) { show(n, want); if (n.talk) n.talk.on = want; }); if (s.extra) s.extra.forEach(function (m) { m.visible = want; }); }
      if (!want) continue;
      var near = d < 45, step = near ? dt : dt * 3;
      s.acc = (s.acc || 0) + dt;
      if (!near && s.acc < dt * 3 - 1e-6) continue;
      s.acc = 0;
      for (var i = 0; i < s.n.length; i++) { var n = s.n[i]; if (n.cowerOK) { var dz = n.chk > 0 ? n.dz : danger(n.x, n.z); n.chk = (n.chk || 0.35) - step; if (n.chk <= 0) { n.chk = 0.35; n.dz = dz; } n.pose = dz ? 'cower' : n.pose0; } anim(n, step); }
      if (s.tick) s.tick(step, px, pz);
    }
  }
  /* crea UNA escena por fotograma como mucho (sin tirones) */
  function queueTick() {
    if (!L.q.length) return;
    var s = L.q.shift(), t0 = performance.now();
    try { s.n = s.make() || []; } catch (e) { s.n = []; if (window.console) console.warn('[C211] escena', s.id, e); }
    s.made = true; s.on = false;
    s.n.forEach(function (n) { n.pose0 = n.pose; });
    L.stats.spawnMs = Math.max(L.stats.spawnMs, performance.now() - t0);
  }

  /* --- puesto de socorro (plaza) */
  var stretcherT = null;
  function makeAid() {
    var A = C.aid; if (!A) return [];
    var x = A.x, z = A.z, out = [];
    var med = body({ sex: 'm', coat: 0xeceae4, pants: 0x2a2a30, hat: 'cap', hatC: 0x3a3e44, arm: 'red' }); placeN(med, x - 1.6, z + 0.45, Math.PI, 'kneelWork'); out.push(med); talk(med, 'medico', 'el doctor Hesk');
    var nur = body({ sex: 'f', coat: 0x3a4a5a, skirt: 0x3a4a5a, scarf: 0xf2f2ee, arm: 'red' }); placeN(nur, x + 2.3, z + 0.7, Math.PI * 0.85, 'idle'); out.push(nur); talk(nur, 'enfermera', 'la enfermera Kessane');
    for (var i = 0; i < 2; i++) { var c = A.cots[i], w = body({ sex: 'm', coat: 0x2a3448, pants: 0x2a2e3a, hat: 'none', bandage: i === 0 }); placeN(w, c[0] - X * 0, c[2] + 0.95, Math.PI, 'lie', c[1] + 0.02); out.push(w); }
    for (var j = 0; j < 2; j++) { var s = body({ sex: 'm', coat: j ? 0x2a3448 : 0x5a5a4a, pants: 0x2a2e3a, hat: j ? 'cap' : 'none', bandage: !j }); placeN(s, x - 0.6 + j * 1.4, z - 1.55, 0, 'sitWall'); out.push(s); if (j) talk(s, 'herido', 'el soldado herido'); }
    C.placeDoc(x - 2.4, K.vfl(x, z) + 0.6, z + 0.35, 'd10');
    return out;
  }
  /* --- camilleros: llevan heridos desde la calle hasta el puesto */
  var ST_PATH = [[-163, -262.5], [-156, -276], [-149, -297], [-144, -314.5]];
  function makeStretcher() {
    var g = new THREE.Group(), s = mkStretcher29();
    s.position.y = 0.78; g.add(s);
    var w = body({ sex: 'm', coat: 0x2a3448, hat: 'none', bandage: true }); scene.remove(w.g); g.add(w.g); w.g.position.set(0, 0.86, 0.95); w.g.rotation.set(-1.5708, 0, 0); w.g.visible = true;
    for (var i = 0; i < 12; i++) anim(w, 0.1); w.g.position.set(0, 0.86, 0.95); w.g.rotation.set(-1.5708, Math.PI, 0);
    var a = body({ sex: 'm', coat: 0x5a5a48, hat: 'none', arm: 'red' }), b = body({ sex: 'm', coat: 0x5a5a48, hat: 'none', arm: 'red' });
    scene.add(g); g.visible = false;
    stretcherT = { g: g, a: a, b: b, w: w, i: 1, x: ST_PATH[0][0], z: ST_PATH[0][1], st: 'go', wait: 0, cd: 0 };
    talk(a, 'camillero', 'el camillero');
    return [a, b];
  }
  function stretcherTick(dt, px, pz) {
    var T_ = stretcherT; if (!T_) return;
    var vis = Math.hypot(T_.x - px, T_.z - pz) < 80 && L.ph <= 2;
    T_.g.visible = vis && T_.st !== 'gone'; show(T_.a, vis && T_.st !== 'gone'); show(T_.b, vis && T_.st !== 'gone');
    if (T_.st === 'gone') { T_.cd -= dt; if (T_.cd <= 0) { T_.st = 'go'; T_.i = 1; T_.x = ST_PATH[0][0]; T_.z = ST_PATH[0][1]; T_.w.g.visible = true; } return; }
    if (T_.st === 'wait') { T_.wait -= dt; T_.a.pose = T_.b.pose = 'idle'; if (T_.wait <= 0) { T_.st = 'back'; T_.w.g.visible = false; T_.i = ST_PATH.length - 2; } }
    else {
      var tgt = ST_PATH[T_.i], dx = tgt[0] - T_.x, dz = tgt[1] - T_.z, d = Math.hypot(dx, dz), sp = T_.st === 'go' ? 1.6 : 2.0;
      if (d < 0.3) {
        if (T_.st === 'go') { if (T_.i < ST_PATH.length - 1) T_.i++; else { T_.st = 'wait'; T_.wait = 7; } }
        else { if (T_.i > 0) T_.i--; else { T_.st = 'gone'; T_.cd = 25 + Math.random() * 20; } }
      } else { var s = Math.min(d, sp * dt); T_.x += dx / d * s; T_.z += dz / d * s; T_.f = Math.atan2(dx, dz); }
      T_.a.pose = T_.b.pose = 'carry';
    }
    var f = T_.f || 0, cf = Math.sin(f), sf = Math.cos(f), y = K.vfl(T_.x, T_.z);
    T_.g.position.set(X + T_.x, y, T_.z); T_.g.rotation.y = f;
    T_.a.x = T_.x + cf * 1.35; T_.a.z = T_.z + sf * 1.35; T_.a.f = f; T_.a.y0 = y;
    T_.b.x = T_.x - cf * 1.35; T_.b.z = T_.z - sf * 1.35; T_.b.f = f; T_.b.y0 = y;
    if (vis) { anim(T_.a, dt, T_.st === 'wait' ? 0 : 1.6); anim(T_.b, dt, T_.st === 'wait' ? 0 : 1.6); }
  }
  /* --- prisioneros de Volskaya DENTRO de la Aduana, sentados contra el muro norte del salón (al este del mostrador),
         custodiados por el cabo que guarda el puesto de radio. Uniforme de Volskaya (volsk32), sin armas ni casco. */
  function dressVol(p) {
    try { if (typeof volsk32 === 'function') { volsk32(p, 'rifle', { scale: p.g.scale.x, hat: rn() < 0.5 ? 'side' : 'none', coat: false }); p.u = p.g.userData; } } catch (e) { }
  }
  function makePrisEis() {
    var out = [], xs = [-75.6, -74.1, -72.6, -71.1], z = -361.35;
    for (var i = 0; i < xs.length; i++) {
      var p = body({ sex: 'm', coat: 0x6a6448, pants: 0x4e4a38, hat: 'none', trim: 0x3a3e34, puttee: 0x4a4a3e });
      dressVol(p);
      p.k = i * 1.7; placeN(p, xs[i], z, 0, 'sitHands'); out.push(p);
      talk(p, 'preso_eis', 'el prisionero de Volskaya', i * 2);
    }
    var gd = body({ sex: 'm', coat: 0x2a3448, pants: 0x2a2e3a, hat: 'cap', hatC: 0x1a2030, load: 'rifle' });
    try { if (typeof veyrn32 === 'function') { veyrn32(gd, 'naval'); gd.u = gd.g.userData; } } catch (e) { }
    placeN(gd, -73.2, -357.2, Math.PI, 'guard'); out.push(gd);
    talk(gd, 'guardia', 'el cabo de guardia');
    C.placeDoc(-69.6, K.vfl(-69.6, -361.2) + 0.12, -361.0, 'd09');
    return out;
  }
  /* --- prisioneros de la Marina de Eisenmark junto al cuartel de la Fortaleza */
  function makePrisVol() {
    var out = [], zs = [-334.5, -332.8, -331.1], x = 353.4;
    for (var i = 0; i < zs.length; i++) {
      var p = body({ sex: 'm', coat: 0x2a2e3a, pants: 0x2a2e3a, hat: 'none', trim: 0xc8c0a0 });
      try { if (K.marDress && K.marDress(p, i === 2 ? 'rifle' : 'smg')) p.u = p.g.userData; } catch (e) { }
      p.k = i; placeN(p, x, zs[i], -1.5708, 'sitHands'); out.push(p); talk(p, 'preso_vol', 'el marinero de Eisenmark', i);
    }
    var gd = body({ sex: 'm', coat: 0x2a3448, hat: 'cap', hatC: 0x1a2030, load: 'rifle' }); placeN(gd, 349.6, -328.2, 2.4, 'guard'); out.push(gd); talk(gd, 'guardia', 'el centinela', 1);
    var of = body({ sex: 'm', coat: 0x1e2636, pants: 0x1e2636, hat: 'kepi', hatC: 0x1a2030, trim: 0xc9a23a, load: 'clip' }); placeN(of, 388, -304.5, Math.PI * 0.75, 'clip'); out.push(of); talk(of, 'oficial_fort', 'el capitán Orlev');
    return out;
  }
  /* --- oficial del puerto con familias esperando el turno */
  function makePort() {
    var out = [], cx = 34, cz = -97.2;
    var of = body({ sex: 'f', coat: 0x1e2636, skirt: 0x1e2636, scarf: 0x1e2636, load: 'clip' }); placeN(of, cx + 3.2, cz - 0.6, -1.4, 'clip'); out.push(of); talk(of, 'oficial_puerto', 'la alférez Bohr');
    var mo = body({ sex: 'f', load: 'case' }); placeN(mo, cx, cz, 1.6, 'look'); out.push(mo); talk(mo, 'madre', 'la mujer con niños');
    var k1 = body({ sex: 'm', scale: 0.62, hat: 'none' }); placeN(k1, cx - 0.5, cz + 0.7, 1.5, 'idle'); out.push(k1);
    var k2 = body({ sex: 'f', scale: 0.55 }); placeN(k2, cx - 0.2, cz - 0.8, 1.7, 'sitWall'); out.push(k2);
    var ol = body({ sex: 'm', old: true, load: 'cane', scale: 0.92 }); placeN(ol, cx - 2.2, cz + 0.2, 1.4, 'sitChair'); out.push(ol);
    var yo = body({ sex: 'm', load: 'bundle' }); placeN(yo, cx - 1.4, cz - 1.6, 1.2, 'look'); out.push(yo);
    out.forEach(function (n) { n.cowerOK = n !== of; });
    C.placeDoc(cx + 3.6, K.vfl(cx + 3.6, cz) + 0.82, cz + 0.6, 'd08');
    return out;
  }
  /* --- vecinos que no se van (Pescadores) */
  function makeOld() {
    var out = [], d = L.oldDoor || [-405, -195.5, 0];
    var ru = body({ sex: 'm', old: true, coat: 0x3a3226, hat: 'cap', scale: 0.92 }); placeN(ru, d[0], d[1], d[2], 'sitChair'); out.push(ru); talk(ru, 'viejo', 'don Ruwen');
    var se = body({ sex: 'f', old: true, scale: 0.9, load: 'cane' }); placeN(se, d[0] + Math.cos(d[2]) * 1.4, d[1] - Math.sin(d[2]) * 1.4, d[2], 'idle'); out.push(se); talk(se, 'vieja', 'doña Selka');
    return out;
  }
  /* --- heridos contra el furgón de la estación */
  function makeStation() {
    var out = [];
    for (var i = 0; i < 2; i++) { var w = body({ sex: 'm', coat: 0x2a3448, hat: i ? 'cap' : 'none', bandage: !i }); placeN(w, 206.3, -287 + i * 3.2, -1.5708, 'sitWall'); out.push(w); talk(w, 'herido', 'el soldado herido', i); }
    C.placeDoc(205.6, K.vfl(205.6, -281) + 0.12, -281.2, 'd13');
    return out;
  }
  /* --- multitud de evacuación frente al vapor */
  function makeEvac() {
    var out = [], c = [[446, -181], [449, -182.5], [452, -180.4], [455, -183], [458, -181.2], [461, -183.6], [447.5, -184.6], [457, -185.4]];
    for (var i = 0; i < c.length; i++) {
      if (!K.landOK(c[i][0], c[i][1])) continue;
      var r = i % 4, n = body({ sex: r === 1 || r === 3 ? 'f' : 'm', load: pick(['case', 'bundle', 'none']), scale: r === 2 && i > 3 ? 0.62 : undefined });
      placeN(n, c[i][0], c[i][1], 0.25 + (rn() - 0.5) * 0.8, i === 6 ? 'sitChair' : (i % 3 ? 'look' : 'idle'));
      n.cowerOK = true; out.push(n);
      if (i === 1) talk(n, 'madre', 'la mujer del muelle', 1);
    }
    C.placeDoc(450.5, K.vfl(450.5, -178) + 0.12, -177.6, 'd16');
    return out;
  }

  /* ---------------------------------------------------------------- módulo */
  var acc = 0, made = false;
  var MOD = {
    id: 'vida',
    build: function (kit) {
      K = kit; V = VARESK21.V; X = VARESK21.X21;
      S2 = 7331;
      /* portales donde esconderse: centro de la fachada de la puerta, 0,6 m fuera */
      L.doors.length = 0;
      var FACE = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
      VARESK21.buildings.forEach(function (b) {
        if (b.rot || !FACE[b.door] || !b.w) return;
        var f = FACE[b.door], half = f[0] ? b.w / 2 : b.d / 2;
        L.doors.push([b.x + f[0] * (half + 0.6), b.z + f[1] * (half + 0.6), Math.atan2(-f[0], -f[1])]);
        /* casa con puerta al sur sobre la calle de los Pescadores (z = -190): ahí viven don Ruwen y doña Selka */
        if (!L.oldDoor && b.door === 's' && b.x > -440 && b.x < -370 && b.z + b.d / 2 > -218 && b.z + b.d / 2 < -193) L.oldDoor = [b.x, b.z + b.d / 2 + 1.0, 0];
      });
      scene_('aid', 0, 3, -142, -321, makeAid);
      scene_('stretch', 0, 2, -150, -290, makeStretcher);
      scene_('prisEis', 1, 7, -73, -359, makePrisEis);
      scene_('prisVol', 5, 7, 360, -322, makePrisVol);
      scene_('port', 3, 4, 34, -97, makePort);
      scene_('old', 0, 1, (L.oldDoor || [-405])[0], (L.oldDoor || [0, -195])[1], makeOld);
      scene_('station', 4, 5, 207, -285, makeStation);
      scene_('evac', 5, 7, 454, -182, makeEvac);
      made = false;
    },
    load: function (ph) { L.ph = ph; },
    tick: function (dt, pp) {
      L.t += dt;
      if (!made) { made = true; try { fillPool(); } catch (e) { if (window.console) console.warn('[C211] pool', e); } hookBlast(); }
      var px = pp.x - X, pz = pp.z;
      queueTick();
      pathTick(dt, px, pz);
      sceneTick(dt, px, pz);
      if (stretcherT) stretcherTick(dt, px, pz);
      acc += dt;
      if (acc > 1) {
        acc = 0;
        var a = 0, cw = 0;
        L.pool.forEach(function (b) { if (b.vis) { a++; if (b.pose === 'cower') cw++; } });
        for (var id in L.scenes) { var s = L.scenes[id]; if (s.on) a += s.n.length; }
        L.stats.active = a; L.stats.cower = cw;
      }
    },
    leave: function () {
      L.groups.slice().forEach(freeGroup);
      for (var id in L.scenes) { var s = L.scenes[id]; if (s.n) s.n.forEach(function (n) { show(n, false); if (n.talk) n.talk.on = false; }); s.on = false; }
      if (stretcherT) { stretcherT.g.visible = false; show(stretcherT.a, false); show(stretcherT.b, false); }
    }
  };
  /* utilidades para la Fase II (acontecimientos): mismos cuerpos, poses y peligro que la vida civil */
  C.lifeAPI = { body: body, placeN: placeN, anim: anim, show: show, talk: talk, danger: danger, hideSpot: hideSpot, PZ: PZ, kit: function () { return K; } };
  C.mods = C.mods || []; C.mods.push(MOD);
  C.lifeTest = function () {
    var sc = {}; for (var id in L.scenes) sc[id] = { made: L.scenes[id].made, on: L.scenes[id].on, n: L.scenes[id].n ? L.scenes[id].n.length : 0 };
    return { pool: L.pool.length, groups: L.groups.map(function (g) { return g.P.id + ':' + g.st + ':' + g.m.length; }), scenes: sc, stats: L.stats, doors: L.doors.length, oldDoor: L.oldDoor || null, stretcher: stretcherT ? stretcherT.st : null };
  };
})();
