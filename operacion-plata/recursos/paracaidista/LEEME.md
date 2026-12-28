# Paracaidista argentino: recursos

Ficción dentro del juego: en 1938 no había paracaidistas en el ejército argentino.

| Archivo | Qué es |
|---|---|
| `chichonera.glb` | casco blando de salto que se usa ahora (5816 triángulos, color y relieve) |
| `reserva_y_paquete.glb` | reserva al vientre y paquete dorsal; van juntas y encimadas en el origen, el juego ubica cada una |
| `casco_anterior.glb`, `mochila_anterior.glb` | lo que llevaba antes: quedan guardados y siguen andando en el juego |
| `chichonera_lateral.jpg`, `_frente.jpg`, `_arriba.jpg` | fotos de referencia de la chichonera, aportadas por el dueño del proyecto |

Para volver al equipo anterior: en `src/43g_paracaidista.js`, `PARA.traje = 'casco'` (el actual es `'chichonera'`) y `python3 build.py`.

Se generan con `tools/chichonera.py` (mallas y láminas del juego) y `tools/recurso_glb.py` (los `.glb`). El arnés, el pantalón abolsado y el cuello abierto los arma `src/43h_chichonera.js` sobre cada cuerpo.

## Versiones para compartir

`paracaidista_libre.glb` (esqueleto, subfusil y una animación, `walk`) y `chichonera_libre.glb` llevan telas dibujadas desde cero con `tools/tela_paracaidista.py`: ningún píxel sale de las fotos. Son las que están en Sketchfab: [paracaidista](https://sketchfab.com/3d-models/f753628ca78e4838bcf53f919660ff01) y [casco](https://sketchfab.com/3d-models/2f292e9d031745488bc27a729c08e769). El juego sigue con las suyas, que sí usan las fotos.

Licencia CC BY 4.0. Hay que nombrar a Blush Bunny Girl (cuerpo de «Character models from FPS Creator Classic»), Moony_State (piezas del subfusil, «MP 40») y 100STYLE (caminata, adaptada).
