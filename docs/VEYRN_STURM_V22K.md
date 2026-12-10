# Sturm V22K «Varnholt» (Veyrn)

Variante de culata plegable del subfusil canónico **Sturm V22** de la Coalición de Praga/Veyrn. No reemplaza al V22: el canon
(`vGAI/src/missions_veyrn_vgai.js`, `equipVeyrnArsenal`: smg, cargador 32, cd 0,085, daño 18, recarga 2,1, nombre «Subfusil Sturm V22») queda intacto.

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
- VM13: slot `'smg'`; cargar el GLB y registrar `ARMA_STURM_V22K` como vista de ese slot (mag 40, cd 0,083).
- mkGun/NPC: usar el mismo modelo con el rol smg; para respetar el canon, NPC Veyrn siguen con V22 (mag 32) y el V22K se reserva a elites/jugador.
- No se integró en niveles ni se regeneró HTML raíz.

## Límites
Texturas procedurales (sin grabados de marca); manos aproximadas (agarre y guardamanos verificados solo en capturas); la culata plegada es una rotación rígida; sin sonido.
