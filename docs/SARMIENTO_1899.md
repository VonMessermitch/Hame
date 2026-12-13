# Aethrion · Misión especial XXIII · «El Último Bastión de Sarmiento»

**Operación Muralla de San Miguel** · Teatro Austral de Limachiclayo · Península de Valdés · invierno de **1899 E. H.**
Argentum (defensor) contra Zheng-Hua (Operación **Dragón del Mar Oriental**). Lema de Argentum: *«Honor, Fe y Victoria»* · *«Por Dios, por la Patria y por Aethrion»*.
*«Aquí, en el fin del mundo, se decide el destino de Aethrion.»*

Nivel del motor: **23** · modo del unificado: `sarmiento` (`sarmiento.html?m=23`) · build suelto: `python3 sm/tools/build_sm.py` → `Aethrion_Sarmiento_1899.html`.
Fuente de datos y contrato entre módulos: `sm/src/sm_datos.js` (plano, fases, diálogos, documentos y API).

---

## 1. Qué es en el canon
La batalla que los Estados Mayores de 1922 estudian como **el nacimiento de la guerra de fortalezas contra dragones**. Es anterior a la Guerra Continental. Argentum (Alianza de Eisenmark en 1922) y Zheng-Hua (Coalición de Praga en 1922) ya chocan en 1899: este choque es uno de los orígenes de los dos bloques.

- **Causa.** En 1897 Zheng-Hua financia expediciones hidrográficas en Limachiclayo. Bajo la cordillera de Valdés encuentran galerías anteriores al Imperio, de las **Cuatro Coronas**: restos militares, inscripciones, aleaciones desconocidas y un depósito de **Aether cristalizado** («Eether» en los partes argentinos de la época).
- **Enlace con el lore (§16 de `LORE_FUSION_RTS.md`).** Las galerías son de los **Santuarios** (tercera Corona: humanos + dragones con pacto). El cristal es un **diapasón**: entra en resonancia con la voz de los dragones. Por eso los dragones del pacto de Zheng-Hua lo buscan, los salvajes bajan atraídos por él y el cañón San Martín «encuentra» dragones en la niebla. Es pariente del Corazón de Orun (resonancia), no la misma máquina.
- **Bien y mal en los dragones** (decisión del creador): los **Dragones Celestiales** de Zheng-Hua son dragones con pacto, aliados de sus jinetes; los **salvajes** atacan a ambos bandos. Ninguno es un monstruo «gratis»: el pacto tiene precio.
- **Desenlace canónico.** El bastión resiste; Zheng-Hua no toma las galerías. El costo es enorme. El capitán **Ernst Keller** informa a Kronstadt: de ese informe nace la doctrina de fortalezas antidracónicas de la Marca.

## 2. Fusión de nombres (los del creador se quedan, anclados en el canon)
| Nombre del creador | Cómo vive en el mundo |
|---|---|
| **General Sarmiento**, Gran Muralla de Sarmiento | General Ildefonso Sarmiento, gobernador militar del distrito. Da nombre a la muralla, al distrito y al Búnker «Sarmiento». |
| **Península / Cordillera / Puerto de Valdés**, Paso de Valdés | Del linaje Valdés, fundadores del puerto. La **Hermana Isabel de Valdés** (Orden de la Cruz) es de esa casa. |
| **Zeng-Hua** | Es **Zheng-Hua** del canon; «Zeng-Hua» es la grafía de los partes argentinos de 1899. |
| **Eether** | Aether; grafía antigua de los ingenieros argentinos. |
| **San Martín** (cañón), **San Miguel**, **Santa Bárbara**, **Santiago**, **San Jorge**, **San Gabriel**, **San Rafael**, **La Inmaculada** (torres) | **Santoral Austral** de la Iglesia de San Aurelio (rama apostólica-federal de la Fe del Hacedor). Son santos locales de Argentum, cada uno bajo el patronazgo de uno de los ocho santos universales del canon (Veren, Alda, Corvus, Ilse, Bran, Nerea, Ogmar, Vesna). San Jorge es el matadragones del Sur; San Martín, el herrero mártir que forjó la primera reja contra el fuego. La Inmaculada es la advocación austral de la Madre de Crist `[propuesta]`. |
| **Orden de la Cruz**, santeros | Orden y capellanes de la rama apostólica-federal; la cruz es símbolo de Crist. |
| **Capitán Ernst Keller** (Eisenmark) | Observador militar de la Marca. No es el sargento Keller de Koruna IV. |
| **Sargento Mikhail Volkov** (Zeng-Hua) | Volskayano a sueldo de Zheng-Hua: mini jefe del asalto. Explica las referencias volskayanas. |
| **Teniente Santiago Ríos** | Protagonista (Cuerpo Alpino de San Miguel). |
| **Búnker «Maginot»**, Túnez, Jin-Roh, Future War 198X, Company of Heroes, Call of Duty, Dragon Age | Guía de diseño **fuera del mundo**. Dentro del mundo: «obra de cinturón», «búnker de cinturón». |
| **Ametralladora Type 92** | «Tipo 92» de los arsenales de Zheng-Hua (designación propia). |
| **Veridio, Acero Blanco, Mithril** | Metales de forja antigua; el mithril es «de Orun» (el canon ya usa raíces élficas). |

## 3. Escenario
Oeste: cordillera fría con glaciares y el Paso de Valdés. Este: costa atlántica, acantilados, Puerto Valdés y la bahía del desembarco. Norte: estepa, salinas. Sur: península rocosa con farallones. Centro: la cuenca del bastión. Clima: bajo cero, nevadas, viento que tumba hombres, niebla costera, hielo en trincheras. Vegetación: pasto duro, espinillo, roca negra (flora: `recursos/flora`, especies `abeto_nevado`, `pino_silvestre`, `brezo`, `cardo`, `hierba`, `retama`).

## 4. La fortaleza
Ciudad militar enterrada. Tres cinturones: **I · La Gran Muralla** (piedra, hormigón y acero, alambradas, fosos, obstáculos, torres), **II · Los Fuertes de Acero** (búnkeres independientes conectados por túneles, casamatas, torretas giratorias), **III · El Reino Subterráneo** (generador de Aether, polvorines, mando, ferrocarril subterráneo, galerías antiguas). Siete torres blindadas:

| Torre | Función | Punto (`SM.MAPA.pts`) |
|---|---|---|
| San Miguel | Ametralladoras pesadas | `torre_miguel` |
| Santa Bárbara | Artillería de campaña | `torre_barbara` |
| Santiago | Observación y dirección de tiro | `torre_santiago` |
| San Jorge | Defensa contra dragones | `torre_jorge` |
| San Gabriel | Comunicaciones y señales | `torre_gabriel` |
| San Rafael | Acceso ferroviario | `torre_rafael` |
| La Inmaculada | Reserva y puesto de mando | `mando_inmaculada` |

Arma estratégica: **C.A.D. 380/95 «San Martín»** (cañón antiaéreo-dracónico de 380 mm en cúpula blindada sobre la montaña; cámara de condensación de Aether; munición perforante, de fragmentación y de resonancia). Resplandor azul blanquecino con filamentos eléctricos. No mata cualquier dragón de un tiro: rompe alas, escamas y órganos de vuelo. Necesita el **cristal original** de las galerías.

Kit reutilizable: `recursos/fortificaciones/fort_kit.js` (`window.FORTKIT`). Referencias: `recursos/referencias/sarmiento/04_bastion_vista.png`, `05_kit_fortificacion.png`, `00_lamina_general_sarmiento.png`.

## 5. Ejércitos
**Argentum** (verde estepa `#3f524a`, vivo azul celeste, azul estuario `#27384d`, plata; sol de ocho puntas y bandera celeste y blanca con sol): Regimiento 9.º de Línea · Cuerpo Alpino de San Miguel · Caballería «Santo Jorge» (catafractos con caballos blindados) · Exploradores Australes · Zapadores · Artillería de la Fe · Sección Antidracónica «Escama de Hierro» · Santeros y Orden de la Cruz.
**Zheng-Hua** (marrón con vivos granate, pantalón azul grisáceo, estrella roja; estandarte rojo con dragón dorado): 7.º Ejército de la Gran Muralla · 32.º Regimiento de Infantería · Infantería de Marina del Mar Oriental · Infantería de élite (Qipao) · Cazadragones «Escama Roja» · 1.ª División de Dragones Celestiales (Jinetes del Dragón) · Guardia del Emperador · Monjes Guerreros · Estado Mayor (Almirante Gao Renshu).
**Observadores y mercenarios:** misión militar de Eisenmark (Keller); voluntarios volskayanos (Volkov).
**Armas Sagradas de Aether:** sables (Argentum), katanas (Zheng-Hua) y aserradas de zapador con filo de Aether: desvían disparos y hacen más daño.

### 5.1 Referencias del creador → facción (`recursos/referencias/sarmiento/`)
| Archivo | Facción · tropa |
|---|---|
| 01 | Argentum · Cuerpo Alpino de San Miguel (casco de acero, cruzado de correas, cuello con «7») |
| 02 | Argentum · oficial (gorra de plato, cartucheras dobles, botas de montar) |
| 03 | Argentum · Sección Antidracónica (peto de escamas, cofia de malla, máscara de gas, granada de mango) |
| 06 | Argentum · Artillería de la Fe, uniforme de gala (azul noche, vivos rojos, cordones de plata) |
| 07 | Argentum · herencia de los granaderos (chacó, verde y blanco): uniforme de ceremonia |
| 08 | Argentum · Exploradores Australes (salacot, guerrera gris, polainas) |
| 10 | Argentum · equipo de marcha 1899 del 9.º de Línea (casco de punta con funda, mochila de piel, pala, cantimplora) |
| 11 | Argentum · roles de apoyo: ametrallador ligero y lanzallamas de los zapadores (galerías) |
| 17 | Argentum · hombreras por arma (colores y números de regimiento) |
| 18 | Argentum · Caballería «Santo Jorge», gala (dolmán negro con alamares de plata, gorro rojo) |
| 09 | Zheng-Hua · Infantería de Marina del Mar Oriental (cuello marinero, casco con ancla, chaleco de cargadores) |
| 12 | Zheng-Hua · Cazadragones «Escama Roja» (camuflaje, peto de placas, máscara, brazaletes rojos) |
| 13 | Zheng-Hua · oficial (gorra con estrella, vivos granate) |
| 14 | Zheng-Hua · soldado del 7.º Ejército (casco, mochila, polainas azul gris) |
| 15 | Volskaya · oficial con capote de solapas rojas (Volkov y los voluntarios) |
| 16 | Volskaya · tanquista con capote negro (biblioteca, para misiones futuras) |
| 04, 05, 00 | La fortaleza, el kit de fortificación y la lámina general |

## 6. Misión: seis fases (`SM.FASES`)
1. **La Gran Muralla** (amanecer, niebla). Resistir el asalto: botes en la playa de Puerto Valdés y columnas por la estepa. Ametralladora de la torre San Miguel.
2. **Escamas sobre la bahía** (viento). Dragones Celestiales con jinetes. Llegar a San Jorge y tomar la batería antidracónica.
3. **Los Fuertes de Acero** (nevada). La muralla cae. Repliegue por túneles; contraataque para recuperar el fuerte norte. Mini jefe: Volkov.
4. **El Reino Subterráneo** (interior). Escoltar a la teniente Quiroga a la cámara del cristal. Inscripción de los Santuarios. Monjes Guerreros y Cazadragones infiltrados.
5. **El cañón San Martín** (ocaso, tormenta). Montar el núcleo, subir a la cúpula y derribar al **Gran Dragón** del almirante (y su escolta).
6. **El último corredor** (noche, ventisca). Sostener el corredor ferroviario de San Rafael hasta el tren de heridos y la carga de los catafractos de «Santo Jorge». Paso de Valdés.

Objetivos de la lámina: resistir en la Gran Muralla · proteger el Cañón de San Martín · mantener el control del Paso de Valdés · evacuar si la línea cae.

## 7. Recursos que deja para el futuro
- `recursos/fortificaciones/fort_kit.js` + galería: torres, cúpulas, muros con alambre, portal, cadenas, búnker, trinchera, cañón doble.
- `recursos/uniformes/uniformes_aethrion.js` + galería: catálogo de uniformes por facción (Argentum, Zheng-Hua, Volskaya, Eisenmark 1899) aplicable a `mkSoldier`.
- `sm/src/sm_dragones.js`: dragones del pacto, salvajes y Gran Dragón (reutilizables).
