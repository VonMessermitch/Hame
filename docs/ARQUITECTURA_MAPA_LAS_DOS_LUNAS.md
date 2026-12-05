# Arquitectura del mapa «Las Dos Lunas» (nivel XXI, Varesk)

Fuente: `vGAI/src/varesk_two_moons_vgai.js`. Compilación: `python3 vGAI/tools/build_vgai.py`, luego `v52/tools/build_v52.py`, luego `v51/tools/build_xxi.py`.

## Causas de los defectos vistos
- Z-fighting y puntos: las posiciones x del sector (offset X21 = 240000) se convertían a Float32 con pérdida. Ahora se resta X21 antes de la conversión y el mesh se coloca en X21.
- Tejados y chimeneas flotantes, vigas sobre el tejado: piezas posicionadas sin apoyo en la pendiente. `roofGable21` y `flatRoof21` calculan todo desde el muro.
- Marcos negros planos y balcones flotantes: cajas pegadas a la fachada sin hueco real. Ahora los muros se descomponen alrededor de los huecos (`skin21`).
- Puertas como rectángulos: sin jambas ni dintel. Ahora `door21h`.

## Convenciones
- `kit21(cx,cz,a)` da `K.b/K.cy/K.g/K.ob/K.P`. Caras: n=-z, s=+z, w=-x, e=+x.
- `fc21(K,o,cara)` devuelve un marco de fachada (`.b`, `.pl`, `.cy`, `.P`).
- `skin21(F,lo,hi,h,r,col,mat,ops,ob,ou0)`: muro en cajas alrededor de huecos reales.
- Aberturas: `win21`, `door21h`, `shop21`, `balcony21`, `awning21`, `windowBox21`, `arch21`, `drain21`, `hangingLamp21`.
- Opción `bays` de `hs21`: nichos abiertos en el muro.
- Colisión `obstB {x,z,hw,hd,h,y0,step}`: suelo en F con h=F-0.45, y0=F-0.4; escalera h=techo-0.45, y0=techo-0.8, step:true.
- `G.detail`: `lod21()`; con detail 0 se omiten parteluces, postigos, balaustres, jardineras, cornisas menores.
- Todo pasa por PB/`merge21` (geometría fusionada por sector y material).

## Instanciar
```js
VARESK21.pieces            // ids registrados
VARESK21.inst('v21_casa_vecindad', x, z, ry)   // ry múltiplo de 90°
PIEZAS50.crear('v21_cobertura_sacos', x, z, ry) // devuelve {g,ob,cov,doors,quitar}
```

## Límites
- ry solo múltiplos de 90° en las piezas del nivel.
- Las naves del sector 4 siguen siendo cajas macizas con huecos pintados.
- Presupuesto medido (detail 1): 278 draws, 1,93 M vértices, 975 k triángulos, obstB 1906.

## Datos para Battle Royale (`VARESK21.br`, solo datos)
POIs, loot, spawns, coberturas y límite del mapa. Propuesta: círculo de zona sobre `ZONES21`, loot desde `lootPts21`, spawns desde `spawn_point` en calles libres. No hay lógica de modo implementada.

## Auditoría
`NODE_PATH=/opt/node-tools/node_modules node vGAI/tools/run_audit_mapa21.cjs <html> [out.json] [roads.json]` (usa `vGAI/tools/audit_mapa21.page.js`).

| métrica | antes | después |
|---|---|---|
| componentes flotantes | 1148 | 171 |
| piezas flotantes | 2267 | 263 |
| pares coplanares | 19300 | 3301 |
| solapes edificio-edificio | 28 | 0 |
| rutas eje ocupado / sin paso lateral | 256 / 114 | 154 / 61 |
| puntos de control bloqueados | 2/8 | 1/8 |
| spawns dentro de colisión | 8/65 | 7/65 |

## Pendiente
- Spawns enemigos dentro de sólidos (otro agente): ph2 (70,-262), ph4 (215,-342), (215,-412), (164,-347), ph5 (413,-365), ph6 (501,-276).
- Ruta V.main cruza el terraplén ferroviario.
- Vallas dentro de casas del flanco este (32 solapes, redundantes).
