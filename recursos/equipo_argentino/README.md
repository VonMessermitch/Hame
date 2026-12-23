# Equipo de campaña argentino

Doce piezas sueltas sacadas de **una sola generación** de Tripo Studio (imagen a 3D, HD v3.1, textura 2K) desde la cuenta del autor del proyecto.

- `equipo_argentino.glb`: las doce piezas listas, cada una en su nodo, con una textura 2048 compartida. En metros: y = 0 es el borde de arriba (de donde cuelga), z = 0 la cara que apoya en el cuerpo, +z hacia afuera.
- `plancha_original.glb`: la malla tal como salió (196.150 triángulos, compresión meshopt).
- `plancha_referencia.jpg`: la imagen usada, sin el alambre suelto de la marmita.

| Pieza | Triángulos | De lejos | Ancho × alto × fondo (cm) |
|---|---|---|---|
| `e_mochila` | 620 | 171 | 39 × 42 × 20 |
| `e_morral` | 220 | 35 | 27 × 27 × 8 |
| `e_cartuchera` | 420 | 126 | 20 × 12 × 5 |
| `e_cantimplora` | 280 | 80 | 15 × 21 × 8 |
| `e_marmita` | 320 | 72 | 21 × 16 × 11 |
| `e_pala` | 280 | 78 | 20 × 50 × 8 |
| `e_cargadores` | 260 | 61 | 20 × 26 × 7 |
| `e_antigas` | 240 | 34 | 27 × 28 × 11 |
| `e_prismaticos` | 460 | 96 | 15 × 19 × 6 |
| `e_caja` | 200 | 56 | 20 × 18 × 10 |
| `e_bolso` | 260 | 75 | 30 × 26 × 11 |
| `e_pistolera` | 284 | 75 | 18 × 25 × 6 |

Para regenerarlas: `MESHOPT=… node operacion-plata/tools/plancha_leer.cjs plancha_original.glb DIR`, `python3 operacion-plata/tools/equipo.py DIR`, `MESHOPT=… node operacion-plata/tools/equipo_lejos.mjs` y `python3 operacion-plata/tools/equipo_glb.py SALIDA.glb`.
