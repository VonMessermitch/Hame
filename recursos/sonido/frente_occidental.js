/* =====================================================================================================
   recursos/sonido/frente_occidental.js · FRENTE · ambientación sonora con el «Western Front Sound Sampler»
   (Turkraft Games, itch.io · ver assets/audio/processed/frente/LICENCIA_WesternFront.txt y docs/CREDITOS_SONIDO.md)
   Archivos: assets/audio/processed/frente/<nombre>.ogg (40 muestras, se cargan a demanda en el AudioContext del juego).

   Qué agrega (todos los modos; si no hay audio o una muestra no cargó, no hace nada):
   1. Ambiente por nivel (tabla AMB): lazos de trinchera, grillos de noche y lluvia (cuando llueve de verdad: RAIN11),
      más un director de «frente lejano» que dispara cada tanto artillería lejana filtrada, fusilería en masa,
      obuses que pasan por arriba, el teléfono de campaña, la alondra o el resoplido de un caballo, según el nivel.
   2. Capas sobre eventos del motor (envoltorios, sin cambiar la lógica):
      · snd12boom (explosiones): estallido grande o chico cerca, y escombros o metralla que caen.
      · shootSol (un enemigo le dispara al jugador): balas que chasquean por arriba o rebotan cerca.
      · flare16 (bengala de Taikin): disparo de bengala.
      · SM.CAB (caballos de Sarmiento): galope mientras el jugador cabalga.
   API: FRENTE.play(nombre, vol, x, z, o) · FRENTE.loop(nombre, vol) · FRENTE.stop(nombre) · FRENTE.AMB · FRENTE.stats
   ===================================================================================================== */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.FRENTE) return;
  const BASE = 'assets/audio/processed/frente/';
  const F = window.FRENTE = { buf: {}, pend: {}, loops: {}, stats: { cargadas: 0, sonadas: 0, errores: 0 }, on: true };
  const ctx = () => (typeof ac !== 'undefined' && ac) ? ac : null;
  const out = () => { try { return typeof out34 === 'function' ? out34() : (typeof AB === 'function' ? AB() : ac.destination); } catch (e) { return ac.destination; } };
  const volG = () => { try { return G.vol == null ? .8 : G.vol; } catch (e) { return .8; } };
  const now = () => (typeof time !== 'undefined' ? time : performance.now() / 1000);

  function cargar(n) {
    const A = ctx(); if (!A || F.buf[n] || F.pend[n]) return;
    F.pend[n] = 1;
    fetch(BASE + n + '.ogg').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(ab => new Promise((ok, no) => A.decodeAudioData(ab, ok, no)))
      .then(b => { F.buf[n] = b; F.stats.cargadas++; })
      .catch(() => { F.stats.errores++; F.pend[n] = 2; });
  }
  /* nombre, volumen 0..1, x/z mundo (opcional), o: {rate, delay, max, reach, lp} */
  function play(n, vol, x, z, o) {
    const A = ctx(); if (!A || !F.on) return false; const b = F.buf[n]; if (!b) { cargar(n); return false; }
    try {
      if (typeof sfxOK === 'function' && !sfxOK()) return true;
      o = o || {}; let g = (vol == null ? 1 : vol) * volG() * (.9 + Math.random() * .2), lp = o.lp || 0;
      if (x != null && typeof cam !== 'undefined') { const d = Math.hypot(cam.position.x - x, cam.position.z - z); if (d > (o.max || 400)) return true; g *= 1 / (1 + d / (o.reach || 22)); if (d > 30) lp = Math.max(700, 15000 - d * 60); }
      if (g < .004) return true;
      const s = A.createBufferSource(); s.buffer = b; s.playbackRate.value = (o.rate || 1) * (.96 + Math.random() * .08);
      const gn = A.createGain(); gn.gain.value = g; let h = s;
      if (lp) { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; s.connect(f); h = f; }
      h.connect(gn); gn.connect(out()); s.start(A.currentTime + (o.delay || 0)); F.stats.sonadas++; return true;
    } catch (e) { return false; }
  }
  /* lazo de ambiente con fundido (vol 0 = apagar) */
  function loop(n, vol) {
    const A = ctx(); if (!A) return; let L = F.loops[n];
    if (!L) { if (!vol) return; const b = F.buf[n]; if (!b) { cargar(n); return; }
      const s = A.createBufferSource(); s.buffer = b; s.loop = true; const gn = A.createGain(); gn.gain.value = 0; s.connect(gn); gn.connect(out()); s.start(); L = F.loops[n] = { s, gn, v: 0 }; }
    const v = (vol || 0) * volG(); if (Math.abs(v - L.v) < .005) return; L.v = v;
    try { L.gn.gain.setTargetAtTime(v, A.currentTime, 1.2); } catch (e) { L.gn.gain.value = v; }
  }
  function stop(n) { loop(n, 0); }
  F.play = play; F.loop = loop; F.stop = stop; F.cargar = cargar;

  /* ---------------------------------------------------------------- ambiente por nivel
     lazo: {trinchera, grillos} volumen · lejos: eventos de frente lejano por minuto · art: artillería · fus: fusilería
     aves / caballos / tel: extras · ciudad: derrumbes lejanos */
  const T_ = { trinchera: .32 }, AMB = {
    1:  { lejos: 1.2, art: 1, aves: 1, caballos: 1 },
    2:  { lazo: T_, lejos: 4, art: 1, fus: 1, tel: 1 },
    3:  { lazo: { trinchera: .18 }, lejos: 2, art: 1, sordo: 1 },
    4:  { lejos: 2, art: 1, fus: 1 },
    5:  { lazo: { trinchera: .2 }, lejos: 3, art: 1, fus: 1, aves: 1 },
    6:  { lejos: 3, art: 1, fus: 1, aves: 1 },
    7:  { lazo: { grillos: .28 }, lejos: 1.5, art: 1, aves: 1 },
    8:  { lejos: 2.5, art: 1, fus: 1, caballos: 1 },
    9:  { lazo: T_, lejos: 4, art: 1, fus: 1, caballos: 1, tel: 1 },
    10: { lejos: 2.5, art: 1, fus: 1 },
    11: { lazo: { trinchera: .26 }, lejos: 1, art: 1, caballos: 1, charla: 1, tel: 1 },
    13: { lazo: { grillos: .3 }, lejos: 1.2, art: 1 },
    14: { lazo: { trinchera: .18 }, lejos: 5, art: 1, fus: 1, ciudad: 1 },
    15: { lejos: 1.5, art: 1 },
    16: { lazo: { grillos: .22 }, lejos: 1.5, art: 1 },
    17: { lazo: { trinchera: .2 }, lejos: 4, art: 1, fus: 1, aves: 1 },
    18: { lazo: { trinchera: .22 }, lejos: 4, art: 1, fus: 1, tel: 1 },
    19: { lejos: 3, art: 1, fus: 1 },
    20: { lazo: T_, lejos: 4.5, art: 1, fus: 1, tel: 1 },
    21: { lazo: { grillos: .12 }, lejos: 4, art: 1, fus: 1, ciudad: 1 },
    22: { lejos: .8, art: 1 },
    23: { lazo: { trinchera: .2 }, lejos: 3, art: 1, fus: 1, caballos: 1, tel: 1 }
  };
  F.AMB = AMB;
  const LOOPS = { trinchera: 'trench_life_loop', grillos: 'night_crickets_loop', lluvia: 'rain_loop' };
  const R = Math.random, pick = a => a[(R() * a.length) | 0];
  function lejano(A) {   // un evento del frente lejano, desde una dirección al azar, filtrado y con retardo de distancia
    const k = R(), d = 600 + R() * 900, lp = A.sordo ? 500 : 1400 + R() * 900, dl = Math.min(2.5, d / 340) * .3;
    if (A.art && k < .5) { play(pick(['howitzer_near_01', 'field_gun_near_01', 'shell_heavy_near_01', 'trench_mortar_near_01']), .5 + R() * .3, null, null, { lp, delay: dl, rate: .85 + R() * .15 }); if (R() < .3) play('echo_trench_field_gun_01', .25, null, null, { lp, delay: dl + .25 }); }
    else if (A.fus && k < .72) play(pick(['massed_rifles_medium_01', 'lmg_burst_near_01']), .3 + R() * .2, null, null, { lp: lp * .8, delay: dl });
    else if (A.art && k < .82) play('shell_passing_overhead_01', .35, null, null, { lp: 4000 });
    else if (A.ciudad && k < .9) play('building_collapse_near_01', .35, null, null, { lp: 900 });
    else if (A.tel && k < .94) play('field_telephone_alert', .22, null, null, { lp: 3500 });
    else if (A.aves && k < .97) play('skylark_01', .3);
    else if (A.caballos) play('horse_snort_01', .25, null, null, { lp: 5000 });
    else if (A.charla) play('men_talking_british_01', .22, null, null, { lp: 3000 });
  }
  const precarga = ['shell_heavy_near_01', 'shell_small_near_01', 'debris_falling_01', 'shrapnel_rain_01', 'cracks_overhead_01', 'ricochet_01', 'impact_sandbag_01',
    'howitzer_near_01', 'field_gun_near_01', 'trench_mortar_near_01', 'shell_passing_overhead_01', 'massed_rifles_medium_01', 'lmg_burst_near_01', 'echo_trench_field_gun_01',
    'trench_life_loop', 'night_crickets_loop', 'rain_loop', 'field_telephone_alert', 'skylark_01', 'horse_snort_01', 'men_talking_british_01', 'building_collapse_near_01',
    'flare_launch_01', 'hooves_gallop_01'];
  let lvPrev = null, nextT = 0, precargado = false, galT = 0;
  function nivelActual() {
    let lv = null; try { lv = level; } catch (e) { }
    try { if (window.CQ50 && CQ50.on) return 17; } catch (e) { }
    return lv;
  }
  function jugando() { try { return typeof playing === 'undefined' || !!playing; } catch (e) { return true; } }
  function tick() {
    const A0 = ctx(); if (!A0) return;
    if (!precargado) { precargado = true; precarga.forEach(cargar); }
    const lv = nivelActual(), A = AMB[lv] || null, on = jugando() && F.on;
    if (lv !== lvPrev) { lvPrev = lv; nextT = now() + 4 + R() * 6; }
    const L = (on && A && A.lazo) || {};
    loop(LOOPS.trinchera, L.trinchera || 0); loop(LOOPS.grillos, L.grillos || 0);
    let llueve = false; try { llueve = typeof RAIN11 !== 'undefined' && RAIN11 && RAIN11.visible; } catch (e) { }
    loop(LOOPS.lluvia, on && llueve ? .45 : 0);
    if (on && A && A.lejos && now() > nextT) { nextT = now() + (60 / A.lejos) * (.5 + R()); lejano(A); }
    /* galope en Sarmiento */
    try { const C = window.SM && SM.CAB; if (on && C && C.riding) { const t = now(); if (t > galT) { galT = t + 1.55; play('hooves_gallop_01', .45); } } } catch (e) { }
  }
  setInterval(() => { try { tick(); } catch (e) { } }, 500);

  /* ---------------------------------------------------------------- capas sobre eventos */
  function envolver(nombre, capa) {
    const f = window[nombre]; if (typeof f !== 'function') return false;
    window[nombre] = function () { const r = f.apply(this, arguments); try { capa.apply(this, arguments); } catch (e) { } return r; };
    return true;
  }
  let boomT = 0;
  function capaBoom(x, z, k) {
    if (typeof cam === 'undefined') return; const t = now(); if (t - boomT < .08) return; boomT = t;
    const d = Math.hypot(x - cam.position.x, z - cam.position.z); if (d > 500) return;
    const big = (k || 1) >= 1, dl = Math.min(1.5, d / 340);
    play(big ? 'shell_heavy_near_01' : 'shell_small_near_01', big ? .9 : .7, x, z, { delay: dl, reach: 40, max: 500 });
    if (d < 70 && R() < .6) play(R() < .5 ? 'debris_falling_01' : 'shrapnel_rain_01', .5, x, z, { delay: dl + .5 + R() * .3, reach: 25 });
  }
  let crackT = 0;
  function capaTiro(e) {
    if (typeof P === 'undefined' || !e || !e.g) return; const t = now(); if (t - crackT < .22) return;
    const pp = P.g.position, d = Math.hypot(e.g.position.x - pp.x, e.g.position.z - pp.z); if (d < 12 || d > 260) return;
    const k = R(); crackT = t;
    if (k < .35) play('cracks_overhead_01', .32 + R() * .15, null, null, { delay: d / 900 });
    else if (k < .47) play(R() < .5 ? 'ricochet_01' : 'impact_sandbag_01', .4, pp.x + (R() - .5) * 6, pp.z + (R() - .5) * 6, { delay: d / 900, reach: 8 });
  }
  /* los niveles se cargan antes que este archivo: se envuelve al arrancar (y otra vez por si un módulo reemplazó la función) */
  function enganchar() {
    if (!F.e1 && envolver('snd12boom', capaBoom)) F.e1 = 1;
    if (!F.e2 && envolver('shootSol', capaTiro)) F.e2 = 1;
    if (!F.e3 && envolver('flare16', () => play('flare_launch_01', .7))) F.e3 = 1;
  }
  enganchar(); setTimeout(enganchar, 2000);
})();
