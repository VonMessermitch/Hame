/* CUÁNDO SUENA LA MÚSICA DE COMBATE · cada tiro cercano suma calor, y el calor se va solo */
'use strict';
const PELEA = (() => {
  const P = { calor: 0, desc: 0 }, SUBE = 7, BAJA = .6, LEJOS = 75, TOPE = 112, DESCANSO = 40; let pidio = 0, frio = 0;
  P.tiro = (x, z) => { const d = hyp(x - JUG.x, z - JUG.z); if (d < LEJOS) P.calor = Math.min(30, P.calor + 1 - d / LEJOS * .6); };
  P.nueva = () => { P.calor = P.desc = pidio = frio = 0; };
  P.paso = (dt) => { P.calor *= Math.exp(-dt / 5); P.desc -= dt; if (CAPS[JUEGO.cap].c !== 'formosa') return; if (!pidio) { pidio = 1; SON.trae('quebracho_de_acero'); } const cine = JUG.st === 'cine', e = SON.enPelea(); SON.peleaCine(cine);
    if (!e) { if (!cine && P.desc <= 0 && P.calor > SUBE) SON.pelea(1); return; } if (e === 2) { P.desc = DESCANSO; return; }
    frio = P.calor < BAJA ? frio + dt : 0; if (frio > 4 || SON.peleaT() > TOPE) { frio = 0; SON.pelea(0); } };   /* dos vueltas y descansa: si la batalla sigue, vuelve más tarde */
  return P;
})();
