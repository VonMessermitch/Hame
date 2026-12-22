/* PRAGA_MODELOS · adaptador de modelos externos (.glb/.gltf) al esqueleto de la escuadra.
   PRAGA_MODELOS.adaptar(gltfScene, opts) -> { g, u, sockets, bones, mapa, escala, reporte, update(), pose(o,k,st), adjuntar(obj,socket), dispose() }
   - g: grupo raiz (frente +z, pies en y=0, altura opts.altura || 1.8 m)
   - u: rig proxy canonico (l1 l2 k1 k2 b ch hd aR aL eR eL mR mL), animable con KD.U.applyPose y todos los canales de pose (incl. WRX..WLZ)
   - update(): copia la pose del proxy a los huesos reales (llamar cada cuadro tras applyPose)
   - sockets: mano_der, mano_izq, cabeza, espalda, cadera_izq, cadera_der, pecho (colgados de los HUESOS reales, orientados como el proxy)
   opts: { altura:1.8, frente:'z+'|'z-', rotY:grados, fino:true }.
   fino (opcional, para los rigs de tools/personajes/refinar_rig.py): reparte el giro en pelvis y columna, endereza el antebrazo y la mano que
   vienen doblados en la T, cierra los dedos sobre el mango y apoya los pies con IK. Sin esa opción nada cambia. Ver veil-below/docs/RIG_TRIPO.md.
    Solo depende de THREE r128.  Ver docs/MODELOS_SOLDADOS_IMPORTAR.md */
(function (G) {
  'use strict'; var T = G.THREE; if (!T) return;
  var VERSION = '1.0.0', DOWN = new T.Vector3(0, -1, 0);
  var FING = /thumb|index|middle|ring|pinky|pinkie|dedo|finger|indice|medio|anular|menique|pulgar/;
  /* nombre de hueso -> {k: clave, s: 'R'|'L'|''}; Mixamo (mixamorig:*), Rigify (DEF-*), nombres en espanol */
  function clasificar(nombre) {
    var n = String(nombre || '').toLowerCase().replace(/^mixamorig[:_]?/, '').replace(/^def[-_]/, '').replace(/^(org|mch)[-_]/, '');
    if (/armature|root$/.test(n) || FING.test(n) || /toe|punta|twist|tweak|(^|[._-])ik|pole/.test(n)) return null;
    var s = '';
    if (/left|(^|[^a-z])izq|[._-]l$|^l[._-]|[._-]l[._-]/.test(n)) s = 'L';
    else if (/right|(^|[^a-z])der(echo|echa)?([^a-z]|$)|[._-]r$|^r[._-]|[._-]r[._-]/.test(n)) s = 'R';
    var k = null;
    if (/upleg|thigh|upperleg|upper_leg|muslo|femur/.test(n)) k = 'muslo';
    else if (/shin|calf|lowerleg|lower_leg|pantorrilla|rodilla|tibia|canilla|leg/.test(n)) k = 'canilla';
    else if (/foot|(^|[^a-z])pie([^a-z]|$)/.test(n)) k = 'pie';
    else if (/forearm|fore_arm|lowerarm|lower_arm|antebrazo|codo/.test(n)) k = 'antebrazo';
    else if (/hand|mano|muneca|wrist/.test(n)) k = 'mano';
    else if (/upperarm|upper_arm|brazo|arm/.test(n)) k = 'brazo';
    else if (/shoulder|clavicle|hombro|clavicula/.test(n)) k = 'hombro';
    else if (/head|cabeza/.test(n)) k = 'cabeza';
    else if (/neck|cuello/.test(n)) k = 'cuello';
    else if (/hips|pelvis|cadera/.test(n)) k = 'cadera';
    else if (/spine|columna|chest|pecho|torso|abdomen/.test(n)) k = 'columna';
    if (!k) return null; if (k === 'cadera' || k === 'columna' || k === 'cabeza' || k === 'cuello') s = ''; return { k: k, s: s };
  }
  function depth(o) { var d = 0; while (o.parent) { d++; o = o.parent; } return d; }
  function wq(o) { var q = new T.Quaternion(); o.matrixWorld.decompose(new T.Vector3(), q, new T.Vector3()); return q; }
  function wp(o) { return new T.Vector3().setFromMatrixPosition(o.matrixWorld); }
  function nodo(o) { return !o.isMesh && !o.isLight && !o.isCamera; }
  function relQ(o, g) { var q = new T.Quaternion(); for (var n = o; n && n !== g; n = n.parent) q.premultiply(n.quaternion); return q; }

  function mkProxy() {
    var g = new T.Group(), u = {};
    function grp(par, x, y, z) { var o = new T.Group(); o.position.set(x, y, z); if (par) par.add(o); return o; }
    u.l1 = grp(g, -.16, .8, 0); u.l2 = grp(g, .16, .8, 0); u.k1 = grp(u.l1, 0, -.4, 0); u.k2 = grp(u.l2, 0, -.4, 0);
    u.b = grp(g, 0, .8, 0); u.ch = grp(u.b, 0, .15, 0); u.hd = grp(u.ch, 0, .74, 0);
    u.aR = grp(u.ch, -.46, .58, 0); u.aL = grp(u.ch, .46, .58, 0); u.aR.rotation.order = u.aL.rotation.order = 'YXZ';
    u.eR = grp(u.aR, 0, -.36, 0); u.eL = grp(u.aL, 0, -.36, 0); u.mR = grp(u.eR, 0, -.42, 0); u.mL = grp(u.eL, 0, -.42, 0);
    u.mR.rotation.order = u.mL.rotation.order = 'YXZ'; g.userData = u; return { g: g, u: u };
  }

  function adaptar(scene, opts) {
    opts = opts || {}; if (!scene) return null;
    var report = { avisos: [], faltan: [] };
    var P = mkProxy(), u = P.u, g = P.g; g.name = 'soldado_externo';
    var modelo = new T.Group(); modelo.name = 'modelo_externo'; modelo.add(scene); g.add(modelo);
    if (opts.rotY) modelo.rotation.y = opts.rotY * Math.PI / 180; else if (opts.frente === 'z-') modelo.rotation.y = Math.PI;
    g.updateMatrixWorld(true);
    function caja() { var b = new T.Box3(), has = false; scene.traverse(function (o) { if (o.isMesh) has = true; }); if (has) b.setFromObject(scene); if (b.isEmpty()) scene.traverse(function (o) { b.expandByPoint(wp(o)); }); return b; }
    var altura = opts.altura || 1.8, bb = caja(), h = bb.max.y - bb.min.y;
    if (!(h > 1e-4)) { report.avisos.push('altura nula; escala 1'); h = altura; }
    var k = altura / h; modelo.scale.setScalar(k); g.updateMatrixWorld(true);
    var bb2 = caja(); modelo.position.set(-(bb2.min.x + bb2.max.x) / 2, -bb2.min.y, -(bb2.min.z + bb2.max.z) / 2); g.updateMatrixWorld(true);

    /* mapeo de huesos */
    var cand = { muslo: { R: [], L: [] }, canilla: { R: [], L: [] }, antebrazo: { R: [], L: [] }, mano: { R: [], L: [] }, brazo: { R: [], L: [] }, cabeza: [], columna: [], cadera: [] };
    scene.traverse(function (o) {
      if (o === scene || !nodo(o)) return; var c = clasificar(o.name); if (!c) return; var l = cand[c.k]; if (!l) return; if (c.s) l = l[c.s]; if (l && l.push) l.push(o);
    });
    function uno(l, ult) { if (!l || !l.length) return null; l = l.slice().sort(function (a, b) { return depth(a) - depth(b); }); return ult ? l[l.length - 1] : l[0]; }
    var M = { l1: uno(cand.muslo.R), l2: uno(cand.muslo.L), k1: uno(cand.canilla.R), k2: uno(cand.canilla.L), aR: uno(cand.brazo.R), aL: uno(cand.brazo.L), eR: uno(cand.antebrazo.R), eL: uno(cand.antebrazo.L), mR: uno(cand.mano.R), mL: uno(cand.mano.L), hd: uno(cand.cabeza) };
    var sp = cand.columna.slice().sort(function (a, b) { return depth(a) - depth(b); });
    M.b = sp.length > 1 ? sp[0] : null; M.ch = sp.length ? sp[sp.length - 1] : null; M.cadera = uno(cand.cadera);
    if (!M.ch) M.ch = M.cadera;
    /* nuestro "derecho" es -x; si el modelo trae la derecha en +x, se intercambian los lados */
    if (M.l1 && M.l2 && wp(M.l1).x > wp(M.l2).x) { ['l', 'k'].forEach(function (p) { var t = M[p + '1']; M[p + '1'] = M[p + '2']; M[p + '2'] = t; }); ['a', 'e', 'm'].forEach(function (p) { var t = M[p + 'R']; M[p + 'R'] = M[p + 'L']; M[p + 'L'] = t; }); report.avisos.push('lados intercambiados (derecha del modelo en +x)'); }
    ['l1', 'l2', 'k1', 'k2', 'aR', 'aL', 'eR', 'eL', 'hd', 'ch'].forEach(function (n) { if (!M[n]) report.faltan.push(n); });
    if (report.faltan.length) report.avisos.push('faltan huesos (esos segmentos no se animan): ' + report.faltan.join(','));

    /* reposo y alineacion de extremidades hacia abajo (T-pose / A-pose -> brazos y piernas "colgando") */
    var KEYS = ['l1', 'l2', 'k1', 'k2', 'b', 'ch', 'hd', 'aR', 'aL', 'eR', 'eL', 'mR', 'mL'];
    var sig = { l1: 'k1', l2: 'k2', aR: 'eR', aL: 'eL', eR: 'mR', eL: 'mL', k1: 'pie', k2: 'pie' };
    var info = {}, usados = {};
    KEYS.forEach(function (n) {
      var b = M[n]; if (!b) return; if (usados[b.uuid]) { report.avisos.push(n + ' comparte hueso con ' + usados[b.uuid]); return; } usados[b.uuid] = n;
      var A = new T.Quaternion(), ext = /^[lkaem]/.test(n) && n !== 'b';
      if (ext) {
        var a, c;
        if (n[0] === 'm') { a = wp(M['e' + n[1]] || b); c = wp(b); if (a.distanceToSquared(c) < 1e-8) a = null; }
        else { a = wp(b); var hj = M[sig[n]]; if (!hj) { var cs = b.children.filter(function (x) { return nodo(x) && !FING.test((x.name || '').toLowerCase()) && !/toe|punta/.test((x.name || '').toLowerCase()); }); hj = cs[0]; } c = hj ? wp(hj) : null; }
        var UN = null;
        if (opts.fino && n[0] === 'm') { var de = b.children.filter(function (x) { return /Middle1$/.test(x.name); })[0]; if (de) { a = wp(b); c = wp(de); } }
        if (a && c) { var d = c.clone().sub(a); if (d.lengthSq() > 1e-8) { d.normalize(); if (opts.fino && /^[em]/.test(n)) { UN = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.atan2(d.z, Math.abs(d.x)) * (d.x < 0 ? -1 : 1)); d.applyQuaternion(UN); } A.setFromUnitVectors(d, DOWN); if (UN) A.multiply(UN); } }
      }
      info[n] = { b: b, A: A, U: UN, base: A.clone().multiply(wq(b)) };
    });
    var orden = Object.keys(info).sort(function (a, b) { return depth(info[a].b) - depth(info[b].b); });
    var caderaH = M.cadera || M.b, caderaY = caderaH ? caderaH.position.y : 0, caderaMueve = caderaH && !usados[caderaH.uuid];

    /* huesos auxiliares (tools/personajes/rig_tpose.py): X_medio gira la mitad que X, ForeArm_twist reparte el giro de la muneca,
       y la clavicula (padre de brazo) acompana una parte del movimiento. Si el modelo no los trae, no cambia nada. */
    var aux = [], clav = {}, porNombre = {}, ID = new T.Quaternion(), _a = new T.Quaternion(), _b = new T.Quaternion(), CLAV = opts.clavicula === undefined ? .14 : opts.clavicula;
    scene.traverse(function (o) { porNombre[o.name] = o; });
    scene.traverse(function (o) {
      var m = /^(.*)_(medio|twist)$/.exec(o.name), p = m && porNombre[m[1]]; if (!p) return;
      if (m[2] === 'medio') aux.push({ o: o, de: p, r0: p.quaternion.clone(), a0: o.quaternion.clone() });
      else { var mano = info.mR && info.mR.b.parent === p ? info.mR.b : info.mL && info.mL.b.parent === p ? info.mL.b : null; if (mano) aux.push({ o: o, de: mano, r0: mano.quaternion.clone(), a0: o.quaternion.clone(), eje: mano.position.clone().normalize() }); }
    });
    if (aux.length && info.ch) ['aR', 'aL'].forEach(function (n) { var c = info[n] && info[n].b.parent, k = c && clasificar(c.name); if (k && k.k === 'hombro') clav[n] = { b: c, w0: wq(c) }; });
    function moverClav(n, uu, gg) {   /* giro del brazo respecto del pecho desde el reposo, tomado en parte por la clavicula */
      var C = clav[n]; if (!C) return; var ch = relQ(uu.ch, gg); _a.copy(ch).invert().multiply(relQ(uu[n], gg)).multiply(info[n].A); _b.copy(ID).slerp(_a, CLAV);
      C.b.parent.updateWorldMatrix(true, false); var pq = wq(C.b.parent); pq.premultiply(wq(g).invert()).invert(); C.b.quaternion.copy(pq.multiply(ch).multiply(_b).multiply(C.w0)); C.b.updateMatrix(); C.b.updateMatrixWorld(true);
    }
    function moverAux() {
      for (var i = 0; i < aux.length; i++) {
        var x = aux[i]; _a.copy(x.r0).invert().multiply(x.de.quaternion);
        if (x.eje) { var d = _a.x * x.eje.x + _a.y * x.eje.y + _a.z * x.eje.z; _a.set(x.eje.x * d, x.eje.y * d, x.eje.z * d, _a.w); if (_a.lengthSq() < 1e-8) _a.copy(ID); else _a.normalize(); }
        _b.copy(ID).slerp(_a, x.eje ? .6 : .5); x.o.quaternion.copy(x.a0).multiply(_b); x.o.updateMatrix(); x.o.updateMatrixWorld(true);
      }
    }

    /* pies: planos si estan apoyados; con un esqueleto ajeno copian su tobillo (an1/an2) */
    var pies = ['k1', 'k2'].map(function (n, i) {
      if (!info[n]) return null; var p = info[n].b.children.filter(function (x) { var c = clasificar(x.name); return c && c.k === 'pie'; })[0]; if (!p) return null;
      return { b: p, base: wq(p), k: n, an: 'an' + (i + 1), y0: wp(p).y };
    }).filter(Boolean), modeloY = modelo.position.y, largoCad = caderaH ? wp(caderaH).y / .8 : 1;
    function enG(o) { return g.worldToLocal(wp(o)); }
    function girar(bone, q) { var par = bone.parent; par.updateWorldMatrix(true, false); var pq = wq(par); pq.premultiply(wq(g).invert()).invert(); bone.quaternion.copy(pq.multiply(q)); bone.updateMatrix(); bone.updateMatrixWorld(true); }
    /* copia la pose de otro esqueleto con los mismos nombres (el del motor) y apoya el modelo a la altura que corresponde */
    function copiar(u2, g2, tobillos) {
      modelo.position.y = modeloY; update(u2, g2);
      pies.forEach(function (p) { if (tobillos && u2[p.an]) girar(p.b, relQ(u2[p.an], g2).multiply(p.base)); else aplanar(p); });
      if (Math.abs(g2.rotation.x) > .3) return;
      var ref = 1e9, mio = 1e9, v = new T.Vector3(); g2.updateMatrixWorld(true);
      pies.forEach(function (p) {
        var k = u2[p.k], s = g2.scale.y; v.set(0, -.4, 0); k.localToWorld(v); g2.worldToLocal(v); var r = g2.worldToLocal(wp(k));
        ref = Math.min(ref, v.y * s, (r.y - .1) * s); var h = enG(p.b).y - p.y0, r2 = enG(info[p.k].b).y - .075 * altura / 1.8; mio = Math.min(mio, h, r2);
      });
      if (ref < 1e8) modelo.position.y = modeloY + Math.max(-.6, Math.min(.6, ref - mio)); g.updateMatrixWorld(true);
    }
    function aplanar(p) {
      var c = info[p.k].b, d = enG(p.b).sub(enG(c)).normalize(), vert = Math.max(0, Math.min(1, (-d.y - .45) / .35)), alto = Math.max(0, Math.min(1, 1 - (enG(p.b).y - p.y0 - .05) / .2)); if (vert * alto <= 0) return;
      var q = wq(p.b).premultiply(wq(g).invert()); girar(p.b, q.slerp(p.base, vert * alto));
    }
    /* IK de dos huesos: lleva la palma ('R'|'L') a un punto del mundo sin cambiar el plano del codo mas de lo necesario */
    function alcanzar(l, punto, poloG, manoQ) {   /* poloG: hacia donde apunta el codo, en el marco de g */
      var A = info['a' + l], E = info['e' + l], H = info['m' + l], sk = skt[l === 'R' ? 'mano_der' : 'mano_izq']; if (!A || !E || !H || !sk) return;
      function orientar() { if (!manoQ) return; var p = wq(H.b.parent), fk = p.clone().multiply(H.b.userData.q0 || (H.b.userData.q0 = H.b.quaternion.clone())), an = fk.angleTo(manoQ), m = an > 1.15 ? fk.slerp(manoQ, 1.15 / an) : manoQ; H.b.quaternion.copy(p.invert().multiply(m)); H.b.updateMatrix(); H.b.updateMatrixWorld(true); }
      for (var it = 0; it < 3; it++) {
        orientar();
        var s = wp(A.b), e = wp(E.b), h = wp(H.b), t = punto.clone().sub(wp(sk).sub(h)), L1 = s.distanceTo(e), L2 = e.distanceTo(h), d = t.clone().sub(s), D = Math.max(Math.abs(L1 - L2) + .02, Math.min(L1 + L2 - .004, d.length())); d.normalize();
        var polo = poloG ? poloG.clone().applyQuaternion(wq(g)) : e.clone().sub(s); polo.addScaledVector(d, -polo.dot(d)); if (polo.lengthSq() < 1e-5) polo.set(0, -1, 0).addScaledVector(d, d.y); polo.normalize();
        var x = (L1 * L1 - L2 * L2 + D * D) / (2 * D), y = Math.sqrt(Math.max(0, L1 * L1 - x * x)), e2 = s.clone().addScaledVector(d, x).addScaledVector(polo, y), h2 = s.clone().addScaledVector(d, D);
        rotar(A.b, e.clone().sub(s), e2.clone().sub(s)); e = wp(E.b); rotar(E.b, wp(H.b).sub(e), h2.sub(e));
      }
      orientar(); if (aux.length) moverAux();
    }
    /* orientacion de mundo de la mano: dedos hacia F y palma hacia N (parte de la T: dedos afuera, palma abajo) */
    function manoHacia(l, F, N) {
      var I = info['m' + l]; if (!I) return null; var m = new T.Matrix4(), f = F.clone().normalize(), n = N.clone().addScaledVector(f, -N.dot(f)).normalize(), sg = l === 'R' ? -1 : 1;
      var x = f.multiplyScalar(sg), y = n.negate(), z = x.clone().cross(y); m.makeBasis(x, y, z); var q = new T.Quaternion().setFromRotationMatrix(m); if (I.U) q.multiply(I.U); return q.multiply(I.A.clone().invert().multiply(I.base));
    }
    function rotar(b, de, a) { var q = new T.Quaternion().setFromUnitVectors(de.normalize(), a.normalize()), m = wq(b).premultiply(q), p = wq(b.parent).invert(); b.quaternion.copy(p.multiply(m)); b.updateMatrix(); b.updateMatrixWorld(true); }
    /* cierre de los dedos en radianes por falange: derecha, izquierda */
    function manos(r, l) { if (F && F.dedos(r, l)) return; scene.traverse(function (o) { var m = /(Left|Right)Hand(Index|Middle|Thumb)/.exec(o.name); if (!m) return; var s = m[1] === 'Left' ? 1 : -1, q = s > 0 ? l : r; if (m[2] === 'Thumb') o.rotation.set(0, s * q * .4, 0); else o.rotation.set(0, 0, -s * q); }); }

    var _q = new T.Quaternion(), F = null;
    function update(u2, g2) {
      if (F && !(u2 && u2.b)) return F.paso();
      var uu = u2 && u2.b ? u2 : u, gg = u2 && u2.b ? g2 : g;
      g.updateMatrixWorld(true);
      if (caderaMueve) caderaH.position.y = caderaY + (uu.b.position.y - .8) * (uu === u ? 1 : largoCad) / (modelo.scale.x || 1);
      for (var i = 0; i < orden.length; i++) {
        var n = orden[i], I = info[n], bone = I.b, par = bone.parent; if (clav[n]) moverClav(n, uu, gg);
        _q.copy(relQ(uu[n], gg)).multiply(I.base);                    /* mundo deseado (marco de g) */
        par.updateWorldMatrix(true, false);
        var pq = wq(par); pq.premultiply(wq(g).invert()).invert();  /* mundo del padre en marco de g, invertido */
        bone.quaternion.copy(pq.multiply(_q)); bone.updateMatrix(); bone.updateMatrixWorld(true);
      }
      if (aux.length) moverAux();
    }

    /* sockets colgados de los huesos reales; su mundo = delta del proxy (mismo marco que u.*) */
    var skt = {}, hipP = caderaH ? wp(caderaH) : new T.Vector3(0, altura * .5, 0), hy = M.hd ? wp(M.hd).y : altura * .93, sc = altura / 1.8;
    function sock(nombre, n, off) {
      var I = info[n]; if (!I) return; var o = new T.Object3D(); o.name = 'socket_' + nombre;
      o.position.copy(I.b.worldToLocal(wp(I.b).add(off))); o.quaternion.copy(I.base).invert(); I.b.add(o); skt[nombre] = o;
    }
    if (info.mR) sock('mano_der', 'mR', new T.Vector3(0, -.08 * sc, 0)); else if (info.eR) sock('mano_der', 'eR', new T.Vector3(0, -.28 * sc, 0));
    if (info.mL) sock('mano_izq', 'mL', new T.Vector3(0, -.08 * sc, 0)); else if (info.eL) sock('mano_izq', 'eL', new T.Vector3(0, -.28 * sc, 0));
    if (info.hd) sock('cabeza', 'hd', new T.Vector3(0, .1 * sc, 0));
    var tor = info.ch ? 'ch' : (info.b ? 'b' : null);
    if (tor) {
      var cp = wp(info[tor].b), yc = hipP.y * .45 + hy * .55;
      sock('espalda', tor, new T.Vector3(0, yc - cp.y, -.2 * sc)); sock('pecho', tor, new T.Vector3(0, yc - cp.y, .2 * sc));
      var tb = info.b ? 'b' : tor, bp = wp(info[tb].b);
      sock('cadera_izq', tb, new T.Vector3(.3 * sc, hipP.y - bp.y, 0)); sock('cadera_der', tb, new T.Vector3(-.3 * sc, hipP.y - bp.y, 0));
    }
    if (opts.fino) F = fino();
    /* ---------------------------------------------------------------- modo fino: todo en cuaterniones en el marco de g, sin leer matrices ni pedir memoria por cuadro */
    function fino() {
      var cad = M.cadera, H = [], ix = {}, k0 = modelo.scale.x, Q = function () { return new T.Quaternion(); }, V = function () { return new T.Vector3(); }, i, I_ = Q();
      (function rec(o, p) { if (/^(eq_|socket_)/.test(o.name) || o.isMesh) return; var h = { o: o, p: p, n: o.name.replace(/^mixamorig[:_]?/, ''), r: o.quaternion.clone(), b: wq(o), W: Q(), e: 0, i: H.length, off: o.position.clone().multiplyScalar(k0) }; ix[h.n] = h; H.push(h); o.children.forEach(function (c) { if (nodo(c)) rec(c, h); }); })(cad, null);
      var need = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'RightShoulder', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'LeftHandMiddle1', 'RightHandMiddle1']; for (i = 0; i < need.length; i++) if (!ix[need[i]]) return null;
      var R0 = cad.parent, w0 = wq(R0), cp0 = cad.position.clone(), qb = Q(), qc = Q(), qh = Q(), qa = Q(), t = Q(), t2 = Q(), a = V(), b = V(), c = V(), d = V(), n = V(), pc = V(), X_ = new T.Vector3(1, 0, 0), Y_ = new T.Vector3(0, 1, 0);
      var L2 = [], ES = { b: ix.Spine, b1: ix.Spine1, ch: ix.Spine2, ne: ix.Neck, hd: ix.Head }, BR = [['R', 'Right'], ['L', 'Left']].map(function (l) { return { a: ix[l[1] + 'Arm'], e: ix[l[1] + 'ForeArm'], m: ix[l[1] + 'Hand'], s: ix[l[1] + 'Shoulder'], u: l[0], A: info['a' + l[0]].A }; });
      ix.Hips.e = 1; Object.keys(ES).forEach(function (q) { ES[q].e = 1; }); BR.forEach(function (q) { q.a.e = q.e.e = q.m.e = q.s.e = 1; });
      /* piernas: 0 derecha (l1), 1 izquierda (l2) */
      var PI_ = ['Right', 'Left'].map(function (s, j) { var m = ix[s + 'UpLeg'], c_ = ix[s + 'Leg'], f = ix[s + 'Foot'], z = ix[s + 'ToeBase']; m.e = c_.e = f.e = z.e = 1; var y0 = wp(f.o).y; return { m: m, c: c_, f: f, z: z, j: j + 1, L1: c_.off.length(), L2: f.off.length(), y0: y0, bola: z.off.z, talon: .06 * k0, hip: V(), k: V(), x: 0, y: 0, z_: 0, ang: 0, yaw: 0, ox: 0, oy: 0, oz: 0, suelo: 0, baja: 0, pl: 1, dz: 0 }; });
      var AX = H.filter(function (h) { return /_(medio|twist)$/.test(h.n); }).map(function (h) { var m = /^(.*)_(medio|twist)$/.exec(h.n); h.e = 1; return { h: h, de: m[2] === 'medio' ? ix[m[1]] : ix[m[1].replace('ForeArm', 'Hand')], tw: m[2] === 'twist' ? ix[m[1].replace('ForeArm', 'Hand')].off.clone().normalize() : null }; });
      var FD = ix.Faldon_del, FT = ix.Faldon_tras, BA = ix.Barba; [FD, FT, BA].forEach(function (h) { if (h) h.e = 1; });
      var S = { pelvis: new T.Euler(), cx: 0, cz: 0, apoyo: 1, pies: PI_, alPisar: null, suave: 1, ys: undefined, faldon: 0, barba: 0, barbaZ: 0, alto: 0 };
      /* puño: centro del mango, bajo la palma, a la altura de los nudillos */
      ['R', 'L'].forEach(function (l) {
        var s = l === 'R' ? 'Right' : 'Left', h = ix[s + 'Hand'], m1 = ix[s + 'HandMiddle1'], i1 = ix[s + 'HandIndex1'], sk = skt[l === 'R' ? 'mano_der' : 'mano_izq'], f = m1.o.position.clone().normalize(), dor = new T.Vector3(0, 1, 0); dor.addScaledVector(f, -f.y).normalize(); var w = i1.o.position.clone().sub(m1.o.position); w.addScaledVector(f, -w.dot(f)).addScaledVector(dor, -w.dot(dor)).normalize();
        var p = m1.o.position.clone().multiplyScalar(.90).addScaledVector(dor, -.031); if (sk) sk.position.copy(p); S['puno' + l] = { p: p, f: f, dor: dor, w: w, m: m1.o.position, sk: sk };
      });
      /* radio del mango en metros: aleja su eje de la palma y abre los dedos lo justo; izq/der dicen si esa mano aprieta (1) o va floja (<1) */
      S.mango = function (r_, der, izq) { var r1 = r_ / k0; ['R', 'L'].forEach(function (l) { var P_ = S['puno' + l]; if (P_.sk) P_.sk.position.copy(P_.m).multiplyScalar(.9).addScaledVector(P_.dor, -.0165 - r1); }); var c = Math.max(.62, Math.min(1, 1.17 - r1 * 12.5)); S.dedos(c * der, c * izq); };
      scene.traverse(function (o) { if (o.name !== 'eq_espada' || !o.parent || !/RightHand$/.test(o.parent.name)) return; var P_ = S.punoR, m = new T.Matrix4(); m.makeBasis(new T.Vector3().crossVectors(P_.w, P_.dor.clone().negate()), P_.w, P_.dor.clone().negate()); o.quaternion.setFromRotationMatrix(m); o.position.copy(P_.p).addScaledVector(P_.w, .275); });
      S.dedos = function (r, l) {
        [['Right', r, S.punoR], ['Left', l, S.punoL]].forEach(function (q) {
          var P_ = q[2], v = q[1], eje = new T.Vector3().crossVectors(P_.f, P_.dor.clone().negate()).normalize(), g_ = function (n, ang) { ix[q[0] + 'Hand' + n].o.quaternion.setFromAxisAngle(eje, ang); ix[q[0] + 'Hand' + n].o.updateMatrix(); };
          g_('Index1', v * 1.12); g_('Index2', v * 1.62); g_('Middle1', v * 1.18); g_('Middle2', v * 1.68);
          /* el pulgar cruza por debajo de la palma y cierra sobre los dedos */
          var t1 = ix[q[0] + 'HandThumb2'].o.position.clone().normalize(), ob = t1.clone().multiplyScalar(1 - v * .75).addScaledVector(P_.dor, -v * .95).addScaledVector(P_.f, v * .45).normalize(), q1 = new T.Quaternion().setFromUnitVectors(t1, ob); var h1 = ix[q[0] + 'HandThumb1'].o, h2 = ix[q[0] + 'HandThumb2'].o; h1.quaternion.copy(q1); h1.updateMatrix();
          var o2 = P_.w.clone().multiplyScalar(-.8).addScaledVector(P_.dor, -.35).addScaledVector(P_.f, .3).normalize().applyQuaternion(q1.clone().invert()); h2.quaternion.copy(new T.Quaternion()).slerp(new T.Quaternion().setFromUnitVectors(t1, o2), Math.min(1, v * .75)); h2.updateMatrix();
        }); return true;
      };
      function mundo(h, q) { h.W.copy(q).multiply(h.b); }
      function poner() { /* mundo → local, padre primero */ for (var i = 0; i < H.length; i++) { var h = H[i], P_ = h.p ? h.p.W : w0; if (h.e) { h.o.quaternion.copy(t.copy(P_).invert().multiply(h.W)); h.o.updateMatrix(); } else h.W.copy(P_).multiply(h.o.quaternion); } }
      function giro(q, v, o) { return o.copy(v).applyQuaternion(q); }
      /* de la dirección «de» a la «a» en el marco de g */
      function llevar(W, de, a_) { t.setFromUnitVectors(de.normalize(), a_.normalize()); W.premultiply(t); }
      S.paso = function () {
        var i, l, y; qb.copy(u.b.quaternion); qc.copy(qb).multiply(u.ch.quaternion); qh.copy(qc).multiply(u.hd.quaternion);
        /* columna: la cadera toma un tercio de la inclinación y el pecho llega igual que antes */
        t2.setFromEuler(S.pelvis); t.copy(I_).slerp(qb, .34 * S.apoyo).premultiply(t2); mundo(ix.Hips, t); mundo(ES.b, t.copy(I_).slerp(qb, .34 * S.apoyo).slerp(qc, .38)); mundo(ES.b1, t.copy(I_).slerp(qb, .34 * S.apoyo).slerp(qc, .74)); mundo(ES.ch, qc); mundo(ES.ne, t.copy(qc).slerp(qh, .45)); mundo(ES.hd, qh);
        for (i = 0; i < 2; i++) { l = BR[i]; qa.copy(qc).multiply(u['a' + l.u].quaternion); t.copy(qc).invert().multiply(qa).multiply(l.A); t2.copy(I_).slerp(t, CLAV); mundo(l.s, t.copy(qc).multiply(t2)); l.a.W.copy(qa).multiply(info['a' + l.u].base); qa.multiply(u['e' + l.u].quaternion); l.e.W.copy(qa).multiply(info['e' + l.u].base); qa.multiply(u['m' + l.u].quaternion); l.m.W.copy(qa).multiply(info['m' + l.u].base); }
        /* piernas: posición de cada tobillo con la pose pedida */
        pc.copy(cp0).multiplyScalar(k0).applyQuaternion(w0); y = pc.y + (S.apoyo ? 0 : u.b.position.y - .8); var min = 1e9; pc.x = modelo.position.x + S.cx; pc.z = modelo.position.z + S.cz + cp0.z * k0; pc.y = y + modeloY;
        for (i = 0; i < 2; i++) { l = PI_[i]; giro(ix.Hips.W, l.m.off, l.hip).add(pc); mundo(l.m, qa.copy(u['l' + l.j].quaternion)); l.m.W.copy(qa).multiply(info['l' + l.j].base); qa.multiply(u['k' + l.j].quaternion); l.c.W.copy(qa).multiply(info['k' + l.j].base); giro(l.m.W, l.c.off, l.k).add(l.hip); giro(l.c.W, l.f.off, a).add(l.k); l.x = a.x; l.y = a.y; l.z_ = a.z; var s = Math.sin(l.ang), co = Math.cos(l.ang); l.baja = l.y0 * co + (s > 0 ? l.bola * s : -l.talon * s); l.dz = l.y0 * s + (s > 0 ? l.bola : -l.talon) * (1 - co); /* gira sobre la punta o el talón, no sobre el tobillo */ if (S.apoyo) { if (l.pl > .5 || PI_[1 - i].pl <= .5) min = Math.min(min, l.y - l.baja - l.suelo); min = Math.min(min, l.k.y - .075 * k0 - l.suelo); } }
        y = S.apoyo ? -min : 0; if (!S.apoyo) S.ys = undefined; if (S.apoyo) { for (i = 0; i < 2; i++) { l = PI_[i]; l.hip.y += y; l.k.y += y; l.y += y; } if (S.alPisar) S.alPisar(PI_); var hu = 0; for (i = 0; i < 2; i++) { l = PI_[i]; if (l.pl > .5) { var rx = l.x + l.ox - l.hip.x, rz = l.z_ + l.oz - l.hip.z, lm = (l.L1 + l.L2) * .992; hu = Math.max(hu, l.hip.y - l.suelo - l.baja - Math.sqrt(Math.max(.01, lm * lm - rx * rx - rz * rz))); } } hu = Math.min(hu, .14 * k0); /* la cadera llega con inercia: los pies ya están atados al suelo */ if (S.ys !== undefined && S.suave < 1) hu = y - (S.ys + (y - hu - S.ys) * S.suave); S.ys = y - hu; if (hu !== 0) { y -= hu; for (i = 0; i < 2; i++) { l = PI_[i]; l.hip.y -= hu; l.k.y -= hu; l.y -= hu; } } }
        for (i = 0; i < 2; i++) { l = PI_[i];
          if (S.apoyo) {
            /* suelo más alto bajo ese pie, o pie retenido donde pisó */
            var ex = l.ox, ez = l.oz, fa = l.suelo + l.baja - l.y, ey = l.pl > .5 ? fa : Math.max(0, fa + l.oy); if (ex * ex + ez * ez + ey * ey > 4e-6) {
              a.set(l.x + ex, l.y + ey, l.z_ + ez).sub(l.hip); var D = Math.min(a.length(), (l.L1 + l.L2) * .996); D = Math.max(D, Math.abs(l.L1 - l.L2) + .02); a.normalize(); b.copy(l.k).sub(l.hip); c.copy(b).addScaledVector(a, -b.dot(a)); if (c.lengthSq() < 1e-6) { c.set(0, 0, 1).addScaledVector(a, -a.z); } c.normalize(); var x = (l.L1 * l.L1 - l.L2 * l.L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l.L1 * l.L1 - x * x)); n.copy(a).multiplyScalar(x).addScaledVector(c, h); /* rodilla nueva respecto de la cadera */
              llevar(l.m.W, b, d.copy(n)); giro(l.m.W, l.c.off, n); a.multiplyScalar(D).sub(n); giro(l.c.W, l.f.off, b); llevar(l.c.W, b, a);
            }
            t.setFromAxisAngle(Y_, l.yaw); t2.setFromAxisAngle(X_, l.ang); mundo(l.f, t.multiply(t2)); t2.setFromAxisAngle(X_, l.ang > 0 ? l.ang * .15 : l.ang); mundo(l.z, t.setFromAxisAngle(Y_, l.yaw).multiply(t2));
          } else { l.f.W.copy(l.c.W).multiply(l.f.r).multiply(t.setFromAxisAngle(X_, .35)); l.z.W.copy(l.f.W).multiply(l.z.r); }
        }
        for (i = 0; i < AX.length; i++) { l = AX[i]; if (!l.tw) { t.copy(l.de.p.W).invert().multiply(l.de.W); t.premultiply(t2.copy(l.de.r).invert()); l.h.W.copy(l.h.p.W).multiply(l.h.r).multiply(t2.copy(I_).slerp(t, .5)); } else { t.copy(l.de.p.W).invert().multiply(l.de.W); t.premultiply(t2.copy(l.de.r).invert()); var dd = t.x * l.tw.x + t.y * l.tw.y + t.z * l.tw.z; t.set(l.tw.x * dd, l.tw.y * dd, l.tw.z * dd, t.w); if (t.lengthSq() < 1e-8) t.copy(I_); else t.normalize(); l.h.W.copy(l.h.p.W).multiply(l.h.r).multiply(t2.copy(I_).slerp(t, .6)); } }
        if (FD) { /* faldones: los levanta la pierna que va adelante o atrás; faldon es el vaivén que agrega el juego */ var mn = 0, mx = 0; for (i = 0; i < 2; i++) { giro(PI_[i].m.W, PI_[i].c.off, a); t.copy(ix.Hips.W).invert(); a.applyQuaternion(t); var g_ = Math.atan2(-a.z, -a.y); mn = Math.min(mn, g_); mx = Math.max(mx, g_); } FD.W.copy(ix.Hips.W).multiply(t.setFromAxisAngle(X_, Math.max(-1.35, mn * .78 + Math.min(.03, S.faldon)))); FT.W.copy(ix.Hips.W).multiply(t.setFromAxisAngle(X_, Math.min(1.2, mx * .78 + Math.max(-.03, S.faldon)))); }
        if (BA) { /* la barba cuelga: no sigue del todo a la cabeza que se inclina */ giro(qh, d.set(0, 0, 1), a); BA.W.copy(ES.hd.W).multiply(t.setFromEuler(EB.set(Math.max(-.45, Math.min(.12, S.barba)), 0, S.barbaZ))); }
        poner(); if (S.apoyo) { a.set(S.cx, 0, S.cz); } else a.set(0, 0, 0); cad.position.copy(cp0); cad.position.x += a.x / k0; cad.position.z += a.z / k0; if (!S.apoyo) cad.position.y += (u.b.position.y - .8) / k0; cad.updateMatrix(); modelo.position.y = modeloY + y; S.alto = y; modelo.updateMatrix(); g.updateMatrixWorld(true);
      }; var EB = new T.Euler(); return S;
    }
    /* mano sobre un mango: C centro (mundo), eje hacia donde va el pulgar, polo del codo; la muñeca queda como la deja el antebrazo */
    function empunar(l, C, eje, polo) {
      var E = info['e' + l], H_ = info['m' + l]; if (!E || !H_) return; alcanzar(l, C, polo); var f = wp(H_.b).sub(wp(E.b)); f.addScaledVector(eje, -f.dot(eje)); if (f.lengthSq() < 1e-6) return; f.normalize(); alcanzar(l, C, polo, manoHacia(l, f, l === 'R' ? new T.Vector3().crossVectors(eje, f) : new T.Vector3().crossVectors(f, eje)));
    }
    /* cuelga una copia de cada pieza de equipo en su ancla eq_<pieza>; piezas: escena GLB con nodos por nombre; extra: {pieza: Object3D} */
    function equipar(piezas, extra) {
      var puestas = [], anclas = []; scene.traverse(function (o) { if (/^eq_/.test(o.name)) anclas.push(o); });
      anclas.forEach(function (a) { var n = a.name.slice(3).replace(/_\d+$/, ''), o = extra && extra[n]; if (!o && piezas) { o = piezas.getObjectByName(n.replace(/_mano$/, '')); if (o) { o = o.clone(); o.position.set(0, 0, 0); } } if (o) { o.name = n; a.add(o); puestas.push(n); } });
      return puestas;
    }
    var ad = {
      equipar: equipar, fino: F, empunar: empunar, copiar: copiar, alcanzar: alcanzar, manoHacia: manoHacia, manos: manos, aplanarPies: function () { if (F) return; modelo.position.y = modeloY; g.updateMatrixWorld(true); pies.forEach(aplanar); var m = Math.min.apply(null, pies.map(function (p) { return enG(p.b).y - p.y0; })); if (isFinite(m)) { modelo.position.y = modeloY - m; g.updateMatrixWorld(true); } },
      g: g, u: u, modelo: modelo, escena: scene, sockets: skt, bones: M, escala: k, altura: altura, reporte: report, update: update,
      mapa: (function () { var o = {}; Object.keys(info).forEach(function (n) { o[n] = info[n].b.name; }); return o; })(),
      pose: function (o, kk, st) { var U = G.KD && G.KD.U; if (U && U.applyPose) U.applyPose(g, u, o || {}, kk === undefined ? 1 : kk, st || { }); update(); },
      adjuntar: function (obj, socket) { var s = skt[socket]; if (!s) return false; s.add(obj); return true; },
      dispose: function () { scene.traverse(function (o) { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); var ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach(function (m) { Object.keys(m).forEach(function (kx) { var v = m[kx]; if (v && v.isTexture) v.dispose(); }); if (m.dispose) m.dispose(); }); }); }
    };
    g.userData.adaptador = ad; g.userData.update = update; update();
    return ad;
  }
  G.PRAGA_MODELOS = { VERSION: VERSION, adaptar: adaptar, clasificar: clasificar };
})(typeof window !== 'undefined' ? window : globalThis);
