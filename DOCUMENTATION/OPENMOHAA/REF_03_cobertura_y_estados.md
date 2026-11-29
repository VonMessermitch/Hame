# REF 03 · Cobertura avanzada y estados de combate (ítems 7–10)

Fuente: `code/fgame/actor_cover.cpp` (733 líneas; leídas las primeras ~330), `actor_runandshoot`, `actor_machinegunner`, `actor_turret`, `actor_balcony`, `actor_weaponless`, `actor_disguise_*`, `actor_dog` (**solo estructura**).

Enumeración de «estados de pensamiento» y «pensamientos»: `code/fgame/actor.h` ~l.329–380
(`IDLE, PAIN, KILLED, ATTACK, CURIOUS, DISGUISE, BADPLACE, GRENADE, NOCLIP` y `COVER, PATROL, RUNNER, TURRET, MACHINEGUNNER, DOG_*, BALCONY_*, WEAPONLESS, RUN_AND_SHOOT…`).

## Ítem 7 · Cobertura (`actor_cover.cpp`)

**Validez de un punto de cobertura** (`Cover_IsValid`):
- No reservado por otro soldado (`IsClaimedByOther`).
- Si es «concealment» o «muro bajo» → válido.
- Si desde ese punto no veo al enemigo → válido.
- Si no permite agacharse → inválido; si agachado (−32 u) sigo viéndolo → inválido.

**Camino hacia la cobertura** (`Cover_SetPath`) — rechaza si:
- No hay camino, o el camino es > 2× la distancia en línea recta (y > 128 u).
- Algún punto del camino pasa a menos de `min(0.64·dist², 192²)` del enemigo, o cruza la línea de fuego (producto vectorial) → **no corre hacia el enemigo**.
- No esquiva a los compañeros.

**Selección** (`Cover_FindCover`): conserva su punto si sigue válido; si no, lo libera y recorre candidatos (`FindPotentialCover`, máx `MAX_COVER_NODES`); el elegido se **reserva** (`Claim`) y se libera al terminar (`Relinquish`) o se marca **temporalmente malo** (`MarkTemporarilyBad`) si lo delatan.

**Estados** (`ACTOR_STATE_COVER_*`): `NEW_ENEMY → (FIND_COVER → TAKE_COVER → FINISH_RELOADING) → TARGET → (GRENADE | SHOOT | HIDE)`, más `FIND_ENEMY`, `HUNT_ENEMY`, `SEARCH_NODE`, `SPECIAL_ATTACK`, `FAKE_ENEMY`, `LOOP`.

- `FINISH_RELOADING`: recarga a cubierto antes de salir; si el nodo trae «ataque especial» (animación propia, p. ej. asomarse) y el arma no es proyectil, lo usa.
- `HIDE`: se esconde un tiempo **aleatorio**: aliados 2–4 s, alemanes 4–15 s (`Cover_HideTime`). Si ve y puede disparar → `SHOOT`/`TARGET`. Si solo ve **o** solo puede disparar → abandona el nodo (lo marca malo) y busca otro.
- Mientras se esconde mira hacia la esquina por la que vendrá el enemigo (`FindCornerNodeForExactPath` / `ForWall`) para que parezca que vigila.
- `TARGET`: apunta ≥300 ms; si decide lanzar granada, la lanza; si ve y puede disparar → `SHOOT`; si no → `HIDE`. Evita quedarse mirando un muro (`DontFaceWall`).
- Si no encuentra cobertura (y no quedan candidatos) → cae al comportamiento `TURRET` (se queda y dispara).

### Comparación con Aethrion
`CORE_VGAI.allocateCoverSlots` (`core_vgai.js:286`) ya evita solapes (<2,1 m) y exige que el obstáculo interponga. **Le falta**:
1. Reserva/liberación persistente (`claim/relinquish`) entre fotogramas y `markTemporarilyBad`.
2. Rechazo de rutas que se acercan al enemigo o cruzan su línea de fuego.
3. Tiempo de escondite aleatorio por bando/perfil; asomarse por la esquina correcta.
4. Salida si «solo me ve» o «solo puedo verlo».
5. Recarga a cubierto como estado propio (hoy es un parche en `thinkE33`).

## Ítem 8 · Disfraz / infiltración (`actor_disguise_*.cpp`)
Estados: `DISGUISE_HALT` (alto), `PAPERS` (pide documentos), `ACCEPT`, `DENY`, `ENEMY` (te descubre), `WAIT`. Variantes de personaje: **sentry** (centinela), **officer**, **rover** (ronda), **salute** (saluda). Solo estructura leída. Útil para misiones de infiltración de la campaña de Veyrn (uniforme enemigo). Requiere: bandera `player.disguised`, distancia de inspección, y reglas de «sospecha» (por correr, apuntar, entrar en zonas).

## Ítem 9 · Estados de combate extra
- `RUN_AND_SHOOT` (añadido en 2.30): `RUN` / `RUNNING`.
- `MACHINEGUNNER`: `READY` / `RELOADING` (ametrallador fijo).
- `TURRET`: apunta con reajuste de blanco por pasos (`RETARGET_STEP_FACE/SIDE_SMALL|MEDIUM|LARGE`, `RETARGET_PATH_EXACT|NEAR`, `RETARGET_SNIPER_NODE`), `CHARGE`, `REACQUIRE`, `COVER_INSTEAD`, `BECOME_COVER`.
- `BALCONY_*`: ataque/herida/muerte desde balcón (animaciones de caída).
- `WEAPONLESS`: sin arma (solo granada o huir).
- `PAIN`, `KILLED`: `INITIAL/MAIN/START` y `BEGIN/END`.

## Ítem 10 · Perro (`actor_dog.cpp`, 151 líneas) — no leído
Pensamientos `DOG_IDLE/ATTACK/CURIOUS/GRENADE`. Pendiente de lectura completa.
