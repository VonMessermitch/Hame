# REF 02 · Eventos, alarma, zonas peligrosas, granadas (ítems 3–6)

Fuente: `code/fgame/actor.cpp` (funciones citadas), `actor_curious.cpp`, `actor_animcurious.cpp`, `actor_alarm.cpp`, `actor_badplace.cpp`.

## Ítem 3 · Reacción a sonidos (curiosidad)

**Entradas** (`actor.cpp` ~l.9225–9440): `WeaponSound`, `FootstepSound`, `VoiceSound` → todas acaban en `CuriousSound(tipo, origen, dist², maxDist²)`.

`CuriousSound`:
1. Solo reacciona si está en `IDLE` o `CURIOUS`, tiene el enemigo habilitado y es «curioso».
2. `rangeFactor = 4/3 - (4/3)*dist²/maxDist²`, tope 1. Tira un dado: si `rangeFactor*soundAwareness < random()*100` → ignora.
3. **Sube la alerta** (`RaiseAlertnessForEventType`), que *baja* `noticeTimeScale` (más rápido detectar luego, ver REF 01). Reducción máxima por evento = 2/3 de la escala actual:

| Evento | Alerta |
|---|---|
| disparo | 0,20 |
| impacto de arma | 0,10 |
| explosión | 0,40 |
| voz enemiga | 0,25 |
| ruido fuerte / pasos | 0,05 |
| granada | 0,04 |
| ruido genérico | 0,02 |

4. Prioridad por tipo (`PriorityForEventType`, **no leída**): si es menor que la que ya atiende, ignora.
5. «Pistas de animación»: impacto a ≤192 u → 1 (sobresalto), disparo ≤512 u → 2, explosión ≤768 u → 3, resto → 5 (sonido) ; 6 = vista.
6. Fija la posición del sonido como «última posición del enemigo» y pasa a `THINKSTATE_CURIOUS`.

Reglas de filtro:
- **Pasos**: solo se notan si el que camina es enemigo, no va disfrazado y **no está en mi campo de visión** (`NoticeFootstep`).
- **Voz**: la enemiga siempre se nota; la amiga solo si no es de mi escuadra y no la veo.
- **Disparo de un aliado**: no es amenaza, pero si dispara a alguien y hay camino hasta él (o lo veo), ese alguien se confirma como enemigo (`NoticeShot`).

`Think_Curious`/`Begin_Curious` (`actor_curious.cpp`):
- Se activa; voz «curioso» (máx 1 cada 3 s globales).
- Si hay objetivo de script, va ahí; si no, va hacia la última posición del enemigo **sin salir del radio de «correa» (`leash`)** alrededor de su puesto: destino = `home + dirección * leash` si el sonido está fuera de la correa.
- Si la pista es sobresalto (1–3) → animación `standflinch` y se queda bloqueado en ese estado hasta terminar; si hay enemigo apenas visible (<0,1) → animación `surprise` girando hacia él.
- En marcha: se detiene si ve al enemigo, si el punto de interés entra en su cono con línea de visión (nivel ≤5) o si llega a <48 u del destino.
- Mira alrededor con **sacudida pseudoaleatoria** (`LookAtCuriosity`): ángulo = dirección deseada + ruido determinista (semilla de `curiousTime`), escala 0,25 si hay enemigo visible, 1 si solo investiga. Limita cabeceo a ±90°.
- Cada ~0,5–1 s mira hacia donde camina.
- `TimeOutCurious`: pasa de nuevo a `IDLE` a los **500 ms** de empezar (si no hay enemigo real). El estado dura poco porque se re-alimenta con nuevos eventos.

### Cómo encaja
- Aethrion tiene `AI33.hearE33(x,z,r,src)` (`ai_tactical_vgai.js` ~l.148) que despierta a todos en radio con `confidence 0.55`. El ítem 3 lo sustituye por **eventos tipados** (`{tipo, x, z, fuerza, fuente}`) con probabilidad por distancia, subida de alerta y estado `investigar` con *leash*.
- Estados de Aethrion a respetar: `e.st` (`'adv'`, `'cover'`, `'hide'`…), `e.sus`, `e.unaware`, `e.active`.

## Ítem 4 · Alarma y aviso de escuadra

`NotifySquadmateKilled(compañero, atacante)` (~l.9540):
1. Si no le importa el atacante → nada.
2. Si el compañero está a más de `sight` → nada.
3. Lo «ve» si hay línea de visión; si no, solo se entera si está a **≤768 u** y existe camino teórico (≤1536 u) entre ambos.
4. Entonces `ConfirmEnemy(atacante)`: el atacante pasa a ser enemigo confirmado.

`actor_alarm.cpp`: estados `ALARM_MOVE` → corre al nodo de alarma (`m_AlarmNode`); al llegar ejecuta el hilo de pre-alarma y el hilo de alarma (script) y pasa a `THINK_TURRET` (apunta y dispara). Si el camino falla, se queda en `ALARM_IDLE` con `parm.movefail`.

### Cómo encaja
- Aethrion ya tiene `e.sq` (escuadra) y gritos/barks (`v18.js`). Añadir: función `notifyDeath(victim, killer)` que propaga el aviso **por vista o por proximidad**, y nodos de alarma por nivel (`alarmNodes[]`) para misiones de guarnición.

## Ítem 5 · Zonas peligrosas (`badplace`)

- `level.m_badPlaces`: lista de `{origen, radio, equiposAfectados(bitmask 1<<team)}` (cómo se crean desde script: **no leído**).
- `UpdateBadPlaces` (~l.9507): si el soldado no lo ignora, recalcula su camino y busca la zona más cercana a ≤64 u de él para su equipo.
- `Begin_BadPlace`: se activa, humor «alerta/nervioso» y `FindPathAway(centro, origen - centro, radio + 64)` → huye en dirección contraria.
- `Think_BadPlace`: si hay enemigo, **retrocede disparando** (`FaceEnemyOrMotion` + `Anim_RunAwayFiring`); si no, corre mirando al frente. Al terminar el camino → `IDLE` (o `ATTACK` si hay enemigo).

### Cómo encaja
- Registro `badPlaces[]` en un módulo nuevo; alimentado por: granada en vuelo (radio ~ radio de explosión + margen), artillería anunciada, fuego/gas, cargas satchel (`v18.js`).
- Estado nuevo `e.st='flee'` con timeout; respetar `e.cv` (cobertura) al terminar.

## Ítem 6 · Granadas con criterio

**Detección** — `GrenadeNotification(proyectil)` (~l.9438):
- Si no tiene granada «actual», el proyectil está en su FOV: la memoriza (`SetGrenade`), **avisa al escuadrón 0,5 s después** (`EV_Actor_ShareGrenade`) y, si es enemiga, grita «¡granada!».
- Predicción de aterrizaje (física balística 2D):
```
vg   = vz / (g * gravedadProyectil)
tAterriza = vg + sqrt(vg² + (zGranada - zYo)/(g*gravedadProyectil))
puntoCaida = posXY + tAterriza * velXY
si cambió >4 u: actualiza (y marca «rebotó»)
```
- `grenadeAwareness` (default 20): probabilidad de reaccionar.

**Lanzamiento** — `ValidGrenadePath(from,to,vel)` (~l.9709):
- Velocidad ≤ 768 u/s. Comprueba la parábola en **3 tramos** con un volumen de ±4 u (`G_SightTrace`) y un cuarto trazo final hacia el destino.
- `CalcThrowVelocity` (~l.9802, **no leído**) calcula la velocidad inicial; `DecideToThrowGrenade` elige entre **lanzar** o **rodar** (`AI_GREN_TOSS_ROLL`) y usa **pistas de granada** (`grenadehint.cpp`, puntos del mapa donde conviene lanzar).
- `GrenadeWillHurtTeamAt(punto)` (~l.10099): descarta si dañaría a su equipo.
- Se intenta lanzar desde cobertura (estado `COVER_TARGET`) tras 300 ms apuntando.

### Cómo encaja
- Aethrion tiene granada de palo (`v18.js`) y «granadas con criterio» pendiente de verificar en `thinkE33`. Plan: `CORE_VGAI.predictGrenadeLanding(g, gravedad)`, `grenadeThreatens(e, g)` para huir (usa badplace, ítem 5) y `canThrowGrenade(e, objetivo, obstaculos)` con trazado en 3 tramos sobre `obstB`.
