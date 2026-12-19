# v55mrae · MRAE — recurso independiente de esqueleto y animación

`mrae_skeleton_anim.js` es la **capa de esqueleto, rigging, IK y animación**
de MRAE (versión 2.0.0). Es un archivo único, IIFE, sin dependencias del juego
(solo `window.THREE`) que expone `window.MRAE`.

No conoce niveles, NPC, armas del jugador ni primera persona. La integración
con el juego está aparte, en `v55/src/x_mrae_v55.js`. Claude puede cargar este
archivo en cualquier build o consola y usar la API.

## Carga

```html
<script src="v55mrae/mrae_skeleton_anim.js"></script>
```

En el build v55 se inyecta antes de `x_mrae_v55.js`.

## Esqueleto esperado

Cualquier `THREE.Group` con `userData` compatible con `mkSoldier` (v16):

```
l1,k1  pierna derecha (muslo, rodilla)     l2,k2  pierna izquierda
b      pelvis                               ch     torso/columna
hd     cabeza                               aR,aL  hombros
eR,eL  codos                                mR,mL  muñecas/manos
```

Opcionalmente acepta los pivotes anatómicos de v42 (`sp1,sp2,nk,cvR,cvL,
sh1,sh2`) y los usa para repartir giro de columna, cuello y clavículas.

`Rigging.attach(grupo)` agrega:
- 5 dedos × 3 falanges por mano (`mrae_R_/mrae_L_...`),
- tobillos `mrae_ikAnkR/L` y punteras `mrae_toeR/L`,
- clavículas auxiliares solo si no existen `cvR/cvL`,
- pose de reposo y límites articulares.

## API (`window.MRAE`)

| Módulo | Funciones principales |
|---|---|
| `Core` | `version`, `build`, `config` (`autoAttach`, `visibleFingers`, `breath`, `maxAudit`) |
| `Skeleton` | `bones`, `lengths`, `parents`, `limits`, `profiles`, `canon`, `validate(s)`, `measure(s)` |
| `Rigging` | `attach/adopt(s, perfil)`, `get`, `reset`, `unregister/forget(s)`, `setFingerCurl`, `fingers`, `rest`, `anatomy`, `resolve` |
| `IK` | `solve2Bone(raíz, medio, extremo, objetivo, polo)`, `arm`, `leg`, `foot`, `support`, `lookAt(s, punto, peso, dt)`, `aim(s, punto, peso, dt)`, `aimClear(s)` |
| `Skinning` | `audit(s)` → técnica real (`rigid-fused-joints`), mallas, articulaciones |
| `ProceduralAnimation` | `apply(s, pose, dt, speed)`, `blend`, `setBreath`, `addLayer`, `updateLayers`, `joints` |
| `Locomotion` | `params(speed)`, `init`, `count`, `apply(s, dt, {arms, crouch, weight, ampScale})`, `reset`, `cfg` |
| `FirstPerson` | `audit()` / `rigReport()` sobre `VM32.R` o `VM13` |
| `NPC` | `aim`, `lookAt`, `aimClear` |
| `Combat` | `play(s, tipo, {onImpact,onDone})`, `update(s,dt)`, `timeline`, `poses`, `sample` |
| `Weapons` | `profiles` (rifle, smg, pistol, lmg, sabre, none), `grip(s, arma)` |
| `Facial` | `lookAt`, `track` (solo cabeza; no hay malla facial) |
| `Physics` | `spring`, `recoil(s, amt)`, `inertia(s, dx, dy, dt)`, `reset(s)` |
| `Diagnostics` | `selfTest()`, `audit()`, `one(s)`, `list()` |
| `DebugTools` | `overlay(s)`, `update()`, `clear()`, `overlays` |
| `Runtime` | `update(dt)`, `ticks` |

### Claves de pose

`L1 L2 K1 K2 AR AL ARY ALY ER EL BY BX BZ HX HY CY CX CZ`
(articulaciones de pierna, brazo, pelvis `b`, cabeza `hd` y torso `ch`).

### Locomoción

`Locomotion.apply` calcula la velocidad real por desplazamiento del grupo:

- paso = `0.72 m` a `1.6 m/s` → `1.37 m` a `6 m/s` (crece con la velocidad);
- zancada (ciclo completo) = `2 × paso`;
- cadencia = `velocidad / zancada` (ciclos/s);
- fase = integral de cadencia; sin avance no hay fase (no patina);
- aplica muslos, rodillas, brazos (opcional `arms:false`), rebote y rolido
  de cadera aditivos (se resta el offset anterior para no derivar).

### Apuntado

`NPC.aim(s, objetivo, peso, dt)` reparte el giro entre columna/torso (55 %) y
cabeza (resto), con cabeceo compensado y elevación de hombros. Es **aditivo**:
resta el offset anterior antes de sumar el nuevo, así compone con cualquier
pose existente (`npcAnim11`, `pose54`, `ACT29`, `ANIM54`). `aimClear` lo quita.

### Límites reales

- El motor usa mallas rígidas fusionadas por articulación (`mergeHuman`/`PB`):
  no hay pesos de vértice ni deformación suave; dual quaternion no aplica.
- Los dedos lógicos sirven para agarre, IK y diagnóstico. La capa de juego
  (`v55/src/x_mrae_v55.js`) reemplaza la mano vieja por una mano modelada
  (muñeca, palma, nudillos, pulgar y 5 dedos de 3 falanges con uñas, flexión
  relajada fija; una malla por lado) y quita el bloque `.15×.15×.15` del
  antebrazo. No hay articulación visible por falange.
- No hay malla facial ni ojos: `Facial` solo orienta la cabeza.

## Prueba rápida en consola

```js
MRAE.Diagnostics.selfTest()   // 16 comprobaciones sintéticas
MRAE.Diagnostics.audit()      // soldados vivos
```
