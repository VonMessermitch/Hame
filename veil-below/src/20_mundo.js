/* MUNDO · mapa tallado a mano en celdas de 1 m (suelo, techo, estilo, rampa), con arquitectura ORUN_ARQ, planchas y luz horneada.
   Colisión: celdas + cajas. Navegación: YUKA.Graph / AStar sobre las mismas celdas. */
'use strict';
const W = 120, H = 140, N = W * H, ABISMO = -48;
const M = { fl: new Float32Array(N).fill(NaN), ce: new Float32Array(N), rx: new Float32Array(N), rz: new Float32Array(N), st: new Uint8Array(N), blk: new Uint8Array(N), ab: new Uint8Array(N), br: new Uint8Array(N), visto: new Uint8Array(N), cols: [], grid: new Map(), luces: [], sec: {}, grupo: new T.Group(), ver: 0 };
const ix = (x, z) => (z | 0) * W + (x | 0), dentro = (x, z) => x >= 0 && z >= 0 && x < W && z < H;
/* estilos: 1 mina  2 Orun  3 caverna  4 Orun húmedo */
function tallar(x0, z0, x1, z1, y, h, st) { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const i = ix(x, z); M.fl[i] = y; M.ce[i] = y + h; M.st[i] = st; M.rx[i] = M.rz[i] = 0; } }
function rampa(x0, z0, x1, z1, eje, ya, yb, h, st) { const L = eje === 'x' ? x1 - x0 : z1 - z0, k = (yb - ya) / L; for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const i = ix(x, z), t = (eje === 'x' ? x - x0 : z - z0) + .5; M.fl[i] = ya + k * t; M.ce[i] = ya + k * t + h; M.st[i] = st; M.rx[i] = eje === 'x' ? k : 0; M.rz[i] = eje === 'z' ? k : 0; } }
function cueva(cx, cz, rx, rz, y, h, st) { for (let z = (cz - rz - 2) | 0; z < cz + rz + 2; z++) for (let x = (cx - rx - 2) | 0; x < cx + rx + 2; x++) { const d = ((x + .5 - cx) / rx) ** 2 + ((z + .5 - cz) / rz) ** 2, i = ix(x, z); if (d < .86 + ruido(x * .33, 1, z * .33) * .3 && isNaN(M.fl[i])) { M.fl[i] = y; M.ce[i] = y + h * (1 - .45 * d); M.st[i] = st || 3; } } }
function solido(x0, z0, x1, z1) { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) M.fl[ix(x, z)] = NaN; }
function trazar() {
  tallar(52, 126, 68, 136, 0, 5, 1); tallar(58, 110, 62, 126, 0, 3.3, 1);                      /* A jaula · B galería */
  cueva(59, 104, 12, 7, 0, 6.5); tallar(40, 102, 49, 105, 0, 3.1, 1); cueva(33, 102, 9.5, 7.5, 0, 5.6);   /* C cruce · D campamento Rezek */
  rampa(57, 86, 62, 98, 'z', -6, 0, 5, 2); tallar(48, 72, 71, 86, -6, 8, 2);                    /* E escalera · F antecámara */
  tallar(38, 77, 48, 80, -6, 4, 2); tallar(20, 68, 38, 86, -6, 5, 4);                           /* G osario */
  [[25, 72, 27, 75], [25, 79, 27, 82], [31, 72, 33, 75], [31, 79, 33, 82]].forEach((s) => solido(...s));
  tallar(22, 60, 25, 68, -6, 3.4, 4); rampa(22, 48, 25, 60, 'z', -12, -6, 3.4, 4); tallar(22, 40, 25, 48, -12, 3.4, 4); tallar(8, 20, 27, 40, -12, 9, 2);   /* pasaje · L archivo */
  tallar(71, 77, 80, 80, -6, 4, 2); tallar(80, 68, 98, 88, -6, 11, 2);                          /* H capilla */
  rampa(88, 88, 91, 97, 'z', -6, -4, 3.4, 3); cueva(90, 104, 11.5, 8.5, -4, 6.4); rampa(70, 103, 81, 106, 'x', 0, -4, 3.3, 1);   /* puesto drunvak · túnel */
  rampa(55, 60, 64, 72, 'z', -12, -6, 9, 2);                                                   /* I gran escalinata */
  tallar(34, 18, 85, 60, -12, 22, 2); tallar(48, 18, 71, 26, -10.5, 20.5, 2); rampa(54, 26, 65, 29, 'z', -10.5, -12, 21, 2);      /* J Nave del Eco */
  for (let z = 34; z < 44; z++) for (let x = 34; x < 85; x++) { const i = ix(x, z), p = x >= 57 && x < 62, q = x >= 38 && x < 40; if (p || q) { M.br[i] = p ? 1 : 2; } else { M.fl[i] = ABISMO; M.ab[i] = 1; } }
  tallar(57, 14, 62, 18, -10.5, 5, 2); tallar(48, 2, 71, 14, -10.5, 11, 2);                      /* K sepulcro */
  tallar(27, 26, 34, 29, -12, 4.2, 2); tallar(85, 28, 95, 31, -12, 5, 2);
  tallar(95, 12, 114, 48, -12, 9.5, 3); tallar(104, 2, 109, 12, -12, 5.5, 1); tallar(98, 17, 103, 39, -11.24, 8.7, 2); rampa(98, 15, 103, 17, 'z', -12, -11.24, 9.4, 2); rampa(98, 39, 103, 41, 'z', -11.24, -12, 9.4, 2);                    /* M estación */
  rampa(102, 48, 106, 54, 'z', -12, -14, 5, 3); cueva(105, 61, 10.5, 9, -14, 13); rampa(107, 68, 110, 82, 'z', -14, -6, 4, 3); tallar(98, 82, 110, 85, -6, 4, 3);   /* N caverna pálida */
}
/* altura exacta del suelo (con rampa) */
function sueloC(x, z) { if (!dentro(x, z)) return NaN; const i = ix(x, z); return M.fl[i] + M.rx[i] * (x - Math.floor(x) - .5) + M.rz[i] * (z - Math.floor(z) - .5); }
function techoC(x, z) { const i = ix(x, z); return M.ce[i] + M.rx[i] * (x - Math.floor(x) - .5) + M.rz[i] * (z - Math.floor(z) - .5); }
function caja(x, z, hw, hd, y0, y1, o) { const c = Object.assign({ x, z, hw, hd, y0, y1 }, o); M.cols.push(c); for (let a = Math.floor((x - hw) / 4); a <= Math.floor((x + hw) / 4); a++) for (let b = Math.floor((z - hd) / 4); b <= Math.floor((z + hd) / 4); b++) { const k = a + b * 64; (M.grid.get(k) || M.grid.set(k, []).get(k)).push(c); } return c; }
function quitarCaja(c) { c.off = true; M.ver++; }
const cerca = (x, z) => M.grid.get(Math.floor(x / 4) + Math.floor(z / 4) * 64) || [];
/* suelo pisable bajo unos pies a cota y */
function piso(x, z, y) { let s = sueloC(x, z); if (isNaN(s)) return NaN; for (const c of cerca(x, z)) if (!c.off && Math.abs(x - c.x) < c.hw && Math.abs(z - c.z) < c.hd && c.y1 <= y + .4 && c.y1 > s) s = c.y1; return s; }
const OCT = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [Math.cos(i * PI / 4), Math.sin(i * PI / 4)]);
function libre(x, z, y, r, alto, paso) {
  for (const [a, b] of OCT) { const X = x + a * r, Z = z + b * r; if (!dentro(X, Z)) return false; const i = ix(X, Z), s = M.fl[i]; if (isNaN(s) || M.blk[i]) return false; if (sueloC(X, Z) > y + (paso || .6)) return false; if (M.ce[i] < y + alto) return false; }
  for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) for (const c of cerca(x + dx, z + dz)) { if (c.off || c.y1 <= y + .4 || c.y0 >= y + alto) continue; if (Math.abs(x - c.x) < c.hw + r * .9 && Math.abs(z - c.z) < c.hd + r * .9) return false; }
  return true;
}
function mover(o, dx, dz, r, alto, sinCaer) {
  const n = Math.max(1, Math.ceil(hyp(dx, dz) / .25)); let ok = true; dx /= n; dz /= n;
  for (let k = 0; k < n; k++) {
    const f = (x, z) => libre(x, z, o.y, r, alto) && !(sinCaer && sueloC(x, z) < o.y - 1.3);
    if (f(o.x + dx, o.z + dz)) { o.x += dx; o.z += dz; } else { ok = false; if (f(o.x + dx, o.z)) o.x += dx; else if (f(o.x, o.z + dz)) o.z += dz; }
  } return ok;
}
/* línea de vista */
function ve(ax, ay, az, bx, by, bz) {
  const d = hyp(bx - ax, by - ay, bz - az), n = Math.ceil(d / .45); for (let k = 1; k < n; k++) { const t = k / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t, i = ix(x, z); if (!dentro(x, z) || isNaN(M.fl[i]) || M.blk[i] || y < M.fl[i] - (M.br[i] ? 40 : .3) || y > M.ce[i] + .3) return false; if (k % 2) for (const c of cerca(x, z)) if (!c.off && c.y1 - c.y0 > 1.5 && Math.abs(x - c.x) < c.hw && Math.abs(z - c.z) < c.hd && y > c.y0 && y < c.y1) return false; } return true;
}
/* ------------------------------------------------------------------ navegación (Yuka) */
const NAV = { g: null, ver: -1, ult: 0 };
function navLibre(i) { return !isNaN(M.fl[i]) && !M.blk[i] && !M.ab[i] && !M.nb[i]; }
function navArmar() {
  M.nb = new Uint8Array(N); for (const c of M.cols) { if (c.off || c.y1 - c.y0 < .45) continue; for (let z = Math.floor(c.z - c.hd - .2); z <= c.z + c.hd + .2; z++) for (let x = Math.floor(c.x - c.hw - .2); x <= c.x + c.hw + .2; x++) if (dentro(x, z) && Math.abs(x + .5 - c.x) < c.hw + .3 && Math.abs(z + .5 - c.z) < c.hd + .3 && Math.abs(M.fl[ix(x, z)] - c.y0) < 1.6) M.nb[ix(x, z)] = 1; }
  const g = new YUKA.Graph(); g.digraph = true;
  for (let i = 0; i < N; i++) if (navLibre(i)) g.addNode(new YUKA.NavNode(i, new YUKA.Vector3(i % W + .5, M.fl[i], (i / W | 0) + .5)));
  for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) { const i = z * W + x; if (!navLibre(i)) continue; let pared = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!navLibre(i + a + b * W)) pared = .7;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const j = i + a + b * W; if (!navLibre(j) || Math.abs(M.fl[i] - M.fl[j]) > .75) continue; if (a && b && !(navLibre(i + a) && navLibre(i + b * W))) continue; g.addEdge(new YUKA.Edge(i, j, hyp(a, b) + pared)); } }
  NAV.g = g; NAV.ver = M.ver;
}
function nodoCerca(x, z) { let i = ix(x, z); if (NAV.g.hasNode(i)) return i; for (let r = 1; r < 4; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const X = x + a, Z = z + b; if (dentro(X, Z) && NAV.g.hasNode(ix(X, Z)) && Math.abs(M.fl[ix(X, Z)] - (isNaN(M.fl[i]) ? M.fl[ix(X, Z)] : M.fl[i])) < 2.5) return ix(X, Z); } return -1; }
function camino(ax, az, bx, bz) { if (NAV.ver !== M.ver) navArmar(); const a = nodoCerca(ax, az), b = nodoCerca(bx, bz); if (a < 0 || b < 0) return null; if (a === b) return [[bx, bz]]; const s = new YUKA.AStar(NAV.g, a, b).search(); if (!s.found) return null; return s.getPath().slice(1).map((i) => [i % W + .5, (i / W | 0) + .5]); }
/* ------------------------------------------------------------------ luz horneada */
function luz(x, y, z, r, cal, fri, dia) { M.luces.push({ x, y, z, r, c: cal || 0, f: fri || 0, d: dia || 0 }); }
function luzEn(x, y, z, nx, ny, nz, out, rapido) {
  let c = 0, f = 0, d = 0; for (const L of M.luces) { const dx = L.x - x, dy = L.y - y, dz = L.z - z, q = dx * dx + dy * dy + dz * dz; if (q > L.r * L.r) continue; const D = Math.sqrt(q) + .001; let k = (1 - D / L.r); k *= k; if (nx || ny || nz) k *= Math.max(0, .3 + .7 * (dx * nx + dy * ny + dz * nz) / D); if (k < .01) continue; if (!rapido && !ve(x + nx * .3, y + ny * .3, z + nz * .3, L.x, L.y, L.z)) continue; c += L.c * k; f += L.f * k; d += L.d * k; }
  out[0] = c; out[1] = f; out[2] = d; return out;
}
function hornear(g) { const p = g.attributes.position, n = g.attributes.normal, b = new Float32Array(p.count * 3), o = [0, 0, 0], cache = new Map(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = n.getX(i), c = n.getY(i), e = n.getZ(i), k = ((x * 4 | 0) * 73856093) ^ ((y * 4 + 400 | 0) * 19349663) ^ ((z * 4 | 0) * 83492791) ^ ((a * 3 + 4 | 0) * 7 + (c * 3 + 4 | 0) * 71 + (e * 3 + 4 | 0) * 711); let v = cache.get(k); if (!v) { luzEn(x, y, z, a, c, e, o); cache.set(k, v = [o[0], o[1], o[2]]); } b[i * 3] = v[0]; b[i * 3 + 1] = v[1]; b[i * 3 + 2] = v[2]; } g.setAttribute('bk', new T.BufferAttribute(b, 3)); return g; }
/* ------------------------------------------------------------------ malla del terreno por sectores de 20 m */
const CH = 20, sec = (x, z) => { const k = Math.floor(x / CH) + '_' + Math.floor(z / CH); let s = M.sec[k]; if (!s) { s = M.sec[k] = { g: new T.Group(), x: (Math.floor(x / CH) + .5) * CH, z: (Math.floor(z / CH) + .5) * CH, b: ORUN_ARQ.batch({ det: 1, seed: 5 }), m: new Monton(), t: {} }; s.b.col = null; M.grupo.add(s.g); } return s; };
/* texturas propias (canvas, repetibles): roca estratificada y madera vieja */
const TEXP = {}; function texPropia(k) {
  if (TEXP[k]) return TEXP[k]; const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S), d = im.data, per = (n, X, Y, s) => { const f = (t) => t * t * (3 - 2 * t), a = Math.floor(X), b = Math.floor(Y), u = f(X - a), v = f(Y - b), h = (i, j) => n3(((i % n) + n) % n + s, ((j % n) + n) % n, s * 3.7); return lerp(lerp(h(a, b), h(a + 1, b), u), lerp(h(a, b + 1), h(a + 1, b + 1), u), v); };
  const alt = new Float32Array(S * S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = i / S, v = j / S; let q; if (k === 'roca') { let a = 0, w = .5; const wx = per(4, u * 4, v * 4, 9) * .5; for (let o = 0; o < 5; o++) { const n = 4 << o, e = per(n, (u + wx * .22) * n, v * n, 11 + o); a += w * (o < 3 ? 1 - Math.abs(e * 2 - 1) : e); w *= .56; } q = a * .85; } else { const n = per(4, u * 4, v * 2, 5); q = .45 + .22 * Math.sin((u * 14 + n * 3.4) * 6.283) * per(16, u * 16, v * 4, 6) + .3 * per(128, u * 128, v * 6, 7) - (per(32, u * 32, v * 3, 8) > .84 ? .3 : 0); } alt[j * S + i] = q; }
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = (j * S + i) * 4, a = alt[j * S + i], g = a - alt[((j + 2) % S) * S + (i + 1) % S]; let l = k === 'roca' ? .36 + a * .42 + g * 2.6 : .42 + a * .5 + g * .5; l *= .93 + n3(i, j, 1) * .14; l = cl(l, .08, 1) * 255; d[o] = l; d[o + 1] = l * .975; d[o + 2] = l * .94; d[o + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return TEXP[k] = t; }
const TX = { 1: ['roca', 0xc0a488, 3.4], 2: ['sil', 0x8f8c84, 5], 3: ['roca', 0xa6a8ae, 4.6], 4: ['mus', 0x7e8678, 5] };
function mallaTerreno() {
  const des = (x, y, z, k) => [(ruido(x * .55, y * .55, z * .55) - .5) * k, (ruido(x * .5 + 9, y * .4, z * .5) - .5) * k, (ruido(x * .55, y * .55 + 5, z * .55 + 3) - .5) * k];
  const col = new T.Color(), esRoca = (x, z) => { if (!dentro(x, z)) return 1; const i = ix(x, z); return isNaN(M.fl[i]) || M.st[i] === 1 || M.st[i] === 3; };
  /* un vértice de roca se desplaza (igual para suelo, pared y techo: sin grietas) salvo donde toca sillería */
  const suelta = (X, Z) => { const x = Math.round(X), z = Math.round(Z); return esRoca(x, z) && esRoca(x - 1, z) && esRoca(x, z - 1) && esRoca(x - 1, z - 1); };
  /* techo de caverna: altura promedio de las celdas que comparten la esquina */
  const CE = (i, x, z, X, Z) => { if (M.st[i] === 3 && !M.rx[i] && !M.rz[i]) { let a = 0, n = 0; for (const [p, q] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { if (!dentro(X + p, Z + q)) continue; const j = ix(X + p, Z + q); if (M.st[j] === 3 && !isNaN(M.fl[j]) && !M.rx[j] && !M.rz[j] && Math.abs(M.fl[j] - M.fl[i]) < .1) { a += M.ce[j]; n++; } } return a / n; } return M.ce[i] + M.rx[i] * (X - x - .5) + M.rz[i] * (Z - z - .5); };
  function quad(x, z, st, A, nx, ny, nz, uv, osc) {
    const s = sec(x, z), b = s.t[st] || (s.t[st] = { p: [], n: [], u: [], c: [], i: [], v: 0 }), t = TX[st], roc = st === 1 || st === 3; col.setHex(t[1]);
    for (const q of A) { let [X, Y, Z] = q; if (roc && suelta(X, Z)) { const d = des(X, Y, Z, st === 1 ? .42 : .85); X += d[0]; Z += d[2]; if (q[3]) Y -= Math.abs(d[1]) * 1.5; }
      b.p.push(X, Y, Z); b.n.push(nx, ny, nz); b.u.push(uv === 'y' ? X / t[2] : (nx ? Z : X) / t[2], uv === 'y' ? Z / t[2] : Y / t[2]); const k = (osc ? osc(q) : 1) * (.82 + .3 * ruido(X * .7, Y * .7, Z * .7)); b.c.push(col.r * k, col.g * k, col.b * k); }
    const v = b.v, a = A[0], q = A[1], w = A[2], cx = (q[1] - a[1]) * (w[2] - a[2]) - (q[2] - a[2]) * (w[1] - a[1]), cy = (q[2] - a[2]) * (w[0] - a[0]) - (q[0] - a[0]) * (w[2] - a[2]), cz = (q[0] - a[0]) * (w[1] - a[1]) - (q[1] - a[1]) * (w[0] - a[0]);
    if (cx * nx + cy * ny + cz * nz > 0) b.i.push(v, v + 1, v + 2, v, v + 2, v + 3); else b.i.push(v, v + 2, v + 1, v, v + 3, v + 2); b.v += 4;
  }
  const pared = (x, z, st, X0, Z0, X1, Z1, lo0, lo1, hi0, hi1, nx, nz, base, cima) => { const al = Math.max(hi0 - lo0, hi1 - lo1); if (al < .03) return; const n = Math.max(1, Math.ceil(al / 2.2)); for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n; quad(x, z, st, [[X0, lerp(lo0, hi0, a), Z0], [X1, lerp(lo1, hi1, a), Z1], [X1, lerp(lo1, hi1, b), Z1, cima && k === n - 1], [X0, lerp(lo0, hi0, b), Z0, cima && k === n - 1]], nx, 0, nz, 'p', (q) => cl(.45 + (q[1] - base) * .35, .45, 1) * cl(1.1 - (q[1] - base) * .035, .55, 1)); } };
  const abierta = (x, z) => dentro(x, z) && !isNaN(M.fl[ix(x, z)]);
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const i = ix(x, z); if (isNaN(M.fl[i])) continue; const st = M.st[i], puente = M.br[i], f0 = puente ? ABISMO : M.fl[i], rX = puente ? 0 : M.rx[i], rZ = puente ? 0 : M.rz[i], c0 = M.ce[i];
    const F = (a, b) => f0 + rX * (a - .5) + rZ * (b - .5), C = (a, b) => CE(i, x, z, x + a, z + b);
    let bord = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!abierta(x + a, z + b)) bord = 1;
    const so = (q) => { let k = 1; for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (!abierta(Math.round(q[0]) + a, Math.round(q[2]) + b)) k -= .17; return Math.max(.4, k); };
    if (f0 > ABISMO) { if (rX || rZ) { const n = 2; for (let k = 0; k < n; k++) { const t = (k + .5) / n, y = rZ ? F(.5, t) : F(t, .5), dn = Math.abs(rX || rZ) / n, a = k / n, b = (k + 1) / n; const Q = rZ ? [[x, y, z + a], [x + 1, y, z + a], [x + 1, y, z + b], [x, y, z + b]] : [[x + a, y, z], [x + b, y, z], [x + b, y, z + 1], [x + a, y, z + 1]]; quad(x, z, st, Q, 0, 1, 0, 'y', so); const sube = (rZ || rX) > 0, e = sube ? a : b; if (rZ) quad(x, z, st, [[x, y - dn, z + e], [x + 1, y - dn, z + e], [x + 1, y, z + e], [x, y, z + e]], 0, 0, sube ? -1 : 1, 'p', () => .62); else quad(x, z, st, [[x + e, y - dn, z], [x + e, y - dn, z + 1], [x + e, y, z + 1], [x + e, y, z]], sube ? -1 : 1, 0, 0, 'p', () => .62); } } else quad(x, z, st, [[x, f0, z], [x + 1, f0, z], [x + 1, f0, z + 1], [x, f0, z + 1]], 0, 1, 0, 'y', so); }
    quad(x, z, st, [[x, C(0, 0), z, 1], [x + 1, C(1, 0), z, 1], [x + 1, C(1, 1), z + 1, 1], [x, C(0, 1), z + 1, 1]], 0, -1, 0, 'y', () => .7);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X0 = a > 0 ? x + 1 : x, Z0 = b > 0 ? z + 1 : z, X1 = a ? X0 : x + 1, Z1 = b ? Z0 : z + 1, u0 = X0 - x, v0 = Z0 - z, u1 = X1 - x, v1 = Z1 - z, lo0 = F(u0, v0), lo1 = F(u1, v1), hi0 = C(u0, v0), hi1 = C(u1, v1);
      if (!abierta(x + a, z + b)) { pared(x, z, st, X0, Z0, X1, Z1, lo0, lo1, hi0, hi1, -a, -b, f0, 1); continue; }
      const j = ix(x + a, z + b), pj = M.br[j], g0 = pj ? ABISMO : M.fl[j], jx = pj ? 0 : M.rx[j], jz = pj ? 0 : M.rz[j], U = (p, q) => [g0 + jx * (p - a - .5) + jz * (q - b - .5), CE(j, x + a, z + b, x + p, z + q)], q0 = U(u0, v0), q1 = U(u1, v1);
      if (q0[0] > lo0 + .02 || q1[0] > lo1 + .02) pared(x, z, st, X0, Z0, X1, Z1, lo0, lo1, Math.max(q0[0], lo0), Math.max(q1[0], lo1), -a, -b, f0);
      if (q0[1] < hi0 - .02 || q1[1] < hi1 - .02) pared(x, z, st, X0, Z0, X1, Z1, Math.min(q0[1], hi0), Math.min(q1[1], hi1), hi0, hi1, -a, -b, f0, 1);
    }
  }
}
const MATS = {};
function matTerreno(st) { return MATS[st] || (MATS[st] = matPhong({ map: TX[st][0] === 'roca' ? texPropia('roca') : ORUN_ARQ.tex(TX[st][0]), vertexColors: true, shininess: st === 4 ? 30 : 8, specular: st === 4 ? 0x1c2420 : 0x0a0a0a })); }
function matOrun(k) { if (MATS['o' + k]) return MATS['o' + k]; const o = ORUN_ARQ.mat(k); return MATS['o' + k] = /^o[gch]$/.test(k) ? o : matPhong({ map: o.map, vertexColors: true, side: o.side, alphaTest: o.alphaTest, transparent: o.transparent, polygonOffset: k === 'or', polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); }
function cerrarGrupo(b) { const g = b.build(); g.children.forEach((m) => { const k = ORUN_ARQ.keys, id = Object.keys(k).find((q) => ORUN_ARQ.mat(q) === m.material); if (!/^o[gch]$/.test(id)) hornear(m.geometry); m.material = matOrun(id); m.userData.k = id; }); return g; }
async function cerrarSectores(av) {
  const L = Object.values(M.sec); let n = 0; for (const s of L) {
    for (const st in s.t) { const b = s.t[st], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); if (+st === 1 || +st === 3) { suavizar(g, b.n); } else g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); hornear(g); const m = new T.Mesh(g, matTerreno(+st)); m.receiveShadow = true; s.g.add(m); }
    const g = cerrarGrupo(s.b); g.children.slice().forEach((m) => { m.castShadow = !/^o[gch]$/.test(m.userData.k); m.receiveShadow = m.castShadow; s.g.add(m); });
    s.m.mallas().forEach((m) => { hornear(m.geometry); m.castShadow = m.receiveShadow = true; s.g.add(m); });
    s.g.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } }); s.t = null; s.m = null; if (++n % 4 === 0) await av(n / L.length);
  }
}
/* normales suaves para la roca: promedia por posición */
function suavizar(g, n) { const p = g.attributes.position, m = new Map(), K = (i) => (p.getX(i) * 50 | 0) + ',' + (p.getY(i) * 50 | 0) + ',' + (p.getZ(i) * 50 | 0); g.computeVertexNormals(); const q = g.attributes.normal; for (let i = 0; i < p.count; i++) { const k = K(i), a = m.get(k) || m.set(k, [0, 0, 0]).get(k); a[0] += q.getX(i); a[1] += q.getY(i); a[2] += q.getZ(i); } for (let i = 0; i < p.count; i++) { const a = m.get(K(i)), l = hyp(...a) || 1; q.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } }
/* ------------------------------------------------------------------ adornos */
const A = ORUN_ARQ, dec = (f, o) => { const s = sec(o.x === undefined ? (o.x0 + o.x1) / 2 : o.x, o.z === undefined ? (o.z0 + o.z1) / 2 : o.z).b; A[f](s, o); };
const pon = (p, x, z, ry, s, o) => { o = o || {}; const y = (o.y === undefined ? sueloC(x, z) : o.y); if (isNaN(y)) { (M.malas = M.malas || []).push([p, x, z]); return; } sec(x, z).m.pon(p, x, y, z, ry || 0, s || 1, o.h || 0, o.rx); if (o.c) caja(x, z, o.c, o.cd || o.c, y, y + (o.a || 1)); };
const bloque = (k, x, y, z, w, h, d, col, ry, rx, rz) => sec(x, z).b.put(k, gB, x, y, z, w, h, d, rx || 0, ry || 0, rz || 0, col, 3, .1);
function fuego(x, y, z, r, i) { luz(x, y + .3, z, r || 10, i || 1.5); M.fuegos.push([x, y, z]); }
function brasero(x, z, tipo, cal, r, i) { const y = sueloC(x, z), h = tipo === 'columna' ? 3.4 : 1.1; dec('brasero', { x, z, y, tipo, color: cal ? 'calido' : 'azul', c: 0 }); if (cal) fuego(x, y + h + .2, z, r, i); else luz(x, y + h + .5, z, r || 10, 0, i || 1.3); caja(x, z, .3, .3, y, y + h); }
function columna(x, z, h, r, glow) { const y = sueloC(x, z); dec('columna', { x, z, y, h, r, glow }); caja(x, z, r * 1.15, r * 1.15, y, y + h); }
function viga(x, y, z, w, h, d, ry, rx, rz, col) { if (!PIEZA.viga) { PIEZA.viga = { geo: gB, map: texPropia('madera') }; } sec(x, z).m.caja(x, y, z, w, h, d, ry, rx, rz, col || 0x9a7a58); }
function puntal(x, z, y, an, al, eje) { for (const s of [-1, 1]) { const X = eje === 'x' ? x : x + s * an / 2, Z = eje === 'x' ? z + s * an / 2 : z; viga(X, y + al / 2, Z, .26, al, .26); } viga(x, y + al - .1, z, eje === 'x' ? .3 : an + .5, .3, eje === 'x' ? an + .5 : .3); }
function rieles(x0, z0, x1, z1, y) { const L = Math.abs(z1 - z0) + Math.abs(x1 - x0), v = Math.abs(z1 - z0) > Math.abs(x1 - x0), n = L / .9 | 0; for (let k = 0; k < n; k++) { const t = (k + .5) / n; viga(lerp(x0, x1, t), y + .03, lerp(z0, z1, t), v ? 1.5 : .2, .07, v ? .2 : 1.5); } for (const s of [-.5, .5]) bloque('ob', (x0 + x1) / 2 + (v ? s : 0), y + .11, (z0 + z1) / 2 + (v ? 0 : s), v ? .07 : L, .1, v ? L : .07, 0x9a9088); }
function vestir() {
  semilla(77); const O = 0x5a4632;
  /* A-D · mina Santa Alda y campamento Rezek */
  for (let z = 112; z < 126; z += 3.4) puntal(60, z, 0, 3.5, 3.05); for (let x = 41.5; x < 49; x += 3.4) puntal(x, 103.5, 0, 2.7, 2.9, 'x');
  for (let x = 72, k = 0; x < 80; x += 3.4, k++) puntal(x, 104.5, sueloC(x, 104.5) - .1, 2.7, 3.1, 'x');
  rieles(60, 128, 60, 100, 0); rieles(61, 104.5, 70, 104.5, 0); viga(60, 4.8, 131, 15, .3, .4, 0); viga(60, 4.8, 127.5, 15, .3, .4, 0); for (const x of [53, 67]) viga(x, 2.4, 131, .35, 4.8, .35, 0);
  fuego(56, 1.4, 127.2, 11, 1.7); viga(56, .5, 127.2, .7, 1, .7, 0); M.faroles.push([56, 1.02, 127.2]); caja(56, 127.2, .4, .4, 0, 1);
  fuego(61.6, 2.2, 118, 8, 1.1); M.faroles.push([61.6, 1.95, 118]); viga(61.8, 1.9, 118, .5, .08, .3, 0);
  for (const [x, z, s] of [[66, 134, 1], [65, 129.3, .8], [54, 134.6, .9]]) { viga(x, .4 * s, z, .9 * s, .8 * s, .9 * s, rs()); caja(x, z, .5 * s, .5 * s, 0, .8 * s); }
  pon('escombro', 50.5, 99.5, .3, 1.1, { c: .9, a: 1.2 }); pon('estalagmita', 66, 99.5, 1, .8, { c: .5, a: 2 }); pon('estalagmita', 53, 109, 2, .6, { c: .4, a: 1.6 }); pon('escombro', 66.6, 107.4, 2, .9, { c: .7, a: 1 });
  luz(33, 1, 101, 9, .85); fuego(33, .3, 101, 8, .9);   /* fogón todavía tibio */ for (let k = 0; k < 7; k++) { const a = k * .9; bloque('os', 33 + Math.cos(a) * .55, .08, 101 + Math.sin(a) * .55, .22, .18, .2, 0x55524e, a); }
  for (const [x, z, r] of [[28, 99.5, .4], [29, 105.6, 2.4], [37.5, 98.6, -.7]]) { for (const s of [-1, 1]) sec(x, z).b.put('os', gB, x + Math.cos(r) * s * .65, .75, z - Math.sin(r) * s * .65, .06, 2, 2.4, 0, r, s * .72, 0x8a8468, 2, .1); caja(x, z, 1, 1.1, 0, 1.4); }
  pon('huesos', 25.6, 103, 1, 1); viga(38.6, .45, 106, 1.5, .1, .8, .3); viga(38.6, .2, 106, .9, .4, .5, .3); caja(38.6, 106, .7, .5, 0, .5); pon('estalagmita', 26, 97.6, 0, .7, { c: .4, a: 1.6 });
  /* E-F · escalera y antecámara */
  for (const z of [88, 92, 96]) for (const s of [0, 1]) dec('brasero', { x: s ? 61.7 : 57.3, z, y: sueloC(60, z) + 2, tipo: 'mural', color: 'azul', ry: s ? -HP : HP, c: 0, r: 1.1 }); luz(59.5, -.2, 92, 8, 0, .75); luz(59.5, -2.6, 87, 8, 0, .7);
  dec('marcoPuerta', { x: 59.5, z: 98.02, y: 0, w: 5, h: 3.8, arco: false });
  for (const [x, z] of [[53, 76], [66, 76], [53, 82], [66, 82]]) columna(x, z, 8, .72, true);
  brasero(56, 79, 'tripode', 1, 11, 1.7); brasero(63, 79, 'tripode', 1, 11, 1.7); pon('guardian', 50, 73.6, 0, .95, { c: .8, a: 4 }); pon('guardian', 69, 73.6, 0, .95, { c: .8, a: 4 });
  dec('relieve', { x: 51.6, z: 85.8, y: -3.2, w: 2.6, tile: 'coronas', ry: PI }); dec('relieve', { x: 67.4, z: 85.8, y: -3.2, w: 2.6, tile: 'emblema', ry: PI }); for (const x of [51.5, 67.5]) dec('estandarte', { x, z: 72.2, y: -4, w: 1.7, h: 5 });
  dec('cornisa', { x0: 48, z0: 72.1, x1: 71, z1: 72.1, y: 1.8, th: .3 }); dec('marcoPuerta', { x: 59.5, z: 72.1, y: -6, w: 9, h: 5.6 }); pon('escombro', 49.3, 84.3, 1, 1, { c: .7, a: 1 });
  /* G · osario */
  for (const [x, z] of [[21.2, 70], [21.2, 76], [21.2, 84], [36.6, 69.4], [36.6, 84.6], [29, 85]]) pon('huesos', x, z, rs() * 6, 1.2 + rs() * .5, { c: .5, a: .6 });
  for (const [x, z, r] of [[29, 71.6, 0], [29, 82.4, 0], [23, 78.5, HP], [35, 78.5, HP]]) pon('sarcofago', x, z, r, 1, { c: r ? 1.2 : .85, cd: r ? .85 : 1.2, a: .85 });
  for (const [x, z, r] of [[26, 71.9, PI], [32, 71.9, PI], [26, 82.1, 0], [32, 82.1, 0]]) dec('placas', { x0: x - 1, x1: x + 1, z0: z, z1: z, y: -5.6, h: 3.6, nx: 0, nz: r ? -1 : 1, pw: 2 });
  for (const [x, z] of [[20.8, 72.6], [20.8, 81.4], [37.3, 73]]) pon('urna', x, z, rs() * 6, .9 + rs() * .3); luz(29, -3.5, 78, 9, 0, .55); dec('veta', { x: 29, y: -5.96, z: 77, w: 5, h: 4, rx: -HP }); pon('hongos', 24, 84.8, 0, .7); pon('hongos', 37, 71, 2, .5);
  for (const [x, z] of [[23.5, 63], [23.5, 54], [23.5, 45]]) { dec('brasero', { x: 22.3, z, y: sueloC(23, z) + 1.6, tipo: 'mural', color: 'azul', ry: HP, c: 0, r: 1 }); luz(22.8, sueloC(23, z) + 2, z, 7, 0, .6); }
  /* H · capilla de la Campana */
  for (const x of [84, 94]) for (const z of [72, 77, 84]) columna(x, z, 11, .6); brasero(86.5, 70.5, 'columna', 1, 13, 1.6); brasero(91.5, 70.5, 'columna', 1, 13, 1.6);
  dec('relieve', { x: 89, z: 68.2, y: -.5, w: 5, tile: 'anillos' }); for (const z of [75, 81]) for (const x of [86.6, 91.4]) { bloque('os', x, -5.6, z, 2.4, .5, .55, 0x6a665e); caja(x, z, 1.2, .27, -6, -5.4); } pon('escombro', 96.4, 86.4, 0, 1, { c: .7, a: 1 }); luz(89, 2, 78, 12, 0, .5);
  /* puesto drunvak */
  fuego(90, -3.7, 104, 13, 1.9); for (let k = 0; k < 8; k++) { const a = k * .785; bloque('os', 90 + Math.cos(a) * .7, -3.9, 104 + Math.sin(a) * .7, .28, .24, .25, 0x4c4844, a); }
  for (const [x, z, r] of [[84.5, 99.6, .5], [96.4, 100, -.6], [96.6, 108.6, .8]]) { dec('pilar', { x, z, y: -4, w: 1, h: 4.4, glow: false }); caja(x, z, .5, .5, -4, .4); } for (const [x, z] of [[86, 108.8], [93.5, 97.8], [98.8, 104]]) pon('hongos', x, z, rs() * 6, .9); pon('vagoneta', 84, 107.6, .6, 1, { c: .8, a: 1.1 });
  /* I-J · gran escalinata y Nave del Eco */
  dec('escalinata', { x: 59.5, z: 66, w: 8.2, len: 12, F0: -12, F1: -6, deco: true, c: 0 });
  for (const z of [30, 48, 56]) for (const x of [40, 48, 71, 79]) columna(x, z, 22, 1.35, true); for (const x of [48, 71]) columna(x, 22.5 - 1.8, 20.5, 1.1, true);
  dec('arcada', { x: 59.5, z: 59.6, y: -12, n: 5, span: 7.6, pier: 2.2, h: 9, top: 17, depth: .7, c: 0, fondo: false, ry: PI }); dec('muro', { x0: 34, x1: 85, z0: 18.1, z1: 18.1, y: -12, h: 20, th: .3, deco: true, face: '+z', pil: 6, ops: [[56, 63, 0, 6]] });
  for (const [x, z, r] of [[44, 57.4, PI], [75, 57.4, PI], [36.2, 48, HP], [82.8, 48, -HP]]) { dec('estatua', { x, z, y: -12, sc: 1.7, tipo: 'rey', ry: r, c: 0 }); caja(x, z, 1.5, 1.5, -12, -3); } pon('guardian', 52.5, 46.4, PI, 1.25, { c: 1, a: 5 }); pon('guardian', 66.5, 46.4, PI, 1.25, { c: 1, a: 5 }); pon('guardian', 52.5, 31.6, 0, 1.25, { c: 1, a: 5 }); pon('guardian', 66.5, 31.6, 0, 1.25, { c: 1, a: 5 });
  for (const [x, z] of [[55.3, 45.4], [63.7, 45.4], [55.3, 32.6], [63.7, 32.6]]) brasero(x, z, 'columna', 1, 17, 1.9); for (const [x, z] of [[44, 52], [75, 52], [44, 26], [75, 26]]) brasero(x, z, 'tripode', 0, 13, 1.1); brasero(51, 24.6, 'columna', 1, 12, 1.3); brasero(68, 24.6, 'columna', 1, 12, 1.3);
  for (let x = 40; x < 84; x += 11) { dec('veta', { x, y: -24, z: 44.05, w: 9, h: 16, ry: PI }); dec('veta', { x: x + 4, y: -27, z: 33.95, w: 9, h: 18 }); luz(x, -26, 39, 24, 0, 1.3); } for (const x of [42, 59.5, 77]) for (const z of [27, 52]) luz(x, 3, z, 32, .16, .95); for (const x of [40, 79]) { dec('estandarte', { x, z: 31.7, y: -4, w: 2.2, h: 7 }); dec('estandarte', { x, z: 46.3, y: -4, w: 2.2, h: 7, ry: PI }); }
  pon('escombro', 81, 57, 1, 1.4, { c: 1, a: 1.5 }); pon('escombro', 36.4, 20.4, 2, 1.5, { c: 1, a: 1.5 }); pon('huesos', 67.6, 57.6, 2, 1.2);
  /* puentes: el central se rompe en la fase 4 */
  const pte = (b, x, w, z0, z1) => { const L = z1 - z0, z = (z0 + z1) / 2, P = (y, ww, h, l, c, xx, zz) => b.put('os', gB, x + (xx || 0), y, z + (zz || 0), ww, h, l, 0, 0, 0, c, 4, .06); P(-12.45, w, .9, L, 0x7a7872); P(-13.2, w * .7, .7, L, 0x5e5c58); if (w > 3) for (const s of [-1, 1]) for (let k = 0; k < L; k += 2) { P(-11.6, .5, .8, .5, 0x8e8b84, s * (w / 2 - .25), k - L / 2 + 1); P(-11.35, .3, .18, 2, 0x7a7872, s * (w / 2 - .25), k - L / 2 + 1); } };
  pte(sec(59.5, 35).b, 59.5, 5, 34, 37); pte(sec(59.5, 43).b, 59.5, 5, 41, 44); const c = A.batch({ det: 1 }); pte(c, 59.5, 5, 37, 41); M.centro = cerrarGrupoLuego(c); pte(sec(39, 39).b, 39, 2, 34, 44); for (const z of [35.2, 42.8]) dec('arco', { x: 59.5, z, y: -26, span: 3, h: 11, th: .6, depth: 1, c: 0, glyph: false });
  for (const s of [57.25, 61.75]) M.baranda.push(caja(s, 39, .25, 5, -12, -11.2));
  /* K · sepulcro */
  for (const x of [52, 67]) for (const z of [5, 11]) columna(x, z, 11, .85, true); pon('sarcofago', 59.5, 5.4, 0, 1.35, { c: 1.2, cd: 1.7, a: 1.15 }); dec('estatua', { x: 53.6, z: 3.6, y: -10.5, sc: 1.2, tipo: 'rey', c: 0 }); dec('estatua', { x: 65.4, z: 3.6, y: -10.5, sc: 1.2, tipo: 'rey', c: 0 }); brasero(56, 12.4, 'tripode', 1, 9, 1.2); brasero(63, 12.4, 'tripode', 1, 9, 1.2); luz(59.5, -6, 2.8, 15, 0, 2.2); dec('puerta', { x: 59.5, z: 18.5, y: -10.5, w: 5, h: 3.4, depth: .9, pw: 1.8, ph: 9.5, braseros: false });
  /* L · archivo de piedra */
  for (const z of [23, 28, 33]) for (const x of [12, 17.5]) { for (let k = 0; k < 3; k++) bloque('os', x, -11 + k * 1.05, z, 3.6, .14, .8, 0x6a665e); for (const s of [-1, 0, 1]) bloque('os', x + s * 1.75, -10.5, z, .16, 3, .85, 0x5e5a54); for (let k = 0; k < 13; k++) { const t = rs(); if (t < .25) continue; bloque('os', x - 1.6 + k * .26, -10.6 + (k % 3) * 1.05 + (k % 3 ? .02 : 0), z, .17, .6 + rs() * .2, .45, [0x6a3a28, 0x4a4a38, 0x7a6a48][k % 3], 0, 0, (rs() - .5) * .2); } caja(x, z, 1.85, .45, -12, -9); }
  bloque('os', 21.5, -11.1, 36.4, 2.6, .16, 1.3, 0x7a766c); bloque('os', 21.5, -11.6, 36.4, 1.6, .85, .8, 0x5e5a54); caja(21.5, 36.4, 1.3, .65, -12, -11.02); fuego(21.9, -10.7, 36.2, 11, 1.5); M.faroles.push([22.3, -11.02, 36.2]); dec('fuente', { x: 22.5, z: 24.5, y: -12, r: 1.7, hb: .6, alto: 2.4, estatua: false }); caja(22.5, 24.5, 1.7, 1.7, -12, -11.3); luz(22.5, -10.6, 24.5, 9, 0, 1); luz(12, -7, 30, 12, 0, .5); dec('relieve', { x: 8.2, z: 30, y: -7.6, w: 4, tile: 'placas', ry: HP });
  /* M · estación interior 3 */
  rieles(106.5, 4, 106.5, 47, -12); for (let z = 6; z < 12; z += 3) puntal(106.5, z, -12, 4.6, 5.2); for (let z = 14; z < 48; z += 7) puntal(106.5, z, -12, 7, 5.4);
  bloque('os', 99, -8.6, 28, 4, .16, 12, 0x4e4a42, 0, 0, .12); for (const z of [23, 28, 33]) bloque('ob', 101.4, -9.9, z, .16, 2.7, .16, 0x8a8a80); fuego(101.2, -9.3, 25, 12, 1.6); M.faroles.push([101.2, -9.75, 25]); fuego(101.2, -9.3, 33, 12, 1.4); M.faroles.push([101.2, -9.75, 33]); bloque('os', 98.8, -9.2, 28, .12, .7, 4, 0x2e4a44);
  for (const [x, z] of [[99, 20.5], [100.8, 36], [99.2, 34.6]]) { viga(x, -10.84, z, .9, .8, .9, rs()); caja(x, z, .48, .48, -11.24, -10.44); } pon('vagoneta', 106.5, 42, 0, 1.15, { c: .9, cd: 1.1, a: 1.2 }); pon('estalagmita', 112, 20, 1, 1.2, { c: .7, a: 3 }); pon('escombro', 111.6, 44, 3, 1.3, { c: 1, a: 1.5 }); pon('estalagmita', 97, 45.6, 1, 1, { c: .6, a: 2.6 });
  /* N · caverna Pálida */
  for (const [x, z, s] of [[98.5, 58, 1.25], [101, 65.6, 1], [110.8, 57, 1.45], [111.6, 63, 1.05], [104, 54.6, .9], [97.6, 63, .8]]) pon('hongo', x, z, rs() * 6, s, { c: .42 * s, a: 3.3 * s });
  for (const [x, z, s] of [[100.6, 60.3, 1], [108.8, 66, 1.2], [112.4, 60, 1], [106.6, 55.4, .8], [102.8, 67.4, .9]]) pon('hongos', x, z, rs() * 6, s); for (let k = 0; k < 26; k++) { const x = 97 + rs() * 16, z = 54 + rs() * 14; if (!isNaN(sueloC(x, z)) && sueloC(x, z) < -13.9) pon('h' + (1 + (rs() * 4 | 0)), x, z, rs() * 6, .7 + rs() * .8); }
  for (const [x, z, s] of [[96.8, 60.5, 1.1], [112.8, 66, 1], [100, 53.6, .7]]) { pon('cristal', x, z, rs() * 6, s, { c: .7 * s, a: 1.4 * s }); luz(x, -12.6, z, 10, 0, 1.6); } luz(105, -3, 60.5, 16, 0, 0, 1.5); luz(105, -11, 60.5, 9, 0, 0, 1.5);
  if (window.FLORA && FLORA.geo) for (let k = 0; k < 34; k++) { const x = 97 + rs() * 16, z = 53.5 + rs() * 14.5; if (isNaN(sueloC(x, z)) || sueloC(x, z) > -13.9) continue; const id = 'helecho'; if (!PIEZA[id]) { const g = FLORA.geo(id, 0, 1).clone(); if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); PIEZA[id] = { geo: g }; } pon(id, x, z, rs() * 6, .5 + rs() * .5); }
}
function cerrarGrupoLuego(b) { return { b }; }
async function construirMundo(av) {
  Object.assign(M, { fuegos: [], faroles: [], baranda: [] }); A.setQuality(256); trazar(); await av(.05); vestir(); await av(.2); mallaTerreno(); await av(.35); await cerrarSectores((k) => av(.35 + k * .55));
  const c = M.centro.b; M.centro = cerrarGrupo(c); M.grupo.add(M.centro);
  M.faroles.forEach(([x, y, z]) => { const m = malla('farol'); m.position.set(x, y, z); m.material.userData.uAmb.value.setRGB(.9, 0, 0); M.grupo.add(m); });
  const LL = M.llamas = []; M.fuegos.forEach(([x, y, z]) => { const s = brillo(0xff9a3c, 1.5, .75); s.position.set(x, y + .15, z); M.grupo.add(s); LL.push(s); });
  /* rayo de los dos soles por la Chimenea */
  const g = new T.CylinderGeometry(1.1, 2.2, 14, 16, 1, true), m = new T.MeshBasicMaterial({ color: 0xcfd8c0, transparent: true, opacity: .1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }); M.rayo = new T.Mesh(g, m); M.rayo.position.set(105, -7, 60.5); M.grupo.add(M.rayo);
  navArmar(); await av(1);
}
/* luz ambiente en un punto, para personajes y objetos sueltos */
const _la = [0, 0, 0]; function ambiente(mat, x, y, z, k) { luzEn(x, y + 1, z, 0, 0, 0, _la); const u = mat.userData.uAmb; if (u) { const v = u.value; k = k || 1; v.r += (_la[0] * .5 - v.r) * k; v.g += (_la[1] * .5 - v.g) * k; v.b += (_la[2] * .5 - v.b) * k; } }
