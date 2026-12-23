# Equipo de campaña uruguayo

Doce piezas sueltas sacadas de **una sola generación** de Tripo Studio (imagen a 3D, HD v3.1, textura 2K) desde la cuenta del autor del proyecto.

- `equipo_uruguayo.glb`: las doce piezas listas, cada una en su nodo, con una textura compartida. En metros: y = 0 es el borde de arriba (de donde cuelga), z = 0 la cara que apoya en el cuerpo, +z hacia afuera.
- `plancha_original.glb`: la malla tal como salió (compresión meshopt).
- `plancha_referencia.jpg`: la imagen usada.

| Pieza | Triángulos | De lejos | Ancho × alto × fondo (cm) |
|---|---|---|---|
| `u_mochila` (con manta enrollada) | 640 | 177 | 44 × 40 × 21 |
| `u_cantimplora` | 300 | 82 | 19 × 23 × 9 |
| `u_morral` | 260 | 71 | 28 × 27 × 10 |
| `u_marmita` | 320 | 60 | 16 × 16 × 11 |
| `u_mauser` (cartucheras de fusil) | 420 | 78 | 19 × 14 × 7 |
| `u_pistolera` | 280 | 56 | 21 × 27 × 9 |
| `u_cargadores` (subfusil) | 300 | 16 | 24 × 21 × 6 |
| `u_petacas` (cargadores apilados) | 300 | 88 | 17 × 16 × 6 |
| `u_mascara` (tubo de máscara antigás) | 340 | 70 | 17 × 25 × 15 |
| `u_hacha` (zapapico) | 280 | 84 | 32 × 40 × 6 |
| `u_cartucheras` | 320 | 56 | 18 × 14 × 6 |
| `u_municion` (caja metálica) | 240 | 46 | 24 × 18 × 9 |

Para regenerarlas: `MESHOPT=… node operacion-plata/tools/plancha_leer.cjs plancha_original.glb DIR`, `python3 operacion-plata/tools/equipo.py DIR uru`, `MESHOPT=… node operacion-plata/tools/equipo_lejos.mjs uru` y `python3 operacion-plata/tools/equipo_glb.py SALIDA.glb uru`.
