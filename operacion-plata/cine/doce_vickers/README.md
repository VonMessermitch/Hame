# Los doce Vickers

Documental de 11:40 (17 escenas, 11 capítulos) sobre los tanques livianos Vickers-Carden-Loyd del Ejército Argentino, 1937-1938. Se filma con el motor del juego, en 1920×1080 a 24 cuadros. No toca ninguna misión.

Todo lo que se modeló para filmarlo es un recurso del motor: ver [Recursos](#recursos).

| Archivo | Qué es |
|---|---|
| `narracion.json` | Los párrafos de la narración |
| `doce.js` | Las escenas: cámara, rótulos y llamadas; al final, los bancos de prueba (`*b…`) |
| `arma.py CARPETA` | Elige tomas de voz, las empareja y calcula los tiempos |
| `tramo.sh CARPETA PARTE DESDE HASTA` | Filma un tramo; si ya está hecho, lo saltea |
| `mezcla.py CARPETA [video.mp4]` | Mezcla voz, música y efectos, hace los subtítulos y une todo |

La voz es la del autor, recreada por síntesis con su permiso. **Las grabaciones y el video no están en el repositorio.**

## Datos
Fuente principal: D. Keller y K. Mensburg, [Tanque Liviano Vickers](https://tanks-encyclopedia.com/tanque-liviano-vickers/), Tank Encyclopedia, 2024.

- El motor va adelante, a la derecha del conductor, con el radiador detrás. No es un tanque de motor trasero.
- Las fuentes dan entre 50 y 88 HP; se usa el dato del manual, 50.
- V.A.E. 1991 a 2002 son los registros argentinos. La chapa «E.A.» que se ve en los carros viene del modelo 3D y no está documentada.
- No se afirma en qué avenida fue el desfile del 9 de julio de 1938. La calle, el puerto y el arsenal son recreaciones.
- El interior del corte transparente es un esquema: posiciones según la fuente, formas simplificadas.
- El auto blindado Crossley y el mercante son modelos aproximados. La tapa del reglamento es inventada.

## Modelo y música
- Tanque: «Vickers M1933», Jonas Prunskus, CC BY 4.0, adaptado.
- «San Lorenzo» (C. A. Silva), Banda del Pabellón de las Rosas, 1910; «Ídolos» (O. Fresedo), 1923: National Jukebox, Biblioteca del Congreso de EE. UU., dominio público en ese país.
- Himno Nacional Argentino e «Ituzaingó»: disco Standard de 78 rpm, Internet Archive, `78_himno-nacional-argentino_gbia0061083b`. Sin fecha en la ficha.
- «Avenida de las Camelias» (P. Maranesi, 1915): Internet Archive, `AvenidaDeLasCamelias`. **La ficha no indica licencia de la grabación**; conviene cambiarla antes de una publicación comercial.
- Público: Internet Archive, `crowd-cheering-whistle-applause-sound-effect-awarding-320-1`, marcado CC0 por quien lo subió.
- «Vigilia de Ceniza» y «Quebracho de Acero»: música original del proyecto.
- Civiles: doce modelos de Sketchfab, CC BY 4.0. Autores en [CREDITOS_MODELOS.md](../../docs/CREDITOS_MODELOS.md#civiles-de-1938).

## Datos en discusión
La película los muestra como tales, sin elegir en silencio:
- **Llegada:** el Colegio Militar habla de abril y fines de junio de 1938; Tank Encyclopedia, del 25 de mayo y el 7 de junio.
- **Motor:** de 50 a 90 HP según la fuente. El esquema del manual argentino lo pone adelante a la derecha.
- **Calibre de la ametralladora:** .303 o 7,65 mm.

## Cómo marcha la infantería
| Medida | De dónde sale |
|---|---|
| 120 pasos por minuto, 75 cm | [Instituto J. M. de Rosas de San Martín](http://institutorosasdegralsanmartin.blogspot.com/2010/11/en-el-ejercito-argentino-hasta-1949-se.html): regla hasta 1949. Se usa 122, lo que miden los discos de la época |
| Brazo hasta la altura del hombro | Reglamento de orden cerrado RFP-70-02 (2018), visto en resúmenes, no entero |
| Pierna a unos 45° frente al palco | Medio paso de ganso del Colegio Militar |
| Bracea sólo la derecha; izquierda a la cintura, puño cerrado; escarapela a la derecha del casco | Indicaciones del autor |

**No apareció un reglamento de infantería de los años 30: la forma exacta de 1938 es una reconstrucción.** El fusil es un Mauser 98, la familia del modelo argentino 1909, no ese modelo exacto.

## Recursos
Sirven en cualquier misión o cinemática. No ocupan nada hasta que se piden.

| Qué | Dónde | Cómo se usa |
|---|---|---|
| Paso redoblado y de parada, con y sin fusil | `src/46_desfile.js` | `e.paso = 'desfile_redoblado'`, `'desfile_parada'`, y `_arma` |
| Mauser al hombro, con la culata en la palma | `src/46_desfile.js` | `DESFILE.alHombro(e)` |
| Doce civiles con vida propia (respiran, siguen con la cabeza) | `src/46_desfile.js`, `modelos/civil_*.glb`, `modelos/civiles_1938.glb` | `DESFILE.civil(nombre, x, y, z, yaw)`, `DESFILE.gentio(lista, '_m')` |
| Vickers argentino, HAFDASA, banda, abanderado, caballos, público, palco | `src/46c_utileria.js` | `const U = utileria1938(); U.tanque(3, 0, 0, 0)` |
| Avenida, calle céntrica, galpón, pampa, puerto y sus luces | `src/46c_utileria.js` | `U.paseo()`, `U.avenida(1)`, `U.galpon()`, `U.pampa()`, `U.puerto()` |
| Sable y saludo con sable | `src/46_desfile.js` | `DESFILE.sable(e)`, `DESFILE.saluda(e, segundos)` |
| Vista derecha a caballo | `src/40_soldados.js` | `e.vista = -.95` |
| Paso de desfile del caballo | `src/92b_mulas.js` | `h.marcha = { paso: 1.05, alza: .3 }` con `h.v = 1.7` |
| Tacos y cascos a partir de una grabación | `cine/doce_vickers/pisadas.py` | `marcha()`, `caballos()`. Las grabaciones no están en el repositorio |
| Conversor de civiles, escarapela del casco | `tools/civiles.mjs`, `tools/escarapela.py` | instrucciones en cada archivo |

La lista completa de funciones está arriba de `src/46c_utileria.js`. El muestrario es la escena `butil`.
