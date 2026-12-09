# PRINCIPADO DE PRAGA — canon de la facción

Estado: identidad definitiva, versión 1. Sale de la propuesta del usuario (diciembre de 2026), cruzada con lo que ya
existe en el repo. Fuentes:
- `iron-v1-demo/ai/culture/culture.js` (etnias, facciones y religión);
- `iron-v1-demo/ai/environment/climate.js` (biomas);
- `v40/src/aethrion_v40.js`;
- `src/v25.js` y `src/v31_l13.js` (misión XII, «Los que quedaron atrás»);
- `README.md` §4 y §v25;
- `docs/EISENMARK_FACCION.md`.

Marcas:
- **[canon]**: ya está en el juego o en sus datos.
- **[canon-usuario]**: lo fijó el usuario en conversaciones anteriores, pero no figuraba en el repo; desde ahora queda escrito acá.
- **[propuesta]**: nace en este documento.
- **[corrección]**: un punto de la propuesta que contradecía el canon y se ajustó.

---

## 0. Correcciones a la propuesta (qué se cambió y por qué)

| # | Propuesta original | Choque con el canon | Resolución |
|---|---|---|---|
| 1 | Capital: **Pragendorf** | `v40` registra la capital de la Coalición como **Praga** [canon]. Además, «-dorf» es un sufijo de la lengua de Eisenmark, no de la praguense. | La ciudad se llama **Praga** en su lengua. **Pragendorf** es el exónimo de Eisenmark (el que usan sus mapas y su propaganda) y también el nombre de la **Casa reinante**: el príncipe es *Václav III de Pragendorf* porque su linaje recibió el título de un tratado antiguo con la Marca. Para los praguenses es un nombre incómodo, una herida histórica. La fortaleza **Hrad-Koruna** domina la ciudad alta. [corrección] |
| 2 | «Religión tradicional con monasterios» | En Aethrion solo existe la **Fe del Hacedor** (monoteísta, sin Jesucristo), y Praga es de rama **evangélica** [canon]. | La llanura es **evangélica**: predicación, himnos y templos sobrios. Los **monasterios de montaña** son anteriores y de rama **apostólica**, y custodian archivos y reliquias de las Cuatro Coronas. Esa tensión entre la ciudad evangélica y la montaña apostólica es parte del carácter nacional. [corrección] |
| 3 | La Cordillera de las Cuatro Coronas como frontera oriental de Praga | La cordillera ya existe como bioma (glaciares, bosques australes y estepas de altura) y es la **patria de la etnia montañesa volskaya** [canon]. | La cordillera está **partida**: la vertiente occidental es praguense; la oriental y los valles altos del norte son volskayos. Por eso Praga y Volskaya tienen una frontera de montaña caliente, y el paso al este, hacia Zheng-Hua, cruza territorio disputado. [corrección] |
| 4 | «Desconfianza hacia las potencias industriales» e «industria limitada» | La etnia canónica es el **praguense de la llanura**, con «obreros organizados», «cervecería» y **economía de manufactura ligera**; incluso se habla de la «llanura industrial de Praga» [canon]. | Praga **sí tiene industria, pero ligera**: textiles, vidrio, óptica, armas pequeñas, locomotoras de vía estrecha y cerveza. Le falta la industria pesada (acero, blindados, artillería pesada) que tiene Eisenmark. Desconfía de la industria **de guerra**, no de la industria en sí. [corrección] |
| 5 | Doctrina «Koruna» de maniobra, alpina y de caballería | La doctrina canónica de la Coalición es «**movilidad ferroviaria, infantería numerosa, guerra de frontera**» [canon]. | Koruna **incorpora** ese canon: el ferrocarril es la columna de la maniobra, la infantería numerosa son las milicias territoriales y la guerra de frontera es la defensa de los pasos. [corrección] |
| 6 | Uniforme y armas | El juego usa capote negro largo, pantalón gris, **casco de ala ancha M/1923** y armas **wz.29**, **Mors** y **RKM wz.28** [canon, `src/v25.js`]. Son designaciones reales y **posteriores a 1922**: anacronismos ya anotados en `EISENMARK_FACCION.md` §11. | Se mantiene el aspecto y se renombran las armas a designaciones del mundo (ver §7). El cambio en el código queda pendiente: hoy solo afecta a los rótulos del nivel 13. [corrección] |
| 7 | Inspiraciones «Bohemia, Polonia, Italia, Austria, Suiza, Eslovaquia, Hungría» | Son países reales y en Aethrion no existen como tales. | Quedan como **guía de diseño fuera del mundo** (§1). Dentro del juego nadie los nombra; todo tiene nombre propio de Aethrion. [corrección] |
| 8 | Las criaturas no aparecían | El canon dice que **los dragones de guerra con jinete son de Praga**; los de Eisenmark son dracos domesticados del Drachenhorst [canon, `EISENMARK_FACCION.md`]. La cordillera tiene **dragones alpinos** [canon]. | Se suma la **Orden de los Jinetes de la Corona** (§6.4). Es el gran activo de Praga frente a la industria de Eisenmark. [propuesta] |

---

## 1. Guía de diseño (fuera del mundo)

Esta tabla sirve para dirigir el arte y el diseño. No es historia dentro del juego.

| Referencia real | Qué aporta a Praga |
|---|---|
| Bohemia / Chequia | Identidad nacional, ciudad de torres, tradición principesca, cerveza, vidrio y cultura urbana |
| Polonia (1918–1921) | Caballería, infantería móvil, patriotismo, contraataque y gorra rogatywka |
| Norte de Italia | Tropas de montaña, artillería de montaña desarmable, fuertes en roca y teleféricos |
| Austria | Administración, burocracia principesca y oficialidad de carrera |
| Suiza | Milicia territorial, pasos fortificados y depósitos en cavernas |
| Eslovaquia | Valles, aldeas de madera, pastores y castillos sobre peñascos |
| Hungría | Aristocracia jinete y oficiales de carácter |
| Patagonia (bioma ya canónico de la cordillera) | Estepas de altura, lagos glaciares, viento y alerces |

---

## 2. Geografía [propuesta, sobre el bioma canónico]

Praga es un **país de contrastes**, de tamaño medio, sin salida propia al mar abierto. Su comercio marítimo depende de Veyrn, y esto explica la alianza (§4).

| Región | Paisaje | Gente | Valor estratégico |
|---|---|---|---|
| **Norte · Bosques de Praga** | Montañas nevadas, coníferas, lluvia y aldeas fortificadas | Leñadores, cazadores y guardabosques | Es el escenario de la misión XII («Los que quedaron atrás»): bosque nocturno, granjas y el tren de refuerzos [canon]. |
| **Centro · Llanura del Vltara** | Valles fértiles, río navegable, ciudades de torres e industria ligera | **Praguenses de la llanura** [canon]: obreros, cerveceros y burguesía | Corazón demográfico e industrial; red ferroviaria radial. |
| **Sur · Mesetas de Sedmá** | Meseta seca, viento, lagos glaciares y pasos de roca | Pastores, guarniciones y salineros | Pasos hacia los vecinos neutrales; depósitos en cavernas. |
| **Este · Cuatro Coronas (vertiente occidental)** | Glaciares, bosques australes, estepa de altura, alerce y pino negro [canon] | Montañeses, monjes y jinetes de dragón | Ruinas de las Cuatro Coronas, monasterios, **dragones alpinos** y el paso hacia Zheng-Hua. Frontera disputada con Volskaya. |
| **Oeste · La Marca Fronteriza** | Colinas, fuertes y vías dobles | Población mixta: hay oficiales de Eisenmark nacidos en «la llanura industrial de Praga» [canon] | Frontera militar con Eisenmark y primer frente de 1922. |

**Capital:**
- **Praga** (Pragendorf para Eisenmark), sobre el río Vltara.
- La ciudad alta es **Hrad-Koruna**: fortaleza de montaña, palacio principesco y archivo de Estado.
- La ciudad baja es industrial y obrera.

**Arquitectura:**
- Piedra oscura, tejados de pizarra, torres de aguja y relojes astronómicos.
- Estaciones de hierro y vidrio, monasterios colgados de la roca y fuertes excavados.
- Las Cuatro Coronas dejan ruinas que son **anteriores a todo**: arcos de una piedra que nadie sabe tallar.

**Calendario:**
- Vale el de Aethrion: año de 410 días, día de 25 horas, dos soles y dos lunas.
- El año praguense empieza con la **Noche de las Coronas**, cuando las dos lunas salen juntas sobre la cordillera.

---

## 3. Gobierno y carácter nacional

- **Nombre oficial:** Principado Soberano de Praga. [propuesta]
- **Gobierno:** monarquía principesca constitucional, con tres poderes:
  - un **Consejo de Estados** (la alta nobleza territorial y los abades de montaña);
  - una **Dieta** elegida (burguesía y obreros);
  - el príncipe, que conserva el mando militar y la diplomacia.
- **Jefe de Estado:** **Václav III de Pragendorf**. [canon-usuario]
- **Comandancia de Praga:** la autoridad militar de las zonas de guerra; firma el toque de queda que se ve en la misión XII. [canon]
- **Carácter:**
  - Orgullo histórico y regional fuerte: cada valle tiene su santo, su cerveza y su escudo.
  - Diplomacia cuidadosa y desconfianza profunda hacia la **industria de guerra** de Eisenmark.
  - Tres sociedades: aristocracia jinete, burguesía e industria ligera de la llanura, y comunidades rurales y montañesas.
  - El ejército es prestigioso, pero la llanura obrera **desconfía del ejército** [canon]. La movilización de 1922 dividió a las familias.
- **Fe del Hacedor:**
  - La llanura es evangélica [canon].
  - La montaña es apostólica, con sus monasterios-archivo.
  - Patronos nacionales: **Santa Vesna** (cosechas y montañas) para las tropas de montaña y **San Veren** (viajeros y ferroviarios) para el ferrocarril militar [santos canónicos].
- **Peso real:** Praga no es una superpotencia. Es un Estado medio que resulta **imprescindible por su posición**: controla los pasos entre el oeste industrial y el este de Zheng-Hua.

---

## 4. Relaciones

**Coalición de Praga** [canon: `v40` y `culture.js`]:
- **Principado de Praga**: núcleo político y militar.
- **Zheng-Hua**: socio estratégico y potencia oriental. Le da **carbón**, del que depende la Coalición [canon], y tecnología; recibe a cambio los pasos y los archivos.
- **Veyrn**: aliado militar y potencia marítima. Le da a Praga la salida al mar; su guerra con Volskaya (Orvek 1921, Golfo de Hierro, Varesk 1922) es un frente de la misma contienda.

**Alianza de Eisenmark** [canon]: Eisenmark, Volskaya, Argentum y Genovar.
- En 1922, Eisenmark combate directamente contra Praga y Zheng-Hua [canon]: Taikin, Kaltfjord y la misión XII.
- Volskaya disputa con Praga la cordillera.

**Neutrales** [canon]: Vardenia, Caerwyn, Avar, Sareth, Nerath, Durn, Ghar-Mor y Varkh.
- Praga comercia por el sur con Sareth (hierro) y con Durn (canteras y túneles).
- Durn enseñó a los ingenieros praguenses a excavar fuertes.

**El Pacto de la Campana Silenciosa (1881)** [canon-usuario]:
- Acuerdo secreto entre Praga y Zheng-Hua sobre el **Aether** y los conocimientos hallados en las ruinas de las Cuatro Coronas.
- Se llama así porque se firmó en el monasterio de Zvon, cuya campana no tiene badajo desde la fundación. [propuesta]
- Explica por qué la alianza va más allá del carbón: los dos Estados comparten algo que no le cuentan a nadie, tampoco a Veyrn.
- Eisenmark sospecha que existe; sus agentes buscan el texto.

---

## 5. Doctrina militar: Sistema Koruna

Es una síntesis propia de Aethrion. **Integra la doctrina canónica de la Coalición: movilidad ferroviaria, infantería numerosa y guerra de frontera.**

1. **El tren como caballo de batalla.** La red radial desde Praga lleva reservas al frente amenazado. Trenes blindados ligeros y vía estrecha de montaña.
2. **Infantería numerosa.** Milicia territorial por valles: cada aldea defiende su paso, al estilo de la milicia de cantón.
3. **Defensa del terreno.** Fuertes en roca, depósitos en cavernas, posiciones preparadas en tiempos de paz y teleféricos de abastecimiento.
4. **Contraataque concentrado.** Cuando el enemigo se estira, la caballería y la infantería móvil golpean el flanco. Es la herencia de los jinetes de la llanura.
5. **El aire es de los dragones.** En lugar de aviación pesada, la Orden de los Jinetes de la Corona reconoce y ataca (§6.4).
6. **Oficialidad profesional**, salida de la academia de Hrad-Koruna.

**Debilidades** (igual de importantes):
- Industria pesada escasa: pocos blindados y casi nada de artillería pesada.
- Depende del carbón de Zheng-Hua y de la salida al mar de Veyrn.
- No aguanta una guerra larga de desgaste contra Eisenmark.
- La llanura obrera no quiere esta guerra.
- Los dragones son pocos, lentos de criar y vulnerables a la artillería antiaérea de Eisenmark.

---

## 6. Ejército: cuatro identidades visuales

Base común: el uniforme canónico (§7). Cada rama agrega su silueta.

### 6.1 Infantería de línea (Pěchota)

- **Inspiración:** Polonia y Europa central.
- **Aspecto:** capote negro largo, pantalón gris y casco de ala ancha; los oficiales llevan **rogatywka** [canon].
- **Papel:** la masa de la Coalición; trenes y contraataques.

### 6.2 Tropas de montaña: Cazadores de las Coronas (Korunní myslivci)

- **Inspiración:** tropas alpinas y milicia de montaña.
- **Aspecto:**
  - capote corto o chaqueta de lana gris verdosa;
  - sombrero de fieltro con pluma negra de águila de la cordillera, en lugar del casco;
  - polainas, piolet, cuerda y esquís;
  - mula para la artillería desarmable.
- **Patrona:** Santa Vesna.
- **Papel:** pasos, fuertes en roca y patrullas de glaciar.

### 6.3 Guardia de Hrad-Koruna

- **Inspiración:** aristocracia austrohúngara.
- **Aspecto:** dolmán negro con alamares de plata, pelliza, chacó o casco con cimera y sable.
- **Papel:** guardia del príncipe; a caballo, son la caballería de choque de la llanura (ulanos).

### 6.4 Orden de los Jinetes de la Corona [propuesta, basada en el canon de los dragones de Praga]

- Jinetes nobles y montañeses que crían **dragones alpinos** de la cordillera.
- Los dragones de guerra con jinete son de Praga [canon]. Un dragón como el que dobla el cañón del tanque en la misión XIII es el arma que Eisenmark más teme.
- **Aspecto:** cuero acolchado, capa de piel, gafas y lanza o carabina corta.
- **Oficio:** reconocimiento sobre los pasos, ataque a columnas y enlace con los monasterios.

---

## 7. Uniforme y armamento (1922)

**Uniforme** [canon, `src/v25.js` `prg13`]:
- capote negro largo y pantalón gris;
- casco de ala ancha; los oficiales llevan rogatywka;
- correaje de cuero con cartucheras dobles y distintivos claros en el cuello.

**Corrección de fecha:**
- El casco deja de llamarse «M/1923» y pasa a ser el **casco modelo 19 (P/19)**.

**Armas: nombres del mundo**, que reemplazan a las designaciones reales posteriores a 1922 [corrección]:

| Hoy en el juego (real y anacrónico) | Nombre en Aethrion | Rol |
|---|---|---|
| Fusil wz.29 | **Fusil Koruna P/98** (cerrojo, 5 cartuchos) | Fusilero |
| Subfusil «Mors» | **Subfusil Mors P/20** (se conserva el nombre «Mors»: la muerte, en la lengua antigua) | Tirador de asalto |
| RKM wz.28 | **Fusil ametrallador Sokolík P/21** | Ametrallador |
| — | **Cañón de montaña Vesna 7,5 cm** (se desarma en 6 cargas de mula) | Cazadores de las Coronas |
| — | **Tren blindado ligero clase Vltara** | Doctrina ferroviaria |

La renombración en el código del nivel 13 (`k8n` y la HUD) está **pendiente**. Este documento fija los nombres.

---

## 8. Tema narrativo

Los praguenses llevan siglos viviendo sobre las ruinas de las **Cuatro Coronas**. No son solo habitantes de una cordillera: son **custodios involuntarios** de una historia que ni ellos comprenden del todo.

- Los monasterios guardan archivos que ningún abad sabe leer entero.
- Los dragones alpinos anidan en las coronas en ruinas y solo se dejan montar por quienes nacieron en los valles.
- El Pacto de 1881 es el primer intento serio de entender el Aether de las coronas, y lo hicieron con un socio extranjero, Zheng-Hua, en secreto.
- Eisenmark no viene solo por los pasos y las vías: viene por lo que hay **debajo**.

**Contraste con las otras facciones:**

| Facción | Qué representa |
|---|---|
| Eisenmark | Maquinaria militar industrial |
| Volskaya | Masa y artillería |
| Veyrn | Potencia marítima |
| Zheng-Hua | Tradición oriental y tecnología |
| **Praga** | **Tradición, movilidad, ingeniería y guerra de montaña: la facción más elegante, versátil y especializada en su geografía** |

---

## 9. Nombres (de la etnia canónica `pragense_llanura`)

- **Hombres:** Zdenek, Mirek, Vojtech, Jiri, Ladislav, Kamil, Ondrej, Rostislav, Ivan, Tomas.
- **Mujeres:** Vera, Jitka, Milada, Eva, Hana, Dagmar, Ivana, Kveta, Lenka, Zdena.
- **Apellidos:** Novotny, Svoboda, Kucera, Vesely, Prochazka, Kral, Jelinek, Ruzicka, Barto, Malik.
- **Costumbres:** obreros organizados, fútbol de barrio, cervecería y desconfianza del ejército [canon].
- **Montaña** [propuesta]: canto de pastores, pluma de águila en el sombrero y luto por los aludes.

## 10. Pendientes para el código (no hechos en esta entrega)

1. Renombrar en el nivel 13 (`src/v25.js`, `k8n`/HUD) wz.29 → Koruna P/98, Mors → Mors P/20 y RKM wz.28 → Sokolík P/21.
2. Variante de uniforme para los Cazadores de las Coronas (sombrero con pluma) y la Guardia de Hrad-Koruna.
3. Sumar la etnia `korunni_horal` (montañés praguense de la cordillera) a `culture.js`. Hoy solo existe la de la llanura.
