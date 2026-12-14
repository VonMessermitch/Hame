# Cascos de la Gran Guerra (recurso)

`cascos_gw.js` (`window.CASCOS_GW`) toma el GLB `assets/models/helmets/great_war_helmets.glb` (Volmet, CC-BY-4.0) y entrega tres cascos listos para el hueso `hd` de `mkSoldier`:

| Malla | Triángulos | Paletas incluidas |
|---|---|---|
| Brodie | 1 152 | `nilo`, `zhenghua`, `praga` |
| Adrian | 1 942 | `volskaya`, `aliado` |
| Stahlhelm | 1 396 | `eisenmark`, `veyrn` |

```js
await CASCOS_GW.cargar();
CASCOS_GW.poner(soldado.userData.hd, 'eisenmark', { semilla: 3, sucio: .6, nieve: true });
CASCOS_GW.crear({ tipo: 'Adrian', base: 0x5a6a7c, insignia: 'escarapela', ins: 0xffffff, ins2: 0x2a3a7a });
```

- Pintura por vértice (sin texturas): moteado, ala y canto más oscuros, saltaduras de metal en aristas, óxido y barro abajo, nieve opcional arriba.
- Insignias: `hexagono` (Eisenmark, costado izquierdo), `escarapela`, `estrella` (Zheng-Hua, frente), `franja` (Veyrn, nuca).
- Ajuste a la cabeza: `ANCHO` y `BASE_Y` por malla (la cabeza del motor es un cubo de 0,40 m; la copa cubre sus esquinas).
- La geometría se cachea por tipo + paleta + semilla: una escuadra comparte 1–3 geometrías y un solo material.

Vista previa: `vista_previa.jpg` (fila 1: casco actual / nuevo; filas 2 y 3: paletas).

## En el juego (`cascos_juego.js`)

Va al final de cada modo del build unificado (`CASCOS` en `unificado/tools/build_unificado.py`) y envuelve las funciones que vestían los cascos procedurales. Si el GLB no cargó, todo queda como antes.

| Tropa | Antes | Ahora |
|---|---|---|
| Eisenmark: campamento, fiordo (`npc11`/`mkSoldier` con `hatC` de Eisenmark) | ala de `gear20` + `helm` de v16 | Stahlhelm `eisenmark` (escudo hexagonal) |
| Eisenmark v50, casco `std` y `sturm` | `helmQ` de `eis_tropas_v50` | Stahlhelm `eisenmark` (el de asalto, más sucio) |
| Infantería de marina de Eisenmark (`ssh29` → `marineHelm30`) | casco torneado | Stahlhelm naval; sanitarios con cruz roja |
| Veyrn (`veyrn32`, `helmVeyrn32`, `dressE38`) | `hgHelmE32` | Stahlhelm `veyrn` (franja azul en la nuca; marina en acero naval) |
| Volskaya 1938, M22 (`dressV38`) | `hgM22` | Adrian verde con escarapela (`volskaya`) |
| Infantería de marina de Zheng-Hua (`sp28`, `sp16`/`zhKit30`) | casco u27 / `marineHelm30` | Brodie caqui con estrella roja (`zhenghua`); el explorador sigue con gorra |
| Capítulos I–IX (Nilo), `hat:'helm'` | `helm` de v16 | Brodie verdoso (`nilo`) |

Conteo en vivo: `CASCOS_JUEGO.n`; último error: `CASCOS_JUEGO.err`.
