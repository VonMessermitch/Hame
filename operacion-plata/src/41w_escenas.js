/* ESCENAS · lo que hacen con el cuerpo los que no tienen un arma lista: señalar, llamar, asustarse, colgar del paracaídas y caer
     gestoCuerpo   seña de un brazo por código, con cualquier postura (sentado, quieto, con el arma en la otra mano). gesto() no hace nada si hay e.modo o no hay arma: estas sí
     manosAlto     manos arriba que respiran y se cansan; el civil asustado (e.mie) se cubre, afloja y termina con las manos juntas en el pecho
     colgado       piernas y brazos con inercia bajo la tela: resorte contra el vaivén, tirón al abrirse, rodillas juntas antes de tocar */
'use strict';
const ESCP = { on: 1, d: { senala: 2.3, llama: 2.6, reune: 2.8 } }, _ewv = nV(8), _ewq = nQ(4);
/* giro de una mano: dedos por f, palma mirando a N */
function manoHacia(q, f, N, i) { f.normalize(); N.addScaledVector(f, -N.dot(f)); if (N.lengthSq() < 1e-4) N.set(0, 0, 1); _ewv[7].crossVectors(N, f).multiplyScalar(i ? 1 : -1); return baseDe(q, f, _ewv[7]); }
function gestoCuerpo(e, k, o) { if (e.muerto) return null; if (e.toma) dejaToma(e); return e.gC = Object.assign({ k, t: 0, d: ESCP.d[k] || 2.4, i: e.arma3 && !e.sinArma && !e.colgada ? 1 : 0 }, o); }
/* peso del gesto, con anticipo: la mano baja un poco antes de salir */
const gestoW = (g) => ida(g.t, .05, .55, g.d - .6, g.d);
function gestoBrazo(e, g, i, C, qc, P, dt) {
  const w = gestoW(g), X = _ewv[0], sg = i ? 1 : -1, t = g.t; let ind = 0; if (g.k === 'senala') { /* al blanco del guion, o al frente */ const d = _ewv[1].set(sg * .12, .02, 1); if (g.a) { const s = Math.sin(e.yaw), c = Math.cos(e.yaw), x = g.a[0] - e.x, z = g.a[2] - e.z; d.set(x * c - z * s, g.a[1] - e.y - 1.35, x * s + z * c); } d.normalize(); const l = e.g.H.L[i ? 'L' : 'R']; X.copy(l.cl).add(l.s).applyQuaternion(qc).add(C).addScaledVector(d, (l.lA + l.lB) * (.98 + .012 * Math.sin(t * 7) * (1 - tramo(t, .6, 1.4)))); ind = w; }
  else if (g.k === 'llama') { const o = Math.sin(t * 6.4) * .5 + .5; X.set(sg * (.26 - .06 * o), .22 + .16 * o, .42 - .2 * o).applyQuaternion(qc).add(C); }
  else { const a = t * 5.6; X.set(sg * .2 + Math.sin(a) * .13, .7 + Math.sin(a * .5) * .02, .06 + Math.cos(a) * .13).add(C); }
  P.lerp(X, w); P.z += .06 * Math.sin(w * PI); /* arco por delante del cuerpo, no en línea recta */ DED[i ? 'L' : 'R'] = lerp(DED[i ? 'L' : 'R'], g.k === 'senala' ? .85 : .2, w); return ind;
}
/* manos arriba. hR y hL quedan escritos; devuelve cuánto manda ese giro */
function manosAlto(e, t, C, qc, nR, nL, hR, hL) {
  const id = e.id || 0, a = (id * 37 % 10) / 10, b = (id * 53 % 10) / 10, T_ = e.mieT = (e.modoM === e.mie ? e.mieT || 0 : 0) + CUADRO_DT; e.modoM = e.mie; const tem = Math.sin(t * 23 + id) * .004 + Math.sin(t * 17.3) * .003;
  for (let i = 0; i < 2; i++) { const P = i ? nL : nR, sg = i ? 1 : -1, v = i ? a : b, h = i ? hL : hR, f = _ewv[1], N = _ewv[2]; if (!e.mie || !ESCP.on) { P.set(sg * (.33 + v * .05), .64 + v * .08 + Math.sin(t * 1.5 + i) * .008 - .03 * Math.sin(t * .23 + v * 6) + tem, .1).add(C); f.set(sg * -.08, 1, .05); N.set(0, .05, 1); }
    else { /* se cubre la cara, baja a la altura del pecho y junta las manos */ const k1 = tramo(T_, .45, 1.3), k2 = tramo(T_, 3.2, 4.6); P.set(sg * (.12 + i * .03), .33, .3).lerp(_ewv[0].set(sg * (.23 + v * .03), .12 + v * .05, .33), k1).lerp(_ewv[0].set(sg * .03, .02 + i * .02, .2), k2); P.y += tem + Math.sin(t * 2.6) * .006; P.applyQuaternion(qc).add(C); f.set(sg * -.12, 1, .15 - k2 * .1).lerp(_ewv[3].set(sg * -.8, .42, .3), k2); N.set(0, .1, 1).lerp(_ewv[3].set(-sg * .5, -.1, -1), k2); }
    manoHacia(h, f, N, i); } DED.R = DED.L = e.mie ? lerp(.25, .6, tramo(T_, 3.2, 4.6)) : .2;
}
/* tronco: el asustado se echa atrás y después se encoge */
const mieLean = (e) => { if (!e.mie || e.modo !== 'manos' || !ESCP.on) return 0; const T_ = e.mieT || 0; return -.2 * ida(T_, 0, .3, .6, 1.5) + .1 * tramo(T_, 1, 3.4); };
/* ---------- paracaídas ---------- */
/* resortes del que cuelga, por cuadro. q: el paracaídas de colPara; a, b: vaivén de la tela (lado y frente), en radianes */
function colgado(e, q, a, b, dt) {
  const S = e.es; if (!S || !dt || !ESCP.on) return; const c = S.cu || (S.cu = { t: 0, ax: a, az: b, va: 0, vb: 0, p: [0, 1].map((i) => ({ x: .5 + i * .12, v: 2.2 - i * .9, z: 0, w: 0, k: .5, u: 0 })), br: 0, vr: 0, pre: 0 }); dt = Math.min(dt, .05); c.t += dt; const va = (a - c.ax) / dt, vb = (b - c.az) / dt, A = cl((va - c.va) / dt, -4, 4), B = cl((vb - c.vb) / dt, -4, 4); c.va = va; c.vb = vb; c.ax = a; c.az = b; c.pre += ((q.h < 13 ? 1 : 0) - c.pre) * (1 - Math.exp(-dt * 2.4)); const pr = c.pre, id = e.id || 0;
  for (let i = 0; i < 2; i++) { const p = c.p[i], w = 5.1 - i * .5, f = Math.sin(c.t * 1.9 + i * 2.1 + id) * .06 * (1 - pr), mx = lerp(-b * 1.5 + f + .06, .3, pr), mz = lerp(-a * 1.4, 0, pr), mk = lerp(.42 + Math.sin(c.t * 1.3 + i * 1.7 + id) * .16, .55, pr); p.v += ((mx - p.x) * w * w - p.v * w * lerp(.36, 1.3, pr) - B * 1.6) * dt; p.x += p.v * dt; p.w += ((mz - p.z) * w * w - p.w * w * lerp(.36, 1.3, pr) - A * 1.6) * dt; p.z += p.w * dt; p.u += ((mk + cl(p.v, -2, 2) * .12 - p.k) * 60 - p.u * 6) * dt; p.k += p.u * dt; p.k = cl(p.k, .05, 1.5); p.x = cl(p.x, -.7, 1.2); p.z = cl(p.z, -.5, .5); }
  /* brazos: tiran de las cintas contra el vaivén */ c.vr += ((-a * 1.1 - c.br) * 22 - c.vr * 3.4 - A * .8) * dt; c.br += c.vr * dt; const s = Math.sin(c.t * .8 + id) * .02, y = .46 - .07 * pr; S.R[0] = -.17 + c.br * .06; S.R[1] = y + cl(c.br, -.4, .4) * .16 + s; S.L[0] = .17 + c.br * .06; S.L[1] = y - cl(c.br, -.4, .4) * .16 - s; S.lean = .05 + cl(-b, -.3, .3) * .5 + .12 * pr; S.tw = Math.sin(c.t * .5 + id) * .08; S.hx = lerp(.22 + Math.sin(c.t * .43 + id) * .16, .5, pr); S.hy = Math.sin(c.t * .37 + id * 2) * .5 * (1 - pr);
}
/* pierna i del que cuelga: P tobillo, qf giro del pie, po rodilla */
function colgadoPie(e, i, S, P, qf, po) { const c = e.es.cu, p = c.p[i], l = e.g.H.L[i ? 'L' : 'R'], sg = i ? 1 : -1, ju = lerp(.07, .02, c.pre), th = p.x + p.k * .5, a = _ewq[0].setFromEuler(_E.set(-th, 0, sg * ju + p.z, 'ZXY')), k = _ewq[1].copy(a).multiply(_ewq[2].setFromAxisAngle(_ewv[0].set(1, 0, 0), p.k)); P.copy(_ewv[1].set(0, -l.c, 0).applyQuaternion(a)).add(_ewv[2].set(0, -l.d, 0).applyQuaternion(k)).add(S); po.set(sg * .1, 0, 1).applyQuaternion(a); qf.copy(k).multiply(_ewq[2].setFromAxisAngle(_ewv[0].set(1, 0, 0), lerp(.62, .12, c.pre))); }
/* toca el suelo: rueda y se para. La toma arranca con el cuerpo ya cayendo, así no hay salto de colgado a tendido */
function aterriza(e) { e.y = suelo(e.x, e.z); const n = ['cae_rodando', 'cae_lado', 'cae_frente4'].filter((k) => TOMAS[k]), k = n[(e.id || 0) % (n.length || 1)]; if (!k || !ESCP.on) return animCol(e, 'landing_recovery'); return hacer(e, k, { funde: .28, desde: .1, vel: 1.05, espejo: e.id & 1, fin: (q) => { if (q.colgada && !q.modo) descolgar(q); } }); }
