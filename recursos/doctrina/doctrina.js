/* ============================================================================
   DOCTRINA · módulo de doctrina por facción (datos + ficha + voces + terreno + percepción)
   Hoy sólo existe DOCTRINA.volskaya (docs/VOLSKAYA_DOCTRINA.md). Para agregar otra facción (Veyrn, cuando el autor pase su
   doctrina) se registra DOCTRINA.facciones.veyrn = { ...mismo contrato... } y se da de alta con DOCTRINA.alta(ent,{fac:'veyrn'}).
   Mientras no exista, Veyrn sigue con la IA actual (AI33 + BRAIN50 / CQ50): este módulo no la toca.

   Reparto del trabajo (decisión del autor: «doctrina por facción»)
     · el cerebro iron-v1 (iron-v1-demo/ai, puente v40/src/aethrion_soldiers.js, BRAIN50) pone la individualidad: personalidad,
       miedo y moral. Acá se lee esa personalidad (si existe) y se la mezcla con la región de leva y las cinco capacidades.
     · la IA táctica (AI33, A33, CQ50) EJECUTA. Esta capa NO la reemplaza: calcula por soldado un pedido (du.cmd) y los
       adaptadores (doctrina_campana.js, doctrina_cq.js) lo aplican envolviendo las funciones existentes.

   Archivos: doctrina.js (este: datos y piezas puras) · doctrina_mando.js (escuadras, órdenes, comunicación, moral, Yunta, LOD)
             doctrina_campana.js (AI33 y A33) · doctrina_cq.js (Battlefield).
   ============================================================================ */
(function (g) {
  'use strict';
  if (g.DOCTRINA) return;
  var D = g.DOCTRINA = {
    version: 'doctrina.1', on: true, facciones: {}, units: [], sqs: [], cola: [], t: 0, motor: null, ev: {}, qa: {}, cfg: {}, log: [],
    stats: { altas: 0, bajas: 0, voces: {}, vocesDrop: 0, ordenes: 0, ordenesPerdidas: 0, ordenesAck: 0, relevos: 0, arengas: 0, falsas: 0, investigan: 0,
      sinMun: 0, tiroVacio: 0, pedidosMun: 0, trasfMun: 0, cargas: 0, cargasNo: 0, aislados: 0, reagrupa: 0, heridos: 0, yunta: { cinta: 0, canon: 0, busca: 0 }, msg: { voz: 0, silbato: 0, enlace: 0 } },
    perf: { ms: 0, max: 0, n: 0, unidades: 0, escuadras: 0, sum: 0, cuadros: 0 }
  };
  var min = Math.min, max = Math.max, hyp = Math.hypot, exp = Math.exp, abs = Math.abs;
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  D.cl = cl;
  function hash(s) { var h = 2166136261 >>> 0; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
  function mulb(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  D.hash = hash; D.rngDe = function (s) { return mulb(hash(s)); };
  D.rnd = function () { return typeof g.R === 'function' ? g.R() : Math.random(); };

  /* ======================================================================== VOLSKAYA: datos */
  var V = D.facciones.volskaya = {
    id: 'volskaya', nombre: 'Imperio de Volskaya',
    lema: 'El trono es del Emperador; el acero, del pueblo.',
    institucion: 'Departamento Imperial de Instrucción de la Línea', apodoInstitucion: 'el Ostrog',
    manual: 'Cartilla del Combatiente de la Línea (rev. 1921 E. H.)',
    capacidades: ['disciplina', 'experiencia', 'percepcion', 'resistencia', 'valor'],
    estados: ['sereno', 'alerta', 'nervioso', 'bajo fuego', 'asustado', 'resuelto', 'exhausto', 'desmoralizado', 'heroico'],
    /* regiones de leva (tabla de la ficha). cap = ajustes a las cinco capacidades; pers = ajustes a la personalidad;
       slope = costo de pendiente (1 = normal); frio = costo del frío (1 = normal); ear = multiplicador de oído; pref = terrenos que busca */
    regiones: {
      coronas: { nombre: 'Coronas', donde: 'montañas del sur, ruinas de las Cuatro Coronas', cap: { resistencia: .12, valor: .05, disciplina: .02 }, pers: { terquedad: .28, prudencia: .0, iniciativa: .0 },
        slope: .55, frio: .7, ear: 1, eye: 1.04, pref: { roca: 1.0, altura: 1.0, trinchera: .35, edificio: .1, bosque: .2, abierto: -.6 },
        nombres: ['Kovan', 'Moroz', 'Varsk', 'Dresk', 'Brann', 'Tolvek'] },
      orm: { nombre: 'Taiga de Orm', donde: 'norte, etnia ormí', cap: { percepcion: .1, resistencia: .08, disciplina: .0 }, pers: { prudencia: .24, iniciativa: .16, terquedad: .05 },
        slope: 1, frio: .45, ear: 1.3, eye: 1, pref: { bosque: .9, roca: .5, trinchera: .4, edificio: .2, altura: .2, abierto: -.6 },
        nombres: ['Ivrin', 'Teska', 'Orvi', 'Saaren', 'Lyhko'] },
      llano: { nombre: 'Llano de Ostrog', donde: 'centro industrial', cap: { disciplina: .17, resistencia: .0, valor: .0 }, pers: { camaraderia: .18, prudencia: .05, iniciativa: -.08, terquedad: .1 },
        slope: 1.05, frio: 1, ear: 1, eye: 1, form: 1.25, pref: { trinchera: .9, edificio: .7, roca: .2, bosque: .1, altura: .1, abierto: -.5 },
        nombres: ['Mirov', 'Evgen', 'Arkady', 'Ilya', 'Rostan', 'Velin'] },
      marcas: { nombre: 'Marcas de la Estepa', donde: 'frontera con Ghar-Mor', cap: { percepcion: .06, disciplina: -.13, valor: .03 }, pers: { iniciativa: .3, prudencia: -.05 },
        slope: .95, frio: 1.05, ear: 1.05, eye: 1.1, pref: { bosque: .5, abierto: .0, roca: .3, altura: .3, trinchera: .2, edificio: .2 },
        nombres: ['Maric', 'Kasim', 'Yaruk', 'Temir', 'Ozden'] }
    },
    reparto: { coronas: .34, orm: .16, llano: .34, marcas: .16 },
    rangos: { leva: 'Leva', lineal: 'Lineal', curtido: 'Curtido', pentarca: 'Pentarca', decarca: 'Decarca', teniente: 'Teniente', kentarca: 'Kentarca' },
    apodos: ['el de Orvek', 'Oído Fino', 'el Callado', 'Pies de Hielo', 'el de las Coronas', 'Cuatro Cartuchos', 'el Sereno'],
    /* frases (texto de radio / voz). prio: crit > high > normal > low. Las que no tienen clip grabado salen como texto (ver D.faltanAudio) */
    voces: {
      firmes: { t: ['¡Línea, firmes!', '¡Firmes, la Línea no se rompe!'], p: 'high', gap: 25 },
      tomoEscuadra: { t: ['¡Tomo la escuadra!', '¡Yo tengo la escuadra, a mí!'], p: 'crit', gap: 4 },
      tomoSeccion: { t: ['¡Tomo la sección!', '¡Sección, a mí! Mando yo.'], p: 'crit', gap: 4 },
      yuntaCinta: { t: ['¡Yunta, cinta!', '¡Cinta nueva, ya!'], p: 'high', gap: 6 },
      yuntaCanon: { t: ['¡Yunta, cañón caliente, cambio!', '¡Cambio de cañón!'], p: 'high', gap: 8 },
      yuntaBusca: { t: ['¡Voy por cintas, aguanta!', '¡Cargador a por munición!'], p: 'normal', gap: 10 },
      yuntaListo: { t: ['¡Yunta lista!', '¡Cinta puesta, fuego!'], p: 'normal', gap: 8 },
      sinPeines: { t: ['¡Sin peines!', '¡Sin cartuchos, sin peines!'], p: 'high', gap: 12 },
      pocoPlomo: { t: ['Queda poco plomo, pentarca.', 'Me quedan dos peines.'], p: 'normal', gap: 22 },
      pidoMunicion: { t: ['¡Peines, quien tenga peines!', '¡Necesito munición!'], p: 'normal', gap: 16 },
      daMunicion: { t: ['¡Tomá, que te alcance!', 'Toma estos peines.'], p: 'low', gap: 12 },
      secundaria: { t: ['¡Voy a la pistola!', '¡Fusil seco, saco la pistola!'], p: 'normal', gap: 20 },
      movRoca: { t: ['Movimiento en la roca, izquierda.', 'Movimiento en la roca, derecha.'], p: 'normal', gap: 14 },
      movimiento: { t: ['Algo se mueve al frente.', 'Vi algo, no lo confirmo.'], p: 'low', gap: 14 },
      sonido: { t: ['Oigo algo, pentarca.', 'Ruido adelante, sin identificar.'], p: 'low', gap: 16 },
      falsaAlarma: { t: ['Nada. Era el viento.', 'Falsa alarma, nada.'], p: 'low', gap: 20 },
      contacto: { t: ['¡Contacto al frente!', '¡Enemigo confirmado!'], p: 'high', gap: 10 },
      informeMando: { t: ['Pentarca: contacto informado por el flanco.', 'Me avisan de un contacto cerca.'], p: 'low', gap: 14 },
      levaConmigo: { t: ['¡Leva, conmigo!', '¡Levas, a mi lado, no suelten la línea!'], p: 'high', gap: 18 },
      baja: { t: ['¡Hombre caído!', '¡Baja en la escuadra!'], p: 'high', gap: 8 },
      herido: { t: ['¡Herido! ¡Cúbranlo!', '¡Camarada herido, cubran!'], p: 'high', gap: 10 },
      protegeHerido: { t: ['¡Yo lo cubro!', '¡Cuidamos al herido!'], p: 'normal', gap: 12 },
      aislado: { t: ['¡Estoy solo, vuelvo con ustedes!', '¡Perdí la escuadra!'], p: 'normal', gap: 16 },
      reagrupar: { t: ['¡Reagrúpense, a mí!', '¡Escuadra, a mí, ya!'], p: 'high', gap: 12 },
      replegarse: { t: ['¡Repliegue ordenado, atrás!', '¡Atrás, de a dos, cubriendo!'], p: 'high', gap: 14 },
      mantener: { t: ['¡Mantengan la posición!', '¡Aquí nos quedamos, firmes!'], p: 'normal', gap: 16 },
      defender: { t: ['¡A defender el puesto!', '¡Aquí no se pasa!'], p: 'high', gap: 20 },
      vigila: { t: ['Sin novedad por la izquierda.', 'Vigilo el frente, todo quieto.'], p: 'low', gap: 24 },
      patrulla: { t: ['Patrulla, en fila, ojo al flanco.'], p: 'low', gap: 24 },
      reconoce: { t: ['Salgo a reconocer, cubran.', 'Voy a ver qué hay adelante.'], p: 'normal', gap: 20 },
      pedirApoyo: { t: ['¡Pedimos apoyo, nos aprietan!', '¡Apoyo al decarca, ahora!'], p: 'high', gap: 18 },
      acudeApoyo: { t: ['¡Vamos a ayudarlos!', '¡Apoyo en camino!'], p: 'normal', gap: 18 },
      refuerzos: { t: ['¡Esperen refuerzos, aguanten!', '¡Refuerzos llegando, resistan!'], p: 'normal', gap: 20 },
      reabastece: { t: ['¡A reponer cartuchos!', '¡Reabastecer, rápido!'], p: 'normal', gap: 20 },
      carga: { t: ['¡Bayoneta, a la línea! ¡Adelante!', '¡Calen bayonetas! ¡Carga!'], p: 'crit', gap: 30 },
      arenga: { t: ['¡Por la Línea, hijos del pueblo!', '¡La Línea no se rompe! ¡Firmes!'], p: 'crit', gap: 25 },
      cae: { t: ['¡Mataron al teniente!', '¡Cayó el pentarca!'], p: 'crit', gap: 5 },
      exhausto: { t: ['No doy más, pentarca.', 'Necesito un respiro.'], p: 'low', gap: 40 },
      comunicacionPerdida: { t: ['¡No me llegan órdenes! ¡Sigo con la última!', '¡Sin enlace, mantengo lo último!'], p: 'normal', gap: 30 },
      relevo: { t: ['¡Relevo en la línea!', '¡Aquí los relevamos!'], p: 'low', gap: 30 }
    },
    ordenes: {
      mantener: { dur: 60, txt: 'Mantener posición' }, reagrupar: { dur: 25, txt: 'Reagruparse' }, seguir: { dur: 120, txt: 'Seguir al oficial' },
      defender: { dur: 90, txt: 'Defender' }, patrullar: { dur: 45, txt: 'Patrullar' }, reconocer: { dur: 30, txt: 'Reconocer' },
      pedir_apoyo: { dur: 35, txt: 'Pedir apoyo' }, replegarse: { dur: 28, txt: 'Replegarse' }, esperar_refuerzos: { dur: 45, txt: 'Esperar refuerzos' },
      reabastecer: { dur: 40, txt: 'Reabastecerse' }, proteger_heridos: { dur: 35, txt: 'Proteger heridos' }, carga: { dur: 8, txt: 'Carga a la bayoneta' },
      acudir: { dur: 40, txt: 'Acudir en apoyo' }
    },
    canales: { voz: { r: 34, demora: .35, perdida: .04 }, silbato: { r: 130, demora: .6, perdida: .09 }, enlace: { v: 6, base: 1.6, perdida: .12 } },
    yunta: { calorMax: 12, calorTiro: .13, enfria: .8, calorCambio: 10, tCinta: 2.8, tCanon: 4 },
    /* costos y efectos por terreno (multiplican la velocidad; ver D.terreno) */
    terrenos: {
      abierto: { vel: 1, vista: 1, oido: 1, cuerpo: .0 }, bosque: { vel: .86, vista: .6, oido: .9, cuerpo: .12 }, edificio: { vel: .82, vista: .75, oido: .7, cuerpo: .2 },
      trinchera: { vel: .72, vista: .85, oido: 1, cuerpo: .3 }, roca: { vel: .78, vista: 1.08, oido: 1, cuerpo: .22 }, altura: { vel: .8, vista: 1.2, oido: 1.05, cuerpo: .1 }
    }
  };

  /* ======================================================================== ficha del soldado */
  function pickRegion(r) { var x = r(), s = 0, k; for (k in V.reparto) { s += V.reparto[k]; if (x <= s) return k; } return 'llano'; }
  var NOMBRE_REGION = {}; (function () { for (var k in V.regiones) V.regiones[k].nombres.forEach(function (n) { NOMBRE_REGION[n.toLowerCase()] = k; }); })();
  D.regionDe = function (nombre) { var w = String(nombre || '').split(/\s+/); for (var i = w.length - 1; i >= 0; i--) { var k = NOMBRE_REGION[w[i].toLowerCase()]; if (k) return k; } return null; };
  var RANGO_CAP = {
    leva: { disciplina: -.06, experiencia: -.06, valor: -.03 }, lineal: { experiencia: .2, disciplina: .04 },
    curtido: { experiencia: .5, disciplina: .18, valor: .15, percepcion: .1, resistencia: .06 },
    pentarca: { disciplina: .15, experiencia: .3, valor: .08, percepcion: .05 }, decarca: { disciplina: .2, experiencia: .38, valor: .1, percepcion: .06 },
    teniente: { disciplina: .22, experiencia: .4, valor: .12, percepcion: .06 }, kentarca: { disciplina: .25, experiencia: .5, valor: .14 }
  };
  /* crearFicha: determinista por (nombre, semilla): la personalidad es persistente (el mismo soldado es el mismo en todas las partidas) */
  D.crearFicha = function (o) {
    o = o || {};
    var sem = o.semilla !== undefined ? o.semilla : (o.nombre || 'anon') + '|' + (o.nivel || 0), r = D.rngDe(sem), reg = o.region || D.regionDe(o.nombre) || pickRegion(r);
    var R = V.regiones[reg], rango = o.rango || (o.curtido ? 'curtido' : r() < .3 ? 'leva' : 'lineal'), cap = {}, base = { disciplina: .36, experiencia: .14, percepcion: .4, resistencia: .46, valor: .42 };
    var rc = RANGO_CAP[rango] || {};
    V.capacidades.forEach(function (k) { cap[k] = cl(base[k] + (rc[k] || 0) + (R.cap[k] || 0) + (r() - .5) * .22, .03, .99); });
    var pers = { prudencia: cl(.45 + (R.pers.prudencia || 0) + (r() - .5) * .5, 0, 1), iniciativa: cl(.42 + (R.pers.iniciativa || 0) + (r() - .5) * .5, 0, 1), camaraderia: cl(.5 + (R.pers.camaraderia || 0) + (r() - .5) * .5, 0, 1),
      terquedad: cl(.4 + (R.pers.terquedad || 0) + (r() - .5) * .5, 0, 1), nervio: cl(.45 + (cap.valor - .4) * .6 + (r() - .5) * .35, 0, 1) };
    /* mezcla con el cerebro iron-v1 si existe (personalidad Aethrion: disciplina / agresión / tolerancia al estrés) */
    var ps = o.brain && o.brain.personality;
    if (ps) { try { var d = ps.get('discipline'), a = ps.get('aggression'), t = ps.get('stressTolerance'); if (d >= 0) cap.disciplina = cl(cap.disciplina * .7 + d * .3, .03, .99); if (a >= 0) pers.iniciativa = cl(pers.iniciativa * .7 + a * .3, 0, 1); if (t >= 0) pers.nervio = cl(pers.nervio * .65 + t * .35, 0, 1); } catch (e) { } }
    var nm = o.nombre || R.nombres[Math.floor(r() * R.nombres.length)];
    var f = { nombre: nm, region: reg, rango: rango, curtido: rango === 'curtido' || cap.experiencia >= .66, cap: cap, pers: pers, apodo: null, sem: sem, memoria: { resumen: [], bajas: 0, sustos: 0, tiempoFuego: 0, ultimo: '' } };
    if (f.curtido) { var rr = D.rngDe(sem + '|apodo'); f.apodo = V.apodos[Math.floor(rr() * V.apodos.length)]; }
    return f;
  };
  /* etiqueta de rango visible (rangos del pentarca para arriba pisan a leva/lineal/curtido) */
  D.etiqueta = function (du) {
    var f = du.fic, rg = du.cargo || (f.curtido ? 'curtido' : f.rango);
    return V.rangos[rg] || 'Lineal';
  };
  D.quien = function (du) { var f = du.fic; return D.etiqueta(du) + ' ' + f.nombre + (f.apodo && f.curtido ? ' ' + f.apodo : ''); };

  /* multiplicadores persistentes de cada soldado (valen para AI33: menor acc = más puntería; menor react = más rápido) */
  D.modulos = function (du) {
    var f = du.fic, c = f.cap, p = f.pers, R = V.regiones[f.region];
    return {
      acc: cl(1.3 - .55 * c.experiencia - .12 * c.disciplina, .72, 1.3),
      react: cl(1.22 - .4 * c.percepcion - .22 * c.experiencia, .7, 1.3),
      ear: cl((.78 + .5 * c.percepcion) * R.ear, .7, 1.8),
      eye: cl((.86 + .3 * c.percepcion) * (R.eye || 1), .8, 1.3),
      cov: cl(.8 + .5 * p.prudencia + .12 * c.experiencia, .75, 1.4),
      adv: cl(.55 + .8 * p.iniciativa - .35 * p.prudencia, .3, 1.5),
      brave: cl(.6 + .5 * c.valor + .2 * c.disciplina, .5, 1.1),
      sup: cl(.55 + .5 * c.disciplina, .5, 1.1)
    };
  };

  /* ======================================================================== terreno */
  var TC = new Map(), TC_T = 0;
  function suelo(x, z) {
    try {
      var lv = typeof level !== 'undefined' ? level : 0;
      if (g.CQ50 && g.CQ50.on && g.CQ50.floor) return g.CQ50.floor(x, z);
      if (lv === 17 && typeof floor17 === 'function' && typeof XL17 !== 'undefined') return floor17(x - XL17, z) || 0;
      if (lv === 18 && typeof floor18 === 'function' && typeof X18 !== 'undefined') return floor18(x - X18, z) || 0;
    } catch (e) { }
    return 0;
  }
  D.suelo = suelo;
  /* categorías: abierto, bosque, edificio (o ruina), trinchera, roca, altura. Heurística sobre la geometría del nivel (obstB cajas, obst/covers círculos). */
  D.terreno = function (x, z) {
    var k = ((x / 4) | 0) + ',' + ((z / 4) | 0), c = TC.get(k); if (c !== undefined && D.t - c.t < 6) return c.v;
    var tall = 0, inside = false, low = 0, trees = 0, rock = false, i, b, dx, dz;
    try {
      for (i = 0; i < obstB.length; i++) {
        b = obstB[i]; dx = abs(x - b.x) - b.hw; if (dx > 7) continue; dz = abs(z - b.z) - b.hd; if (dz > 7) continue;
        if (b.h >= 2.4 && (b.hw >= .6 || b.hd >= .6) && !b.step) { tall++; if (dx < .4 && dz < .4) inside = true; }
        else if (b.h >= .5 && b.h <= 1.7 && dx < 3 && dz < 3) low++;
      }
      for (i = 0; i < obst.length; i++) { b = obst[i]; if (abs(x - b.x) > 9 || abs(z - b.z) > 9) continue; var d = hyp(x - b.x, z - b.z); if (b.r < 1.2 && d < 8) trees++; else if (b.r >= 1.8 && d < b.r + 3) rock = true; }
    } catch (e) { }
    var h0 = suelo(x, z), rg = (suelo(x + 14, z) + suelo(x - 14, z) + suelo(x, z + 14) + suelo(x, z - 14)) / 4, rs = (suelo(x + 3.5, z) + suelo(x - 3.5, z) + suelo(x, z + 3.5) + suelo(x, z - 3.5)) / 4;
    var v = 'abierto';
    if (rs - h0 > .45 || low >= 3) v = 'trinchera'; else if (tall >= 3 || inside) v = 'edificio'; else if (rock) v = 'roca'; else if (h0 - rg > 1.4) v = 'altura'; else if (trees >= 5) v = 'bosque';
    if (TC.size > 5000) TC.clear(); TC.set(k, { v: v, t: D.t });
    D.stats.terr = D.stats.terr || {}; D.stats.terr[v] = (D.stats.terr[v] || 0) + 1;
    return v;
  };
  D.pendiente = function (x, z, hx, hz) { var d = hyp(hx, hz) || 1, ux = hx / d, uz = hz / d; return (suelo(x + ux * 3, z + uz * 3) - suelo(x, z)) / 3; };
  /* ¿frío? niveles nevados (Varnholt, 18 y 20) */
  D.frio = function () { try { var lv = typeof level !== 'undefined' ? level : 0; return lv === 18 || lv === 20 || lv === 22 ? 1 : lv === 17 || lv === 19 ? .35 : 0; } catch (e) { return 0; } };
  /* puntaje del terreno t para el soldado du: preferencia regional + prudencia (el prudente prefiere cuerpo) */
  D.prefTerreno = function (du, t) { var R = V.regiones[du.fic.region], T = V.terrenos[t] || V.terrenos.abierto; return (R.pref[t] || 0) + T.cuerpo * du.fic.pers.prudencia; };

  /* ======================================================================== percepción imperfecta (contactos por soldado) */
  /* Un contacto = {x,z,t,base,conf,src,err}. base: 'conf' | 'sosp' | 'son' | 'info'. La categoría se calcula con la edad:
     confirmado (conf, edad<=3 s) · sospechoso · sonido · informado (info, edad<=14 s) · viejo (todo lo anterior, ya viejo; decae). */
  D.categoria = function (c) {
    var a = D.t - c.t;
    if (c.base === 'conf') return a <= 3 ? 'confirmado' : 'viejo';
    if (c.base === 'info') return a <= 14 ? 'informado' : 'viejo';
    return a <= 10 ? (c.base === 'sosp' ? 'sospechoso' : 'sonido') : 'viejo';
  };
  D.nota = function (du, base, x, z, src, err) {
    var L = du.cont, i, c, best = -1;
    for (i = 0; i < L.length; i++) if (hyp(L[i].x - x, L[i].z - z) < 9 + (err || 0)) { best = i; break; }
    if (best >= 0) {
      c = L[best]; var rk = { viejo: 0, son: 1, sosp: 1, info: 2, conf: 3 };
      if ((rk[base] || 0) >= (rk[c.base] || 0) || D.t - c.t > 2) { c.base = base; c.x = x; c.z = z; c.t = D.t; c.src = src || c.src; c.err = err || 0; }
      else { c.t = max(c.t, D.t - 1); }
      c.conf = 1; return c;
    }
    c = { x: x, z: z, t: D.t, base: base, conf: 1, src: src || null, err: err || 0 }; L.push(c); if (L.length > 6) L.shift();
    return c;
  };
  D.decae = function (du, dt) {
    var L = du.cont, tau = 9 + du.fic.cap.experiencia * 8;
    for (var i = L.length - 1; i >= 0; i--) { var c = L[i], a = D.t - c.t; c.conf = a <= 3 ? 1 : exp(-(a - 3) / tau); if (c.conf < .08 || a > 60) L.splice(i, 1); }
  };
  D.mejorContacto = function (du, minConf) {
    var L = du.cont, b = null, s = -1;
    for (var i = 0; i < L.length; i++) { var c = L[i], k = D.categoria(c), w = (k === 'confirmado' ? 4 : k === 'informado' ? 2.4 : k === 'sospechoso' || k === 'sonido' ? 1.6 : 1) * c.conf; if (w > s && c.conf >= (minConf || .1)) { s = w; b = c; } }
    return b;
  };
  /* oír: rango efectivo de un ruido de intensidad 'loud' (m) para este soldado; el terreno y la región modifican el oído */
  D.rangoOido = function (du, loud) { var T = V.terrenos[du.ter || 'abierto'] || V.terrenos.abierto; return (loud || 20) * D.modulos(du).ear * T.oido; };

  /* ======================================================================== voces y avisos */
  var QUIEN_LAST = -99, LINEA_LAST = -99;
  /* señales para la animación (docs/MRAE.md, tanda 10): e.gesto = {k, n}, e.aviso = {dir, compa, n} */
  var GN = 0, GESTOS = { mantener: 'alto', defender: 'alto', esperar_refuerzos: 'alto', reagrupar: 'ami', seguir_oficial: 'conmigo', patrullar: 'adelante', reconocer: 'adelante', carga: 'adelante', replegarse: 'abajo', proteger_heridos: 'abajo', pedir_apoyo: 'silbato', acudir: 'adelante' };
  var AVISOS = { contacto: 1, sonido: 1, movimiento: 1, movRoca: 1, falsaAlarma: 0, baja: 1, herido: 1, aislado: 0, informeMando: 1, pedirApoyo: 1 };
  D.gesto = function (du, k) { if (!du || !du.ent || !k) return; du.ent.gesto = { k: k, n: ++GN }; D.stats.gestos = (D.stats.gestos || 0) + 1; };
  D.gestoOrden = function (de, id, canal) { D.gesto(de, canal === 'silbato' ? 'silbato' : GESTOS[id]); };
  D.aviso = function (du, clave) {
    if (!du || !du.ent || !AVISOS[clave]) return; var dir = du.enX !== undefined && du.dEn < 900 ? { x: du.enX, z: du.enZ } : null, p = du.sq && du.sq.pent && du.sq.pent !== du ? du.sq.pent.ent : null;
    du.ent.aviso = { dir: dir, compa: p, n: ++GN }; D.stats.avisos = (D.stats.avisos || 0) + 1;
  };
  D.decir = function (du, clave, o) {
    o = o || {}; var fr = V.voces[clave]; if (!D.on || !fr || !du) return false;
    var t = D.t, pr = fr.p, rank = { crit: 0, high: 1, normal: 2, low: 3 }[pr];
    du.dicho = du.dicho || {};
    if (!o.fuerza && t - (du.dicho[clave] || -99) < (fr.gap || 10)) return false;
    var sqk = du.sq ? du.sq : D, kk = (sqk.dichoSq = sqk.dichoSq || {});
    if (!o.fuerza && rank > 0 && t - (kk[clave] || -99) < (fr.gap || 10) * .6) return false;
    /* presupuesto: no saturar. low espera 4 s entre líneas, normal 2,2 s, high 1,0 s; crit pasa siempre */
    var gap = rank === 0 ? 0 : rank === 1 ? 1 : rank === 2 ? 2.2 : 4;
    if (!o.fuerza && t - LINEA_LAST < gap) { D.stats.vocesDrop++; return false; }
    var pp = D.motor && D.motor.jug ? D.motor.jug() : null, p = D.motor && D.motor.pos ? D.motor.pos(du) : null, dj = pp && p ? hyp(pp.x - p.x, pp.z - p.z) : 0;
    if (!o.fuerza && rank >= 2 && dj > 70) { D.stats.vocesDrop++; return false; }       // lejos del jugador sólo se oyen las de prioridad alta
    var txt = o.txt || fr.t[Math.floor(D.rnd() * fr.t.length)], who = D.quien(du);
    du.dicho[clave] = t; kk[clave] = t; LINEA_LAST = t;
    var radio = dj > 38;                                                                 // fuera del alcance de la voz: llega por el enlace (texto de radio)
    var ok = false;
    try {
      if (g.DLG50 && g.DLG50.say) { g.DLG50.say(txt, { who: radio ? who + ' (enlace)' : who, prio: pr, dur: o.dur || min(3.2, 1.2 + txt.length * .045), scope: 'doctrina' }); ok = true; }
      else if (typeof say === 'function') { say(who + ': «' + txt + '»', 2.4); ok = true; }
      else if (typeof feed === 'function') { feed(who + ': «' + txt + '»'); ok = true; }
    } catch (e) { }
    D.stats.voces[clave] = (D.stats.voces[clave] || 0) + 1; D.aviso(du, clave);
    D.log.push([+t.toFixed(1), who, txt, clave, radio ? 1 : 0]); if (D.log.length > 120) D.log.shift();
    du.fic.memoria.ultimo = clave;
    return ok;
  };
  /* frases sin clip grabado (VOZ40.porTexto devuelve null): salen como texto de radio; se informan en el reporte */
  D.faltanAudio = function () {
    var out = [], k, i, t;
    for (k in V.voces) for (i = 0; i < V.voces[k].t.length; i++) { t = V.voces[k].t[i]; var id = null; try { id = g.VOZ40 && g.VOZ40.porTexto ? g.VOZ40.porTexto(t) : null; } catch (e) { } if (!id) out.push(t); }
    return out;
  };
  D.todasFrases = function () { var o = []; for (var k in V.voces) V.voces[k].t.forEach(function (t) { o.push(t); }); return o; };

  /* ======================================================================== memoria resumida y estado psicológico */
  D.resumen = function (du, txt) { var m = du.fic.memoria; m.resumen.push([+D.t.toFixed(0), txt]); if (m.resumen.length > 6) m.resumen.shift(); };
  /* sereno, alerta, nervioso, bajo fuego, asustado, resuelto, exhausto, desmoralizado, heroico */
  D.estadoPsico = function (du) {
    var p = du.fic.pers, c = du.fic.cap, mor = du.mor, fe = du.miedo, fa = du.fat, amenaza = du.amenaza || 0, sup = du.sup || 0;
    if (mor < .22) return 'desmoralizado';
    if (fa > .86) return 'exhausto';
    if (fe > .62 && c.valor < .85) return 'asustado';
    if (du.heroT && D.t < du.heroT && c.valor > .6) return 'heroico';
    if (sup > .55) return mor > .62 && c.valor > .5 ? 'resuelto' : 'bajo fuego';
    if (fe > .34 || mor < .4 || (p.nervio < .3 && amenaza > .4)) return 'nervioso';
    if (amenaza > .25 || du.vis) return mor > .72 && c.valor > .55 && sup > .2 ? 'resuelto' : 'alerta';
    return 'sereno';
  };
})(typeof window !== 'undefined' ? window : globalThis);
