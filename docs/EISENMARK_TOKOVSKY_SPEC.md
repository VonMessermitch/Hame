# Campamento Tokovsky ampliado — «el ejército de Eisenmark que se ve y se aprende en el entrenamiento»

Plano de implementación (FASE 1). Canon: `docs/EISENMARK_FACCION.md`. Nivel interno **11** (`X11 = 27000`, `L11`, `build11`, `go11`, `updT11`, `works11`, en `src/v21.js`; `v22` agrega puertas y objetos empujables; `vGAI` agrega puertas). **Todas las coordenadas son relativas a `X11`, x al este (+), z al sur (+): el norte es z negativo.** Mapa de 520×460 centrado en (20, −90), plano hasta r = 205 m y luego colinas y bosque.

## 0. Estado del esqueleto (ya entregado)

`v50/src/eis_mision_v50.js` ya implementa: `window.EIS50`, el registro de estaciones (9 estaciones declaradas como *stub*), el secuenciador de **interludios**, el layout de anclas `EIS50.A`, la doctrina (`EIS50.doctrine`, rótulos del menú), el guion de voces (`EIS50.L`, `EIS50.say`), `EIS50.bake` (congela un soldado de ~63 mallas en 1) y el informe final. Con todas las estaciones en *stub* el flujo es **idéntico al de v21** (probado). El guion fuente de Kokoro está en `v50/data/guion_eis_v50.json` (55 líneas, mismas que la §7).

**Cómo se enchufan las estaciones**: la misión original llama a `go11(n)` al terminar cada fase. El secuenciador envuelve `go11`: si hay estaciones con `before === n` y no son *stub*, corre primero esas (con `L11.ph = 100 + n`, de modo que ninguna `upd11_x` original actúa) y al terminar llama al `go11(n)` original. Cada estación se repite sola desde el menú (§5) y, si el jugador muere o falla, **se reintenta solo esa estación** (`EIS50.retry`), con `L11.cp` en su entrada.

## 1. Estaciones actuales (se conservan TODAS, sin tocar)

Medidas de `build11`, `setupTargets11`, `go11` y `upd11_1…8`.

| Fase | Estación | Lugar (rel. X11) | Qué contiene |
|---|---|---|---|
| Intro | Llegada en tren bajo la lluvia | andén (−15, 38); tren z=48 | cinemática saltable, «TOKOVSKY · DÍA 1» |
| I | Las piernas son gratis | Koller en (0, 6) → barracón (32, 13) → bandera (38, 0) | sprint; circuito x 49…124, z ±5: tronco 52, valla 62, barrera baja 72, alambrada 80–90, barriles 96–106, escalones 112–118, portón 124 |
| II | La disciplina no se negocia | patio (0, −3), 56×40; banderas z −12; sacos z −6 | formación, banderas, cabo Brandt, mantener posición (0, 5), cubrirse, paso lateral (±8, 4), desmayo |
| III | El fusil no es para rascarse | mesa (−48, −42); blancos z −62/−84/−116, móviles z −97, colores z −75 | tres ejercicios de tiro |
| IV | La guerra no espera a que recargues | trinchera (4, −52): sacos z −56 (x −14…26); blanco (6, −74); círculos de granada (14, −78) y (28, −79); muñecos (−8, −64); carril de fogueo x 30…46, z −58…−102; banderas (39, −100) y (50, −104); botiquín (−6, −52) | recarga, pistola, cobertura, arrastre, granadas, bayoneta, sprint, curación |
| V | Exposición de armas | mesas z −46 (x 48…112): MP (55…61, −62), MG 08 (80, −48) con blancos (72…90, −98…−119), mortero (66, −50), cañón (100, −52), pistola (106…112, −57) | armas de apoyo |
| VI | Vehículos | camión (92, 28), tanqueta (86, 40), mecánico (146, 33), puertas de conos (100,28) (120,28) (132,20), recuadro (138, 28), torre (92, 30); establos (−100, −18) | camión, tanqueta, caballos y draco |
| VII | Un ejército no es una colección de idiotas armados | pueblo (−70…−16, −150…−200); grupo en (−45, −146); edificio (−35, −168) | escuadra de 4 y órdenes ORD/T |
| VIII | La última prueba | Sector Norte: trinchera (38, −172), casamata (40, −202), objetivos (20,−215) (55,−218) (38,−226), extracción (38, −245) | alarma, asalto, tres objetivos |
| Cierre | `cineClose11`, `cineFinal11` | — | discurso de Koller; `tokovsky21` en `localStorage` |

Otros ocupantes que hay que respetar (medidos en el build real): 28 NPC en `NPC11`, 12 empujables de `v22` (p. ej. (−26,−36), (−25,−37), (−14,−52), (60,−44)), pilas `PR.stack` al azar en x −75…−45, z −43…−35, parva de carbón (conos) en x −90…−70, z 34, carboneros en (−86, 30), vía férrea z=48 de x −200 a 210, andén x −50…20, z 39…45, tren parado en x 8…70, z 48. Existe un `ensureDoorsForLevel(11)` en `vGAI` con puertas en (0,−23.4), (−38,38.6), (±30,−2.9) y una de acero en (−18,−48).

## 2. Estaciones nuevas (flujo)

Cada una dura **1–3 min**, se juega con joystick + USAR (+ un botón contextual como máximo) y no pide precisión de PC. Todas se reintentan solas. `Sec.` = objetivo secundario con consecuencia (se anota en el informe final).

| Id | Tag | Va antes de | Instructor | Flujo | Gana | Pierde / reintenta | Sec. → consecuencia |
|---|---|---|---|---|---|---|---|
| `truppen` | IIa | fase III | Koller | Caminar la **Ehrenhof** (3 filas de figuras en uniforme); al acercarse a cada fila suena su línea y aparece la ficha «Linieninfanterie · fusilero de línea · Ew-R9». | pasar por las 3 filas | — | mirar 12 figuras distintas → «Conoce a la Marca» en el informe |
| `doktrin` | IIb | fase III | Hauptmann Reuss | En el porche de la **Offiziersschule** hay 3 placas (Stahlwall, Sturmfaust, Eisenbewegung). Al acercarse, Reuss explica cada una; el jugador elige con USAR + confirmar (panel táctil de 3 botones). | elegir doctrina (`EIS50.doctrine(k)`; por defecto la del menú) | — | — |
| `verband` | IVa | fase V | Sanitätsfeldwebel Halm | Un **herido** yace en (−12, −80). Cruzar un carril de fogueo (reusa `MGL11`), **vendar** (mantener USAR 3 s), **cargarlo** (USAR: la escuadra lo sigue a paso lento) y **dejarlo en la camilla** del Verbandplatz (−28, −62). Halm lo revisa. | herido en la camilla | HP < 30 durante el arrastre → «¡Otra vez!» y se reintenta | llegar sin recibir fogueo → +1 botiquín en la fase VIII |
| `pionier` | IVb | fase V | Feldwebel Hartwig | Retirar la **pala** del Pionierdepot (54, −20). Modo colocación (§4.3): fantasma verde/rojo sobre z=−30, x 60…96; **3 segmentos de trinchera** de 6 m (4 s cada uno cavando, con parapeto de sacos), **4 tramos de sacos** y el **MG-Nest** al final (100, −30). | 3 segmentos + 6 sacos + nest | — (el reintento solo reinicia lo colocado) | nest antes de 120 s → +1 cinta para la estación MG; Stahlwall: 2 segmentos de sacos regalados |
| `mg` | Va | fase VI | Cabo Lindner | **Montar** la MG 08 del nest (USAR). Tres **oleadas** de blancos: sector izquierdo (90, −92), centro (105, −94), derecho (120, −92); aviso (silbato + «¡Sector izquierdo!») 2 s antes, 6 s de pausa. En la 2.ª oleada se acaba la **cinta**: REC y el asistente (`MG50.crew`) enchufa la nueva (4 s). | 3 sectores limpios, 1 cambio de cinta | ráfaga larga (> 3 s) que recalienta → pausa forzada, no falla | sin recalentar → cinta extra para el cap. XI |
| `moerser` | Vb | fase VI | Oberleutnant Kovač + Funker | Subir al **Beobachtungsposten** (132, −66). Con prismáticos mirar la zona (140, −120), **marcar** el blanco (USAR); la Funker transmite; el mortero (116, −34) cae **largo o corto** y hay que **corregir** (re-marcar). Al acertar, fuego de eficacia (3 granadas). | blanco batido | 120 s sin marcar → Kovač repite; no hay castigo | ≤ 2 correcciones → +1 granada |
| `panzer` | Vc | fase VI | Feldwebel Roth | Recorrer el **Panzerpark** (171, −34): E-1, E-2, E-3 y E-4, cada uno con ficha. Subir a la torreta del E-3 (USAR) y **disparar un tiro** al blanco a 60 m. Cámara corta de 5 s al arrancar el E-4. | 4 vehículos inspeccionados + 1 tiro del E-3 | — | Eisenbewegung: conducir el E-1 por 2 puertas → elogio de Roth |
| `reiter` | VIb | fase VII | Rittmeister Varga | En el **picadero** (−130, −12): **montar** un caballo (USAR), paso/trote/galope por 3 puertas de cuerda; o **«Ver la carga»** (botón): cinemática de 7 s con 6 jinetes. | 3 puertas o carga vista | — | sin tirar balizas → elogio |
| `draken` | VIc | fase VII | Oberleutnant Adler | En el **puesto antiaéreo** (−132, −92): ametralladora de campaña elevable contra un **draco de práctica** que pasa 3 veces (3 **pasadas**, aviso «¡Pasada!» 3 s antes, 8 s de pausa). 3 impactos por pasada. | 3 pasadas | 150 s sin impactos → se repite | ≥ 5 impactos en una pasada → +munición AA |

Ritmo total agregado: unos 15–18 min sobre los ~40 de la instrucción original.

### 2.1 Qué ve el jugador entre estaciones
Koller ya camina delante (`koller(x,z)`), y sus transiciones (`eis_k06…k10`) empujan hacia la siguiente. El marcador (`obj11` → flecha `#arrow`, brújula) apunta al ancla de la estación.

### 2.2 Cinemáticas (máx. 3, cortas, saltables)
`EIS50.cine` = `cine9`. Se saltan con el botón «Saltar ▶», Intro o Espacio; `missions_fix_v50` ya ignora la repetición de tecla y cualquier pulsación en los primeros 0,7 s, así que una pulsación sobrante no salta la siguiente. Previstas: (1) carga de caballería, 7 s; (2) arranque del E-4, 5 s; (3) vuelo del draco de práctica en su primera pasada, 4 s. Ninguna dura más de 8 s y el jugador conserva el control el resto del tiempo.

## 3. Layout (coordenadas relativas a X11)

| Ancla | x (rel. X11) | z | w×d (m) | Existe | Descripción |
|---|---|---|---|---|---|
| `hq` | 0 | -28 | 18×9 | sí | Hauptquartier (cuartel de build11) |
| `kaserne1` | -55 | 12 | 26×8 | sí | Kaserne I |
| `kaserne2` | -55 | -4 | 26×8 | sí | Kaserne II |
| `kaserne3` | -55 | -20 | 26×8 | sí | Kaserne III |
| `kaserne4` | 32 | 18 | 20×8 | sí | Kaserne IV |
| `sanstation` | 25 | 28 | 14×9 | sí | Sanitätsstation (enfermería de build11) |
| `establos` | -100 | -10 | 8×18 | sí | Reiterhof: establos (caballos y draco) |
| `waffentische` | 80 | -46 | 64×3 | sí | Waffenmeisterei: mesas de armas |
| `fahrzeugpark` | 110 | 28 | 70×24 | sí | Feldwerkstatt / parque de vehículos |
| `ehrenhof` | 30 | -34 | 32×20 | — | Truppenschau (galería de tropas) |
| `offiziersschule` | -34 | -33 | 12×8 | — | Offiziersschule (elección de doctrina) |
| `nachrichtenhaus` | 6 | -45 | 8×6 | — | Nachrichtenhaus (mástil de radio) |
| `verbandplatz` | -28 | -62 | 10×7 | — | Verbandplatz (puesto de socorro) |
| `pionierdepot` | 54 | -20 | 10×8 | — | Pionierdepot / Befestigungsamt |
| `graben` | 77 | -30 | 38×10 | — | Übungsgraben (6 segmentos de 6 m, z=-30, x 60..96) |
| `mgnest` | 100 | -30 | 6×6 | — | MG-Nest (final de la trinchera) |
| `mgsektor` | 105 | -92 | 44×10 | — | Sectores de la MG 08 (izq/centro/der) |
| `artilleriehof` | 128 | -20 | 14×8 | — | Artilleriehof |
| `munitionsdepot` | 146 | -20 | 8×6 | — | Munitionsdepot (con berma) |
| `moertergrube` | 116 | -34 | 6×6 | — | Mörsergruppe: foso del mortero |
| `beobachtung` | 132 | -66 | 4×4 | — | Beobachtungsposten (torre de 4 m) |
| `moerserziel` | 140 | -120 | 20×20 | — | Zona de impacto del mortero |
| `panzerstrasse` | 160 | 15 | 8×38 | — | Camino al Panzerpark (z 34..-4) |
| `panzerpark` | 171 | -34 | 26×60 | — | Panzerpark: explanada E-1…E-4 |
| `panzerwerk` | 192 | -34 | 14×60 | — | Panzerwerk (nave abierta al oeste) |
| `panzergraben` | 171 | -79 | 20×6 | — | Panzergraben (zanja antitanque de demostración) |
| `stahlwerk` | 100 | 74 | 36×20 | — | Stahlwerk (nave, chimenea h=38 en x118,z70) |
| `kohlenlager` | -84 | 35 | 34×10 | — | Kohlenlager (parva de carbón + vía de apartadero z=43.5) |
| `luftstuetzpunkt` | -165 | -60 | 16×12 | — | Luftstützpunkt (hangar, manga de viento) |
| `drachenhorst` | -150 | -100 | 14×14 | — | Drachenhorst (nido de práctica) / Drachenforschungsstelle |
| `flakstand` | -132 | -92 | 6×6 | — | Puesto antiaéreo (MG de campaña) |
| `picadero` | -130 | -12 | 36×30 | — | Reiterhof: picadero vallado |

Notas de colocación:
- Todo lo nuevo se midió contra `obstB`, `obst`, los 12 empujables de v22, el resto de las anclas y el radio de terreno plano (r ≤ 205 desde (20, −90)): **0 solapes** con el build real (script en la §9). Si se mueve un ancla hay que repetir esa prueba.
- **Accesos físicos, sin teletransportes**: Ehrenhof y Offiziersschule cuelgan del patio (a 25–45 m del cuartel); el Verbandplatz y el Pionierdepot siguen la ruta de la trinchera hacia las mesas de armas; el camino `panzerstrasse` (x 160, z 34…−4) une el parque de vehículos (x 75…145) con el Panzerpark; el picadero se abre al este, junto a los establos; el Luftstützpunkt queda al oeste siguiendo el camino de los establos al pueblo de prácticas. El único salto del repo (el menú «EJERCICIO») ya existe y se conserva.
- **Escenario sin mecánica** (visible desde el tren y el patio): Stahlwerk con chimenea de 38 m y humo (`smoke()` cada 0,7 s, como los barracones), Kohlenlager con vía de apartadero (z = 43,5, x −100…−58, empalme en x −56) y vagones de carbón, Nachrichtenhaus con mástil de 18 m, Munitionsdepot con berma.
- Los edificios nuevos se rotulan con carteles de madera (`sign(x,z,texto,ry)`) en alemán y la glosa en español: «PIONIERDEPOT · Depósito de zapadores».

### 3.1 Edificios del campamento (obligatorios en `eis_campo_v50.js`)

| Edificio | Ancla | Contenido | Interacción |
|---|---|---|---|
| Hauptquartier | `hq` (existente) | cartel, bandera con el dragón de hierro, portico | ninguna |
| Kasernen I–IV | `kaserne1…4` (existentes) | carteles «KASERNE I…IV» | ninguna |
| Sanitätsstation | `sanstation` (existente) | cartel con cruz roja | ninguna |
| Reiterhof | `establos` + `picadero` | cartel, picadero vallado (36×30, valla de 1,2 m, 2 aperturas), pesebres, cuatro balizas de cuerda | estación `reiter` |
| Pionierdepot / Befestigungsamt | `pionierdepot` | caseta 10×8, pilas de sacos, rollos de alambre, palas colgadas | retirar pala |
| Artilleriehof | `artilleriehof` + `moertergrube` | cobertizo abierto, pila de obuses, mortero en foso de sacos | estación `moerser` |
| Munitionsdepot | `munitionsdepot` | polvorín con berma de tierra y puerta de acero | decorativo |
| Offiziersschule | `offiziersschule` | edificio 12×8, **porche abierto** al sur con mesa de mapas y 3 placas | estación `doktrin` |
| Nachrichtenhaus | `nachrichtenhaus` | caseta 8×6, mástil de 18 m, cables | decorativo (voz de la Funker) |
| Verbandplatz | `verbandplatz` | carpa abierta, camilla, mesa de vendajes | estación `verband` |
| Panzerwerk | `panzerwerk` | nave de chapa abierta al oeste, puente grúa, tambores de aceite | fondo de `panzer` |
| Luftstützpunkt | `luftstuetzpunkt` + `drachenhorst` + `flakstand` | hangar con avión de observación estático, manga de viento, nido de práctica con vitrina de escamas (Drachenforschungsstelle) | estación `draken` |
| Stahlwerk | `stahlwerk` | nave 36×20, chimenea de 38 m con humo, apartadero de acero | escenario |
| Kohlenlager | `kohlenlager` | parva, tolva, vía y dos vagones | escenario |
| Ehrenhof | `ehrenhof` | losa de 32×20, tres filas con peana, banderines | estación `truppen` |

## 4. Contrato `window.EIS50`

### 4.1 Orden de carga
Datos primero: `voces_v50.js`, **`voces_eis_v50.js`**. Módulos (a continuación de `menu_bf_v50.js`): `eis_mision_v50.js` → `eis_campo_v50.js` → `eis_tropas_v50.js` → `eis_caballos_v50.js` → `eis_blindados_v50.js` → `eis_herr_v50.js` → `eis_hud_v50.js`. Cada módulo abre con `if(typeof T==='undefined'||!window.EIS50)return;` y no hace nada fuera de `level===11` (salvo la relabel del menú). Mientras `build_v50.py` no los liste, se prueban con `python3 v50/tools/build_eis_v50.py <salida.html>` (importa `MODULES`, suma los `eis_*` que existan y antepone `voces_eis_v50.js`; no toca `build_v50.py`). **Un error de sintaxis en un módulo rompe los demás del mismo `<script>`**: `node --check` antes de integrar.

### 4.2 Núcleo (`eis_mision_v50.js`, ya implementado)
| Símbolo | Descripción |
|---|---|
| `EIS50.X` | `X11` |
| `EIS50.A` / `.abs(n)` / `.pt(n)` | anclas; `abs` → `{x,z,w,d,ry}` absolutos; `pt` → `[x,z]` |
| `EIS50.reg(def)` | registra o completa una estación (mezcla con la declarada) |
| `EIS50.sub(evt, fn)` / `.emit` | eventos: `build` (una vez, tras `build11`), `frame(dt)` (cada cuadro del nivel 11), `enter(c,def)`, `tick(c,dt)`, `leave(c)`, `retry(c,motivo)`, `finish(c)`, `doctrine(k,def)`, `reset` |
| `EIS50.cur` | contexto de la estación activa (`id, def, st, t, s, step(n), finish(), fail(msg)`) |
| `EIS50.finish()` / `.retry(motivo)` | cierra o reinicia la estación activa |
| `EIS50.obj(t,x,z)` / `.objA(t,ancla)` | objetivo + marcador (mismo canal que `obj11`) |
| `EIS50.near(x,z,r)` / `.nearA(ancla,r)` | cercanía del jugador |
| `EIS50.say(ids)` | encola líneas del guion por id (`talk`; el clip se halla por texto) |
| `EIS50.L` | tabla `id → [hablante, texto]` |
| `EIS50.doctrine(k)` | aplica `stahlwall / sturmfaust / eisenbewegung`; `EIS50.DOC`, `EIS50.perk`, `EIS50.docKey` |
| `EIS50.cine(sh, fin, ev)` | `cine9` con aviso si pasa de 8 s |
| `EIS50.bake(grupo,{flat})` | congela en 1 malla (flat) o en una por material |
| `EIS50.stats(c)`, `.report()` | tiempos, reintentos, éxito; HTML que se suma a la pantalla final |
| `EIS50.err` | `{n,last}`: errores atrapados en hooks (debe quedar en 0) |
| `EIS50.mod` | espacio donde cada módulo publica su API |
| `EIS50.debug` | `?eis=test` o `EIS50.debug=true` antes de empezar: habilita `selftest_a/b` |

**Definición de estación** (`EIS50.reg`): `{ id, tag, name, before, ord, anchor, start:[x,z] (rel.), cp:[x,z] (abs), enter(c), tick(c,dt), works(c) → [{x,z,r,dur,lbl,fn}], leave(c), retryOnDeath }`. `works` es la misma forma que `works11` (USAR). Una estación sin `enter` es *stub* y se salta.

### 4.3 Reparto de APIs (cada agente publica en `EIS50.mod.<nombre>`)

**`eis_campo_v50.js` (entornos)** → `EIS50.mod.campo`
- se engancha a `EIS50.sub('build', X => …)`; todo dentro de `sBegin()`…`sEnd()` (fusión por material).
- `sign(x,z,texto,ry)`; `smokeStack(x,z,h)`; `buildings()` (todo el §3.1); `segment(x,z,ry,{sacos:1|2})` → `{g, ob, cv, remove()}` (segmento de trinchera de 6 m con parapeto, usa `sb9`/`SBI`; registra `obstB` y `covers`); `nest(x,z,ry)` → igual + `mkMG08` en el centro (`mkMG08(x,z,ry,11)`); `panzergraben()`; `ehrenhofSlots()` → lista de `{role,x,z,ry}` para `tropas`; `labelExisting()` (carteles en edificios que ya están).
- No modifica ni mueve nada de `build11`. Si necesita mover un empujable de v22, lo hace desde su propia lista `PUSH22`, no desde v21.

**`eis_tropas_v50.js` (personajes y armas)** → `EIS50.mod.tropas`
- `ROLES` (tabla del canon §4) y `kit(role)` → opciones para `mkSoldier`/`gear20` (colores, ribete por arma, casco, equipo).
- `make(role, {x,z,ry,act,name,stat:true|false})` → entrada de `NPC11` (animada) o grupo congelado con `EIS50.bake(..,{flat:true})` si `stat`. Las figuras de galería **siempre** `stat`.
- `named(id)`: `koller`(existente) `reuss`, `halm`, `hartwig`, `lindner`, `kovac`, `roth`, `varga`, `adler`, `funker` → NPC con cartel de nombre, `look` hacia el jugador.
- `gallery()` → construye las 21 figuras de la Ehrenhof (fila A: Tier I ×8; fila B: Tier II ×10; fila C: `flieger`, `drachenjaeger`, `panzerfahrer`) y `gallery.cull(dt)` (oculta las que están a > 55 m); `label(role)` → `{de, es, arma}` para la ficha del HUD.
- `wounded(x,z)` → NPC herido (pose «wounded», `carry(on)` lo hace seguir al jugador a 0,6×); `stretcher(x,z)`.
- Acciones nuevas para `npcAnim11` (se registran en `EIS50.mod.tropas.acts[nombre] = (n,u,t,k)=>…`): `wounded`, `carry`, `dig`, `radio`, `binoc`, `serve` (servidor de mortero), `feed` (asistente de cinta).
- Armas: usa `mkEwR9`, `mkEwMG12`, `mkC10`, `LIB30`; el MP 22 y el Panzerfaust ya existen. Prohibido: águilas, esvásticas, runas, calaveras (canon §12). La insignia es el dragón de hierro geométrico (decal por vértice, sin textura nueva).
- Pruebas: 0 `PAGEERROR`; `kollerMeshes` no crece; cada figura de galería ≤ 1 malla.

**`eis_caballos_v50.js` (aviación y criaturas)** → `EIS50.mod.caballos`
- `horse(x,z,{coat,cloth,rider})` → `{g, setGait('idle'|'walk'|'trot'|'canter'), t}` sobre `mkHorse9` con ciclo de patas y cola; `rider(role)` → jinete (Reitergruppe, Dragoner, Kavallerie-Aufklärer, Schwere Reiter con lanza) **congelado** salvo brazos.
- `mount(h)`/`dismount()`: `P.veh={kind:'horse',h}` (velocidad: paso 2,2, trote 5, galope 9 m/s; la cámara a 2,4 m); envuelve `vehUpd11`. Salida con USAR.
- `charge({n:6, path, on:fn})`: escuadrón en línea que da vueltas por el picadero (para la cinemática y el fondo).
- `practiceDraco({path, hits})` → `mkDraco10('rastreo')` con balizas en el ala y el cuello; vuela por una curva de 8 con `period` 18 s a 18–30 m; `HIT9.push` con 3 zonas (ala izquierda, ala derecha, cuello); `.pass` cuenta pasadas; vuelve al nido (`drachenhorst`). Sin daño real: es práctica.
- `flak(x,z)` → puesto antiaéreo: `mkMG08` con elevación hasta 70° (el pitch ya llega a −1,2 rad desde v50.5), blanco y fogonazo.

**`eis_blindados_v50.js` (vehículos)** → `EIS50.mod.blindados`
- `make('E1'|'E2'|'E3'|'E4', {x,z,ry})` → `{g, turret, gun, hatch, board(), exit(), fire(), ficha}`: E1 sobre `mkTankette('rec')` con ruedas y MG; E2 sobre `mkTankette('sup')`; E3 sobre `mkTank16('hero')` repintado hechtgrau/carbón con dragón de hierro; **E4 nuevo** (casco bajo y ancho, mortero de asedio, 4 orugas).
- `park()` coloca los 4 en las bahías del `panzerpark` (z −10, −25, −41, −58, x 171, mirando al oeste); `board('E3')` pone al jugador de artillero (`P.veh={kind:'eis',id}`; la torreta gira con la mira; `tankFire11`-like).
- Conducir E-1/E-2 es opcional (Eisenbewegung): reusa `L11.tank` y `vehUpd11` de v21 si `kind==='tank'`.
- Panzergraben de demostración (con `campo.panzergraben()`).

**`eis_herr_v50.js` (primera persona)** → `EIS50.mod.herr`
- `equip('pala'|'sacos'|'prismaticos'|null)`: nuevos rigs en la escena VM13 con `rig32` (patrón de `sabre32`): pala (4 anclas, animación de cavar), saco (2 manos), prismáticos (retícula y zoom ×6). `VM32.R[key]`.
- `place.start(kind)` (`'graben'|'sacos'|'nest'`), `place.update(dt)`, `place.confirm()`, `place.cancel()`: fantasma verde/rojo (1 malla con material de transparencia), snap a 6 m sobre una guía, validación contra `obstB`; al confirmar cava 4 s (con la pala) y llama a `campo.segment`.
- `binoc.on(b)`, `binoc.mark()` → `{x,z,dist}`; la zona se resalta con un anillo.
- Cuenta de sacos y segmentos puestos: `herr.count()`.

**`eis_hud_v50.js` (HUD)** → `EIS50.mod.hud`
- `placeBar(show)`: botones táctiles de ≥ 48 px **COLOCAR / GIRAR / CANCELAR**, a la izquierda de USAR; teclas Q/E/R en PC. Sin canvas nuevo: DOM.
- `doctrinePanel(cb)`: panel de 3 botones grandes (Stahlwall, Sturmfaust, Eisenbewegung) con una línea de efecto cada uno; `cb(k)` → `EIS50.doctrine(k)`.
- `ficha(role)`: ficha flotante al mirar una figura de la galería (nombre alemán, glosa, arma).
- Órdenes con nombre alemán en `#gar` en los niveles 10–16: `MANTENER (Halten!)`, `CUBRIR (Stellung beziehen)`, `ASALTAR (Sturmangriff)`, `SEGUIR (Sammeln)`.
- Aviso de oleada (`aviso(txt,seg)`): barra superior con cuenta regresiva; viñeta de supresión y temblor de mira bajo fuego.
- Informe final: ya lo agrega `EIS50.report()`; HUD solo estiliza.

**`v50/data/voces_eis_v50.js` y ambiente (sonido)**
- Genera con Kokoro las 55 líneas de `v50/data/guion_eis_v50.json` (`tools/voz/kokoro_local.py` con `--solo` y el guion propio) y las empaqueta como `voces_v50.js` (índice texto normalizado → id) para que `VOZ40.porTexto` las halle. Solo hay 3 voces en español: se diferencian con velocidad y bus (Reuss y Halm graves, Funker `ef_dora` filtrada de radio).
- Ambiente del campamento ampliado: yunque y fragua del Stahlwerk (lejano), tren de carbón, relincho y cascos (picadero), pala en tierra, ráfaga de MG 08 con eco, silbato de mortero (ya hay `shell9`), turbina de práctica del draco. Presupuesto: ≤ 1,2 MB de base64 en total; reutilizar muestras existentes (`assets/audio`) antes de generar.

**IA (más tarde, fuera de esta fase)**: instructores que miran al jugador y reaccionan (`look`), sanitarios que acuden (`Halm`), escuadra que adopta la prioridad de la doctrina (`RIF50.order`), jinetes del picadero con `path`. Definir sobre `brain_v50` y `rifleman_v50` sin tocarlos.

## 5. Ejercicios sueltos desde el menú
`EIS50.syncMenu()` agrega al selector «EJERCICIO» (`#ex11`) una opción `E:<id>` por cada estación **no stub**. Al elegirla, `startLevel11` arranca en la fase `before` de esa estación (el estado de armas de v21 con `armFor11`), coloca al jugador en su `start` y corre **solo esa estación**; al terminarla la misión sigue normal. Si el nivel ya estaba cargado, se recarga (`sessionStorage eis50sel`) igual que v21.

## 6. Presupuestos para Moto G84 (Adreno 619, controles táctiles)

**Línea base medida** (build `test.html`, Chromium + SwiftShader, preset por defecto, una llamada a `rend.render` en cada punto; indicativa, no es el G84):

| Punto (rel. X11), mirada | draw calls | triángulos |
|---|---|---|
| patio (0,0), norte | 605 | 71 k |
| patio (0,0), sur | 1165 | 106 k |
| andén (−40,40), este | 355 | 57 k |
| parque de vehículos (100,30), norte | 383 | 68 k |
| mesas de armas (60,−40), sur | 933 | 107 k |
| Panzerpark (172,−30), oeste | 2334 | 166 k |
| picadero (−130,−12), este | 130 | 36 k |
| Ehrenhof (30,−34), sur | 1575 | 128 k |

La línea base **ya es pesada** y la dominan los **soldados**: `npc11` cuesta ~63 mallas y ~4,9 k vértices cada uno, 28 NPC (≈ 1 800 llamadas con todos en vista), más un caballo de 12 mallas/1,1 k vértices y un draco de 19 mallas/2,1 k. Por eso el presupuesto principal es: **nada nuevo que sea soldado completo salvo los ≤ 7 instructores**.

| Módulo | Máx. agregado visible en cualquier punto |
|---|---|
| `campo` | +60 draw calls, +25 k vértices en total (todo fusionado por material con `sBegin/sEnd`; un solo `InstancedMesh` para sacos, `SBI` ≤ 800) |
| `tropas` | galería: 21 figuras congeladas (1 llamada cada una, ≤ 2,5 k vértices en `G.detail 0`, ≤ 5,2 k en detalle alto) con corte a 55 m → ≤ 8 visibles = ≤ 40 k vértices; instructores animados ≤ 7, con ≤ 40 mallas cada uno |
| `caballos` | ≤ 6 caballos (12 llamadas c/u) + jinetes congelados (1–2 c/u); draco de práctica 19 llamadas; solo existen dentro de su estación o a < 80 m |
| `blindados` | E-1…E-3 ≤ 25 llamadas y 6 k vértices c/u; E-4 ≤ 30 y 9 k; ocultar los que estén a > 90 m |
| `herr` | rigs de primera persona ≤ 6 llamadas y 3 k vértices; fantasma 1–3 llamadas |
| `hud` | solo DOM (≤ 12 nodos), sin canvas nuevo, sin reflow por cuadro |
| `sonido` | ≤ 1,2 MB de base64; ≤ 6 fuentes simultáneas |
| Global | **+120 draw calls y +40 k triángulos como máximo sobre la línea base en cualquier punto**; CPU de módulos EIS ≤ 1,5 ms por cuadro de promedio; sin asignaciones por cuadro; trabajo escalonado cada 0,3–0,7 s |

Primera tarea transversal recomendada (agente de misión, después del esqueleto): **recorte por distancia de `NPC11`** (`n.g.visible = dist < 110 m` cada 0,5 s, respetando cinemáticas) y congelar a los 14 NPC de fondo que no tienen acción de brazos; recortaría la mitad de las llamadas actuales sin tocar `v21.js`.

## 7. Guion de voces (texto exacto para Kokoro)

Archivo fuente: `v50/data/guion_eis_v50.json` (formato de `tools/voz/guion.json`). Las líneas deben mostrarse **exactamente así** por `talk([[hablante, texto]])` (`EIS50.say(id)`), porque `VOZ40` encuentra el clip por el texto normalizado. Voces: `em_alex`, `em_santa`, `ef_dora`.

| id | Hablante | Estación | Voz Kokoro | Vel. | Texto (exacto) |
|---|---|---|---|---|---|
| `eis_k01` | Koller | truppen | em_alex | 1.00 | Hasta ahora aprendiste a caminar, recluta. Ahora mirá a quién vas a acompañar: el ejército de la Marca de Eisenmark. |
| `eis_k02` | Koller | truppen | em_alex | 1.00 | Tres filas. La primera es la infantería: la línea aguanta, el granadero abre, el jäger ve, el Sturmtrupp entra. |
| `eis_k03` | Koller | truppen | em_alex | 1.00 | Segunda fila, el apoyo: ametralladora, mortero, cañón, antitanque, francotirador, sanidad, radio y obras. |
| `eis_k04` | Koller | truppen | em_alex | 1.00 | Tercera fila: los que miran desde el aire y los que cazan dracos. Los jinetes y el acero los vemos más adelante. |
| `eis_k05` | Koller | truppen | em_alex | 1.00 | ¿Ves el escudo del hombro? Un dragón de hierro, de líneas rectas. Lo llevás vos también. No lo manches. |
| `eis_k06` | Koller | truppen | em_alex | 1.00 | Bien. Ahora a la escuela de oficiales: el Hauptmann Reuss quiere hablarte de doctrina. |
| `eis_r01` | Reuss | doktrin | em_santa | 0.95 | Recluta Wolff. Todo ejército tiene una manera de pelear. La nuestra tiene tres. Elegí la tuya. |
| `eis_r02` | Reuss | doktrin | em_santa | 0.95 | Stahlwall, el muro de acero: resistir, cavar y cobrar caro cada metro. Más sacos, más cobertura, la escuadra se afirma. |
| `eis_r03` | Reuss | doktrin | em_santa | 0.95 | Sturmfaust, el puño de asalto: entrar primero y fuerte. Más granadas, subfusil desde el principio, la escuadra ataca. |
| `eis_r04` | Reuss | doktrin | em_santa | 0.95 | Eisenbewegung, el acero en movimiento: flanquear con motores y caballos. Más aguante al correr, la escuadra maniobra. |
| `eis_r05` | Reuss | doktrin | em_santa | 0.95 | Anotado. Una doctrina no te vuelve mejor tirador. Solo te dice qué hacer cuando todo sale mal. |
| `eis_r06` | Reuss | doktrin | em_santa | 0.95 | Y acordate: las órdenes se dan con la voz clara. Detenerse, cubrirse, atacar, reagrupar. Cuatro verbos y un ejército entero. |
| `eis_b01` | Halm | verband | em_santa | 0.95 | Sanitätsfeldwebel Halm. Al frente se llega con las botas puestas, o en camilla. Este muñeco perdió sangre. Vení. |
| `eis_b02` | Halm | verband | em_santa | 0.95 | Primero, cortá la hemorragia: apretá con el vendaje. Mantené USAR hasta que deje de gotear. |
| `eis_b03` | Halm | verband | em_santa | 0.95 | Ahora arrastralo hasta la camilla, agachado. El fogueo no distingue entre camilleros y blancos. |
| `eis_b04` | Halm | verband | em_santa | 0.95 | Bien. Un herido bien atendido vuelve a pelear. Uno mal atendido vuelve a casa en una caja. |
| `eis_k07` | Koller | verband | em_alex | 1.00 | Ahora a la trinchera de Hartwig. Tiene palas de sobra y paciencia de menos. |
| `eis_h01` | Hartwig | pionier | em_alex | 0.92 | Feldwebel Hartwig, Pioniere. Una trinchera se cava de a segmentos, y cada segmento te salva la vida una vez. |
| `eis_h02` | Hartwig | pionier | em_alex | 0.92 | Tomá la pala del depósito. Elegí el lugar con el fantasma verde. Si está rojo, ahí no se cava. |
| `eis_h03` | Hartwig | pionier | em_alex | 0.92 | Colocá tres segmentos de trinchera, uno junto al otro. Cada uno lleva su parapeto de sacos. |
| `eis_h04` | Hartwig | pionier | em_alex | 0.92 | Ahora el nido de ametralladora, al final de la línea. Un segmento reforzado, con sacos hasta el pecho. |
| `eis_h05` | Hartwig | pionier | em_alex | 0.92 | Línea terminada. No es bonita, pero aguanta. Y eso, en la Marca, es lo más bonito que hay. |
| `eis_k08` | Koller | pionier | em_alex | 1.00 | Ahora lo que de verdad hace ruido. Exposición de armas, recluta, y esta vez no te distraigas. |
| `eis_w01` | Lindner | mg | em_santa | 1.05 | Cabo Lindner, MG-Trupp. Una MG 08 son tres hombres: el tirador, el asistente de cinta y el municionador. |
| `eis_w02` | Lindner | mg | em_santa | 1.05 | Hoy sos el tirador. Montala en el nido de tu trinchera: USAR frente al afuste. |
| `eis_w03` | Lindner | mg | em_santa | 1.05 | Ráfagas cortas. Barré el sector izquierdo, después el centro, después el derecho. |
| `eis_w04` | Lindner | mg | em_santa | 1.05 | ¡Se acabó la cinta! Recargá con REC y esperá que el asistente enganche la nueva. |
| `eis_w05` | Lindner | mg | em_santa | 1.05 | Si la tenés que quemar, quemala en ráfagas. El agua del manguito también se cansa. |
| `eis_w06` | Lindner | mg | em_santa | 1.05 | Tres sectores limpios. Así se defiende una línea: con paciencia y con cinta. |
| `eis_m01` | Kovač | moerser | em_santa | 0.90 | Oberleutnant Kovač, artillería. El mortero no ve el blanco. Vos sí. Sos los ojos de la batería. |
| `eis_m02` | Kovač | moerser | em_santa | 0.90 | Subí al puesto de observación y mirá por los prismáticos. Marcá el blanco con USAR. |
| `eis_m03` | Funker | moerser | ef_dora | 1.00 | Funker a batería: blanco marcado a seiscientos metros. Esperando corrección. |
| `eis_m04` | Kovač | moerser | em_santa | 0.90 | Largo. Pedí cuarenta metros menos. |
| `eis_m05` | Kovač | moerser | em_santa | 0.90 | Corto. Pedí cuarenta metros más. |
| `eis_m06` | Kovač | moerser | em_santa | 0.90 | ¡Sobre el blanco! Fuego de eficacia: tres granadas. Así se pelea sin ver al enemigo. |
| `eis_k09` | Koller | moerser | em_alex | 1.00 | Ahora al parque de blindados. El Feldwebel Roth lo cuida más que a su madre. |
| `eis_p01` | Roth | panzer | em_alex | 0.95 | Feldwebel Roth, Panzerführer. El acero no se pasea: se usa. Acá están los cuatro modelos de la Marca. |
| `eis_p02` | Roth | panzer | em_alex | 0.95 | Panzerwagen E-1: blindado ligero de ruedas. Rápido, explora y no aguanta nada. Subí y mirá el campo. |
| `eis_p03` | Roth | panzer | em_alex | 0.95 | Kampfwagen E-2: carro de orugas con cañón. Acompaña a la infantería y rompe nidos. |
| `eis_p04` | Roth | panzer | em_alex | 0.95 | Stahlpanzer E-3: carro medio, cañón largo y coraza seria. El que sostiene el frente. |
| `eis_p05` | Roth | panzer | em_alex | 0.95 | Belagerungspanzer E-4: carro de asedio. Lento, enorme, hecho para reventar líneas fortificadas. |
| `eis_p06` | Roth | panzer | em_alex | 0.95 | Y recordá: un blindado sin infantería es una lata cara. Y una infantería sin blindados, también. |
| `eis_v01` | Varga | reiter | em_alex | 1.05 | Rittmeister Varga, caballería. En terreno abierto un jinete vale tres infantes. En barro, uno mal pagado. |
| `eis_v02` | Varga | reiter | em_alex | 1.05 | Acercate al caballo y montá con USAR. Se monta por la izquierda y sin gritos. |
| `eis_v03` | Varga | reiter | em_alex | 1.05 | Paso, trote, galope. Pasá por las tres puertas sin tirar una sola baliza. |
| `eis_v04` | Varga | reiter | em_alex | 1.05 | Mirá cómo carga un escuadrón. Cuando bajan las lanzas, la tierra avisa antes que el oído. |
| `eis_v05` | Varga | reiter | em_alex | 1.05 | Bien. Desmontá: el caballo no es un taxi. |
| `eis_a01` | Adler | draken | em_santa | 1.08 | Oberleutnant Adler, Luftstützpunkt. Un draco no se esquiva: se derriba. Esto es la Drachenjäger. |
| `eis_a02` | Adler | draken | em_santa | 1.08 | Ese es un draco de práctica, con balizas. Seguilo con la ametralladora antiaérea y mantené el fuego. |
| `eis_a03` | Adler | draken | em_santa | 1.08 | Adelantate al vuelo. Se dispara donde va a estar, no donde está. |
| `eis_a04` | Adler | draken | em_santa | 1.08 | Tres pasadas acertadas. En uno de verdad, apuntá al ala y al cuello: la coraza de escamas es más gruesa en el lomo. |
| `eis_k10` | Koller | draken | em_alex | 1.00 | Fin de las exhibiciones. Ahora vas a trabajar con gente de verdad. Bueno, con reclutas. |
| `eis_k11` | Koller | comun | em_alex | 1.00 | ¡Otra vez, recluta! Y esta vez con ganas. |
| `eis_k12` | Koller | comun | em_alex | 1.00 | Eso no era un sector. Era el paisaje. |
| `eis_k13` | Koller | comun | em_alex | 1.00 | Un ejército son cuatro cosas: infantería, apoyo, caballos y acero. Ahora sabés con quién te vas a pelear. Y con quién morir. |

## 8. Criterios de prueba por estación

Prueba común (todas): arrancar con `#ex11 = E:<id>`; `AudioContext` deshabilitado; **0 PAGEERROR**; `EIS50.err.n === 0`; 600 cuadros sin que `EIS50.cur` quede colgado; `EIS50.done[id]` verdadero al cumplir la condición; matar al jugador (`P.hp=0` y `hitP`) reaparece en `L11.cp` y la estación **reinicia sola** (`E.stats(c).fails` +1) sin tocar el resto; saltar la cinemática con Espacio no salta la siguiente.

| Id | Prueba específica |
|---|---|
| `truppen` | 21 figuras creadas, cada una con ≤ 1 malla; al pasar por las 3 filas `done`; `gallery.cull` oculta las de > 55 m; ninguna figura con águilas ni símbolos prohibidos (revisión visual con captura) |
| `doktrin` | las 3 placas responden a USAR; `EIS50.docKey` cambia y `doctrine` (global) toma `swiss / soviet / milan`; Sturmfaust deja `smg` en `L11.arm` y +2 granadas; el menú de niveles 10–16 muestra los nombres alemanes |
| `verband` | vendar exige mantener USAR 3 s; el herido sigue al jugador; con `P.hp<30` reinicia; al dejarlo en la camilla, `P.hp` vuelve a 100 |
| `pionier` | no se coloca sobre un obstáculo (fantasma rojo); 3 segmentos + 6 sacos + nest → `done`; los parapetos son coberturas (`coverFind()` los halla) y bloquean el paso; `SBI.count` ≤ 800 |
| `mg` | USAR monta el nest (`P.mg`); cada oleada se anuncia 2 s antes; REC cambia la cinta (`MG50.startReload`) y el asistente aparece; 3 sectores → `done` |
| `moerser` | marcar fuera de la zona no cuenta; el primer impacto cae a 30–50 m del marcado; tras 1–2 correcciones cae a < 12 m; 3 granadas → `done` |
| `panzer` | los 4 vehículos tienen ficha y malla; subir al E-3 y disparar → impacto en el blanco; llamadas de dibujo del Panzerpark dentro del presupuesto; E-4 cámara ≤ 5 s |
| `reiter` | montar/desmontar sin atravesar el caballo; 3 gaits con velocidades correctas; «Ver la carga» corre y termina; 6 jinetes sin salirse de la valla |
| `draken` | el draco de práctica hace 3 pasadas; el HIT9 cuenta impactos y no daña a nadie; elevación hasta 70°; tras 150 s sin impactos se reinicia |

Prueba de integración (agente de misión): recorrido completo con todas las estaciones activas y sin ellas (`EIS50.on=false` debe dar el flujo v21 idéntico); `end` agrega el informe; `localStorage.tokovsky21` se escribe como antes; regresión `xr25.js` (niveles 1–16) sin PAGEERROR.

## 9. Estado real (FASE 3: integración con los módulos reales)

`eis_mision_v50.js` implementa las 9 estaciones. Cada una elige en `enter()` el modo **n** (módulo real) o **o** (respaldo propio) y lo anota en `EIS50.rep[id].mode`. Con todos los módulos cargados, el respaldo no se usa en ninguna (`EIS50.fb` queda vacío).

| Estación | Módulos reales que usa | Respaldo (solo si falta el módulo) |
|---|---|---|
| `truppen` | `campo` (Ehrenhof, slots), `tropas.gallery` y `named`, `hud` (ficha por `userData.eis`) | figuras propias congeladas y ficha DOM |
| `doktrin` | `campo` (edificio y porche), `tropas.named`, `hud.doctrinePanel`, `EIS50.doctrine` | panel DOM propio |
| `verband` | `campo` (carpa y camillas), `tropas.wounded` (`carry`, `bandage`) y `tropas.stretcher` (`load`) | herido propio |
| `pionier` | `herr.equip('pala')` y `herr.place.start('graben'/'nest')` (fantasma, cava 4 s), `campo.segment` / `campo.nest`, `hud.placeBar` | fantasma y cavado propios |
| `mg` | MG 08 del nido de `campo`/`herr`, `MG50.crew` | nido propio |
| `moerser` | `campo` (torre y mortero), `herr.equip('prismaticos')` y evento `herr:mark` | prismáticos propios |
| `panzer` | `blindados.list()` (E-1…E-4 estacionados), `blindados.board('E3')`, `shell`, `on('hit')` | vehículos y blanco propios |
| `reiter` | `caballos` (`nearest`, `mount`/`dismount`, `charge({n:6,quick:true})`, sección del picadero) | caballos y jinetes propios |
| `draken` | `caballos.practiceDraco` (pasadas por zonas de impacto, eventos) y `caballos.flak` | draco y antiaérea propios |

**Pruebas ejecutadas** (Chromium + SwiftShader, `AudioContext` deshabilitado, render apagado salvo capturas):
- Recorrido encadenado (`go11` 1→8 y cierre): las 9 estaciones en orden, 0 reintentos, `L11.won=1`, informe final con todas las estaciones, 0 PAGEERROR y `EIS50.err.n=0`.
- Cada estación suelta (`E:<id>`): aprobada con módulos reales.
- Capturas revisadas: Ehrenhof, Offiziersschule, Panzerpark, picadero con jinete, trinchera de tres segmentos, torre de observación, puesto antiaéreo con el draco a lo lejos.

**Límites de la prueba**: el recorrido salta las fases originales con `go11(n)`; la colocación, la marca de prismáticos y el disparo del E-3 se simulan con las funciones públicas de cada módulo (`place.confirm`, evento `herr:mark`, `blindados.shell`), no con toques reales; no se probó en un dispositivo (G84).

**Control de calidad v50.10** (corregido): `herr.place` ya deja pegar dos segmentos de 6 m (la guía queda a 6 m de paso y `footprintFree` descuenta el margen a lo largo del eje; la huella de `campo` sigue siendo 6,4 m con 0,4 m de tolerancia de postes); el Belagerungspanzer E-4 se escaló ×1,3 (≈9 k vértices, no se maneja); `draken` pasó de ~120 s a ~85 s con `practiceDraco({short:true})` (solo en la estación). Las frases del observador y de Varga («¡Pasada por el norte!», «¡Carga!») siguen sin voz.

### Estado v50.13 · laboratorio y auditoría (actualiza lo anterior)
- **Recorrido real de punta a punta** (piloto automático + teletransportes dirigidos, sin `go11(n)`): fases I–VIII originales encadenadas con las 9 estaciones (`truppen`, `doktrin` tras la II; `verband`, `pionier` tras la IV; `mg`, `moerser`, `panzer` tras la V; `reiter`, `draken` tras la VI), `L11.won=1`, `EIS50.err.n=0`, `EIS50.fb` vacío, 0 PAGEERROR. Cada estación suelta (`E:<id>`) también termina. Muerte en cada una de las 9 estaciones: se reinicia la estación (fails=1) y el jugador reaparece junto a ella.
- **Corregido**: (1) `startLevel11` llama a `clearStage()` después de `build11` y el parque de blindados quedaba **vacío (0/4 en escena) durante toda la cinemática de apertura**; ahora `eis_blindados` re-estaciona al terminar el arranque (4/4 desde el primer cuadro; el respaldo por cuadro queda como segunda red). (2) `draken`: la pasada del draco de práctica exige 2 impactos (antes 3), entra desde 235–265 m (antes 290–330) y vuela ×1,5 en modo corto: ~67 s con piloto automático (antes ~86 s). (3) LOD de soldados del campamento (`EIS50.lod`): a > 22 m se ocultan las ~30 piezas sueltas de 24 vértices de cada soldado (restauran a < 18 m), cada 0,5 s con lista cacheada: polígono 1274 → 857 llamadas, centro del patio 768 → 711, Offiziersschule 298 → 280. (4) Los módulos `eis_*` ya no exigen `level===11` cuando `LAB50.on`. (5) Cartel bilingüe propio: los carteles de `campo.sign` creados DESPUÉS del build salen con la celda equivocada del atlas (ya congelado); `LAB50.sign` usa un `CanvasTexture` propio.
- **Nuevo**: `window.LAB50` (`v50/src/lab_v50.js`, 146 recursos, `docs/LAB_RECURSOS.md`), Prüfstand (mesa con cartel en el patio, botón LAB, USAR en la mesa, `?lab=1`), tarjeta de bienvenida (tutorial + laboratorio), sección «laboratorio» en la pantalla final, categoría «Laboratorio» (72 piezas) en el editor de mapas.
- **Medido** (SwiftShader, sin shadows): llamadas de dibujo por sector, antes → después: spawn 768 → 711; Ehrenhof 250 → 250; Offiziersschule 298 → 280; Panzerpark 188 → 188; picadero 231 → 231; MG 298 → 298; polígono 1274 → 857; norte 191 → 167. El costo restante es de soldados (≈ 70 mallas cada uno).
- **Pendientes honestos**: frases sin voz («¡Pasada por el norte!», «¡Carga!»: requieren Kokoro); establos originales siguen siendo una caja sólida sin puerta (los caballos están afuera); ventanas de edificios nuevos decorativas; los kg de `GEAR50` afectan a los soldados (LOCO2) en todos los niveles pero no a la velocidad del jugador; los caballos viejos de `build11` se ocultan todavía por posición; dotación de blindados que baje a pelear no se tocó; prueba en dispositivo (Moto G84) no realizada; `draken` con una persona real sigue sin medirse.

### Ronda 2 (v50.14)
- Voces: 83 líneas nuevas (Kokoro, 32 kbps, `v50/data/voces_eis_extra_v50.js`, ≈1,7 MB base64; incluidas por `build_v50.py`; mp3 en `assets/voz/eis/eis_x*/y*/z*`). Cubren las líneas de las fases I–VIII, «¡Pasada por el norte/sur/este/oeste!», «¡Carga!», correcciones del mortero y el selector de color. Sin voz quedan solo textos de ayuda de pantalla («mantén FUEGO…», «CUBRIR») y bromas situacionales que no se dispararon en la prueba.
- Establo original: pared este con puerta de dos hojas (USAR), pared de fondo, 6 pesebres con heno; se puede entrar y llegar al fondo. Caballos viejos de build11 eliminados de la escena (ya no se ocultan).
- `#ex11` conserva el ejercicio en `sessionStorage` tras recargar.
- Peso del jugador: kg del equipo (armas, munición, granadas) → −0…15 % de velocidad (se descuenta del desplazamiento horizontal del cuadro; la aceleración no se tocó) y línea «CARGA x kg» en el HUD, en todos los niveles.
- Dotación de blindados: al destruirse sale por la escotilla y corre/apunta 25 s (`blindados.bail`), dentro y fuera del campamento.
- Draco de práctica y escuadra con órdenes (`orden:halten|stellung|sturm|sammeln`) desde `LAB50` en cualquier nivel.
- Alcance BFS (rejilla 1 m, `obstB`+`obst`, radio 0,6) desde el spawn a los 14 destinos: todos alcanzables. Las 5 caminatas fallidas eran de mi algoritmo en línea recta, no del nivel.
- Pendiente: ventanas de HQ/Kasernen siguen decorativas; Conquista no se re-ejecutó en esta ronda; caminata a pie con capturas del interior del establo solo parcial.

## 10. Reparto por agente

| Agente | Archivo | Entrega | Depende de |
|---|---|---|---|
| Diseño de misión | `v50/src/eis_mision_v50.js` | núcleo (hecho), estaciones `truppen`, `doktrin`, `verband`, `mg`, `moerser`, `panzer`, `reiter`, `draken` como lógica de flujo, secundarios, informe, recorte de NPC | todos los demás (sus APIs) |
| Entornos | `v50/src/eis_campo_v50.js` | edificios, trincheras, carteles, escenario, `segment`, `nest`, `panzergraben` | núcleo |
| Personajes y armas | `v50/src/eis_tropas_v50.js` | roles, galería, instructores, herido, camilla, acciones de animación | núcleo, campo (slots) |
| Aviación y criaturas | `v50/src/eis_caballos_v50.js` | caballos, jinetes, carga, draco de práctica, puesto antiaéreo | núcleo, campo |
| Vehículos | `v50/src/eis_blindados_v50.js` | E-1…E-4, torreta, panzerpark | núcleo, campo |
| Primera persona | `v50/src/eis_herr_v50.js` | pala, sacos, prismáticos, colocación | núcleo, campo (`segment`) |
| HUD | `v50/src/eis_hud_v50.js` | colocación, doctrina, ficha, órdenes alemanas, avisos | núcleo, herr |
| Sonido | `v50/data/voces_eis_v50.js` (+ ambiente) | 55 voces y ambiente | `guion_eis_v50.json` |
| IA de combate | (más tarde) | instructores, sanitarios, escuadra | brain/rifleman |
| Integración | `v50/tools/build_v50.py` (lo edita el responsable de la build, no esta fase) | sumar los 7 módulos y el dato de voces a `MODULES` | todos |

## 11. Riesgos y notas

- **Hay otro agente** trabajando en `combat_v50.js` y `conquista_v50.js`: ningún módulo EIS los toca ni depende de ellos.
- `L11.ph = 100 + n` durante un interludio: no hay otro código del repo que lea `L11.ph` fuera de `v21.js` (verificado por búsqueda); si aparece, hay que contemplarlo.
- Las puertas de `vGAI` del nivel 11 tienen posiciones que no coinciden con edificios reales (p. ej. «l11_bunk_door» en (−18,−48)); nada del plano se apoya en ellas.
- El terreno es plano hasta r = 205 m; lo más lejano (Panzerwerk, Stahlwerk) queda a 181 y 200 m en las esquinas.
- La Funker usa voz de mujer (`ef_dora`): es la única de las tres voces que lo permite.
- Skeleton: `EIS50.on=false` o ninguna estación implementada ⇒ flujo v21 sin cambios.
