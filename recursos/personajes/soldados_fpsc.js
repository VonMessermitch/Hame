/* ============================================================================
   SOLDADOS FPSC · piel con esqueleto para los 32 personajes de «Character models from FPS Creator Classic»
   (Blush Bunny Girl, CC-BY-4.0; ver docs/CREDITOS_MODELOS.md). GLB: assets/models/soldiers/soldados_fpsc.glb
   generado con tools/personajes/convertir_fpsc.mjs (centrado, pies en 0, mirando a +z, texturas 512 JPEG).

   No trae huesos propios: se piela EN TIEMPO DE CARGA sobre las articulaciones de mkSoldier
   (b ch hd aR eR mR aL eL mL l1 k1 l2 k2). Así cualquier animador del motor (animE, npcAnim11, LOCO50,
   wallPose, poses de dotación, MRAE) mueve el modelo sin tocarlo.
     1. Marcas por malla (cadera, rodilla, hombro, mano, cuello) medidas sobre la geometría.
     2. Pesos por distancia a cápsulas de hueso (4 influencias), una vez por modelo (caché).
     3. Reproporción: piernas a la cadera del motor (y = .8, que fijan los animadores), torso y brazos
        escalados; las articulaciones del tronco (hd, aR, eR, mR, l1, k1) se mueven a las marcas.
     4. Pose de enlace = pose A del modelo (brazos abiertos); al soltarla los brazos cuelgan.

   API  window.FPSC
     FPSC.cargar()                       -> Promise; FPSC.listo / FPSC.fallo
     FPSC.modelos                        -> nombres ('Soldier1'..'Soldier18', 'Tommy1'..5, 'Thug1'..5, 'Skeleton1'..5)
     FPSC.vestir(sold, modelo, o)        -> SkinnedMesh colgado del soldado (null si no cargó). o:
          casco: true  quita gorra/casco del modelo y deja (o pone) el casco del motor (cascos GW)
          faccion: 'eisenmark' | ...      con casco: pone CASCOS_GW de esa paleta si el soldado no tiene
          tinte: 0xRRGGBB, tk: 0..1      tiñe el uniforme (multiplica; la piel se respeta poco a poco)
          proc: true                      deja también la malla procedural (depuración)
     FPSC.crear(modelo, o)               -> mkSoldier(o) + vestir
     FPSC.familias                        -> {oficial, guardia, tropa, asalto, casco, tommy, matón, esqueleto}
   ============================================================================ */
(function (g) {
  'use strict';
  var T = g.THREE; if (!T || g.FPSC) return;
  var URL = 'assets/models/soldiers/soldados_fpsc.glb';
  var F = g.FPSC = { listo: false, fallo: null, modelos: [], n: 0, geo: {}, mat: {}, marcas: {} };
  F.familias = {
    oficial: ['Soldier1', 'Soldier2', 'Soldier3'], guardia: ['Soldier4', 'Soldier5', 'Soldier6', 'Soldier7', 'Soldier8'],
    tropa: ['Soldier9', 'Soldier10', 'Soldier11', 'Soldier12', 'Soldier13'], casco: ['Soldier14', 'Soldier15', 'Soldier16', 'Soldier17', 'Soldier18'],
    tommy: ['Tommy1', 'Tommy2', 'Tommy3', 'Tommy4', 'Tommy5'], 'matón': ['Thug1', 'Thug2', 'Thug3', 'Thug4', 'Thug5'],
    esqueleto: ['Skeleton1', 'Skeleton2', 'Skeleton3', 'Skeleton4', 'Skeleton5']
  };
  var src = {}, prom = null;
  F.cargar = function () {
    if (prom) return prom;
    prom = new Promise(function (ok) {
      try {
        if (!T.GLTFLoader) throw new Error('sin GLTFLoader');
        new T.GLTFLoader().load(URL, function (gl) {
          gl.scene.traverse(function (o) { if (o.isMesh) { src[o.name] = o; F.modelos.push(o.name); } });
          F.listo = true; ok(true);
        }, null, function (e) { F.fallo = (e && e.message) || 'carga'; ok(false); });
      } catch (e) { F.fallo = e.message; ok(false); }
    });
    return prom;
  };

  /* ---------------- marcas y pesos (una vez por modelo) ---------------- */
  var HIPY = .8, CHY = .95;                       // cadera y pecho del esqueleto del motor (coordenadas del Group)
  var B = ['b', 'ch', 'hd', 'aR', 'eR', 'mR', 'aL', 'eL', 'mL', 'l1', 'k1', 'l2', 'k2'];
  function marcas(geo) {
    var P = geo.attributes.position, n = P.count, H = 0, i, x, y;
    for (i = 0; i < n; i++) H = Math.max(H, P.getY(i));
    var hip = .5 * H, knee = .25 * H, neck = .86 * H, sh = .8 * H;
    var M = { H: H, hip: hip, knee: knee, neck: neck };
    for (var s = -1; s <= 1; s += 2) {               // s = -1 derecha (x<0), +1 izquierda
      var hand = null, wmax = 0, lx = 0, ln = 0, ax = 0, an = 0;
      for (i = 0; i < n; i++) {
        x = P.getX(i) * s; y = P.getY(i);
        if (x <= 0) continue;
        if (y > .4 * H && y < .66 * H && (!hand || x > hand[0])) hand = [x, y, P.getZ(i)];
        if (y > .78 * H && y < .82 * H) wmax = Math.max(wmax, x);
        if (y > .2 * H && y < .3 * H) { lx += x; ln++; }
        if (y < .05 * H) { ax += x; an++; }
      }
      var shx = wmax * .8, hx = ln ? lx / ln : .12 * H / 2, ankx = an ? ax / an : hx;
      hand = hand || [shx + .15, .55 * H, 0];
      var hnd = [hand[0] - .03, hand[1] + .04];      // palma, un poco hacia dentro del extremo
      var k = s < 0 ? 'R' : 'L';
      M['sh' + k] = [shx * s, sh]; M['el' + k] = [(shx + (hnd[0] - shx) * .47) * s, sh + (hnd[1] - sh) * .47];
      M['ha' + k] = [hnd[0] * s, hnd[1]]; M['hp' + k] = [hx * s, hip]; M['kn' + k] = [(hx + (ankx - hx) * .5) * s, knee]; M['an' + k] = [ankx * s, 0];
    }
    return M;
  }
  function dseg(px, py, pz, a, b2) {               // distancia punto–segmento (en el plano xy; z aparte)
    var vx = b2[0] - a[0], vy = b2[1] - a[1], wx = px - a[0], wy = py - a[1], L = vx * vx + vy * vy, t = L ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / L)) : 0;
    var dx = wx - vx * t, dy = wy - vy * t; return Math.sqrt(dx * dx + dy * dy + pz * pz * .5);
  }
  function preparar(nom) {
    if (F.geo[nom]) return F.geo[nom];
    var m0 = src[nom]; if (!m0) return null;
    var geo = m0.geometry.clone(), P = geo.attributes.position, n = P.count, M = marcas(geo), H = M.H;
    var mid = [0, (M.hip + M.neck) / 2], top = [0, H + .02], hipC = [0, M.hip], nk = [0, M.neck];
    var punta = function (e, h) { var dx = h[0] - e[0], dy = h[1] - e[1], L = Math.hypot(dx, dy) || 1; return [h[0] + dx / L * .2, h[1] + dy / L * .2]; };
    var segs = [ // [a, b, radio, lado(-1 der, 1 izq, 0 centro), pierna]
      [hipC, [0, M.hip + .12 * H], .2, 0, 0], [[0, M.hip + .1 * H], nk, .21, 0, 0], [nk, top, .1, 0, 0],
      [M.shR, M.elR, .05, -1, 0], [M.elR, M.haR, .045, -1, 0], [M.haR, punta(M.elR, M.haR), .04, -1, 0],
      [M.shL, M.elL, .05, 1, 0], [M.elL, M.haL, .045, 1, 0], [M.haL, punta(M.elL, M.haL), .04, 1, 0],
      [M.hpR, M.knR, .08, -1, 1], [M.knR, M.anR, .065, -1, 1], [M.hpL, M.knL, .08, 1, 1], [M.knL, M.anL, .065, 1, 1]];
    var si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), legW = new Float32Array(n), d = new Float32Array(13);
    for (var i = 0; i < n; i++) {
      var x = P.getX(i), y = P.getY(i), z = P.getZ(i), sd = x < -.015 ? -1 : x > .015 ? 1 : 0;
      for (var j = 0; j < 13; j++) {
        var S = segs[j], e = Math.max(0, dseg(x, y, z, S[0], S[1]) - S[2]);
        if (S[3] && sd && S[3] !== sd) e += 1;                      // lado contrario: fuera
        if (S[4] && y > M.hip + .04 * H) e += 1;                     // pierna por encima de la cadera: fuera
        if (S[4] && y > M.knee && Math.abs(x) > Math.abs(S[0][0]) + .13) e += 1;   // fuera del muslo (manos colgando): fuera
        if (!S[4] && j > 2 && y < M.hip - .1 * H && Math.abs(x) < Math.abs(M.shR[0]) * .9) e += .3; // brazos no toman muslos
        d[j] = 1 / Math.pow(e + .02, 3);
      }
      var best = 0; for (j = 1; j < 13; j++) if (d[j] > d[best]) best = j;
      if (best >= 3 && best <= 8) { d[0] = d[9] = d[10] = d[11] = d[12] = 0; }          // mano/brazo: nada de piernas ni pelvis
      else if (best >= 9) { for (j = 3; j <= 8; j++) d[j] = 0; }                        // pierna: nada de brazos
      var idx = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].sort(function (a, b2) { return d[b2] - d[a]; }).slice(0, 4), tot = 0;
      for (j = 0; j < 4; j++) tot += d[idx[j]];
      var lw = 0;
      for (j = 0; j < 4; j++) { si[i * 4 + j] = idx[j]; sw[i * 4 + j] = d[idx[j]] / tot; if (idx[j] >= 9) lw += d[idx[j]] / tot; }
      legW[i] = lw;
    }
    /* reproporción al esqueleto del motor: piernas -> cadera .8; tronco y brazos con ku; ancho kx */
    var kl = HIPY / M.hip, ku = (1.62 - HIPY) / (M.neck - M.hip), kx = 1.08;
    var up = function (p) { return [p[0] * kx, HIPY + (p[1] - M.hip) * ku]; }, lo = function (p) { return [p[0] * kx, p[1] * kl]; };
    for (i = 0; i < n; i++) {
      var yy = P.getY(i), w = legW[i];
      P.setXYZ(i, P.getX(i) * kx, w * yy * kl + (1 - w) * (HIPY + (yy - M.hip) * ku), P.getZ(i) * kx);
    }
    var piel = new Float32Array(n);                                    // cabeza y manos: piel (no se tiñe)
    for (i = 0; i < n; i++) { var pw = 0; for (j = 0; j < 4; j++) { var bj = si[i * 4 + j]; if (bj === 2 || bj === 5 || bj === 8) pw += sw[i * 4 + j]; } piel[i] = Math.min(1, pw * 1.4); }
    geo.setAttribute('aPiel', new T.Float32BufferAttribute(piel, 1));
    P.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
    /* triángulos de gorra/casco (para casco del motor): todos los vértices sobre la frente */
    var ix = geo.index, cap = [], resto = [], fr = M.neck + (H - M.neck) * .56;
    for (i = 0; i < ix.count; i += 3) {
      var a = ix.getX(i), b2 = ix.getX(i + 1), c = ix.getX(i + 2);
      var alto = m0.geometry.attributes.position.getY(a) > fr && m0.geometry.attributes.position.getY(b2) > fr && m0.geometry.attributes.position.getY(c) > fr;
      (alto ? cap : resto).push(a, b2, c);
    }
    var J = { neck: up(nk), top: up(top)[1] };
    /* cráneo: banda entre pómulos y ojos (debajo de cualquier gorra) -> ancho, centro y fondo de la cabeza */
    var P0 = m0.geometry.attributes.position, cabO = H - M.neck, y0 = M.neck + cabO * .18, y1 = M.neck + cabO * .4, xa = 0, za = 9, zb = -9;
    for (i = 0; i < P0.count; i++) { var hy = P0.getY(i); if (hy < y0 || hy > y1) continue; xa = Math.max(xa, Math.abs(P0.getX(i))); za = Math.min(za, P0.getZ(i)); zb = Math.max(zb, P0.getZ(i)); }
    J.cab = cabO * ku; J.headW = xa * 2 * kx; J.headD = (zb - za) * kx; J.headZ = (za + zb) / 2 * kx;
    ['R', 'L'].forEach(function (k) { J['sh' + k] = up(M['sh' + k]); J['el' + k] = up(M['el' + k]); J['ha' + k] = up(M['ha' + k]); J['hp' + k] = lo(M['hp' + k]); J['kn' + k] = lo(M['kn' + k]); J['an' + k] = lo(M['an' + k]); });
    geo.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.7);          // pose libre: brazos arriba, cuerpo en el suelo
    var R = F.geo[nom] = { geo: geo, J: J, sinGorra: resto, esq: /Skeleton/.test(nom) };
    compartir('g' + nom, geo);
    F.marcas[nom] = J; return R;
  }
  /* repintado por facción en el shader: la tela (no la piel) se lleva al color pedido conservando la
     luminancia de la textura, así pliegues, botones y correas siguen leyéndose. Sin canvas ni copias de imagen. */
  var TINT_FS = [
    '#include <map_fragment>',
    '{ vec3 c0 = diffuseColor.rgb; float l = dot(c0, vec3(.3, .59, .11));',
    '  float piel = max(vPiel * smoothstep(.05, .14, c0.r - c0.b), step(c0.b + .12, c0.r) * step(c0.b, c0.g) * step(c0.g, c0.r) * step(.4, c0.r));',
    '  vec3 tela = uTint * clamp(.35 + l * 2.6, 0., 2.2);',
    '  diffuseColor.rgb = mix(c0, tela, uTk * (1. - piel)); }'].join('\n');
  /* geometrías y materiales compartidos: se registran en las cachés del motor para que disp16 no los libere */
  function compartir(k, x) {
    try { if (x.isBufferGeometry && typeof WGC === 'object') WGC['_fpsc_' + k] = x; else if (x.isMaterial && typeof mC === 'object') mC['_fpsc_' + k] = x; } catch (e) { }
    return x;
  }
  function material(nom, o) {
    var tk = o.tk == null ? .6 : o.tk, k = nom + '|' + (o.tinte == null ? '-' : o.tinte.toString(16) + tk);
    if (F.mat[k]) return F.mat[k];
    var map = src[nom].material.map || null;
    if (map && map.encoding !== T.LinearEncoding) { map.encoding = T.LinearEncoding; map.needsUpdate = true; }   // el motor dibuja en lineal (sin outputEncoding)
    var m = new T.MeshLambertMaterial({ map: map, skinning: true, color: 0xffffff });
    if (o.tinte != null) {
      var col = new T.Color(o.tinte);
      m.onBeforeCompile = function (sh) {
        sh.uniforms.uTint = { value: col }; sh.uniforms.uTk = { value: tk };
        sh.vertexShader = 'attribute float aPiel;\nvarying float vPiel;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPiel = aPiel;');
        sh.fragmentShader = 'uniform vec3 uTint;\nuniform float uTk;\nvarying float vPiel;\n' + sh.fragmentShader.replace('#include <map_fragment>', TINT_FS);
      };
      m.customProgramCacheKey = function () { return 'fpscTint'; };
    }
    return (F.mat[k] = compartir('m' + k, m));
  }
  var _v = new T.Vector3();
  F.vestir = function (sold, nom, o) {
    o = o || {}; var u = sold && sold.userData; if (!F.listo || !u || !u.ch || !src[nom]) return null;
    return enlazar(sold, preparar(nom), material(nom, o), o, nom);
  };
  /* enlace genérico: cualquier malla preparada {geo (skinIndex/skinWeight en el orden B), J (marcas), sinGorra?}
     se piela sobre un mkSoldier. Lo usa también el soldado procedural (recursos/personajes/soldado_proc.js). */
  F.B = B;
  F.enlazar = function (sold, R, mat, o, nom) { var u = sold && sold.userData; if (!u || !u.ch || !R) return null; return enlazar(sold, R, mat, o || {}, nom || 'proc'); };
  /* raíz real del soldado: el grupo que contiene la cadera. Algunos niveles (dotaciones de piezas, MG08, figuras
     armadas sobre mkSoldier y vueltas a montar) pasan las partes a otro grupo y dejan el original vacío en el
     origen; enlazar contra ese grupo vacío dejaba las articulaciones en coordenadas del mundo (cabeza y manos a
     cientos de km) y la malla pielada estirada hasta el horizonte. */
  function raizDe(sold) {
    var u = sold.userData, b = u && u.b; if (!b || !b.parent) return sold;
    for (var q = b.parent; q; q = q.parent) if (q === sold) return sold;   // la cadera está dentro: todo normal
    return b.parent;
  }
  F.raizDe = raizDe;
  function enlazar(sold0, R, mat, o, nom) {
    var sold = raizDe(sold0), u = sold0.userData, J = R.J, i;
    if (sold !== sold0) {                                                   // las marcas también en la raíz real
      var ru = sold.userData; if (ru && ru !== u) { if (ru.fpsc) return ru.fpscMesh || null; F.raices = (F.raices || 0) + 1; }
    }
    /* 1. articulaciones a las marcas del modelo, en coordenadas del soldado (sirve con o sin los
          pivotes intermedios que agrega MRAE). Cadera (b, l1/l2 en y) no se mueve: la fijan los animadores. */
    if (u.fpscMesh && u.fpscMesh.parent) u.fpscMesh.parent.remove(u.fpscMesh);       // vestir dos veces: reemplaza
    /* articulaciones y todos los pivotes intermedios (MRAE) a cero mientras se enlaza; después se restauran */
    var piv = [];
    B.forEach(function (k) { for (var q = u[k]; q && q !== sold; q = q.parent) if (piv.indexOf(q) < 0) piv.push(q); });
    var keep = piv.map(function (q) { return q.rotation.clone(); }), bpos = u.b.position.clone(), lp = [u.l1.position.clone(), u.l2.position.clone()];
    piv.forEach(function (q) { q.rotation.set(0, 0, 0); });
    u.b.position.x = u.b.position.z = 0; u.l1.position.z = u.l2.position.z = 0;
    u.b.position.y = HIPY; u.l1.position.y = u.l2.position.y = HIPY;
    var inv = new T.Matrix4(), rel = new T.Matrix4();
    var poner = function (j, x, y) {
      if (!j) return; sold.updateMatrixWorld(true); inv.copy(sold.matrixWorld).invert();
      rel.multiplyMatrices(inv, j.parent.matrixWorld).invert(); _v.set(x, y, 0).applyMatrix4(rel); j.position.copy(_v);
    };
    poner(u.hd, 0, J.neck[1]);
    ['R', 'L'].forEach(function (k) {
      var sh = J['sh' + k], el = J['el' + k], ha = J['ha' + k], hp = J['hp' + k], kn = J['kn' + k];
      var lA = Math.hypot(el[0] - sh[0], el[1] - sh[1]), lB = Math.hypot(ha[0] - el[0], ha[1] - el[1]);
      poner(u['a' + k], sh[0], sh[1]); poner(u['e' + k], sh[0], sh[1] - lA); poner(u['m' + k], sh[0], sh[1] - lA - lB);   // brazo colgando
      var l = u[k === 'R' ? 'l1' : 'l2'], q = u[k === 'R' ? 'k1' : 'k2'];
      if (l) { l.position.x = hp[0]; }
      if (q) poner(q, hp[0], HIPY - Math.hypot(kn[0] - hp[0], kn[1] - hp[1]));
    });
    /* 2. fuera la malla procedural: se conservan objetos en las manos, cascos GW y la sombra */
    var cascos = [], mano = [], eq = [];
    for (var kq in u) { var vq = u[kq]; if (vq && vq.isObject3D && B.indexOf(kq) < 0 && vq !== sold) eq.push(vq); }
    var nombrado = function (c) { for (var q = c; q && q !== sold; q = q.parent) if (eq.indexOf(q) >= 0) return true; return false; };
    if (u.mR) mano.push(u.mR); if (u.mL) mano.push(u.mL);
    if (!o.proc) {
      var quitar = [];
      sold.traverse(function (c) {
        if (!c.isMesh || c.isSkinnedMesh) return;
        if (c.parent === sold && Math.abs(c.rotation.x + 1.5708) < .01) return;   // sombra
        if (c.userData.cgw || c.name === 'casco_gw' || c.name === 'cascoGW') { cascos.push(c); return; }
        for (var p2 = c.parent; p2; p2 = p2.parent) if (mano.indexOf(p2) >= 0 || p2 === u.sabre) return;
        if (c === u.sabre) return;
        if (nombrado(c)) return;                                                 // equipo con nombre (vainaCab, sabre...): se queda
        quitar.push(c);
      });
      var SS = null; try { if (typeof sharedSets === 'function') SS = sharedSets(); } catch (e) { }
      quitar.forEach(function (c) {                                      // se liberan las piezas propias (las compartidas no)
        c.parent.remove(c);
        if (!SS) return;
        if (c.geometry && !SS.g.has(c.geometry)) c.geometry.dispose();   // si otra figura la usara, three la vuelve a subir: no se rompe
      });
    }
    /* 3. pose de enlace (pose A del modelo) */
    ['R', 'L'].forEach(function (k) {
      var sh = J['sh' + k], ha = J['ha' + k], hp = J['hp' + k], an = J['an' + k];
      u['a' + k].rotation.z = Math.atan2(ha[0] - sh[0], -(ha[1] - sh[1]));
      u[k === 'R' ? 'l1' : 'l2'].rotation.z = Math.atan2(an[0] - hp[0], -(an[1] - hp[1]));
    });
    var geo = R.geo;
    if (o.casco && R.sinGorra) { geo = R.geoC || (R.geoC = (function () { var q = R.geo.clone(); q.setIndex(R.sinGorra); q.boundingSphere = R.geo.boundingSphere.clone(); return compartir('c' + nom, q); })()); }
    var sk = new T.SkinnedMesh(geo, mat); sk.name = 'fpsc_' + nom; sk.castShadow = true;   // esfera de culling ampliada en preparar(): cubre cualquier pose
    sold.add(sk); sold.updateMatrixWorld(true);
    var bones = B.map(function (k) { return u[k]; });
    sk.bind(new T.Skeleton(bones), sk.matrixWorld);
    /* 4. se suelta la pose */
    piv.forEach(function (q, n2) { q.rotation.copy(keep[n2]); });
    u.b.position.copy(bpos); u.l1.position.y = lp[0].y; u.l1.position.z = lp[0].z; u.l2.position.y = lp[1].y; u.l2.position.z = lp[1].z;
    /* casco del motor sobre la cabeza del modelo */
    if (o.casco) {
      if (!cascos.length && o.faccion && g.CASCOS_GW && g.CASCOS_GW.listo) { var c = g.CASCOS_GW.poner(u.hd, o.faccion, { semilla: o.semilla || 1 }); if (c) cascos.push(c); }
      cascos.forEach(function (c) { ajustarCasco(c, J); });
    } else cascos.forEach(function (c) { c.parent && c.parent.remove(c); });
    u.fpsc = nom; u.fpscMesh = sk; u.mg16 = 1; F.n++;
    if (sold !== sold0 && sold.userData && sold.userData !== u) { var ru2 = sold.userData; for (var kk in u) if (ru2[kk] === undefined || /^(fpsc|fpscMesh|mg16|fp17|sp|ps)/.test(kk)) ru2[kk] = u[kk]; }
    return sk;
  }
  /* casco a la medida de cada cabeza: ancho/fondo del cráneo medidos en preparar(); canto a la altura de la
     ceja (el Stahlhelm baja sobre las orejas, el Brodie queda alto y plano, el Adrian a media frente) */
  var CASCO_FIT = { Stahlhelm: { w: 1.42, canto: .43, dz: -.012 }, Brodie: { w: 1.68, canto: .56, dz: 0 }, Adrian: { w: 1.5, canto: .5, dz: -.008 } };
  function ajustarCasco(c, J) {
    var tp = (c.userData.cascoGW && c.userData.cascoGW.tipo) || 'Adrian', f = CASCO_FIT[tp] || CASCO_FIT.Adrian;
    if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
    var bb = c.geometry.boundingBox, W = Math.max(1e-3, bb.max.x - bb.min.x), D = Math.max(1e-3, bb.max.z - bb.min.z);
    var sx = J.headW * f.w / W, sz = Math.max(J.headD * f.w / D, sx * .92);   // un poco más largo que ancho si la cabeza lo pide
    var sc = Math.min(Math.max(sx, sz * .95), sz);                            // escala casi uniforme (no se deforma el casco)
    c.scale.set(sc, sc, sc);
    var cx = (bb.min.x + bb.max.x) / 2 * sc, cz = (bb.min.z + bb.max.z) / 2 * sc;
    c.position.set(-cx, J.cab * f.canto - bb.min.y * sc, J.headZ - cz + f.dz);
    c.userData.fpscFit = { tp: tp, sc: +sc.toFixed(3) };
  }
  F.ajustarCasco = ajustarCasco;
  F.crear = function (nom, o) { if (typeof g.mkSoldier !== 'function') return null; var s = g.mkSoldier(o || {}); F.vestir(s, nom, o); return s; };
  F.cargar();
})(typeof window !== 'undefined' ? window : globalThis);
