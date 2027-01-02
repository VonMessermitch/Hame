# Rancho de tropa, 1939

`rancho_tropa_1939.glb` trae un nodo por pieza, en metros, con el piso en y = 0; los que terminan en `_l` son la versión para lejos. `plancha_original.glb` es lo que entregó Tripo Studio (cuenta del autor del proyecto), sin tocar.

**Origen:** «de cero» es una pieza modelada por código con `tripo_piezas.py`, que reemplaza a la de Tripo; «Tripo» es la de la plancha, enderezada y simplificada.

| Pieza | Origen | Triángulos | De lejos | Ancho × alto × fondo (m) | Notas |
|---|---|---|---|---|---|
| `y_cocina` | de cero | 8710 | 2750 | 1.53 × 2.10 × 3.04 | Cocina de campaña de un eje: caldera con tapa de grampas, fogón, chimenea, cajón, lanza y pata. |
| `y_mesa` | de cero | 940 | 172 | 0.74 × 0.80 × 2.21 | Mesa de rancho de tablas con patas en X y travesaño. |
| `y_banco_a` | de cero | 604 | 124 | 0.36 × 0.51 × 1.98 | Banco con patas en X. |
| `y_banco_b` | de cero | 604 | 124 | 0.36 × 0.50 × 1.96 | Banco igual al anterior, apenas más corto. |
| `y_tanque` | de cero | 2832 | 1053 | 0.76 × 1.51 × 0.80 | Tanque de agua con canilla sobre caballete; antes estaba torcido. |
| `y_parrilla` | de cero | 3840 | 693 | 0.80 × 0.44 × 1.11 | Parrilla de varillas paralelas con marco y patas de hierro, brasas y ceniza. |
| `y_galleta` | Tripo retocada | 11000 | 1200 | 0.57 × 0.72 × 0.58 | Bolsa de galleta; se le dio panza y base de apoyo. |
| `y_vajilla` | de cero | 3060 | 1104 | 0.44 × 0.43 × 0.66 | Cajón con platos y jarro enlozados, cuchara y tenedor. |
| `y_damajuana` | Tripo | 11000 | 1100 | 0.33 × 0.58 × 0.33 | Damajuana forrada en mimbre. Estaba bien: no se tocó. |
| `y_lenia` | Tripo | 9000 | 894 | 0.65 × 0.60 × 0.75 | Leña partida. Estaba bien: no se tocó. |

## Fuentes

Las fotos sirvieron solo para mirar forma y proporción: no hay ninguna en el repositorio ni en las texturas, que se pintan por código. Documentado: se ve o se mide en la fuente. Interpretado: deducido de ella. Propio: decisión de diseño. Casi ninguna fuente es argentina; las piezas son recreaciones de época, no copias de un modelo reglamentario.

| Pieza | Qué es cada cosa | Fuente |
|---|---|---|
| `y_cocina` | documentado: esquema general de cocinas europeas de 1914 a 1918; interpretado: el resto. **No se encontró foto de una cocina argentina de los años 30: no se afirma que sea una** | [cocina de campaña de tipo francés, 1918](https://www.loc.gov/pictures/item/2017673571/), Library of Congress; [cocina alemana, 1914](https://www.loc.gov/pictures/item/2014698174/), Library of Congress; [otra cocina de campaña](https://www.loc.gov/pictures/item/2017670907/), Library of Congress |
| `y_mesa` | interpretado a partir de la foto | [mesa de rancho, Delaware, 1908](https://www.loc.gov/pictures/item/2024686987/), Library of Congress |
| `y_banco_a` | interpretado a partir de la foto | [mesa de rancho, Delaware, 1908](https://www.loc.gov/pictures/item/2024686987/), Library of Congress |
| `y_banco_b` | interpretado a partir de la foto | [mesa de rancho, Delaware, 1908](https://www.loc.gov/pictures/item/2024686987/), Library of Congress |
| `y_tanque` | propio: no hay foto de uno igual | ninguna que coincida |
| `y_parrilla` | Sin foto útil de época; es diseño propio. | ninguna |
| `y_galleta` | propio: solo se hallaron cajones de galleta, no bolsas | ninguna que coincida |
| `y_vajilla` | propio: solo fotos genéricas | ninguna que coincida |
| `y_damajuana` | propio | [damajuanas, Parke-Davis, 1943](https://www.loc.gov/pictures/item/2017858675/), Library of Congress |
| `y_lenia` | propio | [pila de leña, Iowa, 1940](https://www.loc.gov/pictures/item/2017719424/), Library of Congress |

Se rehace con `operacion-plata/tools/tripo_planchas.py` (usa `tripo_piezas.py` y `tripo_texturas.py`). En el juego: `operacion-plata/src/97fc_rio_rancho.js`.
