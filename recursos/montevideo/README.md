# Montevideo 1938

Los modelos de Operación Plata como recurso reutilizable: 32 GLB en `assets/models/montevideo/`, con sus animaciones adentro. Frente hacia +Z, en metros. Los edificios y vehículos apoyan en y = 0.

![Vista previa](vista_previa.jpg)

`galeria.html` los muestra todos (hay que abrirla desde un servidor local). `python3 recursos/montevideo/empacar.py salida.html` la arma en un solo archivo que abre sin red.

## Uso

Con three r128, `GLTFLoader` y `montevideo_kit.js`:

```js
const p = await MONTEVIDEO.crear('p28_1');
escena.add(p.g);
p.mover(dt, 4, .3);              // 4 m/s, dirección a .3 rad: ruedas, tren y banda
p.apuntar(yaw, pitch);           // torreta y arma
p.clip('disparo', { una: 1 });   // una vez; sin «una», en bucle
p.quemar();                      // lo oscurece y le vence la torreta
p.paso(dt);                      // una vez por cuadro
```

`mover` gira las ruedas; el avance del modelo lo pone el juego. No conviene usar `mover` junto con el clip `rodar`, ni `apuntar` junto con `torreta`. También abren en cualquier visor de GLB.

## Modelos nuevos

| Archivo | Animaciones |
|---|---|
| `p28_1`, `p28_2`, `p28_3` (Citroën-Kégresse P-28) | rodar, direccion, torreta, disparo, destruido |
| `tranvia`, `tranvia_quemado` | rodar |
| `auto_azul`, `auto_bordo`, `auto_verde` | rodar |
| `bandera_arg`, `bandera_uru` | ondear, izar, arriar |
| `lampara_bodega` | mecer |
| `medalla` | girar |
| `edificio_*` (9), `palacio_estevez`, `cochera_tranvias` | fijos |
| `rambla_tramo`, `calle_tramo`, `muro_ladrillo`, `estatua_ecuestre` | fijos |

## Del inventario, con animación nueva

| Archivo | Malla de origen | Animaciones |
|---|---|---|
| `caballo_animado` | `caballo:bay` | quieto, paso, trote, galope |
| `crossley` | `blindado:E1` | torreta, disparo, direccion |
| `vickers` | `blindado:E2` | torreta, disparo |
| `lancha_desembarco` | `mkLanding15` | abrir_rampa, oleaje |
| `acorazado` | barco de `v28_ships.js` | salva, apuntar |

## Límites

- La banda de goma del P-28 se mueve corriendo la textura, y eso no entra en un GLB. La mueve el kit; en otro visor giran las ruedas y la banda queda quieta.
- En el Crossley y el Vickers las ruedas que no doblan están fundidas al casco: no ruedan.
- Los GLB no traen cajas de colisión. En el juego las pone `Obra` (`operacion-plata/src/20_mundo.js`).
- Las poses de los soldados son código (`operacion-plata/src/40_soldados.js`), no clips.
- La estatua usa un soldado FPSC de Blush Bunny Girl (CC BY 4.0): hay que darle crédito.

## Regenerar

```
python3 operacion-plata/build.py && node operacion-plata/tools/exportar.cjs
```
