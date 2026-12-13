# Aethrion · Las Escrituras Antiguas y la Fe del Hacedor

**Estado:** Fase I (análisis y arquitectura). Ningún texto de este documento es canon hasta que el creador lo apruebe.
**Etiquetas:** `[1 canon]` confirmado en el juego/docs · `[2 propuesta]` canon nuevo propuesto · `[3 hipótesis]` solo dentro del mundo, nunca se confirma · `[4 descartado]`.

---

## 0. Regla de originalidad

El material de partida es un manual de estudio con derechos de autor de una institución religiosa real. Se usa **solo** como inspiración de estructura y de temas universales (registros sepultados, migraciones, profetas contra reyes corruptos, ciclos de orgullo y ruina, un libro sellado, un salvador que visita a un pueblo). **No se copia texto, nombres, frases, episodios ni doctrina.** Todo lo que sigue está escrito desde cero y ambientado en Aethrion. No se presenta ninguna religión ficticia como doctrina oficial de iglesias reales.

---

## 1. Auditoría de la religión actual de Aethrion

### 1.1 Lo confirmado `[1 canon]`

| Elemento | Canon actual | Fuente |
|---|---|---|
| Fe mayoritaria | **Fe del Hacedor** (`fe_del_hacedor`): monoteísmo. El Hacedor creó el universo. | `culture.js` |
| Calendario | **Era del Hacedor (E. H.)**; lo anterior es a. E. Las fechas del juego (1881, 1909, 1922) son E. H. | Bestiario §3.1 |
| Cuatro ramas | **Ortodoxa** (liturgia, iconos, ayuno, autoridad sinodal), **apostólica** (sacramentos, santos, peregrinación), **evangélica** (predicación, conversión personal, himnos), **restauracionista** (restauración de la iglesia primitiva, profetas, comunidad) | `culture.js` |
| Santos | Veren, Alda, Corvus, Ilse, Bran, Nerea, Ogmar, Vesna (viajeros, sanación, soldados, hogar, herreros, marineros, mineros, cosechas) | `culture.js`, `PRAGA_EJERCITO.md` |
| Prácticas | Oración antes del trabajo, ayuno de invierno, peregrinación, confesión, limosna, bendición de herramientas | `culture.js` |
| Supersticiones | No silbar en la mina, pan en el umbral, sal sobre el hombro, no nombrar a los muertos tras el sol | `culture.js` |
| Rama por pueblo/facción | Ortodoxa: Eisenmark, Volskaya, Sareth, Durn · Evangélica: Praga, Vardenia, Varkh · Restauracionista: Avar, Ghar-Mor, Zheng-Hua, namarí · Apostólica: Caerwyn, Nerath, serevana, eirhamés | `culture.js` |
| Praga | Llanura evangélica; monasterios apostólicos de montaña que guardan reliquias y archivos de las Coronas | `PRAGA_FACCION.md` |
| Cuatro Coronas | ~7000 a. E. a ~600 E. H.; Orun confirmada; otras tres abiertas | Bestiario §12.3 |
| Aether | Propiedad física del planeta, no magia; se concentra bajo las Coronas | Bestiario |

### 1.2 El único choque con el pedido

El repo dice «**No existe Jesucristo en Aethrion**» (`culture.js` línea 295, Bestiario fila 6 y línea 880, `02_CAMPANA.md` línea 139). El creador pide ahora que exista el **Hijo del Hacedor**, que en el mundo se llama **Crist**.

**Resolución (se mantiene el espíritu de la regla):**
- El nombre **«Jesucristo» sigue sin existir** en Aethrion, igual que «Dios», «Cristo/Jesús» como etiquetas reales. El Hijo se llama **Crist**. Es la misma política que ya reemplazó Nilo→Karanwa y los santos reales por Corvus/Vesna.
- «Antes/después de Cristo» sigue siendo imposible como convención: el calendario es la **Era del Hacedor**.
- Enmienda `[2]`: las tres líneas pasan de «no existe Jesucristo» a «el nombre "Jesucristo" no se usa; el Hijo es **Crist**».

---

## 2. Teología de Aethrion (propuesta de fusión)

Principio rector: **un solo Hacedor, tres modos de presencia, y una Madre con varios rostros que no es una cuarta persona divina.**

### 2.1 El Hacedor `[1]` (creador)
Origen de todo. Sin imagen. En la rama ortodoxa se lo representa con el icono vacío (un marco sin figura); en la evangélica, solo con la Palabra.

### 2.2 Crist `[2]` (el Hijo, la Palabra)
- Hijo y Palabra del Hacedor, que vive entre los hombres, enseña, muere por su pueblo y vuelve. Mismo ser que el Hacedor, no una divinidad nueva.
- **Propuesta de cronología:** el año **1 E. H.** marca su venida. Así «Era del Hacedor» significa «la era en que el Hacedor caminó entre nosotros». Su vida cae en los últimos siglos de las Cuatro Coronas (que terminan ~600 E. H.), lo que da un puente natural entre las Escrituras Antiguas y el cristianismo propio de Aethrion.
- **Dónde vivió:** región por decidir; sugerencia: la cuenca baja de Karanwa. `[3]` hipótesis: algunos monjes dicen que visitó también a los pueblos de las Coronas.
- **En el juego:** aparece como «el Hijo», «la Palabra» o «Crist». Nunca como «Jesús».

### 2.3 Alma `[2]` (aliento, Espíritu, energía)
- El soplo del Hacedor que sostiene y consuela. En las plegarias: «el Alma que nos sostiene».
- **Relación con el Aether:** `[3 hipótesis]` — los monjes sostienen que el Aether es el rastro material del Alma en el mundo; los ingenieros de Eisenmark dicen que es solo un mineral. **Se mantiene sin confirmar en toda la saga.** Esto protege el canon «Aether = propiedad del planeta, no magia».

### 2.4 La Madre `[2]` — un solo principio, cuatro rostros

La Madre **no es una cuarta persona**: es el rostro de cuidado que el Hacedor tiene hacia el mundo. Cada cultura la venera en una forma:

| Rostro | Equivalente cultural | Nombre en el mundo (aprobado) | Quién la venera |
|---|---|---|---|
| **Tierra / raíces** | Pachamama | **Maohm**, «la que sostiene el suelo» | Pueblos agrarios, namarí, ormí, varendi, montañeses |
| **Guardiana de la resistencia** | Andraste | **Randrast**, «la que cuida al pueblo en la guerra» | Caerwyn, Varkh, Vardenia, guerrillas |
| **Madre de Crist** | Virgen María | **Maren** | Apostólica (intercesión), ortodoxa (iconos) |
| **Madre Patria** | culto cívico | por Estado: *Mutter Eisen*, *Matushka Volska*, *Matka Koruna*… | Naciones; es **civil**, no divino |

Los santos `[1]` (Alda, Vesna, Ilse…) se reinterpretan como **servidores de la Madre**.

**Cómo la ve cada rama:**
- **Apostólica:** venera a Maren, pide su intercesión.
- **Ortodoxa:** la honra en iconos y fiestas; el culto a la Patria es respetado pero secundario.
- **Evangélica:** honra a la madre de Crist como mujer ejemplar; desconfía de Maohm y de la Patria como idolatría.
- **Restauracionista:** busca en las Escrituras Antiguas una **Madre celestial** primitiva; es la rama más abierta a Maohm.

### 2.5 Relación con las ramas y las Escrituras

El corpus nuevo (§4) es **canon propio de la rama restauracionista** (Avar, Ghar-Mor, Zheng-Hua, namarí). La ortodoxa y la apostólica lo guardan como **apócrifo venerable**. La evangélica lo sospecha. Esto da conflictos internos sin ridiculizar a nadie.

---

## 3. Tabla de canon y enmiendas

| Elemento | Nivel | Nota |
|---|---|---|
| Hacedor único | 1 | |
| Crist como Hijo y Palabra | 2 | Pendiente de aprobación |
| Alma como Espíritu | 2 | |
| Alma = Aether | 3 | Nunca se confirma |
| La Madre con cuatro rostros | 2 | Nombres Maohm/Randrast/Maren provisionales |
| 1 E. H. = venida de Crist | 2 | Pendiente |
| Escrituras = canon restauracionista | 2 | |
| «Jesucristo» como nombre | 1 (prohibido) | Se enmienda la frase, no la regla |
| Maldición de piel / razas malditas | 4 | **Descartado absolutamente** |
| Contenido específico de la fuente real (personas, lugares, estructura eclesiástica, rituales, historia) | 4 | Descartado |

**Enmiendas aplicadas en este commit:** `culture.js` línea 295, Bestiario fila 6 y línea 880, `02_CAMPANA.md` línea 139.

---

## 4. FASE I

### A) Estructura de la fuente (qué tiene, no qué dice)
Registro compilado por un editor que resume registros más antiguos; dos tradiciones paralelas que se unen; migraciones y travesías; ciclos de prosperidad, orgullo, caída y arrepentimiento; profetas contra gobernantes corruptos; conspiraciones político-religiosas; una parte sellada; testigos; placas enterradas y recuperadas; visita de un salvador resucitado; piedras de interpretación.

### B) Matriz de conceptos usables

| Concepto de la fuente | Uso en Aethrion | Transformación |
|---|---|---|
| Editor-compilador | Un **Compilador** anónimo de Zvon que reúne tablillas | Es un monje archivista; sus notas al margen son recurso de juego |
| Registros paralelos | Dos tradiciones: la **de la piedra** (Orun) y la **de los pasos** (gharnoidea) | Se contradicen en detalles |
| Migración/travesía | Éxodo de un pueblo de Orun por los túneles y el mar interior | Sin relación con ninguna historia real |
| Ciclo orgullo/ruina | Cada Corona cae por una causa distinta | Una por soberbia, otra por plaga, otra por guerra civil |
| Conspiraciones | **Las Manos Ocultas**, hermandad que controla minas | Política, no ocultista |
| Parte sellada | Un volumen cuyo sello es una **aleación con aetherita** | Solo se abre con un artefacto |
| Placas enterradas | Tablillas de piedra en santuarios dracónicos | Fragmentos coleccionables |
| Salvador que visita | Crist visita a pueblos de las Coronas | Solo en el Evangelio de la Promesa, y como **apócrifo** |
| Piedras de interpretación | Cristales de aetherita que traducen glifos | Reliquia de misión, de poder limitado |

### C) Elementos a transformar a fondo
- **Pueblos enemistados por religión:** se vuelven **ciudades rivales** sin raza maldita.
- **Rey-profeta:** se convierte en **Guardián de la Campana**, que no gobierna.
- **Final de la civilización:** pasa a ser la evacuación de Kor-Draun (ya canon).

### D) Elementos que NO se incorporan `[4]`
- Todo el vocabulario, nombres propios y lugares de la fuente.
- Cualquier historia de personas o de una iglesia real.
- **La maldición de piel oscura.** Los ghârn y kirrik **no** son «malditos»: tienen su propia cultura, historia y religión.
- Debates sobre estructura eclesiástica, diezmo, ordenanzas de templo, poligamia, etc.
- Citas o paráfrasis cercanas.

### E) Arquitectura: *Las Crónicas de las Dos Coronas*
Siete libros (propuesta, ordenable):

1. **Libro de los Primeros Testigos** — creación del mundo y de los dos soles.
2. **Crónicas de las Coronas Sepultadas** — cuatro reinos, Orun y la Campana.
3. **Libro de los Caminantes** — éxodos por los túneles.
4. **Profecías del Umbral** — anuncios de caída y de una Palabra venidera.
5. **Anales de la Sangre y del Pacto** — guerras, alianzas, las Manos Ocultas.
6. **Evangelio de la Promesa** — visita de Crist (apócrifo).
7. **Libro de las Últimas Vigilias** — el sellado y la espera.

### F) Cronología preliminar `[2]`

| Fecha | Evento |
|---|---|
| ~7000 a. E. | Primeros asentamientos de la Piedra Profunda |
| ~5000 a. E. | Reino ghârn de los pasos altos |
| ~3000 a. E. | Santuarios dracónicos; tercera Corona |
| ~1500 a. E. | Orun alcanza su apogeo; la Campana |
| ~300 a. E. | Profecías del Umbral |
| 1 E. H. | Venida de Crist |
| ~100–400 E. H. | Las Manos Ocultas; guerras |
| ~600 E. H. | Caída de las Coronas; evacuación de Kor-Draun |
| 1881 E. H. | Pacto de la Campana Silenciosa |

### G) Relación con las Coronas y los pueblos
- **Ghârn:** autores de la segunda Corona; sus «Antepasados de la Roca» son un culto propio, **no** idolatría.
- **Kirrik:** testigos y transcriptores, con su propio registro.
- **Dragones:** compañeros en la tercera Corona; santuarios con inscripciones por especie.
- **Cuarta Corona:** su símbolo anterior queda **abierto**.

### H) Preguntas para el creador
1. ¿Aprobás **Crist** y **1 E. H. = su venida**?
2. ¿Nombres de la Madre: **Maohm, Randrast, Maren** o preferís otros?
3. ¿Se confirma o se deja siempre como duda que **Alma = Aether**?
4. ¿Las Escrituras son canon de la rama **restauracionista**?
5. ¿Dónde vivió Crist: Karanwa u otra región?
6. ¿Pasamos a Fase II (redactar los siete libros) o primero llevamos esto al juego (diarios, tablillas, Koruna IV)?

---

## 5. Integración en el juego (cuando se apruebe)
- **Koruna IV:** tablillas y diarios de expedición en las ruinas; el epílogo «la cuarta corona ha regresado» enlaza con el Libro 7.
- **Okrim (prólogo):** recuerda a su abuela rezando a Maohm.
- **Monasterios de Praga:** archivos con apócrifos que nadie quiere traducir.
- **Coleccionables:** fragmentos de placas con texto en pantalla.

## 6. Muestra (texto original, tono de Libro 1)

> Antes de los soles no había dónde ponerse de pie.
> El Hacedor dijo una palabra, y la Palabra fue Hijo; respiró, y el aliento fue Alma.
> Y de la unión de los tres nació la Madre, que no es otra, sino el cuidado del Hacedor vuelto suelo.
> Así se levantó el primer paso entre las piedras, y quien lo caminó no tuvo nombre.

---

## 7. Decisiones del creador (aprobadas)
- **Crist** y **1 E. H. = su venida**: aprobados.
- Nombres de la Madre: **Maohm** (tierra), **Randrast** (guardiana), **Maren** (madre de Crist). *Madre Patria* sigue siendo culto civil por Estado.
- **Alma ≠ Aether, pero convergen**: no son lo mismo; donde el Alma actúa, el Aether responde. Nunca se explica del todo.
- Las Escrituras son de la **Fe Original**: el tronco del que nacen las cuatro ramas. La restauracionista dice restaurarla; las otras tres la leen a su manera.
- Crist vivió en las cordilleras de las Cuatro Coronas, en **Ammarvel, la Ciudad Anillada**, fortaleza-urbe en un valle cerrado, con tres murallas concéntricas.
- Los textos completos están en `docs/escrituras/CRONICAS_DE_LAS_DOS_CORONAS.md` y los fragmentos para el juego en `assets/lore/escrituras.json`.
