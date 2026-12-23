# Fusil de cerrojo · gesto y sonidos sacados de un video

Origen: video de referencia aportado por el dueño del proyecto. **Uso personal**: no es material libre, no redistribuir por separado.

## Sonidos (`fz_*.mp3`, los arma `tools/fusil_audio.py`)
| archivo | qué es | dónde suena |
|---|---|---|
| `fz_tiro1`, `fz_tiro2` | un tiro solo, rearmado desde las ráfagas del video y con el grave de `mann`/`mann2` por debajo | fusil del jugador; variante en los argentinos |
| `fz_manija`, `fz_abre`, `fz_empuja`, `fz_cierra`, `fz_baja` | cada golpe del cerrojo | ciclo después del tiro |
| `fz_tope` | cerrojo que queda atrás | última bala |
| `fz_abre2`, `fz_peine`, `fz_aprieta`, `fz_cierra2` | recarga | recarga |
| `fz_ciclo` | cerrojo entero | soldados que tiran a menos de 16 m |
| `fz_vaina`, `fz_toma`, `fz_apunta` | vaina, tomar el fusil, apuntar | piso duro y peine, cambio de arma, mira |

## Movimiento
`tools/captura_fusil_ve.py` (sigue el fusil y la mano, cuadro a cuadro) → `tools/captura_fusil.py` (curvas) → `src/36_cerrojo_datos.js`. Lo usa `src/36_cerrojo.js`.

- **Mannlicher M95** (argentinos): tiro recto, la manija no se levanta; el peine entra entero y cae por abajo.
- **Mauser** (resto): levantar, tirar, empujar, bajar; el pulgar baja las balas y la chapita se tira.

No se copió del video lo que un fusil de cerrojo no hace: varios tiros sin accionar el cerrojo, bajar la manija con el cerrojo abierto y terminar con la recámara abierta.
