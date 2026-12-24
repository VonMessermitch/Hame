/* ENTORNOS DEL PLATA · lo que hace que los mapas de la campaña no parezcan una maqueta: ventanales y portones, cartelería inventada de 1938, pasto, palmeras y ropa que mueve el viento de CLIMA,
   espuma en la orilla, rambla y balneario, usina y cochera con vida, avenidas con cables y toldos, plaza y fachada del Palacio, horizonte edificado.
   Todo entra fusionado: lo pintado en un solo atlas ('epa'), lo que se mueve en un solo material ('ep_viento') y el resto en los materiales de siempre. Lo que estorba al paso tiene su caja. */
'use strict';
const EPF = { epF: { value: 0 }, epW: { value: new T.Vector2(1, .5) } };
/* ------------------------------------------------------------------ atlas pintado (1024×1024) */
const epU = (x, y, w, h) => [x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024];
const EPA = { ventanal: epU(0, 0, 256, 256), porton: epU(256, 0, 256, 256), persiana: epU(512, 0, 256, 256), tablero: epU(768, 0, 256, 256), af1: epU(0, 256, 256, 256), af2: epU(256, 256, 256, 256), af3: epU(512, 256, 256, 256), af4: epU(768, 256, 256, 256),
  usina: epU(0, 512, 512, 128), cochera: epU(512, 512, 512, 128), banos: epU(0, 640, 512, 128), diarios: epU(512, 640, 512, 128), l1: epU(0, 768, 256, 64), l2: epU(256, 768, 256, 64), l3: epU(512, 768, 256, 64), l4: epU(768, 768, 256, 64), l5: epU(0, 832, 256, 64), palacio: epU(256, 832, 768, 64),
  toldoR: epU(0, 896, 256, 128), toldoV: epU(256, 896, 256, 128), casilla: epU(512, 896, 256, 128), ventana: epU(768, 896, 128, 128), humo: epU(896, 896, 128, 128) };
function epAtlas() {
  if (LIENZO.epa) return; semilla(1938);
  lienzo('epa', 1024, 1024, (x) => {
    const F = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); }, txt = (s, a, b, px, c, mw, f) => { x.fillStyle = c; x.font = (f || 'bold ') + px + 'px Georgia'; x.textAlign = 'center'; x.fillText(s, a, b, mw); }, mugre = (a, b, w, h, n) => { for (let i = 0; i < n; i++) { F(rs() < .6 ? 'rgba(40,30,18,' + (.04 + rs() * .12) + ')' : 'rgba(255,245,220,.06)', a + rs() * w, b + rs() * h, 1 + rs() * 9, 1 + rs() * 16); } };
    /* ventanal de fábrica: hierro y paños chicos, alguno roto */ F('#8f8272', 0, 0, 256, 256); F('#3a3832', 12, 12, 232, 232); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const g = x.createLinearGradient(0, 18 + j * 56, 0, 70 + j * 56), r = rs(); g.addColorStop(0, r < .12 ? '#0c0c0c' : '#8296a0'); g.addColorStop(1, r < .12 ? '#151210' : '#2c3840'); x.fillStyle = g; x.fillRect(18 + i * 56, 18 + j * 56, 52, 52); if (r < .12) { x.fillStyle = '#7a8c94'; x.beginPath(); x.moveTo(18 + i * 56, 18 + j * 56); x.lineTo(48 + i * 56, 18 + j * 56); x.lineTo(24 + i * 56, 50 + j * 56); x.fill(); } } mugre(0, 0, 256, 256, 120);
    /* portón de madera con herrajes */ for (let i = 0; i < 8; i++) { F(['#5c432c', '#664b31', '#533c28'][rs() * 3 | 0], 256 + i * 32, 0, 32, 256); F('rgba(0,0,0,.5)', 256 + i * 32, 0, 2, 256); } for (const b of [24, 120, 216]) { F('#2a2724', 260, b, 248, 12); for (let i = 0; i < 12; i++) F('#8a847a', 268 + i * 21, b + 4, 4, 4); } F('#1c1610', 382, 0, 5, 256); F('#c0a860', 368, 128, 8, 20); F('#c0a860', 394, 128, 8, 20); mugre(256, 0, 256, 256, 160);
    /* cortina metálica */ F('#6d706c', 512, 0, 256, 256); for (let i = 0; i < 256; i += 12) { F('rgba(0,0,0,.35)', 512, i, 256, 4); F('rgba(255,255,255,.16)', 512, i + 4, 256, 3); } F('#4a4c48', 512, 232, 256, 24); mugre(512, 0, 256, 256, 260);
    /* tablero de herramientas */ F('#7c6244', 768, 0, 256, 256); F('#4a3a28', 768, 0, 256, 8); x.strokeStyle = '#2b2a28'; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = 792 + i * 40, l = 60 + rs() * 50; x.lineWidth = 9; x.beginPath(); x.moveTo(a, 36); x.lineTo(a, 36 + l); x.stroke(); x.lineWidth = 6; x.beginPath(); x.arc(a, 34, 11, .5, 5.8); x.stroke(); } x.lineWidth = 7; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(800 + i * 80, 164); x.lineTo(800 + i * 80, 232); x.stroke(); F('#3a3a3a', 780 + i * 80, 154, 40, 20); } x.lineWidth = 3; x.beginPath(); x.arc(990, 200, 26, 0, 7); x.stroke(); mugre(768, 0, 256, 256, 90);
    /* afiches de pared */ const af = (a, fondo, tinta, L, fig) => { F(fondo, a + 14, 262, 228, 244); x.strokeStyle = tinta; x.lineWidth = 5; x.strokeRect(a + 22, 270, 212, 228); fig(a + 128); L.forEach((l, i) => txt(l[0], a + 128, l[1], l[2], tinta, 196)); mugre(a + 14, 262, 228, 244, 90); F('rgba(120,100,70,.55)', a + 14, 262, 40 + rs() * 40, 10); };
    af(0, '#d9c9a0', '#7a241c', [['LA CIUDAD', 312, 34], ['TE NECESITA', 348, 30], ['Anotate en la comisaría', 486, 18]], (c) => { x.fillStyle = '#7a241c'; x.beginPath(); x.arc(c, 396, 24, 0, 7); x.fill(); x.fillRect(c - 36, 418, 72, 50); F('#d9c9a0', c - 40, 390, 80, 6); });
    af(256, '#2f4a5a', '#ead9a8', [['CIRCO', 320, 46], ['HNOS. FERRARA', 352, 24], ['Funciones a las 21 h', 486, 18]], (c) => { x.fillStyle = '#c8553a'; x.beginPath(); x.moveTo(c - 70, 440); x.lineTo(c, 372); x.lineTo(c + 70, 440); x.fill(); F('#ead9a8', c - 52, 440, 104, 26); F('#2f4a5a', c - 12, 444, 24, 22); });
    af(512, '#e6dcc0', '#2c5a34', [['YERBA', 310, 30], ['LA CHARRÚA', 344, 32], ['Sabor que acompaña', 486, 19]], (c) => { x.fillStyle = '#2c5a34'; x.beginPath(); x.ellipse(c, 424, 34, 42, 0, 0, 7); x.fill(); x.strokeStyle = '#b09050'; x.lineWidth = 7; x.beginPath(); x.moveTo(c + 6, 392); x.lineTo(c + 44, 362); x.stroke(); });
    af(768, '#c8bfa8', '#1c1c1c', [['OSCURECIMIENTO', 306, 24], ['Apague las luces', 342, 26], ['al sonar la sirena', 470, 21], ['INTENDENCIA', 492, 15]], (c) => { x.fillStyle = '#1c1c1c'; x.beginPath(); x.arc(c, 400, 36, 0, 7); x.fill(); x.fillStyle = '#c8bfa8'; x.beginPath(); x.arc(c + 16, 390, 32, 0, 7); x.fill(); });
    /* letreros */ const let_ = (a, b, w, h, fondo, tinta, s, px, s2) => { F(fondo, a, b, w, h); x.strokeStyle = tinta; x.lineWidth = 4; x.strokeRect(a + 7, b + 7, w - 14, h - 14); txt(s, a + w / 2, b + (s2 ? h * .48 : h * .5 + px * .34), px, tinta, w - 30); if (s2) txt(s2, a + w / 2, b + h * .8, px * .55, tinta, w - 40); mugre(a, b, w, h, w / 6 | 0); };
    let_(0, 512, 512, 128, '#e2d8bc', '#2a3440', 'USINA TELEFÓNICA', 48, 'DEL CERRITO · 1924'); let_(512, 512, 512, 128, '#274238', '#e8dcb0', 'COCHERA CENTRAL', 46, 'TRANVÍAS DEL ESTE'); let_(0, 640, 512, 128, '#e8e2d0', '#1f5078', 'BAÑOS DE POCITOS', 46, 'CASILLAS · SOMBRILLAS · DUCHAS'); let_(512, 640, 512, 128, '#7a2a22', '#f0e4c4', 'DIARIOS', 58, 'CIGARRILLOS · FÓSFOROS');
    let_(0, 768, 256, 64, '#2e4a3a', '#e8dcb0', 'ALMACÉN EL FAROL', 24); let_(256, 768, 256, 64, '#e6dcc4', '#7a2a22', 'PANADERÍA LA ESPIGA', 22); let_(512, 768, 256, 64, '#1f3450', '#ece4cc', 'FARMACIA DEL PUERTO', 22); let_(768, 768, 256, 64, '#4a2e22', '#f0d890', 'BARBERÍA LUCIANO', 24); let_(0, 832, 256, 64, '#c8b888', '#26221c', 'FERRETERÍA ARTIGAS', 22); let_(256, 832, 768, 64, '#d8cdb4', '#5a4a30', 'PALACIO  ESTÉVEZ', 42);
    /* toldos a rayas y casillas */ for (let i = 0; i < 8; i++) { F(i % 2 ? '#e4dccb' : '#9c3a30', i * 32, 896, 32, 128); F(i % 2 ? '#e4dccb' : '#3f6a52', 256 + i * 32, 896, 32, 128); F(i % 2 ? '#e8e4d8' : '#3a6a92', 512 + i * 32, 896, 32, 128); F('rgba(0,0,0,.3)', 512 + i * 32, 896, 2, 128); } mugre(0, 896, 768, 128, 300);
    /* ventana lejana y hollín */ F('#d8d0c0', 768, 896, 128, 128); F('#3a4248', 800, 920, 64, 88); F('#d8d0c0', 830, 920, 4, 88); { const g = x.createRadialGradient(960, 1010, 4, 960, 980, 66); g.addColorStop(0, '#14100c'); g.addColorStop(1, '#5a5248'); x.fillStyle = g; x.fillRect(896, 896, 128, 128); }
  }, 0);
}
/* ------------------------------------------------------------------ lo que mueve el viento: pasto · palma · hojas · tela (512×256, cada uno un cuarto de ancho) */
function epViento() {
  if (MAT.ep_viento) return; semilla(1939);
  lienzo('ep_viento', 512, 256, (x) => {
    x.clearRect(0, 0, 512, 256); x.lineCap = 'round';
    for (let i = 0; i < 44; i++) { const a = 14 + rs() * 100, h = 90 + rs() * 160, d = (rs() - .5) * 70; x.strokeStyle = ['#c8c488', '#a8b06c', '#d8cc94', '#90985c'][rs() * 4 | 0]; x.lineWidth = 2.5 + rs() * 2.5; x.beginPath(); x.moveTo(a, 256); x.quadraticCurveTo(a + d * .2, 256 - h * .7, a + d, 256 - h); x.stroke(); }
    x.strokeStyle = '#6a7a34'; x.lineWidth = 6; x.beginPath(); x.moveTo(192, 256); x.lineTo(192, 8); x.stroke(); for (let i = 0; i < 26; i++) { const b = 250 - i * 9.4, l = 58 * Math.sin((i + 3) / 31 * PI) + 8; x.strokeStyle = i % 3 ? '#57802f' : '#6d9038'; x.lineWidth = 6.5; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(192, b); x.quadraticCurveTo(192 + k * l * .6, b - 8, 192 + k * l, b - 16 + rs() * 8); x.stroke(); } }
    for (let i = 0; i < 260; i++) { const a = rs() * 6.283, r = Math.sqrt(rs()) * 56; x.fillStyle = ['#5c7a38', '#6e8a40', '#4c6830', '#86974a'][rs() * 4 | 0]; x.beginPath(); x.ellipse(320 + Math.cos(a) * r, 128 + Math.sin(a) * r * 1.9, 9, 5, rs() * 3, 0, 7); x.fill(); }
    x.fillStyle = '#f4f2ea'; x.fillRect(384, 0, 128, 256); for (let i = 0; i < 256; i += 3) { x.fillStyle = 'rgba(70,60,50,' + (rs() * .09).toFixed(3) + ')'; x.fillRect(384, i, 128, 1); } x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(384, 0, 128, 5);
  }, 0);
  const m = MAT.ep_viento = new T.MeshLambertMaterial({ vertexColors: true, map: LIENZO.ep_viento, alphaTest: .5 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, LUZ.U, EPF); s.vertexShader = 'uniform float epF;uniform vec2 epW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float w=uv.x<.75?uv.y*uv.y:1.-uv.y;float g=length(epW),ph=epF*2.1+position.x*.9+position.z*.7;vec2 d=epW/(g+.001);float b=(.025+min(g,12.)*.016)*(1.+.4*sin(ph)+.25*sin(ph*2.7+position.y*2.3))*(uv.x<.75?1.:1.7);transformed.xz+=(d*b+vec2(sin(ph*1.9+position.y*5.),cos(ph*1.6))*.012*(1.+g*.2))*w;transformed.y+=b*b*w*.25;}'); };
}
/* geometría de carta: n×m paños, de dos caras. Las plantas reciben la luz por arriba (si no, del revés quedan negras) */
const EPG = {};
function epCarta(k, nx, ny, arriba) { const q = k + nx + ny + (arriba ? 'u' : ''); if (EPG[q]) return EPG[q]; const P = [], N = [], U = [], I = []; for (let c = 0; c < 2; c++) { const b = P.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { P.push(i / nx - .5, j / ny, 0); N.push(0, arriba ? 1 : 0, arriba ? 0 : c ? -1 : 1); U.push(k + i / nx * .25 * .996 + .0005, j / ny); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i, d = a + nx + 1; if (c) I.push(a, d, a + 1, a + 1, d, d + 1); else I.push(a, a + 1, d, a + 1, d + 1, d); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return EPG[q] = g; }
/* mata de pasto: tres cartas cruzadas */
function epPasto(E, x, y, z, h, col, n) { const a = rs() * 3; n = n || 3; for (let i = 0; i < n; i++) E.forma(epCarta(0, 1, 2, 1), x, y - .04, z, h * 1.25, h * (.8 + rs() * .4), 1, col || 0xe8e0b0, { ry: a + i * PI / n, t: 'ep_viento' }); }
/* tela colgada: arriba está fija y abajo flamea */
function epTela(E, x, y, z, ry, w, h, col) { E.forma(epCarta(.75, 3, 4), x, y - h, z, w, h, 1, col, { ry, t: 'ep_viento' }); }
/* palmera propia: tronco curvo y ocho hojas que se arquean y se mecen; cuesta ~250 triángulos y no suma llamadas */
function epPalma(O, E, x, y, z, h, o) { const dx = rsa(-.5, .5), dz = rsa(-.5, .5), N = 5; for (let i = 0; i < N; i++) { const k = (i + .5) / N, r = .34 - .12 * k; O.forma(gC6, x + dx * k * k, y + h * k, z + dz * k * k, r, h / N + .03, r, i % 2 ? 0x8a6a48 : 0x7a5c3e, { rx: dz * 2 * k / h, rz: -dx * 2 * k / h }); } if (!o || !o.sin) caja(x, z, .34, .34, y, y + h, 0, { tipo: 'madera' }); const X = x + dx, Z = z + dz, Y = y + h; O.forma(gK, X, Y, Z, .6, .7, .6, 0x6a5a30);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI + rs() * .4, l = rsa(2.3, 3.1), up = i % 3 ? .55 : .95, g = epHoja(); E.forma(g, X, Y, Z, 1.35, l * up, l, i % 2 ? 0xffffff : 0xd8e8b8, { ry: a, t: 'ep_viento' }); } }
function epHoja() { if (EPG.hoja) return EPG.hoja; const P = [], N = [], U = [], I = [], n = 5; for (let c = 0; c < 2; c++) { const b = P.length / 3; for (let j = 0; j <= n; j++) { const t = j / n; for (let i = 0; i < 3; i++) { const u = i / 2; P.push((u - .5), Math.sin(t * PI * .78) * .75 - t * t * .25 - (i === 1 ? 0 : .06), t); N.push(0, 1, 0); U.push(.25 + u * .249 + .0004, t); } } for (let j = 0; j < n; j++) for (let i = 0; i < 2; i++) { const a = b + j * 3 + i, d = a + 3; if (c) I.push(a, d, a + 1, a + 1, d, d + 1); else I.push(a, a + 1, d, a + 1, d + 1, d); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return EPG.hoja = g; }
/* plátano de vereda */
function epArbol(O, E, x, y, z, h) { O.forma(gC6, x, y + h * .28, z, .34, h * .56, .34, 0x9a8c70); for (let i = 0; i < 3; i++) { const a = i * 2.1 + rs(); O.forma(gC6, x + Math.cos(a) * .4, y + h * .62, z + Math.sin(a) * .4, .14, h * .3, .14, 0x8a7c62, { rx: Math.sin(a) * .6, rz: -Math.cos(a) * .6 }); } caja(x, z, .34, .34, y, y + h * .6, 0, { cub: 1, tipo: 'madera' }); const n = [6, 9, 12][CAL.v]; for (let i = 0; i < n; i++) { const a = i * 2.4, r = i ? .3 + rs() * 1.2 : 0, s = rsa(1.7, 2.5), ry = rs() * 3, c = elige([0xf0f4c0, 0xc8d890, 0xf8e0a0], rs), X = x + Math.cos(a) * r, Y = y + h * .55 + rs() * h * .28, Z = z + Math.sin(a) * r; for (const q of [0, HP]) E.forma(epCarta(.5, 2, 2, 1), X, Y, Z, s, s, 1, c, { ry: ry + q, t: 'ep_viento' }); } }
/* cuadro pintado del atlas, de frente a ry */
function epQ(E, x, y, z, ry, w, h, uv, col) { const c = Math.cos(ry) * w / 2, s = Math.sin(ry) * w / 2; E.cuadro([x - c, y - h / 2, z + s], [x + c, y - h / 2, z - s], [x + c, y + h / 2, z - s], [x - c, y + h / 2, z + s], uv, col === undefined ? 0xffffff : col, 'epa'); }
/* toldo de lona a rayas sobre una vidriera: (x,z) sobre la pared, ry hacia la calle */
function epToldo(O, E, x, y, z, ry, w, uv) { const s = Math.sin(ry), c = Math.cos(ry), p = 1.15, ax = x - c * w / 2, az = z + s * w / 2, bx = x + c * w / 2, bz = z - s * w / 2; const A = [ax + s * p, y - .42, az + c * p], B = [bx + s * p, y - .42, bz + c * p], C = [bx, y, bz], D = [ax, y, az]; E.cuadro(A, B, C, D, uv, 0xffffff, 'epa'); E.cuadro(B, A, D, C, uv, 0x8a8078, 'epa'); for (let i = 0, n = Math.max(2, Math.round(w / .8)); i < n; i++) { const u = (i + .5) / n; epTela(E, lerp(A[0], B[0], u), y - .42, lerp(A[2], B[2], u), ry, w / n * .96, .26, i % 2 ? 0xd8d0c0 : uv === EPA.toldoR ? 0xa84438 : 0x4a7860); } for (const q of [[ax, az], [bx, bz]]) O.caja(q[0] + s * p / 2, y - .24, q[1] + c * p / 2, .04, .04, p + .05, 0x2c2a28, { ry, rx: .36 }); caja(x + s * p / 2, z + c * p / 2, w, p, y - .44, y, ry, { piso: 0, ray: 0 }); }
/* cable tenso entre dos puntos */
function epCable(O, a, b, g, col) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = hyp(dx, dy, dz); O.caja((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - (g || .025) / 2, (a[2] + b[2]) / 2, g || .025, g || .025, L, col || 0x26231f, { ry: Math.atan2(dx, dz), rx: -Math.asin(dy / L) }); }
/* guirnalda de ropa: cuerda con comba y prendas */
function epRopa(O, E, a, b) { const n = 9, ry = Math.atan2(b[0] - a[0], b[2] - a[2]) + HP; let q = a; for (let i = 1; i <= n; i++) { const u = i / n, p = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * PI) * .35, lerp(a[2], b[2], u)]; epCable(O, q, p, .018, 0x3a342c); if (i < n && rs() < .75) epTela(E, p[0], p[1], p[2], ry, rsa(.45, .95), rsa(.5, 1.05), elige([0xeae6da, 0xc8d4e0, 0xa85a4a, 0xd8c090, 0x6a7a9a, 0xf0ece0], rs)); q = p; } }
/* pabellón uruguayo colgado de un mástil que sale de la pared (ry hacia la calle) */
function epPabellon(O, E, x, y, z, ry) { const s = Math.sin(ry), c = Math.cos(ry); epCable(O, [x, y, z], [x + s * 1.5, y + .2, z + c * 1.5], .05, 0x6a5a40); for (let i = 0; i < 9; i++) { const u = .22 + i * .135; epTela(E, x + s * u, y + u * .133, z + c * u, ry + HP, .136, 1.05, i % 2 ? 0x4a74b8 : 0xf0ece0); } O.forma(gS, x + s * 1.55, y + .22, z + c * 1.55, .12, .12, .12, 0xc8a040); epTela(E, x + s * .36, y - .02, z + c * .36, ry + HP, .24, .24, 0xe0a830); }
/* maceta con planta, pegada a la pared */
function epMaceta(O, E, x, y, z) { O.forma(gC6, x, y + .2, z, .42, .4, .42, 0xa4603c); caja(x, z, .4, .4, y, y + .4, 0, { ray: 0 }); epPasto(E, x, y + .4, z, .42, 0xa8c868); }
/* montoncito de cascotes apoyados en el piso: no pasa de medio metro, se pisa */
function epCascotes(O, x, y, z, r) { for (let i = 0, n = 4 + [2, 6, 10][CAL.v]; i < n; i++) { const a = rs() * 6.283, d = Math.sqrt(rs()) * r, k = 1 - d / r * .6, w = rsa(.14, .42) * k, h = w * rsa(.35, .7); O.caja(x + Math.cos(a) * d, y - .03, z + Math.sin(a) * d, w, h, w * rsa(.6, 1.4), elige([0x9a5a42, 0xb8ac98, 0x8a8478, 0xc4b498], rs), { ry: rs() * 3 }); } }
function epPapeles(O, x0, x1, z0, z1, y, n) { for (let i = 0; i < n * [.4, .7, 1][CAL.v]; i++) O.caja(rsa(x0, x1), y + i % 5 * .001, rsa(z0, z1), rsa(.14, .3), .006, rsa(.2, .36), elige([0xd8d0bc, 0xc8bfa4, 0xe4ddc8, 0xa89c80], rs), { ry: rs() * 3 }); }
/* banco de plaza o de rambla, mirando a ry */
function epBanco(O, x, y, z, ry) { const s = Math.sin(ry), c = Math.cos(ry), B = (u, v, yy, w, h, d, col, rx) => O.caja(x + u * c + v * s, y + yy, z - u * s + v * c, w, h, d, col, { ry, rx }); for (let i = 0; i < 3; i++) B(0, -.14 + i * .14, .43, 1.8, .05, .11, 0x5a7a58); for (let i = 0; i < 2; i++) B(0, -.26 - i * .03, .62 + i * .16, 1.8, .1, .04, 0x5a7a58, -.18); for (const u of [-.78, .78]) { B(u, 0, 0, .08, .44, .46, 0x2c2a28); B(u, -.26, .44, .07, .5, .07, 0x2c2a28); } caja(x - .06 * s, z - .06 * c, 1.82, .55, y, y + .9, ry, { tipo: 'madera' }); }

/* ------------------------------------------------------------------ espuma que sube y baja por la arena: el mismo oleaje del mar, así no se despega */
function epEspuma(z0) {
  const g = new T.PlaneGeometry(280, 10, 70, 10); g.rotateX(-HP); g.translate(0, 0, z0 + 2); g.propia = 1;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: LUZ.U.lzT, h: CIELO.material.uniforms.h, F: { value: new T.Vector2(ESC.fog ? ESC.fog.near : 40, ESC.fog ? ESC.fog.far : 640) } },
    vertexShader: 'uniform float t;varying vec3 w;varying float D,pr;void main(){vec3 p=position;float z0=' + z0.toFixed(1) + ',k=smoothstep(0.,60.,p.z-z0),o=sin(p.x*.09+t*.9)*.35+sin(p.z*.16+t*1.25+p.x*.03)*.45+sin((p.x+p.z)*.31-t*1.7)*.16,m=o*(.15+k*.85),su=p.z>z0?-(p.z-z0)*.055:(z0-p.z)*.05;p.y=max(su,m)+.035;pr=m-su;w=p;D=distance(p,cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: 'precision highp float;varying vec3 w;varying float D,pr;uniform float t;uniform vec3 h;uniform vec2 F;float H(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}' +
      'void main(){float n=N(w.xz*vec2(1.3,2.2)+t*.25)*.6+N(w.xz*4.7-t*.4)*.4;float va=sin(t*.85+N(vec2(w.x*.07,t*.05))*5.)*.9;float z=w.z-' + z0.toFixed(1) + '-va;float l1=1.-smoothstep(.0,.85,abs(z-.2+(n-.5)*.9)),l2=(1.-smoothstep(0.,.5,abs(z-2.4+(n-.5)*1.4)))*.55,l3=(1.-smoothstep(0.,.45,abs(z-4.6+va+(n-.5)*1.8)))*.35;float a=clamp((l1+l2+l3)*smoothstep(.22,.62,n)+(1.-smoothstep(0.,.07,abs(pr)))*.5*n,0.,.92);float borde=smoothstep(-3.,-1.,z)*(1.-smoothstep(5.,6.8,w.z-' + z0.toFixed(1) + '))*(1.-smoothstep(110.,138.,abs(w.x)));a*=borde;if(a<.02)discard;vec3 c=mix(vec3(.93,.92,.88),h,.18);c=mix(c,h,smoothstep(F.x,F.y,D));gl_FragColor=vec4(c,a);}' });
  const e = new T.Mesh(g, m); e.frustumCulled = false; e.renderOrder = 1; e._lz = 1; MUN.g.add(e); return e;
}
/* cierra la obra de lo nuevo: lo que mueve el viento no proyecta sombra (saldría un cartón cuadrado) */
function epCierra(E, liso) { const n = MUN.g.children.length; E.cierra(); for (let i = n; i < MUN.g.children.length; i++) { const m = MUN.g.children[i]; /* ni el viento ni lo pintado pegado a la pared dan sombra: se ahorra una pasada entera */ if (liso || m.material === MAT.ep_viento || m.material === MAT.epa) { m._lz = 1; m.receiveShadow = true; } } }
/* cada mapa que use todo esto lo prepara así; el viento de las telas sale de CLIMA */
function epIni(sec) { epAtlas(); epViento(); MUN.anim.push(() => { EPF.epF.value = CLIMA.fase; EPF.epW.value.set(CLIMA.vx, CLIMA.vz); }); return new Obra(sec || 1000); }

/* ------------------------------------------------------------------ horizonte: la ciudad que sigue más allá del borde, para que no sea cielo liso */
function epHorizonte(E, x0, x1, z0, z1, o) {
  o = o || {}; const n = [30, 48, 64][CAL.v], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rx = (x1 - x0) / 2, rz = (z1 - z0) / 2, P = 2 * (rx + rz) * 2;
  for (let i = 0; i < n; i++) { let u = (i + rs() * .7) / n * P, x, z, ry; if (u < rx * 2) { x = x0 + u; z = z0; ry = 0; } else if ((u -= rx * 2) < rz * 2) { x = x1; z = z0 + u; ry = -HP; } else if ((u -= rz * 2) < rx * 2) { x = x1 - u; z = z1; ry = PI; } else { u -= rx * 2; x = x0; z = z1 - u; ry = HP; } if (o.sin && o.sin(x, z)) continue;
    const off = rsa(0, 26), s = Math.sin(ry), c = Math.cos(ry); x -= s * off; z -= c * off; const w = rsa(10, 22), h = rsa(7, 17) + (rs() < .12 ? rsa(8, 16) : 0), col = elige([0xa89c8c, 0x9c948a, 0xb4a48c, 0x948c84, 0xbcb0a0], rs); E.caja(x, -.5, z, w, h, 9, col, { ry });
    /* cornisa y ventanas del lado que mira al mapa */ E.caja(x, h - .5, z, w + .5, .5, 9.5, 0x8a8278, { ry }); for (let p = 2.2; p < h - 2; p += o.liso ? 1e3 : 3.1) for (let u2 = -w / 2 + 1.7; u2 < w / 2 - 1; u2 += 3.1) { const X = x + c * u2 + s * 4.53, Z = z - s * u2 + c * 4.53; epQ(E, X, p, Z, ry, 1.9, 2.1, EPA.ventana, col); }
    if (rs() < .14) { E.forma(gS, x, h - .5, z, 5, 6, 5, 0x6a7a70); E.caja(x, h + 2.2, z, .3, 3, .3, 0x5a5850); } else if (rs() < .2) E.forma(gC, x + w * .2, h + 1, z, 2.4, 2.6, 2.4, 0x6a6660); }
}

/* ------------------------------------------------------------------ II · rambla y balneario de Pocitos */
const EP_DUNAS = [[-64, -36, 9, 1.15], [-55, -45, 5, .7], [57, -38, 9, 1], [68, -19, 10, 1.25], [-69, -13, 10, 1.3], [-47, -7, 6, .55], [49, -9, 7, .6]];
function epDunas(x, z) { let h = 0; for (const d of EP_DUNAS) { const q = ((x - d[0]) * (x - d[0]) + (z - d[1]) * (z - d[1])) / (d[2] * d[2]); if (q < 1) h += d[3] * (1 - q) * (1 - q); } return h; }
function epRambla(calle) {
  /* la playa ya es lo más caro de la campaña: todo lo menudo va junto y sin sombra propia */ const E = epIni(), O = new Obra(1000), Y = 4.6; semilla(207);
  /* baranda de hierro sobre el parapeto: no frena balas ni cambia por dónde se anda */
  for (const [a, b] of [[-72, -37.8], [-30.2, 30.2], [37.8, 72]]) { O.caja((a + b) / 2, 6.0, -51.25, b - a, .06, .07, 0x2f3a34); O.caja((a + b) / 2, 5.78, -51.25, b - a, .03, .03, 0x2f3a34); for (let x = a + .2; x < b; x += 2.3) O.caja(x, 5.52, -51.25, .07, .56, .07, 0x2f3a34); caja((a + b) / 2, -51.25, b - a, .08, 5.54, 6.06, 0, { ray: 0, piso: 0 }); }
  /* escalones de las bajadas: barandilla en las dos puntas del muro */ for (const x of [-37.6, -30.4, 30.4, 37.6]) { O.caja(x, 4.6, -51, .9, 1.25, 1, 0xd0c8b8, { col: 1, tipo: 'muro' }); O.forma(gK, x, 6.05, -51, .7, .45, .7, 0xc8c0ae); }
  for (let x = -66; x <= 66; x += 11) { if (Math.abs(x) < 9 || Math.abs(Math.abs(x) - 34) < 6) continue; epBanco(O, x + 2.5, Y + .1, -53.7, 0); }
  for (let i = -5; i < 6; i++) { const x = i * 13 - 2.6; if (Math.abs(x) < 9 || Math.abs(Math.abs(x) - 34) < 5) continue; O.caja(x, Y, -53.2, 1.1, .16, 1.1, 0x9a9488, { col: 1 }); epPalma(O, E, x, Y + .15, -53.2, rsa(5.4, 6.8)); }
  /* kiosco de diarios y puesto de helados */
  const kio = (x, z, uv, col) => { O.caja(x, Y, z, 2.6, 2.4, 1.6, col, { col: 1, cub: 1, tipo: 'madera' }); O.caja(x, Y + 2.4, z, 3.1, .12, 2.1, 0x3a4a3c); O.forma(gK, x, Y + 2.95, z, 3.1, .9, 2.2, 0x4a6250); O.caja(x, Y + 1.05, z + .84, 2.3, .08, .28, 0x6a4a2c); epQ(E, x, Y + 2.14, z + .82, 0, 2.4, .5, uv); for (let i = -2; i <= 2; i++) epQ(E, x + i * .44, Y + 1.45, z + .81, 0, .36, .48, i % 2 ? EPA.af2 : EPA.af3); epToldo(O, E, x, Y + 1.98, z + .8, 0, 2.5, EPA.toldoV); };
  kio(-49, -62.6, EPA.diarios, 0x2f5a48); kio(47, -62.8, EPA.diarios, 0x6a3a30);
  /* toldos y letreros de los comercios de enfrente */ for (let x = -62, i = 0; x <= 62; x += 9.5, i++) { if (i % 3 === 2) continue; epToldo(O, E, x, Y + 2.95, -67.1, 0, rsa(2.8, 3.6), i % 2 ? EPA.toldoR : EPA.toldoV); epQ(E, x, Y + 3.3, -67, 0, 3, .66, [EPA.l1, EPA.l2, EPA.l3, EPA.l4, EPA.l5][i % 5]); }
  for (const x of [-57, -18, 13, 40, 58]) epPabellon(O, E, x, Y + 6.6, -67.05, 0);
  for (const x of [-44, 6, 24, 56]) { epQ(E, x, Y + 1.7, -67.03, 0, 1.1, 1.3, [EPA.af1, EPA.af4, EPA.af2, EPA.af3][Math.abs(x) % 4]); }
  /* carros, bolsas, cascotes y papeles en la calle: cobertura arriba, sin cerrar el paso */
  for (const [n, x, z, r] of [['r_carro', -58, -59, .3], ['r_bolsas', 20, -54.4, 0], ['r_carga', 55, -60, 2.2]]) calle.mod(n, x, Y + .05, z, r, 1, { col: 1, cub: 1 });
  for (const [x, z] of [[-27, -66], [16, -66.4], [38, -65.8], [-52, -66.2], [-6, -66.5]]) epCascotes(O, x, Y + .1, z, 1.1); epPapeles(O, -66, 66, -64, -53, Y + .11, 34);
  /* balneario: casillas de baño a rayas al pie del muro, con su pasarela de tablas */
  const casilla = (x, z, col) => { const y = MUN.alt(x, z) - .08; O.caja(x, y, z, 1.7, 2.05, 1.5, col, { col: 1, cub: 1, tipo: 'madera' }); epQ(E, x, y + 1.02, z + .76, 0, 1.68, 2, EPA.casilla, col); for (const k of [-1, 1]) { O.caja(x + k * .46, y + 2.0, z, 1.05, .07, 1.8, 0x7a4a3a, { rz: -k * .5 }); epQ(E, x + k * .86, y + 1.02, z, k * HP, 1.48, 2, EPA.casilla, col); } O.caja(x, y + .02, z + .775, .6, 1.6, .03, 0x4a3426); };
  for (const [a, n] of [[-68, 5], [41, 6]]) for (let i = 0; i < n; i++) casilla(a + i * 2.9, -49.2, elige([0xffffff, 0xf0e0c0, 0xd8e8f0, 0xf0d0c8], rs));
  for (const [x, z] of [[-60.5, -47.4], [50, -47.4]]) { const y = MUN.alt(x, z); O.caja(x, y + 1.9, z, .1, 1, .1, 0x6a5238); O.caja(x, y - .1, z, .12, 2.1, .12, 0x6a5238, { col: 1 }); epQ(E, x, y + 2.55, z + .08, 0, 3.6, .9, EPA.banos); epQ(E, x, y + 2.55, z - .08, PI, 3.6, .9, EPA.banos); }
  for (let x = -68; x < 66; x += 1.5) { if (x > -53 && x < 40) continue; const z = -47.9, y = MUN.alt(x, z); O.caja(x, y - .02, z, 1.36, .07, 1.1, 0x9a7a54, { ry: rsa(-.03, .03) }); }
  /* sombrillas caídas, sillas de lona, red de pescar */
  for (const [x, z, col] of [[-57, -30, 0xa84438], [-44, -18, 0x3a6a92], [52, -24, 0x4a7860], [61, -8, 0xa84438], [-62, -22, 0xd8b050]]) { const y = MUN.alt(x, z); O.forma(gC6, x, y + .9, z, .08, 2.1, .08, 0x8a6a48, { rz: .35 }); O.forma(gK, x - .36, y + 1.92, z, 2.4, .55, 2.4, col, { rz: .35 }); caja(x, z, .16, .16, y, y + 1.6, 0, { tipo: 'madera' }); epTela(E, x - 1.3, y + 1.45, z + .5, HP, .5, .5, col); O.caja(x + 1.1, y + .18, z + .5, .7, .06, .9, col, { rx: -.3, ry: .7 }); O.caja(x + 1.1, y - .03, z + .5, .68, .24, .06, 0x6a5238, { ry: .7 }); }
  /* pasto de médano: en las dunas, al pie del muro y en las puntas */
  const M = [.25, .5, 1][CAL.v]; for (const d of EP_DUNAS) for (let i = 0; i < 28 * M * d[2] / 9; i++) { const a = rs() * 6.283, q = Math.sqrt(rs()) * d[2] * .8, x = d[0] + Math.cos(a) * q, z = d[1] + Math.sin(a) * q; if (z > -1) continue; epPasto(E, x, MUN.alt(x, z), z, rsa(.4, .8), 0, 2); }
  for (let i = 0; i < 120 * M; i++) { const x = rsa(-72, 72), z = rsa(-50.5, -47.5); if (Math.abs(Math.abs(x) - 34) < 4.5) continue; epPasto(E, x, MUN.alt(x, z), z, rsa(.3, .6), 0, 2); }
  for (let i = 0; i < 50 * M; i++) { const x = (rs() < .5 ? -1 : 1) * rsa(38, 72), z = rsa(-46, -4); epPasto(E, x, MUN.alt(x, z), z, rsa(.3, .55), 0, 2); }
  /* algas, conchillas y maderas que dejó la marea */
  for (let i = 0; i < 36 * M; i++) { const x = rsa(-70, 70), z = 1.6 + Math.sin(x * .21) * .7 + rsa(-.5, .5); O.caja(x, MUN.alt(x, z) - .005, z, rsa(.05, .3), .025, rsa(.04, .14), elige([0x3c4a2a, 0x54502c, 0xd8d0bc, 0x6a5a40], rs), { ry: rs() * 3 }); }
  /* muelle de los baños: tablas sobre pilotes que entran al río, con la casa al fondo */
  { const X = -63; for (let z = -1; z < 34; z += 1) O.caja(X, .52, z, 4, .1, .94, z % 2 ? 0x9a7a58 : 0x8a6c4c); caja(X, 16.5, 4, 35, .4, .62, 0, { tipo: 'madera' }); for (let z = 0; z < 36; z += 4) for (const k of [-1.8, 1.8]) { O.forma(gC6, X + k, -1, z, .3, 3.2, .3, 0x5a4632); O.caja(X + k, .62, z, .1, .95, .1, 0x6a5238); } for (const k of [-1.8, 1.8]) { O.caja(X + k, 1.52, 16.5, .08, .08, 35, 0xd8d0c0); caja(X + k, 16.5, .12, 35, .62, 1.6, 0, { ray: 0, piso: 0 }); }
    O.caja(X, .62, 38.5, 9, 3, 9, 0xe0d8c4, { col: 1, tipo: 'madera' }); O.forma(gK, X, 4.6, 38.5, 13, 2.4, 13, 0x8a4438); for (let z = 34; z < 44; z += 3) for (const k of [-4.4, 4.4]) O.forma(gC6, X + k, -1, z, .34, 3.3, .34, 0x5a4632); epQ(E, X, 3, 33.95, PI, 5.6, 1.4, EPA.banos); epQ(E, X + 4.55, 2.2, 38.5, HP, 6, 1.6, EPA.toldoR); epPabellon(O, E, X, 3.4, 33.9, PI); }
  epHorizonte(E, -150, 150, -135, 60, { sin: (x, z) => z > -100, liso: 1 });
  epCierra(E, 1); epCierra(O, 1); epEspuma(4);
}

/* ------------------------------------------------------------------ III–V · usina, cochera y avenidas */
function epUsina(O, E) {
  /* la fábrica ocupa x 24…48, z −103…−89, 9 m de alto: se le ponen zócalo de ladrillo, pilastras, cornisas y ventanales en las cuatro caras */
  const lad = { t: 'ladrillo', m: 1.6 }, cara = (cx, cz, ry, L, puertas) => { const s = Math.sin(ry), c = Math.cos(ry), W = (u, v) => [cx + u * c + v * s, cz - u * s + v * c], bx = (u, y, v, w, h, d, col, o) => { const q = W(u, v); O.caja(q[0], y, q[1], w, h, d, col, Object.assign({ ry }, o)); }, q = (u, y, v, w, h, uv, col) => { const p = W(u, v); epQ(E, p[0], y, p[1], ry, w, h, uv, col); };
    const n = Math.round(L / 4), a = L / n; bx(0, 0, .07, L + .1, 1.1, .14, 0xc8a890, lad); bx(0, 4.55, .1, L + .3, .3, .2, 0xb8a892); bx(0, 8.5, .14, L + .5, .34, .28, 0xc8b8a0); bx(0, 8.84, .1, L + .3, .3, .2, 0x8a7a68);
    for (let i = 0; i <= n; i++) bx(-L / 2 + i * a, 1.1, .1, .5, 7.4, .2, 0xc09478, lad);
    for (let i = 0; i < n; i++) { const u = -L / 2 + (i + .5) * a, p = puertas && puertas.includes(i); if (p) { q(u, 1.75, .025, 3, 3.5, EPA.porton); bx(u, 3.5, .12, 3.4, .22, .24, 0x8a7a68); for (const k of [-1.62, 1.62]) bx(u + k, 0, .12, .22, 3.5, .24, 0x8a7a68); } else { q(u, 2.85, .025, 2.6, 2.6, EPA.ventanal); bx(u, 1.45, .1, 2.8, .12, .2, 0xc8bca8); bx(u, 4.15, .08, 2.8, .14, .16, 0xc8bca8); } q(u, 6.6, .025, 2.6, 2.9, EPA.ventanal); bx(u, 5.06, .1, 2.8, .12, .2, 0xc8bca8); bx(u, 8.06, .08, 2.8, .14, .16, 0xc8bca8); }
    /* bajadas de agua */ for (const u of [-L / 2 + a + .35, L / 2 - a - .35]) { bx(u, .1, .2, .14, 8.5, .14, 0x4a5250); for (const y of [1.6, 4.3, 7.2]) bx(u, y, .17, .26, .08, .18, 0x33302c); } };
  cara(36, -89, 0, 24, [2, 3]); cara(24, -96, -HP, 14, [1]); cara(48, -96, HP, 14); cara(36, -103, PI, 24);
  caja(36, -96, 24.6, 14.6, 0, 9, 0, { tipo: 'muro' });
  epQ(E, 36, 5.6 - 1.05, -88.72, 0, 7.6, 1.9, EPA.usina); epQ(E, 23.72, 4.9, -96, -HP, 6, 1.5, EPA.usina);
  /* transformadores, bobinas de cable y aisladores en el patio, pegados a los muros para no cerrar el paso */
  for (const x of [15, 19]) { O.caja(x, 0, -110.6, 2.2, .3, 1.6, 0x9a9488); O.caja(x, .3, -110.6, 1.8, 1.7, 1.2, 0x56645c, { t: 'chapa', m: 1 }); caja(x, -110.6, 2.2, 1.6, 0, 2, 0, { cub: 1, tipo: 'metal' }); for (let i = -3; i <= 3; i++) O.caja(x + i * .24, .45, -109.95, .08, 1.35, .14, 0x44524a); for (const k of [-.5, 0, .5]) { O.forma(gC, x + k, 2.22, -110.6, .14, .44, .14, 0xd8d0c0); O.forma(gC, x + k, 2.22, -110.6, .26, .08, .26, 0xd8d0c0); } }
  for (const [x, z, r] of [[50.5, -105, .3], [51.4, -101.8, 1.5], [12.5, -86, .1]]) { for (const k of [-.45, .45]) O.forma(gC, x + Math.cos(r) * k, .75, z - Math.sin(r) * k, 1.5, .12, 1.5, 0x9a7a50, { ry: r, rz: HP }); O.forma(gC, x, .75, z, .9, .82, .9, 0x2c2a28, { ry: r, rz: HP }); caja(x, z, 1.1, 1.5, 0, 1.5, r, { cub: 1, tipo: 'madera' }); }
  /* postes con su maraña de líneas: salen de la usina a la calle */
  const P = [[10.6, -70], [10.6, -84], [10.6, -100], [10.6, -112]]; for (const [x, z] of P) { O.caja(x, 0, z, .22, 7.4, .22, 0x5a4432, { col: 1, tipo: 'madera' }); for (const y of [6.6, 7.05]) { O.caja(x, y, z, .12, .1, 1.5, 0x5a4432); for (const k of [-.65, -.35, .35, .65]) O.forma(gC6, x, y + .18, z + k, .1, .18, .1, 0xa8c8c0); } }
  for (let i = 0; i < P.length - 1; i++) for (const k of [-.65, .65]) epCable(O, [P[i][0], 7.3, P[i][1] + k], [P[i + 1][0], 7.3, P[i + 1][1] + k]); for (const p of P.slice(1, 3)) { epCable(O, [p[0], 7.3, p[1]], [24, 8.6, -96]); epCable(O, [p[0], 6.9, p[1]], [24, 8.2, -92]); }
  for (const [x, z, ry, uv] of [[9.17, -76, -HP, EPA.af4], [9.17, -72.5, -HP, EPA.af1], [9.17, -106, -HP, EPA.af3], [30, -66.17, 0, EPA.af2], [36, -66.17, 0, EPA.af1], [47, -66.17, 0, EPA.af4]]) epQ(E, x, .68, z, ry, .95, 1, uv);
  for (const [x, z] of [[33, -68.2], [13, -108], [46, -111], [44, -70]]) epCascotes(O, x, 0, z, 1); epPapeles(O, 12, 50, -110, -70, .045, 30);
}
function epCochera(O, E) {
  const x0 = -52, x1 = -12, z0 = -111, z1 = -69, lad = 0x9a8a78;
  /* ventanales altos por dentro y por fuera, y pilastras */
  for (let z = z0 + 6; z < z1 - 3; z += 8) { epQ(E, x0 + .19, 3.9, z, HP, 3, 2.4, EPA.ventanal); epQ(E, x0 - .19, 3.9, z, -HP, 3, 2.4, EPA.ventanal); O.caja(x0 + .26, 0, z + 4, .18, 6, .6, lad, { t: 'ladrillo', m: 1.6 }); }
  for (let x = x0 + 5; x < x1 - 3; x += 7.6) { epQ(E, x, 4.1, z0 + .19, 0, 3, 2.2, EPA.ventanal); epQ(E, x, 4.1, z0 - .19, PI, 3, 2.2, EPA.ventanal); if (x < -30 || x > -18) epQ(E, x, 4.1, z1 - .19, PI, 3, 2.2, EPA.ventanal); epQ(E, x, 4.1, z1 + .19, 0, 3, 2.2, EPA.ventanal); }
  /* portones corredizos abiertos, colgados de su riel por fuera */
  O.caja(x1 + .3, 4.62, -90, .14, .16, 42, 0x2c2a28); for (const [z, w] of [[-109.2, 3.3], [-98.7, 3.3], [-88.2, 3.2], [-77.9, 2.9], [-70.4, 2.6]]) { O.caja(x1 + .3, .05, z, .12, 4.5, w, 0x5a4632, { col: 1, tipo: 'madera' }); epQ(E, x1 + .37, 2.3, z, HP, w, 4.5, EPA.porton); epQ(E, x1 + .23, 2.3, z, -HP, w, 4.5, EPA.porton); for (const k of [-.3, .3]) O.caja(x1 + .3, 4.5, z + k * w, .06, .2, .14, 0x2c2a28); }
  epQ(E, x1 + .2, 5.35, -90, HP, 8.4, 1.5, EPA.cochera); epQ(E, -32, 5.1, z1 + .2, 0, 7, 1.5, EPA.cochera);
  for (const [z, uv] of [[-109, EPA.af1], [-99, EPA.af3], [-78, EPA.af2]]) epQ(E, x1 + .385, 1.9, z, HP, 1.2, 1.4, uv);
  /* bancos de trabajo y tableros contra el muro del fondo */
  for (const z of [-106, -97.5, -88, -79]) { O.caja(x0 + .75, .82, z, 1, .09, 3, 0x8a6a48, { t: 'madera', m: 1 }); for (const k of [-1.35, 1.35]) O.caja(x0 + .75, 0, z + k, .9, .82, .1, 0x44403a); O.caja(x0 + .75, .25, z, .8, .06, 2.6, 0x5a5048); caja(x0 + .75, z, 1, 3, 0, .91, 0, { cub: 1, tipo: 'madera' }); epQ(E, x0 + .21, 1.85, z, HP, 2.2, 1.5, EPA.tablero);
    /* morsa, latas y repuestos sobre la tabla */ O.caja(x0 + .9, .91, z - 1, .24, .2, .3, 0x2c3440); O.forma(gC, x0 + 1.05, 1.02, z - 1, .06, .4, .06, 0x8a8a86, { rz: HP }); for (let i = 0; i < 5; i++) O.forma(gC6, x0 + .5 + rs() * .5, .99, z - .4 + i * .36, .14, .18, .14, elige([0x7a3a2c, 0x3a5a48, 0xa89a70, 0x55585a], rs)); }
  /* cañerías y lámparas */
  for (const [y, col, g] of [[5.25, 0x7a3a2c, .16], [5.0, 0x4a5a5a, .1]]) { O.forma(gC6, x0 + .42, y, -90, g, 41, g, col, { rx: HP }); O.forma(gC6, -32, y - .1, z0 + .42, g, 39, g, col, { rz: HP }); } for (const z of [-101, -83]) O.forma(gC6, x0 + .42, 2.6, z, .12, 5.2, .12, 0x7a3a2c);
  for (const x of [-42, -27, -17]) for (const z of [-99, -88.5, -77.5]) { O.caja(x, 4.55, z, .025, 1.25, .025, 0x1c1a18); O.forma(gK, x, 4.5, z, .7, .34, .7, 0x3a5648); O.forma(gS, x, 4.34, z, .18, .18, .18, 0xf0dca0); }
  /* puente grúa con su aparejo */
  O.caja(-32, 4.9, -87.6, 40.4, .34, .3, 0x8a6a20, { t: 'chapa', m: 1.4 }); O.caja(-38, 4.6, -87.6, .7, .32, .5, 0x3a3a38); O.caja(-38, 2.7, -87.6, .04, 1.9, .04, 0x1c1a18); O.forma(gT, -38, 2.5, -87.6, .4, .4, .4, 0x2c2a28);
  /* juegos de ruedas, caballetes, tambores y escalera */
  const eje = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry); O.forma(gC6, x, .42, z, .14, 1.9, .14, 0x55524c, { ry, rz: HP }); for (const k of [-.72, .72]) { O.forma(gC, x + c * k, .42, z - s * k, .84, .12, .84, 0x34322e, { ry, rz: HP }); O.forma(gC, x + c * k, .42, z - s * k, .34, .16, .34, 0x6a5a48, { ry, rz: HP }); } caja(x, z, 1.7, .85, 0, .84, ry, { cub: 1, tipo: 'metal' }); };
  for (const [x, z, r] of [[-48, -99, .1], [-48, -96.8, -.08], [-46.6, -90, HP], [-16, -108.6, .4]]) eje(x, z, r);
  for (const [x, z] of [[-40, -98.6], [-27, -98.8], [-41, -79.5]]) { O.caja(x, .72, z, 1.5, .1, .14, 0xb08a30); for (const k of [-.6, .6]) for (const j of [-.22, .22]) O.caja(x + k, 0, z + j, .07, .76, .07, 0x8a6a28, { rx: -j * .7 }); caja(x, z, 1.5, .55, 0, .82, 0, { tipo: 'madera' }); }
  for (const [x, z, col] of [[-50.8, -74, 0x3a4a3a], [-50, -73, 0x6a3a2c], [-50.9, -72, 0x3a4a3a], [-14, -71, 0x55585a], [-13.9, -72.4, 0x6a3a2c]]) { O.forma(gC, x, .47, z, .66, .94, .66, col); for (const y of [.18, .76]) O.forma(gC, x, y, z, .71, .05, .71, 0x24221f); caja(x, z, .62, .62, 0, .94, 0, { cub: 1, tipo: 'metal' }); }
  for (const k of [-.25, .25]) O.caja(x0 + .7 + .5, 0, -101.8 + k, .07, 3.4, .07, 0x8a6a44, { rz: .28 }); for (let i = 1; i < 9; i++) O.caja(x0 + 1.67 - i * .103, i * .36, -101.8, .06, .05, .55, 0x8a6a44); caja(x0 + 1.2, -101.8, 1.1, .62, 0, 3.3, 0, { tipo: 'madera' });
  /* fosas de revisión (rejas pintadas en el piso entre los rieles), aceite y papeles */
  for (const z of [-103.7, -93.5, -80]) { O.caja(-40, .026, z, 8, .012, 1.1, 0x141210); for (let x = -43.6; x < -36.2; x += .62) O.caja(x, .038, z, .09, .012, 1.16, 0x55524c); for (const k of [-.6, .6]) O.caja(-40, .03, z + k, 8.2, .025, .12, 0xb09a30); }
  for (let i = 0; i < 26; i++) { const x = rsa(x0 + 2, x1 - 2), z = rsa(z0 + 2, z1 - 2), r = rsa(.3, 1.1); O.forma(gC, x, .034 + i * .0002, z, r, .002, r * rsa(.5, 1), 0x1a1714, { ry: rs() * 3 }); }
  epPapeles(O, x0 + 2, x1 - 2, z0 + 2, z1 - 2, .045, 40);
}
/* avenida: cables del tranvía, toldos, letreros, persianas, afiches, macetas, banderas, ropa y cascotes. Todo pegado a las fachadas (x = ±9) o por encima de las cabezas */
function epAvenida(O, E, dan) {
  const cab = [];
  for (const [a, b] of [[66, 98], [6, 54], [-54, -6], [-160, -126]]) { for (let z = a + 6; z < b - 2; z += 13) { epCable(O, [-9, 5.6, z], [9, 5.6, z], .016); cab.push(z); }
    for (const k of [-1, 1]) { const ry = -k * HP, X = k * 9, abierta = (z) => (k > 0 ? [-30, 36] : [-24, 30]).some((q) => Math.abs(z - q) < 7.5);
      for (let z = a + 3.2, i = 0; z < b - 2.5; z += 4.6, i++) { if (abierta(z)) continue; const r = rs(), uv = [EPA.l1, EPA.l2, EPA.l3, EPA.l4, EPA.l5][rs() * 5 | 0];
        if (r < .3) { epToldo(O, E, X, 3.05, z, ry, rsa(2.6, 3.2), rs() < .5 ? EPA.toldoR : EPA.toldoV); epQ(E, X - k * .1, 3.4, z, ry, 2.6, .6, uv); }
        else if (r < .44) { epQ(E, X - k * .1, 3.42, z, ry, 2.8, .66, uv); if (rs() < .6) { epQ(E, X - k * .075, 1.35, z, ry, 2.5, 2.7, EPA.persiana, 0xd8d0c4); } }
        else if (r < .56) { epQ(E, X - k * .085, 1.75, z - .5, ry, .95, 1.2, [EPA.af1, EPA.af2, EPA.af3, EPA.af4][rs() * 4 | 0]); if (rs() < .6) epQ(E, X - k * .095, 1.7, z + .55, ry, .9, 1.15, [EPA.af1, EPA.af4][rs() * 2 | 0]); }
        else if (r < .66) { /* letrero de bandera, perpendicular */ O.caja(X - k * .5, 3.95, z, 1, .05, .05, 0x24221f); for (const q of [0, PI]) epQ(E, X - k * .62, 3.55, z + (q ? -.035 : .035), q, .85, .62, uv); O.caja(X - k * .62, 3.24, z, .9, .64, .05, 0x2c2a28); }
        if (rs() < .32) epMaceta(O, E, X - k * .42, .03, z + 1.7);
        if (rs() < .2) { const y = 4.55; O.caja(X - k * .2, y, z, .34, .18, 1.3, 0x8a5a3c); for (let j = -1; j <= 1; j++) epPasto(E, X - k * .22, y + .16, z + j * .4, .26, 0x98c060); }
        if (rs() < dan * .7) { epCascotes(O, X - k * .75, .02, z + rsa(-1.5, 1.5), .9); epQ(E, X - k * .072, rsa(2.2, 6), z + rsa(-1, 1), ry, rsa(1, 2), rsa(1, 1.8), EPA.humo, 0x9a9088); } } } }
  cab.sort((p, q) => p - q); for (const x of [-2.2, 2.2]) for (let i = 0; i < cab.length - 1; i++) if (cab[i + 1] - cab[i] < 30) epCable(O, [x, 5.45, cab[i]], [x, 5.45, cab[i + 1]], .022);
  for (const z of cab) for (const x of [-2.2, 2.2]) O.caja(x, 5.4, z, .02, .2, .02, 0x26231f);
  /* banderas y ropa: el viento las mueve */
  for (const [x, y, z] of [[9, 6.9, 84], [-9, 7, 46], [9, 6.8, 18], [-9, 6.9, -13], [9, 7, -48], [-9, 6.8, -134], [9, 6.9, -152], [-9, 7, 72]]) epPabellon(O, E, x - Math.sign(x) * .05, y, z, -Math.sign(x) * HP);
  for (const [z, y] of [[4.8, 6.4], [-4.6, 7.4], [-55.2, 6.6], [55.4, 6.2], [-125, 6.8]]) for (const k of [-1, 1]) { const q = z + k * .1; epRopa(O, E, [k * 14, y, q - 1], [k * 26, y + .3, q - 1]); }
  for (const [z, y] of [[5.4, 5.9], [-113, 6.2]]) epRopa(O, E, [-9, y, z], [9, y + .2, z]);
  epPapeles(O, -8.5, 8.5, -150, 90, .006, 240);
}
/* lo que se agrega a la ciudad de III, IV, V y VII. Se llama al final del mapa: así la semilla propia no corre nada de lo que ya estaba */
function epCiudad(O, dan) { const E = epIni(160); semilla(523); epUsina(O, E); epCochera(O, E); epAvenida(O, E, dan); epCierra(E); const H = new Obra(1000); semilla(524); epHorizonte(H, -100, 100, -196, 132); epCierra(H); }

/* ------------------------------------------------------------------ VI · puente: estribos de piedra (nadie queda atrapado debajo del tablero), pila central y juncos */
function epPuente(O) {
  const E = epIni(); semilla(611);
  for (const s of [-1, 1]) { O.caja(0, -4.2, s * 13.4, 12.8, 4.13, 6.4, 0xb0a490, { t: 'ladrillo', m: 2.4, col: 1, tipo: 'muro' }); O.caja(0, -.5, s * 10.1, 13.2, .26, .5, 0xc8bca4);
    for (const k of [-1, 1]) { /* aletas que sujetan la barranca */ O.caja(k * 7.3, -4.2, s * 11.6, 2.2, 3, 1.4, 0xa89c88, { ry: k * s * .35, t: 'ladrillo', m: 2.4, col: 1, tipo: 'muro' }); O.caja(k * 8.9, -4.2, s * 12.2, 1.6, 2.2, 1.2, 0x9c9080, { ry: k * s * .55, t: 'ladrillo', m: 2.4, col: 1, tipo: 'muro' }); for (const z of [10.4, 16.2]) { O.caja(k * 6.55, -.1, s * z, .55, 1.3, .55, 0xc8bca4, { col: 1, tipo: 'muro' }); O.forma(gK, k * 6.55, 1.32, s * z, .6, .3, .6, 0xb8ac94); } } }
  O.caja(0, -4.4, 0, 10.4, 3.66, 1.8, 0xa89c88, { t: 'ladrillo', m: 2.4, col: 1, tipo: 'muro' }); for (const k of [-5.4, 5.4]) O.forma(gC, k, -2.6, 0, 1.8, 3.6, 1.8, 0x9c9080);
  /* juncos y piedras en las dos orillas */
  const M = [.35, .65, 1][CAL.v]; for (let i = 0; i < 520 * M; i++) { const x = rsa(-48, 48), s = rs() < .5 ? -1 : 1, z = s * rsa(9.6, 13.6) + Math.sin(x * .03) * 4 * tramo(Math.abs(x), 12, 40); if (Math.abs(x) < 7.5) continue; const y = MUN.alt(x, z); epPasto(E, x, Math.max(y, -2.45), z, rsa(.5, 1.15), y < -1.6 ? 0x8c8c60 : 0x7c8450); }
  for (let i = 0; i < 700 * M; i++) { const x = rsa(-30, 30), z = rsa(18, 130) * (rs() < .5 ? -1 : 1); if (Math.abs(x) < 4.6) continue; epPasto(E, x, MUN.alt(x, z), z, rsa(.18, .42), 0x8a8a58); }
  for (let i = 0; i < 46; i++) { const x = rsa(7, 40) * (rs() < .5 ? -1 : 1), z = rsa(9, 13) * (rs() < .5 ? -1 : 1), r = rsa(.25, .8); O.forma(gS, x, MUN.alt(x, z), z, r * 1.6, r * .8, r * 1.2, elige([0x8a8478, 0x9a9080, 0x6e6a60], rs), { ry: rs() * 3 }); }
  /* carteles camineros y mojones a los lados del camino */
  for (const [x, z] of [[-5, 22], [5, -22]]) { O.caja(x, 0, z, .14, 2.1, .14, 0x5a4432, { col: 1 }); O.caja(x, 1.5, z, 1.7, .5, .06, 0xd8ceb0); }
  for (const k of [-4.6, 4.6]) for (let z = -190; z < 220; z += 11) { if (Math.abs(z) < 24) continue; O.caja(k, MUN.alt(k, z) - .15, z, .22, .65, .22, 0xd8d0bc, { col: 1 }); }
  epCierra(E);
}

/* ------------------------------------------------------------------ VIII · plaza Independencia: fachada del Palacio con marcos, plaza arbolada y ciudad detrás */
function epMarco(O, u, y, z, ry, w, h, puerta, pos) {
  const s = Math.sin(ry), c = Math.cos(ry), bx = (a, yy, v, W, H, D, col, o) => O.caja(u + a * c + v * s, yy, z - a * s + v * c, W, H, D, col, Object.assign({ ry }, o)), PI_ = 0xf2ead6;
  for (const k of [-1, 1]) bx(k * (w / 2 + .09), y, .3, .18, h, .12, PI_); bx(0, y + h, .32, w + .5, .2, .18, PI_); bx(0, y + h + .2, .34, w + .7, .1, .22, 0xd8ceb6); bx(0, y + h - .02, .34, .24, .34, .2, 0xd8ceb6);
  if (!puerta) { bx(0, y - .14, .34, w + .44, .14, .22, PI_); bx(0, y - .5, .28, w, .34, .05, 0xc4b8a0); bx(0, y, 0, .07, h, .07, 0x4a3a2a); bx(0, y + h * .62, 0, w, .07, .07, 0x4a3a2a); for (const k of [-1, 1]) bx(k * (w / 2 - .03), y, 0, .06, h, .1, 0x4a3a2a);
    /* vidrios rotos en las esquinas */ for (const k of [-1, 1]) if (rs() < .6) bx(k * (w / 2 - .18), y + h - .3, -.02, .26, .26, .012, 0x8aa0a8, { rz: k * .6 });
    if (pos) for (const k of [-1, 1]) { if (rs() < .15) continue; const a = k * (w / 2 + .5); bx(a, y + .02, .285, .58, h - .04, .06, 0x4f6a58); for (let i = 1; i < 9; i++) bx(a, y + i * h / 9, .32, .46, .035, .02, 0x3c5446); } } else for (const k of [-1, 1]) { bx(k * (w / 2 - .05), y, -.55, .1, h - .1, .9, 0x5a3e28, { t: 'madera', m: 1 }); }
}
function epPalacio(O, E) {
  const Zf = -44, Zb = -68, W = 18, F = PAL.f, A = PAL.a, H1 = A - .25 - F;
  for (const [u, p] of [[-14, 0], [-10, 0], [-6, 0], [6, 0], [10, 0], [14, 0]]) { epMarco(O, u, F + .95, Zf, 0, 1.5, 1.9, p, 1); epMarco(O, u, A + .95, Zf, 0, 1.5, 1.9, 0, 1); }
  for (const u of [-3.2, 3.2]) epMarco(O, u, A + .95, Zf, 0, 1.5, 1.9); epMarco(O, 0, F, Zf, 0, 2.6, 3.1, 1); epMarco(O, 0, A, Zf, 0, 2.2, 2.9, 1);
  for (const u of [-4, 4, 11]) epMarco(O, u, F + .95, Zb, PI, 1.5, 1.9, 0, 1); for (const u of [-12, -4, 4, 12]) epMarco(O, -u, A + .95, Zb, PI, 1.5, 1.9, 0, 1);
  for (const k of [-1, 1]) for (const d of [-8, -3, 3, 8]) for (const y of [F, A]) epMarco(O, k * W, y + .95, -56 + d, k * HP, 1.5, 1.9, 0, 1);
  /* zócalo de sillería, fajas y esquinas almohadilladas */
  for (const [a, b] of [[-W, -15], [-13, -11], [-9, -7], [-5, -1.5], [1.5, 5], [7, 9], [11, 13], [15, W]]) { O.caja((a + b) / 2, F, Zf + .29, b - a, .72, .08, 0xb8ae98); O.caja((a + b) / 2, F + 1.35, Zf + .265, b - a, .035, .03, 0xa89e88); O.caja((a + b) / 2, F + 2.25, Zf + .265, b - a, .035, .03, 0xa89e88); }
  for (const k of [-1, 1]) for (let i = 0, y = F; y < A + 4.4; i++, y += .48) { const w = i % 2 ? .75 : 1.05; O.caja(k * (W + .28 - w / 2), y, Zf + .3, w, .42, .14, 0xd8ceb6); }
  /* dentículos bajo la cornisa alta, balaustres y el sol del frontón */
  for (let x = -W + .4; x < W; x += .8) { O.caja(x, A + 4.5 - .38, Zf + .62, .26, .2, .26, 0xf2ead6); if (Math.abs(x) > 4.8) O.caja(x, A - .56, Zf + .55, .2, .16, .2, 0xf2ead6); }
  for (let x = -W + .6; x < W - .3; x += .46) { if (Math.abs(x) < 5) continue; O.caja(x, A + 4.95, Zf + .36, .17, .46, .06, 0x8a8070); }
  for (let x = -4.2; x <= 4.21; x += .35) O.caja(x, A + .14, Zf + 2.99, .12, .62, .03, 0x8a8070); for (const y of [.06, .8]) O.caja(0, A + y, Zf + 2.99, 8.9, .1, .06, 0xf2ead6);
  O.forma(gC, 0, A + 5.3, Zf + .66, 1.1, .12, 1.1, 0xc8a850, { rx: HP }); for (let i = 0; i < 12; i++) { const a = i * PI / 6; O.caja(Math.cos(a) * .76, A + 5.3 + Math.sin(a) * .76 - .17, Zf + .66, .06, .34, .05, 0xc8a850, { rz: a - HP }); }
  epQ(E, 0, A - .15, Zf + 3.02, 0, 6.4, .3, EPA.palacio);
  /* cortinas corridas que asoman en las ventanas altas */
  for (const u of [-14, -10, -6, -3.2, 3.2, 6, 10, 14]) for (const k of [-1, 1]) if (rs() < .65) epTela(E, u + k * .6, A + 2.82, Zf - .32, 0, .34, rsa(1.3, 1.85), 0x8a3a30);
  /* cables y faroles de pared a los lados de la puerta */
  for (const x of [-1.9, 1.9]) { O.caja(x, F + 2.5, Zf + 2.62, .24, .36, .24, 0x2c2a28); O.forma(gS, x, F + 2.68, Zf + 2.74, .16, .2, .16, 0xf0dca0); }
}
function epPlaza(O) {
  const E = epIni(); semilla(808);
  epPalacio(O, E);
  /* veredas delante de las fachadas y cordones de los canteros */
  for (const k of [-1, 1]) { O.caja(k * 39.5, -.09, -50.7, 40, .2, 2.6, 0xd4ccbc, { t: 'vereda', m: 2 }); O.caja(k * 58.8, -.09, 20, 2.4, .2, 140, 0xd4ccbc, { t: 'vereda', m: 2 }); }
  for (const k of [-1, 1]) for (const z of [-14, 18]) { for (const d of [-7.5, 7.5]) O.caja(k * 23, .3, z + d, 22.2, .1, .26, 0xd8d0c0); for (const d of [-11, 11]) O.caja(k * 23 + d, .3, z, .26, .1, 15, 0xd8d0c0);
    for (let i = 0; i < 90 * [.3, .65, 1][CAL.v]; i++) { const x = k * 23 + rsa(-10.3, 10.3), zz = z + rsa(-6.8, 6.8); epPasto(E, x, .35, zz, rsa(.14, .3), rs() < .1 ? 0xf0c0a0 : 0xb0cc70); }
    for (const d of [-1, 1]) { epBanco(O, k * 23 + d * 5, 0, z + 8.4, 0); epBanco(O, k * 23 + d * 5, 0, z - 8.4, PI); } }
  /* plátanos en el contorno y macizos al pie de la estatua */
  for (const k of [-1, 1]) for (let z = -38; z < 86; z += 12.5) { if (k > 0 && z > 27 && z < 62) continue; epArbol(O, E, k * 54, 0, z, rsa(5.6, 7)); O.caja(k * 54, -.02, z, 1.3, .05, 1.3, 0x54402c); }
  for (const x of [-46, -37, -28, 28, 37, 46]) epArbol(O, E, x, 0, -48.6, rsa(5, 6.2));
  for (const [x, z] of [[-4.6, -1.4], [4.6, -1.4], [-4.6, 5.4], [4.6, 5.4]]) { O.caja(x, 0, z, 1.3, .5, 1.3, 0xb0a898, { col: 1, tipo: 'muro' }); for (let i = 0; i < 5; i++) epPasto(E, x + rsa(-.4, .4), .48, z + rsa(-.4, .4), rsa(.3, .55), 0x98b860); }
  for (const x of [-9, 9]) { O.caja(x, 0, 13, .16, 8, .16, 0xd8d0c0, { col: 1, tipo: 'metal' }); O.forma(gS, x, 8.1, 13, .26, .26, .26, 0xc8a040); const b = bandera('b_uru', 2.2, 1.4); b.position.set(x + .08, 7.2, 13); MUN.g.add(b); MUN.anim.push((t) => { if (Math.abs(CAM.position.x - x) < 70) b.ondea(t); }); }
  /* coches estacionados, kiosco, toldos y letreros del contorno */
  for (const [x, z, r, c] of [[-56.5, -20, 0, 0x8a3a30], [-56.5, 46, PI, 0x2f4a5a], [56.5, -26, PI, 0x55604a], [56.5, 74, 0, 0x2c2a28]]) autoQ(O, 'ford', x, z, r, { y: 0, tono: 0x9aa4ac });
  for (const [x, z, uv, col] of [[-45, 30, EPA.diarios, 0x2f5a48], [45, 4, EPA.diarios, 0x6a3a30]]) { O.caja(x, 0, z, 2.4, 2.4, 1.6, col, { col: 1, cub: 1, tipo: 'madera' }); O.forma(gK, x, 2.85, z, 3, .9, 2.2, 0x4a6250); epQ(E, x, 2.1, z + .82, 0, 2.3, .5, uv); epQ(E, x, 2.1, z - .82, PI, 2.3, .5, uv); for (let i = -2; i <= 2; i++) epQ(E, x + i * .44, 1.3, z + .81, 0, .36, .5, i % 2 ? EPA.af2 : EPA.af3); }
  for (const k of [-1, 1]) for (let z = -44, i = 0; z < 88; z += 9.4, i++) { if (k > 0 && z > 27 && z < 63) continue; if (i % 3 === 2) epQ(E, k * 59.9, 1.7, z, -k * HP, 1.1, 1.4, [EPA.af1, EPA.af3, EPA.af4][i % 9 / 3 | 0]); else { epToldo(O, E, k * 60, 3.05, z, -k * HP, 3, i % 2 ? EPA.toldoR : EPA.toldoV); epQ(E, k * 59.9, 3.4, z, -k * HP, 2.8, .66, [EPA.l1, EPA.l2, EPA.l3, EPA.l4, EPA.l5][(i + k + 1) % 5]); } }
  for (let x = -54, i = 0; x < 56; x += 8.8, i++) { if (Math.abs(x) < 24) continue; epToldo(O, E, x, 3.05, -52, 0, 3, i % 2 ? EPA.toldoR : EPA.toldoV); }
  for (const [x, y, z, r] of [[-30, 7, -52, 0], [33, 7, -52, 0], [-60, 7.2, 0, HP], [60, 7.2, -10, -HP]]) epPabellon(O, E, x, y, z, r);
  for (const [x, z] of [[-13, -40], [12, -41], [-30, -48], [42, -47], [-52, 8], [50, -36]]) epCascotes(O, x, 0, z, 1.2); epPapeles(O, -40, 40, -40, 40, .06, 130);
  /* detrás del Palacio: una manzana entera y el resto de la ciudad */
  for (const [x, z, w, p] of [[-12, -86, 14, 5], [3, -90, 15, 4], [18, -85, 13, 6], [-30, -92, 16, 4], [35, -90, 15, 4]]) edificio(O, x, z, w, 11, 0, { pisos: p, roto: 0 });
  epCierra(E); const H = new Obra(1000); semilla(809); epHorizonte(H, -110, 110, -122, 130); epCierra(H);
}
