/* LA MADSEN DE LOS ARGENTINOS (ARM3.fm_a, 40_soldados.js). Acá, después de todos los PIDE y de los arma3 de cada campaña:
   que las misiones bajen el modelo entero (si no, de cerca queda la copia liviana) y que la Prefectura del Miriñay no herede la ZB uruguaya. El guardiamarina en otras misiones va armado como argentino. */
'use strict';
{ const suma = (L) => Array.isArray(L[0]) ? L.map(suma) : L.includes('q_madsen') ? L : [...L, 'q_madsen'];
  for (const k in PIDE) if (/^(p\d|f\d|a\d\w?|col1|r\d|m\d)$/.test(k)) PIDE[k] = suma(PIDE[k]); }
{ const a0 = arma3; arma3 = function (k, fac, uni) { return a0.call(this, k, fac === 'guardiamarina' || k === 'fm' && fac === 'pre' ? 'arg' : fac, uni); }; }
