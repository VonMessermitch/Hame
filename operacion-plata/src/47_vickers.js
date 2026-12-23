/* VICKERS .303 · pesada del bando paraguayo. El arma sale de «Vicker's Machine gun (ww1)» de Janovich (CC BY 4.0, tools/ametralladora.cjs);
   trípode, cuna, cinta de lona y cajones van por código. Mismo armado que mg08: g0 es lo que gira con el tirador, a 1,15 m del piso */
'use strict';
function hacerVickers() {
  const g = modelo('vickers_mg'), c = g.p.g0, L = [], F = [], VD = 0x4a5038, NE = 0x24272a, LO = 0xb8ab84, LA = 0xa88844;
  /* tubo entre dos puntos */ const Y = new T.Vector3(0, 1, 0), tubo = (S, a, b, r, col, r2) => { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), l = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(Y, d.normalize())); A.addScaledVector(d, l / 2); S.push([gC, col, A.x, A.y, A.z, e.x, e.y, e.z, r * 2, l, (r2 || r) * 2]); };
  /* trípode Mark IV: cabezal, dos patas adelante, una atrás, zapatas y collares */
  F.push([gC, VD, 0, 1.0, 0, 0, 0, 0, .13, .1, .13], [gC, NE, 0, 1.06, 0, 0, 0, 0, .1, .04, .1], [gC, VD, 0, .93, 0, 0, 0, 0, .1, .06, .1]);
  for (const [x, z] of [[-.42, .5], [.42, .5], [0, -.62]]) { const u = (k) => [x * k, .97 * (1 - k) + .03, z * k]; tubo(F, u(.06), u(.62), .024, VD); tubo(F, u(.56), u(.99), .017, NE); tubo(F, u(.55), u(.6), .031, NE); tubo(F, u(.05), u(.13), .036, NE); F.push([gC, NE, x, .012, z, 0, 0, 0, .13, .024, .13], [gB, NE, x * 1.03, .05, z * 1.03, .5, Math.atan2(x, z), 0, .03, .1, .02]); }
  /* cajones de cinta y lata de agua junto a las patas */
  const cajon = (S, x, y, z, ry) => { const s = Math.sin(ry), k = Math.cos(ry); S.push([gB, 0x5a5c3e, x, y + .115, z, 0, ry, 0, .13, .23, .38], [gB, 0x43452e, x, y + .235, z, 0, ry, 0, .14, .018, .39], [gT, NE, x, y + .25, z, 0, ry + HP, 0, .1, .07, .1]); for (const q of [-.12, .12]) S.push([gB, NE, x + s * q, y + .12, z + k * q, 0, ry, 0, .136, .235, .018]); };
  cajon(F, -.62, 0, .86, .3); cajon(F, -.82, 0, .92, .1); F.push([gC, 0x4c5236, .5, .15, .12, 0, 0, 0, .23, .3, .23], [gC, 0x3a3e2a, .5, .305, .12, 0, 0, 0, .24, .02, .24], [gC, NE, .56, .33, .12, 0, 0, 0, .04, .05, .04], [gT, NE, .5, .34, .12, 0, .6, 0, .13, .1, .13]);
  g.add(meshU(F));
  /* cuna, arco y tornillo de elevación, que acompañan al arma */
  L.push([gB, VD, 0, -.05, .02, 0, 0, 0, .07, .07, .2], [gC, NE, 0, -.01, 0, 0, 0, HP, .035, .13, .035], [gB, NE, -.045, -.02, 0, 0, 0, 0, .014, .1, .07], [gB, NE, .045, -.02, 0, 0, 0, 0, .014, .1, .07]); tubo(L, [0, -.1, -.03], [0, .02, -.13], .013, NE); tubo(L, [0, -.12, 0], [0, -.06, -.14], .016, VD); L.push([gC, LA, 0, -.055, -.115, HP, 0, 0, .075, .014, .075]);
  /* cajón en uso, en su soporte del lado de la alimentación (derecha del tirador), y la cinta que sube */
  L.push([gB, NE, -.13, -.09, .16, 0, 0, 0, .24, .02, .05]); { const S = []; cajon(S, 0, 0, 0, 0); for (const q of S.slice(0, 1).concat(S.slice(3))) { q[2] -= .25; q[3] -= .325; q[4] += .16; L.push(q); } L.push([gB, 0x43452e, -.335, -.115, .16, 0, 0, 1.15, .13, .014, .39], [gB, 0x1a1a14, -.25, -.094, .16, 0, 0, 0, .11, .004, .35]); }
  const cinta = (P) => { for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy), an = Math.atan2(dy, dx), n = Math.max(1, Math.round(l / .022)); L.push([gB, LO, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .16, 0, 0, an, l * 1.08, .005, .05]); for (let j = 0; j < n; j++) { const k = (j + .5) / n; L.push([gC6, LA, a[0] + dx * k - Math.sin(an) * .006, a[1] + dy * k + Math.cos(an) * .006, .163, HP, 0, 0, .012, .062, .012], [gC6, 0x9a6038, a[0] + dx * k - Math.sin(an) * .006, a[1] + dy * k + Math.cos(an) * .006, .204, HP, 0, 0, .008, .024, .008]); } } };
  cinta([[-.25, -.1], [-.262, -.03], [-.25, .035], [-.2, .085], [-.13, .1], [-.045, .1]]);
  /* tramo ya gastado que cae a la izquierda, sin cartuchos */ [[.03, .098, .1, .085], [.1, .085, .135, .03], [.135, .03, .14, -.08], [.14, -.08, .125, -.17]].forEach(([a, b, x, y]) => L.push([gB, LO, (a + x) / 2, (b + y) / 2, .16, 0, 0, Math.atan2(y - b, x - a), hyp(x - a, y - b) * 1.06, .005, .05]));
  c.add(meshU(L)); return g;
}
/* MAXIM · pesada de argentinos y chilenos: «Low-poly MG-08 (Maxim)» de D_U (CC BY 4.0). Arma y trípode son del autor; la tarima, el cajón y la cinta van por código.
   El trípode es bajo: apoya en una tarima de tablas para que el arma quede a 1,15 m, a la altura del parapeto */
function hacerMaxim() {
  const g = new T.Group(), c = new T.Group(), M = modeloL('j_maxim'), P = modeloL('j_maxim_pie'), L = [], F = [], MA = 0x7a6244, MB = 0x68523a, H = 1.15 - .6; c.position.y = 1.15; M.position.z = -.14; P.position.set(0, 1.15, .14); c.add(M); g.add(c, P); g.p = { g0: c, raiz: g };
  for (let i = 0; i < 7; i++) F.push([gB, i % 2 ? MA : MB, 0, H - .025, -.42 + i * .235, 0, (i % 3 - 1) * .012, 0, 1.14, .05, .225]); for (const s of [-1, 1]) { F.push([gB, MB, s * .46, H - .1, .28, 0, 0, 0, .08, .1, 1.62]); for (const z of [-.42, .98]) F.push([gB, MB, s * .46, H / 2 - .05, z, 0, 0, 0, .1, H, .1]); F.push([gB, MA, s * .47, H / 2, .28, .32, 0, 0, .03, .08, 1.46]); }
  /* cajón abierto a la derecha del tirador y cinta que sube hasta la recámara */ L.push([gB, 0x5a5c3e, -.3, -.24, -.12, 0, 0, 0, .12, .2, .34], [gB, 0x24272a, -.3, -.136, -.12, 0, 0, 0, .1, .006, .3]); const Q = [[-.3, -.14], [-.29, -.06], [-.24, -.01], [-.16, .012], [-.06, .012]]; for (let i = 0; i < 4; i++) { const [a, b] = Q[i], [x, y] = Q[i + 1], l = hyp(x - a, y - b), an = Math.atan2(y - b, x - a); L.push([gB, 0xb8ab84, (a + x) / 2, (b + y) / 2, -.12, 0, 0, an, l * 1.06, .005, .05]); for (let j = 0; j < 3; j++) { const k = (j + .5) / 3; L.push([gC6, 0xa88844, a + (x - a) * k - Math.sin(an) * .007, b + (y - b) * k + Math.cos(an) * .007, -.11, HP, 0, 0, .012, .076, .012]); } }
  c.add(meshU(L)); g.add(meshU(F)); return g;
}
/* pieza de cada bando: modelo, distancia del tirador, manijas (x, y, z desde el muñón) y boca */
const PIEZA_MG = { par: hacerVickers, dis: hacerVickers, arg: hacerMaxim, chi: hacerMaxim };
const piezaMG = (uni) => { const f = PIEZA_MG[uni.split('_')[0]]; return !f ? null : f === hacerMaxim ? { vk: 1, g: hacerMaxim(), d: 1.06, man: [.055, -.01, -.75], boca: new T.Vector3(0, .005, .42) } : { vk: 1, g: hacerVickers(), d: .72, man: [.06, .052, -.275], boca: new T.Vector3(0, .063, .89) }; };
