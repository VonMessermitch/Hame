# Manual de sonido

Qué dicen las fuentes, cómo sonaba el juego (medido el 23/12/2026), qué se cambió y qué falta.
Marcas: **[leída]** la fuente se abrió y se leyó la parte citada; **[resumen]** solo se vio el resumen del buscador, hay que abrirla antes de apoyarse en ella.

## 1. Cómo estaba el juego antes de los cambios

| Qué | Medido | Referencia |
|---|---|---|
| Combate pleno simulado (explosión, ametralladoras, fusiles, música) | pico +7,8 dBFS; **5,6 % de las muestras recortadas** | pico máximo −1 dBTP |
| Tiro propio y ametralladora cerca | pico +4,9 dBFS; 0,9 % recortado | −1 dBTP |
| Voces de Plata y Andes | −17,4 LUFS de mediana | parejas entre sí |
| Voces de Formosa | −20,4 LUFS de mediana | **3 dB más bajas que el resto** |
| Voz más baja (`h2`) | −24,7 LUFS | 7 dB bajo la mediana |
| Muestras de disparo y explosión | picos de +3 a +6 dB sobre el tope dentro del MP3 | dejar margen |
| Reverberación por ambiente | no hay | — |
| Demora del sonido por distancia | no hay | 343 m/s: a 75 m, 0,22 s |
| Variantes por arma | 1 o 2 | varias, para que no suene a máquina |
| Pasos | 3 por superficie, 2 en agua | — |
| Volúmenes separados (efectos, voz, música) y subtítulos | ya están | pauta básica de accesibilidad |

La simulación usa las muestras y el compresor reales, con una cantidad de sonidos elegida a mano; en una partida concreta el porcentaje cambia. Se repite con `node tools/mide_mezcla.cjs`. El compresor de entonces (umbral −14, relación 5) deja pasar los ataques: el recorte lo hace la salida.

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
  - En «Quebracho de Acero» el rasguido usaba tres cuerdas; hecho: seis cuerdas y bajo tapado.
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

## 7. Hecho y pendiente

**Hecho** (23/12/2026). Audio real de cuatro partidas jugadas por el bot, unos 27 s cada una:

| Misión | Recorte antes | Ahora | Pico antes | Ahora | LUFS antes | Ahora |
|---|---|---|---|---|---|---|
| Plata 2 | 7,97 % | 0 % | +10,0 | −2,7 | −3,1 | −14,1 |
| Formosa 1 (fase 2) | 0,09 % | 0 % | +3,8 | −3,7 | −8,5 | −17,6 |
| Formosa 4 | 0,07 % | 0 % | +3,2 | −3,7 | −8,6 | −16,8 |
| Formosa 6 (fase 1) | 0,15 % | 0 % | +3,5 | −3,9 | −8,4 | −16,6 |

Las partidas no son idénticas entre sí: sirven para ver el orden de magnitud. Plata 2 queda más fuerte por los cañones del buque.

- **Salida** (`salida`, `src/70_audio.js`): margen, limitador rápido y tope suave. Ningún efecto pasa de 1,6 veces un tiro cercano.
- **Voces** (`tools/nivela_voces.py` → `src/69b_voces_nivel.js`): 398 medidas, 247 corregidas al reproducir; de −24,7…−15,9 a −17,7…−17,0 LUFS. Los audios no se tocaron. Al hablar, los efectos bajan unos 4 dB. Con voces nuevas, volver a correrlo.
- **Eco** (`src/69c_lugares.js`): ocho lugares sintetizados, una sola reverberación. `pasoOido` elige según techo y paredes. Lejos se oye más eco que tiro.
- **Distancia:** el sonido tarda lo que tarda (343 m/s, tope 1,2 s) y las balas que pasan cerca chasquean antes que el estampido.
- **Música** (`tools/toca.py`, `tools/zamba.py`): rasguido de seis cuerdas con vaivén, bajos tapados en las tres negras (combate), enlaces de bajo entre frases (menú), muestras alternadas y dos guitarras separadas. Melodías, acordes y tiempos, iguales.

### Banco aparte, misiones y animales

- **`sonidos/banco.json`** (3,4 MB, 212 sonidos): el juego lo baja al empezar; si no puede, suena lo de `snd/`. Se arma con `tools/banco_audio.py` (recortes) y después `tools/banco.py`. En un clon nuevo hay que correr los dos: `banco/_wf/` (Western Front) no se versiona suelto.
- **Misiones** (`src/72_sonidos_mision.js`): variantes por arma, tomas lejanas a más de 70 m, cerrojo, vainas, impactos por material, pasos por superficie y detalles sueltos por misión (tabla `MIS`). El arma del jugador no cambia de identidad: solo varía el tono.
- **Animales** (`src/97c_animales_son.js`, tabla `VOZB`): una voz cada 1,2 s como mucho, callados si alguien habla, reaccionan a tiros a menos de 45 m.
- **Origen:** `banco/PROCEDENCIA_ARMAS.md` y `banco/PROCEDENCIA_ANIMALES.md`. Buena parte del banco del repo lleva etiquetas de juegos comerciales: el dueño lo usa para uso personal. Habría que reemplazarlo antes de distribuir el juego.

**Pendiente:** prioridades entre sonidos; opción de mono.

## 8. Escuchar

Ninguna medición reemplaza el oído. Revisar cada cambio en: parlante del teléfono, auriculares y volumen bajo. En cada uno: ¿se entienden las voces en pleno combate?, ¿molesta algún sonido repetido?, ¿se sabe de dónde vienen los tiros?
