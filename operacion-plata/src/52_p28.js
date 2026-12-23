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
    if (S.cam > 0) S.cam -= dt; else { const c = CAMB[vo < 0 ? 0 : S.m]; S.gas = 1; a = sgn(vo) * c[2] * (v.hum ? .7 : 1); if (vo > 0) { if (av > c[1]) { S.m++; S.cam = .42; } else if (av < c[0]) S.m--; } }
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
  S.vy += ((y + (qF + qB) * .9 - S.y) * 100 - S.vy * 6.5) * dt; S.y += S.vy * dt; const pO = v.cab - S.ax * .013 + (qB - qF) * .7, rO = S.gr + v.v * S.gy * .015 + qL * .8; S.vp += ((pO - S.p) * 74 - S.vp * 5) * dt; S.p += S.vp * dt; S.vr += ((rO - S.r) * 84 - S.vr * 5.4) * dt; S.r += S.vr * dt;
  if (Math.abs(S.y - v.y) > .07) { S.y = v.y + cl(S.y - v.y, -.07, .07); S.vy *= .5; } S.p = v.cab + cl(S.p - v.cab, -.1, .1); S.r = S.gr + cl(S.r - S.gr, -.1, .1);
  v.g.position.set(v.x, v.y, v.z); v.g.rotation.set(v.cab, v.yaw, S.gr, 'YXZ'); P.casco.position.y = S.y - v.y + (v.est === 'abandonado' ? 0 : Math.sin(RELOJ * 31) * .003); P.casco.rotation.set(S.p - v.cab, 0, S.r - S.gr);
  const w = (n, q) => { P[n].position.y = .42 + cl(q - yF, -.06, .08); }; w('dirD', a); w('dirI', b);
}
function golpeSus(v, f) { const S = v.sus; if (!S) return; S.vp += (R() - .5) * 2 * f; S.vr += (R() - .5) * 2 * f; S.vy += f * .25; }
function cambiaTambor(v) { const A = v.tam; if (!A || A.rec > 0 || A.b >= 150 || A.r <= 0) return; A.rec = REC_T; A.s = 0; }
/* un hombre solo gira la torreta, apunta y cambia los tambores */
function torretaP28(v, dt, jug) {
  const D = v.D, S = v.sus, A = v.tam, b = v.obj && RELOJ - v.objT < 2.5 ? v.obj : null, s = Math.sin(v.yaw), c = Math.cos(v.yaw), gx = v.x - s * .1, gy = v.y + 1.95, gz = v.z - c * .1, av = Math.abs(v.v);
  if (A.rec > 0) { const t = REC_T - A.rec; A.rec -= dt; for (const [q, n] of [[.3, 'rec_a'], [2.6, 'rec_b'], [4.8, 'rec_c']]) if (A.s < q && t >= q) { A.s = q + .001; if (hyp(v.x - CAM.position.x, v.z - CAM.position.z) < 25) SON.en(n, gx, gy, gz, .8); } if (A.rec <= 0) { A.b = 150; if (jug) A.r--; } } else if (A.b <= 0 || A.b < 45 && RELOJ - (v.objT || 0) > 3.5 && !JUG.fuego) cambiaTambor(v);
  /* blanco: el que marcó el jugador, el que ve el artillero, o donde mira la cámara mientras se mantiene FUEGO */ v.fT = jug && JUG.fuego ? (v.fT || 0) + dt : 0; const man = jug && v.fT > .25 && !(b && b === v.marca && RELOJ - v.marcaT < 5); let ty = 0, tp = 0, Q = 60, tx, tyy, tz;
  if (man) { const d = CAM.getWorldDirection(_vc), q = JUG.vista ? 0 : 6.5, o = CAM.position, x = o.x + d.x * q, y = o.y + d.y * q, z = o.z + d.z * q, L = Math.max(8, rayo(x, y, z, d.x, d.y, d.z, 160, v.caja)); tx = x + d.x * L; tyy = y + d.y * L; tz = z + d.z * L; } else if (b) { tx = b.x; tz = b.z; tyy = b === JUG ? CAM.position.y - .3 : b.esVeh ? b.y + 1.1 : pecho(b); }
  if (tx !== undefined) { Q = hyp(tx - gx, tz - gz); ty = angD(v.yaw, Math.atan2(tx - gx, tz - gz)); tp = Math.atan2(tyy - gy, Q); } else if (jug) ty = angD(v.yaw, JUG.camY + PI);
  /* manivela: 32° por segundo, con arranque y freno; compensa el giro del casco hasta donde le da */ const da = angD(v.turY, ty), od = cl(da * 4.5 - S.gy, -.56, .56); v.tv = (v.tv || 0) + cl(od - (v.tv || 0), -dt * 1.7, dt * 1.7); v.turY = angD(0, v.turY + v.tv * dt);
  const ct = Math.cos(v.turY), st = Math.sin(v.turY); tp = A.rec > 0 ? .2 : cl(tp + S.p * ct - S.r * st, -.24, .42); v.gunP += cl((tp - v.gunP) * Math.min(1, dt * 7), -dt * .8, dt * .8);
  v.cal = (v.cal || 0) * Math.exp(-dt * 1.5); v.sig = .0045 + av * .0011 + Math.abs(v.tv) * .006 + (Math.abs(S.vp) + Math.abs(S.vr)) * .012 + v.cal; v.rT = Math.max((v.rT || 0) - dt, -dt); v.cdT -= dt; if (v.gRet) { v.gRet *= Math.exp(-dt * 26); if (v.gz === undefined) v.gz = v.gun.position.z; v.gun.position.z = v.gz - v.gRet * .025; }
  if (v.mudo || A.rec > 0 || A.b <= 0 || !man && !b) return; const er = Math.abs(da); if (er > (v.raf > 0 ? .1 : .045)) { if (er > .2) v.raf = 0; return; }
  if (!man) { if (v.raf <= 0) { if (v.cdT > 0) return; v.raf = 8 + R() * 8 | 0; } } if (v.rT > 0) return;
  v.rT += .08; A.b--; v.cal = Math.min(.012, v.cal + .0007); v.gRet = 1; S.vp -= .012 * ct; S.vr -= .008 * st; const B = bocaV(v, _vb), ox = B.x, oy = B.y, oz = B.z; SON.en(D.mgS, ox, oy, oz, jug ? 1 : .8, .03);
  if (man) { const e = v.gun.matrixWorld.elements, l = hyp(e[8], e[9], e[10]) || 1, X = e[8] / l, Y = e[9] / l, Z = e[10] / l; tiroNPC(v, ox, oy, oz, ox + X * 80, oy + Y * 80, oz + Z * 80, 0, 14, v.b, null); fogonazo(ox, oy, oz, X, Y, Z, 1); return; }
  const r = b.esVeh ? 1.1 : .38, w = v.sig * Q, p = (1 - Math.exp(-r * r / (2 * w * w))) * (b === JUG ? .12 * DIF.k * (v.pj || 1) * (RELOJ - JUG.expT < 1.3 ? .3 : 1) : b.inm ? .08 : jug ? .55 : .3); tiroNPC(v, ox, oy, oz, tx, tyy, tz, p, jug ? 13 : 8, v.b, b); fogonazo(ox, oy, oz, (tx - ox) / Q, 0, (tz - oz) / Q, 1); if (--v.raf <= 0) v.cdT = ra(1.2, 2.3) * (jug ? .65 : 1);
}
