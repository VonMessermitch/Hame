/* REPOSOS CON ARMA · variantes chicas por código, encima del clip de espera, con azar propio de cada soldado (no gasta el del juego):
     peso  carga una pierna · mira  recorre el frente · aire  suspira · acomoda  sube el arma de un tirón, dos veces · baja  descansa la boca y la vuelve a subir · revisa  ladea el arma y mira el cerrojo
   Cuanto más pesa el arma, más seguido la acomoda. Con blanco, fuego encima o al moverse se corta en una décima. REPOSO.on = 0 lo apaga */
'use strict';
const REPOSO = { on: 1, lejos: 32, sale: 9 }, _rpq = nQ(3), _rpe = new T.Euler(), REPOS = { peso: [5, 9], mira: [3.2, 5.5], aire: [2.6, 3.4], acomoda: [1.3, 1.8], baja: [4.5, 8], revisa: [3, 4.4] };
function repAzar(S) { S.s = S.s * 16807 % 2147483647; return S.s / 2147483647; }
function repElige(e, S, piso) { const w = PESO_ARMA[e.arma] || .6, L = piso ? { peso: 3, mira: 3, aire: 2 } : { peso: 3, mira: 3, aire: 2, acomoda: 1.2 * w, baja: 1.4, revisa: e.arma === 'pistola' ? .3 : 1 }; delete L[S.k]; let t = 0; for (const k in L) t += L[k]; t *= repAzar(S); for (const k in L) if ((t -= L[k]) <= 0) return k; return 'peso'; }
{ const p0 = capa; capa = function (e, dt, v, mv) {
  const n = p0(e, dt, v, mv); if (!REPOSO.on || e.lej > REPOSO.lejos || blanca(e)) return n; const S = e.repo || (e.repo = { s: 1 + (e.id * 7919 + 13) * 48271 % 2147483646, w: 0, t: 0, d: 0, esp: -1, k: '', L: 1 }), g = Math.min(dt, .1);
  const cal = !e.obj && !(e.sup > .05) && !e.ap && mv < .06 && !e.gesto && !(e.rec > 0) && !(e.cer > 0) && !e.cub && !e.tum && !(e.cala > 0) && !e.bay && !e.cargMG && !e.salto && !(e.golpe > .05) && !(e.ag > .5) && /\.(idle|descanso|alerta|reorg)$/.test(e.nl) && e.nl === e.nu;
  if (!cal) { if (!(S.w > 0)) { S.d = 0; S.esp = -1; return n; } S.w = Math.max(0, S.w - g * REPOSO.sale); } else { S.w = Math.min(1, S.w + g * 2.5); if (S.esp < 0) S.esp = 0, S.t = -repAzar(S) * 5; }
  S.t += g; const eje = _rpq[0].set(n[60], n[61], n[62], n[63]), vy = 2 * (eje.x * eje.w - eje.y * eje.z), piso = vy > .75 && Math.abs(e.asY || 0) > 1e-4;   /* boca arriba: la culata está en el piso */
  if (cal && S.t >= S.d) { if (S.d > 0) { S.d = 0; S.t = -(1 + repAzar(S) * 5); } else if (S.t >= 0) { S.k = repElige(e, S, piso); const r = REPOS[S.k]; S.d = lerp(r[0], r[1], repAzar(S)); S.L = repAzar(S) < .5 ? -1 : 1; S.a = .75 + repAzar(S) * .5; S.t = 0; } } if (!(S.d > 0) || S.t < 0) return n;
  const N = S.n || (S.n = new Float32Array(NC)), x = cl(S.t / S.d, 0, 1), a = S.w * S.a, me = (p) => { p = Math.min(p, .45); return tramo(x, 0, p) * (1 - tramo(x, 1 - p, 1)); }, gi = (i, rx, ry, rz) => { qF(_rpq[1], N, i).premultiply(_rpq[2].setFromEuler(_rpe.set(rx, ry, rz))); const o = i * 4; N[o] = _rpq[1].x; N[o + 1] = _rpq[1].y; N[o + 2] = _rpq[1].z; N[o + 3] = _rpq[1].w; }, arma = (rx, ry, rz) => { if (piso) return; for (const i of [15, 5, 8]) gi(i, rx, ry, rz); };
  N.set(n); if (S.k === 'peso') { const m = me(.22) * a; N[64] += .05 * m * S.L; N[65] -= .012 * m; gi(0, 0, 0, -.05 * m * S.L); gi(1, 0, .04 * m * S.L, .035 * m * S.L); }
  else if (S.k === 'mira') { const m = me(.2) * a, y = Math.sin(x * PI * 2) * m * S.L; gi(2, .03 * m, .62 * y, 0); gi(1, 0, .14 * y, 0); }
  else if (S.k === 'aire') { const s = Math.sin(tramo(x, 0, .45) * PI / 2) * (1 - tramo(x, .45, 1)) * a, b = me(.4) * a; gi(1, -.06 * s, 0, 0); gi(2, .1 * b - .06 * s, 0, 0); if (!piso) N[68] += .012 * s; }
  else if (S.k === 'acomoda') { const h = (Math.pow(Math.sin(cl(x / .4, 0, 1) * PI), 2) + .6 * Math.pow(Math.sin(cl((x - .42) / .45, 0, 1) * PI), 2)) * a; N[68] += .035 * h; N[65] -= .008 * h; gi(1, -.03 * h, 0, .02 * h * S.L); arma(-.06 * h, 0, 0); }
  else if (S.k === 'baja') { const m = me(.25) * a; arma(.22 * m, 0, 0); N[68] -= .03 * m; gi(1, .03 * m, 0, 0); gi(2, .05 * m, .1 * m * S.L, 0); }
  else { const m = me(.25) * a; arma(-.1 * m, 0, .22 * m * S.L); N[68] += .02 * m; gi(2, .24 * m, 0, 0); }
  return N;
}; }
