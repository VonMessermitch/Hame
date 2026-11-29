# REF 07 · Revisión de todos los puntos vs. tu versión, y adiciones nuevas

Método: para cada ítem, `grep` en `Sombras_sobre_el_Nilo_1909_v50.html`, `src/*.js` y `vGAI/src/*.js`. **Las búsquedas son por texto**: «0 coincidencias» significa que no lo encontré, no que sea imposible que exista.

## A · Revisión de los 15 ítems originales
| # | Tema | ¿Lo tiene Aethrion? | Qué falta |
|---|---|---|---|
| 1 | Visibilidad acumulativa | Percepción instantánea (`computePerception`) | Acumulador temporal, `noticescale`, obstrucción (ver 16) |
| 2 | Amenaza | No encontrado | Puntuación por arma/distancia/atacantes |
| 3 | Sonidos | `hearE33` radial, sin tipos ni probabilidad | Eventos tipados, `sound_awareness`, investigar con `leash` |
| 4 | Alarma | Barks/refuerzos en `v18`; no por compañero caído | `notifyDeath`, nodo de alarma |
| 5 | Badplace | No encontrado | Registro con radio, equipo y duración |
| 6 | Granadas | Granada de palo; reacción de la IA sin verificar | Predicción de caída, aviso a escuadra, validar trayectoria |
| 7 | Cobertura | `allocateCoverSlots` | Reserva persistente, rechazar rutas al enemigo, tiempo de escondite |
| 8 | Disfraz | Solo cinemática (`v27`) | **Toda la mecánica** (REF 06) |
| 9a | Correr y disparar | 0 coincidencias | Estado de avance disparando |
| 9b | Ametrallador | Hay nidos y MG08; comportamiento sin verificar | Arco de tiro, abandono, dueño único |
| 9c | Sin arma | Casi nada | Estado completo |
| 10 | Perro | Solo cinemática (`v25`) | IA enemiga/aliada |
| 11 | Vehículos | Hay tanques/blindados (`vehicles_at_vgai.js`) | Acelerador con rampa, torreta independiente (verificar) |
| 12 | Navegación | Rejilla `NV` | Costes por celda, obstáculos dinámicos |
| 13 | Barriles/explosiones | 9 coincidencias de «barril» | Cadena de explosiones, daño en radio |
| 14 | Esqueleto | Modelos procedurales | Cajas por hueso, IK, raíz, LOD |
| 15 | Misiones por hilos | Parches encadenados por versión | Ejecutor de hilos |

## B · Adiciones nuevas (ítems 16–22)

### 16 · Humo que bloquea la visión — `smokesprite.cpp`, `g_utils.cpp:507`  (leído a fondo)
`G_VisualObfuscation(a,b)` = obstrucción 0..1 entre dos puntos: primero la del mapa (`CM_VisualObfuscation`: niebla/follaje/brushes semitransparentes), luego **suma la de cada nube de humo** que cruza el segmento:
```
para cada sprite de humo:
   t = proyección del centro sobre el segmento; descarta si fuera del segmento (± radio)
   d = distancia del centro al segmento; descarta si d >= radio
   edad = ahora - nacimiento
   si edad < fadeIn:           obs += maxAlpha * edad/fadeIn
   si no, durante fadeDelay:   obs += maxAlpha
   si no (se disipa):          obs  = (vida - edad) * maxAlpha / (vida - fadeDelay)
   si obs >= 1: devolver 1 (bloqueo total)
```
Parámetros del humo (`smokegrenade.cpp`): `spawnrate, bouncefactor, life, spawnlife, scalerate, velocity, spin, offset, scale, fadein, fadedelay, maxalpha`.
- **Aethrion:** hay humo visual (`v16.js smoke()`/`SMK`, partículas) y mucha niebla; **no encontré que la IA lo use para perder de vista** (búsqueda limitada). Añadir `CORE_VGAI.smokeObfuscation(a,b,nubes)` y que se integre con 1 (obs ≥ 1 → no ve; <1 → alarga el tiempo de detección). Habilita **granada de humo** táctica del jugador y de la IA (y cobertura con humo para el avance).

### 17 · Pistas de granada — `grenadehint.cpp`
Puntos del mapa donde la IA lanza granadas (ventanas, esquinas). No leído en detalle. Ligado al ítem 6. En Aethrion = lista `grenadeHints[]` por nivel.

### 18 · Generador de oleadas — `spawners.cpp` (449 l.)  (no leído)
Gestores de aparición (áreas, aleatorizador). Relacionado con tus oleadas y checkpoints. Leer antes de proponer.

### 19 · Cámaras cinemáticas — `camera.cpp` (2796 l.), `spline.cpp`, `bspline.cpp`  (no leído)
Cámaras sobre splines con eventos. Aethrion tiene cinemáticas (`cineTree13` etc., ~44 coincidencias). Posible mejora: interpolación spline en vez de rutas lineales.

### 20 · Daño por estados y objetos destruibles — `damagemodel.cpp` (317), `crateobject.cpp` (449), `gibs.cpp`, `body.cpp`  (no leído)
Objetos con varios estados de daño. Aethrion tiene búnkeres destructibles (`v18.js`). Posible unificación.

### 21 · Sacudida de pantalla con radio y decaimiento — `earthquake.cpp` (`func_viewjitter`)  (leído)
`ViewJitter(origen, radio, borde, fuerza(x,y,z), duración, decaimiento(x,y,z), retardo)`. Cada soldado vivo dentro del radio recibe `fuerza − decaimiento·t`; con `borde<1` la fuerza cae linealmente con la distancia (`1 − dist·borde/radio`). Se aplica el **máximo** por eje con lo que ya tenía.
- **Aethrion:** ya tiene sacudida (~130 coincidencias de «shake/sacud»). Mejora menor: unificar en una función con radio+decaimiento por eje para explosiones y artillería.

### 22 · Bots / movimiento de compañeros — `playerbot_*.cpp` (movimiento 1078 l.)  (no leído)
Los bots de MoHAA se mueven con estrategia, rotación y salto. Posible aprovechamiento para el movimiento de **aliados** (`allies`).

## C · Prioridad sugerida de las adiciones
16 (humo) > 21 (jitter) > 17 (pistas) > 22, 20, 18, 19 (hay que leerlos antes).
