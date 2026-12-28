/* REPOSO EN PRIMERA PERSONA según la situación, y el cambio de arma sin saltos. Solo mueve lo que se ve: cuelga todo de FP.g (arma y manos juntas,
   así ningún dedo se despega). La puntería sale de la cámara: apuntando no se agrega nada, y no cambian cadencia, recarga ni daño.
     tranquilo   deriva lenta y, cada tanto, se reacomoda el agarre; quieto mucho rato, ladea el arma y la revisa
     cansado     (viene de correr, INE.cans) el pecho sube y baja hondo
     bajo fuego  (JUG.sup o un balazo recibido hace poco) el arma se arrima al cuerpo, un poco más baja, con temblor
   REPFP.on = 0 lo apaga. */
'use strict';
const REPFP = { on: 1, t: 0, p: 0, quieto: 0, prox: 8, gesto: 9, rev: 9, sig: 24, w: 0, cambio: null };
function reposoFP(dt, vel) {
  const j = JUG, g = FP.g, R_ = REPFP; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); if (!R_.on) return;
  const herido = cl(1 - (RELOJ - j.danT) / 4, 0, 1), p = Math.max(cl(j.sup * 1.4, 0, 1), herido); R_.p += (p - R_.p) * Math.min(1, dt * (p > R_.p ? 8 : 1.2));
  const libre = !j.ap && !j.fuego && !(j.tiroT > 0) && !j.recarga && !(j.lanza > 0) && !(j.cuT > 0) && !(j.esT > 0) && !(j.bayT > 0 && j.bayT < 1) && vel < .3 && !j.corre;
  R_.w += ((libre ? 1 : vel >= .3 ? .3 : .15) - R_.w) * Math.min(1, dt * (libre ? 2 : 10));
  const pres = R_.p, cans = INE.cans, calma = (1 - pres) * (1 - cans), k = 1 - FP.ap; R_.t += dt * (1 + pres * 1.6 + cans * .8);
  const t = R_.t; let x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0;
  /* tranquilo */ x += Math.sin(t * .47) * .0028 * calma; y += Math.sin(t * .94 + .6) * .0017 * calma; rz += Math.sin(t * .31) * .007 * calma;
  R_.quieto = libre && calma > .9 ? R_.quieto + dt : 0;
  if (R_.quieto > R_.prox) { R_.gesto = 0; R_.prox = R_.quieto + ra(7, 12); } if (!R_.quieto) { R_.prox = ra(6, 9); R_.sig = ra(22, 30); }
  if (R_.gesto < 1) { R_.gesto += dt / 1.1; const a = ida(cl(R_.gesto, 0, 1), 0, .3, .45, 1) * calma; y -= .008 * a; z += .006 * a; rz += .035 * a; rx += .012 * a; }
  /* revisión: ladea el arma para mirarla; cualquier cosa la corta */
  if (R_.quieto > R_.sig) { R_.rev = 0; R_.sig = R_.quieto + ra(30, 45); R_.prox = R_.quieto + 9; }
  if (R_.rev < 1) R_.rev = Math.min(1, R_.rev + dt / (libre ? 2.6 : .25));
  const rv = R_.rev < 1 ? ida(R_.rev, 0, .28, .7, 1) * (libre ? 1 : 0) : 0; R_.rv = (R_.rv || 0) + (rv - (R_.rv || 0)) * Math.min(1, dt * 10);
  const q = R_.rv, pist = FP.k === 'pistola' ? 1 : 0;
  /* cansado */ y += Math.sin(INE.br) * .0075 * cans; rx += Math.sin(INE.br - .5) * .011 * cans; rz += Math.sin(INE.br * .5) * .012 * cans;
  /* bajo fuego */ y -= .014 * pres; z += .022 * pres; rz -= .03 * pres; x += (n2(t * 7, 3) - .5) * .006 * pres; y += (n2(t * 8, 11) - .5) * .005 * pres; rz += (n2(t * 6, 5) - .5) * .018 * pres;
  const w = R_.w * k;
  /* el giro es alrededor de la empuñadura, no de la cámara: si no, un grado de ladeo corre el arma de lugar */
  rz += 0; const piv = FP.arm.position; _qRep.setFromEuler(_eu.set(rx * w + .1 * q * k, ry * w + (pist ? .35 : .22) * q * k, rz * w + (pist ? -.5 : -.38) * q * k));
  g.quaternion.copy(_qRep); g.position.copy(piv).sub(_v1.copy(piv).applyQuaternion(_qRep)); g.position.x += x * w - .02 * q * k; g.position.y += y * w + .018 * q * k; g.position.z += z * w;
}
const _qRep = new T.Quaternion();
{ const c0 = cambiarArma; cambiarArma = function () { const de = FP.k; c0(); if (JUG.arma !== de && de && de !== 'granada' && JUG.armas.indexOf(de) >= 0 && FP.g.visible) REPFP.cambio = { de, t: 0 }; }; }
{ const p0 = pasoManos; pasoManos = function (dt, vel) {
  const j = JUG, c = REPFP.cambio, nueva = j.arma;
  /* el arma que se guarda baja antes de que suba la otra (antes desaparecía en un cuadro). Tirar o recargar lo saltean */
  if (c && c.t < .14 && FP.k === c.de && nueva !== c.de && !j.fuego && !(j.tiroT > 0) && !j.recarga && !(j.lanza > 0)) { c.t += dt; FP.saca = Math.min(1, c.t / .14) + dt * 3; j.arma = c.de; try { p0(dt, vel); } finally { j.arma = nueva; } } else { REPFP.cambio = null; p0(dt, vel); }
  reposoFP(dt, vel);
}; }
