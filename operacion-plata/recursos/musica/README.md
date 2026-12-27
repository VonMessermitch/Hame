# Música: «Una sola puerta»

Aire de zamba lento en la menor, para guitarra y acordeón. Melodía y arreglo **originales**, escritos en `tools/zamba.py`.
Cada nota se toca con una muestra real de instrumento. Todas las muestras son **CC0 1.0** (dominio público, sin obligación de nombrar; igual se nombran).

| Archivo | Qué es |
|---|---|
| `escena.mp3` | 1:55. Versión para el refugio: afina, guitarra sola, el acordeón entra errado, tocan juntos, la guitarra termina sola |
| `completa.mp3` | 1:53. Versión de concierto con parche grave, para el menú, el tráiler o los créditos |
| `escena_guitarra.mp3`, `escena_acordeon.mp3` | Las dos pistas separadas, para ubicarlas en cada soldado |
| `escena.json`, `completa.json` | Tiempo, duración, nota y fuerza de cada nota, compases y marcas de la escena, para animar manos y fuelle |

## Fuentes (`fuentes/`)

| Fuente | De quién | Uso |
|---|---|---|
| [Spanish Classical Guitar](https://freepats.zenvoid.org/Guitar/acoustic-guitar.html) | roberto@zenvoid.org, FreePats | Toda la guitarra |
| [Button Accordion HN](https://freepats.zenvoid.org/Organ/accordion.html) | Jeff Stauffer (grabación), michael02022 (banco), FreePats | Todo el acordeón |
| [Freesound 485839](https://freesound.org/s/485839/) | PhonosUPF | Aire del fuelle |
| [Freesound 345636](https://freesound.org/s/345636/) | cabled_mess | Parche grave de `completa` |
| Freesound [502005](https://freesound.org/s/502005/), [502011](https://freesound.org/s/502011/), [502018](https://freesound.org/s/502018/), [502021](https://freesound.org/s/502021/) | PhonosUPF | Más fuelle, sin usar |
| Freesound [161317](https://freesound.org/s/161317/), [161470](https://freesound.org/s/161470/) | husky70 | Golpes en la caja de la guitarra, sin usar |
| Freesound [251763](https://freesound.org/s/251763/) · [565963](https://freesound.org/s/565963/) · [833157](https://freesound.org/s/833157/) · [658872](https://freesound.org/s/658872/) | JohnLaVine333 · melle_teich · bangcorrupt · oldbean3 | Roce de trastes, afinación, cuerdas de nylon y fuego, sin usar |

Los de Freesound son la copia de escucha en MP3 de buena calidad: el original pide una cuenta.
De Archive.org no se bajó nada: las zambas y chamamés que aparecen como «dominio público» son en parte discos de artistas conocidos, marcados así por quien los subió.

Rehacer: abrir los dos `.7z` y correr `python3 -I tools/zamba.py CARPETA_GUITARRA CARPETA_ACORDEON recursos/musica/fuentes/freesound SALIDA`.

## «Vigilia de Ceniza»

Vidala lenta en mi menor, tema argentino (1:50). Partitura escrita con Gemini a pedido del autor del juego, en `partituras/vigilia_de_ceniza.txt`; se corrigieron tres compases (4, 5 y 26), con la línea original anotada encima.
Archivos: `vigilia_de_ceniza.mp3`, `_guitarra.mp3`, `_acordeon.mp3` y `.json`. Mismas muestras CC0.

Revisar una partitura: `python3 -I tools/partitura.py ARCHIVO.txt`. Tocarla: `python3 -I tools/toca.py CARPETA_GUITARRA CARPETA_ACORDEON recursos/musica/fuentes/freesound SALIDA ARCHIVO.txt`.

## «Luz de Peumo»

Tonada lenta en fa mayor, tema chileno (1:33), con acompañamiento rasgueado. Partitura escrita con Gemini a pedido del autor del juego, en `partituras/luz_de_peumo.txt`; se corrigió el compás 5, con la línea original anotada encima.
Archivos: `luz_de_peumo.mp3`, `_guitarra.mp3`, `_acordeon.mp3` y `.json`. Mismas muestras CC0.

## En el juego

`refugio.mp3` y `.json` son «Una sola puerta» con una sola estrofa, la versión de la cinemática. `tools/musica.py` pasa los tres temas a `musica/`.

## «Quebracho de Acero»

Chamamé-marcha en re menor para los combates de Formosa (1:18). Partitura entregada por el autor del juego, en `partituras/quebracho_de_acero.txt`, tocada sin cambios. La guitarra lleva la sexta afinada en re. El chasquido apagado está hecho con las mismas muestras de guitarra más ruido de púa sintetizado.
Archivos: `quebracho_de_acero.mp3`, `_guitarra.mp3`, `_acordeon.mp3` y `.json`. Mismas muestras CC0. En el juego: `src/71_pelea.js` decide cuándo suena.

## «Kilómetro de Bruma»

Chamamé en sol mayor, homenaje litoraleño (1:12). Partitura entregada por el autor del juego, en `partituras/kilometro_de_bruma.txt`, tocada sin cambios. Afinado a 435 Hz, con una segunda lengüeta del acordeón 4 cents más arriba, como pide la partitura.
Archivos: `kilometro_de_bruma.mp3`, `_guitarra.mp3`, `_acordeon.mp3` y `.json`. Mismas muestras CC0. Todavía no se usa en el juego.

## «Agua quieta»
Chamamé lento en la menor, original, para el final de «Los fantasmas del Miriñay». 1:23. Partitura en `partituras/agua_quieta.txt`, tocada con `tools/toca.py` y las mismas muestras CC0.
