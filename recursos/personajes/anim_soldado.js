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
    ['clip', 1], ['gw', 1], ['gpw', 1], ['rfw', 1], ['lfw', 1], ['rk', 1], ['lk', 1], ['rs', 1], ['ls', 1], ['bip', 1], ['mag', 1]];
  var O = {}, N = 0; SCH.forEach(function (s) { O[s[0]] = N; N += s[1]; });
  A.O = O; A.N = N;
  function pose(o, base) { var P = new Float32Array(N); if (base) P.set(base); for (var k in o) { var i = O[k]; if (i == null) continue; var v = o[k]; if (typeof v === 'number') P[i] = v; else for (var j = 0; j < v.length; j++) P[i + j] = v[j]; } return P; }
  function ext(base, o) { return pose(o, base); }

  /* puntos del fusil en coordenadas de su malla (V98 GLB de armas_3p, antes de escalar): empuñadura, guardamanos,
     cerrojo cerrado / levantado / atrás, recámara, cantonera, línea de mira (z) */
  var RP = { grip: [0, 0, .015], fore: [0, -.5, .0], bolt: [-.125, -.215, .015], boltU: [-.085, -.215, .085], boltB: [-.085, -.095, .085], rec: [0, -.14, .095], butt: [0, .4, -.065], mira: .08 };
  A.RP = RP;
  /* perfiles por arma (coordenadas de la malla del arma de referencia; K = escala de armas_3p para esa clave):
     butt = centro de la cantonera, mira = altura de la línea de mira, boca = y de la boca, ancla/dz = cómo se
     llevan los puntos de las poses del fusil a esta arma cuando no hay una pose propia */
  var PF = {
    fusil: { K: 1.5, grip: RP.grip, fore: RP.fore, butt: RP.butt, mira: RP.mira, boca: -1.56 },
    smg: { K: 2.0, grip: [0, .015, .03], fore: [0, -.78, .05], butt: [0, .53, .07], mira: .245, boca: -1.36, mag: [0, -.535, -.08], magBox: [-.61, -.45, .04], carga: [-.05, -.33, .17],
      ancla: [.53, .015, -.78, -1.36], dz: [.135, .015, .05, .16] },
    mg: { K: 1.35, grip: [0, 0, 0], fore: [0, -.6, .005], butt: [0, .31, -.06], mira: .155, boca: -1.32, culata: [0, .15, -.115], mag: [0, -.375, -.14], magBox: [-.44, -.31, -.04], carga: [.045, -.5, .02],
      bip: [0, -1.12, .015], pierna: .42, ancla: [.31, 0, -.6, -1.32], dz: [.005, -.015, .005, .075] }
  };
  var KGLB = { rifle: 1.5, carb: 1.3, G_rifle: 1.84, mg: 1.35, G_bar: 1.9, G_stv: 2.0 }, TIPO = { G_stv: 'smg', mg: 'mg', G_bar: 'mg' };
  A.PF = PF;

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
    f2: [.1, .07, .02], f2r: [0, .08, 0], t2: 0, k2: [.1, 0, 1], clip: 0,
    rk: .95, lk: .85, rs: .03, ls: .03, bip: 0, mag: 0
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
    out[O.mag] = s > .5 ? k2.P[O.mag] : k1.P[O.mag];
    out[O.bip] = k1.P[O.bip] + (k2.P[O.bip] - k1.P[O.bip]) * s;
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
      var M = MARCHAS[nom], sd = st.sd; P.set(st.mbase || M.base);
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
      /* mano libre (arma al hombro): el brazo se balancea contra la pierna del mismo lado */
      if (P[O.lw] < .5) { P[O.lf + 2] += .13 * cos(a) * (nom === 'trotar' ? 1.4 : 1); P[O.lf + 1] += .02 * abs(sin(a)); }
      respirar(P, t, st, .6);
    };
  }
  EST.caminar = marcha('caminar'); EST.trotar = marcha('trotar'); EST.avance_agachado = marcha('avance_agachado'); EST.caminar_cadera = marcha('caminar');
  MARCHAS.caminar_cadera = MARCHAS.caminar;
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
  /* base de un pie a partir de sus ejes (punta = +z del pie, empeine = +y del pie) -> Euler YXZ */
  function eul(zf, yf) {
    var z = new T.Vector3().fromArray(zf).normalize(), y = new T.Vector3().fromArray(yf), x = new T.Vector3();
    y.addScaledVector(z, -y.dot(z)).normalize(); x.crossVectors(y, z);
    var m = new T.Matrix4().makeBasis(x, y, z), e = new T.Euler().setFromRotationMatrix(m, 'YXZ'); return [e.x, e.y, e.z];
  }
  /* arrastre bajo: la pierna se recoge al costado (rodilla afuera, a la altura de la cadera) y empuja con el canto
     interno del pie; el brazo contrario avanza y tira. Lo que apoya retrocede a la velocidad del cuerpo. El fusil va
     en la mano derecha, acostado sobre el antebrazo y sin tocar el piso. */
  var PIE_R_REC = eul([-1, 0, -.35], [0, 0, 1]), PIE_L_REC = eul([1, 0, -.35], [0, 0, 1]);
  var ARRASTRE = ext(TUMBA_Q, { lw: 0, lfw: 1, lf: [.22, .045, .62], lm: [0, -1, .1], lc: .045, le: [.5, -1, .3], hd: [-.5, 0, 0],
    g: [-.2, .1, .5], gd: [.12, .02, 1], gu: [-.25, 1, 0], re: [-1, -.6, .1], rk: 1 });
  function ciclo(ph, b) { return ph < b ? { s: 1, k: ph / b } : { s: 0, k: (ph - b) / (1 - b) }; }
  var _c1 = { s: 0, k: 0 }, _c2 = { s: 0, k: 0 };
  function ciclo2(ph, b, o) { if (ph < b) { o.s = 1; o.k = ph / b; } else { o.s = 0; o.k = (ph - b) / (1 - b); } return o; }
  function pataArr(P, f, fr, kk, lado, r, sw) {
    /* r: 1 recogida, 0 estirada; sw: en vuelo (se levanta un poco) */
    var x0 = lado * .23, z0 = -.8, x1 = lado * .46, z1 = -.36;
    P[O[f]] = x0 + (x1 - x0) * r; P[O[f] + 2] = z0 + (z1 - z0) * r; P[O[f] + 1] = .13 - .04 * r + (sw ? .05 * sin(PI * sw) : 0);
    var E = lado < 0 ? PIE_R_REC : PIE_L_REC, X = TUMBA[O[fr]], Y = TUMBA[O[fr] + 1], Z = TUMBA[O[fr] + 2];
    P[O[fr]] = X + (E[0] - X) * r; P[O[fr] + 1] = Y + (E[1] - Y) * r; P[O[fr] + 2] = Z + (E[2] - Z) * r;
    P[O[kk]] = lado * (.35 + .65 * r); P[O[kk] + 1] = -1 + .95 * r; P[O[kk] + 2] = -.1 + .5 * r;
  }
  EST.arrastre = function (P, t, st, o) {
    P.set(ARRASTRE); var sd = st.sd, per = 1.7 * (.95 + sd[0] * .1), ph = (t / per + sd[1]) % 1, L = .36;
    var c = ciclo2(ph, .6, _c1), c2 = ciclo2((ph + .5) % 1, .6, _c2);
    /* pierna derecha + brazo izquierdo: empuje (apoyo) = de recogida a estirada; vuelo = vuelve a recogerse */
    var r1 = c.s ? 1 - sst(c.k) : sst(c.k), r2 = c2.s ? 1 - sst(c2.k) : sst(c2.k);
    pataArr(P, 'f1', 'f1r', 'k1', -1, r1, c.s ? 0 : c.k); pataArr(P, 'f2', 'f2r', 'k2', 1, r2, c2.s ? 0 : c2.k);
    var zl = c.s ? .5 * L - L * c.k : -.5 * L + L * sst(c.k);
    P[O.lf + 2] = .66 + zl; P[O.lf + 1] = .045 + (c.s ? 0 : .07 * sin(c.k * PI)); P[O.lf] = .22;
    var zr = c2.s ? .5 * L - L * c2.k : -.5 * L + L * sst(c2.k);
    P[O.g + 2] += zr * .8; P[O.g + 1] += c2.s ? 0 : .04 * sin(c2.k * PI);
    /* la cadera rota hacia la pierna recogida (ese lado sube) y el pecho contrarrota */
    var d = r1 - r2;
    P[O.pelR + 1] = .12 * d; P[O.pelR + 2] = -.16 * d; P[O.ch + 1] = -.1 * d; P[O.ch + 2] = .06 * d; P[O.hd + 1] = .08 * d;
    P[O.pel] = -.035 * d; P[O.pel + 1] = .165 + .02 * abs(d); respirar(P, t, st, .5);
  };
  /* apuntar de rodilla: rodilla derecha en el suelo sobre la punta del pie, codo izquierdo hacia la rodilla izquierda */
  var APK = ext(APUNTA, { pel: [0, .5, -.06], pelR: [.12, -.5, 0], ch: [.14, -.2, .02], hd: [.3, .66, .22],
    f1: [-.13, .1, -.42], f1r: [1.35, -.45, 0], t1: -1.15, k1: [-.25, -.45, 1], f2: [.14, .07, .3], f2r: [0, -.3, 0], k2: [.1, .25, 1], le: [.1, -1, .35] });
  EST.apuntar_agachado = function (P, t, st, o) {
    P.set(st.tipo === 'fusil' ? APK : st.tipo === 'smg' ? S_APK : M_APK); respirar(P, t, st, .5);
    P[O.ap] += .005 * ruido(t, 1.2, st.sd[1] * 5) + (o && o.pitch || 0); P[O.ayw] += .005 * ruido(t, 1, st.sd[2] * 5) + (o && o.yaw || 0);
  };
  /* retroceso de ráfaga: patada por disparo (cadencia en disparos/s), puntería que sube y vuelve, dispersión por disparo */
  function retro(P, t, rate, amp, st) {
    var x = t * rate, n = Math.floor(x), ph = x - n, e = (1 - ph) * (1 - ph) * (1 - ph), h = hash(n * 3.7 + st.sd[4] * 10) - .5;
    P[O.ap] += amp * e + amp * .25; P[O.ayw] += amp * .5 * h * e; P[O.but + 2] -= .012 * e; P[O.ch] -= .02 * e; P[O.hd] -= .02 * e;
    P[O.g + 2] -= .012 * e; P[O.g + 1] += .006 * e;
  }

  /* ======================= subfusil (V22K: empuñadura de pistola, cargador abajo, culata de alambre) ======================= */
  var PS = PF.smg;
  var S_GR = { rp: PS.grip, rn: [1, 0, .1], rfl: .25, rdv: .1, rk: 1, rc: .038, lp: PS.fore, ln: [-.15, 0, 1], lk: .9, lfl: .4 };
  var S_APUNTA = ext(APUNTA, S_GR);
  var S_APK = ext(APK, S_GR);
  var S_REPOSO = ext(REPOSO, S_GR);
  S_REPOSO = ext(S_REPOSO, { g: [-.13, -.04, .22], gd: [.22, -.55, 1], gu: [0, 1, .45], re: [-.8, -.6, -.2], le: [.5, -.9, -.1] });
  var S_PORTE = ext(S_REPOSO, { g: [-.12, .0, .23], gd: [.25, -.3, 1], gu: [0, 1, .3] });
  var S_TROTE = ext(TROTE, S_GR); S_TROTE = ext(S_TROTE, { g: [-.1, .1, .22], gd: [.5, .85, .25], gu: [.2, .1, -1], rn: [1, -.2, .2] });
  /* tiro desde la cadera: culata bajo el brazo, boca adelante, cuerpo un poco agachado */
  var S_CADERA = ext(APUNTA, S_GR);
  S_CADERA = ext(S_CADERA, { aim: 0, look: 0, g: [-.16, .02, .17], gd: [.06, .0, 1], gu: [0, 1, 0], pel: [0, .76, 0], pelR: [.1, -.3, 0], ch: [.1, -.05, 0], hd: [.1, .32, 0],
    re: [-1, -.4, -.6], le: [.5, -1, .1], f1: [-.14, .07, -.13], f1r: [0, -.7, 0], k1: [-.5, 0, .9], f2: [.12, .07, .18], f2r: [0, -.2, 0], k2: [0, 0, 1] });
  var EST_SMG = {
    idle: function (P, t, st, o) { EST.idle(P, t, st, o); copiar(P, S_REPOSO, ['g', 'gd', 'gu', 'rp', 'rn', 'rfl', 'rdv', 'rk', 'rc', 'lp', 'ln', 'lk', 'lfl', 're', 'le'], idleMov(t, st)); },
    apuntar: function (P, t, st, o) { EST.apuntar(P, t, st, o); copiar(P, S_APUNTA, MANOS); },
    disparo: function (P, t, st, o) { EST.apuntar(P, t, st, o); copiar(P, S_APUNTA, MANOS); retro(P, t, 9, .03, st); },
    cadera: function (P, t, st, o) { P.set(S_CADERA); respirar(P, t, st, .5); retro(P, t, 9, .025, st); P[O.gd + 1] += .02 * ruido(t, 2, st.sd[2] * 5); }
  };
  /* cambio de cargador: baja el arma, mano izquierda al cargador, lo saca y lo tira, uno nuevo de la cartuchera,
     lo calza y golpea, la derecha monta el arma con la manija y vuelve a apuntar */
  var S_MAGD = [PS.mag[0], PS.mag[1], PS.mag[2] - .26], S_MAGM = [PS.mag[0], PS.mag[1], PS.mag[2] - .17], POUCH_L = [.085, .01, .16];
  var C_SMG_REC = clip(S_APUNTA, [
    [0, {}],
    [.32, { aim: 0, look: 0, g: [-.07, .14, .28], gd: [.2, .12, 1], gu: [-.45, 1, 0], hd: [.5, .25, 0], ch: [.12, -.12, 0], le: [.6, -1, .3] }],
    [.5, { lp: PS.mag, ln: [-1, 0, .25], lk: .95, lc: .04, lfl: .1 }],
    [.62, { mag: 1, lp: S_MAGM }],
    [.72, { lp: S_MAGD, mag: 1 }],
    [.8, { mag: 2, lw: 0, lf: [.2, -.1, .25], lm: [-1, 0, 0], lk: .3 }],
    [1.12, { lf: [POUCH_L[0], POUCH_L[1] + .03, POUCH_L[2] + .02], lm: [0, -.3, -1], lk: .4, hd: [.55, -.1, 0] }],
    [1.25, { lf: POUCH_L, lk: 1 }],
    [1.32, { mag: 1, lf: [POUCH_L[0], POUCH_L[1] + .04, POUCH_L[2] + .03] }],
    [1.62, { lw: 1, lp: S_MAGD, ln: [-1, 0, .25], hd: [.5, .25, 0] }],
    [1.8, { lp: S_MAGM }],
    [1.92, { lp: PS.mag, mag: 0 }],
    [2.0, { lp: [PS.mag[0], PS.mag[1], PS.mag[2] - .03], lk: .6 }],
    [2.12, { lp: PS.mag }],
    [2.3, { lp: PS.fore, ln: [-.15, 0, 1], lk: .9, lfl: .4, lc: .055 }],
    [2.42, { rp: PS.carga, rn: [.4, 0, -.9], rc: .055, rk: .9, re: [-1, -.5, -.1] }],
    [2.58, { rp: [PS.carga[0], PS.carga[1] + .16, PS.carga[2]] }],
    [2.68, { rp: PS.carga }],
    [2.86, { rp: PS.grip, rn: S_APUNTA.subarray(O.rn, O.rn + 3), rc: .038, rk: 1, re: S_APUNTA.subarray(O.re, O.re + 3) }],
    [3.25, { aim: 1, look: 1, g: S_APUNTA.subarray(O.g, O.g + 3), gd: S_APUNTA.subarray(O.gd, O.gd + 3), gu: S_APUNTA.subarray(O.gu, O.gu + 3), hd: S_APUNTA.subarray(O.hd, O.hd + 3), ch: S_APUNTA.subarray(O.ch, O.ch + 3), le: S_APUNTA.subarray(O.le, O.le + 3) }],
    [3.45, {}]
  ], 'apuntar');

  /* ======================= ametralladora ligera (VMG19: culata fija, cargador abajo, bípode) ======================= */
  var PM = PF.mg;
  var M_GR = { rp: PM.grip, rn: [1, -.4, .35], rk: .95, rc: .04, lp: PM.fore, ln: [-.15, 0, 1], lk: .85, lfl: .45 };
  var M_APUNTA = ext(ext(APUNTA, M_GR), { pel: [0, .77, .02], pelR: [.1, -.55, 0], ch: [.16, -.22, .02], f2: [.15, .07, .2] });
  var M_APK = ext(APK, M_GR);
  var M_REPOSO = ext(ext(REPOSO, M_GR), { g: [-.13, -.12, .17], gd: [.2, -.55, 1], gu: [0, 1, .45], re: [-.7, -.7, -.2], le: [.4, -1, -.1] });
  /* al hombro: el cajón sobre el hombro derecho, la boca atrás y arriba, la mano derecha en la garganta delante; el brazo izquierdo libre */
  var M_HOMBRO = ext(DEF, M_GR); M_HOMBRO = ext(M_HOMBRO, { g: [-.14, .33, .16], gd: [-.05, .45, -1], gu: [0, 1, .35], rn: [1, 0, -.4], re: [-.4, -1, .3], rfl: .5,
    lw: 0, lf: [.19, -.3, .04], lm: [-1, 0, .2], lk: .35, le: [.3, -.6, -1] });
  /* a la cadera: arma colgada al costado derecho, boca adelante (tiro en marcha) */
  var M_CADERA = ext(S_CADERA, M_GR); M_CADERA = ext(M_CADERA, { g: [-.15, -.02, .06], gd: [.05, .06, 1], gu: [0, 1, 0], pelR: [.06, -.3, 0], ch: [.04, -.05, 0], lp: [0, -.47, .005] });
  /* tumbado con bípode: culata al hombro, mano izquierda bajo la culata, patas abiertas en el piso */
  var M_TUMBA = ext(TUMBA, M_GR); M_TUMBA = ext(M_TUMBA, { bip: 1, lp: PM.culata, ln: [0, 0, 1], lk: .85, le: [.3, -1, .1], lc: .045, ap: 0, pel: [0, .165, -.12] });
  var M_TUMBA_Q = ext(TUMBA_Q, M_GR); M_TUMBA_Q = ext(M_TUMBA_Q, { bip: 0, lp: PM.fore, g: [-.13, .17, .55] });
  var EST_MG = {
    idle: function (P, t, st, o) { EST.idle(P, t, st, o); copiar(P, M_REPOSO, ['g', 'gd', 'gu', 'rp', 'rn', 'rfl', 'rdv', 'rk', 'rc', 'lp', 'ln', 'lk', 'lfl', 're', 'le'], idleMov(t, st)); },
    apuntar: function (P, t, st, o) { EST.apuntar(P, t, st, o); copiar(P, M_APUNTA, MANOS_C); },
    disparo: function (P, t, st, o) { EST.apuntar(P, t, st, o); copiar(P, M_APUNTA, MANOS_C); retro(P, t, 8, .045, st); },
    cadera: function (P, t, st, o) { P.set(M_CADERA); respirar(P, t, st, .5); retro(P, t, 8, .04, st); },
    tumbado: function (P, t, st, o) { EST.tumbado(P, t, st, o); copiar(P, M_TUMBA, MANOS_C.concat(['bip'])); },
    disparo_tumbado: function (P, t, st, o) { EST.tumbado(P, t, st, o); copiar(P, M_TUMBA, MANOS_C.concat(['bip'])); retro(P, t, 8, .014, st); },
    tumbado_quieto: function (P, t, st, o) { EST.tumbado_quieto(P, t, st, o); copiar(P, M_TUMBA_Q, ['rp', 'rn', 'rk', 'rc', 'lp', 'ln', 'lk', 'lfl', 'g', 'bip']); }
  };
  /* desplegar el bípode tumbado: la izquierda va a las patas, las baja y vuelve bajo la culata */
  var C_MG_BIP = clip(M_TUMBA_Q, [
    [0, {}],
    [.35, { lp: [PM.bip[0] + .02, PM.bip[1] + .06, PM.bip[2] - .02], ln: [-.3, 0, 1], lk: .7, gd: [.12, .14, 1], g: [-.13, .2, .55], le: [.2, -1, .4] }],
    [.75, { bip: 1, lp: [PM.bip[0] + .02, PM.bip[1] + .03, PM.bip[2] - .12], gd: [.12, .1, 1] }],
    [.95, { gd: [.1, .02, 1] }],
    [1.3, { lp: PM.culata, ln: [0, 0, 1], lk: .85, le: [.3, -1, .1], aim: 1, look: 1, ap: 0, lc: .045, pel: [0, .165, -.12] }],
    [1.6, sparse(M_TUMBA)]
  ], 'tumbado');
  /* cambio de cargador tumbado: el arma queda en el bípode y al hombro; la izquierda hace todo */
  var M_MAGD = [PM.mag[0], PM.mag[1] + .06, PM.mag[2] - .22];
  var C_MG_REC = clip(M_TUMBA, [
    [0, {}],
    [.3, { lp: PM.mag, ln: [-1, 0, .2], lk: .95, lc: .04, cant: -.12, look: .6 }],
    [.45, { mag: 1, lp: [PM.mag[0], PM.mag[1] + .02, PM.mag[2] - .1] }],
    [.6, { lp: M_MAGD }],
    [.7, { mag: 2, lw: 0, lfw: 1, lf: [.26, .06, .28], lm: [0, -1, .3], lk: .3 }],
    [1.05, { lf: [.27, .05, .2], lk: 1 }],
    [1.15, { mag: 1 }],
    [1.5, { lw: 1, lp: M_MAGD, ln: [-1, 0, .2] }],
    [1.7, { lp: [PM.mag[0], PM.mag[1] + .02, PM.mag[2] - .08] }],
    [1.82, { lp: PM.mag, mag: 0 }],
    [1.92, { lp: [PM.mag[0], PM.mag[1], PM.mag[2] - .03], lk: .6 }],
    [2.02, { lp: PM.mag }],
    [2.25, { lp: PM.carga, ln: [-1, 0, 0], lk: .9 }],
    [2.42, { lp: [PM.carga[0], PM.carga[1] + .17, PM.carga[2]] }],
    [2.55, { lp: PM.carga }],
    [2.85, { lp: PM.culata, ln: [0, 0, 1], lk: .85, lc: .045, cant: 0, look: 1 }],
    [3.05, {}]
  ], 'tumbado');
  var MANOS = ['rp', 'rn', 'rfl', 'rdv', 'rk', 'rc', 'lp', 'ln', 'lk', 'lfl'], MANOS_C = MANOS.concat(['pel', 'pelR', 'ch', 'f2']);
  function copiar(P, Src, L, extra) { for (var i = 0; i < L.length; i++) { var k = L[i], j = O[k], n = SZ[k]; for (var q = 0; q < n; q++) P[j + q] = Src[j + q]; } if (extra) extra(P); }
  var SZ = {}; SCH.forEach(function (x) { SZ[x[0]] = x[1]; });
  /* movimiento propio del idle sobre el arma (acomodar) para las armas que copian su sostén */
  function idleMov() { return null; }
  var C_W = { smg: { recarga: C_SMG_REC }, mg: { recarga: C_MG_REC, bipode: C_MG_BIP } };
  var E_W = { smg: EST_SMG, mg: EST_MG };
  var MARCHA_W = { smg: { caminar: S_PORTE, trotar: S_TROTE, avance_agachado: null }, mg: { caminar: M_HOMBRO, caminar_cadera: M_CADERA, trotar: M_CADERA, avance_agachado: null } };
  A.ESTADOS = ['idle', 'apuntar', 'apuntar_agachado', 'cerrojo', 'disparo', 'cadera', 'recarga', 'caminar', 'caminar_cadera', 'trotar', 'agachado', 'avance_agachado', 'cuerpo_a_tierra', 'tumbado', 'tumbado_quieto', 'disparo_tumbado', 'bipode', 'arrastre'];
  A.duracion = function (e, tipo) { var C = (C_W[tipo] && C_W[tipo][e]) || CLIPS[e]; return C ? C.dur : 0; };

  /* estado pedido -> versión propia del arma (subfusil, ametralladora) o la del fusil con las manos llevadas al arma */
  var ALIAS_F = { disparo: 'cerrojo', cadera: 'apuntar', disparo_tumbado: 'tumbado', bipode: 'tumbado' }, ALIAS_W = { cerrojo: 'disparo' };
  function evaluar(st, e, t, P, o) {
    var k = st.tipo, C = C_W[k] && C_W[k][e], F = E_W[k] && E_W[k][e], rm = false;
    if (!C && !F) {
      if (k === 'fusil' ? ALIAS_F[e] : ALIAS_W[e] && (E_W[k] || {})[ALIAS_W[e]]) return evaluar(st, k === 'fusil' ? ALIAS_F[e] : ALIAS_W[e], t, P, o);
      if (k !== 'fusil' && ALIAS_F[e] && !EST[e] && !CLIPS[e]) return evaluar(st, ALIAS_F[e], t, P, o);
      C = CLIPS[e]; F = EST[e]; rm = k !== 'fusil';
    }
    st.mbase = MARCHA_W[k] ? MARCHA_W[k][e] || null : null; if (st.mbase) rm = false;
    if (C) {
      var ts = t * st.vel;
      if (ts < C.dur) {
        evalClip(C, ts, P); var kk = sst(min(1, ts / .25)) * sst(min(1, (C.dur - ts) / .25)); respirar(P, t, st, .4 * kk);
        if (rm) remapear(st, P); return;
      }
      return evaluar(st, C.sig, t - C.dur / st.vel, P, o);
    }
    (F || EST.idle)(P, t, st, o);
    if (rm) remapear(st, P);
  }
  /* puntos de las poses del fusil (cantonera, empuñadura, guardamanos, boca) llevados a otra arma, por tramos */
  var FA = [RP.butt[1], RP.grip[1], RP.fore[1], -1.56];
  function remapear(st, P) {
    var pf = st.pf; if (!pf.ancla) return;
    for (var h = 0; h < 2; h++) {
      var j = O[h ? 'lp' : 'rp'], y = P[j + 1], i = y > FA[1] ? 0 : y > FA[2] ? 1 : 2, tt = (y - FA[i]) / (FA[i + 1] - FA[i]);
      P[j + 1] = pf.ancla[i] + (pf.ancla[i + 1] - pf.ancla[i]) * tt; P[j + 2] += pf.dz[i] + (pf.dz[i + 1] - pf.dz[i]) * tt;
    }
  }
  /* bloqueo de pies en las mezclas: el pie apoyado queda clavado en el mundo y se suelta con un paso corto */
  var TRABA = { idle: 1, apuntar: 1, cerrojo: 1, recarga: 1, disparo: 1, cadera: 1, agachado: 1, apuntar_agachado: 1, caminar: 1, trotar: 1, avance_agachado: 1, caminar_cadera: 1 };
  A.bloqueo = true; A.PASO = .26;
  function trabarInicio(st, viejo, nuevo) {
    for (var i = 0; i < 2; i++) {
      var L = st.pie[i], f = O[i ? 'f2' : 'f1'], fr = O[i ? 'f2r' : 'f1r'];
      L.m = 0;
      if (!A.bloqueo || !TRABA[viejo] || !TRABA[nuevo]) continue;
      if (st.P[f + 1] < .1 && abs(st.P[fr]) < .45) { L.m = 1; L.p.set(st.P[f], st.P[f + 1], st.P[f + 2]); L.r[0] = st.P[fr]; L.r[1] = st.P[fr + 1]; L.r[2] = st.P[fr + 2]; }
    }
  }
  function trabar(st, P, dt, v) {
    var a = st.pie[0], b = st.pie[1]; if (!a.m && !b.m) return;
    var N = st.Pn;   /* el destino es la pose nueva, no la mezcla (al principio de la mezcla son iguales a la vieja) */
    for (var i = 0; i < 2; i++) {
      var L = st.pie[i], o2 = st.pie[1 - i], f = O[i ? 'f2' : 'f1'], fr = O[i ? 'f2r' : 'f1r'], tt = O[i ? 't2' : 't1'];
      if (!L.m) continue;
      vT.set(N[f], N[f + 1], N[f + 2]);
      if (L.m === 1) {
        if (v) L.p.z -= v * dt;
        var d = L.p.distanceTo(vT), dr = abs(L.r[1] - N[fr + 1]) + abs(L.r[0] - N[fr]);
        if (d < .03 && dr < .12) { L.m = 0; continue; }
        /* da el paso el pie más lejos de su destino; el otro espera clavado */
        var d2 = o2.m === 1 ? o2.p.distanceTo(vT2.set(N[O[i ? 'f1' : 'f2']], N[O[i ? 'f1' : 'f2'] + 1], N[O[i ? 'f1' : 'f2'] + 2])) : 0;
        if (o2.m !== 2 && (o2.m !== 1 || d >= d2)) { L.m = 2; L.a.copy(L.p); L.ar.set(L.r); L.t = 0; }
        else { P[f] = L.p.x; P[f + 1] = L.p.y; P[f + 2] = L.p.z; P[fr] = L.r[0]; P[fr + 1] = L.r[1]; P[fr + 2] = L.r[2]; P[tt] = 0; continue; }
      }
      if (L.m === 2) {
        L.t += dt / A.PASO; var q = sst(L.t), up = .05 * sin(PI * min(1, L.t));
        P[f] = L.a.x + (vT.x - L.a.x) * q; P[f + 1] = L.a.y + (vT.y - L.a.y) * q + up; P[f + 2] = L.a.z + (vT.z - L.a.z) * q;
        for (var j = 0; j < 3; j++) P[fr + j] = L.ar[j] + (N[fr + j] - L.ar[j]) * q;
        if (L.t >= 1) L.m = 0;
      }
    }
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
    var s = st.gs * st.pk, ky = y > 0 ? st.gky[0] : st.gky[1];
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
    vO.set(lado * P[O[k + 's']], -P[O[k + 'c']], .006);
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
    /* dedos: cierran hacia la palma (d1, d2 en z; pulgar en y) */
    var dd = R ? st.dR : st.dL;
    if (dd) { var kc = P[O[k + 'k']]; dd[0].rotation.set(0, 0, lado * 1.5 * kc); dd[1].rotation.set(0, 0, lado * 1.3 * kc); dd[2].rotation.set(-.35 * kc, lado * .9 * kc, 0); }
    if (!R) st.cL.copy(vC);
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
      var bu = st.pf.butt, sg = st.gs * st.pk; vT2.set(bu[0] * sg, bu[1] * sg * st.gky[0], bu[2] * sg).applyQuaternion(qR2); vT.sub(vT2);
      if (aw >= .999) { qR.copy(qR2); vR.copy(vT); } else { qR.slerp(qR2, aw); vR.lerp(vT, aw); }
    }
    /* mejilla en la culata: la cabeza lleva el ojo a la línea de mira y el resto lo corrige el fusil */
    var lk = P[O.look] * aw;
    if (lk > .001 && st.ojo) {
      posDe(st, u.hd, vH); vE.copy(OJO).applyQuaternion(qH).add(vH);
      ptFusil(st, 0, 0, st.pf.mira, vO); vF.set(0, -1, 0).applyQuaternion(qR);
      vT.subVectors(vE, vO); vT2.copy(vO).addScaledVector(vF, vT.dot(vF));               // punto de la línea más cercano al ojo
      vT.subVectors(vE, vH).normalize(); vT3.subVectors(vT2, vH).normalize();
      qT.setFromUnitVectors(vT, vT3); qT2.identity().slerp(qT, lk); qH.premultiply(qT2); setQ(st, u.hd, qH);
      vE.copy(OJO).applyQuaternion(qH).add(vH);
      vT.subVectors(vE, vO); vT2.copy(vO).addScaledVector(vF, vT.dot(vF)); vT.subVectors(vE, vT2);
      st.ojoErr = vT.length(); vR.addScaledVector(vT, lk);
    }
    /* el arma nunca atraviesa el piso: boca y cantonera por encima de y = ,02 */
    ptFusil(st, 0, st.pf.boca, st.pf.mira, vT); ptFusil(st, st.pf.butt[0], st.pf.butt[1], st.pf.butt[2] - .03, vT2);
    var lo = min(vT.y, vT2.y); if (lo < .02) vR.y += .02 - lo;
    brazo(st, P, 1, MC); brazo(st, P, -1, MC);
    /* el arma: hija de mR, se lleva a donde dice la pose */
    var gn = st.gun;
    if (gn && gn.parent === u.mR) {
      var mm = ms(st, u.mR); _mb.copy(mm).invert(); gn.position.copy(vR).applyMatrix4(_mb);
      qmat(mm, qT).invert(); gn.quaternion.copy(qT).multiply(qR);
    }
    if (st.peine) st.peine.visible = P[O.clip] > .5;
    if (st.bip) bipode(st, P[O.bip]);
    if (st.cg) cargador(st, P[O.mag]);
    pierna(st, P, 0, MB); pierna(st, P, 1, MB);
    /* las rodillas y codos que el motor espera en rotation.x quedan coherentes (k*.x > 0, e*.x < 0) */
  }

  /* ---------------- estado por soldado ---------------- */
  function hash(n) { var x = sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function buscarArma(u) {
    var m = u.mR; if (!m) return null; var best = null;
    for (var i = 0; i < m.children.length; i++) {
      var c = m.children[i], d = c.userData || {};
      if (d.animPeine || d.spMano || d.spPie || c === u.dR1 || c === u.pR) continue;       // huesos de dedo, peine, cargador
      if (d.arma3p) return c; if (!best && (c.isMesh || c.children.length)) best = c;
    }
    return best;
  }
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
      chQ0: new T.Quaternion(), gun: null, gs: 1, gky: [1, 1], gun0: null, peine: null, fase: 0, usaFase: false,
      tipo: 'fusil', pf: PF.fusil, pk: 1, bip: null, cg: null, cL: new T.Vector3(), dR: u.dR1 ? [u.dR1, u.dR2, u.pR] : null, dL: u.dL1 ? [u.dL1, u.dL2, u.pL] : null,
      pie: [{ m: 0, p: new T.Vector3(), r: new Float32Array(3), a: new T.Vector3(), ar: new Float32Array(3), t: 0 }, { m: 0, p: new T.Vector3(), r: new Float32Array(3), a: new T.Vector3(), ar: new Float32Array(3), t: 0 }]
    };
    /* sin malla procedural (mkSoldier viejo) el ojo no está donde lo espera la cabeza: no se fuerza la mejilla */
    st.ojo = !!u.fpsc;
    /* largos medidos en el espacio del soldado: entre una articulación y la siguiente puede haber pivotes (MRAE, LOCO2) */
    FR++; var d = function (a, b) { posDe(st, a, vT); posDe(st, b, vT2); return vT.distanceTo(vT2); };
    st.L[0] = d(u.aR, u.eR); st.L[1] = d(u.eR, u.mR); st.L[2] = d(u.aL, u.eL); st.L[3] = d(u.eL, u.mL); st.L[4] = d(u.l1, u.k1); if (u.an1) st.L[5] = d(u.k1, u.an1);
    u.animsold = st; armar(st, o.arma, o.tipo); A.stats.n++;
    return st;
  };
  function armar(st, arma, tipo) {
    var u = st.u, gn = arma || buscarArma(u);
    if (gn === st.gun && !tipo) return;
    if (st.bip && st.bip.parent) st.bip.parent.remove(st.bip);
    st.gun = gn; st.gun0 = gn ? { p: gn.position.clone(), q: gn.quaternion.clone() } : null; st.gky[0] = st.gky[1] = 1;
    var k3 = gn && gn.userData.arma3p;
    st.tipo = tipo || (k3 && TIPO[k3]) || 'fusil'; st.pf = PF[st.tipo];
    st.pk = k3 && KGLB[k3] ? KGLB[k3] / st.pf.K : 1;
    st.bip = null; st.cg = null;
    if (gn && gn.isMesh && gn.geometry && !k3) {
      /* arma procedural: se estiran los puntos del perfil a su largo */
      if (!gn.geometry.boundingBox) gn.geometry.computeBoundingBox(); var bb = gn.geometry.boundingBox;
      st.gky[0] = max(.3, bb.max.y / st.pf.butt[1]); st.gky[1] = max(.3, -bb.min.y / -st.pf.boca);
    }
    if (!st.peine && u.mR) {
      if (!PEINE_G) { PEINE_G = new T.BoxGeometry(.055, .07, .014); PEINE_G.translate(0, -.03, 0); PEINE_M = new T.MeshLambertMaterial({ color: 0xb89848 }); }
      var pn = new T.Mesh(PEINE_G, PEINE_M); pn.position.set(.012, -.06, .03); pn.rotation.set(0, 0, .3); pn.visible = false; pn.userData.animPeine = 1; pn.name = 'peine';
      u.mR.add(pn); st.peine = pn;
    }
    if (!gn) return;
    /* ametralladora: bípode plegable (el modelo no lo trae); dos patas que apoyan en el piso */
    if (st.tipo === 'mg' && st.pf.bip) {
      if (!BIP_G) { BIP_G = new T.CylinderGeometry(.011, .009, 1, 5); BIP_G.rotateX(PI / 2); BIP_G.translate(0, 0, -.5); BIP_M = new T.MeshLambertMaterial({ color: 0x2a2c2e }); }
      var bp = new T.Group(), q = st.pf.bip, f = st.pk; bp.name = 'bipode'; bp.userData.animPeine = 1; bp.position.set(q[0] * f, q[1] * f, q[2] * f);
      bp.L = []; [-1, 1].forEach(function (sg) { var pv = new T.Group(), m = new T.Mesh(BIP_G, BIP_M); m.scale.set(1, 1, st.pf.pierna * f); m.castShadow = true; pv.add(m); pv.rotation.order = 'YXZ'; pv.userData.sg = sg; bp.add(pv); bp.L.push(pv); });
      gn.add(bp); st.bip = bp;
    }
    /* cargador que se saca: la malla del arma se parte una vez (por clave) en «sin cargador» y «cargador» */
    var mesh = gn.isMesh ? gn : null; if (!mesh) gn.traverse(function (c) { if (!mesh && c.isMesh && c.name === 'arma3p') mesh = c; });
    if (mesh && st.pf.magBox && k3) {
      var P2 = partir(k3, mesh.geometry, st.pf.magBox, st.pk);
      if (P2) {
        var mp = new T.Mesh(P2.mag, mesh.material); mp.visible = false; mp.userData.animPeine = 1; mp.name = 'cargador_mano'; mp.matrixAutoUpdate = true;
        u.mL.add(mp); st.cg = { mesh: mesh, full: mesh.geometry, sin: P2.sin, prop: mp, c: P2.c, est: 0 };
      }
    }
  }
  var BIP_G = null, BIP_M = null, PARTES = {};
  /* triángulos con los tres vértices dentro de la caja del cargador (y0 < y < y1, z < zmax) */
  function partir(k, G, box, f) {
    if (PARTES[k]) return PARTES[k];
    var pos = G.attributes.position, ix = G.index; if (!ix) return null;
    var y0 = box[0] * f, y1 = box[1] * f, zm = box[2] * f, A0 = [], B0 = [], gA = [], gB = [], c = new T.Vector3(), nc = 0;
    var den = function (v) { var y = pos.getY(v), z = pos.getZ(v); return y > y0 && y < y1 && z < zm; };
    var grupos = G.groups.length ? G.groups : [{ start: 0, count: ix.count, materialIndex: 0 }];
    grupos.forEach(function (gr) {
      var sa = A0.length, sb = B0.length;
      for (var i = gr.start; i < gr.start + gr.count; i += 3) {
        var a = ix.getX(i), b = ix.getX(i + 1), d = ix.getX(i + 2);
        if (den(a) && den(b) && den(d)) { B0.push(a, b, d); c.x += pos.getX(a); c.y += pos.getY(a); c.z += pos.getZ(a); nc++; } else A0.push(a, b, d);
      }
      gA.push([sa, A0.length - sa, gr.materialIndex]); gB.push([sb, B0.length - sb, gr.materialIndex]);
    });
    if (!nc) return (PARTES[k] = null);
    var mk = function (L, gg) {
      var q = new T.BufferGeometry(); for (var n in G.attributes) q.setAttribute(n, G.attributes[n]);
      q.setIndex(L); gg.forEach(function (x) { if (x[1]) q.addGroup(x[0], x[1], x[2]); }); q.boundingSphere = G.boundingSphere ? G.boundingSphere.clone() : null; if (!q.boundingSphere) q.computeBoundingSphere();
      try { if (typeof WGC === 'object') WGC['_as_' + k + (gg === gA ? 's' : 'm')] = q; } catch (e) { }   // caché compartida: el motor no la libera
      return q;
    };
    return (PARTES[k] = { sin: mk(A0, gA), mag: mk(B0, gB), c: c.multiplyScalar(1 / nc) });
  }
  /* bípode: b = 0 plegado contra el cañón, 1 abierto; abierto, cada pata se alarga o acorta en ángulo hasta tocar el piso */
  function bipode(st, b) {
    var bp = st.bip, gn = st.gun; if (!bp || !gn) return;
    var L = st.pf.pierna * st.pk * st.gs;                   // largo en el espacio del soldado
    var hy = -9;
    if (b > .5) { ptFusil(st, st.pf.bip[0], st.pf.bip[1], st.pf.bip[2], vT); hy = vT.y; }
    for (var i = 0; i < 2; i++) {
      /* rx: -1,5 = pata acostada hacia la boca, -,15 = abierta casi vertical; si el piso está más cerca, la pata se
         inclina adelante (acos de altura / largo) para que el pie apoye */
      var pv = bp.L[i], sg = pv.userData.sg, k = sst(b), spl = .3 * k * sg, ax = -1.5 + 1.35 * k;
      if (hy > -9 && b > .5) { var c = hy / (L * cos(spl)); ax = c >= 1 ? ax : min(ax, -Math.acos(max(0, c))); }
      pv.rotation.set(ax, spl, 0);
    }
    st.bipH = hy;
  }
  /* cargador: 0 en el arma, 1 en la mano izquierda, 2 fuera (tirado) */
  function cargador(st, m) {
    var C = st.cg, e = m < .5 ? 0 : m < 1.5 ? 1 : 2;
    if (e !== C.est) { C.mesh.geometry = e ? C.sin : C.full; C.prop.visible = e === 1; C.est = e; }
    if (e !== 1) return;
    /* el cargador conserva la orientación del arma y se corre con la mano: su centro va al contacto de la mano izquierda */
    var sg = st.gs * (C.mesh === st.gun ? 1 : C.mesh.scale.x);
    vT.copy(C.c).multiplyScalar(sg).applyQuaternion(qR).add(vR);                 // centro del cargador en el arma
    vT2.subVectors(st.cL, vT).add(vR);                                          // origen del arma corrido a la mano
    var mm = ms(st, st.u.mL); _mb.copy(mm).invert();
    C.prop.position.copy(vT2).applyMatrix4(_mb); qmat(mm, qT).invert(); C.prop.quaternion.copy(qT).multiply(qR); C.prop.scale.setScalar(sg);
  }
  A.soltar = function (sold) {
    var st = sold && sold.userData && sold.userData.animsold; if (!st) return;
    if (st.gun && st.gun0) { st.gun.position.copy(st.gun0.p); st.gun.quaternion.copy(st.gun0.q); }
    if (st.peine) st.peine.visible = false;
    if (st.cg) cargador(st, 0);
    st.e = null;
  };
  function velLoc(st, o) { if (!o || o.vel == null) return null; var s = st.sold.scale.x || 1; return o.vel / s; }
  var _o = { vloc: null, pitch: 0, yaw: 0 };
  function opciones(st, o) { _o.vloc = velLoc(st, o); _o.pitch = (o && o.pitch) || 0; _o.yaw = (o && o.yaw) || 0; return _o; }
  A.poner = function (sold, e, t, o) {
    var st = A.preparar(sold); if (!st) return null; var t0 = (g.performance || Date).now();
    armar(st, o && o.arma, o && o.tipo); if (st.gun) st.gs = st.gun.scale.x;
    st.usaFase = false; evaluar(st, e, t || 0, st.P, opciones(st, o));
    aplicar(st, st.P); st.e = e; st.t = t || 0; st.mez = 1;
    A.stats.ms = (g.performance || Date).now() - t0; return st;
  };
  A.actualizar = function (sold, e, dt, o) {
    var st = A.preparar(sold); if (!st || !A.on) return null; var t0 = (g.performance || Date).now();
    if (!st.gun || st.gun.parent !== st.u.mR) armar(st, o && o.arma); if (st.gun) st.gs = st.gun.scale.x;
    if (e !== st.e) { if (st.e) { st.Pv.set(st.P); st.mez = 0; st.mezT = (o && o.mezcla) || A.MEZCLA; trabarInicio(st, st.e, e); } else st.mez = 1; st.e = e; st.t = 0; }
    st.t += dt;
    var oo = opciones(st, o);
    /* marcha: la fase avanza con la distancia recorrida (velocidad real del cuerpo) */
    var M = MARCHAS[e] && !(C_W[st.tipo] && C_W[st.tipo][e]) ? MARCHAS[e] : null;
    if (M) { var v = oo.vloc || M.v, S = M.S * (.95 + st.sd[0] * .1) * (v > M.v ? sqrt(v / M.v) : v / M.v * .5 + .5); st.fase = (st.fase + dt * v / S) % 1; st.usaFase = true; }
    else st.usaFase = false;
    evaluar(st, e, st.t, st.Pn, oo);
    if (st.mez < 1) { st.mez = min(1, st.mez + dt / st.mezT); lerpA(st.P, st.Pv, st.Pn, sst(st.mez)); } else st.P.set(st.Pn);
    trabar(st, st.P, dt, oo.vloc || 0);
    aplicar(st, st.P);
    A.stats.ms = (g.performance || Date).now() - t0; return st;
  };
  A.terminado = function (sold) { var st = sold && sold.userData && sold.userData.animsold; if (!st) return false; var C = (C_W[st.tipo] && C_W[st.tipo][st.e]) || CLIPS[st.e]; return !!(C && st.t * st.vel >= C.dur); };
})(typeof window !== 'undefined' ? window : globalThis);
