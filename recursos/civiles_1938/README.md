# Civiles de 1938

Cuatro personas inventadas para las misiones de ciudad de «Operación Plata». Origen: Tripo Studio, desde la cuenta del autor del proyecto, en una sola generación (`plancha_original.glb`, sin tocar).

| Persona | Nodo | Alto | Triángulos | Corte liviano (`_l`) |
|---|---|---|---|---|
| Joven de cárdigan | `tr_joven` | 1,64 m | 23.152 | 4.998 |
| Señora del chal | `tr_senora` | 1,60 m | 24.254 | 5.000 |
| Nene de unos diez años | `tr_nene` | 1,36 m | 25.368 | 5.000 |
| Obrero de gorra | `tr_obrero` | 1,75 m | 21.798 | 5.000 |

`civiles_1938_tripo.glb` es el mismo archivo que `operacion-plata/modelos/tripo_civiles.glb`: 8 mallas, un material y una textura de 2048 x 2560. Miran a +z, con los pies en y = 0 y en metros.

## Qué se corrigió

- **Todos:** cara con lugar propio en la textura y ojos, cejas y boca rehechos; cabeza y manos más lisas; corte liviano hecho de nuevo respetando las costuras; altura de giro de la cabeza ajustada para que no tuerza la boca ni arrastre la ropa.
- **Joven:** boca definida; sin los rulos sueltos en forma de argolla.
- **Señora:** brillo en los ojos; sin el mechón suelto.
- **Nene:** ojos parejos, párpados, cejas y boca; dedos marcados en las manos.
- **Obrero:** ojos abiertos y parejos; piel menos roja; cuello sin manchas; bigote definido.

## Cómo rehacerlo

Desde `operacion-plata/`, con Python (numpy, scipy, Pillow) y el paquete `meshoptimizer` de npm:

```
MESHOPT=<carpeta de meshoptimizer> node tools/plancha_leer.cjs ../recursos/civiles_1938/plancha_original.glb DIR
MESHOPT=<carpeta de meshoptimizer> python3 tools/tripo_civiles.py DIR
```

Escribe `modelos/tripo_civiles.glb` y sus entradas en `assets/tripo.json`. Los rasgos de cada cara están en la tabla `CARA` de `tools/tripo_caras.py`.
