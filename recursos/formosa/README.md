# Formosa 1938

Modelos de Operación Formosa como recurso reutilizable. GLB en `assets/models/formosa/`, en metros, frente hacia +Z, apoyados en y = 0, con sus animaciones adentro.

![Vista previa](vista_previa.jpg)

| Archivo | Triángulos | Piezas móviles | Animaciones |
|---|---|---|---|
| `camion_tropa.glb` | 19.880 | `steer_*` (dirección), `w05_*` (ruedas), `toldo` | rodar, direccion |
| `camion_descubierto.glb` | 15.620 | las mismas, sin la lona | rodar, direccion |
| `camion_ambulancia.glb` | 19.884 | las mismas, con cruces | rodar, direccion |
| `vickers_303.glb` | 10.164 | `arma` (gira y eleva), `tripode`, `boca` (punta del cañón) | barrido, elevacion, disparo |
| `canon_campana.glb` | 3.214 | `cuna` (eleva), `tubo` (retrocede), `rueda_i`, `rueda_d`, `boca` | rodar, elevacion, disparo |
| `canon_pesado.glb` | 3.600 | las mismas | rodar, elevacion, disparo |
| `erizo_acero.glb` | 1.074 | — | — |
| `alambre_puas.glb` | 2.412 | — (8,6 m por rollo) | — |

![Cañones, erizo y alambre](vista_campana.jpg)

## Camión

Hecho por código en `operacion-plata/src/51_camion.js` (`hacerCamion()`); reemplaza al que se había horneado del motor de Aethrion. Tiene bancos para ocho (asientos en x ±0,72, z desde −0,40 cada 0,82), estribos, volante a la derecha y compuerta trasera. En el juego, `v.p.toldo.visible = false` lo deja sin lona.

## Vickers

El arma es «Vicker's Machine gun (ww1)» de **Janovich** (https://sketchfab.com/janovich3D), licencia **CC BY 4.0** (http://creativecommons.org/licenses/by/4.0/), de https://sketchfab.com/3d-models/vickers-machine-gun-ww1-fd9943363a5b47128e8a99777d7e70b7.

Modificada: escala real (1,14 m), 26 piezas unidas, de 28.916 a 7.000 triángulos y textura a 512 px con otro tono. El trípode, la cinta, los cajones y la lata de agua se hicieron por código en `operacion-plata/src/47_vickers.js`. El archivo original sin tocar está en `assets/models/weapons/fuente/vickers_ww1_fuente.glb`.

**Quien use el modelo tiene que mostrar el crédito:**

> Ametralladora Vickers: basada en «Vicker's Machine gun (ww1)» de Janovich (Sketchfab), CC BY 4.0, modificada.

## Cañones, erizo y alambre

| Modelo | Original | Autor |
|---|---|---|
| Cañones | [WW1 Artillery](https://sketchfab.com/3d-models/ww1-artillery-4ee955fda8db4a2ea9e6a5fe7beded21) | Lukas Bobor |
| Erizo | [Tank Trap](https://sketchfab.com/3d-models/tank-trap-483a5b9634b541c18180936ef434a522) | Killian_Delias |
| Alambre | [Barbed Wire](https://sketchfab.com/3d-models/barbed-wire-55ecdba178e94003856fb2aad45d7a31) | CliffUnderside |

Los tres son **CC BY 4.0** y están modificados. Los originales sin tocar están en `assets/models/artillery/fuente/` y `assets/models/environment/fuente/`. **Quien los use tiene que mostrar estos créditos:**

> Cañones: basados en «WW1 Artillery» de Lukas Bobor (Sketchfab), CC BY 4.0, modificados.
> Erizo antitanque: basado en «Tank Trap» de Killian_Delias (Sketchfab), CC BY 4.0, modificado.
> Alambre de púas: basado en «Barbed Wire» de CliffUnderside (Sketchfab), CC BY 4.0, modificado.

## Regenerar

```
MESHOPT=ruta/a/meshoptimizer node operacion-plata/tools/ametralladora.cjs
MESHOPT=ruta/a/meshoptimizer node operacion-plata/tools/campana.cjs
python3 operacion-plata/build.py
node operacion-plata/tools/exportar_formosa.cjs
```
