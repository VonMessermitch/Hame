/* ============================================================================
   ANIMSOLD · animación procedural del soldado de infantería (fusil de cerrojo) sobre el esqueleto de mkSoldier.
   Pensado para el soldado procedural (recursos/personajes/soldado_proc.js, con tobillo y punta an1..to2), sirve
   también para cualquier mkSoldier (sin tobillo el pie sigue a la tibia).

   Cómo trabaja
   - Una pose es un vector plano (Float32Array) de parámetros de alto nivel: cadera (posición y giro), pecho,
     cabeza, fusil (en el espacio del pecho o al hombro apuntando), objetivo y palma de cada mano, polos de
     codos y rodillas, tobillos con giro del pie y de la punta. Mezclar estados = interpolar vectores.
   - Un resolvedor convierte la pose en huesos: IK analítica de dos huesos en brazos y piernas (codo y rodilla
     en bisagra, como el motor: rodilla +x, codo -x), mano orientada por el antebrazo con la palma hacia el
     arma, pie apoyado con tobillo y punta, cabeza que lleva el ojo derecho a la línea de mira.
   - El fusil (hijo de mR, empuñadura en el origen, boca -y, miras +z) se coloca donde dice la pose y las
     manos van a él: así la mano derecha puede soltar la empuñadura para el cerrojo o el peine sin que el arma
     se caiga ni atraviese la cara.
   - Marcha con pies anclados: en coordenadas del soldado el pie de apoyo retrocede exactamente a la velocidad
     del cuerpo (en el mundo queda quieto), con talón, planta y despegue de punta.
   - Variación por soldado (semilla): cadencia, respiración, ritmo del cambio de peso, mirada, postura.
   Rendimiento: sin asignaciones por cuadro (temporales preasignados), ~17 huesos por soldado.

   API window.ANIMSOLD
     ANIMSOLD.preparar(sold, {semilla, arma})        estado propio en sold.userData.animsold (lo hace solo)
     ANIMSOLD.poner(sold, estado, t, o)              pose del estado en el segundo t (sin mezcla)
     ANIMSOLD.actualizar(sold, estado, dt, o)        avanza el tiempo y mezcla suave al cambiar de estado
         o: {vel (unidades del mundo/s, marcha), pitch (rad, apuntar arriba/abajo), yaw, mezcla (s)}
     ANIMSOLD.soltar(sold)                           devuelve el arma a su lugar en la mano
     ANIMSOLD.duracion(estado)                       duración de los clips de una vez (0 = en bucle)
     ANIMSOLD.ESTADOS                                idle apuntar cerrojo recarga caminar trotar agachado
                                                     avance_agachado cuerpo_a_tierra tumbado tumbado_quieto arrastre
   Nada de esto está conectado a los niveles todavía.
   ============================================================================ */
(function (g) {
  'use strict';
  var T = g.THREE; if (!T || g.ANIMSOLD) return;
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, min = Math.min, max = Math.max, abs = Math.abs;
  var A = g.ANIMSOLD = { v: 1, on: true, MEZCLA: .28, stats: { n: 0, ms: 0, ojo: 0, alcance: 0 } };

  /* ---------------- esquema de la pose ---------------- */
  var SCH = [['pel', 3], ['pelR', 3], ['ch', 3], ['hd', 3], ['look', 1],
    ['g', 3], ['gd', 3], ['gu', 3], ['aim', 1], ['but', 3], ['ap', 1], ['ayw', 1], ['cant', 1],
    ['rw', 1], ['rp', 3], ['rn', 3], ['rf', 3], ['rm', 3], ['rc', 1], ['rfl', 1], ['rdv', 1],
    ['lw', 1], ['lp', 3], ['ln', 3], ['lf', 3], ['lm', 3], ['lc', 1], ['lfl', 1], ['ldv', 1],
    ['re', 3], ['le', 3],
    ['f1', 3], ['f1r', 3], ['t1', 1], ['k1', 3],
    ['f2', 3], ['f2r', 3], ['t2', 1], ['k2', 3],
    ['clip', 1], ['gw', 1], ['gpw', 1], ['rfw', 1], ['lfw', 1]];
  var O = {}, N = 0; SCH.forEach(function (s) { O[s[0]] = N; N += s[1]; });
  A.O = O; A.N = N;
  function pose(o, base) { var P = new Float32Array(N); if (base) P.set(base); for (var k in o) { var i = O[k]; if (i == null) continue; var v = o[k]; if (typeof v === 'number') P[i] = v; else for (var j = 0; j < v.length; j++) P[i + j] = v[j]; } return P; }
  function ext(base, o) { return pose(o, base); }

  /* puntos del fusil en coordenadas de su malla (V98 GLB de armas_3p, antes de escalar): empuñadura, guardamanos,
     cerrojo cerrado / levantado / atrás, recámara, cantonera, línea de mira (z) */
  var RP = { grip: [0, 0, .015], fore: [0, -.5, .0], bolt: [-.125, -.215, .015], boltU: [-.085, -.215, .085], boltB: [-.085, -.095, .085], rec: [0, -.14, .095], butt: [0, .4, -.065], mira: .08 };
  A.RP = RP;

  /* ---------------- poses base ----------------
     coordenadas del soldado: y arriba, z adelante, x a su izquierda (la derecha del soldado es -x).
     pecho: origen en la base del pecho (y ,95 de pie); hombro derecho en (-.15, .35, 0). */
  var DEF = pose({
    pel: [0, .79, 0], pelR: [.03, 0, 0], ch: [.02, 0, 0], hd: [0, 0, 0], look: 0,
    g: [-.11, .0, .2], gd: [.5, .82, .3], gu: [.2, .1, -1], aim: 0, but: [-.095, .325, .1], ap: 0, ayw: 0, cant: 0,
    rw: 1, rp: RP.grip, rn: [1, -.4, .35], rf: [-.2, -.05, .1], rm: [1, 0, 0], rc: .05, rfl: .4, rdv: .5,
    lw: 1, lp: RP.fore, ln: [-.15, 0, 1], lf: [.2, -.05, .1], lm: [-1, 0, 0], lc: .055, lfl: .5, ldv: 0,
    re: [-.8, -.6, -.3], le: [.6, -.8, -.1],
    f1: [-.1, .07, -.01], f1r: [0, -.08, 0], t1: 0, k1: [-.1, 0, 1],
    f2: [.1, .07, .02], f2r: [0, .08, 0], t2: 0, k2: [.1, 0, 1], clip: 0
  });
  /* port arms: fusil cruzado delante del cuerpo, boca arriba a la izquierda, mano derecha en la garganta de la culata */
  var PORTE = DEF;
  /* reposo del idle: el mismo cruce pero más bajo y suelto */
  var REPOSO = ext(DEF, { g: [-.1, -.08, .19], gd: [.42, .86, .26], ch: [.0, 0, 0], pelR: [.0, 0, 0], re: [-.7, -.7, -.2] });
  /* apuntado de pie: perfil a la derecha, pie izquierdo adelante, culata en el hueco del hombro, mejilla en la culata */
  var APUNTA = ext(DEF, {
    pel: [0, .775, .0], pelR: [.06, -.62, 0], ch: [.12, -.22, .02], hd: [.3, .7, .22], look: 1,
    aim: 1, but: [-.085, .385, .1],
    rp: RP.grip, rn: [1, -.1, .35], re: [-1, -.35, -.25],
    lp: [0, -.5, -.005], ln: [-.15, 0, 1], le: [.35, -1, .25], lc: .05,
    f1: [-.11, .07, -.17], f1r: [0, -.95, 0], k1: [-.75, 0, .7],
    f2: [.13, .07, .16], f2r: [0, -.35, 0], k2: [-.2, 0, 1]
  });
  /* agachado (de cuclillas sobre la punta del pie derecho), fusil listo hacia adelante y abajo */
  var AGACHA = ext(DEF, {
    pel: [0, .5, -.02], pelR: [.32, -.25, 0], ch: [.22, -.05, 0], hd: [-.42, .25, 0],
    g: [-.1, .02, .26], gd: [.18, .25, 1], gu: [0, 1, -.2], rn: [1, 0, .3], re: [-1, -.5, -.3],
    lp: [0, -.55, 0], ln: [-.1, 0, 1], le: [.4, -1, .1],
    f1: [-.13, .13, -.24], f1r: [.72, -.3, 0], t1: -.72, k1: [-.25, -.35, 1],
    f2: [.12, .07, .24], f2r: [0, -.05, 0], k2: [.2, 0, 1]
  });
  /* tumbado apuntando: sobre los codos, culata al hombro, piernas abiertas con los pies volcados hacia afuera */
  var TUMBA = ext(DEF, {
    gw: 1, gpw: 1, g: [-.12, .16, .62], gd: [.06, .03, 1], gu: [0, 1, 0],
    pel: [0, .165, -.05], pelR: [1.5, -.1, .05], ch: [-.3, .08, 0], hd: [-.75, .1, .1], look: 1,
    aim: 1, ap: .02, but: [-.09, .33, .1],
    rn: [1, -.2, .3], re: [-.5, -1, -.1], lp: [0, -.44, -.005], ln: [-.2, 0, 1], le: [.15, -1, .25],
    f1: [-.23, .14, -.79], f1r: [1.45, -.5, -.9], t1: -.6, k1: [-.8, -1, -.1],
    f2: [.21, .14, -.8], f2r: [1.45, .45, .9], t2: -.6, k2: [.8, -1, -.1]
  });
  /* tumbado quieto: cabeza más baja, fusil apoyado delante sin hombrear */
  var TUMBA_Q = ext(TUMBA, {
    look: 0, aim: 0, hd: [-.5, .2, .05], ch: [-.18, .05, 0],
    g: [-.13, .16, .58], gd: [.12, .02, 1], gu: [0, 1, 0], re: [-.9, -1, .1], le: [.3, -1, .2],
    lp: [0, -.42, -.005], ln: [-.2, 0, 1]
  });
  A.POSES = { DEF: DEF, REPOSO: REPOSO, APUNTA: APUNTA, AGACHA: AGACHA, TUMBA: TUMBA, TUMBA_Q: TUMBA_Q };

  /* ---------------- clips por claves ----------------
     cada clave: [t, cambios]; hereda de la anterior. Interpolación cardinal (tensión ,5) para que el movimiento
     no se detenga en cada clave. */
  function clip(base, keys, sig) {
    var K = [], prev = base;
    keys.forEach(function (k) { var P = ext(prev, k[1]); K.push({ t: k[0], P: P }); prev = P; });
    return { K: K, dur: K[K.length - 1].t, sig: sig };
  }
  /* cerrojo después del disparo: retroceso, mano al cerrojo (arriba, atrás, adelante, abajo), a la empuñadura */
  var AP = APUNTA, RGRIP = RP.grip;
  var C_CERROJO = clip(AP, [
    [0, {}],
    [.07, { ap: .1, but: [-.08, .335, .085], ch: [.08, -.18, .02], hd: [.06, .62, .1] }],
    [.2, { ap: .02, but: [-.085, .33, .1], ch: [.12, -.18, .02], hd: [.12, .62, .12] }],
    [.32, { rp: RP.bolt, rn: [.6, -.2, -.6], rc: .07, re: [-1, -.55, -.1], cant: .12, ap: -.03 }],
    [.42, { rp: RP.boltU, rn: [.4, 0, -.9], rc: .06 }],
    [.56, { rp: RP.boltB, rn: [.4, .1, -.9], rc: .06, re: [-1, -.4, -.35] }],
    [.7, { rp: RP.boltU, rn: [.4, 0, -.9], rc: .06 }],
    [.8, { rp: RP.bolt, rn: [.6, -.2, -.6], rc: .07 }],
    [.95, { rp: RGRIP, rn: AP.subarray(O.rn, O.rn + 3), rc: .045, re: AP.subarray(O.re, O.re + 3), cant: 0, ap: 0 }],
    [1.15, {}]
  ], 'apuntar');
  /* recarga con peine: baja el fusil al pecho, abre el cerrojo, saca el peine de la cartuchera, lo calza, empuja
     los cartuchos con el pulgar (dos veces), tira el peine, cierra y vuelve a apuntar */
  var REC_G = { aim: 0, look: 0, g: [-.05, .2, .29], gd: [.35, .62, 1], gu: [-.55, .7, .1], hd: [.5, .3, .05], ch: [.14, -.12, 0], le: [.6, -1, .3], lp: [0, -.55, 0], ln: [-.5, 0, 1] };
  var POUCH = [-.075, .005, .16];
  var C_RECARGA = clip(AP, [
    [0, {}],
    [.4, REC_G],
    [.6, { rp: RP.bolt, rn: [.6, -.2, -.6], rc: .07, re: [-1, -.6, -.1] }],
    [.72, { rp: RP.boltU, rn: [.5, 0, -.8] }],
    [.9, { rp: RP.boltB, rn: [.5, .1, -.8] }],
    [1.25, { rw: 0, rf: [-.13, .05, .2], rm: [.3, 0, -1], rc: .06, re: [-1, -.4, -.2] }],
    [1.5, { rf: [POUCH[0], POUCH[1] + .03, POUCH[2] + .02], rm: [0, -.3, -1], hd: [.6, .2, .05] }],
    [1.62, { rf: [POUCH[0], POUCH[1] - .01, POUCH[2] + .01], clip: 0 }],
    [1.72, { rf: [POUCH[0], POUCH[1] + .02, POUCH[2] + .02], clip: 1 }],
    [2.1, { rw: 1, rp: [0, -.12, .2], rn: [.7, .3, -.6], rc: .065, hd: [.65, .3, .05] }],
    [2.3, { rp: [0, -.13, .16] }],
    [2.45, { rp: [0, -.13, .11] }],
    [2.6, { rp: [0, -.13, .15] }],
    [2.78, { rp: [0, -.13, .1] }],
    [2.95, { rp: [-.05, -.13, .2], clip: 1 }],
    [3.05, { rp: [-.18, -.08, .3], clip: 0 }],
    [3.25, { rp: RP.boltB, rn: [.5, .1, -.8], rc: .07 }],
    [3.42, { rp: RP.boltU }],
    [3.55, { rp: RP.bolt, rn: [.6, -.2, -.6] }],
    [3.8, { rp: RGRIP, rn: AP.subarray(O.rn, O.rn + 3), rc: .045, re: AP.subarray(O.re, O.re + 3) }],
    [4.25, { aim: 1, look: 1, hd: AP.subarray(O.hd, O.hd + 3), ch: AP.subarray(O.ch, O.ch + 3), le: AP.subarray(O.le, O.le + 3), lp: AP.subarray(O.lp, O.lp + 3), ln: AP.subarray(O.ln, O.ln + 3) }],
    [4.45, {}]
  ], 'apuntar');
  /* cuerpo a tierra: paso adelante, rodilla derecha al suelo, las dos rodillas, mano izquierda y fusil adelante,
     caída sobre el antebrazo, piernas atrás, apuntar */
  var C_TIERRA = clip(PORTE, [
    [0, {}],
    [.22, { pel: [0, .7, .06], pelR: [.2, -.1, 0], ch: [.12, 0, 0], f2: [.11, .07, .3], f2r: [0, .1, 0], k2: [.1, .2, 1], f1: [-.1, .1, -.12], f1r: [.4, -.1, 0], t1: -.4, hd: [.15, 0, 0] }],
    [.45, { pel: [0, .46, -.02], pelR: [.12, -.1, 0], ch: [.15, 0, 0], f1: [-.1, .1, -.36], f1r: [1.35, -.1, 0], t1: -1.1, k1: [-.05, -.3, 1], f2: [.11, .07, .3], k2: [.1, .1, 1], g: [-.07, .05, .26], gd: [.4, .55, 1] }],
    [.66, { pel: [0, .45, -.04], pelR: [.25, -.05, 0], ch: [.25, 0, 0], f2: [.11, .115, -.33], f2r: [1.35, .1, 0], t2: -1.1, k2: [.05, -.3, 1], g: [-.06, .1, .34], gd: [.25, .3, 1], gu: [0, 1, 0], le: [.5, -1, .3], hd: [.0, 0, 0] }],
    [.9, { pel: [0, .32, .05], pelR: [.85, -.05, 0], ch: [.15, 0, 0], gpw: 1, gw: 1, g: [-.12, .32, .52], gd: [.05, .12, 1], gu: [0, 1, 0], re: [-.7, -1, -.1], lw: 0, lfw: 1, lf: [.2, .07, .62], lm: [0, -1, .2], le: [.3, -1, .3], f1: [-.14, .12, -.55], f1r: [1.0, -.2, -.3], t1: -.9, k1: [-.4, -1, .3], f2: [.14, .12, -.55], f2r: [1.0, .2, .3], t2: -.9, k2: [.4, -1, .3], hd: [-.4, 0, 0] }],
    [1.1, { pel: [0, .17, -.03], pelR: [1.38, -.08, .04], ch: [-.2, .05, 0], hd: TUMBA_Q.subarray(O.hd, O.hd + 3), g: [-.13, .15, .6], gd: TUMBA_Q.subarray(O.gd, O.gd + 3), re: TUMBA_Q.subarray(O.re, O.re + 3), lf: [.2, .05, .66], le: [.3, -1, .3], f1: [-.2, .12, -.76], f1r: [1.2, -.4, -.7], k1: [-.7, -1, -.1], f2: [.18, .12, -.77], f2r: [1.2, .4, .7], k2: [.7, -1, -.1] }],
    [1.4, sparse(TUMBA_Q)],
    [1.85, sparse(TUMBA)]
  ], 'tumbado');
  function sparse(P) { var o = {}; SCH.forEach(function (s) { o[s[0]] = s[1] === 1 ? P[O[s[0]]] : P.subarray(O[s[0]], O[s[0]] + s[1]); }); return o; }
  var CLIPS = { cerrojo: C_CERROJO, recarga: C_RECARGA, cuerpo_a_tierra: C_TIERRA };
  A.CLIPS = CLIPS;

  function evalClip(C, t, out) {
    var K = C.K, n = K.length;
    if (t <= 0) { out.set(K[0].P); return; }
    if (t >= C.dur) { out.set(K[n - 1].P); return; }
    var i = 0; while (i < n - 2 && t > K[i + 1].t) i++;
    var k0 = K[max(0, i - 1)], k1 = K[i], k2 = K[i + 1], k3 = K[min(n - 1, i + 2)];
    var h = k2.t - k1.t, s = h > 0 ? (t - k1.t) / h : 1, s2 = s * s, s3 = s2 * s;
    var h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
    var d1 = k2.t - k0.t || 1, d2 = k3.t - k1.t || 1, a = K[0].P;
    for (var j = 0; j < N; j++) {
      var p1 = k1.P[j], p2 = k2.P[j], m1 = (p2 - k0.P[j]) / d1 * h * .5, m2 = (k3.P[j] - p1) / d2 * h * .5;
      out[j] = h00 * p1 + h10 * m1 + h01 * p2 + h11 * m2;
    }
    out[O.clip] = k1.P[O.clip] + (k2.P[O.clip] - k1.P[O.clip]) * (s > .5 ? 1 : 0);   // el peine aparece/desaparece, no se mezcla
  }

  /* ---------------- ruido y utilidades ---------------- */
  function sst(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function ruido(t, f, ph) { return sin(t * f + ph) * .6 + sin(t * f * 2.31 + ph * 1.7) * .3 + sin(t * f * 4.7 + ph * 3.1) * .1; }
  function lerpA(out, a, b, w) { for (var j = 0; j < N; j++) out[j] = a[j] + (b[j] - a[j]) * w; }
  function add3(P, k, x, y, z) { var i = O[k]; P[i] += x; P[i + 1] += y; P[i + 2] += z; }

  /* ---------------- estados ----------------
     cada uno llena P con la pose del segundo t; st.sd = variación del soldado (0..1) */
  function respirar(P, t, st, k) {
    var f = PI * 2 / (3.4 + st.sd[0] * 1.2), b = sin(t * f + st.sd[1] * 6);
    P[O.ch] -= .014 * b * k; P[O.pel + 1] += .002 * b * k; P[O.g + 1] += .006 * b * k; P[O.but + 1] += .002 * b * k;
  }
  var EST = {};
  EST.idle = function (P, t, st) {
    P.set(REPOSO); var sd = st.sd;
    respirar(P, t, st, 1);
    /* cambio de peso: cada 6-10 s pasa de una pierna a la otra; la cadera cae del lado libre y esa rodilla se afloja */
    var Tw = 6 + sd[2] * 4, w = sin(t * PI * 2 / Tw + sd[3] * 6), s = sst(w * 1.6 * .5 + .5) * 2 - 1;
    P[O.pel] += .032 * s; P[O.pelR + 2] += -.04 * s; P[O.pel + 1] -= .008 * abs(s); P[O.ch + 2] += .03 * s; P[O.hd + 2] -= .025 * s;
    P[O.f1] -= .01 + sd[4] * .03; P[O.f2] += .01 + sd[5] * .03; P[O.f2 + 2] += sd[6] * .06 - .02;
    /* mirada: lenta, con alguna mirada de costado */
    P[O.hd + 1] += .38 * ruido(t, .21, sd[7] * 6) + .25 * sst((sin(t * .13 + sd[1] * 9) - .7) * 4);
    P[O.hd] += .06 * ruido(t, .17, sd[0] * 5) - .03;
    /* acomodar el fusil: cada 9-14 s levanta el fusil, corre la mano izquierda y lo vuelve a asentar */
    var Ta = 9 + sd[6] * 5, ta = (t + sd[2] * 7) % Ta, b = ta < 1.7 ? sin(ta / 1.7 * PI) : 0, b2 = ta < 1.7 ? sin(ta / 1.7 * PI * 2) : 0;
    if (b > 0) {
      add3(P, 'g', .01 * b, .06 * b, .03 * b); add3(P, 'gd', -.08 * b2, .0, .12 * b);
      P[O.lp + 1] += .14 * max(0, b2); P[O.lw] -= .0; P[O.hd] += .2 * b; P[O.hd + 1] -= .3 * b; P[O.ch] += .04 * b;
    }
  };
  EST.apuntar = function (P, t, st, o) {
    P.set(APUNTA); var sd = st.sd;
    respirar(P, t, st, .5);
    /* deriva de la puntería (pequeña) y presión del hombro */
    P[O.ap] += .006 * ruido(t, 1.3, sd[1] * 5) + (o && o.pitch || 0); P[O.ayw] += .006 * ruido(t, 1.1, sd[2] * 5) + (o && o.yaw || 0);
    P[O.f2 + 2] += sd[4] * .05 - .02; P[O.f1] -= sd[5] * .03;
  };
  /* marcha: v en unidades del soldado por segundo; los pies anclados retroceden a v durante el apoyo */
  var MARCHAS = {
    caminar: { v: 1.15, S: 1.12, beta: .6, h: .075, base: PORTE, py: .785, bob: .012, lean: .04, sw: .1 },
    trotar: { v: 2.5, S: 1.55, beta: .38, h: .17, base: null, py: .785, bob: .022, lean: .24, sw: .09, kick: 1 },
    avance_agachado: { v: .8, S: .74, beta: .64, h: .08, base: null, py: .58, bob: .012, lean: .62, sw: .13 },
    arrastre: null
  };
  var TROTE = ext(PORTE, { g: [-.1, .08, .21], gd: [.5, .85, .25], re: [-.8, -.7, -.4], le: [.6, -.9, -.2] });
  var AGMAR = ext(AGACHA, { g: [-.1, .02, .25], gd: [.2, .05, 1], gu: [0, 1, .1], pelR: [.0, 0, 0], ch: [.14, 0, 0], hd: [-.35, 0, 0] });
  MARCHAS.trotar.base = TROTE; MARCHAS.avance_agachado.base = AGMAR;
  function pie(P, k, kr, kt, ph, M, x, sd, v) {
    var b = M.beta, S = M.S, Ls = v * b * (S / M.v) * (M.v / v) , pit, z, y = 0, pvz, pvy;
    /* recorrido del pie respecto de la cadera en el apoyo: Ls = v · tiempo de apoyo */
    var per = S / v; Ls = v * b * per;
    var c = .02;
    if (ph < b) {
      var s = ph / b; z = c + Ls * (.5 - s);
      pit = s < .12 ? .28 * (1 - s / .12) : s > .62 ? -.75 * sst((s - .62) / .38) : 0;
    } else {
      var q = (ph - b) / (1 - b), e = sst(q);
      z = c + Ls * (-.5 + e); y = M.h * sin(q * PI) * (q < .5 ? 1 : .85);
      if (M.kick) { y = M.h * sin(min(1, q * 1.25) * PI) * (q < .4 ? 1 : .9); z -= .12 * sin(q * PI) * (1 - q); }   // trote: el talón sube atrás antes de ir adelante
      pit = q < .45 ? -.75 + .45 * (q / .45) : -.3 + .58 * sst((q - .45) / .55);
    }
    /* el pie gira sobre el talón (punta arriba) o sobre la bola del pie (talón arriba): el tobillo se calcula desde ese pivote */
    if (pit >= 0) { pvz = -.055; pvy = -.065; } else { pvz = .125; pvy = -.065; }
    var th = -pit, cp = cos(th), sp = sin(th);            // pit: punta arriba > 0; el giro real del hueso es Rx(-pit)
    var ay = -(pvy * cp - pvz * sp), az = -(pvy * sp + pvz * cp);
    P[O[k]] = x; P[O[k] + 1] = .005 + y + ay; P[O[k] + 2] = z + pvz + az;
    P[O[kr]] = th; P[O[kt]] = ph < b ? (pit < 0 ? pit : 0) : pit < 0 ? pit * max(0, 1 - (ph - b) / (1 - b) * 2.5) : 0;
  }
  function marcha(nom) {
    return function (P, t, st, o) {
      var M = MARCHAS[nom], sd = st.sd; P.set(M.base);
      var v = M.v * (o && o.vloc ? o.vloc / M.v : 1), S = M.S * (.95 + sd[0] * .1) * (v > M.v ? sqrt(v / M.v) : v / M.v * .5 + .5);
      var per = S / v, ph = st.fase != null && st.usaFase ? st.fase : (t / per + sd[1]) % 1;
      var p1 = ph, p2 = (ph + .5) % 1, w = M.sw;
      var MM = { beta: M.beta, S: S, h: M.h, v: v, kick: M.kick };
      pie(P, 'f1', 'f1r', 't1', p1, MM, -w, sd, v); pie(P, 'f2', 'f2r', 't2', p2, MM, w, sd, v);
      P[O.f1r + 1] = -.1; P[O.f2r + 1] = .1; P[O.k1] = -.12; P[O.k2] = .12; P[O.k1 + 1] = P[O.k2 + 1] = 0; P[O.k1 + 2] = P[O.k2 + 2] = 1;
      var a = PI * 2 * (ph - M.beta * .5);       // 0 = medio apoyo del pie derecho
      P[O.pel + 1] = M.py + M.bob * cos(2 * a) * (nom === 'trotar' ? -1 : 1); P[O.pel] = -.022 * cos(a);
      P[O.pelR] = M.lean + .02 * cos(2 * a); P[O.pelR + 1] = -.1 * sin(a) * (nom === 'trotar' ? 1.3 : 1); P[O.pelR + 2] = -.035 * cos(a);
      P[O.ch + 1] = .07 * sin(a); P[O.ch + 2] = .02 * cos(a); P[O.ch] += nom === 'trotar' ? .05 : 0;
      P[O.hd + 1] = -P[O.ch + 1] - P[O.pelR + 1] + .1 * ruido(t, .3, sd[3] * 6); P[O.hd] += -(M.lean * .7) + .02 * cos(2 * a);
      /* el fusil acompaña con un poco de retraso */
      P[O.g + 1] += M.bob * .5 * cos(2 * a - .8); P[O.g] += .008 * cos(a - .6);
      respirar(P, t, st, .6);
    };
  }
  EST.caminar = marcha('caminar'); EST.trotar = marcha('trotar'); EST.avance_agachado = marcha('avance_agachado');
  EST.agachado = function (P, t, st) {
    P.set(AGACHA); respirar(P, t, st, 1); var sd = st.sd;
    P[O.hd + 1] += .3 * ruido(t, .3, sd[7] * 6); P[O.pel] += .012 * ruido(t, .4, sd[2] * 6);
  };
  EST.tumbado = function (P, t, st, o) {
    P.set(TUMBA); respirar(P, t, st, .4); var sd = st.sd;
    P[O.ap] += .004 * ruido(t, 1.1, sd[1] * 5) + (o && o.pitch || 0) * .6; P[O.ayw] += .006 * ruido(t, .9, sd[2] * 5) + (o && o.yaw || 0) * .5;
    P[O.f1 + 2] += sd[4] * .06; P[O.f2] += sd[5] * .05;
  };
  EST.tumbado_quieto = function (P, t, st) {
    P.set(TUMBA_Q); respirar(P, t, st, .7); var sd = st.sd;
    P[O.hd + 1] += .35 * ruido(t, .25, sd[7] * 6); P[O.hd] += .1 * ruido(t, .2, sd[3] * 6);
  };
  /* arrastre bajo (codo y rodilla opuestos): la mano izquierda y la rodilla derecha avanzan juntas; lo que apoya
     en el suelo retrocede a la velocidad del cuerpo (no patina). El fusil va en la mano derecha, acostado adelante. */
  var ARRASTRE = ext(TUMBA_Q, { lw: 0, lfw: 1, lf: [.22, .045, .62], lm: [0, -1, .1], lc: .05, le: [.5, -1, .3], hd: [-.55, 0, 0] });
  function ciclo(ph, b) { return ph < b ? { s: 1, k: ph / b } : { s: 0, k: (ph - b) / (1 - b) }; }
  EST.arrastre = function (P, t, st, o) {
    P.set(ARRASTRE); var sd = st.sd, v = .32, per = 1.6 * (.95 + sd[0] * .1), ph = (t / per + sd[1]) % 1, L = v * per * .6;
    var a = ph * PI * 2, s = sin(a);
    /* mano izquierda: apoyo 60 % (retrocede L), vuelo 40 % (adelante, apenas levantada) */
    var c = ciclo(ph, .6), z = c.s ? .5 * L - L * c.k : -.5 * L + L * sst(c.k);
    P[O.lf + 2] = .66 + z; P[O.lf + 1] = .045 + (c.s ? 0 : .06 * sin(c.k * PI)); P[O.lf] = .22 + .02 * s;
    /* fusil (mano derecha) en contrafase */
    var c2 = ciclo((ph + .5) % 1, .6), z2 = c2.s ? .5 * L - L * c2.k : -.5 * L + L * sst(c2.k);
    P[O.g + 2] += z2; P[O.g + 1] += c2.s ? 0 : .04 * sin(c2.k * PI);
    /* rodilla derecha con la mano izquierda: la pierna se recoge hacia afuera y empuja */
    var r1 = c.s ? 1 - c.k : sst(c.k), r2 = c2.s ? 1 - c2.k : sst(c2.k);
    P[O.f1] = -.24 - .26 * r1; P[O.f1 + 2] = -.79 + .46 * r1; P[O.f1 + 1] = .14 + .03 * r1; P[O.k1] = -.8 - .4 * r1; P[O.k1 + 1] = -1 + .85 * r1; P[O.k1 + 2] = .1 + .3 * r1; P[O.f1r + 1] = -.5 - .6 * r1; P[O.f1r + 2] = -.9 - .5 * r1;
    P[O.f2] = .22 + .26 * r2; P[O.f2 + 2] = -.8 + .46 * r2; P[O.f2 + 1] = .14 + .03 * r2; P[O.k2] = .8 + .4 * r2; P[O.k2 + 1] = -1 + .85 * r2; P[O.k2 + 2] = .1 + .3 * r2; P[O.f2r + 1] = .45 + .6 * r2; P[O.f2r + 2] = .9 + .5 * r2;
    /* cadera y pecho ruedan un poco hacia la pierna que se recoge */
    P[O.pelR + 1] = -.08 * (r1 - r2); P[O.pelR + 2] = .12 * (r1 - r2); P[O.ch + 1] = .1 * (r2 - r1); P[O.hd + 1] = -.1 * (r2 - r1);
    P[O.pel] = .03 * (r2 - r1); respirar(P, t, st, .5);
  };
  A.ESTADOS = ['idle', 'apuntar', 'cerrojo', 'recarga', 'caminar', 'trotar', 'agachado', 'avance_agachado', 'cuerpo_a_tierra', 'tumbado', 'tumbado_quieto', 'arrastre'];
  A.duracion = function (e) { return CLIPS[e] ? CLIPS[e].dur : 0; };

  function evaluar(st, e, t, P, o) {
    var C = CLIPS[e];
    if (C) {
      var ts = t * st.vel;
      if (ts < C.dur) { evalClip(C, ts, P); var k = sst(min(1, ts / .25)) * sst(min(1, (C.dur - ts) / .25)); if (EST[C.sig]) { /* respiración suave también durante el clip */ respirar(P, t, st, .4 * k); } return; }
      return evaluar(st, C.sig, t - C.dur / st.vel, P, o);
    }
    (EST[e] || EST.idle)(P, t, st, o);
  }

  /* ---------------- resolvedor ---------------- */
  var V = function () { return new T.Vector3(); }, Q = function () { return new T.Quaternion(); };
  var _e = new T.Euler(), _m = new T.Matrix4(), _mb = new T.Matrix4(), IDM = new T.Matrix4();
  var qB = Q(), qC = Q(), qH = Q(), qR = Q(), qR2 = Q(), qT = Q(), qT2 = Q(), qA = Q(), qE = Q(), qM = Q(), qP = Q();
  var vB = V(), vT = V(), vT2 = V(), vT3 = V(), vS = V(), vW = V(), vJ = V(), vC = V(), vN = V(), vP = V(), vX = V(), vY = V(), vZ = V(), vF = V(), vR = V(), vR2 = V(), vD = V(), vU = V(), vO = V(), vE = V(), vH = V();
  var AX = new T.Vector3(1, 0, 0), AY = new T.Vector3(0, 1, 0), AZ = new T.Vector3(0, 0, 1);
  var FR = 1;
  function ms(st, n) {
    if (!n || n === st.sold || !n.parent) return IDM;
    var d = n.userData; if (d.__asf === FR) return d.__asm;
    var m = d.__asm || (d.__asm = new T.Matrix4());
    n.matrix.compose(n.position, n.quaternion, n.scale);
    m.multiplyMatrices(ms(st, n.parent), n.matrix); d.__asf = FR; return m;
  }
  function qmat(m, out) { return out.setFromRotationMatrix(m); }
  /* pone el hueso n con orientación qw (espacio del soldado) y, si se da, posición pw */
  function setQ(st, n, qw, pw) {
    var mp = ms(st, n.parent);
    if (mp === IDM) { n.quaternion.copy(qw); if (pw) n.position.copy(pw); }
    else { qmat(mp, qT2).invert(); n.quaternion.copy(qT2).multiply(qw); if (pw) { _mb.copy(mp).invert(); n.position.copy(pw).applyMatrix4(_mb); } }
    n.userData.__asf = -1;
  }
  function posDe(st, n, out) { return out.copy(n.position).applyMatrix4(ms(st, n.parent)); }
  /* IK de dos huesos: raíz S, objetivo W, largos a, b, polo p (hacia donde sobresale la articulación).
     Devuelve el doblez y deja la base del hueso superior en vX, vY, vZ (Y = hacia la raíz, Z = lado del polo). */
  function ik2(S, W, a, b, p, J) {
    vD.subVectors(W, S); var d = vD.length(), dmax = (a + b) * .9995, dmin = abs(a - b) + 1e-3;
    if (d < 1e-6) { vD.set(0, -1, 0); d = dmin; } else vD.multiplyScalar(1 / d);
    if (d > dmax) { A.stats.alcance++; d = dmax; } if (d < dmin) d = dmin;
    vP.copy(p).addScaledVector(vD, -p.dot(vD)); if (vP.lengthSq() < 1e-8) vP.set(0, 0, 1).addScaledVector(vD, -vD.z); vP.normalize();
    var ca = (a * a + d * d - b * b) / (2 * a * d); ca = ca > 1 ? 1 : ca < -1 ? -1 : ca; var sa = sqrt(1 - ca * ca);
    J.copy(S).addScaledVector(vD, a * ca).addScaledVector(vP, a * sa);
    vY.subVectors(S, J).normalize();
    vZ.copy(vP).addScaledVector(vY, -vP.dot(vY)).normalize();
    vX.crossVectors(vY, vZ);
    var cb = (a * a + b * b - d * d) / (2 * a * b); cb = cb > 1 ? 1 : cb < -1 ? -1 : cb;
    return PI - Math.acos(cb);
  }
  function base2q(X, Y, Z, out) { _m.makeBasis(X, Y, Z); return out.setFromRotationMatrix(_m); }
  /* mano: +y hacia el codo (antebrazo recto), palma hacia n (derecha: +x, izquierda: -x) */
  function manoQ(f, n, lado, fl, dv, out) {
    vY.copy(f).negate();
    vX.copy(n).addScaledVector(vY, -n.dot(vY)); if (vX.lengthSq() < 1e-8) vX.set(1, 0, 0); vX.normalize(); if (lado < 0) vX.negate();
    vZ.crossVectors(vX, vY);
    base2q(vX, vY, vZ, out);
    if (fl || dv) { _e.set(dv, 0, fl * lado, 'XYZ'); qT.setFromEuler(_e); out.multiply(qT); }
    return out;
  }
  /* punto del fusil (coordenadas de la malla) al espacio del soldado */
  function ptFusil(st, x, y, z, out) {
    var s = st.gs, ky = y > 0 ? st.gky[0] : st.gky[1];
    return out.set(x * s, y * s * ky, z * s).applyQuaternion(qR).add(vR);
  }
  function brazo(st, P, lado, MC) {
    var u = st.u, R = lado > 0, a = R ? u.aR : u.aL, e = R ? u.eR : u.eL, m = R ? u.mR : u.mL;
    var k = R ? 'r' : 'l', w = P[O[k + 'w']], ip = O[k + 'p'], inn = O[k + 'n'], iff = O[k + 'f'], im = O[k + 'm'], ie = O[R ? 're' : 'le'];
    posDe(st, a, vS);
    /* punto de contacto: sobre el fusil (w = 1) o libre en el espacio del pecho (w = 0) */
    ptFusil(st, P[ip], P[ip + 1], P[ip + 2], vC);
    var fw = P[O[k + 'fw']];
    vT.set(P[iff], P[iff + 1], P[iff + 2]); if (fw < 1) { vT2.copy(vT).applyMatrix4(MC); vT.lerp(vT2, 1 - fw); } vC.lerp(vT, 1 - w);
    vN.set(P[inn], P[inn + 1], P[inn + 2]).applyQuaternion(qR); vT.set(P[im], P[im + 1], P[im + 2]); if (fw < 1) { vT2.copy(vT).applyQuaternion(qC); vT.lerp(vT2, 1 - fw); } vN.lerp(vT, 1 - w).normalize();
    vH.set(P[ie], P[ie + 1], P[ie + 2]).applyQuaternion(qC);
    vO.set(lado * (R ? .022 : .026), -P[O[k + 'c']], .006);
    var la = st.L[R ? 0 : 2], lb = st.L[R ? 1 : 3], f = st.fa[R ? 0 : 1], bend = 0;
    for (var it = 0; it < 2; it++) {
      manoQ(f, vN, lado, P[O[k + 'fl']], P[O[k + 'dv']], qM);
      vW.copy(vO).applyQuaternion(qM); vW.subVectors(vC, vW);
      bend = ik2(vS, vW, la, lb, vH, vJ);
      vX.negate(); vZ.negate();                                   // el codo sobresale hacia el polo: +z del brazo es el otro lado
      base2q(vX, vY, vZ, qA);
      vT.set(0, -1, 0).applyAxisAngle(AX, -bend).applyQuaternion(qA); f.copy(vT);
    }
    manoQ(f, vN, lado, P[O[k + 'fl']], P[O[k + 'dv']], qM);
    setQ(st, a, qA);
    _e.set(-bend, 0, 0, 'XYZ'); qE.setFromEuler(_e); qE.premultiply(qA); setQ(st, e, qE);
    setQ(st, m, qM);
    /* control: distancia real de la muñeca al objetivo */
    posDe(st, m, vT); st.err[R ? 0 : 1] = vT.distanceTo(vW);
  }
  function pierna(st, P, i, MB) {
    var u = st.u, l = i ? u.l2 : u.l1, k = i ? u.k2 : u.k1, an = i ? u.an2 : u.an1, to = i ? u.to2 : u.to1;
    var f = i ? 'f2' : 'f1', fr = i ? 'f2r' : 'f1r', kk = i ? 'k2' : 'k1', tt = i ? 't2' : 't1';
    vS.copy(st.hip[i]).applyMatrix4(MB);
    vW.set(P[O[f]], P[O[f] + 1], P[O[f] + 2]);
    /* piso: talón, bola, cantos y punta del pie con su giro real; si algo queda bajo y = 0 se sube el tobillo */
    _e.set(P[O[fr]], P[O[fr] + 1], P[O[fr] + 2], 'YXZ'); qP.setFromEuler(_e);
    var lo = 9;
    for (var q = 0; q < PIE.length; q += 3) { vT.set(PIE[q], PIE[q + 1], PIE[q + 2]).applyQuaternion(qP); if (vT.y < lo) lo = vT.y; }
    _e.set(P[O[tt]], 0, 0, 'XYZ'); qT.setFromEuler(_e); qT.premultiply(qP);
    vT2.set(0, -.04, .125).applyQuaternion(qP); vT.set(0, -.029, .08).applyQuaternion(qT).add(vT2); if (vT.y < lo) lo = vT.y;
    if (vW.y + lo < SUELO) vW.y = SUELO - lo;
    vH.set(P[O[kk]], P[O[kk] + 1], P[O[kk] + 2]);
    var bend = ik2(vS, vW, st.L[4], st.L[5], vH, vJ);
    base2q(vX, vY, vZ, qA);
    setQ(st, l, qA, vS);
    _e.set(bend, 0, 0, 'XYZ'); qE.setFromEuler(_e); qE.premultiply(qA); setQ(st, k, qE);
    if (an) {
      setQ(st, an, qP);
      if (to) { _e.set(P[O[tt]], 0, 0, 'XYZ'); qT.setFromEuler(_e); qP.multiply(qT); setQ(st, to, qP); }
    }
  }
  /* puntos de la suela respecto del tobillo (talón, bola, cantos) y altura mínima del piso */
  var PIE = [0, -.069, -.066, 0, -.069, .12, .045, -.069, .02, -.045, -.069, .02, .045, -.069, -.05, -.045, -.069, -.05], SUELO = .001;
  /* ojo derecho en la cabeza (coordenadas del hueso hd): cabeza procedural; en otras cabezas es aproximado */
  var OJO = new T.Vector3(-.031, .138, .088);
  function aplicar(st, P) {
    var u = st.u; FR++;
    /* cadera y pecho */
    _e.set(P[O.pelR], P[O.pelR + 1], P[O.pelR + 2], 'YXZ'); qB.setFromEuler(_e);
    vB.set(P[O.pel], P[O.pel + 1], P[O.pel + 2]);
    setQ(st, u.b, qB, vB); var MB = ms(st, u.b);
    _e.set(P[O.ch], P[O.ch + 1], P[O.ch + 2], 'YXZ'); qT.setFromEuler(_e);
    qmat(ms(st, u.ch.parent), qC).multiply(st.chQ0).multiply(qT); setQ(st, u.ch, qC); var MC = ms(st, u.ch);
    _e.set(P[O.hd], P[O.hd + 1], P[O.hd + 2], 'YXZ'); qT.setFromEuler(_e); qH.copy(qC).multiply(qT); setQ(st, u.hd, qH);
    /* fusil fuera del hombro: posición y ejes en el espacio del pecho */
    var gw = P[O.gw], gpw = P[O.gpw];
    vR.set(P[O.g], P[O.g + 1], P[O.g + 2]); if (gpw < 1) { vT.copy(vR).applyMatrix4(MC); vR.lerp(vT, 1 - gpw); }
    vD.set(P[O.gd], P[O.gd + 1], P[O.gd + 2]).normalize(); vU.set(P[O.gu], P[O.gu + 1], P[O.gu + 2]);
    if (gw < 1) { vT.copy(vD).applyQuaternion(qC); vD.lerp(vT, 1 - gw).normalize(); vT.copy(vU).applyQuaternion(qC); vU.lerp(vT, 1 - gw); }
    vY.copy(vD).negate(); vZ.copy(vU).addScaledVector(vY, -vU.dot(vY)).normalize(); vX.crossVectors(vY, vZ); base2q(vX, vY, vZ, qR);
    var aw = P[O.aim];
    if (aw > .001) {
      /* al hombro: la boca hacia donde apunta el soldado, la cantonera en el hueco del hombro */
      _e.set(-P[O.ap] - PI / 2, P[O.ayw], 0, 'YXZ'); qR2.setFromEuler(_e); if (P[O.cant]) { qT.setFromAxisAngle(AY, P[O.cant]); qR2.multiply(qT); }
      vT.set(P[O.but], P[O.but + 1], P[O.but + 2]).applyMatrix4(MC);
      vT2.set(RP.butt[0] * st.gs, RP.butt[1] * st.gs * st.gky[0], RP.butt[2] * st.gs).applyQuaternion(qR2); vT.sub(vT2);
      if (aw >= .999) { qR.copy(qR2); vR.copy(vT); } else { qR.slerp(qR2, aw); vR.lerp(vT, aw); }
    }
    /* mejilla en la culata: la cabeza lleva el ojo a la línea de mira y el resto lo corrige el fusil */
    var lk = P[O.look] * aw;
    if (lk > .001 && st.ojo) {
      posDe(st, u.hd, vH); vE.copy(OJO).applyQuaternion(qH).add(vH);
      ptFusil(st, 0, 0, RP.mira, vO); vF.set(0, -1, 0).applyQuaternion(qR);
      vT.subVectors(vE, vO); vT2.copy(vO).addScaledVector(vF, vT.dot(vF));               // punto de la línea más cercano al ojo
      vT.subVectors(vE, vH).normalize(); vT3.subVectors(vT2, vH).normalize();
      qT.setFromUnitVectors(vT, vT3); qT2.identity().slerp(qT, lk); qH.premultiply(qT2); setQ(st, u.hd, qH);
      vE.copy(OJO).applyQuaternion(qH).add(vH);
      vT.subVectors(vE, vO); vT2.copy(vO).addScaledVector(vF, vT.dot(vF)); vT.subVectors(vE, vT2);
      st.ojoErr = vT.length(); vR.addScaledVector(vT, lk);
    }
    brazo(st, P, 1, MC); brazo(st, P, -1, MC);
    /* el arma: hija de mR, se lleva a donde dice la pose */
    var gn = st.gun;
    if (gn && gn.parent === u.mR) {
      var mm = ms(st, u.mR); _mb.copy(mm).invert(); gn.position.copy(vR).applyMatrix4(_mb);
      qmat(mm, qT).invert(); gn.quaternion.copy(qT).multiply(qR);
    }
    if (st.peine) st.peine.visible = P[O.clip] > .5;
    pierna(st, P, 0, MB); pierna(st, P, 1, MB);
    /* las rodillas y codos que el motor espera en rotation.x quedan coherentes (k*.x > 0, e*.x < 0) */
  }

  /* ---------------- estado por soldado ---------------- */
  function hash(n) { var x = sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function buscarArma(u) { var m = u.mR; if (!m) return null; for (var i = 0; i < m.children.length; i++) { var c = m.children[i]; if (c.userData && c.userData.animPeine) continue; if (c.isMesh || c.isGroup || c.isObject3D) return c; } return null; }
  var PEINE_G = null, PEINE_M = null;
  A.preparar = function (sold, o) {
    var u = sold && sold.userData; if (!u || !u.ch || !u.aR || !u.l1) return null;
    if (u.animsold) return u.animsold;
    o = o || {};
    var sem = o.semilla != null ? o.semilla : (sold.id || 1), sd = new Float32Array(8);
    for (var i = 0; i < 8; i++) sd[i] = hash(sem * 13.37 + i * 7.1);
    var st = {
      sold: sold, u: u, sd: sd, vel: .93 + sd[3] * .14, e: null, t: 0, mez: 1, mezT: A.MEZCLA, P: new Float32Array(N), Pn: new Float32Array(N), Pv: new Float32Array(N),
      fa: [new T.Vector3(0, -1, .3).normalize(), new T.Vector3(0, -1, .3).normalize()], err: [0, 0], ojoErr: 0, ojo: true,
      L: [0, 0, 0, 0, 0, .36],
      hip: [new T.Vector3(u.l1.position.x - u.b.position.x, u.l1.position.y - u.b.position.y, u.l1.position.z - u.b.position.z), new T.Vector3(u.l2.position.x - u.b.position.x, u.l2.position.y - u.b.position.y, u.l2.position.z - u.b.position.z)],
      chQ0: new T.Quaternion(), gun: null, gs: 1, gky: [1, 1], gun0: null, peine: null, fase: 0, usaFase: false
    };
    /* sin malla procedural (mkSoldier viejo) el ojo no está donde lo espera la cabeza: no se fuerza la mejilla */
    st.ojo = !!u.fpsc;
    /* largos medidos en el espacio del soldado: entre una articulación y la siguiente puede haber pivotes (MRAE, LOCO2) */
    FR++; var d = function (a, b) { posDe(st, a, vT); posDe(st, b, vT2); return vT.distanceTo(vT2); };
    st.L[0] = d(u.aR, u.eR); st.L[1] = d(u.eR, u.mR); st.L[2] = d(u.aL, u.eL); st.L[3] = d(u.eL, u.mL); st.L[4] = d(u.l1, u.k1); if (u.an1) st.L[5] = d(u.k1, u.an1);
    u.animsold = st; armar(st, o.arma); A.stats.n++;
    return st;
  };
  function armar(st, arma) {
    var u = st.u, gn = arma || buscarArma(u);
    if (gn === st.gun) return;
    st.gun = gn; st.gun0 = gn ? { p: gn.position.clone(), q: gn.quaternion.clone() } : null; st.gky[0] = st.gky[1] = 1;
    if (gn && gn.isMesh && gn.geometry && gn.userData.arma3p !== 'rifle' && gn.userData.arma3p !== 'carb') {
      /* arma procedural u otra: se estiran los puntos del V98 a su largo */
      if (!gn.geometry.boundingBox) gn.geometry.computeBoundingBox(); var bb = gn.geometry.boundingBox;
      st.gky[0] = max(.3, bb.max.y / RP.butt[1]); st.gky[1] = max(.3, -bb.min.y / 1.56);
    }
    if (!st.peine && u.mR) {
      if (!PEINE_G) { PEINE_G = new T.BoxGeometry(.055, .07, .014); PEINE_G.translate(0, -.03, 0); PEINE_M = new T.MeshLambertMaterial({ color: 0xb89848 }); }
      var pn = new T.Mesh(PEINE_G, PEINE_M); pn.position.set(.012, -.085, .03); pn.rotation.set(0, 0, .3); pn.visible = false; pn.userData.animPeine = 1; pn.name = 'peine';
      u.mR.add(pn); st.peine = pn;
    }
  }
  A.soltar = function (sold) {
    var st = sold && sold.userData && sold.userData.animsold; if (!st) return;
    if (st.gun && st.gun0) { st.gun.position.copy(st.gun0.p); st.gun.quaternion.copy(st.gun0.q); }
    if (st.peine) st.peine.visible = false;
    st.e = null;
  };
  function velLoc(st, o) { if (!o || o.vel == null) return null; var s = st.sold.scale.x || 1; return o.vel / s; }
  var _o = { vloc: null, pitch: 0, yaw: 0 };
  function opciones(st, o) { _o.vloc = velLoc(st, o); _o.pitch = (o && o.pitch) || 0; _o.yaw = (o && o.yaw) || 0; return _o; }
  A.poner = function (sold, e, t, o) {
    var st = A.preparar(sold); if (!st) return null; var t0 = (g.performance || Date).now();
    armar(st, o && o.arma); if (st.gun) st.gs = st.gun.scale.x;
    st.usaFase = false; evaluar(st, e, t || 0, st.P, opciones(st, o));
    aplicar(st, st.P); st.e = e; st.t = t || 0; st.mez = 1;
    A.stats.ms = (g.performance || Date).now() - t0; return st;
  };
  A.actualizar = function (sold, e, dt, o) {
    var st = A.preparar(sold); if (!st || !A.on) return null; var t0 = (g.performance || Date).now();
    if (!st.gun || st.gun.parent !== st.u.mR) armar(st, o && o.arma); if (st.gun) st.gs = st.gun.scale.x;
    if (e !== st.e) { if (st.e) { st.Pv.set(st.P); st.mez = 0; st.mezT = (o && o.mezcla) || A.MEZCLA; } else st.mez = 1; st.e = e; st.t = 0; }
    st.t += dt;
    var oo = opciones(st, o);
    /* marcha: la fase avanza con la distancia recorrida (velocidad real del cuerpo) */
    var M = MARCHAS[e];
    if (M) { var v = oo.vloc || M.v, S = M.S * (.95 + st.sd[0] * .1) * (v > M.v ? sqrt(v / M.v) : v / M.v * .5 + .5); st.fase = (st.fase + dt * v / S) % 1; st.usaFase = true; }
    else st.usaFase = false;
    evaluar(st, e, st.t, st.Pn, oo);
    if (st.mez < 1) { st.mez = min(1, st.mez + dt / st.mezT); lerpA(st.P, st.Pv, st.Pn, sst(st.mez)); } else st.P.set(st.Pn);
    aplicar(st, st.P);
    A.stats.ms = (g.performance || Date).now() - t0; return st;
  };
  A.terminado = function (sold) { var st = sold && sold.userData && sold.userData.animsold; return !!(st && CLIPS[st.e] && st.t * st.vel >= CLIPS[st.e].dur); };
})(typeof window !== 'undefined' ? window : globalThis);
