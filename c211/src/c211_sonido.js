/* =========================================================================
   c211/src/c211_sonido.js — Capítulo 21/1 · AMBIENTE SONORO POR ZONAS
   Solo muestras que ya están en el juego (SND34 vía samp34). Nada se genera.
   · zona por posición (calles / puerto / zonas militares / dentro de edificio huecos)
   · emisores puntuales a distancia aleatoria (minDist–maxDist) alrededor del jugador, a intervalos aleatorios
   · atenuación por obstáculos: cuántas cajas de colisión (obstB) corta el segmento emisor→jugador
   · tope global de sonidos ambientales simultáneos (3) y por muestra (los MAXV34 del motor)
   · bucle de olas cerca de la costa con volumen según la distancia al agua
   Lo que falta (campanas, gaviotas, sirena…) está listado en C.SND_MISSING y docs/C211_AUDIO_FALTANTE.md.
   ========================================================================= */
(function () {
  'use strict';
  var C = window.C211 = window.C211 || {};
  var X = 240000, K = null;
  var S = C.snd = { zone: null, inside: false, live: [], next: {}, wave: null, stats: { played: 0, skipped: 0, occl: 0, cap: 0 }, hollow: [] };
  var CAP = 3, DUR = 3.2;

  function blocked(ax, az, bx, bz) {   /* coordenadas locales; cuenta cajas atravesadas (máx 3) */
    var n = 0, A = typeof obstB !== 'undefined' ? obstB : null; if (!A) return 0;
    var minx = Math.min(ax, bx) + X, maxx = Math.max(ax, bx) + X, minz = Math.min(az, bz), maxz = Math.max(az, bz);
    var dx = bx - ax, dz = bz - az;
    for (var i = 0; i < A.length && n < 3; i++) {
      var o = A[i]; if (!o || o.h - (o.y0 || 0) < 2.2) continue;
      if (o.x + o.hw < minx || o.x - o.hw > maxx || o.z + o.hd < minz || o.z - o.hd > maxz) continue;
      /* intersección segmento-AABB (slab 2D) */
      var ox = o.x - X, t0 = 0, t1 = 1, ok = true;
      var p = [[dx, ax, ox - o.hw, ox + o.hw], [dz, az, o.z - o.hd, o.z + o.hd]];
      for (var k = 0; k < 2 && ok; k++) {
        var d = p[k][0], s = p[k][1];
        if (Math.abs(d) < 1e-6) { if (s < p[k][2] || s > p[k][3]) ok = false; }
        else { var u0 = (p[k][2] - s) / d, u1 = (p[k][3] - s) / d; if (u0 > u1) { var tt = u0; u0 = u1; u1 = tt; } t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); if (t0 > t1) ok = false; }
      }
      if (ok) n++;
    }
    return n;
  }
  function insideAt(x, z) {
    for (var i = 0; i < S.hollow.length; i++) { var b = S.hollow[i]; if (Math.abs(x - b.x) < b.w / 2 - 0.3 && Math.abs(z - b.z) < b.d / 2 - 0.3) return b; }
    return null;
  }
  function zoneAt(x, z) {
    if (insideAt(x, z)) return C.SND_ZONES.filter(function (q) { return q.id === 'interior'; })[0];
    for (var i = 0; i < C.SND_ZONES.length; i++) { var q = C.SND_ZONES[i]; if (q.test && q.test(x, z)) return q; }
    return C.SND_ZONES[0];
  }
  function playEm(em, px, pz, now) {
    S.live = S.live.filter(function (t) { return now - t < DUR; });
    if (S.live.length >= CAP) { S.stats.cap++; return; }
    var a = Math.random() * Math.PI * 2, r = em[6] + Math.random() * (em[7] - em[6]);
    var ex = px + Math.cos(a) * r, ez = pz + Math.sin(a) * r;
    var vol = em[1], n = r > 25 ? blocked(px, pz, ex, ez) : 0;
    if (n) { vol *= Math.pow(0.55, n); S.stats.occl++; }
    if (S.inside && r > 8) vol *= 0.5;                 /* dentro: lo de fuera llega apagado */
    var rate = em[2] + Math.random() * (em[3] - em[2]);
    if (S.inside && r > 8) rate *= 0.92;
    var ok = samp34(em[0], vol, rate, X + ex, ez, { reach: Math.max(14, r * 0.55), max: r + 30 });
    if (ok) { S.live.push(now); S.stats.played++; } else S.stats.skipped++;
  }
  function waveTick(px, pz) {
    var d = 99;
    try { var cz = K.coastZ(px); if (cz !== undefined && cz !== null) d = Math.abs(pz - cz); } catch (e) { }
    if (pz > -150) d = Math.min(d, Math.abs(pz - -88));
    var want = d < 40 && !S.inside ? 0.22 * (1 - d / 40) : 0;
    if (want > 0.01 && !S.wave) { var h = samp34('amb_wave', 0.001, 0.9, null, null, { loop: true }); if (h && h.gn) S.wave = h; }
    if (S.wave) {
      try {
        var g = S.wave.gn.gain, t = ac.currentTime, base = (typeof G !== 'undefined' && G.vol != null ? G.vol : 0.8) * 0.7;
        g.cancelScheduledValues(t); g.setTargetAtTime(want * base, t, 0.6);
        if (want <= 0.01) { S.waveOff = (S.waveOff || 0) + 1; if (S.waveOff > 25) { S.wave.s.stop(t + 1); S.wave = null; S.waveOff = 0; } } else S.waveOff = 0;
      } catch (e) { S.wave = null; }
    }
  }

  var acc = 0;
  C.mods = C.mods || [];
  C.mods.push({
    id: 'sonido',
    build: function (kit) {
      K = kit; X = VARESK21.X21;
      S.hollow = VARESK21.buildings.filter(function (b) { return b.kind === 'hollow' && !b.rot; });
      S.next = {}; S.live.length = 0;
    },
    load: function () { S.next = {}; },
    tick: function (dt, pp) {
      acc += dt; if (acc < 0.5) return; var step = acc; acc = 0;
      if (typeof samp34 !== 'function' || typeof ac === 'undefined' || !ac) return;
      var px = pp.x - X, pz = pp.z, now = performance.now() / 1000;
      S.inside = !!insideAt(px, pz);
      var z = zoneAt(px, pz);
      if (z !== S.zone) { S.zone = z; S.zoneName = z.name; }
      for (var i = 0; i < z.em.length; i++) {
        var em = z.em[i], key = z.id + i;
        if (S.next[key] === undefined) { S.next[key] = now + em[4] * (0.3 + Math.random() * 0.9); continue; }
        if (now >= S.next[key]) { S.next[key] = now + em[4] + Math.random() * (em[5] - em[4]); playEm(em, px, pz, now); }
      }
      waveTick(px, pz);
    },
    leave: function () { if (S.wave) { try { S.wave.s.stop(); } catch (e) { } S.wave = null; } }
  });
  C.sndTest = function () { return { zone: S.zone ? S.zone.id : null, inside: S.inside, hollow: S.hollow.length, stats: S.stats, wave: !!S.wave }; };
})();
