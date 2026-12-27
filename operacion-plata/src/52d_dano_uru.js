/* BLINDADOS URUGUAYOS (el P-28, TV con `ur`) · daño por zona con averías y conducción de los que van solos.
   Los factores de blindaje, las averías y las cifras de manejo son estimados (e): es un juego.

   INTERFAZ PARA LA IA (solo lectura; la escribe este archivo). En cada v con v.D.ur:
     v.averia = { rodado, motor, torreta, tirador }   0 = sano … 1 = inútil. No se reparan. Tope .45–.7 si el carro tiene minHp o lo lleva el jugador.
                rodado: hasta 35 % menos de velocidad y tira hacia un lado (v.lado = ±1, +1 = hacia yaw creciente)
                motor: hasta 40 % menos de velocidad, 55 % menos de empuje, humo en el capó
                torreta: giro hasta 70 % más lento; desde .6 además se traba de a ratos (v.traba > RELOJ)
                tirador: apunta peor y hace pausas más largas
     v.ultDe  = { x, z, t, tipo, zona }   último golpe fuerte: de dónde vino, cuándo (RELOJ; -99 = ninguno), 'bala' | 'expl' y dónde pegó
                (zona: 'frente' | 'costado' | 'atras' | 'techo' | 'rodado' | 'motor' | 'torreta')
     v.man > 0        está maniobrando para destrabarse
   La IA manda con v.via / v.rod / v.vk como antes; esquivar paredes y destrabarse lo hace la conducción. */
'use strict';
/* [daño a la coraza con bala, con explosión, rodado, motor, torreta, tirador]; las cuatro últimas son avería por cada fracción de la vida que valdría el golpe */
const ZONAS_U = {
  frente: [.3, .85, 0, .5, .3, .2],
  costado: [.9, 1, 0, .3, 0, 1.2],
  atras: [1.1, 1.1, 0, 1.2, 0, .4],
  techo: [1.35, 1.2, 0, 0, 1, 3],
  rodado: [.6, .9, 5, 0, 0, 0],
  motor: [1.35, 1.1, 0, 4, 0, 0],
  torreta: [.6, 1, 0, 0, 3.5, 2.5]
};
const AVISO_U = { rodado: 'El rodado está dañado', motor: 'El motor pierde fuerza', torreta: 'La torreta está dura', tirador: 'El tirador está herido' };
/* de dónde sale lo que se está tirando: tiroNPC y danoJug no le pasan el autor a danoVeh */
const ORIG_U = { on: 0, x: 0, z: 0 };
{ const t0 = tiroNPC; tiroNPC = function (e, ox, oy, oz, ...r) { ORIG_U.on = 1; ORIG_U.x = ox; ORIG_U.z = oz; t0(e, ox, oy, oz, ...r); ORIG_U.on = 0; }; }
{ const d0 = danoJug; danoJug = function (d, x, z, por) { const s = x !== undefined && JUG.st === 'veh'; if (s) { ORIG_U.on = 1; ORIG_U.x = x; ORIG_U.z = z; } const r = d0(d, x, z, por); if (s) ORIG_U.on = 0; return r; }; }

function uruNace(v) {
  v.averia = { rodado: 0, motor: 0, torreta: 0, tirador: 0 }; v.ultDe = { x: 0, z: 0, t: -99, tipo: '', zona: '' }; v.lado = 1; v.gAc = 0; v.gT = 0; v.traba = 0;
  v.man = 0; v.manG = 1; v.nAt = 0; v.fantasma = 0; v.desvio = 0; v.eT = 0; v.aT = 0; v.aX = v.x; v.aZ = v.z; v.quiso = 0; v.wpI = -1; v.wpT = 0;
}
/* en qué parte pegó, mirando el punto en el marco del carro */
function uruZona(v, t, x, y, z) {
  const D = v.D, s = Math.sin(v.yaw), c = Math.cos(v.yaw); let dx = x - v.x, dz = z - v.z, ly = y - v.y;
  if (dx * dx + dz * dz < .01) { /* golpe sin punto (le tiran al que maneja): la cara sale de dónde vino el tiro y la altura, a la suerte */ if (!ORIG_U.on) return 'costado'; dx = ORIG_U.x - v.x; dz = ORIG_U.z - v.z; const q = R(); ly = q < .12 ? .3 : q < .2 ? D.h * .82 : D.h * .45; }
  const lx = dx * c - dz * s, lz = dx * s + dz * c, fx = Math.abs(lx) / (D.w * .5), fz = Math.abs(lz) / (D.l * .5);
  if (ly < D.h * .34) return 'rodado';
  if (ly > D.h * .84 && fx < .93 && fz < .93) return 'techo';
  if (ly > D.h * .7) return 'torreta';
  if (fz >= fx) return lz > 0 ? 'frente' : 'atras';
  return lz > D.l * .18 ? 'motor' : 'costado';
}
/* devuelve cuánta vida saca (antes del piso de minHp) y deja anotadas las averías. d ya trae el blindaje general del carro */
function uruDano(v, d, t, x, y, z, por) {
  if (d <= 0 || x === undefined || t !== 'bala' && t !== 'expl') return d;
  const zona = uruZona(v, t, x, y, z), Z = ZONAS_U[zona], A = v.averia, ex = t === 'expl', f = d / v.hpM * (ex ? .6 : 1), mio = v === JUG.veh, tope = mio ? (v.minHp ? .5 : .7) : v.minHp ? .45 : 1;
  const suma = (k, q) => { if (!q || A[k] >= tope) return; const a = A[k]; A[k] = Math.min(tope, a + q * f); if (mio && a < .3 && A[k] >= .3) UI.aviso(AVISO_U[k], '', 3); };
  if (Z[2]) { const lx = (x - v.x) * Math.cos(v.yaw) - (z - v.z) * Math.sin(v.yaw); if (A.rodado < .05) v.lado = sgn(lx) || 1; }
  suma('rodado', Z[2]); suma('motor', Z[3]); suma('torreta', Z[4]); suma('tirador', Z[5]);
  const q = d * Z[ex ? 1 : 0];
  /* golpe fuerte: uno solo grande o una ráfaga que junta */
  v.gAc = v.gAc * Math.exp(-Math.max(0, RELOJ - v.gT)) + q; v.gT = RELOJ;
  if (ex || v.gAc > v.hpM * .01) { const U = v.ultDe, o = por && por.x !== undefined ? por : ORIG_U.on ? ORIG_U : null; U.x = o ? o.x : x; U.z = o ? o.z : z; U.t = RELOJ; U.tipo = t; U.zona = zona; v.gAc = 0; }
  return q;
}
const uruVel = (v) => (1 - .35 * v.averia.rodado) * (1 - .4 * v.averia.motor);
const uruTira = (v, gi) => cl(gi + v.lado * v.averia.rodado * .18 * cl(Math.abs(v.v) / 3, 0, 1), -1, 1);
/* velocidad de giro de la torreta (rad/s) */
function uruGiro(v, base) { const a = v.averia.torreta; if (a >= .6 && RELOJ > v.traba && R() < .006 * a) v.traba = RELOJ + .5 + R() * a; return v.traba > RELOJ ? 0 : base * (1 - .7 * a); }
/* humo del motor roto, sobre el capó */
function uruPaso(v, dt) {
  const m = v.averia.motor; if (m < .25) return; const d = hyp(v.x - CAM.position.x, v.z - CAM.position.z); if (d > 90 || R() > dt * m * 7) return;
  const s = Math.sin(v.yaw), c = Math.cos(v.yaw), a = v.D.l * .3; FX.h.pon(v.x + s * a + (R() - .5) * .3, v.y + v.D.h * .6, v.z + c * a + (R() - .5) * .3, (R() - .5) * .3, .9 + R() * .5, (R() - .5) * .3, 1.7, .16, .9 + m * .4, 0x3d3a35, .32 + m * .18);
}

/* ------------------------------------------------------------------ el que va solo: esquiva, choca contra lo fijo y se destraba */
/* cuánto hay que correr un círculo para sacarlo de las cajas fijas (no cuenta otros carros, que de eso se ocupa el tránsito) */
const _uE = { x: 0, z: 0 };
function uruMete(x, z, y, r) {
  let t = 0, X = x, Z = z; const i0 = Math.floor((x - r) / CEL), i1 = Math.floor((x + r) / CEL), j0 = Math.floor((z - r) / CEL), j1 = Math.floor((z + r) / CEL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const L = MUN.rej.get(i * 4096 + j); if (!L) continue; for (let k = 0; k < L.length; k++) { const b = L[k]; if (b.veh || b.pasa || b.y1 <= y + .56 || b.y0 >= y + 1.6) continue;
    const dx = X - b.x, dz = Z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; let ex = lx - cl(lx, -b.hw, b.hw), ez = lz - cl(lz, -b.hd, b.hd), d = hyp(ex, ez); if (d >= r) continue;
    if (d < 1e-5) { const px = b.hw - Math.abs(lx), pz = b.hd - Math.abs(lz); if (px < pz) { ex = sgn(lx) || 1; ez = 0; d = -px; } else { ex = 0; ez = sgn(lz) || 1; d = -pz; } } else { ex /= d; ez /= d; }
    const m = r - d; X += (ex * b.c + ez * b.s) * m; Z += (-ex * b.s + ez * b.c) * m; t = 1; } }
  _uE.x = X - x; _uE.z = Z - z; return t;
}
/* metros libres yendo con rumbo h, hasta `largo` */
function uruLibre(v, h, largo) { const s = Math.sin(h), c = Math.cos(h), r = v.D.w * .5 + .15; let q = v.D.l * .35; for (; q < largo; q += .9) if (uruMete(v.x + s * q, v.z + c * q, v.y, r)) return q; return uruMete(v.x + s * largo, v.z + c * largo, v.y, r) ? largo - .1 : largo + 1; }
const DESVIOS_U = [.35, .7, 1.05, 1.4, 1.75];
/* el punto quedó a la espalda y cerca: se va marcha atrás en vez de dar toda la vuelta */
function uruAtras(v, d, dx, dz) { const a = Math.abs(angD(v.yaw, Math.atan2(dx, dz))); return (v.atr = d < 18 && a > (v.atr ? 1.5 : 2.2) ? 1 : 0); }
/* a = rumbo que pide la ruta (ya dado vuelta si va marcha atrás); d = metros al próximo punto */
function uruEsquiva(v, a, d, rev, dt) {
  v.eT -= dt; if (v.eT <= 0) {
    v.eT = .15; const m = rev ? a + PI : a, largo = Math.min(d, v.D.l * .5 + 3 + Math.abs(v.v) * 1.1); let mejor = 0, lm = uruLibre(v, m, largo);
    if (lm <= largo) { const l0 = v.desvio < 0 ? -1 : 1; busca: for (let i = 0; i < DESVIOS_U.length; i++) for (let k = 0; k < 2; k++) { const o = DESVIOS_U[i] * (k ? -l0 : l0), q = uruLibre(v, m + o, largo); if (q > lm + .3) { lm = q; mejor = o; if (q > largo) break busca; } } }
    v.desvio = mejor;
  }
  return a + v.desvio;
}
/* camino alrededor de lo fijo: grilla de 1 m y A*. Solo se calcula cuando el tramo que sigue está tapado o el carro se trabó */
const URPL_N = 72, _urPlG = new Float32Array(URPL_N * URPL_N), _urPlP = new Int16Array(URPL_N * URPL_N), _urPlV = new Uint8Array(URPL_N * URPL_N), _urPlH = [], URPL_D = [-URPL_N - 1, -URPL_N, -URPL_N + 1, -1, 1, URPL_N - 1, URPL_N, URPL_N + 1];
/* 1 si de (ax, az) a (bx, bz) pasa un círculo de radio r */
function uruPasa(ax, az, bx, bz, y, r) { const d = hyp(bx - ax, bz - az), n = Math.ceil(d / .6); for (let i = 1; i <= n; i++) if (uruMete(ax + (bx - ax) * i / n, az + (bz - az) * i / n, y, r)) return 0; return 1; }
function uruCamino(v, gx, gz, r) {
  const x0 = Math.floor(Math.min(v.x, gx)) - 14, z0 = Math.floor(Math.min(v.z, gz)) - 14, W = Math.min(URPL_N, Math.ceil(Math.max(v.x, gx)) + 14 - x0), H = Math.min(URPL_N, Math.ceil(Math.max(v.z, gz)) + 14 - z0);
  const s = Math.round(v.x - x0) + URPL_N * Math.round(v.z - z0), tx = cl(gx - x0, 0, W - 1), tz = cl(gz - z0, 0, H - 1), h = (c) => hyp(c % URPL_N - tx, (c / URPL_N | 0) - tz), Q = _urPlH;
  _urPlV.fill(0); _urPlG.fill(1e9); Q.length = 0; _urPlG[s] = 0; _urPlP[s] = -1; Q.push([h(s), s]); let mejor = s, mh = h(s);
  const saca = () => { const a = Q[0], u = Q.pop(); if (Q.length) { let i = 0; for (;;) { let j = i * 2 + 1; if (j >= Q.length) break; if (j + 1 < Q.length && Q[j + 1][0] < Q[j][0]) j++; if (Q[j][0] >= u[0]) break; Q[i] = Q[j]; i = j; } Q[i] = u; } return a[1]; };
  const pone = (f, c) => { let i = Q.length; Q.push(null); while (i) { const p = i - 1 >> 1; if (Q[p][0] <= f) break; Q[i] = Q[p]; i = p; } Q[i] = [f, c]; };
  while (Q.length) {
    const c = saca(); if (_urPlV[c] === 1) continue; _urPlV[c] = 1; const q = h(c); if (q < mh) { mh = q; mejor = c; } if (q < .8) break;
    const ci = c % URPL_N, cj = c / URPL_N | 0;
    for (let k = 0; k < 8; k++) { const n = c + URPL_D[k], i = n % URPL_N, j = n / URPL_N | 0; if (n < 0 || i >= W || j >= H || Math.abs(i - ci) > 1 || Math.abs(j - cj) > 1 || _urPlV[n] === 1) continue; if (!_urPlV[n]) _urPlV[n] = uruMete(x0 + i, z0 + j, v.y, r) ? 3 : 2; if (_urPlV[n] === 3) continue; const g = _urPlG[c] + (i !== ci && j !== cj ? 1.414 : 1); if (g >= _urPlG[n]) continue; _urPlG[n] = g; _urPlP[n] = c; pone(g + h(n), n); }
  }
  const L = []; for (let c = mejor; c >= 0 && c !== s; c = _urPlP[c]) L.push([x0 + c % URPL_N, z0 + (c / URPL_N | 0)]); L.reverse();
  /* se dejan solo las esquinas */ const E = []; let ax = v.x, az = v.z; for (let i = 0; i < L.length; i++) { if (i === L.length - 1 || !uruPasa(ax, az, L[i + 1][0], L[i + 1][1], v.y, r - .15)) { E.push(L[i]); ax = L[i][0]; az = L[i][1]; } }
  return { E, falta: mh };
}
function uruPlanea(v) {
  const w = v.via && v.via[v.vi]; if (!w || v.rod && v.rod.length && !v.plan) return; let gx = w[0], gz = w[1]; const d = hyp(gx - v.x, gz - v.z); if (d > 30) { gx = v.x + (gx - v.x) * 30 / d; gz = v.z + (gz - v.z) * 30 / d; }
  let p = uruCamino(v, gx, gz, v.D.w * .5 + .35); if (p.falta > 2.5) { const q = uruCamino(v, gx, gz, v.D.w * .5 + .05); if (q.falta < p.falta) p = q; }
  if (!p.E.length) return; const rev = w[2] === 'r' || Math.abs(angD(v.yaw, Math.atan2(p.E[0][0] - v.x, p.E[0][1] - v.z))) > 2.1; if (rev) for (const q of p.E) q.push('r'); v.rod = p.E; v.plan = 1; v.desvio = 0; v.nPlan = (v.nPlan || 0) + 1;
}
/* cada medio segundo: ¿se puede ir derecho al punto que sigue? */
function uruRuta(v, dt) {
  if (v.plan && !(v.rod && v.rod.length)) { v.plan = 0; v.pT = 0; } if (v.plan || v.rod && v.rod.length) return; v.pT = (v.pT || 0) - dt; if (v.pT > 0) return; v.pT = .5;
  const w = v.via && v.via[v.vi]; if (!w) return; const d = hyp(w[0] - v.x, w[1] - v.z); if (d < 3) return; const k = Math.min(1, 14 / d); if (!uruPasa(v.x, v.z, v.x + (w[0] - v.x) * k, v.z + (w[1] - v.z) * k, v.y, v.D.w * .5 + .1)) uruPlanea(v);
}
/* mira si hay avance. Trabado: marcha atrás con el volante cruzado; a la cuarta, pasa sin chocar 4 s para no colgar el guion */
function uruAtasco(v, ac, dt) {
  if (v.vi !== v.wpI || v.via !== v.wpV) { v.wpI = v.vi; v.wpV = v.via; v.wpT = RELOJ; v.nAt = 0; }
  if (Math.abs(ac) > .1) v.quiso += dt;
  if (RELOJ - v.aT < 1.5 && RELOJ >= v.aT) return;
  if (v.quiso > 1 && hyp(v.x - v.aX, v.z - v.aZ) < .6) { if (++v.nAt > 3) { v.fantasma = RELOJ + 4; v.nAt = 0; } else { v.man = 1 + .35 * v.nAt; v.manG = v.desvio ? -sgn(v.desvio) : v.nAt & 1 ? 1 : -1; if (v.plan) { v.rod = null; v.plan = 0; } v.pT = v.man; } }
  else if (RELOJ - v.wpT > 25) { v.fantasma = RELOJ + 4; v.wpT = RELOJ; }
  v.aT = RELOJ; v.aX = v.x; v.aZ = v.z; v.quiso = 0;
}
/* atrás hay alguien a pie: no se retrocede */
function uruColaLibre(v) { const s = Math.sin(v.yaw), c = Math.cos(v.yaw); const tapa = (o) => { const x = o.x - v.x, z = o.z - v.z, f = x * s + z * c; return f < 0 && f > -v.D.l * .5 - 1.6 && Math.abs(x * c - z * s) < v.D.w * .5 + .4; }; for (let i = 0; i < ENT.length; i++) { const e = ENT[i]; if (!e.muerto && !e.en && tapa(e)) return false; } return !(JUG.st === 'pie' && tapa(JUG)); }
/* choque de los tres círculos del que va solo contra lo fijo: lo corre y solo le quita velocidad si va de frente contra la cosa */
function uruChoca(v, dt) {
  const s = Math.sin(v.yaw), c = Math.cos(v.yaw), r = v.D.w * .5, k = v.D.l * .5 - r; let px = 0, pz = 0, m = 0;
  for (let i = -1; i <= 1; i++) if (uruMete(v.x + s * k * i, v.z + c * k * i, v.y, r)) { const q = hyp(_uE.x, _uE.z); if (q > m) { m = q; px = _uE.x; pz = _uE.z; } }
  if (!m) return; v.x += px; v.z += pz; const fr = -(px * s + pz * c) * sgn(v.v) / (hyp(px, pz) || 1); if (fr > 0) v.v *= Math.exp(-dt * 6 * fr);
}

TV.p28.ur = 1;
