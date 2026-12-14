# MRAE · Master Rigging & Animation Engineer

MRAE es el sistema permanente de personajes y animación de Aethrion 1922. Tiene dos partes que trabajan juntas:

| Parte | Dónde | Qué es |
|---|---|---|
| **MRAE Engineer** | `.claude/agents/aethrion-mrae.md` | Agente de desarrollo (director técnico de personajes): audita, arregla la causa raíz en los animadores, delega en los especialistas y verifica con regresión. |
| **MRAE Runtime** | `recursos/mrae/mrae_runtime.js` | Módulo cargado en **todos los modos** (campaña, XXI, 21.1, Koruna, Sarmiento, Battlefield, Black Sky y Auferstehung). Inspecciona y corrige esqueletos en cada cuadro, justo antes del render. |

## 1. Auditoría del sistema existente (fase 1)
El juego usa motor propio sobre Three.js r128, sin Unity, Unreal ni Godot. Ya había bastante animación hecha, y MRAE se monta encima sin reemplazarla:

- **Rig humanoide procedural** (`human()` / `mkSoldier`): articulaciones como grupos `b ch hd aR aL eR eL mR mL l1 l2 k1 k2`. Lo usan todos los soldados, NPC y civiles, y los uniformes de catálogo cuelgan su geometría de estas articulaciones.
- **LOCO50** (`v50/src/anim_v50.js`) cubre:
  - pies anclados al suelo, sin patinar, con la fase sacada del avance real;
  - los estados idle, walk, run, march, underfire, aim, fire, reload y charge, con mezclas;
  - pseudo-IK del fusil: mano de apoyo en el guardamano y culata al hombro.
- **BAY50** (en el mismo archivo): bayoneta enfundada, acoplada y estocada con recuperación.
- **LOCO2** (`v50/src/loco2_v50.js`) cubre:
  - tobillo y punta (`an1 an2 to1 to2`), con contacto de talón y despegue de punta;
  - peso de la carga;
  - posturas de pie, agachado, de rodillas y cuerpo a tierra con arrastre, más cobertura.
- **Brazos FP con piel** (`src/armas/brazos_fp_glb.js`):
  - 19 huesos por brazo;
  - dedos con el agarre de cada arma e índice en el gatillo;
  - muñeca que absorbe el retroceso;
  - resortes críticamente amortiguados.
- **Orcos y trasgos** (`v50/src/orcos_loco_v50.js`): marcha procedural propia sobre el mismo rig.
- **Ragdoll y esqueleto ampliado**: los aporta la cadena v40 (v42).

Antes de MRAE faltaban tres cosas:
- un inspector que detecte en tiempo real rotaciones NaN, rodillas o codos invertidos, jerarquías rotas, pesos de piel mal normalizados o pies que patinan;
- una red de seguridad común a todos los modos;
- un lugar único con las convenciones del esqueleto.

## 2. MRAE Runtime
- **Registro.** Cada 1,5 s registra los rigs de la escena (2 niveles) y cada 6 s las `SkinnedMesh`. El recorrido está acotado: 4000 nodos en móvil.
- **Auditoría al registrar.** Comprueba:
  - articulaciones del núcleo presentes;
  - jerarquía (`hd←ch`, `e←a`, `m←e`, `k←l`, `an←k`, `to←an`);
  - escalas nulas;
  - pesos de piel que no suman 1. Esos se normalizan con `normalizeSkinWeights()`.
- **Vigilancia por cuadro.** Los rigs a menos de 30 m (55 m en PC) se revisan en cada cuadro; el resto, en turno rotativo de 6 (14 en PC) por cuadro.

  | Problema | Acción |
  |---|---|
  | NaN o infinito en posición, rotación o escala | Restaura la última pose buena |
  | Rodilla fuera de [−0,12, 2,75] rad en x | Recorta al límite |
  | Codo fuera de [−2,75, 0,32] rad en x | Recorta al límite |
  | Cualquier eje con \|θ\| > 3,6 rad | Se normaliza a (−π, π] |
  | Hueso de piel con NaN | Vuelve a la pose de reposo |
  | Pie que patina: el cuerpo avanza a más de 1,2 m/s con las piernas quietas 1,5 s | Solo se informa |
  | Salto brusco de pose en tronco o cabeza (> 1,6 rad entre cuadros) | Solo se informa |

- **Diagnóstico.**
  - `MRAE.informe()`: contadores y coste en ms.
  - `MRAE.auditoria()`: tipos de rig, articulaciones faltantes, errores de jerarquía, mallas con piel y sistemas activos.
  - `MRAE.debug(true)` o `?mrae=1` en la URL: dibuja los esqueletos a menos de 40 m. En verde, bien; en rojo, corregido en el último segundo.
- **Reversión.**
  - `MRAE.fix = false`: solo diagnostica.
  - `MRAE.on = false`: apagado total.
  - Las correcciones son recortes locales. No cambian proporciones ni modelos.
- **Perfil reutilizable.** `MRAE.perfil.humanoide` define articulaciones, núcleo, padres y límites. Un soldado, NPC o enemigo nuevo que use `human()`, `mkSoldier` o `UNIFORMES.crear` queda cubierto automáticamente: LOCO50/LOCO2 lo animan y MRAE lo vigila.

## 3. Resultados medidos
Ver la sección «Auditoría en juego» más abajo, que se actualiza con cada pasada de `MRAE.auditoria()` e `informe()` por nivel.

## 4. Qué NO hace todavía (honesto)
- No hay IK completo de dos huesos para la mano de apoyo de los NPC. LOCO50 usa una pseudo-IK que coloca la mano bajo el guardamano. MRAE no la reemplaza.
- No genera melee nuevo. La estocada de BAY50 ya tiene anticipación, impacto y recuperación; no hay bloqueo, parada ni esquiva.
- No hay *dual quaternion skinning*: Three.js r128 no lo trae y no se justifica para 2 mallas con piel.
- No hay rig facial: los rostros son geometría fija por diseño (low-poly).

Todo esto es trabajo para el agente MRAE Engineer, siguiendo el protocolo de `.claude/agents/aethrion-mrae.md`.
