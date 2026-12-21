/* =========================================================================
   ifd/src/nagant_glb.js — Iron Front (demo) · revólver Nagant M1895 desde GLB.

   Modelo: «Low-Poly Nagant M1895» de TastyTony (Sketchfab), CC BY 4.0.
   Original intacto en assets_graphics/weapons/nagant_m1895_lowpoly.glb; el build
   (ifd/tools/build_ifd.py) lo incrusta en base64 en window.NAG_GLB_B64 porque el
   HTML se abre como archivo en Android y ahí no se puede pedir un .glb suelto.

   Qué hace:
     · Lee el GLB con THREE.GLTFLoader (ya incluido en la base v52).
     · El modelo viene con esqueleto pero sin animaciones: se «hornea» la pose de
       reposo y se separa en piezas por el hueso dominante de cada vértice:
       cuerpo, tambor (con sus 7 cartuchos), martillo, portezuela de carga y gatillo.
       Una malla por pieza con colores por vértice (1 llamada de dibujo por pieza).
     · Primera persona: reemplaza la geometría de los revólveres procedurales
       (revGun32) y CONSERVA su animación existente (revMech32): retroceso con
       resorte, tambor que avanza 60° por disparo, martillo, recarga con giro del
       tambor y vainas. Se añade la portezuela de carga, que se abre al recargar.
     · En los niveles 13+ (modo Battlefield / Conquista) el revólver usaba el
       modelo de pistola automática: aquí pasa al rig de revólver, con una sola arma.
     · Tercera persona: reemplaza los revólveres de las manos del jugador (mkRev).
     · Si el GLB falta o falla, todo queda exactamente como estaba (NAG.err dice por qué).
   ========================================================================= */
(function () {
  'use strict';
  if (window.NAG) return;
  var NAG = window.NAG = { ready: false, err: null, parts: null, piv: null, fp: [], tp: 0, single: true, stats: {} };

  function b64ToAB(s) {
    var bin = atob(s), n = bin.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }
  function lin2s(c) { return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }
  function partOf(name) {
    if (/^(cylinder|b\d)/.test(name)) return 'cy';
    if (/^hammer/.test(name)) return 'hm';
    if (/^loadinggate/.test(name)) return 'lg';
    if (/^trigger/.test(name)) return 'tr';
    return 'body';
  }
  function comp(a, i, k) { return k === 0 ? a.getX(i) : k === 1 ? a.getY(i) : k === 2 ? a.getZ(i) : a.getW(i); }

  /* pose de reposo horneada, separada por piezas (coordenadas del GLB: cañón hacia +X, arriba +Y) */
  function bake(scene) {
    scene.updateMatrixWorld(true);
    var acc = {}, v = new THREE.Vector3(), tris = 0;
    scene.traverse(function (o) {
      if (!o.isMesh) return;
      var geo = o.geometry, pos = geo.attributes.position, idx = geo.index;
      var si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
      var mat = Array.isArray(o.material) ? o.material[0] : o.material;
      var c = mat && mat.color ? mat.color : new THREE.Color(0.05, 0.05, 0.05);
      var col = [lin2s(c.r), lin2s(c.g), lin2s(c.b)];
      if (o.isSkinnedMesh) o.skeleton.update();
      var bp = new Float32Array(pos.count * 3), part = new Array(pos.count);
      for (var i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        var pn = 'body';
        if (o.isSkinnedMesh && si && sw) {
          o.boneTransform(i, v);
          var b = 0, bw = -1;
          for (var k = 0; k < 4; k++) { var w = comp(sw, i, k); if (w > bw) { bw = w; b = comp(si, i, k); } }
          var bone = o.skeleton.bones[b];
          pn = partOf(bone ? bone.name : '');
        }
        v.applyMatrix4(o.matrixWorld);
        bp[i * 3] = v.x; bp[i * 3 + 1] = v.y; bp[i * 3 + 2] = v.z; part[i] = pn;
      }
      var n = idx ? idx.count : pos.count;
      for (var t = 0; t + 2 < n; t += 3) {
        var a = idx ? idx.getX(t) : t, b2 = idx ? idx.getX(t + 1) : t + 1, c2 = idx ? idx.getX(t + 2) : t + 2;
        var p2 = part[b2] === part[c2] ? part[b2] : part[a];
        var A = acc[p2] || (acc[p2] = { p: [], c: [] });
        for (var q = 0; q < 3; q++) {
          var vi = q === 0 ? a : q === 1 ? b2 : c2;
          A.p.push(bp[vi * 3], bp[vi * 3 + 1], bp[vi * 3 + 2]); A.c.push(col[0], col[1], col[2]);
        }
        tris++;
      }
    });
    var out = {};
    for (var key in acc) {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(acc[key].p, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(acc[key].c, 3));
      g.computeVertexNormals(); g.computeBoundingBox();
      out[key] = g;
    }
    NAG.stats.tris = tris;
    return out;
  }
  function bonePos(scene, re) {
    var p = null;
    scene.traverse(function (o) { if (!p && o.isBone && re.test(o.name)) { p = new THREE.Vector3(); o.getWorldPosition(p); } });
    return p;
  }

  var MAT = null;
  function mat() {
    return MAT || (MAT = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 24, specular: 0x262626, flatShading: true }));
  }
  function mesh(key) { var g = NAG.parts[key]; if (!g) return null; var m = new THREE.Mesh(g, mat()); m.name = 'nagant_' + key; return m; }

  /* ---------------------------------------------------------------- primera persona */
  /* marco de revGun32: cañón hacia -Z, arriba +Y; el centro del tambor va donde estaba el tambor procedural */
  var FP_LEN = 0.28;
  function fpPlace(m, s, t, off) {
    m.scale.setScalar(s); m.rotation.set(0, Math.PI / 2, 0);   /* X(GLB) -> -Z, Z(GLB) -> +X */
    m.position.set(t.x - off.x, t.y - off.y, t.z - off.z);
  }
  function rotYp(p) { return new THREE.Vector3(p.z, p.y, -p.x); }   /* Ry(+90°) */
  function applyFP(r) {
    if (!r || r.nag || !r.g || !r.cy || !r.hm) return;
    var g = r.g, kids = g.children.slice(), ic = kids.indexOf(r.cy);
    for (var i = 0; i < ic; i++) kids[i].visible = false;                /* cuerpo procedural */
    r.cy.children.forEach(function (c) { c.visible = false; });
    r.hm.children.forEach(function (c) { c.visible = false; });
    var bb = NAG.parts.body.boundingBox, L = bb.max.x - bb.min.x, s = FP_LEN / L;
    var cyPos = r.cy.position.clone();
    var cRot = rotYp(NAG.piv.cy).multiplyScalar(s), t = cyPos.clone().sub(cRot);
    var Z = new THREE.Vector3();
    var body = mesh('body'); fpPlace(body, s, t, Z); g.add(body);
    var tr = mesh('tr'); if (tr) { fpPlace(tr, s, t, Z); g.add(tr); }
    var cy = mesh('cy'); fpPlace(cy, s, t, cyPos); r.cy.add(cy);
    var hp = rotYp(NAG.piv.hm).multiplyScalar(s).add(t);
    r.hm.position.copy(hp);
    var hi = new THREE.Group(); hi.rotation.x = 0.5; r.hm.add(hi);   /* reposo de revMech32 (-0,5) = pose del modelo */
    var hm = mesh('hm'); fpPlace(hm, s, t, hp); hi.add(hm);
    if (NAG.parts.lg) {
      var lp = rotYp(NAG.piv.lg).multiplyScalar(s).add(t);
      var lgG = new THREE.Group(); lgG.position.copy(lp); g.add(lgG);
      var lg = mesh('lg'); fpPlace(lg, s, t, lp); lgG.add(lg);
      r.lg = lgG;
    }
    r.nag = true; NAG.stats.fp = (NAG.stats.fp || 0) + 1;
  }

  /* ---------------------------------------------------------------- tercera persona (mkRev: cañón hacia -Y, arriba +Z) */
  var TP_LEN = 0.85;
  function applyTP() {
    if (typeof pW === 'undefined' || !pW) return;
    ['rev', 'rev2'].forEach(function (k) {
      var w = pW[k]; if (!w || w.userData.nag) return;
      w.children.forEach(function (c) { c.visible = false; });
      var bb = NAG.parts.body.boundingBox, s = TP_LEN / (bb.max.x - bb.min.x);
      var M = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0));
      var g = new THREE.Group();
      g.matrixAutoUpdate = false;
      var c = NAG.piv.cy.clone().applyMatrix4(M).multiplyScalar(s);
      var target = new THREE.Vector3(0, -0.1, 0.12);
      var Mt = new THREE.Matrix4().makeTranslation(target.x - c.x, target.y - c.y, target.z - c.z)
        .multiply(new THREE.Matrix4().makeScale(s, s, s)).multiply(M);
      g.matrix.copy(Mt);
      ['body', 'cy', 'hm', 'lg', 'tr'].forEach(function (p) { var m = mesh(p); if (m) g.add(m); });
      w.add(g); w.userData.nag = true; NAG.tp++;
    });
  }

  /* ---------------------------------------------------------------- enganches con el sistema de primera persona v32 */
  function hook() {
    if (typeof revGun32 === 'function' && !revGun32._nag) {
      var _g = revGun32;
      revGun32 = function () { var r = _g.apply(this, arguments); NAG.fp.push(r); if (NAG.ready) try { applyFP(r); } catch (e) { NAG.err = 'fp: ' + e.message; } return r; };
      revGun32._nag = 1;
    }
    /* niveles 13+: el revólver usa el rig de revólver (una sola arma) en vez de la pistola automática */
    /* la pistola de Volskaya es la Nambu Type 14 (vGAI/src/nambu_vgai.js): en el 17 y en Battlefield de Volskaya el revólver no la tapa */
    var nambuSuya = function () { try { return !!(window.NAMBU_VGAI && NAMBU_VGAI.activo && NAMBU_VGAI.activo()); } catch (e) { return false; } };
    if (typeof vmKey32 === 'function' && !vmKey32._nag) {
      var _k = vmKey32;
      vmKey32 = function () {
        var k = _k.apply(this, arguments);
        if (NAG.ready && level > 12 && k === 'P' && P.cur === 'revolver' && VM32.R && VM32.R.rv && !nambuSuya()) { if (!VM32.R.rv.bolt) VM32.R.rv.bolt = new THREE.Object3D(); return 'rv'; }
        return k;
      };
      vmKey32._nag = 1;
    }
    if (typeof shot32 === 'function' && !shot32._nag) {
      var _s = shot32;
      shot32 = function (c) {
        if (NAG.ready && level > 12 && c === 'revolver' && VM32.R && VM32.R.rv && !nambuSuya()) {
          var lv = level, alt = P.alt;
          try { level = 12; P.alt = true; return _s.apply(this, arguments); }   /* P.alt = true -> dispara el arma derecha (gs[0]) */
          finally { level = lv; P.alt = alt; }
        }
        return _s.apply(this, arguments);
      };
      shot32._nag = 1;
    }
    if (typeof revMech32 === 'function' && !revMech32._nag) {
      var _m = revMech32;
      revMech32 = function (R, rl, dt, aimK) {
        if (!R.bolt) R.bolt = new THREE.Object3D();   /* el pipeline de nivel 13+ (vmUpd13) toca w.bolt al final de la recarga */
        var r = _m.apply(this, arguments);
        try {
          var single = level > 12, sw = rl >= 0 ? win32(rl, 0.12, 0.2, 0.75, 0.85) : 0;
          for (var i = 0; i < R.gs.length; i++) {
            var G_ = R.gs[i];
            if (!G_.nag) continue;
            G_.cy.position.x = 0;                                   /* el Nagant no bascula el tambor: abre la portezuela */
            if (G_.lg) G_.lg.rotation.x = (i ? -1 : 1) * 1.25 * sw;
          }
          if (R.gs[1]) R.gs[1].g.visible = !single;
          if (single && R.gs[0]) R.gs[0].g.position.x = 0.07 * (1 - aimK);
        } catch (e) { }
        return r;
      };
      revMech32._nag = 1;
    }
  }

  function build() {
    if (NAG.ready || NAG.loading) return;
    if (!window.NAG_GLB_B64) { NAG.err = 'sin GLB incrustado'; return; }
    if (typeof THREE === 'undefined' || !THREE.GLTFLoader) { NAG.err = 'sin THREE.GLTFLoader'; return; }
    NAG.loading = true;
    var t0 = performance.now();
    try {
      new THREE.GLTFLoader().parse(b64ToAB(window.NAG_GLB_B64), '', function (gltf) {
        try {
          var sc = gltf.scene;
          NAG.parts = bake(sc);
          var bb = NAG.parts.cy.boundingBox, cy = new THREE.Vector3(); bb.getCenter(cy);
          NAG.piv = {
            cy: cy,
            hm: bonePos(sc, /^hammer_0/) || new THREE.Vector3(-190, 62, 0),
            lg: bonePos(sc, /^loadinggate_0/) || new THREE.Vector3(-136, 73, 38)
          };
          NAG.stats.ms = Math.round(performance.now() - t0);
          NAG.ready = true; NAG.loading = false;
          NAG.fp.forEach(function (r) { try { applyFP(r); } catch (e) { NAG.err = 'fp: ' + e.message; } });
          try { applyTP(); } catch (e2) { NAG.err = 'tp: ' + e2.message; }
          window.NAG_GLB_B64 = null;   /* libera la cadena (~800 KB) */
        } catch (e) { NAG.err = 'horneado: ' + e.message; NAG.loading = false; }
      }, function (e) { NAG.err = 'GLTFLoader: ' + (e && e.message || e); NAG.loading = false; });
    } catch (e) { NAG.err = 'parse: ' + e.message; NAG.loading = false; }
  }

  hook();
  build();
  NAG.applyFP = applyFP; NAG.applyTP = applyTP;
  NAG.selfTest = function () {
    var R = typeof VM32 !== 'undefined' && VM32.R && VM32.R.rv;
    return {
      ready: NAG.ready, err: NAG.err, tris: NAG.stats.tris, parts: NAG.parts ? Object.keys(NAG.parts) : [],
      fpRigs: R ? R.gs.filter(function (g) { return g.nag; }).length : 0, tp: NAG.tp, ms: NAG.stats.ms
    };
  };
})();
