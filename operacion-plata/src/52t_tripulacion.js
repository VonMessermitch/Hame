/* TRIPULACIÓN DE LOS P-28 · tres hombres por carro y el puesto visto desde adentro.
     comandante  asomado a la escotilla mientras no hay fuego; al recibirlo (o cuando tira el propio carro) baja y cierra las dos hojas
     tirador     sentado en la torreta, con las dos manos en la Reibel; gira con ella porque su lugar está medido en el marco de la torreta
     conductor   detrás de la mirilla del frente, con las manos en el volante
   Son cuerpos de siempre (soldado, posar) pero no entran en ENT hasta que pisan la calle: ni la IA ni el guion los cuentan mientras están adentro. Lo que la chapa tapa no se dibuja ni se anima.
   Al quedar 'abandonado' salen de a uno: dos por la escotilla y el conductor por la puerta que no da al enemigo, con el arma en la mano.
   Vista interior: JUG.vista 1 es el puesto del conductor y 2 el del tirador (el botón de cámara recorre las tres). Repartos, asientos, volante y medidas de adentro son estimados (e). */
'use strict';
const TRIP = { on: 1, ver: 70, cond: 16, vuelve: [6, 11], abandona: 9, L: [], ojo: [.16, 1.47, .12], ojoT: [0, .4, -.17],
  /* cómo va cada uno: pies (alto, fondo), cadera, pies adelante, tronco, cabeza y talla */ com: [-.48, -.005, .85, .02, .05, .04, 1], tir: [-.7, -.27, .46, .2, .12, .02, .94], con: [.71, 0, .12, .58, -.2, .08, .9] };
const _trV = nV(8), _trQ = nQ(4), _trM = new T.Matrix4(), _trE = new T.Euler();

/* ------------------------------------------------------------------ geometría de adentro. La luz va horneada en cada vértice: sale de las mirillas y se apaga hacia el fondo */
const TRL = [[0, 1.46, .58, 1.5], [.62, 1.37, .14, .3], [-.62, 1.37, .14, .3], [.6, 1.45, -.5, .22], [-.6, 1.45, -.5, .22]], TRC = { pa: 0xb9b7a2, os: 0x4a4b43, ne: 0x26272a, cu: 0x6d4527, br: 0xb09455 };
function tripLuz(g, L, base) {
  const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color; for (let i = 0; i < P.count; i++) {
    let s = base; for (const [x, y, z, k] of L) { const dx = x - P.getX(i), dy = y - P.getY(i), dz = z - P.getZ(i), d = hyp(dx, dy, dz) || .01, n = (N.getX(i) * dx + N.getY(i) * dy + N.getZ(i) * dz) / d; s += k * (.25 + .75 * Math.max(0, n)) * .16 / (d * d + .1); }
    s = Math.min(s, 1.05); for (let j = 0; j < 3; j++) C.array[i * 3 + j] = Math.min(255, C.array[i * 3 + j] * s); }
  g.deleteAttribute('uso'); return g;
}
/* paño de cuatro puntas con grilla, para que la luz horneada tenga dónde caer; n: hacia dónde mira */
function tripPano(t, a, b, c, d, n, U, V) {
  const p = V3b(0, 0, 0), q = V3b(0, 0, 0), tx = V3b(0, 0, 0).subVectors(b, a).normalize(), ty = V3b(0, 0, 0).crossVectors(n, tx), i0 = t.P.length / 3, w = U + 1; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { p.lerpVectors(a, b, i / U); q.lerpVectors(d, c, i / U); p.lerp(q, j / V); _trV[7].subVectors(p, a); t.v(p, n, _trV[7].dot(tx) / .6, _trV[7].dot(ty) / .6, 0); }
  const e = V3b(0, 0, 0).subVectors(b, a).cross(V3b(0, 0, 0).subVectors(d, a)), s = e.dot(n) > 0; for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const k = i0 + j * w + i; if (s) { t.t(k, k + 1, k + w + 1); t.t(k, k + w + 1, k + w); } else { t.t(k, k + w + 1, k + 1); t.t(k, k + w, k + w + 1); } } return t;
}
/* cámara: costados con el vano de la puerta, piso, techo con el aro de la torreta, mamparo, cortafuego y el frente con su mirilla */
function tripCamara(t, solo) {
  const w = (y) => p28W(y) - .022, q = V3b, yt = (z) => lerp(1.66, 1.7, (.42 - z) / 1.62) - .012;
  for (const k of [-1, 1]) { const n = q(-k, .1, 0).normalize(), P = (z, y) => q(k * w(y), y, z), F = (a, U, V) => tripPano(t, P(...a[0]), P(...a[1]), P(...a[2]), P(...a[3]), n, U, V); t.col(TRC.pa);
    F([[.458, .7], [.745, .7], [.745, 1.3], [.458, 1.6]], 2, 5); F([[-.212, .7], [.458, .7], [.458, .715], [-.212, .715]], 1, 1); F([[-.212, 1.525], [.458, 1.525], [.43, 1.632], [-.212, 1.66]], 4, 1); F([[-1.15, .7], [-.212, .7], [-.212, 1.66], [-1.15, 1.68]], 4, 5);
    t.col(TRC.os); for (const z of [.475, -.235, -.68, -1.1]) t.en(k * (w(1.17) - .012), 1.17, z, 0, 0, k * .152, () => t.caja(0, 0, 0, .024, .94, .035, { vivo: 1 })); }
  t.col(TRC.pa); tripPano(t, q(-w(.7), .7, .745), q(w(.7), .7, .745), q(w(1.3), 1.3, .745), q(-w(1.3), 1.3, .745), q(0, 0, -1), 4, 3); tripPano(t, q(-w(.7), .7, -1.15), q(w(.7), .7, -1.15), q(w(1.66), 1.68, -1.15), q(-w(1.66), 1.68, -1.15), q(0, 0, 1), 3, 3); p28Frente(t, -.016, { e: 0, liso: 1, w: 0 }, 1);
  t.col(TRC.os); tripPano(t, q(-w(.7), .7, -1.15), q(w(.7), .7, -1.15), q(w(.7), .7, .745), q(-w(.7), .7, .745), q(0, 1, 0), 3, 5);
  t.col(TRC.pa); { const T_ = (x0, x1, z0, z1, U) => tripPano(t, q(x0, yt(z0), z0), q(x1, yt(z0), z0), q(x1, yt(z1), z1), q(x0, yt(z1), z1), q(0, -1, 0), U, 1), a = .61; T_(-a, a, .41, -.08, 5); T_(-a, a, -1.02, -1.15, 3); for (const k of [-1, 1]) T_(k * .47, k * a, -.08, -1.02, 1); }
  if (solo) return; /* asiento del conductor, cajón de las baterías y tambores de repuesto en el estante de la derecha */
  t.col(TRC.cu); t.caja(TRIP.ojo[0], .735, .02, .4, .06, .4, { vivo: 1 }); t.caja(TRIP.ojo[0], .96, -.2, .38, .36, .06, { rx: -.14, vivo: 1 }); t.col(TRC.os); t.caja(-.42, .8, -.75, .34, .2, .5, { vivo: 1 });
  for (let i = 0; i < 3; i++) t.en(-.45, 1.0 + (i % 2) * .02, -.95 + i * .2, HP - .25, 0, 0, () => { t.col(TRC.ne).torno([[0, -.03], [.15, -.03], [.15, .03], [.06, .045], [0, .045]], 12); });
}
/* lo que solo ve el conductor: tablero, relojes, columna, palanca, y la cara de adentro de las dos puertas con su ranura de luz */
function tripTablero(t) {
  const q = V3b, w = (y) => p28W(y) - .03; t.col(TRC.os); t.caja(0, 1.225, .705, 1.2, .13, .05, { rx: -.1, vivo: 1 }); t.col(TRC.pa); t.caja(0, 1.3, .7, 1.24, .02, .09, { vivo: 1 });
  for (const [x, r] of [[-.12, .046], [0, .036], [.33, .036], [.43, .036]]) t.en(x, 1.232, .678, -HP - .1, 0, 0, () => { t.col(TRC.br).torno([[r + .008, 0], [r + .006, .012], [r, .012]], 14); t.col(0x111214).torno([[r, .008], [0, .008]], 14); t.col(0xf0ead2); for (let i = 0; i < 7; i++) { const a = -2.2 + i * .73; t.caja(Math.sin(a) * r * .78, .0092, -Math.cos(a) * r * .78, .003, .001, .008, { ry: -a, vivo: 1 }); } t.caja(r * .2, .0096, -r * .3, .0035, .001, r * .8, { ry: -.6, vivo: 1 }); });
  t.col(TRC.br); for (const x of [-.24, -.3, -.36]) t.cil(q(x, 1.232, .685), q(x, 1.235, .655), .009, 6);
  t.col(TRC.ne); t.cil(q(...TRV.c), q(TRV.c[0], TRV.c[1] - .45, TRV.c[2] + .27), .02, 8); /* palanca de cambios y freno */ t.cil(q(-.06, .7, .42), q(-.09, 1.1, .3), .011, 6); t.col(TRC.cu).en(-.092, 1.115, .296, 0, 0, 0, () => t.torno([[0, -.024], [.02, -.014], [.025, .004], [.014, .022], [0, .025]], 9)); t.col(TRC.ne).cil(q(.5, .7, .1), q(.52, 1.05, .0), .012, 6);
  for (const k of [-1, 1]) { const n = q(-k, .1, 0).normalize(), P = (z, y) => q(k * w(y), y, z), F = (a, U, V) => tripPano(t, P(...a[0]), P(...a[1]), P(...a[2]), P(...a[3]), n, U, V); t.col(TRC.pa); F([[-.212, .715], [.458, .715], [.458, 1.345], [-.212, 1.345]], 4, 4); F([[-.212, 1.375], [.458, 1.375], [.458, 1.525], [-.212, 1.525]], 4, 1); F([[-.212, 1.345], [.04, 1.345], [.04, 1.375], [-.212, 1.375]], 1, 1); F([[.24, 1.345], [.458, 1.345], [.458, 1.375], [.24, 1.375]], 1, 1);
    t.col(TRC.os); t.en(k * (w(1.3) - .012), 1.3, .14, 0, 0, k * .152, () => { t.caja(0, -.0, 0, .02, .03, .26, { vivo: 1 }); t.caja(0, -.2, 0, .016, .05, .6, { vivo: 1 }); }); t.col(TRC.br); t.manija(P(.3, 1.02), P(.42, 1.02), n, .04); }
}
/* volante: aro en el plano xz, eje y hacia el conductor, +z arriba */
const TRV = { c: [.16, 1.165, .47], in: -1.02, r: .18, g: .0135, giro: .85, ang: [2.62, .52] };
function tripAro(t) { const n = 28, P = (i, p) => p.set(Math.cos(i / n * 2 * PI) * TRV.r, 0, Math.sin(i / n * 2 * PI) * TRV.r); t.col(TRC.ne); { const m = 8, i0 = t.P.length / 3, p = V3b(0, 0, 0), q = V3b(0, 0, 0); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const b = j / m * 2 * PI; P(i, p); q.copy(p).normalize().multiplyScalar(Math.cos(b)); q.y = Math.sin(b); t.v(p.addScaledVector(q, TRV.g), q, .3, .3, 0); if (i && j) { const k = i0 + i * (m + 1) + j, l = k - m - 1; t.t(l - 1, l, k); t.t(l - 1, k, k - 1); } } } t.col(0x6a6a66); for (const a of [HP, HP + 2.09, HP - 2.09]) t.cil(V3b(0, -.035, 0), V3b(Math.cos(a) * TRV.r, 0, Math.sin(a) * TRV.r), .0075, 5); t.col(TRC.br).torno([[.0, -.05], [.036, -.045], [.034, -.022], [0, -.014]], 12); }
/* torreta por dentro: ocho paños, techo con el hueco de la escotilla, ranuras claras y la mira del tirador a la derecha y arriba de la rótula */
function tripTorre(t) {
  const y0 = .0, y1 = .478, V = (i, s, m) => { const a = (i + .5) * PI / 4, r = lerp(.478, .408, s); return V3b(Math.sin(a) * r, lerp(y0, y1, s), Math.cos(a) * r); }, L = (a, b, k) => V3b(0, 0, 0).lerpVectors(a, b, k), n_ = (i) => V3b(-Math.sin(i * PI / 4), -.15, -Math.cos(i * PI / 4)).normalize();
  for (let i = 0; i < 8; i++) { const a = V(i - 1, 0), b = V(i, 0), c = V(i, 1), d = V(i - 1, 1), n = n_(i); t.col(TRC.pa); if (i % 2 || i === 4) { tripPano(t, a, b, c, d, n, 3, 4); continue; }
    const s0 = i ? .66 : .6, s1 = i ? .71 : .92, u0 = i ? .3 : .1, u1 = i ? .7 : .9, P = (u, s) => L(L(a, b, u), L(d, c, u), s), F = (u, v, s, z, A, B) => tripPano(t, P(u, s), P(v, s), P(v, z), P(u, z), n, A, B); F(0, 1, 0, s0, 3, 3); F(0, 1, s1, 1, 3, 1); F(0, u0, s0, s1, 1, 1); F(u1, 1, s0, s1, 1, 1);
    t.col(TRC.os); const r = [P(u0, s0), P(u1, s0), P(u1, s1), P(u0, s1)]; for (let j = 0; j < 4; j++) t.cil(r[j], r[(j + 1) % 4], .006, 4, { abierto: 1 }); }
  t.col(TRC.pa); t.en(0, y1, 0, 0, PI / 8, 0, () => { t.torno([[.224, .014], [.41, -.002]], 16); t.col(TRC.os).torno([[.224, .076], [.224, .01], [.232, .008]], 16); }); t.col(TRC.os).torno([[.47, .06], [.455, .05], [.455, .01], [.47, 0]], 24); for (let i = 0; i < 8; i++) { const a = V(i, 0), b = V(i, 1); t.cil(a, b, .008, 4, { abierto: 1 }); }
  /* manivela del giro, a la derecha */ t.col(TRC.br); t.cil(V3b(-.4, .1, .05), V3b(-.36, .1, .05), .03, 10, { tapa: 1 }); t.cil(V3b(-.36, .1, .05), V3b(-.35, .03, .08), .007, 5); t.cil(V3b(-.35, .03, .08), V3b(-.31, .03, .08), .011, 7, { tapa: 1 });
}
/* hojas de la escotilla: medio disco cada una, con la bisagra en el origen */
function tripHoja(t, s) { const L = []; for (let i = 0; i <= 8; i++) { const a = -HP + i * PI / 8; L.push(V3b(s * Math.cos(a) * .24 - s * .25, 0, Math.sin(a) * .24)); } t.col(BC.pi); t.placa(L, _bY, { e: .016, w: .6, liso: 1 }); t.col(0x5a5d50, .3); t.placa(L, V3b(0, -1, 0), { e: 0, liso: 1 }); t.col(BC.fe, .6, .3).manija(V3b(-s * .19, .016, -.06), V3b(-s * .19, .016, .06), _bY, .024); }
/* haces de luz que entran por la mirilla y las ranuras: planos aditivos que se apagan hacia adentro */
function tripHaces(L) {
  const P = [], C = [], I = []; for (const [a, b, d, k] of L) { const i = P.length / 3; for (const e of [0, .35, 1]) for (const u of [0, .22, .78, 1]) { for (let j = 0; j < 3; j++) P.push(lerp(a[j], b[j], u) + d[j] * e); const c = u * (1 - u) ? k * (1 - e) * (1 - e) : 0; C.push(c, c * .95, c * .84); } for (const j of [0, 4]) for (let q = 0; q < 3; q++) { const m = i + j + q; I.push(m, m + 1, m + 5, m, m + 5, m + 4); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); g.comun = 1; return g;
}
function tripGeo() {
  if (TRIP.g) return TRIP.g; const G = TRIP.g = {}, h = (n, f, L, b, ...r) => { const t = new Taller(1, 9); f(t, ...r); G[n] = tripLuz(t.geo(), L, b); }, p = (n, f, ...r) => { const t = new Taller(1, 2); f(t, ...r); G[n] = t.geo(); };
  const LT = [[0, .4, .42, .9], [.4, .34, 0, .3], [-.4, .34, 0, .3], [0, .48, 0, .35]]; h('camara', tripCamara, TRL, .13); h('tablero', tripTablero, TRL, .15); h('aro', tripAro, [[0, .5, .3, 1.2]], .3); h('torre', tripTorre, LT, .16);
  p('hoja1', tripHoja, 1); p('hoja-1', tripHoja, -1); piezaBl('p28torretaE', 1, 1.68, (t) => p28Torreta(t, 2));
  const m = (s) => [lerp(1.3, 1.66, s), lerp(.76, .42, s)], [a0, a1] = m(P28MIRA[1] - .06), [b0, b1] = m(P28MIRA[0] + .1); G.haces = tripHaces([[[-.3, a0, a1], [.3, a0, a1], [0, -.5, -.62], .3], [[-.3, b0, b1], [.3, b0, b1], [0, -.42, -.5], .2], ...[-1, 1].map((k) => [[k * .64, 1.36, .05], [k * .64, 1.36, .23], [-k * .42, -.3, -.05], .3])]);
  G.hacesT = tripHaces([[[-.13, .43, .4], [.13, .43, .4], [0, -.2, -.42], .22], ...[-1, 1].map((k) => [[k * .42, .33, -.06], [k * .42, .33, .06], [-k * .3, -.2, 0], .28])]);
  for (const k in G) G[k].comun = 1; return G;
}
/* pintura vieja de adentro: manchas, chorreaduras y rayones, en gris; se repite cada 60 cm */
function tripMugre() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let q = 41; const r = () => (q = q * 16807 % 2147483647) / 2147483647; x.fillStyle = '#e2e0d8'; x.fillRect(0, 0, 256, 256); const rep = (f) => { for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) { x.save(); x.translate(a, b); f(); x.restore(); } };
  for (let i = 0; i < 46; i++) { const X = r() * 256, Y = r() * 256, R_ = 8 + r() * 46, k = r() < .6 ? '92,86,74' : '255,252,240', al = .06 + r() * .16; rep(() => { const G = x.createRadialGradient(X, Y, 0, X, Y, R_); G.addColorStop(0, `rgba(${k},${al})`); G.addColorStop(1, `rgba(${k},0)`); x.fillStyle = G; x.fillRect(X - R_, Y - R_, 2 * R_, 2 * R_); }); }
  for (let i = 0; i < 50; i++) { const X = r() * 256, Y = r() * 256, a = r() * 6.3, l = 2 + r() * r() * 22; rep(() => { x.strokeStyle = r() < .5 ? 'rgba(60,44,32,.26)' : 'rgba(110,104,92,.3)'; x.lineWidth = .5 + r() * .4; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke(); }); } for (let i = 0; i < 26; i++) { const X = r() * 256, Y = r() * 256, w = .3 + r() * r() * 1.7; rep(() => { x.fillStyle = 'rgba(96,58,34,.55)'; x.beginPath(); x.arc(X, Y, w, 0, 7); x.fill(); }); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
function tripMat() {
  if (TRIP.m) return TRIP.m; const m = TRIP.m = new T.MeshBasicMaterial({ vertexColors: true, fog: false, map: tripMugre() }), z = TRIP.z = new T.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }); m.comun = z.comun = 1; return m;
}
/* el interior acompaña la hora y las nubes del mapa */
function tripDia() { const k = cl(CIE.intensity * .62 + SOL.intensity * .34, .12, 1.15) + Math.min(.35, FX.luz.intensity * .05); TRIP.m.color.copy(CIE.color).lerp(SOL.color, .35).multiplyScalar(k); TRIP.z.color.copy(SOL.color).multiplyScalar(cl(SOL.intensity * .8 + .1, .1, 1)); }

/* ------------------------------------------------------------------ alta: mallas de adentro en cada carro. La cámara entra en la lista de cerca: de lejos el casco ya no tiene huecos */
{ const v0 = vesteP28; vesteP28 = function (G) {
  v0(G); const P = G.p, D = P.det, g = tripGeo(), m = tripMat(), add = (pa, geo, ma) => { const q = new T.Mesh(geo, ma || m); q.castShadow = false; q.receiveShadow = false; q._lz = 1; q.visible = false; pa.add(q); return q; };
  for (const q of P.casco.children.slice()) if (q.isMesh && q.material === _p28I) P.casco.remove(q); /* el puesto pintado sobre el vano ya no hace falta */
  P.camara = add(P.casco, g.camara); D.cerca.push(P.camara); P.camara.visible = !!D.on; P.tablero = add(P.casco, g.tablero); P.haces = add(P.casco, g.haces, TRIP.z); P.torreI = add(P.torreta, g.torre); P.hacesT = add(P.torreta, g.hacesT, TRIP.z);
  const c = P.volC = new T.Group(); c.position.fromArray(TRV.c); c.rotation.x = TRV.in; P.casco.add(c); P.vol = new T.Group(); c.add(P.vol); P.volM = add(P.vol, g.aro);
  P.hojas = [1, -1].map((s) => { const q = new T.Group(); q.position.set(s * .25, .557, 0); P.torreta.add(q); const h = mallaBl(q, g['hoja' + s], 1); h.visible = false; h.comun = 1; q.m = h; q.s = s; return q; });
}; }
/* k: 0 cerrada … 1 abierta del todo */
function tripEscotilla(v, k) {
  const P = v.g.p, on = k > .001 ? 1 : 0, T_ = v.trip; if (P.det.estado === 'quemado' || P.det.estado === 'destruido') { for (const h of P.hojas) h.m.visible = false; return; }
  const c = !!P.det.on, me = T_.mt || (T_.mt = P.torreta.children.find((m) => m.pza === 'p28torreta' && m.det === 1)), g = piezaBl(on ? 'p28torretaE' : 'p28torreta', 1, 1.68, P28V.p28torreta); if (me && me.geometry !== g) me.geometry = g;
  for (const h of P.hojas) { h.m.visible = on && c || T_.fp === 2; if (on || T_.fp === 2) { h.rotation.z = -h.s * 2.55 * k; h.m.material = matBl(BL_Q[P.det.estado] || 0); } } P.torreI.visible = on && c || T_.fp === 2;
}

/* ------------------------------------------------------------------ los tres */
const TRR = [['com', 'gua', 'pistola'], ['tir', 'gua', 'subfusil'], ['con', 'gua', 'subfusil']];
function tripAlta(v) {
  const T_ = v.trip = { v, up: 0, esp: 0, hasta: 0, fp: 0, L: [], sal: null, t: R() * .3, pel: 1, mt: null, my: 0, mt_: 0, gir: 0 }; TRIP.L.push(T_);
  for (const [k, u, a] of TRR) { const e = soldado(u, v.x, v.z, { arma: a, hp: 80, yaw: v.yaw, kit: 'u_tripulante' }), i = ENT.indexOf(e); if (i >= 0) ENT.splice(i, 1); /* adentro no es de nadie: no se lo ve, no se lo cuenta */
    e.b = v.b; e.en = v; e.mudo = 1; e.sinArma = 1; e.arma3.visible = false; e.som.visible = false; e.sinSom = 1; e.g.visible = false; e.modo = 'escena'; e.es = Object.assign(poseEsc(), { cab: 0 }); e.lej = 99; e.tri = T_; e.puesto = k; e.pc = nV(4); e.g.scale.multiplyScalar(TRIP[k][6]); T_[k] = e; T_.L.push(e); }
  T_.com.manT = manEscotilla; T_.tir.manT = manReibel; T_.con.manT = manVolante; return T_;
}
/* pone a e parado en (x, y, z) del marco de un grupo del carro, girado gi */
function tripPone(e, G, x, y, z, gi) {
  G.updateWorldMatrix(true, false); const M = G.matrixWorld; e.g.position.set(x, y, z).applyMatrix4(M); _trQ[0].setFromRotationMatrix(M); e.g.quaternion.copy(_trQ[0]).multiply(_trQ[1].setFromAxisAngle(EJY, gi)); e.x = e.g.position.x; e.y = e.g.position.y; e.z = e.g.position.z; e.yaw = v_yaw(M) + gi;
}
const v_yaw = (M) => Math.atan2(M.elements[8], M.elements[10]);
/* cadera a h metros de los pies y pies f metros adelante */
function tripPose(e, h, f, lean, hx, hy, tw) { const s = e.es, E_ = KS * e.g.scale.y; s.s = (.915 - h / E_) / .305; s.z = .02 + .4 * s.s - f / E_; s.lean = lean; s.hx = hx; s.hy = hy; s.tw = tw || 0; s.v = 0; }
function tripPosa(e, dt) { e.aT = (e.aT || 0) + dt; if ((CUADRO + e.id) % (e.lej > 9 ? Math.max(2, cadPose(e)) : cadPose(e)) === 0) { posar(e, e.aT); e.aT = 0; if (e.pc && !e.suelta && e.lej < 9) tripAjusta(e); } }
/* palma en p (mundo), dedos hacia d y palma hacia n, los dos en el marco G */
function tripPalma(e, G, p, d, n, i, P, q) { const g = e.g.inn; _trV[0].copy(p).applyMatrix4(G.matrixWorld); P.copy(g.worldToLocal(_trV[0])); _trQ[2].setFromRotationMatrix(G.matrixWorld); _trQ[3].setFromRotationMatrix(g.matrixWorld).invert().multiply(_trQ[2]); /* inn tiene escala pareja: setFromRotationMatrix la necesita en uno */ _trV[1].copy(d).applyQuaternion(_trQ[3]); _trV[2].copy(n).applyQuaternion(_trQ[3]); manoPalma(q, _trV[1], _trV[2], i); }
/* contactos: punto donde se apoya la palma, dedos y normal, en el marco de cada pieza (0 derecha, 1 izquierda) */
const TRA = { rim: [0, 1].map((i) => { const k = i ? 1 : -1; return { p: V3(k * .2, .486, .32), d: V3(k * -.25, 0, 1).normalize(), n: V3(0, -1, 0) }; }), gun: [{ p: V3(-.017, -.082, -.302), d: V3(.0, .06, 1).normalize(), n: V3(1, .5, 0).normalize() }, { p: V3(.0995, -.008, -.33), d: V3(0, .06, 1).normalize(), n: V3(-1, 0, 0) }], vol: [0, 1].map((i) => { const a = TRV.ang[i], c = Math.cos(a), s = Math.sin(a), n = V3(-c * .4, -1, -s * .4).normalize(), r = V3(c, 0, s).multiplyScalar(TRV.r); return { p: r.addScaledVector(n, -TRV.g), d: V3(c, -.4, s).normalize(), n }; }) };
function manPar(e, G, A, nR, nL, qR, qL, de) { G.updateWorldMatrix(true, false); e.g.inn.updateWorldMatrix(true, false); tripPalma(e, G, A[0].p, A[0].d, A[0].n, 0, nR, qR); tripPalma(e, G, A[1].p, A[1].d, A[1].n, 1, nL, qL); DED.R = DED.L = de; const k = e.pc; k[0].copy(nR); k[1].copy(nL); nR.add(k[2]); nL.add(k[3]); return 3; }
/* la muñeca tiene tope y a veces deja la palma a un par de centímetros: de cerca se mide y se corrige en el cuadro siguiente */
function tripAjusta(e) { const g = e.g.inn, k = e.pc; for (let i = 0; i < 2; i++) { const m = e.g.H[i ? 'mL' : 'mR']; m.updateWorldMatrix(true, false); const a = g.worldToLocal(_trV[5].copy(i ? PALM3.L : PALM3.R).applyMatrix4(m.matrixWorld)); k[2 + i].addScaledVector(a.sub(k[i]), -.35).clampLength(0, .05); } }
function manEscotilla(e, dt, nR, nL, qR, qL) { return e.suelta ? 0 : manPar(e, e.tri.v.g.p.torreta, TRA.rim, nR, nL, qR, qL, .5); }
function manReibel(e, dt, nR, nL, qR, qL) { return e.suelta ? 0 : manPar(e, e.tri.v.g.p.arma, TRA.gun, nR, nL, qR, qL, 1.05); }
function manVolante(e, dt, nR, nL, qR, qL) { return e.suelta ? 0 : manPar(e, e.tri.v.g.p.vol, TRA.vol, nR, nL, qR, qL, 1.05); }

/* ------------------------------------------------------------------ cada cuadro */
const tripEscena = () => JUG.st === 'cine' && JUEGO.cap === 3 && !!CINE.act.length; /* la entrada de la III tiene sus propios actores en los carros */
function tripPeligro(v, T_) { /* le tiran, tira, o ve al enemigo cerca */ const o = v.obj; return RELOJ - (v.ultD || -99) < 9 || RELOJ - v.ultDe.t < 9 || v.raf > 0 || v.gRet > .05 || JUG.veh === v && JUG.fuego && JUG.st === 'veh' || o && RELOJ - v.objT < 3 && hyp(o.x - v.x, o.z - v.z) < 90 || T_.cerca > RELOJ || v.hum || v.est !== 'ok'; }
function tripQuita(T_) { for (const e of T_.L) if (e.tri) { e.tri = null; e.manT = null; quitarEnt(e); } T_.L.length = 0; const i = TRIP.L.indexOf(T_); if (i >= 0) TRIP.L.splice(i, 1); }
function tripPaso(T_, dt) {
  const v = T_.v, P = v.g.p; if (v.fuera || v.g.parent !== MUN.g) { tripQuita(T_); v.trip = null; return; } if (v.hp <= 0 || v.est === 'destruido') { tripQuita(T_); for (const h of P.hojas) h.m.visible = false; P.torreI.visible = false; v.trip = null; return; }
  const C = CAM.position, d = hyp(v.x - C.x, v.y - C.y, v.z - C.z), mio = JUG.veh === v && JUG.st === 'veh', oculta = tripEscena(); T_.d = d;
  if (T_.sal) { tripSale(T_, dt); return; }
  if (v.est === 'abandonado') { tripEmpieza(T_); return; } if (oculta) { for (const e of T_.L) e.g.visible = false; T_.up = 0; tripEscotilla(v, 0); P.volM.visible = false; return; }
  /* inmóvil, humeando y sin el jugador adentro: aguantan un rato y lo dejan */ if (v.est === 'inmovil' && !v.intocable && !mio && JUG.st !== 'cine') { T_.deja = (T_.deja || 0) + dt; if (T_.deja > TRIP.abandona && Math.abs(v.v) < .2) { v.est = 'abandonado'; v.via = null; v.obj = null; return; } } else T_.deja = 0;
  T_.t -= dt; if (T_.t <= 0) { T_.t = .25; const p = tripPeligro(v, T_); if (p) T_.hasta = RELOJ + ra(...TRIP.vuelve); T_.pel = RELOJ < T_.hasta || T_.fp === 2 ? 1 : 0; T_.my = R() < .1 ? ra(-1, 1) : T_.my; }
  T_.up = cl(T_.up + (T_.pel ? -dt / .7 : dt / 1.9), 0, 1); const ab = tramo(T_.up, 0, .28), k = tramo(T_.up, .22, 1); if (T_.up > 0 || T_.abA) tripEscotilla(v, ab); if (T_.up <= 0 && T_.abA) SON.en('exmetal', v.x, v.y + 2.2, v.z, .22, .1); T_.abA = T_.up > 0;
  /* comandante: el cuerpo absorbe el andar; mira alrededor y, cada tanto, por encima de la boca */ const c = T_.com; c.g.visible = false; if (k > .02 && d < TRIP.ver) { c.lej = d; tripPone(c, P.torreta, 0, TRIP.com[0] - 1.02 * (1 - k), TRIP.com[1], 0); if (enPantalla(c)) { c.g.visible = true; T_.mv = (T_.mv || 0) + (T_.my - (T_.mv || 0)) * Math.min(1, dt * 2.2); const S = v.sus; tripPose(c, TRIP.com[2], TRIP.com[3], TRIP.com[4] + cl(-S.ax * .02, -.09, .09) + .25 * (1 - k), TRIP.com[5], T_.mv, T_.mv * .22); c.suelta = 0; tripPosa(c, dt); } }
  /* tirador: solo cuando se lo puede ver, por la escotilla abierta o en la prueba */ const t = T_.tir; t.g.visible = false; if (TRIP.rayos && T_.fp !== 2) { t.lej = d; t.g.visible = true; tripTirador(T_); tripPosa(t, dt); }
  /* conductor: detrás de la mirilla. Se dibuja si la cámara mira al frente del carro y está cerca */ const q = T_.con; q.g.visible = false; P.volM.visible = T_.fp === 1; if (d < TRIP.cond && P.det.on && T_.fp !== 1) { const s = Math.sin(v.yaw), z = Math.cos(v.yaw), f = (C.x - v.x) * s + (C.z - v.z) * z; if (f > 1.2 || TRIP.rayos) { q.lej = d; tripPone(q, P.casco, TRIP.ojo[0], TRIP.con[0], TRIP.con[1], 0); q.g.visible = P.volM.visible = true; tripConductor(T_); tripPosa(q, dt); } }
}
/* sentado en la torreta: la cadera cuelga del aro y el ojo queda detrás del alza; con el cañón arriba se agacha detrás del arma */
function tripTirador(T_) { const v = T_.v; const q = TRIP.tir; tripPone(T_.tir, v.g.p.torreta, 0, q[0], q[1], 0); T_.tir.suelta = 0; tripPose(T_.tir, q[2], q[3], q[4] - v.gunP * .3 + (v.gRet || 0) * -.03, q[5] - v.gunP * .6, 0, 0); }
function tripConductor(T_) { const v = T_.v, a = v.giro || 0; v.g.p.vol.rotation.y = a * TRV.giro * -1; T_.con.suelta = 0; const q = TRIP.con; tripPose(T_.con, q[2], q[3], q[4], q[5], cl(a * .25, -.3, .3), 0); }

/* ------------------------------------------------------------------ la salida, en orden */
function tripEmpieza(T_) {
  const v = T_.v, c = Math.cos(v.yaw), s = Math.sin(v.yaw), o = RELOJ - v.ultDe.t < 40 ? v.ultDe : v.obj || JUG, g = o === JUG && !enemigo(v.b, JUG.b) ? 1 : -1, l = g * (sgn((o.x - v.x) * c - (o.z - v.z) * s) || 1), va = (k) => { const x = v.x + c * k * 1.75 + s * .15, z = v.z - s * k * 1.75 + c * .15; return libreVeh(v, x, z, v); };
  T_.sal = { t: 0, l: va(l) || !va(-l) ? l : -l, n: 0, ab: T_.up > 0 ? 1 : 0, ox: o.x, oz: o.z }; T_.com.fT = T_.com.fT || .5; T_.tir.fT = 2.3; T_.con.fT = .9; for (const e of T_.L) { e.k = -1; e.suelta = 0; } SON.en('exmetal', v.x, v.y + 1.4, v.z, .35, .1);
}
/* ya pisa la calle: pasa a ser un soldado como cualquiera, detrás del carro y lejos del fuego */
function tripSuelta(T_, e) {
  const v = T_.v, S = T_.sal, dx = v.x - S.ox, dz = v.z - S.oz, D = hyp(dx, dz) || 1, a = S.n++, q = (a - 1) * 1.7, x = v.x + dx / D * 5.5 - dz / D * q, z = v.z + dz / D * 5.5 + dx / D * q; e.tri = null; e.en = null; e.modo = null; e.modoA = null; e.manT = null; e.es = null; e.sinArma = 0; e.arma3.visible = true; e.mudo = 0; e.sinSom = 0; e.som.visible = true; e.dx = undefined; e.ruta = null; e.orden = { t: 'def', x, z, r: 5 }; e.g.rotation.set(0, e.yaw, 0); const i = T_.L.indexOf(e); if (i >= 0) T_.L.splice(i, 1);
}
/* conductor, por la puerta: [t, cadera hacia afuera, cadera alto, pie hacia afuera, pie alto, tronco] en metros del casco. Primero las piernas por encima del estribo, después la cabeza agachada, y recién afuera se endereza */
const TRP = [[0, -.14, .84, .5, .74, .2], [.55, .2, .87, .86, .8, 1.02], [1.0, .5, .88, 1.13, .6, 1.12], [1.4, .76, .87, 1.2, .16, 1.05], [1.75, 1.02, .76, 1.24, 0, .85], [2.35, 1.32, .84, 1.32, 0, .03]];
function tripSale(T_, dt) {
  const v = T_.v, S = T_.sal, P = v.g.p, cerca = T_.d < TRIP.ver; S.t += dt; S.ab = Math.min(1, S.ab + dt / .5); if (S.ab !== S.abA) tripEscotilla(v, tramo(S.ab, 0, 1)); S.abA = S.ab; const pu = S.l < 0 ? P.puI : P.puD; pu.rotation.y = S.l * 1.75 * tramo(S.t, .25, .85); P.volM.visible = false;
  for (let i = T_.L.length - 1; i >= 0; i--) { const e = T_.L[i], t = S.t - e.fT; if (t < 0) { if (e.g.visible = e === T_.com && T_.up > .02 && cerca) { tripPone(e, P.torreta, 0, TRIP.com[0] - 1.02 * (1 - tramo(T_.up, .22, 1)), -.005, 0); tripPosa(e, dt); } continue; } e.lej = T_.d; e.g.visible = cerca; if (!cerca && t > .1) { /* lejos no se actúa: aparece del otro lado */ const x = v.x + Math.cos(v.yaw) * S.l * (1.7 + i * .5), z = v.z - Math.sin(v.yaw) * S.l * (1.7 + i * .5); e.x = x; e.z = z; e.y = suelo(x, z, v.y + .3); e.yaw = v.yaw; tripSuelta(T_, e); ENT.push(e); continue; }
    if (e === T_.con) { let j = 1; while (j < TRP.length - 1 && t > TRP[j][0]) j++; const a = TRP[j - 1], b = TRP[j], k = tramo(t, a[0], b[0]), L_ = (n) => lerp(a[n], b[n], k), yu = L_(1), yh = L_(2), fu = L_(3), fy = L_(4); if (e.k < 0) { e.k = 0; e.suelta = 1; } /* cadera sobre el origen; los pies, adelante y abajo */ const Y = v.g.position.y, pz = .125; tripPone(e, P.casco, S.l * yu, fy, pz, S.l * HP); if (a[4] < .3) { /* con el pie en la calle manda el suelo */ const y = suelo(e.x, e.z, Y + .3), w = 1 - tramo(fy, 0, .16); e.y = lerp(e.y, y + fy, w); e.g.position.y = e.y; } tripPose(e, yh - fy, fu - yu, L_(5), -L_(5) * .45, 0, 0); const s = e.es, m = tramo(t, 1.7, 2.3); s.r = s.l = 1 - m; s.R[0] = -.13; s.R[1] = -.2; s.R[2] = .34; s.L[0] = .13; s.L[1] = -.2; s.L[2] = .34; s.dR = s.dL = .7;
      tripPosa(e, dt); if (t >= TRP[TRP.length - 1][0]) { levantaPose(e); if (T_.d < 30) SON.en(pisada(e.x, e.z, e.y), e.x, e.y, e.z, .4, .1); tripSuelta(T_, e); ENT.push(e); } continue; }
    /* por la escotilla: sube a pulso con las palmas en el brocal, pisa el techo y salta con el arma en la mano */ const sube = 1.15, y0 = e === T_.com ? TRIP.com[0] - 1.02 * (1 - tramo(T_.up, .22, 1)) : -.95, k = tramo(t, 0, sube), y = lerp(y0, .56, k); e.suelta = y > .02 ? 1 : 0; if (e.suelta && !e.sT) e.sT = RELOJ; tripPone(e, P.torreta, 0, y, -.02, (S.l * HP - v.turY) * tramo(t, sube - .1, sube + .25)); const ag = tramo(t, sube - .35, sube) * (1 - tramo(t, sube, sube + .4) * .4); tripPose(e, Math.min(.5 + .35 * (y0 < -.9 ? tramo(t, 0, .5) : 1), lerp(.85, .5, ag)), lerp(.02, .06, ag), .06 + .4 * ag, -.1, 0, 0);
    if (y > .3 && e.sinArma && t > sube) { e.sinArma = 0; e.arma3.visible = true; } tripPosa(e, dt);
    if (t > sube + .3) { const c = Math.cos(v.yaw), s = Math.sin(v.yaw), q = e === T_.com ? -.75 : -1.6, x1 = v.x + c * S.l * 1.85 + s * q, z1 = v.z - s * S.l * 1.85 + c * q, n = hayC(TIPO[e.arma] || 'fusil', 'salto_apoyo') ? 'salto_apoyo' : 'valla', id = hayC(TIPO[e.arma] || 'fusil', n), y1 = suelo(x1, z1, v.y + .3); levantaPose(e); const yaw = Math.atan2(x1 - e.x, z1 - e.z); tripSuelta(T_, e); e.mudo = 1; ENT.push(e); e.salto = { k: n, t: 0, d: id ? CN[id].d * .92 : .9, x0: e.x, z0: e.z, y0: e.y, x1, z1, y1, h: .42, s: [.06, .3, .4, .86], yaw }; const o = e.orden; DESC.push({ V: v, e, i: 0, k: 3, t: 0, fn: (w) => { w.orden = o; } }); }
  }
  if (!T_.L.length) { T_.L.length = 0; const i = TRIP.L.indexOf(T_); if (i >= 0) TRIP.L.splice(i, 1); }
}
{ const v0 = vehiculo; vehiculo = function (tipo, x, z, yaw, o) { const v = v0(tipo, x, z, yaw, o); if (v.D.ur && TRIP.on) v.trN = 1; return v; };
  const p0 = pasoEnt; pasoEnt = function (dt) {
    p0(dt); if (!TRIP.m) return; let n = 0; for (const v of VEH) if (v.D.ur) { n = 1; if (v.trN) { v.trN = 0; if (v.est === 'ok' || v.est === 'inmovil') tripAlta(v); else { /* ya estaba abandonado: escotilla y puerta quedaron abiertas */ v.trip = { v, up: 0, L: [], fp: 0 }; tripEscotilla(v, 1); v.g.p.puD.rotation.y = 1.3; v.trip.quieto = 1; } } else if (v.trip && v.trip.quieto && v.hp > 0) tripEscotilla(v, 1); }
    if (!n) return; if (CUADRO % 6 === 0) tripDia(); for (let i = TRIP.L.length - 1; i >= 0; i--) tripPaso(TRIP.L[i], dt); };
  const x0 = vaciar; vaciar = function (...a) { TRIP.L.length = 0; tripFuera(); return x0(...a); };
  /* un estallido o un tiro que pasa cerca también lo hace bajar */ const s0 = estallido; estallido = function (x, y, z, r, tipo) { s0(x, y, z, r, tipo); for (const T_ of TRIP.L) if (hyp(T_.v.x - x, T_.v.z - z) < 14 + r * 2) { T_.cerca = RELOJ + 5; T_.t = 0; } };
}

/* ------------------------------------------------------------------ golpes: el casco y la vista se van hacia el lado contrario al que pegó */
const GOLI = { on: 0, dx: 0, dz: 0, x: 0, vx: 0, z: 0, vz: 0, r: 0, vr: 0, p: 0, vp: 0, n: 0 };
{ const d0 = danoVeh; danoVeh = function (v, d, t, x, y, z, por) {
  if (!v.D.ur || x === undefined) return d0(v, d, t, x, y, z, por); let dx = x - v.x, dz = z - v.z; if (dx * dx + dz * dz < .02) { const o = ORIG_U.on ? ORIG_U : por; if (o && o.x !== undefined) { dx = o.x - v.x; dz = o.z - v.z; } else dx = dz = 0; }
  const l = hyp(dx, dz) || 1, c = Math.cos(v.yaw), s = Math.sin(v.yaw), a = GOLI, h = v.hp; a.dx = (dx * c - dz * s) / l; a.dz = (dx * s + dz * c) / l; a.on = 1; const r = d0(v, d, t, x, y, z, por); a.on = 0;
  if (v === JUG.veh && JUG.st === 'veh' && d > 0) { const f = t === 'expl' ? cl(d / 45, .5, 1.6) : cl(d / 30, .12, .5); a.vx -= a.dx * f * .9; a.vz -= a.dz * f * .7; a.vr += a.dx * f * 1.5; a.vp += a.dz * f * 1.1; a.n++; if (t !== 'expl' && h > v.hp && v.sus) { v.sus.vr -= a.dx * f * .09; v.sus.vp -= a.dz * f * .06; } }
  return r; };
  const g0 = golpeSus; golpeSus = function (v, f, dp, dr) { if (GOLI.on && dp === undefined && v.D && v.D.ur) return g0(v, f, GOLI.dz, -GOLI.dx); return g0(v, f, dp, dr); }; }
function goliPaso(dt) { const a = GOLI; for (let q = Math.min(dt, .05); q > 0; q -= .012) { const h = Math.min(q, .012); resorte(a, 'x', 'vx', 0, 17, .38, h); resorte(a, 'z', 'vz', 0, 17, .38, h); resorte(a, 'r', 'vr', 0, 15, .32, h); resorte(a, 'p', 'vp', 0, 16, .34, h); } a.x = cl(a.x, -.05, .05); a.z = cl(a.z, -.05, .05); a.r = cl(a.r, -.12, .12); a.p = cl(a.p, -.09, .09); }

/* ------------------------------------------------------------------ vista interior */
TV.p28.ojo = TRIP.ojo; const FPV = { k: 0, b: new T.Object3D(), M: new T.Matrix4(), G: null, col: null };
/* manos sobre una pieza del carro: su marco, llevado al de la cámara, hace de «arma» */
function fpAgarres() {
  if (FPV.G) return FPV.G; const vol = [0, 1].map((i) => { const a = TRV.ang[i], c = Math.cos(a), s = Math.sin(a); return agarre(i ? FP.L : FP.R, { c: [c * TRV.r, 0, s * TRV.r], F: [c * .7, -.71, s * .7], N: [-c * .7, -.71, -s * .7], eje: [-s, 0, c], r: TRV.g }); });
  const gun = [agarre(FP.R, { c: [0, -.088, -.3], F: [0, .08, 1], N: [.95, 0, .2], eje: [0, .97, -.25], r: .0205, gat: [.004, -.05, -.245], pul: [.022, -.05, -.29] }), agarre(FP.L, { c: [.085, -.008, -.33], F: [0, .08, 1], N: [-.95, 0, .2], eje: [0, 1, 0], r: .0135 })]; return FPV.G = { vol, gun };
}
function fpManos(G, A, cR, cL) {
  const F = FP.g, b = FPV.b; G.updateWorldMatrix(true, false); CAM.updateMatrixWorld(); FPV.M.copy(F.matrixWorld).invert().multiply(G.matrixWorld).decompose(b.position, b.quaternion, _trV[3]); FP.R.userData.codo.set(cR[0], cR[1], cR[2]); FP.L.userData.codo.set(cL[0], cL[1], cL[2]); mano(FP.R, b, A[0]); mano(FP.L, b, A[1]); antebrazo(FP.R); antebrazo(FP.L);
}
/* entra o sale de cada puesto: qué se ve y qué no. n: 0 afuera, 1 conductor, 2 tirador */
function tripFP(v, n) {
  const T_ = v.trip, P = v.g.p, D = P.det; if (T_) T_.fp = n; FPV.v = n ? v : null; FPV.k = n; P.tablero.visible = P.volM.visible = n === 1; P.haces.visible = n === 1; P.hacesT.visible = n === 2; P.torreI.visible = n === 2; for (const h of P.hojas) { h.rotation.z = 0; h.m.visible = n === 2; } P.camara.visible = n ? true : !!D.on; P.puI.visible = P.puD.visible = n !== 1; for (const m of P.torreta.children) if (m.pza === 'p28torreta') { /* la torreta de afuera taparía la mirilla: sale de la lista de cerca y lejos mientras se mira desde adentro */ const L = m.det ? D.cerca : D.lejos, i = L.indexOf(m); if (n === 2 && i >= 0) L.splice(i, 1); if (n !== 2 && i < 0) L.push(m); m.visible = n !== 2 && !!m.det === !!D.on; }
  for (const m of P.arma.children) if (m.pza === 'p28arma' && m.det === 1) { m.geometry = piezaBl(n === 2 ? 'p28armaQ' : 'p28arma', 1, 1.93, n === 2 ? (t) => p28Arma(t, 1) : P28V.p28arma); tripFrente(m, n === 2); } tripFrente(P.volM, n === 1); if (n) { fpAgarres(); $('#visor').hidden = true; } FP.arm.visible = !n;
  /* adentro hay menos luz: los brazos la acusan */ for (const b of [FP.R, FP.L]) b.traverse((m) => { if (m.isMesh) { const c = m.material.color; if (!m.material.c0) m.material.c0 = c.clone(); c.copy(m.material.c0).multiplyScalar(n ? .55 : 1); m.material.envMapIntensity = n ? .16 : .35; } });
}
function tripFrente(m, on) { if (on) { m.onBeforeRender = fpAd; m.onAfterRender = fpAt; } else { m.onBeforeRender = T.Object3D.prototype.onBeforeRender; m.onAfterRender = T.Object3D.prototype.onAfterRender; } }
const fpAd = (q) => q.getContext().depthRange(0, .08), fpAt = (q) => q.getContext().depthRange(0, 1);
function tripFuera() { if (FPV.v) tripFP(FPV.v, 0); FP.arm && (FP.arm.visible = true); FPV.k = 0; }
{ const a0 = accion; accion = function (k, on) { const j = JUG, v = j.veh, c = k === 'camara' && on && JUEGO.on && j.st === 'veh' && v && v.D.ur, era = j.vista; a0(k, on); if (c) { j.vista = era === 1 ? 2 : era === 2 ? 0 : 1; UI.modo(); if (j.vista === 1) j.pit = -.11; /* que se vean las manos */ if (j.vista) $('#visor').hidden = true; } };
  const u0 = pasoJug; pasoJug = function (dt) { if (FPV.v && !(JUG.st === 'veh' && JUG.veh === FPV.v && JUG.vista)) tripFuera(); u0(dt); };
  const p0 = pasoAlVolante; pasoAlVolante = function (dt) {
    const j = JUG, v = j.veh; if (!v.D.ur) { if (j.vista > 1) j.vista = 0; return p0(dt); } const n = j.vista; if (n !== FPV.k || n && FPV.v !== v) { if (FPV.v) tripFP(FPV.v, 0); if (n) tripFP(v, n); } if (n === 2) j.vista = 0; const hy = j.hY; p0(dt); j.vista = n; goliPaso(dt); if (!n) return; const C = CAM, S = v.sus, P = v.g.p, a = GOLI; reflejos();
    if (n === 1) { P.vol.rotation.y = -(v.giro || 0) * TRV.giro; C.rotation.z -= (S.r - S.gr) * .7 + a.r; C.rotation.x += a.p; C.position.add(_trV[4].set(a.x, 0, a.z).applyQuaternion(_trQ[0].setFromRotationMatrix(P.casco.matrixWorld))); FP.g.visible = true; fpManos(P.vol, FPV.G.vol, [.42, -.5, -.02], [-.42, -.5, -.02]); return; }
    /* tirador: la vista manda y la torreta la sigue a manivela; no se puede mirar más lejos que lo que dan las mirillas */ P.torreta.visible = true; if (hy !== undefined) j.yaw += angD(hy, v.yaw) * .15; const w = v.yaw + v.turY; j.yaw = w + PI + cl(angD(w + PI, j.yaw), -.5, .5); j.camY = j.yaw; j.pit = cl(j.pit, -.3, .34); P.torreta.rotation.y = v.turY; P.torreta.updateWorldMatrix(true, false); P.torreta.localToWorld(C.position.fromArray(TRIP.ojoT)); C.rotation.set(j.pit + a.p, j.yaw, -(S.r - S.gr) * .7 - a.r, 'YXZ'); C.position.add(_trV[4].set(a.x, 0, a.z).applyQuaternion(_trQ[0].setFromRotationMatrix(P.casco.matrixWorld))); fovA(60, dt); sacudeCam(); FP.g.visible = true; fpManos(P.arma, FPV.G.gun, [.36, -.42, .08], [-.36, -.42, .08]);
  };
  /* en el puesto del tirador apunta y tira solo el jugador; en los demás, como siempre */
  const t0 = torretaP28; torretaP28 = function (v, dt, jug) { if (!jug || JUG.vista !== 2 || !v.D.ur) return t0(v, dt, jug); const o = v.obj; v.obj = null; if (JUG.fuego) v.fT = 1; t0(v, dt, jug); v.obj = o; if (!JUG.fuego && !(v.tam.rec > 0)) { const S = v.sus, q = cl(JUG.pit + S.p * Math.cos(v.turY) - S.r * Math.sin(v.turY), -.24, .42); v.gunP += cl((q - v.gunP) * Math.min(1, dt * 9), -dt, dt); } }; }
