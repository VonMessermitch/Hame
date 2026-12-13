# Fusil Veyrn V98

Nombre canónico conservado (`equipVeyrnArsenal`: «Fusil Veyrn V98», daño 46). **Corrección de canon (fase 2):** el cargador era 5 (tanda de peines de 5); el modelo es de depósito tubular y el cargador canónico queda en **8** (tubular), munición **9×56 mm R**. En el juego: mag 8, reserva 48, cd 0,62 (antes 0,52: el ciclo del cerrojo del modelo necesita tiempo; la animación se acelera hasta ~2,5×), recarga 3,4 s.

## Ficha
| Dato | Valor |
|---|---|
| Fabricante | Arsenal Veyrn de Karsk |
| Adopción | 1898 (de ahí V98), fusil de reglamento de infantería Veyrn |
| Calibre | **9×56 mm R Veyrn** (ficticio). Aviso: `v50` tiene la etiqueta «FUSIL VEYRN V98 · 7,92»; conviene unificarla a 9×56 R al integrar |
| Mecanismo | cerrojo giratorio, cargador tubular bajo el cañón: 8 + 1 en elevador + 1 en recámara = 10 |
| Longitud / cañón | 1307 mm / 800 mm |
| Peso | 4,18 kg |
| Alcance | eficaz 400 m, miras hasta 1800 m |
| Marcas | punzón de Veyrn en la recámara, número de serie; bayoneta «Rosalie» de aguja |

Nota de canon (resuelta): cargador 8 tubular (`CAP = 8` en `arma_v98.js`); el elevador y la recámara llevan un cartucho más cada uno en el modelo, pero no cuentan como cargador. La etiqueta «7,92» de `v50/src/veyrn_v50.js` y de la HUD de XXI pasó a «9×56 R».

Fuente: «Low-Poly Lebel M1886», TastyTony, CC BY 4.0.

## Archivos
`tools/armas/convertir_v98.py` -> `assets/models/weapons/veyrn_v98.glb` (+ `src/armas/v98_b64.js`); `src/armas/arma_v98.js` (`ARMA_V98`); visor `src/armas/visor_v98.html` (extra `bayo=1`); capturas `docs/img/armas/v98_*.png`.
Nodos: cuerpo, cerrojo (pivote en la manija), percutor, elevador. Anclas: boca, mira_delantera, mira_trasera, expulsion, recamara, ventana_carga, tubo_boca, manija_cerrojo.

## API
Igual que ARMA_C10_22 más: `setBayoneta(bool)`, `interrumpirRecarga()`. Clips: sacar, guardar, reposo/caminar/correr, disparo + ciclo completo (levanta manija, atrás con vaina expulsada, elevador sube el cartucho, adelante, baja; automático tras 0,38 s o a mano), último tiro, clic, recarga cartucho a cartucho por la ventana (interrumpible, evento `_cartucho` suma munición), bayoneta_calar/quitar/estocada, revision, inspeccionar, interaccion.

## Conexión
VM13: slot `'rifle'`. Mapear mag/reload del canon a `est.municion`. NPC rifleman Veyrn usan el mismo modelo sin manos.

## Límites
Bayoneta y cartuchos procedurales; textura sin grabados; manos y posición de la mano sobre la manija aproximadas; brazos en forma de manga simple (vista de apuntado aún poco pulida).

## Integración en el juego unificado (fase 2)
`src/armas/veyrn_fp.js` (`VEYRN_FP`) integra el arma en las misiones de Veyrn: XIX, XX, XXI, 21/1 y Battlefield con el bando de Veyrn (y, para los soldados, también donde haya tropas de Veyrn: XVII, XVIII, Black Sky).
- **Primera persona**: reemplaza el contenido del slot `'rifle'` de la escena VM13 (cámara y escena de v25/v32_vm; no hay una segunda escena). El motor manda: `fire()` dispara la animación, la recarga del motor (`P.rel/P.rld`) acompasa el clip (`anim.vel`), la munición es `P.weapons[slot].mag`, caminar/correr/apuntar salen de VM32. El nivel 21 no dibujaba arma de vista (vmUpd13 solo conoce 13 a 18): se llama a vmUpd13 como nivel 18, igual que hace v50 con XIX/XX.
- **Tercera persona**: los soldados con rol rifle (naval, scout, rifle, winter, r11) llevan el V98. Una sola carga del veyrn_v98.glb, geometría fusionada (una malla por material) y clones por soldado; LOD: veyrn_v98.glb si el soldado está a menos de 44 m y entre los 8 más cercanos, si no el arma vieja. El arma vieja (`n.rif`) sigue en su pivote `mR`: trazadores y poses de mano no cambian.
- **Carga**: `assets/models/weapons/veyrn_v98.glb` como archivo (APK: WebViewAssetLoader). `VEYRN_FP.precargar()` lo llama `ae_boot.js` (misiones con `armasVeyrn: true` en `briefings.json`). Si el veyrn_v98.glb no se puede leer (file://, 404) el juego sigue con las armas viejas, sin errores.
- **Sonido**: el disparo lo reproduce el motor (muestras `rifle` / `ametralladora` / `mg15`); cerrojo, cartuchos y cargador usan los sintetizados del motor (`snd`) vía los eventos `vm.on`.
- **Manos**: `manos_fp.js` tiene antebrazo cónico con articulación de muñeca y codo; ningún brazo termina en el aire (la manga pasa el codo, que queda fuera de cuadro) y al apuntar, si la muñeca queda a menos de 26 cm del ojo, solo se ve la mano. Punto de enganche para un modelo de brazos externo: `brazo.userData.enganche` y `MANOS_FP.usarBrazoExterno(mano, grupo)`.
