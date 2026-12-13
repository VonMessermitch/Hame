# EISENMARK — canon de la facción jugable (adaptado al FPS)

Estado: plano de la FASE 1. Fuente: auditoría del repo (README, `ASSET_CATALOG.md`, `src/v19…v30`, `v40`, `v50`) más el documento de diseño RTS del usuario. Marcas: **[canon]** ya está en el juego, **[propuesta]** se agrega con este documento, **[RTS]** no se implementa.

El juego es un FPS: el jugador es **un soldado de Eisenmark** (recluta, luego Sturmtruppe Kasimir Wolff) con una escuadra de 3 a 4 hombres, no un general. Todo lo del documento RTS se traduce a lo que ese soldado ve, usa o le ordenan.

## 1. Identidad

- **Nombre**: Marca de Eisenmark. Su ejército es el **Ejército de la Marca**; también tiene Marina Real (cap. XV, Kaltfjord), Fuerza Aérea (cap. XII, base de Falkenhorst, cepelines clase Kaiser) y Fuerzas Aerotransportadas (cap. XVI). [canon]
- **Época jugable**: 1922. El mundo (Aethrion) tiene tecnología de 1888–1922 con dracos y dragones. La Marca no combate en el Nilo de 1909 (eso es Austria-Hungría contra los Hierofantes). [canon]
- **Enemigos de la Marca**: Principado de Praga y Zheng-Hua (Taikin, Kaltfjord). Volskaya y Veyrn son otra guerra, vecina. [canon]
- **Lema de instrucción** (Tokovsky): «El que no sabe marchar, tampoco sabe morir». [canon]
- **Tono**: ejército industrial, disciplinado, de humor seco y duro. Es una facción heroica de fantasía histórica; nada de nostalgia por regímenes reales.
- **Lengua**: nombres de unidades, edificios y habilidades en alemán (como los usa ya el juego: Hauptmann, Gefreiter, Sanitäter, Stahlhelm); todo el texto al jugador en español rioplatense, con el término alemán la primera vez.

## 2. Doctrinas (menú `#doctrine`)

El menú ya tiene tres doctrinas (`swiss`, `milan`, `soviet`, heredadas de 1909). El canon de la Marca las relabela **solo en los niveles 10–16** (el valor interno no cambia, así que `doctrine`, `makeOfficer` y `assignBots` siguen funcionando).

| Doctrina RTS | Valor interno | Rótulo en el menú | Efecto FPS honesto (se aplica con `EIS50.doctrine(k)`) |
|---|---|---|---|
| **Stahlwall** (defensa y fortificación) | `swiss` | «Stahlwall · fuego y cobertura» | +2 segmentos de sacos gratis en la estación de Pioniere; coberturas del jugador ×1,25 de aguante; la escuadra prioriza CUBRIR; equipo: pala y fusil. |
| **Sturmfaust** (asalto) | `soviet` | «Sturmfaust · asalto y concentración» | +2 granadas; subfusil MP 22 desde el principio; la escuadra prioriza ASALTAR; Sturmangriff enfría más rápido. |
| **Eisenbewegung** (móvil, armas combinadas) | `milan` | «Eisenbewegung · maniobra y flanqueo» | +15 % de aguante al correr; la escuadra prioriza el flanqueo; pistola y prismáticos; los blindados E-1/E-2 quedan disponibles para conducir. |

Los números son iniciales y viven en `EIS50.DOC` (un solo lugar para balancear).

## 3. Organización

| Escala | Nombre | En el FPS |
|---|---|---|
| Escuadra | **Gruppe** (8–10 en el doc RTS) | La **escuadra del jugador**: 3–4 hombres + jugador (4 reclutas en Tokovsky VII; 3 aliados + oficial + sanitario en las campañas). El resto de la Gruppe se ve de fondo, no se controla. |
| Sección | **Zug** (3–4 Gruppen) | Se ve en formaciones, marchas y asaltos de fondo (cap. X, vanguardia de 12). |
| Pelotón / compañía | **Kompanie** | Solo narrativo: lo nombran Reuss y Koller. Sin mecánica. |

## 4. Catálogo de tropas (ids `role` para `EIS50.mod.tropas.make`)

Uniforme base de todos: guerrera **hechtgrau azulado** `0x404a56` (recluta) / `0x4f6272` (soldado de línea), pantalón `0x2e3640`, Stahlhelm `0x3a4148`, correaje en Y de cuero `0x3a2414`, ribetes **granate** `0x7a1a24` (constante `GARNET`). El color de **ribete por arma** distingue la rama [propuesta]: infantería granate, pioneros carbón `0x1c1e22`, artillería ladrillo `0x9a3a22`, caballería ocre `0xc9a23a`, sanidad azul acero `0x5a7aa0` con brazalete, transmisiones azul `0x4a6a8a`, blindados carbón con doble ribete granate.

### Tier I — infantería
| role | Unidad | Arma y equipo | Estado |
|---|---|---|---|
| `linie` | Linieninfanterie | fusil Ew-R9, bayoneta S 98/05, macuto, pala | existe (`npc11`/`mkEis`, `RIF50`) |
| `grenadier` | Grenadiergruppe | granadas de palo, bandolera, MP | existe (cap. X «granadero») |
| `jaeger` | Jägergruppe | Ew-R9 con visor, capa de camuflaje | existe (cap. X «tirador») |
| `sturm` | Sturmtrupp | MP 22 de tambor; escudo y sable los «escuderos» | existe (cap. X/XVI) |
| `pionier` | Pioniergruppe | cortaalambres, bolsa de herramientas, cargas, pala | existe (cap. X «zapador»); falta pala en mano |
| `sani_feld` | Feldsanitäter | brazalete, bolsa con cruz roja, vendajes | existe (`medbag`, MED) |
| `nachricht` | Nachrichtenpatrouille | radio a la espalda, antena | existe (cap. X «radiotelegrafista») |
| `offizier` | Offiziersgruppe | gorra de plato, monóculo, portamapas, pistola C10 | existe (Reuss, Adler, Koller) |

### Tier II — apoyo
| role | Unidad | Equipo | Estado |
|---|---|---|---|
| `mg_schuetze`, `mg_assistent`, `mg_munition` | MG-Trupp (3 hombres) | MG 08 en afuste con escudo (`MG50`), cinta y cajas | arma y servidores existen (`MG50.crew`); roles nuevos |
| `moerser` | Mörsergruppe | mortero `mkMortar`, observador con prismáticos | mortero existe; observador nuevo |
| `geschuetz` | Feldgeschütz | cañón `mkKrupp` | existe |
| `panzerabwehr` | Panzerabwehr | Panzerfaust (v20); fusil AT-18 en niveles 17–20 | Panzerfaust existe |
| `scharfschuetze` | Scharfschützen | Ew-R9 con visor, capa | existe como «tirador» |
| `sanitaet` | Sanität | camilla, brazalete | camilla nueva |
| `funker` | Funker | radio de campaña, antena | radio existe; la voz de la Funker es nueva (`ef_dora`) |
| `bauleitung` | Bauleitung | planos, pala, cuerda | nuevo (solo figura) |

### Tier III — caballería (`mkHorse9`)
`reiter` Reitergruppe (carabina y sable), `dragoner` Dragoner (fusil, desmontan), `kav_aufklaerer` Kavallerie-Aufklärer (ligera, prismáticos), `schwere_reiter` Schwere Reiter (**catafractos con lanza eléctrica**, cap. X, Rittmeister Varga). El **Panzerwagen** del Tier III del doc RTS es el mismo vehículo que el E-1 del Tier IV: se unifica abajo.

### Especiales
- `flieger`: aviador (chaqueta de cuero, casco de vuelo con gafas, bufanda, Lugy). [canon cap. XII]
- `drachenjaeger`: tirador antiaéreo contra dracos, con ametralladora de campaña elevable y una escama como insignia de manga. [propuesta]
- `panzerfahrer`: tripulante de blindado con mono carbón y casco de cuero. [propuesta]

Armas con nombre propio del juego: **Ew-R9** (fusil), **Ew-MG12** (ametralladora ligera), **MG 08** (pesada de afuste), **MP 22** (subfusil; «MP38» en el README de v19 es un resto, ver §14), **C10** y **Lugy 7,65 mm** (pistolas), **S 98/05** (bayoneta-sable), Stielhandgranate, Panzerfaust.

## 5. Vehículos

| Doc RTS | Canon de la Marca | Base en el juego | Estado |
|---|---|---|---|
| Panzerwagen E-1 (y «Panzerwagen» Tier III) | blindado ligero de reconocimiento con MG | `mkTankette('rec')` (Zorn, Späher; cap. X) | adaptar (ruedas, MG) |
| Kampfwagen E-2 | tanqueta de orugas con cañón de apoyo | `mkTankette('sup')` (Kettenhund) | existe |
| Stahlpanzer E-3 | carro medio, cañón largo | `mkTank16('hero')` (Fritz Hell, cap. XIV) | adaptar |
| Belagerungspanzer E-4 | carro de asedio, lento y pesado | no existe | **nuevo** (`eis_blindados_v50.js`) |
| Panzerzug | tren blindado | `VEH32.loco32` + `wagon32`, `mkTrain11` | existe; sin blindaje |
| Bergepanzer | recuperador | no | [RTS], solo figura opcional |
| Aviación de reconocimiento | cepelín clase **Kaiser**, escuadrilla Falke | `src/v23.js`, `AIR38` | existe (nivel 12) |
| Transporte | camión | `mkTruck16` (Tokovsky VI) | existe |

## 6. Edificios (→ campamento de Tokovsky)

El canon de edificios del doc RTS se traduce a **edificios que se ven y se usan** en el campamento (§3 del plano). Lo económico queda afuera.

| Edificio | Qué es en el FPS | Estado |
|---|---|---|
| Hauptquartier | cuartel de build11 con rótulo y mástil | existe |
| Kasernen | los 4 barracones, rotulados I–IV | existe |
| Sturmhaus | el pueblo de prácticas de la fase VII | existe |
| Pionierdepot / Befestigungsamt | depósito con palas, sacos y alambre | nuevo |
| Waffenmeisterei | las mesas de armas de la fase V | existe, rotular |
| Artilleriehof / Munitionsdepot | patio con mortero y obuses, polvorín con berma | nuevo |
| Reiterhof | establos + picadero | establos existen; picadero nuevo |
| Panzerwerk / Feldwerkstatt | nave de blindados + taller del mecánico | nave nueva; taller existe |
| Luftstützpunkt / Drachenforschungsstelle | hangar, manga de viento, nido de práctica, vitrina de escamas | nuevo |
| Sanitätsstation / Verbandplatz | enfermería + puesto de socorro | enfermería existe; puesto nuevo |
| Nachrichtenhaus | caseta de radio con mástil | nuevo |
| Stahlwerk, Kohlenlager | chimenea con humo, parva de carbón con vía | nuevo (escenario) |
| Versorgungsdepot | cajas y barriles (`PR.stack`, `PR.barrel`) | existe |
| Offiziersschule | escuela de oficiales: elección de doctrina | nuevo |

## 7. Fortificaciones

| Fortificación | FPS | Estado |
|---|---|---|
| Schützengraben por segmentos | **se coloca** en la estación de Pioniere (segmentos de 6 m con parapeto) | nuevo (`eis_herr`) |
| Sandsäcke | `sb9`/`sbRow` (hasta 800 instancias) | existe |
| MG-Nest | segmento reforzado con la MG 08 (`mkMG08`) | nuevo (colocación) |
| Beobachtungsposten | torre de 4 m del observador de mortero | nuevo |
| Bunker | `bunker8` (la casamata del Sector Norte) | existe |
| Drahtverhau | alambrada del circuito de obstáculos | existe |
| Panzergraben | zanja antitanque de demostración en el Panzerpark | nuevo (estático) |
| Unterstand | refugio de troncos y tierra junto a la trinchera | nuevo (estático) |

## 8. Habilidades → órdenes del oficial y del jugador

Se implementan como **órdenes a la escuadra y apoyos con enfriamiento**, sobre lo que ya existe (`ORD` / `orderLt`, `RIF50.order`, `sqOrder11`).

| Habilidad RTS | En el FPS | Mecanismo |
|---|---|---|
| Halten! | MANTENER | `L11.ord='mantener'` / `RIF50.order(…,'hold')` |
| Stellung beziehen | CUBRIR | `'cubrir'` / `'cover'` |
| Sturmangriff | ASALTAR (calando bayoneta) | `'asaltar'` / `'charge'` + `BAY50.fix` |
| Sammeln | SEGUIR / reagrupar | `'seguir'` / `'regroup'` |
| Absetzen | retirada con humo | `'retreat'` + `smoke()`; nuevo en el HUD |
| MG-Sperrfeuer | la MG de la escuadra barre el sector marcado | [propuesta] apoyo con enfriamiento de 40 s (campañas) |
| Mörserfeuer | observador + Funker llaman al mortero | **estación de Tokovsky**; en campañas [propuesta] |
| Rauchvorhang, Reparatur, Befestigen… | — | [RTS] |

En el HUD de los niveles 10–16 las órdenes llevan el nombre alemán entre paréntesis («MANTENER (Halten!)»).

## 9. Moral, supresión, veteranía

- **Moral y supresión**: ya existen en el cerebro (`brain_v50.js`: miedo único por supresión, heridas y bajas, pánico, repliegue por moral rota, «clavado por la supresión»). No se reescribe; se **muestra** al jugador: viñeta y temblor de mira bajo fuego (HUD) y avisos «¡Cubrirse!» de la escuadra.
- **Veteranía** [propuesta]: la escuadra del jugador sube de rango por bajas y supervivencia: *Rekrut → Soldat (8 bajas) → Veteran (20)*. Efecto: menos miedo y recuperación más rápida de la supresión (el cerebro ya modela que la veteranía la recupera). El jugador conserva su rango por campaña (`localStorage`). Solo escuadra, no unidades de base.

## 10. Sanidad

Ciclo médico FPS: **herido → vendaje (Feldsanitäter) → camilla → Sanitätsstation → vuelve al frente**. En las campañas ya hay sanitario aliado (MED) y botiquines (`spawnMedkit20`). Tokovsky agrega la estación «Verbandplatz», donde el jugador **atiende y carga a un herido**. Sin hospital con cola: eso es RTS.

## 11. Guerra dracónica

- **Dracos** (`mkDraco10`): *rastreo* (reconocimiento, escala 0,8), *asalto* (1), *transporte* (1,15, desembarca infantería) y *pesado* (1,5). Los dracos **aliados** viven en el establo de Tokovsky y acompañan a la vanguardia del cap. X; los **dragones de guerra y dracos blindados con jinete** del cap. XI son del Principado de Praga (o salvajes). [canon + aclaración]
- **Drachenhorst** (nido): en Tokovsky es el dracario del establo y un nido de práctica en el Luftstützpunkt. No es una estructura económica. [propuesta]
- **Drachenjäger**: el cuerpo que los derriba. Estación de antiaérea contra un **draco de práctica** con balizas.
- **Escamas y sangre de draco**: recursos del doc RTS. En el FPS son **botín y lore** (una vitrina en el Luftstützpunkt); ningún sistema de economía.
- Regla narrativa del juego (v21): al draco no se le mira a los ojos, no se le da la espalda ni se le habla de comida.

## 12. Paleta e insignia

| Uso | Color | Hex |
|---|---|---|
| Gris azulado oscuro (paño) | hechtgrau azulado | `0x404a56`, `0x4f6272` |
| Carbón (blindados, hierro) | carbón | `0x1c1e22`, `0x26292c` |
| Borgoña / granate (ribetes, bandera) | granate | `0x7a1a24` |
| Ocre | ocre | `0xc9a23a`, `0xb08a30` |
| Cuero | cuero | `0x3a2414` |
| Acero | acero | `0x6a6a6a`, `0x8a8a80` |

**Insignia**: el **dragón de hierro** de Eisenmark, geométrico: silueta de líneas rectas y ángulos (cabeza triangular, cresta en tres dientes, ala plegada en dos facetas), sobre escudo de hierro hexagonal. La variante por arma solo cambia el ribete. La Fuerza Aérea mantiene su **ala geométrica** (ya en la Lugy y la gorra), sin ave.

**Prohibido**: águilas y aves heráldicas, esvásticas, runas de cualquier tipo, calaveras de cuerpos de élite, rayos dobles y cualquier símbolo de regímenes reales. Las revisiones de arte buscan estos motivos antes de integrar. (Auditoría: el repo hoy no tiene ninguno; «águila» solo aparece en las patas del grifo, `v38_air.js`, que es una criatura.)

## 13. Qué se hace con cada bloque del documento RTS

| Bloque | Ya existe | Se adapta al FPS | Solo RTS (no se implementa) |
|---|---|---|---|
| Doctrinas | menú `#doctrine` (3) | relabel + `EIS50.DOC` + elección en la Offiziersschule | árbol de doctrina con costos |
| Organización | escuadra, oficial, MED | nombres Gruppe/Zug en HUD y diálogos | pelotón y compañía como unidades controlables |
| Tropas Tier I–II | soldados por rol (cap. X, XVI), MG 08, mortero, cañón | galería y roles; MG-Trupp; mortero con observador | producción, cola, costos |
| Tier III | `mkHorse9`, catafractos (cap. X) | picadero, montar o ver la carga | formaciones de caballería controlables |
| Tier IV | tanquetas, tanques, trenes (VEH32) | parque E-1…E-4 en el campamento | Bergepanzer, producción, mejoras |
| Especiales | cepelín, dracos | Drachenjäger con draco de práctica | reconocimiento aéreo como habilidad de mapa |
| Edificios | cuartel, barracones, enfermería, establos, carbonera | rotulado + edificios nuevos de escenario | construir base, colas, radios de influencia |
| Fortificaciones | sacos, casamata, alambrada | colocar segmentos de trinchera y MG-Nest | construcción libre ilimitada |
| Recursos | munición y botiquines finitos (`RIF50`) | cajas de munición, sacos | manpower, acero, carbón, suministros, escamas y sangre como economía |
| Árbol tecnológico (7 ramas) | — | — | **todo** |
| 4 comandantes | oficiales (Reuss, Adler, Varga, Kovač) | arquetipos de voz: Befestigung → Stahlwall, Sturm → Sturmfaust, Panzerführer → Eisenbewegung, Artillerie → apoyo de mortero | elección de comandante con poderes |
| Habilidades | ORD, `RIF50.order` | §8 | habilidades de unidad con maná |
| Moral, supresión, veteranía | `brain_v50` | HUD + veteranía de la escuadra | veteranía por unidad de base |
| Ciclo médico | MED, botiquín | estación Verbandplatz | hospital con cola |
| Nido de dracos | dracos del establo | Drachenhorst de práctica | crianza y producción |
| Animaciones | `npcAnim11` (idle, march, aim, crouch, smoke…) | construcción (pala), caballería (paso/trote/galope), medicina (vendar), mortero (cargar) | — |
| Ciclo «preparar, construir, resistir, concentrar fuego, contraatacar» | las 8 fases de Tokovsky | preparar = II–III, construir = IVb, resistir = Va, concentrar fuego = Vb, contraatacar = VIII | — |

## 14. Contradicciones detectadas y resolución

| # | Contradicción | Resolución (a favor del canon del juego) |
|---|---|---|
| 1 | El doc RTS dice **1888–1922**; el menú dice «CRÓNICAS DE EISENMARK · 1909 – 1922» y los assets se llaman `uniform_hechtgrau_1909`. | La Marca es **1922**. «1909» es el año del Nilo y el nombre técnico del asset (`soldier_eisenmark_inf`, usado también en los niveles 1–16 como soldado genérico). 1888 queda solo como el año de arranque de la **tecnología** del mundo (README §4). El subtítulo del menú es de la **colección de crónicas**, no de la facción. No se renombran assets. |
| 2 | «Marca de Eisenmark» (v19, v20), «Ejército **Imperial** de Eisenmark» (cabecera de v19), «**Alianza** de Eisenmark» (iron-v1-demo y v40, con Volskaya, Argentum y Genovar). | Estado: **Marca de Eisenmark**. «Imperial» es un resto de v19 y no se usa. «Alianza de Eisenmark» queda como la **coalición** (Eisenmark + Argentum + Genovar); Volskaya es **asociada**, no integrante (en su campaña combate sola contra Veyrn). |
| 3 | **Kaiser** | Es la **clase de cepelín**, no un cargo. La Marca no tiene emperador en escena. |
| 4 | Color: «gris verdoso» (cap. X), «gris azulado con ribetes granate» (Tokovsky), «hechtgrau» (assets), «gris azulado oscuro» (doc RTS). | **Hechtgrau azulado**; el gris verdoso del cap. X es la variante de campaña. |
| 5 | Subfusil: «MP38» (README v19) vs «MP 22» (v30, Taikin). | **MP 22**. «MP38» se corrige al tocar ese texto. |
| 6 | Pistolas C10 y Lugy. | Ambas: **C10** (oficiales y escuderos), **Lugy 7,65 mm** (tripulaciones y aviación). |
| 7 | «Panzerwagen» en Tier III y «Panzerwagen E-1» en Tier IV (doc RTS). | Es el **mismo**: E-1. |
| 8 | Tres **Brenner**: Sanitäter Brenner (cap. X), Sargento Brenner (cap. XIV) y el clip `brenner_01`. | Quedan como están (son escenas distintas). El instructor de sanidad de Tokovsky se llama **Sanitätsfeldwebel Halm** para no sumar otro. |
| 9 | Weiss, Ernst, Krause y Müller son aviadores del Kaiser (cap. XII–XIII); el v40 tiene un «Cabo Weiss, ametrallador» de ejemplo. | Weiss es **aviador**. El instructor de MG de Tokovsky es el **Cabo Lindner**. |
| 10 | Dracos aliados (establo, cap. X) y enemigos (cap. XI). | Ambos. Los de Eisenmark son dracos domesticados del **Drachenhorst**; los dragones de guerra con jinete son de Praga. |
| 11 | Capa de Praga: «casco de ala ancha (M/1923)» en una campaña de 1922. | Fuera de este canon; se anota para quien trabaje Praga. |
| 12 | Doctrinas del menú (Suiza, Milanesa, Soviética) vs Stahlwall/Sturmfaust/Eisenbewegung. | Mapeadas (§2). El valor interno no se toca. |
| 13 | La Fuerza Aérea usa «insignia alada» y el proyecto prohíbe águilas. | El ala es **geométrica**, sin ave (§12). |
| 14 | Koller es «Sargento» en español, pero hay rangos alemanes en otras partes. | Los **nombres propios** conservan el rango del juego (Sargento Koller, Cabo Brandt, Hauptmann Reuss, Oberleutnant Adler, Rittmeister Varga). Los nuevos usan rango alemán (Feldwebel Hartwig, Feldwebel Roth, Sanitätsfeldwebel Halm, Cabo Lindner). |
