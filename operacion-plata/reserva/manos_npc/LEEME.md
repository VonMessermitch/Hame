# Manos nuevas de los soldados (en pausa)

El juego NO usa esta carpeta: los soldados siguen con las manos de siempre.

- `43_empunes.js`: mano hecha por código (cuatro dedos de tres falanges y pulgar), corte y afinado de la manga, y calce automático contra la malla de cada arma.
- `40_soldados.patch`: cambios que necesita `src/40_soldados.js` (esqueleto de 47 a 63 huesos, color de piel, enganche con los brazos y versión simple para lejos).
- `prueba_fotos.js`: guion de prueba que fotografía las dos manos de un soldado.

Para retomarlo, desde `operacion-plata/`:
`cp reserva/manos_npc/43_empunes.js src/ && git apply reserva/manos_npc/40_soldados.patch` y armar el juego.

## Qué anda
- Mano abierta con dedos separados y manga con puño a medida en los cuerpos uruguayo, argentino, guardia y tanquista.
- Cada mano va al arma y el índice busca el gatillo.

## Qué falta
- Los dedos cerrados se ven finos y abiertos en abanico; el pulgar no abraza bien.
- La izquierda no envuelve el guardamanos y el hueco de la manga se ve al doblar la muñeca.
- Unión de la muñeca en los cuerpos de brazos desnudos (civil y algunos chilenos).
- Solo se miró de cerca el fusil uruguayo. Faltan las otras armas, recarga, cerrojo, bayoneta, la cinemática final y el rendimiento.

**Ojo:** el parche se hizo antes de los arreglos de poses de `40_soldados.js` (heridos en el suelo, brazos sin arma, señalar). Ya no entra limpio (comprobado): hay que probar `git apply --3way` o pasar los cambios a mano.
