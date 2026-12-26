/* COBERTURAS · el cuerpo, el arma y el parapeto no se atraviesan
     yawCub    hacia dónde se para: de frente al parapeto, de espaldas (e.esp) o al blanco. Los dos clips de espaldas traían la media vuelta adentro del esqueleto y, al salir,
               pecho y cadera daban 150° en un cuadro; ahora la media vuelta es del cuerpo entero y los clips miran al frente
     asomado   recién con el cuerpo afuera de la esquina se encara el arma
     capa      cadera más abajo si el parapeto es bajo, o más arriba para que el fusil pase por encima; el cuerpo, un palmo atrás del muro
     asienta   disparo a ciegas: el arma va por encima del borde y la culata no busca el hombro; escondido o entrando, la boca sube antes de tocar la pared
   CUBRE.on = 0 lo apaga (para comparar) */
'use strict';
const CUBRE = { on: 1, lejos: 42, luz: .05, atras: { cub_bajo: .2, recarga_cub: .2, ciego: .16, asoma: .17, cub_alto_i: .17, recarga_alto: .17 } }, _cbv = nV(6), _cbq = nQ(3);
for (const t of ['fusil', 'smg', 'mg', 'pistola']) for (const n of ['cub_bajo_esp', 'cub_alto_d']) { const c = CN[t + '.' + n]; if (!c || c.media) continue; c.media = 1; for (let k = 0; k < c.n; k++) { const F = c.F, o = k * NC; for (let i = 0; i < 16; i++) { /* media vuelta sobre la vertical */ const j = o + i * 4, x = F[j], y = F[j + 1], z = F[j + 2], w = F[j + 3]; F[j] = z; F[j + 1] = w; F[j + 2] = -x; F[j + 3] = -y; } for (const i of [64, 66, 67, 69, 70, 72, 73, 75]) F[o + i] = -F[o + i]; } }
const asomado = (e) => { const c = e.cub; return e.saca && (!c || c.bajo || !CUBRE.on || hyp(c.px - e.x, c.pz - e.z) < .22 || e.sacT > 1.1 /* algo lo frenó: tira desde donde está */); };
/* de espaldas o de frente; no cambia a cada rato */
function espCub(e, dt) { const c = e.cub; e.espT = (e.espT || 0) - dt; e.sacT = e.saca ? (e.sacT || 0) + dt : 0; if (!CUBRE.on) { e.esp = 0; return; } if (!c.bajo) e.esp = c.lz < 0 ? 1 : 0; else if (e.saca || e.ciego > 0 || e.rec > 0) { e.esp = 0; e.espT = 1.5; } else if (e.espT <= 0) { e.esp = e.id % 3 === 0 && !e.veo && (e.sup || 0) < .9 ? 1 : 0; e.espT = 3; } }
function yawCub(e, tg) { const c = e.cub, q = Math.atan2(-c.nx, -c.nz); if (e.saca || e.ciego > 0) return tg ? q + cl(angD(q, Math.atan2(tg.x - e.x, tg.z - e.z)), -1.25, 1.25) : e.ox !== undefined ? q + cl(angD(q, Math.atan2(e.ox - e.x, e.oz - e.z)), -1, 1) : q; return e.esp ? q + PI : q; }
/* distancia de un punto a la cara del parapeto (positiva: de este lado) y si el parapeto llega hasta ahí */
const cbCara = (c, x, z) => (x - c.x) * c.nx + (z - c.z) * c.nz + .55;
const cbAncho = (c, x, z) => { if (!c.u) return 1; const tx = c.px - c.x, tz = c.pz - c.z, m = hyp(tx, tz) || 1; return ((x - c.x) * tx + (z - c.z) * tz) / m < (c.bo === undefined ? m - .08 : c.bo) + .04; };
{ const p0 = capa; capa = function (e, dt, v, mv) {
  const n = p0(e, dt, v, mv); if (!CUBRE.on || e.lej > CUBRE.lejos) return n; const c = enCub(e) ? e.cub : null, K = e.cbK; if (!c && !K) return n;
  const S = K || (e.cbK = { z: 0, h: 0, mH: 0, ci: 0, t: 0, li: 0 }), g = Math.min(dt, .1), lo = CN[e.nl] ? e.nl.slice(e.nl.indexOf('.') + 1) : '', qz = c && !e.esp && mv < .5 ? CUBRE.atras[lo] || 0 : 0; S.z += cl(qz - S.z, -g * .6, g * .6);
  S.h += cl((c && mv < .5 && !(e.esp && !c.bajo) ? S.mH : 0) - S.h, -g * 1.1, g * 1.1); S.ci += cl((c && lo === 'ciego' ? 1 : 0) - S.ci, -g * 4.5, g * 4.5); if (S.lo !== lo && (lo === 'ciego' || S.lo === 'ciego') && e.nx < 1 && e.nd < .44) { /* el arma sube por encima de la cabeza: no en un cuarto de segundo */ e.nx *= e.nd / .44; e.nd = .44; } S.lo = lo; S.q = mv < .2 && e.nx >= 1 && Math.abs(qz - S.z) < .02 ? (S.q || 0) + g : 0; if (!c && Math.abs(S.z) + Math.abs(S.h) + S.ci + Math.abs(S.t) < .001) { e.cbK = null; return n; }
  if (S.z || S.h) { const N = S.n || (S.n = new Float32Array(NC)); N.set(n); N[66] -= S.z; N[72] -= S.z; N[75] -= S.z; N[65] = Math.max(Math.min(n[65], .13), Math.min(n[65] + S.h, Math.max(n[65], .8))); return N; } return n;
}; }
{ const p0 = asienta; asienta = function (e, W, w, a, qc, C, dt) {
  const S = e.cbK; if (!S || !CUBRE.on) return p0(e, W, w, a, qc, C, dt); p0(e, W, w, a * (1 - S.ci), qc, C, dt); const c = e.cub, g = Math.min(dt, .1), s = Math.sin(e.yaw), k = Math.cos(e.yaw), X = (v) => e.x + (v.x * k + v.z * s) * KS, Z = (v) => e.z + (-v.x * s + v.z * k) * KS, Y = (v) => e.y + v.y * KS, pt = (o, v) => o.copy(v).multiplyScalar(W.scale.x).applyQuaternion(W.quaternion).add(w);
  if (S.ci > .01) { /* a ciegas: el cañón mira adonde está el blanco */ const f = _cbv[0].set(0, 0, -1).applyQuaternion(W.quaternion), p = cl(e.pit, -.8, .8), d = _cbv[1].set(0, Math.sin(p), Math.cos(p)); W.quaternion.premultiply(_cbq[0].setFromUnitVectors(f, d).slerp(_cbq[1].identity(), 1 - .85 * S.ci)); }
  const cerca = c && hyp(e.x - c.x, e.z - c.z) < 2.4; let li = 0, ti = 0; if (cerca && W.boca) {
    const m = pt(_cbv[0], W.boca), alto = e.y + c.h, dm = cbCara(c, X(m), Z(m)), dw = cbCara(c, X(w), Z(w));
    if (S.ci > .01 && c.bajo) { /* el punto del arma que cruza el borde */ const u = dm < dw ? cl(dw / (dw - dm || 1), 0, 1) : 1, y = lerp(Y(w), Y(m), u) - .06; li = cl((alto + CUBRE.luz - y) / KS, -.12, .42) * S.ci; }
    if (!(c.bajo && Y(m) + S.li * KS > alto + .02) && dm < CUBRE.luz && dm > -1.1 && cbAncho(c, X(m), Z(m)) && S.ci < .5 && !(c.bajo && a > .5)) { const ho = (dw - dm) / KS, ve_ = m.y - w.y, L = hyp(ho, ve_), ma = cl((dw - CUBRE.luz) / KS, -.15 * L, L); ti = Math.max(0, Math.atan2(ho, ve_) - Math.asin(cl(ma / L, -1, 1))); }
  }
  S.li += cl(li - S.li, -g * 2.2, g * 3.2); S.t += cl(ti - S.t, -g * 4, g * 9);
  if (S.t > .002) { /* sube la boca girando sobre la empuñadura, en el plano que va al muro */ const cx = c || S.c || e, nx = cx.nx || 0, nz = cx.nz || 0, lx = nx * k - nz * s, lz = nx * s + nz * k, q = _cbq[0].setFromAxisAngle(_cbv[1].set(-lz, 0, lx), -S.t), r = _cbv[2].copy(nR_(W)); const o = _cbv[3].copy(r).applyQuaternion(W.quaternion); W.quaternion.premultiply(q); o.sub(_cbv[4].copy(r).applyQuaternion(W.quaternion)); w.add(o); ASD.add(o); } if (c) S.c = c;
  if (S.li) { w.y += S.li; ASD.y += S.li; }
  /* cadera: lo que falta para que el arma pase por arriba, o para que el casco no asome */
  if (c && c.bajo && dt > 0) { const alto = e.y + c.h; let er = 0; if (e.saca && a > .8 && e.nx >= 1 && !e.mg) { const m = pt(_cbv[0], W.boca || r0_), dm = cbCara(c, X(m), Z(m)), dw = cbCara(c, X(w), Z(w)), u = dm < dw ? cl(dw / (dw - dm || 1), 0, 1) : 1; er = alto + .11 - lerp(Y(w), Y(m), u); S.mH = cl(S.mH + cl(er, -g * 1.2, g * 1.2), -.22, .3); } else if (e.ag > .5) { const p = e.cbCab; if (p !== undefined && (S.q > .35 || e.ciego > 0) /* primero acomoda los pies, después baja */) S.mH = cl(S.mH + cl(alto - .02 - p, -g * 1.2, g * 1.2), -.2, 0); } else if (!e.saca) S.mH = 0; } else if (!c || !c.bajo) S.mH = 0;
}; }
const r0_ = new T.Vector3(0, 0, -.6), _cbe = new T.Vector3(), nR_ = (W) => { const G = EMP[W.tipoE] || EMP.fusil; return _cbe.copy(G.R).multiplyScalar(W.scale.x); };
{ const p0 = codosTiro; codosTiro = function (e, a, qc, pR, pL) { p0(e, e.cbK ? a * (1 - e.cbK.ci) : a, qc, pR, pL); }; }
{ const p0 = encara; encara = function (e, C, a) { p0(e, C, e.cbK ? a * (1 - e.cbK.ci) : a); }; }
{ const p0 = libraBrazos; libraBrazos = function (e, dt, su) { p0(e, dt, su); const S = e.cbK; if (S && CUBRE.on) { /* altura del casco, para el cuadro que viene */ const H = e.g.H, y = _cbv[0].copy(H.cu.position).applyQuaternion(GQ.ch), h = _cbv[1].copy(H.hd.position).applyQuaternion(GQ.cu), t = _cbv[2].set(0, .2, .02).applyQuaternion(GQ.hd), ch = _cbv[3].set(0, CHY - YES, 0).applyQuaternion(GQ.es), es = _cbv[4].set(0, YES - HIP, 0).applyQuaternion(GQ.b); e.cbCab = e.y + (H.pel.position.y + es.y + ch.y + y.y + h.y + t.y) * KS; } }; }
