# Río y campamento, 1939

`rio_1939.glb` trae un nodo por pieza, en metros, con el piso en y = 0; los que terminan en `_l` son la versión para lejos. `plancha_original.glb` es lo que entregó Tripo Studio (cuenta del autor del proyecto), sin tocar.

**Origen:** «de cero» es una pieza modelada por código con `tripo_piezas.py`, que reemplaza a la de Tripo; «Tripo» es la de la plancha, enderezada y simplificada.

| Pieza | Origen | Triángulos | De lejos | Ancho × alto × fondo (m) | Notas |
|---|---|---|---|---|---|
| `i_canoa` | de cero | 3890 | 1066 | 0.85 × 0.73 × 6.20 | Canoa monóxila con paredes de 3 a 4 cm, puntas cortadas y cuatro bancos, que coinciden con los remeros del juego. |
| `i_carpa` | de cero | 12384 | 1744 | 3.02 × 2.04 × 3.37 | Carpa de tropa con paño cosido, parante, vientos de soga y estacas, boca hacia +z. |
| `i_hospital` | de cero | 22872 | 2692 | 5.30 × 3.68 × 7.26 | Carpa de sanidad con pared baja, alero, ventanas con cortina enrollada y entrada abierta. Sin cruz roja ni otro emblema. |
| `i_lenia` | Tripo | 13998 | 1400 | 0.72 × 1.51 × 1.90 | Pila de leña entre estacas. Estaba bien: no se tocó. |
| `i_telegrafo` | de cero | 5788 | 2091 | 0.70 × 1.14 × 1.40 | Mesa con receptor Morse de cinta y de relojería, rueda de papel, manipulador, electroimanes y pilas de vidrio; frente a +x, tablero a 0,75 m. |
| `i_tripode` | de cero | 3424 | 720 | 1.21 × 1.61 × 1.22 | Trípode de ramas atadas, cadena y olla de hierro de tres patas. |
| `i_red` | de cero | 7634 | 876 | 0.86 × 1.59 × 2.30 | Red tendida con malla calada de verdad, soga y flotadores. Usa un segundo material (`red`, con recorte de transparencia). |
| `i_remos` | de cero | 1104 | 232 | 0.93 × 1.29 × 0.95 | Dos palas de una hoja contra un banco. |
| `i_barril` | de cero | 2326 | 568 | 0.52 × 0.78 × 0.52 | Barril de duelas con seis aros, tapa hundida y tapón. |
| `i_bidon_a` | de cero | 614 | 118 | 0.24 × 0.37 × 0.24 | Lata cuadrada de nafta (unos 20 litros) con manija y tapa. Reemplaza al bidón del tipo alemán de 1937. |
| `i_bidon_b` | de cero | 702 | 162 | 0.17 × 0.33 × 0.26 | Lata chica con pico de rosca y manija. Reemplaza al otro bidón. |

## Fuentes

Las fotos sirvieron solo para mirar forma y proporción: no hay ninguna en el repositorio ni en las texturas, que se pintan por código. Documentado: se ve o se mide en la fuente. Interpretado: deducido de ella. Propio: decisión de diseño. Casi ninguna fuente es argentina; las piezas son recreaciones de época, no copias de un modelo reglamentario.

| Pieza | Qué es cada cosa | Fuente |
|---|---|---|
| `i_canoa` | documentado: proporción, espesor y puntas; interpretado: los bancos | [Canoa pantaneira](https://cpan.ufms.br/files/2023/03/1BannerCanoaPantanal.pdf), UFMS (6 a 7 m × 0,75 a 0,80 m, 2,5 cm de espesor); [cachiveos de Ñeembucú](https://revistasojs.ucaldas.edu.co/index.php/virajes/article/download/12037/8361/42054), revista Virajes; [expedición Roosevelt-Rondon, Brasil, 1913](https://www.loc.gov/pictures/item/2006689858/), Library of Congress |
| `i_carpa` | documentado: vientos, estacas y parante; interpretado: la forma exacta (no es un modelo argentino identificado) | [carpas de Camp Alger, 1898](https://www.loc.gov/pictures/item/2023635889/), Library of Congress; [Gaza Ridge, hacia 1940](https://www.awm.gov.au/collection/C299815), Australian War Memorial |
| `i_hospital` | documentado: tipo de carpa con pared y vientos; interpretado: ventanas y medidas | [carpa hospital, Petersburg, 1864](https://www.loc.gov/pictures/item/2018666674/), Library of Congress; [interior, Coincy, 1918](https://www.loc.gov/pictures/item/2017683090/), Library of Congress; contexto: [Chaco, San Antonio, 1933](https://avarchives.icrc.org/Picture/20130), CICR, V-P-HIST-03406-15 |
| `i_lenia` | propio | [pila de leña, Iowa, 1940](https://www.loc.gov/pictures/item/2017719424/), Library of Congress |
| `i_telegrafo` | documentado: partes y tamaño del receptor; interpretado: la mesa, el cableado y las pilas | [Receptor Morse Herrmann](https://museufaraday.tecnico.ulisboa.pt/~museufaraday.daemon/Aparelhos/Morseprinter_Herrmann.pdf), Museu Faraday (356 × 220 × 305 mm); [Edison con el manipulador](https://www.loc.gov/pictures/item/2021648029/), Library of Congress |
| `i_tripode` | documentado: olla colgada sobre el fuego en campaña; interpretado: cadena y atadura | [cocina del Ejército del Potomac, 1865](https://www.loc.gov/pictures/item/2025169737/), Library of Congress |
| `i_red` | documentado: red tendida a secar sobre palos; interpretado: armazón y flotadores | [Prokudin-Gorski, 1910](https://www.loc.gov/pictures/item/2018680354/), Library of Congress; [redes, 1902](https://www.loc.gov/pictures/item/2021642023/), Library of Congress |
| `i_remos` | documentado: pala de una hoja; propio: el banco | [hombre con pala en canoa](https://www.loc.gov/pictures/item/2006689577/), Library of Congress |
| `i_barril` | documentado | [tonelero, Valdosta, 1937](https://www.loc.gov/pictures/item/2017770459/), Library of Congress |
| `i_bidon_a` | documentado: la lata cuadrada de 4 galones; propio: el rótulo «NAFTA 20 L» y los colores. Sin foto de una argentina | [latas en El Imayid, 1942](https://www.awm.gov.au/collection/C8339), Australian War Memorial; [taller de latas, Magdal](https://www.awm.gov.au/collection/C26279), Australian War Memorial |
| `i_bidon_b` | documentado: la lata de 2 galones con rosca; propio: el verde | [latas de 2 galones, Elverdinghe, hacia 1917](https://www.awm.gov.au/collection/C315700), Australian War Memorial |

Se rehace con `operacion-plata/tools/tripo_planchas.py` (usa `tripo_piezas.py` y `tripo_texturas.py`). En el juego: `operacion-plata/src/97fc_rio_rancho.js`.

En el .glb, `i_red` e `i_red_l` cuelgan del nodo `i_bidon_b_l`, sin moverse de lugar: así el orden de las mallas no depende de cuál textura cargue primero, que es como las elige el motor.
