/* P-28 · marcha por cambios, dirección con radio de giro, frenos, suspensión con resorte y torreta a mano con tambores de 150.
   Del Reibel de 7,5 mm está documentado el tambor; velocidad, empuje, dotación y tiempos son estimados para un semioruga liviano de esa época */
'use strict';
const CAMB = [[0, 3.1, 2], [2.4, 5.6, 1.35], [4.8, 8.4, .85], [7.4, 99, .5]];   /* baja a la anterior, sube a la siguiente, empuje m/s² */
const EJE = 2.15, RUG = (x, z) => .013 * Math.sin(x * 1.9 + z * .7) * Math.sin(z * 1.3 - x * .4) + .005 * Math.sin(x * 6 + z * 5);
const nuevaFis = () => ({ m: 0, cam: 0, dir: 0, gas: 0, vA: 0, ax: 0, gy: 0, y: null, vy: 0, p: 0, vp: 0, r: 0, vr: 0, gr: 0 }), nuevoTam = () => ({ b: 150, r: 11, rec: 0 }), REC_T = 5.5;
/* velocidad: vo es la que pide el conductor. El jugador que suelta el acelerador rueda; el que tira para atrás frena */
function marcha(v, vo, gi, dt, jug) {
  const S = v.sus, av = Math.abs(v.v), s = sgn(v.v), pide = Math.abs(vo) > .1, contra = pide && av > .3 && sgn(vo) !== s; let a = 0; S.gas = 0;
  if (v.est !== 'ok') a = -s * 3.2; else if (contra || !jug && av > Math.abs(vo) + .35) a = -s * 4.6; else if (pide && av < Math.abs(vo)) {
    if (S.cam > 0) S.cam -= dt; else { const c = CAMB[vo < 0 ? 0 : S.m]; S.gas = 1; a = sgn(vo) * c[2] * (v.hum ? .7 : 1) * (1 - .55 * v.averia.motor); if (vo > 0) { if (av > c[1]) { S.m++; S.cam = .42; } else if (av < c[0]) S.m--; } }
  } else if (av > .02) a = -s * (.7 + av * .16);   /* freno motor */
  if (av > .3) a += 7 * Math.sin(v.cab || 0) * s * s; const n = v.v + a * dt; v.v = !contra && a * v.v < 0 && n * v.v < 0 ? 0 : S.gas && Math.abs(n) > Math.abs(vo) ? vo : n; if (av < 2) S.m = 0; else while (S.m && av < CAMB[S.m][0]) S.m--;
  /* dirección: 30° de tope, menos cuanto más rápido va; el volante tarda en llegar */ const t = cl(gi, -1, 1) * Math.min(.52, Math.atan(3 * EJE / Math.max(.1, v.v * v.v))); S.dir += cl(t - S.dir, -dt * 1.1, dt * 1.1); S.gy = v.v * Math.tan(S.dir) / EJE; v.yaw += S.gy * dt; v.v -= v.v * Math.abs(S.dir) * .16 * dt; v.giro = S.dir / .52;
}
/* chasis pegado al suelo, ruedas que copian el bache y casco colgado de resortes: cabecea, se hunde y se inclina */
function suspension(v, dt) {
  const S = v.sus, P = v.g.p, s = Math.sin(v.yaw), c = Math.cos(v.yaw), h = (lx, lz) => { const x = v.x + s * lz + c * lx, z = v.z + c * lz - s * lx; return suelo(x, z, v.y) + RUG(x, z); }, a = h(.7, 1.28), b = h(-.7, 1.28), d = h(.74, -.9), e = h(-.74, -.9), yF = (a + b) / 2, yB = (d + e) / 2, y = yB + (yF - yB) * .41, k = Math.min(1, dt * 14);
  if (S.y === null) { v.y = S.y = y; S.vA = v.v; } dt = Math.min(dt, .04); v.y += (y - v.y) * k; v.cab = (v.cab || 0) + (Math.atan2(yB - yF, 2.18) - (v.cab || 0)) * k; S.gr += (Math.atan2(d - e, 1.48) - S.gr) * k;
  S.ax += (cl((v.v - S.vA) / Math.max(dt, .001), -8, 8) - S.ax) * Math.min(1, dt * 9); S.vA = v.v;
  /* el casco siente el empedrado más que el chasis */ const q = (lx, lz) => RUG(v.x + s * lz + c * lx, v.z + c * lz - s * lx), qF = q(0, 1.28), qB = q(0, -.9), qL = q(.74, .2) - q(-.74, .2);
  S.vy += ((y + (qF + qB) * .9 - S.y) * 100 - S.vy * 6.5) * dt; S.y += S.vy * dt; const pO = v.cab - S.ax * .013 + (qB - qF) * .7, rO = S.gr + v.v * S.gy * .015 + qL * .8 - v.lado * v.averia.rodado * .06; S.vp += ((pO - S.p) * 74 - S.vp * 5) * dt; S.p += S.vp * dt; S.vr += ((rO - S.r) * 84 - S.vr * 5.4) * dt; S.r += S.vr * dt;
  if (Math.abs(S.y - v.y) > .07) { S.y = v.y + cl(S.y - v.y, -.07, .07); S.vy *= .5; } S.p = v.cab + cl(S.p - v.cab, -.1, .1); S.r = S.gr + cl(S.r - S.gr, -.1, .1);
  v.g.position.set(v.x, v.y, v.z); v.g.rotation.set(v.cab, v.yaw, S.gr, 'YXZ'); P.casco.position.y = S.y - v.y + (v.est === 'abandonado' ? 0 : Math.sin(RELOJ * 31) * .003); P.casco.rotation.set(S.p - v.cab, 0, S.r - S.gr);
  const w = (n, q) => { P[n].position.y = .42 + cl(q - yF, -.06, .08); }; w('dirD', a); w('dirI', b);
}
/* dp, dr: hacia dónde empuja (un cañonazo levanta la trompa); sin ellos, al azar */
function golpeSus(v, f, dp, dr) { const S = v.sus || v.sp; if (!S) return; const a = dp === undefined; S.vp += (a ? (R() - .5) * 2 : -dp) * f; S.vr += (a ? (R() - .5) * 2 : dr) * f; if (v.sus) S.vy += f * .25; }
function cambiaTambor(v) { const A = v.tam; if (!A || A.rec > 0 || A.b >= (A.cap || 150) || A.r <= 0) return; A.rec = A.T || REC_T; A.s = 0; }
/* un hombre solo gira la torreta, apunta y cambia los tambores */
function torretaP28(v, dt, jug) {
  const D = v.D, S = v.sus, A = v.tam, b = v.obj && RELOJ - v.objT < 2.5 ? v.obj : null, s = Math.sin(v.yaw), c = Math.cos(v.yaw), gx = v.x - s * .1, gy = v.y + 1.95, gz = v.z - c * .1, av = Math.abs(v.v);
  if (A.rec > 0) { const t = REC_T - A.rec; A.rec -= dt; for (const [q, n] of [[.3, 'rec_a'], [2.6, 'rec_b'], [4.8, 'rec_c']]) if (A.s < q && t >= q) { A.s = q + .001; if (hyp(v.x - CAM.position.x, v.z - CAM.position.z) < 25) SON.en(n, gx, gy, gz, .8); } if (A.rec <= 0) { A.b = 150; if (jug) A.r--; } } else if (A.b <= 0 || A.b < 45 && RELOJ - (v.objT || 0) > 3.5 && !JUG.fuego) cambiaTambor(v);
  /* blanco: el que marcó el jugador, el que ve el artillero, o donde mira la cámara mientras se mantiene FUEGO */ v.fT = jug && JUG.fuego ? (v.fT || 0) + dt : 0; const man = jug && v.fT > .25 && !(b && b === v.marca && RELOJ - v.marcaT < 5); let ty = 0, tp = 0, Q = 60, tx, tyy, tz;
  if (man) { const d = CAM.getWorldDirection(_vc), q = JUG.vista ? 0 : 6.5, o = CAM.position, x = o.x + d.x * q, y = o.y + d.y * q, z = o.z + d.z * q, L = Math.max(8, rayo(x, y, z, d.x, d.y, d.z, 160, v.caja)); tx = x + d.x * L; tyy = y + d.y * L; tz = z + d.z * L; } else if (b) { tx = b.x; tz = b.z; tyy = b === JUG ? CAM.position.y - .3 : b.esVeh ? b.y + 1.1 : pecho(b); }
  if (tx !== undefined) { Q = hyp(tx - gx, tz - gz); ty = angD(v.yaw, Math.atan2(tx - gx, tz - gz)); tp = Math.atan2(tyy - gy, Q); } else if (jug) ty = angD(v.yaw, JUG.camY + PI);
  /* manivela: 32° por segundo, con arranque y freno; compensa el giro del casco hasta donde le da */ const da = angD(v.turY, ty), om = uruGiro(v, .56), od = cl(da * 4.5 - S.gy, -om, om); v.tv = (v.tv || 0) + cl(od - (v.tv || 0), -dt * 1.7, dt * 1.7); v.turY = angD(0, v.turY + v.tv * dt);
  const ct = Math.cos(v.turY), st = Math.sin(v.turY); tp = A.rec > 0 ? .2 : cl(tp + S.p * ct - S.r * st, -.24, .42); v.gunP += cl((tp - v.gunP) * Math.min(1, dt * 7), -dt * .8, dt * .8);
  v.cal = (v.cal || 0) * Math.exp(-dt * 1.5); v.sig = .0045 + av * .0011 + Math.abs(v.tv) * .006 + (Math.abs(S.vp) + Math.abs(S.vr)) * .012 + v.cal + v.averia.tirador * .012; v.rT = Math.max((v.rT || 0) - dt, -dt); v.cdT -= dt; if (v.gRet) { v.gRet *= Math.exp(-dt * 26); if (v.gz === undefined) v.gz = v.gun.position.z; v.gun.position.z = v.gz - v.gRet * .025; }
  if (v.mudo || A.rec > 0 || A.b <= 0 || !man && !b) return; const er = Math.abs(da); if (er > (v.raf > 0 ? .1 : .045)) { if (er > .2) v.raf = 0; return; }
  if (!man) { if (v.raf <= 0) { if (v.cdT > 0) return; v.raf = 8 + R() * 8 | 0; } } if (v.rT > 0) return;
  v.rT += .08; A.b--; v.cal = Math.min(.012, v.cal + .0007); v.gRet = 1; S.vp -= .012 * ct; S.vr -= .008 * st; const B = bocaV(v, _vb), ox = B.x, oy = B.y, oz = B.z; SON.en(D.mgS, ox, oy, oz, jug ? 1 : .8, .03);
  if (man) { const e = v.gun.matrixWorld.elements, l = hyp(e[8], e[9], e[10]) || 1, X = e[8] / l, Y = e[9] / l, Z = e[10] / l; tiroNPC(v, ox, oy, oz, ox + X * 80, oy + Y * 80, oz + Z * 80, 0, 14, v.b, null); fogonazo(ox, oy, oz, X, Y, Z, 1); return; }
  const r = b.esVeh ? 1.1 : .38, w = v.sig * Q, p = (1 - Math.exp(-r * r / (2 * w * w))) * (b === JUG ? .12 * DIF.k * (v.pj || 1) * (RELOJ - JUG.expT < 1.3 ? .3 : 1) : b.inm ? .08 : jug ? .55 : .3); tiroNPC(v, ox, oy, oz, tx, tyy, tz, p, jug ? 13 : 8, v.b, b); fogonazo(ox, oy, oz, (tx - ox) / Q, 0, (tz - oz) / Q, 1); if (--v.raf <= 0) v.cdT = ra(1.2, 2.3) * (jug ? .65 : 1) * (1 + v.averia.tirador);
}

/* ------------------------------------------------------------------ lo que se ve de cerca: interior detrás de las puertas, vidrio y reflector en los faros, y una banda de rodado por lado */
let _p28I = null, _p28F = null, _p28L = null;
/* puesto de conducción visto por la puerta: casi todo en sombra, con la luz que entra por el vano */
function matInterior() { if (_p28I) return _p28I; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), G = x.createLinearGradient(0, 0, 0, 128); G.addColorStop(0, '#22251f'); G.addColorStop(.45, '#585d4c'); G.addColorStop(1, '#2c2a22'); x.fillStyle = G; x.fillRect(0, 0, 128, 128); const r = (X, Y, w, h, k) => { x.fillStyle = k; x.fillRect(X, Y, w, h); }, o = (X, Y, a, k, l) => { x.beginPath(); x.arc(X, Y, a, 0, 7); if (l) { x.strokeStyle = k; x.lineWidth = l; x.stroke(); } else { x.fillStyle = k; x.fill(); } };
  for (const X of [30, 96]) { r(X, 0, 7, 128, '#6a7058'); r(X + 7, 0, 3, 128, '#1c1e18'); for (let Y = 8; Y < 128; Y += 15) o(X + 3.5, Y, 1.8, '#a9ac94'); } r(0, 22, 128, 5, '#6a7058'); r(0, 27, 128, 2, '#1c1e18');
  /* tambores de repuesto en su estante */ for (let i = 0; i < 3; i++) { o(46 + i * 19, 42, 9, '#2a2c2a'); o(46 + i * 19, 42, 9, '#8d8f84', 1.6); o(46 + i * 19, 42, 3, '#77796e'); } r(34, 52, 62, 3, '#8a8a72');
  /* volante, columna, palanca */ o(44, 78, 20, '#121311', 5); o(44, 76, 20, '#6b6450', 1.5); x.strokeStyle = '#1a1b18'; x.lineWidth = 4; for (const a of [-1.57, .5, 2.6]) { x.beginPath(); x.moveTo(44, 78); x.lineTo(44 + Math.cos(a) * 19, 78 + Math.sin(a) * 19); x.stroke(); } o(44, 78, 4, '#9a8a58'); x.beginPath(); x.moveTo(68, 108); x.lineTo(76, 66); x.stroke(); o(76, 66, 4.5, '#8c7a50');
  /* asiento de cuero y piso de chapa estriada */ r(72, 66, 34, 40, '#6a4426'); r(75, 69, 28, 34, '#7d5330'); for (let Y = 74; Y < 100; Y += 8) r(75, Y, 28, 1.5, '#4a2e18'); r(68, 106, 46, 8, '#553820'); r(0, 114, 128, 14, '#3a3b34'); for (let X = 2; X < 128; X += 9) r(X, 117, 5, 2, '#6c6d60');
  { const S = x.createRadialGradient(64, 84, 26, 64, 70, 84); S.addColorStop(0, 'rgba(0,0,0,0)'); S.addColorStop(1, 'rgba(0,0,0,.72)'); x.fillStyle = S; x.fillRect(0, 0, 128, 128); }
  const t = new T.CanvasTexture(c); return (_p28I = new T.MeshBasicMaterial({ map: t, color: 0xb8b4a8 })); }
/* reflector: cromo en anillos, lámpara y un reflejo del cielo en el vidrio */
function matFaro() { if (_p28F) return _p28F; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), G = x.createRadialGradient(32, 36, 2, 32, 32, 32); for (const [k, q] of [[0, '#fff6d2'], [.12, '#d8c98c'], [.2, '#4e5254'], [.42, '#b9c0c4'], [.55, '#5d6468'], [.72, '#a8b2b8'], [.9, '#3c4246'], [1, '#22262a']]) G.addColorStop(k, q); x.fillStyle = G; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(30,34,38,.28)'; x.lineWidth = 1; for (let i = 8; i < 60; i += 7) { x.beginPath(); x.moveTo(i, 2); x.lineTo(i, 62); x.stroke(); } x.strokeStyle = 'rgba(235,244,255,.75)'; x.lineWidth = 3.5; x.lineCap = 'round'; x.beginPath(); x.arc(32, 32, 24, 3.6, 4.7); x.stroke(); x.fillStyle = '#e8f0ff'; x.beginPath(); x.arc(21, 19, 2.6, 0, 7); x.fill();
  return (_p28F = new T.MeshLambertMaterial({ map: new T.CanvasTexture(c), emissive: 0x151512 })); }
function vesteP28(G) {
  const P = G.p, casco = P.casco;
  for (const m of casco.children) if (m.isMesh && m.material === MNEG_) m.material = matInterior();
  /* lentes de los faros sobre el disco liso, con su aro: las dos en una sola malla */
  if (!_p28L) { const partes = []; for (const k of [-1, 1]) { const d = new T.CircleGeometry(.1, 18); d.translate(k * .54, 1.14, 1.722); partes.push(d); } const P_ = [], N = [], U = [], I = []; let n = 0; for (const d of partes) { P_.push(...d.attributes.position.array); N.push(...d.attributes.normal.array); U.push(...d.attributes.uv.array); for (const i of d.index.array) I.push(i + n); n += d.attributes.position.count; d.dispose(); } _p28L = new T.BufferGeometry(); _p28L.setAttribute('position', new T.Float32BufferAttribute(P_, 3)); _p28L.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); _p28L.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); _p28L.setIndex(I); }
  casco.add(new T.Mesh(_p28L, matFaro()));
  /* la segunda banda tiene su propia textura para correr distinto en las curvas */
  const bandas = G.children.filter((m) => m.isMesh && m.material.map === P.mo); if (bandas.length === 2) { P.mo2 = P.mo.clone(); P.mo2.needsUpdate = true; bandas[1].material = bandas[1].material.clone(); bandas[1].material.map = P.mo2; }
}
