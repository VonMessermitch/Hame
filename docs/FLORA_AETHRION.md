# Flora de Aethrion — biblioteca reutilizable

Archivos (`recursos/flora/`):

| Archivo | Qué hace |
|---|---|
| `flora_aethrion.js` | Biblioteca (`window.FLORA`): 22 especies procedurales, geometría cacheada, material con viento, plantaciones instanciadas. Solo depende de Three.js r128. |
| `flora_varesk21.js` | Integración en el mapa XXI (Varesk) y en los modos que lo usan: capítulo XXI, Capítulo 21/1, Black Sky y Black Auferstehung. |
| `flora_mapa18.js` | Integración en el mapa 18 (Varn, bosque de Dravik): reemplaza `treeGeo18`, que también usan `trees18` y el catálogo de piezas (`abeto_nevado`, `abedul`, `bosquecillo`). |
| `galeria.html` | Visor para revisar todas las especies y sus fichas (abrir con un servidor local desde la raíz del repo: `/recursos/flora/galeria.html?D=1`). |

Las tres van en la cadena V.GAI (`vGAI/tools/build_vgai.py`) y, por lo tanto, en los HTML de la raíz y en todos los modos de `unificado`. `flora_varesk21.js` se quita en los modos sin mapa XXI (campaña, Koruna y Battlefield). `window.FLORA_OFF = true` antes de construir un mapa vuelve a la vegetación vieja.

## Especies (canon: Veyrn, puerto del norte, fines de octubre, dos soles y dos lunas, Fe del Hacedor)

| id | Nombre | Tipo | Alto | Dónde | Nota de lore |
|---|---|---|---|---|---|
| `tilo` | Tilo de San Bran | árbol | 9 m | plazas, avenidas, ribera | ferias de herreros; copa ocre y alfombra de hojas |
| `sauce` | Sauce de Santa Nerea | árbol | 7,5 m | canal y puerto | cintas de las viudas de pescadores |
| `pino` | Pino de Ogmar | árbol | 13 m | colinas del norte, borde oeste | madera para apuntalar galerías |
| `fresno` | Fresno ámbar | árbol | 12 m | patios y solares altos | sámaras que brillan con la luna Ámbar |
| `abedul` | Abedul de las Dos Lunas | árbol | 10 m | claros, jardines | medias lunas negras de a pares en la corteza |
| `roble` | Roble negro de Veyrn | árbol | 11 m | colinas, cementerios, cuarteles | árbol de los juramentos |
| `serbal` | Serbal de Corvus | árbol | 6 m | hospitales, cuarteles, ruinas | bayas rojas para el dolor |
| `alerce` | Alerce de Ogmar | árbol | 14 m | laderas altas | oro viejo en octubre; «avisa los derrumbes» |
| `cipres` | Ciprés de Nerea | árbol | 9 m | cementerios, miradores al mar | tumbas vacías de los ahogados |
| `olmo` | Olmo del Hacedor | árbol | 12 m | avenidas, iglesias | copa en forma de cáliz |
| `calcinado` | Árbol calcinado | árbol | 7 m | frentes, escombros | «el centinela» |
| `abeto_nevado` | Abeto de Ogmar con nieve | árbol | 13 m | bosques nevados (mapa 18) | nieve en cada piso |
| `pino_silvestre` | Pino rojo de Dravik | árbol | 13 m | bosque de Dravik (mapa 18) | tronco anaranjado y copa en mesa |
| `espino` | Espino lunar | arbusto | 2 m | setos, cercos | flor violeta nocturna «contra la Fractura» |
| `retama` | Retama de Alda | arbusto | 1,6 m | taludes, vías | se barre con ella la casa de las parturientas |
| `brezo` | Brezo lunar | mata | 0,5 m | solares, laderas | «guarda la luz» de la Ámbar |
| `cardo` | Cardo de Corvus | mata | 1,2 m | escombros | «crece donde cayó un soldado» |
| `junco` | Junco eirhama | mata | 1,6 m | costa, canal | cestos y techos de los eirhama |
| `helecho` | Helecho de Ogmar | mata | 1,1 m | sotobosque, minas | avisa el gas al marchitarse |
| `hierba` | Hierba de octubre | mata | 0,7 m | en todos lados | pasto amarillo de otoño |
| `tocon` | Tocón | mata | 0,7 m | leñeras, bordes de bosque | leña para 140 días de invierno |

Triángulos por ejemplar (detalle 0/1/2): árboles 50–330 / 70–520 / 100–1200, matas 24–210 / 36–360. Se ven en la galería.

## API

```js
FLORA.SP                         // catálogo: { id: { n, lore, donde, tipo, alto, tronco, fn } }
FLORA.geo(id, variante, D)       // BufferGeometry cacheada (posición, normal facetada, color por vértice); D 0/1/2
FLORA.mat()                      // MeshLambertMaterial compartido con viento en el vertex shader (solo con instancias)
FLORA.malla(id, v, D)            // malla suelta (galería, piezas)
var f = FLORA.bosque({ parcela: 300, D: 1, variantes: 2 });
f.add(id, x, y, z, escala, rotY, tinte);   // tinte 0.8–1.1 multiplica el color
var out = f.build(padre);        // InstancedMesh por especie·variante·parcela → { mallas, cull:[{m,c,r}], n }
f.dispose();
FLORA.rnd(seed)                  // generador determinista
```

Notas de uso:
- **Origen local:** con coordenadas grandes (el mapa XXI vive en x = 240000) se planta con x local y se corre la malla (`mesh.position.x = X21`). Si no, el float32 de las matrices de instancia cuantiza los vértices.
- **Colisión:** la biblioteca no la pone. Cada integración usa `SP[id].tronco` (radio en m) con su sistema (`obstB` en los mapas 21/18).
- **Recorte:** `out.cull` trae una esfera por parcela, lista para un recorte por distancia (en el mapa XXI va a `V.cull`).
- **Especie nueva:** `def(id, ficha, function (rnd, D) { var b = new GB(); …; return b; })` usando `b.add(geo, {col, col2, x, y, z, sx, sy, sz, ry, jit, dark, shade})`, `b.limb(...)` y `crown(...)`.

## Mapa XXI (`flora_varesk21.js`)

1. **Reemplazos:** vGAI encola las palmeras, helechos tropicales, ravenalas, olivos y cipreses de la primera versión del mapa (`FLQ21`, también dentro de los sectores `frame21`). En su lugar planta especies del norte: pinar al norte, pinos y abedules al oeste, tilos en la plaza y un ciprés de Nerea donde estaba el ciprés.
2. **Cerco de tilos** en el borde interior de la Plaza de la Aduana. El centro queda libre para el combate.
3. **Avenidas:** olmos y tilos en la vereda de las calles de 10 m o más, sin tapar cruces ni rutas.
4. **Riberas:** sauces y juncos a lo largo del canal (fuera de los puentes) y de la costa.
5. **Relleno por biomas** en la tierra vacía, con bosquecillos por ruido:
   - norte (z < −455): pino, alerce, abedul, roble, con helecho, hierba y tocones;
   - oeste: pino y abedul, con retama;
   - agua: sauce y junco;
   - escombros: calcinado y cardo;
   - ciudad: tilo, fresno, serbal, abedul y olmo, con espino, retama y brezo.
6. **Horizonte:** un pinar continuo detrás del límite norte.

**Lo que respeta:** obstáculos existentes, edificios (con 1,6 m de margen), puertas (4 m), puntos de control (8 m), calles (ancho/2 + margen), rutas de la IA (4,5 m), canal, costa y la boca del túnel del tren.

**Cifras (detalle 1):** unos 1280 árboles y 1200 matas, 165 dibujos instanciados (unos 60 visibles a la vez) y alrededor de 100 ms de construcción. Con detalle 0 es la mitad o menos.

**Capítulo 21/1:** `c211_flora.js` conserva su reparto, pero sus tilos, sauces, pinos, brezos, cardos y juncos usan ahora la biblioteca (`FLORA21.plant` + `flush`).
