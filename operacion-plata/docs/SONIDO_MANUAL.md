# Manual de sonido

Qué dicen las fuentes, cómo está el juego hoy (medido el 23/12/2026) y qué conviene hacer, en orden.
Marcas: **[leída]** la fuente se abrió y se leyó la parte citada; **[resumen]** solo se vio el resumen del buscador, hay que abrirla antes de apoyarse en ella.

## 1. Cómo está el juego

| Qué | Medido | Referencia |
|---|---|---|
| Combate pleno simulado (explosión, ametralladoras, fusiles, música) | pico +7,8 dBFS; **5,6 % de las muestras recortadas** | pico máximo −1 dBTP |
| Tiro propio y ametralladora cerca | pico +4,9 dBFS; 0,9 % recortado | −1 dBTP |
| Voces de Plata y Andes | −17,4 LUFS de mediana | parejas entre sí |
| Voces de Formosa | −20,4 LUFS de mediana | **3 dB más bajas que el resto** |
| Voz más baja (h2x, un caso) | −24,7 LUFS | 7 dB bajo la mediana |
| Muestras de disparo y explosión | picos de +3 a +6 dB sobre el tope dentro del MP3 | dejar margen |
| Reverberación por ambiente | no hay | — |
| Demora del sonido por distancia | no hay | 343 m/s: a 75 m, 0,22 s |
| Variantes por arma | 1 o 2 | varias, para que no suene a máquina |
| Pasos | 3 por superficie, 2 en agua | — |
| Volúmenes separados (efectos, voz, música) y subtítulos | ya están | pauta básica de accesibilidad |

La simulación usa las muestras y el compresor reales, con una cantidad de sonidos elegida a mano; en una partida concreta el porcentaje cambia. Se repite con `node tools/mide_mezcla.cjs`. El compresor de hoy (umbral −14, relación 5) deja pasar los ataques: el recorte lo hace la salida.

## 2. Sonoridad

- Sony ASWG-R001 v1.10, para portátiles: **−18 LKFS ±2**, pico real **−1 dBTP** como máximo; para consola de living, −24 ±2. Se mide todo junto, no solo diálogos, **30 minutos como mínimo** de juego representativo. [leída] (https://gameaudiopodcast.com/ASWG-R001.pdf)
- Es de 2013 y para consolas de Sony. No es obligatoria en Android, pero es el blanco portátil más concreto que apareció.
- El compresor de Web Audio suma una ganancia fija propia que depende de umbral, relación y rodilla. En Chrome, con los valores de hoy, medí +0,7 dB. [leída] (https://www.w3.org/TR/webaudio/)

## 3. Mezcla de combate

- **Mezcla HDR (DICE, Battlefield: Bad Company):** cada sonido lleva una sonoridad lógica y se escala según lo más fuerte que se oye en ese momento; no es un compresor sobre la onda. [resumen] (https://www.slideshare.net/slideshow/adaptive-mixing-in-frostbite/3128152)
- Traducción barata para el teléfono: con un cañonazo cerca, bajar unos dB ambiente, tiros lejanos y música durante medio segundo.
- **Voces:** bajar la música debajo del diálogo, y mejor aún solo las frecuencias que le compiten. [resumen] (https://www.audiokinetic.com/en/blog/surgical-dialogue-mix) No encontré un número de decibeles para juegos; un trabajo sobre televisión menciona 16 a 23 LU entre voz y fondo.
- **Accesibilidad:** volúmenes separados, subtítulos, y opción de mono. [resumen] (https://gameaccessibilityguidelines.com/intermediate/) Falta el mono, útil con un solo auricular o un solo parlante.

## 4. Disparos

- Un arma se arma con capas: mecánica, graves, detalle cercano, detalle lejano y cola. [leída] (https://splice.com/blog/design-weapon-sound-video-games/)
- **La cola va aparte del disparo seco**, para cambiarla según el lugar: monte, calle, trinchera, refugio. [leída, misma nota]
- Las armas ajenas necesitan solo dos versiones, cerca y lejos. Eso ahorra memoria y le deja lugar al arma propia. [leída, misma nota]
- El estampido dura 3 a 5 ms y viaja a la velocidad del sonido; lo largo que se oye son los rebotes. Es más fuerte hacia donde apunta el caño. [leída] (https://fdn.montana.edu/rmaher/publications/maher_aac_0406.pdf)
- La bala supersónica trae su propio chasquido, que **llega antes** que el estampido: 4,4 ms antes en una prueba a 6,3 m con .308. Más lejos la diferencia crece. [leída, mismo texto; lo último es deducción geométrica]
- Medir tiros de 10 a 800 m: Maher y Shaw, «Deciphering Gunshot Recordings», 2008. [resumen] (https://exponent.montana.edu/rmaher/publications/maher_aesconf_0608_1-8.pdf)

## 5. Guitarra y acordeón

- **Chamamé, guitarras de Mateo Villalba** (Troitiño y Polemann, UNLP): rasguidos con las **seis cuerdas**, cargando los graves; a veces el bajo marca las tres negras del 3/4 con fundamental, tercera y quinta, **tapado con la palma**; melodías de enlace entre frases, por grado conjunto, hacia una nota del acorde que llega. [leída en parte] (https://jornadassecyt.fba.unlp.edu.ar/JIDAP2019/jidap/eje1/eje1-05.pdf)
  - En «Quebracho de Acero» el rasguido usa tres cuerdas: pasarlo a seis y sumar ese bajo tapado es la mejora más directa.
- **Chacarera** (Tajan, UNLP; no es sobre chamamé): 6/8 agudo y 3/4 grave a la vez; el peso cae en la segunda y tercera negra. La mano sube y baja siempre, aunque no toque: las variantes nacen de qué golpe suena. [leída en parte] (https://jornadassecyt.fba.unlp.edu.ar/Jidap_pdf/eje_3/Tajan.pdf)
  - Alternar la dirección del rasguido en ese vaivén, en lugar de sortearla.
- **Muestras:** rotar tomas distintas de la misma nota; variar la fuerza dentro del acorde, con cuidado de no exagerar el azar. [resumen] (https://plugin-alliance.com/en/blog/blogpost/items/5-tips-to-make-virtual-guitars-sound-real.html)
- El acordeón de botones en el chamamé: hay un artículo en Redalyc que no se pudo abrir (acceso negado). (https://www.redalyc.org/journal/7876/787682987003/787682987003.pdf)

### Si se graba con instrumentos de verdad
- Guitarra: micrófono hacia el traste 12, a 15–30 cm. Frente a la boca retumba. [resumen] (https://rode.com/en-us/about/news-info/three-simple-techniques-for-recording-better-acoustic-guitar)
- Acordeón: dos micrófonos, uno por lado; a unos 30 cm del teclado y 10–15 cm del lado de los bajos. Muy cerca exagera lo que tiene enfrente. [resumen] (https://www.shure.com/en-US/performance-production/louder/eight-ways-to-mic-an-accordion)

## 6. Material libre para bajar

| Qué | Licencia | Tamaño | Notas |
|---|---|---|---|
| The Free Firearm Sound Library (https://opengameart.org/content/the-free-firearm-sound-library) | CC0 según su página | 194 MB | Cerrojo, automáticas, pistolas. Sin confirmar si trae Mauser ni tomas lejanas |
| Gunshot sounds (https://opengameart.org/content/gunshot-sounds) | CC0 según el buscador | 5,5 MB | Mosin Nagant, SKS, CZ-52, escopeta. Un comentario se queja del ruido de fondo |
| OpenAIR, respuestas de salas (https://www.openair.hosted.york.ac.uk) | CC BY según un trabajo de 2026 | — | Mirar la licencia de cada una |

La reverberación también se puede **sintetizar por código**, como ya se hizo para la música: sin licencias y pesa casi nada.

## 7. Plan, de más a menos efecto por esfuerzo

1. **Sacar la distorsión:** margen a la entrada, limitador rápido y tope suave a la salida. Con la cadena candidata, el combate pleno pasa de 5,6 % a 0 % recortado. Suena más bajo (rms −17 contra −7): hay que ajustar el nivel hacia −18 LUFS y escucharlo.
2. **Emparejar voces:** todas a −17,4 LUFS. Lo de Formosa sube 3 dB.
3. **Distancia creíble:** demora por velocidad del sonido y chasquido de bala antes del estampido.
4. **Colas por ambiente:** abierto, calle, trinchera, interior; una sola reverberación compartida por escena para cuidar el teléfono.
5. **Más variantes de disparo**, versión cercana y lejana, con la biblioteca CC0.
6. **Prioridades en combate:** lo fuerte y cercano aparta a lo demás por un instante.
7. **Guitarra:** seis cuerdas, bajo tapado y vaivén de la mano; rehacer los temas.
8. **Opción de mono** en Ajustes.

## 8. Escuchar

Ninguna medición reemplaza el oído. Revisar cada cambio en: parlante del teléfono, auriculares y volumen bajo. En cada uno: ¿se entienden las voces en pleno combate?, ¿molesta algún sonido repetido?, ¿se sabe de dónde vienen los tiros?
