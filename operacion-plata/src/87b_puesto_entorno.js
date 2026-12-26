/* OPERACIÓN FORMOSA · misión I: el entorno del puesto. Madrugada que pasa a amanecer según la fase, luna y estrellas,
   barranca con perfil, monte cerrado en el horizonte, yuchanes y cardones, faroles, rastros en la senda y coberturas.
   Todo lo llama mapaPuesto(); ningún otro mapa pasa por acá. */
'use strict';
/* tres momentos: 0 noche cerrada con luna · 1 primera luz · 2 sale el sol. d: resplandor del cielo (este = +x) · l: de dónde viene la luz */
const PUE_H = [
  { a: 0x0d1730, h: 0x34425e, s: 0x6e3c2c, d: [1, .03, -.3], l: [-.55, .65, .35], sol: 0xa4baf0, i: .66, ci: 0x6c80b4, su: 0x40382e, ii: .9, f: [28, 250], n: .42 },
  { a: 0x2a4068, h: 0xac8274, s: 0xff8438, d: [1, .06, -.25], l: [-.15, .6, .5], sol: 0xe8b8a8, i: .62, ci: 0x8c98bc, su: 0x5a4a3e, ii: .84, f: [34, 320], n: .6 },
  { a: 0x4a6c94, h: 0xd6b090, s: 0xffb060, d: [1, .16, -.18], l: [.8, .42, .2], sol: 0xffcc98, i: .94, ci: 0xaab4c4, su: 0x6e5a46, ii: .74, f: [40, 390], n: .62 }
];
HORAS.puesto = Object.assign({}, PUE_H[0], { d: PUE_H[0].d.slice(), f: PUE_H[0].f.slice() });
BRUMA.puesto = [.3, 2.8];
const PUE_E = { k: 0, ka: -1, q: -9, fase: -1, t0: 0, agua: null, mont: null, luces: [], luna: null, est: null, pl: null };
/* bola de 20 triángulos para capullos, terrones y aisladores: la esfera común tiene ocho veces más */ const gPueB = new T.IcosahedronGeometry(.56, 0);
const _pc0 = new T.Color(), _pc1 = new T.Color(), _pcA = new T.Color(0x86704e);
/* k de 0 (noche) a 1 (sol afuera): todo se muta en el lugar, sin asignar nada por cuadro */
function puestoLuz(k) {
  const u = k < .55 ? k / .55 : (k - .55) / .45, A = PUE_H[k < .55 ? 0 : 1], B = PUE_H[k < .55 ? 1 : 2], H = HORAS.puesto, U = CIELO.material.uniforms;
  const mez = (c, n) => { c.setHex(A[n]).lerp(_pc1.setHex(B[n]), u); H[n] = c.getHex(); return c; };
  U.a.value.copy(mez(_pc0, 'a')); U.h.value.copy(mez(_pc0, 'h')); U.s.value.copy(mez(_pc0, 's')); LUZ.U.lzS.value.copy(U.s.value);
  H.i = lerp(A.i, B.i, u); H.ii = lerp(A.ii, B.ii, u); H.n = U.n.value = lerp(A.n, B.n, u); for (let i = 0; i < 3; i++) H.d[i] = lerp(A.d[i], B.d[i], u); for (let i = 0; i < 2; i++) H.f[i] = lerp(A.f[i], B.f[i], u);
  U.d.value.set(H.d[0], H.d[1], H.d[2]).normalize();
  if (ESC.fog) { ESC.fog.color.copy(U.h.value); ESC.fog.near = H.f[0]; ESC.fog.far = H.f[1]; if (REN) REN.setClearColor(ESC.fog.color); }
  SOL.color.copy(mez(_pc0, 'sol')); SOL.intensity = H.i * (LUZ.on ? 1.14 : 1); CIE.color.copy(mez(_pc0, 'ci')); CIE.groundColor.copy(mez(_pc0, 'su')); CIE.intensity = H.ii * (LUZ.on ? 1.12 : 1);
  if (LUZ.d) { const d = LUZ.d.set(lerp(A.l[0], B.l[0], u), lerp(A.l[1], B.l[1], u), lerp(A.l[2], B.l[2], u)).normalize(); if (LUZ.on && d.y < .34) { d.y = .34; d.normalize(); } SOL.position.copy(d).multiplyScalar(100).add(SOL.target.position); }
  const E = PUE_E; if (E.agua) { E.agua.c.value.copy(_pcA).multiplyScalar(.34 + .66 * k); E.agua.F.value.set(H.f[0], H.f[1]); }
  if (E.mont) E.mont.color.setHex(0x1c2634).lerp(_pc1.setHex(0x5c6244), k);
  const noche = cl(1 - k * 1.5, 0, 1); for (const m of E.luces) m.opacity = m.userData.o * (.22 + .78 * cl(1.15 - k, 0, 1)); if (E.luna) { E.luna.material.opacity = cl(1.1 - k, 0, 1); E.luna.visible = k < 1; } if (E.est) { E.est.material.opacity = noche; E.est.visible = noche > .01; } if (E.pl) E.pl.intensity = 1.15 * cl(1.1 - k, .12, 1);
}
/* la barranca: fondo, playa de barro, tajo a pique y labio; del otro lado el tajo es más alto. El vado queda como estaba */
function puestoRelieve() {
  const base = MUN.alt, cz = MUN.rioZ, W = 17;
  MUN.alt = (x, z) => {
    let h = base(x, z); const c = cz(x), sur = z > c, s = Math.abs(z - c) - W, v = tramo(Math.abs(x + 44), 10, 18);
    if (s > -.5 && s < 16 && v > 0) {
      const alto = sur ? .1 : .75, t = s < 2.4 ? lerp(h, -1.35, tramo(s, -.5, 1.2)) : s < 4.4 ? lerp(-1.35, alto - .2, (s - 2.4) / 2) : lerp(alto - .2, Math.max(h, alto), tramo(s, 4.4, 7)), f = lerp(t, h, tramo(s, 9, 16));
      h = lerp(h, f, v);
    }
    /* la lomada del puesto de observación: desde ahí se domina el río */
    if (sur) { const q = (z + 57) / 8; if (q > -2.2 && q < 2.2) h += 1.05 * Math.exp(-q * q) * (1 - tramo(Math.abs(x + 2), 16, 30)); }
    return h;
  };
  /* el terreno ya estaba armado: se lo vuelve a apoyar y se pinta el barro */
  for (const m of MUN.g.children) {
    if (m.material && m.material.uniforms && m.material.uniforms.c) PUE_E.agua = m.material.uniforms;
    if (!m.suelo) continue; const P = m.geometry.attributes.position, C = m.geometry.attributes.color, col = _pc0;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), z = P.getZ(i), s = Math.abs(z - cz(x)) - W; P.setY(i, MUN.alt(x, z));
      if (s > 7 || s < -6 || Math.abs(x + 44) < 9) continue; const n = .86 + .28 * n2(x * .4, z * .4);
      col.setHex(s < 1.2 ? 0x4a3a28 : s < 2.5 ? 0x5c442e : s < 4.5 ? (n2(x * .19 + 3, z * .7) > .5 ? 0x9a6440 : 0x744c32) : 0xa08862).multiplyScalar(n); C.setXYZ(i, col.r, col.g, col.b);
    }
    P.needsUpdate = C.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
  }
}
/* lienzos propios: se pintan una vez */
function puestoLienzos() {
  if (LIENZO.pue_monte) return;
  lienzo('pue_brillo', 64, 64, (x) => { const g = x.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }, 0);
  lienzo('pue_luna', 64, 64, (x) => { const g = x.createRadialGradient(32, 32, 8, 32, 32, 32); g.addColorStop(0, 'rgba(190,206,255,.5)'); g.addColorStop(1, 'rgba(190,206,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.fillStyle = '#eef0f6'; x.beginPath(); x.arc(32, 32, 10, 0, 7); x.fill(); x.fillStyle = 'rgba(150,158,180,.45)'; for (const [a, b, r] of [[29, 29, 3], [36, 34, 2.4], [30, 37, 1.6]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } }, 0);
  /* rastros: herradura a la izquierda, borceguí a la derecha */
  lienzo('pue_rastro', 192, 64, (x) => { x.strokeStyle = 'rgba(46,30,16,.7)'; x.lineWidth = 9; x.beginPath(); x.arc(32, 30, 19, PI * .72, PI * 2.28); x.stroke(); x.fillStyle = 'rgba(46,30,16,.62)'; x.beginPath(); x.ellipse(96, 22, 13, 19, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(96, 52, 10, 9, 0, 0, 7); x.fill(); const g = x.createLinearGradient(128, 0, 192, 0); g.addColorStop(0, 'rgba(48,32,18,0)'); g.addColorStop(.5, 'rgba(48,32,18,.4)'); g.addColorStop(1, 'rgba(48,32,18,0)'); x.fillStyle = g; x.fillRect(128, 0, 64, 64); }, 0);
  /* faja de monte lejano: copas, palmas y fustes contra el cielo */
  semilla(83); lienzo('pue_monte', 512, 128, (x) => {
    x.fillStyle = '#fff'; x.strokeStyle = '#fff';
    const bola = (a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
    for (let i = 0; i < 150; i++) bola(rs() * 512, 118 + rs() * 12, 7 + rs() * 12);
    x.fillRect(0, 116, 512, 12);
    for (let i = 0; i < 34; i++) {
      const a = 14 + rs() * 484, p = rs(), h = 34 + rs() * 46, y = 128 - h; x.lineWidth = p < .34 ? 2.4 : 4.5; x.beginPath(); x.moveTo(a, 128); x.lineTo(a + rs() * 5 - 2.5, y); x.stroke();
      if (p < .34) { for (let k = 0; k < 13; k++) { const g = k / 13 * 6.28; x.lineWidth = 2.6; x.beginPath(); x.moveTo(a, y); x.lineTo(a + Math.cos(g) * 11, y + Math.sin(g) * 10); x.stroke(); } bola(a, y, 5); }
      else { const w = p < .7 ? 20 : 12; for (let k = 0; k < 16; k++) bola(a + (rs() - .5) * w * 1.7, y + (rs() - .35) * (p < .7 ? 11 : 24), 3 + rs() * 5.5); }
    }
  }, 0); /* sin repetir: la base no se asoma por arriba como una raya */
}
/* malla plana de cuadros sueltos: [x0,y0,z0 … 4 esquinas], uv por cuadro */
function puestoCuadros(Q, mt) {
  const P = [], U = [], N = [], I = [];
  Q.forEach((q, i) => { const v = i * 4; for (let k = 0; k < 4; k++) { P.push(...q.p[k]); N.push(0, 1, 0); } const [u0, v0, u1, v1] = q.u || [0, 0, 1, 1]; U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(v, v + 1, v + 2, v, v + 2, v + 3); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); g.propia = 1;
  const m = new T.Mesh(g, mt); m._lz = 1; MUN.g.add(m); return m;
}
/* huellas apoyadas en el terreno. tipo 0 herradura, 1 borceguí, 2 huella de carro */
function puestoRastros() {
  const Q = [], uv = [[0, 0, .333, 1], [.334, 0, .666, 1], [.667, 0, 1, 1]];
  const pon = (x, z, ry, w, l, t) => { const c = Math.cos(ry), s = Math.sin(ry), p = (a, b) => { const X = x + a * c + b * s, Z = z - a * s + b * c; return [X, MUN.alt(X, Z) + .035, Z]; }; Q.push({ p: [p(-w / 2, l / 2), p(w / 2, l / 2), p(w / 2, -l / 2), p(-w / 2, -l / 2)], u: uv[t] }); };
  const via = (L, f) => { for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, d] = L[i + 1], n = hyp(c - a, d - b), ry = Math.atan2(c - a, d - b) + PI; for (let u = 0, k = 0; u < n; u += f.paso, k++) f.fn(lerp(a, c, u / n), lerp(b, d, u / n), ry, k); } };
  const lado = (x, z, ry, k, t, w, l, sep) => { const s = (k % 2 ? sep : -sep) + rsa(-.07, .07); pon(x + Math.cos(ry) * s, z - Math.sin(ry) * s, ry + rsa(-.16, .16), w, l, t); };
  /* el carro del puesto, desde el camino real */
  via([[6, 192], [7, 150], [-1, 104], [6, 62], [6, 40]], { paso: 2.2, fn: (x, z, ry) => { for (const k of [-.72, .72]) { const j = k + rsa(-.09, .09); pon(x + Math.cos(ry) * j, z - Math.sin(ry) * j, ry + rsa(-.05, .05), rsa(.24, .36), rsa(1.5, 2.2), 2); } } });
  /* los caballos sueltos, que cruzan hacia el este */
  for (const d of [0, 1.7, -1.4]) via([[9 + d, 80], [8 + d * .6, 54], [17 + d, 42], [30 + d, 27]], { paso: .82, fn: (x, z, ry, k) => lado(x, z, ry, k, 0, .24, .25, .22) });
  /* los que subieron del río: borceguíes desde la playa hasta las vainas del patio */
  for (const d of [0, 2.3, -2.1]) via([[-4 + d * 2, -78], [-3 + d, -54], [1 + d, -24], [d * .7, 8]], { paso: .7, fn: (x, z, ry, k) => lado(x, z, ry + PI, k, 1, .2, .36, .17) });
  puestoCuadros(Q, new T.MeshLambertMaterial({ map: LIENZO.pue_rastro, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
}
/* faja de monte fuera de los límites: una sola malla recortada. Deja libres los dos caminos */
function puestoHorizonte() {
  semilla(29); const Q = [];
  const tira = (ax, az, bx, bz, h) => { const L = hyp(bx - ax, bz - az), n = Math.ceil(L / 30); for (let i = 0; i < n; i++) { const x0 = lerp(ax, bx, i / n), z0 = lerp(az, bz, i / n), x1 = lerp(ax, bx, (i + 1.12) / n), z1 = lerp(az, bz, (i + 1.12) / n), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (Math.abs(mx - 5) < 14 && mz > 150 || mx > 60 && Math.abs(mz - 50) < 16) continue; const j = rsa(-5, 5), y = Math.min(MUN.alt(x0, z0), MUN.alt(x1, z1), MUN.alt(mx, mz)) - .7, H = h * rsa(.82, 1.2), u = rs() < .5 ? [0, 0, 1, 1] : [1, 0, 0, 1]; Q.push({ p: [[x0 + j, y, z0], [x1 + j, y, z1], [x1 + j, y + H, z1], [x0 + j, y + H, z0]], u }); } };
  const dos = CAL.v > 0;
  for (let c = 0; c < (dos ? 2 : 1); c++) { const e = 24 + c * 24, h = 9 + c * 2.5; tira(-78 - e, -150, -78 - e, 236, h); tira(78 + e, 236, 78 + e, -150, h); tira(-78 - e, 212 + e, 78 + e, 212 + e, h); tira(-130, -136 - c * 26, 130, -136 - c * 26, h * .85); }
  const m = PUE_E.mont = new T.MeshBasicMaterial({ map: LIENZO.pue_monte, color: 0x1c2634, alphaTest: .5, side: T.DoubleSide });
  puestoCuadros(Q, m);
}
/* yuchán (palo borracho): tronco en botella y, en septiembre, pelado con capullos blancos; cardón de brazos. Dan silueta propia al monte */
function puestoMonteRaro(O) {
  semilla(61); const L = new T.LatheGeometry([[.3, 0], [.62, .7], [.7, 1.6], [.56, 2.7], [.3, 3.9], [.2, 4.6]].map(([r, y]) => new T.Vector2(r, y)), 9);
  const V = [0, 1, 2].map(() => { const R_ = [], F = []; for (let i = 0; i < 5; i++) { const a = i * 1.26 + rs(), l = rsa(1.4, 2.8), p = [Math.cos(a) * l, 5.4 + rsa(-.3, 1.3), Math.sin(a) * l]; rama(R_, [0, 4.3, 0], p, .14, .05, 5); for (let j = 0; j < 2; j++) { const q = [p[0] + rsa(-1.1, 1.1), p[1] + rsa(.2, 1), p[2] + rsa(-1.1, 1.1)]; rama(R_, p, q, .05, .015, 4); F.push(q); } } return { r: troncos(R_), f: F }; });
  const libre = (x, z, r) => { if (Math.abs(z - MUN.rioZ(x)) < 26 || hyp(x - 6, z - 4) < 30 || x > -6 && x < 20 && z > 20) return false; if (z < 30 && z > -40 && Math.abs(x) < 48) return false; if (x > 0 && z > 20 && z < 60 && Math.abs(z - (24 + (x - 6) * .25)) < 14) return false; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of enCel(x + i * r, z + j * r)) if (hyp(x - b.x, z - b.z) < r + Math.max(b.hw, b.hd)) return false; return true; };
  const n = CAL.v > 0 ? 1 : .6;
  for (let i = 0, k = 0; k < 22 * n && i < 900; i++) { const x = rsa(-70, 70), z = rsa(-70, 200); if (!libre(x, z, 2.5) || Math.abs(x - 6) < 9) continue; k++; const y = MUN.alt(x, z) - .15, s = rsa(.85, 1.3), v = V[k % 3], ry = rs() * 6.28; _mb.compose(_va.set(x, y, z), _qa.setFromEuler(_ea.set(0, ry, 0)), _vb.set(s, s, s)); const M = _mb.clone(); O.geo(L, 'corteza', M, 0x9aa878); O.geo(v.r, 'corteza', M, 0x8c9470); for (const q of v.f) if (rs() < .6) { _va.set(q[0], q[1], q[2]).applyMatrix4(M); O.forma(gPueB, _va.x, _va.y, _va.z, .2 * s, .24 * s, .2 * s, 0xf2f0e6); } caja(x, z, 1.1 * s, 1.1 * s, y - 1, y + 4, 0, { tipo: 'madera', cub: 1, piso: 0 }); }
  const tubo = (x, y, z, h, r, col, rz, ry) => O.forma(gC6, x, y, z, r, h, r, col, rz ? { rz, ry } : undefined);
  for (let i = 0, k = 0; k < 46 * n && i < 1200; i++) { const x = rsa(-76, 76), z = rsa(-70, 206); if (!libre(x, z, 1.2)) continue; k++; const y = MUN.alt(x, z) - .1, h = rsa(2.2, 4.6), col = rs() < .5 ? 0x55704a : 0x486042; tubo(x, y + h / 2, z, h, .34, col); O.forma(gPueB, x, y + h, z, .34, .4, .34, col); for (let b = 0; b < 3; b++) { if (rs() < .25) continue; const a = b * 2.1 + rs(), yb = y + h * rsa(.32, .62), c = Math.cos(a), s = Math.sin(a), hb = rsa(.7, 1.8); tubo(x + c * .3, yb, z - s * .3, .62, .24, col, HP, a); tubo(x + c * .56, yb + hb / 2, z - s * .56, hb, .25, col); O.forma(gPueB, x + c * .56, yb + hb, z - s * .56, .25, .3, .25, col); } caja(x, z, .5, .5, y, y + h, 0, { tipo: 'madera', piso: 0 }); }
}
/* coberturas para los tres frentes: postes de repuesto apilados y rollizos, mirando de dónde vienen */
function puestoPalos(O, x, z, ry) {
  const y = MUN.alt(x, z) - .04, c = Math.cos(ry), s = Math.sin(ry);
  for (const [a, h] of [[-.31, .16], [0, .16], [.31, .16], [-.16, .43], [.16, .43], [0, .7]]) O.forma(gC, x + s * a, y + h, z + c * a, .31, 3 + rsa(-.25, .25), .31, rs() < .5 ? 0x8a6c52 : 0x76604a, { t: 'corteza', rz: HP, ry });
  for (const u of [-1.15, 1.15]) for (const a of [-.5, .5]) O.forma(gC6, x + c * u + s * a, y + .34, z - s * u + c * a, .11, .8, .11, 0x5a4636);
  caja(x, z, 3, .95, y, y + .9, ry, { tipo: 'madera', cub: 1 });
}
/* faroles: el modelo, un halo que se ve de lejos, charcos de luz en el piso y el hueco encendido de las ventanas. Una luz verdadera, en la galería */
function puestoFaroles(O) {
  const H = MUN.alt(-6, 2) + .08, G = MUN.alt(24, 6) + .08;
  const mk = (tex, col, op, o) => { const m = new T.MeshBasicMaterial(Object.assign({ map: LIENZO[tex], color: col, transparent: true, opacity: op, depthWrite: false, fog: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: T.DoubleSide }, o)); m.userData.o = op; PUE_E.luces.push(m); return m; };
  const Q = [], halo = [];
  /* [x, y del farol, z, de qué cuelga] */
  const FA = [[-1.4, H + 2.15, 8.0], [-2.2, H + .82, .4], [19.25, G + 2.25, 8.2], [23.3, G + .75, 4.2], [.9, MUN.alt(.9, 13) + 1.35, 13, 1], [-14.2, MUN.alt(-14.2, 10.6) + 1.7, 10.6, 1]];
  for (const [x, y, z, pie] of FA) { const g = modelo('q_farol'); g.position.set(x, y - .3, z); MUN.g.add(g); if (pie) { O.forma(gC6, x, (y + MUN.alt(x, z)) / 2 - .16, z, .09, y - MUN.alt(x, z) - .3, .09, 0x5a4636); } O.forma(gPueB, x, y - .14, z, .09, .13, .09, 0xffd890); halo.push(x, y - .12, z); }
  /* charcos: apoyados en el piso, que sigue al terreno */
  const charco = (x, z, r, y) => { const n = 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = (a, b) => { const X = x + (a / n - .5) * r * 2, Z = z + (b / n - .5) * r * 2; return [X, (y === undefined ? MUN.alt(X, Z) : y) + .05, Z]; }; Q.push({ p: [p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)], u: [i / n, 1 - (j + 1) / n, (i + 1) / n, 1 - j / n] }); } };
  charco(-1.8, 9.6, 5.5); charco(-3, .8, 2.8, H); charco(17.4, 6.6, 4.6); charco(22.6, 5, 3.4, G); charco(.9, 13.2, 3.4); charco(-14, 10.6, 3.2);
  puestoCuadros(Q, mk('pue_brillo', 0xff9a44, .42));
  /* ventanas y puerta del rancho de guardia y portón del galpón, desde adentro */
  const hueco = (x0, x1, y0, y1, z, ejeX) => { const p = (u, y) => ejeX === undefined ? [u, y, z] : [ejeX, y, u]; return { p: [p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1)], u: [.02, .02, .98, .98] }; }; /* el borde del resplandor muere solo: con el centro recortado parecía un vidrio */
  puestoCuadros([hueco(-5.55, -4.45, H + .95, H + 2.05, 5.5), hueco(-2.35, -1.25, H + .95, H + 2.05, 5.5), hueco(-10.25, -8.55, H, H + 2.3, 5.5), hueco(4.55, 7.45, G, G + 2.9, 0, 19.66)], mk('pue_brillo', 0xffb060, .8));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(halo, 3)); g.computeBoundingSphere(); g.propia = 1;
  const pm = new T.PointsMaterial({ map: LIENZO.pue_brillo, color: 0xffb45c, size: 2.1, transparent: true, opacity: .9, depthWrite: false, fog: false, blending: T.AdditiveBlending }); pm.userData.o = .9; PUE_E.luces.push(pm); MUN.g.add(new T.Points(g, pm));
  /* la única luz de verdad: la galería, para que la gente que pasa la reciba. En calidad baja no va */
  PUE_E.pl = null; if (CAL.v > 0) { const l = PUE_E.pl = new T.PointLight(0xffa858, 1.1, 13, 1.5); l.position.set(-1.6, H + 2, 8.6); MUN.g.add(l); }
}
function puestoCielo() {
  const luna = PUE_E.luna = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: LIENZO.pue_luna, transparent: true, depthWrite: false, fog: false })); luna.geometry.propia = 1; luna.scale.set(88, 88, 1); luna.renderOrder = -8; luna.frustumCulled = false; luna._lz = 1; MUN.g.add(luna);
  semilla(19); const P = []; for (let i = 0; i < (CAL.v > 0 ? 420 : 200); i++) { const a = rs() * 6.283, y = .1 + .9 * rs() ** .8, r = Math.sqrt(1 - y * y); P.push(Math.cos(a) * r * 820, y * 820, Math.sin(a) * r * 820); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.propia = 1;
  const e = PUE_E.est = new T.Points(g, new T.PointsMaterial({ color: 0xd8e2ff, size: 1.7, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false })); e.renderOrder = -9; e.frustumCulled = false; MUN.g.add(e);
  return [luna, e];
}
/* lo llama mapaPuesto() al final de prop: todo entra antes de cerrar la obra y de armar la navegación */
function puestoEntorno(O) {
  const E = PUE_E; E.luces.length = 0; E.fase = -1; E.ka = -1; puestoLienzos();
  /* el azar del mapa sigue donde estaba: el monte del constructor queda igual que antes */ const sem0 = _sem; semilla(67); puestoRastros(); puestoHorizonte(); puestoMonteRaro(O); puestoFaroles(O);
  for (const [x, z, r] of [[25, -13.5, .35], [-21, -3, HP + .2], [-19, -24, -.5], [31, 15, 1.2], [-9, -33, .12], [14, -35, -.2]]) puestoPalos(O, x, z, r);
  /* postes encalados y aisladores: la línea se sigue aun de noche */
  for (const [x, z] of [[11, 206], [12, 176], [11, 146], [3, 118], [4, 90], [12, 62], [13, 36], [2, 14]]) { const y = MUN.alt(x, z); O.forma(gC, x, y + .85, z, .34, 1.1, .34, 0xe8e4d4); for (const k of [-.45, .45]) O.forma(gPueB, x + k, y + 6.62, z, .13, .18, .13, 0xdfeee8); }
  /* raíces y terrones al pie del tajo */
  semilla(73); for (let i = 0; i < (CAL.v > 0 ? 90 : 36); i++) { const x = rsa(-34, 40), z = MUN.rioZ(x) + 17 + rsa(1.6, 4.2), y = MUN.alt(x, z); if (i % 3) O.forma(gPueB, x, y, z, rsa(.25, .7), rsa(.18, .4), rsa(.25, .6), rs() < .5 ? 0x7a5236 : 0x644430); else O.forma(gC6, x, y + .12, z, .07, rsa(.8, 1.7), .07, 0x584234, { rx: rsa(.7, 1.3), ry: rsa(-.5, .5) }); }
  const [luna] = puestoCielo(); _sem = sem0; const DL = new T.Vector3(-.48, .3, -.82).normalize();
  MUN.anim.push((t, dt) => {
    const f = cl(JUEGO.fase | 0, 0, 3); if (E.fase !== f) { if (E.fase < 0) E.k = [0, .3, .5, .66][f]; E.fase = f; E.t0 = t; }
    const meta = [0, .3, .5, .66][f] + [.2, .14, .14, .34][f] * cl((t - E.t0) / [150, 120, 150, 260][f], 0, 1);
    if (dt > 0) E.k += cl(meta - E.k, -dt * .02, dt * .02);
    if (Math.abs(E.k - E.ka) > .005 || E.q !== LUZ.q) { E.ka = E.k; E.q = LUZ.q; puestoLuz(E.k); }
    luna.position.copy(CAM.position).addScaledVector(DL, 800); luna.lookAt(CAM.position); E.est.position.copy(CAM.position);
  });
}
