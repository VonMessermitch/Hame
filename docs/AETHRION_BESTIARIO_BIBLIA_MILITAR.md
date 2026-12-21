# AETHRION — BESTIARIO UNIVERSAL Y BIBLIA MILITAR

**Edición fundacional, versión 1 (diciembre de 2026).** Enciclopedia histórica, biológica y militar de Aethrion, pensada como recurso para las futuras campañas del FPS, el RTS y el modo Black Sky.

Sale de la propuesta del usuario «Aethrion 1909–1929 · Bestiario universal y biblia militar», cruzada con el canon que ya existe en el repo.

**Fuentes del canon:**

| Fuente | Qué fija |
|---|---|
| `iron-v1-demo/ai/biology/species.js` | Una sola especie humana: *Homo sapienselfwer*, con cuatro componentes |
| `iron-v1-demo/ai/culture/culture.js` | Etnias, facciones, neutrales, Fe del Hacedor, santos, Guerra de Orvek |
| `iron-v1-demo/ai/environment/astronomy.js` y `climate.js` | Dos soles (Aster y Eiren), dos lunas (Auralis y Veyra), año de 410 días, biomas |
| `README.md` §4 y el historial por versión | Crónica del Nilo (1909), criaturas ya en el juego, ids de código |
| `docs/EISENMARK_FACCION.md` | Eisenmark, dracos del Drachenhorst, Drachenjäger |
| `docs/PRAGA_FACCION.md`, `PRAGA_EJERCITO.md`, `PRAGA_ARSENAL.md` | Praga, Cuatro Coronas, Pacto de 1881, Orden de los Jinetes de la Corona |
| `docs/PRAGA_KORUNA_IV.md` | Orun, Kor-Draun, constructos de resonancia, Drakhar, Remanentes |
| `docs/BLACK_SKY_BIBLIA.md` | La Fractura, ámbar lunar, Engendros |

**Marcas:**

| Marca | Qué indica |
|---|---|
| **[canon]** | Ya está en el juego, en sus datos o en un documento de canon |
| **[propuesta]** | Nace en este documento a partir de la propuesta del usuario |
| **[fusión]** | Une la propuesta con algo que ya existía |
| **[corrección]** | Un punto de la propuesta que chocaba con el canon y se ajustó |
| **[abierto]** | Queda sin decidir a propósito, para una campaña futura |

---

## 0. Correcciones a la propuesta (qué se cambió y por qué)

| # | Propuesta original | Choque con el canon o problema | Resolución |
|---|---|---|---|
| 1 | Nombres **orco, trasgo, genglock, hurlock, gorlock** | El usuario pidió no copiarlos: *genlock* y *hurlock* son nombres de otra franquicia, y *orco* y *trasgo* son genéricos. Pero el juego ya los usa en textos e ids de código (`orcoH`, `orcoE`, `trasgo`, `genglock`, `gorlock`, `hurlock`) [canon]. | Cada pueblo recibe un **nombre propio en el mundo** (§5–§6). Las palabras viejas quedan como **exónimos vulgares** de la tropa humana, igual que «Pragendorf» para Praga: un soldado dice «orco», un naturalista dice «ghârn». Los ids de código no se tocan. [corrección] |
| 2 | **Lirio** como recurso energético | Es el nombre y el concepto de un material de otra franquicia. Además, el canon ya tiene el **Aether** de las Cuatro Coronas y el Corazón de Orun como «máquina de Aether» [canon]. | La «esencia de Aethrion» **es el Aether** [canon]. Su forma mineral explotable se llama **aetherita** (§2). El Corazón de Orun, la luz mineral azul de Kor-Draun y el Pacto de 1881 pasan a ser la misma historia. [fusión] |
| 3 | *Homo orcus*, *Homo orcus cavernalis*, *Homo minor subterraneus* | El canon dice que Aethrion tiene **una sola especie humana**, *Homo sapienselfwer* [canon, `species.js`]. Si los orcos fueran *Homo*, serían humanos. | Los pueblos orcoides son un **linaje paralelo**, de otro género: *Gharnus*. Los trasgos, de otro más: *Kirrikus*. Comparten un antepasado muy remoto con los humanos, pero **no hay híbridos**. [corrección] |
| 4 | «No existen enanos» | `species.js` tiene un componente genético llamado «Enano» (densidad ósea, sensibilidad vibratoria), y la etnia durnés tiene nombres como Balin o Dorin [canon]. | No hay contradicción: «enano» es un **componente de la especie humana**, no un pueblo. Ninguna civilización se llama ni se considera «enana». En el mundo, los naturalistas lo llaman **componente pétreo**. El rótulo del código queda igual. [fusión] |
| 5 | Época **1909–1929**, «1909 como referencia» | La época jugable de Aethrion es **1922**; la tecnología va de 1888 a 1922 [canon]. 1909 es el año de la **Crónica del Nilo** [canon]. Martillo de Nieve ya transcurre en **1923** [canon]. | La ventana se **amplía a 1929** como futuro del canon (§3). 1922 sigue siendo el presente jugable; 1909 sigue siendo el Nilo; 1923–1929 queda para campañas nuevas. [fusión] |
| 6 | Cuatro Coronas «7000 **AC** – 600 **DC**» | El nombre «Jesucristo» no se usa en Aethrion; el Hijo del Hacedor es **Crist** [enmienda]. «Antes/después de Cristo» no puede existir. | Se usa la **Era del Hacedor (E. H.)**; lo anterior es **a. E.** («antes de la Era»). Las Coronas van de ~7000 a. E. a ~600 E. H. [corrección] |
| 7 | **Vardenia**: potencia colonial británica, marina poderosa | Vardenia es **neutral**, con economía de madera, especias y navegación fluvial, y doctrina de **guerrilla de selva** [canon]. | Vardenia es una **federación de tres naciones** bajo un gobierno central (§13.8). Su núcleo canónico es la selva varendi y su ejército doméstico sigue siendo de guerrilla. La marina y la expansión colonial son de la **costa**. Es neutral en 1922 porque está ocupada en ultramar. [fusión] |
| 8 | Alianzas no explicitadas | Canon: **Alianza de Eisenmark** (Eisenmark, Argentum, Genovar; Volskaya asociada) contra la **Coalición de Praga** (Praga, Veyrn, Zheng-Hua). Neutrales: Vardenia, Caerwyn, Avar, Sareth, Nerath, Durn, Ghar-Mor y Varkh [canon]. | Se respetan todas. La propuesta omitía a los neutrales: se suman (§13.9). |
| 9 | Locomotoras **diésel-eléctricas** como norma | La Coalición **depende del carbón** de Zheng-Hua; Sareth tiene trenes blindados; el juego tiene trenes de vapor (VEH32) [canon]. | En 1922 el **vapor domina**. Las diésel-eléctricas con aetherita (serie ELR) son nuevas, caras y escasas; se vuelven comunes hacia 1925–1929 (§14). [fusión] |
| 10 | Modelos de locomotoras reales (Shch-el-1, D.341, Deutz OMZ 122 R) | Son máquinas reales. | Quedan como **guía de diseño fuera del mundo** (§1). En el mundo, cada serie tiene fabricante propio. [corrección] |
| 11 | Los rasgos de cada rama orcoide | En el juego, el `gorlock` es un orco **grande** (×1,3, +50 % de vida), el `hurlock` es un orco **ballestero** y el `genglock` es un trasgo **rápido** [canon, `v19.js`]. Esto choca con la ficha de la propuesta (hurlock enorme y gorlock ligero). | Como los nombres cambian igual, el canon nuevo se apoya en **lo que el código muestra**: el pueblo pesado (**Bharûk**) usa el id `gorlock`, el pueblo ligero hostigador (**Seklag**) usa el id `hurlock` y el pueblo cavernario compacto (**Drunvak**) usa el id `genglock`. Ver la tabla del §17. [corrección] |
| 12 | Bestiario sin las criaturas que ya existen | El juego ya tiene minotauros, ogros artilleros, dracos, grifos, un saurio (cap. VII), la plaga, magos, esqueletos y custodios (Nilo), constructos de Orun y Engendros de la Fractura [canon]. | Todos entran en la clasificación (§4, §9–§11). Los que no son animales van a las categorías CO y FN. [fusión] |
| 13 | Dragones «aliados» genéricos | Canon: los **dragones de guerra con jinete son de Praga** (Orden de los Jinetes de la Corona); Eisenmark usa **dracos domesticados** del Drachenhorst; los dragones alpinos anidan en las Coronas; los grifos con caballero son de Veyrn [canon]. | Se respeta ese reparto (§9.5). |
| 14 | Imágenes de referencia de otras obras | Son ilustraciones ajenas. | No se incorporan al repo. Solo quedan como **referencia de tono** fuera del mundo (§1). |
| 15 | «Biblia militar» de cada potencia | Praga y Eisenmark ya tienen canon detallado [canon]. | Este documento no los reescribe: resume y remite a sus documentos. Lo nuevo es su **relación con los pueblos no humanos y con la aetherita**. |

---

## 1. Guía de diseño (fuera del mundo)

Esta tabla dirige el arte y el diseño. **No es historia dentro del juego:** nadie en Aethrion nombra estas obras ni estos países.

| Referencia | Qué aporta |
|---|---|
| Mordheim | Ciudades arruinadas, epidemias, regiones malditas, ruinas habitadas y bandas que pelean por recursos |
| Dragon Age | Pueblos no humanos con cultura propia, civilizaciones subterráneas y amenazas de las profundidades. **Solo el tono**: ningún nombre ni concepto se copia |
| Jin-Roh | Infantería pesada, máscaras antigás, policía militar, calles sitiadas y paleta desaturada (ya es la base de Black Sky) [canon] |
| Primera Guerra Mundial | Trincheras, artillería, caballería, ametralladoras, fortificaciones y desgaste |
| Entreguerras y Segunda Guerra Mundial | Motorización, armas combinadas, blindados y aviación |
| Colonialismo de 1888–1929 | Expediciones, ferrocarriles estratégicos, protectorados, compañías mineras y guerras de frontera |
| Shch-el-1, FS D.341, Deutz OMZ 122 R | Silueta y concepto de las locomotoras diésel-eléctricas (línea, montaña e industrial) |
| COD1, Enlisted → COD2 | Objetivo gráfico: low-poly realista estilizado, con más definición progresiva |

**Premisa:** Aethrion no es un mundo medieval al que se le agregaron armas de fuego. Es un mundo industrial cuya historia, geografía, economía, religión y arquitectura evolucionaron **en presencia** de dragones, dracos, grifos y pueblos no humanos.

---

## 2. El Aether y la aetherita

### 2.1 El Aether [canon + propuesta]

El **Aether** es una propiedad del planeta, no magia ni electricidad. Se concentra en ciertos estratos, cavernas profundas, aguas subterráneas y formaciones minerales. La mayor concentración conocida está bajo las **Cuatro Coronas** [canon].

Lo que ya fija el canon:

| Dato | Fuente |
|---|---|
| El Pacto de la Campana Silenciosa (1881) entre Praga y Zheng-Hua trata sobre el Aether y los conocimientos de las ruinas | `PRAGA_FACCION.md` |
| El Corazón de Orun es una **máquina de Aether** que responde a la **vibración** y sigue la **resonancia 2:1** de Auralis y Veyra | `PRAGA_KORUNA_IV.md` |
| La sensibilidad al Aether en la especie humana es la **sensibilidad arcana** del componente élfico | `species.js` |

### 2.2 La aetherita [propuesta]

Es la **forma mineral** del Aether: un cristal verde azulado, verde pálido o azul profundo que se forma donde el Aether satura la roca durante milenios. La **luz mineral azul** de Kor-Draun es aetherita en vetas [fusión].

**Nombres:**

| Quién | Cómo la llama |
|---|---|
| Naturalistas y bolsas de comercio | aetherita |
| Praga | *modrák* («la azul») |
| Eisenmark | *Blauerz* («mineral azul») |
| Mineros de todas las naciones | «piedra fría», porque está siempre unos grados por debajo de la roca que la rodea |
| Ghârn | *ulvâsh* («hueso de la montaña») |
| Kirrik | «la que zumba», porque vibra al tocarla |

**Ficha:**

| Propiedad | Valor |
|---|---|
| Naturaleza | Mineral energético natural |
| Color | Verde azulado, verde pálido o azul profundo; brilla débilmente en la oscuridad |
| Origen | Vetas en estratos saturados de Aether; las más ricas, bajo cordilleras antiguas |
| Extracción | Minas, galerías y depósitos subterráneos; casi siempre en territorio de pueblos de las profundidades |
| Aplicación | Generación eléctrica, estabilización de motores, industria pesada y transporte |
| Peligro | Toxicidad, contaminación de acuíferos y fenómenos de inestabilidad (§2.4) |
| Valor estratégico | Comparable al carbón y al petróleo, pero mucho más escaso |

**Lo que NO es:** no es energía infinita, no reemplaza al combustible y no funciona sin máquinas. Extraerla, estabilizarla y transportarla exige industria especializada.

### 2.3 Tres estados industriales [propuesta]

| Estado | Cómo se obtiene | Uso | Riesgo |
|---|---|---|---|
| **Bruta** | Directo de la veta, con impurezas y concentración irregular | Se vende a las refinerías | Alto. Viaja en contenedores blindados forrados de plomo y fieltro |
| **Refinada** | Lavado, molienda y decantación en plantas industriales | Alimenta generadores y baños electroquímicos; electricidad estable. Es la que más se comercia | Medio |
| **Estabilizada** | Refinada y sellada en celdas de cobre con un electrolito, bajo vibración controlada | Locomotoras ELR, instalaciones militares, grandes complejos fabriles | Bajo mientras la celda esté sana; una celda rota es una bomba sucia |

**La regla de la vibración** [fusión con Koruna IV]: la aetherita reacciona al sonido y al temblor. Por eso las celdas estabilizadas se montan sobre suspensiones de fieltro y resorte, las minas prohíben la dinamita cerca de las vetas ricas y los pueblos que la conocen hace milenios (Drunvak, Kirrik y los antiguos de Orun) la trabajan **por vibración**, con martillos de tono y cantos. Lo que para los ingenieros humanos es un riesgo, para ellos es una herramienta.

### 2.4 Peligros [propuesta]

- **Fiebre azul:** intoxicación crónica de los mineros. Temblor de manos, encías azuladas, insomnio y, al final, sordera. Los mineros rezan a **San Ogmar** [canon].
- **Agua muerta:** acuíferos contaminados aguas abajo de las refinerías.
- **Golpe de veta:** liberación súbita en una veta mal ventilada; derrumbe y onda de presión.
- **Celda abierta:** la rotura de una celda estabilizada en combate. Fuego frío azul que no se apaga con agua.

### 2.5 Lo que la aetherita no es [corrección]

| Material | Qué es | Diferencia |
|---|---|---|
| **Aetherita** | Mineral natural del Aether | — |
| **Ámbar lunar** | Fragmentos caídos de **La Fractura** sobre Varesk; material de las armas Reliquia [canon, `BLACK_SKY_BIBLIA.md`] | No es natural del planeta. Corrompe a hombres y criaturas. Su relación con el Aether queda **[abierto]** |
| **Carbón** | El combustible dominante en 1922 [canon] | La aetherita no lo reemplaza en 1922; lo complementa |

### 2.6 Consecuencias históricas [propuesta]

- **Guerras de concesiones mineras** entre potencias y compañías.
- **Ferrocarriles hacia las montañas:** las líneas se construyen para sacar aetherita, no para llevar pasajeros.
- **Ciudades de frontera industrializadas** casi de un día para otro.
- **Compañías militares privadas** que protegen minas lejos de las capitales.
- **Colonización de territorios subterráneos** que ya tenían dueño: el origen de la mayoría de las guerras con los pueblos de las profundidades (§5.5).
- Una galería con una veta rica puede valer más que una capital de provincia.

---

## 3. Calendario y cronología

### 3.1 Calendario [canon + propuesta]

- **Año de 410 días**, día de **25 horas**, dos soles (**Aster**, rojiza; **Eiren**, blanco amarillenta) y dos lunas (**Auralis** y **Veyra**, en resonancia 2:1) [canon].
- **Era del Hacedor (E. H.):** la cuenta de años que usan las naciones de la Fe del Hacedor; todas las fechas del juego (1881, 1909, 1922) son E. H. [propuesta]
- Lo anterior se escribe **a. E.** («antes de la Era»).
- Los Ghârn cuentan por **generaciones de clan**, y los Kirrik, por **derrumbes** («tres derrumbes atrás»). [propuesta]

### 3.2 Madurez tecnológica [fusión]

El canon fija «industria de 1890 con capacidades selectivas de 1943» [canon, `culture.js`]: cada potencia tiene saltos puntuales muy por delante del resto. La cronología se ordena así:

| Período | Desarrollo general | Hitos de Aethrion |
|---|---|---|
| 1888–1895 | Industrialización pesada, fusiles modernos y primeros ferrocarriles eléctricos experimentales | 1888: arranque tecnológico del mundo [canon] |
| 1896–1905 | Artillería moderna, ametralladoras, motores de combustión y aviación experimental | 1897: Clave de Nerath (§4). 1904: expedición Koruna II, perdida [canon] |
| 1906–1909 | Ejércitos profesionales; primeras diésel-eléctricas con aetherita | 1909: Crónica del Nilo [canon]; prototipo ELR-09 (§14) |
| 1910–1918 | Guerra industrial, primeros blindados, aviación y trincheras | Conflictos de la Aetherita (§15) |
| 1919–1924 | Reconstrucción, militarización y expansión de la industria de la aetherita | 1921: Guerra de Orvek y Koruna III. **1922: presente jugable.** 1923: Martillo de Nieve [canon] |
| 1925–1929 | Mecanización, aviación madura y ELR comunes | **[abierto]**: futuro del canon |

Las potencias no comparten el mismo nivel: Eisenmark lidera la industria pesada y los blindados; Praga, la óptica y las armas ligeras; Zheng-Hua, el acero naval; Veyrn, la aviación de grifos [canon, cada documento de facción].

---

## 4. Clasificación biológica: la Clave de Nerath

**Nerath**, potencia neutral de comercio marítimo [canon], publicó en 1897 E. H. la **Clave Zoológica de Nerath**, que hoy usan aduanas, aseguradoras y ejércitos de todos los bandos. Clasifica **familias biológicas, no categorías morales**. [propuesta]

| Código | Familia | Quiénes | Inteligencia civil |
|---|---|---|---|
| **HS** | Homínidos | *Homo sapienselfwer*, la única especie humana [canon] | Sí |
| **GH** | Gharnoideos | Ghârn, Drunvak, Bharûk, Seklag (§5, §8) | Sí |
| **KR** | Kirrikoideos | Kirrik (§6, §8) | Sí |
| **DR** | Dracónicos | Dragones, dracos, guivernos, Drakhar (§9) | Algunos ejemplares |
| **GI** | Gigantoideos | Troles, ogros, murgales, gigantes de piedra, colosos (§10) | Variable |
| **AV** | Aviales | Grifos, hipogrifos, aves de guerra | No (los grifos aprenden mucho) |
| **RP** | Reptilianos | Basiliscos, reptiles acorazados, saurios relictos | No |
| **SU** | Subterráneos | Depredadores cavernarios y fauna abisal | No |
| **CO** | Constructos | Máquinas de Aether de Orun: Vigías, Durmientes, el Mariscal [canon, Koruna IV] | No son seres vivos |
| **FN** | Fenómenos | Lo que no explica la biología: la plaga y los prodigios del Nilo, los Engendros de la Fractura [canon] | **[abierto]** |

**Tres distinciones que la Clave hace obligatorias:**
1. Un ghârn no es un demonio; un dragón no es una criatura sobrenatural; un kirrik no es un ghârn pequeño.
2. Un Durmiente de Orun (CO) no es un muerto vivo: es un cuerpo humano movido por una máquina.
3. Un orco corrompido de Black Sky es un ghârn **enfermo** de ámbar lunar (FN sobre GH), no otra especie.

---

## 5. Gharnoideos (GH)

### 5.0 La familia [propuesta]

Los **Gharnoideos** (género *Gharnus*) son un linaje humanoide paralelo al humano. Comparten con *Homo sapienselfwer* un antepasado muy remoto, pero no pueden cruzarse con él. Son cuatro pueblos emparentados, con diferencias reales de anatomía, fisiología y cultura; **no son variantes cosméticas**.

**Nombre propio:** se llaman a sí mismos **ghârn** («el pueblo», «los que están»). La raíz aparece en **Ghar-Mor** («el pueblo de la llanura»), el nombre de una nación neutral del canon (§13.9) [fusión].

**Lenguas:** la familia **ghârnica**, con decenas de lenguas. Las de la hondura se hablan con mucho uso de tono y pueden «oírse» a través de la roca.

**Exónimo humano:** «orco». En la tropa de todas las naciones también se oye «verde», «colmillo» o «hocico»; son insultos de cuartel, no nombres.

| Pueblo | Exónimo vulgar | Nombre científico | Hábitat | Rol habitual |
|---|---|---|---|---|
| **Ghârn** | orco | *Gharnus gharnus* | Montaña, estepa, ciudades | El pueblo mayoritario |
| **Drunvak** | genglock, «orco de mina» | *Gharnus profundus* | Hondura, cavernas, minas | Ingeniería subterránea |
| **Bharûk** | hurlock en la propuesta, «orco grande» | *Gharnus gravis* | Montaña, ciudades, hondura | Carga y oficios pesados; infantería de choque |
| **Seklag** | gorlock en la propuesta, «orco de monte» | *Gharnus silvanus* | Bosques, quebradas, cavernas altas | Caza; infantería ligera |

### 5.1 Ghârn — el pueblo [propuesta]

| Característica | Valor |
|---|---|
| Altura | 1,75–2,35 m |
| Peso | 85–190 kg |
| Esperanza de vida | 60–100 años |
| Madurez | 16–20 años |
| Alimentación | Omnívora |
| Reproducción | Vivípara; partos de uno o dos |
| Organización | Familiar, de clan, urbana y estatal |
| Inteligencia | Comparable a la humana |

**Anatomía:**
- Caja torácica amplia y musculatura muy desarrollada en cuello, espalda y piernas.
- Mandíbula robusta; los **caninos inferiores** suelen asomar.
- Arco ciliar marcado [canon, modelo de v17].
- Piel verde oliva, gris verdosa, parda o cenicienta.
- Gran resistencia física y al frío extremo.

**Cuatro poblaciones:**

| Población | Dónde | Cómo viven |
|---|---|---|
| **De las alturas** | Cordilleras, pasos y mesetas altas | Pastores, mineros y constructores de fortalezas. Señoríos de montaña alrededor de familias extensas. Caballería de montaña |
| **De la hondura** | Complejos cavernarios del nivel superior y medio (§12) | Vista adaptada a la penumbra. Controlan pozos, cámaras de agua y ciudades interiores, casi siempre junto a los Drunvak |
| **De la estepa** | Llanuras altas; el núcleo es **Ghar-Mor** [canon] | Seminómadas, ganaderos y jinetes. Confederaciones de decenas de comunidades |
| **Urbanos** | Ciudades mineras y manufactureras como **Khazrul** [canon, Minas de Khazrul] | Fundiciones, motores, armas de fuego y ferrocarriles. Algunos dominios urbanos tienen una industria comparable a la de una potencia humana mediana |

**Sociedad y cultura:**
- Lenguas propias, tradición oral larga y archivos tallados en piedra.
- Religión: los cultos de clan honran a los **Antepasados de la Roca**, que «hablan» por los temblores; en Ghar-Mor, una parte importante se convirtió a la **rama restauracionista de la Fe del Hacedor** [fusión con `culture.js`, Ghar-Mor es restauracionista].
- Arquitectura monumental de piedra; metalurgia de alto horno.
- Agricultura de terraza y ganadería; comercio y diplomacia; derecho de clan escrito.
- **Ejércitos profesionales** en los dominios urbanos.

Sus ciudades **no son cuevas primitivas**: tienen barrios fabriles, mercados cubiertos, fundiciones, estaciones de ferrocarril, fortificaciones y redes hidráulicas.

### 5.2 Drunvak — los de la hondura [propuesta]

**Nombre propio:** *drun* («hondo») y *vak* («gente»): «la gente de lo hondo».

| Característica | Valor |
|---|---|
| Altura | 1,35–1,75 m |
| Peso | 65–115 kg |
| Esperanza de vida | 45–75 años |
| Hábitat | Cavernas, túneles, minas y ruinas |
| Alimentación | Omnívora; hongos cultivados y fauna cavernaria |
| Visión | Adaptada a la penumbra; deslumbrables |
| Organización | Comunidades subterráneas y ciudades permanentes |

**Anatomía:** cráneo ancho, cuello corto y fuerte, brazos largos, manos de agarre muy potente, musculatura compacta y ojos grandes. Piel gris, verde oscura o terrosa. Son muy **rápidos en espacios cerrados** [canon: el `genglock` del juego es ×1,5 más veloz].

**Cultura:**
- No son animales excavadores: construyen asentamientos permanentes y **reocupan estructuras antiguas**, incluidas ruinas de las Coronas.
- Saben de ventilación, minería, hidráulica y, sobre todo, de **aetherita**: la trabajan por vibración (§2.3).
- Comunidades cerradas. Algunas comercian con ciudades humanas; otras toman cualquier galería extranjera como una invasión.
- **Durn** [canon], el pueblo humano neutral de canteras y túneles que enseñó a Praga a excavar fuertes, aprendió buena parte de su oficio comerciando con ciudades drunvak durante siglos. Los durneses no lo dicen en voz alta. [fusión]

**Especialidad militar:** infantería de galería, exploración de túneles, defensa de cámaras, sabotaje de vías y fortificación interior. Su ventaja es conocer un terreno donde los humanos se pierden.

### 5.3 Bharûk — los pesados [propuesta]

**Nombre propio:** *bharûk* («el que carga»). En algunos dominios es una población; en otros, el nombre de los **linajes guerreros**. No son una raza artificial ni una mutación mágica.

| Característica | Valor |
|---|---|
| Altura | 1,95–2,55 m |
| Peso | 120–230 kg |
| Esperanza de vida | 60–95 años |
| Hábitat | Montañas, ciudades y hondura |
| Fisiología | Gran masa muscular y hueso muy denso |

**Anatomía:** hombros enormes, cráneo alargado o ancho según linaje, mandíbula prominente, gran capacidad de carga y resistencia a las lesiones musculares.

**Cultura:** la mayoría de los bharûk son **agricultores, estibadores, herreros y obreros**. Hay comerciantes y dirigentes bharûk. Pero varios dominios los consideran la población ideal para sus unidades pesadas, y eso pesa sobre sus familias como una leva perpetua.

**Especialidad militar:** asalto, ametralladoras pesadas, defensa de fortificaciones, choque y combate contra criaturas gigantes.

**Desventajas:** comen mucho, necesitan equipo hecho a medida y **no entran en la mayoría de los vehículos**.

### 5.4 Seklag — los del monte [propuesta]

**Nombre propio:** *sek* («rápido», «el que no se queda») y *lag* («monte»).

| Característica | Valor |
|---|---|
| Altura | 1,65–2,20 m |
| Peso | 90–175 kg |
| Hábitat | Bosques, quebradas, ruinas y cavernas altas |
| Organización | Clanes, bandas y comunidades territoriales |

**Anatomía:** variable entre clanes, mandíbula muy robusta, piernas largas y oído finísimo.

**Cultura:** muy territoriales y en conflicto frecuente con otros pueblos, ghârn incluidos. Algunas comunidades comercian y tienen aldeas estables; otras viven de la incursión, el tributo y el saqueo.

**Especialidad militar:** cazadores, hostigadores, ballesteros y tiradores, y fuerzas irregulares [canon: el `hurlock` del juego es el ballestero]. Son los más peligrosos en bosque, ruinas y terreno quebrado.

### 5.5 Por qué hay guerra [propuesta]

La hostilidad entre muchas comunidades gharnoideas y las potencias humanas **no es biológica**. Tiene causas:

| Causa | Ejemplo |
|---|---|
| Expansión humana sobre territorio ajeno | Las concesiones mineras se otorgan en los ministerios sobre galerías que ya estaban habitadas |
| Expropiación de la aetherita | Las vetas más ricas están bajo ciudades drunvak |
| Destrucción de asentamientos | Voladuras de galerías «despejadas» que eran barrios |
| Rutas de montaña | Los pasos que quieren Praga, Eisenmark y Volskaya son pasos ghârn desde hace siglos |
| Religión y memoria | Represalias por masacres que cada bando recuerda distinto |
| Agua y alimento | Las refinerías envenenan los acuíferos de los que bebe la hondura (§2.4) |

También hay **dominios gharnoideos expansionistas** que consideran legítimo conquistar valles humanos. **No hay una división universal entre buenos y malos.**

---

## 6. Kirrikoideos (KR): los Kirrik

### 6.1 Ficha [propuesta]

**Nombre propio:** *kirrik*, por el chasquido con el que empiezan casi todas las palabras de su lengua. **Exónimo vulgar:** «trasgo». Son un **pueblo independiente** de los gharnoideos: otro género, *Kirrikus*.

| Característica | Valor |
|---|---|
| Altura | 0,90–1,45 m |
| Peso | 25–55 kg |
| Esperanza de vida | 40–70 años |
| Hábitat | Cavernas, bosques, ruinas y barrios de ciudades humanas |
| Alimentación | Omnívora |
| Organización | Comunidades, **gremios** y confederaciones |

**Anatomía:** manos largas con dedos muy finos, orejas grandes y móviles, vista nocturna aceptable y oído excelente. Sienten la vibración de la aetherita con la piel.

### 6.2 Cultura [propuesta]

Tienen una tradición artesanal enorme:
- reparación de máquinas y construcción de mecanismos;
- reciclaje de chatarra y fabricación de herramientas;
- comercio de objetos recuperados;
- redes de túneles propias;
- **redes de información**: un gremio kirrik sabe antes que el Estado Mayor qué tren salió de qué estación.

Algunos dominios ghârn los consideran socios indispensables; otros los explotan o los someten. En las ciudades humanas trabajan como mecánicos, relojeros y chatarreros, casi siempre sin papeles.

### 6.3 Variantes [propuesta]

| Variante | Cómo vive |
|---|---|
| **De superficie** | Comerciantes, recolectores y vecinos de los asentamientos de frontera |
| **Cavernarios** («sondadores») | Túneles, ventilación y exploración; guías carísimos |
| **De ruinas** | Viven entre ciudades abandonadas y usan tecnología recuperada, incluidas piezas de Orun |
| **De guerra** | Bandas armadas, hostigadores y mercenarios |

Un kirrik puede ser aliado, enemigo, mercenario o comerciante según su gremio, y a veces las cuatro cosas en la misma semana.

---

## 7. Humanos (HS) y los pueblos antiguos

- **Una sola especie:** *Homo sapienselfwer*, con cuatro componentes integrados: dúnedain, rhûn, sangre élfica y pétreo («enano» en el código) [canon].
- **Etnias del motor cognitivo:** montañesa volskaya, ribereña de Borgñon, namarí, varendi, ormí, serevana, eirhamés, praguense de la llanura, zheng-hua del este y durnés del karst [canon].
- **Orun** era una población antigua con el componente pétreo llevado al extremo y alta sensibilidad arcana [canon, Koruna IV].
- Los **Remanentes** de Kor-Draun son humanos, descendientes de los que no evacuaron [canon, Koruna IV].

Esto importa para el tono: en las profundidades, el jugador no siempre sabe si lo que lo mira desde un balcón es un drunvak, un kirrik o un humano que lleva siglos en la oscuridad.

---

## 8. Ejércitos gharnoideos y kirrik

### 8.1 Modelos de organización [propuesta]

No todos los pueblos usan el mismo ejército.

| Organización | Composición | Doctrina | Ejemplo |
|---|---|---|---|
| **Confederación de estepa** | Ghârn de estepa, seklag y caballería | Guerra territorial, jinetes y exploradores [canon de Ghar-Mor] | **Ghar-Mor** |
| **Dominio pesado** | Bharûk y ghârn | Infantería pesada y fortificación | [abierto] |
| **Ciudad de la hondura** | Drunvak y kirrik | Defensa subterránea en profundidad | [abierto] |
| **Liga kirrik** | Kirrik y mercenarios | Movilidad, sabotaje y hostigamiento | [abierto] |
| **Señorío de montaña** | Ghârn de las alturas y poblaciones mixtas | Fortalezas de paso y caballería de montaña | [abierto] |
| **Dominio industrial** | Ghârn urbanos, drunvak y bharûk | Ejército mecanizado convencional | **Khazrul** [fusión] |

### 8.2 Armas y equipo [propuesta]

- Usan armas humanas capturadas, pero los dominios industriales **fabrican las suyas**: culatas reforzadas, empuñaduras más gruesas, calibres propios, correajes distintos y protecciones hechas a su anatomía.
- **Bharûk de asalto:** coraza de placas de fundición, ametralladora llevada a mano, fusil pesado y escudo balístico. En combate urbano son una amenaza de primer orden [canon: escudados y brutos del juego].
- **Drunvak de galería:** movilidad, faroles de aetherita con persiana, herramientas de zapa, armas cortas, filtros respiratorios y **tubos parlantes** para comunicarse entre galerías.
- **Caballería:** las estepas tienen tradición ecuestre propia. Hay jinetes de grandes bestias, pero requieren criaderos y son raros. **No todos montan lobos ni monstruos.**
- **Artillería y blindados:** los dominios industriales fabrican cañones, obuses, morteros, ametralladoras pesadas, blindados, locomotoras y maquinaria minera militarizada. Una campaña contra una ciudad así es una **guerra convencional** [canon: ogros artilleros del juego].

---

## 9. Dracónicos (DR)

### 9.1 Visión general [canon + propuesta]

Los dragones son vertebrados muy antiguos que condicionaron la historia militar mucho antes de la industria: obligaron a construir torres de vigilancia, refugios, alarmas y, ya en la era industrial, antiaéreas.

**Regla del juego** [canon, v21]: al draco no se lo mira a los ojos, no se le da la espalda y no se le habla de comida.

### 9.2 Catálogo

| Especie | Tamaño | Hábitat | Rasgo | Estado |
|---|---|---|---|---|
| **Dragón alpino** | Gigante | Cordilleras; anida en las ruinas de las Coronas | Gran altitud; base de los dragones de guerra praguenses | [canon] |
| **Drakhar de las Profundidades** | Grande | Lagos subterráneos | Linaje cavernario del alpino: anfibio, casi ciego, caza por vibración | [canon, Koruna IV] |
| **Draco** (domesticado) | Mediano | Criaderos | Tipos de Eisenmark: rastreo, asalto, transporte y pesado | [canon] |
| **Draco ceniciento, acorazado y explorador** | Mediano | Varesk | Dracos ferales de Black Sky | [canon] |
| **Dragón occidental** | Gigante | Montañas | Gran depredador aéreo, solitario y territorial | [propuesta] |
| **Dragón oriental** | Gigante, alargado | Ríos y montañas húmedas de Zheng-Hua | Vuelo ágil; migratorio o semisocial | [propuesta] |
| **Dragón marino** | Gigante | Océanos | Depredador acuático; amenaza a las flotas | [propuesta] |
| **Guiverno** | Mediano | Acantilados | Dos patas y dos alas; mucho más común que el dragón | [propuesta] |
| **Draco de ceniza** | Mediano | Regiones volcánicas | Adaptado al calor | [propuesta] |
| **Draco menor** | Pequeño | Bosques, ruinas y granjas | Caza roedores o ataca el ganado | [propuesta] |

### 9.3 Fichas principales [propuesta]

**Dragón occidental** — *Draconis magnus*
- Longitud: 12–25 m; envergadura: 18–35 m; peso: 4–12 t; longevidad: 100–400 años.
- Territorial y solitario. Los ejemplares viejos reconocen caminos, aldeas y personas; algunos aprenden lenguas tras años de trato.

**Dragón alpino** — *Draconis coronarum*
- Algo menor que el occidental, con pulmones enormes y plumón térmico en el cuello.
- Anida en las ruinas de las Cuatro Coronas [canon]. Es la base de la **Orden de los Jinetes de la Corona** de Praga [canon].

**Dragón oriental** — *Draconis longus*
- Longitud: 15–35 m; peso: 1–6 t.
- En Zheng-Hua hay **tratados** con poblaciones dracónicas que regulan la caza, el tránsito aéreo y la protección de territorios (§13.4).

**Guiverno** — *Wyverna ferox*
- Longitud: 4–10 m; envergadura: 7–15 m; peso: 100–600 kg.
- Se puede criar para reconocimiento, pero muchos ejemplares no toleran al humano.

**Draco menor**
- Longitud: 0,8–2,5 m; peso: 5–45 kg. Parte de la vida diaria del campo.

### 9.4 Inteligencia y voluntad [propuesta]

**Un dragón inteligente no es un caballo volador.** Tiene voluntad, memoria, objetivos y capacidad de negociar. Hay:
- dragones salvajes que ven a toda civilización como amenaza;
- dragones vinculados a una comunidad o a una familia antigua;
- dragones que aceptan jinete por acuerdo, no por doma;
- dragones que pactan con ciudades la protección de su nido a cambio de vigilar la frontera.

### 9.5 Quién vuela qué [canon]

| Potencia | Criatura | Cómo |
|---|---|---|
| **Praga** | Dragones de guerra (alpinos) con jinete | Orden de los Jinetes de la Corona: vínculo, no doma |
| **Eisenmark** | Dracos domesticados del **Drachenhorst** | Cría industrial; los derriba el cuerpo de **Drachenjäger** cuando son enemigos |
| **Veyrn** | Grifos blindados con caballero | Los grifos de **Rauth** y su montura **Eisenkrall** |
| **Zheng-Hua** | Tratados con dragones orientales | [propuesta] |
| **Volskaya** | Ninguna: cazas V-19 contra los grifos de Veyrn | [canon] |

---

## 10. Gigantoideos (GI) y otra fauna

### 10.1 Gigantoideos [fusión]

| Especie | Exónimo | Altura | Rasgo | Estado |
|---|---|---|---|---|
| **Murgal** | minotauro | 2,6–3,4 m | Humanoide de cabeza bovina; los del Nilo llevan coraza y cañón pesado | [canon: minotauros del juego]; nombre [propuesta] |
| **Ogro** | ogro | 2,2–3,5 m | Humanoide robusto; en el juego, artilleros | [canon] |
| **Trol de montaña** | trol | 3–5 m | Muy resistente | [propuesta] |
| **Trol cavernario** | trol de mina | 2,5–4 m | Adaptado a la hondura | [propuesta] |
| **Gigante de piedra** | — | 5–9 m | Masa extraordinaria | [propuesta] |
| **Coloso antiguo** | — | 8–15 m | Rarísimo; algunos naturalistas sospechan que son constructos de Orun | [abierto] |

**Ogro no es bharûk.** El ogro pertenece a otra familia; el bharûk es un pueblo gharnoideo.

### 10.2 Otra fauna [propuesta, salvo lo marcado]

| Especie | Código | Función ecológica | Peligro |
|---|---|---|---|
| Grifos | AV | Depredadores aéreos; Veyrn los monta [canon] | Alto |
| Hipogrifos | AV | Omnívoros | Moderado |
| Aves de guerra | AV | Grandes aves territoriales | Alto |
| Basiliscos | RP | Depredadores terrestres | Muy alto |
| Saurio tirano | RP | Depredador relicto [canon: cap. VII del Nilo] | Muy alto |
| Lobos de ceniza | — | Cazadores de montaña | Alto |
| Ciervos acorazados | — | Herbívoros | Bajo |
| Serpientes abisales | SU | Depredadores cavernarios | Muy alto |
| Escarabajos gigantes | SU | Descomponedores y excavadores | Variable |

---

## 11. Constructos (CO) y fenómenos (FN)

### 11.1 Constructos de Orun [canon, Koruna IV]

| Constructo | Qué es |
|---|---|
| **Vigía de Orun** | Placas de piedra unidas por un núcleo de resonancia. No está vivo: es «una cerradura que camina» |
| **Durmiente de la Guardia** | Soldado de Orun preservado en su armadura y movido por la resonancia |
| **Mariscal sin Rostro** | El último regente, fundido con su armadura |

Todos responden a la **vibración** y se sincronizan con el Corazón. La Clave de Nerath los registra como CO porque, por ley, «no se caza ni se protege una máquina».

### 11.2 Fenómenos [canon + abierto]

| Fenómeno | Dónde | Qué se sabe |
|---|---|---|
| **La plaga, los magos, los esqueletos y los custodios** | Crónica del Nilo, 1909, junto a los Hierofantes del Sol | Prodigios ligados al portal de **Qal'at al-Nasr** [canon]. Su naturaleza queda [abierto] |
| **Engendros de la Fractura**: Rastreros, Brutos y «orcos de guerra corrompidos» | Varesk, Black Sky | Nacen o se corrompen en el borde de La Fractura; el ámbar lunar los altera [canon]. Un «orco corrompido» es un ghârn enfermo, no otra especie |

**[abierto] La Crónica del Nilo.** En 1909, ghârn, kirrik y murgales combaten junto a los Hierofantes del Sol [canon]. Cómo llegaron al Nilo, y qué relación hay entre el portal de Qal'at al-Nasr, el Aether y La Fractura, queda para una campaña futura. Este documento no lo decide.

---

## 12. El mundo subterráneo

### 12.1 Las tres profundidades [propuesta]

Bajo las cordilleras hay un **segundo mundo**: cavernas de escala continental, lagos y ríos interiores, bosques de hongos gigantes, ruinas, ciudades vivas, complejos industriales, vetas de aetherita y ecosistemas propios.

| Profundidad | Nombre en los mapas militares | Qué hay | Ejemplo |
|---|---|---|---|
| **Superior** | La Frontera Interior | Minas, puestos comerciales, estaciones subterráneas, puestos militares y barrios kirrik | Minas de Khazrul [canon] |
| **Media** | Las Ciudades Antiguas | Ruinas monumentales, fortalezas y templos; las mayores poblaciones gharnoideas | **Kor-Draun**, niveles I–VI [canon] |
| **Profunda** | Los Dominios Abisales | Territorio casi sin cartografiar: fauna desconocida, ciudades abandonadas y las vetas más ricas | La Cámara del Origen y lo que hay debajo [canon] |

Las expediciones a los Dominios Abisales desaparecen o vuelven con información incompleta: Koruna II (1904) nunca volvió [canon].

### 12.2 Las civilizaciones antiguas [fusión]

Antes de los Estados actuales hubo grandes civilizaciones subterráneas: **humanas, gharnoideas y otras que todavía no se clasificaron**. Sus construcciones muestran arquitectura ciclópea, bóvedas, acueductos interiores, fortificaciones de varios niveles, túneles de transporte, templos, necrópolis e **instalaciones de Aether**.

**No son obras enanas** (no hubo enanos): son el legado de pueblos diversos y desaparecidos.

### 12.3 Las Cuatro Coronas [canon + propuesta]

La Cordillera de las Cuatro Coronas es la región histórica más importante del planeta [canon]. Sus civilizaciones van de ~7000 a. E. a ~600 E. H.

**Ruinas:** fortalezas excavadas, ciudades amuralladas, **santuarios dracónicos**, grandes puentes, cámaras ceremoniales, complejos hidráulicos, redes de túneles y estaciones de transporte antiguas.

**Las cuatro coronas son cuatro reinos.** Uno está confirmado; los otros tres, no:

| Corona | Qué se sabe | Estado |
|---|---|---|
| **Orun** (Kor-Draun) | Humanos de la Piedra Profunda; la ciudad fue evacuada; su Corazón es la Campana Silenciosa | [canon] |
| Segunda | Los archivos de Zvon hablan de un reino **gharnoideo** de los pasos altos, aliado o rival de Orun | [abierto] |
| Tercera | Los **santuarios dracónicos** sugieren un reino que convivía con los dragones alpinos | [abierto] |
| Cuarta | El símbolo «anterior a las propias Coronas» que aparece en la red de máquinas; el epílogo de Koruna IV dice que «la cuarta corona ha regresado» | [abierto, canon de Koruna IV] |

**En 1922** Praga, Eisenmark y otras potencias intentan cartografiar la región. Algunas expediciones encuentran ciudades habitadas. Otras descubren que las ruinas **no estaban abandonadas** [canon: Koruna IV].

---

## 13. Las facciones y los pueblos no humanos

### 13.0 El sistema de 1922 [canon]

| Bloque | Miembros |
|---|---|
| **Alianza de Eisenmark** | Eisenmark, Argentum, Genovar; Volskaya asociada |
| **Coalición de Praga** | Principado de Praga, Veyrn, Zheng-Hua |
| **Neutrales** | Vardenia, Caerwyn, Avar, Sareth, Nerath, Durn, Ghar-Mor, Varkh |

Las facciones no son países reales con otro nombre. Cada una mantiene la identidad que fija su documento.

### 13.1 Eisenmark [canon: `EISENMARK_FACCION.md`]

- **Identidad:** Marca industrial, profesional y militarizada. Hechtgrau azulado, granate y ocre.
- **Doctrina:** defensa en profundidad, artillería coordinada, líneas ferroviarias; Stahlwall, Sturmfaust y Eisenbewegung.
- **Aetherita** [propuesta]: es la mayor refinadora del continente y la primera en usar celdas estabilizadas en blindados y trenes.
- **Pueblos no humanos** [propuesta]: las minas de la Marca emplean miles de obreros drunvak y kirrik bajo contrato, con barrios cercados junto a las refinerías. En las montañas de frontera, los señoríos ghârn mantienen una guerra larga contra las guarniciones de la Marca. Eisenmark «viene por lo que hay debajo» [canon, Koruna IV].

### 13.2 Principado de Praga [canon: `PRAGA_FACCION.md`, `PRAGA_EJERCITO.md`]

- **Identidad:** Estado medio, decisivo por su posición; industria ligera; Sistema Koruna; Cazadores de las Coronas y Orden de los Jinetes de la Corona.
- **Aetherita** [propuesta]: Praga sabe más que nadie del Aether, por el Pacto de 1881, pero tiene poca industria para refinarlo.
- **Pueblos no humanos** [propuesta]: los monasterios apostólicos de montaña mantienen tratos con clanes ghârn de las alturas desde antes del Principado; los archivos de Zvon tienen textos en ghârnico antiguo. Las campañas contra asentamientos ghârn también son parte de su historia militar, y la llanura evangélica y la montaña apostólica no las recuerdan igual.

### 13.3 Veyrn [canon + propuesta]

- **Canon:** potencia marítima de la Coalición, salida al mar de Praga, en guerra con Volskaya (Orvek 1921, Golfo de Hierro, Varesk 1922). Tiene caballeros con grifo (Rauth y Eisenkrall) y cascos de cúpula con visera doble y cresta.
- **Propuesta:** su aspecto toma inspiración asiática (fuera del mundo), sin dejar de ser la nación que ya existe en el código (`veyrn32`). Infantería naval, tropas portuarias, artillería costera, aviación naval y colonias. Pelea con comunidades costeras, pueblos isleños y dragones marinos.

### 13.4 Zheng-Hua [canon + propuesta]

- **Canon:** potencia oriental de la Coalición, carbón y tecnología; firmante del Pacto de 1881.
- **Propuesta:** imperio industrial y marítimo con flota, artillería pesada, tropas de montaña y aviación. Tiene **tratados con dragones orientales** que regulan la caza, el tránsito aéreo y los territorios protegidos, y por eso es la potencia que mejor negocia con criaturas inteligentes.

### 13.5 Volskaya [canon + propuesta]

- **Canon:** asociada de la Alianza, verde oliva, montañeses de las Coronas, guerra con Veyrn, cazas V-19 y FRUST.
- **Propuesta:** potencia territorial enorme con masas de infantería, artillería, unidades ferroviarias y reservas regionales. Tiene una frontera caliente con **Ghar-Mor** [canon: relación −0,4] y con confederaciones de la estepa.
- **Doctrina** [propuesta aprobada, 2026-12-21]: **Imperio de Volskaya** («el trono es del Emperador; el acero, del pueblo»).
  - Instrucción a cargo del **Departamento Imperial de Instrucción de la Línea** («el Ostrog»).
  - Levas de cuatro regiones: Coronas, Taiga de Orm, Llano de Ostrog y Marcas de la Estepa.
  - Rangos: leva, lineal, curtido, pentarca, decarca, teniente y kentarca.
  - Doctrinas propias: Juramento de la Línea, Paso de Corona y la Yunta.
  - Detalle en `docs/VOLSKAYA_DOCTRINA.md`.

### 13.6 Argentum [canon + propuesta]

- **Canon:** miembro de la Alianza de Eisenmark.
- **Propuesta:** tradición caballeresca y de frontera: caballería, exploración, infantería de frontera y artillería ligera. Conoce como nadie las regiones de transición entre montaña, bosque y estepa. Trata con comunidades locales y, a la vez, se expande sobre ellas.

### 13.7 Genovar [canon + propuesta]

- **Canon:** miembro de la Alianza de Eisenmark.
- **Propuesta:** potencia mercantil e industrial: puertos, bancos, manufactura, compañías ferroviarias, concesiones mineras y contratos militares. Ejército chico, profesional y con mucha logística. Sus **compañías mineras** con milicia propia son las que más conflictos provocan bajo tierra. Es la principal fabricante de la serie ELR (§14).

### 13.8 Vardenia [fusión, ver corrección 7]

- **Canon:** neutral; madera, especias y navegación fluvial; guerrilla de selva; rama evangélica; etnia varendi de la selva.
- **Propuesta:** federación de **tres naciones** bajo un gobierno central secular:
  1. la **selva varendi**, su núcleo, con el ejército doméstico de guerrilla;
  2. las **riberas**, con la flota fluvial y el comercio de especias;
  3. la **costa**, con la marina oceánica, la infantería colonial y la expansión ultramarina.
- Es neutral en la guerra de 1922 porque **su guerra está en ultramar**. Firma tratados comerciales con pueblos no humanos cuando le conviene.

### 13.9 Los neutrales [canon + propuesta]

| Nación | Canon | Relación con los pueblos no humanos [propuesta] |
|---|---|---|
| **Ghar-Mor** | Ganadería de estepa, pieles; jinetes y exploradores; restauracionista; hostil a Volskaya | **Confederación mixta** de ghârn de estepa, seklag y clanes humanos. Es el único Estado reconocido por las cancillerías humanas donde los ghârn son mayoría |
| **Durn** | Canteras, hierro, cerveza; túneles y explosivos | Aprendió el oficio de túnel con ciudades drunvak (§5.2) |
| **Sareth** | Minería y fundición; fortines y trenes blindados | Sus trenes blindados nacieron para proteger convoyes de aetherita de las incursiones |
| **Nerath** | Comercio marítimo; neutralidad armada | Publicó la Clave Zoológica (§4); comercia con quien sea |
| **Avar** | Pastoreo, sal y caravanas; caballería ligera | Compite con Ghar-Mor por los pastos |
| **Caerwyn** | Pesca, astilleros y turba; defensa costera | Caza de dragones marinos jóvenes [abierto] |
| **Varkh** | Pesca de altura; infantería naval | — |

---

## 14. Ferrocarriles, aetherita y revolución industrial

### 14.1 Vapor y diésel-eléctrico [fusión]

En 1922 la red de Aethrion es **de vapor y de carbón** [canon]. La novedad estratégica es la locomotora **diésel-eléctrica estabilizada con aetherita**:

1. un motor diésel mueve un generador;
2. la electricidad alimenta motores de tracción en los ejes;
3. una **celda de aetherita estabilizada** regula el sistema eléctrico y sube el rendimiento.

**La aetherita no reemplaza al diésel:** la máquina necesita combustible, lubricante, repuestos y personal especializado.

### 14.2 Series [propuesta]

| Serie | Uso | Desde | Fabricantes |
|---|---|---|---|
| **ELR** («Línea») | Pasajeros, carga y transporte militar | Prototipo ELR-09 en 1909; servicio desde 1914; común hacia 1925 | Consorcios de Genovar con licencias en Eisenmark |
| **OMZ** («Industrial») | Minas, depósitos, puertos, fábricas y estaciones subterráneas | 1911 | Eisenmark y talleres kirrik bajo licencia |
| **BL** («Blindada») | Tropas, patrulla de frontera y operaciones | 1916 | Eisenmark y Sareth |
| **MT** («Montaña») | Líneas alpinas, pasos y túneles de vía estrecha | 1919 | Praga (vía estrecha) [fusión con su industria ligera] |

| Componente ELR | Descripción |
|---|---|
| Motor principal | Diésel |
| Generador | Eléctrico |
| Estabilizador | Celda de aetherita estabilizada |
| Transmisión | Eléctrica |
| Tracción | Motores eléctricos en los ejes |
| Refrigeración | Radiadores y ventilación forzada |
| Combustible | Destilados industriales |

### 14.3 Trenes militares e infraestructura [propuesta]

Una línea une capitales, regiones mineras, fundiciones, centrales de aetherita, fortalezas, puertos y guarniciones; por eso hay **regimientos ferroviarios** que protegen y reparan vías.

**Tipos de tren:** transporte de tropas, hospital, municiones, blindado, artillería, mantenimiento, minero y reconocimiento. Los trenes blindados pesan mucho en las guerras de frontera y contra ciudades subterráneas: la entrada a la Frontera Interior suele ser un túnel ferroviario.

---

## 15. Grandes conflictos históricos

| Conflicto | Época | Consecuencia | Estado |
|---|---|---|---|
| **Guerras de las Profundidades** | Antigüedad (a. E.) | Primeros choques entre pueblos de superficie y de la hondura | [propuesta] |
| **Caída de las Cuatro Coronas** | ~600 E. H. | Fin de los reinos de montaña; evacuación de Kor-Draun | [fusión con Koruna IV] |
| **Guerras de las Minas** | 1600–1800 E. H. | Expansión humana sobre territorios minerales | [propuesta] |
| **Guerras de frontera y colonias** | 1800–1900 | Ocupación de territorios y expansión ferroviaria | [propuesta] |
| **Pacto de la Campana Silenciosa** | 1881 | Praga y Zheng-Hua comparten el secreto del Aether; Koruna I | [canon] |
| **Guerra de los Pasos** | 1890–1905 | Militarización de las cordilleras; nacen los Cazadores de las Coronas | [propuesta] |
| **Koruna II** | 1904 | Expedición perdida | [canon] |
| **Conflictos de la Aetherita** | 1905–1918 | Carrera por las reservas; compañías mineras armadas | [propuesta] |
| **Crónica del Nilo** | 1909 | Austria-Hungría contra los Hierofantes del Sol | [canon] |
| **Guerra de Orvek** | 1921 | Volskaya contra Veyrn: ocho meses de trincheras, 40.000 muertos, armisticio sin tratado | [canon] |
| **Koruna III** | 1921 | Desaparece la patrulla de la Guardia de los Pasos | [canon] |
| **Guerra Continental** | 1922– | La Alianza de Eisenmark contra la Coalición de Praga; la Fractura sobre Varesk | [canon]; nombre [propuesta] |

---

## 16. Biblia militar universal

### 16.1 Las cinco dimensiones de la guerra [propuesta]

La guerra no es solo entre humanos: una división puede enfrentar a otra división, a una confederación de la estepa, a una ciudad drunvak, a una columna bharûk, a una banda kirrik, a un dragón o a una mezcla de todo.

| Dimensión | Campo |
|---|---|
| Terrestre | Llanuras, ciudades, montañas y bosques |
| Subterránea | Minas, cavernas, túneles y ruinas |
| Aérea | Aviones, cepelines, dragones, dracos y grifos |
| Marítima | Flotas, puertos y dragones marinos |
| Industrial | Ferrocarriles, centrales de aetherita y fábricas |

### 16.2 Ramas [propuesta; detalle por facción en sus documentos]

| Rama | Función | Nota de Aethrion |
|---|---|---|
| **Infantería de línea** | Tomar y sostener terreno | Fusil de cerrojo, bayoneta, granadas, casco, pala, máscara y cantimplora |
| **Infantería de asalto** | Entrar en posiciones fortificadas | Subfusiles, granadas, escudos y demolición; grupos chicos con zapadores y ametralladoras |
| **Zapadores** | Modificar el terreno | Trincheras, búnkeres, puentes, alambradas y refugios antiaéreos; reparación de vías |
| **Exploradores** | Reconocimiento | En la hondura, entrenados para leer rastros, sonidos y señales de presencia drunvak |
| **Caballería** | Exploración, enlace, flanqueo y frontera | Sigue viva en 1922: hay regiones enormes sin caminos |
| **Artillería** | Asedio y apoyo | Ligera, media, pesada, morteros, de montaña, ferroviaria y antiaérea; munición especial contra criaturas grandes |
| **Blindados** | Ruptura y apoyo | Ligero, medio, pesado, autopropulsado, transporte y recuperación; el blindaje también calcula garras y mordidas |
| **Aviación** | Caza, reconocimiento y bombardeo | Biplanos, hidroaviones y cepelines; los dragones no son «aviones enemigos» |

**Equipo a medida:** las diferencias de anatomía entre pueblos obligan a fabricar uniformes, correajes, máscaras y armas distintos. Un ejército mixto tiene una logística mucho más complicada.

### 16.3 Doctrina subterránea [propuesta]

| Entorno | Amenaza principal |
|---|---|
| Minas abandonadas | Emboscadas y derrumbes |
| Ciudades cavernarias | Combate urbano en tres dimensiones |
| Túneles industriales | Sabotaje y ataques a instalaciones |
| Ruinas antiguas | Fauna desconocida, constructos y estructuras inestables |

**Unidades especializadas:** infantería de profundidad, zapadores de profundidad, exploradores cavernarios, unidades de contención (defienden minas y estaciones) y artillería de galería (piezas compactas disparadas desde cámaras preparadas).

**Reglas que toda tropa aprende:**
- las comunicaciones se cortan;
- los disparos ensordecen y vician el aire;
- los explosivos derrumban, y **la vibración despierta cosas** [canon, Koruna IV];
- la luz delata;
- el terreno cambia después de cada combate;
- el enemigo conoce rutas que no están en ningún mapa.

### 16.4 Doctrina aérea frente a la fauna dracónica [fusión]

| Amenaza | Riesgo | Respuesta |
|---|---|---|
| Draco menor | Localizado | Protección de instalaciones |
| Guiverno | Moderado a alto | Patrullas y observación |
| Draco militar enemigo | Alto | **Drachenjäger** y antiaérea [canon] |
| Dragón occidental o alpino | Muy alto | Antiaérea especializada y vigilancia de cordilleras |
| Dragón marino | Muy alto | Defensa naval |
| Dragón oriental | Variable | Vigilancia y tratados |

**Unidades especiales** [propuesta]:
- **Cuerpo de Observación Dracónica:** registra movimientos, nidos y rutas migratorias.
- **Escuadrillas de intercepción:** reconocimiento e interceptación con aviones.
- **Servicio de Inteligencia Natural:** estudia el comportamiento de los grandes animales y lleva el registro de sus territorios.

---

## 17. Traducción a sistemas jugables

### 17.1 Equivalencias con el código [fusión]

Los ids no cambian. Lo que cambia es el **texto al jugador** cuando una campaña quiera usar el nombre canónico.

| Id de código | Dónde | Nombre canónico | Exónimo de tropa |
|---|---|---|---|
| `orcoH`, `orco` («orco hachero») | `spawnE`, v16–v19 | Ghârn guerrero | orco |
| `orcoE` | `spawnE` | Ghârn veterano | orco |
| `gorlock` (`orcoE` ×1,3, +50 % de vida) | `sp10`, v19 | **Bharûk** | orco grande |
| `bruto` | v19 | Bharûk de asalto | bruto |
| `hurlock` (`orcoE` con ballesta) | `sp10`, v19 | **Seklag** ballestero | orco de monte |
| `genglock` (`trasgo` ×1,5 de velocidad) | `sp10`, v19 | **Drunvak** | orco de mina |
| `trasgo` | `spawnE` | **Kirrik** | trasgo |
| `mino`, `minotauro` | v19 | **Murgal** | minotauro |
| `ogro` | v19 | Ogro artillero | ogro |
| `plaga`, `mago`, `custodio`, esqueletos | v16–v17, Nilo | Fenómenos (FN) | — |
| Orcos y trasgos de Black Sky | `spawnE` con corrupción | Ghârn y kirrik corrompidos por ámbar lunar | engendros |
| Vigía, Durmiente, Mariscal | `kd/src/kd_criaturas.js` | Constructos de Orun (CO) | estatuas |

En los niveles ya publicados **no hace falta cambiar nada**: los soldados hablan como soldados y dicen «orco». El nombre canónico entra en el cuaderno, en los documentos que se encuentran y en el códice.

### 17.2 Comportamiento universal [fusión con el motor cognitivo]

Cada criatura y cada pueblo debe tener comportamiento propio; no son oleadas que corren hacia el jugador. El motor cognitivo de `iron-v1-demo/ai` ya tiene casi todas las variables:

| Variable | Módulo existente |
|---|---|
| Especie y fisiología | `biology/species.js`, `anatomy.js`, `senses.js` |
| Cultura y facción | `culture/culture.js` |
| Personalidad | `personality/personality.js` |
| Memoria | `cognition/memory.js` |
| Emociones (miedo, ira, confianza) | `cognition/emotion.js` |
| Percepción (vista, oído, vibración) | `cognition/perception.js` |
| Objetivos y planificación | `planning/needs_goals.js`, `planning/goap.js` |
| Doctrina, moral y supresión | `brain_v50.js` [canon] |
| Ruido que despierta y atrae | `KD.M.noise` en Koruna IV [canon] |

**Lo que falta** [pendiente]: perfiles de especie para los gharnoideos y los kirrik (hoy `species.js` solo modela humanos), con sus propios genes de estatura, visión en penumbra y sensibilidad vibratoria.

### 17.3 Ejemplos de comportamiento [propuesta]

**Un centinela drunvak:**
1. detecta una intrusión por el ruido;
2. distingue si es un explorador, una patrulla o una fuerza militar;
3. avisa por tubo parlante y busca cobertura;
4. alerta a su comunidad y organiza la defensa;
5. pide refuerzos o se retira por una galería que no está en el mapa;
6. si está herido, busca curación;
7. **recuerda** al intruso.

Un drunvak **civil** reacciona distinto: se esconde, huye, pide ayuda o defiende a su familia.

**Un bharûk veterano:** reconoce armas y uniformes humanos, sostiene una posición, coordina a los novatos, teme a los dragones, puede desobedecer una orden suicida, intenta rescatar a un compañero y se retira cuando da la batalla por perdida.

**Un dragón territorial:** tiene nido, pareja, territorio, rutas de caza, memoria de intrusos, ciclos de cría y reacciones a aviones y cepelines. Un bombardero que sobrevuela su territorio demasiadas veces puede provocar que ataque el aeródromo **sin que ninguna misión lo haya programado**.

### 17.4 FPS y RTS [propuesta]

| FPS: guerra individual | RTS: guerra de facciones |
|---|---|
| Enemigos humanos y no humanos | Ejércitos humanos y gharnoideos |
| Patrullas y puestos de guardia | Producción industrial y ferrocarriles |
| Combate urbano y subterráneo | Minería de aetherita |
| Asedios y defensas dinámicas | Fortificaciones, caballería, artillería y blindados |
| Dragones como amenaza del entorno | Fauna territorial y dragones con voluntad |
| Civiles que reaccionan | Estados y asentamientos independientes |
| Enemigos con memoria y jerarquía | Diplomacia con pueblos no humanos |

### 17.5 Catálogo de clases compartidas [propuesta]

Fusilero, ametrallador, explorador, zapador, sanitario, oficial, caballería, infantería pesada, asalto, artillería, tripulación de blindado, ferroviario y especialista cavernario existen **en humanos y en gharnoideos**. Los kirrik tienen su propio subconjunto: explorador, zapador, saboteador, mecánico e informante.

Las diferencias no son solo números: cada pueblo necesita su esqueleto, proporciones, animaciones, equipo, voces y gestos.

---

## 18. Dirección artística

| Elemento | Identidad |
|---|---|
| Arquitectura humana | Industrial, europea de fantasía, colonial y regional |
| Arquitectura gharnoidea | Monumental, de piedra, industrial y cavernaria; sin argamasa en las ciudades viejas |
| Arquitectura kirrik | Reciclada: chapas, cañerías, piezas de máquinas y de ruinas |
| Uniformes y armaduras | 1888–1929; Primera Guerra Mundial y entreguerras |
| Armas | Cerrojo, ametralladoras y primeras armas automáticas |
| Blindados | Primera generación y entreguerras |
| Ferrocarriles | Vapor dominante; diésel-eléctricos ELR como novedad |
| Aviación | Biplanos, bombarderos y cepelines |
| Dragones | Animales creíbles, antiguos y extraordinarios |
| Criaturas | Anatomía funcional y diversidad biológica |
| Ruinas | Monumentales, antiguas y a veces habitadas |
| Aetherita | Brillo azul verdoso frío; nunca «mágico» ni con partículas de fantasía |

**Prohibido** [canon]: águilas de alas abiertas en Eisenmark, esvásticas, runas, calaveras de élite, rayos dobles y símbolos de regímenes reales. Esto incluye a los dominios gharnoideos: su heráldica es de clan (manos, herramientas, montañas y animales).

---

## 19. Canon fundacional: reglas que no se rompen

1. **Hay una sola especie humana**, *Homo sapienselfwer*. «Enano» es un componente genético, no un pueblo.
2. **No existen civilizaciones enanas.** Las grandes obras subterráneas son de pueblos humanos, gharnoideos y otros desaparecidos.
3. **Los gharnoideos** (ghârn, drunvak, bharûk y seklag) son pueblos inteligentes y civilizados, de otro género. No hay híbridos con humanos.
4. **Los kirrik** son un pueblo independiente de los gharnoideos.
5. Los pueblos no humanos pueden tener ciudades, religiones, industria y ejércitos.
6. **La hostilidad no es universal ni biológica:** siempre tiene causas.
7. Los dragones son seres vivos con conducta, territorio y necesidades; los inteligentes tienen voluntad.
8. **El Aether** es una propiedad del planeta. **La aetherita** es su forma mineral y el recurso estratégico de la industria.
9. El ámbar lunar de La Fractura **no es** aetherita.
10. En 1922 domina el vapor; la diésel-eléctrica con aetherita es la tecnología nueva.
11. El presente jugable es **1922**; la ventana tecnológica llega hasta **1929**.
12. Las fechas se escriben en **Era del Hacedor**; el nombre «Jesucristo» no se usa; el Hijo del Hacedor es Crist.
13. Las civilizaciones antiguas tienen continuidad y consecuencias en el presente.
14. Las guerras no son solo humanas.
15. Las facciones conservan la identidad cultural, política y militar de su documento.
16. **El mundo existe sin el jugador.**
17. Los exónimos vulgares («orco», «trasgo») siguen existiendo en boca de la tropa; los nombres canónicos son los de este documento.

---

## 20. Pendientes y próximos documentos

### 20.1 Para el código (no hecho en esta entrega)

- Perfiles de especie gharnoideos y kirrik en `iron-v1-demo/ai/biology/` (hoy solo hay humanos).
- Usar los nombres canónicos en el cuaderno, los documentos y un futuro códice.
- Modelos propios para drunvak, bharûk y seklag: hoy son variantes escaladas de `orcoE` y `trasgo`.
- Un modelo de celda y de veta de aetherita para las minas.

### 20.2 Próximos documentos [propuesta del usuario, aceptada]

1. **Atlas de los Pueblos de la Hondura** (recomendado primero): quince ciudades y dominios gharnoideos y kirrik, con lenguas, religiones, economía, política, fronteras y ejércitos. Así, cuando aparezcan en una campaña, el jugador entra en el territorio de otra civilización, no en una cueva de monstruos.
2. **Enciclopedia de armamentos y ejércitos 1888–1929:** catálogo técnico de todas las facciones, sobre el modelo de `PRAGA_ARSENAL.md`.
3. **Historia universal y bestiario profundo:** las Cuatro Coronas, el origen de los pueblos, la historia de los dragones, la fauna abisal y el secreto del Aether.
