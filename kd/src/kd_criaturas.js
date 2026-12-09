/* ============================================================================
   Aethrion · Operación Koruna IV «El Reino bajo la Corona»
   kd_criaturas.js · CRIATURAS (Vigía, Durmiente, Desollado, Drakhar, Mariscal) + CUERPO A CUERPO del jugador (KD.MEL)
   - Todas perciben VIBRACIONES: el ruido (KD.hear / KD.M.noise) despierta y atrae más que la vista.
   - Daño por zona: placas que rebotan, juntas y núcleo vulnerables. Un único autómata de estados por criatura (f.st).
   - Rendimiento: mallas fusionadas (colores de vértice), materiales compartidos, IA completa cerca / simple lejos,
     tope de criaturas activas (KD.FOE.cap) y reparto de pensamiento por fotograma.
   Requiere kd_escuadra.js (KD.U) cargado antes del primer spawn.
   ========================================================================== */
(function () {
  'use strict';
  window.KD = window.KD || {};
  var KD = window.KD, T3 = window.THREE, R = Math.random, FOE = KD.FOE = KD.FOE || {}, MEL = KD.MEL = KD.MEL || {};
  function U() { return KD.U; }
  var Q = [];
  FOE.later = function (s, fn) { Q.push({ t: s, fn: fn }); };
  var uid = 1, now = 0, lastDt = .016, inited = false, pv = 0, lastP = null, stepT = 0;
  FOE.list = []; FOE.cap = 8; FOE.perf = { ms: 0, max: 0, think: 0, n: 0 }; FOE.thinkScale = 1;
  function emit(n, d) { try { KD.emit && KD.emit(n, d); } catch (e) { } }
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }

  /* ------------------------------------------------------------------ colores y configuración */
  var K = { st0: 0x26272b, st1: 0x383a3f, st2: 0x4a4c52, st3: 0x5c5e62, black: 0x17181b, bronze: 0x3a6250, bronzeD: 0x28443a, gold: 0x8a7a40, core: 0x58b0ff, pale: 0x948f82, pale2: 0x7a766a, bone: 0xaaa58e, hide: 0x2b342f, hide2: 0x3a463e, belly: 0x6a6e5a };
  var CFG = {
    vigia: { hp: 300, r: .95, sc: 1.0, spd: 1.55, vis: 7, hear: 26, thr: .45, plate: .08, lbl: 'Vigía de Orun' },
    durmiente: { hp: 130, r: .5, sc: 1.18, spd: 2.5, vis: 11, hear: 22, thr: .35, plate: .3, lbl: 'Durmiente de la Guardia' },
    desollado: { hp: 36, r: .4, sc: 1.0, spd: 5.4, vis: 5.5, hear: 34, thr: .15, plate: 1, lbl: 'Desollado' },
    drakhar: { hp: 3000, r: 2.2, sc: 1, spd: 5, vis: 12, hear: 32, thr: .3, plate: .01, lbl: 'Drakhar de las Profundidades' },
    mariscal: { hp: 1400, r: 1.35, sc: 1.78, spd: 1.35, vis: 11, hear: 28, thr: .5, plate: .03, lbl: 'Mariscal sin Rostro' }
  };
  var ATK = {
    vigia: { golpe: { w: .9, h: 1.1, t: 1.9, reach: 3.6, dmg: 22, knock: 7, fall: true, cone: .2 }, empuje: { w: .6, h: .75, t: 1.5, reach: 2.8, dmg: 10, knock: 9, fall: true, cone: .3 } },
    durmiente: { lanza: { w: .5, h: .65, t: 1.3, reach: 3.0, dmg: 14, knock: 2, cone: .5 }, escudazo: { w: .45, h: .6, t: 1.1, reach: 2.0, dmg: 8, knock: 5, fall: false, cone: .3 }, espada: { w: .4, h: .55, t: 1.1, reach: 2.2, dmg: 16, knock: 2, cone: .3 } },
    desollado: { garra: { w: .25, h: .35, t: .85, reach: 1.7, dmg: 8, knock: .5, cone: .1 } },
    drakhar: { mordisco: { w: .7, h: .9, t: 1.8, reach: 6.2, dmg: 38, knock: 6, fall: true, cone: .2 } },
    mariscal: { tajo: { w: 1.3, h: 1.5, t: 2.6, reach: 4.6, dmg: 40, knock: 8, fall: true, cone: .2 }, escudazo: { w: 1.0, h: 1.2, t: 2.2, reach: 3.7, dmg: 22, knock: 10, fall: true, cone: .3 }, pisoton: { w: 1.2, h: 1.4, t: 2.4, reach: 4.2, dmg: 18, knock: 5, fall: true, cone: -1 } }
  };

  /* ------------------------------------------------------------------ utilidades de modelado */
  function part(g, fn) { var q = U().PB(); fn(q); return U().mesh(q, g); }
  function varc(c, k) { return U().shade(c, k); }

  /* Zonas: esfera en coordenadas locales del cuerpo (sin escalar). k: placa | junta | nucleo | cuerpo | cabeza | escudo | ojo */
  function Z(n, k, x, y, z, r, mul) { return { n: n, k: k, x: x, y: y, z: z, r: r, mul: mul === undefined ? 1 : mul }; }

  /* ================================================================== VIGÍA DE ORUN */
  function buildVigia(f) {
    var u0 = U(), r = u0.rig(), g = (f._r = r).g, u = r.u, sc = CFG.vigia.sc;
    u.mR.position.y = -.7; u.mL.position.y = -.7; f.byo = .55; u.l1.position.y = u.l2.position.y = 1.35; u.k1.position.y = u.k2.position.y = -.62;
    [[u.l1, u.k1, -1], [u.l2, u.k2, 1]].forEach(function (a, i) {
      part(a[0], function (q) { u0.box(q, .36, .66, .38, K.st2, 0, -.32, 0); u0.box(q, .4, .14, .42, K.st3, 0, -.02, 0, .1); u0.box(q, .1, .4, .1, K.st1, a[2] * .12, -.36, .2, 0, 0, a[2] * .1); });
      part(a[1], function (q) { u0.box(q, .32, .7, .34, K.st1, 0, -.34, 0); u0.box(q, .36, .16, .4, K.st3, 0, -.08, .02); u0.box(q, .4, .14, .6, K.st0, 0, -.72, .1); u0.cyl(q, .06, .06, .3, K.st0, 0, 0, .02, 0, 0, 1.57, 5); });   /* junta irregular + pie */
    });
    part(u.b, function (q) { u0.box(q, .62, .22, .44, K.st1, 0, .06, 0); u0.box(q, .7, .1, .5, K.st3, 0, .18, 0, .05); u0.box(q, .5, .5, .1, K.st1, 0, -.18, .22, 0, 0, 0); u0.box(q, .5, .66, .06, K.st2, 0, -.28, -.22); });   /* faldón de piedra (túnica pesada) */
    part(u.ch, function (q) {
      u0.box(q, .92, .7, .56, K.st2, 0, .36, 0); u0.box(q, .46, .56, .12, K.st3, -.25, .4, .3, 0, .1, 0); u0.box(q, .46, .56, .12, K.st3, .25, .4, .3, 0, -.1, 0);   /* placas pectorales con la grieta en medio */
      u0.box(q, 1.5, .22, .7, K.st1, 0, .78, 0); u0.box(q, .5, .3, .4, K.st3, -.78, .78, 0, 0, 0, .12); u0.box(q, .5, .3, .4, K.st3, .78, .78, 0, 0, 0, -.12);   /* mantón y hombreras */
      u0.box(q, 1.0, .5, .1, K.st0, 0, .3, -.32); u0.box(q, .2, .3, .1, K.st3, 0, .55, -.38);
      u0.box(q, .1, .04, .02, K.bronze, 0, .62, .34); u0.box(q, .02, .5, .02, K.st0, 0, .36, .33, 0, 0, .15);   /* grietas */
    });
    part(u.hd, function (q) {   /* capucha de piedra */
      u0.box(q, .46, .42, .46, K.st1, 0, .18, 0); u0.cyl(q, .02, .36, .5, K.st2, 0, .42, -.02, 0, .78, 0, 4); u0.box(q, .4, .3, .1, K.black, 0, .16, .22); u0.box(q, .54, .1, .54, K.st3, 0, .02, 0);
      u0.box(q, .06, .03, .02, K.core, -.08, .2, .23); u0.box(q, .06, .03, .02, K.core, .08, .2, .23);
    });
    [[u.aR, u.eR, u.mR, -1], [u.aL, u.eL, u.mL, 1]].forEach(function (a) {
      part(a[0], function (q) { u0.box(q, .3, .6, .3, K.st1, 0, -.28, 0); u0.box(q, .34, .18, .34, K.st3, 0, .02, 0); });
      part(a[1], function (q) { u0.box(q, .28, .72, .3, K.st2, 0, -.34, 0); u0.box(q, .34, .16, .34, K.st0, 0, .0, 0); u0.box(q, .38, .34, .34, K.st3, 0, -.74, 0); for (var i = -1; i <= 1; i++) u0.box(q, .06, .3, .08, K.st0, i * .1, -.96, .04); });   /* manos largas de tres dedos */
    });
    /* núcleo de resonancia: material propio para pulsar */
    var cm = new T3.MeshBasicMaterial({ color: K.core, fog: false }), core = new T3.Mesh(new T3.SphereGeometry(.11, 6, 4), cm); core.position.set(0, .42, .3); u.ch.add(core);
    var cg = u0.glow(u.ch, K.core, .7, 0, .42, .4); f.core = { m: cm, g: cg, mesh: core };
    g.scale.setScalar(sc); f.zones = [
      Z('placa_torso', 'placa', 0, 1.84, 0, .7, CFG.vigia.plate), Z('nucleo', 'nucleo', 0, 1.92, .4, .2, 1.8),
      Z('placa_cabeza', 'placa', 0, 2.5, 0, .36, CFG.vigia.plate), Z('junta_cuello', 'junta', 0, 2.26, .06, .19, 1),
      Z('junta_hombro_d', 'junta', -.7, 2.1, 0, .22, 1), Z('junta_hombro_i', 'junta', .7, 2.1, 0, .22, 1), Z('junta_codo_d', 'junta', -.8, 1.5, .08, .22, 1), Z('junta_codo_i', 'junta', .8, 1.5, .08, .22, 1),
      Z('junta_rodilla_d', 'junta', -.17, .73, .1, .24, 1), Z('junta_rodilla_i', 'junta', .17, .73, .1, .24, 1),
      Z('placa_pierna_d', 'placa', -.17, .35, 0, .42, CFG.vigia.plate), Z('placa_pierna_i', 'placa', .17, .35, 0, .42, CFG.vigia.plate), Z('placa_muslo_d', 'placa', -.17, 1.05, 0, .38, CFG.vigia.plate), Z('placa_muslo_i', 'placa', .17, 1.05, 0, .38, CFG.vigia.plate), Z('placa_brazo_d', 'placa', -.85, 1.05, .1, .38, CFG.vigia.plate), Z('placa_brazo_i', 'placa', .85, 1.05, .1, .38, CFG.vigia.plate), Z('placa_cadera', 'placa', 0, 1.4, 0, .45, CFG.vigia.plate)];
    f.heightAim = 1.9;
  }

  /* ================================================================== DURMIENTE DE LA GUARDIA */
  function buildDurmiente(f, o) {
    var u0 = U(), r = u0.rig(), g = (f._r = r).g, u = r.u, sc = CFG.durmiente.sc, hood = o.hood !== false;
    [[u.l1, u.k1], [u.l2, u.k2]].forEach(function (a) {
      part(a[0], function (q) { u0.box(q, .3, .42, .32, K.st0, 0, -.2, 0); u0.box(q, .32, .1, .34, K.bronzeD, 0, -.04, 0); });
      part(a[1], function (q) { u0.box(q, .26, .4, .28, K.st1, 0, -.2, 0); u0.box(q, .3, .2, .32, K.bronze, 0, -.2, .02); u0.box(q, .3, .13, .42, K.black, 0, -.34, .06); u0.box(q, .26, .08, .1, K.bronze, 0, -.02, .15); });
    });
    part(u.b, function (q) { u0.box(q, .54, .2, .38, K.st0, 0, .05, 0); u0.box(q, .58, .08, .42, K.bronze, 0, .16, 0); u0.cyl(q, .3, .46, .62, K.st1, 0, -.34, 0, 0, 0, 0, 7); u0.box(q, .3, .5, .02, K.bronzeD, 0, -.3, .31); });   /* faldón ceremonial hasta la rodilla */
    part(u.ch, function (q) {
      u0.box(q, .72, .68, .42, K.st0, 0, .34, 0); u0.box(q, .6, .5, .06, K.bronze, 0, .36, .22); u0.box(q, .1, .46, .04, K.bronzeD, 0, .36, .26); u0.box(q, .46, .1, .06, K.gold, 0, .62, .25);
      u0.box(q, .36, .24, .44, K.st1, -.46, .72, 0, 0, 0, .3); u0.box(q, .36, .24, .44, K.st1, .46, .72, 0, 0, 0, -.3);   /* hombreras negras */
      u0.box(q, .8, .46, .1, K.st0, 0, .36, -.26); u0.cyl(q, .12, .46, .5, K.st1, 0, .72, -.05, 0, .78, 0, 4);   /* capa de piedra */
    });
    part(u.hd, function (q) {
      if (hood) { u0.box(q, .42, .42, .42, K.st1, 0, .18, 0); u0.cyl(q, .02, .34, .46, K.st0, 0, .4, -.02, 0, .78, 0, 4); u0.box(q, .34, .26, .08, K.black, 0, .16, .21); u0.box(q, .2, .03, .02, K.bronze, 0, .2, .26); }
      else { u0.cyl(q, .21, .24, .42, K.st0, 0, .2, 0, 0, 0, 0, 8); u0.box(q, .3, .04, .08, K.bronze, 0, .22, .22); u0.box(q, .04, .3, .04, K.bronze, 0, .22, .22); u0.box(q, .04, .2, .3, K.bronzeD, 0, .48, -.04); }
    });
    [[u.aR, u.eR, -1], [u.aL, u.eL, 1]].forEach(function (a) {
      part(a[0], function (q) { u0.box(q, .22, .36, .24, K.st0, 0, -.18, 0); u0.box(q, .28, .12, .28, K.bronzeD, 0, .0, 0); });
      part(a[1], function (q) { u0.box(q, .2, .34, .22, K.st1, 0, -.17, 0); u0.box(q, .22, .2, .24, K.bronze, 0, -.2, 0); u0.box(q, .18, .17, .18, K.st0, 0, -.42, 0); });
    });
    /* escudo (pegado al torso, lado izquierdo) */
    part(u.ch, function (q) { u0.box(q, .1, .78, .6, K.st1, .66, .3, .32, 0, -.3, 0); u0.box(q, .06, .68, .5, K.bronze, .68, .3, .32, 0, -.3, 0); u0.box(q, .04, .16, .16, K.gold, .72, .34, .34, 0, -.3, 0); });
    /* lanza larga (o espada corta) */
    var sp = new T3.Group(); u.mR.add(sp);
    if (o.sword) { part(sp, function (q) { u0.box(q, .06, .72, .02, 0x7a8a84, 0, -.4, 0); u0.box(q, .22, .05, .06, K.bronze, 0, -.02, 0); u0.box(q, .05, .16, .05, K.black, 0, .08, 0); }); }
    else part(sp, function (q) { u0.cyl(q, .025, .025, 2.9, K.st1, 0, .55, 0, 0, 0, 0, 5); u0.cyl(q, .0, .06, .38, 0x8aa09a, 0, 2.17, 0, 0, 0, 0, 5); u0.box(q, .14, .04, .14, K.bronze, 0, 1.97, 0); u0.cyl(q, .04, .04, .2, K.bronzeD, 0, -.9, 0, 0, 0, 0, 5); });
    f.spear = sp; f.sword = !!o.sword;
    g.scale.setScalar(sc);
    var pl = CFG.durmiente.plate;
    f.zones = [Z('escudo', 'escudo', .6, 1.45, .55, .55, .04), Z('visera', 'cabeza', 0, 1.98, .2, .11, 1.7), Z('yelmo', 'placa', 0, 2.0, 0, .27, pl), Z('junta_cuello', 'junta', 0, 1.72, .03, .15, 1),
      Z('placa_torso', 'placa', 0, 1.35, 0, .42, pl), Z('junta_axila_d', 'junta', -.4, 1.58, 0, .15, 1), Z('junta_axila_i', 'junta', .4, 1.58, 0, .15, 1), Z('junta_rodilla_d', 'junta', -.17, .46, .1, .17, 1), Z('junta_rodilla_i', 'junta', .17, .46, .1, .17, 1),
      Z('placa_cadera', 'placa', 0, .95, 0, .34, pl), Z('placa_pierna_d', 'placa', -.17, .6, 0, .24, pl), Z('placa_pierna_i', 'placa', .17, .6, 0, .24, pl)];
    f.heightAim = 1.4;
  }

  /* ================================================================== DESOLLADO (REMANENTE) */
  function buildDesollado(f) {
    var u0 = U(), r = u0.rig(), g = (f._r = r).g, u = r.u, skin = K.pale, sk2 = K.pale2;
    [[u.l1, u.k1], [u.l2, u.k2]].forEach(function (a, i) {
      part(a[0], function (q) { u0.box(q, .15, .42, .16, skin, 0, -.2, 0); });
      part(a[1], function (q) { u0.box(q, .12, .4, .13, sk2, 0, -.2, 0); u0.box(q, .1, .1, .26, skin, 0, -.4, .08); for (var k = -1; k <= 1; k++) u0.box(q, .02, .02, .1, 0xcfcab8, k * .035, -.42, .24); });
    });
    part(u.b, function (q) { u0.box(q, .3, .2, .2, sk2, 0, .05, 0); u0.box(q, .34, .34, .22, 0x3a3a30, 0, -.14, .01); u0.box(q, .1, .26, .02, 0x2a2a22, .08, -.4, .13); });
    part(u.ch, function (q) {
      u0.box(q, .38, .58, .24, skin, 0, .3, 0); for (var i = 0; i < 4; i++) u0.box(q, .36, .025, .245, 0x7e7a6c, 0, .14 + i * .1, 0);   /* costillas */
      u0.box(q, .1, .16, .1, sk2, 0, .66, 0); u0.box(q, .46, .08, .2, sk2, 0, .6, 0); u0.box(q, .12, .5, .02, 0x8a5a54, .05, .32, .13);   /* piel desollada */
    });
    part(u.hd, function (q) {
      u0.box(q, .22, .3, .26, skin, 0, .15, .02); u0.box(q, .16, .1, .1, sk2, 0, .02, .1); u0.box(q, .2, .06, .1, 0x5a2a28, 0, .0, .1);
      u0.box(q, .06, .04, .02, 0xe8e8e0, -.06, .2, .15); u0.box(q, .06, .04, .02, 0xe8e8e0, .06, .2, .15);   /* ojos lechosos */
      u0.box(q, .26, .08, .04, 0x2a2a28, 0, .3, -.1);
    });
    [[u.aR, u.eR, -1], [u.aL, u.eL, 1]].forEach(function (a) {
      part(a[0], function (q) { u0.box(q, .1, .4, .11, skin, 0, -.2, 0); });
      part(a[1], function (q) { u0.box(q, .09, .46, .1, sk2, 0, -.23, 0); u0.box(q, .1, .14, .08, skin, 0, -.5, 0); for (var k = -1; k <= 1; k++) u0.box(q, .02, .2, .02, 0xcfcab8, k * .035, -.62, .02); });   /* garras largas */
    });
    u.mR.position.y = -.55; u.mL.position.y = -.55; u.aR.position.x = -.3; u.aL.position.x = .3;
    g.scale.setScalar(CFG.desollado.sc * (.92 + R() * .16));
    f.zones = [Z('cabeza', 'cabeza', 0, 1.45, .2, .2, 2), Z('torso', 'cuerpo', 0, 1.05, .05, .36, 1), Z('piernas', 'cuerpo', 0, .45, 0, .36, .8), Z('brazos', 'cuerpo', 0, 1.0, .25, .3, .8)];
    f.heightAim = 1.2; f.bx = .7;
  }

  /* ================================================================== DRAKHAR DE LAS PROFUNDIDADES */
  var DR_N = 14;
  function buildDrakhar(f) {
    var u0 = U(), g = new T3.Group(), segs = [], i;
    /* cadena: 0 cabeza, 1-3 cuello, 4-8 cuerpo, 9-13 cola */
    for (i = 0; i < DR_N; i++) {
      var sg = new T3.Group(), w = i === 0 ? .9 : i < 4 ? .55 + i * .08 : i < 9 ? 1.3 - Math.abs(i - 6) * .08 : Math.max(.2, .8 - (i - 8) * .13), hh = w * .75, len = i === 0 ? 1.7 : i < 4 ? .9 : i < 9 ? 1.25 : .9;
      (function (sg, i, w, hh, len) {
        part(sg, function (q) {
          if (i === 0) {   /* cabeza blindada */
            u0.box(q, w, hh * .8, len, K.hide2, 0, 0, .1); u0.box(q, w * .9, .16, len * .8, K.bone, 0, hh * .5, .0); u0.box(q, w * .7, .1, .5, K.bone, 0, hh * .55, .5, .1); u0.box(q, w * .8, .24, 1.0, K.hide, 0, -.3, .65);
            for (var k = -1; k <= 1; k += 2) { u0.box(q, .1, .1, .5, 0xdad8c8, k * .26, -.18, 1.1); u0.box(q, .26, .22, .3, K.bone, k * .36, .2, -.1, 0, k * .3, 0); u0.box(q, .1, .5, .12, K.bone, k * .48, .5, -.3, -.3, 0, k * .4); }
          } else {
            u0.box(q, w, hh, len, K.hide, 0, 0, 0); u0.box(q, w * .8, hh * .45, len * .9, K.belly, 0, -hh * .35, 0);
            u0.box(q, w * .7, .1, len * .8, K.bone, 0, hh * .5 + .04, 0); if (i > 3 && i < 11) { u0.box(q, .1, .28, .22, K.bone, 0, hh * .5 + .2, 0); u0.box(q, .2, .1, .2, K.bone, w * .3, hh * .5 + .06, 0); u0.box(q, .2, .1, .2, K.bone, -w * .3, hh * .5 + .06, 0); }
            if (i === 5 || i === 8) for (var s2 = -1; s2 <= 1; s2 += 2) { u0.box(q, .28, .75, .3, K.hide2, s2 * (w * .5 + .1), -hh * .45, 0, 0, 0, s2 * .5); u0.box(q, .4, .1, .45, K.bone, s2 * (w * .5 + .35), -hh * .85, .1); }   /* patas cortas */
          }
        });
      })(sg, i, w, hh, len);
      g.add(sg); segs.push({ g: sg, len: len, w: w, x: 0, z: 0, y: 0, yaw: 0 });
    }
    /* ojos adaptados a la oscuridad (material propio) */
    var em = new T3.MeshBasicMaterial({ color: 0xcfe8a8, fog: false }), eg = new T3.SphereGeometry(.13, 6, 4);
    [-1, 1].forEach(function (s) { var m = new T3.Mesh(eg, em); m.position.set(s * .36, .18, .5); segs[0].g.add(m); });
    f.eyeM = em; u0.glow(segs[0].g, 0xb8e098, 1.1, 0, .2, .55);
    f.segs = segs; f.root = g;
    f.zones = [Z('cabeza', 'placa', 0, 0, 0, 1.0, CFG.drakhar.plate, 0), Z('ojo', 'ojo', 0, .18, .55, .32, .12, 0), Z('garganta', 'junta', 0, -.3, .7, .3, .05, 0)];
    for (i = 1; i < DR_N; i++) f.zones.push(Z('placa_' + i, 'placa', 0, 0, 0, segs[i].w * .8 + .2, CFG.drakhar.plate, i));
    g.scale.setScalar(1); f.heightAim = 1.0;
  }

  /* ================================================================== MARISCAL SIN ROSTRO */
  function buildMariscal(f) {
    var u0 = U(), r = u0.rig(), g = (f._r = r).g, u = r.u, sc = CFG.mariscal.sc, B = K.black, G1 = K.bronze;
    u.mR.position.y = -.5;
    [[u.l1, u.k1], [u.l2, u.k2]].forEach(function (a) {
      part(a[0], function (q) { u0.box(q, .38, .44, .4, B, 0, -.21, 0); u0.box(q, .4, .1, .42, G1, 0, -.02, 0); });
      part(a[1], function (q) { u0.box(q, .32, .42, .34, K.st0, 0, -.2, 0); u0.box(q, .36, .22, .38, B, 0, -.2, .03); u0.box(q, .36, .06, .4, G1, 0, -.1, .02); u0.box(q, .36, .15, .5, B, 0, -.34, .08); });
    });
    part(u.b, function (q) { u0.box(q, .66, .22, .44, B, 0, .06, 0); u0.box(q, .72, .1, .48, G1, 0, .18, 0); u0.cyl(q, .34, .6, .9, B, 0, -.42, 0, 0, 0, 0, 8); u0.box(q, .34, .8, .02, G1, 0, -.4, .42); u0.cyl(q, .3, .56, .8, K.st0, 0, -.4, -.06, 0, 0, 0, 6); });   /* faldón monumental */
    part(u.ch, function (q) {
      u0.box(q, .92, .72, .52, B, 0, .35, 0); u0.box(q, .8, .5, .06, G1, 0, .4, .28); u0.box(q, .12, .56, .05, K.bronzeD, 0, .4, .32); u0.box(q, .5, .1, .06, K.gold, 0, .66, .3);
      u0.box(q, .56, .3, .56, B, -.7, .78, 0, 0, 0, .35); u0.box(q, .56, .3, .56, B, .7, .78, 0, 0, 0, -.35); u0.box(q, .6, .06, .6, G1, -.7, .94, 0, 0, 0, .35); u0.box(q, .6, .06, .6, G1, .7, .94, 0, 0, 0, -.35);
      u0.box(q, 1.5, .1, .1, G1, 0, .24, .26); u0.cyl(q, .22, .8, 1.0, K.st0, 0, .5, -.12, 0, .78, 0, 4);   /* capa-capucha de piedra */
      u0.box(q, 1.0, 1.3, .12, K.st0, 0, .0, -.34);
    });
    part(u.hd, function (q) {   /* máscara sin ojos y corona rota */
      u0.box(q, .46, .5, .44, B, 0, .22, 0); u0.box(q, .38, .44, .06, K.st3, 0, .2, .24); u0.box(q, .1, .26, .02, B, 0, .12, .28); u0.cyl(q, .02, .46, .56, K.st0, 0, .5, -.04, 0, .78, 0, 4);
      u0.cyl(q, .28, .28, .1, K.gold, 0, .56, 0, 0, 0, 0, 8); u0.box(q, .07, .22, .07, K.gold, .22, .7, .05); u0.box(q, .07, .3, .07, K.gold, -.04, .74, .24); u0.box(q, .07, .12, .07, K.gold, -.24, .64, -.08, 0, 0, .3);   /* tres puntas de cinco */
    });
    [[u.aR, u.eR], [u.aL, u.eL]].forEach(function (a) {
      part(a[0], function (q) { u0.box(q, .3, .4, .32, B, 0, -.19, 0); u0.box(q, .34, .1, .36, G1, 0, .0, 0); });
      part(a[1], function (q) { u0.box(q, .26, .38, .28, K.st0, 0, -.18, 0); u0.box(q, .32, .24, .34, B, 0, -.2, 0); u0.box(q, .26, .22, .26, K.st1, 0, -.45, 0); });
    });
    /* escudo monumental (en el torso, flanco izquierdo) */
    part(u.ch, function (q) { u0.box(q, .16, 1.9, .95, B, .8, .1, .5, 0, -.35, 0); u0.box(q, .1, 1.7, .78, G1, .83, .1, .52, 0, -.35, 0); u0.box(q, .06, .34, .34, K.gold, .9, .42, .56, 0, -.35, 0); u0.box(q, .06, .5, .1, K.gold, .9, -.1, .56, 0, -.35, 0); });
    /* espada de piedra y metal (a lo largo de -y local de la mano) */
    var sw = new T3.Group(); u.mR.add(sw);
    part(sw, function (q) { u0.box(q, .1, 2.0, .04, 0x6a7a74, 0, -1.1, 0); u0.box(q, .16, .5, .06, K.st2, 0, -.5, 0); u0.box(q, .6, .1, .12, K.st1, 0, -.06, 0); u0.box(q, .1, .26, .1, B, 0, .12, 0); });
    f.sword3 = sw; g.scale.setScalar(sc);
    /* destellos de las juntas (se revelan en la fase 2) */
    var jm = new T3.MeshBasicMaterial({ color: 0x66ffaa, fog: false, transparent: true, opacity: .8 }), jg = new T3.Group(); jg.visible = false; g.add(jg);
    var jp = [[0, 2.7, .1], [-.7, 2.2, .1], [.7, 2.2, .1], [-.95, 1.5, .2], [.95, 1.5, .2], [-.3, .9, .15], [.3, .9, .15]];
    jp.forEach(function (p) { var m = new T3.Mesh(new T3.BoxGeometry(.22, .1, .1), jm); m.position.set(p[0] / sc * 1.0 * 1, p[1] / sc, p[2] / sc); jg.add(m); });
    f.jointFx = { g: jg, m: jm };
    var pl = CFG.mariscal.plate;
    f.zones = [Z('escudo', 'escudo', .75, 1.6, .85, .95, .02), Z('mascara', 'placa', 0, 3.0, .15, .34, pl), Z('junta_cuello', 'junta', 0, 2.7, .1, .22, 1), Z('placa_torso', 'placa', 0, 2.1, 0, .8, pl), Z('junta_axila_d', 'junta', -.7, 2.35, 0, .22, 1), Z('junta_axila_i', 'junta', .7, 2.35, 0, .22, 1),
      Z('junta_codo_d', 'junta', -.95, 1.55, .2, .24, 1), Z('junta_codo_i', 'junta', .95, 1.55, .2, .24, 1), Z('junta_rodilla_d', 'junta', -.35, .95, .2, .26, 1), Z('junta_rodilla_i', 'junta', .35, .95, .2, .26, 1),
      Z('placa_cadera', 'placa', 0, 1.4, 0, .7, pl), Z('placa_pierna_d', 'placa', -.35, .55, 0, .42, pl), Z('placa_pierna_i', 'placa', .35, .55, 0, .42, pl)];
    f.heightAim = 2.1;
  }

  /* ================================================================== POSES DE CRIATURAS */
  var FP = {
    statue: function (f, t) { if (f.opts && f.opts.statue) return { AR: -.62, AL: -.62, ARY: .38, ALY: -.38, ER: -.78, EL: -.78, HX: .34, HY: 0, BX: .06, BY: .8 };   /* guardián de piedra: manos sobre el pomo de la espada y cabeza gacha */
      return { AR: -.12, AL: -.12, ER: -.35, EL: -.2, BY: .8, HY: 0 }; },
    stand: function (f, t) { return { AR: .05 + Math.sin(t * .9) * .02, AL: .05, ER: -.15, EL: -.15, BY: .8 + Math.sin(t * 1.1) * .008, HY: Math.sin(t * .35) * .3 }; },
    walkH: function (f, t, a, sp, br) {
      var ph = t * sp, s = Math.sin(ph); return { L1: s * a, L2: -s * a, K1: Math.max(0, Math.sin(ph + 1.4)) * a * 1.3, K2: Math.max(0, Math.sin(ph + 4.54)) * a * 1.3, AR: -s * br, AL: s * br, ER: -.25, EL: -.25, BY: .8 + Math.abs(Math.cos(ph)) * .03, BX: .08, HY: f.look || 0 };
    },
    guardD: function (f, t, a, sp) { var ph = t * sp, s = Math.sin(ph); return { L1: s * a, L2: -s * a, K1: Math.max(0, Math.sin(ph + 1.4)) * a * 1.2, K2: Math.max(0, Math.sin(ph + 4.54)) * a * 1.2, AR: -1.1, ER: -.7, AL: -.7, EL: -.8, BY: .8 + Math.abs(Math.cos(ph)) * .03, HY: f.look || 0 }; },
    kneelD: function (f, t) { return { Y: -.5, L1: -1.55, K1: 1.6, L2: .05, K2: 1.5, BX: .12, HX: .4, AR: -.6, AL: -.6, ER: -.9, EL: -.9, BY: .8 }; },
    kneelM: function (f, t) { return { Y: -.6, L1: -1.55, K1: 1.6, L2: .05, K2: 1.5, BX: .2, HX: .5, AR: -.4, AL: -.4, ER: -.2, EL: -.3, BY: .8 }; },
    hunch: function (f, t, sp) { var ph = t * sp, s = Math.sin(ph); return { L1: s * .9, L2: -s * .9, K1: Math.max(0, Math.sin(ph + 1.3)) * 1.4, K2: Math.max(0, Math.sin(ph + 4.4)) * 1.4, AR: -1.2 + s * .8, AL: -1.2 - s * .8, ER: -.6, EL: -.6, BX: .75, HX: -.55, BY: .66 + Math.abs(Math.cos(ph)) * .05, HY: f.look || 0 }; },
    crouchW: function (f, t) { return { L1: -1.0, L2: -1.0, K1: 1.7, K2: 1.7, AR: -.5, AL: -.5, ER: -.9, EL: -.9, BX: .65, HX: -.4, BY: .6, HY: Math.sin(t * .8) * .6, Y: -.3 }; },
    watchD: function (f, t) { return { L1: -1.0, L2: -1.0, K1: 1.7, K2: 1.7, AR: -.3, AL: -.3, ER: -.4, EL: -.4, BX: .5, HX: -.3, BY: .62, HY: Math.sin(t * .6) * .5, Y: -.3 }; },
    atk: function (f, t) { return FP['atk_' + f.type](f, t, f.atk ? f.atk.t / f.atk.d.t : 0, f.atk ? f.atk.n : ''); },
    wake: function (f, t) { var q = f.stT; return { HY: q < 1.2 ? Math.sin(q * 4) * .8 : 0, AR: -.12, AL: -.12, ER: -.35, BY: .8 }; },
    down: function (f, t) { return { RX: -1.45, Y: .1, AR: -.5, AL: .2, ER: -.4, EL: -.3, HY: .4, BY: .8 }; },
    incap: function (f, t) { return { Y: -.55, L1: -1.5, K1: 1.7, L2: .2, K2: 1.4, BX: .9, HX: .5, AR: -.5 + Math.sin(t * 3) * .1, AL: -.8, ER: -.5, EL: -.5, BY: .8 }; },
    stagger: function (f, t) { return { BX: -.35, AR: -.5, AL: -.5, ER: -.4, EL: -.4, HX: -.3, L1: .2, L2: -.2 }; },
    atk_vigia: function (f, t, q, n) {
      if (n === 'columna') { var up = q < .55 ? q / .55 : 0, sl = q >= .65 ? Math.min(1, (q - .65) / .1) : 0; return { AR: -2.9 * (1 - sl) - .2 * sl, AL: -2.9 * (1 - sl) - .2 * sl, ER: -.3, EL: -.3, BX: -.3 * (1 - sl) + .55 * sl, HX: -.3, L1: -.2, L2: .2 }; }
      var w = f.atk.d.w / f.atk.d.t, hh = f.atk.d.h / f.atk.d.t; if (n === 'empuje') { var th = q > w ? 1 : q / w; return { AR: -1.5 * th, AL: -1.5 * th, ER: -.1, EL: -.1, BX: .15 + th * .3, L1: .4 * th, L2: -.3 * th }; }
      var wd = q < w ? q / w : 1, st = q >= w && q < hh ? 1 : 0, rc = q >= hh ? 1 - (q - hh) / (1 - hh) : 1; return { AR: (-2.5 * wd) * (st ? 0 : 1) - st * .3 + 0, AL: -.3, ER: -.3, BX: wd * -.25 + st * .75, HY: -st * .3, L1: st * .4, L2: -st * .2 };
    },
    atk_durmiente: function (f, t, q, n) {
      var w = f.atk.d.w / f.atk.d.t, hh = f.atk.d.h / f.atk.d.t, th = q >= w && q < hh + .15 ? 1 : 0, wd = q < w ? q / w : 1;
      if (n === 'escudazo') return { AL: -1.0, EL: -.5, AR: -1.1, ER: -.7, BX: -.1 + th * .3, L1: th * .4, L2: -th * .3 };
      if (n === 'espada') return { AR: -2.6 * (1 - th) - .4 * th, ER: -.4, AL: -.8, EL: -.8, BX: -.2 * wd + th * .5 };
      return { AR: -1.3 - th * .3, ER: -.3 + th * -.1, AL: -.7, EL: -.8, BX: -.12 * wd + th * .42, L1: th * .5, L2: -th * .3, HX: .05 };
    },
    atk_desollado: function (f, t, q) { var th = q > .3 && q < .6 ? 1 : 0; return { AR: -1.7 + th * .6, AL: -1.5 - th * .8, ER: -.3, EL: -.3, BX: .6 + th * .35, HX: -.5, L1: -.5, L2: .5, K1: 1.2, K2: .6, BY: .66 }; },
    atk_mariscal: function (f, t, q, n) {
      var w = f.atk.d.w / f.atk.d.t, hh = f.atk.d.h / f.atk.d.t, wd = q < w ? q / w : 1, st = q >= w && q < hh + .12 ? 1 : 0;
      if (n === 'columna') { var sl = q > .6 ? 1 : 0; return { AR: sl ? -.4 : -2.9, AL: -1.1, ER: -.2, BX: sl ? .55 : -.3, HX: -.1, L1: sl * .3, L2: -sl * .2 }; }
      if (n === 'escudazo') return { AL: -1.0, AR: -.9, ER: -.5, EL: -.5, BX: -.15 * wd + st * .4, L1: st * .5, L2: -st * .3 };
      if (n === 'pisoton') return { L1: q < w ? -1.0 * wd : 0, K1: q < w ? 1.2 * wd : 0, AR: -.4, AL: -.4, BX: q < w ? -.2 : .3, BY: .8 };
      return { AR: -3.0 * wd * (1 - st) - 1.3 * st, ER: -.3, AL: -1.0, EL: -.4, BX: -.3 * wd + st * .6, HX: -.2, L1: st * .4, L2: -st * .3 };
    }
  };

  /* ------------------------------------------------------------------ spawn */
  /* En los builders el grupo raíz vive en r.g: lo recupero aquí para mantener los builders cortos. */
  var _build = { vigia: buildVigia, durmiente: buildDurmiente, desollado: buildDesollado, mariscal: buildMariscal };
  FOE.spawn = function (type, x, z, o) {
    o = o || {}; init(); var C = CFG[type]; if (!C) return null;
    var f = { id: type[0] + (uid++), type: type, label: C.lbl, x: x, z: z, y: 0, yaw: o.yaw !== undefined ? o.yaw : R() * 6.28, hp: C.hp * U().dk([.8, 1, 1.25]), r: C.r, cfg: C, st: 'dormido', stT: 0, t: R() * 9, v: 0, opts: o, dormant: !!o.dormant, passive: !!o.passive, kneel: !!o.kneel, aggro: false, dead: false, incap: false,
      patrol: o.patrol || null, pi: 0, home: { x: x, z: z }, lk: null, aware: 0, nextThink: R() * .2, lod: 0, act: true, look: 0, lookT: 0, hitT: 0, ambushing: !!o.ambush, watch: !!o.watch, lake: o.lake || null, yo: 0, flinch: 0, atk: null, acd: 1 + R(), spearRot: .45, glow: 0 };
    f.max = f.hp;
    if (type === 'drakhar') buildDrakhar(f); else _build[type](f, o);
    if (type === 'drakhar') {
      f.g = f.root; f.st = 'sumergido'; f.dormant = false; f.wy = f.lake ? (f.lake.y || 0) : 0;
      for (var i = 0; i < DR_N; i++) { f.segs[i].x = x - Math.sin(f.yaw) * i * 1.1; f.segs[i].z = z - Math.cos(f.yaw) * i * 1.1; }
    } else { f.g = f._r.g; f.u = f._r.u; }
    f.y = U().gY(x, z) + (o.y || 0); f.dx = x; f.dz = z; f.dyaw = f.yaw; f.g.position.set(x, f.y, z); f.g.rotation.y = f.yaw; f.g.visible = true;
    if (type === 'mariscal') { f.phase = 0; f.invulBoss = !o.killable; }
    if (type === 'durmiente') { if (f.kneel || f.passive) { f.st = 'arrodillado'; f.dormant = false; } if (o.ambush) { f.st = 'emboscada'; f.dormant = false; } if (!f.dormant && !f.kneel && !f.ambushing) f.st = f.patrol ? 'patrulla' : 'guardia'; }
    else if (type === 'desollado') { if (!f.dormant) f.st = f.watch ? 'observa' : 'merodea'; if (f.watch) { f.y0 = o.y || 0; } }
    else if (type === 'vigia') { if (!f.dormant) f.st = 'guardia'; }
    else if (type === 'mariscal') { if (!f.dormant) f.st = 'arrodillado'; }
    if (f.dormant) f.st = 'dormido';
    f.aimPoint = function (joints) { return aimPt(f, joints); };
    scene.add(f.g); FOE.list.push(f); KD.active = true;
    if (type === 'mariscal') { f.st = 'dormido'; f.dormant = true; f.autoWake = o.dormant !== true; }
    if (type === 'drakhar' && f.passive) { f.st = 'emerge'; f.stT = 0; f.aggro = false; f.lk = { x: U().pl().x, z: U().pl().z, t: 0 }; }
    return f;
  };
  /* grupo de desollados (3 a 5) con ángulos de flanqueo */
  FOE.pack = function (x, z, n, o) {
    n = n || 3 + ((R() * 3) | 0); var id = 'p' + (uid++), L = [];
    for (var i = 0; i < n; i++) { var a = R() * 6.28, f = FOE.spawn('desollado', x + Math.sin(a) * 1.5, z + Math.cos(a) * 1.5, Object.assign({}, o || {}, { yaw: a })); if (f) { f.pack = id; f.flankA = (i / n - .5) * 2.4; L.push(f); } }
    return L;
  };
  FOE.remove = function (f) { var i = FOE.list.indexOf(f); if (i >= 0) FOE.list.splice(i, 1); try { if (f && f.g && f.g.parent) f.g.parent.remove(f.g); } catch (e) { } };
  FOE.clear = function () { FOE.list.forEach(function (f) { scene.remove(f.g); }); FOE.list.length = 0; };
  FOE.wake = function (fn) {
    var n = 0; FOE.list.forEach(function (f) { if (f.dead) return; if (typeof fn === 'function' && !fn(f)) return; if (f.st === 'dormido' || f.st === 'emboscada' || f.st === 'arrodillado' && !f.passive) { wakeUp(f, 0); n++; } }); return n;
  };

  /* ------------------------------------------------------------------ zonas, rayos y daño */
  function zonePos(f, z, out) {
    if (f.segs) { var s = f.segs[z.seg || 0]; out.x = s.x; out.y = s.y + (z.seg ? .3 : .2); out.z = s.z; if (z.seg === 0 || z.seg === undefined) { out.x += Math.sin(s.yaw) * z.z; out.z += Math.cos(s.yaw) * z.z; out.y += z.y; } return out; }
    var sc = f.g.scale.x, c = Math.cos(f.yaw), s2 = Math.sin(f.yaw), lx = z.x * sc, lz = z.z * sc;
    if (f.bx && z.n !== 'piernas') { lz += f.bx * .0; }
    out.x = f.x + lx * c + lz * s2; out.z = f.z - lx * s2 + lz * c; out.y = f.y + f.yo * 0 + z.y * sc + (f.zoff || 0); return out;
  }
  var _zp = { x: 0, y: 0, z: 0 };
  function rayFoe(f, ox, oy, oz, dx, dy, dz, maxd) {
    var best = null, bp = null, bj = null, bt = 1e9, sc = f.g.scale.x;
    for (var i = 0; i < f.zones.length; i++) {
      var z = f.zones[i]; zonePos(f, z, _zp); var r = z.r * (f.segs ? 1 : sc), t = U().raySph(ox, oy, oz, dx, dy, dz, _zp.x, _zp.y, _zp.z, r); if (t < 0 || t > maxd) continue;
      var pri = z.k === 'junta' || z.k === 'nucleo' || z.k === 'cabeza' || z.k === 'ojo';
      if (pri) { if (!bj || t < bj.t) bj = { z: z, t: t, x: ox + dx * t, y: oy + dy * t, zz: oz + dz * t }; } else if (t < bt) { bt = t; best = { z: z, t: t, x: ox + dx * t, y: oy + dy * t, zz: oz + dz * t }; }
    }
    if (bj && (!best || bj.t < best.t + .3)) return bj;   /* las juntas expuestas tienen preferencia si están a la vista */
    return best;
  }
  FOE.ray = function (ox, oy, oz, dx, dy, dz, maxd, filter) {
    var bf = null, bh = null, bt = 1e9;
    for (var i = 0; i < FOE.list.length; i++) {
      var f = FOE.list[i]; if (f.dead || f.hidden || (filter && !filter(f))) continue;
      var cx = f.x - ox, cz = f.z - oz, rr = f.segs ? 14 : 4.5 * f.g.scale.x; if (cx * cx + cz * cz > (maxd + rr) * (maxd + rr)) continue;
      var h = rayFoe(f, ox, oy, oz, dx, dy, dz, maxd); if (h && h.t < bt) { bt = h.t; bf = f; bh = h; }
    }
    if (!bf) return null; return { f: bf, zone: bh.z, t: bh.t, x: bh.x, y: bh.y, z: bh.zz };
  };
  FOE.aimed = function (maxd) {
    var dv = new T3.Vector3(); cam.getWorldDirection(dv); var h = FOE.ray(cam.position.x, cam.position.y, cam.position.z, dv.x, dv.y, dv.z, maxd || 70); if (h) return h.f;
    var best = null, bc = .975; FOE.list.forEach(function (f) { if (f.dead) return; var v = new T3.Vector3(f.x - cam.position.x, f.y + f.heightAim * .8 - cam.position.y, f.z - cam.position.z), l = v.length(); if (l > (maxd || 70)) return; var c = dv.dot(v) / l; if (c > bc) { bc = c; best = f; } }); return best;
  };
  FOE.hitscan = function (ox, oy, oz, dx, dy, dz, maxd, dmg, o) {
    o = o || {}; var h = FOE.ray(ox, oy, oz, dx, dy, dz, maxd); if (!h) return null;
    if (!U().los(ox, oy, oz, h.x, h.y, h.z)) return null;
    var res = FOE.damage(h.f, h.zone, dmg, o.kind || 'bala', o.by, { x: dx, y: dy, z: dz }, h); res.t = h.t; res.foe = h.f; res.zone = h.zone; res.x = h.x; res.y = h.y; res.z = h.z; return res;
  };
  function sparks(x, y, z, col, n) { U().burst(x, y, z, col, n, .25, 4); }
  FOE.damage = function (f, zone, dmg, kind, by, dir, hit) {
    if (f.dead) return { dmg: 0 }; var m = zone.mul, rebota = false, k = zone.k;
    if (k === 'placa' || k === 'escudo') {
      if (kind === 'bayoneta') { m = 0; rebota = true; } else if (kind === 'culata') m = m * .8; else if (kind === 'bala') rebota = true; else if (kind === 'granada') m = Math.max(m, .35);
      if (kind === 'remate') m = Math.max(m, .5);
      if (f.type === 'mariscal' && f.phase >= 2 && kind === 'bala') m *= 1;
    } else if (k === 'nucleo') { if (kind === 'granada') m = 1; }
    if (kind === 'granada' && (k === 'cuerpo' || k === 'cabeza')) m = 1;
    if (kind === 'remate') { m = 3; }
    var d = Math.max(0, dmg * m);
    if (f.type === 'mariscal') { if (f.phase === 4 && f.invulBoss) d *= .05; if (f.phase < 2) d *= .3; }
    if (hit) {
      if (rebota) { sparks(hit.x, hit.y, hit.z, 0xffd070, 6); sparks(hit.x, hit.y, hit.z, 0xffffff, 2); U().snd(1900 + R() * 600, .06, 'square', .05); f.hitT = .06; }
      else { sparks(hit.x, hit.y, hit.z, k === 'nucleo' ? K.core : f.type === 'desollado' ? 0xb04040 : 0xcfc8b0, k === 'nucleo' ? 8 : 4); U().snd(k === 'nucleo' ? 700 : 110, .1, 'square', .05); f.hitT = .15; }
    }
    if (by === undefined || by === 'player') f.lastBy = 'player'; else f.lastBy = by;
    f.hp -= d; f.flinch = Math.min(.5, f.flinch + (d > 0 ? Math.min(.35, d / f.max * 6) : 0));
    if (k === 'nucleo' && d > 0) { f.coreHit = .6; if (f.type === 'vigia' && d > 20) stagger(f, 1.3); }
    /* el daño despierta y orienta */
    var src = by && by !== 'player' && KD.SQ && KD.SQ.get(by); var sx = src ? src.x : U().pl().x, sz = src ? src.z : U().pl().z;
    if (d > 0 || kind !== 'bala') { if (f.st === 'dormido' || f.st === 'emboscada') wakeUp(f, 0); else if (!f.aggro && !f.passive && f.st !== 'sumergido') { f.lk = { x: sx, z: sz, t: now }; if (f.st !== 'ataque') setSt(f, 'caza'); f.aggro = true; } if (f.pack) packAlert(f, sx, sz); }
    if (f.type === 'drakhar' && f.st === 'sumergido') { f.lk = { x: sx, z: sz, t: now }; f.aggro = true; }
    if (f.hp <= 0) {
      if (f.type === 'mariscal' && f.invulBoss) { f.hp = 1; if (f.phase < 3) bossPhase(f, f.phase + 1); }
      else if (f.type === 'drakhar' && f.hp <= 0) { die(f, by); }
      else if (!f.incap && (f.type === 'desollado' || f.type === 'durmiente') && !f.passive && kind !== 'remate' && R() < .6 && kind !== 'granada') { f.hp = f.max * .15; incap(f); }
      else die(f, by);
    } else if (f.incap && kind === 'remate') die(f, by);
    return { dmg: d, rebota: rebota, zone: zone.n, kind: k };
  };
  FOE.blast = function (x, y, z, r, dmg, by) {
    FOE.list.forEach(function (f) { if (f.dead) return; var d = Math.hypot(f.x - x, f.z - z) - f.r * .5; if (d > r) return; var kk = 1 - d / r * .6; var z0 = f.zones.find(function (q) { return q.k === 'cuerpo' || q.k === 'cabeza'; }) || f.zones[0]; FOE.damage(f, { k: z0.k === 'cuerpo' || z0.k === 'cabeza' ? 'cuerpo' : z0.k, mul: 1, n: 'explosion' }, dmg * kk * (f.type === 'desollado' ? 1.3 : f.type === 'durmiente' ? .8 : f.type === 'vigia' ? .45 : .2), 'granada', by, null, null); if (!f.dead && d < r * .6 && f.type !== 'drakhar' && f.type !== 'mariscal') shove(f, f.x - x, f.z - z, 3.5); });
  };
  /* golpe cuerpo a cuerpo de un NPC (bayoneta, pala) */
  FOE.meleeHit = function (f, o) {
    if (f.dead) return; var d = Math.hypot(f.x - o.x, f.z - o.z) - f.r; if (d > (o.reach || 2.5)) return;
    var k = o.aimJoint ? f.zones.filter(function (z) { return z.k === 'junta'; }) : f.zones.filter(function (z) { return z.k === 'cuerpo' || z.k === 'cabeza' || z.k === 'placa'; });
    var z = k[(R() * k.length) | 0] || f.zones[0]; var res = FOE.damage(f, z, o.dmg, o.kind, o.by, null, { x: f.x, y: f.y + f.heightAim * .6, z: f.z });
    if (o.push && !f.dead) shove(f, f.x - o.x, f.z - o.z, o.push);
  };
  function shove(f, dx, dz, force) {
    if (f.type === 'mariscal' || f.type === 'drakhar') return; var l = Math.hypot(dx, dz) || 1, m = f.type === 'vigia' ? .3 : 1; f.kx = dx / l * force * m; f.kz = dz / l * force * m; f.hitT = .15; if (f.type !== 'vigia') stagger(f, .8 * m);
  }
  function stagger(f, t) { if (f.dead || f.st === 'dormido') return; if (f.type === 'drakhar' || f.type === 'mariscal') { f.slow = t * .5; return; } f.stag = Math.max(f.stag || 0, t); f.atk = null; if (f.st === 'ataque') f.st = 'caza'; }
  function incap(f) {
    f.incap = true; f.st = 'incap'; f.stT = 0; f.atk = null; f.aggro = false; f.incapT = 7;
    if (f.pack) packAlert(f, f.x, f.z);
  }
  function die(f, by) {
    if (f.dead) return; f.dead = true; f.st = 'muerto'; f.stT = 0; f.aggro = false; f.atk = null; f.incap = false; if (f.core) { f.core.m.color.setHex(0x101820); f.core.g.visible = false; } if (f.eyeM) f.eyeM.color.setHex(0x203018);
    var x = f.x, z = f.z; U().burst(x, f.y + 1.2, z, f.type === 'desollado' ? 0x8a3030 : 0x6a6a6a, 14, .6, 5); try { if (KD.W && KD.W.dust) KD.W.dust(x, z, f.type === 'vigia' || f.type === 'mariscal' ? 1.5 : .6); } catch (e) { }
    U().snd(f.type === 'vigia' ? 60 : 120, .4, 'sawtooth', .1); emit('foe:dead', { foe: f, type: f.type, id: f.id, x: x, z: z, by: by || f.lastBy });
    f.deadT = 0;
    var dead = FOE.list.filter(function (q) { return q.dead; }); if (dead.length > 10) { var o = dead[0]; scene.remove(o.g); FOE.list.splice(FOE.list.indexOf(o), 1); }
  }
  /* mejor punto de apuntado de la escuadra: junta si se conoce la debilidad */
  function aimPt(f, joints) {
    var z, tmp = { x: 0, y: 0, z: 0 };
    if (joints) { z = f.zones.find(function (q) { return q.k === 'nucleo'; }) || f.zones.filter(function (q) { return q.k === 'junta'; })[((now * .7) | 0) % Math.max(1, f.zones.filter(function (q) { return q.k === 'junta'; }).length)]; }
    if (!z) z = f.zones.find(function (q) { return q.k === 'cuerpo' || q.k === 'placa'; }) || f.zones[0];
    zonePos(f, z, tmp); return { x: tmp.x, y: tmp.y, z: tmp.z };
  }

  /* ------------------------------------------------------------------ percepción por vibración */
  FOE.hear = function (x, z, loud, src) {
    for (var i = 0; i < FOE.list.length; i++) {
      var f = FOE.list[i]; if (f.dead || f.passive && f.kneel) continue; if (f.st === 'incap') continue;
      var C = f.cfg, d = Math.hypot(f.x - x, f.z - z), R0 = C.hear * loud; if (d > R0) continue;
      var heard = (1 - d / R0) * loud;
      if (f.st === 'dormido' || f.st === 'emboscada' && loud > .6) { if (loud >= C.thr && (f.st === 'dormido' ? true : true) && heard > .08) wakeUp(f, .3 + R() * .9 + d * .02); continue; }
      if (f.st === 'sumergido') { if (loud >= .5) { f.lk = { x: x, z: z, t: now }; f.aggro = true; } continue; }
      if (f.passive) continue; if (f.st === 'observa') { f.lk = { x: x, z: z, t: now }; continue; }
      f.lk = { x: x, z: z, t: now, loud: loud }; if (f.st !== 'ataque' && f.st !== 'despierta') { if (!f.aggro || f.st === 'guardia' || f.st === 'patrulla' || f.st === 'merodea' || f.st === 'busca' || f.st === 'regreso') { f.st = 'alerta'; f.stT = 0; f.aggro = true; } }
      if (f.pack) packAlert(f, x, z);
    }
  };
  function packAlert(f, x, z) { FOE.list.forEach(function (o) { if (o !== f && o.pack === f.pack && !o.dead && !o.incap && o.st !== 'ataque') { if (o.st === 'dormido') wakeUp(o, R() * .4); else { o.lk = { x: x, z: z, t: now }; if (o.st !== 'caza') { o.st = 'alerta'; o.aggro = true; } } } }); }
  function wakeUp(f, delay) {
    if (f.dead || f.st !== 'dormido' && f.st !== 'emboscada' && f.st !== 'arrodillado' && f.st !== 'sumergido') return;
    if (f.type === 'durmiente' && f.passive) return;
    if (f.opts && f.opts.statue && !f.cracked) { f.cracked = true; var x0 = f.x, z0 = f.z, y0 = f.y; setTimeout(function () { try { U().burst(x0, y0 + 1.8, z0, 0x8a8a84, 18, .7, 5); if (KD.W && KD.W.dust) KD.W.dust(x0, y0 + 1, z0, 2.2); U().snd(52, .7, 'sawtooth', .12); U().snd(230, .12, 'square', .05); } catch (e) { } }, Math.max(0, (delay || 0) * 1000)); }   /* la piedra se resquebraja */
    f.dormant = false; f.ambushing = false; f.wakeDelay = delay || 0; f.st = 'despierta'; f.stT = -(delay || 0); f.aggro = true;
    var p = U().pl(); f.lk = f.lk || { x: p.x, z: p.z, t: now };
    if (f.type === 'mariscal') { f.phase = 0; }
  }
  function setSt(f, s) { f.st = s; f.stT = 0; }

  /* ================================================================== IA POR CRIATURA */
  function targetsOf(f) {
    var T = [], p = U().pl(); T.push({ x: p.x, z: p.z, y: p.y || 0, p: true, h: 1.5 });
    if (KD.SQ && KD.SQ.list) KD.SQ.list.forEach(function (s) { if (s.hp > 0 && s.estado !== 'atrapado') T.push({ x: s.x, z: s.z, y: s.y, s: s, h: 1.5 }); }); return T;
  }
  function see(f, tg) {
    var C = f.cfg, dx = tg.x - f.x, dz = tg.z - f.z, d = Math.hypot(dx, dz); if (d > C.vis) return 0;
    var ang = Math.abs(U().angd(f.yaw, Math.atan2(dx, dz))); if (ang > 1.25 && d > 2.2) return 0;
    if (!U().los(f.x, f.y + 1.4, f.z, tg.x, tg.y + 1.3, tg.z)) return 0;
    var mov = tg.p ? pv : (tg.s ? tg.s.v : 0); if (f.type === 'desollado' && mov < 1.2 && d > 2.5) return 0;   /* casi ciegos: sólo ven lo que se mueve */
    return 1 - d / C.vis;
  }
  function stepTo(f, tx, tz, spd, dt, rad) {
    var dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz); if (d < .05) { f.v = 0; return d; }
    var v = Math.min(spd * (f.slow > 0 ? .5 : 1), d / Math.max(dt, .001)), nx = f.x + dx / d * v * dt, nz = f.z + dz / d * v * dt, r = rad || f.r * .6;
    if (U().walk(nx, nz, r)) { f.x = nx; f.z = nz; } else if (U().walk(nx, f.z, r)) f.x = nx; else if (U().walk(f.x, nz, r)) f.z = nz; else f.blocked = (f.blocked || 0) + dt;
    f.v = v; f.mface = Math.atan2(dx, dz); return d;
  }
  function turn(f, ang, dt, rate) { f.yaw += U().angd(f.yaw, ang) * Math.min(1, dt * (rate || 5)); }
  function startAtk(f, n) { var d = ATK[f.type][n]; if (!d) return; f.atk = { n: n, d: d, t: 0, did: false }; f.st = 'ataque'; f.stT = 0; f.v = 0; if (f.type === 'vigia' || f.type === 'mariscal') U().snd(70, .5, 'sawtooth', .05); }
  function strike(f, a) {
    var d = a.d, T = targetsOf(f), fx = Math.sin(f.yaw), fz = Math.cos(f.yaw);
    for (var i = 0; i < T.length; i++) {
      var tg = T[i], dx = tg.x - f.x, dz = tg.z - f.z, dd = Math.hypot(dx, dz), reach = d.reach * (f.g.scale.x > 1.3 ? 1 : 1) + (tg.p ? .45 : .3);
      if (dd > reach + (f.type === 'drakhar' ? f.r : 0)) continue; if (d.cone > -1 && (dx * fx + dz * fz) / (dd || 1) < d.cone) continue;
      if (Math.abs(tg.y - f.y) > 2.6) continue; if (!U().los(f.x, f.y + 1.4, f.z, tg.x, tg.y + 1.2, tg.z)) continue;
      if (tg.p) MEL.hurtPlayer(d.dmg, f, a.n, d.knock, !!d.fall, dx / (dd || 1), dz / (dd || 1)); else if (KD.SQ) { KD.SQ.hurt(tg.s, d.dmg, f); KD.SQ.shoved(tg.s, dx, dz, d.knock); }
    }
    U().burst(f.x + fx * d.reach * .8, f.y + .3, f.z + fz * d.reach * .8, 0x8a8478, a.n === 'pisoton' || f.type === 'mariscal' ? 10 : 3, .4, 4);
    if (f.type === 'vigia' || f.type === 'mariscal' || f.type === 'drakhar') { try { if (KD.W && KD.W.dust) KD.W.dust(f.x + fx * 2, f.z + fz * 2, .8); } catch (e) { } try { shake = Math.max(shake, a.n === 'pisoton' ? 1.2 : .6); } catch (e) { } U().snd(50, .4, 'sawtooth', .12); }
  }
  /* pares y grupos: socio más cercano */
  function partner(f) { if (!f.pairId) { var best = null, bd = 1e9; FOE.list.forEach(function (o) { if (o !== f && o.type === f.type && !o.dead && (!o.pairId || o.pairId === f.id)) { var d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bd && d < 12) { bd = d; best = o; } } }); if (best) { f.pairId = best.id; best.pairId = f.id; } } return f.pairId ? FOE.list.find(function (o) { return o.id === f.pairId && !o.dead; }) : null; }
  function think(f, dt) {
    var p = U().pl(), C = f.cfg, T = targetsOf(f), best = null, bd = 1e9, i;
    f.stT += dt; f.look = Math.sin(now * .4 + f.t) * .5;
    if (f.incap) { f.incapT -= dt; if (f.incapT <= 0) { f.incap = false; f.hp = f.max * .35; f.st = 'caza'; f.aggro = true; f.lk = { x: p.x, z: p.z, t: now }; } return; }
    if (f.stag > 0) { f.stag -= dt; return; }
    /* vista (se acumula conciencia) */
    var seen = 0; for (i = 0; i < T.length; i++) { var sv = see(f, T[i]); if (sv > 0) { var d = Math.hypot(T[i].x - f.x, T[i].z - f.z); if (d < bd) { bd = d; best = T[i]; } seen = Math.max(seen, sv); } }
    if (seen > 0) { f.aware = Math.min(1.5, f.aware + dt * (.8 + seen * 2)); } else f.aware = Math.max(0, f.aware - dt * .5);
    var spotted = f.aware >= 1 && best;
    if (spotted && (f.st === 'dormido' || f.st === 'emboscada')) { if (f.st === 'dormido' && f.type !== 'drakhar' && bd < 3.5) wakeUp(f, .2); else if (f.st === 'emboscada' && bd < 5) wakeUp(f, 0); }
    if (spotted && f.st !== 'dormido' && f.st !== 'emboscada' && f.st !== 'despierta' && !f.passive && f.st !== 'sumergido') { f.lk = { x: best.x, z: best.z, t: now, tg: best }; if (f.st !== 'ataque' && f.st !== 'caza' && f.st !== 'regreso_pausa') { f.st = 'caza'; f.stT = 0; } f.aggro = true; if (f.pack) packAlert(f, best.x, best.z); }
    var fn = AI[f.type]; fn(f, dt, best, bd, T);
  }
  var AI = {};
  /* ---- comportamiento común de caza a pie ---- */
  function chase(f, dt, best, bd, sp, attacks, tooClose) {
    var lk = f.lk; if (!lk) { f.st = 'regreso'; f.stT = 0; return; }
    var tgx = best ? best.x : lk.x, tgz = best ? best.z : lk.z, d = Math.hypot(tgx - f.x, tgz - f.z);
    turn(f, Math.atan2(tgx - f.x, tgz - f.z), dt, 6);
    f.acd -= dt;
    if (best && f.act && f.acd <= 0) { var a = attacks(f, d, best); if (a) { startAtk(f, a); f.acd = 1.2 + R() * 1.2; return; } }
    if (d > (tooClose || 1.3)) stepTo(f, tgx, tgz, sp, dt); else f.v = 0;
    if (!best && f.st === 'caza' && d < 1.8) { f.st = 'busca'; f.stT = 0; }
    if (!best && now - lk.t > 6 && f.st === 'caza') { f.st = 'busca'; f.stT = 0; }
  }
  function searchAround(f, dt, sp) {
    if (f.stT > 7 || !f.lk) { f.st = 'regreso'; f.stT = 0; f.aggro = false; return; }
    var a = f.stT * 1.3 + f.t, tx = f.lk.x + Math.sin(a) * 3, tz = f.lk.z + Math.cos(a) * 3; if (!U().walk(tx, tz, .4)) { tx = f.lk.x; tz = f.lk.z; } turn(f, Math.atan2(tx - f.x, tz - f.z), dt, 4); stepTo(f, tx, tz, sp * .5, dt);
  }
  function goHome(f, dt, sp, next) {
    var d = Math.hypot(f.home.x - f.x, f.home.z - f.z); turn(f, Math.atan2(f.home.x - f.x, f.home.z - f.z), dt, 4);
    if (d > .7) stepTo(f, f.home.x, f.home.z, sp * .6, dt); else { f.v = 0; f.st = next; f.stT = 0; f.aggro = false; }
  }
  AI.vigia = function (f, dt, best, bd, T) {
    var st = f.st, p = U().pl();
    if (st === 'dormido') { f.v = 0; return; }
    if (st === 'despierta') { f.v = 0; if (f.stT < 0) return; if (f.stT < 1.2) turn(f, f.yaw, dt); else if (f.stT < 2.2) { turn(f, Math.atan2(f.lk.x - f.x, f.lk.z - f.z), dt, 3); } else { f.st = 'alerta'; f.stT = 0; } return; }
    if (st === 'guardia') { f.v = 0; if (Math.abs(f.look) > .1) { } return; }
    if (st === 'alerta') { var lk = f.lk; if (!lk) { f.st = 'guardia'; return; } turn(f, Math.atan2(lk.x - f.x, lk.z - f.z), dt, 4); if (f.stT > .6) { var dd = stepTo(f, lk.x, lk.z, CFG.vigia.spd, dt); if (dd < 2.5) { f.st = 'busca'; f.stT = 0; } } return; }
    if (st === 'caza') {
      chase(f, dt, best, bd, CFG.vigia.spd, function (f2, d, tg) {
        if (d < 3.4) return R() < .65 ? 'golpe' : 'empuje'; if (d > 6 && d < 16 && now > (f2.colCd || 0) && tg.p && f2.act) { f2.colCd = now + 14; return 'columna'; } return null;
      }, 2.2); return;
    }
    if (st === 'ataque') { atkStep(f, dt); return; }
    if (st === 'busca') { searchAround(f, dt, CFG.vigia.spd); return; }
    if (st === 'regreso') { goHome(f, dt, CFG.vigia.spd, 'guardia'); return; }
  };
  function atkStep(f, dt) {
    var a = f.atk; if (!a) { f.st = 'caza'; return; } a.t += dt; f.v = 0;
    if (a.n === 'columna') { if (!a.did && a.t > a.d.h) { a.did = true; columnSmash(f); } if (a.t >= a.d.t) { f.atk = null; f.st = 'caza'; f.stT = 0; } return; }
    if (!a.did && a.t >= a.d.h) { a.did = true; strike(f, a); }
    if (f.target) { }
    if (a.t < a.d.h) { var lk = f.lk; if (lk) turn(f, Math.atan2(lk.x - f.x, lk.z - f.z), dt, 2.5); }
    if (a.t >= a.d.t) { f.atk = null; f.st = 'caza'; f.stT = 0; }
  }
  /* tirar una columna: golpea hacia el jugador; derrumbe con aviso */
  function columnSmash(f) {
    var p = U().pl(), cols = f.opts.columns, c = null, bd = 1e9;
    if (cols) cols.forEach(function (q) { var d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; c = q; } });
    var tx = c ? c.x : p.x + (f.x - p.x) * .1 + Math.sin(f.yaw) * 1.5, tz = c ? c.z : p.z + Math.cos(f.yaw) * 1.5;
    var fx = f.x + Math.sin(f.yaw) * 2.6, fz = f.z + Math.cos(f.yaw) * 2.6; if (!c) { tx = fx + Math.sin(f.yaw) * 4; tz = fz + Math.cos(f.yaw) * 4; }
    var done = false; try { if (KD.W && KD.W.collapse) { KD.W.collapse(tx, tz, 4); done = true; } } catch (e) { }
    U().burst(tx, f.y + 1.5, tz, 0x8a8478, 22, .8, 6); try { shake = Math.max(shake, 1.6); } catch (e) { } U().snd(45, .8, 'sawtooth', .2); KD.hear(tx, tz, 1.4, f.id);
    /* aviso + daño por escombros tras 0,9 s (no depende de A) */
    FOE.later(.9, function () { var pl = U().pl(); if (Math.hypot(pl.x - tx, pl.z - tz) < 3.2 && !f.dead) MEL.hurtPlayer(28, f, 'derrumbe', 6, true, pl.x - tx, pl.z - tz); U().burst(tx, f.y + .8, tz, 0x6a6458, 16, .7, 5); try { if (KD.W && KD.W.dust) KD.W.dust(tx, tz, 1.5); } catch (e) { } });
    emit('foe:column', { foe: f, x: tx, z: tz, collapse: done });
  }
  /* ---- Durmiente ---- */
  AI.durmiente = function (f, dt, best, bd, T) {
    var st = f.st, C = CFG.durmiente, p = U().pl();
    if (st === 'dormido') { f.v = 0; return; }
    if (st === 'arrodillado') { f.v = 0; return; }
    if (st === 'emboscada') { f.v = 0; return; }
    if (st === 'despierta') { f.v = 0; if (f.stT > 1.0) { f.st = 'alerta'; f.stT = 0; } return; }
    if (st === 'guardia') {
      f.v = 0; var pr = partner(f); if (best && bd < C.vis) { } return;
    }
    if (st === 'patrulla') {
      var pa = f.patrol; if (!pa || !pa.length) { f.st = 'guardia'; return; } var w = pa[f.pi % pa.length]; turn(f, Math.atan2(w[0] - f.x, w[1] - f.z), dt, 4);
      var pt = partner(f); var sp = C.spd * .55; if (pt && Math.hypot(pt.x - f.x, pt.z - f.z) > 4.5 && f.id > pt.id) sp *= .4;
      if (stepTo(f, w[0], w[1], sp, dt) < .8) f.pi++; return;
    }
    if (st === 'alerta') { var lk = f.lk; if (!lk) { f.st = 'guardia'; return; } turn(f, Math.atan2(lk.x - f.x, lk.z - f.z), dt, 5); if (f.stT > .3) { if (stepTo(f, lk.x, lk.z, C.spd, dt) < 2) { f.st = 'busca'; f.stT = 0; } } return; }
    if (st === 'caza') {
      var pt2 = partner(f);
      if (f.hp < f.max * .35 && pt2 && !f.reag) { f.st = 'replegar'; f.stT = 0; return; }
      chase(f, dt, best, bd, C.spd, function (f2, d) { if (d < 2.1 && R() < .5) return 'escudazo'; if (d < 3.0) return f2.sword ? 'espada' : 'lanza'; return null; }, 1.8); return;
    }
    if (st === 'replegar') {   /* se repliega junto a su compañero para reagruparse */
      var pt3 = partner(f); var gx = pt3 ? pt3.x : f.home.x, gz = pt3 ? pt3.z : f.home.z; turn(f, Math.atan2(f.x - (f.lk ? f.lk.x : gx), f.z - (f.lk ? f.lk.z : gz)) * 0 + Math.atan2(gx - f.x, gz - f.z), dt, 5); var d3 = stepTo(f, gx, gz, C.spd * 1.1, dt);
      if (d3 < 2.5 || f.stT > 5) { f.reag = true; f.hp = Math.min(f.max, f.hp + f.max * .15); f.st = 'caza'; f.stT = 0; } return;
    }
    if (st === 'ataque') { atkStep(f, dt); return; }
    if (st === 'busca') { searchAround(f, dt, C.spd); return; }
    if (st === 'regreso') { goHome(f, dt, C.spd, f.patrol ? 'patrulla' : 'guardia'); return; }
  };
  /* ---- Desollado ---- */
  AI.desollado = function (f, dt, best, bd, T) {
    var st = f.st, C = CFG.desollado, p = U().pl();
    if (st === 'dormido') { f.v = 0; return; }
    if (st === 'despierta') { f.v = 0; if (f.stT > .5) { f.st = 'alerta'; f.stT = 0; } return; }
    if (st === 'observa') {
      f.v = 0; turn(f, Math.atan2(p.x - f.x, p.z - f.z), dt, 1.5); var d = Math.hypot(p.x - f.x, p.z - f.z);
      f.watchT = (f.watchT || 0) + (d < 30 ? dt : 0); if (f.watchT > 7 + (f.t % 4) && !f.fade) { f.fade = 1; } return;
    }
    if (st === 'merodea') { f.v = 0; return; }
    if (st === 'alerta') { var lk = f.lk; if (!lk) { f.st = 'merodea'; return; } turn(f, Math.atan2(lk.x - f.x, lk.z - f.z), dt, 8); if (f.stT > .15) { var dd = stepTo(f, lk.x, lk.z, C.spd * .8, dt); if (dd < 2) { f.st = 'busca'; f.stT = 0; } } return; }
    if (st === 'caza') {
      /* en jauría: cada uno toma un ángulo distinto alrededor del blanco (flanqueo) */
      var lk2 = f.lk; if (!lk2) { f.st = 'busca'; return; } var tg = best || { x: lk2.x, z: lk2.z }, d2 = Math.hypot(tg.x - f.x, tg.z - f.z), gx = tg.x, gz = tg.z;
      if (f.pack && d2 > 3) { var base = Math.atan2(f.x - tg.x, f.z - tg.z) , a = base + (f.flankA || 0) * .7; var rr = Math.min(d2, 4.5); gx = tg.x + Math.sin(a) * rr * .6; gz = tg.z + Math.cos(a) * rr * .6; if (d2 < 4.8) { gx = tg.x; gz = tg.z; } }
      turn(f, Math.atan2(tg.x - f.x, tg.z - f.z), dt, 9); f.acd -= dt;
      if (best && f.act && f.acd <= 0 && d2 < 1.9) { startAtk(f, 'garra'); f.acd = .8 + R() * .5; return; }
      if (d2 > 1.2) stepTo(f, gx, gz, C.spd * (f.pack && d2 > 6 ? 1 : 1), dt); else f.v = 0;
      if (!best && now - lk2.t > 5) { f.st = 'busca'; f.stT = 0; } return;
    }
    if (st === 'ataque') { atkStep(f, dt); return; }
    if (st === 'busca') { searchAround(f, dt, C.spd); return; }
    if (st === 'regreso') { goHome(f, dt, C.spd, 'merodea'); return; }
  };
  /* ---- Drakhar: amenaza de huida, casi invulnerable ---- */
  AI.drakhar = function (f, dt, best, bd, T) {
    var L = f.lake, st = f.st, p = U().pl(), s0 = f.segs[0];
    if (!L) L = f.lake = { x: f.x, z: f.z, r: 40, y: 0 }; f.wy = L.y || 0;
    var tg = f.lk || null, dP = Math.hypot(p.x - s0.x, p.z - s0.z), inLake = Math.hypot(p.x - L.x, p.z - L.z) < L.r + 6;
    if (st === 'sumergido') { f.v = 0; if (f.aggro || (inLake && dP < 24 && pv > 3.5) || f.opts.bridge && dP < 18) { setSt(f, 'emerge'); U().snd(80, .8, 'sawtooth', .12); U().burst(s0.x, f.wy, s0.z, 0x9ab8c0, 20, .8, 5); } return; }
    if (st === 'emerge') { f.v = 0; if (f.stT > 2.0) { setSt(f, f.opts.bridge && !f.bridged ? 'embestida' : 'persigue'); f.bridged = true; } return; }
    if (st === 'embestida') {
      var b = f.opts.bridge || p; var d = Math.hypot(b.x - s0.x, b.z - s0.z); f.dir = Math.atan2(b.x - s0.x, b.z - s0.z); driveDr(f, f.dir, 9.5, dt);
      if (d < 4.5 && !f.rammed) { f.rammed = true; try { if (KD.W && KD.W.collapse) KD.W.collapse(b.x, b.z, 5); } catch (e) { } U().burst(b.x, f.wy + 1, b.z, 0x8a8478, 24, .9, 7); try { shake = Math.max(shake, 2); } catch (e) { } U().snd(40, .9, 'sawtooth', .25); emit('foe:bridge', { foe: f, x: b.x, z: b.z }); KD.hear(b.x, b.z, 1.6, f.id); if (dP < 4 && !f.passive) MEL.hurtPlayer(42, f, 'embestida', 9, true, p.x - s0.x, p.z - s0.z); }
      if (d < 3 || f.stT > 6) setSt(f, 'persigue'); return;
    }
    if (st === 'persigue') {
      var tx = inLake && tg ? p.x : (tg ? tg.x : p.x), tz = inLake && tg ? p.z : (tg ? tg.z : p.z); if (inLake && dP < 30) { tx = p.x; tz = p.z; }
      f.dir = Math.atan2(tx - s0.x, tz - s0.z); var dd = Math.hypot(tx - s0.x, tz - s0.z); driveDr(f, f.dir, dd > 8 ? 6.2 : 3, dt); f.acd -= dt;
      if (f.act && !f.passive && f.acd <= 0 && dP < 6.5 && inLake) { startAtk(f, 'mordisco'); f.acd = 2.2; return; }
      if (f.stT > 18) setSt(f, 'sumerge'); if (!inLake && f.stT > 4 && dP > 25) setSt(f, 'sumerge'); return;
    }
    if (st === 'ataque') { var a = f.atk; if (!a) { f.st = 'persigue'; return; } a.t += dt; f.v = 0; f.dir = Math.atan2(p.x - s0.x, p.z - s0.z); f.lunge = Math.sin(clamp(a.t / a.d.t, 0, 1) * Math.PI); if (!a.did && a.t >= a.d.h) { a.did = true; var fx0 = f.x; var save = { x: f.x, z: f.z, yaw: f.yaw, y: f.y }; f.x = s0.x; f.z = s0.z; f.yaw = f.dir; f.y = f.wy; strike(f, a); f.x = save.x; f.z = save.z; f.yaw = save.yaw; f.y = save.y; } if (a.t >= a.d.t) { f.atk = null; f.lunge = 0; setSt(f, 'persigue'); } return; }
    if (st === 'sumerge') { f.v = 0; f.sink = Math.min(1, (f.sink || 0) + dt * .5); if (f.stT > 2.5) { f.aggro = false; f.lk = null; f.sink = 1; setSt(f, 'sumergido'); } return; }
  };
  function driveDr(f, dir, sp, dt) {
    var L = f.lake, s0 = f.segs[0]; f.v = sp; f.sink = Math.max(0, (f.sink || 0) - dt * .6);
    var nx = s0.x + Math.sin(dir) * sp * dt, nz = s0.z + Math.cos(dir) * sp * dt, dl = Math.hypot(nx - L.x, nz - L.z), lim = L.r - 1.5; if (dl > lim) { nx = L.x + (nx - L.x) / dl * lim; nz = L.z + (nz - L.z) / dl * lim; }
    s0.x = nx; s0.z = nz; f.x = nx; f.z = nz; s0.yaw += U().angd(s0.yaw, dir) * Math.min(1, dt * 4);
  }
  /* ---- Mariscal: 4 fases, lento e inteligente, no grita ni corre ---- */
  function bossPhase(f, n) {
    if (f.phase >= n) return; f.phase = n; f.pst = 0; emit('boss:phase', { phase: n, foe: f, hp: f.hp / f.max });
    var SQ = KD.SQ;
    if (n === 2) { f.jointFx.g.visible = true; if (SQ) { SQ.knowsJoints = true; FOE.later(.6, function () { SQ.say('kryger', 'Teniente, las placas no ceden... pero mire las juntas: cuello, codos, rodillas. Ahí no tiene blindaje.'); }); FOE.later(4.2, function () { SQ.say('keller', 'Apunten a las articulaciones. ¡A las juntas, muchachos!'); }); } }
    if (n === 3) { f.st = 'columna_ir'; f.stT = 0; f.atk = null; if (SQ) SQ.say('vetr', '¡Va hacia la columna! ¡Mi teniente, atrás!'); }
    if (n === 4) { f.st = 'persigue'; f.stT = 0; f.atk = null; if (SQ) { SQ.cutOff && SQ.cutOff(false); SQ.say('keller', '¡Retirada! ¡Todos fuera, no se paren a mirar!'); } }
  }
  FOE.bossPhase = function (n) { var f = FOE.list.find(function (q) { return q.type === 'mariscal' && !q.dead; }); if (f) bossPhase(f, n); return !!f; };
  AI.mariscal = function (f, dt, best, bd, T) {
    var st = f.st, p = U().pl(), C = CFG.mariscal, dP = Math.hypot(p.x - f.x, p.z - f.z);
    if (st === 'dormido') { f.v = 0; if (f.autoWake && dP < 30) wakeUp(f, .6); return; }
    if (st === 'despierta') {
      f.v = 0; if (f.stT < 0) return; if (!f.phase) { f.phase = 1; emit('boss:phase', { phase: 1, foe: f, hp: 1 }); U().snd(45, 1.4, 'sawtooth', .15); try { shake = Math.max(shake, 1); } catch (e) { } if (KD.SQ) KD.SQ.say('vetr', 'Se está moviendo... la estatua. ¡Se está levantando!'); }
      if (f.stT > 5) { f.st = 'avanza'; f.stT = 0; bossPhase(f, 2); } return;
    }
    if (st === 'arrodillado') { f.v = 0; return; }
    if (f.phase === 2 && f.hp < f.max * .55 && st !== 'ataque') { bossPhase(f, 3); return; }
    if (st === 'avanza' || st === 'caza') {
      var tx = best ? best.x : (f.lk ? f.lk.x : p.x), tz = best ? best.z : (f.lk ? f.lk.z : p.z), d = Math.hypot(tx - f.x, tz - f.z); turn(f, Math.atan2(tx - f.x, tz - f.z), dt, 2.2); f.acd -= dt;
      if (f.act && f.acd <= 0 && d < 4.8 && best) { startAtk(f, d < 3.5 && R() < .4 ? 'escudazo' : d < 2.5 && R() < .35 ? 'pisoton' : 'tajo'); f.acd = 1.8 + R() * 1.2; return; }
      if (d > 3.2) stepTo(f, tx, tz, C.spd * (f.phase === 2 ? .85 : 1), dt); else f.v = 0;
      if (!best && f.lk && now - f.lk.t > 8) { f.st = 'busca'; f.stT = 0; } return;
    }
    if (st === 'columna_ir') {
      var cols = f.opts.columns, c = null, bd2 = 1e9; if (cols) cols.forEach(function (q) { var d0 = Math.hypot(q.x - f.x, q.z - f.z); if (d0 < bd2) { bd2 = d0; c = q; } });
      var cx = c ? c.x : f.x + Math.sin(f.yaw) * 4, cz = c ? c.z : f.z + Math.cos(f.yaw) * 4, d3 = Math.hypot(cx - f.x, cz - f.z); turn(f, Math.atan2(cx - f.x, cz - f.z), dt, 2.5);
      if (d3 > 4.2 && f.stT < 14) stepTo(f, cx, cz, C.spd * 1.1, dt); else { f.v = 0; f.opts.columns = c ? [c] : [{ x: cx, z: cz }]; startAtk(f, 'tajo'); f.atk.n = 'columna'; f.atk.d = { w: 1.4, h: 2.1, t: 3.0, reach: 0, dmg: 0, knock: 0, cone: 1 }; f.st = 'ataque'; f.pst = 'col'; }
      return;
    }
    if (st === 'ataque') {
      var a = f.atk; if (!a) { f.st = f.phase === 4 ? 'persigue' : 'avanza'; return; } a.t += dt; f.v = 0;
      if (a.n === 'columna') {
        if (!a.did && a.t >= a.d.h) { a.did = true; columnSmash(f); if (KD.SQ && KD.SQ.cutOff) KD.SQ.cutOff(true, { x: f.x - Math.sin(f.yaw) * 14, z: f.z - Math.cos(f.yaw) * 14 }); FOE.later(4.5, function () { if (!f.dead && f.phase === 3) bossPhase(f, 4); }); }
        if (a.t >= a.d.t) { f.atk = null; f.st = 'avanza'; f.stT = 0; } return;
      }
      if (!a.did && a.t >= a.d.h) { a.did = true; strike(f, a); } if (a.t < a.d.h && f.lk) turn(f, Math.atan2(f.lk.x - f.x, f.lk.z - f.z), dt, 1.6);
      if (a.t >= a.d.t) { f.atk = null; f.st = f.phase === 4 ? 'persigue' : 'avanza'; f.stT = 0; } return;
    }
    if (st === 'persigue') {   /* fase 4: no se detiene, basta con escapar */
      var q2 = best || { x: p.x, z: p.z }, d4 = Math.hypot(q2.x - f.x, q2.z - f.z); turn(f, Math.atan2(q2.x - f.x, q2.z - f.z), dt, 3); f.acd -= dt;
      if (d4 < 3.8 && f.acd <= 0 && f.act) { startAtk(f, 'tajo'); f.acd = 1.6; return; }
      if (d4 > 3) stepTo(f, q2.x, q2.z, C.spd * 2.3, dt); if (d4 > 70 && f.stT > 10) { f.st = 'busca'; f.stT = 0; } return;
    }
    if (st === 'busca') { searchAround(f, dt, C.spd * 1.2); return; }
  };

  /* ------------------------------------------------------------------ animación por tipo */
  function chooseFP(f) {
    var st = f.st, v = f.v || 0, t = f.t;
    if (f.dead) return null;
    if (f.incap) return 'incap'; if (f.stag > 0) return 'stagger';
    if (st === 'ataque') return 'atk';
    if (f.type === 'vigia') { if (st === 'dormido' || st === 'guardia' && v < .1) return st === 'dormido' ? 'statue' : 'stand'; if (st === 'despierta') return 'wake'; return v > .3 ? 'vwalk' : 'stand'; }
    if (f.type === 'durmiente') { if (st === 'dormido' || st === 'emboscada') return 'dstatue'; if (st === 'arrodillado') return 'kneelD'; if (st === 'despierta') return 'wake'; return v > .3 ? 'dwalk' : 'dguard'; }
    if (f.type === 'desollado') { if (st === 'dormido') return 'crouchW'; if (st === 'observa') return 'watchD'; if (st === 'merodea') return 'crouchW'; return v > 1 ? 'hunchRun' : 'crouchW'; }
    if (f.type === 'mariscal') { if (st === 'dormido' || st === 'arrodillado') return 'kneelM'; if (st === 'despierta') return 'mrise'; return v > .3 ? 'mwalk' : 'stand'; }
    return 'stand';
  }
  var FP2 = {
    vwalk: function (f, t) { return FP.walkH(f, t, .45, 3.4, .35); }, dwalk: function (f, t) { return FP.guardD(f, t, .5, 6.5); }, dguard: function (f, t) { return FP.guardD(f, t, 0, 1); },
    dstatue: function (f, t) { return { AR: -.18, ER: -.5, AL: -.3, EL: -.7, BY: .8, HY: 0 }; }, hunchRun: function (f, t) { return FP.hunch(f, t, 15); },
    mwalk: function (f, t) { return FP.walkH(f, t, .38, 3.0, .25); },
    mrise: function (f, t) { var q = clamp(f.stT / 5, 0, 1); return { Y: -.6 * (1 - q), L1: -1.55 * (1 - q), K1: 1.6 * (1 - q), L2: .05, K2: 1.5 * (1 - q), BX: .2 * (1 - q), HX: .5 * (1 - q), AR: -.4, AL: -.4, ER: -.2, BY: .8 }; }
  };
  function poseOf(f, name) { var fn = FP2[name] || FP[name]; return fn ? fn(f, f.t) : FP.stand(f, f.t); }
  function animateFoe(f, dt) {
    f.t += dt; if (f.dead) { deadAnim(f, dt); return; }
    var u = f.u, nm = chooseFP(f);
    if (f.type === 'drakhar') { animDrakhar(f, dt); return; }
    var o = poseOf(f, nm), k = Math.min(1, dt * (nm === 'atk' ? 14 : 8));
    if (f.hitT > 0) { f.hitT -= dt; o = Object.assign({}, o, { BX: (o.BX || 0) + .18 }); }
    U().applyPose(f.g, u, o, k, f);
    var sc = f.g.scale.x, yo = (f.yo || 0) * 1.0;
    if (f.opts.statue && f.st !== 'dormido' && f.opts.y > 0 && f.stT > .7) { f.opts.y = Math.max(0, f.opts.y - dt * 1.8); if (f.opts.y === 0) { try { if (KD.W && KD.W.dust) KD.W.dust(f.x, f.z, 1.2); shake = Math.max(shake, .5); } catch (e) { } } }   /* baja del pedestal */
    f.y = U().gY(f.x, f.z) + (f.opts.y || 0); var ks = Math.min(1, dt * 18); f.dx += (f.x - f.dx) * ks; f.dz += (f.z - f.dz) * ks; f.dyaw += U().angd(f.dyaw, f.yaw) * ks; f.g.position.set(f.dx, f.y + yo * sc, f.dz); f.g.rotation.y = f.dyaw;
    /* lanza: vertical en reposo, a lo largo del antebrazo al atacar */
    if (f.spear) { var tr = (nm === 'atk' || nm === 'dguard' || nm === 'dwalk') ? (f.sword ? 0 : 3.14) : (nm === 'kneelD' ? .45 : .45); f.spearRot += (tr - f.spearRot) * Math.min(1, dt * 8); f.spear.rotation.x = f.spearRot; }
    if (f.core) { var pu = f.st === 'dormido' ? .12 : .75 + Math.sin(now * 5) * .2 + (f.coreHit > 0 ? .5 : 0); if (f.coreHit > 0) f.coreHit -= dt; f.core.m.color.setRGB(.2 + pu * .15, .45 + pu * .3, 1); f.core.g.material.opacity = pu; f.core.g.visible = !(f.st === 'dormido' && f.opts.statue); if (f.st === 'dormido' && f.opts.statue) f.core.m.color.setHex(0x2a2e34); f.core.g.scale.setScalar(.4 + pu * 1.1); }
    if (f.jointFx && f.jointFx.g.visible) f.jointFx.m.opacity = .45 + Math.sin(now * 4) * .3;
    if (f.fade) { f.fadeT = (f.fadeT || 0) + dt; var s = 1 - f.fadeT / 1.2; f.g.scale.setScalar(Math.max(.01, f.cfg.sc * s)); f.g.visible = s > .05; if (s <= .02) { f.dead = true; f.hidden = true; f.st = 'muerto'; scene.remove(f.g); } }
    /* ruido de pasos pesados (vibración que sienten los demás) */
    if (f.type === 'vigia' || f.type === 'mariscal') { f.stepT = (f.stepT || 0) - dt; if ((f.v || 0) > .3 && f.stepT <= 0) { f.stepT = f.type === 'mariscal' ? 1.1 : .8; if (f.lod === 0) { try { shake = Math.max(shake, .12 * (1 - Math.min(1, Math.hypot(f.x - U().pl().x, f.z - U().pl().z) / 16))); } catch (e) { } U().snd(55, .15, 'sine', .06); } } }
  }
  function deadAnim(f, dt) {
    f.deadT = (f.deadT || 0) + dt; if (f.hidden) return; var q = Math.min(1, f.deadT / (f.type === 'vigia' || f.type === 'mariscal' ? 1.4 : .6));
    if (f.type === 'drakhar') { for (var i = 0; i < f.segs.length; i++) f.segs[i].g.position.y -= dt * .6; return; }
    f.g.rotation.x = -1.5 * q * q; if (f.type === 'vigia' || f.type === 'mariscal') f.g.position.y = f.y - .1 * q;
  }
  function animDrakhar(f, dt) {
    var segs = f.segs, s0 = segs[0], wy = f.wy, sink = f.sink || 0, st = f.st, up = st === 'sumergido' ? 0 : st === 'emerge' ? clamp(f.stT / 2, 0, 1) : 1 - sink;
    if (st === 'sumergido') up = 0;
    var depth = -2.3 * (1 - up) + .1; s0.y = wy + depth + .85; f.y = wy;
    var lunge = f.lunge || 0, i; s0.yaw += U().angd(s0.yaw, f.dir !== undefined ? f.dir : s0.yaw) * Math.min(1, dt * 3);
    for (i = 1; i < segs.length; i++) {
      var a = segs[i - 1], b = segs[i], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01, gap = (a.len + b.len) * .5 * (i < 4 ? .9 : 1) * .85;
      if (d > gap) { b.x = a.x + dx / d * gap; b.z = a.z + dz / d * gap; } b.yaw = Math.atan2(a.x - b.x, a.z - b.z);
      var sway = Math.sin(now * (f.v > .5 ? 3.2 : 1.1) - i * .7) * (i > 8 ? .5 : .15) * (f.v > .5 ? 1 : .4); b.x += Math.cos(b.yaw) * sway * dt * 1.4; b.z -= Math.sin(b.yaw) * sway * dt * 1.4;
      b.y = wy + depth + (i < 4 ? .9 - i * .02 + Math.sin(now * 1.2) * .04 * i : .75) + (i > 8 ? -(i - 8) * .06 * (1 - up) : 0);
      if (i < 4) b.y += lunge * (4 - i) * .3;
    }
    if (lunge) s0.y += lunge * .6;
    for (i = 0; i < segs.length; i++) { var s = segs[i]; s.g.position.set(s.x, s.y, s.z); s.g.rotation.y = s.yaw; s.g.visible = (s.y - wy) > -2.2 || up > 0; }
    f.x = s0.x; f.z = s0.z;
    /* respiración húmeda: vapor y burbujas */
    f.breT = (f.breT || 0) - dt; if (f.breT <= 0 && st !== 'dormido') { f.breT = 1.6 + R(); U().burst(s0.x + Math.sin(s0.yaw) * 1.5, s0.y + .3, s0.z + Math.cos(s0.yaw) * 1.5, st === 'sumergido' ? 0x8aa8b0 : 0xb8c4c8, st === 'sumergido' ? 2 : 4, .9, 1.5); if (up > .6) U().snd(90, .35, 'sine', .05); }
    f.eyeM.color.setRGB(.6 + Math.sin(now * 2) * .05, .9, .55);
  }

  /* ================================================================== TICK DE LAS CRIATURAS */
  function init() {
    if (inited) return; inited = true;
    try { var m = KD.M; if (m && !m._hookedC) { m._hookedC = true; } } catch (e) { }
    hookEngine();
  }
  FOE.tick = function (dt) {
    var t0 = performance.now(); dt = Math.min(dt, .1); lastDt = dt; now += dt; init();
    var p = U().pl(); if (!lastP) lastP = { x: p.x, z: p.z }; var sp = Math.hypot(p.x - lastP.x, p.z - lastP.z) / Math.max(dt, 1e-3); lastP.x = p.x; lastP.z = p.z; pv = pv + (Math.min(sp, 12) - pv) * Math.min(1, dt * 6);
    /* pasos del jugador como vibración: correr se oye, caminar apenas, quieto nada */
    stepT -= dt; if (stepT <= 0 && pv > 2.8) { stepT = pv > 5.6 ? .4 : .7; KD.hear(p.x, p.z, pv > 5.6 ? .34 : .12, 'pasos'); }
    for (var qi = Q.length - 1; qi >= 0; qi--) { Q[qi].t -= dt; if (Q[qi].t <= 0) { var qf = Q[qi].fn; Q.splice(qi, 1); try { qf(); } catch (e) { } } }
    try { MEL.tick(dt); } catch (e) { if (!MEL._err) { MEL._err = 1; console.error('KD.MEL', e); } }
    var L = FOE.list, i, thinks = 0, maxThink = 5 * FOE.thinkScale | 0 || 1, acts = [];
    for (i = 0; i < L.length; i++) {
      var f = L[i]; if (f.hidden) continue; var dx = f.x - p.x, dz = f.z - p.z, d2 = dx * dx + dz * dz;
      f.lod = d2 < 900 ? 0 : d2 < 4900 ? 1 : 2; f.d2 = d2;
      if (f.aggro && !f.dead && !f.passive) acts.push(f);
    }
    /* tope de criaturas activas: sólo las FOE.cap más cercanas atacan */
    if (acts.length > FOE.cap) { acts.sort(function (a, b) { return a.d2 - b.d2; }); for (i = 0; i < acts.length; i++) acts[i].act = i < FOE.cap; } else for (i = 0; i < acts.length; i++) acts[i].act = true;
    for (i = 0; i < L.length; i++) {
      f = L[i]; if (f.hidden) continue;
      if (f.kx) { var nx = f.x + f.kx * dt * 3, nz = f.z + f.kz * dt * 3; if (U().walk(nx, nz, f.r * .6)) { f.x = nx; f.z = nz; } f.kx *= .88; f.kz *= .88; if (Math.abs(f.kx) + Math.abs(f.kz) < .05) f.kx = f.kz = 0; }
      if (f.slow > 0) f.slow -= dt;
      if (f.dead) { if (f.lod < 2) animateFoe(f, dt); continue; }
      /* pensamiento escalonado: cerca cada .1 s, medio .3 s, lejos nunca (salvo los que oyen) */
      var iv = f.lod === 0 ? .1 : f.lod === 1 ? .3 : 1.2; f.nextThink -= dt;
      if (f.nextThink <= 0 && thinks < maxThink && !(f.lod === 2 && (f.st === 'dormido' || f.st === 'emboscada' || f.st === 'arrodillado' && f.passive))) {
        f.nextThink = iv * (1 + R() * .3); thinks++; var step = Math.max(iv, dt); try { think(f, step); } catch (e) { if (!f._err) { f._err = 1; console.error('KD.FOE think', f.type, e); } }
      } else if (f.st === 'despierta' && f.stT < 0) f.stT += dt;
      if (f.st === 'despierta' && f.stT < 0) { f.stT += 0; }
      /* movimiento ya hecho en think; el animador interpola */
      if (f.lod < 2 || f.type === 'drakhar') { f.g.visible = true; animateFoe(f, dt); } else f.g.visible = f.d2 < 14400 || f.st === 'dormido' || f.st === 'arrodillado';
      f.g.position.x = f.type === 'drakhar' ? 0 : f.g.position.x;
      /* arrastre continuo entre pensamientos: la criatura avanza con su velocidad */
      if (f.lod < 2 && f.v > .05 && f.mface !== undefined && f.st !== 'ataque' && f.type !== 'drakhar') { /* stepTo ya movió */ }
    }
    var ms = performance.now() - t0; FOE.perf.ms = FOE.perf.ms * .95 + ms * .05; FOE.perf.max = Math.max(FOE.perf.max * .998, ms); FOE.perf.n++; FOE.perf.think = thinks;
    FOE.thinkScale = FOE.perf.ms > 2.0 ? Math.max(.4, FOE.thinkScale - .02) : Math.min(1, FOE.thinkScale + .01);
  };
  /* movimiento continuo: stepTo se llama desde think con paso grande; para que se vea fluido se integra aquí */

  /* ================================================================== CUERPO A CUERPO DEL JUGADOR */
  var ACT = {
    estocada: { w: .12, h: .2, t: .55, cost: .2, reach: 1.95, dmg: 38, kind: 'bayoneta', cone: .8, lunge: .55 },
    culatazo: { w: .24, h: .34, t: .75, cost: .28, reach: 1.8, dmg: 22, kind: 'culata', cone: .55, push: 3.0 },
    empujon: { w: .1, h: .17, t: .55, cost: .18, reach: 1.7, dmg: 0, kind: 'empujon', cone: .6, push: 3.4 },
    remate: { w: .35, h: .5, t: .9, cost: .3, reach: 2.4, dmg: 120, kind: 'remate', cone: .5 }
  };
  MEL.act = null; MEL.stam = 1; MEL.blocking = false; MEL.fallT = 0; MEL.vm = null; MEL.showIdle = false; MEL.cooldown = 0; MEL.log = [];
  var vm = null, vmRf = null, vmT = 0, vmOn = false, knockV = { x: 0, z: 0 }, camRoll = 0, camDrop = 0, pitchKick = 0;
  function buildVM() {
    if (vm) return; var u0 = U(); vm = new T3.Group(); vmRf = new T3.Group(); vm.add(vmRf);
    part(vmRf, function (q) {
      u0.box(q, .05, .09, .46, K.st0 && 0x5a3a22, 0, -.03, .22, .06); u0.box(q, .05, .06, .24, 0x2a2c30, 0, 0, -.1); u0.box(q, .045, .045, .36, 0x5a3a22, 0, 0, -.38); u0.cyl(q, .011, .011, .5, 0x2a2c30, 0, .015, -.62, 1.5708, 0, 0, 6);
      u0.box(q, .03, .03, .2, 0x2a2c30, 0, .0, -.76); u0.box(q, .016, .028, .48, 0xc4cacc, 0, -.03, -1.0); u0.box(q, .006, .02, .1, 0xe8eceb, 0, -.03, -1.22);   /* bayoneta larga */
      u0.box(q, .1, .1, .1, 0x2a1e14, .0, -.07, .02); u0.box(q, .09, .09, .08, 0x2a1e14, 0, -.06, -.4);   /* manos con guantes */
      u0.box(q, .11, .1, .6, 0x3e4a48, .07, -.2, .35, .35, 0, 0); u0.box(q, .1, .1, .6, 0x3e4a48, -.04, -.2, -.1, .45, 0, 0);   /* antebrazos de la guerrera */
      u0.box(q, .1, .03, .1, 0x3a2616, .07, -.19, .12);
    });
    vm.visible = false; vm.rotation.order = 'YXZ'; if (!cam.parent) scene.add(cam); cam.add(vm);
  }
  function ez(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  /* pose del fusil en primera persona, por acción y tiempo normalizado */
  function vmPose(n, q, a) {
    var P = { x: .2, y: -.26, z: -.42, rx: .12, ry: .14, rz: 0 };   /* guardia a la cadera */
    if (!a) return P; var w = a.w / a.t, h = a.h / a.t;
    var wd = ez(q / w), th = q > w ? ez((q - w) / (h - w)) : 0, rc = q > h ? ez((q - h) / (1 - h)) : 0;
    if (n === 'estocada') { P.x = lerp(P.x, .1, wd); P.z = lerp(P.z, -.05, wd) + (-.55) * th * (1 - rc); P.y = lerp(P.y, -.2, wd) + th * .06 * (1 - rc); P.rx = lerp(P.rx, .02, wd) * (1 - rc * .3); P.ry = lerp(P.ry, .02, wd); P.z = lerp(P.z, -.42, rc); }
    else if (n === 'culatazo') { P.rx = lerp(.12, 1.0, wd) - th * 1.0 + rc * .8 * (1 - rc * 0); P.ry = lerp(.14, -.9, wd) + th * 1.9; P.rx = lerp(.12, .9, wd) * (1 - th) + th * .1; P.ry = lerp(.14, -1.0, wd) + th * 1.6 - rc * .76; P.x = lerp(.2, .12, wd) - th * .1; P.z = lerp(-.42, -.2, wd) - th * .2 + rc * .2; P.rx = lerp(P.rx, .12, rc); P.ry = lerp(P.ry, .14, rc); }
    else if (n === 'empujon') { P.rz = lerp(0, 1.5, wd) * (1 - rc); P.ry = lerp(.14, 0, wd); P.x = lerp(.2, .0, wd); P.z = lerp(-.42, -.3, wd) - th * .35 * (1 - rc); P.y = lerp(-.26, -.12, wd); P.rx = lerp(.12, 0, wd); P.rz = lerp(P.rz, 0, rc); }
    else if (n === 'remate') { P.rx = lerp(.12, -.4, wd) + th * -.5 * (1 - rc); P.ry = .05; P.y = lerp(-.26, .05, wd) - th * .38 * (1 - rc); P.z = lerp(-.42, -.2, wd) - th * .3 * (1 - rc); P.x = lerp(.2, .06, wd); P.rx = lerp(-.4, -1.2, th) * (1 - rc) + .12 * rc; P.rz = 0; }
    else if (n === 'bloqueo') { var b = ez(q); P.rz = lerp(0, 1.1, b); P.rx = lerp(.12, .15, b); P.ry = lerp(.14, 0, b); P.x = lerp(.2, -.02, b); P.y = lerp(-.26, -.06, b); P.z = lerp(-.42, -.36, b); }
    return P;
  }
  function engineVM() { try { return level === 22 && typeof VM13 !== 'undefined' && VM13.on && VM13.scene && typeof VM32 !== 'undefined' && VM32.built && !VM32.err; } catch (e) { return false; } }
  function startAct(n) {
    if (!playing || MEL.fallT > 0 || MEL.act) return false; var d = ACT[n]; if (!d) return false;
    if (MEL.stam < d.cost * .6) { U().snd(120, .2, 'sine', .04); try { say && say('Sin aliento...', 1); } catch (e) { } return false; }
    buildVM(); MEL.act = { n: n, d: d, t: 0, did: false }; MEL.stam = Math.max(0, MEL.stam - d.cost);
    try { if (P.rel > 0) { P.rel = 0; P.reloading = null; } P.cd = Math.max(P.cd, d.t); } catch (e) { }
    /* con la primera persona del motor activa, la acción la anima su fusil con bayoneta (BY: estocada 's' y culatazo 'c');
       P.bhit = true para que bayHit del motor no aplique daño: el daño lo resuelve este módulo contra las criaturas */
    if (engineVM()) { try { P.bs = (n === 'estocada' || n === 'remate') ? 0 : 1; P.bt = 0; P.bhit = true; P.bq = false; P.swFace = Math.atan2(-Math.sin(yaw), -Math.cos(yaw)); } catch (e) { } }
    U().snd(n === 'empujon' ? 160 : 260, .15, 'sawtooth', .04); KD.hear(U().pl().x, U().pl().z, n === 'estocada' ? .25 : .45, 'mel'); return true;
  }
  MEL.stab = function () { var t = findIncap(); if (t) return startAct('remate'); return startAct('estocada'); };
  MEL.butt = function () { return startAct('culatazo'); };
  MEL.shove = function () { return startAct('empujon'); };
  MEL.remate = function () { return startAct('remate'); };
  MEL.guard = function (on) { MEL.blocking = !!on && MEL.fallT <= 0 && !MEL.act; if (on) buildVM(); };
  function findIncap() {
    var p = U().pl(), fx = -Math.sin(U().yaw()), fz = -Math.cos(U().yaw());
    for (var i = 0; i < FOE.list.length; i++) { var f = FOE.list[i]; if (!f.incap || f.dead) continue; var dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz); if (d < 2.6 && (dx * fx + dz * fz) / (d || 1) > .3) return f; } return null;
  }
  function actHit(a) {
    var d = a.d, p = U().pl(), dv = new T3.Vector3(); cam.getWorldDirection(dv); var ox = cam.position.x, oy = cam.position.y - .05, oz = cam.position.z, hits = 0, any = false, bump = false;
    var res = null; var offs = [[0, 0], [.12, 0], [-.12, 0], [0, -.15]];
    if (d.kind === 'remate') { var t = findIncap(); if (t) { res = FOE.damage(t, { k: 'junta', mul: 1, n: 'remate' }, d.dmg, 'remate', 'player', null, { x: t.x, y: t.y + t.heightAim * .5, z: t.z }); hits++; U().burst(t.x, t.y + .8, t.z, 0xaa2020, 8, .4, 4); U().snd(180, .2, 'sawtooth', .08); } }
    else {
      var right = new T3.Vector3().crossVectors(dv, new T3.Vector3(0, 1, 0)).normalize();
      for (var i = 0; i < offs.length && !res; i++) {
        var dx = dv.x + right.x * offs[i][0], dy = dv.y + offs[i][1], dz = dv.z + right.z * offs[i][0], l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
        var h = FOE.ray(ox, oy, oz, dx, dy, dz, d.reach); if (h && U().los(ox, oy, oz, h.x, h.y, h.z)) res = h;
      }
      if (res) {
        var f = res.f, out = FOE.damage(f, res.zone, d.dmg, d.kind, 'player', { x: dv.x, y: dv.y, z: dv.z }, res); hits++;
        if (out.rebota && d.kind === 'bayoneta') { bump = true; MEL.recoilT = .3; try { shake = Math.max(shake, .5); } catch (e) { } U().snd(1100, .12, 'square', .06); }
        if (d.push && !f.dead) shove(f, f.x - p.x, f.z - p.z, d.push);
        if (d.kind === 'culata' || d.kind === 'empujon') { if (f.type === 'vigia' || f.type === 'mariscal' || f.type === 'drakhar') { knockV.x = -dv.x * 2.2; knockV.z = -dv.z * 2.2; } stagger(f, d.kind === 'empujon' ? .9 : .6); }
        if (!bump) { try { shake = Math.max(shake, .4); } catch (e) { } U().snd(d.kind === 'culata' ? 90 : 200, .1, 'square', .08); }
      } else {
        /* sin rayo: asistencia por cono a corta distancia, sin atravesar paredes */
        var bf = null, bd = 99; FOE.list.forEach(function (f2) { if (f2.dead) return; var ex = f2.x - p.x, ez2 = f2.z - p.z, dd = Math.hypot(ex, ez2) - f2.r; if (dd > d.reach || dd > bd) return; var cs = (ex * dv.x + ez2 * dv.z) / (Math.hypot(ex, ez2) * Math.hypot(dv.x, dv.z) || 1); if (cs < d.cone) return; if (!U().los(ox, oy, oz, f2.x, f2.y + 1.0, f2.z)) return; bd = dd; bf = f2; });
        if (bf) { var zs = bf.zones.filter(function (z) { return z.k === 'cuerpo' || z.k === 'placa' || z.k === 'cabeza'; }); var zz = zs[(R() * zs.length) | 0] || bf.zones[0]; var o2 = FOE.damage(bf, zz, d.dmg, d.kind, 'player', null, { x: bf.x, y: bf.y + 1, z: bf.z }); hits++; if (d.push && !bf.dead) shove(bf, bf.x - p.x, bf.z - p.z, d.push); if (o2.rebota) { bump = true; MEL.recoilT = .3; U().snd(1100, .12, 'square', .06); } stagger(bf, d.kind === 'empujon' ? .9 : .5); }
        else { /* ¿pared delante? */ if (!U().walk(p.x - dv.x * 0 + dv.x * d.reach, p.z + dv.z * d.reach, .2)) { U().burst(ox + dv.x * d.reach, oy, oz + dv.z * d.reach, 0xbbb090, 4, .2, 3); U().snd(900, .08, 'square', .04); MEL.recoilT = .15; } }
      }
    }
    MEL.log.push({ act: a.n, hits: hits, bump: bump, t: now }); if (MEL.log.length > 20) MEL.log.shift();
    emit('mel:hit', { act: a.n, hits: hits, bump: bump }); return hits;
  }
  MEL.hurtPlayer = function (d, f, kind, knock, fall, dx, dz) {
    try {
      if (typeof P === 'undefined') return false; if (P.roll > 0) return false; if (P.inv > 0) return false; if (typeof playing !== 'undefined' && !playing) return false;
      var fy = Math.atan2(dx || 0, dz || 0), view = U().yaw(), fwd = Math.atan2(-Math.sin(view), -Math.cos(view)), front = Math.abs(U().angd(fwd, fy + Math.PI)) < 1.6;   /* el golpe viene de frente */
      var blocked = MEL.blocking && front && MEL.fallT <= 0;
      if (blocked) {
        var parry = MEL.blockT < .28; d *= parry ? .1 : .35; knock *= parry ? .3 : .5; fall = false; MEL.stam = Math.max(0, MEL.stam - (parry ? .1 : .3)); U().snd(700, .12, 'square', .07); U().burst(cam.position.x - Math.sin(view) * 1, cam.position.y - .2, cam.position.z - Math.cos(view), 0xffd070, 4, .2, 3);
        if (parry && f && f.stag !== undefined) stagger(f, .7); if (MEL.stam <= 0) { fall = true; MEL.blocking = false; }
      }
      hitP(d);
      var l = Math.hypot(dx || 0, dz || 0) || 1; knockV.x += (dx || 0) / l * knock; knockV.z += (dz || 0) / l * knock; pitchKick = .1 + knock * .015;
      if (fall) MEL.fall(1.4 + Math.min(.6, knock * .06));
      return true;
    } catch (e) { return false; }
  };
  MEL.fall = function (dur) { if (MEL.fallT > 0) return; MEL.fallT = MEL.fallDur = dur; MEL.act = null; MEL.blocking = false; try { P.rel = 0; P.reloading = null; shake = Math.max(shake, 1.2); } catch (e) { } U().snd(80, .3, 'sine', .1); };
  MEL.tick = function (dt) {
    if (!vm && !FOE.list.length) return; buildVM(); var p = U().pl(), a = MEL.act, fpvOn = false; try { fpvOn = !!fpv; } catch (e) { }
    MEL.blockT = (MEL.blockT || 0) + (MEL.blocking ? dt : -MEL.blockT);
    if (MEL.cooldown > 0) MEL.cooldown -= dt;
    MEL.stam = Math.min(1, MEL.stam + dt * (a || MEL.blocking ? 0 : .45));
    if (MEL.recoilT > 0) MEL.recoilT -= dt;
    /* empuje por retroceso */
    var kv = Math.hypot(knockV.x, knockV.z);
    if (kv > .05) { var nx = p.x + knockV.x * dt * 2.4, nz = p.z + knockV.z * dt * 2.4; if (U().walk(nx, nz, .45)) { p.x = nx; p.z = nz; try { P.mvx = (P.mvx || 0) * .3; P.mvz = (P.mvz || 0) * .3; } catch (e) { } } else { knockV.x = knockV.z = 0; } knockV.x *= Math.pow(.02, dt); knockV.z *= Math.pow(.02, dt); }
    if (a) {
      a.t += dt; if (!a.did && a.t >= a.d.h) { a.did = true; if (a.n === 'estocada') { var dv = new T3.Vector3(); cam.getWorldDirection(dv); var lx = p.x + dv.x * .45, lz = p.z + dv.z * .45; if (U().walk(lx, lz, .45)) { p.x = lx; p.z = lz; cam.position.x = lx; cam.position.z = lz; } } actHit(a); }
      if (a.t >= a.d.t) { MEL.act = null; if (MEL.blockHeld) MEL.guard(true); }
    }
    if (MEL.fallT > 0) { MEL.fallT -= dt; if (MEL.fallT <= 0) { MEL.fallT = 0; } }
    /* vista en primera persona */
    var eng = engineVM();
    var show = !eng && (a || MEL.blocking || MEL.showIdle) && fpvOn && MEL.fallT <= 0; vm.visible = !!show; vmOn = !!show;
    try { if (typeof VM13 !== 'undefined' && VM13.scene) VM13.scene.visible = eng ? MEL.fallT <= 0 : !(show && (a || MEL.blocking)); } catch (e) { }
    if (eng && MEL.blocking && VM13.scene) { try { var Rv = typeof vmCur13 === 'function' ? vmCur13() : null; if (Rv && Rv.root) { Rv.root.rotation.z += .9; Rv.root.position.x -= .12; Rv.root.position.y += .08; } } catch (e) { } }
    if (show) {
      var n = a ? a.n : MEL.blocking ? 'bloqueo' : null, q = a ? a.t / a.d.t : MEL.blocking ? Math.min(1, MEL.blockT / .15) : 0, ps = vmPose(n, q, a ? a.d : null);
      vmRf.position.set(ps.x + (MEL.recoilT > 0 ? Math.sin(now * 80) * .01 : 0), ps.y, ps.z); vmRf.rotation.set(ps.rx, ps.ry, ps.rz);
    }
    /* tercera persona: el brazo del modelo ejecuta la acción */
    if (!fpvOn && a) { try { var u = P.g.userData, q2 = a.t / a.d.t, th = q2 > a.d.w / a.d.t && q2 < .75 ? 1 : 0; u.aR.rotation.x = -1.3 - th * .3; u.eR.rotation.x = -.5 + th * .4; u.aL.rotation.x = -1.4; u.eL.rotation.x = -.8; } catch (e) { } }
    /* cámara: caída, balanceo y golpe de cabeza (se aplica tras el cálculo del motor) */
    var tgtDrop = 0, tgtRoll = 0;
    if (MEL.fallT > 0) { var fq = 1 - MEL.fallT / MEL.fallDur; tgtDrop = fq < .18 ? ez(fq / .18) : fq > .72 ? 1 - ez((fq - .72) / .28) : 1; tgtRoll = tgtDrop * .55; }
    camDrop += (tgtDrop * (fpvOn ? 1.0 : .5) - camDrop) * Math.min(1, dt * 14); camRoll += (tgtRoll - camRoll) * Math.min(1, dt * 12);
    if (camDrop > .01 && fpvOn) { cam.position.y -= camDrop; cam.rotateZ(camRoll); }
    if (pitchKick > 0) { try { pitch = Math.max(-1.2, Math.min(1.1, pitch + pitchKick)); } catch (e) { } pitchKick = 0; }
    if (MEL.fallT > 0) { try { if (typeof keys !== 'undefined') { keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; } if (typeof tm !== 'undefined') { tm.x = 0; tm.y = 0; } P.mvx = 0; P.mvz = 0; } catch (e) { } }
  };

  /* ------------------------------------------------------------------ enganches con el motor */
  var hooked = false;
  function hookEngine() {
    if (hooked) return; hooked = true;
    /* balas del jugador: el motor llama v9Hit(b) por bala y fotograma; se prueba el segmento recorrido contra las zonas */
    try {
      var _v9 = v9Hit;
      v9Hit = function (b) {
        try {
          if (FOE.list.length && !b.by) {
            var pos = b.m.position, pr = b._kdp; if (!pr) pr = b._kdp = new T3.Vector3().copy(pos).addScaledVector(b.v, -lastDt * 1.2);
            var dx = pos.x - pr.x, dy = pos.y - pr.y, dz = pos.z - pr.z, l = Math.hypot(dx, dy, dz);
            if (l > .001) {
              var h = FOE.hitscan(pr.x, pr.y, pr.z, dx / l, dy / l, dz / l, l + .4, b.dmg, { kind: 'bala', by: 'player' });
              if (h) { var cr = document.getElementById('cr'); if (cr) { cr.classList.add(h.rebota ? 'hit' : 'head'); setTimeout(function () { cr.classList.remove('hit', 'head'); }, 120); } return true; }
            }
            pr.copy(pos);
          }
        } catch (e) { if (!FOE._e1) { FOE._e1 = 1; console.error('KD v9Hit', e); } }
        return _v9(b);
      };
    } catch (e) { console.warn('KD: sin v9Hit', e); }
    try {   /* disparo del jugador: ruido, interrumpe el cuerpo a cuerpo y avisa a la escuadra */
      var _fire = fire;
      fire = function () {
        if (MEL.act || MEL.fallT > 0 || MEL.blocking) return; var m0 = P.weapons[P.cur] ? P.weapons[P.cur].mag : 0, c0 = P.cd;
        var r = _fire.apply(this, arguments); var m1 = P.weapons[P.cur] ? P.weapons[P.cur].mag : 0;
        if (m1 < m0) { var pl = U().pl(); KD.hear(pl.x, pl.z, 1.0, 'jugador'); if (KD.SQ && KD.SQ.noteShot) KD.SQ.noteShot(); }
        return r;
      };
    } catch (e) { }
    try { var _rl = reload; reload = function () { if (MEL.act || MEL.fallT > 0) return; var r0 = P.rel; var r = _rl.apply(this, arguments); if (P.rel > r0) { var pl = U().pl(); KD.hear(pl.x, pl.z, .45, 'recarga'); } return r; }; } catch (e) { }
    try { var _hp = hitP; hitP = function (d) { try { if (P.rel > 0 && P.reloading) { P.rel = 0; P.reloading = null; U().snd(200, .1, 'square', .05); } MEL.blocking = MEL.blocking && false; } catch (e) { } return _hp.apply(this, arguments); }; } catch (e) { }
    try { var _boom = boom; boom = function (pos) { try { KD.hear(pos.x, pos.z, 1.6, 'granada'); FOE.blast(pos.x, pos.y, pos.z, 7.5, 130, 'player'); } catch (e) { } return _boom.apply(this, arguments); }; } catch (e) { }
    try { var _melee = melee; melee = function () { if (KD.active && typeof level !== 'undefined' && FOE.melee !== false) return MEL.stab(); return _melee.apply(this, arguments); }; } catch (e) { }
    try { var _pm = window.pMove; window.pMove = function (sp, run, moving, dt) { if (_pm) sp = _pm.apply(this, arguments); if (MEL.fallT > 0) return 0; if (MEL.act) sp *= .3; else if (MEL.blocking) sp *= .6; return sp; }; } catch (e) { }
  }
  /* teclado y botones táctiles del cuerpo a cuerpo */
  addEventListener('keydown', function (e) {
    if (!KD.active || typeof playing === 'undefined' || !playing) return;
    if (e.code === 'KeyH') MEL.butt(); else if (e.code === 'KeyJ') MEL.shove(); else if (e.code === 'KeyK') { MEL.blockHeld = true; MEL.guard(true); }
  });
  addEventListener('keyup', function (e) { if (e.code === 'KeyK') { MEL.blockHeld = false; MEL.guard(false); } });
  function addMelBtns() {
    var tc = document.getElementById('tc'); if (!tc || MEL._btns) return; MEL._btns = [];
    [['CUL', 178, 24, function () { MEL.butt(); }], ['EMP', 230, 24, function () { MEL.shove(); }], ['BLQ', 282, 24, null]].forEach(function (d) {
      var b = document.createElement('div'); b.className = 't kdb'; b.textContent = d[0]; b.style.left = d[1] + 'px'; b.style.bottom = d[2] + 'px'; b.style.display = KD.active ? 'flex' : 'none';
      if (d[3]) { b.addEventListener('touchstart', function (e) { d[3](); e.preventDefault(); e.stopPropagation(); }, { passive: false }); b.addEventListener('click', d[3]); }
      else { b.addEventListener('touchstart', function (e) { MEL.blockHeld = true; MEL.guard(true); e.preventDefault(); e.stopPropagation(); }, { passive: false }); b.addEventListener('touchend', function () { MEL.blockHeld = false; MEL.guard(false); }); b.addEventListener('touchcancel', function () { MEL.blockHeld = false; MEL.guard(false); }); }
      tc.appendChild(b); MEL._btns.push(b);
    });
    var st = document.createElement('style'); st.textContent = '.kdb{position:absolute;width:44px;height:44px;border-radius:12px;font-size:11px;color:#f0d890}'; document.head.appendChild(st);
  }
  setInterval(function () { if (KD.active) { addMelBtns(); if (MEL._btns) MEL._btns.forEach(function (b) { b.style.display = 'flex'; }); } }, 800);
})();
