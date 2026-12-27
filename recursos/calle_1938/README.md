# Calle de 1938

Nueve objetos de una sola plancha de Tripo Studio (cuenta del autor del proyecto), separados y corregidos. `calle_1938.glb` trae un nodo por pieza, en metros, con el piso en y = 0 y una textura común de 4096. `plancha_original.glb` es lo que entregó Tripo, sin tocar.

| Pieza | Triángulos | Ancho × alto × fondo (m) | Qué se corrigió |
|---|---|---|---|
| `k_horno` | 47.857 | 1,85 × 1,43 × 1,58 | piedras sueltas del costado, borde del cimiento |
| `k_pozo` | 43.044 | 1,80 × 2,37 × 1,85 | roldana, soga, asa del balde y agua |
| `k_buzon` | 18.128 | 0,64 × 1,55 × 0,66 | boca con visera, puerta y cartel «CORREOS» |
| `k_surtidor` | 16.285 | 0,97 × 2,71 × 0,91 | globo, visor de vidrio, manivela y manguera |
| `k_sulky` | 40.060 | 1,58 × 1,53 × 3,26 | sobraba una rueda; varas largas y puntales |
| `k_moto` | 53.254 | 0,75 × 1,07 × 2,05 | faro, rayos, manubrio y pata de apoyo |
| `k_zorra` | 36.083 | 1,98 × 1,54 × 1,86 | balancín con manijas y cuatro ruedas iguales |
| `k_carrete` | 25.025 | 0,77 × 0,82 × 0,63 | discos, cable, bastidor y manivela |
| `k_armon` | 35.571 | 1,53 × 1,40 × 3,22 | timón de madera, argolla y puntal |

Se rehace con `tools/corrige_ciudad.py` (los pasos están al principio del archivo). En el juego: `operacion-plata/src/97fa_calle38.js`.
