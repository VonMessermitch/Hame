# AETHRION 3D FORGE · NIVEL 17 (v55.2)

> **Versión vigente: v55.3** (sección 7). Las secciones 1–6 describen v55.2, que se
> conserva intacta en `Sombras_sobre_el_Nilo_1909_v55.2.html`.

Capa aditiva **v55.2** sobre v55.1. Ejecuta al agente **AETHRION 3D FORGE**
(Medium Poly / PS2-era / FPS clásico) sobre el **nivel 17 · Golfo de Hierro**.
No modifica v39–v42 ni v50–v55: v55.1 y anteriores quedan intactas.

## 1. Build y archivos

```bash
node --check v55/src/x_forge_v551.js
node --check v55/src/x_forge17_v552.js
python3 v55/tools/build_v55_1.py     # regenera v55.1 (módulo FORGE con API interna F._)
python3 v55/tools/build_v55_2.py     # v55.1 + capa del nivel 17
```

| Archivo | Rol |
|---|---|
| `v55/src/x_forge17_v552.js` | Capa FORGE del nivel 17: 6 kits nuevos, ganchos `crate17` / `mkTruck13` / `env17`, colocación, `selfTest17` y `audit17` |
| `v55/tools/build_v55_2.py` | Build v55.1 → v55.2 (cadena sobre `build_v55_1.py`) |
| `Sombras_sobre_el_Nilo_1909_v55.2.html` | Juego v55.2 (~16,6 MB) |
| `capturas_v55/n17_antes_*.png` y `n17_despues_*.png` | Pares antes (v55.1) / después (v55.2) en el nivel 17 |

`x_forge_v551.js` suma al final una exportación `AETHRION_FORGE._` (toolkit `K`,
`kitGeo`, `mats`, paleta `C`, `tris`, `bump`, `VER`) para que la capa v55.2 use
el mismo toolkit y los mismos 2 materiales, sin duplicar código.

## 2. Metodología (5 etapas) aplicada al nivel 17

1. **Diseño:** 6 kits nuevos con presupuesto Medium Poly (≈ 1.000–3.500 tris
   cada uno) y reutilización de las 3 piezas del catálogo `PIEZAS50` de v55.1.
2. **Blockout:** coordenadas locales del nivel 17 (X17 = 160000) leídas de
   `src/v32_env.js` (buildKarsk17) y `src/v32_golfo.js` (props17, K17). Se
   consultó `obstB` en la página para elegir suelo libre junto a los hitos
   (patio del puesto, Tres Cruces, estación, Drovna, puerto, puente, norte,
   final). Todas las alturas del terreno en esos puntos son y = 0 (`hT17`).
3. **Modelado:** `ExtrudeGeometry` con bisel (cajas redondeadas), `LatheGeometry`
   (faroles, barriles, bolardo), `TubeGeometry` (cables, correas, gancho),
   `TorusGeometry` (aros, rollos de cabo, cintas), cilindros, conos y esferas.
4. **Acabado:** color por vértice con variación de desgaste (0,85–0,97), 2
   materiales `MeshStandardMaterial` compartidos (`forge_cuerpo`, `forge_metal`).
5. **Integración:** cada kit se fusiona en **una** `BufferGeometry`
   (position/normal/uv/color) con `BufferAttribute`, se cachea (`kitGeo`) y se
   comparte entre instancias. Los obstáculos nuevos van a `obstB` como cualquier
   pieza del juego. Ganchos idempotentes y todo en `try/catch`; no se toca IA,
   vida, esqueleto ni colisiones existentes.

## 3. Kits nuevos (`AETHRION_FORGE.selfTest17()`)

| Kit | Tris | Verts | Dimensiones (m) | Qué agrega |
|---|---|---|---|---|
| `f17_puesto_mando` | 3442 | 10230 | 1.75 × 1.86 × 1.72 | Mesa de mapas con mapa y regla, teléfono de campaña con manivela, caja con estación de radio y antena, farol, 2 banquetas plegables, caja de munición |
| `f17_nido_mg` | 2128 | 6384 | 1.76 × 0.61 × 1.02 | Parapeto de sacos en L, caja de munición abierta con 6 cartuchos y cinta colgante, lata de agua/refrigerante, cañón de repuesto, 4 vainas |
| `f17_estacion` | 3312 | 9936 | 1.46 × 2.72 × 2.19 | Poste de señal con semáforo rojo y farol, 2 tambores de aceite, cajones de carga apilados, rollo de cable telefónico, banco de andén |
| `f17_andamio` | 2236 | 6708 | 2.06 × 1.92 × 1.15 | Bolardo con cabo enrollado, 2 cajas de carga, barril de madera con aros de hierro, poste con farol, gancho de estiba |
| `f17_caja_municion` | 984 | 2952 | 0.75 × 0.62 × 0.51 | Caja de munición abierta con cartuchos, lata de espoletas y correa (se agrega junto a cada caja de `crate17`) |
| `veh_truck13` | 1616 | 4848 | 2.40 × 3.12 × 6.45 | Antena, rueda de repuesto trasera, 2 bidones, caja de estiba, pala, cable de remolque, lona enrollada con correas (kit de `mkTruck13`) |

Resultado de `AETHRION_FORGE.selfTest17()`: **6/6 OK** (atributos
position/normal/uv/color, sin NaN, bounding box finito, tris > 0).

## 4. Dónde se coloca (35 ubicaciones en el nivel 17)

| Zona | Piezas |
|---|---|
| I · Puesto de Karsk (patio y portón) | `f17_puesto_mando` (30.5, 13.6), `forja_puesto_municion` (36.8, 13.4), `forja_garita_madera` (24.3, 2.6), `forja_barricada_madera` (38.2, 8.0) |
| III · Las Tres Cruces (cruces 1, 2 y 3) | 3 × `f17_nido_mg` + 3 × `forja_puesto_municion` junto a las cajas y casamatas de cada cruz |
| IV · Estación / depósito | 2 × `f17_estacion` (-43.5, -487.0) y (-20.5, -466.5), `forja_puesto_municion` (-41.5, -482.0) |
| V · Drovna (talleres) | `f17_estacion` (-57.4, -609.5), `forja_puesto_municion` (-57.5, -594.5), `forja_barricada_madera` (-57.2, -626.5) |
| V · Puerto de Karsk (tierra) | 3 × `f17_andamio` en (145.2, -646.5), (147.8, -672.0), (144.6, -700.5) |
| VI · Puente de Orlov (cabecera sur) | `forja_garita_madera` (-30.3, -751.6), `forja_puesto_municion` (-9.6, -751.4) |
| VI · Orilla norte y final | `forja_garita_madera` (-11.0, -827.0), `forja_puesto_municion` (-30.0, -832.0), `f17_nido_mg` (-57.0, -832.5), `f17_puesto_mando` (-8.5, -916.0) |
| Cajas de munición del nivel | 10 × `f17_caja_municion` (uno por cada `crate17()` del arranque y de las fases) |
| Vehículos | `veh_truck13` en cada `mkTruck13` (camiones del nivel 17 y de otros niveles que lo usen) |

Ganchos: `env17` (tras `buildKarsk17` + `props17` se colocan las piezas una
sola vez), `crate17` y `mkTruck13`. El resto de los actores del nivel 17 ya
quedaba cubierto por los ganchos globales de v55.1 (`mkSoldier` vía
`npc11`/`volsk32`, `spawnE` vía `sp13`/`veyrn32`, `mkRifle`, `mkGun`,
`mkTank16`).

## 5. Comprobado en navegador (Chromium cloud, build v55.2)

- `AETHRION_FORGE.selfTest()` → 25/25; `selfTest17()` → 6/6.
- **Nivel 17**, checkpoint 0 (Puesto de Karsk): `audit17()` → `ok: true`,
  22 kits/piezas + 10 cajas, 35 ubicaciones, 41.880 tris, 0 NaN, 0 errores;
  `audit()` → 47 kits FORGE, 84.718 tris, 43 mallas forge en escena.
- **Nivel 17**, checkpoint 2 (Tres Cruces): `audit17()` → `ok: true`, 22 kits
  + 10 cajas, 35 ubicaciones; `audit()` → 122 kits, 159.911 tris, 0 NaN,
  0 errores (60 soldados con kit: sección + guarnición).
- `mkTruck13({col:0x4a5240})` construido en el nivel 17 → recibe `veh_truck13`
  (23 kits, 36 ubicaciones, 43.496 tris).
- `MRAE.FirstPerson.audit()` → `issues: []`; `MRAE.Diagnostics.audit()` al
  mismo tiempo que v55.1 → `ok: true`, 60 rigs, 2 avisos `joint_limit`
  (igual que v55.1 en el mismo punto; los avisos extra aparecen más tarde
  cuando se acumulan enemigos y son del sistema de animación existente, no de
  geometría).
- Consola: `forge17` y `forge17test` funcionan.
- Capturas antes/después (mismo encuadre, cámara libre del juego, HUD oculto
  en la captura): `capturas_v55/n17_antes_*.png` (v55.1) y
  `capturas_v55/n17_despues_*.png` (v55.2) para patio, munición, barricada,
  nido de MG, puesto de munición, estación, muelle, puente, garita, norte y
  camión.

## 6. No comprobado / límites

- No se jugó la misión entera con las piezas nuevas: se cargaron los
  checkpoints 0 y 2 y se recorrió con cámara libre cada zona; no se verificó
  que el jugador o la IA no queden trabados con algún obstáculo nuevo en
  juego real (los obstáculos son cajas estándar en `obstB` y quedan lejos de
  las puertas y pasillos, pero no se probó a pie).
- El puerto tiene las piezas en tierra (no sobre los muelles, que están a
  y ≈ -0.12 sobre el agua y no se tocó su geometría).
- El kit `veh_truck13` se verificó con un camión construido por el propio
  `mkTruck13` en el patio del puesto; no se esperó a que aparezcan los
  camiones de las olas del nivel 17.
- No se midió FPS en hardware real (Android/Moto G84). Los kits cuestan
  1.616–3.442 tris cada uno y suman ≈ 42–43 mil tris en el nivel 17.
- Modelos procedurales (sin Blender/GLB/texturas nuevas): color por vértice +
  material estándar, sin mapas normales ni AO dedicados.
- Commiteado en la rama `forge/v55-mrae-nivel17` (ver `v55/NOTAS_PARA_CLAUDE.md`).

## 7. v55.3 · FORGE v2 (kits mejorados, nuevos y ubicación coherente)

> **Revisión r2 (vigente):** `f17_garita` y `f17_nido_mg` rehechos, kits nuevos
> `f17_cheval_frise` y `f17_alambrada`, línea de las Tres Cruces ampliada y
> FORGEKIT 2.1.0. Ver **7.5** al final; los números de 7.1–7.4 son los de la
> primera entrega de v55.3.

Segunda pasada del agente FORGE. La capa **v55.3** (`v55/tools/build_v55_3.py`,
`v55/src/x_forge17_v553.js`, salida `Sombras_sobre_el_Nilo_1909_v55.3.html`)
se arma sobre **v55.1** (no sobre v55.2, que queda intacta) y suma:

1. **Recurso reutilizable** `recursos/forge/forge_kit.js` (`window.FORGEKIT`):
   catálogo de 13 kits con toolkit propio (Extrude con bisel, Lathe, Tube,
   Torus, color por vértice, 2 materiales, geometría fusionada y cacheada).
   API: `crear(kit, x, z, {ry, y, escala})` → `{g, ob[], quitar()}`,
   `libre()`, `registrar()` (inscribe cada kit en `PIEZAS50` como
   `forge_<kit>`), `build()`, `selfTest()`, `audit()`. Galería:
   `recursos/forge/galeria.html`. Documento: `recursos/forge/README.md`.
2. **Kits mejorados** (misma clave que v55.2, geometría rehecha):
   `f17_puesto_mando`, `f17_nido_mg`, `f17_estacion`, `f17_andamio`,
   `f17_caja_municion`, `veh_truck13`.
3. **Kits nuevos**: `f17_puesto_municion`, `f17_barricada`, `f17_garita`
   (versiones FORGE de las piezas de v55.1), `f17_pozo_at`, `f17_bloqueo_via`,
   `f17_puesto_socorro`, `f17_carga_muelle`.
4. **Ubicación corregida**: la capa registra los 12 kits colocables en
   `PIEZAS50` y los coloca con esa API en puntos coherentes con el mapa.

### 7.1 Kits (`FORGEKIT.selfTest()` → 13/13)

| Kit | Tris | Huella (m) | Alto | Cat. | Qué es |
|---|---|---|---|---|---|
| `f17_puesto_mando` | 5938 | 2,90 × 2,00 | 1,95 | utilería | Mesa de mapas con relieve, teléfono, radio con auriculares y antena, farol, 2 banquetas, caja abierta, rollo de mapas |
| `f17_nido_mg` | 3236 | 2,24 × 1,24 | 0,90 | fortif. | Parapeto de sacos en L (3 hiladas), caja con 6 cartuchos y cinta, lata con asa y manguera, lata de refrigerante, cañón de repuesto, trípode, vainas |
| `f17_estacion` | 5396 | 2,30 × 2,80 | 2,85 | utilería | Poste de señal (brazo rojo, contrapeso, farol), 2 tambores, 3 cajones, rollo de cable en soporte, banco con respaldo, baúl |
| `f17_andamio` | 3414 | 2,70 × 2,40 | 2,00 | utilería | Bolardo con cabo enrollado y cabo al agua, cajas con correas, barril con grifo, poste con farol, gancho, tablón, salvavidas |
| `f17_caja_municion` | 1524 | 1,30 × 0,76 | 0,65 | utilería | Caja abierta con 5 cartuchos, tapa, herrajes, lata de espoletas, correas, cartucho suelto |
| `veh_truck13` | 4068 | kit de vehículo | — | vehículo | Antena en la capota, repuesto bajo la caja, 2 bidones y caja de herramientas en estribos, pala, cable con gancho, lona enrollada, reja de faros, cadenas, matrícula (espacio local del camión, antes de su escala 1,22) |
| `f17_puesto_municion` | 2734 | 3,00 × 1,24 | 1,35 | utilería | Caja abierta con 8 cartuchos y cinta, 2 cajas cerradas con flejes, toldo enrollado, pala, farol |
| `f17_barricada` | 3532 | 3,50 × 1,10 | 1,20 | fortif. | 2 caballetes en X, 3 tablones con clavos, 6 sacos, rollos de alambre, trapo rojo |
| `f17_garita` | 4354 | 2,30 × 2,20 | 3,50 | fortif. | Base, postes, tablas, puerta entreabierta, tronera, techo a cuatro aguas, farol, repisa, escalón |
| `f17_pozo_at` | 2486 | 2,20 × 1,20 | 1,10 | fortif. | Parapeto bajo de sacos, caja con 3 proyectiles AT y tapa, caja cerrada con 2 proyectiles, atacador, farol |
| `f17_bloqueo_via` | 3156 | 4,30 × 1,50 | 2,10 | fortif. | 2 caballetes de traviesa en X, tablones con franjas rojo/blanco, farol rojo de vía, cartel, barril oxidado |
| `f17_puesto_socorro` | 2482 | 2,50 × 1,24 | 0,90 | utilería | Camilla sobre 2 cajas (varas, lona, manta), botiquín con cruz roja, cantimplora, vendas, farol, bolsa |
| `f17_carga_muelle` | 4740 | 2,70 × 3,50 | 3,50 | utilería | Pórtico de madera de 2 cuadros en A, viga, polea con cable y gancho, pendolón, cabrestante con manivela, cajas, barril y eslinga, tablones |

### 7.2 Ubicación corregida (coordenadas locales del nivel 17)

| Zona | v55.3 | Por qué es coherente (y qué se corrigió de v55.2) |
|---|---|---|
| I Puesto de Karsk | `f17_puesto_mando` (43,8; 17,2) girado a π · `f17_puesto_municion` (36,9; 13,2) · `f17_garita` (24,3; 2,6) · `f17_barricada` (38,6; 3,4) | Puesto de mando contra la pared norte de la barraca, operador de cara al patio (v55.2 lo tenía en 30,5; 13,6, en medio del camino portón→puerta y pegado a la caja de `crate17` de 41,16). Garita junto al portón (26,5–33,5). Barricada detrás del portón, fuera del camino (v55.2 en 38,2; 8,0, al medio del patio). |
| II Barranco Sokol | `f17_puesto_socorro` (−16,0; −138,0) | En la boca del bolsillo de roca de la escuadra aislada (−25; −140), entre el anillo de rocas y el carro destrozado; libre de obstáculos. |
| III Tres Cruces ×3 | `f17_nido_mg` (cmX+7,4; −243,6) con cmX = −67 / 13 / 83 · `f17_puesto_municion` (cx+3,8; cz−3,7) · `f17_pozo_at` (atX−5,3; −236,4) con atX = −90 / −10 / 60 | El nido queda dentro de la trinchera, junto a la puerta trasera de la casamata y contra el parados (v55.2 los ponía en 2,3; −259,2 / −77,7; −254,4 / 72,3; −254,4, encima de las cajas de `crate17` y lejos de las casamatas). Munición 2 m detrás de las cajas de cada cruz. Pozo AT al costado del pozo del cañón, fuera del anillo de sacos. |
| IV Estación Karsk | `f17_estacion` (−24,5; −503,6, y = 0,97) · `f17_bloqueo_via` (−12; −441,5) · `f17_estacion` (16,8; −481,6) · `f17_puesto_municion` (−35,4; −465,8) | Andén sobre la plataforma (extremo sur, entre la plataforma y el edificio de pasajeros); bloqueo en el desvío este antes de los vagones (la vía principal x = −20 queda libre para el tren); andén junto a la carbonera; munición al norte del edificio. Se quitó el andén de v55.2 en −20,5; −466,5, que estaba **sobre la vía principal**. |
| V Drovna | `f17_estacion` (−24,5; −661,4, y = 0,97) · `f17_puesto_municion` (−36,3; −583,4) · `f17_barricada` (−62,0; −641,0) girada π/2 | Andén en la plataforma de Drovna; munición junto al portón este del taller norte; barricada en el hueco del cerco (x = −62, z −636…−646), dejando paso a ambos lados. |
| V Puerto de Karsk | `f17_andamio` (146,8; −625,4 / −669,6 / −711,4) girados π/2 · `f17_carga_muelle` (146,0; −634,6) giro 1,0 | Andamios en tierra junto a la cabecera de cada muelle (z −615 / −660 / −700), de cara al mar. Grúa frente al portón del almacén (143; −633). En v55.2 los giros eran negativos (de cara a tierra) y las piezas estaban corridas respecto de los muelles. |
| VI Puente de Orlov | `f17_garita` (−30,2; −752,2) · `f17_puesto_municion` (−9,4; −752,3) · `f17_garita` (−23,6; −808,8) | Garita y munición a cada lado de la cabecera sur, fuera del estribo y del bloqueo de la garganta; garita nueva en la cabecera norte, junto a la salida del puente. |
| VI Orilla norte y final | `f17_garita` (−6,8; −824,2) · `f17_puesto_municion` (−30,6; −832,6) · `f17_nido_mg` (−57,0; −832,6) · `f17_puesto_socorro` (−17,6; −927,4) · `f17_puesto_mando` (−8,5; −916,0) | Garita junto a la brecha de la alambrada, al costado del camino (v55.2 la ponía en −11; −827, **sobre el camino**). Munición y nido detrás de la alambrada, delante de la trinchera. Socorro en el campamento de tiendas y puesto de mando en el puesto de reunión, junto al poste indicador. |
| Cajas `crate17` | 1 × `f17_caja_municion` por caja del nivel, en el primer costado libre (8 offsets probados contra `obstB`) | 10 cajas del nivel: 8 reciben detalle; 2 se omiten porque la caja original está dentro de un volumen sólido (`−30; −488`, dentro del edificio de la estación) o sobre la loma escalonada (`−114; −724`). |
| Camiones | kit `veh_truck13` colgado de cada `mkTruck13` | Rehecho en el espacio local del camión (antes de su escala 1,22): la antena sale de la capota, los bidones van en el estribo, el repuesto bajo la caja y la lona sobre la capota (en v55.2 el kit estaba 22 % grande y atravesaba la caja). |

### 7.3 Comprobado en navegador (Chromium cloud, build v55.3)

- `FORGEKIT.selfTest()` → **13/13**; `FORGEKIT.selfTest17()` → **13/13**;
  `AETHRION_FORGE.selfTest()` (v55.1) → **25/25**.
- Nivel 17, checkpoint 0: `FORGEKIT.audit17()` → `ok: true`, **41 piezas**,
  **130.112 tris**, **0 choques con `obstB`**, **0 NaN**, **0 errores**, 12 kits
  inscritos en `PIEZAS50`. Checkpoint 2 (Tres Cruces): idéntico resultado.
- `mkTruck13({col:0x4a5240})` en el patio → recibe el kit (`veh_truck13`,
  42 piezas, 134.304 tris).
- `AETHRION_FORGE.audit()` → ok (12 kits v55.1, 11.862 tris);
  `MRAE.FirstPerson.audit()` → 0 avisos; `MRAE.Diagnostics.audit()` → ok,
  8 comprobados, 0 avisos.
- Consola: `forge17`, `forge17test`, `forge17kits` responden.
- Alturas del terreno (`hT17`) en los 41 puntos de colocación: 0 m (andén de
  estación y de Drovna: y = 0,97 sobre la plataforma).
- Capturas en `capturas_v55/`: pares `n17v3_antes_*` (v55.2) /
  `n17v3_despues_*` (v55.3) de patio, nido, estación, grúa y garita norte,
  más `n17v3_antes_camion` / `n17v3_despues_camion`; tomas `despues` de
  barricada, pozo, bloqueo, andamio, garita del puente, socorro y camping; y
  una ficha por kit en la galería (`forge_kit_*.png`, `recursos/forge/galeria.html`).

### 7.4 No comprobado / límites de v55.3

- No se jugó la misión entera: se cargaron los checkpoints 0 y 2 y se recorrió
  cada zona con la cámara libre. No se probó a pie que el jugador o la IA no
  queden trabados con las huellas nuevas (son cajas en `obstB`; se verificó que
  no chocan con obstáculos existentes y que no tapan el camino portón→barraca,
  la vía principal ni los muelles).
- El costo subió respecto de v55.2: 130.112 tris en el nivel 17 contra 41.880
  (kits más densos: 1.524–5.938 tris cada uno). No hay LOD ni medición de FPS en
  Android; en niveles con detalle bajo (`G.detail = 0`) los kits no se reducen.
- 2 de 10 cajas `crate17` no llevan caja FORGE (ver tabla).
- Las piezas FORGE son estáticas: no se guardan en partidas ni las quita el
  cambio de nivel (quedan en x ≈ 160.000, fuera de la vista de otros niveles).
- Modelos procedurales: color por vértice + material estándar; sin mapas
  normales, AO, texturas dedicadas ni exportación a GLB.
- Commiteado en la rama `forge/v55-mrae-nivel17` (ver `v55/NOTAS_PARA_CLAUDE.md`).

### 7.5 Revisión r2 de v55.3 (FORGEKIT 2.1.0)

Tercera pasada del agente FORGE. Se actualizaron `recursos/forge/forge_kit.js`
y `v55/src/x_forge17_v553.js` y se reconstruyó el mismo
`Sombras_sobre_el_Nilo_1909_v55.3.html` (v55.1 y v55.2 siguen intactas).

**Garita (`f17_garita`, 9.168 tris, huella 2,40 × 2,60 m, alto 3,9 m)** — repaso
completo: zócalo de mampostería y piso de tablas; paredes macizas de tablas
horizontales (7 hiladas) en lugar de listones con huecos; tronera frontal con
alféizar, dintel y postigo levantado; puerta con marco y hoja entreabierta
hacia afuera; cartel sobre la puerta; tronera estrecha en el lateral derecho;
techo a cuatro aguas con alero, limas, remate y veleta; interior con banco,
repisa con jarro, teléfono de campaña, farol y fusil; saco y rollo de alambre
en la base. Las 4 garitas del nivel (Karsk, puente sur y norte, brecha de la
alambrada) usan el kit nuevo en la misma ubicación.

**Nido de ametralladora (`f17_nido_mg`, 5.860 tris, huella 2,24 × 1,80 m, alto
1,15 m)** — parapeto de sacos en L con muesca para el cañón, ametralladora
pesada sobre trípode (camisa de agua con anillos, boca y apagallamas, culata
y empuñaduras de pala), cinta de munición desde la caja abierta, bidón de agua
con manguera, cañón de repuesto, casco y vainas. Los nidos pasan de z = −243,6
a z = −244,2, contra el parados trasero, para dejar libre el paso de la
trinchera.

**Kits nuevos reutilizables:**

| Kit | Tris | Huella (m) | Alto | Qué es |
|---|---|---|---|---|
| `f17_cheval_frise` | 638 | 2,40 × 1,60 | 1,20 | Dos marcos en X, larguero, tres estacas en púa hacia +z, dos hebras de alambre de púas con púas |
| `f17_alambrada` | 1.600 | 3,20 × 1,30 | 1,40 | 4 postes, 3 hebras con púas, riostras en los extremos, rollo de concertina |

**Línea de las Tres Cruces (31 piezas FORGE, antes 9):**

| Pieza | Cant. | Ubicación (local) |
|---|---|---|
| `f17_nido_mg` | 5 | Contra el parados trasero (z = −244,2): x = −104,5 · −59,6 · −50,0 · 20,4 · 90,4 (3 junto a las casamatas, 2 en los flancos para cubrir los pasos de la alambrada de −112 y −45) |
| `f17_puesto_municion` | 5 | 3 detrás de las cajas de cada cruz (−76,2; −253,7 · 3,8; −258,7 · 73,8; −253,7) + 2 detrás del parados (−96,0; −247,6 · 58,0; −247,6) |
| `f17_puesto_socorro` | 1 | Detrás del parados, junto al refugio de mando (−38,0; −247,6) |
| `f17_pozo_at` | 3 | Al costado de cada pozo de cañón (−95,3 / −15,3 / 54,7; −236,4) |
| `f17_cheval_frise` | 15 | A los lados de cada paso de la alambrada (z = −225,8), sin cerrar los pasos: 2 por cada paso de trinchera (−112, −45, −22, 30, 94) y 2 por cada paso de los pozos AT (−90, −10, 60; en −10 solo el lado oeste porque el este choca con un poste de la red de camuflaje) |
| `f17_alambrada` | 3 | Flancos: (−124,0; −224,5) y (106,0; −224,5) de frente, y (104,0; −233,0) girada π/2 en el extremo este de la trinchera |

**Comprobado en navegador (Chromium, build v55.3 r2):**

- `FORGEKIT.selfTest()` → **15/15** (incluye huella de los 15 kits);
  `FORGEKIT.selfTest17()` → 15/15; `AETHRION_FORGE.selfTest()` → 25/25.
- Nivel 17, checkpoint 0 y checkpoint 2: `audit17()` → `ok: true`, **64 piezas**,
  **193.904 tris**, **0 choques con `obstB`**, **0 NaN**, **0 errores**, 14 kits
  en `PIEZAS50`.
- `AETHRION_FORGE.audit()` ok; `MRAE.FirstPerson.audit()` 0 avisos;
  `MRAE.Diagnostics.audit()` ok; consola `forge17`, `forge17test`,
  `forge17kits` (15 kits) responden.
- Capturas nuevas en `capturas_v55/`: `n17v4_garita_karsk`, `n17v4_nido`,
  `n17v4_trinchera`, `n17v4_linea_oeste`, `n17v4_linea_centro`,
  `n17v4_linea_este`, `n17v4_chevaux`, y fichas de galería
  `forge_kit_f17_garita`, `forge_kit_f17_nido_mg`,
  `forge_kit_f17_cheval_frise`, `forge_kit_f17_alambrada`.

**No comprobado / límites de r2:**

- No se jugó la misión: se cargaron los checkpoints 0 y 2 y se miró con cámara
  libre. No se probó a pie que la IA o el jugador no se traben con los caballos
  de frisa ni con los nidos corridos contra el parados (los pasos de la
  alambrada y el corredor de la trinchera quedan libres de obstáculos nuevos).
- El costo sube a 193.904 tris en el nivel 17 (antes 130.112): la garita pasó de
  4.354 a 9.168 tris y el nido de 3.236 a 5.860. Sin LOD ni medición de FPS.
- Sigue siendo procedural (color por vértice, 2 materiales, sin texturas nuevas).
- Commiteado en la rama `forge/v55-mrae-nivel17` (ver `v55/NOTAS_PARA_CLAUDE.md`).

### 7.6 Revisión r3 de v55.3 (FORGEKIT 2.2.0)

Cuarta pasada del agente FORGE. Se actualizaron `recursos/forge/forge_kit.js`
y `v55/src/x_forge17_v553.js` y se reconstruyó el mismo
`Sombras_sobre_el_Nilo_1909_v55.3.html` (v55.1 y v55.2 siguen intactas).

**Nidos de ametralladora: fuera del nivel.** Las tres casamatas de Tres Cruces y
las dos de la orilla norte ya tienen MG08, así que los 6 nidos FORGE eran
redundantes y, en Tres Cruces, ocupaban el camino de la trinchera (z = −244,2
está dentro del corredor z ≈ −241,3 … −245,1). Se quitaron los 5 nidos de Tres
Cruces y el de la orilla norte (−57,0; −832,6). El kit `f17_nido_mg` sigue en el
catálogo, agrandado ×1,3 (`esc: 1.3`): 5.860 tris, huella 2,96 × 2,38 m, alto
1,5 m, a escala de soldado, por si se usa en otro mapa.

**Garita (`f17_garita`, 10.448 tris, huella 3,28 × 3,28 m, alto 3,95 m)** —
rehecha a escala de soldado (1,8 m entra de pie):

- Cuerpo de 2,3 × 2,3 m (interior libre ≈ 1,9 × 1,9 m), 8 hiladas de tablas,
  zócalo bajo y piso de tablas a ras del suelo (el soldado pisa a nivel del
  suelo, sin hundirse 20 cm como antes).
- Puerta real en el frente, a la derecha: vano libre de **1,35 × 2,05 m** con
  jambas, dintel y umbral; hoja de 1,30 × 2,00 m con bisagras, aldaba y
  travesaños, abierta hacia adentro (~70°) para que se vea en el vano.
- Tronera a la izquierda del frente (0,36 × 0,56 m) con alféizar, dintel, marco
  y postigo levantado con puntal; cartel encima.
- Techo a cuatro aguas más grande (alero 3,0 × 3,0 m), limas, remate y veleta.
- Interior: banco, repisa con jarro, teléfono de campaña, farol, fusil y rollo
  de alambre.
- **Colisión por paredes (`obst` en DEFS):** 5 cajas (fondo, laterales, frente
  izquierdo y jambas) en lugar de una sola caja; el vano de la puerta queda
  libre. `FORGEKIT.crear()` devuelve `r.obs` como array y `quitar()` saca todas.
  Las 4 garitas del nivel (Karsk, puente sur y norte, brecha de la alambrada)
  siguen en la misma ubicación y sin choques.

**Línea de las Tres Cruces (26 piezas FORGE, antes 32):**

| Pieza | Cant. | Ubicación (local) |
|---|---|---|
| `f17_puesto_municion` | 5 | 3 detrás de las cajas de cada cruz (−76,2; −253,7 · 3,8; −258,7 · 73,8; −253,7) + 2 detrás del parados (−96,0; −247,6 · 58,0; −247,6) |
| `f17_puesto_socorro` | 1 | Detrás del parados, junto al refugio de mando (−38,0; −247,6) |
| `f17_pozo_at` | 3 | Al costado de cada pozo de cañón (−95,3 / −15,3 / 54,7; −236,4) |
| `f17_cheval_frise` | 15 | A los lados de cada paso de la alambrada (z = −225,8), sin cerrar los pasos |
| `f17_alambrada` | 3 | Flancos: (−124,0; −224,5) y (106,0; −224,5) de frente, y (104,0; −233,0) girada π/2 |

Todo lo demás del PLAN (Karsk, Sokol, estación, Drovna, puerto, puente, norte)
queda igual. El corredor de la trinchera (z ≈ −241,3 … −245,1) no tiene ninguna
pieza FORGE.

**Comprobado en navegador (Chromium, build v55.3 r3):**

- `FORGEKIT.selfTest()` → **15/15** (garita 10.448 tris, dims 3,18 × 3,91 × 3,19,
  huella ok; nido 5.860 tris, dims 2,87 × 1,34 × 2,34, huella ok);
  `FORGEKIT.selfTest17()` → 15/15; `AETHRION_FORGE.selfTest()` → 25/25.
- Nivel 17, checkpoint 0 y checkpoint 2: `audit17()` → `ok: true`, **58 piezas**,
  **163.864 tris**, **0 choques con `obstB`**, **0 NaN**, **0 errores**, 14 kits
  en `PIEZAS50`; 0 mallas `f17_nido_mg` en escena; 4 garitas.
- Entrada a la garita de Karsk con `resolve(p, 0.5)` (radio real del jugador):
  desde el frente (z = 5,4) el punto cruza el vano y llega hasta z = 2,18
  (pared del fondo); contra la pared izquierda se frena en z = 4,38.
- `AETHRION_FORGE.audit()` ok; `MRAE.FirstPerson.audit()` 0 avisos;
  `MRAE.Diagnostics.audit()` ok; consola `forge17`, `forge17test`,
  `forge17kits` (15 kits) responden.
- Capturas nuevas en `capturas_v55/`: `n17v5_garita_exp`, `n17v5_garita_izq`,
  `n17v5_garita_int`, `n17v5_trinchera_oeste`, `n17v5_trinchera_centro`,
  `n17v5_parados`, y fichas de galería `forge_kit_f17_garita` y
  `forge_kit_f17_nido_mg`.

**No comprobado / límites de r3:**

- No se jugó la misión: se cargaron los checkpoints 0 y 2, se miró con cámara
  libre y se probó la entrada a la garita con el radio de colisión del jugador
  (`resolve`), no caminando con teclado. La hoja abierta de la puerta no tiene
  caja de colisión propia (se puede atravesar visualmente si se roza).
- El costo baja a 163.864 tris en el nivel 17 (antes 193.904): se fueron 6 nidos
  y la garita subió de 9.168 a 10.448 tris. Sin LOD ni medición de FPS.
- Sigue siendo procedural (color por vértice, 2 materiales, sin texturas nuevas).
- Commiteado en la rama `forge/v55-mrae-nivel17` (ver `v55/NOTAS_PARA_CLAUDE.md`).
