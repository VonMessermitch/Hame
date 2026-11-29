# REF 08 · Llevar un mapa o mecánicas de Aethrion a MoHAA

Estado: **diseño. Nada de esto se ha ejecutado ni compilado.** Lo verificado está marcado ✔; lo supuesto, ⚠.

## 1. Piezas de un mapa MoHAA
| Pieza | Archivo | Quién lo genera |
|---|---|---|
| Geometría + entidades | `maps/<nombre>.map` (texto) | **Un script nuestro** (en vez de Radiant) |
| Mapa compilado | `maps/<nombre>.bsp` | Compilador `ommap` ✔ (`code/tools/ommap`, derivado de q3map) |
| Lógica de misión | `maps/<nombre>.scr` (GSC) | Un script nuestro |
| Texturas y shaders | `textures/...`, `scripts/*.shader` | ⚠ Originales de EA (no están en el repo) o genéricas (`common/caulk`, `common/nodraw`, texturas propias) |
| Modelos | `.tik` + `.skd/.skc` | ⚠ Originales o propios (no hay exportador desde Three.js) |

## 2. Formato `.map` ✔ (leído en `ommap/map.c` `ParseRawBrush`)
Estilo Quake 3. Un brush es una lista de caras; cada cara = **3 puntos del plano** + textura + (en formato antiguo) desplazamiento, rotación y escala:
```
{
"classname" "worldspawn"
{
( x1 y1 z1 ) ( x2 y2 z2 ) ( x3 y3 z3 ) nombre_textura  shiftX shiftY rot escX escY
... (6 caras por caja)
}
}
```
`ommap` antepone `textures/` al nombre. Hay también «brush primitives» (matriz de textura). Las entidades son bloques `{ "classname" "info_player_start" "origin" "0 0 64" }`.
⚠ Orientación de los 3 puntos (horario/antihorario) y escala del mundo hay que validarlas con un mapa mínimo antes de generar nada grande.

## 3. De tu geometría a brushes
Tus niveles se construyen con **cajas** (`bx17(w,h,d,color,x,y,z…)`, `addObstacleAndCover(x,z,y,hw,hd,h)`, `obstB`, `NV`) — encaja con brushes: **cada caja = un brush de 6 caras**.
- Unidad: 1 m (Aethrion) = ~39,37 unidades MoHAA (1 unidad ≈ 1 pulgada). Soldado 1,8 m ≈ 71 u.
- Eje: Three.js Y arriba, Z hacia la cámara; MoHAA Z arriba, X adelante. Mapeo propuesto ⚠: `x_m = x_a·39.37`, `y_m = −z_a·39.37`, `z_m = y_a·39.37`.
- **Terreno** (heightmap): o bien muchos brushes en escalones, o el terreno nativo de MoHAA (`ommap/terrain.c` existe ✔; formato de entrada ⚠ por leer).
- **Edificios con interior**: cajas huecas (suelo, 4 muros con huecos para puertas/ventanas, techo). Las puertas son `func_door` (o `script_model`) con eventos.
- **Colisión/rendimiento**: usar `common/caulk` en caras ocultas; agrupar cajas contiguas; `hint`/`vis` para áreas grandes.

## 4. Entidades útiles ⚠ (confirmar nombres con `g_allclasses.html` y mapas de ejemplo)
`info_player_start`, `trigger_multiple`, `func_door`, `script_origin` (marcadores para el `.scr`), nodos de camino (si el mapa no usa navmesh automático; OpenMoHAA genera malla de navegación desde el BSP: `navigation_bsp_*` ✔ nombres, funcionamiento ⚠).

## 5. Mecánicas → comandos de MoHAA ✔ (de la documentación `g_allclasses.html`)
Cuando implementemos los ítems 1–10 usaremos **los mismos nombres de parámetros** que MoHAA, así el export es directo:

| Aethrion (a definir en `vGAI`) | MoHAA (script de actor) |
|---|---|
| `visRange` / `sight` | `sight <rango>` |
| campo de visión | `fov <grados>` |
| `noticeScale` (100 = normal) | `noticescale <n>` |
| `soundAwareness` 0–100 | `sound_awareness <pct>` |
| `grenAwareness` 0–100 | `gren_awareness <pct>` |
| radio de merodeo | `leash <dist>` |
| distancia mín/máx al jugador | `mindist` / `maxdist` |
| nodo y hilo de alarma | `alarmnode`, `alarmthread` (con tipo de ataque `alarm`) |
| zona peligrosa | `badplace <nombre> <origen> <radio> [equipo] [duración]` / `removebadplace` |
| disfraz | `disguise_level` (1\|2), `disguise_period`, `disguise_range`, `type_disguise`, `disguise_accept_thread`, `activatepapers` |
| tipos de comportamiento | `type_idle`, `type_attack`, `type_disguise`, `type_grenade` |
| objetivos | `addobjective`, `setcurrentobjective`, `set_objective_pos`, `clear_objective_pos`, `force_team_objective` |

## 6. Hoja de ruta para «una misión de Aethrion en MoHAA»
1. **Prueba mínima:** `.map` de una sala con spawn, compilar con `ommap`, cargar en OpenMoHAA (o servidor dedicado). *Aquí se valida orientación, escala y que `ommap` compila.*
2. **Exportador** `tools/export_mohaa_map.js` (Node): lee los datos de un nivel (cajas, spawns, objetivos, puntos de control) → `.map` + `.scr`.
3. **Nivel piloto**: el nivel 19 (6 puntos de control, ya documentado en `LEVEL_MISSION_AUDIT.md`).
4. **Script de misión** (`.scr`): fases como hilos con `waittill`, spawns de actores, objetivos.
5. **Texturas:** empezar con genéricas; si el usuario dispone de los `.pk3` originales, mapear materiales.

## 7. Limitaciones honestas
- Será geometría de cajas: sirve para jugar y probar, sin el detalle de un mapa hecho a mano.
- No se exportan modelos, animaciones ni audio de Aethrion; MoHAA exige sus formatos (`.tik/.skd`, `.wav`).
- Radiant no hace falta; si se quiere pulir a mano, el `.map` generado se abre en un editor compatible.
- Yo no puedo ejecutar el juego completo con gráficos aquí sin los datos base de MoHAA: la validación sería con servidor dedicado/registros.
- **Acceso a Radiant:** no es necesario; si el usuario quisiera usarlo, tendría que ser en su PC (adjuntando una carpeta), y el control gráfico sería limitado.
