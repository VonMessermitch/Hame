/* =========================================================================
   c211/src/c211_datos.js — Capítulo 21/1 «Varesk sitiada» · DATOS
   Documentos de lore, diálogos (prisioneros, civiles, sanidad) y zonas de sonido.
   Sólo datos: la lógica está en c211_ciudad.js / c211_vida.js / c211_sonido.js.
   Coordenadas en metros del mapa XXI (x local sin X21; norte = z negativo).
   ========================================================================= */
(function () {
  'use strict';
  var C = window.C211 = window.C211 || {};

  /* ---------------------------------------------------------------- DOCUMENTOS
     Hilo principal: el asedio de Varesk (2 de septiembre – 19 de octubre de 1922).
     Hilos secundarios: (a) el relojero Anselm Vidrak y su hija Ilka, evacuada antes;
     (b) las órdenes contradictorias sobre las grúas del puerto; (c) los dracos de Eisenmark;
     (d) lo que pasó con el 3.er Batallón de Marina. */
  C.DOCS = [
    { id: 'd01', t: 'Carta sin enviar', f: 'Anselm Vidrak, relojero · calle de los Pescadores 14', d: '2 de septiembre de 1922',
      x: 'Ilka, mi pájaro:\nHoy cerraron el puerto a los barcos de pasajeros. Dicen que es por pocos días. He vendido el reloj de pared del abuelo a un oficial de marina para pagarte el pasaje en el Santa Orsola; sale el jueves desde el Muelle 8. No discutas. La tienda puede esperar; los relojes saben esperar mejor que nadie.\nTu padre, que te quiere más que a la hora exacta.' },
    { id: 'd02', t: 'Bando municipal n.º 31', f: 'Alcaldía de Varesk', d: '9 de septiembre de 1922',
      x: 'Se prohíbe encender luces visibles desde el mar entre la puesta de sol y el alba.\nLos vecinos de los barrios de Pescadores y Curtidores entregarán en la Aduana los carros de mano, bicicletas y animales de tiro que no sean imprescindibles.\nEl pan se repartirá en la Plaza de la Aduana los martes y viernes, una hogaza por cartilla.\nQuien acapare harina o petróleo será juzgado por tribunal militar.' },
    { id: 'd03', t: 'Orden de la Comandancia del Muelle', f: 'Capitán de fragata J. Orlev', d: '21 de septiembre de 1922',
      x: 'A la Compañía de Zapadores del Puerto:\nSe prepararán cargas de demolición en las tres grúas de vapor del Distrito de los Almacenes. NO se volarán sin orden escrita de esta Comandancia.\nLas grúas son el único medio de embarcar la artillería pesada. Mientras quede un cañón en el muelle, las grúas se quedan en pie.' },
    { id: 'd04', t: 'Telegrama interceptado', f: 'Estado Mayor de Veyrn · Sección de Costas', d: '22 de septiembre de 1922',
      x: 'COMANDANCIA MUELLE VARESK STOP VOLAR GRUAS INMEDIATAMENTE STOP NO DEBE QUEDAR NADA UTILIZABLE PARA EL ENEMIGO STOP ARTILLERIA PESADA SE ABANDONA STOP CONFIRMEN EJECUCION STOP\n\n(Anotado a lápiz, otra letra: «¿Y cómo embarcamos a los heridos, genios?»)' },
    { id: 'd05', t: 'Diario de un infante de marina', f: 'Soldado Teo Halvard, 2.ª Compañía, 3.er Batallón', d: '27 de septiembre de 1922',
      x: 'Tercera noche en la Aduana. Desde el balcón se ve la estación entera; cuando el zepelín pasa, las vías brillan como si alguien las hubiera pulido. El sargento Hallmann dice que el viento del norte trae el olor de los dracos antes que el ruido. Yo no huelo nada: sólo carbón y pescado podrido.\nMañana nos mandan a los Curtidores. Nadie quiere ir a los Curtidores.' },
    { id: 'd06', t: 'Registro del puesto de socorro', f: 'Hospital de sangre de la Plaza de la Aduana', d: '3 de octubre de 1922',
      x: 'Ingresos del día: 41 militares, 17 civiles (6 niños).\nVendas de lino: quedan para dos días. Morfina: nada.\nSe pide a la tropa que NO traiga más heridos por el callejón de los Curtidores: los camilleros caen antes que los heridos.\nLa enfermera Ruth Kessane solicita, otra vez, una bandera nueva. La anterior la usaron de vendaje.' },
    { id: 'd07', t: 'Parte de inteligencia', f: 'Teniente Mira Oskarde, 2.ª Sección de Información', d: '5 de octubre de 1922',
      x: 'Los dracos de Eisenmark NO responden a señales de banderas ni a silbatos. Los jinetes los guían con la voz y con algo que llevan colgado del cuello: un cilindro de latón que zumba.\nSi el jinete cae, el animal vuela en círculos sobre el último sitio donde comió. Hemos visto tres círculos sobre el matadero de la Carretera de Evacuación.\nRecomiendo no dejar caballos muertos cerca de las posiciones propias.' },
    { id: 'd08', t: 'Lista de embarque (borrador)', f: 'Oficina del puerto · Muelle 8', d: '8 de octubre de 1922',
      x: 'Santa Orsola — salida aplazada.\nPrioridad 1: heridos que puedan sentarse.\nPrioridad 2: mujeres con niños menores de diez años.\nPrioridad 3: personal del telégrafo y del faro.\nPrioridad 4: los demás, si cabe alguien.\n\nVidrak, Ilka (14 años) — EMBARCADA el 4 de septiembre. Vidrak, Anselm — no se presentó.' },
    { id: 'd09', t: 'Carta de un prisionero', f: 'Fusilero Ostap Kirev, Volskaya', d: '10 de octubre de 1922',
      x: 'Querida Mila:\nNos dijeron que Varesk caería en una semana. Han pasado cinco. Los de marina pelean casa por casa y los civiles no se van: les ofrecemos salir por la carretera y prefieren quedarse en sus sótanos.\nAyer un viejo nos tiró una tetera llena de agua hirviendo desde una ventana. Nadie le disparó. Creo que todos pensamos en nuestros padres.' },
    { id: 'd10', t: 'Cartel arrancado (anverso)', f: 'Propaganda de Volskaya', d: 'Sin fecha',
      x: '¡VARESKOS! La Flota del Este no viene a conquistar, viene a liberar.\nEntregad las armas en cualquier puesto con bandera blanca y recibiréis pan, carbón y un salvoconducto.\n\n(Reverso, con carbón: «EL PAN DE VOLSKAYA LLEGA EN BARCOS DE GUERRA»)' },
    { id: 'd11', t: 'Nota en la caja registradora', f: 'Farmacia del Muelle', d: '12 de octubre de 1922',
      x: 'Se llevaron el yodo, el éter, la quinina y el láudano. Dejaron el dinero.\nA quien encuentre esto: en el sótano, detrás de los botes de vaselina, hay vendas limpias. Son para el puesto de la plaza. No para venderlas.\n— M. Doreth, farmacéutica' },
    { id: 'd12', t: 'Orden de repliegue', f: 'Mayor Edvin Strand, 3.er Batallón de Marina', d: '17 de octubre de 1922',
      x: 'El Batallón embarcará por el Muelle 8 en la noche del 19, al ponerse la luna Ámbar.\nLa 2.ª Compañía cubrirá la retirada en el Barrio de los Pescadores hasta las 22:00 y después se replegará por la Plaza de la Aduana, los Curtidores y los Almacenes.\nNo se esperará a ninguna unidad después de la puesta de la Ámbar. Que Dios me perdone esta orden.' },
    { id: 'd13', t: 'Libreta del ferroviario', f: 'Guardagujas Pavel Iresk, Estación Ferroportuaria', d: '14 de octubre de 1922',
      x: 'El último tren de heridos salió el 11 con 300 hombres y 40 en el techo. No volvió.\nHe soldado las agujas del ramal 3 para que ningún blindado entre por las vías desde el túnel. Si alguien lee esto: el andén cubierto aguanta la metralla; el descampado, no.' },
    { id: 'd14', t: 'Mapa con anotaciones', f: 'Puesto de mando de la Fortaleza del Muelle', d: '18 de octubre de 1922',
      x: 'Sobre el plano de Varesk, a lápiz rojo:\n· «MG enemiga — balcón este de la plaza»\n· «Curtidores: NO entrar con columna, sólo de a uno»\n· «Almacenes: blindado Sokol, viene por la calle del depósito»\n· «Carretera costera: curva batida por morteros propios — pedir fuego ANTES de cruzar»\n· Una flecha gruesa hacia el Muelle 8: «ÚLTIMO CONVOY».' },
    { id: 'd15', t: 'Telegrama sin cursar', f: 'Oficina de Telégrafos de Varesk', d: '19 de octubre de 1922',
      x: 'A: Ilka Vidrak, casa de huéspedes Larsa, puerto de Tessal.\nTEXTO: PADRE BIEN STOP TIENDA CERRADA STOP RELOJES PARADOS A LAS DOS Y CUARTO STOP NO VUELVAS HASTA QUE TE ESCRIBA STOP\n\n(Sello: «NO CURSADO — LÍNEA CORTADA»)' },
    { id: 'd16', t: 'Diario del faro', f: 'Farero Lorne Askel', d: '19 de octubre de 1922, 21:40',
      x: 'Apagué el faro por orden militar. Es la primera vez en sesenta años que Varesk queda a oscuras desde el mar.\nLas dos lunas se ven más grandes que nunca. La Ámbar baja rápido. Abajo, en el Muelle 8, cargan a los últimos. Un relojero me dio su reloj de bolsillo para que se lo lleve a su hija si él no llega.\nLo llevo en el bolsillo. Marca las dos y cuarto. No camina.' }
  ];

  /* ---------------------------------------------------------------- DIÁLOGOS */
  C.TALK = {
    preso_eis: [
      ['Fusilero Kirev', 'No me mire así. Yo también quería estar en casa para la siega.'],
      ['Fusilero Kirev', 'El zepelín de Eisenmark vuelve cada media hora sobre la estación. A nosotros tampoco nos avisa: cuando lo oigan, a cubierto bajo el andén.'],
      ['Fusilero Kirev', 'La calle del depósito, en los Almacenes… ahí espera nuestro Sokol. Sin una carga de zapador no pasarán.'],
      ['Fusilero Kirev', 'Los dracos de Eisenmark no obedecen a nadie. Ni a sus jinetes. Si el jinete cae, el bicho se queda dando vueltas.'],
      ['Cabo Morev', '¿Agua? … Gracias. Mi teniente dijo que los de marina no hacen prisioneros. Mintió en eso también.'],
      ['Cabo Morev', 'Por la carretera costera vienen dos compañías más. Si tienen morteros, úsenlos en la curva.'],
      ['Cabo Morev', 'Varesk tenía un reloj en la torre de la Aduana. Nos dijeron que lo usáramos de referencia. Siempre marcaba las dos y cuarto.']
    ],
    preso_vol: [
      ['Marinero de Eisenmark', 'Desembarcamos en los Almacenes con la marea. Nadie nos dijo que la ciudad seguía llena de gente.'],
      ['Marinero de Eisenmark', 'Los cruceros de Kaltfjord esperan fuera del puerto. No entrarán mientras el faro siga en pie.'],
      ['Bootsmann', 'La Fortaleza tiene una entrada por el patio de abastos. La usamos nosotros. Ustedes también podrán.'],
      ['Bootsmann', '¿El último convoy? Nuestros oficiales lo saben. Esperan a que salga para tomar el muelle sin pelear.']
    ],
    guardia: [
      ['Cabo de guardia', 'Prisioneros de la Aduana, mi sargento. Se rindieron cuando cayó la ametralladora.'],
      ['Cabo de guardia', 'Hable con ellos si quiere. Cuentan cosas cuando ven que no les vamos a pegar un tiro.']
    ],
    viejo: [
      ['Don Ruwen', 'No me voy. Esta casa la levantó mi padre con piedra del faro viejo.'],
      ['Don Ruwen', 'Mi nieta embarcó en septiembre. Yo me quedo a cuidar las macetas. Alguien tiene que regarlas.'],
      ['Don Ruwen', 'Si buscan al relojero Vidrak, su tienda está en la esquina. No sale de allí desde que se fue la chica.']
    ],
    vieja: [
      ['Doña Selka', 'Ochenta y un años, muchacho. Vi entrar a los de Eisenmark en el 88 y salir en el 89. Los veré salir otra vez.'],
      ['Doña Selka', 'Váyase por la calle del medio. En la de abajo hay un tirador en el campanario.']
    ],
    oficial_puerto: [
      ['Alférez Lena Bohr', 'Esperen aquí. El Muelle 8 sólo recibe columnas de veinte. Los heridos primero.'],
      ['Alférez Lena Bohr', '¿Infantería de marina? Su batallón embarcó hace una hora. Corran por la carretera costera.'],
      ['Alférez Lena Bohr', 'Tengo trescientos nombres en esta lista y un barco para ciento ochenta. No me pregunte cómo elijo.']
    ],
    madre: [
      ['Mujer con niños', '¿El barco espera? Díganme que el barco espera.'],
      ['Mujer con niños', 'Mi marido estaba en la Aduana, en el telégrafo. ¿Lo ha visto? Alto, con gafas.']
    ],
    medico: [
      ['Doctor Ivar Hesk', '¡Paso, paso! Ese hombre necesita el torniquete antes de un minuto.'],
      ['Doctor Ivar Hesk', 'Si tiene vendas de sobra, déjelas en la caja blanca. Aquí todo sirve.'],
      ['Doctor Ivar Hesk', 'No mire la pila de botas. No mire nada. Siga a su sargento.']
    ],
    enfermera: [
      ['Enfermera Ruth Kessane', 'Sangre de los dos ejércitos en el mismo cubo. Aquí no hay bandos.'],
      ['Enfermera Ruth Kessane', 'Por fin una bandera nueva. La cosimos con dos sábanas del Hotel Adriático.']
    ],
    herido: [
      ['Soldado herido', 'Sargento… ¿llegamos al barco? Dígame que llegamos.'],
      ['Soldado herido', 'No siento la pierna. Mejor. La última vez que la sentí dolía mucho.'],
      ['Soldado herido', 'Lleven esto a mi madre, en Tessal. Es sólo una carta. Se lo pido por favor.']
    ],
    camillero: [
      ['Camillero', '¡Abran paso! ¡Herido grave!'],
      ['Camillero', '¡Al puesto de la plaza! ¡Rápido, que se nos va!']
    ],
    oficial_fort: [
      ['Capitán Orlev', 'Tengo dos órdenes contradictorias sobre las grúas. Cumpliré la que permita embarcar más gente.'],
      ['Capitán Orlev', 'La radio de campaña está en el puesto de mando. Merten sabrá qué hacer con ella.']
    ]
  };

  /* ---------------------------------------------------------------- SONIDO POR ZONAS
     Sólo muestras que YA están en el juego (SND34 / samp34). Cada emisor: [muestra, vol, tono0, tono1,
     intervalo mínimo s, intervalo máximo s, distancia mín m, distancia máx m]. La distancia se usa para colocar la
     fuente alrededor del jugador o del centro de la zona (audio posicional de samp34: volumen y paso bajo
     por distancia) y luego se atenúa por obstáculos entre la fuente y la cámara. */
  C.SND_ZONES = [
    { id: 'calles', name: 'Calles', test: function (x, z) { return x < 120 && z < -170; },
      em: [['ex_far1', 1.0, 0.7, 0.95, 9, 22, 140, 260], ['ex_far2', 1.0, 0.75, 1.0, 11, 26, 150, 280], ['ex_far3', 0.9, 0.7, 0.9, 13, 30, 160, 300],
        ['ametralladora', 0.55, 0.9, 1.05, 16, 40, 120, 210], ['mg15', 0.5, 0.9, 1.0, 20, 46, 130, 220], ['rifle', 0.6, 0.9, 1.05, 6, 15, 90, 180],
        ['amb_wind', 0.45, 0.85, 1.0, 18, 40, 6, 20], ['civil_01', 0.35, 0.95, 1.05, 70, 140, 25, 45]] },
    { id: 'puerto', name: 'Puerto', test: function (x, z) { return z > -170 || (x > 330 && z > -260); },
      em: [['amb_wave', 0.7, 0.9, 1.05, 10, 22, 12, 40], ['amb_river', 0.5, 0.8, 0.95, 14, 30, 8, 24], ['boat', 0.45, 0.8, 1.0, 26, 60, 60, 130],
        ['fs_metal1', 0.55, 0.55, 0.75, 7, 18, 10, 35], ['fs_metal3', 0.5, 0.5, 0.7, 9, 22, 12, 40], ['ld_metal', 0.5, 0.6, 0.8, 12, 28, 14, 45],
        ['ex_water', 0.5, 0.7, 0.9, 30, 70, 90, 180], ['ex_far2', 0.8, 0.7, 0.9, 14, 30, 160, 280]] },
    { id: 'militar', name: 'Zonas militares', test: function (x, z) { return x >= 140 && z <= -170; },
      em: [['tk_idle', 0.4, 0.8, 0.95, 24, 50, 70, 150], ['tr_idle', 0.4, 0.85, 1.0, 22, 46, 50, 120], ['ametralladora', 0.6, 0.9, 1.05, 12, 30, 110, 200],
        ['fs_dirt1', 0.5, 0.9, 1.1, 6, 14, 12, 30], ['fs_dirt3', 0.5, 0.9, 1.1, 8, 16, 12, 30], ['mort_launch', 0.55, 0.9, 1.0, 26, 60, 120, 220],
        ['ex_mort2', 0.7, 0.8, 0.95, 28, 64, 140, 260], ['g_pin', 0.25, 0.9, 1.0, 40, 90, 10, 25]] },
    { id: 'interior', name: 'Dentro de edificios', test: null,
      em: [['amb_wind', 0.32, 0.6, 0.75, 10, 22, 2, 6], ['fs_wood1', 0.45, 0.45, 0.6, 7, 16, 2, 7], ['fs_wood3', 0.45, 0.4, 0.55, 9, 20, 2, 7],
        ['gb_stone1', 0.3, 0.8, 1.0, 16, 36, 3, 8], ['ex_far1', 0.55, 0.55, 0.7, 14, 30, 120, 220]] }
  ];
  /* Sonidos que el prompt pide y NO hay en el repositorio: no se generan; ver docs/C211_AUDIO_FALTANTE.md */
  C.SND_MISSING = [
    ['amb_campanas_lejanas.ogg', 'Campanas de iglesia lejanas, irregulares (toque de alarma)', 'Calles · Pescadores y Plaza de la Aduana'],
    ['amb_perros_ladrando.ogg', 'Perros ladrando a distancia, 2–3 animales', 'Calles · Pescadores, Curtidores'],
    ['amb_gritos_lejanos.ogg', 'Gritos humanos lejanos e ininteligibles (sin idioma reconocible)', 'Calles · todas'],
    ['amb_multitud_civil.ogg', 'Murmullo de multitud asustada, 10–20 voces', 'Muelle 8 y quay del puerto'],
    ['amb_radio_estatica.ogg', 'Radio de válvulas: estática, silbido y código Morse', 'Interiores militares, Fortaleza'],
    ['amb_cristales.ogg', 'Cristales rotos cayendo / pisados', 'Interiores y calles con escaparates'],
    ['amb_madera_cruje.ogg', 'Crujido largo de vigas de madera', 'Interiores (hoy se usa fs_wood con tono grave)'],
    ['amb_gaviotas.ogg', 'Gaviotas', 'Puerto, Almacenes, Muelle 8'],
    ['amb_sirena_barco.ogg', 'Sirena / bocina de vapor', 'Muelle 8, vapor de evacuación'],
    ['amb_cadenas.ogg', 'Cadenas de amarre y de grúa', 'Puerto (hoy se usa fs_metal con tono grave)'],
    ['amb_campana_barco.ogg', 'Campana de barco', 'Puerto'],
    ['vox_ordenes_oficial.ogg', 'Órdenes gritadas de oficiales (idioma ficticio o sin palabras claras)', 'Zonas militares, Fortaleza'],
    ['amb_motor_barco_cerca.ogg', 'Motor de vapor al ralentí, cercano', 'Vapor de evacuación (hoy se usa boat)']
  ];
})();
