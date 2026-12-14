# Fiordo de los Condenados (nivel 15) — arquitectura y mejoras

Documento de referencia para Claude/IA. Cubre el nivel 15 «El fiordo de los
Condenados» (Kaltfjord, 1922) y las capas aditivas v53 y v54. **Nada de lo
anterior se redefine**: v53 envuelve v52, v54 envuelve v53. Las v39–v42 y
v50–v53 quedan intactas.

## 1. Resumen

- **Nivel 15**: misión naval. El jugador manda la torpedera B-17
  «Wolfszahn» en el fiordo de Kaltfjord. Enemigo: acorazado ZH-01
  «Tianlong» (Zheng-Hua) que bombardea la base. Hay patrulleras,
  destructores, barcazas de desembarco y hidroaviones.
- **Base de código**: `Sombras_sobre_el_Nilo_1909_v39.html` (build de
  `src/build.py`) + capas aditivas v40–v42, v50–v54.
- **Capa v53** (fiordo): colisiones caminables, arquitectura de la base,
  utilería instanciada, servidores del Flak costero.
- **Capa v54** (este documento): nidos de MG-15 con utilería y casquillos,
  dotación propia de la MG-15, marinos de Zheng-Hua en sus barcos, poses
  reutilizables en `window.ANIM54` / `window.REC54`.
- **Recursos de animación**: ver `v54/RECURSOS.md`.

## 2. Cadena de build

```
src/build.py  →  Sombras_sobre_el_Nilo_1909_v39.html   (base: v16..v38)
v40/tools/build_v40.py  →  v40  (cerebro Aethrion)
v41/tools/build_v41.py  →  v41
v42/tools/build_v42.py  →  v42
v50/tools/build_v50.py  →  v50
v51/tools/build_v51.py  →  v51
v52/tools/build_v52.py  →  v52  (nivel XXI, LAB50, campamento)
v53/tools/build_v53.py  →  v53  (fiordo: colisiones, arquitectura, Flak)
v54/tools/build_v54.py  →  v54  (fiordo: MG-15, marinos ZH)
```

Cada build toma el HTML anterior y le inyecta el módulo nuevo antes de
`</body>`, cambiando el título. No modifica los anteriores.

Comando de build v54:

```bash
python3 v54/tools/build_v54.py
rm -f Sombras_sobre_el_Nilo_1909_v54.tmp.html
```

Salida: `Sombras_sobre_el_Nilo_1909_v54.html` (~16,4 MB). Comprobación de
sintaxis: `node --check` sobre el JS inyectado.

## 3. Coordenadas y terreno

- `X15 = 88000` (offset de mundo para el fiordo). Coordenadas **locales**
  se convierten a mundo con `X15 + x`. `WY15 = -1.2` es la superficie del
  agua.
- Ejes locales: `+Z = proa` (norte = −z), `+X = estribor`, `Y arriba`,
  `y=0 = línea de flotación` (barcos).
- Terreno analítico: `land15(x,z)` devuelve altura; `sdw15` distancia
  firmada al agua (negativa dentro del agua); `depth15`. Canales: `MC15`
  (principal), `WC15` (occidental), islotes `IS15`, glaciares `GL15`,
  rampas `LS15 = [-100,-40,70]`.
- Caminable de la base: `deck53(x,z)` (plataforma + muelles/rampas). El
  jugador no camina sobre el agua: `shore53(p)` lo devuelve al último punto
  seguro (`F53.safe`).

## 4. Barcos (v28_ships.js / ship28)

Tipos `k`: `pat` (patrullera ZH), `des` (destructor ZH), `bb`
(acorazado ZH-01 «Tianlong»), `lc` (barcaza de desembarco), `ally`
(Wolfszahn del jugador).

- `ship28(k,side,x,z,hd,o)` crea el modelo, escala realista y guarda el
  estado en `L28.ships` (hp, v, hd, inv, u.userData, etc.).
- Escala realista (v52): destructor `s.sc = 1.7`, acorazado `s.sc = 1.4`.
  El casco se escala con `g.scale.setScalar(sk)` y se multiplican
  `len/beam/draft/top` por `sk`. El jugador y los marinos cuelgan del grupo
  del barco, por eso compensan con `scale 1/sc`.
- `side`: `'e'` enemigo (ZH), `'a'` aliado.
- `shipUpd28(s,dt)` navega, apunta torretas, emite estela/humo. v54
  envuelve esta función para animar la marinería ZH.
- `zhCrewInit54` solo actúa en barcos con `side==='e'` y elige dotación
  según `k`: `pat`, `des`, `bb`, `lc`.

## 5. Base naval Kaltfjord (v28_base / v53)

- `buildBase15()` construye la base (muelles, hangar, arsenal, etc.).
- `ENV15.batts`: baterías costeras (Flak). Cada una tiene `G` (grupo),
  `m88` (cañón), posición.
- `ENV15.lights`, `ENV15.obs`, `ENV15.foot`: luces, obstáculos, zonas
  caminables.
- `ENV15.anch`: puntos de amarre; `moor28()` amarra los barcos.
- v53 añade `emplacement53(bx,bz,b)` por cada batería: explanada,
  parapeto de sacos, cajas de munición, estante de proyectiles, postes de
  enmascarado, reflectores, tablero de cotas. Guarda
  `b.crewY = 1.28` y `b.crewF` (posiciones relativas de la dotación).

## 6. Capa v53 — colisiones, arquitectura, utilería, Flak

Archivo: `v53/src/x_fiordo_v53.js`. Se inyecta sobre v52.

### 6.1 Colisiones (`colFix53`)
- Se quita la grúa de pórtico como bloque macizo (9×5 m) y quedan las
  cuatro patas como obstáculo.
- Pretil del parque de combustible y cañería del muelle (eran decorado).
- Barandas del muelle de acero (el jugador se caía al agua).
- Cajas y bidones del muelle.
- Topes de las rampas de desembarco (40 cm de piedra).
- `ob15(x,z,hw,hd,h)` registra obstáculo en `obstB` y `ENV15.obs`.
- `unob15(o)` lo quita.

### 6.2 Superficie caminable (`deck53` / `shore53`)
- `deck53(x,z)`: plataforma de la base y muelles/rampas.
- `shore53(p)`: si está sobre cubierta o terreno alto, guarda punto
  seguro; si no, vuelve al último seguro. Enganchado sobre `resolve`.

### 6.3 Arquitectura y utilería (`detail53`, `emplacement53`, `signs53`)
- Norays del muelle con cabo enrollado (instanciados).
- Escalas de gato y pasamanos.
- Ancla vieja, cabo y cadenas.
- Carbón, madera, redes, postes de telégrafo con cables.
- Cartel de la base (`signs53` con atlas `TX15.sign`, 16 filas).
- Garita de guardia.
- Bancos de nieve y témpanos varados.
- `free53(x,z,m)`: chequeo de espacio libre para colocar props.

### 6.4 Servidores del Flak (`FLAK53`, `mkCrew53`, `flakCrewUpd53`)
- 4 hombres por batería: jefe (oficial), tirador, 2 cargadores.
- Modelos: `marinero29` / `infante29` (v29).
- Poses: `order`, `aim`, `fire`, `load`, `carry`, `idle`, `scan`, `down`.
- Estados: `idle → order → aim → fire → reload`. Apunta a hidroaviones.
- Enganche: `build28` (crea baterías + dotación), `updT28` (actualiza),
  `resolve` (colisiones).

## 7. Capa v54 — MG-15 y marinos de Zheng-Hua

Archivo: `v54/src/x_fiordo_v54.js`. Se inyecta sobre v53.

### 7.1 Utilería del nido de MG-15 (`mgNest54`)
Por cada nido en `L29.mg` (posiciones `NEST29`):
- Plataforma de tierra apisonada, tabla de asiento, borde de troncos.
- Caja de cinta, caja de repuestos, bidón, cañón de repuesto sobre
  horquillas.
- Red de camuflaje **enrollada** en el piso (sin pérgola, por
  legibilidad).
- Nieve sobre la herradura de sacos.
- Farol de campaña (luz registrada en `ENV15.lights`).
- Teléfono de campaña y cable.
- Huellas y manchas de aceite.
- Casquillos servidos (`brass54`): `InstancedMesh` de 28 cilindros,
  matrices inicializadas con escala 0 (si no, aparecen mal).

### 7.2 Dotación de la MG-15 (`mgCrewPrep54`, `mgCrewUpd54`, `mgIdle54`)
- Tirador y servidor propios, con estados: vigilancia, alerta, puntería,
  ráfagas, cambio de cañón, recarga.
- La dotación sale de `npcUpd11`: `n.g.lv = 0`, `n.lock = true` para que
  su animación propia no pelee con `ACT29`.
- Estados de la MG: `watch → alert → fire/reload`. Recarga con
  `m.belt <= 4` (antes solo con 0; con blanco presente no recargaba).
- `mgIdle54`: fuera del desembarco, pieza vigilando.
- Enganche: `mgUpd29` reasignado a `mgCrewUpd54(m,dt)`.

### 7.3 Marinos de Zheng-Hua (`mkZh54`, `zhCrewInit54`, `zhCrewUpd54`)
- Modelos con `mkSoldier` (v16) y uniforme propio (`mkZh54`).
- Roles: `helm` (timonel), `lookout` (vigía), `gunner` (tirador),
  `deck` (marinería), `officer` (oficial).
- Se cuelgan del grupo del barco y compensan `s.sc`
  (1/1.7 destructor, 1/1.4 acorazado).
- Dotación por barco:
  - `pat`: helm, lookout, gunner, gunner (4)
  - `des`: officer, helm, gunner, deck (4)
  - `bb`: officer×2 (en puente), gunner, deck (4)
  - `lc`: helm, gunner (2)
- Total nivel 15: 16 marinos.
- Los tiradores de AA del destructor y del acorazado se subieron a las
  plataformas de los montajes (destructor gunner `y≈4.0`, acorazado
  gunner `y≈10.5`) en lugar de quedar en la cubierta principal.
- `zhCrewUpd54`: oculta marinos si `s.gone`; deja de animar si la cámara
  está a más de 300 m.

### 7.4 Poses reutilizables (`pose54`)
- Animador propio con campos opcionales
  `L1 L2 K1 K2 AR AL ARY ALY ER EL BY BX HX HY CY BZ`.
- `CY` gira el torso, `BZ` desplaza el cuerpo sobre Z.
- Bug corregido: `pose54` tenía `g=(f,v)=>...` que anulaba todas las
  rotaciones; ahora es `g=v=>(v===undefined?0:v)`.

### 7.5 Enganche (v54)
```js
ship28       envuelto: zhCrewInit54(s) tras crear el barco
shipUpd28   envuelto: zhCrewUpd54(s,dt) si s.crewZh
build28     envuelto: mgProps54(); mgCrewPrep54()
updT28      envuelto: si level===15 y !cine, mgIdle54 por nido (fase
            distinta a desembarco)
resetBase29 envuelto: resetea estado de la MG (st='watch', belt=60, etc.)
mgUpd29     reasignado: mgCrewUpd54(m,dt)
```

## 8. API de recursos (window.ANIM54 / window.REC54)

```js
ANIM54.poses.mg.gun   // tirador MG-15: watch, alert, aim, fire, load
ANIM54.poses.mg.ld    // servidor: watch, ready, feed, duck, fetch, tap
ANIM54.poses.zh       // marinos ZH: stand, helm, lookout, gunner, deck, officer
ANIM54.poses.flak     // dotación Flak (v53)
ANIM54.apply(soldado, pose, dt, velocidad)   // velocidad por defecto 7
ANIM54.mgCrew.prep() / .update(m,dt) / .idle(m,dt)
ANIM54.zhCrew.soldier(role) / .init(barco) / .update(barco,dt) / .pose(n,dt)
ANIM54.props.mgNest(m) / .brass(m,x,z)
```

- `soldado` es un NPC de `mkSoldier`/`npc29` con `userData` completo.
- El aplicador interpola las articulaciones y no toca la malla fusionada.

## 9. Cómo probar el nivel 15

En la consola del navegador (con el HTML v54 cargado):

```js
document.getElementById('lvsel').value='15';
document.getElementById('cp15').value='3';   // punto de control
document.getElementById('go').onclick();
L9.cine = false;
```

Enemigo de prueba:

```js
const e = sp28('mosin', -70, -9, {tag:'land'});
e.alert = 0; e.unaware = false; e.active = true;
```

Comprobaciones de estado (v54):

```js
F54.built === true
L29.mg.length === 2
F54.zh === 16
```

Nidos MG: `NEST29 = [{x:-70,z:19},{x:90,z:19}]`; el arma mira a −z.

## 10. Límites conocidos (no comprobado)

- No se midió FPS ni se probó en Android (solo Chromium con SwiftShader).
- El navegador cloud renderiza por software y el HUD tapa mucho; las
  capturas no muestran bien la pose de rodillas de la MG ni detalles finos
  de los marinos. Las posiciones de pies sobre cubierta se verificaron
  numéricamente para los 4 roles en los 3 tipos de barco, sin flotación
  apreciable ni cruce de casco en espacio local, pero no se confirmó a
  ojo la pose exacta.
- `http://127.0.0.1:3000` puede dar `ERR_BLOCKED_BY_ADMINISTRATOR`; usar
  el hostname `pv-...freebuff.site` de `cloud_show_dev_server`.
- `reload` ahora dispara con `m.belt <= 4` (antes solo con 0).
- Cambios sin commitear al momento de escribir esto: `v53/`, `v54/`,
  `artifacts/`, HTML v53/v54 (estaban untracked).

## 11. Archivos clave

| Archivo | Rol |
|---|---|
| `v54/src/x_fiordo_v54.js` | Capa v54 (MG, marinos ZH, utilería, poses, ANIM54) |
| `v54/tools/build_v54.py` | Build v54 (envuelve v53) |
| `v54/RECURSOS.md` | API de poses y aplicador |
| `v53/src/x_fiordo_v53.js` | Capa v53 (colisiones, arquitectura, Flak) |
| `src/v28.js` | `ship28`, `shipUpd28`, `nav28`, orden del bucle (`updT28 → fx28 → npcUpd11 → shipUpd28`) |
| `src/v28_ships.js` | `mkPatrol15`, `mkDestroyer15`, `mkTianlong15`, `mkLanding15` y `userData` |
| `src/v28_env.js` | `buildFjord15`, terreno, agua, minimapa |
| `src/v28_base.js` | `buildBase15`, base naval |
| `src/v29.js` | `L29.mg`, `nest29`, `mgUpd29` original, `base29`, `resetBase29`, `ACT29`, `marinero29`/`infante29` |
| `src/v21.js` | `npcUpd11` (solo anima `n.lv === level` y a < 90 m) |
| `src/v16.js` | `mkSoldier` (articulaciones `l1 l2 k1 k2 b ch hd aR aL eR eL`) |

## 12. Convenciones para tocar esta capa

- Cambios **aditivos**: envolver, no redefinir. No tocar v39–v42 ni
  v50–v53.
- Tras editar `v54/src/x_fiordo_v54.js`, reconstruir con el comando de la
  sección 2.
- Si se piden ajustes de poses/posiciones: tocar `mgNest54`/`MG54`/
  `ZH54`/`zhCrewInit54` y reconstruir.
- Marinos: compensar siempre `s.sc` (`1/sc`) al colgar del grupo del barco.
- Dotación MG: mantener `lv=0` y `lock=true` para que `npcUpd11` no pise
  la pose.
- Limpiado en esta revisión: campos sin uso removidos (`F54.t`,
  `n.down29`, `n.lv`, `s.crewZh.t`). No reintroducirlos.
