# Aethrion · Fusión del lore del RTS con el canon del FPS

**Estado:** documento de integración (propuesta). Nada de lo marcado `[propuesta]` es canon hasta que el creador lo apruebe.
**Qué es:** el texto «Principios fundamentales, cosmología y límite tecnológico + geopolítica + facciones del RTS» (rts-v1 y rts-v1-mobile) adaptado al canon vigente del repo. No reemplaza ningún documento existente: los ordena y marca dónde coinciden, dónde se adaptó y dónde queda abierto.

**Etiquetas**
- `[canon]` ya está en el repo (`culture.js`, `species.js`, bestiario/biblia militar, Escrituras, fichas de facción).
- `[RTS]` dato que viene del texto del RTS y no contradice nada.
- `[adaptado]` dato del RTS reformulado para encajar con el canon.
- `[propuesta]` canon nuevo propuesto por esta fusión.
- `[abierto]` el repo y el RTS dicen cosas distintas y falta una decisión (ver §13).

Fuentes del canon: `docs/AETHRION_BESTIARIO_BIBLIA_MILITAR.md`, `docs/LORE_ESCRITURAS_ANTIGUAS.md`, `docs/escrituras/CRONICAS_DE_LAS_DOS_CORONAS.md`, `docs/PRAGA_FACCION.md`, `docs/EISENMARK_FACCION.md`, `docs/BLACK_SKY_BIBLIA.md`, `iron-v1-demo/ai/culture/culture.js`, `iron-v1-demo/ai/biology/species.js`.

---

## 1. Veredicto en una página

| Tema | Resultado |
|---|---|
| Guerra humana, sin «bien contra mal» | **Coincide.** El bestiario dice lo mismo («no hay una división universal entre buenos y malos»). |
| Fantasía antigua, no magia cotidiana | **Coincide.** El Aether es propiedad del planeta, no magia. |
| Límite tecnológico 1888–1928 | **Coincide y se afina.** El canon dice «industria de 1890 con capacidades selectivas de 1943». |
| Cielo: un sol y dos lunas | **Choque resuelto.** Canon: dos soles. Se conservan, y las lunas del RTS son epítetos de las del canon (§3). |
| Tres raíces + seis familias humanas | **Adaptado.** Canon: una sola especie con cuatro componentes (§4). |
| Orcos, trasgos, etc. «huéspedes corrompidos» | **Adaptado.** Solo los Engendros de la Fractura son corrompidos; ghârn y kirrik son pueblos (§5). |
| Cuatro Coronas (Aurelion, Durn-Khaz, Sylvarath, Nhar-Vey) | **Equivalencias propuestas** con Orun, los Pasos, los Santuarios y la Cuarta (§7). |
| 9 naciones y bloques | **Casi coincide.** Diferencias menores (§8). |
| «Reich», «Kaiser», «Berlín», «Reichstag» | **Choque.** Canon: Marca de Eisenmark, sin «Imperial» (§12). |
| Facciones jugables del RTS | **Se conservan como apéndice de referencia** (§10). |
| Enlace con Koruna IV y Black Sky | **Propuesta en §15.** |
| Campaña y mapas del RTS | **Se conservan**, con nombres reales a sustituir en el mundo (§11–§12). |

---

## 2. Pilares del universo [canon + RTS]

1. **La guerra es humana** `[canon + RTS]`: intereses de Estado, nacionalismos, crisis parlamentarias, industrialización. Las criaturas y pueblos no humanos tienen causas propias, no son «el mal».
2. **La fantasía es antigua** `[canon + RTS]`: dragones, reliquias, grietas y constructos vienen de eras remotas (Primordiales y Cuatro Coronas). No hay magia libre ni cotidiana.
3. **Límite tecnológico** `[canon + RTS]`: vapor industrial, acero remachado, diésel temprano, ferrocarril blindado, telegrafía y radio de onda corta, óptica de precisión, televisión mecánica primitiva (1926+), prótesis mecánicas, fusiles semiautomáticos experimentales, biplanos e hidroaviones, y el **Aether** como mineral o fluido cristalino escaso e inestable.
   - Prohibidos: explosivos plásticos modernos, misiles guiados, computadoras digitales, robots autónomos, láseres.
   - El canon agrega «capacidades selectivas de 1943» (p. ej., el subfusil Sturm V22K, los cazas V-19 de Volskaya, los blindados experimentales). Son excepciones puntuales de una potencia, no el nivel general.
4. **Las poblaciones humanas son históricas** `[adaptado]`: mestizaje continuo y ciudadanía cívico-nacional. Es compatible con «una sola especie» (§4).
5. **Moralidad compleja** `[canon + RTS]`.

---

## 3. Planeta y cielo

**Continentes y polos** `[RTS → propuesta]`

| Nombre | Qué es |
|---|---|
| **Edrath** | Continente de la Fe del Hacedor y de las potencias del frente. |
| **Thar-Vey** | Continente (sin descripción en el RTS). `[abierto]` |
| **Namar** | Continente de las cuencas, Tebas y los cultos solares; coincide con la etnia namarí del canon. |
| **Hrafnheim** | Polo norte. −25 °C a −55 °C. Sistema geotérmico y de Aether. |
| **Antárion** | Polo sur. −35 °C a −70 °C. Ciudadela de piedra oscura sobre red cristalina primordial. |

El canon no nombra continentes. Estos nombres no chocan con nada; si se adoptan, hay que fijarlos en un mapa del mundo.

**Cielo — el choque y su resolución**

| | Canon del repo | RTS |
|---|---|---|
| Soles | **Dos**: Aster (rojiza, «la que despierta») y Eiren (blanco amarillenta, «la que reposa») | Uno |
| Lunas | **Dos**: Auralis («la clara») y Veyra («la que se esconde»), en resonancia 2:1 | Selene de Hierro y La Ámbar |

**Resolución `[adaptado]`:** el canon manda (dos soles, Auralis y Veyra). Las lunas del RTS son **epítetos de uso marinero** de las mismas:
- **Selene de Hierro** = Auralis, la luna mayor y clara, de halo frío azul plateado. Guía la navegación naval de Caerwyn, Puerto de la Plata y Constantara.
- **La Ámbar** = Veyra, la luna menor y lejana, de brillo rojizo-ámbar. Sus conjunciones con Auralis amplifican las anomalías del Aether (es la resonancia 2:1 del canon), las grietas y el **ámbar lunar** de Black Sky.

«Un único sol diurno» queda como **descripción local** de los teatros del RTS (una estrella a la vez sobre el horizonte, según estación y latitud), sin negar los dos soles. Las ~900 estrellas de espectro granate/carmín quedan como color del cielo nocturno `[propuesta]`.

---

## 4. Biología humana

**Canon:** una sola especie, *Homo sapienselfwer*, con cuatro componentes integrados: dúnedain (longevidad), rhûn (adaptabilidad), sangre élfica (sentidos y sensibilidad arcana) y pétreo (huesos densos y vibración; el código lo llama «enano»). Ghârn y kirrik son géneros aparte, sin híbridos.

**RTS:** tres raíces ancestrales (Hominari, Durn, Aelthari), alteradas por los Primordiales mediante el Aether, y seis familias históricas (Hominari, Aelvar, Durnar, Veyrani, Thareni, Namarí).

**Equivalencia `[propuesta]`:**

| Raíz del RTS | Componente del canon | Rasgo |
|---|---|---|
| **Hominari** | rhûn | Generalistas fecundos de llanuras y costas |
| **Durn** | pétreo | Robustos, ligados a piedra y minería |
| **Aelthari** | sangre élfica | Longevos, selváticos, sensibles al Aether |
| *(sin raíz propia)* | dúnedain | La longevidad aparece como rasgo del cruce Aelthari × Hominari |

**Lectura:** «tres raíces» describe el **origen** (qué poblaciones alteraron los Primordiales); «cuatro componentes» describe la **genética actual**. Las **seis familias** no son especies, sino **combinaciones históricas de esas proporciones** (Aelvar ≈ Aelthari × Hominari; Durnar ≈ Durn × Hominari; Veyrani, Thareni y Namarí ≈ poblaciones regionales).

**Poblaciones regionales del frente `[canon]`**: coinciden uno a uno con `culture.js`: montañesa volskaya, ribereña de Borgñon, namarí pantanosa, varendi selvática, ormí de taiga, serevana de pradera, eirhamés costera, praguense de llanura, zheng-hua del este y durnés del karst.

**Primordiales** `[adaptado]`: son los **dragones primordiales** de las Escrituras («primero fueron los dragones, que miden con el vuelo»). La «Era de los Primeros Alientos» es el tiempo anterior a las Coronas (a. E. remoto).

---

## 5. Criaturas del Velo y dragones

**Canon:** los ghârn (orcos), drunvak, bharûk, seklag y kirrik (trasgos) son **pueblos con cultura propia**, no animales ni «corruptos». Los **Engendros de la Fractura** (rastreros, brutos y «orcos de guerra corrompidos») son lo que la Fractura de Varesk altera con ámbar lunar: un ghârn **enfermo**, no otra especie.

**RTS:** orcos, trasgos, genglocks, gorlocks, hurlocks, brutos, ogros artilleros, minotauros acorazados, Plaga Ámbar, esqueletos guardianes y custodios son «linajes arcaicos pre-Velo, huéspedes corrompidos o especímenes manipulados por el Círculo del Velo».

**Resolución `[adaptado]`:**
- Pueblos (ghârn, drunvak, bharûk, seklag, kirrik) = **linajes arcaicos** (la parte «pre-Velo» del RTS es cierta: son antiguos). **No son corruptos.** Las palabras «orco», «trasgo», «genglock», «gorlock», «hurlock» quedan como exónimos vulgares de la tropa (canon).
- **Corrompidos o manipulados** = solo (a) los Engendros de la Fractura, (b) lo que el Círculo del Velo manipule, y (c) los prodigios del Nilo (esqueletos guardianes, custodios, plaga), cuyo origen es `[abierto]` en el canon.
- **Brutos, ogros artilleros y minotauros acorazados** siguen la tabla del bestiario: los ogros y murgales son gigantoideos; los brutos son bharûk o engendros según el modo.
- **Plaga Ámbar** `[propuesta]`: el nombre que el RTS da al brote que provoca el ámbar lunar en conjunción. Es la enfermedad que transforma a un ghârn en engendro.
- **Velo y grietas** `[propuesta]`: «Velo» es el término del Círculo del Velo y del RTS para el **límite entre el mundo y la red del Aether**. Las «grietas del Velo» son el mismo fenómeno que la **Fractura** (Varesk 1922 es la mayor conocida). No se cambia el nombre de Black Sky.
- **Círculo del Velo** `[propuesta]`: sociedad que busca despertar a los Primordiales. Su líder, **Adrian Falkenhayn**, quiere despertar a **Nhar-Zul**. Sus sedes son Tebas, Karsk y las Cordilleras Centrales. Se vincula con las **Manos Ocultas** de las Escrituras como el mismo tipo de poder, sin afirmar que sean la misma hermandad `[abierto]`.

**Dragones**

| RTS | Canon | Equivalencia |
|---|---|---|
| Dragones Primordiales (Nhar-Zul, guardianes boreales) | Dragones de las Escrituras; dragones alpinos y occidentales | `[propuesta]` Nhar-Zul es un primordial nombrado. Los «guardianes boreales» viven cerca de Hrafnheim. |
| Dracos de guerra | Dracos domesticados del Drachenhorst (Eisenmark); dragones de guerra con jinete (Praga) | Goliat (pesado) y Lastträger (transporte) son tipos de Eisenmark. El Draco del Nido Karsk es un ejemplar feral grande. |

---

## 6. Religión: la Fe del Hacedor

**Canon:** monoteísmo mayoritario; cuatro ramas (ortodoxa, apostólica, evangélica, restauracionista); ocho santos (Veren, Alda, Corvus, Ilse, Bran, Nerea, Ogmar, Vesna); el Hijo del Hacedor es **Crist**; «Jesucristo» no existe como nombre.

**RTS:** «sin cristianismo histórico»: coincide en espíritu. Se aclara que sí existe Crist (el Hijo, Evangelio de la Promesa).

| Nación | Rito del RTS | Rama del canon | Resultado |
|---|---|---|---|
| Eisenmark | Iglesia de la Llama Eterna (rito estatal de acero y deber) | Ortodoxa | `[adaptado]` rito estatal de la rama ortodoxa. |
| Argentum | Iglesia de San Aurelio | (el canon no la fija) | `[propuesta]` apostólica-federal. |
| Volskaya | Rito Ortodoxo de la Fe del Hacedor | Ortodoxa | Coincide. |
| Caerwyn | Culto de las Tres Mareas, sincretismo con Santa Nerea | Apostólica | `[adaptado]` devoción popular dentro de la apostólica. |
| Namar / Tebas | Cultos solares y funerarios pre-dinásticos | Namarí es restauracionista | `[adaptado]` se enlaza con los **Hierofantes del Sol** (Nilo 1909). |
| Vardenia | Estado laico desde 1851 | Evangélica | `[adaptado]` Estado laico, población mayoritariamente evangélica. |
| Veyrn | Laicismo industrial con minorías del Hacedor | (el canon no la fija) | `[propuesta]` Estado laico; no contradice. |

---

## 7. Las Cuatro Coronas: dos listas, una sola historia

**Canon:** Orun (la Piedra, humanos de componente pétreo extremo, Kor-Draun y la Campana), los Pasos (reino ghârn de las alturas), los Santuarios (humanos y dragones con pacto) y la Cuarta (sin nombre, «esperó»). Fechas: ~7000 a. E. a ~600 E. H.

**RTS:** Aurelion (corona solar Hominari de gobierno y concordia), Durn-Khaz (reino subterráneo de forja Durn), Sylvarath (santuario arbóreo Aelthari con nodos vivos de Aether) y Nhar-Vey (bastión que intentó subyugar el Aether y desató la primera Guerra del Velo).

**Equivalencias `[propuesta]`:** son **nombres de la tradición de Edrath** para las mismas coronas. El RTS los toma de la memoria humana de las ciudades, las Escrituras los toman de los archivos de Zvon.

| Corona del canon | Nombre en el RTS | Confianza | Por qué |
|---|---|---|---|
| **Orun** (Piedra) | **Durn-Khaz** | Alta | Subterránea, de forja, componente pétreo/Durn. Orun cavó hacia abajo. |
| **Cuarta** (sin nombre) | **Nhar-Vey** | Media | Usó o intentó dominar el Aether; el símbolo anterior a las Coronas aparece en la red de máquinas; «ha regresado». Su guerra es la primera del Velo. |
| **Santuarios** (hombre y dragón) | **Sylvarath** | Media-baja | Santuarios con nodos vivos de Aether; los bosques australes de las Coronas (alerce y pino negro) son su paisaje. |
| **Los Pasos** (ghârn de las alturas) | **Aurelion** | **Baja — `[abierto]`** | «Corona solar de gobierno y concordia»: encajaría como el **pacto entre humanos y ghârn en los pasos**, con la figura del «rey que caminaba». El canon dice que la Segunda era ghârn y deja abierto si era «aliada o rival» de Orun. |

**Lo que se conserva intacto del canon:** el Pacto de las Coronas con el quinto sello sin firma, las Manos Ocultas, Ammarvel (la Ciudad Anillada), la caída hacia ~600 E. H. y la evacuación de Kor-Draun.

**Lo que aporta el RTS:** la idea de que la corona sin nombre fue la que **intentó someter al Aether**, y que de ahí nace la **Guerra del Velo**. Encaja con «la cuarta corona ha regresado».

Para la guerra de 1666 y la Reconquista (borrador separado): el tramo 600–1800 E. H. no está escrito en ningún documento; lo que se decida acá debe usar estos nombres.

---

## 8. Naciones y bloques

Comparación contra el canon (`docs/AETHRION_BESTIARIO_BIBLIA_MILITAR.md` §13) y `culture.js`.

| Nación | Capital (RTS) | Sistema (RTS) | Bloque (RTS) | Bloque (canon) | Resultado |
|---|---|---|---|---|---|
| **Eisenmark** | Kronstadt / «Berlín Imperial» | «Reich», Kaiser Friedrich IV, ~68 M | Alianza (líder) | Alianza (líder) | `[adaptado]` Estado = **Marca de Eisenmark**; «Imperial» no se usa. Ver §12. |
| **Argentum** | Puerto de la Plata | República federal bajo Corona Dual, 24 M | Alianza (en crisis 1922) | Alianza | Coincide. |
| **Volskaya** | Yarograd / Volsk | Autocracia en crisis revolucionaria / «República del Frente», ~62 M | Pacto 1909–17 → ruptura 1918–26 | **Asociada** de la Alianza; guerra con Veyrn (Orvek 1921) | `[adaptado]` «asociada» con relaciones **frías**; la ruptura explica los choques en Karsk. La grafía es **Volskaya** (no «Volkskaya»). |
| **Caerwyn** | Caer-Meridian | Monarquía republicana parlamentaria, 11 M | Aliado cauteloso de Eisenmark | Neutral | `[adaptado]` neutral con simpatía hacia la Alianza. |
| **Genovar** | Genovar | República marítima plutocrática, ~8 M | Alianza | Alianza | Coincide. |
| **Veyrn** | Montreval | República parlamentaria / imperio siderúrgico, 54 M | Coalición | Coalición | Coincide. Se suma al RTS lo del canon: **grifos blindados de Rauth** y marina. |
| **Praga** | Praga | Confederación parlamentaria, ~19 M | Coalición (líder occidental) | Coalición | `[adaptado]` **Principado Soberano** con príncipe (Václav III) y **Dieta** parlamentaria. |
| **Zheng-Hua** | Tianjing | Monarquía en modernización, ~110 M | Coalición | Coalición | Coincide. Se suman los tratados con dragones orientales. |
| **Vardenia** | Constantara | Rep. federal «Los Tres Gobiernos», 31 M | Insular autónoma (pacto defensivo con Praga) | Neutral | `[adaptado]` neutral, con pacto defensivo. Controla Nerath, Sareth y Avar en el RTS (ver abajo). |

**Neutrales del canon que el RTS absorbe `[abierto]`:** el RTS dice que Vardenia controla «las Islas de Nerath, el Protectorado de Sareth y el Puerto Libre de Avar». El canon los trata como **naciones neutrales independientes**. Se propone leerlo como **influencia colonial y comercial**, no soberanía, hasta que el creador lo decida.

**Territorios polares neutralizados `[propuesta]`:** Tratado de las Dos Fortalezas (1924): Hrafnheim y Antárion bajo custodia de 8 delegaciones (Eisenmark, Veyrn, Vardenia, Caerwyn, Argentum, Durn —«Durnheim» en el RTS—, Zheng-Hua y Volskaya).

---

## 9. Cronología unificada (1848–1928)

Se cruza la del RTS con la del canon. Lo que no está en el canon se marca.

| Año | Evento | Origen |
|---|---|---|
| 1848–1851 | Guerra de los Tres Estandartes en Vardena; Constitución laica en Constantara (1851) | `[RTS]` |
| 1864 / 1902 | Pacto de los Tres Puertos; Corona Dual de Argentum | `[RTS]` |
| 1881 | Pacto de la Campana Silenciosa (Praga y Zheng-Hua, Aether y ruinas); Koruna I | `[canon]` |
| 1888 | Arranque tecnológico del mundo; Eisenmark adopta el Kommissionsgewehr Mod. 1888 | `[canon + RTS]` |
| 1890–1905 | Guerra de los Pasos; nacen los Cazadores de las Coronas | `[canon: propuesta del bestiario]` |
| 1891–1898 | Volskaya: Vintovka Volk-M1891. Veyrn: V-98S | `[RTS]` (el V98 de Veyrn está en `VEYRN_V98.md`) |
| 1897 | Clave Zoológica de Nerath | `[canon]` |
| 1904 | Koruna II, perdida | `[canon]` |
| 1905–1918 | Conflictos de la Aetherita | `[canon: propuesta]` |
| 1908 | 16.ª División de Infantería de Eisenmark; sMG-08/15 | `[RTS]` |
| 1909 | **Crónica del Nilo / Sombras sobre el Nilo**: Hierofantes del Sol, Tebas y Namar; el Capitán Argentum y sus Húsares (cap. IX, «Operación Tres Coronas») | `[canon + RTS]` |
| 1910–1914 | Sokolov-Volk M1910; trenes blindados Panzerzug; Carabina Alpina M.14 | `[RTS]` |
| **1914** | **Guerra de las Coronas** (Alianza contra Coalición) | `[RTS]` → `[adaptado]`: primera fase de la guerra, que el canon cubre como «Conflictos de la Aetherita» |
| 1915–1918 | Trincheras, lanzallamas, Flak 88 mm, MP.18, Tankgewehr, primeros blindados A7V, biplanos; ensayos militares con Aether | `[RTS]` (el canon ya menciona «guerra industrial, primeros blindados, aviación y trincheras» 1910–1918) |
| 1919–1920 | Hallazgo de una instalación primordial bajo las Cordilleras Centrales; carabina AKV-19; Kampfwagen II | `[RTS]` |
| 1921 | **Guerra de Orvek** (Volskaya contra Veyrn, ocho meses, 40.000 muertos); **Koruna III**; salida pública del Círculo del Velo | `[canon + RTS]` |
| **1922** | **Guerra Continental**: Alianza contra Coalición; la **Fractura sobre Varesk**; Koruna IV; crisis tripartita de Argentum; 14-oct: Ville de Lumière (RTS) | `[canon + RTS]` |
| 1923 | Operación Martillo de Nieve (Varnholt, 22-ene); Bastión de Hierro; obús 203 mm Br-Rodina | `[canon + RTS]` |
| 1924 | Tratado de las Dos Fortalezas | `[RTS]` |
| 1925–1926 | Hallazgo térmico en Hrafnheim; Incidente de Hrafnheim; Vardenia presenta V-24 Asterion, «V-19 Drakon» y V-26 Keraunos | `[RTS]`; el canon deja «1925–1929 [abierto]» |
| 1927–1928 | Expedición de Antárion; Crisis de las Dos Fortalezas (señales sincronizadas) | `[RTS]` |

**Choque de siglas:** en el repo, **V-19** son los **cazas de Volskaya** (Martillo de Nieve) y **V-MG 19** es la ametralladora de Veyrn. El RTS llama «V-19 Drakon» al coche blindado de Vardenia. `[propuesta]`: renombrar el de Vardenia (p. ej., «Drakon VD-19») para no confundir.

---

## 10. Facciones del RTS (resumen de referencia)

Estado: **4 jugables completas** (Eisenmark, Argentum, Volskaya, Veyrn) y **1 en lore y núcleo** (Vardenia, sin selector). El detalle numérico está en el apéndice A.

| Facción | Lema | Paleta | Estilo de arquitectura | Doctrinas | Notas |
|---|---|---|---|---|---|
| **Eisenmark** | «Carbón en las calderas, acero en la línea, honor de Aethrion.» | azul prusiano `#2e3947`, acero `#4d5b6d`, ocre latón `#b6842c`, borgoña `#7d2028` | Clinker y fortaleza tipo Maginot | Stahlwall, Sturmfaust, Eisenbewegung | Economía dual: Acero (Stahlwerk) y Carbón (Kohlenlager). 4 comandantes. 19 edificios, 13 fortificaciones, 38 unidades. |
| **Argentum** | — | verde estepa `#3f524a`, azul estuario `#27384d`, plata `#d6dfe8` | Neoclásico rioplatense, Sol de Ocho Puntas | Legión de la Corona Dual; División Ligera del Plata | 3 comandantes, 7+2 edificios, 5+1 fortificaciones, 13 unidades, 12 armas. |
| **Volskaya** | «Acero popular, resistencia en la línea y potencia de artillería.» | verde oliva `#58664b`, musgo `#8a9973`, oro viejo `#d4b464` | Ostrog del Frente, cúpulas doradas | — | Escuadras de 5, refuerzos −20 %, sinergia ferroviaria y artillera. |
| **Veyrn** | «Disciplina de hierro, fuego de supresión y ruptura mecanizada.» | gris acero `#4e5662`, pizarra `#7a8798`, carmín óxido `#d16a47` | Brutalismo siderúrgico de Montreval | — | Escuadras de 4, supresión +25 %. |
| **Vardenia** | — | — | Bastión bizantino-milanés de Constantara | Defensa federal | Comandante Marco Varden Cruz; carabina Varden-Alpino M.14. |

**Ajustes de canon:** Eisenmark conserva sus doctrinas del FPS (`docs/EISENMARK_FACCION.md`), que coinciden con estas tres. El estilo de Veyrn del RTS (hormigón siderúrgico) convive con el canon marítimo y de grifos (`docs/AETHRION_BESTIARIO_BIBLIA_MILITAR.md` §13.3): ambas son partes de Veyrn.

---

## 11. Campaña y teatros del RTS

**16.ª División de Infantería de Eisenmark** (fundada 1908; guerrera gris azulada, correajes negros, casco azul grisáceo): Konrad Weiss (subteniente), Ernst Adler (sargento), Otto Krieger (ametrallador), Emil Voss (ingeniero, el primero en entender que el Aether es «ingeniería antigua aún activa») y Lukas Falk (explorador, sensible al Aether). `[RTS]`

**Campaña activa «Eisenmark: El Despertar del Hierro» (1919–1922):**
1. Bautismo de Línea (Valle del Karsk, otoño 1919, vs. Veyrn).
2. Parapetos del Rhin (Lugherrod, primavera 1920, vs. Veyrn).
3. Hierro y Carbón (Valle del Karsk, invierno 1921, vs. Volskaya).
4. Acero Combinado (Kuroshima–Berlín, julio 1921, vs. Veyrn).
5. Asalto a Ville de Lumière (14 de octubre de 1922, vs. Veyrn).
Capítulos bloqueados: `volskaya_red_winter`, `veyrn_iron_eclipse`.

**Teatros:** Valle del Karsk (240×240 m), Lugherrod Rhin (240×240 m), Kuroshima–Berlín (240×240 m), Ville de Lumière (320×320 m).

**Draco del Karsk `[RTS]`:** 2800 PV, blindaje 38, aliento cónico de 18 m, reaparece cada 180 s. Botín: 4 escamas (forja de Blindaje Dracónico: +10 de armadura y −22 % al daño explosivo) y 3 de sangre (Munición de Sangre 45 s: +32 % daño y +16 de penetración). Aura épica de 75 s por facción: Furia Roja del Karsk (Volskaya), Égida de Hierro Dracónica (Veyrn), Forja Sangrienta de Aethrion (Eisenmark), Fervor del Sol de Ocho Puntas (Argentum). Es un **ejemplar feral** de draco en el canon.

---

## 12. Nombres reales y su sustitución en el mundo

El canon dice que los modelos y lugares reales «quedan como **guía de diseño fuera del mundo**; en el mundo, cada serie tiene fabricante propio» (bestiario, corrección 10). El texto del RTS usa varios nombres reales. Propuesta de sustitución para **textos dentro del mundo**; en código y en pruebas se pueden dejar los ids actuales.

| En el RTS | Problema | En el mundo |
|---|---|---|
| **«Eisenmark Reich»**, «Kaiser Friedrich IV», «Berlín Imperial», «Ejército Imperial» | El canon: Estado = **Marca de Eisenmark**; «Imperial» es un resto y no se usa. «Berlín» y «Reichstag» son lugares reales. | **Marca de Eisenmark**; capital **Kronstadt**; jefe de Estado `[abierto]` (propuesta: **Markgraf Friedrich IV**); «Reichstag» → «Casa de la Marca»; «Berlín» → «Kronstadt». |
| **Kuroshima, Suribachi, Iwo** | Lugares reales | Nombres propios de Aethrion (p. ej., «Kuro-shima» puede quedar como isla de Zheng-Hua si se aprueba). |
| **Lugherrod / Luján / Gral. Rodríguez / Plaza Belgrano** | Lugares reales | Nombres de Argentum: el teatro puede llamarse «Lugherrod». |
| **Ville de Lumière** | Apodo de una ciudad real | Se puede dejar como nombre francés-like de una ciudad, o «Villeclaire» `[propuesta]`. |
| **Belgrano, Rommel** (en «Belgrano-Richter») | Personas reales | El comandante queda como **Mariscal Manuel Belgrano-Richter**; la fórmula «Belgrano × Rommel» es referencia fuera del mundo. |
| **Krupp, Škoda, Zeiss, Maginot, Panzer III, Matilda, StuG, Sd.Kfz., M3, Higgins, A7V, Spree** | Marcas, modelos y ríos reales | Fuera del mundo. En el mundo, cada serie tiene fabricante propio (el canon ya hace esto con las locomotoras ELR/OMZ/BL/MT). |
| **«Oberst Friedrich Kruppner»** | Echo de «Krupp» | Es ficticio; no hace falta cambiar. |

---

## 13. Decisiones abiertas (para el creador)

> **Cerradas en el §16** las de los puntos 1, 2, 3 y 7 (parcial). Quedan abiertas 4, 5, 6, 8 y 9.

1. **¿Se adoptan los nombres de las Coronas del RTS** (Aurelion, Durn-Khaz, Sylvarath, Nhar-Vey) como nombres de tradición de las del canon, con la equivalencia del §7? La más débil es Aurelion ↔ Pasos.
2. **¿«Marca» o «Reich»?** El canon dice Marca. ¿Se acepta que el RTS use «Reich» solo como nombre del juego de estrategia y no del mundo?
3. **¿Cómo se llama el jefe de Estado de Eisenmark?** El repo no lo fija. Propuesta: *Markgraf*.
4. **¿Vardenia controla** Nerath, Sareth y Avar o solo tiene influencia?
5. **¿Tres raíces o cuatro componentes?** Se propone mantener ambas capas (origen y genética), con la tabla del §4.
6. **Nombres de lunas:** ¿Selene de Hierro y La Ámbar quedan como epítetos de Auralis y Veyra?
7. **Círculo del Velo y Falkenhayn:** ¿son los herederos de las Manos Ocultas o un grupo distinto?
8. **Continentes Edrath, Thar-Vey, Namar:** ¿se aprueban? Hace falta un mapa del mundo.
9. **Dos facciones RTS en conflicto con el FPS:** Eisenmark contra Volskaya en 1921 (el canon pone a Volskaya como asociada). Propuesta del §8: relaciones frías.

---

## 14. Sincronización: documentos desfasados del RTS

Del repaso del RTS (carpeta `DOCUMENTATION/` de ese proyecto), a corregir **allá**; no afectan a este repo:
- `LORE_ARGENTUM_AETHRION.md`, `AETHRION_FACTION_MILITARY_BIBLE.md` y `AETHRION_WEAPONS_AND_AMMUNITION_BIBLE.md` todavía describen a Argentum como «en pre-integración» con 1 doctrina, 1 comandante y 1 arma. El código ya tiene 2 doctrinas, 3 comandantes, 7 edificios + 5 fortificaciones, 13 unidades, 10 tecnologías y 12 armas.
- `AETHRION_FACTION_MILITARY_BIBLE.md` dice «3 facciones jugables completas»; ya son **4** (Vardenia sigue sin selector).
- En `weapons_bible.js`, algunas fichas de Eisenmark conservan `unitIds` viejos (`eisen_schuetzen`, `eisen_sappeure`, `eisen_jaeger`, `reichsgarde`, `flammpionier`); el roster real usa `linieninfanterie`, `pioniergruppe`, `jaegergruppe` y `flammenwerfergruppe`.

---

## 15. Enlace con Koruna IV y Black Sky `[propuesta]`

Objetivo: que lo nuevo (Cuarta Corona = Nhar-Vey, Guerra del Velo, Círculo del Velo, Falkenhayn, Nhar-Zul, Plaga Ámbar) explique lo que ya está escrito, **sin cambiar ni una línea de ese canon**. Todo es lectura nueva de hechos existentes.

### 15.1 Hilo único

| Eslabón | Qué dice el canon hoy | Lectura enlazada |
|---|---|---|
| **Cuarta Corona** | «Está escrita antes de ser fundada»; su símbolo aparece en la red de máquinas; «no cayó, esperó»; Koruna IV termina con «la cuarta corona… ha regresado». | Es **Nhar-Vey**: intentó someter al Aether y desató la **primera Guerra del Velo**. La red de máquinas es su obra, anterior a Orun. |
| **Corazón de Orun** (Campana Silenciosa) | Máquina de Aether que sigue la resonancia 2:1 de Auralis y Veyra; mantiene dormidos a los guardianes; mover o tocar el Corazón «despierta» la ciudad. | Orun **construyó sobre** la red de la Cuarta y usó el Corazón como **regulador**: lo que Nhar-Vey quiso dominar, Orun lo mantuvo en silencio. Por eso «la Campana no suena». |
| **Final C de Koruna IV** | Escapan sin el Corazón y «la red de Orun se activa bajo toda la cordillera». | La red despierta. Es la misma **instalación primordial** que el RTS sitúa en 1919–1920 bajo las Cordilleras Centrales. |
| **Koruna II (1904) y III (1921)** | Expedición perdida; desaparece la patrulla de la Guardia de los Pasos. | Dos avisos de que la red ya se movía. **La III coincide con la salida pública del Círculo del Velo** (1921): `[abierto]` si fue casualidad o consecuencia. |
| **Círculo del Velo / Falkenhayn** | (RTS) busca despertar a **Nhar-Zul**; sedes en Tebas, Karsk y Cordilleras Centrales. | Quiere **reactivar lo que Nhar-Vey dejó**. Los Remanentes, Durmientes y el Mariscal de Orun son lo que queda del intento de **contenerlo**: por eso responden a la vibración. |
| **Fractura de Varesk** | Se abre al ponerse la luna Ámbar; grieta que escupe ceniza violeta, corrompe a hombres y criaturas; deja **ámbar lunar**. | Es una **grieta del Velo**: la red despierta, la conjunción Auralis–Veyra (2:1) la abre. Varesk es el **primer lugar poblado** donde se ve a plena escala. |
| **Engendros** | Rastreros, brutos y orcos corrompidos; nacen en el borde y crecen cuanto más se cierra. | Son lo que provoca la **Plaga Ámbar**: ghârn (y algún humano) enfermos de aetherita lunar, no una especie. |
| **Ámbar lunar** | Fragmentos caídos de la Fractura; material de las armas Reliquia. | **Aetherita** cristalizada por la conjunción de la luna Ámbar (Veyra). Brilla, atrae engendros y altera lo vivo. |

### 15.2 Orden de los hechos propuesto
1. Antigüedad: Nhar-Vey intenta dominar el Aether; Primera Guerra del Velo. Orun y las otras Coronas lo contienen.
2. ~600 E. H.: caen las Coronas, evacuación de Kor-Draun, el Corazón queda de regulador.
3. 1881: Pacto de la Campana Silenciosa (Praga y Zheng-Hua). 1904: Koruna II.
4. 1919–1920: se descubre la instalación primordial. 1921: Koruna III y salida pública del Círculo del Velo.
5. **1922, Koruna IV** (Praga). Según el final, la red despierta o no.
6. **1922, Varesk**: la Fractura se abre bajo la luna Ámbar. `[abierto]` si ocurre **después** de Koruna IV (lo más coherente con el final C) o en paralelo.
7. 1923 en adelante: Hrafnheim y Antárion, señales sincronizadas con la red (RTS 1925–1928).

**Regla para no romper nada:** Black Sky no depende del final que elija el jugador en Koruna IV. La Fractura es un hecho aunque la red de Orun «no» se haya activado: en los finales A y B se lee como **réplica** de una activación anterior que ya estaba en marcha por la instalación de 1919.

### 15.3 Gancho concreto en cada modo

**Koruna IV**
- Las inscripciones de la cámara del Corazón nombran, sin explicarlo, a la **corona anterior** («la que no tuvo nombre»). El RTS aporta su nombre solo fuera del mundo: *Nhar-Vey*.
- El Mariscal sin Rostro y los Durmientes son **guardias del regulador**, no soldados de un reino cualquiera.
- El símbolo anterior a las Coronas es el de **Nhar-Vey**.

**Black Sky y Black Auferstehung**
- La **radio con estática** y la **ceniza violeta** son la señal de la red despertando.
- El **ámbar lunar** que se recoge es aetherita lunar (misma materia de las Reliquias).
- Un **cuaderno o nota** recogible puede mencionar al **Círculo del Velo** como quien «pagó» los transportes mercenarios, sin dar nombres (`[abierto]`). Falkenhayn nunca aparece en pantalla en Black Sky.
- Los **jefes custodios** (Coraza, Bruto Mayor) no cambian: son desertores y engendros de la Fractura.
- La **Plaga Ámbar** da nombre a la enfermedad de los engendros; el parte de bajas de Black Sky puede decir «brote».

**Campaña y 21/1**
- El Capítulo 21/1 puede insinuar en el parte de radio que «Praga perdió contacto con la expedición» (Koruna IV) y que los observatorios notan la conjunción.

### 15.4 Qué NO cambia
- Los ghârn y los kirrik siguen siendo pueblos; los engendros son la excepción.
- Black Sky sigue siendo **sin aliados** y sin héroe central: el Círculo del Velo es trasfondo, no enemigo jugable.
- Koruna IV conserva sus tres finales.
- Las fechas del canon (1881, 1904, 1921, 1922) no se mueven.

---

## 16. Decisiones cerradas `[canon decidido]`

Tema cerrado por el creador. Lo que sigue manda sobre cualquier `[propuesta]` anterior.

1. **Las Cuatro Coronas: humanos contra bestias y ghârn, con la crónica humana.** Las Coronas son reinos de humanos (*Homo sapienselfwer*, §4). Los ghârn y las bestias son el «otro lado» que cuenta la crónica humana. Los ghârn siguen siendo pueblos (no corrompidos de origen) y quien los lea como enemigos lee la versión de los vencedores. Las guerras de las Minas (1600–1800 E. H.) son la **reconquista**: humanos recuperando cordilleras y tierras libres de bestias y de ghârn.
2. **Nombres del RTS: se adaptan primero, se adoptan después.** Aurelion, Durn-Khaz, Sylvarath y Nhar-Vey pasan a ser **nombres de tradición** de las Coronas del canon, con la equivalencia del §7. Se retocan donde choquen con el canon (Aurelion ↔ Pasos es el punto débil) y recién ahí se promueven a canon en los demás documentos.
3. **La ciudad del asedio de 1666: la mejor edición.** Se usa **Varn** (antecesora de Varnholt/Falkenbrück) con el mapa del nivel 18 como base, porque da muro, puerta, iglesia, ciudadela, foso y río ya construidos. Varnholt es la misma plaza en 1923, así que 1666 y el nivel 20 son dos asedios del mismo lugar.
4. **Dragones: siempre son amenaza, y también hay aliados.** Hay un eje de bien y mal real en el mundo. Los dragones salvajes y los del Velo son una amenaza que el jugador debe contar siempre. Los **Santuarios** (humanos + dragones, con pacto) y los dragones de linaje (Drakhar, etc.) son **aliados**, nunca gratis: tienen pacto, precio y una cara de riesgo.
5. **Eisenmark: «Reich» y «Marca» se fusionan.** *Marca de Eisenmark* queda como el nombre del territorio y de la nación. *Reich* queda como la forma de Estado y la palabra del título oficial (el Reich de la Marca), usada en el sentido de «imperio» de este mundo. Jefe de Estado: *Markgraf*. La capital propuesta es Kronstadt `[abierto]`.

Siguen abiertos: control de Vardenia, lunas (epítetos), continentes, relaciones Eisenmark–Volskaya y si el Círculo del Velo hereda a las Manos Ocultas.

---

## Apéndice A · Datos del RTS (referencia tal cual, sin alterar)

### A.1 Eisenmark
- **Doctrinas y comandantes (2 CP):**
  - `stahlwall`: General Otto von Bastion (Hormigonado de Emergencia, Salva de Batería de Fortaleza); Oberst Friedrich Kruppner (Bengala y Reglaje, Batería de Asedio 305 mm).
  - `sturmfaust`: Oberst Karl Sturm (Despliegue de Sturmtrupp Veteranos, Cortina de Asalto y Mortero).
  - `eisenbewegung`: Generalmajor Heinrich Reiter (Impulso Mecánico y Galope, Reserva de Drachenreiter).
- **Edificios (19):** hauptquartier, kaserne, sturmakademie, kavalleriehof, werkstatt, munitionsdepot, treibstofflager, lazarett, sanitaetsstation, kommandobunker, forschungszentrum (7 ramas, 14 tecnologías), artilleriepark, flugplatz, eisenbahndepot, versorgungsplatz, drachenabteilung, glaubenshalle, stahlwerk, kohlenlager.
- **Fortificaciones (13):** schuetzengraben, betongraben, mg_bunker, betonbunker, beobachtungsbunker, pak_stellung, artilleriebunker, flakstellung (88 mm, 1917), stacheldrahtverhau, panzersperre, minenfeld, sandsackstellung, scheinwerferturm.
- **Roster (38, Tier I–V):**
  - **T1:** linieninfanterie, grenadiergruppe, jaegergruppe, sturmtrupp_em, pioniergruppe, feldsanitaeter, nachrichtenpatrouille, offiziersgruppe.
  - **T2:** mg_trupp (08/15), moersergruppe (76 mm), schwere_moerser (170 mm), feldgeschuetz_team (77 mm), panzerabwehrgruppe (T-Gewehr 13 mm), scharfschuetzengruppe, sanitaetsgruppe, flammenwerfergruppe (Kleif 1915), funkergruppe, bauleitung.
  - **T3:** lanzenreiter, drachenreiter (caballería acorazada con escamas dracónicas), aufklaerungsreiter, radpanzer (E-V/4), sturmwagen, schuetzenpanzerwagen, versorgungsfahrzeug, sanitaetswagen.
  - **T4:** kampfwagen_1 (A7V-1918), kampfwagen_2 (K-Wagen 1920), sturmpanzer (150 mm), artilleriegeschuetz (150 mm), panzerzug, belagerungsmorser (305 mm).
  - **T5:** aufklaerungsflugzeug, jagdflugzeug, schlachtflugzeug, artilleriebeobachter, artillerie_flak (77 mm), drachenjaeger.

### A.2 Argentum
- **Doctrinas:** `argentum_corona_dual` (Legión de la Corona Dual: Granaderos +18 % velocidad y +32 % carga con coraza Reiter, Legionarios +10 % alcance y velocidad, +18 % daño de flanqueo, Zapadores Durnar +25 % reparación) y `arg_division_plata` (División Ligera del Plata: +16 % velocidad, +14 % cadencia, −14 % despliegue en Sd.Kfz.-M3 y StuG-M3; +22 % daño y +14 % alcance en Krupp-Flak 96 mm; +15 % resistencia a supresión en Marinos).
- **Comandantes:** Mariscal Manuel Belgrano-Richter (Carga de Granaderos Coraceros; Tenaza de Belgrano y Humo Táctico); Capitán Argentum (Húsares Argentum; Salvo Argentum); Brigadier Otto Valderra (Destacamento Móvil Sd.Kfz.-M3 + Marinos; Barrera Pesada Krupp-Flak 96 mm).
- **Edificios:** arg_comandancia, arg_cuartel, arg_caballerizas, arg_maestranza, arg_deposito, arg_sanidad, arg_parque_estuario (Escuela Politécnica, 10 tecnologías en 7 ramas), stahlwerk (Fundición del Plata), kohlenlager (Yacimiento Cordillerano Durnar).
- **Fortificaciones:** arg_bunker_estuario, arg_nido_flak_96, arg_alambrada, arg_minas, arg_sacos, trench.
- **Roster (13):** zapadores durnar (carabina Mod. 1909), legionarios (5 hombres, fusil 1909 7,65×53), oficial del Estuario (pistola Sistema 1922, 11,25×23), marinos de asalto (subfusil Estuario M.22, 9×22), cazacarros de la Cordillera (14×98 Durnar AP), equipo MG Aurelia M1916, mortero Andino 81 mm, sanitarios Aurelia, granaderos a caballo (húsares), semioruga ligero Sd.Kfz.-M3 Plata, StuG-M3 75 mm, tanque medio Plata III-M (57 mm; requiere Politécnica 1922), batería pesada Krupp-Flak 96 mm (96×620 mmR L/50, AA/AT a 46 m).

### A.3 Volskaya
- Escuadras de 5 fusileros, refuerzos −20 %, búnkeres con más alcance.
- **Exclusivas:** opolcheniye (milicia de 7 con Vintovka M1891 simplificada), dreisine (blindado ferroviario de 45 mm, restringido a vía), rodina (obús de asedio 203 mm, 6 proyectiles, anclable).
- **Propias:** zapadores, fusileros del 11.º, guardia de asalto SMG (AKV-19), equipo Maxim MG08 (Sokolov-Volk M1910), cazacarros PTRS-18, tirador de élite, Teniente Varsk, sanitarios, dragones cosacos, autoblindado bitorre «Grom», camión de suministros, carro ligero «Sokol» 37 mm, autopropulsado 76 mm, carro pesado «Bogatyr».

### A.4 Veyrn
- Escuadras de 4 granaderos, supresión +25 % (MG15), blindados con barbetas.
- **Exclusivas:** Panzerjäger PB-22 «Stahlbrecher» (5 hombres, fusil AT 14,5 mm Gen-1), Flakpanzer Sturmjäger 20 mm (cuádruple Vierlings-Flak V-24), Sturmkompanie (6 zapadores, carabina SK-22, Sprengladung-22).
- **Propias:** pioneros, granaderos (V-98S), Sturmtrupp acorazados, MG15 pesada, escuadra antitanque, explorador jäger, Kommandant Brenner, sanitäter, coraceros, autoblindado Recon 6×4, semioruga logístico, carro medio «Vrak» 57 mm, mortero pesado móvil 120 mm, coloso «Eisenhammer».

### A.5 Vardenia (lore y núcleo)
- 31 M de habitantes, capital Constantara (Palacio de los Tres Estandartes), Estado laico desde 1851, **Vardenismo Social-Federal**; Los Tres Gobiernos (República, Federal, Directorio de Defensa de 5 jefes militares).
- Arquitectura: mampostería bandeada, cúpulas bizantinas rebajadas, acumulador hidráulico de latón, tríptico de los Tres Estandartes.
- En código: doctrina `varden_defensa_federal`, General Marco Varden Cruz (Bombardeo Costero del Directorio), carabina Varden-Alpino 7,35×51 M.14. En el lore de 1926: V-24 Asterion (6 t), «V-19 Drakon» (4×4) y bípedo hidráulico V-26 Keraunos.

### A.6 Mapas del RTS (detalle)
- **Karsk:** río con 3 cruces (puente ferroviario oeste, puente viejo destruible/reparable, vado del molino este); casa de Aduanas, posada del puente, casamata del ferrocarril, molino fortificado; Nido del Draco al NO (−98, −96).
- **Lugherrod Rhin:** casco histórico, ribera, estación, corredor ferroviario E-O (z = −46), 3 puentes destruibles, cantera del Draco al NO.
- **Kuroshima–Berlín:** playa volcánica negra, canal con 3 puentes destruibles, ciudad ruinosa al norte (puerta monumental, obelisco, edificio parlamentario, baterías Flak 88 mm), cráter volcánico del Draco al NO.
- **Ville de Lumière (320×320 m, 1922):** sin río ni nido; bulevares con tranvía y callejones solo para infantería; 5 sectores: Basílica de San Marcel, Estación Central de Aethrion, Plaza del Tranvía, Ayuntamiento y Fábrica Metalúrgica.
