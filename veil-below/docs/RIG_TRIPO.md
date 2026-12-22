# Esqueleto y animación de los personajes con piel

Modelos: `drunvak` (viste también a bharuk y seklag), `praga_kryger` (marek, jan), `praga_vetr` (tobias, otto) y `praga_keller` (casimir).

## Cómo regenerar

    python3 tools/personajes/refinar_rig.py carpeta_original carpeta_salida [carpeta_maestros] [nombres...]

Parte de los GLB ya armados (los crudos no están en el repositorio) y toca sólo huesos, pesos e inversas: geometría, UV y textura quedan igual. Los originales livianos están en git, en el commit `dc7d736`; hay que partir de ellos, no de los ya refinados. Los nombres de los huesos, las anclas `eq_*` y la pose T se conservan. Huesos nuevos: `Faldon_del` y `Faldon_tras` (drunvak y keller) y `Barba` (drunvak).

## Esqueleto, copia liviana (antes → después)

| Medida | drunvak | kryger | vetr | keller |
|---|---|---|---|---|
| Desvío del codo, cm | 1,2 → 0,3 | 0,4 → 0,0 | 0,1 → 0,0 | 0,4 → 0,0 |
| Desvío de la muñeca, cm | 2,0 → 0,1 | 0,3 → 0,2 | 1,0 → 0,9 | 0,4 → 0,2 |
| Desvío del tobillo, cm | 3,6 → 0,3 | 1,4 → 0,0 | 2,1 → 0,3 | 2,6 → 0,4 |
| Desvío de la rodilla, cm | 0,9 = | 0,1 = | 0,8 = | 5,7 = (1) |
| Vértices de tronco con peso de brazo | 0 → 3 | 49 → 0 | 5 → 0 | 3 → 0 |
| Estirón p95 del cinturón, % | 25 → 0 | 52 → 0 | 25 → 0 | 37 → 0 |
| Estirón p95 de correas, % | — | 56 → 28 | 68 → 22 | 83 → 24 |
| Volumen hombro, brazo abajo, % | 131 → 118 | 98 → 94 | **90 → 75** | 102 → 104 |
| Volumen codo a 115°, % | **67 → 62** | 41 → 42 | 68 → 67 | 60 → 58 |
| Volumen cadera a 80°, % | 96 → 110 | 79 → 78 | 84 → 83 | 82 → 79 |
| Aristas estiradas más de 1,6×, ‰ | **11,2 → 16,7** | 17,0 → 8,8 | 9,0 → 7,9 | 16,6 → 16,0 |

En el drunvak, además: hombreras 137 → 5 %, faldones 72 → 0 %, rodilleras 94 → 0 %, barba 96 → 38 %, y `RightHandIndex2`, que no movía ningún vértice, ahora sí. En negrita, lo que empeoró: las placas rígidas del drunvak pasan el estirón a sus bordes, el codo del drunvak pierde algo más de volumen y el hombro de vetr adelgaza con el brazo abajo.

(1) El gabán confunde la medida; por lo mismo, su «volumen de rodilla» (93 → 162 %) no sirve como dato.

## Animación

Todo está en `src/36_tripo.js`, sobre la opción `fino: true` de `PRAGA_MODELOS.adaptar` (`kd/src/kd_modelos.js`). Sin esa opción el adaptador da el mismo resultado que antes. Kirrik, desollado, durmiente y vigía no la usan.

- Marcha por fase con apoyo real: el pie queda fijo en el mundo mientras pisa; la pelvis y la columna se reparten el giro.
- Bharuk lleva el martillo a dos manos también al atacar; marek sólo en guardia y porte (ataca a una mano).
- Los dedos cierran según el grosor del mango. El arma se suelta al morir.
- La cabeza busca al objetivo; barba y faldones tienen resorte.
- El drunvak mostraba espada y pistola en la misma mano: se oculta la pistola.

Patinada del pie apoyado (% de la velocidad) y hundimiento máximo de la bota:

| Caso | Patina | Se hunde, cm |
|---|---|---|
| marek 1,4 m/s | 85 → 2 % | 4,2 → 0,5 |
| marek 2,4 m/s | 83 → 4 % | 7,0 → 0,4 |
| marek 4,1 m/s | 67 → 5 % | 15,7 → 0,7 |
| casimir 1,4 m/s | 85 → 2 % | 4,4 → 0,4 |
| drunvak 1,3 m/s | 90 → 4 % | 3,3 → 0,4 |
| drunvak 3,5 m/s | 77 → 5 % | 10,2 → 0,9 |
| bharuk 1,2 m/s | 85 → 6 % | 4,5 → 0,7 |
| bharuk 2,7 m/s | 85 → 3 % | 10,2 → 0,8 |
| seklag 3,3 m/s | 81 → 4 % | 10,7 → 0,7 |

Hondura máxima dentro del tronco, medida por rayos contra la malla (antes → después, cm):

| Ataque | Brazo | Arma |
|---|---|---|
| drunvak tajo | 4,7 → 2,8 | 0 |
| drunvak escudazo | **2,5 → 4,0** | 0 |
| bharuk maza | 7,2 → 1,9 | 16,5 → 3,7 |
| bharuk empujón | 9,6 → 0 | 0 |
| seklag tajo | 3,9 → 2,1 | 7,7 → 3,7 |
| seklag tiro | 0 | 2,5 → 1,7 |

La cifra anterior de 27 cm para la maza venía de otro medidor, por radio de franja horizontal, que exagera con el torso inclinado. Por eso no se compara con esta tabla.

## Pendiente

- El sacudón vertical máximo de la cadera (cm/cuadro²) subió en 7 de los 9 casos de marcha: los mayores, bharuk a 1,2 m/s (0,30 → 1,82), drunvak a 1,3 m/s (0,31 → 1,26) y seklag a 3,3 m/s (1,32 → 2,26). Bajó en marek a 2,4 y 4,1 m/s. El recorrido total de la cadera, en cambio, bajó en los nueve.
- El arma suelta cae sin chocar con las piernas del caído.
- Koruna IV: los maestros de `assets/models/soldiers/` no se cambiaron y `Aethrion_Koruna_IV.html` no se reconstruyó. Ese html es anterior a los personajes con piel y no los carga; además ya difería de sus fuentes.
