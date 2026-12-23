#!/usr/bin/env python3
"""Inventario maestro de recursos. Uso: python3 docs/inventario/generar.py [carpeta_de_miniaturas]
Escribe INVENTARIO.md, inventario.json y galeria.html junto a este archivo.
E: 'ok' listo | 'cc' pide mostrar crédito | 'x' licencia por aclarar | 'nc' no comercial | 'ref' solo referencia/pruebas"""
import json, sys, re, base64, html
from pathlib import Path
AQ = Path(__file__).resolve().parent
RAIZ = AQ.parents[2]                      # carpeta que contiene Hame, yuka-aethrion-, etc.
TH = Path(sys.argv[1]) if len(sys.argv) > 1 else None
H, M = 'Hame/', 'Hame/assets/models/'
Y, G = 'yuka-aethrion-/examples/', 'three.js-mix-aethrion/examples/'
GL = G + 'models/gltf/'
S = []
def sec(pre, nombre, nota, filas):
    out = []
    for i, f in enumerate(filas, 1):
        n, det, ruta, est = f[:4]
        out.append(dict(id=f'{pre}{i:02d}', nombre=n, detalle=det, ruta=ruta, estado=est))
    S.append(dict(pre=pre, nombre=nombre, nota=nota, items=out))

sec('P', 'Personajes', 'Los procedurales se generan por código (sin archivo) y comparten el mismo esqueleto, así que aceptan todas las animaciones de la sección N.', [
 ('Soldado Keller (Praga)', 'Abrigo largo · 16.506 tri · 44 huesos', M+'soldiers/praga_keller.glb', 'ok'),
 ('Soldado Kryger (Praga)', 'Correaje y polainas · 16.674 tri · 44 huesos', M+'soldiers/praga_kryger.glb', 'ok'),
 ('Soldado Vetr (Praga)', 'Uniforme gris · 15.970 tri · 44 huesos', M+'soldiers/praga_vetr.glb', 'ok'),
 ('Drunvak de galería', 'Orco acorazado · 15.760 tri · 44 huesos', M+'soldiers/drunvak.glb', 'ok'),
 ('32 soldados FPSC', 'Un solo archivo con 32 cuerpos; el juego les pone piel y huesos al cargar', M+'soldiers/soldados_fpsc.glb', 'cc'),
 ('Soldado procedural v2', 'Una malla con piel, uniforme y casco por facción', H+'recursos/personajes/soldado_proc.js · SOLDPROC', 'ok'),
 ('Tropas de Eisenmark', '27 roles (línea, granadero, asalto, zapador, médico, MG, tirador, radio…) y 9 instructores', "LAB50.spawn('tropa:sturm')", 'ok'),
 ('Tropas por facción', 'Imperio, Volskaya y Veyrn: fusilero, MG, oficial, médico, zapador', "LAB50.spawn('fac:veyrn:rifle')", 'ok'),
 ('Uniformes de Aethrion', 'Argentum, Zheng-Hua, Volskaya y Eisenmark 1899, con personajes con nombre', H+'recursos/uniformes/uniformes_aethrion.js · UNIFORMES', 'ok'),
 ('Uniformes de Praga', '8 uniformes de 1922 con tres niveles de detalle', H+'kd/src/kd_uniforme.js · PRAGA_UNIFORME', 'ok'),
 ('Soldado futurista', '49 huesos · quieto, caminar, correr', GL+'Soldier.glb', 'x'),
 ('Maniquí Xbot', '67 huesos · 7 animaciones', GL+'Xbot.glb', 'x'),
 ('Michelle', '65 huesos · baile samba', GL+'Michelle.glb', 'x'),
 ('Civil con traje', '67 huesos, sin animación', GL+'readyplayer.me.glb', 'x'),
 ('Robot expresivo', '3.237 tri · 14 animaciones (correr, saltar, golpe, muerte…)', GL+'RobotExpressive/RobotExpressive.glb', 'ok'),
 ('Yuka (chica de rojo)', '53 huesos · quieta, caminar, girar, recolectar', Y+'goal/model/yuka.glb', 'x'),
 ('Soldado de Yuka', '49 huesos · quieto', Y+'fuzzy/model/soldier.glb', 'x'),
 ('Zombi', '74 huesos · quieto', Y+'fuzzy/model/zombie.glb', 'x'),
 ('Mecha', '8.850 tri, sin huesos', Y+'math/boundingVolumes/model/robot.glb', 'x'),
 ('Arquero y guerrero', 'Modelos FBX', G+'models/fbx/archer · warrior', 'x'),
])
sec('C', 'Criaturas y bestias', 'Todas por código, con animación incluida.', [
 ('Caballos', '4 pelajes · paso, trote, medio galope, galope · se montan', "LAB50.spawn('caballo:bay')", 'ok'),
 ('Jinetes', 'Reiter, dragón, explorador y pesado con lanza', "LAB50.spawn('jinete:schwer')", 'ok'),
 ('Dragones', 'Alas de tres tramos, jinete opcional, pasadas de ataque anunciadas', H+'sm/src/sm_dragones.js · SM.DR', 'ok'),
 ('Dracos', 'Vuelo y zonas de impacto', H+'src/v23.js · mkDraco10', 'ok'),
 ('Grifos acorazados', 'Con caballero: explorador, línea, pesado, lancero, capitán', H+'src/v38_air.js · AIR38', 'ok'),
 ('Criaturas de Orun', 'Vigía de piedra, Durmiente, Desollado, Drakhar (14 segmentos), Mariscal de 3,2 m', H+'kd/src/kd_bestias.js · ORUN_BESTIAS', 'ok'),
 ('Orcos y trasgos', 'Marcha procedural propia', H+'v50/src/orcos_loco_v50.js', 'ok'),
 ('T-Rex y raptor', 'Del capítulo VII', 'mkRex · mkRaptor (motor v16)', 'ok'),
 ('Mecha y ángel', 'Enemigos especiales de la campaña del Nilo', 'mkMecha · mkAngel (motor v16)', 'ok'),
 ('Engendros de la Fractura', 'Enemigos del modo Black Auferstehung', H+'bs/src/bs_aufer.js', 'ok'),
 ('Perro y lobo', 'Perro de guardia (nivel 13) y lobo (nivel 15)', H+'src/ · mkDog13 · mkWolf15', 'ok'),
 ('Caballo low-poly', '984 tri · galope', GL+'Horse.glb', 'x'),
 ('Loro', '626 tri · vuelo', GL+'Parrot.glb', 'x'),
 ('Flamenco', '542 tri · vuelo', GL+'Flamingo.glb', 'x'),
 ('Cigüeña', '542 tri · vuelo', GL+'Stork.glb', 'x'),
])
sec('A', 'Armas', 'Las de Veyrn y Eisenmark tienen piezas móviles, recarga animada y versión liviana para enemigos. Las de la carpeta gai no están a escala real: hay que ajustarlas al usarlas.', [
 ('Fusil V98', '2.816 tri · 1,31 m · liviana 2.233', M+'weapons/veyrn_v98.glb', 'cc'),
 ('Subfusil Sturm V22K', '5.905 tri · 0,95 m · liviana 4.844', M+'weapons/veyrn_sturm_v22k.glb', 'cc'),
 ('Ametralladora V-MG 19', '4.496 tri · 1,21 m · liviana 3.479', M+'weapons/veyrn_vmg19.glb', 'cc'),
 ('Pistola C10/22', '5.947 tri · 0,31 m · liviana 2.377', M+'weapons/eisenmark_c10_22.glb', 'cc'),
 ('Fusil antitanque AT-18', '2.474 tri · 1,69 m', M+'weapons/t_gewehr.glb', 'cc'),
 ('Sable de caballería', 'Con vaina y correas · 11.588 tri', M+'weapons/sable_caballeria.glb', 'cc'),
 ('Bayoneta de cuchillo', '1.778 tri · 0,40 m', M+'weapons/bayoneta_cuchillo.glb', 'x'),
 ('Revólver Nagant M1895', '3.806 tri · 26 huesos', H+'assets_graphics/weapons/nagant_m1895_lowpoly.glb', 'x'),
 ('Fusil Mannlicher M95', '15.163 tri · 17 MB: conviene aligerarlo', M+'gai/mannlicher_m95_infanterie_repetier-gewehr_m.95.glb', 'cc'),
 ('Fusil Berthier', '36.980 tri: conviene aligerarlo', M+'gai/free_french_berthier_rifle_ww1-ww2_weapon.glb', 'cc'),
 ('Pistola Luger P08', '3.733 tri', M+'gai/p08_luger_stsndard.glb', 'cc'),
 ('Pistola Steyr M1912', '4.822 tri', M+'gai/steyr_hahn_m1912_m12_hand_gun.glb', 'cc'),
 ('Pistola Nambu tipo 14', '3.008 tri', M+'gai/type_14_nambu_pistol.glb', 'x'),
 ('Subfusil Sten Mk5', '14.980 tri', M+'gai/sten_mk5.glb', 'cc'),
 ('Subfusil Suomi KP-31', '19.084 tri', M+'gai/suomi_kp-31.glb', 'cc'),
 ('Ametralladora Nambu 99', '8.629 tri', M+'gai/nambu_type_99_machine_gun.glb', 'cc'),
 ('Granada de palo', '3.688 tri', M+'gai/stielhandgranate_-_german_grenade.glb', 'cc'),
 ('Brazos de primera persona', '7.240 tri · 19 huesos · mangas por facción', M+'weapons/brazos_fp.glb', 'cc'),
 ('MG 08 Maxim', 'Pedestal, escudo, cinta, calor, casquillos y dotación', H+'v50/src/mg08_v50.js', 'ok'),
 ('Armas de Aethrion por código', 'Fusil arg. y zh., carabina, ametralladora, lanzallamas, katana, sierra, lanza, bastón', H+'recursos/uniformes · UNIFORMES.arma()', 'ok'),
 ('Escopeta, hacha, espada, ballesta, escudo', 'Armas del motor original', 'mkShotgun · mkAxe · mkSword · mkXbow · mkShield', 'ok'),
 ('Panzerfaust', 'Con animación de disparo', H+'src/v20.js', 'ok'),
 ('Fusil de asalto futurista', '2.369 tri · 1 animación', Y+'fuzzy/model/assaultRifle.glb', 'x'),
 ('Escopeta futurista', '3.438 tri', Y+'playground/hideAndSeek/model/shotgun.glb', 'x'),
 ('Pistola futurista', '1.900 tri', Y+'playground/shooter/model/gun.glb', 'x'),
])
sec('E', 'Equipo y cascos', '', [
 ('Equipo de Praga', '8 piezas: mochila y correajes', M+'soldiers/praga_equipo.glb', 'ok'),
 ('Equipo del drunvak', '9 piezas: escudo, casco y armas', M+'soldiers/drunvak_equipo.glb', 'ok'),
 ('Cascos Brodie, Adrian y Stahlhelm', '4.490 tri · se pintan por facción', M+'helmets/great_war_helmets.glb', 'cc'),
 ('Portacareta antigás', '7.874 tri · liviana 1.374', M+'weapons/canister_gas.glb', 'cc'),
 ('Casco praguense vz.20', '5 variantes: liso, oficial, abollado, herrumbre, funda', H+'kd/src/kd_casco.js · PRAGA_CASCO', 'ok'),
 ('Mochilas, correaje y peso', 'El peso cambia el paso y la velocidad', H+'v50/src/gear_v50.js · GEAR50', 'ok'),
 ('Diana de tiro', '604 tri', Y+'playground/shooter/model/target.glb', 'x'),
])
sec('V', 'Vehículos y artillería', 'Con recorrido, torretas que apuntan, daño por zonas y restos que quedan como cobertura.', [
 ('Cañón Flak 88', '14.724 tri · giro y elevación', M+'artillery/flak88_rig.glb', 'cc'),
 ('Blindados E-1 a E-4', 'De ruedas, ligero, medio y de asedio · se manejan', "LAB50.spawn('blindado:E3')", 'ok'),
 ('Vehículos de Volskaya', 'Autoblindado Grom, carro Sokol, camión, tren, cañón de campaña, antitanque, mortero', H+'src/v32_veh.js · VEH32', 'ok'),
 ('Vehículos de Veyrn', 'Autoblindado 6×4, carro medio Vrak, camión, destructor, transporte, monitor', H+'src/v32_veh.js · VEH32', 'ok'),
 ('Artillería mecanizada FRUST', 'Obús, tractor, autopropulsado, camión de munición', H+'src/v38_lib.js', 'ok'),
 ('Flakpanzer A7V', 'Tanque antiaéreo de 1918', H+'recursos/vehiculos/flakpanzer_a7v.js', 'ok'),
 ('Flak 88 móvil', 'El Flak 88 sobre orugas', H+'recursos/vehiculos/flak88_movil.js', 'ok'),
 ('Zepelín', 'Góndola, cabina y torreta ventral jugable', H+'src/v23.js · mkZep12', 'ok'),
 ('Aviones', 'Biplanos y cazas V-19 A, B y D (bombardeo en picado)', H+'src/v38_air.js · mkV19 · mkPlane12', 'ok'),
 ('Barcos', 'Torpedera, destructor, acorazado Tianlong, lancha de desembarco, hidroavión', H+'src/v28_ships.js', 'ok'),
 ('Trenes', 'Locomotora 2-6-0, ténder, vagones y cisterna', H+'src · mkTrain22 · VEH32.trains', 'ok'),
 ('Máquinas de asedio', 'Torre de asedio, ariete, obús con dotación', H+'src · mkSiegeTower · mkRam9 · mkObus22', 'ok'),
 ('Baterías de costa', 'Cañones de 75 mm con adelanto de tiro', H+'sm/src/sm_canon.js · SM.CN', 'ok'),
])
sec('B', 'Edificios, paredes y piezas de mapa', 'El catálogo PIEZAS50 trae 112 piezas y 247 variantes, con colisión. Las casas con interior tienen puertas que funcionan.', [
 ('Murallas', '6 piezas, 17 variantes: tramo, portón, torre, esquina, adarve con escalera', "PIEZAS50.byId.muralla_tramo", 'ok'),
 ('Casas y edificios', '25 piezas, 63 variantes: aldea, dos plantas, granja, iglesia, mezquita, catedral, palacio, ruinas', "PIEZAS50.byId.casa_aldea", 'ok'),
 ('Fortificación', '17 piezas, 37 variantes: casamata, refugio, nido, alambrada, torre de vigía, faro', "PIEZAS50.byId.casamata_hormigon", 'ok'),
 ('Trincheras y sacos', '3 piezas, 11 variantes', "PIEZAS50.byId.trinchera_zigzag", 'ok'),
 ('Tiendas y carpas', '4 piezas, 13 variantes', "PIEZAS50.byId.tienda_campana", 'ok'),
 ('Utilería', '29 piezas, 48 variantes: cajas, barriles, faroles, vías, puente, grúa, pozo, fogata', "PIEZAS50.byId.pila_cajas", 'ok'),
 ('Restos y vagones', '9 piezas, 13 variantes: coches destruidos, tranvía volcado, locomotora', "PIEZAS50.byId.tranvia_volcado", 'ok'),
 ('Terreno', '8 piezas, 22 variantes: caminos, cráteres, lomas, rocas, dunas', "PIEZAS50.byId.campo_crateres", 'ok'),
 ('Kit de fortificación', '21 piezas a medida: torre, cúpula giratoria, gran torre de 380 mm, túnel, foso', H+'recursos/fortificaciones/fort_kit.js · FORTKIT', 'ok'),
 ('Kit urbano de Taikin', 'Casas, bloques, fábrica, contenedores, farolas, torre de vigía', H+'recursos/taikin/taikin_kit.js · TAIKINKIT', 'ok'),
 ('Arquitectura de Orun', 'Ruinas ciclópeas: columnas, arcos, viaducto, cúpulas, estatuas, braseros', H+'kd/src/kd_orun_arq.js · ORUN_ARQ', 'ok'),
 ('Puertas', 'Acero, madera y vidrio, con bisagra, sonido y uso por la IA', H+'vGAI/src/doors_vgai.js', 'ok'),
 ('Vía férrea', '3.402 tri', M+'gai/gleisabschnitt__wwii_railway.glb', 'cc'),
 ('Mazmorra Warkarma', '72.137 tri · 798 mallas: hay que fusionarla', GL+'dungeon_warkarma.glb', 'x'),
 ('Pasillo de nave espacial', '53.400 tri', GL+'space_ship_hallway.glb', 'x'),
 ('Casa japonesa', '15.949 tri · con malla de navegación', Y+'navigation/firstperson/model/house.glb', 'x'),
 ('Nivel industrial', '34.021 tri · 18 mallas', Y+'navigation/navmeshPerformance/model/level.glb', 'x'),
 ('Mundo de colisión', 'Nivel de prueba con cajas y rampas', GL+'collision-world.glb', 'x'),
 ('Pequeña Tokio', '141.802 tri · animada: pesada para celular', GL+'LittlestTokyo.glb', 'cc'),
 ('Habitación Kira', '51.601 tri', GL+'kira.glb', 'x'),
 ('Baño', '32.158 tri · animado', GL+'bath_day.glb', 'x'),
 ('Casa del bosque', '10.956 tri', GL+'AVIFTest/forest_house.glb', 'x'),
])
sec('F', 'Vegetación', '', [
 ('Flora de Aethrion', '21 especies: tilo, sauce, pino, fresno, abedul, roble, alerce, ciprés, brezo, junco, helecho…', H+'recursos/flora/flora_aethrion.js · FLORA', 'ok'),
 ('Vegetación de PIEZAS50', '8 piezas, 20 variantes: abeto nevado, abedul, palmera, árbol muerto, matorral', "PIEZAS50.byId.abeto_nevado", 'ok'),
 ('Flor', '80 tri', GL+'Flower/Flower.glb', 'ok'),
])
sec('M', 'Mapas y misiones', 'Mapas ya construidos y jugables. Se pueden cargar sin su misión y usarlos para otro modo; el 17, el 18 y el XXI ya se usan así.', [
 ('Nilo / Tembara (1 a 8)', 'Portal, trinchera, túneles, puerto, casa, encrucijada, selva y fuerte', 'campana.html?m=1 … 8', 'ok'),
 ('Tres Coronas (9) y Alejandría (10)', 'Cerco de una fortaleza; costa, minas y refinería', 'campana.html?m=9 · 10', 'ok'),
 ('Campamento Tokovsky (11)', 'Tutorial y laboratorio donde probar todo', 'campana.html?m=11', 'ok'),
 ('Cielo de Acero (12)', 'Base aérea, zepelín y ciudad desde el aire', 'campana.html?m=12', 'ok'),
 ('Bosque y granjas de Praga (13)', 'Sigilo tras las líneas', 'campana.html?m=13', 'ok'),
 ('Ciudad bombardeada (14)', 'Calles, catedral y palacio, con tanque', 'campana.html?m=14', 'ok'),
 ('Fiordo Kaltfjord (15)', 'Hielo, puerto y barcos', 'campana.html?m=15', 'ok'),
 ('Taikin de noche (16)', 'Salto en paracaídas y ciudad industrial', 'campana.html?m=16', 'ok'),
 ('Golfo de Karsk (17 y 19)', 'Costa, barranco, línea de trincheras, estación, puerto y puente', 'campana.html?m=17 · 19', 'ok'),
 ('Varnholt nevado (18 y 20)', 'Bosque, muro, pueblo amurallado y ciudadela', 'campana.html?m=18 · 20', 'ok'),
 ('Puerto de Varesk (21 y 21/1)', 'Ciudad sitiada, con civiles y edificios donde entrar', 'xxi.html?m=21', 'ok'),
 ('Koruna IV (22)', '9 sectores bajo la montaña, con ruinas de Orun', 'koruna.html?m=22', 'ok'),
 ('Muralla de Sarmiento (23)', 'Asedio invernal con dragones y desembarco', 'sarmiento.html?m=23', 'ok'),
])
sec('J', 'Modos y mecánicas', '', [
 ('Conquista estilo Battlefield', 'Banderas, clases, vehículos, despliegue con mapa', H+'v50/src/conquista_v50.js · CQ50', 'ok'),
 ('Battle royale Black Sky', 'Salto desde zepelín, hasta 30 bots, botín, cerco en 6 fases, extracción', H+'bs/src/', 'ok'),
 ('Black Auferstehung', 'Resurgimiento con engendros y dracos', H+'bs/src/bs_aufer.js', 'ok'),
 ('Movimiento y posturas', 'Correr, saltar, agacharse, cuerpo a tierra, cobertura pegada', H+'v50/src/loco2_v50.js · LOCO2', 'ok'),
 ('Armas en primera persona', 'Cerrojo, recarga, retroceso, mira, casquillos', H+'src/armas/nucleo_armas.js', 'ok'),
 ('Cuerpo a cuerpo', 'Bayoneta, sable y golpes', H+'v50/src/anim_v50.js · BAY50', 'ok'),
 ('Construcción con pala', 'Trincheras, sacos y nidos con vista previa', H+'v50/src/eis_herr_v50.js', 'ok'),
 ('Montar y manejar', 'Caballos, blindados, torretas y MG', "LAB50.demo('montar:caballo')", 'ok'),
 ('Escuadra y órdenes', 'Mantener, cubrir, asaltar, seguir', H+'src/v33_ally.js', 'ok'),
 ('Heridos y camilla', 'Arrastrar, curar, rescatar', "LAB50.spawn('herido:camilla')", 'ok'),
 ('Botín de cadáveres', 'Panel táctil para tomar objetos', H+'src/armas/saqueo.js · SAQUEO', 'ok'),
 ('Sigilo y ruido', 'Patrullas; criaturas que oyen vibraciones', H+'src/v25.js · kd/src/kd_criaturas.js', 'ok'),
 ('Eventos y objetivos secundarios', 'Con consecuencias y memoria', H+'c211/src/c211_fase2.js', 'ok'),
 ('Editor de mapas', 'Coloca piezas sobre un campo vacío o sobre los mapas 17 y 18', H+'v50/src/editor_v50.js', 'ok'),
 ('Controles Android, HUD y brújula', 'Doble pulgar, joystick flotante, minimapa', H+'src/v37_hud.js', 'ok'),
 ('Menú, guardado y carga', 'Lanzador por modos, puntos de control y APK', H+'unificado/', 'ok'),
])
sec('I', 'Inteligencia artificial', '', [
 ('IA de combate AI33', 'Vista, oído, memoria, coberturas y escuadras', H+'src/v33_ai.js', 'ok'),
 ('Cerebro BRAIN50', 'Miedo, moral, dudas, rendición', H+'v50/src/brain_v50.js', 'ok'),
 ('Motor cognitivo Aethrion', 'Genética, emociones, personalidad, cultura, planificación (para civiles)', H+'iron-v1-demo/ai/', 'ok'),
 ('Doctrina por facción', 'Mando y escuadras de Volskaya', H+'recursos/doctrina/', 'ok'),
 ('IA de murallas', 'Usa escaleras, adarves y parapetos', H+'recursos/ia/muralla_ia.js', 'ok'),
 ('Biblioteca Yuka', 'Navegación, 14 conductas de movimiento, objetivos, lógica difusa', 'yuka-aethrion-/src', 'ok'),
])
sec('N', 'Animaciones', 'Las del juego son por código y sirven para cualquier soldado del motor.', [
 ('Soldado con fusil', '12 estados: apuntar, cerrojo, recarga, caminar, trotar, agachado, arrastre…', H+'recursos/personajes/anim_soldado.js · ANIMSOLD', 'ok'),
 ('Acciones de campamento', '42 acciones: cavar, fumar, saludar, radio, camilla, lanzar, prismáticos…', "LAB50.spawn('anim:dig')", 'ok'),
 ('Locomoción sin deslizamiento', 'Pies anclados al suelo', H+'v50/src/anim_v50.js · LOCO50', 'ok'),
 ('Corrector de esqueletos MRAE', 'Detecta y corrige articulaciones', H+'recursos/mrae/mrae_runtime.js', 'ok'),
 ('Adaptador de modelos externos', 'Conecta GLB de Mixamo, Rigify o Tripo al esqueleto', H+'kd/src/kd_modelos.js · PRAGA_MODELOS', 'ok'),
 ('Movimientos prestados', 'Correr, caminar, sigilo y otros de Xbot, Soldier y Robot; se pueden pasar a otro esqueleto', GL+'Xbot.glb', 'x'),
])
sec('X', 'Físicas y efectos', '', [
 ('Colisión del juego', 'Cajas, escalones, suelos pisables y puertas; liviana para celular', 'obstB · floor (motor)', 'ok'),
 ('Balas que respetan muros', 'Para jugador y enemigos', H+'recursos/ia/balas_muros.js', 'ok'),
 ('Ragdoll', 'Caída de cuerpos con contacto en el suelo', H+'v40/src/fisica_v42.js', 'ok'),
 ('Choque entre soldados', 'El jugador ya no los atraviesa', H+'v50/src/choque_npc_v50.js', 'ok'),
 ('Paracaídas', 'Viento y péndulo', H+'vGAI/src/paratroopers_vgai.js', 'ok'),
 ('Rapier, Jolt y Ammo', 'Motores físicos completos con ejemplos: vehículo, cuerda, tela, rotura. No están integrados al juego', G+'jsm/physics/', 'ok'),
 ('Océano, cielo, agua, lava, fuego y nubes', 'Ejemplos de three.js reciente; el juego usa la versión r128, así que hay que adaptarlos', G+'webgl_shaders_ocean.html · jsm/objects', 'ok'),
 ('Postproceso', 'Brillo, desenfoque, contorno, pixel, retro (misma adaptación)', G+'jsm/postprocessing/', 'ok'),
])
sec('T', 'Texturas y cielos', '', [
 ('Texturas del juego', '10 recetas por código: hormigón, ladrillo, madera, nieve, lana, camuflaje, acero…', 'REGISTRY_VGAI.getTexture(id)', 'ok'),
 ('Texturas del kit de fortificación', 'Hormigón, acero, roca, nieve, madera, sacos, alambre, hielo', 'FORTKIT.tex', 'ok'),
 ('Piedra de Orun', 'Con relieve y brillo', 'ORUN_BESTIAS.tex(tipo)', 'ok'),
 ('Ladrillo y madera', 'Color, relieve y rugosidad', G+'textures/brick_*.jpg · hardwood2_*.jpg', 'x'),
 ('Hielo', '1K de ambientCG', G+'textures/ambientcg/', 'ok'),
 ('Agua, lava, césped y humo', 'Con mapas de normales y de flujo', G+'textures/water · lava · terrain · opengameart', 'x'),
 ('Cielos HDR', 'Amanecer, atardecer, noche, cantera, puente', G+'textures/equirectangular/', 'x'),
 ('Cielos en cubo', 'Vía Láctea, parques, castillo, Pisa', G+'textures/cube/', 'x'),
 ('Partículas', 'Nieve, chispa, disco', G+'textures/sprites/', 'x'),
 ('Carteles y mapas de Aethrion', 'Cartel de propaganda, atlas militar y mapa de fantasía', H+'recursos/posters · docs/img/mapas', 'ok'),
])
sec('S', 'Sonido y voces', '', [
 ('Frente occidental', '40 muestras: artillería, fusilería, tanque, flak, galope, lluvia, trueno, gas', H+'assets/audio/processed/frente/', 'x'),
 ('Subfusiles', '15 muestras: disparo y recarga', H+'assets/audio/processed/armas/', 'x'),
 ('Vehículos', 'Tanque, disparo de tanque, avión, pasada', H+'assets/audio/processed/vehiculos/', 'x'),
 ('Puertas', '6 sonidos hechos para el juego: acero, madera y vidrio', H+'assets/audio/processed/doors/', 'ok'),
 ('Objetos', '31 sonidos: botiquín, cantimplora, bangalore, alicate, papeles', H+'assets/voz/items/', 'x'),
 ('Voces en español', '311 líneas grabadas con Kokoro; se pueden generar más gratis', H+'assets/voz/eis · v50 · x21', 'ok'),
 ('Órdenes en alemán e inglés', '34 clips de combate', H+'assets/audio/processed/dialogos/', 'x'),
 ('Efectos de cinemática', '92 efectos sueltos del tráiler', H+'trailer/cine_aethrion/aud/sfx/', 'x'),
 ('Agua, fuego y carga de infantería', 'Ambiente, silbato y gritos', H+'assets/voz/agua · fire · charge', 'x'),
 ('Pasos, impactos y recarga', '24 archivos de los ejemplos de Yuka', Y+'playground/*/audio/', 'x'),
 ('Música «Project Utopia»', 'Ambiente en bucle, dominio público', G+'sounds/Project_Utopia.ogg', 'ok'),
 ('Otras dos canciones', 'Skullbeatz y larrylarrybb', G+'sounds/', 'nc'),
])
_mv = json.loads((AQ.parents[1] / 'assets/models/montevideo/montevideo.json').read_text())
sec('O', 'Montevideo 1938 (Operación Plata)', 'Hechos para Operación Plata, en GLB con sus animaciones. Se cargan con recursos/montevideo/montevideo_kit.js. El caballo, el Crossley, el Vickers, la lancha y el acorazado son mallas que ya estaban, con animación nueva.', [
 (i['nombre'], f"{i['tri']:,}".replace(',', '.') + ' tri' + (' · ' + ', '.join(c.replace('_', ' ') for c in i['clips']) if i['clips'] else ''), M+'montevideo/'+i['archivo'], 'cc' if i.get('credito') else 'ok') for i in _mv.values()])
sec('H', 'Herramientas para crear lo que falte', 'Conexiones de esta sesión. Generar gasta créditos de tu cuenta.', [
 ('Tripo Studio', 'Texto o imagen a 3D, huesos y animación. Hay 6 modelos en tu cuenta', 'conector Tripo', 'ok'),
 ('Meshy', 'Modelos, texturas, huesos. No probé si tu cuenta está conectada', 'skill meshy-3d-generation', 'ok'),
 ('Higgsfield', 'Imágenes, audio, 3D. Quedan 10 créditos del plan gratuito', 'conector Higgsfield', 'ok'),
 ('MICRO3D Studio', 'Foto a modelo 3D sin conexión', H+'tools/micro3d/', 'ok'),
 ('Conversores propios', 'Aligerar armas, poner huesos, ajustar escala', H+'tools/armas · tools/personajes', 'ok'),
 ('Voces Kokoro', 'Texto a voz en español, sin costo', H+'tools/voz/', 'ok'),
])

EST = dict(ok='Listo', cc='Dar crédito', x='Licencia por aclarar', nc='No comercial')
MINI = {}
falta = []
for s in S:
    for it in s['items']:
        r = it['ruta']
        if r.endswith('.glb'):
            if not (RAIZ / r).exists(): falta.append(r)
            f = TH / (re.sub(r'\W+', '_', r) + '.webp') if TH else None
            if f and f.exists(): MINI[it['id']] = 'data:image/webp;base64,' + base64.b64encode(f.read_bytes()).decode()
        elif r.startswith(('Hame/', 'yuka', 'three')):
            p = r.split(' · ')[0].split('*')[0]
            if not (RAIZ / p).exists() and not list((RAIZ / p).parent.glob(Path(p).name + '*')): falta.append(r)
if falta: sys.exit('Rutas que no existen:\n' + '\n'.join(falta))
n = sum(len(s['items']) for s in S)
(AQ / 'inventario.json').write_text(json.dumps(dict(total=n, estados=EST, secciones=S), ensure_ascii=False, indent=1))
md = ['# Inventario maestro de recursos', '', f'{n} entradas. Pedí por código (por ejemplo: «usá P04, A01 y B09»). Se regenera con `python3 docs/inventario/generar.py`.', '',
      'Estados: **Listo** (propio o de uso libre) · **Dar crédito** (CC-BY, hay que mostrar al autor; ver `docs/CREDITOS_MODELOS.md`) · **Licencia por aclarar** (sin licencia registrada en el repo o con condiciones; no publicar ni vender sin revisarla) · **No comercial**.', '']
for s in S:
    md += [f"## {s['pre']} · {s['nombre']}", ''] + ([s['nota'], ''] if s['nota'] else []) + ['| Código | Recurso | Detalle | Acceso | Estado |', '|---|---|---|---|---|']
    md += [f"| {i['id']} | {i['nombre']} | {i['detalle']} | `{i['ruta']}` | {EST[i['estado']]} |" for i in s['items']] + ['']
(AQ / 'INVENTARIO.md').write_text('\n'.join(md))
if TH:
    t = (AQ / 'plantilla.html').read_text()
    j = lambda o: json.dumps(o, ensure_ascii=False).replace('<', '\\u003c')
    (AQ / 'galeria.html').write_text(t.replace('/*DATOS*/', f'const S={j(S)},EST={j(EST)},MINI={j(MINI)};').replace('{{N}}', str(n)))
print(n, 'entradas,', len(MINI), 'miniaturas', {k: sum(i['estado'] == k for s in S for i in s['items']) for k in EST})
