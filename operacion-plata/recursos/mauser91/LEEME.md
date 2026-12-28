# Mauser argentino modelo 1891

Fusil de los argentinos (Prefectura, Ejército y jugador) en la campaña del Miriñay. En las demás campañas no aparece.

| | |
|---|---|
| Arma real | Loewe, Berlín, 1891. 7,65 × 53 mm, 1235 mm de largo, cañón de 740 mm, cinco cartuchos en cargador fijo de una hilera |
| Modelo | `assets/mauser91/`: `m_mau91` (primera persona y tropa a pocos metros; partes `raiz`, `cerrojo`, `percutor`) y `m_mau91_3` (tropa, un solo dibujo) |
| Texturas | `t340` color, `t341` relieve, `t342` aspereza y metal. Las pinta el programa |
| Se rehace con | `python3 tools/arma_mauser91.py` y después `python3 build.py` |
| En el juego | `src/43i_mauser91.js`: `tipoFusil('mau91')` para el jugador, `mau91Tropa()` para los soldados |

Base: «Mannlicher M95» de Vasikle (CC BY 4.0). De ahí salen la cola del disparador, el alza de librillo y las anillas del portafusil; el resto se modeló sobre medidas del 1891. Las fotos de referencia son de terceros: sirvieron para medir y no están en el repositorio.

Ajustes: el punto de mira y la V del alza miden 1 mm más que los reales, para que se vean en un teléfono.

## Bayoneta y funda
`m_bay91` (bayoneta de primera persona, 3492 triángulos), `m_bay91_3`, `m_env91_3` y `m_vai91_3` (tropa: calada, envainada y funda vacía) y `m_vai91` (funda con detalle, para escenas). Hoja de 400 mm con vaceo, mango de bronce estriado, pomo de acero, aro para el cañón, gavilán en gancho y funda de acero con botón. Modelo propio, medido sobre una foto. Usa la misma lámina que el fusil.

## Repintar la lámina
`t340.jpg` mide 2048 × 1024. Zonas en píxeles (x, y): culata y caja 0–2048 × 0–430; delantera 0–2048 × 430–650; guardamano 0–440 × 650–742; inscripción 440–1460 × 650–742; bronce 1470–1765 y funda 1765–2048 × 652–742; pavonado 0–1000, acero claro 1000–1500 y chapa del cargador 1560–2048 × 742–1024. No hay que mover las zonas. Ojo: `tools/arma_mauser91.py` vuelve a pintarla.

## Lámina pintada
`skin.jpg` (2576 × 1288) es la lámina de color aportada por el dueño del proyecto. Si está, el programa la usa tal cual como `t340` y saca de ella el detalle del relieve. Para volver a la pintada por el programa, sacarla de esta carpeta.

## Balística y tamaño
| | Real | En el juego |
|---|---|---|
| Largo | 1235 mm | 1,238 m, en mano y en la tropa |
| Bala | 13,65 g de punta roma, unos 650 m/s | 650 m/s, pierde cerca del 10 % cada 100 m |
| Caída con la mira a 100 m | — | +3 cm a 50 m, −28 cm a 200 m, −92 cm a 300 m |
| Tiempo de vuelo | — | 0,16 s a 100 m, 0,34 s a 200 m |

Peso y velocidad de la bala: [Wikipedia, 7.65×53mm Argentine](https://en.wikipedia.org/wiki/7.65%C3%9753mm_Argentine). La pérdida de velocidad es un cálculo aproximado para una bala de esa forma. La mira real empezaba a más distancia; acá se puso a 100 m por el tamaño de los mapas. Solo vale para el jugador: los soldados siguen con el tiro instantáneo de siempre.
