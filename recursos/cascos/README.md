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
