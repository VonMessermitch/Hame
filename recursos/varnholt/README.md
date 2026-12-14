# recursos/varnholt · modelos reutilizables de Falkenbrück (nivel 18)

Cuatro módulos globales, sin dependencias entre sí, que construyen geometría **fusionable** (cajas alineadas a ejes que
entran en el PB del nivel; cero mallas sueltas) y **colisión igual a lo visible** (cada pieza crea su obstáculo `obstB`).
Se cargan en la base ANTES de `src/v38_env.js` (ver `src/build.py`; `unificado/tools/build_unificado.py` copia
`recursos/varnholt` a la cadena y cambia el hash cuando se tocan).

## Adaptador `ctx`
Todos reciben un objeto `ctx` que traduce a las funciones del nivel (en `v38_env.js` es `VC18`):

| campo | uso |
|---|---|
| `ctx.box(w,h,d,col,x,y,z,mat)` | caja visual (`mat`: `'c'` piedra, `'r'` rugoso) |
| `ctx.ob(x,z,hw,hd,h,y0,step)` | obstáculo; convención del motor: el pie queda a `h+.45` sobre la caja |
| `ctx.D` | nivel de detalle `G.detail` 0..2 (la colisión NO depende de D) |
| `ctx.SN`, `ctx.shade(c,k)`, `ctx.rnd()` | color de nieve, oscurecer, RNG determinista solo-colisión |

Las coordenadas son las locales del mapa (sin `X18`). Las cajas son siempre alineadas a ejes (norte = −z).

## `VarnMuralla.construir(ctx, o)`  · muralla_con_adarve.js
Tramo recto con cuerpo macizo, huecos con dintel, adarve de 2,3 m, parapeto bajo exterior + almenas (paso 3 m),
guardacanto interior con huecos para escaleras, cornisa, contrafuertes y aspilleras pintadas.
`o = {id, a:[x,z], b:[x,z], interior:[nx,nz], h, t=3.2, col, huecos:[{c,w,alt}], accesos:[[u0,u1]]}`
Devuelve `{segmentos:[{a,b}], parapetos:[{x,y,z,f,lado}], huecos}`.

## `VarnTorre.construir(ctx, o)`  · torre.js
Base maciza hasta el adarve + cuerpo de guardia hueco con puertas al adarve, aspilleras reales, techo con pretil y un cajón.
`o = {id, x, z, s, h, hA, col, puertas:[{lado:'n'|'s'|'e'|'w', off, ancho}]}`  (n = −z, s = +z, e = +x, w = −x).
Devuelve `{puertas, adarve:[{a,b}], parapetos}`.

## `VarnEscalera.construir(ctx, o)`  · escalera_muro.js
Escalera maciza de peldaños de .42 m con descansillo, barandilla de cantería del lado abierto.
`o = {id, muro, pie:[x,z], dir:[dx,dz], lado:[mx,mz], alto, ancho=1.6, col}`
Devuelve `{id, muro, pie, cima, n, alto, acceso:{eje,u0,u1}}`: pasá `acceso` a `VarnMuralla` (`accesos`) para abrir el
guardacanto frente al descansillo.

## `VarnCasa.interior(K, ctx, o)`  · casa_interior.js
Amuebla la planta baja de una casa hueca (kit de `house18`: `K.b`, `K.ob`): piso, techo a `h/fl`, tabique con vano,
estufa, mesa, taburetes, cama, alacena, cajones, alfombra, parches de luz de ventana y farol. Zonas libres de 2,4 m
desde cada puerta. `o = {w,d,h,fl,wall,doors:[[lado,off,ancho]],faces,ws,ww,lit}`.

## Contrato para la IA: `VARN18` (se rellena en `buildVarn18`, ver cabecera de `src/v38_env.js`)
`escaleras[{id,pie,cima,muro}]`, `adarve[{a,b}]`, `parapetos[{x,y,z,f,lado}]`, `muros`, `suelo(x,z,y)`.
Subir: llevar al NPC a `pie`, caminar en la dirección `dir` mientras `resolve(p,r,p.y)` (py explícito, también en 0) y
`floorAt()` lo elevan, y seguir por `adarve` hasta un `parapeto`.

## Reglas de diseño
* Sin caras coplanares entre piezas distintas: toda pieza superpuesta sobresale ≥ 2 cm o queda dentro de la otra.
* Colisión y visual coinciden dentro de .15 m (molduras y cornisas son la excepción; no tienen colisión).
* El número de obstáculos es el mismo en los tres niveles de detalle.
