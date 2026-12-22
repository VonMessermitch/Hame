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

## Personajes de Koruna IV hechos con Tripo

Estado: **conectados** en el nivel 22 por `kd/src/kd_personajes.js` (`KD.PJ`).

- **Escuadra:** el soldado del motor sigue animándose con sus mallas en la capa 31 (invisibles); el GLB copia su esqueleto (`ad.copiar`), el fusil se lleva a las proporciones reales y las dos manos lo buscan con IK (`ad.alcanzar`, `ad.manoHacia`). Si un GLB no carga, queda el soldado procedural.
- **Drunvak:** tipo `drunvak` de `KD.FOE` (`CFG`, `ATK`, `AI.drunvak` en `kd_criaturas.js`). Un tiro de chispa, carga con espada y escudo, recarga lenta; el escudo es una zona de daño que sigue al brazo; una bengala a menos de 13 m lo ciega 5 s. Aparecen con `drunvaks(sector, [[punto, cuántos, distancia]])` en `kd_mision.js`: 5 en los Barrios del Eco y 2 en la Guardia de Piedra.

1. Exportar de Tripo en GLB y descomprimir: `npx gltf-transform dequantize entrada.glb nombre_raw.glb`.
2. Equipo: `tools/personajes/partir_equipo.py crudo.glb salida.glb nombre:alto_m[:giro] ...` separa los objetos.
   - Praga: `mochila:.50 radio:.46 cuerda:.34 pala:.62 cartucheras:.15 morral:.27 cantimplora:.21 lampara:.17`
   - Drunvak: `espada:.72 escudo:.62:plano martillo:.78 bandolera:.42 pistola:.34 casco:.34:-50 farol:.20 farol_chico:.24 cuerno:.24`
3. Personajes: `tools/personajes/armar_koruna.py carpeta_con_crudos [praga_vetr praga_kryger praga_keller drunvak]`. Ahí está la receta de cada uno (color, pelo, alturas de cinturón y cejas, correas, equipo).

En el juego:

```js
var ad = PRAGA_MODELOS.adaptar(gltf.scene, { altura: 1.8 });            // drunvak: 1.55
ad.equipar(equipoGltf.scene, { casco: PRAGA_CASCO.make({ variant: 'vetr', strap: 'up', own: true }) });
```

- `equipar` cuelga cada pieza en su nodo `eq_<pieza>`. El drunvak trae `eq_espada` y `eq_pistola_mano` en la misma mano, más `eq_pistola` en el cinturón: mostrar una u otra según el arma en uso.
- El barbuquejo va horneado en la malla `correas`; por eso el casco se crea con `strap: 'up'`.
- Huesos auxiliares: `X_medio` (hombro, codo, cadera, rodilla) y `ForeArm_twist`. `adaptar().update()` los mueve y hace que la clavícula acompañe el 14 % del giro del brazo (`opts.clavicula`). Los modelos sin esos huesos se comportan igual que antes.
