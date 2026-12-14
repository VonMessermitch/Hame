# v54 · recursos de animación

Estas poses y animadores quedan disponibles en `window.ANIM54` (alias
`window.REC54`) para reutilizarlos en otros niveles sin copiar código.

## Poses

- `ANIM54.poses.mg.gun` — tirador de MG-15: `watch`, `alert`, `aim`, `fire`, `load`.
- `ANIM54.poses.mg.ld` — servidor: `watch`, `ready`, `feed`, `duck`, `fetch`, `tap`.
- `ANIM54.poses.zh` — marinos de Zheng-Hua: `stand`, `helm`, `lookout`, `gunner`, `deck`, `officer`.
- `ANIM54.poses.flak` — dotación del Flak de la base (v53).

Cada pose es un objeto con las claves `L1 L2 K1 K2 AR AL ARY ALY ER EL BY BX
HX HY CY BZ`. `CY` gira el torso y `BZ` desplaza el cuerpo sobre el eje Z.

## Aplicador

```js
ANIM54.apply(soldado, pose, dt, velocidad);   // velocidad por defecto 7
```

`soldado` es un NPC de `mkSoldier`/`npc29` con `userData` completo. El
aplicador interpola las articulaciones y no toca la malla fusionada.

## Dotación de la MG-15

```js
ANIM54.mgCrew.prep( );        // una vez tras build28: saca a la dotación de npcUpd11
ANIM54.mgCrew.update(m, dt);  // por nido (m de L29.mg) durante el combate
ANIM54.mgCrew.idle(m, dt);    // fuera del combate: vigilancia
```

## Marinos de Zheng-Hua

```js
const n = ANIM54.zhCrew.soldier('helm');            // helm | lookout | gunner | deck | officer
ANIM54.zhCrew.init(barco);                          // crea la marinería del barco
ANIM54.zhCrew.update(barco, dt);                    // anima (llamar desde shipUpd28)
ANIM54.zhCrew.pose(n, dt);
```

`init` solo actúa en barcos con `side==='e'` y elige la dotación según
`k`: `pat`, `des`, `bb`, `lc`. Los modelos se cuelgan del grupo del barco
y compensan la escala del casco.

## Utilería

```js
ANIM54.props.mgNest(m);        // plataforma, cajas, red de camuflaje, farol, nieve
ANIM54.props.brass(m, x, z);   // deja un casquillo servido en el suelo
```
