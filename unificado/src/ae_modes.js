/* MODES · registro de modos de juego de Aethrion.
   Cada modo es una página HTML propia (su propio motor, sin los módulos de los otros modos). El launcher elige una
   misión (id de data/briefings.json) y navega a la página del modo con ?m=<id>; la página arranca directo en ese nivel. */
(function () {
  'use strict';
  if (window.MODES) return;
  var M = window.MODES = { list: {}, order: [] };
  M.register = function (m) {
    if (!m || !m.id || !m.pagina) throw new Error('MODES.register: falta id o pagina');
    if (M.list[m.id]) throw new Error('MODES.register: modo duplicado ' + m.id);
    M.list[m.id] = m; M.order.push(m.id); return m;
  };
  M.get = function (id) { return M.list[id] || null; };
  M.mission = function (id) { return (window.AE_DATA && AE_DATA.misiones[id]) || null; };
  M.url = function (missionId, cfg) {
    var mis = M.mission(missionId); if (!mis) throw new Error('misión desconocida ' + missionId);
    var mode = M.list[mis.modo]; if (!mode) throw new Error('modo desconocido ' + mis.modo);
    var q = '?m=' + encodeURIComponent(missionId);
    if (cfg && Object.keys(cfg).length) q += '&cfg=' + encodeURIComponent(JSON.stringify(cfg));
    return mode.pagina + q;
  };
  M.launch = function (missionId, cfg) {
    try { if (window.AE_SAVE) { AE_SAVE.apply(); AE_SAVE.last(missionId); } } catch (e) { }
    location.href = M.url(missionId, cfg);
  };
  /* Puntos de control por misión (el mismo orden y valores que los <select id="cpNN"> de cada nivel; el valor viaja en cfg.cp y ae_boot lo aplica).
     La primera opción de cada lista es siempre «desde el principio». Misiones que no figuran acá no tienen puntos de control.
     unificado/tools/test_cps.cjs compara esta tabla con los selects reales de cada modo. */
  M.CPS = {
    '11': { t: "EJERCICIO", o: [["0", "Instrucción completa (con llegada en tren)"], ["1", "I · Las piernas son gratis (movimiento y obstáculos)"], ["2", "II · La disciplina no se negocia"], ["3", "III · Polígono de tiro"], ["4", "IV · Trinchera: recarga, cobertura, granadas, bayoneta"], ["5", "V · Exposición de armas (MP, MG 08, mortero, cañón, pistola)"], ["6", "VI · Vehículos (camión y tanqueta)"], ["7", "VII · Escuadra y órdenes"], ["8", "VIII · La última prueba: Sector Norte"], ["E:truppen", "IIa · Truppenschau · el ejército de la Marca"], ["E:doktrin", "IIb · Offiziersschule · elegí tu doctrina"], ["E:verband", "IVa · Verbandplatz · atender a un herido"], ["E:pionier", "IVb · Pioniere · trinchera por segmentos y sacos"], ["E:mg", "Va · MG-Trupp · MG 08: montar, cinta y sector"], ["E:moerser", "Vb · Mörsergruppe · observador de artillería"], ["E:panzer", "Vc · Panzerpark · E-1, E-2, E-3 y E-4"], ["E:reiter", "VIb · Reiterhof · caballos y carga"], ["E:draken", "VIc · Drachenjäger · antiaérea contra un draco"], ["9", "Exploración libre del campamento"]] },
    '12': { t: "PUNTO DE CONTROL", o: [["0", "0:00 · Embarque en Falkenhorst (misión completa)"], ["1", "0:45 · Despegue"], ["2", "1:40 · Interceptación enemiga (MG 08)"], ["3", "2:40 · Algo viene entre las nubes (dracos y dragón)"], ["4", "3:45 · El objetivo aparece"], ["5", "4:20 · El bombardeo"], ["6", "5:10 · Derribo del cepelín"]] },
    '13': { t: "PUNTO DE CONTROL", o: [["0", "El árbol (misión completa)"], ["1", "El bosque"], ["2", "El granero"], ["3", "Asalto a la granja"], ["5", "Recuperar armamento enemigo"], ["7", "El puente y los búnkeres"], ["9", "Demolición (cronómetro)"]] },
    '14': { t: "PUNTO DE CONTROL", o: [["0", "La ciudad arde (misión completa)"], ["2", "La fachada fortificada"], ["3", "La emboscada"], ["6", "A pie: avenida de los escombros"], ["7", "Edificio de viviendas"], ["8", "Plaza de la catedral"], ["9", "Jardines y puerta del Palacio"], ["10", "Interior del Palacio"]] },
    '15': { t: "PUNTO DE CONTROL", o: [["0", "Rutina en Kaltfjord (misión completa)"], ["3", "Defensa del puerto"], ["4", "Combate contra escoltas"], ["5", "Ataque aéreo"], ["7", "Primer lanzamiento de torpedos"], ["8", "Caos naval en el canal"], ["9", "Segundo ataque: el último torpedo"], ["10", "Última defensa antiaérea"]] },
    '16': { t: "PUNTO DE CONTROL", o: [["0", "Base de cepelines (misión completa)"], ["2", "El salto de emergencia"], ["3", "Reagrupar la escuadra"], ["5", "Las tres antiaéreas"], ["6", "Solicitar refuerzos"]] },
    '17': { t: "PUNTO DE CONTROL", o: [["0", "I · Puesto de Karsk (misión completa)"], ["1", "II · Barranco Sokol"], ["2", "III · Línea de las Tres Cruces"], ["3", "IV · Contraataque de hierro"], ["4", "V · Drovna arde"], ["5", "VI · Puente de Orlov"]] },
    '18': { t: "PUNTO DE CONTROL", o: [["0", "I · Antes del amanecer (misión completa)"], ["1", "II · El muro de varn"], ["2", "III · Las sombras del cielo"], ["3", "IV · Cuervos del norte"], ["4", "V · Falkenbrück"], ["5", "VI · Frust"], ["6", "VII · La bandera sobre falkenbrück"]] },
    '19': { t: "PUNTO DE CONTROL", o: [["0", "I · DESEMBARCO DE DROVNA · 05:20 · Playa norte de Drovna (misión completa)"], ["1", "II · ALMACENES Y MUELLE · 06:10 · Puerto de Drovna"], ["2", "III · TOMA DE DROVNA · 07:15 · Calles de Drovna"], ["3", "IV · RIEL DE TEREK · 08:40 · Vía y estación de Terek"], ["4", "V · LAS TRES CRUCES POR LA ESPALDA · 09:55 · Línea fortificada"], ["5", "VI · BARRANCO SOKOL Y FARO · 11:20 · Barranco, Puesto y Faro de Karsk"]] },
    '20': { t: "PUNTO DE CONTROL", o: [["0", "I · CRESTA ESTE · 05:30 · Cresta este y capilla de Varn (misión completa)"], ["1", "II · COTA 214 · 06:40 · Colina de observación"], ["2", "III · TRINCHERA DEL MURO · 08:00 · Trinchera por el flanco"], ["3", "IV · DEFENSA DE LA COTA · 09:30 · Trinchera tomada"], ["4", "V · MESETA Y MURALLA · 10:50 · Meseta, batería y muralla"], ["5", "VI · CIUDADELA DE FALKENBRÜCK · 12:20 · Playa de vías, plaza y ciudadela"]] },
    '21': { t: "PUNTO DE CONTROL", o: [["0", "I · BARRIO DE LOS PESCADORES (misión completa)"], ["1", "II · PLAZA DE LA ADUANA"], ["2", "III · CALLEJÓN DE LOS CURTIDORES"], ["3", "IV · DISTRITO DE LOS ALMACENES"], ["4", "V · ESTACIÓN FERROPORTUARIA"], ["5", "VI · FORTALEZA DEL MUELLE"], ["6", "VII · CARRETERA DE EVACUACIÓN"], ["7", "VIII · EL ÚLTIMO MUELLE"]] },
    '22': { t: "PUNTO DE CONTROL", o: [["pro", "Prólogo · campamento Koruna IV (misión completa)"], ["A", "A · La Boca de la Montaña"], ["B", "B · La Puerta de los Reyes"], ["C", "C · Los Barrios del Eco"], ["D", "D · La Guardia de Piedra"], ["E", "E · El Lago Negro"], ["F", "F · Los Sepulcros Reales"], ["G", "G · La Cámara del Origen"], ["esc", "Retirada · la ciudad despierta"]] },
    '23': { t: "PUNTO DE CONTROL", o: [["muralla", "I · La Gran Muralla (misión completa)"], ["dragones", "II · Escamas sobre la bahía"], ["fuertes", "III · Los Fuertes de Acero"], ["reino", "IV · El Reino Subterráneo"], ["martin", "V · El cañón San Martín"], ["corredor", "VI · El último corredor"]] },
    '21.1': { t: "PUNTO DE CONTROL", o: [["0", "I · BARRIO DE LOS PESCADORES (misión completa)"], ["1", "II · PLAZA DE LA ADUANA"], ["2", "III · CALLEJÓN DE LOS CURTIDORES"], ["3", "IV · DISTRITO DE LOS ALMACENES"], ["4", "V · ESTACIÓN FERROPORTUARIA"], ["5", "VI · FORTALEZA DEL MUELLE"], ["6", "VII · CARRETERA DE EVACUACIÓN"], ["7", "VIII · EL ÚLTIMO MUELLE"]] }
  };
  M.cps = function (id) { var c = M.CPS[id]; return c ? c : null; };
  var N = function (a, b) { var o = []; for (var i = a; i <= b; i++) o.push(String(i)); return o; };
  M.register({ id: 'campana', nombre: 'Campaña de Eisenmark y de Volskaya/Veyrn', pagina: 'campana.html', misiones: N(1, 20).concat(['if']), descripcion: 'Niveles 1 a 20: prólogo de Okrim, Tokovsky, Eisenmark, Volskaya y Veyrn.' });
  M.register({ id: 'xxi', nombre: 'Las Dos Lunas', pagina: 'xxi.html', misiones: ['21'], descripcion: 'Nivel 21, Varesk.' });
  M.register({ id: 'c211', nombre: 'Capítulo 21/1 · Varesk sitiada', pagina: 'c211.html', misiones: ['21.1'], descripcion: 'Varesk con ciudad viva.' });
  M.register({ id: 'koruna', nombre: 'Koruna IV', pagina: 'koruna.html', misiones: ['22'], descripcion: 'Nivel 22, el Reino de Orun.' });
  M.register({ id: 'sarmiento', nombre: 'El Último Bastión de Sarmiento', pagina: 'sarmiento.html', misiones: ['23'], descripcion: 'Nivel 23, misión especial de 1899: la Gran Muralla de Sarmiento.' });
  M.register({ id: 'battlefield', nombre: 'Battlefield · Conquista', pagina: 'battlefield.html', misiones: ['bf'], descripcion: 'Conquista con bots sobre los mapas 17 y 18.' });
  M.register({ id: 'blacksky', nombre: 'Operation Black Sky', pagina: 'blacksky.html', misiones: ['bs'], descripcion: 'Battle royale sobre Varesk.' });
  /* Black Auferstehung comparte página (y motor) con Black Sky: mismos módulos, otra configuración de partida */
  M.register({ id: 'auferstehung', nombre: 'Black Auferstehung', pagina: 'blacksky.html', misiones: ['ba'], descripcion: 'Battle royale con resurgimiento, engendros y dracos de la Fractura (mapas XXI y XVIII).' });
})();
