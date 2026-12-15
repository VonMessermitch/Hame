/* SM · «El Último Bastión de Sarmiento» (nivel 23) · DATOS Y CONTRATO
   Teatro Austral de Limachiclayo · Península de Valdés · costa Zarmentis (franja gélida austral) · invierno de 1899 E. H. · Argentum contra Zheng-Hua («Zeng-Hua» en boca argentina).
   Este archivo es la ÚNICA fuente de: bus de eventos, paleta, reparto, plano del mapa (puntos con nombre),
   fases, diálogos, documentos y puntos de control. Los demás módulos leen de acá y no inventan coordenadas.

   Módulos del modo (orden de carga, sm/tools/build_sm.py):
     recursos/fortificaciones/fort_kit.js   window.FORTKIT   kit de fortificación reutilizable (torres, cúpulas, muros, cadenas…)
     recursos/uniformes/uniformes_aethrion.js window.UNIFORMES catálogo de uniformes por facción (reutilizable)
     sm_datos.js    (este)  SM.on/emit, SM.PAL, SM.MAPA, SM.FASES, SM.LINEAS, SM.DOCS, SM.CPS
     sm_mundo.js    SM.W    terreno, fortaleza, costa, trincheras, túneles, galerías, clima. API más abajo.
     sm_tropas.js   SM.TR   soldados de Argentum y de Zheng-Hua listos para el motor (mkSoldier + uniformes).
     sm_dragones.js SM.DR   dragones del pacto de Zheng-Hua, dragones salvajes y el Gran Dragón.
     sm_canon.js    SM.CN   batería antidracónica y cañón C.A.D. 380/95 «San Martín».
     sm_mision.js   SM.M    flujo por fases, oleadas, checkpoints, HUD, final con estadísticas. Define startLevel23().

   CONTRATO DE API (cada módulo se protege si el otro falta: el nivel sigue jugable, con aviso en consola)
     SM.W  = { ready, build(), groundY(x,z), sector(x,z)->id, pts:{nombre:[x,z,(y)]}, update(px,pz,dt)->id, tick(dt),
               setWeather(k), cupula(id)->Object3D, damage(id,n), los(ax,ay,az,bx,by,bz)->bool, colliders:[] }
     SM.TR = { make(rol, opts)->{g, rol, fac}, ROLES:{...}, ally(rol,x,z,opts), enemy(rol,x,z,opts) }
     SM.DR = { spawn(tipo,x,y,z,opts)->dragon, list:[], tick(dt), hit(d,dmg,src), boss:null }
     SM.CN = { mount(id), dismount(), tick(dt), cargado:bool, battery:{} }
     SM.M  = { start(cp), tick(dt), phase, running, stats }
   Eventos (SM.emit/SM.on): 'start' {cp} · 'fase' {id} · 'oleada' {n,fase} · 'muerto' {fac,rol} · 'dragon:abatido' {tipo}
     · 'torre:caida' {id} · 'canon:disparo' {} · 'cristal' {} · 'fin' {ok}

   Lore (fusión, docs/SARMIENTO_1899.md §2): los nombres del creador se conservan y se anclan en el canon.
   Santos de las torres = Santoral Austral de la Iglesia de San Aurelio (rama apostólica-federal), cada uno bajo uno de los
   ocho santos universales. Sarmiento, Valdés, Ríos: linajes de Argentum. «Maginot», Túnez, Jin-Roh: guía de diseño fuera del mundo. */
(function () {
  'use strict';
  window.SM = window.SM || {};
  var SM = window.SM;

  /* ---- bus de eventos ---- */
  var H = {};
  SM.on = function (ev, fn) { (H[ev] = H[ev] || []).push(fn); return fn; };
  SM.off = function (ev, fn) { var a = H[ev]; if (!a) return; var i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
  SM.emit = function (ev, d) { var a = H[ev]; if (!a) return; a.slice().forEach(function (f) { try { f(d); } catch (e) { console.warn('[SM] evento ' + ev, e); } }); };
  var warned = {};
  SM.warn = function (k, m) { if (!warned[k]) { warned[k] = 1; try { console.warn('[SM] ' + m); } catch (e) { } } };
  SM.LEVEL = 23;

  /* ---- paleta (docs/LORE_FUSION_RTS.md §10: Argentum = verde estepa, azul estuario, plata) ---- */
  SM.PAL = {
    arg: { guerrera: 0x3f524a, vivo: 0x4f86c6, estuario: 0x27384d, plata: 0xd6dfe8, cuero: 0x5a3820, casco: 0x3c4438, latón: 0xb08a3a },
    arg_art: { guerrera: 0x1c2436, vivo: 0xa8242a, plata: 0xd6dfe8 },          /* artillería de fortaleza: azul noche y rojo */
    arg_cab: { dolman: 0x15161a, cordon: 0xd6dfe8, gorro: 0xa8242a },           /* 2.º de Caballería: dolmán negro, alamares de plata */
    arg_exp: { guerrera: 0x8c8f86, pantalon: 0xa48a5a, salacot: 0xcdbb8e },      /* Exploradores Australes: gris piedra y caqui */
    zh: { guerrera: 0x5a3a26, vivo: 0x7a1e2a, pantalon: 0x5f7184, cuero: 0x6a4424, casco: 0x4e5a3c, estrella: 0xc8322a },
    zh_mar: { blusa: 0x2a3466, cuello: 0x4f6fc8, galon: 0xf2f2f2, chaleco: 0x5c5e44, ancla: 0xc8a030 },
    zh_caz: { camo: [0x6a6a38, 0x3e4a2a, 0xa08a48], peto: 0xc8c2b0, rojo: 0x8a2420, pantalon: 0x2c3448 },
    nieve: 0xe4e9ee, roca: 0x3a3a3e, hormigon: 0x7c7a74, acero: 0x4a4e52, mar: 0x2c3e4a, pasto: 0x8a8460,
    aether: 0x9ad8ff                                                            /* resplandor del cristal y del cañón */
  };

  /* ---- reparto ---- */
  SM.CAST = {
    jugador: 'Teniente Santiago Ríos',             /* Cuerpo Alpino de San Miguel (granaderos de montaña) */
    sarmiento: 'General Ildefonso Sarmiento',      /* gobernador militar; da nombre a la Gran Muralla */
    isabel: 'Hermana Isabel de Valdés',            /* Orden de la Cruz; del linaje que da nombre a la península */
    keller: 'Capitán Ernst Keller',                /* observador militar de la Marca de Eisenmark (no es el Keller de Koruna IV) */
    quiroga: 'Teniente Elena Quiroga',             /* ingeniera del cristal, Zapadores de Argentum */
    lenz: 'Capitán Lenz',                          /* Artillería de la Fe */
    volkov: 'Sargento Mikhail Volkov',             /* volskayano a sueldo de Zheng-Hua: mini jefe */
    gao: 'Almirante Gao Renshu',                   /* Zheng-Hua, Operación Dragón del Mar Oriental */
    radio: 'SEÑALES · TORRE SAN GABRIEL'
  };

  /* ---- armas del jugador (1899: fusil de cerrojo de cinco tiros, revólver; la ametralladora es de posición) ---- */
  SM.ARMAS = {
    rifle: { n: 'Argentum Mod. 91 «Ríos»', mag: 5, max: 5, reserve: 60, cd: 0.6, dmg: 52, reload: 2.3, fov: 4 },
    revolver: { n: 'Revólver Ordóñez Mod. 95', mag: 6, max: 6, reserve: 30, cd: 0.32, dmg: 30, reload: 2.0, fov: 3 },
    granadas: 3
  };

  /* ---- plano del mapa (metros). x+ = este (mar), x- = oeste (cordillera), z- = norte (estepa), z+ = sur (península).
     El valle del bastión está centrado en (0,0). y = altura del terreno, salvo que se indique. ---- */
  SM.MAPA = {
    tam: 1600,                         /* lado del terreno */
    mar_x: 430,                        /* desde acá al este: playa y bahía */
    cordillera_x: -380,                /* desde acá al oeste: montaña */
    muralla: { z: -260, x0: -420, x1: 380, costa: { x: 380, z0: -260, z1: 220 }, puerta: [0, -260] },
    pts: {
      /* Cinturón I · La Gran Muralla */
      puerta_norte: [0, -260], torre_miguel: [369, -262], torre_barbara: [150, -247], bahia_desembarco: [560, 60],
      muralla_este: [380, -20], trinchera_norte: [0, -330], estepa: [0, -560], salinas: [260, -620],
      /* Cinturón II · Los Fuertes de Acero */
      fuerte_n: [0, -140], fuerte_e: [170, -20], fuerte_o: [-170, -60], torre_santiago: [-60, -170], torre_jorge: [230, -130],
      tunel_n: [0, -120], tunel_e: [150, -20], tunel_o: [-150, -55],
      /* Cinturón III · El Reino Subterráneo (interior bajo la cordillera) */
      portal_reino: [-230, 40], mando_inmaculada: [-120, 160], torre_gabriel: [40, 120], galeria_antigua: [-330, 90], camara_cristal: [-380, 150],
      canon_martin: [-300, 120, 62], ascensor_canon: [-290, 110], bunker_sarmiento: [-250, 60],
      paso_valdes: [-520, 260], puerto_valdes: [520, 240], posiciones_avanzadas: [-80, -420],
      /* el corredor */
      torre_rafael: [-60, 290], estacion_sur: [-40, 520], corredor: [-40, 400], relevo_caballeria: [-320, 560],
      /* jugador */
      inicio: [-20, -230]
    }
  };

  /* ---- fases (un sector por fase; el mundo muestra/oculta lo que no hace falta) ---- */
  SM.FASES = [
    { id: 'muralla', n: 'I · La Gran Muralla', hora: 'Amanecer', clima: 'niebla',
      obj: 'Resistí el asalto en la Gran Muralla desde la torre San Miguel', pt: 'torre_miguel' },
    { id: 'dragones', n: 'II · Escamas sobre la bahía', hora: 'Media mañana', clima: 'viento',
      obj: 'Llegá a la torre San Jorge y tomá la batería antidracónica de San Jorge', pt: 'torre_jorge' },
    { id: 'fuertes', n: 'III · Los Fuertes de Acero', hora: 'Mediodía', clima: 'nevada',
      obj: 'La muralla cayó: replegate por los túneles y recuperá el fuerte norte', pt: 'fuerte_n' },
    { id: 'reino', n: 'IV · El Reino Subterráneo', hora: 'Tarde', clima: 'interior',
      obj: 'Escoltá a la teniente Quiroga hasta la cámara del cristal', pt: 'camara_cristal' },
    { id: 'martin', n: 'V · El cañón San Martín', hora: 'Ocaso', clima: 'tormenta',
      obj: 'Subí a la cúpula y derribá al Gran Dragón con el San Martín', pt: 'canon_martin' },
    { id: 'corredor', n: 'VI · El último corredor', hora: 'Noche', clima: 'ventisca',
      obj: 'Sostené el corredor ferroviario hasta que llegue el relevo', pt: 'corredor' }
  ];
  SM.CPS = SM.FASES.map(function (f) { return { id: f.id, n: f.n }; });

  /* ---- unidades (docs/SARMIENTO_1899.md §5) ---- */
  SM.REGIMIENTOS = {
    arg: [
      { id: 'linea9', n: 'Regimiento 9.º de Línea', rol: 'infanteria', uni: 'arg_linea_1899' },
      { id: 'alpino', n: 'Cuerpo Alpino de San Miguel', rol: 'asalto', uni: 'arg_granadero' },
      { id: 'cab', n: 'Regimiento de Caballería «Santo Jorge» (catafractos)', rol: 'caballeria', uni: 'arg_catafracto' },
      { id: 'exp', n: 'Exploradores Australes', rol: 'explorador', uni: 'arg_explorador' },
      { id: 'zap', n: 'Zapadores de Argentum', rol: 'zapador', uni: 'arg_zapador' },
      { id: 'art', n: 'Artillería de la Fe', rol: 'artillero', uni: 'arg_artillero' },
      { id: 'draco', n: 'Sección Antidracónica «Escama de Hierro»', rol: 'antidraco', uni: 'arg_antidraco' },
      { id: 'santeros', n: 'Santeros (capellanes) y Orden de la Cruz', rol: 'capellan', uni: 'arg_santero' }
    ],
    zh: [
      { id: 'ej7', n: '7.º Ejército de la Gran Muralla', rol: 'infanteria', uni: 'zh_soldado' },
      { id: 'reg32', n: '32.º Regimiento de Infantería', rol: 'fusilero', uni: 'zh_soldado' },
      { id: 'mar', n: 'Infantería de Marina del Mar Oriental', rol: 'marino', uni: 'zh_marino' },
      { id: 'qipao', n: 'Infantería de élite (Qipao)', rol: 'elite', uni: 'zh_qipao' },
      { id: 'caz', n: 'Cazadragones «Escama Roja»', rol: 'asalto', uni: 'zh_cazadragones' },
      { id: 'drag1', n: '1.ª División de Dragones Celestiales (Jinetes del Dragón)', rol: 'jinete', uni: 'zh_jinete' },
      { id: 'guardia', n: 'Guardia del Emperador', rol: 'guardia', uni: 'zh_guardia' },
      { id: 'monjes', n: 'Monjes Guerreros', rol: 'monje', uni: 'zh_monje' },
      { id: 'of', n: 'Estado Mayor de la Operación', rol: 'oficial', uni: 'zh_oficial' }
    ],
    observadores: [
      { id: 'eis', n: 'Misión militar de la Marca de Eisenmark (Capitán Ernst Keller)', rol: 'observador', uni: 'eis_observador_1899' },
      { id: 'vol', n: 'Voluntarios volskayanos a sueldo de Zheng-Hua (Sargento Volkov)', rol: 'mercenario', uni: 'vol_capote' }
    ]
  };
  SM.ARMAS_SAGRADAS = { /* Armas Sagradas de Aether: sables, katanas y aserradas con filo de Aether; metales de forja antigua */
    tipos: ['Sable de Aether (Argentum)', 'Katana de Aether (Zheng-Hua)', 'Aserrada de zapador'],
    metales: ['Veridio', 'Acero Blanco', 'Mithril de Orun']
  };
  SM.LEMAS = { arg: '«La muralla permanece; el Testigo sostiene la piedra» · «Honor, Fe y Victoria»', mision: '«Aquí, en el fin del mundo, se decide el destino de Aethrion.»' };

  /* ---- diálogos: [quién, texto, segundos] ---- */
  var C = SM.CAST;
  SM.LINEAS = {
    intro: [[C.sarmiento, 'Alpinos de San Miguel. La flota de Zheng-Hua fondeó en la bahía antes del alba. Nadie entra al valle mientras quede uno de nosotros en la muralla.', 6],
      [C.jugador, 'A la torre San Miguel. Las ametralladoras no se quedan solas.', 3.5]],
    muralla_ola: [[C.radio, 'Botes en la playa. Columnas por la estepa. ¡Cinturón uno, fuego a discreción!', 4]],
    muralla_fin: [[C.lenz, '¡Escamas sobre la bahía! Traen dragones del pacto. Teniente, la batería de San Jorge está muda.', 5]],
    dragones: [[C.jugador, 'Corro a San Jorge. Que alguien me cubra en la cresta.', 3]],
    dragones_fin: [[C.radio, 'Brecha en la muralla, sector puerta norte. Repliegue a los fuertes. Repito: repliegue a los fuertes.', 5]],
    fuertes: [[C.sarmiento, 'Cada fuerte pelea solo si hace falta. Ríos, el fuerte norte es suyo de nuevo o no es de nadie.', 5]],
    fuertes_fin: [[C.quiroga, 'Teniente, el San Martín no tiene núcleo. El cristal sigue abajo, en las galerías viejas. Necesito escolta.', 5.5]],
    reino: [[C.isabel, 'Esto lo levantaron antes de las Coronas. No toquen las inscripciones; recen si quieren, pero no toquen.', 5]],
    reino_cristal: [[C.quiroga, 'Responde. El cristal vibra cuando ellos rugen. Es eso lo que buscaba Zheng-Hua.', 4.5]],
    aurelio: [[C.lenz, 'Núcleo en la cámara. Condensación al cien. Teniente, el disparador es suyo: espere el resplandor.', 5]],
    aurelio_boss: [[C.radio, '¡Un dragón mayor sobre la cordillera! Trae jinete y estandarte. Es el del almirante. Y lo escoltan los Dragones Celestiales.', 4]],
    aurelio_fin: [[C.jugador, 'Cayó. El cielo es nuestro, por ahora.', 3]],
    corredor: [[C.sarmiento, 'Último corredor. El tren de heridos sale por el sur. El relevo de «Santo Jorge» viene por la nieve: hay que darle tiempo.', 6]],
    relevo: [[C.radio, '¡Caballería sobre el flanco! ¡Los catafractos de «Santo Jorge» cargan!', 3.5]],
    fin: [[C.sarmiento, 'El bastión sigue en pie. Que lo estudien los que vengan: así se pelea contra el cielo.', 5]]
  };

  /* ---- documentos (cuaderno del sargento) ---- */
  SM.DOCS = {
    orden: { t: 'Orden del día · Distrito Militar de Sarmiento', x: 'La fortaleza queda declarada zona inexpugnable. Ninguna galería se abre sin orden del gobernador.' },
    zh_carta: { t: 'Carta de un marino de Zheng-Hua', x: 'Dicen que bajo la montaña hay piedra que canta. El almirante promete que con ella nuestros dragones nunca más tendrán miedo del trueno.' },
    inscripcion: { t: 'Inscripción de la galería antigua', x: 'Una figura humana y un dragón con las manos y las garras sobre el mismo cristal. Debajo, un sello de la tercera Corona: los Santuarios.' },
    quiroga: { t: 'Notas de la teniente Quiroga', x: 'El cristal no es combustible: es un diapasón. Entra en resonancia con la voz de los dragones. Por eso el cañón los encuentra en la niebla.' },
    parte: { t: 'Parte de la batería San Jorge', x: 'Tres piezas de 75 en montaje alto, munición de fragmentación. Contra un dragón con escamas viejas, apuntar a las alas, nunca al pecho.' },
    isabel: { t: 'Cuaderno de la hermana Isabel de Valdés', x: 'No todos los dragones vienen con ellos. Algunos bajan solos, atraídos por el cristal, y muerden a cualquiera. El Hacedor no hizo un solo tipo de bestia.' }
  };

  SM.DOCS.keller = { t: 'Informe del capitán Keller a Kronstadt', x: 'Argentum pelea contra el cielo con hormigón y fe. Recomiendo a la Marca estudiar esta fortaleza: el próximo siglo será de dragones y de cañones.' };
  SM.DOCS.volkov = { t: 'Contrato de Mikhail Volkov', x: 'Paga doble en oro de Zheng-Hua. Cláusula: el contratado no responde por lo que hagan los dragones salvajes.' };

  /* ---- referencias visuales (no se cargan en el juego: recursos/referencias/sarmiento/) ---- */
  SM.REF = 'recursos/referencias/sarmiento/LEEME.md';
  console.info('[SM] sm_datos listo');
})();
