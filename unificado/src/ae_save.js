/* AE_SAVE · guardado unificado de Aethrion (versión 1).
   Un solo JSON en localStorage['aethrion_save_v1'] con versión. Migra las claves viejas (nilo_gfx, nilo_high,
   nilo_touch37, ps2fog20, aimode20, tokovsky21, cielo23, …) y las sigue espejando, porque el motor las lee tal cual.
   Opciones globales (detalle, sensibilidad, volumen, controles): se escriben acá y se aplican a las claves del motor
   antes de arrancar cualquier modo (AE_SAVE.apply), así valen para todos los modos. Al salir (AE_SAVE.pull) se leen de vuelta. */
(function () {
  'use strict';
  if (window.AE_SAVE) return;
  var KEY = 'aethrion_save_v1', VER = 1;
  /* clave vieja de «misión terminada» -> id de misión del launcher */
  var LEGACY_DONE = { tokovsky21: '11', cielo23: '12', quedaron25: '13', bastion26: '14', fiordo28: '15', nachtfall30: '16', golfo32: '17',
    martillo38: '18', rompeolas_vgai: '19', rompeolas_v50: '19', bastion_vgai: '20', bastion_v50: '20', doslunas21: '21' };
  /* puntos de control viejos -> misión */
  var LEGACY_CP = { cielo23cp: '12', quedaron25cp: '13', bastion26cp: '14', fiordo28cp: '15', nachtfall30cp: '16', golfo32cp: '17', martillo38cp: '18',
    rompeolas_vgai_cp: '19', bastion_vgai_cp: '20', doslunas21cp: '21' };
  var GKEYS = ['q', 'res', 'part', 'detail', 'fov', 'sens', 'vol', 'fog', 'bright', 'sat', 'shk', 'fx', 'fps', 'music', 'cap', 'aa', 'sh', 'tf', 'tq', 'cd', 'cv'];
  /* presets de calidad (copia de PRE de src/v32.js y de la base) */
  var PRE = {
    ultrabaja: { res: .35, part: .2, detail: 0, fog: .6, cap: 30, aa: 1, sh: 0, tf: 0, tq: .5, cd: 16, cv: .5, fx: 0 },
    baja: { res: .5, part: .4, detail: 0, fog: .8, cap: 30, aa: 1, sh: 0, tf: 1, tq: .5, cd: 24, cv: .75, fx: 0 },
    media: { res: .65, part: .8, detail: 1, fog: 1, cap: 0, aa: 1, sh: 1, tf: 2, tq: 1, cd: 24, cv: 1, fx: 1 },
    alta: { res: .75, part: 1, detail: 1, fog: 1, cap: 0, aa: 1, sh: 1, tf: 4, tq: 1, cd: 24, cv: 1, fx: 1 },
    ultra: { res: 1, part: 1.4, detail: 2, fog: 1.3, cap: 0, aa: 1, sh: 1, tf: 4, tq: 1, cd: 24, cv: 1.25, fx: 1 },
    extrema: { res: 1, part: 1.6, detail: 2, fog: 1.5, cap: 0, aa: 1.5, sh: 1, tf: 8, tq: 1, cd: 24, cv: 1.5, fx: 1 }
  };
  var ls = null;
  try { ls = window.localStorage; ls.getItem('x'); } catch (e) { ls = null; }
  var mem = {};
  function rd(k) { try { return ls ? ls.getItem(k) : (k in mem ? mem[k] : null); } catch (e) { return null; } }
  function wr(k, v) { try { if (ls) ls.setItem(k, v); else mem[k] = v; } catch (e) { mem[k] = v; } }
  function jp(s, d) { try { var o = JSON.parse(s); return o == null ? d : o; } catch (e) { return d; } }

  function blank() {
    return { v: VER, created: Date.now(), opts: { q: 'alta', res: .75, part: 1, detail: 1, fov: 65, sens: 1, vol: .8, music: 1, fog: 1, fps: 0,
      touch: {}, ps2fog: null, aimode: null, diff: 'normal' },
      campaign: { done: {}, cp: {}, cpMax: {}, last: null, stats: {} }, ops: { bf: { map: 17, faction: 'volkskaya', cls: 'assault', size: 8 }, bs: { n: 16, diff: 'normal', map: 21 }, ba: { n: 16, diff: 'normal', map: 21 } },
      high: 0, migrated: [] };
  }
  var D = null;
  function load() {
    D = jp(rd(KEY), null);
    if (!D || typeof D !== 'object') D = blank();
    var B = blank();
    for (var k in B) if (D[k] === undefined) D[k] = B[k];
    for (var k2 in B.opts) if (D.opts[k2] === undefined) D.opts[k2] = B.opts[k2];
    if (!D.campaign || typeof D.campaign !== 'object') D.campaign = B.campaign;
    for (var k4 in B.campaign) if (D.campaign[k4] === undefined) D.campaign[k4] = B.campaign[k4];
    if (!D.ops || typeof D.ops !== 'object') D.ops = B.ops; for (var k3 in B.ops) if (!D.ops[k3]) D.ops[k3] = B.ops[k3];
    if (D.v < VER) D.v = VER;
    migrate();
  }
  function save() { D.updated = Date.now(); wr(KEY, JSON.stringify(D)); }

  /* migración: lee las claves viejas una vez y las incorpora (sin borrarlas: el motor las usa) */
  function migrate() {
    var m = D.migrated, did = false;
    function once(tag, fn) { if (m.indexOf(tag) >= 0) return; try { fn(); } catch (e) { } m.push(tag); did = true; }
    once('gfx', function () { var g = jp(rd('nilo_gfx'), null); if (g) for (var i = 0; i < GKEYS.length; i++) if (g[GKEYS[i]] !== undefined) D.opts[GKEYS[i]] = g[GKEYS[i]]; });
    once('high', function () { D.high = Math.max(D.high | 0, parseInt(rd('nilo_high') || '0', 10) || 0); });
    once('touch', function () { var t = jp(rd('nilo_touch37'), null); if (t) D.opts.touch = t; });
    once('misc', function () { var a = rd('ps2fog20'); if (a) D.opts.ps2fog = a; var b = rd('aimode20'); if (b) D.opts.aimode = b; });
    once('done', function () { for (var k in LEGACY_DONE) if (rd(k) === '1') D.campaign.done[LEGACY_DONE[k]] = 1; });
    once('cp', function () { for (var k in LEGACY_CP) { var v = rd(k); if (v != null && v !== '') D.campaign.cpMax[LEGACY_CP[k]] = v; } });
    /* guardados con la migración vieja: campaign.cp tenía el punto más lejano alcanzado; ahora cp es lo que ELIGIÓ el jugador (default «desde el principio») y lo alcanzado va en cpMax */
    once('cp2', function () { for (var k in D.campaign.cp) if (D.campaign.cpMax[k] == null) D.campaign.cpMax[k] = D.campaign.cp[k]; D.campaign.cp = {}; });
    if (did) save();
  }
  /* relee las claves viejas (misiones que terminaron dentro de un modo) */
  function pull() {
    var g = jp(rd('nilo_gfx'), null);
    if (g) for (var i = 0; i < GKEYS.length; i++) if (g[GKEYS[i]] !== undefined) D.opts[GKEYS[i]] = g[GKEYS[i]];
    var t = jp(rd('nilo_touch37'), null); if (t) D.opts.touch = t;
    var a = rd('ps2fog20'); if (a) D.opts.ps2fog = a; var b = rd('aimode20'); if (b) D.opts.aimode = b;
    D.high = Math.max(D.high | 0, parseInt(rd('nilo_high') || '0', 10) || 0);
    for (var k in LEGACY_DONE) if (rd(k) === '1') D.campaign.done[LEGACY_DONE[k]] = 1;
    for (var k2 in LEGACY_CP) { var v = rd(k2); if (v != null && v !== '') D.campaign.cpMax[LEGACY_CP[k2]] = v; }
    save();
  }
  /* escribe las opciones globales en las claves que lee el motor */
  function apply() {
    var g = jp(rd('nilo_gfx'), {}), o = D.opts;
    for (var i = 0; i < GKEYS.length; i++) if (o[GKEYS[i]] !== undefined && o[GKEYS[i]] !== null) g[GKEYS[i]] = o[GKEYS[i]];
    wr('nilo_gfx', JSON.stringify(g));
    if (o.touch && Object.keys(o.touch).length) { var t = jp(rd('nilo_touch37'), {}); for (var k in o.touch) t[k] = o.touch[k]; wr('nilo_touch37', JSON.stringify(t)); }
    if (o.ps2fog) wr('ps2fog20', o.ps2fog); if (o.aimode) wr('aimode20', o.aimode);
    if (D.high) { var h = parseInt(rd('nilo_high') || '0', 10) || 0; if (D.high > h) wr('nilo_high', String(D.high)); }
    for (var d in LEGACY_DONE) if (D.campaign.done[LEGACY_DONE[d]]) wr(d, '1');
  }
  function setQuality(q) {
    if (!PRE[q]) return; var o = D.opts; o.q = q; for (var k in PRE[q]) o[k] = PRE[q][k]; save();
  }
  /* orden de la campaña (02_CAMPANA §2). 11 = Tokovsky, 21.1 = Varesk sitiada */
  var ORDER = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '11', '10', '12', '13', '14', '15', '16', '17', '19', '18', '20', '21', '21.1', '22'];
  /* siguiente misión: la primera sin terminar DESPUÉS de la última terminada (quien viene de un guardado viejo con 11…21 hechos sigue en 21/1, no vuelve al prólogo) */
  function next() {
    var hi = -1, i;
    for (i = 0; i < ORDER.length; i++) if (D.campaign.done[ORDER[i]]) hi = i;
    for (i = hi + 1; i < ORDER.length; i++) if (!D.campaign.done[ORDER[i]]) return ORDER[i];
    return null;
  }
  function started() { for (var k in D.campaign.done) return true; return !!D.campaign.last; }

  load();
  window.AE_SAVE = {
    KEY: KEY, VERSION: VER, ORDER: ORDER, PRE: PRE, LEGACY_DONE: LEGACY_DONE,
    get data() { return D; }, load: load, save: save, pull: pull, apply: apply, setQuality: setQuality,
    opts: function () { return D.opts; },
    setOpt: function (k, v) { D.opts[k] = v; save(); },
    isDone: function (id) { return !!D.campaign.done[id]; },
    complete: function (id, stats) { D.campaign.done[id] = 1; if (stats) D.campaign.stats[id] = stats; save(); },
    /* punto de control elegido para una misión (string; '' = desde el principio) y el más lejano alcanzado */
    cp: function (id, v) { if (v !== undefined) { if (v === null || v === '') delete D.campaign.cp[id]; else D.campaign.cp[id] = String(v); save(); } return D.campaign.cp[id] == null ? '' : D.campaign.cp[id]; },
    cpMax: function (id) { return D.campaign.cpMax[id] == null ? '' : D.campaign.cpMax[id]; },
    last: function (id) { if (id !== undefined) { D.campaign.last = id; save(); } return D.campaign.last; },
    next: next, started: started,
    reset: function () { D = blank(); save(); }
  };
})();
