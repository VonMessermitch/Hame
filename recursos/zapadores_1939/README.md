# Zapadores, 1939

`zapadores_1939.glb` trae un nodo por pieza, en metros, con el piso en y = 0; los que terminan en `_l` son la versión para lejos. `plancha_original.glb` es lo que entregó Tripo Studio (cuenta del autor del proyecto), sin tocar.

**Origen:** «de cero» es una pieza modelada por código con `tripo_piezas.py`, que reemplaza a la de Tripo; «Tripo» es la de la plancha, enderezada y simplificada.

| Pieza | Origen | Triángulos | De lejos | Ancho × alto × fondo (m) | Notas |
|---|---|---|---|---|---|
| `z_pala` | Tripo | 4500 | 500 | 0.20 × 1.35 × 0.32 | Pala de punta. Estaba bien: no se tocó. |
| `z_pico` | Tripo | 4500 | 500 | 0.08 × 0.95 × 0.69 | Pico. Estaba bien: no se tocó. |
| `z_hacha` | Tripo retocada | 9000 | 1300 | 0.39 × 0.98 × 0.72 | Hacha clavada en un tronco; se afinó el cabo, que era muy grueso. |
| `z_escalera` | de cero | 956 | 108 | 0.10 × 2.00 × 0.52 | Escalera de trinchera de listones clavados. Ahora está derecha, no inclinada: la inclinación la da quien la coloca. |
| `z_periscopio` | de cero | 1380 | 324 | 0.14 × 0.95 × 0.23 | Periscopio de caja de chapa con dos espejos a 45° y manija. |
| `z_carretel` | de cero | 7486 | 394 | 0.77 × 0.86 × 0.78 | Rollo de alambre de púas entre cruces de listones, sobre caballete. |
| `z_pasarela` | de cero | 1816 | 216 | 0.63 × 0.12 × 2.21 | Pasarela angosta de listones separados sobre dos largueros. |
| `z_cizalla` | Tripo | 5000 | 500 | 0.06 × 0.75 × 0.27 | Cizalla cortaalambre. Estaba bien: no se tocó. |
| `z_balde` | Tripo | 8000 | 800 | 0.25 × 0.36 × 0.25 | Balde de chapa. Estaba bien: no se tocó. |

## Fuentes

Las fotos sirvieron solo para mirar forma y proporción: no hay ninguna en el repositorio ni en las texturas, que se pintan por código. Documentado: se ve o se mide en la fuente. Interpretado: deducido de ella. Propio: decisión de diseño. Casi ninguna fuente es argentina; las piezas son recreaciones de época, no copias de un modelo reglamentario.

| Pieza | Qué es cada cosa | Fuente |
|---|---|---|
| `z_pala` | propio | [Tobruk, 1941](https://www.awm.gov.au/collection/C13859), Australian War Memorial |
| `z_pico` | propio | [Tobruk, 1941](https://www.awm.gov.au/collection/C13859), Australian War Memorial |
| `z_hacha` | propio | [hachando leña](https://www.loc.gov/pictures/item/2017721444/), Library of Congress |
| `z_escalera` | Sin foto útil de época; es diseño propio. | ninguna |
| `z_periscopio` | documentado: caja, espejos y medida; interpretado: la manija y el color | [Periscopio de trinchera](https://www.warmuseum.ca/wp-content/uploads/2023/08/CWM_SupplyLine_TrenchPeriscope_EN_FINAL_20140922.pdf), Canadian War Museum (30 a 100 cm); [RELAWM07800.001](https://www.awm.gov.au/collection/C117414), Australian War Memorial |
| `z_carretel` | documentado: el rollo con cruces de madera; interpretado: el caballete | [fábrica de alambre de púas, 1942](https://www.awm.gov.au/collection/C32446), Australian War Memorial |
| `z_pasarela` | documentado | [pasarelas, Francia, hacia 1918](https://www.awm.gov.au/collection/C316265), Australian War Memorial; [soldados con pasarelas](https://www.awm.gov.au/collection/C53489), Australian War Memorial |
| `z_cizalla` | propio | [cizalla japonesa con mangos de madera](https://www.awm.gov.au/collection/C966714), Australian War Memorial |
| `z_balde` | propio | [mujer en el pozo, San Antonio, 1939](https://www.loc.gov/pictures/item/2017739450/), Library of Congress |

Se rehace con `operacion-plata/tools/tripo_planchas.py` (usa `tripo_piezas.py` y `tripo_texturas.py`). En el juego: `operacion-plata/src/97fc_rio_rancho.js`.
