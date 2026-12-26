/* CARA · párpados y comisuras para los primeros planos. Los ojos están pintados en la textura y no se tocan: encima de cada uno hay una piel fina con el color
   de la propia cara. Abierta está plegada en una línea, sin área, y no se dibuja nada; al cerrar, los huesos la bajan siguiendo el relieve hasta el borde de abajo.
     e.cara = { ent: 0..1 párpado de abajo apretado · par: 0..1 cierre · gui: guiño, -1 el ojo derecho y 1 el izquierdo · com: -1..1 comisuras · auto: 0 apaga el parpadeo solo y los ojos de muertos y dormidos }
   El parpadeo sale del número del soldado y del RELOJ: no pide azar, así el grabador de cine no se corre. */
'use strict';
/* ojos medidos sobre la textura, en mm desde el cuello: [x izq, y izq, x der, y der, alto sobre la cuerda, bajo la cuerda], primero el derecho del soldado.
   c: de dónde toma el color, [separación, franja] en mm: positiva, piel de arriba del ojo; negativa, de abajo · s: cuánto se oscurece, en las caras con la sombra del casco pintada */
const OJO_CARA = {
  s_Soldier3: { o: [[-43, 183.3, -11, 180.6, 7.6, 3.2], [24.2, 179.8, 58, 181, 7.7, 3.4]], c: [-2, -3], s: .06 },
  s_Soldier6: { o: [[-67, 156.4, -30.3, 151.3, 7.6, 4.8], [8.3, 150.6, 45.5, 156.4, 7.8, 4.8]], c: [-2, -3] },
  s_Soldier14: { o: [[-66, 139.8, -32.6, 134.7, 6.9, 4.5], [9.8, 134.4, 46.3, 139.4, 6.9, 4.5]], c: [-2, -3] },
  s_Soldier16: { o: [[-65, 142, -30.3, 136, 6.4, 4.5], [8, 136, 44.5, 142, 6.4, 4.5]], c: [-2, -3] },
  s_Soldier9: { o: [[-62.5, 152.8, -35, 149, 7.6, 5.4], [12.8, 151.4, 41.2, 151.6, 6.9, 5.8]], c: [-7, -3], s: .05 },
  s_Tommy1: { o: [[-58, 165.3, -32.5, 163, 5.7, 4.8], [14.8, 165.3, 38.6, 164.5, 5.7, 4.8]], c: [-3, -3], s: .12 },
  s_Tommy3: { o: [[-61, 166.4, -36.4, 163.8, 6.2, 7.6], [12.5, 165.6, 38.6, 165.6, 5.8, 7.8]], c: [-4, -3], s: .2 },
  s_Tommy5: { o: [[-54.7, 164.4, -30, 164, 5.3, 5], [16.4, 164.4, 44, 163.6, 5.3, 4.8]], c: [-2, -3], s: .05 },
  s_Thug1: { o: [[-70.5, 175, -40, 173.4, 7.6, 5.8], [6.8, 175, 37.4, 174.2, 7.2, 6]], c: [-2, -3] },
  s_Mujer: { o: [[-67.5, 174.5, -38.5, 173, 6.6, 5.8], [6, 174.5, 35, 173.8, 6.4, 6]], c: [-2, -3] },
  s_ChileA: { o: [[-49, 156.4, -16, 154.6, 6, 8], [23, 152, 64, 152, 6, 6]], c: [-5, -2], s: .3 },
  s_ChileB: { o: [[-49, 154.6, -23, 148.5, 5, 8], [16, 144.5, 54, 147, 5, 5]], c: [-5, -2], s: .33 },
  s_ChileC: { o: [[-61, 149, -32, 146, 5, 4], [11.5, 150, 46, 148, 6, 6]], c: [-3, -2], s: .24 },
  s_ChileD: { o: [[-67, 152, -29, 146, 6, 7], [13, 153, 37, 152, 4, 4.5]], c: [-4, -2], s: .28 }
};
OJO_CARA.s_TommyU1 = OJO_CARA.s_TommyU2 = OJO_CARA.s_TommyUM = Object.assign({}, OJO_CARA.s_Tommy3, { s: .06 }); OJO_CARA.s_Soldier13 = OJO_CARA.s_Soldier9; OJO_CARA.s_Thug5 = OJO_CARA.s_Thug1; OJO_CARA.s_ChileE = OJO_CARA.s_ChileD;
const PAR_H = .02, CARA_D = 14;   /* recorrido de los huesos del párpado (m) y distancia hasta la que se mueve la cara */
/* agrega la piel de los párpados y pone las comisuras en su hueso. Va después de abreBoca, con los pesos nuevos ya hechos */
function pielCara(geo, J, M) {
  const Q = OJO_CARA[M.nom.replace(/p$/, '')]; if (!Q || M.ojos) return; M.ojos = 1; const A = geo.attributes, P = A.position, I = geo.index.array, n = P.count, cu = J.neck[1], F = [];
  for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; let ok = 1; for (const i of [a, b, c]) { const y = P.getY(i) - cu; if (y < .06 || y > .3 || Math.abs(P.getX(i)) > .12 || P.getZ(i) < -.03) ok = 0; } if (ok) F.push([a, b, c]); }
  /* punto de la cara visto de frente: triángulo y mezcla */
  const toca = (x, y) => { let m = null, zm = -9; for (const [a, b, c] of F) { const ax = P.getX(a), ay = P.getY(a), bx = P.getX(b), by = P.getY(b), qx = P.getX(c), qy = P.getY(c), d = (by - qy) * (ax - qx) + (qx - bx) * (ay - qy); if (Math.abs(d) < 1e-10) continue; const u = ((by - qy) * (x - qx) + (qx - bx) * (y - qy)) / d, v = ((qy - ay) * (x - qx) + (ax - qx) * (y - qy)) / d; if (u < -.001 || v < -.001 || u + v > 1.001) continue; const z = u * P.getZ(a) + v * P.getZ(b) + (1 - u - v) * P.getZ(c); if (z > zm) { zm = z; m = { z, t: [a, b, c], u: [u, v, 1 - u - v] }; } } return m; };
  const V = [], T_ = [], NC = 10, NF = 5, fila = (L) => { const i0 = n + V.length; for (const v of L) V.push(v); return i0; }, une = (a, b) => { for (let i = 0; i < NC; i++) T_.push(a + i, b + i, a + i + 1, a + i + 1, b + i, b + i + 1); };
  const [cs, cf] = Q.c, sb = Q.s || 0;
  Q.o.forEach(([x0, y0, x1, y1, up, dn], k) => {
    const L_ = k ? 'L' : 'R', C = []; for (let i = 0; i <= NC; i++) { const u = -Math.cos(PI * i / NC), s = Math.pow(Math.max(0, 1 - u * u), .7), x = lerp(x0, x1, (u + 1) / 2) / 1000, y = cu + lerp(y0, y1, (u + 1) / 2) / 1000; C.push({ x, s, t: y + up * s / 1000, b: y - dn * s / 1000 }); }
    const punto = (c, y, f, h) => { const g = toca(c.x, y), r = toca(c.x, h), o = toca(c.x, f) || r; return g && r ? { g, r, o } : null; };
    /* y: alto al cerrar · h: alto plegado · f: alto de donde sale el color · e: despegue */
    const hace = (c, y, h, f, e, som, pest, ny, huesos) => { const q = punto(c, y, f, h); if (!q) return null; const z0 = q.r.z + .0005, dy = Math.abs(y - h) / PAR_H, dz = cl((q.g.z + e - z0) / PAR_H, -dy, dy); return { x: c.x, y: h, z: z0, o: q.o, som, pest, ny, h: huesos, w: huesos.length > 1 ? [(dy - dz) / 2, (dy + dz) / 2] : [dy] }; };
    const sup = [], inf = [], B1 = [IH['pa' + L_], IH['pb' + L_]], B2 = [IH['pi' + L_], IH['pj' + L_]]; const col = (c, t) => cs > 0 ? c.t + (cs + cf * t) / 1000 : c.b + (cs + cf * (1 - t)) / 1000, borde = (c) => c.b + (c.t - c.b) * .2;
    for (let j = 0; j <= NF; j++) { const t = j / NF; sup.push(C.map((c) => hace(c, lerp(c.t, borde(c), t), c.t, col(c, t), (.9 + 1.3 * Math.sin(PI * Math.min(1, t * .85 + .05)) * c.s) / 1000, sb + (1 - sb) * (.34 * Math.pow(1 - t, 2) + .12 * t * t), 0, .5 - t * 1.1, B1))); }
    /* pestañas: el borde oscuro */ for (const d of [0, 1]) sup.push(C.map((c) => hace(c, borde(c) - d * .0011 * c.s, c.t, c.t, .0013, 0, 1, 0, B1)));
    for (const t of [0, 1]) inf.push(C.map((c, i) => { const v = hace(c, c.b + (c.t - c.b) * .2 * t, c.b, col(c, 1), .0007, sb * t + .16 * t, 0, .35, B2); if (v) { /* de la nariz para afuera, de un hueso al otro */ const d = Math.abs(v.w[0] + v.w[1]), f = tramo(k ? i / NC : 1 - i / NC, .3, .85); v.w = [d * (1 - f), d * f]; } return v; }));
    if ([...sup, ...inf].some((f) => f.some((v) => !v))) { console.warn('cara: ojo sin malla', M.nom, L_); return; }
    const S = sup.map(fila), N = inf.map(fila); for (let j = 0; j < NF; j++) une(S[j], S[j + 1]); une(S[NF + 1], S[NF + 2]); une(N[1], N[0]);
  });
  const N = n + V.length; for (const k in A) {
    const a = A[k], s = a.itemSize, W = new a.array.constructor(N * s); W.set(a.array); V.forEach((q, i) => {
      const o = (n + i) * s; if (k === 'position') { W[o] = q.x; W[o + 1] = q.y; W[o + 2] = q.z; } else if (k === 'skinIndex') { W[o] = IH.hd; q.h.forEach((h, j) => { W[o + 1 + j] = h; }); } else if (k === 'skinWeight') { let r = 1; q.w.forEach((w, j) => { W[o + 1 + j] = w; r -= w; }); W[o] = r; } else if (k === 'color') { W[o] = 0; W[o + 1] = q.pest ? 255 : 0; W[o + 2] = q.pest ? 0 : Math.round(q.som * 255); }
      else { const { t, u } = q.o; for (let j = 0; j < s; j++) W[o + j] = u[0] * a.array[t[0] * s + j] + u[1] * a.array[t[1] * s + j] + u[2] * a.array[t[2] * s + j]; if (k === 'normal') { W[o + 1] += q.ny; const l = hyp(W[o], W[o + 1], W[o + 2]) || 1; for (let j = 0; j < 3; j++) W[o + j] /= l; } }
    }); geo.setAttribute(k, new T.BufferAttribute(W, s, a.normalized));
  }
  geo.setIndex(N < 65536 ? [...I, ...T_] : new T.BufferAttribute(Uint32Array.from([...I, ...T_]), 1)); if (M.sgI) M.sgI = [...M.sgI, ...T_];
  /* comisuras: las puntas de la boca, que ya tienen malla fina, y se pierden hacia la mejilla. Cada parte sale del hueso que la llevaba (cabeza o mandíbula) y va a uno
     que cuelga de ese mismo, así al hablar la boca se abre igual que siempre */
  const X = geo.attributes, [ly, lx] = labioDe(M), S = X.skinIndex.array, W = X.skinWeight.array; for (let i = 0; i < n; i++) {
    const x = X.position.getX(i) - lx, s = x < 0 ? -1 : 1, dx = x - s * .025, dy = X.position.getY(i) - cu - ly, w = X.position.getZ(i) < .02 || Math.abs(x) < .002 ? 0 : Math.exp(-(dx * dx + dy * dy) / 1.6e-4); if (w < .04) continue; const L_ = s < 0 ? 'R' : 'L', o = i * 4, D = [[IH.hd, IH['cm' + L_]], [IH.mn, IH['cn' + L_]]].map(([a, b]) => { let k = -1; for (let j = 0; j < 4; j++) if (S[o + j] === a && W[o + j] > 0) k = j; return [k, b, k < 0 ? 0 : W[o + k]]; }).filter((d) => d[2] > .01).sort((a, b) => b[2] - a[2]);
    for (const [k, b, v] of D) for (let j = 0; j < 4; j++) if (!W[o + j]) { S[o + j] = b; W[o + j] = v * w; W[o + k] = v * (1 - w); break; }
  }
}
/* huesos nuevos: solo se corren de lugar, así que su matriz se calcula nada más que cuando cambian. Three le pide azar a Math.random para el nombre interno de cada
   objeto: acá se lo da una cuenta propia, si no cada soldado correría la secuencia de la que depende el grabador de cine */
let caraN = 1;
function huesosCara(H, bo) { const r = Math.random; Math.random = () => (caraN = caraN * 16807 % 2147483647) / 2147483647; try { for (const k of CARA_H) bo(k, k[1] === 'n' ? H.mn : H.hd, 0, 0, 0).matrixAutoUpdate = false; } finally { Math.random = r; } }
const azCara = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
/* cierre del parpadeo ahora mismo: uno cada 2 a 6 s, 0,15 s (0,32 cansado), cada soldado con su fase */
function parpadeo(e) {
  const i = (e.id || 0) + 1, P = 3.4 + azCara(i, 1) * 1.2, D = e.cansado ? .32 : .15, t = RELOJ + azCara(i, 2) * P, k = Math.floor(t / P), u = (t - k * P - azCara(i, k % 977 + 3) * Math.min(6 - P, P - 2)) / D; return u <= 0 || u >= 1 ? 0 : u < .35 ? u / .35 : u < .5 ? 1 : 1 - (u - .5) / .5;
}
/* ent: párpado de abajo apretado, 0..1 (esquina de afuera): sol de frente, puntería, sonrisa. Apuntando, el soldado entrecierra solo y uno de cada dos guiña el ojo izquierdo */
function caraPaso(e) {
  const H = e.g.H; if (!H.paR) return; const c = e.cara, au = !c || c.auto !== 0; let r = 0, l = 0, m = 0, s = 0; const fijo = au && (e.muerto || e.act && e.act.k === 'hamaca');
  if (fijo) r = l = e.muerto && !e.mFin ? tramo(e.mt || 0, .15, .9) : 1; else if (e.lej === undefined || e.lej < CARA_D * Math.max(1, 50 / CAM.fov)) { if (au) { r = l = Math.max(parpadeo(e), e.cansado ? .16 : 0); if (e.apS > .3 && !e.toma && !e.modo && e.arma !== 'pistola') { s = tramo(e.apS, .3, .95) * .8; if (e.id & 1) l = Math.max(l, s * .95); } } }
  else if (!c || au) { if (!H.caraK) return; caraPone(H, 0, 0, 0, 0); return; }
  if (c) { const p = cl(c.par || 0, 0, 1), g = cl(c.gui || 0, -1, 1); r = Math.max(r, p, -g); l = Math.max(l, p, g); m = cl(c.com || 0, -1, 1); s = Math.max(s, cl(c.ent || 0, 0, 1), m * .7); } caraPone(H, r, l, m, s);
}
function caraPone(H, r, l, m, e_) {
  e_ = Math.round((e_ || 0) * 16) / 16;
  const k = r + l * 7 + m * 53 + e_ * 371; if (k === (H.caraK || 0)) return; H.caraK = k; for (const [s, v, x] of [['R', r, -1], ['L', l, 1]]) { const h = v * PAR_H; H['pa' + s].position.set(0, -h, -h); H['pb' + s].position.set(0, -h, h); H['pi' + s].position.set(0, Math.max(h, e_ * .35 * PAR_H), 0); H['pj' + s].position.set(0, Math.max(h, e_ * PAR_H), 0); for (const q of ['cm', 'cn']) H[q + s].position.set(m * x * .0015, m * .0035, -Math.abs(m) * .0008); } for (const n of CARA_H) H[n].updateMatrix();
}
