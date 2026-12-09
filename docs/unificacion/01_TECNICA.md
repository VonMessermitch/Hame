# Aethrion · Unificación · FASE 0 · Informe técnico

Fecha del relevamiento: 2026-12-09. Alcance: solo lectura del juego (no se tocó código, HTML ni se hicieron commits).
Única salida: este archivo.

**Convención de honestidad.** Cada afirmación lleva una marca:

- **[V]** verificado leyendo código/archivos o corriendo un análisis estático (acorn) sobre los HTML y las fuentes.
- **[I]** inferido (por tamaños, fechas, nombres o por la forma del código). Hay que confirmarlo antes de apostar trabajo.
- **[N]** no verificado / no se puede verificar en este sandbox (por ejemplo FPS en el Moto G84: no hay GPU ni dispositivo).

Lo que **no** se hizo: no se reconstruyó ninguna cadena (los build scripts sobrescriben los HTML del repo), no se jugó ningún
nivel, no se midió rendimiento. Lo que sí se corrió: `node vGAI/tests/vgai_unit.test.mjs` (14/14), `node vGAI/tests/run_legacy_tests.cjs`
(v40 24/24, Iron 20/20) e `iron-v1-demo/tests/engine_tests.js` directo (20/20) [V].

---

## 0. Resumen ejecutivo (lo más importante)

1. **Todo el juego es, en el fondo, un solo motor**: `original_v15.html` (v15) + módulos añadidos por capas hasta la v52. Hay **una sola
   cadena de herencia**, no seis motores distintos: v15 → v16…v39 (`src/`) → v40/v41 (cerebro + modelos) → V.GAI.1.0 (niveles 19–21,
   puertas, audio, IA táctica) → v50 (Battlefield, Eisenmark, editor, lab) → v51 (menú XXI) → v52 (IA/cielo/voces XXI). Los "builds" nuevos
   (XXI, Capítulo 21-1, Koruna IV, Black Sky, VC, Iron Front) son **la misma base con otro menú y otros módulos al final** [V].
2. **El motor base es un único `<script>` clásico con 3057 globales** (`const`/`let`/`function` de nivel superior) y estado global
   (`level`, `P`, `scene`, `enemies`, `obstB`, `G`…) [V]. Todo lo que se agregó después vive en IIFEs, así que **no hay choques de
   `const`/`let` entre módulos** (0 redeclaraciones léxicas en las 11 builds analizadas) [V]. Los choques reales son de **monkey-patch**: la
   función `update()` está envuelta por **21 módulos**, `interact` por 9, `fire` por 9, `kill`/`end` por 6 [V, conteo estático].
3. **Los "niveles" no están registrados en ningún sitio central**: cada módulo agrega a mano su `<option>` en `#lvsel` y su botón en `#cmList`,
   y las builds temáticas **ocultan el resto con CSS + `setInterval`** [V]. Eso es lo primero que hay que reemplazar.
4. **Hay dos builds probablemente desactualizadas** respecto de sus fuentes (Black Sky y VC), por fechas de archivo [I]. Y hay **8 pares de
   HTML duplicados byte a byte** entre la raíz y subcarpetas [V].
5. **El editor ya existe** (`EDIT50`, `PIEZAS50`, `LAB50` en `v50/src/`): editor cenital con piezas, undo/redo, guardado en ranuras y JSON.
   **No existe** ningún "cerebro autónomo" como editor ni "modo constructor" con ese nombre: el "cerebro" del repo es el motor cognitivo de NPC
   (Aethrion/Iron) [V]. El editor actual solo coloca piezas sobre 3 bases de terreno; no tiene triggers, objetivos, consola ni API para agentes.
6. **Recomendación central**: *núcleo común + módulos por modo*, pero con **una recarga de página por modo** (clave `sessionStorage`/hash,
   mecanismo que el editor y el XXI ya usan) en vez de intentar limpiar el estado global en caliente. Un launcher chico (menú principal) y, por
   modo, un `mode_*.js`. En el APK, los archivos van sueltos en `assets/` (no base64 dentro de un HTML de 16 MB).
7. **Online 4 jugadores**: hoy no hay ni una línea de red. Black Sky separó una "autoridad" de funciones puras (`bs_auth.js`) pensando en eso,
   pero el resto del motor es estado global monojugador [V]. Es un proyecto aparte, y conviene solo para Battlefield/Black Sky, no para la campaña.

---

## 1. Inventario de builds y HTML

### 1.1 Cadena de herencia (verificada leyendo los 8 build scripts)

```
original_v15.html ──src/build.py──► v39 (v16…v38 inyectados + Three.js r128 embebido; ~4,4 MB)
   └─ v40/tools/build_v40.py ──► v40 / v41 (+cerebro Aethrion, voces VOZ40, modelos_v40, GLTFLoader)
        └─ vGAI/tools/build_vgai.py ──► V.GAI.1.0  (14 módulos vGAI/src: niveles 19, 20 y XXI incluidos)
             ├─ vGAI/tools/build_varesk_demo.py ──► Las_Dos_Lunas_Varesk_Demo / _v9.1 (solo menú filtrado del XXI)
             └─ v50/tools/build_v50.py ──► v50  (+28 módulos v50/src + ~7,4 MB de voces base64)
                  └─ v51/tools/build_v51.py ──► v51 (+menú del XXI)
                       └─ v52/tools/build_v52.py ──► v52 (+voces x21, x21_ia, x21_cielo)
                            └─ ifd/tools/build_ifd.py [--lite] ──► Iron_Front_Demo(_lite)  (+Nagant GLB, menú solo Battlefield)

 Builds "temáticos" que NO parten de v52 sino de V.GAI + módulos v50 (importan `b50` de build_v50.py):
   v51/tools/build_xxi.py ──► Aethrion_XXI_Las_Dos_Lunas   (v50 + menú v51 + voces/IA/cielo x21 + MENU filtrado)
        ├─ c211/tools/build_c211.py ──► Aethrion_Capitulo_21-1  (XXI + 6 módulos c211 + Nagant GLB)
        └─ bs/tools/build_bs.py (reusa su lógica y su MENU) ──► Aethrion_Black_Sky (XXI + 5 módulos bs)
   kd/tools/build_kd.py ──► Aethrion_Koruna_IV   (v50 + menú v51 "solo scroll táctil" + 11 módulos kd; SIN voces/IA/cielo del XXI)
   vc/tools/build_vc.py ──► Aethrion_VC_1.0_Campamento_Battlefield  (v50 sin voces de Veyrn, voces Eisenmark recomprimidas con ffmpeg)
 Aparte: iron-v1-demo/tools/bundle_iron.py ──► Iron_V1_Demo.html (motor cognitivo solo, sin FPS)
```

Detalles que importan: **ninguna cadena regenera su base** (cada una lee el HTML ya generado de la etapa anterior). Un cambio en `src/`
solo llega a Koruna si se reconstruye v39 → v41 → V.GAI → build_kd, en ese orden (ya lo advierte el README §2) [V].

### 1.2 Tabla de HTML

Tamaño = tamaño en disco. "Estado" es mi juicio; los criterios están en la nota al pie.

| HTML | MB | Base | Qué contiene | Módulos propios | Estado |
|---|---:|---|---|---|---|
| `original_v15.html` | 0,3 | — | Juego original (niveles 1–8, Three.js por CDN) | — | Histórico (fuente de la cadena) |
| `Sombras…_v16…v38.html` | 0,4–4,0 | cadena | Una versión por paso de la historia | `src/vNN*.js` | **Obsoleto** (README: "no se modifican") |
| `Sombras…_v39.html` | 4,4 | v15 + `src/` | Niveles 1–18 (+campamento 11 interno), Three.js embebido, gráficos avanzados | `src/v16…v38_*` | Vigente **como base** (se reconstruye con `src/build.py`) |
| `Sombras…_v40.html` (+copia en `v40/`) | 5,2 | v39 | + cerebro Aethrion por soldado, panel K, voces Kokoro, GLB con respaldo | `v40/src/{aethrion_v40,aethrion_soldiers,assets_glb}.js` | Intermedio de la cadena |
| `Sombras…_v41.html` (+`v41/`) | 5,2 | v40 | + modelos detallados (MG 08, correas, props) | `modelos_v40.js` | Base real de V.GAI |
| **`…V.GAI.1.0.html`** (+copia en `V.GAI.1.0/`) | 5,7 | v41 | Niveles 1–20 + **XXI** (código incluido), puertas 3D, IA táctica, audio contextual, AT-18; es lo que sirve `server.js` | 14 módulos `vGAI/src` (el XXI solo es 320 KB) | **Vigente** (base de todo lo posterior) |
| `Las_Dos_Lunas_Varesk_Demo.html` / `_v9.1.html` (+`varesk_demo/`, `varesk_v91/`) | 5,6 | V.GAI | Menú reducido al XXI; mismo motor completo | solo HTML/JS de menú | **Redundante** con `Aethrion_XXI_…` (misma misión; la v9.1 y la Demo son casi iguales, md5 distinto, mismo tamaño) |
| `…_v50.html` | 12,2 | V.GAI | + Battlefield/Conquista, Campamento Eisenmark ampliado, doble cerebro unificado, editor, lab, carabina, caballos, blindados E-1…E-4, ~7,4 MB de voces | 28 módulos `v50/src` | Intermedio; **superado por v52** |
| `…_v51.html` | 12,4 | v50 | + botón del XXI en el menú | `varesk_menu_v51.js` | Intermedio |
| **`…_v52.html`** | 15,5 | v51 | **El "todo en uno" más completo hoy**: niveles 1–21, Battlefield, editor, lab, XXI rediseñado con voces/IA/cielo. **No** trae Koruna IV, Black Sky ni Cap. 21-1 | `v52/src/x21_*` + `v52/data` | **Vigente** (candidato a base del núcleo) |
| `Aethrion_XXI_Las_Dos_Lunas.html` | 8,2 | V.GAI + v50 + v52 | Solo el XXI jugable; menú filtrado por CSS | `build_xxi.py` | Vigente (build de entrega del XXI) |
| `Aethrion_Capitulo_21-1.html` | 9,2 | build XXI | XXI + "Varesk sitiada": ciudad sitiada, vida civil, sonido por zonas, documentos, flora, eventos de fase II, Nagant GLB | `c211/src/*` (212 KB) | **Vigente** (más nuevo, 2026-12-09) |
| `Aethrion_Koruna_IV.html` | 7,6 | V.GAI + v50 | **Nivel 22**: incursión/extracción en las cavernas del Reino de Orun; 3 finales, cuaderno, ruido (sigilo), escuadra, criaturas, botín, casco vz.20, uniformes Praga | `kd/src/*` (640 KB) | **Vigente** (más nuevo, 2026-12-09 19:42; es el que hoy empaqueta el APK) |
| `Aethrion_Black_Sky.html` | 8,3 | build XXI | Battle royale todos contra todos (1–30 bots) sobre el mapa de Varesk, inserción desde zepelín, botín, contador de vivos | `bs/src/*` (132 KB) | Vigente en concepto, **probablemente desactualizado** (ver §5) |
| `Aethrion_VC_1.0_Campamento_Battlefield.html` | 8,3 | v50 | Campamento Tokovsky + Modo Battlefield | `vc/src/vc_menu.js` | **Probablemente desactualizado** (compilado el 30-11, antes de los cambios de v50 del 5-12) [I] |
| `Iron_Front_Demo.html` / `_lite.html` | 16,3 / 8,0 | v52 | Demo de armas (revólver Nagant GLB) + Battlefield | `ifd/src/*` | Demo; el "lite" vacía las voces |
| `Iron_V1_Demo.html` (+`iron-v1-demo/`) | 0,9 | — | Motor cognitivo universal (28 habitantes en Borgñon) | `iron-v1-demo/ai/**` | Independiente; su motor ya está **embebido** en v40+ (bloques `ai/…` dentro del HTML) [V] |

Notas al pie:
- *Vigente/obsoleto* = lo que el README declara + si la fecha del HTML es posterior a la de sus fuentes (`stat`). Las fechas de un checkout
  de git pueden no reflejar la autoría real [I].
- Duplicados byte a byte (md5, [V]): `v40.html`↔`v40/…`, `V.GAI.1.0.html`↔`V.GAI.1.0/…`, `Varesk_Demo`↔`varesk_demo/…`,
  `Varesk_v9.1`↔`varesk_v91/…`. En total hay 47 `.html` versionados en git; el repo versionado pesa ~417 MB de contenido (30 MB empaquetado).
- `.claude/worktrees/` (≈1,6 GB en disco) está excluido de git (`.git/info/exclude`) pero ensucia el árbol de trabajo [V].

### 1.3 Contenido de juego por nivel (id interno → nombre)

Numeración **interna** (la del código). La numeración romana de los títulos no coincide (se salta el XVI) [V].

| id | Contenido | Origen de mundo | Dónde vive |
|---|---|---|---|
| 1–8 | Campaña del Nilo 1909 | WC local / 2000… | `original_v15` |
| 9, 10 | Tres Coronas · Incendio de Alejandría | — | `src/v17`, `v19` |
| 11 | Campamento Tokovsky (tutorial, con 9 ejercicios); en v50 se amplía con Eisenmark | — | `src/v21`, `v22`, `v50/src/eis_*` |
| 12–16 | Cielo de Acero · Los que quedaron atrás · Último Bastión · Fiordo · Nachtfall | `X13=40000`, `X14=56000`, `X15=88000`, `X16=120000` | `src/v23…v31_*` |
| 17, 18 | Golfo de Hierro · Martillo de Nieve | `X17=160000`, `X18=200000` | `src/v32_*`, `v38_*` |
| 19, 20 | Rompeolas · Bastión de Hierro (bando Veyrn, mapas de 17 y 18 reutilizados) | idem 17/18 | `vGAI/src/missions_veyrn`, `v50/src/veyrn_v50` |
| 21 | Las Dos Lunas (Varesk) | `X21=240000` | `vGAI/src/varesk_two_moons_vgai.js` + `v52/src/x21_*` |
| 21 (variante) | Capítulo 21-1 Varesk sitiada (mismo mapa, otra capa) | idem | `c211/src` |
| 22 | Koruna IV · El Reino bajo la Corona | propio de `KD.SECT` (sectores A–G) | `kd/src` |
| modo | Battlefield/Conquista (mapas 17 y 18 sin misión) | idem | `v50/src/conquista_v50.js`, `bfhud_v50`, `vGAI/src/battlefield_vgai.js` |
| modo | Black Sky (mapa XXI sin misión, `VARESK21.start({mode:'bs'})`) | idem | `bs/src` |

---

## 2. Mapa del motor

### 2.1 Forma del motor [V]

- Un `<script>` clásico de ~3,9 MB con **3057 declaraciones globales de nivel superior**. Dentro, 4 funciones están **declaradas dos veces**
  en el mismo script (`mkVeh`, `addRiders`, `botsUpd`, `upd12`): gana la última, y es herencia de la v15 [V].
- Three.js r128 embebido (`T` = `THREE`); `renderer = new T.WebGLRenderer({antialias:false, powerPreference:'high-performance'})`,
  render a un `RenderTarget` y una pasada de post-proceso con `ShaderMaterial` (`pMat`: hurt/aberración/velo/blur) [V].
  Tope de `devicePixelRatio` de 1,25 en la v15 original [V]; los presets posteriores de calidad están en `src/v32.js` [V].
- Bucle único `(function loop(){requestAnimationFrame(loop); … if(playing) update(dt) …; draw()})()`; **`update(dt)` es la función central** y todos
  los modos se enganchan envolviéndola [V].
- Estado global crítico: `level`, `P` (jugador: `P.g` = grupo Three, `P.hp`, `P.weapons`), `scene`, `enemies`, `corpses`, `bullets`, `obst`/`obstB`
  (colisiones), `covers`, `G` (opciones gráficas: `q res part detail fov sens vol fog bright sat shk fx fps music`, persistidas en
  `localStorage.nilo_gfx`), `WC` (centro de mundo del nivel) [V].
- Cada nivel es `startLevelNN()`: reconstruye el escenario y **limpia a mano** `enemies`, `corpses`, `bullets`… (ver `startLevel2` en
  `original_v15.html`). No hay `dispose` general del nivel anterior: de ahí que el editor y el XXI recarguen la página [V, el editor; I, la causa].
- Nivel = **posición en un mundo único** con desplazamientos (`X13…X21`, hasta 240000 m). El propio XXI documenta un problema de
  precisión float32 con las UV a esa distancia y lo sortea con origen local [V, comentario en `varesk_two_moons_vgai.js:3273`].
- Todos los niveles comparten **un solo mundo de coordenadas**, por eso cada módulo de nivel nuevo exige un `X` nuevo (XXI → 240000; Koruna usa su
  propia tabla de sectores `KD.SECT`) [V].

### 2.2 Globales clave (los que un núcleo unificado tiene que respetar)

| Global | Qué es | Dónde se define | Quién lo usa o envuelve |
|---|---|---|---|
| `T`, `scene`, `rend`, `cam` | Three, escena, renderer, cámara | base (línea ~114 del HTML v52) | todos |
| `G` | opciones gráficas/juego | base; presets en `src/v32.js` (`PRE.ultrabaja…extrema`) | v32, perf_vgai, nada para móvil Moto-específico [V] |
| `G.detail` (0/1/2) | nivel de detalle de modelos/decoración | base, 59 referencias en v52 | `mkSoldier` (`det=G.detail>0`), `deco31_*`, kits de nivel |
| `P` | jugador (`P.g`, `hp`, `weapons`, `cur`…) | base (`const P={g:human(...)…}`) | prácticamente todo; los módulos usan `P.g.position` como "el jugador" |
| `human(coat,pants,hat,skin)` | rig procedural básico (articulaciones `hd ch b l1 l2 k1 k2 aR aL eR eL`) | base | `mkSoldier`, `npc11`, `volsk32`, `veyrn32`, `LOCO50`, `LOCO2` |
| `mkSoldier(o)` | soldado de infantería con equipo | base (v15), 46 usos | `gear20`, `gear_v50`, `aethrion_soldiers`, `kd_uniforme`, `kd_escuadra` |
| `gear20(g,o)` / `gear20off` | equipo (correaje, cartucheras) pegado al rig; guarda `userData.g20` | v20 (`src/v20.js`) | `eis_tropas_v50`, `gear_v50`, `kd_*` |
| `mkGun(kind)` + `WGC` | arma en mano (cache por tipo) | base | `weapons_vgai`, `mg08_v50`, `ma1909_v50`, `kd_*` |
| `startLevelNN()` | arranque de nivel | cada módulo | `battlefield_vgai` y `veyrn_v50` los envuelven (startLevel17/18/19/20) |
| `AI33`, `findCover`, `shootSol`, `thinkE33`, `orderLt` | IA de combate (v33) | `src/v33_ai.js`, `v33_ally.js` | `ai_tactical_vgai`, `brain_v50`, `rifleman_v50`, `x21_ia_v52` |
| `VEH32`, `vehSpawn32`, `tank32`, `vhTpl*32` | vehículos por clases | `src/v32_veh.js`, `v37_veh.js`, `v38_lib.js` | `vehicles_at_vgai`, `eis_blindados_v50`, `vehfix_v50` |
| `VM32`, `vmKey32`, `vmPose32` | primera persona (manos, cerrojo) | `src/v32_vm.js` | `weapons_vgai`, `eis_herr_v50`, `mg08_v50` |
| `AIR38`, `airSpawn38` | aviación y criaturas | `src/v38_air.js` | `x21_cielo_v52`, XXI |
| `snd`, `weaponSfx`, `AMB35`, `VOZ40`, `talk`, `say` | audio sintético, ambiente, voces | `src/v34/35/36`, `v40`, `tools/voz/voz40.js` | `audio_vgai` (`window.AUDIO_VGAI`), `dialog_v50` (`DLG50`) |
| `AETH` | namespace del cerebro cognitivo + extensión vGAI | `v40/src` + `vGAI/src/*` | `brain_v50` |
| `DOORS_VGAI`, `obstB`, `NV.sig` | puertas con colisión por bisagra | `vGAI/src/doors_vgai.js` | `doors_all_v50`, `fixtex_v50`, `c211_ciudad` |
| Espacios de nombre de módulos | `LOCO50 BAY50 DLG50 COMBAT50 CQ50 EIS50 LAB50 PIEZAS50 EDIT50 VARESK21 X21CIELO KD C211 BSM BSAUTH BSLOOT BSBOT BSZEP` | cada módulo | solo se pisan si dos módulos usan el mismo (no se detectó) |

### 2.3 Versiones de cada sistema y dónde divergen

| Sistema | Capas (de más vieja a más nueva) | Qué conviven | Choque / riesgo [V salvo marca] |
|---|---|---|---|
| **IA de combate** | v16 teniente/antiatasco (`unstk`) → `v33_ai` (percepción, LKP, coberturas) → `v33_ally` → v40 cerebro Aethrion por soldado → `ai_tactical_vgai` (cono, rumor, fuego amigo, colisión global) → `brain_v50` (**une** AI33 + Aethrion + táctica) → `rifleman_v50` → `x21_ia_v52` (envuelve `update`, `melee`, `shootSol`, `fire30`, `AI33.assign`, `VEH32.*` solo para el XXI) | 5 capas en cadena | `findCover` y `shootSol` están reasignados por 2 y 5 módulos. `brain_v50` está documentado como "borrador sin pruebas propias" en su README [V]. Cada build temática hereda un subconjunto distinto de estas capas |
| **HUD / controles** | v37_hud (dos pulgares) → `hud_compass_vgai` (brújula/minimapa 1–20) → `eis_hud_v50` (placeBar, Android) → `bfhud_v50` (despliegue estilo BF1) → `kd_*` (cuaderno, botones propios) → `bs_match` (HUD propio) | 5 HUDs sin un contenedor común | Solapes ya vistos (`#bap18` vs `#mm27`, arreglado con CSS en vGAI). Cada módulo crea sus `div` con `position:fixed` y `z-index` ad hoc (p. ej. `#bsPrep` 10050, `#kdNb`) → riesgo de orden de capas |
| **Audio** | `snd()` sintético (v15) → v34/35/36 muestras + `*_snd_data.js` (1,65 MB) → v40 voces Kokoro (`VOZ40`) → `audio_vgai` (manifest HTTP: **53 clips en `assets/audio/processed`**) → `dialog_v50` (cola única `DLG50`) → `c211_sonido`, `x21_ia_v52` (audio de XXI) | 4 fuentes de sonido | Mezcla de **muestras incrustadas en base64 en el JS** (voces `window.EISBANK50`, etc.) y **muestras por `fetch`**. `weaponSfx`, `hitP`, `kill`, `expSnd` los envuelve `audio_vgai`. Bus maestro `AB()`/`SFXV` introducido por parche en `build.py` |
| **Armas** | `mkGun`/`WGC` (v15) → `gear20` (v20) → v32_vm (primera persona) → `weapons_vgai` (MG08 propio, AT-18; 11 reasignaciones) → `mg08_v50` → `rifleman_v50` → `ma1909_v50` (carabina) → `eis_herr_v50` (pala, saco, prismáticos) → `gear_v50` → `piezas_v50` → `kd_uniforme`/`kd_modelos` | `mkMG08` definido **dos veces** (`weapons_vgai`, `mg08_v50`) | `fire` envuelto por 9 módulos; `swap` por 5; `reload` por 3 (`eis_herr`, `mg08`, `kd_criaturas`) |
| **Vehículos** | `mkVeh` (dup) → `VEH32` (v32) → `v37_veh` (FRUST/tow) → `v38_lib` → `vehicles_at_vgai` → `vehfix_v50` → `eis_blindados_v50` (E-1…E-4) → XXI propio | Tanques Sokol/Vrak/Eisenmark | `vehSpawn32`, `vhTpl*32` envueltos por 2 módulos cada uno |
| **Puertas** | puertas pintadas/`door17`/`door18` (v32/v38) → `doors_vgai` (3 familias, `sampleDoorY`, colisión por bisagra) → `doors_all_v50` (todos los edificios 1–20) → `fixtex_v50` (marco) → `c211_ciudad` | 4 capas | `interact` envuelto por 9 módulos; README v50 marca `doors_all_v50` como "Borrador sin pruebas propias" |
| **Física / colisión** | `obst`/`obstB`/`covers` (v15) → colisión global `solveSoldierCollisions` (`ai_tactical`) → `combat_v50` (balas no atraviesan muros) | Sin motor físico real; colisiones AABB y círculos | `nz` reasignada por `core_vgai`; `NV.sig` invalida el cache de navegación |
| **Animación** | `animE`/`npcAnim11` (v15) → `anim_v50` (`LOCO50` + `BAY50`) → `loco2_v50` (pierna completa) | 3 capas | `animE` envuelta por 4 módulos, `npcAnim11` por 4 |
| **Modelos 3D** | procedurales por kit → `registry_vgai` (catálogo + texturas cacheadas) → GLB opcional (`assets_glb.js`, `vendor/GLTFLoader`) → Nagant GLB (ifd/c211) | GLB solo como reemplazo opcional | Los GLB van **base64 dentro del HTML**: no escala |
| **Cielo/clima** | `nightSky`/`NIGHT` (v16) → `v32_env`/`v38_env` (niebla por nivel; solo `level===17/18`) → `perf_vgai` → `x21_cielo` | Condicional por `level===N` | `v32_env`/`v38_env` necesitan que alguien replique el caso para cada nivel nuevo (ya se hizo a mano para 19/20; Koruna lo resuelve en `kd_mundo`) |
| **Menú / registro de niveles** | `#menu` v38 (`#cod`, `#cmList`) → `registry_vgai` (solo modelos/texturas, **no** niveles) → `veyrn_v50`/`varesk_menu_v51`/`menu_bf_v50`/`vc_menu`/`kd` MENU/`bs_match` | N menús parchados | Cada build filtra con CSS `:not([data-xxx])` y `setInterval` hasta 120×250 ms; frágil y no extensible |

### 2.4 Cadena de `update()` y monkey-patches (análisis estático, [V])

Funciones **base** (declaradas en la v41) que algún módulo vuelve a asignar (`window.f = …` o `f = function…`): **101** distintas.
Las más envueltas, sumando todos los módulos del repo:

| Función | Módulos que la envuelven |
|---|---:|
| `update` | **21** (`doors_vgai`, `missions_veyrn`, `perf_vgai`, `varesk_two_moons`, `weapons_vgai`, `anim`, `brain`, `combat`, `conquista`, `editor`, `eis_herr`, `lab`, `loco2`, `ma1909`, `mg08`, `piezas`, `rifleman`, `v50`, `vehfix`, `x21_ia`, `kd_mision`) |
| `interact`, `fire` | 9 cada una |
| `kill`, `end` | 6 cada una |
| `shootSol`, `hitP`, `swap` | 5 cada una |
| `animE`, `npcAnim11` | 4 cada una |

Lectura: cada cuadro cruza una cadena de hasta ~21 envoltorios aunque el modo activo no los necesite. Algunos guardan por nivel (`kd_mision`: `if (level === 22 && M.running)`) [V];
la mayoría probablemente también, pero no lo verifiqué módulo por módulo [I]. Esto es **el** costo oculto de rendimiento y la **fuente
número uno de interferencia entre modos** (p. ej. Black Sky engancha `update, fire, swap, jump, interact, swordAtk/bayAtk, boom, end, toggleMG` solo si `BSM.on` [V]).

### 2.5 Duplicados y choques de nombres

- **Duplicados en el mismo script base**: `mkVeh`, `addRiders`, `botsUpd`, `upd12` (gana el último) [V].
- **Choques `const`/`let` entre `<script>` distintos**: **ninguno** en v39, v41, V.GAI, v50, v52 ni en las 7 builds temáticas [V].
  Los módulos nuevos son IIFE, y los 3057 globales viven en un solo bloque.
- **Re-definición de funciones públicas por módulos hermanos**: `mkMG08` (weapons_vgai + mg08_v50); `startLevel17/18` (battlefield_vgai + veyrn_v50 + conquista);
  `end`, `kill`, `respawnP`, `surf35`, `floorAt` entre varios niveles (XIX/XX/XXI/KD). Quien carga último gana.
- **Un módulo, un nivel, un `level===N`**: el diseño depende de comparar `level` con constantes; sumar modos nuevos exige más ids y más guardas.
- **Código del XXI (320 KB) viaja dentro de todas las builds** que parten de V.GAI, incluida Koruna; por diseño no se llama sin `startLevel21` [V, comentario del build].

### 2.6 Guardado actual (para unificar)

`localStorage` con **claves por nivel** y sin esquema [V]: `nilo_gfx`, `nilo_high`, `nilo_touch37`, `ps2fog20`, `aimode20`, `aethrion_v40`,
`sel11…sel21`, `eis50sel`, `eis50_vet`, `cq50`, `ed50` (+auto/slots), y pares `<nivel><N>` / `<nivel><N>cp` (progreso + checkpoint):
`golfo32`, `fiordo28`, `quedaron25`, `nachtfall30`, `martillo38`, `cielo23`, `bastion26`, `rompeolas_vgai`, `bastion_vgai`, `doslunas21`, `tokovsky21`,
`c211mem`, `c211docs`. Los checkpoints del XXI también usan `sessionStorage` [V]. Koruna usa su propio estado (`KD.M.cp`) [V parcial].

---

## 3. Propuesta de arquitectura unificada

### 3.1 Principios

1. **No se tira nada**: la base v15→V.GAI→v50 se conserva como núcleo (`core`). Cualquier reescritura de los 3057 globales es un riesgo
   sin retorno para el objetivo (jugar y publicar).
2. **Un modo = una recarga**. El menú principal escribe `{mode, level, checkpoint}` en `sessionStorage` y hace `location.reload()` (o navega a
   `game.html?mode=…`). Así cada modo parte de heap, `scene` y globales limpios, se evita el "limpiar a mano" que hoy tienen todos los
   `startLevelNN`, y se **cargan solo los módulos del modo** (menos memoria y menos envoltorios de `update`). Precedente verificado: `ED.salir`
   (`location.reload()`) y `sessionStorage.ed50`.
3. **Los módulos se registran, no parchean el menú**. Un `MODES.register({...})` reemplaza los `<option>`, los `setInterval` y el CSS de filtrado.
4. **Los archivos van sueltos** (no un HTML de 16 MB con base64). En la WebView ya existe `https://appassets.androidplatform.net/assets/`.

### 3.2 Estructura propuesta de carpetas

```
unificado/                       (nuevo; no reemplaza nada)
  index.html                     launcher: menú principal, opciones, guardado, selección de modo (~100 KB, sin Three)
  game.html                      cáscara del juego: carga core + el/los modos pedidos
  core/
    three.r128.min.js, GLTFLoader.r128.js     (vendor, ya existe)
    engine.js                    = base v15→v41 + vGAI (menos el XXI) + v50 comunes   (salida de la cadena actual, sin voces)
    engine_ai.js                 AI33 + Aethrion + brain_v50 + rifleman + tactical     (separable)
    modes_registry.js            MODES / LEVELS / SAVE / CORE_API (nuevo, chico)
  modes/
    campania.js                  niveles 1–20 (ya están en el engine; el modo solo fija menú + guardado)
    xxi.js                       varesk_two_moons_vgai + x21_*                         (≈0,4 MB)
    c211.js                      c211/src/*                                            (≈0,2 MB)
    koruna.js                    kd/src/*                                              (≈0,64 MB)
    battlefield.js               conquista_v50 + bfhud_v50 + battlefield_vgai + menu_bf
    blacksky.js                  bs/src/*  (depende de xxi.js para el mapa)
    editor.js                    editor_v50 + piezas_v50 + lab_v50                     (solo PC)
  data/ voz/ audio/ models/      mp3/ogg/glb sueltos con manifest JSON
```

### 3.3 Contratos mínimos del núcleo (lo que habría que **agregar**, no reescribir)

| Contrato | Qué es | Reemplaza |
|---|---|---|
| `MODES.register({id, nombre, requiere:[…], levels:[…], boot(cfg), teardown?, menuEntry})` | Registro de modos y niveles con metadatos (id interno, título, origen X, tipo de misión, thumbnail) | los `<option>` en `#lvsel`, `varesk_menu_v51`, `menu_bf_v50`, `vc_menu`, los MENU de las builds, el CSS `:not([data-…])` |
| `CORE.hooks.on('update'\|'fire'\|'kill'\|'end'\|'interact', fn, {order, when:()=>mode.active})` | **Bus de eventos con orden y guarda**; un único envoltorio de `update` que despacha | los 21 envoltorios de `update` (migración gradual: se agrega el bus y cada módulo se mueve cuando se toca) |
| `SAVE.get/set(ns, key)` con `ns` por modo y un solo `localStorage['aethrion_save_v1']` (JSON con versión) | Guardado unificado con migración de las claves viejas (§2.6) | ~30 claves sueltas |
| `ASSETS.url(id)` / `ASSETS.audio(id)` | Resolver archivo suelto; si no existe, cae al base64 incrustado | `fetch('assets/…')` ad hoc y `window.*BANK*` |
| `HUD.layer(id, zIndex)` | Contenedor ordenado para los `div` de HUD | los `position:fixed` ad hoc |
| `PERF.profile` (`movil` / `pc`) | Presets de `G` por dispositivo (resolución, `detail`, partículas, sombras) y límites de entidades | `G.q`, `perf_vgai` aislado |

### 3.4 Cómo reutilizar las cadenas de build actuales

- **Se reaprovecha la cadena existente tal cual** para producir las piezas, y se agrega un último paso `unificado/tools/build_unificado.py`:
  1. `src/build.py` → v39; `build_v40.py` → v41; `build_vgai.py` → V.GAI; (hoy todos escriben HTML completos).
  2. **Nuevo**: un extractor de "capas" de ese HTML final: parte el HTML en bloques `<script>` (ya vienen etiquetados con `/* ==== v50/src/x.js ==== */`
     y `data-vgai-module`), y escribe `core/engine.js` + `modes/*.js` sin duplicar el texto. Alternativa más limpia: que cada `build_*.py` importe una
     función común `concat(modules)` en lugar de repetir el mismo bloque de ~12 líneas 7 veces [V: el código está literalmente copiado en build_xxi, build_kd, build_bs, build_vc, build_c211…].
  3. Voces base64: extraerlas a `voz/*.mp3` con un script (los bancos tienen la forma `"clave":"base64…"` [V], y `vc/tools/build_vc.py`
     ya contiene una regex y recodificación a mp3 mono 32 kbps) y dejar en el JS solo `ASSETS.audio('clave')`.
- **No hay que borrar `build_xxi`, `build_kd`, etc.** durante la migración: siguen sirviendo como "regresión de referencia" (cada modo debe
  dar el mismo comportamiento en el unificado que en su HTML actual).
- Orden fijo de capas (para evitar el problema de "hay que reconstruir en orden"): una **sola** lista `LAYERS = [v39, v40, vgai, v50, v51, v52, modo…]` y un
  `make all` que reconstruye lo que cambió por hash.

### 3.5 Orden de integración propuesto, por riesgo (menor a mayor)

| Fase | Qué | Riesgo | Por qué en ese orden |
|---|---|---|---|
| 0 | Este informe + **fijar base vigente** (v52 como motor; reconstruir BS y VC) + congelar duplicados | Bajo | Sin base estable no hay nada que unificar |
| 1 | Launcher `index.html` + `MODES.register` + `SAVE` unificado (con migración) + todavía **un HTML por modo** | Bajo | No toca gameplay; ya da "un solo juego" visible |
| 2 | Extraer voces/GLB a archivos sueltos y cargarlas por `ASSETS` (con respaldo base64 en PC) | Medio-bajo | Reduce 16 MB de parse inicial; verificable por regresión de audio |
| 3 | Partir el HTML en `core/engine.js` + `modes/*.js`, un modo por recarga. Primero **campaña** (1–20) y **XXI**, que comparten el 100 % del núcleo | Medio | Es el cambio estructural grande, con la red de seguridad de la fase 1 |
| 4 | Sumar **Battlefield** y **editor** (ya son módulos v50 autocontenidos, API `CQ50`/`EDIT50`) | Medio | Dependen del núcleo pero tocan poco |
| 5 | Sumar **Koruna IV** y **Cap. 21-1** (módulos aislados; hoy son los más "limpios": no tienen voces/IA del XXI) | Medio | Koruna ya funciona sin código XXI; hay que comprobar qué `update` envolvente de v50 le molesta |
| 6 | Sumar **Black Sky** (depende del mapa XXI y de `VARESK21.start({mode:'bs'})`) | Medio-alto | Estado muy acoplado al XXI y build desactualizado |
| 7 | Bus `CORE.hooks` y migración gradual de los 21 envoltorios de `update` | Alto | Toca el centro de todos los niveles; hacerlo con la regresión completa |
| 8 | Rendimiento en dispositivo (Moto G84), LOD de soldados, instancing, modo Enlisted (decenas de soldados) | Alto, medible | Hay que medir en el aparato; hoy **no hay ninguna medición real de FPS en móvil** [V: `TEST_RESULTS.md` §4] |
| 9 | Online 4 jugadores (Battlefield/Black Sky) | Muy alto | Exige servidor autoritativo; `bs_auth.js` es un punto de partida (funciones puras), el resto es estado global monojugador |

### 3.6 Empaquetado en el APK (estado actual y qué falta)

**Hoy [V]**: `apk/` es un proyecto Gradle mínimo: `MainActivity` con `WebView` + `WebViewAssetLoader` (`/assets/` →
`https://appassets.androidplatform.net/assets/`), pantalla completa, `sensorLandscape`, `largeHeap`, `hardwareAccelerated`, `DOMStorage` activo, HTML cargado como
`index.html`; `minSdk 24`, `targetSdk 34`, `noCompress` para `html/glb/ogg/mp3`; APK *debug* (no Play Store). `build_apk.sh` copia **un** HTML a `assets/index.html` y
`assets/{audio,catalog,models}`; hay workflow de GitHub Actions solo para Koruna IV. `applicationId = ar.aethrion.koruna` (hay que renombrar).

**Para el juego unificado**:

1. `assets/` = `index.html` (launcher) + `game.html` + `core/` + `modes/` + `voz/` + `audio/processed/` + `models/` + `data/`.
2. Cambiar `build_apk.sh` para copiar ese árbol (y **no** copiar `assets/audio/original`, 19 MB de masters [V]).
3. `MainActivity`: `shouldInterceptRequest` ya sirve cualquier ruta bajo `/assets/`; cambiar `loadUrl` al launcher; conservar el `ESC` en `onBackPressed`.
4. **Guardado**: `localStorage` de WebView persiste por origen; mientras el origen sea siempre `appassets.androidplatform.net` no se pierde. Si hay migraciones de
   esquema, versionarlas. Conviene respaldar el save a un archivo de la app (`@JavascriptInterface`) porque desinstalar borra todo [I].
5. Compatibilidad: `androidx.webkit:webkit:1.11.0`; la versión de WebView/Chromium del sistema define los límites (WebGL, memoria). Probar en el Moto G84 real [N].
6. `setCacheMode(LOAD_NO_CACHE)` está pensado para HTML único; con archivos sueltos conviene `LOAD_DEFAULT` o dejar que el loader sirva desde assets (hoy lo hace igual) [I].
7. Firma: pasar de *debug* a *release* firmada cuando se publique.

### 3.7 Estimación de tamaños (**[I]**, hechas con `du`/longitudes medidas; los factores de minificación y mp3 son suposiciones)

| Componente | Medido | Estimado unificado |
|---|---:|---:|
| Base v39 (incluye `*_snd_data.js` 1,65 MB y Three 0,6 MB) | 4,5 MB | 4,5 MB (≈3 MB minificado) |
| Capa v40 (cerebro Iron/Aethrion, modelos) | ~0,8 MB | 0,8 MB |
| V.GAI sin XXI | 0,26 MB | 0,26 MB |
| XXI (`varesk_two_moons` 0,32 MB + `x21_*` 0,09 MB) | 0,41 MB | 0,41 MB |
| v50 código (28 módulos) | 1,3 MB | 1,3 MB |
| Koruna (kd) | 0,64 MB | 0,64 MB |
| c211 + bs | 0,21 + 0,13 MB | 0,34 MB |
| **Total código sin voces** | | **≈8,3 MB sin minificar / ≈5,5 MB minificado** |
| Voces base64 (v40 0,28 + v50 7,4 + x21 1,2) | ≈8,9 MB | ≈6,7 MB como mp3 sueltos (−25 % por quitar base64) |
| `assets/audio/processed` (53 ogg + 53 mp3) | 5,0 MB | 2,5 MB (solo ogg) |
| `assets/voz` (mp3 usados) | hasta 34 MB (mezcla wav+mp3) | ~10–20 MB tras filtrar los que no se usan [N] |
| **APK total estimado** | | **≈30–50 MB** (sin límite de tamaño, pero el tiempo de instalación y el arranque dependen del parse de JS) |

Hoy un HTML grande como v52 pesa 15,5 MB, de los cuales ~8,9 MB son voces base64; el parse de ~16 MB de texto en un Moto G84 puede tardar varios segundos antes del menú [I, N].

### 3.8 Rendimiento: lo que se puede decir hoy

- **Moto G84 5G** (Snapdragon 695, Adreno 619, 8 GB RAM; pantalla pOLED 1080×2400 a 120 Hz) es una GPU de gama media: el techo realista de FPS depende
  de resolución interna, post-proceso y draw calls. **[N]**: no hay medición real en dispositivo en el repo; solo en Chromium sin GPU (SwiftShader) y en la v39 con Playwright [V].
- Medidas internas ya existentes: el editor fija un presupuesto de **50 000 triángulos y 80 draw calls** "para Moto G84 / Adreno 619" [V, `editor_v50.js`: `LIM`], `perf_vgai`
  limita cadáveres (18), balas (90) y partículas (180) [V]. El mapa de Varnholt tiene ~1 M de vértices en calidad Media [V, README §6].
- Palancas ya presentes: `G.res` (escala de render), `G.detail`, `G.part`, presets `ultrabaja…extrema` (`src/v32.js`), culling por sector (`W18.cull`, XXI), `bakeG` en el editor (funde grupos
  en pocas mallas). Palancas **ausentes** (propuestas): perfil por dispositivo con `PERF.profile`, instancing/LOD de soldados, post-proceso opcional, sombras opcionales,
  presupuesto por modo, FPS dinámico.
- Meta "entre CoD1 y Enlisted": CoD1 = decenas de modelos de baja poligonización; Enlisted = muchos soldados con LOD agresivo. El motor tiene cerebro por
  soldado con **LOD cognitivo** (v40) pero no LOD visual medido; Battlefield simula "sectores, escuadras y refuerzos" pero la representación 3D masiva **sigue pendiente** [V, `v40/docs/INFORME_V40.md`].

---

## 4. Editor de niveles SOLO PC "al extremo"

### 4.1 Qué existe hoy [V]

| Pieza | Archivo | Qué hace | Límite |
|---|---|---|---|
| **EDIT50** · «Editor de mapas» (fase 1) | `v50/src/editor_v50.js` (699 líneas, 71 KB) | Vista cenital con cámara orbital, paleta de piezas por categoría (inicio, murallas, casas, tiendas, trincheras, fortificaciones, vehículos, soldados, armas, utilería, vegetación, terreno, banderas), colocar/seleccionar/duplicar/borrar, grilla y paso de giro, **undo/redo** con historia, **presupuesto de coste** (tris/draws), **ranuras de guardado** (`localStorage`), autoguardado, **exportar/importar JSON** y texto empaquetado (`ED50Z:` deflate-raw + base64url), botón **PROBAR** que lanza el nivel y **volver al editor** | Solo 3 terrenos base: `vacio` (campo plano 320 m), `m17` (Karsk sin misión) y `m18` (Varnholt sin misión). Solo coloca piezas del catálogo; **no hay** triggers, objetivos, rutas de patrulla, spawns con comportamiento, cinemáticas, ni modificación de terreno. Para limpiar el nivel base usa `clearAll17/18` y recarga la página |
| **PIEZAS50** (catálogo de piezas) | `v50/src/piezas_v50.js` (94 KB) + contrato `{id, nombre, cat, params, crear(x,z,ry,opts)→{g,ob,quitar()}, costo}` | Todo lo que el juego ya construye en línea (muralla, casas, tiendas, alambradas, vías, puentes, faros, vegetación…) como pieza reutilizable con colisiones y coste | Piezas a medida: `disponible:false`+`motivo` para las que no sirven |
| **LAB50** · banco de pruebas | `v50/src/lab_v50.js` + `docs/LAB_RECURSOS.md` | `LAB50.list/spawn/demo/clear/open/report`: soldados por facción, blindados E-1…E-4, caballos, armas y puestos, edificios, herramientas, animaciones; los registra en el editor como piezas `lab_<id>` | Son recursos para probar, no un "nivel" |
| **Creación de NPC por descripción** | `v40/src/aethrion_v40.js`, panel K | Crea un NPC con cerebro a partir de texto | No está integrada con el editor |
| **Modo Battlefield** | `v50/src/conquista_v50.js` | Lanza Karsk/Varnholt sin misión con banderas A–E; es "un nivel sin guion" y reutiliza lo que el editor necesita | Ver `CQ50.maps` |
| `ED.api` (add/remove/undo/redo/serialize/loadItems/pack/unpack/importText) | `editor_v50.js:696` | API interna ya expuesta como `window.EDIT50.api` | No documentada, sin esquema |

**Búsquedas honestas**: no hay en el repo ningún artefacto llamado "cerebro autónomo" ni "modo constructor"; sí aparecen "cerebro" (motor cognitivo de NPC: `iron-v1-demo`, `v40/src`, `brain_v50.js`) y "construcción"
(menciones de arquitectura/edificios). Interpreto que "cerebro autónomo" se refiere al motor cognitivo de NPC; si se refería a otra cosa, hay que aclararlo [V la ausencia, I la interpretación].

**Formato guardado hoy** (JSON v1, `serialize()` en `editor_v50.js`):
```json
{"v":1,"base":"vacio|m17|m18","nombre":"…","grid":1,
 "cam":{"tx":0,"tz":0,"dist":60,"yaw":0},
 "items":[["pieza_id", x, z, rotGrados, {"variante":…,"escala":…,"fac":…}], ["_inicio", x, z, 0, {}]]}
```
Compacto: `{"b":base,"n":nombre,"i":items}`. Las piezas se resuelven **por `id` en `PIEZAS50.byId`**; las que ya no existen se descartan y se cuentan (`miss`).

### 4.2 Propuesta: «AETHRION FORGE» (editor PC)

**Idea.** Un editor que sea, a la vez, (a) un programa visual con ratón y (b) una **API de scripting** con consola JS, y que ambos produzcan/lean **el mismo archivo JSON**.
Cualquier persona o agente puede crear un nivel escribiendo JSON o llamando a `AE.*`; el ratón es solo otra forma de llamar a la misma API.

**Capas**

| Capa | Contenido | Se construye sobre |
|---|---|---|
| 1. Modelo de datos (`Level JSON v2`) | Esquema versionado y validable (JSON Schema publicado en `docs/`) | `serialize()` v1 (migrable: `v:1 → v:2`) |
| 2. Runtime de nivel (`mode_custom`) | Un modo registrado en `MODES` que **interpreta el JSON**: terreno, piezas, spawns, triggers, objetivos, final. Es el mismo runtime que juega el editor con "PROBAR" | `EDIT50` (colocar/quitar), `PIEZAS50`, `CQ50`/`AI33`/`VEH32` (entidades), `obj9`/`talk`/`say` (HUD) |
| 3. API `AE` | Funciones puras sobre el modelo + efectos en vivo | `ED.api` existente |
| 4. UI de ratón | Cenital (la actual) + vista libre en primera persona (vuelo) + paneles | `editor_v50.js` |
| 5. Consola JS | Panel con REPL (`AE`, `P`, `scene`, `LAB50`, `PIEZAS50`, `LEVEL` en alcance), historial, autocompletado desde `AE.help()`, `await`, y "pegar script" | nuevo |
| 6. Modo agente | URL `?forge&script=…` y puerto de prueba (Playwright) que ejecuta un script, valida el JSON y devuelve un informe | `vGAI/tests/*.mjs` ya usan Playwright |

**Esquema de `Level JSON v2` (propuesto, no existe)**

```jsonc
{
  "v": 2, "id": "mi_nivel", "nombre": "…", "autor": "…",
  "base": {"tipo": "plano|m17|m18|xxi|koruna|heightmap", "tam": [320,320], "semilla": 1},
  "ambiente": {"hora": 6.5, "cielo": "dos_lunas|dia|noche", "niebla": [45,220], "clima": "nieve|lluvia|ninguno"},
  "piezas":   [["muralla_recta", x, z, ry, {"variante":1}], …],              // = items v1
  "entidades":[{"id":"e1","tipo":"soldado","fac":"praga","rol":"fusilero","x":0,"z":0,"ia":"patrulla","ruta":"r1","brain":{"valor":0.6}}],
  "rutas":    {"r1": [[0,0],[10,0],[10,10]]},
  "zonas":    {"z_boss": {"caja":[x0,z0,x1,z1]}},
  "triggers": [{"id":"t1","cuando":{"entra":"z_boss","quien":"jugador"},"entonces":[{"op":"spawn","ref":"e1"},{"op":"dialogo","texto":"…"}]}],
  "objetivos":[{"id":"o1","texto":"Llegá a la torre","tipo":"alcanzar","zona":"z_torre","siguiente":"o2"}],
  "finales":  [{"id":"win","cuando":"o2.cumplido","texto":"…"},{"id":"lose","cuando":"jugador.muerto"}],
  "jugador":  {"inicio":[x,z],"arsenal":["rifle","pistola"],"hp":100},
  "script":   "/* JS opcional: AE.on('update', dt=>{…}) */",
  "meta":     {"presupuesto":{"tris":50000,"draws":80}}
}
```

**API propuesta `AE` (nombres tentativos)**

| Grupo | Funciones |
|---|---|
| Nivel | `AE.new({base,nombre})`, `AE.load(json\|slot)`, `AE.save(slot)`, `AE.export()`, `AE.import(text)`, `AE.validate()`, `AE.schema()`, `AE.help(tema?)` |
| Piezas | `AE.pieces.list(cat?)`, `AE.place(id,x,z,ry,opts)→h`, `AE.move(h,…)`, `AE.remove(h)`, `AE.select(h)`, `AE.undo()/redo()`, `AE.cost()` |
| Entidades | `AE.spawn({tipo,fac,rol,x,z,ia,ruta})`, `AE.route(id, pts)`, `AE.vehicle(tipo,x,z)`, `AE.squad(n, fac, x, z)` |
| Lógica | `AE.zone(id, caja\|círculo)`, `AE.on(evento, fn)` (`entra`, `muere`, `update`, `objetivo`, `tiempo`), `AE.objective({…})`, `AE.say(texto)`, `AE.end(id)` |
| Jugador | `AE.player.start(x,z)`, `AE.player.give(arma)`, `AE.player.tp(x,z)` |
| Prueba | `AE.test()` (lanza el nivel), `AE.back()` (vuelve), `AE.record()` (graba input), `AE.screenshot()` |
| Recursos | Delegan en `LAB50.list/spawn` y `PIEZAS50.byId`; catálogo autodocumentado generado desde los registros (hoy `docs/LAB_RECURSOS.md` se mantiene a mano) |

**Consola JS integrada**
- Panel desplegable (tecla `º`/`~`) con editor de varias líneas y REPL; el alcance incluye `AE`, `P`, `scene`, `level`, `enemies`, `LAB50`, `PIEZAS50`.
- Cada comando que **modifica** el nivel entra en la pila de undo; `AE.export()` siempre produce el JSON equivalente a lo hecho por consola (el estado es el JSON, no los comandos).
- Seguridad: el editor es solo PC y local; `script` se evalúa con `new Function` en el contexto del juego. Se puede dar un sandbox opcional (`AE.safe=true`, whitelist) para niveles descargados.

**Guardar / cargar**
- Ranuras `localStorage` (ya existe `ed50`), **archivo `.aethrion.json`** descargable/subible (el editor actual solo exporta texto), y carpeta `niveles/` versionable en git. Migración `v1 → v2` automática.
- Compartir: reutilizar el formato `ED50Z:` (deflate + base64url) para pegar un nivel en chat.

**PC-only**: se compila como `modes/editor.js` y **no** se incluye en el APK (o se incluye desactivado detrás de un flag de build `EDITOR=1`). Detección: `!('ontouchstart' in window)` más `navigator.userAgent` para evitar abrirlo en la WebView.

**Entregables sugeridos para el agente de editor** (para que un agente LLM pueda usarlo sin ver la pantalla): (1) `docs/unificacion/EDITOR_API.md` autogenerado desde `AE.help()`; (2) `niveles/ejemplos/*.json` (uno de cada tipo: sin triggers, con patrulla, con objetivos, con vehículos); (3) un test Playwright que carga un JSON, lo juega con `AE.test()` y verifica `validate()`.

### 4.3 Lo que falta para llegar ahí (honesto)

1. Terreno: hoy solo suelo plano/m17/m18; "al extremo" necesita **heightmap y pintado de terreno** (el motor usa alturas por nivel, `floorAt`; cada nivel lo reimplementa → hay que unificar o definir una interfaz).
2. Lógica: no existe un motor de **triggers/objetivos** genérico: cada misión tiene su propio script (`N17`, `N18`, `VARESK21`, `KD.M`, `EIS50`). El runtime `mode_custom` tendría que crear esa máquina de estados desde cero (modesto: unos cientos de líneas, apoyándose en `obj9`, `talk`, `say`, `end`).
3. Entidades: las piezas "soldado" del editor son de adorno; hay que enlazarlas con `AI33.assign` y con las rutas.
4. Test: hoy PROBAR funciona solo sobre m17/m18 (necesita `startLevel17/18`) [V].

---

## 5. Riesgos y deuda técnica

### 5.1 Tabla de riesgos

| # | Riesgo | Evidencia | Gravedad | Mitigación |
|---|---|---|---|---|
| R1 | **Cadena de 21 envoltorios de `update`** (y 9 de `fire`/`interact`): coste por cuadro e interferencias entre modos | Análisis estático [V]; efecto en FPS [I] | Alta | Bus `CORE.hooks` con guarda por modo; cargar solo los módulos del modo activo |
| R2 | **Builds desactualizadas**: Black Sky (compilado 6-12; `x21_ia_v52.js` es del 7-12) y VC (30-11; los fuentes de v50 son del 5-12) | `stat` de archivos [I] | Media | Reconstruir y regresar antes de unificar |
| R3 | **Un solo mundo de coordenadas** con `X21=240000`: precisión float32 degrada UV y jitter lejos del origen | Comentario del propio XXI [V] | Media | Re-origen por modo (se resuelve con una recarga por modo) |
| R4 | **Menús por CSS + polling** (`setInterval` 250 ms hasta 120 veces) | build_kd/xxi/c211/bs [V] | Media | `MODES.register` |
| R5 | **Voces y GLB en base64 dentro del HTML** (15,5 MB, ≈8,9 MB solo de voces) | tamaños [V] | Media (arranque móvil) | Extraer a archivos |
| R6 | **Sin mediciones en dispositivo** (solo Chromium headless SwiftShader) | `TEST_RESULTS.md` §4 [V] | Alta para la meta de FPS | Instrumentar `PERF` y medir en Moto G84 antes de optimizar |
| R7 | **`brain_v50`, `doors_all_v50`, `veyrn_v50` documentados como "borrador sin pruebas propias"**; `v50.js` "vacío" según README v50 (el archivo hoy pesa 20 KB, el README está desactualizado) | `v50/README.md` [V] | Media | Pruebas de arranque por nivel (ya hay una de 200 cuadros en 7 niveles, 2026-11-28) |
| R8 | **Guardado disperso** (~30 claves) y sin versión; se pierde al desinstalar el APK | §2.6 [V] | Media | `SAVE` unificado + respaldo a archivo |
| R9 | **Online**: estado global monojugador; `bs_auth` es lo único separable | `bs_auth.js` [V] | Alta si se promete | Proyecto aparte; empezar por simulación determinista + reconciliación |
| R10 | **Licencias**: Nagant GLB CC BY 4.0 (hay que acreditar), Kokoro-82M Apache 2.0, Three MIT | README/`c211` [V] | Baja | Pantalla de créditos en el APK |
| R11 | **Cierre de contexto**: documentación y README parcialmente desfasados (p. ej. §5 dice que la prueba de Iron falla; hoy corre 20/20) | ejecución [V] | Baja | Actualizar README al cerrar la fase 1 |
| R12 | Memoria WebView: un HTML con ~12 MB de JS + texturas procedurales (`CanvasTexture` por nivel) en un teléfono con `largeHeap` | `apk/…Manifest` [V]; consumo real [N] | Media | Recarga por modo; `disposeCache` de `registry_vgai` |

### 5.2 Código muerto y paralelo

| Qué | Dónde | Nota |
|---|---|---|
| HTML históricos v16–v38 (≈41 → 47 `.html` versionados en total) | raíz | Obsoletos; ocupan espacio; **no** se deben borrar sin orden, pero se pueden mover a `historico/` |
| Copias idénticas en subcarpetas | `v40/`, `V.GAI.1.0/`, `varesk_demo/`, `varesk_v91/` | Duplicados byte a byte [V] |
| `Las_Dos_Lunas_Varesk_v9.1` vs `_Demo` vs `Aethrion_XXI_…` | raíz | Tres empaquetados del mismo nivel (el "XXI" es el vigente) |
| Código del XXI (320 KB) dentro de Koruna/Campamento/Battlefield | builds | Peso muerto en esas builds |
| `Iron_V1_Demo` + `iron-v1-demo/` + motor ya embebido en v40 | — | Tres copias del motor cognitivo (una autónoma, una embebida, una dentro de `.claude/worktrees/…`) |
| `v28_ships.js`, `v31_l12/l13/l14`, `v30_taikin.js` etc. | `src/` | Se concatenan; no se verificó cuáles quedaron sin referencia [N] |
| `mkVeh`, `addRiders`, `botsUpd`, `upd12` declaradas 2 veces | base | Una de las dos es muerta [V] |
| `backups/v41_baseline/` | — | Copia de seguridad; no parte de la cadena |
| `.claude/worktrees/` (1,6 GB en disco, no versionado) | — | Limpiar |

### 5.3 Pruebas: cuáles existen y cuáles corrí

| Prueba | Qué cubre | Estado |
|---|---|---|
| `vGAI/tests/vgai_unit.test.mjs` | 14 pruebas (brújula, audio manifest, catálogos, puertas, sintaxis, HTML integrado) | **Corrida hoy: 14/14 OK** [V] |
| `vGAI/tests/run_legacy_tests.cjs` | v40 (24) + Iron (20) | **Corrida hoy: 24/24 y 20/20** [V] |
| `iron-v1-demo/tests/engine_tests.js` (directo) | Motor cognitivo | **Corre hoy 20/20** [V]; el README afirma que falla (desfasado) |
| `vGAI/tests/vgai_tests.mjs` | 7 pruebas heredadas | Documentadas 7/7; no la corrí |
| `vGAI/tests/nivel18_recorrido.mjs` | Recorrido del 18 con Playwright (requiere `npm start`) | Documentada 7/7 actos (2026-12-01); **no la corrí** |
| `vGAI/tests/varesk_recorrido.mjs` | Recorrido del XXI (26/26, requiere Chromium + sysroot) | Documentada; **no la corrí** |
| `v50/tools/test_piezas_v50.cjs`, `grid_piezas_v50.cjs` | Catálogo de piezas | Existen; no corridas |
| Recorridos `nf.js`/`nf17.js` (niveles 16 y 17) | Playwright | Pasaban en v39; no vueltas a correr sobre v40+ (README) |
| Koruna IV, Cap. 21-1, Black Sky, Battlefield, editor | — | **Sin prueba automatizada propia** que haya encontrado [V que no hay archivos de test en `kd/`, `c211/`, `bs/`, `vc/`, `ifd/`] |
| FPS/memoria en dispositivo | — | **Ninguna** |

### 5.4 Regresión mínima propuesta para la fase 1 (por modo, headless)

1. Cada HTML actual carga, el menú aparece y no hay `pageerror`/`console.error` nuevos en 200 cuadros (mismo criterio que la "prueba de arranque" de v50).
2. `startLevelN` arranca para N=1…22 y se mantiene 200 cuadros (en v50 solo se probaron 3, 13, 14, 17, 18, 19, 20) [V].
3. Los recorridos existentes (18, XXI) se mantienen verdes.
4. Verificar por script que no hay `const`/`let` duplicados entre bloques (el análisis que usé aquí sirve de base).

---

## 6. Lo que sigue (propuesta de siguientes pasos, para decidir)

1. Decidir **v52 + modos** como base del núcleo y reconstruir Black Sky y VC sobre ella (o declararlas históricas).
2. Crear `unificado/` con launcher, `MODES.register`, `SAVE` y **un HTML por modo todavía**, para tener "un solo juego" visible rápido y sin riesgo.
3. Ejecutar la regresión de §5.4 sobre las builds actuales para tener una **línea base** antes de mover nada.
4. Medir FPS y memoria en el Moto G84 con un APK de prueba (Koruna ya tiene APK) antes de planificar la optimización.
5. Aprobar el diseño del editor (§4.2) y arrancar por **Level JSON v2 + `AE` + consola**, que no depende del resto.
