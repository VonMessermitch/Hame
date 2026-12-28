# Audio: revisión, mezcla y espacio

Todo lo de acá está **medido, no escuchado** (Chromium sin pantalla; ningún teléfono). El juego usa Web Audio, que mezcla en 32 bits flotante; `tools/audio_revisa.py` analiza los archivos en 64 bits. EAX y XACT son de Windows y no se usan: se implementaron sus ideas con Web Audio.

## Cómo repetir las mediciones

    python3 operacion-plata/tools/audio_revisa.py                        # los 1215 archivos, sin tocarlos
    cd operacion-plata && python3 build.py
    node tools/audio_mide.cjs SALIDA m2 m3 f3 a1 col tanque dialogo ciclo cerca

`audio_mide.cjs` reemplaza el AudioContext por uno fuera de línea que avanza con el juego y guarda salida, efectos, voz y señal previa al limitador. Las partidas tienen azar: entre corridas los números de escena varían 1 a 2 dB.

## Archivos (snd, voz, musica, banco, cerrojo)

| Qué | Encontrado | Qué se hizo |
|---|---|---|
| Rotos, vacíos | 0 de 1215 | — |
| Frecuencias | 24, 32, 44,1 y 22,05 kHz; 1209 mono | nada: el navegador remuestrea |
| Pico real sobre 0 dBTP dentro del MP3 | 50 (hasta +6,4) | nada: la salida tiene margen y no recorta |
| Disparos y explosiones densos o saturados de origen | `mann`, `ex1`, `exg1`, `steyr` y otros | no se puede arreglar sin cambiar el sonido |
| Componente continua | 16, máximo 0,036 | la quita el pasaaltos de 65 Hz de la salida |
| Silencio inicial de 235 a 490 ms | `rec_pis_b/c/d`, `rec_smg_b/c/d` (la recarga sonaba tarde) | se saltea al reproducir |
| Arranque en seco / final sin fundido | 16 / 58 | rampa de 2 ms y fundido de 8 ms al reproducir (no en bucles) |
| Voces (823, con `VOZ_DB`) | parejas: p5 −15,6, mediana −14,5, p95 −14,1 LUFS momentáneos | nada |
| Familias de armas | `mann_b`, `mann_c`, `fusil_b` hasta 9 dB abajo del original | +3, +2,5 y +2,5 dB al reproducir |

## Mezcla en juego (30 s por escena)

| Escena | Pico dBFS antes → después | LUFS | Cortes en seco | Voz sobre efectos, p10 / mediana dB |
|---|---|---|---|---|
| m2 combate | −3,3 → −3,2 | −15,9 → −15,7 | 2 → 0 | −4,5 / 9,3 → −2,8 / 10,8 |
| m3 | −3,2 → −3,3 | −17,6 → −18,6 | 0 → 0 | 7,9 / 24 → 12,2 / 27 |
| f3 | −2,8 → −3,0 | −16,9 → −17,7 | 2 → 0 | 6,1 / 20 → 10,4 / 24 |
| a1 | −4,6 → −4,6 | −18,4 → −18,4 | 2 → 0 | 10,9 / 25 → 15,4 / 28 |
| Colonia | −3,3 → −3,1 | −16,2 → −16,3 | 0 → 0 | 4,3 / 23 → 6,6 / 26 |
| tanque | −3,2 → −3,6 | −15,5 → −16,0 | 2 → 0 | −2,3 / 9,7 → −1,6 / 11,3 |

Recorte 0 % antes y después: la salida ya estaba sana y no se cambió. La voz sigue quedando por debajo de los efectos en los instantes más fuertes de `m2` y `tanque`.

## Cercanía y dirección (un mismo sonido, campo)

| Distancia | Diferencia entre oídos, de costado | Sala respecto del directo (frente) | Atrás respecto de adelante |
|---|---|---|---|
| 1 m | 0–2 → 14–15 dB | −29 → −38 dB | igual → más opaco y 1,5 dB abajo |
| 3 m | 7 → 14 dB | −29 → −35 dB | igual → 3 dB abajo |
| 10 m | 11 → 12 dB | −28 → −27 dB | igual → 2 dB abajo |
| 30–80 m | sin cambios apreciables | sin cambios | pasa-bajos a 6 kHz |

## Qué hace ahora (`src/70a_mezcla.js`)

- **Categorías** armas, explosiones, pasos, ambiente y motores, interfaz (con volumen en Ajustes), más voces y música. La música de las escenas pasó del volumen de efectos al de música.
- **Límite de voces** por sonido, categoría y total según la calidad; si no hay lugar cae la de menor peso con 25 ms de fundido.
- **Bajada bajo diálogo** por categoría, además de la de todo el bus de efectos.
- **HRTF** hasta 14 m (6 a la vez en calidad media, 10 en alta, ninguna en baja). El resto, paneo simple.
- **Cerca:** hasta +3 dB al lado del jugador y casi sin sala.
- **Oclusión** con `rayo()`: a medias o total; 8 consultas nuevas cada décima, memoria de 0,4 s. Colonia conserva la suya.
- **Salas:** se suman descampado, casa de madera, bodega y túnel o cueva; relevo entre dos convolvedores sin hueco.
- **Sin chasquidos:** voz cortada, cambio de capítulo, pausa y volúmenes con rampa.
- No hay Doppler nuevo ni retardo nuevo (el de propagación ya existía).

## Costo (escritorio x86, fuera de línea; un teléfono será varias veces más)

24 fuentes y una sala 2,8 % de un núcleo; con 6 HRTF 3,3 %; con 10, 4,0 %; dos salas durante el relevo (2,8 s) 5,4 %. Un `rayo()`: 24 µs.

## Arma → muestra (sin cambios: no se agregó ni quitó ningún sonido)

| Arma | Propia | De otros (más de 70 m) |
|---|---|---|
| Fusil Mannlicher M95 | `fz_tiro1`, `fz_tiro2` | además `mann`, `mann2`, `mann_b`, `mann_c` (`fusil_lejos1/2`) |
| Pistola Steyr M1912 | `steyr` | `steyr`, `pistola_rev`, `pistola_wf` (`pistola_lejos`) |
| Subfusil Bergmann | `subfusil` | `subfusil`, `_sten`, `_mp40`, `_ppsh`, `_beretta`, `_sten2` (`subfusil_lejos`) |

## Para decidir de oído

- Si lo cercano quedó demasiado seco o demasiado fuerte.
- Si el HRTF con auriculares convence, y cómo suena por el parlante del teléfono.
- Si en combate pleno se nota que se cortan colas de disparos (en `m2`, alrededor de 1 de cada 10 voces se releva y otra no entra).
- El nivel de `mann_b`, `mann_c`, `fusil_b` y las salas nuevas.
- El recorte del silencio de las recargas contra la animación.
