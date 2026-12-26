/* DIFICULTAD DE «PATHFINDER»: es lo primero que se juega. En Recluta los uruguayos le aciertan a DeLara un 30 % menos (además del daño reducido que ya tiene el nivel):
   con la alarma dada llegan unos treinta al potrero y un jugador automático de puntería media caía una de cada dos veces. Soldado y Veterano quedan como estaban. */
'use strict';
{ const a0 = IA.ajuste; IA.ajuste = (e, J) => a0(e, J) * (J && AJ.dif === 0 && colIA() ? .7 : 1); }
