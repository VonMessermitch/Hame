# Procedencia de los sonidos de armas, misiones y ambiente

Lo arma `tools/banco_audio.py`. Recortes CC0 y síntesis: `tools/fuentes.py` -> `banco/fuentes/armas/`.

## Del repositorio (uso personal)

- `trailer/cine_aethrion/aud/sfx`, `assets/voz` (armas, recargas, objetos, agua, fuego, fusil antitanque), `assets/audio/processed/doors`: snd/ y banco/.
- Western Front (`assets/audio/processed/frente`, `veil-below/snd`): su licencia permite usarlo y editarlo dentro del juego, no repartir los archivos sueltos. Los recortes van a `banco/_wf/` (ignorado por git) y solo viajan dentro del paquete del juego (`sonidos/banco.json`, `snd/`).
- Voces del juego (`voz/*.mp3`): murmullo `voces_b`. Síntesis propia: `alarma_b`, `campana_lejos`.

## CC0 (dominio público), bajados el 23/12/2026

| id | autor | título | licencia | URL | se usa en |
|---|---|---|---|---|---|
| 802673 | Walking.With.Microphones | Mauser 98k - bolt-action mechanism sound | CC0 1.0 | https://freesound.org/people/Walking.With.Microphones/sounds/802673/ | cerrojo1 |
| 263459 | rammbostein | Mosin Nagant Bolt.wav | CC0 1.0 | https://freesound.org/people/rammbostein/sounds/263459/ | cerrojo2 |
| 370345 | Zott820 | Mosin Nagant Bolt Action Cycle | CC0 1.0 | https://freesound.org/people/Zott820/sounds/370345/ | cerrojo3 |
| 210102 | GrayJoy | Brass bullet shell casing drop onto concrete, multiple takes | CC0 1.0 | https://freesound.org/people/GrayJoy/sounds/210102/ | vaina1-3 |
| 31574 | Walter_Odington | ship_creak.mp3 | CC0 1.0 | https://freesound.org/people/Walter_Odington/sounds/31574/ | cr_chapa1-3 |
| 456814 | Breviceps | Creaking Wood | CC0 1.0 | https://freesound.org/people/Breviceps/sounds/456814/ | cr_madera1 |
| 377552 | Mafon2 | Wooden Creak | CC0 1.0 | https://freesound.org/people/Mafon2/sounds/377552/ | cr_madera2 |
| 353233 | Sojan | Ship Bell Single Ring | CC0 1.0 | https://freesound.org/people/Sojan/sounds/353233/ | campana_barco |
| 584945 | richwise | Rain Loop 1 | CC0 1.0 | https://freesound.org/people/richwise/sounds/584945/ | lluvia_b |
| 683420 | SholeColtis | Short_Thunder_Deep.wav | CC0 1.0 | https://freesound.org/people/SholeColtis/sounds/683420/ | trueno_b |
| 446753 | BlueDelta | Heavy Thunder Strike - no Rain - QUADRO.wav | CC0 1.0 | https://freesound.org/people/BlueDelta/sounds/446753/ | trueno_b |
| FSL: Mosin Nagant M_21P (tomas 1 y 2) | The Free Firearm Sound Library | | CC0 según https://opengameart.org/content/the-free-firearm-sound-library | https://opengameart.org/sites/default/files/Prepared%20SFX%20Library.7z | mann_b, fusil_b |
| FSL: 1917 B_24P | ídem | | CC0 | ídem | mann_c |
| FSL: 1911 A_42P | ídem | | CC0 | ídem | pistola_b |

## Fusil de cerrojo (`recursos/fusil_cerrojo/fz_*.mp3`)
Recortados del video de referencia que aportó el dueño del proyecto. Uso personal, no redistribuir. Detalle en `recursos/fusil_cerrojo/README.md`.

## Pasos en barro (`snd/barro1-3`)
De `veil-below/snd/paso_barro_0..2` (pack Western Front): solo dentro del juego.

## Vickers argentino (26/12/2026)

`mg_vk1`–`mg_vk8`, `vk_ral`, `vk_marcha`, `vk_acel`, `vk_oruga`: recortes de un video de muestra que aportó el usuario (10 s). Los corta `tools/vickers_audio.py`; el video no va al repositorio. La cola de cada disparo está armada con el ruido que queda entre tiros, porque el video termina en plena ráfaga. Los usa `src/98v_vickers.js`.

## Blindados uruguayos P-28 (27/12/2026)

`bu_*` (24 sonidos): recortes y rearmados de grabaciones que ya estaban en el repositorio, hechos con `tools/blindados_audio.py`. Los que salen de Western Front van a `banco/_wf/` y se usan solo dentro del juego.
