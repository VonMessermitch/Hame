# Estudio de música

Motor para componer folclore con instrumentos reales grabados: dos guitarras criollas, acordeón y contrabajo.

- `litoral.py`: el motor. Afinación por muestra, cuerdas que se cortan entre sí, rasguido, chasquido, ligados, fuelle con volumen y brillo, botones, apoyaturas, mordentes, sacudida de fuelle, sala y nivel final (-14 LUFS).
- `once_leguas.py`: pieza de ejemplo. `python3 once_leguas.py salida.wav --pistas`
- `prepara.py`: rehace el banco de `instrumentos/` y mide la afinación.
- `temas/`: las piezas terminadas, la mezcla y cada instrumento por separado.

## «Once leguas al río»

Chamamé instrumental **original**, 3:00, mi menor con estribillo en mi mayor. Es un homenaje al «Kilómetro 11» de Tránsito Cocomarola (música) y Constante Aguer (letra): toma el aire, el ritmo y la instrumentación del género. La melodía y el arreglo se escribieron de cero. No es una versión ni usa grabaciones del original.

## Afinación del acordeón

El acordeón tiene dos lengüetas por nota, separadas entre 15 y 28 cents. El banco afina sólo la de arriba y deja el conjunto bajo. Ahora se afina el centro de las dos. La misma corrección está en `ESTUDIO_SHORTS/herramientas/orquesta.py` y en `operacion-plata/tools/zamba.py`. Los temas ya exportados no se cambiaron.

## Muestras

| Instrumento | Fuente | Licencia |
|---|---|---|
| Guitarra | [Spanish Classical Guitar](https://freepats.zenvoid.org/Guitar/acoustic-guitar.html), roberto@zenvoid.org, FreePats | CC0 |
| Acordeón | [Button Accordion HN](https://freepats.zenvoid.org/Organ/accordion.html), Jeff Stauffer y michael02022, FreePats | CC0 |
| Contrabajo | [Double Bass 2012, pizzicato](https://theremin.music.uiowa.edu/MISDoubleBass2012.html), Universidad de Iowa | uso libre, sin restricciones |
