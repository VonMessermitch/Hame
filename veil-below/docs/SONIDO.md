# Sonido de AETHRION: THE VEIL BELOW

Código: `src/70_audio.js`. Muestras: `snd/` (efectos, generadas con `python3 veil-below/tools/audio.py`) y `voz/` (diálogos).
`build.py` embebe las dos carpetas como base64 en `<script type="text/plain" data-snd>`; no hay red, `fetch` ni `blob`.

## Créditos (obligatorio conservarlos)

Texto para la pantalla de créditos:

> Efectos de sonido: «Western Front Sound Sampler», Turkraft Games (itch.io), editados para este juego.
> Puertas: sintetizadas por el proyecto. Voces en español: generadas con Kokoro-82M.

Licencia del pack: `assets/audio/processed/frente/LICENCIA_WesternFront.txt`. Permite usarlo y editarlo dentro de un juego;
prohíbe repartir los archivos sueltos, también editados. `snd/` contiene recortes derivados: en un repositorio público eso
queda expuesto (ya pasaba con los originales en `assets/`). Es una decisión del dueño del proyecto.

## Inventario y decisión por familia

724 archivos de audio en `assets/audio`, `assets/voz`, `trailer/audio` y `trailer/cine_aethrion/aud` (contando cada formato y copia).

| Familia | Archivos (únicos) | Duración total | Procedencia / licencia | Decisión |
|---|---|---|---|---|
| `assets/audio/processed/frente` | 40 (40) | 190 s | Turkraft Games, licencia propia | **Se usan 21**, se excluyen 19 |
| `audio/*/doors` (wav, ogg, mp3) | 18 (6) | 10 s | Sintetizadas por `vGAI/tools/process_audio.py` | **Se usan 4**; las 2 de vidrio no: no hay vidrio |
| `assets/voz/x21` | 93 (93) | 223 s | Kokoro, proyecto | No: diálogos de otra campaña |
| `assets/voz/eis` | 141 (141) | 625 s | Kokoro, proyecto | No: diálogos de otra campaña (incluye MG 08, etc.) |
| `assets/voz/v50` | 69 (69) | 310 s | Kokoro, proyecto | No: diálogos de otra campaña |
| Diálogos sueltos (koller, falk, brenner, civil, varsk) | 32 (8) | 141 s | Kokoro, proyecto | No: personajes de otra campaña |
| `dialogos/` (alemán e inglés) | 28 (7) | 35 s | Sin confirmar | No: dudosa, y son voces humanas de otra guerra |
| `dialogos/gfm` | 52 (13) | 350 s | Sin confirmar (parecen de juego) | No |
| `dialogos/Hoeve` | 56 (14) | 203 s | Sin confirmar (parecen de juego) | No |
| `voz/subfusiles` | 14 (14) | 35 s | Extraídos de juegos o dudosa (ver abajo) | No |
| `audio/processed/armas` | 15 (15) | 40 s | Copia en OGG de los anteriores y `rat_01` | No |
| `voz/items` | 31 (31) | 22 s | Juego comercial (etiquetas `MOH1`) o sin datos | No |
| `trailer/cine_aethrion/aud/sfx` | 92 (92) | 126 s | Juego comercial (etiquetas de estudio y de autores de juegos) | No |
| `trailer/cine_aethrion/aud/d*.wav` | 11 (11) | 20 s | Voz sintética del tráiler | No: diálogo de otra historia |
| `trailer/audio` | 7 (7) | 77 s | `music.wav`: síntesis propia (`trailer/proyecto/music.py`); `v1`–`v6`: narración | No: música épica con percusión bélica y narración de otro juego |
| `audio/*/vehiculos` | 16 (4) | 231 s | Sin confirmar | No: tanques y aviones no existen en 1889 |
| `agua/watersound` | 4 (1) | 91 s | Etiqueta con autor de sonido de juegos (C. Russom) | No: dudosa; el agua sale de `rain_loop` filtrado |
| `voz/fire` | 1 | 3 s | Sin datos | No: dudosa; el fuego sale de `flamethrower_loop` filtrado |
| `voz/charge` | 3 | 25 s | Sin confirmar | No: dudosa, y es una carga de infantería |
| `voz/antitankrifle` | 1 | 5 s | Sin datos | No: dudosa, y no hay fusil antitanque |

Frente excluidas (19): `aircraft_flyby`, `aircraft_mg_near`, `anti_tank_rifle_near`, `field_gun_near`, `howitzer_near`,
`flak_burst_near`, `heavy_shell_incoming`, `shell_heavy_near`, `shell_small_near`, `trench_mortar_near`, `lmg_burst_near`,
`massed_rifles_medium`, `tank_engine_loop` (artillería, aviación, blindados y fuego masivo), `field_telephone_alert`
(no hay teléfono de campaña), `charge_cheer_crowd`, `men_talking_british`, `trench_life_loop` (voces o vida de trinchera),
`night_crickets_loop` (noche en superficie), `cracks_overhead` (balas que pasan: aquí nadie dispara contra el jugador con arma de fuego).

### Procedencia dudosa (no incorporado; decidir)

- **`assets/voz/subfusiles/sten/`** (`Sten_01`, `silenced_sten_01`, `sten_reload`, `sten_reload_not_empty`) y su copia en
  `audio/processed/armas/`. `Sten_01` no dice nada de su origen; `sten_reload_not_empty` trae datos de Pro Tools de agosto
  de 2003. En la carpeta hermana, `MP40_01.wav` declara `Copyright: Forgotten Hope 2` y otros llevan firmas de autores de
  sonido de juegos (`Deepz0ne`). Todo apunta a una extracción de juegos. Mientras tanto la Sten suena con tres tiros
  recortados de `smg_burst_near`.
- `voz/fire`, `voz/charge` (`silbato` firmado por S. Goldberg, 2003), `antitankrifle/rat_01`, `dialogos/`, `vehiculos/`.
- Aviso aparte: otros juegos del repositorio (v34, v35, `sonidos_faccion.js`, el tráiler) usan hoy material de estas familias.

## Arma → muestra

| Arma / acción | Muestras (`snd/`) | Fuente | Síntesis de respaldo |
|---|---|---|---|
| Pistola de chispa | `fogonazo` + `pistola` grave + `fusil` grave + `eco` ×2 | flare_launch, pistol_near, rifle_lebel, echo_trench | sí |
| Revólver | `pistola` + `fusil` filtrado + `eco` | pistol_near, rifle_lebel, echo_trench | sí |
| Mannlicher | `fusil` ×2 (la segunda grave) + `eco` ×2; luego `cerrojo` | rifle_lebel, echo_trench | sí |
| Sten | `sten_a/b/c` en rueda + `sten_cola` al soltar + `eco` | smg_burst_near | sí |
| Ballesta | `mec_0` + `paso_tabla_0` | door/bullet_on_armour, door_wood_close | sí |
| Recargas y cerrojo | `mec_0`, `mec_1`, `mec_2`, `mec_corre` | bullet_on_armour, barbed_wire, puerta de acero | sí |
| Clic en vacío | `mec_0` + `mec_1` | idem | sí |
| Casquillos (Mannlicher y Sten) | `casquillo` | bullet_on_armour agudizado | no |

Los tiempos de recarga están en `RECARGAS` (`70_audio.js`) y siguen las claves de `MANEJO` (`35_manos.js`) y las duraciones
`rec`/`vel` de `ARMAS` (`10_datos.js`). Si cambian esas claves hay que mover los tiempos.

## Otros usos

| Qué | Muestras |
|---|---|
| Pasos: roca | `paso_roca_0..3` (golpes de casco de `hooves_gallop` + grano de metralla) |
| Pasos: grava (mina) | `paso_grava_0..3` (metralla, escombro, saco) |
| Pasos: tabla (plataforma de la jaula) | `paso_tabla_0..2` (puerta de madera + saco) |
| Pasos: blando y mojado | `paso_blando_0..2`, `paso_barro_0..2` (saco + chapoteo sintético) |
| Peso | kirrik agudo y flojo; drunvak con `alambre`/`metal`; bharuk, vigía y durmiente graves con golpe sintético |
| Cuerpo a cuerpo | `silbo`, `carne`, `piedritas`, `rebote`, `metal`, `puerta_madera_golpe` |
| Criaturas | síntesis + `resoplido` (caballo, transpuesto); constructos: `escombro` + `gong`; Drakhar: `trueno`, `resoplido`, `silbo` |
| Piedra, temblor, derrumbe | `escombro`, `piedritas`, `trueno`, `derrumbe` |
| Puertas, campana, torno, bengala | `puerta_*`, `gong`, `cadena` (orugas), `fogonazo` + `bengala` |
| Ambiente en bucle | `amb_galeria`, `amb_abismo`, `amb_agua` (rain_loop, thunder), `amb_orun` (granos de gong), `amb_viento` (rain_loop), `amb_fuego` (flamethrower + chasquidos) |
| Sucesos sueltos | goteo (sintético), crujido (puerta de madera grave), piedrita, metal lejano, piedra que cae, trueno lejano, `alondra` en la chimenea |

Sin muestra (sólo síntesis): dolor, jadeo y muerte del jugador, cuerno drunvak, vendas, papel de mochila y cuaderno, zumbido de la Grieta.

## Cómo funciona

- **Carga:** los efectos se decodifican al iniciar; cada voz hablada recién cuando se dice y se libera después.
- **Voces simultáneas:** 20 de efectos (prioridad diálogo > jugador > combate > pasos de otros > ambiente) más 6 bucles como mucho.
- **Distancia y oclusión:** ganancia por distancia, pasa-bajos a partir de 6 m y a 850 Hz si no hay línea de vista; nada a más de 45 m.
- **Cueva:** reverberación por convolución, con distinta cantidad según la zona, y colas con `eco` en los tiros.
- **Zonas:** `zona()` decide por posición y estilo de celda (`M.st`); las capas se funden en ~1,3 s.
- **Bucles:** cada archivo es periódico con 0,25 s repetidos a cada lado; se usa `loopStart`/`loopEnd`, así el silencio
  que agrega mp3 no cae dentro del bucle.
- **Estado sin llamada propia:** farol, venda, mochila y cuaderno se detectan en `SON.cuadro`.
- **Pruebas:** `SON.depurar = true` relanza las excepciones; `SON.errores` las guarda siempre; `SON._diag()` informa voces y bucles.

## Sin verificar

Nadie escuchó el resultado: sólo se midieron decodificación, errores, niveles y discontinuidad de los bucles. Falta probar
de oído la mezcla, el parecido de los pasos derivados y los chasquidos de recarga, y el rendimiento en un teléfono real.
