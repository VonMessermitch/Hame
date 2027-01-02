# Caballo criollo

Reemplaza al caballo que se usaba con jinete, suelto, atado y de carga, y a su copia de bloques.

**Base:** «Animated Rigged Horse With Saddle», de Ayan (https://sketchfab.com/3d-models/animated-rigged-horse-with-saddle-b08743c2c4734fb98a4e0a2f5767c318), CC BY 4.0. Modificado: cuerpo esculpido de nuevo, crin, cola, ojos, recado, cabezada, riendas y pintura propios. El esqueleto (65 huesos) y el galope son del autor, con las articulaciones corridas a las proporciones del criollo; el movimiento de la cola al galope es nuevo. Se publica con la misma licencia y el mismo crédito.

Las proporciones y los colores se midieron en una lámina de referencia, de perfil y de frente. La lámina no está en el repositorio y no se usó en ninguna textura: todo el pelo está pintado por código.

| Archivo | Qué es |
|---|---|
| `modelos/caballo_criollo.glb` | El modelo: 38 408 triángulos, 14 mallas, color y relieve de 2048 px |
| `assets/criollo/` | Dos copias livianas, textura de 512 px: `k_caballo` (788 triángulos, entera) y `caballo` (3 492, por partes, con los nodos `g0` a `g13`) |
| `tools/caballo.py` | Lo que las hace, desde `modelos/caballo.glb` |

`modelos/caballo.glb` sigue en su lugar: es la base de este caballo y de la mula.

## Medidas (metros; el archivo mira a −x, suelo en y = 0; en el juego, con los ejes de `k_caballo`, el frente es +z)

| | |
|---|---|
| Alzada a la cruz | 1,44 |
| Lomo, bajo el recado | 1,41 a 1,46 |
| Grupa | 1,47 |
| Ancho del cuerpo | 0,63 en lo más ancho |
| Vientre | 0,76 |
| Asiento del jinete (`REAL_Y` en `src/92b_mulas.js`) | planta a 0,68; 0,13 hacia atrás del centro |

Mallas: `criollo_pelo` (material `Material.001`, el mismo nombre de antes, para que siga andando el tinte), `criollo_cascos`, `criollo_crin` (crin, flequillo y cola), `criollo_ojos`; y el apero, 8 826 triángulos en piezas que se pueden sacar: `recado`, `recado_hierro`, `alforjas`, `rollo` (manta y lona chica de adelante), `pechera`, `cabezada`, `cabezada_aros`, `riendas` (con el cabestro). El caballo de carga queda solo con la cabezada.

`extra_funda` (carabina) y `extra_portasable`, 370 triángulos, están en el archivo pero el juego los saca. Se piden con `extra: 'funda portasable'` en las opciones de `mula()`.

## El apero: qué está documentado y qué no

Fotos: tropas argentinas a caballo en maniobras, hacia 1930 (artillería a caballo), https://marksrussianmilitaryhistory.info/Argentina/ArgentinaHorseGroup/ArgentinaHorseGroup.html . Se miraron; no están en el repositorio ni en las texturas.

**Visto en esas fotos:** alforjas de lona clara detrás de la pierna, con dos bolsillos, tapa redondeada y correíta con hebilla; rollo de manta grueso sobre el arzón trasero, con correas; estribo metálico redondeado con ación de cuero; prenda enrollada en el arzón delantero; pechera fina en el jinete suelto; cabezada sobre bozal, riendas claras dobles y cabestro.

**Reconstruido por inferencia:** el fuste, el asiento y los faldones, que en las fotos tapa el jinete. Se hicieron como una silla militar de tropa de influencia alemana, con las partes que describe https://mp44.nl/equipment/army_saddle.htm para la M25: arzones con refuerzo metálico, dos tablas que siguen atrás del asiento y dejan libre el espinazo, asiento de cuero tensado con canal, faldones con rodillera, almohadillas, argollas y cincha. Que la silla argentina fuera así no está confirmado: no se encontró una descripción del modelo reglamentario. La funda de carabina y el portasable también son inferencia, y por eso están apagados.

**Inventado:** los colores (las fotos son en blanco y negro), el mandil verde oliva con ribete, las medidas exactas, las costuras, la cantidad y el lugar de las hebillas, el desgaste y la tira de la pechera a la cincha. No lleva escudos, marcas ni número de modelo; lo usan igual los jinetes uruguayos.

El tinte del pelaje no toca la lista ni los calzados blancos, y no aclara cabos, hocico ni cascos (`blancos`, en `src/92b_mulas.js`).

## Rehacerlo

    python3 tools/caballo.py              # modelos/caballo_criollo.glb, cerca de un minuto
    python3 tools/caballo.py --liviano    # assets/criollo y entrada k_caballo en assets/originales.json
    python3 build.py

Necesita numpy, scipy, pillow, xatlas y fast-simplification, y usa funciones de `tools/mula.py`. `tools/sketchfab.py originales` vuelve a escribir la entrada `k_caballo` vieja: después hay que correr `--liviano`.

Las proporciones están en los cortes (`TRONCO`, `CUELLO`, `CABEZA`, `MANO`, `PATA`), los músculos en `BULTO` y `SURCO`, los colores en `pelaje`. El apero está en `apero` y sus colores en `TINTA`.

## Límites

- El galope es el del autor. El paso lo escribe `src/92b_mulas.js`.
- Al galope, con la pata trasera bien estirada, la punta de la cola puede cruzarla.
- Las riendas llegan hasta la mano izquierda en la postura montada, pero no siguen a la mano si el jinete la mueve; tampoco los estribos siguen al pie.
- Los jinetes que el guion crea sin `monturaReal` (la columna de Formosa, por ejemplo) usan la copia liviana por partes.
