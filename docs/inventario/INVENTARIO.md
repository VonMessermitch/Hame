# Inventario maestro de recursos

214 entradas. Pedí por código (por ejemplo: «usá P04, A01 y B09»). Se regenera con `python3 docs/inventario/generar.py`.

Estados: **Listo** (propio o de uso libre) · **Dar crédito** (CC-BY, hay que mostrar al autor; ver `docs/CREDITOS_MODELOS.md`) · **Licencia por aclarar** (sin licencia registrada en el repo o con condiciones; no publicar ni vender sin revisarla) · **No comercial**.

## P · Personajes

Los procedurales se generan por código (sin archivo) y comparten el mismo esqueleto, así que aceptan todas las animaciones de la sección N.

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| P01 | Soldado Keller (Praga) | Abrigo largo · 16.506 tri · 44 huesos | `Hame/assets/models/soldiers/praga_keller.glb` | Listo |
| P02 | Soldado Kryger (Praga) | Correaje y polainas · 16.674 tri · 44 huesos | `Hame/assets/models/soldiers/praga_kryger.glb` | Listo |
| P03 | Soldado Vetr (Praga) | Uniforme gris · 15.970 tri · 44 huesos | `Hame/assets/models/soldiers/praga_vetr.glb` | Listo |
| P04 | Drunvak de galería | Orco acorazado · 15.760 tri · 44 huesos | `Hame/assets/models/soldiers/drunvak.glb` | Listo |
| P05 | 32 soldados FPSC | Un solo archivo con 32 cuerpos; el juego les pone piel y huesos al cargar | `Hame/assets/models/soldiers/soldados_fpsc.glb` | Dar crédito |
| P06 | Soldado procedural v2 | Una malla con piel, uniforme y casco por facción | `Hame/recursos/personajes/soldado_proc.js · SOLDPROC` | Listo |
| P07 | Tropas de Eisenmark | 27 roles (línea, granadero, asalto, zapador, médico, MG, tirador, radio…) y 9 instructores | `LAB50.spawn('tropa:sturm')` | Listo |
| P08 | Tropas por facción | Imperio, Volskaya y Veyrn: fusilero, MG, oficial, médico, zapador | `LAB50.spawn('fac:veyrn:rifle')` | Listo |
| P09 | Uniformes de Aethrion | Argentum, Zheng-Hua, Volskaya y Eisenmark 1899, con personajes con nombre | `Hame/recursos/uniformes/uniformes_aethrion.js · UNIFORMES` | Listo |
| P10 | Uniformes de Praga | 8 uniformes de 1922 con tres niveles de detalle | `Hame/kd/src/kd_uniforme.js · PRAGA_UNIFORME` | Listo |
| P11 | Soldado futurista | 49 huesos · quieto, caminar, correr | `three.js-mix-aethrion/examples/models/gltf/Soldier.glb` | Licencia por aclarar |
| P12 | Maniquí Xbot | 67 huesos · 7 animaciones | `three.js-mix-aethrion/examples/models/gltf/Xbot.glb` | Licencia por aclarar |
| P13 | Michelle | 65 huesos · baile samba | `three.js-mix-aethrion/examples/models/gltf/Michelle.glb` | Licencia por aclarar |
| P14 | Civil con traje | 67 huesos, sin animación | `three.js-mix-aethrion/examples/models/gltf/readyplayer.me.glb` | Licencia por aclarar |
| P15 | Robot expresivo | 3.237 tri · 14 animaciones (correr, saltar, golpe, muerte…) | `three.js-mix-aethrion/examples/models/gltf/RobotExpressive/RobotExpressive.glb` | Listo |
| P16 | Yuka (chica de rojo) | 53 huesos · quieta, caminar, girar, recolectar | `yuka-aethrion-/examples/goal/model/yuka.glb` | Licencia por aclarar |
| P17 | Soldado de Yuka | 49 huesos · quieto | `yuka-aethrion-/examples/fuzzy/model/soldier.glb` | Licencia por aclarar |
| P18 | Zombi | 74 huesos · quieto | `yuka-aethrion-/examples/fuzzy/model/zombie.glb` | Licencia por aclarar |
| P19 | Mecha | 8.850 tri, sin huesos | `yuka-aethrion-/examples/math/boundingVolumes/model/robot.glb` | Licencia por aclarar |
| P20 | Arquero y guerrero | Modelos FBX | `three.js-mix-aethrion/examples/models/fbx/archer · warrior` | Licencia por aclarar |

## C · Criaturas y bestias

Todas por código, con animación incluida.

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| C01 | Caballos | 4 pelajes · paso, trote, medio galope, galope · se montan | `LAB50.spawn('caballo:bay')` | Listo |
| C02 | Jinetes | Reiter, dragón, explorador y pesado con lanza | `LAB50.spawn('jinete:schwer')` | Listo |
| C03 | Dragones | Alas de tres tramos, jinete opcional, pasadas de ataque anunciadas | `Hame/sm/src/sm_dragones.js · SM.DR` | Listo |
| C04 | Dracos | Vuelo y zonas de impacto | `Hame/src/v23.js · mkDraco10` | Listo |
| C05 | Grifos acorazados | Con caballero: explorador, línea, pesado, lancero, capitán | `Hame/src/v38_air.js · AIR38` | Listo |
| C06 | Criaturas de Orun | Vigía de piedra, Durmiente, Desollado, Drakhar (14 segmentos), Mariscal de 3,2 m | `Hame/kd/src/kd_bestias.js · ORUN_BESTIAS` | Listo |
| C07 | Orcos y trasgos | Marcha procedural propia | `Hame/v50/src/orcos_loco_v50.js` | Listo |
| C08 | T-Rex y raptor | Del capítulo VII | `mkRex · mkRaptor (motor v16)` | Listo |
| C09 | Mecha y ángel | Enemigos especiales de la campaña del Nilo | `mkMecha · mkAngel (motor v16)` | Listo |
| C10 | Engendros de la Fractura | Enemigos del modo Black Auferstehung | `Hame/bs/src/bs_aufer.js` | Listo |
| C11 | Perro y lobo | Perro de guardia (nivel 13) y lobo (nivel 15) | `Hame/src/ · mkDog13 · mkWolf15` | Listo |
| C12 | Caballo low-poly | 984 tri · galope | `three.js-mix-aethrion/examples/models/gltf/Horse.glb` | Licencia por aclarar |
| C13 | Loro | 626 tri · vuelo | `three.js-mix-aethrion/examples/models/gltf/Parrot.glb` | Licencia por aclarar |
| C14 | Flamenco | 542 tri · vuelo | `three.js-mix-aethrion/examples/models/gltf/Flamingo.glb` | Licencia por aclarar |
| C15 | Cigüeña | 542 tri · vuelo | `three.js-mix-aethrion/examples/models/gltf/Stork.glb` | Licencia por aclarar |

## A · Armas

Las de Veyrn y Eisenmark tienen piezas móviles, recarga animada y versión liviana para enemigos. Las de la carpeta gai no están a escala real: hay que ajustarlas al usarlas.

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| A01 | Fusil V98 | 2.816 tri · 1,31 m · liviana 2.233 | `Hame/assets/models/weapons/veyrn_v98.glb` | Dar crédito |
| A02 | Subfusil Sturm V22K | 5.905 tri · 0,95 m · liviana 4.844 | `Hame/assets/models/weapons/veyrn_sturm_v22k.glb` | Dar crédito |
| A03 | Ametralladora V-MG 19 | 4.496 tri · 1,21 m · liviana 3.479 | `Hame/assets/models/weapons/veyrn_vmg19.glb` | Dar crédito |
| A04 | Pistola C10/22 | 5.947 tri · 0,31 m · liviana 2.377 | `Hame/assets/models/weapons/eisenmark_c10_22.glb` | Dar crédito |
| A05 | Fusil antitanque AT-18 | 2.474 tri · 1,69 m | `Hame/assets/models/weapons/t_gewehr.glb` | Dar crédito |
| A06 | Sable de caballería | Con vaina y correas · 11.588 tri | `Hame/assets/models/weapons/sable_caballeria.glb` | Dar crédito |
| A07 | Bayoneta de cuchillo | 1.778 tri · 0,40 m | `Hame/assets/models/weapons/bayoneta_cuchillo.glb` | Licencia por aclarar |
| A08 | Revólver Nagant M1895 | 3.806 tri · 26 huesos | `Hame/assets_graphics/weapons/nagant_m1895_lowpoly.glb` | Licencia por aclarar |
| A09 | Fusil Mannlicher M95 | 15.163 tri · 17 MB: conviene aligerarlo | `Hame/assets/models/gai/mannlicher_m95_infanterie_repetier-gewehr_m.95.glb` | Dar crédito |
| A10 | Fusil Berthier | 36.980 tri: conviene aligerarlo | `Hame/assets/models/gai/free_french_berthier_rifle_ww1-ww2_weapon.glb` | Dar crédito |
| A11 | Pistola Luger P08 | 3.733 tri | `Hame/assets/models/gai/p08_luger_stsndard.glb` | Dar crédito |
| A12 | Pistola Steyr M1912 | 4.822 tri | `Hame/assets/models/gai/steyr_hahn_m1912_m12_hand_gun.glb` | Dar crédito |
| A13 | Pistola Nambu tipo 14 | 3.008 tri | `Hame/assets/models/gai/type_14_nambu_pistol.glb` | Licencia por aclarar |
| A14 | Subfusil Sten Mk5 | 14.980 tri | `Hame/assets/models/gai/sten_mk5.glb` | Dar crédito |
| A15 | Subfusil Suomi KP-31 | 19.084 tri | `Hame/assets/models/gai/suomi_kp-31.glb` | Dar crédito |
| A16 | Ametralladora Nambu 99 | 8.629 tri | `Hame/assets/models/gai/nambu_type_99_machine_gun.glb` | Dar crédito |
| A17 | Granada de palo | 3.688 tri | `Hame/assets/models/gai/stielhandgranate_-_german_grenade.glb` | Dar crédito |
| A18 | Brazos de primera persona | 7.240 tri · 19 huesos · mangas por facción | `Hame/assets/models/weapons/brazos_fp.glb` | Dar crédito |
| A19 | MG 08 Maxim | Pedestal, escudo, cinta, calor, casquillos y dotación | `Hame/v50/src/mg08_v50.js` | Listo |
| A20 | Armas de Aethrion por código | Fusil arg. y zh., carabina, ametralladora, lanzallamas, katana, sierra, lanza, bastón | `Hame/recursos/uniformes · UNIFORMES.arma()` | Listo |
| A21 | Escopeta, hacha, espada, ballesta, escudo | Armas del motor original | `mkShotgun · mkAxe · mkSword · mkXbow · mkShield` | Listo |
| A22 | Panzerfaust | Con animación de disparo | `Hame/src/v20.js` | Listo |
| A23 | Fusil de asalto futurista | 2.369 tri · 1 animación | `yuka-aethrion-/examples/fuzzy/model/assaultRifle.glb` | Licencia por aclarar |
| A24 | Escopeta futurista | 3.438 tri | `yuka-aethrion-/examples/playground/hideAndSeek/model/shotgun.glb` | Licencia por aclarar |
| A25 | Pistola futurista | 1.900 tri | `yuka-aethrion-/examples/playground/shooter/model/gun.glb` | Licencia por aclarar |

## E · Equipo y cascos

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| E01 | Equipo de Praga | 8 piezas: mochila y correajes | `Hame/assets/models/soldiers/praga_equipo.glb` | Listo |
| E02 | Equipo del drunvak | 9 piezas: escudo, casco y armas | `Hame/assets/models/soldiers/drunvak_equipo.glb` | Listo |
| E03 | Cascos Brodie, Adrian y Stahlhelm | 4.490 tri · se pintan por facción | `Hame/assets/models/helmets/great_war_helmets.glb` | Dar crédito |
| E04 | Portacareta antigás | 7.874 tri · liviana 1.374 | `Hame/assets/models/weapons/canister_gas.glb` | Dar crédito |
| E05 | Casco praguense vz.20 | 5 variantes: liso, oficial, abollado, herrumbre, funda | `Hame/kd/src/kd_casco.js · PRAGA_CASCO` | Listo |
| E06 | Mochilas, correaje y peso | El peso cambia el paso y la velocidad | `Hame/v50/src/gear_v50.js · GEAR50` | Listo |
| E07 | Diana de tiro | 604 tri | `yuka-aethrion-/examples/playground/shooter/model/target.glb` | Licencia por aclarar |

## V · Vehículos y artillería

Con recorrido, torretas que apuntan, daño por zonas y restos que quedan como cobertura.

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| V01 | Cañón Flak 88 | 14.724 tri · giro y elevación | `Hame/assets/models/artillery/flak88_rig.glb` | Dar crédito |
| V02 | Blindados E-1 a E-4 | De ruedas, ligero, medio y de asedio · se manejan | `LAB50.spawn('blindado:E3')` | Listo |
| V03 | Vehículos de Volskaya | Autoblindado Grom, carro Sokol, camión, tren, cañón de campaña, antitanque, mortero | `Hame/src/v32_veh.js · VEH32` | Listo |
| V04 | Vehículos de Veyrn | Autoblindado 6×4, carro medio Vrak, camión, destructor, transporte, monitor | `Hame/src/v32_veh.js · VEH32` | Listo |
| V05 | Artillería mecanizada FRUST | Obús, tractor, autopropulsado, camión de munición | `Hame/src/v38_lib.js` | Listo |
| V06 | Flakpanzer A7V | Tanque antiaéreo de 1918 | `Hame/recursos/vehiculos/flakpanzer_a7v.js` | Listo |
| V07 | Flak 88 móvil | El Flak 88 sobre orugas | `Hame/recursos/vehiculos/flak88_movil.js` | Listo |
| V08 | Zepelín | Góndola, cabina y torreta ventral jugable | `Hame/src/v23.js · mkZep12` | Listo |
| V09 | Aviones | Biplanos y cazas V-19 A, B y D (bombardeo en picado) | `Hame/src/v38_air.js · mkV19 · mkPlane12` | Listo |
| V10 | Barcos | Torpedera, destructor, acorazado Tianlong, lancha de desembarco, hidroavión | `Hame/src/v28_ships.js` | Listo |
| V11 | Trenes | Locomotora 2-6-0, ténder, vagones y cisterna | `Hame/src · mkTrain22 · VEH32.trains` | Listo |
| V12 | Máquinas de asedio | Torre de asedio, ariete, obús con dotación | `Hame/src · mkSiegeTower · mkRam9 · mkObus22` | Listo |
| V13 | Baterías de costa | Cañones de 75 mm con adelanto de tiro | `Hame/sm/src/sm_canon.js · SM.CN` | Listo |

## B · Edificios, paredes y piezas de mapa

El catálogo PIEZAS50 trae 112 piezas y 247 variantes, con colisión. Las casas con interior tienen puertas que funcionan.

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| B01 | Murallas | 6 piezas, 17 variantes: tramo, portón, torre, esquina, adarve con escalera | `PIEZAS50.byId.muralla_tramo` | Listo |
| B02 | Casas y edificios | 25 piezas, 63 variantes: aldea, dos plantas, granja, iglesia, mezquita, catedral, palacio, ruinas | `PIEZAS50.byId.casa_aldea` | Listo |
| B03 | Fortificación | 17 piezas, 37 variantes: casamata, refugio, nido, alambrada, torre de vigía, faro | `PIEZAS50.byId.casamata_hormigon` | Listo |
| B04 | Trincheras y sacos | 3 piezas, 11 variantes | `PIEZAS50.byId.trinchera_zigzag` | Listo |
| B05 | Tiendas y carpas | 4 piezas, 13 variantes | `PIEZAS50.byId.tienda_campana` | Listo |
| B06 | Utilería | 29 piezas, 48 variantes: cajas, barriles, faroles, vías, puente, grúa, pozo, fogata | `PIEZAS50.byId.pila_cajas` | Listo |
| B07 | Restos y vagones | 9 piezas, 13 variantes: coches destruidos, tranvía volcado, locomotora | `PIEZAS50.byId.tranvia_volcado` | Listo |
| B08 | Terreno | 8 piezas, 22 variantes: caminos, cráteres, lomas, rocas, dunas | `PIEZAS50.byId.campo_crateres` | Listo |
| B09 | Kit de fortificación | 21 piezas a medida: torre, cúpula giratoria, gran torre de 380 mm, túnel, foso | `Hame/recursos/fortificaciones/fort_kit.js · FORTKIT` | Listo |
| B10 | Kit urbano de Taikin | Casas, bloques, fábrica, contenedores, farolas, torre de vigía | `Hame/recursos/taikin/taikin_kit.js · TAIKINKIT` | Listo |
| B11 | Arquitectura de Orun | Ruinas ciclópeas: columnas, arcos, viaducto, cúpulas, estatuas, braseros | `Hame/kd/src/kd_orun_arq.js · ORUN_ARQ` | Listo |
| B12 | Puertas | Acero, madera y vidrio, con bisagra, sonido y uso por la IA | `Hame/vGAI/src/doors_vgai.js` | Listo |
| B13 | Vía férrea | 3.402 tri | `Hame/assets/models/gai/gleisabschnitt__wwii_railway.glb` | Dar crédito |
| B14 | Mazmorra Warkarma | 72.137 tri · 798 mallas: hay que fusionarla | `three.js-mix-aethrion/examples/models/gltf/dungeon_warkarma.glb` | Licencia por aclarar |
| B15 | Pasillo de nave espacial | 53.400 tri | `three.js-mix-aethrion/examples/models/gltf/space_ship_hallway.glb` | Licencia por aclarar |
| B16 | Casa japonesa | 15.949 tri · con malla de navegación | `yuka-aethrion-/examples/navigation/firstperson/model/house.glb` | Licencia por aclarar |
| B17 | Nivel industrial | 34.021 tri · 18 mallas | `yuka-aethrion-/examples/navigation/navmeshPerformance/model/level.glb` | Licencia por aclarar |
| B18 | Mundo de colisión | Nivel de prueba con cajas y rampas | `three.js-mix-aethrion/examples/models/gltf/collision-world.glb` | Licencia por aclarar |
| B19 | Pequeña Tokio | 141.802 tri · animada: pesada para celular | `three.js-mix-aethrion/examples/models/gltf/LittlestTokyo.glb` | Dar crédito |
| B20 | Habitación Kira | 51.601 tri | `three.js-mix-aethrion/examples/models/gltf/kira.glb` | Licencia por aclarar |
| B21 | Baño | 32.158 tri · animado | `three.js-mix-aethrion/examples/models/gltf/bath_day.glb` | Licencia por aclarar |
| B22 | Casa del bosque | 10.956 tri | `three.js-mix-aethrion/examples/models/gltf/AVIFTest/forest_house.glb` | Licencia por aclarar |

## F · Vegetación

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| F01 | Flora de Aethrion | 21 especies: tilo, sauce, pino, fresno, abedul, roble, alerce, ciprés, brezo, junco, helecho… | `Hame/recursos/flora/flora_aethrion.js · FLORA` | Listo |
| F02 | Vegetación de PIEZAS50 | 8 piezas, 20 variantes: abeto nevado, abedul, palmera, árbol muerto, matorral | `PIEZAS50.byId.abeto_nevado` | Listo |
| F03 | Flor | 80 tri | `three.js-mix-aethrion/examples/models/gltf/Flower/Flower.glb` | Listo |

## M · Mapas y misiones

Mapas ya construidos y jugables. Se pueden cargar sin su misión y usarlos para otro modo; el 17, el 18 y el XXI ya se usan así.

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| M01 | Nilo / Tembara (1 a 8) | Portal, trinchera, túneles, puerto, casa, encrucijada, selva y fuerte | `campana.html?m=1 … 8` | Listo |
| M02 | Tres Coronas (9) y Alejandría (10) | Cerco de una fortaleza; costa, minas y refinería | `campana.html?m=9 · 10` | Listo |
| M03 | Campamento Tokovsky (11) | Tutorial y laboratorio donde probar todo | `campana.html?m=11` | Listo |
| M04 | Cielo de Acero (12) | Base aérea, zepelín y ciudad desde el aire | `campana.html?m=12` | Listo |
| M05 | Bosque y granjas de Praga (13) | Sigilo tras las líneas | `campana.html?m=13` | Listo |
| M06 | Ciudad bombardeada (14) | Calles, catedral y palacio, con tanque | `campana.html?m=14` | Listo |
| M07 | Fiordo Kaltfjord (15) | Hielo, puerto y barcos | `campana.html?m=15` | Listo |
| M08 | Taikin de noche (16) | Salto en paracaídas y ciudad industrial | `campana.html?m=16` | Listo |
| M09 | Golfo de Karsk (17 y 19) | Costa, barranco, línea de trincheras, estación, puerto y puente | `campana.html?m=17 · 19` | Listo |
| M10 | Varnholt nevado (18 y 20) | Bosque, muro, pueblo amurallado y ciudadela | `campana.html?m=18 · 20` | Listo |
| M11 | Puerto de Varesk (21 y 21/1) | Ciudad sitiada, con civiles y edificios donde entrar | `xxi.html?m=21` | Listo |
| M12 | Koruna IV (22) | 9 sectores bajo la montaña, con ruinas de Orun | `koruna.html?m=22` | Listo |
| M13 | Muralla de Sarmiento (23) | Asedio invernal con dragones y desembarco | `sarmiento.html?m=23` | Listo |

## J · Modos y mecánicas

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| J01 | Conquista estilo Battlefield | Banderas, clases, vehículos, despliegue con mapa | `Hame/v50/src/conquista_v50.js · CQ50` | Listo |
| J02 | Battle royale Black Sky | Salto desde zepelín, hasta 30 bots, botín, cerco en 6 fases, extracción | `Hame/bs/src/` | Listo |
| J03 | Black Auferstehung | Resurgimiento con engendros y dracos | `Hame/bs/src/bs_aufer.js` | Listo |
| J04 | Movimiento y posturas | Correr, saltar, agacharse, cuerpo a tierra, cobertura pegada | `Hame/v50/src/loco2_v50.js · LOCO2` | Listo |
| J05 | Armas en primera persona | Cerrojo, recarga, retroceso, mira, casquillos | `Hame/src/armas/nucleo_armas.js` | Listo |
| J06 | Cuerpo a cuerpo | Bayoneta, sable y golpes | `Hame/v50/src/anim_v50.js · BAY50` | Listo |
| J07 | Construcción con pala | Trincheras, sacos y nidos con vista previa | `Hame/v50/src/eis_herr_v50.js` | Listo |
| J08 | Montar y manejar | Caballos, blindados, torretas y MG | `LAB50.demo('montar:caballo')` | Listo |
| J09 | Escuadra y órdenes | Mantener, cubrir, asaltar, seguir | `Hame/src/v33_ally.js` | Listo |
| J10 | Heridos y camilla | Arrastrar, curar, rescatar | `LAB50.spawn('herido:camilla')` | Listo |
| J11 | Botín de cadáveres | Panel táctil para tomar objetos | `Hame/src/armas/saqueo.js · SAQUEO` | Listo |
| J12 | Sigilo y ruido | Patrullas; criaturas que oyen vibraciones | `Hame/src/v25.js · kd/src/kd_criaturas.js` | Listo |
| J13 | Eventos y objetivos secundarios | Con consecuencias y memoria | `Hame/c211/src/c211_fase2.js` | Listo |
| J14 | Editor de mapas | Coloca piezas sobre un campo vacío o sobre los mapas 17 y 18 | `Hame/v50/src/editor_v50.js` | Listo |
| J15 | Controles Android, HUD y brújula | Doble pulgar, joystick flotante, minimapa | `Hame/src/v37_hud.js` | Listo |
| J16 | Menú, guardado y carga | Lanzador por modos, puntos de control y APK | `Hame/unificado/` | Listo |

## I · Inteligencia artificial

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| I01 | IA de combate AI33 | Vista, oído, memoria, coberturas y escuadras | `Hame/src/v33_ai.js` | Listo |
| I02 | Cerebro BRAIN50 | Miedo, moral, dudas, rendición | `Hame/v50/src/brain_v50.js` | Listo |
| I03 | Motor cognitivo Aethrion | Genética, emociones, personalidad, cultura, planificación (para civiles) | `Hame/iron-v1-demo/ai/` | Listo |
| I04 | Doctrina por facción | Mando y escuadras de Volskaya | `Hame/recursos/doctrina/` | Listo |
| I05 | IA de murallas | Usa escaleras, adarves y parapetos | `Hame/recursos/ia/muralla_ia.js` | Listo |
| I06 | Biblioteca Yuka | Navegación, 14 conductas de movimiento, objetivos, lógica difusa | `yuka-aethrion-/src` | Listo |

## N · Animaciones

Las del juego son por código y sirven para cualquier soldado del motor.

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| N01 | Soldado con fusil | 12 estados: apuntar, cerrojo, recarga, caminar, trotar, agachado, arrastre… | `Hame/recursos/personajes/anim_soldado.js · ANIMSOLD` | Listo |
| N02 | Acciones de campamento | 42 acciones: cavar, fumar, saludar, radio, camilla, lanzar, prismáticos… | `LAB50.spawn('anim:dig')` | Listo |
| N03 | Locomoción sin deslizamiento | Pies anclados al suelo | `Hame/v50/src/anim_v50.js · LOCO50` | Listo |
| N04 | Corrector de esqueletos MRAE | Detecta y corrige articulaciones | `Hame/recursos/mrae/mrae_runtime.js` | Listo |
| N05 | Adaptador de modelos externos | Conecta GLB de Mixamo, Rigify o Tripo al esqueleto | `Hame/kd/src/kd_modelos.js · PRAGA_MODELOS` | Listo |
| N06 | Movimientos prestados | Correr, caminar, sigilo y otros de Xbot, Soldier y Robot; se pueden pasar a otro esqueleto | `three.js-mix-aethrion/examples/models/gltf/Xbot.glb` | Licencia por aclarar |

## X · Físicas y efectos

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| X01 | Colisión del juego | Cajas, escalones, suelos pisables y puertas; liviana para celular | `obstB · floor (motor)` | Listo |
| X02 | Balas que respetan muros | Para jugador y enemigos | `Hame/recursos/ia/balas_muros.js` | Listo |
| X03 | Ragdoll | Caída de cuerpos con contacto en el suelo | `Hame/v40/src/fisica_v42.js` | Listo |
| X04 | Choque entre soldados | El jugador ya no los atraviesa | `Hame/v50/src/choque_npc_v50.js` | Listo |
| X05 | Paracaídas | Viento y péndulo | `Hame/vGAI/src/paratroopers_vgai.js` | Listo |
| X06 | Rapier, Jolt y Ammo | Motores físicos completos con ejemplos: vehículo, cuerda, tela, rotura. No están integrados al juego | `three.js-mix-aethrion/examples/jsm/physics/` | Listo |
| X07 | Océano, cielo, agua, lava, fuego y nubes | Ejemplos de three.js reciente; el juego usa la versión r128, así que hay que adaptarlos | `three.js-mix-aethrion/examples/webgl_shaders_ocean.html · jsm/objects` | Listo |
| X08 | Postproceso | Brillo, desenfoque, contorno, pixel, retro (misma adaptación) | `three.js-mix-aethrion/examples/jsm/postprocessing/` | Listo |

## T · Texturas y cielos

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| T01 | Texturas del juego | 10 recetas por código: hormigón, ladrillo, madera, nieve, lana, camuflaje, acero… | `REGISTRY_VGAI.getTexture(id)` | Listo |
| T02 | Texturas del kit de fortificación | Hormigón, acero, roca, nieve, madera, sacos, alambre, hielo | `FORTKIT.tex` | Listo |
| T03 | Piedra de Orun | Con relieve y brillo | `ORUN_BESTIAS.tex(tipo)` | Listo |
| T04 | Ladrillo y madera | Color, relieve y rugosidad | `three.js-mix-aethrion/examples/textures/brick_*.jpg · hardwood2_*.jpg` | Licencia por aclarar |
| T05 | Hielo | 1K de ambientCG | `three.js-mix-aethrion/examples/textures/ambientcg/` | Listo |
| T06 | Agua, lava, césped y humo | Con mapas de normales y de flujo | `three.js-mix-aethrion/examples/textures/water · lava · terrain · opengameart` | Licencia por aclarar |
| T07 | Cielos HDR | Amanecer, atardecer, noche, cantera, puente | `three.js-mix-aethrion/examples/textures/equirectangular/` | Licencia por aclarar |
| T08 | Cielos en cubo | Vía Láctea, parques, castillo, Pisa | `three.js-mix-aethrion/examples/textures/cube/` | Licencia por aclarar |
| T09 | Partículas | Nieve, chispa, disco | `three.js-mix-aethrion/examples/textures/sprites/` | Licencia por aclarar |
| T10 | Carteles y mapas de Aethrion | Cartel de propaganda, atlas militar y mapa de fantasía | `Hame/recursos/posters · docs/img/mapas` | Listo |

## S · Sonido y voces

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| S01 | Frente occidental | 40 muestras: artillería, fusilería, tanque, flak, galope, lluvia, trueno, gas | `Hame/assets/audio/processed/frente/` | Licencia por aclarar |
| S02 | Subfusiles | 15 muestras: disparo y recarga | `Hame/assets/audio/processed/armas/` | Licencia por aclarar |
| S03 | Vehículos | Tanque, disparo de tanque, avión, pasada | `Hame/assets/audio/processed/vehiculos/` | Licencia por aclarar |
| S04 | Puertas | 6 sonidos hechos para el juego: acero, madera y vidrio | `Hame/assets/audio/processed/doors/` | Listo |
| S05 | Objetos | 31 sonidos: botiquín, cantimplora, bangalore, alicate, papeles | `Hame/assets/voz/items/` | Licencia por aclarar |
| S06 | Voces en español | 311 líneas grabadas con Kokoro; se pueden generar más gratis | `Hame/assets/voz/eis · v50 · x21` | Listo |
| S07 | Órdenes en alemán e inglés | 34 clips de combate | `Hame/assets/audio/processed/dialogos/` | Licencia por aclarar |
| S08 | Efectos de cinemática | 92 efectos sueltos del tráiler | `Hame/trailer/cine_aethrion/aud/sfx/` | Licencia por aclarar |
| S09 | Agua, fuego y carga de infantería | Ambiente, silbato y gritos | `Hame/assets/voz/agua · fire · charge` | Licencia por aclarar |
| S10 | Pasos, impactos y recarga | 24 archivos de los ejemplos de Yuka | `yuka-aethrion-/examples/playground/*/audio/` | Licencia por aclarar |
| S11 | Música «Project Utopia» | Ambiente en bucle, dominio público | `three.js-mix-aethrion/examples/sounds/Project_Utopia.ogg` | Listo |
| S12 | Otras dos canciones | Skullbeatz y larrylarrybb | `three.js-mix-aethrion/examples/sounds/` | No comercial |

## O · Montevideo 1938 (Operación Plata)

Hechos para Operación Plata, en GLB con sus animaciones. Se cargan con recursos/montevideo/montevideo_kit.js. El caballo, el Crossley, el Vickers, la lancha y el acorazado son mallas que ya estaban, con animación nueva.

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| O01 | Citroën-Kégresse P-28 N.º 1 | 6.672 tri · rodar, direccion, torreta, disparo, destruido | `Hame/assets/models/montevideo/p28_1.glb` | Listo |
| O02 | Citroën-Kégresse P-28 N.º 2 | 6.672 tri · rodar, direccion, torreta, disparo, destruido | `Hame/assets/models/montevideo/p28_2.glb` | Listo |
| O03 | Citroën-Kégresse P-28 N.º 3 | 6.672 tri · rodar, direccion, torreta, disparo, destruido | `Hame/assets/models/montevideo/p28_3.glb` | Listo |
| O04 | Tranvía montevideano | 1.108 tri · rodar | `Hame/assets/models/montevideo/tranvia.glb` | Listo |
| O05 | Tranvía quemado | 1.108 tri · rodar | `Hame/assets/models/montevideo/tranvia_quemado.glb` | Listo |
| O06 | Auto civil azul | 1.132 tri · rodar | `Hame/assets/models/montevideo/auto_azul.glb` | Listo |
| O07 | Auto civil bordó | 1.132 tri · rodar | `Hame/assets/models/montevideo/auto_bordo.glb` | Listo |
| O08 | Auto civil verde | 1.132 tri · rodar | `Hame/assets/models/montevideo/auto_verde.glb` | Listo |
| O09 | Bandera argentina con asta | 304 tri · ondear, izar, arriar | `Hame/assets/models/montevideo/bandera_arg.glb` | Listo |
| O10 | Bandera uruguaya con asta | 304 tri · ondear, izar, arriar | `Hame/assets/models/montevideo/bandera_uru.glb` | Listo |
| O11 | Lámpara de bodega | 244 tri · mecer | `Hame/assets/models/montevideo/lampara_bodega.glb` | Listo |
| O12 | Medalla y foto | 82 tri · girar | `Hame/assets/models/montevideo/medalla.glb` | Listo |
| O13 | Edificio de dos plantas | 262 tri | `Hame/assets/models/montevideo/edificio_colonial.glb` | Listo |
| O14 | Edificio con comercio | 194 tri | `Hame/assets/models/montevideo/edificio_comercio.glb` | Listo |
| O15 | Edificio de tres plantas | 530 tri | `Hame/assets/models/montevideo/edificio_italiano_3.glb` | Listo |
| O16 | Edificio art déco | 262 tri | `Hame/assets/models/montevideo/edificio_deco.glb` | Listo |
| O17 | Edificio art déco alto | 274 tri | `Hame/assets/models/montevideo/edificio_deco_alto.glb` | Listo |
| O18 | Edificio de renta | 770 tri | `Hame/assets/models/montevideo/edificio_bloque.glb` | Listo |
| O19 | Edificio dañado | 434 tri | `Hame/assets/models/montevideo/edificio_danado.glb` | Listo |
| O20 | Edificio muy dañado | 302 tri | `Hame/assets/models/montevideo/edificio_ruinoso.glb` | Listo |
| O21 | Casa con planta baja abierta | 662 tri | `Hame/assets/models/montevideo/edificio_interior.glb` | Listo |
| O22 | Palacio de Gobierno | 4.134 tri | `Hame/assets/models/montevideo/palacio_estevez.glb` | Listo |
| O23 | Cochera de tranvías | 2.880 tri | `Hame/assets/models/montevideo/cochera_tranvias.glb` | Listo |
| O24 | Tramo de rambla | 48 tri | `Hame/assets/models/montevideo/rambla_tramo.glb` | Listo |
| O25 | Tramo de avenida con rieles | 84 tri | `Hame/assets/models/montevideo/calle_tramo.glb` | Listo |
| O26 | Muro de ladrillo con portón | 24 tri | `Hame/assets/models/montevideo/muro_ladrillo.glb` | Listo |
| O27 | Estatua ecuestre | 3.704 tri | `Hame/assets/models/montevideo/estatua_ecuestre.glb` | Dar crédito |
| O28 | Caballo con cuatro aires | 2.580 tri · quieto, paso, trote, galope | `Hame/assets/models/montevideo/caballo_animado.glb` | Listo |
| O29 | Crossley uruguayo | 3.284 tri · torreta, disparo, direccion | `Hame/assets/models/montevideo/crossley.glb` | Listo |
| O30 | Vickers liviano uruguayo | 3.134 tri · torreta, disparo | `Hame/assets/models/montevideo/vickers.glb` | Listo |
| O31 | Lancha de desembarco | 1.248 tri · abrir rampa, oleaje | `Hame/assets/models/montevideo/lancha_desembarco.glb` | Listo |
| O32 | Acorazado (Rivadavia y Moreno) | 25.186 tri · salva, apuntar | `Hame/assets/models/montevideo/acorazado.glb` | Listo |

## H · Herramientas para crear lo que falte

Conexiones de esta sesión. Generar gasta créditos de tu cuenta.

| Código | Recurso | Detalle | Acceso | Estado |
|---|---|---|---|---|
| H01 | Tripo Studio | Texto o imagen a 3D, huesos y animación. Hay 6 modelos en tu cuenta | `conector Tripo` | Listo |
| H02 | Meshy | Modelos, texturas, huesos. No probé si tu cuenta está conectada | `skill meshy-3d-generation` | Listo |
| H03 | Higgsfield | Imágenes, audio, 3D. Quedan 10 créditos del plan gratuito | `conector Higgsfield` | Listo |
| H04 | MICRO3D Studio | Foto a modelo 3D sin conexión | `Hame/tools/micro3d/` | Listo |
| H05 | Conversores propios | Aligerar armas, poner huesos, ajustar escala | `Hame/tools/armas · tools/personajes` | Listo |
| H06 | Voces Kokoro | Texto a voz en español, sin costo | `Hame/tools/voz/` | Listo |
