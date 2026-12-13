# 03 · Mecánicas, esqueletos, lore y brecha visual (Fase 0 de la unificación)

**Fecha:** 2026-12-09 · **Alcance:** relevamiento de solo lectura. No se tocó código ni HTML.

**Pregunta que responde:** qué mecánicas buenas viven hoy atadas a un solo nivel, qué costaría llevarlas a todo el juego, cómo se unifican los esqueletos y las animaciones, qué del lore ya está en el motor y qué falta para que se vea «entre CoD1 y Enlisted».

**Marcas de confianza** (en cada fila o párrafo):

- **[V]** lo verifiqué leyendo el código (archivo y función citados).
- **[D]** sale de un documento del repo (README, `DOCUMENTATION/`, `docs/`, `v40/README.md`, `v50/README.md`) y no lo contrasté línea por línea.
- **[I]** lo infiero a partir de nombres, cabeceras o patrones; hay que confirmarlo antes de planificar sobre eso.

---

## 0. Punto de partida: un solo motor, muchos productos

**Todas las ediciones comparten el mismo motor monolítico [V].** La cadena es:

`original_v15.html` → `src/v16…v39` (`src/build.py`) → `v40/src` (cerebro Aethrion, `GLTFLoader`) → `vGAI/src` (14 módulos) → `v50/src` (28 módulos, `v50/tools/build_v50.py: MODULES`).

Los productos nuevos toman esa base y le suman módulos al final:

| Producto | Build | Agrega |
|---|---|---|
| v51 y v52 | `v51/tools/build_v51.py`, `v52/tools/build_v52.py` | Menú del XXI, IA y cielo del XXI (`x21_ia_v52`, `x21_cielo_v52`) |
| Koruna IV (nivel 22) | `kd/tools/build_kd.py` | Módulos `kd_*` |
| Black Sky | `bs/tools/build_bs.py` | Lógica del XXI + `bs_*` |
| V.C.1.0 | `vc/tools/build_vc.py` | v50 con el menú filtrado: solo Tokovsky y Battlefield |
| Capítulo 21/1 | `c211/tools/build_c211.py` | XXI + `c211_*` + Nagant GLB |
| Iron Front | `ifd/tools/build_ifd.py` | v52 + Nagant GLB |

**Consecuencia clave:** en casi todos los casos, «generalizar» no significa portar código entre proyectos. El código ya está cargado en todos los HTML. Lo que hay que hacer es:

1. quitar o ampliar las guardas `level===N`;
2. desacoplar las coordenadas fijas (`X11`, `X17`, `X21 = 240000`…);
3. exponer la mecánica como API llamable por un manifiesto de nivel.

`LAB50` (`v50/src/lab_v50.js`) ya hace parte de esto: con `LAB50.on` los módulos `eis_*` aceptan niveles distintos del 11 [V: `eis_herr_v50.js:20 lv11()`].

### Niveles y modos (número interno → nombre → código principal) [V: `<option>` de v52 + builds]

| Int. | Nombre | Código principal |
|---|---|---|
| 0 | Instrucción completa (tren) | v15 |
| 1–7 | Nilo 1909: Grieta de Tebas, Trinchera, Mazmorra, Puerto (MG 08), Casa Pávlov, Encrucijada, Ruta Verde (T-Rex) | `original_v15.html`, retoques en v16–v18 |
| 8 | VIII Qal'at al-Nasr | v15 + `src/v16.js` |
| 9 | IX Tres Coronas (Vargenkreuz) | `src/v17.js`, `src/v22.js` |
| 10 | X Alejandría | `src/v19.js` |
| 11 | Misión 0 · Campamento Tokovsky | `src/v21.js`, `src/v22.js` + `v50/src/eis_*` |
| 12 | XI Cielo de Acero | `src/v23.js` (+ v24, `v31_l12`) |
| 13 | XII Los que quedaron atrás | `src/v25.js`, `v27.js`, `v31_l13` |
| 14 | XIII El último bastión (tanque) | `src/v26.js`, `v29/v30` (tanque), `v31_l14` |
| 15 | XIV El fiordo | `src/v28*.js`, `v29.js` |
| 16 | XV Nachtfall (Taikin) | `src/v30_taikin.js`, `v30_lib.js`, `vGAI/paratroopers` |
| 17 | XVII Golfo de Hierro (Karsk) | `src/v32_golfo.js`, `v32_env/veh/lib` |
| 18 | XVIII Martillo de Nieve (Varnholt) | `src/v38_*.js` |
| 19 / 20 | Rompeolas / Bastión de Hierro (Veyrn, sobre los mapas 17 y 18) | `vGAI/missions_veyrn`, `v50/veyrn_v50` |
| 21 | XXI Las Dos Lunas (Varesk) | `vGAI/varesk_two_moons_vgai.js`, `v52/x21_*` |
| 21/1 | Varesk sitiada (sobre el XXI) | `c211/src/*` |
| 22 | Koruna IV | `kd/src/*` |
| CQ | Modo Conquista (mapas 17 y 18) | `v50/conquista_v50.js` (`CQ50`), `vGAI/battlefield_vgai.js` |
| BS | Black Sky (mapa XXI) | `bs/src/*` |
| ED / LAB | Editor de mapas / Banco de pruebas | `v50/editor_v50.js`, `v50/lab_v50.js`, `v50/piezas_v50.js` |

---

## 1. Matriz de mecánicas × niveles

**Leyenda:**

- **●** implementada y en uso en ese nivel.
- **◐** variante propia o parcial.
- **○** disponible por un sistema genérico pero no aprovechada.
- vacío: no está.

Columnas: **N** = niveles 1–8 del Nilo; **CQ** = Conquista; **BS** = Black Sky; **21** incluye 21/1.

| Mecánica | N | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19-20 | 21 | 22 | CQ | BS |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Construcción de defensas (cavar, sacos, nido) | | ◐ | | ● | | | | | | | | | | | | |
| Morteros | ◐ | | ◐ | ● | | | | | | ● | ○ | ◐ | ● | | ○ | |
| Artillería con dotación | ● | ● | | ◐ | | | | ● | ● | ● | ● | ◐ | ◐ | | ○ | |
| Tanques y blindados (IA) | ◐ | ● | ● | ● | | | ● | | | ● | ● | ● | ● | | ● | |
| Vehículo que maneja el jugador | | | | ● | ◐ | | ● | ● | | | | | ◐ | | | |
| Caballos | | ● | | ● | | | | | | | | | | | | |
| Dracos, dragones y grifos | ◐ | | ● | ● | ● | | | | | | ● | ● | ● | ◐ | | |
| Aviones y cepelín | ◐ | | | | ● | | | ◐ | ● | | ● | ● | ● | | | ● |
| Paracaidistas (jugador o IA) | | | | | ● | | | | ● | | | | | | | ● |
| Físicas (empujables, ragdoll, colisión) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◐ | ● | ● |
| Puertas interactivas | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◐ | ● | ○ |
| Cuerpo a tierra y coberturas (jugador) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◐ | ● | ● |
| Posturas y cobertura de la IA (LOCO2) | ○ | ○ | ○ | ● | ○ | ○ | ○ | ○ | ○ | ● | ● | ● | ● | ● | ● | ◐ |
| Médico y botiquines | ● | ● | ● | ● | ○ | ○ | ○ | ● | ◐ | ○ | ○ | ○ | ● | ◐ | ● | ◐ |
| IA táctica AI33 + BRAIN50 | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | | ◐ | |
| Escuadra con órdenes | ● | ● | ● | ● | ◐ | ◐ | ◐ | ● | ● | ● | ● | ◐ | ● | ● | ◐ | |
| Cinemáticas de cámara | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◐ | | | ◐ |
| Objetivos, brújula y minimapa | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◐ | ● | ◐ |
| Guardado y checkpoints | ◐ | ◐ | ◐ | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | | ◐ | |
| Melé (sable, bayoneta, culatazo) | ● | ● | ● | ● | ○ | ○ | ○ | ○ | ○ | ● | ● | ● | ● | ● | ● | ● |

La matriz mezcla verificación directa y deducción. El detalle y la marca de cada celda están en la tabla siguiente. Ante la duda, una ◐ o una ○ fuera de los niveles nombrados es **[I]**.

### 1.1 Detalle por mecánica

Costos de generalizar:

- **S:** de 1 a 2 días; alcanza con quitar la guarda y exponer una API.
- **M:** de 3 a 7 días; hay que desacoplar coordenadas, terreno o HUD.
- **L:** más de 2 semanas; hay que rehacer o unificar varias implementaciones.

| Mecánica | Dónde está (archivo · función) | Niveles | ¿Genérica? | Qué costaría generalizarla |
|---|---|---|---|---|
| **Construcción de defensas** | `v50/src/eis_herr_v50.js`: `mkPala`, `mkSaco`, `mkFg`, `ghostBuild`, `build`, `dropSack`, `footprintFree`, `primary/secondary` (pala, saco terrero y prismáticos en primera persona, con colocación fantasma) [V]. `eis_campo_v50.js`: `API.segment`, `nest`, `wire`, `panzergraben`, `canPlace` [V]. La estación `pionier` vive en `eis_mision_v50.js` [V]. La fortaleza defendible del 9 (`v22.js: sendToWall22`, `fortWalls22`) asigna puestos, no construye [V]. | 11, más el editor y LAB50 | **Atada al 11.** Usa la guarda `lv11()` (11 o `LAB50.on`) [V]. El terreno se supone plano: la trinchera es «pasillo entre parapetos», sin excavación real [V, cabecera de `eis_campo`]. | **M.** Hay que cambiar la guarda por un permiso de nivel (`MEC.build.allow`) y hacer que `canPlace` consulte `floorAt` y las alturas del nivel (17/18 tienen relieve), con presupuesto de piezas por nivel. Es la mecánica de mayor valor para 17, 18, 19, 20 y Conquista (clase zapador). |
| **Morteros** | Hay cinco implementaciones distintas: <br>• `v19.js: mortar10` (mortero enemigo sobre jugador y guarnición) [V]; <br>• estación `moerser` en `eis_mision_v50.js` (observador con prismáticos, marcar y corregir) [V]; <br>• `v32_golfo.js: support17`/`aim17` (botón B/MOR, 3 cargas) [V]; <br>• `varesk_two_moons_vgai.js: requestMortarFire21`, `mortarRequest21`, `mortarTarget21`, `mortarMarker21` (radio, cd 95 s) [V]; <br>• `v32_veh.js: mortar32` (pieza con dotación dentro de VEH32) [V]. <br>`mkMortar` viene de v15 [V]. | 10, 11, 17, 21 (19 si reutiliza 17 [I]) | No: cada nivel tiene su propia versión. Solo `mortar32` (VEH32) es genérico [V]. | **M.** Conviene unificar en `FIRESUP.request({tipo:'mortero'|'artilleria', x, z, cargas, cd})`: tomar el flujo de radio del 21 y el marcado con prismáticos del 11, y usar `blast`/`shell` comunes. Se puede habilitar en 17, 18, 19, 20 y Conquista (clase observador). |
| **Artillería** | Krupp del 8 (`mkKrupp`, v15) [V]. Obús con dotación del 9 (`v22.js: mkObus22`, `obusTarget22`, `obusFire22`, `crewPose22`) [V]. Clase `gun` de VEH32 con `gunCrew32` (`v37_veh.js`) [V]. FRUST: remolque y emplazamiento (`v38_lib.js: tow38`, `unlimber38`) [V]. 88 mm de `LIB30` (v30) [D]. Cañones navales y Flak del 15 [D]. `shell` del XXI y de 21/1 [I]. | 8, 9, 15, 16, 17, 18, 19-20, 21 | **Semigenérica.** VEH32, `gunCrew32` y `tow38` funcionan en cualquier mapa que llame `vehUpd32`. En el 21 hubo que llamarlo a mano (`x21_ia_v52.js`, causa raíz 2) [V]. | **S/M.** Hay que garantizar que el bucle llame `vehUpd32` en todos los niveles (hoy depende del nivel) y migrar el obús del 9 a una clase de VEH32. |
| **Tanques y blindados** | IA genérica: `v32_veh.js: tank32`, `vehSpawn32`, `vehOrder32`, `vehUpd32`, `VEH32` por clases [V], y `v37_veh.js` (estados, evitación, reacción AT) [D]. Escala de Sokol y Vrak en `vehicles_at_vgai.js` [V]. Blindados E-1 a E-4 en `eis_blindados_v50.js`: registran `VEH32.cls eis1…eis4` y `VEH32.eis32()` «para usarlos fuera del nivel 11» [V]. Modelos viejos por nivel: `mkTank16` (Hunyadi), `mkArmCar9`, `mkTankette`, `mkSdKfz250`, `mkETank14` [V]. Panzerfaust propio del 21 (`fireFaust21`), porque el de v18 solo daña bajo `LX(level)` [V/D]. | 7-10, 11, 14, 17-21, CQ | **Sí** para la IA (VEH32). **No** para los modelos viejos ni para el daño AT (`LX(level)`). | **M.** Hay que pasar los tanques de 9, 10 y 14 a clases de VEH32, unificar el daño AT (Panzerfaust, AT-18, cañón AT) en una tabla de penetración (`CORE_VGAI` ya tiene penetración AT [V]) y quitar `LX(level)`. |
| **Vehículo que maneja el jugador** | Camión y tanque del campamento (`v21.js: vehBoard11`, `vehExit11`, `vehUpd11`) [V]. Conducción de E-1 a E-3 (`eis_blindados`, `P.veh={kind:'eis'}`) [V]. Tanque en tercera persona del 14 (`v29.js: tankCam29`; `v30.js: tankIn30`, `tankBlocked30`) [V]. Torpedera del 15 (v28) [D]. Torreta ventral y cabina del cepelín del 12 (`v23.js: turEnter12`, `turUpd12`) [V]. MG 08 montada (`MG50`) [D]. | 11, 12, 14, 15 | **No.** Hay tres esquemas distintos y cada uno está atado a `L11`, `L14` o `L15`. | **L.** Falta un `PVEH` único (subir, bajar, cámara, armas por asiento) sobre VEH32. Conquista ya lo pide (README v50.9: «no hay tanque jugable en estos mapas»). |
| **Caballos** | Húsares de Argentum (`v17.js: mkHorse9`, `mkCav9`, `cavMove`, `cavAnim`, `cavPick`; `v22.js: hussarize22`, `hussarAI22`) [V]. Caballo del 11 (`v21.js`, `L11.horse`) [V]. `eis_caballos_v50.js: mkHorseE`, `mkRiderE`, montura del jugador (`mount`/`dismount`), `charge`, picadero; la cabecera dice «Solo actúa con level===11» [V]. | 9, 11 | **No.** Hay dos caballos distintos (v17 y v50). | **M.** Hay que adoptar `mkHorseE` como el único caballo, sacar `mount` y `charge` de la guarda del 11 (LAB50 ya lo permite) y darle un perfil a la IA de caballería. Sirve para 17, 18 (estepa y nieve), Conquista y el Nilo. |
| **Dracos y criaturas voladoras** | Dracos del 10 (`v19.js: mkDraco10`, `spawnDraco`, `drUpd`, `drAnim`, `drDamage`) [V]. Dragones del cepelín del 12 (v23, `roar12`) [V]. Grifos con jinete (`v38_air.js: mkGrif38`, `mkRider38`, `animG38`, `AIR38`, `airSpawn38`) [V/D]. Draco de práctica (`eis_caballos: practiceDraco`) [V]. `dragon21` del XXI y `X21CIELO` (`v52/x21_cielo_v52.js`) [V]. `mkDragon` y `mkRaptor` de v15 [V]. Drakhar de Koruna (`kd_criaturas.js: animDrakhar`) [V]. | 10, 11, 12, 18, 20, 21, 22 | **Parcial.** `AIR38`/`airSpawn38` ya se reutilizan en el 21 [D, README §8]. El resto está atado a su nivel. | **M.** Conviene un `FAUNA_AIRE` con tres perfiles (draco domesticado de Eisenmark, dragón de Praga con jinete, grifo de Veyrn) sobre `AIR38`, más el daño por zonas del draco de práctica. |
| **Aviones y cepelín** | `v23.js: mkPlane12`, `mkZep12`, `mkGondola12`, `mkTurret12`, `mkCabin12`, `flight12`, `bombUpd12` [V]. Cazas V-19 (`v38_air.js: mkV19_38`) [V]. Hidroaviones (v28) [D]. `X21CIELO` reutiliza `mkPlane12` y `mkDragon` en duelos permanentes; su API es `window.X21CIELO` [V]. Cepelín de inserción de BS (`bs_zep.js`) [V]. | 5, 12, 15, 16, 18, 20, 21, BS | **Parcial.** `X21CIELO` es la versión más reutilizable («atmósfera, sin daño al jugador»), pero solo actúa en el 21 [V]. | **S.** Hay que parametrizar `X21CIELO` por facciones y altura y activarlo como «cielo de guerra» en 17, 18, 19, 20 y Conquista. Es la ganancia más barata de la lista. |
| **Paracaidistas** | `v23.js: chute12`, `cineFall12` [V]. `v30_lib.js` (`canopy30`) [D]. `vGAI/paratroopers_vgai.js` (viento, campana y péndulo; Taikin, canal `z+40`) [V]. `CORE_VGAI.stepParatrooperPhysics` y `findSafeLandingSpot` [V, citados por `bs_zep`]. `bs_zep.js` (caída libre del jugador y de los bots) [V]. | 12, 16, BS | **Física genérica** en `CORE_VGAI`. Las reglas de evasión están atadas a Taikin (`|z+40|<8.5`) [V]. | **S.** El salto del jugador de BS ya es genérico. Hay que volverlo evento de misión (`INSERCION.salto(ruta)`) y quitar el canal de Taikin de la regla. |
| **Físicas** | No hay motor físico [V]. Lo que hay: <br>• ragdoll liviano `mkRag` (v15) [V]; <br>• empujables `pushable22`/`pushUpd22` y separación `separate22` (v22) [V]; <br>• colisión entre soldados (`CORE_VGAI.solveSoldierCollisions`, `ai_tactical_vgai.solveAllSoldierCollisions`) [V]; <br>• restos de vehículos como cobertura (v32) [D]; <br>• derrumbes de KD (`KD.W.collapse`) [V]. | todos | **Sí** la colisión y el ragdoll. **No** los empujables: solo se crean en 9 y 11 (`o.lv!==level`) [V]. | **S** para sembrar empujables en todos los mapas. **L** si se quiere un motor físico real (por ejemplo cannon-es): no se recomienda en móvil. |
| **Puertas** | `vGAI/src/doors_vgai.js` (familias steel, wood y wood_glass; bisagra, empuje antiatrapamiento y apertura por la IA) [V]. `v50/src/doors_all_v50.js` envuelve los constructores (`house`, `bldg`, `door22`, `house17/18`, `casemate17/18`…) en los niveles 1–20 [V]. Puertas viejas: `door22`, `cdoor12`, búnker del 8 [V]. Escena «puerta» de la escuadra KD (`SQ.scene kind:'puerta'`) [V]. | 1–21 | **Sí.** Es el mejor ejemplo de generalización por envoltorio del repo. | **S** para el 22 y BS: registrar sus constructores en `DOORS_ALL_V50`. |
| **Cuerpo a tierra y coberturas del jugador** | `v21.js: prone`, `coverFind`, `coverEnter`, `coverExit`, `coverUpd`, `coverBetween` (envuelven `pMove`, `jump`, `crouch`, `pSpread`, `hitP` y `fire`) [V]. | todos (incluso CQ y BS) | **Sí.** Ojo: `hitP` aplica `d*=.4` si `level===11` [V]. | Ya está. Falta solo la animación del cuerpo del jugador en tercera persona [I]. |
| **Posturas y cobertura de la IA** | `v50/src/loco2_v50.js` (`LOCO2`): de pie, agachado, de rodillas y cuerpo a tierra; cobertura estilo Gears (asomarse, fuego a ciegas, carrera agachada) [V]. Decide con AI33, BRAIN50 y CQ50 [V]. `AI33.findCover`/`setCovE33` [V]. Cobertura y parapeto de v37 [D]. | Todo rig con las 13 articulaciones; KD lo usa vía `npcAnim11` [V] | **Sí** técnicamente: `rigOf(e)` exige el rig canónico [V]. Las ○ de la matriz son niveles viejos donde no se probó [I]. | **S.** Verificar con QA nivel por nivel. |
| **Médico y botiquines** | Sanitäter Ritter (`v17.js: makeMedic`, `medUpd`, `medPatient`, `medHealStep`), «todos los capítulos salvo el convoy» en su época, niveles 1–10 [V/D]. Botiquines `v20.js: spawnMedkit20`, `mkUpd20`, más el 8 % de drop envolviendo `kill` en todos los niveles [V]. Equipo médico con camilla del 15 (`v29.js: medInit29`, `medUpd29`, `mkStretcher29`) [V]. Estación `verband` del 11 [V]. Sanitario de Kessler del 21 [D]. Reanimar en KD (`revivir`) [V]. Clase médico de CQ [D]. Ítems de BS (`bs_auth`) [I]. | ver matriz | **Partida en 6 sistemas.** Solo el drop de botiquín es global. | **M.** Hay que unificar «herido → sanitario acude → vendaje o camilla → reanima» en un `MEDIC` usando el flujo de camilla del 15 (el más completo) y la regla de reanimar de KD. |
| **IA táctica** | `src/v33_ai.js` (`AI33`: `seeE33`, `hearE33`, `thinkE33`, `pickCoverE33`, `sqTickE33`; perfiles RECLUTA…ÉLITE) envuelve el bucle de **todos** los enemigos `type 'sol'` [V]. `src/v33_ally.js` (`A33`, `NPC11` aliados) [V]. `vGAI/ai_tactical_vgai.js` (LKP, slots de cobertura, fuego amigo) [V]. `v50/brain_v50.js` (`BRAIN50`, la pasada única que corrige duplicados de V.GAI) [V]. `v52/x21_ia_v52.js` (adaptador del 21) [V]. IAs aparte: bots de CQ50, `BSBOT` (BS), `KD.SQ` y `KD.FOE` (22), defensores del 15 (`defUpd29`), aliados por estados del 14 (v30), IA local Ollama de frases (`v20.js: aiTick20`) [V]. | todos | **Sí** para la infantería humana con fusil. **No** para criaturas, bots de modos ni KD. | **L** para unificar las 5 IAs (AI33, CQ50, BSBOT, KD.SQ y KD.FOE) en una sola percepción y memoria. **S** para que BS y CQ usen AI33 y BRAIN50 como perfil. |
| **Escuadra** | Teniente y 3 camaradas (`v16.js`) [D]. `v21.js: spawnSquad11`, `sqOrder11` [V]. `v23.js: allyAI12` [V]. `A33`/`NPC11` (genérico) [V]. Órdenes alemanas del 11 (`eis_hud: orders`) [V]. Oficial con 4 soldados en Veyrn (estilo CoD1) [D]. Kessler en el 21 (`squadAnim21`) [V]. KD: Keller, Kryger y Vetr, con `SQ.cmd` seguir/alto/rodear/puerta, atrapado y revivir [V]. | casi todos | **Parcial.** `NPC11` y `A33` son el núcleo genérico, pero cada nivel arma la suya. | **M.** Hay que tomar como contrato la escuadra de KD (la más rica: estados, memoria de confianza, tareas, reanimar) e implementarla sobre `NPC11` y `A33`. |
| **Cinemáticas** | `v17.js: cine9`, `cine9Upd`, `cineEnd9` (planos interpolados, eventos, saltable) es **genérico de hecho** y lo reutilizan niveles posteriores y `EIS50.cine` [V/I]. Hay decenas de `cine*` por nivel (`cineIntro11`, `cineFall12`…) [V]. `DLG50` hace de cola única de diálogos [V]. El 21 y el 21/1 usan beats sin cortar el control (`c211_fase2`: «sin forzar la cámara») [V]. | 1–20, 21 parcial | **El motor de planos sí es genérico. El contenido no.** | **S** para extraer `cine9` como `CINE.play(planos)` con datos por nivel. |
| **Objetivos y brújula** | `vGAI/hud_compass_vgai.js` (brújula y minimapa en los niveles 1–20; marcadores de objetivo, aliados, enemigos, vehículos y puertas) [V]. `obj9`, `obj11`, `obj12` por nivel [V]. `MX50` en `missions_fix_v50` [D]. CQ50 marca banderas [D]. | 1–21, CQ | **Sí.** | **S** para KD y BS: publicar sus puntos en el mismo marcador. |
| **Guardado** | Solo hay progreso por nivel en `localStorage`/`sessionStorage`. Claves verificadas: `tokovsky21`, `cielo23(cp)`, `quedaron25(cp)`, `bastion26(cp)`, `fiordo28(cp)`, `nachtfall30(cp)`, `golfo32(cp)`, `martillo38(cp)`, `rompeolas_*`, `bastion_*`, `doslunas21(cp)`, `c211mem`, `c211docs`, `cq50`, `ed50`, `eis50_vet`, `sel10…sel21`, `aethrion_v40`, más gráficos y controles [V]. KD no persiste nada: `M.cp` vive en memoria [V/I]. **No hay guardado de escena** (v40, crítico 1) [D]. | ver claves | **No.** Hay una clave distinta por nivel, con formatos distintos. | **M.** Hace falta un `SAVE` único (versión, nivel, checkpoint, inventario, memoria de campaña como `c211mem`, veteranía como `eis50_vet`) con migración de las claves viejas. |
| **Armas (lista)** | Ranuras del jugador `P.weapons`: `rifle`, `smg`, `revolver`, `sword` (v15) y `atrifle` (AT-18 o KbUr-L 22) [V]. BS agrega `shotgun` y `lmg` [V]. Modelos verificados: `mkRifle`, `mkSMG`, `mkRev`, `mkShotgun`, `mkAxe`, `mkSword`, `mkShield`, `mkC10`, `mkMG08`, `mkKrupp`, `mkMortar` (v15); `mkMP38d` (MP38/MP 22), `mkSabre9`, `mkKnife`, `mkXbow` (v17 y v19); `mkEwR9`, `mkEwMG12` (v20); `mkMG15_12` (v23); `mkVMPistol13`, `mkVMRifle13` (Lugy y fusil de la XII); `mkAT14`; `mkMa1909` (carabina, `ma1909_v50`); Nagant M1895 GLB (`ifd/nagant_glb.js`); armas de Praga (vz.19, vz.20) en KD [V]. Primera persona: `src/v32_vm.js` (`VM32.R`, `vmPose32`), `vGAI/weapons_vgai.js` (`VM32.R.AT`, `VM32.R.MG`) [V]. Arrojadizas y especiales: granadas y Stielhandgranate, Panzerfaust (`v18.js: firePzf`; `fireFaust21`), herramientas (pala, saco y prismáticos), bengala y baliza (16), torpedos y Flak (15) [V/D]. | todos | Las ranuras son genéricas. El **nombre y el modelo** de cada ranura cambian por nivel con `retex` y `armFor11` [V/I]. | **M.** Hace falta un catálogo `ARMAS` (facción, época, ranura, modelo, balística) en lugar de 5 ranuras fijas. `docs/PRAGA_ARSENAL.md` ya trae fichas con valores para el motor. |
| **Melé** | Melé y sable de v15 [V]. Combo de 5 golpes con el sable aserrado (v17) [D]. `dev9Melee`, `allyMelee` (v18) [V]. Bayoneta en primera persona (`v32_vm`) [D]. `BAY50` (bayoneta de la IA por facción) [V]. Asalto a la bayoneta del 21 (`bayAtk`) [D]. `KD.MEL` (`stab`, `butt`, `shove`, `remate`, `guard`) [V]. Sable de abordaje de BS [V]. | todos | **Parcial.** Coexisten tres sistemas: v15/v17, BAY50/21 y KD.MEL. | **M.** Conviene adoptar `KD.MEL` (guardia, culatazo, empujón, remate) como melé del jugador en todo el juego, con BAY50 para la IA. |

### 1.2 El «modo cerebro autónomo» inconcluso

Hay **tres capas** y ninguna está terminada:

| Capa | Dónde | Qué hace hoy | Qué quedó a medias |
|---|---|---|---|
| **Cerebro Aethrion completo** (vida autónoma) | `iron-v1-demo/ai/**`: genética, anatomía, percepción, memoria, 15 emociones, 16 rasgos, cultura, **GOAP de 36 acciones** (`planning/goap.js`), necesidades, `simulation/world.js` con reloj, LOD y «ejecución autónoma» [V], embebido desde la v40 (`v40/tools/build_v40.py`) [V]. | En el FPS corre como **población de 28 habitantes** y como «batalla por sectores» **2D** en el panel ⬢ AETHRION (tecla K) [D]. En los soldados reales (`v40/src/aethrion_soldiers.js`) solo hay un pulso por segundo que **modula** miedo y moral; «no sustituye a la IA» [V]. GOAP no aparece en `aethrion_soldiers.js` ni en `brain_v50.js` [V, grep]. | `v40/docs/INFORME_V40.md` §4 [D]: <br>1. guardado de escena; <br>2. **GOAP en lugar de la patrulla** en los niveles con infantería; <br>3. **batalla 3D** con escuadras visibles enlazadas a su cerebro; <br>5. que la duda por miedo se vea en la animación. <br>Estado declarado: «Batalla 3D con cientos de soldados… **Pendiente**» (`v40/README.md`). |
| **BRAIN50** (tubería única) | `v50/src/brain_v50.js`: percepción AI33 → memoria LKP con decaimiento → miedo y moral → estados (clavado, dudas, pánico, repliegue, **rendición**, flanqueo). Arregla tres duplicados de V.GAI (código muerto en `seeE33`, `rumor=false` que daba omnisciencia, coberturas duplicadas) [V]. | Está **encendido por defecto** (`on:true`) [V]. Lo consultan `RIF50`, `CQ50` y `LOCO2`, y se apaga con `BRAIN50.setOn` / `RIF50.brain(false)` / `CQ50.brain(false)` y desde LAB50 [V]. | `v50/README.md`: «Borrador sin pruebas propias (agente detenido por límite de uso)» [D]. No hay métricas de IA ni prueba de rendición en partida. `KD.SQ`, `KD.FOE` y `BSBOT` **no** lo usan [V]. |
| **IA local con LLM** | `src/v20.js: aiDetect20`, `askAI20`, `aiTick20` (Ollama en `127.0.0.1:11434`, una frase de radio) [V]. | Solo genera texto del oficial. Tiene respaldo de frases fijas [V]. | No decide nada y tampoco se conecta al cerebro Aethrion [V]. |

**Para cerrarlo** (orden sugerido):

1. Pruebas de BRAIN50: reacciones, rendición y LOD, en Node con el arnés de `vGAI/tests`. **S–M.**
2. Hacer que KD, BS y CQ usen la emoción de BRAIN50 como fuente única. **M.**
3. GOAP solo **fuera de combate** (patrulla, vida de cuartel, civiles de `c211_vida`), con AI33 como reflejo en combate. **L.**
4. Batalla 3D: enlazar la simulación por sectores de la v40 con los bots de CQ50, que ya tienen escuadras, A* y LOD. **L.**

---

## 2. Animaciones y esqueletos

### 2.1 Un solo esqueleto lógico, muchos constructores y muchos animadores [V]

**No hay `SkinnedMesh` en el juego.** Todos los humanoides son jerarquías de `THREE.Group` con **13 pivotes del mismo nombre y casi la misma posición**:

`l1 l2` (cadera) · `k1 k2` (rodilla) · `b` (pelvis y cintura) · `ch` (pecho) · `hd` (cabeza) · `aR aL` (hombro, orden YXZ) · `eR eL` (codo) · `mR mL` (muñeca)

| Rig o constructor | Dónde | Pivotes | Mallas | Usado por |
|---|---|---|---|---|
| `human()` | `original_v15.html:306` | 13: `mkL` devuelve `[l,k]`; `mkA` devuelve `[a,e,m]` | Cajas sueltas (`box`); cabeza cúbica de 0,36 | Enemigos de v15 (orcos, `sol`, trasgos…); `'jedive'` en BS |
| `mkSoldier()` | `src/v16.js:47` | Los mismos 13 | `PB`/`pbMesh` fusionadas por hueso; cabeza de cajas (`pBox .34×.36×.34`) | `npc11` (v21), `volsk32`/`veyrn32` (v32: re-visten el resultado), `eis_tropas` (EIS50), `GEAR50` (equipo fundido en las mallas), `c211_vida` (civiles), bots de CQ50 y BS, Kessler |
| `KD.U.rig()` | `kd/src/kd_escuadra.js:80` | Los mismos 13 («mismos pivotes que human()») más sockets | Vestido por `PRAGA_UNIFORME` (lofts elípticos, mano con palma y dedos) y `PRAGA_CASCO` | Escuadra de Koruna IV; `PRAGA_UNIFORME.upgradeMk()` re-viste un `mkSoldier` |
| `PRAGA_MODELOS.adaptar()` | `kd/src/kd_modelos.js` | Proxy de los 13 sobre los **huesos reales** de un GLB (Mixamo, Rigify o español; T-pose o A-pose) | Las del GLB | Solo la prueba sintética `assets/models/soldiers/_prueba_mixamo_sintetico.glb` |
| Extensiones | `loco2_v50.js` agrega `an1 an2` (tobillo) y `to1 to2` (punta) cortando la bota; `PRAGA_UNIFORME` agrega las poses de mano y los canales de muñeca `WRX…WLZ` | +4 o +6 | — | LOCO2 (todos los rigs válidos); KD |
| Brazos en primera persona | `src/v32_vm.js` (`VM32.R`, `vmPose32`), `weapons_vgai` (AT, MG), `eis_herr` (pala, saco, prismáticos), `ma1909` | Rig propio de brazos con dedos | — | Jugador. **No** comparte esqueleto con los NPC. |

**Rigs que no son humanos** [V]: `mkHorse9` (v17), `mkHorseE` (eis), `mkDraco10`, `mkPracticeDraco`, `dragon21`, `mkGrif38`, `mkDog13`, `mkWolf15`, `mkRex`/`mkRaptor` (v15) y las criaturas de KD (`kd_bestias`: los constructos humanoides usan los **mismos canales** de `applyPose`; el Drakhar tiene `animDrakhar`).

**BS y VC no tienen rig propio [V]:** BS toma uniformes al azar de todos los constructores (`bs_bots.js`, cabecera); VC solo filtra el menú.

**Respuesta corta:** hay **un esqueleto lógico** (13 pivotes), **cuatro constructores de cuerpo** (`human`, `mkSoldier`, `U.rig` + `PRAGA_UNIFORME`, adaptador GLB) y **más de diez animadores independientes**.

### 2.2 Animaciones que tiene cada animador

| Animador | Dónde | Animaciones |
|---|---|---|
| `animE`, `animP`, `walkPose`, `idlePose`, `crewAnim`, `capAnim` | v15 | Caminar con balanceo, agachado y apuntar por tipo; jugador y dotaciones [V] |
| `mkRag` | v15 | Muerte con ragdoll liviano (impulso y articulaciones al azar) [V] |
| `garPose`, `tankAnim` | v16 | Guarnición y tanque [V] |
| `npcAnim11` | `src/v21.js:126` | idle, walk, run, march, crouch, aim, salute, sit, smoke, smokesit, eat, laugh, argue, point, clean, behind, faint, vomit [V] |
| `eis_tropas` (acciones nuevas de `npcAnim11`) | `v50/src/eis_tropas_v50.js` | wounded, carry/stretch, dig, sacks, saludo, present, tend, binoc, radio, serve, feed, atease, whistle, throw, ready, pzf, mgaim, haul, pull, plans, aa [V, cabecera] |
| `aimPose22`, `solveGrip22`, `wristIK22`, `crewPose22` | v22 | Empuñe con IK de muñeca y dotación del obús [V] |
| v29 | `src/v29.js` | Estabilizar, levantar, camilla entre dos, herido acostado, tirador y cargador de MG [D] |
| AI33 / v37 | `v33_ai`, `v37_veh: vgcAnim37` | Parapeto, muerte según la dirección del impacto, servidores de pieza [D/V] |
| `LOCO50` + `BAY50` | `v50/src/anim_v50.js` | idle, walk, run, march, underfire, aim, fire, reload, charge con pies anclados y pseudo-IK del fusil; bayoneta: desenvainar, calar, retirar, estocada, carga [V] |
| `LOCO2` | `v50/src/loco2_v50.js` | Talón, apoyo y punta; peso por carga (`GEAR50.load`); de pie, agachado, de rodillas y cuerpo a tierra con arrastre; cobertura con asomarse por arriba o por la esquina, fuego a ciegas, carrera agachada y deslizamiento [V] |
| `KD.SQ` (`PZ`, 30 poses) | `kd/src/kd_escuadra.js:341` | idle, relax, tired, walk, run, advance, advAim, reload, reloadW, hit, collapse, sneak, aim, crouchAim, butt, kneelWork, crank, stab, shove, shush, stop, point, listen, examine, throwG, lie, pinned, rise, revive, whistle, scope; gestos wave y halt; manos fist, grip, relax, open, point. Para andar, correr, apuntar y recargar **ya delega en LOCO50 + LOCO2 vía `npcAnim11`** (`useLoco`, `LOCO_ACT`) [V] |
| Otros | `c211_vida: anim`, `squadAnim21`, `bs_bots: animate`, `crewPose28`, `pose37` (v30), `dogAnim13`, `cavAnim`, `drAnim`, `catAnim`, `animG38`/`animP38`, `kd_criaturas: poseOf`/`deadAnim` | Civiles (caminar, esconderse, encogerse), Kessler, bots, tripulación naval, perro, caballería, dracos y grifos, constructos [V] |

**Dato importante [V]:** KD ya demostró el camino de unificación. Sus poses propias (`PZ`) conviven con LOCO50 + LOCO2 y con la mano articulada de `PRAGA_UNIFORME`, y todo escribe sobre los mismos 13 pivotes. El adaptador GLB recibe exactamente esos canales.

### 2.3 Propuesta: `AETH_RIG` + `AETH_ANIM` únicos

**1. Contrato de esqueleto (lógico) con 19 huesos.** Son los 13 actuales más:

- `root` (suelo);
- `cuello` (opcional; si falta, `hd` hace de cuello);
- `an1`/`an2` y `to1`/`to2` (LOCO2);
- `clav_R`/`clav_L` (opcionales).

Los dedos se manejan como **poses de mano** (fist, grip, relax, open, point), no como huesos animados. El nombre canónico se conserva (`l1`…`mL`) para no romper código, y el adaptador (`PRAGA_MODELOS.clasificar`) se extiende a la nomenclatura de **Meshy** y **Tripo** (estilo Mixamo; [I]: confirmar con un export real).

**2. Un solo formato de pose.** Los canales de `KD.U.applyPose` pasan a ser la lengua franca: `L1 L2 K1 K2 AR AL ER EL ARY ALY BY BX BZ HX HY Y RX WRX…WLZ`, más tobillo y punta. Cada animador **devuelve un objeto de canales**, sin tocar huesos. Hay un único aplicador por tipo de cuerpo:

- procedural: `applyPose` sobre los `Group`;
- GLB: `applyPose` sobre el proxy, después `adaptar().update()`, que copia a los huesos reales.

**3. Capas** (de abajo hacia arriba):

| Capa | Fuente |
|---|---|
| (a) Locomoción | LOCO50 + LOCO2 |
| (b) Postura | De pie, agachado, rodillas o tendido; cobertura (LOCO2) |
| (c) Torso y brazos | Apuntar, disparar, recargar, cerrojo; empuñe con IK de `solveGrip22`/`anim_v50` y `PRAGA_UNIFORME.alignGrip` |
| (d) Acciones como clips de pose | Una sola biblioteca `AETH_ANIM.lib[nombre] = [[t, canales]…]` que absorbe `npcAnim11`, `eis_tropas`, KD `PZ`, v29 y `crewPose*` |
| (e) Aditivas | Retroceso, impacto, respiración, duda por miedo de BRAIN50 (cierra el punto 5 del informe v40) |
| (f) Cuerpo entero | Muerte por dirección, después `mkRag` |
| (g) Montado | Jinete, dotación de vehículo, paracaídas |

**4. Pipeline de soldados GLB (Meshy o Tripo en T-pose):**

1. Generar en T-pose.
2. Hacer el auto-rig en Meshy, o pasar por Mixamo.
3. Normalizar en Blender: escala 1,8 m, frente +Z, escala uniforme, ≤ 64 huesos, una textura de 1024 px como máximo, LOD de 12k, 4k y 1,5k triángulos (`docs/MODELOS_SOLDADOS_IMPORTAR.md`).
4. Exportar `.glb`, embebido en base64 (`loader.parse`).
5. Pasar por `PRAGA_MODELOS.adaptar`: el **T-pose ya está resuelto**, porque cuelga los brazos en reposo [D, «Probado»].
6. Colgar cascos, armas y mochilas de los sockets `mano_der`, `cabeza`, `espalda`, etc.

**No se usan los clips de Meshy:** todas las animaciones salen del motor.

`GLTFLoader` ya está en v52, Koruna IV y Black Sky [V: 35 apariciones en cada HTML].

**Límite:** unos 40 soldados GLB en pantalla. Por eso el plan tiene que conservar el **respaldo procedural**, como hace `v40/assets_glb.js`, y servir de LOD lejano.

**5. Orden de migración:**

| Paso | Qué | Costo |
|---|---|---|
| 1 | Extraer a datos las tablas de pose de `npcAnim11`, `PZ` y `eis_tropas` | M |
| 2 | Hacer que `npcAnim11` y `animE` emitan canales y no toquen huesos | M |
| 3 | Unificar el aplicador | S |
| 4 | Reemplazar `human()` por `mkSoldier` para los enemigos humanoides; los ghârn y kirrik pasan a ser variantes de proporciones (escala por hueso) | M |
| 5 | Mover el GLB al modo «uniforme opcional» de `GEAR50`/`PRAGA_UNIFORME` | M |

---

## 3. Lore al motor

### 3.1 Qué ya está y qué falta

| Elemento canónico | ¿Está en el motor? | Dónde | Falta |
|---|---|---|---|
| **Dos soles, Aster (rojizo y ámbar, 0,52) y Eiren (amarillo blanquecino, 1,0)** | **Sí, como datos, pero nadie los dibuja** | `iron-v1-demo/ai/environment/astronomy.js: AST.STARS`, `AST.illumination()`. Viene embebido en **todos** los HTML desde la v40: v52 y Koruna IV, 11 apariciones de `AETH.astronomy`/`DAY_HOURS` [V] | Ningún nivel tiene dos discos solares ni dos luces direccionales. Cada nivel usa una sola `DirectionalLight` cálida (`original_v15.html`: `0xffb070`) [V] |
| **Lunas Auralis (período 32 d, radio 1) y Veyra (16 d, radio 0,62)** | **Parcial** | Datos y fases en `astronomy.js: AST.MOONS`, `lunarPhase` [V]. Dibujadas en `v16.js: nightSky` (dos lunas con cráteres, halo y tamaños distintos, niveles 8 y 21) [V/D] y en `kd_mundo.js: W.sky` (nombradas Auralis y Veyra) [V] | No usan las fases ni la posición calculadas: son mallas fijas [V en KD]. El XXI fuerza `nightSky` [D] |
| **Día de 25 h, año de 410 días, inclinación de 23,5°, estaciones** | **Datos sí, render no** | `astronomy.js: DAY_HOURS=25`, `YEAR_DAYS=410`, `SEASONS`; `climate.js` [V] | No hay reloj de partida ni ciclo de luz en ningún nivel. La hora es fija por nivel (niebla y luz en `original_v15.html` y `v16.js`) [V] |
| **Homo sapienselfwer** (componentes dúnedain, rhûn, sangre élfica y pétreo) | **Sí, en el cerebro** | `iron-v1-demo/ai/biology/species.js` (genes de longevidad, densidad ósea, sensibilidad arcana…) [V] | No se refleja en el cuerpo 3D. El fenotipo no cambia proporciones, piel ni rasgos de `mkSoldier`; solo `skin` y `hair` al azar [V] |
| **Gharnoideos** (ghârn, drunvak, bharûk, seklag) | **Solo como ids viejos** | `orcoH`, `orcoE`, `gorlock`, `hurlock`, `genglock`, `bruto` (`v19.js: sp10`) [D, bestiario §17.1] | Faltan perfiles de especie en `species.js` («hoy solo modela humanos», bestiario §17.2) [D], cuerpos propios y textos con nombre canónico |
| **Kirrik** | **Solo como id** | `trasgo` y `genglock` [D] | Lo mismo que los gharnoideos. 0 apariciones de «kirrik» en el código [V] |
| **Murgal** | **Solo como id** | `mino`/`minotauro` (Nilo) [D] | 0 apariciones de «murgal» en el código [V] |
| **Fauna** | Dispersa | Caballos, dracos, dragones, grifos, perro (`mkDog13`), lobo (`mkWolf15`), saurio (`mkRex`), aves de ambiente en 21 y 21/1 (sonido y vuelo) [V/I] | Hipogrifos, basiliscos, lobos de ceniza, ciervos acorazados, escarabajos y serpientes abisales: nada [V, grep]. No hay fauna ambiental genérica |
| **Flora canónica** | Solo en el 21/1 | `c211/src/c211_flora.js`: tilo de San Bran, sauce de Santa Nerea, pino de Ogmar, brezo lunar, cardo de Corvus, hiedra del Hacedor, junco eirhama, geranio de Santa Alda [V] | El resto de los niveles usa árboles genéricos: `palm` (v15), `trees9`/`grass9` (v17), `trees18` (v38), `palm21` [V] |
| **Aether y aetherita** | Solo en KD | Vetas emisivas azul verdosas en `kd_bestias` y `kd_orun_arq` [V] | No hay prop de aetherita reutilizable fuera de KD [I] |
| **Fe del Hacedor, santos, etnias** | En el cerebro y en textos | `iron-v1-demo/ai/culture/culture.js` [D]; documentos del 21/1 [V] | No hay iconografía (capillas, estandartes) en un kit común [I] |

### 3.2 Propuesta: `AETH_MUNDO`, sistema común de cielo, ciclo y vida

Un módulo único que cada nivel instancia con un manifiesto:

```js
AETH_MUNDO.iniciar({ bioma: 'costa_eirhama', dia: 293, hora: 21.5,
  velocidad: 0 /* 0 = hora congelada (cinemáticas); 1 = tiempo real; 60 = 1 h por minuto */,
  clima: 'aguanieve', fauna: ['gaviota', 'perro'], flora: ['sauce_nerea', 'junco_eirhama'] })
```

1. **Reloj** con `AETH.astronomy`: `dateLabel`, `illumination` y `lunarPhase` ya existen. **S.**
2. **Cielo:**
   - una esfera con degradado en shader (sin texturas);
   - **dos soles** (discos aditivos, Aster rojizo y bajo, Eiren blanco), cada uno con su luz direccional mezclada, o una sola luz con color e intensidad ponderados (más barato en móvil);
   - **dos lunas** con fase real, más estrellas.

   Reemplaza a `nightSky`, `sky9`, `sky10`, `sky12`, `KD.W.sky` y al cielo del 18. **M.**
3. **Luz y niebla derivadas:** la hemisférica, la direccional y el color y alcance de la niebla salen de `illumination()` y del bioma. Hay que conservar el *override* por nivel para la noche dramática del 8 y del 21. **S.**
4. **Clima:** lluvia, nieve y polvo. Hoy están repartidos en `rainUpd11` (v21), `KD.W.weather` y la aguanieve del 17; se unifican en partículas con un presupuesto. **M.**
5. **Fauna ambiental** (sin combate): bandadas, gaviotas, perros, ganado y caballos de tiro, con la IA mínima por grupos de `c211_vida` (estados, comprobación 3 veces por segundo). Más adelante, criaturas canónicas con perfil en `species.js`. **M.**
6. **Flora por bioma:** generalizar `c211_flora` (lotes por sector, colisión solo del tronco) a un catálogo por bioma (costa eirhama, estepa volskaya, alta montaña de Praga, desierto del Nilo, taiga ormi). **M.**
7. **Aire de guerra:** `X21CIELO` parametrizado por facciones (ver §1). **S.**
8. **Razas jugables o enemigas:** cuerpo de `mkSoldier` con **perfil de proporciones** por especie (bharûk: ×1,3 y hombros anchos; kirrik: ×0,8 y brazos largos; murgal: 2,6 a 3,4 m con cabeza bovina) sobre el mismo esqueleto. Así todas las animaciones de §2 sirven. Los ids viejos quedan como alias (bestiario §17.1). **M–L.**

---

## 4. Brecha visual: de «Roblox/Minecraft» a «entre CoD1 y Enlisted»

### 4.1 Diagnóstico

| Área | Hoy | Marca |
|---|---|---|
| Render | `WebGLRenderer({antialias:false})`. No hay `outputEncoding`/sRGB ni `toneMapping`: no aparecen en todo el código | [V] |
| Sombras | **No hay `shadowMap`.** Solo la opción «Sombras de contacto» (`g39sh`, `src/v32.js`) | [V] |
| Materiales | 284 `MeshLambertMaterial`, 184 `MeshBasicMaterial`, 13 Phong y 10 Standard (solo casco y uniforme de Praga en KD), con **colores por vértice** como fuente principal de color | [V] |
| Texturas | 27 `CanvasTexture` procedurales en v15 + `src`, más recetas en `REGISTRY_VGAI`. Hay **2 GLB** en todo el repo: el Nagant y la prueba de Mixamo | [V] |
| Iluminación | Una `HemisphereLight` y una `DirectionalLight` por nivel, más luces puntuales en pool (v16) | [V/D] |
| Niebla | `THREE.Fog` lineal con color y rango por nivel; «niebla PS2» opcional | [V] |
| Postproceso | Un `ShaderMaterial` propio (`pMat`, `original_v15.html:1043`): ondas de calor, aberración cromática, desenfoque, velos de daño, brillo y saturación por CSS `filter`, tramado PS2 | [V] |
| Personajes | Cabeza de **cajas** (`pBox`), manos de caja en los NPC, siluetas de bloque. Solo KD tiene mano con dedos y lofts elípticos | [V] |
| Terreno | Planos con textura procedural y calcomanías instanciadas (v30); relieve en los mapas 17 y 18 | [D/I] |
| Vegetación | Procedural por nivel, sin *billboards* con alfa de calidad | [V/I] |

### 4.2 Lista priorizada (impacto ÷ costo)

| # | Cambio | Impacto | Costo | Nota |
|---|---|---|---|---|
| 1 | **Gestión de color:** `outputEncoding = sRGBEncoding`, `toneMapping = ACESFilmic`, exposición por bioma; corregir colores de vértice (están en sRGB) | Alto | S | Es lo que más «despega» del look de juguete. Hay que reajustar paletas. Probar en Moto G84 |
| 2 | **Sombras reales del sol:** un `DirectionalLight` con `shadowMap` (`PCFSoft`) en cascada barata (1 mapa de 1024 que sigue al jugador, ~40 m), solo para soldados, vehículos y props grandes; contacto como LOD | Muy alto | M | En gama media: 1 mapa, sombras de lejos apagadas |
| 3 | **Niebla exponencial** (`FogExp2`) con color tomado del cielo y bruma de altura en el shader de post | Alto | S | Va con `AETH_MUNDO` |
| 4 | **Postproceso CoD/Enlisted:** viñeta suave, grano fino, curva de color (LUT 16³ en canvas), *bloom* barato (umbral + 2 desenfoques a ¼) sobre el `pMat` existente | Alto | S–M | El pase ya existe: se suma al mismo shader |
| 5 | **Materiales:** pasar soldados, armas y vehículos a `MeshStandardMaterial` con mapa de entorno (cielo procedural vía PMREM, o HDRI de 1k) y mapas de **normal y rugosidad** en tela, metal y madera | Muy alto | M | Lambert queda como LOD y calidad «baja» |
| 6 | **Caras y manos:** una cabeza GLB de 1,5k triángulos con 4 o 5 variantes y textura de 512 px (Meshy, Tripo o MakeHuman CC0), más la mano de `PRAGA_UNIFORME` en todos los rigs | Muy alto | M | Es lo que más delata el estilo Roblox |
| 7 | **Soldados GLB** por facción, con el pipeline de §2.3 y respaldo procedural | Muy alto | L | Hasta 40 en pantalla; el resto, procedural |
| 8 | **Terreno:** mezcla de 3 o 4 texturas PBR por *splat* (pasto, barro, grava, nieve), *detail map* cercano y relieve real en 9, 17, 18 y 19–20 | Alto | M | Texturas de ambientCG o Poly Haven a 512 o 1k |
| 9 | **Vegetación:** pasto en *billboards* instanciados con alfa y viento en el *vertex shader*; árboles GLB con LOD e *impostor* | Medio–alto | M | Integrar con `c211_flora` |
| 10 | **Armas en primera persona:** GLB de época con texturas, como el Nagant (la vía ya está probada en `ifd/nagant_glb.js`) | Alto | M | Conserva las animaciones de VM32 |
| 11 | **Antialias** FXAA en el pase de post, en lugar de supersampling ×1,5 | Medio | S | Más barato en móvil |
| 12 | SSAO (o AO horneada en los colores de vértice, que ya existe como «oclusión falsa» en `kd_bestias`) | Medio | S (horneado) / L (SSAO) | En móvil, solo horneado |

### 4.3 Modelos y texturas que harían falta (no se descargó nada)

**Fuentes gratuitas a evaluar** (la licencia se verifica pieza por pieza):

- **Poly Haven** (CC0): HDRI, texturas PBR, algunos modelos.
- **ambientCG** (CC0): texturas PBR.
- **Quaternius** (CC0): personajes *low-poly* riggeados, animales y vegetación.
- **Kenney** (CC0): props y kits.
- **Sketchfab**: solo modelos con descarga habilitada y **CC-BY** o CC0. Hay que acreditarlos, como ya se hace con el Nagant de TastyTony.
- **Smithsonian 3D** (CC0 en parte): referencia de armas y vehículos reales.
- **MakeHuman** (CC0 en las exportaciones): cabezas y cuerpos base.

**Armas de época, 1909–1922.** Sirven de base para las armas del lore (Ew-R9, vz.19 y demás) y se re-texturizan en el canon:

| Pieza | Equivalente en el juego | Fuente probable |
|---|---|---|
| Mannlicher M1895 / Mauser Gew98 | Fusil de línea (`mkRifle`, Ew-R9) | Sketchfab CC-BY |
| Mosin-Nagant M1891 | Fusil de Volskaya | Sketchfab CC-BY |
| Lee-Enfield SMLE | Base del cargador de 10 de v17 | Sketchfab CC-BY |
| Carabina corta (Kar98a / M1895 Stutzen) | `mkMa1909` | Sketchfab CC-BY |
| MP18 / Bergmann | `mkMP38d` / MP 22 | Sketchfab CC-BY |
| Maxim MG08 / MG08-15 | `mkMG08`, `mkEwMG12` | Sketchfab CC-BY |
| Lewis / Madsen | LMG de BS | Sketchfab CC-BY |
| Luger P08, Mauser C96, Nagant M1895 (ya está) | C10, Lugy, revólver | Sketchfab CC-BY |
| Mauser T-Gewehr 1918 | AT-18 / KbUr-L 22 | Sketchfab CC-BY |
| Stielhandgranate M1917, granada de huevo | Granadas | Sketchfab CC-BY, Kenney |
| Bayoneta S98/05, sable de caballería, pala de zapador | `BAY50`, sable, pala | Sketchfab CC-BY |
| Morteros (Stokes, Minenwerfer leichter) | `mkMortar` | Sketchfab CC-BY |
| Obús de 10,5 o 15 cm y cañón de campaña de 77 mm | Obús y FRUST | Sketchfab CC-BY |

**Vehículos:**

| Pieza | Equivalente en el juego |
|---|---|
| Tanques A7V, Mark IV, Renault FT, Saint-Chamond | Bases de E-3/E-4, Sokol y Vrak |
| Blindados Rolls-Royce, Austin y Ehrhardt | E-1, `mkArmCar9` |
| Camión Büssing o FWD de 1917 | `mkTruck13` |
| Tractor de artillería | F-7 de FRUST |
| Locomotora de vapor con vagones | `mkTrain22` |
| Zeppelin clase R | `mkZep12` |
| Biplanos Fokker D.VII, SPAD, Albatros | `mkPlane12`, V-19 |
| Bote torpedero | Wolfszahn |

Fuente: Sketchfab CC-BY. Kenney o Quaternius, solo para vehículos genéricos.

**Props, de Kenney, Quaternius y Poly Haven:** sacos terreros, alambradas con estacas, erizos checos, cajas de munición de madera, bidones, faroles, carretas, barricadas, postes telegráficos, mobiliario de interior, puertas y ventanas de madera, camilla, teléfono de campaña, radio de chispa, banderas (`PRAGA_UNIFORME.bandera` ya existe).

**Personajes:**

- Base humana riggeada CC0 (Quaternius «Ultimate Modular Men» o MakeHuman) para validar el pipeline.
- Soldados propios generados con Meshy o Tripo en T-pose por facción: Praga, Eisenmark, Volskaya, Veyrn, Argentum.
- Cabezas con 4 o 5 variantes de etnia.
- Caballo riggeado (Quaternius «Animals», CC0) y lobo o perro (Quaternius).
- Dracos, grifos y ghârn: generación propia con Meshy o Tripo (no hay equivalentes de calidad y licencia libre) [I].

**Texturas PBR, de 512 px a 1k, de ambientCG y Poly Haven:** tierra y barro, pasto seco, nieve, grava, adoquín, ladrillo, revoque, madera vieja, chapa oxidada, acero pintado, lona, lana de uniforme (*fieldgrey*), cuero, latón.

**HDRI de Poly Haven, 1k, CC0:** atardecer nublado, mediodía con bruma, noche de luna (para el `envMap` y la referencia de exposición). Las dos lunas y los dos soles se dibujan aparte, en procedural.

**Restricción de distribución [V/D]:** el HTML único no puede leer archivos locales (`file://`). Todo va **embebido en base64**: +33 % de tamaño, sin Draco ni KTX2. Hace falta un **presupuesto de megas por edición** y priorizar las texturas compartidas.

---

## 5. Qué verifiqué y qué inferí

**Verificado leyendo código:**

- La cadena de builds y las bases de cada producto.
- Las guardas `lv11()`/`LAB50`.
- Las funciones citadas: morteros, artillería, VEH32, caballos, dracos, aire, paracaidistas, empujables, puertas, prone y cover, botiquines, AI33, BRAIN50 (`on:true`, dedup), escuadra KD, `cine9`, brújula, claves de guardado, ranuras de armas.
- Los 4 constructores de rig con sus pivotes y las listas de animaciones de `npcAnim11`, KD `PZ`, LOCO50/LOCO2 y `eis_tropas`.
- La astronomía (soles, lunas, 25 h, 410 días) en `iron-v1-demo` y su presencia en los HTML de v52 y Koruna IV.
- La ausencia de shadowMap, toneMapping y sRGB.
- El recuento de materiales y la existencia de 2 GLB.

**Tomado de documentos sin contrastar línea por línea:**

- El estado de la v40 (pendientes, batalla 3D) y de BRAIN50 («borrador sin pruebas»).
- Médico Ritter «en todos los capítulos salvo el convoy».
- Las animaciones de v29 y v37, los sistemas navales del 15 y lo que el 21 reutiliza.

**Inferido (confirmar antes de planificar):**

- Las celdas ◐ y ○ de la matriz fuera de los niveles nombrados.
- Que el 19 reutilice el apoyo de morteros del 17.
- Que KD no tenga ningún guardado persistente.
- La nomenclatura exacta de huesos de Meshy y Tripo.
- La calidad y licencia de cada modelo de Sketchfab sugerido.
- Que la cobertura de la IA (LOCO2) funcione sin ajustes en los niveles del Nilo.
