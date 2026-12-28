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
