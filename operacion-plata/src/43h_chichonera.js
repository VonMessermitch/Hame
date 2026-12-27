/* CHICHONERA · el paracaidista argentino con el casco blando de salto (tools/chichonera.py, sobre las tres fotos que aportó el dueño del proyecto), arnés de cintas blancas, pantalón abolsado
   sobre la bota, cuello abierto y manos desnudas; en el avión y colgado del velamen lleva además la reserva al vientre y el paquete dorsal. Sigue siendo FICCIÓN dentro del juego: en 1938 no había
   paracaidistas en el ejército. El armado del arnés, los herrajes y los bultos son aproximación.
   PARA.traje (43g) elige: 'chichonera' o 'casco' (casco, mochila y guantes de antes, sin cambios).
   Chichonera y arnés son UNA malla pegada al esqueleto del cuerpo, con tres detalles: 'h' ceñida al cuerpo fino, 'c' al liviano y 'l' de lejos. El pantalón y el cuello van DENTRO de la malla del cuerpo:
   toman su lámina, su barro y su tono, y no suman dibujos. Los pesos se copian de la tela que hay debajo. */
'use strict';
const CHI = { G: {}, geo: {}, R: {}, dy: { s_Cabop: .016 }, /* la cabeza del cabo está más alta */ lim: [4, 6, 9], n: [2, 3, 4], cin: .0235, /* medio ancho de la cinta (44 mm) */ gr: .0026, sep: .0034 };
const chiOn = () => paraOn() && PARA.traje === 'chichonera' && !!TEX[330];
/* recuadros de la hoja 330, en px (los mismos de HO en tools/chichonera.py) */
const CHH = { cinta: [0, 928, 1024, 64], costura: [672, 832, 128, 64], acero: [864, 704, 64, 64] }, chiU = (r, a, b) => [(r[0] + 1.5 + a * (r[2] - 3)) / 1024, 1 - (r[1] + 1.5 + b * (r[3] - 3)) / 1024];

/* ------------------------------------------------ rayos contra la malla en reposo, repartida en franjas de altura para no recorrerla entera. zona: 'saco' chaqueta y mangas, 'pierna' pantalón y botas */
function chiSup(g) {
  if (g.chiS) return g.chiS; const P = g.attributes.position, U = g.attributes.uv, I = g.index.array, W = g.attributes.skinWeight.array, Z = { saco: [], pierna: [] }, F = { saco: new Map(), pierna: new Map() };
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i], b = I[i + 1], c = I[i + 2], u = (U.getX(a) + U.getX(b) + U.getX(c)) / 3, v = -(U.getY(a) + U.getY(b) + U.getY(c)) / 3, x = (u - Math.floor(u)) * 1024, y = (v - Math.floor(v)) * 1024; if (y < 512) continue;   /* arriba: cara, manos y mangas */
    const z = x > 487 ? 'pierna' : 'saco', q = [P.getX(a), P.getY(a), P.getZ(a), P.getX(b), P.getY(b), P.getZ(b), P.getX(c), P.getY(c), P.getZ(c), a, b, c]; Z[z].push(q);
    for (let k = Math.floor(Math.min(q[1], q[4], q[7]) * 40), k1 = Math.floor(Math.max(q[1], q[4], q[7]) * 40); k <= k1; k++) { let L = F[z].get(k); if (!L) F[z].set(k, L = []); L.push(q); }
  }
  return g.chiS = { Z, F, SI: g.attributes.skinIndex.array, SW: W, k: W instanceof Uint8Array ? 1 / 255 : 1, s: { t: null } };
}
function chiRayo(S, z, o, d, primero, max) { const s = S.s; s.SI = S.SI; s.SW = S.SW; s.k = S.k; s.t = d[1] ? S.Z[z] : S.F[z].get(Math.floor(o[1] * 40)) || []; return colRayo(s, o, d, primero, max); }

/* ------------------------------------------------ obra: vértices con normal, uv, luz y pesos */
const chiObra = () => ({ P: [], N: [], U: [], C: [], SI: [], SW: [], I: [] });
function chiVert(B, p, n, uv, ao, bs) { B.P.push(p[0], p[1], p[2]); const l = hyp(n[0], n[1], n[2]) || 1; B.N.push(n[0] / l, n[1] / l, n[2] / l); B.U.push(uv[0], uv[1]); B.C.push(ao); let s = 0; for (const q of bs) s += q[1]; for (let j = 0; j < 4; j++) { const q = bs[j]; B.SI.push(q ? q[0] : 0); B.SW.push(q ? q[1] / s : 0); } return B.P.length / 3 - 1; }
const chiCruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], chiUno = (a) => { const l = hyp(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, chiMas = (p, a, k) => [p[0] + a[0] * k, p[1] + a[1] * k, p[2] + a[2] * k], chiRes = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], chiPor = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/* recorrido de una cinta: rayos → puntos sobre la tela, tensados entre salientes; cada punto guarda normal, tangente, costado y pesos */
function chiPista(S, rayos, max, sep) {
  const H = rayos.map((r) => chiRayo(S, 'saco', r[0], r[1], 0, r[2] || max)).filter(Boolean), n = H.length; if (n < 3) return null; for (const h of H) { h.q = colSale(h, sep); h.n0 = h.n; }
  for (let v = 0; v < 3; v++) { const N = H.map((h, i) => { const a = H[Math.max(0, i - 1)].n, b = H[Math.min(n - 1, i + 1)].n; return chiUno([a[0] + 2 * h.n[0] + b[0], a[1] + 2 * h.n[1] + b[1], a[2] + 2 * h.n[2] + b[2]]); }); H.forEach((h, i) => { h.n = N[i]; }); }
  /* la cinta no copia los huecos: si el punto quedó por detrás de la cuerda entre sus vecinos, sale hasta 14 mm */ for (let v = 0; v < 6; v++) for (let i = 1; i < n - 1; i++) { const a = H[i - 1].q, b = H[i + 1].q, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], f = chiPor(chiRes(m, H[i].q), H[i].n); if (f > 0) { const k = Math.min(f, .014 - (H[i].al || 0)); if (k > 0) { H[i].al = (H[i].al || 0) + k; H[i].q = chiMas(H[i].q, H[i].n, k); } } }
  let s = 0; H.forEach((h, i) => { if (i) s += hyp(...chiRes(h.q, H[i - 1].q)); h.s = s; h.t = chiUno(chiRes(H[Math.min(n - 1, i + 1)].q, H[Math.max(0, i - 1)].q)); h.l = chiUno(chiCruz(h.n, h.t)); h.n = chiUno(chiCruz(h.t, h.l)); });
  return H;
}
/* cinta: de cerca, con canto; cada orilla se apoya en su propio pedazo de tela */
function chiCinta(B, S, H, an, cerca, o) {
  if (!H) return; o = o || {}; const K = cerca ? [[-1, -1, 0], [-1, 1, .06], [1, 1, .94], [1, -1, 1]] : [[-1, 1, .04], [1, 1, .96]], m = K.length, v0 = B.P.length / 3, orilla = (h, k) => { if (o.duro) return null; const p = chiMas(h.q, h.l, an * k), r = chiRayo(S, 'saco', chiMas(p, h.n, -.05), h.n, 0, .1); return r ? { e: cl(chiPor(chiRes(r.p, h.q), h.n) + (o.sep || CHI.sep), -.012, .02), b: r.b } : null; }, alto = (r) => r ? r.e : 0;
  const O = H.map((h) => [orilla(h, -1), orilla(h, 1)]);
  const E = H.map((h, i) => { const a = O[Math.max(0, i - 1)], b = O[Math.min(H.length - 1, i + 1)], v = [0, 1].map((j) => { const y = alto(O[i][j]); return Math.max(y, (alto(a[j]) + 2 * y + alto(b[j])) / 4); }), f = -(v[0] + v[1]) / 2; return f > 0 ? [v[0] + f, v[1] + f] : v; });
  /* donde la tela sobresale entre dos filas, suben las dos */ if (!o.duro) for (let i = 0; i < H.length - 1; i++) { const a = H[i], b = H[i + 1], n = chiUno(chiMas(a.n, b.n, 1)); let f = 0; for (const k of [-.6, 0, .6]) { const pa = chiMas(chiMas(a.q, a.l, an * k), a.n, lerp(E[i][0], E[i][1], (k + 1) / 2)), pb = chiMas(chiMas(b.q, b.l, an * k), b.n, lerp(E[i + 1][0], E[i + 1][1], (k + 1) / 2)), m = chiMas(pa, chiRes(pb, pa), .5), r = chiRayo(S, 'saco', chiMas(m, n, -.05), n, 0, .08); if (r) f = Math.max(f, chiPor(chiRes(r.p, m), n) + (o.sep || CHI.sep) * .8); } if (f > 0) { f = Math.min(f, .012); for (const e of [E[i], E[i + 1]]) { e[0] += f; e[1] += f; } } }
  H.forEach((h, i) => { for (const [k, up, v] of K) { const j = k < 0 ? 0 : 1, e = E[i][j], p = chiMas(chiMas(h.q, h.l, an * k), h.n, e + (o.sube || 0) + (up > 0 ? CHI.gr : -.004)); chiVert(B, p, chiMas(up > 0 ? h.n : [0, 0, 0], h.l, k * (up > 0 ? .3 : 1)), chiU(CHH.cinta, ((o.u || 0) + h.s * 1.35) % 1, v), up > 0 ? 1 : .55, O[i][j] ? O[i][j].b : h.b); } });   /* cada orilla con los pesos de SU tela: así acompaña el faldón al caminar */
  /* la hoja da la vuelta cada 74 cm: en el salto se repite la fila */
  for (let i = 0; i < H.length - 1; i++) { const u0 = ((o.u || 0) + H[i].s * 1.35) % 1, u1 = ((o.u || 0) + H[i + 1].s * 1.35) % 1; let f = v0 + (i + 1) * m; if (u1 < u0) { f = B.P.length / 3; for (let j = 0; j < m; j++) { const q = v0 + (i + 1) * m + j; for (const [k, c] of [['P', 3], ['N', 3], ['U', 2], ['C', 1], ['SI', 4], ['SW', 4]]) for (let z = 0; z < c; z++) B[k].push(B[k][q * c + z]); B.U[B.U.length - 2] = chiU(CHH.cinta, 1, 0)[0]; } } for (let j = 0; j < m - 1; j++) { const a = v0 + i * m + j, c = f + j; B.I.push(a, c, a + 1, a + 1, c, c + 1); } }
}
/* punto a s metros del comienzo */
const chiEn = (H, s) => { let i = 0; while (i < H.length - 2 && H[i + 1].s < s) i++; const a = H[i], b = H[i + 1], u = cl((s - a.s) / (b.s - a.s || 1), 0, 1), m = (k) => [lerp(a[k][0], b[k][0], u), lerp(a[k][1], b[k][1], u), lerp(a[k][2], b[k][2], u)]; return { q: m('q'), n: chiUno(m('n')), t: chiUno(m('t')), l: chiUno(m('l')), b: u < .5 ? a.b : b.b }; };
/* chapa plana (parche cosido) y marco de hebilla con travesaño, apoyados en un punto de la cinta */
function chiChapa(B, h, w, a, alto, r) { const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => chiVert(B, chiMas(chiMas(chiMas(h.q, h.t, x * w), h.l, y * a), h.n, alto), h.n, chiU(r, (x + 1) / 2, (y + 1) / 2), 1, h.b)); B.I.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
function chiMarco(B, h, w, a, g, alto, medio) {
  const X = [[-1, -1], [1, -1], [1, 1], [-1, 1]], b = [[-1, 0], [0, .0022], [1, 0]], V = X.map(([x, y]) => b.map(([k, z], j) => chiVert(B, chiMas(chiMas(chiMas(h.q, h.t, x * (w + k * g)), h.l, y * (a + k * g)), h.n, alto + z), chiMas(chiMas(chiMas([0, 0, 0], h.t, x * k), h.l, y * k), h.n, j === 1 ? 1 : .35), chiU(CHH.acero, .5 + x * .3, .5 + y * .3 + k * .1), 1, h.b)));
  for (let i = 0; i < 4; i++) { const p = V[i], q = V[(i + 1) % 4]; for (let j = 0; j < 2; j++) B.I.push(p[j], p[j + 1], q[j], q[j], p[j + 1], q[j + 1]); }
  if (medio) { const z = [[-g, 0], [0, .0024], [g, 0]].map(([d, e], j) => [-1, 1].map((y) => chiVert(B, chiMas(chiMas(chiMas(h.q, h.t, d), h.l, y * a), h.n, alto + e), chiMas(h.n, h.t, (j - 1) * .9), chiU(CHH.acero, .5 + y * .4, .3 + j * .2), .95, h.b))); for (let j = 0; j < 2; j++) B.I.push(z[j][0], z[j + 1][0], z[j][1], z[j][1], z[j + 1][0], z[j + 1][1]); }
}
/* caja de cierre del pecho: disco torneado con aro, tapa y tetón */
function chiDisco(B, h, r, cerca) {
  const F = cerca ? [[1, -.004, 1, .2], [1, .006, 1, .3], [.93, .0085, .3, 1], [.74, .0085, -.4, 1], [.70, .0068, -.2, 1], [.34, .0070, .5, 1], [.30, .0105, 1, .6], [.22, .0115, .2, 1], [0, .0115, 0, 1]] : [[1, -.002, 1, .3], [.95, .008, .3, 1], [0, .0085, 0, 1]], n = cerca ? 20 : 8, v0 = B.P.length / 3;
  for (const [k, z, c, e] of F) for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, x = Math.cos(a), y = Math.sin(a); chiVert(B, chiMas(chiMas(chiMas(h.q, h.t, x * r * k), h.l, y * r * k), h.n, z), chiMas(chiMas(chiMas([0, 0, 0], h.t, x * c), h.l, y * c), h.n, e), chiU(CHH.acero, .5 + x * k * .46, .5 + y * k * .46), k > .69 && k < .75 ? .6 : 1, h.b); }
  for (let j = 0; j < F.length - 1; j++) for (let i = 0; i < n; i++) { const a = v0 + j * (n + 1) + i, b = a + n + 1; B.I.push(a, a + 1, b, b, a + 1, b + 1); }
}
/* arnés: dos tirantes que bajan del hombro a la cadera, cruz del pecho con la caja de cierre, cruz de la espalda, cincha de cintura por atrás y perneras en V por la entrepierna */
function chiArnes(B, S, cerca, fino) {
  const an = CHI.cin, paso = fino ? 1 : cerca ? 1.5 : .8, sep = fino ? CHI.sep : cerca ? .0062 : .009, /* la malla liviana tiene facetas grandes: la cinta va más despegada */ T_ = (n, f) => colTramo(Math.max(3, Math.round(n * paso)), f), ho = (y, x, g) => [[x * .35, y, -.01], [Math.sin(g), 0, Math.cos(g)]];
  const C = chiPista(S, T_(10, (u) => [[lerp(-.05, .05, u), 1.222, -.01], [0, 0, 1]]), .3, sep);
  for (const s of [-1, 1]) {
    /* tirante: adelante, por arriba del hombro y atrás hasta la cruz */
    const gy = (y) => lerp(.98, .30, tramo(y, 1.02, 1.42)) * s;
    const A = chiPista(S, [...T_(13, (u) => { const y = lerp(1.03, 1.37, u); return ho(y, lerp(.10, .14, u) * s, gy(y)); }), ...T_(15, (u) => { const a = lerp(.12, PI - .1, u); return [[lerp(.124, .118, u) * s, 1.40, -.01], [0, Math.sin(a), Math.cos(a)], .235]; }), ...T_(9, (u) => { const y = lerp(1.37, 1.16, u); return [[lerp(.112, -.02, u) * s, y, -.01], [0, 0, -1]]; })], .3, sep + .0008 * (s + 1));
    chiCinta(B, S, A, an, cerca, { sep, u: s > 0 ? .3 : 0 });
    /* de la cruz de la espalda a la cadera contraria, y la cincha que cierra la cintura por atrás */
    chiCinta(B, S, chiPista(S, T_(9, (u) => { const y = lerp(1.18, 1.035, u), g = lerp(PI, PI - 1.15, u) * s; return [[lerp(.02, .05, u) * s, y, -.01], [Math.sin(g), 0, Math.cos(g)]]; }), .3, sep), an, cerca, { sep, u: .55 });
    chiCinta(B, S, chiPista(S, T_(10, (u) => { const g = lerp(.92, PI + .06, u) * s; return [[0, lerp(1.045, 1.075, u), -.01], [Math.sin(g), 0, Math.cos(g)]]; }), .3, sep + .0022), an, cerca, { sep, u: .2 });
    /* cruz del pecho: del tirante a la caja y de la caja a la cintura */
    const X1 = chiPista(S, T_(8, (u) => ho(lerp(1.375, 1.232, u), 0, lerp(.60, .10, u) * s)), .3, sep + .003), X2 = chiPista(S, T_(9, (u) => ho(lerp(1.21, 1.085, u), 0, lerp(.12, .98, tramo(u, 0, 1) * .4 + u * .6) * s)), .3, sep + .003);
    chiCinta(B, S, X1, an * .92, cerca, { sep, u: .1 }); chiCinta(B, S, X2, an * .92, cerca, { sep, u: .7 });
    /* pernera: de la cadera al tiro por encima del faldón, y sube por la nalga */
    const P1 = chiPista(S, T_(11, (u) => { const y = lerp(1.045, .800, u), g = lerp(1.02, .10, Math.pow(u, .85)) * s; return [[lerp(0, .012, u) * s, y, -.01], [Math.sin(g), 0, Math.cos(g)]]; }), .32, sep + .001), P2 = chiPista(S, T_(11, (u) => { const y = lerp(.800, 1.045, u), g = PI * s - lerp(.14, 1.35, Math.pow(u, 1.15)) * s; return [[lerp(.012, 0, u) * s, y, -.01], [Math.sin(g), 0, Math.cos(g)]]; }), .32, sep + .001);
    if (P1 && P2) { /* tramo que pasa entre las piernas, debajo del faldón: cuelga de la cadera */ const a = P1[P1.length - 1], b = P2[0], ig = [[IH.ig, 1]], M = colTramo(cerca ? 9 : 4, (u) => { const k = Math.sin(u * PI), c = (1 - Math.cos(u * PI)) / 2; return { q: [lerp(a.q[0], b.q[0], c), lerp(a.q[1], b.q[1], c) + .055 * Math.pow(k, .7), lerp(a.q[2], b.q[2], c)], l: chiUno([lerp(a.l[0], b.l[0], c), lerp(a.l[1], b.l[1], c), lerp(a.l[2], b.l[2], c)]), b: u < .1 ? a.b : u > .9 ? b.b : ig }; }); let d = 0; M.forEach((h, i) => { if (i) d += hyp(...chiRes(h.q, M[i - 1].q)); h.s = d; h.t = chiUno(chiRes(M[Math.min(M.length - 1, i + 1)].q, M[Math.max(0, i - 1)].q)); h.n = chiUno(chiCruz(h.t, h.l)); }); M[0].n = a.n; M[M.length - 1].n = b.n; chiCinta(B, S, P1, an, cerca, { sep, u: .05 }); chiCinta(B, S, M, an, cerca, { sep, duro: 1, u: .4 }); chiCinta(B, S, P2, an, cerca, { sep, u: .6 }); }
    if (!cerca) continue;
    /* herrajes: regulador del tirante, hebillas de la cruz, anilla de la cadera; y parches cosidos en las uniones */
    if (A) { const l = A[A.length - 1].s, h = chiEn(A, l * .30); chiMarco(B, h, .0135, an + .003, .0036, CHI.gr + .0012, 1); chiChapa(B, chiEn(A, l * .30 + .058), .030, an * .8, CHI.gr + .0007, CHH.costura); chiChapa(B, chiEn(A, .020), .024, an * .86, CHI.gr + .0009, CHH.costura); }
    if (X2) { const l = X2[X2.length - 1].s; chiMarco(B, chiEn(X2, l * .44), .0125, an * .92 + .003, .0034, CHI.gr + .0012, 1); chiMarco(B, chiEn(X2, l * .72), .0095, an * .92 + .003, .0032, CHI.gr + .0012, 0); }
    if (X1) chiChapa(B, chiEn(X1, X1[X1.length - 1].s * .30), .024, an * .78, CHI.gr + .0007, CHH.costura);
    if (P1) { chiMarco(B, chiEn(P1, P1[P1.length - 1].s * .16), .015, an + .003, .0036, CHI.gr + .0012, 1); }
  }
  /* cruz de la espalda: parche de cuero cosido sobre las dos cintas; caja del pecho */
  const D = chiPista(S, T_(6, (u) => [[lerp(-.03, .03, u), 1.178, -.01], [0, 0, -1]]), .3, sep); if (D) chiChapa(B, Object.assign(chiEn(D, D[D.length - 1].s / 2), {}), .036, .030, CHI.gr * 2 + .0028, CHH.costura);
  if (C) { const h = chiEn(C, C[C.length - 1].s / 2); h.q = chiMas(h.q, h.n, .0062); chiDisco(B, h, .034, cerca); }
}
/* la chichonera horneada entra en la obra: todo a la cabeza, y el barbijo acompaña a la mandíbula */
function chiCasco(B, cerca, n) {
  const g = geoDe(CAB[cerca ? 'm_chichonera' : 'm_chichonera3'].p[0].m[0]), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, v0 = B.P.length / 3, dy = CHI.dy[n] || 0;
  for (let i = 0; i < P.count; i++) { const w = C.getZ(i) / 255; chiVert(B, [P.getX(i), P.getY(i) + dy, P.getZ(i)], [N.getX(i), N.getY(i), N.getZ(i)], [U.getX(i), U.getY(i)], C.getX(i) / 255, w > .01 ? [[IH.hd, 1 - w], [IH.mn, w]] : [[IH.hd, 1]]); } for (const i of g.index.array) B.I.push(i + v0);
}
function chiGeo(B) { const g = new T.BufferGeometry(), f = (k, A, s) => g.setAttribute(k, new T.BufferAttribute(A, s)), c = new Float32Array(B.C.length * 3); B.C.forEach((v, i) => { c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v; }); f('position', new Float32Array(B.P), 3); f('normal', new Float32Array(B.N), 3); f('uv', new Float32Array(B.U), 2); f('color', c, 3); f('skinIndex', new Uint16Array(B.SI), 4); f('skinWeight', new Float32Array(B.SW), 4); g.setIndex(B.I); g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.9); return g; }
/* modo: h cuerpo fino, c cerca sobre el liviano, l lejos */
function chiArma(n, modo, tela) { const K = n + modo; if (CHI.geo[K]) return CHI.geo[K]; const t = performance.now(), B = chiObra(), ce = modo !== 'l'; chiCasco(B, ce, n); chiArnes(B, chiSup(tela), ce, modo === 'h'); const g = CHI.geo[K] = chiGeo(B); CHI.ms = (CHI.ms || 0) + performance.now() - t; return g; }

/* ------------------------------------------------ la ropa: pantalón abolsado y cuello abierto, sumados a la malla del cuerpo */
/* alto, cuánto sale de la tela, cuánto pesan los pliegues */
const CHPA = [[.700, -.004, 0], [.668, .005, .2], [.620, .011, .5], [.565, .015, .8], [.510, .019, 1], [.455, .028, 1], [.405, .040, 1.1], [.360, .047, 1.2], [.320, .050, 1.2], [.288, .043, 1.3], [.264, .028, 1.3], [.246, .013, .9], [.234, .0075, .3], [.214, .0065, .2], [.211, -.002, 0]];
function chiPantalon(B, S, J, cerca) {
  const F = cerca ? CHPA : CHPA.filter((q, i) => i % 2 === 0), n = cerca ? 26 : 11, m = F.length;
  for (const k of ['L', 'R']) {
    const sg = k === 'L' ? 1 : -1, hp = J['HP' + k], ro = J['RO' + k], to = J['TO' + k], a0 = (k === 'L' ? 297 : 75) * PI / 180, V = [], v0 = B.P.length / 3;
    const eje = (y) => y > ro[1] ? [lerp(ro[0], hp[0], (y - ro[1]) / (hp[1] - ro[1])), y, -.01] : [lerp(ro[0], to[0], (ro[1] - y) / (ro[1] - to[1])), y, lerp(ro[2] || 0, ZTB, (ro[1] - y) / (ro[1] - to[1]))];
    F.forEach(([y, sale, pl], j) => { const c = eje(y), fila = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * 2 * PI, h = chiRayo(S, 'pierna', c, [Math.sin(a), 0, Math.cos(a)], 1, .2); fila.push(h ? { r: hyp(h.p[0] - c[0], h.p[2] - c[2]), b: h.b } : null); }
      for (let i = 0; i < n; i++) if (!fila[i]) { let q = null; for (let d = 1; d < n && !q; d++) q = fila[(i + d) % n] || fila[(i + n - d) % n]; fila[i] = q || { r: .08, b: [[IH[k === 'L' ? 'k2' : 'k1'], 1]] }; }
      /* de la rodilla para abajo la tela cae redonda: se empareja el contorno */ const R0 = fila.map((q) => q.r), li = tramo(y, .56, .40); for (let v = 0; v < 3; v++) { const A = fila.map((q) => q.r); fila.forEach((q, i) => { q.r = lerp(q.r, Math.max(R0[i], (A[(i + n - 1) % n] + 2 * A[i] + A[(i + 1) % n]) / 4), li); }); }
      fila.forEach((q, i) => { const a = a0 + i / n * 2 * PI, at = Math.cos(a), fr = pl * (.0036 * Math.sin(a * 9 + 2.2 * Math.sin(a * 2 + sg) + y * 9) * tramo(y, .50, .29) + .0042 * Math.sin(a * 4 - y * 21 + sg) * ida(y, .22, .34, .5, .64) + .0032 * Math.sin(y * 74 + 1.7 * Math.sin(a * 2)) * ida(y, .3, .36, .46, .54)), cae = 1 + .22 * at * tramo(y, .5, .32) + .10 * Math.sin(a) * sg, r = q.r + sale * (sale > .01 ? cae : 1) + fr; let x = c[0] + Math.sin(a) * r; if (x * sg < .003) x = .003 * sg; V.push({ p: [x, y - (cerca && pl > 1 ? .006 * Math.sin(a * 5 + sg) * tramo(y, .24, .29) : 0), c[2] + at * r], b: q.b, a: [Math.sin(a), 0, at] }); }); });
    /* normales por diferencias; arriba se funden con las de la pierna */
    for (let j = 0; j < m; j++) for (let i = 0; i <= n; i++) { const q = V[j * n + i % n], a = V[j * n + (i + 1) % n].p, b = V[j * n + (i + n - 1) % n].p, c = V[Math.min(m - 1, j + 1) * n + i % n].p, d = V[Math.max(0, j - 1) * n + i % n].p; let N = chiUno(chiCruz(chiRes(a, b), chiRes(c, d))); if (chiPor(N, q.a) < 0) N = [-N[0], -N[1], -N[2]]; if (j < 1) N = q.a; const y = F[j][0], y1 = y > .45 ? y : .45 + (.45 - y) * .55, u = (k === 'L' ? 502 + i / n * 212 : 800 + i / n * 215) / 1024; chiVert(B, q.p, N, [u, 1 - (736 + (y1 - .46) * 530) / 1024], 1, q.b); }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = v0 + j * (n + 1) + i, b = a + n + 1; B.I.push(a, b, a + 1, a + 1, b, b + 1); }
  }
}
/* cuello de camisa vuelto sobre los hombros, con las puntas abiertas, y la camiseta verde en el escote */
const CHCU = { E: [[3, 1.506, 5, 1.494], [11, 1.532, 15, 1.499], [19, 1.560, 26, 1.496], [29, 1.587, 35, 1.520], [46, 1.600, 53, 1.552], [70, 1.614, 74, 1.571], [95, 1.632, 97, 1.588], [120, 1.650, 121, 1.603], [150, 1.664, 151, 1.616], [180, 1.668, 180, 1.620]] };
function chiCuello(B, S, cerca, dy) {
  const zc = -.035, ray = (g, y) => { let h = null; for (let t = 0; t < 5 && !h; t++) h = chiRayo(S, 'saco', [0, y - t * .008, zc], [Math.sin(g), 0, Math.cos(g)], 0, .27); return h; }, W = cerca ? [[0, .0015], [.14, .0085], [.5, .0105], [.93, .0068], [1, .0045], [1.0, -.004]] : [[0, .002], [.3, .011], [1, .006]], m = W.length, uv = (r, a, b) => [(r[0] + a * r[2]) / 1024, 1 - (r[1] + b * r[3]) / 1024];
  for (const s of [-1, 1]) { const v0 = B.P.length / 3, E = CHCU.E, V = []; E.forEach(([g0, y0, g1, y1], i) => W.forEach(([w, al]) => { const h = ray(lerp(g0, g1, w) * PI / 180 * s, lerp(y0, y1, w) + dy); V.push(h ? { p: colSale(h, al), b: h.b, n: h.n } : null); }));
    const n = E.length; for (let i = 0; i < V.length; i++) if (!V[i]) V[i] = V[i - m] || V[i + m] || V[i - 1] || V[i + 1]; if (V.some((q) => !q)) continue;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = V[i * m + j], a = V[Math.min(n - 1, i + 1) * m + j].p, b = V[Math.max(0, i - 1) * m + j].p, c = V[i * m + Math.min(m - 1, j + 1)].p, d = V[i * m + Math.max(0, j - 1)].p; let N = chiUno(chiCruz(chiRes(a, b), chiRes(c, d))); if (chiPor(N, q.n) < 0) N = [-N[0], -N[1], -N[2]]; if (j === m - 1 && cerca) N = chiUno(chiRes(c, d)); chiVert(B, q.p, N, uv([378, 748, 88, 88], i / (n - 1), W[j][0] * .5 + (j === m - 1 ? .02 : 0)), 1, q.b); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = v0 + i * m + j, b = a + m; if (s > 0) B.I.push(a, a + 1, b, b, a + 1, b + 1); else B.I.push(a, b, a + 1, a + 1, b, b + 1); } }
  /* escote */ const v0 = B.P.length / 3, M = cerca ? 5 : 2; for (let j = 0; j <= M; j++) { const u = j / M, y = lerp(1.592, 1.505, u) + dy, g = lerp(31, 2, Math.pow(u, .85)) * PI / 180; for (const k of [-1, -.6, -.25, .25, .6, 1]) { const h = ray(g * k, y) || { p: [k * .02, y, .05], n: [0, 0, 1], b: [[IH.ch, 1]] }; chiVert(B, colSale(h, .0075), h.n, uv([215, 1000, 56, 18], .5 + k * .45 * (1 - u * .8), .1 + u * .6), 1, h.b); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < 5; i++) { const a = v0 + j * 6 + i, b = a + 6; B.I.push(a, b, a + 1, a + 1, b, b + 1); }
}
/* parte las caras grandes del faldón (el cabo no tiene cuerpo fino): con caras de 20 cm la tela y la cinta apoyada encima se doblan distinto. Devuelve los triángulos nuevos y suma los vértices a X */
function chiParte(A, I, X, c0) {
  const P = A.position, g = (i, k, c) => i < c0 ? A[k].array[i * A[k].itemSize + c] : X[k][(i - c0) * A[k].itemSize + c]; let L = Array.from(I);
  for (let v = 0; v < 2; v++) { const N = [], M = new Map(), y = (i) => g(i, 'position', 1), corta = (a, b) => { if (y(a) > 1.12 || y(b) > 1.12 || y(a) < .76 || y(b) < .76) return -1; const d = hyp(g(a, 'position', 0) - g(b, 'position', 0), y(a) - y(b), g(a, 'position', 2) - g(b, 'position', 2)); if (d < .055) return -1; const k = a < b ? a + '_' + b : b + '_' + a; let m = M.get(k); if (m === undefined) { m = c0 + X.position.length / 3; for (const q in A) { const s = A[q].itemSize; if (!X[q]) X[q] = []; if (q === 'skinWeight' || q === 'skinIndex') { if (q === 'skinIndex') { const w = {}; for (const z of [a, b]) for (let c = 0; c < 4; c++) { const h = g(z, 'skinIndex', c); w[h] = (w[h] || 0) + g(z, 'skinWeight', c) / 2; } const o = Object.entries(w).sort((p, r) => r[1] - p[1]).slice(0, 4); let t = 0; for (const p of o) t += p[1]; for (let c = 0; c < 4; c++) { X.skinIndex.push(o[c] ? +o[c][0] : 0); X.skinWeight.push(o[c] ? o[c][1] / t : 0); } } } else for (let c = 0; c < s; c++) X[q].push((g(a, q, c) + g(b, q, c)) / 2); } if (!v) for (let c = 0; c < 3; c += 2) X.position[X.position.length - 3 + c] += .014 * X.normal[X.normal.length - 3 + c] * tramo(X.position[X.position.length - 2], 1.05, .9);   /* y se comba apenas, para que el muslo no asome */ M.set(k, m); } return m; };
    for (let i = 0; i < L.length; i += 3) { const a = L[i], b = L[i + 1], c = L[i + 2], p = corta(a, b), q = corta(b, c), r = corta(c, a), n = (p >= 0) + (q >= 0) + (r >= 0); if (!n) N.push(a, b, c); else if (n === 3) N.push(a, p, r, p, b, q, r, q, c, p, q, r); else { let [A1, B1, C1, p1, q1, r1] = [a, b, c, p, q, r]; while (!(p1 >= 0 && (n === 1 || q1 >= 0))) [A1, B1, C1, p1, q1, r1] = [B1, C1, A1, q1, r1, p1]; if (n === 1) N.push(A1, p1, C1, p1, B1, C1); else N.push(p1, B1, q1, A1, p1, q1, A1, q1, C1); } } L = N; }
  return L;
}
/* suma lo nuevo a una copia de la malla del cuerpo y saca lo que queda tapado del pantalón y de la caña */
function chiRopa(g0, J, n, cerca) {
  const S = chiSup(g0), B = chiObra(), g = new T.BufferGeometry(), A = g0.attributes, c0 = A.position.count, dy = CHI.dy[n] || 0; chiPantalon(B, S, J, cerca); chiCuello(B, S, cerca, dy);
  const n1 = B.P.length / 3, X = { position: B.P, normal: B.N, uv: B.U, skinIndex: B.SI, skinWeight: B.SW }; for (const k in A) if (!X[k]) { const a = A[k], u8 = a.array instanceof Uint8Array ? 255 : 1; X[k] = Array.from({ length: n1 * a.itemSize }, (_, i) => k === 'color' && i % a.itemSize === 0 ? u8 : 0); }
  const P = A.position, U = A.uv, I = g0.index.array, V = B.I.map((i) => i + c0), pie = (i) => { const u = U.getX(i), v = -U.getY(i); return (u - Math.floor(u)) * 1024 > 487 && (v - Math.floor(v)) * 1024 > 512; }; let K = [];
  for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2]; if (pie(a) && pie(b) && pie(c)) { const h = Math.max(P.getY(a), P.getY(b), P.getY(c)), l = Math.min(P.getY(a), P.getY(b), P.getY(c)); if (h < .655 && l > .262) continue; } K.push(a, b, c); }
  if (/Cabo/.test(n)) { const F = [], R = []; for (let i = 0; i < K.length; i += 3) { const t = [K[i], K[i + 1], K[i + 2]], ok = t.every((j) => { const u = U.getX(j), v = -U.getY(j); return (u - Math.floor(u)) * 1024 < 490 && (v - Math.floor(v)) * 1024 > 508 && Math.abs(P.getX(j)) < .3; }); (ok ? F : R).push(...t); } K = R.concat(chiParte(A, F, X, c0)); } K = K.concat(V); const c1 = X.position.length / 3;
  for (const k in A) { const a = A[k], s = a.itemSize, W = new a.array.constructor((c0 + c1) * s), f = k === 'skinWeight' && a.array instanceof Uint8Array ? 255 : 1; W.set(a.array); for (let i = 0; i < c1 * s; i++) W[c0 * s + i] = f > 1 ? Math.round(X[k][i] * f) : X[k][i]; g.setAttribute(k, new T.BufferAttribute(W, s, a.normalized)); }
  g.setIndex(new T.BufferAttribute(c0 + c1 > 65535 ? new Uint32Array(K) : new Uint16Array(K), 1)); g.boundingSphere = g0.boundingSphere; return g;
}

/* ------------------------------------------------ materiales, montaje y cambio por distancia */
const CHIM = {};
function chiMat(k) {
  if (CHIM[k]) return CHIM[k]; let m; if (k === 'l') m = new T.MeshLambertMaterial({ map: TEX[330], vertexColors: true, skinning: true }); else if (k === 'b') m = new T.MeshPhongMaterial({ map: TEX[332], normalMap: TEX[333], vertexColors: true, skinning: true, specular: 0x0c0c0a, shininess: 8 });
  else { m = new T.MeshPhongMaterial({ map: TEX[330], normalMap: TEX[331], vertexColors: true, skinning: true, specular: 0xffffff, shininess: 12 }); /* el acero es lo gris azulado de la hoja (x > 800, entre 704 y 768 px): brilla; la lona, casi nada */ m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <specularmap_fragment>', 'float chA=step(.78,vUv.x)*step(vUv.x,.907)*step(.2495,vUv.y)*step(vUv.y,.313);float specularStrength=mix(.022,.42,chA);').replace('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\nmaterial.specularShininess=mix(7.,34.,chA);'); }; m.customProgramCacheKey = () => 'chichonera'; }
  return CHIM[k] = m;
}
function chiMalla(g, geo, mt) { const m = new T.SkinnedMesh(geo, mt); g.inn.add(m); m.bind(g.malla.skeleton, new T.Matrix4()); m.bindMode = 'attached'; m._lz = 1; m.castShadow = false; m.receiveShadow = true; return m; }
/* lo llama cuerpo() (43g) con la malla ya sin el casco pintado */
function chiCuerpo(g) {
  const n = g.nom, base = g.malla.geometry; let R_ = CHI.R[n]; if (!R_) { R_ = CHI.R[n] = chiRopa(base, g.J, n, /Cabo/.test(n) /* no tiene cuerpo fino */ ? 1 : 0); } g.malla.geometry = R_; chiFino(n);
  const m = chiMalla(g, chiArma(n, 'l', R_), chiMat('l')); m.castShadow = true; g.chi = { m, so: null, modo: 'l' }; if (g.H.va) { g.H.va.visible = false; g.H.va.parent.remove(g.H.va); g.H.va = null; } /* el subfusil no lleva bayoneta */ return g;
}
function chiModo(g, modo) {
  const c = g.chi; if (!c || c.modo === modo) return; const cu = LOD.cu[g.nom]; c.modo = modo; c.m.geometry = chiArma(g.nom, modo, modo === 'h' ? cu.chi : CHI.R[g.nom]); c.m.material = chiMat(modo === 'l' ? 'l' : 'c'); c.m.castShadow = modo === 'l';
  /* de cerca la sombra la sigue dando la copia de lejos */ if (modo !== 'l' && !c.so) { c.so = chiMalla(g, chiArma(g.nom, 'l', CHI.R[g.nom]), SOMBP); c.so.receiveShadow = false; c.so.castShadow = true; } if (c.so) c.so.visible = modo !== 'l';
}
const _chQ = [];
{ const p0 = pasoCuerpos; pasoCuerpos = function (C) {
  p0(C); if (!chiOn()) return; const D = CHI.lim[CAL.v], N = CHI.n[CAL.v]; _chQ.length = 0; CAM.getWorldDirection(_lf);
  for (const e of ENT) { const g = e.g, c = g && g.chi; if (!c) continue; const cu = LOD.cu[g.nom]; if (cu && g.malla.geometry === cu.geo) { chiModo(g, 'h'); continue; } _ld.setFromMatrixPosition(g.malla.matrixWorld); _ld.y += 1; _ld.sub(C); const d = _ld.length(); if (g.visible && d < (c.modo === 'l' ? D : D + 1) && (d < 1.5 || _ld.dot(_lf) > d * .3)) { c.d = d - (c.modo === 'l' ? 0 : .6); _chQ.push(g); } else chiModo(g, 'l'); }
  if (_chQ.length > 1) _chQ.sort((a, b) => a.chi.d - b.chi.d); for (let i = 0; i < _chQ.length; i++) chiModo(_chQ[i], i < N ? 'c' : 'l');
}; }
/* cuerpo fino: copia con la ropa nueva. La original queda para las otras misiones y para el traje de antes */
function chiFino(k) { const c = LOD.cu[k]; if (LOD.hd !== 1 || !c || !c.hd || c.chi || !CAB[k]) return; const J = junturas(CAB[k].J); if (!J.prop) return; const i0 = c.geo.index; c.geo.setIndex(paraIdx(c.geo, 0)); c.geo0 = c.geo; const r = chiRopa(c.geo, J, k, 1); chiArma(k, 'h', r); c.geo.setIndex(i0); c.chi = r; }
/* se arma con la pantalla en negro: al bajar el cuerpo fino o, si ya estaba, con el primer soldado de la misión */
{ const b0 = bajaHd; bajaHd = async function () { await b0(); if (chiOn()) for (const k in LOD.cu) { chiFino(k); await new Promise((ok) => setTimeout(ok)); } }; }
{ const s0 = sueltaHd; sueltaHd = function () { for (const k in LOD.cu) { const c = LOD.cu[k]; if (!c.chi) continue; for (const e of ENT) if (e.g && e.g.nom === k && e.g.liv) cuerpoCerca(e.g, 0); c.chi.dispose(); c.geo = c.geo0; c.chi = null; const g = CHI.geo[k + 'h']; if (g) { g.dispose(); delete CHI.geo[k + 'h']; } } return s0(); }; }
/* ------------------------------------------------ correaje: nada al vientre. Lo poco que lleva va en la cadera, atrás */
{ const CA = ['e_cantimplora', 'q0', -.40, 1.165], PI_ = ['e_pistolera', 'q3', -.33, 1.165], CI = ['e_cantimplora', 'q1', .41, 1.165], PA = ['e_pala', 'q1', .43, 1.165], viejo = KITS.para, nuevo = [{ c: [], p: [CA] }, { c: [], p: [PI_, CI] }, { c: [], p: [CA, PA] }, { c: [], p: [PI_] }], k0 = kitPara;
  kitPara = function (e) { const id = k0(e); if (id === 'para') { const q = chiOn() ? nuevo : viejo; if (KITS.para !== q) { KITS.para = q; for (const k in KITG) if (/para\d$/.test(k)) delete KITG[k]; } } return id; }; }
/* ------------------------------------------------ bultos del salto: reserva al vientre y paquete dorsal, solo en el avión y colgado del velamen */
function chiBultos(n) {
  const K = n + 'b'; if (CHI.geo[K]) return CHI.geo[K]; const g = geoDe(CAB.m_saltobultos.p[0].m[0]), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, B = chiObra(), S = chiSup(CHI.R[n]), fr = (y, x) => { const h = chiRayo(S, 'saco', [x, y, -.01], [0, 0, 1], 0, .3); return h ? h.p[2] : .13; }; let zf = 0; for (const y of [1.08, 1.14, 1.2, 1.26]) for (const x of [-.05, .05]) zf = Math.max(zf, fr(y, x)); const za = Math.min(plEspalda(n, 1.4), plEspalda(n, 1.28), plEspalda(n, 1.16));
  for (let i = 0; i < P.count; i++) { const d = C.getZ(i) > 127; chiVert(B, [P.getX(i), P.getY(i) + (d ? 1.285 : 1.175), P.getZ(i) + (d ? za - .006 : zf + .006)], [N.getX(i), N.getY(i), N.getZ(i)], [U.getX(i), U.getY(i)], C.getX(i) / 255, d ? [[IH.mo, 1]] : [[IH.es, .6], [IH.ch, .4]]); } B.I = Array.from(g.index.array); return CHI.geo[K] = chiGeo(B);
}
{ const s0 = colSalto; colSalto = function (e, si) {
  if (!e.g || !e.g.chi) return s0(e, si); if (!e.col || !e.colP || si === !!e.colP.salto) return;
  if (si) { quitarKit(e); plQuita(e); const m = e.colP.salto = chiMalla(e.g, chiBultos(e.g.nom), chiMat('b')); m.castShadow = true; e.col.push([m, 200]); } else { const m = e.colP.salto, i = e.col.findIndex((q) => q[0] === m); if (i >= 0) e.col.splice(i, 1); e.g.inn.remove(m); e.colP.salto = null; ponerKit(e); }
}; }
