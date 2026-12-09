# ARSENAL DEL PRINCIPADO DE PRAGA — catálogo oficial de armamento, edición militar de 1922

Estado: versión 1. Fusiona la propuesta del usuario (diciembre de 2026) con el canon ya fijado en:
- `docs/PRAGA_FACCION.md` (identidad);
- `docs/PRAGA_EJERCITO.md` (organización);
- `docs/EISENMARK_FACCION.md` (armas de la Marca);
- `src/v25.js` (praguenses del nivel 13).

Marcas:
- **[canon]**: ya está en el juego o en un documento anterior.
- **[propuesta]**: nace acá.
- **[fusión]**: se combinaron dos versiones que no coincidían.
- **[corrección]**: chocaba con el canon y se ajustó.

**Este documento manda sobre los nombres, los fabricantes y las fichas de las armas.** `PRAGA_EJERCITO.md` §6 ahora remite acá.

**Regla de diseño:** cada arma tiene que reconocerse sin leer su nombre.
- **Estética:** centroeuropea, con acero pavonado azul oscuro, nogal, piezas mecanizadas, líneas apenas curvas y detalles de **latón y amarillo corona**.
- **Carácter:** refinada, funcional y reparable, pensada para las manos y las marchas de las tropas de montaña.
- **Materiales (1922):** madera, acero, bronce, latón y cuero, con mecanizado industrial de principios de siglo. Sin polímeros, sin ópticas electrónicas, sin rieles y sin ningún mecanismo posterior a la época.
- **Tecnología del mundo:** «industria de 1890 con capacidades selectivas de 1943» [canon, `culture.js`]. Praga se queda del lado de 1890–1922.

---

## 0. Correcciones y fusiones

| # | Propuesta | Choque | Resolución |
|---|---|---|---|
| 1 | **Arsenal Real de Pragendorf (ARP)** | Praga es un principado, no un reino, y **Pragendorf** es el nombre que usa Eisenmark (y el de la Casa reinante), no el praguense [canon, `PRAGA_FACCION.md` §0]. | Pasa a **Arsenal Principesco de Praga (APP)**, en la ciudad baja industrial a orillas del Vltara. Sus armas llevan «APP» grabado en el cajón. [corrección] |
| 2 | **Moravia Maschinenwerke**, **Silesia Metallurgie**, **Tatra-Werke** | Moravia, Silesia y Tatra son lugares (y una marca) reales. Además, *Maschinenwerke*, *Metallurgie* y *Werke* son palabras de la lengua de **Eisenmark** o extranjeras: un fabricante praguense no se llamaría así. | Quedan como **Strojírny Vltara** (Talleres Mecánicos del Vltara: automáticas), **Hutě Sedmá** (Fundiciones de Sedmá: artillería, morteros, antiblindaje y granadas) y **Kolář a synové** (Kolář e Hijos: montajes, cureñas y vehículos; ya hacían el camión Kolář vz.19 [canon, `PRAGA_EJERCITO.md`]). **Štern & Koruna** se mantiene: es praguense y encaja. [corrección] |
| 3 | **Detalles granate** en las armas y **banda granate** en la granada | El granate (`0x7a1a24`) es el color de Eisenmark y quedó prohibido en Praga [canon, `PRAGA_EJERCITO.md` §7]. | Los detalles pasan a **latón** y **amarillo corona** (`0xc8a030`). La granada de fragmentación va **sin banda**, con la corona estampada, para no confundirse con la amarilla de señalización. [corrección] |
| 4 | Convención con «vz.» **y** «M» | *Vzor* ya significa «modelo»: tener dos prefijos para lo mismo genera nombres como «Koruna M19» y «Silesia M21» junto a «Praga vz.19». `PRAGA_EJERCITO.md` fijó una sola norma, **vz. + año** [canon]. | Todo lleva **vz.** «M» desaparece; se conservan los sufijos de variante **C, A, T, R** y se agrega **D** (*dýmová*, humo) y **S** (*signální*, señal). [fusión] |
| 5 | Sufijo **Pz** y nombre **PzB-21** | *Pz* (*Panzer*) es abreviatura de la lengua de Eisenmark. Un arsenal praguense no rotularía así su propia arma. `PRAGA_EJERCITO.md` ya lo había llamado **Kladivo vz.21** [canon]. | **Kladivo vz.21 Pt** (*Pt*, *protitankový*: «antiblindaje» en praguense). El calibre pasa a 13,2 × 92 mm **Pt**. [fusión] |
| 6 | Subfusil **Koruna vz.21** | El subfusil praguense se llama **Mors** desde el nivel 13 [canon], y `PRAGA_EJERCITO.md` lo fijó como **Mors vz.21**. | Designación oficial **Mors vz.21**, de Strojírny Vltara. «Koruna» se reserva para la familia de fusiles cortos (punto 6). [fusión] |
| 7 | **Koruna vz.21A** (fusil alpino) y **Koruna vz.21** (subfusil) con el mismo número | Rompe la regla del propio catálogo: «las variantes conservan la silueta de su familia». Una «A» de un subfusil no puede ser un fusil de cerrojo. | Familia **Koruna vz.21**: el **fusil corto** base (asalto y Fusileros Montados; ya estaba en `PRAGA_EJERCITO.md` [canon]) y su variante **vz.21A** alpina (mate, anillas desplazadas y punto de mira protegido). El subfusil es **Mors**. [corrección] |
| 8 | Fusil de tirador **Štern vz.22T** frente a **Kordek vz.22** de `PRAGA_EJERCITO.md` | Dos nombres para la misma arma. | **Štern vz.22T «Kordek»**: lo fabrica Štern & Koruna, y la tropa le dice «Kordek» por el general Jan Kordek, que impuso su adopción. [fusión] |
| 9 | Ametralladora pesada **Moravia vz.18** frente a **Praga vz.18** de `PRAGA_EJERCITO.md` | Dos nombres, y uno con región real. | **Vltara vz.18**. [fusión] |
| 10 | Mortero **Silesia M21**, 76 mm, de **retrocarga** | Región real y «M». Además, un mortero ligero de campaña de 1921 y ánima lisa **se carga por la boca** (avancarga): la retrocarga no tiene sentido mecánico ahí. `PRAGA_EJERCITO.md` ya tenía el **Minomet vz.19 de 81 mm** de las compañías de morteros [canon]. | Quedan **dos** morteros: el **Minomet vz.19** de 81 mm, más pesado, de compañía; y el **Minomet vz.21 «Lehký»** de 76 mm, avancarga, el ligero de batallón que propusiste (42 kg y 3 sirvientes). [corrección y fusión] |
| 11 | Cañón anticarro **Praga M22** de 37 mm | `PRAGA_EJERCITO.md` decía que la antiaérea Koruna vz.20 y la anticarro eran «la misma pieza en otra cureña». | Se separan: **Koruna vz.20** es la antiaérea de tiro rápido de 37 mm (1920) y el **Sedmá vz.22** es el anticarro de 37 mm con escudo y ruedas de radios (1922, pocas unidades). [fusión] |
| 12 | Granadas: **Vlk M20** frente a «Praga vz.19 defensiva», «Koruna vz.20 ofensiva» y «Vlk vz.21 fumígena» de `PRAGA_EJERCITO.md` | Familias que se superponen. | Ver la ficha 13: **Vlk vz.20** (fragmentación, reglamentaria), **vz.20D** (humo), **vz.20S** (señal), **Praga vz.19** (defensiva pesada, existencias viejas) y **Koruna vz.20** (ofensiva de tiro corto, para asalto). [fusión] |
| 13 | Comparación con Eisenmark: «Eisenmark **M16**», «MG de línea», «MG pesada de posición» | Las armas de la Marca ya tienen nombre propio [canon]: fusil **Ew-R9**, ametralladora ligera **Ew-MG12**, pesada de afuste **MG 08**, subfusil **MP 22**, pistolas **C10** y **Lugy**, Stielhandgranate y Panzerfaust. | La tabla §10 usa los nombres canónicos de Eisenmark. [corrección] |
| 14 | Fábricas «en Moravia, Silesia y los valles alpinos» | Regiones reales. | Fábricas en el **Vltara** (Praga baja), **Sedmá** (fundiciones del sur) y los **valles de las Coronas** (talleres alpinos y Štern). [corrección] |
| 15 | La materia prima no aparecía | Canon: Praga depende del **carbón de Zheng-Hua** y compra **hierro a Sareth**; los **canteros de Durn** enseñaron a excavar [canon, `PRAGA_FACCION.md`]. | Hutě Sedmá funde hierro de Sareth con coque de Zheng-Hua. Cuando faltan, se para la artillería antes que los fusiles (§9). [propuesta] |

---

## 1. Convención de nombres

**Formato:** `[Familia o fabricante] vz.[año de adopción, dos cifras][sufijo]`. Por ejemplo: Praga vz.19, Koruna vz.21A, Štern vz.22T.

| Elemento | Significado |
|---|---|
| **vz.** | *vzor*: modelo reglamentario adoptado |
| **C** | Corta o carabina |
| **A** | Alpina: mate, anillas desplazadas, piezas simplificadas |
| **T** | Tirador: cañón seleccionado y anteojo |
| **R** | Experimental o de reserva |
| **D** | Humo (*dýmová*) |
| **S** | Señal (*signální*) |
| **Pt** | Antiblindaje (*protitankový*) |

**Apodos de familia:** **Vlk** («lobo»), **Koruna** («corona»), **Mors**, **Kladivo** («martillo»), **Vesna** y **Hrad**. El apodo nombra una línea de producto, no al fabricante.

**Calibres propios** (denominaciones del mundo):

| Calibre | Uso |
|---|---|
| 7,4 × 54 mm **Koruna** | Fusiles y ametralladoras |
| 9 × 23 mm **Praga** | Pistola y subfusil |
| 9,2 mm **Vlk** | Revólver |
| 13,2 × 92 mm **Pt** | Antiblindaje |

## 2. Fabricantes

| Fabricante | Sede | Especialidad | Rasgo de taller |
|---|---|---|---|
| **Arsenal Principesco de Praga (APP)** | Ciudad baja, orillas del Vltara | Fusiles, carabinas, pistolas y lanzagranadas de fusil reglamentarios | Estatal y conservador; marca «APP» con la corona de cuatro puntas |
| **Strojírny Vltara** | Barrios obreros del Vltara (los «obreros organizados» [canon]) | Automáticas (familias **Vlk** y **Mors**) y revólveres | Privado; compite con el APP por los contratos; huelgas en 1921 |
| **Štern & Koruna** | Un valle de las Coronas | Precisión y óptica: fusil de tirador, anteojos y prismáticos Koruna | Taller de vidrio y óptica, la industria ligera fina de Praga [canon] |
| **Hutě Sedmá** | Mesetas de Sedmá | Cañones (**Vesna** y **Hrad**), morteros (**Minomet**), antiblindaje (**Kladivo**) y granadas | Depende del hierro de Sareth y del carbón de Zheng-Hua |
| **Kolář a synové** | Nudo ferroviario del Vltara | Cureñas, afustes, trípodes, montajes de vehículo y el camión Kolář vz.19 | Empresa familiar; arma los trenes blindados clase Vltara |

**Competencia:** APP y Vltara compiten. Eso explica que conviva el revólver Vlk vz.18 de Vltara con la pistola vz.20 del APP, y deja lugar a prototipos (sufijo R), contratos, exportación a los neutrales y armas capturadas.

En 1922 **ningún regimiento está reequipado del todo**: conviven modelos nuevos, viejos y lotes regionales (§9).

---

## 3. Armas individuales

### 01 · Praga vz.19 — Fusil Principesco (reglamentario principal) [icono]

- **Fabricante:** APP · **Adopción:** 1919 · **Uso:** fusil estándar de infantería.
- **Ficha:**
  - calibre 7,4 × 54 mm Koruna; cerrojo manual; peine de 5;
  - largo 1.105 mm; peso 3,85 kg;
  - alcance de juego 300 m; cadencia de juego 35–45 disparos por minuto.
- **Aspecto:**
  - cajón de mecanismos cilíndrico; maneta de cerrojo curvada hacia abajo y bola aplanada;
  - guardamanos largo con el cañón asomando unos 8 cm;
  - culata de nogal con cantonera de acero; alza abierta graduada en escalera;
  - pavonado azul oscuro; en el cajón, corona de cuatro puntas, «APP» y año.
- **Identidad:** sobrio, equilibrado y fácil de mantener. Es la silueta del soldado praguense.
- **Variantes:**
  - **vz.19A**: alpina; anillas para portearlo a la espalda. Fue el arma de los alpinos hasta la Koruna vz.21A y sigue en la reserva alpina.
  - **vz.19T**: cañón seleccionado y alza fina, sin anteojo; base del Štern.
  - **vz.19K**: carabina; se la llama vz.19C desde 1921. Ver la ficha 02.

### 02 · Praga vz.19C — Carabina

- **Fabricante:** APP · **Adopción:** 1920 · **Uso:** caballería, artillería, conductores, zapadores y oficiales de campo.
- **Ficha:** 7,4 × 54 mm Koruna; cerrojo; 5; largo 865 mm; peso 3,25 kg; alcance de juego 220 m.
- **Aspecto:** el vz.19 acortado. Guardamanos reducido, culata más recta, maneta acodada para que no se enganche en la montura y anilla lateral para la correa. Conserva el mismo perfil de cajón.
- **Identidad:** no es un arma de asalto. Es para quien se mueve cargado o a caballo.
- **Nota:** `PRAGA_EJERCITO.md` la llamaba «vz.19K»: es el mismo modelo con la designación anterior.

### 03 · Koruna vz.21 / vz.21A — Fusil corto y fusil alpino [icono: el vz.21A]

- **Fabricante:** APP, con un taller alpino en los valles de las Coronas para la vz.21A · **Adopción:** 1921.
- **Uso:**
  - **vz.21**: Regimiento de Asalto Koruna y Fusileros Montados.
  - **vz.21A**: Cuerpo Alpino de la Corona y Cazadores de Frontera.
- **Ficha (vz.21A):** 7,4 × 54 mm Koruna; cerrojo; 5; largo 930 mm; peso 3,5 kg; alcance de juego 250 m.
- **Aspecto:**
  - **vz.21A**: más robusto que la carabina. Nogal oscurecido, guardamanos con acabado rugoso, punto de mira con aletas protectoras, anilla desplazada al costado izquierdo para portearlo cruzado sobre la mochila, metal mate gris.
  - **vz.21** (base): pavonado brillante y anilla inferior.
- **Identidad:** hecho para marchas largas y para pelear en bosque, pendiente y paso estrecho. Es el símbolo del Cuerpo Alpino, con la pluma negra en el sombrero [canon, `PRAGA_EJERCITO.md`].

### 04 · Štern vz.22T «Kordek» — Fusil de tirador

- **Fabricante:** Štern & Koruna · **Adopción:** 1922 (lotes cortos).
- **Uso:** tiradores selectos, Cazadores de Frontera, observadores y la Compañía de Tiradores de la Corona.
- **Ficha:** 7,4 × 54 mm Koruna; cerrojo seleccionado; 5; largo 1.130 mm; peso 4,45 kg; alcance de juego 450 m.
- **Aspecto:**
  - nogal con carrillera alta; acero mate;
  - **anteojo de tubo fino** de 3 aumentos montado sobre el cajón, desplazado a la izquierda para cargar con peine;
  - tapas de cuero en las lentes. Aspecto artesanal, pero de fábrica.
- **Identidad:** escaso. No es un fusil de francotirador moderno.
- **Nombre:** «Kordek» por el general Jan Kordek (III Ejército Móvil), que forzó su adopción contra el APP.

### 05 · Praga vz.20 — Pistola de servicio

- **Fabricante:** APP · **Adopción:** 1920 · **Uso:** oficiales, suboficiales, tripulaciones, sanitarios y equipos antiblindaje.
- **Ficha:** 9 × 23 mm Praga; semiautomática, de retroceso corto; cargador de 8; largo 205 mm; peso 0,92 kg; alcance de juego 35 m.
- **Aspecto:** corredera angular, cachas de nogal con **medallón de la corona en latón**, guardamonte redondeado, martillo exterior, pavonado y silueta compacta.
- **Identidad:** elegante y robusta; símbolo de los oficiales. Es la secundaria más común.

### 06 · Vlk vz.18 — Revólver de campaña

- **Fabricante:** Strojírny Vltara · **Adopción:** 1918 · **Uso:** oficiales de reserva, policía militar, artillería y Milicia Territorial.
- **Ficha:** 9,2 mm Vlk; doble acción; tambor de 6; largo 235 mm; peso 1,05 kg; alcance de juego 25 m.
- **Aspecto:** armazón cerrado, cañón medio, cachas de madera oscura y anilla para el fiador. La carga es **por portezuela, de a uno**, como la de un revólver de servicio de la época.
- **Identidad:** viejo, fiable y fácil de reconocer. Sigue en servicio porque a las unidades territoriales no les llegan pistolas vz.20.

---

## 4. Automáticas y apoyo de infantería

### 07 · Mors vz.21 — Subfusil de asalto urbano

- **Fabricante:** Strojírny Vltara · **Adopción:** 1921 · **Producción:** limitada.
- **Uso:** granaderos del Regimiento de Asalto Koruna, Guardia de la Corona y algunos Fusileros Montados.
- **Ficha:**
  - 9 × 23 mm Praga; automático, de cerrojo abierto; cargador recto de 32;
  - largo 780 mm; peso 4,1 kg;
  - cadencia de juego 450–500 disparos por minuto; alcance de juego 80 m.
- **Aspecto:**
  - receptor tubular; **camisa metálica perforada** sobre el cañón;
  - culata de madera corta; empuñadura integrada a la culata;
  - cargador recto **a la izquierda**, en lugar del tambor de caracol o del cargador inferior de posguerra.
- **Identidad:** caro. «Mors» (la muerte, en la lengua antigua) es el nombre que ya llevaba en el nivel 13 [canon].

### 08 · Vlk vz.20 — Fusil ametrallador de escuadra [icono]

- **Fabricante:** Strojírny Vltara · **Adopción:** 1920 · **Uso:** apoyo de escuadra; idealmente uno por escuadra.
- **Ficha:**
  - 7,4 × 54 mm Koruna; automático, de toma de gases; cargador curvo superior de 30;
  - largo 1.080 mm; peso 8,9 kg;
  - cadencia de juego 450 disparos por minuto; alcance de juego 300 m.
- **Aspecto:** cajón grande, cargador curvo **por arriba**, bípode plegable, culata de madera, empuñadura de pistola y **manguito de refrigeración perforado**.
- **Identidad:** el arma de apoyo más importante de Praga: el corazón de la escuadra.

### 09 · Vltara vz.18 — Ametralladora pesada

- **Fabricante:** Strojírny Vltara; trípode de Kolář a synové · **Adopción:** 1918.
- **Uso:** defensa de posiciones, búnkeres, puentes y pasos alpinos.
- **Ficha:**
  - 7,4 × 54 mm Koruna; automática, refrigerada por agua; cinta de tela de 250;
  - largo 1.180 mm; 19 kg sin trípode (el trípode pesa unos 20 kg);
  - cadencia de juego 400–450 disparos por minuto; alcance de juego 600 m.
- **Aspecto:** camisa cilíndrica con tapón de llenado y manguera al bidón, bloque de mecanismos rectangular, **dos empuñaduras con pulsador**, trípode pesado y caja de munición al costado.
- **Identidad:** defensiva y poco móvil. Es la gemela praguense de la MG 08 de Eisenmark, pero más liviana.

### 10 · Praga vz.22A — Ametralladora alpina desmontable

- **Fabricante:** Strojírny Vltara, con montaje de Kolář · **Adopción:** 1922, **experimental**; se ven pocas, a veces con el sufijo R.
- **Uso:** tropas de montaña.
- **Ficha:**
  - 7,4 × 54 mm Koruna; automática; cargador de 25;
  - largo 970 mm; peso 7,6 kg;
  - cadencia de juego 400 disparos por minuto; alcance de juego 250 m.
- **Aspecto:** receptor compacto, culata plegable al costado, bípode ligero, cañón con **aletas** de refrigeración, asa superior y pasadores de desmontaje bien visibles.
- **Identidad:** se desarma en **tres cargas** (cañón, cajón y bípode con culata) para los caminos de mula [canon, `PRAGA_EJERCITO.md`].

---

## 5. Zapadores, antiblindaje y artillería de infantería

### 11 · Kladivo vz.21 Pt — Fusil antiblindaje

- **Fabricante:** Hutě Sedmá · **Adopción:** 1921 · **Uso:** equipos antiblindaje de **dos hombres** (tirador y proveedor), con pistola vz.20.
- **Ficha:** 13,2 × 92 mm Pt; cerrojo; 5; largo 1.650 mm; peso 15,8 kg; alcance de juego 150 m contra blindados ligeros.
- **Aspecto:** largísimo, cañón grueso, **freno de boca con varias ventanas**, culata reforzada con almohadilla de cuero y bípode pesado. Tiene que transmitir peso.
- **Qué hace y qué no:**
  - amenaza a blindados ligeros, a motores, radiadores y escotillas, y a los dracos posados;
  - **no** perfora de frente un carro pesado de Eisenmark (Stahlpanzer E-3).
- **En el juego:** fuerte penalización de movilidad y munición escasa.

### 12 · Koruna vz.19 — Lanzagranadas de fusil

- **Fabricante:** APP · **Adopción:** 1919 · **Uso:** fusileros y zapadores.
- **Ficha:**
  - copa de boca desmontable de 180 mm y 0,7 kg; mira auxiliar abatible;
  - dispara granadas de fusil **Vlk vz.20G** (fragmentación) y **vz.20D** (humo) con cartucho de proyección.
- **Aspecto:** copa metálica fijada a la boca; granadas cilíndricas con aletas.
- **Identidad:** convierte al fusilero en apoyo sin otra arma. No reemplaza al mortero.

### 13 · Familia de granadas Vlk vz.20

- **Fabricante:** Hutě Sedmá · **Adopción:** 1920.
- **Granada reglamentaria:** **Vlk vz.20**, de fragmentación.
  - Cuerpo de acero fundido, levemente ovalado y con estrías; tapón superior y palanca.
  - Pintura **verde grisáceo**, **sin banda**, con la corona estampada.
  - Dotación individual limitada: 2 por fusilero y 4 en asalto.

| Variante | Pintura | Uso |
|---|---|---|
| **vz.20** | Verde grisáceo, sin banda | Fragmentación |
| **vz.20D** | **Blanca** | Humo |
| **vz.20S** | **Amarillo apagado** | Señal (humo de color) |
| **vz.20G** | Verde grisáceo con aletas | De fusil, para la Koruna vz.19 |
| **Praga vz.19** | Gris oscuro, cuerpo pesado | Defensiva de **existencias viejas**; la usa la Milicia |
| **Koruna vz.20** | Hojalata y carga en el mango corto | Ofensiva de radio corto, para el asalto en interiores |

### 14 · Minomet vz.21 «Lehký» — Mortero ligero de batallón

- **Fabricante:** Hutě Sedmá · **Adopción:** 1921.
- **Ficha:** 76 mm; ánima lisa; **avancarga**; 3 sirvientes; 42 kg en tres cargas (tubo, placa rectangular y bípode regulable); miras mecánicas; alcance de juego 400 m.
- **Aspecto:** tubo corto de acero, placa base rectangular, bípode de patas ajustables y miras mecánicas pequeñas.
- **Compañero:** el **Minomet vz.19** de 81 mm, más pesado, de las compañías de morteros [canon, `PRAGA_EJERCITO.md`].
- **En el RTS:** apoyo indirecto móvil, vulnerable si el enemigo se acerca.

### 15 · Sedmá vz.22 — Cañón anticarro ligero

- **Fabricante:** Hutě Sedmá; cureña de Kolář · **Adopción:** 1922, inicial y con pocos ejemplares.
- **Ficha:** 37 mm; retroceso corto; 4 sirvientes; 320 kg; alcance de juego 500 m.
- **Aspecto:** tubo corto, **escudo angulado**, dos ruedas de radios, cureña de mástil partido y perfil bajo, mucho más chico que la artillería de Eisenmark.
- **Identidad:** el comienzo de la modernización antitanque. Defiende pasos y posiciones.

### Piezas de artillería (resumen; detalle en `PRAGA_EJERCITO.md` §3.D)

| Pieza | Calibre | Fabricante |
|---|---|---|
| Praga vz.11 | 75 mm, de campaña | Hutě Sedmá |
| **Vesna vz.15** | 65 mm, de montaña desmontable, 6 cargas de mula | Hutě Sedmá |
| Hrad vz.14 | 105 mm, obús | Hutě Sedmá |
| Hrad vz.16 | 150 mm, obús de asedio | Hutě Sedmá |
| **Koruna vz.20** | 37 mm, antiaéreo de tiro rápido, también contra dracos | Strojírny Vltara (automatismo) y Kolář (afuste) |

---

## 6. Tabla técnica consolidada

| # | Arma | Tipo | Fabricante | Adopción | Peso | Capacidad | Alcance de juego |
|---|---|---|---|---|---|---|---|
| 01 | Praga vz.19 | Fusil | APP | 1919 | 3,85 kg | 5 | 300 m |
| 02 | Praga vz.19C | Carabina | APP | 1920 | 3,25 kg | 5 | 220 m |
| 03 | Koruna vz.21A | Fusil alpino | APP (taller alpino) | 1921 | 3,5 kg | 5 | 250 m |
| 04 | Štern vz.22T «Kordek» | Tirador | Štern & Koruna | 1922 | 4,45 kg | 5 | 450 m |
| 05 | Praga vz.20 | Pistola | APP | 1920 | 0,92 kg | 8 | 35 m |
| 06 | Vlk vz.18 | Revólver | Str. Vltara | 1918 | 1,05 kg | 6 | 25 m |
| 07 | Mors vz.21 | Subfusil | Str. Vltara | 1921 | 4,1 kg | 32 | 80 m |
| 08 | Vlk vz.20 | Fusil ametrallador | Str. Vltara | 1920 | 8,9 kg | 30 | 300 m |
| 09 | Vltara vz.18 | Ametralladora pesada | Str. Vltara / Kolář | 1918 | 19 kg (+trípode) | Cinta de 250 | 600 m |
| 10 | Praga vz.22A | Ametralladora alpina | Str. Vltara / Kolář | 1922 (exp.) | 7,6 kg | 25 | 250 m |
| 11 | Kladivo vz.21 Pt | Antiblindaje | Hutě Sedmá | 1921 | 15,8 kg | 5 | 150 m |
| 12 | Koruna vz.19 | Lanzagranadas de fusil | APP | 1919 | +0,7 kg | 1 por disparo | según granada |
| 13 | Vlk vz.20 | Granada | Hutě Sedmá | 1920 | — | individual | de lanzamiento |
| 14 | Minomet vz.21 | Mortero ligero | Hutě Sedmá | 1921 | 42 kg | dotación de 3 | 400 m |
| 15 | Sedmá vz.22 | Anticarro | Hutě Sedmá / Kolář | 1922 | 320 kg | dotación de 4 | 500 m |

Las distancias son valores de diseño para el juego, no balística real.

## 7. Valores para el motor (FPS)

Siguen las convenciones de `P.weapons` del juego:
- `mag`/`max` (capacidad), `reserve` (dotación inicial típica), `cd` (segundos entre disparos), `dmg` (daño por impacto), `reload` (segundos).
- Toman como base los valores ya equilibrados del nivel 21 (fusil `dmg 46 · cd 0,52`; subfusil `dmg 18 · cd 0,085`).
- Son una **propuesta**: todavía no están en el código.

| Arma | mag | reserve | cd | dmg | reload | Nota |
|---|---|---|---|---|---|---|
| Praga vz.19 | 5 | 40 | 0,55 | 48 | 2,2 (peine) / 3,0 (vacío) | atraviesa al primer enemigo, como el V98 |
| Praga vz.19C | 5 | 30 | 0,50 | 44 | 2,1 | más dispersión en movimiento ×0,9 |
| Koruna vz.21A | 5 | 35 | 0,50 | 46 | 2,1 | penalización de pendiente: 0 |
| Štern vz.22T | 5 | 25 | 0,80 | 70 | 2,6 | anteojo de 3×: fov de 18° |
| Praga vz.20 | 8 | 24 | 0,28 | 30 | 1,7 | — |
| Vlk vz.18 | 6 | 18 | 0,40 | 36 | 4,0 (de a uno, por portezuela) | — |
| Mors vz.21 | 32 | 96 | 0,126 (475 disparos/min) | 20 | 2,4 | escaso: 1 de cada 6 enemigos de asalto |
| Vlk vz.20 | 30 | 120 | 0,133 (450 disparos/min) | 30 | 3,2 | precisa con bípode (cuerpo a tierra) |
| Vltara vz.18 | 250 | — | 0,141 (425 disparos/min) | 30 | 6,0 (cinta) | solo emplazada (`P.mg`) |
| Praga vz.22A | 25 | 75 | 0,15 | 28 | 3,0 | — |
| Kladivo vz.21 Pt | 5 | 10 | 1,6 | 140 (×3 contra blindado ligero) | 3,5 | velocidad de marcha ×0,7 |

**Enemigos del nivel 13** (`sp13`): `mosin` pasa a Praga vz.19, `stv` a Mors vz.21 y `bar` a Vlk vz.20. Ver `PRAGA_EJERCITO.md` §6.

---

## 8. Lenguaje visual unificado

| Elemento | Estándar | Color de referencia |
|---|---|---|
| Metal principal | Acero pavonado azul oscuro | `0x2a3038` |
| Piezas expuestas | Acero gris y pulido (cerrojo, gatillo, bordes gastados) | `0x8a8e92` |
| Armas alpinas | Gris mate, piezas simplificadas | `0x4a4e50` |
| Madera | Nogal oscuro con veta visible; nogal **oscurecido** en las alpinas | `0x4a2e1c` / `0x3a2418` |
| Empuñaduras | Nogal o madera laminada | `0x5a3a22` |
| Correas | Cuero marrón oscuro | `0x3a2616` |
| Detalles | **Latón** (medallón, tapones, aros) | `0xb08a3a` |
| Marcaje | Corona de cuatro puntas pequeña, siglas del fabricante (APP, SV, Š&K, HS, K&s) y año, en el cajón | — |
| Desgaste de campaña | Rayas, grasa y pavonado gastado en los bordes | — |
| **Prohibido** | Granate, emblemas grandes y adornos excesivos | — |

**Silueta de familia** (cómo se reconoce cada una sin leer el nombre):

| Familia | Rasgo de silueta |
|---|---|
| Praga (fusiles) | Cañón que asoma del guardamanos y maneta curvada hacia abajo |
| Koruna | Corta, anilla al costado y punto de mira con aletas |
| Vlk | Manguito perforado y cargador **por arriba** |
| Mors | Camisa perforada y cargador recto **a la izquierda** |
| Vltara | Camisa de agua cilíndrica y doble empuñadura |
| Kladivo | Larguísima, con freno de boca de ventanas |

Praga es una tradición industrial **refinada, no ornamental**: nada de grandes emblemas.

## 9. Distribución por clases

| Clase | Principal | Secundaria | Equipo |
|---|---|---|---|
| Fusilero | Praga vz.19 | — (la tropa de línea no lleva pistola) | bayoneta vz.19, 2 granadas Vlk vz.20 y lanzagranadas Koruna vz.19 (1 cada 4 fusileros) |
| Asalto | Mors vz.21 o Koruna vz.21 | Praga vz.20 | 4 granadas (vz.20 y Koruna vz.20 ofensiva) |
| Alpino | Koruna vz.21A | Vlk vz.18 | cuerda, piolet, esquís y sombrero con pluma |
| Apoyo | Vlk vz.20 | Praga vz.20 | cargadores extra y proveedor |
| Tirador | Štern vz.22T | Praga vz.20 | prismáticos Koruna vz.18 |
| Zapador | Praga vz.19C | Praga vz.20 | pala vz.20, cargas y cizalla |
| Antitanque | Kladivo vz.21 Pt | Praga vz.20 | munición Pt y proveedor |
| Sanitario | — | Praga vz.20 | botiquín y brazalete de Santa Alda [canon] |
| Oficial | Praga vz.20 | — | prismáticos, silbato y órdenes |
| Caballería | Praga vz.19C | Vlk vz.18 | sable (lanza en los Lanceros de Santa Vesna) |
| Jinete de dragón | Praga vz.19C | Praga vz.20 | lanza corta, gafas y capa de piel [canon, `PRAGA_EJERCITO.md` §3.E] |
| Milicia Territorial | Praga vz.19 de reserva o fusiles viejos | Vlk vz.18 | granadas Praga vz.19 de existencias |

## 10. Evolución industrial: qué tiene Praga en 1922

| Generación | Años | Armas | Estado |
|---|---|---|---|
| **Veterana** | 1918–1920 | Praga vz.19 y vz.19C, Vlk vz.18, Vltara vz.18, Vlk vz.20, Koruna vz.19, Praga vz.20 y granadas Vlk vz.20 | Muy repartidas, conocidas y fáciles de reparar |
| **Modernización** | 1921 | Mors vz.21, Koruna vz.21 y vz.21A, Kladivo vz.21 Pt y Minomet vz.21 | La producción crece, pero no alcanza para todo el ejército |
| **Nueva generación** | 1922 | Štern vz.22T «Kordek», Praga vz.22A y Sedmá vz.22 | Incorporación reciente; algunas en evaluación (R) |

**Cuellos de botella** [propuesta, sobre el canon económico]:
- Hutě Sedmá depende del hierro de Sareth y del carbón de Zheng-Hua. Si el carbón se corta, se para la artillería antes que los fusiles.
- Las huelgas de Strojírny Vltara de 1921 atrasaron el Mors. Los obreros de la llanura desconfían del ejército [canon].
- Štern produce a mano: decenas de vz.22T por mes, no centenares.

## 11. Frente a Eisenmark

| Rasgo | Praga | Eisenmark [canon] |
|---|---|---|
| Fusil reglamentario | Praga vz.19 | **Ew-R9** |
| Ametralladora de escuadra | Vlk vz.20 | **Ew-MG12** |
| Ametralladora pesada | Vltara vz.18 | **MG 08** de afuste |
| Subfusil | Mors vz.21 (escaso) | **MP 22** (más repartido) |
| Pistola | Praga vz.20 | **C10** y **Lugy 7,65 mm** |
| Arma de montaña | Koruna vz.21A | fusil de línea adaptado |
| Antiblindaje | Kladivo vz.21 Pt y Sedmá vz.22 | cañones anticarro y **Panzerfaust** |
| Blindados | ligeros y móviles (K-19, Jestřáb-21) | más pesados y numerosos (E-1, E-2 y Stahlpanzer E-3) |
| Filosofía | adaptación y movilidad | fuego, disciplina y resistencia |

Las armas de Praga **no son mágicamente mejores**. Eisenmark tiene más reservas industriales y más armas pesadas; Praga compensa con ergonomía, especialización y conocimiento del terreno.

## 12. Iconos de la facción

1. **Praga vz.19**: el fusil del soldado común.
2. **Vlk vz.20**: el corazón de la escuadra.
3. **Koruna vz.21A**: el símbolo del Cuerpo Alpino.

## 13. Registro de canon del arsenal (reglas de continuidad)

1. Los quince modelos de este catálogo, y las piezas de artillería, son diseños originales de Praga dentro del mundo.
2. Los calibres Koruna, Praga, Vlk y Pt son denominaciones propias de Aethrion.
3. **Tecnología:** todo respeta 1922 y nada es posterior.
4. **Disponibilidad:** los modelos de 1922 son escasos.
5. **Variantes:** conservan la silueta y las piezas de su familia (§8).
6. **Reparto por tropa:** los alpinos llevan armas más livianas; la línea, sobre todo el vz.19.
7. **Lo que Praga todavía no tiene:**
   - fusiles de asalto;
   - armas automáticas universales;
   - lanzacohetes ni armas de carga hueca (el Panzerfaust es de Eisenmark).
8. **Nomenclatura:** una sola, la de §1. Los nombres reales (wz.29, RKM wz.28, wz.39) quedan fuera del canon y deben salir del código del nivel 13.
9. **Fabricantes en competencia:**
   - el APP hace lo reglamentario; Strojírny Vltara, las automáticas; Hutě Sedmá, la artillería; Štern, la óptica; Kolář, los montajes;
   - esto deja lugar a prototipos (R), contratos, exportaciones a los neutrales (Sareth, Durn y Nerath) y armas capturadas por Eisenmark, con su designación praguense y la marca «Beute».
