# Catálogo de piezas (v50) — entornos y mapas

Generado por `v50/tools/gen_catalogo_piezas.cjs` a partir de `v50/tools/test_piezas_v50.cjs` (2026-11-30). Código: `v50/src/piezas_v50.js` (se carga antes de `editor_v50.js`).

**112 piezas**, **247 variantes**: 100 extraídas, 12 rehechas (más 10 grupos no extraídos, abajo).

## Uso

```js
const p = PIEZAS50.byId.casa_aldea;                // o PIEZAS50.list.filter(q => q.cat === "casa")
const r = p.crear(x, z, ry, { variante: "piedra gris · interior", escala: 1.2, y: 0 });  // x,z ABSOLUTOS
r.g        // THREE.Group (1 malla por textura, geometría compartida y cacheada por pieza+variante+G.detail)
r.ob       // colisiones agregadas (obstB y obst); r.cov coberturas; r.doors puertas funcionales
r.quitar()  // saca malla, colisiones, coberturas y puertas; idempotente; NV.sig se invalida
```

- `variante`: índice o nombre (`p.params.variante`). `escala`: uniforme, rango sugerido en `p.params.escala`. `y`: elevación.
- Giro: cualquier `ry` (las colisiones se transforman; en ángulos no ortogonales las cajas largas se dividen en tramos para no inflar el AABB). Con múltiplos de 90° la colisión es exacta.
- Piezas **directas** (`directa:true`: `bunker_nilo`, `drahtverhau_eis`): se construyen en su sitio; `g` está en el origen con los nodos en coordenadas de mundo; sin escala y con giro limitado.
- `p.costo = {tris, draws}` y `p.costoD[detail] = {tris, draws, verts, obs}` se rellenan al crear la primera instancia (valores medidos en la tabla de abajo).
- Convención de suelos pisables del juego (la misma que `slab18`/`stairT18`): una caja `{h}` se pisa a `h+0,45`; las piezas de plataforma usan `h = F−0,45`, `y0 = F−0,4` y los peldaños `step:true`.
- Puertas: las variantes «· interior» de las casas tienen pared hueca y puertas funcionales ([E], apertura de la IA, autocierre) integradas a `DOORS_ALL_V50.list`; al quitar la pieza se retiran. Los candidatos de puertas que generan los constructores originales se descartan (no se dejan puertas colgando en el origen).

## Resumen por categoría

| categoría | piezas | variantes |
|---|---:|---:|
| arma | 3 | 3 |
| casa | 25 | 63 |
| fortif | 17 | 37 |
| muralla | 6 | 17 |
| terreno | 8 | 22 |
| tienda | 4 | 13 |
| trinchera | 3 | 11 |
| utileria | 29 | 48 |
| vegetacion | 8 | 20 |
| vehiculo | 9 | 13 |
| **total** | **112** | **247** |

Las categorías `soldado`, `vehiculo` (vehículos del juego), `bandera` y las piezas con función propia (MG 08, trincheras de EIS50.mod.campo, sacos, cajas, caballos y árboles simples) las registra el editor; aquí no se duplican. `vehiculo` incluye solo escenografía (vagones, cascos, restos).

## Tabla

Costo medido con `G.detail` 0 / 1 / 2 (tris y llamadas de dibujo por instancia; rango entre variantes). Vértices y colisiones por variante están en el JSON del test. «Mejorar» = A (alta) / M (media) / B (baja).

| id | nombre | cat. | origen | variantes | tris D0/D1/D2 | draws D0/D1/D2 | vért. D1 | col. | estado | mejorar | notas de calidad |
|---|---|---|---|---:|---|---|---:|---:|---|---|---|
| `muralla_tramo` | Tramo de muralla | muralla | nivel 18 · Falkenbrück · wl18 | 5 | 12–24 / 12–168 / 12–168 | 1–2 / 1–2 / 1–2 | 24–336 | 1–7 | extraída | B | merlones con colisión propia (en el original eran solo visuales). Mejorar: solo recto; faltan variantes con contrafuertes y con troneras. |
| `muralla_portal` | Portón de muralla con torres | muralla | nivel 18 · wlg18 + twr18 | 2 | 300 / 1116–1212 / 1116–1212 | 2 / 2 / 2 | 2232–2424 | 15 | extraída | B | Mejorar: sin hojas de portón (vano libre). |
| `muralla_torre` | Torre de muralla | muralla | nivel 18 · twr18 | 4 | 132 / 420–852 / 420–852 | 2 / 2 / 2 | 840–1704 | 1 | extraída |  |  |
| `muralla_esquina` | Esquina de muralla con torre | muralla | nivel 18 · wl18 + twr18 | 2 | 156 / 828–876 / 828–876 | 2 / 2 / 2 | 1656–1752 | 15 | extraída |  |  |
| `muralla_adarve` | Muralla con adarve y escalera | muralla | nivel 18 · wl18 + stairT18 (rehecha con suelo pisable) | 2 | 132–156 / 132–156 / 132–156 | 2 / 2 / 2 | 264–312 | 10–12 | rehecha | M | suelo del adarve a H (colisión H-0,45, convención slab18); el escalón superior enlaza con el muro. Mejorar: rehecha: verificar con IA (sendToWall22) y añadir rampa para vehículos; sin torre de enlace. |
| `corral_piedra_ruinas` | Corral de piedra en ruinas | muralla | nivel 17 · Llanura de Terek | 2 | 24–48 / 24–48 / 24–48 | 1 / 1 / 1 | 48–96 | 2–4 | extraída |  |  |
| `casa_aldea` | Casa de aldea | casa | nivel 17 · house17 (Puesto de Karsk, orilla norte) | 8 | 344–500 / 668–788 / 716–884 | 2–4 / 2–4 / 2–4 | 1344–1584 | 1–6 | extraída |  | las variantes «interior» tienen pared hueca caminable y puertas funcionales [E].  |
| `casa_plana` | Casa de tejado plano | casa | nivel 17 · house17 flat (observatorio / casillas) | 4 | 216–540 / 372–840 / 372–840 | 2–4 / 2–4 / 2–4 | 744–1680 | 1–6 | extraída |  |  |
| `casa_dos_plantas` | Casa de dos plantas | casa | nivel 18 · hs18/house18 (Falkenbrück) | 6 | 560–864 / 1056–1388 / 1320–1652 | 2–4 / 2–4 / 2–4 | 2112–2784 | 1–6 | extraída | M | el interior solo tiene planta baja caminable; los pisos son fachada. Mejorar: el interior solo abarca la planta baja; faltan forjado y escalera. |
| `granero_nave` | Granero / nave con portón | casa | nivel 17 · house17 (cocherón / granja) | 3 | 512–944 / 944–1736 / 992–1784 | 2–3 / 2–3 / 2–3 | 1896–3480 | 1–5 | extraída |  | la variante cocherón no es caminable (portones abiertos, interior macizo).  |
| `cabana_madera` | Cabaña de madera | casa | nivel 17 · house17 mat r (letrinas / cabañas) | 4 | 200–308 / 380–488 / 428–488 | 2–3 / 2–3 / 2–3 | 768–984 | 1–5 | extraída |  |  |
| `barraca_karsk` | Barraca con interior amueblado | casa | nivel 17 · Puesto de Karsk (barraca y comedor) | 2 | 900–1776 / 1260–2508 / 1260–2820 | 4 / 4 / 4 | 2472–5000 | 8–14 | extraída | B | interior copiado del original (literas, estufa, mesa, armero, taquillas / mesa larga, cocina, radio). Mejorar: interior copiado; sin luz. |
| `observatorio_meteo` | Observatorio meteorológico con cúpula | casa | nivel 17 · Puesto de Karsk | 2 | 416–572 / 572–764 / 572–764 | 2–3 / 2–3 / 2–3 | 947–1331 | 1–5 | extraída |  |  |
| `casa_nilo` | Casa de adobe de Nilo | casa | nivel 1 · bldg (azotea / cúpula / anexo / columnata / torres) | 5 | 1142–1460 / 1142–1460 / 1142–1460 | 8–10 / 8–10 / 8–10 | 1980–2566 | 1–10 | extraída | M | maciza (puerta pintada); la variante «anexo» tiene escalera pisable. Mejorar: 8–10 dibujos por pieza (una textura por tamaño); unificar en un atlas; maciza, sin interior. |
| `mezquita` | Mezquita con minaretes | casa | nivel 1 · mosque | 1 | 2894 / 2894 / 2894 | 10 / 10 / 10 | 4345 | 7 | extraída | M | Mejorar: 10 dibujos y 2 900 tris; unificar texturas; sin interior. |
| `minarete` | Minarete | casa | nivel 1 · minaret | 1 | 420 / 420 / 420 | 3 / 3 / 3 | 670 | 1 | extraída |  |  |
| `choza_adobe` | Choza / cobertizo | casa | nivel 9 · shack | 2 | 24 / 24 / 24 | 2 / 2 / 2 | 48 | 1 | extraída |  |  |
| `edificio_ruinas_calle` | Edificio en ruinas (ciudad bombardeada) | casa | nivel 3 · ruinB | 3 | 588–852 / 648–1116 / 684–1128 | 3–4 / 3–4 / 3–4 | 1296–2232 | 1 | extraída |  | maciza; fachada hacia −x.  |
| `iglesia_campanario` | Iglesia con campanario | casa | nivel 16 · church31 | 1 | 156 / 156 / 156 | 1 / 1 / 1 | 307 | 2 | extraída |  | puerta pintada (doble hoja decorativa).  |
| `ruina_piedra_16` | Ruina de piedra con ventanas | casa | nivel 16 · ruin31 | 2 | 228–252 / 156–204 / 192–204 | 1 / 1 / 1 | 312–408 | 1 | extraída |  |  |
| `casa_tejado_16` | Casa de tejado a dos aguas (Taikin) | casa | nivel 16 · gable16 | 2 | 336–432 / 336–432 / 336–432 | 1 / 1 / 1 | 672–864 | 1 | extraída |  |  |
| `bloque_pisos_16` | Bloque de pisos con ventanas encendidas | casa | nivel 16 · block16 | 2 | 408–672 / 408–672 / 408–672 | 1 / 1 / 1 | 816–1344 | 1 | extraída |  |  |
| `fabrica_chimeneas` | Fábrica con chimeneas | casa | nivel 16 · factory16 | 2 | 380–580 / 380–580 / 380–580 | 1 / 1 / 1 | 680–1000 | 1 | extraída |  |  |
| `edificio_apartamentos` | Edificio de viviendas de 5 plantas (transitable) | casa | nivel 14 · apt14 (escaleras, forjados, vanos reales) | 1 | 3396 / 3972 / 3972 | 2 / 2 / 2 | 7944 | 211 | extraída | M | interior caminable de 5 plantas con escaleras de dos tramos; puerta trasera cerrada (decorativa); puestos de tirador del nivel 14 no incluidos. Mejorar: puerta trasera cerrada (decorativa); los puestos de tirador del nivel 14 no se incluyen. |
| `catedral_ruinas` | Catedral con torres | casa | nivel 14 · cath14 | 1 | 688 / 688 / 688 | 1 / 1 / 1 | 1333 | 25 | extraída | M | Mejorar: extraída tal cual: el interior del nivel 14 usa decoraciones por separado (cathDeco_31_14) que no se capturan. |
| `palacio_real` | Palacio con jardines y mástil | casa | nivel 14 · palace14 | 1 | 15808 / 23376 / 23376 | 5 / 5 / 5 | 42839 | 424 | extraída | A | Mejorar: pesada (≈23 000 tris, 5 dibujos) y de 100 m de huella; partir en jardín / muralla / edificio y darle LOD. |
| `casa_sin_techo` | Casa sin techo (muros con vanos reales, caminable) | casa | rehecha · ruina de aldea (kit de muros con vanos, sin techo) | 3 | 456–720 / 456–720 / 456–720 | 2 / 2 / 2 | 912–1440 | 32–48 | rehecha | M | ventanas = alféizar + dintel con hueco real (se salta por la ventana); la puerta es un vano libre. Mejorar: rehecha: tejado inexistente; falta forjado intermedio y escalera interior. |
| `casa_ruinas` | Casa en ruinas | casa | rehecha · ruina (muros derrumbados, escombros) | 3 | 612–648 / 612–648 / 612–648 | 2 / 2 / 2 | 1224–1296 | 32–40 | rehecha | B | Mejorar: rehecha: aleatoriedad fija por variante; añadir más piezas de escombro. |
| `edificio_urbano_ruina` | Edificio urbano en ruinas (fachada) | casa | nivel 14 · bld14 (rehecha, macizo con fachada rota) | 2 | 504–588 / 504–588 / 504–588 | 1 / 1 / 1 | 1008–1176 | 6–7 | rehecha | M | maciza (sin interior); perfil quebrado con colisión por tramos. Mejorar: rehecha: macizo (sin interior); un interior caminable existe en edificio_apartamentos. |
| `granero_dos_plantas` | Granero de dos plantas con escalera y henil | casa | nivel 13 · barn13 | 1 | 752 / 752 / 752 | 8 / 8 / 8 | 1424 | 18 | extraída | B | interior caminable: planta baja, henil a 3,2 m con escalera (stair22); puerta decorativa. Mejorar: puerta decorativa; el henil no tiene baranda. |
| `granja_completa` | Granja completa (casa de 2 plantas, galpón, corrales, pozo, cerca) | casa | nivel 13 · farm13 | 1 | 5516 / 5476 / 5516 | 8 / 8 / 8 | 10572 | 43 | extraída | M | conjunto de 90 × 80 m; muy grande para colocar a mano (usar escala ≤ 0,8 o desarmar). Mejorar: conjunto de 90 × 80 m con cerca; conviene separarla en casa, galpón, corral y cerca. |
| `tienda_campana` | Tienda de campaña | tienda | nivel 18 · tent18 / nivel 17 · tiendas del puesto de reunión | 4 | 20–72 / 20–120 / 20–120 | 1 / 1 / 1 | 48–236 | 1 | extraída | B | colisión maciza (la tienda no se entra); la variante nevada es tent18 original. Mejorar: sólida (no se entra); añadir variante con interior. |
| `tienda_conica` | Tienda piramidal de lona | tienda | nivel 1 · PR.tent (Nilo) | 3 | 24 / 24 / 24 | 2 / 2 / 2 | 43 | 1 | extraída | B | Mejorar: sobreexpuesta bajo la luz (material canvasT con emisivo del original). |
| `carpa_hospital` | Carpa larga de campaña (abierta en los extremos) | tienda | nivel 11/13 · carpas de campaña (rehecha, caminable) | 3 | 280–772 / 280–772 / 280–772 | 1 / 1 / 1 | 508–1492 | 3–10 | rehecha | B | abierta por los gabletes; los costados son colisión baja de lona. Mejorar: rehecha: sin cierre de los extremos ni puertas laterales. |
| `red_camuflaje` | Red de camuflaje sobre postes | tienda | nivel 17 · camo17 | 3 | 92 / 248 / 332 | 1 / 1 / 1 | 472 | 4 | extraída |  | sin colisión en la red (queda a 2,3 m); sí en los postes.  |
| `trinchera_zigzag` | Trinchera en zigzag con parapeto | trinchera | nivel 17 · trench17 (Línea de las Tres Cruces / orilla norte) | 4 | 132–468 / 504–1608 / 504–1608 | 2 / 2 / 2 | 1008–3216 | 5–17 | extraída |  | parapeto al sur (+z); el kit no soporta cambio de orientación salvo ry de la pieza.  |
| `parapeto_sacos` | Parapeto de sacos terreros (tramo) | trinchera | nivel 17 · sb17 | 4 | 96–240 / 252–864 / 252–864 | 2 / 1 / 1 | 504–1728 | 1–2 | extraída | B | posible solapamiento con las piezas «sacos» del editor (esta es una fila fusionada con colisión por tramos). Mejorar: solapa con «sacos» del editor. |
| `media_luna_sacos` | Nido de sacos en media luna | trinchera | nivel 8 · emplace (fuerte de Nilo) | 3 | 36–84 / 36–84 / 36–84 | 1 / 1 / 1 | 72–168 | 3–7 | extraída |  | abierto hacia −z; sacos grandes con textura sackT.  |
| `casamata_hormigon` | Casamata de hormigón con tronera | fortif | nivel 17 · casemate17 (cap. XIII) | 3 | 536 / 644–668 / 644–668 | 2 / 2 / 2 | 1276–1324 | 5 | extraída | M | la hoja blindada está dibujada abierta (no interactiva). Mejorar: hoja blindada dibujada abierta (no interactiva); convertirla en puerta funcional. |
| `refugio_enterrado` | Refugio enterrado con túmulo | fortif | nivel 17 · dug17 (cap. XIII) | 4 | 204–240 / 264–300 / 264–300 | 2 / 2 / 2 | 520–592 | 3 | extraída | B | Mejorar: puerta fija (abierta o cerrada). |
| `nido_sacos` | Nido de sacos terreros | fortif | nivel 17 · ring17 | 3 | 144–192 / 576–720 / 576–720 | 1 / 1 / 1 | 1152–1440 | 4–6 | extraída |  | abierto hacia −z; coberturas incluidas.  |
| `pozo_antitanque_red` | Pozo de cañón antitanque con red | fortif | nivel 17 · Línea de las Tres Cruces (ring17 + camo17) | 2 | 216–308 / 552–800 / 552–884 | 1–2 / 1–2 / 1–2 | 1104–1576 | 4–8 | extraída |  |  |
| `alambrada_frisa` | Alambrada con caballos de frisa | fortif | nivel 17 · wire17 (perímetro y Tres Cruces) | 3 | 144–240 / 192–336 / 192–336 | 1 / 1 / 1 | 384–672 | 1–2 | extraída |  |  |
| `caballo_frisa` | Caballo de frisa | fortif | nivel 17 · wire17 (caballetes en X) + nivel 10 · erizos | 3 | 36–180 / 36–180 / 36–180 | 1 / 1 / 1 | 72–360 | 1–3 | rehecha | B | Mejorar: rehecha: añadir alambre entre unidades continuas. |
| `diente_dragon` | Dientes de dragón (obstáculo antitanque) | fortif | nueva · fortificación clásica (no existía como pieza) | 3 | 24–432 / 24–432 / 24–432 | 1 / 1 / 1 | 43–774 | 1–18 | rehecha | M | cuatro caras troncopiramidales (cono de 4 lados) con base de hormigón. Mejorar: diseño nuevo: revisar proporciones y añadir variante con hierros. |
| `torre_vigia_patas` | Torre de vigilancia con patas (escalera de mano) | fortif | nivel 17 · Puesto de Karsk | 1 | 420 / 420 / 420 | 2 / 2 / 2 | 840 | 4 | extraída | M | la escalera de mano es decorativa (no se puede trepar); para una torre transitable ver torre_vigia_madera. Mejorar: la escalera de mano es decorativa: no se puede subir (usar torre_vigia_madera). |
| `torre_vigia_madera` | Torre de vigilancia de madera con escalera | fortif | rehecha sobre el kit (suelo pisable, convención slab18/stairT18) | 3 | 288–492 / 288–492 / 288–492 | 2 / 2 / 2 | 576–979 | 18–26 | rehecha | B | plataforma pisable a H; colisión del suelo H−0,45 (convención del juego). Mejorar: rehecha: escalera larga (12 m para 6 m de altura); añadir variante en espiral / zigzag. |
| `torre_agua_elevada` | Depósito de agua elevado | fortif | nivel 17 · Estación Karsk | 1 | 706 / 850 / 850 | 2 / 2 / 2 | 1555 | 4 | extraída |  | cuatro patas con colisión; el depósito (y = 8–12 m) queda sobre cabeza.  |
| `faro_costero` | Faro costero | fortif | nivel 17 · Puesto de Karsk (faro y casa del farero) | 2 | 704–928 / 992–1396 / 992–1492 | 2 / 2 / 2 | 1881–2697 | 1–2 | extraída |  | sin el haz giratorio de luz (efecto del nivel).  |
| `carbonera_elevada` | Carbonera elevada con grúa | fortif | nivel 17 · Estación Karsk | 1 | 264 / 264 / 264 | 2 / 2 / 2 | 474 | 1 | extraída |  |  |
| `rollo_alambre` | Rollo de alambre de púas | fortif | nivel 1 · PR.coil | 1 | 336 / 336 / 336 | 1 / 1 / 1 | 279 | 1 | extraída |  |  |
| `erizo_checo` | Erizo checo (obstáculo antitanque) | fortif | nivel 1 · PR.hedge / nivel 10 · erizos de playa | 1 | 36 / 36 / 36 | 1 / 1 / 1 | 72 | 1 | extraída |  |  |
| `alambre_espino_vieja` | Cerca de alambre de púas con postes | fortif | nivel 1 · PR.wire | 2 | 132–196 / 132–196 / 132–196 | 1 / 1 / 1 | 228–332 | 2–3 | extraída |  |  |
| `bunker_nilo` | Búnker de hormigón del fuerte (puerta automática, interior amueblado) | fortif | nivel 8 · bunker8 | 2 | 1412 / 1412 / 1412 | 26 / 26 / 26 | 0 | 18 | extraída | A | se construye en el lugar (no admite escala; el giro solo elige el lado de la puerta). La puerta se abre sola con la IA y el jugador; fuera del nivel 8 la anima un gancho de update propio.. Mejorar: se construye en el lugar (sin giro libre ni escala), 25 dibujos, la puerta depende de un gancho de update; fusionar y volverlo plantilla. |
| `drahtverhau_eis` | Alambrada Drahtverhau (campamento EISENMARK) | fortif | nivel 11 · EIS50.mod.campo.wire (eis_campo_v50) | 2 | 444–636 / 444–636 / 444–636 | 1 / 1 / 1 | 0 | 1 | extraída | B | llama a la API pública del campamento; sin giro ni escala (eje X); se puede pasar arrastrándose (colisión con y0 0,58). Mejorar: delegada a la API del campamento: sin giro ni escala. |
| `vagon_estatico` | Vagón de carga estático (cobertura) | vehiculo | nivel 17 · Estación Karsk (desvío este) | 3 | 164 / 164 / 164 | 2 / 2 / 2 | 280 | 1 | extraída |  | macizo (sin interior).  |
| `carro_destrozado` | Carro destrozado | vehiculo | nivel 17 · Barranco Sokol | 1 | 164 / 164 / 164 | 2 / 2 / 2 | 296 | 1 | extraída |  |  |
| `hull_varado` | Casco de bote varado | vehiculo | nivel 17 · Puerto de Karsk (hull17) | 2 | 120–152 / 120–152 / 120–152 | 1 / 1 / 1 | 232–284 | 1 | extraída | B | apoyado sobre calzos; colisión de casco en una sola caja (y0 0,4). Mejorar: rehecho el apoyo sobre calzos; colisión de una sola caja. |
| `coche_destruido` | Coche destruido | vehiculo | nivel 1 · PR.wreck | 1 | 164 / 164 / 164 | 2 / 2 / 2 | 280 | 1 | extraída |  |  |
| `tranvia_volcado` | Tranvía volcado | vehiculo | nivel 14 · tram14 | 2 | 192 / 192 / 192 | 1 / 1 / 1 | 384 | 1 | extraída | B | Mejorar: colisión recortada respecto al original (sobredimensionada 1,3 m). |
| `coche_calcinado` | Coche calcinado | vehiculo | nivel 14 · car14 | 1 | 36 / 36 / 36 | 1 / 1 / 1 | 72 | 1 | extraída |  |  |
| `vagon_carga` | Vagón de carga de madera | vehiculo | nivel 9 · wagon9 | 1 | 292 / 292 / 292 | 1 / 1 / 1 | 520 | 2 | extraída |  |  |
| `locomotora_vapor` | Locomotora de vapor 2-6-0 | vehiculo | nivel 9 · locomotive9 | 1 | 672 / 672 / 672 | 1 / 1 / 1 | 1096 | 3 | extraída |  |  |
| `vagon_cisterna` | Vagón cisterna | vehiculo | nivel 11 · tankCar | 1 | 280 / 280 / 280 | 1 / 1 / 1 | 456 | 1 | extraída |  |  |
| `canon_campana` | Cañón de campaña | arma | nivel 1 · PR.cannon | 1 | 216 / 216 / 216 | 1 / 1 / 1 | 360 | 1 | extraída |  |  |
| `canon_krupp` | Cañón Krupp con ruedas | arma | nivel 10 · mkKrupp | 1 | 1260 / 1260 / 1260 | 1 / 1 / 1 | 2160 | 1 | extraída | B | sin animación de retroceso. Mejorar: ruedas y afuste fusionados: no se puede animar el retroceso. |
| `mortero_campana` | Mortero de trinchera | arma | nivel 10 · mkMortar | 1 | 552 / 552 / 552 | 1 / 1 / 1 | 924 | 1 | extraída |  |  |
| `semaforo_ferroviario` | Semáforo ferroviario | utileria | nivel 17 · Estación Karsk | 1 | 48 / 48 / 48 | 1 / 1 / 1 | 88 | 1 | extraída |  |  |
| `farol_estacion` | Farol de estación | utileria | nivel 17 · Estación Karsk | 1 | 36 / 36 / 36 | 1 / 1 / 1 | 64 | 1 | extraída |  |  |
| `poste_telegrafo` | Poste de telégrafo | utileria | nivel 17 · pole17 | 1 | 36 / 76 / 76 | 1 / 1 / 1 | 132 | 1 | extraída |  |  |
| `tanque_deposito` | Tanque cilíndrico de almacenamiento | utileria | nivel 17 · Complejo Drovna (tank17) | 3 | 240–288 / 834–1002 / 990–1158 | 2 / 2 / 2 | 1411–1723 | 1 | extraída |  |  |
| `torre_celosia` | Torre de celosía (mástil de radio) | utileria | nivel 17 · Puesto de Karsk (lattice17) | 2 | 468–588 / 468–588 / 468–588 | 1 / 1 / 1 | 936–1176 | 4–7 | extraída | B | patas con colisión; el cuerpo en celosía es atravesable en el hueco central (por diseño). Mejorar: el cuerpo en celosía es atravesable (solo las patas tienen colisión). |
| `grua_portico` | Grúa pórtico de puerto | utileria | nivel 17 · Puerto de Karsk | 1 | 156 / 156 / 156 | 2 / 2 / 2 | 312 | 4 | extraída | B | colisión en las cuatro patas; la pluma queda en alto. Mejorar: sin animación de pluma. |
| `via_ferrea` | Vía férrea (tramo) | utileria | nivel 17 · rail17 | 3 | 144–312 / 228–480 / 312–648 | 2 / 2 / 2 | 456–960 | 0 | extraída |  | sin colisión (rieles bajos, 0,26 m, transitables).  |
| `via_desvio` | Desvío de vía (diagonal) | utileria | nivel 17 · railD17 | 1 | 180 / 180 / 180 | 2 / 2 / 2 | 360 | 0 | extraída |  |  |
| `puente_celosia` | Puente ferroviario de vigas en celosía (Pratt) | utileria | nivel 17 · Garganta de Orlov | 2 | 696–1164 / 1308–2376 / 1428–2592 | 2 / 2 / 2 | 2616–4752 | 2 | extraída | M | versión parametrizada del puente de Orlov; sin estribos de piedra (se apoya en el suelo) y deck a 0,0 m. Mejorar: sin estribos ni pilas (se apoya en el suelo): agregar estribos de piedra como en Orlov. |
| `lena_troncos` | Pila de troncos | utileria | nivel 18 · logs18 | 2 | 264 / 264 / 264 | 1 / 1 / 1 | 438 | 1 | extraída |  |  |
| `pajar_nevado` | Pajar / rollo de paja | utileria | nivel 18 · hay18 / nivel 1 · PR.hay | 2 | 64–70 / 70–128 / 70–128 | 1 / 1 / 1 | 107–208 | 1 | extraída |  |  |
| `santuario_camino` | Poste de camino con capillita | utileria | nivel 18 · shrine18 | 1 | 72 / 72 / 72 | 1 / 1 / 1 | 131 | 1 | extraída |  |  |
| `barriles_bidones` | Bidones / barriles | utileria | nivel 18 · drum18 / nivel 1 · PR.barrel | 4 | 96–192 / 96–192 / 96–192 | 1 / 1 / 1 | 156–312 | 1 | extraída |  |  |
| `pila_cajas` | Pila de cajas | utileria | nivel 18 · crates18 / nivel 1 · PR.stack | 3 | 48–108 / 48–156 / 48–168 | 1–2 / 1–2 / 1–2 | 96–312 | 1–3 | extraída | B | posible solapamiento con «cajas» del editor. Mejorar: solapa con «cajas» del editor. |
| `farol_calle` | Farol de calle | utileria | nivel 1 · PR.lamp | 2 | 56 / 56 / 56 | 2 / 2 / 2 | 95 | 1 | extraída |  |  |
| `carreta` | Carreta de mano | utileria | nivel 1 · PR.cart | 1 | 232 / 232 / 232 | 2 / 2 / 2 | 404 | 1 | extraída |  |  |
| `pozo_piedra` | Pozo de piedra con tejadillo | utileria | nivel 1 · PR.well | 1 | 120 / 120 / 120 | 4 / 4 / 4 | 207 | 1 | extraída | B | Mejorar: tejadillo texturizado con material propio (4 dibujos). |
| `fogata` | Fogata con piedras | utileria | nivel 1 · PR.fire | 1 | 201 / 201 / 201 | 3 / 3 / 3 | 350 | 1 | extraída | B | llama estática (sin luz ni humo). Mejorar: llama estática y sin luz. |
| `brasero` | Brasero | utileria | nivel 8 · brazier | 1 | 100 / 100 / 100 | 1 / 1 / 1 | 176 | 1 | extraída |  |  |
| `catre_campana` | Catre de campaña | utileria | nivel 8 · cot | 1 | 96 / 96 / 96 | 2 / 2 / 2 | 192 | 1 | extraída |  |  |
| `banco_madera` | Banco de madera | utileria | nivel 1 · PR.bench | 1 | 36 / 36 / 36 | 2 / 2 / 2 | 72 | 1 | extraída |  |  |
| `cartel_indicador` | Cartel indicador | utileria | nivel 1 · PR.sign | 1 | 36 / 36 / 36 | 1 / 1 / 1 | 72 | 1 | extraída |  |  |
| `valla_madera` | Valla de madera | utileria | nivel 1 · PR.fence | 2 | 60–84 / 60–84 / 60–84 | 1 / 1 / 1 | 120–168 | 1 | extraída |  | el original no tenía colisión; se agregó una caja continua.  |
| `pila_proyectiles` | Pila de proyectiles | utileria | nivel 8 · shellStack | 1 | 396 / 396 / 396 | 1 / 1 / 1 | 648 | 1 | extraída |  |  |
| `columna_clasica` | Columna clásica | utileria | nivel 1 · PR.column | 2 | 64–128 / 64–128 / 64–128 | 2–3 / 2–3 / 2–3 | 112–224 | 1 | extraída |  |  |
| `estatua_piedra` | Estatua monumental | utileria | nivel 10 · statue | 1 | 96 / 96 / 96 | 2 / 2 / 2 | 179 | 1 | extraída |  |  |
| `escombros_ladrillo` | Escombros de ladrillo | utileria | nivel 1 · PR.rubble | 2 | 84 / 84 / 84 | 1 / 1 / 1 | 168 | 1 | extraída |  |  |
| `escombros` | Escombros y mampostería caída | utileria | nivel 14 · rub14 (rehecha) | 3 | 132–192 / 132–192 / 132–192 | 1 / 1 / 1 | 264–384 | 2–7 | rehecha | B | Mejorar: rehecha: colisión de montículo en una sola caja. |
| `bomba_petroleo` | Balancín de bombeo de petróleo | utileria | nivel 11 · pumpjack | 1 | 88 / 88 / 88 | 1 / 1 / 1 | 172 | 1 | extraída |  | estático (sin balanceo).  |
| `abeto_nevado` | Abeto / pino por bioma boreal | vegetacion | nivel 18 · treeGeo18 (Bosque de Dravik) | 3 | 18–38 / 34–80 / 34–122 | 1 / 1 / 1 | 84–92 | 1 | extraída | B | copa sin colisión (solo tronco, r 0,38 m). Mejorar: copa sin colisión; añadir tronco caído y variante sin nieve. |
| `bosquecillo` | Bosquecillo (grupo fusionado en un solo dibujo) | vegetacion | nivel 18 · treeGeo18 (agrupado) | 3 | 90–224 / 170–456 / 170–624 | 1 / 1 / 1 | 420–704 | 5–8 | extraída |  |  |
| `abedul` | Abedul | vegetacion | nivel 18 · birch18 | 2 | 24 / 132 / 132 | 1 / 1 / 1 | 256 | 1 | extraída |  |  |
| `seto_nevado` | Seto con nieve | vegetacion | nivel 18 · hedge18 (Meseta de Varn) | 2 | 24 / 84–124 / 84–124 | 1 / 1 / 1 | 228–348 | 1 | extraída |  |  |
| `palmera_datilera` | Palmera datilera | vegetacion | nivel 1 · palm (Nilo) | 3 | 603 / 603 / 603 | 1 / 1 / 1 | 899 | 1 | extraída | B | Mejorar: las tres variantes son casi idénticas (misma semilla de forma). |
| `palmeral` | Palmeral (3 palmeras) | vegetacion | nivel 10 · palm ×3 | 1 | 1809 / 1809 / 1809 | 1 / 1 / 1 | 2697 | 3 | extraída |  |  |
| `arbol_muerto` | Árbol muerto (campo de batalla) | vegetacion | nivel 3/10 · deadTree | 3 | 128 / 128 / 128 | 1 / 1 / 1 | 208 | 1 | extraída |  |  |
| `matorral` | Matorral bajo (por bioma) | vegetacion | nuevo · estilo del kit (rk17 verde/seco/nevado) | 3 | 480 / 480 / 480 | 1 / 1 / 1 | 1440 | 1 | rehecha | B | Mejorar: rehecha: pocas variantes. |
| `camino_tierra` | Camino de tierra con huellas | terreno | nivel 17 · road17 | 2 | 24 / 72 / 72 | 1 / 1 / 1 | 144 | 0 | extraída |  |  |
| `crater_obus` | Cráter de obús | terreno | nivel 18 · crater18 | 3 | 64 / 184 / 184 | 1 / 1 / 1 | 464 | 0 | extraída |  | decorativo a ras de suelo (sin colisión, igual que el original).  |
| `campo_crateres` | Campo de cráteres (tierra de nadie) | terreno | nivel 17/18 · tierra de nadie (crater18 + restos) | 2 | 320–600 / 920–1680 / 920–1680 | 1 / 1 / 1 | 2320–4224 | 0 | extraída | B | Mejorar: sin hundimiento real del terreno (decoración plana). |
| `loma_escalonada` | Loma rocosa transitable | terreno | nivel 17 · orilla sur del barranco (HILL17 / floor17) | 2 | 440–500 / 524–704 / 524–704 | 2 / 1 / 1 | 1141–1501 | 18 | extraída | M | huella de peldaños cuadrados; los escalones son cajas «step» como floor17 (loma 4 m). Mejorar: escalones de colisión cuadrados contra una loma redonda; los bordes se sienten «en escalera». |
| `plataforma_escalera` | Plataforma elevada con escalera | terreno | rehecha · convención slab18/stairT18 (suelo pisable) | 4 | 72–168 / 72–168 / 72–168 | 1 / 1 / 1 | 144–336 | 6–14 | rehecha | B | macizo debajo, suelo pisable a F (h = F−0,45); útil como estrado, cota de tiro o azotea. Mejorar: rehecha: macizo debajo; añadir variante hueca con acceso por debajo. |
| `monticulo_arena` | Duna / montículo transitable | terreno | nivel 10 · dunas del desierto (rehecha con peldaños) | 2 | 144 / 144 / 144 | 1 / 1 / 1 | 104 | 0–6 | rehecha | M | esfera aplanada hundida bajo el suelo; colisión escalonada elíptica (cajas step). Mejorar: colisión en elipses escalonadas (cajas); se nota el escalón; mejorar con rampa suave. |
| `afloramiento_rocoso` | Afloramiento rocoso (por bioma) | terreno | nivel 17/18 · rk17 (rocas facetadas) | 4 | 480 / 480 / 480 | 1 / 1 / 1 | 1440 | 6 | extraída |  |  |
| `roca_aislada` | Roca facetada | terreno | nivel 17/18 · rk17 | 3 | 180 / 180 / 180 | 1 / 1 / 1 | 540 | 1 | extraída |  |  |

Presupuesto de referencia (Moto G84 / Adreno 619, el editor admite ≈50 000 tris y 80 dibujos en total): la mayoría de las piezas cuesta < 1 500 tris y 1–2 dibujos con detail 1. Pesadas (> 2 500 tris o > 8 dibujos con detail 1): `barraca_karsk` (1260–2508 tris, 4 dibujos), `casa_nilo` (1142–1460 tris, 8–10 dibujos), `mezquita` (2894 tris, 10 dibujos), `edificio_apartamentos` (3972 tris, 2 dibujos), `palacio_real` (23376 tris, 5 dibujos), `bunker_nilo` (1412 tris, 26 dibujos), `granja_completa` (5476 tris, 8 dibujos).

### Variantes

- `muralla_tramo`: baja 4 m · media 7 m almenada · alta 10 m almenada · gruesa 12 m · media nevada (escala 0.6–1.5)
- `muralla_portal`: vano 6 m · vano 9 m (escala 0.6–1.3)
- `muralla_torre`: 6 m / 9 m · 8 m / 12 m · 10 m / 15 m · 12 m / 18 m (escala 0.6–1.4)
- `muralla_esquina`: media 7 m · alta 10 m (escala 0.6–1.3)
- `muralla_adarve`: 3,6 m · 4,5 m (escala 0.7–1.3)
- `corral_piedra_ruinas`: cerco en L · cerco abierto (escala 0.7–1.5)
- `casa_aldea`: piedra gris · encalada con teja · madera · ladrillo · piedra gris · interior · encalada con teja · interior · madera · interior · ladrillo · interior (escala 0.7–1.5)
- `casa_plana`: 6x6 plana · 10x7 plana larga · 6x6 plana · interior · 10x7 plana larga · interior (escala 0.7–1.5)
- `casa_dos_plantas`: piedra borgoñona nevada · piedra gris · ladrillo ferroviario · piedra borgoñona nevada · interior · piedra gris · interior · ladrillo ferroviario · interior (escala 0.7–1.4)
- `granero_nave`: cerrado · abierto con interior · cocherón de locomotoras (escala 0.7–1.4)
- `cabana_madera`: madera oscura · tablones claros · madera oscura · interior · tablones claros · interior (escala 0.7–1.5)
- `barraca_karsk`: barraca con literas · comedor con cocina (escala 0.8–1.3)
- `observatorio_meteo`: macizo · con interior (escala 0.7–1.3)
- `casa_nilo`: azotea con ropa · cúpula verde · anexo con escalera · columnata · torres de esquina (escala 0.7–1.4)
- `mezquita`: original (escala 0.6–1.2)
- `minarete`: original (escala 0.6–1.3)
- `choza_adobe`: pequeña · grande (escala 0.7–1.5)
- `edificio_ruinas_calle`: 10 × 16 m · 12 × 22 m · 8 × 12 m (escala 0.7–1.3)
- `iglesia_campanario`: original (escala 0.6–1.2)
- `ruina_piedra_16`: 9 × 7 × 5 m · 14 × 9 × 6 m (escala 0.7–1.4)
- `casa_tejado_16`: 10 × 7 · 14 × 8 clara (escala 0.7–1.4)
- `bloque_pisos_16`: 3 plantas · 5 plantas (escala 0.7–1.3)
- `fabrica_chimeneas`: 1 chimenea · 2 chimeneas (escala 0.6–1.2)
- `edificio_apartamentos`: original (escala 0.6–1.2)
- `catedral_ruinas`: original (escala 0.5–1.2)
- `palacio_real`: original (escala 0.5–1.2)
- `casa_sin_techo`: piedra 9 × 6 · ladrillo 10 × 7 · granero 14 × 8 (escala 0.7–1.4)
- `casa_ruinas`: muros bajos · esquina en pie · cimientos y escombros (escala 0.7–1.4)
- `edificio_urbano_ruina`: 4 pisos esquina caída · 3 pisos fachada rota (escala 0.7–1.3)
- `granero_dos_plantas`: original (escala 0.6–1.3)
- `granja_completa`: original (escala 0.5–1.1)
- `tienda_campana`: oliva · arena · invierno (nieve) · mando grande (escala 0.7–1.5)
- `tienda_conica`: blanca · arena · verdosa (escala 0.7–1.5)
- `carpa_hospital`: sanidad (cruz roja) · depósito · comedor (escala 0.7–1.3)
- `red_camuflaje`: 7,5 x 7,5 m · 12 x 8 m · 5 x 5 m (escala 0.7–1.4)
- `trinchera_zigzag`: 20 m · 40 m · 40 m con pasos · 60 m (escala 0.7–1.3)
- `parapeto_sacos`: recto 6 m / 0,9 m · recto 12 m / 1,2 m · recto 12 m / 1,5 m · en L 8 + 8 m (escala 0.7–1.4)
- `media_luna_sacos`: 3 sacos · 5 sacos · 7 sacos (escala 0.7–1.4)
- `casamata_hormigon`: sin cartel · con cartel · hormigón claro (escala 0.7–1.3)
- `refugio_enterrado`: acero abierto · madera abierto · madera cerrado · con cartel (escala 0.7–1.3)
- `nido_sacos`: radio 2,2 m · radio 3,2 m · radio 4 m alto (escala 0.7–1.4)
- `pozo_antitanque_red`: con red · sin red (escala 0.7–1.3)
- `alambrada_frisa`: 12 m · 24 m · 24 m con paso de 3 m (escala 0.7–1.5)
- `caballo_frisa`: simple · fila de 3 · fila de 3 con alambre (escala 0.7–1.5)
- `diente_dragon`: fila de 6 · campo de 3 filas · diente aislado (escala 0.7–1.4)
- `torre_vigia_patas`: original (escala 0.7–1.4)
- `torre_vigia_madera`: 3 m · 6 m · 6 m con techo (escala 0.7–1.3)
- `torre_agua_elevada`: original (escala 0.7–1.3)
- `faro_costero`: faro · faro con casa del farero (escala 0.7–1.3)
- `carbonera_elevada`: original (escala 0.7–1.3)
- `rollo_alambre`: original (escala 0.8–1.4)
- `erizo_checo`: original (escala 0.8–1.5)
- `alambre_espino_vieja`: 6 m · 12 m (escala 0.8–1.5)
- `bunker_nilo`: puerta al este · puerta al oeste (escala 1–1)
- `drahtverhau_eis`: 10 × 3 m · 16 × 4 m (escala 1–1)
- `vagon_estatico`: marrón · verde grisáceo · ocre (escala 0.7–1.3)
- `carro_destrozado`: original (escala 0.8–1.3)
- `hull_varado`: bote de trabajo 12 m · carguero chico 18 m (escala 0.7–1.3)
- `coche_destruido`: original (escala 0.8–1.3)
- `tranvia_volcado`: de pie · volcado (escala 0.7–1.3)
- `coche_calcinado`: original (escala 0.8–1.4)
- `vagon_carga`: original (escala 0.8–1.3)
- `locomotora_vapor`: original (escala 0.8–1.3)
- `vagon_cisterna`: original (escala 0.8–1.3)
- `canon_campana`: original (escala 0.8–1.4)
- `canon_krupp`: original (escala 0.8–1.4)
- `mortero_campana`: original (escala 0.8–1.4)
- `semaforo_ferroviario`: original (escala 0.8–1.3)
- `farol_estacion`: original (escala 0.8–1.5)
- `poste_telegrafo`: original (escala 0.8–1.4)
- `tanque_deposito`: r 4 m · h 6 m · r 7 m · h 9 m · r 3 m · h 5 m (arena) (escala 0.7–1.3)
- `torre_celosia`: 20 m con vientos · 30 m (escala 0.7–1.3)
- `grua_portico`: original (escala 0.7–1.3)
- `via_ferrea`: 20 m con balasto · 40 m con balasto · 20 m sin balasto (escala 0.8–1.5)
- `via_desvio`: 16 m (escala 0.8–1.3)
- `puente_celosia`: 25 m · 50 m (original) (escala 0.7–1.2)
- `lena_troncos`: 5 m · 8 m (escala 0.7–1.4)
- `pajar_nevado`: pajar nevado · rollo de paja (escala 0.7–1.4)
- `santuario_camino`: original (escala 0.8–1.5)
- `barriles_bidones`: 3 bidones · 6 bidones · barril de madera · barril rojo (escala 0.8–1.5)
- `pila_cajas`: 4 cajas · 8 cajas · pila de 3 (Nilo) (escala 0.8–1.4)
- `farol_calle`: 4,2 m · 6 m (escala 0.8–1.5)
- `carreta`: original (escala 0.8–1.4)
- `pozo_piedra`: original (escala 0.8–1.4)
- `fogata`: original (escala 0.8–1.5)
- `brasero`: original (escala 0.8–1.5)
- `catre_campana`: original (escala 0.8–1.3)
- `banco_madera`: original (escala 0.8–1.4)
- `cartel_indicador`: original (escala 0.8–1.4)
- `valla_madera`: 6 m · 12 m (escala 0.8–1.5)
- `pila_proyectiles`: original (escala 0.8–1.4)
- `columna_clasica`: entera 7 m · rota (escala 0.8–1.4)
- `estatua_piedra`: original (escala 0.7–1.3)
- `escombros_ladrillo`: chico · grande (escala 0.7–1.5)
- `escombros`: montículo · campo disperso · muro caído (escala 0.7–1.6)
- `bomba_petroleo`: original (escala 0.8–1.3)
- `abeto_nevado`: abeto · pino silvestre · abeto joven (escala 0.6–1.6)
- `bosquecillo`: abetos 5 · pinos 5 · mixto 8 (escala 0.7–1.4)
- `abedul`: 1 m · 1,3 m (escala 0.7–1.5)
- `seto_nevado`: 6 m · 12 m (escala 0.7–1.5)
- `palmera_datilera`: A · B · C (escala 0.7–1.5)
- `palmeral`: original (escala 0.7–1.3)
- `arbol_muerto`: A · B · C (escala 0.7–1.5)
- `matorral`: estepa seca · verde · nevado (escala 0.6–1.6)
- `camino_tierra`: recto 30 m · curva suave 40 m (escala 0.7–1.5)
- `crater_obus`: 1,6 m · 2,6 m · 4 m (escala 0.7–1.6)
- `campo_crateres`: 5 cráteres · 9 cráteres con alambre (escala 0.7–1.4)
- `loma_escalonada`: original (r 32 m) · pequeña (r 16 m) (escala 0.5–1.2)
- `plataforma_escalera`: 1,5 m · 3 m · 4,5 m · 3 m con barandilla (escala 0.7–1.4)
- `monticulo_arena`: baja 1,2 m · alta 2,4 m (escala 0.6–1.6)
- `afloramiento_rocoso`: gris estepa · arenisca (desierto) · nevado · musgo (costa) (escala 0.6–1.8)
- `roca_aislada`: pequeña · mediana · grande 4 m (escala 0.6–1.8)

## No extraídas

| qué | dónde | por qué |
|---|---|---|
| Terreno de Karsk (costa, acantilados, mar, río, mesetas) y hierba de estepa instanciada | nivel 17 · hT17 / buildKarsk17 | fusionados con la función de altura del terreno y con instancias del nivel |
| Foso antitanque con un solo paso | nivel 18 · Muro de Varn | depende de hT18 (hundimiento del terreno) |
| Iglesia con torre transitable, cuartel, fábrica de municiones, estación, talleres, ciudadela con túnel, torre de comunicaciones | nivel 18 · buildVarn18 | en línea y entrelazados con collapse18 / towerDmg18; extracción parcial en casa_dos_plantas, muralla_* y torre_celosia |
| Bastidores de tuberías, cargadero, refinería (calderas), muelles y agua del puerto | nivel 17 · Complejo Drovna / Puerto | listas K17.* y colisión de agua acopladas al nivel; se extrajeron tanque_deposito, grua_portico, vagon_estatico, hull_varado |
| Edificios del campamento (Kuartel, Pionier, Panzer, Stahl, Kohle, Reiter, Luft) | nivel 11 · eis_campo_v50 | sectores sellados dentro de un IIFE con constructor propio; los segmentos de trinchera y nidos ya están en EIS50.mod.campo (los registra el editor); la Drahtverhau se envuelve como drahtverhau_eis |
| Murallas del fuerte con adarve y rutas de la IA | nivel 9 · fortWalls22 / WALL22 | acoplado al estado WALL22 y a sendToWall22; la pieza muralla_adarve es una versión rehecha |
| Ciudad del cepelín (tiles, edificios, base aérea) | nivel 12 · buildCity12 / buildBase12 | mosaico de tiles instanciados por zona |
| Puerto y fiordo (glaciares, hielo flotante, buques) | nivel 15 · buildFjord15 / nvDef15 | modelos de buques y hielo son vehículos/escenario con estado propio |
| Complejo de Taikin completo, lámparas con luz, reflectores, nidos AA | nivel 16 · buildTaikin16 / aaSite16 / lamp16 | incluyen luces y estados (N16.lamps, N16.srch); se extrajeron gable16, block16, factory16, church31, ruin31 |
| Vehículos, cepelines, trenes animados, torres de asedio y arietes | niveles 9–12 y 17–20 | los registra el editor (vehículos) o tienen animación y estado propios (mkTrain22, mkZep12, mkSiegeTower, mkRam9) |

## Pruebas (2026-11-30)

- `node v50/tools/test_piezas_v50.cjs <html>` (playwright): en el nivel 17 crea y quita cada pieza y variante con G.detail 0/1/2 → **errores 0, fugas de obstB/obst/covers/escena/puertas/candidatos 0**; piezas flotantes 0; colisión fuera del contorno visual 0; escala/giro/elevación con colisión no finita 0.
- Puertas funcionales: [{"n":2,"enLista":true,"colEnObstB":true},{"abierta":true,"colisionAbierta":false},{"cerrada":true,"colisionCerrada":true},{"tras_quitar":false,"col":false}].
- Niveles 1–20: PAGEERROR totales **0**; todas las piezas se crean y quitan sin errores ni fugas en 20 de 20 niveles.
- `node v50/tools/grid_piezas_v50.cjs <html> <carpeta> [categoría]` genera las capturas en grilla por categoría.
- Caminata verificada con `floorAt`/`resolve` del juego: `torre_vigia_madera` (3 y 6 m), `plataforma_escalera` (1,5 / 3 / 4,5 m) y `muralla_adarve` se suben hasta la cota esperada; puerta de casa cerrada bloquea y abierta deja pasar; el vano de `casa_sin_techo` es transitable; `bunker_nilo` abre su puerta fuera del nivel 8.

## Piezas del nivel XXI «Las Dos Lunas» (2026-12)

Registradas con `PIEZAS50.reg` al cargar el nivel XXI (ver `docs/ARQUITECTURA_MAPA_LAS_DOS_LUNAS.md`). También con `VARESK21.inst(id,x,z,ry)`.

| id | tags | descripción |
|---|---|---|
| `v21_casa_vecindad` | building | casa maciza de 2-3 plantas, ventanas empotradas, puerta con jambas, tejado a dos aguas o azotea con parapeto |
| `v21_edificio_entrable` | building, interior, loot_spawn, poi | edificio hueco con escalera, forjado caminable, puerta pasable y azotea |
| `v21_cobertura_sacos` | cover | parapeto de sacos con colisión igual a lo visible |
| `v21_cobertura_cajas` | cover | pila de cajas |
| `v21_cobertura_barriles` | cover | grupo de barriles |
| `v21_limite_zona` | zone_boundary | marcador de límite de zona |
| `v21_punto_aparicion` | spawn_point | punto de aparición (solo marcador) |

## Casco praguense vz.20 «Koruna» (`PRAGA_CASCO`, 2026-12)

Recurso **independiente de KD** (`kd/src/kd_casco.js`, sólo necesita `THREE` r128). Modelo inspirado en el casco danés M23 (`docs/img/ref_casco_vz20_base_m23.webp`) y fiel al canon de Praga (`docs/PRAGA_EJERCITO.md` §7): acero gris `0x5a5e5a` de pintura rugosa, cúpula alta, falda acampanada continua sin ala horizontal (cae ~40-45°, más larga atrás y corta al frente), barbuquejo de cuero con hebilla de latón, remaches laterales, forro de cuero bajo el ala e insignia de latón con **águila de perfil de alas plegadas**, corona de cuatro puntas y ramas de tilo. Sin granate, sin alas abiertas, sin runas ni calaveras.

```js
const h = PRAGA_CASCO.make({ variant: 'abollado', strap: 'down', detail: 2, seed: 7, own: true });  // THREE.Group
PRAGA_CASCO.fit(mkSoldier({ hat: 'helm', coat: 0x3e4a48 }).userData.hd, { variant: 'liso' });         // monta en la cabeza y quita el casco viejo
PRAGA_CASCO.stats();            // vértices por nivel de LOD y variante
PRAGA_CASCO.setDetail(1);       // nivel por defecto (opciones de rendimiento del juego)
```

| opción | valores | notas |
|---|---|---|
| `variant` | `liso`, `oficial`, `abollado`, `herram`, `funda` (alias `kordek`, `keller`, `kryger`, `vetr`) | `oficial`: insignia fina dorada y franja amarilla corona; `abollado`: abolladuras reales en la malla + óxido; `herram`: gubias, golpes de pala y rayones; `funda`: funda de tela caqui con cordón y ramitas |
| `strap` | `down` (bajo el mentón), `up` (levantado sobre la cúpula, hebilla atrás), `hang` (suelto), `auto` | |
| `detail` | `0` un solo nivel barato (Lambert); `1` LOD medio/lejano (Lambert); `2` LOD completo con `MeshStandardMaterial` + `normalMap` + `roughnessMap` en el nivel cercano (por defecto) | `PRAGA_CASCO.detail` / `setDetail(n)` |
| `seed` | entero | inclinación, giro, escala (±2,5 %) y tinte de pintura propios: sin clones |
| `own` | `true` | materiales clonados para esta instancia (para teñir sin afectar a otros, p. ej. frenesí). Por defecto se comparten y cachean geometrías, texturas y materiales |
| `lodScale` | número | multiplica las distancias de LOD (7 m y 22 m) |

`fit(head, opts)`: `head` es el grupo `hd` de `mkSoldier`. El casco viejo de `mkSoldier` va fusionado con la cabeza, así que se filtran los triángulos que lo forman (`opts.strip=false` lo evita; mejor construir con `hat:'none'` y sin `gear20({helm})`). Resultado en `head.userData.casco`.

Costo (vértices por casco, `PRAGA_CASCO.stats()`): cercano **5 236** (funda 6 458), medio **899** (1 291), lejano **148** (226); 3-4 mallas por nivel. Texturas 256² (color, normal, rugosidad) por variante, generadas en la primera llamada. Geometrías y materiales cacheados: el costo por casco adicional son sólo los objetos de escena.

Integración en el nivel XXII: `KD.U.praguenseHelm(head, id, opts)` y `KD.SQ.model('kordek'|'keller'|'kryger'|'vetr')` (`kd/src/kd_escuadra.js`). Capturas en `docs/img/koruna_iv_capturas/casco_vz20_*.png`.

## Recomendaciones para el repaso

1. Fusionar las piezas heredadas con muchos dibujos (`bunker_nilo` 25, `casa_nilo` 8–10, `mezquita` 10) con el mismo bake de vértices que usan las demás (`fuseNodes`), o llevarlas a atlas.
2. Partir `palacio_real` y `granja_completa` en piezas colocables; el palacio no es apto para Android sin LOD.
3. Convertir las puertas fijas de `casamata_hormigon` y `refugio_enterrado` en puertas funcionales (hay ya un generador en `mkDoor`).
4. Añadir variantes de murallas (contrafuertes, troneras, rampa de vehículos) y de puentes (estribos de piedra).
5. Interiores: forjado y escalera interior para `casa_dos_plantas` y `casa_sin_techo`; el único interior de varias plantas disponible es `edificio_apartamentos`.
6. Escoger una ruta de rotación libre para las piezas directas (`bunker_nilo`, `drahtverhau_eis`).

## Kit de arquitectura de Orun (`ORUN_ARQ`, 2026-12)

Archivo: `kd/src/kd_orun_arq.js` (global `ORUN_ARQ`, sólo depende de THREE r128, sin dependencias de KD). Reutilizable en otros proyectos. Lenguaje propio: sillería poligonal ciclópea encajada sin argamasa, cornisas escalonadas, arcos de dovelas, columnas facetadas con anillos de bronce oxidado verdoso, glifos de ondas y anillos concéntricos (vibración), cuatro coronas, estandartes terracota, vetas de aetherita (azul verdoso frío) y luz cálida de Aether. Sin runas.

**Sumidero (sink).** Cada pieza es `ORUN_ARQ.<pieza>(sink, opciones)` y escribe con `sink.put(key, geo, x,y,z, sx,sy,sz, rx,ry,rz, color, tile, jit)`, `sink.col(x,z,hw,hd,top,bot,step,tag)` (opcional) y `sink.det` (0|1|2). `ORUN_ARQ.batch({det})` devuelve un sumidero autónomo: `b.build()` -> `THREE.Group` fusionado por material, `b.cols` colisionadores, `b.stats()`. Opciones comunes: `x,y,z` (y = cota de apoyo), `ry`, `col` (color de tinte), `c:0` (sin colisión), `tag`.

**Materiales** (texturas de canvas, cacheadas, creadas al primer uso): `os` sillería, `oe` con escarcha, `om` con musgo, `oR` roca de cueva, `ob` bronce con pátina, `or` atlas de relieves (ondas, anillos, coronas, friso, placas, greca, emblema, hoja de puerta), `og` vetas emisivas (aditivo), `oc` brillo sólido, `ot` tela de estandarte, `oh` halo aditivo.

| pieza | opciones principales | colisión |
|---|---|---|
| `columna` | h, r, sides, rings, glow | r*1.3 |
| `pilar` | w, h | w/2 |
| `arco` | span, h, th, depth, pier, fill | pilares |
| `arcada` | n, span, pier, h, top, depth | pilares |
| `viaducto` | x0,z0,x1,z1, deck, n, w, pier, cp | pilas (cp) |
| `muro` | x0,z0,x1,z1, y,h,th, ops, deco, face | como Wall (o sólo ornamento con deco) |
| `escalinata` | w,len,F0,F1,axis,dir, deco | peldaños (o sólo balaustrada) |
| `puerta` | w,h,pw,ph,depth, arco, estandartes | pilonos (cp) |
| `estatua` | sc, tipo (`guardian`/`rey`), lanza, noPed | sc x sc |
| `estandarte` | w,h, poste | no |
| `brasero` | tipo (`tripode`/`columna`/`colgante`/`mural`), color (`azul`/`calido`/`mixto`) | columna |
| `relieve`, `placas`, `veta`, `halo`, `cornisa`, `pedestal`, `estela` | glifo/tile, tamaños | estela, pedestal |
| `cupula`, `torre`, `fuente`, `barcaza`, `anillos` | r,h; fragmento de ciudadela (r0,gap,n,a0,a1,gates) | según pieza |
| `fachada`, `marcoPuerta`, `marcoVentana` | ornamento sobre volúmenes existentes (ventanas de arco con luz, zócalo, cornisa, friso) | no (decoración) |

**Uso en Koruna IV** (`kd_mundo.js`): `W.KS` es el sumidero del sector. `Column`, `Statue`, `Banner`, `Viaduct`, `Facade`, `Dome4`, `House` y los túneles usan el kit; los colisionadores originales se conservan (comparados contra la versión anterior: idénticos salvo estelas de A y pro, la galería de F y giros de cajas < 0,05 m). Por sector: `pro/A` escarcha (`oe`) y mojones; A puerta de la montaña con dovelas; B hall con columnas facetadas, estandartes, vetas en el techo y puerta con anillos y coronas; C fachadas con ventanas de arco, cúpulas nervadas, fuente, malecón, barcaza y ciudadela de cuatro anillos con torreón y puerta del emblema; D pilares, arcos de puerta y frisos; E musgo (`om`), viaductos, cúpula de la isla, lámparas colgantes; F reyes coronados, galería de nichos, paredes de placas (paneles texturados en vez de miles de quads); G columnas basálticas, relieves y vetas; esc estandartes.

Mediciones (vértices por sector, antes -> después; detalle 0 / 1 / 2 en G.detail): pro 2,4k -> 2,8k/3,0k/3,1k; A 2,8k -> 4,5k/5,9k/6,2k; B 8,0k -> 11,7k/15,0k/15,2k; C 32,9k -> 44k/75k/107k; D 23,5k -> 28k/35k/37k; E 12,5k -> 14k/26,5k/29k; F 31,7k -> 21k/28k/29k; G 10,7k -> 14k/19k/19,5k; esc 10,3k -> 12,6k/14,7k/14,9k. Mallas por sector: 7-12 (una por material).

## ORUN_BESTIAS · criaturas de Orun (Koruna IV, 2026-12)

Biblioteca **sin dependencias de KD** (`kd/src/kd_bestias.js`, global `ORUN_BESTIAS`; sólo THREE r128 y canvas 2D). Se carga antes de `kd_mundo`/`kd_criaturas`. Pensada para reutilizarse en otros proyectos. Medidas en metros locales sin escala; los modelos miran a +Z; el llamador escala el grupo raíz.

**Texturas procedurales** (`B.tex(tipo)`, 256 px tileables, cada una con mapa de relieve y, si corresponde, de emisión): `piedra` (grano, vetas, cinceladas, glifos de anillos concéntricos y ondas, sin runas), `bronce` (pátina verdosa, golpes de martillo, relieve de anillos), `piel` (pálida, venas, cicatrices), `escamas` (rombos húmedos del Drakhar), `fundido` (basalto + bronce + carne, vetas de aetherita). El contraste se atenúa (`CONTRAST`) para que no «centellee» de lejos.

**Materiales** (`B.mat(tipo,{own,seam})`): cacheados; `own:true` da una copia propia para animar el brillo. `m.emissiveIntensity` (0–1,5) controla el brillo azul verdoso de la aetherita (uniforme propio `uGlow`: el `emissiveIntensity` de Phong/Lambert no existe en r128). Las piezas con atributo `aGlow=1` (juntas, ranuras, ojos, fosetas) emiten entero; el mapa de emisión de la textura hace brillar glifos y vetas. Calidad: `B.setCalidad('alta'|'media'|'baja')` (Phong con relieve / Lambert / Lambert sin mapa de emisión).

**Constructor** (`B.builder(tipo)`): `box`, `fr` (tronco de caja), `cyl`, `sph`; UV por tamaño real; se indica el color FINAL deseado (la textura sólo aporta relieve); oclusión falsa inferior y brillo por pieza. `B.geo(clave,tipo,fn)` cachea geometrías: varias criaturas comparten la misma `BufferGeometry`.

**Esqueletos**: `B.rig(spec)` (humanoide con los huesos del motor v50: `l1 l2 k1 k2 b ch hd aR aL eR eL mR mL`, parametrizable por medidas), `B.pose(g,u,ángulos,k,st)` (mismos nombres que `U.applyPose`), `B.chain(n,fn,padre)` (cadenas de segmentos).

| Función | Devuelve | Notas |
|---|---|---|
| `B.vigia({statue})` | `{g,u,byo,seam,core,cracks[]}` | constructo de placas; núcleo azul en la grieta del pecho; `cracks` ocultas hasta el despertar |
| `B.espadaPiedra(largo)` | `Group` | espada clavada; origen en el pomo, hoja hacia -Y |
| `B.durmiente({hood,sword})` | `{g,u,byo,seam,weapon}` | bronce patinado, escudo en `eL`, lanza o espada corta en `mR` |
| `B.desollado()` | `{g,u,byo}` | humano pálido, descalzo, ojos lechosos, orejas grandes |
| `B.drakhar()` | `{g,segs[14],eyeM,jaw,animate(t,v,lunge,br)}` | 14 segmentos (cabeza, cuello, cuerpo, cola); mandíbula, barbillas, branquias, patas y fosetas de vibración |
| `B.mariscal()` | `{g,u,byo,seam,sword,jointFx}` | ~3,2 m con escala 1,45; corona rota, escudo monumental en `eL`, espada en `mR` |
| `B.setSeam(c,v)`, `B.stats()`, `B.liberar()` | | brillo de juntas; recuento de texturas/materiales/geometrías/triángulos; libera caché |

Integración en `kd_criaturas.js`: los builders sólo crean zonas de daño y enlaces (`f.core`, `f.seam`, `f.spear`, `f.jointFx`, `f.segs`, `f.dk`). Estatua del Vigía con las manos en el pomo (la espada se calcula con la pose y queda clavada al despertar), cabeza que gira antes que el cuerpo (Vigía y Mariscal), pasos pesados con polvo, respiración. Capturas: `docs/img/koruna_iv_capturas/bestia_*.png`.


## Uniformes, manos y modelos externos (C · personajes)

| Pieza | Archivo | Qué es |
|---|---|---|
| `PRAGA_UNIFORME` | `kd/src/kd_uniforme.js` | 8 uniformes praguenses (kordek, keller, kryger, vetr, fusilero, milicia, montado, estadomayor), LOD hi/mid/lo, texturas procedurales, manos articuladas, sockets, banderas con ondulación por shader. Ver `docs/PRAGA_UNIFORMES.md` |
| `PRAGA_UNIFORME.upgradeMk` | idem | viste soldados de `mkSoldier` sin tocar animación, hitboxes ni escala (usado en `kd_escuadra.js` con fallback) |
| Canales WRX/WRY/WRZ/WLX/WLY/WLZ | `kd/src/kd_escuadra.js` (`U.applyPose`) | muñecas, por defecto 0 |
| `PRAGA_MODELOS.adaptar` | `kd/src/kd_modelos.js` | adaptador de GLB/GLTF (Mixamo, Rigify, español) al rig de la escuadra. Ver `docs/MODELOS_SOLDADOS_IMPORTAR.md` |
