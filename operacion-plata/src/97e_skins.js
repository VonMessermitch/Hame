/* las tres campañas llevan soldados argentinos */
'use strict';
for (const k in PIDE) PIDE[k] = Array.isArray(PIDE[k][0]) ? PIDE[k].map((x) => [...x, 'skins_arg']) : [...PIDE[k], 'skins_arg'];
