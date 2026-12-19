# Notas para Claude · rama `forge/v55-mrae-nivel17`

> Estado al 2026-12-19. Todo esto estaba sin commitear sobre `b29b2cd` (v54).
> Rama nueva: `forge/v55-mrae-nivel17`. Base: v54 intacta.

Este documento es el mapa rápido de lo nuevo (v55, v55.1, v55.2, v55.3 r3),
qué está comprobado y qué no, y por dónde seguir. El detalle de cada capa está
en `v55/MRAE.md`, `v55/CONSOLA.md`, `v55/FORGE.md`,
`v55/FORGE_NIVEL17.md` y `v55mrae/README.md`.

## 1. Capas (todas aditivas; v39–v42 y v50–v54 intactas)

| Capa | Fuente | Build | Salida |
|---|---|---|---|
| v55 | `v55mrae/mrae_skeleton_anim.js`, `v55/src/x_mrae_v55.js`, `x_console_v55.js`, `x_nivel2_v55.js`, `x_enemigos_v55.js` | `python3 v55/tools/build_v55.py` | `Sombras_sobre_el_Nilo_1909_v55.html` |
| v55.1 | `v55/src/x_forge_v551.js` | `python3 v55/tools/build_v55_1.py` | `…_v55.1.html` |
| v55.2 | `v55/src/x_forge17_v552.js` | `python3 v55/tools/build_v55_2.py` | `…_v55.2.html` |
| v55.3 r3 | `recursos/forge/forge_kit.js` + `v55/src/x_forge17_v553.js` | `python3 v55/tools/build_v55_3.py` | `…_v55.3.html` |

`build_v55_3.py` parte de **v55.1** (no de v55.2: v55.2 queda como referencia).
`build_v55_2.py` parte de v55.1. Los HTML pesan ~16,6 MB cada uno; el build
embute los módulos antes de `</body>`.

### v55 · MRAE + consola + nivel 2 + enemigos
- **MRAE 2.0.0** (`window.MRAE`): recurso independiente de esqueleto, rigging,
  IK de 2 huesos, locomoción, apuntado, combate (14 líneas de tiempo),
  respiración, resortes, diagnósticos. `v55mrae/mrae_skeleton_anim.js` no
  depende del juego (solo `THREE`).
- **Integración** (`x_mrae_v55.js`): envuelve `mkSoldier`, `npcAnim11`,
  `garPose`, `pose54` y arregla el nodo `gun` de `VM32.R.MG`. Manos modeladas
  (1.272 tris por lado) que reemplazan el bloque viejo del antebrazo.
- **Consola** (`x_console_v55.js`, tecla `` ` `` o F10): 44 comandos, 11 alias,
  cvars, binds, `exec`, `shot`, `cam`, `map`, `god`, `tp`, etc. API
  `MRAE.Console.exec('…')` → `{ok, lines, value}`. Ver `v55/CONSOLA.md`.
- **Nivel 2** (`x_nivel2_v55.js`): agrega casamatas, trincheras en zigzag,
  alambradas, chevaux, dientes de dragón, nidos de sacos, cráteres, etc. con
  `PIEZAS50` alrededor de `X=2000`. Arregla el solape de botones táctiles.
- **Enemigos** (`x_enemigos_v55.js`): equipo por rol pegado a las
  articulaciones, variantes anti-clon y **material clonado por enemigo** (el
  tinte de frenesí ya no pinta a todos).

### v55.1 · AETHRION 3D FORGE global
- `x_forge_v551.js` (`AETHRION_FORGE`): toolkit procedural y 25 kits (soldados,
  enemigos, armas, vehículos) inyectados por ganchos globales idempotentes
  (`mkSoldier`, `spawnE`, `mkRifle`, `mkSMG`, `mkShotgun`, `mkGun`, `mkVeh`,
  `mkTruck16`, `mkTank16`, `mkSdKfz250`). 3 piezas en `PIEZAS50` colocadas en
  el nivel 2. Expone `AETHRION_FORGE._` para que otras capas reutilicen el kit.
- Agente: `.claude/agents/aethrion-3d-forge.md` (copia en `docs/agentes/`).

### v55.2 · FORGE en el nivel 17 · Golfo de Hierro
- 6 kits nuevos (`f17_puesto_mando`, `f17_nido_mg`, `f17_estacion`,
  `f17_andamio`, `f17_caja_municion`, `veh_truck13`), 35 ubicaciones y ganchos
  `env17`, `crate17`, `mkTruck13`. Primera versión, superada por v55.3.

### v55.3 r3 · FORGEKIT 2.2.0 (lo vigente)
- `recursos/forge/forge_kit.js`: catálogo **independiente** de 15 kits
  reutilizables (`window.FORGEKIT`), con la misma metodología FORGE (5 etapas,
  Medium Poly, 2 materiales, color por vértice, geometría fusionada y cacheada).
  API: `crear(kit, x, z, {ry, y, escala})` → `{g, obs, quitar()}`, `libre()`,
  `registrar()`, `build()`, `selfTest()`, `audit()`.
  Campos útiles de `DEFS`: `hw/hd/h` (huella), `obst` (varias cajas de colisión,
  p. ej. paredes de la garita con vano libre), `esc` (escala del kit).
  `selfTest()` valida que la huella declarada cubra la bbox (+0,02 m).
  Galería: `recursos/forge/galeria.html#<kit>`; catálogo:
  `recursos/forge/README.md`.
- `v55/src/x_forge17_v553.js`: inscribe los 12 kits colocables en `PIEZAS50`
  (`forge_<kit>`), coloca 58 piezas en el nivel 17, cuelga `f17_caja_municion`
  de `crate17` y `veh_truck13` de `mkTruck13`. `selfTest17()`, `audit17()`,
  consola `forge17` / `forge17test` / `forge17kits`.
- **r3 (último cambio):** se quitaron los 6 nidos `f17_nido_mg` del nivel (las
  casamatas ya tienen MG08 y en Tres Cruces ocupaban el corredor de la
  trinchera); el kit queda en el catálogo a ×1,3 (huella 2,96 × 2,38 m,
  alto 1,5 m). La garita `f17_garita` se rehízo a escala de soldado: cuerpo
  2,3 × 2,3 m, puerta real de 1,35 × 2,05 m con hoja abierta hacia adentro,
  colisión por paredes (`obst`, 5 cajas) y piso a ras del suelo; 10.448 tris,
  huella 3,28 × 3,28 m, alto 3,95 m. Nivel 17: **58 piezas, 163.864 tris**
  (r2 era 64 / 193.904).
- **Tres Cruces** queda con 26 piezas FORGE: 5 puestos de munición, 1 puesto de
  socorro, 3 pozos AT, 15 chevaux de frise y 3 alambradas. El corredor de la
  trinchera (z ≈ −241,3 … −245,1) no tiene piezas FORGE.

## 2. Cómo construir y verificar

```bash
node --check recursos/forge/forge_kit.js
node --check v55/src/x_forge17_v553.js
node --check v55/src/x_forge_v551.js
node --check v55/src/x_mrae_v55.js
node --check v55/src/x_console_v55.js
python3 v55/tools/build_v55_3.py            # → Sombras_sobre_el_Nilo_1909_v55.3.html
python3 -m http.server 3000                 # abrir http://localhost:3000/Sombras_sobre_el_Nilo_1909_v55.3.html
```

En la consola del navegador (o por `MRAE.Console.exec`):

```js
FORGEKIT.selfTest()            // 15/15 (incluye huella)
FORGEKIT.selfTest17()          // 15/15 (kits que usa la capa del nivel 17)
AETHRION_FORGE.selfTest()      // 25/25 (kits globales de v55.1)
MRAE.Diagnostics.selfTest()    // 16/16
MRAE.Diagnostics.gameTest()    // integración con el juego
```

Para el nivel 17: cargar el nivel desde el menú (`lvsel=17`, checkpoint 0 y 2,
botón `go`; saltar la cinemática con `#skip`) y luego
`FORGEKIT.audit17()` → `{ok, piezas, tris, choques, nan, errores}`.
`AETHRION_FORGE.audit()`, `MRAE.FirstPerson.audit()`,
`MRAE.Diagnostics.audit()` también deben dar ok/0 avisos.
Script de consola: `exec v55/console/verificar.cfg`.

## 3. Comprobado / no comprobado

**Comprobado (Chromium cloud con SwiftShader, build v55.3 r3):**
- `FORGEKIT.selfTest()` 15/15, `selfTest17()` 15/15, `AETHRION_FORGE.selfTest()`
  25/25, `MRAE.Diagnostics.selfTest()` 16/16.
- Nivel 17, checkpoints 0 y 2: `audit17()` ok, 58 piezas, 163.864 tris,
  0 choques con `obstB`, 0 NaN, 0 errores, 14 kits en `PIEZAS50`, 0 nidos en
  escena, 4 garitas, 2 cajas `crate17` omitidas (están dentro de sólidos).
- Entrada a la garita de Karsk con `resolve(p, 0.5)` (radio del jugador): cruza
  el vano hasta z = 2,18; contra la pared izquierda frena en z = 4,38.
- `AETHRION_FORGE.audit()`, `MRAE.FirstPerson.audit()`,
  `MRAE.Diagnostics.audit()`: ok. Consola `forge17`, `forge17test`,
  `forge17kits`, `hands`, `map`, `cam`, `shot` responden.
- v55/v55.1/v55.2: ver `v55/MRAE.md` (§4) y `v55/FORGE.md` (§5, §7).

**No comprobado:**
- No se jugó la misión 17 entera: solo checkpoints 0 y 2 con cámara libre y la
  prueba de `resolve`; no se caminó con teclado ni se vio a la IA esquivar las
  piezas nuevas (`obstB`). La hoja abierta de la puerta de la garita no tiene
  colisión propia.
- Sin medición de FPS en Android real (SwiftShader no es representativo). Sin
  LOD: los 163.864 tris extra del nivel 17 se dibujan siempre.
- v55.1 solo se probó en nivel 2 y nivel 15 y con constructores invocados
  sueltos; no se recorrieron los 21 niveles.
- Las piezas FORGE son estáticas: no se guardan en partidas y no las quita el
  cambio de nivel (quedan en x ≈ 160.000).
- Modelos procedurales: color por vértice + 2 materiales estándar; sin
  texturas, mapas normales, AO ni exportación a GLB.

## 4. Cómo mejorarlo (ideas concretas, por prioridad)

1. **LOD y presupuesto por distancia en FORGEKIT.** Hoy `G.detail` no reduce
   los kits. En `FORGEKIT.crear()` se puede cachear una versión reducida (p. ej.
   `geo` de menor segmentación) o descartar kits lejanos con la misma lógica de
   ocultado por distancia (`sector`/`hide32`) que usan otros niveles. Kits
   pesados: `f17_garita` 10.448, `f17_puesto_mando` 5.938, `f17_estacion`
   5.396, `f17_carga_muelle` 4.740.
2. **Llevar FORGEKIT a otros niveles** con `FORGEKIT.registrar()` (ya inscribe
   en `PIEZAS50`) y el editor `PIEZAS50`/`EDIT50`: nivel 2 (reemplazar por
   `f17_*` donde tenga sentido), nivel 15 y los niveles 19/20 que reutilizan
   Karsk y Varnholt, nivel 21. Antes de tocar, leer la regla XV: no sustituir
   arquitectura propia sin pedido.
3. **Garita jugable de verdad:** dar colisión a la hoja de la puerta o hacerla
   animable con `doors_vgai` (bisagra real, `E` para usar), y poner una luz de
   farol interior si el rendimiento lo permite.
4. **Cajas `crate17` omitidas** (`−30; −488` dentro del edificio de la estación
   y `−114; −724` sobre la loma): mover la caja original o aceptar un offset en
   y. Está en el hook `crate17` de `x_forge17_v553.js`.
5. **Nido `f17_nido_mg`:** quedó fuera del nivel. Si se quiere un nido FORGE,
   usarlo en mapas sin casamata MG08 y con el kit ×1,3 (ya a escala de
   soldado). No volver a ponerlo dentro del corredor de la trinchera.
6. **MRAE:** la mano visible es una malla fusionada rígida (sin falanges
   articuladas); el siguiente paso es skinning real o falanges por nodo. Faltan
   `noclip` y `notarget` en la consola; `map`/`restart` sobre un nivel ya
   construido pueden recargar al menú.
7. **v55.1:** revisar a ojo cada kit de enemigos y vehículos (solo se vio el
   nivel 2 y el 15); algunos kits pueden quedar ocultos o rozar geometría base.
8. **Pruebas:** un recorrido Playwright corto que cargue el nivel 17, llame a
   `FORGEKIT.audit17()` y a `resolve()` en las 4 garitas sería la primera
   regresión útil. No hay tests nuevos commiteados.
9. **Unificado:** estas capas viven en `v55/` y no se inyectaron en
   `unificado/` (ver `unificado/README.md` y `docs/unificacion/01_TECNICA.md`).

## 5. Reglas que se siguieron (mantenerlas)

- Capas aditivas: envolver funciones por `window`, `try/catch`, ganchos
  idempotentes con `userData`; no tocar IA, vida, esqueleto ni colisiones
  existentes.
- FORGE: 5 etapas (diseño, blockout, modelado, acabado, integración),
  `BufferGeometry` real (Extrude con bisel, Lathe, Tube, Torus), 2 materiales,
  geometría fusionada y cacheada, presupuestos de tris, `selfTest()` con huella.
- Verificar en navegador de verdad (no simular pruebas) y separar lo comprobado
  de lo no comprobado.
- Commit/push solo cuando el usuario lo pide.

## 6. Evidencia

- Capturas: `capturas_v55/` (95 PNG). De r3: `n17v5_garita_exp.png`,
  `n17v5_garita_izq.png`, `n17v5_garita_int.png`, `n17v5_trinchera_oeste.png`,
  `n17v5_trinchera_centro.png`, `n17v5_parados.png`; fichas de galería
  `forge_kit_f17_garita.png` y `forge_kit_f17_nido_mg.png`.
- Pares antes/después de v55.2 → v55.3: `n17v3_antes_*` / `n17v3_despues_*`.
- Agentes nuevos: `.claude/agents/aethrion-3d-forge.md`,
  `.claude/agents/mrae-master-rigging-animation.md` y sus copias en
  `docs/agentes/`; `README.md` de ambas carpetas actualizados.
