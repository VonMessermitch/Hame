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
