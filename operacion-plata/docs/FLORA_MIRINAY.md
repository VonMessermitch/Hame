# Flora del río Miriñay, agosto

`src/94s0_flora_mirinay.js`. Todo modelado por código, con una sola lámina de 2048 px pintada en canvas; sin modelos ni imágenes de terceros. Usa los pinceles y piezas de `94q8_flora_cuyo.js`. La ficha de cada especie está en `FLORA_MIR_FICHA`.

## Especies

GBIF: registros argentinos en el recuadro 28,7° a 30,3° S y 57,3° a 58,4° O, que contiene el río pero es bastante más grande que él. Triángulos: fina (dos siluetas, si son distintas) / lejana.

| Clave | Especie | Dónde va | GBIF | Triángulos |
|---|---|---|---|---|
| `sauce` | Sauce criollo, *Salix humboldtiana* | Galería, orilla | 7 | 1246 / 110 |
| `ceibo` | Ceibo, *Erythrina crista-galli* | Galería, orilla | 4 | 1008 / 90 |
| `laurel` | Laurel de río, *Nectandra angustifolia* | Galería, alto | 3 | 1376 / 114 |
| `mataojo` | Mataojo, *Pouteria salicifolia* | Galería, orilla | 3, uno en «RP 23, cruce Río Miriñay» | 1506 / 180 |
| `curupi` | Curupí, *Sapium haematospermum* | Galería y campo | 23 | 972 / 90 |
| `tacuara` | Tacuaruzú, *Guadua chacoensis* | Galería, alto | 4 | 2240 y 1760 / 168 |
| `pindo` | Pindó, *Syagrus romanzoffiana* | Galería, alto | 2 | 574 / 74 |
| `sarandi` | Sarandí blanco, *Phyllanthus sellowianus* | Orilla y estero | 9, uno en el río Miriñay | 176 y 160 / 10 |
| `espinillo` | Espinillo, *Vachellia caven* | Campo | 17 | 1350 / 180 |
| `nandubay` | Ñandubay, *Prosopis affinis* | Campo | 13 | 1104 / 90 |
| `caranday` | Caranday, *Copernicia alba* | Campo, en grupos | 5 | 392 / 44 |
| `cortadera` | Cortadera, *Cortaderia selloana* | Pajonal | 1, más la tesis [2] | 48 / 6 |
| `pajabrava` | Paja brava, *Coleataenia prionitis* | Pajonal | 12 | 42 / 4 |
| `pajacolorada` | Paja colorada, *Andropogon lateralis* | Campo y borde del pajonal | 9, más la tesis [2] | 24 / 4 |
| `piri` | Pirí, *Cyperus giganteus* | Estero | 4, uno en «Laguna Iberá, nacientes del Miriñay» | 234 / 84 |
| `junco` | Junco, *Schoenoplectus californicus* | Estero | 5 | 32 / 6 |
| `camalote` | Camalote, *Pontederia crassipes* y *P. azurea* | Estero y río | 5 y 11 | 240 / 20 |
| `repollito` | Repollito y helechitos, *Pistia*, *Salvinia*, *Azolla* | Estero | 5, 2 y 1 | 100 / 8 |

Aparte, `manchon` (8 triángulos) es el pajonal de lejos: no es una especie. Los claveles del aire (*Tillandsia recurvata*, 8 registros; *T. aeranthos*, 1) y las lianas van sobre los árboles; los líquenes, pintados en la corteza.

## Fuentes

1. [GBIF](https://www.gbif.org/occurrence/search?country=AR&decimal_latitude=-30.3,-28.7&decimal_longitude=-58.4,-57.3), registros de herbario y observaciones, consultados especie por especie. Las coordenadas de varios son aproximadas.
2. C. E. Maidana, [tesis doctoral, UBA, 2025](https://ri.agro.uba.ar/files/download/tesis/doctorado/2025maidanacarlosemilio.pdf): vegetación entre el Miriñay y el Aguapey. Bañados con *Cortaderia selloana*; pajonales con *Andropogon lateralis*; montes y selvas en galería en las márgenes.
3. [«Heliornis fulica en el sur de Corrientes»](https://nuestrasaves.avesargentinas.org.ar/index.php/home/article/download/694/694), 1987: bajada en canoa por el Yaguarí y el Miriñay, «rodeados de sabanas, pajonales, y sobre todo de selvas en galería».
4. [Río Miriñay, Wikipedia](https://es.wikipedia.org/wiki/R%C3%ADo_Miri%C3%B1ay): llanura aluvial de muy poca pendiente, con bañados en las márgenes.
5. Wikipedia en español para porte y caída de hoja de [ceibo](https://es.wikipedia.org/wiki/Erythrina_crista-galli), [mataojo](https://es.wikipedia.org/wiki/Pouteria_salicifolia), [ñandubay](https://es.wikipedia.org/wiki/Prosopis_affinis), [espinillo](https://es.wikipedia.org/wiki/Vachellia_caven), [curupí](https://es.wikipedia.org/wiki/Sapium_haematospermum) y [caranday](https://es.wikipedia.org/wiki/Copernicia_alba).

## Sin confirmar

- No se encontró un listado de especies del tramo exacto ni de 1939. Los registros prueban que la especie está en la zona, no cuánto abunda: la densidad y el lugar de cada una son APROXIMACIÓN.
- El estado en agosto (hojas amarillas del ceibo y del curupí, brote del sauce, primeros pompones del espinillo, juncos secos) y las medidas de las especies que no están en [5] son APROXIMACIÓN.
- La liana es genérica, sin especie asignada.
- Quedaron afuera: timbó (sin registros en el recuadro), irupé (solo en el Iberá, cerca de 28,7° S), yatay (tres registros, todos de Paso de los Libres), ingá (uno, en Monte Caseros), algarrobo negro (uno, sobre la RP 23 cerca del Miriñay), tala y totora (pocos registros).

## Uso

Después de fijar `MUN.alt` y `MUN.tapa`, y antes de `hacerNav`:

```js
const F = floraMir({ lim: MUN.lim, agua: 0, amb: (x, z) => ({ galeria, pajonal, estero, campo }), libre: (x, z, r) => true, n: 1, noche: 0 });
plantaMir('laurel', x, z, 1.1);        // quinto dato opcional: altura; si falta, la del suelo
```

- Devuelve `especies` (cantidad de cada una), `cuenta`, `camalotes`, y `tri` y `dibujos`, que son lo visible en ese momento, sin sombras.
- `camalotes` es una lista de `{ x, z, g }`. Se mueven cambiando `g.position`; `x` y `z` son solo el lugar inicial. Todas las balsas salen en un solo dibujo.
- `noche: 1` acorta las distancias de dibujo. La luz la pone `hora()`.
- Los árboles, salvo los que se plantan después de `hacerNav`, cuentan para la navegación. Todos llevan caja de tronco; solo los gruesos ofrecen cobertura.
- Si el mapa asigna `MUN.tapa` después de `floraMir`, borra el ocultamiento del pajonal.

**Vista en el pajonal.** Pasados los 16 m, la IA no ve al que está agachado adentro ni al que queda detrás de más de 5 m de paja más alta que la línea de mirada. El que tira se delata por 2 segundos. No frena balas.

## Rendimiento

Mapa sintético de 400 × 400 m, calidad media, solo la flora y sin contar sombras. Última medición, en dos vistas:

| Vista | Dibujos | Triángulos |
|---|---|---|
| Orilla | 32 | 156.492 |
| A lo largo del río | 29 | 177.016 |

La segunda pasa el objetivo de 160.000. Con el pase de sombras, la flora sumó 55 y 50 dibujos en esas mismas vistas. No se midió en un teléfono.
