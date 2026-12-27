# Esqueletos y animación: auditoría y arreglos

## En pocas palabras

Los modelos y sus huesos estaban bien hechos. Lo que fallaba era el código que los mueve: la mano no respetaba el giro con que cada animación agarra el arma, el codo y el muslo a veces daban media vuelta en un cuadro, la rodilla de los caídos podía doblarse al revés y algunas capturas traían las piernas torcidas de costado. Eso se corrigió sin cambiar modelos, caras, pesos, nombres, jerarquía ni clips. Las manos en primera persona no se tocaron.

No quedó perfecto: en las peleas todavía hay latigazos de brazos (bajaron cerca de un tercio) y los caídos siguen hundiendo un poco las suelas. Está detallado abajo.

## Cómo está armado

- **Soldados.** 63 huesos (`HUE`, `src/40_soldados.js`): los 53 de siempre, con el mismo número, y 10 de la cara al final. Con más de 64 la textura de matrices se cuadruplica. No usan AnimationMixer: `posar()` calcula la pose en cada cuadro. Los huesos apuntan a −Y; la rodilla dobla en +X y el codo en −X. En las piernas, 1 es la derecha y 2 la izquierda.
- **Orden de una pose.** Marcha o clip → cadera → piernas (`dosHuesos`) → pie clavado (`clavaPie`, `plantaPie`) → torso → brazos llevados por el arma (`brazos`) → brazos fuera del torso (`libraBrazos`).
- **Tomas de cuerpo entero.** `poseToma` (`src/40d_tomas.js`). **Caídos:** `munieco` (`src/41b_peso.js`).
- **Primera persona.** Dos manos de 19 huesos y 2.123 vértices cada una (`src/35_manos.js`).

## Inventario

Completo en `docs/rig/inventario.json`: huesos, pivotes, largos, pesos, y duración, bucle y saltos de cada clip.

| | Cantidad | Resultado |
|---|---|---|
| Mallas de soldado revisadas | 49 entradas, 34 uniformes | Pesos, índices, matrices y huesos sin fallas |
| Marchas / tomas / clips de nivel 17 | 70 / 157 / 188 | Sin NaN, sin giros mal normalizados, ninguno falta |
| Manos en primera persona | 2 | Pesos, índices y matrices sin fallas. Sin cambios |

- El uniforme `sal` no se pudo medir: su modelo no estaba cargado durante la prueba.
- **Caballos, mulas y demás animales no se auditaron.**
- Pliegues: al doblar rodilla, codo, cadera, hombro, tobillo y muñeca se midió cuánto grosor conserva la malla. La mediana queda entre 0,90 y 1,13. El peor vértice baja a 0,55 (rodilla uruguaya a 110°) y a 0,62 (codo argentino a 110°). No alcanza para justificar un cambio de pesos.

![Pivotes](rig/pivotes.jpg)

## Fallos, por impacto

Causas del manual: A pivote o pose de base, B pesos, C clip o adaptación del clip, D código en ejecución, E exportación.

| # | Fallo | Causa |
|---|---|---|
| 1 | Manos giradas respecto del empuñe: la muñeca tenía un tope único que se gastaba en la torsión | D |
| 2 | Codo y muslo que daban media vuelta en un cuadro cuando el plano del IK quedaba indefinido | D |
| 3 | Rodilla al revés en los caídos (hasta 128 cuadros seguidos) | D |
| 4 | Huesos deformados hasta un 8 %: `girarMundo` leía el giro de una matriz con escala despareja | D |
| 5 | Muslo torcido hasta 56° en capturas adaptadas de otro esqueleto | C |
| 6 | Sacudón de cadera y patinada en marchas usadas dentro de cinemáticas | D |

No se encontraron fallos de tipo A, B ni E que justificaran tocar los modelos.

## Antes y después

Medido con `tools/auditoria_rig.cjs`: mismo azar, paso fijo de 1/30 s y piso parejo. Son promedios de cada grupo; donde dice p95, el promedio de los p95.

| Medida | Antes | Después |
|---|---|---|
| Mano izquierda girada del empuñe, estados de juego | 39,6° | 9,7° |
| Mano derecha girada del empuñe, estados de juego | 11,2° | 3,0° |
| Saltos de un cuadro por prueba, estados de juego | 2,14 | 0,85 |
| Rodilla al revés en caídos, cuadros por caída | 14,9 | 0 |
| Rodilla de costado en caídos, p95 | 16,5° | 1,1° |
| Rodilla de costado en tomas, p95 | 10,2° | 1,5° |
| Hueso deformado, peor caso | 8,3 % | 0 |
| Pie que patina en marchas, p95 | 57,7 cm/s | 26,3 cm/s |
| Sacudón de cadera en `l_pique` | 12,8 g | 1,9 g |

**En peleas reales** (18 peleas, misiones 5, 8 y 12 con 6 semillas, unos 39.000 cuadros por versión), saltos por soldado y por minuto:

| | Antes | Después |
|---|---|---|
| Brazos | 62,1 | 37,1 |
| Muslos | 9,2 | 1,7 |
| Rodillas | 5,2 | 5,3 (sin mejora) |

Hay que comparar siempre muchas peleas: cualquier cambio desvía la acción y una sola corrida engaña. La misión 5 sola llegó a dar 85 → 129 con un guion de prueba y 94 → 63 con otro.

**Costo por soldado y cuadro:** 0,031 → 0,032 ms quieto; 0,036 → 0,036 caminando; 0,039 → 0,040 corriendo; 0,028 → 0,027 apuntando. Está dentro del ruido. Medido en computadora, no en un teléfono.

![Manos, por pares: antes a la izquierda y después a la derecha](rig/manos_antes_despues.jpg)
![Piernas y caídos, arriba antes y abajo después](rig/piernas_antes_despues.jpg)

En los caídos la mejora se mide, pero en la lámina casi no se ve.

### Lo que empeoró

- **Muñeca más torcida:** p95 de 55° a 68° en estados de juego, con un máximo de 123°. Es el giro que piden los clips y que antes se recortaba. Una primera versión llegaba a 158° y estrangulaba el puño de la manga izquierda (de costado con subfusil): se bajó el tope de torsión y el codo toma una parte mayor del giro.
- **Mano izquierda al arma:** p95 de 0,03 a 0,11 cm; peor caso 3,9 cm, recargando agachado con el uniforme uruguayo.
- **Brazo dentro del cuerpo:** p95 de 0,23 a 0,35 cm; peor caso 5,3 cm, ametralladora al agacharse y levantarse.
- **`l_corre2` y `l_pique` como toma:** patinan más al apoyar (media de 7 a 55 y de 15 a 53 cm/s). No afecta a la carrera normal, que va por otro camino.

### Probado y descartado

Apoyar el pie de los caídos girando el tobillo: subía la patinada media de 42 a 100 cm/s y las suelas se hundían más. Se revirtió.

## Cara: párpados y comisuras

`src/40e_cara.js`. Los ojos están pintados en la textura y no se tocan. En los cuerpos livianos hay entre 0 y 10 vértices en la zona de los ojos, así que no se puede cerrar el ojo deformando la cara: cada uno lleva encima una piel fina que toma el color de la propia cara. Abierta está plegada en una línea y no dibuja nada; al cerrar baja siguiendo el relieve. El borde de abajo sube un poco y cierra contra las pestañas.

```
e.cara = { par: 0..1,   // cierre de los dos ojos
           gui: -1..1,  // guiño: -1 ojo derecho del soldado, 1 izquierdo
           com: -1..1,  // comisuras: -1 abajo, 1 arriba
           auto: 0 }    // apaga el parpadeo y el cierre de muertos y dormidos
```

- Todo es opcional. Sin `e.cara`, el soldado parpadea solo: cada 2 a 6 s, 0,15 s (0,32 s y párpado algo caído con `e.cansado`). Con `auto` encendido manda el mayor entre el parpadeo y `par`.
- Muertos y dormidos en hamaca cierran los ojos a cualquier distancia. El resto se mueve hasta 14 m, más lejos con teleobjetivo.
- El parpadeo sale de `e.id` y `RELOJ`. Los huesos nuevos tampoco piden azar a `Math.random` (Three lo usa para nombrar objetos): la secuencia del grabador de cine queda igual.
- **Cejas: no hay.** Faltan vértices para moverlas sin arrastrar el ojo pintado, y en muchos cuerpos las tapa el casco o la visera. `e.cara.ceja` no hace nada.
- Los contornos de los ojos (`OJO_CARA`) se midieron a mano sobre cada textura, en milímetros. Si cambia una cara, hay que volver a medir.
- Cómo quedan cerrados: muy bien en `s_Soldier3/6/14/16` con sus skins; bien en `s_Soldier9/13`, `s_Tommy1/5`, `s_Thug1/5` y `s_Mujer`; regular en `s_Tommy3` y en los chilenos, donde el contorno se nota en primer plano porque la sombra de los ojos viene pintada.
- Pendiente de antes: al abrir mucho la boca, a `s_Soldier9/13` y `s_Tommy1/3/5` se les ven dientes de piel sobre el hueco.

`node tools/lamina_cara.cjs salida.png '{"cu":["s_Soldier14"],"est":["abierto","medio","cerrado","habla"],"v":["frente","tres"]}'`

![Abierto, medio, cerrado y hablando](rig/parpados.jpg)

## Pendiente

- **Por código:** latigazos de brazos al pasar de una cobertura a otra (el arma cruza de lado en unos 5 cuadros); suelas de los caídos hundidas (p95 4,7 cm); transición de recarga de la ametralladora; auditoría de animales.
- **En Blender u otro editor:** codos torcidos en las capturas (26° de media); gestos con giros de más de 90° entre cuadros (`culatazo`, `corte_*`, señas), que piden más cuadros; anillos extra en rodilla y codo si se quieren pliegues más limpios.

## Herramientas

Desde la carpeta del juego, con playwright instalado:

```
node tools/auditoria_rig.cjs --salida antes.json                    # todo, unos 15 s
node tools/auditoria_rig.cjs --salida despues.json --contra antes.json
node tools/auditoria_rig.cjs peleas                                 # 18 peleas con semillas distintas
node tools/lamina_rig.cjs salida.jpg '{"esc":"costado","arma":"fm","t":[1,2],"v":["frente","lado","arriba"],"huesos":1}'
```

La auditoría sale con código 1 si hay NaN, pesos, matrices o huesos rotos, o clips que faltan. Los demás números son para comparar, no tienen un límite que haga fallar la prueba.

**Visor:** abrir el juego con `?d=rig`, o con `?d` y la tecla H. Blanco, huesos; rojo, verde y azul, ejes; amarillo, hacia dónde apunta codo o rodilla; celeste, línea del IK; cruz en la suela, verde apoyada, gris en el aire, roja hundida. Sin `?d` no se crea nada.

![Visor](rig/visor.jpg)

## Cómo volver atrás

Un commit por causa. `git revert <commit>`, del más nuevo al más viejo, y después `python3 build.py`.

| Commit | Qué hace |
|---|---|
| `ead62ba` | Plano firme de la rodilla (usa lo de `e2b3c0a`: revertir este primero) |
| `df2100a` | Visor |
| `73f4fad` | Cadera pareja en marchas usadas como toma |
| `f9eb839` | Bisagra de la rodilla en las capturas |
| `d37f5dc` | Caídos y giros normalizados |
| `e2b3c0a` | Codo, muñeca y señas |
| `1435113` | Herramientas de auditoría |

## Pesos sanos, pisadas y pases de postura (diciembre de 2026)

63 huesos por soldado (53 del cuerpo y 10 de la cara), sin huesos nuevos ni pivotes movidos. Con 64 la textura de huesos sigue midiendo lo mismo; con 65 se cuadruplica.

| Archivo | Qué hace | Se apaga con |
|---|---|---|
| `41r_pesos.js` | limpia pesos de otro miembro, limita codo y mano, reparte la axila; en los chilenos separa manga y costado | `SANA.on = 0` |
| `41r_pasos.js` | planta apoyada, cadera que cede con cada pisada, cambios de postura con duración propia, tope de giro de muñeca | `PISADA.on = 0` |
| `41e_apoyo.js`, `41b_peso.js` | la culata entra y sale del piso de a poco; el codo no alterna entre dos salidas | `APOYO.on`, `PESO.on` |
| `40_soldados.js`, `AGARRE` | dónde se toma un arma que no coincide con los clips de su clase (Steyr-Solothurn) | quitar la entrada |

Auditoría (`tools/auditoria_rig.cjs mallas estados muertes`, media de 276 estados): saltos de articulación en un cuadro 1,72 → 0,61; suela bajo el piso p95 0,18 → 0 cm; brazo dentro del cuerpo p95 0,11 → 0,10 cm.

Pendiente: paneles oscuros bajo la axila del cuerpo ChileC con los brazos muy en alto (la malla viene soldada); mano derecha girada unos 48° con la ametralladora al hombro; mano izquierda girada unos 52° en el argentino id 3 agachado andando con fusil. Los cinco cuerpos chilenos de cerca suman entre 1 y 2 s de carga en la máquina de pruebas; en un teléfono no se midió.

## 68 huesos, pliegues, manos de 22, coberturas, sentados y reposos

Reemplaza lo que se dice más arriba sobre los 63 huesos.

- **Huesos nuevos (al final de `HUE`, los clips no cambian):** `u1` `u2` muslo alto (reciben poca torsión, el resto baja hacia la rodilla), `ig` entrepierna, `pjR` `pjL` esquina de afuera del párpado de abajo. Los ojos no se tocan.
- **Textura de matrices:** 68 huesos pedirían 32×32. `texJusta` la arma de 16×17 (WebGL2) o de 20×20 (WebGL1). En el navegador de prueba no se midió diferencia clara contra 32×32.
- **`src/41s_pliegues.js`:** anillos de vértices extra en codo y rodilla, pesos nuevos en hombro, codo, ingle y rodilla, y huesos de forma que compensan el volumen al doblar. `PLIEGUE.on`.
- **`src/35b_huesos_mano.js`:** `carpo`, `tenar` y `nudos`. No mueven dedos ni arma: las puntas de los dedos dan la misma posición que antes en fusil, subfusil y pistola, en espera y a mitad de recarga. `HMANO.on = 0`.
- **`src/41t_coberturas.js`:** los dos clips de espaldas traían media vuelta adentro del esqueleto; ahora gira el cuerpo entero (`yawCub`, `espCub`). El arma se encara recién afuera de la esquina (`asomado`), la boca sube antes de tocar la pared, la cadera se ajusta al alto del parapeto y el fuego a ciegas pasa por encima del borde. `CUBRE.on = 0` apaga los ajustes de pose, pero no devuelve el código anterior: los clips quedan dados vuelta. Para volver del todo hay que revertir el commit.
- **Sentados:** en el piso la cadera baja 5 cm; los tres civiles de la cochera (`90_capitulos.js`) estaban sentados en el aire y pasan al piso.
- **`src/41u_reposos.js`:** peso, mirada, mirar atrás, suspiro, correaje, frío (con nieve y en Colonia), acomodar, bajar el arma y revisar el cerrojo, con azar propio por soldado. `REPOSO.on = 0`.

| Coberturas (4 armas, 6 parapetos) | Antes | Después |
|---|---|---|
| Escondido bajo: cuadros con más de 3 cm de cuerpo en el muro | 89 % | 3 % |
| A ciegas: cuerpo en el muro | 100 % | 6 % |
| A ciegas: cabeza por encima del borde (media de máximos) | 20,8 cm | 6,4 cm |
| A ciegas: desvío máximo del cañón | 15° | 2,6° |
| Esquina, escondido: arma en el muro | 44 % | 9 % |
| Esquina, escondido: saltos de un cuadro | 55 | 6 |

**Lo que empeoró:** a ciegas baja, saltos de 28 a 35 (el brazo sube rápido); asomado por la esquina, desvío máximo del cañón 4,4° → 9°, y sale más del muro (38 → 56 cm); ingle a 90°, estiramiento p95 1,77 → 1,99; codo y rodilla a 140°, grosor p5 algo menor (0,29 → 0,27 y 0,36 → 0,29); hombro de `s_Soldier6p`, estiramiento máximo mayor.

Herramientas: `tools/pliegues_rig.cjs` y `tools/cobertura_rig.cjs` (escenas en `tools/rig/cubre.js`).

## Asientos, esquinas, pliegues a fondo y escenas

- **`src/41v_asientos.js`:** al sentarse, el soldado lee una sola vez el mapa que tiene debajo (alto, borde y piso) y de ahí salen cadera, pies y manos; sin asiento se sienta en el piso. Pararse y sentarse son transiciones con apoyo de pies. La falda se dobla sobre los muslos. `ASIENTO.on = 0`.
- **`src/41w_escenas.js`:** señas con cualquier postura (`gestoCuerpo`), miedo, manos en alto, inercia bajo el paracaídas (`colgado`) y caída (`aterriza`). `ESCP.on = 0`.
- **Esquinas (`41t`):** el hombre se para más adentro y ladea el tronco hasta que el cañón libra el canto por `CUBRE.pasa`; la media vuelta va por el lado libre.
- **Pliegues (`41s`):** `PLIEGUE.co` y `PLIEGUE.ro` agregan corrimiento y volumen solo por encima de 90°.

| | Antes | Después |
|---|---|---|
| Ju 52, nalga contra el asiento | −7,8 a −9,1 cm | −1,1 a −0,6 cm |
| Cufré y dos guardias | 38 a 41 cm en el aire | sentados en el piso |
| Esquina, cuánto asoma el cuerpo (media izq. / der.) | 55,6 / 56,6 cm | 35,1 / 36,9 cm |
| Esquina, desvío máximo del cañón (izq. / der.) | 4,2° / 9,0° | 4,2° / 4,0° |
| Esquina derecha asomado, arma en el muro | 5 %, hasta 19,2 cm | 0 %, hasta 3,6 cm |
| Codo a 140°, grosor p5 | 0,27 | 0,36 |
| Rodilla a 140°, grosor p5 | 0,29 | 0,38 |
| Cambio de peso, cadera | 7 cm | 10 a 12 cm |

Herramienta: `node tools/asientos_rig.cjs 22:0,1,2 18:1`.

## Anatomía y topes de articulación (27 de diciembre de 2026)

**Proporciones** (`src/40b_proporcion.js`). La articulación de la cadera subió 4,5 cm (del 50 al 52,4 % de la estatura) y el muslo se alargó desde arriba; la cintura, el pecho y los pies siguen donde estaban. También se corrigieron el antebrazo, la mano, el pie y el ruedo de la chaqueta. La pelvis no se movió: la articulación está en `H.L.R.py` sobre ella.

**Topes** (`src/41a_anatomia.js`, tabla `ANATO`). Cuadros fuera de rango, antes: cuello 15 %, muñecas 13 %, tobillos 13 %, clavículas 8 %, torsión lumbar 7 %. Ahora: 0 % en lumbares, cuello y clavículas. El tobillo se limita solo en el aire: si el pie pisa, girarlo hundía la punta en el piso, así que ahí manda el apoyo (queda un 5 a 11 % de cuadros pasados, hasta 1,95 veces). La muñeca con arma puede pasar hasta un 15 % del tope para no soltar el empuñe, y hasta un 60 % a cubierto, donde se tira torcido. La cadera cuerpo a tierra llega a 1,6 veces el tope: queda así a propósito, porque corregirla despega el cuerpo del suelo.

**Medido contra la versión anterior:** patinada en las marchas (p95) 70,7 → 48,6 cm/s; mano–arma 0,33 → 0,39 cm; suela bajo el piso en las tomas 0 → 0,63 cm (picos de 15 cm en `corte_combo` y 11 en `alza_piso`); nalga–asiento, igual (−1 cm). En los estados, la patinada (p95) empeoró de 23,7 a 42,8 cm/s; los picos son unos pocos cuadros al levantarse del suelo. En coberturas, por estado: resbalado total 7,3 → 6,1 cm, mano–arma 0,19 → 0,43 cm, suela hundida 0. Cuesta entre 0,04 y 0,09 ms por soldado y cuadro.

**Cuerpo de primer plano** (`src/43d_cuerpo_hd.js`, `modelos/arg_infante_1.glb` y `_2.glb`): 19 400 triángulos, mismos 68 huesos. Se rehace con `tools/forja/` y `tools/forja_soldado.py`.
