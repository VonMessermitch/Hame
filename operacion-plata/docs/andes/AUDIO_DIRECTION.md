# Sonido

- Sin música heroica en la misión 1: viento, olas, lluvia, motor y chapa que cruje.
- Las órdenes llegan por megáfono, con la voz filtrada.
- El silencio importa: en la carta y en los prismáticos baja casi todo.

| Sonido nuevo | Uso |
|---|---|
| `lluvia`, `trueno` | tormenta |
| `metal1`–`metal3`, `cruje1`, `cruje2` | casco |
| `sirena`, `timbre` | buques y telégrafo de máquinas |

Son 46 frases nuevas, hechas con Kokoro-82M. Hay solo dos voces masculinas en español, variadas en tono y velocidad, así que algunos personajes se parecen. No hay acento chileno.

**No se probó de oído:** solo se comprobó que los archivos existen y suenan en el momento previsto.

## Voces con Fish Audio
`python3 tools/voces_fish.py x4` rehace las líneas que faltan de ese prefijo (`--rehacer`, todas). La clave la pone el proxy o la variable `FISH_API_KEY`. Son 97 líneas, toda la campaña de los Andes, con el modelo gratuito y voces de la biblioteca; el elenco está en `ELENCO`.

**Límite:** se probó pedir acento argentino por etiqueta y no salió: medido, no aparece el yeísmo rioplatense («sh»). Son voces neutras o latinas. Las 81 líneas de Operación Plata también pasaron a Fish (`python3 tools/voces_fish.py "^[b-ipr][0-9]" --rehacer`). Formosa sigue con Kokoro. `tools/voces.py` se conserva.

Pasos en la nieve y milonga de la guitarra: sintetizados por `tools/nieve_audio.py`; la melodía es original.

Misión 2: voces con Fish Audio (modelo gratuito) y Morse sintetizado en el momento (`SON.tono`). Dos líneas, «¿Qué escucha, cabo?» y «¡El haz!», conviene escucharlas: el control automático no las entendió del todo.

## Voces de la misión 3
Cincuenta y cinco líneas con Fish Audio (`s2.1-pro-free`), solo con voces de la biblioteca con licencia; ninguna es clon de una persona conocida. Nadie las revisó de oído todavía.

## Música tocada

- **«Una sola puerta»**, versión `refugio` (1:28, una sola estrofa): suena en la cinemática del refugio. `REFU` (`src/94y_refugio_datos.js`) guarda el tiempo de cada nota; de ahí salen las manos y el fuelle.
- **«Vigilia de Ceniza»** y **«Luz de Peumo»**: banda sonora del menú, una atrás de la otra (`SON.menu`). Las misiones conservan su música.
- Van aparte en `musica/`. Sin conexión o abriendo el HTML suelto, la escena usa una copia liviana incluida y el menú vuelve al tema anterior.
- Rehacer: `tools/zamba.py` y después `tools/musica.py CARPETA_WAV`.

## Combate en Formosa

«Quebracho de Acero» entra sola cuando hay tiroteo a menos de 75 m (`PELEA`, `src/71_pelea.js`). Intro, cuerpo en vuelta (compases 5 a 32) y, al apagarse los tiros, salto al [FINAL] en la barra siguiente. Tras unas dos vueltas cierra y descansa 40 s aunque siga la batalla. Baja con las voces y en las cinemáticas; no se pisa con la otra música. Solo en la campaña de Formosa. Sin conexión no suena.
