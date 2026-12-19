# MRAE · Master Rigging & Animation Engineer (v55)

Sistema central de ingeniería de personajes y animación del proyecto.
Capa aditiva **v55** sobre v54. No redefine nada anterior.

Dos piezas separadas:

- **Recurso independiente**: `v55mrae/mrae_skeleton_anim.js` + `v55mrae/README.md`
  (`window.MRAE`, versión 2.0.0). Solo esqueleto, rigging, IK, animación y
  diagnósticos; sin dependencias del juego. Listo para que Claude lo integre
  en otros niveles o builds.
- **Integración en el juego**: `v55/src/x_mrae_v55.js`. Conecta MRAE a
  `mkSoldier` (manos modeladas), `npcAnim11`, `garPose`, `pose54`,
  `VM32.R.MG` y el runtime.
- **Consola del motor**: `v55/src/x_console_v55.js` (estilo MOHAA/CoD1),
  documentada en `v55/CONSOLA.md`.
- **Agente permanente**: `.claude/agents/mrae-master-rigging-animation.md`.

## 1. Build

```bash
node --check v55mrae/mrae_skeleton_anim.js
node --check v55/src/x_mrae_v55.js
python3 v55/tools/build_v55.py
rm -f Sombras_sobre_el_Nilo_1909_v55.tmp.html
```

```bash
node --check v55/src/x_console_v55.js
```

`v55/tools/build_v55.py` parte de `v54/tools/build_v54.py` y, antes de
`</body>`, inyecta en orden: `v55mrae/mrae_skeleton_anim.js`,
`v55/src/x_mrae_v55.js` y `v55/src/x_console_v55.js`. Salida:
`Sombras_sobre_el_Nilo_1909_v55.html` (~16,5 MB). v39–v54 intactas.

## 2. Qué se integró de verdad (v55 · glue)

| Punto | Qué hace | Cómo |
|---|---|---|
| `mkSoldier` | Adjunta el rig MRAE a cada soldado nuevo y **reemplaza la mano vieja por una mano modelada**: recorta el cubo `.15×.15×.15` de la malla del antebrazo, quita bloques de guante sueltos (v50) y agrega una malla fusionada por lado (1272 triángulos ×1.16) con muñeca solapada (sin hueco), palma estrecha en la muñeca y ancha en los nudillos, 4 nudillos, pulgar opuesto y 5 dedos de 3 falanges con uñas, colgada de `mR/mL` (posición y=-.36 para cerrar el hueco con el antebrazo) y con el color de la mano original | envuelve `window.mkSoldier`; `stripOldHand`, `handGeo`, `addVisibleHand`, `cleanHandBlocks`, `handInfo`, `tighten` |
| NPC en movimiento (`npcAnim11`) | Locomoción sincronizada con el desplazamiento real para `walk, run, march, idle, behind, point, carry, argue, crouchaim`; en `march`/`carry`/`crouchaim` conserva los brazos de la pose | envuelve `window.npcAnim11`; `Locomotion.apply` corre después de la pose original |
| Tiradores NPC (`aim, crouchaim, mgfire, mgload`) | `NPC.aim` hacia `n.tg`, enemigo aliado en tierra (`alive28('land')`) / `enemies`, o el jugador; apaga con `aimClear` al salir del estado | mismo envoltorio |
| Guarnición / vanguardia (`garPose`) | Piernas sincronizadas con el paso real y torso/cabeza apuntando a `s.tg` cuando `aim/peek/tg`; los brazos siguen con `aimPose22` | envuelve `window.garPose` |
| Dotación MG-15 (`pose54`) | `NPC.aim` del tirador/servidor en `MG54.gun.fire/aim/alert`, hacia el enemigo más cercano o la dirección de la pieza; se limpia en `watch/load` | envuelve `window.pose54` |
| Primera persona MG (`VM32.R.MG`) | Crea el nodo `gun` que faltaba (el modelo cuelga de él), más anclas `muzzle`, `gripR`, `gripL`; expone `MG.mz`; no toca `k/piv/belt` ni agrega `W` (v50 sigue decidiendo la pose) | `fixMGRig()` en `Runtime.update` y antes de `FirstPerson.audit()` |
| Auto-adjunto | Adjunta soldados vivos cada 30 ticks y al construir el nivel 15 | `Runtime.update`, `updT28` |

## 2.b Consola del motor (v55 · estilo MOHAA/CoD1)

`v55/src/x_console_v55.js` suma una consola desplegable con la tecla **`** o
**F10**: 42 comandos y 11 alias, historial, autocompletado, binds persistentes,
cvars y API `MRAE.Console`. Ver el detalle completo en `v55/CONSOLA.md`.

- Estilo MOHAA/CoD: `map`, `restart`, `quit`, `status`, `god`, `kill`,
  `refill`, `tp`, `set/seta/toggle/get`, `bind/unbind/unbindall/binds`,
  `exec`, `echo`, `help`, `cmdlist`, `cvarlist`, `search`, `clear`, `condump`.
- Verificación: `selftest`, `gametest`, `audit`, `fpaudit`, `game`,
  `soldiers`, `soldier`, `hands`, `overlay`, `view`, `cam`, `hud`, `shot`,
  `wireframe`, `fps`, `freeze`/`unfreeze`.
- Script listo: `exec v55/console/verificar.cfg`.
- Uso desde JavaScript: `MRAE.Console.exec('audit')` → `{ok, lines, value}`.
- La consola sigue corriendo mientras está abierta, libera el puntero y
  limpia las teclas de movimiento; no pausa la partida.

## 3. Mejoras de esqueleto, rigging y animación (v2.0.0)

- **Esqueleto anatómico**: tobillos `mrae_ikAnkR/L`, punteras `mrae_toeR/L`,
  clavículas (reutiliza `cvR/cvL` de v42 si existen), dedos 5×3 por mano con
  pulgar hacia la palma, orden de rotación `YXZ` en las 13 articulaciones.
- **Límites articulares** más completos (rodilla, codo, cadera, hombro,
  cabeza, torso) y auditoría que acepta pivotes intermedios de v42.
- **IK**: 2 huesos analítica (error 0.0000 en brazo y pierna), `IK.foot`,
  `IK.support`; `measure()` mide longitudes reales en metros.
- **Locomoción**: paso variable 0.72→1.37 m, cadencia = velocidad/zancada,
  amplitud progresiva, rebote y rolido de cadera aditivos, rodillas con
  flexión realista, brazos con flexión de codo; `slip` medido = 0 en avance recto.
- **Apuntado**: reparte giro en columna/torso/cabeza, cabeceo compensado,
  hombros; aditivo y compatible con poses existentes.
- **Combate**: 14 líneas de tiempo con paso de apoyo (piernas) añadido en
  light/heavy/thrust/uppercut/hit/finisher y resorte de retroceso.
- **ProceduralAnimation**: respiración aditiva sin deriva; pose/capas.
- **Physics**: resorts, `recoil`, `inertia`, `reset`.
- **Diagnostics**: `selfTest()` con 16 comprobaciones; `audit()` revisa
  huesos, jerarquía con pivotes, NaN, límites, dedos, tobillos, melee colgado,
  NaN de apuntado; `gameTest()` propio de la integración.
- **FirstPerson.audit()**: exige nodo `gun` (por propiedad o por nombre en el
  árbol) y lista anclas.

## 4. Comprobado en navegador (Chromium cloud, build v55)

- `node --check` de ambos archivos OK; build v55 OK.
- `MRAE.Diagnostics.selfTest()` → `pass: true`, 16/16:
  `mkSoldier_disponible, attach_rig, anatomia_completa, jerarquia_base,
  ik_brazo (0.0000), ik_pierna (0.0000), ik_pie, agarre_dedos,
  pose_aplicada, melee_timeline (hits=1), locomocion_zancada (slip 0.0000),
  locomocion_aplicada, apuntado (yaw 0.609), reset_pose,
  skinning_audit (rigid-fused-joints), auditoria_soldado (0 issues)`.
- `MRAE.Diagnostics.gameTest()` → `pass: true`:
  `dedos_visibles`, `npc_locomocion` (27 frames con pierna, speed 1.50),
  `npc_apuntado` (yaw 0.530), `guardia_locomocion` (23 frames), `hooks`,
  `mg_gun_node` (VM32.R.MG aún no construido al inicio).
- Nivel 15 (`cp15=3`): `F54.built=true`, `F54.zh=10`, `L29.mg=2`.
- `MRAE.Diagnostics.audit()` → **51 soldados**, `ok: true`, 0 problemas.
- `MRAE.FirstPerson.audit()` → 9 rigs, **0 hallazgos**; `VM32.R.MG.gun`
  existe, `gun.name="gun"`, 15 piezas dentro, `belt` dentro de `gun`,
  `piv.children=[gun]`, `muzzle` en `(0, 0.005, -1.09)`.
- NPC vivos en movimiento: velocidades medidas 1.4 / 6.09 / 1.19 m/s con
  cadencias 0.97 / 2.22 / 0.83 Hz, pierna rotando y `slip=0.000`.
- Dotación MG-15: `pose54(..., MG54.gun.fire, ...)` activó el apuntado
  (`aim.cy=0.53, hy=0.434`); al volver a `watch` se limpió (`aimActive=false`).
  En juego real la MG acumuló 299 llamadas de apuntado.
- Logs del navegador: solo 404 de recursos externos y avisos WebGL de
  SwiftShader (preexistentes).

### Medición posterior: manos modeladas y consola (build v55 con 3 scripts)

- `selfTest()` → `pass: true`; `gameTest()` → `pass: true` con
  `manos_modeladas (tris R/L=1272/1272 bloque_viejo=false)` y `dedos_visibles`.
- Nivel 15 vía consola (`map 15 3`): `F54.built=true`; `audit()` → **48
  soldados, `ok: true`, 0 hallazgos**; `hands 80` → **20/20 manos correctas,
  bloque viejo=0**; `fpaudit` → 9 rigs, 0 hallazgos; `game` → 96–102 mallas
  de mano y **1152 triángulos del bloque viejo recortados** (96 × 12).
- Consola probada en el navegador: abrir/cerrar con **`** real, escribir
  `status` con Enter, `bind F2 "echo hola_bind; status"` dispara con F2,
  `set/get/toggle`, `wireframe`, `fps`, `god` (`P.inv=1000000` en el tick),
  `freeze`/`unfreeze`, `cam on/off`, `tp`, `shot` (generó `prueba_consola.png`
  de ~1.4 MB sin error), `exec v55/console/verificar.cfg` (10 líneas),
  cámara libre con `view`/`cam` y capturas con `shot`/screenshot.
- Capturas nuevas: `capturas_v55/13_consola.png` (consola abierta con
  `hands` y `status`), `17_mano_pulgar.png` (primer plano de la mano nueva en
  reposo), `18_mano_en_juego.png` y `19_soldado_manos.png` (soldado del nivel
  15 con las manos nuevas).

## 5. No comprobado / límites

- No se midió FPS en hardware real (en el Chromium cloud con SwiftShader la
  consola midió 5–6 FPS, no representativo) ni el costo de 2 mallas de 1272
  triángulos por soldado.
- La mano visible es rígida (una malla fusionada por lado, sin falanges
  articuladas visibles): la flexión relajada de los dedos es fija. En poses
  que no son de reposo puede apoyarse o penetrar levemente el arma.
- `noclip` y `notarget` no existen en la consola; `map`/`restart` sobre un
  nivel ya construido puede recargar al menú (así lo hace el botón `go`).
- Guarnición (`garPose`) y dotación MG se probaron en nivel 15 y con
  invocación directa; no se recorrieron todos los niveles 1–18.
- No se probó en Android.
- El rig MG conserva la pose de vGAI/v50 (no se le agregó `W`); el arreglo es
  estructural (nodo `gun` + anclas) y no cambia su animación.
- La malla fusionada no permite dedos articulados visibles por falange ni
  deformación con pesos; siguen siendo lógica + malla estática.

## 6. Archivos

| Archivo | Rol |
|---|---|
| `v55mrae/mrae_skeleton_anim.js` | Recurso MRAE independiente (esqueleto y animación) |
| `v55mrae/README.md` | API y guía de integración para Claude |
| `v55/src/x_mrae_v55.js` | Integración de MRAE en el juego (manos modeladas incluidas) |
| `v55/src/x_console_v55.js` | Consola del motor estilo MOHAA/CoD1 |
| `v55/CONSOLA.md` | Comandos, cvars, binds y API de la consola |
| `v55/console/verificar.cfg` | Script `exec` de verificación rápida |
| `v55/tools/build_v55.py` | Build v55 sobre v54 (inyecta los 3 scripts) |
| `v55/MRAE.md` | Este documento |
| `.claude/agents/mrae-master-rigging-animation.md` | Agente permanente MRAE Engineer |
| `v54/ARQUITECTURA.md`, `v54/RECURSOS.md` | Capas v53/v54 |
