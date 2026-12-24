# Clima, viento, niebla y humo

Módulo: `src/31_clima.js`. La niebla y el suelo mojado están en `src/22_luz.js`; el humo, en `src/30_fx.js`; el sonido del viento y la lluvia, en `src/73_viento.js`.

## Usarlo desde el guion
- `clima('tormenta', 20)` pasa a ese tiempo en 20 segundos. Hay `calma`, `llovizna`, `tormenta`, `ventisca` y `tierral`, más uno por capítulo (`p0`–`p8`, `f1`–`f6`, `a1`–`a8`).
- `clima({ lluvia: .8, v: 7 }, 12)` cambia solo lo que se nombra.
- `polvareda(x, y, z, k, col, vx, vz)` levanta tierra o salpica.

## Qué se puede mover
`lluvia`, `nieve`, `tierra`, `ceniza`, `rastra` (material arrastrado a ras del suelo) y `banco` van de 0 a 1. `niebla` es un multiplicador, `v` el viento en m/s, `a` su rumbo en radianes, `r` cuánto racha y `col` el color del polvo.

## Qué lo lee
Todo comparte un mismo viento (`CLIMA.vx`, `CLIMA.vz`, `CLIMA.raf`, `CLIMA.fase`): hojas, banderas, ropa tendida, capas, humo, lluvia, olas de la lancha y sonido.

## Reglas
- Un material con `onBeforeCompile` propio tiene que hacer `Object.assign(s.uniforms, LUZ.U)`; si no, sale negro.
- La lluvia y el polvo no entran bajo techo: `TECHO` guarda la altura de los techos alrededor de la cámara.
- Calidad baja apaga los bancos de niebla y los charcos y reduce las partículas. El jugador puede bajarlas aparte, en «Partículas y clima».
