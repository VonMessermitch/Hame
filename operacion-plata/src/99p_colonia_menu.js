/* «Pathfinder» abre la campaña del Plata: el que empieza de cero arranca ahí, y al terminarla sigue el prólogo */
'use strict';
{ let nuevo = 1; try { nuevo = !localStorage.getItem('oplata'); } catch (e) { } if (nuevo) PROG.cap = COLCAP;
  const s0 = salirMenu; salirMenu = function (fin) { if (fin && JUEGO.on && JUEGO.cap === COLCAP) { iniciar(0, 0); return; } return s0(fin); }; }
