/* ECO DE CADA LUGAR · respuestas de sala hechas por código: rebotes sueltos y una cola que se apaga. t: segundos que dura · lp: brillo · eco: [segundo, fuerza] · v: cuánto se oye */
'use strict';
const LUGARES = {
  campo: { t: .9, lp: 1500, v: 0.6, dif: 26, eco: [[.055, .5], [.11, .34], [.19, .22]] },              /* monte: hojas y troncos devuelven poco y opaco */
  calle: { t: 1.5, lp: 3200, v: 1.25, dif: 10, eco: [[.038, .8], [.083, .7], [.132, .5], [.205, .4], [.31, .24]] },
  zanja: { t: .42, lp: 2400, v: 0.85, dif: 40, eco: [[.011, .8], [.021, .55], [.034, .4]] },            /* trinchera o patio chico */
  cuarto: { t: .36, lp: 4200, v: 1.15, dif: 60, eco: [[.007, .9], [.013, .7], [.021, .5], [.03, .35]] },
  nave: { t: 1.1, lp: 3600, v: 1.3, dif: 50, eco: [[.014, .8], [.031, .7], [.052, .5], [.09, .35]] },  /* galpón, iglesia */
  chapa: { t: .8, lp: 5200, v: 1.15, dif: 50, tono: [410, 655, 1130], eco: [[.009, .9], [.02, .7], [.033, .6]] },
  sierra: { t: 2.3, lp: 1100, v: 1.3, dif: 7, eco: [[.42, .6], [.78, .5], [1.25, .3], [1.7, .16]] },   /* la montaña contesta */
  agua: { t: 1.1, lp: 1700, v: 0.5, dif: 14, eco: [[.16, .3], [.34, .18]] }
};
function respuesta(C, n, corto) {
  const L = LUGARES[n], t = corto ? Math.min(L.t, .9) : L.t, N = Math.ceil((t + .02) * C.sampleRate), b = C.createBuffer(2, N, C.sampleRate), S = C.sampleRate; let sem = 7919; const az = () => (sem = sem * 16807 % 2147483647) / 1073741823.5 - 1;
  for (let c = 0; c < 2; c++) { const x = b.getChannelData(c), a = Math.exp(-6.2832 * L.lp / S); let y = 0, z = 0; for (let i = 0; i < N; i++) { const s = i / S; let v = az() * Math.exp(-6.9 * s / L.t) * Math.min(1, s * L.dif) * .06; if (L.tono) for (const f of L.tono) v += Math.sin(6.2832 * f * s + c) * Math.exp(-9 * s / L.t) * .006; x[i] += v; }
    for (const [s0, g] of L.eco) { const i0 = (s0 * (1 + (c ? .07 : -.05)) * S) | 0, an = Math.max(20, S * s0 * .05) | 0; for (let i = 0; i < an && i0 + i < N; i++) x[i0 + i] += az() * g * Math.exp(-4 * i / an) / Math.sqrt(an) * 2.4; }   /* cada rebote llega un poco desparramado, más cuanto más lejos */
    for (let i = 0; i < N; i++) { y += (x[i] - y) * (1 - a); z += (y - z) * (1 - a); x[i] = z * Math.min(1, (N - i) / (S * .02)); } }
  let e = 0; for (let c = 0; c < 2; c++) for (const v of b.getChannelData(c)) e += v * v; const k = Math.sqrt(2 / e); for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); for (let i = 0; i < N; i++) x[i] *= k; } return b;
}
/* dónde está el que escucha: techo, paredes alrededor, o la misión */
const OIDO = { t: 0, n: 'campo', cand: '', c: 0 };
function pasoOido(dt) {
  if ((OIDO.t -= dt) > 0) return; OIDO.t = .4; const p = CAM.position, id = CAPS[JUEGO.cap].id || 'p' + JUEGO.cap; let cerca = 0, medio = 0; const y = p.y, up = rayo(p.x, y, p.z, 0, 1, 0, 14) < 13.5 ? rayo(p.x, y, p.z, 0, 1, 0, 14) : 99;
  const D = []; for (let i = 0; i < 8; i++) { const a = i * PI / 4 + .2, d = rayo(p.x, y, p.z, Math.sin(a), .06, Math.cos(a), 32); D.push(d); if (d < 5) cerca++; else if (d < 31) medio++; }
  /* túnel o cueva: largo para un lado y su opuesto, angosto de costado */ const pasillo = [0, 1, 2, 3].some((i) => D[i] > 9 && D[i + 4] > 9 && D[(i + 2) % 8] < 4 && D[(i + 6) % 8] < 4), piso = () => MUN.piso ? MUN.piso(p.x, p.z, JUG.y) : 'piedra';
  const barco = MUN.barco || id === 'a1' && up < 9; const bajo = up < 9 && !barco ? piso() : '', monte = /^(formosa|mirinay)$/.test(CAPS[JUEGO.cap].c);
  let n = up < 9 ? barco ? 'chapa' : bajo === 'madera' && cerca >= 4 && up < 4.6 ? 'madera' : up < 5 && pasillo ? 'tunel' : cerca >= 7 && up < 3.2 ? 'bodega' : cerca >= 5 && up < 4.6 ? 'cuarto' : cerca + medio >= 5 ? 'nave' : monte ? 'campo' : 'abierto' : cerca >= 5 ? 'zanja' : cerca + medio >= 5 ? 'calle' : /^(a[34]|r[234])/.test(id) ? 'sierra' : /^a[12]/.test(id) ? 'agua' : monte ? 'campo' : 'abierto';
  if (n !== OIDO.cand) { OIDO.cand = n; OIDO.c = 0; } if (++OIDO.c >= 2 && n !== OIDO.n) { OIDO.n = n; SON.lugar(n); }
}
