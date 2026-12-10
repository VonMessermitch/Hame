# Fusil Veyrn V98

Nombre canónico conservado (`equipVeyrnArsenal`: «Fusil Veyrn V98», cargador 5, daño 46, cd 0,52, recarga 2,2).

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

Nota de canon: el juego usa cargador 5 (tanda de peines de 5); el modelo tiene capacidad visual de 10 (CAP 10). Elegir al integrar; no se tocó el canon.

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
