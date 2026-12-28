# Guardiamarina · conscripto de Prefectura

Marinero de la campaña del Miriñay: gorra blanca de plato con dos anclas y cinta con la leyenda «PREFECTURA NAVAL», blusa azul con cuello de tres vivos, pañuelo negro anudado, cinturón y polainas de lona blanca con latón, y botines negros. Escala 1 unidad = 1 metro, origen en los pies, mira hacia +Z.

![Frente, tres cuartos, costado y espalda](lamina.jpg)

## Qué hay

| Archivo | Contenido |
|---|---|
| `guardiamarina.glb` | Modelo suelto: 24.886 triángulos más 1.099 del fusil, 68 huesos con sus pesos, 17 movimientos y las láminas adentro |
| `skin_gmar_1.jpg`, `_2`, `_3` | Color, 2048 px. La misma ropa con tres caras: afeitado, de bigote y curtido |
| `relieve_gmar.jpg` | Relieve (mapa de normales), 2048 px |
| `brillo_gmar.jpg` | Aspereza, 1024 px: claro es mate |
| `lamina.jpg` | Vistas del `.glb` |

Movimientos: `reposo` (la pose en que la malla está pegada a los huesos, brazos abiertos en A), `quieto`, `caminar`, `caminar_relajado`, `agachado`, `correr`, `carga`, `apuntar`, `apuntar_rodilla`, `cuerpo_a_tierra`, `granada`, `golpe_pecho`, `golpe_cabeza`, `muerte_desploma`, `muerte_empuje`, `muerte_boca_abajo` y `muerte_explosion`.

Las caras 2 y 3 vienen como variantes de material (`KHR_materials_variants`). Si el programa no las lee, se cambia la lámina de color por la que se quiera. El fusil es el nodo `arma`: se puede ocultar. La bayoneta no va incluida.

## En el juego

```js
soldado('guardiamarina', x, z, { arma: 'fusil' })
```

La misión tiene que pedir las láminas: agregá `'skins_gmar'` a su lista de `PIDE`. Sin ellas sale el marinero de siempre. En el Miriñay ya lo visten los conscriptos (uniforme `pre`); el oficial (`pre_of`) sigue con el suyo.

De cerca se ve la malla completa con relieve; de lejos, una liviana de unos 5.000 triángulos con la cabeza y las manos incluidas. El código está en `src/43m_guardiamarina.js`.

## Cómo rehacerlo

Desde `operacion-plata/`, con el juego ya armado:

```sh
node tools/forja/saca.cjs CARPETA uru_of s_Soldier3p
python3 tools/guardiamarina.py CARPETA --texto "PREFECTURA NAVAL"
python3 build.py
node tools/exportar_guardiamarina.cjs
```

`CARPETA` es una carpeta de trabajo vacía. `--texto` cambia la leyenda de la cinta. El último paso rehace el `.glb`; las láminas de esta carpeta son copias de las de `modelos/`.

## Autoría y licencia

- Cuerpo de base: Soldier 3 de «Character models from FPS Creator Classic», de **Blush Bunny Girl**, licencia **CC BY 4.0** (https://creativecommons.org/licenses/by/4.0/). Se cambiaron las proporciones, el esqueleto, la ropa entera y las láminas; quedan la cabeza y las manos.
- Fusil (nodo `arma`): versión liviana de [Mannlicher M95 (Infanterie Repetier-Gewehr M.95)](https://sketchfab.com/3d-models/mannlicher-m95-infanterie-repetier-gewehr-m95-a5387036a8e84edf88fdcc96c7c88f61), de **Vasikle**, licencia **CC BY 4.0**, modificada. En el Miriñay el juego les da el Mauser 1891.
- Gorra, blusa, cuello, pañuelo, cinturón, polainas y láminas: propias de Operación Plata.
- Movimientos del `.glb`: solo libres. [100STYLE](https://doi.org/10.1145/3522618) (Mason, Starke y Komura, **CC BY 4.0**, adaptado), Universal Animation Library de Quaternius (CC0) y propios. El juego usa además otros que no se pueden repartir sueltos (`tools/solo_libres.cjs`).
- Al usarlo o repartirlo hay que nombrar a las tres fuentes y avisar que está modificado.
