# Aethrion: Shadows of 1919 · Operación I «La frontera silenciosa»

Misión de infiltración en tercera persona. Abrir `Aethrion_Shadows_of_1919.html` (raíz): un solo archivo, sin red, PC y Android.

- Construir: `python3 shadows1919/tools/build.py`
- Probar: `python3 -m http.server 8790` en la raíz y `node shadows1919/tools/pruebas.cjs http://localhost:8790/Aethrion_Shadows_of_1919.html`

## Auditoría de los cinco repositorios

A directo · B adaptación pequeña · C integración importante · D no existía · X no reutilizable aquí

| Repositorio | Qué es | Motor | Licencia | Clase |
|---|---|---|---|---|
| Hame | El juego de Aethrion: 23 niveles, IA, armas, uniformes, fortificaciones, flora, lore | Three.js r128 | Sin archivo LICENSE; créditos en `docs/CREDITOS_*.md` | A/B |
| yuka-aethrion- | Yuka 0.7.8 sin cambios propios detectados: percepción, memoria, estados, grafos, steering | JS puro | MIT | A |
| three.js-mix-aethrion | three.js r187 oficial con ejemplos; sin contenido de Aethrion detectado | r187 | MIT (los modelos de ejemplo tienen las suyas) | X por versión: los kits de Hame son r128 |
| openmohaasandbox | OpenMoHAA, reimplementación del motor de MOHAA | C/C++ | GPL v2 | X como código; buena referencia de sigilo: `code/fgame/actor_disguise_*.cpp`, `actor_alarm.cpp`, `actor_curious.cpp` |
| MOHRS-XBERecomp | Recompilación de Medal of Honor: Rising Sun (Xbox) | C++ | MIT; necesita el juego original, que no incluye | X: ejecutable de Windows, nada para Three.js |

La clasificación sale de leer estructura, README, licencias y cabeceras; no es una revisión línea por línea de los cinco.

## Mapa de reutilización

| Sistema | Recurso existente | Adaptación | Clase |
|---|---|---|---|
| Render | `vendor/three.r128.min.js` | Ninguna | A |
| Soldados | `recursos/personajes/soldado_proc.js` + esqueleto de `uniformes_aethrion.js` | Paletas `eisenmark` y `zhenghua` | A |
| Animación | `recursos/personajes/anim_soldado.js` | Ninguna | A |
| Fusil | `UNIFORMES.arma('fusil_arg')` | Pendiente: modelo propio de cada facción | B |
| Edificios, sacos, alambrada, frisas, bandera | `recursos/fortificaciones/fort_kit.js` | Se anota la altura real de cada colisión | B |
| Bosque y maleza | `recursos/flora/flora_aethrion.js` | Colisión de troncos y zonas de ocultación | A |
| Visión, memoria, estados, rutas | `YUKA.Vision`, `MemorySystem`, `StateMachine`, `Graph`, `AStar` | Obstáculo que consulta las cajas del mapa | B |
| Sigilo de Hame (`src/v19…v33_ai.js`) | Atado al motor en primera persona | Se tomó la idea (última posición conocida, avisos), no el código | C |
| Luz y visibilidad, cuerpos, interrogatorio, disfraz, telégrafo, vía, generador | — | Nuevo en `shadows1919/src` | D |
| Sonido | `assets/audio/` | No usado: el pack «Western Front» prohíbe redistribuir los archivos. Efectos sintetizados | X |

## Canon

- Respetado: Zheng-Hua (Coalición de Praga) contra Eisenmark; dos lunas (Ámbar y Pálida); Cuatro Coronas; excavación de 1919–1920 (`docs/LORE_FUSION_RTS.md`, marcada `[RTS]`).
- **Lin Wei, Mei Xue, Franco, Kara-Su, Vey-Karsen y Skeld no aparecen en ningún archivo de los repositorios.** Lin Wei sólo da nombre al protagonista; los demás no se usan. Falta el documento de lore.
- Orun sí existe: es el reino antiguo bajo las Cuatro Coronas (`docs/PRAGA_KORUNA_IV.md`).

## Límites conocidos

- Una misión. No hay asomarse pegado a la pared (se usa el cambio de hombro), escalar ni puertas que se abran.
- Los guardias no ven al prisionero que huye.
- Rendimiento medido sólo por software; falta probar en un teléfono real.
