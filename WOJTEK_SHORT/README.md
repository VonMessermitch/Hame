# Wojtek · el oso que fue a la guerra

Microdocumental vertical de 74,75 s (1080×1920, 24 cuadros por segundo), animado en 3D con el motor del repositorio y pintado cuadro por cuadro.

| Carpeta | Contenido |
|---|---|
| `exports/` | `wojtek_sin_voz.mp4` (música, efectos, textos y subtítulos), portada y textos de publicación |
| `research/` | Investigación con fuentes; hechos, testimonios y leyendas por separado. Créditos y licencias |
| `script/` | Guion con tiempos, dirección y prompt de voz |
| `storyboard/` | 28 tomas, prompts por escena, continuidad del oso, láminas |
| `images/` | Un cuadro limpio por toma, listo para otra edición |
| `video_clips/` | Cada toma sin textos ni sonido |
| `audio/` | Música, efectos, mezcla e instrumentos en FLAC |
| `subtitles/` | SRT en español |
| `editing/` | Todo el proyecto: escenas, modelos, texturas, cielos, gorra, filtro, música y montaje |

**El video con las dos voces no está aquí** porque el repositorio es público y son voces de personas reales. Se entrega aparte.

## Rehacerlo

```bash
cd editing
gcc -O3 -march=native -ffast-math -fopenmp pincel.c -o pincel -lm   # filtro de pintura
python3 rueda.py t01,t02,...,t28 2     # filma y pinta (cuadros/); t00 son los 12 cuadros previos a t01, para el bucle
python3 afinacion.py && python3 musica.py ../audio/musica.wav && python3 efectos.py ../audio/efectos.wav
python3 mezcla.py                      # con voz solo si existen audio/voz_privada/n01..n11.wav
python3 monta.py ../exports/wojtek_sin_voz.mp4 ../audio/mezcla_sin_voz.wav
python3 subtitulos.py
python3 entrega.py                     # cuadros limpios, clips mudos, láminas y portada
python3 ../../ESTUDIO_SHORTS/herramientas/revisa.py ../exports/wojtek_sin_voz.mp4 ../storyboard/revision
```

El método, las herramientas generales y los agentes están en [`ESTUDIO_SHORTS/`](../ESTUDIO_SHORTS/README.md).

Hace falta Node con Playwright, Python con numpy, scipy y Pillow, FFmpeg y gcc.

## Piezas que sirven para otros trabajos

- **`editing/pincel.c`**: vuelve pintura cualquier video. Unos 0,4 s por cuadro de 810×1440.
- **`editing/gorra/`**: gorra polaca de campaña, caqui (la del video) y con camuflaje puma (posguerra). Generador y GLB. En `tomas.js` se cambia con `tela: 'puma'`.
- **`editing/estudio.js`**: soldado con esqueleto propio, manos por cinemática inversa y prendas intercambiables; oso con marchas sin arrastre, crecimiento de cachorro a adulto y pesos corregidos.
- **`editing/lugares.js`**: suelos, pasto, humo, lluvia, brasas, cajones, camión, pieza de 25 libras y relieve real.
- **`editing/mapa.py`**: mapa de viaje ilustrado con ruta animada.
- **`editing/musica.py`**, **`audio/instrumentos/`**: orquesta de cámara en Python con muestras libres afinadas.
- **`editing/monta.py`**: fundidos a pincelada y subtítulos palabra por palabra.
