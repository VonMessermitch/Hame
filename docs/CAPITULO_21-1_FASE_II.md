# Capítulo 21/1 · Varesk sitiada · FASE II — informe

Archivo jugable: `Aethrion_Capitulo_21-1.html` (build: `python3 c211/tools/build_c211.py`).
Módulo nuevo: `c211/src/c211_fase2.js` (añadido a `MODS` del build). Se apoya en la vida civil (`C.lifeAPI` de
`c211_vida.js`) y en el kit del nivel; no hay una IA nueva por evento ni cambios de cámara.

## Reglas cumplidas
- **El jugador nunca pierde el control**: ningún evento corta, oscurece, teletransporta ni mueve la cámara. Todo ocurre en el mundo
  y se puede mirar, ignorar o intervenir.
- **Director por proximidad**: como mucho un acontecimiento mayor y uno menor a la vez, pausa de 28–48 s entre menores, y cada
  uno ocurre una sola vez por partida (marcado en la memoria). Si el jugador se aleja más de 220 m, el mayor se cierra.
  Al recargar un punto de control, el evento en curso se da por terminado (no se repite).
- **Combate real**: los enemigos de los eventos son los del nivel (`spFoe`), la artillería usa `shell` del nivel, las
  explosiones `blast` (con daño). Los diálogos usan los subtítulos `say`/`radio` existentes.

## Acontecimientos mayores
| | Dónde / cuándo | Qué pasa | Resultado |
|---|---|---|---|
| **A · Puente** | Canal, z −182 · actos III–IV, al acercarse | Un camión baja por la orilla este y entra en un puente de pontoneros; el tramo central cede (gira sobre su pivote), el camión se hunde de morro en el canal y el depósito estalla. Los centinelas corren a la orilla; dos supervivientes salen vadeando, uno cojeando. | Se puede **ayudar** ([E]): +2 granadas, +15 de salud y el zapador Kell revela el depósito de municiones. Fuego persistente y escena en la orilla hasta el acto VI. |
| **B · Campanario** | Calle de los Pescadores · actos I–II | La Sección Dorn está clavada tras un carro. Un tirador (enemigo real) en la Capilla de Santa Vela dispara cada 3–6 s; se le ve el destello de la mira. Un soldado intenta avanzar y lo hacen volver. Dorn pide ayuda. | Al abatirlo: munición, consejo de ruta (calle de los Toneleros) y la sección avanza. En el acto II, la Sección Dorn cubre el flanco oeste de la plaza (2 enemigos menos). |
| **C · Cepelín Kaiser** | Cielo · actos II–IV | Se reutiliza el modelo `mkZep12` (cepelín clase Kaiser de la misión XI, 150 m) con hélices girando, sonido `zep` posicional y sombra en el suelo. Pasa a ~60 m del jugador y suelta hasta 4 bengalas (sprites aditivos y disco de luz en el suelo, sin luces dinámicas nuevas). Merten y Hallmann reaccionan. | Ambiente y lectura del mapa con luz. |
| **D · Derrumbe** | Calle de los Almacenes (hueco entre naves) · actos IV–V | Casa ya tocada, con la fachada del primer piso apuntalada. Silbido de obús, impacto, polvo y cascotes; la fachada cae girando sobre su base y se cambia por un montón de escombros. Tres civiles salen corriendo del portal. | Escombros con colisión que estrechan la calle. Si el jugador está debajo, recibe daño y queda fuera del montón. |

## Acontecimientos menores (contextuales)
Soldados que discuten órdenes contradictorias · teniente que busca supervivientes entre escombros · civiles que cruzan bajo
fuego de MG (trazadores e impactos) · patrulla que encuentra un acceso tapiado y se va por otro lado · herido que pide agua
(dar agua: munición) · camillero que pide ayuda (ayudar: +25 de salud) · explosión lejana que hace temblar fachadas cercanas ·
patrulla en retirada desde la estación · mensajero que cruza corriendo · MG enemiga barriendo una calle desde una ventana
alta. Se eligen por acto y cercanía (o, los "de ambiente", alrededor del jugador), de a uno.

## Objetivos secundarios y consecuencias
| Objetivo | Cómo | Consecuencia real |
|---|---|---|
| **A · Radiotelegrafista Ilsen** (actos III–IV, casa del callejón de los Curtidores) | Voz desde dentro → despejar la viga y los cascotes de la puerta ([E] 3,4 s) → atenderlo → **defenderlo** de 3 enemigos que bajan por la calle → **escoltarlo** (sale por la puerta y te sigue; si te alejas >45 m se agacha y espera) hasta la escuadra. | En los actos V a VII, una vez por acto: intercambio de radio con coordenadas y **una salva real** (`shell`) sobre el grupo enemigo del acto. Si no se rescató: Merten avisa de que nadie contesta y no hay apoyo. |
| **B · Depósito de municiones** (acto IV, entre los almacenes del muelle) | 2 guardias; colocar la carga ([E] 2,6 s) → 10 s de mecha → explosión grande y detonaciones en cadena, restos e incendio. | Desde el acto V: se retira un tercio de los fusileros nuevos de cada acto, el **30 % de los disparos enemigos no sale** (se oye algún cerrojo en vacío), diálogos de Merten y Hallmann. |
| **C · Civiles atrapados** (acto IV, calle de los Almacenes) | 6 civiles agachados y 3 enemigos bloqueando. Limpiar la calle → guiarlos → corren al corredor del Muelle 8 y se agachan si hay un enemigo a <11 m. | Más gente en el puerto (acto V) y en el Muelle 8 (acto VI); el estibador Tobber agradece, marca un **alijo** (munición, botiquín, granadas) y revela un **acceso** alternativo por la nave de redes. |
| **D · Documentación militar** (actos II–III, planta alta de la Aduana) | Orden de despliegue de Hecht (documento legible). | Acto V: **posición revelada** (baliza roja sobre la MG del andén 3), Hallmann **cambia la orden** de avance y los morteros disparan sobre la MG; acto VI: aviso de la reserva de Volskaya. |

## Memoria de misión
`localStorage['c211mem']`, copiada en `VARESK21.V.mem21`: `radiotelegraphist_rescued`, `ammo_depot_destroyed`,
`civilians_evacuated`, `military_documents_recovered`, `sniper_neutralized`, `bridge_survivors_helped` (con el acto en que
se cumplió) y los eventos ya vistos. Se borra al empezar partida nueva (acto I sin checkpoint); se conserva al recargar.
El resumen final del nivel lista las seis decisiones.

## Narrativa ambiental
10 inscripciones de tiza en fachadas («MUELLE 8 →», «ANSELM: ESTAMOS EN LA LONJA · ILKA», «LOS DE ORLEV NO VOLVIERON»…),
cartel del puente, carteles de la capilla y del depósito, documento de Hecht. Diálogos propios por personaje, sin frases genéricas repetidas.

## IA contextual
Estados compartidos para todos los actores de la Fase II: idle, alert, investigate, seekCover, suppressed, retreat, assist,
escort, interact, complete. Reaccionan a enemigos cercanos, balas que pasan y explosiones (la misma detección de peligro
de la vida civil) buscando portal o cobertura; los de escenas guionadas pueden quedar fijos (`pinned`).

## Cambio en el motor (vGAI)
- `vGAI/src/varesk_two_moons_vgai.js`: el kit de extensiones expone `spFoe, foes, blast, shell, nearestFoe, losOk, V, at`;
  `extHtml21()` en el resumen final.
- **Arreglo**: los barrios que se construyen y luego se trasladan (callejón de los Curtidores) no movían el punto de puerta
  que agregué en la entrega anterior; la escuadra buscaba esas puertas a 62 m. Ahora viajan con el edificio.
- `c211_ciudad.js`: `C.addPickF` (botín desde otros módulos). `c211_vida.js` ya tenía las poses nuevas.

## Rendimiento
- Construcción: puente, campanario, ruina, depósito, barricada e inscripciones en los lotes del sector; solo se mueven
  el tramo del puente, la fachada que cae y el cepelín.
- Tick medio de la Fase II: 0,01–0,04 ms; picos de 10–30 ms al crear los cuerpos de un evento (una vez por evento).
- Actores animados a <70 m, ocultos a >110 m; fuego con partículas solo a <120 m; un bucle de sonido por fuego cercano.
- Bengalas sin luces dinámicas (no recompila sombreadores). Cepelín: un modelo, retirado al salir del mapa.

## Probado (Chromium headless, render por software, sin audio)
Cada acontecimiento mayor arrancó, recorrió sus fases y terminó; capturas del cepelín, el puente, la ruina antes/durante/
después y el campanario. Objetivos: rescate completo (despejar → defender → escoltar) y su salva en el acto siguiente;
depósito volado y sus consecuencias en el acto V (2 enemigos menos en ese acto, fallos de disparo activos); civiles
llegando al corredor y, con la evacuación hecha, 5 civiles más en el puerto (acto V), 7 en el Muelle 8 y Tobber con su alijo (4 objetos) en el acto VI; documento recogido y la baliza en el acto V. Memoria persistida y sin repeticiones. Sin errores de
página. Regresión: v52 (niveles 1, 8, 13, 17, 20, 21), XXI y 21/1 arrancan.

## No verificado / límites
- Las pruebas avanzaban el tiempo con llamadas directas al módulo; no se jugó la secuencia completa a mano.
- No probado en un Moto G84 real ni con sonido real.
- Los actores no tienen colisión con el jugador; las rutas de los guiones son rectas (los civiles evacuados van por la
  calzada; el radiotelegrafista sale por la puerta y después te sigue en línea recta con la colisión de paredes del motor).
- En la evacuación, la anciana tarda bastante más que el resto en llegar (va a 2 m/s).
- Voces: las líneas nuevas son solo subtítulos (ver `docs/C211_AUDIO_FALTANTE.md`).

## Ajustes posteriores (facciones, equipo y entorno)
- **Facciones invertidas.** La Marina Real de Eisenmark desembarca por los muelles (Pescadores, Almacenes y Fortaleza) con los uniformes del fiordo (`infante29`, `marinero29` y oficial, vía `marDress21`), y trae el zepelín, los dracos y los cazas. Volskaya entra por tierra (Aduana, Curtidores, Estación y Carretera) con sus blindados (tanque `tank32('volsk','medium')` en la estación). Tabla `FAC` en `v52/src/x21_ia_v52.js`.
- **Textos.** Se cambiaron:
  - el depósito de munición (ahora de la vanguardia de Volskaya);
  - DOC17 (orden del coronel Ilya Sorvin, de Volskaya);
  - la línea del clase Kaiser (ahora es de Eisenmark);
  - los prisioneros;
  - la carta d09 (Fusilero Ostap Kirev).

  Además, «Soldado Dorn» pasó a «Soldado Dahl» para no chocar con el Alférez Dorn.
- **Prisioneros.**
  - Aduana: cuatro soldados de Volskaya (`volsk32`, sin armas) dentro del salón, contra el muro norte, con su cabo de guardia de Veyrn.
  - Fortaleza: marinos de Eisenmark.
- **Radiotelegrafista Merten.** Lleva la mochila de radio con antena de látigo.
- **Puesto de radio de la Aduana.** Estación de campaña completa (`radioSet21`):
  - transmisor de válvulas, receptor, manipulador Morse, auriculares y teléfono;
  - baterías y generador de manivela;
  - mástil de antena.

  Las válvulas parpadean, y al recuperar el puesto se enciende el piloto verde.
- **Equipo del jugador.** Solo subfusil y revólver: el cambio de arma alterna entre los dos.
  - Subfusil Sturm V22: 32 + 160 (un cargador puesto y cinco en las cartucheras).
  - Revólver Nagant M1895 low-poly (GLB, CC BY 4.0, TastyTony, el mismo del Iron Front): 7 + 14, recarga lenta de a uno.
  - 2 granadas.
- **Soldados de los acontecimientos.** Combaten desde su propio nodo:
  - Pueden disparar los que tienen fusil y no están heridos, inmovilizados, escoltando ni de retirada.
  - Disparan a enemigos visibles a 55 m o menos, con trazadora, sonido y daño real (`hurt`), sin moverse de su puesto.
- **Cabezas femeninas.** Las civiles usan `femHead30` (moño, melena o trenza). El pañuelo queda solo en algunas.
- **Flora de Aethrion.** Ver `docs/C211_FLORA.md`.
