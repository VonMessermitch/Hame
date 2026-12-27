/* ANATOMÍA · hasta dónde gira cada articulación, con los rangos clínicos (AAOS / Kapandji), en grados. La malla en reposo está de pie, con los brazos al costado y las palmas al muslo.
   Cada giro local se parte en balanceo (hacia dónde va el hueso) y torsión (sobre su propio largo). El balanceo se limita con un cono de cuatro lados: adelante, atrás, afuera, adentro.
   Pasado el 88 % del rango el giro se va frenando y nunca llega de golpe al tope, como un ligamento: sin saltos entre un cuadro y el siguiente. */
'use strict';
const ANATO = { on: 1, lejos: 45, hueso: {   /* [adelante, atrás, afuera, adentro, torsión hacia adentro, torsión hacia afuera] */
  es: [45, 18, 20, 20, 12, 12], ch: [45, 18, 20, 20, 35, 35],            /* columna lumbar y dorsal: 85-90 de flexión, 35 de costado, 45 de giro entre las dos */
  cu: [30, 32, 24, 24, 42, 42], hd: [30, 32, 24, 24, 42, 42],            /* cuello: 50-60 / 60 / 45 / 80 */
  c: [32, 25, 45, 14, 25, 25],                                           /* clavícula: antepulsión 30, retropulsión 25, elevación 45, descenso 10 */
  a: [180, 60, 180, 50, 95, 90],                                         /* hombro */
  m: [24, 34, 70, 80, 85, 90],                                           /* muñeca: con la palma al muslo, adelante es radial y adentro es flexión; la torsión es la del antebrazo entero (pronación y supinación) */
  l: [122, 30, 46, 28, 42, 48],                                          /* cadera: con la rodilla doblada llega a 120 */
  p: [30, 50, 18, 34, 22, 22], d: [68, 40, 6, 6, 6, 6] } };               /* tobillo: dorsiflexión 20 a 30 con carga, plantar 50; metatarso: 70 / 40 */
const _an = { t: nQ(4), v: nV(3), r: {} };
/* balanceo y torsión de q sobre el largo del hueso. up: el hueso crece hacia arriba (columna) */
function parteGiro(q, o) { const l = hyp(q.y, q.w), tw = _an.t[0], sw = _an.t[1]; if (l < 1e-5) tw.identity(); else tw.set(0, q.y / l, 0, q.w / l); if (tw.w < 0) tw.set(0, -tw.y, 0, -tw.w); sw.copy(q).multiply(_an.t[2].copy(tw).invert()); if (sw.w < 0) sw.set(-sw.x, -sw.y, -sw.z, -sw.w); const s = hyp(sw.x, sw.z), a = 2 * Math.atan2(s, sw.w), k = s > 1e-6 ? a / s : 0; o.x = sw.x * k; o.z = sw.z * k; o.a = a; o.t = 2 * Math.atan2(tw.y, tw.w); return o; }
/* cuánto del rango usa: 1 = tope */
const GR = 180 / PI; function usoGiro(k, q, o) {
  const b = k.length > 1 && !/^(es|ch|cu|hd)$/.test(k) ? k[0] : k, L = ANATO.hueso[b], up = b === 'es' || b === 'ch' || b === 'cu' || b === 'hd', iz = /[L2]$/.test(k) && !up; parteGiro(q, o); const fx = up ? o.x : -o.x, lz = up ? Math.abs(o.z) : iz ? o.z : -o.z;   /* adelante y afuera, positivos */
  o.F = fx * GR; o.A = lz * GR; o.T = (iz ? -o.t : o.t) * GR; o.s = hyp(o.F / (fx > 0 ? L[0] : L[1]), o.A / (lz > 0 ? L[2] : L[3])); o.w = Math.abs(o.T) / (o.T > 0 ? L[4] : L[5]); return o;
}
/* deja un giro dentro de su rango. Devuelve 1 si tuvo que tocarlo. f: margen sobre el tope */
const blando = (x) => x <= .88 ? x : .88 + .12 * (1 - Math.exp((.88 - x) / .12));
function limita(k, q, f) {
  const o = usoGiro(k, q, _an.r), s = o.s / f, w = o.w / f; if (s <= .88 && w <= .88) return 0; const e = s > .88 ? blando(s) / s : 1, g = w > .88 ? blando(w) / w : 1;
  const a = hyp(o.x, o.z) * e, m = a > 1e-5 ? Math.sin(a / 2) / hyp(o.x, o.z) : 0, sw = _an.t[1].set(o.x * m, 0, o.z * m, Math.cos(a / 2));
  q.copy(sw).multiply(_an.t[2].set(0, Math.sin(o.t * g / 2), 0, Math.cos(o.t * g / 2))); return 1;
}
const _anW = {}, _anQ = nQ(6), _anV = nV(6);
/* se llama con el cuadro ya posado (giros locales listos). Las manos vuelven a donde estaban: si el tronco o la clavícula se corrigen, el brazo se resuelve de nuevo hacia la misma muñeca */
function anatomia(e, dt) {
  if (!ANATO.on || !e.g.J.prop || e.lej !== undefined && e.lej > ANATO.lejos) return; const H = e.g.H, L = H.L, suelto = e.toma || e.muerto, W = _anW; let mueve = 0;
  const glob = (o) => { o.b = (o.b || nQ(1)[0]).copy(H.b.quaternion); o.es = (o.es || nQ(1)[0]).copy(o.b).multiply(H.es.quaternion); o.ch = (o.ch || nQ(1)[0]).copy(o.es).multiply(H.ch.quaternion); }, hombroEn = (k, v) => { const c = H['c' + k], p = _anV[4].copy(H.es.position).applyQuaternion(W.b); p.add(_anV[5].copy(H.ch.position).applyQuaternion(W.es)); p.add(_anV[5].copy(c.position).applyQuaternion(W.ch)); _anQ[4].copy(W.ch).multiply(c.quaternion); return v.copy(H['a' + k].position).applyQuaternion(_anQ[4]).add(p); };
  glob(W); for (const k of ['R', 'L']) { const w = W[k] = W[k] || { m: nV(1)[0], e: nV(1)[0], s: nV(1)[0], q: nQ(1)[0], a: nQ(1)[0], b: nQ(1)[0] }; hombroEn(k, w.s); const a = _anQ[0].copy(_anQ[4]).multiply(H['a' + k].quaternion), b = _anQ[1].copy(a).multiply(H['e' + k].quaternion); w.e.set(0, -L[k].lA, 0).applyQuaternion(a).add(w.s); w.a.copy(a); w.b.copy(b); w.m.set(0, -L[k].lB, 0).applyQuaternion(b).add(w.e); w.q.copy(b).multiply(H['m' + k].quaternion); }
  /* columna: lo que la lumbar no puede girar lo toma la dorsal; la dirección del pecho no cambia */
  { const t = _anQ[2].copy(H.es.quaternion).multiply(H.ch.quaternion); if (limita('es', H.es.quaternion, 1)) { H.ch.quaternion.copy(_anQ[3].copy(H.es.quaternion).invert()).multiply(t); mueve = 1; } if (limita('ch', H.ch.quaternion, suelto ? 1 : 1.12)) mueve = 1; }
  /* cuello: la mitad cada vértebra, y recién entonces el tope */
  { const t = _anQ[2].copy(H.cu.quaternion).multiply(H.hd.quaternion); H.cu.quaternion.identity().slerp(t.w < 0 ? t.set(-t.x, -t.y, -t.z, -t.w) : t, .5); H.hd.quaternion.copy(H.cu.quaternion); limita('cu', H.cu.quaternion, 1); limita('hd', H.hd.quaternion, 1); }
  for (const k of ['R', 'L']) if (limita('c' + k, H['c' + k].quaternion, 1)) mueve = 1;
  /* el brazo gira lo mínimo para volver a la misma muñeca: cada hueso conserva la torsión que traía */
  const lleva = (q, d0, d1) => q.premultiply(_anQ[3].setFromUnitVectors(d0, d1)), pone = (k, qc, a, b, w) => { H['a' + k].quaternion.copy(_anQ[2].copy(qc).invert()).multiply(a); H['e' + k].quaternion.copy(_anQ[2].copy(a).invert()).multiply(b); H['m' + k].quaternion.copy(_anQ[2].copy(b).invert()).multiply(w.q); };
  if (mueve) { glob(W); for (const k of ['R', 'L']) { const w = W[k], S = hombroEn(k, _anV[0]), qc = _anQ[5].copy(_anQ[4]), po = _anV[1].copy(w.e).sub(w.s).add(w.e).sub(w.m); if (po.lengthSq() < 4e-4) po.set(0, -.3, -1).applyQuaternion(W.ch); dosHuesos(S, w.m, L[k].lA, L[k].lB, po, _anQ[0], _anQ[1], 0);
      const u = _anV[2].set(0, -1, 0).applyQuaternion(_anQ[0]), v = _anV[3].set(0, -1, 0).applyQuaternion(_anQ[1]), a = _anQ[0].copy(w.a), b = _anQ[1].copy(w.b); lleva(a, _anV[4].set(0, -1, 0).applyQuaternion(a), u); lleva(b, _anV[4].set(0, -1, 0).applyQuaternion(b), v); pone(k, qc, a, b, w); } }
  /* la mano que agarra no se tuerce de más: se acomoda el codo, girando alrededor de la línea hombro–muñeca, y de a poco */
  if (!suelto && e.arma3 && !e.sinArma) { const G = e.anC || (e.anC = [0, 0]), kd = 1 - Math.exp(-(dt || .03) * 6); for (const [i, k] of [[0, 'R'], [1, 'L']]) { const w = W[k], S = hombroEn(k, _anV[0]), qc = _anQ[5].copy(_anQ[4]), eje = _anV[2].copy(w.m).sub(S).normalize(), a0 = _anQ[0].copy(qc).multiply(H['a' + k].quaternion), b0 = _anQ[1].copy(a0).multiply(H['e' + k].quaternion), uso = (g) => { const o = usoGiro('m' + k, _anQ[2].copy(b0).premultiply(_anQ[3].setFromAxisAngle(eje, g)).invert().multiply(w.q), _an.r); return Math.max(o.s, o.w); };
      const u0 = uso(0); let me = u0, g = 0; if (u0 > .9) for (let j = 1; j <= 5; j++) for (const s of [1, -1]) { const u = uso(s * j * .15) + j * .035; if (u < me - .02) { me = u; g = s * j * .15; } } G[i] += (g - G[i]) * kd; if (Math.abs(G[i]) > .01) { const r = _anQ[3].setFromAxisAngle(eje, G[i]); a0.premultiply(r); b0.premultiply(r); pone(k, qc, a0, b0, w); } } }
  if (suelto) for (const k of ['R', 'L']) limita('a' + k, H['a' + k].quaternion, 1);
  /* piernas: el pie que pisa manda; parado sólo se frena lo que ninguna cadera ni tobillo hace. Caído o cuerpo a tierra, el rango justo */
  const piso = H.pel.position.y < .5 || e.muerto ? 1 : 1.3; for (const n of [1, 2]) { if (suelto) { const q = _anQ[0].copy(H.b.quaternion).invert().multiply(H['l' + n].quaternion); if (limita('l' + n, q, piso * 1.1)) H['l' + n].quaternion.copy(H.b.quaternion).multiply(q); } 
    const P = H['p' + n].quaternion, D_ = H['d' + n].quaternion; if (suelto) { limita('p' + n, P, piso); limita('d' + n, D_, 1); continue; }
    /* cuánto se despega la suela: apoyada, el tobillo no se toca (girarlo hundiría la punta); en el aire, el tope entero */
    const l = L[n === 1 ? 'R' : 'L'], q = _anQ[0].copy(H['l' + n].quaternion), t = _anV[0].copy(H['l' + n].position).add(H.pel.position).add(_anV[1].set(0, -l.c, 0).applyQuaternion(q)); q.multiply(H['k' + n].quaternion); t.add(_anV[1].set(0, -l.d, 0).applyQuaternion(q)); q.multiply(P); const alto = t.y + Math.min(_anV[1].set(0, -TOB, .16).applyQuaternion(q).y, _anV[2].set(0, -TOB, -.06).applyQuaternion(q).y), k = tramo(alto, .005, .06);
    if (k > 0) { const a = _anQ[1].copy(P); if (limita('p' + n, P, piso)) P.copy(a.slerp(P, k)); a.copy(D_); if (limita('d' + n, D_, 1)) D_.copy(a.slerp(D_, k)); } }
}
/* lo último del cuadro: la muñeca, cuando ya se apartaron los brazos del cuerpo */
function munecas(e) { if (!ANATO.on || !e.g.J.prop || e.lej !== undefined && e.lej > ANATO.lejos) return; const f = e.toma || e.muerto || e.sinArma || !e.arma3 ? 1 : e.cbK ? 1.6 /* a cubierto se tira torcido: antes que soltar el arma, la muñeca cede */ : 1.15; for (const k of ['mR', 'mL']) limita(k, e.g.H[k].quaternion, f); }
