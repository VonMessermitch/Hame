# v50 · Edición Aethrion (versión preliminar)

`python3 v50/tools/build_v50.py` → `Sombras_sobre_el_Nilo_1909_v50.html`. Toma como base V.GAI.1.0, que ya incluye la v39, el cerebro de la v40 y la v41, y le suma estos módulos:

| Módulo | Qué es | Estado |
|---|---|---|
| `src/brain_v50.js` | Une en un solo recorrido la IA de la v33, el cerebro de Aethrion (v40) y la IA táctica de V.GAI. | Borrador sin pruebas propias (agente detenido por límite de uso). |
| `src/doors_all_v50.js` | Puertas de V.GAI coherentes por tipo de edificio: madera, madera con vidrio y hierro. | Borrador sin pruebas propias. |
| `src/veyrn_v50.js` | Pulido de los niveles XIX y XX. | Borrador sin pruebas propias (estaba en revisión de errores). |
| `src/v50.js` | Integración. | Vacío. |

**Prueba de arranque (2026-11-28):** los niveles 3, 13, 14, 17, 18, 19 y 20 arrancan y corren 200 cuadros sin errores de página.

**Pendiente:**
- Recorridos completos de los niveles 19 y 20.
- Métricas de la IA.
- Verificar puerta por puerta.

## v50.2
- **Nivel 18:** se quitó la placa marrón de las puertas viejas (`door17`/`door18`). Ahora la hoja nueva de V.GAI/v50 la reemplaza.
- **Nivel 17:**
  - 9 oleadas en lugar de 5.
  - Cada oleada ataca también las otras dos cruces.
  - Desde la 3.ª oleada entra un blindado o tanque de Veyrn extra por la otra punta de la línea.
  - El contraataque (IV) encuentra 3 blindados más defendiendo la estación: 5 en total.
  - La cinemática de «IV · Contraataque de hierro» pasa a tener 5 planos: vista aérea, el tren, los camiones, el tanque y la estación al norte, con artillería a lo lejos.

## v50.3
- **Antitanque del nivel 17:**
  - 36 proyectiles listos en lugar de 14.
  - Cadencia práctica de 4,6 s por disparo apuntado, unos 13 por minuto.
  - Órdenes del apuntador («¡Fuego!») y del cargador («¡Cargado!»).
- **`DRIVER50`** (recurso reutilizable): conductores de camión que son tanquistas de Veyrn.
  - Si el antitanque les apunta o el camión está dañado, aceleran y huyen, o se bajan a combatir (2 por camión, tipo `crew`).
  - Aplicado a los camiones de Veyrn del nivel 17.
- **Contraataque:** el tanque aliado baja del tren por una rampa de madera.
- **Fusil antitanque AT-18:** en el arsenal desde el inicio en los niveles 17–20; se cambia con ARMA.

## v50.4
- **Fusil antitanque:** arreglado el cuelgue al equiparlo. El registro de su modelo en primera persona no traía los campos que espera la animación.
- **Modelo nuevo «KbUr-L 22», 22×140 mm:** fusión del Kb Ur wz. 35 y el Lahti L-39, con cañón largo, freno de boca grande, cargador superior de 5, culata de madera, bípode plegado y miras.
- **Arsenal:** el jugador ya no lo recibe solo. Hay una caja en la línea de las Tres Cruces (niveles 17 y 19) además del contenedor del puesto.
- **MG 08 de la guarnición:** ahora suenan con la muestra «ametralladora», en ráfagas y con atenuación por distancia.

## v50.5
- **Nivel 17:**
  - Blindados más ágiles: el tanque ligero va a 5,2 m/s (6,5 por camino) y el medio a 4,2 m/s (5,5 por camino). Los aliados llegan a la estación.
  - Tanque medio de Veyrn al 96 % de su tamaño.
  - Ametrallador tanquista de Veyrn asomado en la torreta con MG pesada: gira con la torreta, retrocede al disparar y suena con la muestra mg15.
- **Mira hacia arriba ampliada** en todos los niveles: de −0,25 a −1,2 rad, para poder apuntar a los grifos.
- **Vehículos de FRUST (nivel 18):** tractor, cañón autopropulsado, camión de munición, vehículo de observación y obús verificados. Cargan completos y con dotación.

## v50.6
- **Dotaciones de FRUST con soldados reales de Volskaya** (`volsk32` 'frust', cuero y antiparras): conductores, pasajeros, apuntadores, cargadores y observadores con pose propia. Las animaciones de dotación de `v37_veh` las mueven.
- **MG 08 en primera persona:** la bala, el fogonazo y el humo salen de la boca del arma.

## v50.7 · Campaña de Veyrn
- **XIX «Operación Rompeolas»** (mapa de Karsk). Desembarco de la infantería de marina de Veyrn, de norte a sur, al mando del General Hanno Varrek. Seis fases: Drovna, el muelle, la toma de Drovna, el riel de Terek, las Tres Cruces por la espalda y el faro.
- **XX «Bastión de Hierro»** (mapa de Varnholt). Tropas de montaña e infantería con grifos aliados, al mando del General León Belnóvar. Seis fases: la cresta este, la Cota 214, la trinchera, la defensa, la meseta y la ciudadela.
- **Estilo CoD1:** sin escuadra controlable. Vas con un oficial a cargo, que da órdenes con marcador, y 4 soldados que avanzan por su cuenta. La orden «¡Al suelo!» es real: hay que agacharse ante la artillería.
- **Menú:** grupo «CAMPAÑA DE VEYRN» con informe y 6 puntos de control.
- **Voces:** 69 líneas generadas con Kokoro-82M en local (`assets/voz/v50`), empaquetadas en `v50/data/voces_v50.js` y sincronizadas con los subtítulos.

## v50.8 · Directiva AAA (v51)
- **Cola de diálogos `DLG50`:** las frases del general ya no se pisan en las cinemáticas. Tienen prioridad, carril de historia y espera a que termine la voz.
- **Locomoción `LOCO50`:** reposo, caminata, trote, carrera, marcha táctica y movimiento bajo fuego, con transiciones, variación por soldado y empuñe del fusil.
- **Bayonetas `BAY50`:** 7 modelos por facción y vaina en el cinturón. Están enfundadas por defecto. Animaciones de desenvainar, calar, retirar, estocada y carga. Nunca se duplican.
- **Fusileros `RIF50`:**
  - **Munición y recarga:** peines de 5 y reserva finita según la dificultad. Recargan y solo disparan con línea de tiro.
  - **Cajas de munición:** las cajas existentes tienen una cantidad finita.
  - **Sin munición:** reabastecerse, aguantar, replegarse, calar la bayoneta o cargar si lo ordena el oficial.
  - **Cerebro Aethrion:** se puede activar o desactivar (`RIF50.brain`).
- **Misiones `MX50`:**
  - marcadores hacia los enemigos que quedan;
  - aviso cuando hay que aguantar contra los blindados;
  - tiempo máximo para los refuerzos;
  - protección al saltar cinemáticas en los niveles 9 a 18;
  - marcador de Falkenbrück alineado con su disparador.
- **Control de calidad:**
  - corregido el error `vmPose32 'sw'` (MG 08 en primera persona) al final del nivel 17;
  - vainas curvas para Veyrn e Hierosolima;
  - se puede pedir calar la bayoneta mientras todavía se está guardando.

## v50.9 · Modo Conquista
Módulo `src/conquista_v50.js` (API global `CQ50`), último de la lista del build. Se activa **solo** al apretar DESPLEGAR en el menú «MODO BATTLEFIELD (CONQUISTA)» de V.GAI; la campaña no cambia (los niveles 1 a 20 arrancan igual).
- **Cómo arranca:** carga el nivel 17 (Karsk) o el 18 (Varnholt) con el escenario, las puertas y las cajas de munición, pero sin misión (se anulan `go17/go18` y el `updT17/updT18`; no hay oleadas, cinemáticas ni fin por objetivos). Si ya se jugó algo en esa página, recarga y relanza solo (`sessionStorage`).
- **Menú:** se reutiliza el modal de V.GAI. Se agregaron el tamaño de los ejércitos (8, 12, 20 o 32 por bando; sugerido 8/12/20 según el detalle gráfico), las banderas A–E como punto de despliegue y los textos reales de las clases.
- **Banderas:** 5 por mapa sobre puntos caminables (ver tabla abajo), mástil con colisión, paño de Volkskaya, de Veyrn o gris neutro (`flag38`), captura por presencia en 12 m (más hombres, más rápido; disputada si hay de ambos). Tickets 300 por bando, −1 por baja, sangrado de 0,2/s por bandera de diferencia al bando que tiene menos. Marcadores en brújula y minimapa.
- **Bots:** pool de soldados con los uniformes de `volsk32/veyrn32` (en el 18: `r12`, `storm`), escuadras de 4 a 6, objetivo por distancia/valor/estado, combate bot contra bot, reaparición de 6 a 10 s en la base o en una bandera propia **fuera de la vista** del jugador. Los del bando del jugador son aliados `npc11` (sin fuego amigo); los rivales están en `enemies[]` (las armas del jugador los matan y cuentan) con la IA nativa dormida (`alert=99`). Animación con LOCO50 y bayoneta BAY50 (`mark` + `thrust`). Carriles de movimiento calculados con A* sobre la grilla real de `obstB/obst`. IA escalonada y con LOD por distancia.
- **Vehículos:** 2 por bando (tanque + blindado; 3 con 20 o más por bando) con la IA de `VEH32` y ruta propia por mapa; destruidos, reaparecen a los 90 s en su parque.
- **Jugador:** las 9 clases usan solo armas reales (`rifle`, `smg`, `revolver`, `atrifle`); el médico cura aliados a 9 m y a sí mismo de a poco. Al morir: pantalla de reaparición (base o bandera propia, 5 s, cambio de clase), sin game over. Pantalla final con bajas, capturas y tiempo.
- **Pendiente / límites:** no hay tanque jugable en estos mapas (el de tercera persona es del nivel 14); no hay MG portátil, minas ni ordenanza (se usan las armas más cercanas); los bots no usan RIF50 (solo maneja a los fusileros de la IA de campaña); no se probó en un Moto G84 real.

## v50.10 · MG 08, vehículos, combate, Conquista y Eisenmark
Control de calidad final de la v50. Todo corre en Chromium con SwiftShader y `AudioContext` apagado; no se probó en un teléfono ni en una GPU real (los ms/cuadro de abajo son de CPU y solo sirven para comparar antes/después).
- **MG 08 (`mg08_v50.js`, API `MG50`):** ametralladora de pedestal con escudo, cinta, calor y recarga. Los servidores van con la pistola enfundada (la sacan si hay un enemigo cerca) y el jugador puede usarla con USAR. Cuando la usa el jugador, el servidor se corre a la izquierda y **atrás** de la cámara (`DSP_X`, `DSP_Z`): antes su casco tapaba el borde de la pantalla.
- **Vehículos (`vehfix_v50.js`):** la torreta del Sokol queda asentada sobre el anillo del casco (antes flotaba ~0,13 m) y el tanquista de Veyrn se ve de medio cuerpo en la escotilla.
- **Combate (`combat_v50.js`, API `COMBAT50`):** trazadoras finas con estela, balas que se detienen en los muros, tabla de drops regulada y la línea de las Tres Cruces.
- **Conquista (`conquista_v50.js`, `CQ50`):** los bots usan cobertura, tiran granadas (en el 18 bajaron de ≈39 % a ≈16 % de las bajas en una partida de prueba: más separación entre lanzamientos y por bando, daño 130→115), tienen cerebro Aethrion y munición finita. Se corrigieron atascos del mapa 18: la barrera de z=-172 solo se cruza por el vado de x=-35, el muro de z=-380 por la brecha de x=-50 y se rodean el edificio de z=-408 y el muro de z=-450 (el carril se validó tramo a tramo con `resolve()`; trabas en una partida del 18: 311 → 5); los bots pisan bordillos de ≤0,7 m y, si siguen trabados tras volver al nodo anterior, saltan al siguiente. Botón **MODO BATTLEFIELD** visible en el menú (`menu_bf_v50.js`).
- **Eisenmark en el nivel 11 «Campamento Tokovsky»** (`eis_mision`, `eis_campo`, `eis_tropas`, `eis_caballos`, `eis_blindados`, `eis_herr`, `eis_hud`; 55 voces en `data/voces_eis_v50.js`; ver `docs/EISENMARK_FACCION.md` y `docs/EISENMARK_TOKOVSKY_SPEC.md`): 9 estaciones entre las fases originales (Truppenschau, doctrina, Verbandplatz, Pioniere, MG-Trupp, Mörsergruppe, Panzerpark, Reiterhof y Drachenjäger). En esta pasada: los segmentos de trinchera de 6 m ya encastran tope con tope (`herr.place`), el Belagerungspanzer E-4 se escaló ×1,3 (≈9 k vértices, ahora más grande que el E-3) y la estación `draken` pasó de ~120 s a ~85 s (pasadas más cortas y más rápidas, solo en el modo práctica).
- **Límites honestos:** sin prueba en Android real ni FPS en gama media; las fases originales del nivel 11 se jugaron de verdad solo la 1, la 2, la 3 y casi toda la 4 (hasta la segunda granada); el resto se saltó con `go11`; el vigilante de progreso de los bots (último cambio) no se probó en una partida completa; no se midió el rendimiento final; el E-4 no se maneja; las frases del observador y de Varga («¡Pasada por el norte!», «¡Carga!») no tienen voz; quedan trabas sueltas de bots en nodos del carril que caen dentro de postes (3 muestras por tramo).
