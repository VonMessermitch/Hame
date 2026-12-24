/* AVIACIÓN Y ANIMALES · aviones de 1938 con superficies que se mueven, humo y caída lejos; un vuelo con sentido por capítulo (I, II, IV, V, VII, VIII),
   antiaérea lejana, ataque anunciado con bombas, sombra que cruza la calle; palomas, gaviotas, perros y caballos que se asustan.
   Nada de acá frena un guion: el director solo mira y agrega. Los aviones entran y salen a más de 560 m.
   Matrículas ficticias: Escuadrilla Naval de Exploración 2 (AN-20x) y Grupo de Observación 1 del Uruguay (GO-1x). */
'use strict';
const AVA = { L: [], g: null, T: 0, ev: null, bombas: [], quemas: null, qi: 0, aves: null, sustos: [], mat: {}, tex: {} };
const _avaP = new T.Vector3(), _avaQ = new T.Vector3(), _avaC = new T.Color(), _avaM = new T.Matrix4(), _avaR = new T.Quaternion(), _avaE = new T.Euler(), _avaS = new T.Vector3();

/* ------------------------------------------------------------------ pinturas */
function avaLienzo(k, w, h, f) { if (AVA.tex[k]) return AVA.tex[k]; const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.anisotropy = 2; return AVA.tex[k] = t; }
/* un solo lienzo por avión: mitad izquierda la escarapela, mitad derecha la matrícula */
const avaMarcas = (bando, reg) => avaLienzo('m' + bando + reg, 256, 128, (x) => {
  const d = (r, c) => { x.fillStyle = c; x.beginPath(); x.arc(64, 64, r, 0, 7); x.fill(); };
  if (bando === 'A') { d(62, '#7fb6dc'); d(42, '#eef0ea'); d(21, '#7fb6dc'); } else { d(62, '#eef0ea'); d(52, '#2c4f86'); d(40, '#eef0ea'); x.strokeStyle = '#a8322c'; x.lineWidth = 17; x.beginPath(); x.moveTo(37, 91); x.lineTo(91, 37); x.stroke(); }
  x.fillStyle = '#e6e6da'; x.font = 'bold 40px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(reg, 192, 64); });
/* hélice en marcha: un disco casi transparente con dos estelas, no una paleta quieta */
const avaDisco = () => avaLienzo('disco', 128, 128, (x) => {
  const G = x.createRadialGradient(64, 64, 6, 64, 64, 63); G.addColorStop(0, 'rgba(40,34,28,.5)'); G.addColorStop(.3, 'rgba(70,62,52,.17)'); G.addColorStop(.86, 'rgba(90,82,70,.22)'); G.addColorStop(.92, 'rgba(210,180,110,.3)'); G.addColorStop(1, 'rgba(90,82,70,0)');
  x.fillStyle = G; x.beginPath(); x.arc(64, 64, 63, 0, 7); x.fill(); for (const a of [0, Math.PI]) { x.fillStyle = 'rgba(40,30,20,.24)'; x.beginPath(); x.moveTo(64, 64); x.arc(64, 64, 60, a, a + .42); x.fill(); } });
const avaMat = (k, t, o) => AVA.mat[k] || (AVA.mat[k] = new T.MeshBasicMaterial(Object.assign({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide }, o)));
/* cuadrados de la pintura: [esquinas], mitad del lienzo (0 escarapela, 1 matrícula) */
function avaCuadros(Q) {
  const P = [], U = [], I = []; Q.forEach(([v, m], i) => { for (const p of v) P.push(...p); const a = m * .5, b = a + .5, ya = m ? .25 : 0, yb = m ? .75 : 1; U.push(a, ya, b, ya, b, yb, a, yb); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.propia = 1; g.computeBoundingSphere(); return g;
}
/* medidas tomadas de las mallas: ala (alerones), cola (timones), costado del fuselaje y escarapelas */
const AVA_TIPO = {
  hidro: { col: 0x3c4a48, al: [5, 1.81, .32, 2.1], el: [.39, -5.88, 3.6], ti: [1.05, -6.42, 1.3], ala: { x: 5.2, r: .72, y: () => 1.85, z: 1.25, ab: .14 }, fus: { x: .5, y: .22, z: -2.4 }, disco: 1.3 },
  potez: { col: 0x222c1e, al: [5.2, 3.3, .72, 2.4], el: [2.34, -3.9, 3.2], ti: [2.55, -4.02, 1.1], ala: { x: 5.9, r: .78, y: (z) => 3.4 + .17 * (z - 1), z: 1.85, ab: .17 }, fus: { x: .44, y: 1.55, z: -1.5 }, disco: 1.02 } };
let AVA_N = 0;
/* arma un avión. bando 'A' argentino, 'U' uruguayo, null sin pintura propia (el Potez paraguayo trae la suya) */
function avaNuevo(tipo, bando) {
  const D = AVA_TIPO[tipo], g = new T.Group(); g.rotation.order = 'YXZ'; let helPos;
  if (tipo === 'hidro') { const m = modelo('hidroavion'); m.p.helice.visible = false; helPos = m.p.helice.position; g.add(m); } else { g.add(modelo('k_potez')); helPos = _avaP.fromArray(POTEZ_H); }
  const disco = new T.Mesh(new T.CircleGeometry(D.disco, 20), avaMat('disco', avaDisco())); disco.position.copy(helPos); disco.position.z += .06; disco.geometry.propia = 1; g.add(disco);
  const fino = new T.Group(); g.add(fino); const sup = {}, hoja = (y, z, lista) => { const p = new T.Group(); p.position.set(0, y, z); const m = meshU(lista); m.geometry.propia = 1; p.add(m); fino.add(p); return p; };
  if (CAL.v > 0) { const [ax, ay, az, aw] = D.al; for (const [k, s] of [['ai', 1], ['ad', -1]]) sup[k] = hoja(ay, az, [[gB, D.col, s * ax, 0, -.2, 0, 0, 0, aw, .05, .42]]); const [ey, ez, ew] = D.el; sup.el = hoja(ey, ez, [[gB, D.col, 0, 0, -.22, 0, 0, 0, ew, .05, .44]]); const [ty, tz, th] = D.ti; sup.ti = hoja(ty, tz, [[gB, D.col, 0, 0, -.22, 0, 0, 0, .06, th, .42]]); }
  if (bando) {
    const reg = bando === 'A' ? 'AN-20' + (3 + AVA_N++ % 5) : 'GO-1' + (2 + AVA_N++ % 6), A = D.ala, Q = [];
    for (const s of [-1, 1]) for (const [dy, ] of [[.025], [-A.ab]]) { const x0 = s * A.x - A.r, x1 = s * A.x + A.r, z0 = A.z - A.r, z1 = A.z + A.r; Q.push([[[x0, A.y(z0) + dy, z0], [x1, A.y(z0) + dy, z0], [x1, A.y(z1) + dy, z1], [x0, A.y(z1) + dy, z1]], 0]); }
    const F = D.fus; for (const s of [-1, 1]) { const x = s * F.x, z0 = F.z + s * .85, z1 = F.z - s * .85; /* de afuera se lee de izquierda a derecha */ Q.push([[[x, F.y - .22, z0], [x, F.y - .22, z1], [x, F.y + .22, z1], [x, F.y + .22, z0]], 1]); }
    fino.add(new T.Mesh(avaCuadros(Q), avaMat('m' + bando + reg, avaMarcas(bando, reg))));
  }
  g.p = { helice: disco }; return { g, sup, fino, disco, tipo, bando };
}
/* sombra en el suelo: silueta difusa de biplano */
const avaSombraTex = () => avaLienzo('sombra', 128, 128, (x) => { x.shadowColor = 'rgba(0,0,0,.95)'; x.shadowBlur = 7; x.shadowOffsetX = 200; x.fillStyle = '#000'; x.translate(-200, 0); x.fillRect(8, 66, 112, 20); x.fillRect(59, 12, 10, 100); x.fillRect(42, 14, 44, 11); x.fillRect(55, 80, 18, 34); });

/* ------------------------------------------------------------------ volar */
/* pone un avión en una ruta de puntos [x,y,z]. o: { v, sombra, humo, cae, fin, bando, tipo, alPasar } */
function avaVuelo(pts, o) {
  o = o || {}; const a = avaNuevo(o.tipo || 'hidro', o.bando === undefined ? 'A' : o.bando), c = new T.CatmullRomCurve3(pts.map((p) => V3(p[0], p[1], p[2])), false, 'centripetal'); c.arcLengthDivisions = 60 * pts.length;
  Object.assign(a, { c, L: c.getLength(), s: 0, v: o.v || 46, yaw: null, bank: 0, cab: 0, t: 0, humo: o.humo || 0, cae: o.cae || 0, fin: o.fin, alPasar: o.alPasar, son: 0, ruido: o.ruido || 1, som: null });
  if (o.sombra && CAL.v > 0) { const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-HP), new T.MeshBasicMaterial({ map: avaSombraTex(), transparent: true, depthWrite: false, opacity: .42, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); m.geometry.propia = 1; m.scale.set(17, 1, 15); m.renderOrder = 2; MUN.g.add(m); a.som = m; }
  avaPon(a, 0); MUN.g.add(a.g); AVA.L.push(a); return a;
}
function avaPon(a, dt) {
  const u = cl(a.s / a.L, 0, 1), P = a.g.position; a.c.getPointAt(u, P); a.c.getPointAt(Math.min(1, u + 8 / a.L), _avaQ); let dx = _avaQ.x - P.x, dy = _avaQ.y - P.y, dz = _avaQ.z - P.z; if (dx * dx + dz * dz < .01) return;
  const yaw = Math.atan2(dx, dz), cab = Math.atan2(dy, hyp(dx, dz)), giro = a.yaw === null || !dt ? 0 : angD(a.yaw, yaw) / dt; a.yaw = yaw;
  /* alabeo de viraje coordinado: tg φ = v·ω/g; girar a la izquierda (yaw sube) baja el ala +x */
  const quiere = cl(-Math.atan(a.v * giro / 9.8), -.95, .95), antes = a.bank; a.bank += (quiere - a.bank) * Math.min(1, dt * 2.2); const rola = dt ? (a.bank - antes) / dt : 0, sube = dt ? (cab - a.cab) / dt : 0; a.cab = cab;
  a.g.rotation.set(-cab, yaw, a.bank + Math.sin(a.t * 1.7) * .025 + (a.cae ? Math.sin(a.t * 3.1) * .12 : 0));
  const S = a.sup; if (S.ai) { const al = cl(rola * .9, -.45, .45); S.ai.rotation.x = al; S.ad.rotation.x = -al; S.el.rotation.x = cl(sube * 1.4, -.4, .4); S.ti.rotation.y = cl(giro * 1.6, -.45, .45); }
}
function avaSaca(a) { MUN.g.remove(a.g); liberar(a.g); if (a.som) { MUN.g.remove(a.som); a.som.geometry.dispose(); a.som.material.dispose(); } }
/* le pegaron: humea, pierde altura y se va a caer al agua o al campo, lejos de la zona de juego */
function avaTocar(a, pts) { const p = a.g.position, d = a.yaw || 0, q = [[p.x, p.y, p.z], [p.x + Math.sin(d) * 80, p.y - 4, p.z + Math.cos(d) * 80], ...pts]; a.c = new T.CatmullRomCurve3(q.map((r) => V3(r[0], r[1], r[2])), false, 'centripetal'); a.c.arcLengthDivisions = 300; a.L = a.c.getLength(); a.s = 0; a.humo = a.cae = 1; a.v *= .86; SON.en('exl1', p.x, p.y, p.z, 4, .08); }
function avaPaso(dt) {
  const C = CAM.position;
  for (let i = AVA.L.length - 1; i >= 0; i--) {
    const a = AVA.L[i]; a.t += dt; a.s += a.v * dt; avaPon(a, dt); const P = a.g.position, d = hyp(P.x - C.x, P.y - C.y, P.z - C.z);
    a.disco.rotation.z += dt * 37; a.fino.visible = d < 260;
    /* el motor: una vez cuando se arrima y otra al pasar por encima */ if (a.son === 0 && d < 330) { a.son = 1; SON.en('avion', P.x, P.y, P.z, 5 * a.ruido); } else if (a.son === 1 && d < 110) { a.son = 2; SON.en('avion', P.x, P.y, P.z, 4 * a.ruido); avaSusto(P.x, P.z, 45); }
    if (a.alPasar) a.alPasar(a, dt, d);
    if (a.humo && (a.ht = (a.ht || 0) - dt) < 0) { a.ht = CAL.v > 0 ? .07 : .14; const k = a.cae ? 1.5 : 1; FX.h.pon(P.x - Math.sin(a.yaw) * 2 + ra(-.3, .3), P.y + .4, P.z - Math.cos(a.yaw) * 2 + ra(-.3, .3), ra(-.4, .4), ra(.3, 1), ra(-.4, .4), a.cae ? 3.6 : 2.2, .7 * k, 3.4 * k, a.cae ? 0x26231f : 0x5c5853, .6, .15, .5); if (a.cae && R() < .4) FX.f.pon(P.x, P.y, P.z, 0, 0, 0, .12, .8, 1.6, 0xff9030, .8); }
    if (a.som) { const h = P.y - 4, x = P.x + 4, z = P.z - 3; a.som.visible = d < 170 && h < 80; if (a.som.visible) { a.som.position.set(x, suelo(x, z) + .1, z); a.som.rotation.y = a.yaw; a.som.material.opacity = cl(.62 - h * .005, .18, .48); } }
    if (a.s >= a.L) { if (a.cae) avaChoque(P.x, P.z); if (a.fin) a.fin(); avaSaca(a); AVA.L.splice(i, 1); }
  }
}
/* el choque queda a cientos de metros: fogonazo, columna corta y el estampido que llega tarde */
function avaChoque(x, z) { const agua = MUN.agua && MUN.alt(x, z) < (MUN.nivel || 0), y = agua ? MUN.nivel || 0 : Math.max(0, MUN.alt(x, z)); for (let i = 0; i < 12; i++) FX.h.pon(x + ra(-3, 3), y + ra(0, 3), z + ra(-3, 3), ra(-1, 1), ra(4, 12), ra(-1, 1), ra(3, 6), 4, 13, agua ? 0xc8d4d8 : 0x33302c, .8, agua ? -5 : .5, .7); if (!agua) FX.f.pon(x, y + 3, z, 0, 0, 0, .5, 9, 17, 0xff8820, 1); lateral((function* () { yield 1.4; SON.en('exbarco', x, y, z, 9, .05); })()); }

/* los vuelos sueltos de los guiones (I, y los Potez de otras campañas) usan el mismo avión, pero vienen de lejos */
function avaDePaso(x, z, yaw, h, v, o) {
  const dx = Math.sin(yaw), dz = Math.cos(yaw), C = CAM.position; let k = 250; while (k < 900 && hyp(x - dx * k - C.x, z - dz * k - C.z) < 590) k += 30;
  return avaVuelo([[x - dx * k, h + 25, z - dz * k], [x - dx * 180, h, z - dz * 180], [x, h, z], [x + dx * 200 - dz * 30, h + 14, z + dz * 200 + dx * 30], [x + dx * 820 - dz * 220, h + 55, z + dz * 820 + dx * 220]], Object.assign({ v: Math.max(48, (v || 46) + 6) }, o));
}
avion = function (x, z, yaw, h, v) { avaDePaso(x, z, yaw, h, v, { tipo: 'hidro', bando: 'A' }); };
potez = function (x, z, yaw, h, v) { avaDePaso(x, z, yaw, h, v, { tipo: 'potez', bando: null }); };

/* ------------------------------------------------------------------ antiaérea lejana (de los uruguayos, contra lo argentino) */
function avaAA(puestos) {
  const B = puestos.map((p) => ({ p, t: ra(.5, 2), n: 0, c: 0 })); let pf = 0, son = 0;
  return (dt) => {
    const a = AVA.L.find((q) => q.bando === 'A' && hyp(q.g.position.x, q.g.position.z) < 470 && q.g.position.y > 20); if (!a) return; const P = a.g.position, fx = Math.sin(a.yaw) * a.v, fz = Math.cos(a.yaw) * a.v;
    for (const b of B) { if ((b.t -= dt) > 0) continue; if (b.n <= 0) { b.n = 4 + (R() * 4 | 0); b.t = ra(1.2, 3); continue; } b.n--; b.t = .13; const [x, y, z] = b.p, k = hyp(P.x - x, P.y - y, P.z - z) / 420; trazadora(x, y, z, P.x + fx * k + ra(-9, 9), P.y + ra(-5, 8), P.z + fz * k + ra(-9, 9), 420); if (!b.n && (son -= 1) < 0) { son = 2; SON.en('fusiles', x, y, z, 1.6, .1); SON.en('mg', x, y, z, 1.2, .1); } }
    if ((pf -= dt) < 0) { pf = CAL.v > 0 ? ra(.25, .7) : ra(.7, 1.4); const x = P.x + fx * ra(-.2, .5) + ra(-14, 14), y = P.y + ra(-6, 10), z = P.z + fz * ra(-.2, .5) + ra(-14, 14); FX.f.pon(x, y, z, 0, 0, 0, .09, 1, 2.4, 0xffc070, .9); FX.h.pon(x, y, z, 0, .2, 0, ra(2.5, 4), 1.3, 3.6, 0x35332f, .75, 0, 1.5); if (R() < .4) SON.en(elige(['exl1', 'exl3']), x, y, z, 2.2, .15); }
  };
}

/* ------------------------------------------------------------------ bombas */
function avaQuema(x, z, r) {
  if (!AVA.quemas) { const t = avaLienzo('quema', 64, 64, (c) => { const G = c.createRadialGradient(32, 32, 2, 32, 32, 31); G.addColorStop(0, 'rgba(10,8,6,.9)'); G.addColorStop(.45, 'rgba(24,19,14,.66)'); G.addColorStop(1, 'rgba(40,32,24,0)'); c.fillStyle = G; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 26; i++) { const a = R() * 7, d = ra(12, 27); c.fillStyle = 'rgba(16,13,10,' + ra(.25, .7) + ')'; c.fillRect(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, ra(1, 4), ra(1, 4)); } });
    const I = AVA.quemas = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-HP), avaMat('quema', t, { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, side: T.FrontSide }), 8); I.geometry.propia = 1; I.frustumCulled = false; I.count = 0; I.renderOrder = 2; MUN.g.add(I); }
  const I = AVA.quemas, i = AVA.qi++ % 8; _avaM.compose(_avaS.set(x, suelo(x, z) + .07, z), _avaR.setFromEuler(_avaE.set(0, R() * 6, 0)), _avaP.set(r, 1, r)); I.setMatrixAt(i, _avaM); I.count = Math.min(8, AVA.qi); I.instanceMatrix.needsUpdate = true;
}
/* suelta desde el avión una bomba que cae en (x,z) */
function avaBomba(a, x, z) {
  const P = a.g.position, y = suelo(x, z), h = Math.max(6, P.y - y), Tf = Math.sqrt(2 * h / 9.8), m = meshU([[gC, 0x3a3e34, 0, 0, 0, HP, 0, 0, .34, 1.1, .34], [gK, 0x3a3e34, 0, 0, .72, HP, 0, 0, .34, .36, .34], [gB, 0x2c2f28, 0, 0, -.62, 0, 0, 0, .56, .03, .3], [gB, 0x2c2f28, 0, 0, -.62, 0, 0, 0, .03, .56, .3]]); m.position.copy(P); MUN.g.add(m); m.rotation.order = 'YXZ';
  AVA.bombas.push({ m, x0: P.x, y0: P.y - 1, z0: P.z, x, y, z, T: Tf, t: 0, s: 0 });
}
function avaBombas(dt) {
  for (let i = AVA.bombas.length - 1; i >= 0; i--) {
    const b = AVA.bombas[i]; b.t += dt; const k = Math.min(1, b.t / b.T), yv = b.y0 - (b.y0 - b.y) * k * k; b.m.position.set(lerp(b.x0, b.x, k), yv, lerp(b.z0, b.z, k)); b.m.rotation.set(Math.atan2(2 * (b.y0 - b.y) * k, hyp(b.x - b.x0, b.z - b.z0) || 1), Math.atan2(b.x - b.x0, b.z - b.z0), 0);
    if (!b.s && b.T - b.t < 1.5) { b.s = 1; SON.en('silbN', b.x, b.y + 5, b.z, 2.4, .08); }
    if (k >= 1) { MUN.g.remove(b.m); b.m.geometry.dispose(); AVA.bombas.splice(i, 1); /* solo lastima al jugador que se quedó cerca: ni a los personajes del guion ni a los vehículos */ explota(b.x, b.y, b.z, 7, 70, null, 'A', { solo: '-', at: .001 }); avaQuema(b.x, b.z, ra(4.5, 6)); }
  }
}

/* ------------------------------------------------------------------ palomas: un solo dibujo para toda la bandada (cuerpo, cabeza y dos alas) */
function avaPalomas(sitios, n) {
  const g = new T.OctahedronGeometry(.5, 1), I = new T.InstancedMesh(g, new T.MeshLambertMaterial({ color: 0xffffff }), n * 4), L = []; g.propia = 1; I.frustumCulled = false; I.instanceMatrix.setUsage(T.DynamicDrawUsage); MUN.g.add(I);
  for (let i = 0; i < n; i++) { const s = sitios[i % sitios.length], x = s[0] + ra(-2.2, 2.2), z = s[1] + ra(-2.2, 2.2); L.push({ hx: x, hz: z, x, z, y: suelo(x, z), yaw: R() * 6, f: R() * 9, v: 0, vx: 0, vy: 0, vz: 0, esp: ra(.5, 3), t: 0 }); const c = elige([0x6a6e76, 0x55585f, 0x80828a, 0x6e655c, 0xb8b8b4]); for (let j = 0; j < 4; j++) I.setColorAt(i * 4 + j, _avaC.setHex(j === 1 ? 0x44464e : c)); }
  return (AVA.aves = { I, L, sitios });
}
const avaParte = (k, b, ox, oy, oz, sx, sy, sz, rz) => { const c = Math.cos(b.yaw), s = Math.sin(b.yaw); _avaM.compose(_avaS.set(b.x + ox * c + oz * s, b.y + oy, b.z - ox * s + oz * c), _avaR.setFromEuler(_avaE.set(0, b.yaw, rz || 0, 'YXZ')), _avaQ.set(sx, sy, sz)); AVA.aves.I.setMatrixAt(k, _avaM); };
function avaAves(dt) {
  const A = AVA.aves; if (!A) return; const C = CAM.position; let hay = 0;
  for (let i = 0; i < A.L.length; i++) {
    const b = A.L[i], d = hyp(b.x - C.x, b.z - C.z), k = i * 4;
    if (b.v === 2) { /* se fue: vuelve a bajar solo cuando nadie está cerca de su rincón */ if ((b.t -= dt) < 0 && hyp(b.hx - C.x, b.hz - C.z) > 85) { b.v = 0; b.x = b.hx; b.z = b.hz; b.y = suelo(b.x, b.z); } for (let j = 0; j < 4; j++) avaParte(k + j, b, 0, 0, 0, 0, 0, 0); continue; }
    if (!b.v) { if (d < 4) avaVuela(b, C.x, C.z); else if ((b.esp -= dt) < 0) { b.esp = ra(.4, 2.6); b.yaw += ra(-1.6, 1.6); b.paso = R() < .6 ? ra(.2, .7) : 0; if (hyp(b.x - b.hx, b.z - b.hz) > 2.5) b.yaw = Math.atan2(b.hx - b.x, b.hz - b.z); } if (!b.v && b.paso > 0) { b.paso -= dt; b.x += Math.sin(b.yaw) * .28 * dt; b.z += Math.cos(b.yaw) * .28 * dt; } }
    if (b.v === 1) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy = Math.max(.7, b.vy - 1.6 * dt); b.t += dt; if (b.t > 9 || d > 75) { b.v = 2; b.t = ra(40, 70); } }
    if (d > 80) { for (let j = 0; j < 4; j++) avaParte(k + j, b, 0, 0, 0, 0, 0, 0); continue; } hay = 1;
    const vu = b.v === 1, bat = vu ? Math.sin(RELOJ * 19 + b.f) * .95 : 0, pico = !vu && b.paso <= 0 && Math.sin(RELOJ * 5 + b.f) > .6 ? 1 : 0;
    avaParte(k, b, 0, .13, 0, .14, .14, .3); avaParte(k + 1, b, 0, pico ? .09 : .23, .15, .075, .075, .085);
    for (let j = 0; j < 2; j++) { const s = j ? -1 : 1, w = vu ? .34 : .05, r = vu ? s * bat : -s * 1.25; avaParte(k + 2 + j, b, s * (.06 + Math.cos(r) * w * .42), .16 + (vu ? Math.sin(s * r) * w * .42 : 0), -.02, w, .025, vu ? .15 : .24, r); }
  }
  A.I.visible = !!hay; A.I.instanceMatrix.needsUpdate = true;
}
function avaVuela(b, x, z) { const a = Math.atan2(b.x - x, b.z - z) + ra(-.7, .7), v = ra(4, 7); b.v = 1; b.t = 0; b.yaw = a; b.vx = Math.sin(a) * v; b.vz = Math.cos(a) * v; b.vy = ra(2.6, 4.6); }

/* ------------------------------------------------------------------ el susto: explosiones, tiros y motores bajos */
function avaSusto(x, z, r) {
  if (AVA.aves) for (const b of AVA.aves.L) if (!b.v && hyp(b.x - x, b.z - z) < r) avaVuela(b, x, z);
  /* en combate hay tiros sin parar: se descarta el más viejo, para que una explosión nunca se pierda */ if (r > 30 || !AVA.sustos.some((q) => hyp(q.x - x, q.z - z) < 8)) { if (AVA.sustos.length > 11) AVA.sustos.shift(); AVA.sustos.push({ x, z, r, t: RELOJ }); }
  if (r > 30) for (const h of CAB_) if (h !== JUG.cab && !(h.sus > 0) && RELOJ - (h.susR || -9) > 5 && hyp(h.x - x, h.z - z) < r * .7) { h.sus = h.susT = ra(1.1, 1.7) * (R() < .7 ? 1 : .6); h.susR = RELOJ + ra(-1, 2); }
}
{ const e0 = estallido; estallido = function (x, y, z, r, tipo) { e0(x, y, z, r, tipo); if (y < 40) avaSusto(x, z, 55); }; const t0 = PELEA.tiro; PELEA.tiro = (x, z) => { t0(x, z); avaSusto(x, z, 18); };
  const c0 = pasoCab; pasoCab = function (dt) { c0(dt); for (const h of CAB_) if (h.sus > 0) { h.sus -= dt; const k = Math.sin(cl(1 - h.sus / h.susT, 0, 1) * PI), quieto = Math.abs(h.v) < 1.5, a = quieto ? .46 : .12; h.g.rotation.x -= a * k; h.g.position.y += a * k * .8; if (h.j && !h.j.muerto) { /* la montura se va para atrás al levantarse */ const s = Math.sin(a * k), p = h.j.g.position; p.x -= Math.sin(h.yaw) * s * 1.3; p.z -= Math.cos(h.yaw) * s * 1.3; p.y += a * k * .8 - (1 - Math.cos(a * k)) * 1.4; } } else if (h.sus !== undefined) h.sus = undefined; };
  /* gaviotas: el dibujo y el aleteo son los de siempre; con una explosión la ronda se abre y sube, y vuelve de a poco */
  const g0 = gaviotas; gaviotas = function (n, x, z, y, r) { const i0 = MUN.g.children.length; g0(n, x, z, y, r); const L = MUN.g.children.slice(i0); if (!L.length) return; let s = 0, ult = 0; MUN.anim.push((t, dt) => { for (const q of AVA.sustos) if (q.t > ult && q.r > 30 && hyp(q.x - x, q.z - z) < r + 45) { ult = q.t; s = 1; } if (s <= .01) return; s -= dt * .09; const k = Math.sin(cl(s, 0, 1) * PI * .5) * tramo(1 - s, 0, .2); for (const m of L) { const dx = m.position.x - x, dz = m.position.z - z, d = hyp(dx, dz) || 1; m.position.x += dx / d * k * 16; m.position.z += dz / d * k * 16; m.position.y += k * 9; } }); }; }

/* ------------------------------------------------------------------ perro: va y viene; con tiros cerca o explosiones corre al punto más lejano del ruido y se queda */
perro = function (L) {
  const B = BICHO.k_perro; if (!ORI.on.k_perro) { bicho('k_perro', L[0][0], L[0][1], 1); return; } const g = animal('k_perro', tramoClip('k_perro', 'q')), h = animal('k_perro', tramoClip('k_perro', 'a')); let i = 0, meta = -1, esp = ra(2, 5), x = L[0][0], z = L[0][1], yaw = R() * 6, visto = RELOJ;
  for (const q of [g, h]) { q.traverse((o) => { if (o.isMesh) o.castShadow = true; }); MUN.g.add(q); } const ficha = { n: 'k_perro', g, x, z }; (MUN.bichos = MUN.bichos || []).push(ficha);
  MUN.anim.push((t, dt) => {
    for (const q of AVA.sustos) if (q.t > visto && hyp(q.x - x, q.z - z) < q.r) { visto = q.t; let md = -1; L.forEach((p, k) => { const d = hyp(p[0] - q.x, p[1] - q.z); if (d > md) { md = d; meta = k; } }); esp = 0; }
    const cer = CAM.position.distanceTo(_va.set(x, 0, z)) < 90, huye = meta >= 0, [tx, tz] = L[huye ? meta : (i + 1) % L.length], d = hyp(tx - x, tz - z); let an = 0;
    if (esp > 0) esp -= dt; else if (d < .4) { i = huye ? meta : (i + 1) % L.length; meta = -1; esp = huye ? ra(7, 12) : ra(3, 9); } else { const w = Math.atan2(tx - x, tz - z), e = angD(yaw, w), giro = huye ? 7 : 3; yaw += cl(e, -dt * giro, dt * giro); const v = B.v * (huye ? 3.4 : 1) * cl(1.2 - Math.abs(e), .15, 1); x += Math.sin(yaw) * v * dt; z += Math.cos(yaw) * v * dt; an = 1; }
    if (h.mix) h.mix.timeScale = huye ? 2.1 : 1; g.visible = cer && !an; h.visible = cer && !!an; const y = suelo(x, z, 9); ficha.x = x; ficha.z = z; for (const q of [g, h]) { q.position.set(x, y, z); q.rotation.y = yaw; } });
};
/* el perro de la calle baja con los modelos del capítulo; el hook es sobre traeOri porque la lista se declara más adelante */
const AVA_PERROS = { p3: [[[57, -100], [61, -88], [58, -74], [62, -112]]], p5: [[[-24, -76], [-38, -78], [-34, -93], [-10, -92]]] };
{ const t0 = traeOri; traeOri = function* (id, f) { if (AVA_PERROS[id]) { const L = PIDE[id] || (PIDE[id] = []); for (const q of Array.isArray(L[0]) ? L : [L]) if (!q.includes('k_perro')) q.push('k_perro'); } yield* t0(id, f); }; }

/* ------------------------------------------------------------------ el director: qué vuela y qué anda suelto en cada capítulo. Solo mira; nunca toca el guion */
const AVA_CAP = {
  p1: { aa: [[-42, 19, -96], [58, 19, -108]], ev: [[2, () => avaVuelo([[-430, 80, 730], [-170, 58, 340], [10, 52, 215], [180, 55, 285], [40, 66, 400], [-240, 78, 540], [-640, 95, 640]], { v: 44 })], [34, () => avaVuelo([[520, 90, 640], [160, 62, 300], [-30, 56, 190], [-190, 60, 290], [-60, 72, 430], [260, 85, 560], [620, 100, 620]], { v: 46 })]] },
  p2: { aa: [[-40, 19, -96], [58, 19, -108], [4, 20, -126]], cada: [38, 55], ev: [[6, () => avaRambla(1)], [30, () => avaRonda()]], ciclo: (n) => n % 3 === 1 ? avaRambla(-1, n === 1) : n % 3 === 2 ? avaRonda() : avaRambla(1) },
  p3: { palomas: [[58.5, -116], [59, -66], [2, -62], [-3, -112]] },
  p4: { aa: [[-38, 16, -20], [40, 17, -96]], palomas: [[1, -70], [-3, -26], [2, 24]], ev: [[9, () => avaObservador()], [95, () => avaObservador()]] },
  p5: { aa: [[-36, 16, -120], [32, 17, -34]], palomas: [[1, 66], [-2, 24], [2, -44], [-30, -88]], cada: [55, 80], ev: [[14, () => avaPareja(1)]], ciclo: (n) => avaPareja(n % 2 ? -1 : 1) },
  p7: { aa: [[-62, 18, -168], [76, 19, -90], [-70, 18, -40]], palomas: [[-2, -88], [3, -122], [20, -120]], ev: [[34, () => avaAtaque()]] },
  p8: { palomas: [[2, 46], [-12, 26], [14, 8], [-6, -18]], ev: [[4, () => avaVuelo([[-330, 92, -620], [-110, 84, -230], [110, 90, -20], [400, 105, 230], [820, 125, 430]], { v: 40, humo: 1, ruido: .7 })]] } };
/* a lo largo de la rambla, por encima de los techos. s: sentido; herido: la antiaérea lo alcanza y cae al río */
function avaRambla(s, herido) {
  const a = avaVuelo([[660 * s, 70, -20], [300 * s, 46, -74], [60 * s, 34, -68], [-90 * s, 36, -78], [-260 * s, 48, -46], [-430 * s, 66, 180], [-620 * s, 90, 400]], { v: 50, sombra: 1 });
  if (herido) a.alPasar = (q) => { if (q.s > q.L * .45) { q.alPasar = null; const p = q.g.position, k = Math.sign(p.x) || -s; avaTocar(q, [[p.x + k * 130, 24, 90], [p.x + k * 190, 14, 300], [p.x + k * 220, 0, 640]]); } };
  if (s > 0) avaVuelo([[700, 84, 12], [330, 60, -52], [80, 46, -40], [-80, 48, -52], [-270, 62, -10], [-450, 80, 210], [-650, 100, 420]], { v: 50, ruido: .5 });
}
/* reconocimiento en ocho sobre la flota */
const avaRonda = () => avaVuelo([[-600, 90, 520], [-220, 66, 300], [-40, 62, 190], [90, 62, 300], [190, 66, 230], [60, 70, 150], [-90, 72, 260], [120, 80, 420], [600, 100, 520]], { v: 44 });
const avaPareja = (s) => { avaVuelo([[-650 * s, 82, 60], [-240 * s, 64, 10], [20 * s, 58, -20], [260 * s, 66, -60], [690 * s, 90, -130]], { v: 52, tipo: 'potez', sombra: 1 }); avaVuelo([[-720 * s, 90, 96], [-270 * s, 72, 40], [0, 66, 12], [250 * s, 74, -30], [700 * s, 98, -100]], { v: 52, ruido: .5 }); };
/* avión de observación: dos vueltas sobre la avenida y el fuego que corrige cae delante, nunca encima */
function avaObservador() {
  const Q = [[-90, 100, -720], [-160, 82, -330]]; for (let i = 0; i <= 12; i++) { const a = PI + i * PI / 3; Q.push([Math.sin(a) * 120 - 20, 68, Math.cos(a) * 130 - 20]); } Q.push([-120, 80, 260], [-60, 100, 700]);
  let t = 9, n = 0; avaVuelo(Q, { v: 40, tipo: 'potez', sombra: 1, alPasar: (a, dt) => { if (a.s < 420 || n >= 4 || (t -= dt) > 0 || JUG.st === 'cine') return; t = ra(8, 12); n++; if (n === 1) UI.aviso('Avión de observación', 'Está corrigiendo la artillería', 3.5); const z0 = cl(JUG.z + (R() < .5 ? -1 : 1) * ra(38, 62), -150, 88); for (let i = 0; i < 2; i++) { let x = ra(-5, 5), z = z0 + i * 7; if (hyp(x - JUG.x, z - JUG.z) < 30) z += z < JUG.z ? -30 : 30; PROY.push({ t: 2 + i * .7, x, z, r: 7, d: 0, solo: '-' }); } } });
}
/* VII: el cazabombardero entra por la avenida desde el sur. Motor, pito, aviso y sombra antes de la primera bomba; las cuatro caen en fila por delante */
function avaAtaque() {
  const pz = cl(JUG.z, -130, -60); let av = 0, sig = 0, z0 = 0;
  avaVuelo([[14, 105, 660], [8, 68, 340], [3, 40, 150], [0, 31, pz + 55], [0, 30, pz - 10], [-22, 46, pz - 150], [-160, 95, -760]], { v: 46, sombra: 1, ruido: 1.3, alPasar: (a) => {
    const p = a.g.position, d = p.z - JUG.z; if (!av && d < 390) { av = 1; SON.en('silbato', JUG.x + 6, JUG.y + 2, JUG.z - 4, 1.2); SON.ui('avion', .3); UI.aviso('¡Avión por el sur!', 'Salí del medio de la avenida', 4.5); }
    if (a.cae || sig >= 4) return; const Tf = Math.sqrt(2 * Math.max(8, p.y) / 9.8); if (!sig) z0 = cl(JUG.z + 46, -100, 20); const zi = z0 - sig * 9; if (p.z - zi > a.v * Tf) return; let x = [-3.6, 2.8, -1.8, 4][sig], z = zi; if (hyp(x - JUG.x, z - JUG.z) < 15) z = JUG.z + 17; avaBomba(a, x, z); sig++;
    if (sig === 4) lateral((function* () { yield 5; if (AVA.L.includes(a)) { const q = a.g.position; avaTocar(a, [[q.x - 90, 40, q.z - 220], [-260, 22, -520], [-330, 0, -820]]); } })()); } });
}
function avaArma(k) {
  const D = AVA_CAP[k] || {}; AVA.ev = { D, T: 0, i: 0, n: 1, sig: 0, aa: D.aa && avaAA(D.aa) };
  if (D.palomas) avaPalomas(D.palomas, CAL.v > 0 ? D.palomas.length * 5 : D.palomas.length * 2);
  if (AVA_PERROS[k]) for (const L of AVA_PERROS[k]) perro(L);
}
function avaDirector(dt) {
  if (MUN.g !== AVA.g) { AVA.g = MUN.g; AVA.L.length = AVA.bombas.length = AVA.sustos.length = 0; AVA.quemas = AVA.aves = AVA.ev = null; AVA.qi = 0; }
  if (!JUEGO.on) return; const E = AVA.ev;
  if (!E) { if (AVA.listo === MUN.g) { const C = CAPS[JUEGO.cap]; avaArma(C && (C.id || 'p' + JUEGO.cap)); } return; }
  if (JUG.st === 'cine' || JUEGO.muerto) return; E.T += dt; const D = E.D;
  if (D.ev && E.i < D.ev.length && E.T >= D.ev[E.i][0]) { D.ev[E.i++][1](); if (D.cada) E.sig = E.T + ra(...D.cada); }
  else if (D.ciclo && E.i >= D.ev.length && E.T >= E.sig) { E.sig = E.T + ra(...D.cada); if (AVA.L.length < 3) D.ciclo(E.n++); }
  if (E.aa) E.aa(dt);
}
/* el mapa termina en hacerNav: palomas y perros se ponen ahí, antes de que se vea nada, y los vuelos esperan a que termine la cinemática */
{ const n0 = hacerNav; hacerNav = function (p) { const r = n0(p); AVA.listo = MUN.g; return r; }; }
{ const p0 = pasoAvi; pasoAvi = function (dt) { p0(dt); avaDirector(dt); avaPaso(dt); avaBombas(dt); avaAves(dt); if (AVA.sustos.length && RELOJ - AVA.sustos[0].t > 1) AVA.sustos.shift(); }; }
