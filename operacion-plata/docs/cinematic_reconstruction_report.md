# «La quinta copa»: informe de reconstrucción cinematográfica

Cortometraje de 120 segundos, 33 planos, hecho con el motor del juego. Código: `src/95q_quinta_copa.js`. Guion y diálogos: `cine/quinta_copa/README.md`.

## Qué se tomó del video de referencia y qué no

El video es una grabación de pantalla de una película comercial. Sirvió de inspiración técnica y dramática.

| Se tomó | Dónde |
|---|---|
| Curvas de giro, inclinación y ladeo de la cabeza, y apertura de párpados (cinco tramos, 16,6 s en total) | `src/95p_quinta_datos.js`; planos 05, 09, 11a, 20, 21 y 27 |
| La idea de una fila de tanques ardiendo en la nieve y de soldados que cruzan delante del fuego | Planos 14a y 14b, con otra puesta: noche, cable, farol y patrulla vista por quien se esconde |
| El contraste entre interior apretado y nieve abierta, y los silencios antes de decidir | Todo el corto |

No se usaron su audio, su música, sus diálogos, sus caras, sus personajes ni sus imágenes.

**Límites de la captura.** La cara se detectó en el 94 al 100 % de los cuadros de los tramos usados. Los brazos se detectaron mal (visibilidad menor a 0,4 en casi todo el video), así que no se copiaron: están animados en el motor. El primer plano nocturno del video tampoco sirvió.

## Planos

La confianza indica qué tan limpio queda el plano en el motor, revisado en fotos fijas y en la filmación.

| Plano | Entra | Sale | Dura | Tipo | Ángulo | Movimiento | Lente (°) | Personajes | Acción principal | Acción secundaria | Mirada | Emoción | Escenario y objetos | Luz | Sonido | Transición | Reutiliza | Creado | Confianza |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 01 | 0:00.0 | 0:07.4 | 7.4 s | General | Apenas bajo | Acercamiento lento | 47→43 | Nadie | El refugio solo en la nieve; una ventana encendida, dos lunas | Nieve, humo de la chimenea | — | Soledad | Refugio, trineo, barriles, pinos | Luna azul; ventana ámbar | Viento, ráfaga, artillería lejana, voz de Varsk, tema al piano sin su quinta nota | Desde negro | Mapa de «La nieve no perdona», pinos, clima | Lunas, luz de ventana | Alta |
| 02 | 0:07.4 | 0:10.6 | 3.2 s | Detalle | A la altura de la mesa | Deriva lateral | 27→25 | Varsk (manos) | Sirve la cuarta copa; frena; sirve la quinta | El nivel sube en la copa | Copa vacía | Terquedad | Mesa, cinco copas, botella | Farol | Líquido, fuego | Corte por contraste: del frío a lo tibio | Manos y brazos del soldado | Copas, botella, chorro | Alta |
| 03 | 0:10.6 | 0:15.1 | 4.5 s | General interior | Alto, sobre el lugar vacío | Acercamiento | 53→50 | Varsk, Ilya, Dresk, Kovan | Varsk empuja la quinta copa; Ilya la deja frente al tronco vacío | Los otros la siguen con los ojos | La copa | Duelo que nadie nombra | Cama, retratos, guitarra | Farol y estufa | Metal contra madera | Corte | Escenario del refugio, sentado | Mesa de los cinco | Alta |
| 04 | 0:15.1 | 0:17.5 | 2.4 s | Primer plano | Al ojo | Acercamiento corto | 30→27 | Ilya | «¿Y esa para quién es?» | Baja apenas la cabeza | Varsk | Inocencia | Ventana tapiada | Farol | Voz | Corte en la mirada | Cuerpo y skin del repo | — | Alta |
| 05 | 0:17.5 | 0:21.6 | 4.1 s | Primer plano | Al ojo | Acercamiento | 28→24 | Varsk | «Para Teska. Salió a arreglar la línea.» | Parpadea, mira la copa y después al chico | Copa → Ilya | Calma que cuesta | — | Farol | Voz | Contraplano, mismo eje | Skin del marino veterano | Curva «charla» de cabeza y párpados | Alta |
| 06 | 0:21.6 | 0:25.5 | 3.9 s | Primer plano | Al ojo | Deriva | 31→28 | Dresk | «Hace tres noches, decarca. Teska ya no toma.» | Levanta la copa y no llega a beber | Varsk → copa | Enojo que tapa pena | Copa | Farol | Voz | Contraplano | Skin con barba | Copa que sigue a la mano | Media |
| 07a | 0:25.5 | 0:27.0 | 1.5 s | Detalle | Bajo | Deriva | 30→27 | — | El teléfono muerto llama | — | — | Susto | Teléfono de campaña | Rebote de la mesa | Timbre 1 y 2 | El timbre se adelanta al corte | Teléfono, timbre | — | Alta |
| 07b | 0:27.0 | 0:29.5 | 2.5 s | Plano de reacción | Alto, desde el teléfono | Deriva | 50→46 | Los cuatro | Giran la cabeza de a uno | Nadie se levanta | Al teléfono | Miedo | Mesa | Farol | Timbres 3, 4 y 5 | Corte | Mirada del motor | — | Alta |
| 08 | 0:29.5 | 0:32.5 | 3.0 s | Primerísimo plano | Al ojo | Acercamiento | 27→23 | Varsk | «Cinco golpes.» | — | Teléfono | Reconoce | — | Farol | Voz, silencio | Corte | — | — | Alta |
| 09 | 0:32.5 | 0:37.2 | 4.7 s | Medio corto | Tres cuartos | Acercamiento | 36→30 | Varsk | Escucha: estática y alguien que respira | Cambia la mirada cuando entiende | Al vacío | Esperanza y miedo | Auricular | Farol | Estática, tres respiraciones | Elipsis: ya está de pie | Teléfono, estática | Auricular con cable; curva «perfil» | Alta |
| 10 | 0:37.2 | 0:41.1 | 3.9 s | Medio corto | Al ojo | Acercamiento | 32→28 | Dresk | «Si lo agarraron, el código lo tienen ellos. Es una trampa.» | Golpea el aire con la mano | Varsk | Razón | — | Farol | Voz, pulso de timbal | Contraplano | — | — | Alta |
| 11a | 0:41.1 | 0:47.1 | 6.0 s | Primer plano | Al ojo | Acercamiento largo | 33→27 | Varsk | «Puede ser.» Cuelga. «El que llama así, es mío.» | Mira la copa antes de decidir | Dresk → copa → Dresk | Decisión | Auricular | Farol | Voz, trompa | Contraplano | — | Curva «duda» | Alta |
| 11b | 0:47.1 | 0:50.2 | 3.1 s | Medio de tres | Al hombro | Leve | 42→39 | Varsk, Ilya, Kovan | «Ilya. El farol.» El farol cambia de mano | El cuarto se oscurece | Se miran | Confianza | Farol | La luz viaja con el farol | Voz, cuerdas | Corte | Farol | Entrega de mano a mano | Media |
| 12 | 0:50.2 | 0:55.0 | 4.8 s | General | Bajo | Acerca y sigue | 44→40 | Varsk | Abre, sale y cierra | El rectángulo de luz se apaga en la nieve | Al frente | Salto al vacío | Puerta | Cálida contra azul | Puerta, ráfaga, viento | El viento se adelanta | Puerta animada, clima | Luz de la puerta | Alta |
| 13 | 0:55.0 | 0:59.0 | 4.0 s | Medio con la mano | Al pecho | Acompaña | 29→36 | Varsk | Avanza agarrado al cable | La mano se desliza | Adelante | Esfuerzo | Cable y postes | Luna y farol | Pasos en nieve, alambre | Corte en movimiento | Cable de guía | Mano que recorre el cable | Alta |
| 14a | 0:59.0 | 1:01.6 | 2.6 s | Gran general | Bajo | Retroceso lento | 32→29 | Varsk, chico en el cuadro | Llega a tres tanques ardiendo en fila | Humo negro, fuego acostado por el viento | Los tanques | Pequeñez | Tres tanques, camión, nieve removida | Fuego naranja sobre nieve azul | Fuego, ametralladora lejana | Corte | Fuego y humo del motor | Tanque BT-5 (CC BY) | Alta |
| 14b | 1:01.6 | 1:03.6 | 2.0 s | General sobre el hombro | Bajo | Casi quieto | 33→30 | Varsk, patrulla veyrn | Se agacha y tapa el farol; la patrulla cruza ante el fuego | Cinco soldados cargan el fusil | La patrulla | Peligro | Tanques, cable | Contraluz de fuego | Equipo, pulso | Corte | Marchas de soldado, en cuclillas | — | Alta |
| 15 | 1:03.6 | 1:08.6 | 5.0 s | Medio → suelo | De alto a ras | Baja con él | 40→36 | Varsk | Bengala: queda blanco. Se tira. Trazadoras | La nieve salta alrededor | La bengala | Terror | Postes | Blanca y dura | Bengala, ametralladora | El destello corta | Cuerpo a tierra, trazadoras | Bengala que cuelga | Alta |
| 16 | 1:08.6 | 1:12.4 | 3.8 s | General | Bajo | Retrocede delante de él | 46→42 | Varsk | Corre entre dos explosiones | — | Adelante | Instinto | Tanques | Cae la bengala | Silbido, explosiones, cuerdas | Corte en la acción | Carrera, estallidos | — | Alta |
| 17a | 1:12.4 | 1:14.7 | 2.3 s | General del puesto | Alto | Acercamiento | 48→40 | Varsk, Teska, soldado | Cae adentro; el farol descubre dos figuras | — | Teska | Alivio que se corta | Bolsas, techo vencido, cajones | Farol | Golpe, madera | El golpe corta la música | Bolsas, cajones | Puesto de la línea | Alta |
| 17b | 1:14.7 | 1:17.4 | 2.7 s | Primer plano | Apenas bajo | Deriva | 36→31 | Teska | Muerto, escarchado, con el auricular en la mano | Nada se mueve | Cerrados | Pena | Auricular | Farol | Estática; piano y violonchelo | Contraplano | Skin, párpados nuevos | Escarcha en el shader | Alta |
| 18 | 1:17.4 | 1:20.2 | 2.8 s | Detalle → medio | Alto | De la manija a la cara | 34→32 | Soldado veyrn | Una mano viva gira la manija; levanta la vista | Tiembla | Varsk | Sorpresa | Teléfono, manija | Farol | Manija, respiración | Corte por acción | Teléfono | Manija | Alta |
| 19 | 1:20.2 | 1:22.8 | 2.6 s | Medio | Bajo | Acercamiento | 52→47 | Varsk | Apunta | La mano no tiembla | El soldado | Amenaza | Pistola | Farol | Cerrojo | Contraplano | Pistola Steyr | — | Alta |
| 20 | 1:22.8 | 1:27.7 | 4.9 s | Primer plano | Al ojo | Acercamiento | 28→24 | Soldado veyrn | «Él me enseñó. Cinco golpes… y alguien viene.» | Mira a Teska y vuelve | Varsk → Teska → Varsk | Ruego sin rogar | — | Farol | Voz, violas | Contraplano | Misma cara que Ilya, a propósito | Curva «habla» | Alta |
| 21 | 1:27.7 | 1:32.1 | 4.4 s | Primerísimo plano | Al ojo | Acercamiento muy lento | 27→22 | Varsk | No dice nada. Baja el arma | Parpadea; mira a Teska | Soldado → Teska → soldado | Clímax | — | Farol y luna | Tres notas de piano | Contraplano | — | Curva «charla» | Alta |
| 22 | 1:32.1 | 1:35.1 | 3.0 s | Medio de dos | Al hombro | Leve | 44→41 | Varsk, soldado | Le tiende la mano. «Arriba.» | El chico tarda en creerlo | Se miran | Piedad | Puesto | Farol | Voz, violonchelo | Fundido corto | — | Mano con mano | Media |
| 23 | 1:35.1 | 1:40.4 | 5.3 s | Gran general | Alto | Sube y se aleja | 36→33 | Varsk, soldado | Vuelven siguiendo el cable | Uno sostiene al otro | El refugio | Cansancio | Cable, huellas | Alba dorada | Pasos, cuerdas en mayor | Desde negro | Mapa del alba, huellas | — | Alta |
| 24 | 1:40.4 | 1:44.6 | 4.2 s | General interior | Al hombro de la mesa | Leve | 52→48 | Todos | Se abre la puerta; Dresk se para | Ilya y Kovan no se mueven | El desconocido | Tensión | Mesa puesta | Día frío por la puerta | Puerta, tronco | Corte | — | — | Alta |
| 25a | 1:44.6 | 1:46.9 | 2.3 s | Medio corto | Al ojo | Leve | 34→30 | Dresk | «Ésa es la copa de Teska.» | — | El chico | Bronca | — | Ventana | Puerta, voz | Elipsis | — | — | Alta |
| 25b | 1:46.9 | 1:49.4 | 2.5 s | Primer plano | Al ojo | Acercamiento | 32→28 | Varsk | «Lo mandó Teska.» | Dresk se sienta, fuera de cuadro | Dresk | Autoridad quieta | — | Ventana | Voz | Contraplano | — | — | Alta |
| 26 | 1:49.4 | 1:51.9 | 2.5 s | Detalle | A la mesa | Deriva | 32→29 | Ilya, soldado (manos) | Ilya empuja la copa hasta unas manos que tiemblan | — | La copa | Aceptación | Quinta copa | Farol | Metal; suena el teléfono | El timbre se adelanta | — | — | Media |
| 27 | 1:51.9 | 1:57.0 | 5.1 s | Medio → primer plano | Tres cuartos | Acercamiento largo | 34→27 | Varsk | «Puesto cinco. ¿Cuántos quedan?» Mira la mesa. «Cinco.» | Tarda tres segundos en contestar | La mesa | Verdad nueva | Auricular | Ventana | Voz por línea | Corte | — | — | Alta |
| 28 | 1:57.0 | 2:00.0 | 3.0 s | General interior | Igual al plano 03 | Retroceso | 52 | Los cinco | La mesa completa; Varsk levanta la copa | Nadie habla | El chico | Paz breve | Cinco copas | Farol que se apaga | Tema entero; la quinta nota cae sobre el negro | Fundido a negro | — | — | Alta |

## Decisiones

- **Un solo reloj.** `QC.t` ordena cámara, actores, voces y efectos. Si el teléfono se atrasa, la imagen alcanza a la música.
- **Modelos como vienen.** Los soldados llevan su propio casco o gorra. Sólo el azul marino de Varsk y Kovan pasa a verde oliva en el shader, para que la escuadra sea una; los archivos no cambian. La gorra de Varsk conserva su leyenda.
- **Ilya y el soldado veyrn tienen la misma cara.** Es a propósito: por eso Varsk no dispara.
- **Eje.** En la mesa la cámara queda siempre del lado de la puerta o entre los que hablan. El plano 28 repite el encuadre del 03, con el lugar vacío ocupado.
- **Entrar y salir.** La película es un capítulo aparte (`q5`): no cambia el progreso, se puede saltar y al terminar vuelve a su pestaña.

## Lo que queda por mejorar

- Las cejas no se mueven: la malla de la cara no tiene vértices suficientes.
- En los planos 11b, 22 y 26 las manos se tocan por posición, sin que los dedos se cierren del todo sobre el otro.
- No se probó en un teléfono.
