# Voces con Chatterbox
Corre en el procesador, sin clave ni costo. Desde una carpeta de trabajo con `cb/` (pesos de `ResembleAI/chatterbox`, MIT) y `ref/` (una muestra de voz argentina por personaje, OpenSLR 61, CC BY-SA 4.0):

1. `lineas.py`: reparto e intención de cada línea; escribe los trabajos en JSON.
2. `graba.py TRABAJO.json`: graba las tomas en `sal/`.
3. `elige.py`: las escucha con whisper, corta lo que sobra después de la última palabra y mide tono y ritmo.
4. `termina.py --ya`: elige una por línea, empareja y escribe `voz/*.mp3`. La voz anterior queda en `voz/fish/`.

Los gritos usan `refg/`: la misma muestra más aguda (×1,45, con el timbre conservado), con más presencia y comprimida. Subir solo la emoción dejaba tono de charla: 105 Hz de mediana contra unos 145 así.
Conviene grabar dos o tres semillas por línea y que la memoria tenga 7 GB libres.
