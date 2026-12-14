/* SM · sm_tropas.js · SM.TR — soldados de Argentum, Zheng-Hua, Volskaya y Eisenmark listos para el motor (nivel 23, invierno 1899)
   Viste mkSoldier con UNIFORMES (recursos/uniformes/uniformes_aethrion.js). Si UNIFORMES falta, cae a un mkSoldier liso con aviso.

   API (contrato de sm_datos.js)
     SM.TR.make(rol, opts)        -> {g, rol, fac, uni, def}   soldado suelto (no se agrega a la escena ni al motor)
     SM.TR.ROLES                  -> {clave: {fac, uni, hp, vel, nombre, reg, arma?}}. Claves válidas para `rol`:
                                       · id de regimiento de SM.REGIMIENTOS: linea9 alpino cab exp zap art draco santeros ej7 reg32 mar qipao caz drag1 guardia monjes of eis vol
                                       · 'fac:rol' ('arg:infanteria', 'zh:asalto', 'zh:oficial'…) o rol a secas con opts.fac
                                       · personajes: rios sarmiento isabel keller quiroga lenz volkov gao  (rasgos fijos)
                                       · extras: arg:ametrallador, arg:ceremonia, arg:artillero_gala, arg:husar
     SM.TR.ally(rol, x, z, opts)  -> aliado integrado al motor (objeto de `allies`: sigue al jugador, dispara, recibe daño). opts {nombre, fac}
     SM.TR.enemy(rol, x, z, opts) -> enemigo integrado al motor (objeto de `enemies`: el jugador le dispara, hurt/kill/ragdoll del motor). Fac por defecto 'zh'.
     SM.TR.tick(dt)               -> detecta bajas y emite SM.emit('muerto',{fac,rol}); llamarlo cada cuadro (sm_mision ya tiene tick)
     SM.TR.list                   -> {allies:[], enemies:[]} lo creado por este módulo (para contar oleadas)
     SM.TR.vivos(fac?)            -> cantidad de enemigos vivos creados por SM.TR
     SM.TR.limpiar()              -> quita todo lo creado (al reiniciar fase/checkpoint)
     SM.TR.adaptador              -> {enemies(), allies(), detail()} acceso directo a las listas del motor
   opts comunes: seed, nieve (por defecto true en invierno), desgaste, arma, nombre, escala, hp (multiplicador), detail
   Material propio por soldado: el frenesí/tinte del motor sólo afecta a quien corresponde. */
(function () {
  'use strict';
  window.SM = window.SM || {}; var SM = window.SM, TR = SM.TR = SM.TR || {};
  var list = TR.list = { allies: [], enemies: [] }, nid = 0;
  function warn(k, m) { if (SM.warn) SM.warn(k, m); else try { console.warn('[SM.TR] ' + m); } catch (e) { } }

  /* ---------- roles ---------- */
  var ROLES = TR.ROLES = {};
  var HP = { infanteria: 45, fusilero: 45, asalto: 70, explorador: 40, zapador: 55, artillero: 45, antidraco: 80, capellan: 35, caballeria: 110, marino: 55, elite: 90, jinete: 80, guardia: 130, monje: 110, oficial: 75, observador: 60, mercenario: 70, ametrallador: 60, ceremonia: 45 };
  var VEL = { explorador: 4.2, asalto: 3.6, monje: 4.4, caballeria: 3.4, guardia: 3.0, antidraco: 3.0 };
  function reg(fac, r) { ROLES[r.id] = { fac: fac, uni: r.uni, rol: r.rol, nombre: r.n, reg: r.id, hp: HP[r.rol] || 50, vel: VEL[r.rol] || 3.4 }; ROLES[fac + ':' + r.rol] = ROLES[fac + ':' + r.rol] || ROLES[r.id]; }
  (SM.REGIMIENTOS ? Object.keys(SM.REGIMIENTOS) : []).forEach(function (fac) { SM.REGIMIENTOS[fac].forEach(function (r) { reg(fac === 'observadores' ? (r.id === 'eis' ? 'eis' : 'vol') : fac, r); }); });
  ROLES.eis = ROLES.eis || { fac: 'eis', uni: 'eis_observador_1899', rol: 'observador', nombre: 'Observador de Eisenmark', hp: 60, vel: 3.4 };
  ROLES.vol = ROLES.vol || { fac: 'vol', uni: 'vol_capote', rol: 'mercenario', nombre: 'Voluntario volskayano', hp: 70, vel: 3.4 };
  ROLES['arg:ametrallador'] = { fac: 'arg', uni: 'arg_ametrallador', rol: 'ametrallador', nombre: 'Ametrallador', hp: 60, vel: 3.2 };
  ROLES['arg:ceremonia'] = { fac: 'arg', uni: 'arg_ceremonia_chaco', rol: 'ceremonia', nombre: 'Granadero de ceremonia', hp: 45, vel: 3.2 };
  ROLES['arg:artillero_gala'] = { fac: 'arg', uni: 'arg_artillero_gala', rol: 'artillero', nombre: 'Artillero de gala', hp: 45, vel: 3.2 };
  ROLES['arg:husar'] = { fac: 'arg', uni: 'arg_husar_gala', rol: 'caballeria', nombre: 'Húsar de gala', hp: 80, vel: 3.4 };
  ROLES['arg:elite'] = { fac: 'arg', uni: 'arg_elite', rol: 'asalto', nombre: 'Embozado del Sol de Hierro', hp: 90, vel: 3.5 };
  ROLES['arg:elite_sable'] = { fac: 'arg', uni: 'arg_elite_sable', rol: 'asalto', nombre: 'Embozado del Sol de Hierro (sable)', hp: 85, vel: 3.7 };
  ROLES['arg:elite_oficial'] = { fac: 'arg', uni: 'arg_elite_oficial', rol: 'oficial', nombre: 'Capitán del Sol de Hierro', hp: 110, vel: 3.4 };
  ROLES['vol:tanquista'] = { fac: 'vol', uni: 'vol_tanquista', rol: 'mercenario', nombre: 'Tanquista volskayano', hp: 70, vel: 3.4 };
  var NOMBRADOS = { rios: 'arg', sarmiento: 'arg', isabel: 'arg', quiroga: 'arg', lenz: 'arg', keller: 'eis', volkov: 'vol', gao: 'zh' };
  Object.keys(NOMBRADOS).forEach(function (k) { ROLES[k] = { fac: NOMBRADOS[k], personaje: k, rol: 'personaje', nombre: (SM.CAST && SM.CAST[k]) || k, hp: k === 'volkov' ? 260 : k === 'gao' ? 200 : 120, vel: 3.4 }; });

  function resolve(rol, fac) {
    var d = ROLES[rol] || (fac && ROLES[fac + ':' + rol]) || ROLES['arg:' + rol] || ROLES['zh:' + rol];
    if (!d) { warn('rol:' + rol, 'rol desconocido «' + rol + '», uso infantería'); d = ROLES[(fac || 'arg') === 'zh' ? 'ej7' : 'linea9'] || { fac: fac || 'arg', uni: 'arg_linea_1899', hp: 45, vel: 3.4 }; }
    return d;
  }
  function nieveDef() { return true; }

  /* ---------- make ---------- */
  TR.make = function (rol, opts) {
    opts = opts || {}; var d = resolve(rol, opts.fac), U = window.UNIFORMES, g, o = {};
    for (var k in opts) o[k] = opts[k]; if (o.nieve === undefined) o.nieve = nieveDef();
    if (U) {
      if (d.personaje) g = U.personaje(d.personaje, o); else g = U.crear(d.uni, o);
    }
    if (!g) {
      warn('sinuni', 'UNIFORMES no disponible: soldado liso');
      g = typeof mkSoldier === 'function' ? mkSoldier({ coat: d.fac === 'zh' ? 0x5a3a26 : 0x3f524a }) : new THREE.Group();
    }
    g.userData.smRol = rol; g.userData.smFac = d.fac;
    return { g: g, rol: d.rol || rol, fac: d.fac, uni: d.uni || d.personaje, def: d };
  };

  /* ---------- integración con el motor ---------- */
  function hasEngine() { return typeof scene !== 'undefined' && typeof enemies !== 'undefined'; }
  function diff() { try { return ({ easy: .8, normal: 1, hard: 1.25 })[difficulty] || 1; } catch (e) { return 1; } }
  TR.enemy = function (rol, x, z, opts) {
    opts = opts || {}; var m = TR.make(rol, { fac: opts.fac || 'zh', seed: opts.seed, nieve: opts.nieve, desgaste: opts.desgaste, arma: opts.arma, escala: opts.escala, detail: opts.detail }), hpm = (opts.hp || 1) * diff(), hp = m.def.hp * hpm, e;
    if (hasEngine() && typeof spawnE === 'function') {
      e = spawnE('sol', x, z);
      var old = e.g, p = old.position; scene.remove(old); try { old.traverse(function (o) { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); }); } catch (er) { }
      m.g.position.set(p.x, p.y, p.z); m.g.rotation.y = old.rotation.y; scene.add(m.g);
      e.g = m.g; e.s = m.g.scale.y; e.hp = e.max = hp; e.sp = m.def.vel * (.9 + Math.random() * .2);
    } else {
      e = { g: m.g, hp: hp, max: hp, s: m.g.scale.y, sp: m.def.vel, t: 0, flash: 0 }; m.g.position.set(x, 0, z);
      if (typeof scene !== 'undefined') scene.add(m.g); else warn('sinmotor', 'sin motor: enemigo creado sin integrar');
    }
    e.sm = true; e.smRol = m.rol; e.smFac = m.fac; e.id = 'SM' + (++nid); e.k8n = m.def.nombre; list.enemies.push(e); return e;
  };
  function mkLabel(name) {
    var lab = null; try { var h = document.getElementById('hud'); if (h) { lab = document.createElement('div'); lab.className = 'nm'; lab.textContent = name; h.appendChild(lab); } } catch (e) { }
    return lab || { style: {} };
  }
  var NOMS = ['Acuña', 'Bustos', 'Carranza', 'Dávalos', 'Echeverría', 'Funes', 'Giménez', 'Herrera', 'Ibarra', 'Juárez', 'Luna', 'Maidana', 'Núñez', 'Ocampo', 'Paz', 'Quiroz', 'Roldán', 'Sosa', 'Tapia', 'Villalba'];
  TR.ally = function (rol, x, z, opts) {
    opts = opts || {}; var m = TR.make(rol, { fac: opts.fac || 'arg', seed: opts.seed, nieve: opts.nieve, desgaste: opts.desgaste, arma: opts.arma, escala: opts.escala, detail: opts.detail });
    var nom = opts.nombre || (m.def.personaje ? m.def.nombre : (m.def.nombre.split(' ')[0] + ' ' + NOMS[nid % NOMS.length]));
    m.g.position.set(x, 0, z); if (typeof scene !== 'undefined') scene.add(m.g);
    var i = list.allies.length % 3, apoyo = m.rol === 'ametrallador' || m.rol === 'zapador';
    var a = { g: m.g, i: i, cd: 1 + Math.random(), t: 0, aim: 0, name: nom, role: apoyo ? 'Apoyo' : 'Fusilero', lab: mkLabel(nom), rel: 0, mag: apoyo ? 30 : 5, ammoT: 30 + Math.random() * 20, hp: (m.def.hp || 100) * (opts.hp || 1) + 20, morale: 1, flankSide: list.allies.length % 2 ? 1 : -1, sm: true, smRol: m.rol, smFac: m.fac, down: 0 };
    if (typeof allies !== 'undefined') allies.push(a); else warn('sinmotor', 'sin motor: aliado creado sin integrar');
    list.allies.push(a); return a;
  };
  var vistos = {};
  TR.tick = function () {
    if (typeof enemies === 'undefined') return;
    for (var i = list.enemies.length - 1; i >= 0; i--) { var e = list.enemies[i]; if (enemies.indexOf(e) < 0) { list.enemies.splice(i, 1); if (SM.emit) SM.emit('muerto', { fac: e.smFac, rol: e.smRol }); } }
  };
  TR.vivos = function (fac) { return list.enemies.filter(function (e) { return !fac || e.smFac === fac; }).length; };
  TR.limpiar = function () {
    list.enemies.forEach(function (e) { try { var i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1); scene.remove(e.g); } catch (er) { } });
    list.allies.forEach(function (a) { try { var i = allies.indexOf(a); if (i >= 0) allies.splice(i, 1); scene.remove(a.g); if (a.lab && a.lab.parentNode) a.lab.parentNode.removeChild(a.lab); } catch (er) { } });
    list.enemies.length = 0; list.allies.length = 0;
  };
  TR.adaptador = { enemies: function () { return typeof enemies !== 'undefined' ? enemies : []; }, allies: function () { return typeof allies !== 'undefined' ? allies : []; }, detail: function () { try { return G.detail; } catch (e) { return 2; } } };
  console.info('[SM] sm_tropas listo · ' + Object.keys(ROLES).length + ' claves de rol');
})();
