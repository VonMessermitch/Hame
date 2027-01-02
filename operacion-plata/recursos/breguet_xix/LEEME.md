# Breguet XIX A.2, Ejército Argentino

Biplaza de observación y bombardeo con motor Lorraine-Dietrich 12Eb de 450 HP. Todavía no está conectado al juego.

| Archivo | Qué es | Triángulos | Lámina | Peso |
|---|---|---|---|---|
| `breguet_xix_arg.glb` | Detalle: motor completo, cabinas, armas | 79.173 | 4096 (sombra, aspereza y metal a 2048) | 7,5 MB (armas: láminas propias de 1024) |
| `breguet_xix_arg_l.glb` | Liviana para el juego, sin interior ni motor detallados | 8.577 | 2048 (1024) | 1,5 MB |
| `breguet_xix_tripulado.glb` | La de detalle con piloto y artillero, en los nodos `piloto` y `observador` | 183.672 | Las mismas, más las de la tripulación | 12,3 MB |

Se rehacen en menos de un minuto con `python3 tools/breguet_xix.py --base BASE.glb --armas CARPETA` (con `MESHOPT` apuntando a la carpeta de meshoptimizer; `--boceto` usa láminas chicas, `--solo g` o `--solo l` hace una sola). `BASE.glb` es el modelo de helijah y `CARPETA` tiene `t92.glb` y `vjan.glb`, las dos armas; los tres se acreditan abajo y no están en el repositorio. `tools/breguet_xix_armas.py` adapta las armas, `tools/breguet_xix_malla.py` arma los sólidos y `tools/breguet_xix_piel.py` pinta y escribe.

La lámina de 4096 se justifica por el tamaño: con 15 m de envergadura da 278 píxeles por metro, lo justo para ver remaches y costillas. Las dos mitades del avión comparten pintura.

## Orientación y medidas
Metros, y arriba, **morro hacia −z**, derecha del piloto +x. El origen es el suelo bajo el centro de gravedad estimado. El avión viene **estacionado, con la cola abajo**: las ruedas y el patín tocan y = 0. Esa inclinación, 10,28°, está en el nodo `avion`. Para volar, poner en cero su rotación y su posición: el origen pasa a ser el del dibujo, cerca del eje del fuselaje.

| | Modelo | Dato buscado |
|---|---|---|
| Envergadura | 14,83 m | 14,83 m |
| Largo | 9,55 m | 9,51 a 9,61 m |
| Superficie alar | 48,3 m² | 50 m² |
| Alto en línea de vuelo, del suelo a la punta de la deriva | 3,65 m (3,77 con el herraje) | 3,69 m |
| Alto estacionado, sin contar la hélice | 3,51 m | 3,39 m |

Las dos alturas publicadas, 3,69 y 3,39 m, se parecen a estas dos posiciones. Es una lectura nuestra, no algo que diga la fuente.

## Nodos
| Nodo | Movimiento |
|---|---|
| `avion` | Inclinación de estacionado |
| `helice` | Gira en z, con el cono |
| `aleron_izq/der`, `elevador_izq/der` | Giran en x; positivo baja el borde de fuga |
| `timon` | Gira en y |
| `rueda_izq/der` | Giran en x |
| `torreta` > `ametralladoras` | `torreta` gira en y; `ametralladoras`, elevación en x. En cero apuntan **a popa** |
| `capota` | Se oculta para ver el motor. En la liviana no hay motor modelado: dejarla puesta |
| `motor`, `radiador`, `vidrios`, `ametralladora_fija`, `patin`, `tren`, `montantes`, `cola` | Piezas fijas sueltas |
| `portabombas` > `bomba_1` a `bomba_4` | Se oculta entero o bomba por bomba |
| `numero`, `numero_ala` | Números del fuselaje y del ala, con material propio |
| `punto_piloto`, `punto_observador` | Altura de los ojos, aproximada |
| `punto_boca_fija`, `punto_boca_torreta`, `punto_bomba_1` a `_4`, `punto_helice` | Vacíos |

Número: viene el 7. El material `numero` tiene una tira con 5, 7, 9, 12 y 29; se cambia con `material.map.offset.x` = −0,2 (5), 0 (7), 0,2 (9), 0,4 (12), 0,6 (29). Cambia fuselaje y ala a la vez. Para que dos aviones lleven números distintos hay que clonar el material y su textura.

Animaciones: `helice` (una vuelta en 0,4 s, en bucle) y `mandos` (5 s: alerones, elevadores, timón).

## De dónde sale cada cosa
- **De la base:** se midieron los perfiles de las dos alas, las secciones y el largo del fuselaje (5 % más angosto), la línea del timón, la planta de la cola y la posición de las ruedas. Las mallas se tejieron de nuevo; no queda ningún triángulo ni textura del avión original.
- **Armas, de dos modelos de Sketchfab adaptados:** la Lewis parte de una Type 92 japonesa, copia de la Lewis de avión sin camisa: se sacó el cilindro de la boca, se oscureció el metal y se agregaron las miras. La Vickers parte de una terrestre refrigerada por agua: se sacaron manijas, mira y salidas de agua, y se agregaron ranuras de ventilación, miras, soportes y caja de munición. La versión liviana usa formas simples propias con medidas parecidas.
- **Propio, por programa:** morro y motor, hélice, radiador, puntas de ala, montantes, cabane, tren, cabinas, bombas, anillo de la torreta y toda la pintura del avión.

## Qué es documentado y qué no
- **Por documentos:** motor de 12 cilindros en W, una Vickers fija sincronizada y dos Lewis gemelas en afuste Scarff (Dick, 2020). Los números 1 a 25 eran A.2 y los 26 a 39, B.2.
- **Por fotos argentinas** (formación de los números 7, 5 y 9): tres jorobas en el capó, escapes de la bancada central a la derecha, radiador bajo el morro, montante único abierto en los extremos, ruedas de rayos sin tapa, timón redondeado con la bandera y el sol, número detrás de la escarapela, palancas de alerón sobre el ala.
- **Por fotos argentinas de las armas** (Boletín 4/2014): Lewis gemelas sin camisa con anillo de puntería delante del tambor y mira en la punta (pág. 31); bomba de 10 kg, cilindro fino de punta ojival (pág. 28).
- **Por fotos de aparatos belgas del mismo tipo:** chapa acanalada adelante y tela atrás, aro del observador, forma de la cabane, puntas de ala en diagonal.
- **Interpretado:** colores exactos, interior de las cabinas, tablero, lado de la Vickers, recorrido de los cables, tamaño y lugar del número del ala (las fotos muestran números ahí, sin que se lea bien su orientación), detalle del motor, forma de las ranuras y soportes de la Vickers, medidas exactas de la bomba.
- **Lanzabombas:** un testimonio de 1930 los menciona, pero no se encontró su forma ni su lugar. Acá van debajo del ala inferior, como en una foto belga. El B.2 argentino llevaba las bombas en un contenedor interno, que no está modelado.

Dudas abiertas:
- En las fotos la escarapela es un disco claro liso. El modelo sigue el perfil a color, celeste, blanco y celeste: es posible que la película de la época haya aclarado el celeste, pero no está confirmado.
- El plano de tres vistas no muestra el Lorraine: trae otro morro, dos montantes por lado, ruedas con guardabarros y puntas de ala redondas. Se usó para las proporciones. Además la imagen está deformada: el alto de las vistas de frente y planta está achicado alrededor del 6 %.
- En las fotos hay dos bultos claros, junto a la pata del tren y sobre la raíz del ala inferior, que no se identificaron. No están modelados.

`vista_previa.jpg` es anterior al cambio de armas; las actuales se ven en `vista_armas.jpg` (con las miras delanteras anteriores) y en `vista_tripulado.jpg`.

La tripulación sale de `tools/piloto_breguet.py`. El `observador` gira con la `torreta`. El puesto trasero no tiene piso modelado: sus pies no apoyan en nada, aunque desde afuera no se ve.

## Fuentes
- E. R. Dick, «La profesionalización del Ejército (1923-1928)», *Investigaciones y Ensayos* 69, 2020: [PDF](https://portal.amelica.org/ameli/journal/237/2371293006/2371293006.pdf).
- Dirección de Estudios Históricos, Fuerza Aérea Argentina, [Boletín 4, 2014](https://www.argentina.gob.ar/sites/default/files/2022/09/boletin-direccion-de-estudios-historicos-04.pdf), pág. 37 del PDF.
- Belgian Wings, [Breguet XIX A²B²](https://www.belgian-wings.be/breguet-xix-a2b2-homepage).
- Tapa de L. C. Giani y J. L. Giani, *Aviones Breguet XIX. Su historia en Argentina*, Editorial Dunken; perfil a color de Omega Models 72339; plano de blueprintbox.com.

Las imágenes son de terceros: sirvieron para medir y comparar, y no están en el repositorio.

## Crédito
Basado en [Breguet XIX Point d'Interrogation](https://sketchfab.com/3d-models/0489b562e50a4d0ea7cec75959c873ae) de **helijah**, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), modificado.

Armas, también CC BY 4.0 y modificadas: [Type 92 (Lewis) aircraft machine gun](https://sketchfab.com/3d-models/16fa605f24334ff3803a73a5e984d6d8), de everlastinggrey, y [Vicker's Machine gun (ww1)](https://sketchfab.com/3d-models/fd9943363a5b47128e8a99777d7e70b7), de janovich3D.

Tripulación: créditos en `../piloto_breguet/LEEME.md`.
