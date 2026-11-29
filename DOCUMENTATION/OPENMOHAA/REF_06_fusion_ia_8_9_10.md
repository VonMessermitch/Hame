# REF 06 · Ítems 8, 9, 10 fusionados con Aethrion

Lectura completa de: `actor_disguise_{common,sentry,officer,rover,salute}.cpp`, `actor_dog.cpp`, `actor_runandshoot.cpp`, `actor_machinegunner.cpp` (primeras ~200 líneas), `actor_weaponless.cpp`.
**No leídos todavía:** `actor_turret.cpp` (889 l.), `actor_balcony.cpp` (417 l.), `PassesTransitionConditions_Disguise`, `Think_MachineGunner` (resto), `BecomeTurretGuy`.

Vocabulario de parámetros por soldado en MoHAA (de `g_allclasses.html`) — **úsalo tal cual en Aethrion** para que luego el export a MoHAA sea 1:1:
`fov`, `sight`, `noticescale` (def. 100; la mitad = detecta el doble de rápido), `sound_awareness` (0–100 %), `gren_awareness` (0–100 %, se evalúa cada 0,4 s), `leash`, `mindist`, `maxdist`, `alarmnode`, `alarmthread`, `disguise_level` (1|2), `disguise_period`, `disguise_range`, `type_idle/attack/disguise/grenade`.

---

## Ítem 8 · Disfraz / infiltración

### Qué hace MoHAA
El jugador puede estar **disfrazado** (`is_disguised`) o en `notarget`. Los NPC con comportamiento de disfraz lo vigilan en lugar de atacarlo, mientras no haya **alarma** (`level.m_bAlarm`).

Estados: `WAIT → PAPERS → (ACCEPT | DENY) ; HALT ; ENEMY`.

| Estado | Qué ocurre |
|---|---|
| `WAIT` (solo centinela) | Mira al jugador. Si `dist²·4 < disguise_range²` → `PAPERS`. Si pasan 3 s: si está a >256 u vuelve a `IDLE`; si no, `PAPERS`. |
| `PAPERS` | Anima «pedir papeles». Si el jugador **mostró papeles** desde que empezó: compara `papersLevel` global con `disguise_level` del soldado → si es menor `DENY`, si no ejecuta el hilo `disguise_accept_thread` y `ACCEPT`. Si pasan 12 s sin papeles → `ENEMY`. Si el jugador se aleja >256 u → `HALT`. |
| `ACCEPT` | 3 s y vuelve a `IDLE`, luego se queda **saludando** (`DisguiseSalute`). |
| `DENY` | 3 s y vuelve a `IDLE` (te deja ir pero no te acepta). |
| `HALT` | «¡Alto!» 1,5 s y ataca. |
| `ENEMY` | Se da cuenta; 3 s después ataca. |

Variantes:
- **Sentry**: espera, pide papeles de verdad (acepta/deniega según niveles).
- **Officer / Rover**: usan *papeles falsos* (`State_Disguise_Fake_Papers`): no aceptan; acaban en `ENEMY` cuando el jugador enseña los papeles o a los 12 s (el oficial «sabe» que son falsos). El rover además tiene `ACCEPT`.
- **Salute**: solo saluda; pasa a ataque si el jugador deja de estar disfrazado o suena la alarma.
- **Cooldown**: tras acabar, no vuelve a inspeccionar hasta `disguise_period` (500 ms si salió sin estado).
- **Cualquier estado**: si `!EnemyIsDisguised() && !notarget` → `ENEMY`; si hay alarma → ataque.
- Entre medias comprueba granadas (`CheckForTransition(GRENADE)`).

### Qué tiene Aethrion hoy
Solo un disfraz **de cinemática** (`src/v27.js` ~l.159–165: Adler y Vogel con capote praguense en la huida del camión). No hay mecánica jugable, ni estado de «disfrazado», ni papeles (`papeles`: 0 coincidencias).

### Cómo fusionarlo (módulo `disguise_vgai.js`)
- Estado del jugador: `P.disguise = {on, faccion, nivel, papersT}`; se activa al **recoger un uniforme enemigo** (objeto en el mapa o cadáver) y se pierde al disparar, apuntar, correr cerca, o estar visible para quien «conoce» al uniformado.
- Reglas de detección con disfraz: ya **no** aplica la visibilidad acumulativa normal (ítem 1) más allá de `disguise_range`; dentro, el soldado entra en `inspeccion` (WAIT/PAPERS) y sube `sus` con: velocidad alta, arma sacada, zona restringida, tiempo cerca.
- Tipos de NPC: `centinela` (pide papeles, nivel 1|2), `oficial` (desconfía), `ronda` (patrulla y saluda), `saludo`.
- Alarma global `level.alarm` (ya existe algo parecido en Aethrion para refuerzos: verificar al implementar) → todos pasan a ataque.
- HUD: icono de disfraz y tiempo de inspección (sin paneles de telemetría, regla de `IRON_MOD_EVALUATION`).
- *Misiones candidatas:* niveles de Veyrn 19/20 (infiltrar la guarnición de Volskaya). Piloto: un puesto de control en el nivel 19.
- *Aceptación:* con uniforme puedes cruzar un puesto sin disparos; correr o apuntar delante del centinela lo alerta; si suena la alarma, el disfraz no sirve.

---

## Ítem 9 · Estados de combate extra

### 9a · Avance disparando (`actor_runandshoot.cpp`)
MoHAA: el soldado **sigue una ruta de nodos de patrulla mientras dispara**. Con enemigo: animación `runto_inopen` y apunta al blanco (`AimAtTargetPos`); sin enemigo: carrera agachada mirando al frente. Termina al llegar al nodo (o si el jugador está a <150 u ≈ 3,8 m, borra el nodo). Si no hay nodos → usa cobertura (`THINK_COVER`). Al acabar: con enemigo → torreta/ataque (se queda y dispara), si no → idle. Comprueba granadas.
- **Aethrion:** 0 coincidencias de «correr y disparar». Sus soldados avanzan (`e.st==='adv'`) y disparan en bloques. Añadir **avance disparando para asalto y tropas de choque** (la IA de Eisenmark/Veyrn) con puntería peor en movimiento (`spreadMul`).

### 9b · Ametrallador en puesto (`actor_machinegunner.cpp`)
MoHAA: el soldado **guarda su arma** (`Holster`) y **ocupa la ametralladora** (un solo dueño por torreta). Estados `READY` / `RELOADING`. Se coloca **39 u detrás** del arma y a una altura que mezcla pose de pie/agachado según la altura de la torreta (`crouchWeight`); animaciones `mg42_idle/shoot/reload`. Solo dispara si la torreta puede apuntar al blanco (`AI_CanTarget`: arco de tiro real). **Abandona el puesto** (`BecomeTurretGuy`) si: no puede apuntar al jugador pero este lo ve, hay una granada cerca (según `gren_awareness`) o está en estado no-idle con enemigo confirmado. Al salir recupera un arma (MP40) y libera la torreta.
- **Aethrion:** hay ametralladoras y nidos (`v31_l13.js`, `v32_env.js`, MG08 en `weapons_vgai.js`); no verificado si el servidor la abandona o respeta arco de tiro. Añadir: **arco de tiro**, **abandono por granada/flanqueo**, **dueño único**, **recarga como estado** (pausa de ráfaga), y que el soldado recoja su fusil al huir.

### 9c · Soldado sin arma (`actor_weaponless.cpp`)
MoHAA: estados `START → NORMAL → GRENADE`, `LOOP` (animación de entrada). Sin arma: corre al peligro/objetivo de script (`RunToDanger`); si no, se queda y **cada ~1 s evalúa lanzar granada** (rodar o lanzar). En cuanto recibe un arma pasa a combate normal.
- **Aethrion:** «desarmado» casi no existe (4 coincidencias, sin comportamiento). Útil para: oficiales o artilleros que perdieron el arma, soldados que sueltan el fusil al ser heridos, heridos/rendidos, pilotos derribados.

### 9d · Torreta (`actor_turret.cpp`) y balcón (`actor_balcony.cpp`)
**No leídos.** `TURRET` es el comportamiento de ataque «por defecto»: se queda, apunta y corrige el blanco con pasos laterales/frontales (`RETARGET_STEP_*`), carga (`CHARGE`), reacquiere (`REACQUIRE`), y cae a cobertura (`COVER_INSTEAD`). Leer antes de implementar.

---

## Ítem 10 · Perro

### Qué hace MoHAA (`actor_dog.cpp`, completo)
Animal (`m_bIsAnimal = true`). Tres comportamientos: `IDLE`, `ATTACK`, `CURIOUS`. Sin armas ni cobertura.
- `ATTACK`: sin enemigo (o `notarget`) → anim `curious`. Con camino al enemigo: si `dist² ≥ 8000 u²` (≈ 2,3 m) **corre por el camino** (`CHASE`) mirando al frente; si está más cerca, **ataca** mirándolo (`ATTACK`). Sin camino → `curious` y estado 20.
- `CURIOUS`: se queda mirando al enemigo.
- `IDLE`: mira al frente y anima idle.
- Las transiciones idle↔curious↔attack las gestionan las condiciones del actor (visibilidad/sonido de REF 01 y 02).

### Qué tiene Aethrion hoy
Un **perro militar «Grauni»** (`src/v25.js` `mkDog13`, `L13.dog`) usado en una cinemática del nivel 13 (`cineTree13`). No hay perro como enemigo ni aliado jugable. El «perro» de `v18.js` es solo un ladrido de ambiente.

### Cómo fusionarlo (módulo `dogs_vgai.js`)
- Reusar `mkDog13` (modelo procedural ya existente) y añadir animación de carrera (`CHASE`), mordisco (`ATTACK`) y olfateo (`CURIOUS`).
- Datos de diseño **míos (no de MoHAA)**: vida baja, velocidad alta (sobre ×2 la del soldado), daño por mordisco con retardo, no usa cobertura, **ladra** al notar algo (genera un evento de sonido del ítem 3 que alerta a soldados cercanos), se detiene si lo ven y lo alcanzan… Ajustar con pruebas.
- Perfil `isAnimal=true`: se excluye de granadas/cobertura/fuego amigo.
- *Aceptación:* un perro de patrulla persigue por camino libre, ladra al detectarte y alerta; muere de pocos disparos; no atraviesa muros.
