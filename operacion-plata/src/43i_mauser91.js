/* MAUSER ARGENTINO MODELO 1891 · el fusil de Prefectura y del Ejército en la campaña del Miriñay. Modelo y texturas: tools/arma_mauser91.py (assets/mauser91/), a partir del Mannlicher M95.
   Mecánica del arma real: cerrojo rotativo de manija recta (levantar, tirar, empujar, bajar), cargador fijo de una hilera, peine de cinco cartuchos 7,65 × 53 de punta roma.
   El cuerpo del cerrojo gira con la manija; el percutor con el seguro de aleta corre sin girar. Todo cuelga de tipoFusil('mau91') y de mau91Tropa(): las demás campañas no lo ven. */
'use strict';
Object.assign(FPMAT, { t340: { n: 341, o: 342, e: 1.25 } });
SENSA.mau91 = Object.assign({}, SENSA.mauser, { peso: 1.35, kr: 1.2, largo: 1.4 });
const MAU91 = {
  /* 7,65 × 53 de punta roma: bala de 13,65 g a 650 m/s, unos 2880 J en la boca. k: pierde el 10 % de la velocidad cada 100 m. Mira puesta a 100 m (la real empezaba más lejos: los mapas no llegan a 300)
     retro: menos que el Mannlicher, que tira una bala más pesada. dano en la boca: baja con la energía que le queda a la bala */
  a: { bala: { v0: 650, k: .00105, cero: 100 }, dano: 130, alc: 1200, retro: .9 },
  /* cadera, mira (alza y punto en la misma línea), boca y agarres medidos sobre la malla */
  f: { base: [.09, -.108, -.15, .078, .185, .04], lejos: [.115, -.172, -.32, .075, .15, .05], codoR: [.52, -.36, .14], codoL: [-.34, -.5, .1], mira: [0, -.0675, -.42], mp: 0, boca: [0, .0445, -.974],
    R: { emp: { c: [0, -.002, -.012], F: [.05, -.02, -1], N: [-.95, .3, -.05], r: .0185, gat: [.004, -.019, -.091], pul: [-.022, .024, -.05] },
      cerr: { c: [.0545, .033, -.089], F: [-.3, .15, -.94], N: [-.55, -.82, .1], eje: [1, 0, 0], r: .0105, pul: [.03, .046, -.1] },
      alza: { c: [.0105, .1, -.089], F: [-.25, .12, -.96], N: [-.96, -.1, .25], eje: [.25, .96, 0], r: .0105, pul: [-.004, .112, -.075] },
      peine: { c: [.034, .102, -.146], F: [-.8, .28, -.52], N: [-.42, -.3, -.86], eje: [0, 1, 0], r: .015, max: .62, pul: [.013, .11, -.142] }, pulg: { c: [.034, .088, -.138], F: [-.88, .12, -.46], N: [-.2, -.9, -.38], eje: [.3, 0, 1], r: .017, pul: [0, .046, -.165] } },
    L: { sop: { c: [0, .0, -.35], F: [.72, .12, -.68], N: [.22, .97, 0], eje: [0, 0, 1], r: .0215, pul: [-.028, .03, -.405] } } }
};
/* cartucho de punta roma, con la bala niquelada */
function cartucho91(L, r) {
  const P = [[0, 0], [r, 0], [r, .0012], [r * .84, .002], [r * .84, .0032], [r * .98, .0042], [r * .92, .042], [r * .68, .0455], [r * .66, .053], [r * .6, .053], [r * .6, L - .006], [r * .52, L - .0026], [r * .3, L - .0006], [0, L]], g = new T.LatheGeometry(P.map((p) => new T.Vector2(p[0], p[1])), 14).toNonIndexed(), C = [], q = g.attributes.position;
  for (let i = 0; i < q.count; i += 3) { const b = Math.min(q.getY(i), q.getY(i + 1), q.getY(i + 2)) > .0525; for (let j = 0; j < 3; j++) b ? C.push(.66, .65, .62) : C.push(.86, .66, .3); } g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g.rotateX(-HP);
}
{ const f0 = hacerFP; hacerFP = function () {
  f0(); const S = CERR.mauser, D = CERR.mau91 = Object.assign({}, S, { modelo: 'm_mau91', n: 'Mauser argentino 1891', c: .084, giro: 1.4 }), M = D.M = modeloFP('m_mau91'), F = D.F = MAU91.f; delete F.enC; F.aR = {}; F.aL = {};
  for (const n in F.R) F.aR[n] = agarre(FP.R, F.R[n]); for (const n in F.L) F.aL[n] = agarre(FP.L, F.L[n]); { const a = F.aR; a.peineB = a.peine; a.pulgB = a.pulg; a.tirar = a.peine; a.saco = FUEGO.fusil.aR.saco; }
  D.hoja = modeloFP('m_bay91'); D.hoja.rotation.x = HP; D.hoja.position.set(0, .0225, -.934); D.hoja.visible = false; M.add(D.hoja);
  const lat = S.pe.balas.material, ace = S.pe.chapa.material, g = D.pe = new T.Group(); g.balas = new T.Mesh(juntaC([0, 1, 2, 3, 4].map((i) => cartucho91(.0758, .0061).translate((i % 2 - .5) * .0008, -.0262 + i * .0131, .03))), lat); g.chapa = new T.Mesh(S.pe.chapa.geometry, ace); g.add(g.balas, g.chapa); g.visible = false;
  const t = D.tope = new T.Mesh(cartucho91(.0758, .0061), lat); t.position.set(0, .032, -.139); t.visible = false; M.add(t);
  for (const n in M.p) { const q = M.p[n]; if (q.isObject3D && !q.o) q.o = q.position.clone(); }
}; }
/* cada fusil con su juego de mira, boca y agarres: el del 1891 entra y sale entero */
{ const t0 = tipoFusil; let F0 = null, A0 = null; tipoFusil = function (k) { if (!A0) { A0 = {}; for (const q in MAU91.a) A0[q] = ARMAS.fusil[q]; } if (!F0) F0 = FUEGO.fusil; FUEGO.fusil = k === 'mau91' && CERR.mau91 ? CERR.mau91.F : F0; t0(k); Object.assign(ARMAS.fusil, k === 'mau91' ? MAU91.a : A0); }; }
{ const m0 = MANEJO.fusil; MANEJO.fusil = function (k, tk) { const o = m0(k, tk), p = FP.p; if (CE.k === 'mau91' && p.percutor) p.percutor.position.z = p.percutor.o.z + p.cerrojo.position.z - p.cerrojo.o.z; return o; }; }
{ const p0 = pasoManos; pasoManos = function (dt, vel) { const h = CERR.mau91 && CERR.mau91.hoja; if (h) h.visible = FP.hoja.visible; p0(dt, vel); if (h) h.visible = FP.hoja.visible; }; }
/* tropa: de cerca el modelo entero; de lejos, el de mil triángulos y un solo dibujo */
Object.assign(ARM3, { fusil_91: ['m_mau91_3', .45] });
function mau91Tropa() {
  const g = new T.Group(), a = modelo('m_mau91'), b = modelo('m_mau91_3'), w = new T.Group(); a.traverse((m) => { if (m.isMesh) { m._lz = 1; m.castShadow = false; m.receiveShadow = true; } }); for (const m of b.children) m.frustumCulled = true;
  g.name = 'lod'; g.userData = { n: 'm_mau91', t: 3.5, r: .62, c: [0, 0, -.36] }; g.add(a, b); a.visible = false; LOD.L.add(g); w.add(g); w.p = { raiz: w }; w.clave = 'm_mau91_3'; w.scale.setScalar(w.esc = 1 / KS); w.largo = .45; w.boca = bocaDe('m_mau91_3', -1); return w;
}
/* el gesto de los soldados con este fusil es el rotativo, no el tiro recto del Mannlicher */
{ const c0 = cerNPC; cerNPC = function (F, u, recto) { return c0(F, u, recto && !enMir()); }; }
/* la bayoneta del 1891, en la vaina, en la mano y calada: los argentinos de esta campaña la llevan en lugar de la genérica */
{ const D = { bayoneta3: 'm_env91_3', hoja3: 'm_bay91_3', vaina3: 'm_vai91_3' }, m0 = modelo, c0 = cuerpo, k0 = calarEn; let va = 0; const con = (si, f) => { const v = va; va = si; try { return f(); } finally { va = v; } };
  modelo = function (n, ...q) { return m0(va && D[n] || n, ...q); };
  cuerpo = function (uni) { return con(enMir() && /^(pre|arg)/.test(uni), () => c0.apply(this, arguments)); };
  calarEn = function (e) { return con(enMir() && (e.fac === 'pre' || esArg(e.fac)), () => k0.apply(this, arguments)); }; }
