# Aethrion 1922 · juego unificado (fase 1)

Un solo juego, jugable desde un menú principal, y empaquetable en un APK con todo lo que existe.
La base es **v52 + modos** (ver `docs/unificacion/01_TECNICA.md` §6): el mismo motor (v15 → v39 → v41 → V.GAI → v50), un HTML por modo, y un launcher que elige el modo.

## Cómo se construye
```
python3 unificado/tools/build_unificado.py          # salida en unificado/dist/
python3 -m http.server 8765 --directory unificado/dist   # y abrir http://127.0.0.1:8765/
node unificado/tools/regresion.cjs --ids 1,11,21,22,bf,bs  # prueba de arranque con Playwright (Chromium headless)
```
`build_unificado.py`:
1. **Reconstruye la base desde las fuentes actuales** (`src/build.py` → `v40/tools/build_v40.py --version 41` → `vGAI/tools/build_vgai.py`) en `unificado/build/chain/`, sin tocar los HTML de la raíz. Se salta si las entradas no cambiaron.
2. Parte la base en bloques `<script>` y arma **un HTML por modo** (`campana`, `xxi`, `c211`, `koruna`, `battlefield`, `blacksky`). Cada modo solo carga los módulos que necesita (por ejemplo, el nivel XXI, 326 KB, solo va en `xxi`, `c211` y `blacksky`; el editor de mapas no va en ninguno).
3. Los scripts salen como archivos sueltos `js/<nombre>-<hash>.js`; los bloques idénticos (motor, Three.js, cerebro Aethrion…) se **comparten entre modos** y el navegador/WebView los cachea.
4. Saca las **voces de base64 a mp3 sueltos** (`voz/`), con mapa `VOZ40.files` y duraciones precalculadas (`VOZ40.dur`).
5. Copia el launcher (`index.html`), `data/briefings.json`, `assets/` (audio procesado, catálogo, modelos, mapas del atlas) y escribe `build_info.json` con tamaños.

La carpeta `unificado/dist/` y `unificado/build/` no se versionan (están en `.gitignore`): el workflow `.github/workflows/apk.yml` las regenera.

## Piezas
| Archivo | Qué es |
|---|---|
| `src/launcher.html` | Menú principal con estética de 1922: Continuar campaña, Campaña por actos (0–VI), Operaciones (Battlefield, Black Sky, Iron Front), Opciones, Créditos |
| `src/ae_modes.js` | `MODES.register(...)`: registro de modos; `MODES.launch(idMisión, cfg)` abre la página del modo con `?m=<id>`; `MODES.CPS`: puntos de control por misión (11, 12–23) que muestra el launcher |
| `src/ae_save.js` | `AE_SAVE`: guardado unificado con versión (`aethrion_save_v1`); migra las claves viejas de `localStorage` y las espeja (el motor las sigue leyendo); opciones globales compartidas; `AE_SAVE.cp(id)` = punto de control elegido por misión (`campaign.cp`, vacío = desde el principio) y `cpMax` = el más lejano alcanzado (claves viejas `*cp`) |
| `src/ae_boot.js` | Arranque del modo: **pantalla de carga estilo CoD1** + elección directa del nivel + precarga real + pantalla de fin (Siguiente / Reintentar / Menú) |
| `data/briefings.json` | Actos, misiones, fechas E. H., lugares, facciones, coordenadas del mapa y textos de briefing (editable) |
| `tools/build_unificado.py` | Build (arriba) |
| `tools/regresion.cjs` | Regresión con Playwright |

## Flujo de un modo
`index.html` → elegís misión → `campana.html?m=11` (recarga de página: heap y globales limpios) → se muestra la **pantalla de carga** al instante →
el motor se carga (barra real: un paso por script) → el nivel se arranca **sin pasar por el menú viejo** (`#lvsel` + `#go`, el mismo camino de siempre) con el juego congelado
(`AE_HOLD`, un `if` en el bucle principal) → se **precarga de verdad**: `renderer.compile()` de la escena y de la escena del arma, subida de geometrías/texturas a la GPU
(render de calentamiento), modelos GLB del catálogo, decodificación del audio del manifiesto (53 clips) y de las voces del nivel → aparece **CONTINUAR** (Intro/Espacio también).
Al terminar la misión aparece una barra con *Siguiente misión / Reintentar / Menú principal*; Pausa → «Menú principal» y Esc en la pantalla de carga también vuelven al launcher.
Parámetros de la URL: `?m=<id>` (obligatorio, ver `briefings.json`), `&cfg=<json>` (Battlefield: mapa, bando, clase, tamaño; Black Sky: cantidad y dificultad; checkpoints: `{"cp":N}`), `&auto=1` (sin botón, para pruebas).

## Guardado y opciones
`AE_SAVE` (`localStorage['aethrion_save_v1']`): `{v, opts, campaign:{done,cp,last,stats}, ops, high, migrated}`.
Migra `nilo_gfx`, `nilo_high`, `nilo_touch37`, `ps2fog20`, `aimode20` y las claves de misión terminada (`tokovsky21`, `cielo23`, `quedaron25`, `bastion26`, `fiordo28`, `nachtfall30`, `golfo32`, `martillo38`, `rompeolas_vgai`, `bastion_vgai`, `doslunas21`) y los puntos de control `…cp`.
Las misiones 1–10 y 22, que no guardaban nada, se registran al terminar (`AE_SAVE.complete`). Antes de arrancar cualquier modo se aplican las opciones globales (detalle, sensibilidad, volumen, campo de visión, controles táctiles) a las claves que lee el motor.
«Continuar campaña» recorre `1…9, 11, 10, 12, 13, 14, 15, 16, 17, 19, 18, 20, 21, 21/1, 22`.

## Cambios en fuentes existentes (todos aditivos)
- `src/v25.js`: el guard de `vmShell13` que estaba solo en los HTML compilados (parche a mano) vuelve a las fuentes: así la reconstrucción desde `src/` reproduce la V.GAI vigente.
- `tools/voz/voz40.js`: soporte de `VOZ40.files` (mp3 suelto), `VOZ40.precargar` y `VOZ40.idsArchivo`. Sin `files`, no cambia nada.
- `v50/src/dialog_v50.js`: usa `VOZ40.dur` si existe (la duración ya no se lee del base64). Sin `dur`, igual que antes.
- `vGAI/src/audio_vgai.js`: expone `decodeClip` y `preloadAll`.
- Los HTML viejos de la raíz **no se tocaron** (ver el aviso de «históricos» en el README principal).

## Pruebas (sandbox sin GPU: Chromium headless + SwiftShader)
| Prueba | Antes (HTML viejos) | Unificado |
|---|---|---|
| `vGAI/tests/vgai_unit.test.mjs` | 14/14 | 14/14 |
| `vGAI/tests/run_legacy_tests.cjs` (v40 / Iron) | 24/24 · 20/20 | 24/24 · 20/20 |
| `iron-v1-demo/tests/engine_tests.js` | 20/20 | 20/20 |
| Recorrido del nivel 18 (`nivel18_recorrido.mjs`) | 5/7 actos (I y VII fallan por tiempo, sin errores de página) | 5/7, igual, sobre `campana.html` (sin `?m=`) |
| Recorrido del XXI (`varesk_recorrido.mjs`) | 27/27 | 27/27 sobre `xxi.html` |
| Koruna IV, 9 sectores (`startLevel22` × 9) | 9/9, estado idéntico, 0 PAGEERROR | idéntico en `koruna.html` (aunque sin `conquista`, `bfhud`, `menu_bf`, `veyrn` ni el nivel XXI) |
| `unificado/tools/regresion.cjs` (26 misiones: carga → CONTINUAR → jugar → Pausa → Menú) | — | 26/26 |
| `unificado/tools/flujo_launcher.cjs` (clic real en el launcher, Tokovsky y Battlefield, vuelta al menú, «Continuar») | — | OK |
| `unificado/tools/test_save.cjs` (migración y orden de campaña hasta el 22) | — | OK |
| `unificado/tools/test_cps.cjs` (puntos de control: tabla = selects reales, selector, recuerdo, arranque en 12/17/18/23) | — | OK |
| `unificado/tools/check_dist.cjs` (referencias rotas, const/let duplicados, voces, datos) | — | 0 problemas |
| `unificado/tools/check_js.sh` (`node --check` en todo `.js`, 275 archivos) | — | 0 errores |

## Tamaños (`unificado/dist`, 23 MB en total)
`js/` 8,5 MB (cada modo carga 6,2 a 6,8 MB, el resto compartido), `voz/` 6,5 MB (324 mp3 sueltos), `assets/` 8,1 MB (audio procesado, catálogo, modelos, mapas), HTML de cada modo 16–17 KB.
Antes: un HTML de 8 a 16 MB por modo con las voces en base64 (v52: 15,5 MB; Koruna: 7,6 MB; Black Sky: 8,3 MB…).

## Armas de Veyrn (fase 2)
`src/armas/veyrn_fp.js` (junto con `manos_fp.js`, `nucleo_armas.js` y `arma_v98/sturm_v22k/vmg19.js`, que el build agrega a campana, xxi, c211, battlefield y blacksky): en XIX, XX, XXI, 21/1 y Battlefield (bando Veyrn) el jugador ve V98 (fusil), Sturm V22K (subfusil) y V-MG 19 (`'lmg'`) en la escena VM13; los soldados de Veyrn (rol rifle/smg/lmg) llevan el GLB correspondiente con carga única, geometría fusionada y LOD. Los GLB van como archivos en `assets/models/weapons/` y `ae_boot.js` los precarga en las misiones con `armasVeyrn: true` (`briefings.json`); sin servidor (file://) cae al arma vieja. Ver `docs/VEYRN_V98.md`, `VEYRN_STURM_V22K.md`, `VEYRN_VMG19.md`.

## Lo que NO hace todavía (fases siguientes)
Los textos dentro de las misiones siguen siendo los de siempre (1909, Nilo, Kovač…): el prólogo de 1888 y Okrim como protagonista están en las pantallas de carga y el menú, no en el juego. Sin cambios de jugabilidad. Online en pausa. El editor de mapas no está en el unificado.
