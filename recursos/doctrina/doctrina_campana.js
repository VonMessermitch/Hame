/* ============================================================================
   DOCTRINA · adaptador de campaña (AI33 para enemigos, A33 para aliados). Niveles con infantería de Volskaya:
     17 y 18 (aliados: escuadra del jugador, A33)  ·  19 y 20 (enemigos Volskaya, AI33)  ·  21, 21/1 (enemigos Volskaya, AI33)
   No agrega una segunda máquina de estados: envuelve initE33, thinkE33, frameE33, hearE33, seeE33, sqTickE33, shootSol, covPtsE33
   (AI33 / BRAIN50) y compUpd30/13, fire30, sup33, know33 (A33) y modula sus decisiones con du.cmd.
   Se instala después de BRAIN50 (que se instala en DOMContentLoaded + 0 ms) para quedar por fuera de la cadena.
   ============================================================================ */
(function (g) {
  'use strict';
  /* se instala después de BRAIN50 (DOMContentLoaded + 0 ms) para quedar por fuera de su cadena */
  function main() {
  var D = g.DOCTRINA; if (!D || !D.mando || D.campana) return; D.campana = true;
  if (typeof AI33 === 'undefined' || typeof thinkE33 !== 'function') { if (g.console) console.warn('[doctrina] falta AI33: adaptador de campaña inactivo'); return; }
  var V = D.facciones.volskaya, hyp = Math.hypot, min = Math.min, max = Math.max, cl = D.cl;
  var WC = { rifle: 'rifle', sniper: 'rifle', smg: 'smg', lmg: 'mg', mg: 'mg', pistol: 'pistol' };
  var MAGS = { rifle: 5, smg: 32, mg: 40, pistol: 8 };

  function esVolskEnemigo(e) {
    var f = e.faction || e.fac21; if (f === 'volsk' || f === 'volskaya') return true;
    return false;
  }
  function esVolskAliado(n) { var lv = typeof level !== 'undefined' ? level : 0; return (lv === 17 || lv === 18) && n && n.g && !n.cq && !n.gar17 && n.name; }
  function reservaInicial(arma, mag, curtido) { var k = arma === 'mg' ? 3.4 : arma === 'smg' ? 3.2 : arma === 'pistol' ? 3 : 7; return Math.round(mag * k * (curtido ? 1.1 : 1)); }

  /* ------------------------------------------------------------------ alta de los soldados */
  function altaAI(e) {
    if (e.dc || !esVolskEnemigo(e)) return e.dc || null; var a = e.a33; if (!a) return null;
    var arma = WC[a.wc] || 'rifle', k = e.kind17 || e.kind21 || '';
    var du = D.alta(e, { eng: 'ai33', sinNombre: 1, arma: arma, nivel: typeof level !== 'undefined' ? level : 0, extra: a, sec: arma === 'rifle' || arma === 'smg', rango: k === 'officer' ? 'pentarca' : undefined, jerarquia: k === 'officer' ? 'decarca' : null });
    du.magMax = a.W.mag; du.res0 = reservaInicial(arma, a.W.mag, du.fic.curtido); du.res = du.res0; du.mag = a.mag;
    du.tmp.pf0 = Object.assign({}, a.pf);
    /* sin omnisciencia al nacer: el dato inicial del mando es «informado» y borroso, no la posición exacta del jugador */
    var c = D.nota(du, 'info', a.lkx, a.lkz, 'mando', 22); c.t = D.t - 4;
    a.lkx += (D.rnd() - .5) * 28; a.lkz += (D.rnd() - .5) * 28;
    return du;
  }
  function altaAliado(n) {
    if (n.dc || !esVolskAliado(n)) return n.dc || null;
    var nm = String(n.name || ''), wpn = n.wpn || 'r', arma = wpn === 'lmg' ? 'mg' : wpn === 'smg' ? 'smg' : wpn === 'p' ? 'pistol' : 'rifle';
    var rg = /^Sargento/i.test(nm) ? 'decarca' : /^Teniente|^Capit/i.test(nm) || n.kind17 === 'officer' || n.officer ? 'teniente' : /^Cabo/i.test(nm) ? 'pentarca' : undefined;
    var du = D.alta(n, { eng: 'a33', arma: arma, nivel: typeof level !== 'undefined' ? level : 0, rango: rg, jerarquia: rg === 'teniente' ? 'teniente' : rg === 'decarca' ? 'decarca' : null, sec: arma === 'rifle' || arma === 'smg' });
    var mm = typeof MAG30 !== 'undefined' ? (MAG30[n.wpn] || 5) : 5; du.magMax = mm; du.res0 = reservaInicial(arma, mm, du.fic.curtido); du.res = du.res0; du.mag = n.mag === undefined ? mm : n.mag;
    if (rg === 'teniente' || rg === 'decarca') { du.fic.rango = rg; du.cargo = rg; du.fic.curtido = true; du.fic.cap.experiencia = max(du.fic.cap.experiencia, .75); du.fic.cap.disciplina = max(du.fic.cap.disciplina, .7); }
    return du;
  }

  /* ------------------------------------------------------------------ motor (lo que el núcleo necesita del juego) */
  var M = D.motor = {
    nombre: 'campana',
    pos: function (du) { return du.ent.g.position; },
    vivo: function (du) { var e = du.ent; if (du.eng === 'ai33') return e.hp > 0 && enemies.indexOf(e) >= 0; return !e.dead17 && !e.gone && (e.hp > 0 || !!e.down17 || !!e.down29); },
    jug: function () { return typeof P !== 'undefined' && P.g ? P.g.position : null; },
    camDist: function (du) { var p = du.ent.g.position, c = typeof cam !== 'undefined' ? cam.position : null; return c ? hyp(p.x - c.x, p.z - c.z) : 0; },
    grupos: function () {
      var out = [], i, j, s, m;
      for (i = 0; i < AI33.sqL.length; i++) { s = AI33.sqL[i]; m = []; for (j = 0; j < s.m.length; j++) if (s.m[j].dc && s.m[j].dc.vivo) m.push(s.m[j].dc); if (m.length) out.push({ k: 'ai:' + s.k, m: m }); }
      var al = []; for (i = 0; i < D.units.length; i++) if (D.units[i].eng === 'a33') al.push(D.units[i]);
      if (al.length) out.push({ k: 'a33', m: al });
      return out;
    },
    leer: function (du) {
      var e = du.ent, p = e.g.position, t = D.t; du.x = p.x; du.z = p.z; du.y = p.y;
      if (du.eng === 'ai33') {
        var a = e.a33; if (!a) return;
        du.hpR = cl(e.hp / (e.max || 100), 0, 1); du.vis = !!(a.vis && time - a.visT < .8); du.sup = cl(a.sup / 2.4, 0, 1.4); du.cover = !!(a.cov && hyp(p.x - a.cov.x, p.z - a.cov.z) < 2.2);
        du.mag = a.mag; du.magMax = a.W.mag; du.moving = hyp(e.vx || 0, e.vz || 0);
        if (du.vis) { du.dEn = a.d; du.enX = a.T.p.x; du.enZ = a.T.p.z; } else if (a.know >= 2 && time - a.lkT < 30) { du.dEn = hyp(a.lkx - p.x, a.lkz - p.z); du.enX = a.lkx; du.enZ = a.lkz; } else du.dEn = 999;
      } else {
        du.hpR = e.down17 || e.down29 ? .2 : cl((e.hp || 100) / (e.max || 100), 0, 1); du.vis = !!(e.tg && time - (e.vis33 || -9) < 1.2); du.cover = !!e.cov; du.moving = hyp(e.vx || 0, e.vz || 0);
        du.mag = e.mag === undefined ? du.magMax : e.mag; du.sup = max(0, du.sup - .25 * 0.25);
        var T = A33 && A33.kn ? A33.kn : null, best = 999, bx = 0, bz = 0;
        if (du.vis && e.tg) { best = hyp(e.tg.g.position.x - p.x, e.tg.g.position.z - p.z); bx = e.tg.g.position.x; bz = e.tg.g.position.z; }
        else if (T) for (var i = 0; i < T.length; i++) { var k = T[i]; if (t > 0 && time - k.t < 9) { var d = hyp(k.x - p.x, k.z - p.z); if (d < best) { best = d; bx = k.x; bz = k.z; } } }
        du.dEn = best; du.enX = bx; du.enZ = bz;
        if (du.hpR < du.tmp.hp0 - .001) du.sup = min(1.4, du.sup + (du.tmp.hp0 - du.hpR) * 3 + .3); du.tmp.hp0 = du.hpR;
        if (du.vis && best < 55 && e.tg && e.tg.shot33 && time - e.tg.shot33 < 1.5) du.sup = min(1.2, max(du.sup, .4));
      }
      if (du.tmp.hp0 === undefined) du.tmp.hp0 = du.hpR;
    },
    dar: function (de, a, n) { n = min(n, de.res); if (n <= 0) return false; de.res -= n; a.res += n; return true; },
    deposito: function (du) {
      try {
        var C = typeof RIF50 !== 'undefined' && RIF50.crates ? RIF50.crates : [], best = null, bd = 1e9;
        for (var i = 0; i < C.length; i++) { var c = C[i]; if (c.lv !== undefined && c.lv !== level || c.empty || (c.rounds !== undefined && c.rounds < 5)) continue; var d = hyp(c.x - du.x, c.z - du.z); if (d < bd) { bd = d; best = c; } }
        if (best) return { x: best.x, z: best.z, d: bd, c: best };
      } catch (e) { }
      return null;
    },
    reponer: function (du, dep) {
      var c = dep.c, tk = du.res0 + du.magMax - du.mag - du.res; if (tk <= 0) return;
      if (c && c.rounds !== undefined) { tk = min(tk, c.rounds); c.rounds -= tk; if (c.rounds <= 0) c.empty = true; }
      du.res += tk;
    },
    reponerPar: function (a, c, dep) { M.reponer(a, dep); },
    cargarCinta: function (a, n) { var e = a.ent; n = min(n, a.res); a.res -= n; a.mag = n; if (a.eng === 'ai33') { e.a33.mag = n; e.a33.rel = 0; } else e.mag = n; },
    secundaria: function (du, on) {
      if (du.eng === 'ai33') { var a = du.ent.a33; if (on) { du.tmp.W0 = a.W; du.tmp.wc0 = a.wc; du.tmp.mag0 = a.mag; a.W = AI33.wpn.pistol; a.wc = 'pistol'; a.mag = min(8, du.res + 8); a.d = a.d; du.res = max(0, du.res - 8); } else if (du.tmp.W0) { a.W = du.tmp.W0; a.wc = du.tmp.wc0; a.mag = min(a.W.mag, du.mag); du.tmp.W0 = null; } du.magMax = a.W.mag; }
      else { var n = du.ent; if (on) { du.tmp.wpn0 = n.wpn; du.tmp.wpnLook = n.wpn; n.wpn = 'p'; n.mag = min(8, du.res + 8); du.res = max(0, du.res - 8); du.magMax = 8; } else if (du.tmp.wpn0) { n.wpn = du.tmp.wpn0; du.magMax = typeof MAG30 !== 'undefined' ? (MAG30[n.wpn] || 5) : 5; du.tmp.wpn0 = null; } }
    },
    base: function (du) {
      /* punto de repliegue: alejándose de la última amenaza, hacia los propios (aliados: hacia el jugador) */
      if (du.eng === 'a33') { var q = P.g.position; return { x: q.x - 6, z: q.z - 4 }; }
      var ux = du.x - du.enX, uz = du.z - du.enZ, l = hyp(ux, uz) || 1; return { x: du.x + ux / l * 32, z: du.z + uz / l * 32 };
    },
    defensivo: function (sq) {
      var u = sq.pent; if (!u) return null;
      if (u.eng === 'a33' && typeof AI30 !== 'undefined' && AI30.ord === 'hold') return { id: 'mantener', x: sq.mx, z: sq.mz, dur: 90 };
      if (u.eng === 'ai33') { var e = u.ent; if (e.hold) return { id: 'defender', x: sq.mx, z: sq.mz, dur: 120 }; }
      return null;
    }
  };

  /* ------------------------------------------------------------------ eventos del motor hacia la doctrina */
  function tiro(du) { du.ultimoTiro = D.t; if (du.arma === 'mg') { du.calor += V.yunta.calorTiro; if (du.sq) du.sq.fuego += .5; } else if (du.sq) du.sq.fuego += .25; }

  /* ------------------------------------------------------------------ AI33: percepción imperfecta, comunicación, mando */
  var _init = initE33;
  initE33 = function (e, T0) { var a = _init(e, T0); try { if (D.on && esVolskEnemigo(e)) altaAI(e); } catch (er) { warn(er); } return a; };

  var _hear = hearE33;
  hearE33 = function (e, a) {
    var du = e.dc; if (!du || !D.on) return _hear(e, a);
    var k0 = a.know, ix0 = a.ix, iz0 = a.iz, lk0 = a.lkT, lx0 = a.lkx, lz0 = a.lkz, h0 = a.hearT;
    _hear(e, a);
    if (a.know > k0 || a.ix !== ix0 || (a.lkT > lk0 && !a.vis)) {
      if (a.know === 1 || (a.ix !== ix0 && a.know < 2)) { D.nota(du, 'son', a.ix, a.iz, 'ruido', hyp(a.ix - e.g.position.x, a.iz - e.g.position.z) * .13 + 2); }
      else if (a.lkT > lk0 && !a.vis) D.nota(du, 'son', a.lkx, a.lkz, 'ruido', hyp(a.lkx - e.g.position.x, a.lkz - e.g.position.z) * .13 + 2);
    }
    /* equivocarse: a veces oyen o creen ver algo que no está; la percepción y el nervio deciden */
    if (a.know < 2 && !a.vis && du.est !== 'desmoralizado') {
      var c = du.fic.cap, p = du.fic.pers, pf = (.0045 * (1.25 - c.percepcion) * (1 + du.miedo * 1.5) * (1.2 - p.prudencia * .5)) * (e.g.visible ? 1 : .5);
      if (D.rnd() < pf) {
        var ang = D.rnd() * 6.283, r = 12 + D.rnd() * 14, fx = e.g.position.x + Math.cos(ang) * r, fz = e.g.position.z + Math.sin(ang) * r;
        a.know = 1; a.ix = fx; a.iz = fz; a.invT = time; D.nota(du, 'son', fx, fz, 'falso', 6); D.stats.falsas++; du.tmp.falsa = D.t + 10; D.resumen(du, 'oyó algo que no estaba');
        if (D.rnd() < .5) D.decir(du, 'sonido');
      }
    }
    if (du.tmp.falsa && D.t > du.tmp.falsa && a.know <= 1) { du.tmp.falsa = 0; if (D.rnd() < .5) D.decir(du, 'falsaAlarma'); }
  };
  var _see = seeE33;
  seeE33 = function (e, a, dt) {
    var du = e.dc; if (!du || !D.on) return _see(e, a, dt);
    var k0 = a.know, vis0 = a.vis; _see(e, a, dt);
    if (a.vis && a.know === 3) { D.nota(du, 'conf', a.lkx, a.lkz, 'visual', 0); }
    else if (a.know === 1 && k0 < 1) { D.nota(du, 'sosp', a.ix, a.iz, 'visual', 6); }
  };
  /* comunicación limitada: lo que un soldado sabe llega al resto de la escuadra por voz/silbato/enlace, con demora y pérdida */
  var _sqt = sqTickE33;
  sqTickE33 = function (sq) {
    if (!D.on) return _sqt(sq);
    var prev = [], i, m, a, j;
    for (i = 0; i < sq.m.length; i++) { a = sq.m[i].a33; prev.push(a ? [a.shT, a.shx, a.shz, a.shL, a.lkx, a.lkz, a.lkT, a.know] : null); }
    _sqt(sq);
    var src = null; for (i = 0; i < sq.m.length; i++) { a = sq.m[i].a33; if (a && a.lkT === sq.lkT && sq.m[i].dc) { src = sq.m[i].dc; break; } }
    for (i = 0; i < sq.m.length; i++) {
      m = sq.m[i]; a = m.a33; if (!a || !m.dc || !prev[i]) continue; var pv = prev[i];
      if (a.shT !== pv[0] && a.shT) {
        if (!src || src === m.dc) continue;
        var c = D.canal(src, m.dc, false);
        if (!c.ok) { a.shT = pv[0]; a.shx = pv[1]; a.shz = pv[2]; a.shL = pv[3]; D.stats.infoPerdida = (D.stats.infoPerdida || 0) + 1; continue; }
        a.shT = max(a.shT, time + c.demora); m.dc.tmp.infoPend = { x: sq.lkx, z: sq.lkz, t: sq.lkT, d: c.d };
      }
    }
  };
  /* una vez entregado el dato (a.shT cumplido) queda como contacto «informado» */
  function notaInfo(du, a) { var ip = du.tmp.infoPend; if (ip && (!a.shT)) { var c = D.nota(du, 'info', ip.x, ip.z, 'escuadra', 5 + ip.d * .1); c.t = D.t - 1; du.tmp.infoPend = null; D.stats.infos = (D.stats.infos || 0) + 1; } }

  /* pedidos de la doctrina sobre AI33 */
  var ST_MOV = { MELEE: 1, GRENADE: 1, EVADE: 1 };
  function aplicarAI(e, a, du) {
    var cmd = du.cmd, g = cmd.go;
    /* modificadores persistentes (se pliegan una vez en la base del cerebro) y transitorios (se aplican y se retiran en cada ciclo) */
    var mo = du.mod;
    if (!du.tmp.fold) {
      du.tmp.fold = 1; var B = e.b50 && e.b50.base, pf = a.pf;
      if (B) { B.acc *= mo.acc; B.react *= mo.react; B.cov *= mo.cov; B.adv *= mo.adv; B.brave *= mo.brave; }
      pf.acc *= mo.acc; pf.react *= mo.react; pf.cov *= mo.cov; pf.adv *= mo.adv; pf.brave *= mo.brave; pf.ear *= mo.ear; pf.eye *= mo.eye; pf.sup *= mo.sup;
    }
    var tr = cmd.tr; if (tr) { var pf2 = a.pf, o = du.tmp.trA || (du.tmp.trA = { acc: 1, react: 1, ear: 1, eye: 1, adv: 1 }); pf2.acc *= tr.acc / o.acc; pf2.react *= tr.react / o.react; pf2.ear *= tr.ear / o.ear; pf2.eye *= tr.eye / o.eye; pf2.adv *= tr.adv / o.adv; o.acc = tr.acc; o.react = tr.react; o.ear = tr.ear; o.eye = tr.eye; o.adv = tr.adv; }
    if (cmd.crouch && !g) a.cr = 1;
    var forz = g && (g.urgent || g.atras || du.cmd.mov === 'carrera' || (du.ord && (du.ord.id === 'replegarse' || du.ord.id === 'proteger_heridos' || du.ord.id === 'acudir') || du.tmp.pedido || (du.rolEsc === 'cargador')));
    var libre = !a.vis || forz;
    if (g && libre && !ST_MOV[a.s] && !b50sur(e)) {
      a.ix = g.x; a.iz = g.z; a.invT = time; e.cv = null; a.cov = null; setSE33(a, 'SEARCH', 1.1); a.ovrT = time + 1.4; a.ovrK = cmd.spK;
    } else if (cmd.hold && !a.vis && !ST_MOV[a.s] && !b50sur(e)) {
      a.ix = cmd.hold.x; a.iz = cmd.hold.z; if (hyp(du.x - cmd.hold.x, du.z - cmd.hold.z) > (cmd.hold.r || 3)) { setSE33(a, 'SEARCH', 1.1); a.ovrT = time + 1.4; a.ovrK = cmd.spK; } else { a.ovrT = 0; if (cmd.face) a.look.set(cmd.face.x, 1, cmd.face.z); a.cr = cmd.crouch ? 1 : a.cr; }
    }
    if (cmd.leash && !ST_MOV[a.s] && !b50sur(e)) { var L = cmd.leash; if (hyp(du.x - L.x, du.z - L.z) > L.r && !g) { a.ix = L.x; a.iz = L.z; e.cv = null; a.cov = null; setSE33(a, 'SEARCH', 1.1); a.ovrT = time + 1.4; a.ovrK = cmd.spK; du.tmp.leashN = (du.tmp.leashN || 0) + 1; } }
  }
  function b50sur(e) { return e.b50 && e.b50.sur; }
  var _think = thinkE33;
  thinkE33 = function (e, a, dt) {
    var du = e.dc; if (!du || !D.on || !du.vivo) return _think(e, a, dt);
    _think(e, a, dt);
    try { notaInfo(du, a); aplicarAI(e, a, du); } catch (er) { warn(er); }
  };
  /* velocidad y postura por cuadro: el pedido de movimiento (marcha, carrera, cauteloso...) escala el paso de AI33 */
  var _frame = frameE33;
  frameE33 = function (e, a, dt) {
    var du = e.dc; if (!du || !D.on || !du.vivo) return _frame(e, a, dt);
    var rel0 = a.rel, mag0 = a.mag;
    _frame(e, a, dt);
    /* recarga con reserva propia: AI33 repone el cargador gratis; acá sale de la reserva del soldado */
    if (rel0 > 0 && a.rel === 0 && a.mag === a.W.mag) { var tk = min(a.W.mag, du.res); du.res -= tk; a.mag = tk; if (tk <= 0) { du.tmp.vacio = D.t; } }
    if (a.ovrT && time < a.ovrT && a.self) { var k = (a.ovrK || 1) * (du.est === 'exhausto' ? .75 : 1), f = k > 1 ? 1 + (k - 1) * 1.4 : k; a.mx *= f; a.mz *= f; }
    if (du.cmd.crouch >= 1 && !(a.mx || a.mz)) a.cr = 1; else if (du.cmd.crouch >= 1 && du.cmd.mov === 'agachado') a.cr = 1;
    du.cmd.vz = Math.hypot(a.mx, a.mz);
    e.dcMov = du.mov;
  };
  /* disparo: nada de tiro vacío, ahorro de munición, calor de la Yunta */
  var _shoot = shootSol;
  shootSol = function (e, p) {
    var du = e.dc; if (!du || !D.on || !du.vivo || e.type !== 'sol') return _shoot(e, p);
    var a = e.a33;
    if (du.cmd.fire === 0 || du.ammoSt === 'sin' || a && a.mag <= 0 && du.res <= 0) { D.stats.tiroVacio += (a && a.mag <= 0) ? 1 : 0; du.tmp.bloq = (du.tmp.bloq || 0) + 1; if (a) { a.nx = time + .6; a.rel = 0; } e.aim = 0; return; }
    if (a && a.mag <= 0 && a.rel <= 0) return _shoot(e, p);
    var m0 = a ? a.mag : 0; _shoot(e, p);
    if (a && a.mag < m0) { tiro(du); if (du.cmd.fireK > 1.05 && du.cmd.fireK < 90) a.nx = max(a.nx, time + (a.W.kcd * (du.cmd.fireK - 1)) * (.7 + D.rnd() * .6)); }
  };
  /* coberturas: la región y el terreno inclinan la elección (Coronas: roca y altura; Orm: bosque; Llano: trinchera y edificio) */
  var _cov = covPtsE33;
  covPtsE33 = function (e, a, tx, tz, R_, out) {
    var r = _cov(e, a, tx, tz, R_, out), du = e.dc; if (!du || !D.on || !r || r.length < 4) return r;
    var best = -9, sc = D.tmp1 || (D.tmp1 = []), i; sc.length = 0;
    for (i = 0; i < r.length; i++) { var s = D.prefTerreno(du, D.terreno(r[i].x, r[i].z)); sc.push(s); if (s > best) best = s; }
    var keep = 0; for (i = 0; i < r.length; i++) if (sc[i] >= best - .55) keep++;
    if (keep >= 2) { var w = 0; for (i = 0; i < r.length; i++) if (sc[i] >= best - .55) r[w++] = r[i]; r.length = w; D.stats.coberturaPref = (D.stats.coberturaPref || 0) + 1; }
    return r;
  };

  /* ------------------------------------------------------------------ A33 (aliados de la escuadra del jugador, niveles 17 y 18) */
  var ACT = { carrera: 'run', marcha: 'idle', cauteloso: 'crouch', agachado: 'crouch', tendido: 'crouch', arrastre: 'crouch', retroceso: 'idle', reorg: 'idle', descanso: 'idle' };
  function aplicarA(n, du, dt) {
    var cmd = du.cmd, g = cmd.go, p = n.g.position;
    if (n.down17 || n.down29) return;
    /* recarga con reserva propia */
    var rl = du.tmp.rl0; if (rl > 0 && !(n.rl > 0) && n.mag === du.magMax) { var tk = min(du.magMax, du.res); du.res -= tk; n.mag = tk; } du.tmp.rl0 = n.rl;
    if (g && !(n.gv33 && time < n.gvT)) {
      n.tgt = [g.x, g.z]; var base = n.sp || 3.6; n.sp = max(1.2, min(8.4, 3.6 * cmd.spK * (g.urgent ? 1.2 : 1) + (cmd.spK > 1 ? 1 : 0))); n.act = cmd.spK > 1.1 ? 'run' : (cmd.crouch ? 'crouch' : 'idle'); n.at33 = false;
    } else if (cmd.hold && (!n.tgt || hyp(n.tgt[0] - p.x, n.tgt[1] - p.z) < 3)) { n.tgt = null; if (cmd.crouch && !n.act.startsWith('aim')) n.act = 'crouch'; if (cmd.face && !du.vis) n.f = Math.atan2(cmd.face.x - p.x, cmd.face.z - p.z); }
    else if (cmd.crouch >= 1 && !n.tgt && n.act === 'idle') n.act = 'crouch';
    if (!g && n.tgt && cmd.spK < .9 && n.sp) n.sp = max(1.4, n.sp * cmd.spK);
    if (cmd.leash && hyp(p.x - cmd.leash.x, p.z - cmd.leash.z) > cmd.leash.r && !g) { n.tgt = [cmd.leash.x, cmd.leash.z]; n.sp = 4.4; n.act = 'run'; du.tmp.leashN = (du.tmp.leashN || 0) + 1; }
    n.dcMov = du.mov;
  }
  var _cu = compUpd30;
  function compWrap(dt, LST) {
    var r = _cu(dt, LST); if (!D.on) return r;
    try {
      for (var i = 0; i < D.units.length; i++) { var du = D.units[i]; if (du.eng === 'a33' && du.vivo) aplicarA(du.ent, du, dt); }
    } catch (er) { warn(er); }
    return r;
  }
  compUpd30 = compWrap; compUpd13 = compWrap;
  var _f30 = fire30;
  fire30 = function (n, e, d, dt) {
    var du = n.dc; if (!du || !D.on) return _f30(n, e, d, dt);
    if (du.cmd.fire === 0 || du.ammoSt === 'sin') { D.stats.tiroVacio += n.mag <= 0 ? 1 : 0; return; }
    var m0 = n.mag; _f30(n, e, d, dt); if (n.mag < m0) { tiro(du); if (du.cmd.fireK > 1.05 && du.cmd.fireK < 90) n.fc30 = (n.fc30 || 0); if (du.cmd.fireK > 1.05 && du.cmd.fireK < 90 && n.cd !== undefined) n.cd = (n.cd || 0) * du.cmd.fireK; }
    if (n.mag <= 0 && du.res > 0 && !(n.rl > 0)) { /* AI30 recarga */ }
  };
  var _s33 = sup33;
  sup33 = function (n, x, z, dt, y) { var du = n.dc; if (du && D.on && (du.cmd.fire === 0 || du.ammoSt === 'sin')) return false; var m0 = n.mag, r = _s33(n, x, z, dt, y); if (du && n.mag < m0) tiro(du); return r; };
  /* oído limitado de los aliados: A33 conoce todo disparo enemigo a menos de 75 m; ahora sólo lo oye quien tiene oído suficiente */
  var _kn = know33;
  know33 = function (e, x, z, seen) {
    if (!D.on || seen || typeof A33 === 'undefined') return _kn(e, x, z, seen);
    var best = null, bd = 1e9;
    for (var i = 0; i < D.units.length; i++) { var du = D.units[i]; if (du.eng !== 'a33' || !du.vivo) continue; var d = hyp(du.x - x, du.z - z); if (d < bd) { bd = d; best = du; } }
    if (!best) return _kn(e, x, z, seen);
    var rg = D.rangoOido(best, 60);
    if (bd > rg) { D.stats.oidoFiltra = (D.stats.oidoFiltra || 0) + 1; return; }
    var er = bd * .09; D.nota(best, 'son', x, z, 'ruido', er);
    return _kn(e, x + (D.rnd() - .5) * er * 2, z + (D.rnd() - .5) * er * 2, seen);
  };
  /* percepción de los aliados: lejos y con poca percepción a veces no lo ven (y lo anotan como sospechoso) */
  if (typeof see33 === 'function') {
    var _sa = see33;
    see33 = function (n, quiet) {
      var r = _sa(n, quiet), du = n.dc; if (!du || !D.on || !r) return r;
      var q = r.g.position, d = hyp(q.x - du.x, q.z - du.z), pm = du.mod;
      if (d > 38 && D.rnd() < (1 - du.fic.cap.percepcion) * .22 * (d / 75)) { D.nota(du, 'sosp', q.x, q.z, 'roca', 5); D.stats.fallaVista = (D.stats.fallaVista || 0) + 1; n.vis33 = time - 2; return null; }
      D.nota(du, 'conf', q.x, q.z, 'visual', 0); return r;
    };
  }

  /* ------------------------------------------------------------------ bajas, heridas y ciclo */
  var _hurt = hurt;
  hurt = function (e, d, mode, by) { var du = e && e.dc; if (du && D.on && du.vivo) { du.hitT = D.t; du.tmp.hit = (du.tmp.hit || 0) + 1; } return _hurt.apply(this, arguments); };
  var _kill = kill;
  kill = function (e) { var du = e && e.dc; if (du && du.vivo && D.on) { try { D.baja(du, 'kill'); } catch (er) { warn(er); } } return _kill.apply(this, arguments); };
  var lvPrev = -1, sweepT = 0, altaT = 0;
  var _upd = update;
  update = function (dt) {
    if (typeof level !== 'undefined' && level !== lvPrev && !(g.CQ50 && g.CQ50.on)) { lvPrev = level; D.reset(); }
    var r = _upd(dt);
    if (!D.on || typeof playing === 'undefined' || !playing || (g.CQ50 && g.CQ50.on)) return r;
    try {
      D.motor = M;
      altaT -= dt; if (altaT <= 0) {
        altaT = .6;
        if (level === 17 || level === 18) { var L = (typeof L13 !== 'undefined' && L13.sq) || []; for (var i = 0; i < L.length; i++) if (!L[i].dc) altaAliado(L[i]); }
        for (var j = 0; j < AI33.list.length; j++) { var e = AI33.list[j]; if (!e.dc && e.a33 && esVolskEnemigo(e)) altaAI(e); }
      }
      sweepT -= dt; if (sweepT <= 0) { sweepT = .5; for (var k = D.units.length - 1; k >= 0; k--) { var du = D.units[k]; if (!M.vivo(du)) D.baja(du, 'sweep'); } }
      if (!(typeof L9 !== 'undefined' && L9.cine)) D.frame(dt);
    } catch (er) { warn(er); }
    return r;
  };
  function warn(er) { if (!D.err) { D.err = er; if (g.console) console.warn('[doctrina]', er); } }

  /* ------------------------------------------------------------------ herramientas de prueba (consola) */
  D.qa.adoptar = function (e, o) { var du = e.dc; if (du) return du; if (e.a33) { e.faction = 'volskaya'; du = altaAI(e); } else du = altaAliado(e); if (du && o) { if (o.region) { du.fic.region = o.region; var f2 = D.crearFicha({ nombre: du.fic.nombre, region: o.region, rango: o.rango || du.fic.rango, semilla: du.fic.sem }); du.fic.cap = f2.cap; du.fic.pers = f2.pers; du.fic.curtido = f2.curtido; du.mod = D.modulos(du); du.cmd.mod = Object.assign({}, du.mod); du.cmd.pref = V.regiones[o.region].pref; } } return du; };
  D.qa.forzarAlta = function (e, o) { o = o || {}; e.faction = 'volskaya'; return altaAI(e); };
  D.qa.cortarEnlace = function (v) { D.comm.corte = v !== false; };
  D.qa.matar = function (du) { var e = du.ent; if (du.eng === 'ai33') { e.hp = 0; try { kill(e); } catch (er) { D.baja(du, 'qa'); } } else { e.hp = 0; e.dead17 = true; D.baja(du, 'qa'); } };
  D.qa.sinMunicion = function (du) { du.res = 0; du.mag = 0; if (du.ent.a33) du.ent.a33.mag = 0; else du.ent.mag = 0; };
  D.qa.herir = function (du, f) { var e = du.ent; e.hp = (e.max || 100) * (f === undefined ? .3 : f); };
  D.qa.exhausto = function (du, v) { du.fat = v === undefined ? .95 : v; };
  D.qa.aislar = function (du, d) { var p = du.ent.g.position; p.x += d || 60; };
  D.qa.moral = function (du, v) { du.mBase = v; du.mev.length = 0; };
  D.qa.ver = function (du) { return { quien: D.quien(du), region: du.fic.region, cap: du.fic.cap, pers: du.fic.pers, est: du.est, mov: du.mov, ter: du.ter, mor: +du.mor.toFixed(2), miedo: +du.miedo.toFixed(2), fat: +du.fat.toFixed(2), mag: du.mag, res: du.res, ammoSt: du.ammoSt, ord: du.ord ? du.ord.id + (du.ord.fin ? '(fin)' : '') : null, ordLast: du.ordLast ? du.ordLast.id : null, cont: du.cont.map(function (c) { return D.categoria(c); }), rol: du.rolEsc, cargo: du.cargo, lod: du.lod, yunta: du.ent.yunta ? { st: du.ent.yunta.st, calor: du.ent.yunta.calor } : null }; };
  if (g.console) console.log('[doctrina] adaptador de campaña instalado');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(main, 80); }); else setTimeout(main, 80);
})(typeof window !== 'undefined' ? window : globalThis);
