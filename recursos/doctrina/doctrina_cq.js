/* ============================================================================
   DOCTRINA · adaptador de Battlefield (CQ50). Volskaya es siempre el bando 0 (con el jugador o contra él).
   CQ50 sigue siendo el motor (pelotones de frente / flanco / apoyo, roles, S.st); acá sólo se enganchan los puntos que dejó
   CQ.hook (alta, compone, ver, tiro, recarga, carga, pref, baja, respawn) y se traducen los pedidos de la doctrina (du.cmd) a los
   campos que CQ50 ya lee en moveBot / botFrame: b.dcGo, b.dcHold, b.dcK, b.dcFire, b.dcFireK, b.dcCrouch.
   Veyrn (bando 1) no se toca: nunca tiene du.
   ============================================================================ */
(function (g) {
  'use strict';
  /* se instala después de BRAIN50 (DOMContentLoaded + 0 ms) para quedar por fuera de su cadena */
  function main() {
  var D = g.DOCTRINA; if (!D || !D.mando || D.cq) return;
  var CQ = g.CQ50; if (!CQ || !CQ.hook) return; D.cq = true;
  var HK = CQ.hook, V = D.facciones.volskaya, hyp = Math.hypot, min = Math.min, max = Math.max, cl = D.cl;
  var c3 = 0, c4 = 0, nm = {};
  function api() { return CQ.api; }
  function S() { return CQ.api.S(); }

  /* escuadra de 5: pentarca (oficial), ametrallador, cargador, curtido/fusilero y lineal (asalto / sanitario / AT / explorador) */
  HK.tamEsc = 5;
  HK.compone = function (team, rk, i) {
    if (team !== 0) return null; if (i === 0) { c3 = 0; c4 = 0; }
    if (rk === 0) return { kind: 'officer' };
    if (rk === 1) return { kind: 'mg', role: 'support' };
    if (rk === 2) return { kind: 'rifle', role: 'cargador' };
    if (rk === 3) return { kind: 'rifle', role: ['fusilero', 'at', 'fusilero', 'recon', 'zapador', 'fusilero'][c3++ % 6] };
    return { kind: 'assault', role: ['assault', 'medic', 'assault', 'assault'][c4++ % 4] };
  };
  function rkDe(b) { var nSq = Math.ceil(S().size / 5); return Math.floor((b.id - 1) / nSq); }

  HK.alta = function (b) {
    if (b.team !== 0 || !D.on) return;
    if (D.cqS !== S()) { D.reset(); D.cqS = S(); }
    var rk = rkDe(b), arma = b.kind === 'mg' ? 'mg' : b.kind === 'assault' ? 'smg' : b.kind === 'officer' ? 'pistol' : 'rifle';
    var rg = b.kind === 'officer' ? 'pentarca' : rk === 3 ? 'curtido' : b.role === 'cargador' ? 'leva' : rk === 4 ? 'lineal' : undefined;
    var du = D.alta(b.ent, { eng: 'cq', arma: arma, extra: b, nivel: S().map, semilla: 'cq|' + b.id, rango: rg, curtido: rg === 'curtido', sec: arma === 'rifle' || arma === 'smg' });
    b.ent.name = du.fic.nombre; du.cmd.fire = 1;
  };
  HK.baja = function (b) { var du = b.ent && b.ent.dc; if (du && du.vivo) D.baja(du, 'cq'); };
  HK.respawn = function (b) { var du = b.ent && b.ent.dc; if (du && !du.vivo && D.on) D.revivir(du); };

  /* ---- percepción imperfecta de los bots: cono de visión, tiempo de detección, ocultamiento y movimiento del blanco ---- */
  HK.ver = function (b, c, dt) {
    var du = b.ent && b.ent.dc; if (!du || !D.on || b.tgt === c) return true;
    var q = c === 'P' ? P.g.position : c.g.position, p = b.g.position, dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz), mo = du.cmd.mod, W = api().bw(b), s = S();
    var rng = W.rng * (mo.eye || 1), key = c === 'P' ? 'P' : c.id; if (d > rng) return false;
    var cono = true, ang = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - b.yaw), Math.cos(Math.atan2(dx, dz) - b.yaw)));
    if (ang > 1.95 && d > 9 && s.t - b.sq.contact > 6) cono = false;
    var seen = du.tmp.seen || (du.tmp.seen = {}), r = seen[key] || (seen[key] = { a: 0, t: s.t });
    var mv = c === 'P' ? hyp(P.mvx || 0, P.mvz || 0) : hyp(c.vx, c.vz), hid = c !== 'P' && c.cv && c.cv.st === 'hide', dispara = c !== 'P' && c.cd > 0 && c.cd < api().bw(c).cd * .5;
    var rate = (1.05 - d / rng) * (.6 + du.fic.cap.percepcion) * (mv > 1 ? 1.35 : .8) * (hid ? .35 : 1) * (dispara ? 1.7 : 1) * (cono ? 1 : 0) * (du.est === 'exhausto' ? .75 : 1);
    var dtt = min(1.2, s.t - r.t); r.t = s.t; r.a = max(0, r.a + (rate > 0 ? rate * dtt * 2.6 : -dtt * .5));
    if (r.a >= 1 || d < 7) { D.nota(du, 'conf', q.x, q.z, key, 0); return true; }
    if (r.a > .35) { D.nota(du, 'sosp', q.x, q.z, key, 6); if (!du.tmp.sospD || s.t - du.tmp.sospD > 12) { du.tmp.sospD = s.t; if (D.rnd() < .5) D.decir(du, 'movimiento'); } }
    return false;
  };
  /* ---- oído: los disparos enemigos son sonidos sin identificar para quien no los ve; el oído lo dan la región y el terreno ---- */
  var tk = 0;
  HK.tiro = function (b, t) {
    var du = b.ent && b.ent.dc;
    if (b.team === 0) { if (du) { du.ultimoTiro = D.t; if (du.arma === 'mg') du.calor += V.yunta.calorTiro; if (du.sq) du.sq.fuego += .3; } return; }
    if ((tk++ % 3) !== 0) return; var p = b.g.position, L = D.units;
    for (var i = 0; i < L.length; i++) {
      var u = L[i]; if (u.eng !== 'cq' || !u.vivo || u.vis) continue; var d = hyp(u.x - p.x, u.z - p.z), r = D.rangoOido(u, 62);
      if (d > r) continue; var er = d * .13 + 2; D.nota(u, 'son', p.x + (D.rnd() - .5) * er * 2, p.z + (D.rnd() - .5) * er * 2, 'ruido', er);
    }
  };
  HK.recarga = function (b) {
    var du = b.ent && b.ent.dc; if (!du || !D.on || b.kind !== 'mg' || !du.sq || !du.sq.yunta || !du.sq.carg || !du.sq.carg.vivo || du.sq.amet !== du) return false;
    if (b.res <= 0) return false; b.cd = max(b.cd, 3); return true;      // la Yunta carga la cinta (doctrina_mando.yunta)
  };
  HK.carga = function (b) { var du = b.ent.dc; return D.cargaOK(du, b.td); };
  HK.pref = function (b, p) { var du = b.ent && b.ent.dc; if (!du || !D.on) return 0; var t = D.terreno(p.x, p.z), v = D.prefTerreno(du, t); D.stats.cqPref = (D.stats.cqPref || 0) + 1; return v * .55; };

  /* ---- motor ---- */
  var M = D.motor = {
    nombre: 'cq',
    pos: function (du) { return du.ent.g.position; },
    vivo: function (du) { return !du.ex.dead; },
    jug: function () { return P.g.position; },
    camDist: function (du) { return du.ex.dc || 0; },
    grupos: function () {
      var s = S(), out = []; if (!s) return out;
      for (var i = 0; i < s.sq[0].length; i++) { var q = s.sq[0][i], m = []; for (var j = 0; j < q.m.length; j++) { var du = q.m[j].ent && q.m[j].ent.dc; if (du && du.vivo) m.push(du); } if (m.length) out.push({ k: 'cq:' + q.id, m: m }); }
      return out;
    },
    leer: function (du) {
      var b = du.ex, s = S(), p = b.g.position, W = api().bw(b); du.x = p.x; du.z = p.z; du.y = p.y;
      du.hpR = cl(b.ent.hp / 100, 0, 1); du.vis = !!(b.tgt && b.los); du.sup = cl(b.sup / 1.2, 0, 1.4); du.cover = !!b.cv; du.moving = hyp(b.vx, b.vz);
      du.mag = b.mag; du.res = b.res; du.magMax = W.mag; du.res0 = b.res0 || 60;
      if (b.tgt) { var q = b.tgt === 'P' ? P.g.position : b.tgt.g.position; du.dEn = hyp(q.x - p.x, q.z - p.z); du.enX = q.x; du.enZ = q.z; }
      else if (b.thr && s.t - b.thrT < 8) { du.dEn = hyp(b.thr.x - p.x, b.thr.z - p.z); du.enX = b.thr.x; du.enZ = b.thr.z; }
      else { var c = D.mejorContacto(du, .3); if (c && D.categoria(c) !== 'viejo') { du.dEn = hyp(c.x - p.x, c.z - p.z); du.enX = c.x; du.enZ = c.z; } else du.dEn = 999; }
    },
    dar: function (de, a, n) {
      var b0 = de.ex, b1 = a.ex; n = min(n, b0.res); if (n <= 0) return false; b0.res -= n; b1.res += n;
      if (b1.noAmmo || b1.mag <= 0) { var k = min(api().bw(b1).mag, b1.res); b1.res -= k; b1.mag = k; b1.noAmmo = 0; b1.rel = 1.4; }
      return true;
    },
    deposito: function (du) {
      var b = du.ex; try { var sp = api().supplyPoint(b); if (sp) return { x: sp[0], z: sp[1], d: hyp(sp[0] - du.x, sp[1] - du.z), c: sp[2] }; } catch (e) { } return null;
    },
    reponer: function (du, dep) {
      var b = du.ex, c = dep.c, k = b.res0 || 60; if (c) { var gg = min(c.cq, k); c.cq -= gg; b.res = gg; } else b.res = k;
      b.noAmmo = 0; b.mag = api().bw(b).mag; b.rel = 1.5; b.rsrc = null; S().st.resup++;
    },
    reponerPar: function (a, c, dep) {                // el cargador trae cintas para la ametralladora
      var b = a.ex, cc = dep.c, k = b.res0 || 240; if (cc) { var gg = min(cc.cq, k); cc.cq -= gg; b.res += gg; } else b.res = max(b.res, k);
      b.noAmmo = 0; S().st.resup++;
    },
    cargarCinta: function (a, n) { var b = a.ex; n = min(n, b.res); b.res -= n; b.mag = n; b.rel = 0; b.cd = .4; b.noAmmo = 0; },
    secundaria: function (du, on) {
      var b = du.ex; if (on) { du.tmp.W0 = b.W; b.W = Object.assign({}, api().BW.officer); b.mag = min(8, b.res + b.mag); b.res = max(0, b.res - 8); du.magMax = 8; }
      else if (du.tmp.W0) { b.W = du.tmp.W0; b.mag = min(b.W.mag, b.mag); du.tmp.W0 = null; }
    },
    base: function (du) { var s = S(), n = s.M.chain[s.M.marks[0]]; return { x: s.X + n[0], z: n[1] }; },
    defensivo: function (sq) {
      var b = sq.pent && sq.pent.ex, s = S(); if (!b || !b.sq || b.sq.goal < 0) return null; var f = s.flags[b.sq.goal];
      if (f && f.own === 0 && Math.abs(f.cap) > .99 && b.arrived) return { id: 'defender', x: f.x, z: f.z, dur: 80 };
      return null;
    },
    apply: function (du, k) {
      var b = du.ex, s = S(), c = du.cmd, t = s.t, g0 = c.go, forz, libre;
      b.dcK = c.spK; b.dcFire = c.fire === 0 ? 0 : undefined; b.dcFireK = c.fireK > 90 ? 1 : c.fireK; b.dcCrouch = c.crouch; b.ent.dcMov = du.mov;
      forz = g0 && (g0.urgent || g0.atras || (du.ord && !du.ord.fin && (du.ord.id === 'replegarse' || du.ord.id === 'proteger_heridos' || du.ord.id === 'acudir' || du.ord.id === 'reagrupar')) || du.tmp.pedido || du.rolEsc === 'cargador');
      libre = !b.los || forz;
      if (g0 && libre && !b.fleeing) { b.dcGo = { x: g0.x, z: g0.z, k: g0.urgent ? 1.25 : g0.cauto ? .6 : 1, atras: g0.atras, t: t + 2.2 }; b.dcMan = du.ammoSt === 'sin' || du.tmp.pedido ? 1 : 0; }
      else if (!g0) { b.dcGo = null; b.dcMan = du.ammoSt === 'sin' ? 1 : 0; }
      if (c.hold && !g0) b.dcHold = { t: t + 2.2, fx: c.face ? c.face.x : undefined, fz: c.face ? c.face.z : undefined }; else b.dcHold = null;
      if (c.leash && !g0) { var L = c.leash; if (hyp(du.x - L.x, du.z - L.z) > L.r) b.dcGo = { x: L.x, z: L.z, k: 1.1, t: t + 2.2 }; }
      if (c.face && !b.tgt && !g0 && !c.hold) b.face = Math.atan2(c.face.x - du.x, c.face.z - du.z);
      /* la moral de la doctrina alimenta el cerebro de CQ50 (miedo/pánico/repliegue) */
      if (b.br && b.br.on && du.mor < .55) b.br.shock = max(b.br.shock, cl((.55 - du.mor) * 1.1, 0, .45));
      /* equivocarse: oír o ver algo que no está (percepción, nervio) */
      if (!du.vis && du.est !== 'desmoralizado' && D.rnd() < .0135 * (1.25 - du.fic.cap.percepcion) * (1 + du.miedo * 1.5) * (k === .3 ? 1.6 : 1) * (du.lod === 0 ? .22 : .2)) {
        var a = D.rnd() * 6.283, r = 12 + D.rnd() * 14; D.nota(du, 'son', du.x + Math.cos(a) * r, du.z + Math.sin(a) * r, 'falso', 6); D.stats.falsas++; du.tmp.falsa = D.t + 10; D.resumen(du, 'oyó algo que no estaba'); if (D.rnd() < .4) D.decir(du, 'sonido');
      }
      if (du.tmp.falsa && D.t > du.tmp.falsa) { du.tmp.falsa = 0; if (D.rnd() < .5) D.decir(du, 'falsaAlarma'); }
    }
  };

  /* ---- ciclo ---- */
  var lvPrev = null, _u = update;
  update = function (dt) {
    var r = _u(dt);
    if (!D.on || !CQ.on || !CQ.api.S() || typeof playing === 'undefined' || !playing || CQ.api.S().over) return r;
    try {
      D.motor = M; var s = CQ.api.S();
      D.frame(dt);
    } catch (er) { if (!D.err) { D.err = er; if (g.console) console.warn('[doctrina cq]', er); } }
    return r;
  };

  /* ---- herramientas de prueba ---- */
  D.qa.bots = function () { return D.units.filter(function (u) { return u.eng === 'cq'; }); };
  D.qa.matar = function (du) { var b = du.ex; b.ent.hp = 0; b.hp = 0; try { b.ent.lastBy = null; kill(b.ent); } catch (e) { D.baja(du, 'qa'); } };
  D.qa.sinMunicion = function (du) { var b = du.ex; b.res = 0; b.mag = 0; b.noAmmo = 1; };
  D.qa.herir = function (du, f) { var b = du.ex; b.ent.hp = 100 * (f === undefined ? .3 : f); b.hp = b.ent.hp; };
  D.qa.exhausto = function (du, v) { du.fat = v === undefined ? .95 : v; };
  D.qa.cortarEnlace = function (v) { D.comm.corte = v !== false; };
  D.qa.moral = function (du, v) { du.mBase = v; du.mev.length = 0; };
  D.qa.ver = function (du) { return { quien: D.quien(du), region: du.fic.region, est: du.est, mov: du.mov, ter: du.ter, mor: +du.mor.toFixed(2), miedo: +du.miedo.toFixed(2), fat: +du.fat.toFixed(2), mag: du.mag, res: du.res, ammoSt: du.ammoSt, ord: du.ord ? du.ord.id + (du.ord.fin ? '(fin)' : '') : null, ordLast: du.ordLast ? du.ordLast.id : null, cont: du.cont.map(function (c) { return D.categoria(c); }), rol: du.rolEsc, cargo: du.cargo, lod: du.lod, yunta: du.ent.yunta ? { st: du.ent.yunta.st, calor: du.ent.yunta.calor } : null }; };
  if (g.console) console.log('[doctrina] adaptador de Battlefield instalado');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(main, 80); }); else setTimeout(main, 80);
})(typeof window !== 'undefined' ? window : globalThis);
