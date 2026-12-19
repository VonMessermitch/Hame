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

## 3. Auditoría en juego (2026-12-14, Chromium headless, 20 s de juego por nivel, primero sin corregir)
| Nivel / modo | Rigs vigilados | NaN | Rodilla inv. | Codo inv. | Patina | Coste medio | Pico |
|---|---|---|---|---|---|---|---|
| 1 campaña | 6 | 0 | 0 | 0 | 0 | 0,19 ms | 24 ms (1.ª pasada) |
| 11 campamento | 41 | 0 | 0 | 0 | 0 | 0,22 ms | 9,6 ms |
| 18 Varnholt | 37 | 0 | 0 | 0 | 0 | 0,26–0,36 ms | 7 ms |
| 21 XXI | 18 | 0 | 0 | 0 | 0 | — | — |
| 22 Koruna | 8 | 0 | 0 | 0 | 0 | 0,04 ms | 1,4 ms |
| 23 Sarmiento | 23 | 0 | 0 | 0 | 0 | 0,14 ms | 5,3 ms |
| bf Battlefield | 20 | 0 | 0 | 0 | 0 | 0,09 ms | 1,8 ms |
| bs Black Sky | 4 | 0 | 0 | 0 | 0 | 0,10 ms | 2,4 ms |

Rangos reales medidos (rad, eje x): rodilla 0…2,53, codo −2,19…0, muslo −2,93…1,19, hombro −2,7…0,35. Los límites de MRAE dejan margen sobre esos valores: no tocan ninguna pose legítima (cuerpo a tierra, de rodillas, carga, estocada).

**Hallazgos reales**
1. **Tripulantes y pasajeros clonados (nivel 18, grupos `crew`/`pax`).** `Object3D.clone()` copia el `userData` por JSON, y sus articulaciones quedan como objetos planos, no como huesos. Cualquier código que los anima rompe con «Cannot read properties of undefined (reading 'x')»; se vio de forma intermitente en el 18. Además, clonar un soldado serializa toda su geometría: en una prueba se agotó la memoria. **Corrección:** el religado de MRAE busca un rig sano con el mismo árbol y reasigna las articulaciones por ruta. Está verificado: el clon queda con 4 de 4 huesos reales dentro de su propio árbol (`religados: 1`). **Causa raíz corregida:** el clon venía de `vhInst32` (`src/v32_veh.js`, caché de plantillas por clase de vehículo; el obús `howitzer38` lleva tripulantes `frCrew38`). Ahora `vhCloneRig32` quita del `userData` las referencias a objetos 3D antes de clonar y, después, las reasigna a los nodos equivalentes del clon. En el nivel 18: 30 de 30 tripulantes con huesos reales en su propio árbol, `religados: 0` y sin errores. El religado de MRAE queda como red de seguridad.
2. **Jerarquía alternativa (nivel 21, 7 rigs).** La cabeza no cuelga del pecho y la rodilla no cuelga del muslo. Son rigs propios y las piernas reconstruidas de LOCO2. Se clasifica como informativo, no como error, y se vigilan igual.
3. **Forzado de prueba.** Una rodilla a −1,5 rad se recorta a −0,12 y un codo a +1,2, a +0,32.
4. **Mallas con piel.** En estas pasadas no se registró ninguna `SkinnedMesh`: los brazos FP GLB no se montaron en el navegador de pruebas. La normalización de pesos y la vigilancia de huesos quedan activas para cuando aparezcan.

## 4. Qué NO hace todavía (honesto)
- No hay IK completo de dos huesos para la mano de apoyo de los NPC. LOCO50 usa una pseudo-IK que coloca la mano bajo el guardamano. MRAE no la reemplaza.
- No genera melee nuevo. La estocada de BAY50 ya tiene anticipación, impacto y recuperación; no hay bloqueo, parada ni esquiva.
- No hay *dual quaternion skinning*: Three.js r128 no lo trae y no se justifica para 2 mallas con piel.
- No hay rig facial: los rostros son geometría fija por diseño (low-poly).

Todo esto es trabajo para el agente MRAE Engineer, siguiendo el protocolo de `.claude/agents/aethrion-mrae.md`.

## 5. Brazos «rotos» y armas (corregido)
- **Dos animadores peleándose (campaña y Battlefield, soldados a 48–175 m):** el animador viejo (`animE`) corre antes que LOCO50. A distancia LOCO50 actualiza 1 de cada 2 o 4 cuadros, y en los saltados quedaba la pose vieja con el fusil donde lo dejó LOCO50: brazo que parpadea y mano izquierda a 36–53 cm del arma. **Arreglo:** `savePose`/`restorePose` en `v50/src/anim_v50.js` reaplican la última pose resuelta en los cuadros saltados (también en `legsOnly`). Medido en el nivel 18: de 1–3 soldados con la mano fuera del arma por muestra a 0 de 11.
- **Cambio de arma (bots de Black Sky / Auferstehung):** `hold()` oculta el arma anterior y deja otra visible en la misma mano; LOCO50 seguía agarrando la oculta y la visible quedaba suelta. **Arreglo:** `findGun` ignora armas ocultas y el solver se vuelve a preparar cuando su arma se oculta, cambia de mano o aparece una nueva.
- **Suomi / Sten (1.ª persona, `vGAI/src/smg_lmg_vgai.js`):** el cargador del GLB quedaba siempre oculto porque se leía la visibilidad del cargador procedural después de ocultarlo. Ahora se lee antes y solo durante la recarga. Sten verificado: cargador visible (`escala 1`, antes 0,0001).

## 6. IK de brazo (2 huesos) y servidores de piezas fijas

- `MRAE.reach(u, 'R'|'L', puntoMundo, peso)` — IK analítica hombro/codo sobre el rig común (`aR/eR/mR`, orden `YXZ`). Devuelve el error en metros.
- `MRAE.hold(u, lado, fn, ok)` — registra un agarre persistente: `fn()` devuelve el punto en mundo; `ok()` truthy = activo, `false` = suelta con fundido, `'drop'` = se borra. `MRAE.unhold(u)` lo quita. Corre en `pre()` antes del render, después de todo el animador.
- Fiordo (nivel 15):
  - Nidos MG (`nest29`): el tirador estaba a 0,86 m del arma con su fusil en la mano (los «brazos abiertos» de la captura). Ahora está a 0,42 m, el fusil queda oculto y las dos manos van a las empuñaduras por IK (error de 6–8 cm).
  - Baterías costeras 88: no tenían dotación. Ahora cada una tiene un apuntador sentado (con las manos en el volante de dirección, que gira según la velocidad de giro) y un cargador que, tras cada disparo, va al cajón, carga el proyectil y lo empuja a la recámara. La dotación se oculta si la batería cae.
  - Lenz (flak del bote): ahora se sienta en el asiento y agarra la pieza por IK cuando está tripulada; se pone de pie cuando el jugador toma la estación.

## ANIMSOLD · animación procedural del soldado de fusil (borrador, sin conectar)
- Archivo: `recursos/personajes/anim_soldado.js` (`window.ANIMSOLD`). Todavía no está en el build ni en los niveles.
- Rig: el soldado procedural (`soldado_proc.js`) ahora tiene tobillo y punta (`an1/to1/an2/to2`, la misma convención que LOCO2: si LOCO2 ya los creó, se reusan). El esqueleto pasa a tener 17 huesos; las inversas nuevas salen de la inversa de la rodilla (no se toca `FPSC.enlazar`). Hallazgo: con el pie atado a la tibia, cualquier rodilla doblada levantaba la punta (agachado o tumbado imposibles).
- Resolvedor: IK analítica de dos huesos (rodilla +x, codo −x), mano orientada por el antebrazo y la normal de la palma, fusil colocado por la pose (hijo de `mR`, se corrige su transformación local), ojo derecho llevado a la línea de mira y piso garantizado (talón, bola, cantos y punta ≥ 0). Los largos se miden en el espacio del soldado porque entre las articulaciones hay pivotes de MRAE/LOCO2.
- Números (arnés, 2 facciones): mano derecha en la empuñadura con error 0,000; mano izquierda ≤ 2 cm; ojo-mira 6–11 mm; pies de pie a +0,001 del piso; tumbado ±1,4 cm. Costo: 0,018 ms por soldado y cuadro (escritorio).
- Pendiente: los pies patinan durante la mezcla entre estados; no se adapta al terreno; las manos son mitones sin dedos; el arrastre es tímido.

### ANIMSOLD · segunda tanda (dedos, bloqueo de pies, arrastre, subfusil y ametralladora; sigue sin conectar)
- Rig: 23 huesos. Además de tobillo/punta, cada mano tiene dedos en dos falanges (`dR1/dR2`, `dL1/dL2`, los cuatro dedos agrupados) y pulgar (`pR/pL`). La malla de la mano se rehízo: palma fina, dos grupos de dedos pesados `m→d1→d2` y pulgar pesado `m→p`. Inversas: `T(−pos)·inv(padre)` (rotación de reposo cero respecto del padre). `FPSC.enlazar` sigue sin tocarse.
- Hallazgo (bloqueo de pies): la primera versión soltaba el pie en el primer cuadro porque comparaba el pie trabado con la pose *mezclada* (que al principio es la vieja). Arreglo: el destino es la pose nueva (`st.Pn`). Números (arnés, arrastre de pies apoyados en el suelo durante 0,6 s de mezcla, sin → con bloqueo): caminar→idle 0,531 → 0,021 m; →apuntar 0,772 → 0,005; →agachado 0,112 → 0; →apuntar agachado 0,073 → 0; →recarga 0,315 → 0. El pie se suelta con un paso corto (0,26 s, 5 cm de alto), primero el más lejano.
- Arrastre: pierna recogida con la rodilla hacia afuera, empuje con el canto interno del pie, giro y rolido de cadera, fusil sobre los antebrazos sin clavarse (cuerpo hasta 3 cm bajo el piso en el pico de la rodilla).
- Armas por perfil (`ANIMSOLD.PF`): `fusil` (V98), `smg` (V22K: empuñadura de pistola, cargador abajo, culata de alambre), `mg` (VMG19 tipo BAR: culata al hombro, cargador abajo, bípode procedural de dos patas que se despliega y se adapta al piso). Estados propios: `cadera`, `disparo`, `disparo_tumbado`, `bipode`, `caminar_cadera`; clips de cambio de cargador (el cargador se separa de la geometría del arma y viaja en la mano izquierda).
- Hallazgo (juego): `wp8('stv'|'bar')` se arma sobre `mkRifle()`, que ya recibía el V98 de `armas_3p.js`; `grupo()` devolvía falso y el subfusil/ametralladora se veía como fusil. Arreglo en `grupo()`: si la etiqueta es otra, se cambia el modelo. Tamaños reales en el soldado procedural (`ARMAS3P.REALSP`, 1,09 u/m): V98 1,25 m, carabina 1,09, VMG19 1,21, V22K 0,90; los FPSC siguen con `REAL`.
- Números: mano izquierda ≤ 4 cm en cadera de ametralladora (antes 15), ≤ 3 cm apuntando; ojo-mira ≤ 2,5 cm con la ametralladora.
