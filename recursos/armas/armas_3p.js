/* ============================================================================
   ARMAS 3P · armas de los NPC (tercera persona) con los mismos GLB de primera persona, en versión liviana
   (assets/models/weapons/3p/*_3p.glb, generados con tools/armas/convertir_armas_3p.mjs: mallas unidas,
   simplificadas, sólo color base a 256 px). Créditos de los modelos: docs/CREDITOS_MODELOS.md.

   Engancha mkGun(kind) y mkSabre() del motor sin cambiar su contrato: siguen devolviendo un Mesh/Group
   colgable de la mano (mR). Convención de la mano: boca hacia -y, miras hacia +z, agarre en el origen.
     rifle -> Veyrn V98      carb -> V98 recortado (escala .88)      mg -> VMG19      c96 -> Eisenmark C10/22
     sable -> sable de caballería
   También mkRifle() y wp8(mosin|svt|bar|mg|stv|smg), que devuelven grupos: ver grupo().
   Si el GLB no llegó todavía, sale el arma procedural y se reemplaza en el lugar (misma malla) al cargar.
   Las geometrías y materiales se registran en las cachés compartidas del motor (WGC / mC) para que
   disp16 no las libere al retirar un cadáver.

   API window.ARMAS3P = { listo, fallo, n, cargar(), crear(kind) -> Mesh|null, desactivar() }
   ============================================================================ */
(function (g) {
  'use strict';
  var T = g.THREE; if (!T || g.ARMAS3P) return;
  var BASE = 'assets/models/weapons/3p/';
  var DEF = {
    rifle: { f: 'veyrn_v98', k: 1.5 }, carb: { f: 'veyrn_v98', k: 1.3 }, mg: { f: 'veyrn_vmg19', k: 1.35 },
    c96: { f: 'eisenmark_c10_22', k: 1.45 },
    /* tanda 12: pistola de Volskaya, la Nambu Type 14 (tools/armas/convertir_t12.py, mismo formato que la C96) */
    n14: { f: 'type14_nambu', k: 1.45 }, sable: { f: 'sable_caballeria', k: 1.2, sable: true },
    /* grupos de v8/v25 (mkRifle, wp8): escala para que la boca caiga donde estaba la procedural (y = -1,91) y
       el fogonazo propio de esos grupos siga en su lugar */
    G_rifle: { f: 'veyrn_v98', k: 1.84 }, G_bar: { f: 'veyrn_vmg19', k: 1.9 }, G_stv: { f: 'veyrn_sturm_v22k', k: 2.0 }
  };
  var WP8 = { mosin: 'G_rifle', svt: 'G_rifle', rifle: 'G_rifle', bar: 'G_bar', mg: 'G_bar', stv: 'G_stv', smg: 'G_stv' };
  var A = g.ARMAS3P = { listo: false, fallo: null, n: 0, geo: {}, on: true };
  var pend = [];            // armas procedurales creadas antes de la carga: se cambian en el lugar
  var _m = new T.Matrix4(), _b = new T.Matrix4();

  function unir(scene, d) {
    /* una sola BufferGeometry con grupos por material (un Mesh por arma, como el procedural) */
    var partes = [], mats = [];
    scene.updateMatrixWorld(true);
    scene.traverse(function (o) { if (o.isMesh && !(d.sable && /vaina|correas/i.test(o.name))) partes.push(o); });   // el sable va desenvainado
    var nv = 0, ni = 0;
    partes.forEach(function (o) { nv += o.geometry.attributes.position.count; ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; });
    var pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni), G = new T.BufferGeometry();
    /* fuente: -Z adelante, +Y arriba  ->  mano: -Y adelante, +Z arriba (rotación pura, sin espejar) */
    _b.makeBasis(new T.Vector3(-1, 0, 0), new T.Vector3(0, 0, 1), new T.Vector3(0, 1, 0)).scale(new T.Vector3(d.k, d.k, d.k));
    if (d.sable) _b.identity().scale(new T.Vector3(d.k, d.k, d.k));
    var vo = 0, io = 0, nm = new T.Matrix3(), v = new T.Vector3();
    partes.forEach(function (o) {
      var ge = o.geometry, P = ge.attributes.position, N = ge.attributes.normal, U = ge.attributes.uv;
      _m.multiplyMatrices(_b, o.matrixWorld); nm.getNormalMatrix(_m);
      for (var i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(_m); pos.set([v.x, v.y, v.z], (vo + i) * 3);
        if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (vo + i) * 3); }
        if (U) { uv[(vo + i) * 2] = U.getX(i); uv[(vo + i) * 2 + 1] = U.getY(i); }
      }
      var st = io;
      if (ge.index) for (i = 0; i < ge.index.count; i++) idx[io++] = ge.index.getX(i) + vo; else for (i = 0; i < P.count; i++) idx[io++] = vo + i;
      var sm = o.material, map = sm.map || null;
      if (map) { map.encoding = T.LinearEncoding; map.needsUpdate = true; }          // el motor dibuja en lineal
      var mt = new T.MeshLambertMaterial({ map: map, color: sm.color ? sm.color.clone() : 0xffffff });
      G.addGroup(st, io - st, mats.length); mats.push(mt); vo += P.count;
    });
    G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); G.setAttribute('uv', new T.BufferAttribute(uv, 2));
    G.setIndex(new T.BufferAttribute(idx, 1));
    if (d.sable) {                         // sable: hoja hacia -y con la empuñadura en el origen (como mkSabre)
      G.computeBoundingBox(); var bb = G.boundingBox, sz = bb.getSize(new T.Vector3()), ax = sz.x > sz.y ? (sz.x > sz.z ? 'x' : 'z') : (sz.y > sz.z ? 'y' : 'z');
      if (ax === 'x') G.rotateZ(Math.PI / 2); else if (ax === 'z') G.rotateX(Math.PI / 2);
      G.computeBoundingBox(); bb = G.boundingBox; G.translate(-(bb.min.x + bb.max.x) / 2, -bb.max.y + .2 * d.k, -(bb.min.z + bb.max.z) / 2);
    }
    G.computeBoundingSphere();
    return { G: G, M: mats, refs: (scene.userData && scene.userData.refs) || {} };
  }
  /* sable de oficial (ANIMSOLD): «sable» y «vaina» por separado, en las coordenadas del GLB (metros, origen en el centro
     del puño, hoja hacia +y): con el mismo transform, el sable queda envainado. «correas» (tiros de cuero y presillas de la fuente) cuelgan la vaina
     del cinturón: comparten transform con la vaina y se tiñen aparte. */
  function partesSable(scene) {
    scene.updateMatrixWorld(true); var R = {};
    ['sable', 'vaina', 'correas'].forEach(function (nm) {
      var o = scene.getObjectByName(nm); if (!o) return; var m = null; o.traverse(function (c) { if (!m && c.isMesh) m = c; }); if (!m) return;
      var G = m.geometry.clone(); G.applyMatrix4(m.matrixWorld); G.computeBoundingBox(); G.computeBoundingSphere();
      var sm = m.material, map = sm.map || null; if (map) { map.encoding = T.LinearEncoding; map.needsUpdate = true; }
      R[nm] = { G: G, M: new T.MeshLambertMaterial({ map: map, color: sm.color ? sm.color.clone() : 0xffffff }) };
      try { if (typeof WGC === 'object') WGC['_3p_of_' + nm] = G; if (typeof mC === 'object') mC['_3p_of_' + nm] = R[nm].M; } catch (e) { }
    });
    return R.sable && R.vaina ? R : null;
  }
  function registrar(k, R) {
    try { if (typeof WGC === 'object') WGC['_3p_' + k] = R.G; } catch (e) { }
    try { if (typeof mC === 'object') R.M.forEach(function (m, i) { mC['_3p_' + k + i] = m; }); } catch (e) { }
  }
  var prom = null;
  A.cargar = function () {
    if (prom) return prom;
    if (!T.GLTFLoader) { A.fallo = 'sin GLTFLoader'; return (prom = Promise.resolve(false)); }
    var files = {}; Object.keys(DEF).forEach(function (k) { files[DEF[k].f] = 1; });
    var L = new T.GLTFLoader(), raw = {};
    prom = Promise.all(Object.keys(files).map(function (f) {
      return new Promise(function (ok) { L.load(BASE + f + '_3p.glb', function (gl) { raw[f] = gl.scene; ok(); }, null, function (e) { A.fallo = f + ': ' + ((e && e.message) || 'carga'); ok(); }); });
    })).then(function () {
      Object.keys(DEF).forEach(function (k) { var s = raw[DEF[k].f]; if (!s) return; try { A.geo[k] = unir(s, DEF[k]); registrar(k, A.geo[k]); } catch (e) { A.fallo = k + ': ' + e.message; } });
      if (raw.sable_caballeria) try { A.sablePartes = partesSable(raw.sable_caballeria); } catch (e) { A.fallo = 'sable partes: ' + e.message; }
      A.listo = Object.keys(A.geo).length > 0;
      pend.forEach(function (p) { if (p.g) grupo(p.g, p.k); else cambiar(p.m, p.k); }); pend.length = 0;
      return A.listo;
    });
    return prom;
  };
  function cambiar(mesh, k) {
    var R = A.geo[k]; if (!R || !mesh || !A.on) return false;
    mesh.geometry = R.G; mesh.material = R.M; mesh.userData.arma3p = k; realista(mesh, k, null); A.n++;
    var grp = mesh.userData.grp3p; if (grp) grp.traverse(function (c) { if (c.isMesh && c !== mesh) c.visible = false; });
    return true;
  }
  /* grupo procedural (mkRifle / wp8): se ocultan sus piezas opacas y se cuelga el GLB; lo transparente
     (fogonazo, humo) y lo que ya estaba oculto quedan como estaban */
  function grupo(grp, k) {
    var R = A.geo[k]; if (!R || !grp || !A.on || grp.userData.arma3p === k) return false;
    /* wp8() se arma sobre mkRifle(), que ya recibió el V98: se cambia por el arma que corresponde (V22K, VMG19) */
    if (grp.userData.arma3p) { for (var i = grp.children.length - 1; i >= 0; i--) if (grp.children[i].name === 'arma3p') grp.remove(grp.children[i]); A.n--; }
    grp.traverse(function (c) { if (c.isMesh && c.visible && !(c.material && (c.material.transparent || c.material.blending > 1))) { c.visible = false; c.userData.oc3p = 1; } });
    var m = new T.Mesh(R.G, R.M); m.name = 'arma3p'; m.castShadow = true; grp.add(m); grp.userData.arma3p = k; realista(m, k, grp); A.n++; return true;
  }
  /* en manos de un soldado FPSC (proporciones realistas) el arma se lleva a tamaño real; el grupo entero
     se escala, así fogonazo y boca siguen juntos. Se resuelve en el primer cuadro en que el arma se dibuja. */
  /* largos reales (medidos en el juego con Box3, tanda 6): V98 1,25 m · carabina 1,09 m · VMG19 (tipo BAR) 1,21 m ·
     V22K 0,90 m · C96 0,29 m · sable ~1,0 m. FPSC: la figura mide 2,00 u = 1,78 m (1,1236 u/m). */
  var REAL = { rifle: .7166, carb: .721, mg: .8295, c96: .721, n14: .721, sable: .92, G_rifle: .584, G_bar: .589, G_stv: .5306 };
  /* soldado procedural v2 (mide 1,92 en el mundo = 1,78 m -> 1,0787 unidades por metro); procsold lo vuelve a fijar cada cuadro */
  var REALSP = { rifle: .688, carb: .692, mg: .7963, c96: .692, n14: .692, sable: .88, G_rifle: .5607, G_bar: .5658, G_stv: .5094 };
  var LARGO = { rifle: 1.25, carb: 1.09, mg: 1.21, c96: .29, n14: .229, sable: 1.0, G_rifle: 1.25, G_bar: 1.21, G_stv: .9 }, _ws = new T.Vector3(), _wr = new T.Vector3();
  function realista(mesh, k, holder) {
    var t0 = (g.performance || Date).now();   // desde que se creó el arma
    mesh.onBeforeRender = function () {
      if (mesh.userData.rl3p) return; var h = holder || mesh, s = null;
      for (var q = h.parent, i = 0; q && i < 24; q = q.parent, i++) if (q.userData && q.userData.fpsc) { s = q; break; }
      if (!h.parent) return;                                  // todavía suelta: se vuelve a mirar
      /* sin FPSC arriba todavía (la figura se viste después): se sigue mirando 3 s; antes se daba por resuelta y el
         arma de un soldado vestido más tarde quedaba a escala 1 (medido en Battlefield: G_rifle 2,23 m en manos FPSC) */
      if (!s && (g.performance || Date).now() - t0 < 3000) return;
      mesh.userData.rl3p = 1;
      if (!s && LARGO[k] && !h.userData.rlOk) {
        /* soldado viejo (mkSoldier sin vestir: 2,04 u = 1,78 m): el arma se lleva a su largo real respecto de la figura */
        var r = null; for (q = h.parent, i = 0; q && i < 24; q = q.parent, i++) if (q.userData && q.userData.mR && q.userData.l1 && !q.userData.spEsc) { r = q; break; }
        if (r) {
          var G = mesh.geometry; if (!G.boundingBox) G.computeBoundingBox(); mesh.getWorldScale(_ws); r.getWorldScale(_wr);
          var cur = (G.boundingBox.max.y - G.boundingBox.min.y) * _ws.y, want = LARGO[k] * 1.146 * _wr.y;
          if (cur > 1e-4 && Math.abs(want / cur - 1) > .04) { h.scale.multiplyScalar(want / cur); A.viejos = (A.viejos || 0) + 1; }
          h.userData.rlOk = 1;
        }
        return;
      }
      if (s && REAL[k] && !h.userData.rlOk) { h.scale.multiplyScalar(s.userData.spEsc ? (REALSP[k] || REAL[k]) / 1.2 : REAL[k]); h.userData.rlOk = 1; }   // el soldado procedural v2 ya viene ×1,2
    };
  }
  A.REAL = REAL; A.REALSP = REALSP; A.LARGO = LARGO;

  /* ---- tanda 9: armas por bando en tercera persona. Volskaya lleva la Sten Mk5 (subfusil) y la Nambu Type 99 (ametralladora
     ligera), de los GLB completos de assets/models/gai (los mismos de la primera persona de vGAI); Veyrn sigue con la V22K y la
     VMG19. Se cargan cuando alguien las pide (A.extra) y se llevan a las unidades de la clave de referencia (G_stv / mg), con la
     empuñadura en el origen y el largo real (Sten 0,76 m, Type 99 1,18 m): REALSP/REAL son los de la referencia.
     Puntos en coordenadas del GLB (x derecha, y arriba, -z boca), medidos en vistas ortográficas. ---- */
  var EXTRA = {
    sten: { u: 'assets/models/gai/sten_mk5.glb', ref: 'G_stv', largo: .76, grip: [0, -.104, .207],
      pts: { butt: [0, -.09, .514], fore: [0, -.12, -.15], mira: .03, boca: [0, 0, -.297], magO: [-.2, -.03, -.06], magD: [-1, 0, 0], carga: [.03, 0, .08],
        magBox: [-.091, -.029, -.035, 'x+'] } },
    t99: { u: 'assets/models/gai/nambu_type_99_machine_gun.glb', ref: 'mg', largo: 1.18, grip: [0, -.55, 1.44],
      pts: { butt: [0, -.27, 2.94], fore: [0, -.05, -.6], mira: .4, boca: [0, .13, -3.41], magO: [0, .95, .37], magD: [0, 1, 0], carga: [.2, -.1, .7],
        bip: [0, .09, -1.91], pierna: 1.93, culata: [0, -.45, 2.5], magBox: [.2, .65, .55, 'z+'] } },
    /* tanda 11: fusil antitanque AT-18 (modelo «Low-Poly T-Gewehr», tools/armas/convertir_t11.py): metros, empuñadura en el
       origen, largo real 1,69 m. Tiro a tiro: sin cargador (magO es la recámara, por donde entra el cartucho); bípode del juego. */
    at18: { u: 'assets/models/weapons/3p/t_gewehr_3p.glb', ref: 'mg', largo: 1.69, grip: [0, 0, 0], srgb: 1,
      pts: { butt: [0, .062, .3], fore: [0, .06, -.5], mira: .15, boca: [0, .035, -1.385], magO: [.03, .12, -.09], magD: [1, 0, 0], carga: [.075, .146, -.083],
        bip: [0, .03, -.86], pierna: .45, culata: [0, .0, .2] } }
  };
  A.EXTRA = EXTRA;
  var extraP = {};
  /* punto del GLB -> coordenadas de la malla (mano: -y boca, +z miras, x a la izquierda del tirador) */
  function aMano(d, p) { var k = d.kk, gr = d.grip; return [-(p[0] - gr[0]) * k, (p[2] - gr[2]) * k, (p[1] - gr[1]) * k]; }
  A.extra = function (k) {
    var d = EXTRA[k]; if (!d) return Promise.resolve(false); if (A.geo[k]) return Promise.resolve(true); if (extraP[k]) return extraP[k];
    if (!T.GLTFLoader) return Promise.resolve(false);
    extraP[k] = A.cargar().then(function () {
      return new Promise(function (ok) {
        new T.GLTFLoader().load(d.u, function (gl) {
          try {
            var R0 = A.geo[d.ref]; if (!R0) { A.fallo = k + ': sin referencia'; ok(false); return; }
            if (!R0.G.boundingBox) R0.G.computeBoundingBox(); var rb = R0.G.boundingBox, uRef = (rb.max.y - rb.min.y) / LARGO[d.ref];
            var sc = gl.scene; sc.updateMatrixWorld(true); var bb = new T.Box3().setFromObject(sc), sz = bb.getSize(new T.Vector3());
            d.kk = d.largo * uRef / sz.z;
            var R = unir(sc, { k: d.kk });
            if (d.srgb) R.M.forEach(function (m) { if (m.color && !m.map) m.color.convertLinearToSRGB(); });   // colores lisos (sin textura): el motor dibuja en lineal
            R.G.translate(d.grip[0] * d.kk, -d.grip[2] * d.kk, -d.grip[1] * d.kk);   // empuñadura al origen
            R.G.computeBoundingBox(); R.G.computeBoundingSphere();
            A.geo[k] = R; registrar(k, R); REAL[k] = REAL[d.ref]; REALSP[k] = REALSP[d.ref]; LARGO[k] = d.largo;
            ok(true);
          } catch (e) { A.fallo = k + ': ' + e.message; ok(false); }
        }, null, function (e) { A.fallo = k + ': ' + ((e && e.message) || 'carga'); ok(false); });
      });
    });
    return extraP[k];
  };
  /* puntos del modelo para ANIMSOLD (coordenadas de la malla, empuñadura en el origen) */
  A.perfil = function (k) {
    var d = EXTRA[k]; if (!d || !d.kk) return null; if (d.L) return d.L; var p = d.pts, kk = d.kk, M = function (q) { return aMano(d, q); };
    var b = M(p.boca), mz = (p.mira - d.grip[1]) * kk, mo = M(p.magO), mb = p.magBox;
    var L = { grip: [0, 0, 0], butt: M(p.butt), fore: M(p.fore), boca: b[1], mira: mz, mag: { o: mo, d: [-p.magD[0], p.magD[2], p.magD[1]], w: .12 }, carga: M(p.carga) };
    if (p.bip) { L.bip = M(p.bip); L.pierna = p.pierna * kk; }
    if (p.culata) L.pts = [[[0, .15, -.115], M(p.culata), .1]];
    /* caja del cargador (para partir la malla): eje y de la mano y el límite en x (de costado) o en z (arriba) */
    if (mb) { var y0 = (mb[0] - d.grip[2]) * kk, y1 = (mb[1] - d.grip[2]) * kk; L.magBox = [min(y0, y1), max(y0, y1), mb[3] === 'x+' ? -mb[2] * kk : (mb[2] - d.grip[1]) * kk, mb[3]]; }
    return (d.L = L);
  };
  var min = Math.min, max = Math.max;
  /* arma estirada a lo largo (AT-18 = VMG19 ×1,3 en y): el estiramiento pasa a la geometría (caché por geometría y factor) y la
     escala del arma queda pareja; lo que cuelga del grupo (fogonazo, boca) se corre igual */
  var ESTIR = {};
  A.estirar = function (gun, ky) {
    if (!gun || !(ky > 1.01)) return false; var mesh = gun.isMesh ? gun : null;
    if (!mesh) gun.traverse(function (c) { if (!mesh && c.isMesh && c.name === 'arma3p') mesh = c; });
    if (!mesh || !mesh.geometry || mesh.userData.kyGeo) return false;
    var G0 = mesh.geometry, key = G0.uuid + ':' + ky.toFixed(3), G = ESTIR[key];
    if (!G) { G = G0.clone(); G.scale(1, ky, 1); G.computeBoundingBox(); G.computeBoundingSphere(); ESTIR[key] = G; try { if (typeof WGC === 'object') WGC['_3p_est_' + key] = G; } catch (e) { } }
    mesh.geometry = G; mesh.userData.kyGeo = ky;
    if (mesh !== gun) gun.children.forEach(function (c) { if (c !== mesh) c.position.y *= ky; });
    return true;
  };
  /* escala (como REALSP) para un arma ajena a armas_3p de largo lenMalla (unidades de su malla) y largo real en metros
     (la carabina Ma. 1909 de los zapadores: 1,796 -> 1,086 m), tomada del V98 */
  A.escala = function (lenMalla, largo) {
    var R = A.geo.rifle; if (!R || !(lenMalla > 0)) return null; if (!R.G.boundingBox) R.G.computeBoundingBox();
    return REALSP.rifle * (largo / LARGO.rifle) * ((R.G.boundingBox.max.y - R.G.boundingBox.min.y) / lenMalla);
  };
  /* tanda 11: primera persona del AT-18 (VM32.R.AT de vGAI, que se arma con primitivas): cuando existe, se le cuelga el modelo
     T-Gewehr (assets/models/weapons/t_gewehr.glb, metros, -Z boca, empuñadura en el origen) en la empuñadura de esas primitivas
     (0, -0,07, 0,08) y se esconden las cajas; el resto (posición en pantalla, retroceso, cerrojo) sigue siendo el de vGAI.
     ARMAS3P.atFP = false lo deja como estaba. */
  A.atFP = true;
  (function () {
    var hecho = 0, pide = 0, n = 0;
    function mirar() {
      if (hecho || !A.atFP || n++ > 3600) return;
      var V = typeof VM32 !== 'undefined' ? VM32 : g.VM32, R = V && V.R && V.R.AT;   // VM32 es const global (no está en window)
      if (R && R.piv && !pide && T.GLTFLoader) {
        pide = 1;
        new T.GLTFLoader().load('assets/models/weapons/t_gewehr.glb', function (gl) {
          try {
            var sc = gl.scene, grp = new T.Group(); grp.name = 'at18_glb';
            /* tanda 12: el alza del modelo (bloques de z -0,36…-0,02, 3-4 cm sobre el cajón) queda a unos 35 cm del ojo y tapaba el
               centro de la pantalla. A.atAlza (0..1) aplasta ese tramo; queda en 1 (sin cambio): medido, el bloque grande que se ve no está en ese tramo y aplastarlo no lo cambió */
            sc.updateMatrixWorld(true);
            sc.traverse(function (o) {
              if (!o.isMesh) return; var c = o.material && o.material.color ? o.material.color.clone() : new T.Color(0x444444); if (!(o.material && o.material.map)) c.convertLinearToSRGB();
              var G = o.geometry.clone(); G.applyMatrix4(o.matrixWorld); var pa = G.attributes.position, ka = A.atAlza == null ? 1 : A.atAlza, y0 = .132, na = 0;
              G.computeBoundingBox(); var cer = G.boundingBox.max.x > .05;   // en la malla del cerrojo, la manija (a la derecha) queda como viene
              for (var i = 0; i < pa.count; i++) { var y = pa.getY(i), z = pa.getZ(i); if (cer && pa.getX(i) > .03) continue; if (y > y0 && z > -.36 && z < -.02) { pa.setY(i, y0 + (y - y0) * ka); na++; } }
              if (na) { pa.needsUpdate = true; G.computeBoundingSphere(); }
              grp.add(new T.Mesh(G, new T.MeshLambertMaterial({ color: c })));
            });
            /* más adelante y un poco más abajo que las primitivas: el cajón quedaba pegado al ojo */
            grp.position.set(0, -.075 + (A.atDy || 0), .08 + (A.atDz == null ? -.06 : A.atDz));
            /* las primitivas de vGAI y el grupo del KbUr-L de v50 (el «bloque gris» que quedaba a la vista); m50 evita que v50 lo rearme encima */
            R.m50 = 1; R.piv.children.forEach(function (c) { if (!/^(at18_glb|mano_at_)/.test(c.name)) c.visible = false; });
            R.piv.add(grp); R.glb = grp; hecho = 1; A.atFPok = 1;
          } catch (e) { A.fallo = 'at18 fp: ' + e.message; }
        }, null, function (e) { A.fallo = 'at18 fp: ' + ((e && e.message) || 'carga'); });
      }
      if (!hecho) setTimeout(mirar, 1000);
    }
    setTimeout(mirar, 1500);
  })();
  A.crear = function (k) { var R = A.geo[k]; if (!R) return null; var m = new T.Mesh(R.G, R.M); m.userData.arma3p = k; m.castShadow = true; A.n++; return m; };
  A.desactivar = function () { A.on = false; };

  /* ---- enganche en el motor ---- */
  if (typeof g.mkGun === 'function') {
    var g0 = g.mkGun;
    g.mkGun = function (kind) {
      var m = g0.apply(this, arguments), k = kind || 'rifle';
      if (!A.on || !DEF[k] || !m || !m.isMesh) return m;
      if (A.geo[k]) cambiar(m, k); else if (!A.listo && pend.length < 400) pend.push({ m: m, k: k });
      return m;
    };
  }
  function envGrupo(nombre, kdeArg) {
    if (typeof g[nombre] !== 'function') return;
    var f0 = g[nombre];
    var w = function () {
      var r = f0.apply(this, arguments), k = kdeArg(arguments);
      if (!A.on || !k || !r || !r.isObject3D || r.isMesh) return r;
      if (A.geo[k]) grupo(r, k); else if (!A.listo && pend.length < 400) pend.push({ g: r, k: k });
      return r;
    };
    for (var q in f0) if (Object.prototype.hasOwnProperty.call(f0, q)) w[q] = f0[q];   // banderas tipo wp8.ma
    g[nombre] = w;
  }
  envGrupo('mkRifle', function () { return 'G_rifle'; });
  envGrupo('wp8', function (a) { return WP8[a[0]] || null; });
  if (typeof g.mkSabre === 'function') {
    var s0 = g.mkSabre;
    g.mkSabre = function () {
      var r = s0.apply(this, arguments);
      if (!A.on) return r;
      var hoja = r && (r.isMesh ? r : null);
      if (!hoja && r && r.children) r.traverse(function (c) { if (!hoja && c.isMesh) hoja = c; });
      if (!hoja) return r;
      hoja.userData.grp3p = r !== hoja ? r : null;
      if (A.geo.sable) cambiar(hoja, 'sable'); else if (!A.listo && pend.length < 400) pend.push({ m: hoja, k: 'sable' });
      return r;
    };
  }
  A.cargar();
})(typeof window !== 'undefined' ? window : globalThis);
