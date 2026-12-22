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

### ANIMSOLD · tercera tanda (bayoneta, revisión y conexión al nivel 17)
**Bayoneta (fusil y carabina; subfusil y ametralladora usan culatazo).** El hueso nuevo `bayV` (24 huesos) lleva la empuñadura de la vaina del KIT. La hoja es una sola malla con color por vértice que pasa por tres estados: 0 en la vaina, 1 en la mano (slerp de la vaina hacia la mano, `bo`) y 2 en la boca del cañón (deslizamiento `bk`). Clips: `calar` (2,55 s: apoya el fusil, saca la hoja, la monta y vuelve a guardia), `guardia`, `avance_guardia`, `carga`, `estocada` (1,0 s: anticipación, impacto y recuperación), `estocada_corta` (0,6 s), `culatazo` (1,0 s), `parada` (0,7 s) y `sacar` (1,05 s, tirón). En armas sin bayoneta los alias (`ALIAS_N`) mandan las estocadas a `culatazo`. El error de IK en el arnés es menor a 1 mm y la mano izquierda queda a 8 cm o menos en el golpe. Hojas en `entregas/soldado_proc/anim_bay_*.png`.

**Revisión.**
- Pulgar izquierdo al apuntar: rotación (−0,75, −1,1, −0,35)·k.
- Mano derecha en el cerrojo: puntos del cerrojo subidos 1,5 cm.
- Penetración en el suelo: la guarda de la punta del pie ahora mira la punta y dos esquinas laterales. Arrastre pasa de −3,6 a −1,2 cm; tumbado y bípode quedan en −0,7 cm. El pie de pie no se levanta (+1 mm).
- Tics de reposo por semilla: casco, cartuchera, nuca, mirar atrás y acomodar el fusil.
- Capa de supresión (`o.sup`).
- Giro en el lugar (`girar`): los pies contrarrotan y, pasados 0,5 rad, da dos pasos de 0,5 s empezando por el pie del lado del giro.

**Conexión (`recursos/personajes/procsold_17.js`, hoy `procsold.js`; solo en campaña, último del VISOR).**
- Toma los enemigos de `sp17` en el nivel 17, los viste (veyrn) y les conecta ANIMSOLD. Mapeo de armas: mosin → fusil, stv → smg, bar → mg.
- Mapeo de IA: tiro real (`shootSol`) → cerrojo o disparo; `a33.rel` → recarga, con ritmo igual a la duración del clip dividida por el tiempo de recarga de la IA; stun o pánico → suprimido; movimiento → avance / carga / caminar; `BAY50.fix/thrust` → calar / estocada / culatazo.
- `kill` → `ANIMSOLD.soltar` antes del ragdoll.
- LOD por distancia: menos de 22 m, cada cuadro; menos de 55 m, cada 2; menos de 110 m, cada 3; más lejos, cada 6. Con lod 2 o más no hay dedos, traba de pies ni giro.
- Apagado: `?procsold=0`, `PROCSOLD_OFF=1` o `PROCSOLD.on=0`. Para otros niveles: `PROCSOLD_NIVELES=[...]`. Informe: `PROCSOLD.informe()`.

**Hallazgos del nivel y su arreglo.**
1. La cinemática del 17 congela el bucle de enemigos, así que las pruebas deben saltearla.
2. `brain_v50` envuelve `animE` en DOMContentLoaded. El envoltorio se reinstala de forma robusta, con la bandera `__ps`, y además a los 30 ms y cada 2 s.
3. El nivel volvía a equipar a los soldados ya vestidos (cajas de manga y un segundo modelo de arma). `limpiar()` oculta las mallas opacas que no tienen piel.
4. LOCO50 dejaba el arma en escala 0,72, y el fusil medía 1,88 m. Ahora se fuerza `ARMAS3P.REALSP`: fusil 1,14–1,22 m, subfusil 0,9–1,04 m, ametralladora 1,18 m.
5. En una corrida aparecieron esqueletos «explotados», con la cabeza a ±30 000 m. La causa sigue sin confirmar y no se reprodujo. Como mitigación, `sostener()` restaura cada cuadro la posición local y la escala de las articulaciones. En la corrida siguiente, las cabezas quedaron entre 1,27 y 1,68 m.
6. MRAE ya no corrige los rigs marcados `u.mraeNo` (contador `ajenos`).

**Números (Chromium headless con swiftshader, 22 NPC en el 17).** ANIMSOLD cuesta 1,76 ms por cuadro de media, con un pico de 11,4 ms, en 1550 llamadas y 111 cuadros (≈ 0,13 ms por soldado animado). MRAE marca 0 NaN, 0 patinadas y 0 en jerarquía.

### ANIMSOLD · tanda 4, fase 1 (nivel 17 y Battlefield, enemigos y aliados)
**Enganche común.** `recursos/personajes/procsold.js` (antes `procsold_17.js`; queda el alias `window.PROCSOLD_17`) ya no depende de `sp17`: se engancha a los dos animadores por cuadro del motor. `animE` cubre a los enemigos (sp13/sp17 y los bots de Battlefield de forma E) y `npcAnim11` a los aliados (npc11, ally17 y los bots de Battlefield de forma A). La primera vez que el motor anima a un soldado apto, lo encola; un tic después lo viste SOLDPROC y desde ahí lo anima ANIMSOLD.

**Alcance** (tablas al principio del archivo):
- `ALCANCE = { campana: [17], battlefield: '*' }`.
- Lista negra `NEGRA`.
- `FAC_NIVEL[17] = { enemigo: 'veyrn', aliado: 'volskaya' }`.
- Battlefield, por bando: `FAC_BANDO = ['volskaya', 'veyrn']`, igual que `volsk32`/`veyrn32` de conquista.
- `?procsold=0` lo apaga todo.
- Build: el paquete `PROCSOLD` (soldado_proc, anim_soldado, procsold) entra en campaña y en battlefield; el visor queda solo en campaña.

**Quién queda como estaba** (con su motivo en `PROCSOLD.informe().rechazos`): tipos distintos de 'sol', figuras que no están en la escena (torretas, flakpanzer, vehículos), montados, oficiales con pistola (sin arma larga) y facciones sin modelo. Mientras dura una cinemática, o si la acción de NPC no está en ANIMSOLD (sentarse, saludar, caído...), en ese cuadro vuelve el animador original.

**Eventos.**
- `shootSol` (campaña) y `LOCO50.fired` (Battlefield) llevan a cerrojo o disparo.
- `a33.rel` / `cqb.rel` llevan a recarga al ritmo de la IA; `a33.sup` / `cqb.sup` a supresión.
- `BAY50` lleva a calar, estocada y culatazo; en Battlefield la carga se ve con `cqb.chgT`.
- `mkRag` (lo llaman kill y Battlefield) suelta ANIMSOLD; al reaparecer, Battlefield reusa la figura y se vuelve a tomar sin vestirla de nuevo.

**PC.** Sin tope de soldados; dedos y traba de pies siempre (lod 0). Se actualiza cada cuadro hasta 90 m, cada 2 hasta 180 m y cada 3 más lejos. En Battlefield los bots se animan hasta 260 m (`CQ50.S.lod1`; antes 150 m).

**Esqueletos «explotados» (causa por análisis del código).** El envoltorio de `update` multiplicaba la escala ×1,2 cada vez que no era `e.s·1,2`. Si nadie la reescribía en ese cuadro (enemigo congelado justo con el destello de impacto, o un aliado al que el motor no le toca la escala), crecía ×1,2 por cuadro: en 50 cuadros, ×9000, y la cabeza quedaba a unos 30 000 m. Arreglo: solo se multiplica un valor recién escrito por otro, guardando en `u.psSc` el último que puso PROCSOLD, así que no puede acumularse; además hay un tope de 0,3 a 3. Con eso, en 17 y bf la escala máxima medida es 1,248 y `escalaFix` vale 0.

**Números (Chromium con swiftshader).**
| Prueba | Soldados | Costo ANIMSOLD por cuadro | Cabeza | MRAE |
|---|---|---|---|---|
| Nivel 17 | 16 (12 enemigos, 4 aliados) | 3,4 ms de media | 1,19–1,70 m | 0 NaN, 0 patinadas |
| bf con choque forzado | 14 (8 + 6) | 1,6–1,8 ms | 1,15–1,69 m | 0 NaN, 0 patinadas |

En bf aparecieron cerrojo, disparo, apuntar, recarga y avance agachado.

### ANIMSOLD · tanda 4, fase 2 (rig de 38 huesos, variantes y agarres)
**Rig: de 24 a 38 huesos.** La jerarquía de mkSoldier no cambia: motor, MRAE, FPSC.enlazar y el ragdoll (kill/mkRag) siguen igual. Los huesos nuevos son de deformación y se enganchan a los existentes:
- columna lumbar `sp1` y dorsal `sp2`;
- cuello `cu`;
- clavículas `clR`/`clL`;
- giro de antebrazo `rR`/`rL`;
- índice suelto `iR1`/`iR2` e `iL1`/`iL2`;
- segunda falange del pulgar `pR2`/`pL2`;
- mochila `moch`.

`SOLDPROC.aux(sold)` los mueve cada cuadro con una fracción del giro real, medido contra las matrices de enlace:
- columna: 1/3 y 2/3 del pecho respecto de la cadera;
- cuello: 1/2 de la cabeza;
- clavícula: 1/5 del brazo;
- antebrazo: 1/2 del giro de la muñeca sobre su eje (sin efecto caramelo);
- mochila: resorte.

ANIMSOLD llama a `SOLDPROC.aux` al final de cada pose; PROCSOLD lo llama para las figuras vestidas que mueve otro (ragdoll, cinemática).

**Repesado.** `repesar()` se aplica a cada vértice al construir la malla:
- tronco, correaje y cinto: cadera → lumbar → dorsal → pecho;
- cuello: pecho → cuello → cabeza;
- hombro: parte del pecho pasa a la clavícula;
- antebrazo: codo → giro → muñeca.

Mano: cuatro dedos (índice propio; medio, anular y meñique al grupo) y pulgar en dos falanges. Para volver a la malla vieja: `o.rig13`.

**Variantes.** La IA las elige en procsold.js según la semilla del soldado, el estrés y la supresión, y cada uso varía amplitud (`o.amp`) y ritmo.
- **Bayoneta:** `estocada_cara`, `estocada_vientre`, `estocada_arriba`, `estocada_larga` (paso largo), `culatazo_h` (barrido), `culatazo_v` (hacia abajo), `finta` y `combo` (estocada + culatazo). Subfusil y ametralladora usan alias a los culatazos.
- **Apuntado:** `apuntar_codo_alto`/`_bajo`, `apuntar_adelante`/`_atras` (peso), `apuntar_cobertura` (asomado), `apuntar_rodilla` y `apuntar_sentado`. Tumbado sobre los codos ya existía. Todas tienen respiración y deriva por cansancio (`fatiga`, crece en 14 s).
- **Recarga** (variantes sobre el clip de cada arma, con tiempo deformado y capas aditivas):

| Variante | Qué hace | Armas |
|---|---|---|
| `recarga_rapida` | tiempo ×0,78 | todas |
| `recarga_cuidadosa` | tiempo ×1,22, mira más el arma | todas |
| `recarga_tanteo` | el peine o el cargador no entra y repite el tramo | todas |
| `recarga_alta` | sin bajar el arma | fusil, subfusil |
| `recarga_golpe` | palmada al cargador | subfusil, ametralladora |
| `recarga_revision` | mira el cargador y la recámara | subfusil, ametralladora |

**Agarres.**
- *Hallazgo:* la palma izquierda quedaba debajo del guardamanos, sin tocarlo: 3,2 cm en el V98 y 7,5 cm en el V22K. El ancla del perfil estaba en el eje del cañón, no en la madera.
- *Arreglo:* `secciones()` muestrea la malla real del arma (puntos por las aristas de los triángulos, cada 0,02 del perfil). En la zona del guardamanos (`PF.*.gm`), la palma va al borde de abajo de la sección real: V98 0,7 cm, V22K 0,7 cm, VMG19 0,4 cm.
- *Mano izquierda sin alcance:* si no llega al punto, se desliza por el eje del arma hacia la culata y queda sobre el arma. Antes quedaba a 17–31 cm del arma en reposo con subfusil y ametralladora; ahora el error de IK es de 1 cm o menos.
- *Ajustes:*
  - Índice derecho: en el gatillo al apuntar (`ri` 0) y estirado sobre el guardamonte en el resto (`ri` 1).
  - Cierre de las empuñaduras de pistola en 0,82.
  - Cierre de la izquierda en reposo en 0,7.
- *Medición* (`entregas/soldado_proc/anim_t4_agarre_medidas.txt`):
  - Fusil: contacto de 0 a 0,5 cm y dedos sin atravesar.
  - Penetración residual de 0,2 a 1 cm en guardia y en las empuñaduras de pistola, medida contra una elipse de la sección (aproximación conservadora).

**Juego** (swiftshader, el número relevante es el comparativo):
| Prueba | Soldados | ANIMSOLD por cuadro | Cabeza | MRAE |
|---|---|---|---|---|
| Nivel 17 | 16 | 2,2 ms | 1,18–1,70 m | 0 NaN |
| bf | 14 | 1,9 ms | 1,15–1,69 m | 0 NaN |

Variantes vistas en el juego: codo alto y bajo, adelante, atrás, rodilla y cobertura.

### SOLDPROC · tanda 5 (variedad: opciones de mkSoldier, caras, recetas por familia, anti-clones)
- **Opciones de mkSoldier en `SOLDPROC.vestir`.** Se respetan:
  - coat, pants, hatC, trim;
  - hat: `helm` es el casco de la facción; también `cap`, `kepi`, `fez` (nuevo, torno rojo con borla) y `none`;
  - tab: color de los parches del cuello;
  - rank: 1..3 son uves en la manga izquierda; 4 o más, galón dorado en la bocamanga;
  - pack, puttee, glove, leather, cuff (bocamanga);
  - roll: un número es el color de la manta, como en mkSoldier; `true` arremanga la manga;
  - scale, face, hair, skin, officer.
  - Todo se pinta sobre la malla (color por vértice, anillos y cajas finas); no hay modelos aparte.
- **Orden de resolución.** `SOLDPROC.resolver(o)` arma las opciones así: facción → receta → variación por semilla (sólo lo que nadie fijó) → opciones explícitas.
- **Caras.** `SOLDPROC.CARAS` tiene cinco tipos: lampiño, bigote, barba de días, bigote y perilla, bigote káiser. Mismo sentido que `face` en mkSoldier.
  - La semilla cambia: nariz (largo, punta, ancho), mandíbula, pómulos, cejas (grosor e inclinación), orejas (tamaño y despegue), separación de ojos, línea del pelo, rapado y barba de días.
  - Piel de la lista `SK` de v16; pelo de la lista `HAIR`.
  - Calavera para la receta del esqueleto.
- **Recetas.** `SOLDPROC.RECETAS` es una tabla editable con las mismas familias que FPSC:
  | Receta | Qué la distingue |
  |---|---|
  | tropa | fusilero base |
  | asalto | sin mochila; cartucheras de pecho, 3 granadas, saco de granadas con correa, pala y bayoneta |
  | casco | muy sucio y gastado; casco GW con funda (lona) o tela (arpillera) |
  | oficial | la del oficial que ya existía |
  | guardia | gorra o kepi, limpio, tirante blanco cruzado y cordón dorado |
  | tommy | cinto de 6 bolsas de cargadores y morral en bandolera |
  | ametrallador | cuero oscuro, pistolera y dos cajones de cargadores |
  | matón | sólo visor: corpulencia 1,14, sin equipo, mangas arremangadas |
  | esqueleto | sólo visor |
- **Anti-clones por semilla.**
  - Barro (de abajo hacia arriba: botas, polainas, pantalón, faldón y mangas) y desgaste (moteado).
  - Venda (brazo, o cabeza si no hay casco), 13 % bufanda, 14 % guantes, 12 % manga arremangada (30 % en asalto), 10 % manta.
  - Escala ±4 % y corpulencia ±5 %. La corpulencia ensancha sólo el tronco en `geo()`, sin mover huesos.
- **Escala.**
  - `vestir` fija la escala: 1,2 × la base (`scale` del nivel, o 1) × la variación de la semilla. `userData.spVarEsc` guarda la variación.
  - Si el motor reescribe su escala propia (dentro de ±6 %), PROCSOLD la cambia por la base del soldado y conserva la variación. Una escala especial se respeta.
  - El arma en la mano queda a `REALSP / escala del soldado`: mide lo mismo en todos los soldados.
  - El bloqueo de pies no cambia (ANIMSOLD divide la velocidad por la escala).
- **Reparto en PROCSOLD** (sigue sólo en el nivel 17 y en Battlefield). Cada soldado recibe una receta según rol y arma:
  - oficial → oficial; MG → ametrallador; subfusil → tommy;
  - asalto, granadero o naval → asalto; explorador o tirador → casco;
  - el fusilero sale de `PROCSOLD.MEZCLA` por bando: Volskaya tropa .58, casco .27, asalto .15; Veyrn tropa .5, casco .2, asalto .26, guardia .04.
  - Se envuelve `mkSoldier` para guardar las opciones con que el nivel creó a cada soldado (`userData.mkOpts`). Pasan rank, face, hair, skin, scale, glove, tab, cuff y roll; los colores los pone la facción.
  - `PROCSOLD.informe().recetas` cuenta el reparto.
- **Visor.** Selectores RECETA y CARA en la fila MODELO. La línea de estado muestra receta y cara.
- **Números.**
  - Triángulos, sin casco GW: antes, tropa 4294 (Veyrn) y 4166 (Volskaya), oficial 3848. Ahora, tropa sin extras 4294 (igual), asalto 4524–4700, tommy 4374–4406, ametrallador 4134–4166, guardia 3932–4100, oficial 3872, matón 3260. Una cara suma de 0 a 60.
  - Nivel 17: 16 soldados; reparto tropa 7, asalto 3, tommy 3, ametrallador 2, casco 1. 1,5–2,0 ms por cuadro; cabezas a 1,20–1,76 m; escala máxima 1,247; MRAE con 0 NaN y 0 correcciones de escala.
  - Battlefield (con choque forzado): 25 soldados; reparto tropa 10, ametrallador 6, tommy 4, oficial 3, asalto 1, casco 1. 1,4–2,3 ms por cuadro; MRAE con 0 NaN y 1 corrección de rodilla.
  - Regresión 17, bf y 2: OK.

### Tanda 6 · pistola de oficial, tamaño de las armas y cobertura (2026-12-20)
- **Tamaño de las armas (medido con Box3 en el juego, metros reales; soldado procedural 1,0787 u/m, FPSC 1,1236 u/m).**
  - Antes, en Battlefield: armas en manos FPSC a escala 1 (G_rifle 2,23 m, G_bar 2,14 m, G_stv 1,77 m). Causa: `realista()` de `armas_3p.js` daba el arma por resuelta en el primer cuadro aunque la figura todavía no estuviera vestida. Algunas armas procedurales también quedaban ×2,16 después de una reaparición (la escala se fijaba sólo cada 45 cuadros).
  - Arreglo: `realista()` sigue mirando 3 s si no hay FPSC arriba (después, si el arma está en un mkSoldier viejo, la lleva a su largo real respecto de la figura, 2,04 u = 1,78 m); PROCSOLD fija la escala del arma en cada cuadro (`escArma`). `REAL` y `REALSP` recalculados (con C96 y sable).
  - Ahora (17 y bf): V98 1,250 · VMG19 1,210 · V22K 0,900 · C96 0,290. Son exactos y no dependen de la escala de cada soldado.
- **Escala 1,38 y cabeza a 1,8 m.** El nivel 17 escribe e.s ×1,1 = 1,144 a sus enemigos, y la regla vieja lo tomaba como «escala especial» y lo multiplicaba. Ahora todo valor en (,8..1,3) usa la base del soldado. Escala máxima medida: 1,247 en 17 y 1,248 en bf (antes 1,383/1,396). `PROCSOLD.escRaras` registra los valores reescritos.
- **Pistola (`PF.pistola`, C96 de armas_3p, tipo `pistola`).**
  - Al apuntar, el alza va delante del ojo (`bw`, nuevo parámetro): no hay culata, y el cuerpo, la deriva y el pitch funcionan igual que con el fusil.
  - Estados nuevos:
    - `idle`: enfundada, con tres variantes de oficial (brazos sueltos, manos a la espalda, mano en la funda).
    - `alerta`: baja a una o dos manos.
    - `desenfundar` y `enfundar`: clips que van a la funda del KIT.
    - `apuntar` (una o dos manos según la semilla), `apuntar_una` y `apuntar_dos`.
    - `disparo`: la muñeca levanta la boca; usa `o.tiro`.
    - `recarga`: peine de la C96 con la izquierda (cerrojo, peine a las guías, dos empujes, saca el peine). Otras pistolas usan un clip de cargador.
    - Marchas: `paseo` (enfundada, los dos brazos sueltos), `caminar` (baja), `trotar` (alta) y `caminar_cadera` (apuntando).
    - `ordenar` y `senalar` con la mano libre.
    - También agachado, de rodilla, tumbado, suprimido y cobertura.
  - PROCSOLD toma a los soldados con pistola (ya no se rechazan por «sin arma larga»): la C96 GLB de Battlefield o, en el 17, una C96 nueva en la mano (la Lugy del nivel queda oculta).
  - Desenfunda ante una amenaza y enfunda tras 8 s sin ella. El oficial da una orden cada 9–15 s.
- **Cobertura (todas las armas).**
  - Estados:
    - `cubierto_bajo`: de rodilla con el hombro al parapeto, o sentado de espaldas.
    - `cubierto_alto`: de costado mirando el borde, o de espaldas a la pared.
    - `asomar_arriba`: de rodilla o de pie según la altura del parapeto.
    - `asomar_lado`: se inclina al costado libre.
    - `disparo_arriba` y `disparo_lado`: con el fusil, el cerrojo entre disparos.
    - `ciego_arriba` y `ciego_lado`: el arma afuera y la cabeza abajo.
    - `recarga_cubierto`.
    - Ametralladora apoyada: `mg_apoyo`, `mg_apoyo_disparo` y `mg_apoyo_recarga`. El bípode toca el borde del parapeto (`st.apoyoY`) y la izquierda va sobre la culata.
  - Respiración agitada con supresión; vistazos cada 3–6 s; variantes por semilla.
  - Entradas: `o.alto`, `o.dist` y `o.lado`, en unidades del soldado.
  - PROCSOLD las lee de la IA:
    - Battlefield: `b.cv` (hide/peek, caja y px/pz del punto).
    - Campaña: `a33.cov` con `e.st` hide/peek.
    - Aliados: `e.cov`.
  - La geometría sale de la caja del punto o del obstB más cercano. Si no hay caja: 3 rayos cortos adelante y 2 a los costados cada 0,5 s.
  - Elección de estado: oculto → bajo/alto (a ciegas si la IA dispara oculta); asomado → arriba/costado (MG baja → apoyo); la recarga en cobertura se cambia por `recarga_cubierto` o `mg_apoyo_recarga`.
- **Números.**
  - Nivel 17: 19 soldados (3 oficiales con pistola); 2,0–2,4 ms por cuadro; cabezas a 0,86–1,69 m (0,86 = agachado tras el parapeto); escala máxima 1,247; MRAE con 0 NaN y 0 correcciones.
  - Battlefield (con choque forzado): 32 soldados (3 con pistola); 2,4–2,8 ms por cuadro.
  - Soldados viejos (mkSoldier, nivel 2): el V98 medía 2,10 m respecto de la figura; ahora 1,25 m.
  - Regresión 17, bf, 1, 2, 11, 21, 22 y bs: OK (`armas_3p.js` cambió, por eso se probaron más niveles).
  - Hojas: `entregas/soldado_proc/anim_t6_pistola.png`, `anim_t6_cobertura.png`, `anim_t6_tamanos.png` (regla de 1 m); en el juego, `anim_t6_n17.png` y `anim_t6_bf.png`.
  - Puntos flojos: el bípode apoyado no mide el espesor del parapeto (puede quedar delante del borde); el fusil vertical asoma la boca sobre un parapeto bajo; `ciego_lado` no sabe dónde termina la pared; el sanitario con pistola del 17 sale con receta de oficial; sin sable todavía.

### Tanda 7 · bípode sobre el parapeto, sable de oficial (GLB) y armas por facción (2026-12-20)
- **Bípode.**
  - Hallazgo (hoja t6): con la MG apoyada a 1 m, de pie, el bípode quedaba en el aire o delante del borde. Causa: `mgApoyo` ponía la cadera con una fórmula fija (h − ,265) y no sabía el espesor del parapeto; `bipode()` tomaba el borde como piso aunque la pata cayera fuera.
  - Arreglo, en el animador (`anim_soldado.js`):
    - `mgApoyo` elige postura por la altura: cuerpo a tierra (< ,52 u), de rodilla (< ,92 u) o de pie.
    - Cada cuadro se mide el pivote del bípode respecto de la cadera (`st.bipOffs`, por postura y suavizado). Con eso, la cadera y la distancia a la pared dejan el pivote a ,86 del largo de pata sobre la cara de arriba, y el pie de la pata a media cara (como mucho ,18 del frente).
    - Cuerpo a tierra: se levanta sobre los codos (`st.tumA`) hasta que el bípode apoya.
    - `bipode()` usa el borde como piso sólo si el pie cae entre `apoyoZ0` y `apoyoZ1` (cara de arriba); si no, el suelo.
    - Las patas se abren y se pliegan con el parámetro `bip`, que se mezcla al entrar y salir del apoyo.
  - PROCSOLD (`geoCob`) pasa `o.esp` (espesor por la línea de mira: salida − entrada del rayo contra la caja) y `o.borde` (distancia lateral a la esquina libre).
  - Números (hoja, unidades del soldado): pivote sobre la cara de arriba ,224 en todas las alturas de rodilla y de pie, igual al objetivo. Pie de la pata sobre la cara: 12 de 12 casos. Parapetos finos (0,23 m) y gruesos (0,93 m) apoyan.
  - Fusil a cubierto bajo: si la boca asoma sobre el borde (medido en el cuadro anterior, `st.bocaY`), se inclina hacia atrás sobre el hombro hasta quedar debajo del borde o detrás de la espalda.
  - `ciego_lado`: con `o.borde`, el cuerpo se corre hasta quedar ,27 adentro de la esquina y el arma sale por fuera.
  - No choca con las MG pesadas: los sirvientes (`mgCrew`, `gunner`, ANIM54) siguen fuera de PROCSOLD (`MONTADO`).
- **Sable de oficial.** Se usa el GLB del repo, no un modelo nuevo.
  - Geometría:
    - `tools/armas/convertir_sable_caballeria.py` separa tres nodos: `sable`, `vaina` y `correas`. Las correas son los Straps y Clips de la fuente, con la misma transformación que la vaina.
    - El paso `3p` separa las correas en el GLB liviano. Cada triángulo va a la pieza de la fuente más cercana; quedan 658 triángulos de vaina y 636 de correas, en 150 KB.
  - `armas_3p.js` expone `ARMAS3P.sablePartes` (sable, vaina y correas en metros).
  - `src/armas/sable_caballeria.js`:
    - Lee `correas` aparte, así que la vaina ya no se pisa con la malla de las correas.
    - La vaina de los NPC viejos lleva las correas.
    - La primera persona sigue usando sólo `sable`.
  - `ANIMSOLD.sable(sold, {tinte, tinteC})` cuelga la vaina del cinturón, a la izquierda:
    - El extremo del tiro (vértice de las correas más alejado) queda en el enganche del cinturón (`FROG`).
    - La vaina cae hacia atrás (35°) siguiendo la cadera y la pierna.
    - Si pasa a menos de ,1 del muslo, se corre afuera.
    - La contera nunca entra al piso: de rodilla o cuerpo a tierra se acuesta.
    - Escala real: el GLB mide 1,02 m y queda en 0,995 m (hoja de unos 0,84 m), con la regla de 1 m en la hoja.
    - Tinte del cuero del oficial en la vaina y las correas, sin tocar la geometría.
    - La funda de la pistola sigue a la derecha.
  - Estados:
    - `sable_desenvainar` y `sable_envainar`: la hoja sale y entra por el eje de la misma vaina (puño y eje medidos con `A.medirVaina`).
    - `sable_guardia`, `sable_alzado`, `sable_senalar` y `sable_ordenar` (lo alza para ordenar el asalto).
    - `sable_tajo`, `sable_estocada` y `sable_parada`.
    - Marchas: `sable_carga` (corre con el sable alzado) y `sable_avance`.
    - Parámetro nuevo `sb`: con `sb` = 1, el marco del arma es el del sable (perfil `PF.sable`).
    - Si la muñeca no llega, el sable sigue a la mano real (`st.wR`), no al objetivo.
  - IA (PROCSOLD `elegirS`):
    - Con un blanco a menos de 4,5 m, o en asalto (`cqb.chgT`, `a33.s === 'ASSAULT'`), enfunda la pistola y desenvaina.
    - Al empezar el asalto alza el sable y arenga una vez.
    - Cerca del blanco (< 2,3 m) tira tajo, estocada o parada.
    - Después de 6 s sin necesidad envaina y vuelve la pistola.
  - Números (hoja): muslo-vaina ≥ 0,125 en todos los estados (0,18–0,19 de pie).
  - En el juego, con el asalto forzado: 3 de 3 oficiales con sable en 17 y en bf, `sable_carga` con el sable en la mano. MRAE: 0 NaN, 0 correcciones.
- **Armas por facción (17 y Battlefield; las otras facciones no se convirtieron todavía).**

| Facción | Arma (nombre en el juego) | Modelo 3p | Tipo ANIMSOLD | Empuñe | Miras | Largo real | Recarga | Cobertura |
|---|---|---|---|---|---|---|---|---|
| Volskaya / Veyrn | Fusil M11 · Veyrn V98 (`mosin`, `rifle`, mkRifle) | veyrn_v98 (G_rifle) | fusil | sí (PF.fusil) | sí | 1,25 m | cerrojo + peine | sí |
| Volskaya / Veyrn | Subfusil Sorvin M21 · Sturm V22K (`stv`, `smg`) | veyrn_sturm_v22k (G_stv) | smg | sí (PF.smg) | sí | 0,90 m | cargador | sí |
| Volskaya / Veyrn | Ametralladora ligera (`bar`, `lmg`) | veyrn_vmg19 (G_bar) | mg | sí (PF.mg) | sí | 1,21 m | cargador; bípode apoyado | sí, apoyada |
| Volskaya / Veyrn | Revólver Karsk M95 · Pistola V-08 · Lugy (oficiales) | eisenmark_c10_22 (`c96`) | pistola | sí (PF.pistola) | sí (`bw`) | 0,29 m | peine C96 | sí |
| Oficiales | Sable de caballería | sable_caballeria (3 nodos) | sable (con pistola) | sí (PF.sable) | no aplica | 0,995 m | no aplica | se envaina |
| Battlefield (clase AT) | Fusil AT-18 | VMG19 ×1,3 a lo largo | mg | sí: el perfil se estira con `gky` y `escArma` conserva el ×1,3 | sí | 1,57 m | cargador | sí |
| Campaña (otras) | Carabina (`carb`) | veyrn_v98 k 1,3 | fusil | sí | sí | 1,09 m (perfil del fusil) | cerrojo + peine | sí |
| Volskaya / Veyrn | MG 08 Maxim (pesada, trípode) | weapon_mg08_maxim | fuera de ANIMSOLD (servidores ANIM54) | — | — | — | cinta | — |

  - El AT-18 sólo lo lleva el jugador en Battlefield: ningún bot usa esa clase. El perfil queda listo por si aparece.
- **Verificación.** `node --check` de todo lo tocado; build; regresión 17, bf, 1, 2, 11, 21, 22 y bs. Hojas en `entregas/soldado_proc/` (`anim_t7_bipode.png`, `anim_t7_sable.png`, `anim_t7_armas.png`) y capturas en el juego (`t7_juego_17.png`, `t7_juego_bf.png`).
- **Puntos flojos.**
  - Al terminar de sacar la hoja (t ≈ ,8) la muñeca no llega por 0,19 m; el sable sigue a la mano y la punta se aparta unos cm del eje justo al salir.
  - La vaina no pivota sobre los tiros al desenvainar: queda quieta.
  - Cuando PROCSOLD suelta a un oficial (acción ajena), la vaina queda donde estaba respecto de la cadera.
  - `asomar_lado` todavía no usa `o.borde`.
  - Con los rayos (sin caja) no hay espesor: se asume 0,45 m.
  - La carabina usa el mismo V98 en la hoja.

### Tanda 8 · sable y vaina, vibración, tocados viejos de mkSoldier y dotación del Flak 88 móvil (2026-12-20)
- **Sable y vaina** (`recursos/personajes/anim_soldado.js`).
  - Hallazgo: en t7 la muñeca no llegaba a la empuñadura al final del desenvaine (0,19 m), la hoja no salía por el eje de la vaina y la vaina quedaba rígida.
  - Arreglo: dos canales nuevos en la pose, `sw` (peso del sable sobre el eje vivo de la vaina) y `sx` (largo extraído). Mientras `sw` vale 1 el sable se coloca en `vainaO − vainaDir·sx` con la orientación de la vaina, y la mano lo sigue. `sableColocar` corrige la muñeca sólo con `sw < ,5`.
  - La vaina es un péndulo amortiguado (ω0 4,7, ζ ,35) colgado del gancho (`FROG`), excitado por la aceleración del gancho en el mundo. Al desenvainar se tira hacia el hombro derecho (`st.sbPull`). Se conservan la distancia al muslo y el tope en el suelo.
  - `A.soltar` devuelve la vaina a su colgado de reposo (`st.vainaR`, calculado en `A.sable`) y reinicia el péndulo. Así queda en la cadera cuando PROCSOLD suelta al oficial.
  - Números:

    | Medida | Antes | Ahora |
    |---|---|---|
    | Error de la muñeca al final del desenvaine | 0,19 | 0,05 |
    | Error con la punta en la boca al envainar | — | 0,082 |
    | Distancia al muslo | — | ≥ 0,18 |
    | Ángulo de la vaina en reposo | — | −34° |
    | Ángulo al arrancar a trotar | — | −48° (asienta en ~0,8 s) |
    | Ángulo al frenar | — | −14° (vuelve en ~1 s) |
    | Ángulo con el tirón del desenvaine | — | −24° |

  - Disparo natural del sable, en bf con 24 contra 24 a 14 m y sin forzar nada: 4 oficiales desenvainaron solos y dieron 6 golpes (tajo 20, estocada 53, parada 35 cuadros); `err` null.
- **Vibración** (`recursos/personajes/procsold.js`).
  - Causa: la IA alternaba estados continuos en menos de 0,3 s y cada salto reiniciaba la mezcla. Además, el LOD de animación saltaba cada 2–3 cuadros a 90–180 m y el cabeceo seguía al blanco sin suavizar.
  - Arreglos:
    - Antirrebote `Z.rebote` de 0,3 s sólo entre estados continuos (tabla `CONT`); los clips y las muertes pasan sin demora.
    - `Z.lodLejos` a 200 m: cada cuadro por debajo, cada 2 por encima.
    - Cabeceo suavizado.
    - Contadores `cambios`, `rebotes` y `escalas` en `informe()`.
  - Números en bf (choque de 24 soldados, 8,6 s):

    | Medida | Antes | Ahora |
    |---|---|---|
    | Cambios de estado por soldado y segundo | 2,74 | 0,50 (−82 %) |
    | Rebotes evitados | — | 345 |
    | Ping-pong de `escArma` (escalas por cuadro) | 0 | 0 |
    | msCuadro | 3,1–3,5 | 3,1–3,5 |

  - Descartados: pies anclados, `escArma` y la piel FPSC.
- **Tocados viejos de mkSoldier** (`recursos/personajes/soldado_proc.js`).
  - `SP.VIEJOS` reutiliza las geometrías del repo (`hgHelmV32`, `hgHelmE32`, `hgSide32`, `hgPeak32`, `hgPapakha32`, `hgCrew32`, `hgSoft32`, `hgM22`, `hgSquare38`) horneadas con `pqL32`. Se reubican de la cabeza vieja (centro y ,175, r ,2) a la procedural (y ,135, r ,088), con ajuste fino por tipo (`VJ_AJ`).
  - `SP.VIEJOS_FAC` los asigna por facción y receta. La probabilidad `SP.PVIEJO` va de ,3 a ,5 y la elección usa la semilla, así que entra en el anti-clones.
  - Con tocado viejo se apagan la gorra GLB y la funda, y la venda pasa al brazo. Todo tiene guardas `typeof`: si falta la función, vuelve al tocado GLB.
- **Dotación del Flak 88 móvil** (`recursos/vehiculos/flak88_movil.js`, sección de dotación; la plancha es del agente de vehículos).
  - Puestos:
    - Comandante con prismáticos y señal durante `m.tele`.
    - Dos apuntadores con manivelas que giran con la torre.
    - Cargador que recibe, gira a la culata y empuja a la recámara.
    - Dos municioneros: se agachan al cajón, llevan el proyectil real en la mano y lo pasan.
  - En cada disparo, vaina expulsada que rebota en la plancha (hasta 4) y la dotación se tapa los oídos.
  - Los que caminan quedan limitados al polígono de la plancha (`DIM`).
  - Cada tripulante tiene su caja en HIT9 (r ,34, 1,9 de alto), antes que la del vehículo, con 100 de vida y caída al morir.
  - Relevo: un municionero pasa a cargador. Con menos dotación sube la recarga (×1,8 / ×2,5) y baja el giro (×,7 / ×,35). Sin nadie que cargue, `v.fire = false`.
  - Prueba en bf:
    - 6 tripulantes con 6 cajas.
    - Dos balas reales mataron al cargador y lo relevó municion2.
    - Muertos todos, `fire` quedó en false.
    - Con la torre a +80° los tripulantes siguen sobre la plancha.
    - Sin errores.
- **Verificación.**
  - `node --check` de los 4 archivos, build y regresión 17, bf, 1 y 2 en OK.
  - Hojas en `entregas/soldado_proc/`: `anim_t8_sable.png`, `anim_t8_cascos.png`, `anim_t8_flak.png` (capturas en el juego, bf) y `t8_vibracion.txt`.
- **Puntos flojos.**
  - El temblor milimétrico por cuadro no se pudo medir: el navegador sin pantalla corre a 2–6 fps.
  - El giro de la raíz lo da la IA y no se tocó.
  - La caída de la dotación es una animación, no un ragdoll.
  - A la dotación sólo la dañan las balas que pasan por HIT9 (las del jugador); las explosiones no.
  - El péndulo de la vaina es aproximado: un solo eje y sin choque con la pierna en movimiento.
  - Los tocados viejos no tienen LOD propio.

### Tanda 9 · idle sin manos cruzadas, cápsulas del cuerpo, armas 3P por bando y pendientes de la tanda 8 (2026-12-21)
- **Idle de todas las armas** (`recursos/personajes/anim_soldado.js`).
  - Hallazgo: en el idle la izquierda cruzaba la línea media. Con el subfusil quedaba en x −0,11 y con la ametralladora en x −0,12, ambos del lado derecho. El fusil iba cruzado delante del pecho.
  - Arreglo: dos maneras por arma, elegidas por la semilla (`idleBase`, `IDLE_V`, en espacio del soldado):
    - Fusil y carabina: «descanso» (culata en el piso junto al pie derecho) o «en la mano».
    - Subfusil: «colgado» o «listo bajo».
    - Ametralladora y AT-18: «descanso» o «lista baja».
  - En esas maneras los gestos (tics) los hace la izquierda, en espejo, porque la derecha no suelta el arma. `A.idleViejo = true` vuelve al idle anterior.
  - Números: la izquierda queda en x +0,23…+0,29 si va libre y en −0,01…+0,01 si está en el guardamanos. Ya no cruza.
- **Cápsulas del cuerpo** (`cuerpo`, `penEsf`, `empujeSuave`, `colArma`).
  - El torso, la cadera y los muslos son cápsulas.
  - El arma se muestrea en 9 puntos de su eje y su marco se empuja afuera antes del IK. Con el arma al hombro no cuentan las muestras de la culata.
  - La mano libre se empuja con un contacto suave C1, sumado sobre todas las cápsulas.
  - Medidas: `st.pen0a`/`st.pena` (arma, en bruto y corregida) y `st.pen0m`/`st.penm` (manos). `A.colision = false` lo apaga.
  - Números:
    - Arma en idle: hasta 1,4 cm en bruto, 0 corregida.
    - Cobertura baja: 9,7–14,5 cm en bruto (el arma atravesaba los muslos al estar sentado).
- **Armas 3P por bando** (`recursos/armas/armas_3p.js`, `procsold.js`).
  - Volskaya lleva la Sten Mk5 y la Type 99, de los GLB de `assets/models/gai`. Se cargan al pedirlas (`ARMAS3P.extra`) y se llevan a las unidades de la clave de referencia (G_stv / mg), con la empuñadura en el origen y su largo real.
  - Veyrn sigue con la V22K y la VMG19.
  - `procsold.bandoK`/`armaBando`: el arma del nivel queda apagada (sus mallas opacas) y su marco copia el del arma nueva, así el fogonazo sale donde corresponde. Si el modelo no estaba cargado al vestir, se cambia después con `ANIMSOLD.rearmar`.
  - PROCSOLD reconoce `vgai_smg_lmg_slot` (vgai_3p_sten/type99/suomi), así los ametralladores y tiradores de subfusil de Volskaya ya no se rechazan.
  - Perfiles por mapa (`mapP`, `rmDe`): las poses del tipo se llevan al modelo real.
    - Anclas a lo largo del eje y puntos propios (manija de carga, bípode).
    - El cargador gira su eje: lateral izquierdo en la Sten, arriba en la Type 99.
    - La malla se parte por el cargador con caja por eje (`'x+'`, `'z+'`) y caché por geometría.
  - Largos medidos con Box3: Sten 0,762 m, Type 99 1,180 m.
  - En bf (24 contra 24): sten 4, t99 4, sin rechazos ni errores.
  - Dónde estaba «la Type 99 reemplazada por la MG08»: `vGAI/src/smg_lmg_vgai.js` (sección 7, `skinMountedMgVolskaya`) cambia las MG08 montadas de los niveles 17 y 18 por una Type 99 sobre trípode. Ese archivo no es mío y no lo toqué.
- **Ma. 1909 de los zapadores.**
  - PROCSOLD la acepta (`userData.ma1909` → fusil).
  - Tiene perfil propio (`MA09`): empuñadura en (0, ,3, −,06), cerrojo y recámara reubicados.
  - Escala a 1,086 m con `ARMAS3P.escala`.
- **AT-18.** El ×1,3 se hornea en la geometría (`ARMAS3P.estirar`, caché por geometría) y la escala queda pareja. Ya no depende de `psKy` ni de que otro módulo conserve `scale.y`; el fogonazo se corre igual. En bf se hornearon 4.
- **Dotación del Flak 88** (`flak88_movil.js`, sección de dotación).
  - Muerte con física simple:
    - Empujón desde el tirador o la explosión.
    - Vuelo con gravedad.
    - Cae sobre la plancha o, si sale del polígono, al piso.
    - Se vuelca como péndulo invertido y los brazos se aflojan.
  - Daño por explosiones: se engancha `bx12`, la explosión visible de blast17, AT y tanques. El radio es 1 + 2,4·k y el daño 170 en el centro; la boca del propio cañón no cuenta.
  - Conductor sentado en `FLAK88M.DIM.CONDUCTOR`, con los ojos al visor. Está dentro del casco y muere con el vehículo.
  - Prueba en bf:
    - Una explosión real tocó a 3 y mató al municionero. Subió a y 3,59, cayó en la plancha (2,95) y se volcó.
    - Una bala del jugador abatió al comandante.
    - Hubo relevo. `err` 0.
- **Vaina.**
  - El péndulo ya tenía dos ejes.
  - Ahora esquiva el muslo y la canilla de la pierna izquierda con un empuje según la normal de la pierna, y el péndulo pierde velocidad en el choque, así no vuelve a entrar.
- **Tocados viejos.** Tienen LOD propio (`SP.viejoLOD` [45, 240]): a 45 m un casquete de ~80 triángulos con su color medio, a 240 m nada.
- **Vibración.**
  - Medida por cuadro dibujado (`informe().yaw`): la IA alterna el rumbo menos de 1° de un cuadro al otro.
  - Filtro de juego muerto de 2° sólo al dibujar (`yawRaiz`, `yawDevolver`): el rumbo de la IA se devuelve antes de su próximo cuadro. Filtrar `rotation.y` de verdad la hacía pelear contra el filtro.
  - Inversiones visibles: de 5,0 % a 2,7 %.
  - A dt fijo (60 Hz, update a mano): la animación queda bajo 1 mm de segunda diferencia caminando.
  - El pico que había (mano libre de la ametralladora caminando, 8,3 mm con 13 picos) se arregló de raíz: la mano va más afuera y el contacto es suave. Quedó en 1,5 mm sin picos.
- **Verificación.**
  - `node --check` de los 5 archivos, build y regresión 17, bf, 1, 2, 11, 21, 22 y bs en OK.
  - Hojas en `entregas/soldado_proc/`: `anim_t9_idle.png`, `anim_t9_armas_faccion.png`, `anim_t9_flak.png`, `t9_juego_bf.png`, `t9_juego_17.png` y `t9_vibracion.txt`.
- **Puntos flojos.**
  - La Type 99 conserva su bípode plegado del modelo además del procedural cuando se abre.
  - La Sten se toma con la palma hacia arriba en la empuñadura delantera vertical, porque la pose es la del guardamanos.
  - En el 17 no hay tiradores de subfusil ni ametralladores cerca del inicio: la Sten y la Type 99 se vieron en bf.
  - El conductor no se ve desde afuera (queda dentro del casco).
  - La caída de la dotación no es un ragdoll articulado.
  - El filtro de rumbo no toca los saltos grandes de la IA (cambios de blanco).

### Tanda 10 · la Yunta en el soldado procedural y los estados de la doctrina (2026-12-21)
- **Contrato.**
  - Se lee `e.yunta` tal como lo escribe `recursos/doctrina/doctrina_mando.js` (`rol`, `par`, `st` fuego/cinta/canon/busca/espera, `calor`, `juntos`).
  - De la doctrina también se leen `e.dc.est` (estado psicológico), `e.dcMov` y la orden `proteger_heridos`.
  - Sin módulo de doctrina hay una yunta automática: el fusilero más cercano a la derecha del ametrallador (`PROCSOLD.yuntaAuto`, `yuntaDist` 1,7 m).
- **Tirador** (`yt_*` en `anim_soldado.js`).
  - Estados: vigila, alerta, fuego (ráfagas con el retroceso de la tanda 6), cinta y cañón.
  - En cinta: la Type 99 abre el cargador de arriba y la VMG19/BAR pasa el cargador. El cargador del modelo se esconde y se muestra con el canal discreto `lq`/mag.
  - En cañón: el cañón caliente sale con el trapo en la mano izquierda, queda en el suelo humeando como objeto del mundo y entra el de repuesto.
  - Posturas: de pie con el bípode en el parapeto (`apo`, por `mg_apoyo`), de rodilla y tumbado.
  - Si la doctrina no da postura, `dcMov` tendido o arrastre pasa a tumbado. Si no, con cobertura usa el parapeto, agachado va de rodilla y si no, de pie.
- **Cargador** (`yc_*`).
  - Estados: vigila, alimenta, cinta, cañón, agacha (bajo fuego), palmea (toca el hombro del tirador), busca y vuelve (con la caja en la mano izquierda).
  - Sus manos van a puntos del arma del compañero que calcula el tirador cada cuadro: boca de carga, cañón, mano y hombro. El alcance se limita desde el hombro y el torso se inclina.
  - Su fusil queda en el suelo a su izquierda como pose.
- **Vainas.**
  - Un solo `InstancedMesh` global de 160 piezas, 8 por segundo mientras la ametralladora tira, con unos 0,3 s de vuelo.
  - En el juego: 7 vainas en el 17 con la VMG19/BAR.
- **Estados de doctrina.**
  - Movimiento:
    - `paso_cauteloso`: arma alta, paso corto.
    - `descanso`: apoyado, respira y bebe de la cantimplora cada 14 a 20 s si el KIT la tiene.
    - `reorganizacion`: trota mirando atrás.
  - Psicológicos: `exhausto` (manos en las rodillas). Nervioso, asustado y heroico van como capa encima de cualquier estado (`psique`, mezcla de unos 0,7 s).
  - Gestos de mando: adelante, abajo, a mí, alto, silbato y «conmigo».
  - `avisar` (señala y habla) y `proteger_herido` (agachado junto al herido, apuntando hacia afuera).
- **Pendientes de la tanda 9.**
  - El bípode plegado del modelo Type 99 se esconde cuando se abre el procedural (piezas etiquetadas por triángulo, máscara 8).
  - La Sten tiene pose propia de mano izquierda en la empuñadura delantera vertical (`FOREV`): la palma de costado y los dedos cerrados a 0,97.
- **Números** (hojas a dt fijo).
  - Penetración en las cápsulas del cuerpo: 0 en todas las parejas y estados (0,04 crudo en el cañón, corregido).
  - Error de mano del cargador: 0 en la mayoría de los cuadros, hasta 0,08 cuando la boca de carga queda lejos.
  - La mano izquierda del tirador en el cambio de cañón tumbado no llega del todo: de 0,12 a 0,2 de error.
- **En el juego.**
  - bf con Volskaya y Type 99 tumbada: fuego, cinta, palmea y cañón.
  - 17 con Veyrn y VMG19/BAR: fuego con vainas, cinta y cañón.
  - `err` null y `fallo3p` null.
  - El costo de `procsold` tiene un pico de 34 ms en el primer uso, cuando se etiquetan las piezas del arma. Después queda en unos 2 ms.
- **Verificación.**
  - `node --check` de los 2 archivos y build.
  - Regresión 17, 1, 2 y 21 en OK.
  - bf dio OK con `--play 9000`. Con los 4 s por defecto falla `loadGone`: a unos 4 cuadros/s en headless, el `setTimeout` de 550 ms que quita la pantalla de carga no alcanza a correr. Pasa igual con la doctrina apagada.
  - Hojas en `entregas/soldado_proc/`: `anim_t10_yunta.png`, `anim_t10_doctrina.png`, `anim_t10_juego_bf_volskaya.jpg` y `anim_t10_juego_17_veyrn.jpg`.
- **Puntos flojos.**
  - Busca y vuelve se deducen por la distancia entre los dos.
  - Tendido y arrastre sólo cambian la postura de la yunta. Retroceso no tiene clip propio.
  - La doctrina no tiene campo de gesto (sólo `e.gesto`/`e.aviso` si se agregan).
  - La cantimplora de la cadera queda puesta mientras se bebe de la de la mano.
  - La VMG19/BAR hace cambio de cañón aunque históricamente no lo tenía rápido.
  - El fusil del cargador en el suelo es pose, no objeto.
  - La dotación muerta no es un ragdoll.
  - La yunta automática sólo corre sin módulo de doctrina.

## Tanda 11 · Temblor, salto de obstáculos y tres modelos nuevos

**Temblor.** Lo medí con dt fijo de 60 fps, registrando cuadro a cuadro la cadera, la cabeza y las dos manos.
- **Causa raíz.** La supresión entraba a saltos (`o.sup` escalonado) en la postura `suprimir`, que tenía ruido de 6,5 rad/s y un umbral duro de pelvis.
- **Arreglo.**
  - `o.sup` pasa por un filtro paso bajo (`st.supS`, sube a 7/s y baja a 1,8/s).
  - El ruido baja a 1,8 rad/s y la condición de pelvis es suave.
  - Suavicé los condicionales de asustado y heroico.
  - En `brazo()` el borde de la sección de palma se mezcla, y el deslizamiento entra con un fundido.

Sacudida máxima, en mm/cuadro², antes → después:

| Caso | Cadera | Cabeza | Mano izquierda | Mano derecha |
|---|---|---|---|---|
| Trotar con supresión | 42 → 5 | 93 → 9 | 114 → 22 | 92 → 9 |
| Apuntar con supresión | 40 → 5 | 86 → 9 | — | 94 → 10 |
| Agachado con supresión | — | 66 → 8 | 96 → 61 | 101 → 66 |
| Asustado agachado | — | — | 17 → 26 | 19 → 30 |

Las manos de asustado agachado empeoraron un poco (pendiente).
- **Raíz en bf.** `stepTo` ahora suaviza la aceleración (`b.vS`).
- **Movimiento en PROCSOLD.** El umbral de movimiento tiene histéresis (0,55 para arrancar y 0,3 para seguir).

**Salto de obstáculos (PROCSOLD, `obstaculos()`).**
- **Detección.** Rayos cortos contra `obstB`, de 0,3 m hasta el alcance cada 0,15 m.
  - Altura saltable de 0,25 a 1,15 m y profundidad de hasta 2,1 m.
  - El aterrizaje tiene que estar libre.
  - Clips nuevos:

    | Clip | Uso | Duración |
    |---|---|---|
    | `salto_valla` | hasta 0,62 m | 0,8 s |
    | `salto_apoyo` | hasta 1,15 m, con la mano izquierda apoyada en el borde | 1,25 s |
    | `bajar` | caída de más de 0,4 m | 0,6 s |

  - La raíz recorre el arco de verdad (`saltoArco`), sin teletransporte.
- **Integración con la IA.** En bf, `moveBot` cede el control mientras dura el salto. En campaña se usa `e.cqb.psSalto`.
- **Soldado trabado.** Si intenta avanzar 1,5 s con menos del 25 % de progreso, salta o rodea. Lo cuenta `Z.salto`.
- **Números.**
  - bf, 34 s con 28 bots: 1 traba. No hubo saltos espontáneos porque los bots rodean.
  - Nivel 17: de 11 a 9–10 trabas. Casi todas son contra un muro de 1,6 m, fuera de rango.
  - Los saltos puestos a mano en bf funcionan: valla de 0,55 m y apoyo de 0,95 m. Uno de 0,75 m falló una vez.

**Modelos nuevos.** Se convierten con `tools/armas/convertir_t11.py`; los créditos están en `docs/CREDITOS_MODELOS.md`.
- **Bayoneta general.** Reemplaza la malla procedural en 3P. El modelo no trae vaina, así que se usa la procedural y el modelo va como empuñadura enfundada.
- **AT-18.** Usa el T-Gewehr de 1,69 m en 3P y en FP, con perfil propio:
  - cerrojo con ciclo `C_AT_CERR` de 2,75 s;
  - tiro único;
  - bípode procedural, porque el modelo no trae.
- **Portacareta de Veyrn.** Va en la cadera derecha trasera o en la espalda según la receta, con tinte opcional.

**Pendiente.**
- Bayoneta en FPSC y en FP.
- Cerrojo animado del AT-18 en FP; además, el alza se ve grande.
- Manos de asustado agachado.

## Tanda 12 · Escala y empuñe de las armas, primera persona y sirvientes de pieza

### Cómo se midió
- **3P sin juego.** El soldado se arma con cada modelo y se recorren los estados idle, caminar, trotar, apuntar, disparo, recarga y cerrojo (más enfundar en la pistola), con 5 tiempos por clip. Se mide:
  - el largo del arma (caja en su propio marco, en m, a 1,0787 u/m);
  - la distancia firmada de cada palma a la superficie real de la malla, punto a triángulo (negativo es palma metida en el arma);
  - la penetración del arma en la cápsula del torso, antes y después de la colisión de ANIMSOLD.
- **En el juego (17 y Battlefield).** Largo de cada arma visible en la mano de los PROCSOLD, en m de mundo.
- **Primera persona.** Píxeles que cambian al apagar `VM13.on`/`VM32.on` en el mismo cuadro, en 960×540.

### Escala 3P (meta ±10 % del largo real)
| Arma (clave) | Real (m) | Referencia | Medido | Dif. |
|---|---|---|---|---|
| V98 / Gewehr 98 (`rifle`, `G_rifle`) | 1,250 | Gewehr 98 | 1,25 sin juego; 1,25 en el 17 y en bf | 0 % |
| VMG19 / BAR (`mg`, `G_bar`) | 1,214 | BAR M1918 | 1,21 sin juego; **0,89 en bf** (bot de Veyrn, dos corridas) | −26 % en bf |
| V22K (`G_stv`) | 0,832 (LARGO 0,90) | MP 18 | 0,90 sin juego; **0,62 en bf** | −31 % en bf |
| Sten Mk V (`sten`) | 0,762 | Sten Mk V | 0,76 | 0 % |
| Type 99 (`t99`) | 1,181 | Nambu Type 99 | 1,18 sin juego; 1,17 en bf | −1 % |
| AT-18 (`at18`) | 1,69 | T-Gewehr M1918 | 1,69 | 0 % |
| C10/22 (`c96`) | 0,288 | C96 sin culata | 0,29 | 0 % |
| Nambu Type 14 (`n14`) | 0,229 | Type 14 | 0,212–0,213 en bf | −7 % |
| Sable (`sable`) | ~1,00 | sable de caballería | 0,99–1,00 en bf | 0 % |
| Ma. 1909 (procedural) | 1,086 | carabina Ma. 1909 | 1,305 con la bayoneta calada | sin bayoneta no se midió |
| MG 08 (`mg08_v50.js`, `M.bar`) | 1,175 | MG 08 | **1,557** | **+32 %** |
| Bayoneta (tanda 11) | ~0,40 | modelo de origen, hoja de 0,30 | 0,402 al convertirla | — |

Sin medir en el 17 ni en Battlefield:
- Berthier y Gewehr de vGAI en 3P: solo se vieron ocultos.
- Mannlicher: va en los niveles 1–16.
- Suomi: no aparece en esos modos.
- FPSC: el arma no cuelga de `mR`.

Las escalas de `G_bar` y `G_stv` en bf son las esperadas (`gun.scale` = REALSP / (1,2·var·base): 0,460 y 0,408), pero la malla visible mide menos. La causa sigue pendiente.

### Empuñe 3P (cm, máximo por estado; antes → después)
**Hallazgo 1. `secciones()` contaba las piezas ocultas.**
- Contaba las primitivas que armas_3p esconde bajo el GLB en los grupos `wp8`/`mkRifle`.
- Por eso la sección del guardamanos de la V22K medía 25 cm de alto. La palma no se apoyaba: quedaba 5–7 cm debajo del arma.
- Arreglo: se saltean las mallas ocultas.

**Hallazgo 2. El ancla del pistolete estaba en el centro de la empuñadura.**
- Pasaba en `mg`, `G_bar`, `t99`, `at18` y `G_stv`: la palma derecha quedaba 1,5 cm metida en la empuñadura.
- Arreglo: tabla `GX`, que corre la palma a la cara derecha. Pesa por la cercanía al ancla, así que el cerrojo y la recarga no cambian.

**Hallazgo 3. Las armas con mapa no apoyaban la palma.**
- Sten y AT-18 no usaban el apoyo de la palma bajo la sección.
- Arreglo: se hace en las coordenadas de la malla (`SNAP_RM`). La Type 99 queda afuera porque el bípode plegado falsea el borde de abajo.

| Arma · estado | Palma derecha ↔ pistolete | Palma izquierda ↔ superficie |
|---|---|---|
| V98, todos menos cerrojo y recarga | 0,1 → 0,1 | 0,8 → 0,8 (caminar 2,4) |
| VMG19 · trotar, apuntar, disparo | −1,5 → 0,0 / 0,1 | 2,4 / 2,0 → 1,6 / 1,1 |
| V22K · trotar, apuntar | −1,4 → 0,0 | 7,3 / 5,6 → 2,5 / 1,7 |
| Sten · idle | 0,1 | 6,4 → 2,6 |
| Sten · trotar, apuntar | −0,1 | 0,4 |
| Type 99 · apuntar, disparo, recarga | −1,5 → 0,0 | −1,0 / −1,0 / 5,7 (sin cambio) |
| AT-18 · trotar | −1,3 → −0,1 | 3,0 → 2,1 |
| AT-18 · apuntar, disparo | −1,3 → −0,1 | 0,9 / 0,9 (sin cambio) |

- **Con la mano fuera de la empuñadura a propósito.** En el cerrojo y la recarga del V98, y en el cerrojo del AT, la derecha está en la manija o en la bolsa (3,5–4,7 cm del pistolete).
- **Penetración en el torso después de la colisión:** ≤ 0,1 cm en todos los estados. Antes de la colisión llega a 5,8 cm en idle; la corrige `colArma`.
- **Cargador de la Type 99 contra el torso:** 0,7–1,6 cm. Las demás, 0.

**Pendiente:**
- La izquierda de la Type 99 en idle (7 cm) y en recarga (5,7 cm).
- La izquierda de la V22K y la Sten al caminar: se desliza 9,5 cm hasta el cajón, por alcance.
- La AT-18 al apuntar: se desliza 11 cm hacia la culata, pero queda sobre el arma.

### Primera persona (meta ≤ 35 % de pantalla en reposo)
| Arma (bf, clase AT) | Pantalla |
|---|---|
| Berthier | 3,0 % |
| Sten | 3,5 % |
| Nambu | 1,6 % |
| AT-18 | 4,0–5,9 % |
| Gewehr (en el 17) | 8,9 % |

- **AT-18 en FP** (`armas_3p.js` `atFP`):
  - el modelo va 6 cm más adelante y 0,5 cm más abajo (`ARMAS3P.atDz` y `atDy`);
  - **el bloque gris grande cerca del ojo sigue ahí.** Aplastar el tramo del alza del modelo (z −0,36…−0,02, sobre 0,132 m) no lo cambió en la captura, así que no es ese tramo;
  - `ARMAS3P.atAlza` queda en 1 (sin efecto) y la causa sigue pendiente.
- **Antes**, con el método de profundidad, el AT-18 tapaba 9,7 %. El AT de vGAI no tiene brazos (son primitivas).

### API nueva (anim_soldado.js)
- `ANIMSOLD.boca(sold, out)`: boca del arma visible en mundo, o null. Usa `pf.bz` si existe.
- `PF_K3.n14`: perfil propio de la Nambu Type 14 (boca −0,23, `bz` 0,12, alza 0,146), en lugar del de la C96.
- `ANIMSOLD.servir(sold, o)`: pose de sirviente de pieza, con las palmas por IK a puntos de mundo.
  - Entrada `o`: `{ manoD, manoI, normD?, normI?, postura: 'pie'|'agachado'|'arrodillado', mira?, dt, tiro, rol }`.
  - Postura base: idle de pie, o rodilla en tierra (AGACHA) para agachado y arrodillado.
  - Pies trabados y respiración de la base. Entra y sale en 0,25 s cuando se vuelve a `actualizar`.
  - El índice queda estirado salvo con `tiro > 0`.
  - Devuelve `{ st, errD, errI, k }`, con los errores en m.
- `ANIMSOLD.puntosMG(M, outD, outI)`:
  - Type 99 visible: se mide una vez en su malla. Derecha en el pistolete, izquierda sobre el lomo de la culata.
  - Si no hay Type 99: GL/GR de la MG08.
  - Devuelve `{ tipo, nD, nI }`.
- `ANIMSOLD.puntosAT(g, rol, outD, outI)`:
  - Apuntador: volantes de elevación y de dirección. Cargador: recámara.
  - Devuelve `{ tipo, mira, nD, nI }`.
- `ANIMSOLD.puestoMG(M, rol)` y `ANIMSOLD.puestoAT(g, rol)`: raíz recomendada `{ pos, yaw }`.

### Causa del largo raro de `G_bar` y `G_stv` en Battlefield (encontrada al final)
En los bots de Veyrn, vGAI deja **oculto** el GLB `arma3p` del grupo y muestra su propio `vgai_3p_type99` (en `G_bar`) o `vgai_3p_sten` (en `G_stv`), con su `scale3p`. Eso da 0,89 m y 0,62 m:
- es el modelo de la otra facción;
- la Sten queda 18 % más corta que la real.

Lo hace `smg_lmg_vgai.js` y no lo toqué. Hay dos formas de arreglarlo:
- no vestir con Sten/Type 99 a los bots de Veyrn;
- llevar esas mallas a REALSP, como hace armas_3p.

## Primera persona: rig de mano refinado y agarres resueltos contra el GLB

**Rig** (`src/armas/brazos_fp_glb.js`, `refinar`): 30 huesos por brazo. Se suman 6 y se reparten los pesos de la piel:
- `tw1`, `tw2`, `carpo`: el giro del antebrazo se reparte entre codo y muñeca, sin el pliegue de «caramelo».
- `mcI`, `mcM`, `mcP`: metacarpianos; la palma se ahueca alrededor de la empuñadura.

**Agarres** (`src/armas/agarres_fp.js`, generado): posición y giro de cada muñeca, flexión de cada falange y pulgar, para 12 armas. Vale mientras la
mano está en su puesto; en recarga y cerrojo se funde con la animación de siempre. `BRZ.sinAgarre = true` lo apaga para comparar.

**Cómo regenerarlo** cuando cambia un GLB o entra un arma nueva:
1. En la página, con un nivel cargado y en pausa, evaluar `tools/armas/banco_fp.cjs` y después `tools/armas/extraer_agarres.cjs`; guardar `json` como `datos.json`.
2. Arma nueva: agregar su fila en `ARMAS` de `tools/armas/resolver_agarres.cjs` (`gat` punto de la yema, `gm` caja del guardamontes, `th` inclinación de la empuñadura, `izq` apoyo delantero).
3. `THREE_JS=<three r128> SEM=<semilla> node tools/armas/resolver_agarres.cjs datos.json salida.json CLAVE`. Conviene probar 2 o 3 semillas y mirar las fotos: el costo no ve todo.

**Carga de GLB de armas**: si `/api/glb/list` da 404, `resolveUploadUrl` de los módulos vGAI devolvía un mapa vacío y Nambu, Berthier y Steyr quedaban con el modelo de cajas. Corregido.
