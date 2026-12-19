# AETHRION 3D FORGE · v55.1

Capa aditiva **v55.1** sobre v55 (MRAE + nivel 2 + enemigos + consola).
Ejecuta al agente **AETHRION 3D FORGE** (Medium Poly / PS2-era / FPS clásico)
sobre los constructores de modelo que comparten **todos los niveles**.
No modifica v39–v42 ni v50–v55: parte de la v55 completa y le inyecta un
módulo antes de `</body>`.

## 1. Build y archivos

```bash
node --check v55/src/x_forge_v551.js
python3 v55/tools/build_v55_1.py
```

| Archivo | Rol |
|---|---|
| `v55/src/x_forge_v551.js` | Módulo FORGE: toolkit procedural, kits y ganchos |
| `v55/tools/build_v55_1.py` | Build v55 → v55.1 (cadena sobre `build_v55.py`) |
| `Sombras_sobre_el_Nilo_1909_v55.1.html` | Juego v55.1 (~16,6 MB) |
| `v55/FORGE.md` | Este documento |
| `.claude/agents/aethrion-3d-forge.md` y `docs/agentes/aethrion-3d-forge.md` | Agente permanente |
| `capturas_v55/forge_nivel2.png`, `capturas_v55/forge_nivel15.png` | Capturas de la prueba |

## 2. Metodología aplicada (5 etapas)

1. **Diseño:** ficha por familia con presupuesto del agente (equipamiento
   300–2.000 tris, armas 1.000–4.000, vehículos 4.000–15.000, módulos
   1.000–8.000). Los modelos base del juego ya ocupan parte del presupuesto;
   FORGE agrega solo detalle y se reporta el costo real.
2. **Blockout:** puntos de anclaje verificados en el código:
   `mkSoldier` y `human` usan la pelvis `b` (cinturón en y≈.17, frente +Z),
   torso `ch` (y 0..0.68, frente z≈.2), `hd`; las armas apuntan la boca
   hacia −Y y la culata hacia +Y; los vehículos tienen +Z al frente y el
   origen en el suelo.
3. **Modelado:** geometría real con `ExtrudeGeometry` con bisel (cajas
   redondeadas: cartucheras, cajas, planchas), `LatheGeometry` (cantimplora,
   farol, bocas de cañón), `TubeGeometry` (portafusiles, cables de remolque,
   correas), `TorusGeometry` (aros, abrazaderas, rollos de cuerda), además de
   cilindros, conos y esferas.
4. **Acabado:** color por vértice con variación de desgaste (0.85–0.96) por
   pieza; 2 materiales `MeshStandardMaterial` compartidos para todo FORGE
   (`forge_cuerpo`: roughness .86/metalness .03; `forge_metal`: .5/.35).
   En enemigos, el material del kit se clona por enemigo para que el tinte
   de ira/frenesí no se propague.
5. **Integración:** cada kit se fusiona en **una** `BufferGeometry`
   (position, normal, uv, color) con `BufferAttribute`; la geometría se
   cachea por kit y se comparte entre instancias (no se crea geometría
   durante el juego). Ganchos idempotentes con `userData`, todo en
   `try/catch`; no toca IA, vida, esqueleto ni colisiones.

## 3. Familias y ganchos (todos los niveles)

| Gancho | Familia | Qué agrega |
|---|---|---|
| `mkSoldier` | Soldados y NPC aliados | Cinturón de equipamiento en la pelvis, 3 variantes anti-clones por PRNG: **fusilero** (bolsa, cantimplora, bayoneta, cartuchera), **zapador** (cantimplora, pala, rollo de cuerda, cartuchera), **explorador** (rollo de manta, cantimplora, cartucheras, bolsa). Oficiales: variante 0. |
| `spawnE` | Enemigos que v55 no vistió | `sol` (Guardia: cantimplora, cartucheras, bayoneta, correajes), `plaga` (púas, espinas dorsales, tiras), `custodio` (hombreras, peto, cresta, faldones), `mago` (manto, amuleto, portapergaminos), `trasgo` (carcaj con flechas, cartucheras), `boss` (corona, collar, pectoral), `mecha` (escaparates, remaches). Material del kit propio por enemigo. |
| `mkRifle`, `mkSMG`, `mkShotgun`, `mkGun` (`rifle/carb/mg/c96`) | Armas de mundo | Boca de cañón torneada, cantonera biselada, abrazadera, portafusil (tubo), anilla de c96, pomo de cerrojo. |
| `mkVeh` (`tank/truck/armored`), `mkTruck16`, `mkTank16`, `mkSdKfz250` | Vehículos | Antena con base, rueda de repuesto, orugas de repuesto, cable de remolque, pala, bidón, caja de estiba, lona enrollada, cajas en la caja. |
| `PIEZAS50.reg` + `buildL2` | Arquitectura / utilería | 3 piezas nuevas: `forja_puesto_municion` (caja abierta con munición, caja cerrada y farol), `forja_barricada_madera` (caballetes, tablones y sacos), `forja_garita_madera` (garita de centinela con techo a cuatro aguas). Se colocan en el nivel 2 junto al punto de inicio. |

Piezas registradas en el catálogo compartido `PIEZAS50` (con `crear(x,z,ry,opts)`,
colisión en `obstB` y `quitar()`), disponibles para editor y niveles futuros.

## 4. Costo de vértices/triángulos medido (`AETHRION_FORGE.selfTest()`)

| Kit | Tris | Verts |
|---|---|---|
| `sold_belt_0/1/2` | 1191 / 1208 / 1120 | 3573 / 3624 / 3360 |
| `en_sol` … `en_mecha` | 524–1339 | 1572–4017 |
| `arma_rifle/smg/shotgun` | 624 / 444 / 344 | 1872 / 1332 / 1032 |
| `arma_gun_rifle/carb/mg` | 304 / 304 / 180 | 912 / 912 / 540 |
| `veh_tank/truck/armored` | 1432 / 744 / 388 | 4296 / 2232 / 1164 |
| `veh_truck16/tank16/sdkfz250` | 1232 / 1280 / 252 | 3696 / 3840 / 756 |
| `pz_forja_puesto_municion` | 1890 | 5670 |
| `pz_forja_barricada_madera` | 2552 | 7656 |
| `pz_forja_garita_madera` | 3584 | 10752 |

25/25 kits pasan `selfTest()` (atributos position/normal/uv/color, sin NaN,
bounding box finito, triángulos > 0).

## 5. Comprobado en navegador (Chromium cloud, build v55.1)

- `AETHRION_FORGE.selfTest()` → `pass: true`, 25/25.
- 10 ganchos instalados (`mkSoldier, spawnE, mkRifle, mkSMG, mkShotgun, mkGun,
  mkVeh, mkTruck16, mkTank16, mkSdKfz250`), `miss: []`, `errors: 0`.
- **Nivel 2** (tras `lvsel=2` + `go`): 16 kits, 17.433 tris agregados
  (5 soldados, 8 armas, 3 piezas de arquitectura), 13 mallas forge en escena,
  0 NaN, 0 errores. Captura: `capturas_v55/forge_nivel2.png` (soldados con
  cantimplora/cartucheras y la garita y el puesto de munición al fondo).
- **Nivel 15** vía consola (`map 15 3`): 53 soldados (62.611 tris), 11 enemigos
  (9.653), 22 armas (10.948), 3 piezas; 64 mallas forge en escena, 0 NaN,
  0 errores. Captura: `capturas_v55/forge_nivel15.png` (soldado de espaldas
  con cantimplora y bolsa del kit).
- Enemigos FORGE spawneados en nivel 2 (`sol, plaga, custodio, mago, trasgo,
  boss, mecha`): los 7 reciben su kit, 0 NaN.
- Vehículos construidos sueltos (`mkVeh('tank')`, `mkTruck16`, `mkTank16('sh')`,
  `mkSdKfz250`): los 4 reciben su malla forge.
- Regresión: `MRAE.FirstPerson.audit()` → 9 rigs, `issues: []`;
  `MRAE.Diagnostics.audit()` → `ok: true` (3 avisos de límites articulares de
  pose de animación — hd, l1, l2 —, no de geometría).
- Consola: `MRAE.Console.exec('forge')` devuelve el informe; `forgetest` corre
  el selfTest.

## 6. No comprobado / límites

- No se recorrieron los 21 niveles uno por uno: se probaron nivel 2 y nivel 15
  y se invocaron sueltos los constructores de vehículos y enemigos. Los ganchos
  son globales, así que los niveles que usan esos constructores quedan cubiertos,
  pero no hay medición por nivel.
- No se midió FPS en hardware real (Android/Moto G84) ni el costo de 2–3
  materiales estándar frente a Lambert en GPU integrada; en SwiftShader no es
  representativo.
- No hay revisión visual fino de cada enemigo/vehículo: se verificó geometría,
  colocación y dos capturas en juego. Algunos kits de vehículos (pala, bidones,
  antena) pueden quedar ocultos o rozar piezas existentes según el modelo.
- Arquitectura: las 3 piezas nuevas están en el catálogo y colocadas en el nivel
  2; no se sustituyó la arquitectura propia del resto de los niveles (regla XV).
- Los modelos son procedurales (sin Blender/GLB/texturas nuevas): el acabado es
  color por vértice + material estándar, sin mapas normales ni AO dedicados.
- Commiteado en la rama `forge/v55-mrae-nivel17` (ver `v55/NOTAS_PARA_CLAUDE.md`).

## 7. v55.2 · Nivel 17 (Golfo de Hierro)

La capa **v55.2** (`v55/src/x_forge17_v552.js`, build `v55/tools/build_v55_2.py`,
salida `Sombras_sobre_el_Nilo_1909_v55.2.html`) aplica FORGE sobre el nivel 17:
6 kits nuevos (`f17_puesto_mando`, `f17_nido_mg`, `f17_estacion`,
`f17_andamio`, `f17_caja_municion`, `veh_truck13`), 35 ubicaciones en el nivel
(puesto de Karsk, Tres Cruces, estación, Drovna, puerto, puente de Orlov,
orilla norte y final) y los ganchos `crate17`, `mkTruck13` y `env17`.
Detalle, tabla de tris, comprobaciones y capturas antes/después en
[`FORGE_NIVEL17.md`](FORGE_NIVEL17.md).

Para que v55.2 reutilice el toolkit sin duplicarlo, `x_forge_v551.js` exporta
al final `AETHRION_FORGE._` (K, kitGeo, mats, C, tris, bump, VER). v55.1 se
regenera con `build_v55_1.py`; su comportamiento no cambia.

## 8. v55.3 · FORGE v2 + catálogo reutilizable FORGEKIT

Segunda pasada del agente FORGE sobre el nivel 17. La capa **v55.3**
(`v55/tools/build_v55_3.py`, salida `Sombras_sobre_el_Nilo_1909_v55.3.html`)
parte de v55.1 (v55.2 queda intacta) e inyecta:

| Archivo | Rol |
|---|---|
| `recursos/forge/forge_kit.js` | `window.FORGEKIT`: catálogo de 15 kits reutilizables (toolkit propio, 2 materiales, geometría fusionada y cacheada, API `crear/quitar/libre/registrar`, `selfTest()`, `audit()`) |
| `recursos/forge/galeria.html` | Galería de los 15 kits |
| `recursos/forge/README.md` | Uso del catálogo |
| `v55/src/x_forge17_v553.js` | Capa del nivel 17: inscribe los 12 kits colocables en `PIEZAS50` (`forge_<kit>`), los coloca en ubicaciones coherentes, cuelga `f17_caja_municion` de `crate17` y `veh_truck13` de `mkTruck13`; `selfTest17()`, `audit17()`, consola `forge17` / `forge17test` / `forge17kits` |

- **Kits mejorados:** `f17_puesto_mando`, `f17_nido_mg`, `f17_estacion`,
  `f17_andamio`, `f17_caja_municion`, `veh_truck13` (rehecho en el espacio local
  del camión, antes de su escala 1,22).
- **Kits nuevos:** `f17_puesto_municion`, `f17_barricada`, `f17_garita`,
  `f17_pozo_at`, `f17_bloqueo_via`, `f17_puesto_socorro`, `f17_carga_muelle`.
- **Ubicación corregida:** 33 piezas planificadas en el nivel 17 (puesto de Karsk,
  Barranco Sokol, Tres Cruces ×3, estación, Drovna, puerto, puente de Orlov,
  orilla norte y campamento final) + 8 cajas de munición junto a `crate17` + el
  kit de cada `mkTruck13` (41 piezas y 130.112 tris en el checkpoint 0, sin camiones). Detalle,
  tabla de tris y motivos de cada ubicación en [`FORGE_NIVEL17.md`](FORGE_NIVEL17.md),
  sección 7.
- **Revisión r2 (v55.3 r2, FORGEKIT 2.1.0):** repaso de `f17_garita` (tablas
  macizas, tronera con postigo, puerta con marco, techo con limas y veleta,
  teléfono y fusil; 9.168 tris) y `f17_nido_mg` (MG pesada sobre trípode con
  cinta y bidón de agua; 5.860 tris); kits nuevos `f17_cheval_frise` (638 tris)
  y `f17_alambrada` (1.600 tris); línea de las Tres Cruces ampliada a 31 piezas
  (5 nidos, 5 puestos de munición, 3 pozos AT, 1 puesto de socorro, 15 caballos
  de frisa y 3 tramos de alambrada). Nivel 17: 64 piezas y 193.904 tris, 0
  choques. Detalle en [`FORGE_NIVEL17.md`](FORGE_NIVEL17.md), sección 7.5.
- **Revisión r3 (v55.3 r3, FORGEKIT 2.2.0):** se sacan los 6 nidos de MG del nivel
  (5 en Tres Cruces y 1 en la orilla norte) porque las casamatas ya tienen MG08; el
  camino de la trinchera queda libre. El kit `f17_nido_mg` sigue en el catálogo,
  agrandado ×1,3 (huella 2,96 × 2,38 m, alto 1,5 m). La garita se rehace a escala de
  soldado: cuerpo de 2,3 × 2,3 m, puerta real de 1,35 × 2,05 m con hoja abierta hacia
  adentro y colisión por paredes (`obst`) para que el jugador entre (10.448 tris,
  huella 3,28 × 3,28 m, alto 3,95 m). Nivel 17: 58 piezas y 163.864 tris, 0 choques.
  Detalle en [`FORGE_NIVEL17.md`](FORGE_NIVEL17.md), sección 7.6.
