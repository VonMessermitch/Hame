# Aethrion: The Veil Below (1889)

RPG de exploración y extracción en primera persona, para Android en horizontal. Un solo archivo: `index.html`, sin red.

- **Armar:** `python3 veil-below/build.py`
- **Voces:** `python3 veil-below/tools/voces.py CARPETA_KOKORO`
- **Código:** `src/` (base, datos, mundo, entes, jugador, velo, interfaz, audio, arranque). El mapa está en `trazar()`, `src/20_mundo.js`.
- **Documentos:** `docs/AUDITORIA.md`, `docs/VELO_1889_CANON.md`

Teclado: WASD, ratón, Mayús corre, E usa, Q esquiva, F patea, C agacha, L farol, X arma, R recarga, clic derecho cubre o apunta, H venda, G bengala, I mochila, M cuaderno, T orden.

## Créditos
«First Person arms» de DJMaesen (Sketchfab), CC BY 4.0, modificado. Armas de fuego, las tres CC BY 4.0, de Sketchfab y modificadas (reducidas, reorientadas y con piezas móviles separadas): «Mannlicher M95» de Vasikle, «STEN Mk5» de Alexander Kirby y «Low-Poly Nagant M1895» de TastyTony. Cascos: «Great War helmets» de Volmet (Sketchfab), CC BY 4.0, repintados y escalados. three.js y Yuka, MIT. Voces: Kokoro-82M, Apache 2.0. Efectos de sonido: «Western Front Sound Sampler», Turkraft Games (itch.io), editados para este juego; puertas sintetizadas por el proyecto. Planchas de equipo y entorno: generadas con Tripo para este proyecto.

`snd/` no está en git (la licencia de los efectos no permite repartir los archivos sueltos). Antes de compilar: `python3 veil-below/tools/audio.py`. Sin esos archivos el juego compila igual y usa sonido sintetizado.
