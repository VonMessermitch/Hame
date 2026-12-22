# Aethrion: Shadows of 1919 · Operación I «La frontera silenciosa»

Misión de infiltración en tercera persona. Abrir `Aethrion_Shadows_of_1919.html` (raíz): un solo archivo, sin red, PC y Android.

- Construir: `python3 shadows1919/tools/build.py` (necesita ffmpeg)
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
| Fusiles y pistola | `assets/models/gai/`: Mannlicher M95 (guardias), Berthier (Lin Wei), Steyr M1912 (oficial) | Aligerados de 3–17 MB a 0,1–0,24 MB con `tools/convertir_glb.mjs`; empuñe y poses de `recursos/armas/armas_3p.js` | B |
| Armas de escenario | `assets/models/weapons/3p/`: V-MG 19, T-Gewehr, sable | Ninguna | A |
| Cascos | `recursos/cascos/cascos_gw.js` + `great_war_helmets.glb` | Ninguna | A |
| Vía férrea, granada de mango | `assets/models/gai/` | Aligeradas; vía instanciada | B |
| Cartel «Für die Heimat immer» | `recursos/posters/posters_data.js` | Sin el puente del motor | A |
| Edificios, sacos, alambrada, frisas, bandera | `recursos/fortificaciones/fort_kit.js` | Se anota la altura real de cada colisión | B |
| Bosque y maleza | `recursos/flora/flora_aethrion.js` | Colisión de troncos y zonas de ocultación | A |
| Visión, memoria, estados, rutas | `YUKA.Vision`, `MemorySystem`, `StateMachine`, `Graph`, `AStar` | Obstáculo que consulta las cajas del mapa | B |
| Sigilo de Hame (`src/v19…v33_ai.js`) | Atado al motor en primera persona | Se tomó la idea (última posición conocida, avisos), no el código | C |
| Luz y visibilidad, cuerpos, interrogatorio, disfraz, telégrafo, vía, generador | — | Nuevo en `shadows1919/src` | D |
| Sonido | 14 muestras y un ambiente de `assets/audio/processed/frente/` («Western Front Sound Sampler», Turkraft Games) y `doors/door_steel_open.ogg` | Embebidos en el juego terminado, que es lo que la licencia permite; prohíbe repartir los archivos sueltos. Pasos, avisos y respaldo siguen sintetizados | A |
| Sombras de luna, faroles visibles, bengala, huellas, granadas | — | Nuevo en `src/assets.js` y `src/mundo.js` | D |

## Luz y sigilo

La sombra que se ve es la que cuenta: `bajoLuna()` traza hacia la misma dirección que la luz de la luna. Sombra .05 · luna .34 · farol hasta +.75 · bengala +.6 · reflector 1.25. La barra dice qué te ilumina, y la pantalla se oscurece por los bordes cuando estás oculto. Si el equipo no llega a unos 24 cuadros por segundo, baja la resolución y las sombras solo.

## Recursos vistos y no usados

- Subfusil V22K, Sten, Suomi, Nambu 99 y Type 14: posteriores a 1919 en el canon o en la realidad. Type 14 y la bayoneta tienen además licencia «Sketchfab Standard».
- Flak 88 (1,2 MB): cabe por época, pero la misión no tiene defensa antiaérea.
- Disparos de `processed/armas`, vehículos, gritos y `v34/v35_snd_data.js`: sin origen documentado.
- Voces Kokoro: son frases de personajes de otras misiones.

## Canon

- Respetado: Zheng-Hua (Coalición de Praga) contra Eisenmark; dos lunas (Ámbar y Pálida); Cuatro Coronas; excavación de 1919–1920 (`docs/LORE_FUSION_RTS.md`, marcada `[RTS]`).
- **Lin Wei, Mei Xue, Franco, Kara-Su, Vey-Karsen y Skeld no aparecen en ningún archivo de los repositorios.** Lin Wei sólo da nombre al protagonista; los demás no se usan. Falta el documento de lore.
- Orun sí existe: es el reino antiguo bajo las Cuatro Coronas (`docs/PRAGA_KORUNA_IV.md`).

## Límites conocidos

- Una misión. No hay asomarse pegado a la pared (se usa el cambio de hombro), escalar ni puertas que se abran.
- Los guardias no ven al prisionero que huye.
- Rendimiento medido sólo por software; falta probar en un teléfono real.
