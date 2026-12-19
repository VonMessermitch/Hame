/* ===========================================================================
   MRAE Runtime · v1.0 · inspector y corrector permanente de esqueletos y animación (todos los modos)
   No reemplaza ningún sistema: se monta encima de los rigs que ya existen
     - rig procedural de mkSoldier/human (u.b ch hd aR aL eR eL mR mL l1 l2 k1 k2 · tobillo/punta LOCO2 an1 an2 to1 to2)
       animado por animE/npcAnim11 + LOCO50 (pies anclados, IK de fusil) + LOCO2 (pierna completa, posturas) + BAY50 (bayoneta)
     - mallas con piel (SkinnedMesh): brazos FP GLB, sable, modelos importados
   y se ejecuta una vez por cuadro JUSTO ANTES del render (envuelve rend.render), después de toda la animación.
   Qué hace:
     1. Registro: cada 1,5 s busca rigs en la escena (2 niveles) y mallas con piel (cada 6 s, recorrido acotado).
     2. Auditoría estática al registrar: articulaciones presentes/ausentes, jerarquía (codo bajo hombro, rodilla bajo muslo,
        cabeza bajo pecho...), escalas nulas, pesos de piel no normalizados (se normalizan: corrección segura y reversible).
     3. Vigilancia por cuadro (con LOD: cercanos cada cuadro, lejanos en turno rotativo):
        - NaN/Infinito en posición, rotación o escala → se restaura la última pose buena (o cero).
        - Límites anatómicos: rodilla invertida, codo invertido, rotaciones fuera de rango → se recortan al límite.
        - Huesos de piel con NaN → se restaura la pose de reposo de ese hueso.
        - Deslizamiento de pies (el cuerpo avanza con las piernas quietas) y saltos bruscos de pose: solo se informan.
     4. Diagnóstico: MRAE.informe(), MRAE.auditoria(), MRAE.debug(true) (o ?mrae=1) dibuja los esqueletos cercanos;
        las articulaciones corregidas en el último segundo se ven en rojo.
   Reversión: MRAE.fix = false (solo diagnostica) · MRAE.on = false (apagado total). Sin asignaciones por cuadro.
   =========================================================================== */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.MRAE || typeof THREE === 'undefined') return;
  var T = THREE, MOB = /Android|Mobi|iPhone|iPad|moto/i.test(navigator.userAgent || '');
  var M = window.MRAE = { v: '1.0', on: true, fix: true, mob: MOB };
  var ST = M.st = { rigs: 0, piel: 0, frames: 0, ms: 0, msMax: 0, nan: 0, rodilla: 0, codo: 0, rango: 0, huesoNaN: 0, pesosNorm: 0, patina: 0, salto: 0, jerarquia: 0, jerAlt: 0, religados: 0, faltan: 0, escala: 0, errs: 0, err: '' };
  /* ---------------- perfil humanoide del juego (ejes medidos en el propio motor: rodilla flexiona +x, codo flexiona -x) */
  var J = ['b', 'ch', 'hd', 'aR', 'aL', 'eR', 'eL', 'mR', 'mL', 'l1', 'l2', 'k1', 'k2', 'an1', 'an2', 'to1', 'to2'];
  var NUC = ['b', 'ch', 'hd', 'aR', 'aL', 'eR', 'eL', 'l1', 'l2', 'k1', 'k2'];
  var PADRE = { hd: 'ch', eR: 'aR', eL: 'aL', mR: 'eR', mL: 'eL', k1: 'l1', k2: 'l2', an1: 'k1', an2: 'k2', to1: 'an1', to2: 'an2' };
  var LIM = M.LIM = {
    k: [-.12, 2.75],      /* rodilla: algo de hiperextensión visual, flexión total al arrodillarse/tumbarse */
    e: [-2.75, .32],      /* codo */
    abs: 3.6              /* cualquier eje: más allá es una vuelta completa mal acumulada */
  };
  M.perfil = { humanoide: { articulaciones: J, nucleo: NUC, padres: PADRE, limites: LIM } };
  var DIST_NEAR = MOB ? 30 : 55, RR = MOB ? 6 : 14;

  var rigs = [], skins = [], seen = typeof WeakSet !== 'undefined' ? new WeakSet() : null, seenS = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  var cam = null, scn = null, rr = 0, lastScan = -1e9, lastSkin = -1e9, now = 0;
  var AUD = M.aud = { tipos: {}, faltan: {}, jerarquia: [], piel: [] };

  function isAnc(a, d) { for (var o = d && d.parent; o; o = o.parent) if (o === a) return true; return false; }
  function finite3(v) { return v.x === v.x && v.y === v.y && v.z === v.z && Math.abs(v.x) < 1e6 && Math.abs(v.y) < 1e6 && Math.abs(v.z) < 1e6; }
  /* ---------------- religado de clones: Object3D.clone() copia userData por JSON, así que u.l1… quedan como objetos planos
     (no son huesos: animarlos rompe con «reading 'x'»). Se busca un rig sano con el mismo árbol y se reasignan por ruta. */
  function pathOf(root, n) { var a = []; for (var q = n; q && q !== root; q = q.parent) { var p = q.parent; if (!p) return null; a.push(p.children.indexOf(q)); } return q === root ? a.reverse() : null; }
  function nodeAt(root, path) { var q = root; for (var i = 0; i < path.length && q; i++) q = q.children[path[i]]; return q || null; }
  function sig(o, d) { if (d > 4) return ''; var s = o.children.length + '('; for (var i = 0; i < o.children.length && i < 12; i++) s += sig(o.children[i], d + 1) + ','; return s + ')'; }
  function religar(o) {
    var so = sig(o, 0);
    for (var i = 0; i < rigs.length; i++) {
      var t = rigs[i]; if (t.o === o || !(t.u.l1 && t.u.l1.isObject3D)) continue; if ((t.sig || (t.sig = sig(t.o, 0))) !== so) continue;
      var u = o.userData, ok = 0; for (var k = 0; k < J.length; k++) { var jt = t.u[J[k]]; if (!jt || !jt.isObject3D) continue; var pa = pathOf(t.o, jt), n = pa && nodeAt(o, pa); if (n) { u[J[k]] = n; ok++; } }
      if (ok) { ST.religados++; return true; }
    }
    return false;
  }
  function register(o) {
    var u = o.userData; if (!u || !u.l1 || !u.k1 || !u.ch) return;
    if (!u.l1.isObject3D) { if (!M.fix || !religar(o)) { if (!o._mraeTry) { o._mraeTry = 1; ST.faltan++; AUD.faltan['clon sin religar'] = (AUD.faltan['clon sin religar'] || 0) + 1; } return; } }
    if (seen) { if (seen.has(o)) return; seen.add(o); } else if (u._mrae) return;
    var r = { o: o, u: u, j: [], n: [], good: [], fixT: [], lx: o.position.x, lz: o.position.z, lt: now, ll: 0, slide: 0, dead: 0 };
    var tipo = u.l1.userData && u.l1.userData.uni ? 'uniforme' : (u.an1 ? 'humanoide+tobillo' : 'humanoide'), falt = [];
    for (var i = 0; i < J.length; i++) { var k = J[i], jo = u[k]; if (jo && jo.isObject3D) { r.j.push(jo); r.n.push(k); r.good.push([jo.rotation.x, jo.rotation.y, jo.rotation.z, jo.position.x, jo.position.y, jo.position.z]); r.fixT.push(-9); } else if (NUC.indexOf(k) >= 0) falt.push(k); }
    var alt = 0; for (var c in PADRE) { var a = u[PADRE[c]], d = u[c]; if (a && d && a.isObject3D && d.isObject3D && !isAnc(a, d)) { alt = 1; if (AUD.jerarquia.length < 20) AUD.jerarquia.push((u.l50 || u.l2s || u.lk50 ? 'pierna LOCO2' : 'rig propio') + ': ' + c + ' no cuelga de ' + PADRE[c]); } }
    for (i = 0; i < r.j.length; i++) { var s = r.j[i].scale; if (Math.abs(s.x) < 1e-4 || Math.abs(s.y) < 1e-4 || Math.abs(s.z) < 1e-4) ST.escala++; }
    if (alt) { ST.jerAlt++; tipo += ' (jerarquía alternativa)'; }   /* informativo: LOCO2 y algunos rigs propios reparentan piernas/cabeza a propósito; se vigila igual */
    if (falt.length) { ST.faltan++; AUD.faltan[falt.join(',')] = (AUD.faltan[falt.join(',')] || 0) + 1; }
    AUD.tipos[tipo] = (AUD.tipos[tipo] || 0) + 1;
    u._mrae = r; rigs.push(r); ST.rigs = rigs.length;
  }
  function registerSkin(m) {
    if (seenS) { if (seenS.has(m)) return; seenS.add(m); } else if (m.userData._mraeS) return;
    m.userData._mraeS = 1;
    var sk = m.skeleton; if (!sk || !sk.bones) return;
    var g = m.geometry, w = g && g.attributes && g.attributes.skinWeight, bad = 0, inf = 0;
    if (w) { for (var i = 0; i < w.count; i++) { var a = w.getX(i), b = w.getY(i), c = w.getZ(i), d = w.getW(i), s = a + b + c + d; if (Math.abs(s - 1) > .01) bad++; inf = Math.max(inf, (a > 0) + (b > 0) + (c > 0) + (d > 0)); } }
    if (bad && M.fix && typeof m.normalizeSkinWeights === 'function') { try { m.normalizeSkinWeights(); ST.pesosNorm += bad; } catch (e) { } }
    var rest = sk.bones.map(function (bn) { return [bn.position.x, bn.position.y, bn.position.z, bn.quaternion.x, bn.quaternion.y, bn.quaternion.z, bn.quaternion.w]; });
    skins.push({ m: m, sk: sk, rest: rest }); ST.piel = skins.length;
    if (AUD.piel.length < 30) AUD.piel.push({ nombre: m.name || '(sin nombre)', huesos: sk.bones.length, vertices: w ? w.count : 0, pesosMal: bad, influenciasMax: inf });
  }
  function scan() {
    if (!scn) return; var ch = scn.children;
    for (var i = 0; i < ch.length; i++) { var o = ch[i]; register(o); var c2 = o.children; if (c2 && c2.length < 64) for (var k = 0; k < c2.length; k++) register(c2[k]); }
    /* depura los que salieron de la escena */
    for (i = rigs.length - 1; i >= 0; i--) { var r = rigs[i]; if (!r.o.parent) { rigs.splice(i, 1); if (seen) seen.delete(r.o); r.u._mrae = null; } }
    ST.rigs = rigs.length;
  }
  function scanSkins() {
    if (!scn) return; var n = 0, cap = MOB ? 4000 : 12000;
    (function walk(o) { if (n++ > cap) return; if (o.isSkinnedMesh) registerSkin(o); var c = o.children; for (var i = 0; i < c.length; i++) walk(c[i]); })(scn);
    if (cam) (function walk(o) { if (o.isSkinnedMesh) registerSkin(o); var c = o.children; for (var i = 0; i < c.length; i++) walk(c[i]); })(cam);
    for (var i = skins.length - 1; i >= 0; i--) if (!skins[i].m.parent) skins.splice(i, 1);
    ST.piel = skins.length;
  }
  function clampJ(r, i, jo, ax, lo, hi, key) { var v = jo.rotation[ax]; if (v < lo || v > hi) { ST[key]++; if (M.fix) { jo.rotation[ax] = v < lo ? lo : hi; r.fixT[i] = now; } return 1; } return 0; }
  function checkRig(r) {
    var o = r.o; if (!o.visible) return;
    if (r.u && r.u.mraeNo) { ST.ajenos = (ST.ajenos || 0) + 1; return; }   // esqueleto que maneja otro resolvedor con sus propios límites (ANIMSOLD)
    if (!finite3(o.position) || !finite3(o.rotation)) { ST.nan++; if (M.fix) { if (!finite3(o.position)) o.position.set(r.lx || 0, 0, r.lz || 0); if (!finite3(o.rotation)) o.rotation.set(0, 0, 0); } }
    var legMove = 0;
    for (var i = 0; i < r.j.length; i++) {
      var jo = r.j[i], n = r.n[i], g = r.good[i], R = jo.rotation;
      if (!finite3(R) || !finite3(jo.position)) { ST.nan++; if (M.fix) { R.set(g[0], g[1], g[2]); jo.position.set(g[3], g[4], g[5]); r.fixT[i] = now; } continue; }
      var c = n.charAt(0);
      if (c === 'k' && n.length === 2) clampJ(r, i, jo, 'x', LIM.k[0], LIM.k[1], 'rodilla');
      else if (c === 'e' && n.length === 2) clampJ(r, i, jo, 'x', LIM.e[0], LIM.e[1], 'codo');
      if (Math.abs(R.x) > LIM.abs || Math.abs(R.y) > LIM.abs || Math.abs(R.z) > LIM.abs) { ST.rango++; if (M.fix) { R.x = Math.atan2(Math.sin(R.x), Math.cos(R.x)); R.y = Math.atan2(Math.sin(R.y), Math.cos(R.y)); R.z = Math.atan2(Math.sin(R.z), Math.cos(R.z)); r.fixT[i] = now; } }
      if (n === 'l1' || n === 'l2') legMove += Math.abs(R.x - g[0]);
      if (n === 'b' || n === 'ch' || n === 'hd') { var dj = Math.abs(R.x - g[0]) + Math.abs(R.y - g[1]) + Math.abs(R.z - g[2]); if (dj > 1.6) ST.salto++; }
      g[0] = R.x; g[1] = R.y; g[2] = R.z; g[3] = jo.position.x; g[4] = jo.position.y; g[5] = jo.position.z;
    }
    /* deslizamiento: >1,2 m en ≥0,5 s con piernas casi quietas (no cuenta vehículos ni cadáveres) */
    var dt = now - r.lt; if (dt >= .5) {
      var d = Math.hypot(o.position.x - r.lx, o.position.z - r.lz), v = d / dt;
      r.ll += legMove; if (v > 1.2 && v < 9 && r.ll < .02 && !(r.u.dead || r.u.ragdoll || r.u.veh)) { r.slide++; if (r.slide === 3) ST.patina++; } else r.slide = 0;
      r.lx = o.position.x; r.lz = o.position.z; r.lt = now; r.ll = 0;
    } else r.ll += legMove;
  }
  function checkSkin(s) {
    var b = s.sk.bones;
    for (var i = 0; i < b.length; i++) { var bn = b[i]; if (!finite3(bn.position) || !(bn.quaternion.w === bn.quaternion.w)) { ST.huesoNaN++; if (M.fix) { var q = s.rest[i]; bn.position.set(q[0], q[1], q[2]); bn.quaternion.set(q[3], q[4], q[5], q[6]); } } }
  }
  /* ---------------- depuración visual */
  var dbg = null, dbgOn = /[?&]mrae=1/.test(location.search), dbgPos, dbgCol, MAXL = 16 * 12;
  var LINKS = [['b', 'ch'], ['ch', 'hd'], ['ch', 'aR'], ['aR', 'eR'], ['eR', 'mR'], ['ch', 'aL'], ['aL', 'eL'], ['eL', 'mL'], ['b', 'l1'], ['l1', 'k1'], ['k1', 'an1'], ['an1', 'to1'], ['b', 'l2'], ['l2', 'k2'], ['k2', 'an2'], ['an2', 'to2']];
  var VA = new T.Vector3(), VB = new T.Vector3();
  function mkDbg() {
    var g = new T.BufferGeometry(); dbgPos = new Float32Array(MAXL * 6); dbgCol = new Float32Array(MAXL * 6);
    g.setAttribute('position', new T.BufferAttribute(dbgPos, 3)); g.setAttribute('color', new T.BufferAttribute(dbgCol, 3));
    dbg = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true })); dbg.renderOrder = 999; dbg.frustumCulled = false; dbg.name = 'MRAE_debug';
  }
  function drawDbg() {
    if (!dbg) mkDbg(); if (dbg.parent !== scn) scn.add(dbg);
    var n = 0, cx = cam ? cam.position.x : 0, cz = cam ? cam.position.z : 0, shown = 0;
    for (var i = 0; i < rigs.length && shown < 12; i++) {
      var r = rigs[i], o = r.o; if (!o.visible || Math.hypot(o.position.x - cx, o.position.z - cz) > 40) continue; shown++;
      o.updateMatrixWorld(true);
      for (var k = 0; k < LINKS.length && n < MAXL; k++) {
        var a = r.u[LINKS[k][0]], b = r.u[LINKS[k][1]]; if (!a || !b || !a.isObject3D || !b.isObject3D) continue;
        a.getWorldPosition(VA); b.getWorldPosition(VB);
        var hot = 0; for (var q = 0; q < r.n.length; q++) if ((r.n[q] === LINKS[k][1] || r.n[q] === LINKS[k][0]) && now - r.fixT[q] < 1) hot = 1;
        dbgPos.set([VA.x, VA.y, VA.z, VB.x, VB.y, VB.z], n * 6); dbgCol.set(hot ? [1, .15, .1, 1, .15, .1] : [.2, 1, .45, .9, 1, .2], n * 6); n++;
      }
    }
    dbg.geometry.setDrawRange(0, n * 2); dbg.geometry.attributes.position.needsUpdate = true; dbg.geometry.attributes.color.needsUpdate = true;
  }
  /* ---------------- bucle (antes del render) */
  /* ---------------- IK de brazo (2 huesos) para el rig común: hombro aR/aL (orden YXZ) + codo eR/eL (flexión −x).
     MRAE.reach(u,'R'|'L',puntoMundo,mezcla) apunta la mano (muñeca mR/mL + palma) al punto; MRAE.hold(u,lado,fn,ok)
     lo registra para aplicarlo en cada cuadro justo antes de dibujar, DESPUÉS de todos los animadores
     (empuñar una ametralladora fija, manivelas de una pieza, barandas…). fn() devuelve el punto (Vector3) o null. */
  var IKT = new T.Vector3(), HOLD = [];
  function reach(u, side, wp, w) {
    var a = u['a' + side], e = u['e' + side], m = u['m' + side]; if (!a || !e || !m || !a.parent || !wp) return -1;
    if (w === undefined) w = 1; a.parent.updateMatrixWorld(true);
    IKT.copy(wp); a.parent.worldToLocal(IKT); IKT.sub(a.position);
    var L1 = Math.abs(e.position.y) || .3, L2 = (Math.abs(m.position.y) || .3) + .05, d = IKT.length();
    var dmin = Math.abs(L1 - L2) + .02, dmax = L1 + L2 - .005, miss = Math.max(0, d - dmax), dc = Math.min(dmax, Math.max(dmin, d));
    var ce = (L1 * L1 + L2 * L2 - dc * dc) / (2 * L1 * L2); ce = ce > 1 ? 1 : ce < -1 ? -1 : ce;
    var el = -(Math.PI - Math.acos(ce));                                   /* flexión del codo (negativa) */
    var hy = -L1 - L2 * Math.cos(el), hz = -L2 * Math.sin(el), r = Math.hypot(hy, hz);
    var ty = d > 1e-5 ? IKT.y / d * r : -r, cy = ty / r; cy = cy > 1 ? 1 : cy < -1 ? -1 : cy;
    var th = Math.acos(cy) - Math.atan2(hz, hy), ps = Math.atan2(IKT.x, IKT.z);
    if (a.rotation.order !== 'YXZ') a.rotation.order = 'YXZ';
    var lr = function (x, y) { return x + (y - x) * w; }, wrap = function (x, ref) { while (x - ref > Math.PI) x -= 2 * Math.PI; while (x - ref < -Math.PI) x += 2 * Math.PI; return x; };
    th = wrap(th, a.rotation.x); ps = wrap(ps, a.rotation.y);
    a.rotation.x = lr(a.rotation.x, th); a.rotation.y = lr(a.rotation.y, ps); a.rotation.z = lr(a.rotation.z, 0); e.rotation.x = lr(e.rotation.x, el);
    if (u._mrae) { var R = u._mrae, i = R.n.indexOf('a' + side), j = R.n.indexOf('e' + side); if (i >= 0) R.fixT[i] = now; if (j >= 0) R.fixT[j] = now; }
    return miss;
  }
  M.reach = reach;
  M.hold = function (u, side, fn, ok) { HOLD.push({ u: u, s: side, fn: fn, ok: ok || null, w: 0 }); return HOLD.length; };
  M.unhold = function (u) { for (var i = HOLD.length - 1; i >= 0; i--) if (HOLD[i].u === u) HOLD.splice(i, 1); };
  M.holds = function () { return HOLD; };
  function runHolds(dt) {
    for (var i = HOLD.length - 1; i >= 0; i--) {
      var h = HOLD[i], live = true; try { live = h.ok ? h.ok() : true; } catch (e) { live = false; }
      if (live === 'drop') { HOLD.splice(i, 1); continue; }
      h.w = Math.max(0, Math.min(1, h.w + (live ? dt * 6 : -dt * 6))); if (h.w <= 0) continue;
      var p = null; try { p = h.fn(); } catch (e) { p = null; } if (p) h.miss = reach(h.u, h.s, p, h.w);
    }
  }
  var lastPre = 0;
  function pre(s, c) {
    if (!M.on) return; var t0 = performance.now(); now = t0 / 1000; scn = s; cam = c;
    try {
      if (HOLD.length) runHolds(Math.min(.1, lastPre ? now - lastPre : .016)); lastPre = now;
      if (now - lastScan > 1.5) { lastScan = now; scan(); }
      if (now - lastSkin > 6) { lastSkin = now; scanSkins(); }
      var cx = c ? c.position.x : 0, cz = c ? c.position.z : 0, n = rigs.length;
      for (var i = 0; i < n; i++) { var r = rigs[i], o = r.o; if (Math.hypot(o.position.x - cx, o.position.z - cz) < DIST_NEAR) checkRig(r); }
      for (var k = 0; k < RR && n; k++) { rr = (rr + 1) % n; var r2 = rigs[rr], o2 = r2.o; if (Math.hypot(o2.position.x - cx, o2.position.z - cz) >= DIST_NEAR) checkRig(r2); }
      for (i = 0; i < skins.length; i++) if (skins[i].m.visible) checkSkin(skins[i]);
      if (dbgOn) drawDbg(); else if (dbg && dbg.parent) dbg.parent.remove(dbg);
    } catch (e) { ST.errs++; ST.err = String(e && e.message || e).slice(0, 120); }
    var dt = performance.now() - t0; ST.frames++; ST.ms += dt; if (dt > ST.msMax) ST.msMax = dt;
  }
  function hook() {
    var R = window.rend || (typeof rend !== 'undefined' ? rend : null);
    if (!R || typeof R.render !== 'function') return false; if (R._mrae) return true;
    var r0 = R.render; R.render = function (s, c) { if (s && s.isScene && (typeof scene === 'undefined' || s === scene)) pre(s, c); return r0.apply(this, arguments); }; R._mrae = 1; return true;
  }
  if (!hook()) { var tries = 0, iv = setInterval(function () { if (hook() || ++tries > 120) clearInterval(iv); }, 500); }

  M.debug = function (v) { dbgOn = v === undefined ? !dbgOn : !!v; return dbgOn; };
  M.informe = function () { var o = {}; for (var k in ST) o[k] = ST[k]; o.msMedio = +(ST.ms / Math.max(1, ST.frames)).toFixed(3); o.msMax = +ST.msMax.toFixed(2); return o; };
  M.auditoria = function () { scan(); scanSkins(); return { rigs: rigs.length, tipos: AUD.tipos, faltanNucleo: AUD.faltan, jerarquia: AUD.jerarquia.slice(), piel: AUD.piel.slice(), limites: LIM, sistemas: { LOCO50: !!window.LOCO50, LOCO2: !!window.LOCO2, BAY50: !!window.BAY50, brazosGLB: !!(window.BRAZOS_FP || window.BFP), uniformes: !!window.UNIFORMES } }; };
  M.reset = function () { for (var k in ST) if (typeof ST[k] === 'number') ST[k] = 0; ST.rigs = rigs.length; ST.piel = skins.length; };
  M.rigs = function () { return rigs; };
})();
