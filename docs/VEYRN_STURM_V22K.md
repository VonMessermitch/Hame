# Sturm V22K «Varnholt» (Veyrn)

Variante de culata plegable del subfusil canónico **Sturm V22** de la Coalición de Praga/Veyrn. No reemplaza al V22: en la fase 2 las misiones de Veyrn lo adoptan (`equipVeyrnArsenal`, XXI y v50: smg, cargador **40 de 9,9×26**, reserva 120, cd 0,0857, daño 18, recarga 2,2, nombre «Subfusil Sturm V22K»).

## Ficha
| Dato | Valor |
|---|---|
| Fabricante | Sturm-Werke Varnholt (taller de armas de Varnholt, de ahí el apodo) |
| Adopción | prototipo de 1922 para tropas de asalto y tripulaciones; serie corta en el Golfo de Hierro y Karsk |
| Calibre | 9,9×26 mm Veyrn (cartucho ficticio) |
| Cadencia | ~700 rpm (ciclo 0,083 s; coherente con el cd 0,085 del canon) |
| Cargador | 40 cartuchos, caja curva (canon V22: 32) |
| Longitud | 953 mm con culata desplegada, ~750 mm plegada |
| Peso | 3,6 kg |
| Alcance práctico | ~150 m (eficaz 100 m) |
| Marcas | punzón de Veyrn y «STURM V22K» en el cajón (no grabadas en textura, ver límites) |

Fuente del modelo: «Low-Poly Danuvia 43M», TastyTony, CC BY 4.0 (ver `docs/CREDITOS_MODELOS.md`).

## Archivos
- `tools/armas/convertir_sturm_v22k.py` -> `assets/models/weapons/veyrn_sturm_v22k.glb` (+ `src/armas/sturm_v22k_b64.js` para visores sin servidor).
- `src/armas/arma_sturm_v22k.js` (`ARMA_STURM_V22K`), motor común `src/armas/nucleo_armas.js`, manos `src/armas/manos_fp.js`.
- Visor: `src/armas/visor_sturm_v22k.html` (params `cam=fp|orb`, `aim=1`, `anim=<clip>&t=`, `disp=`, `plegada=1`, `mun=`, `ui=0`, `manos=0`).
- Capturas: `docs/img/armas/sturm_v22k_*.png`.

Escala real, cañón -Z, arriba +Y, origen en la empuñadura. Nodos: cuerpo, cerrojo, cargador (+cartuchos_a/b), reten, culata (pivote), culata_apoyo, seguro. Anclas: boca, mira_delantera, mira_trasera, expulsion, cargador, gatillo_punta, agarre_*, manija_cerrojo, mejilla.

## API (igual que ARMA_C10_22)
`ARMA_STURM_V22K.cargar(url|b64, cb)`, `.play(nombre)`, `.update(dt, estado)`, `.on(evento, fn)`, `.disparar()`, `.setDetalle(n)`.
Extras: `setModo('auto'|'semi'|'rafaga')`, `rafaga(n)`. Estado: `{apuntando, caminando, corriendo, giro, ...}`.
Clips: sacar, guardar, reposo/caminar/correr, disparo (cerrojo ciclando a cadencia, vainas, fogonazo, retroceso con subida), último tiro (cerrojo atrás), clic, recarga (4,5 s), recarga_tactica (3,1 s), plegar_culata, desplegar_culata, inspeccionar, seguro, interaccion. Eventos: disparo, vaina, cargador_fuera/dentro, cerrojo, etc.

## Conexión al juego
Ver «Integración en el juego unificado» al final.

## Límites
Texturas procedurales (sin grabados de marca); manos aproximadas (agarre y guardamanos verificados solo en capturas); la culata plegada es una rotación rígida; sin sonido.

## Integración en el juego unificado (fase 2)
`src/armas/veyrn_fp.js` (`VEYRN_FP`) integra el arma en las misiones de Veyrn: XIX, XX, XXI, 21/1 y Battlefield con el bando de Veyrn (y, para los soldados, también donde haya tropas de Veyrn: XVII, XVIII, Black Sky).
- **Primera persona**: reemplaza el contenido del slot `'smg'` de la escena VM13 (cámara y escena de v25/v32_vm; no hay una segunda escena). El motor manda: `fire()` dispara la animación, la recarga del motor (`P.rel/P.rld`) acompasa el clip (`anim.vel`), la munición es `P.weapons[slot].mag`, caminar/correr/apuntar salen de VM32. El nivel 21 no dibujaba arma de vista (vmUpd13 solo conoce 13 a 18): se llama a vmUpd13 como nivel 18, igual que hace v50 con XIX/XX.
- **Tercera persona**: los soldados smg, assault y officer llevan el V22K. Una sola carga del veyrn_sturm_v22k.glb, geometría fusionada (una malla por material) y clones por soldado; LOD: veyrn_sturm_v22k.glb si el soldado está a menos de 44 m y entre los 8 más cercanos, si no el arma vieja. El arma vieja (`n.rif`) sigue en su pivote `mR`: trazadores y poses de mano no cambian.
- **Carga**: `assets/models/weapons/veyrn_sturm_v22k.glb` como archivo (APK: WebViewAssetLoader). `VEYRN_FP.precargar()` lo llama `ae_boot.js` (misiones con `armasVeyrn: true` en `briefings.json`). Si el veyrn_sturm_v22k.glb no se puede leer (file://, 404) el juego sigue con las armas viejas, sin errores.
- **Sonido**: el disparo lo reproduce el motor (muestras `rifle` / `ametralladora` / `mg15`); cerrojo, cartuchos y cargador usan los sintetizados del motor (`snd`) vía los eventos `vm.on`.
- **Manos**: `manos_fp.js` tiene antebrazo cónico con articulación de muñeca y codo; ningún brazo termina en el aire (la manga pasa el codo, que queda fuera de cuadro) y al apuntar, si la muñeca queda a menos de 26 cm del ojo, solo se ve la mano. Punto de enganche para un modelo de brazos externo: `brazo.userData.enganche` y `MANOS_FP.usarBrazoExterno(mano, grupo)`.
