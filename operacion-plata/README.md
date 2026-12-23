# Operación Plata: El río se tiñe de acero

FPS de historia alternativa para Android en horizontal. Montevideo, 18 de septiembre de 1938. Un solo archivo, `index.html`, sin red.

- **Armar:** `python3 operacion-plata/build.py`
- **Sonidos:** `python3 operacion-plata/tools/audio.py` (necesita ffmpeg; `snd/` no está en git)
- **Voces:** `python3 operacion-plata/tools/voces.py CARPETA_KOKORO`
- **Modelos:** `node operacion-plata/tools/hornear.cjs` vuelve a hornear el inventario 3D en `assets/`
- **Exportar lo nuevo:** `node operacion-plata/tools/exportar.cjs` guarda los modelos hechos para el juego como GLB con animaciones (ver `recursos/montevideo/`)
- **Código:** `src/`, en orden numérico. Los nueve capítulos están en `src/90_capitulos.js`; los mapas, en `src/85_mapas.js`.
- **Fichas para Tripo:** `docs/TRIPO.md`

Teclado: WASD, ratón, Mayús corre, E usa, R recarga, C agacha, G granada, Q arma, V cámara, P pausa.

## De dónde sale cada cosa
| Parte | Origen |
|---|---|
| Acorazado, destructor, lancha, hidroavión | inventario |
| Tanque, auto blindado, camión, Crossley, Vickers, antitanque, cañones | inventario |
| Caballo, MG 08, fusil, subfusil, pistola, fusil ametrallador, granada | inventario |
| Soldados (FPSC), tres cascos, brazos en primera persona | inventario, repintados por facción |
| Nidos, parapetos, erizos, alambradas, ruinas, palmeras, puente, faro, iglesia, fábrica | inventario |
| Citroën-Kégresse P-28, edificios, tranvías, rambla, estación, Palacio | código (`src/25_arquitectura.js`, `src/85_mapas.js`) |

## Qué está condensado
El documento de diseño pide entre 90 y 110 minutos; esta es una prueba corta de las mismas nueve secuencias. Las armas son las del inventario con nombres de época: el «Mauser» usa la malla del Lebel y el «Bergmann» la del Danuvia. El acorazado es un solo modelo para el Rivadavia y el Moreno.

## Créditos
Están en el menú del juego (`CREDITOS`, en `src/80_ui.js`) y en `../docs/CREDITOS_MODELOS.md`.
