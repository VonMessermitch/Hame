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
Ver «Integración en el juego unificado» al final (cargador 26 de 9×56 R).

## Límites
Bípode procedural; texturas procedurales sin grabados; manos aproximadas (vista en reposo con brazos simples); cargador alargado deformando vértices del original (curvatura simple).

## Integración en el juego unificado (fase 2)
`src/armas/veyrn_fp.js` (`VEYRN_FP`) integra el arma en las misiones de Veyrn: XIX, XX, XXI, 21/1 y Battlefield con el bando de Veyrn (y, para los soldados, también donde haya tropas de Veyrn: XVII, XVIII, Black Sky).
- **Primera persona**: reemplaza el contenido del slot `'lmg'` de la escena VM13 (cámara y escena de v25/v32_vm; no hay una segunda escena). El motor manda: `fire()` dispara la animación, la recarga del motor (`P.rel/P.rld`) acompasa el clip (`anim.vel`), la munición es `P.weapons[slot].mag`, caminar/correr/apuntar salen de VM32. El nivel 21 no dibujaba arma de vista (vmUpd13 solo conoce 13 a 18): se llama a vmUpd13 como nivel 18, igual que hace v50 con XIX/XX.
- **Tercera persona**: los soldados lmg / mg (p. ej. «Ametrallador Brauer» del XXI) llevan la V-MG 19. Una sola carga del veyrn_vmg19.glb, geometría fusionada (una malla por material) y clones por soldado; LOD: veyrn_vmg19.glb si el soldado está a menos de 44 m y entre los 8 más cercanos, si no el arma vieja. El arma vieja (`n.rif`) sigue en su pivote `mR`: trazadores y poses de mano no cambian.
- **Carga**: `assets/models/weapons/veyrn_vmg19.glb` como archivo (APK: WebViewAssetLoader). `VEYRN_FP.precargar()` lo llama `ae_boot.js` (misiones con `armasVeyrn: true` en `briefings.json`). Si el veyrn_vmg19.glb no se puede leer (file://, 404) el juego sigue con las armas viejas, sin errores.
- **Sonido**: el disparo lo reproduce el motor (muestras `rifle` / `ametralladora` / `mg15`); cerrojo, cartuchos y cargador usan los sintetizados del motor (`snd`) vía los eventos `vm.on`.
- **Manos**: `manos_fp.js` tiene antebrazo cónico con articulación de muñeca y codo; ningún brazo termina en el aire (la manga pasa el codo, que queda fuera de cuadro) y al apuntar, si la muñeca queda a menos de 26 cm del ojo, solo se ve la mano. Punto de enganche para un modelo de brazos externo: `brazo.userData.enganche` y `MANOS_FP.usarBrazoExterno(mano, grupo)`.

El motor no entrega ametralladora ligera al jugador en esas misiones (solo rifle, smg, revólver); si `P.cur === 'lmg'` con `P.weapons.lmg` definido, la vista usa la V-MG 19 (probado con un arma de prueba: `docs/img/unificado/veyrn_19_vmg19_prueba_*.png`).
