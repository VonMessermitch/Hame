# Equipo de aviador argentino, 1926 a 1930

Solo el equipo, sin figura: lo que usaba la tripulación del Breguet XIX. `equipo_aviador_1927.glb` trae un nodo por pieza, en metros, apoyada en y = 0, centrada y con el frente a **+z**; los que terminan en `_l` son la versión para lejos. Todas las piezas están en el origen: mostrar una por vez o moverlas. Un solo material y una lámina de 2048. No está conectado al juego ni calzado sobre ningún soldado.

**Origen:** una sola plancha generada con Tripo Studio (cuenta del autor del proyecto) a partir de una descripción escrita mirando fotos argentinas. `plancha_original.glb` es la entrega sin tocar. Se separa y corrige con `tools/equipo_aviador.py`.

| Pieza | Qué es | Triángulos | De lejos | Ancho × alto × fondo (m) | Documentado o interpretado |
|---|---|---|---|---|---|
| `traje` | Traje de vuelo de cuero, cruzado, con cuello de piel | 16000 | 1400 | 0.82 × 1.50 × 0.34 | Por foto argentina [1]: cuero, abotonadura cruzada, cuello de piel. Interpretado: que sea de una sola pieza, los bolsillos y el cinto |
| `arnes` | Arnés de lona clara del paracaídas | 14000 | 1392 | 0.38 × 0.86 × 0.34 | Por foto argentina [1]: color claro, cinto con hebilla, argollas en el pecho y hebillas cuadradas en las piernas. Interpretado: el cruce de la espalda |
| `casco` | Casco de cuero forrado en piel, con orejeras | 14000 | 1100 | 0.23 × 0.35 × 0.24 | Por fotos argentinas [1] [2] [3]. Interpretado: forma exacta de las orejeras redondas |
| `antiparras` | Antiparras de dos vidrios | 9000 | 900 | 0.18 × 0.12 × 0.19 | Por fotos argentinas [1] [3]: dos vidrios, llevadas sobre la frente. Interpretado: modelo, armazón y correa. El vidrio es opaco |
| `guantes` | Guantes largos con puño de piel | 12010 | 1010 | 0.25 × 0.38 × 0.12 | Tipo de época. No se ven en las fotos consultadas |
| `botas` | Botas altas forradas | 14000 | 1200 | 0.29 × 0.40 × 0.28 | Tipo de época. En la foto [1] las piernas apenas se distinguen |
| `paracaidas` | Paquete de paracaídas de asiento | 12000 | 900 | 0.36 × 0.38 × 0.23 | Documentado: era equipo normal de estos aviones [4] y el de asiento era el tipo usual hacia 1930 [5]. Interpretado: la forma. La manija de apertura iba en el arnés; acá está sobre el paquete |
| `tubo_acustico` | Tubo para hablar entre los dos puestos | 9000 | 900 | 0.26 × 0.62 × 0.36 | Por foto argentina [2]: dos tubos finos desde las orejeras y un caño largo. Interpretado: uniones y embocadura |

## Correcciones
- Botas: traían suela gruesa y dentada, moderna; ahora es lisa y más baja.
- Guante izquierdo: un hueco atravesaba el puño; está tapado con un parche del mismo cuero, que de muy cerca se nota.
- Paracaídas: se sacó una placa pegada abajo.
- Todas: enderezadas por simetría, llevadas a tamaño real y simplificadas. Las medidas son estimadas sobre un adulto, no salen de un documento.

## Fuentes
Las fotos son de terceros: sirvieron para mirar y no están en el repositorio.
1. [«Historias de vuelo: el ministro que se cayó del avión»](https://aeroblogargentino.blogspot.com/2014/12/historias-de-vuelo-el-ministro-que-se.html), Aeroblog Argentino: aviador de pie con traje, arnés, casco y antiparras.
2. [Agustín P. Justo](https://www.lagazeta.com.ar/agustin_p_justo.jpg), La Gazeta: dos tripulantes en las cabinas de un avión de chapa acanalada, con el tubo acústico.
3. [Boletín 4/2014](https://www.argentina.gob.ar/sites/default/files/2022/09/boletin-direccion-de-estudios-historicos-04.pdf), Dirección de Estudios Históricos, Fuerza Aérea Argentina: artillero (pág. 31) y Guillermo Hillcoat (pág. 41).
4. [Origen del paracaidismo militar argentino](https://www.argentina.gob.ar/noticias/origen-del-paracaidismo-militar-argentino-1941-1952), argentina.gob.ar.
5. [«The airman's emergency exit»](https://www.motorsportmagazine.com/archive/article/january-1930/38/the-airmans-emergency-exit/), *Motor Sport*, enero de 1930.
