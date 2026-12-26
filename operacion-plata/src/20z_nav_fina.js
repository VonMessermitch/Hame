'use strict';
/* CAMINOS CON PAREDES FINAS · la grilla de 20_mundo solo mira el centro de cada celda: una pared de 20 cm entre dos centros no existía y el camino la atravesaba, y una
   puerta cuyo umbral no caía en un centro quedaba tapada. con MUN.navFina = 1 antes de hacerNav se agrega a la misma grilla
   (va por marca y no por argumento porque hay varios módulos que envuelven hacerNav(p)):
     N.F  celda usable aunque su centro esté tapado (N.px / N.pz guardan el punto libre más cercano al centro)
     N.E  paso hacia +x (2k) y +z (2k+1): 0 abierto, 1 pared, 2 hay puerta y N.U tiene el umbral
   Atravesar pared cuesta caro en vez de estar prohibido, así ningún destino se queda sin camino. N.C no cambia: los demás sistemas la leen igual. */
const NAVF_PARED = 40;
function navFina() {
  const N = MUN.nav, { x0, z0, n, w, h, C } = N, t = w * h, F = N.F = new Uint8Array(C), E = N.E = new Uint8Array(t * 2), U = N.U = new Map(), px = N.px = new Float32Array(t), pz = N.pz = new Float32Array(t), Y = new Float32Array(t);
  const tapa = (x, z, y, m) => { for (const b of enCel(x, z)) { if (b.mov || b.y1 <= y + .56 || b.y0 >= y + 1.7 || b.pasa) continue; const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) < b.hw + m && Math.abs(dx * b.s + dz * b.c) < b.hd + m) return true; } return false; };
  const alt = (x, z) => MUN.navY ? MUN.navY(x, z) : MUN.alt(x, z);
  for (let k = 0; k < t; k++) {
    const x = px[k] = x0 + (k % w + .5) * n, z = pz[k] = z0 + ((k / w | 0) + .5) * n; Y[k] = alt(x, z); if (!C[k] || MUN.veda && MUN.veda(x, z)) continue;
    let mj = 9; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) { const a = i * n * .22, b = j * n * .22, d = a * a + b * b; if (d < mj && !tapa(x + a, z + b, Y[k], .34) && !(MUN.veda && MUN.veda(x + a, z + b))) { mj = d; F[k] = 0; px[k] = x + a; pz[k] = z + b; } }
  }
  const libre = (ax, az, bx, bz, y) => { const m = Math.ceil(hyp(ax - bx, az - bz) / .32); for (let i = 1; i < m; i++) if (tapa(lerp(ax, bx, i / m), lerp(az, bz, i / m), y, .27)) return false; return true; };
  for (let k = 0; k < t; k++) { if (F[k]) continue; for (let e = 0; e < 2; e++) {
    if (e ? k + w >= t : k % w === w - 1) continue; const q = k + (e ? w : 1); if (F[q]) continue; const y = Y[k], ax = px[k], az = pz[k], bx = px[q], bz = pz[q]; if (libre(ax, az, bx, bz, y)) continue;
    /* ¿hay puerta cerca? se corre el punto medio hacia los lados y se toma el centro del hueco más ancho */ let r = 0, mr = 0, mu = 0; const mx = (ax + bx) / 2, mz = (az + bz) / 2, L = 7, s = n * 1.1 / L;
    for (let i = -L; i <= L + 1; i++) { const x = mx + (e ? i * s : 0), z = mz + (e ? 0 : i * s); if (i <= L && !tapa(x, z, y, .27) && libre(ax, az, x, z, y) && libre(x, z, bx, bz, y)) r++; else { if (r > mr) { mr = r; mu = i - 1 - (r - 1) / 2; } r = 0; } }
    E[k * 2 + e] = mr ? 2 : 1; if (mr) U.set(k * 2 + e, [mx + (e ? mu * s : 0), mz + (e ? 0 : mu * s)]);
  } }
}
{ const h0 = hacerNav; hacerNav = function (paso) { h0(paso); if (MUN.navFina) navFina(); }; const l0 = limpiarMundo; limpiarMundo = function () { l0(); MUN.navFina = 0; }; }
/* arista entre dos celdas vecinas por lado */ const navEj = (N, a, b) => { const m = Math.min(a, b); return m * 2 + (Math.abs(a - b) === 1 ? 0 : 1); };
{ const r0 = ruta; ruta = function (ax, az, bx, bz) {
  const N = MUN.nav; if (!N || !N.F) return r0(ax, az, bx, bz); const { w, h, F, E, U, px, pz } = N;
  const cerca = (x, z) => { const k = navK(x, z); let m = -1, d = 1e9; for (let r = 0; r < 10 && m < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const X = k % w + i, Z = (k / w | 0) + j, q = Z * w + X; if (X < 0 || Z < 0 || X >= w || Z >= h || F[q]) continue; const e = hyp(px[q] - x, pz[q] - z); if (e < d) { d = e; m = q; } } return m; };
  const a = cerca(ax, az), b = cerca(bx, bz); if (a < 0 || b < 0) return null; if (a === b) return [[bx, bz]];
  N.mk++; const M = N.mk * 2, bi = b % w, bj = b / w | 0, H = (k) => { const x = Math.abs(k % w - bi), z = Math.abs((k / w | 0) - bj); return Math.max(x, z) + .414 * Math.min(x, z); }; _hp.length = 0; N.g[a] = 0; N.v[a] = M; N.de[a] = -1; hpush(a, H(a)); let n = 0, ok = 0;
  while (_hp.length && n++ < 26000) { const k = hpop(); if (N.v[k] === M + 1) continue; N.v[k] = M + 1; if (k === b) { ok = 1; break; } const x = k % w, z = k / w | 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { if (!i && !j) continue; const X = x + i, Z = z + j; if (X < 0 || Z < 0 || X >= w || Z >= h) continue; const q = Z * w + X; if (F[q] || N.v[q] === M + 1) continue; let c = 1;
      if (i && j) { const u = z * w + X, v = Z * w + x; if (F[u] || F[v] || E[navEj(N, k, u)] || E[navEj(N, k, v)] || E[navEj(N, u, q)] || E[navEj(N, v, q)]) continue; c = 1.414; } else { const e = E[navEj(N, k, q)]; if (e) c = e === 1 ? NAVF_PARED : 1.3; }
      const g = N.g[k] + c; if (N.v[q] === M && N.g[q] <= g) continue; N.v[q] = M; N.g[q] = g; N.de[q] = k; hpush(q, g + H(q)); } }
  if (!ok) return null; const L = []; for (let k = b; k >= 0; k = N.de[k]) L.push(k); L.reverse();
  /* recta sin tocar pared ni celdas corridas */ const lin = (p, q) => { const x = p % w, z = p / w | 0, X = q % w, Z = q / w | 0, m = Math.max(Math.abs(X - x), Math.abs(Z - z)) * 2; let u = p; for (let i = 1; i <= m; i++) { const v = Math.round(lerp(z, Z, i / m)) * w + Math.round(lerp(x, X, i / m)); if (v === u) continue; if (N.C[v]) return false; const du = v % w - u % w, dv = (v / w | 0) - (u / w | 0); if (du && dv) { const s = u + du, t = u + dv * w; if (N.C[s] || N.C[t] || E[navEj(N, u, s)] || E[navEj(N, u, t)] || E[navEj(N, s, v)] || E[navEj(N, t, v)]) return false; } else if (E[navEj(N, u, v)]) return false; u = v; } return true; };
  const S = []; let i = 0; while (i < L.length - 1) { let j = Math.min(L.length - 1, i + 24); while (j > i + 1 && !lin(L[i], L[j])) j--; if (j === i + 1 && Math.abs((L[i] % w) - (L[j] % w)) + Math.abs((L[i] / w | 0) - (L[j] / w | 0)) === 1) { const u = U.get(navEj(N, L[i], L[j])); if (u) S.push([u[0], u[1]]); } S.push([px[L[j]], pz[L[j]]]); i = j; }
  if (!N.C[navK(bx, bz)]) S[S.length - 1] = [bx, bz]; return S;
}; }
