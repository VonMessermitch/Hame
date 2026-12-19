# Consola del motor v55 (estilo MOHAA / Call of Duty 1)

`v55/src/x_console_v55.js` — capa aditiva que inyecta `v55/tools/build_v55.py`
después de la integración MRAE. No reemplaza nada anterior.

- Se abre/cierra con la tecla **`** (Backquote) o **F10**.
- La simulación sigue corriendo mientras está abierta; al abrir se suelta el
  puntero y se limpian las teclas de movimiento.
- Historial: flechas ↑/↓. Autocompletado: Tab. Páginas: RePág/AvPág. Escape cierra.
- Los datos de entrada son comandos de texto (no HTML).

API para scripts y pruebas:

```js
MRAE.Console.exec('audit')        // → { ok, lines, value }
MRAE.Console.run('status', {echo:true})
MRAE.Console.open() / close() / toggle() / isOpen()
MRAE.Console.commands             // registro de comandos
MRAE.Console.cvars                // registro de variables
MRAE.Console.register(nombre, {desc, usage, fn})   // comandos nuevos
MRAE.Console.log()                // historial de líneas
```

## Comandos (44 + 11 alias)

### Partida y trampas (estilo MOHAA/CoD)
| Comando | Uso | Qué hace |
|---|---|---|
| `map` / `devmap` | `map <nivel> [checkpoint]` | Inicia un nivel del menú (`lvsel` + `go`). En nivel 15: `map 15 3`. Si el nivel ya estaba construido, el juego puede recargar al menú (comportamiento de v21–v54). |
| `restart` | `restart` | Reinicia el nivel actual. |
| `quit` | `quit` | Recarga la página (vuelve al título). |
| `status` | `status` | Nivel, playing/pausa, FPS, jugador, enemigos, NPCS, contadores MRAE, cvars. |
| `god` | `god [0\|1]` | Inmunidad del jugador (`P.inv` alto mientras dura). |
| `kill` | `kill` | Elimina al jugador (`hitP`). |
| `refill` | `refill [granadas]` | Vida y munición llenas (`refill`). |
| `tp` / `teleport` | `tp <x> <z> [y]` | Teleporta al jugador. |
| `freeze` / `unfreeze` | `freeze [0\|1]` | Congela o reanuda (`playing`). |

### Configuración y teclas
| Comando | Uso | Qué hace |
|---|---|---|
| `set` | `set <cvar> <valor>` | Cambia una variable; si no existe la crea. |
| `seta` | `seta <cvar> <valor>` | Igual y la guarda en `localStorage` (`mrae_console_v55`). |
| `toggle` | `toggle <cvar>` | Alterna 0/1. |
| `get` | `get <cvar>` | Muestra el valor. |
| `bind` / `unbind` / `unbindall` / `binds` | `bind F2 "audit; status"` | Teclas → comandos (se guardan). |
| `exec` | `exec v55/console/verificar.cfg` | Ejecuta un `.cfg` por HTTP (ignora `//` y `#`). |
| `echo`, `clear`/`cls`, `help`/`?`, `cmdlist`, `cvarlist`, `search`, `history` | | Ayuda y listados. |
| `condump` / `captura` | `condump [nombre]` | Descarga el texto de la consola. |

Cvars: `developer`, `god`, `freecam`, `hidehud`, `wireframe`, `fps`, `mrae_overlay`.

### Verificación y capturas
| Comando | Uso | Qué hace |
|---|---|---|
| `selftest` | | `MRAE.Diagnostics.selfTest()` (17 comprobaciones). |
| `gametest` | | `MRAE.Diagnostics.gameTest()` (manos, NPC, guardia, hooks, MG). |
| `audit` | | `MRAE.Diagnostics.audit()` sobre soldados vivos. |
| `fpaudit` | | `MRAE.FirstPerson.audit()` (VM32/VM13). |
| `game` | | Contadores de integración MRAE. |
| `soldiers` / `soldados` | `soldiers [radio]` | Lista soldados cercanos con índice, distancia, rig, manos, velocidad, apuntado. |
| `soldier` | `soldier <índice>` | Detalle de locomoción, apuntado, manos y auditoría. |
| `hands` / `manos` | `hands [radio]` | Revisa mallas de mano, triángulos y que no quede el bloque viejo. |
| `rig` | `rig <índice>` | Muestra el rig MRAE, pivotes, tobillos, dedos lógicos e IK. |
| `tighten` | `tighten [índice\|all]` | Ajusta la mano para solapar el antebrazo (cierra huecos). |
| `overlay` | `overlay [on\|off] [radio]` | Dibuja esqueletos MRAE de soldados cercanos. |
| `view` | `view <índice> [dist] [giro°] [altura]` / `view off` | Cámara libre frente a un soldado. |
| `cam` | `cam [on\|off\|pos x y z\|look x y z\|fov n]` | Cámara libre de verificación. |
| `hud` | `hud [0\|1]` | Oculta/muestra el HUD (deja canvas y consola). |
| `shot` / `captura` | `shot [nombre]` | Descarga PNG del cuadro actual (llama a `draw()` y lee el canvas). |
| `wireframe` | `wireframe [0\|1]` | Modo alambre de la escena. |
| `fps` | `fps [0\|1]` | Contador de FPS. |

Alias en español: `ayuda`, `limpiar`, `mapa`, `estado`, `teleport`, `soldados`,
`manos`, `captura`, `devmap`, `cls`, `?`.

## Script de verificación

`v55/console/verificar.cfg`:

```
exec v55/console/verificar.cfg
```

Ejecuta `status`, `selftest`, `gametest`, `audit`, `fpaudit`, `game`,
`hands 60` y `soldiers 25`.

## Límites

- `noclip` y `notarget` no están implementados (no había forma limpia de
  hacerlos sin tocar el bucle de movimiento/IA de v15–v54).
- `exec` necesita HTTP (no funciona con `file://`).
- `shot` depende de que el navegador permita la descarga.
- `restart`/`map` sobre un nivel ya construido puede recargar al menú, porque
  así lo hace el botón `go` original en varios capítulos.
