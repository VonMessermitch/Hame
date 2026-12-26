/* APOYO Y PESO DEL ARMA · la culata va donde va en un cuerpo de verdad y el arma pesa:
     asienta    apuntando, la cantonera entra en el hueco del hombro (medido en la malla de cada cuerpo); en descanso, el talón de la culata se apoya en el piso
     pesaArma   el arma se atrasa al girar, cabecea con cada paso y al arrancar o frenar, según lo que pesa; el tiro empuja el hombro
     encara     la cabeza baja a la línea de mira: la mejilla va a la culata, no la culata a la cara
   Lo llama brazos() (src/40_soldados.js) cuando el arma manda la pose. APOYO.on = 0 lo apaga entero (para comparar) */
'use strict';
const APOYO = { on: 1, lejos: 42 }, CULATA = {}, HUECO_H = {}, PESO_ARMA = { fusil: 1, subfusil: .95, fm: 2.1, mg: 2.1 }, _apv = nV(8), _apq = nQ(4), ASD = new T.Vector3();
/* cantonera, talón y línea de mira de un arma, en sus medidas (boca a −z) */
function culataDe(W) {
  const m = W.clave; if (!m || !CAB[m]) return null; const n = m + (ORI.on[m] ? '+' : ''); if (CULATA[n] !== undefined) return CULATA[n]; const V = []; let z1 = -9, z0 = 9; const g = modelo(m); g.updateMatrixWorld(true); g.traverse((o) => { if (!o.geometry) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const v = _apv[0].fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); V.push([v.x, v.y, v.z]); z1 = Math.max(z1, v.z); z0 = Math.min(z0, v.z); } });
  if (z1 < .16) return CULATA[n] = null; let y0 = 9, y1 = -9, x0 = 9, x1 = -9, my = -9; for (const [x, y, z] of V) { if (z > z1 - .035) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); } if (z < z0 + (z1 - z0) * .14 && Math.abs(x) < .03) my = Math.max(my, y); }
  return CULATA[n] = { c: new T.Vector3((x0 + x1) / 2, (y0 + y1) / 2, z1), alto: y1 - y0, mira: my };
}
/* hueco del hombro derecho respecto del pecho: por dentro de la articulación y contra la tela */
function huecoDe(e) {
  const n = e.g.nom; if (HUECO_H[n]) return HUECO_H[n]; const l = e.g.H.L.R, x = l.cl.x + l.s.x + .034, y = l.cl.y + l.s.y + .004, P = e.g.malla.geometry.attributes.position; let z = -9; for (let i = 0; i < P.count; i++) { const Y = P.getY(i) - CHY; if (Math.abs(P.getX(i) - x) < .035 && Math.abs(Y - y) < .05) z = Math.max(z, P.getZ(i)); } if (z < -1) z = .09; return HUECO_H[n] = new T.Vector3(x, y, z - .012);
}
function asienta(e, W, w, a, qc, C, dt) {
  ASD.set(0, 0, 0); if (!APOYO.on || e.lej > APOYO.lejos || blanca(e) || e.arma === 'pistola' || e.cargMG) return; const U = culataDe(W); if (!U) return; const k = W.scale.x;
  pesaArma(e, W, a, dt);
  const b = _apv[1].copy(U.c).multiplyScalar(k).applyQuaternion(W.quaternion).add(w), eje = _apv[2].set(0, 0, 1).applyQuaternion(W.quaternion), q = a * a * (3 - 2 * a);
  if (q > .01) { e.asY = 0; ASD.copy(huecoDe(e)).applyQuaternion(qc).add(C).sub(b).clampLength(0, .24).multiplyScalar(q); }
  else { /* descansando: el talón va al piso. Entra y sale de a poco: cortado de golpe, el arma y los dos codos saltaban en un cuadro */ let t = 0; if (eje.y < -.75) { const y = b.y - U.alto * .5 * hyp(eje.x, eje.z); t = -y * tramo(-eje.y, .75, .93) * (1 - tramo(Math.abs(y), .07, .2)); } const v = e.asY === undefined || dt <= 0 || dt > .2 ? 9 : dt * .75; e.asY = (e.asY || 0) + cl(t - (e.asY || 0), -v, v); ASD.y = e.asY; }
  w.add(ASD);
}
function pesaArma(e, W, a, dt) {
  const P = e.armI || (e.armI = { x: 0, vx: 0, y: 0, vy: 0, yaw: e.yaw, ret: 0, wy: 0 }), M = PESO_ARMA[e.arma] || 1; if (dt <= 0 || dt > .4) { P.yaw = e.yaw; return; }
  P.wy += (cl(angD(P.yaw, e.yaw) / dt, -7, 7) - P.wy) * Math.min(1, dt * 14); P.yaw = e.yaw; if (e.ret > P.ret + .3) { /* tiro */ P.vx += 1.5 / Math.sqrt(M); P.vy += (R() - .5) * .7; if (e.pesoS) { e.pesoS.vp -= .75; e.pesoS.vr += .16; } } P.ret = e.ret;
  const li = 1 - a * .72, mv = (e.mvS || 0) * li, S = e.pesoS, tx = (-.014 - .022 * (e.corS || 0)) * M * mv * (1 + Math.sin(e.fase * 4 * PI)) - (S ? cl(S.a, -10, 10) * .006 * M * li : 0), ty = cl(-P.wy * .05 * M, -.32, .32) * li, w = 15 / Math.sqrt(M);
  for (let r = dt; r > 0; r -= .02) { const h = Math.min(r, .02); P.vx += ((tx - P.x) * w * w - P.vx * 1.05 * w) * h; P.x += P.vx * h; P.vy += ((ty - P.y) * w * w - P.vy * 1.05 * w) * h; P.y += P.vy * h; }
  if (Math.abs(P.x) + Math.abs(P.y) < .002) return; const X = _apv[3].set(1, 0, 0).applyQuaternion(W.quaternion); W.quaternion.premultiply(_apq[0].setFromAxisAngle(X, cl(P.x, -.3, .3))).premultiply(_apq[0].setFromAxisAngle(EJY, cl(P.y, -.35, .35)));
}
/* ojo derecho, desde el hueso de la cabeza */
const OJO_D = new T.Vector3(-.03, .098, .1);
function encara(e, C, a) {
  const W = e.arma3; if (!APOYO.on || !W || a < .05 || e.lej > APOYO.lejos || blanca(e) || e.arma === 'pistola') return; const U = culataDe(W); if (!U) return; const Q = GQ, k = W.scale.x, H = e.g.H, cu = _apv[1].copy(H.cu.position).applyQuaternion(Q.ch).add(C), hd = _apv[2].copy(H.hd.position), o = _apv[3].copy(OJO_D).applyQuaternion(Q.hd).add(_apv[4].copy(hd).applyQuaternion(Q.cu)).add(cu);
  /* punto de la línea de mira más cercano al ojo */ const p = _apv[4].set(0, U.mira + .012, 0).multiplyScalar(k).applyQuaternion(W.quaternion).add(W.position), d = _apv[5].set(0, 0, 1).applyQuaternion(W.quaternion); p.addScaledVector(d, _apv[6].copy(o).sub(p).dot(d)); const u = o.sub(cu), v = p.sub(cu); if (v.lengthSq() < .01) return; const g = _apq[1].setFromUnitVectors(u.normalize(), v.normalize()), an = 2 * Math.acos(Math.min(1, Math.abs(g.w))), t = Math.min(1, .62 / (an || 1)) * a; g.slerp(_apq[2].identity(), 1 - t); Q.cu.premultiply(g); Q.hd.premultiply(g.slerp(_apq[2].identity(), .55));   /* el casco no se da vuelta: el cuello hace casi todo */
  /* y la vista vuelve al blanco; queda el ladeo de la mejilla */ const f = _apv[6].set(0, 0, 1).applyQuaternion(Q.hd); d.negate(); g.setFromUnitVectors(f, d); g.slerp(_apq[2].identity(), 1 - .8 * a); Q.hd.premultiply(g);
}
/* codos al apuntar: el derecho abierto y caído, nunca por encima del hombro; el izquierdo debajo del guardamanos, que es el que carga el peso */
const CODO_T = { R: new T.Vector3(-.8, -.6, -.1), L: new T.Vector3(.38, -.92, -.05) };
function codosTiro(e, a, qc, pR, pL) { if (!APOYO.on || a < .02 || blanca(e) || e.arma === 'pistola') return; pR.normalize().lerp(_apv[1].copy(CODO_T.R).applyQuaternion(qc), .85 * a); pL.normalize().lerp(_apv[1].copy(CODO_T.L).applyQuaternion(qc), .6 * a); }
