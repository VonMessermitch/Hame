# Integración técnica

| Archivo | Contenido |
|---|---|
| `src/13_andes_datos.js` | personajes, diálogos y ficha de la misión |
| `src/92_andes_piezas.js` | facciones `chi` y `mar`, uniformes |
| `src/93_andes_mapas.js` | mar de tormenta, lluvia, cubierta, sollado y puente |
| `src/94_andes.js` | guion de la misión |
| `tools/navio.py`, `tools/horno.py`, `tools/leer_glb.py` | preparan los modelos navales |
| `tools/soldados_chile.py` | prepara los soldados chilenos |

## Cambios en archivos que ya existían
- `src/40_soldados.js`: acepta cuerpos nuevos marcados con `nv` y el fusil chileno. Los cuerpos anteriores siguen el mismo camino.
- `src/70_audio.js`: sonido continuo de lluvia.
- `build.py`, `tools/voces.py`, `tools/audio.py`: suman las carpetas y sonidos nuevos.

three.js sigue en r128. Los controles no cambiaron.

## Cómo se mueve el barco
El barco está quieto. Se inclina `MUN.ext`, el grupo con el mar y los otros buques. `MAREA` guarda la fuerza y `olaM(x, z, t)` da la altura de la ola.

## Para quitar la campaña
Borrar los cuatro `src` de la tabla y volver a compilar. Las otras dos no dependen de ellos.

## Cambios de esta entrega en archivos comunes
- `src/22_luz.js`: la sombra del sol ya no apaga lámparas ni fogonazos. Vale para las tres campañas.
- `src/45_ia.js`: aviso cuando el jugador le tira a un rendido.
- `src/40_soldados.js`: Madsen para `chi` y `par`.
- `src/85_mapas.js`, `87_formosa_mapas.js`, `88_formosa_vida.js`: los autos de cajas pasaron a `autoQ`; `auto` sigue en `25_arquitectura.js`.
