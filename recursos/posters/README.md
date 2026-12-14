# Carteles (posters)

Carteles de propaganda reutilizables. La imagen va embebida en `posters_data.js` (JPEG 512×768, ~60 KB) y la
fuente a tamaño completo queda en esta carpeta.

| id | título | facción | archivo |
|---|---|---|---|
| `fuer_die_heimat` | Für die Heimat immer | Eisenmark | `fuer_die_heimat.jpg` (1024×1536) |

## Uso

```js
POSTERS.poner(grupo, 'fuer_die_heimat', x, 1.7, z, ry, 1.3);   // plano de 1,3 m de alto con su proporción
POSTERS.vestir(mallaPlana, 'fuer_die_heimat');                  // cambia la imagen de un plano existente
```

El frente del plano es +Z: hay que girarlo para que mire a la calle (el material es DoubleSide y desde atrás se
lee en espejo).

## En el juego

`build_unificado.py` lo carga (`POSTERS21`) en los modos que usan el mapa 21: Las Dos Lunas, Capítulo 21/1 y
Black Sky / Black Auferstehung. Al construirse Varesk reemplaza uno de cada dos carteles «¡Alistaos!» por
«Für die Heimat immer» y gira 180° los carteles cuyo frente quedaba contra la pared (antes se leían en espejo).

## Agregar un cartel

Sumar una entrada a `window.POSTERS_DATA` en `posters_data.js` con `{ titulo, aspecto, faccion, src }`, donde `src`
es un `data:image/jpeg;base64,...` de 512 px de ancho como máximo (memoria del Moto G84).
