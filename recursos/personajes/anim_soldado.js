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
   Conectado al juego por recursos/personajes/procsold.js (nivel 17 y Battlefield).
   Tanda 4: variantes (A.MELEE, A.APUNTADOS, A.VARIANTES), agarre por sección real del arma (A.agarre, A.seccion).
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
    ['clip', 1], ['gw', 1], ['gpw', 1], ['rfw', 1], ['lfw', 1], ['rk', 1], ['lk', 1], ['rs', 1], ['ls', 1], ['bip', 1], ['mag', 1],
    ['bay', 1], ['bo', 1], ['bk', 1], ['rv', 1], ['ri', 1], ['pv', 1], ['clipL', 1], ['apo', 1], ['bw', 1], ['sb', 1], ['sw', 1], ['sx', 1],
    ['cn', 1], ['trp', 1], ['cj', 1], ['pc', 1], ['cnr', 1], ['cnt', 1], ['sil', 1], ['lq', 1]];
  var O = {}, N = 0; SCH.forEach(function (s) { O[s[0]] = N; N += s[1]; });
  A.O = O; A.N = N;
  function pose(o, base) { var P = new Float32Array(N); if (base) P.set(base); for (var k in o) { var i = O[k]; if (i == null) continue; var v = o[k]; if (typeof v === 'number') P[i] = v; else for (var j = 0; j < v.length; j++) P[i + j] = v[j]; } return P; }
  function ext(base, o) { return pose(o, base); }

  /* puntos del fusil en coordenadas de su malla (V98 GLB de armas_3p, antes de escalar): empuñadura, guardamanos,
     cerrojo cerrado / levantado / atrás, recámara, cantonera, línea de mira (z) */
  var RP = { grip: [0, 0, .015], fore: [0, -.5, .0], bolt: [-.125, -.215, .045], boltU: [-.085, -.215, .115], boltB: [-.085, -.095, .115], rec: [0, -.14, .095], butt: [0, .4, -.065], mira: .08 };
  A.RP = RP;
  /* perfiles por arma (coordenadas de la malla del arma de referencia; K = escala de armas_3p para esa clave):
     butt = centro de la cantonera, mira = altura de la línea de mira, boca = y de la boca, ancla/dz = cómo se
     llevan los puntos de las poses del fusil a esta arma cuando no hay una pose propia */
  var PF = {
    fusil: { K: 1.5, grip: RP.grip, fore: RP.fore, butt: RP.butt, mira: RP.mira, boca: -1.56, bay: [0, -1.52, -.055], gm: [-.78, -.28] },
    smg: { K: 2.0, grip: [0, .015, .03], fore: [0, -.78, .05], butt: [0, .53, .07], mira: .245, boca: -1.36, mag: [0, -.535, -.08], magBox: [-.61, -.45, .04], carga: [-.05, -.33, .17],
      ancla: [.53, .015, -.78, -1.36], dz: [.135, .015, .05, .16], gm: [-1.0, -.62] },
    mg: { K: 1.35, grip: [0, 0, 0], fore: [0, -.6, .005], butt: [0, .31, -.06], mira: .155, boca: -1.32, culata: [0, .15, -.115], mag: [0, -.375, -.14], magBox: [-.44, -.31, -.04], carga: [.045, -.5, .02],
      bip: [0, -1.12, .015], pierna: .42, ancla: [.31, 0, -.6, -1.32], dz: [.005, -.015, .005, .075], gm: [-.86, -.5] }
  };
  var KGLB = { rifle: 1.5, carb: 1.3, G_rifle: 1.84, mg: 1.35, G_bar: 1.9, G_stv: 2.0, sten: 2.0, t99: 1.35, at18: 1.35 }, TIPO = { G_stv: 'smg', mg: 'mg', G_bar: 'mg', sten: 'smg', t99: 'mg', at18: 'mg' };
  /* carabina Ma. 1909 de los zapadores (v50/src/ma1909_v50.js, grupo procedural): puntos en sus coordenadas (boca -0,99, cantonera 0,806) */
  var MA09 = { grip: [0, .3, -.06], butt: [0, .806, -.128], fore: [0, -.45, -.035], boca: -.99, mira: .045,
    pts: [[RP.bolt, [-.066, .238, .0], .1], [RP.boltU, [-.04, .238, .07], .08], [RP.boltB, [-.04, .388, .07], .08], [RP.rec, [0, .12, .045], .07]] };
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
    rk: .95, lk: .7, rs: .03, ls: .03, bip: 0, mag: 0, ri: 1, pv: 1, clipL: 0, apo: 0, bw: 0, sb: 0, sw: 0, sx: 0
  });
  /* port arms: fusil cruzado delante del cuerpo, boca arriba a la izquierda, mano derecha en la garganta de la culata */
  var PORTE = DEF;
  /* reposo del idle: el mismo cruce pero más bajo y suelto */
  var REPOSO = ext(DEF, { g: [-.1, -.08, .19], gd: [.42, .86, .26], ch: [.0, 0, 0], pelR: [.0, 0, 0], re: [-.7, -.7, -.2] });
  /* apuntado de pie: perfil a la derecha, pie izquierdo adelante, culata en el hueco del hombro, mejilla en la culata */
  var APUNTA = ext(DEF, {
    pel: [0, .775, .0], pelR: [.06, -.62, 0], ch: [.12, -.22, .02], hd: [.3, .7, .22], look: 1,
    aim: 1, but: [-.085, .385, .1], ri: 0, lk: .85,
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
    pel: [0, .178, -.05], pelR: [1.5, -.1, .05], ch: [-.3, .08, 0], hd: [-.75, .1, .1], look: 1,
    aim: 1, ap: .02, but: [-.09, .33, .1], ri: 0,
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

  var DISC = ['cn', 'trp', 'cj', 'pc', 'cnr', 'cnt', 'sil', 'lq'];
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
    out[O.bay] = s > .5 ? k2.P[O.bay] : k1.P[O.bay];
    for (var jd = 0; jd < DISC.length; jd++) { var od = O[DISC[jd]]; out[od] = s > .5 ? k2.P[od] : k1.P[od]; }   // utilería de la Yunta y la doctrina: aparece, no se mezcla
    out[O.pv] = s > .5 ? k2.P[O.pv] : k1.P[O.pv]; out[O.clipL] = s > .5 ? k2.P[O.clipL] : k1.P[O.clipL]; out[O.sb] = s > .5 ? k2.P[O.sb] : k1.P[O.sb];   // pistola en la mano / peine en la izquierda: aparecen, no se mezclan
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
    var B = idleBase(st); P.set(B); st.idleIzq = B !== REPOSO; var sd = st.sd;
    respirar(P, t, st, 1);
    /* cambio de peso: cada 6-10 s pasa de una pierna a la otra; la cadera cae del lado libre y esa rodilla se afloja */
    var Tw = 6 + sd[2] * 4, w = sin(t * PI * 2 / Tw + sd[3] * 6), s = sst(w * 1.6 * .5 + .5) * 2 - 1;
    P[O.pel] += .032 * s; P[O.pelR + 2] += -.04 * s; P[O.pel + 1] -= .008 * abs(s); P[O.ch + 2] += .03 * s; P[O.hd + 2] -= .025 * s;
    P[O.f1] -= .01 + sd[4] * .03; P[O.f2] += .01 + sd[5] * .03; P[O.f2 + 2] += sd[6] * .06 - .02;
    /* mirada: lenta, con alguna mirada de costado */
    P[O.hd + 1] += .38 * ruido(t, .21, sd[7] * 6) + .25 * sst((sin(t * .13 + sd[1] * 9) - .7) * 4);
    P[O.hd] += .06 * ruido(t, .17, sd[0] * 5) - .03;
    tic(P, t, st);
  };
  /* idle sin manos cruzadas (tanda 9): el arma en la derecha, al costado o baja adelante, y la izquierda libre o en el guardamanos
     de su lado; nada cruza el cuerpo. Espacio del soldado (gw = gpw = 1). Dos maneras por arma, según la semilla:
     fusil/carabina: «descanso» (culata en el piso junto al pie derecho, la mano en la parte alta del guardamanos) o «en la mano»
     (por la garganta, boca adelante y abajo); subfusil: «colgado» de la empuñadura o «listo bajo» (la izquierda bajo la camisa,
     del lado izquierdo de la línea media); ametralladora: «descanso» o «lista baja». */
  var LIBRE_L = { lw: 0, lfw: 0, lf: [.24, -.27, .035], lm: [-1, 0, .1], lk: .35, lfl: .2, le: [.25, -.1, -1] };
  var F_ORDEN = ext(REPOSO, Object.assign({}, LIBRE_L, { gw: 1, gpw: 1, g: [-.215, .3, .085], gd: [-.04, 1, .07], gu: [0, .07, -1], rp: [0, -.86, .012], rn: [1, 0, .25], rk: .9, rc: .03, rfl: .3, rdv: .2, re: [-.35, -.25, -1] }));
  var F_BAJO = ext(REPOSO, Object.assign({}, LIBRE_L, { gw: 1, gpw: 1, g: [-.2, .79, .1], gd: [.07, -.52, .85], gu: [0, .85, .52], rp: RP.grip, rn: [1, -.35, .3], rk: .92, re: [-.5, -.3, -1] }));
  function idleBase(st) {
    if (A.idleViejo || st.tipo === 'pistola') return REPOSO;
    var v = (st.sd[4] + st.sd[1] * .7) % 1 < .55 ? 0 : 1, I = IDLE_V[st.tipo] || IDLE_V.fusil;
    st.idleV = v; return I[v] || REPOSO;
  }
  /* tics del idle: cada 8-13 s (según la semilla) uno de cinco gestos, elegido por un hash del ciclo:
     0 acomodar el casco, 1 tocar la cartuchera, 2 rascarse la nuca, 3 mirar atrás y aflojar los hombros, 4 acomodar el fusil */
  var TIC_D = [1.9, 1.6, 2.1, 2.4, 1.7];
  function tic(P, t, st) {
    var sd = st.sd, Tt = 8 + sd[5] * 5, x = t + sd[2] * 7, n = Math.floor(x / Tt), ta = x - n * Tt;
    var k = Math.floor(hash(n * 1.7 + sd[3] * 31) * 5) % 5, d = TIC_D[k]; if (ta >= d) return;
    var e = sst(ta / .45) * sst((d - ta) / .45), b = sin(ta / d * PI), b2 = sin(ta / d * PI * 2);
    if (k === 4) {
      add3(P, 'g', .01 * b, .06 * b, .03 * b); add3(P, 'gd', -.08 * b2, .0, .12 * b);
      P[O.lp + 1] += .14 * max(0, b2); P[O.hd] += .2 * b; P[O.hd + 1] -= .3 * b; P[O.ch] += .04 * b; return;
    }
    if (k === 3) { P[O.hd + 1] += 1.05 * e * (sd[6] > .5 ? 1 : -1); P[O.ch + 1] += .2 * e * (sd[6] > .5 ? 1 : -1); P[O.ch] -= .05 * b2; P[O.pel + 1] += .006 * b; return; }
    /* gestos con la mano derecha: el fusil queda en la izquierda (se arrima al cuerpo) */
    var T0 = k === 0 ? TIC_CASCO : k === 1 ? TIC_CART : TIC_NUCA, w = e;
    if (st.idleIzq) {
      /* idle de tanda 9 (el arma en la derecha, la izquierda libre): el gesto lo hace la izquierda, en espejo */
      for (j = 0; j < 3; j++) { var sg = j ? 1 : -1; P[O.lf + j] += (sg * T0[j] - P[O.lf + j]) * w; P[O.lm + j] += (sg * T0[3 + j] - P[O.lm + j]) * w; P[O.le + j] += (sg * T0[9 + j] - P[O.le + j]) * w; }
      P[O.lk] += (T0[6] - P[O.lk]) * w; P[O.hd] += T0[7] * w; P[O.hd + 1] -= T0[8] * w;
      if (k === 0) P[O.lf + 2] += .015 * b2;
      return;
    }
    P[O.rw] = 1 - w; for (var j = 0; j < 3; j++) { P[O.rf + j] += (T0[j] - P[O.rf + j]) * w; P[O.rm + j] += (T0[3 + j] - P[O.rm + j]) * w; }
    P[O.rk] += (T0[6] - P[O.rk]) * w; P[O.hd] += T0[7] * w; P[O.hd + 1] += T0[8] * w; add3(P, 'g', .02 * w, .03 * w, .0);
    P[O.re] += (T0[9] - P[O.re]) * w; P[O.re + 1] += (T0[10] - P[O.re + 1]) * w; P[O.re + 2] += (T0[11] - P[O.re + 2]) * w;
    if (k === 0) P[O.rf + 2] += .015 * b2;            // tira del ala hacia adelante
  }
  /* [rf (pecho) x3, palma x3, cierre, cabeza x, cabeza y, polo del codo x3] */
  var TIC_CASCO = [-.07, .64, .13, 0, -.4, -1, .55, .12, .05, -1, -.1, .2], TIC_CART = [-.09, -.12, .17, .2, 0, -1, .7, .35, .1, -1, -.6, .1], TIC_NUCA = [-.05, .5, -.07, .5, 0, 1, .4, .3, -.1, -1, .4, -.3];
  EST.apuntar = function (P, t, st, o) {
    P.set(APUNTA); var sd = st.sd;
    respirar(P, t, st, .5); if (typeof fatiga === 'function') fatiga(P, t, st, o);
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
      P[O.pel + 1] = M.py + M.bob * cos(2 * a) * (M.kick ? -1 : 1); P[O.pel] = -.022 * cos(a);
      P[O.pelR] = M.lean + .02 * cos(2 * a); P[O.pelR + 1] = -.1 * sin(a) * (M.kick ? 1.3 : 1); P[O.pelR + 2] = -.035 * cos(a);
      P[O.ch + 1] = .07 * sin(a); P[O.ch + 2] = .02 * cos(a); P[O.ch] += M.kick ? .05 : 0;
      P[O.hd + 1] = -P[O.ch + 1] - P[O.pelR + 1] + .1 * ruido(t, .3, sd[3] * 6); P[O.hd] += -(M.lean * .7) + .02 * cos(2 * a);
      /* el fusil acompaña con un poco de retraso */
      P[O.g + 1] += M.bob * .5 * cos(2 * a - .8); P[O.g] += .008 * cos(a - .6);
      /* mano libre (arma al hombro): el brazo se balancea contra la pierna del mismo lado */
      if (P[O.lw] < .5) { P[O.lf + 2] += .13 * cos(a) * (M.kick ? 1.4 : 1); P[O.lf + 1] += .02 * abs(sin(a)); }
      if (P[O.rw] < .5) { P[O.rf + 2] -= .13 * cos(a) * (M.kick ? 1.4 : 1); P[O.rf + 1] += .02 * abs(sin(a)); }   // pistola enfundada: los dos brazos sueltos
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
  /* suprimido: agachado, cabeza metida entre los hombros, fusil abrazado contra el pecho; respingos */
  var SUPR = ext(AGACHA, { ch: [.48, -.05, 0], hd: [.15, .1, 0], g: [-.06, .1, .2], gd: [.35, .9, .35], gu: [.2, .1, -1], pel: [0, .47, -.04], re: [-.8, -.6, -.3], le: [.6, -.8, -.1], rn: [1, -.4, .35], ln: [-.15, 0, 1], lp: RP.fore });
  EST.suprimido = function (P, t, st) {
    P.set(SUPR); respirar(P, t * 1.8, st, 1.3); var sd = st.sd, r = max(0, ruido(t, 7, sd[1] * 9) - .55);
    P[O.ch] += .1 * r; P[O.hd] += .12 * r; P[O.pel + 1] -= .02 * r; P[O.hd + 1] += .25 * ruido(t, .9, sd[7] * 6);
  };
  /* capa de supresión sobre cualquier estado (o.sup 0..1): se encoge, baja la cabeza, respinga */
  function suprimir(P, t, st, k) {
    /* tanda 11: sin saltos ni temblor. Antes el ruido iba a 6,5 Hz sobre pecho y cabeza (0,1 rad: se veía vibrar) y la cadera
       bajaba 5 cm de golpe sólo si estaba por encima de 0,6 (agachado al caminar cruzaba ese borde en cada paso) */
    if (k <= 0) return; var r = max(0, ruido(t, 1.8, st.sd[1] * 9) - .5), kp = sst(lim((P[O.pel + 1] - .52) / .12, 0, 1));
    P[O.pel + 1] -= .05 * k * kp;
    P[O.ch] += (.16 + .05 * r) * k; P[O.hd] += (.12 + .06 * r) * k; P[O.hd + 1] *= 1 - .5 * k; P[O.g + 1] -= .02 * k;
  }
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
    P[O.pel] = -.035 * d; P[O.pel + 1] = .18 + .02 * abs(d); respirar(P, t, st, .5);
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
  var S_GR = { rp: PS.grip, rn: [1, 0, .1], rfl: .25, rdv: .1, rk: .82, rc: .038, lp: PS.fore, ln: [-.15, 0, 1], lk: .9, lfl: .4 };
  var S_APUNTA = ext(APUNTA, S_GR);
  var S_APK = ext(APK, S_GR);
  var S_REPOSO = ext(REPOSO, S_GR);
  S_REPOSO = ext(S_REPOSO, { g: [-.13, -.04, .22], gd: [.22, -.55, 1], gu: [0, 1, .45], re: [-.8, -.6, -.2], le: [.5, -.9, -.1], lp: [0, -.5, .04] });   // en reposo la izquierda toma la camisa delante del cargador
  var S_PORTE = ext(S_REPOSO, { g: [-.12, .0, .23], gd: [.25, -.3, 1], gu: [0, 1, .3] });
  var S_TROTE = ext(TROTE, S_GR); S_TROTE = ext(S_TROTE, { g: [-.1, .1, .22], gd: [.5, .85, .25], gu: [.2, .1, -1], rn: [1, -.2, .2] });
  /* tiro desde la cadera: culata bajo el brazo, boca adelante, cuerpo un poco agachado */
  var S_CADERA = ext(APUNTA, S_GR);
  S_CADERA = ext(S_CADERA, { aim: 0, look: 0, g: [-.16, .02, .17], gd: [.06, .0, 1], gu: [0, 1, 0], pel: [0, .76, 0], pelR: [.1, -.3, 0], ch: [.1, -.05, 0], hd: [.1, .32, 0],
    re: [-1, -.4, -.6], le: [.5, -1, .1], f1: [-.14, .07, -.13], f1r: [0, -.7, 0], k1: [-.5, 0, .9], f2: [.12, .07, .18], f2r: [0, -.2, 0], k2: [0, 0, 1] });
  var EST_SMG = {
    idle: function (P, t, st, o) { EST.idle(P, t, st, o); if (!st.idleIzq) copiar(P, S_REPOSO, ['g', 'gd', 'gu', 'rp', 'rn', 'rfl', 'rdv', 'rk', 'rc', 'lp', 'ln', 'lk', 'lfl', 're', 'le'], idleMov(t, st)); },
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
  var M_GR = { rp: PM.grip, rn: [1, -.4, .35], rk: .82, rc: .04, lp: PM.fore, ln: [-.15, 0, 1], lk: .85, lfl: .45 };
  var M_APUNTA = ext(ext(APUNTA, M_GR), { pel: [0, .77, .02], pelR: [.1, -.55, 0], ch: [.16, -.22, .02], f2: [.15, .07, .2] });
  var M_APK = ext(APK, M_GR);
  var M_REPOSO = ext(ext(REPOSO, M_GR), { g: [-.13, -.12, .17], gd: [.2, -.55, 1], gu: [0, 1, .45], re: [-.7, -.7, -.2], le: [.4, -1, -.1], lp: [0, -.3, .01] });   // en reposo la izquierda sobre el cajón, delante del cargador
  /* al hombro: el cajón sobre el hombro derecho, la boca atrás y arriba, la mano derecha en la garganta delante; el brazo izquierdo libre */
  var M_HOMBRO = ext(DEF, M_GR); M_HOMBRO = ext(M_HOMBRO, { g: [-.14, .33, .16], gd: [-.05, .45, -1], gu: [0, 1, .35], rn: [1, 0, -.4], re: [-.4, -1, .3], rfl: .5,
    lw: 0, lf: [.235, -.3, .04], lm: [-1, 0, .2], lk: .35, le: [.3, -.6, -1] });
  /* a la cadera: arma colgada al costado derecho, boca adelante (tiro en marcha) */
  var M_CADERA = ext(S_CADERA, M_GR); M_CADERA = ext(M_CADERA, { g: [-.15, -.02, .06], gd: [.05, .06, 1], gu: [0, 1, 0], pelR: [.06, -.3, 0], ch: [.04, -.05, 0], lp: [0, -.47, .005] });
  /* tumbado con bípode: culata al hombro, mano izquierda bajo la culata, patas abiertas en el piso */
  var M_TUMBA = ext(TUMBA, M_GR); M_TUMBA = ext(M_TUMBA, { bip: 1, lp: PM.culata, ln: [0, 0, 1], lk: .85, le: [.3, -1, .1], lc: .045, ap: 0, pel: [0, .18, -.12], g: [-.12, .18, .62] });
  var M_TUMBA_Q = ext(TUMBA_Q, M_GR); M_TUMBA_Q = ext(M_TUMBA_Q, { bip: 0, lp: PM.fore, g: [-.13, .17, .55] });
  /* idle de tanda 9 por arma (ver idleBase) */
  var S_COLG = ext(S_REPOSO, Object.assign({}, LIBRE_L, { gw: 1, gpw: 1, g: [-.21, .78, .08], gd: [.03, -.85, .53], gu: [0, .53, .85], rp: PS.grip, rn: [1, -.2, .2], rk: .85, re: [-.5, -.3, -1] }));
  var S_BAJO = ext(S_REPOSO, { gw: 1, gpw: 1, g: [-.075, .97, .17], gd: [.3, -.42, .86], gu: [0, .89, .45], rp: PS.grip, rn: [1, -.2, .1], re: [-.6, -.4, -.7], lw: 1, lp: [0, -.5, .04], ln: [-.15, 0, 1], lk: .9, lfl: .4, le: [.6, -.7, -.2] });
  var M_ORDEN = ext(M_REPOSO, Object.assign({}, LIBRE_L, { gw: 1, gpw: 1, g: [-.225, .27, .1], gd: [-.03, 1, .06], gu: [0, .06, -1], rp: [0, -.8, .02], rn: [1, 0, .25], rk: .9, rc: .03, rfl: .3, rdv: .2, re: [-.35, -.25, -1] }));
  var M_BAJO = ext(M_REPOSO, { gw: 1, gpw: 1, g: [-.085, .95, .15], gd: [.3, -.4, .87], gu: [0, .9, .43], rp: PM.grip, rn: [1, -.4, .35], re: [-.6, -.4, -.7], lw: 1, lp: [0, -.3, .01], ln: [-.15, 0, 1], lk: .85, lfl: .45, le: [.6, -.7, -.2] });
  var IDLE_V = { fusil: [F_ORDEN, F_BAJO], smg: [S_COLG, S_BAJO], mg: [M_ORDEN, M_BAJO] };
  var EST_MG = {
    idle: function (P, t, st, o) { EST.idle(P, t, st, o); if (!st.idleIzq) copiar(P, M_REPOSO, ['g', 'gd', 'gu', 'rp', 'rn', 'rfl', 'rdv', 'rk', 'rc', 'lp', 'ln', 'lk', 'lfl', 're', 'le'], idleMov(t, st)); },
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
    [1.3, { lp: PM.culata, ln: [0, 0, 1], lk: .85, le: [.3, -1, .1], aim: 1, look: 1, ap: 0, lc: .045, pel: [0, .18, -.12] }],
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

  /* AT-18 (tanda 11, modelo T-Gewehr): tiro a tiro con cerrojo. Después de cada disparo la mano derecha deja la empuñadura,
     levanta y tira atrás la manija (a la derecha del cajón), saca un cartucho de la cartuchera del pecho, lo mete en la recámara,
     empuja la manija adelante y abajo y vuelve a la empuñadura. Se pone encima de la postura que tenga (tumbado, de rodilla,
     de pie, en el parapeto): sólo cambia el brazo derecho, el retroceso y el cartucho en la mano (canal clip). */
  var AT_B = PM.carga, AT_K = ['rp', 'rn', 'rc', 're', 'rk', 'rfl', 'rdv', 'ri', 'clip'];
  var C_AT_CERR = clip(M_TUMBA, [
    [0, {}],
    [.32, {}],
    [.52, { rp: [AT_B[0] - .02, AT_B[1], AT_B[2] - .01], rn: [.7, 0, -.7], rk: .9, rc: .05, re: [-1, -.5, -.1] }],
    [.66, { rp: [AT_B[0] - .03, AT_B[1], AT_B[2] + .06], rn: [.5, 0, -.85] }],
    [.86, { rp: [AT_B[0] - .03, AT_B[1] + .14, AT_B[2] + .06], rn: [.5, .1, -.85] }],
    [1.12, { rp: [PM.grip[0] - .16, PM.grip[1] + .04, PM.grip[2] - .14], rn: [.2, 0, -1], rk: .95, re: [-.9, -.4, .4] }],   // a la cartuchera (al costado derecho del cajón)
    [1.3, { clip: 1 }],
    [1.6, { rp: [AT_B[0] - .01, AT_B[1] + .06, AT_B[2] + .05], rn: [.4, 0, -.9], rk: .8 }],
    [1.78, { rp: [AT_B[0] - .01, AT_B[1] + .03, AT_B[2] + .03] }],
    [1.86, { clip: 0 }],
    [2.0, { rp: [AT_B[0] - .03, AT_B[1] + .14, AT_B[2] + .06], rn: [.5, .1, -.85], rk: .9 }],
    [2.2, { rp: [AT_B[0] - .03, AT_B[1], AT_B[2] + .06] }],
    [2.36, { rp: [AT_B[0] - .02, AT_B[1], AT_B[2] - .01], rn: [.7, 0, -.7] }],
    [2.62, { rp: PM.grip, rn: [1, -.4, .35], rk: .82, rc: .04, re: M_TUMBA.subarray(O.re, O.re + 3) }],
    [2.75, {}]
  ], 'tumbado');
  A.AT_CERR = C_AT_CERR.dur;
  var AT_TIRO = { disparo: 1, disparo_tumbado: 1, mg_apoyo_disparo: 1, tumbado: 1, bipode: 1, apuntar: 1, apuntar_agachado: 1, cadera: 1, mg_apoyo: 1, disparo_arriba: 1, disparo_lado: 1, asomar_arriba: 1, asomar_lado: 1, idle: 1, alerta: 1 };
  var _atT = null;
  function atCerrojo(P, st, o) {
    var x = o && o.tiro != null ? o.tiro : -1; if (!(x >= 0) || x >= C_AT_CERR.dur) return;
    if (!_atT) _atT = new Float32Array(P.length);
    /* el clip es absoluto para el brazo derecho: se mezcla con la postura de base al entrar y al salir */
    evalClip(C_AT_CERR, x, _atT); var w = sst(min(1, (x - .25) / .22)) * sst(min(1, (C_AT_CERR.dur - x) / .2));
    for (var i = 0; i < AT_K.length; i++) { var k = AT_K[i], j = O[k], n = SZ[k]; if (j == null) continue; for (var q = 0; q < n; q++) P[j + q] = k === 'clip' ? (w > .5 ? _atT[j + q] : P[j + q]) : P[j + q] + (_atT[j + q] - P[j + q]) * w; }
    /* retroceso del 13,2 mm: patada larga del hombro y el arma */
    if (x < .35) { var r = sin(min(1, x / .35) * PI) * (1 - x / .35); P[O.ap] -= .12 * r; P[O.ch] -= .05 * r; P[O.pel + 2] -= .03 * r; }
  }

  /* ======================= bayoneta (fusil y carabina; subfusil y ametralladora: culatazo) =======================
     Temporización tomada de BAY50 (desenvainar ,6 s, calar 1 s; estocada: armado 24 %, golpe 16 %, pausa 10 %,
     recuperación 50 %), llevada a este esqueleto: la mano derecha saca la hoja de la vaina (cadera izquierda) con el
     fusil apoyado en el suelo y sostenido por la izquierda, la calza en la boca y la empuja hasta que traba. */
  var PB = PF.fusil.bay, BGY = .055;            // montaje en el arma; centro de la empuñadura respecto del anillo (espacio del soldado)
  var BGP = .095;                               // el mismo largo en unidades del perfil del V98 (.055 / ,579)
  var B_ENT = [PB[0], PB[1] - .22 + BGP, PB[2]], B_ASI = [PB[0], PB[1] + BGP, PB[2]];
  /* en guardia: fusil cruzado bajo, boca a la altura de la garganta del rival, pie izquierdo adelante, rodillas flojas */
  var GUARDIA = ext(DEF, {
    g: [-.07, -.04, .24], gd: [.62, .42, .66], gu: [-.3, 1, -.1], rp: RP.grip, rn: [1, -.3, .4], rfl: .3, rdv: .2, re: [-1, -.5, -.2],
    lp: [0, -.42, 0], ln: [-.2, 0, 1], le: [.6, -1, .2], lc: .05, lk: .7,
    pel: [0, .74, 0], pelR: [.16, -.5, 0], ch: [.1, .02, 0], hd: [-.02, .48, .05],
    f1: [-.14, .07, -.2], f1r: [0, -.75, 0], k1: [-.7, 0, .7], f2: [.13, .07, .24], f2r: [0, -.3, 0], k2: [-.15, 0, 1]
  });
  /* carga: el mismo agarre más alto y adelante, cabeza arriba (grito) */
  var CARGA = ext(GUARDIA, { g: [-.07, .02, .26], gd: [.6, .48, .7], hd: [-.32, .45, .05], ch: [.14, .02, 0] });
  /* calar: fusil al suelo delante del pie izquierdo, la izquierda arriba del cañón; la derecha a la vaina */
  var CALAR_G = { rw: 0, rf: [-.17, -.22, .08], rm: [1, 0, .2], rk: .4, gw: 1, gpw: 1, g: [.1, .27, .3], gd: [-.04, 1, .08], gu: [0, 0, -1], lp: [0, -1.22, 0], ln: [-1, 0, -.2], lk: .95, lc: .045, le: [.7, -.6, -.4], aim: 0, look: 0 };
  var C_CALAR = clip(PORTE, [
    [0, {}],
    [.4, CALAR_G],
    [.6, { rw: 0, rfw: 1, rv: 1, rf: [.12, .96, -.01], rm: [.4, -1, 0], rk: .3, rfl: .1, rdv: 0, re: [-1, -.2, .4], ch: [.18, .3, 0], hd: [.5, .3, 0], pel: [0, .77, 0] }],
    [.78, { rk: 1 }],
    [.86, { bay: 1, bo: 0 }],
    [1.1, { rv: 0, rf: [.13, 1.22, .02], rm: [.4, -1, 0], ch: [.1, .15, 0], hd: [.35, .2, 0] }],
    [1.38, { rw: 1, rfw: 0, rp: B_ENT, rn: [.2, 0, 1], bo: 1, rk: .9, re: [-1, -.5, .2], ch: [.12, .05, 0], hd: [.3, .15, 0] }],
    [1.48, { bay: 2, bk: 1 }],
    [1.7, { bk: 0, rp: B_ASI }],
    [1.78, { rp: [B_ASI[0], B_ASI[1] + .02, B_ASI[2]] }],
    [1.9, { rp: B_ASI }],
    [2.12, { rp: RP.grip, rn: DEF.subarray(O.rn, O.rn + 3), rk: .95, re: DEF.subarray(O.re, O.re + 3), hd: [0, 0, 0], ch: [.02, 0, 0] }],
    [2.55, sparse(GUARDIA)]
  ], 'guardia');
  /* estocada larga: armado atrás (peso en la pierna de atrás), golpe con zancada del pie izquierdo, pausa en el
     impacto, recuperación con paso atrás */
  var EST_GOLPE = { g: [-.05, .05, .36], gd: [.5, .52, .8], pel: [0, .69, .2], pelR: [.34, -.38, 0], ch: [.2, .0, 0], hd: [-.2, .42, .05],
    f2: [.13, .07, .56], f2r: [0, -.25, 0], k2: [-.1, 0, 1], f1: [-.14, .1, -.26], f1r: [.45, -.75, 0], t1: -.5, re: [-1, -.3, -.3], le: [.5, -1, .3] };
  var C_ESTOCADA = clip(GUARDIA, [
    [0, {}],
    [.24, { g: [-.1, -.08, .1], gd: [.6, .45, .65], pel: [0, .72, -.07], pelR: [.1, -.62, 0], ch: [.06, .12, 0], f2: [.13, .07, .22] }],
    [.4, EST_GOLPE],
    [.5, { g: [-.05, .02, .34] }],
    [.74, { f2: [.13, .13, .4], pel: [0, .73, .08], pelR: [.2, -.45, 0], g: [-.07, -.02, .26] }],
    [1.0, sparse(GUARDIA)]
  ], 'guardia');
  var C_ESTOCADA_C = clip(GUARDIA, [
    [0, {}],
    [.13, { g: [-.09, -.06, .16], pel: [0, .73, -.03] }],
    [.26, { g: [-.06, .0, .33], gd: [.55, .33, .76], pel: [0, .72, .07], pelR: [.24, -.42, 0], ch: [.15, .0, 0] }],
    [.33, { g: [-.06, .0, .31] }],
    [.6, sparse(GUARDIA)]
  ], 'guardia');
  /* culatazo: el cuerpo se carga a la derecha, el fusil gira y la cantonera sube al frente (a la cara), paso del pie derecho */
  var C_CULATAZO = clip(GUARDIA, [
    [0, {}],
    [.2, { g: [-.13, -.02, .12], gd: [.7, .55, .45], ch: [.08, -.2, 0], pelR: [.12, -.7, 0], pel: [0, .73, -.04] }],
    [.3, { gd: [1, .25, .15], g: [-.1, .08, .2], ch: [.1, .1, 0] }],
    [.4, { g: [-.03, .3, .3], gd: [.25, -.7, -.65], gu: [-.2, -.3, 1], ch: [.15, .45, 0], pelR: [.25, -.1, 0], pel: [0, .72, .14], f1: [-.13, .07, .2], f1r: [0, -.2, 0], k1: [-.2, 0, 1], hd: [-.1, .1, 0] }],
    [.5, { g: [-.03, .28, .29] }],
    [.72, { g: [-.08, .06, .22], gd: [.9, .3, .3], gu: [-.3, 1, -.1], ch: [.1, .1, 0], f1: [-.14, .12, -.05] }],
    [1.0, sparse(GUARDIA)]
  ], 'guardia');
  /* parada: la boca barre a la izquierda y arriba (desvía la hoja del rival) y vuelve */
  var C_PARADA = clip(GUARDIA, [
    [0, {}],
    [.14, { gd: [.95, .75, .25], g: [-.04, .03, .25], ch: [.1, .15, 0], pelR: [.16, -.4, 0] }],
    [.28, { gd: [.9, .7, .3] }],
    [.7, sparse(GUARDIA)]
  ], 'guardia');
  /* sacar la hoja: pie adelante clavado, dos tirones (el segundo con giro del fusil) y vuelta a la guardia */
  var C_SACAR = clip(ext(GUARDIA, EST_GOLPE), [
    [0, {}],
    [.15, { g: [-.05, .0, .34], ch: [.12, .0, 0], pelR: [.25, -.38, 0] }],
    [.3, { g: [-.1, -.04, .2], pel: [0, .72, .06], pelR: [.05, -.42, 0], ch: [-.05, .05, 0] }],
    [.4, { g: [-.07, -.02, .27] }],
    [.56, { g: [-.12, -.05, .14], cant: .35, pel: [0, .73, -.02], pelR: [0, -.48, 0], ch: [-.1, .08, 0] }],
    [.68, { cant: 0 }],
    [.85, { f2: [.13, .13, .32] }],
    [1.05, sparse(GUARDIA)]
  ], 'guardia');
  CLIPS.calar = C_CALAR; CLIPS.estocada = C_ESTOCADA; CLIPS.estocada_corta = C_ESTOCADA_C; CLIPS.culatazo = C_CULATAZO; CLIPS.parada = C_PARADA; CLIPS.sacar = C_SACAR;
  EST.guardia = function (P, t, st) {
    P.set(GUARDIA); respirar(P, t, st, 1); var sd = st.sd;
    /* la boca busca al rival: pequeño vaivén, peso que se acomoda */
    P[O.gd] += .04 * ruido(t, .9, sd[1] * 5); P[O.gd + 1] += .03 * ruido(t, .7, sd[2] * 5);
    P[O.pel + 2] += .015 * ruido(t, .5, sd[3] * 5); P[O.hd + 1] += .1 * ruido(t, .35, sd[7] * 6);
  };
  MARCHAS.avance_guardia = { v: 1.0, S: 1.0, beta: .62, h: .07, base: GUARDIA, py: .75, bob: .01, lean: .16, sw: .12 };
  MARCHAS.carga = { v: 3.2, S: 1.75, beta: .36, h: .18, base: CARGA, py: .77, bob: .026, lean: .3, sw: .09, kick: 1 };
  EST.avance_guardia = marcha('avance_guardia'); EST.carga = marcha('carga');
  /* ======================= variantes procedurales (tanda 4) =======================
     Bayoneta: estocadas a la cara, al vientre, de abajo hacia arriba y de punta con paso largo; culatazo horizontal y
     vertical (hacia abajo); finta; combinación estocada + culatazo. PROCSOLD elige una por uso (semilla, estrés) y le
     cambia amplitud (o.amp) y tiempo (o.ritmo). */
  var C_EST_CARA = clip(GUARDIA, [
    [0, {}],
    [.26, { g: [-.1, -.02, .1], gd: [.55, .62, .55], pel: [0, .73, -.07], pelR: [.1, -.62, 0], ch: [.04, .12, 0], f2: [.13, .07, .22] }],
    [.42, Object.assign({}, EST_GOLPE, { g: [-.05, .22, .36], gd: [.32, 1.05, .62], ch: [.06, .0, 0], pelR: [.22, -.38, 0], hd: [-.3, .42, .05] })],
    [.52, { g: [-.05, .2, .34] }],
    [.78, { f2: [.13, .13, .4], pel: [0, .73, .08], pelR: [.2, -.45, 0], g: [-.07, .0, .26] }],
    [1.05, sparse(GUARDIA)]
  ], 'guardia');
  var C_EST_VIENTRE = clip(GUARDIA, [
    [0, {}],
    [.22, { g: [-.1, -.1, .12], gd: [.62, .3, .7], pel: [0, .71, -.06], pelR: [.12, -.6, 0], ch: [.1, .12, 0] }],
    [.38, Object.assign({}, EST_GOLPE, { g: [-.05, -.06, .36], gd: [.5, .18, .86], pel: [0, .66, .2], ch: [.3, .0, 0], hd: [-.05, .42, .05] })],
    [.48, { g: [-.05, -.07, .34] }],
    [.74, { f2: [.13, .13, .4], pel: [0, .72, .08], pelR: [.2, -.45, 0], g: [-.07, -.05, .26] }],
    [1.0, sparse(GUARDIA)]
  ], 'guardia');
  var C_EST_ARRIBA = clip(GUARDIA, [
    [0, {}],
    [.28, { g: [-.1, -.2, .14], gd: [.6, .05, .8], pel: [0, .68, -.04], pelR: [.12, -.55, 0], ch: [.22, .1, 0], hd: [-.1, .45, .05], k1: [-.7, 0, .9] }],
    [.44, Object.assign({}, EST_GOLPE, { g: [-.05, .1, .36], gd: [.42, .85, .55], pel: [0, .72, .18], ch: [.02, .0, 0], hd: [-.3, .42, .05] })],
    [.54, { g: [-.05, .12, .34], gd: [.4, .9, .5] }],
    [.8, { f2: [.13, .13, .4], pel: [0, .73, .08], pelR: [.2, -.45, 0], g: [-.07, -.02, .26] }],
    [1.1, sparse(GUARDIA)]
  ], 'guardia');
  var C_EST_LARGA = clip(GUARDIA, [
    [0, {}],
    [.3, { g: [-.11, -.08, .08], gd: [.6, .45, .62], pel: [0, .72, -.1], pelR: [.08, -.66, 0], ch: [.04, .14, 0], f2: [.13, .07, .2] }],
    [.5, Object.assign({}, EST_GOLPE, { g: [-.04, .1, .42], gd: [.44, .9, .8], pel: [0, .64, .34], pelR: [.4, -.34, 0], ch: [.26, .0, 0], f2: [.13, .07, .78], f1: [-.14, .12, -.3], f1r: [.6, -.75, 0], t1: -.7 })],
    [.62, { g: [-.04, .03, .38] }],
    [.92, { f2: [.13, .15, .5], pel: [0, .72, .14], pelR: [.22, -.45, 0], g: [-.07, -.02, .26] }],
    [1.3, sparse(GUARDIA)]
  ], 'guardia');
  /* culatazo horizontal: la culata barre de derecha a izquierda a la altura de la cabeza (giro de cadera) */
  var C_CUL_H = clip(GUARDIA, [
    [0, {}],
    [.24, { g: [-.16, .02, .1], gd: [.95, .3, .1], gu: [-.1, 1, .1], ch: [.06, -.45, 0], pelR: [.1, -.95, 0], pel: [0, .73, -.04] }],
    [.4, { g: [.02, .18, .28], gd: [-.2, .25, -.95], gu: [0, 1, 0], ch: [.1, .4, 0], pelR: [.2, -.05, 0], pel: [0, .72, .1], f1: [-.13, .07, .16], f1r: [0, -.1, 0], k1: [-.2, 0, 1], hd: [-.1, .05, 0] }],
    [.5, { g: [.06, .17, .26], gd: [-.5, .2, -.85] }],
    [.75, { g: [-.08, .04, .22], gd: [.9, .3, .3], gu: [-.3, 1, -.1], ch: [.1, .1, 0], f1: [-.14, .12, -.05] }],
    [1.05, sparse(GUARDIA)]
  ], 'guardia');
  /* culatazo vertical: el fusil sube con la boca arriba y la cantonera baja de golpe (sobre un rival caído o agachado) */
  var C_CUL_V = clip(GUARDIA, [
    [0, {}],
    [.28, { g: [-.06, .36, .2], gd: [.15, .95, -.25], gu: [0, .2, 1], ch: [-.05, .05, 0], pel: [0, .76, -.04], pelR: [.0, -.4, 0], hd: [-.25, .3, 0], re: [-1, .3, -.3], le: [.6, .2, .2] }],
    [.42, { g: [-.04, -.12, .3], gd: [.1, .95, .2], gu: [0, -.2, 1], ch: [.42, .05, 0], pel: [0, .64, .12], pelR: [.3, -.35, 0], hd: [.35, .3, 0], f2: [.13, .07, .34], k1: [-.4, 0, .9] }],
    [.5, { g: [-.04, -.1, .29] }],
    [.78, { g: [-.07, .0, .24], gd: [.6, .5, .6], gu: [-.3, 1, -.1], ch: [.12, .05, 0], pel: [0, .73, .04], hd: [0, .45, .05], re: [-1, -.5, -.2], le: [.6, -1, .2] }],
    [1.1, sparse(GUARDIA)]
  ], 'guardia');
  /* finta: amaga media estocada, vuelve y entra de verdad */
  var C_FINTA = clip(GUARDIA, [
    [0, {}],
    [.16, { g: [-.08, -.02, .26], gd: [.55, .4, .76], pel: [0, .72, .06], pelR: [.2, -.48, 0] }],
    [.3, { g: [-.1, -.06, .14], gd: [.62, .48, .62], pel: [0, .73, -.06], pelR: [.1, -.62, 0], ch: [.06, .12, 0] }],
    [.48, EST_GOLPE],
    [.58, { g: [-.05, .02, .34] }],
    [.84, { f2: [.13, .13, .4], pel: [0, .73, .08], pelR: [.2, -.45, 0], g: [-.07, -.02, .26] }],
    [1.15, sparse(GUARDIA)]
  ], 'guardia');
  /* combinación: estocada y, sin volver a la guardia, culatazo ascendente */
  var C_COMBO = clip(GUARDIA, [
    [0, {}],
    [.24, { g: [-.1, -.08, .1], gd: [.6, .45, .65], pel: [0, .72, -.07], pelR: [.1, -.62, 0], ch: [.06, .12, 0], f2: [.13, .07, .22] }],
    [.4, EST_GOLPE],
    [.5, { g: [-.05, .02, .34] }],
    [.68, { g: [-.13, -.02, .14], gd: [.7, .55, .45], ch: [.08, -.2, 0], pelR: [.12, -.7, 0], pel: [0, .71, .1] }],
    [.78, { gd: [1, .25, .15], g: [-.1, .08, .22], ch: [.1, .1, 0] }],
    [.88, { g: [-.03, .3, .32], gd: [.25, -.7, -.65], gu: [-.2, -.3, 1], ch: [.15, .45, 0], pelR: [.25, -.1, 0], pel: [0, .71, .2], f1: [-.13, .07, .26], f1r: [0, -.2, 0], k1: [-.2, 0, 1], hd: [-.1, .1, 0] }],
    [.98, { g: [-.03, .28, .31] }],
    [1.25, { g: [-.08, .06, .22], gd: [.9, .3, .3], gu: [-.3, 1, -.1], ch: [.1, .1, 0], f1: [-.14, .12, -.05], f2: [.13, .1, .36], pel: [0, .73, .08] }],
    [1.6, sparse(GUARDIA)]
  ], 'guardia');
  CLIPS.estocada_cara = C_EST_CARA; CLIPS.estocada_vientre = C_EST_VIENTRE; CLIPS.estocada_arriba = C_EST_ARRIBA; CLIPS.estocada_larga = C_EST_LARGA;
  CLIPS.culatazo_h = C_CUL_H; CLIPS.culatazo_v = C_CUL_V; CLIPS.finta = C_FINTA; CLIPS.combo = C_COMBO;
  A.MELEE = ['estocada', 'estocada_corta', 'estocada_cara', 'estocada_vientre', 'estocada_arriba', 'estocada_larga', 'finta', 'combo', 'culatazo', 'culatazo_h', 'culatazo_v'];
  var MELEE = {}; A.MELEE.forEach(function (k) { MELEE[k] = 1; });
  var AMP = ['g', 'gd', 'pel', 'pelR', 'ch', 'f1', 'f2'];
  /* amplitud: lo que el golpe se aparta de la guardia, escalado */
  function amplitud(P, a) { for (var i = 0; i < AMP.length; i++) { var j = O[AMP[i]]; for (var q = 0; q < 3; q++) P[j + q] = GUARDIA[j + q] + (P[j + q] - GUARDIA[j + q]) * a; } }

  /* Apuntado: de pie con el codo alto o bajo y el peso adelante o atrás, asomado desde una cobertura, rodilla en tierra,
     sentado. Todas con respiración y deriva por cansancio (crece con el tiempo apuntando). */
  var AP_V = {
    apuntar_codo_alto: ext(APUNTA, { re: [-1, .3, -.35], ch: [.12, -.24, -.02] }),
    apuntar_codo_bajo: ext(APUNTA, { re: [-.55, -1, -.1], ch: [.14, -.2, .05], hd: [.32, .7, .2] }),
    apuntar_adelante: ext(APUNTA, { pel: [0, .765, .035], ch: [.22, -.22, .02], f2: [.13, .07, .25], f1: [-.11, .07, -.22], k2: [-.2, 0, 1], hd: [.22, .7, .22] }),
    apuntar_atras: ext(APUNTA, { pel: [0, .782, -.03], ch: [.03, -.24, .02], pelR: [-.02, -.62, 0], f2: [.13, .07, .12], hd: [.38, .7, .22] }),
    apuntar_cobertura: ext(APUNTA, { pel: [-.05, .755, 0], pelR: [.06, -.62, -.1], ch: [.12, -.2, -.3], hd: [.3, .7, .05], f1: [-.2, .07, -.15], f2: [.06, .07, .16], k1: [-.9, 0, .5] }),
    apuntar_rodilla: ext(APUNTA, { pel: [0, .47, -.02], pelR: [.06, -.55, 0], ch: [.1, -.2, .02], hd: [.3, .66, .22],
      f1: [-.12, .1, -.4], f1r: [1.05, -.4, 0], t1: -1.0, k1: [-.2, -1, .25], f2: [.12, .07, .3], f2r: [0, -.25, 0], k2: [.1, .3, 1], le: [.35, -1, .4] }),
    apuntar_sentado: ext(APUNTA, { pel: [0, .17, -.05], pelR: [-.18, -.45, 0], ch: [.42, -.2, .02], hd: [.15, .62, .22],
      f1: [-.16, .08, .42], f1r: [-.25, -.5, 0], k1: [-.3, 1, .4], f2: [.16, .08, .48], f2r: [-.25, .1, 0], k2: [.2, 1, .4], re: [-.6, -1, .1], le: [.25, -1, .5] })
  };
  function fatiga(P, t, st, o) {
    var sd = st.sd, k = min(1, t / 14) * (.6 + .8 * sd[6]), f = PI * 2 / (3.6 + sd[0]), b = sin(t * f + sd[1] * 6);
    /* respiración: la boca sube y baja con el aire; deriva lenta que crece con el cansancio; temblor fino */
    P[O.ap] += (.0025 + .004 * k) * b + (.003 + .012 * k) * ruido(t, .33, sd[2] * 7) + .0012 * k * ruido(t, 7.3, sd[3] * 5);
    P[O.ayw] += (.003 + .01 * k) * ruido(t, .27, sd[4] * 7) + .001 * k * ruido(t, 6.1, sd[5] * 5);
    P[O.ch] += .006 * b; P[O.pel + 2] += .004 * k * ruido(t, .2, sd[7] * 4);
  }
  Object.keys(AP_V).forEach(function (nm) {
    var B = AP_V[nm];
    EST[nm] = function (P, t, st, o) {
      P.set(B); var sd = st.sd; respirar(P, t, st, .5); fatiga(P, t, st, o);
      P[O.ap] += .006 * ruido(t, 1.3, sd[1] * 5) + (o && o.pitch || 0); P[O.ayw] += .006 * ruido(t, 1.1, sd[2] * 5) + (o && o.yaw || 0);
    };
  });
  A.APUNTADOS = ['apuntar'].concat(Object.keys(AP_V));

  /* Recarga: variantes sobre el clip de cada arma con tiempo deformado y capas aditivas.
     rapida / cuidadosa: tiempo ×,78 / ×1,22 (la cuidadosa mira más el arma); tanteo: el peine o el cargador no entra a la
     primera y se repite el tramo; alta: sin bajar el arma del hombro (fusil y subfusil); golpe: palmada al cargador;
     revision: mira el cargador vacío y la recámara (subfusil y ametralladora). */
  var REP = { fusil: [1.45, 1.72], smg: [1.62, 1.92], mg: [1.5, 1.82] };
  function ventana(t, a, b, r) { return sst((t - a) / r) * sst((b - t) / r); }
  var VAR = {
    recarga_rapida: { base: 'recarga', esc: .78 },
    recarga_cuidadosa: { base: 'recarga', esc: 1.22, mod: function (P, ts, st, D) { var w = ventana(ts, .1 * D, .8 * D, .3); P[O.hd] += .16 * w; P[O.hd + 1] -= .08 * w; P[O.ch] += .04 * w; } },
    recarga_tanteo: { base: 'recarga', rep: 1 },
    recarga_alta: { base: 'recarga', tipos: { fusil: 1, smg: 1 }, alta: 1 },
    recarga_golpe: { base: 'recarga', tipos: { smg: 1, mg: 1 }, mod: function (P, ts, st, D) {
      var a = st.tipo === 'smg' ? 1.95 : 1.85, x = ts - a; if (x < 0 || x > .5) return;
      var h = x < .12 ? -sst(x / .12) : x < .2 ? -1 + 1.6 * sst((x - .12) / .08) : .6 * (1 - sst((x - .2) / .3));
      P[O.lp + 2] += .05 * h; P[O.g + 1] += .006 * max(0, h); P[O.hd] += .03 * max(0, -h);
    } },
    recarga_revision: { base: 'recarga', tipos: { smg: 1, mg: 1 }, mod: function (P, ts, st, D) {
      var w1 = ventana(ts, .78, 1.15, .1), w2 = ventana(ts, D - .75, D - .2, .12);
      P[O.hd] += .28 * w1 + .18 * w2; P[O.hd + 1] -= .2 * w1; P[O.cant] += .3 * w2; P[O.g + 1] += .03 * w2;
    } }
  };
  A.VARIANTES = VAR;
  function durBase(st, e) { var C = (C_W[st.tipo] && C_W[st.tipo][e]) || CLIPS[e]; return C ? C.dur : 0; }
  function durVar(st, e) { var V = VAR[e], D = durBase(st, V.base); return V.rep ? D + (REP[st.tipo] || REP.fusil)[1] - (REP[st.tipo] || REP.fusil)[0] : D * (V.esc || 1); }
  /* tiempo de la variante -> tiempo del clip base (en tiempo de clip) */
  function tiempoVar(st, V, ts) {
    if (V.esc) return ts / V.esc;
    if (V.rep) { var r = REP[st.tipo] || REP.fusil, L = r[1] - r[0]; if (ts < r[1]) return ts; if (ts < r[1] + L * .45) return r[1] - (ts - r[1]) / .45 * L * .6; if (ts < r[1] + L) return r[1] - L * .6 + (ts - r[1] - L * .45) / .55 * L * .6; return ts - L; }
    return ts;
  }
  function evaluarVar(st, e, t, P, o) {
    var V = VAR[e]; if (V.tipos && !V.tipos[st.tipo]) return evaluar(st, V.base, t, P, o);
    var ts = t * st.vel, D = durVar(st, e), tb = tiempoVar(st, V, min(ts, D));
    evaluar(st, V.base, tb / st.vel, P, o);
    if (V.mod) V.mod(P, min(ts, D), st, D, o);
    if (V.alta) {
      /* el arma queda casi al hombro: se mezcla la posición del arma con la del apuntado (las manos siguen al arma) */
      var B = st.tipo === 'smg' ? S_APUNTA : APUNTA, w = .62 * ventana(ts, 0, D, .35), F = ['g', 'gd', 'gu', 'but'];
      for (var i = 0; i < F.length; i++) { var j = O[F[i]]; for (var q = 0; q < 3; q++) P[j + q] += (B[j + q] - P[j + q]) * w; }
      P[O.aim] += (1 - P[O.aim]) * w * .85; P[O.ap] += .12 * w; P[O.hd] -= .1 * w;
    }
  }
  var MANOS = ['rp', 'rn', 'rfl', 'rdv', 'rk', 'rc', 'lp', 'ln', 'lk', 'lfl'], MANOS_C = MANOS.concat(['pel', 'pelR', 'ch', 'f2']);
  function copiar(P, Src, L, extra) { for (var i = 0; i < L.length; i++) { var k = L[i], j = O[k], n = SZ[k]; for (var q = 0; q < n; q++) P[j + q] = Src[j + q]; } if (extra) extra(P); }
  var SZ = {}; SCH.forEach(function (x) { SZ[x[0]] = x[1]; });
  /* movimiento propio del idle sobre el arma (acomodar) para las armas que copian su sostén */
  function idleMov() { return null; }
  var C_W = { smg: { recarga: C_SMG_REC }, mg: { recarga: C_MG_REC, bipode: C_MG_BIP } };
  var E_W = { smg: EST_SMG, mg: EST_MG };
  var MARCHA_W = { smg: { caminar: S_PORTE, trotar: S_TROTE, avance_agachado: null }, mg: { caminar: M_HOMBRO, caminar_cadera: M_CADERA, trotar: M_CADERA, avance_agachado: null } };
  A.ESTADOS = ['idle', 'apuntar', 'apuntar_agachado', 'cerrojo', 'disparo', 'cadera', 'recarga', 'caminar', 'caminar_cadera', 'trotar', 'agachado', 'avance_agachado', 'cuerpo_a_tierra', 'tumbado', 'tumbado_quieto', 'disparo_tumbado', 'bipode', 'arrastre',
    'guardia', 'avance_guardia', 'carga', 'calar', 'estocada', 'estocada_corta', 'culatazo', 'parada', 'sacar', 'suprimido',
    'estocada_cara', 'estocada_vientre', 'estocada_arriba', 'estocada_larga', 'culatazo_h', 'culatazo_v', 'finta', 'combo'].concat(Object.keys(AP_V), Object.keys(VAR));
  A.duracion = function (e, tipo) { if (VAR[e]) { var V = VAR[e]; return V.tipos && !V.tipos[tipo || 'fusil'] ? A.duracion(V.base, tipo) : durVar({ tipo: tipo || 'fusil' }, e); } var C = (C_W[tipo] && C_W[tipo][e]) || CLIPS[e]; return C ? C.dur : 0; };

  /* ======================= pistola (oficiales: C96 / Eisenmark C10/22 de armas_3p) =======================
     Perfil = coordenadas de la malla GLB (k 1,45): boca -y, alza +z, origen en la parte baja de la empuñadura.
     Sin culata: al apuntar (aim 1, bw 1) el alza va delante del ojo a but[2] por la línea de tiro; el cuerpo, la
     cabeza y la puntería (ap, ayw, pitch) la llevan igual que al fusil. Una mano (de perfil, a la antigua) o dos. */
  PF.pistola = { K: 1.45, grip: [0, 0, .035], fore: [.034, -.004, .0], butt: [0, .03, .16], mira: .16, boca: -.41, peine: [0, -.085, .175], cerr: [0, -.012, .16], gm: null };
  KGLB.c96 = 1.45; TIPO.c96 = 'pistola'; KGLB.n14 = 1.45; TIPO.n14 = 'pistola';
  /* tanda 12: perfil propio de la Nambu Type 14 (mismas unidades de malla que la C96: metros x 1,45, empuñadura en el origen).
     Del modelo: boca a 0,1586 m delante y 0,0825 m sobre la empuñadura, alza a 0,101 m, lomo a 0,0704 m detrás */
  var PF_K3 = { n14: { tipo: 'pistola', pf: { K: 1.45, grip: [0, 0, .035], fore: [.034, -.004, .0], butt: [0, .1, .1], mira: .146, boca: -.23, bz: .12, peine: [0, .03, -.06], cerr: [0, .07, .11], gm: null } } };
  A.PF_K3 = PF_K3; REP.pistola = [1.4, 1.66];
  var PP = PF.pistola;
  var FUNDA = [-.155, .95, .0];                 // funda del KIT (cadera derecha), espacio del soldado
  var P_GR = { rp: PP.grip, rn: [1, 0, .1], rfl: .25, rdv: .1, rk: .88, rc: .036, lp: PP.fore, ln: [-.85, -.15, .5], lk: .85, lc: .04, lfl: .15, ldv: 0,
    bw: 1, but: [0, 0, .4], bay: 0, clip: 0, mag: 0, bip: 0, re: [-.5, -.9, -.2], le: [.5, -.9, -.2] };
  var P0 = ext(DEF, P_GR);
  /* dos manos: de frente, codos flojos, la izquierda envuelve los dedos de la derecha */
  var P_AP2 = ext(P0, { aim: 1, look: 1, ri: 0, but: [0, 0, .34], pel: [0, .78, 0], pelR: [.04, -.22, 0], ch: [.1, -.06, 0], hd: [.06, .28, 0],
    f1: [-.13, .07, -.07], f1r: [0, -.45, 0], k1: [-.35, 0, 1], f2: [.12, .07, .11], f2r: [0, -.12, 0], k2: [0, 0, 1] });
  /* una mano, de perfil: hombro derecho al blanco, brazo estirado, la izquierda en la cadera */
  var P_AP1 = ext(P0, { aim: 1, look: 1, ri: 0, but: [0, 0, .47], lw: 0, lf: [.19, -.17, -.02], lm: [-1, 0, .3], lk: .45, le: [1, -.2, -.6],
    pel: [0, .785, 0], pelR: [.02, 1.05, 0], ch: [.06, .22, -.04], hd: [.05, -1.22, .04], re: [-.4, -1, 0], rfl: .1,
    f1: [-.05, .07, .13], f1r: [0, .25, 0], k1: [.25, 0, 1], f2: [.06, .07, -.13], f2r: [0, 1.25, 0], k2: [.95, 0, .3] });
  /* alta: boca arriba delante del hombro (cobertura, entrar en un cuarto) */
  var P_ALTA = ext(P0, { g: [-.06, .36, .2], gd: [.08, 1, .25], gu: [0, -.2, -1], re: [-.5, -1, -.1], le: [.5, -1, -.1], hd: [.05, 0, 0] });
  /* baja a dos manos (lista) y baja a una mano (marcha, la izquierda suelta) */
  var P_BAJA2 = ext(P0, { g: [-.05, .08, .3], gd: [0, -.55, .85], gu: [0, .85, .55] });
  var P_BAJA = ext(P0, { g: [-.17, -.17, .17], gd: [.05, -.75, .65], gu: [0, .65, .75], lw: 0, lf: [.21, -.27, .04], lm: [-1, 0, 0], lk: .35, le: [.2, 0, -1], re: [-.3, 0, -1] });
  var P_TROTE = ext(P_ALTA, { lw: 0, lf: [.2, -.15, .12], lm: [-1, 0, 0], lk: .5, le: [.5, -.3, -1], g: [-.14, .3, .15] });
  /* enfundada: manos libres; variantes de oficial (colgando, a la espalda, mano en la funda y pulgar en el cinto) */
  var P_ENF = ext(P0, { pv: 0, rw: 0, lw: 0, gw: 1, gpw: 1, g: FUNDA, gd: [0, -1, .05], gu: [0, 0, 1], rf: [-.21, -.26, .03], rm: [1, 0, 0], rk: .35, lf: [.21, -.26, .03], lm: [-1, 0, 0], lk: .35, re: [-.2, 0, -1], le: [.2, 0, -1] });
  var P_ENF_V = [P_ENF,
    ext(P_ENF, { rf: [-.03, -.24, -.16], rm: [.6, 0, -.8], rk: .6, lf: [.04, -.25, -.15], lm: [-.6, 0, -.8], lk: .55, re: [-.6, 0, -1], le: [.6, 0, -1] }),
    ext(P_ENF, { rf: [-.17, -.03, .05], rm: [1, 0, .2], rk: .5, lf: [.12, -.16, .13], lm: [-.4, 0, -1], lk: .4, le: [.7, -.4, -.6] })];
  var LOW = ['pel', 'pelR', 'f1', 'f1r', 't1', 'k1', 'f2', 'f2r', 't2', 'k2'];
  var P_APK = ext(P_AP2, {}); copiar(P_APK, APK, LOW.concat(['ch'])); P_APK[O.pelR + 1] = -.28; P_APK[O.ch + 1] = -.04; P_APK[O.hd] = .1; P_APK[O.hd + 1] = .32; P_APK[O.hd + 2] = 0;
  var P_AGA = ext(P_BAJA2, {}); copiar(P_AGA, AGACHA, LOW.concat(['ch', 'hd']));
  var P_TUMBA = ext(P_AP2, { but: [0, 0, .34] }); copiar(P_TUMBA, TUMBA, LOW.concat(['ch', 'hd']));
  var P_CP = ['g', 'gd', 'gu', 'gw', 'gpw', 'aim', 'look', 'bw', 'but', 'rw', 'lw', 'rp', 'rn', 'rf', 'rm', 'rfw', 'rc', 'rfl', 'rdv', 'rk', 'ri', 'lp', 'ln', 'lf', 'lm', 'lfw', 'lc', 'lfl', 'ldv', 'lk', 're', 'le', 'pv', 'clipL'];
  /* desenfundar: la mano a la funda, toma, saca hacia arriba, gira la boca adelante y la izquierda se suma */
  var C_P_DESENF = clip(P_ENF, [
    [0, {}],
    [.22, { rf: [-.16, -.04, .04], rm: [.9, 0, .4], rk: .3, re: [-.6, -.2, -1], hd: [.2, -.15, 0], ch: [.04, -.06, 0] }],
    [.38, { rw: 1, pv: 1, rk: .88 }],
    [.56, { g: [FUNDA[0] - .01, FUNDA[1] + .17, FUNDA[2] + .02], gd: [0, -1, .3] }],
    [.8, { gw: 0, gpw: 0, g: [-.1, .1, .25], gd: [0, -.35, 1], gu: [0, 1, .35], lw: 1, re: [-.5, -1, -.2], le: [.5, -1, -.2], hd: [.06, .1, 0], ch: [.02, 0, 0] }],
    [1.02, sparse(P_BAJA2)]
  ], 'alerta');
  var C_P_ENF = clip(P_BAJA2, [
    [0, {}],
    [.25, { g: [-.12, .06, .22], gd: [0, -.6, .8], gu: [0, .8, .6], lw: 0, lf: [.2, -.2, .1], lm: [-1, 0, 0], lk: .4, hd: [.2, -.1, 0] }],
    [.5, { gw: 1, gpw: 1, g: [FUNDA[0] - .01, FUNDA[1] + .17, FUNDA[2] + .02], gd: [0, -1, .3], gu: [0, 0, 1], le: [.2, 0, -1] }],
    [.68, { g: FUNDA, gd: [0, -1, .05] }],
    [.8, { rw: 0, pv: 0, rf: [-.16, -.04, .04], rm: [.9, 0, .4], rk: .3 }],
    [1.05, sparse(P_ENF)]
  ], 'idle');
  /* recarga de la C96: arma al pecho con la boca arriba, la izquierda abre el cerrojo, peine de la cartuchera a las guías,
     el pulgar empuja los diez cartuchos (dos empujes), saca el peine (el cerrojo cierra) y vuelve a apuntar */
  var P_REC_G = { aim: 0, look: 0, g: [-.04, .2, .3], gd: [.25, .55, .8], gu: [-.25, .75, -.55], hd: [.5, .1, 0], ch: [.14, -.08, 0], re: [-.6, -1, -.2], le: [.6, -1, .2], ri: 1 };
  var POUCH_P = [.1, -.02, .17];
  var C_P_REC = clip(P_AP2, [
    [0, {}],
    [.3, P_REC_G],
    [.42, { lp: [PP.cerr[0] + .03, PP.cerr[1], PP.cerr[2] + .02], ln: [-.3, 0, -1], lk: .6, lc: .03 }],
    [.55, { lp: [PP.cerr[0] + .02, PP.cerr[1] + .07, PP.cerr[2] + .02] }],
    [.68, { lw: 0, lf: [.14, .08, .3], lm: [-.5, 0, -1], lk: .4 }],
    [.92, { lf: [POUCH_P[0], POUCH_P[1] + .03, POUCH_P[2] + .02], lm: [0, -.3, -1], hd: [.55, -.15, 0] }],
    [1.02, { lf: POUCH_P, lk: 1 }],
    [1.1, { clipL: 1, lf: [POUCH_P[0], POUCH_P[1] + .04, POUCH_P[2] + .03] }],
    [1.35, { lw: 1, lp: [PP.peine[0], PP.peine[1], PP.peine[2] + .13], ln: [-.2, 0, -1], lk: .9, lc: .035, hd: [.55, .1, 0] }],
    [1.45, { lp: [PP.peine[0], PP.peine[1], PP.peine[2] + .07] }],
    [1.58, { lp: [PP.peine[0], PP.peine[1], PP.peine[2] + .02] }],
    [1.68, { lp: [PP.peine[0], PP.peine[1], PP.peine[2] + .06] }],
    [1.8, { lp: [PP.peine[0], PP.peine[1], PP.peine[2]] }],
    [1.92, { lp: [PP.peine[0] + .03, PP.peine[1], PP.peine[2] + .14] }],
    [2.02, { clipL: 0, lw: 0, lf: [.25, .12, .32], lm: [-1, 0, .3], lk: .4 }],
    [2.28, { lw: 1, lp: PP.fore, ln: P_AP2.subarray(O.ln, O.ln + 3), lk: .85, lc: .04 }],
    [2.62, sparse(P_AP2)],
    [2.8, {}]
  ], 'apuntar');
  /* pistola de cargador (no C96): suelta el cargador, uno nuevo de la cartuchera a la empuñadura, palmada */
  var C_P_RECM = clip(P_AP2, [
    [0, {}],
    [.28, { aim: 0, look: 0, g: [-.05, .14, .3], gd: [.1, -.25, 1], gu: [-.6, .8, .1], hd: [.45, .1, 0], ch: [.12, -.06, 0], ri: 1 }],
    [.4, { lw: 0, lf: [.06, .0, .3], lm: [0, .3, 1], lk: .5 }],
    [.7, { lf: [POUCH_P[0], POUCH_P[1] + .03, POUCH_P[2] + .02], lm: [0, -.3, -1] }],
    [.82, { lf: POUCH_P, lk: 1 }],
    [1.12, { lw: 1, lp: [0, .045, -.1], ln: [0, 0, 1], lk: .9 }],
    [1.22, { lp: [0, .035, -.05] }],
    [1.3, { lp: [0, .04, -.08], lk: .7 }],
    [1.5, { lp: PP.fore, ln: P_AP2.subarray(O.ln, O.ln + 3), lk: .85 }],
    [1.8, sparse(P_AP2)],
    [1.95, {}]
  ], 'apuntar');
  /* órdenes con la mano libre: «¡adelante!» (brazo arriba, mira a la tropa, baja hacia el frente, dos veces) y señalar */
  var C_P_ORD = clip(P_BAJA, [
    [0, {}],
    [.3, { lf: [.16, .32, .3], lm: [0, -.4, 1], lk: .1, le: [.8, -.5, -.2], hd: [0, .55, 0], ch: [.05, .25, 0] }],
    [.55, { lf: [.18, .5, .32], lm: [0, .2, 1] }],
    [.85, { lf: [.14, .18, .5], lm: [0, -1, .3], hd: [0, -.1, 0], ch: [.1, -.1, 0] }],
    [1.1, { lf: [.18, .45, .35], lm: [0, .2, 1], hd: [0, .3, 0] }],
    [1.4, { lf: [.14, .16, .52], lm: [0, -1, .3], hd: [0, 0, 0] }],
    [1.8, sparse(P_BAJA)]
  ], 'alerta');
  var C_P_SEN = clip(P_BAJA, [
    [0, {}],
    [.35, { lf: [.24, .3, .4], lm: [.2, -1, .3], lk: .75, le: [1, -.3, -.2], hd: [-.05, -.25, 0], ch: [.04, .15, 0] }],
    [.6, { lf: [.26, .31, .44] }],
    [1.2, { lf: [.25, .3, .42], hd: [-.05, -.2, 0] }],
    [1.6, sparse(P_BAJA)]
  ], 'alerta');
  /* retroceso de la pistola: la muñeca levanta la boca y vuelve; o.tiro = segundos desde el disparo (si no, cadencia fija) */
  function pRetro(P, t, st, o, k) {
    var x = o && o.tiro != null ? o.tiro : ((t + st.sd[3]) * 1.4) % 1 / 1.4;
    if (x < 0 || x > .4) return; var e = 1 - x / .4; e = e * e * e; k = k || 1;
    P[O.ap] += .17 * e * k; P[O.ayw] += .02 * e * (st.sd[2] - .5) * k; P[O.but + 2] -= .03 * e * k; P[O.rfl] += .35 * e * k; P[O.hd] -= .025 * e; P[O.ch] -= .02 * e * k;
  }
  function unaMano(st) { return st.sd[5] > .62; }
  function pAp(P, t, st, o, B) {
    P.set(B); respirar(P, t, st, .5); fatiga(P, t, st, o);
    P[O.ap] += .007 * ruido(t, 1.3, st.sd[1] * 5) + (o && o.pitch || 0); P[O.ayw] += .007 * ruido(t, 1.1, st.sd[2] * 5) + (o && o.yaw || 0);
  }
  var EST_P = {
    idle: function (P, t, st, o) {
      EST.idle(P, t, st, o); var V = P_ENF_V[Math.floor(st.sd[6] * 3) % 3]; copiar(P, V, P_CP);
      var b = sin(t * .9 + st.sd[2] * 6); P[O.rf + 2] += .01 * b; P[O.lf + 2] -= .01 * b;
    },
    alerta: function (P, t, st, o) {
      P.set(st.sd[2] > .5 ? P_BAJA2 : P_BAJA); respirar(P, t, st, .8);
      P[O.hd + 1] += .45 * ruido(t, .25, st.sd[7] * 6); P[O.hd] += .05 * ruido(t, .2, st.sd[0] * 5);
      P[O.pel] += .015 * ruido(t, .3, st.sd[3] * 6); P[O.g + 1] += .01 * ruido(t, .5, st.sd[4] * 5);
    },
    apuntar: function (P, t, st, o) { pAp(P, t, st, o, unaMano(st) ? P_AP1 : P_AP2); },
    apuntar_una: function (P, t, st, o) { pAp(P, t, st, o, P_AP1); },
    apuntar_dos: function (P, t, st, o) { pAp(P, t, st, o, P_AP2); },
    disparo: function (P, t, st, o) { var u1 = unaMano(st); pAp(P, t, st, o, u1 ? P_AP1 : P_AP2); pRetro(P, t, st, o, u1 ? 1.4 : 1); },
    agachado: function (P, t, st, o) { P.set(P_AGA); respirar(P, t, st, 1); P[O.hd + 1] += .3 * ruido(t, .3, st.sd[7] * 6); },
    apuntar_agachado: function (P, t, st, o) { pAp(P, t, st, o, P_APK); },
    tumbado: function (P, t, st, o) { pAp(P, t, st, o, P_TUMBA); P[O.ap] -= (o && o.pitch || 0) * .4; },
    tumbado_quieto: function (P, t, st, o) { pAp(P, t, st, o, P_TUMBA); P[O.ap] -= .22; P[O.look] = .4; P[O.hd + 1] += .3 * ruido(t, .25, st.sd[7] * 6); },
    disparo_tumbado: function (P, t, st, o) { pAp(P, t, st, o, P_TUMBA); pRetro(P, t, st, o, .8); },
    suprimido: function (P, t, st, o) { EST.suprimido(P, t, st, o); copiar(P, P_ALTA, P_CP); },
    caminar: EST.caminar, trotar: EST.trotar, avance_agachado: EST.avance_agachado, caminar_cadera: EST.caminar_cadera, arrastre: EST.arrastre
  };
  MARCHAS.paseo = MARCHAS.caminar; EST.paseo = marcha('paseo'); EST_P.paseo = EST.paseo;
  C_W.pistola = { recarga: C_P_REC, desenfundar: C_P_DESENF, enfundar: C_P_ENF, ordenar: C_P_ORD, senalar: C_P_SEN };
  E_W.pistola = EST_P;
  MARCHA_W.pistola = { caminar: P_BAJA, paseo: P_ENF, trotar: P_TROTE, avance_agachado: P_AGA, caminar_cadera: P_AP2 };
  MARCHA_W.smg.paseo = S_PORTE; MARCHA_W.mg.paseo = M_HOMBRO;
  var ALIAS_P = { cerrojo: 'disparo', cadera: 'disparo', guardia: 'apuntar', avance_guardia: 'caminar_cadera', carga: 'trotar', calar: 'alerta', parada: 'apuntar', sacar: 'disparo',
    cuerpo_a_tierra: 'tumbado', bipode: 'tumbado', apuntar_rodilla: 'apuntar_agachado', apuntar_sentado: 'apuntar_agachado' };
  A.MELEE.forEach(function (k) { ALIAS_P[k] = 'disparo'; });
  Object.keys(AP_V).forEach(function (k) { if (!ALIAS_P[k]) ALIAS_P[k] = 'apuntar'; });
  /* estados propios de la pistola pedidos con otra arma */
  var ALIAS_G = { alerta: 'idle', apuntar_una: 'apuntar', apuntar_dos: 'apuntar', desenfundar: 'idle', enfundar: 'idle', ordenar: 'idle', senalar: 'idle' };
  function evaluarP(st, e, t, P, o) {
    if (!st.sab && ALIAS_SN[e]) e = ALIAS_SN[e];
    e = ALIAS_P[e] || e;
    var C = e === 'recarga' && st.k3 && st.k3 !== 'c96' ? C_P_RECM : C_W.pistola[e];
    st.mbase = MARCHA_W.pistola[e] || null;
    if (C) {
      var ts = t * st.vel;
      if (ts < C.dur) { evalClip(C, ts, P); respirar(P, t, st, .4 * sst(min(1, ts / .25)) * sst(min(1, (C.dur - ts) / .25))); return; }
      return evaluar(st, C.sig, t - C.dur / st.vel, P, o);
    }
    (EST_P[e] || EST_P.alerta)(P, t, st, o);
  }

  /* ======================= sable de oficial =======================
     Sable y vaina del GLB del repo (sable_caballeria_3p: dos nodos; ARMAS3P.sablePartes): metros reales, origen en el
     centro del puño, punta a ,93 m (largo total ~1,02 m, hoja ~,83 m, guarnición con cazoleta). Aquí van girados medio
     giro en x: la hoja hacia -y y el filo hacia +z, como la boca y las miras de un arma. En la mano (sb 1) el sable usa
     el marco del arma (g, gd = dirección de la hoja, gu = filo) con PF.sable y la pistola queda enfundada (pv 0).
     Envainado (sb 0) el sable va dentro de la vaina con el mismo transform; la vaina cuelga de su tiro, enganchado al
     cinturón en la cadera izquierda, inclinada hacia atrás, y se aparta del muslo izquierdo en cada cuadro. */
  PF.sable = { K: 1, grip: [0, 0, 0], fore: [0, 0, 0], butt: [0, .09, 0], mira: 0, boca: -.93, gm: null };
  var SAB_UM = 1.0787 * .975;                                         // unidades de mundo por metro (soldado procedural) x ,975: el GLB mide 1,02 m, queda en 0,995 m (hoja ~0,84)
  var SB_GRP = { pv: 0, sb: 1, rw: 1, rp: [0, 0, 0], rn: [1, 0, 0], rc: .03, rk: 1, rfl: .15, rdv: 0, ri: 0, aim: 0, look: 0, bw: 0, gw: 0, gpw: 0,
    lw: 0, lfw: 0, lf: [.18, -.15, -.04], lm: [-1, 0, .3], lk: .5, le: [1, -.2, -.6] };
  /* en guardia: de perfil, pie derecho adelante, la punta a la cara del rival, la izquierda en la cadera */
  var SB_GUAR = ext(P_ENF, SB_GRP); SB_GUAR = ext(SB_GUAR, { g: [-.2, .14, .3], gd: [-.05, .55, .85], gu: [0, .85, -.5], re: [-.6, -.9, -.2],
    pel: [0, .76, 0], pelR: [.04, .5, 0], ch: [.06, .2, 0], hd: [.02, -.68, 0],
    f1: [-.08, .07, .16], f1r: [0, .2, 0], k1: [.2, 0, 1], f2: [.12, .07, -.14], f2r: [0, 1.2, 0], k2: [.9, 0, .4] });
  /* alzado (¡a la carga!): brazo arriba, la hoja vertical apenas adelante, la izquierda llama a la tropa */
  var SB_ALZ = ext(SB_GUAR, { g: [-.17, .66, .12], gd: [0, .9, .35], gu: [0, .35, -.9], re: [-1, -.3, -.2], pelR: [.02, .1, 0], ch: [-.04, .05, 0], hd: [-.05, -.12, 0],
    lf: [.2, .1, .3], lm: [0, -.5, 1], lk: .2, le: [.8, -.6, -.2], f1: [-.1, .07, .05], f1r: [0, -.1, 0], k1: [-.1, 0, 1], f2: [.1, .07, -.02], f2r: [0, .1, 0], k2: [.1, 0, 1], pel: [0, .785, 0] });
  /* señalar con el sable: brazo estirado, la hoja horizontal al frente */
  var SB_SEN = ext(SB_ALZ, { g: [-.13, .34, .48], gd: [0, .06, 1], gu: [0, 1, -.06], re: [-.6, -.8, -.2], lf: [.18, -.15, -.04], lm: [-1, 0, .3], lk: .5, le: [1, -.2, -.6], hd: [.02, -.05, 0] });
  /* parada alta (quinta): la hoja cruzada sobre la cabeza, el filo arriba */
  var SB_PAR = ext(SB_GUAR, { g: [-.24, .56, .22], gd: [1, .12, .1], gu: [0, 1, -.1], re: [-1, -.2, -.3], hd: [-.12, -.6, 0], ch: [-.02, .2, 0] });
  var SB_K = ['g', 'gd', 'gu', 'gw', 'gpw', 're', 'pel', 'pelR', 'ch', 'hd', 'f1', 'f1r', 'k1', 'f2', 'f2r', 'k2', 'lf', 'lm', 'lk', 'le', 'lw', 'rw', 'sb', 'pv'];
  function sbk(P) { var o = {}; SB_K.forEach(function (k) { o[k] = SZ[k] === 1 ? P[O[k]] : P.subarray(O[k], O[k] + SZ[k]); }); return o; }
  /* desenvainar: la izquierda sujeta la vaina, la derecha cruza a la empuñadura, saca hacia arriba y adelante (la hoja
     sigue el eje de la vaina hasta salir) y baja a la guardia. Mientras sw = 1 el sable va sobre el eje VIVO de la vaina
     (sx = cuánto salió, en unidades del soldado) y la vaina pivota en los tiros hacia el hombro derecho; VG / VEJE sólo
     quedan como respaldo (vaina todavía sin medir) */
  var VG = [.262, 1.015, .174], VEJE = [.1, -.822, -.561], VGU = [.07, -.56, .83];   // medidos con A.medirVaina('sable_desenvainar', .39)
  function sacar(f) { return [VG[0] - VEJE[0] * f, VG[1] - VEJE[1] * f, VG[2] - VEJE[2] * f]; }
  var C_SB_DES = clip(P_ENF, [
    [0, {}],
    [.22, { rf: [.1, .05, .04], rm: [-.4, -.2, -1], rk: .3, re: [-.6, -.6, -.6], lf: [.15, -.04, .02], lm: [-.3, 0, -1], lk: .8, hd: [.25, .2, 0], ch: [.06, .25, 0] }],
    [.34, { rw: 1, sb: 1, sw: 1, sx: 0, rp: [0, 0, 0], rn: [1, 0, 0], rc: .03, rk: 1, ri: 0, gw: 1, gpw: 1, g: VG, gd: VEJE, gu: VGU }],
    [.6, { sx: .4, ch: [.02, .38, 0], pelR: [0, .14, 0], hd: [.1, -.15, 0] }],
    [.8, { sx: .84, sw: 1, lw: 0, lf: [.18, -.15, -.04], lm: [-1, 0, .3], lk: .5, ch: [0, .3, 0], g: [.0, 1.45, .45], gd: [-.1, .95, .2], gu: [0, .2, -1] }],
    [.96, { sw: 0, g: [.02, 1.5, .5], gd: [-.1, .95, .2], gu: [0, .2, -1], ch: [0, .1, 0], pelR: [0, 0, 0] }],
    [1.16, sbk(SB_GUAR)],
    [1.25, {}]
  ], 'sable_guardia');
  var C_SB_ENV = clip(SB_GUAR, [
    [0, {}],
    [.16, { gw: 1, gpw: 1, g: [.02, 1.5, .5], gd: [-.1, .95, .2], gu: [0, .2, -1], ch: [0, .15, 0], sw: 0, sx: .88 }],
    [.36, { sw: 1, sx: .88, lf: [.15, -.04, .02], lm: [-.3, 0, -1], lk: .8, hd: [.3, .3, 0], ch: [.04, .36, 0],
      pelR: [.03, .12, 0], f1: [-.1, .07, -.01], f1r: [0, -.08, 0], k1: [-.1, 0, 1], f2: [.1, .07, .02], f2r: [0, .08, 0], k2: [.1, 0, 1], pel: [0, .79, 0] }],
    [.56, { sx: .42, ch: [.04, .3, 0] }],
    [.76, { sx: 0 }],
    [.86, { rw: 0, sb: 0, sw: 0, rf: [.1, .05, .04], rm: [-.4, -.2, -1], rk: .3 }],
    [1.15, sparse(P_ENF)]
  ], 'idle');
  /* tajo: arma sobre el hombro derecho, corte en diagonal hacia abajo y a la izquierda, recupera la guardia */
  var C_SB_TAJO = clip(SB_GUAR, [
    [0, {}],
    [.28, { g: [-.26, .55, .02], gd: [-.25, .55, -.8], gu: [.2, -.8, -.4], re: [-1, .1, -.3], ch: [0, -.2, 0], pelR: [.02, .35, 0], hd: [0, -.5, 0] }],
    [.4, { g: [-.12, .42, .38], gd: [.35, .3, .9], gu: [-.6, .7, -.2], ch: [.1, .3, 0], pelR: [.06, .7, 0], hd: [.05, -.95, 0], f1: [-.08, .07, .3] }],
    [.5, { g: [.06, .05, .42], gd: [.65, -.55, .5], gu: [-.5, -.8, -.2], ch: [.18, .45, 0], hd: [.1, -1.1, 0], pel: [0, .72, .06] }],
    [.62, {}],
    [1.0, sbk(SB_GUAR)]
  ], 'sable_guardia');
  /* estocada a fondo: paso largo del pie derecho, el brazo se estira, la punta al pecho, vuelve */
  var C_SB_EST = clip(SB_GUAR, [
    [0, {}],
    [.2, { g: [-.2, .2, .2], gd: [0, .3, 1], re: [-.7, -.8, -.4] }],
    [.36, { g: [-.14, .3, .56], gd: [.02, .02, 1], gu: [0, 1, 0], pel: [0, .66, .16], f1: [-.08, .07, .5], f1r: [0, .15, 0], k1: [.15, .2, 1], ch: [.18, .3, 0], hd: [-.1, -.8, 0], lf: [.25, -.05, -.2], lm: [0, -1, -.3], lk: .2 }],
    [.48, {}],
    [.9, sbk(SB_GUAR)]
  ], 'sable_guardia');
  var C_SB_PAR = clip(SB_GUAR, [[0, {}], [.18, sbk(SB_PAR)], [.5, {}], [.62, { g: [-.1, .3, .45], gd: [.3, .1, 1] }], [.95, sbk(SB_GUAR)]], 'sable_guardia');
  /* ordenar la carga: alza el sable, lo agita dos veces y señala al frente */
  var C_SB_ORD = clip(SB_GUAR, [[0, {}], [.3, sbk(SB_ALZ)], [.6, { g: [-.16, .72, .18] }], [.85, { g: [-.17, .62, .08] }], [1.1, { g: [-.16, .72, .18] }], [1.45, sbk(SB_SEN)], [2.0, {}], [2.4, sbk(SB_GUAR)]], 'sable_guardia');
  ['desenvainar', 'envainar', 'tajo', 'estocada', 'parada', 'ordenar'].forEach(function (k, i) { C_W.pistola['sable_' + k] = [C_SB_DES, C_SB_ENV, C_SB_TAJO, C_SB_EST, C_SB_PAR, C_SB_ORD][i]; });
  function sbEst(B, k) { return function (P, t, st, o) { P.set(B); respirar(P, t, st, k); P[O.g + 1] += .01 * ruido(t, .6, st.sd[2] * 5); P[O.gd] += .03 * ruido(t, .5, st.sd[3] * 5); P[O.hd + 1] += .15 * ruido(t, .3, st.sd[7] * 6); }; }
  EST_P.sable_guardia = sbEst(SB_GUAR, .8); EST_P.sable_alzado = sbEst(SB_ALZ, 1); EST_P.sable_senalar = sbEst(SB_SEN, .7);
  MARCHAS.sable_carga = MARCHAS.trotar; MARCHAS.sable_avance = MARCHAS.caminar;
  EST_P.sable_carga = EST.sable_carga = marcha('sable_carga'); EST_P.sable_avance = EST.sable_avance = marcha('sable_avance');
  MARCHA_W.pistola.sable_carga = SB_ALZ; MARCHA_W.pistola.sable_avance = SB_GUAR;
  A.SABLE = ['sable_desenvainar', 'sable_envainar', 'sable_guardia', 'sable_alzado', 'sable_senalar', 'sable_ordenar', 'sable_tajo', 'sable_estocada', 'sable_parada', 'sable_carga', 'sable_avance'];
  /* con otra arma los estados de sable vuelven a los suyos; con pistola y sin sable, a los de la pistola */
  ALIAS_G.sable_desenvainar = 'idle'; ALIAS_G.sable_envainar = 'idle'; ALIAS_G.sable_guardia = 'guardia'; ALIAS_G.sable_alzado = 'idle'; ALIAS_G.sable_senalar = 'idle'; ALIAS_G.sable_ordenar = 'idle';
  ALIAS_G.sable_tajo = 'culatazo'; ALIAS_G.sable_estocada = 'estocada'; ALIAS_G.sable_parada = 'parada'; ALIAS_G.sable_carga = 'carga'; ALIAS_G.sable_avance = 'avance_guardia';
  var ALIAS_SN = { sable_desenvainar: 'alerta', sable_envainar: 'idle', sable_guardia: 'apuntar', sable_alzado: 'alerta', sable_senalar: 'senalar', sable_ordenar: 'ordenar', sable_tajo: 'disparo', sable_estocada: 'disparo', sable_parada: 'apuntar', sable_carga: 'trotar', sable_avance: 'caminar_cadera' };
  A.SABLE.forEach(function (k) { if (A.ESTADOS.indexOf(k) < 0) A.ESTADOS.push(k); });

  var vSb = new T.Vector3(), vSb2 = new T.Vector3(), vSb3 = new T.Vector3(), vSbE = new T.Vector3(), qSb = new T.Quaternion();
  var vSbK = new T.Vector3(), FROG = new T.Vector3(.165, .93 - .8, -.05);                    // enganche del tiro en el cinturón (espacio de la cadera b)
  A.FROG = FROG;
  /* sable y vaina del GLB: cada uno en un grupo cuyo origen es el centro del puño (hoja -y, filo +z) */
  function grupoSb(R, nm) { var gq = new T.Group(); gq.name = nm; gq.userData.animPeine = 1; var m = new T.Mesh(R.G, R.M); m.rotation.x = PI; m.castShadow = true; m.userData.animPeine = 1; m.name = nm + '_glb'; gq.add(m); return gq; }
  A.sable = function (sold, o) {
    var st = A.preparar(sold); if (!st) return null; if (st.sab) return st.sab; o = o || {};
    var A3 = g.ARMAS3P, R = A3 && A3.sablePartes; if (!R) return null;
    var sg = grupoSb(R.sable, 'sable'), vg = grupoSb(R.vaina, 'vaina_sable');
    /* las correas (tiros y presillas del GLB) van con la vaina: mismo marco, se tiñen con el cuero del oficial */
    var RC = R.correas || null;
    if (RC) { var mc = new T.Mesh(RC.G, RC.M); mc.rotation.x = PI; mc.castShadow = true; mc.userData.animPeine = 1; mc.name = 'correas_glb'; vg.add(mc); }
    if (o.tinte != null) { var mt = R.vaina.M.clone(); mt.color.setHex(o.tinte); vg.children[0].material = mt; }
    if (RC && o.tinteC != null) { var mt2 = RC.M.clone(); mt2.color.setHex(o.tinteC); vg.children[1].material = mt2; }
    /* punto del tiro que va al cinturón: el vértice de las correas más alejado del costado de la hoja (marco del grupo) */
    var pa = (RC || R.vaina).G.attributes.position, bx = 9, e = new T.Vector3();
    for (var i = 0; i < pa.count; i++) if (pa.getX(i) < bx) { bx = pa.getX(i); e.set(pa.getX(i), -pa.getY(i), -pa.getZ(i)); }
    st.vainaE = e; st.sab = sg; st.vaina = vg; st.u.b.add(vg); vg.add(sg); sg.position.set(0, 0, 0); sg.quaternion.identity();
    /* caída de reposo (de pie, quieto) para cuando otro animador maneja la figura */
    try { var e0 = st.e, t0 = st.t; A.poner(sold, 'idle', .1, {}); st.vainaR = { p: vg.position.clone(), q: vg.quaternion.clone() }; st.e = e0; st.t = t0; } catch (er) { }
    return sg;
  };
  function escSb(st) { return SAB_UM / (st.sold.scale.x || 1.2); }
  /* vaina: dirección = gravedad + «atrás» de la cadera (35°) + un poco afuera; el tiro queda en el enganche del cinturón;
     si la vaina pasa a menos de ,1 del muslo izquierdo se corre hacia afuera y atrás */
  var vSbW = new T.Vector3(), vSbA = new T.Vector3(), qSbS = new T.Quaternion();
  function vaina(st, MB) {
    var S = escSb(st), vg = st.vaina, u = st.u;
    vSb2.set(0, 0, -1).applyQuaternion(qB); vSb2.y = 0; vSb2.normalize();
    vSb3.set(1, 0, 0).applyQuaternion(qB); vSb3.y = 0; vSb3.normalize();
    vD.set(0, -.82, 0).addScaledVector(vSb2, .56).addScaledVector(vSb3, .04).normalize();
    vSbE.copy(FROG).applyMatrix4(MB);
    /* péndulo amortiguado colgado del enganche: la aceleración del enganche (mundo, pasada al espacio del soldado) lo
       empuja; frecuencia propia ~0,75 Hz (largo ,45 m), amortiguamiento ,35 */
    var pd = st.vPend || (st.vPend = { x: 0, z: 0, vx: 0, vz: 0, p0: null, p1: null }), dt = st.dtA || 0;
    vSbW.copy(vSbE).applyMatrix4(st.sold.matrixWorld);
    if (dt > 0 && dt < .2 && pd.p0 && pd.p1) {
      var um = SAB_UM / .975;
      vSbA.set(vSbW.x - 2 * pd.p1.x + pd.p0.x, 0, vSbW.z - 2 * pd.p1.z + pd.p0.z).multiplyScalar(1 / (dt * dt * um));
      st.sold.getWorldQuaternion(qSbS); qSbS.invert(); vSbA.applyQuaternion(qSbS);
      var w0 = 4.7, ax = -w0 * w0 * (pd.x + lim(vSbA.x / 9.8, -1, 1)) - 2 * .35 * w0 * pd.vx, az = -w0 * w0 * (pd.z + lim(vSbA.z / 9.8, -1, 1)) - 2 * .35 * w0 * pd.vz;
      pd.vx += ax * dt; pd.vz += az * dt; pd.x = lim(pd.x + pd.vx * dt, -.45, .45); pd.z = lim(pd.z + pd.vz * dt, -.45, .45);
    }
    if (!pd.p0) { pd.p0 = new T.Vector3(); pd.p1 = new T.Vector3(); pd.p1.copy(vSbW); }
    pd.p0.copy(pd.p1); pd.p1.copy(vSbW);
    vD.x += pd.x * .8; vD.z += pd.z * .8; vD.normalize();
    /* desenvainando: la vaina pivota en los tiros y la boca mira al hombro derecho (la mano sigue el eje) */
    var pw = (st.sbPull || 0) * .72;
    if (pw > .001) { posDe(st, u.aR, vT); vT.subVectors(vSbE, vT).normalize(); if (vT.y < -.15) vD.lerp(vT, pw).normalize(); }
    /* la vaina no atraviesa la pierna izquierda en movimiento (tanda 9: muslo y canilla, empuje según la normal de la pierna,
       y el péndulo toma el choque: pierde velocidad y queda donde lo dejó la pierna, así no vuelve a entrar) */
    posDe(st, u.l2, vT); posDe(st, u.k2, vT2); if (u.an2) posDe(st, u.an2, vSbK); else vSbK.copy(vT2).y -= .4;
    var hit = 0, nx = 0, nz = 0;
    for (var it = 0; it < 5; it++) {
      vY.copy(vD).negate(); vZ.copy(vSb2).negate().addScaledVector(vY, vSb2.dot(vY)).normalize(); vX.crossVectors(vY, vZ); base2q(vX, vY, vZ, qSb);
      vSb.copy(st.vainaE).multiplyScalar(S).applyQuaternion(qSb); vSb.subVectors(vSbE, vSb);               // origen (puño envainado)
      var best = 9, pen = 0; nx = nz = 0;
      for (var sg = 0; sg < 2; sg++) {
        var A0 = sg ? vT2 : vT, B0 = sg ? vSbK : vT2, rr = sg ? .085 : .1, dx = B0.x - A0.x, dy = B0.y - A0.y, dz = B0.z - A0.z, l2 = dx * dx + dy * dy + dz * dz;
        for (var q = 2; q <= 6; q++) {
          vT3.copy(vSb).addScaledVector(vD, .9 * S * q / 6);
          var tt = l2 > 0 ? max(0, min(1, ((vT3.x - A0.x) * dx + (vT3.y - A0.y) * dy + (vT3.z - A0.z) * dz) / l2)) : 0;
          var ex = vT3.x - A0.x - dx * tt, ey = vT3.y - A0.y - dy * tt, ez = vT3.z - A0.z - dz * tt, d = sqrt(ex * ex + ey * ey + ez * ez);
          if (!sg && d < best) best = d;
          if (rr - d > pen) { pen = rr - d; var hl = sqrt(ex * ex + ez * ez) || 1; nx = ex / hl; nz = ez / hl; }
        }
      }
      st.vainaD = best; if (pen <= .002) break;
      /* hacia afuera de la pierna (normal horizontal), con un poco de costado para no quedar atrapada entre las piernas */
      var ox = nx * vSb3.x + nz * vSb3.z, kk = pen * 2.2 + .06;
      vD.x += (nx + (ox < 0 ? vSb3.x * .6 : 0)) * kk; vD.z += (nz + (ox < 0 ? vSb3.z * .6 : 0)) * kk; vD.normalize(); hit = 1; A.stats.vaina = (A.stats.vaina || 0) + 1;
    }
    if (hit && pd.p1) { pd.vx *= .45; pd.vz *= .45; }
    /* la contera nunca entra al piso (de rodilla, cuerpo a tierra): la vaina se acuesta hacia atrás */
    for (var k2 = 0; k2 < 3; k2++) {
      var Lv = .95 * S, ty = vSb.y + vD.y * Lv; if (ty >= .035) break;
      var ny = min(-.05, (.035 - vSb.y) / Lv), hz = sqrt(max(0, 1 - ny * ny)), hl = sqrt(vD.x * vD.x + vD.z * vD.z) || 1;
      vD.x *= hz / hl; vD.z *= hz / hl; vD.y = ny;
      vY.copy(vD).negate(); vZ.copy(vSb2).negate().addScaledVector(vY, vSb2.dot(vY)); if (vZ.lengthSq() < 1e-6) vZ.set(0, 1, 0); vZ.normalize(); vX.crossVectors(vY, vZ); base2q(vX, vY, vZ, qSb);
      vSb.copy(st.vainaE).multiplyScalar(S).applyQuaternion(qSb); vSb.subVectors(vSbE, vSb); A.stats.vainaPiso = (A.stats.vainaPiso || 0) + 1;
    }
    setQ(st, vg, qSb, vSb); vg.scale.setScalar(S);
    /* marco vivo de la vaina (espacio del soldado) para desenvainar sobre su eje */
    (st.vainaO || (st.vainaO = new T.Vector3())).copy(vSb); (st.vainaQ || (st.vainaQ = new T.Quaternion())).copy(qSb); (st.vainaDir || (st.vainaDir = new T.Vector3())).copy(vD);
    if (st.vainaM) { st.vainaM.g = vSb.clone(); st.vainaM.d = vD.clone(); }
  }
  /* sable en la mano (marco del arma) o envainado (hijo de la vaina, transform identidad) */
  function sableColocar(st, P) {
    var sg = st.sab, u = st.u;
    if (P[O.sb] > .5) {
      if (sg.parent !== u.mR) u.mR.add(sg);
      var mm = ms(st, u.mR); _mb.copy(mm).invert(); sg.position.copy(vR); if (st.wR && st.err[0] > .004 && P[O.sw] < .5) sg.position.add(st.wR); sg.position.applyMatrix4(_mb); qmat(mm, qT).invert(); sg.quaternion.copy(qT).multiply(qR); sg.scale.setScalar(escSb(st));
    } else if (sg.parent !== st.vaina) { st.vaina.add(sg); sg.position.set(0, 0, 0); sg.quaternion.identity(); sg.scale.setScalar(1); }
  }
  /* para calibrar VG / VEJE: puño envainado y eje de la vaina en el espacio del soldado */
  A.medirVaina = function (sold, e, t) { var st = sold && sold.userData.animsold; if (!st || !st.vaina) return null; st.vainaM = {}; A.poner(sold, e || 'idle', t == null ? .1 : t, {}); var r = st.vainaM; st.vainaM = null; return r && r.g ? { g: r.g.toArray().map(function (x) { return +x.toFixed(3); }), d: r.d.toArray().map(function (x) { return +x.toFixed(3); }), muslo: +(st.vainaD || 0).toFixed(3) } : null; };

  /* ======================= cobertura =======================
     o.alto: altura del parapeto, o.dist: distancia hasta su cara (unidades del soldado; el soldado mira al parapeto),
     o.lado: costado libre (+1 izquierda, -1 derecha), o.sup: supresión (respiración agitada, se encoge).
     Variantes por semilla: bajo = de rodilla con el hombro al parapeto o sentado de espaldas; alto = de costado mirando
     el borde o de espaldas a la pared. Asomar arriba elige de rodilla o de pie por la altura; al costado se inclina y da
     medio paso. Tiro a ciegas: el arma por encima o por el costado, la cabeza queda abajo. */
  var COB = {}, _tmp = new Float32Array(N);
  var H_GK = ['g', 'gd', 'gu', 'gw', 'gpw', 'aim', 'look', 'bw', 'but', 'rw', 'lw', 'rp', 'rn', 'rfl', 'rdv', 'rk', 'rc', 'lp', 'ln', 'lk', 'lc', 'lfl', 're', 'le', 'ri', 'pv', 'rfw', 'lfw', 'rf', 'lf', 'rm', 'lm'];
  var HOLD = {
    fusil: ext(SUPR, {}),
    smg: ext(ext(DEF, S_GR), { g: [-.08, .06, .22], gd: [.2, .85, .45], gu: [.2, .1, -1], re: [-.8, -.6, -.3], le: [.6, -.8, -.1] }),
    mg: ext(ext(DEF, M_GR), { g: [-.1, -.02, .2], gd: [.25, .9, .3], gu: [.2, .1, -1], re: [-.8, -.6, -.3], le: [.6, -.8, -.1], lp: [0, -.45, .005] }),
    pistola: P_ALTA
  };
  function apDe(st, rod) {
    var k = st.tipo; if (k === 'pistola') return rod ? 'apuntar_agachado' : 'apuntar';
    return rod ? 'apuntar_agachado' : 'apuntar';
  }
  function altoDe(o, d) { return o && o.alto > 0 ? o.alto : d; }
  function ladoDe(st, o) { return o && o.lado ? (o.lado > 0 ? 1 : -1) : (st.sd[4] > .7 ? 1 : -1); }
  function lim(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rotY(P, a) {
    var c = cos(a), s = sin(a);
    var r = function (k) { var j = O[k], x = P[j], z = P[j + 2]; P[j] = x * c + z * s; P[j + 2] = -x * s + z * c; };
    r('pel'); r('f1'); r('f2'); r('k1'); r('k2'); P[O.pelR + 1] += a; P[O.f1r + 1] += a; P[O.f2r + 1] += a;
    if (P[O.gpw] > .5) r('g'); if (P[O.gw] > .5) { r('gd'); r('gu'); }
    if (P[O.rfw] > .5) { r('rf'); r('rm'); } if (P[O.lfw] > .5) { r('lf'); r('lm'); }
    P[O.ayw] += a;
  }
  function correrZ(P, dz, dx) {
    dx = dx || 0; P[O.pel] += dx; P[O.f1] += dx; P[O.f2] += dx; P[O.pel + 2] += dz; P[O.f1 + 2] += dz; P[O.f2 + 2] += dz;
    if (P[O.gpw] > .5) { P[O.g] += dx; P[O.g + 2] += dz; } if (P[O.rfw] > .5) { P[O.rf] += dx; P[O.rf + 2] += dz; } if (P[O.lfw] > .5) { P[O.lf] += dx; P[O.lf + 2] += dz; }
  }
  function agitado(P, t, st, o, k) { var s = o && o.sup ? min(1, o.sup) : 0; respirar(P, t * (1 + .9 * s), st, k * (1 + 1.3 * s)); }
  /* mirada desde la cobertura: cada 3-6 s un vistazo corto por encima (bajo) o hacia el borde (alto) */
  function vistazo(t, st) { var T0 = 3 + st.sd[5] * 3, x = (t + st.sd[2] * 5) % T0; return ventana(x, T0 - 1.1, T0 - .2, .25); }
  function bajoCuerpo(P, t, st, o, h, vB) {
    if (!vB) {
      P.set(APK); copiar(P, HOLD[st.tipo] || HOLD.fusil, H_GK);
      var py = lim(h - .64, .3, .5); P[O.pel + 1] = py; P[O.f1 + 2] -= (.5 - py) * .5;
      P[O.ch] = .38; P[O.ch + 1] = -.08; P[O.pelR] = .3; P[O.pelR + 1] = -.3; P[O.hd] = .05; P[O.hd + 1] = .35;
      if (st.tipo !== 'pistola') {
        /* el arma vertical y un poco atrás; si la boca asoma por encima del parapeto (medido en el cuadro anterior) se
           inclina más hacia atrás, sobre el hombro, hasta quedar ,06 por debajo del borde o detrás de la espalda */
        if (st.bocaY != null && st.cbF !== FR) { st.cbF = FR; var eb = st.bocaY - (h - .06); if (st.bocaZ < -.12 && eb > 0) eb = 0; st.cbT = lim((st.cbT || 0) + eb * .5, 0, 1.1); }   // detrás del hombro ya no se ve desde adelante
        var ca = st.cbT || 0; P[O.gd] = .3; P[O.gd + 1] = cos(ca); P[O.gd + 2] = -.12 - 1.1 * sin(ca); P[O.g + 1] -= .06 * sin(ca);
      }
      var dz = o && o.dist != null ? lim(o.dist - .4, -.3, .25) : 0; correrZ(P, dz);
    } else {
      P.set(AP_V.apuntar_sentado); copiar(P, HOLD[st.tipo] || HOLD.fusil, H_GK);
      P[O.aim] = 0; P[O.look] = 0; P[O.ch] = .2; P[O.ch + 1] = 0; P[O.pelR + 1] = 0; P[O.hd] = -.05;
      rotY(P, PI);
      var dz2 = o && o.dist != null ? lim(o.dist - .2, -.3, .45) : .15; correrZ(P, dz2);
    }
  }
  COB.cubierto_bajo = function (P, t, st, o) {
    var h = altoDe(o, .95), vB = o && o.vr != null ? o.vr > .5 : st.sd[6] > .55, L = ladoDe(st, o);
    bajoCuerpo(P, t, st, o, h, vB); agitado(P, t, st, o, 1.1);
    var w = vistazo(t, st);
    if (!vB) { P[O.hd + 1] += .3 * L * w + .2 * ruido(t, .3, st.sd[7] * 6); P[O.hd] -= .25 * w; P[O.pel + 1] += .04 * w; P[O.ch] -= .08 * w; }
    else { P[O.hd + 1] = -L * (.75 + .35 * w) + .15 * ruido(t, .3, st.sd[7] * 6); P[O.hd] = -.1 - .1 * w; }
  };
  COB.cubierto_alto = function (P, t, st, o) {
    var vB = o && o.vr != null ? o.vr > .5 : st.sd[7] > .5, L = ladoDe(st, o), w = vistazo(t, st);
    P.set(DEF); copiar(P, HOLD[st.tipo] || HOLD.fusil, H_GK); agitado(P, t, st, o, 1);
    P[O.pel + 1] = .765; P[O.k1] = -.2; P[O.k2] = .2;
    if (!vB) {
      /* de costado: el hombro del lado cerrado contra la pared, mirando el borde */
      rotY(P, L * .75); P[O.hd + 1] = L * (.25 + .35 * w); P[O.ch] += .06; P[O.ch + 2] -= L * .05 * w;
      var dz = o && o.dist != null ? lim(o.dist - .3, -.3, .3) : 0; correrZ(P, dz);
    } else {
      /* de espaldas a la pared, el arma vertical, la cabeza por encima del hombro hacia el borde */
      rotY(P, PI); P[O.hd + 1] = -L * (.85 + .4 * w); P[O.hd] = -.08; P[O.ch] -= .04; P[O.pel + 1] = .77;
      var dz2 = o && o.dist != null ? lim(o.dist - .17, -.3, .45) : .15; correrZ(P, dz2);
    }
  };
  /* asomarse por arriba: altura del ojo = parapeto + ,14; de rodilla hasta ojo 1,25, si no de pie (con las rodillas flojas) */
  COB.asomar_arriba = function (P, t, st, o) {
    var h = altoDe(o, .95), E = h + .14, rod = E <= 1.25;
    evaluar(st, apDe(st, rod), t, P, o);
    P[O.pel + 1] = rod ? lim(E - .64, .36, .62) : lim(E - .665, .6, .79); P[O.ch] += .04;
    var dz = o && o.dist != null ? lim(o.dist - .3, -.3, .2) : 0; correrZ(P, dz);
    agitado(P, t, st, o, .5);
  };
  /* asomarse al costado: se inclina hacia el lado libre y saca medio paso; la cabeza acompaña un poco */
  COB.asomar_lado = function (P, t, st, o) {
    var h = altoDe(o, 1.7), L = ladoDe(st, o), rod = h < 1.3;
    evaluar(st, apDe(st, rod), t, P, o);
    P[O.pel] += L * .09; P[O.ch + 2] -= L * .2; P[O.pelR + 2] -= L * .05; P[O.hd + 2] += L * .1;
    if (L > 0) P[O.f2] += .1; else P[O.f1] -= .1;
    var dz = o && o.dist != null ? lim(o.dist - .25, -.3, .15) : 0; correrZ(P, dz);
    agitado(P, t, st, o, .5);
  };
  /* tiro asomado: retroceso de cada arma; con el fusil, el cerrojo entre disparos (mano derecha del clip de cerrojo) */
  var CR_K = ['rp', 'rn', 'rc', 're', 'rk', 'rfl', 'rdv', 'ri'];
  function tiroCob(P, t, st, o) {
    var k = st.tipo;
    if (k === 'fusil') {
      var x = o && o.tiro != null ? o.tiro : (t + st.sd[1]) % 2.1;
      if (x >= 0 && x < C_CERROJO.dur) {
        evalClip(C_CERROJO, x * st.vel, _tmp); copiar(P, _tmp, CR_K);
        P[O.ap] += _tmp[O.ap] - AP[O.ap]; P[O.cant] += _tmp[O.cant]; for (var q = 0; q < 3; q++) P[O.but + q] += _tmp[O.but + q] - AP[O.but + q];
      }
    } else if (k === 'smg') retro(P, t, 9, .03, st); else if (k === 'mg') retro(P, t, 8, .04, st); else pRetro(P, t, st, o, unaMano(st) ? 1.4 : 1);
  }
  COB.disparo_arriba = function (P, t, st, o) { COB.asomar_arriba(P, t, st, o); tiroCob(P, t, st, o); };
  COB.disparo_lado = function (P, t, st, o) { COB.asomar_lado(P, t, st, o); tiroCob(P, t, st, o); };
  /* a ciegas: el arma (espacio del soldado) por encima del parapeto o por el costado; retroceso sin control */
  function ciego(P, t, st, o, x, y, z, dx) {
    var k = st.tipo, B = k === 'smg' ? S_APUNTA : k === 'mg' ? M_APUNTA : k === 'pistola' ? P_AP2 : APUNTA;
    copiar(P, B, ['rp', 'rn', 'rfl', 'rdv', 'rk', 'rc', 'lp', 'ln', 'lk', 'lfl', 'lc']);
    P[O.aim] = 0; P[O.look] = 0; P[O.gpw] = 1; P[O.gw] = 1; P[O.rw] = 1; P[O.lw] = 1; P[O.pv] = 1; P[O.ri] = 0; P[O.rfw] = 0; P[O.lfw] = 0;
    P[O.g] = x; P[O.g + 1] = y; P[O.g + 2] = z; P[O.gd] = dx; P[O.gd + 1] = -.12; P[O.gd + 2] = 1; P[O.gu] = 0; P[O.gu + 1] = 1; P[O.gu + 2] = .12;
    P[O.re] = -.6; P[O.re + 1] = -.9; P[O.re + 2] = -.3; P[O.le] = .6; P[O.le + 1] = -.9; P[O.le + 2] = -.3;
    var rate = k === 'smg' ? 9 : k === 'mg' ? 8 : k === 'pistola' ? 2 : .5, xx = t * rate, n = Math.floor(xx), ph = xx - n, e = (1 - ph) * (1 - ph) * (1 - ph), hh = hash(n * 3.1 + st.sd[2] * 9) - .5;
    var a = k === 'fusil' ? .3 : k === 'pistola' ? .25 : .12;
    P[O.gd + 1] += a * e; P[O.gd] += a * .8 * hh * e; P[O.g + 2] -= .03 * e; P[O.g + 1] += .01 * e;
    P[O.gd] += .1 * ruido(t, .7, st.sd[3] * 5); P[O.gd + 1] += .05 * ruido(t, .9, st.sd[4] * 5);
  }
  COB.ciego_arriba = function (P, t, st, o) {
    var h = altoDe(o, .95); bajoCuerpo(P, t, st, o, h, false); agitado(P, t, st, o, 1);
    P[O.ch] = .42; P[O.hd] = .35; P[O.hd + 1] = .1; P[O.pelR + 1] = -.1;
    var z = o && o.dist != null ? lim(o.dist + .05, .25, .55) : .42;
    ciego(P, t, st, o, -.06, h + .13, z, 0);
  };
  COB.ciego_lado = function (P, t, st, o) {
    var L = ladoDe(st, o); P.set(DEF); P[O.pel + 1] = .76; agitado(P, t, st, o, 1);
    P[O.pel] += L * .05; P[O.pelR + 1] = L * .35; P[O.ch + 1] = L * .15; P[O.ch] = .12; P[O.hd + 1] = -L * .35; P[O.hd] = .15; P[O.ch + 2] = L * .06;
    if (L > 0) P[O.f2] += .08; else P[O.f1] -= .08;
    /* con el borde real (o.borde: distancia lateral a la esquina libre) el arma sale justo pasando la esquina y el cuerpo
       se corre detrás de ella (el cuerpo no sale de la cobertura); sin dato, el arma a ,3 / ,42 del centro */
    var gx = L > 0 ? .3 : -.42;
    if (o && o.borde != null && abs(o.borde) < 1.5) { var dxb = lim(o.borde - L * (L > 0 ? .27 : .3), -.6, .6); correrZ(P, 0, dxb); gx += dxb; st.ciegoDx = dxb; }   // el hombro queda ,27 adentro de la esquina; el arma sale por fuera
    ciego(P, t, st, o, gx, 1.18, .3, L * .3);
  };
  /* recarga a cubierto: la recarga de cada arma con el cuerpo agachado detrás del parapeto */
  VAR.recarga_cubierto = { base: 'recarga', mod: function (P, ts, st, D, o) {
    var h = altoDe(o, .95); if (h >= 1.3) { P[O.pel + 1] = min(P[O.pel + 1], .76); P[O.hd] += .1; return; }
    var py = lim(h - .58, .3, .5);
    for (var i = 0; i < LOW.length; i++) { var j = O[LOW[i]], n = SZ[LOW[i]]; for (var q = 0; q < n; q++) P[j + q] = APK[j + q]; }
    P[O.pel + 1] = py; P[O.f1 + 2] -= (.5 - py) * .5; P[O.pelR] = .25; P[O.pelR + 1] = -.25; P[O.ch] += .12; P[O.hd] += .08;
    var dz = o && o.dist != null ? lim(o.dist - .4, -.3, .25) : 0; correrZ(P, dz);
  } };
  /* ametralladora apoyada: las patas del bípode sobre la cara de arriba del parapeto (st.apoyoY, entre st.apoyoZ0 y
     st.apoyoZ1), culata al hombro, la izquierda sobre la culata. Postura por la altura: de pie, de rodilla o cuerpo a
     tierra (parapeto bajo). La altura de la cadera y la distancia a la pared salen de lo medido en el cuadro anterior
     (pivote del bípode respecto de la cadera, st.bipOffs por postura): el pivote queda a ,86 del largo de pata sobre el
     borde y el pie de la pata a media cara de arriba (o a ,18 del frente si el parapeto es grueso). */
  function mgApoyo(P, t, st, o) {
    var h = altoDe(o, 1.0), esp = o && o.esp > 0 ? o.esp : .45, dist = o && o.dist != null ? o.dist : .55;
    var post = st.mgPost;
    if (!post || abs((st.mgPostH || 0) - h) > .04) { post = h < .52 ? 'tum' : h < .92 ? 'rod' : 'pie'; st.mgPost = post; st.mgPostH = h; }
    evaluar(st, post === 'tum' ? 'tumbado' : post === 'rod' ? 'apuntar_agachado' : 'apuntar', t, P, o);
    var L = st.pf.pierna * st.pk * st.gs, cs = cos(.3), k = st.bipOffs && st.bipOffs[post];
    var sube = h + .86 * L * cs;                                                   // altura del pivote sobre el piso
    if (post === 'pie') P[O.pel + 1] = k ? lim(sube - k[1], .56, .8) : lim(h - .265, .6, .79);
    else if (post === 'rod') P[O.pel + 1] = k ? lim(sube - k[1], .27, .64) : lim(h - .255, .36, .62);
    else {
      /* cuerpo a tierra detrás de un parapeto bajo: se levanta sobre los codos (el pecho sube) hasta que el bípode apoya */
      if (st.bipAlto != null && st.mgPostV === 'tum') st.tumA = lim((st.tumA || 0) + (.86 * L * cs - st.bipAlto) * 1.4, 0, .85);
      var ta = st.tumA || 0; P[O.ch] -= ta; P[O.hd] += ta * .85; P[O.pel + 1] += ta * .06; P[O.ap] = lim(P[O.ap], -.1, .1);
    }
    st.mgPostV = post;    P[O.bip] = 1; P[O.apo] = 1; st.apoyoY = h; st.apoyoZ0 = dist - .02; st.apoyoZ1 = dist + esp + .02;
    if (post !== 'tum') {
      P[O.lp] = PM.culata[0]; P[O.lp + 1] = PM.culata[1]; P[O.lp + 2] = PM.culata[2]; P[O.ln] = 0; P[O.ln + 1] = 0; P[O.ln + 2] = 1; P[O.lk] = .85; P[O.lc] = .045; P[O.le] = .3; P[O.le + 1] = -1; P[O.le + 2] = .1;
      P[O.ap] = lim(P[O.ap], -.12, .12);
    }
    /* el pie de la pata (adelante del pivote ~ ,5 L) a media cara de arriba */
    var zPie = dist + lim(esp * .5, .06, .18), zP = zPie - .5 * L * cs, pz0 = P[O.pel + 2];
    var dz = k ? lim(zP - k[2] - pz0, -.95, .4) : lim(dist + .25 - .9, -.45, .2);
    correrZ(P, dz); st.mgDz = dz;
    agitado(P, t, st, o, .4);
  }
  COB.mg_apoyo = function (P, t, st, o) { if (st.tipo !== 'mg') return COB.asomar_arriba(P, t, st, o); mgApoyo(P, t, st, o); };
  COB.mg_apoyo_disparo = function (P, t, st, o) { if (st.tipo !== 'mg') return COB.disparo_arriba(P, t, st, o); mgApoyo(P, t, st, o); retro(P, t, 8, .018, st); };
  var MR_K = ['lp', 'ln', 'lk', 'lc', 'lfl', 'lw', 'mag', 'cant'];
  COB.mg_apoyo_recarga = function (P, t, st, o) {
    if (st.tipo !== 'mg') return evaluar(st, 'recarga_cubierto', t, P, o);
    mgApoyo(P, t, st, o); var ts = t * st.vel; if (ts >= C_MG_REC.dur) return;
    evalClip(C_MG_REC, ts, _tmp); copiar(P, _tmp, MR_K);
    /* la cartuchera: en el pecho (de pie), no en el piso */
    P[O.lfw] = 0; P[O.lf] = POUCH_L[0] + .02; P[O.lf + 1] = POUCH_L[1] + .03 * sin(ts * 3); P[O.lf + 2] = POUCH_L[2] + .04; P[O.lm] = 0; P[O.lm + 1] = -.3; P[O.lm + 2] = -1;
    P[O.hd] += .2 * ventana(ts, .2, 2.6, .3); P[O.look] = 1 - .6 * ventana(ts, .2, 2.7, .3);
  };
  var DUR_X = { mg_apoyo_recarga: function (k) { return k === 'mg' ? C_MG_REC.dur : A.duracion('recarga_cubierto', k); } };
  A.COBERTURA = Object.keys(COB).concat(['recarga_cubierto']);
  A.PISTOLA = ['idle', 'alerta', 'desenfundar', 'enfundar', 'apuntar', 'apuntar_una', 'apuntar_dos', 'disparo', 'recarga', 'caminar', 'paseo', 'trotar', 'ordenar', 'senalar', 'agachado', 'apuntar_agachado', 'avance_agachado', 'tumbado', 'disparo_tumbado', 'suprimido'];
  ['alerta', 'apuntar_una', 'apuntar_dos', 'desenfundar', 'enfundar', 'ordenar', 'senalar', 'paseo'].concat(Object.keys(COB), ['recarga_cubierto']).forEach(function (k) { if (A.ESTADOS.indexOf(k) < 0) A.ESTADOS.push(k); });
  var A_DUR0 = A.duracion;
  A.duracion = function (e, tipo) { if (DUR_X[e]) return DUR_X[e](tipo || 'fusil'); if (tipo === 'pistola') { var e2 = ALIAS_P[e] || e; if (C_W.pistola[e2]) return C_W.pistola[e2].dur; } return A_DUR0(e, tipo); };

  /* ======================= tanda 10: la Yunta (tirador y cargador de ametralladora) y los estados de la doctrina =======================
     Lógica tomada de la dotación de la MG-15 de FreeBuff (v54/src/x_fiordo_v54.js: vigila -> alerta -> fuego por ráfagas,
     cinta con el cargador que busca, alimenta y palmea), rehecha sobre el soldado procedural y las armas de cada bando
     (VMG19 en Veyrn, Type 99 en Volskaya). Estados del tirador (yt_*) y del cargador (yc_*); la postura sale de o.post
     ('tum' cuerpo a tierra, 'rod' de rodilla, 'pie') o del parapeto (o.alto: bípode sobre el borde, como mg_apoyo).
     El cargador está a la izquierda del tirador; con o.par (el soldado del tirador o del cargador) las manos van a los
     puntos reales del arma y del cuerpo del otro (cargador, asa del cañón, mano izquierda, hombro), medidos cada cuadro. */
  var YUN = {}, YDUR = {};
  A.YUNTA = []; A.DOCTRINA = [];
  function yPost(st, o) { var p = o && o.post; if (o && o.alto > 0) p = 'apo'; return p === 'apo' || p === 'tum' || p === 'rod' || p === 'pie' ? p : 'tum'; }
  /* base del tirador: el arma al hombro en su postura */
  function ytBase(P, t, st, o) {
    var p = yPost(st, o); st.yPost = p;
    if (st.tipo !== 'mg') { evaluar(st, p === 'tum' ? 'tumbado' : p === 'rod' ? 'apuntar_agachado' : 'apuntar', t, P, o); return p; }
    if (p === 'apo') mgApoyo(P, t, st, o);
    else if (p === 'tum') { EST.tumbado(P, t, st, o); copiar(P, M_TUMBA, MANOS_C.concat(['bip'])); }
    else if (p === 'rod') { P.set(M_APK); respirar(P, t, st, .5); P[O.ap] += (o && o.pitch || 0); }
    else { EST.apuntar(P, t, st, o); copiar(P, M_APUNTA, MANOS_C); }
    return p;
  }
  /* ráfagas: con o.tiro (segundos desde el último disparo real de la IA) el retroceso va con los tiros reales; sin dato,
     ráfagas de 6-9 tiros a 8 por segundo con pausas de ,5-1 s (como la MG-15: 18 tiros y pausa, acá más cortas) */
  function rafaga(st, t, o) {
    if (o && o.tiro != null) return o.tiro < .2 ? 1 : 0;
    var T0 = 1.6 + st.sd[2] * .6, x = (t + st.sd[1] * 3) % T0, d = (6 + Math.floor(st.sd[3] * 4)) / 8;
    return x < d ? 1 : 0;
  }
  var AMAG = [0, 0, 0];
  YUN.yt_vigila = function (P, t, st, o) {
    var p = ytBase(P, t, st, o), sd = st.sd;
    /* sin mirar por el alza: la cabeza alta barre el sector despacio; el arma deriva un poco con el barrido */
    P[O.look] = 0; P[O.hd + 1] += .42 * ruido(t, .2, sd[7] * 6); P[O.hd] += p === 'tum' ? -.22 : -.08; P[O.ayw] += .05 * ruido(t, .15, sd[7] * 6);
    st.yFuego = 0;
  };
  YUN.yt_alerta = function (P, t, st, o) {
    ytBase(P, t, st, o); var k = sst(t / .55);
    /* la mejilla baja a la culata y el arma se asienta (de vigilar a apuntar en ,55 s) */
    P[O.look] *= k; P[O.hd] += -.2 * (1 - k); P[O.ap] += .04 * (1 - k) * sin(t * 9); st.yFuego = 0;
  };
  YUN.yt_fuego = function (P, t, st, o) {
    var p = ytBase(P, t, st, o), f = rafaga(st, t, o); st.yFuego = f;
    if (f) retro(P, t, 8, p === 'tum' || p === 'apo' ? .016 : p === 'rod' ? .03 : .04, st);
    else {
      /* en la pausa, cada tanto la izquierda toca el cargador (arriba en la Type 99, abajo en la VMG19) y vuelve a la culata o al guardamanos */
      var T1 = 5.5 + st.sd[4] * 3, x = (t + st.sd[5] * 4) % T1, w = ventana(x, T1 - 1.1, T1 - .35, .2);
      if (w > 0) { var j = O.lp; P[j] += (PM.mag[0] - P[j]) * w; P[j + 1] += (PM.mag[1] + .02 - P[j + 1]) * w; P[j + 2] += (PM.mag[2] - .02 - P[j + 2]) * w; P[O.ln] += (-1 - P[O.ln]) * w; P[O.ln + 2] += (.2 - P[O.ln + 2]) * w; P[O.lk] += (.6 - P[O.lk]) * w; P[O.hd] += .08 * w; }
    }
  };
  /* cambio de cargador: solo, el clip de la ametralladora (C_MG_REC); con el cargador al lado, el tirador saca el vacío y lo
     tira, vuelve a la culata y amartilla cuando el cargador ya puso el nuevo (1,8 s) */
  var C_YT_CINTA = clip(M_TUMBA, [
    [0, {}],
    [.3, { lp: PM.mag, ln: [-1, 0, .2], lk: .95, lc: .04, cant: -.1, look: .6 }],
    [.45, { mag: 1, lp: [PM.mag[0], PM.mag[1] + .02, PM.mag[2] - .1] }],
    [.62, { lp: M_MAGD }],
    [.72, { mag: 2, lp: [PM.mag[0] + .08, PM.mag[1] + .05, PM.mag[2] - .3] }],
    [1.0, { lp: PM.culata, ln: [0, 0, 1], lk: .85, lc: .045, look: .8 }],
    [1.78, {}],
    [1.8, { mag: 0, cant: 0 }],
    [2.05, { lp: PM.carga, ln: [-1, 0, 0], lk: .9, lc: .04 }],
    [2.22, { lp: [PM.carga[0], PM.carga[1] + .17, PM.carga[2]] }],
    [2.36, { lp: PM.carga }],
    [2.7, { lp: PM.culata, ln: [0, 0, 1], lk: .85, lc: .045, look: 1 }],
    [3.0, {}]
  ], 'tumbado');
  var YT_MANO = ['lp', 'ln', 'lk', 'lc', 'lfl', 'lw', 'lfw', 'lf', 'lm', 'mag', 'cant', 'look'];
  YUN.yt_cinta = function (P, t, st, o) {
    ytBase(P, t, st, o); st.yFuego = 0; var ts = t * st.vel, C = st.yPar && st.yModo !== 'pasa' ? C_YT_CINTA : C_MG_REC; if (ts >= C.dur) return;
    evalClip(C, ts, _tmp); copiar(P, _tmp, YT_MANO);
    if (st.yPost !== 'tum') { P[O.look] = min(P[O.look], .5); P[O.cant] *= .5; }
  };
  YDUR.yt_cinta = function (st) { return (st && st.yPar && st.yModo !== 'pasa' ? C_YT_CINTA : C_MG_REC).dur; };
  /* cambio de cañón caliente: el trapo en la izquierda, la mano al asa (Type 99) o al cañón delante del guardamanos (VMG19);
     destraba, lo saca hacia adelante y lo deja en el suelo a la izquierda (humea); toma el de repuesto (del cargador, o del
     suelo si está solo), lo calza y traba. El arma baja del hombro y se corre atrás sobre el bípode para que el cañón quede a
     mano; el cuerpo se levanta sobre los codos. lq = 1: lp en coordenadas de la malla (el asa de CAJAS). */
  var YT_CN_K = ['lp', 'ln', 'lk', 'lc', 'lq', 'lw', 'lfw', 'lf', 'lm', 'cn', 'trp', 'look', 'aim'];
  var C_YT_CANON = clip(M_TUMBA, [
    [0, {}],
    [.12, { trp: 1 }],
    [.4, { look: 0, lw: 0, lfw: 1, lf: [.2, .12, .45], lm: [0, -1, .3], lk: .8 }],
    [.72, { lw: 1, lfw: 0, lq: 1, lp: [0, .02, .03], ln: [0, 0, -1], lk: .9, lc: .045 }],
    [.95, { lp: [0, 0, 0] }],
    [1.0, { cn: 1 }],
    [1.5, { lp: [0, -.14, .04] }],
    [1.62, { lp: [.06, -.16, .1] }],
    [1.9, { lw: 0, lfw: 1, lf: [.4, .05, .55], lm: [0, -1, 0], lk: .85, lq: 0 }],
    [2.12, {}],
    [2.15, { cn: 2, lf: [.38, .1, .52] }],
    [2.55, { lf: [.27, .14, .52], lk: .9 }],
    [2.62, {}],
    [2.65, { cn: 3 }],
    [2.95, { lw: 1, lfw: 0, lq: 1, lp: [.06, -.16, .1], ln: [0, 0, -1] }],
    [3.1, { lp: [0, -.14, .04] }],
    [3.45, { lp: [0, 0, 0] }],
    [3.62, {}],
    [3.65, { cn: 0 }],
    [3.98, { lq: 0, lp: PM.culata, ln: [0, 0, 1], lk: .85, look: 1 }],
    [4.05, {}],
    [4.08, { trp: 0 }],
    [4.2, {}]
  ], 'tumbado');
  /* el arma, en el cambio: fuera del hombro y corrida atrás para que el asa quede a ,45 del hombro izquierdo (prone) */
  YUN.yt_canon = function (P, t, st, o) {
    var p = ytBase(P, t, st, o); st.yFuego = 0; var ts = t * st.vel, D = C_YT_CANON.dur; if (ts >= D) return;
    evalClip(C_YT_CANON, ts, _tmp); copiar(P, _tmp, YT_CN_K); if (!st.cg || !st.cg.cn) { P[O.cn] = 0; }
    var w = ventana(ts, .2, D - .2, .35);
    P[O.aim] = 1 - .85 * w; P[O.look] *= 1 - w;
    if (p === 'tum') { P[O.ch] -= .28 * w; P[O.hd] += .3 * w; P[O.g + 2] -= .1 * w; }
    else P[O.ch] += .12 * w;
    /* sin el arma al hombro, la posición de la culata la da g (pecho): se deja donde quedó el hombro y se baja la boca */
    P[O.ap] -= .06 * w; P[O.hd + 1] += .35 * w * ventana(ts, 1.7, 2.7, .25);
  };
  YDUR.yt_canon = function () { return C_YT_CANON.dur; };

  /* ---- cargador: el fusil queda en el suelo a su izquierda y trabaja con las dos manos ---- */
  var SUELO_F = { gw: 1, gpw: 1, g: [.44, .035, .34], gd: [.02, 0, 1], gu: [1, 0, 0], rw: 0, lw: 0, rfw: 1, lfw: 1, aim: 0, look: 0, ri: 1, bip: 0 };
  var YC_TUM = ext(TUMBA_Q, Object.assign({}, SUELO_F, { rf: [-.26, .09, .66], rm: [0, -1, .2], rk: .5, lf: [.1, .045, .56], lm: [0, -1, .2], lk: .4,
    re: [-.6, -1, .2], le: [.6, -1, .1], ch: [-.32, .14, .1], hd: [-.55, -.25, 0], pelR: [1.5, -.12, .1] }));
  var YC_ROD = ext(AP_V.apuntar_rodilla, Object.assign({}, SUELO_F, { g: [.42, .035, .28], pelR: [.05, -.1, 0], ch: [.25, .05, 0], hd: [.1, -.2, 0],
    rf: [-.2, .62, .4], rm: [0, -1, .3], rk: .5, lf: [.14, .55, .26], lm: [0, -1, .3], lk: .4, re: [-.7, -1, .1], le: [.7, -1, .1] }));
  var YC_PIE = ext(DEF, Object.assign({}, SUELO_F, { g: [.42, .035, .3], pel: [0, .77, 0], ch: [.12, .08, 0], hd: [.05, -.25, 0],
    rf: [-.22, 1.1, .38], rm: [0, -1, .3], rk: .5, lf: [.24, .93, .07], lm: [-1, 0, .1], lk: .35, re: [-.6, -1, .1], le: [.25, -.1, -1] }));
  function ycBase(P, t, st, o) {
    var p = yPost(st, o), apo = p === 'apo'; if (apo) p = o.alto < .52 ? 'tum' : o.alto < .92 ? 'rod' : 'pie'; st.yPost = p;
    P.set(p === 'tum' ? YC_TUM : p === 'rod' ? YC_ROD : YC_PIE); respirar(P, t, st, p === 'tum' ? .6 : 1);
    if (apo) correrZ(P, o && o.dist != null ? lim(o.dist - .35, -.3, .25) : 0);
    /* de costado hacia el arma (que está a su derecha): el cuerpo gira hacia el tirador */
    rotY(P, p === 'tum' ? -.16 : p === 'rod' ? -.3 : -.2);
    /* cuerpo a tierra, la cabeza a la altura del hombro del tirador (no junto a la suya) */
    if (p === 'tum') correrZ(P, -.22, .05);
    return p;
  }
  /* objetivo de una mano del cargador (espacio del soldado) desde un punto del compañero (mundo); si no llega, el cuerpo se
     inclina hacia él (hasta ,16) y la mano queda en el borde del alcance */
  var _yv = new T.Vector3(), _yv2 = new T.Vector3(), _yq = new T.Quaternion(), _yq2 = new T.Quaternion(), _ym = new T.Matrix4();
  function aLocal(st, w, out) {
    var s = st.sold; _ym.compose(s.position, s.quaternion, s.scale).invert(); return out.copy(w).applyMatrix4(_ym);
  }
  function manoA(P, st, k, wp, kk, inclina) {
    if (!wp || !(kk > 0)) return; aLocal(st, wp, _yv); var j = O[k + 'f'];
    if (st.yH) {
      /* alcance desde el hombro (medido el cuadro anterior) */
      var h = k === 'r' ? st.yH[0] : st.yH[1], dx = _yv.x - h.x, dy = _yv.y - h.y, dz = _yv.z - h.z, d = sqrt(dx * dx + dy * dy + dz * dz), R = (st.L[0] + st.L[1]) * .96;
      if (d > R && inclina) { var ex = min(.16, d - R), ux = dx / d, uz = dz / d; P[O.pel] += ux * ex * .9; P[O.pel + 2] += uz * ex * .5; P[O.ch + 2] -= ux * ex * 1.4; P[O.f1] += ux * ex * .3; P[O.f2] += ux * ex * .3; d -= ex; }
      if (d > R) { var f = R / d; _yv.set(h.x + dx * f, h.y + dy * f, h.z + dz * f); }
    }
    P[j] += (_yv.x - P[j]) * kk; P[j + 1] += (_yv.y - P[j + 1]) * kk; P[j + 2] += (_yv.z - P[j + 2]) * kk;
  }
  function miraA(P, st, wp, kk) {
    if (!wp || !(kk > 0)) return; aLocal(st, wp, _yv); var yw = Math.atan2(_yv.x, _yv.z), pt = -Math.atan2(_yv.y - 1.45 * (st.yPost === 'tum' ? .2 : st.yPost === 'rod' ? .72 : 1), sqrt(_yv.x * _yv.x + _yv.z * _yv.z));
    P[O.hd + 1] += (lim(yw - P[O.ch + 1] - P[O.pelR + 1], -1.1, 1.1) - P[O.hd + 1]) * kk; P[O.hd] += (lim(pt, -.6, .6) - P[O.hd]) * kk * .6;
  }
  function parW(st) { var q = st.yPar; return q && q.yW && q.yW.ok ? q.yW : null; }
  YUN.yc_vigila = function (P, t, st, o) {
    ycBase(P, t, st, o); var W = parW(st), sd = st.sd;
    /* con un cargador lleno en la derecha, listo; mira al sector y cada tanto al arma */
    P[O.pc] = 1; P[O.rk] = .8;
    P[O.hd + 1] += .35 * ruido(t, .2, sd[7] * 6); P[O.hd] += .06 * ruido(t, .17, sd[0] * 5);
    if (W) miraA(P, st, W.mira, .5 * ventana((t + sd[2] * 6) % 7, 5, 6.6, .3));
  };
  YUN.yc_alimenta = function (P, t, st, o) {
    ycBase(P, t, st, o); var W = parW(st), sd = st.sd, modo = st.yPar ? st.yPar.yModo : 'sup';
    /* durante el fuego: Type 99, la mano sobre el cargador de arriba (lo asienta); VMG19, el cargador nuevo cerca de la mano
       del tirador; cinta, la guía en la boca de alimentación con un vaivén al ritmo de los tiros */
    P[O.pc] = modo === 'cinta' ? 0 : 1; P[O.rk] = .8;
    if (W) {
      var tiro = st.yPar.yFuego ? 1 : 0, k = .85;
      if (modo === 'cinta') { manoA(P, st, 'r', W.feed, k, true); P[O.rf + 1] += .02 * tiro * sin(t * 50); P[O.rm] = 1; P[O.rm + 1] = 0; P[O.rm + 2] = .2; }
      else if (modo === 'sup') { manoA(P, st, 'r', W.feedA, k, true); P[O.pc] = 0; P[O.rm] = 0; P[O.rm + 1] = -1; P[O.rm + 2] = .1; P[O.rk] = .45; }
      else { manoA(P, st, 'r', W.manoE, k, true); P[O.rm] = .3; P[O.rm + 1] = 0; P[O.rm + 2] = 1; }
      miraA(P, st, W.mira, .7);
    }
    P[O.hd] += .02 * ruido(t, .9, sd[3] * 5);
  };
  /* la cinta / el cargador nuevo: Type 99, lo pone arriba (desde 1,0 s, entra a 1,8 s, lo asienta); VMG19, se lo pasa a la
     mano del tirador (1,1 s) y el tirador lo calza; cinta, la pasa por la boca y la tira de la punta. Al final palmea el hombro */
  YUN.yc_cinta = function (P, t, st, o) {
    ycBase(P, t, st, o); var W = parW(st), ts = t * st.vel, modo = st.yPar ? st.yPar.yModo : 'sup';
    P[O.rk] = .85;
    /* 0 - ,9: saca el cargador nuevo de la bolsa (la derecha a la cadera) */
    var wB = ventana(ts, 0, 1.0, .25);
    if (wB > 0) { var j = O.rf; P[j] += (-.2 - P[j]) * wB; P[j + 1] += ((st.yPost === 'tum' ? .14 : .9) - P[j + 1]) * wB; P[j + 2] += ((st.yPost === 'tum' ? .25 : .1) - P[j + 2]) * wB; }
    P[O.pc] = ts > .45 && ts < (modo === 'pasa' ? 1.25 : 1.8) ? 1 : 0;
    if (W) {
      var w = ventana(ts, .85, 2.25, .3);
      if (modo === 'pasa') manoA(P, st, 'r', W.manoE, ventana(ts, .8, 1.5, .25), true);
      else { manoA(P, st, 'r', ts < 1.5 ? W.feedA : W.feed, w, true); if (modo === 'sup') { P[O.rm] += (0 - P[O.rm]) * w; P[O.rm + 1] += (-1 - P[O.rm + 1]) * w; } }
      st.yAlinea = modo !== 'pasa' && ts > 1.05 && ts < 1.8 ? 1 : 0;
      /* palmada en el hombro: «¡listo!» */
      var wt = ventana(ts, 2.35, 3.0, .12); if (wt > 0) { manoA(P, st, 'r', W.hombro, wt, true); P[O.rf + 1] += .03 * wt * max(0, sin((ts - 2.4) * 22)); P[O.rk] = .3; P[O.rm] = 0; P[O.rm + 1] = -1; P[O.rm + 2] = 0; }
      miraA(P, st, W.feed, .8 * ventana(ts, .6, 2.3, .3));
    }
  };
  YDUR.yc_cinta = function () { return 3.1; };
  /* cañón: saca el de repuesto de la funda (espalda) y se lo da en la mano al tirador (2,4-2,85 s); se echa atrás */
  YUN.yc_canon = function (P, t, st, o) {
    ycBase(P, t, st, o); var W = parW(st), ts = t * st.vel;
    var wB = ventana(ts, .2, 1.2, .3); if (wB > 0) { var j = O.rf; P[j] += (-.12 - P[j]) * wB; P[j + 1] += ((st.yPost === 'tum' ? .4 : 1.25) - P[j + 1]) * wB; P[j + 2] += (-.05 - P[j + 2]) * wB; P[O.hd + 1] -= .5 * wB; }
    P[O.cnr] = ts > .7 && ts < 2.85 ? 1 : 0; P[O.rk] = .9; P[O.trp] = 0;
    if (W) { manoA(P, st, 'r', W.manoE, ventana(ts, 1.3, 2.9, .3), true); miraA(P, st, W.canon, ventana(ts, 1, 3.6, .3)); }
  };
  YDUR.yc_canon = function () { return C_YT_CANON.dur; };
  /* bajo fuego: la cabeza abajo, el brazo sobre la nuca, pegado al suelo o encogido de rodillas */
  YUN.yc_agacha = function (P, t, st, o) {
    var p = ycBase(P, t, st, o), r = max(0, ruido(t, 6, st.sd[1] * 9) - .5);
    P[O.pc] = 0; P[O.rfw] = 0; P[O.rf] = -.06; P[O.rf + 1] = .42; P[O.rf + 2] = .02; P[O.rm] = 0; P[O.rm + 1] = -1; P[O.rm + 2] = -.2; P[O.rk] = .4; P[O.re] = -1; P[O.re + 1] = .3; P[O.re + 2] = .2;
    if (p === 'tum') { P[O.ch] += .25; P[O.hd] += .45; P[O.pel + 1] -= .02; }
    else { P[O.pel + 1] -= .08; P[O.ch] += .35; P[O.hd] += .3; }
    P[O.ch] += .06 * r; P[O.hd] += .08 * r;
  };
  /* palmear el hombro del tirador (dos golpes), fuera del cambio de cinta */
  YUN.yc_palmea = function (P, t, st, o) {
    ycBase(P, t, st, o); var W = parW(st), ts = t * st.vel, w = ventana(ts, .1, 1.0, .18);
    if (W && w > 0) { manoA(P, st, 'r', W.hombro, w, true); P[O.rf + 1] += .035 * w * max(0, sin((ts - .2) * 20)); P[O.rk] = .3; P[O.rm] = 0; P[O.rm + 1] = -1; P[O.rm + 2] = 0; miraA(P, st, W.hombro, w); }
  };
  YDUR.yc_palmea = function () { return 1.15; };
  /* buscar munición: avance agachado con el fusil en la derecha; volver: la caja en la izquierda, colgando del asa */
  var YC_BUSCA = ext(AGMAR, {});
  var YC_CAJA = ext(AGMAR, { lw: 0, lfw: 1, lf: [.26, .48, .02], lm: [-1, 0, 0], lk: .9, le: [.3, 0, -1], cj: 1, ch: [.2, .05, .06] });
  MARCHAS.yc_busca = MARCHAS.avance_agachado; MARCHAS.yc_vuelve = MARCHAS.avance_agachado;
  var M_AG = marcha('avance_agachado');
  YUN.yc_busca = function (P, t, st, o) { st.mbase = YC_BUSCA; M_AG(P, t, st, o); st.mbase = null; P[O.hd + 1] += .3 * ruido(t, .4, st.sd[7] * 6); };
  YUN.yc_vuelve = function (P, t, st, o) { st.mbase = YC_CAJA; M_AG(P, t, st, o); st.mbase = null; P[O.cj] = 1; P[O.lf + 2] += .02 * sin(t * 6); };

  /* ---- estados de la doctrina: paso cauteloso, descanso, reorganización, exhausto, gestos de mando, avisar, proteger herido ---- */
  /* base de cada arma con la izquierda libre (el arma en la derecha): para gestos y avisos */
  function libreDe(st) {
    var k = st.tipo; if (k === 'pistola') return P_BAJA; if (k === 'smg') return S_COLG; if (k === 'mg') return M_ORDEN; return F_BAJO;
  }
  /* paso cauteloso: el arma alta (al hombro con la boca un poco abajo, sin mirar por el alza), paso corto, rodillas flojas */
  MARCHAS.paso_cauteloso = { v: .75, S: .62, beta: .66, h: .045, base: null, py: .745, bob: .006, lean: .12, sw: .11 };
  var M_CAUT = marcha('paso_cauteloso');
  var CAUT = { fusil: ext(APUNTA, { look: 0, ap: -.22 }), smg: ext(S_APUNTA, { look: 0, ap: -.22 }), mg: ext(M_HOMBRO, {}), pistola: ext(P_AP2, { look: 0, ap: -.25 }) };
  YUN.paso_cauteloso = function (P, t, st, o) {
    st.mbase = CAUT[st.tipo] || CAUT.fusil; M_CAUT(P, t, st, o); st.mbase = null;
    /* la cabeza y el arma barren juntas; el pecho mira donde apunta */
    var b = .3 * ruido(t, .22, st.sd[7] * 6); P[O.hd + 1] += b; P[O.ayw] += b * .6; P[O.ch + 1] *= .4;
  };
  /* descanso: el arma en descanso, el peso en una pierna, respiración larga; cada 14-20 s toma agua (si el KIT tiene cantimplora) */
  function cantDe(st) { var o = st.u.spOpc; if (!o) return 1; if (o.equipo === false) return 0; return o.kit && o.kit.cant === 0 ? 0 : 1; }
  YUN.descanso = function (P, t, st, o) {
    if (st.tipo === 'pistola') evaluar(st, 'idle', t, P, o); else { var I = IDLE_V[st.tipo] || IDLE_V.fusil; P.set(I[0]); st.idleIzq = true; }
    if (st.cant == null) st.cant = cantDe(st);
    var sd = st.sd; respirar(P, t * .7, st, 1.8);
    P[O.pel] += .045; P[O.pelR + 2] -= .06; P[O.pel + 1] -= .012; P[O.ch + 2] += .045; P[O.hd + 2] -= .03; P[O.f2] += .04; P[O.ch] += .03;
    P[O.hd + 1] += .3 * ruido(t, .12, sd[7] * 6); P[O.hd] += .08;
    var Td = 14 + sd[5] * 6, x = o && o.beber != null ? o.beber : (t + sd[2] * 9) % Td, D = 3.4;   // o.beber: fuerza el tramo del trago (hojas de prueba)
    if (st.cant && x < D) {
      var a = ventana(x, 0, D, .5), b = ventana(x, .9, D - .7, .35), j = O.lf;
      /* la mano va a la cadera (,0-,7: destapa), la cantimplora a la boca (,9-2,7) y vuelve */
      var tx = .19 + (.035 - .19) * b, ty = .93 + (1.43 - .93) * b, tz = -.02 + (.13 + .02) * b;
      P[O.lfw] = 1; P[O.lw] = 0; P[j] += (tx - P[j]) * a; P[j + 1] += (ty - P[j + 1]) * a; P[j + 2] += (tz - P[j + 2]) * a;
      P[O.lm] += (0 - P[O.lm]) * b; P[O.lm + 1] += (.3 - P[O.lm + 1]) * b; P[O.lm + 2] += (-1 - P[O.lm + 2]) * b; P[O.lk] = .9; P[O.le] = .7; P[O.le + 1] = -.6; P[O.le + 2] = .2;
      P[O.hd] -= .4 * b; P[O.cnt] = x > .35 && x < D - .3 ? 1 : 0;
    }
  };
  /* reorganización: trote hacia el pentarca mirando atrás cada 2-3 s (por encima del hombro izquierdo o derecho) */
  MARCHAS.reorganizacion = MARCHAS.trotar;
  YUN.reorganizacion = function (P, t, st, o) {
    evaluar(st, 'trotar', t, P, o);
    var T0 = 2.2 + st.sd[5], x = (t + st.sd[2] * 4) % T0, n = Math.floor((t + st.sd[2] * 4) / T0), L = hash(n + st.sd[3] * 7) > .5 ? 1 : -1, w = ventana(x, T0 - 1.0, T0 - .15, .25);
    P[O.hd + 1] += 1.15 * L * w; P[O.ch + 1] += .3 * L * w; P[O.hd] -= .1 * w;
  };
  /* exhausto: inclinado, las manos en las rodillas, el arma baja colgando de la derecha; respiración honda y rápida */
  var EXH_C = { pel: [0, .7, -.05], pelR: [.55, 0, 0], ch: [.35, 0, 0], hd: [-.6, 0, 0], f1: [-.13, .07, -.03], f2: [.13, .07, .06], k1: [-.4, 0, 1], k2: [.4, 0, 1],
    lw: 0, lfw: 1, lf: [.1, .53, .21], lm: [0, -1, .3], lk: .5, le: [.8, -.3, -.3], gw: 1, gpw: 1, re: [-.8, -.3, -.3], aim: 0, look: 0 };
  var EXH = { fusil: ext(F_BAJO, Object.assign({}, EXH_C, { g: [-.12, .54, .24], gd: [.05, -1, .3], gu: [0, .3, 1] })),
    smg: ext(S_COLG, Object.assign({}, EXH_C, { g: [-.12, .55, .25], gd: [.05, -1, .3], gu: [0, .3, 1] })),
    mg: ext(M_ORDEN, Object.assign({}, EXH_C, { g: [-.17, .36, .22], gd: [-.03, 1, .1], gu: [0, .1, -1] })),
    pistola: ext(P_BAJA, Object.assign({}, EXH_C, { g: [-.12, .55, .25], gd: [.05, -1, .3], gu: [0, .3, 1] })) };
  YUN.exhausto = function (P, t, st, o) {
    P.set(EXH[st.tipo] || EXH.fusil); var f = PI * 2 / 1.5, b = sin(t * f + st.sd[1] * 6);
    P[O.ch] -= .05 * b; P[O.pel + 1] += .006 * b; P[O.hd] += .04 * b; P[O.g + 1] += .006 * b; P[O.lf + 1] += .004 * b;
    P[O.hd + 1] += .15 * ruido(t, .2, st.sd[7] * 6);
  };
  /* gestos de mando (izquierda; el arma en la derecha): adelante, abajo, a mí, alto, silbato, conmigo. Espacio del soldado */
  var GK = ['lw', 'lfw', 'lf', 'lm', 'lk', 'le', 'hd', 'ch', 'sil', 'pel'];
  function gesto(keys) {
    var C = {}; ['fusil', 'smg', 'mg', 'pistola'].forEach(function (k) { var B = ext(k === 'pistola' ? P_BAJA : k === 'smg' ? S_COLG : k === 'mg' ? M_ORDEN : F_BAJO, { lw: 0, lfw: 1 }); C[k] = clip(B, keys.map(function (q) { return [q[0], q[1]]; }), 'idle'); });
    return C;
  }
  var ARRIBA = { lf: [.19, 1.8, .06], lm: [0, 0, 1], lk: .1, le: [1, 0, -.2] };
  var G_DEF = {
    senal_adelante: gesto([[0, {}], [.35, ARRIBA], [.55, {}], [.95, { lf: [.16, 1.32, .6], lm: [0, -1, .1], ch: [.1, 0, 0], hd: [.05, 0, 0] }], [1.2, {}], [1.6, { lf: [.24, .93, .07], lm: [-1, 0, .1], lk: .35, le: [.25, -.1, -1], ch: [0, 0, 0], hd: [0, 0, 0] }]]),
    senal_abajo: gesto([[0, {}], [.35, { lf: [.42, 1.27, .36], lm: [0, -1, 0], lk: .1, le: [1, -.2, -.3] }], [.6, { lf: [.44, 1.0, .38], pel: [0, .76, 0] }], [.85, { lf: [.42, 1.22, .36] }], [1.1, { lf: [.44, .99, .38], pel: [0, .75, 0] }], [1.35, { lf: [.42, 1.16, .36] }], [1.75, { lf: [.24, .93, .07], lm: [-1, 0, .1], lk: .35, le: [.25, -.1, -1], pel: [0, .79, 0] }]]),
    senal_ami: gesto([[0, {}], [.3, { lf: [.1, 1.8, .14], lm: [0, 0, 1], lk: .2, le: [1, 0, -.2], hd: [0, .5, 0] }], [.55, { lf: [.24, 1.82, .02] }], [.8, { lf: [.1, 1.8, -.1] }], [1.05, { lf: [-.03, 1.8, .03] }], [1.3, { lf: [.1, 1.8, .14] }], [1.5, { hd: [0, 0, 0] }], [1.85, { lf: [.24, .93, .07], lm: [-1, 0, .1], lk: .35, le: [.25, -.1, -1] }]]),
    senal_alto: gesto([[0, {}], [.32, Object.assign({}, ARRIBA, { lk: .95 })], [1.05, {}], [1.45, { lf: [.24, .93, .07], lm: [-1, 0, .1], lk: .35, le: [.25, -.1, -1] }]]),
    silbato: gesto([[0, {}], [.35, { lf: [.035, 1.43, .14], lm: [0, .2, -1], lk: .8, le: [1, -.5, -.3], hd: [-.12, 0, 0] }], [.42, { sil: 1 }], [.75, { ch: [-.04, 0, 0] }], [.95, { ch: [0, 0, 0] }], [1.15, { ch: [-.05, 0, 0] }], [1.3, { sil: 0, ch: [0, 0, 0] }], [1.7, { lf: [.24, .93, .07], lm: [-1, 0, .1], lk: .35, le: [.25, -.1, -1], hd: [0, 0, 0] }]]),
    conmigo: gesto([[0, {}], [.3, { lf: [.36, 1.45, -.22], lm: [0, 0, 1], lk: .1, le: [1, -.3, -.4], hd: [0, .9, 0], ch: [-.06, .25, 0] }], [.7, { lf: [.2, 1.8, .2], hd: [0, .3, 0], ch: [-.08, .1, 0] }], [1.05, { lf: [.12, 1.42, .6], lm: [0, -.4, 1], hd: [-.08, 0, 0], ch: [-.06, 0, 0] }], [1.4, {}], [1.9, { lf: [.24, .93, .07], lm: [-1, 0, .1], lk: .35, le: [.25, -.1, -1], hd: [0, 0, 0], ch: [0, 0, 0] }]])
  };
  Object.keys(G_DEF).forEach(function (nm) {
    YUN[nm] = function (P, t, st, o) {
      var C = G_DEF[nm][st.tipo] || G_DEF[nm].fusil, ts = t * st.vel;
      evalClip(C, min(ts, C.dur), P); respirar(P, t, st, .6);
      if (nm === 'conmigo') { P[O.ch] -= .05; P[O.hd] -= .05; }
    };
    YDUR[nm] = function (st) { return (G_DEF[nm][(st && st.tipo) || 'fusil'] || G_DEF[nm].fusil).dur; };
  });
  /* avisar a un compañero: señala con la izquierda hacia o.dir (rumbo local, rad; + a la izquierda) y le habla girando la
     cabeza hacia o.compa (rumbo local del compañero) con cabeceos cortos */
  YUN.avisar = function (P, t, st, o) {
    var B = libreDe(st); P.set(B); respirar(P, t, st, .8); var ts = t * st.vel, D = 2.3;
    var dir = o && o.dir != null ? o.dir : .5, cp = o && o.compa != null ? o.compa : -1.2, w = ventana(ts, 0, D, .35);
    var sx = .12, sy = 1.28, R = .55, cd = cos(dir), sd2 = sin(dir), j = O.lf;
    P[O.lw] = 0; P[O.lfw] = 1;
    P[j] += (sx + sd2 * R - P[j]) * w; P[j + 1] += (sy + .06 - P[j + 1]) * w; P[j + 2] += (cd * R - P[j + 2]) * w;
    P[O.lm] += (0 - P[O.lm]) * w; P[O.lm + 1] += (-1 - P[O.lm + 1]) * w; P[O.lk] = .75; P[O.le] = 1; P[O.le + 1] = -.3; P[O.le + 2] = -.3;
    var wc = ventana(ts, .65, 1.75, .2);
    P[O.hd + 1] += (lim(dir, -1.1, 1.1) * (1 - wc) + lim(cp, -1.2, 1.2) * wc - P[O.hd + 1]) * w; P[O.ch + 1] += .2 * dir * w * (1 - wc);
    P[O.hd] += .05 * wc * sin(ts * 14);
  };
  YDUR.avisar = function () { return 2.3; };
  /* proteger a un herido: de rodilla, apuntando afuera; cada 3-4 s mira al herido (abajo, a su izquierda) */
  YUN.proteger_herido = function (P, t, st, o) {
    evaluar(st, st.tipo === 'pistola' ? 'apuntar_agachado' : 'apuntar_rodilla', t, P, o);
    var T0 = 3 + st.sd[5], x = (t + st.sd[2] * 3) % T0, w = ventana(x, T0 - 1, T0 - .2, .2), L = o && o.lado ? (o.lado > 0 ? 1 : -1) : 1;
    P[O.look] *= 1 - w; P[O.hd + 1] += (L * .9 - P[O.hd + 1]) * w; P[O.hd] += .45 * w;
  };
  /* ======================= tanda 11: obstáculos (saltar, trepar apoyando la mano, bajar) =======================
     La raíz la mueve PROCSOLD por encima del obstáculo con A.saltoArco (la misma curva acá y allá: los pies y la mano
     quedan donde corresponde en el mundo). o.fase 0..1, o.alto = alto del obstáculo y o.largo = recorrido horizontal total
     (unidades del soldado), o.borde = distancia horizontal de la raíz al borde del obstáculo al empezar.
       salto_valla : hasta ~0,6 m, a una mano (la izquierda en el borde), piernas recogidas
       salto_apoyo : hasta ~1,1 m, la izquierda apoyada, la cadera sube de costado y las piernas pasan por encima
       bajar       : de un desnivel, flexión, caída corta y amortiguación */
  var SALTO = { salto_valla: { sube: [.12, .42], baja: [.55, .88], sobre: -.12, mano: [.04, .6], dur: .8 },
    salto_apoyo: { sube: [.08, .5], baja: [.6, .9], sobre: -.04, mano: [.02, .68], dur: 1.25 },
    bajar: { sube: [0, 0], baja: [.22, .7], sobre: 0, mano: [0, 0], dur: .6 } };
  A.SALTO = SALTO;
  /* fracción de altura (0..1 de o.alto, o de la caída en «bajar») y de avance horizontal de la raíz en la fase s */
  A.saltoArco = function (k, s, out) {
    var S = SALTO[k] || SALTO.salto_valla; out = out || [0, 0];
    if (k === 'bajar') { out[0] = -sst(lim((s - S.baja[0]) / (S.baja[1] - S.baja[0]), 0, 1)); out[1] = .15 * s + .85 * sst(lim((s - .1) / .7, 0, 1)); return out; }
    var up = sst(lim((s - S.sube[0]) / (S.sube[1] - S.sube[0]), 0, 1)), dn = sst(lim((s - S.baja[0]) / (S.baja[1] - S.baja[0]), 0, 1));
    out[0] = up * (1 - dn) * (1 + S.sobre) + 0; out[1] = .2 * s + .8 * sst(lim((s - .05) / .85, 0, 1)); return out;
  };
  var _arc = [0, 0], _arc2 = [0, 0];
  function saltoPose(k, P, t, st, o) {
    var S = SALTO[k], s = lim(o && o.fase != null ? o.fase : (t * st.vel) / S.dur, 0, 1), H = o && o.alto > 0 ? o.alto : .5, Lg = o && o.largo > 0 ? o.largo : 1.2, Bd = o && o.borde != null ? o.borde : .35;
    evaluar(st, st.tipo === 'pistola' ? 'trotar' : 'avance_agachado', t, P, null);
    A.saltoArco(k, s, _arc); var ry = _arc[0] * (k === 'bajar' ? H : H), rz = _arc[1] * Lg;    // altura y avance de la raíz (unidades del soldado)
    var aire = k === 'bajar' ? ventana(s, .2, .72, .12) : ventana(s, S.sube[0] + .08, S.baja[1] - .06, .14), tuck = aire;
    /* piernas: recogidas en el aire (los pies suben respecto de la raíz) y adelante; en «apoyo» pasan por el costado derecho */
    var lado = k === 'salto_apoyo' ? 1 : 0, fy = k === 'bajar' ? .12 : min(.42, H * .62);
    P[O.f1] += (-.16 - .1 * lado - P[O.f1]) * tuck; P[O.f1 + 1] += (fy - P[O.f1 + 1]) * tuck; P[O.f1 + 2] += (.12 - P[O.f1 + 2]) * tuck;
    P[O.f2] += (.06 - .12 * lado - P[O.f2]) * tuck; P[O.f2 + 1] += (fy * .85 - P[O.f2 + 1]) * tuck; P[O.f2 + 2] += (.2 - P[O.f2 + 2]) * tuck;
    P[O.t1] += .35 * tuck; P[O.t2] += .35 * tuck;
    /* cadera: se agacha antes de saltar y al caer (amortigua); en el aire va recogida */
    var pre = ventana(s, 0, k === 'bajar' ? .25 : S.sube[0] + .06, .1), cae = ventana(s, k === 'bajar' ? .66 : S.baja[1] - .06, 1, .1);
    P[O.pel + 1] -= .1 * pre + .14 * cae + .06 * tuck; P[O.ch] += .22 * pre + .3 * tuck + .18 * cae;
    if (lado) { P[O.pel] -= .06 * tuck; P[O.ch + 2] += .25 * tuck; P[O.pelR + 1] += .35 * tuck; }
    /* mano izquierda apoyada en el borde: un punto fijo del mundo (el borde), que en el espacio del soldado retrocede y baja
       mientras la raíz avanza y sube */
    if (k !== 'bajar') {
      var wm = ventana(s, S.mano[0], S.mano[1], .1), zB = Bd + .04;
      P[O.lw] *= 1 - wm; P[O.lfw] = max(P[O.lfw], wm > .02 ? 1 : 0);
      var lx = .14, ly = H - ry + .02, lz = zB - rz;
      P[O.lf] += (lx - P[O.lf]) * wm; P[O.lf + 1] += (ly - P[O.lf + 1]) * wm; P[O.lf + 2] += (lz - P[O.lf + 2]) * wm;
      P[O.lm] += (0 - P[O.lm]) * wm; P[O.lm + 1] += (-1 - P[O.lm + 1]) * wm; P[O.lm + 2] += (.15 - P[O.lm + 2]) * wm; P[O.lk] += (.55 - P[O.lk]) * wm;
      P[O.le] += (1 - P[O.le]) * wm; P[O.le + 1] += (-.2 - P[O.le + 1]) * wm;
    }
    P[O.look] *= 1 - aire * .7; P[O.hd] += .25 * pre;
  }
  ['salto_valla', 'salto_apoyo', 'bajar'].forEach(function (k) { YUN[k] = function (P, t, st, o) { saltoPose(k, P, t, st, o); }; YDUR[k] = function () { return SALTO[k].dur; }; A.DOCTRINA.push(k); });
  ['yt_vigila', 'yt_alerta', 'yt_fuego', 'yt_cinta', 'yt_canon', 'yc_vigila', 'yc_alimenta', 'yc_cinta', 'yc_canon', 'yc_agacha', 'yc_palmea', 'yc_busca', 'yc_vuelve'].forEach(function (k) { A.YUNTA.push(k); });
  ['paso_cauteloso', 'descanso', 'reorganizacion', 'exhausto', 'senal_adelante', 'senal_abajo', 'senal_ami', 'senal_alto', 'silbato', 'conmigo', 'avisar', 'proteger_herido'].forEach(function (k) { A.DOCTRINA.push(k); });
  A.YUNTA.concat(A.DOCTRINA).forEach(function (k) { if (A.ESTADOS.indexOf(k) < 0) A.ESTADOS.push(k); });
  Object.keys(YDUR).forEach(function (k) { DUR_X[k] = function (tipo) { return YDUR[k]({ tipo: tipo }); }; });

  /* ---- estado psicológico: capa sobre cualquier estado, con mezcla propia (,7 s) ----
     nervioso: mira a los lados a saltos, respira rápido, el arma no se queda quieta; asustado: se encoge (hombros, cabeza,
     rodillas), el arma pegada, dudas (se frena un instante); exhausto: respiración honda, el arma baja, la cabeza cae;
     heroico: erguido, el pecho y la barbilla arriba. */
  var PSI = ['nervioso', 'asustado', 'exhausto', 'heroico'];
  A.PSI = PSI.slice();
  function psique(P, t, st, o, dt) {
    var pk = o && o.psi, W = st.psiW || (st.psiW = { nervioso: 0, asustado: 0, exhausto: 0, heroico: 0 }), any = 0;
    for (var i = 0; i < 4; i++) { var k = PSI[i], obj = k === pk ? 1 : 0, w = W[k]; if (w !== obj) { w += (obj - w) * min(1, (dt || .016) / .7 * 2.2); if (abs(w - obj) < .002) w = obj; W[k] = w; } if (w > .001) any = 1; }
    if (!any) return;
    var sd = st.sd, w1 = W.nervioso, w2 = W.asustado, w3 = W.exhausto, w4 = W.heroico, apu = P[O.aim] > .5;
    if (w1 > .001) {
      respirar(P, t * 2.1, st, .9 * w1);
      var Ts = 1.1 + sd[4] * .8, n = Math.floor((t + sd[2] * 3) / Ts), x = (t + sd[2] * 3) % Ts, h = hash(n * 1.3 + sd[6] * 17) - .5, hp = hash((n - 1) * 1.3 + sd[6] * 17) - .5, s = sst(x / .18);
      var yaw = (hp + (h - hp) * s) * (apu ? .5 : 1.4);
      P[O.hd + 1] += yaw * w1; if (!apu) P[O.ch + 1] += yaw * .25 * w1;
      P[O.ap] += .012 * ruido(t, 3.1, sd[1] * 5) * w1; P[O.ayw] += .015 * ruido(t, 2.7, sd[3] * 5) * w1; P[O.g] += .006 * ruido(t, 3.3, sd[5] * 4) * w1;
    }
    if (w2 > .001) {
      P[O.ch] += .14 * w2; P[O.hd] += .16 * w2; P[O.pel + 1] -= .035 * w2 * sst(lim((P[O.pel + 1] - .52) / .12, 0, 1)); P[O.g + 2] -= .03 * w2; P[O.g + 1] -= .02 * w2;
      P[O.re] *= 1 - .3 * w2; P[O.le] *= 1 - .3 * w2;
      var Td = 4 + sd[5] * 3, xd = (t + sd[1] * 5) % Td, wd = ventana(xd, Td - .9, Td - .2, .15);
      P[O.hd + 1] += .5 * (sd[6] > .5 ? 1 : -1) * wd * w2; P[O.ch] += .06 * wd * w2;
      respirar(P, t * 1.7, st, .7 * w2);
    }
    if (w3 > .001) {
      respirar(P, t * 1.5, st, 1.8 * w3); P[O.hd] += .14 * w3; P[O.ch] += .08 * w3; if (!apu) { P[O.g + 1] -= .06 * w3; P[O.gd + 1] -= .1 * w3; } else P[O.ap] -= .05 * w3;
    }
    if (w4 > .001) { P[O.ch] -= .07 * w4; P[O.hd] -= .1 * w4; P[O.pelR] -= .05 * w4 * sst(lim((P[O.pelR] - .05) / .1, 0, 1)); }
  }

  /* ---- utilería de la Yunta y la doctrina: piezas simples, una vez por soldado, hijas de la mano ---- */
  var PROPG = null;
  function propG() {
    if (PROPG) return PROPG;
    var caja = new T.BoxGeometry(.11, .19, .26); caja.translate(0, -.13, 0);
    var asa = new T.BoxGeometry(.016, .03, .1); asa.translate(0, -.02, 0);
    var trapo = new T.BoxGeometry(.035, .1, .09); trapo.translate(-.022, -.07, .005);
    var cant = new T.CylinderGeometry(.042, .045, .15, 10); cant.rotateX(PI / 2); cant.translate(.0, -.06, .02);
    var tapa = new T.CylinderGeometry(.013, .013, .03, 6); tapa.rotateX(PI / 2); tapa.translate(0, -.06, .11);
    var sil = new T.CylinderGeometry(.008, .008, .055, 6); sil.rotateX(PI / 2); sil.translate(0, -.085, .03);
    PROPG = { caja: caja, asa: asa, trapo: trapo, cant: cant, tapa: tapa, sil: sil,
      mCaja: new T.MeshLambertMaterial({ color: 0x4e5236 }), mAsa: new T.MeshLambertMaterial({ color: 0x2b2a26 }), mTrapo: new T.MeshLambertMaterial({ color: 0x8a7f62 }),
      mCant: new T.MeshLambertMaterial({ color: 0x5f6448 }), mMet: new T.MeshLambertMaterial({ color: 0x77776f }), mSil: new T.MeshLambertMaterial({ color: 0xb08d3e }) };
    return PROPG;
  }
  function mk(geo, mat, par, nm) { var m = new T.Mesh(geo, mat); m.name = nm; m.visible = false; m.castShadow = true; m.userData.animPeine = 1; par.add(m); return m; }
  function utileria(st) {
    if (st.ut) return st.ut; var u = st.u, G = propG(); if (!u.mL || !u.mR) return null;
    var ut = st.ut = {};
    var cj = new T.Group(); cj.name = 'caja_municion'; cj.visible = false; cj.userData.animPeine = 1; u.mL.add(cj);
    var c1 = new T.Mesh(G.caja, G.mCaja); c1.castShadow = true; c1.userData.animPeine = 1; cj.add(c1); var c2 = new T.Mesh(G.asa, G.mAsa); c2.userData.animPeine = 1; cj.add(c2);
    cj.position.set(-.03, -.05, .0); ut.cj = cj;
    ut.trp = mk(G.trapo, G.mTrapo, u.mL, 'trapo');
    var cn = new T.Group(); cn.name = 'cantimplora_mano'; cn.visible = false; cn.userData.animPeine = 1; u.mL.add(cn);
    var q1 = new T.Mesh(G.cant, G.mCant); q1.userData.animPeine = 1; cn.add(q1); var q2 = new T.Mesh(G.tapa, G.mMet); q2.userData.animPeine = 1; cn.add(q2); cn.position.set(-.05, 0, 0); ut.cnt = cn;
    ut.sil = mk(G.sil, G.mSil, u.mL, 'silbato');
    return ut;
  }
  /* utilería del compañero: el cargador nuevo y el cañón de repuesto son las piezas del arma del tirador (misma malla) */
  function utilPar(st) {
    var q = st.yPar, C = q && q.cg; if (!C || !C.E) return null; var ut = st.utP;
    if (ut && ut.E === C.E) return ut;
    if (ut) { if (ut.pc) ut.pc.parent.remove(ut.pc); if (ut.cnr) ut.cnr.parent.remove(ut.cnr); }
    ut = st.utP = { E: C.E };
    var mk2 = function (lab, nm) { if (!C.E.n[lab]) return null; var g0 = new T.Group(); g0.name = nm; g0.visible = false; g0.userData.animPeine = 1; var m = new T.Mesh(geoDe(C.E, 0, lab), C.mesh.material); m.castShadow = true; m.userData.animPeine = 1; m.position.copy(C.E.cc[lab]).negate(); g0.add(m); st.u.mR.add(g0); g0.userData.pz = m; return g0; };
    ut.pc = mk2(1, 'cargador_yunta'); ut.cnr = mk2(2, 'canon_repuesto');
    return ut;
  }
  function utilUpd(st, P) {
    var need = P[O.cj] > .5 || P[O.trp] > .5 || P[O.cnt] > .5 || P[O.sil] > .5;
    if (need || st.ut) { var ut = utileria(st); if (ut) { ut.cj.visible = P[O.cj] > .5; ut.trp.visible = P[O.trp] > .5; ut.cnt.visible = P[O.cnt] > .5; ut.sil.visible = P[O.sil] > .5; } }
    if ((P[O.pc] > .5 || P[O.cnr] > .5 || st.utP) && st.yPar) {
      var up = utilPar(st);
      if (up) {
        var q = st.yPar, sq = (q.gs * (q.cg.mesh === q.gun ? 1 : q.cg.mesh.scale.x)) * (q.sold.scale.x / (st.sold.scale.x || 1));
        /* en la palma derecha: el cargador de canto, el cañón a lo largo del antebrazo */
        if (up.pc) {
          up.pc.visible = P[O.pc] > .5;
          if (up.pc.visible) {
            up.pc.scale.setScalar(sq); up.pc.position.set(.045, -.07, .02);
            /* al calzarlo, el cargador toma la orientación del arma del tirador (entra derecho en la boca) */
            if (st.yAlinea && q.cg.mesh.parent) { q.cg.mesh.getWorldQuaternion(_yq); st.u.mR.getWorldQuaternion(_yq2); up.pc.quaternion.copy(_yq2.invert().multiply(_yq)); }
            else up.pc.rotation.set(-1.2, 0, 1.57);
          }
        }
        if (up.cnr) { up.cnr.visible = P[O.cnr] > .5; if (up.cnr.visible) { up.cnr.scale.setScalar(sq); up.cnr.position.set(.03, -.075, .0); up.cnr.rotation.set(0, 0, 0); } }
      }
    } else if (st.utP) { if (st.utP.pc) st.utP.pc.visible = false; if (st.utP.cnr) st.utP.cnr.visible = false; }
  }
  A.utileria = function (sold) { var st = sold && sold.userData.animsold; return st ? { ut: st.ut || null, par: st.utP || null } : null; };

  /* ---- cañón caliente en el suelo (mundo): cae, se acuesta y humea; se va a los 30 s ---- */
  var CN_SUELO = [];
  function canonSuelo(st, prop) {
    if (typeof scene === 'undefined' || !scene || !prop.parent) return;
    prop.updateMatrixWorld(true); var m = new T.Mesh(prop.geometry, prop.material); m.name = 'canon_caliente'; m.userData.animPeine = 1; m.castShadow = true;
    prop.matrixWorld.decompose(m.position, m.quaternion, m.scale); scene.add(m);
    _e.setFromQuaternion(m.quaternion, 'YXZ'); var q1 = new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, _e.y, 0, 'YXZ'));
    CN_SUELO.push({ m: m, t: 0, y0: m.position.y, y1: st.sold.position.y + .025 * (st.sold.scale.x || 1), q0: m.quaternion.clone(), q1: q1, h: 0 });
    while (CN_SUELO.length > 6) { var v = CN_SUELO.shift(); if (v.m.parent) v.m.parent.remove(v.m); }
  }
  function sueloUpd(dt) {
    for (var i = CN_SUELO.length - 1; i >= 0; i--) {
      var c = CN_SUELO[i]; c.t += dt; var k = sst(c.t / .35);
      c.m.position.y = c.y0 + (c.y1 - c.y0) * (k * k); c.m.quaternion.copy(c.q0).slerp(c.q1, k);
      c.h -= dt; if (c.t > .4 && c.t < 12 && c.h <= 0 && typeof smoke === 'function') { c.h = .55; try { smoke(c.m.position.x, c.m.position.y + .05, c.m.position.z, .18, .8, 0xbab6ae, .35, .35); } catch (e) { } }
      if (c.t > 30) { if (c.m.parent) c.m.parent.remove(c.m); CN_SUELO.splice(i, 1); }
    }
  }
  /* ---- vainas servidas de la ametralladora: salen por la derecha del cajón, vuelan ,3 s y quedan en el suelo (160 a la vez) ---- */
  var VAI = null, VAI_I = 0, VAI_V = [], VAI_T = 0, _vm = new T.Matrix4(), _vq = new T.Quaternion(), _ve = new T.Euler(), _vs = new T.Vector3(), _vz = new T.Vector3(0, 0, 0);
  A.vainas = { on: true, n: 0 };
  function vainas() {
    if (VAI || typeof scene === 'undefined' || !scene) return VAI;
    var geo = new T.CylinderGeometry(.0068, .0068, .062, 6), mat = new T.MeshLambertMaterial({ color: 0xc8a24a });
    VAI = new T.InstancedMesh(geo, mat, 160); VAI.name = 'vainas_yunta'; VAI.frustumCulled = false; VAI.userData.animPeine = 1;
    _vm.compose(new T.Vector3(0, -999, 0), _vq.identity(), _vz); for (var i = 0; i < 160; i++) VAI.setMatrixAt(i, _vm);
    VAI.instanceMatrix.needsUpdate = true; scene.add(VAI); return VAI;
  }
  var _vw = new T.Vector3(), _vd = new T.Vector3();
  function vainaTirar(st) {
    if (!A.vainas.on || !vainas()) return;
    var s = st.sold; ptFusil(st, -.06, -.28, .03, _vw);
    _ym.compose(s.position, s.quaternion, s.scale); _vw.applyMatrix4(_ym);
    _vd.set(-1.6 - Math.random() * .8, 1.2 + Math.random() * .8, -.3 + Math.random() * .6).applyQuaternion(s.quaternion);
    var V = VAI_V.length < 24 ? { p: new T.Vector3(), v: new T.Vector3(), i: 0, y: 0, r: 0 } : VAI_V.shift();
    V.p.copy(_vw); V.v.copy(_vd); V.i = VAI_I; VAI_I = (VAI_I + 1) % 160; V.y = s.position.y + .007; V.r = Math.random() * 6.28; V.vr = 10 + Math.random() * 14; VAI_V.push(V); A.vainas.n++;
  }
  function vainasUpd(dt) {
    if (!VAI || !VAI_V.length) return;
    for (var i = VAI_V.length - 1; i >= 0; i--) {
      var V = VAI_V[i]; V.v.y -= 9.8 * dt; V.p.addScaledVector(V.v, dt); V.r += V.vr * dt; var fin = V.p.y <= V.y;
      if (fin) { V.p.y = V.y; _ve.set(PI / 2, V.r, 0, 'YXZ'); } else _ve.set(V.r, V.r * .7, 0, 'XYZ');
      _vq.setFromEuler(_ve); _vs.set(1, 1, 1); _vm.compose(V.p, _vq, _vs); VAI.setMatrixAt(V.i, _vm);
      if (fin) VAI_V.splice(i, 1);
    }
    VAI.instanceMatrix.needsUpdate = true;
  }
  function mundoUpd() {
    var now = (g.performance || Date).now(); if (!VAI_T) { VAI_T = now; return; } var dt = (now - VAI_T) / 1000; if (dt < .004) return; VAI_T = now; dt = min(dt, .05);
    vainasUpd(dt); if (CN_SUELO.length) sueloUpd(dt);
  }
  /* puntos del tirador para el cargador (mundo), después de aplicar: boca de alimentación, encima del cargador, asa del cañón,
     mano izquierda, hombro izquierdo y lo que mira (adelante de la boca) */
  var _yw = new T.Vector3();
  function yuntaPuntos(st) {
    var W = st.yW || (st.yW = { feed: new T.Vector3(), feedA: new T.Vector3(), canon: new T.Vector3(), manoE: new T.Vector3(), hombro: new T.Vector3(), mira: new T.Vector3(), ok: 0 });
    var s = st.sold; _ym.compose(s.position, s.quaternion, s.scale);
    var k = st.k3, C = st.cg;
    if (st.rm && st.rm.L.mag) { var mo = st.rm.L.mag.o, md = st.rm.L.mag.d; _yw.set(mo[0] - md[0] * .03, mo[1], mo[2] - md[2] * .03); ptMalla(st, _yw, W.feed); _yw.set(mo[0] + md[0] * .1, mo[1], mo[2] + md[2] * .16); ptMalla(st, _yw, W.feedA); st.yModo = md[2] > .5 ? 'sup' : 'pasa'; }
    else if (k === 'G_bar') { ptFusil(st, PM.mag[0], PM.mag[1], PM.mag[2] - .05, W.feed); ptFusil(st, PM.mag[0], PM.mag[1], PM.mag[2] - .22, W.feedA); st.yModo = 'pasa'; }
    else { ptFusil(st, PM.mag[0] + .08, PM.mag[1], PM.mag[2] + .06, W.feed); ptFusil(st, PM.mag[0] + .16, PM.mag[1], PM.mag[2] + .06, W.feedA); st.yModo = 'cinta'; }
    if (C && C.cn && CAJAS[k]) { var a = CAJAS[k].asa; _yw.set(a[0], a[1], a[2]); ptMalla(st, _yw, W.canon); } else ptFusil(st, 0, -.8, .05, W.canon);
    W.manoE.copy(st.cL).add(_yw.set(.06, .04, 0));
    posDe(st, st.u.aL, W.hombro); W.hombro.y += .07; W.hombro.z -= .04;
    ptFusil(st, 0, st.pf.boca * 3, st.pf.mira, W.mira);
    W.feed.applyMatrix4(_ym); W.feedA.applyMatrix4(_ym); W.canon.applyMatrix4(_ym); W.manoE.applyMatrix4(_ym); W.hombro.applyMatrix4(_ym); W.mira.applyMatrix4(_ym); W.ok = 1;
  }
  A.yuntaPuntos = function (sold) { var st = sold && sold.userData.animsold; return st && st.yW ? st.yW : null; };
  A.yunta = function (sold, par) {
    /* enlaza la pareja (o.par en actualizar hace lo mismo cada cuadro); par = null la suelta */
    var st = A.preparar(sold); if (!st) return null; st.yPar = par && par.userData && par.userData.animsold || null; return st;
  };

  /* estado pedido -> versión propia del arma (subfusil, ametralladora) o la del fusil con las manos llevadas al arma */
  var ALIAS_N = { estocada: 'culatazo', estocada_corta: 'culatazo', sacar: 'culatazo', calar: 'idle', guardia: 'cadera', avance_guardia: 'caminar', carga: 'trotar',
    estocada_cara: 'culatazo', estocada_vientre: 'culatazo_h', estocada_arriba: 'culatazo', estocada_larga: 'culatazo_h', finta: 'culatazo_h', combo: 'culatazo_v',
    apuntar_codo_alto: 'apuntar', apuntar_codo_bajo: 'apuntar', apuntar_adelante: 'apuntar', apuntar_atras: 'apuntar', apuntar_cobertura: 'apuntar', apuntar_rodilla: 'apuntar_agachado', apuntar_sentado: 'apuntar_agachado' };
  var ALIAS_F = { disparo: 'cerrojo', cadera: 'apuntar', disparo_tumbado: 'tumbado', bipode: 'tumbado' }, ALIAS_W = { cerrojo: 'disparo' };
  function evaluar(st, e, t, P, o) {
    /* AT-18: no hay cargador; la recarga es el ciclo del cerrojo con un cartucho, sobre la postura de tiro */
    if (st.at && (e === 'recarga' || e === 'mg_apoyo_recarga' || e === 'recarga_cubierto')) {
      evaluar(st, e === 'mg_apoyo_recarga' ? 'mg_apoyo' : e === 'recarga_cubierto' ? 'cubierto_bajo' : 'tumbado', t, P, o);
      var t0 = o ? o.tiro : null; if (o) o.tiro = .3 + (t * st.vel) % (C_AT_CERR.dur - .3); atCerrojo(P, st, o); if (o) o.tiro = t0; return;
    }
    if (e === 'recarga_cubierto' && st.tipo === 'mg') e = 'mg_apoyo_recarga';
    if (VAR[e]) return evaluarVar(st, e, t, P, o);
    if (YUN[e]) { st.mbase = null; st.yAlinea = 0; YUN[e](P, t, st, o); return; }
    if (COB[e]) { st.mbase = null; COB[e](P, t, st, o); return; }
    if (st.tipo === 'pistola') return evaluarP(st, e, t, P, o);
    if (ALIAS_G[e]) e = ALIAS_G[e];
    if (st.tipo !== 'fusil' && ALIAS_N[e]) e = ALIAS_N[e];
    else if (e === 'calar' && st.calarNo) e = 'guardia';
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
  ['alerta', 'apuntar_una', 'apuntar_dos', 'desenfundar', 'enfundar', 'ordenar', 'senalar', 'paseo', 'cubierto_bajo', 'cubierto_alto', 'asomar_arriba', 'asomar_lado', 'disparo_arriba', 'disparo_lado', 'ciego_arriba', 'ciego_lado', 'recarga_cubierto', 'mg_apoyo', 'mg_apoyo_disparo', 'mg_apoyo_recarga'].forEach(function (k) { TRABA[k] = 1; });
  A.bloqueo = true; A.PASO = .26;
  function trabarInicio(st, viejo, nuevo) {
    for (var i = 0; i < 2; i++) {
      var L = st.pie[i], f = O[i ? 'f2' : 'f1'], fr = O[i ? 'f2r' : 'f1r'];
      L.m = 0;
      if (!A.bloqueo || !TRABA[viejo] || !TRABA[nuevo]) continue;
      if (st.P[f + 1] < .1 && abs(st.P[fr]) < .45) { L.m = 1; L.p.set(st.P[f], st.P[f + 1], st.P[f + 2]); L.r[0] = st.P[fr]; L.r[1] = st.P[fr + 1]; L.r[2] = st.P[fr + 2]; }
    }
  }
  /* giro en el lugar: si el cuerpo gira parado (rotation.y del soldado), los pies quedan en el piso y giran al revés
     en el espacio del soldado; pasado ~30° dan dos pasos cortos (primero el del lado del giro) hasta alinearse */
  var GZ_MAX = .9, GZ_PASO = .5, GZ_T = .5;
  function girar(st, P, dt, marcha) {
    var y = st.sold.rotation.y; if (st.yaw0 == null) { st.yaw0 = y; return; }
    var d = y - st.yaw0; st.yaw0 = y; d = Math.atan2(sin(d), cos(d));
    var gz = st.gz;
    if (marcha || P[O.pel + 1] < .4 || abs(d) > 1.2) { gz[0] = gz[1] = 0; st.gzT = -1; return; }   // marcha, tumbado o salto de giro (teletransporte)
    gz[0] = max(-GZ_MAX, min(GZ_MAX, gz[0] - d)); gz[1] = max(-GZ_MAX, min(GZ_MAX, gz[1] - d));
    if (st.gzT < 0 && (abs(gz[0]) > GZ_PASO || abs(gz[1]) > GZ_PASO)) { st.gzT = 0; st.gz0[0] = gz[0]; st.gz0[1] = gz[1]; st.gzP = gz[0] < 0 ? 1 : 0; }
    if (st.gzT >= 0) {
      st.gzT += dt / GZ_T; var a = st.gzP, b = 1 - a;
      var k1 = sst(min(1, st.gzT * 2)), k2 = sst(max(0, st.gzT * 2 - 1));
      gz[a] = st.gz0[a] * (1 - k1); gz[b] = st.gz0[b] * (1 - k2);
      st.gzL = [st.gzT < .5 ? sin(PI * k1) : 0, st.gzT >= .5 ? sin(PI * k2) : 0]; st.gzA = a;
      if (st.gzT >= 1) { st.gzT = -1; st.gzL = null; }
    }
    for (var i = 0; i < 2; i++) {
      var q = gz[i]; if (abs(q) < 1e-4) continue;
      var f = O[i ? 'f2' : 'f1'], fr = O[i ? 'f2r' : 'f1r'], kk = O[i ? 'k2' : 'k1'], c = cos(q), sn = sin(q), x = P[f], z = P[f + 2];
      P[f] = x * c + z * sn; P[f + 2] = -x * sn + z * c; P[fr + 1] += q;
      x = P[kk]; z = P[kk + 2]; P[kk] = x * c + z * sn; P[kk + 2] = -x * sn + z * c;
      if (st.gzL) P[f + 1] += .045 * st.gzL[i === st.gzA ? 0 : 1];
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
    if (st.rm) { mapP(st.rm, x, y, z, out); var s1 = st.gs * st.pk; return out.multiplyScalar(s1).applyQuaternion(qR).add(vR); }
    var s = st.gs * st.pk, ky = y > 0 ? st.gky[0] : st.gky[1];
    return out.set(x * s, y * s * ky, z * s).applyQuaternion(qR).add(vR);
  }
  /* punto en coordenadas de la malla del arma (empuñadura en el origen, sin el mapa de tanda 9) al espacio del soldado */
  function ptMalla(st, p, out) {
    var C = st.cg, s = st.gs * (st.rm ? st.pk : 1) * (C && C.mesh !== st.gun ? C.mesh.scale.x : 1);
    if (st.rm) out.set(p.x - st.rm.o.x, p.y - st.rm.o.y, p.z - st.rm.o.z); else out.copy(p);
    return out.multiplyScalar(s).applyQuaternion(qR).add(vR);
  }
  /* empuñadura delantera vertical de la Sten Mk5 (malla): la izquierda la toma de costado, palma hacia el arma (no por debajo) */
  var FOREV = { sten: { p: new T.Vector3(.036, -.715, .085), n: [-1, 0, -.12] } };
  A.FOREV = FOREV;
  /* tanda 12: corrimiento lateral (m) de la palma derecha en el pistolete, medido contra la malla (distancia firmada a la cara) */
  var _mp = new T.Vector3(), SNAP_RM = { sten: 1, at18: 1 };   // Type 99: el bípode plegado bajo el cañón falsea el borde de abajo
  var GX = { mg: .015, G_bar: .015, t99: .015, at18: .015, G_stv: .014 }, UM = 1.112;   // UM: metros por unidad del soldado
  A.GX = GX;
  /* ---- tanda 9: perfil de un modelo distinto al de referencia del tipo (Sten y Type 99 de Volskaya, carabina Ma. 1909).
     Las poses están escritas para el arma de referencia (V22K, VMG19, V98); cada punto se lleva al modelo real:
       1) a lo largo del eje, por tramos entre anclas (cantonera, empuñadura, cargador, guardamanos, boca), con su corrimiento en z;
       2) los puntos propios (manija de carga, cerrojo, recámara, bípode) se corren a los del modelo, con caída suave;
       3) el cargador: lo que en la referencia cuelga debajo (z-) en la Sten sale al costado izquierdo y en la Type 99 arriba.
     Resultado en coordenadas de la malla relativas a la empuñadura (rm.o). ---- */
  function mapP(rm, x, y, z, out) {
    var a = rm.a, n = a.length / 3, yd, dz;
    if (y >= a[0]) { yd = a[1] + (y - a[0]); dz = a[2]; }
    else if (y <= a[(n - 1) * 3]) { yd = a[(n - 1) * 3 + 1] + (y - a[(n - 1) * 3]); dz = a[(n - 1) * 3 + 2]; }
    else for (var i = 0; i < n - 1; i++) {
      var y0 = a[i * 3], y1 = a[i * 3 + 3]; if (y > y1) { var t = (y0 - y) / (y0 - y1); yd = a[i * 3 + 1] + (a[i * 3 + 4] - a[i * 3 + 1]) * t; dz = a[i * 3 + 2] + (a[i * 3 + 5] - a[i * 3 + 2]) * t; break; }
    }
    var m = rm.mag;
    if (m && abs(y - m.y) < m.w && z < m.z + .04) {
      var e = m.z - z, f = 1 - sst(abs(y - m.y) / m.w * 1.4 - .4);   // dentro de la ventana del cargador: gira su eje
      var mx = m.o[0] + m.d[0] * e + x, my = m.o[1] + m.d[1] * e + (y - m.y), mz = m.o[2] + m.d[2] * e;
      out.set(x + (mx - x) * f, yd + (my - yd) * f, z + dz + (mz - z - dz) * f);
    } else out.set(x, yd, z + dz);
    var P = rm.p;
    for (var j = 0; j < P.length; j += 7) {
      var dx = x - P[j], dy = y - P[j + 1], dz2 = z - P[j + 2], d = sqrt(dx * dx + dy * dy + dz2 * dz2), r = P[j + 6]; if (d >= r) continue;
      var w = 1 - d / r; w = w * w * (3 - 2 * w); out.x += P[j + 3] * w; out.y += P[j + 4] * w; out.z += P[j + 5] * w;
    }
    return out.sub(rm.o);
  }
  /* L: puntos del modelo en coordenadas de su malla (grip, butt, fore, boca, mira y opcionales mag {y,w,z,o,d}, carga, bip, pts) */
  function rmDe(L, tipo) {
    var R = PF[tipo] || PF.fusil, an = [[R.butt[1], L.butt[1], L.butt[2] - R.butt[2]], [R.grip[1], L.grip[1], L.grip[2] - R.grip[2]]];
    if (L.mag && R.mag) an.push([R.mag[1], L.mag.o[1], 0]);
    an.push([R.fore[1], L.fore[1], L.fore[2] - R.fore[2]], [R.boca, L.boca, L.mira - R.mira]);
    an.sort(function (p, q) { return q[0] - p[0]; });
    var a = [], last = 1e9; an.forEach(function (q) { if (q[1] < last - .005) { a.push(q[0], q[1], q[2]); last = q[1]; } });
    var rm = { a: new Float32Array(a), o: new T.Vector3(0, 0, 0), p: [], mag: null, L: L };
    if (L.mag && R.mag) rm.mag = { y: R.mag[1], w: L.mag.w || .12, z: R.mag[2], o: L.mag.o, d: L.mag.d };
    /* puntos propios: el desvío que deja el mapa por tramos se completa hasta el punto real */
    var tmp = new T.Vector3();
    (L.pts || []).concat(L.carga && R.carga ? [[R.carga, L.carga, .1]] : [], L.bip && R.bip ? [[R.bip, L.bip, .15]] : []).forEach(function (q) {
      var sP = q[0], dP = q[1]; mapP(rm, sP[0], sP[1], sP[2], tmp); tmp.add(rm.o);
      rm.p.push(sP[0], sP[1], sP[2], dP[0] - tmp.x, dP[1] - tmp.y, dP[2] - tmp.z, q[2] || .1);
    });
    rm.o.set(L.grip[0], L.grip[1], L.grip[2]);
    if (L.grip[0] || L.grip[1] || L.grip[2]) { /* la empuñadura no está en el origen (Ma. 1909): los puntos quedan relativos a ella */ }
    return rm;
  }
  /* cambia el arma que anima (arma del bando, AT-18 horneado): rehace el perfil, el bípode y el cargador */
  A.rearmar = function (sold, gun, tipo) {
    var st = sold && sold.userData && sold.userData.animsold; if (!st) return null;
    if (st.cg) soltarPartes(st);
    st.gun = null; armar(st, gun || null, tipo || st.tipoF); return st;
  };
  A.mapa = function (sold, x, y, z) { var st = sold && sold.userData.animsold; if (!st || !st.rm) return null; return mapP(st.rm, x, y, z, new T.Vector3()).toArray(); };
  /* ---- cuerpo como cápsulas (tanda 9): torso, cadera y muslos en el espacio del soldado. Sirven para que ni las manos ni el
     arma atraviesen el cuerpo: el marco del arma y el punto de la mano libre se empujan hacia afuera antes del IK.
     A.colision = false lo apaga (la medida en bruto, st.pen0, se toma igual). ---- */
  A.colision = true;
  var CAPN = 0, CAP = new Float32Array(8 * 7), _c1 = V(), _c2 = V(), _cq = V(), _cp = V(), _cw = V();
  A.CAPS = { torso: .125, cadera: .105, muslo: .072, mano: .038, arma: .032 };
  var SOFT = .03;
  function blando(q) { return q <= 0 ? 0 : q < SOFT ? q * q / (2 * SOFT) : q - SOFT * .5; }
  function capAdd(a, b, r) { var o = CAPN * 7; CAP[o] = a.x; CAP[o + 1] = a.y; CAP[o + 2] = a.z; CAP[o + 3] = b.x; CAP[o + 4] = b.y; CAP[o + 5] = b.z; CAP[o + 6] = r; CAPN++; }
  function cuerpo(st, MC) {
    var u = st.u, K = A.CAPS; CAPN = 0;
    _c1.set(0, -.13, .005).applyMatrix4(MC); _c2.set(0, .25, -.005).applyMatrix4(MC); capAdd(_c1, _c2, K.torso);
    posDe(st, u.l1, _c1); posDe(st, u.l2, _c2); capAdd(_c1, _c2, K.cadera);
    posDe(st, u.l1, _c1); posDe(st, u.k1, _c2); capAdd(_c1, _c2, K.muslo);
    posDe(st, u.l2, _c1); posDe(st, u.k2, _c2); capAdd(_c1, _c2, K.muslo);
  }
  /* esfera (p, r) contra las cápsulas: devuelve la penetración mayor y deja en out el empuje que la saca */
  function penEsf(p, r, out) {
    var best = 0; out.set(0, 0, 0);
    for (var i = 0; i < CAPN; i++) {
      var o = i * 7, ax = CAP[o], ay = CAP[o + 1], az = CAP[o + 2], bx = CAP[o + 3] - ax, by = CAP[o + 4] - ay, bz = CAP[o + 5] - az;
      var l2 = bx * bx + by * by + bz * bz, t = l2 > 1e-9 ? ((p.x - ax) * bx + (p.y - ay) * by + (p.z - az) * bz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      var dx = p.x - ax - bx * t, dy = p.y - ay - by * t, dz = p.z - az - bz * t, d = sqrt(dx * dx + dy * dy + dz * dz), pen = CAP[o + 6] + r - d;
      if (pen > best) { best = pen; if (d > 1e-5) out.set(dx, dy, dz).multiplyScalar(pen / d); else out.set(0, 0, pen); }
    }
    return best;
  }
  /* empuje suave sumado de todas las cápsulas (continuo aunque la mano pase de una a otra) */
  function empujeSuave(p, r, out) {
    out.set(0, 0, 0); var any = 0;
    for (var i = 0; i < CAPN; i++) {
      var o = i * 7, ax = CAP[o], ay = CAP[o + 1], az = CAP[o + 2], bx = CAP[o + 3] - ax, by = CAP[o + 4] - ay, bz = CAP[o + 5] - az;
      var l2 = bx * bx + by * by + bz * bz, t = l2 > 1e-9 ? ((p.x - ax) * bx + (p.y - ay) * by + (p.z - az) * bz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      var dx = p.x - ax - bx * t, dy = p.y - ay - by * t, dz = p.z - az - bz * t, d = sqrt(dx * dx + dy * dy + dz * dz), q = CAP[o + 6] + r + SOFT * .5 - d;
      if (q > 0 && d > 1e-5) { var k = blando(q) / d; out.x += dx * k; out.y += dy * k; out.z += dz * k; any = 1; }
    }
    return any;
  }
  /* el arma: muestras sobre su eje (cantonera -> boca). Con el arma al hombro no cuentan las de la culata (van al hueco del hombro) */
  function penArma(st, aw, out) {
    var pf = st.pf, y0 = pf.butt[1], y1 = pf.boca, n = 9, best = 0, r = A.CAPS.arma; out.set(0, 0, 0);
    for (var i = 0; i < n; i++) {
      var f = i / (n - 1); if (aw > .5 && f < .38) continue;
      ptFusil(st, 0, y0 + (y1 - y0) * f, pf.mira * .35, _cp); var p = penEsf(_cp, r, _cw);
      if (p > best) { best = p; out.copy(_cw); }
    }
    return best;
  }
  function colArma(st, P, MC, sbm) {
    st.pen0a = st.pena = 0; cuerpo(st, MC);
    if (st.tipo === 'pistola' && !sbm && P[O.pv] < .5) return;          // enfundada
    if (sbm && P[O.sw] > .3) return;                                   // sobre el eje de la vaina
    var aw = P[O.aim], p = penArma(st, aw, _cq); st.pen0a = p;
    if (!A.colision || p < .002) { st.pena = p; return; }
    for (var it = 0; it < 3 && p > .002; it++) { if (_cq.length() > .14) _cq.setLength(.14); vR.add(_cq); p = penArma(st, aw, _cq); }
    if (p > 0 && p <= .002) { vR.addScaledVector(_cq, .5); p = penArma(st, aw, _cq); }
    st.pena = p; A.stats.colA = (A.stats.colA || 0) + 1;
  }
  function brazo(st, P, lado, MC) {
    var u = st.u, R = lado > 0, a = R ? u.aR : u.aL, e = R ? u.eR : u.eL, m = R ? u.mR : u.mL;
    var k = R ? 'r' : 'l', w = P[O[k + 'w']], ip = O[k + 'p'], inn = O[k + 'n'], iff = O[k + 'f'], im = O[k + 'm'], ie = O[R ? 're' : 'le'];
    posDe(st, a, vS);
    /* punto de contacto: sobre el fusil (w = 1) o libre en el espacio del pecho (w = 0) */
    var px = P[ip], py = P[ip + 1], pz = P[ip + 2], gm = st.pf.gm, lq = !R && P[O.lq] > .5 && st.k3 && CAJAS[st.k3], fv = 0, rmS = 0;
    /* tanda 12: también en los modelos con mapa (Sten, Type 99, AT-18): la sección se busca en las coordenadas de la malla y el
       tramo va desde el guardamanos de referencia hasta 15 cm delante del pistolete (antes la palma de la Type 99 quedaba 7 cm
       debajo del cajón en reposo) */
    var g1 = gm ? (st.rm ? st.pf.grip[1] - .15 : gm[1]) : 0;
    if (!R && !lq && gm && st.sec && (!st.rm || SNAP_RM[st.k3]) && py > gm[0] && py < g1 && !P[O.mag]) {
      /* palma bajo el guardamanos real: centro de la sección en x, borde de abajo en z (más un margen de piel) */
      /* tanda 11: entra y sale de a poco en los bordes del tramo (antes saltaba de golpe cuando lp cruzaba el borde en una mezcla) */
      var eg = sst(min(1, min(py - gm[0], g1 - py) / .06)), sc;
      if (st.rm) { mapP(st.rm, px, py, pz, _mp); sc = seccion(st, _mp.y); if (sc && sc[3] < .16) { _mp.x += (sc[0] - _mp.x) * eg; _mp.z += (sc[1] - sc[3] - .012 - _mp.z) * eg; _mp.add(st.rm.o); rmS = 1; st.palma = 1; } }
      else { sc = seccion(st, py); if (sc && sc[3] < .12) { px += (sc[0] - px) * eg; pz += (sc[1] - sc[3] - .012 - pz) * eg; st.palma = 1; } }
    }
    if (lq) { var aq = CAJAS[st.k3].asa; _asa.set(aq[0] + px, aq[1] + py, aq[2] + pz); ptMalla(st, _asa, vC); }
    else if (rmS) ptMalla(st, _mp, vC);
    else ptFusil(st, px, py, pz, vC);
    /* tanda 12: pistolete de las ametralladoras y de la V22K: el ancla del perfil está en el centro de la empuñadura (la palma
       quedaba 1,5 cm adentro); cerca del ancla la palma se corre a la cara derecha (-x de la malla) */
    var gxm = R && st.k3 ? GX[st.k3] : 0;
    if (gxm) { var pg = st.pf.grip, dg = sqrt((px - pg[0]) * (px - pg[0]) + (py - pg[1]) * (py - pg[1]) + (pz - pg[2]) * (pz - pg[2])), ng = 1 - sst(dg / .07);
      if (ng > 0) { vT3.set(-1, 0, 0).applyQuaternion(qR); vC.addScaledVector(vT3, gxm * ng / UM); } }
    /* Sten: cerca del guardamanos de referencia la mano va a la empuñadura delantera, de costado */
    var FV = !R && w > .05 && !lq && !P[O.mag] && st.k3 && FOREV[st.k3];
    if (FV) { fv = sst((-.6 - py) / .1) * (1 - sst(abs(pz - PS.fore[2]) / .2)) * (1 - sst(abs(px) / .12)) * sst(min(1, (w - .05) / .6)); if (fv > 0) { ptMalla(st, FV.p, vT3); vC.lerp(vT3, fv); } }   // delante del cargador (y < -,6 en la V22K)
    st.fvK = fv;
    var fw = P[O[k + 'fw']];
    vT.set(P[iff], P[iff + 1], P[iff + 2]); if (fw < 1) { vT2.copy(vT).applyMatrix4(MC); vT.lerp(vT2, 1 - fw); }
    if (R && P[O.rv] > 0) { vT2.copy(VAINA).applyMatrix4(ms(st, u.b)); vT.lerp(vT2, P[O.rv]); }   // empuñadura de la bayoneta en la vaina
    /* agarre al alcance: si la mano izquierda no llega al punto del guardamanos (otra arma, otra postura), se desliza por el
       eje del arma hacia la culata hasta donde llega el brazo (sigue sobre el guardamanos o el cajón, no en el aire) */
    if (!R && w > .5 && !lq) {
      var reach = (st.L[2] + st.L[3]) * .985 + P[O.lc], dx = vC.x - vS.x, dy = vC.y - vS.y, dz = vC.z - vS.z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > reach * reach) {
        vT3.set(0, 1, 0).applyQuaternion(qR);                     // hacia la culata
        var bq = 2 * (dx * vT3.x + dy * vT3.y + dz * vT3.z), cq = d2 - reach * reach, disc = bq * bq - 4 * cq, lam = disc >= 0 ? (-bq - sqrt(disc)) / 2 : -bq / 2;
        /* tanda 11: el deslizamiento entra con el peso de la mano sobre el arma (antes de golpe en w = 0,5: la mano saltaba hasta
           20 cm en un cuadro en cada mezcla trotar/quieto/paso cauteloso, el «temblor» medido en Battlefield) */
        if (lam > 0) { lam = min(lam, .4) * sst(min(1, (w - .5) / .3)); vC.addScaledVector(vT3, lam); st.desliz = lam; }
      } else st.desliz = 0;
    }
    vC.lerp(vT, 1 - w);
    /* mano que no está sobre el arma: fuera del cuerpo (las que están sobre el arma las saca el empuje del arma) */
    if (CAPN) {
      var ph = penEsf(vC, A.CAPS.mano, _cq) * (1 - w); st.pen0m = max(st.pen0m || 0, ph);
      /* contacto suave (C1): empieza 1,5 cm antes y llega al empuje completo a 1,5 cm de penetración; con el empuje duro
         la mano que balancea al caminar rozando el muslo daba saltos de 8 mm de un cuadro al otro */
      if (A.colision && 1 - w > .01) { st.pushM = 0; for (var iq = 0; iq < 2; iq++) { if (!empujeSuave(vC, A.CAPS.mano, _cq)) break; vC.addScaledVector(_cq, 1 - w); st.pushM += _cq.length(); } ph = penEsf(vC, A.CAPS.mano, _cq) * (1 - w); }
      st.penm = max(st.penm || 0, ph);
    }
    vN.set(P[inn], P[inn + 1], P[inn + 2]); if (fv > 0) { vN.x += (FV.n[0] - vN.x) * fv; vN.y += (FV.n[1] - vN.y) * fv; vN.z += (FV.n[2] - vN.z) * fv; } vN.applyQuaternion(qR); vT.set(P[im], P[im + 1], P[im + 2]); if (fw < 1) { vT2.copy(vT).applyQuaternion(qC); vT.lerp(vT2, 1 - fw); } vN.lerp(vT, 1 - w).normalize();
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
    /* el pulgar izquierdo se cierra más y hacia la palma (bajo el guardamanos quedaba parado) */
    if (dd && st.lod < 2) {
      var kc = P[O[k + 'k']]; if (!R && st.fvK) kc += (.97 - kc) * st.fvK; dd[0].rotation.set(0, 0, lado * 1.5 * kc); dd[1].rotation.set(0, 0, lado * 1.3 * kc); if (R) dd[2].rotation.set(-.35 * kc, .9 * kc, 0); else dd[2].rotation.set(-.75 * kc, -1.1 * kc, -.35 * kc);
      /* índice: en la derecha va al gatillo al apuntar (ri 0: menos cerrado que los otros, engancha la cola del disparador) o
         estirado sobre el guardamonte (ri 1); en la izquierda rodea el guardamanos como los demás. Pulgar: segunda falange */
      if (dd[3]) {
        var ri = R ? P[O.ri] * max(w, st.servK || 0) : 0, kt = kc * (1 - ri);
        dd[3].rotation.set(0, R ? -.06 * ri : 0, lado * (1.12 * kt + .12 * ri)); dd[4].rotation.set(0, 0, lado * (1.05 * kt + .05 * ri));
        if (R) dd[5].rotation.set(-.2 * kc, .55 * kc, 0); else dd[5].rotation.set(-.35 * kc, -.55 * kc, -.1 * kc);
      }
    }
    if (!R) st.cL.copy(vC);
    /* control: distancia real de la muñeca al objetivo; contacto real de la mano derecha (bayoneta en la mano) */
    posDe(st, m, vT); st.err[R ? 0 : 1] = vT.distanceTo(vW);
    if (R && st.sab) (st.wR || (st.wR = new T.Vector3())).subVectors(vT, vW);     // lo que la muñeca no llegó (el sable sigue a la mano)
    if (R) st.cR.copy(vO).applyQuaternion(qM).add(vT); else st.cLr.copy(vO).applyQuaternion(qM).add(vT);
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
    vT2.set(0, -.04, .125).applyQuaternion(qP);
    for (q = -1; q <= 1; q++) { vT.set(q * .045, -.029, q ? .06 : .08).applyQuaternion(qT).add(vT2); if (vT.y < lo) lo = vT.y; }   // punta y cantos de la punta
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
    var u = st.u; FR++; if (st.fj) sostener(st);
    /* cadera y pecho */
    _e.set(P[O.pelR], P[O.pelR + 1], P[O.pelR + 2], 'YXZ'); qB.setFromEuler(_e);
    vB.set(P[O.pel], P[O.pel + 1], P[O.pel + 2]);
    setQ(st, u.b, qB, vB); var MB = ms(st, u.b);
    _e.set(P[O.ch], P[O.ch + 1], P[O.ch + 2], 'YXZ'); qT.setFromEuler(_e);
    qmat(ms(st, u.ch.parent), qC).multiply(st.chQ0).multiply(qT); setQ(st, u.ch, qC); var MC = ms(st, u.ch);
    _e.set(P[O.hd], P[O.hd + 1], P[O.hd + 2], 'YXZ'); qT.setFromEuler(_e); qH.copy(qC).multiply(qT); setQ(st, u.hd, qH);
    /* sable en la mano: el marco del arma es el del sable (perfil y escala propios) mientras dure */
    var sbm = st.sab && P[O.sb] > .5, sv0 = null;
    if (sbm) { sv0 = st.sbSave || (st.sbSave = {}); sv0.pf = st.pf; sv0.gs = st.gs; sv0.pk = st.pk; sv0.k0 = st.gky[0]; sv0.k1 = st.gky[1]; st.pf = PF.sable; st.gs = escSb(st); st.pk = 1; st.gky[0] = st.gky[1] = 1; }
    /* fusil fuera del hombro: posición y ejes en el espacio del pecho */
    var gw = P[O.gw], gpw = P[O.gpw];
    vR.set(P[O.g], P[O.g + 1], P[O.g + 2]); if (gpw < 1) { vT.copy(vR).applyMatrix4(MC); vR.lerp(vT, 1 - gpw); }
    vD.set(P[O.gd], P[O.gd + 1], P[O.gd + 2]).normalize(); vU.set(P[O.gu], P[O.gu + 1], P[O.gu + 2]);
    if (gw < 1) { vT.copy(vD).applyQuaternion(qC); vD.lerp(vT, 1 - gw).normalize(); vT.copy(vU).applyQuaternion(qC); vU.lerp(vT, 1 - gw); }
    vY.copy(vD).negate(); vZ.copy(vU).addScaledVector(vY, -vU.dot(vY)).normalize(); vX.crossVectors(vY, vZ); base2q(vX, vY, vZ, qR);
    if (sbm && P[O.sw] > .001 && st.vainaO) {
      /* desenvainar / envainar: el sable sobre el eje de la vaina, sx afuera (la vaina ya pivotó hacia la mano) */
      var swk = P[O.sw]; vT.copy(st.vainaDir).multiplyScalar(-P[O.sx]).add(st.vainaO);
      if (swk >= .999) { vR.copy(vT); qR.copy(st.vainaQ); } else { vR.lerp(vT, swk); qR.slerp(st.vainaQ, swk); }
    }
    st.sbPull = sbm ? min(1, P[O.sx] / .12) * P[O.sw] : 0;
    var aw = P[O.aim];
    if (aw > .001) {
      /* al hombro: la boca hacia donde apunta el soldado, la cantonera en el hueco del hombro */
      _e.set(-P[O.ap] - PI / 2, P[O.ayw], 0, 'YXZ'); qR2.setFromEuler(_e); if (P[O.cant]) { qT.setFromAxisAngle(AY, P[O.cant]); qR2.multiply(qT); }
      vT.set(P[O.but], P[O.but + 1], P[O.but + 2]).applyMatrix4(MC);
      var bwk = P[O.bw];
      if (bwk > .001) {
        /* pistola: no hay culata; el alza va delante del ojo, a but[2] por la línea de tiro (but[0], but[1]: corrimiento) */
        posDe(st, u.hd, vH); vE.copy(OJO).applyQuaternion(qH).add(vH); vF.set(0, -1, 0).applyQuaternion(qR2);
        vT2.copy(vE).addScaledVector(vF, P[O.but + 2]); vT2.x += P[O.but]; vT2.y += P[O.but + 1]; vT.lerp(vT2, bwk);
      }
      var bu = st.pf.butt, sg = st.gs * st.pk; if (st.rm) { mapP(st.rm, bu[0], bu[1], bu[2], vT2); vT2.multiplyScalar(sg).applyQuaternion(qR2); } else vT2.set(bu[0] * sg, bu[1] * sg * st.gky[0], bu[2] * sg).applyQuaternion(qR2); vT.sub(vT2);
      if (aw >= .999) { qR.copy(qR2); vR.copy(vT); } else { qR.slerp(qR2, aw); vR.lerp(vT, aw); }
    }
    /* mejilla en la culata: la cabeza lleva el ojo a la línea de mira y el resto lo corrige el fusil */
    var lk = P[O.look] * aw;
    if (lk > .001 && st.ojo) {
      posDe(st, u.hd, vH); vE.copy(OJO).applyQuaternion(qH).add(vH);
      ptFusil(st, st.k3 && CAJAS[st.k3] && CAJAS[st.k3].miraX || 0, 0, st.pf.mira, vO); vF.set(0, -1, 0).applyQuaternion(qR);
      vT.subVectors(vE, vO); vT2.copy(vO).addScaledVector(vF, vT.dot(vF));               // punto de la línea más cercano al ojo
      vT.subVectors(vE, vH).normalize(); vT3.subVectors(vT2, vH).normalize();
      qT.setFromUnitVectors(vT, vT3); qT2.identity().slerp(qT, lk); qH.premultiply(qT2); setQ(st, u.hd, qH);
      vE.copy(OJO).applyQuaternion(qH).add(vH);
      vT.subVectors(vE, vO); vT2.copy(vO).addScaledVector(vF, vT.dot(vF)); vT.subVectors(vE, vT2);
      st.ojoErr = vT.length(); vR.addScaledVector(vT, lk);
    }
    /* ni el arma ni las manos atraviesan el cuerpo (cápsulas) */
    st.pen0m = st.penm = 0; colArma(st, P, MC, sbm);
    /* el arma nunca atraviesa el piso: boca y cantonera por encima de y = ,02 */
    ptFusil(st, 0, st.pf.boca, st.pf.mira, vT); ptFusil(st, st.pf.butt[0], st.pf.butt[1], st.pf.butt[2] - .03, vT2);
    var lo = min(vT.y, vT2.y); if (lo < .02) vR.y += .02 - lo;
    st.bocaY = vT.y + (lo < .02 ? .02 - lo : 0); st.bocaZ = vT.z;
    brazo(st, P, 1, MC); brazo(st, P, -1, MC);
    /* el arma: hija de mR, se lleva a donde dice la pose */
    var gn = st.gun;
    if (gn && gn.parent === u.mR) {
      var mm = ms(st, u.mR); _mb.copy(mm).invert(); gn.position.copy(vR);
      if (st.rm && st.rm.o.lengthSq() > 0) { vT.copy(st.rm.o).multiplyScalar(-st.gs * st.pk).applyQuaternion(qR); gn.position.add(vT); }   // la empuñadura (no el origen) en vR
      gn.position.applyMatrix4(_mb);
      qmat(mm, qT).invert(); gn.quaternion.copy(qT).multiply(qR);
    }
    if (st.sab) sableColocar(st, P);
    if (sbm) { st.pf = sv0.pf; st.gs = sv0.gs; st.pk = sv0.pk; st.gky[0] = sv0.k0; st.gky[1] = sv0.k1; }
    if (st.peine) { st.peine.visible = P[O.clip] > .5; if (st.peine.visible) { var pa = st.at ? 1 : 0; if (st.peine.userData.at !== pa) { st.peine.userData.at = pa; if (pa) { st.peine.scale.set(.42, 1.9, 1.1); st.peine.rotation.set(0, 0, 1.2); } else { st.peine.scale.set(1, 1, 1); st.peine.rotation.set(0, 0, .3); } } } }   // AT-18: un cartucho de 13,2 × 92 (no un peine)
    if (st.peineL) st.peineL.visible = P[O.clipL] > .5;
    if (gn && st.tipo === 'pistola') gn.visible = P[O.pv] > .5;      // enfundada: el arma de la mano no se ve (la funda es del KIT)
    if (st.bip) bipode(st, P[O.bip], P[O.apo]);
    /* lo medido para la ametralladora apoyada: pivote del bípode respecto de la cadera, por postura (suavizado) */
    if (st.bip && P[O.apo] > .5 && st.mgPost && st.bipP) {
      var bo = st.bipOffs || (st.bipOffs = {}), bk = bo[st.mgPost], ox = st.bipP.x - P[O.pel], oy = st.bipP.y - P[O.pel + 1], oz = st.bipP.z - P[O.pel + 2];
      if (!bk) bo[st.mgPost] = [ox, oy, oz]; else { bk[0] += (ox - bk[0]) * .5; bk[1] += (oy - bk[1]) * .5; bk[2] += (oz - bk[2]) * .5; }
      st.bipAlto = st.bipP.y - st.apoyoY;
    }
    if (st.cg) cargador(st, P);
    if (st.ut || st.utP || P[O.cj] > .5 || P[O.trp] > .5 || P[O.cnt] > .5 || P[O.sil] > .5 || P[O.pc] > .5 || P[O.cnr] > .5) utilUpd(st, P);
    bayoneta(st, P);
    pierna(st, P, 0, MB); pierna(st, P, 1, MB);
    if (st.vaina) vaina(st, MB);
    /* rig 38: columna, cuello, clavículas, giro del antebrazo y mochila (SOLDPROC) */
    if (u.spAux && g.SOLDPROC && g.SOLDPROC.aux) g.SOLDPROC.aux(st.sold);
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
  /* secciones del arma a lo largo de su eje (coordenadas del perfil): centro y radios en x y z cada ,02, de la malla real.
     Sirven para apoyar la palma izquierda debajo del guardamanos (ancla real de cada modelo) y medir los dedos. */
  var SEC0 = -1.7, SECD = .02, SECN = 120;
  function secciones(st, gn) {
    var S = new Float32Array(SECN * 4), n = new Uint16Array(SECN); for (var i = 0; i < SECN; i++) { S[i * 4] = 1e9; S[i * 4 + 1] = -1e9; S[i * 4 + 2] = 1e9; S[i * 4 + 3] = -1e9; }
    gn.updateMatrixWorld(true); var inv = new T.Matrix4().copy(gn.matrixWorld).invert(), M = new T.Matrix4(), v = new T.Vector3(), w2 = new T.Vector3(), pk = st.pk || 1;
    gn.traverse(function (c) {
      if (!c.isMesh || !c.geometry || !c.geometry.attributes.position) return;
      /* tanda 12: sin las piezas ocultas (las primitivas que armas_3p esconde bajo el GLB en los grupos wp8/mkRifle): con ellas la
         sección del guardamanos de la V22K medía 25 cm de alto y la palma no se apoyaba (quedaba 5-7 cm debajo del arma) */
      if (c.visible === false || c.userData.oc3p) return;
      for (var q = c; q && q !== gn; q = q.parent) if (q.userData.animPeine || q === st.bm || q.name === 'bipode' || q.visible === false) return;
      M.multiplyMatrices(inv, c.matrixWorld); var pa = c.geometry.attributes.position, ix = c.geometry.index, nt = ix ? ix.count : pa.count;
      var pt = function (x, y, z) {
        y = y / pk / (y > 0 ? st.gky[0] : st.gky[1]); var b = Math.floor((y - SEC0) / SECD); if (b < 0 || b >= SECN) return;
        x /= pk; z /= pk; var o = b * 4; n[b]++;
        if (x < S[o]) S[o] = x; if (x > S[o + 1]) S[o + 1] = x; if (z < S[o + 2]) S[o + 2] = z; if (z > S[o + 3]) S[o + 3] = z;
      };
      /* puntos a lo largo de las aristas de cada triángulo (los modelos son de pocas caras: los vértices solos dejan huecos) */
      for (var j = 0; j + 2 < nt; j += 3) for (var e = 0; e < 3; e++) {
        var i0 = ix ? ix.getX(j + e) : j + e, i1 = ix ? ix.getX(j + (e + 1) % 3) : j + (e + 1) % 3;
        v.fromBufferAttribute(pa, i0).applyMatrix4(M); w2.fromBufferAttribute(pa, i1).applyMatrix4(M);
        var m = Math.min(40, Math.ceil(Math.abs(w2.y - v.y) / pk / SECD) + 1);
        for (var q2 = 0; q2 <= m; q2++) { var f = q2 / m; pt(v.x + (w2.x - v.x) * f, v.y + (w2.y - v.y) * f, v.z + (w2.z - v.z) * f); }
      }
    });
    for (i = 0; i < SECN; i++) if (n[i] < 3) S[i * 4] = NaN;
    return S;
  }
  /* sección en la altura y del perfil: [cx, cz, rx, rz] o null */
  var _sc = [0, 0, 0, 0];
  function seccion(st, y) {
    var S = st.sec; if (!S) return null; var b = Math.floor((y - SEC0) / SECD); if (b < 0 || b >= SECN || S[b * 4] !== S[b * 4]) return null;
    var o = b * 4; _sc[0] = (S[o] + S[o + 1]) / 2; _sc[1] = (S[o + 2] + S[o + 3]) / 2; _sc[2] = (S[o + 1] - S[o]) / 2; _sc[3] = (S[o + 3] - S[o + 2]) / 2; return _sc;
  }
  A.seccion = function (sold, y) { var st = sold && sold.userData && sold.userData.animsold; var r = st && seccion(st, y); return r ? r.slice() : null; };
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
      tipo: 'fusil', pf: PF.fusil, pk: 1, bip: null, cg: null, cL: new T.Vector3(), cR: new T.Vector3(), cLr: new T.Vector3(), bm: null, bayFija: 0, calarNo: 0, lod: 0, k3: null,
      gz: [0, 0], gz0: [0, 0], gzT: -1, yaw0: null, dR: u.dR1 ? (u.iR1 ? [u.dR1, u.dR2, u.pR, u.iR1, u.iR2, u.pR2] : [u.dR1, u.dR2, u.pR]) : null, dL: u.dL1 ? (u.iL1 ? [u.dL1, u.dL2, u.pL, u.iL1, u.iL2, u.pL2] : [u.dL1, u.dL2, u.pL]) : null,
      pie: [{ m: 0, p: new T.Vector3(), r: new Float32Array(3), a: new T.Vector3(), ar: new Float32Array(3), t: 0 }, { m: 0, p: new T.Vector3(), r: new Float32Array(3), a: new T.Vector3(), ar: new Float32Array(3), t: 0 }]
    };
    /* sin malla procedural (mkSoldier viejo) el ojo no está donde lo espera la cabeza: no se fuerza la mejilla */
    st.ojo = !!u.fpsc;
    /* largos medidos en el espacio del soldado: entre una articulación y la siguiente puede haber pivotes (MRAE, LOCO2) */
    medir(st);
    fijar(st);
    u.animsold = st; armar(st, o.arma, o.tipo); A.stats.n++;
    return st;
  };
  /* posiciones de enlace de las articulaciones que ANIMSOLD sólo gira: si otro código las corre (equipo del nivel,
     animadores viejos) se devuelven en cada cuadro; si la figura se vuelve a vestir se toman de nuevo */
  var FIJAS = ['ch', 'hd', 'aR', 'eR', 'mR', 'aL', 'eL', 'mL', 'k1', 'k2', 'an1', 'an2', 'to1', 'to2', 'dR1', 'dR2', 'pR', 'dL1', 'dL2', 'pL',
    'sp1', 'sp2', 'cu', 'clR', 'clL', 'rR', 'rL', 'iR1', 'iR2', 'iL1', 'iL2', 'pR2', 'pL2', 'moch'];
  function medir(st) {
    var u = st.u; FR++; var d = function (a, b) { posDe(st, a, vT); posDe(st, b, vT2); return vT.distanceTo(vT2); };
    st.L[0] = d(u.aR, u.eR); st.L[1] = d(u.eR, u.mR); st.L[2] = d(u.aL, u.eL); st.L[3] = d(u.eL, u.mL); st.L[4] = d(u.l1, u.k1); if (u.an1) st.L[5] = d(u.k1, u.an1);
  }
  function fijar(st) {
    var u = st.u; st.malla = u.fpscMesh || null; st.fj = []; st.fp = [];
    for (var i = 0; i < FIJAS.length; i++) { var n = u[FIJAS[i]]; if (n) { st.fj.push(n); st.fp.push(n.position.clone()); } }
  }
  function sostener(st) {
    if ((st.u.fpscMesh || null) !== st.malla) { fijar(st); medir(st); return; }
    for (var i = 0; i < st.fj.length; i++) { var n = st.fj[i]; if (!n.position.equals(st.fp[i])) { n.position.copy(st.fp[i]); A.stats.fijadas = (A.stats.fijadas || 0) + 1; } if (n.scale.x !== 1 || n.scale.y !== 1 || n.scale.z !== 1) n.scale.set(1, 1, 1); }
  }
  function armar(st, arma, tipo) {
    var u = st.u, gn = arma || buscarArma(u);
    if (gn === st.gun && !tipo && ((gn && gn.userData.arma3p) || null) === st.k3) return;
    if (st.bip && st.bip.parent) st.bip.parent.remove(st.bip);
    if (st.cg) soltarPartes(st);
    st.gun = gn; st.gun0 = gn ? { p: gn.position.clone(), q: gn.quaternion.clone() } : null; st.gky[0] = st.gky[1] = 1;
    var k3 = gn && gn.userData.arma3p; st.k3 = k3 || null; if (tipo) st.tipoF = tipo; st.at = k3 === 'at18';
    st.tipo = tipo || st.tipoF || (k3 && TIPO[k3]) || 'fusil'; st.pf = (k3 && PF_K3[k3] && PF_K3[k3].tipo === st.tipo && PF_K3[k3].pf) || PF[st.tipo];
    st.pk = k3 && KGLB[k3] ? KGLB[k3] / st.pf.K : 1;
    var A3 = g.ARMAS3P, Lm = k3 && A3 && A3.perfil ? A3.perfil(k3) : (gn && gn.userData.ma1909 ? MA09 : null);
    st.rm = Lm ? rmDe(Lm, st.tipo) : null; st.rmK = Lm ? (k3 || 'ma1909') : null;
    st.sec = gn ? secciones(st, gn) : null;
    st.bip = null; st.cg = null;
    /* GLB estirado a lo largo (scale.y distinto de scale.x, p. ej. el AT-18): los puntos del perfil se estiran igual */
    if (gn && k3 && gn.scale.x > 0) { var kyg = gn.userData.kyGeo || gn.userData.psKy || gn.scale.y / gn.scale.x; if (kyg > 1.05) st.gky[0] = st.gky[1] = kyg; }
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
    if (!st.peineL && u.mL && st.tipo === 'pistola') {
      /* peine de la C96 (10 cartuchos): se carga con la izquierda, el arma queda en la derecha */
      if (!PEINE_G) { PEINE_G = new T.BoxGeometry(.055, .07, .014); PEINE_G.translate(0, -.03, 0); PEINE_M = new T.MeshLambertMaterial({ color: 0xb89848 }); }
      var pl = new T.Mesh(PEINE_G, PEINE_M); pl.position.set(-.012, -.06, .03); pl.rotation.set(0, 0, -.3); pl.scale.set(.85, .8, .9); pl.visible = false; pl.userData.animPeine = 1; pl.name = 'peine_izq';
      u.mL.add(pl); st.peineL = pl;
    }
    if (!gn) return;
    /* ametralladora: bípode plegable (el modelo no lo trae); dos patas que apoyan en el piso */
    if (st.tipo === 'mg' && st.pf.bip) {
      if (!BIP_G) { BIP_G = new T.CylinderGeometry(.011, .009, 1, 5); BIP_G.rotateX(PI / 2); BIP_G.translate(0, 0, -.5); BIP_M = new T.MeshLambertMaterial({ color: 0x2a2c2e }); }
      var bp = new T.Group(), q = st.rm && st.rm.L.bip ? st.rm.L.bip : st.pf.bip, f = st.rm && st.rm.L.bip ? 1 : st.pk; bp.name = 'bipode'; bp.userData.animPeine = 1; bp.position.set(q[0] * f, q[1] * f, q[2] * f);
      bp.L = []; [-1, 1].forEach(function (sg) { var pv = new T.Group(), m = new T.Mesh(BIP_G, BIP_M); m.scale.set(1, 1, st.rm && st.rm.L.pierna ? st.rm.L.pierna : st.pf.pierna * f); m.castShadow = true; pv.add(m); pv.rotation.order = 'YXZ'; pv.userData.sg = sg; bp.add(pv); bp.L.push(pv); });
      gn.add(bp); st.bip = bp;
    }
    /* cargador que se saca: la malla del arma se parte una vez (por clave) en «sin cargador» y «cargador» */
    var mesh = gn.isMesh ? gn : null; if (!mesh) gn.traverse(function (c) { if (!mesh && c.isMesh && c.name === 'arma3p') mesh = c; });
    var mbx = st.rm ? st.rm.L.magBox : st.pf.magBox, cj = k3 && mesh && !(mesh.userData.kyGeo > 1.01) ? CAJAS[k3] : null;
    if (mesh && (mbx || cj) && k3) {
      var P2 = partir(k3, mesh.geometry, mbx, st.rm ? 1 : st.pk, cj);
      if (P2) {
        var mp = null; if (P2.mag) { mp = new T.Mesh(P2.mag, mesh.material); mp.visible = false; mp.userData.animPeine = 1; mp.name = 'cargador_mano'; mp.matrixAutoUpdate = true; u.mL.add(mp); }
        st.cg = { mesh: mesh, full: mesh.geometry, E: P2, prop: mp, c: P2.c, est: 0, mask: 0, bip: P2.n[3] > 0 && !!st.bip, cn: null };
        if (P2.n[2]) { var cp = new T.Mesh(geoDe(P2, 0, 2), mesh.material); cp.visible = false; cp.userData.animPeine = 1; cp.name = 'canon_mano'; cp.castShadow = true; u.mL.add(cp); st.cg.cn = { prop: cp, est: 0 }; }
      }
    }
  }
  var BIP_G = null, BIP_M = null, PARTES = {};
  /* partes del arma que se sacan o se esconden (tanda 10): cada triángulo lleva una etiqueta, 1 cargador (los tres vértices en
     la caja del cargador, como en tanda 9), 2 cañón y 3 bípode plegado del modelo (piezas enteras: componentes conexos cuya caja
     entra en la del arma, CAJAS). La malla del arma muestra las etiquetas que no están escondidas (máscara 1 << etiqueta);
     las geometrías se arman una vez por arma y máscara y van a la caché compartida. */
  var CAJAS = {
    t99: { canon: { x: [-.045, .05], y: [-1.21, -.29], z: [.128, .29] }, bip: { x: [-.09, .09], y: [-.86, -.33], z: [.025, .146], xa: .02 },
      asa: [0, -.445, .292], asaN: [0, 0, -1], miraX: -.085 },   // miraX: el alza de la Type 99 va corrida a la derecha del cargador de arriba
    G_bar: { canon: { x: [-.022, .022], y: [-1.87, -.6], z: [.098, .232] }, asa: [0, -1.18, .18], asaN: [0, 0, -1] }
  };
  A.CAJAS = CAJAS;
  function etiquetar(E, cj) {
    var G = E.G, pos = G.attributes.position, ix = G.index, nv = pos.count, nt = ix.count / 3, par = new Int32Array(nv), i, r;
    for (i = 0; i < nv; i++) par[i] = i;
    var raiz = function (a) { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
    var une = function (a, b) { a = raiz(a); b = raiz(b); if (a !== b) par[a] = b; };
    var mapa = {};
    for (i = 0; i < nv; i++) { var kk = Math.round(pos.getX(i) * 1e4) + ',' + Math.round(pos.getY(i) * 1e4) + ',' + Math.round(pos.getZ(i) * 1e4); if (mapa[kk] !== undefined) une(i, mapa[kk]); else mapa[kk] = i; }
    for (i = 0; i < nt; i++) { une(ix.getX(i * 3), ix.getX(i * 3 + 1)); une(ix.getX(i * 3), ix.getX(i * 3 + 2)); }
    var bb = {};
    for (i = 0; i < nv; i++) { r = raiz(i); var b = bb[r]; if (!b) b = bb[r] = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (z < b[2]) b[2] = z; if (x > b[3]) b[3] = x; if (y > b[4]) b[4] = y; if (z > b[5]) b[5] = z; }
    var dentro = function (b, c) {
      if (!c) return false; var t = .002;
      if (b[0] < c.x[0] - t || b[3] > c.x[1] + t || b[1] < c.y[0] - t || b[4] > c.y[1] + t || b[2] < c.z[0] - t || b[5] > c.z[1] + t) return false;
      return !(c.xa && !(b[0] >= c.xa || b[3] <= -c.xa));            // pieza entera a un costado (las patas, no el tubo de gases)
    };
    var lr = {}; for (r in bb) lr[r] = dentro(bb[r], cj.canon) ? 2 : dentro(bb[r], cj.bip) ? 3 : 0;
    for (i = 0; i < nt; i++) { if (E.lab[i]) continue; var l = lr[raiz(ix.getX(i * 3))]; if (l) { E.lab[i] = l; E.n[l]++; for (var q = 0; q < 3; q++) { var v = ix.getX(i * 3 + q); E.cc[l].x += pos.getX(v) / 3; E.cc[l].y += pos.getY(v) / 3; E.cc[l].z += pos.getZ(v) / 3; } } }
  }
  function geoNueva(E, L, gg, nom) {
    var G = E.G, q = new T.BufferGeometry(); for (var n in G.attributes) q.setAttribute(n, G.attributes[n]);
    q.setIndex(L); gg.forEach(function (x) { if (x[1]) q.addGroup(x[0], x[1], x[2]); }); q.boundingSphere = G.boundingSphere ? G.boundingSphere.clone() : null; if (!q.boundingSphere) q.computeBoundingSphere();
    try { if (typeof WGC === 'object') WGC['_as_' + E.k + nom] = q; } catch (e) { }   // caché compartida: el motor no la libera
    return q;
  }
  /* geometría con las etiquetas de la máscara escondidas (mask 0 = la malla entera); solo = sólo esa etiqueta (utilería) */
  function geoDe(E, mask, solo) {
    if (!mask && !solo) return E.G; var key = solo ? 's' + solo : 'm' + mask; if (E.cache[key]) return E.cache[key];
    var ix = E.G.index, L = [], gg = [];
    E.grupos.forEach(function (gr) {
      var s0 = L.length;
      for (var i = gr.start; i < gr.start + gr.count; i += 3) { var l = E.lab[i / 3]; if (solo ? l !== solo : mask & (1 << l)) continue; L.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); }
      gg.push([s0, L.length - s0, gr.materialIndex]);
    });
    return (E.cache[key] = geoNueva(E, L, gg, key));
  }
  /* triángulos con los tres vértices dentro de la caja del cargador (y0 < y < y1, z < zmax) y, si el arma tiene CAJAS, cañón y bípode */
  function partir(k, G, box, f, cj) {
    var k0 = k; k = k + ':' + G.uuid;                       // por geometría (el AT-18 lleva la VMG19 estirada, otra malla)
    if (PARTES[k] !== undefined) return PARTES[k];
    var pos = G.attributes.position, ix = G.index; if (!ix) return (PARTES[k] = null);
    var nt = ix.count / 3, E = { k: k, G: G, lab: new Uint8Array(nt), n: [0, 0, 0, 0], cc: [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()], cache: {},
      grupos: G.groups.length ? G.groups : [{ start: 0, count: ix.count, materialIndex: 0 }] };
    if (box) {
      var y0 = box[0] * f, y1 = box[1] * f, zm = box[2] * f, ax = box[3] || 'z-', den = function (v) { var y = pos.getY(v), z = pos.getZ(v); return y > y0 && y < y1 && (ax === 'x+' ? pos.getX(v) > zm : ax === 'z+' ? z > zm : z < zm); };
      for (var i = 0; i < nt; i++) { var a = ix.getX(i * 3), b = ix.getX(i * 3 + 1), d = ix.getX(i * 3 + 2); if (den(a) && den(b) && den(d)) { E.lab[i] = 1; E.n[1]++; E.cc[1].x += pos.getX(a); E.cc[1].y += pos.getY(a); E.cc[1].z += pos.getZ(a); } }
    }
    if (cj && G.attributes.position.count < 200000) etiquetar(E, cj);
    for (var l = 1; l < 4; l++) if (E.n[l]) E.cc[l].multiplyScalar(1 / E.n[l]);
    if (!E.n[1] && !E.n[2] && !E.n[3]) return (PARTES[k] = null);
    E.c = E.cc[1]; E.mag = E.n[1] ? geoDe(E, 0, 1) : null; E.sin = E.n[1] ? geoDe(E, 2) : null; E.kArma = k0;
    return (PARTES[k] = E);
  }
  /* bípode: b = 0 plegado contra el cañón, 1 abierto; abierto, cada pata se alarga o acorta en ángulo hasta tocar el piso */
  function bipode(st, b, apo) {
    var bp = st.bip, gn = st.gun; if (!bp || !gn) return;
    var L = (st.rm && st.rm.L.pierna ? st.rm.L.pierna : st.pf.pierna * st.pk) * st.gs;   // largo en el espacio del soldado
    var hy = -9;
    if (b > .5) {
      ptFusil(st, st.pf.bip[0], st.pf.bip[1], st.pf.bip[2], vT); (st.bipP || (st.bipP = new T.Vector3())).copy(vT);
      /* apoyado: el piso es la cara de arriba del parapeto si el pie de la pata cae sobre ella; si no, el suelo */
      var zp = vT.z + .5 * L, sobre = apo > .5 && st.apoyoY && (st.apoyoZ0 == null || (zp >= st.apoyoZ0 && zp <= st.apoyoZ1));
      hy = vT.y - (sobre ? st.apoyoY : 0); st.bipSobre = sobre ? 1 : 0; st.bipPieZ = zp;
    }
    for (var i = 0; i < 2; i++) {
      /* rx: -1,5 = pata acostada hacia la boca, -,15 = abierta casi vertical; si el piso está más cerca, la pata se
         inclina adelante (acos de altura / largo) para que el pie apoye */
      var pv = bp.L[i], sg = pv.userData.sg, k = sst(b), spl = .3 * k * sg, ax = -1.5 + 1.35 * k;
      if (hy > -9 && b > .5) { var c = hy / (L * cos(spl)); ax = c >= 1 ? ax : min(ax, -Math.acos(max(0, c))); }
      pv.rotation.set(ax, spl, 0);
    }
    st.bipH = hy;
  }
  /* partes del arma: cargador (0 en el arma, 1 en la mano izquierda, 2 fuera), cañón (0 en el arma, 1 en la mano izquierda,
     2 afuera, en el suelo, 3 el de repuesto en la mano) y bípode plegado del modelo (se esconde cuando abre el de ANIMSOLD) */
  function propA(st, prop, pt, sg, cont) {
    /* la pieza conserva la orientación del arma y se corre con la mano: su punto pt (malla) va al contacto de la mano izquierda */
    vT.copy(pt).multiplyScalar(sg).applyQuaternion(qR).add(vR);
    vT2.subVectors(cont, vT).add(vR);
    var mm = ms(st, st.u.mL); _mb.copy(mm).invert();
    prop.position.copy(vT2).applyMatrix4(_mb); qmat(mm, qT).invert(); prop.quaternion.copy(qT).multiply(qR); prop.scale.setScalar(sg);
  }
  var _asa = new T.Vector3();
  function partesReposo(st) { var C = st.cg; C.mesh.geometry = C.full; C.mask = 0; C.est = 0; if (C.prop) C.prop.visible = false; if (C.cn) { C.cn.prop.visible = false; C.cn.est = 0; } }
  function soltarPartes(st) { var C = st.cg; partesReposo(st); if (C.prop && C.prop.parent) C.prop.parent.remove(C.prop); if (C.cn && C.cn.prop.parent) C.cn.prop.parent.remove(C.cn.prop); st.cg = null; }
  function cargador(st, P) {
    var C = st.cg, m = P[O.mag], e = m < .5 ? 0 : m < 1.5 ? 1 : 2, cn = P[O.cn], ec = cn < .5 ? 0 : cn < 1.5 ? 1 : cn < 2.5 ? 2 : 3;
    var mask = (e && C.prop ? 2 : 0) | (ec && C.cn ? 4 : 0) | (C.bip && P[O.bip] > .5 ? 8 : 0);
    if (mask !== C.mask) { C.mesh.geometry = mask ? geoDe(C.E, mask) : C.full; C.mask = mask; }
    var sg = st.gs * (C.mesh === st.gun ? 1 : C.mesh.scale.x);
    if (C.prop) { C.prop.visible = e === 1; C.est = e; if (e === 1) propA(st, C.prop, C.c, sg, st.cL); }
    if (C.cn) {
      var vis = ec === 1 || ec === 3, K = C.cn; K.prop.visible = vis;
      if (vis) { var a = CAJAS[st.k3].asa; _asa.set(a[0], a[1], a[2]); propA(st, K.prop, _asa, sg, st.cL); }
      if (ec === 2 && K.est === 1) canonSuelo(st, K.prop);
      if (ec !== 2 && K.est === 2 && ec === 0) { }
      K.est = ec;
    }
  }
  /* bayoneta: hoja + guarda + empuñadura + pomo en una sola malla (colores por vértice); origen = anillo, hoja -y */
  var VAINA = new T.Vector3(.13, .965 - .8, -.035), BAYG = null, BAYM = null, qBay = new T.Quaternion(), vBay = new T.Vector3();
  function bayGeo() {
    if (BAYG) return BAYG;
    var C = [[0, 0, .012, .026, .045, .026, 0x3a3c3e], [0, -.03, 0, .014, .012, .05, 0x3a3c3e], [0, .05, -.004, .022, .1, .028, 0x2b2118], [0, .105, -.004, .026, .016, .032, 0x3a3c3e], [0, -.19, 0, .018, .32, .006, 0xb4b8bc]];
    var pos = [], nor = [], col = [], c = new T.Color();
    C.forEach(function (q, i) {
      var b = new T.BoxGeometry(q[3], q[4], q[5]).toNonIndexed(); b.translate(q[0], q[1], q[2]); c.setHex(q[6]);
      var pa = b.attributes.position.array, na = b.attributes.normal.array;
      for (var j = 0; j < pa.length; j += 3) { var y = pa[j + 1]; pos.push(i === 4 && y < -.33 ? 0 : pa[j], y, pa[j + 2]); nor.push(na[j], na[j + 1], na[j + 2]); col.push(c.r, c.g, c.b); }
    });
    BAYG = new T.BufferGeometry(); BAYG.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); BAYG.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); BAYG.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    BAYG.computeBoundingSphere(); BAYM = new T.MeshLambertMaterial({ vertexColors: true });
    try { if (typeof WGC === 'object') WGC._as_bayoneta = BAYG; } catch (e) { }
    return BAYG;
  }
  /* tanda 11: la bayoneta general es el modelo «Knife Bayonet» (tools/armas/convertir_t11.py, 0,40 m, hoja ~0,27 m): mismos ejes
     que la procedural (origen en la guarda, hoja -y, gavilán -z); metros -> espacio del soldado (1 u = 1,112 m). Mientras
     carga (o si falla) queda la procedural. En la vaina se ve la empuñadura del modelo y el hueso bayV esconde la caja vieja. */
  var BAYGLB = { G: null, M: null, pide: 0, fallo: null, K: 1 / 1.112, url: 'assets/models/weapons/3p/bayoneta_cuchillo_3p.glb' };
  function bayGLB() {
    if (BAYGLB.G || BAYGLB.pide || !T.GLTFLoader) return BAYGLB.G; BAYGLB.pide = 1;
    new T.GLTFLoader().load(BAYGLB.url, function (gl) {
      try {
        var sc = gl.scene, mesh = null; sc.updateMatrixWorld(true); sc.traverse(function (c) { if (!mesh && c.isMesh) mesh = c; });
        var G = mesh.geometry.clone(); G.applyMatrix4(mesh.matrixWorld); G.scale(BAYGLB.K, BAYGLB.K, BAYGLB.K); G.computeBoundingSphere();
        var sm = mesh.material, map = sm.map || null; if (map) { map.encoding = T.LinearEncoding; map.needsUpdate = true; }
        BAYGLB.M = new T.MeshLambertMaterial({ map: map, color: map ? 0xffffff : 0x8a8c8e }); BAYGLB.G = G;
        try { if (typeof WGC === 'object') WGC._as_bayoneta_glb = G; if (typeof mC === 'object') mC._as_bayoneta_glb = BAYGLB.M; } catch (e) { }
      } catch (e) { BAYGLB.fallo = e.message; }
    }, null, function (e) { BAYGLB.fallo = (e && e.message) || 'carga'; });
    return null;
  }
  A.BAYGLB = BAYGLB;
  /* empuñadura en la vaina (modelo): hija de la cadera, donde está el hueso bayV, con la caída de la vaina */
  function bayVaina(st, ver) {
    var u = st.u, kf = u.spOpc && u.spOpc.kitF; if (!u.bayV || !BAYGLB.G || !kf || !kf.bayo) return false;
    if (!st.bv) { st.bv = new T.Mesh(BAYGLB.G, BAYGLB.M); st.bv.name = 'bayoneta_vaina'; st.bv.userData.animPeine = 1; st.bv.castShadow = true; }
    var bv = st.bv, par = u.bayV.parent; if (!par) return false;
    if (bv.parent !== par) { par.add(bv); bv.position.copy(u.bayV.position); bv.position.y -= .005; bv.rotation.set(-.12, 0, .1); }
    bv.visible = !!ver; return true;
  }
  /* tanda 11: portacareta antigás de Veyrn (modelo «German Gasmask canister», 0,26 m): colgado de su correa corta del cinturón,
     a la cadera derecha atrás o cruzado a la espalda según la receta (y una semilla por soldado: giro, altura y tono), fuera del
     cuerpo (el radio del torso a esa altura más el del tarro). Hijo de la cadera: sigue a cualquier animador y al ragdoll. */
  var GAS = { G: null, M: null, C: null, pide: 0, fallo: null, K: 1 / 1.112, url: 'assets/models/weapons/3p/canister_gas_3p.glb', n: 0, MAT: {} };
  function gasGLB() {
    if (GAS.G || GAS.pide || !T.GLTFLoader) return GAS.G; GAS.pide = 1;
    new T.GLTFLoader().load(GAS.url, function (gl) {
      try {
        var sc = gl.scene, mesh = null; sc.updateMatrixWorld(true); sc.traverse(function (c) { if (!mesh && c.isMesh) mesh = c; });
        var G = mesh.geometry.clone(); G.applyMatrix4(mesh.matrixWorld); G.scale(GAS.K, GAS.K, GAS.K); G.computeBoundingSphere();
        var map = mesh.material.map || null; if (map) { map.encoding = T.LinearEncoding; map.needsUpdate = true; }
        GAS.map = map; GAS.G = G;
        /* correa corta del cinturón a las presillas (cuero de Veyrn) */
        var C = new T.BoxGeometry(.016, .1, .004); C.translate(0, .05, 0); GAS.C = C; GAS.CM = new T.MeshLambertMaterial({ color: 0x3a2a1c });
        try { if (typeof WGC === 'object') { WGC._as_gas_glb = G; WGC._as_gas_cor = C; } if (typeof mC === 'object') mC._as_gas_cor = GAS.CM; } catch (e) { }
      } catch (e) { GAS.fallo = e.message; }
    }, null, function (e) { GAS.fallo = (e && e.message) || 'carga'; });
    return null;
  }
  /* tonos de la paleta de Veyrn (gris verdoso de campaña, tres variantes): el modelo conserva su textura, se tiñe apenas */
  var GAS_TONO = [0xd8dccb, 0xc9cfbd, 0xe2e0cf];
  function gasMat(i) { if (!GAS.MAT[i]) { GAS.MAT[i] = new T.MeshLambertMaterial({ map: GAS.map, color: GAS_TONO[i] }); try { if (typeof mC === 'object') mC['_as_gas_' + i] = GAS.MAT[i]; } catch (e) { } } return GAS.MAT[i]; }
  function portacareta(st) {
    if (st.gasOk) return; var u = st.u, o = u.spOpc, kf = o && o.kitF;
    if (!kf || !kf.gas || !u.b || o.officer) { st.gasOk = 1; return; }
    if (!GAS.G) { gasGLB(); return; }
    st.gasOk = 1;
    var sd = st.sd || [Math.random(), Math.random()], h = (sd[0] * 7.31 + sd[1] * 3.17) % 1, rc = u.spReceta || o.receta || '', espalda = /asalto|zapador|granader/.test(rc) ? h < .75 : h < .3;
    var grp = new T.Group(); grp.name = 'portacareta'; grp.userData.animPeine = 1;
    var m = new T.Mesh(GAS.G, gasMat(((h * 3) | 0) % 3)); m.castShadow = true; grp.add(m);
    var c = new T.Mesh(GAS.C, GAS.CM); grp.add(c);
    var HIPY = u.b.position ? 0 : 0, y0 = .85 + (h - .5) * .03, R = .062;
    if (espalda) {
      /* cruzado bajo el correaje, sobre la espalda baja derecha, casi horizontal (tapa a la derecha) */
      grp.position.set(-.055, y0 + .045, -(.112 + R + .012)); grp.rotation.set(.06, 0, 1.38 + (h - .5) * .2);
      c.position.set(0, .02, .05); c.rotation.set(0, 0, -1.38);
    } else {
      /* a la cadera derecha atrás, vertical, colgando de la correa corta */
      var a = -2.45 + (h - .5) * .25, rr = .125 + R + .012; grp.position.set(Math.sin(a) * rr, y0 - .04, Math.cos(a) * rr); grp.rotation.set(.05, a + PI, (h - .5) * .12);
      c.position.set(0, .12, .055);
    }
    /* altura relativa a la cadera (b): la figura la tiene en y = HIP del espacio del soldado */
    grp.position.y -= (u.b.userData.y0 != null ? u.b.userData.y0 : .8); grp.updateMatrix();
    u.b.add(grp); st.gas = grp; GAS.n++;
  }
  A.GAS = GAS;
  /* 0 en la vaina, 1 en la mano derecha (de la orientación de la vaina a la del arma según bo), 2 en el arma (bk: 0 trabada, 1 en la entrada) */
  function bayoneta(st, P) {
    var u = st.u, b = P[O.bay];
    if (b >= 1.5) st.bayFija = 1;
    if (st.bayFija && b < 1.5) b = 2;
    if (st.tipo !== 'fusil') b = 0;
    if (!st.gasOk) portacareta(st);
    var gl = BAYGLB.G || bayGLB(), conV = st.tipo === 'fusil' && gl && bayVaina(st, b < .5);
    if (!conV && st.bv) st.bv.visible = false;
    if (u.bayV) u.bayV.scale.setScalar(b > .5 || conV ? 1e-4 : 1);
    if (b < .5) { if (st.bm) st.bm.visible = false; return; }
    if (!st.bm) { st.bm = new T.Mesh(bayGeo(), BAYM); st.bm.name = 'bayoneta'; st.bm.userData.animPeine = 1; st.bm.castShadow = true; }
    if (gl && st.bm.geometry !== gl) { st.bm.geometry = gl; st.bm.material = BAYGLB.M; }
    var bm = st.bm; bm.visible = true; if (bm.parent !== u.mR) u.mR.add(bm);
    if (b >= 1.5) { ptFusil(st, PB[0], PB[1] - P[O.bk] * .22, PB[2], vBay); qBay.copy(qR); }
    else { qBay.copy(qB).slerp(qR, P[O.bo]); vBay.set(0, BGY, 0).applyQuaternion(qBay); vBay.subVectors(st.cR, vBay); }
    var mm = ms(st, u.mR); _mb.copy(mm).invert(); bm.position.copy(vBay).applyMatrix4(_mb); qmat(mm, qT).invert(); bm.quaternion.copy(qT).multiply(qBay); bm.scale.setScalar(1);
  }
  /* calar o quitar la bayoneta sin animación (soldados que aparecen con ella puesta) */
  A.bayoneta = function (sold, on) { var st = A.preparar(sold); if (!st) return false; st.bayFija = on === false ? 0 : 1; return !!st.bayFija; };
  A.soltar = function (sold) {
    var st = sold && sold.userData && sold.userData.animsold; if (!st) return;
    /* la bayoneta calada pasa a ser hija del arma (queda en la boca aunque otro animador mueva el fusil) */
    if (st.bm && st.bm.visible && st.bayFija && st.gun && st.bm.parent === st.u.mR) {
      st.gun.updateMatrix(); st.bm.updateMatrix(); _m.copy(st.gun.matrix).invert().multiply(st.bm.matrix); st.gun.add(st.bm); _m.decompose(st.bm.position, st.bm.quaternion, st.bm.scale);
    } else if (st.bm && !st.bayFija) { st.bm.visible = false; if (st.u.bayV) st.u.bayV.scale.setScalar(1); }
    if (st.gun && st.gun0) { st.gun.position.copy(st.gun0.p); st.gun.quaternion.copy(st.gun0.q); }
    if (st.peine) st.peine.visible = false;
    if (st.peineL) st.peineL.visible = false;
    if (st.sab && st.sab.parent !== st.vaina) { st.vaina.add(st.sab); st.sab.position.set(0, 0, 0); st.sab.quaternion.identity(); st.sab.scale.setScalar(1); }
    /* la vaina vuelve a su caída de reposo respecto de la cadera (hija de b: la sigue con cualquier animador o en el ragdoll) */
    if (st.vaina && st.vainaR) { st.vaina.position.copy(st.vainaR.p); st.vaina.quaternion.copy(st.vainaR.q); if (st.vPend) { st.vPend.x = st.vPend.z = st.vPend.vx = st.vPend.vz = 0; st.vPend.p0 = null; } }
    if (st.cg) partesReposo(st);
    st.e = null;
  };
  function velLoc(st, o) { if (!o || o.vel == null) return null; var s = st.sold.scale.x || 1; return o.vel / s; }
  var _o = { vloc: null, pitch: 0, yaw: 0, alto: 0, lado: 0, dist: null, tiro: null, sup: 0, vr: null };
  /* alto, dist: parapeto (unidades del soldado); lado: costado libre (+1 izquierda, -1 derecha); tiro: segundos desde el último disparo */
  function opciones(st, o) {
    _o.vloc = velLoc(st, o); _o.pitch = (o && o.pitch) || 0; _o.yaw = (o && o.yaw) || 0;
    _o.alto = (o && o.alto) || 0; _o.lado = (o && o.lado) || 0; _o.dist = o && o.dist != null ? o.dist : null; _o.tiro = o && o.tiro != null ? o.tiro : null; _o.sup = (o && o.sup) || 0; _o.vr = o && o.vr != null ? o.vr : null;
    _o.esp = o && o.esp > 0 ? o.esp : 0; _o.borde = o && o.borde != null ? o.borde : null;
    _o.fase = o && o.fase != null ? o.fase : null; _o.largo = o && o.largo > 0 ? o.largo : 0; _o.beber = o && o.beber != null ? o.beber : null; _o.post = (o && o.post) || null; _o.psi = (o && o.psi) || null; _o.dir = o && o.dir != null ? o.dir : null; _o.compa = o && o.compa != null ? o.compa : null;
    return _o;
  }
  /* después de aplicar: puntos del tirador para el cargador, hombros del cargador (alcance), vainas servidas y el mundo */
  var V_TIRO = { yt_fuego: 1, disparo: 1, disparo_tumbado: 1, mg_apoyo_disparo: 1 };
  function trasAplicar(st, e, dt, oo) {
    var yt = e.charCodeAt(0) === 121 && e.charCodeAt(1) === 116, yc = e.charCodeAt(0) === 121 && e.charCodeAt(1) === 99;   // 'yt' / 'yc'
    if (st.tipo === 'mg' && (yt || st.yPar)) yuntaPuntos(st);
    if (yc || st.yH) { var H = st.yH || (st.yH = [new T.Vector3(), new T.Vector3()]); posDe(st, st.u.aR, H[0]); posDe(st, st.u.aL, H[1]); }
    if (st.tipo === 'mg' && V_TIRO[e] && dt > 0 && st.lod < 2) {
      var f = e === 'yt_fuego' ? st.yFuego : oo.tiro == null ? 1 : oo.tiro < .2 ? 1 : 0;
      if (f) { st.vAcc = (st.vAcc || 0) + dt * 8; while (st.vAcc >= 1) { st.vAcc -= 1; vainaTirar(st); } } else st.vAcc = min(st.vAcc || 0, .6);
    }
    mundoUpd();
  }
  A.poner = function (sold, e, t, o) {
    var st = A.preparar(sold); if (!st) return null; var t0 = (g.performance || Date).now();
    armar(st, o && o.arma, o && o.tipo); if (st.gun) st.gs = st.gun.scale.x;
    st.usaFase = false; st.dtA = 0; if (e === 'calar') { st.bayFija = 0; st.calarNo = 0; } if (o && o.par !== undefined) st.yPar = o.par && o.par.userData ? o.par.userData.animsold || null : null;
    var oo = opciones(st, o); evaluar(st, e, t || 0, st.P, oo); if (oo.psi) { st.psiW = null; psique(st.P, t || 0, st, oo, 9); }
    aplicar(st, st.P); trasAplicar(st, e, 0, oo); st.e = e; st.t = t || 0; st.mez = 1;
    A.stats.ms = (g.performance || Date).now() - t0; return st;
  };
  A.actualizar = function (sold, e, dt, o) {
    var st = A.preparar(sold); if (!st || !A.on) return null; var t0 = (g.performance || Date).now();
    /* el arma puede cambiar de modelo después (armas_3p la pasa a GLB en el primer cuadro): se vuelve a medir */
    if (!st.gun || st.gun.parent !== st.u.mR || (st.gun.userData.arma3p || null) !== st.k3) armar(st, o && o.arma, o && o.tipo || st.tipoF); if (st.gun) st.gs = st.gun.scale.x;
    st.lod = (o && o.lod) || 0; st.dtA = dt;
    if (e !== st.e) { if (st.e) { st.Pv.set(st.P); st.mez = 0; st.mezT = (o && o.mezcla) || A.MEZCLA; if (st.lod < 2) trabarInicio(st, st.e, e); } else st.mez = 1; st.calarNo = e === 'calar' && st.bayFija ? 1 : 0; st.e = e; st.t = 0; }
    if (o && o.reinicio) st.t = 0;
    st.t += dt * ((o && o.ritmo) || 1);
    var oo = opciones(st, o);
    /* marcha: la fase avanza con la distancia recorrida (velocidad real del cuerpo) */
    var M = MARCHAS[e] && !(C_W[st.tipo] && C_W[st.tipo][e]) ? MARCHAS[e] : null;
    if (M) { var v = oo.vloc || M.v, S = M.S * (.95 + st.sd[0] * .1) * (v > M.v ? sqrt(v / M.v) : v / M.v * .5 + .5); st.fase = (st.fase + dt * v / S) % 1; st.usaFase = true; }
    else st.usaFase = false;
    if (o && o.par !== undefined) st.yPar = o.par && o.par.userData ? o.par.userData.animsold || null : null;
    evaluar(st, e, st.t, st.Pn, oo);
    if (st.at && AT_TIRO[e]) atCerrojo(st.Pn, st, oo);
    if (o && o.amp && o.amp !== 1 && MELEE[e]) amplitud(st.Pn, o.amp);
    /* la supresión de la IA llega a saltos (cada bala cerca la sube de golpe): se filtra (sube en ~0,15 s, baja en ~0,6 s) */
    var sp0 = o && o.sup ? min(1, o.sup) : 0, spS = st.supS || 0; spS += (sp0 - spS) * min(1, dt * (sp0 > spS ? 7 : 1.8)); if (spS < .003 && !sp0) spS = 0; st.supS = spS;
    if (spS > 0) suprimir(st.Pn, st.t, st, spS);
    psique(st.Pn, st.t, st, oo, dt);
    if (st.mez < 1) { st.mez = min(1, st.mez + dt / st.mezT); lerpA(st.P, st.Pv, st.Pn, sst(st.mez)); } else st.P.set(st.Pn);
    if (st.servOn || st.servK > 0) servirP(st, st.P, dt);
    if (st.lod < 2) { trabar(st, st.P, dt, oo.vloc || 0); girar(st, st.P, dt, !!M); }
    aplicar(st, st.P);
    trasAplicar(st, e, dt, oo);
    A.stats.ms = (g.performance || Date).now() - t0; return st;
  };
  /* agarre: distancia (soldado, m) del contacto real de cada palma a su ancla en el arma (empuñadura y guardamanos del
     perfil) y al punto que pide la pose; ANCLAS por arma en PF (grip, fore). Para la herramienta de medición y el visor. */
  A.agarre = function (sold) {
    var st = sold && sold.userData && sold.userData.animsold; if (!st || !st.gun) return null; var P = st.P, pf = st.pf, v = new T.Vector3(), w = new T.Vector3();
    ptFusil(st, pf.grip[0], pf.grip[1], pf.grip[2], v); var dR = v.distanceTo(st.cR);
    ptFusil(st, pf.fore[0], pf.fore[1], pf.fore[2], w); var dLa = w.distanceTo(st.cLr);
    ptFusil(st, P[O.lp], P[O.lp + 1], P[O.lp + 2], w); var dL = w.distanceTo(st.cLr);
    /* tanda 12: contactos en coordenadas de la malla del arma (sin escala; -y boca), para medir sobre qué parte del arma está
       cada palma (empuñadura, guardamanos, cañón); vale después de poner/actualizar este soldado */
    var s1 = st.gs * st.pk, qi = qT2.copy(qR).invert(), cm = function (c) { return v.copy(c).sub(vR).applyQuaternion(qi).divideScalar(s1).toArray().map(function (x) { return +x.toFixed(4); }); };
    return { der: +dR.toFixed(4), izq: +dL.toFixed(4), izqAncla: +dLa.toFixed(4), manoD: P[O.rw], manoI: P[O.lw], esc: st.sold.scale.x,
      errD: +st.err[0].toFixed(4), errI: +st.err[1].toFixed(4), desliz: +(st.desliz || 0).toFixed(4), cR: cm(st.cR), cL: cm(st.cLr), s1: s1 };
  };
  /* tanda 12: boca del arma visible que anima ANIMSOLD, en coordenadas de mundo (para el origen del disparo); null si no hay
     arma visible. Usa el transform real del arma (no los temporales del último soldado evaluado). */
  var _bk = new T.Vector3();
  A.boca = function (sold, out) {
    var st = sold && sold.userData && sold.userData.animsold, gn = st && st.gun; if (!gn || !gn.parent) return null;
    for (var q = gn; q; q = q.parent) { if (q.visible === false) return null; if (q === sold) break; }
    var pf = st.pf; if (!pf || pf === PF.sable) return null;
    var bz = pf.bz != null ? pf.bz : pf.mira * .5;
    if (st.rm) { mapP(st.rm, 0, pf.boca, bz, _bk); _bk.multiplyScalar(st.pk); }
    else _bk.set(0, pf.boca * st.pk * st.gky[1], bz * st.pk);
    gn.updateWorldMatrix(true, false);
    return (out || new T.Vector3()).copy(_bk).applyMatrix4(gn.matrixWorld);
  };
  /* ---- tanda 12: sirvientes de pieza (MG montada, cañón AT). El arma propia no está en la mano: las palmas van por IK a
     puntos de MUNDO (empuñaduras, volantes, recámara) sobre la postura base (de pie, agachado o rodilla en tierra), con los pies
     trabados, la respiración de la base y entrada/salida de ~0,25 s al volver a A.actualizar. ---- */
  var _sv = new T.Matrix4(), _sv3 = new T.Vector3(), SERV_T = .25;
  function servirP(st, P, dt) {
    var on = st.servOn; st.servOn = 0;
    var k = st.servK || 0; k = on ? min(1, k + (dt > 0 ? dt : 1) / SERV_T) : max(0, k - dt / SERV_T); st.servK = k;
    var S = st.serv; if (k <= 0 || !S) return; var e = sst(k), i;
    var L = function (ix, v, n) { for (var j = 0; j < n; j++) P[ix + j] += (v[j] - P[ix + j]) * e; };
    var lado = [['r', S.pD, S.nD, S.eD], ['l', S.pI, S.nI, S.eI]];
    for (i = 0; i < 2; i++) {
      var q = lado[i][0], pt = lado[i][1], nn = lado[i][2];
      P[O[q + 'w']] += (0 - P[O[q + 'w']]) * e; P[O[q + 'fw']] += (1 - P[O[q + 'fw']]) * e;
      L(O[q + 'f'], [pt.x, pt.y, pt.z], 3); L(O[q + 'm'], [nn.x, nn.y, nn.z], 3);
      L(O[q === 'r' ? 're' : 'le'], lado[i][3], 3);
      P[O[q + 'k']] += ((q === 'r' ? .92 : .85) - P[O[q + 'k']]) * e;
    }
    P[O.ri] += ((S.tiro > .05 ? 0 : 1) - P[O.ri]) * e;
    P[O.look] *= 1 - e; P[O.aim] *= 1 - e;
    if (S.hayM) {
      /* cabeza (y un poco el pecho) hacia el punto que mira: yaw/pitch totales repartidos entre pelvis, pecho y cabeza */
      posDe(st, st.u.hd, _sv3); var dx = S.mira.x - _sv3.x, dy = S.mira.y - _sv3.y - .08, dz = S.mira.z - _sv3.z;
      var yw = Math.atan2(dx, dz), pt2 = -Math.atan2(dy, sqrt(dx * dx + dz * dz));
      var cy = P[O.ch + 1] + ((yw - P[O.pelR + 1]) * .3 - P[O.ch + 1]) * e; P[O.ch + 1] = cy;
      var hy = yw - P[O.pelR + 1] - cy, hp = pt2 - P[O.pelR] - P[O.ch]; hy = hy > 1.1 ? 1.1 : hy < -1.1 ? -1.1 : hy; hp = hp > .75 ? .75 : hp < -.6 ? -.6 : hp;
      P[O.hd + 1] += (hy - P[O.hd + 1]) * e; P[O.hd] += (hp - P[O.hd]) * e; P[O.hd + 2] *= 1 - e;
    }
    /* disparo: patada corta en el pecho (el arma la mueve su propio módulo) */
    if (S.tiro > 0) { var tt = st.t * 9.5, f = 1 - (tt - Math.floor(tt)); f = f * f * f * S.tiro * e; P[O.ch] -= .035 * f; P[O.pel + 2] -= .008 * f; }
  }
  A.servir = function (sold, o) {
    var st = A.preparar(sold); if (!st || !A.on) return null; o = o || {};
    var S = st.serv || (st.serv = { pD: new T.Vector3(-.2, .9, .35), pI: new T.Vector3(.2, .9, .35), nD: new T.Vector3(), nI: new T.Vector3(), eD: [-.8, -.7, -.2], eI: [.8, -.7, -.2], mira: new T.Vector3(), hayM: 0, tiro: 0, rol: '' });
    sold.updateWorldMatrix(true, false); _sv.copy(sold.matrixWorld).invert();
    if (o.manoD) S.pD.copy(o.manoD).applyMatrix4(_sv); if (o.manoI) S.pI.copy(o.manoI).applyMatrix4(_sv);
    var rol = o.rol || 'tirador'; S.rol = rol; S.tiro = o.tiro > 0 ? min(1, o.tiro) : 0;
    /* palma: hacia adentro (empuñaduras de pala, pistolete, volantes); el cargador, con las palmas arriba y adentro (sostiene el proyectil) */
    if (o.normD) S.nD.copy(o.normD).transformDirection(_sv); else if (rol === 'cargador') S.nD.set(.6, .7, .2); else S.nD.set(1, 0, .3);
    if (o.normI) S.nI.copy(o.normI).transformDirection(_sv); else if (rol === 'cargador') S.nI.set(-.6, .7, .2); else S.nI.set(-1, 0, .3);
    S.nD.normalize(); S.nI.normalize();
    S.hayM = 0; if (o.mira) { S.mira.copy(o.mira).applyMatrix4(_sv); S.hayM = 1; }
    st.servOn = 1;
    var est = o.postura === 'pie' ? 'idle' : 'agachado';
    var r = A.actualizar(sold, est, o.dt || 0, { lod: o.lod || 0, mezcla: SERV_T, tiro: S.tiro });
    if (!r) return null;
    var um = (sold.scale.x || 1) / 1.0787;   // unidades del soldado -> metros
    return { st: r, errD: +(st.cR.distanceTo(S.pD) * um).toFixed(4), errI: +(st.cLr.distanceTo(S.pI) * um).toFixed(4), k: st.servK };
  };
  /* puntos de mano de una MG montada (objeto de MG50: M.bar con el cañón hacia +z). Si está vestida como Type 99 (vGAI), se
     miden una vez en su malla: pistolete (mano derecha, cara derecha) y lomo de la culata (izquierda, palma abajo); si no, las
     empuñaduras de pala de la MG08 (GL/GR de MG50). Devuelve { tipo, nD, nI } (normales de palma en mundo) o null. */
  var _pm = new T.Matrix4(), _pv = new T.Vector3();
  function medirT99(bar, m) {
    _pm.copy(bar.matrixWorld).invert().multiply(m.matrixWorld);
    var pa = m.geometry && m.geometry.attributes.position; if (!pa) return null;
    var zmin = 1e9, zmax = -1e9, xs = 0, n = 0, i;
    for (i = 0; i < pa.count; i++) { _pv.fromBufferAttribute(pa, i).applyMatrix4(_pm); if (_pv.z < zmin) zmin = _pv.z; if (_pv.z > zmax) zmax = _pv.z; xs += _pv.x; n++; }
    var Lz = zmax - zmin, xc = xs / max(1, n), yb = 1e9;
    /* pistolete: lo más bajo del 45 % trasero (el bípode está adelante) */
    for (i = 0; i < pa.count; i++) { _pv.fromBufferAttribute(pa, i).applyMatrix4(_pm); if (_pv.z < zmin + Lz * .45 && _pv.z > zmin + Lz * .12 && _pv.y < yb) yb = _pv.y; }
    var gx = 0, gy = 0, gz = 0, gn = 0, yt = -1e9, ty = 0;
    for (i = 0; i < pa.count; i++) {
      _pv.fromBufferAttribute(pa, i).applyMatrix4(_pm);
      if (_pv.z < zmin + Lz * .45 && _pv.z > zmin + Lz * .12 && _pv.y < yb + .05) { gx += _pv.x; gy += _pv.y; gz += _pv.z; gn++; }
      if (_pv.z < zmin + Lz * .08 && _pv.y > yt) yt = _pv.y;
    }
    if (!gn) return null; gx /= gn; gy /= gn; gz /= gn;
    return { D: [gx - .016, gy + .035, gz], I: [xc, yt + .012, zmin + Lz * .05], L: Lz };
  }
  A.puntosMG = function (M, outD, outI) {
    var bar = M && M.bar; if (!bar) return null; bar.updateWorldMatrix(true, true);
    var t9 = null; for (var i = 0; i < bar.children.length; i++) { var c = bar.children[i]; if (c.name === 'vgai_3p_type99_mg' && c.visible !== false) { t9 = c; break; } }
    var nD = new T.Vector3(), nI = new T.Vector3(), tipo;
    if (t9) {
      var ms9 = null; t9.traverse(function (q) { if (!ms9 && q.isMesh && q.visible !== false) ms9 = q; });
      var R = ms9 && (ms9.userData.__pmg || (ms9.userData.__pmg = medirT99(bar, ms9)));
      if (R) { if (outD) { outD.set(R.D[0], R.D[1], R.D[2]); bar.localToWorld(outD); } if (outI) { outI.set(R.I[0], R.I[1], R.I[2]); bar.localToWorld(outI); } nD.set(1, 0, .2); nI.set(0, -1, .15); tipo = 'type99'; }
    }
    if (!tipo) { if (outD) { outD.set(-.13, -.01, -.58); bar.localToWorld(outD); } if (outI) { outI.set(.13, -.01, -.58); bar.localToWorld(outI); } nD.set(1, 0, .15); nI.set(-1, 0, .15); tipo = 'mg08'; }
    nD.transformDirection(bar.matrixWorld); nI.transformDirection(bar.matrixWorld);
    return { tipo: tipo, nD: nD, nI: nI };
  };
  /* cañón AT (vhTplAT32: grupo de puntería 'gun0' con el cañón hacia +z, recámara en z -0,45, alza en x 0,12): el apuntador
     (a la derecha) lleva la derecha al volante de elevación y la izquierda al de dirección; el cargador, las dos manos en la
     recámara para entrar el proyectil. Devuelve { tipo, mira, nD, nI } en mundo o null. */
  var AT_P = { apuntador: { D: [-.2, -.1, -.4], I: [-.15, -.2, -.56], nD: [1, 0, .2], nI: [1, .2, .1] }, cargador: { D: [.1, -.05, -.53], I: [.17, .02, -.45], nD: [-.3, .8, .3], nI: [-.7, .6, .2] } };
  var AT_V = { nD: [.3, -.85, .4], nI: [.35, .5, .75] };
  A.AT_P = AT_P;
  A.puntosAT = function (g0, rol, outD, outI) {
    var p = g0 && (g0.name === 'gun0' ? g0 : g0.getObjectByName && g0.getObjectByName('gun0')); if (!p) return null;
    var R = AT_P[rol === 'cargador' ? 'cargador' : 'apuntador']; p.updateWorldMatrix(true, false);
    if (outD) { outD.set(R.D[0], R.D[1], R.D[2]); p.localToWorld(outD); } if (outI) { outI.set(R.I[0], R.I[1], R.I[2]); p.localToWorld(outI); }
    /* tanda 12b: volantes reales (vhVolAT32): las palmas van a las manijas y las siguen cuando giran */
    if (rol !== 'cargador') {
      var pr = p.parent && p.parent.parent || p.parent || p, ve = p.getObjectByName('agarre_elev'), vd = pr.getObjectByName('agarre_dir');
      if (ve && vd) { if (outD) { ve.updateWorldMatrix(true, false); outD.setFromMatrixPosition(ve.matrixWorld); } if (outI) { vd.updateWorldMatrix(true, false); outI.setFromMatrixPosition(vd.matrixWorld); } R = AT_V; }
    }
    var mira = new T.Vector3(.12, .1, rol === 'cargador' ? -.45 : .05); p.localToWorld(mira);
    return { tipo: 'at', mira: mira, nD: new T.Vector3(R.nD[0], R.nD[1], R.nD[2]).transformDirection(p.matrixWorld), nI: new T.Vector3(R.nI[0], R.nI[1], R.nI[2]).transformDirection(p.matrixWorld) };
  };
  /* dónde poner la raíz del sirviente (mundo; y la decide quien llama, sobre el piso) y su rumbo, para que las palmas lleguen:
     MG: tirador con el hombro derecho detrás de la culata (Type 99) o entre las palas (MG08); AT: apuntador a la derecha del
     cañón junto a los volantes, cargador a la izquierda detrás de la recámara */
  A.puestoMG = function (M, rol, out) {
    var bar = M && M.bar; if (!bar) return null; var D = new T.Vector3(), I = new T.Vector3(), pm = A.puntosMG(M, D, I); if (!pm) return null;
    var fw = new T.Vector3(0, 0, 1).transformDirection(bar.matrixWorld); fw.y = 0; fw.normalize(); var iz = new T.Vector3(fw.z, 0, -fw.x);   // izquierda del tirador
    var o = out || new T.Vector3();
    if (pm.tipo === 'type99') o.copy(I).addScaledVector(fw, -.16).addScaledVector(iz, .14);
    else o.copy(D).add(I).multiplyScalar(.5).addScaledVector(fw, -.5);
    if (rol === 'cargador') o.addScaledVector(iz, .75).addScaledVector(fw, .25);
    return { pos: o, yaw: Math.atan2(fw.x, fw.z) + (rol === 'cargador' ? -.9 : 0), tipo: pm.tipo };
  };
  var AT_R = { apuntador: [-.45, -.68, .15], cargador: [.6, -.92, -.55] };
  A.puestoAT = function (g0, rol, out) {
    var y0 = g0 && (g0.name === 'tur0' ? g0 : g0.getObjectByName && g0.getObjectByName('tur0')); if (!y0) return null; y0.updateWorldMatrix(true, false);
    var r = AT_R[rol === 'cargador' ? 'cargador' : 'apuntador'], o = (out || new T.Vector3()).set(r[0], 0, r[1]); y0.localToWorld(o);
    var fw = new T.Vector3(0, 0, 1).transformDirection(y0.matrixWorld); fw.y = 0; fw.normalize();
    return { pos: o, yaw: Math.atan2(fw.x, fw.z) + r[2] };
  };
  A.anclas = function (tipo) { var pf = PF[tipo || 'fusil']; return pf ? { grip: pf.grip.slice(), fore: pf.fore.slice(), K: pf.K } : null; };
  A.terminado = function (sold) { var st = sold && sold.userData && sold.userData.animsold; if (!st || !st.e) return false; var d = A.duracion(st.e, st.tipo); return d > 0 && st.t * st.vel >= d; };
})(typeof window !== 'undefined' ? window : globalThis);
