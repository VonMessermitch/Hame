/* STEYR M1912 · la pistola argentina (tropa, oficiales y jugador). Modelo completo del repositorio con su relieve y su metal.
   Mecánica real: ocho cartuchos en un cargador fijo dentro de la empuñadura; con el último tiro la corredera queda atrás; se apoya el peine arriba,
   el pulgar baja las balas, se tira la chapa y la corredera vuelve. Uruguayos y paraguayos siguen con la suya. */
'use strict';
Object.assign(FPMAT, { t41: { c: 280, n: 281, o: 282, e: 1.3 } });
const PISTO = {
  c10: { a: Object.assign({}, ARMAS.pistola), f: FUEGO.pistola, vaina: EXPU.pistola },
  steyr: { a: Object.assign({}, ARMAS.pistola, { n: 'Pistola Steyr M1912', cap: 8, res: 32, rec: 2.7, snd: ['steyr'] }), vaina: [.012, .098, -.03, 'c', .01],
    f: { base: [.085, -.128, -.27, .06, .16, .04], mira: [0, -.104, -.36], mp: .012, boca: [0, .089, -.182], codoR: [.46, -.34, .12], codoL: [-.3, -.42, .1],
      R: { emp: { c: [0, .019, .004], F: [0, .1, -.99], N: DER, r: .0155, gat: [.003, .052, -.048], pul: [-.017, .066, -.032] } },
      L: { sop: { c: [-.004, .003, -.004], F: [.62, .12, -.77], N: [.76, .1, -.44], eje: [0, 1, 0], r: .031, max: .85, pul: [-.02, .062, -.058] }, carga: { c: [-.03, .14, -.014], F: [.93, .2, -.3], N: [.12, -.2, .97], eje: [0, 1, 0], r: .012 }, saco: { c: [-.12, -.34, .1], F: [.4, -.5, -.6], N: [0, -1, 0], r: .012 }, cerr: { c: [-.004, .1, .014], F: [.75, .1, -.6], N: [.1, -.95, .2], eje: [0, 0, 1], r: .012 } } } }
};
const PISK = { k: 'c10', ab: 0, son: 0 };
function tipoPistola(k) { k = PISK.k = k || (!JUG.fac || esArg(JUG.fac) ? 'steyr' : 'c10'); const D = PISTO[k]; Object.assign(ARMAS.pistola, D.a); FUEGO.pistola = D.f; EXPU.pistola = D.vaina; PISK.ab = 0; if (!D.M) return; FP.M.pistola = D.M; if (FP.k === 'pistola') ponerArma('pistola'); }
{ const f0 = hacerFP; hacerFP = function () {
  f0(); PISTO.c10.M = FP.M.pistola; const D = PISTO.steyr, F = D.f, M = D.M = modeloFP('steyr'); FPM.t41.color.setHex(0x767c85); /* pavonado gastado, no níquel */ F.aR = {}; F.aL = {}; for (const n in F.R) F.aR[n] = agarre(FP.R, F.R[n]); for (const n in F.L) F.aL[n] = agarre(FP.L, F.L[n]);
  for (const n in M.p) { const q = M.p[n]; if (q.isObject3D && !q.o) q.o = q.position.clone(); } tipoPistola();
}; }
{ const t0 = tipoFusil; tipoFusil = function (k) { t0(k); if (!k) tipoPistola(); }; }
{ const m0 = MANEJO.pistola; MANEJO.pistola = function (k, tk) {
  if (PISK.k !== 'steyr') return m0(k, tk);
  const F = FP.F, p = FP.p, B = p.cerrojo, pe = FP.peine10, vac = !(JUG.bal.pistola > 0), W = ida(k, 0, .12, .88, 1); mano(FP.R, FP.arm, F.aR.emp); pe.visible = false; pe.rotation.y = 0;
  /* corredera: tiro, vacía queda atrás; al recargar con balas la abre la izquierda */ if (k <= 0) { const z = tk > 0 ? (vac ? tramo(tk, 0, .06) : 1 - tramo(tk, .12, .5)) : vac ? 1 : 0; PISK.ab = z; B.position.z = B.o.z + .036 * z; if (p.martillo) p.martillo.rotation.x = -.75 * (vac || tk > 0 ? 1 : 0); mano(FP.L, FP.arm, F.aL.sop); PISK.vac = vac; return [0, 0, 0, 0, 0, 0]; }
  const tira = PISK.vac ? 1 : tramo(k, .1, .18), cier = tramo(k, .7, .73), z = tira * (1 - cier); B.position.z = B.o.z + .036 * z; if (p.martillo) p.martillo.rotation.x = -.75;
  const v = tramo(k, .32, .48), m = tramo(k, .53, .64), sa = tramo(k, .67, .74); FP.nB(Math.max(1, Math.min(ARMAS.pistola.cap - (JUG.bal.pistola || 0), JUG.res.pistola || 0)));
  if (!PISK.vac && k < .2) mano(FP.L, FP.arm, F.aL.sop, F.aL.cerr, tramo(k, 0, .09), [0, 0, .036 * z]); else if (k < .3) mano(FP.L, FP.arm, PISK.vac ? F.aL.sop : F.aL.cerr, F.aL.saco, PISK.vac ? tramo(k, .06, .24) : tramo(k, .2, .3), [0, 0, 0]);
  else if (k < .74) { mano(FP.L, FP.arm, F.aL.saco, F.aL.carga, v, [-.05 * sa, .02 - .042 * m * (1 - sa) + .03 * sa, .02 * sa]); pe.visible = k < .7; pe.position.set(lerp(-.12, 0, v) - .05 * sa, lerp(-.32, .15, v) - .06 * m + .1 * sa, lerp(.08, -.004, v)); pe.rotation.y = -1.15 * (1 - tramo(k, .4, .5)); if (m >= 1) FP.nB(0); }
  else mano(FP.L, FP.arm, F.aL.carga, F.aL.sop, tramo(k, .76, .94), [-.05 * (1 - tramo(k, .74, .84)), 0, 0]); /* al salir la chapa la corredera vuelve sola */
  return [-.03 * W, .03 * W, .03 * W, .3 * W, .2 * W, .28 * W];
}; }
/* tercera persona: de cerca, la pistola entera; de lejos, la de 700 triángulos */
{ const a0 = arma3; arma3 = function (k, fac, uni) {
  if (k !== 'pistola' || !esArg(fac)) return a0(k, fac, uni); const o = a0(k, fac, uni), g = new T.Group(), a = modelo('steyr'), b = copiaDe(CAB.steyr3); for (const m of b.children) m.frustumCulled = true; a.traverse((m) => { if (m.isMesh) { m._lz = 1; m.castShadow = false; m.receiveShadow = true; } });
  g.name = 'lod'; g.userData = { n: 'steyr', t: 5, r: .13, c: [0, .035, -.07] }; g.add(a, b); a.visible = false; LOD.L.add(g); /* la palma contra la empuñadura, no contra la corredera */ g.position.set(0, .012, -.004); const w = new T.Group(); w.add(g); w.p = { raiz: w }; w.scale.copy(o.scale); w.esc = o.esc; w.largo = o.largo; w.boca = o.boca.clone ? o.boca.clone().add(g.position) : o.boca; return w;
}; }
