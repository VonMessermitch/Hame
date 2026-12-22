/* SHADOWS OF 1919 · mundo: mapa, colisión, luz, navegación (YUKA.Graph + AStar), efectos y sonido.
   Reutiliza FORTKIT (edificios, muro, sacos, alambrada, trinchera, bandera) y FLORA (bosque) de recursos/. */
const T = THREE, Y = YUKA, PI = Math.PI;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, hyp = Math.hypot;
const angDif = (a, b) => { let d = (a - b) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };
const TACTIL = matchMedia('(pointer:coarse)').matches;
const escena = new T.Scene(), CIELO = 0x18233a;
escena.background = new T.Color(CIELO); escena.fog = new T.Fog(CIELO, 14, 92);
const cam = new T.PerspectiveCamera(58, innerWidth / innerHeight, .1, 400);
const ren = new T.WebGLRenderer({ antialias: !TACTIL, powerPreference: 'high-performance' });
ren.setPixelRatio(Math.min(devicePixelRatio, TACTIL ? 1.25 : 1.6)); ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.5;
ren.shadowMap.enabled = true; ren.shadowMap.type = TACTIL ? T.PCFShadowMap : T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
document.getElementById('vista').appendChild(ren.domElement);

/* ---- colisión: cajas {x,z,hw,hd,y0,top} ---- */
const cajas = [], arbustos = [], lamparas = [], humo = [];
const M = {};                                             // puntos y objetos con nombre
function caja(x, z, w, d, top, y0) { const c = { x, z, hw: w / 2, hd: d / 2, y0: y0 || 0, top }; cajas.push(c); return c; }
/* primer choque de un segmento con las cajas: fracción 0..1, o 1 si está libre */
function trazo(ax, ay, az, bx, by, bz, ignora) {
  const dx = bx - ax, dy = by - ay, dz = bz - az; let mejor = 1;
  for (let i = 0; i < cajas.length; i++) {
    const c = cajas[i]; if (c === ignora || c.off) continue; let t0 = 0, t1 = mejor, a, b, t;
    if (Math.abs(dx) < 1e-7) { if (Math.abs(ax - c.x) > c.hw) continue; } else { a = (c.x - c.hw - ax) / dx; b = (c.x + c.hw - ax) / dx; if (a > b) { t = a; a = b; b = t; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) continue; }
    if (Math.abs(dz) < 1e-7) { if (Math.abs(az - c.z) > c.hd) continue; } else { a = (c.z - c.hd - az) / dz; b = (c.z + c.hd - az) / dz; if (a > b) { t = a; a = b; b = t; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) continue; }
    if (Math.abs(dy) < 1e-7) { if (ay < c.y0 || ay > c.top) continue; } else { a = (c.y0 - ay) / dy; b = (c.top - ay) / dy; if (a > b) { t = a; a = b; b = t; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) continue; }
    if (t0 < mejor) mejor = t0;
  }
  return mejor;
}
const libre = (a, b) => trazo(a.x, a.y, a.z, b.x, b.y, b.z) >= 1;
function empujar(p, r, alto) {
  for (let n = 0; n < 2; n++) for (const c of cajas) {
    if (c.off || c.top < .45 || c.y0 > alto) continue;
    const dx = p.x - c.x, dz = p.z - c.z; if (Math.abs(dx) > c.hw + r || Math.abs(dz) > c.hd + r) continue;
    const qx = clamp(dx, -c.hw, c.hw), qz = clamp(dz, -c.hd, c.hd), ex = dx - qx, ez = dz - qz, d = hyp(ex, ez);
    if (d > r) continue;
    if (d > 1e-5) { p.x += ex / d * (r - d); p.z += ez / d * (r - d); }
    else if (c.hw - Math.abs(dx) < c.hd - Math.abs(dz)) p.x = c.x + Math.sign(dx || 1) * (c.hw + r); else p.z = c.z + Math.sign(dz || 1) * (c.hd + r);
  }
  p.x = clamp(p.x, -57, 57); p.z = clamp(p.z, -43, 60);
}
/* techo sobre un punto (oscuridad interior) */
const bajoTecho = p => cajas.some(c => c.y0 > 2 && Math.abs(p.x - c.x) < c.hw && Math.abs(p.z - c.z) < c.hd);

/* ---- luz ---- */
escena.add(new T.HemisphereLight(0x7f98d4, 0x2c3346, .5));
/* la luna Ámbar está al noroeste: los muros dan sombra hacia el sur, y esa sombra es la misma que consulta nivelLuz */
const DL = new T.Vector3(-35, 46, -40).normalize(), luna = new T.DirectionalLight(0xc6d2f4, 1.05); escena.add(luna, luna.target); luna.castShadow = true; const TS = TACTIL ? 1024 : 2048, RS = TACTIL ? 20 : 30;
luna.shadow.mapSize.set(TS, TS); Object.assign(luna.shadow.camera, { left: -RS, right: RS, top: RS, bottom: -RS, near: 1, far: 110 }); luna.shadow.bias = -.0008; luna.shadow.normalBias = .05;
let nSom = 0; function tickSombras(x, z) { if (nSom++ % (TACTIL ? 3 : 1)) return; const p = 2 * RS / TS * 8; x = Math.round(x / p) * p; z = Math.round(z / p) * p; luna.target.position.set(x, 0, z); luna.position.set(x + DL.x * 55, DL.y * 55, z + DL.z * 55); ren.shadowMap.needsUpdate = true; }
const copas = [];                                           // copas de los árboles, para la sombra de la luna
function bajoLuna(x, y, z) { if (trazo(x, y, z, x + DL.x * 45, y + DL.y * 45, z + DL.z * 45) < 1) return false; for (const c of copas) for (let h = 2.5; h < 11; h += 1.7) { const r = 2.7 * c.s * (1 - h / (12.5 * c.s)); if (r <= 0) break; const t = (h - y) / DL.y; if (hyp(x + DL.x * t - c.x, z + DL.z * t - c.z) < r) return false; } return true; }
const focoLuz = new T.SpotLight(0xfff0c8, 3.2, 75, .15, .45, 1), focoFin = new T.Object3D(); if (!TACTIL) { focoLuz.castShadow = true; focoLuz.shadow.mapSize.set(1024, 1024); focoLuz.shadow.camera.near = 2; focoLuz.shadow.bias = -.0006; } escena.add(focoLuz, focoFin); focoLuz.target = focoFin;
const foco = { on: true, x: 0, z: 30, r: 4.2, ox: 9, oy: 8.4, oz: 15, caza: null };
let energia = true;
function nivelLuz(p, alto) {
  let l = .05; nivelLuz.f = 'En sombra'; if (bajoLuna(p.x, alto, p.z)) { l = .34; nivelLuz.f = 'A la luz de la luna'; }
  if (bengala.t > 0 && trazo(bengala.x, bengala.y, bengala.z, p.x, alto, p.z) >= 1) { l += .6; nivelLuz.f = 'Bajo la bengala'; }
  if (energia) for (const q of lamparas) { const d = hyp(p.x - q.x, p.z - q.z); if (d < q.r && trazo(q.x, q.y, q.z, p.x, alto, p.z) >= 1) { l += (1 - d / q.r) * .75; if (d < q.r * .75) nivelLuz.f = 'Junto a un farol'; } }
  if (foco.on && energia && hyp(p.x - foco.x, p.z - foco.z) < foco.r && trazo(foco.ox, foco.oy, foco.oz, p.x, alto, p.z) >= 1) { l = 1.25; nivelLuz.f = 'En el reflector'; }
  if (M.fuego && hyp(p.x - M.fuego.x, p.z - M.fuego.z) < 16) l += .5;
  return Math.min(l, 1.25);
}

/* ---- construcción del puesto de la Guarnición ---- */
const banderas = [];
(function construir() {
  window.G = { detail: TACTIL ? 0 : 1 }; FORTKIT.detalle = window.G.detail;
  if (!TACTIL) { const F = FORTKIT.mats(); for (const k of ['conc', 'steel', 'rock', 'snow', 'wood', 'sack']) { const a = F[k]; F[k] = new T.MeshPhongMaterial({ map: a.map, bumpMap: a.map, bumpScale: k === 'steel' ? .015 : .035, vertexColors: true, side: a.side, shininess: k === 'steel' ? 32 : 6, specular: k === 'snow' ? 0x2a3040 : 0x15181d }); } }   // luz por píxel y relieve
  const B = new FORTKIT.Builder({ seed: 1919 }), cb0 = B.cb;
  /* se anota la altura real de cada pieza: el kit rebaja las bajas 0,45 m para el escalón del motor viejo */
  B.cb = function (x, z, w, d, top, y0, o) { const n = this.col.length; cb0.call(this, x, z, w, d, top, y0, o); for (let i = n; i < this.col.length; i++) this.col[i].top = top; return this; };
  const pz = (n, o) => FORTKIT.dibujar(n, B, o);
  const casa = (x, z, w, d, puertas, o) => pz('edificio', Object.assign({ x, z, w, d, th: .5, niveles: [3.5], escalera: false, cerrado: true, contrafuertes: false, mobiliario: false, vent: 'ventanas', parapeto: .5, parapetoSolido: true, puertas: puertas.map(p => ({ lado: p[0], a: p[1], w: 2.4, h: 2.7, nivel: 0 })) }, o));
  /* muro sur con portón, y muro este con el paso de la vía */
  const mu = (x, z, w, d, h) => { B.box('conc', x, h / 2, z, w, h, d, 0x85837d, { tile: 4, pared: true }); B.nieve(x, h, z, w, d); };
  mu(-26, 20, 40, 1.2, 3.4); mu(26, 20, 40, 1.2, 3.4);
  for (const s of [-1, 1]) { B.box('conc', s * 5, 2.4, 20, 2.4, 4.8, 2.4, 0x77756f, { tile: 3, pared: true }); B.nieve(s * 5, 4.8, 20, 2.4, 2.4); for (let x = 10; x < 46; x += 7) B.box('conc', s * x, 1.5, 20.9, 1, 3, .8, 0x77756f, { tile: 3 }); }
  mu(46, 5.5, 1.2, 29, 3.4); mu(46, -29.5, 1.2, 27, 3.4);
  pz('alambrada', { x: 7, y: 3.3, z: 20, L: 38, filas: 1, c: 0, piquetes: false, alto: .8 }); pz('alambrada', { x: -45, y: 3.3, z: 20, L: 38, filas: 1, c: 0, piquetes: false, alto: .8 });
  /* alambrada oeste: queda un hueco por el que sólo se pasa cuerpo a tierra */
  pz('alambrada', { x: -46, z: 20, ry: PI / 2, L: 25, filas: 2, alto: 1.5 }); pz('alambrada', { x: -46, z: -8, ry: PI / 2, L: 35, filas: 2, alto: 1.5 });
  pz('alambrada', { x: -46, z: -5, ry: PI / 2, L: 3, filas: 1, y: .75, c: 0, alto: 1 });
  B.cb(-46, -6.5, 1.2, 3.2, 1.9, .72, { pared: true });
  /* edificios */
  casa(0, -30, 15, 10, [['+z', 3], ['-x', 1]]);                 // comandancia
  casa(-27, 2, 8, 7, [['+x', 0], ['-z', 1]]);                   // telégrafo
  casa(26, 6, 16, 8, [['-z', -4], ['-x', 0]]);                  // cuartel
  casa(-29, -29, 8, 8, [['+x', 1]], { vent: 'aspilleras' });    // calabozo
  casa(-9, 9, 5.5, 5, [['-z', 0]]);                             // cuerpo de guardia / generador
  /* mobiliario */
  const mesa = (x, z, w, d) => { B.box('wood', x, .78, z, w, .1, d, 0x5a4028, { c: 0 }); B.box('wood', x, .38, z, w * .85, .72, d * .7, 0x44301e, { c: 0 }); B.cb(x, z, w, d, .84, 0, {}); };
  mesa(-4, -32.5, 2.6, 1.2); mesa(4.5, -33, 1.6, 1); mesa(-29, 2, 1.2, 2.6);
  B.box('wood', 5.8, 1.1, -30, .6, 2.2, 2.4, 0x4a3420, {}); B.quad('sack', -4, 2, -34.6, 2.4, 1.4, 0xcdbb8c, {});
  B.box('steel', -4, .95, -32.5, .5, .06, .4, 0xe8dcc0, { c: 0 }); 
  B.box('steel', -29, 1.02, 2.4, .5, .4, .5, 0x3a3228, { c: 0 }); B.cyl('steel', -29, .92, 1.5, .12, .14, 0xb08a40, { c: 0 });
  for (let i = 0; i < 4; i++) { B.box('wood', 21 + i * 3.4, .5, 8.7, 1, .5, 2, 0x5a4830, {}); B.box('sack', 21 + i * 3.4, .8, 8.7, .95, .16, 1.9, 0x6a6a5a, { c: 0 }); }
  B.box('steel', -9.6, .7, 10.3, 2, 1.4, 1.1, 0x4a5248, {}); B.cyl('steel', -8.9, 1.9, 10.6, .1, 1.4, 0x33363a, { c: 0 });
  B.box('wood', -31.5, .3, -31.5, 2, .5, .9, 0x4a3a28, {});
  /* postes y línea del telégrafo */
  for (const x of [-27, -39, -53]) { B.cyl('wood', x, 3.4, 6.6, .12, 6.8, 0x4a3626, {}); B.box('wood', x, 6.2, 6.6, .1, .12, 1.5, 0x4a3626, { c: 0 }); }
  for (const z of [6, 7.2]) B.box('steel', -40, 6.3, z, 27, .025, .025, 0x15171a, { c: 0 });
  /* vía y andén */
  B.box('steel', 6, .6, -12, .5, 1.2, 2.2, 0x6a3a2a, {});
  B.box('conc', 24, .2, -8.9, 20, .4, 2.6, 0x77756f, { tile: 3, c: 0 });
  const vagon = (b, x, col) => { b.box('steel', x, .8, -12, 6.6, .3, 2.3, 0x24272b, { c: 0 }); b.box('wood', x, 2.1, -12, 6.4, 2.4, 2.4, col, { tile: 2, c: 0 }); b.box('steel', x, 3.4, -12, 6.8, .2, 2.7, 0x3a3e44, { c: 0 }); for (const s of [-1, 1]) for (const q of [-1.05, 1.05]) for (const e of [-.5, .5]) b.cyl('steel', x + s * 2.1 + e * 1.1, .52, -12 + q, .42, .12, 0x1e2023, { c: 0, rx: PI / 2 }); b.box('steel', x, 1.9, -10.78, 1.7, 2, .08, 0x2e3236, { c: 0 }); };
  vagon(B, 13, 0x4e3a2a); caja(13, -12, 6.6, 2.5, 3.4);
  const V = new FORTKIT.Builder({ seed: 7 }); vagon(V, 28, 0x5a2e24); for (let i = -2; i <= 2; i++) V.box('luz', 28 + i * .5, 2.7, -10.72, .22, .22, .03, 0xd8b040, { c: 0 });
  M.vagon = V.flush(escena).group; M.cajaVagon = caja(28, -12, 6.6, 2.5, 3.4);
  /* torre del reflector */
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('wood', 9 + a * 1.3, 3.6, 15 + b * 1.3, .24, 7.2, .24, 0x4a3626, {});
  B.box('wood', 9, 7.2, 15, 3.4, .2, 3.4, 0x5a4430, { c: 0 }); for (const s of [-1, 1]) { B.box('wood', 9, 7.8, 15 + s * 1.6, 3.4, 1, .1, 0x5a4430, { c: 0 }); B.box('wood', 9 + s * 1.6, 7.8, 15, .1, 1, 3.4, 0x5a4430, { c: 0 }); }
  B.cyl('steel', 9, 8.3, 15, .5, .9, 0x3a3e44, { c: 0 });
  /* coberturas */
  [[0, 11, 5, 0], [-15, -4, 5, PI / 2], [14, -3, 6, 0], [-14, -19, 5, 0], [12, -21, 5, PI / 2], [-36, -14, 4, 0], [35, -3, 5, 0], [-20, 13, 4, 0], [36, -24, 5, 0], [-2, 32, 6, 0], [12, 40, 4, 0]].forEach(s => pz('sacos', { x: s[0], z: s[1], L: s[2], ry: s[3], cursos: 3, nido: false }));
  [[18, -8.8], [19.3, -8.6], [18.6, -7.5], [31, -8.7], [-19, -9], [-20.4, -8.6], [6, 3], [7.4, 3.3], [-6, -18], [21, -24], [22.3, -23.6], [22, -25.2], [35, -31], [-36, 12], [-37.3, 11.5], [40, 14], [38.6, 14.4], [-20, -34], [-18.7, -34.4], [3, -20]].forEach((c, i) => { const h = 1 + (i % 3) * .3; B.box('wood', c[0], h / 2, c[1], 1.15, h, 1.15, [0x5a4630, 0x4c4a34, 0x6a5236][i % 3], { tile: 1.5 }); if (i % 4 === 0) B.box('wood', c[0], h + .35, c[1], .9, .7, .9, 0x54422e, { tile: 1.5 }); });
  pz('frisa', { x: -14, z: 25, n: 3 }); pz('frisa', { x: 8, z: 26, n: 3 }); pz('bandera', { x: 9.5, z: -23.5, tipo: 'cruz' });
  /* acantilado norte y lomas */
  const r = FLORA.rnd(77);
  for (let x = -60; x <= 62; x += 7) B.sph('rock', x, 1 + r() * 2, -50 - r() * 3, 7 + r() * 3, 0x59606c, { tile: 5 });
  for (const [x, z, s] of [[-52, 8, 2], [-54, -20, 3], [-30, 44, 1.6], [20, 34, 1.5], [38, 50, 2.4], [-8, 46, 1.3], [30, 27, 1.2], [-50, 34, 2.2], [52, 30, 3]]) { B.sph('rock', x, s * .3, z, s, 0x666d78, { tile: 3 }); B.nieve(x, s * 1.2, z, s, s); caja(x, z, s * 1.6, s * 1.6, s * 1.2); }
  const res = B.flush(escena); banderas.push(...(res.flags || []));
  for (const c of B.col) cajas.push({ x: c.x, z: c.z, hw: c.hw, hd: c.hd, y0: c.y0 || 0, top: c.top === undefined ? c.h : c.top });
  /* faroles */
  [[-6, 21.8, 26, 1], [16, -.5, 14, 1], [3, -23.6, 14, 1], [-21.5, 2, 12, 1], [24, -8.4, 13, 1], [-23.4, -28, 11, 0], [40, 2, 12, 0]].forEach(([x, z, rad, real], i) => {
    if (i === 0) { rad = 15; } const q = { x, y: 4.2, z, r: rad }; lamparas.push(q);
    const p = new T.Mesh(new T.CylinderGeometry(.06, .08, 4.3, 6), new T.MeshLambertMaterial({ color: 0x22262b })); p.position.set(x, 2.15, z); escena.add(p);
    q.bulbo = new T.Mesh(new T.SphereGeometry(.17, 8, 6), new T.MeshBasicMaterial({ color: 0xffd890 })); q.bulbo.position.set(x, 4.25, z); escena.add(q.bulbo);
    q.halo = new T.Mesh(new T.ConeGeometry(2.6, 4.1, 20, 1, true), new T.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: .055, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.AdditiveBlending })); q.halo.position.set(x, 2.1, z); escena.add(q.halo);
    if (real && !(TACTIL && i > 2)) { q.luz = new T.PointLight(0xffb860, 1.5, rad * 1.25, 1.4); q.luz.position.set(x, 4, z); escena.add(q.luz); }
  });
  /* suelo nevado: huellas y barro donde se pisa */
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const c = cv.getContext('2d'); c.fillStyle = '#aeb8c6'; c.fillRect(0, 0, 1024, 1024);
  const px = v => (v + 80) * 6.4, mancha = (x, z, rad, col) => { const g = c.createRadialGradient(px(x), px(z), 0, px(x), px(z), rad * 6.4); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(px(x - rad), px(z - rad), rad * 12.8, rad * 12.8); };
  for (let i = 0; i < 260; i++) mancha(-44 + r() * 88, -40 + r() * 58, 2 + r() * 6, 'rgba(84,76,66,.17)');
  for (let z = 14; z < 62; z += 1.2) mancha(Math.sin(z * .09) * 3 * (z > 24 ? 1 : 0), z, 3.6, 'rgba(82,72,60,.34)');
  for (let x = 6; x < 60; x += 2) mancha(x, -12, 3.4, 'rgba(60,54,50,.45)');
  for (let i = 0; i < 9000; i++) { c.fillStyle = r() > .5 ? 'rgba(255,255,255,.10)' : 'rgba(40,50,70,.09)'; c.fillRect(r() * 1024, r() * 1024, 1 + r() * 3, 1 + r() * 2); }
  const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; tx.anisotropy = 4;
  const suelo = new T.Mesh(new T.PlaneGeometry(160, 160), new T.MeshPhongMaterial({ map: tx, bumpMap: TACTIL ? null : tx, bumpScale: .12, shininess: 22, specular: 0x222a3a })); suelo.name = 'suelo'; suelo.rotation.x = -PI / 2; escena.add(suelo);
  /* bosque sur y oeste */
  const F = FLORA.bosque({ parcela: 40, D: TACTIL ? 0 : 1 }), arbol = (x, z, id) => { const s = .75 + r() * .45; F.add(id || (r() > .3 ? 'abeto_nevado' : 'pino_silvestre'), x, 0, z, s, r() * 6.28, .8 + r() * .3); caja(x, z, .7, .7, 7); copas.push({ x, z, s }); };
  for (let i = 0, k = 0; i < 125 && k < 900; k++) { const x = -58 + r() * 116, z = 25 + r() * 35; if (Math.abs(x - Math.sin(z * .09) * 3) < 5 || hyp(x + 20, z - 55) < 5 || cajas.some(q => Math.abs(q.x - x) < q.hw + 1.6 && Math.abs(q.z - z) < q.hd + 1.6)) continue; arbol(x, z); i++; }
  for (let i = 0; i < 24; i++) { const z = -40 + r() * 62, x = -49.5 - r() * 8; if (Math.abs(z - 6.6) > 2 && Math.abs(z + 6.5) > 3) arbol(x, z); }
  for (let i = 0; i < 26; i++) F.add('abeto_nevado', (i % 2 ? 1 : -1) * (62 + r() * 10), 0, -45 + r() * 105, 1.2, r() * 6, .8);
  const mata = (x, z, rad) => { arbustos.push({ x, z, r: rad }); for (let i = 0; i < 6; i++) { const a = r() * 6.28, d = r() * rad * .7; F.add(i % 3 ? 'espino' : 'retama', x + Math.cos(a) * d, 0, z + Math.sin(a) * d, .55 + r() * .25, r() * 6, .75 + r() * .3); } };
  [[-20, 48, 2], [-10, 37, 2.2], [-22, 30, 2.4], [9, 31, 2], [20, 25, 2.2], [-43, -6.5, 1.8], [-49, -6.5, 2.2], [-50, 14, 2.4], [-40, 24, 2.4], [-38, -20, 2.2], [-20, -24, 1.9], [-34, 16, 2.2], [15, -37, 2.2], [-13, -36, 2], [40, -20, 2.2], [40, -37, 2], [-38, -37, 2.2], [15, 9, 1.7], [-17, -13, 1.8], [36, 16.5, 1.8]].forEach(a => mata(...a));
  F.build(escena);
  /* cielo: la luna Ámbar y la luna Pálida */
  const lunaM = (x, y, z, rad, col) => { const m = new T.Mesh(new T.CircleGeometry(rad, 32), new T.MeshBasicMaterial({ color: col, fog: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); escena.add(m); };
  lunaM(DL.x * 280, DL.y * 280, DL.z * 280, 14, 0xf0c078); lunaM(60, 150, -230, 8, 0xe4ecff);
  const est = []; for (let i = 0; i < 700; i++) { const a = r() * 6.28, h = .12 + r() * 1.3; est.push(Math.cos(a) * Math.cos(h) * 300, Math.sin(h) * 300, Math.sin(a) * Math.cos(h) * 300); }
  const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.Float32BufferAttribute(est, 3)); escena.add(new T.Points(eg, new T.PointsMaterial({ color: 0xc8d4f0, size: 1.3, sizeAttenuation: false, fog: false })));
})();
const haz = new T.Mesh(new T.ConeGeometry(1, 1, 18, 1, true), new T.MeshBasicMaterial({ color: 0xffeebb, transparent: true, opacity: .07, depthWrite: false, side: T.DoubleSide, fog: false })); haz.geometry.translate(0, -.5, 0); escena.add(haz);
function cortarEnergia() { energia = false; for (const q of lamparas) { q.bulbo.material.color.setHex(0x30343a); q.halo.visible = false; if (q.luz) q.luz.intensity = 0; } focoLuz.intensity = 0; haz.visible = false; }
const abajo = new T.Vector3(0, -1, 0), vA = new T.Vector3(), vB = new T.Vector3();
function tickFoco(t, dt) {
  if (!energia) return; const q = foco.caza, tx = q ? q.x : Math.sin(t * .23) * 25, tz = q ? q.z : 31 + Math.sin(t * .37 + 1) * 8, v = q ? 7 : 5, d = hyp(tx - foco.x, tz - foco.z) || 1, k = Math.min(1, v * dt / d);
  foco.x += (tx - foco.x) * k; foco.z += (tz - foco.z) * k; focoLuz.position.set(foco.ox, foco.oy, foco.oz); focoFin.position.set(foco.x, 0, foco.z);
  haz.position.copy(focoLuz.position); vA.subVectors(focoFin.position, haz.position); const L = vA.length(); haz.quaternion.setFromUnitVectors(abajo, vA.normalize()); haz.scale.set(foco.r, L, foco.r); focoLuz.angle = Math.atan(foco.r / L);
}

/* ---- navegación: rejilla sobre YUKA.Graph, rutas con YUKA.AStar ---- */
const PASO = 1.5, NX = 76, NZ = 68, X0 = -57, Z0 = -42, grafo = new Y.Graph(); grafo.digraph = true;
const celda = new Uint8Array(NX * NZ), idx = (i, j) => j * NX + i, cx = i => X0 + i * PASO, cz = j => Z0 + j * PASO;
(function () {
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = cx(i), z = cz(j); let ok = 1; for (const c of cajas) if (c.top > .45 && c.y0 < 1.7 && Math.abs(x - c.x) < c.hw + .42 && Math.abs(z - c.z) < c.hd + .42) { ok = 0; break; } celda[idx(i, j)] = ok; }
  const cola = [idx(38, 36)], vis = new Uint8Array(NX * NZ); vis[cola[0]] = 1;           // sólo lo alcanzable desde el patio
  while (cola.length) { const n = cola.pop(), i = n % NX, j = n / NX | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, m = idx(u, v); if (u >= 0 && v >= 0 && u < NX && v < NZ && celda[m] && !vis[m]) { vis[m] = 1; cola.push(m); } } }
  for (let n = 0; n < celda.length; n++) { celda[n] = vis[n]; if (vis[n]) grafo.addNode(new Y.NavNode(n, new Y.Vector3(cx(n % NX), 0, cz(n / NX | 0)))); }
  for (let n = 0; n < celda.length; n++) if (celda[n]) { const i = n % NX, j = n / NX | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const u = i + a, v = j + b; if ((!a && !b) || u < 0 || v < 0 || u >= NX || v >= NZ || !celda[idx(u, v)] || (a && b && !(celda[idx(i + a, j)] && celda[idx(i, j + b)]))) continue; grafo.addEdge(new Y.NavEdge(n, idx(u, v), PASO * hyp(a, b))); } }
})();
function nodo(x, z) { const i0 = Math.round((x - X0) / PASO), j0 = Math.round((z - Z0) / PASO); let m = -1, dm = 1e9; for (let r = 0; r < 9 && m < 0; r++) for (let i = i0 - r; i <= i0 + r; i++) for (let j = j0 - r; j <= j0 + r; j++) { if (i < 0 || j < 0 || i >= NX || j >= NZ || !celda[idx(i, j)]) continue; const d = hyp(cx(i) - x, cz(j) - z); if (d < dm) { dm = d; m = idx(i, j); } } return m; }
function pasoLibre(a, b) { const dx = b.x - a.x, dz = b.z - a.z, L = hyp(dx, dz) || 1, nx = -dz / L * .38, nz = dx / L * .38; for (const y of [.6, 1.2]) for (const s of [-1, 1]) if (trazo(a.x + nx * s, y, a.z + nz * s, b.x + nx * s, y, b.z + nz * s) < 1) return false; return true; }
function ruta(a, b) {
  const s = nodo(a.x, a.z), t = nodo(b.x, b.z); if (s < 0 || t < 0) return []; if (s === t) return [{ x: cx(t % NX), z: cz(t / NX | 0) }];
  const A = new Y.AStar(grafo, s, t); A.search(); const p = A.getPath().map(n => ({ x: cx(n % NX), z: cz(n / NX | 0) })), o = []; let i = 0;
  while (i < p.length - 1) { let k = Math.min(p.length - 1, i + 10); while (k > i + 1 && !pasoLibre(p[i], p[k])) k--; o.push(p[k]); i = k; } return o;
}

/* ---- partículas (nieve, humo, chispas) ---- */
const NN = TACTIL ? 350 : 800, nieveG = new T.BufferGeometry(), nieveP = new Float32Array(NN * 3); for (let i = 0; i < NN * 3; i++) nieveP[i] = Math.random() * 30 - 15; nieveG.setAttribute('position', new T.BufferAttribute(nieveP, 3));
const nieve = new T.Points(nieveG, new T.PointsMaterial({ color: 0xdfe8ff, size: .035, transparent: true, opacity: .75 })); nieve.frustumCulled = false; escena.add(nieve);
const chG = new T.SphereGeometry(1, 6, 5), chispas = [];
function chispa(x, y, z, o) { if (chispas.length > 90) return; const m = new T.Mesh(chG, new T.MeshBasicMaterial({ color: o.c, transparent: true, opacity: o.a || 1 })); m.position.set(x, y, z); m.scale.setScalar(o.s); escena.add(m); chispas.push({ m, v: o.v || [0, 0, 0], t: 0, T: o.T || .3, g: o.g || 0, k: o.k || 0, a: o.a || 1 }); }
function tickFx(t, dt) {
  for (let i = 0; i < NN; i++) { nieveP[i * 3 + 1] -= dt * (1 + (i % 5) * .15); nieveP[i * 3] += dt * .5; for (let a = 0; a < 3; a++) { const c = a === 0 ? cam.position.x : a === 1 ? cam.position.y : cam.position.z; let q = nieveP[i * 3 + a] - c; if (q > 15) nieveP[i * 3 + a] -= 30; else if (q < -15) nieveP[i * 3 + a] += 30; if (Math.abs(q) > 45) nieveP[i * 3 + a] = c + Math.random() * 30 - 15; } } nieveG.attributes.position.needsUpdate = true;
  for (let i = chispas.length - 1; i >= 0; i--) { const p = chispas[i]; p.t += dt; if (p.t > p.T) { escena.remove(p.m); p.m.material.dispose(); chispas.splice(i, 1); continue; } p.v[1] -= p.g * dt; p.m.position.x += p.v[0] * dt; p.m.position.y += p.v[1] * dt; p.m.position.z += p.v[2] * dt; p.m.scale.addScalar(p.k * dt); p.m.material.opacity = p.a * (1 - p.t / p.T); }
  if (M.fuego) { M.fuego.luz.intensity = 2 + Math.sin(t * 17) * .5; if (Math.random() < dt * 9) chispa(M.fuego.x + Math.random() * 4 - 2, 1, M.fuego.z + Math.random() * 2 - 1, { c: Math.random() > .5 ? 0xff8a30 : 0x2a2622, s: .4, k: .7, a: .6, T: 1.8, v: [.4, 2.5, 0] }); }
  FORTKIT.flamear(banderas, t, 1); FLORA.tick(t);
}
function volarVagon() {
  M.vagon.visible = false; M.cajaVagon.top = .9; const x = 28, z = -12, luz = new T.PointLight(0xff7a28, 2, 26, 1.5); luz.position.set(x, 2.5, z); escena.add(luz); M.fuego = { x, z, luz };
  const mat = new T.MeshLambertMaterial({ color: 0x1c1816 }); for (let i = 0; i < 16; i++) { const m = new T.Mesh(new T.BoxGeometry(.4 + Math.random() * 1.6, .15, .3 + Math.random()), mat); m.position.set(x + Math.random() * 9 - 4.5, .15 + Math.random() * .6, z + Math.random() * 5 - 2.5); m.rotation.set(Math.random(), Math.random() * 6, Math.random()); escena.add(m); }
}

/* ---- sonido sintetizado: ninguna muestra de terceros ---- */
const Son = { ctx: null, vol: .8,
  abrir() { if (this.ctx) { this.ctx.resume(); return; } try { const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = c.createGain(); this.out.gain.value = this.vol; this.out.connect(c.destination); const n = c.sampleRate * 2, b = this.buf = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const w = c.createBufferSource(); w.buffer = b; w.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = .6; const g = c.createGain(); g.gain.value = .05; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .09; lg.gain.value = 140; l.connect(lg).connect(f.frequency); l.start(); w.connect(f).connect(g).connect(this.out); w.start(); } catch (e) { this.ctx = null; } },
  ruido(v, f, T2, tipo, p) { const c = this.ctx; if (!c || v < .004) return; const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = this.buf; q.type = tipo || 'lowpass'; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(Math.max(40, f * .25), t + T2); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + T2); s.connect(q).connect(g); this.pan(g, p); s.start(t, Math.random()); s.stop(t + T2); },
  tono(v, f, f2, T2, tipo, p, ret) { const c = this.ctx; if (!c || v < .004) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (ret || 0); o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + T2); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + T2); o.connect(g); this.pan(g, p); o.start(t); o.stop(t + T2); },
  pan(g, p) { if (p && this.ctx.createStereoPanner) { const s = this.ctx.createStereoPanner(); vA.set(p.x, 1, p.z).applyMatrix4(cam.matrixWorldInverse); s.pan.value = clamp(vA.x / (vA.length() + 2), -.9, .9); g.connect(s).connect(this.out); } else g.connect(this.out); },
  d(p, a) { return 1 / (1 + Math.pow(hyp(p.x - cam.position.x, p.z - cam.position.z) / a, 2)); },
  paso(p, k) { this.ruido(.11 * k * this.d(p, 7), 900 + Math.random() * 500, .11, 'lowpass', p); },
  tiro(p) { const d = this.d(p, 45); this.ruido(.9 * d, 5200, .16, 'lowpass', p); this.ruido(.5 * d, 900, .9, 'lowpass', p); this.tono(.5 * d, 150, 45, .16, 'sine', p); },
  cerrojo() { for (const r of [0, .18, .4, .52]) setTimeout(() => this.ruido(.13, 4200, .05, 'bandpass'), r * 1000); },
  seco() { this.ruido(.2, 5000, .04, 'highpass'); },
  piedra(p) { this.ruido(.35 * this.d(p, 14), 3200, .07, 'bandpass', p); setTimeout(() => this.ruido(.2 * this.d(p, 14), 2600, .06, 'bandpass', p), 130); },
  golpe(p) { this.ruido(.4, 420, .16, 'lowpass', p); },
  duda(p) { this.tono(.09, 300, 335, .32, 'triangle', p); }, alarma() { this.tono(.17, 196, 185, .9, 'sawtooth'); this.tono(.13, 233, 220, .9, 'sawtooth'); this.tono(.2, 98, 60, 1.1, 'triangle'); },
  gong(n) { for (let i = 0; i < n; i++) { this.tono(.16, 640, 610, .6, 'triangle', { x: -27, z: 2 }, i * .38); this.tono(.08, 1510, 1490, .4, 'sine', { x: -27, z: 2 }, i * .38); } },
  bien() { this.tono(.09, 392, 392, .3, 'triangle'); this.tono(.09, 523, 523, .5, 'triangle', null, .14); }, estalla(p) { const d = Math.max(.45, this.d(p, 60)); this.ruido(1 * d, 2200, 2.6, 'lowpass'); this.ruido(.9 * d, 300, 3.5, 'lowpass'); this.tono(.9 * d, 85, 24, 1.8, 'sine'); } };
