/* ============================================================================
   DOCTRINA · mando y escuadras (Fase II) + vida del soldado (Fase I)
   Núcleo independiente del motor. Los adaptadores (doctrina_campana.js, doctrina_cq.js) registran D.motor con:
     pos(du) vivo(du) leer(du) camDist(du) jug() grupos() dar(a,b,n) deposito(du) secundaria(du,on) base(du) defensivo(sq) carga(du) apply(du)
   y le dan eventos: D.alta / D.baja / D.nota (contactos) / D.ev.* (tiros, golpes, ruidos).
   Todo lo que decide sale en du.cmd (go, hold, face, leash, fire, fireK, mov, spK, crouch, mod, pref) y el adaptador lo ejecuta
   envolviendo la IA existente (AI33, A33, CQ50): no hay una segunda máquina de estados de combate.
   LOD de IA: 0 cerca (IA completa) · 1 visible (intervalo más largo) · 2 lejos (decide la escuadra, no el soldado).
   ============================================================================ */
(function (g) {
  'use strict';
  var D = g.DOCTRINA; if (!D || D.mando) return; D.mando = true;
  var V = D.facciones.volskaya, cl = D.cl, min = Math.min, max = Math.max, hyp = Math.hypot, exp = Math.exp, abs = Math.abs;
  var cfg = D.cfg = Object.assign({ lodNear: 48, lodMid: 115, intUnit: [.22, .6, 1.8], intSq: [.8, 1.7, 3.4], maxUnits: 14, maxMs: 3.2, rearmar: 2.2, tamEsc: 5,
    aislado: 36, aisladoT: 4, leashDef: 13, leashMant: 8, cargaDist: 11 }, D.cfg || {});
  var uid = 0, sqid = 0;
  D.comm = { corte: false, perdida: 0, ruido: 0, silbato: true };            // corte: pérdida total (prueba); perdida: probabilidad extra
  D.sec = { m: [], ten: null, decs: [] };

  /* ======================================================================== alta y baja */
  D.alta = function (ent, o) {
    if (!ent) return null; if (ent.dc) return ent.dc; o = o || {};
    var br = ent.__aethBinding && ent.__aethBinding.brain;
    var fic = o.fic || D.crearFicha({ nombre: o.nombre || (!o.sinNombre && ent.name && String(ent.name).replace(/^(Sargento|Teniente|Cabo|Soldado|Ametrallador|Sanitario|Radiotelegrafista|Capitán|Pentarca|Decarca|Curtido|Lineal|Leva)\s+/i, '')) || undefined, region: o.region, rango: o.rango, curtido: o.curtido, nivel: o.nivel, semilla: o.semilla, brain: br });
    var du = { id: ++uid, ent: ent, eng: o.eng || 'ai33', fac: 'volskaya', fic: fic, arma: o.arma || 'rifle', x: 0, z: 0, y: 0, ex: o.extra || null, sq: null, cargo: null, rolEsc: 'lineal', jerarquia: o.jerarquia || null,
      vivo: true, mor: .6, miedo: 0, fat: 0, sup: 0, hpR: 1, vis: false, amenaza: 0, moving: 0, cover: false, dEn: 999, enX: 0, enZ: 0, mag: 0, res: 0, magMax: 0, res0: 0, mun: null,
      cont: [], mev: [], mBase: 0, tFuego: 0, nAmigos: 0, nCurtidos: 0, aislado: 0, aisladoT: 0, est: 'sereno', mov: 'marcha', ter: 'abierto', ammoSt: 'normal', usaSec: 0, tieneSec: !!o.sec,
      lod: 0, nextT: D.t + D.rnd() * .3, ord: null, ordLast: null, ordAckT: -99, ordRecT: D.t, hold: null, tPost: 0, postura: 0, posT: 0, calor: 0, heroT: 0, ultimoTiro: -99, hitT: -99,
      cmd: { go: null, hold: null, face: null, leash: null, fire: 1, fireK: 1, mov: 'marcha', spK: 1, crouch: 0, mod: null, pref: null, carga: 0 }, tmp: {} };
    var c = fic.cap, p = fic.pers;
    du.mBase = cl(.46 + .24 * c.disciplina + .2 * c.valor + .08 * p.nervio, .3, .95);
    du.mor = du.mBase; du.mod = D.modulos(du);
    du.cmd.mod = Object.assign({}, du.mod); du.cmd.pref = V.regiones[fic.region].pref;
    ent.dc = du; D.units.push(du); D.stats.altas++;
    D.resumen(du, 'alta · ' + V.regiones[fic.region].nombre);
    return du;
  };
  /* Battlefield reutiliza la figura al reaparecer: se conserva la ficha (personalidad persistente) y se reinicia el estado */
  D.revivir = function (du) {
    if (du.vivo) return du; du.vivo = true; D.units.push(du); D.stats.altas++; du.sq = null; du.cont.length = 0; du.mev.length = 0; du.fat = 0; du.sup = 0; du.miedo = 0; du.mor = du.mBase; du.ord = null; du.ordLast = null; du.herido = 0; du.aislado = 0;
    du.tmp = {}; du.ammoSt = 'normal'; du.usaSec = 0; du.calor = 0; du.cargo = null; du.heroT = 0; du.nextT = D.t + D.rnd() * .3; D.resumen(du, 'reaparece'); return du;
  };
  D.baja = function (du, causa) {
    if (!du || !du.vivo) return; du.vivo = false; D.stats.bajas++; D.resumen(du, 'cae' + (causa ? ' (' + causa + ')' : ''));
    var sq = du.sq, i = D.units.indexOf(du); if (i >= 0) D.units.splice(i, 1);
    if (!sq) return;
    var j = sq.m.indexOf(du); if (j >= 0) sq.m.splice(j, 1);
    sq.bajas++; sq.bajaT = D.t; var p = du.x, q = du.z;
    for (i = 0; i < sq.m.length; i++) { var o = sq.m[i], d = hyp(o.x - p, o.z - q); o.fic.memoria.bajas++; if (d < 34) { evMor(o, -.09 * (1.15 - o.fic.cap.valor * .5), 40); } }
    if (du.herido) sq.heridos = sq.heridos.filter(function (h) { return h !== du; });
    if (sq.m.length) {
      var cargo = du.cargo;
      if (cargo === 'teniente') relevo(sq, 'teniente', du); else if (cargo === 'decarca') relevo(sq, 'decarca', du); else if (du.rolEsc === 'pentarca') relevo(sq, 'pentarca', du);
      else if (du.rolEsc === 'ametrallador' || du.rolEsc === 'cargador') { sq.rolesDirty = 1; if (du.rolEsc === 'ametrallador' && du.yuntaPar && du.yuntaPar.vivo) D.decir(du.yuntaPar, 'baja', { fuerza: 1 }); }
      else if (sq.m.length && D.rnd() < .7) D.decir(sq.m[(D.rnd() * sq.m.length) | 0], 'baja');
    }
    sq.rolesDirty = 1;
    if (du.ent && du.ent.dc === du) { du.ent.yunta = null; }
  };

  /* ======================================================================== moral (Juramento de la Línea) */
  function evMor(du, v, tau) { du.mev.push({ v: v, t: D.t, tau: tau || 30 }); if (du.mev.length > 14) du.mev.shift(); }
  D.evMor = evMor;
  function moralTick(du, dt) {
    var c = du.fic.cap, p = du.fic.pers, ev = 0, i, e, k;
    for (i = du.mev.length - 1; i >= 0; i--) { e = du.mev[i]; k = e.v * exp(-(D.t - e.t) / e.tau); if (abs(k) < .004 && D.t - e.t > e.tau * 2) du.mev.splice(i, 1); else ev += k; }
    var ct = 0;
    if (du.aislado) ct -= .16 * (1 - c.valor * .45);
    if (du.ammoSt === 'sin') ct -= .12; else if (du.ammoSt === 'poca') ct -= .04;
    ct -= (1 - du.hpR) * .3;
    if (du.sup > .4) du.tFuego += dt; else du.tFuego = max(0, du.tFuego - dt * .5);
    du.fic.memoria.tiempoFuego += du.sup > .4 ? dt : 0;
    ct -= min(.25, du.tFuego / 45) * (1 - c.valor * .6) * (1 - c.disciplina * .3);
    ct += min(.15, .04 * du.nAmigos) * (.5 + p.camaraderia);
    if (!du.fic.curtido && du.nCurtidos > 0) ct += .1 * (1.15 - c.disciplina);
    var m = cl(du.mBase + ev + ct, 0, 1);
    du.mor += (m - du.mor) * min(1, dt * 2.2);
    var tg = cl((1 - du.mor) * 1.05, 0, 1);
    du.miedo += (tg - du.miedo) * min(1, dt * (tg > du.miedo ? 1.4 : .18));
  }

  /* ======================================================================== escuadras de 5 */
  function newSq(k) {
    return { id: ++sqid, k: k, m: [], pent: null, cur: null, amet: null, carg: null, dec: null, ten: null, ord: null, ordT: -99, ordId: 0, coh: .8, cohBase: .8, cohHit: 0, cohT: -99, mor: .6, mx: 0, mz: 0, disp: 0, cont: [], tick: -9, lod: 0,
      bajas: 0, bajaT: -99, relevoT: -99, rolesDirty: 1, heridos: [], pend: [], rally: null, post: null, fuego: 0, fuegoT: 0, contT: -99, reorgT: -99, aisladoOrd: {}, yunta: null, arengaT: -99, n0: 0, dichoSq: {}, pideT: -99, contN: 0, tareaT: -99, tarea: null };
  }
  function rearmar() {
    var G = D.motor && D.motor.grupos ? D.motor.grupos() : [], i, j, s;
    for (i = D.sqs.length - 1; i >= 0; i--) { s = D.sqs[i]; for (j = s.m.length - 1; j >= 0; j--) if (!s.m[j].vivo) s.m.splice(j, 1); if (!s.m.length) D.sqs.splice(i, 1); }
    for (i = 0; i < G.length; i++) {
      var gr = G[i], cap = cfg.tamEsc + (gr.m.length > cfg.tamEsc && gr.m.length % cfg.tamEsc === 1 ? 1 : 0);
      for (j = 0; j < gr.m.length; j++) {
        var du = gr.m[j]; if (!du.vivo || du.sq) continue;
        var tgt = null;
        for (var q = 0; q < D.sqs.length; q++) { s = D.sqs[q]; if (s.k === gr.k && s.m.length < cap) { tgt = s; break; } }
        if (!tgt) { tgt = newSq(gr.k); D.sqs.push(tgt); }
        tgt.m.push(du); du.sq = tgt; tgt.rolesDirty = 1; tgt.n0 = max(tgt.n0, tgt.m.length);
        if (tgt.m.length > 1 && D.t - tgt.relevoT > 10 && tgt.reforzado !== du.id) { tgt.reforzado = du.id; if (tgt.tick > 0) { for (var u = 0; u < tgt.m.length; u++) if (tgt.m[u] !== du) evMor(tgt.m[u], .08, 18); } }
      }
    }
    for (i = 0; i < D.sqs.length; i++) if (D.sqs[i].rolesDirty) roles(D.sqs[i]);
    jerarquias();
  }
  D.rearmar = rearmar;

  function score(du) { var f = du.fic; return f.cap.experiencia * 1.0 + f.cap.disciplina * .5 + (f.curtido ? .4 : 0) + (du.jerarquia ? 1.2 : 0) + (du.fic.rango === 'pentarca' ? .5 : 0) - du.id * 1e-6; }
  /* pentarca, curtido, lineales, ametrallador y cargador según el rol */
  function roles(sq) {
    sq.rolesDirty = 0; var m = sq.m, i, du;
    for (i = 0; i < m.length; i++) { m[i].rolEsc = 'lineal'; if (m[i].cargo === 'pentarca') m[i].cargo = null; }
    var amet = null, carg = null, pent = null, cur = null;
    for (i = 0; i < m.length; i++) if (m[i].arma === 'mg' && (!amet || score(m[i]) > score(amet))) amet = m[i];
    var cand = m.filter(function (x) { return x !== amet; });
    cand.sort(function (a, b) { return score(b) - score(a); });
    pent = sq.pent && sq.pent.vivo && sq.m.indexOf(sq.pent) >= 0 && sq.pent !== amet ? sq.pent : cand[0] || amet;
    if (sq.relevoDe) { pent = sq.relevoDe; sq.relevoDe = null; }
    var rest = cand.filter(function (x) { return x !== pent; });
    if (amet && rest.length) { var junior = rest.slice().sort(function (x, y) { return score(x) - score(y); }); carg = junior[0]; }
    for (i = 0; i < rest.length; i++) if (rest[i] !== carg && rest[i].fic.curtido && (!cur || score(rest[i]) > score(cur))) cur = rest[i];
    if (pent) { pent.rolEsc = 'pentarca'; if (!pent.cargo) pent.cargo = 'pentarca'; }
    if (amet) amet.rolEsc = 'ametrallador'; if (carg) carg.rolEsc = 'cargador'; if (cur) cur.rolEsc = 'curtido';
    sq.pent = pent; sq.cur = cur; sq.amet = amet; sq.carg = carg;
    for (i = 0; i < m.length; i++) { du = m[i]; if (du.cargo !== 'teniente' && du.cargo !== 'decarca' && du !== pent) du.cargo = null; }
    if (amet && carg) { amet.yuntaPar = carg; carg.yuntaPar = amet; if (!sq.yunta) sq.yunta = { st: 'espera', t: 0, calor: 0, fetch: null }; }
    else { if (amet) amet.yuntaPar = null; if (carg) carg.yuntaPar = null; sq.yunta = null; for (i = 0; i < m.length; i++) m[i].ent.yunta = null; }
    sq.coh0 = 1;
  }
  /* decarca (dos escuadras) y teniente (sección): primero los marcados por el nivel (jerarquia), si no el mejor pentarca */
  function jerarquias() {
    var S = D.sec, i, j, du, pents = [], marcados = [];
    for (i = 0; i < D.sqs.length; i++) { var sq = D.sqs[i]; if (sq.pent && sq.pent.vivo) pents.push(sq.pent); for (j = 0; j < sq.m.length; j++) if (sq.m[j].jerarquia) marcados.push(sq.m[j]); }
    var ten = null, decs = [];
    marcados.forEach(function (x) { if (x.jerarquia === 'teniente') ten = ten && score(ten) > score(x) ? ten : x; else if (x.jerarquia === 'decarca') decs.push(x); });
    if (!ten) { var pool = pents.slice().sort(function (a, b) { return score(b) - score(a); }); ten = pool.length > 2 || (pool.length && !decs.length) ? pool[0] : null; if (ten && decs.indexOf(ten) >= 0) ten = null; }
    for (i = 0; i < pents.length; i += 2) { var d = pents[i]; if (d !== ten && decs.indexOf(d) < 0 && !marcados.length) decs.push(d); }
    pents.forEach(function (x) { if (x.cargo !== 'teniente' && x.cargo !== 'decarca') x.cargo = 'pentarca'; });
    for (i = 0; i < D.units.length; i++) { du = D.units[i]; if (du.cargo === 'teniente' || du.cargo === 'decarca') du.cargo = du.rolEsc === 'pentarca' ? 'pentarca' : null; }
    if (ten) ten.cargo = 'teniente'; decs.forEach(function (x) { if (x !== ten) x.cargo = 'decarca'; });
    S.ten = ten; S.decs = decs;
  }
  /* Juramento de la Línea: al caer el teniente asume el decarca; al caer el pentarca, el curtido más antiguo; la escuadra no se paraliza */
  function relevo(sq, cargo, caido) {
    var nuevo = null, i, m = sq.m;
    if (cargo === 'pentarca') {
      var c = m.filter(function (x) { return x.rolEsc !== 'ametrallador' || m.length === 1; }); c.sort(function (a, b) { return (b.fic.curtido ? 1 : 0) - (a.fic.curtido ? 1 : 0) || score(b) - score(a); });
      nuevo = c[0] || m[0]; sq.relevoDe = nuevo; sq.pent = nuevo;
      D.stats.relevos++; sq.relevoT = D.t; sq.cohHit = max(sq.cohHit * exp(-(D.t - sq.cohT) / 24), 0) + .38; sq.cohT = D.t;
      for (i = 0; i < m.length; i++) evMor(m[i], -.16 * (1.1 - m[i].fic.cap.valor * .5), 28);
      nuevo.cargo = 'pentarca'; nuevo.rolEsc = 'pentarca'; sq.ord = null; sq.ordT = -99;
      D.decir(caido, 'cae', { fuerza: 1 }); D.decir(nuevo, 'tomoEscuadra', { fuerza: 1 }); D.resumen(nuevo, 'toma la escuadra');
      var cu = m.filter(function (x) { return x.fic.curtido && x !== nuevo; })[0];
      setTimeout0(function () { if (cu && cu.vivo) { D.decir(cu, 'levaConmigo', { fuerza: 1 }); for (var k = 0; k < sq.m.length; k++) if (!sq.m[k].fic.curtido) evMor(sq.m[k], .1, 22); } }, 1.4);
      sq.rolesDirty = 1;
    } else {
      /* teniente / decarca: sube el de más rango de la sección (decarca → teniente; pentarca → decarca) */
      var pool = []; D.sqs.forEach(function (s) { s.m.forEach(function (x) { if (x.vivo && x !== caido) pool.push(x); }); });
      var want = cargo === 'teniente' ? ['decarca', 'pentarca'] : ['pentarca'], pick = null;
      for (var w = 0; w < want.length && !pick; w++) { var ps = pool.filter(function (x) { return x.cargo === want[w] || (want[w] === 'pentarca' && x.rolEsc === 'pentarca'); }).sort(function (a, b) { return score(b) - score(a); }); pick = ps[0] || null; }
      if (!pick) pick = pool.sort(function (a, b) { return score(b) - score(a); })[0] || null;
      if (pick) {
        pick.cargo = cargo; if (pick.jerarquia !== cargo) pick.jerarquia = cargo; D.stats.relevos++;
        pool.forEach(function (x) { evMor(x, -.2 * (1.1 - x.fic.cap.valor * .5), 34); if (x.sq) { x.sq.cohHit = max(x.sq.cohHit * exp(-(D.t - x.sq.cohT) / 24), 0) + .3; x.sq.cohT = D.t; x.sq.relevoT = D.t; } });
        D.decir(caido, 'cae', { fuerza: 1 }); D.decir(pick, cargo === 'teniente' ? 'tomoSeccion' : 'tomoEscuadra', { fuerza: 1 }); D.resumen(pick, 'asume ' + cargo);
        jerarquias();
      }
    }
  }
  var TO = []; function setTimeout0(fn, s) { TO.push({ t: D.t + s, fn: fn }); }

  /* ======================================================================== comunicación de 1922: voz, silbato y enlace a pie */
  function ruidoLocal(du) { var sq = du.sq; return sq ? cl(sq.fuego / 6, 0, 1) : 0; }
  /* devuelve {canal, demora, ok} para un mensaje de 'a' hacia 'b'; ok=false = se perdió */
  D.canal = function (a, b, simple) {
    var C = V.canales, d = hyp(a.x - b.x, a.z - b.z), ru = max(D.comm.ruido, ruidoLocal(a)), rVoz = C.voz.r * (1 - .55 * ru), canal, demora, pl;
    if (a === b) return { canal: 'voz', demora: 0, ok: true, d: 0 };
    if (d <= rVoz) { canal = 'voz'; demora = C.voz.demora + d / 340 + (1 - b.fic.cap.disciplina) * .5; pl = C.voz.perdida * (1 + ru * 2.2); }
    else if (D.comm.silbato && a.cargo && simple && d <= C.silbato.r) { canal = 'silbato'; demora = C.silbato.demora + d / 340; pl = C.silbato.perdida * (1 + ru * 1.6); }
    else { canal = 'enlace'; demora = C.enlace.base + d / C.enlace.v; pl = C.enlace.perdida + d / 900; }
    pl += D.comm.perdida; var ok = !D.comm.corte && D.rnd() > pl;
    return { canal: canal, demora: demora, ok: ok, d: d };
  };
  D.enviar = function (a, b, msg) {
    var c = D.canal(a, b, msg.tipo === 'orden'), st = D.stats; st.msg[c.canal]++; D.canalUsado = c.canal;
    if (c.canal === 'silbato' && g.VOZ40 && g.VOZ40.files && g.VOZ40.files.eis_whistle && D.rnd() < .5) { try { g.VOZ40.decir('eis_whistle'); } catch (e) { } }
    if (!c.ok) { if (msg.tipo === 'orden') st.ordenesPerdidas++; msg.perdido = (msg.perdido || 0) + 1; return c; }
    D.cola.push({ t: D.t + c.demora, a: a, b: b, msg: msg, canal: c.canal }); return c;
  };
  function recibir(b, a, msg, canal) {
    if (!b.vivo) return;
    if (msg.tipo === 'orden') {
      var o = msg.ord; b.ord = o; b.ordLast = o; b.ordAckT = D.t; b.ordRecT = D.t; msg.ack = 1; D.stats.ordenesAck++;
      b.tmp.slot = null; b.tmp.wp = 0; D.resumen(b, 'orden: ' + (V.ordenes[o.id] ? V.ordenes[o.id].txt : o.id));
    } else if (msg.tipo === 'info') {
      var c = D.nota(b, 'info', msg.x, msg.z, a.id, 6 + msg.err); c.t = D.t - (msg.edad || 0); b.tmp.informadoT = D.t; D.stats.infos = (D.stats.infos || 0) + 1;
      if (b.sq && b.sq.pent === b && D.rnd() < .5) D.decir(b, 'informeMando');
    } else if (msg.tipo === 'aviso') { b.tmp.aviso = msg.k; }
  }
  function colaTick() {
    var i, q, n = D.cola.length;
    for (i = n - 1; i >= 0; i--) { q = D.cola[i]; if (D.t >= q.t) { D.cola.splice(i, 1); recibir(q.b, q.a, q.msg, q.canal); } }
    for (i = TO.length - 1; i >= 0; i--) if (D.t >= TO[i].t) { var f = TO[i].fn; TO.splice(i, 1); try { f(); } catch (e) { } }
  }

  /* ======================================================================== órdenes con duración y condición de fin */
  function mkOrd(id, o) { o = o || {}; var d = V.ordenes[id] || { dur: 30 }; return { id: id, t0: D.t, dur: o.dur || d.dur, x: o.x, z: o.z, fx: o.fx, fz: o.fz, from: o.from, n: ++uid, wp: o.wp || null, fin: 0, suj: o.suj || null }; }
  D.mkOrd = mkOrd;
  /* emite una orden de 'de' a un conjunto de soldados (con reenvío por otro canal si no hay acuse) */
  D.ordenar = function (sq, de, id, o, miembros) {
    var ord = mkOrd(id, Object.assign({ from: de.id }, o || {})), L = miembros || sq.m, i, m, nuevo = 0;
    D.stats.ordenes++; sq.ord = sq.ord && !miembros ? ord : sq.ord; if (!miembros) { sq.ordT = D.t; sq.ordId = id; }
    for (i = 0; i < L.length; i++) {
      m = L[i]; if (m === de) { m.ord = ord; m.ordLast = ord; m.ordRecT = D.t; m.ordAckT = D.t; m.tmp.slot = null; m.tmp.wp = 0; continue; }
      var msg = { tipo: 'orden', ord: ord, ack: 0 }, c = D.enviar(de, m, msg); sq.pend.push({ a: de, b: m, msg: msg, t: D.t, tries: 0, ordId: ord.n });
      nuevo++;
    }
    var vc = { mantener: 'mantener', defender: 'defender', reagrupar: 'reagrupar', replegarse: 'replegarse', patrullar: 'patrulla', reconocer: 'reconoce', pedir_apoyo: 'pedirApoyo', esperar_refuerzos: 'refuerzos', reabastecer: 'reabastece', proteger_heridos: 'herido', carga: 'carga', acudir: 'acudeApoyo' }[id];
    if (vc) D.decir(de, vc);
    D.gestoOrden(de, id, D.canalUsado);
    return ord;
  };
  function pendTick(sq) {
    for (var i = sq.pend.length - 1; i >= 0; i--) {
      var p = sq.pend[i];
      if (p.msg.ack || !p.b.vivo || p.b.ord && p.b.ord.n === p.ordId) { sq.pend.splice(i, 1); continue; }
      if (D.t - p.t > 3.2 + p.tries * 1.5) {
        if (p.tries >= 2) { sq.pend.splice(i, 1); D.stats.ordenesFallo = (D.stats.ordenesFallo || 0) + 1; continue; }
        p.tries++; p.t = D.t; p.msg.perdido = 0; var c = D.enviar(p.a.vivo ? p.a : sq.pent || p.a, p.b, p.msg);
      }
    }
  }
  /* condición de fin de cada orden (la orden pasa a «cumplida» y el soldado conserva la última orden válida como orden permanente) */
  function ordFin(du, sq) {
    var o = du.ord; if (!o || o.fin) return;
    var el = D.t - o.t0, p = V.ordenes[o.id] || {}, ct = sq.contT > D.t - 14;
    switch (o.id) {
      case 'mantener': case 'defender': if (el > o.dur) o.fin = 'tiempo'; else if (o.id === 'defender' && du.mor < .2) o.fin = 'moral'; break;
      case 'reagrupar': case 'esperar_refuerzos': if (o.id === 'reagrupar' && hyp(du.x - o.x, du.z - o.z) < 8) o.fin = 'llego'; else if (el > o.dur) o.fin = 'tiempo'; break;
      case 'replegarse': if (hyp(du.x - o.x, du.z - o.z) < 6) o.fin = 'llego'; else if (el > o.dur) o.fin = 'tiempo'; break;
      case 'proteger_heridos': if (!o.suj || !o.suj.vivo || !o.suj.herido || el > o.dur) o.fin = 'sano'; break;
      case 'reabastecer': if (du.ammoSt === 'normal' || el > o.dur) o.fin = 'repuesto'; break;
      case 'reconocer': if (el > o.dur || (ct && el > 6)) o.fin = 'visto'; break;
      case 'patrullar': if (el > o.dur) o.fin = 'tiempo'; break;
      case 'pedir_apoyo': if (el > o.dur || !ct && el > 10) o.fin = 'cesa'; break;
      case 'carga': if (el > o.dur) o.fin = 'tiempo'; break;
      case 'acudir': if (hyp(du.x - o.x, du.z - o.z) < 9 || el > o.dur) o.fin = 'llego'; break;
      default: if (el > (o.dur || 30)) o.fin = 'tiempo';
    }
    if (o.fin) { D.resumen(du, 'fin ' + o.id + ' (' + o.fin + ')'); du.tmp.finT = D.t; }
  }

  /* qué quiere hacer cada soldado según su orden vigente (o la última válida si no recibió ninguna nueva) */
  function ordenCmd(du, sq, cmd) {
    var o = du.ord || du.ordLast, vivo = du.ord && !du.ord.fin;
    if (!o) return;
    var pent = sq.pent || du, i = sq.m.indexOf(du), n = max(1, sq.m.length), ang = (i / n) * 6.2832 + (sq.id % 5) * .4;
    switch (o.id) {
      case 'mantener': case 'defender': {
        var px = o.x !== undefined ? o.x : sq.mx, pz = o.z !== undefined ? o.z : sq.mz, r = o.id === 'defender' ? 6.5 : 4.2;
        var sx = px + Math.cos(ang) * r * (n > 1 ? 1 : 0), sz = pz + Math.sin(ang) * r * (n > 1 ? 1 : 0);
        du.tmp.slot = du.tmp.slot || [sx, sz]; sx = du.tmp.slot[0]; sz = du.tmp.slot[1];
        var d = hyp(du.x - sx, du.z - sz);
        cmd.leash = { x: px, z: pz, r: o.id === 'defender' ? cfg.leashDef : cfg.leashMant };
        if (d > 3.2) cmd.go = { x: sx, z: sz, urgent: d > 30 }; else cmd.hold = { x: sx, z: sz, r: 3 };
        var ct = D.mejorContacto(du, .15); if (ct) cmd.face = { x: ct.x, z: ct.z }; else cmd.face = { x: px + Math.cos(ang + du.tmp.scan || 0) * 30, z: pz + Math.sin(ang + du.tmp.scan || 0) * 30 };
        vigilar(du, sq, cmd); break; }
      case 'reagrupar': case 'esperar_refuerzos': {
        var rx = o.x !== undefined ? o.x : pent.x, rz = o.z !== undefined ? o.z : pent.z, dd = hyp(du.x - rx, du.z - rz);
        if (dd > 6.5) cmd.go = { x: rx + Math.cos(ang) * 3, z: rz + Math.sin(ang) * 3, urgent: dd > 18 }; else { cmd.hold = { x: rx, z: rz, r: 5 }; if (o.id === 'esperar_refuerzos') cmd.crouch = 1; }
        break; }
      case 'replegarse': {
        var bx = o.x, bz = o.z; if (bx === undefined) { var b = D.motor.base ? D.motor.base(du) : null; bx = b ? b.x : sq.mx - 25; bz = b ? b.z : sq.mz; }
        var dr = hyp(du.x - bx, du.z - bz); if (dr > 4) { cmd.go = { x: bx + Math.cos(ang) * 3, z: bz + Math.sin(ang) * 3, urgent: dr > 22 && du.dEn > 25, atras: du.dEn < 40 }; if (du.dEn < 60) cmd.face = { x: du.enX, z: du.enZ }; } else cmd.hold = { x: bx, z: bz, r: 4 };
        break; }
      case 'patrullar': {
        var wp = o.wp || (o.wp = [[sq.mx + 16, sq.mz], [sq.mx, sq.mz + 16], [sq.mx - 16, sq.mz], [sq.mx, sq.mz - 16]]); var k = (du.tmp.wp | 0) % wp.length, w = wp[k];
        if (hyp(du.x - w[0], du.z - w[1]) < 3.5) du.tmp.wp = (du.tmp.wp | 0) + 1; cmd.go = { x: w[0] + Math.cos(ang) * 2, z: w[1] + Math.sin(ang) * 2, cauto: 1 }; break; }
      case 'reconocer': {
        var scout = sq.m.slice().sort(function (a, b) { return b.fic.cap.percepcion + b.fic.pers.iniciativa - a.fic.cap.percepcion - a.fic.pers.iniciativa; })[0];
        if (du === scout) { var tx = o.x !== undefined ? o.x : sq.mx + (o.fx || 0) * 30, tz = o.z !== undefined ? o.z : sq.mz + (o.fz || 0) * 30; if (D.t - o.t0 < o.dur * .6) cmd.go = { x: tx, z: tz, cauto: 1 }; else cmd.go = { x: sq.mx, z: sq.mz, cauto: 1 }; }
        else { cmd.hold = { x: sq.mx, z: sq.mz, r: 8 }; } break; }
      case 'pedir_apoyo': { cmd.hold = { x: du.x, z: du.z, r: 2 }; cmd.crouch = 1; var c2 = D.mejorContacto(du, .15); if (c2) cmd.face = { x: c2.x, z: c2.z }; break; }
      case 'acudir': { if (o.x !== undefined && hyp(du.x - o.x, du.z - o.z) > 9) cmd.go = { x: o.x + Math.cos(ang) * 3, z: o.z + Math.sin(ang) * 3, urgent: 1 }; break; }
      case 'proteger_heridos': {
        var h = o.suj; if (!h || !h.vivo) break;
        if (du === h) { cmd.hold = { x: du.x, z: du.z, r: 1 }; cmd.crouch = 2; break; }
        var ex = h.dEn < 80 ? h.enX : sq.mx + 10, ez = h.dEn < 80 ? h.enZ : sq.mz, ux = ex - h.x, uz = ez - h.z, ul = hyp(ux, uz) || 1, off = 2.3 + (i % 2) * 1.6;
        var hx = h.x + ux / ul * off + (-uz / ul) * (i % 2 ? 1.2 : -1.2), hz = h.z + uz / ul * off + (ux / ul) * (i % 2 ? 1.2 : -1.2);
        if (hyp(du.x - hx, du.z - hz) > 2.5) cmd.go = { x: hx, z: hz, urgent: 1 }; else { cmd.hold = { x: hx, z: hz, r: 2 }; cmd.crouch = 1; } cmd.face = { x: ex, z: ez }; break; }
      case 'reabastecer': break;                                    // lo resuelve ammoLogic()
      case 'carga': cmd.carga = 1; break;
    }
    if (!vivo && o.id !== 'mantener' && o.id !== 'defender') { /* orden cumplida: queda la última posición; sin go nuevo */ if (o.id === 'replegarse' || o.id === 'reagrupar' || o.id === 'esperar_refuerzos') { /* sigue como mantener local */ } }
  }
  /* «mantener posición» no es quedarse quieto: cambia de postura, vigila sectores y se comunica */
  function vigilar(du, sq, cmd) {
    du.posT -= 1; var c = D.mejorContacto(du, .2);
    if (du.tmp.vigT === undefined || D.t > du.tmp.vigT) {
      du.tmp.vigT = D.t + 3 + D.rnd() * 6; du.postura = (du.postura + 1) % 3; du.tmp.scan = (D.rnd() - .5) * 2.4; D.stats.posturas = (D.stats.posturas || 0) + 1;
      if (!c && D.rnd() < .22) D.decir(du, 'vigila');
    }
    cmd.crouch = max(cmd.crouch || 0, du.postura === 1 ? 1 : 0);
    if (c && D.categoria(c) === 'sospechoso' && D.rnd() < .01) D.decir(du, 'movRoca');
  }

  /* ======================================================================== situación y criterio del pentarca */
  function sqEstado(sq) {
    var m = sq.m, n = m.length, i, x = 0, z = 0, mor = 0, du;
    if (!n) return;
    for (i = 0; i < n; i++) { du = m[i]; x += du.x; z += du.z; mor += du.mor; } sq.mx = x / n; sq.mz = z / n; sq.mor = mor / n;
    var disp = 0; for (i = 0; i < n; i++) disp += hyp(m[i].x - sq.mx, m[i].z - sq.mz); sq.disp = disp / n;
    var disc = 0; for (i = 0; i < n; i++) disc += m[i].fic.cap.disciplina; disc /= n;
    var rf = V.regiones[(sq.pent || m[0]).fic.region].form || 1;
    sq.cohBase = cl((.5 + .38 * disc) * (rf > 1 ? 1.08 : 1), .3, .98);
    var form = cl(1 - max(0, sq.disp - 6) / 28, 0, 1), hit = sq.cohHit * exp(-(D.t - sq.cohT) / 24);
    sq.coh = cl(sq.cohBase * (.35 + .65 * form) - hit * (1 - disc * .35), 0, 1);
    sq.fuego *= .9; for (i = 0; i < n; i++) { du = m[i]; var nA = 0, nC = 0; for (var j = 0; j < n; j++) { if (j === i) continue; var o = m[j]; if (hyp(o.x - du.x, o.z - du.z) < 14) { nA++; if (o.fic.curtido) nC++; } } du.nAmigos = nA; du.nCurtidos = nC; }
    /* contactos compartidos por la escuadra (sólo llegan por informes: ver informar()) */
    var cc = 0; for (i = 0; i < n; i++) if (m[i].vis) cc++; if (cc) sq.contT = D.t;
  }
  /* un soldado informa a su pentarca (y éste a la escuadra) un contacto: llega con demora y puede perderse (comunicación simulada) */
  D.informar = function (du, c, tipo) {
    var sq = du.sq; if (!sq || !sq.pent || !c) return;
    var msg = { tipo: 'info', x: c.x, z: c.z, err: c.err || 0, edad: D.t - c.t, k: tipo };
    if (sq.pent !== du) D.enviar(du, sq.pent, msg);
    for (var i = 0; i < sq.m.length; i++) { var o = sq.m[i]; if (o === du || o === sq.pent) continue; if (D.t - (o.tmp.informadoT || -99) < 4) continue; D.enviar(sq.pent === du ? du : du, o, { tipo: 'info', x: c.x, z: c.z, err: (c.err || 0) + 4, edad: D.t - c.t, k: tipo }); }
  };
  function mando(sq) {
    var pent = sq.pent; if (!pent || !pent.vivo || !sq.m.length) return;
    var n = sq.m.length, t = D.t, ord = sq.ord, i, du;
    /* 1. aislados: detectar y mandar a reagrupar */
    for (i = 0; i < n; i++) {
      du = sq.m[i]; if (du === pent) continue; var dd = hyp(du.x - pent.x, du.z - pent.z), dc = hyp(du.x - sq.mx, du.z - sq.mz);
      var near = 0; for (var j = 0; j < n; j++) if (j !== i && hyp(sq.m[j].x - du.x, sq.m[j].z - du.z) < cfg.aislado) near++;
      if (near === 0 && n > 1 && dd > cfg.aislado) { du.aisladoT += sq.dtM || 1; } else du.aisladoT = max(0, du.aisladoT - 2);
      var was = du.aislado; du.aislado = du.aisladoT > cfg.aisladoT ? 1 : 0;
      if (du.aislado && !was) { D.stats.aislados++; sq.aisladoOrd[du.id] = -99; D.resumen(du, 'aislado'); if (D.rnd() < .8) D.decir(du, 'aislado'); du.tmp.aisT0 = t; }
      if (du.aislado && t - (sq.aisladoOrd[du.id] || -99) > 6 && !(du.ord && du.ord.id === 'reagrupar' && !du.ord.fin)) { sq.aisladoOrd[du.id] = t; D.stats.reagrupa++; D.ordenar(sq, pent, 'reagrupar', { x: pent.x, z: pent.z, dur: 30 }, [du]); }
      /* si el aislado no recibe nada: su iniciativa lo hace volver solo (actúa localmente) */
      if (du.aislado && t - du.tmp.aisT0 > 7 && du.fic.pers.iniciativa > .35 && !(du.ord && du.ord.id === 'reagrupar')) { du.ord = mkOrd('reagrupar', { x: sq.mx, z: sq.mz, dur: 30 }); du.ordLast = du.ord; }
      if (!du.aislado && was) { du.tmp.aisT0 = 0; D.resumen(du, 'vuelve a la escuadra'); }
    }
    /* 2. heridos: avisan y los protegen (Fase III hará al sanitario completo) */
    for (i = 0; i < n; i++) { du = sq.m[i]; var hr = du.hpR < .5; if (hr && !du.herido) { du.herido = 1; sq.heridos.push(du); D.stats.heridos++; D.decir(du, 'herido', { fuerza: 1 }); D.resumen(du, 'herido'); evMor(du, -.04, 20); } else if (!hr && du.herido && du.hpR > .65) { du.herido = 0; sq.heridos = sq.heridos.filter(function (h) { return h !== du; }); } }
    var curOrd = sq.ord, pri = curOrd ? { replegarse: 6, proteger_heridos: 5, carga: 5, pedir_apoyo: 4, reabastecer: 3, defender: 2, mantener: 2, reagrupar: 3 }[curOrd.id] || 1 : 0, act = curOrd && !curOrd.fin && t - sq.ordT < curOrd.dur;
    function emitir(id, o, p, miembros) { if (act && pri >= p && curOrd.id !== id) return false; if (act && curOrd.id === id && t - sq.ordT < 8) return false; if (t - sq.ordT < 3 && pri >= p) return false; D.ordenar(sq, pent, id, o, miembros); return true; }
    /* heridos */
    if (sq.heridos.length) {
      var h = sq.heridos[0], helpers = sq.m.filter(function (x) { return x !== h && !x.herido && x.rolEsc !== 'ametrallador'; }).sort(function (a, b) { return hyp(a.x - h.x, a.z - h.z) - hyp(b.x - h.x, b.z - h.z); }).slice(0, 2);
      if (helpers.length && !(act && curOrd.id === 'proteger_heridos' && curOrd.suj === h)) { var dl = D.ordenar(sq, pent, 'proteger_heridos', { suj: h, dur: 35 }, helpers.concat([h])); sq.ordT = t; sq.ord = dl; D.decir(helpers[0], 'protegeHerido'); }
    }
    /* 3. moral rota: repliegue ordenado, salvo que la terquedad de los de las Coronas sostenga la línea */
    var terq = 0; for (i = 0; i < n; i++) terq += sq.m[i].fic.pers.terquedad; terq /= n;
    var frac = sq.bajas / max(1, sq.n0), umbral = .27 - terq * .1 - (sq.cur ? .03 : 0);
    if ((sq.mor < umbral || (frac >= .6 && n <= 2)) && t - sq.contT < 20) { if (emitir('replegarse', {}, 6)) { D.stats.repliegues = (D.stats.repliegues || 0) + 1; } }
    /* 4. munición baja de la escuadra */
    var bajaM = 0; for (i = 0; i < n; i++) if (sq.m[i].ammoSt !== 'normal') bajaM++;
    if (bajaM >= max(2, n * .5) && !(act && pri >= 3)) { emitir('reabastecer', {}, 3); }
    /* 5. contacto fuerte: pide apoyo al decarca / escuadra vecina */
    var cf = 0, sp = 0; for (i = 0; i < n; i++) { if (sq.m[i].vis) cf++; sp += sq.m[i].sup; }
    sq.contN = cf;
    if (cf >= 2 && sp / n > .5 && t - sq.pideT > 30 && sq.mor < .62) { sq.pideT = t; pedirApoyo(sq, pent); }
    /* 6. reorganización tras el choque */
    var quiet = t - sq.contT > 9 && sq.contT > 0;
    if (quiet && (sq.disp > 11 || sq.coh < .5) && t - sq.reorgT > 20 && !(act && pri >= 3)) { sq.reorgT = t; D.stats.reorg = (D.stats.reorg || 0) + 1; roles(sq); D.ordenar(sq, pent, 'reagrupar', { x: sq.mx + (pent.x - sq.mx) * .6, z: sq.mz + (pent.z - sq.mz) * .6, dur: 22 }); sq.ord.reorg = 1; }
    /* 7. terreno de defensa que da el motor del nivel (orden de mantener, puestos) */
    var df = D.motor.defensivo ? D.motor.defensivo(sq) : null;
    if (df && !act) { D.ordenar(sq, pent, df.id || 'mantener', { x: df.x, z: df.z, dur: df.dur || 70 }); }
    /* 8. arenga / «línea, firmes» al empezar un contacto o al relevar el mando */
    if (cf && t - sq.arengaT > 28 && (pent.cargo === 'teniente' || pent.cargo === 'decarca' || pent.fic.cap.valor > .55 || pent.fic.curtido)) { arengar(sq, pent); }
    /* 9. cuando no hay nada que mandar y pasa un rato, el pentarca da una tarea (patrullar / reconocer) */
    if (!act && !df && quiet && t - sq.tareaT > 40 && pent.fic.pers.iniciativa > .3 && t - sq.contT > 25) { sq.tareaT = t; var b = pent.fic.pers.iniciativa > .55 ? 'reconocer' : 'patrullar'; D.ordenar(sq, pent, b, { fx: Math.sin(sq.id), fz: Math.cos(sq.id) }); }
  }
  function pedirApoyo(sq, pent) {
    D.ordenar(sq, pent, 'pedir_apoyo', {}); D.stats.pideApoyo = (D.stats.pideApoyo || 0) + 1; var best = null, bd = 160;
    for (var i = 0; i < D.sqs.length; i++) { var o = D.sqs[i]; if (o === sq || !o.pent || !o.m.length) continue; var d = hyp(o.mx - sq.mx, o.mz - sq.mz); if (d < bd && o.mor > .35) { bd = d; best = o; } }
    if (best) {
      var dec = (D.sec.decs.filter(function (x) { return x.vivo; })[0]) || best.pent;
      D.enviar(pent, dec, { tipo: 'aviso', k: 'apoyo' });
      D.ordenar(best, dec === pent ? best.pent : (best.pent || dec), 'acudir', { x: sq.mx, z: sq.mz, dur: 40 }); D.stats.acuden = (D.stats.acuden || 0) + 1;
    }
  }
  /* arenga del oficial/pentarca: engancha el clip «ordenar» de PROCSOLD (si existe) y sube la moral de los cercanos */
  function arengar(sq, jefe) {
    sq.arengaT = D.t; D.stats.arengas++; var ps = jefe.ent && jefe.ent.ps;
    if (ps) { try { ps.ordT = -99; } catch (e) { } }                      // PROCSOLD dispara 'ordenar'/'sable_ordenar' en su próximo cuadro
    D.decir(jefe, D.rnd() < .5 ? 'arenga' : 'firmes', { fuerza: 1 });
    for (var i = 0; i < sq.m.length; i++) { var o = sq.m[i]; if (hyp(o.x - jefe.x, o.z - jefe.z) < 28) evMor(o, (.08 + jefe.fic.cap.valor * .08) * (o.fic.curtido ? .6 : 1.1), 26); }
    jefe.heroT = max(jefe.heroT, D.t + 8);
  }
  /* si PROCSOLD arranca la animación de ordenar por su cuenta, también cuenta como arenga (engancharlo) */
  function vigilaArenga(sq) {
    var j = sq.pent; if (!j || !j.ent || !j.ent.ps) return; var c = j.ent.ps.clip;
    if ((c === 'ordenar' || c === 'sable_ordenar') && j.ent.ps.nuevo !== j.tmp.psSeen) { j.tmp.psSeen = j.ent.ps.nuevo; if (D.t - sq.arengaT > 8) { sq.arengaT = D.t; D.stats.arengas++; D.stats.arengasAnim = (D.stats.arengasAnim || 0) + 1; D.decir(j, 'firmes'); for (var i = 0; i < sq.m.length; i++) if (hyp(sq.m[i].x - j.x, sq.m[i].z - j.z) < 26) evMor(sq.m[i], .06, 20); } }
  }

  /* ======================================================================== el teniente reparte tareas a las escuadras */
  function seccion() {
    var S = D.sec, ten = S.ten; if (!ten || !ten.vivo || D.sqs.length < 2) return;
    var libres = D.sqs.filter(function (s) { return s.pent && !(s.ord && !s.ord.fin && D.t - s.ordT < s.ord.dur); });
    if (D.t - (S.tareaT || -99) < 22 || !libres.length) return; S.tareaT = D.t;
    var fuerte = libres.slice().sort(function (a, b) { return b.m.length * b.mor - a.m.length * a.mor; })[0];
    if (fuerte && fuerte.contT < D.t - 15) { D.ordenar(fuerte, fuerte.pent, 'reconocer', { fx: Math.sin(D.t), fz: Math.cos(D.t) }); D.stats.tareas = (D.stats.tareas || 0) + 1; }
  }

  /* ======================================================================== munición propia */
  function ammoLogic(du, sq) {
    var tot = du.mag + du.res, mm = max(1, du.magMax), prev = du.ammoSt, poca = tot <= mm * 2 || tot < (du.res0 + mm) * .26;
    du.ammoSt = tot <= 0 ? 'sin' : (du.mag <= 0 && du.res <= 0) ? 'sin' : poca ? 'poca' : 'normal';
    if (du.usaSec && du.ammoSt !== 'sin' && tot > mm * 3) { du.usaSec = 0; if (D.motor.secundaria) D.motor.secundaria(du, 0); }
    if (du.ammoSt === prev) { ahorro(du); }
    else {
      if (du.ammoSt === 'poca') { D.decir(du, 'pocoPlomo'); if (sq && sq.pent && sq.pent !== du) D.enviar(du, sq.pent, { tipo: 'aviso', k: 'poca' }); D.resumen(du, 'poca munición'); du.cmd.fireK = 1.6; }
      if (du.ammoSt === 'sin') { D.stats.sinMun++; D.decir(du, 'sinPeines', { fuerza: 1 }); D.resumen(du, 'sin munición'); du.fic.memoria.sustos++; }
      if (du.ammoSt === 'normal') du.cmd.fireK = 1;
    }
    if (du.ammoSt === 'normal') { du.cmd.fireK = 1; return; }
    ahorro(du);
    /* secundaria cuando casi no queda (y tiene) */
    if (du.tieneSec && !du.usaSec && tot <= mm && du.dEn < 28 && D.motor.secundaria) { du.usaSec = 1; D.motor.secundaria(du, 1); D.decir(du, 'secundaria'); D.stats.secundaria = (D.stats.secundaria || 0) + 1; }
    /* pedir munición: a un compañero cercano, o a un depósito si existe */
    var rq = du.tmp.pedido;
    if (!rq && D.t - (du.tmp.pedT || -99) > 14 && du.ammoSt !== 'normal') {
      du.tmp.pedT = D.t; var donor = null, bs = 0;
      if (sq) for (var i = 0; i < sq.m.length; i++) { var o = sq.m[i]; if (o === du || !o.vivo || o.herido) continue; var d = hyp(o.x - du.x, o.z - du.z), sob = o.res - o.res0 * .4; if (d < 45 && sob > 3 && o.arma !== 'mg' || (d < 45 && o.arma === 'mg' && du.arma === 'mg' && sob > 3)) { var s = sob - d * .2 + (o.rolEsc === 'cargador' ? 8 : 0) + (o.fic.pers.camaraderia * 4); if (s > bs) { bs = s; donor = o; } } }
      var dep = D.motor.deposito ? D.motor.deposito(du) : null;
      D.stats.pedidosMun++; D.decir(du, 'pidoMunicion');
      if (donor && (!dep || hyp(donor.x - du.x, donor.z - du.z) < dep.d + 20)) du.tmp.pedido = { tipo: 'cmp', de: donor, t: D.t };
      else if (dep && dep.d < 140) du.tmp.pedido = { tipo: 'dep', dep: dep, t: D.t };
      else if (du.ammoSt === 'sin') du.tmp.pedido = { tipo: 'atras', t: D.t };
      if (du.tmp.pedido && du.tmp.pedido.tipo === 'cmp' && sq && sq.pent) D.enviar(du, du.tmp.pedido.de, { tipo: 'aviso', k: 'pide' });
    }
  }
  function ahorro(du) { du.cmd.fireK = du.ammoSt === 'sin' ? 99 : du.ammoSt === 'poca' ? 1.7 : 1; }
  function pedidoCmd(du, cmd) {
    var rq = du.tmp.pedido; if (!rq) return;
    if (D.t - rq.t > 24 || du.ammoSt === 'normal') { if (du.ammoSt !== 'sin' || D.t - rq.t > 24) du.tmp.pedido = null; if (du.ammoSt === 'normal') return; }
    if (rq.tipo === 'cmp') {
      var o = rq.de; if (!o || !o.vivo || o.res <= 3) { du.tmp.pedido = null; return; }
      var d = hyp(o.x - du.x, o.z - du.z);
      if (d > 3) { cmd.go = { x: o.x, z: o.z, urgent: du.dEn > 30 }; o.cmd.hold = o.cmd.hold || { x: o.x, z: o.z, r: 2 }; o.tmp.espera = D.t + 4; }
      else { var n = max(0, min(o.res - o.res0 * .25, (du.res0 + du.magMax) * .55 - du.mag - du.res)); n = Math.round(max(n, min(o.res, du.magMax * 2))); if (n > 0 && D.motor.dar(o, du, n)) { D.stats.trasfMun++; D.decir(o, 'daMunicion'); D.resumen(du, 'recibe ' + n); } du.tmp.pedido = null; }
    } else if (rq.tipo === 'dep') {
      var dep = rq.dep, dd = hyp(dep.x - du.x, dep.z - du.z);
      if (dd > 3) cmd.go = { x: dep.x, z: dep.z, urgent: du.dEn > 30 };
      else { if (D.motor.reponer) D.motor.reponer(du, dep); D.stats.repone = (D.stats.repone || 0) + 1; du.tmp.pedido = null; D.resumen(du, 'repone en depósito'); }
    } else if (rq.tipo === 'atras') {
      /* sin munición y sin a quién pedirle: no se queda congelado ni repite el tiro vacío; se repliega hacia los suyos */
      var sq = du.sq, px = sq && sq.pent && sq.pent !== du ? sq.pent.x : (sq ? sq.mx : du.x), pz = sq && sq.pent && sq.pent !== du ? sq.pent.z : (sq ? sq.mz : du.z);
      if (hyp(px - du.x, pz - du.z) > 5) cmd.go = { x: px, z: pz, atras: du.dEn < 30 }; else cmd.hold = { x: du.x, z: du.z, r: 3 };
      cmd.crouch = max(cmd.crouch || 0, 1);
    }
  }

  /* carga a la bayoneta: excepcional, condicionada por moral, cohesión y orden del mando */
  D.cargaOK = function (du, d) {
    var sq = du.sq, c = du.fic.cap, p = du.fic.pers; if (!sq || !du.vivo) { D.stats.cargasNo++; return false; }
    var orden = du.ord && du.ord.id === 'carga' && !du.ord.fin;
    var base = sq.coh >= .55 && du.mor >= .6 && du.miedo < .45 && d < cfg.cargaDist && du.hpR > .4;
    var ok = false;
    if (orden && base) ok = true;
    else if (base && du.ammoSt === 'sin' && d < 6 && c.valor > .75 && du.mor > .75 && sq.coh >= .6 && p.prudencia < .55 && D.rnd() < .12) ok = true;      // el heroico individual: muy raro
    if (ok) D.stats.cargas++; else D.stats.cargasNo++;
    return ok;
  };
  /* el pentarca decide ordenar la carga: sólo con moral y cohesión altas, enemigo cerca y varios hombres a la vista */
  function considerarCarga(sq) {
    var p = sq.pent; if (!p || sq.m.length < 3 || D.t - (sq.cargaT || -99) < 60) return;
    var cerca = sq.m.filter(function (x) { return x.vis && x.dEn < cfg.cargaDist + 4; }).length;
    if (cerca >= 2 && sq.coh >= .65 && sq.mor >= .66 && p.mor >= .7 && p.fic.cap.valor > .55 && D.rnd() < .22) { sq.cargaT = D.t; D.ordenar(sq, p, 'carga', {}); }
  }

  /* ======================================================================== la Yunta (ametrallador + cargador) */
  function yunta(sq, dt) {
    var Y = sq.yunta, a = sq.amet, c = sq.carg, YC = V.yunta; if (!Y || !a || !c || !a.vivo || !c.vivo || !a.leido || !c.leido) return;
    var d = hyp(a.x - c.x, a.z - c.z), juntos = d < 4.5;
    Y.calor = max(0, Y.calor - YC.enfria * dt); if (a.calor > Y.calor) Y.calor = a.calor; a.calor = Y.calor;
    var tira = D.t - a.ultimoTiro < 1.2;
    switch (Y.st) {
      case 'espera': case 'fuego':
        Y.st = tira || a.vis ? 'fuego' : 'espera';
        if (a.mag <= 0 && a.res > 0) { Y.st = 'cinta'; Y.t = 0; D.stats.yunta.cinta++; D.decir(a, 'yuntaCinta', { fuerza: 1 }); }
        else if (Y.calor >= YC.calorCambio) { Y.st = 'canon'; Y.t = 0; D.stats.yunta.canon++; D.decir(a, 'yuntaCanon', { fuerza: 1 }); }
        else if (a.mag + a.res <= a.magMax * .5 && !Y.fetch && D.t - (Y.fetchT || -99) > 30 && !a.vis) { Y.st = 'busca'; Y.t = 0; Y.fetch = D.motor.deposito ? D.motor.deposito(c) : null; Y.fetchT = D.t; D.stats.yunta.busca++; D.decir(c, 'yuntaBusca'); }
        else if (a.mag <= 0 && a.res <= 0) { Y.st = 'espera'; if (!Y.fetch && D.t - (Y.fetchT || -99) > 12) { Y.st = 'busca'; Y.t = 0; Y.fetch = D.motor.deposito ? D.motor.deposito(c) : null; Y.fetchT = D.t; D.stats.yunta.busca++; D.decir(c, 'yuntaBusca'); } }
        break;
      case 'cinta': Y.t += juntos ? dt : dt * .15; if (Y.t >= YC.tCinta) { var n = min(a.magMax, a.res); if (D.motor.cargarCinta) D.motor.cargarCinta(a, n); Y.st = 'espera'; Y.t = 0; D.decir(c, 'yuntaListo'); } break;
      case 'canon': Y.t += juntos ? dt : dt * .3; if (Y.t >= YC.tCanon * (juntos ? 1 : 1.8)) { Y.calor = 2; a.calor = 2; Y.st = 'espera'; Y.t = 0; D.decir(c, 'yuntaListo'); } break;
      case 'busca':
        Y.t += dt; var dep = Y.fetch; if (!dep) { Y.st = 'espera'; break; }
        if (!Y.vuelve) { if (hyp(c.x - dep.x, c.z - dep.z) < 3.2) { Y.vuelve = 1; if (D.motor.reponerPar) D.motor.reponerPar(a, c, dep); else if (D.motor.reponer) D.motor.reponer(a, dep); D.resumen(c, 'trae cintas'); } else if (Y.t > 60) { Y.vuelve = 1; } }
        else if (juntos) { Y.st = 'espera'; Y.vuelve = 0; Y.fetch = null; D.decir(c, 'yuntaListo'); D.stats.yunta.vuelve = (D.stats.yunta.vuelve || 0) + 1; }
        break;
    }
    Y.fuego = (Y.st === 'fuego' || Y.st === 'espera') ? 1 : 0;
    var ey = { rol: 'ametrallador', par: c.ent, st: Y.st, calor: +Y.calor.toFixed(2), cinta: a.mag, reserva: a.res, juntos: juntos ? 1 : 0 };
    a.ent.yunta = ey; c.ent.yunta = { rol: 'cargador', par: a.ent, st: Y.st, calor: ey.calor, cinta: a.mag, reserva: a.res, juntos: ey.juntos };
  }
  function yuntaCmd(du, sq, cmd) {
    var Y = sq.yunta; if (!Y) return;
    if (du.rolEsc === 'ametrallador') { if (Y.st === 'cinta' || Y.st === 'canon') { cmd.fire = 0; cmd.crouch = max(cmd.crouch, 1); } if (Y.st === 'espera' && du.mag <= 0) cmd.fire = 0; }
    else if (du.rolEsc === 'cargador') {
      var a = sq.amet; if (!a || !a.vivo) return;
      if (Y.st === 'busca') { var dep = Y.fetch; if (!Y.vuelve && dep) cmd.go = { x: dep.x, z: dep.z, urgent: 1 }; else cmd.go = { x: a.x - 1.2, z: a.z + 1.2, urgent: 1 }; }
      else if (hyp(du.x - a.x, du.z - a.z) > 4.2) cmd.go = { x: a.x - 1.2, z: a.z + 1.2, urgent: hyp(du.x - a.x, du.z - a.z) > 18 };
      else { cmd.hold = { x: a.x - 1.2, z: a.z + 1.2, r: 2 }; cmd.face = a.cmd.face || { x: du.enX, z: du.enZ }; }
    }
  }

  /* ======================================================================== movimiento según contexto (marcha, carrera, cauteloso, agachado, tendido, arrastre, retroceso, reorganización, descanso) */
  function decidirMov(du, sq, cmd) {
    var o = du.ord && !du.ord.fin ? du.ord : null, enemigo = du.dEn < 70, ccon = D.mejorContacto(du, .3), cat = ccon ? D.categoria(ccon) : null;
    var m = 'marcha', k = 1, cr = cmd.crouch || 0, fat = du.fat, ter = du.ter;
    var seguro = !enemigo && !cat && du.sup < .1 && !du.vis;
    if (du.hpR < .3) { m = 'arrastre'; k = .3; cr = 2; }
    else if (du.sup > .85 && ter === 'abierto' && !du.cover && du.moving < .6) { m = 'tendido'; k = 0; cr = 2; }
    else if (fat > .85 && seguro) { m = 'descanso'; k = 0; cr = max(cr, 1); }
    else if (cmd.go && cmd.go.atras && du.dEn < 40) { m = 'retroceso'; k = .62; }
    else if (cmd.go && cmd.go.urgent && fat < .8 && du.sup < .6) { m = 'carrera'; k = 1.3; }
    else if (du.sup > .35 || (enemigo && du.vis)) { m = 'agachado'; k = .58; cr = max(cr, 1); }
    else if (cat === 'sospechoso' || cat === 'sonido' || cmd.go && cmd.go.cauto || (cat === 'informado' && du.dEn < 60)) { m = 'cauteloso'; k = .62; }
    else if (sq && D.t - sq.reorgT < 25 && o && o.reorg) { m = 'reorg'; k = .88; }
    else if (seguro && fat > .5 && !cmd.go) { m = 'descanso'; k = 0; }
    var T = V.terrenos[ter] || V.terrenos.abierto, R = V.regiones[du.fic.region];
    k *= T.vel;
    /* pendiente y frío (Paso de Corona): los montañeses pagan menos; los demás frenan en la subida */
    var pend = du.pend || 0; if (pend > .04) k *= cl(1 - pend * 1.4 * R.slope, .55, 1);
    if (fat > .6) k *= cl(1 - (fat - .6) * 1.3, .45, 1);
    cmd.mov = m; cmd.spK = k; cmd.crouch = cr;
    if (du.mov !== m) { du.movT = D.t; du.mov = m; D.stats.movs = D.stats.movs || {}; D.stats.movs[m] = (D.stats.movs[m] || 0) + 1; }
  }
  function fatiga(du, dt) {
    var c = du.fic.cap, R = V.regiones[du.fic.region], resK = 1.35 - c.resistencia * .72, mv = du.mov, f = du.fat;
    var base = { carrera: .02, marcha: .0055, cauteloso: .0045, agachado: .0085, arrastre: .02, retroceso: .011, reorg: .007, tendido: -.006, descanso: -.032 }[mv];
    if (base === undefined) base = .004;
    if (du.moving < .5 && base > 0) base = -.014 * (.6 + c.resistencia);
    else if (base > 0) { var pend = du.pend || 0; if (pend > .04) base *= 1 + pend * 6 * R.slope; base += D.frio() * .0035 * R.frio; base *= resK; }
    du.fat = cl(f + base * dt * (du.moving < .5 && base > 0 ? 1 : 1), 0, 1);
  }

  /* ======================================================================== por soldado: decisión (LOD 0/1) */
  function unitTick(du, sq, dt) {
    var M = D.motor; M.leer(du); du.leido = 1;
    var p = du.fic.pers, c = du.fic.cap, cmd = du.cmd;
    cmd.go = null; cmd.hold = null; cmd.face = null; cmd.leash = null; cmd.fire = 1; cmd.carga = 0; cmd.crouch = 0;
    du.ter = D.terreno(du.x, du.z); du.pend = du.tmp.hx !== undefined ? D.pendiente(du.x, du.z, du.x - du.tmp.hx, du.z - du.tmp.hz) : 0; du.tmp.hx = du.x; du.tmp.hz = du.z;
    D.decae(du, dt);
    var ct = D.mejorContacto(du, .25), cat = ct ? D.categoria(ct) : null;
    du.amenaza = cat === 'confirmado' ? 1 : cat === 'informado' ? .6 : cat === 'sospechoso' || cat === 'sonido' ? .4 : cat === 'viejo' ? .15 : 0;
    moralTick(du, dt); fatiga(du, dt);
    var st = D.estadoPsico(du); if (st !== du.est) { du.est = st; du.estT = D.t; D.resumen(du, 'estado ' + st); if (st === 'exhausto') D.decir(du, 'exhausto'); }
    if (du.fat > .9 && du.ammoSt !== 'sin') du.est = 'exhausto';
    ammoLogic(du, sq);
    /* órdenes vigentes */
    if (sq) { ordFin(du, sq); ordenCmd(du, sq, cmd); yuntaCmd(du, sq, cmd); }
    pedidoCmd(du, cmd);
    /* sin munición: nada de tiro vacío */
    if (du.ammoSt === 'sin') cmd.fire = 0;
    /* sin órdenes: conserva la última válida y actúa localmente; lo avisa si está bajo presión */
    if (!du.ord && !du.ordLast && sq && sq.pent && sq.pent !== du && D.t - du.ordRecT > 25 && du.sup > .3) { D.decir(du, 'comunicacionPerdida'); du.ordRecT = D.t; }
    if (sq && sq.pent && sq.pent !== du && D.t - du.ordAckT > 30 && du.ordLast && du.sup > .3 && D.t - (du.tmp.sinEnlaceT || -99) > 30) { du.tmp.sinEnlaceT = D.t; D.decir(du, 'comunicacionPerdida'); D.stats.sinEnlace = (D.stats.sinEnlace || 0) + 1; }
    /* iniciativa: el que oye algo sospechoso lo investiga y avisa (puede equivocarse) */
    if ((cat === 'sonido' || cat === 'sospechoso') && ct && !du.tmp.invT && p.iniciativa > .45 && !cmd.go && !cmd.hold && du.ammoSt !== 'sin') {
      du.tmp.invT = D.t + 14; D.stats.investigan++; D.decir(du, cat === 'sonido' ? 'sonido' : (ct.src === 'roca' ? 'movRoca' : 'movimiento'));
      if (du.fic.pers.prudencia < .7 && D.t - (du.ordRecT) > 3) cmd.go = { x: ct.x, z: ct.z, cauto: 1 };
      D.informar(du, ct, cat);
    }
    if (du.tmp.invT && D.t > du.tmp.invT) du.tmp.invT = 0;
    if (cat === 'confirmado' && du.tmp.contT0 === undefined || cat === 'confirmado' && D.t - (du.tmp.contT0 || 0) > 8) { du.tmp.contT0 = D.t; D.informar(du, ct, 'conf'); if (D.rnd() < .5) D.decir(du, 'contacto'); }
    if (du.tmp.espera && D.t < du.tmp.espera) cmd.hold = cmd.hold || { x: du.x, z: du.z, r: 2 };
    decidirMov(du, sq, cmd);
    /* modificadores transitorios sobre los persistentes (el cerebro BRAIN50 ya suma el miedo en AI33: se evita contarlo dos veces) */
    var mo = cmd.mod, b = du.mod, fa = du.fat, ex = du.est === 'exhausto' ? 1 : 0, T = V.terrenos[du.ter] || V.terrenos.abierto;
    var tr = cmd.tr || (cmd.tr = { acc: 1, react: 1, ear: 1, eye: 1, adv: 1 });
    tr.acc = (1 + fa * .38 + (du.ammoSt === 'poca' ? -.05 : 0)) * (cmd.mov === 'tendido' ? .85 : cmd.mov === 'agachado' ? .93 : 1);
    tr.react = 1 + fa * .3 + ex * .3; tr.ear = T.oido * (1 - fa * .1); tr.eye = T.vista * (1 - fa * .12);
    tr.adv = (du.est === 'heroico' ? 1.25 : 1) * (1 - fa * .35);
    mo.acc = b.acc * tr.acc; mo.react = b.react * tr.react; mo.ear = b.ear * tr.ear; mo.eye = b.eye * tr.eye;
    mo.cov = b.cov * (1 + du.miedo * .3); mo.adv = b.adv * tr.adv * (1 - du.miedo * .5); mo.brave = b.brave * (.7 + du.mor * .45); mo.sup = b.sup;
  }

  /* ======================================================================== por escuadra (LOD) */
  function sqTick(sq, dt) {
    sq.dtM = dt; sqEstado(sq); pendTick(sq); vigilaArenga(sq);
    if (sq.rolesDirty) roles(sq);
    yunta(sq, dt);
    mando(sq); considerarCarga(sq);
    for (var i = 0; i < sq.m.length; i++) { var du = sq.m[i]; if (du.ord && sq.m.length) ordFin(du, sq); }
    if (sq.ord && sq.pent && sq.pent.ord !== sq.ord && sq.pent.ord && sq.pent.ord.n !== sq.ord.n) sq.ord = sq.pent.ord;
  }

  /* ======================================================================== bucle maestro con LOD y presupuesto */
  var rr = 0, sqRR = 0, rearT = 0, secT = 0;
  D.frame = function (dt) {
    if (!D.on || !D.motor) return; var t0 = performance.now(); dt = min(dt, .12); D.t += dt;
    var M = D.motor, i, du, n = D.units.length, budget = cfg.maxMs, done = 0, ms;
    colaTick();
    rearT -= dt; if (rearT <= 0) { rearT = cfg.rearmar; rearmar(); }
    /* soldados: round-robin con presupuesto; LOD define el intervalo */
    var lim = min(n, 400), cnt = 0;
    for (i = 0; i < lim && done < cfg.maxUnits; i++) {
      rr = (rr + 1) % n; du = D.units[rr]; if (!du || !du.vivo) continue; cnt++;
      if (D.t < du.nextT) continue;
      var cd = M.camDist ? M.camDist(du) : 0; du.lod = cd < cfg.lodNear || du.vis ? 0 : cd < cfg.lodMid ? 1 : 2;
      var iv = cfg.intUnit[du.lod]; du.nextT = D.t + iv * (.85 + D.rnd() * .3);
      var ddt = min(2.5, D.t - (du.lastT || D.t - iv)); du.lastT = D.t;
      if (du.lod === 2 && du.sq && du.sq.pent && du.sq.pent !== du) { M.leer(du); du.leido = 1; du.tmp.hx = du.x; du.tmp.hz = du.z; moralTick(du, ddt); du.fat = max(0, du.fat - .01 * ddt); ammoLogic(du, du.sq); ordenCmd(du, du.sq, resetCmd(du)); decidirMov(du, du.sq, du.cmd); }
      else unitTick(du, du.sq, ddt);
      if (M.apply) M.apply(du, du.lod === 2 ? .3 : 1);
      done++; if (done % 4 === 0 && performance.now() - t0 > budget) break;
    }
    /* escuadras: intervalo por LOD de su mejor soldado */
    for (i = 0; i < D.sqs.length; i++) {
      sqRR = (sqRR + 1) % D.sqs.length; var sq = D.sqs[sqRR]; if (!sq || !sq.m.length) continue;
      var lod = 2; for (var j = 0; j < sq.m.length; j++) if (sq.m[j].lod < lod) lod = sq.m[j].lod; sq.lod = lod;
      if (D.t - sq.tick < cfg.intSq[lod]) continue; var sdt = min(3, D.t - sq.tick); sq.tick = D.t; sqTick(sq, sdt); D.perf.escuadras++;
      if (performance.now() - t0 > budget * 1.6) break;
    }
    secT -= dt; if (secT <= 0) { secT = 3.5; seccion(); }
    ms = performance.now() - t0; var P = D.perf; P.ms += (ms - P.ms) * .06; P.sum += ms; P.cuadros++; P.unidades += done; if (ms > P.max) P.max = ms;
  };
  function resetCmd(du) { var c = du.cmd; c.go = null; c.hold = null; c.face = null; c.leash = null; c.carga = 0; c.crouch = 0; return c; }

  /* ======================================================================== utilidades de prueba / métricas */
  D.metricas = function () {
    var P = D.perf, st = D.stats;
    return { unidades: D.units.length, escuadras: D.sqs.length, msProm: +(P.sum / Math.max(1, P.cuadros)).toFixed(3), msEma: +P.ms.toFixed(3), msMax: +P.max.toFixed(2), unidadesPorCuadro: +(P.unidades / Math.max(1, P.cuadros)).toFixed(2), escuadrasPorCuadro: +(P.escuadras / Math.max(1, P.cuadros)).toFixed(3), cuadros: P.cuadros, stats: JSON.parse(JSON.stringify(st)) };
  };
  D.resetPerf = function () { D.perf.sum = 0; D.perf.cuadros = 0; D.perf.max = 0; D.perf.unidades = 0; D.perf.escuadras = 0; };
  D.reset = function () { D.units.length = 0; D.sqs.length = 0; D.cola.length = 0; TO.length = 0; D.sec = { m: [], ten: null, decs: [] }; D.log.length = 0; };
  D.resumenSq = function (sq) { return { id: sq.id, n: sq.m.length, pent: sq.pent && D.quien(sq.pent), cur: sq.cur && D.quien(sq.cur), amet: sq.amet && D.quien(sq.amet), carg: sq.carg && D.quien(sq.carg), coh: +sq.coh.toFixed(2), mor: +sq.mor.toFixed(2), disp: +sq.disp.toFixed(1), ord: sq.ord ? sq.ord.id : null, bajas: sq.bajas, yunta: sq.yunta ? sq.yunta.st : null }; };
})(typeof window !== 'undefined' ? window : globalThis);
