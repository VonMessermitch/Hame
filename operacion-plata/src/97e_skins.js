/* las tres campañas llevan soldados argentinos */
'use strict';
for (const k in PIDE) PIDE[k] = Array.isArray(PIDE[k][0]) ? PIDE[k].map((x) => [...x, 'skins_arg']) : [...PIDE[k], 'skins_arg'];
/* marinería: las misiones embarcadas y las que traen marineros a tierra */
for (const k of ['a1', 'a2', 'a3', 'a4']) PIDE[k] = Array.isArray(PIDE[k][0]) ? PIDE[k].map((x) => [...x, 'skins_mar']) : [...PIDE[k], 'skins_mar'];

PIDE.a4.push('k_caballo', 'k_mula');   /* Moro y las mulas de carga (92b_mulas.js) */
