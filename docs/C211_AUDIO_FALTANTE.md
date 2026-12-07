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
