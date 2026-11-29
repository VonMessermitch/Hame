# REF 01 · Percepción y amenaza (ítems 1 y 2)

Fuente: `code/fgame/actorenemy.cpp` (clase `ActorEnemy`, `ActorEnemySet`). Todo lo de abajo está leído a fondo.

## Ítem 1 · Visibilidad acumulativa — `UpdateLMRF` + `UpdateVisibility`

Idea: cada (observador, objetivo) tiene un acumulador `visibility` en [0,1]. Se llena más rápido cuanto más cerca, más centrado en el campo de visión y menos sigiloso va el objetivo. Si no lo ve, baja despacio. El objetivo cuenta como «detectado» al llegar a 1.

`UpdateLMRF` devuelve **LMRF = segundos hasta detectar** (8 = «no lo veo»):

1. Distancia horizontal `dist`; `maxRange = sight` del soldado, limitado a `farplane*0.828` si hay niebla/plano lejano. Si `dist > maxRange` → 8.
2. `fwd = -dot2D(eyeDir, delta)` (componente hacia delante; delta = ojo − objetivo). Si `fwd < 0` (objetivo detrás) → 8. Luego `fwd += 128`.
3. Campo de visión: si `fovDot * dist > fwd` → fuera del cono → 8.
4. Línea de visión (`CanSee`) → si no, 8.
5. «Obfuscation» (humo/follaje entre ambos, `G_VisualObfuscation`): si ≥ 1 → 8.
6. `fovScale = (fwd/(dist+128) * -1.3 - (fovDot*0.2 - 1.5)) / (1 - fovDot)`
7. `r = dist/maxRange`; `nr = (((r*16 - 16)*r - 1)*r + 7)*r / 3`
8. `LMRF = (stealthScale * nr)^2 * (dist+128) / fwd`
9. `LMRF *= noticeTimeScale * ai_noticescale` (noticeTimeScale baja con la alerta, ver REF 02).
10. Resultado = `max(LMRF, fovScale)`.

`UpdateVisibility(dt)`:
```
if (LMRF < 8)            visibility += dt / LMRF
else if (visibility < 1) visibility = max(0, visibility - dt*0.25)
total = visibility + enemy.playerSightLevel     // luz/estado del objetivo
if (total > 1) visibility = total = 1
```
`stealthMovementScale` (entidad): 1 por defecto; 0 = invisible; otro valor según postura/movimiento del jugador (`entity.cpp` ~l.5150, **no leído en detalle**).

### Cómo encaja en Aethrion
- Hoy `CORE_VGAI.computePerception(observer,target,env)` (`vGAI/src/core_vgai.js:205`) devuelve `visible/score` **instantáneo**. El ítem 1 añade un acumulador por pareja (`e._vgaiVis[targetId]`) que consume el `score` o el LMRF.
- Puntos de enganche: `AI33.canSeeE33`-equivalente en `vGAI/src/ai_tactical_vgai.js` (~l.110–140, donde ya se escribe `mem.lkpX`, `e.sus`).
- `sus` ya existe como sospecha (0..1): el acumulador puede **alimentar `sus`** en vez de reemplazarlo.
- Parámetros nuevos sugeridos por soldado: `noticeScale` (veterano < recluta), `sight` (= `visRange`).

## Ítem 2 · Amenaza / elección de blanco — `UpdateThreat`

Solo cuenta si `totalVisibility ≥ 0.999`, no está disfrazado y ya pasó `nextEnemyTime`.

```
threat = 10000 (+500 si lo ve ahora mismo)
zona por distancia²: <256u:0  <768u:1  <1280u:2  <2048u:3  resto:4
clase de arma del objetivo: 0 ninguna,1 pistola,2 fusil,3 subfusil,4 ametralladora,5 granada,6 otra
threat += TABLA[arma][zona] + biasAmenaza + i
      i = nº de umbrales de FRANJA que superan la distancia² (más cerca → mayor)
TABLA = [[5,3,1,1,1],[8,6,4,2,1],[10,9,7,8,4],[12,10,8,4,3],[12,12,9,7,4],[12,10,5,2,1],[10,12,10,7,5]]
FRANJA (u) = 2048,1400,1100,916,784,683,600,529,466,410,357,305,254,200,137
si dist² < 1.21*minDist² + 16384:  threat += 500 - sqrt(dist²/safe²)*500   // intruso muy cerca
por cada compañero del objetivo cuya proyección sobre la línea (yo → última posición conocida del objetivo) queda más lejos que el objetivo: threat -= 4   // el objetivo no es el más adelantado de su grupo
si el objetivo está en estado de dolor: threat -= 2
+1 si el objetivo está en mi banda lateral (a más de 45° del eje delante/detrás)
descuento = nº de atacantes que ya lo apuntan, menos 2 si ya es MI blanco, con tope 4
si es mi blanco actual y lo cambié hace <1 s: +5     // histéresis
si fue quien me disparó último: +5
si es mi «enemigo favorito» (script): +250
```
`AddPotentialEnemy`: ignora muertos y los marcados `IGNOREME`. `FlagBadEnemy`: marca a un objetivo inalcanzable → **5 s** sin considerarlo y resetea su visibilidad.

### Cómo encaja
- Aethrion hoy: los enemigos eligen blanco por cercanía/estado (`thinkE33`, no leído en detalle). Plan: función pura `CORE_VGAI.scoreThreat(self, cand, ctx)` + `pickTarget(self, cands)`, con tabla de armas de Aethrion (fusil V98, subfusil Sturm, MG08, granada…).
- Contador de atacantes por objetivo (`attackerCount`) debe vivir en el objetivo (jugador/aliado).
- Todo en metros: convierte los umbrales (tabla de unidades en `00_INDEX.md`).
