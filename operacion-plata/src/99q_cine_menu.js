/* CINE EN EL MENÚ · la pestaña «Cine» y su botón. La película no toca el progreso de las campañas y, al terminar o saltarla, vuelve a su pestaña */
'use strict';
PIDE.q5 = [...new Set([...PIDE.a4.flat(), 'skins_arg', 'skins_mar', 'q_telefono', 'q_farol', 'q_choza', 'q_choza_p', 'q_estufa', 'q_cama', 'q_casamata', 'q_camion_r', 'r_bolsas', 'r_carro', 'f_cajon', 'q5_tanque'])];
{
  const esCine = () => CAPS[JUEGO.cap] && CAPS[JUEGO.cap].c === 'cine', p0 = punto, s0 = salirMenu, m0 = UI.menu;
  punto = function (n) { if (esCine()) JUEGO.fase = n; else p0(n); };
  salirMenu = function (fin) { const c = JUEGO.on && esCine(); QC.on = 0; document.body.classList.remove('peli'); s0(c ? 0 : fin); if (c) UI.menu('cine'); };
  UI.menu = function (q) { m0(q); if (q !== 'cine') return; const f = document.querySelector('#panel .pr'); if (f) f.textContent = 'Ver la película'; };
}
