# Importar modelos de soldados externos (.glb/.gltf)

Módulo: `kd/src/kd_modelos.js` (global `PRAGA_MODELOS`, también `PRAGA_UNIFORME.adaptar`). Sólo depende de THREE r128 y se carga antes de `kd_escuadra.js`.

## Uso

```js
new THREE.GLTFLoader().load('assets/models/soldiers/mi_soldado.glb', function (gltf) {
  var ad = PRAGA_UNIFORME.adaptar(gltf.scene, { altura: 1.8, frente: 'z+' });   // o PRAGA_MODELOS.adaptar
  scene.add(ad.g);
  // cada cuadro: poner la pose con los canales de la escuadra y sincronizar huesos
  ad.pose({ L1: .4, AR: -1.2, WRX: .3 }, .2, {});     // KD.U.applyPose + update()
  // o bien: KD.U.applyPose(ad.g, ad.u, pose, k, st); ad.update();
  ad.adjuntar(fusil, 'mano_der');                      // cuelga el objeto del hueso real
});
```

`adaptar` devuelve `{ g, u, sockets, bones, mapa, escala, altura, reporte, update, pose, adjuntar, dispose }`.
`u` es un rig proxy con los mismos nombres y pivotes que `U.rig` (l1 l2 k1 k2 b ch hd aR aL eR eL mR mL), de modo que `U.applyPose` y todos los canales (L1 L2 K1 K2 AR AL ER EL ARY ALY BY BX BZ HX HY Y RX y las muñecas WRX/WRY/WRZ/WLX/WLY/WLZ) funcionan igual. `update()` convierte la rotación acumulada del proxy a rotaciones de mundo de los huesos reales (`mundo = delta * alineación * reposo`), así que no importa si el modelo está en T-pose o A-pose: en reposo se lo "cuelga" (brazos y piernas hacia abajo) y se anima desde ahí.

## Convención de huesos (reconocida automáticamente)

| Rol del contrato | Mixamo | Rigify (DEF-) | Español |
|---|---|---|---|
| cadera | `mixamorig:Hips` | `spine` / `pelvis` | `cadera` |
| columna (primer hueso = `b`, último = `ch`) | `Spine, Spine1, Spine2` | `spine.001..` | `columna`, `pecho`, `torso` |
| cabeza | `Head` | `head` | `cabeza` |
| muslo (l1/l2) | `Left/RightUpLeg` | `thigh.L/.R` | `muslo_izq/_der` |
| pantorrilla (k1/k2) | `Left/RightLeg` | `shin.L/.R` | `pantorrilla_*`, `rodilla_*` |
| brazo (aR/aL) | `Left/RightArm` | `upper_arm.L/.R` | `brazo_izq/_der` |
| antebrazo (eR/eL) | `Left/RightForeArm` | `forearm.L/.R` | `antebrazo_*` |
| mano (mR/mL) | `Left/RightHand` | `hand.L/.R` | `mano_izq/_der` |

Se ignoran dedos, pies/dedos de pie, twist/IK/tweak y el nodo `Armature`. Prefijos `mixamorig:` / `DEF-` se quitan. Derecha/izquierda: `Left/Right`, `.L/.R`, `_L/_R`, `izq/der`. Si el modelo trae la derecha en +x se intercambian los lados solos (queda en `reporte.avisos`). Si falta algún hueso, ese segmento no se anima y `reporte.faltan` lo dice.

## Contrato de esqueleto (lo que espera la escuadra)

- Frente del soldado = +z; lado derecho del soldado = -x; y arriba; pies en y = 0. Si el modelo mira a -z: `{ frente: 'z-' }` o `{ rotY: grados }`.
- Rig canónico: pivotes `l1 (-.16,.8)`, `l2 (.16,.8)`, rodillas a -.4, `b (0,.8)`, `ch +.15`, `hd +.74`, hombros `(±.46,.58)` sobre `ch`, codos -.36, muñecas -.42. Rotación cero = parado, brazos colgando. Las rotaciones de hombro usan orden `YXZ`, las de muñeca también.
- Sockets (se crean colgados de los huesos reales, con la orientación del proxy): `mano_der`, `mano_izq`, `cabeza`, `espalda`, `cadera_izq`, `cadera_der`, `pecho`. Los uniformes propios usan los mismos nombres (`u.sockets`), así que armas, mochilas y cascos se pueden mover entre rig propio y modelo importado.
- El arma se pega a `sockets.mano_der` (no a `u.mR`, que es el pivote canónico y no la mano real del modelo). La muñeca (`WRX/WRY/WRZ`) mueve el socket y por ende el arma.

## Escala, orientación y límites

- Escala: se mide la caja del modelo y se normaliza a 1.8 m (`opts.altura`). Escala uniforme obligatoria en el árbol de nodos (nada de escalas negativas ni no uniformes en huesos).
- Origen: se recentra en x/z y se apoya en y = 0.
- Polígonos: hasta 12 000 triángulos por soldado en LOD alto; 4 000 recomendado en medio y 1 500 en bajo (hay que exportar LOD aparte; el adaptador no decima). Más de 40 soldados con modelo externo en pantalla no es sostenible.
- Texturas: una sola hoja por soldado, 1024x1024 máx. (512 recomendada), PNG/JPG; sin KTX ni Draco (el HTML único no trae decodificadores).
- Huesos: máx. 64 por malla skinned; rigs Mixamo completos (65 huesos con dedos) funcionan, los dedos sólo siguen a la mano.
- Formato: `.glb` binario (preferido) o `.gltf` con todo embebido.
- Los materiales son del modelo: clonar por soldado si se tiñe (el frenesí tiñó a todos con material compartido).

## Dónde van los archivos y cómo se embeben

- Fuente: `assets/models/soldiers/<nombre>.glb` (hay una prueba sintética `_prueba_mixamo_sintetico.glb`, 2.4 kB, esqueleto Mixamo en T-pose y una caja).
- El HTML único no puede hacer `fetch` de archivos locales (`file://`). Se embebe como base64: `var GLB = 'data:model/gltf-binary;base64,...'` y se carga con `loader.parse(arrayBufferDesdeBase64, '', ok, err)` (`GLTFLoader.parse` acepta un ArrayBuffer). Hay que sumar ~33 % de tamaño por el base64.
- `GLTFLoader` no está dentro del build de los módulos `kd_*`: si el nivel va a usar modelos externos hay que incluirlo en el HTML antes de cargar.

## Probado

- Esqueleto Mixamo sintético en T-pose en centímetros (script de prueba en node): mapeo completo, escala a 1.8 m, brazos colgando en reposo, brazo derecho adelante con `AR = -90°` (mano a z = .54 m), socket `mano_der` pegado a la mano y con la orientación del canal de muñeca, bob de cadera por `BY`.
- Probado por nombre: Mixamo, Rigify y español (`PRAGA_MODELOS.clasificar`).
- **No probado**: carga real con `GLTFLoader` dentro del navegador, mallas skinned reales (el adaptador anima los huesos, el skinning lo hace THREE), Rigify real con huesos de control.

## Soldados de Praga hechos con Tripo

Estado: modelos listos, **todavía sin conectar a `kd_escuadra.js`**.

1. Exportar de Tripo en GLB y descomprimir: `npx gltf-transform dequantize entrada.glb crudo.glb`.
2. `tools/personajes/rig_tpose.py crudo.glb salida.glb`: esqueleto con nombres de Mixamo y pesos. Opciones: `--capote` (Keller), `--color 60,170,150,.42,.82` (verde pizarra de Kryger), `--tapar .2,.5` (parche de manga de Vetr).
3. `tools/personajes/partir_equipo.py crudo.glb praga_equipo.glb mochila:.50 radio:.46 cuerda:.34 pala:.62 cartucheras:.15 morral:.27 cantimplora:.21 lampara:.17`.

Posiciones en el soldado en reposo (metros; pies en y=0, frente +z; giro en y y en z, en grados):

| Soldado | Pieza | Socket | x, y, z | giro y / z |
|---|---|---|---|---|
| Vetr | mochila | espalda | 0, 1.24, -.29 | 180 |
| Vetr | cartucheras (2) | cadera_der / cadera_izq | ∓.09, 1.02, .165 | ∓12 |
| Vetr | morral | cadera_der | -.20, .88, -.08 | -110 |
| Vetr | cantimplora | cadera_izq | .215, .90, -.06 | 100 |
| Kryger | mochila | espalda | 0, 1.24, -.31 | 180 |
| Kryger | pala | espalda | -.26, 1.22, -.29 | 180 / 8 |
| Kryger | cuerda | espalda | .235, 1.20, -.33 | 90 |
| Kryger | lámpara | cadera_der | -.235, .87, .08 | -60 |
| Keller | radio | espalda | 0, 1.26, -.275 | 180 |
| Keller | cuerda (escala .85) | espalda | 0, 1.50, -.285 | 180 / 90 |
| Keller | cartucheras (2) | cadera_der / cadera_izq | ∓.09, 1.03, .175 | ∓12 |
| Keller | cantimplora | cadera_der | -.235, .92, -.04 | -100 |
| Keller | morral | cadera_izq | .225, .90, -.06 | 110 |

Casco `PRAGA_CASCO.make`: escala .425, origen en y 1.625 (Vetr 1.63), z .015–.02, barbuquejo `up` (el `down` cruza la boca en estas cabezas).
