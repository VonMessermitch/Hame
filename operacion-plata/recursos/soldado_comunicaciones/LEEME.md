# Soldado de Comunicaciones · telefonista del Ejército Argentino

Telefonista o tendedor de línea de 1938-39: casco de acero de ala con remaches y barbijo de cuero, guerrera verde oliva de cuatro bolsillos y seis botones, hombreras azules, breeches, polainas de cuero con correas en espiral, botines y guantes. Escala 1 unidad = 1 metro, origen en los pies, mira hacia +Z.

![Frente, tres cuartos, costado y espalda](lamina.jpg)

El diseño sale de la imagen que aportó el dueño del proyecto. Las hombreras azules y la forma del casco se tomaron de ahí: no hay una fuente que confirme que fueran las reglamentarias del arma de Comunicaciones.

## Qué hay

| Archivo | Contenido |
|---|---|
| `soldado_comunicaciones.glb` | Modelo suelto: 31.264 triángulos más 1.099 del fusil, 68 huesos con sus pesos, 17 movimientos y las láminas adentro |
| `skin_com_1.jpg`, `_2`, `_3` | Color, 2048 px. La misma ropa con tres caras |
| `relieve_com.jpg` | Relieve (mapa de normales), 2048 px |
| `brillo_com.jpg` | Aspereza, 1024 px: claro es mate |
| `guia_partes.jpg` | Qué parte de la lámina corresponde a cada prenda |
| `lamina.jpg` | Vistas del `.glb` |
| `en_el_juego.jpg` | En Marquesado: tres de Comunicaciones junto a un infante común |
| `para_editar/cara_*.png` | Las tres caras recortadas y al derecho |

Movimientos: `reposo` (brazos abiertos en A), `quieto`, `caminar`, `caminar_relajado`, `agachado`, `correr`, `carga`, `apuntar`, `apuntar_rodilla`, `cuerpo_a_tierra`, `granada`, `golpe_pecho`, `golpe_cabeza`, `muerte_desploma`, `muerte_empuje`, `muerte_boca_abajo` y `muerte_explosion`.

Las caras 2 y 3 vienen como variantes de material (`KHR_materials_variants`). El fusil es el nodo `arma`: se puede ocultar. El equipo de línea no va en el `.glb`. Al animarlo a mano en otro programa, hay que mover también los huesos auxiliares del hombro y el codo (`hombro_`, `codo_`, `bR`, `bL`, `giro_antebrazo_`); los movimientos incluidos ya los traen.

## En el juego

```js
soldado('arg_com', x, z, { arma: 'fusil' })            // como en la imagen
soldado('arg_com', x, z, { com: 1 })                   // con teléfono en estuche y carretel de cable
comEquipo(e, 1); comEquipo(e, 0);                      // lo pone o lo saca después
```

La misión tiene que pedir las láminas: agregá `'skins_com'` a su lista de `PIDE`. Sin ellas sale el infante de siempre. Aparece en la campaña de los Andes: es el telefonista herido del puesto de comunicaciones, y hay un tendedor de línea sin nombre junto al depósito de Marquesado.

De cerca se ve la malla completa con relieve; de lejos, una liviana de unos 5.000 triángulos. El código está en `src/43n_comunicaciones.js`.

## Editar la cara o la ropa

```sh
python3 tools/soldado_comunicaciones_kit.py CARPETA            # saca láminas y caras al derecho, en PNG
python3 tools/soldado_comunicaciones_kit.py CARPETA --guarda   # pega las caras y deja los JPG en CARPETA/listas/
```

Los JPG listos reemplazan a los de `modelos/`. No cambies el tamaño de las imágenes.

## Cómo rehacerlo

Desde `operacion-plata/`, con el juego ya armado:

```sh
node tools/forja/saca.cjs CARPETA arg s_Soldier14p
python3 tools/soldado_comunicaciones.py CARPETA
python3 build.py
node tools/exportar_soldado_com.cjs
```

El segundo paso vuelve a pintar las láminas de `modelos/` y borra lo que se haya editado a mano; con `--sin-laminas` las deja como están. Las de esta carpeta son copias.

## Autoría y licencia

- Cuerpo de base: Soldier 14 (el infante argentino del juego) de [«Character models from FPS Creator Classic»](https://sketchfab.com/3d-models/character-models-from-fps-creator-classic-9d0fd232775a44ccaff45eee24439701), de **Blush Bunny Girl**, licencia **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/). Modificado: quedan la cabeza, las manos y el esqueleto, con otras proporciones; la guerrera y los breeches parten de su malla.
- Fusil (nodo `arma`): versión liviana de [Mannlicher M95 (Infanterie Repetier-Gewehr M.95)](https://sketchfab.com/3d-models/mannlicher-m95-infanterie-repetier-gewehr-m95-a5387036a8e84edf88fdcc96c7c88f61), de **Vasikle**, licencia **CC BY 4.0**, modificada.
- Casco, cuello, hombreras, bolsillos, polainas, botines, equipo de línea y pintura de la ropa: propios de Operación Plata.
- Movimientos del `.glb`: solo libres. [100STYLE](https://doi.org/10.1145/3522618) (Mason, Starke y Komura, **CC BY 4.0**, adaptado), Universal Animation Library de Quaternius (CC0) y propios. El juego usa además otros que no se pueden repartir sueltos (`tools/solo_libres.cjs`).
- Al usarlo o repartirlo hay que nombrar a las tres fuentes y avisar que está modificado.
