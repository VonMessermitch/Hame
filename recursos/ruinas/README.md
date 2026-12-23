# Coberturas y ruinas

Diez piezas reutilizables sacadas de **una sola generación** de Tripo Studio (imagen a 3D, HD v3.1, textura 2K) desde la cuenta del autor del proyecto.

- `ruinas.glb`: las diez piezas listas, cada una en su nodo, con una textura 2048 compartida. Medidas en metros, base en y = 0.
- `plancha_original.glb`: la malla tal como salió (197.720 triángulos, compresión meshopt).
- `plancha_referencia.jpg`: la imagen usada, sin el alambre de púa del erizo.

| Pieza | Triángulos | Ancho × alto × fondo (m) |
|---|---|---|
| `r_escombros` | 1300 | 3.0 × 1.4 × 3.3 |
| `r_adoquines` | 900 | 1.9 × 0.8 × 2.0 |
| `r_carga` | 1100 | 2.4 × 1.6 × 2.1 |
| `r_carro` | 1200 | 3.3 × 1.6 × 1.0 |
| `r_bolsas` | 760 | 4.7 × 1.1 × 2.5 |
| `r_muebles` | 1100 | 2.0 × 2.0 × 1.5 |
| `r_erizo` | 300 | 1.2 × 1.5 × 1.4 |
| `r_esquina` | 900 | 3.9 × 2.6 × 4.0 |
| `r_muro` | 640 | 5.2 × 1.4 × 0.7 |
| `r_silla` | 320 | 0.5 × 1.1 × 0.6 |

Para regenerarlas: `MESHOPT=… node operacion-plata/tools/plancha_leer.cjs plancha_original.glb DIR` y `python3 operacion-plata/tools/plancha.py DIR`. En Operación Plata, los choques y las coberturas de cada pieza están en `operacion-plata/assets/plancha/plancha.json`.
