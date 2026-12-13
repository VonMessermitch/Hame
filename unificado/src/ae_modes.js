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
