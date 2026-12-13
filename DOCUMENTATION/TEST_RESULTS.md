# Resultados de Pruebas — V.GAI.1.0

## 1. Suite Automatizada V.GAI.1.0 (`node vGAI/tests/vgai_tests.mjs`)
- **Resultado**: `7 / 7` pruebas superadas (`0` fallidas).
  1. Orientación cardinal de brújula (`-Z = N = 0°`, `+X = E = 90°`, `+Z = S = 180°`, `-X = O = 270°`).
  2. Interpolación sin saltos en el cruce `0° / 360°` (`shortestAngleDiffDeg(355, 5) = +10°`, `(5, 355) = -10°`).
  3. Integridad del manifiesto de audio: `53` clips en `assets/audio/manifest.json`, frecuencia `44100 Hz`, presencia en disco de los `53` originales, `53` `.ogg` y `53` `.mp3`.
  4. Catálogos 3D y texturas: `10` categorías, `21` modelos, `10` texturas y `20` niveles registrados en `model_catalog.json` y `resource_registry.json`.
  5. Colisionadores dinámicos de puertas: `DOORS_VGAI.toggleDoorCollider()` inserta/retira el colisionador en `obstB` y limpia `NV.sig = ''`.
  6. Análisis sintáctico (`vm.Script`) de los 6 módulos `vGAI/src/*.js`.
  7. Integridad del HTML compilado (`Sombras_sobre_el_Nilo_1909_V.GAI.1.0.html`, `5,582,412` bytes UTF-8) idéntico en raíz y en `V.GAI.1.0/`, con presencia de `startLevel17..20`, `opt_vgai_19`, `opt_vgai_20` y preservación de `v39` y `v41`.

## 2. Suites Heredadas (`node vGAI/tests/run_legacy_tests.cjs`)
- `iron-v1-demo/tests/engine_tests.js`: **`20 / 20` correctas**, `0` fallidas.
- `v40/tests/v40_tests.js`: **`24 / 24` correctas**, `0` fallidas (`676 ms`).

## 3. Verificación HTTP Express (Modo Híbrido)
Todos los recursos consultados sobre Express devolvieron **HTTP 200 OK**:
- `GET /` (`5,582,412` bytes)
- `GET /assets/audio/manifest.json` (`49,072` bytes)
- `GET /assets/audio/processed/doors/door_steel_open.ogg` (`6,172` bytes)
- `GET /assets/audio/processed/doors/door_glass_open.mp3` (`3,324` bytes)
- `GET /assets/audio/processed/brenner_01.ogg` (`51,959` bytes)
- `GET /assets/audio/processed/dialogos/gfm/gfm_feindpanzer.ogg` (`16,508` bytes)
- `GET /assets/catalog/model_catalog.json` (`15,711` bytes)
- `GET /assets/catalog/resource_registry.json` (`4,180` bytes)

## 4. Alcance y Limitaciones del Entorno
- Todas las pruebas unitarias, de sintaxis, integridad de activos en disco, generación FFmpeg y servicio HTTP Express fueron ejecutadas y verificadas directamente en el entorno Linux.
- No se dispone de navegador con aceleración WebGL/AudioContext en este sandbox sin cabeza para ejecutar una sesión interactiva completa de renderizado 3D o playtest manual con ratón/táctil en vivo.

## 5. Recorrido del nivel 18 «Operación Martillo de Nieve» (2026-12-01)

`node vGAI/tests/nivel18_recorrido.mjs` (Playwright; requiere `npm start` sirviendo el HTML).
El conductor entra por el menú, salta a cada punto de control, sigue el objetivo,
ejecuta los trabajos, despeja infantería, grifos y blindados enemigos, y lee el
estado con `qa18()`.

| Acto | Resultado |
|---|---|
| I · Antes del amanecer | encadena · 8 vehículos FRUST creados (3 obuses, 2 tractores, autopropulsado, camión de municiones, coche de observación) |
| II · El muro de Varn | encadena · casamatas, cota y escuadra aislada |
| III · Las sombras del cielo | encadena · 3 tractores remolcando 3 obuses que se desenganchan y disparan |
| IV · Cuervos del Norte | encadena · puesto avanzado destruido con apoyo Picador |
| V · Falkenbrück | encadena · puerta, avenida, derrumbe y plaza |
| VI · FRUST | encadena · 3 autopropulsados/tractor+camión, oleadas y empalme |
| VII · La bandera | encadena · torre, Rauth derribado, bandera izada |

Cierre: pantalla «FIN DEL CAPÍTULO II · FALKENBRÜCK ES DE VOLSKAYA», menú
«MARTILLO DE NIEVE» y `localStorage.martillo38 = '1'`. **0 excepciones de página.**

Alcance: prueba de flujo con el jugador teleportado a la baliza del objetivo y los
enemigos despejados por código. No mide dificultad, puntería, rendimiento en
dispositivo ni jugabilidad real.

Observación de diseño: si el jugador se queda quieto mirando el punto de aparición,
`pump18` difiere la oleada (nunca aparece a la vista) hasta el descarte de los 90 s,
y el objetivo puede quedarse esperando. En el acto VI se midió una espera de 62 s
con 3 zapadores en cola.

## 6. Nivel XXI «Operación: Las Dos Lunas — El Último Muelle» (2026-12-01)

Verificado en Chromium real (navegador en la nube del entorno) sobre
`Sombras_sobre_el_Nilo_1909_V.GAI.1.0.html` servido por `server.js`.

| Comprobación | Resultado |
|---|---|
| Carga del módulo y `selfTest()` | OK · mapa construido (`built: true`, 15 mallas por sector, `meshes` visibles) |
| Actos I→VIII (`setPhase`) | OK · los 8 actos cargan objetivo, enemigos (6–11), MG08 y escuadra (5) |
| Escuadra y sanitario | OK · 5 aliados con reanimación de caídos (`down`/`saved`) |
| Panzerfaust del depósito | OK · marcador entrega 2 cohetes; el cohete daña el blindado (2400 → 0 HP) |
| Blindado | OK · se destruye con un impacto y libera su colisión del mundo |
| Apoyo de morteros | OK · solicitud con radio, retardo y enfriamiento de 95 s |
| Contraataque (acto VI) | OK · oleadas cronometradas y barra de resistencia |
| Extracción final | OK · el camión dispara la cinemática; pantalla «OPERACIÓN LAS DOS LUNAS · OBJETIVO CUMPLIDO: EVACUACIÓN PARCIAL» y `localStorage.doslunas21 = '1'` |
| Cielo de las dos lunas | OK · `NIGHT.g` visible y siguiendo a la cámara durante toda la misión |
| Evento aéreo | OK · 5 aeronaves (zepelín, dracos, biplano, dragón) activas sin bloquear el control |
| Excepciones de página | 0 |
| Lógica por fotograma | 0,3–1,5 ms (`qa21().ms`), pico 13 ms en la construcción del mapa |

Errores corregidos durante estas pruebas:

1. La geometría se horneaba cerca de `x≈0` mientras el jugador vive en `x≈240008`:
   los 15 sectores quedaban ocultos por el *culling* de distancia (ciudad invisible).
   Ahora todos los constructores suman `X21`.
2. El terreno tenía desniveles (subida al norte, explanada de la fortaleza, rampa)
   que hundían edificios, vehículos y al jugador. El puerto pasa a explanada a
   nivel 0 y sólo los escombros aportan desnivel transitable.
3. Los trabajos con duración (recoger Panzerfaust, usar la radio) dependían de
   `setInterval`, que el navegador frena en pestañas ocultas y con pocos FPS.
   Ahora avanzan con el `dt` del bucle de juego.
4. El blindado del acto IV seguía vivo al cambiar de acto y se acumulaba con el
   del acto V. `clearField21()` lo retira de la escena, de `VEH32`, de `obstB` y de `HIT9`.
5. El motor oculta el cielo nocturno fuera del capítulo VIII en cada fotograma
   (`setSky` y el `else if(NIGHT.on)` de v16). El módulo lo reactiva y lo pega a la
   cámara en cada actualización.
6. El objetivo del HUD se quedaba con el texto de captura del motor en vez del
   texto de misión; ahora se reescribe desde el estado cuando no hay trabajo activo.
7. El monumento derribado de la Aduana estaba sobre la ruta principal y tapaba la
   vista al avanzar; se desplazó al lado oeste de la plaza.
8. Hilos de ropa del barrio sobredimensionados y columnas de humo industrial
   convertidas en rectángulos duros: reducidos y con menos opacidad.

### 6.1 Arnés automático ejecutado en este sandbox (2026-12-04)

`node vGAI/tests/varesk_recorrido.mjs` corre de verdad en el contenedor sin GPU
(Chromium headless + SwiftShader) y da **26/26 comprobaciones**:

```bash
bash vGAI/tests/setup_chromium_sysroot.sh      # deps de Chromium sin root
npx playwright install chromium
node server.js &                               # sirve el build en :3000
bash -c '. /tmp/playwright_sysroot/env.sh && node vGAI/tests/varesk_recorrido.mjs'
```

| Bloque | Resultado |
|---|---|
| Arranque, menú, punto de control, `selfTest` | OK |
| Actos I→VIII | 8/8 cargan objetivo, enemigos (6–11), MG08 en II y blindado vivo en IV |
| Panzerfaust | OK · recoge 2 cohetes y el impacto deja el blindado a 0 PV |
| Apoyo de morteros | OK · `mortar: 1`, enfriamiento `95 s` |
| Extracción | OK · `ending: true`, `doslunas21 = '1'`, «OPERACIÓN LAS DOS LUNAS» y «EVACUACIÓN PARCIAL» |
| Excepciones de página | 0 |

Causa de los cuelgues que impedían ejecutarlo, y cómo se resuelve:

1. Chromium trataba la pestaña como oculta y frenaba los timers de la página a
   una vez por minuto: el arnés lanza el navegador con
   `--disable-background-timer-throttling`, `--disable-backgrounding-occluded-windows`,
   `--disable-renderer-backgrounding` y `--disable-features=CalculateNativeWinOcclusion`.
2. Con el rasterizador por software, **cada fotograma cuesta 5–20 s** en este
   contenedor (tarea larga medida con `PerformanceObserver`), con el `update`
   del juego en 1–3 ms: el hilo principal quedaba ocupado y los `setTimeout` de
   los tramos tardaban minutos (el tramo de morteros agotaba su tope). Los tramos
   de lógica congelan `requestAnimationFrame`, anulan `renderer.render` y avanzan
   la simulación a mano con `update(1/60)`; el mismo código del nivel (IA, HUD,
   trabajos con duración, daño) sigue corriendo, sólo se salta el pintado.
3. Con el bucle congelado, Chromium aplica *intensive throttling* a la pestaña
   headless y los temporizadores de la página llegan a ~1/min: la pantalla final
   (un `setTimeout` de 7 s del nivel) aparecía 30–60 s tarde o no aparecía. El
   tramo de extracción instala el reloj virtual de Playwright (`page.clock`),
   avanza 9 s y el cierre del nivel ocurre de forma determinista.
4. El tramo de arranque sí pinta de verdad: allí se valida el render real.

El suite completo (26 comprobaciones) tarda ~3,5 minutos con `noraster` y sin
reintentos.

Limitaciones declaradas:

- Es una prueba de flujo (teleporta al jugador, avanza la simulación desde el
  arnés y despeja por código): no mide dificultad, puntería, rendimiento en
  dispositivo ni playtest manual. La fidelidad del acabado visual se comprobó a
  ojo, no la mide el arnés.
- Es una prueba de flujo (teleporta al jugador y despeja por código): no mide
  dificultad, puntería, rendimiento en dispositivo ni playtest manual.
- No se revisó a pie la navegación interior de los siete sectores ni el combate
  cuerpo a cuerpo contra la IA en tiempo real.
