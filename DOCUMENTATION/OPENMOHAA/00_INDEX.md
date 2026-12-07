# Biblioteca OpenMoHAA → Aethrion (índice)

Material de referencia extraído de OpenMoHAA para mejorar *Sombras sobre el Nilo / Aethrion*.
**Uso personal** (OpenMoHAA es GPL v2: si algún día se publica el juego, revisar la licencia).
Los assets originales de MoHAA son de EA y **no** se incorporan.

## Cómo usar esta carpeta (para Claude y para el usuario)

1. El usuario pide por **número de ítem** o por **fase** (ver `PLAN.md`). Ejemplo: «haz el ítem 3» o «fase 1».
2. Claude lee, en este orden: `PLAN.md` (la ficha del ítem) → el `REF_*.md` indicado → solo si falta detalle, el código fuente original.
3. Se implementa como **módulo aditivo** en `vGAI/src/` (reglas en `/CLAUDE.md`), con pruebas, y se registra en `vGAI/tools/build_vgai.py` (`MODULES`) y en `vGAI/tests/vgai_unit.test.mjs` (`ALL_MODULES`).
4. Se anota el resultado en `PLAN.md` (columna Estado) y en `CHANGELOG.md`.

## Dónde está el código fuente original

Repositorio `VonMessermitch/openmohaasandbox` (rama principal = OpenMoHAA sin cambios).
En una sesión nueva puede no estar clonado: hay que adjuntarlo (`add_repo`) y clonarlo.
Las rutas de abajo son relativas a su raíz. Los números de línea son aproximados (versión a la que se refiere esta biblioteca: commit `a2f3401`).

| Zona | Ruta |
|---|---|
| IA de actores | `code/fgame/actor*.cpp`, `actorenemy.cpp`, `actorpath.cpp` |
| Estados de actor (enum) | `code/fgame/actor.h` (~l.329–380) |
| Vehículos | `code/fgame/Vehicle*.cpp`, `vehicle.h` |
| Navegación | `code/fgame/navigation_*.cpp`, `navigate.cpp` |
| Esqueletos | `code/skeletor/skeletor_*_file_format.h` |
| Scripts GSC (solo docs del lenguaje) | `docs/markdown/04-coding/02-scripting/` |

## Conversión de unidades

MoHAA usa ~1 unidad = 1 pulgada (0,0254 m). Un soldado mide ~72 unidades.
Aethrion usa metros (soldado = 1,8). Para convertir distancias del motor: `m = unidades × 0.0254`.
Ej.: 256 u ≈ 6,5 m · 768 u ≈ 19,5 m · 1280 u ≈ 32,5 m · 2048 u ≈ 52 m.

## Catálogo

| # | Tema | Referencia | Leído |
|---|---|---|---|
| 1 | Visibilidad acumulativa | `REF_01_percepcion_amenaza.md` | a fondo |
| 2 | Prioridad de blancos (amenaza) | `REF_01_percepcion_amenaza.md` | a fondo |
| 3 | Reacción a sonidos (curiosidad) | `REF_02_eventos_alarma_badplace_granadas.md` | a fondo (falta tabla de prioridades) |
| 4 | Alarma y aviso de escuadra | `REF_02_eventos_alarma_badplace_granadas.md` | a fondo |
| 5 | Zonas peligrosas (badplace) | `REF_02_eventos_alarma_badplace_granadas.md` | a fondo |
| 6 | Granadas con criterio | `REF_02_eventos_alarma_badplace_granadas.md` | parcial (falta `CalcThrowVelocity`) |
| 7 | Cobertura avanzada | `REF_03_cobertura_y_estados.md` | a fondo (primeras ~330 líneas) |
| 8 | Disfraz / infiltración | `REF_06_fusion_ia_8_9_10.md` | a fondo |
| 9 | Estados de combate extra | `REF_06_fusion_ia_8_9_10.md` | a fondo salvo torreta y balcón |
| 10 | Perro | `REF_06_fusion_ia_8_9_10.md` | a fondo |
| 11 | Vehículos | `REF_04_vehiculos_navegacion_mundo.md` | solo `VehicleTank::Drive` |
| 12 | Navegación con malla (Recast) | `REF_04_vehiculos_navegacion_mundo.md` | no leído |
| 13 | Barriles y explosiones | `REF_04_vehiculos_navegacion_mundo.md` | no leído |
| 14 | Esqueleto: cajas de impacto, IK, root motion | `REF_05_esqueleto_y_misiones.md` | cabeceras |
| 15 | Misiones como script (hilos) | `REF_05_esqueleto_y_misiones.md` | solo docs del lenguaje |
| 16 | Humo que bloquea la visión | `REF_07_adiciones_revision.md` | a fondo |
| 17 | Pistas de granada | `REF_07_adiciones_revision.md` | no leído |
| 18 | Generador de oleadas (`spawners`) | `REF_07_adiciones_revision.md` | no leído |
| 19 | Cámaras cinemáticas por spline | `REF_07_adiciones_revision.md` | no leído |
| 20 | Daño por estados / destruibles | `REF_07_adiciones_revision.md` | no leído |
| 21 | Sacudida con radio y decaimiento | `REF_07_adiciones_revision.md` | a fondo |
| 22 | Movimiento de bots → aliados | `REF_07_adiciones_revision.md` | no leído |
| 23 | **Exportar mapa/mecánicas a MoHAA** | `REF_08_exportar_a_mohaa.md` | formato `.map` y parámetros verificados; el resto es diseño |

`REF_09_tokovsky_mejoras.md`: qué ítems aplicar al campamento Tokovsky (misión 21) y por qué es el mejor piloto de exportación.

`REF_07` contiene además la **revisión de los 15 ítems contra Aethrion** (qué tiene y qué le falta).

«Leído = solo estructura / no leído» significa que **antes de implementar hay que leer el código original** de ese ítem.
