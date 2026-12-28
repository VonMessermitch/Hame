# Los fantasmas del Miriñay

Campaña de un capítulo y tres misiones. Cabo Segundo Fogel, Prefectura General Marítima, Corrientes, agosto de 1939.
**Es historia alternativa**: no hubo ninguna incursión brasileña en el Miriñay. Lo avisa el menú y la primera pantalla.

| Archivo | Qué tiene |
|---|---|
| `src/12e_mirinay_relieve.js` | Terreno real, hecho con `tools/mirinay_relieve.py` |
| `src/13f_mirinay_datos.js` | Personajes, 172 líneas y traducción del portugués |
| `src/94s0_flora_mirinay.js` | 18 especies de plantas (ver `docs/FLORA_MIRINAY.md`) |
| `src/94s1_mirinay_mapas.js` | Mapa, puesto, fauna, uniformes |
| `src/95z2_mirinay.js` | Guion de las tres misiones |

## El lugar
Recodo del río Miriñay en 29°40' S, 57°35' O.
- **Alturas:** Copernicus DEM GLO-30, un punto cada 30 m. Mide la copa de los árboles, no el suelo: el script separa suelo, copas, agua y bajos.
- **Cauce:** sale del mismo dato. OpenStreetMap completa los tramos que los árboles tapan.
- **Escala:** 1:4 en planta y 1:2 en altura, para que se recorra a pie y remando. Las proporciones entre orillas, isla y brazos son las del dato.
- **Google Maps:** no se usó. Sus condiciones no permiten copiar ni calcar el mapa para armar otro producto, y este repositorio es público.
- **Detalle propio:** el dato de 30 m no muestra barrancas, sendas ni charcos chicos; eso está agregado. Es el río actual, no el de 1939.

## Real, supuesto e inventado
| Tema | Estado |
|---|---|
| Recodo, isla y brazos del río | Real, dato actual |
| Especies de plantas | Reales en la zona; densidad y aspecto de agosto, aproximados |
| Prefectura General Marítima como nombre de época | Tomado del documento de la campaña |
| Puesto, camino, ranchos, balizas, embarcadero | Inventados |
| Fogel, Hensse, los conscriptos, Don Isidro, Nogueira | Inventados |
| «Destacamento de Reconocimiento do Sul», destacamento del Nueve | Inventados |
| Uniforme azul de trabajo de Prefectura | Propuesta: no se encontró una fuente de los años 30 que lo muestre |
| Fusiles de Prefectura | No se afirma dotación. En la historia son fusiles de instrucción que dejó el Ejército |
| Verde oliva brasileño | Los decretos [20.754 de 1931](https://www2.camara.leg.br/legin/fed/decret/1930-1939/decreto-20754-4-dezembro-1931-506847-republicacao-84313-pe.html) y [22.817 de 1933](https://www2.camara.leg.br/legin/fed/decret/1930-1939/decreto-22817-12-junho-1933-513307-republicacao-80244-pe.html) hablan de «kaki azeitonado» |
| Casco Adrian brasileño | Propuesta sin fuente confirmada |
| Fusil argentino Mauser 1891, brasileño Mauser 1908 | El 1891 es un modelo propio (`recursos/mauser91/LEEME.md`), pero que Prefectura lo usara es propuesta |

## Reglas que respeta
- La fuerza atacante se cuenta: las bajas de la misión II achican la de la III. Llega remando o por el monte del oeste, y se retira cuando pierde el objetivo. Nadie la persigue al otro lado.
- Las luces y la campana no se explican. La luz desaparece cuando se deja de mirarla.
- Nadie bromea sobre el herido.
- Va enlazada con las otras campañas: medio Ejército está en la cordillera (guerra de los Andes) y en la mesa hay una carta de Mateo.

## Para probar
`JUEGO.rapido = 1` acorta esperas. Cada misión guarda puntos de control: 3, 4 y 6.

## Duración
El jugador automático tarda unos 21 minutos en las tres misiones sin explorar. El documento pedía de 55 a 75: una partida normal queda por debajo.
