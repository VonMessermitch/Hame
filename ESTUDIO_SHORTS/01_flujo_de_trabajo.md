# Flujo de trabajo de un corto

Nueve pasos. Cada uno termina con algo que se puede mirar, y no se pasa al siguiente sin ese algo.

| # | Paso | Quién (agente) | Sale | Se aprueba cuando |
|---|---|---|---|---|
| 1 | **Idea y promesa** | `creador-de-shorts` | Una frase y la pregunta del gancho | Se entiende sin explicarla |
| 2 | **Investigación** | `shorts-investigador` | Tabla: hecho, testimonio, discutido o leyenda | Cada frase del guion tiene fuente |
| 3 | **Gancho y guion** | `shorts-guion-y-ganchos` | Guion con tiempos | Leído en voz alta, entra en el tiempo |
| 4 | **Voz** | `shorts-sonido` | Frases grabadas o sintetizadas, con permiso | Lo que se oye coincide con lo escrito |
| 5 | **Tiempos** | `shorts-montaje-y-revision` | `corto.json` y `palabras.json` | Cada corte cae en un cuadro exacto |
| 6 | **Dirección y láminas** | `shorts-direccion-visual` | Un cuadro quieto por toma | Se entiende la historia sin sonido |
| 7 | **Tomas** | `shorts-direccion-visual` | Cuadros o videos por toma | Mirados de a uno: manos, ojos, pies, uniones |
| 8 | **Música, efectos y mezcla** | `shorts-sonido` | `mezcla.wav` | -14 LUFS; voz 9 dB o más sobre el fondo |
| 9 | **Montaje y revisión** | `shorts-montaje-y-revision` | MP4 e informe | Se miró el archivo **exportado** |

## Orden que ahorra tiempo

1. **La voz manda.** Grabarla antes que las imágenes: fija la duración real de cada toma.
2. **Láminas chicas antes que el rodaje largo.** 405×720, tres instantes por toma. Un error visto ahí cuesta segundos; visto al final, volver a filmar.
3. **Revisar uniones y acercamientos al tamaño final** antes de filmar todo. En Wojtek, una rendija en el cuello del oso no se veía en chico y obligó a repetir ocho tomas ya listas.
4. **Montar con huecos grises.** `monta.py` completa lo que falta en gris: el ritmo se juzga desde el primer día.
5. **Filmar primero lo que más dudas da.**

## Comandos

```bash
cd ESTUDIO_SHORTS/herramientas
pip install numpy scipy pillow faster-whisper      # más ffmpeg y gcc
python3 nuevo.py ../../MI_CORTO "Título"           # carpeta con plantillas
python3 palabras.py ../../MI_CORTO/corto.json      # tiempos de cada palabra
python3 mezcla.py   ../../MI_CORTO/corto.json ../../MI_CORTO/audio/mezcla.wav
python3 monta.py    ../../MI_CORTO/corto.json --foto 0,1,2 /tmp/fotos
python3 monta.py    ../../MI_CORTO/corto.json ../../MI_CORTO/exportado/corto.mp4 ../../MI_CORTO/audio/mezcla.wav
python3 subtitulos.py ../../MI_CORTO/corto.json ../../MI_CORTO/subtitulos/corto.srt
python3 revisa.py   ../../MI_CORTO/exportado/corto.mp4 ../../MI_CORTO/revision ../../MI_CORTO/corto.json
```

`ejemplo/hazlo.py` hace todo eso con tres imágenes quietas, sin voces.

## Lo que nunca se hace
- Clonar o usar una voz sin permiso de esa persona, ni subirla al repositorio.
- Decir "terminado" porque el comando no dio error.
- Usar modelos sacados de juegos, música comercial o imágenes sin licencia.
- Presentar una recreación como imagen de época.
