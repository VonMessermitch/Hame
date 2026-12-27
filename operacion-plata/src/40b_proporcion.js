/* PROPORCIONES · cuerpos con medidas de persona. La malla original trae los hombros y las caderas muy abiertos, el antebrazo más largo que el brazo y la línea
   de la pierna 4 cm por fuera de la rodilla verdadera. Acá se mide el centro real de cada pierna, se calcula dónde va cada articulación y se lleva la tela con
   su hueso usando los mismos pesos; después el esqueleto, el equipo y las zonas de impacto salen de las medidas nuevas.
   Cada cuerpo corregido es una copia (nombre + 'p'): los bandos que siguen con el original no cambian */
'use strict';
const PROPO = { hombro: .86, tronco: .87, brazo: 1.09, ante: .8, grueso: .93, muslo: .93, rodilla: .535, cadera: .112, alza: .045, mano: .93, pie: .88, ruedo: .075 };
/* Anatomía (Drillis y Contini, en partes de la altura; estos cuerpos miden 1,86 en la malla): cadera 53 %, rodilla 28,5 %, brazo 18,6 %, antebrazo 14,6 %, mano 10,8 %, pie 15,2 %.
   alza: la articulación de la cadera sube y la pierna se alarga desde arriba; la cintura, el pecho y los pies quedan donde estaban, así el equipo y las animaciones siguen valiendo.
   ruedo: la falda de la chaquetilla se acorta hasta la entrepierna. mano y pie: largo respecto del original */
/* los de bombacha (infantería uruguaya y paraguaya, marinería) traen el brazo corto y la espalda más ancha todavía */
const PROPO_T = Object.assign({}, PROPO, { hombro: .81, tronco: .83, brazo: 1.2, ante: .93 }), propoDe = (n) => /Tommy|Soldier3p?$/.test(n) ? PROPO_T : PROPO;
/* los chilenos ya vienen con medidas de persona: solo toman los movimientos */
const conCopia = (n) => !/Chile|Mujer|Thug/.test(n);
/* cuerpos que son otro con distinta lámina */
const GEMELO = { s_Cabo: 's_Soldier6' }; function gemelo(n) { const o = GEMELO[n]; if (!o || CAB[n]) return; CAB[n] = Object.assign({}, CAB[o], { piel: Object.assign({}, CAB[o].piel), J: JSON.parse(JSON.stringify(CAB[o].J)) }); LABIOS[n] = LABIOS[o]; OJO_CARA[n] = OJO_CARA[o]; }
function cuerposPropios(L) { for (const n of L) { gemelo(n); const M = CAB[n], k = n + 'p'; if (!conCopia(n)) { M.J.prop = 1; continue; } if (CAB[k]) continue; CAB[k] = Object.assign({}, M, { piel: Object.assign({}, M.piel), J: JSON.parse(JSON.stringify(M.J)), prop: 1 }); LABIOS[k] = LABIOS[n]; if (VIEJO3[n]) VIEJO3[k] = 1; for (const S of [SKA, SKM, SKU]) if (S[n]) S[k] = S[n]; } return L.map((n) => conCopia(n) ? n + 'p' : n); }
/* centro de una pierna a cierta altura, cortando la malla */
function centroPierna(geo, k, y) {
  const P = geo.attributes.position, I = geo.index.array; let a = 9, b = -9; for (let t = 0; t < I.length; t += 3) for (let j = 0; j < 3; j++) { const p = I[t + j], q = I[t + (j + 1) % 3], ya = P.getY(p), yb = P.getY(q); if ((ya < y) === (yb < y)) continue; const x = lerp(P.getX(p), P.getX(q), (y - ya) / (yb - ya)); if ((x > 0) !== (k === 'L')) continue; a = Math.min(a, x); b = Math.max(b, x); } return (a + b) / 2;
}
function proporcion(geo, J, n) {
  const F = propoDe(n), P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, V = (x, y, z) => new T.Vector3(x, y, z || 0), B = {}, U = {};
  for (const k of ['R', 'L']) {
    const n = k === 'R' ? 1 : 2, g = k === 'R' ? -1 : 1, s0 = V(J['sh' + k][0], J['sh' + k][1]), c0 = V(...J['co' + k]), m0 = V(...J['mu' + k]), s1 = s0.clone(); s1.x *= F.hombro;
    const c1 = c0.clone().sub(s0).multiplyScalar(F.brazo).add(s1), m1 = m0.clone().sub(c0).multiplyScalar(F.ante).add(c1);
    /* tramo: estira a lo largo del hueso y afina de través; puesto: se mueve entero */
    const tramoH = (a0, b0, a1, b1, gr) => { const d0 = b0.clone().sub(a0), l0 = d0.length(); d0.divideScalar(l0); const q = new T.Quaternion().setFromUnitVectors(d0, b1.clone().sub(a1).normalize()), l1 = b1.distanceTo(a1), t = V(0, 0), r = V(0, 0); return (v) => { r.copy(v).sub(a0); const u = r.dot(d0); t.copy(d0).multiplyScalar(u); r.sub(t).multiplyScalar(gr).add(t.multiplyScalar(l1 / l0)); return r.applyQuaternion(q).add(a1); }; }, chico = (a, b, e, ez) => (v) => r_.copy(v).sub(a).multiply(_vb.set(e, e, ez || e)).add(b), r_ = V(0, 0), puesto = (a, b) => { const d = b.clone().sub(a), r = V(0, 0); return (v) => r.copy(v).add(d); };
    B['a' + k] = tramoH(s0, c0, s1, c1, F.grueso); B['e' + k] = B['r' + k] = tramoH(c0, m0, c1, m1, F.grueso); for (const h of 'mgfijt') B[h + k] = chico(m0, m1, F.mano); B['q' + k] = puesto(c0, c1); B['s' + k] = puesto(s0, s1);
    /* pierna: de las medidas reales de la malla a cadera más junta y rodilla más alta */
    const xt = centroPierna(geo, k, .13), xr = centroPierna(geo, k, .5), h0 = V(g * F.cadera / F.tronco, HIP), r0 = V(xr, .5, -.01), t0 = V(xt - (xr - xt) * .08, TOB, ZTB), h1 = V(g * F.cadera, HIP + F.alza), dx = h1.x - h0.x, r1 = V(xr + dx * 1.4, F.rodilla, -.01), t1 = V(t0.x + dx * 1.4, TOB, ZTB);
    B['l' + n] = B['u' + n] = tramoH(h0, r0, h1, r1, F.muslo); B['k' + n] = tramoH(r0, t0, r1, t1, .96); { const t2 = V(t0.x, 0, ZTB), t3 = V(t1.x, 0, ZTB); B['p' + n] = B['d' + n] = (v) => { const p = r_.copy(v).sub(t2); p.x *= .95; p.z *= F.pie; return p.add(t3); }; } B['o' + n] = puesto(r0, r1); B['n' + n] = puesto(h0, h1);
    U[k] = { sh: [s1.x, s1.y], co: c1.toArray(), mu: m1.toArray(), de: V(...J['de' + k]).sub(m0).multiplyScalar(F.mano).add(m1).toArray(), HP: [h1.x, HIP + F.alza], RO: [r1.x, r1.y, r1.z], TO: [t1.x, TOB] };
  }
  const v = new T.Vector3(), o = new T.Vector3(), cu = J.neck[1], tr = (q) => { const f = lerp(F.tronco, 1, tramo(q.y, cu - .1, cu + .02)); return _va.set(q.x * f, q.y + F.ruedo * (1 - tramo(q.y, .74, 1.03)), q.z * lerp(.96, 1, tramo(q.y, cu - .1, cu + .02))); };
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); o.set(0, 0, 0); for (let j = 0; j < 4; j++) { const w = SW.array[i * 4 + j]; if (w) o.addScaledVector((B[HUE[SI.array[i * 4 + j]]] || tr)(v), w); } P.setXYZ(i, o.x, o.y, o.z); }
  P.needsUpdate = true; for (const k in U) for (const h in U[k]) J[h + k] = U[k][h]; J.prop = 1;
}
const PROPIOS = /^(arg|uru|gua|tan|gen|par|dis|chi|mar|civ|sal|pue|pub|her)(_|$)/;   /* todos; los civiles conservan sus medidas y toman los movimientos */
