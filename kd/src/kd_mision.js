/* KD · Operación Koruna IV · MISIÓN (Agente A)
   Nivel 22 del motor: startLevel22(), flujo por sectores, ruido, documentos, cuaderno de Kordek, eventos y tres finales.
   Usa KD.SQ (escuadra) y KD.FOE (criaturas) del Agente B si existen; si no, avisa en consola y sigue jugable. */
(function () {
  'use strict';
  window.KD = window.KD || {};
  var KD = window.KD, TH = window.THREE || T;
  var W = KD.W, $k = function (id) { return document.getElementById(id); };
  var M = KD.M = { phase: 'idle', running: false, cp: {}, artifact: { carrier: null, lost: false }, ending: null, docs: [], noises: [], deaths: 0, t: 0 };
  var S = {};            /* estado de la corrida */
  var warned = {};
  function warn(k, m) { if (!warned[k]) { warned[k] = 1; try { console.warn('[KD] ' + m); } catch (e) { } } }
  function SQ() { if (!KD.SQ) warn('sq', 'KD.SQ (kd_escuadra.js) no existe: sin escuadra'); return KD.SQ; }
  function FOE() { if (!KD.FOE) warn('foe', 'KD.FOE (kd_criaturas.js) no existe: sin criaturas'); return KD.FOE; }
  function call(o, fn) { try { if (o && typeof o[fn] === 'function') return o[fn].apply(o, Array.prototype.slice.call(arguments, 2)); } catch (e) { console.warn('[KD] ' + fn, e); } }

  /* ------------------------------------------------------------- diálogo */
  function say(key) { var l = KD.LINEAS[key]; if (!l) return; try { if (typeof talk === 'function') talk(l.map(function (a) { return [a[0], a[1], a[2]]; })); else if (typeof say_ === 'function') say_(l[0][0] + ': ' + l[0][1]); } catch (e) { } }
  function sub(txt, s) { try { window.say(txt, s || 4); } catch (e) { } }   /* subtítulo del motor */
  function obj(text, pt) { S.objText = text; try { if (pt) obj9(text, pt[0], pt[1]); else obj9(text); } catch (e) { var o = $k('obj'); if (o) o.textContent = text; } S.objPt = pt || null; }

  /* ------------------------------------------------------------ cuaderno */
  function nbUI() {
    if ($k('kdNb')) return;
    var d = document.createElement('div'); d.id = 'kdNb';
    d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,92vw);max-height:76vh;overflow:auto;background:#e6d9b8;color:#2a1c0c;border:3px solid #5a3a16;border-radius:6px;padding:16px 20px;font:15px/1.45 Georgia,serif;z-index:60;display:none;box-shadow:0 8px 40px #000c;-webkit-overflow-scrolling:touch;touch-action:pan-y';
    document.body.appendChild(d);
    var b = document.createElement('button'); b.id = 'kdNbBtn'; b.textContent = 'CUADERNO [N]';
    b.style.cssText = 'position:fixed;left:8px;top:52%;z-index:55;background:#3a2616cc;color:#f3e6c4;border:1px solid #c8a030;border-radius:4px;padding:8px 10px;font:12px sans-serif;display:none';
    b.onclick = function (e) { e.stopPropagation(); toggleNb(); }; b.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
    document.body.appendChild(b);
  }
  function renderNb() {
    var d = $k('kdNb'); if (!d) return;
    var h = '<div style="font-weight:bold;font-size:18px;border-bottom:1px solid #5a3a16;margin-bottom:8px">Cuaderno del teniente Tomáš Kordek</div>';
    if (!M.docs.length) h += '<i>Aún no hay anotaciones.</i>';
    M.docs.forEach(function (k) { var o = KD.DOCS[k]; if (o) h += '<div style="margin:8px 0"><b>' + o.t + '</b><br>' + o.x + '</div>'; });
    h += '<div style="margin-top:10px;font-size:12px;opacity:.7">[N] cerrar</div>'; d.innerHTML = h;
  }
  function toggleNb(on) { var d = $k('kdNb'); if (!d) return; var show = on === undefined ? d.style.display === 'none' : on; if (show) renderNb(); d.style.display = show ? 'block' : 'none'; if (show) { try { document.exitPointerLock(); } catch (e) { } } }
  function addDoc(k, silent) { if (M.docs.indexOf(k) >= 0) return false; M.docs.push(k); KD.emit('doc', { id: k }); if (!silent) sub('Cuaderno: ' + KD.DOCS[k].t, 3.5); try { snd(660, 0.12, 'sine', 0.04); } catch (e) { } return true; }
  M.addDoc = addDoc; M.toggleNotebook = toggleNb;

  /* --------------------------------------------------------------- ruido */
  /* el silencio es una mecánica: los guardianes perciben las vibraciones */
  M.noise = function (x, z, loud) {
    loud = loud === undefined ? 1 : loud; var r = 4 + loud * 56;
    if (W.noisyAt && W.noisyAt(x, z)) r *= 1.8;
    var n = { x: x, z: z, loud: loud, r: r, t: M.t }; M.noises.push(n); if (M.noises.length > 24) M.noises.shift();
    /* un solo canal: B envuelve KD.M.noise (no se emite evento 'noise') */
    return n;
  };

  /* ---------------------------------------------------------- utilidades */
  function pt(n) {
    var c = W.sectors[S.cur]; if (c && c.pts[n]) return c.pts[n];
    for (var i = 0; i < ORDER.length; i++) { var q = W.sectors[ORDER[i]]; if (q && q.pts[n]) return q.pts[n]; }
    return null;
  }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function pp() { return [P.g.position.x, P.g.position.z]; }
  function near(n, r) { var p = pt(n); return p && dist(pp(), p) < r; }
  function yawFor(k) { return -k * Math.PI / 2; }
  function fade(op, dur) { var f = $k('kdFade'); if (!f) { f = document.createElement('div'); f.id = 'kdFade'; f.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:50;transition:opacity .6s'; document.body.appendChild(f); } f.style.transition = 'opacity ' + (dur || 0.6) + 's'; f.style.opacity = op; }
  function place(x, z, y, k) {
    P.g.position.set(x, y === undefined ? W.groundY(x, z, (W.pts && 0) || 1) : y, z); P.vy = 0; try { yaw = yawFor(k || 0); pitch = 0; } catch (e) { }
  }
  /* acción por mantener E: progreso con texto en #pr */
  function holdTick(dt) {
    var h = S.hold; if (!h) return; var pr = $k('pr'), p = pt(h.pt); if (!p) return;
    if (dist(pp(), p) > h.r) { h.t = 0; S.eLatch = false; return; }
    var down = (typeof keys !== 'undefined' && keys.KeyE) || S.eDown || S.eLatch;
    if (!down) { h.t = Math.max(0, h.t - dt * 2); if (pr && h.t === 0) pr.textContent = '[E] ' + h.label + ' (mantené)'; return; }
    h.t += dt; if (pr) pr.textContent = h.label + '… ' + Math.round(100 * Math.min(1, h.t / h.sec)) + '%';
    if (h.t >= h.sec) { var f = h.done; S.hold = null; S.eLatch = false; if (pr) pr.textContent = ''; f(); }
  }
  function setHold(ptName, r, sec, label, done) { S.hold = { pt: ptName, r: r, sec: sec, label: label, done: done, t: 0 }; }

  /* ------------------------------------------------------------ sectores */
  var ORDER = ['pro', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'esc'];
  var SEC = {};

  SEC.pro = {
    enter: function () {
      W.sky('storm'); W.light(true); S.slandoDone = false; obj(KD.OBJ.pro, pt('slando'));
      if (!S.slando) {
        try {
          var g = human(KD.PAL.praga.guerrera, KD.PAL.praga.pantalon, 0x3e4a48); g.position.set(pt('slando')[0], 0, pt('slando')[1]); scene.add(g); S.slando = g;
        } catch (e) { warn('human', 'no se pudo crear a Slando'); }
      }
    },
    tick: function (dt) {
      if (S.slando) { var dx = P.g.position.x - S.slando.position.x, dz = P.g.position.z - S.slando.position.z; S.slando.rotation.y = Math.atan2(dx, dz); }
      if (!S.slandoDone && near('slando', 5)) { S.slandoDone = true; addDoc('orden'); say('pro1'); S.t1 = M.t + 14; }
      if (S.slandoDone && !S.radio && M.t > S.t1) { S.radio = true; say('pro2'); obj(KD.OBJ.A, pt('arco')); S.canLeave = true; }
      if (S.slandoDone && !S.radio) { /* el campamento se queda hasta terminar la orden */ }
    }
  };
  SEC.A = {
    enter: function () {
      W.sky('surface'); W.light(true); say('A1'); obj(KD.OBJ.A, pt('arco')); S.A = { arco: false, expl: false, boca: false };
    },
    tick: function () {
      var a = S.A; if (!a) return;
      if (!a.arco && near('arco', 24)) { a.arco = true; addDoc('arco'); say('A2'); obj(KD.OBJ.A2, pt('explorador')); }
      if (a.arco && !a.expl && near('explorador', 3.2)) { a.expl = true; addDoc('explorador'); say('A3'); obj(KD.OBJ.B, pt('mouth')); }
      if (!a.boca && near('mouth', 7) && (a.expl || near('mouth', 3))) { a.boca = true; say('A4'); }
    }
  };
  SEC.B = {
    enter: function () {
      W.sky('under'); W.fogFor('B'); W.light(true, 'B'); say('B1'); obj(KD.OBJ.B2, pt('mecanismo')); S.B = { st: 0, dead: 0, t: 0, vig: [] };
      var F = FOE(); if (F) ['vig1', 'vig2', 'vig3'].forEach(function (n) { var p = pt(n); var f = call(F, 'spawn', 'vigia', p[0], p[1], { dormant: true, statue: true, yaw: 0, y: .78, columns: W.sectors.B.colsW || null }); S.B.vig.push(f); });
      setHold('mecanismo', 4, 0.7, 'Tocar el mecanismo', function () { SEC.B.fight(); });
    },
    fight: function () {
      var b = S.B; if (b.st) return; b.st = 1; b.t = 0; say('B3'); obj(KD.OBJ.B3);
      call(FOE(), 'wake', function (f) { return W.sector(f.x !== undefined ? f.x : (f.g ? f.g.position.x : 0), f.z !== undefined ? f.z : (f.g ? f.g.position.z : 0)) === 'B'; });
      M.noise(pt('mecanismo')[0], pt('mecanismo')[1], 0.9); try { shake = Math.max(shake, 1.2); } catch (e) { }
    },
    closeDoor: function () { var b = S.B; b.st = 2; say('B4'); obj(KD.OBJ.B4, pt('beyond')); W.doorClose(); },
    tick: function (dt) {
      var b = S.B; if (!b) return; b.t += dt;
      if (b.st === 1) {
        if (!b.col && b.t > 7) { b.col = true; W.dropColumn(); }
        var alive = FOE() && FOE().list ? FOE().list.filter(function (f) { return f && (f.type === 'vigia') && !f.dead && f.hp !== 0 && W.sector(f.x !== undefined ? f.x : f.g.position.x, f.z !== undefined ? f.z : f.g.position.z) === 'B'; }).length : 0;
        if (!FOE() ? b.t > 12 : (alive === 0 && b.t > 6) || b.t > 70) SEC.B.closeDoor();
      }
      if (b.st === 2) {
        if (near('beyond', 10.8) || W.sector(P.g.position.x, P.g.position.z) === 'C') { b.st = 3; sub('Cruzaste a tiempo.', 3); obj('Seguí el túnel hacia los Barrios del Eco', pt('exit')); }   /* 10,8 m: cualquier punto pasando las hojas cuenta */
        else if (W.sectors.B.door && W.sectors.B.door.shut && !S.reloading) { S.reloading = true; sub('La puerta se cerró.', 3); setTimeout(function () { M.start('B', true); }, 1200); }
      }
    }
  };
  /* cuadrillas de drunvak de galería: [punto, cuántos, distancia]; esperan a que cargue el modelo y solo aparecen si el sector sigue activo */
  function drunvaks(sid, L) {
    var F = FOE(); if (!F || !KD.PJ) return; var estado = S;
    KD.PJ.cuando(['drunvak', 'drunvak_equipo'], function () {
      if (S !== estado || !M.running || S.epi) return;
      L.forEach(function (q, k) {
        var p = pt(q[0]), n = 0, y0 = KD.U.gY(p[0], p[1]);
        for (var i = 0; i < 40 && n < q[1]; i++) { var a = i * 2.4 + k, r = q[2] + (i % 5) * .8, x = p[0] + Math.sin(a) * r, z = p[1] + Math.cos(a) * r; if (W.sector(x, z) !== sid || !KD.U.walk(x, z, .6) || Math.abs(KD.U.gY(x, z) - y0) > 1.6) continue; var f = call(F, 'spawn', 'drunvak', x, z, { yaw: Math.atan2(x - p[0], z - p[1]) }); if (f) { f.pack = 'dv' + sid + k; n++; } }
      });
    });
  }
  SEC.C = {
    enter: function () {
      W.sky('under'); W.fogFor('C'); W.light(true, 'C'); S.C = { n: 0, got: {}, seen: false, fount: 0, nextF: 0 }; obj('Salí al mirador y mirá la ciudad', pt('mirador'));
      ['doc_mapa', 'doc_diario', 'doc_placa'].forEach(function (n) { SEC.C.docMesh(n); });
      W.fountain(false);
      drunvaks('C', [['doc_diario', 3, 9], ['doc_placa', 2, 9]]);
    },
    docMesh: function (n) {
      var p = pt(n); if (!p || S[n]) return; var m = new TH.Mesh(new TH.PlaneGeometry(0.6, 0.42), new TH.MeshBasicMaterial({ color: 0xf0e2b0 })); m.rotation.x = -Math.PI / 2; m.position.set(p[0], p[2] + 0.06, p[1]); scene.add(m);
      var g = new TH.Mesh(new TH.BoxGeometry(0.2, 0.2, 0.2), new TH.MeshBasicMaterial({ color: 0xffc040 })); g.position.set(p[0], p[2] + 0.9, p[1]); scene.add(g); S[n] = { m: m, g: g };
    },
    tick: function (dt) {
      var c = S.C; if (!c) return;
      if (!c.seen && near('mirador', 16)) { c.seen = true; say('C1'); obj(KD.OBJ.C.replace('%n', 0), pt('doc_mapa')); }
      var map = { doc_mapa: 'mapa', doc_diario: 'diario', doc_placa: 'placa' }, pr = $k('pr');
      for (var n in map) { if (c.got[n]) continue; var d = S[n]; if (d) { d.g.rotation.y += dt * 2; d.g.position.y = pt(n)[2] + 0.9 + Math.sin(M.t * 3) * 0.1; }
        if (near(n, 2.6)) { if (pr) pr.textContent = '[E] Recoger: ' + KD.DOCS[map[n]].t; S.pick = { n: n, doc: map[n] }; } }
      if (c.seen && M.t > c.nextF && near('fuente', 40)) { c.nextF = M.t + 45; W.fountain(true); say('C2'); setTimeout(function () { W.fountain(false); }, 7000); }
    },
    got: function (n, doc) {
      var c = S.C; c.got[n] = 1; c.n++; addDoc(doc); var d = S[n]; if (d) { scene.remove(d.m); scene.remove(d.g); }
      if (doc === 'diario') sub('«No debemos seguir las luces. No son lámparas. Son señales.»', 6);
      if (c.n < 3) { var nx = ['doc_mapa', 'doc_diario', 'doc_placa'].filter(function (q) { return !c.got[q]; })[0]; obj(KD.OBJ.C.replace('%n', c.n), pt(nx)); }
      else { say('C3'); obj(KD.OBJ.C2, pt('exit')); }
    }
  };
  SEC.D = {
    enter: function () {
      W.sky('under'); W.fogFor('D'); W.light(true, 'D'); say('D1'); obj(KD.OBJ.D, pt('exit')); S.D = { altar: false };
      var F = FOE(); if (F) {
        call(F, 'spawn', 'durmiente', pt('d1a')[0], pt('d1a')[1], { patrol: [[pt('p1')[0], pt('p1')[1]], [pt('p2')[0], pt('p2')[1]]] });
        call(F, 'spawn', 'durmiente', pt('d1b')[0], pt('d1b')[1], { patrol: [[pt('p1')[0] + 3, pt('p1')[1]], [pt('p2')[0] + 3, pt('p2')[1]]] });
        call(F, 'spawn', 'durmiente', pt('d2a')[0], pt('d2a')[1], { patrol: [[pt('p2')[0], pt('p2')[1] - 10], [pt('p3')[0], pt('p3')[1]]] });
        call(F, 'spawn', 'durmiente', pt('d2b')[0], pt('d2b')[1], { patrol: [[pt('p2')[0] + 3, pt('p2')[1] - 10], [pt('p3')[0] + 3, pt('p3')[1]]] });
        (W.sectors.D.kneelPts || []).forEach(function (p) { call(F, 'spawn', 'durmiente', p[0], p[1], { kneel: true, passive: true }); });
        drunvaks('D', [['altar', 2, 6]]);
      }
    },
    tick: function () { var d = S.D; if (d && !d.altar && near('altar', 14)) { d.altar = true; addDoc('altar'); say('D2'); } }
  };
  SEC.E = {
    enter: function () {
      W.sky('under'); W.fogFor('E'); W.light(true, 'E'); say('E1'); obj(KD.OBJ.E, pt('isla')); S.E = { st: 0, t: 0, nota: false, drak: 0 };
      var F = FOE(); if (F) S.E.dk = null;
      setHold('compuerta', 3.2, 4, 'Activar la compuerta', function () { SEC.E.activate(false); });
      M.eGate = true;
    },
    activate: function (byKryger) {
      var e = S.E; if (e.st >= 2) return; e.st = 2; e.t = 0; say('E4'); W.lowerBridge(); obj(KD.OBJ.E2, pt('exit')); M.noise(pt('compuerta')[0], pt('compuerta')[1], 1);
    },
    tick: function (dt) {
      var e = S.E; if (!e) return; e.t += dt;
      if (e.st === 0 && near('puente', 10)) { e.st = 1; e.t = 0; say('E3'); if (!FOE()) W.drakEmerge(); e.drak++; try { shake = Math.max(shake, 1.6); } catch (x) { }
        var F = FOE(); if (F) { var f = call(F, 'spawn', 'drakhar', pt('drakhar')[0], pt('drakhar')[1], { passive: true, lake: { x: W.sectors.E.def.ox, z: W.sectors.E.def.oz, r: 38, y: 0.6 } }); e.dk = f; setTimeout(function () { removeFoe(f); }, 4600); }
        obj(KD.OBJ.E2, pt('compuerta')); KD.SQ && call(KD.SQ, 'task', 'kryger', 'compuerta', pt('compuerta')); }
      if (e.st >= 1 && !e.nota && near('nota', 3)) { if ($k('pr')) $k('pr').textContent = '[E] Leer la nota'; S.pick = { n: 'nota', doc: 'nota', special: 1 }; }
      if (e.st === 1 || e.st === 2) { if (e.t > 9 + e.drak * 4 && e.drak < 4) { e.drak++; e.t = e.st === 2 ? 3 : 0; if (!FOE()) W.drakEmerge(); else { try { shake = Math.max(shake, 1.4); } catch (x2) { } } if (near('isla', 40) && W.sector(P.g.position.x, P.g.position.z) === 'E') hit(8); } }
    }
  };
  function hit(d) { try { hitP(d); } catch (e) { } }
  function removeFoe(f) { try { if (!f) return; if (KD.FOE && KD.FOE.remove) KD.FOE.remove(f); else if (f.g && f.g.parent) f.g.parent.remove(f.g); var i = KD.FOE && KD.FOE.list ? KD.FOE.list.indexOf(f) : -1; if (i >= 0) KD.FOE.list.splice(i, 1); } catch (e) { } }
  SEC.F = {
    enter: function () { W.sky('under'); W.fogFor('F'); W.light(true, 'F'); say('F1'); obj(KD.OBJ.F, pt('placas')); S.F = { cam: false, rev: false }; setHold('revela', 3, 2.2, 'Leer la inscripción', function () { addDoc('placas'); say('F3'); S.F.rev = true; obj(KD.OBJ.F, pt('exit')); }); },
    tick: function () { var f = S.F; if (f && !f.cam && near('placas', 14)) { f.cam = true; say('F2'); } }
  };
  SEC.G = {
    enter: function () {
      W.sky('under'); W.fogFor('G'); W.light(false, 'G'); say('G1'); obj(KD.OBJ.G, pt('core')); S.G = { st: 0, t: 0, ph: 0 }; W.coreOn(false);
    },
    awaken: function () {
      var g = S.G; if (g.st) return; g.st = 1; g.t = 0; W.light(true, 'G'); W.coreOn(true); W.turnHeads(true); say('G2');
      [440, 523, 659, 784, 392].forEach(function (f, i) { setTimeout(function () { try { snd(f, 0.5, 'sine', 0.07); } catch (e) { } }, i * 420); });
      sub('ORUN', 4); try { shake = Math.max(shake, 1.8); } catch (e) { }
      setTimeout(function () { SEC.G.bossStart(); }, 2600);
    },
    bossStart: function () {
      var g = S.G; g.st = 2; g.ph = 1; obj(KD.OBJ.G2); var F = FOE(); if (F) { g.boss = call(F, 'spawn', 'mariscal', pt('spawnM')[0], pt('spawnM')[1], { dormant: false }); } else g.fallback = true;
      M.noise(pt('core')[0], pt('core')[1], 1); say('G3');
    },
    phase: function (n) {
      var g = S.G; if (!g || g.ph >= n) return; g.ph = n;
      if (n === 3) SEC.G.split();
      if (n === 4) SEC.G.retreat();
    },
    split: function () {
      var g = S.G; g.st = 3; say('G4'); obj(KD.OBJ.G3, pt('east'));
      for (var z = -64; z <= 64; z += 9) { if (Math.abs(z - 8) < 14) continue; W.collapse(W.R(2, 0, z)[0] + W.sectors.G.def.ox, W.R(2, 0, z)[1] + W.sectors.G.def.oz, 5, { tag: 'boss' }); }
      var sw = pt('spW'), se = pt('spE'); call(SQ(), 'place', se[0], se[1]); call(SQ(), 'cutOff', true, { x: se[0], z: se[1] }); place(sw[0], sw[1], undefined, 2);
      g.split = true; g.gap = 0;
    },
    reunite: function () {
      var g = S.G; if (!g.split || g.reun) return; g.reun = true; sub('La escuadra se reúne.', 3); KD.emit('squad:reunited', {}); W.clearRubble('boss'); call(SQ(), 'cutOff', false); W.dust(pt('core')[0], 3, pt('core')[1], 24); obj('Tomá el Corazón de Orun (mantené E)', pt('core'));
      setHold('core', 6, 2.5, 'Tomar el Corazón', function () { SEC.G.take(); });
    },
    take: function () { M.artifact.carrier = 'kordek'; M.artifact.lost = false; addDoc('corazon'); say('G5'); if (S.G.ph < 4) { S.G.ph = 3; SEC.G.phase(4); } },
    retreat: function () {
      var g = S.G; g.st = 4; W.openEvac(); W.clearRubble('boss'); obj(KD.OBJ.G4, pt('exit')); g.collapse = M.t; try { shake = Math.max(shake, 2); } catch (e) { }
      if (!M.artifact.carrier && !M.artifact.lost) { M.artifact.carrier = 'kordek'; }
      call(SQ(), 'order', 'follow');
    },
    tick: function (dt) {
      var g = S.G; if (!g) return; g.t += dt;
      if (g.st === 0 && near('core', 34)) SEC.G.awaken();
      if (g.st >= 2) { W.turnHeads(true); }
      /* sin B: la pelea se simula por tiempo */
      if (g.fallback) { if (g.ph === 1 && g.t > 20) SEC.G.phase(2); if (g.ph === 2 && g.t > 36) SEC.G.phase(3); }
      if (g.split && !g.reun) { var se = pt('east'); if (dist(pp(), se) < 14) SEC.G.reunite(); }
      if (g.st === 4) {
        g.dropT = (g.dropT || 0) + dt; if (g.dropT > 2.2) { g.dropT = 0; var px = P.g.position.x + (Math.random() - 0.5) * 30, pz = P.g.position.z + (Math.random() - 0.5) * 30; W.dust(px, 6, pz, 6); try { shake = Math.max(shake, 0.7); } catch (e) { } }
        if (!g.lines5 && M.t - g.collapse > 3) { g.lines5 = true; }
      }
      if (g.st === 3 && !g.split && g.t > 120) SEC.G.phase(4);
    }
  };
  SEC.esc = {
    enter: function () {
      W.sky('under'); W.fogFor('esc'); W.light(true, 'esc'); S.esc = { st: 0, t: 0, keller: false, freed: false };
      say('ESC1'); obj(KD.OBJ.esc, pt('surface')); W.escChain(true); W.escOpenNiches();
      var F = FOE(); if (F) ['nicho1', 'nicho2', 'nicho3', 'nicho4'].forEach(function (n, i) { setTimeout(function () { var p = pt(n); call(F, 'spawn', 'vigia', p[0], p[1], {}); }, 900 + i * 1400); });
    },
    breach: function () {
      var e = S.esc; if (e.st) return; e.st = 1; e.t = 0; W.escBreach(); var k = pt('keller'); W.collapse(k[0], k[1], 3.4, { tag: 'keller' }); call(SQ(), 'trap', 'keller', true); say('ESC2');
      setTimeout(function () { say('ESC3'); }, 3500); obj(KD.OBJ.esc2, k); e.keller = true; S.keys = true;
      setHold('keller', 5, 5, 'Levantar a Keller', function () { SEC.esc.free('jugador'); });
      M.noise(k[0], k[1], 1);
    },
    free: function (how) {
      var e = S.esc; if (e.freed) return; e.freed = true; e.keller = false; S.hold = null; W.clearRubble('keller'); call(SQ(), 'trap', 'keller', false); KD.emit('squad:freed', { id: 'keller', how: how });
      sub('Keller está libre.', 3); obj(KD.OBJ.esc, pt('surface'));
    },
    tick: function (dt) {
      var e = S.esc; if (!e) return; e.t += dt;
      if (!e.st && near('keller', 40) && P.g.position.z < pt('keller')[1] + 26) SEC.esc.breach();
      if (e.st === 1 && !e.freed) {
        if (S.choice === 'kryger' && !e.kr) { e.kr = true; call(SQ(), 'task', 'kryger', 'escombros', pt('keller')); sub('Kryger: «A la orden, mi teniente.»', 3); if (!SQ()) setTimeout(function () { SEC.esc.free('kryger'); }, 9000); }
        if (S.choice === 'cubrir') { e.cv = (e.cv || 0) + dt; if (e.cv === dt) { call(SQ(), 'order', 'cover'); sub('Vetr contiene a los Vigías. Kryger trabaja en los escombros.', 4); } if (e.cv > 14 && near('keller', 18)) SEC.esc.free('cubrir'); }
        if (e.t > 75) { e.freed = true; e.left = true; S.hold = null; M.leftBehind = true; KD.emit('squad:down', { id: 'keller', left: true }); sub('Keller queda bajo la piedra.', 5); obj(KD.OBJ.esc, pt('surface')); }
      }
      if (near('surface', 7) && (e.st === 0 || e.freed)) SEC.esc.finish();
    },
    finish: function () { if (S.finished) return; S.finished = true; fade(1, 1.2); setTimeout(function () { M.epilogue(); }, 1500); }
  };

  /* --------------------------------------------------------------- epílogo */
  M.epilogue = function () {
    M.phase = 'epi'; S.slandoDone = true; S.radio = true; S.A = null; S.hold = null; W.sky('night'); W.nearR = 400; W.light(true);
    W.build('pro'); W.show(['pro', 'A']); S.cur = 'pro'; W.sky('night');
    var s = W.sectors.pro.pts.start; S.epi = true; place(W.sectors.pro.pts.slando[0] + 1, W.sectors.pro.pts.slando[1] + 12, 0, 0); try { yaw = 0; pitch = 0.1; } catch (e) { }
    call(FOE(), 'clear'); if (S.slando) S.slando.visible = false;
    var sq = SQ(); if (sq) call(sq, 'place', s[0], s[1]);
    fade(0, 1.5); S.objPt = null; obj(KD.OBJ.epi); say('EPI1'); S.cur = 'pro';
    setTimeout(function () { say('EPI2'); try { snd(300, 0.5, 'square', 0.04); } catch (e) { } }, 6500);
    setTimeout(function () { say('EPI3'); }, 12500);
    var n = 0; var iv = setInterval(function () { n++; W.lightWindows(n); if (n >= 22) { clearInterval(iv); setTimeout(function () { M.finish(); }, 4000); } }, 700); setTimeout(function () { }, 0);
  };
  M.finish = function () {
    var e = M.artifact.lost ? 'C' : (M.leftBehind || S.squadDown ? 'B' : 'A'); M.ending = e; var o = KD.FINALES[e];
    var d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;background:#000d;color:#f3e6c4;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:70;font:18px Georgia,serif;text-align:center;padding:30px';
    d.innerHTML = '<div style="font-size:26px;color:#c8a030;margin-bottom:14px">' + o.t + '</div><div style="max-width:560px">' + o.x + '</div><div style="margin-top:20px;font-size:14px;opacity:.75">Documentos en el cuaderno: ' + M.docs.length + '</div><button style="margin-top:24px;padding:10px 22px;font-size:16px">Volver al menú</button>';
    d.querySelector('button').onclick = function () { location.reload(); }; document.body.appendChild(d); KD.emit('ending', { id: e });
    try { document.exitPointerLock(); } catch (x) { }
  };

  function vm22(dt) {
    if (typeof vmUpd13 !== 'function' || typeof VM13 === 'undefined') return;
    if (!VM13.scene && typeof vmInit13 === 'function') { try { vmInit13(); } catch (e) { return; } }
    var lv = level, on0 = typeof N18 !== 'undefined' ? N18.on : false, pal = typeof VM32 !== 'undefined' && VM32.pal ? VM32.pal : null, p18 = pal ? pal[18] : null, b18 = pal && pal.bay ? pal.bay[18] : undefined;
    try { level = 18; if (typeof N18 !== 'undefined') N18.on = true; if (pal) { pal[18] = pal[22]; if (pal.bay) pal.bay[18] = true; } vmUpd13(dt); }
    catch (e) { } finally { level = lv; if (typeof N18 !== 'undefined') N18.on = on0; if (pal) { pal[18] = p18; if (pal.bay) pal.bay[18] = b18; } }
  }
  /* ------------------------------------------------------------- arranque */
  var started = false;
  M.start = function (cp, respawn) {
    cp = cp || 'pro'; W.init(); M.running = true; M.phase = cp; S = { cp: cp, hold: null, t0: M.t }; started = true;
    if (!respawn) { M.docs = []; M.artifact = { carrier: null, lost: false }; M.leftBehind = false; M.deaths = 0; }
    try { level = 22; clearStage(); } catch (e) { }
    try { WC.x = -60; WC.z = -60; WC.r = 640; mobs && (mobs.length = 0); } catch (e) { }
    call(FOE(), 'clear'); W.clearRubble(); W.reset(); try { if (W.sectors.G && W.sectors.G.built) { } } catch (e) { }
    S.slando = S.slando && S.slando.parent ? S.slando : null; W.nearR = 60;
    /* equipo: Praga vz.19, vz.20, 2 bengalas, sin granadas */
    try {
      Object.assign(P.weapons.rifle, KD.ARMAS.rifle); Object.assign(P.weapons.revolver, KD.ARMAS.revolver); P.cur = 'rifle'; P.grenades = 0; Object.assign(P.weapons.smg, { mag: 0, reserve: 0 }); if (KD.BOTIN) KD.BOTIN.reset(); if (KD.CODICE) KD.CODICE.reset(); P.hp = 100; P.pzf = 0; P.pzfOn = false; P.rel = 0; P.reloading = null;
      if (!respawn) P.flares = KD.ARMAS.bengalas;
    } catch (e) { }
    try { fpv = true; playing = true; var tc = $k('tc'); if (tc) tc.style.display = 'block'; P.g.visible = false; var md = $k('menu'); if (md) md.style.display = 'none'; var fd = $k('fade12'); if (fd) fd.style.opacity = 0; } catch (e) { }
    try { if (typeof ambStart === 'function') ambStart(); } catch (e) { }
    try { if (KD.MEL) KD.MEL.showIdle = !(typeof vmUpd13 === 'function' && typeof VM13 !== 'undefined'); } catch (e) { }
    try { W.sky('under'); W.hideEngine(); } catch (e) { }
    nbUI(); var nbb = $k('kdNbBtn'); if (nbb) nbb.style.display = 'block'; fade(0, 0.4);
    W.build(cp);
    var sid = cp, st = W.pts; var P0 = null;
    W.show([sid]); var p = W.sectors[sid].pts.start || W.sectors[sid].pts.exit;
    var k = W.sectors[sid].k; place(p[0], p[1], undefined, k); W.update(p[0], p[1], 0); W.cur = sid; S.cur = sid;
    var sq = SQ(); if (sq) { var a = W.sectors[sid].pts.sq1 || p; if (sq.list && sq.list.length) call(sq, 'place', a[0], a[1]); else call(sq, 'spawn', a[0], a[1], yawFor(k)); }
    M.cp[sid] = { x: p[0], z: p[1] }; enterSector(sid);
    if (cp === 'G' && M.artifact.carrier) M.artifact.carrier = null;
    if (cp === 'esc' && !respawn) { M.artifact.carrier = 'kordek'; }
    KD.emit('start', { cp: cp });
  };
  function enterSector(id) {
    S.cur = id; M.phase = id; var s = W.sectors[id]; if (!s) return;
    var p = s.pts.start || s.pts.exit; M.cp[id] = { x: p[0], z: p[1] };
    if (id === 'pro' && S.entered && S.entered.pro) return;
    S.entered = S.entered || {}; if (S.entered[id] && !S.forceEnter) return; S.entered[id] = 1;
    try { if (KD.FOE && KD.FOE.list) { var keep = []; KD.FOE.list.forEach(function (f) { if (W.sector(f.x, f.z) === id) keep.push(f); else if (f.g && f.g.parent) f.g.parent.remove(f.g); }); KD.FOE.list.length = 0; keep.forEach(function (f) { KD.FOE.list.push(f); }); } } catch (e) { }
    if (SEC[id] && SEC[id].enter) SEC[id].enter();
    KD.emit('sector', { id: id });
  }

  /* ----------------------------------------------------------- bucle */
  var lastNoise = 0, prevMag = null;
  M.tick = function (dt) {
    if (!M.running || !W.ready) return; M.t += dt;
    var cur = W.update(P.g.position.x, P.g.position.z, dt);
    if (cur !== S.cur && !S.epi) { enterSector(cur); }
    var pos = P.g.position;
    if (typeof fpv !== 'undefined' && fpv && !P.veh && !P.mg && cam.position.y !== S.camW) { cam.position.y += pos.y; S.camW = pos.y > 0.01 ? cam.position.y : NaN; }
    W.tick(dt);
    var sec = SEC[S.cur]; var pr = $k('pr'); if (pr && !S.hold) { if (S.pick) { } else if (pr.textContent.indexOf('[E]') === 0) pr.textContent = ''; }
    S.pick = null; holdTick(dt);
    if (sec && sec.tick) { try { sec.tick(dt); } catch (e) { console.warn('[KD] tick ' + S.cur, e); } }
    if (KD.BOTIN) { try { KD.BOTIN.tick(dt); } catch (e) { console.warn('[KD] botin', e); } }
    if (KD.CODICE) { try { KD.CODICE.tick(dt); } catch (e) { console.warn('[KD] codice', e); } }
    /* ruido de pasos */
    var run = keys.ShiftLeft || (typeof tmOn !== 'undefined' && tmOn && Math.hypot(tm.x, tm.y) > 0.92), mv = Math.hypot(P.mvx || 0, P.mvz || 0);
    lastNoise -= dt; if (mv > 1.2 && lastNoise <= 0 && P.gnd) { lastNoise = run ? 0.45 : 0.9; M.noise(P.g.position.x, P.g.position.z, run ? 0.28 : 0.08); }
    /* HUD */
    try {
      var w = P.weapons[P.cur]; if (w && !P.mg) $k('ammo').textContent = (w.n || P.cur) + (P.rel > 0 ? ' · RECARGANDO' : ' · ' + w.mag + ' / ' + w.reserve);
      $k('gc').textContent = 'BENGALAS · ' + (P.flares | 0) + ((P.grenades | 0) > 0 ? ' · GRANADAS · ' + (P.grenades | 0) : '');
      var o = $k('obj'); if (o && S.objText && o.textContent !== S.objText) o.textContent = S.objText;
    } catch (e) { }
    flareTick(dt);
    call(KD.SQ, 'tick', dt); call(KD.FOE, 'tick', dt);
    /* muerte */
    if (P.hp <= 0 && !S.dying) die();
  };
  function die() {
    S.dying = true; M.deaths++; fade(1, 0.8);
    setTimeout(function () {
      if (S.cur === 'esc' || (S.cur === 'G' && S.G && S.G.st === 4)) { if (M.artifact.carrier) { M.artifact.carrier = null; M.artifact.lost = true; } }
      var id = S.cur === 'G' && S.G && S.G.st === 4 ? 'G' : S.cur; var keepDocs = M.docs.slice(), art = { carrier: M.artifact.carrier, lost: M.artifact.lost }, lb = M.leftBehind;
      S.forceEnter = true; var ent = S.entered; S.entered = {}; M.start(id, true); S.forceEnter = false; M.docs = keepDocs; M.artifact = art; M.leftBehind = lb; S.dying = false;
      sub('Volvés al último punto de control.', 3);
    }, 1100);
  }
  M.respawn = function () { die(); };
  M._S = function () { return S; };   /* depuración */
  M._SEC = SEC;

  /* bengalas */
  var flare = null, flareN = 0;
  function throwFlare() {
    if (!M.running || (P.flares | 0) <= 0 || flare) return; P.flares--;
    cam.getWorldDirection(new TH.Vector3()); var d = new TH.Vector3(); cam.getWorldDirection(d); var p = cam.position.clone().addScaledVector(d, 8); p.y = Math.max(P.g.position.y + 0.3, p.y - 2);
    var l = new TH.PointLight(0xff5a3a, 2.4, 55, 1.4); l.position.copy(p); scene.add(l); var m = new TH.Mesh(new TH.SphereGeometry(0.14, 6, 4), new TH.MeshBasicMaterial({ color: 0xff7a5a })); m.position.copy(p); scene.add(m);
    flare = M.flare = { l: l, m: m, t: 26, x: m.position.x, z: m.position.z, n: ++flareN }; try { snd(900, 0.2, 'sawtooth', 0.04); } catch (e) { } M.noise(p.x, p.z, 0.15);
  }
  function flareTick(dt) { if (!flare) return; flare.t -= dt; flare.l.intensity = 2.4 * Math.min(1, flare.t / 4) * (0.9 + Math.random() * 0.2); if (flare.t <= 0) { scene.remove(flare.l); scene.remove(flare.m); flare = M.flare = null; } }

  /* --------------------------------------------------- ganchos del motor */
  function installHooks() {
    if (window.__kdHooks) return; window.__kdHooks = 1;
    var _upd = window.update;
    window.update = function (dt) { _upd(dt); if (level === 22 && M.running) { try { M.tick(Math.min(dt || 0.016, 0.05)); } catch (e) { console.warn('[KD] tick', e); } try { vm22(Math.min(dt || 0.016, 0.05)); } catch (e2) { } } };
    /* primera persona del motor (manos con dedos, fusil con cerrojo animado, pistola, vainas, fogonazo, bayoneta):
       el mismo truco que Veyrn 19/20 (v50): se corre vmUpd13 como si fuera el nivel 18, con la paleta de guantes y
       mangas del alpino praguense y la bayoneta calada; y se dibuja VM13.scene encima de la escena. */
    try { if (typeof VM32 !== 'undefined' && VM32.pal) { VM32.pal[22] = { gl: 0x2a1e14, sl: 0x3e4a48 }; VM32.pal.bay = VM32.pal.bay || {}; } } catch (e) { }
    if (typeof rend !== 'undefined' && !rend._kd22) {
      var _rr = rend.render.bind(rend);
      rend.render = function (sc, c) { _rr.apply(null, arguments); if (sc === scene && level === 22 && M.running && typeof VM13 !== 'undefined' && VM13.on && VM13.scene && VM13.scene.visible !== false) { VM13.cam.aspect = cam.aspect; VM13.cam.updateProjectionMatrix(); var ac = rend.autoClear; rend.autoClear = false; rend.clearDepth(); _rr(VM13.scene, VM13.cam); rend.autoClear = ac; } };
      rend._kd22 = 1;
    }
    var _rs = window.resolve; window.resolve = function (p, r, py) { if (py === undefined && level === 22 && p && typeof p.y === 'number' && isFinite(p.y)) py = p.y; return _rs(p, r, py); };
    var _end = window.end; window.end = function (w) { if (level === 22 && M.running) { if (!w && !S.dying) { P.hp = Math.min(P.hp, 0); } return; } return _end.apply(this, arguments); };
    var _sw = window.swap; window.swap = function () {
      if (level === 22 && M.running && playing) { if (P.roll > 0) return; var AR = KD.BOTIN && KD.BOTIN.hasSmg ? ['rifle', 'smg', 'revolver'] : ['rifle', 'revolver']; P.cur = AR[(AR.indexOf(P.cur) + 1) % AR.length]; P.rel = 0; P.reloading = null; sub(P.weapons[P.cur].n + ' · cargador de ' + P.weapons[P.cur].max, 1.4); return; } return _sw.apply(this, arguments);
    };
    var _fire = window.fire; window.fire = function () {
      if (level === 22 && M.running) { var w = P.weapons[P.cur], m0 = w ? w.mag : 0; var r = _fire.apply(this, arguments); if (w && w.mag < m0) M.noise(P.g.position.x, P.g.position.z, 1); return r; } return _fire.apply(this, arguments);
    };
    var _int = window.interact; window.interact = function () { if (level === 22 && M.running) { onE(); return; } return _int.apply(this, arguments); };
    var _tg = window.throwG; if (_tg) window.throwG = function () { if (level === 22 && M.running && !((P.grenades | 0) > 0)) { sub('No tenés granadas.', 1.2); return; } return _tg.apply(this, arguments); };
    /* granadas de mango del botín: la explosión daña a las criaturas de Orun y despierta a todo lo que duerme cerca */
    var _bm = window.boom; if (_bm) window.boom = function (pos) { var r = _bm.apply(this, arguments); if (level === 22 && M.running && pos) { try { if (KD.FOE && KD.FOE.blast) KD.FOE.blast(pos.x, pos.y || 0, pos.z, 7.5, 140, 'kordek'); } catch (e) { } M.noise(pos.x, pos.z, 1); } return r; };
    addEventListener('keydown', function (e) {
      if (level !== 22 || !M.running) return;
      if (e.code === 'KeyN') toggleNb(); if (e.code === 'KeyB') throwFlare();
      if (e.code === 'KeyE') S.eDown = true;
      if (S.esc && S.esc.st === 1 && !S.esc.freed) { if (e.code === 'KeyJ') S.choice = 'kryger'; if (e.code === 'KeyK') S.choice = 'cubrir'; }
    });
    addEventListener('keyup', function (e) { if (e.code === 'KeyE') S.eDown = false; });
    /* botón táctil de uso: simula E */
  }
  function onE() {
    if (S.pick && S.pick.codex) { var cx = S.pick.codex; S.pick = null; if (KD.CODICE) KD.CODICE.take(cx); return; }
    if (S.pick && S.pick.loot) { var pl = S.pick.loot; S.pick = null; if (KD.BOTIN) KD.BOTIN.take(pl); return; }
    if (S.pick) { var pk = S.pick; if (pk.special) { addDoc('nota'); say('E2'); S.E.nota = true; } else SEC.C.got(pk.n, pk.doc); S.pick = null; return; }
    /* los holds se resuelven manteniendo E; en táctil, un toque de USAR deja la acción en curso mientras sigas cerca */
    if (S.hold) { var hp = pt(S.hold.pt); if (hp && dist(pp(), hp) <= S.hold.r) S.eLatch = true; else sub('Acercate más', 1.2); }
  }

  /* adaptador de eventos de B */
  KD.on('boss:phase', function (d) { var n = d && (d.phase || d.n || d.id); if (typeof n === 'string') n = +n; if (S.G && n) SEC.G.phase(n); });
  KD.on('task:done', function (d) { var id = d && (d.id || d.who), kind = d && (d.kind || d.task);
    if (kind === 'compuerta' && S.E) SEC.E.activate(true); if (kind === 'escombros' && S.esc && !S.esc.freed) SEC.esc.free('kryger'); if (kind === 'mecanismo' && S.B && !S.B.st) SEC.B.fight(); });
  KD.on('squad:down', function (d) { if (d && d.id && !d.left) { S.squadDown = true; M.leftBehind = true; if (M.artifact.carrier === d.id) { M.artifact.carrier = null; M.artifact.lost = true; } } });
  KD.on('squad:freed', function (d) { if (S.esc && !S.esc.freed && S.esc.keller) SEC.esc.free('jugador'); });
  KD.on('door:shut', function () { });

  /* menú: opción de nivel 22 y botón de entrada */
  function installMenu() {
    var lvs = $k('lvsel'); if (!lvs || $k('opt_kd_22')) return !!lvs;
    lvs.insertAdjacentHTML('beforeend', '<option id="opt_kd_22" value="22">XXII · Operación Koruna IV — El Reino bajo la Corona</option>');
    var lab = document.createElement('label'); lab.id = 'cp22l'; lab.style.display = 'none';
    lab.innerHTML = 'PUNTO DE CONTROL KORUNA IV <select id="cp22" style="background:#302417;color:#f3e6c4;padding:10px;border:1px solid #a77b35">' + KD.CPS.map(function (c, i) { return '<option value="' + c.id + '">' + c.n + (i ? '' : ' (misión completa)') + '</option>'; }).join('') + '</select>';
    var cm = $k('cmCP'); if (cm) cm.appendChild(lab); else lvs.parentElement.insertAdjacentElement('afterend', lab);
    var sync = function () { lab.style.display = lvs.value === '22' ? '' : 'none'; }; lvs.addEventListener('change', sync); sync();
    var go = $k('go'); if (go && !go._kd) {
      var _go = go.onclick;
      go.onclick = function () {
        if (lvs.value !== '22') return _go ? _go.apply(this, arguments) : undefined;
        try { difficulty = $k('difficulty') ? $k('difficulty').value : 'normal'; ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); if (typeof startMusic === 'function') startMusic(); } catch (e) { }
        try { if (cam) { cam.fov = 70; cam.updateProjectionMatrix(); } } catch (e) { }
        window.startLevel22(($k('cp22') || {}).value || 'pro');
        try { if (rend && rend.domElement) rend.domElement.requestPointerLock(); } catch (e) { }
      }; go._kd = 1;
    }
    return true;
  }
  window.startLevel22 = function (cp) { installHooks(); M.start(cp || 'pro'); };
  var n = 0, iv = setInterval(function () { if (installMenu() || ++n > 80) { clearInterval(iv); } }, 250);
  installHooks();
  console.info('[KD] kd_mision listo. SQ=' + !!KD.SQ + ' FOE=' + !!KD.FOE);
})();
