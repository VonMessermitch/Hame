# Mula de carga

Reemplaza al caballo teñido con las orejas agrandadas que hacía de mula.

**Base:** «Animated Rigged Horse With Saddle», de Ayan (https://sketchfab.com/3d-models/animated-rigged-horse-with-saddle-b08743c2c4734fb98a4e0a2f5767c318), CC BY 4.0. Modificado: cuerpo esculpido de nuevo, orejas, crin, cola, ojos, cabezada y pintura propios; sin silla, alforjas ni riendas. El esqueleto (65 huesos) y el galope son del autor, con las articulaciones corridas a las proporciones de la mula. Se publica con la misma licencia y el mismo crédito.

Las proporciones y los colores se miraron en una foto de referencia. La foto no está en el repositorio y no se usó en ninguna textura: todo el pelo está pintado por código.

| Archivo | Qué es |
|---|---|
| `modelos/mula.glb` | El modelo: 19 536 triángulos, 7 mallas, color y relieve de 2048 px |
| `assets/mula/` | Copia lejana, 700 triángulos, textura de 256 px (clave `k_mula`) |
| `tools/mula.py` | Lo que la hace, desde `modelos/caballo.glb` |

## Medidas (metros; el archivo mira a −x, suelo en y = 0; en el juego, con los ejes de `k_mula`, el frente es +z)

| | |
|---|---|
| Alzada a la cruz | 1,44 |
| Lomo donde apoya la carga | 1,40 a 1,42 |
| Grupa | cerca de 1,45 |
| Punta de las orejas | 1,99 |
| Largo de hocico a cola | 2,25 |
| Ancho del cuerpo | 0,50 en lo más ancho; 0,43 en los flancos, a 1,15 de alto |
| Vientre | 0,79 |
| Argolla de abajo de la cabezada, en reposo | alto 1,305; 0,99 hacia adelante |

Mallas: `mula_pelo` (material `Material.001`, el mismo nombre que en el caballo, para que siga andando el tinte), `mula_cascos`, `mula_crin`, `mula_mechon`, `mula_ojos`, `cabezada`, `cabezada_aros`.

## Rehacerla

    python3 tools/mula.py                       # modelos/mula.glb, cerca de un minuto y medio; da siempre el mismo archivo
    python3 -I tools/sketchfab.py modelos mula  # copia lejana y entrada k_mula en assets/originales.json
    python3 build.py

Necesita numpy, scipy, pillow, xatlas y fast-simplification. Las proporciones están en `MARCAS` (punto del caballo y punto de la mula), los músculos en `BULTOS`, los colores en `pelaje`.

## Límites

- El galope es el del caballo. El paso lo escribe `src/92b_mulas.js`.
- Con zancada de 0,70 los cascos delanteros se despegan hasta 6 cm en las puntas del apoyo; con 0,55, hasta 4 cm.
