# Lo que falta y conviene hacer con Tripo

Revisión del 28/12/2026. La plancha 3 (gente de campo) y una plancha de campamento (pava, fogata, fuego, tienda y saco de dormir) ya están hechas y puestas en el juego. Se dibujaron 29 piezas que hoy salen por código y se miró cuáles se ven pobres de cerca.

![Piezas por código, con sus triángulos](tripo_faltantes.jpg)

## Qué pedir, en orden

| # | Pedido | Reemplaza o agrega | Dónde | Créditos |
|---|---|---|---|---|
| 1 | **Hecho.** Plancha «Río y campamento» | canoa (384 triángulos), carpa de tropa (124), carpa sanitaria (772), leña, mesa de telégrafo (680) | Formosa, Andes, Miriñay | 40 |
| 2 | Plancha «Carga de mula» | agrega albardón, cajones, sogas y el cañón de montaña desarmado | El paso de los Andes | 40 |
| 3 | **Hecho.** Plancha «Gente de campo» | agrega paisano, arriero, mujer y canoero | Formosa, Andes, Miriñay | 40 |
| 4 | Hidroavión | biplano de 2.064 triángulos | Montevideo | 40 |
| 5 | Barco varado | casco de 120 triángulos, son cajas | playa de Montevideo | 40 |
| 6 | **Hecho.** Plancha «Zapadores» | agrega pala, pico, escalera de trinchera, periscopio, hacha con tronco, carretel de alambre, pasarela de tablas, cizalla y balde; hoy no hay ninguna herramienta de mano | Formosa, Miriñay, Montevideo | 40 |
| 7 | **Hecho.** Plancha «Rancho de tropa» | agrega cocina de campaña rodante, mesa larga con bancos, bidón de agua con canilla, bolsa de galleta, jarro y plato de lata, damajuana, parrilla y pila de leña | Andes, Formosa, Miriñay | 40 |
| 8 | Plancha «Campo» | agrega tranquera, tramo de alambrado, bebedero, palenque, recado de montar, fardo, tambo de lata, banco y gallinero; hoy los corrales son cajas | Miriñay, Formosa, Mendoza | 40 |

Las 1, 6 y 7 se hicieron el 2/1/2027 y se corrigieron pieza por pieza contra fotos de época (fuentes en cada README) (`recursos/rio_1939`, `zapadores_1939`, `rancho_tropa_1939`; se separan con `tools/tripo_planchas.py` y se ponen con `src/97fc_rio_rancho.js`). La carpa sanitaria se pidió sin cruz roja. Orden aconsejado para lo que falta: 2, 8, 4, 5.

Quedan 4 pedidos: 160. Cada uno son 30 de malla HD v3.5 más 10 de textura 2K, según la tabla de referencia del repo; hay que confirmarlo en Tripo Studio. Con HD v3.1 serían 25 cada uno, 100 en total.

## Lo que no hace falta pedir

- **Tren de Chillán:** usa una locomotora de 776 triángulos y vagones de 260, pero ya hay modelos buenos en el juego (`e_loco`, `e_vagon`). Es solo cambiarlos.
- **Molino y mangrullo:** Tripo suele cerrar los enrejados finos y los escalones. Conviene mejorarlos por código.
- **Ranchos y casa en ruinas:** se entra y chocan las balas. Conviene seguir por código, con mejor textura.
- **Lancha, destructor, acorazado y P-28:** ya tienen detalle suficiente.

## Fichas

Imagen o texto a modelo. Las piezas de una plancha salen de tamaño parecido; la medida real se aplica al separarlas.

### 1. Río y campamento
Medidas: canoa 7 m, carpa de tropa 3,6 m, carpa sanitaria 9 m, leña 2 m, mesa 1,4 m, trípode 1,6 m, red 1,8 m, remos 2,4 m, bidones 0,9 m.

```text
Game asset kit sheet, 9 separate objects in a clean 3 by 3 grid, wide empty gaps, no object touching another, no base plate. Northeast Argentina river outpost, 1939, realistic WW2-era shooter props, medium poly, crisp silhouettes, worn wood, canvas and rusty metal, diffuse texture with soft baked occlusion, neutral light. Row 1: long dugout canoe carved from a single tree trunk, visible adze marks, empty hollow inside, two plank seats; small two-man army pup tent in faded khaki canvas with ropes and wooden pegs, front flap open; large rectangular medical tent in off-white canvas with a plain red cross on the side. Row 2: neat stack of split firewood logs held by two stakes; wooden field telegraph table with brass morse key, paper tape receiver and glass batteries; three wooden poles tied as a cooking tripod with a hanging iron kettle. Row 3: fishing net drying on a wooden rack; two long wooden oars leaning on a short bench; two metal fuel cans and a small wooden barrel. Every object complete on all sides, closed geometry, upright, similar visual size. No text, no logos, no flags, no people.
```

### 2. Carga de mula
Medidas: albardón 0,7 m, tubo 1,3 m, ruedas 0,9 m, cureña 1,2 m, escudo 1 m, cajones 0,6 m, soga 0,4 m, lona 1,1 m, forraje 0,6 m.

```text
Game asset kit sheet, 9 separate objects in a clean 3 by 3 grid, wide empty gaps, no object touching another, no base plate. Mule pack equipment of a South American mountain artillery unit, 1939, realistic WW2-era shooter props, medium poly, crisp silhouettes, worn leather, wood, canvas and dark steel, diffuse texture with soft baked occlusion, neutral light. Row 1: wooden and leather military pack saddle with girth straps, arched underside empty to fit a mule back; short dismounted mountain gun barrel with breech block; pair of small spoked wooden artillery wheels with steel rims, side by side. Row 2: dismounted gun cradle and trail section; folded steel gun shield with rivets; two wooden ammunition chests with rope handles strapped together. Row 3: thick coiled hemp rope; rolled canvas tarpaulin tied with leather straps; burlap fodder sack with a canvas water bucket. Every object complete on all sides, closed geometry, similar visual size. No text, no logos, no flags, no people, no animals.
```

### 3. Gente de campo
Figuras quietas de un solo cuerpo, como las de `DESFILE`. Alto: 1,72 / 1,70 / 1,58 / 1,68 m.

```text
Four separate full body civilian characters standing in a row, wide empty gaps, not touching, no base. Rural northern Argentina and Paraguay, 1939, realistic proportions, medium poly game characters, natural dignified faces, worn everyday clothes, diffuse texture with soft baked shading, neutral light. 1: farm worker about 40, wide brim felt hat, white shirt, neckerchief, loose bombacha trousers, wide cloth sash, rope-soled alpargatas. 2: mountain muleteer about 55, grey moustache, short brown wool poncho, felt hat, leather leg guards, ankle boots. 3: country woman about 35, dark hair in a braid, plain long cotton dress, apron, light shawl over the shoulders. 4: river canoeman about 30, tanned skin, straw hat, open cotton shirt with rolled sleeves, trousers rolled to the knee, barefoot. Arms relaxed slightly away from the body, empty hands, feet apart, facing forward. Closed geometry. No weapons, no text, no flags.
```

### 4. Hidroavión
Envergadura 14 m. La hélice va separada para que gire.

```text
Single seaplane, late 1920s two-seat biplane reconnaissance floatplane, two long floats under the fuselage, fabric covered wings with visible ribs, wing struts and thin rigging wires, radial engine with exposed cylinders, open tandem cockpits with small windscreens, two-blade wooden propeller clearly separated from the engine, worn silver grey paint with oil stains, realistic WW2-era shooter vehicle, medium poly, crisp silhouette, diffuse texture with soft baked occlusion, neutral light. Complete on all sides, closed geometry, level pose, no stand. No text, no numbers, no insignia, no flags, no people.
```

### 5. Barco varado
Eslora 28 m, escorado unos 12 grados; se apoya en la arena al ponerlo.

```text
Single wrecked small coastal steamer stranded on a beach, 1910s riveted steel hull about 28 metres long, heavy rust streaks, broken plates with a large hole on one side showing dark empty hold, collapsed wooden wheelhouse with missing windows, bent funnel, one leaning mast, open cargo hatch, barnacles and dried seaweed along the waterline, realistic WW2-era shooter environment prop, medium poly, strong silhouette, diffuse texture with soft baked occlusion, neutral light. Hull complete on both sides, closed geometry, no sand, no water, no base. No text, no flags, no people.
```
