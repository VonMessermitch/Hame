# recursos/forge · AETHRION 3D FORGE (kits reutilizables)

`forge_kit.js` (`window.FORGEKIT`) es un catálogo de **15 kits procedurales** de
medio poly / PS2-era para Three.js r128. No depende del motor ni de un nivel:
sirve en cualquier mapa, igual que `recursos/fortificaciones/fort_kit.js`.

| Archivo | Rol |
|---|---|
| `forge_kit.js` | Toolkit (Extrude con bisel, Lathe, Tube, Torus, color por vértice, 2 materiales, geometría fusionada y cacheada), 15 kits, API de piezas, `selfTest()` y `audit()` |
| `galeria.html` | Galería para ver cada kit (arrastrar para girar, rueda para acercar). Abrí `galeria.html#f17_garita` con un servidor local |

## Kits

| Kit | Tris | Uso |
|---|---|---|
| `f17_puesto_mando` | 5938 | Puesto de mando de campaña |
| `f17_nido_mg` | 5860 | Nido de campaña a escala de soldado (×1,3): parapeto con muesca, MG pesada sobre trípode, cinta, bidón de agua. No se coloca en el nivel 17 (las casamatas ya tienen MG08) |
| `f17_estacion` | 5396 | Andén de estación (poste de señal, banco, tambores…) |
| `f17_andamio` | 3414 | Muelle (bolardo, cajas, barril, farol) |
| `f17_caja_municion` | 1524 | Caja de munición abierta (detalle de cajas) |
| `veh_truck13` | 4068 | Kit del camión `mkTruck13` (se cuelga del grupo del vehículo) |
| `f17_puesto_municion` | 2734 | Puesto de munición de campaña |
| `f17_barricada` | 3532 | Barricada de tablones y sacos |
| `f17_garita` | 10448 | Garita de 2,3 × 2,3 m para un soldado de pie: puerta real de 1,35 × 2,05 m con hoja abierta hacia adentro, tronera con postigo, cartel, techo con veleta, banco, teléfono, farol y fusil |
| `f17_pozo_at` | 2486 | Pozo antitanque (cajas de proyectiles, atacador) |
| `f17_bloqueo_via` | 3156 | Bloqueo de vía (caballetes, farol rojo, cartel) |
| `f17_puesto_socorro` | 2482 | Puesto de socorro (camilla, botiquín) |
| `f17_carga_muelle` | 4740 | Grúa de muelle (pórtico, polea, gancho, cabrestante) |
| `f17_cheval_frise` | 638 | Caballo de frisa (marcos en X, estacas en púa, alambre de púas) |
| `f17_alambrada` | 1600 | Tramo de alambrada (4 postes, 3 hebras con púas, concertina) |

## Uso

```html
<script src="vendor/three.r128.min.js"></script>
<script src="recursos/forge/forge_kit.js"></script>
<script>
  // opcional: inscribir los 14 kits colocables en el catálogo PIEZAS50 del juego
  FORGEKIT.registrar();            // ids: forge_f17_puesto_mando, forge_f17_garita, ...

  // colocar (x, z absolutos; giro en radianes; y = elevación)
  const r = FORGEKIT.crear('f17_garita', 160024.3, 2.6, { ry: 0.05, y: 0 });
  // r = { key, g, ob:[cajas en obstB], obs:caja|array, x, z, ry, quitar() }

  FORGEKIT.quitar(r);              // saca la malla y su colisión
  FORGEKIT.libre('f17_garita', 160024.3, 2.6, { ry: 0.05 }); // true si no choca con obstB
  FORGEKIT.selfTest();             // control de calidad de los 15 kits (incluye huella)
  FORGEKIT.audit();                // piezas colocadas, tris, NaN, errores
</script>
```

- `crear()` agrega la malla a `scene` (si existe; o a `opts.scene`) y la caja de
  colisión a `obstB` (si existe; se puede omitir con `colision: false`). La caja
  envuelve la geometría real del kit, ya girada y escalada.
- Un kit puede declarar `obst: [[dx, dz, hw, hd, h], …]` para partir su huella en
  varias cajas (la garita lo usa: paredes y dintel, con el vano de la puerta libre
  para que el jugador entre). `r.obs` es entonces un array y `quitar()` saca todas.
- `esc` escala el kit completo al construir la geometría (el nido de MG usa 1,3).
- `veh_truck13` no es una pieza de suelo: se arma con `FORGEKIT.build('veh_truck13')`
  y se cuelga con `FORGEKIT.mats().c` del grupo del camión (espacio local del
  vehículo: +Z adelante, origen en el suelo, **antes** de la escala 1,22 de `mkTruck13`).
- Cada kit se fusiona en una `BufferGeometry` (position, normal, uv, color) con
  2 materiales `MeshStandardMaterial` compartidos (`forge_cuerpo`, `forge_metal`);
  la geometría se cachea por kit y se comparte entre instancias.

## Dónde se usa

- `Sombras_sobre_el_Nilo_1909_v55.3.html` (capa `v55/src/x_forge17_v553.js`):
  nivel 17, Golfo de Hierro. Detalle en `v55/FORGE_NIVEL17.md`, sección 7.
