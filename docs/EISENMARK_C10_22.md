# Eisenmark C10/22 · pistola reglamentaria (9,6 × 19 mm)

Estado: **ficha de arma + registro técnico del modelo**. El arma aún NO está integrada en los niveles (eso va en la unificación).
Etiquetas como en `EISENMARK_FACCION.md`: [canon] ya existe, [propuesta] la agrega este documento.

## 1. Encaje con el canon

El canon de Eisenmark tiene dos pistolas: la **C10** (silueta de «escoba», oficiales y escuderos) y la **Lugy 7,65 mm**
(tripulaciones y aviación) [canon, `EISENMARK_FACCION.md` §armas y conflicto 6]. La C10/22 **no las reemplaza ni las renombra**:

- La **C10** sigue siendo la pistola de oficiales y escuderos, en su calibre original (7,63 mm, el de la silueta C96).
- La **C10/22** es la **C10 recamarada en 9,6 × 19 mm en 1922** y adoptada ese año como pistola **reglamentaria general** del
  ejército [propuesta]. Es el arma de a pie de suboficiales, tropa de apoyo y servicios, y de los oficiales que se actualizan.
- La **Lugy 7,65 mm** sigue en tripulaciones y aviación (arma compacta de cabina).

En el juego conviene: oficiales y escuderos de los niveles 1–16 mantienen «C10» (nombre de HUD), y «C10/22» aparece donde la
campaña es de 1922 y en el arma del jugador cuando es de Eisenmark. Mismo modelo para ambas; la diferencia es de nombre y munición.

## 2. Ficha [propuesta]

| Dato | Valor |
|---|---|
| Nombre | **Pistola C10/22** (Selbstladepistole C10, Modell 1922) |
| Fabricante | **Eisenwerk Hallund & Brandt**, Armería Estatal de la Marca, Fábrica de Kor-Draun |
| Adopción | 1922 como reglamentaria general (la C10 original, 7,63 mm, es anterior) |
| Calibre | **9,6 × 19 mm** (vaina recta ligeramente cónica, bala blindada de punta ojival) |
| Funcionamiento | retroceso corto, cerrojo de cierre por bloqueo, acción simple (martillo exterior con anilla) |
| Alimentación | **cargador fijo de 10** delante del guardamonte, cargado **por peine** (clip de 10) desde arriba con el cerrojo abierto |
| Largo / alto | 312 mm / ~165 mm (modelo) |
| Peso | 1,15 kg descargada, 1,30 kg cargada |
| Cañón | 140 mm |
| Velocidad en boca | ~410 m/s |
| Cadencia práctica | 30–40 disparos/min; ~6 disparos/s en ráfaga de pánico (no automática) |
| Alcance efectivo | 50 m (puntería de tirador de pistola), 100 m con la funda-culata del Offizier (opcional) |
| Seguro | palanca izquierda trasera con perilla |
| Marcas | **dragón de hierro** geométrico de Eisenmark en el costado del armazón (hexágono de hierro, cabeza triangular, cresta de tres dientes, ala plegada en dos facetas); un **«9»** grabado en ambas cachas como guiño al calibre; anilla de correa |
| Cachas | madera oscura con estriado |

Reglas de arte: el dragón es el de §12 del doc de facción (sin aves ni runas). El «9» es el guiño al calibre, no una marca de unidad.

### 2.1. Valores de juego sugeridos [propuesta]

Daño 34 (cuerpo), 60 (cabeza); retroceso medio-alto; dispersión base 1,2°; recarga completa 4,5 s (con peine), táctica 3,4 s;
munición de reserva en peines de 10 (el HUD cuenta cargador y peines).

## 3. Modelo y esqueleto

Origen: «C96 pistol» de luka.macurov, CC-BY 4.0 (ver `docs/CREDITOS_MODELOS.md`). Convertido por `tools/armas/convertir_c10_22.py`.

- Escala final: **0,000659 m por unidad del fuente** (largo 312 mm). Ejes del juego: cañón hacia **−Z**, arriba **+Y**, derecha del
  tirador **+X**. Origen en el tornillo de las cachas (donde va la palma).
- 5 947 triángulos, 5 367 vértices, 1 material PBR (basecolor, ORM y normal en JPEG de 1024 px). GLB final: **1,13 MB** (el fuente: 2,8 MB).
- Identificación de piezas (verificada resaltando cada malla): `7` cañón + extensión + guía de peine; `1` armazón + empuñadura + caja del cargador fijo
  (es una sola pieza); `3` cajón; `2` cerrojo (tira superior); `4` y `5` orejas del cerrojo; `9` martillo con anilla (pivota en el pasador `11`);
  `14` gatillo; `12` **palanca del seguro** (izquierda, trasera, con perilla: la hipótesis inicial decía «pieza sin identificar»);
  `13` pestillo lateral derecho (no es el seguro); `10` perno transversal; `6` tornillo de cachas; `8` anilla.
- Nodos nombrados: `cuerpo` (raíz), `canon`, `cerrojo` (desliza +Z 22,5 mm), `martillo`, `gatillo`, `seguro`, `pestillo`, `anilla`, y anclas sin geometría:
  `boca`, `mira_delantera`, `mira_trasera`, `expulsion`, `cargador` (asiento del peine), `recamara`, `cargador_fijo`, `agarre_palma`, `agarre_pulgar`.
  Los extras de cada nodo móvil dicen eje y rango.
- Calibre 9,6: la boca del cañón está ensanchada ~15 % y lleva un disco de ánima (detalle ≥ 3).
- Textos grabados pintados en las texturas siguiendo la UV real (no son geometría).

## 4. Módulo runtime

`src/armas/arma_c10_22.js` (global `ARMA_C10_22`, solo THREE r128 + `vendor/GLTFLoader.r128.js`).

```js
ARMA_C10_22.cargar('assets/models/weapons/eisenmark_c10_22.glb', { detalle: G.detail })   // o cargar() con window.C10_22_B64
  .then(vm => { escenaVista.add(vm.root); vm.on('disparo', () => sonido('c10_disparo')); vm.play('sacar'); });
// cada cuadro:
vm.update(dt, { apuntar: P.aim > 0, velocidad: spd, correr: run, giroYaw: dyaw / dt, giroPitch: dpitch / dt, enSuelo: true });
```

Animaciones (`vm.play(nombre)`): `sacar`, `guardar`, `disparo` / `disparo_ultimo` (cerrojo queda abierto), `clic` (sin munición), `recarga` (peine de 10 desde arriba:
tirar del cerrojo, traer el peine, insertar, empujar los cartuchos con el pulgar, quitar el peine, soltar el cerrojo), `recarga_tactica` (`{faltan:n}`),
`revision` (verificar recámara), `inspeccionar`, `interaccion`, `seguro`. Reposo con respiración, balanceo al caminar/correr, apuntar (alinea las miras con la
cámara, se adelanta y vuelve) y balanceo por giro salen de `update`. `vm.disparar()` hace todo el flujo con munición.
Eventos para sonido: `sacar, guardar, disparo, cerrojo_atras, cerrojo_adelante, cerrojo_trabado, clic, seguro_on, seguro_off, recarga_inicio,
mano_cerrojo, mano_peine, peine_entra, cartucho (x n), peine_sale, recarga_fin, revision, inspeccion, interaccion`. Detalle `vm.setDetalle(0..3)`.

## 5. Cómo se engancharía (sin hacerlo todavía)

- **VM13 (slot pistola)**: en `vmInit13` crear `VM13.P2 = vm` (con `ARMA_C10_22.cargar(...)`, el GLB embebido en base64 en el HTML generado) y añadir `vm.root` a `VM13.scene`;
  `vmCur13()` devuelve `VM13.P2` para `P.cur==='pistol'` y en `vmUpd13` se llama `vm.update(dt, {...})` con los datos de `P`. Disparo: `vm.disparar()` reemplaza la
  secuencia `seq` de la pistola; los eventos reemplazan las llamadas a sonido. Se mantiene `mkVMPistol13` como respaldo cuando el GLB no cargó.
- **mkGun / NPC**: en `mkGun('c96')` (oficiales y escuderos) usar un clon del GLB (`gltf.scene.clone()` con los nodos fijos) escalado ×1 en `u.mR`; no hace falta el rig móvil.
- Pendiente de la unificación: audio (disparo 9,6, cerrojo, peine), HUD de «peines», regenerar los HTML.

## 6. Pendiente / límites conocidos

- Manos con dedos articulados y guante, pero con volúmenes simples (cajas y cilindros); la recarga acerca mucho la mano izquierda a la cámara y el antebrazo izquierdo se oculta.
- La animación de recarga es una coreografía por curvas: las posiciones de las manos sobre el peine y las orejas son aproximadas, conviene afinarlas con el arma en el motor real.
- El peine se modela procedural (10 cartuchos alternados en dos columnas); el cargador fijo no tiene geometría interna: los cartuchos «entran» tapados por el cajón.
- Las texturas se ven oscuras con el renderizado sin gestión de color del motor; se aclaró el albedo y se usa un entorno falso (cubo de lienzos) para los metales.
