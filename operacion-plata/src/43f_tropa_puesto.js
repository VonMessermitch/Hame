/* TROPA DEL PUESTO · misión I de Formosa (capítulo 9). Cada gendarme con nombre tiene siempre el mismo cuerpo, la misma carga y la misma talla; los anónimos y los que cruzan
   el río se reparten en ronda, así dos vecinos no salen iguales. Se monta encima de soldado() (mismo constructor, mismo esqueleto) y usa de 43c_plata.js el material propio
   por soldado (tono de la tela, polvo, barro, agua) y sus colgantes. No cambia texturas ni mallas, ni agrega cascos o gorras: cada cuerpo trae el suyo */
'use strict';
const tp9 = () => !!CAPS[JUEGO.cap] && CAPS[JUEGO.cap].id === 'f1' && !SALA.on;
/* c cuerpo · kit [función, variante] del correaje · t tono de la tela · h estatura · w ancho */
const TPQ = {
  Quiroga: { c: 's_Soldier6', kit: ['oficial_sub', 0], t: 1, h: 1.015, w: 1.05 },     /* sargento: gorra negra, prismáticos y portaplanos */
  Paredes: { c: 's_Soldier3', kit: ['fusilero', 6], t: .9, h: .965, w: .955 },        /* telegrafista: de gorra, con la bobina de cable a la espalda */
  Luna: { c: 's_Soldier14', kit: ['fusilero', 5], t: 1.08, h: 1.035, w: .945 },       /* el más joven, alto y flaco, con toda la marcha encima */
  Medina: { c: 's_Soldier16', kit: ['medico', 1], t: .96, h: .985, w: 1 },            /* enfermero: brazal, bolso y botiquín */
  Heredia: { c: 's_Soldier3', t: 1.16, h: .99, w: .97 },                              /* herido: en mangas, sin correaje ni casco, vendado */
  Sosa: { c: 's_Cabo', sk: 1, kit: ['subfusil', 0], t: 1, h: 1, w: 1.055 },           /* cabo: el cuerpo de cabo, con su lámina */
  Ledesma: { kit: ['oficial_sub', 1], t: 1, h: 1.04, w: .985 }
};
const TPR = { g: null, gen: 0, par: 0 };
const TP_GEN = ['s_Soldier14', 's_Soldier16'], TP_PAR = ['s_Tommy1', 's_Soldier3', 's_Tommy5', 's_Tommy3'];
/* lo que se le nota a cada bando: el gendarme trae el polvo del camino; el que cruza, las piernas mojadas y barro de la orilla */
const TPD = { gen: { h: .35, b: .35, bh: .42, bc: 0x8a7256 }, par: { m: .8, mh: .9, b: .85, bh: .52, bc: 0x574430, h: .2 }, arg: { h: .55, b: .25, bh: .35, bc: 0x8a7256 } };
/* el mismo soldado() con otro cuerpo: se presta una entrada de UNI por el tiempo de armarlo, así el nombre del uniforme (y lo que depende de él) no cambia */
function tpCon(uni, c, sk, s0, args) {
  const U0 = UNI[uni]; if (!c || !U0 || !CAB[c] && c !== 's_Cabo') return s0(...args);
  UNI[uni] = Object.assign({}, U0, { c: cuerposPropios([c]), pr: 1, sinCasco: null, h: c === 's_Soldier3' ? 0 : U0.h }, sk ? { sk: SKA } : {});
  try { return s0(...args); } finally { UNI[uni] = U0; }
}
/* franja ceñida al torso, con los pesos de la tela que tiene debajo: se dobla con el cuerpo en vez de flotar. a0–a1: tramo de la vuelta (0–1) */
function tpFaja(e, y0, y1, sep, col, a0, a1, rota) {
  const To = torsoDe(CAB[e.g.nom]), P = [], SI = [], SW = [], I = [], N = 40, m = e.g.malla, A = To.A, eW = A.skinWeight.array instanceof Uint8Array ? 1 / 255 : 1;
  for (let i = 0; i <= N; i++) { const a = lerp(a0, a1, i / N) * 2 * PI; for (let j = 0; j < 2; j++) { const k = a1 - a0 < 1 ? .25 + .75 * Math.sqrt(Math.sin(i / N * PI)) : 1 /* un tramo corto es la mancha: ovalada */, y = (y0 + y1) / 2 + (j ? .5 : -.5) * (y1 - y0) * k + (rota || 0) * Math.sin(i * .9 + j * 2.3), h = pega(To, 0, y, -.01, Math.sin(a), 0, Math.cos(a)), w = {};
    let x = Math.sin(a) * .17, z = -.01 + Math.cos(a) * .13; if (h) { x = h.x + Math.sin(a) * sep; z = h.z + Math.cos(a) * sep; h.i.forEach((v, k) => { for (let q = 0; q < 4; q++) { const b = A.skinIndex.array[v * 4 + q], p = A.skinWeight.array[v * 4 + q] * eW * h.w[k]; if (p > 0) w[b] = (w[b] || 0) + p; } }); } else w[IH.es] = 1;
    const L = Object.entries(w).sort((p, q) => q[1] - p[1]).slice(0, 4), S = L.reduce((s, q) => s + q[1], 0) || 1; P.push(x, y, z); for (let q = 0; q < 4; q++) { SI.push(L[q] ? +L[q][0] : 0); SW.push(L[q] ? L[q][1] / S : 0); } } }
  for (let i = 0; i < N; i++) { const v = i * 2; I.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(SW, 4)); g.setIndex(I); g.computeVertexNormals(); g.propia = 1;
  const s = new T.SkinnedMesh(g, new T.MeshLambertMaterial({ color: col, side: T.DoubleSide, skinning: true })); e.g.inn.add(s); s.bind(m.skeleton, m.bindMatrix); s.bindMode = 'attached'; s.frustumCulled = false; s.receiveShadow = true; s._lz = 1; e.pl.cosas.push([s, 45]); return s;
}
/* bobina de línea: dos tapas de madera y el cable arrollado, chata contra los riñones */
function tpBobina(e) {
  const n = e.g.nom, y = 1.19, z = plEspalda(n, y) - .05, Y = y - YES;
  plPon(e, 'es', [[gC, 0x6e5230, 0, Y, z - .032, HP, 0, 0, .19, .012, .19], [gC, 0x1d1f20, 0, Y, z, HP, 0, 0, .15, .052, .15], [gC, 0x6e5230, 0, Y, z + .032, HP, 0, 0, .19, .012, .19], [gC, 0x2a2b2c, 0, Y, z - .042, HP, 0, 0, .045, .012, .045], [gB, 0x3a2416, 0, Y + .105, z + .006, 0, 0, 0, .03, .05, .014]], 60);
}
function tpViste(e, Q) {
  const nom = e.n, bando = e.fac === 'gen' ? 'gen' : e.fac === 'par' ? 'par' : 'arg';
  e.pl = { cosas: [] }; plDesgaste(e, TPD[bando]); const U = e.g.malla.material.userData.plata; if (Q) U.plT.value.multiplyScalar(Q.t);
  const v = (k) => plAz(e.id, k), h = Q ? Q.h : 1 + (v(40) - .5) * .08, w = Q ? Q.w : 1 + (v(41) - .5) * .08; e.g.scale.set(w, h, w);
  if (!nom) { e.pl.ladeo = (v(42) - .5) * .16; e.pl.gira = (v(43) - .5) * .45; }
  const n = e.g.nom, zr = (y) => plEspalda(n, y);
  if (nom === 'Heredia') { quitarKit(e); tpFaja(e, 1.22, 1.345, .011, 0xcfc6ac, 0, 1, .004); tpFaja(e, 1.24, 1.32, .016, 0x6e140c, .09, .22, .004); }
  else if (nom === 'Paredes') tpBobina(e);
  else if (nom === 'Medina') plCuelga(e, 'es', 'g_botiquin', 0, 1.06 - YES, zr(1.06) - .07, 0, { rx: -HP, l: 60 });
  else if (nom === 'Quiroga' || nom === 'Ledesma') { const k = nom === 'Quiroga' ? -1 : 1; plCuelga(e, 'es', 'g_planos', k * .215, .97 - YES, -.06, k * 1.35, { rx: -.08, l: 45 }); }
  else if (nom === 'Sosa') plCuelga(e, 'es', 'g_manta', 0, 1.13 - YES, zr(1.13) - .07, 0, { s: .82, l: 60 });
  else if (!nom && CAL.v > 0 && e.arma !== 'fm') { /* los anónimos: uno de cada tres lleva la manta arrollada sobre los riñones (la mochila ya trae la suya) */
    const K = e.g.H.kit, moch = K && KITS[K.id][K.vr].p.some((q) => /mochila/.test(q[0]));
    if (e.id % 3 === 0 && !moch) plCuelga(e, 'es', 'g_manta', 0, 1.13 - YES, zr(1.13) - .07, 0, { s: .82, l: 40 }); }
}
{ const s0 = soldado;
  soldado = function (uni, x, z, o) {
    if (!tp9() || !/^(gen|par|arg)/.test(uni)) return s0(uni, x, z, o);
    if (TPR.g !== MUN.g) { TPR.g = MUN.g; TPR.gen = TPR.par = 0; }
    o = Object.assign({}, o); const Q = o.n && TPQ[o.n]; let c = Q && Q.c;
    if (!Q && uni === 'gen') { const k = TPR.gen++; c = TP_GEN[k % 2]; if (o.kit === undefined) { const a = o.arma; o.kit = a === 'fm' ? 'ametrallador' : a === 'subfusil' ? 'subfusil' : 'fusilero'; o.kitv = a === 'fm' ? 0 : a === 'subfusil' ? 3 : [1, 5, 2, 6][k % 4]; } }
    else if (!Q && uni === 'par') c = TP_PAR[TPR.par++ % 4];
    if (Q && Q.kit) { o.kit = Q.kit[0]; o.kitv = Q.kit[1]; }
    const e = tpCon(uni, c, Q && Q.sk, s0, [uni, x, z, o]); tpViste(e, Q); return e;
  };
}
