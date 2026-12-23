# El último hombre de Torch

Corto de 2:06 filmado con el motor del juego. No forma parte del juego: `index.html` no cambia.

| Archivo | Qué es |
|---|---|
| `guion.js` | las seis escenas y el título, toma por toma. `seg(t)` espera al segundo `t`; `CORTES` dice cuánto se recorta en el montaje |
| `reparto.js` | uniformes de 1942, casco M1, bandera de 48 estrellas, sombrero, habano y el mapa (mar, playa, aldea y loma) |
| `captura.py`, `captura.js` | movimientos sacados de video |
| `voces.json`, `voces.py`, `voz/` | los 21 diálogos |
| `musica.py` | la música original, nota por nota |
| `grado.txt` | el color (filtro de ffmpeg) |

## El habano del sargento

`habano(e, enMano)` sigue el flujo de fumar de las otras cinemáticas (`pucho` + `CINE.pitada`). `aLaBoca(e, c)`: la mano sube, pita y lo deja apretado entre los dientes. Con el habano puesto la mandíbula se abre un tercio, la punta se mueve con cada sílaba y `c.rueda()` lo pasa a la otra comisura. Se llama siempre después de `CINE.actor`. La boca de cada cuerpo está en `BOCA_`.

## Captura de movimiento

`captura.py` convierte los puntos de MediaPipe (pose 3D, malla facial y manos, 24 cuadros por segundo) en curvas de huesos, y `captura.js` las guarda. `capta(e, 'gira')` suma giro, inclinación, ladeo y mandíbula a la cabeza; `brazoCap(e, 'R', 'disparo')` y `manoAla(e, seg)` mueven el brazo con la cinemática inversa del juego.

| Curva | Gesto | Dónde se usa |
|---|---|---|
| `alza` | la cara sale de abajo del ala | el fósforo |
| `ala` | mano al ala y cabeza ladeada | el sombrero del final |
| `gira` | giro lento de cabeza | mirando la ventana |
| `aprieta`, `habla` | habla con el habano entre los dientes | diálogos |
| `disparo` | saca y tira desde la cadera | el tiro a la ventana |

Los párpados no se pasan: el modelo no tiene esos huesos.

`subtitulos.py` hace los subtítulos grandes del pase final (el comando de ffmpeg está en su encabezado).

`pista_ref.py` arma una versión de uso personal con la música de un video de referencia. Ese audio no está en el repositorio.

## Volver a filmar

```
python3 -I musica.py CARPETA_VSCO CARPETA_GUITARRA musica.wav
bash filma.sh musica.wav salida.mp4            # 1920x1080
bash filma.sh musica.wav prueba.mp4 1280 720
```

Para ver solo algunos momentos: `bash arma.sh` y después `node ../../tools/graba_cine.cjs --cap 1 --guion torch.js --voces voz --fotos 10,45.5 --sal carpeta`.

## Créditos

- Orquesta: [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), CC0. Guitarra: FreePats Spanish Classical Guitar, CC0.
- Voces: sintetizadas con Fish Audio. El sargento es un personaje original; no imita la voz ni la cara de ningún actor.
- Modelos, texturas y efectos: los del juego, con los créditos que ya figuran en el repositorio.
