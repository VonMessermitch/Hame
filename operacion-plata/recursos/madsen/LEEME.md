# Madsen, modelo argentino 1926

Fusil ametrallador Madsen de 7,65 × 53 mm en cinco variantes, más el trípode suelto. Todavía no está conectado al juego.

| Archivo | Qué es | Triángulos | Peso |
|---|---|---|---|
| `madsen_arg_1926.glb` | Cargador superior largo y curvo, corrido a la izquierda, con horquilla | 29.682 | 2,8 MB |
| `madsen_arg_superior_corto.glb` | La misma con el cargador corto | 29.277 | 2,8 MB |
| `madsen_arg_inferior.glb` | Cargador por abajo (ficticia) | 30.169 | 2,8 MB |
| `madsen_arg_cinta.glb` | A cinta, con caja y herradura | 39.526 | 3,2 MB |
| `madsen_arg_tripode.glb` | Cargador superior largo, sobre trípode, sin horquilla | 39.591 | 3,1 MB |
| `tripode.glb` | El trípode solo, con `punto_montaje` | 13.378 | 2,2 MB |

Se rehacen con `python3 tools/madsen_arg.py` (menos de un minuto; `--boceto` usa una lámina chica). `tools/madsen_solidos.py` arma los sólidos y `tools/madsen_piel.py` pinta la lámina y escribe los archivos.

## Medidas y orientación
Metros, y arriba, **boca hacia −z**, derecha +x: la misma convención que `mauser91`. El origen del arma es la muñeca de la culata; el del trípode, el suelo bajo el eje de giro. Largo 1,149 m con la cantonera móvil. Eje del ánima a 58 mm sobre el origen y a 388 mm del suelo, la altura mínima de boca del manual. Las púas de los pies bajan más que ese suelo: van clavadas.

Una sola lámina PBR de 2048 (color, relieve, y sombra propia + aspereza + metal), la misma en todos los archivos y dentro de cada uno. Unos 1,9 píxeles por milímetro, más en las inscripciones. Un material por arma y un dibujo por nodo con malla (16 a 19).

## Nodos
| Nodo | Movimiento |
|---|---|
| `raiz` | Todo lo fijo |
| `palanca` | Manija de carga: gira en x, de 0 a +78° |
| `cargador` > `cartuchos` | Sale entero: hacia +y las de arriba, hacia −y la de abajo |
| `gatillo`, `seguro`, `reten` | Giran en x |
| `cierre` | La barra de acero que se ve por la ventana; en la inferior, el bloque detrás de la ventana de expulsión |
| `alza` | La chapa graduada con su corredera, gira en x |
| `cantonera` | Cantonera móvil, gira en x |
| `bipode_izq/der` > `tubo_izq/der` > `zapata_izq/der` | Primero cerrar en z (+21° la izquierda, −21° la derecha), después plegar en x (+84° hacia la boca). El tubo corre a lo largo de la pata |
| `caja` > `tapa`, `correa`; `cinta` > `cartuchos` | Solo en la de cinta |
| `tripode` > `giro` > `elevacion` > `punto_montaje` | `giro` en y, `elevacion` en x |
| `pata_del/izq/der` > `zapata_t_*` | Patas del trípode |
| `punto_boca`, `punto_vaina`, `punto_mano_der`, `punto_mano_izq`, `punto_mira`, `punto_montaje` | Vacíos |

Montar cualquiera de las otras en `tripode.glb`: colgar `raiz` del `punto_montaje` del trípode, con posición igual a la del `punto_montaje` del arma cambiada de signo, y ocultar `bipode_izq` y `bipode_der`.

Animación de muestra `recarga`, 3,2 s, en las cuatro con cargador: sale, vuelve y se tira de la manija. La de cinta no trae.

## Qué es documentado y qué no
- **Según el manual de fábrica y fotos:** proporciones, camisa con ranuras y anillo central, reforzador de retroceso, guion con aletas, horquilla de tubos telescópicos, cajón, tapa, cantonera móvil, base de afuste en la culata, cargador con nervio, refuerzos y muelle exterior. Las fotos son de terceros: sirvieron para medir y no están en el repositorio.
- **Interpretado:** disposición exacta de las inscripciones, escudo simplificado, texto de la chapa derecha, zapatas redondas y cantidad de cartuchos del cargador largo.
- **Adaptación:** la alimentación a cinta existió en la Madsen de blindado, con empuñadura de pistola. Acá va sobre el arma argentina de culata; no consta que se haya usado así.
- **Ficticio:** el cargador por abajo, con su brocal, retén y ventana de expulsión. La Madsen real carga por arriba.
- **Diseño propio:** el trípode. No se encontró foto del argentino.

## Crédito
Basado en [Low-Poly Madsen Machine gun](https://sketchfab.com/3d-models/d1ffde544e9345c490037a5e84bd9cc4) de **TastyTony**, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), modificado. De ese modelo salen la proporción general, el alza con su chapa y corredera, la cola del disparador, el seguro y la palanca del retén. El resto es modelado propio por programa.
