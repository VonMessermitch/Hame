# V-MG 19 «Karsk» (fusil ametrallador de Veyrn)

Rol `'lmg'` de pioneros/zapadores de asalto (Pionier Weber/Haas en vGAI). No choca con el Ew-MG12 / MG 08 de Eisenmark (esos son ametralladoras pesadas con cinta refrigerada) ni con el arsenal de Praga: es un arma portátil de cargador, nombre propio de Veyrn.

## Ficha
| Dato | Valor |
|---|---|
| Fabricante | Arsenal Veyrn de Karsk |
| Adopción | 1919 |
| Calibre | 9×56 mm R Veyrn |
| Cargador | **26 cartuchos** (caja curva alargada ~30 %, el modelo muestra 26) |
| Cadencia | semi / auto lento ~400 rpm / auto rápido ~600 rpm |
| Longitud / cañón | 1214 mm / 610 mm |
| Peso | 7,2 kg (sin bípode) |
| Alcance | eficaz 500 m con bípode |
| Marcas | punzón de Veyrn y «V-MG 19» en el cajón |

Fuente: «Low-Poly BAR 1918», TastyTony, CC BY 4.0.

## Archivos
`tools/armas/convertir_vmg19.py` -> `assets/models/weapons/veyrn_vmg19.glb` (+ `src/armas/vmg19_b64.js`); `src/armas/arma_vmg19.js` (`ARMA_VMG19`); visor `src/armas/visor_vmg19.html` (extras `bipode=1`, `modo=`); capturas `docs/img/armas/vmg19_*.png`.
Nodos: cuerpo, cerrojo, brazo_cerrojo, cargador (+cartuchos), manija (carga, lado izquierdo), pasador, selector. Anclas: boca, miras, expulsion, bipode_pivote, manija_carga.

## API
Como ARMA_C10_22 más: `setModo('semi'|'lento'|'rapido')`, `setBipode(bool)`, `setApoyo(bool)` (retroceso x0,35 apoyado). Clips: sacar, guardar, reposo/caminar/correr (pesados, balanceo lento), apuntar, selector, disparo automático con cerrojo y vainas, último tiro con cerrojo abierto, clic, recarga (retén, cargador fuera, nuevo, manija; 5 s), recarga_tactica (3,5 s), armar, bipode_desplegar/plegar, revision, inspeccionar, interaccion.

## Conexión
VM13: slot de arma pesada / `'lmg'` (mag 26). NPC rol `lmg` con el mismo GLB.

## Límites
Bípode procedural; texturas procedurales sin grabados; manos aproximadas (vista en reposo con brazos simples); cargador alargado deformando vértices del original (curvatura simple).
