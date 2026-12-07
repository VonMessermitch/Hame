# Capítulo 21/1 · Audio faltante

No se generó ningún sonido. Estos son los que pide la FASE I y no existen en el repositorio ni embebidos en el juego. Mientras tanto se usan los sustitutos indicados (o nada).

| Nombre recomendado | Tipo de sonido | Dónde va |
|---|---|---|
| `amb_campanas_lejanas.ogg` | Campanas de iglesia lejanas, irregulares (toque de alarma) | Calles · Pescadores y Plaza de la Aduana |
| `amb_perros_ladrando.ogg` | Perros ladrando a distancia, 2–3 animales | Calles · Pescadores, Curtidores |
| `amb_gritos_lejanos.ogg` | Gritos humanos lejanos e ininteligibles (sin idioma reconocible) | Calles · todas |
| `amb_multitud_civil.ogg` | Murmullo de multitud asustada, 10–20 voces | Muelle 8 y quay del puerto |
| `amb_radio_estatica.ogg` | Radio de válvulas: estática, silbido y código Morse | Interiores militares, Fortaleza |
| `amb_cristales.ogg` | Cristales rotos cayendo / pisados | Interiores y calles con escaparates |
| `amb_madera_cruje.ogg` | Crujido largo de vigas de madera | Interiores (hoy se usa fs_wood con tono grave) |
| `amb_gaviotas.ogg` | Gaviotas | Puerto, Almacenes, Muelle 8 |
| `amb_sirena_barco.ogg` | Sirena / bocina de vapor | Muelle 8, vapor de evacuación |
| `amb_cadenas.ogg` | Cadenas de amarre y de grúa | Puerto (hoy se usa fs_metal con tono grave) |
| `amb_campana_barco.ogg` | Campana de barco | Puerto |
| `vox_ordenes_oficial.ogg` | Órdenes gritadas de oficiales (idioma ficticio o sin palabras claras) | Zonas militares, Fortaleza |
| `amb_motor_barco_cerca.ogg` | Motor de vapor al ralentí, cercano | Vapor de evacuación (hoy se usa boat) |

Formato sugerido: OGG mono 22–32 kHz, 2–6 s (loops de ambiente 10–20 s con corte limpio). Al agregarlos, sumar la entrada en `C.SND_ZONES` (c211/src/c211_datos.js) con el mismo formato que las demás.

Archivos que SÍ están en el repo pero no embebidos (se podrían usar en una fase II): `assets/audio/original/doors/door_wood_open/close.wav` (puertas), `agua/watersound.wav`, `dialogos/GE_cmd_*.wav` (órdenes en alemán).

## Fase II (acontecimientos y objetivos secundarios)

Hoy cada uno de estos momentos suena con muestras que ya existen (indicadas entre paréntesis); con el sonido propio quedaría mejor:

| Nombre recomendado | Qué es | Dónde se usaría |
|---|---|---|
| `ev_puente_crujido.ogg` | Crujido largo de vigas bajo carga y astillado final (3–4 s) | Evento A · puente de campaña (hoy `gb_wood1/2` y `fs_wood*` muy graves) |
| `ev_derrumbe_fachada.ogg` | Desplome de mampostería y cascotes rodando (3–4 s) | Evento D · fachada (hoy `ex_big2` + `gb_stone1/3`) |
| `ev_bengala_encendido.ogg` | Disparo seco, encendido y siseo de bengala de magnesio | Evento C · bengalas del cepelín (hoy `mort_launch` agudo) |
| `ev_campana_bala.ogg` | Campana de bronce golpeada por una bala | Evento B · campanario |
| `ev_cristales_vibran.ogg` | Ventanas que vibran y cristales que caen | Menor · explosión lejana |
| `ev_radio_campana.ogg` | Estática, pitidos y voz lejana de radio de campaña | Objetivo A · radiotelegrafista y petición de artillería |
| `ev_mecha_carga.ogg` | Siseo de mecha encendida (10 s) | Objetivo B · carga en el depósito (hoy `g_pin` + tictac con `fs_metal1`) |
| `vox_c211_*.ogg` | Voces de las líneas nuevas (Dorn, Kell, Asmus, Weiler, Ilsen, Teodor, Abt, Tobber, Ritter, Wendt…) | Todos los acontecimientos (hoy solo subtítulos) |
