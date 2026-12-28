/* REPOSOS · lo que hace el cuerpo del que está quieto, por código, encima del clip de espera. Cada soldado tiene su azar (no gasta el del juego), no repite lo último que hizo
   ni hace lo mismo que el de al lado. Con blanco, al andar o al recibir una orden se corta en una décima. La lista completa y cuándo sale cada uno: docs/REPOSOS.md
     situación   pie · alerta (hubo enemigo y no se lo ve) · fuego · ag, tierra, bajo y alto (agachado, cuerpo a tierra, detrás de algo bajo, detrás de una esquina), con o sin fuego
     capa fina   agitación S.mi: sube de golpe con el fuego y tarda unos 20 s en irse; encoge, sube los hombros, apura la respiración y aprieta el arma. Sale de e.sup: no cambia nada del combate
     variante    REPOS: [segundos mínimo y máximo, función]. REPL: peso de cada una según la situación, el arma, el cansancio, la hora y el clima
   REPOSO.on = 0 lo apaga. e.quietoYa = 1 deja a un soldado sin variantes (guiones) */
'use strict';
const REPOSO = { on: 1, lejos: 32, sale: 9, cambia: [24, 50], entra: 5, afloja: .055 }, _rpq = nQ(5), _rpe = new T.Euler(), _rpv = nV(8), REPOS = {}, REPC = { N: null, n: null, S: null, e: null, x: 0, a: 0, L: 1, piso: false };
function repAzar(S) { S.s = S.s * 16807 % 2147483647; return S.s / 2147483647; }
/* hasta dónde se gasta: en calidad baja, solo los de cerca */
const repLejos = () => REPOSO.lejos * (CAL.v > 1 ? 1 : CAL.v ? .8 : .5);
/* clima y hora. Colonia en septiembre, de noche y con río, y los Andes: frío. Formosa, el Chaco y el Miriñay: calor de día */
const repCap = () => { const c = typeof CAPS !== 'undefined' && CAPS[JUEGO.cap]; return c && c.id || ''; }, repNoche = () => /noche|alba/.test(MUN.hora || '') ? 1 : 0;
const repFrio = () => CLIMA.nieve > .05 ? 2.2 : repCap() === 'col1' ? 1.6 : 0, repCalor = () => !repNoche() && /^(f|m)\d/.test(repCap()) ? 1.4 : 0, repLluvia = () => CLIMA.lluvia > .15 ? 1 : 0;
/* de pie y tranquilo no todos llevan el arma igual: culata al piso, terciada, baja delante del cuerpo. [piernas, tronco y arma, fase] y cambian cada tanto */
const PORTES = { fusil: [['idle'], ['alerta', 'caminar', .1], ['descanso'], ['idle', 'guardia', .1], ['alerta'], ['descanso', 'trotar', .1]], subfusil: [['idle'], ['alerta', 'caminar', .1], ['alerta'], ['idle', 'trotar', .1]], fm: [['idle'], ['alerta'], ['idle', 'trotar', .1], ['alerta', 'caminar', .1]] };
function porteDe(e, E) { const L = REPOSO.on && PORTES[e.arma]; if (!L) { E[0] = E[1] = e.id % 2 ? 'idle' : 'alerta'; return; } const p = L[((e.id || 0) + (e.porte || 0)) % L.length]; E[0] = p[0]; E[1] = p[1] || p[0]; E[3] = p[2]; }
/* ---------- giros sobre el cuadro (en el marco del soldado) */
function repGi(i, rx, ry, rz) { const N = REPC.N, o = i * 4; qF(_rpq[1], N, i).premultiply(_rpq[2].setFromEuler(_rpe.set(rx, ry, rz))); N[o] = _rpq[1].x; N[o + 1] = _rpq[1].y; N[o + 2] = _rpq[1].z; N[o + 3] = _rpq[1].w; }
function repArma(rx, ry, rz) { if (REPC.piso) return; repGi(15, rx, ry, rz); repGi(5, rx, ry, rz); repGi(8, rx, ry, rz); }
/* giros que llevan también al arma: el tronco y las manos van juntos */
function repMueve(rx, ry, rz) { if (REPC.piso) return; const N = REPC.N; repArma(rx, ry, rz); _rpv[0].set(N[67], N[68] - 1.1, N[69]).applyQuaternion(_rpq[2].setFromEuler(_rpe.set(rx, ry, rz))); N[67] = _rpv[0].x; N[68] = _rpv[0].y + 1.1; N[69] = _rpv[0].z; }
/* meseta: entra en la fracción p, se queda y sale */
const repMe = (p) => { p = Math.min(p, .45); return tramo(REPC.x, 0, p) * (1 - tramo(REPC.x, 1 - p, 1)); };
/* la mano izquierda suelta el arma y va a un punto del pecho: P la palma, F hacia dónde los dedos, V hacia dónde mira la palma. m 0..1 */
function repIzq(m, P, F, V, ded) { const { N, n } = REPC, q = qF(_rpq[3], N, 1), al = Math.sin(m * PI); P.applyQuaternion(q).add(_rpv[6].set(0, .35, 0).applyQuaternion(q)); P.x -= N[67]; P.y -= N[68]; P.z -= N[69]; P.z += .07 * al; P.applyQuaternion(_rpq[2].set(N[60], N[61], N[62], N[63]).invert()).multiplyScalar(U17); N[79] = lerp(n[79], P.x, m); N[80] = lerp(n[80], P.y, m); N[81] = lerp(n[81], P.z, m);
  manoHacia(_rpq[0], F, V, 1); _rpq[0].premultiply(q); qF(_rpq[1], n, 8).slerp(_rpq[0], m); N[32] = _rpq[1].x; N[33] = _rpq[1].y; N[34] = _rpq[1].z; N[35] = _rpq[1].w; N[83] = n[83] * (1 - tramo(m, 0, .35)); N[85] = lerp(n[85], ded, m); }
const repMano = () => REPC.S.w * tramo(REPC.x, 0, .2) * (1 - tramo(REPC.x, .8, 1));
/* ---------- variantes. x: 0..1 de lo que dura · a: cuánto · L: lado */
Object.assign(REPOS, {
  /* carga una pierna: la cadera se corre, el tronco compensa y la cabeza queda a plomo */
  peso: [5, 9, (N, n, x, a, L) => { const m = repMe(.2) * a, r = Math.sin(x * PI * 3) * .02 * m; N[64] += (.085 * m + r) * L; N[65] -= .026 * m; repGi(0, 0, .1 * m * L, -.13 * m * L); repGi(1, .02 * m, -.06 * m * L, .1 * m * L); repGi(2, .04 * m, .22 * m * L, .05 * m * L); }],
  mira: [3.2, 5.5, (N, n, x, a, L) => { const m = repMe(.2) * a, y = Math.sin(x * PI * 2) * m * L; repGi(2, .04 * m, .74 * y, 0); repGi(1, 0, .28 * y, 0); repMueve(0, .22 * y, 0); if (!REPC.S.bajo) N[64] += .03 * y; }],
  /* un ruido a la espalda: primero los ojos, después el hombro, y vuelve más despacio */
  atras: [2.8, 4, (N, n, x, a, L) => { const h = tramo(x, .02, .2) * (1 - tramo(x, .68, .92)) * a * L, c = tramo(x, .1, .32) * (1 - tramo(x, .62, 1)) * a * L; repGi(2, .05 * Math.abs(h), 1.12 * h, 0); repGi(1, 0, (REPC.piso ? .42 : .52) * c, 0); if (!REPC.S.bajo) { repGi(0, 0, .2 * c, 0); N[64] -= .04 * c; } repMueve(.06 * Math.abs(c), .46 * c, 0); }],
  aire: [2.6, 3.4, (N, n, x, a) => { const s = Math.sin(tramo(x, 0, .45) * PI / 2) * (1 - tramo(x, .45, 1)) * a, b = repMe(.4) * a; repGi(1, -.1 * s, 0, 0); repGi(2, .16 * b - .16 * s, 0, 0); REPC.S.ho += .07 * s; if (!REPC.piso) N[68] += .022 * s; }],
  acomoda: [1.3, 1.8, (N, n, x, a, L) => { const h = (Math.pow(Math.sin(cl(x / .4, 0, 1) * PI), 2) + .6 * Math.pow(Math.sin(cl((x - .42) / .45, 0, 1) * PI), 2)) * a; N[68] += .075 * h; N[65] -= .022 * h; repGi(1, -.07 * h, 0, .05 * h * L); repArma(-.12 * h, 0, 0); }],
  baja: [4.5, 8, (N, n, x, a, L) => { const m = repMe(.25) * a; repArma(.42 * m, 0, 0); N[68] -= .06 * m; repGi(1, .06 * m, 0, 0); repGi(2, .1 * m, .3 * m * L, 0); N[64] += .04 * m * L; N[65] -= .008 * m; repGi(0, 0, 0, -.05 * m * L); }],
  revisa: [3, 4.4, (N, n, x, a, L) => { const m = repMe(.25) * a; repArma(-.16 * m, 0, .4 * m * L); N[68] += .045 * m; repGi(2, .36 * m, .1 * m * L, 0); repGi(1, .05 * m, 0, 0); }],
  /* tira dos veces del correaje sobre el hombro izquierdo y lo encoge */
  correa: [2.6, 3.4, (N, n, x) => { const m = repMano(), t = ida(x, .3, .38, .4, .5) + .8 * ida(x, .52, .6, .62, .74); repGi(1, -.05 * t, 0, .07 * t); repGi(2, .1 * m, .32 * m, 0); N[65] -= .012 * t; REPC.S.hL += .12 * t; repIzq(m, _rpv[1].set(.12, -.05 + .05 * t, .105 + .02 * t), _rpv[2].set(-.25, .9, -.3), _rpv[3].set(-.1, -.2, -1), .8); }],
  /* se sopla el puño y después se frota el brazo derecho; la derecha no suelta el arma (el contacto fino lo hace brazos(), con el hombro y el codo de verdad) */
  frio: [4.6, 6, (N, n, x) => { const m = repMano(), S = REPC.S, e = REPC.e, b = tramo(x, .5, .62), s = Math.sin(S.t * 5.5) * .04, P = _rpv[1].set(.035, .06, .15 + .012 * Math.sin(S.t * 3)), F = _rpv[2].set(-.85, .5, .05), V = _rpv[3].set(-.1, .1, -1); e.frota = b * m; e.frotaS = s; P.lerp(_rpv[4].set(-.13, -.14, .15), b); P.z += .05 * Math.sin(b * PI); F.lerp(_rpv[6].set(-.85, .2, -.15), b).normalize(); V.lerp(_rpv[6].set(-.35, 0, -1), b); repGi(2, lerp(.26, .3, b) * m, 0, 0); repGi(1, .06 * m, 0, 0); S.ho += .14 * m; repIzq(m, P, F, V, lerp(.95, .45, b)); }],
  /* hace girar un hombro hacia atrás, dos vueltas */
  hombro: [2.3, 3.2, (N, n, x, a, L) => { const m = repMe(.25) * a, w = x * PI * 4, up = (.55 - .45 * Math.cos(w)) * .3 * m; if (L > 0) REPC.S.hL += up; else REPC.S.hR += up; repGi(1, .03 * Math.sin(w) * m, -.07 * Math.sin(w) * m * L, .04 * up * L); repGi(2, .05 * m, 0, -.22 * m * L); }],
  /* estira el cuello para un lado y para el otro */
  cuello: [3.2, 4.6, (N, n, x, a, L) => { const m = repMe(.18) * a, w = Math.sin(x * PI * 2) * m * L; repGi(2, (.16 + .14 * Math.cos(x * PI * 4)) * m, .12 * w, -.4 * w); repGi(1, 0, 0, .05 * w); }],
  /* sacude una pierna dormida */
  pierna: [1.9, 2.6, (N, n, x, a, L) => { const m = repMe(.3) * a, i = L > 0 ? 73 : 70; N[64] -= .075 * m * L; N[65] -= .012 * m; repGi(0, 0, 0, .1 * m * L); repGi(1, 0, 0, -.07 * m * L); repGi(2, .22 * m, .12 * m * L, 0); N[i + 1] += (.075 + .012 * Math.sin(x * PI * 14)) * m; N[i + 2] += (.05 + .035 * Math.sin(x * PI * 14)) * m; repGi(L > 0 ? 14 : 11, (.12 + .16 * Math.sin(x * PI * 14 + 1)) * m, 0, 0); REPC.S.pie = L > 0 ? 2 : 1; }],
  /* mira el suelo y mueve algo con la punta del pie */
  piso: [3.4, 5.2, (N, n, x, a, L) => { const m = repMe(.22) * a, i = L > 0 ? 73 : 70, k = Math.sin(cl((x - .25) / .5, 0, 1) * PI * 4) * m; repGi(2, .52 * m, -.12 * m * L, 0); repGi(1, .07 * m, 0, 0); if (REPC.S.bajo) return; N[64] -= .05 * m * L; repGi(0, 0, 0, .06 * m * L); N[i + 1] += .022 * m + .01 * Math.abs(k); N[i + 2] += .05 * m + .045 * k; repGi(L > 0 ? 14 : 11, .2 * m, 0, 0); REPC.S.pie = L > 0 ? 2 : 1; }],
  /* mira el cielo */
  cielo: [3.4, 5, (N, n, x, a, L) => { const m = repMe(.25) * a; repGi(2, -.5 * m, (.35 * Math.sin(x * PI * 1.6) + .1) * m * L, 0); repGi(1, -.09 * m, .06 * m * L, 0); }],
  /* la izquierda al ala del casco o a la visera: dos tironcitos */
  casco: [2.3, 3.1, (N, n, x) => { const m = repMano(), t = ida(x, .34, .42, .44, .52) + .7 * ida(x, .56, .63, .65, .74), h = REPC.S.hN || 0; repGi(2, .16 * m + .1 * t, .05 * m, .1 * t); repGi(1, .04 * m, 0, 0); REPC.S.hL += .1 * m; repIzq(m, _rpv[1].set(.085, .21 + .012 * t + h, .125 + .01 * t), _rpv[2].set(-.35, .85, -.2), _rpv[3].set(-.35, -.1, -1), .75); }],
  /* se seca la frente con el dorso */
  frente: [2.5, 3.4, (N, n, x) => { const m = repMano(), t = tramo(x, .3, .72); repGi(2, .2 * m, (.12 - .2 * t) * m, .04 * m); repGi(1, .05 * m, 0, 0); REPC.S.hL += .1 * m; repIzq(m, _rpv[1].set(lerp(.1, -.02, t), .205, .15), _rpv[2].set(-1, .28, .06), _rpv[3].set(.1, .2, 1), .4); }],
  /* se frota la nuca */
  nuca: [3, 4.2, (N, n, x) => { const m = repMano(), s = Math.sin(x * PI * 9) * .018; repGi(2, .34 * m, -.16 * m, .1 * m); repGi(1, .04 * m, 0, 0); REPC.S.hL += .16 * m; repIzq(m, _rpv[1].set(.075, .09 + s, .0), _rpv[2].set(-.55, .15, -.85), _rpv[3].set(-.9, 0, .3), .55); }],
  /* arquea la espalda cansada */
  estira: [3.4, 4.6, (N, n, x, a, L) => { const m = repMe(.35) * a; repGi(1, -.17 * m, .05 * m * L, 0); repGi(0, .07 * m, 0, 0); N[66] += .035 * m; repGi(2, -.24 * m, 0, .08 * m * L); REPC.S.ho += .12 * m; }],
  /* frío: golpea los pies contra el piso, de a uno */
  pisotea: [2.8, 3.8, (N, n, x, a) => { const m = repMe(.18) * a, w = x * PI * 7, s = Math.sin(w), A = s > 0 ? 71 : 74; N[A] += .06 * Math.abs(s) * m; N[64] += .045 * s * m; repGi(0, 0, 0, -.06 * s * m); repGi(1, .05 * m, 0, .05 * s * m); repGi(2, .12 * m, 0, 0); REPC.S.ho += .16 * m; REPC.S.pie = s > 0 ? 1 : 2; }],
  /* bajo la lluvia se encoge y mete el cuello */
  lluvia: [5, 8, (N, n, x, a, L) => { const m = repMe(.2) * a; repGi(2, .3 * m, .12 * Math.sin(x * PI * 2) * m * L, 0); repGi(1, .08 * m, 0, 0); REPC.S.ho += .24 * m; N[65] -= .012 * m; }],
  /* de noche cabecea y se despabila de golpe */
  cabecea: [5, 7.5, (N, n, x, a, L) => { const m = tramo(x, 0, .6) * (1 - tramo(x, .74, .8)) * a, d = ida(x, .74, .8, .84, 1) * a; repGi(2, .55 * m - .14 * d, .1 * m * L + .3 * d * L, .1 * m * L); repGi(1, .1 * m - .05 * d, 0, 0); N[65] -= .016 * m; }],
  /* el oficial mira la hora */
  reloj: [3, 4, (N, n, x) => { const m = repMano(); repGi(2, .42 * m, .16 * m, 0); repGi(1, .03 * m, 0, 0); repIzq(m, _rpv[1].set(-.01, -.1, .25), _rpv[2].set(-1, .08, .05), _rpv[3].set(0, -1, .1), .7); }],
  /* habla con el de al lado (S.ch): lo mira, asiente y acompaña con la mano libre. L: 1 habla · -1 escucha */
  charla: [4.5, 7.5, (N, n, x, a, L) => { const S = REPC.S, e = REPC.e, o = S.ch, m = repMe(.14); if (!o) return; const g = cl(angD(e.yaw, Math.atan2(o.x - e.x, o.z - e.z)), -1.75, 1.75) * m, s = S.t; repGi(2, (L > 0 ? .05 * Math.sin(s * 5.1) * Math.sin(s * 1.3) : .1 * Math.max(0, Math.sin(s * 2.3)) * Math.sin(s * 7)) * m, g * .62, .05 * m * Math.sin(s * .9)); repGi(1, .02 * m, g * .3, 0); if (!REPC.piso) repMueve(0, g * .22, 0); if (!S.bajo) N[64] += .03 * m * sgn(g);
    if (L > 0 && REPC.largo) { const k = S.w * tramo(x, .16, .3) * (1 - tramo(x, .68, .84)), o1 = Math.sin(s * 3.4), o2 = Math.sin(s * 2.1 + 1); repIzq(k, _rpv[1].set(.2 + .05 * o2, -.17 + .05 * o1, .27 + .03 * o2), _rpv[2].set(-.2, .45 + .2 * o1, 1), _rpv[3].set(-.75, .5, .1), .25); } }],
  /* ---------- alerta: hubo algo y no se ve */
  barre: [3, 4.6, (N, n, x, a, L) => { const m = repMe(.15) * a, y = (tramo(x, .08, .3) - 2 * tramo(x, .42, .72) + tramo(x, .86, 1)) * L * m, y2 = (tramo(x, .16, .42) - 2 * tramo(x, .52, .84) + tramo(x, .9, 1)) * L * m; repGi(2, .02 * m, .66 * y, 0); repGi(1, .05 * m, .3 * y2, 0); repMueve(0, .34 * y2, 0); N[65] -= .02 * m; }],
  /* se congela, ladea la cabeza y escucha: no respira */
  escucha: [2.6, 3.8, (N, n, x, a, L) => { const m = tramo(x, 0, .1) * (1 - tramo(x, .85, 1)) * a; REPC.S.calla = m; repGi(2, .06 * m, .4 * m * L, -.2 * m * L); repGi(1, .04 * m, .1 * m * L, 0); N[65] -= .022 * m; }],
  agazapa: [2.2, 3.4, (N, n, x, a, L) => { const m = repMe(.25) * a; N[65] -= .07 * m; repGi(1, .13 * m, 0, 0); repGi(2, -.02 * m, .2 * Math.sin(x * PI * 2) * m * L, 0); N[68] -= .045 * m; N[69] += .02 * m; }],
  /* ---------- bajo fuego */
  ojeada: [.85, 1.35, (N, n, x, a, L) => { const m = tramo(x, .05, .25) * (1 - tramo(x, .62, .88)) * a; REPC.S.saca = m; repGi(2, -.16 * m, .5 * m * L, 0); repGi(1, -.05 * m, .1 * m * L, 0); if (!REPC.S.tie) N[65] += .02 * m; }],
  hunde: [.7, 1.3, (N, n, x, a, L) => { const m = tramo(x, 0, .16) * (1 - tramo(x, .55, 1)) * a, t = REPC.S.tie; repGi(2, (t ? .42 : .4) * m, .12 * m * L, .1 * m * L); if (t) { repGi(1, .04 * m, 0, 0); return; } N[65] -= (REPC.S.bajo ? .025 : .06) * m; repGi(1, .16 * m, 0, .05 * m * L); REPC.S.ho += .22 * m; N[68] -= .04 * m; }],
  /* se trae el arma contra el pecho y la aprieta */
  aprieta: [1.5, 2.4, (N, n, x, a) => { const m = repMe(.2) * a, t = Math.sin(REPC.S.t * 31) * .003 * m; N[69] -= .035 * m; N[68] += .025 * m + t; REPC.S.ho += .14 * m; N[84] = lerp(N[84], 1.05, m); N[85] = lerp(N[85], 1.05, m); repGi(2, .14 * m, 0, 0); }],
  /* ---------- agachado y cuerpo a tierra */
  pesoAg: [4, 7, (N, n, x, a, L) => { const m = repMe(.25) * a; N[64] += .035 * m * L; N[66] += .03 * m * Math.sin(x * PI * 2); N[65] += .012 * m; repGi(0, 0, .05 * m * L, -.05 * m * L); repGi(1, .05 * m, -.05 * m * L, .04 * m * L); repGi(2, .02 * m, .2 * m * L, 0); }],
  codos: [2.6, 4, (N, n, x, a, L) => { const w = Math.sin(cl(x / .5, 0, 1) * PI) - .7 * Math.sin(cl((x - .5) / .5, 0, 1) * PI), m = w * a * L; repGi(1, .015 * Math.abs(m), 0, .085 * m); repGi(0, 0, 0, .06 * m); N[64] += .02 * m; repGi(2, .05 * Math.abs(m), .16 * m, 0); }],
  piernaT: [3, 4.6, (N, n, x, a, L) => { const m = repMe(.35) * a, i = L > 0 ? 73 : 70; N[i] += .1 * m * L; N[i + 2] += .13 * m; N[i + 1] += .015 * Math.sin(x * PI) * m; repGi(0, 0, .05 * m * L, 0); }],
  menton: [4.5, 8, (N, n, x, a, L) => { const m = repMe(.22) * a; repGi(2, .3 * m, .22 * m * L, .12 * m * L); repGi(1, .03 * m, 0, 0); }]
});
/* ---------- qué sale en cada situación */
const REPL = {
  pie: { peso: 3, mira: 2, aire: 1, atras: 1, correa: .9, acomoda: 1, baja: 1.2, revisa: .8, hombro: 1.1, cuello: 1, pierna: .7, piso: 1, cielo: .8, casco: .9, frente: .3, nuca: .5, estira: .6, charla: 3 },
  alerta: { barre: 3.2, escucha: 2, agazapa: 1.5, atras: 1, acomoda: .6, aprieta: .5, casco: .3 }, fuego: { ojeada: 3, hunde: 2.4, aprieta: 1.5, atras: .5, casco: .5, agazapa: .8 },
  ag: { pesoAg: 3, mira: 2, aire: 1, atras: .8, casco: .9, frente: .4, nuca: .4, piso: .8, cuello: .6, hombro: .6, revisa: .8, charla: 1.6 }, agF: { ojeada: 3, hunde: 2.6, aprieta: 1.5, casco: .8, barre: 1.2, escucha: .8 },
  tierra: { mira: 2.4, codos: 2.4, piernaT: 2, menton: 1.6, aire: .8 }, tierraF: { hunde: 3, ojeada: 2.4, codos: .8, piernaT: 1 },
  bajo: { mira: 2, aire: 1.4, casco: 1.2, frente: .5, piso: 1, cuello: .8, pesoAg: 1, atras: .8, nuca: .4 }, bajoF: { ojeada: 2.4, hunde: 2.8, aprieta: 1.6, casco: 1.1, atras: .6 },
  alto: { mira: 1.6, aire: 1.2, casco: 1, frente: .4, cuello: .7, ojeada: 1.4, hombro: .5 }, altoF: { ojeada: 2.6, hunde: 1.8, aprieta: 1.8, casco: .8, escucha: 1 }
}, REPN = Object.keys(REPOS), REPW = new Float32Array(REPN.length), MANO_I = { correa: 1, frio: 1, casco: 1, frente: 1, nuca: 1, reloj: 1 };
/* peso de una variante para este soldado, ahora */
function repPeso(k, b, e, S, sit, w, largo, cal, fri, llu, noc) {
  if (MANO_I[k] && !(largo || k === 'reloj' || k === 'casco' && e.arma === 'pistola')) return 0; const of = /_of$/.test(e.uni);
  switch (k) { case 'acomoda': return b * w; case 'revisa': return e.arma === 'pistola' ? .3 * b : b; case 'frente': return b * (1 + cal * 2.2 + (e.cansado ? 2 : 0) + (e.corT > 3 ? 2 : 0)) * (fri ? .1 : 1); case 'estira': case 'nuca': case 'hombro': return b * (1 + (w > 1.5 ? .7 : 0) + (e.corT > 3 ? 1 : 0)); case 'cielo': return b * (llu ? 1.6 : 1); case 'pierna': case 'pisotea': case 'piso': return e.pieF ? b : 0; case 'aire': return b * (1 + cal); case 'peso': return b * (1 + w * .3) * (of ? .6 : 1); case 'baja': return REPC.piso ? 0 : b; case 'charla': return repVecino(e, S) ? b : 0; } return b;
}
/* alguien quieto y de su bando, al alcance de la voz: en S.ch0 */
function repVecino(e, S) { S.ch0 = null; if (typeof VOZ !== 'undefined' && RELOJ < VOZ.hasta) return 0; let m = 2.7; for (const q of ENT) { if (q === e || q.muerto || q.fuera || q.b !== e.b || !q.repo || q.repo.sit !== e.repo.sit || q.repo.d > 0 && q.repo.t >= 0 || q.vf > .1 || q.gesto || q.quietoYa || Math.abs(q.y - e.y) > .8) continue; const d = hyp(q.x - e.x, q.z - e.z); if (d > .7 && d < m && Math.abs(angD(e.yaw, Math.atan2(q.x - e.x, q.z - e.z))) < 1.9 && Math.abs(angD(q.yaw, Math.atan2(e.x - q.x, e.z - q.z))) < 1.9) { m = d; S.ch0 = q; } } return S.ch0 ? 1 : 0; }
/* elige con el azar propio: nunca lo último que hizo, casi nunca lo anterior, ni lo que está haciendo o acaba de hacer un vecino */
function repElige(e, S, sit) {
  const T_ = REPL[sit], w = PESO_ARMA[e.arma] || .6, largo = w >= .9 && w < 1.5, cal = repCalor(), fri = repFrio(), llu = repLluvia(), noc = repNoche(); let t = 0; for (let i = 0; i < REPN.length; i++) { const k = REPN[i]; let b = T_[k] || 0; if (sit === 'pie' || sit === 'ag') { if (k === 'frio') b = fri; else if (k === 'pisotea' && sit === 'pie') b = fri * .8; else if (k === 'lluvia') b = llu * 2.4; else if (k === 'cabecea' && noc) b = e.orden && e.orden.t === 'seg' ? .3 : .9; else if (k === 'reloj' && /_of$/.test(e.uni) && sit === 'pie') b = 1.2; } if (b) b = repPeso(k, b, e, S, sit, w, largo, cal, fri, llu, noc); if (k === S.k) b = 0; else if (k === S.k1 || k === S.k2) b *= .25; REPW[i] = b; }
  for (const q of ENT) { const R_ = q.repo; if (q === e || !R_ || !R_.k || q.muerto || !(Math.abs(q.x - e.x) < 7 && Math.abs(q.z - e.z) < 7) || RELOJ - (R_.tk || -99) > 9) continue; const i = REPN.indexOf(R_.k); if (R_.k !== 'charla') REPW[i] = 0; }
  for (let i = 0; i < REPN.length; i++) t += REPW[i]; if (!(t > 0)) return ''; t *= repAzar(S); for (let i = 0; i < REPN.length; i++) if (REPW[i] && (t -= REPW[i]) <= 0) return REPN[i]; return '';
}
function repArranca(e, S, k, L, d) { S.k2 = S.k1; S.k1 = S.k; S.k = k; const r = REPOS[k]; S.d = d || lerp(r[0], r[1], repAzar(S)); S.L = L || (repAzar(S) < .5 ? -1 : 1); S.a = .75 + repAzar(S) * .5; S.t = 0; S.tk = RELOJ; }
const repNuevo = (e) => ({ s: 1 + (e.id * 7919 + 13) * 48271 % 2147483646, w: 0, t: 0, d: 0, esp: -1, k: '', k1: '', k2: '', L: 1, a: 1, sit: '', mi: 0, al: 0, fr: (e.id || 0) * 1.7, tp: undefined, or: e.orden, ho: 0, hR: 0, hL: 0, bajo: 0, tie: 0, pie: 0, calla: 0, saca: 0, tk: -99, ch: null, ch0: null, n: null, corta: 0, hN: 0, ba: 0 });
/* agitación: sube en un par de décimas y se va en unos veinte segundos */
function repAnimo(e, S, g) { const s = e.sup || 0, q = Math.min(1, s / 1.1); S.mi = q > S.mi ? Math.min(q, S.mi + g * REPOSO.entra * q) : Math.max(q, S.mi - g * REPOSO.afloja); const v = e.obj || s > .05 || RELOJ - (e.veoT === undefined ? -99 : e.veoT) < 14 || RELOJ - (e.ultT === undefined ? -99 : e.ultT) < 10 ? 1 : 0; S.al += cl(v - S.al, -g * .12, g * 2.5); }
/* en qué anda el que está quieto; '' si no corresponde */
function repSitua(e, S, mv) {
  if (mv > .06 || e.ap || e.gesto || e.rec > 0 || e.cer > 0 || e.salto || e.golpe > .05 || e.cala > 0 || e.bay || e.cargMG || e.tira > 0 || e.quietoYa || e.radio || e.atq) return ''; const m = e.nl && e.nu ? 1 : 0; if (!m) return ''; const f = e.sup > .25 || S.mi > .45, o = f || S.al > .5;
  if (e.tum) return /tumbado|bipode/.test(e.nl) ? (o ? 'tierraF' : 'tierra') : ''; if (e.eC) { if (e.saca || e.ciego > 0) return ''; return /cub_bajo/.test(e.nl) ? (f ? 'bajoF' : 'bajo') : /cub_alto/.test(e.nl) ? (f ? 'altoF' : 'alto') : ''; }
  if (e.cub && !/\.(idle|descanso|alerta)$/.test(e.nl)) return ''; if (e.ag > .5) return /agachado$/.test(e.nl) ? (o ? 'agF' : 'ag') : ''; if (/suprimido$/.test(e.nl)) return 'agF'; return /\.(idle|descanso|alerta|exhausto)$/.test(e.nl) ? (f ? 'fuego' : S.al > .5 || e.obj ? 'alerta' : 'pie') : '';
}
{ const p0 = capa; capa = function (e, dt, v, mv) {
  e.frota = 0; const n = p0(e, dt, v, mv), S0 = e.repo; if (!REPOSO.on || e.lej > repLejos() || blanca(e)) { if (S0) S0.ho = S0.hR = S0.hL = 0; return n; } const S = S0 || (e.repo = repNuevo(e)), g = Math.min(dt, .1); repAnimo(e, S, g); S.ho = S.hR = S.hL = S.pie = S.calla = S.saca = 0;
  let sit = repSitua(e, S, mv); if (S.or !== e.orden) { S.or = e.orden; if (S.d > 0) S.corta = 1; } if (sit !== S.sit) { if (S.d > 0 && S.w > 0) S.corta = 1; if (sit && !S.corta) S.sit = sit; else if (!sit && !(S.w > 0)) S.sit = ''; } if (S.corta) { if (!(S.w > 0)) { S.corta = 0; S.d = 0; S.t = -.2 - repAzar(S) * 1.2; S.sit = sit; } else sit = ''; }
  /* cambia de manera de llevar el arma */ if (S.sit === 'pie') { if (S.tp === undefined) S.tp = lerp(6, REPOSO.cambia[1], repAzar(S)); if ((S.tp -= g) < 0 && !(S.d > 0 && S.t >= 0)) { S.tp = lerp(REPOSO.cambia[0], REPOSO.cambia[1], repAzar(S)); e.porte = (e.porte || 0) + 1 + (repAzar(S) * 2 | 0); S.t = Math.min(S.t, -1.5); } }
  if (!sit) { if (S.w > 0) S.w = Math.max(0, S.w - g * REPOSO.sale); if (!(S.w > 0)) { S.d = 0; S.esp = -1; } } else { S.w = Math.min(1, S.w + g * (S.mi > .3 ? 6 : 2.5)); if (S.esp < 0) { S.esp = 0; S.t = -repAzar(S) * (S.mi > .3 ? 1 : 4); } }
  S.t += g; const act = S.d > 0 && S.t >= 0; if (sit && S.t >= S.d) { if (S.d > 0) { S.d = 0; const f = sit === 'pie' || sit === 'ag' || sit === 'tierra' || sit === 'bajo' || sit === 'alto' ? 1 : .35; S.t = -(.4 + repAzar(S) * 3.6) * f; } else if (S.t >= 0) { REPC.piso = repPiso(n, e); const k = repElige(e, S, sit); if (!k) S.t = -1; else { repArranca(e, S, k); if (k === 'charla') { const q = S.ch0, R_ = q && q.repo; if (R_) { S.ch = q; S.L = 1; R_.ch = e; repArranca(q, R_, 'charla', -1, S.d); } else S.d = 0; } } } }
  /* capa fina */ const ti = /tumbado|bipode|arrastre/.test(e.nl), q = mv < .3 && !e.toma ? 1 - tramo(mv, .05, .3) : 0, mi = S.mi * q, al = S.al * (1 - S.mi) * q * (e.ap ? 0 : 1); S.tie = ti ? 1 : 0; S.bajo = e.ag > .5 || ti || /suprimido|cub_bajo/.test(e.nl) ? 1 : 0; S.fr += g * lerp(1.5, 8.2, S.mi);
  const baj = ti ? (e.arma === 'fm' ? .062 : .08) * (1 - tramo(mv, .05, .4)) : 0; S.ba += (baj - S.ba) * Math.min(1, g * 5); if (!(act && S.w > 0) && mi < .01 && al < .01 && S.ba < .002) return n; const N = S.n || (S.n = new Float32Array(NC)); N.set(n); N[65] -= S.ba; /* cuerpo a tierra el clip quedaba 8 cm en el aire */ REPC.N = N; REPC.n = n; REPC.S = S; REPC.e = e; REPC.piso = repPiso(n, e); REPC.largo = (PESO_ARMA[e.arma] || .6) >= .9 && (PESO_ARMA[e.arma] || .6) < 1.5;
  if (act && S.w > 0 && S.d > 0) { REPC.x = cl(S.t / S.d, 0, 1); REPC.L = S.L; REPOS[S.k][2](N, n, REPC.x, S.w * S.a, S.L); }
  if (mi > .01 || al > .01) { const ap = e.apS || 0, li = (1 - ap) * (1 - S.saca * .8), b = Math.sin(S.fr) * (1 - S.calla), pie = S.bajo ? 0 : 1; repGi(1, (pie * (.25 * mi + .05 * al) + b * (.022 * mi + .006 * al)) * li, 0, 0); repGi(2, .1 * mi * li, 0, 0); if (pie) N[65] -= (.115 * mi + .024 * al) * li; if (!REPC.piso && !ti) { N[68] += (b * .007 * mi - .015 * mi * pie) * li; N[69] -= .012 * mi * li; repArma((b * .01 + .002 * Math.sin(S.fr * 5.3)) * mi * li, .0025 * Math.sin(S.fr * 4.1 + 1) * mi * li, 0); } S.ho += (.2 * mi + .02 * al + b * .03 * mi) * li * (ti ? .4 : 1); if (mi > .3 && !(act && MANO_I[S.k])) { const a = tramo(mi, .3, .9) * .25; N[84] = lerp(N[84], 1, a); N[85] = lerp(N[85], 1, a); } }
  if (n[83] < .5 && !REPC.piso && !(act && MANO_I[S.k])) { /* la izquierda que cuelga no sigue al arma */ const P = _rpv[0].set(n[79], n[80], n[81]).multiplyScalar(1 / U17).applyQuaternion(_rpq[2].set(n[60], n[61], n[62], n[63])); P.x += n[67] - N[67]; P.y += n[68] - N[68]; P.z += n[69] - N[69]; P.applyQuaternion(_rpq[2].set(N[60], N[61], N[62], N[63]).invert()).multiplyScalar(U17); if (!(act && S.k === 'charla' && S.L > 0)) { N[79] = P.x; N[80] = P.y; N[81] = P.z; for (let i = 32; i < 36; i++) N[i] = n[i]; } }
  if (REPC.piso) { /* la culata está apoyada: el cuerpo se mueve y el arma no */ N[67] -= N[64] - n[64]; N[68] -= N[65] - n[65]; }
  return N;
}; }
/* boca arriba: la culata está en el piso */
const repPiso = (n, e) => 2 * (n[60] * n[63] - n[61] * n[62]) > .75 && Math.abs(e.asY || 0) > 1e-4;
/* ---------- hombros: suben sin que las manos se muevan (S.ho los dos, S.hR y S.hL cada uno, en radianes) */
{ const p0 = anatomia; anatomia = function (e, dt) { const S = e.repo; if (S && REPOSO.on && !e.toma && !e.muerto && (S.ho > .01 || S.hR > .01 || S.hL > .01) && !(e.lej > repLejos())) encoge(e, S.ho + S.hR, S.ho + S.hL); p0(e, dt); }; }
function encoge(e, aR, aL) {
  const H = e.g.H, L = H.L; for (let i = 0; i < 2; i++) { const k = i ? 'L' : 'R', a = Math.min(.42, i ? aL : aR), l = L[k]; if (a < .01) continue; const qc = _rpq[0].copy(GQ.ch), C = H['c' + k].quaternion, S = _rpv[0].copy(l.s).applyQuaternion(C), A = _rpq[1].copy(C).multiply(H['a' + k].quaternion), B = _rpq[2].copy(A).multiply(H['e' + k].quaternion), M = _rpq[3].copy(B).multiply(H['m' + k].quaternion), E = _rpv[1].set(0, -l.lA, 0).applyQuaternion(A).add(S), W = _rpv[2].set(0, -l.lB, 0).applyQuaternion(B).add(E), po = _rpv[3].copy(E).multiplyScalar(2).sub(S).sub(W); /* todo en el marco del pecho */
    C.premultiply(_rpq[4].setFromAxisAngle(_rpv[4].set(0, 0, 1), i ? a : -a)); S.copy(l.s).applyQuaternion(C); if (po.lengthSq() < 9e-4) po.set(0, -.2, -1); const u0 = _rpv[5].set(0, -1, 0).applyQuaternion(A), v0 = _rpv[6].set(0, -1, 0).applyQuaternion(B); dosHuesos(S, W, l.lA, l.lB, po, qc, _rpq[4], 0); const u1 = _rpv[4].set(0, -1, 0).applyQuaternion(qc), v1 = _rpv[7].set(0, -1, 0).applyQuaternion(_rpq[4]);
    A.premultiply(qc.setFromUnitVectors(u0, u1)); B.premultiply(qc.setFromUnitVectors(v0, v1)); H['a' + k].quaternion.copy(qc.copy(C).invert()).multiply(A); H['e' + k].quaternion.copy(qc.copy(A).invert()).multiply(B); H['m' + k].quaternion.copy(qc.copy(B).invert()).multiply(M); }
}
/* ---------- la planta apoya de verdad: los clips de parado traían los dos pies 2 a 4 cm en el aire */
{ const p0 = plantaPie; plantaPie = function (e, i, P, qf, dt) { p0(e, i, P, qf, dt); if (!REPOSO.on || !e.nS) return; const f = e.pieF[i], S = e.repo, su = suelaDe(P, qf); if (f.k >= 1 && !(S && S.pie === i + 1)) { const m = S && S.tie ? cl(su - .045, 0, .12) : su * (1 - tramo(su, .06, .09)); f.as = (f.as || 0) + (Math.max(0, m) - (f.as || 0)) * (1 - Math.exp(-dt * 12)); } P.y -= Math.min((f.as || 0) * (1 - tramo(e.mvS || 0, .02, .35)) * (f.k < 1 ? 1 - Math.sin(Math.pow(f.k, .75) * PI) : 1), Math.max(0, su)); /* el pie que da el pasito va por el aire, no rasando */ if (i) { const o = e.pieF[0].as || 0, m = S && S.tie ? 0 : cl((e.piB || 0) + (e.piO || 0), 0, .09); /* lo que a la pierna más corta le falta para llegar */ e.piB = (e.piB || 0) + (m - (e.piB || 0)) * (1 - Math.exp(-dt * 8)); e.piO = -9; } }; }
/* ---------- la rodilla no entra en el piso: gira la pierna sobre la línea cadera–tobillo hasta que la rótula queda a 7 cm (escondido tras algo bajo entraba 10) */
{ const p0 = poloFirme; poloFirme = function (e, i, S, X, po, qc, dt) {
  p0(e, i, S, X, po, qc, dt); if (i < 2 || !REPOSO.on) return; if (e.nS) { const l = e.g.H.L[i > 2 ? 'L' : 'R']; e.piO = Math.max(e.piO === undefined ? -9 : e.piO, X.distanceTo(S) - l.c - l.d + .012); } if (S.y > .75 || e.lej > REPOSO.lejos) return; const l = e.g.H.L[i > 2 ? 'L' : 'R'], u = _rpv[0].copy(X).sub(S); let d = u.length(); if (d < .05) return; u.divideScalar(d); d = Math.min(d, l.c + l.d - .003); const co = cl((l.c * l.c + d * d - l.d * l.d) / (2 * l.c * d), -1, 1), r = l.c * Math.sqrt(1 - co * co), y0 = S.y + u.y * l.c * co, U = _rpv[1].set(-u.y * u.x, 1 - u.y * u.y, -u.y * u.z), h = U.length(); if (r < .03 || h < .15) return; U.divideScalar(h);
  const w = _rpv[2].copy(po).addScaledVector(u, -po.dot(u)); if (w.lengthSq() < 1e-6) return; w.normalize(); const k = Math.min(.98, (.078 + (i > 2 ? e.dL : e.dR) - y0) / (r * h)), s = w.dot(U); if (s >= k) return; const t = w.addScaledVector(U, -s).length(); if (t < 1e-3) w.set(i > 2 ? 1 : -1, 0, 0).addScaledVector(u, -u.x * (i > 2 ? 1 : -1)); w.normalize(); po.copy(w).multiplyScalar(Math.sqrt(Math.max(0, 1 - k * k))).addScaledVector(U, k);
}; }
/* ---------- sin arma: el que está parado cambia de postura cada tanto, y con tiros se agacha, se encoge y se cubre la cabeza */
const _dsQ = nQ(NB), _dsH = new T.Vector3();
function muestraParado(e, c, t, dt) {
  if (!REPOSO.on || e.lej > repLejos()) { muestra(c, t / c.d + e.id * .37, SA, HA); return; } const D = e.dsc || (e.dsc = { a: c, b: null, k: 1 }); if (D.a !== c) { D.b = D.a; D.a = c; D.k = 0; } D.k = Math.min(1, D.k + dt / 1.1); muestra(c, t / c.d + e.id * .37, SA, HA); if (D.k < 1 && D.b) { const k = 1 - tramo(D.k, 0, 1); muestra(D.b, t / D.b.d + e.id * .37, _dsQ, _dsH); mezcla(SA, _dsQ, k); HA.lerp(_dsH, k); }
}
/* lista de posturas de parado: e.q0 manda; si no, cambia sola */
function paradoDe(e, L) { if (!REPOSO.on || e.quietoYa) return deId(L, e); const S = e.repo || (e.repo = repNuevo(e)); if (S.pd === undefined) { S.pd = 0; S.pt = RELOJ + lerp(8, 34, repAzar(S)); } if (RELOJ > S.pt) { S.pt = RELOJ + lerp(16, 38, repAzar(S)); S.pd += 1 + (repAzar(S) * (L.length - 1) | 0); } return deId(L, e, S.pd); }
{ const p0 = pesoTronco; pesoTronco = function (e, dt, v, ap, mo, tu) {
  p0(e, dt, v, ap, mo, tu); if (e.piB > .001) { /* y la cadera baja lo mismo: si no, la pierna no alcanzaba el piso */ e.g.H.pel.position.y -= e.piB * (1 - (e.mvS || 0)); if (e.mvS > .5) e.piB = 0; } if (!REPOSO.on || e.nS && e.arma3 && !e.sinArma && !e.colgada || dt <= 0 || e.lej > repLejos()) return; if (mo && mo !== 'quieto' && mo !== 'manos' && mo !== 'radio') { if (e.repo) e.repo.ho = 0; return; }
  if (!e.repo && !(e.sup > .05)) return; const S = e.repo || (e.repo = repNuevo(e)), g = Math.min(dt, .1); repAnimo(e, S, g); S.ho = S.hR = S.hL = S.pie = 0; const q = S.mi * (1 - tramo(v, .6, 2.4)); if (q < .01) { if (e.manT === manosMiedo && !(S.mz > .01)) { e.manT = null; e.codo = S.cod0; } return; } S.fr += g * lerp(1.5, 8.2, S.mi); const b = Math.sin(S.fr);
  GQ.ch.premultiply(_rpq[1].setFromEuler(_rpe.set(.34 * q + b * .025 * q, 0, 0))); GQ.b.premultiply(_rpq[1].setFromEuler(_rpe.set(.12 * q, 0, 0))); e.g.H.pel.position.y -= .15 * q * (1 - (e.agS || 0)); e.g.H.pel.position.z -= .05 * q; S.ho = .24 * q + .03 * b * q;
  if (!mo && !e.manT && q > .5 && v < .4 && !e.arma3) { S.cod0 = e.codo; S.mz = 0; e.manT = manosMiedo; e.codo = null; }
}; }
/* las dos manos a la cabeza; al aflojar bajan solas */
function manosMiedo(e, dt, nR, nL, qR, qL) {
  const S = e.repo, qc = GQ.ch, C = _V.c, q = S.mi > .4 && e.vf < .5 && !e.modo ? 1 : 0; S.mz += cl(q - S.mz, -dt * 1.6, dt * 3.2); const k = S.mz * S.mz * (3 - 2 * S.mz), t = Math.sin(S.fr * 2.7) * .003; for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1, P = i ? nL : nR; P.set(sg * .235, -.475, .05).lerp(_rpv[0].set(sg * .28, -.05, .3), Math.min(1, k * 2)).lerp(_rpv[0].set(sg * .115, .4 + t, .075 + (i ? .02 : 0)), Math.max(0, k * 2 - 1)).applyQuaternion(qc).add(C); manoHacia(i ? qL : qR, _rpv[1].set(-sg * .5, .8, -.35).lerp(_rpv[2].set(0, -1, .1), 1 - k), _rpv[3].set(-sg, -.25, -.2), i); (i ? qL : qR).premultiply(qc); } DED.R = DED.L = lerp(.35, .3, k); if (!q && S.mz <= 0) e.manT = null; return k > .35 ? 3 : 0;
}
