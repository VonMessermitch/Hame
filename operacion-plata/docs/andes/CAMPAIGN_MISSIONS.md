# Misiones

| N.º | Misión | Estado |
|---|---|---|
| 1 | La última navegación | **jugable** |
| 2 | El canal de los fantasmas | **jugable** |
| 3 | Los hombres del fin del mundo | **jugable** |
| 4 | La nieve no perdona | hecha |
| 5 | El paso de los centinelas | propuesta |
| 6 | El tren de la Araucanía | propuesta |
| 7 | La línea de Malleco | propuesta |
| 8 | La ciudad de los puentes | propuesta (piloto de ciudad) |
| 9 | Los caballos de la cordillera | propuesta |
| 10 | El contraataque de Talca | propuesta |
| 11 | Antofagasta: ciudad de salitre | propuesta (piloto de desierto) |
| 12 | La bahía de los cañones | propuesta |
| 13 | La carretera central | propuesta |
| 14 | Rancagua no se rinde | propuesta |
| 15 | La capital de los Andes | propuesta |
| Extra | Bajo la superficie · El último tren de Valparaíso · La batería perdida | propuesta |

## Misión 1, fase por fase
1. **Sollado.** Hombres mareados, Bazán y su carta. Suena el megáfono.
2. **Cubierta.** Girar la manga, sujetar el bote, trincar los cajones entre golpes de mar. Después se abre la escotilla y Bazán queda colgado: no alcanza el tiempo para las dos cosas.
3. **Puente.** El telégrafo de máquinas y el «San Julián» atravesado.
4. **La carta.** Guardarla como está o escribirle el final.
5. **Amanecer.** Una mina, tres siluetas, la otra cubierta y un salvavidas.

**Bazán muere en todas las ramas.** Lo que cambia es la escotilla, el brazo de Mateo y la carta. Queda guardado en `PROG.and` para las misiones que siguen.

## Misión 2, fase por fase (`src/94_canal.js`, mapas en `src/93b_canal_mapas.js`)
| Fase | Qué pasa |
|---|---|
| 0 La voz | 17:10. Cabina de radio: buscar una voz en el dial y contestar «PQ» en Morse. Un chileno avisa que la boca norte está minada y nombra a Bazán |
| 1 Las dos bocas | Puente: boca sur (creerle) o norte (no creerle), `PROG.and.boca`. Después, guiar al «San Julián» con la lámpara de popa |
| 2 Zafarrancho | Pieza de 47 mm: reflector, batería y cinco lanchas. Una se rinde. Por la boca norte hay además dos minas |
| 3 La bodega uno | Fuego, brecha, dos válvulas, bomba y tres heridos, en el orden que se quiera, con el agua subiendo |
| 4 Máquinas paradas | Apagar los faroles y esconderse del haz del Latorre. Contestar «gracias» o callar, `PROG.and.mella` |

El texto original del usuario para esta misión llegó cortado; lo que falta se completó acá y es FICTICIO.

## Misión 3, «Los hombres del fin del mundo» (`src/94p_magallanes.js`)

Punta Arenas, lado chileno. Se juega con el soldado Baltazar Oyarzún, del Destacamento Magallanes, según el documento completo de la campaña. El Destacamento existió; el desembarco, las calles, los personajes y las órdenes son FICTICIOS.

| Fase | Qué pasa |
|---|---|
| 0 La orden (04:50) | Golpear puertas, tender el hilo al cerro y llevar munición a la plaza, en cualquier orden. Luces en el estrecho. |
| 1 La evacuación (08:20) | Tres grupos de vecinos hasta el camino del cerro, bajo fuego naval y con lanchas en la costanera. Al empalmar la línea, la batería del cerro responde. |
| 2 La bandera (10:10) | Valdivia retira la ametralladora de la plaza; Barrientos pregunta por la bandera. Se carga la máquina hasta el camino y se cubre al último camión. Arriar la bandera es optativo. |
| 3 El depósito (11:30) | Bajar entre patrullas. Quemar el pan del invierno, como dice la orden, o dejarle la llave a doña Rosario. |
| 4 Cerrar la estación (17:40) | Mella corta el hilo. Vista muda del pueblo; el cierre cambia con las dos decisiones. |

Decisiones guardadas: `bandera` y `deposito`. Lee `mella` (misión II). **Ninguna misión posterior usa todavía `bandera` ni `deposito`.**

## Misión VIII, «La ciudad de los puentes» (`src/95r_chillan.js`)

Chillán, lado chileno. Se juega con el subteniente Tomás Valdivia. La numeración es la del documento completo; las misiones V a VII todavía no están. Son FICTICIOS la batalla, los edificios, los personajes, el tren hospital y la voladura del puente. El trazado en damero y la estación al poniente son una condensación, no un plano. En la historia real, la ciudad fue destruida por el terremoto del 24 de enero de 1939 ([Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-3334.html)); el juego no lo menciona.

| Fase | Qué pasa |
|---|---|
| 0 El desayuno (06:30) | Un tranvía parado, ropa tendida y un relojero que da cuerda a relojes ajenos. Mesa bajo el parrón. Don Eulogio entrega la llave del reloj de la estación. Caen los primeros proyectiles. |
| 1 Los patios (07:10) | La calle Libertad está cortada: se avanza de patio en patio. Tres grupos escondidos (optativo). Dos órdenes de escuadra, en cualquier orden: Gallardo fija el hotel desde la imprenta y Cárcamo lo rodea. |
| 2 La vivienda (08:05) | Un guarda de tren argentino herido, con una carta de Mateo para Elena. Arancibia ordena seguir. Se deja al sanitario o se obedece. |
| 3 El tren hospital (09:20) | Agua para la caldera, reloj de la estación (optativo) y defensa de la avenida y la maestranza. Cae Barrientos: si el sanitario quedó con Peralta, llega con él y lo cura; si se obedeció, lo carga el jugador hasta el tren. El tren cruza el puente y los propios lo vuelan. |
| 4 Después (18:20) | Arancibia, el relojero, la carta al margen de una guía y la calle vacía. |

Decisión guardada: `chillan` = `sanitario` o `sigue`. **Ninguna misión posterior la usa todavía.**

## Episodio argentino «La estancia», fase por fase (`src/94z_estancia.js`)

Era la misión 3 cuando el documento estaba cortado. Se elige en el menú y no se encadena con la IV.
| Fase | Qué pasa |
|---|---|
| 0 El desembarco | 06:40. A remo hasta Cabo Manso; varar el bote, bajar el cajón y el teléfono; el farero Anselmo |
| 1 La estancia | Agua, teléfono y seis ovejas al corral, en cualquier orden. Al anochecer, Elena escribe la carta de Mateo y ofrece mandar la de Bazán (`PROG.and.correo`) |
| 2 Gente en el alambre | 22:40. Vienen por el teléfono: alambrado, playa y corral. Una bengala prende el galpón |
| 3 El galpón | Sacar a los heridos de a uno. Elena sale con un farol, los dos bandos dejan de tirar y dos chilenos entran a ayudar |
| 4 La tranquera | 07:10. Abrirle a Elena o pedirle que se quede (`PROG.and.elena`) |

Toda la misión es FICTICIA: la estancia, el cabo, los personajes y el combate. `correo` y `elena` quedan guardados; **todavía ninguna misión los usa**.

## Misión 4, fase por fase (`src/95_andes_nieve.js`)
| Fase | Qué pasa |
|---|---|
| 0 La línea | 14:20. Fogón, línea telefónica cortada, empalme y huellas. Hay que llegar al refugio antes del temporal |
| 1 El refugio | Estufa, llamada a Quiroga: nadie sabe de qué lado de la raya queda el refugio |
| 2 La noche | Dos patrullas, una advertencia y un tiro que no se sabe quién hizo. Rodean por los pinos y por el arroyo |
| 3 El portezuelo | La casamata con Madsen. Se llega por pinos, arroyo o senda (`PROG.and.paso`) |
| 4 Viento blanco | Se sigue el cable a ciegas. Un chileno herido y Huenchumil: trineo, farol o seguir (`PROG.and.nieve`) |
| 5 Final | Con el trineo, Huenchumil y Soria tocan «Una sola puerta» en el refugio (`src/95b_refugio_musica.js`); con las otras dos, el alba donde quedaron |

Si Mateo se quebró el brazo en la 1, en la 3 es uno de los heridos del galpón y su lugar lo toma el conscripto Britos.

## Misión 4: la columna y Moro (`src/94q_columna.js`, `src/92b_mulas.js`)

- **Apertura** (la del documento, con su diálogo textual): negro, viento, una hebilla, un caballo que resopla; la cámara sale de atrás de una roca y la columna de hombres y mulas cruza la ladera; uno resbala y otro lo agarra.
- **Moro**, el caballo de Luque, acompaña al jugador desde el campamento. En el temporal se quiebra una mano. Se corta la carga, que queda en la nieve, y el jugador decide: taparlo con la manta o un tiro (en negro, sin mostrarlo). Se guarda en `moro` y cambia el cierre de la misión.
- Si el modelo del caballo no se pudo bajar, la escena de Moro no se juega y el cierre no lo nombra.
