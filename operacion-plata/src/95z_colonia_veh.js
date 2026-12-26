/* VEHÍCULOS DE «PATHFINDER» (col1). No repite la física: los camiones siguen andando con pasoVeh y bajando con bajaDe (41f); acá se les pone
   noche (faros con haz y charco, que encandilan y se rompen de un tiro), marcha (frena antes de llegar y no se encima con el otro), chofer, bajada de a uno,
   daño (cubiertas y motor), cobertura al quedar parado, los preparativos del cuartel y los botes del muelle. En los demás capítulos todo pasa de largo.
   Aproximación: la disciplina de luces y la carga en el cuartel no salen de un documento. */
'use strict';
const CVH = { L: [], mat: null, matG: null };
const cvhEn = () => JUEGO.on && typeof COLCAP !== 'undefined' && JUEGO.cap === COLCAP;
const _cvA = new T.Vector3(), _cvB = new T.Vector3(), _cvD = new T.Vector3();
const cvhW = (v, x, y, z, o) => (o || new T.Vector3()).set(x, y, z).applyMatrix4(v.g.matrixWorld);
const CVH_FARO = [[-.6, 1.3, 2.86], [.6, 1.3, 2.86]], CVH_RUEDA = [[-.86, .5, 2.3], [.86, .5, 2.3], [-.88, .5, -1.6], [.88, .5, -1.6]];
PIDE.col1.push('n_bote', 'c_pesquero');

/* ------------------------------------------------------------------ luz: una textura con tres regiones (resplandor, haz, charco) */
function cvhMat(sinZ) {
  const k = sinZ ? 'matG' : 'mat'; if (CVH[k]) return CVH[k];
  if (!CVH.tex) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128);
    const radial = (cx, cy, rx, ry, P) => { x.save(); x.translate(cx, cy); x.scale(rx, ry); const G = x.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [u, a] of P) G.addColorStop(u, 'rgba(255,255,255,' + a + ')'); x.fillStyle = G; x.fillRect(-1, -1, 2, 2); x.restore(); };
    radial(32, 32, 31, 31, [[0, 1], [.14, .9], [.34, .3], [.65, .08], [1, 0]]);
    /* haz: fuerte junto a la lente (abajo del lienzo), se apaga a lo lejos y por los bordes */ for (let y = 0; y < 128; y++) { const u = y / 127, G = x.createLinearGradient(64, 0, 128, 0), a = u * u * .85; G.addColorStop(0, 'rgba(255,255,255,0)'); G.addColorStop(.5, 'rgba(255,255,255,' + a + ')'); G.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = G; x.fillRect(64, y, 64, 1); }
    radial(32, 96, 30, 31, [[0, .95], [.45, .6], [.75, .22], [1, 0]]);
    CVH.tex = new T.CanvasTexture(c);
  }
  return (CVH[k] = new T.MeshBasicMaterial({ map: CVH.tex, vertexColors: true, transparent: true, depthWrite: false, depthTest: !sinZ, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
}
/* n cuadros que se mueven cada cuadro: posición y color propios, uv fijo por región [x0, y0, x1, y1] del lienzo */
function cvhMalla(uvs, sinZ) {
  const n = uvs.length, P = new Float32Array(n * 12), C = new Float32Array(n * 12), U = new Float32Array(n * 8), I = [];
  uvs.forEach(([a, b, c, d], i) => { U.set([a / 128, 1 - d / 128, c / 128, 1 - d / 128, c / 128, 1 - b / 128, a / 128, 1 - b / 128], i * 8); const k = i * 4; I.push(k, k + 1, k + 2, k, k + 2, k + 3); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(I); g.propia = 1;
  const m = new T.Mesh(g, cvhMat(sinZ)); m.frustumCulled = false; m.renderOrder = sinZ ? 5 : 3; m._lz = 1; MUN.g.add(m); return m;
}
const cvhQ = (m, i, p, col, k) => { const P = m.geometry.attributes.position.array, C = m.geometry.attributes.color.array, o = i * 12, r = (col >> 16 & 255) / 255 * k, g = (col >> 8 & 255) / 255 * k, b = (col & 255) / 255 * k; for (let j = 0; j < 4; j++) { P[o + j * 3] = p[j].x; P[o + j * 3 + 1] = p[j].y; P[o + j * 3 + 2] = p[j].z; C[o + j * 3] = r; C[o + j * 3 + 1] = g; C[o + j * 3 + 2] = b; } };
const _cvQ = [0, 1, 2, 3].map(() => new T.Vector3());
const CVH_NC = 3, CVH_NL = 5, CVH_PF = CVH_NC * CVH_NL;   /* charco: rejilla que sigue el terreno */
function cvhLuces(v) {
  const q = v.cvh, uv = [];
  for (let f = 0; f < 2; f++) { uv.push([0, 0, 64, 64], [64, 0, 128, 128], [64, 0, 128, 128]); for (let j = 0; j < CVH_NL; j++) for (let i = 0; i < CVH_NC; i++) uv.push([i / CVH_NC * 64, 128 - (j + 1) / CVH_NL * 64, (i + 1) / CVH_NC * 64, 128 - j / CVH_NL * 64]); }
  uv.push([0, 0, 64, 64]);   /* farol trasero */
  q.luz = cvhMalla(uv); q.glare = cvhMalla([[0, 0, 64, 64], [0, 0, 64, 64]], 1); q.gk = [0, 0]; q.ve = [0, 0]; q.veT = 0;
  q.lamp = { x: v.x, y: v.y + 1.3, z: v.z, r: 7 }; COLG.lamp.push(q.lamp);
}
function cvhPasoLuces(v, dt) {
  const q = v.cvh, m = q.luz, n = 3 + CVH_PF, cam = CAM.position, s = Math.sin(v.yaw), c = Math.cos(v.yaw), [a, b] = _cvQ;
  const eje = cvhW(v, 0, 1.3, 2.86, _cvD), hx = s, hz = c, lejos = hyp(eje.x - cam.x, eje.z - cam.z);
  if ((q.veT -= dt) < 0) q.veT = .2;
  let hay = 0;
  for (let f = 0; f < 2; f++) {
    const k = q.far[f] * q.enc, [lx, ly, lz] = CVH_FARO[f], p0 = cvhW(v, lx, ly, lz + .03, _cvA), o = f * n, P = _cvQ; if (k > 0) hay = 1;
    /* lente */ for (let j = 0; j < 4; j++) cvhW(v, lx + (j === 1 || j === 2 ? .17 : -.17), ly + (j > 1 ? .17 : -.17), lz + .04, P[j]); cvhQ(m, o, P, 0xfff2cc, Math.min(1, k * 1.6));
    /* haz: dos hojas cruzadas, de la lente al piso */ const L = 11 * (.45 + .55 * q.far[f]), ex = p0.x + hx * L + c * lx * .9, ez = p0.z + hz * L - s * lx * .9, ey = MUN.alt(ex, ez) + .25;
    for (const [hoja, ax, ay, az, w0, w1] of [[1, c, 0, -s, .14, 2], [2, 0, 1, 0, .12, 1]]) { P[0].set(p0.x - ax * w0, p0.y - ay * w0, p0.z - az * w0); P[1].set(p0.x + ax * w0, p0.y + ay * w0, p0.z + az * w0); P[2].set(ex + ax * w1, ey + ay * w1, ez + az * w1); P[3].set(ex - ax * w1, ey - ay * w1, ez - az * w1); cvhQ(m, o + hoja, P, 0xffd9a0, k * .2 * cl(lejos / 14, .25, 1)); }
    /* charco */ const d0 = 2.2, d1 = d0 + 13 * (.4 + .6 * q.far[f]);
    for (let j = 0; j < CVH_NL; j++) for (let i = 0; i < CVH_NC; i++) { const pon = (w, u, l) => { const d = lerp(d0, d1, l), an = lerp(1.2, 4.6, l), lat = lx * (1 + l) + (u - .5) * an, X = p0.x + hx * d + c * lat, Z = p0.z + hz * d - s * lat; w.set(X, MUN.alt(X, Z) + .11, Z); }; pon(P[0], i / CVH_NC, j / CVH_NL); pon(P[1], (i + 1) / CVH_NC, j / CVH_NL); pon(P[2], (i + 1) / CVH_NC, (j + 1) / CVH_NL); pon(P[3], i / CVH_NC, (j + 1) / CVH_NL); cvhQ(m, o + 3 + j * CVH_NC + i, P, 0xffcf8c, k * .48); }
    /* encandilado: solo de frente, sin pared ni lomada en el medio */
    const dx = cam.x - p0.x, dy = cam.y - p0.y, dz = cam.z - p0.z, D = hyp(dx, dy, dz) || 1, frente = tramo((dx * hx + dz * hz) / D, .72, .985);
    if (q.veT === .2) { const r = v.caja.ray; v.caja.ray = 0; q.ve[f] = frente > 0 && D < 190 && rayo(p0.x, p0.y, p0.z, dx / D, dy / D, dz / D, D - .5) >= D - .51 ? 1 : 0; v.caja.ray = r; }
    q.gk[f] += ((q.ve[f] ? frente : 0) - q.gk[f]) * Math.min(1, dt * 7);
    const g = q.gk[f] * q.far[f] * q.enc, R_ = .3 + D * (.012 + .085 * g), ux = CAM.matrixWorld.elements, rx = ux[0], ry = ux[1], rz = ux[2], vx = ux[4], vy = ux[5], vz = ux[6], acerca = Math.min(1.2, D * .2), X = p0.x + dx / D * acerca, Y = p0.y + dy / D * acerca, Z = p0.z + dz / D * acerca;
    for (let j = 0; j < 4; j++) { const i = j === 1 || j === 2 ? 1 : -1, h = j > 1 ? 1 : -1; P[j].set(X + (rx * i + vx * h) * R_, Y + (ry * i + vy * h) * R_, Z + (rz * i + vz * h) * R_); }
    cvhQ(q.glare, f, P, 0xffe6b8, k > 0 ? (q.ve[f] ? .3 + .7 * g : 0) : 0);
    /* sin luz no se dibuja: una llamada menos */ if (!f) q.glare.visible = false; if (k > 0 && q.ve[f]) q.glare.visible = true;
  }
  /* farol trasero; con el freno puesto brilla más */ { const P = _cvQ, fr = q.freno > 0 ? 1 : .55; for (let j = 0; j < 4; j++) cvhW(v, .92 + (j === 1 || j === 2 ? .2 : -.2), .9 + (j > 1 ? .2 : -.2), -3.6, P[j]); cvhQ(m, 2 * n, P, 0xff2a14, q.enc > 0 ? fr : 0); }
  /* las del cuartel no se dibujan desde la otra punta de la ciudad */ m.visible = !q.cuartel || lejos < 175; if (!m.visible) q.glare.visible = false;
  for (const M of [m, q.glare]) { M.geometry.attributes.position.needsUpdate = true; M.geometry.attributes.color.needsUpdate = true; }
  const L = q.lamp; L.x = v.x + s * 10; L.z = v.z + c * 10; L.y = v.y + 1.3; L.r = hay ? 3 + 5 * Math.max(q.far[0], q.far[1]) : .01; /* con radio 0, colClaro daría NaN */
}
function cvhRompe(v, f) {
  const q = v.cvh; if (!q.far[f]) return; q.far[f] = 0; const p = cvhW(v, ...CVH_FARO[f]); SON.en('imp_vidrio', p.x, p.y, p.z, 1.3, .1);
  for (let i = 0; i < 14; i++) FX.f.pon(p.x, p.y, p.z, ra(-2, 2), ra(-.5, 2), ra(-2, 2), ra(.1, .3), .03, .02, 0xfff0c0, 1, -8);
  if (!q.avisado) { q.avisado = 1; UI.aviso(q.far[0] || q.far[1] ? 'Un faro menos' : 'El camión quedó a oscuras', 'Los faros se rompen a tiros', 3); }
}

/* ------------------------------------------------------------------ daño: lo que el jugador le acierta */
function cvhTiro(v, x, y, z) {
  const q = v.cvh, o = CAM.position; _cvD.set(x - o.x, y - o.y, z - o.z).normalize(); v.g.updateMatrixWorld(true);
  const pasa = (l, r) => { const p = cvhW(v, l[0], l[1], l[2], _cvB); if (hyp(p.x - x, p.y - y, p.z - z) > 2.2) return false; p.sub(o); const t = p.dot(_cvD); return t > 0 && p.addScaledVector(_cvD, -t).length() < r; };
  for (let f = 0; f < 2; f++) if (q.far[f] && pasa(CVH_FARO[f], .26)) return cvhRompe(v, f);
  for (let i = 0; i < 4; i++) if (!q.goma[i] && pasa(CVH_RUEDA[i], .42)) { q.goma[i] = 1; const p = cvhW(v, ...CVH_RUEDA[i]); SON.en('imp_metal1', p.x, p.y, p.z, .6, .1); SON.en('silbato', p.x, p.y, p.z, .12, .02); for (let k = 0; k < 8; k++) polvareda(p.x, p.y - .4, p.z, .5, 0x8a8478, ra(-1.5, 1.5), ra(-1.5, 1.5)); if (!q.avisoG) { q.avisoG = 1; UI.aviso('Cubierta en llanta', Math.abs(v.v) > .5 ? 'El camión pierde paso' : 'Quedó inclinado', 3); } return; }
  if (!q.muerto && pasa([0, 1.2, 2.2], .62)) { q.motor++; const p = cvhW(v, 0, 1.5, 2.5); for (let k = 0; k < 3; k++) FX.h.pon(p.x, p.y, p.z, ra(-.3, .3), ra(.6, 1.4), ra(-.3, .3), ra(.8, 1.6), .12, .8, 0xc8c8c2, .35, 0, .5);
    if (q.motor >= 5) { q.muerto = 1; v.via = null; v.hum = 1; if (!q.llego) v.roto = 1; /* el guion baja la tropa donde quedó */ humareda(p.x, p.y, p.z, .55, 0, 0xb4b2aa); SON.en('exmetal', p.x, p.y, p.z, .5); UI.aviso('Motor roto', 'El camión quedó ahí: sirve de reparo', 3); q.enc = .45; } }
}

/* ------------------------------------------------------------------ marcha: frena con tiempo, entra despacio y para donde dice */
function cvhMarcha(v, dt) {
  const q = v.cvh; q.freno = (q.freno || 0) - dt; if (!q.dest) return;
  const av = Math.abs(v.v), goma = q.goma.reduce((a, b) => a + b, 0);
  if (v.via && v.vi < v.via.length) {
    let falta = hyp(v.via[v.vi][0] - v.x, v.via[v.vi][1] - v.z); for (let i = v.vi + 1; i < v.via.length; i++) falta += hyp(v.via[i][0] - v.via[i - 1][0], v.via[i][1] - v.via[i - 1][1]);
    const u = Math.min(6.8, 1.2 + Math.sqrt(3.2 * Math.max(0, falta - 2.6))) * [1, .6, .42, .3, .3][goma];
    if (av > u + .25) q.freno = .2; v.vk = u / v.D.v * (v.vi === v.via.length - 1 && falta < 8 ? 2 : 1);   /* pasoVeh parte al medio el acelerador en los últimos 8 m */
  }
  if (av > 2) q.anduvo = 1;
  /* frenazo: se hinca, cruje y lo alcanza su propio polvo */
  if (q.anduvo && av < .2) { q.anduvo = 0; if (v.sp) v.sp.vp += .5; SON.en('cruje1', v.x, v.y + 1, v.z, .9); SON.en('blind', v.x, v.y + .5, v.z, .22, .1); const s = Math.sin(v.yaw), c = Math.cos(v.yaw); for (let i = 0; i < 12; i++) { const l = i % 2 ? 1 : -1; polvareda(v.x + c * l - s * ra(1.5, 4), v.y, v.z - s * l - c * ra(1.5, 4), .9, undefined, s * ra(.4, 1.8), c * ra(.4, 1.8)); } }
  if (!q.llego && v.via && v.vi >= v.via.length && av < .5) { q.llego = 1; v.roto = 1; /* el guion espera esta señal o quedar a 5 m del punto que escribió */ }
  if (av > 2.5 && (q.polvo = (q.polvo || 0) - dt) < 0 && CAL.v) { q.polvo = [.3, .16, .1][CAL.v]; const s = Math.sin(v.yaw), c = Math.cos(v.yaw), l = R() < .5 ? -1 : 1; polvareda(v.x + c * l - s * 3.4, v.y, v.z - s * l - c * 3.4, 1, undefined, -s, -c); }
}
/* cubiertas: la carrocería cae de ese lado (pasoVeh la vuelve a poner cada cuadro) */
function cvhInclina(v) {
  const G = v.cvh.goma; if (!(G[0] + G[1] + G[2] + G[3])) return; v.g.position.y -= .025 * (G[0] + G[1] + G[2] + G[3]); v.g.rotation.z += .04 * (G[1] + G[3] - G[0] - G[2]); v.g.rotation.x += .022 * (G[0] + G[1] - G[2] - G[3]);
}

/* ------------------------------------------------------------------ chofer: baja por la puerta que no da al tirador y se cubre detrás de la trompa */
function cvhChofer(v) {
  const e = soldado('uru', v.x, v.z, { yaw: v.yaw, arma: 'pistola', hp: 60 }); e.en = v; e.modo = 'banco'; e.mudo = 1; e.sinSom = 1; if (e.som) e.som.visible = false; return e;
}
function cvhPonChofer(v, dt) {
  const q = v.cvh, e = q.chof; if (!e) return; if (e.muerto || e.fuera) { e.en = null; q.chof = null; return; }
  if (q.sale === undefined) { const p = cvhW(v, -.4, .8, .4, _cvA); e.x = p.x; e.y = p.y; e.z = p.z; e.yaw = v.yaw; e.g.position.copy(p); e.g.rotation.y = v.yaw; if (e.lej > 38) e.g.visible = false;
    if (q.baja && Math.abs(v.v) < .1 && (q.tBaja += dt) > .7) { const c = Math.cos(v.yaw), s = Math.sin(v.yaw); q.lado = -(sgn((JUG.x - v.x) * c - (JUG.z - v.z) * s) || 1); q.sale = 0; levantaPose(e); e.modo = null; e.modoA = null; SON.en('cruje1', v.x, v.y + 1, v.z, .5); }
  } else { q.sale += dt / .9; const k = Math.min(1, q.sale), l = q.lado, p = cvhW(v, lerp(-.4, 1.6 * l, k), 0, lerp(.4, .7, k), _cvA), ys = suelo(p.x, p.z), y = lerp(v.y + .8, ys, tramo(k, .2, .9));
    e.x = p.x; e.z = p.z; e.y = y; e.yaw = v.yaw + HP * l * tramo(k, 0, .5); e.vf = 1.1; e.g.position.set(p.x, y, p.z); e.g.rotation.y = e.yaw;
    if (k >= 1) { q.chof = null; e.en = null; e.mudo = 0; e.sinSom = 0; if (e.som) e.som.visible = true; e.y = ys; e.dx = undefined; e.ruta = null; const t = cvhW(v, 1.7 * l, 0, 1.9, _cvB); e.orden = { t: 'def', x: t.x, z: t.z, r: 2 }; } }
}

/* ------------------------------------------------------------------ alta de cada camión */
function cvhAlta(v, o) {
  const q = v.cvh = { far: [1, 1], enc: 1, goma: [0, 0, 0, 0], motor: 0, quieto: 0, tBaja: 0 }; CVH.L.push(v); v.g.updateMatrixWorld(true);
  if (o.via) {
    const n = CVH.L.filter((w) => w.cvh.dest).length, via = v.via.map((p) => p.slice()), fin = via[via.length - 1];
    /* el segundo para detrás del primero, no encima */ for (const w of CVH.L) if (w !== v && w.cvh.dest && hyp(w.cvh.dest[0] - fin[0], w.cvh.dest[1] - fin[1]) < 10) { const a = via[via.length - 2] || [v.x, v.z], d = hyp(a[0] - w.cvh.dest[0], a[1] - w.cvh.dest[1]) || 1; fin[0] = w.cvh.dest[0] + (a[0] - w.cvh.dest[0]) / d * 9.5; fin[1] = w.cvh.dest[1] + (a[1] - w.cvh.dest[1]) / d * 9.5; }
    v.via = via; q.dest = fin; q.chof = cvhChofer(v);
    /* el segundo ya sabe que le tiran: faros tapados a la mitad, y los apaga al parar */ if (n) { q.far = [.34, .34]; q.tapado = 1; }
  } else { q.cuartel = CVH.L.filter((w) => w.cvh.cuartel).length + 1; q.far = q.cuartel === 2 ? [.85, .85] : [0, 0]; /* el segundo (más cerca de la esquina) es el que está en marcha */ }
  cvhLuces(v);
}
{ const v0 = vehiculo; vehiculo = function (tipo, x, z, yaw, o) { const v = v0(tipo, x, z, yaw, o); if (tipo === 'camion' && cvhEn()) cvhAlta(v, o || {}); return v; };
  const d0 = danoVeh; danoVeh = function (v, d, t, x, y, z, por) { if (v.cvh && t === 'bala' && por === JUG && x !== undefined && v.hp > 0) cvhTiro(v, x, y, z); return d0(v, d, t, x, y, z, por); };
  /* bajada: siempre por la culata, de a uno, aunque se la mire de lejos. Los muertos quedan en la caja */
  const b0 = bajarCamion; bajarCamion = function (v, fn) {
    if (!v.cvh) return b0(v, fn); const q = v.cvh, G = (v.gente || []).filter((p) => !p.e.muerto && p.e.en === v); v.gente = (v.gente || []).filter((p) => p.e.muerto); q.baja = 1; if (q.tapado) q.apaga = RELOJ + 1.2;
    /* primero los del fondo de la culata */ G.sort((a, b) => a.z - b.z).forEach((p, i) => { const l = p.x < 0 ? -1 : 1; bajaDe(v, p.e, i, { x: p.x, z: p.z, y0: 1.0, gi: p.a, dir: -1, zs: -3.22, xs: l * .42, ab: 2.1 + (i % 4 > 1 ? .9 : 0), lar: 1.15 + (i % 3) * .4, vel: 1.45, h: .72, esp: .3 + i * .5, techo: 1, alto: 1, fn }); });
  };
  const x0 = vaciar; vaciar = function (...a) { CVH.L.length = 0; CVH.botes = CVH.carga = null; return x0(...a); }; }

/* ------------------------------------------------------------------ cuartel: un motor en marcha y un hombre que carga, para leerlo desde la esquina donde se cuenta */
function cvhCuartel() {
  const [v] = CVH.L.filter((w) => w.cvh.cuartel === 2); if (!v || CVH.carga) return;
  v.g.updateMatrixWorld(true); /* carga por el costado que mira a la esquina: la garita tapa la culata */ const cola = cvhW(v, 1.55, 0, -.9), pila = [cola.x + 3.2, cola.z + .9], y = MUN.alt(...pila), K = CVH.carga = { v, k: 0, t: 0, lleva: 0 };
  const n0 = MUN.g.children.length, mat = new T.MeshLambertMaterial({ color: 0x8a6c42 }), pila3 = new T.InstancedMesh(gB, mat, 3), M = new T.Object3D(); DESECHO.add(pila3); M.scale.set(.62, .34, .4); MUN.g.add(pila3);
  [[0, .17, 0, .1], [.7, .17, .15, -.2], [.2, .52, .05, .35]].forEach(([dx, dy, dz, r], i) => { M.position.set(pila[0] + .3 + dx, y + dy, pila[1] - .7 + dz); M.rotation.y = r; M.updateMatrix(); pila3.setMatrixAt(i, M.matrix); });
  caja(pila[0] + .65, pila[1] - .62, 1.5, .7, y, y + .7, 0, { cub: 1, tipo: 'madera' });
  colFarolPiso(pila[0] - .2, pila[1] + 1.1);
  K.cosas = MUN.g.children.slice(n0);
  const e = K.e = soldado('uru_mar', pila[0], pila[1], { arma: null, hp: 60, yaw: v.yaw }); e.mudo = 1; K.pts = [pila, [cola.x, cola.z]];
  K.caja = new T.Mesh(gB, mat); K.caja.scale.set(.62, .34, .4); K.caja.position.set(-.2, 1.56, -.02); K.caja.rotation.y = HP; K.caja.visible = false; e.g.add(K.caja);
}
function cvhCargar(dt) {
  const K = CVH.carga, e = K && K.e; if (K) { const cerca_ = hyp(CAM.position.x - K.v.x, CAM.position.z - K.v.z) < 175; for (const o of K.cosas) o.visible = cerca_; } if (!e) return; if (e.muerto || e.fuera || VIG.al) { K.caja.visible = false; if (!e.muerto) e.mudo = 0; K.e = null; return; }
  const [x, z] = K.pts[K.k]; if (hyp(e.x - x, e.z - z) < .9) { if ((K.t += dt) > 1.1) { K.t = 0; K.caja.visible = !K.k; K.k ^= 1; SON.en('madera2', e.x, e.y + 1, e.z, .25, .15); } }
  e.vetado = 0; e.orden = { t: 'def', x, z, r: .5 }; e.vMax = 1.1; if (hyp(e.x - x, e.z - z) >= .9) irA(e, x, z);
}
/* el que está en marcha tiembla y larga humo: se ve desde los sesenta metros */
function cvhEnMarcha(v, dt) {
  const q = v.cvh; if (q.cuartel !== 2) return; v.g.position.y += Math.sin(RELOJ * 43) * .007; v.g.rotation.z += Math.sin(RELOJ * 29) * .003;
  if ((q.humo = (q.humo || 0) - dt) < 0) { q.humo = .14; const p = cvhW(v, -.7, .45, -3.5, _cvA), s = Math.sin(v.yaw), c = Math.cos(v.yaw); FX.h.pon(p.x, p.y, p.z, -s * ra(.6, 1.2), ra(.2, .5), -c * ra(.6, 1.2), ra(1.4, 2.4), .12, ra(.9, 1.3), 0x8a8782, .3, .2, .8); }
}

/* ------------------------------------------------------------------ botes amarrados al muelle: cabecean con el río y tiran de la soga */
const CVH_AGUA = -1.9, CVH_BOTES = [['n_bote', -34, -329, .08, 1.5], ['c_pesquero', -26.2, -340, 3.2, 2.2], ['n_bote', -33.8, -352, -.12, 1.5]];
function cvhBotes() {
  if (CVH.botes || !CAB.n_bote) return; CVH.botes = []; const soga = new Float32Array(CVH_BOTES.length * 6);
  for (const [nom, x, z, ry, largo] of CVH_BOTES) {
    if (!CAB[nom]) continue; const m = modelo(nom), B = new T.Box3().setFromObject(m), tam = B.getSize(new T.Vector3()), e = largo * 2.2 / (Math.max(tam.x, tam.z) || 1), g = new T.Group(), alto = tam.y * e; m.scale.multiplyScalar(e); m.position.set(-(B.min.x + B.max.x) / 2 * e, -B.min.y * e - alto * .3, -(B.min.z + B.max.z) / 2 * e); g.add(m); g.position.set(x, CVH_AGUA, z);
    const giro = tam.x > tam.z ? HP : 0; g.rotation.y = ry + giro; MUN.g.add(g); caja(x, z, Math.min(tam.x, tam.z) * e, Math.max(tam.x, tam.z) * e, CVH_AGUA - .3, CVH_AGUA + alto * .7, ry, { tipo: 'madera', piso: 0 });
    CVH.botes.push({ g, x, z, ry: ry + giro, eje: giro ? 'z' : 'x', largo: Math.max(tam.x, tam.z) * e, f: CVH.botes.length * 2.1 });
  }
  const gs = new T.BufferGeometry(); gs.setAttribute('position', new T.BufferAttribute(soga, 3)); gs.propia = 1; const L = CVH.soga = new T.LineSegments(gs, new T.LineBasicMaterial({ color: 0x8a7c5e })); L.frustumCulled = false; MUN.g.add(L);
}
function cvhMece(t) {
  const P = CVH.soga.geometry.attributes.position.array;
  CVH.botes.forEach((b, i) => { const a = t * 1.25 + b.f, g = b.g; g.position.set(b.x + Math.sin(a * .53) * .12, CVH_AGUA + Math.sin(a) * .07, b.z + Math.sin(a * .41 + 1) * .2); g.rotation.set(0, b.ry + Math.sin(a * .37) * .05, 0); g.rotation[b.eje === 'x' ? 'x' : 'z'] = Math.sin(a * .8 + 2) * .03; g.rotation[b.eje === 'x' ? 'z' : 'x'] = Math.sin(a * 1.1) * .055;
    const lado = sgn(-30 - b.x); P.set([g.position.x + lado * .3, g.position.y + .45, g.position.z + b.largo * .38, -30 - lado * 1.5, .2, g.position.z + b.largo * .38 + .3], i * 6); });
  CVH.soga.geometry.attributes.position.needsUpdate = true;
}

/* ------------------------------------------------------------------ un solo paso, después del mundo: pasoVeh ya puso cada carrocería */
function cvhPaso(dt) {
  if (!cvhEn()) return;
  if (JUEGO.fase === 3) { cvhCuartel(); cvhCargar(dt); cvhBotes(); if (CVH.botes) { const vis = hyp(CAM.position.x + 30, CAM.position.z + 340) < 170; for (const b of CVH.botes) b.g.visible = vis; CVH.soga.visible = vis; if (vis) cvhMece(RELOJ); } }
  else if (CVH.carga) CVH.carga = null;
  for (let i = 0; i < CVH.L.length; i++) {
    const v = CVH.L[i], q = v.cvh; if (v.fuera) continue;
    cvhMarcha(v, dt); cvhEnMarcha(v, dt); cvhInclina(v); v.g.updateMatrixWorld(true); cvhPonChofer(v, dt);
    if (q.apaga && RELOJ > q.apaga) { q.apaga = 0; q.enc = 0; SON.en('tecla', v.x, v.y + 1, v.z, .2); }
    /* parado, da reparo de verdad: puestos de cobertura alrededor de la caja */ if (Math.abs(v.v) > .15) q.quieto = 0; else if (!q.cub && !q.cuartel && q.dest && (q.llego || q.baja || q.muerto) && (q.quieto += dt) > 1.6) { q.cub = 1; v.caja.cub = 1; v.caja.mov = 0; cubiertas(v.caja); }
    cvhPasoLuces(v, dt);
  }
}
{ const p0 = pasoVeh; pasoVeh = function (dt) { p0(dt); if (CVH.L.length || cvhEn()) cvhPaso(dt); }; }
