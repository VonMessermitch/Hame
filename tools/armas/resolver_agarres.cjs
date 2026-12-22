/* ============================================================================================
   RESOLVER_AGARRES · calcula cómo agarra cada mano de primera persona cada arma GLB, contra su malla real.
   Entrada: datos.json (mallas de las armas en el marco del arma + mano con piel y rig refinado de brazos_fp_glb.js; lo saca
            extraer_agarres.cjs dentro del juego).   Salida: tabla AGARRES_FP (src/armas/agarres_fp.js).
   Uso: node resolver_agarres.cjs datos.json salida.json RfB,RfM,…

   Método
    - Distancia con signo a la malla (punto-triángulo + número de giro, que tolera mallas abiertas), memorizada en una grilla de 3 mm.
    - La mano se evalúa con sus vértices reales (piel completa, 4 pesos), no con cápsulas.
    - Muñeca: varios arranques y búsqueda local; paga penetración, hueco de la palma, muñeca forzada y distancia índice-gatillo.
    - Dedos: cada uno se cierra articulación por articulación hasta tocar; una falange que toca frena a las anteriores y siguen las de adelante.
    - Índice derecho: las tres falanges y la separación se ajustan para que la yema quede sobre la cara delantera del gatillo.
    - Pistolas: la mano de apoyo se resuelve contra el arma MÁS la mano derecha ya puesta.
   ============================================================================================ */
'use strict';
const fs = require('fs'), path = require('path');
const T = require(process.env.THREE_JS || path.resolve(__dirname, '../../node_modules/three'));
const V = (a, b, c) => Array.isArray(a) ? new T.Vector3(a[0], a[1], a[2]) : new T.Vector3(a, b, c), Q = (a) => new T.Quaternion().fromArray(a);
const [, , FD, FS, LISTA] = process.argv, datos = JSON.parse(fs.readFileSync(FD));

/* gatillo: punto donde va la yema (delante de la cara del gatillo); theta: inclinación de la empuñadura (0 = vertical, 90 = a lo largo
   de la culata); izq: z del apoyo delantero y tipo */
const ARMAS = {
  RfB: { gm: [-0.012, 0.066, -0.086, -0.045], gat: [0, -.062, .024], th: [35, 55, 75], izq: { z: -.27 } },
  RfM: { gm: [0, 0.052, -0.058, -0.028], gat: [0, -.041, .025], th: [35, 55, 75], izq: { z: -.27 } },
  STN: { gm: [0, 0.056, -0.089, -0.045], gat: [0, -.063, .026], th: [0, 12, 25], izq: { tipo: 'vertical', y: -.065, z: -.29, th: [0, 12] } },
  SUO: { gm: [-0.045, 0.002, -0.071, -0.043], gat: [0, -.054, -.025], th: [25, 45, 65], izq: { z: -.335 } },
  T99: { gm: [-0.05, 0.008, -0.108, -0.075], gat: [0, -.092, -.026], th: [8, 20, 30], izq: { z: -.135 } },
  N14: { pt: .012, gm: [-0.064, -0.026, -0.036, 0], gat: [0, -.018, -.047], th: [12, 24, 34], izq: { tipo: 'apoyo' } },
  STEYR: { pt: .012, gm: [-0.063, -0.018, -0.032, 0], gat: [0, -.016, -.036], th: [0, 10, 20], izq: { tipo: 'apoyo' } },
  LUG: { pt: .014, gm: [-0.058, -0.024, -0.03, 0], gat: [0, -.015, -.040], th: [18, 30, 40], izq: { tipo: 'apoyo' } },
  v98: { gm: [-0.113, -0.05, -0.03, -0.002], gat: [0, -.014, -.086], th: [35, 55, 75], izq: { z: -.36 } },
  sturm: { pt: .06, gm: [-0.086, -0.036, 0.026, 0.054], gat: [0, .040, -.062], th: [8, 20, 32], izq: { z: -.38 } },
  vmg: { pd: 1, gm: [-0.166, -0.112, -0.047, -0.004], gat: [0, -.022, -.139], th: [30, 50, 70], izq: { z: -.42 } },
  AT: { gm: [-0.086, -0.018, -0.052, -0.018], gat: [0, -.034, -.055], th: [0, 12, 25], izq: { z: -.26 } },
};
if (process.env.ARMAS_EXTRA) Object.assign(ARMAS, JSON.parse(process.env.ARMAS_EXTRA));

/* ---------- distancia con signo ---------- */
function Campo(P, I) {
  const n = I.length / 3, A = new Float64Array(n * 9), C = new Float64Array(n * 4);
  for (let t = 0; t < n; t++) { let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 3; k++) { const i = I[t * 3 + k] * 3; for (let j = 0; j < 3; j++) A[t * 9 + k * 3 + j] = P[i + j]; cx += P[i]; cy += P[i + 1]; cz += P[i + 2]; }
    cx /= 3; cy /= 3; cz /= 3; let r = 0; for (let k = 0; k < 3; k++) r = Math.max(r, Math.hypot(A[t * 9 + k * 3] - cx, A[t * 9 + k * 3 + 1] - cy, A[t * 9 + k * 3 + 2] - cz)); C.set([cx, cy, cz, r], t * 4); }
  const H = .003, memo = new Map(), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), p = V(0, 0, 0), q = V(0, 0, 0), tri = new T.Triangle(a, b, c), LEJOS = .05;
  // celdas de 2,5 cm: de lejos cada una cuenta como un dipolo (área orientada), de cerca triángulo por triángulo
  const cel = new Map(), TC = .025; for (let t = 0; t < n; t++) { const k = Math.floor(C[t * 4] / TC) + ',' + Math.floor(C[t * 4 + 1] / TC) + ',' + Math.floor(C[t * 4 + 2] / TC); let e = cel.get(k); if (!e) cel.set(k, e = []); e.push(t); }
  const celdas = [...cel.values()].map((l) => { let S = 0, x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0; for (const t of l) { const o = t * 9, ux = A[o + 3] - A[o], uy = A[o + 4] - A[o + 1], uz = A[o + 5] - A[o + 2], vx = A[o + 6] - A[o], vy = A[o + 7] - A[o + 1], vz = A[o + 8] - A[o + 2], ax = (uy * vz - uz * vy) / 2, ay = (uz * vx - ux * vz) / 2, az = (ux * vy - uy * vx) / 2, r = Math.hypot(ax, ay, az); S += r; x += C[t * 4] * r; y += C[t * 4 + 1] * r; z += C[t * 4 + 2] * r; nx += ax; ny += ay; nz += az; }
    S = S || 1e-12; x /= S; y /= S; z /= S; let R = 0; for (const t of l) R = Math.max(R, Math.hypot(C[t * 4] - x, C[t * 4 + 1] - y, C[t * 4 + 2] - z) + C[t * 4 + 3]); return { l: Int32Array.from(l), x, y, z, nx, ny, nz, R }; });
  function exacta(x, y, z) {
    p.set(x, y, z); let d = LEJOS, w = 0;
    for (const e of celdas) {
      const ex = e.x - x, ey = e.y - y, ez = e.z - z, dd = Math.sqrt(ex * ex + ey * ey + ez * ez);
      if (dd > e.R * 2.6 && dd - e.R > d) { w += (ex * e.nx + ey * e.ny + ez * e.nz) / (dd * dd * dd); continue; }
      for (const t of e.l) {
        const o = t * 9, u = t * 4, dc = Math.sqrt((C[u] - x) ** 2 + (C[u + 1] - y) ** 2 + (C[u + 2] - z) ** 2);
        const ax = A[o] - x, ay = A[o + 1] - y, az = A[o + 2] - z, bx = A[o + 3] - x, by = A[o + 4] - y, bz = A[o + 5] - z, gx = A[o + 6] - x, gy = A[o + 7] - y, gz = A[o + 8] - z;
        const la = Math.sqrt(ax * ax + ay * ay + az * az), lb = Math.sqrt(bx * bx + by * by + bz * bz), lc = Math.sqrt(gx * gx + gy * gy + gz * gz);
        const det = ax * (by * gz - bz * gy) - ay * (bx * gz - bz * gx) + az * (bx * gy - by * gx);
        w += 2 * Math.atan2(det, la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * gx + by * gy + bz * gz) * la + (gx * ax + gy * ay + gz * az) * lb);
        if (dc - C[u + 3] < d) { a.set(A[o], A[o + 1], A[o + 2]); b.set(A[o + 3], A[o + 4], A[o + 5]); c.set(A[o + 6], A[o + 7], A[o + 8]); tri.closestPointToPoint(p, q); const f = q.distanceTo(p); if (f < d) d = f; }
      }
    }
    return Math.abs(w / (4 * Math.PI)) > .5 ? -d : d;
  }
  const nodo = (i, j, k) => { const key = (i + 512) * 1048576 + (j + 512) * 1024 + (k + 512); let v = memo.get(key); if (v === undefined) memo.set(key, v = exacta(i * H, j * H, k * H)); return v; };
  this.exacta = exacta;
  this.d = (x, y, z) => {
    const fx = x / H, fy = y / H, fz = z / H, i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz), u = fx - i, v = fy - j, w = fz - k;
    const L = (s, e, t) => s + (e - s) * t;
    return L(L(L(nodo(i, j, k), nodo(i + 1, j, k), u), L(nodo(i, j + 1, k), nodo(i + 1, j + 1, k), u), v), L(L(nodo(i, j, k + 1), nodo(i + 1, j, k + 1), u), L(nodo(i, j + 1, k + 1), nodo(i + 1, j + 1, k + 1), u), v), w);
  };
}

/* ---------- mano ---------- */
const DED = ['point', 'middle', 'ring', 'pink'];
function Mano(M, hs) {
  const N = M.huesos.length, ix = {}; M.huesos.forEach((h, i) => { ix[h.n] = i; });
  const raiz = ix.wrist, orden = [], esMano = new Uint8Array(N); esMano[raiz] = 1;
  for (let v = 0; v < 6; v++) M.huesos.forEach((h, i) => { if (!esMano[i] && h.p && esMano[ix[h.p]]) { esMano[i] = 1; orden.push(i); } });
  const inv = M.huesos.map((h) => new T.Matrix4().fromArray(h.inv)), W = M.huesos.map(() => new T.Matrix4()), B = M.huesos.map(() => new T.Matrix4());
  const lp = M.huesos.map((h) => V(h.lp)), lq = M.huesos.map((h) => Q(h.lq)), q = M.huesos.map((h) => Q(h.lq)), uno = V(1, 1, 1), tm = new T.Matrix4(), tq = new T.Quaternion(), tq2 = new T.Quaternion();
  const ax = {}; for (const g of ['cx', 'sp', 'mc']) for (const k in M[g]) ax[g + k] = V(M[g][k]); const thOp = V(M.thOp), thY = V(M.thY), thFx = M.thFx.map((v) => V(v)), cup = V(M.cup), wq = Q(M.wq);
  // vértices de la mano agrupados por falange dominante
  const nv = M.pos.length / 3, grupo = {}; this.todos = [];
  for (let i = 0; i < nv; i++) {
    let m = 0, w = 0, best = 0, bi = 0; for (let k = 0; k < 4; k++) { const b = M.si[i * 4 + k], x = M.sw[i * 4 + k]; if (esMano[b]) w += x; if (x > best) { best = x; bi = b; } }
    if (w < .6) continue; let n = M.huesos[bi].n; const f = /^(point|middle|ring|pink|thumb)(\d)$/.exec(n); n = f ? f[1] + Math.min(3, +f[2]) : 'palma'; (grupo[n] = grupo[n] || []).push(i); this.todos.push(i);
  }
  this.grupo = grupo; const sub = (l, k) => { const s = Math.max(1, l.length / k), r = []; for (let i = 0; i < l.length; i += s) r.push(l[i | 0]); return r; };
  this.pocos = {}; for (const k in grupo) this.pocos[k] = sub(grupo[k], k === 'palma' ? 260 : 44);
  this.est = { p: V(0, 0, 0), q: new T.Quaternion(), f: new Array(16).fill(0), t: [.6, .2, .3, .2, 0, .8] };
  const v = V(0, 0, 0), s = V(0, 0, 0), u = V(0, 0, 0);
  const local = (e, solo) => {
    for (let i = 0; i < 4; i++) if (solo === undefined || solo === i) for (let j = 1; j <= 3; j++) { const b = ix[DED[i] + j]; q[b].copy(lq[b]); if (j === 1) q[b].multiply(tq.setFromAxisAngle(ax['sp' + DED[i] + 1], e.f[i * 4 + 3])); q[b].multiply(tq.setFromAxisAngle(ax['cx' + DED[i] + j], e.f[i * 4 + j - 1])); }
    if (solo !== undefined && solo < 9) return;
    const t = e.t; q[ix.thumb1].copy(lq[ix.thumb1]).multiply(tq.setFromAxisAngle(thOp, t[0])).multiply(tq.setFromAxisAngle(thY, t[4])).multiply(tq.setFromAxisAngle(thFx[0], t[1]));
    q[ix.thumb2].copy(lq[ix.thumb2]).multiply(tq.setFromAxisAngle(thFx[1], t[2])); q[ix.thumb3].copy(lq[ix.thumb3]).multiply(tq.setFromAxisAngle(thFx[2], t[3]));
    if (solo === 9) return;
    q[ix.palm].copy(lq[ix.palm]).multiply(tq.setFromAxisAngle(cup, t[5] * .14)); for (const k in M.mc) q[ix[k]].copy(lq[ix[k]]).multiply(tq.setFromAxisAngle(ax['mc' + k], t[5] * M.ARCO[k]));
  };
  this.fk = () => { const e = this.est; local(e); W[raiz].compose(e.p, tq2.copy(e.q).multiply(wq), s.set(hs, hs, hs)); for (const i of orden) W[i].multiplyMatrices(W[ix[M.huesos[i].p]], tm.compose(lp[i], q[i], uno)); for (let i = 0; i < N; i++) B[i].multiplyMatrices(W[esMano[i] ? i : raiz], inv[esMano[i] ? i : raiz]); };
  const hD = DED.map((n) => [1, 2, 3].map((k) => ix[n + k]).filter((x) => x !== undefined)), hT = [ix.thumb1, ix.thumb2, ix.thumb3];
  const act = (l) => { for (const i of l) { W[i].multiplyMatrices(W[ix[M.huesos[i].p]], tm.compose(lp[i], q[i], uno)); B[i].multiplyMatrices(W[i], inv[i]); } };
  this.fkD = (i) => { local(this.est, i); act(hD[i]); }; this.fkT = () => { local(this.est, 9); act(hT); };
  this.vert = (i, out) => { out.set(0, 0, 0); s.set(M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2]); for (let k = 0; k < 4; k++) { const w = M.sw[i * 4 + k]; if (w) out.addScaledVector(u.copy(s).applyMatrix4(B[M.si[i * 4 + k]]), w); } return out; };
  this.hueso = (n) => V(0, 0, 0).setFromMatrixPosition(W[ix[n]]);
  this.min = (C, l, tol) => { let m = 1, pen = 0, n = 0; for (const i of l) { this.vert(i, v); const d = C.d(v.x, v.y, v.z); if (d < m) m = d; if (d < -tol) { pen += (d + tol) * (d + tol); n++; } } return { m, pen, n }; };
  this.M = M; this.hs = hs; this.ix = ix;
}
const cl = (x, a, b) => x < a ? a : x > b ? b : x, TOL = .0012;

function cerrar(H, C, i, min0) {       // dedo i: cierra hasta tocar
  const f = H.est.f, o = i * 4, n = DED[i], LIM = [1.45, 1.75, 1.1], paso = [.075, .1, .065]; f[o] = min0 || .05; f[o + 1] = .12; f[o + 2] = .08;
  const libre = [1, 1, 1], G = [1, 2, 3].map((k) => H.pocos[n + k] || []);
  for (let it = 0; it < 26; it++) {
    let algo = 0;
    for (let j = 0; j < 3; j++) if (libre[j]) { const a = f[o + j]; f[o + j] = Math.min(LIM[j], a + paso[j]); H.fkD(i); let choca = -1; for (let k = j; k < 3; k++) if (H.min(C, G[k], TOL).m < -TOL) choca = Math.max(choca, k);
      if (choca >= 0) { let b = a, e = f[o + j]; for (let z = 0; z < 3; z++) { const m = (b + e) / 2; f[o + j] = m; H.fkD(i); let x = 0; for (let k = j; k < 3; k++) if (H.min(C, G[k], TOL).m < -TOL) { x = 1; break; } if (x) e = m; else b = m; } f[o + j] = b; for (let k = 0; k <= j; k++) libre[k] = 0; } else if (f[o + j] >= LIM[j]) libre[j] = 0; else algo = 1; }
    if (!algo && !libre.some((x) => x)) break;
  }
  H.fkD(i); let pen = 0; for (const l of G) pen += H.min(C, l, TOL).pen; return { g: H.min(C, G[2], TOL).m, pen };
}
const YEMA = V(0, 0, 0), y3 = V(0, 0, 0);
function yema(H) {                      // centro de la cara palmar de la falange distal del índice
  const l = H.yemaL || (H.yemaL = (() => {
    const a = V(0, 0, 0).setFromMatrixPosition(new T.Matrix4().fromArray(H.M.huesos[H.ix.point3].inv).invert()), pt = (i) => V(H.M.pos.slice(i * 3, i * 3 + 3)), L = H.grupo.point3, m = V(0, 0, 0), Y = V(H.M.Y); L.forEach((i) => m.add(pt(i))); m.multiplyScalar(1 / L.length);
    const d = m.clone().sub(a).normalize(); let mx = 0; L.forEach((i) => { mx = Math.max(mx, pt(i).sub(a).dot(d)); }); Y.addScaledVector(d, -Y.dot(d)).normalize();
    const r = L.filter((i) => { const p = pt(i).sub(a), t = p.dot(d); return t > mx * .4 && t < mx * .85 && p.addScaledVector(d, -t).dot(Y) < -.003; }); return r.length ? r : L; })());
  YEMA.set(0, 0, 0); for (const i of l) YEMA.add(H.vert(i, y3)); return YEMA.multiplyScalar(1 / l.length);
}
function indice(H, C, G, fino) {
  const f = H.est.f, L = [[-.1, 1.2], [0, 1.6], [0, .95], [-.3, .3]], gr = [...(H.pocos.point1 || []), ...(H.pocos.point2 || []), ...(H.pocos.point3 || [])];
  const costo = () => { H.fkD(0); const y = yema(H), d = y.distanceTo(G); return d * d * 26 + H.min(C, gr, TOL).pen * 14 + .00002 * (f[3] * f[3]) + 1e-6 * f[2]; };
  let best = 1e9, bf = null; const arr = f.bf ? [f.bf] : [[.35, .5, .3, 0], [.7, .4, .2, 0], [.1, .9, .4, 0], [.5, .9, .5, .1]];
  for (const a of arr) { for (let k = 0; k < 4; k++) f[k] = a[k]; let c = costo(), p = .24; for (let it = 0; it < (fino ? 10 : 6); it++) { for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const x = f[k]; f[k] = cl(x + s * p, L[k][0], L[k][1]); const e = costo(); if (e < c) c = e; else f[k] = x; } p *= .62; } if (c < best) { best = c; bf = f.slice(0, 4); } }
  for (let k = 0; k < 4; k++) f[k] = bf[k]; H.fkD(0); return { c: best, d: yema(H).distanceTo(G) };
}
const tv = V(0, 0, 0);
function pulgar(H, C, der, fino, spec) {   // evita además atravesar la propia palma; en la mano del arma busca pasar al lado izquierdo
  const t = H.est.t, gr = [...H.pocos.thumb1, ...H.pocos.thumb2, ...H.pocos.thumb3], L = [[0, 1.1], [-.2, .5], [-.05, .9], [-.05, 1.0], [-.3, .3]], my = V(H.M.Y).applyQuaternion(H.est.q), c0 = V(H.M.A0).sub(V(H.M.wpw)).multiplyScalar(H.hs).applyQuaternion(H.est.q).add(H.est.p), N = der ? [.75, .2, .35, .3, 0] : [.45, .1, .2, .15, 0];
  const costo = () => { H.fkT(); const a = H.min(C, gr, TOL), g = Math.max(0, H.min(C, H.pocos.thumb3, TOL).m); let r = 0; for (let k = 0; k < 5; k++) r += (t[k] - N[k]) ** 2; let s = 0, x = 0; const l = H.pocos.thumb3; for (const i of l) { H.vert(i, tv); x += tv.x; const h = (tv.y > tope ? (s += (tv.y - tope) ** 2) : 0, tv.sub(c0).dot(my) + .012); if (h > 0) s += h * h; } if (der && !spec.pd) { x = Math.max(0, x / l.length + .012); s += x * x * l.length * .5; } return a.pen * 14 + g * g * 3 + r * 2e-5 + s * 2; };
  const tope = spec.pt === undefined ? 9 : spec.pt;   // pt: altura máxima del pulgar (corredera); pd: el pulgar no cruza al otro lado
  let best = 1e9, bf; for (const a of fino ? [N, [.2, .1, .2, .1, .3], [1.1, .3, .5, .4, 0], [.5, .1, .2, .1, -.3]] : [N, [.2, .1, .2, .1, .2]]) { for (let k = 0; k < 5; k++) t[k] = a[k]; let c = costo(), p = .25; for (let it = 0; it < (fino ? 8 : 4); it++) { for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const x = t[k]; t[k] = cl(x + s * p, L[k][0], L[k][1]); const e = costo(); if (e < c) c = e; else t[k] = x; } p *= .65; } if (c < best) { best = c; bf = t.slice(0, 5); } }
  for (let k = 0; k < 5; k++) t[k] = bf[k]; H.fkT(); return best;
}
let sem = +process.env.SEM || 7; const rnd = () => ((sem = (sem * 16807) % 2147483647) / 2147483647), g3 = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;

function resolver(nom, lado, C, a, spec, der, CG) {   // C: arma tal cual (índice); CG: con el guardamonte tapado (todo lo demás)
  const M = datos.mano[lado > 0 ? 'R' : 'L'], H = new Mano(M, a.hs), e = H.est, S = V(lado > 0 ? datos.armas[nom].SD : datos.armas[nom].SI), Kq = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(M.X), V(M.Y), V(M.Z)));
  const hd0 = V(M.hd), A0 = V(M.A0).sub(V(M.wpw)).multiplyScalar(a.hs), Yp = V(M.Y), v = V(0, 0, 0), G = der ? V(spec.gat) : null;
  // parche de contacto de la palma: vértices de la cara palmar cerca del centro
  const parche = H.grupo.palma.filter((i) => { const p = V(M.pos.slice(i * 3, i * 3 + 3)).sub(V(M.A0)); return p.dot(Yp) < -.008 && Math.hypot(p.dot(V(M.X)), p.dot(V(M.Z)) + .012) < .03; });
  const marco = (ej, yaw, dorso) => { /* X = eje de la empuñadura (índice -> meñique, según el lado), Y = dorso */ const X = ej.clone().multiplyScalar(lado).normalize(), Y = dorso.clone(); Y.applyAxisAngle(ej, yaw); Y.addScaledVector(X, -Y.dot(X)).normalize(); const Z = X.clone().cross(Y); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)).multiply(Kq.clone().invert()); };
  const evalua = (nivel) => {
    H.fk(); let c = 0; const pp = H.min(CG, H.pocos.palma, TOL); c += pp.pen * 10;
    let gp = 0; for (const i of parche) { H.vert(i, v); const d = Math.max(0, C.d(v.x, v.y, v.z) - .002); gp += d * d; } c += gp / parche.length * 14;
    const hd = v.copy(hd0).applyQuaternion(e.q).normalize(), fa = e.p.clone().sub(S).normalize(), b = Math.acos(cl(hd.dot(fa), -1, 1)); c += Math.max(0, b - .75) ** 2 * .006;
    let gd = 0; for (let i = der ? 1 : 0; i < 4; i++) { const g = cerrar(H, CG, i); gd += Math.max(0, g.g) ** 2 * 1.2 + g.pen * 12; if (der) gd += Math.max(0, 1.3 - e.f[i * 4] - e.f[i * 4 + 1]) ** 2 * 1e-3; /* dedo estirado que apenas roza: no es agarre */ } c += gd;
    let id = null; if (der) { id = indice(H, C, G, nivel); c += id.c * 1.6; }
    c += pulgar(H, CG, der, 0, spec) * .8;
    if (spec.izq.tipo === 'apoyo' && !der) for (const k of ['palma', 'point1', 'thumb1', 'thumb2', 'thumb3']) for (const i of H.pocos[k]) { H.vert(i, v); const z = v.y - (k[0] === 't' ? .012 : .002); if (z > 0) c += z * z * .15; }
    return { c, id, b };
  };
  const arr = [];
  if (der || spec.izq.tipo === 'vertical') {
    const th = der ? spec.th : spec.izq.th;
    for (const t of th) for (const y of [0, .4, .8]) { const r = t * Math.PI / 180, ej = V(0, -Math.cos(r), Math.sin(r)); const q = marco(ej, lado * y, V(lado, 0, 0)); arr.push({ q, ej }); }
  } else if (spec.izq.tipo === 'apoyo') {
    for (const t of [15, 35]) for (const y of [0, .3, -.3]) { const r = t * Math.PI / 180, ej = V(0, -Math.cos(r), Math.sin(r)); arr.push({ q: marco(ej, y, V(-1, 0, 0)), ej, ap: 1 }); }
  } else for (const an of [25, 40, 55]) for (const y of [0, .3, .6]) {   // de abajo: los dedos cruzan el guardamanos en diagonal
    const r = an * Math.PI / 180, fd = V(Math.sin(r), .15, -Math.cos(r)).normalize(), yb = V(-Math.sin(y) * Math.cos(r), -Math.cos(y), -Math.sin(y) * Math.sin(r)), Z = fd.clone().negate(), X = yb.clone().cross(Z).normalize(), Y = Z.clone().cross(X);
    arr.push({ q: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)).multiply(Kq.clone().invert()), ab: 1 });
  }
  const cand = [];
  for (const s of arr) {
    e.q.copy(s.q); e.t = der ? [.75, .2, .35, .3, 0, 1] : [.45, .1, .2, .15, 0, .8]; e.f = new Array(16).fill(.1); const off = A0.clone().applyQuaternion(e.q), Yw = Yp.clone().applyQuaternion(e.q);
    let c0;
    if (der) { e.p.set(0, 0, 0); H.fk(); const k = H.hueso('point1').sub(e.p); c0 = G.clone().add(V(.026, .006, .062 * a.hs)).sub(k); e.p.copy(c0); }
    else if (s.ap) e.p.copy(spec.ref).sub(off); else if (s.ab) { let y = -.3; while (y < .1 && C.d(0, y, spec.izq.z) > .001) y += .002; e.p.set(0, y - .02 * a.hs, spec.izq.z).sub(off); }
    else e.p.set(-.03, spec.izq.y, spec.izq.z + .01).sub(off);
    // se retira por el dorso hasta no chocar
    H.fk(); for (let k = 0; k < 24 && H.min(CG, H.pocos.palma, .002).m < -.002; k++) { e.p.addScaledVector(Yw, .003); H.fk(); }
    const r = evalua(0); cand.push({ c: r.c, p: e.p.clone(), q: e.q.clone(), p0: e.p.clone(), q0: e.q.clone() });
  }
  cand.sort((x, y) => x.c - y.c); const top = cand.slice(0, 3), dq = new T.Quaternion(), eu = new T.Euler();
  const busca = (k, n, sp, sr) => { for (let it = 0; it < n; it++) { const u = 1 - it / n * .85; e.p.copy(k.p).add(v.set(g3(), g3(), g3()).multiplyScalar(sp * u)); e.q.copy(dq.setFromEuler(eu.set(g3() * sr * u, g3() * sr * u, g3() * sr * u))).multiply(k.q); const r = evalua(0).c + e.p.distanceToSquared(k.p0) * (der ? .02 : .12) + e.q.angleTo(k.q0) ** 2 * .0006; if (r < k.c) { k.c = r; k.p.copy(e.p); k.q.copy(e.q); } } };
  top.forEach((k) => { k.c = 1e9; busca(k, +process.env.N1 || 70, .02, .4); }); top.sort((x, y) => x.c - y.c); busca(top[0], +process.env.N2 || 160, .008, .16);
  e.p.copy(top[0].p); e.q.copy(top[0].q); const fin = evalua(1); pulgar(H, CG, der, 1, spec); H.fk();
  // medida final con todos los vértices y distancia exacta
  const med = (l) => { let m = 1, n = 0; for (const i of l) { H.vert(i, v); const d = C.exacta(v.x, v.y, v.z); if (d < m) m = d; if (d < -.003) n++; } return { m: +(m * 1000).toFixed(1), n }; };
  const rep = { palma: med(H.grupo.palma) }; for (const d of ['thumb', ...DED]) rep[d] = med([1, 2, 3].flatMap((k) => H.grupo[d + k] || []));
  const r4 = (x) => +x.toFixed(4);
  return { H, d: { p0: a.p0.map(r4), p: e.p.toArray().map(r4), q: e.q.toArray().map((x) => +x.toFixed(5)), f: e.f.slice(0, 16).map(r4), t: e.t.map(r4) }, rep: { costo: +(top[0].c * 1e4).toFixed(2), muneca: +(fin.b * 57.3).toFixed(0), gatillo_mm: der ? +(yema(H).distanceTo(G) * 1000).toFixed(1) : undefined, ...rep } };
}

const sal = {}, t0 = Date.now();
for (const n of LISTA.split(',')) {
  const a = datos.armas[n], sp = ARMAS[n]; if (!a || a.err || !sp) continue; const C = new Campo(a.P, a.I);
  const tapa = (P, I) => { const [z0, z1, y0, y1] = sp.gm, b = P.length / 3; for (const x of [-.006, .006]) for (const y of [y0, y1]) for (const z of [z0, z1]) P.push(x, y, z); I.push(...[0, 1, 3, 0, 3, 2, 4, 7, 5, 4, 6, 7, 0, 5, 1, 0, 4, 5, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3].map((k) => k + b)); return new Campo(P, I); };
  const CG = tapa(a.P.slice(), a.I.slice()), D = resolver(n, 1, C, a.R, sp, true, CG); let CI = CG;
  if (sp.izq.tipo === 'apoyo') { // la mano derecha pasa a ser parte del obstáculo
    const P = a.P.slice(), I = a.I.slice(), M = D.H.M, b = P.length / 3, v = V(0, 0, 0); for (let i = 0; i < M.pos.length / 3; i++) { D.H.vert(i, v); P.push(v.x, v.y, v.z); } const en = new Set(D.H.todos); for (let i = 0; i < M.idx.length; i += 3) if (en.has(M.idx[i]) && en.has(M.idx[i + 1]) && en.has(M.idx[i + 2])) I.push(M.idx[i] + b, M.idx[i + 1] + b, M.idx[i + 2] + b);
    CI = tapa(P, I); const m = D.H.hueso('middle2').lerp(D.H.hueso('ring2'), .5); sp.ref = V(-.045, m.y, m.z + .02);
  }
  const Iz = resolver(n, -1, CI, a.L, sp, false, CI); sal[n] = { D: D.d, I: Iz.d }; console.log(n, ((Date.now() - t0) / 1000 | 0) + 's', '\n  D', JSON.stringify(D.rep), '\n  I', JSON.stringify(Iz.rep)); fs.writeFileSync(FS, JSON.stringify(sal));
}
