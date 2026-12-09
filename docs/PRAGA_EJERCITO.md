# EJÉRCITO DEL PRINCIPADO DE PRAGA — organización, regimientos, tropas y armamento (1922)

Estado: versión 1. Sale de la propuesta del usuario (diciembre de 2026), cruzada con:
- `docs/PRAGA_FACCION.md` (identidad de la facción);
- `docs/EISENMARK_FACCION.md`, `docs/EISENMARK_TOKOVSKY_SPEC.md`;
- `src/v25.js` (soldados praguenses del nivel 13, `prg13`/`sp13`);
- `iron-v1-demo/ai/culture/culture.js`;
- los datos del Capítulo 21/1.

Marcas:
- **[canon]**: ya está en el juego.
- **[propuesta]**: nace acá.
- **[corrección]**: se ajustó porque chocaba con el canon.

> Lema de la doctrina: **«La montaña no pertenece al que la conquista, sino al que sabe permanecer en ella».**

---

## 0. Correcciones a la propuesta

| # | Propuesta | Choque | Resolución |
|---|---|---|---|
| 1 | «Ejército **Real**», «Guardia Real», «Artillería Real», «Ingenieros Reales», «Ala Aérea Real» | Praga es un **principado**: no tiene rey, sino príncipe (Václav III). | Todo pasa a **Principesco**: Ejército Principesco de Praga (**EPP**), Guardia de la Corona, Artillería Principesca, Ingenieros Principescos, Ala Aérea Principesca. La «Corona» de los nombres es la de las Cuatro Coronas y la del escudo, no una corona real. [corrección] |
| 2 | Regimientos «de **Bohemia**», «de **Moravia**», «de **Silesia**» | Son regiones reales; en Aethrion no existen. | Se usan las regiones de Praga: **Vltara** (llanura central), **Sedmá** (mesetas del sur), **Bosque Norte**, **Marca Fronteriza** (oeste) y **Cuatro Coronas** (este). [corrección] |
| 3 | «Fusileros de **San Wenceslao**», «Lanceros de **San Jorge**» | La Fe del Hacedor tiene santos propios (Bran, Corvus, Ogmar, Veren, Alda, Ilse, Nerea y Vesna). Wenceslao y Jorge son santos reales. | Pasan a **Fusileros de San Corvus** (patrono de soldados y heridos: es el regimiento veterano) y **Lanceros de Santa Vesna** (cosechas y montañas: la caballería de la llanura agrícola). [corrección] |
| 4 | «Cazadores del **Fitz**» | Es el Fitz Roy, un monte real de la Patagonia. | Pasa a **Cazadores del Pico Zvon**, la montaña del monasterio de la campana sin badajo, donde se firmó el Pacto de 1881. [corrección] |
| 5 | «**Dragones**» de caballería (3.º Regimiento, 2.ª Brigada) y escuadrón aéreo «3.º **Dragón**» | En Aethrion hay **dragones de verdad**, y los dragones de guerra con jinete **son de Praga** [canon]. Un «regimiento de dragones» sería ambiguo. Además, Eisenmark ya tiene «Dragoner» [canon]. | La infantería montada pasa a **Fusileros Montados** (*jízdní střelci*). El escuadrón aéreo pasa a **3.º Azor**. Se agrega la rama que faltaba: la **Orden de los Jinetes de la Corona**, con dragones alpinos reales (§3.E). [corrección] |
| 6 | General **Aleksander Varga** | «Varga» ya está usado dos veces: el **Rittmeister Varga** de la caballería de Eisenmark (Tokovsky) y el **Teniente Varga** de Veyrn (21/1). | Pasa a **General Aleksander Vrána**. [corrección] |
| 7 | General **Matteo Rinaldi** | Es un nombre italiano real. Italia es inspiración de diseño, no existe en el mundo, y los nombres praguenses son de raíz checa [canon]. | Pasa a **General Matěj Rynda**: misma inicial y mismo papel. [corrección] |
| 8 | Blindado **Sokol-21**, «Grupo Blindado Sokol» | «Sokol» ya es **el blindado de Volskaya** en Varesk (documento d14 y prisionero Kirev, 21/1) [canon]. | El blindado praguense pasa a **Jestřáb-21** («azor») y el grupo, a **Grupo Blindado Jestřáb**. [corrección] |
| 9 | Camión **Tatra-P** | Tatra es una marca real y también una cordillera real. | Pasa a **camión Kolář vz.19**. [corrección] |
| 10 | Nomenclatura mezclada: «vz.», «M», «Granatwerfer», «PzB» | *Granatwerfer* y *Panzerbüchse* son términos alemanes, es decir, de la lengua de **Eisenmark** en el mundo. Además, «Koruna M21» aparecía como fusil corto **y** como subfusil. | Una sola norma: **vz.** (*vzor*, «modelo» en praguense) más el año. El nombre propio va primero cuando lo tiene. El subfusil conserva el nombre canónico **Mors**. Ver §6. [corrección] |
| 11 | Uniforme gris verdoso | El soldado praguense canónico lleva **capote negro largo**, pantalón gris y casco de ala ancha [canon, `prg13`]. | La **guerrera** de campaña es gris piedra o verde pizarra (ver la corrección 16); el **capote negro** se lleva encima con frío y lluvia (la silueta canónica del nivel 13), y el casco vz.20 «Koruna» sigue siendo de **ala ancha**. [corrección] |
| 12 | Guardia: azul petróleo y **granate**; caballería con detalles **granate** | El **granate** (`0x7a1a24`) es el color de ribete y bandera de **Eisenmark** [canon]. | Praga usa **amarillo corona** (`0xc8a030`) y **plata**. El granate queda prohibido en uniformes praguenses. [corrección] |
| 13 | «Praga tiene menos unidades que Volskaya» | La doctrina canónica de la Coalición incluye **infantería numerosa** [canon]. | Hay pocas tropas **de línea profesionales**, pero una **milicia territorial** numerosa por valles: pocas unidades caras y especializadas más levas baratas. [corrección] |
| 14 | Emblema: águila sosteniendo una corona | El águila de alas abiertas con corona remite a escudos reales de Estados existentes. | **Águila de las Coronas** (fauna canónica de la cordillera) **de perfil, con las alas plegadas, posada sobre** la corona de cuatro puntas. No la sostiene ni la abre. [corrección] |
| 16 | «Gris verdoso» como color general | La guerrera de **Volskaya** es oliva `0x68704e` [canon]: de lejos se confundirían. | La guerrera pasa a **gris piedra** o **verde pizarra oscuro**, más fría y más gris; la silueta la marcan el capote negro y el casco de ala ancha. [corrección] |
| 15 | Casco «Koruna M20» y armas con nombre distinto al documento de identidad | `PRAGA_FACCION.md` §7 ya proponía nombres (P/98, P/19, Sokolík P/21). | **Este documento manda** sobre los nombres de armas; `PRAGA_FACCION.md` §7 se actualiza. [corrección] |

---

## 1. Doctrina: Sistema Koruna de Guerra Combinada

Combina los tres principios de la propuesta con la doctrina canónica de la Coalición (movilidad ferroviaria, infantería numerosa y guerra de frontera):

1. **Conservar el terreno favorable** y obligar al enemigo a combatir donde le cuesta: pasos, valles y fuertes en roca.
2. **Concentrar las fuerzas móviles** en los puntos débiles del adversario. El **ferrocarril** lleva las reservas: tren blindado, vía estrecha de montaña.
3. **Combinar** infantería, artillería, caballería, blindados, zapadores, aviación y **dragones** sin depender de ninguno.

**Debilidad estructural:** industria ligera, sin la pesada de Eisenmark [canon].
- Fabrica armas de calidad, pero no repone pérdidas al ritmo de Eisenmark o Volskaya.
- Depende del carbón de Zheng-Hua [canon].

**Tres rasgos inconfundibles:**
1. **El soldado praguense.** No es un gigante: es un profesional bien equipado, acostumbrado a la montaña y con autonomía.
2. **El oficial praguense.** Tiene iniciativa táctica: recibe una misión y decide cómo cumplirla, siempre dentro de la intención del mando.
3. **El ejército praguense.** No gana por número ni por blindaje: gana cuando lleva al enemigo al terreno que preparó.

---

## 2. Organización

**Nombre oficial:** Ejército Principesco de Praga (**EPP**). El príncipe es su comandante supremo; la **Comandancia de Praga** gobierna las zonas de guerra [canon, nivel 13].

| Formación | Composición | Mando típico |
|---|---|---|
| Escuadra (*družstvo*) | 9–12 soldados | sargento |
| Sección (*četa*) | 3 escuadras | alférez o teniente |
| Compañía (*rota*) | 3–4 secciones | capitán |
| Batallón (*prapor*) | 3–4 compañías | mayor |
| Regimiento (*pluk*) | 2–3 batallones y apoyos | coronel |
| Brigada | 2–3 regimientos | general de brigada |
| División | 2–3 brigadas y artillería | general |

**Ramas:**
- Las cinco principales: **Infantería Principesca**, **Cuerpo Alpino de la Corona**, **Caballería Principesca**, **Artillería Principesca** e **Ingenieros Principescos**.
- Una rama propia de Aethrion: la **Orden de los Jinetes de la Corona** (dragones).
- Además: Ala Aérea Principesca, blindados, flotilla lacustre (lagos glaciares de Sedmá), Sanidad y Guardia de la Corona.
- La **Milicia Territorial** son reservistas por valle. Defienden su paso y no salen de su región.

---

## 3. Regimientos

### A. Infantería Principesca

| Regimiento | Nombre tradicional | Especialidad |
|---|---|---|
| 1.º | **Granaderos de la Casa de Pragendorf** (regimiento dinástico: lleva el nombre de la Casa reinante, no de la ciudad) | Infantería de línea · prestigio |
| 2.º | Fusileros del Vltara | Combate urbano |
| 3.º | Regimiento de Sedmá | Defensa y fuego de apoyo |
| 4.º | Cazadores del Bosque Norte | Exploración e infiltración (los bosques de la misión XII) |
| 5.º | Fusileros de San Corvus | Veteranos |
| 6.º | Regimiento de la Marca Fronteriza | Pasos y puestos aislados: meses de montaña, fama austera |
| 7.º | Granaderos de Koruna | Asalto y combate cercano · prestigio |

**Equipo:** fusil Praga vz.19, bayoneta larga vz.19, granadas, casco vz.20 «Koruna», guerrera gris piedra con capote negro. Pistola Praga vz.20 para oficiales y revólver Vlk vz.18 para suboficiales.

### B. Cuerpo Alpino de la Corona (Cazadores de las Coronas)

Es la rama más característica. Se selecciona por resistencia, orientación y capacidad de operar aislados. La patrona es **Santa Vesna** [santo canónico].

| Regimiento | Nombre | Función |
|---|---|---|
| 1.º Alpino | Águilas de Koruna | Montaña y reconocimiento |
| 2.º Alpino | Cazadores del Pico Zvon | Combate en altura |
| 3.º Alpino | Tiradores de los Lagos (Sedmá) | Infantería ligera |
| 4.º Alpino | Fusileros de la Nieve | Guerra invernal y esquí |
| 5.º Alpino | Guardia de los Pasos | Fuertes en roca y defensa |

**Equipo:**
- mochila compacta, cuerda, piolet, crampones y esquís;
- capa impermeable y polainas;
- fusil corto Koruna vz.21, fusil ametrallador Vlk vz.20 desmontable y mortero ligero;
- cañón de montaña **Vesna vz.15** de 65 mm, que se desarma en seis cargas de mula.

**Distintivo:** sombrero de fieltro con **pluma negra de águila de las Coronas**, en lugar del casco cuando no hay fuego de artillería.

### C. Caballería Principesca

La caballería sigue siendo útil en 1922 en los valles del Vltara y en las mesetas de Sedmá.

| Regimiento | Nombre | Función |
|---|---|---|
| 1.º Lanceros | Lanceros de Santa Vesna | Exploración y choque |
| 2.º Húsares | Húsares de Sedmá | Caballería ligera |
| 3.º Fusileros Montados | Fusileros Montados de Praga | Llegan a caballo y combaten a pie |
| 4.º Cazadores a caballo | Cazadores de la Meseta | Patrulla y persecución |
| 5.º Guardia | Guardia Montada Principesca | Escolta y ceremonial |

**Armamento:** carabina Praga vz.19K, sable curvo, pistola, lanza (en los lanceros) y fusil ametrallador en las unidades a pie.

En el RTS, los **Fusileros Montados** alternan entre movimiento montado y combate a pie, y usan los caballos para cambiar de posición.

### D. Artillería Principesca

No intenta igualar el volumen de Eisenmark: busca **llegar a donde la artillería pesada enemiga no opera cómoda**.

| Unidad | Pieza | Función |
|---|---|---|
| Baterías ligeras | Cañón de campaña **Praga vz.11**, 75 mm | Apoyo de infantería |
| Baterías alpinas | Cañón de montaña **Vesna vz.15**, 65 mm, desmontable | Montaña |
| Baterías pesadas | Obús **Hrad vz.14**, 105 mm | Fortificaciones |
| Baterías de asedio | Obús **Hrad vz.16**, 150 mm (pocas, y casi todas en Hrad-Koruna) | Posiciones fortificadas |
| Baterías antiaéreas | Cañón **Koruna vz.20**, 37 mm, de tiro rápido | Aviones y **dracos de Eisenmark** |
| Compañías de morteros | **Minomet vz.19**, 81 mm | Apoyo cercano |

### E. Orden de los Jinetes de la Corona [nueva, basada en el canon de los dragones de Praga]

- Jinetes nobles y montañeses que crían **dragones alpinos** de la cordillera. Es fauna canónica, y los dragones de guerra con jinete son praguenses [canon].
- **Organización:** «vuelos» de 3 dragones. La Orden entera no pasa de unos 40 animales de guerra.
- **Papel:** reconocimiento de pasos, ataque a columnas y enlace con los monasterios.
- **Debilidades:** son vulnerables a la antiaérea de Eisenmark y la cría es lentísima. Cada dragón perdido es una tragedia nacional.
- El dragón que dobla el cañón del tanque en la misión XIII es de la Orden [canon de la escena].

### F. Ingenieros Principescos

Esenciales para Koruna. Un regimiento tiene:
- compañías de zapadores, pontoneros y ferroviarios;
- unidades de demolición y secciones de reparación y recuperación;
- equipos de fortificación alpina, que aprendieron a excavar con los canteros de **Durn** [vecino neutral canónico].

**Herramientas:** pala plegable vz.20, pico, cargas de demolición, cizalla, sierra, puente desmontable y gato ferroviario.

**En el juego:** construyen parapetos, sacos terreros, alambradas, refugios, puentes y nidos de ametralladora.

---

## 4. Unidades especiales

### A. Guardia de la Corona

La unidad de más prestigio.
- **1.º Regimiento de Granaderos de la Corona:** guarnición de Hrad-Koruna y escolta del príncipe.
- **2.º Regimiento de Escolta:** escolta montada de autoridades.
- **Compañía de Tiradores de la Corona:** tiradores de precisión y protección de puestos de mando.

**Uniforme de gala:**
- dolmán **azul petróleo** con alamares de **plata** y vivos **amarillo corona**;
- chacó con la corona de cuatro puntas.

En campaña usan gris piedra y casco de acero.

### B. Cazadores de Frontera

- **Patrullas:** de 4 a 8 hombres.
- **Equipo:**
  - fusil corto y anteojo de observación;
  - prismáticos y mapas topográficos;
  - cargas de demolición.
- **Autonomía:** operan sin contacto con el grueso del ejército.

Su oficio es **encontrar** las posiciones enemigas, no sostenerlas.

### C. Regimiento de Asalto Koruna

- **Origen:** se creó en la primavera de 1922, después de las primeras derrotas frente a Eisenmark en la Marca Fronteriza.
- **Composición:**
  - granaderos de asalto;
  - equipos de fusil ametrallador Vlk;
  - tiradores con fusil corto;
  - zapadores de combate;
  - escuadras de lanzagranadas de fusil.
- **Misiones:** romper defensas, tomar edificios, limpiar túneles y recuperar fuertes.
- **Armamento:** son los que más usan el subfusil **Mors**.

### D. Sanidad Militar

- **Estructura:**
  - compañías sanitarias, camilleros alpinos y hospitales de campaña;
  - ambulancias y **trenes sanitarios** bajo el patronazgo de **Santa Alda** (sanación) [santo canónico].
- **En el FPS:**
  - el sanitario recupera heridos;
  - estabiliza a los compañeros caídos;
  - mantiene viva a la escuadra.

---

## 5. Blindados, vehículos y aviación

**Filosofía:** movilidad y fiabilidad antes que blindaje. Se evita el choque frontal con los carros pesados de Eisenmark.

| Vehículo | Tipo | Papel |
|---|---|---|
| **Carro ligero K-19** | Torreta giratoria con cañón de 37 mm o ametralladora, dos tripulantes | Apoyo de infantería |
| **Jestřáb-21** | Autoblindado de ruedas | Exploración, patrulla y escolta de convoyes |
| **Tren blindado clase Vltara** | Vagones artillados y de tropa | Defensa ferroviaria, transporte y artillería |
| **Camión Kolář vz.19** | Camión de 3 t | Tropas, víveres y munición |
| Tractor de artillería, moto de enlace, ambulancia y oruga de montaña | — | Apoyos |

**Ala Aérea Principesca:** biplanos de madera, tela y tubo de acero. Es pequeña; su valor real está en **observar** para la artillería y en ver los movimientos de Eisenmark en los valles.

| Escuadrón | Función |
|---|---|
| 1.º Halcón | Reconocimiento |
| 2.º Águila | Caza e interceptación |
| 3.º Azor | Bombardeo ligero |
| 4.º Cuervo | Observación de artillería |
| 5.º Cóndor | Enlace y transporte |

---

## 6. Arsenal (1888–1922)

**Norma:**
- *Nombre propio* (si lo tiene) + **vz.** (*vzor*, «modelo») + año de adopción.
- Ninguna designación es posterior a 1922.
- Los mecanismos se inspiran en armas históricas, pero los nombres son del mundo.

### Armas individuales

| Modelo | Tipo | Uso |
|---|---|---|
| **Praga vz.19** | Fusil de cerrojo, 5 cartuchos | Infantería |
| **Praga vz.19K** | Carabina | Caballería, artillería y oficiales |
| **Koruna vz.21** | Fusil corto | Alpinos y asalto |
| **Praga vz.20** | Pistola semiautomática | Oficiales |
| **Vlk vz.18** | Revólver | Suboficiales y tripulaciones |
| **Kordek vz.22** | Fusil de tirador con anteojo (lleva el nombre del general que lo impulsó) | Tiradores selectos |

### Ametralladoras y apoyo

| Modelo | Tipo | Rasgo |
|---|---|---|
| **Praga vz.18** | Ametralladora pesada | Trípode y refrigeración por agua; defensa de posiciones |
| **Vlk vz.20** | Fusil ametrallador | Acompaña a la escuadra |
| **Mors vz.21** | Subfusil | Combate urbano: el nombre «Mors» es canónico (nivel 13) |
| **Praga vz.22** | Ametralladora de montaña | Se desarma en tres cargas |
| **Minomet vz.19** | Mortero ligero, 81 mm | Apoyo indirecto |

### Antitanque

- **Kladivo vz.21** («martillo»): fusil antiblindaje de cerrojo, pesado. Lo usa un equipo de dos (tirador y proveedor), con pistola de servicio. Amenaza a blindados **ligeros** y puntos débiles; no perfora un carro pesado de Eisenmark de frente.
- **Cañón anticarro Koruna vz.20**, 37 mm: el mismo cañón que la antiaérea, sobre otra cureña.

### Granadas y equipo

- Granada defensiva Praga vz.19, granada ofensiva Koruna vz.20 y granada fumígena Vlk vz.21.
- Bayoneta vz.19, pala plegable vz.20, prismáticos Koruna vz.18 y máscara antigás vz.17.
- Brújula alpina vz.21.

### Equivalencias con el juego actual (nivel 13, `src/v25.js`)

| Hoy en el código (`sp13`) | Nombre canónico |
|---|---|
| `mosin` «fusilero praguense» (HUD «wz.29») | **Praga vz.19** |
| `stv` «tirador de Mors» | **Mors vz.21** |
| `bar` «ametrallador praguense» (RKM wz.28) | **Vlk vz.20** |
| oficial con rogatywka | oficial con **pistola Praga vz.20** |

---

## 7. Uniformes y paleta

Tiene que distinguirse de Eisenmark (hechtgrau azulado `0x4f6272` con ribetes granate [canon]) y de Volskaya (guerrera oliva `0x68704e` [canon, `VOLSK32.tunic`]).

| Elemento | Diseño | Color de referencia |
|---|---|---|
| Guerrera de campaña | **Gris piedra** o **verde pizarra oscuro** (no oliva) | `0x5e5c56` / `0x3e4a48` |
| Capote de línea [canon] | Negro largo | `0x1e1e20` |
| Pantalón [canon] | Gris | `0x4a4a4c` |
| Tropas alpinas | Verde pizarra y gris piedra, sombrero con pluma negra | `0x34403e` / `0x6a6a64` |
| Caballería | Verde oliva con vivos amarillo corona | `0x5a5a3a` + `0xc8a030` |
| Guardia de la Corona | Azul petróleo, plata y amarillo corona | `0x1e4650` + `0xc0c4c8` + `0xc8a030` |
| Casco | Acero gris, **vz.20 «Koruna», de ala ancha** [silueta canónica] | `0x5a5e5a` |
| Correaje | Cuero marrón oscuro | `0x3a2616` |
| Insignia | Corona de cuatro puntas | plata o amarillo |
| Emblema | Águila de las Coronas de perfil, con las alas plegadas, sobre la corona | — |
| **Prohibido** | Granate (es de Eisenmark), águilas de alas abiertas y cualquier escudo de Estados reales | — |

La **corona de cuatro puntas** representa los cuatro territorios históricos del Principado (Vltara, Sedmá, Bosque Norte y Marca Fronteriza) y, más en el fondo, las **Cuatro Coronas** de la cordillera, de las que los praguenses son custodios involuntarios.

---

## 8. Orden de batalla contra Eisenmark (1922)

**I Ejército Principesco · Frente Occidental (Marca Fronteriza)** — General **Aleksander Vrána**
- 1.ª División de Infantería de Praga
- 2.ª División de Infantería del Vltara
- 1.ª Brigada de Artillería
- 3.º Regimiento de Fusileros Montados
- Batallón de Ingenieros Principescos

**II Ejército Alpino · Frente de las Cuatro Coronas** (contra Eisenmark y, en la vertiente norte, contra Volskaya) — General **Matěj Rynda**
- 1.ª Brigada Alpina Koruna
- 2.ª Brigada Alpina del Pico Zvon
- 3.ª Brigada de Cazadores de Montaña
- Regimiento de Artillería Alpina
- Batallón de Zapadores de Altura
- Un vuelo de la Orden de los Jinetes de la Corona

**III Ejército Móvil · Reserva Principesca** (concentrada sobre la red ferroviaria de Praga) — General **Jan Kordek**
- 1.ª Brigada de Caballería
- 2.ª Brigada de Fusileros Montados
- Grupo Blindado Jestřáb
- Regimiento de Artillería Motorizada
- Ala Aérea de Reconocimiento
- Trenes blindados clase Vltara

Son formaciones propuestas; no reemplazan efectivos fijados antes.

---

## 9. Traducción al FPS y al RTS

| Clase jugable | Unidad de lore | Función | En el código hoy |
|---|---|---|---|
| Fusilero | Infantería Principesca | Línea | `sp13('mosin')` |
| Asalto | Regimiento de Asalto Koruna | Ataque urbano | `sp13('stv')` (Mors) |
| Zapador | Ingenieros Principescos | Construir y demoler | — |
| Apoyo | Ametralladores Vlk | Supresión | `sp13('bar')` |
| Médico | Sanidad Militar | Recuperación | — |
| Tirador | Cazadores de Frontera | Reconocimiento | — |
| Antitanque | Equipo Kladivo | Contra blindados ligeros | — |
| Alpino | Cuerpo Alpino de la Corona | Montaña | — |
| Caballería | Lanceros de Santa Vesna / Fusileros Montados | Flanqueo | — |
| Jinete de dragón | Orden de los Jinetes de la Corona | Reconocimiento y ataque aéreo | escena del dragón (misión XIII) |
| Oficial | Estado Mayor | Órdenes y coordinación | `role:'off'` |

**En el RTS:**
- Praga tiene **pocas unidades profesionales caras** y una **milicia territorial barata** que solo combate en su región.
- **Alpinos:** bonificación en pendientes y nieve.
- **Zapadores:** construyen defensas más rápido y más resistentes.
- **Fusileros Montados:** cambian entre ir a caballo y combatir a pie.
- **Dragones:** potentes pero irreemplazables.
- **Bonificación de terreno preparado:** las posiciones construidas antes del combate dan defensa extra a cualquier unidad praguense.

---

## 10. Pendientes para el código

1. Nivel 13 (`src/v25.js`): renombrar los textos `k8n`/HUD con las equivalencias de §6.
2. Uniformes nuevos:
   - la guerrera gris piedra bajo el capote negro;
   - el sombrero alpino con pluma;
   - el dolmán de la Guardia.
3. Modelos y armas:
   - el fusil antiblindaje Kladivo;
   - el cañón de montaña Vesna desmontable, con mula.
