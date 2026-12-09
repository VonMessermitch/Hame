# OPERACIÓN KORUNA IV — «EL REINO BAJO LA CORONA»

**Campaña de Praga · Nivel 22 · `Aethrion_Koruna_IV.html` (build: `kd/tools/build_kd.py`)**

**Estado:** versión 1.

Fusiona la propuesta del usuario (diciembre de 2026) con el canon fijado en:

| Documento | Qué aporta |
|---|---|
| `docs/PRAGA_FACCION.md` | Facción |
| `docs/PRAGA_EJERCITO.md` | Ejército |
| `docs/PRAGA_ARSENAL.md` | Arsenal |
| `docs/EISENMARK_FACCION.md` | Eisenmark |
| `iron-v1-demo/ai/biology/species.js` | Especie |
| `iron-v1-demo/ai/culture/culture.js` | Cultura y santos |
| `iron-v1-demo/ai/environment/*.js` | Clima, fauna y astronomía |

**Marcas:**

| Marca | Qué indica |
|---|---|
| [canon] | Ya existía en el canon |
| [propuesta] | Nace en este documento |
| [fusión] | Une dos versiones |
| [corrección] | Ajusta algo para que no choque con el canon |

**Género:** expedición militar, terror arqueológico, fantasía industrial, supervivencia y combate táctico.

**Escuadra:** cuatro comandos alpinos praguenses.

**Lugar:** Cordillera de las Cuatro Coronas, sector oriental del macizo de Kor-Draun, del lado praguense de la frontera disputada con Volskaya.

---

## 0. Correcciones y fusiones

| # | Propuesta | Choque con el canon | Resolución |
|---|---|---|---|
| 1 | **Teniente Jan Kordek** | **Jan Kordek** ya es el general del III Ejército Móvil, y el fusil Štern vz.22T lleva su apodo [canon, `PRAGA_EJERCITO.md`]. | **Teniente Tomáš Kordek**, **hijo del general**. Se mantiene el apellido y se gana drama: el Estado Mayor manda al hijo del general a una misión que no existe en los papeles. [fusión] |
| 2 | Keller «de Moravia», Krüger «de Silesia», Vetter «de Bohemia» | Las tres son regiones reales. Los nombres son germánicos, y la llanura praguense tiene nombres de sonido checo [canon, `culture.js`: `pragense_llanura`]. | Se usa la geografía de Praga. La **Marca Fronteriza** es de población mixta: hay oficiales de Eisenmark nacidos en Praga [canon]. Ahí encaja un apellido germánico. Quedan:<br>• **Sargento primero Arnošt «Ernst» Keller**, de la Marca Fronteriza (su madre lo llamaba Ernst).<br>• **Cabo Emil Kryger**, de las Mesetas de Sedmá, hijo de un fundidor de Hutě Sedmá.<br>• **Fusilero de primera Lukáš Vetr**, del Bosque Norte, hijo de un guardabosques. [corrección] |
| 3 | **Bufanda granate oscura** | El granate es de Eisenmark y está prohibido en Praga [canon, `PRAGA_EJERCITO.md` §7]. | Bufanda **gris carbón con una franja amarilla corona**, el distintivo de oficial de la sección. [corrección] |
| 4 | **Casco Koruna M20**, prismáticos **Koruna M18**, pala **M20**, granadas **Vlk M20** | La «M» desapareció del sistema de nombres [canon, `PRAGA_ARSENAL.md` §1]. | **Casco vz.20 «Koruna»**, **prismáticos Koruna vz.18**, **pala vz.20**, **granadas Vlk vz.20** y **bayoneta vz.19**. [corrección] |
| 5 | Pantalón **gris verdoso** | El verde oliva es de Volskaya (`0x68704e`). | **Gris piedra** `0x5e5c56`, con guerrera alpina **verde pizarra** `0x3e4a48` [canon]. [corrección] |
| 6 | Artefacto «trasladado a **Pragendorf**»; «estación de **Pragendorf**» | *Pragendorf* es el nombre que usa Eisenmark para Praga [canon]. Un praguense nunca diría así. | El destino es el **archivo de Estado de Hrad-Koruna**, en la ciudad alta de Praga. La radio es de la «**estación Hrad-Koruna**». Que alguien diga «Pragendorf» queda como detalle para un personaje de Eisenmark. [corrección] |
| 7 | Patrulla del «**5.º Regimiento de la Frontera**» | Ese regimiento no existe. Sí existen el **5.º Alpino «Guardia de los Pasos»** y los Cazadores de Frontera [canon]. | La patrulla perdida en 1921 era de la **Guardia de los Pasos (5.º Alpino)**. [corrección] |
| 8 | La placa «que no corresponde a ningún regimiento conocido» | Hay que darle un sentido. | Es una placa praguense de la **expedición de 1881**: la del **Pacto de la Campana Silenciosa** con Zheng-Hua, que nunca figuró en los registros [canon del Pacto, `PRAGA_FACCION.md`]. El Estado Mayor sabe más de lo que dice. [fusión] |
| 9 | Orun: «ascendencia humana», «ojos más grandes, orejas distintas», «no son elfos ni enanos independientes» | Encaja perfecto con el canon biológico. Aethrion tiene **una sola especie**, *Homo sapienselfwer*, con cuatro componentes: dúnedain, rhûn, sangre élfica y **enano** [canon, `species.js`]. | Los de Orun son una **población antigua con el componente enano llevado al extremo** (densidad ósea, estabilidad articular y **sensibilidad vibratoria**) y alta **sensibilidad arcana** (componente élfico). Eso explica su arquitectura sin argamasa, sus ojos grandes y por qué su tecnología **se maneja por vibración**. [fusión] |
| 10 | «Resonancia» bajo las Cuatro Coronas | El canon ya tiene el **Aether** de las Coronas y el **Pacto de la Campana Silenciosa** de 1881, firmado en el monasterio de Zvon [canon]. Además, las lunas **Auralis** y **Veyra** están en **resonancia 2:1** [canon, `astronomy.js`]. | El Corazón de Orun es una **máquina de Aether**. Su ciclo sigue la resonancia 2:1 de las lunas. Por eso la radio del epílogo funciona cuando las dos lunas están arriba. La «Campana Silenciosa» del Pacto era, en realidad, el nombre monástico del Corazón. [fusión] |
| 11 | Drakhar «emparentado con los dracos» | Fauna canónica de las Coronas: **dragones alpinos** [canon, `climate.js`]. | El Drakhar es un **linaje cavernario de los dragones alpinos**, aislado bajo tierra: anfibio, casi ciego y **caza por vibración**. [fusión] |
| 12 | Santos | No está en la propuesta. | Bajo tierra los soldados rezan a **San Ogmar** (mineros y derrumbes). Los alpinos invocan a **Santa Vesna**, su patrona. A los muertos se los encomienda a **San Corvus** [canon]. En Aethrion no hay Jesucristo. |
| 13 | Expedición «colonial» | Praga no es una potencia colonial. | El tono es de **expedición militar de montaña**. Los guías de la expedición de 1921 eran **canteros de Durn**, el pueblo neutral de canteras y túneles que enseñó a excavar a Praga [canon]. [corrección] |
| 14 | Explorador de Eisenmark | No está en la propuesta. | Lleva el uniforme gris lucio `0x4f6272` con granate y el fusil **Ew-R9**, sin águilas [canon, `EISENMARK_FACCION.md`]. Su nota confirma el canon: «Eisenmark no viene solo por los pasos y las vías: viene por lo que hay **debajo**». |
| 15 | Kordek armado con «Praga vz. 19» y una pistola | Correcto. | Lleva **Praga vz.19** (5 + 40) y **pistola Praga vz.20** (8 + 24), con los valores de `PRAGA_ARSENAL.md` §7. Keller y Kryger llevan **vz.19C**; Vetr, **Koruna vz.21A**. |

---

## 1. El lore: lo que hay bajo las Cuatro Coronas

### 1.1 Kor-Draun, la Ciudad de las Siete Profundidades

Antes de que existieran Eisenmark, Praga, Volskaya o Zheng-Hua, el interior de las Cuatro Coronas lo habitó el **Reino de Orun**.

| Quién los nombra | Cómo los llama |
|---|---|
| Archivos praguenses | **Primeros Arquitectos** |
| Monasterios de montaña | **Hombres de la Piedra Profunda** |
| Canteros de Durn | «los que oían la roca» [propuesta] |

**Etimología popular** [propuesta]: los monjes de Zvon sostienen que *Koruna*, la «corona» praguense, viene de *Kor-Orun*. Los filólogos de Hrad-Koruna lo niegan en público.

| Nivel | Nombre | Función | Sector del juego |
|---|---|---|---|
| I | La Puerta de los Reyes | Acceso y defensa exterior | B |
| II | Los Barrios del Eco | Viviendas y mercados | C |
| III | La Avenida de los Talladores | Talleres y manufactura | (vista desde C; transición) |
| IV | La Guardia de Piedra | Cuarteles y arsenales | D |
| V | El Lago Negro | Agua, transporte y energía | E |
| VI | Los Sepulcros Reales | Necrópolis y templos | F |
| VII | La Cámara del Origen | El Corazón de Orun | G |

**La ciudad no está del todo muerta:**
- quedan luces minerales;
- hay compuertas que todavía responden;
- los canales tienen agua;
- se oyen golpes lejanos, piedras que se corren y algo que respira detrás de las paredes.

### 1.2 Por qué Praga manda una expedición

1. **1921.** Desaparece una patrulla de la **Guardia de los Pasos** cerca del glaciar de Kor-Draun.
2. **Tres semanas después.** Un pastor encuentra a uno de los soldados. Tiene quemaduras en las manos, heridas de piedra y una **placa de 1881** (corrección 8). Muere diciendo: «**La ciudad todavía tiene rey.**»
3. **Detrás de un derrumbe.** Un equipo geológico con canteros de Durn encuentra un relieve con cuatro coronas y la inscripción «**EL CORAZÓN DE ORUN**».
4. **El temor de Praga:**
   - Eisenmark llega primero. El canon dice que viene «por lo que hay debajo».
   - Zheng-Hua reclama su parte por el Pacto de 1881.
5. **La respuesta: Operación Koruna IV.** Las tres expediciones anteriores fueron:
   - Koruna I, en 1881, la del Pacto;
   - Koruna II, en 1904, que nunca volvió;
   - Koruna III, en 1921, la de la Guardia de los Pasos. [propuesta]

### 1.3 El Corazón de Orun

| Campo | Valor |
|---|---|
| Nombre completo | Núcleo de Resonancia de Orun |
| Clasificación praguense | **ARQ-04 / Artefacto de Koruna** |
| Nombre monástico | «La Campana Silenciosa» (corrección 10) |
| Composición | Metal desconocido, cristales oscuros, anillos concéntricos y cuatro elementos simétricos |
| Propiedades | Emite vibraciones de baja frecuencia, mantiene activos los mecanismos y la luz, y reconoce patrones de sonido y movimiento. Su ciclo sigue la **resonancia 2:1 de Auralis y Veyra**. |
| Lo que NO es | Una piedra mágica o una simple fuente de energía. Es una **máquina**, y su función real sigue sin conocerse. |

**Hilo hacia el futuro:**
- Es un nodo de una **red** de máquinas bajo el continente.
- Hay otras ciudades:
  - una bajo Eisenmark;
  - una bajo el oriente de Zheng-Hua;
  - una tercera con un símbolo anterior a las propias Coronas.
- La guerra de la superficie se vuelve una guerra por lo que hay **debajo**.

### 1.4 Referencia visual (usuario)

![Kor-Draun, la Ciudad de las Siete Profundidades](img/koruna_iv_kor_draun.png)

**Lo que se toma de la imagen:**
- La ciudad baja en terrazas hacia el **Lago Negro**, con **viaductos de muchos arcos**, una plaza con estatua y fuente, y cúpulas.
- Al fondo, la **ciudadela con el emblema azul**: el rumbo de la Cámara del Origen y el hito visual desde los Barrios del Eco.
- Una cascada.
- El **mirador del campamento**, con estatuas encapuchadas armadas con lanza: el primer plano panorámico del sector C.
- La luz cálida de Aether mezclada con la luz mineral azul, y la niebla baja.

**Ajustes de canon:**
- Los estandartes son **de Orun**, de rojo desvaído o terracota con cuatro coronas: no son praguenses ni del granate de Eisenmark.
- El **águila de alas abiertas** del encabezado no se usa: el emblema de Praga es el águila de perfil con las alas plegadas [canon, `PRAGA_EJERCITO.md` §7].
- La silueta del lago es una **barcaza antigua de Orun** semihundida, no un submarino.

### 1.5 Plano de Kor-Draun (usuario)

![Plano de Kor-Draun](img/koruna_iv_mapa.png)

**Distribución, con el norte arriba y unos 500 m de ancho:**

| Sector | Ubicación en el plano |
|---|---|
| **A · Campamento alpino** | SO, exterior |
| **B · Puerta de los Reyes** | Al NE de A |
| **C · Barrios del Eco** | Centro-oeste |
| **D · Cuarteles** | NO |
| **E · Lago Negro** | Centro-este, con una isla |
| **F · Sepulcros Reales** | SE |
| **G · Cámara del Origen** | N, ciudadela de anillos concéntricos, jefe |

**Ruta recomendada:**
1. Por el borde oeste hasta D.
2. Por los viaductos del norte y del este hasta F.
3. Hacia G.

**Niveles:** el recuadro muestra los niveles I–VII apilados en vertical. En el juego cada sector va a una altura distinta, con terrazas y rampas.

---

## 2. Sección de Exploración Especial n.º 4 — «Destacamento Koruna»

Pertenece al 1.º Alpino **«Águilas de Koruna»**, del Cuerpo Alpino de la Corona [canon], y depende del II Ejército Alpino del general Matěj Rynda [canon].

| | **Tte. Tomáš Kordek** (jugador) | **Sgto. 1.º Arnošt «Ernst» Keller** | **Cabo Emil Kryger** | **Fus. 1.ª Lukáš Vetr** |
|---|---|---|---|---|
| Edad | 31 | 38 | 27 | 24 |
| Origen | Praga, ciudad alta. Hijo del general Jan Kordek | Marca Fronteriza | Mesetas de Sedmá, hijo de un fundidor | Bosque Norte, hijo de un guardabosques |
| Función | Mando, exploración y cuaderno | Seguridad y combate cercano | Zapador, mecanismos y demoliciones | Explorador, tirador y observador |
| Arma | Praga vz.19 + pistola vz.20 | Praga vz.19C + vz.20, bayoneta larga y 2 granadas Vlk vz.20 | Praga vz.19C + vz.20 | Koruna vz.21A + vz.20 |
| Casco vz.20 | Limpio | Abollado | Con marcas de herramienta | Con funda de tela |
| Mochila | Mapas y documentos | Munición y cuerda | Herramientas | Equipo liviano |
| Accesorio | Prismáticos y bufanda gris con franja amarilla | Silbato | Pala vz.20 y martillo | Prismáticos |
| Silueta | De oficial | Robusta | Cargada | Liviana |
| Rasgos | Reservado y observador; copia toda inscripción en su cuaderno | Sarcástico y protector; no cree en fantasmas pero respeta a quien sí | Curioso; **claustrofóbico** y lo esconde | Curioso e impulsivo; esconde el miedo haciendo preguntas |
| Perfil de IA | Control, órdenes y memoria de los hallazgos | Seguridad alta, miedo bajo, protección alta | Curiosidad alta y agresividad baja; tareas de mecanismo | Percepción alta; tiende a separarse |

**Frases canónicas:**
- **Keller:**
  - «Las montañas no matan hombres. Los hombres que creen conocerlas, sí.»
  - «Teniente, si esa puerta vuelve a moverse, yo no pienso preguntarle qué quiere.»
- **Kryger:**
  - «No hay mortero. Las piedras encajan como si hubieran crecido juntas.»
  - «No toques esa palanca, Keller.»
- **Vetr:**
  - «¿Cuánto tiempo cree que lleva ahí abajo, mi teniente?»
  - «Sargento, hay huellas. No son nuestras.»

**Variables de IA** (AUCE): personalidad, moral, fatiga, heridas, memoria, confianza, munición individual, percepción y objetivos propios. Las implementa `kd/src/kd_escuadra.js`.

---

## 3. Análisis de los enemigos según el lore

**Regla madre** [fusión con `species.js`]: la civilización de Orun **oía la roca**. Toda su tecnología, incluidos sus guardianes, se activa con la **vibración**. Por eso:
1. **El silencio es una mecánica.** Disparar, recargar o correr genera ruido (`KD.M.noise`), y el ruido despierta y atrae a los guardianes. El oído pesa más que la vista.
2. **La bayoneta pesa.** Un cuchillo o una estocada no despierta una cámara; una ráfaga sí.
3. **El Corazón sincroniza todo.** Mientras está en su lugar, los guardianes duermen. Al tocarlo, la ciudad «despierta» (la retirada).

| Enemigo | Qué es en el lore | Por qué encaja | Cómo pelea | Punto débil | Correcciones |
|---|---|---|---|---|---|
| **Vigía de Orun** | **Constructo** de placas de piedra unidas por un núcleo de resonancia. No es un cadáver: es una máquina de guardia, como una cerradura que camina. | Arquitectura sin argamasa y piedras «que crecieron juntas». Es la misma técnica aplicada a un cuerpo. | Lento y pesado: empuja, derriba y tira columnas. Antes de moverse queda inmóvil y gira la cabeza. | **Juntas** y **núcleo** (la grieta del pecho, con brillo azulado). Las placas hacen rebotar las balas. | Ninguna. Se fija que no está vivo, para que se lo pueda destruir sin culpa y para distinguirlo del Durmiente. |
| **Durmiente de la Guardia** | Soldado de Orun **preservado dentro de su armadura ceremonial** y movido por la resonancia: un cuerpo usado por la máquina. | Ejército profesional por cohortes, con juramentos y relieves. La formación arrodillada que no ataca son los que **juraron velar**. | Patrulla de a pares, protege accesos, se repliega y finge inmovilidad. Lleva escudo, lanza o espada corta. | Más rápido y frágil que el Vigía. Cuello y axilas. | **Metal «verdoso»** = bronce oxidado de Orun: cobre de las Coronas con aleación desconocida. No se confunde con el verde de Volskaya porque es pátina, no paño. |
| **Desollado** (apodo de la tropa) · **Remanente** (lore) | **Descendientes de los que no evacuaron.** Generaciones en la oscuridad los volvieron pálidos, delgados y casi ciegos, con la sensibilidad vibratoria al máximo. | Las placas con nombres de niños: no todos se fueron. Son la tragedia humana de Orun, no monstruos externos. | Rápidos y frágiles; cazan en grupos de 3 a 5 y flanquean. A veces **solo observan** desde un balcón y se van. | Débiles al fuego directo, pero los delata el ruido propio: corren descalzos sobre la piedra. | La propuesta los llamaba «criaturas adaptadas». Se define que son **humanos de la misma especie** (canon: una sola especie). Los soldados no lo saben, y eso pesa en la escena de los sepulcros. [corrección] |
| **Drakhar de las Profundidades** | **Linaje cavernario de los dragones alpinos** [canon de fauna]: anfibio, ciego en la práctica y cazador por vibración en el agua. | Los dragones alpinos anidan en las Coronas en ruinas [canon]. Una rama que bajó al lago y quedó aislada. | No es un jefe. Emerge, embiste el puente y persigue. **Casi invulnerable**: se huye de él. | Ninguno práctico. Los disparos solo lo distraen un instante. | «Emparentado con los dracos» pasa a «**con los dragones alpinos**»: los dracos de combate montados son los de la guerra aérea [fusión]. |
| **Mariscal sin Rostro** | El último comandante de la Guardia Real, **fundido con su armadura** por la resonancia. El Corazón lo mantiene «en servicio». La corona rota indica que fue **regente**: «la ciudad todavía tiene rey». | Explica la frase del moribundo de 1921 y por qué la ciudad no está muerta. | Lento e inteligente; no grita ni corre. Escudo monumental y espada de piedra y metal. Tiene cuatro fases: despertar, persecución, derrumbe y retirada. | **Juntas de las placas** (Kryger lo descubre). Matarlo es opcional: el objetivo es escapar con el Corazón. | Ninguna de fondo. Mide unos 3,2 m: grande, pero dentro de lo humano extremo para un Orun con armadura. |

**Lo que se descartó** de las referencias para no romper el tono:
- esqueletos;
- zombis;
- magos;
- elfos y enanos como especies separadas: en el canon son **componentes** de una sola especie.

**Fantasmas, no.** La única «voz» es la de la máquina.

---

## 4. Estructura de la misión (como se implementa)

| Sector | Nombre | Contenido | Ritmo |
|---|---|---|---|
| Prólogo | Campamento avanzado Koruna IV (04:40, −8 °C, 2.850 m) | Tormenta, radio cortada, orden sellada del capitán Slando, aviso de la patrulla de Eisenmark | Calma tensa |
| A | La Boca de la Montaña | Pendiente nevada, campamento abandonado, huellas, arco de las cuatro figuras, explorador muerto de Eisenmark | Exploración |
| B | La Puerta de los Reyes | Puerta de 30 m, columnas y estatua del rey; **3 Vigías**; columna caída; la puerta se cierra | Primer combate corto |
| C | Los Barrios del Eco | **Ciudad en una caverna**; fuente que cae hacia arriba (anomalía de Aether); 3 documentos | Revelación y exploración |
| D | La Guardia de Piedra | Cuarteles; **Durmientes** de a pares; formación arrodillada pasiva | Sigilo y combate |
| E | El Lago Negro | Puentes, bombeo o compuerta (Kryger), nota de Eisenmark, **Drakhar** | Huida |
| F | Los Sepulcros Reales | Necrópolis, placas con nombres de niños, revelación de la **evacuación** | Silencio |
| G | La Cámara del Origen | El Corazón; las estatuas giran; **Mariscal**, 4 fases | Clímax |
| Retirada | La ciudad despierta | Luces en cadena, puertas, Vigías; **Keller atrapado** (3 opciones) | Persecución |
| Epílogo | Superficie, 19:35, Auralis y Veyra | Cuaderno, radio de Hrad-Koruna y la voz: «La cuarta corona… ha regresado.» | Cierre |

**El cuaderno de Kordek:**
- copia las inscripciones;
- guarda los documentos;
- registra las decisiones;
- es el registro de la expedición y el texto del informe final.

**Finales:**

| Final | Condición | Resultado |
|---|---|---|
| **A · La expedición completa** | Vuelven los cuatro con el Corazón | Praga abre una etapa de investigación en Hrad-Koruna |
| **B · El precio de Koruna** | Un comando queda atrás | Se recupera el Corazón y la sección queda herida |
| **C · La cuarta corona** | Escapan sin el Corazón | La red de Orun se activa bajo toda la cordillera |

---

## 5. Canon nuevo que fija esta misión

1. **Orun** es una población antigua de *Homo sapienselfwer* con componente enano extremo y sensibilidad arcana. No es otra especie.
2. **Kor-Draun** tiene siete niveles y fue **evacuada**, no conquistada.
3. **El Corazón de Orun** (ARQ-04):
   - es la «Campana Silenciosa» del Pacto de 1881;
   - sigue la resonancia 2:1 de las lunas.
4. **Expediciones:** hubo **cuatro expediciones Koruna** (1881, 1904, 1921 y 1922).
5. **Tecnología de Orun:** responde a la **vibración**. En sus ciudades, el silencio es supervivencia.
6. **Remanentes:** existen, y son descendientes humanos de Orun.
7. **El Drakhar** es un linaje cavernario de los dragones alpinos.
8. **El teniente Tomáš Kordek** es el hijo del general Jan Kordek.
9. **Lo que viene:** Eisenmark prepara su propia expedición, y hay otras ciudades bajo Eisenmark y bajo Zheng-Hua.

---

## 6. Estado de la implementación (v1, diciembre de 2026)

**Archivos y comandos:**
- Build: `python3 kd/tools/build_kd.py` genera `Aethrion_Koruna_IV.html`, el nivel XXII.
- Módulos, en orden de carga: `kd_datos` → `kd_mundo` → `kd_escuadra` → `kd_criaturas` → `kd_mision`.

**Funciona** (probado en Playwright, sin errores de página):
- Los 9 sectores: prólogo, A–G y retirada, más el epílogo, con checkpoints.
- La escuadra con órdenes (`O` o el botón ESCU).
- El cuerpo a cuerpo: estocada `F`, culatazo `H`, empujón `J` y bloqueo `K`.
- El daño por zona: la bala rebota en las placas y daña en juntas y núcleo.
- La percepción por vibración: disparar despierta a los guardianes; caminar, no.
- El Mariscal, con sus 4 fases.
- El Drakhar en el puente.
- El cuaderno (`N`) y las bengalas (`B`).
- El final A, probado de punta a punta.

**Pendiente:**
- **Visual:** la ciudad se ve oscura y plana, todavía lejos de la imagen de referencia; hay que ganar monumentalidad.
- **Plano:** G quedó al sur de F en lugar de al norte, y la retirada sale por un túnel al este, no por B y A.
- **Sin probar de punta a punta:** los finales B y C, las escaleras y puentes colgantes de G, y la fase 3 del jefe (la reunión de la escuadra).
- **Falta agregar:** botiquines, cajas de munición, marcadores de mecanismo y puerta, y ambiente sonoro propio.
- **Rendimiento:** el sector C llega a unos 150 draw calls, en el límite del presupuesto para el Moto G84.

### 6.1 Correcciones y agregados (diciembre de 2026, segunda tanda)

**Errores corregidos:**
- **B → C.** La pared del fondo de la caverna de C no tenía hueco para el túnel de entrada. Al cargarse C aparecía una pared invisible de 244 × 78 m que frenaba al jugador después de cruzar la Puerta de los Reyes. Además:
  - cruzar ahora cuenta desde cualquier punto pasando las hojas de la puerta;
  - el objetivo pasa a «Seguí el túnel hacia los Barrios del Eco».
- **Puente sur del Lago Negro.** Entre la escalera (y 1,8) y el tablero quedaba un hueco de 3 m. El jugador caía al agua y quedaba frente a un escalón de 1,8 m imposible de subir. Ahora el tablero llega hasta la escalera.
- **Paso de la escuadra.** El cálculo de paso de la escuadra (`W.walk`) acepta la altura de los pies, así que los soldados pueden caminar sobre losas, tableros y puentes. Antes los bloqueaban como si fueran muros.

**Agregados:**
- **Vigías de B como estatuas.** Mientras duermen están sobre zócalos con inscripción, con las manos en el pomo de una espada de piedra clavada delante, la cabeza gacha y el núcleo apagado. Al despertar la piedra se resquebraja (polvo y crujido), el núcleo se enciende y bajan del pedestal.
- **Esqueleto de la escuadra.** La locomoción usa la del motor v50 (`anim_v50` LOCO50 + `loco2_v50` LOCO2):
  - pierna completa: muslo, rodilla, tobillo, talón y punta;
  - pies anclados sin patinar y peso del equipo;
  - fusil empuñado con IK y recarga;
  - el tiro sale de la boca real del arma.

  Las acciones propias siguen con las poses de la escuadra: bayoneta, culatazo, granada, caída, tareas y gestos de Keller.
- **Patrulla de Eisenmark** (`kd/src/kd_botin.js`). Hay 7 cadáveres de tropa canónica de Eisenmark (Jäger, Pionier, Unteroffizier y Sturmtrupp), repartidos en C, D, E y F. Se registran con [E].
  - **Peines de 7,4 mm Koruna con el sello «Koruna III · 1921».** La patrulla saqueó el depósito de la expedición anterior, por eso sirven para el Praga vz.19.
  - **Tambores de MP 22.** Se guardan hasta tener el arma.
  - **Antes del jefe (F):** un Sturmtrupp con su **MP 22 de tambor** y una **bolsa con 6 granadas de mango**.

  Con el subfusil, el cambio de arma rota entre fusil, MP 22 y pistola. Las granadas se lanzan con GRA o G, dañan a las criaturas de Orun y hacen ruido, así que despiertan a lo que duerme cerca.
