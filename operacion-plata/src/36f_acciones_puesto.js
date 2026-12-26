/* ACCIONES DEL PUESTO · lo que se ve en las manos mientras el cabo empalma, venda, levanta una pista, cambia las pilas o repone (solo capítulo 9).
   No toca el guion ni los tiempos: se cuelga del botón de usar y de pasoManos. Los brazos son los de siempre (mano/agarre/antebrazo): el arma baja fuera
   de cuadro y suben las manos con el objeto. Cualquier cosa que pida el arma (tirar, apuntar, recargar, moverse, recibir un tiro) la corta en el acto.
   Cada gesto: dos bases (una por mano) que se mueven con su objeto colgado, así los dedos no se despegan nunca. */
'use strict';
const AP9 = { on: null, w: 0, t: 0, sale: 0, visto: null, ult: 0, G: null, BR: new T.Group(), BL: new T.Group(), p0: new T.Vector3(), r0: new T.Euler() };
const AP9_QUE = [[/revisar el cable/i, 'corte', 0], [/empalmar/i, 'empalme', 0], [/atender al herido/i, 'venda', 0], [/vainas/i, 'vaina', 1.9], [/libro de guardia/i, 'libro', 2.4], [/pilas de repuesto/i, 'pila', 0], [/conectar las pilas/i, 'conecta', 0], [/curarse/i, 'repone', 1.8]];

/* ------------------------------------------------------------------ objetos en la mano (una sola vez; el peine es el mismo del fusil) */
function ap9Objetos() {
  if (AP9.G) return; const G = AP9.G = new T.Group(), BR = AP9.BR, BL = AP9.BL; G.add(BR, BL); FP.g.add(G);
  const caja_ = (padre, L) => { const m = meshU(L); m.visible = false; padre.add(m); return m; };
  const palo = (col, x0, y0, z0, x1, y1, z1, d) => { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = hyp(dx, dy, dz), e = _eu.setFromQuaternion(_q1.setFromUnitVectors(_v1.set(0, 1, 0), _v2.set(dx, dy, dz).normalize())); return [gC, col, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, e.x, e.y, e.z, d, l, d]; };
  const FORRO = 0x2a2420, COBRE = 0xd8844a;
  /* cabo de línea: forro negro que sale por fuera del puño y punta de cobre pelada hacia adentro. s: 1 derecho, -1 izquierdo */
  const cabo = (s) => [palo(FORRO, -.026 * s, 0, 0, .075 * s, 0, 0, .014), palo(FORRO, .074 * s, 0, 0, .17 * s, -.06, .02, .014), palo(FORRO, .168 * s, -.059, .02, .26 * s, -.24, .05, .014), palo(COBRE, -.078 * s, 0, 0, -.024 * s, 0, 0, .0065), palo(COBRE, -.076 * s, 0, 0, -.092 * s, .012, -.004, .0035), palo(COBRE, -.076 * s, 0, 0, -.09 * s, -.01, .006, .0035)];
  const O = AP9.O = { cR: caja_(BR, cabo(1)), cL: caja_(BL, cabo(-1)) };
  /* la empalmadura: vueltas de cobre que van apareciendo */
  O.vueltas = []; for (let i = 0; i < 7; i++) O.vueltas.push(caja_(G, [palo(COBRE, 0, .008, 0, .002, 0, .008, .0048), palo(COBRE, .002, 0, .008, .004, -.008, 0, .0048), palo(COBRE, .004, -.008, 0, .006, 0, -.008, .0048), palo(COBRE, .006, 0, -.008, .008, .008, 0, .0048)]));
  /* rollo de venda y la tira hasta la otra mano */
  O.rollo = caja_(BR, [[gC, 0xe6dcc4, 0, 0, 0, 0, 0, 0, .044, .066, .044], [gC, 0xb8ac90, 0, .0335, 0, 0, 0, 0, .026, .002, .026], [gC, 0xb8ac90, 0, -.0335, 0, 0, 0, 0, .026, .002, .026], [gC, 0xcfc4a8, 0, 0, 0, 0, 0, 0, .045, .008, .045]]);
  { const g = new T.PlaneGeometry(1, 1, 8, 1), m = O.tira = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xe6dcc4, roughness: 1, side: T.DoubleSide })); m.visible = false; G.add(m); }
  /* vaina de 7,65 */
  O.vaina = caja_(BR, [[gC, 0xd8b056, 0, .034, 0, 0, 0, 0, .0125, .062, .0125], [gC, 0xc89c40, 0, .069, 0, 0, 0, 0, .0095, .012, .0095], [gC, 0x2a2018, 0, .0755, 0, 0, 0, 0, .007, .0012, .007], [gC, 0xb08a3c, 0, .0015, 0, 0, 0, 0, .0135, .003, .0135]]);
  O.vaina.scale.setScalar(1.25); O.vaina.position.y = -.004;
  /* libro de guardia abierto: tapas de cuero y dos hojas escritas */
  { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#d9cba6'; x.fillRect(0, 0, 256, 160); x.strokeStyle = 'rgba(90,110,140,.35)'; for (let y = 22; y < 156; y += 13) { x.beginPath(); x.moveTo(6, y); x.lineTo(250, y); x.stroke(); } x.fillStyle = 'rgba(80,50,20,.25)'; x.fillRect(125, 0, 6, 160); x.strokeStyle = '#2a2430'; x.lineWidth = 1.3; let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let p = 0; p < 2; p++) for (let f = 0; f < (p ? 5 : 10); f++) { let X = 10 + p * 128; const Y = 19 + f * 13, fin = X + 50 + az() * 56; while (X < fin) { const w = 6 + az() * 16; x.beginPath(); x.moveTo(X, Y); for (let k = 2; k < w; k += 2) x.lineTo(X + k, Y - az() * 6 + 1); x.stroke(); X += w + 4; } } x.fillStyle = '#2a2430'; x.font = 'italic 13px serif'; x.font = 'italic 12px serif'; x.fillText('01:50. Remos en', 135, 97); x.fillText('el río. Son varios.', 135, 110);
    const t = new T.CanvasTexture(c); t.anisotropy = 4; const L = O.libro = new T.Group(); L.add(new T.Mesh(unir([[gB, 0x4a1e18, 0, 0, -.008, 0, 0, 0, .272, .178, .008], [gB, 0xcfc2a0, 0, 0, -.001, 0, 0, 0, .254, .164, .008]]), mat('c'))); const h = new T.Mesh(new T.PlaneGeometry(.254, .164), new T.MeshStandardMaterial({ map: t, roughness: 1, color: 0xbfbab0 })); h.position.z = .004; L.add(h); L.visible = false; BR.add(L); }
  /* pila seca de telégrafo, con su faja y los dos bornes */
  O.pila = caja_(BR, [[gC, 0x2a2c30, 0, 0, 0, 0, 0, 0, .066, .13, .066], [gC, 0xb83c24, 0, -.004, 0, 0, 0, 0, .0675, .066, .0675], [gC, 0xd8c490, 0, -.004, 0, 0, 0, 0, .0685, .024, .0685], [gC, 0x1a1412, 0, .067, 0, 0, 0, 0, .06, .006, .06], [gC, 0xc8a860, -.014, .078, 0, 0, 0, 0, .009, .022, .009], [gC, 0xc8a860, .016, .076, 0, 0, 0, 0, .009, .018, .009], [gC, 0x8a7440, -.014, .086, 0, 0, 0, 0, .016, .007, .016]]);
  O.cable2 = caja_(BR, [palo(0x7a2a20, -.045, 0, 0, .05, -.004, .01, .008), palo(0x7a2a20, .048, -.004, .01, .12, -.06, .03, .008), palo(0x7a2a20, .12, -.06, .03, .18, -.26, .05, .008), palo(COBRE, -.044, 0, 0, -.08, .001, 0, .0042), palo(COBRE, -.079, .001, 0, -.085, -.014, 0, .0042)]);
  /* lo que se repone: un peine de cinco y el rollo de venda del botiquín */
  O.peine = new T.Mesh(FP.peine.geometry, FP.peine.material); O.peine.visible = false; O.peine.scale.setScalar(1.3); O.peine.rotation.y = 1.25; BR.add(O.peine);
  O.rollo2 = new T.Mesh(O.rollo.geometry, O.rollo.material); O.pila2 = new T.Mesh(O.pila.geometry, O.pila.material); O.pila2.visible = false; BL.add(O.pila2); O.rollo2.visible = false; BL.add(O.rollo2);
  alFrente(G);
}

/* ------------------------------------------------------------------ los gestos. R/L: agarre en el espacio de su base; o: objetos; an(t, k): mueve las bases. Espacio de cámara */
const _ap9A = new T.Vector3(), _ap9B = new T.Vector3();
const ap9B = (B, x, y, z, rx, ry, rz) => { B.position.set(x, y, z); B.rotation.set(rx || 0, ry || 0, rz || 0); };
/* la tira de venda entre dos puntos, con panza */
function ap9Tira(a, b, cae) { const m = AP9.O.tira, P = m.geometry.attributes.position; m.visible = true; for (let i = 0; i <= 8; i++) { const u = i / 8, x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u) - 4 * u * (1 - u) * cae, z = lerp(a.z, b.z, u); P.setXYZ(i, x, y + .02, z - .004); P.setXYZ(i + 9, x, y - .02, z + .004); } P.needsUpdate = true; m.geometry.computeVertexNormals(); }
const AP9_PUNO = (s, o) => Object.assign({ c: [0, 0, 0], F: [-.5 * s, .12, -.86], N: [-.1 * s, -1, -.1], eje: [1, 0, 0], r: .007, pul: [-.022 * s, -.004, -.006] }, o);
const AP9_LADO = (s, o) => Object.assign({ c: [0, 0, 0], F: [-.12 * s, .1, -1], N: [-s, .06, 0], eje: [0, 1, 0], r: .02 }, o);
const AP9_G = {
  /* revisar el corte: se levanta una punta y se la mira de cerca */
  corte: { R: AP9_PUNO(1), o: ['cR'], an(t, k) { const s = Math.sin(t * 2.6); AP9.O.cR.position.x = -.032; ap9B(AP9.BR, .06, -.115 + .006 * s, -.34, .25 * s, -.45 + .12 * s, -.22 + .05 * s); } },
  /* empalme: las dos puntas se cruzan y se retuercen; las vueltas de cobre quedan */
  empalme: { R: AP9_PUNO(1), L: AP9_PUNO(-1), o: ['cR', 'cL'], an(t, k) { const j = tramo(k, .04, .24), tw = k > .24 && k < .9 ? Math.sin(t * 8.5) : 0, x = lerp(.13, .074, j), y = -.118; ap9B(AP9.BR, x, y + .004 * tw, -.37, .55 * tw, -.14, .05); ap9B(AP9.BL, -x, y - .004 * tw, -.37, -.55 * tw, .14, -.05);
      const n = Math.floor(tramo(k, .26, .86) * 7.01); for (let i = 0; i < 7; i++) { const v = AP9.O.vueltas[i]; v.visible = i < n; v.position.set(-.028 + i * .008, y, -.37); v.rotation.x = i * 1.3; } } },
  /* vendar: la izquierda sostiene el cabo de la venda y la derecha le da vueltas al rollo */
  venda: { R: AP9_LADO(1, { r: .022, c: [0, -.036, 0], pul: [-.02, -.012, -.018] }), L: AP9_PUNO(-1, { r: .006 }), o: ['rollo'], an(t, k) { const a = t * 5.2, s = Math.sin(a), c = Math.cos(a), x = .065 + .042 * c, y = -.14 + .055 * s, z = -.39 + .02 * s; ap9B(AP9.BR, x, y, z, .15 * s, .1, -.25 + .25 * c); ap9B(AP9.BL, -.085, -.15 + .006 * s, -.38, 0, .1, -.1);
      ap9Tira(_ap9A.set(-.085, -.15, -.38), _ap9B.set(x - .02, y, z), .016 + .008 * s); } },
  /* la vaina entre los dedos: se la levanta, se la gira para ver el culote */
  vaina: { R: AP9_LADO(1, { r: .008, pul: [-.012, .016, -.006] }), o: ['vaina'], an(t, k) { const a = tramo(k, .04, .32), g = tramo(k, .38, .72); ap9B(AP9.BR, lerp(.11, .022, a), lerp(-.2, -.098, a), lerp(-.29, -.285, a), .12 + .35 * g, .2 * g, .45 * a - .25 * g); } },
  /* libro: sostenido por los dos bordes; una sola base para que las tres cosas vayan juntas */
  libro: { R: { c: [.131, -.02, 0], F: [-.55, .42, -.72], N: [-.5, .1, -.86], eje: [0, 1, 0], r: .009, pul: [.1, -.035, .014] }, L: { c: [-.131, -.02, 0], F: [.55, .42, -.72], N: [.5, .1, -.86], eje: [0, 1, 0], r: .009, pul: [-.1, -.035, .014] }, junto: 1, o: ['libro'], an(t, k) { const s = Math.sin(t * 1.7); ap9B(AP9.BR, .004 * s, -.085 + .004 * Math.sin(t * 2.3), -.34, -.34 + .03 * s, .03 * s, .012 * s); } },
  /* pilas secas: salen del cajón, una en cada mano */
  pila: { R: AP9_LADO(1, { r: .033, c: [0, -.04, 0] }), L: AP9_LADO(-1, { r: .033, c: [0, -.04, 0] }), o: ['pila', 'pila2'], an(t, k) { const a = tramo(k, .04, .5), s = Math.sin(t * 3.2); ap9B(AP9.BR, lerp(.13, .085, a), lerp(-.23, -.108, a), -.37, .1, -.15, lerp(.4, .08, a) + .03 * s); ap9B(AP9.BL, lerp(-.13, -.085, a), lerp(-.25, -.116, a) - .006 * s, -.375, .1, .15, lerp(-.4, -.08, a)); } },
  /* conectar: la izquierda sostiene la pila, la derecha enhebra el cable en el borne y ajusta la tuerca */
  conecta: { R: AP9_PUNO(1, { r: .005 }), L: AP9_LADO(-1, { r: .033, c: [0, -.04, 0] }), o: ['pila', 'cable2'], enL: { pila: 1 }, an(t, k) { const px = -.08, py = -.135, pz = -.38, llega = tramo(k, .08, .4), gira = k > .45 && k < .9 ? Math.sin(t * 9) : 0; ap9B(AP9.BL, px, py, pz, .12, .1, -.06);
      /* el borne alto de la pila, ya girada */ _ap9A.set(-.014, .086, 0).applyEuler(AP9.BL.rotation).add(AP9.BL.position); ap9B(AP9.BR, lerp(.15, _ap9A.x + .082, llega), lerp(-.02, _ap9A.y + .004, llega), lerp(-.36, _ap9A.z, llega), .35 * gira, -.1, lerp(.25, .05, llega)); } },
  /* reponer: un peine en una mano y la venda en la otra, se miran y van al correaje */
  repone: { R: AP9_LADO(1, { r: .009, c: [0, -.038, 0], pul: [-.012, -.02, -.008] }), L: AP9_LADO(-1, { r: .022, c: [0, -.036, 0] }), o: ['peine', 'rollo2'], an(t, k) { const a = tramo(k, .02, .3), g = tramo(k, .62, .95); ap9B(AP9.BR, lerp(.11, .065, a) + .05 * g, lerp(-.17, -.1, a) - .17 * g, -.34 + .08 * g, .15, -.2 + .15 * a, .18 - .1 * g); ap9B(AP9.BL, lerp(-.11, -.08, a) - .05 * g, lerp(-.2, -.13, a) - .15 * g, -.36 + .08 * g, .1, .2 - .15 * a, -.2); } }
};

/* ------------------------------------------------------------------ marcha */
/* de dónde viene cada antebrazo: abajo y afuera, así la manga nunca termina dentro del cuadro */
const AP9_CR = [.34, -.52, .06], AP9_CL = [-.34, -.52, .06];
AP9.empieza = function (u) {
  const j = JUG; if (!JUEGO.on || JUEGO.cap !== 9 || !FP.R || j.st !== 'pie' || j.ap || j.fuego || j.recarga || j.lanza > 0 || j.tiroT > 0 || j.cuT > 0 || j.esT > 0 || (j.bayT > 0 && j.bayT < 1) || hyp(j.mx, j.my) > .25) return;
  const q = AP9_QUE.find((p) => p[0].test(u.txt)); if (!q) return; ap9Objetos(); this.corta(); const E = AP9_G[q[1]];
  if (!E.aR && E.R) E.aR = agarre(FP.R, E.R); if (!E.aL && E.L) E.aL = agarre(FP.L, E.L);
  Object.assign(this, { on: E, k_: q[1], u: q[2] ? null : u, dur: q[2], t: 0, w: 0, k: 0, sale: 0, dan: j.danT, arma: j.arma, ult: RELOJ, cap: JUEGO.cap });
  for (const n of E.o) { const o = this.O[n], B = E.enL && E.enL[n] ? this.BL : o.parent; if (o.parent !== B) B.add(o); o.visible = true; }
  if (E === AP9_G.conecta) this.O.pila.position.set(0, 0, 0); this.G.visible = true; this.O.cR.position.x = 0;
};
/* fin o corte: se apaga todo lo propio y el arma queda como la dejó pasoManos */
AP9.corta = function (suave) {
  if (!this.on) return; this.on = null; this.G.visible = false; for (const n in this.O) { const o = this.O[n]; if (Array.isArray(o)) for (const v of o) v.visible = false; else o.visible = false; } if (this.O.pila.parent !== this.BR) this.BR.add(this.O.pila);
  if (!FP.arm.visible) { FP.arm.visible = true; if (!suave) FP.saca = .45; /* vuelve con el mismo gesto de desenfundar */ } FP.arm.position.copy(this.p0); FP.arm.rotation.copy(this.r0); FP.arm.updateMatrix();
};
AP9.paso = function (dt) {
  const j = JUG, E = this.on, A = FP.arm;
  this.p0.copy(A.position); this.r0.copy(A.rotation);
  if (JUEGO.cap !== this.cap || RELOJ - this.ult > .35 || RELOJ < this.ult || j.st !== 'pie' || j.hp <= 0 || j.danT !== this.dan || j.arma !== this.arma || j.ap || j.fuego || j.recarga || j.lanza > 0 || j.cuT > 0 || j.esT > 0 || hyp(j.mx, j.my) > .25) { this.corta(); return; }
  this.ult = RELOJ; this.t += dt;
  if (this.u) { /* el avance es el de la acción: si se completa o se suelta, se sale */ if (USOS.indexOf(this.u) >= 0 && this.u.k > 0) this.k = Math.min(1, this.u.k); else { if (this.u.k >= 1) this.k = 1; this.sale = 1; } } else { this.k = Math.min(1, this.t / this.dur); if (this.t > this.dur - .3) this.sale = 1; }
  this.w = cl(this.w + (this.sale ? -dt / .34 : dt / .42), 0, 1); if (this.sale && this.w <= 0) { this.corta(1); return; }
  if (this.w < .5) { /* el arma baja (o vuelve a subir) con las manos puestas */ const b = tramo(this.w, 0, .5); this.G.visible = false; A.visible = true; A.position.y -= .42 * b; A.position.z += .06 * b; A.rotation.x -= .5 * b; A.updateMatrix(); MANEJO[FP.k](0, 0); antebrazo(FP.R); antebrazo(FP.L); return; }
  this.G.visible = true; A.visible = false; E.an(this.t, this.k);
  const baja = .2 * (1 - tramo(this.w, .5, 1)), BR = this.BR, BL = E.junto ? this.BR : this.BL; BR.position.y -= baja; if (!E.junto) this.BL.position.y -= baja;
  if (this.O.tira.visible) this.O.tira.position.y = -baja; else this.O.tira.position.y = 0; for (const v of this.O.vueltas) if (v.visible) v.position.y -= baja;
  if (E.aR) { mano(FP.R, BR, E.aR); FP.R.userData.codo.set(AP9_CR[0], AP9_CR[1], AP9_CR[2]); antebrazo(FP.R); } else { FP.R.position.set(.3, -.7, -.2); }
  if (E.aL) { mano(FP.L, BL, E.aL); FP.L.userData.codo.set(AP9_CL[0], AP9_CL[1], AP9_CL[2]); antebrazo(FP.L); } else { FP.L.position.set(-.3, -.7, -.2); antebrazo(FP.L); }
  if (!E.aR) antebrazo(FP.R);
};

/* ------------------------------------------------------------------ enganches */
{ const p0 = pasoManos; pasoManos = function (dt, vel) {
  p0(dt, vel); const u = JUG.usoA; if (AP9.visto && !(AP9.visto.k > 0)) AP9.visto = null;
  if (u && u.k > 0 && u !== AP9.visto) { AP9.visto = u; AP9.empieza(u); }
  if (AP9.on) AP9.paso(dt);
}; }
/* las que se hacen de un toque (vainas, libro, reponer) */
{ const u0 = usar; usar = function () { const u = JUG.usoA; u0(); if (u && !u.dura) AP9.empieza(u); }; }
{ const d0 = disparar; disparar = function () { if (AP9.on) AP9.corta(); return d0(); }; }
{ const h0 = danoJug; danoJug = function (d, x, z, por) { const v = JUG.hp; h0(d, x, z, por); if (AP9.on && JUG.hp < v) AP9.corta(); }; }
{ const i0 = iniciar; iniciar = function (n, f) { if (FP.arm) AP9.corta(); AP9.visto = null; return i0(n, f); }; }
