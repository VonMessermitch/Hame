/* AIRE DE «PATHFINDER» · el Ju 52 (cabina y pasadas), el salto, los paracaídas y los animales de Colonia. Solo col1; la cabina y la caída del guion (95y) están acá; lo demás se engancha por fuera.
   Todo lo que es del interior del avión, las luces de la ciudad vista desde arriba y la conducta de los animales es aproximación: no hay documentación de un salto así en 1938. */
'use strict';
const COLAI = { geo: null, cabina: null, animales: [] };
const colAireActivo = () => !!CAPS[JUEGO.cap] && CAPS[JUEGO.cap].id === 'col1';
const colAireBrillo = (color, s, x, y, z, padre, niebla) => { const q = new T.Sprite(new T.SpriteMaterial({ map: LIENZO.pue_brillo, color, transparent: true, depthWrite: false, fog: !!niebla, blending: T.AdditiveBlending })); q._lz = 1; q.scale.setScalar(s); q.position.set(x, y, z); padre.add(q); return q; };

/* ---------------------------------------------------------------- el Ju 52 de afuera: luces de posición, cola y escapes */
{ const n0 = avaNuevo; avaNuevo = function (tipo, bando) {
  const a = n0(tipo, bando); if (tipo !== 'junkers' || !LIENZO.pue_brillo) return a; const g = a.g;
  /* de noche y lejos la niebla se lo comía: va sin niebla y oscurecido, como silueta contra el cielo */ g.traverse((m) => { if (!m.isMesh || !m.material.color || m.material.transparent) return; const M = COLAI.sil || (COLAI.sil = new Map()); let q = M.get(m.material); if (!q) { q = m.material.clone(); q.fog = false; q.color.multiplyScalar(.6); M.set(m.material, q); } m.material = q; });
  /* las luces se ven de lejos: no se achican con la distancia */ const luz = (col, s, x, y, z) => { const q = colAireBrillo(col, s, x, y, z, g); q.material.sizeAttenuation = false; return q; }; luz(0xff3020, .022, 14.6, .17, 4); luz(0x30ff70, .022, -14.6, .17, 4); const c = luz(0xfff4e0, .018, 0, -1.27, -9.45);
  const E = [[.45, -.85, 8.2], [-4.55, -1.1, 4.6], [4.55, -1.1, 4.6]].map(([x, y, z]) => luz(0xff8a30, .014, x, y, z)); MUN.anim.push((t) => { if (!g.parent) return; c.visible = (t * 1.2) % 1 < .5; E.forEach((q, i) => q.scale.setScalar(.008 + .009 * n2(t * 17 + i * 5, i))); }); return a;
}; }
/* la pasada del potrero va más baja, para que se lea la silueta */
{ const v0 = avaVuelo; avaVuelo = function (pts, o) { if (o && o.tipo === 'junkers' && colAireActivo() && JUEGO.fase === 4) pts = pts.map((p) => [p[0], p[1] * .72, p[2]]); return v0(pts, o); }; }

/* ---------------------------------------------------------------- paracaídas: dos puntos de enganche a los hombros (los cordones ya no rozan la cabeza) */
function colAireTela(g) {
  g.traverse((m) => { if (!m.isMesh) return; if (!COLAI.geo || COLAI.geo.o !== m.geometry) { const G = m.geometry.clone(), P = G.attributes.position, n = P.count, A = new Float32Array(n * 3); m.updateMatrixWorld(); for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i); A[i * 3] = x + (y < 6.7 && x ? Math.sign(x) * .15 * (1 - cl(y / 6.64, 0, 1)) : 0); A[i * 3 + 1] = y; A[i * 3 + 2] = P.getZ(i); } G.setAttribute('position', new T.BufferAttribute(A, 3)); G.computeBoundingSphere(); COLAI.geo = { o: m.geometry, G }; } m.geometry = COLAI.geo.G; }); return g;
}
/* apertura: la tela sale enroscada, se hincha de golpe, se pasa y respira. a en segundos desde que se abre */
function colAireAbre(g, a, t, f) {
  const k = tramo(a, 0, 1.15), rebote = a > .9 && a < 2.4 ? Math.sin((a - .9) * 8) * .09 * (1 - (a - .9) / 1.5) : 0, r = Math.sin(t * 2.1 + f) * .022;
  g.scale.set(lerp(.1, 1, k * k) * (1 + rebote + r), lerp(.62, 1, tramo(a, 0, .7)) * (1 - rebote * .5 - r * .6), lerp(.1, 1, k * k) * (1 + rebote - r * .5));
}
/* ¿se puede tocar tierra acá sin quedar dentro de un árbol, una pirca o una casa? */
function colAireLibre(x, z) { if (x < MUN.lim[0] + 2 || x > MUN.lim[1] - 2 || z < MUN.lim[2] + 2 || z > MUN.lim[3] - 2) return false; const y = MUN.alt(x, z); return !MUN.cajas.some((b) => { if (b.y1 < y + .3 || b.y0 > y + 2.5) return false; const dx = x - b.x, dz = z - b.z; return Math.abs(dx * b.c - dz * b.s) < b.hw + 1.8 && Math.abs(dx * b.s + dz * b.c) < b.hd + 1.8; }); }
function colAireSitio(x, z) { if (colAireLibre(x, z)) return [0, 0]; for (let r = 2; r <= 18; r += 2) for (let k = 0; k < 10; k++) { const a = k * .628 + r, dx = Math.cos(a) * r, dz = Math.sin(a) * r; if (colAireLibre(x + dx, z + dz)) return [dx, dz]; } return [0, 0]; }
{ const c0 = colPara; colPara = function (uni, x, z, h, o) {
  o = Object.assign({ v: 4.6, dx: .5, dz: .2 }, o); const pasada = JUEGO.fase === 4 && h > 80; if (pasada) h *= .68;
  if (uni) { const [ax, az] = colAireSitio(x + o.dx * h / o.v, z + o.dz * h / o.v); x += ax; z += az; }
  const q = c0(uni, x, z, h, o), g = colAireTela(q.g), e = q.e; q.abre = o.abre || 0; let a = -q.abre, k = 0; const brazos = () => { if (e && e.es) { e.es.R = [-.3, .5, .05]; e.es.L = [.3, .5, .05]; e.es.dR = e.es.dL = .95; } }; brazos(); g.visible = a >= 0; g.scale.set(.1, .62, .1);
  MUN.anim.push((t, dt) => { if (k >= 1 || q.ok === 3) return; if (!q.ok) { a += dt; if (e) g.rotation.y = e.yaw; /* los dos enganches, sobre sus hombros */ if (e && !g.visible && a >= 0) { g.visible = true; if (hyp(q.x - JUG.x, q.z - JUG.z) < 90) SON.en('cuerpo_cae', q.x, MUN.alt(q.x, q.z) + q.h, q.z, .5, .2); } else if (!e) g.visible = a >= 0; colAireAbre(g, a, t, q.f); return; }
    if (q.ok === 2 && q.t === undefined) return; /* se desinfla: el viento la vuelca para su lado y queda tendida */ k = Math.min(1, k + dt / 3.4); const s = MUN.alt(q.x, q.z), rumbo = Math.atan2(o.dx, o.dz || .01), lejos = MUN.alt(q.x + Math.sin(rumbo) * 8, q.z + Math.cos(rumbo) * 8), giro = tramo(k, 0, .75), sopla = Math.sin(t * 6.3 + q.f) * (1 - k);
    g.rotation.order = 'YXZ'; g.rotation.set(giro * (HP - Math.atan2(lejos - s, 8)) + sopla * .07, rumbo, sopla * .1); g.position.set(q.x, s + lerp(1.45, .35, giro), q.z); g.scale.set(1 - k * .18 + sopla * .08, 1 - k * .15, Math.max(.1, 1 - tramo(k, .15, 1) * .9 + Math.abs(sopla) * .12)); });
  return q;
}; }

/* ---------------------------------------------------------------- la cabina */
function colAireLienzos() {
  if (LIENZO.col_corrug) return; const onda = (x) => { x.fillStyle = '#b9bec0'; x.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) { const y = j * 32, G = x.createLinearGradient(0, y, 0, y + 32); G.addColorStop(0, '#5c6164'); G.addColorStop(.3, '#d8dcdc'); G.addColorStop(.55, '#b4b9ba'); G.addColorStop(1, '#6a6f72'); x.fillStyle = G; x.fillRect(0, y, 256, 32); }
    for (let i = 0; i < 2; i++) for (let j = 0; j < 16; j++) { x.fillStyle = '#54595c'; x.beginPath(); x.arc(20 + i * 128, 8 + j * 16, 2.2, 0, 7); x.fill(); } for (let i = 0; i < 500; i++) { x.fillStyle = 'rgba(40,36,30,' + Math.random() * .09 + ')'; x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 9, 2); } };
  lienzo('col_corrug', 256, 256, onda, true);
}
function colAireCabina() {
  vaciar(); colLienzos(); colAireLienzos(); semilla(52); MUN.alt = () => 0; MUN.lim = [-.62, .62, -3.2, 3.2]; hora('cabina'); const O = new Obra(60), ch = 0xa3a8aa, H_ = 1.95, W = .92, AC = 0x767c80, OS = 0x34373a;
  const P = (x, y, z, w, h, d, c, o) => O.caja(x, y, z, w, h, d, c, Object.assign({ t: 'col_corrug', m: .62 }, o)), F = (x, y, z, w, h, d, c, o) => O.caja(x, y, z, w, h, d, c, o);
  O.caja(0, -.1, 0, W * 2, .1, 7, 0x5c5446, { t: 'madera', m: 1 }); for (const x of [-.22, .22]) F(x, 0, 0, .035, .006, 7, 0x3a342c);
  for (const s of [-1, 1]) { const puerta = s < 0; for (let i = 0; i < 6; i++) { const z = -2.9 + i * 1.16; if (puerta && i === 4) continue; P(s * W, 0, z, .07, .95, 1.17, ch); P(s * W, 1.42, z, .07, .55, 1.17, ch); P(s * W, .95, z - .43, .07, .47, .32, ch); P(s * W, .95, z + .43, .07, .47, .32, ch);
      /* marco de la ventanilla, con las esquinas redondeadas */ for (const y of [.925, 1.42]) F(s * (W - .045), y, z, .03, .028, .54, OS); for (const d of [-.27, .27]) F(s * (W - .045), .93, z + d, .03, .5, .028, OS); for (const [u, v] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) F(s * (W - .045), .93 + v * .415, z + u * .243, .024, .06, .06, OS, { rx: PI / 4 }); }
    /* techo en dos faldones y largueros */ P(s * .74, H_ - .075, 0, .46, .06, 7, ch, { rz: s * -.62, gi: 1 }); P(s * .46, H_ + .055, 0, .26, .06, 7, ch, { rz: s * -.2, gi: 1 }); for (const [x, y] of [[W - .05, .9], [W - .05, 1.5], [.62, H_ - .03]]) { if (puerta && y < 1.6) { F(s * x, y, -1.19, .022, .03, 4.62, AC); F(s * x, y, 2.96, .022, .03, 1.08, AC); } else F(s * x, y, 0, .022, .03, 7, AC); }
    /* cuadernas: montante, hombro y faldón, con el ala del perfil */ for (let i = 0; i < 7; i++) { const z = -3.4 + i * 1.16; F(s * (W - .065), 0, z, .06, 1.66, .05, AC); F(s * (W - .1), 0, z, .012, 1.66, .08, 0x8a9094); F(s * .72, H_ - .14, z, .48, .055, .055, AC, { rz: s * -.62 }); F(s * .44, H_ - .0, z, .28, .055, .055, AC, { rz: s * -.2 }); F(s * .86, 1.62, z, .06, .18, .055, AC, { rz: s * .4 }); }
    /* banco de lona con travesaños y respaldo de cinchas */ const L = puerta ? 4.1 : 6, zc = puerta ? -1.35 : -.4; F(s * .72, .42, zc, .38, .045, L, 0x6a6248); F(s * .545, .4, zc, .03, .05, L, 0x8b9094); for (let i = 0; i < 5; i++) F(s * .56, 0, -3.1 + i * (puerta ? .9 : 1.3), .035, .42, .035, 0x8b9094); for (const y of [.66, .84]) F(s * (W - .11), y, zc, .012, .06, L, 0x8a8058); }
  P(0, H_ + .03, 0, .72, .05, 7, ch, { gi: 1 }); for (let i = 0; i < 7; i++) F(0, H_ + .0, -3.4 + i * 1.16, .72, .035, .055, AC); P(0, 0, 3.5, W * 2, H_ + .15, .08, ch); P(-.62, 0, -3.5, .62, H_ + .15, .08, ch); P(.62, 0, -3.5, .62, H_ + .15, .08, ch);
  /* el mamparo de la cabina de mando: marco, puerta entornada y la luz verdosa de los relojes */ P(-.09, 0, -3.56, .5, 1.62, .04, 0x8a9092); for (const x of [-.34, .34]) F(x, 0, -3.45, .05, 1.68, .06, AC); F(0, 1.66, -3.45, .73, .05, .06, AC); F(0, 1.7, -3.5, .7, .36, .04, 0x55585c); for (let i = 0; i < 5; i++) F(.2 + (i % 2) * .09, 1.02 + i * .085, -3.75, .03, .03, .02, 0x9affc0); P(.1, 0, -4.1, .8, 1.7, .05, 0x24282a);
  /* matafuego, botiquín y ganchos */ O.forma(gC, -.8, .72, -3.3, .13, .42, .13, 0x8a2a1c); F(.6, 1.28, -3.43, .3, .22, .07, 0x6a6e58); F(.6, 1.37, -3.39, .09, .03, .01, 0xd8d4c4); F(.6, 1.34, -3.39, .03, .09, .01, 0xd8d4c4);
  O.forma(gC6, 0, H_ - .02, 0, .018, 6.6, .018, 0xb8b09c, { rx: HP }); for (let i = 0; i < 6; i++) F(0, H_ - .02, -3.3 + i * 1.32, .02, .1, .02, AC); /* cable donde enganchan */
  /* el hueco de la puerta */ for (const z of [1.15, 2.33]) F(-W, 0, z, .11, H_ - .28, .06, OS); F(-W, H_ - .3, 1.74, .11, .06, 1.24, OS); F(-W, -.02, 1.74, .16, .04, 1.18, 0x8a9094);
  /* lámparas del techo */ for (const z of [-1.9, .5]) { F(0, H_ - .03, z, .16, .05, .16, OS); F(0, H_ - .045, z, .1, .02, .1, 0xffe0a8); }
  O.cierra(); caja(-W, 0, .2, 7, 0, 2.2, 0, { piso: 0 }); caja(W, 0, .2, 7, 0, 2.2, 0, { piso: 0 }); caja(0, -3.4, 2, .2, 0, 2.2, 0, { piso: 0 }); caja(0, 3.4, 2, .2, 0, 2.2, 0, { piso: 0 }); caja(-.72, -1.35, .4, 4.1, 0, .47, 0, { piso: 0 }); caja(.72, -.4, .4, 6, 0, .47, 0, { piso: 0 });
  const C = COLAI.cabina = { W, H: H_, salto: 0, cintas: [], ya: 0 }; const luz = (c, i, d, x, y, z) => { const l = new T.PointLight(c, i, d, 1.4); l.position.set(x, y, z); MUN.g.add(l); return l; };
  const roja = luz(0xff5030, .75, 5, 0, 1.7, -2.7), cal = luz(0xffd8a0, .5, 4.2, 0, 1.72, .5); colAireBrillo(0xffc880, .34, 0, H_ - .07, .5, MUN.g); colAireBrillo(0xffc880, .26, 0, H_ - .07, -1.9, MUN.g);
  /* la luz de salto junto a la puerta: roja y, al dar la orden, verde */ C.luz = colAireBrillo(0xff3820, .28, -W + .1, 1.74, 2.48, MUN.g); const lp = C.lp = luz(0xff4020, .5, 2.4, -W + .25, 1.7, 2.4);
  /* afuera: el ala baja con sus motores, del modelo del avión; solo lo que queda fuera del fuselaje */
  const A = C.afuera = new T.Group(); MUN.g.add(A); if (CAB.v_junkers) { const m = modelo('v_junkers'); m.updateMatrixWorld(true); const Q = []; m.traverse((q) => { if (q.isMesh) Q.push(q); }); for (const q of Q) { const G = q.geometry, Pa = G.attributes.position, I = G.index && G.index.array; if (!I) continue; const X = new Float32Array(Pa.count), Z = new Float32Array(Pa.count), v = new T.Vector3(); for (let i = 0; i < Pa.count; i++) { v.fromBufferAttribute(Pa, i).applyMatrix4(q.matrixWorld); X[i] = v.x; Z[i] = v.z; }
        const J = []; for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2]; if (Math.abs(X[a] + X[b] + X[c]) > 3.6 && Z[a] + Z[b] + Z[c] > -9) J.push(a, b, c); } if (!J.length) continue; const H2 = new T.BufferGeometry(); for (const n in G.attributes) H2.setAttribute(n, G.attributes[n]); H2.setIndex(J); H2.computeBoundingSphere(); H2.propia = 1; const mt = q.material.clone(); mt.color.multiplyScalar(.5); const n = new T.Mesh(H2, mt); n.matrixAutoUpdate = false; n.matrix.copy(q.matrixWorld); n.frustumCulled = false; A.add(n); } }
  A.rotation.y = PI; A.position.set(0, .04, 1.1);
  const disco = avaMat('disco', avaDisco()), H = [-4.1, 4.1].map((x) => { const d = new T.Mesh(new T.CircleGeometry(1.45, 20), disco); d.geometry.propia = 1; d.position.set(x, -.75, 5.2); A.add(d); return d; });
  const esc = [-4.55, 4.55].map((x) => colAireBrillo(0xff7a28, .9, x, -1.05, 4.3, A)), nav = [colAireBrillo(0xff3020, 1.3, 14.55, .2, 4, A), colAireBrillo(0x30ff70, 1.3, -14.55, .2, 4, A)]; colAireBrillo(0xff8a40, 2.6, -4.4, -.7, 4, A).material.opacity = .25; void nav;
  /* abajo: el río, la costa y las luces de Colonia */ const G = new T.Group(); MUN.g.add(G); { const m = new T.Mesh(new T.PlaneGeometry(3600, 3600).rotateX(-HP), new T.MeshBasicMaterial({ color: 0x0b1018, fog: true })); m.geometry.propia = 1; m.position.y = -330; G.add(m); const q = colAirePuntos(colAirePueblo(-430, -20), 0xffb460, 8); q.position.y = -326; G.add(q); const c = colAirePuntos(Array.from({ length: 24 }, () => [rsa(-900, -150), 0, rsa(-700, 500)]), 0xc8b890, 4.5); c.position.y = -327; G.add(c); }
  const h = colHaz(-520, -300, 60, 260); MUN.g.remove(h.g); G.add(h.g);
  /* cintas de apertura: quedan colgando del cable y flamean por la puerta */ const NS = 10, NC = 6, pos = new Float32Array(NC * NS * 2 * 3), idx = []; for (let c = 0; c < NC; c++) for (let i = 0; i < NS - 1; i++) { const b = (c * NS + i) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.BufferAttribute(pos, 3)); cg.setIndex(idx); cg.propia = 1;
  const cm = new T.Mesh(cg, new T.MeshBasicMaterial({ color: 0x625c44, side: T.DoubleSide })); cm.frustumCulled = false; cm.visible = false; MUN.g.add(cm);
  const bache = { t: 3, k: 0 };
  MUN.anim.push((t, dt) => {
    for (const d of H) d.rotation.z = t * 37; esc.forEach((q, i) => q.scale.setScalar(.6 + .5 * n2(t * 19 + i * 7, i))); G.rotation.z = Math.sin(t * .31) * .035; G.rotation.x = Math.sin(t * .23 + 1) * .02; G.position.z += dt * 9;
    /* el ala vibra y el avión se sacude de a golpes */ if ((bache.t -= dt) < 0) { bache.t = ra(3, 7); bache.k = 1; SON.en('cr_chapa' + (1 + (R() * 3 | 0)), JUG.x + ra(-1, 1), 1.5, JUG.z + ra(-2, 2), .5, .15); } bache.k = Math.max(0, bache.k - dt * 1.6);
    A.position.y = .04 + Math.sin(t * 2.3) * .018 + Math.sin(t * 31) * .004 + Math.sin(t * 13) * bache.k * .05; A.rotation.z = Math.sin(t * .9) * .006 + Math.sin(t * 9) * bache.k * .012;
    if (JUEGO.on && JUG.st !== 'cine') FX.temb = Math.max(FX.temb, .035 + .03 * n2(t * 1.7, 3) + bache.k * bache.k * .22); if (R() < dt * .25) SON.en('cr_chapa' + (1 + (R() * 3 | 0)), JUG.x + ra(-1, 1), 1.5, JUG.z + ra(-2, 2), .16, .15);
    cal.intensity = .5 * (bache.k > .5 && Math.sin(t * 70) > .2 ? .35 : 1); roja.intensity = .72 + .05 * Math.sin(t * 40); const v = C.salto; C.luz.material.color.setHex(v ? 0x40ff60 : 0xff3820); lp.color.setHex(v ? 0x30e850 : 0xff4020);
    cm.visible = C.cintas.length > 0; if (cm.visible) { for (let c = 0; c < NC; c++) { const Z = C.cintas[c]; for (let i = 0; i < NS; i++) { const u = i / (NS - 1), j = (c * NS + i) * 6; let x = 0, y = H_ - .04, z = 1.74; if (Z !== undefined) { const nace = cl((t - Z) * 2.5, 0, 1), a = tramo(u, 0, .55), b = cl((u - .55) / .45, 0, 1), ola = Math.sin(t * 17 - u * 13 + c * 2.1) * b, ola2 = Math.sin(t * 23 - u * 19 + c) * b;
            x = lerp(0, -W + .03, a) - b * (.55 + c * .05) * nace + ola * .06; y = lerp(H_ - .04, 1.55 - c * .11, a) - (1 - a) * a * .5 + ola * .13 - b * .12; z = 1.3 + c * .12 + a * (.75 + c * .02) + b * .75 * nace + ola2 * .07; }
          const w = Z === undefined ? 0 : .019; pos[j] = x; pos[j + 1] = y - w; pos[j + 2] = z; pos[j + 3] = x; pos[j + 4] = y + w; pos[j + 5] = z; } } cg.attributes.position.needsUpdate = true; }
  }); hacerNav(.4);
}
function mapaCabina() { colAireCabina(); COL_T.cabina = MUN.g; /* en la cabina van con mochila y arnés (43x) */ }
/* los compañeros salen antes, uno por uno: al pasillo, a la puerta y afuera. Queda su cinta en el cable */
function* colAireSaltan() {
  const C = COLAI.cabina, yo = MUN.g; if (!C) return; C.salto = 1; SON.ui('timbre', .5); const L = ENT.filter((e) => e !== ESQ.barrionuevo && !e.fuera && !e.muerto && Math.abs(e.x) < 1).sort((a, b) => b.z - a.z); let quedan_ = L.length;
  const fuera = (e) => { const i = CINE.act.indexOf(e); if (i >= 0) CINE.act.splice(i, 1); quitarEnt(e); C.cintas.push(RELOJ); quedan_--; };
  if (JUEGO.rapido) { L.forEach(fuera); return; } UI.aviso('Luz verde', 'Saltan de a uno. El último sos vos', 4);
  L.forEach((e, n) => lateral((function* () { yield n * .85; if (MUN.g !== yo) return; CINE.actor(e, null, { r: 0, l: 0 }); e.es.a = null; yield* CINE.mueve(e, .25, { s: 0, lean: .14 }); if (MUN.g !== yo) return; if (Math.abs(e.z - 1.74) > .5) yield* CINE.va(e, e.x > 0 ? .28 : -.28, e.z + (1.74 - e.z) * .25, 1.7); if (MUN.g !== yo) return; yield* CINE.va(e, -.5, 1.74, 1.9); if (MUN.g !== yo) return; e.yaw = -HP; SON.en('cr_chapa1', -.9, 1, 1.74, .5, .1); const x0 = e.x;
    for (let t = 0; t < .75; t += CUADRO_DT) { if (MUN.g !== yo) return; const k = t / .75; e.es.lean = .14 + .5 * tramo(k, 0, .3); e.x = lerp(x0, -2.6, k * k); e.z = 1.74 + 3 * k * k * k; e.y = -2.6 * cl(k - .35, 0, 1) ** 2 * 2.4; e.g.position.set(e.x, e.y, e.z); e.g.visible = hyp(e.x - CAM.position.x, e.z - CAM.position.z) > .42; yield 0; } SON.ui('w_viento', .35); fuera(e); })()));
  const T0 = RELOJ; yield () => !quedan_ || MUN.g !== yo || RELOJ - T0 > 14;
}

/* ---------------------------------------------------------------- el salto visto desde el arnés */
function colAirePuntos(L, color, s) { const g = new T.BufferGeometry(); g.propia = 1; g.setAttribute('position', new T.Float32BufferAttribute(L.flat(), 3)); const q = new T.Points(g, new T.PointsMaterial({ map: LIENZO.pue_brillo, color, size: s, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending })); q._lz = 1; return q; }
/* faroles de la ciudad desde arriba: la avenida, las calles cruzadas y la punta que entra en el río (dibujo aproximado, no un plano) */
function colAirePueblo(cx, cz) { const L = []; for (let i = -3; i <= 3; i++) for (let j = -5; j <= 5; j++) { if (rs() < .42 || hyp(i * 1.4, j) > 5.6) continue; L.push([cx + i * 22 + rsa(-5, 5), rsa(0, 2), cz + j * 22 + rsa(-5, 5)]); } for (let i = 0; i < 16; i++) L.push([cx + 140 - i * 17, 1, cz + 6 + rsa(-2, 2)]); for (let i = 0; i < 9; i++) L.push([cx - 80 - i * 9, 0, cz + i * 6 + rsa(-3, 3)]); return L; }
function* colCaida() {
  mapaCampoCol(0); clima({ niebla: .2, v: 3 }, 0); const X0 = 74, Z0 = 176, X1 = 58, Z1 = 126, T_ = JUEGO.rapido ? 3 : 24, H0 = 150; ESQ = {}; const st = { t: 0 }, fis = parOn() ? {} : null, g = fis ? new T.Group() : colAireTela(modelo('v_paraca')); /* fis: la tela con física de 95zzzz */ MUN.g.add(g); g.traverse((m) => { m.frustumCulled = false; }); g.visible = false; g.rotation.order = 'XZY';
  ponerJug(X0, Z0, .3, 'lancha', 0); JUG.pit = -.35; JUG.desarmado = 1; UI.modo(); const Y1 = MUN.alt(X1, Z1);
  /* los que salieron antes van más abajo y adelante; las campanas se abren una tras otra */ const otros = [[-6, -34, 118, 1.2], [-34, -46, 100, 2.6], [14, -74, 86, 4], [-58, -8, 128, .4]].map(([a, b, h, abre]) => colPara('arg', X0 + a, Z0 + b, h, { v: 3.4, dx: -.9, dz: -1.3, abre: JUEGO.rapido ? 0 : abre }));
  avaVuelo([[X0 + 40, 176, Z0 + 60], [X0 - 40, 180, Z0 - 60], [X0 - 260, 190, Z0 - 420], [X0 - 600, 200, Z0 - 900]], { tipo: 'junkers', bando: null, v: 52, ruido: 1.4 }); SON.ambiente({ viento: .5 });
  /* suelo y luces que ubican: Colonia al oeste sobre el río, la estancia y el puesto */ const G = new T.Group(); MUN.g.add(G); semilla(1938);
  { colQaSuelo(G); /* 95zzz: suelo y río sin cantos rectos */
    const c = colAirePuntos(colAirePueblo(-345, -20), 0xffb460, 9); c.position.y = 3; G.add(c); G.add(colAirePuntos(Array.from({ length: 34 }, (_, i) => [-520 - rs() * 200, -5, -170 + i * 9 + rsa(-8, 8)]), 0x50688c, 7)); const e = CAMC.est, pu = CAMC.puesto; G.add(colAirePuntos([[e[0], MUN.alt(e[0], e[1]) + 3, e[1] + 6], [e[0] + 3, MUN.alt(e[0], e[1]) + 2, e[1]]], 0xffc070, 6)); G.add(colAirePuntos([[pu[0] - 7, MUN.alt(pu[0], pu[1]) + 3, pu[1] + 1]], 0xffc070, 5)); }
  const faro = colAireBrillo(0xfff0c8, 18, -196, 30, 66, G); const niebla0 = ESC.fog ? ESC.fog.far : 0;
  /* balanceo: péndulo de cinco metros; lo empujan la palanca y el dedo que mira */ const pen = { x: 0, z: 0, vx: .1, vz: 0, yaw: JUG.yaw }; let abierto = 0, dur = 0; const desl = { x: 0, z: 0, vx: 0, vz: 0 };
  JUG.ancla = (j, c) => {
    const dt = cl(st.t - dur, 0, .06); dur = st.t; if (ESC.fog) ESC.fog.far = 620; const k = cl(st.t / T_, 0, 1), libre = JUEGO.rapido ? 0 : 1.15, x = lerp(X0, X1, k), z = lerp(Z0, Z1, k), ap = st.t - libre;
    /* caída libre hasta el tirón */ let y = lerp(Y1 + H0, Y1 + 1.4, k) + (libre ? 9 * (1 - tramo(st.t, 0, libre + .9)) : 0); if (fis && libre) y = Y1 + 1.4 + (fis.y || (fis.y = parPerfil(H0 + 7.6, T_, libre)))(st.t);
    if (!abierto && ap >= 0) { abierto = 1; g.visible = true; gmGesto('tirantes', { mientras: () => JUG.ancla }); /* 36g */ SON.ui('caida', .7); SON.ui('equipo', .9); FX.temb = .9; pen.vx += .25; pen.vz += .5; }
    if (fis && abierto && !fis.p) { const p = fis.p = parNuevo(x, y - .17, z, j.yaw + PI, libre ? 0 : 1); p.mio = 1; p.kp = .6; p.vi = [(X1 - X0) / T_ + .5, 0, (Z1 - Z0) / T_ + .3]; for (let i = 0; i < p.V.length; i += 3) { p.V[i + 1] = libre ? -5 : -5; if (libre) p.X[i + 1] += 1.6; } MUN.g.add(p.g); }
    const tiron = ap > 0 && ap < 1.1 ? Math.sin(ap / 1.1 * PI) * Math.exp(-ap * 1.6) : 0; if (!fis) y += tiron * 1.3;
    const fx = -Math.sin(j.yaw), fz = -Math.cos(j.yaw), rx = -fz, rz = fx, giro = dt ? cl(angD(pen.yaw, j.yaw) / dt, -3, 3) : 0; pen.yaw = j.yaw; const em = abierto ? 1 : 0, ex = em * (rx * (j.mx || 0) + fx * (j.my || 0)) * .5 - rx * giro * .16 + Math.sin(st.t * .53) * .05, ez = em * (rz * (j.mx || 0) + fz * (j.my || 0)) * .5 - rz * giro * .16 + Math.cos(st.t * .41) * .05;
    pen.vx += (-pen.x * 1.96 - pen.vx * .5 + ex) * dt; pen.vz += (-pen.z * 1.96 - pen.vz * .5 + ez) * dt; pen.x = cl(pen.x + pen.vx * dt, -.34, .34); pen.z = cl(pen.z + pen.vz * dt, -.34, .34);
    /* al tirar de las cintas la campana se inclina y se desliza para ese lado; antes de tocar vuelve a su lugar */ if (fis) { const u = em * (1 - tramo(k, .55, .8)), a = rx * (j.mx || 0) + fx * (j.my || 0), b = rz * (j.mx || 0) + fz * (j.my || 0); desl.vx += (a * 2.2 * u - desl.vx) * dt * .8; desl.vz += (b * 2.2 * u - desl.vz) * dt * .8; desl.x += desl.vx * dt - desl.x * dt * 1.1 * tramo(k, .6, .85); desl.z += desl.vz * dt - desl.z * dt * 1.1 * tramo(k, .6, .85); }
    const quieta = 1 - tramo(k, .9, 1), ox = (pen.x * (fis ? 7 : 5) + desl.x) * quieta, oz = (pen.z * (fis ? 7 : 5) + desl.z) * quieta, lado = (pen.x * rx + pen.z * rz) * quieta, ade = (pen.x * fx + pen.z * fz) * quieta;
    /* al llegar se juntan las piernas y se flexionan */ const flex = tramo(y - Y1, 2.6, 1.4) * .45;
    c.position.set(x + ox, y - flex, z + oz); c.rotation.z += lado * .5; c.rotation.x += -ade * .25 - tiron * .35 + (libre ? -.35 * (1 - tramo(st.t, libre - .1, libre + .5)) : 0);
    g.position.set(x + ox, y - .15 - flex * .3, z + oz); g.rotation.set(pen.z * quieta, .3, -pen.x * quieta); if (fis) { const p = fis.p; if (p && dt) { const ye = fis.yaw === undefined ? fis.yaw = j.yaw + PI : fis.yaw, m = 1 - Math.exp(-dt * 5), my = j.my || 0, mx = j.mx || 0; /* la cinta de cada mano */ p.tir[0] += (cl(Math.max(mx, 0) + Math.max(my, 0) * .5, 0, 1) - p.tir[0]) * m; p.tir[1] += (cl(Math.max(-mx, 0) + Math.max(my, 0) * .5, 0, 1) - p.tir[1]) * m; JUG.tira = p.tir; p.g.position.set(c.position.x, c.position.y - .17, c.position.z); parHombros(p, c.position.x, c.position.y - .17, c.position.z, ye); if (k > .93) p.piso = MUN.alt; parCuadro(p, dt); } } else if (abierto) colAireAbre(g, ap, st.t, 0);
    faro.scale.setScalar(8 + 22 * Math.pow(Math.max(0, Math.sin(st.t * 1.6)), 8)); j.x = x + ox; j.z = z + oz; j.y = y - 1.5;
  }; yield* fundido(0, .5, ''); UI.aviso('Mirá alrededor', 'El destello es el faro de Colonia. Abajo, a la izquierda, hay una estancia con luz', 6);
  const yo = CINE.esc = {}; CINE.salta = 0; CINE.boton(1); /* la caída también se salta */ for (; st.t < T_ && !CINE.salta; st.t += CUADRO_DT) { yield 0; }
  SON.ui('caida', .9); FX.temb = .9;
  if (!CINE.salta && !JUEGO.rapido) { /* toca, flexiona y rueda sobre el costado; la tela se vuelca detrás */ COLAI.tt = 0; SON.en('caida_pasto', X1, Y1, Z1, 1, .05); SON.ui('suspiro', .7); JUG.ancla = (j, c) => { const u = cl(COLAI.tt / 1.5, 0, 1), baja = Math.sin(cl(u / .75, 0, 1) * PI), rueda = ida(u, .05, .38, .5, .95); c.position.set(X1 - rueda * .45, Y1 + 1.4 - baja * .85, Z1 - rueda * .3); c.rotation.z += rueda * .85; c.rotation.x += -baja * .3; g.rotation.order = 'YXZ'; g.rotation.set(tramo(u, .1, 1) * 1.35, .7, 0); g.position.set(X1 + .3, Y1 + lerp(1.25, .3, u), Z1 + 1); g.scale.set(1 - u * .15, 1 - u * .15, 1 - u * .8); if (fis && fis.p) { const p = fis.p, dt = cl(COLAI.tt - (fis.tt || 0), 0, .06); fis.tt = COLAI.tt; p.g.position.set(X1, Y1, Z1); if (dt) parSuelta(p, X1, Z1, dt); } };
    for (; COLAI.tt < 1.35; COLAI.tt += CUADRO_DT) yield 0; }
  if (CINE.esc === yo) CINE.esc = null; CINE.salta = 0; CINE.boton(0); yield* fundido(1, .12, ''); JUG.ancla = null; if (ESC.fog) ESC.fog.far = niebla0; MUN.g.remove(G); for (const q of otros) if (q.e) { quitarEnt(q.e); q.g.visible = false; q.ok = 3; } g.visible = false; if (fis && fis.p) { MUN.g.remove(fis.p.g); liberar(fis.p.g); } JUG.tira = null;
}

/* ---------------------------------------------------------------- animales: perros que avisan antes de ladrar, un caballo, teros y una lechuza */
const colAireAgach = () => JUG.ag > .5;
/* hasta dónde lo nota un animal, según cómo se mueve */
const colAireNota = () => { const v = hyp(JUG.vx, JUG.vz); return colAireAgach() ? (v > .3 ? 4.5 : 3) : v > 4.2 ? 13 : v > .4 ? 8.5 : 5.5; };
function colAirePerro(x, z, o) {
  o = Object.assign({ yaw: 0, sordo: 0, manso: null }, o); if (!ORI.on.k_perro) return; const q = animal('k_perro', tramoClip('k_perro', 'q'), .9), w = animal('k_perro', tramoClip('k_perro', 'a'), .9); for (const m of [q, w]) { m.traverse((c) => { if (c.isMesh) c.castShadow = true; }); MUN.g.add(m); } w.visible = false;
  const p = { tipo: 'perro', x, z, hx: x, hz: z, yaw: o.yaw, m: 0, est: 0, t: 0, avisos: 0, ladro: 0, manso: 0 }; COLAI.animales.push(p); if (q.mix) q.mix.timeScale = .7;
  MUN.anim.push((t, dt) => {
    const d = hyp(JUG.x - p.x, JUG.z - p.z), R_ = colAireNota() * (o.sordo ? .25 : 1), voz = (n, v) => SON.en(n, p.x, suelo(p.x, p.z) + .5, p.z, v, .08); if (o.manso && o.manso()) p.manso = 1;
    const nota = JUG.st === 'pie' && !p.manso && d < R_; let anda = 0, salta = 0; if (!o.sordo && !p.manso) p.m = cl(p.m + (nota ? dt * (d < R_ * .45 ? 1.6 : 1) : -dt * .6), 0, 4);
    if (p.est === 0 && p.m > .35) { p.est = 1; p.t = 0; p.avisos++; voz('a_grune', .9); if (p.avisos === 1) UI.aviso('Un perro', 'Te oyó y todavía no ladra: agachate o alejate', 4.5); }
    else if (p.est === 1) { if ((p.t += dt) > 1.6) { p.t = 0; if (nota) voz('a_grune', .9); } if (p.m >= 3.2) { p.est = 2; p.t = 0; p.lt = 0; p.ladro++; } else if (p.m <= 0) p.est = 0; }
    else if (p.est === 2) { p.t += dt; if ((p.lt = (p.lt || 0) - dt) <= 0) { p.lt = ra(.55, 1); voz(elige(['a_perro1', 'a_perro4']), 1.2); vigRuido(p.x, p.z, o.r || 30); } salta = Math.max(0, Math.sin(t * 11)) * .05; anda = d > 3 && hyp(p.x - p.hx, p.z - p.hz) < 1.6 ? .8 : 0; if (p.t > 5) { p.est = 3; p.t = 0; p.m = 0; } }
    else if (p.est === 3) { anda = hyp(p.x - p.hx, p.z - p.hz) > .15 ? .7 : 0; if ((p.t += dt) > 16) p.est = 0; }
    const mira = p.est === 3 && anda ? [p.hx, p.hz] : p.est === 1 || p.est === 2 || o.sordo && d < R_ ? [JUG.x, JUG.z] : null; if (mira) p.yaw += cl(angD(p.yaw, Math.atan2(mira[0] - p.x, mira[1] - p.z)), -dt * 5, dt * 5);
    if (anda) { p.x += Math.sin(p.yaw) * anda * dt; p.z += Math.cos(p.yaw) * anda * dt; }
    const cerca_ = hyp(p.x - CAM.position.x, p.z - CAM.position.z) < 70, y = suelo(p.x, p.z, 9) + salta; q.visible = cerca_ && !anda; w.visible = cerca_ && !!anda; for (const m of [q, w]) { m.position.set(p.x, y, p.z); m.rotation.y = p.yaw; } });
  return p;
}
function colAireCaballo(x, z, yaw) {
  if (!(ORI.on.k_caballo && ORI.f.caballo)) return; const h = mula(x, z, yaw, { pelo: [.6, .48, .4] }); daVoz('k_caballo', h.g); const c = { tipo: 'caballo', x, z, sus: 0, cd: 0 }; COLAI.animales.push(c);
  MUN.anim.push((t, dt) => { if (!dt) return; const d = hyp(JUG.x - h.x, JUG.z - h.z); h.g.visible = h.som.visible = hyp(h.x - CAM.position.x, h.z - CAM.position.z) < 90; if (!h.g.visible) return; c.cd -= dt;
    if (d < 7 && JUG.st === 'pie' && !colAireAgach()) h.yaw += cl(angD(h.yaw, Math.atan2(JUG.x - h.x, JUG.z - h.z)), -dt * .7, dt * .7);
    if (c.cd <= 0 && JUG.st === 'pie' && d < 9 && hyp(JUG.vx, JUG.vz) > 4.2) { c.cd = 14; c.sus = 1; SON.en('a_caballo' + (1 + (R() * 3 | 0)), h.x, h.y + 1.6, h.z, 1, .08); vigRuido(h.x, h.z, 18); }
    pasoMula(h, dt); if (c.sus > 0) { c.sus -= dt / 1.3; const k = Math.sin(cl(1 - c.sus, 0, 1) * PI); h.g.rotation.x -= .35 * k; h.g.position.y += .25 * k; } });
}
/* ave de piso o de poste: cuerpo, cabeza y dos alas que baten al volar */
function colAireAve(x, z, o) {
  const g = new T.Group(), y0 = suelo(x, z) + (o.alto || 0), lech = o.lech, E = COLAI.bola || (COLAI.bola = new T.SphereGeometry(.5, 10, 7)), C = COLAI.cono || (COLAI.cono = new T.ConeGeometry(.5, 1, 7)), P = [], e = (geo, c, x, y, z, sx, sy, sz, rx, rz) => P.push([geo, c, x, y, z, rx || 0, 0, rz || 0, sx, sy, sz]);
  if (lech) { /* lechucita: cuerpo redondo, cabeza ancha, disco claro y ojos amarillos */ e(E, 0x6e5a40, 0, .14, -.01, .15, .22, .14); e(E, 0xb4a284, 0, .12, .035, .11, .16, .08); e(E, 0x75603f, 0, .285, 0, .17, .12, .14); for (const k of [-1, 1]) { e(E, 0xcabb9c, k * .036, .283, .052, .072, .07, .045); e(E, 0xf0c030, k * .034, .288, .073, .03, .03, .016); e(E, 0x141008, k * .034, .288, .081, .014, .016, .008); e(gB, 0x8a785a, k * .03, .015, .01, .014, .06, .014); } e(C, 0x3a3020, 0, .262, .078, .024, .035, .022, PI); e(C, 0x55442c, 0, .06, -.085, .07, .11, .035, -2.3); }
  else { /* tero: patas largas rojizas, pecho negro, panza blanca y copete fino */ e(E, 0x86827a, 0, .215, -.01, .13, .12, .25, -.22); e(E, 0xe0dcd0, 0, .175, 0, .11, .09, .19, -.2); e(E, 0x1c1c20, 0, .21, .075, .1, .11, .09); e(E, 0x9a968c, 0, .29, .105, .075, .072, .085); e(E, 0x1c1c20, 0, .29, .135, .045, .05, .035); e(C, 0xb05848, 0, .282, .17, .018, .055, .018, HP); e(C, 0x222226, 0, .34, .06, .012, .08, .012, -1); e(C, 0x2a2a2e, 0, .2, -.165, .06, .11, .025, -1.85); for (const k of [-.028, .028]) { e(gC6, 0xa85a4c, k, .085, -.005, .011, .17, .011); e(gB, 0xa85a4c, k, .005, .015, .012, .01, .05); } }
  g.add(meshU(P));
  const alas = [-1, 1].map((s) => { const a = new T.Group(); a.position.set(s * .055, .2, 0); const m = meshU([[gB, lech ? 0x6e5c44 : 0x55545a, s * .15, 0, -.02, 0, s * .15, 0, .3, .012, .14], [gB, lech ? 0x4a3c2c : 0x1c1c20, s * .34, 0, -.05, 0, s * .25, 0, .12, .01, .1]]); a.add(m); g.add(a); return a; }); if (lech) g.scale.setScalar(1.25);
  g.position.set(x, y0, z); g.rotation.y = o.yaw || 0; MUN.g.add(g); const b = { tipo: lech ? 'lechuza' : 'tero', x, z, vuela: 0, t: 0, vx: 0, vz: 0, f: R() * 9 }; COLAI.animales.push(b);
  MUN.anim.push((t, dt) => { if (b.vuela === 2) return; const d = hyp(JUG.x - b.x, JUG.z - b.z);
    if (!b.vuela) { g.visible = hyp(x - CAM.position.x, z - CAM.position.z) < 60; if (lech) { if (d < 16) g.rotation.y += cl(angD(g.rotation.y, Math.atan2(JUG.x - x, JUG.z - z)), -dt * 4, dt * 4); } else g.rotation.x = Math.max(0, Math.sin(t * 1.3 + b.f)) ** 8 * .6; /* plegadas contra el cuerpo, hacia atrás */ for (let i = 0; i < 2; i++) { const k = i ? 1 : -1; if (lech) { alas[i].position.x = k * .077; alas[i].rotation.set(0, 0, -k * 1.45); alas[i].scale.set(.36, 1, .8); } else { alas[i].rotation.set(0, k * 1.48, -k * .22); alas[i].scale.set(.52, 1, .7); } }
      if (JUG.st === 'pie' && d < colAireNota() * (lech ? .7 : .95)) { b.vuela = 1; const u = Math.atan2(x - JUG.x, z - JUG.z) + ra(-.5, .5), v = lech ? 4.5 : 6; b.vx = Math.sin(u) * v; b.vz = Math.cos(u) * v; g.rotation.set(0, u, 0); for (const a of alas) { a.scale.setScalar(1); a.rotation.set(0, 0, 0); a.position.x = Math.sign(a.position.x) * .055; } SON.en(lech ? 'a_buho1' : 'a_ave2', x, y0 + .5, z, 1.3, .08); if (!lech) { vigRuido(x, z, 22); b.grita = .5; } } return; }
    b.t += dt; b.x += b.vx * dt; b.z += b.vz * dt; g.position.set(b.x, y0 + Math.min(b.t * 2.6, 7 + b.t * .4), b.z); const bat = Math.sin(t * (lech ? 11 : 15) + b.f) * (lech ? .75 : 1); for (let i = 0; i < 2; i++) alas[i].rotation.z = (i ? 1 : -1) * bat; if (b.grita !== undefined && (b.grita -= dt) < 0) { b.grita = b.t < 3 ? .7 : undefined; SON.en('a_ave2', b.x, g.position.y, b.z, 1, .12); }
    if (b.t > 7) { b.vuela = 2; g.visible = false; } });
}
/* un poste de alambrado para la lechuza */
function colAirePoste(x, z, o) { const y = suelo(x, z), m = meshU([[gC6, 0x5a4a36, 0, .6, 0, 0, 0, 0, .14, 1.2, .14]]); m.position.set(x, y, z); MUN.g.add(m); colAireAve(x, z, Object.assign({ alto: 1.19, lech: 1 }, o)); }
{ const c0 = mapaCampoCol; mapaCampoCol = function (f) { c0(f); if (!colAireActivo()) return; COLAI.animales.length = 0; if (f >= 4) return;
    colAirePoste(33, 68, { yaw: -.4 }); colAireAve(-2, 48, { yaw: 2 }); colAireAve(-.6, 49.4, { yaw: -1 }); colAireCaballo(-58, -4, 1.2);
    /* el guardián de la estancia (el único que ladra de cerca): se calla cuando Anselmo ya habló con uno */ colAirePerro(-25.5, 14.5, { yaw: 1.3, manso: () => !!(ESQ && ESQ.anselmoU) && hyp(JUG.x - ESQ.anselmoU.x, JUG.z - ESQ.anselmoU.z) < 5 });
    /* y el perro sordo de Anselmo, que solo mira si lo pisan */ colAirePerro(-40.4, 11.6, { yaw: .4, sordo: 1 }); };
  const m0 = mapaColonia; mapaColonia = function (...a) { m0(...a); if (!colAireActivo()) return; COLAI.animales.length = 0; colAirePerro(243.4, -157, { yaw: 0, r: 40 }); }; }
