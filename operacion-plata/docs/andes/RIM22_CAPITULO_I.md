# El paso de los Andes · capítulo I: fuentes, mapas y licencias

**Historia alternativa.** La guerra, la batalla del Potrero Escondido, los personajes y las órdenes son inventados. El aviso sale al empezar la misión 1 y en el menú.

## Qué es verdadero y qué no

| Dato | Estado | Fuente |
|---|---|---|
| El RIM 22 se creó por decreto del 26-12-1939, con vigencia el 1-1-1940. El guion original decía 22-12. | VERIFICADO (prensa) | [Diario de Cuyo, 80 años](https://diariodecuyo.com.ar/columnasdeopinion/Los-80-anos-del-regimiento-que-es-parte-de-San-Juan-20201023-0124.html), [aniversario 2022](https://diariodecuyo.com.ar/columnasdeopinion/Nuevo-aniversario-del-RIM-22-junto-al-pueblo-sanjuanino-20221027-0103.html) |
| Las instalaciones de Marquesado se inauguraron el 24-10-1940. | VERIFICADO (prensa) | [Tiempo de San Juan](https://www.tiempodesanjuan.com/sanjuan/2018/10/25/el-dim-22-cumpli-78-aos-podra-recuperar-su-histrico-nombre-234459.html) |
| Que el regimiento estuviera en Marquesado en enero de 1939 | FICTICIO (licencia) | — |
| El aluvión del 10-1-1934 cortó el Trasandino, que reabrió en 1944. Por eso la vía está muerta en marzo de 1939. | VERIFICADO | [Memoria Chilena](https://www.memoriachilena.gob.cl/602/w3-article-100607.html), [Univ. de Mendoza](https://um.edu.ar/ojs2019/index.php/RUM/article/view/106/126) |
| Casuchas del Rey (refugios de correo coloniales) en el camino a Chile | VERIFICADO; la forma del modelo es una APROXIMACIÓN | [Los Andes](https://www.losandes.com.ar/sociedad/un-recorrido-a-traves-del-patrimonio-de-las-cuevas/), [Mendoza Post](https://www.mendozapost.com/sociedad/casuchas-del-rey-arquitectura-notas-entrevista-victor-ramos/) |
| «Potrero Escondido» | El lugar elegido es real (quebrada de Matienzo). Lo que pasa ahí es FICTICIO. | OpenStreetMap |
| Estación de Las Cuevas, campamentos, puesto y defensas | FICTICIO, sin reproducir instalaciones militares actuales | — |

## Los mapas

No se copió ni se calcó Google Maps ni Street View: sus términos no lo permiten. En su lugar se usaron datos abiertos del mismo terreno:

- **Alturas**: Terrain Tiles (Mapzen/Tilezen, AWS Open Data; SRTM y otras).
- **Ruta, vía, arroyos, laguna y sendas**: © colaboradores de OpenStreetMap, ODbL.
- `tools/andes22_relieve.py` baja y reduce los datos; el resultado es `src/12d_andes22_relieve.js`.
- Escala **1:6** en planta y en altura: las formas y proporciones son las reales, pero las distancias son seis veces menores para poder recorrerlas a pie.

| Misión | Terreno | Altura |
|---|---|---|
| 1 | Marquesado, San Juan, con las sierras al fondo | 714 m |
| 2 | Las Cuevas y la boca de la quebrada de Matienzo | 3.190 m |
| 3 y 4 | Quebrada de Matienzo, con su laguna | 3.387 m |

El relieve actual puede diferir en detalles del de 1939 (ruta moderna, cauces).

## Pendiente de confirmar

- El guion llama a Roldán «soldado» en los capítulos I y II, y «cabo» en la misión 11. En el juego es soldado.
- Los uniformes argentinos y chilenos son los que ya había en el juego, por decisión del autor.
