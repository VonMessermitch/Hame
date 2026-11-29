/* ============================================================================
   v50 · combat_v50 — COMBATE: trazadoras/efectos sutiles, balas que no atraviesan muros,
   tabla de drops regulada. API global COMBAT50. Todo con guardas: si falta algo, el juego sigue.
   ============================================================================ */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.COMBAT50 || typeof T === 'undefined' || typeof update !== 'function' || typeof scene === 'undefined') return;
  const C = window.COMBAT50 = { ver: 'v50.10', st: { trReq: 0, trShown: 0, flashes: 0, impacts: 0, wallStops: 0, cracks: 0, dropReq: 0, dropMade: 0, dropByType: {} } };
  const hyp = Math.hypot, rnd = Math.random;
  const lvlName = () => { try { return level; } catch (e) { return 0; } };

  /* ------------------------------------------------------------ trazadoras finas con estela */
  const TG = new T.BoxGeometry(1, 1, 1); TG.translate(0, 0, -.5);
  { const p = TG.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = p.getZ(i) < -.5 ? 0 : 1; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; } TG.setAttribute('color', new T.BufferAttribute(col, 3)); }
  const TN = 40, POOL = [];
  for (let i = 0; i < TN; i++) {
    const m = new T.Mesh(TG, new T.MeshBasicMaterial({ color: 0xffc27a, vertexColors: true, transparent: true, opacity: .62, blending: T.AdditiveBlending, depthWrite: false }));
    m.visible = false; m.frustumCulled = false; scene.add(m); POOL.push({ m, a: new T.Vector3(), d: new T.Vector3(), t: 0, L: 0, on: false });
  }
  let pi = 0;
  const SPD = 230;
  /* traza visual de a hacia b; len = largo de la estela */
  C.tracer = function (a, b, col, len) {
    const p = POOL[pi]; pi = (pi + 1) % TN;
    p.a.copy(a); p.d.subVectors(b, a); p.L = p.d.length(); if (p.L < 1) return; p.d.multiplyScalar(1 / p.L);
    p.t = 0; p.on = true; p.len = len || 2.6;
    const dc = hyp(a.x - cam.position.x, a.z - cam.position.z), w = .02 + dc * .0007;
    p.m.scale.set(w, w, p.len); p.m.material.color.setHex(col || 0xffc27a); p.m.material.opacity = .85;
    p.m.lookAt(p.d.x, p.d.y, p.d.z); p.m.quaternion.setFromUnitVectors(v0.set(0, 0, 1), p.d);
    p.m.position.copy(a); p.m.visible = true; C.st.trShown++;
  };
  const v0 = new T.Vector3(), v1 = new T.Vector3(), v2 = new T.Vector3();
  function trUpd(dt) {
    for (let i = 0; i < TN; i++) {
      const p = POOL[i]; if (!p.on) continue;
      p.t += dt; const s = p.t * SPD;
      if (s - p.len > p.L) { p.on = false; p.m.visible = false; continue; }
      const h = Math.min(s, p.L); p.m.position.copy(p.a).addScaledVector(p.d, h);
      p.m.scale.z = Math.max(.3, Math.min(p.len, h));
    }
  }

  /* ------------------------------------------------------------ fogonazo corto (sprites en pool) */
  let FT = null;
  function flashTex() {
    if (FT) return FT; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(.25, 'rgba(255,200,110,.75)'); g.addColorStop(1, 'rgba(255,120,30,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return FT = new T.CanvasTexture(c);
  }
  const FL = []; let fi = 0;
  for (let i = 0; i < 10; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: flashTex(), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: .9 })); s.visible = false; scene.add(s); FL.push({ s, t: 0 }); }
  C.flash = function (x, y, z, size) {
    if (hyp(x - cam.position.x, z - cam.position.z) > 110) return;
    const f = FL[fi]; fi = (fi + 1) % FL.length; f.s.position.set(x, y, z); f.s.scale.setScalar((size || .45) * (.8 + rnd() * .4)); f.s.material.rotation = rnd() * 6; f.t = .05; f.s.visible = true; C.st.flashes++;
  };
  let flashBudget = 0;

  /* ------------------------------------------------------------ disparo: fogonazo + (a veces) trazadora */
  /* p = probabilidad de trazadora visible (MG ~0.2, fusil ~0.07) */
  C.shot = function (a, b, p, col) {
    C.st.trReq++;
    if (flashBudget < 6) { flashBudget++; C.flash(a.x, a.y, a.z, p > .15 ? .55 : .4); }
    if (rnd() < p && hyp(a.x - cam.position.x, a.z - cam.position.z) < 220) C.tracer(a, b, col);
  };
  if (typeof trc16 === 'function') {
    trc16 = function (a, b, col) { try { C.shot(a, b, .22, col ? tone(col) : 0xffc27a); } catch (e) { } };
  }
  function tone(c) { const r = (c >> 16 & 255), g = (c >> 8 & 255), b = c & 255; return (Math.min(255, r) << 16) | (Math.round(g * .85) << 8) | Math.round(b * .7); }

  /* ------------------------------------------------------------ impactos según superficie */
  C.impact = function (x, y, z, h, big) {
    if (hyp(x - cam.position.x, z - cam.position.z) > 120) return; C.st.impacts++;
    try {
      if (y < .25) { burst(x, .1, z, 0x6a5a44, 4, .45, 2.2); smoke(x, .2, z, .7, .8, 0x7a6a52, .6, .35); }
      else if (h !== undefined && h < 1.45) { burst(x, y, z, 0xb8a47a, 4, .4, 2.2); smoke(x, y, z, .6, .7, 0xb09a70, .5, .3); }
      else { burst(x, y, z, 0xffe9a0, 3, .22, 5); burst(x, y, z, 0x9a948a, 3, .5, 2); smoke(x, y, z, .7, .7, 0x9a948a, .4, .3); }
    } catch (e) { }
  };

  /* ------------------------------------------------------------ chasquido / silbido cerca del jugador */
  let lastCrack = 0;
  C.crack = function (d) {
    const now = performance.now(); if (now - lastCrack < 90) return; lastCrack = now; C.st.cracks++;
    try {
      if (typeof ac === 'undefined' || !ac || (typeof sndOK === 'function' && !sndOK())) return;
      const n = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), v = Math.max(.25, 1 - d / 5) * .06 * (G.vol === undefined ? 1 : G.vol);
      o.type = 'sine'; o.frequency.setValueAtTime(3400 + rnd() * 600, n); o.frequency.exponentialRampToValueAtTime(1500, n + .13);
      g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + .14); o.connect(g); g.connect(AB()); o.start(n); o.stop(n + .15);
      const s = ac.createBufferSource(), nb = ac.createBuffer(1, 800, ac.sampleRate), da = nb.getChannelData(0); for (let i = 0; i < 800; i++) da[i] = (rnd() * 2 - 1) * (1 - i / 800);
      const g2 = ac.createGain(); g2.gain.value = v * 2.2; s.buffer = nb; s.connect(g2); g2.connect(AB()); s.start(n);
    } catch (e) { }
  };

  /* ------------------------------------------------------------ segmento vs. cajas (muros): evita el túnel de balas rápidas */
  function segBox(ax, ay, az, bx, by, bz) {
    let best = 2, hb = null;
    const minx = Math.min(ax, bx) - 1, maxx = Math.max(ax, bx) + 1, minz = Math.min(az, bz) - 1, maxz = Math.max(az, bz) + 1;
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    for (let i = 0; i < obstB.length; i++) {
      const o = obstB[i];
      if (o.x + o.hw < minx || o.x - o.hw > maxx || o.z + o.hd < minz || o.z - o.hd > maxz) continue;
      const y0 = o.y0 || 0, y1 = o.h;
      let t0 = 0, t1 = 1;
      let lo, hi;
      if (dx === 0) { if (ax < o.x - o.hw || ax > o.x + o.hw) continue; } else { lo = (o.x - o.hw - ax) / dx; hi = (o.x + o.hw - ax) / dx; if (lo > hi) { const q = lo; lo = hi; hi = q; } if (lo > t0) t0 = lo; if (hi < t1) t1 = hi; if (t0 > t1) continue; }
      if (dz === 0) { if (az < o.z - o.hd || az > o.z + o.hd) continue; } else { lo = (o.z - o.hd - az) / dz; hi = (o.z + o.hd - az) / dz; if (lo > hi) { const q = lo; lo = hi; hi = q; } if (lo > t0) t0 = lo; if (hi < t1) t1 = hi; if (t0 > t1) continue; }
      if (dy === 0) { if (ay < y0 || ay > y1) continue; } else { lo = (y0 - ay) / dy; hi = (y1 - ay) / dy; if (lo > hi) { const q = lo; lo = hi; hi = q; } if (lo > t0) t0 = lo; if (hi < t1) t1 = hi; if (t0 > t1) continue; }
      if (t0 <= 0) continue; /* nace dentro de la caja (parapeto propio): no cuenta */
      if (t0 < best) { best = t0; hb = o; }
    }
    return hb ? { t: best, o: hb } : null;
  }
  C.segBox = segBox;
  function stopBullet(b, arr, i, ax, ay, az) {
    const h = segBox(ax, ay, az, b.m.position.x, b.m.position.y, b.m.position.z); if (!h) return false;
    const p = b.m.position, x = ax + (p.x - ax) * h.t, y = ay + (p.y - ay) * h.t, z = az + (p.z - az) * h.t;
    C.impact(x, y, z, h.o.h); C.st.wallStops++;
    scene.remove(b.m); arr.splice(i, 1); return true;
  }
  const closest = (a, b, p) => { v0.subVectors(b, a); const L2 = v0.lengthSq() || 1e-6; let t = v1.subVectors(p, a).dot(v0) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; return v2.copy(a).addScaledVector(v0, t).distanceTo(p); };
  const tmpA = new T.Vector3();

  /* ------------------------------------------------------------ balas del jugador y enemigas: aspecto + muros */
  const THIN_E = new T.MeshBasicMaterial({ color: 0xffc27a, vertexColors: true, transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false });
  if (typeof eshoot === 'function') {
    const _e = eshoot;
    eshoot = function (o, d, dmg, spd, mat) {
      const n0 = ebul.length; _e.apply(this, arguments);
      if (mat || ebul.length <= n0) return;
      const b = ebul[ebul.length - 1], src = !!(dmg <= 20 && (spd === undefined || spd <= 70));
      if (!src) return;
      C.st.trReq++;
      if (flashBudget < 6) { flashBudget++; C.flash(o.x + d.x * .6, o.y, o.z + d.z * .6, .42); }
      const show = rnd() < .2;
      if (show) { b.m.geometry = TG; b.m.material = THIN_E; b.m.scale.set(.025, .025, 2.4); b.m.lookAt(b.m.position.clone().add(d)); b.m.quaternion.setFromUnitVectors(v0.set(0, 0, 1), v1.copy(d).normalize()); C.st.trShown++; }
      else b.m.visible = false;
      b.q0 = o.clone(); b.fx = 1;
    };
  }
  const PLAYER_W = { rifle: .5, revolver: .3, smg: .3, atrifle: 1 };
  let pf = 0;
  const _fire = fire;
  fire = function () {
    const n0 = bullets.length, cur = P.cur; _fire.apply(this, arguments);
    if (bullets.length > n0) {
      const b = bullets[bullets.length - 1]; b.q0 = b.m.position.clone(); b.fx = 1; C.st.trReq++;
      if (rnd() < (PLAYER_W[cur] === undefined ? .35 : PLAYER_W[cur])) { b.m.geometry = TG; b.m.material = THIN_E; const d = b.v.clone().normalize(); b.m.scale.set(.02, .02, 3); b.m.quaternion.setFromUnitVectors(v0.set(0, 0, 1), d); C.st.trShown++; }
      else b.m.visible = false;
    }
  };

  function bulletsPost(dt) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i]; if (!b.fx) { b.q0 = b.m.position.clone(); b.fx = 1; continue; }
      if (stopBullet(b, bullets, i, b.q0.x, b.q0.y, b.q0.z)) continue;
      b.q0.copy(b.m.position);
    }
    const cp = cam.position, pp = P.g.position;
    for (let i = ebul.length - 1; i >= 0; i--) {
      const b = ebul[i]; if (!b.fx) { b.q0 = b.m.position.clone(); b.fx = 1; continue; }
      const q = b.m.position;
      if (!b.hp && stopBullet(b, ebul, i, b.q0.x, b.q0.y, b.q0.z)) continue;
      /* túnel contra el jugador a velocidad alta */
      if (b.v && b.v.lengthSq() > 900 && !b.pl) {
        tmpA.set(pp.x, b.q0.y, pp.z);
        const mid = v0.set((b.q0.x + q.x) / 2, 0, (b.q0.z + q.z) / 2);
        if (hyp(q.x - b.q0.x, q.z - b.q0.z) > 1 && closest(b.q0, q, tmpA.set(pp.x, q.y, pp.z)) < .7 && q.y < pp.y + 2.1 && q.y > pp.y - .2 && hyp(pp.x - q.x, pp.z - q.z) > .75) { b.pl = 1; try { hitP(b.dmg); } catch (e) { } scene.remove(b.m); ebul.splice(i, 1); continue; }
      }
      if (!b.cr && b.v) { const d = closest(b.q0, q, tmpA.set(cp.x, cp.y - .3, cp.z)); if (d < 2.6 && hyp(q.x - cp.x, q.z - cp.z) < 70) { b.cr = 1; C.crack(d); } }
      b.q0.copy(q);
    }
  }

  /* impactos de balas que desaparecen por inB (el motor ya hace polvo; sumamos chispa/polvo según superficie) */
  let lastE = new Set();
  function endBullets() {
    const cur = new Set();
    for (const b of ebul) cur.add(b);
    for (const b of lastE) if (!cur.has(b) && b.life > 0 && b.fx && !b.pl) { const p = b.m.position; if (hyp(p.x - P.g.position.x, p.z - P.g.position.z) > 1.2) C.impact(p.x, Math.max(p.y, 0.1), p.z, p.y < .25 ? 0 : 1.2); }
    lastE = cur;
  }

  /* ------------------------------------------------------------ DROPS regulados */
  const DR = []; C.drops = DR;
  const ARM = { 11: 'L11', 13: 'L13', 15: 'L28', 16: 'N16', 17: 'N17', 18: 'N18' };
  function armList() { try { const k = ARM[level]; if (!k) return null; const o = eval(k); return o && Array.isArray(o.arm) ? o.arm : null; } catch (e) { return null; } }
  function usable(w) { const a = armList(); if (a && a.indexOf(w) < 0) return false; return !!(P.weapons && P.weapons[w]); }
  /* clase del arma del enemigo → arma del jugador cuya munición es compatible */
  const WMAP = { rifle: 'rifle', smg: 'smg', pistol: 'revolver', mg: 'rifle', none: null };
  function classOf(e) {
    if (e.kind17) return { rifle: 'rifle', assault: 'smg', mg: 'mg', officer: 'pistol' }[e.kind17] || 'rifle';
    if (e.k8) return { mosin: 'rifle', stv: 'smg', bar: 'mg', gren: 'rifle' }[e.k8] || 'rifle';
    const t = e.type; if (t === 'sol') return 'rifle'; if (t === 'orcoE' || t === 'trasgo' || t === 'mago') return 'none'; return 'none';
  }
  /* tabla [easy, normal, hard] por clase: munición, granada, botiquín */
  const TAB = {
    rifle:   { ammo: [.24, .19, .14], gren: [.05, .04, .03], med: [.07, .05, .04] },
    smg:     { ammo: [.26, .21, .15], gren: [.05, .04, .03], med: [.07, .05, .04] },
    mg:      { ammo: [.16, .12, .09], gren: [.04, .03, .02], med: [.07, .05, .04] },
    pistol:  { ammo: [.30, .24, .18], gren: [.08, .06, .05], med: [.12, .09, .07] },
    none:    { ammo: [0, 0, 0],       gren: [0, 0, 0],       med: [.05, .04, .03] }
  };
  const SPEC = { gren: { gren: [.22, .18, .13] }, plaga: { med: [.06, .05, .04] }, custodio: { med: [.14, .11, .08], gren: [.06, .05, .04] }, boss: { med: [1, 1, 1] }, mecha: { med: [1, 1, 1], gren: [1, 1, 1] }, granadero: { gren: [.25, .2, .15] } };
  C.table = TAB; C.specials = SPEC;
  const di = () => { try { return difficulty === 'easy' ? 0 : difficulty === 'hard' ? 2 : 1; } catch (e) { return 1; } };
  const AMT = { rifle: 7, smg: 30, revolver: 12 }, CAP = { rifle: 60, smg: 240, revolver: 48 };
  const MAXG = () => (window.CQ50 && CQ50.on) ? 6 : 8;
  const TTL = { ammo: 40, gren: 40, med: 60 };
  C.decide = function (e) {
    const cl = classOf(e), d = di(), T0 = TAB[cl] || TAB.none, sp = SPEC[e.k8 === 'gren' ? 'gren' : e.type] || {}, out = [];
    const pr = k => (sp[k] ? sp[k][d] : T0[k][d]);
    const w = WMAP[cl];
    if (w && usable(w) && rnd() < pr('ammo')) out.push({ k: 'ammo', w });
    if (rnd() < pr('gren') && P.grenades < 6) out.push({ k: 'gren' });
    if (rnd() < pr('med') && P.hp < 100) out.push({ k: 'med' });
    return out.slice(0, 1);   // como mucho un objeto por baja
  };
  const GEO = {}; const MAT = {};
  const mat = c => MAT[c] || (MAT[c] = new T.MeshLambertMaterial({ color: c, emissive: c >> 2 & 0x3f3f3f }));
  function mkItem(k) {
    const g = new T.Group();
    const bx = (w, h, d, c, x, y, z) => { const m = new T.Mesh(GEO[w + h + d] || (GEO[w + h + d] = new T.BoxGeometry(w, h, d)), mat(c)); m.position.set(x, y, z); g.add(m); };
    if (k === 'ammo') { bx(.34, .2, .24, 0x4a4a2a, 0, 0, 0); bx(.36, .04, .06, 0xc8a040, 0, .06, 0); }
    else if (k === 'med') { bx(.4, .26, .28, 0xe8e4d8, 0, 0, 0); bx(.26, .02, .07, 0xc02020, 0, .14, 0); bx(.07, .02, .26, 0xc02020, 0, .14, 0); }
    else { const m = new T.Mesh(GEO.gs || (GEO.gs = new T.SphereGeometry(.13, 8, 6)), mat(0x3a4a20)); g.add(m); bx(.06, .06, .06, 0x777777, 0, .15, 0); }
    return g;
  }
  function floorY(x, z) { try { if (window.CQ50 && CQ50.on && CQ50.S) { const S = CQ50.S, lx = x - S.X; return (S.map === 17 ? floor17(lx, z) : floor18(lx, z)) || 0; } } catch (e) { } return 0; }
  function spawnDrop(it, x, z) {
    while (DR.length >= MAXG()) removeDrop(0);
    const m = mkItem(it.k), y = floorY(x, z) + .3; m.position.set(x, y, z); scene.add(m);
    DR.push({ m, k: it.k, w: it.w, t: TTL[it.k] || 40, y, lv: lvlName() }); C.st.dropMade++; C.st.dropByType[it.k + (it.w ? ':' + it.w : '')] = (C.st.dropByType[it.k + (it.w ? ':' + it.w : '')] || 0) + 1;
  }
  function removeDrop(i) { const d = DR[i]; scene.remove(d.m); DR.splice(i, 1); }
  function dropsUpd(dt) {
    const pp = P.g.position, L = lvlName();
    for (let i = DR.length - 1; i >= 0; i--) {
      const d = DR[i]; d.t -= dt;
      if (d.lv !== L || d.t <= 0 || !playing) { removeDrop(i); continue; }
      d.m.rotation.y += dt * 1.5; d.m.position.y = d.y + Math.sin(performance.now() * .003 + i) * .05;
      if (d.t < 6) d.m.visible = Math.floor(d.t * 4) % 2 === 0;
      if (hyp(d.m.position.x - pp.x, d.m.position.z - pp.z) < 1.7 && !(window.CQ50 && CQ50.on && CQ50.S && CQ50.S.dead)) {
        let ok = true, msg = '';
        if (d.k === 'ammo') { const w = P.weapons[d.w]; if (!w) ok = false; else { w.reserve = Math.min(CAP[d.w], (w.reserve || 0) + AMT[d.w]); msg = '+' + AMT[d.w] + ' cartuchos'; } }
        else if (d.k === 'med') { if (P.hp >= 100) ok = false; else { P.hp = Math.min(100, P.hp + 30); msg = '+30 salud'; } }
        else { if (P.grenades >= 6) ok = false; else { P.grenades++; msg = '+1 granada'; } }
        if (ok) { try { snd(600, .15, 'sine', .05); if (typeof feed === 'function') feed(msg); } catch (e) { } removeDrop(i); }
      }
    }
  }
  /* sustituye el drop aleatorio del motor */
  let inKill = false;
  if (typeof pick === 'function') {
    pick = function (x, z, t) { C.st.dropReq++; if (inKill) return; /* kill() del motor pide drops: la tabla decide */ };
  }
  const _kill = kill;
  kill = function (e) {
    if (!e || !e.g) return _kill.apply(this, arguments);
    const p = e.g.position, x = p.x, z = p.z, l13 = (typeof L13 !== 'undefined' && L13.ammo) ? L13.ammo.length : 0, mk = (typeof MK20 !== 'undefined' && Array.isArray(MK20)) ? MK20.length : 0;
    inKill = true; let r; try { r = _kill.apply(this, arguments); } finally { inKill = false; }
    try {
      /* drops propios de niveles 13 y 20: se filtran con la misma tabla */
      if (typeof L13 !== 'undefined' && L13.ammo && L13.ammo.length > l13) { const it = L13.ammo.pop(); if (it && it.m) { if (!C.decide(e).some(q => q.k === 'ammo')) scene.remove(it.m); else L13.ammo.push(it); } }
      if (mk && typeof MK20 !== 'undefined' && MK20.length > mk) { const it = MK20.pop(); if (it) { const m = it.m || it.g || it.mesh; if (!C.decide(e).some(q => q.k === 'med')) { if (m) scene.remove(m); } else MK20.push(it); } }
      if (playing) for (const it of C.decide(e)) spawnDrop(it, x + (rnd() - .5) * .8, z + (rnd() - .5) * .8);
    } catch (er) { if (!C.err) { C.err = String(er); console.warn('COMBAT50 drop', er); } }
    return r;
  };


  /* ------------------------------------------------------------ LÍNEA DE LAS TRES CRUCES (nivel 17): refuerzo v50.10 */
  /* Segunda alambrada con concertinas, dientes de dragón delante de pozos AT y casamatas, tres puestos de escucha de sacos
     adelantados y dos flancos. Solo geometría estática + colisión (obstB) + cobertura (covers); no toca MG ni servidores. */
  const LN = { done: 0, n: 0 };
  C.line = LN;
  function addLine17() {
    if (LN.done || typeof K17 === 'undefined' || !K17 || !K17.lanes || typeof PB !== 'function' || typeof pBox !== 'function' || typeof pbMesh !== 'function') return;
    LN.done = 1;
    const X = (typeof X17 !== 'undefined' ? X17 : 160000), q = PB(), lanes = K17.lanes.map(l => l.x !== undefined ? l.x : l[0]);
    const cmX = (K17.casemates || []).map(c => c.x !== undefined ? c.x : (c.door ? c.door[0] - 2 : -999)), atX = (K17.at || []).map(a => a.x);
    const fy = (x, z) => { try { return floor17(x, z) || 0; } catch (e) { return 0; } };
    const OB = (x, z, hw, hd, h) => { obstB.push({ x: X + x, z, hw, hd, h }); LN.n++; };
    const CV = (x, z, r) => { try { covers.push({ x: X + x, z, r }); } catch (e) { } };
    const nearLane = (x, m) => lanes.some(l => Math.abs(l - x) < m);
    const SAND = 0xa49470, WOOD = 0x4a3a2a, WIRE = 0x6a645a, CONC = 0x8a8780;
    /* sacos apilados (hileras) de x0..x1 a z, 3 hiladas */
    const bags = (x0, x1, z, rows, ry) => { const L = Math.abs(x1 - x0), n = Math.max(1, Math.round(L / .9)); for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const t = (i + .5 + (r & 1 ? .5 : 0)) / n; if (t > 1) continue; const x = x0 + (x1 - x0) * t; pBox(q, .9, .3, .55, SAND, X + x, fy(x, z) + .15 + r * .3, z, 0, (Math.sin(x * 7.1 + z) * .08) + (ry || 0), 0); } };
    /* 1) segunda alambrada (z=-221) con pasos en los carriles y concertinas */
    {
      const z = -221, gaps = lanes.map(x => [x, 5]).sort((a, b) => a[0] - b[0]); let s0 = -122; const segs = [];
      for (const g of gaps.concat([[110, 0]])) { const e = Math.min(104, g[0] - g[1] / 2); if (e > s0) segs.push([s0, e]); s0 = g[0] + g[1] / 2; }
      for (const [a, b] of segs) {
        for (let x = a; x <= b; x += 2.6) { pBox(q, .09, 1.15, .09, WOOD, X + x, fy(x, z) + .57, z, 0, 0, 0); }
        for (const y of [.3, .65, 1.0]) for (const dz of [-.35, .35]) pBox(q, b - a, .022, .022, WIRE, X + (a + b) / 2, fy((a + b) / 2, z) + y, z + dz, 0, 0, 0);
        for (let x = a + 1; x < b; x += 2.2) pBox(q, .5, .5, .5, WIRE, X + x, fy(x, z) + .3, z + (x * 3 % 1 > .5 ? .5 : -.5), x, x * .7, 0);   // concertinas
        OB((a + b) / 2, z, (b - a) / 2, .55, 1.1);
      }
      for (const x of lanes) for (const sd of [-1, 1]) pBox(q, .1, 1.3, .1, 0xe8e4d8, X + x + sd * 2.6, fy(x, z) + .65, z, 0, 0, 0);
    }
    /* 2) dientes de dragón (z=-232) salvo carriles, casamatas y pozos AT */
    for (let x = -120; x <= 100; x += 3.4) {
      if (nearLane(x, 3.6) || cmX.some(c => Math.abs(c - x) < 7.5) || atX.some(a => Math.abs(a - x) < 4)) continue;
      const z = -232 + (Math.round(x) % 2 ? .5 : -.5), y0 = fy(x, z);
      pBox(q, 1.2, .5, 1.2, CONC, X + x, y0 + .25, z, 0, .4, 0); pBox(q, .8, .4, .8, CONC, X + x, y0 + .7, z, 0, .4, 0); pBox(q, .4, .3, .4, 0x7a776f, X + x, y0 + 1.05, z, 0, .4, 0);
      OB(x, z, .62, .62, 1.2);
    }
    /* 3) puestos de escucha adelantados: tres lados de sacos (abiertos a la trinchera) */
    const posts = [-98, -62, -8, 52, 82];
    for (const px of posts) {
      if (nearLane(px, 5)) continue;
      const z = -224.5, y0 = fy(px, z);
      bags(px - 2.2, px + 2.2, z + 1.1, 3);            // frente (sur)
      bags(px - 2.2, px - 2.2, z - .3, 3); bags(px + 2.2, px + 2.2, z - .3, 3);
      for (const sd of [-1, 1]) { const zz = z + .4; for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) pBox(q, .55, .3, .9, SAND, X + px + sd * 2.2, y0 + .15 + r * .3, zz - k * .8, 0, 0, 0); }
      pBox(q, 4.2, .08, 2, 0x3e352a, X + px, y0 + .04, z - .3, 0, 0, 0);
      OB(px, z + 1.1, 2.5, .38, .95); OB(px - 2.2, z - .5, .38, 1.4, .95); OB(px + 2.2, z - .5, .38, 1.4, .95);
      CV(px, z + .3, 1.8);
    }
    /* 4) flancos: muros de sacos escalonados cerrando los extremos de la línea (oeste -124 / este 106) */
    for (const fx of [-124, 106]) for (let k = 0; k < 3; k++) { const z = -238 + k * 5, x = fx + (fx < 0 ? -k * 1.2 : k * 1.2); bags(x - 1.4, x + 1.4, z, 3); OB(x, z, 1.6, .4, .95); CV(x, z + .8, 1.4); }
    /* 5) caballos de frisa sueltos en tierra de nadie (sin colisión alta: 0,9 m) */
    for (let x = -115; x < 105; x += 13) { if (nearLane(x, 6)) continue; const z = -210 - ((x * 7) % 5), y0 = fy(x, z); for (const sg of [-1, 1]) pBox(q, .08, .08, 1.5, WOOD, X + x, y0 + .45, z, sg * .8, 0, 0), pBox(q, 1.5, .08, .08, WOOD, X + x, y0 + .45, z, 0, 0, sg * .8); OB(x, z, .5, .5, .9); }
    pbMesh(q, scene, VCV);
  }
  if (typeof go17 === 'function') { const _g = go17; go17 = function () { try { addLine17(); } catch (e) { console.warn('COMBAT50 line17', e); } return _g.apply(this, arguments); }; }

  /* ------------------------------------------------------------ bucle */
  const _upd = update;
  update = function (dt) {
    const r = _upd.apply(this, arguments);
    try {
      flashBudget = 0;
      const d = Math.min(dt || .016, .1);
      trUpd(d);
      for (const f of FL) if (f.s.visible) { f.t -= d; if (f.t <= 0) f.s.visible = false; }
      bulletsPost(d); endBullets(); dropsUpd(d);
    } catch (e) { if (!C.err2) { C.err2 = 1; console.warn('COMBAT50 upd', e); } }
    return r;
  };
})();
