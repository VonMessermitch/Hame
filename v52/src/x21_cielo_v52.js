/* =====================================================================================
   v52 · X21CIELO — guerra aérea permanente sobre Varesk (nivel XXI «Las Dos Lunas»)
   Al mirar arriba tiene que sentirse el asedio:
     · cazas navales de Veyrn (biplano mkPlane12 'e', repintado gris marino) contra cazas de
       Eisenmark (mkPlane12 'a', cruces negras) en duelos continuos: persecución con giro
       limitado, ráfagas con trazadoras, humo al tocarlos, caída en barrena y explosión lejana;
       los derribados se reponen desde el borde del mapa para que el combate no se apague;
     · dracos de Eisenmark (dragon21 a escala) escoltando al zepelín y cazando cazas de Veyrn;
     · fuego antiaéreo de Eisenmark/Volskaya (nubecillas de flak) contra los aviones de Veyrn;
     · algún caza de Veyrn ametralla el zepelín (el zepelín ya responde con su propio fuego).
   Reutiliza: mkPlane12 (v23), VARESK21.mkDragon (dragon21), trc16, burst, smoke, fb12,
   flashLight, samp34 (mg15, ex_far*, ex_big1, at_gun). Sin daño al jugador: es atmósfera.
   Coste: ≤ 8 aparatos + 3 dracos, IA O(n²) con n ≤ 11; trazadoras limitadas por fotograma.
   API: window.X21CIELO { stats(), clear(), cfg }
   ===================================================================================== */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  var T = window.THREE; if (!T) return;
  var hyp = Math.hypot, rnd = Math.random;
  var C = {
    list: [], deb: [], t: 0, spawnT: 0, flakT: 0, on: false,
    cfg: { veyrn: 3, eis: 3, dracos: 3, alt0: 95, alt1: 190, radius: 360, speed: 44 },
    st: { spawned: 0, downV: 0, downE: 0, bursts: 0, flak: 0, ms: 0, msMax: 0, n: 0 }
  };
  window.X21CIELO = C;
  function lv() { try { return typeof level !== 'undefined' && level === 21 && typeof playing !== 'undefined' && playing; } catch (e) { return false; } }
  function det() { try { return typeof G !== 'undefined' && G ? +G.detail : 1; } catch (e) { return 1; } }
  function snd(n, v, x, z, reach) { try { if (typeof samp34 === 'function') samp34(n, v, 0.9 + rnd() * 0.2, x, z, { reach: reach || 120, max: 900 }); } catch (e) { } }
  function centre() {
    /* el combate gira sobre el jugador, desplazado hacia el frente de asedio (este/noreste) */
    var p = P.g.position; return [p.x + 60, p.z - 80];
  }

  /* --- modelos (geometría cacheada y clonada) --- */
  var GEO = {};
  function recolor(geo, from, to) {
    var c = geo.attributes.color; if (!c) return geo;
    var a = c.array, f = from.map(function (h) { return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; });
    var tt = to.map(function (h) { return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; });
    for (var i = 0; i < a.length; i += 3) {
      for (var k = 0; k < f.length; k++) {
        if (Math.abs(a[i] - f[k][0]) < 0.02 && Math.abs(a[i + 1] - f[k][1]) < 0.02 && Math.abs(a[i + 2] - f[k][2]) < 0.02) { a[i] = tt[k][0]; a[i + 1] = tt[k][1]; a[i + 2] = tt[k][2]; break; }
      }
    }
    c.needsUpdate = true; return geo;
  }
  function planeMesh(side) {
    if (typeof mkPlane12 !== 'function') return null;
    var g = mkPlane12('fight', side === 'eis' ? 'a' : 'e');
    if (side === 'veyrn') {
      /* gris marino de la aviación naval de Veyrn con franja de timón azul */
      g.traverse(function (m) {
        if (!m.isMesh || !m.geometry) return;
        if (!GEO.v) GEO.v = recolor(m.geometry.clone(), [0x6a5a3a, 0x4a3f29, 0x9a2a1a], [0x4a5868, 0x343e4a, 0x2a4a8a]);
        m.geometry = GEO.v;
      });
    }
    /* de noche el biplano es una silueta negra: material propio con algo de emisión (luz de luna)
       y llama de escape del motor para leerlo contra el cielo */
    var k = side;
    g.traverse(function (m) {
      if (!m.isMesh || !m.material) return;
      if (!GEO['m' + k]) { GEO['m' + k] = m.material.clone(); if (GEO['m' + k].emissive) GEO['m' + k].emissive.setHex(side === 'veyrn' ? 0x2a3440 : 0x34302a); }
      m.material = GEO['m' + k];
    });
    if (!GEO.glow) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 32;
      var cx = cv.getContext('2d'), gr = cx.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,220,150,1)'); gr.addColorStop(0.4, 'rgba(255,140,40,.6)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
      cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
      GEO.glow = new T.SpriteMaterial({ map: new T.CanvasTexture(cv), blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
    }
    for (var sx = -1; sx <= 1; sx += 2) {
      var sp = new T.Sprite(GEO.glow); sp.scale.set(1.6, 1.6, 1); sp.position.set(sx * 0.55, 0.1, 2.2); g.add(sp);
    }
    g.scale.setScalar(1.4);
    scene.add(g);
    return g;
  }

  /* --- alta / baja --- */
  function spawn(side, kind) {
    var c = centre(), an = rnd() * 6.283, R = C.cfg.radius + 120;
    var g = kind === 'draco' ? (window.VARESK21 && VARESK21.mkDragon ? VARESK21.mkDragon(0.24) : null) : planeMesh(side);
    if (!g) return null;
    var a = {
      g: g, side: side, kind: kind, hp: kind === 'draco' ? 140 : 70, alive: true,
      p: new T.Vector3(c[0] + Math.cos(an) * R, C.cfg.alt0 + rnd() * (C.cfg.alt1 - C.cfg.alt0), c[1] + Math.sin(an) * R),
      v: new T.Vector3(-Math.cos(an), 0, -Math.sin(an)).multiplyScalar(kind === 'draco' ? 30 : C.cfg.speed),
      tgt: null, cd: 1 + rnd() * 2, think: 0, bank: 0, ph: rnd() * 6, smoke: 0, burnT: 0, wob: rnd() * 6
    };
    g.position.copy(a.p);
    C.list.push(a); C.st.spawned++;
    return a;
  }
  function remove(a) { try { scene.remove(a.g); } catch (e) { } var i = C.list.indexOf(a); if (i >= 0) C.list.splice(i, 1); }
  function down(a, by) {
    if (!a.alive) return;
    a.alive = false; a.fall = 0; a.spin = (rnd() - 0.5) * 4; a.v.y -= 6;
    if (a.side === 'veyrn') C.st.downV++; else C.st.downE++;
    try { burst(a.p.x, a.p.y, a.p.z, 0xffa040, 12, 0.8, 10); } catch (e) { }
    try { if (typeof fb12 === 'function') fb12(a.p.x, a.p.y, a.p.z, 4, 0.8, 0); } catch (e) { }
    try { flashLight(a.p.x, a.p.y, a.p.z, 4, 0.25, 0xffa040); } catch (e) { }
    snd('ex_far' + (1 + (rnd() * 3 | 0)), 0.7, a.p.x, a.p.z, 200);
    /* aviso ocasional de la escuadra */
    try {
      if (rnd() < 0.35 && typeof say === 'function') {
        var tx = a.side === 'veyrn' ? (a.kind === 'draco' ? '' : ['¡Han tumbado a uno de los nuestros!', '¡Cae un caza de la Marina!'][rnd() * 2 | 0]) : (a.kind === 'draco' ? '¡Un draco cae ardiendo!' : ['¡Bien! ¡Derribado el de la cruz negra!', '¡Uno menos de Eisenmark!'][rnd() * 2 | 0]);
        if (tx) say(tx, 2.2);
      }
    } catch (e) { }
  }

  /* --- vuelo --- */
  var A1 = new T.Vector3(), A2 = new T.Vector3();
  function steer(a, tx, ty, tz, turn, spd, dt) {
    A1.set(tx - a.p.x, ty - a.p.y, tz - a.p.z); if (A1.lengthSq() < 1) return;
    A1.setLength(spd);
    var ox = a.v.x, oz = a.v.z;
    a.v.lerp(A1, Math.min(1, turn * dt)).setLength(spd);
    var cross = ox * a.v.z - oz * a.v.x;
    a.bank += (Math.max(-1.1, Math.min(1.1, -cross * 0.02)) - a.bank) * Math.min(1, dt * 3);
  }
  function orient(a) {
    A2.copy(a.p).add(a.v); a.g.lookAt(A2); a.g.rotateZ(a.bank);
  }
  function enemiesOf(a) { var o = []; for (var i = 0; i < C.list.length; i++) { var b = C.list[i]; if (b.alive && b.side !== a.side) o.push(b); } return o; }
  var trcN = 0;
  function fire(a, b, dist) {
    a.cd = 0.25 + rnd() * 0.25; a.burst = (a.burst || 0) + 1;
    if (a.burst > 6) { a.burst = 0; a.cd = 1.6 + rnd() * 1.4; }
    C.st.bursts++;
    if (trcN < (det() ? 4 : 2)) {
      trcN++;
      try {
        var o = a.p.clone().addScaledVector(a.v.clone().normalize(), 4);
        var miss = 6 + dist * 0.04, e = b.p.clone().add(new T.Vector3((rnd() - 0.5) * miss, (rnd() - 0.5) * miss, (rnd() - 0.5) * miss));
        if (typeof trc16 === 'function') trc16(o, e, a.side === 'veyrn' ? 0xffd070 : 0xff9a50);
      } catch (e2) { }
    }
    if (rnd() < 0.15) snd('mg15', 0.35, a.p.x, a.p.z, 90);
    if (a.kind === 'draco') { if (rnd() < 0.25) { try { burst(a.p.x + a.v.x * 0.3, a.p.y, a.p.z + a.v.z * 0.3, 0xff7a20, 6, 0.6, 9); flashLight(a.p.x, a.p.y, a.p.z, 4, 0.2, 0xff7a30); } catch (e4) { } } }
    else if (rnd() < 0.5) { try { burst(a.p.x + a.v.x * 0.1, a.p.y + 0.6, a.p.z + a.v.z * 0.1, 0xffe0a0, 2, 0.15, 3); } catch (e5) { } }
    var hitP = Math.max(0.03, 0.22 - dist / 900) * (a.side === 'veyrn' ? 1.5 : 1) * (b.kind === 'draco' ? 0.7 : 1);
    if (rnd() < hitP) {
      b.hp -= 5 + rnd() * 6;
      if (b.hp < 35 && !b.burnT) b.burnT = 0.01;
      try { burst(b.p.x, b.p.y, b.p.z, 0xffe0a0, 3, 0.3, 4); } catch (e3) { }
      if (b.hp <= 0) down(b, a);
    }
  }
  function flyAlive(a, dt) {
    var c = centre(), spd = a.kind === 'draco' ? 30 : C.cfg.speed, turn = a.kind === 'draco' ? 1.5 : 1.1;
    a.think -= dt;
    if (a.think <= 0 || !a.tgt || !a.tgt.alive) {
      a.think = 2 + rnd() * 2;
      var E = enemiesOf(a), best = null, bs = 1e9;
      for (var i = 0; i < E.length; i++) { var d = a.p.distanceTo(E[i].p) * (E[i].kind === 'draco' && a.kind !== 'draco' ? 1.3 : 1); if (d < bs) { bs = d; best = E[i]; } }
      a.tgt = best;
      /* dracos: escolta del zepelín salvo que haya un caza de Veyrn cerca */
      if (a.kind === 'draco' && best && bs > 220) a.tgt = null;
    }
    var V = window.VARESK21 && VARESK21.V, zep = V && V.zep && V.zep.g;
    if (a.tgt) {
      var b = a.tgt, d2 = a.p.distanceTo(b.p);
      /* persecución con anticipación */
      steer(a, b.p.x + b.v.x * 0.8, b.p.y + b.v.y * 0.8, b.p.z + b.v.z * 0.8, turn, spd * (d2 < 60 ? 0.9 : 1.08), dt);
      a.cd -= dt;
      if (a.cd <= 0 && d2 < 240) {
        A1.copy(b.p).sub(a.p).normalize();
        A2.copy(a.v).normalize();
        if (A1.dot(A2) > 0.92) fire(a, b, d2);
      }
      /* evitar choque */
      if (d2 < 18) a.v.y += 22 * dt * (a.p.y > b.p.y ? 1 : -1);
    } else if (a.kind === 'draco' && zep) {
      var zp = zep.position, an = C.t * 0.25 + a.ph;
      steer(a, zp.x + Math.cos(an) * 45, zp.y - 8 + Math.sin(an * 1.7) * 6, zp.z + Math.sin(an) * 45, turn, spd, dt);
    } else if (a.side === 'veyrn' && zep && rnd() < 0.5) {
      /* pasada de ametrallamiento sobre el zepelín */
      var zp2 = zep.position, d3 = a.p.distanceTo(zp2);
      steer(a, zp2.x, zp2.y + 10, zp2.z, turn, spd, dt);
      a.cd -= dt;
      if (a.cd <= 0 && d3 < 200 && trcN < 4) { a.cd = 0.4; trcN++; try { trc16(a.p.clone(), zp2.clone().add(new T.Vector3((rnd() - 0.5) * 20, (rnd() - 0.5) * 8, (rnd() - 0.5) * 30)), 0xffd070); } catch (e) { } }
      if (d3 < 40) { a.v.y += 30 * dt; a.tgt = null; a.think = 3; }
    } else {
      var an2 = C.t * 0.12 + a.ph;
      steer(a, c[0] + Math.cos(an2) * C.cfg.radius, C.cfg.alt0 + 50, c[1] + Math.sin(an2) * C.cfg.radius * 0.7, turn * 0.6, spd, dt);
    }
    /* límites de altura y de área */
    var alt = a.p.y;
    if (alt < C.cfg.alt0 - 20) a.v.y += 18 * dt;
    if (alt > C.cfg.alt1 + 30) a.v.y -= 14 * dt;
    if (hyp(a.p.x - c[0], a.p.z - c[1]) > C.cfg.radius * 1.6) steer(a, c[0], alt, c[1], turn, spd, dt);
    a.p.addScaledVector(a.v, dt);
    a.g.position.copy(a.p);
    orient(a);
    if (a.kind === 'draco') {
      /* aleteo: balanceo del cuerpo (la malla es rígida) */
      a.wob += dt * 5; a.g.rotateZ(Math.sin(a.wob) * 0.12); a.g.position.y += Math.sin(a.wob) * 0.8;
    }
    /* tocado: humo negro y llamas */
    if (a.burnT) {
      a.smoke -= dt;
      if (a.smoke <= 0) { a.smoke = 0.12; try { smoke(a.p.x, a.p.y, a.p.z, 2.4, 3, 0x1e1e1e, 0.5, 0.6); } catch (e) { } }
    }
  }
  function flyDown(a, dt) {
    a.fall += dt;
    a.v.y -= 9.8 * dt;
    a.p.addScaledVector(a.v, dt);
    a.g.position.copy(a.p);
    a.g.rotateZ(a.spin * dt); a.g.rotateX(0.4 * dt);
    a.smoke -= dt;
    if (a.smoke <= 0) {
      a.smoke = 0.06;
      try { smoke(a.p.x, a.p.y, a.p.z, 3.2, 4, 0x1a1a1a, 0.5, 0.8); } catch (e) { }
      try { if (rnd() < 0.5 && typeof fb12 === 'function') fb12(a.p.x, a.p.y, a.p.z, 2.2, 0.4, 0); } catch (e) { }
    }
    var f = 0; try { if (window.VARESK21) f = 0; } catch (e) { }
    if (a.p.y < 8 || a.fall > 14) {
      var near = hyp(a.p.x - P.g.position.x, a.p.z - P.g.position.z);
      try { burst(a.p.x, Math.max(2, a.p.y), a.p.z, 0xffa040, 18, 1, 12); fb12(a.p.x, Math.max(2, a.p.y), a.p.z, 8, 1, 1); flashLight(a.p.x, 6, a.p.z, 6, 0.4, 0xffa040); smoke(a.p.x, 3, a.p.z, 8, 6, 0x222222, 0.7, 1); } catch (e) { }
      snd(near < 160 ? 'ex_big1' : 'ex_far' + (1 + (rnd() * 3 | 0)), near < 160 ? 0.8 : 0.6, a.p.x, a.p.z, 260);
      try { if (near < 90 && typeof shake !== 'undefined') shake = Math.max(shake || 0, 0.25); } catch (e) { }
      remove(a);
    }
  }

  /* --- antiaéreo enemigo contra los aviones de Veyrn --- */
  function flak(dt) {
    C.flakT -= dt; if (C.flakT > 0) return;
    C.flakT = 0.7 + rnd() * 1.1;
    var V = C.list.filter(function (a) { return a.alive && a.side === 'veyrn'; });
    if (!V.length) return;
    var a = V[(rnd() * V.length) | 0], m = 20 + rnd() * 30;
    var x = a.p.x + (rnd() - 0.5) * m, y = a.p.y + (rnd() - 0.4) * m * 0.6, z = a.p.z + (rnd() - 0.5) * m;
    C.st.flak++;
    try { burst(x, y, z, 0xffd080, 4, 0.25, 5); smoke(x, y, z, 5, 4, 0x2a2826, 0.6, 1.3); flashLight(x, y, z, 2.5, 0.12, 0xffc070); } catch (e) { }
    if (rnd() < 0.3) snd('at_gun', 0.25, x, z, 160);
    if (hyp(x - a.p.x, z - a.p.z) < 10 && rnd() < 0.03) { a.hp -= 10; if (!a.burnT) a.burnT = 0.01; if (a.hp <= 0) down(a, null); }
  }

  function tick(dt) {
    if (!lv()) { if (C.on) clear(); return; }
    if (!P || !P.g) return;
    /* una sola vez por fotograma aunque otros módulos vuelvan a envolver update */
    var tm = typeof time !== 'undefined' ? time : performance.now();
    if (C.lastTm === tm) return; C.lastTm = tm;
    var t0 = performance.now();
    if (!C.on) { C.on = true; C.spawnT = 2; }
    C.t += dt; trcN = 0;
    var V = window.VARESK21 && VARESK21.V;
    if (V && V.ending) { /* el cielo sigue: es el fondo del final */ }
    /* mantener las alas de ambos bandos y los dracos (reposición escalonada desde el borde) */
    C.spawnT -= dt;
    if (C.spawnT <= 0) {
      C.spawnT = 6 + rnd() * 8;
      var lowD = det() === 0, nv = 0, ne = 0, nd = 0;
      C.list.forEach(function (a) { if (!a.alive) return; if (a.kind === 'draco') nd++; else if (a.side === 'veyrn') nv++; else ne++; });
      var wantV = lowD ? 2 : C.cfg.veyrn, wantE = lowD ? 2 : C.cfg.eis, wantD = lowD ? 2 : C.cfg.dracos;
      if (nv < wantV) spawn('veyrn', 'plane');
      else if (ne < wantE) spawn('eis', 'plane');
      else if (nd < wantD) spawn('eis', 'draco');
      if (C.t < 3) { for (var k = 0; k < 2; k++) { spawn('veyrn', 'plane'); spawn('eis', 'plane'); } spawn('eis', 'draco'); spawn('eis', 'draco'); }
    }
    for (var i = C.list.length - 1; i >= 0; i--) {
      var a = C.list[i];
      if (a.alive) flyAlive(a, dt); else flyDown(a, dt);
    }
    flak(dt);
    var d = performance.now() - t0; C.st.ms += d; C.st.n++; if (d > C.st.msMax) C.st.msMax = d;
  }
  function clear() { C.list.slice().forEach(remove); C.on = false; C.t = 0; }
  C.clear = clear;
  C.stats = function () {
    var o = { alive: { veyrn: 0, eis: 0, draco: 0 }, falling: 0 };
    C.list.forEach(function (a) { if (!a.alive) o.falling++; else if (a.kind === 'draco') o.alive.draco++; else o.alive[a.side]++; });
    o.st = C.st; o.avgMs = C.st.n ? +(C.st.ms / C.st.n).toFixed(3) : 0; o.maxMs = +C.st.msMax.toFixed(2);
    return o;
  };

  /* enganche: envolver update una sola vez por función (registro, no flag sobre la función) */
  var REG = window.__x21cielo || (window.__x21cielo = []);
  function hook() {
    if (typeof window.update !== 'function') return false;
    if (REG.indexOf(window.update) >= 0) return true;
    var u = window.update;
    var w = function (dt) { var r = u.apply(this, arguments); try { tick(Math.min(0.05, dt || 0.016)); } catch (e) { C.err = String(e && e.message || e); } return r; };
    REG.push(w); window.update = w;
    try { update = w; } catch (e) { }
    return true;
  }
  var n = 0, iv = setInterval(function () { if (hook() || ++n > 40) clearInterval(iv); }, 1000);
})();
