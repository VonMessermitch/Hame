/* ============================================================================
   Aethrion · Operación Koruna IV «El Reino bajo la Corona»
   kd_escuadra.js · LA ESCUADRA (Keller, Kryger, Vetr) + utilidades compartidas KD.U
   Un único autómata de estados por soldado (s.estado), IA escalonada (decisión a 5 Hz por soldado,
   movimiento/animación por fotograma), 1 sola luz real compartida y emisivos para las lámparas.
   Orden de carga: kd_escuadra.js primero, kd_criaturas.js después (KD.U se usa al spawnear, así que
   cualquier orden funciona mientras ambos estén cargados antes del primer spawn).
   ========================================================================== */
(function () {
  'use strict';
  window.KD = window.KD || {};
  var KD = window.KD, T3 = window.THREE, R = Math.random;
  var SQ = KD.SQ = KD.SQ || {};

  /* ------------------------------------------------------------------ utilidades compartidas */
  var U = KD.U = KD.U || {};
  U.T = T3;
  U.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  U.lerp = function (a, b, k) { return a + (b - a) * k; };
  U.angd = function (a, b) { var d = (b - a) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; return d; };
  U.shade = function (c, k) { var r = ((c >> 16) & 255) * k, g = ((c >> 8) & 255) * k, b = (c & 255) * k; return (Math.min(255, r) << 16) | (Math.min(255, g) << 8) | Math.min(255, b); };
  /* mundo, con respaldos si A todavía no lo trae */
  U.gY = function (x, z, y) { try { if (KD.W && KD.W.groundY) return KD.W.groundY(x, z, y) || 0; } catch (e) { } return 0; };
  U.walk = function (x, z, r, y) { try { if (KD.W && KD.W.walk) return !!KD.W.walk(x, z, r, y === undefined ? U._y : y); } catch (e) { } return true; };
  U.los = function (ax, ay, az, bx, by, bz) {
    try {
      if (KD.W && KD.W.los) return !!KD.W.los(ax, ay, az, bx, by, bz);
      if (typeof losClear === 'function') return !!losClear(ax, ay, az, bx, by, bz);
    } catch (e) { } return true;
  };
  U.pl = function () { try { if (typeof P !== 'undefined' && P.g) return P.g.position; } catch (e) { } return { x: 0, y: 0, z: 0 }; };
  U.yaw = function () { try { return typeof yaw !== 'undefined' ? yaw : 0; } catch (e) { return 0; } };
  U.diff = function () { try { return ({ easy: 0, normal: 1, hard: 2 })[difficulty]; } catch (e) { } return 1; };
  /* escala por dificultad: [fácil, normal, difícil] */
  U.dk = function (a) { var d = U.diff(); return a[d === undefined ? 1 : d]; };
  U.snd = function (f, d, t, v) { try { if (typeof snd === 'function') snd(f, d, t, v); } catch (e) { } };
  U.burst = function (x, y, z, c, n, l, s) { try { if (typeof burst === 'function') burst(x, y, z, c, n, l, s); } catch (e) { } };

  /* geometría fusionada por colores de vértice: una malla por segmento rígido, un material compartido */
  var _m4 = new T3.Matrix4(), _q = new T3.Quaternion(), _e = new T3.Euler(), _p = new T3.Vector3(), _s1 = new T3.Vector3(1, 1, 1), _c = new T3.Color(), _n3 = new T3.Matrix3(), _v = new T3.Vector3(), _n = new T3.Vector3();
  U.PB = function () { return { p: [], n: [], c: [], i: [] }; };
  function addGeo(q, g, col, x, y, z, rx, ry, rz) {
    _e.set(rx || 0, ry || 0, rz || 0, 'XYZ'); _q.setFromEuler(_e); _p.set(x || 0, y || 0, z || 0); _m4.compose(_p, _q, _s1); _n3.getNormalMatrix(_m4);
    var pa = g.attributes.position, na = g.attributes.normal, ia = g.index, base = q.p.length / 3, i;
    _c.setHex(col);
    for (i = 0; i < pa.count; i++) {
      _v.fromBufferAttribute(pa, i).applyMatrix4(_m4); q.p.push(_v.x, _v.y, _v.z);
      _n.fromBufferAttribute(na, i).applyMatrix3(_n3).normalize(); q.n.push(_n.x, _n.y, _n.z);
      q.c.push(_c.r, _c.g, _c.b);
    }
    for (i = 0; i < ia.count; i++) q.i.push(base + ia.getX(i));
    g.dispose();
  }
  U.box = function (q, w, h, d, col, x, y, z, rx, ry, rz) { addGeo(q, new T3.BoxGeometry(w, h, d), col, x, y, z, rx, ry, rz); };
  U.cyl = function (q, rt, rb, h, col, x, y, z, rx, ry, rz, seg) { addGeo(q, new T3.CylinderGeometry(rt, rb, h, seg || 7, 1), col, x, y, z, rx, ry, rz); };
  U.sph = function (q, r, col, x, y, z, sx, sy, sz, seg) { var g = new T3.SphereGeometry(r, seg || 7, Math.max(3, ((seg || 7) / 2) | 0)); g.scale(sx || 1, sy || 1, sz || 1); addGeo(q, g, col, x, y, z, 0, 0, 0); };
  U.mesh = function (q, parent, mat) {
    var g = new T3.BufferGeometry();
    g.setAttribute('position', new T3.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(q.n, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(q.c, 3));
    g.setIndex(q.i); g.computeBoundingSphere();
    var m = new T3.Mesh(g, mat || U.VCM); if (parent) parent.add(m); return m;
  };
  U.VCM = U.VCM || new T3.MeshLambertMaterial({ vertexColors: true });
  U.UNLIT = U.UNLIT || new T3.MeshBasicMaterial({ vertexColors: true });
  U.grp = function (parent, x, y, z) { var g = new T3.Group(); g.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(g); return g; };
  /* resplandor aditivo compartido (lámparas, núcleos) */
  var _glowTex = null;
  U.glowTex = function () {
    if (_glowTex) return _glowTex;
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (_glowTex = new T3.CanvasTexture(c));
  };
  var _glowMats = {};
  U.glow = function (parent, col, size, x, y, z) {
    var m = _glowMats[col] || (_glowMats[col] = new T3.SpriteMaterial({ map: U.glowTex(), color: col, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, fog: false }));
    var s = new T3.Sprite(m); s.scale.setScalar(size); s.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(s); return s;
  };
  /* esqueleto humanoide estándar (mismos pivotes que human() del motor) */
  U.rig = function () {
    var g = new T3.Group(), u = {};
    u.l1 = U.grp(g, -.17, .8, 0); u.l2 = U.grp(g, .17, .8, 0); u.k1 = U.grp(u.l1, 0, -.4, 0); u.k2 = U.grp(u.l2, 0, -.4, 0);
    u.b = U.grp(g, 0, .8, 0); u.ch = U.grp(u.b, 0, .15, 0); u.hd = U.grp(u.ch, 0, .74, 0);
    u.aR = U.grp(u.ch, -.46, .58, 0); u.aL = U.grp(u.ch, .46, .58, 0); u.aR.rotation.order = u.aL.rotation.order = 'YXZ';
    u.eR = U.grp(u.aR, 0, -.36, 0); u.eL = U.grp(u.aL, 0, -.36, 0); u.mR = U.grp(u.eR, 0, -.42, 0); u.mL = U.grp(u.eL, 0, -.42, 0);
    g.userData = u; try { if (window.PRAGA_UNIFORME) window.PRAGA_UNIFORME.sockets(u); } catch (e) { }
    return { g: g, u: u };
  };
  /* mezcla de pose: o = objeto de ángulos; k = factor de suavizado */
  var DEF = { L1: 0, L2: 0, K1: 0, K2: 0, AR: 0, AL: 0, ER: 0, EL: 0, ARY: 0, ALY: 0, BY: .8, BX: 0, HX: 0, HY: 0, Y: 0, RX: 0, BZ: 0, WRX: 0, WRY: 0, WRZ: 0, WLX: 0, WLY: 0, WLZ: 0 };
  U.applyPose = function (g, u, o, k, st) {
    var G = function (n) { return o[n] !== undefined ? o[n] : DEF[n]; }, b = function (a, t) { return a + (t - a) * k; };
    u.l1.rotation.x = b(u.l1.rotation.x, G('L1')); u.l2.rotation.x = b(u.l2.rotation.x, G('L2')); u.k1.rotation.x = b(u.k1.rotation.x, G('K1')); u.k2.rotation.x = b(u.k2.rotation.x, G('K2'));
    u.aR.rotation.x = b(u.aR.rotation.x, G('AR')); u.aL.rotation.x = b(u.aL.rotation.x, G('AL')); u.aR.rotation.y = b(u.aR.rotation.y, G('ARY')); u.aL.rotation.y = b(u.aL.rotation.y, G('ALY'));
    u.eR.rotation.x = b(u.eR.rotation.x, G('ER')); u.eL.rotation.x = b(u.eL.rotation.x, G('EL'));
    u.b.position.y = b(u.b.position.y, G('BY') + (st.byo || 0)); u.b.rotation.x = b(u.b.rotation.x, G('BX')); u.b.rotation.z = b(u.b.rotation.z, G('BZ'));
    u.hd.rotation.x = b(u.hd.rotation.x, G('HX')); u.hd.rotation.y = b(u.hd.rotation.y, G('HY'));
    /* muñecas: flexión X, desvío Z, pronación Y (orden de Euler YXZ; por defecto 0 = pose neutra, no cambia las poses viejas) */
    if (u.mR) { u.mR.rotation.order = 'YXZ'; u.mR.rotation.x = b(u.mR.rotation.x, G('WRX')); u.mR.rotation.y = b(u.mR.rotation.y, G('WRY')); u.mR.rotation.z = b(u.mR.rotation.z, G('WRZ')); }
    if (u.mL) { u.mL.rotation.order = 'YXZ'; u.mL.rotation.x = b(u.mL.rotation.x, G('WLX')); u.mL.rotation.y = b(u.mL.rotation.y, G('WLY')); u.mL.rotation.z = b(u.mL.rotation.z, G('WLZ')); }
    st.yo = b(st.yo || 0, G('Y')); g.rotation.x = b(g.rotation.x, G('RX'));
  };
  /* rayo contra esfera: devuelve t o -1 */
  U.raySph = function (ox, oy, oz, dx, dy, dz, cx, cy, cz, r) {
    var lx = cx - ox, ly = cy - oy, lz = cz - oz, tc = lx * dx + ly * dy + lz * dz; if (tc < 0) return -1;
    var d2 = lx * lx + ly * ly + lz * lz - tc * tc, r2 = r * r; if (d2 > r2) return -1; return tc - Math.sqrt(r2 - d2);
  };
  /* trazadora corta */
  var _tr = [], _tri = 0, _trG = null, _trM = null;
  U.tracer = function (ax, ay, az, bx, by, bz, col) {
    if (!_trG) { _trG = new T3.BoxGeometry(.025, .025, 1); _trG.translate(0, 0, .5); }
    var t = _tr[_tri]; _tri = (_tri + 1) % 6;
    if (!t) { t = _tr[_tri === 0 ? 5 : _tri - 1] = { m: new T3.Mesh(_trG, new T3.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: .8, fog: false, depthWrite: false })), l: 0 }; t.m.frustumCulled = false; if (T3 && typeof scene !== 'undefined') scene.add(t.m); }
    t.m.position.set(ax, ay, az); t.m.lookAt(bx, by, bz); t.m.scale.z = Math.max(.1, Math.hypot(bx - ax, by - ay, bz - az)); t.m.material.color.setHex(col || 0xffe6a0); t.l = .09; t.m.visible = true;
  };
  U.tracerTick = function (dt) { for (var i = 0; i < _tr.length; i++) { var t = _tr[i]; if (t && t.l > 0) { t.l -= dt; t.m.material.opacity = Math.max(0, t.l / .09) * .8; if (t.l <= 0) t.m.visible = false; } } };

  /* ------------------------------------------------------------------ bus de eventos (respaldo) */
  var _bus = {};
  function emit(n, d) {
    try { if (KD.emit && KD.emit !== emit) return KD.emit(n, d); } catch (e) { }
    (_bus[n] || []).forEach(function (f) { try { f(d); } catch (e) { } });
  }
  U.emit = emit;
  function on(n, f) { try { if (KD.on) return KD.on(n, f); } catch (e) { } (_bus[n] = _bus[n] || []).push(f); }
  U.on = on;
  KD.on = KD.on || function (n, f) { (_bus[n] = _bus[n] || []).push(f); };
  KD.emit = KD.emit || function (n, d) { (_bus[n] || []).forEach(function (f) { try { f(d); } catch (e) { } }); };

  /* ------------------------------------------------------------------ ruido / vibración */
  var _lastN = { x: 1e9, z: 1e9, t: 0 };
  KD.hear = U.hear = function (x, z, loud, src) {
    var now = performance.now();
    if (Math.abs(x - _lastN.x) < .3 && Math.abs(z - _lastN.z) < .3 && now - _lastN.t < 40 && loud <= _lastN.l) return;   /* desduplica con KD.M.noise */
    _lastN.x = x; _lastN.z = z; _lastN.t = now; _lastN.l = loud;
    try { if (KD.FOE && KD.FOE.hear) KD.FOE.hear(x, z, loud, src); } catch (e) { }
  };
  function hookNoise() {
    if (!KD.M || KD.M._hookedB) return;
    var orig = KD.M.noise; KD.M._hookedB = true;
    KD.M.noise = function (x, z, loud) { try { KD.hear(x, z, loud == null ? 1 : loud, 'M'); } catch (e) { } if (orig) return orig.apply(this, arguments); };
  }

  /* ================================================================== MODELOS DE SOLDADO */
  var C = { coat: 0x3e4a48, pants: 0x5e5c56, leather: 0x3a2616, helm: 0x4a4e50, gold: 0xc8a030, skin: 0xd2a679, boot: 0x1e1812, steel: 0x9aa0a4, wood: 0x5a3a22, glove: 0x2a1e14 };
  var SPEC = {
    keller: { name: 'Keller', full: 'Sgt. Keller', col: '#e8c070', ww: 1.17, hs: 1.0, perc: .6, agr: .75, miedo: .08, hp: 130, mun: 46, arma: 'carabina vz.19C', rng: 38, dmg: 30, spread: .042, conf: .8, moral: .9, sp: 3.6, skin: 0xa88262 },
    kryger: { name: 'Kryger', full: 'Cabo Kryger', col: '#9fd0a0', ww: .93, hs: 1.08, perc: .5, agr: .32, miedo: .45, hp: 100, mun: 40, arma: 'carabina vz.19C', rng: 34, dmg: 30, spread: .05, conf: .7, moral: .8, sp: 3.5, skin: 0xb08a6a },
    kordek: { name: 'Kordek', full: 'Tte. Kordek', col: '#d8c070', ww: 1.0, hs: 1.02, perc: .7, agr: .5, miedo: .2, hp: 100, mun: 40, arma: 'Praga vz.19', rng: 40, dmg: 30, spread: .04, conf: .8, moral: .85, sp: 3.8, skin: 0xc09a78 },   /* sólo visual: el jugador es Kordek (SQ.model('kordek') para cadáveres, escenas y espejos) */
    vetr: { name: 'Vetr', full: 'Fus. Vetr', col: '#a0c0e8', ww: .9, hs: .98, perc: .95, agr: .5, miedo: .25, hp: 90, mun: 44, arma: 'fusil Koruna vz.21A', rng: 62, dmg: 38, spread: .022, conf: .65, moral: .85, sp: 4.1, skin: 0xb89272 }
  };
  /* casco vz.20 «Koruna» (kd_casco.js, API PRAGA_CASCO): variante y barbuquejo por personaje, semilla fija = mismo casco siempre */
  var HELM = { kordek: { variant: 'oficial', strap: 'down', seed: 101 }, keller: { variant: 'abollado', strap: 'down', seed: 202 }, kryger: { variant: 'herram', strap: 'up', seed: 303 }, vetr: { variant: 'funda', strap: 'down', seed: 404 } };
  function praguenseHelm(head, id, o) {
    var C = window.PRAGA_CASCO; if (!C || !head) return null;
    var h = HELM[id] || { variant: id || 'liso', strap: 'auto' };
    return C.fit(head, Object.assign({ variant: h.variant, strap: h.strap, seed: h.seed, own: true }, o || {}));
  }
  U.praguenseHelm = praguenseHelm;   /* para cualquier otro soldado praguense del nivel: KD.U.praguenseHelm(mkSoldier(...).userData.hd, 'liso'|'oficial'|...) */
  var UNI_SEED = { kordek: 11, keller: 22, kryger: 33, vetr: 44 };   /* semilla fija = mismo soldado siempre; otro seed da otra variante (anti-clones) */
  function uniDetail() { try { var d = +G.detail; return d >= 0 && d <= 2 ? d : 2; } catch (e) { return 2; } }
  var K_SCALE = 1.12;   /* frente a las estatuas de Kor-Draun hay que leerlos a distancia */

  var GUN_ROT = 2.56, GRIPW = -.99;   /* fusil propio: cañón en (0,-.55,-.84) del marco de la mano; flexión de muñeca que lo alinea con el antebrazo */
  function rifleModel(id, parent) {
    /* arma en su marco natural (cañón +z, arriba +y), después se gira para encajar en la mano */
    /* orientación del fusil empuñado del motor en 'aim' (LOCO50): el cañón queda a ~57° del antebrazo (marcado en rifleModel/GRIPW), la muñeca lo endereza.
       Origen del arma = el cuello de la culata (donde cierra el puño); userData.agarre = eje del cuello en el marco del arma (PRAGA_UNIFORME.alignGrip) */
    var wp = U.grp(parent, 0, 0, 0); wp.rotation.x = GUN_ROT; wp.userData.agarre = new T3.Vector3(0, 0, 1);
    wp.position.set(0, .01, .1).applyEuler(wp.rotation).negate();
    var q = U.PB(), long = id === 'vetr', L = long ? .68 : .55;
    U.box(q, .05, .11, .34, C.wood, 0, -.03, -.16, .1);
    U.box(q, .045, .07, .22, 0x2a2c30, 0, .01, .1);
    U.box(q, .04, .045, L * .8, C.wood, 0, .0, .1 + L * .45);
    U.cyl(q, .011, .011, L, 0x2a2c30, 0, .02, .26 + L / 2, 1.5708, 0, 0, 6);
    U.box(q, .03, .03, .18, 0x2a2c30, 0, .0, .13 + L * .4 + .1);
    U.box(q, .006, .028, .006, 0x1a1a1a, 0, .05, .26 + L);   /* punto de mira */
    if (long) { U.cyl(q, .018, .018, .2, 0x1c1c1e, 0, .075, .12, 1.5708, 0, 0, 6); }   /* mira del vz.21A */
    if (id === 'keller') { U.box(q, .018, .03, .44, 0xb4bcc0, 0, -.025, .26 + L + .2); U.box(q, .03, .03, .06, 0x2a2c30, 0, -.02, .26 + L - .02); }   /* bayoneta larga */
    U.mesh(q, wp); return wp;
  }
  function pistolModel(parent) {
    var wp = U.grp(parent, 0, 0, 0); wp.rotation.x = Math.PI / 2; var q = U.PB(); wp.userData.agarre = new T3.Vector3(0, -.2, 1).normalize();
    U.box(q, .03, .045, .2, 0x22252a, 0, .02, .1); U.box(q, .028, .1, .04, 0x4a2a18, 0, -.04, .02, .2); U.mesh(q, wp); return wp;
  }

  /* Soldado del juego (mkSoldier + gear20 + fusil mkRifle del motor, mismo esqueleto que U.rig y que la escuadra del XXI)
     vestido de alpino praguense. Si el motor no está, cae al modelo propio (buildSoldierKD). */
  function buildSoldier(id) { var m = buildSoldierBase(id); return KD.PJ && KD.PJ.vestir ? KD.PJ.vestir(id, m) : m; }   /* modelo GLB por encima (kd_personajes.js) */
  function buildSoldierBase(id) {
    if (typeof mkSoldier !== 'function' || typeof gear20 !== 'function' || typeof PB !== 'function' || typeof pbMesh !== 'function') return buildSoldierKD(id);
    try {
      var S = SPEC[id], helmC = id === 'vetr' ? 0x8a8260 : C.helm, NH = !!window.PRAGA_CASCO;
      var g = mkSoldier({ coat: C.coat, pants: C.pants, hat: NH ? 'none' : 'helm', hatC: helmC, officer: id === 'kordek', skin: S.skin, trim: C.gold, leather: C.leather, puttee: C.leather,
        scale: 1, pack: false, rank: id === 'keller' ? 3 : id === 'kordek' ? 2 : id === 'kryger' ? 1 : 0, face: id === 'keller' ? 1 : id === 'kryger' ? 2 : 0,
        hair: id === 'kryger' ? 0x8a6a3a : id === 'vetr' ? 0x7a5a3a : id === 'kordek' ? 0x2a2018 : 0x3a2a1a, cuff: U.shade(C.coat, .8), glove: C.glove });
      gear20(g, { helm: NH ? undefined : helmC, web: true, boots: true, lea: C.leather, pipe: C.gold, tools: id === 'kryger' });
      var u = g.userData, q, VM = typeof VCM !== 'undefined' ? VCM : undefined;
      /* uniforme praguense de PRAGA_UNIFORME (kd_uniforme.js): guerrera, equipo, manos con muñeca, casco vz.20; si falta, el vestuario viejo de cajas */
      var NU = false;
      if (window.PRAGA_UNIFORME) { try { window.PRAGA_UNIFORME.upgradeMk(g, { rol: id, seed: UNI_SEED[id], detail: uniDetail(), own: true }); NU = true; } catch (eU) { try { console.warn('[KD] PRAGA_UNIFORME.upgradeMk falló, uso el vestuario viejo', eU); } catch (e2) { } } }
      if (!NU) {
      /* insignias praguenses: corona de cuatro puntas en el pecho y en el casco, pestañas de cuello amarillo corona */
      q = PB();
      pBox(q, .12, .03, .02, C.gold, .18, .56, .2); for (var i = -1; i <= 1; i += 2) pBox(q, .028, .05, .02, C.gold, .18 + i * .04, .6, .2); pBox(q, .028, .06, .02, C.gold, .18, .62, .2);
      pBox(q, .06, .04, .02, C.gold, .25, .68, .19); pBox(q, .06, .04, .02, C.gold, -.25, .68, .19);
      /* mochilas por personaje: Keller lleva la radio de campaña (misma mochila que el radiotelegrafista del nivel XXI) */
      if (id === 'keller') {
        pBox(q, 0.48, 0.58, 0.26, 0x3a4036, 0, 0.36, -0.46); pBox(q, 0.44, 0.08, 0.27, 0x2a2e28, 0, 0.6, -0.46);
        for (var iR = 0; iR < 3; iR++) pCyl(q, 0.03, 0.03, 0.03, 0x1a1a1a, -0.12 + iR * 0.12, 0.42, -0.6, 1.5708, 0, 0, 8);
        pBox(q, 0.3, 0.12, 0.02, 0x8a8a70, 0, 0.25, -0.595);
        pCyl(q, 0.008, 0.008, 1.8, 0x222222, 0.17, 1.45, -0.5, 0, 0, 0, 4); pCyl(q, 0.02, 0.02, 0.06, 0x111111, 0.17, 0.58, -0.5, 0, 0, 0, 6);
        for (var sR = -1; sR <= 1; sR += 2) pBox(q, 0.05, 0.62, 0.03, 0x3a2e1e, sR * 0.15, 0.4, 0.215, 0, 0, sR * 0.12);
        pBox(q, 0.1, 0.16, 0.06, 0x1a1a1a, -0.2, 0.52, 0.23);
        pCyl(q, .12, .12, .5, 0x8a7a50, 0, .72, -.46, 0, 0, 1.5708, 8);   /* cuerda sobre la radio */
        pBox(q, .04, .09, .02, 0xcfd4d6, .12, .53, .22);   /* silbato */
      } else if (id === 'kryger') {
        pBox(q, .56, .6, .26, 0x4a3a24, 0, .32, -.34); pBox(q, .52, .1, .22, C.leather, 0, .64, -.34);
        pBox(q, .05, .95, .05, 0x5a3a22, .28, .35, -.5); pBox(q, .22, .3, .03, 0x7a8084, .28, .92, -.5);   /* pala vz.20 */
        pBox(q, .1, .26, .1, 0x3a3d42, -.28, .6, -.45); pBox(q, .04, .3, .04, 0x5a3a22, -.28, .3, -.45);   /* herramientas */
      } else if (id === 'kordek') {
        pBox(q, .36, .3, .12, 0x4a4a38, 0, .3, -.26); pBox(q, .32, .07, .11, C.leather, 0, .48, -.26); pBox(q, .22, .04, .02, 0xcfc8a8, 0, .34, -.33);   /* mapas y documentos */
        pBox(q, .12, .22, .08, 0x3a2414, .28, .08, .16); pBox(q, .1, .05, .09, 0x2a1a0e, .28, .2, .16);   /* funda de la pistola vz.20 */
      } else {
        pBox(q, .4, .34, .15, 0x5a5a40, 0, .3, -.28); pBox(q, .36, .08, .13, C.leather, 0, .5, -.28);
        pCyl(q, .03, .03, .1, 0x141416, .05, .4, .22, 1.5708, 0, 0, 6); pCyl(q, .03, .03, .1, 0x141416, -.05, .4, .22, 1.5708, 0, 0, 6);   /* prismáticos */
      }
      pbMesh(q, u.ch, VM);
      }
      q = PB();
      if (!NH) {
        if (id === 'vetr') { pBox(q, .4, .05, .4, 0x8a8260, 0, .36, 0); pBox(q, .12, .06, .02, C.gold, 0, .42, .24); }   /* funda de tela */
        else { pBox(q, .13, .07, .02, C.gold, 0, .43, .22); pBox(q, .035, .05, .02, C.gold, -.04, .48, .22); pBox(q, .035, .05, .02, C.gold, .04, .48, .22); }
      }
      if (id === 'keller') pBox(q, .02, .07, .02, 0xa06a5a, .06, .06, .18);   /* cicatriz del labio */
      if (!NH || id === 'keller') pbMesh(q, u.hd, VM);   /* (con NU el casco lo monta upgradeMk) */
      if (NH && !NU) praguenseHelm(u.hd, id);   /* casco vz.20 «Koruna» con su propia variante y sus propios materiales */
      /* bufanda gris carbón con franja amarilla (Kordek) */
      if (id === 'kordek' && !NU) { q = PB(); pBox(q, .26, .1, .24, 0x3c3e40, 0, .73, 0); pBox(q, .27, .018, .25, C.gold, 0, .745, 0); pBox(q, .08, .22, .03, 0x3c3e40, .09, .6, .17); pBox(q, .081, .018, .031, C.gold, .09, .55, .17); pBox(q, .1, .06, .02, 0x4a3420, .0, .64, .17, 0, 0, 0); pbMesh(q, u.ch, VM); }
      /* lámpara de carburo al cinto: cuerpo de latón y bulbo (el bulbo sin luz propia, apenas emisivo) */
      if (!NU) { q = PB(); pCyl(q, .045, .055, .13, 0x9a7a30, .3, .05, .16, 0, 0, 0, 7); pbMesh(q, u.b, VM); }
      /* fusil del juego: el mismo que arm13 pone a la escuadra del XXI (y bayoneta larga de Keller) */
      var n = { g: g }; var wp = null;
      if (typeof arm13 === 'function') { arm13(n, 'r'); wp = n.rif; }
      if (!wp && typeof mkRifle === 'function') { wp = mkRifle(0x5a3a22); u.mR.add(wp); }
      if (wp && id === 'keller') { q = PB(); pBox(q, .03, .8, .055, 0xb4bcc0, 0, -2.4, .02); pBox(q, .05, .14, .07, 0x2a2c30, 0, -1.98, .02); pbMesh(q, wp, VM); }
      var sc = 1.06 * S.hs * (id === 'keller' ? 1.02 : 1); g.scale.setScalar(sc);
      if (id === 'keller') { g.scale.x *= 1.1; g.scale.z *= 1.08; }
      if (id === 'vetr') { g.scale.x *= .94; }
      if (g.parent) g.parent.remove(g);
      var glow = U.glow(u.b, 0xffc070, .4 / sc, .3, .1, .2); glow.material = glow.material.clone(); glow.material.opacity = .7;
      return { g: g, u: u, wp: wp || U.grp(u.mR, 0, 0, 0), glow: glow, sc: sc, engine: true };
    } catch (e) { try { console.warn('[KD] soldado del motor falló, uso el propio', e); } catch (e2) { } return buildSoldierKD(id); }
  }
  /* ruta de respaldo (sin el motor): rig propio U.rig() vestido con PRAGA_UNIFORME (cabeza propia, manos con muñeca) y fusil de rifleModel */
  function buildSoldierUni(id) {
    var S = SPEC[id], r = U.rig(), g = r.g, u = r.u;
    window.PRAGA_UNIFORME.dress(r, { rol: id, seed: UNI_SEED[id], detail: uniDetail(), own: true, head: true });
    var wp = rifleModel(id, u.mR), sc = K_SCALE * S.hs; g.scale.setScalar(sc);
    var glow = U.glow(u.b, 0xffc070, .55 / sc, .3 * S.ww, .2, .2); glow.material = glow.material.clone(); glow.material.opacity = .85;
    return { g: g, u: u, wp: wp, glow: glow, sc: sc, uni: true };
  }
  function buildSoldierKD(id) {
    if (window.PRAGA_UNIFORME) { try { return buildSoldierUni(id); } catch (eU) { try { console.warn('[KD] PRAGA_UNIFORME.dress falló, uso las cajas', eU); } catch (e2) { } } }
    var S = SPEC[id], ww = S.ww, r = U.rig(), g = r.g, u = r.u, q, sk = S.skin;
    /* piernas: muslo + polaina + bota de montaña */
    [[u.l1, u.k1, -1], [u.l2, u.k2, 1]].forEach(function (a) {
      q = U.PB(); U.box(q, .28 * ww, .4, .3, C.pants, 0, -.2, 0); U.box(q, .3 * ww, .06, .32, C.leather, 0, -.38, 0); U.mesh(q, a[0]);
      q = U.PB(); U.box(q, .25 * ww, .4, .27, C.pants, 0, -.2, 0); U.box(q, .28 * ww, .3, .3, C.leather, 0, -.23, 0);
      U.box(q, .29 * ww, .13, .31, C.boot, 0, -.3, 0); U.box(q, .3 * ww, .12, .43, 0x15100b, 0, -.34, .06); U.box(q, .31 * ww, .03, .45, 0x0a0806, 0, -.4, .06);
      U.box(q, .25, .06, .1, 0x8a8a80, 0, -.14, .11);   /* rodillera */
      U.mesh(q, a[1]);
    });
    /* pelvis: cinturón de cuero, correaje, hebilla corona */
    q = U.PB(); U.box(q, .5 * ww, .2, .36, C.pants, 0, .05, 0); U.box(q, .54 * ww, .08, .4, C.leather, 0, .16, 0); U.box(q, .07, .06, .02, C.gold, 0, .16, .205);
    for (var pz = -1; pz <= 1; pz += 2) U.box(q, .1, .13, .08, 0x4a3420, pz * .16 * ww, .07, .21);   /* cartucheras */
    /* lámpara de carburo: cuerpo de latón y bulbo emisivo aparte */
    U.cyl(q, .045, .055, .13, 0x9a7a30, .3 * ww, .05, .16, 0, 0, 0, 7); U.cyl(q, .03, .045, .05, 0x6a5020, .3 * ww, .13, .16, 0, 0, 0, 7);
    if (id === 'keller') { U.cyl(q, .035, .035, .12, 0x3a4030, -.3 * ww, .02, .18, 0, 0, 0, 7); U.cyl(q, .035, .035, .12, 0x3a4030, -.3 * ww, .02, .27, 0, 0, 0, 7); U.box(q, .02, .03, .02, C.gold, -.3 * ww, .1, .18); U.box(q, .02, .03, .02, C.gold, -.3 * ww, .1, .27); }   /* 2 granadas Vlk vz.20 */
    if (id === 'kryger') { U.box(q, .05, .4, .05, 0x5a3a22, .3 * ww, -.08, -.14, .2); U.box(q, .22, .1, .08, 0x3a3d42, .34 * ww, -.3, -.18, .2); }   /* martillo al cinto */
    if (id === 'vetr') { U.box(q, .12, .2, .1, 0x4a3420, -.28 * ww, -.02, .12); }   /* funda de la pistola vz.20 */
    U.mesh(q, u.b);
    q = U.PB(); U.sph(q, .035, 0xfff0b0, .3 * ww, .13 + .05, .18, 1, 1, 1, 5); U.mesh(q, u.b, U.UNLIT);
    /* torso: guerrera verde pizarra, correaje cruzado, insignia de corona de cuatro puntas */
    q = U.PB(); U.box(q, .7 * ww, .68, .4, C.coat, 0, .34, 0); U.box(q, .12, .1, .12, sk, 0, .73, 0); U.box(q, .3 * ww, .08, .3, C.coat, 0, .7, 0);
    U.box(q, .1, .85, .02, C.leather, 0, .34, .208, 0, 0, .75); U.box(q, .1, .85, .02, C.leather, 0, .34, .208, 0, 0, -.75);
    U.box(q, .13, .15, .02, U.shade(C.coat, .8), -.18 * ww, .42, .206); U.box(q, .13, .15, .02, U.shade(C.coat, .8), .18 * ww, .42, .206);
    U.box(q, .12, .03, .02, C.gold, .2 * ww, .56, .21); for (var i = -1; i <= 1; i += 2) U.box(q, .028, .05, .02, C.gold, .2 * ww + i * .04, .6, .21); U.box(q, .028, .06, .02, C.gold, .2 * ww, .62, .21);   /* corona */
    U.box(q, .06, .04, .02, C.gold, .26 * ww, .66, .2); U.box(q, .06, .04, .02, C.gold, -.26 * ww, .66, .2);   /* tabs de cuello */
    U.box(q, .18, .08, .42, U.shade(C.coat, .85), -.3 * ww, .68, 0); U.box(q, .18, .08, .42, U.shade(C.coat, .85), .3 * ww, .68, 0);
    /* mochilas por personaje */
    if (id === 'keller') {
      U.box(q, .5, .5, .2, C.leather, 0, .3, -.3); U.box(q, .46, .12, .18, 0x4a3420, 0, .6, -.3); U.cyl(q, .17, .17, .1, 0x8a7a50, 0, .7, -.3, 1.5708, 0, 0, 8);   /* munición + cuerda */
      U.box(q, .04, .09, .02, 0xcfd4d6, .12, .53, .22); U.box(q, .01, .3, .01, 0x2a2a2a, .08, .66, .208);   /* silbato */
      U.box(q, .3 * ww, .1, .1, U.shade(C.coat, .7), 0, .5, .24, 0, 0, .1);
    } else if (id === 'kryger') {
      U.box(q, .6, .62, .26, 0x4a3a24, 0, .3, -.33); U.box(q, .56, .1, .22, C.leather, 0, .64, -.33);
      U.box(q, .05, .95, .05, C.wood, .28, .35, -.5); U.box(q, .22, .3, .03, 0x7a8084, .28, .92, -.5);   /* pala vz.20 */
      U.box(q, .1, .26, .1, 0x3a3d42, -.28, .6, -.45); U.box(q, .04, .3, .04, C.wood, -.28, .3, -.45);   /* herramientas */
    } else {
      U.box(q, .4, .34, .15, 0x5a5a40, 0, .3, -.28); U.box(q, .36, .08, .13, C.leather, 0, .5, -.28);
      U.cyl(q, .03, .03, .1, 0x141416, .05, .4, .22, 1.5708, 0, 0, 6); U.cyl(q, .03, .03, .1, 0x141416, -.05, .4, .22, 1.5708, 0, 0, 6);   /* prismáticos */
      U.box(q, .02, .4, .01, 0x2a1a10, 0, .5, .205, 0, 0, .1);
    }
    U.mesh(q, u.ch);
    /* cabeza + casco vz.20 «Koruna» */
    q = U.PB(); U.box(q, .36, .36, .36, sk, 0, .17, 0); for (var s2 = -1; s2 <= 1; s2 += 2) { U.box(q, .05, .02, .02, 0x1a1208, s2 * .08, .2, .186); U.box(q, .04, .1, .06, sk, s2 * .2, .17, 0); }
    U.box(q, .06, .08, .06, sk, 0, .14, .2); U.box(q, .1, .02, .02, 0x5a2a20, 0, .07, .186);
    var NH2 = !!window.PRAGA_CASCO;
    if (NH2) { /* el casco vz.20 se monta aparte, después de cerrar la cabeza */ }
    else if (id === 'vetr') {
      U.cyl(q, .22, .28, .24, 0xa09870, 0, .38, 0, 0, 0, 0, 8); U.box(q, .46, .04, .46, 0x8a8260, 0, .27, 0); U.box(q, .3, .1, .05, 0x8a8260, 0, .26, -.26);   /* funda de tela */
      U.box(q, .12, .06, .02, C.gold, 0, .42, .27);
    } else {
      U.cyl(q, .21, .27, .24, C.helm, 0, .38, 0, 0, 0, id === 'keller' ? .08 : 0, 8); U.cyl(q, .29, .3, .04, U.shade(C.helm, .8), 0, .27, 0, 0, 0, 0, 8); U.box(q, .46, .04, .1, C.helm, 0, .28, .26);
      U.box(q, .13, .07, .02, C.gold, 0, .39, .245); U.box(q, .035, .05, .02, C.gold, -.04, .44, .245); U.box(q, .035, .05, .02, C.gold, .04, .44, .245);   /* corona en el casco */
      U.box(q, .04, .02, .36, 0x2a2c2e, 0, .5, 0);
    }
    if (!NH2) U.box(q, .3, .03, .03, C.leather, 0, .06, .17);   /* barboquejo */
    if (id === 'keller') { U.box(q, .2, .045, .04, 0x5a3a20, 0, .105, .196); U.box(q, .02, .07, .02, 0xb06a60, .06, .06, .19); if (!NH2) U.box(q, .16, .1, .04, 0x2a2c2e, .06, .43, .24, 0, 0, .3); }   /* bigote, cicatriz, abolladura */
    if (id === 'kryger') { U.box(q, .34, .13, .06, 0x6e5a36, 0, .05, .16); if (!NH2) { U.box(q, .03, .08, .02, C.gold, -.12, .38, .26); U.box(q, .03, .08, .02, C.gold, .12, .38, .26); } }   /* barba de días, marcas */
    U.mesh(q, u.hd);
    if (NH2) praguenseHelm(u.hd, id, { strip: false });
    /* brazos */
    [[u.aR, u.eR, u.mR, -1], [u.aL, u.eL, u.mL, 1]].forEach(function (a) {
      q = U.PB(); U.box(q, .2, .36, .22, C.coat, 0, -.18, 0); if (a[3] > 0) U.box(q, .08, .06, .02, C.gold, .1, -.1, 0, 0, 0, 0); U.mesh(q, a[0]);
      q = U.PB(); U.box(q, .18, .34, .2, C.coat, 0, -.17, 0); U.box(q, .17, .17, .17, C.glove, 0, -.42, 0); U.box(q, .19, .06, .2, C.leather, 0, -.33, 0);
      if (id === 'vetr' && a[3] > 0) U.box(q, .08, .08, .1, 0x2a2a2a, 0, -.52, .0);
      U.mesh(q, a[1]);
    });
    /* arma en la mano derecha */
    var wp = rifleModel(id, u.mR);
    var sc = K_SCALE * S.hs; g.scale.setScalar(sc);
    var glow = U.glow(u.b, 0xffc070, .55 / sc, .3 * ww, .2, .2); glow.material = glow.material.clone(); glow.material.opacity = .85;   /* punto de luz cálido legible a distancia */
    return { g: g, u: u, wp: wp, glow: glow, sc: sc };
  }

  /* ================================================================== POSES DE LA ESCUADRA */
  function bob(t, f, a) { return Math.sin(t * f) * a; }
  /* ciclo del cerrojo tras cada disparo: 0 -> 1 -> 0 en ~0,7 s, empezando cuando se apaga el retroceso */
  function boltK(s) { var b = s.boltT || 0; if (b <= 0) return 0; var q = 1 - b / .75; return Math.sin(Math.min(1, Math.max(0, q)) * Math.PI); }
  var PZ = {
    idle: function (s, t) { return { AR: -.9, ER: -.8, AL: -1.0, EL: -.9, ALY: -.45, ARY: .1, HY: bob(t, .6, .35) + (s.look || 0), BY: .8 + bob(t, 1.4, .006) }; },
    relax: function (s, t) { return { AR: .06 + bob(t, .9, .03), AL: .06, ER: -.2, EL: -.2, HY: bob(t, .4, .5) + (s.look || 0), BY: .8 + bob(t, 1.2, .008) }; },
    tired: function (s, t) { return { BX: .5 + bob(t, 1.6, .03), HX: .3, AR: -.7, AL: -.7, ER: -.4, EL: -.4, L1: -.3, L2: -.3, K1: .5, K2: .5, BY: .74, HY: bob(t, .5, .2) }; },
    /* paso de patrulla del motor (gwalk de v32_golfo): fusil terciado al pecho, codos cerrados, la cabeza barre */
    walk: function (s, t) {
      var sp = s.v || 3, ph = t * (sp > 3 ? 9 : 8) * (s.fatiga > .7 ? .85 : 1), a = sp > 3 ? .55 : .5, sn = Math.sin(ph);
      return { L1: sn * a, L2: -sn * a, K1: Math.max(0, Math.sin(ph + 1.4)) * a * 1.4, K2: Math.max(0, Math.sin(ph + 4.5)) * a * 1.4, AR: -.55 + sn * .04, ER: -1.25, AL: -.85, EL: -1.1, ALY: -.2, BY: .8 + Math.abs(Math.cos(ph)) * .03, BX: s.fatiga > .7 ? .22 : .06, HY: (s.look || 0) + Math.sin(t * .7 + (s.ph || 0)) * .3 };
    },
    /* carrera: zancada larga con el fusil en porte (brazos de gcrun) */
    run: function (s, t) {
      var ph = t * 12, sn = Math.sin(ph), a = .85;
      return { L1: sn * a, L2: -sn * a, K1: Math.max(0, Math.sin(ph + 1.3)) * a * 1.6, K2: Math.max(0, Math.sin(ph + 4.44)) * a * 1.6, AR: -.95, ER: -1.25, AL: -1.15, EL: -1.05, ALY: -.3, BY: .8 + Math.abs(Math.cos(ph)) * .05, BX: .3, HX: -.15 };
    },
    /* avance bajo fuego (gcrun del Golfo): agachado, rodillas flexionadas, fusil listo y cabeza baja */
    advance: function (s, t) {
      var ph = t * 11.5, a = (s.v || 0) > .4 ? .55 : 0;
      return { L1: -.6 + Math.sin(ph) * a, L2: -.6 - Math.sin(ph) * a, K1: .95 + Math.max(0, Math.sin(ph + 1.4)) * .6, K2: .95 + Math.max(0, Math.sin(ph + 4.5)) * .6, BY: .62, BX: .45, AR: -.95, ER: -1.25, AL: -1.15, EL: -1.05, ALY: -.3, HX: -.3 };
    },
    /* avanzar apuntando (gpeek + paso corto): el torso queda en puntería y las piernas caminan */
    advAim: function (s, t) {
      var g = s.recoil || 0, ph = t * 8, a = .32, sn = Math.sin(ph);
      return { L1: -.18 + sn * a, L2: .12 - sn * a, K1: .28 + Math.max(0, Math.sin(ph + 1.4)) * .5, K2: .12 + Math.max(0, Math.sin(ph + 4.5)) * .5, BY: .77, BX: .16 - g * .14, AR: -1.42 - g * .12, ER: -.12, ARY: -.12, AL: -1.32, ALY: -.55, EL: -.22, HX: -.04 - g * .05, HY: -.05 };
    },
    /* recarga agachado (greload): la mano derecha mete el peine a golpes */
    reload: function (s, t) { return { L1: -1.2, L2: -.35, K1: 1.5, K2: 1.7, BY: .45, AR: -.85 + Math.max(0, Math.sin(t * 6.5)) * .4, ER: -1.55, AL: -1.05, EL: -1.0, ALY: -.3, BX: .24, HX: .45 }; },
    reloadW: function (s, t) { var sp = s.v || 3, ph = t * 8, sn = Math.sin(ph); return { L1: sn * .45, L2: -sn * .45, K1: Math.max(0, Math.sin(ph + 1.4)) * .6, K2: Math.max(0, Math.sin(ph + 4.5)) * .6, AR: -.85 + Math.max(0, Math.sin(t * 6.5)) * .4, ER: -1.55, AL: -1.05, EL: -1.0, ALY: -.3, BX: .2, HX: .4 }; },
    /* impacto (ghit): sacudida hacia atrás y hacia el lado del golpe */
    hit: function (s, t) { var h = s.ghs || 1; return { AR: -.45, AL: .3, ER: -.7, EL: -.4, ARY: .3, BX: -.34, HX: -.38, HY: h * .3, L1: .2, K1: .35, L2: -.15, K2: .2, BY: .72 }; },
    /* desplome (gdie) antes de quedar tendido */
    collapse: function (s, t) { return { AR: -2.3, AL: -1.9, ARY: .55, ALY: -.5, ER: -.3, EL: -.45, L1: -.35, K1: .9, L2: .25, K2: .5, BY: .56, HX: -.45, BX: -.2 }; },
    sneak: function (s, t) {
      var ph = t * 6, sn = Math.sin(ph);
      return { L1: -.55 + sn * .4, L2: -.55 - sn * .4, K1: .95 + Math.max(0, sn) * .5, K2: .95 + Math.max(0, -sn) * .5, AR: -.95, ER: -.8, AL: -1.05, EL: -.9, ALY: -.45, BY: .64, BX: .38, HX: -.15, HY: s.look || 0 };
    },
    /* puntería: las mismas poses que la infantería del motor (gsaim / gcaim de v32_golfo) con retroceso grc y el ciclo del
       cerrojo (la mano derecha sube a la maneta, tira y empuja) entre disparo y disparo */
    aim: function (s, t) { var g = s.recoil || 0, bo = boltK(s); return { AR: -1.45 - g * .12 + bo * .35, ER: -.1 - bo * .55, ARY: -.12 + bo * .35, AL: -1.35, ALY: -.55, EL: -.2, BX: -g * .1, HX: -.02 - g * .08, HY: -.06, L1: -.25, L2: .2, K1: .3, K2: .15, BY: .76 }; },
    crouchAim: function (s, t) { var g = s.recoil || 0, bo = boltK(s); return { L1: -1.2, L2: -.35, K1: 1.5, K2: 1.7, BY: .45, AR: -1.42 - g * .12 + bo * .35, ER: -.15 - bo * .55, ARY: -.1 + bo * .35, AL: -1.35, ALY: -.55, EL: -.2, BX: .05 - g * .1, HY: -.08 }; },
    butt: function (s, t) { var q = s.actK, w = q < .4 ? q / .4 : 1, th = q >= .4 && q < .7 ? 1 : 0;
      return { AR: -1.0 - w * .9 + th * 1.1, ER: -1.4 + th * 1.0, ARY: .3, AL: -1.6 + th * .6, EL: -1.2 + th * .7, ALY: -.3, BX: -.1 * w + th * .35, L1: .45 * th, L2: -.35 * th, K2: .2, BY: .78 }; },
    kneelWork: function (s, t) { var w = Math.max(0, Math.sin(t * 5)) * .25; return { Y: -.38, L1: -1.5, K1: 1.55, L2: .15, K2: 1.6, AR: -1.25 + w, AL: -1.2 + w * .6, ER: -.45, EL: -.45, BX: .5, HX: .45 }; },
    crank: function (s, t) { var w = Math.sin(t * 4); return { L1: -.35, L2: .25, K1: .5, K2: .3, BX: .45, AR: -1.2 + w * .5, AL: -1.2 - w * .5, ER: -.5, EL: -.5, HX: .35, BY: .76 }; },
    stab: function (s, t) {
      var q = s.actK;   /* 0..1 : preparar (0-.35), clavar (.35-.55), recoger */
      var e = q < .35 ? q / .35 : q < .55 ? 1 - (q - .35) / .2 * 1.0 : 0, th = q >= .35 && q < .6 ? 1 : 0;
      return { AR: -1.2 - th * .25, ER: -.5 + th * .45, AL: -1.3 - th * .2, EL: -.9 + th * .6, ALY: -.5, ARY: .1 - e * .15, BX: .1 + th * .3, L1: .4 * th - .1, L2: -.5 * th, K2: .3, BY: .78 };
    },
    shove: function (s, t) {
      var q = s.actK, th = q > .25 && q < .6 ? 1 : 0;
      return { AR: -1.0 - th * .5, AL: -1.0 - th * .5, ER: -1.0 + th * .9, EL: -1.0 + th * .9, ALY: -.2, ARY: .2, BX: .12 + th * .2, L1: .3 * th, L2: -.3 * th };
    },
    shush: function (s, t) { return { AR: -.9, ER: -.8, AL: -2.5, EL: -2.1, ALY: 0, HY: bob(t, .7, .4) }; },
    stop: function (s, t) { return { AR: -.9, ER: -.8, AL: -2.6, EL: -.2, ALY: -.2, HY: s.look || 0 }; },
    point: function (s, t) { return { AR: -.9, ER: -.8, AL: -1.6, EL: -.1, ALY: -.2, HY: s.look || 0 }; },
    listen: function (s, t) { return { AR: -.9, ER: -.8, AL: -2.5, EL: -2.3, ALY: -.2, ARY: .1, HY: .5 + bob(t, .3, .3), HX: -.1, BX: .12 }; },
    examine: function (s, t) { return { Y: -.2, L1: -.9, L2: -.3, K1: 1.2, K2: .5, BX: .45, AR: -1.2, AL: -1.1, ER: -.5, EL: -.5, HX: .35, HY: bob(t, .9, .35) }; },
    throwG: function (s, t) { var q = s.actK, th = q > .4; return { AR: th ? -2.0 : -2.9, ER: th ? -.3 : -1.4, AL: -.9, EL: -.8, BX: th ? .3 : -.2, L1: th ? .5 : -.2, L2: th ? -.4 : .2 }; },
    lie: function (s, t) { return { RX: -1.5708, Y: .14, AR: -2.7, AL: -.35, ARY: .6, ALY: -.2, ER: -.2, EL: -.7, L1: -.12, K1: .3, L2: .1, K2: .18, HX: -.15, HY: .3, BY: .8 }; },
    pinned: function (s, t) { return { RX: -1.45, Y: .14, AR: -2.6 + bob(t, 5, .2), AL: .2, ER: -.4, EL: -.3, HY: bob(t, 2, .3), L1: .2 * bob(t, 4, 1), BY: .8 }; },
    rise: function (s, t) { return { Y: -.4, L1: -1.2, L2: -.5, K1: 1.8, K2: .9, BX: .7, AR: -.4, AL: .3, ER: -.3, EL: -.3 }; },
    revive: function (s, t) { var w = bob(t, 3, .15); return { Y: -.38, L1: -1.5, K1: 1.55, L2: .15, K2: 1.6, AR: -1.0 + w, AL: -1.1, ER: -.6, EL: -.5, BX: .55, HX: .3 }; },
    whistle: function (s, t) { return { AR: -.9, ER: -.8, AL: -2.3, EL: -2.4, ALY: .2, HX: -.1 }; },
    scope: function (s, t) { return { AR: -2.2, ER: -2.1, AL: -2.2, EL: -2.0, ARY: .2, ALY: -.2, BX: .05, HX: -.15, HY: s.look || 0 }; }
  };

  /* ================================================================== ESTADO DE LA ESCUADRA */
  SQ.list = []; SQ.cfg = { permadeath: false, scale: K_SCALE }; SQ.silencio = false; SQ.modo = 'seguir'; SQ.focus = null; SQ.cut = false;
  SQ.knowsJoints = false; SQ.known = {}; SQ.scene = null; SQ.perf = { ms: 0, max: 0, n: 0 };
  var inited = false, light = null, active = false, pv = 0, lastP = null, idleT = 0, chatT = 14, ambT = 0, thinkRR = 0, now = 0, lastWarnT = -99;

  var LINES = {
    ack: ['Entendido, mi teniente.', 'A la orden.', 'Sí, mi teniente.', 'Recibido.'],
    keller: ['Las montañas no matan hombres. Los hombres que creen conocerlas sí.', 'Teniente, si esa puerta vuelve a moverse, yo no pienso preguntarle qué quiere.', 'Primero encontramos el camino de vuelta. Después, el tesoro.', 'Santa Vesna, cuida a los que bajamos de la montaña.', 'Treinta años de montaña y nunca vi piedra que respire.'],
    kryger: ['Esto no lo construyeron para resistir una guerra. Lo construyeron para durar.', 'No toques esa palanca, Keller.', 'No hay mortero. Las piedras encajan como si hubieran crecido juntas.', 'San Ogmar, que el techo aguante un día más.', 'Mi padre fundía bronce así... no se enfría igual, este metal.'],
    vetr: ['¿Cuánto tiempo cree que lleva ahí abajo, mi teniente?', 'Sargento, hay huellas. No son nuestras.', 'En el Bosque Norte, cuando se callan los pájaros, algo viene. Aquí no hay pájaros.', 'Me gusta más cuando hay viento. Aquí el aire está quieto.']
  };
  var CHAT = [
    ['kryger', 'No hay mortero. Las piedras encajan como si hubieran crecido juntas.', 'keller', 'Entonces crecieron mal, Kryger: no veo ni una puerta que se abra sola.'],
    ['vetr', '¿Cuánto tiempo cree que lleva ahí abajo, mi teniente?', 'keller', 'Más que Praga, muchacho. Y no pregunte más.'],
    ['keller', 'Primero encontramos el camino de vuelta. Después, el tesoro.', 'vetr', 'Yo ya he perdido la cuenta de las vueltas, sargento.'],
    ['kryger', 'Esto no lo construyeron para resistir una guerra. Lo construyeron para durar.', 'keller', 'Pues yo quiero que dure hasta que salgamos.'],
    ['keller', 'Santa Vesna, cuida a los que bajamos de la montaña.', 'kryger', 'San Ogmar cuida el techo. Entre los dos nos arreglamos.'],
    ['vetr', 'Sargento, hay huellas. No son nuestras.', 'keller', 'Ya las vi. Calla y mira.'],
    ['kryger', 'No toques esa palanca, Keller.', 'keller', 'Solo la miraba.'],
    ['keller', 'Las montañas no matan hombres. Los hombres que creen conocerlas sí.', 'vetr', 'Aquí no hay montaña, sargento. Solo techo.']
  ];

  function get(id) { for (var i = 0; i < SQ.list.length; i++) if (SQ.list[i].id === id) return SQ.list[i]; return null; }
  SQ.get = get;

  /* ------------------------------------------------------------------ subtítulos propios */
  var sayBox = null;
  function ensureUI() {
    if (sayBox) return;
    var st = document.createElement('style');
    st.textContent = '#kdsay{position:fixed;left:50%;bottom:21%;transform:translateX(-50%);width:min(78vw,640px);text-align:center;pointer-events:none;z-index:7;font:600 15px/1.3 Georgia,serif;text-shadow:0 2px 6px #000}#kdsay div{margin-top:3px;transition:opacity .6s;color:#f3e6c4}#kdsay b{margin-right:6px}' +
      '#kdrad{position:fixed;left:50%;top:50%;width:0;height:0;z-index:9;display:none}#kdrad .o{position:absolute;width:76px;height:76px;margin:-38px 0 0 -38px;border-radius:50%;background:#000b;border:2px solid #e0b050a0;color:#f0d890;font:700 12px/1.1 sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;pointer-events:auto;padding:4px;box-sizing:border-box}#kdrad .o:active,#kdrad .o.on{background:#e0b05066}#kdrad .c{position:absolute;width:140px;margin-left:-70px;top:-14px;text-align:center;color:#f3e6c4;font:11px sans-serif;pointer-events:none}' +
      '.kdb{position:absolute;width:44px;height:44px;border-radius:12px;font-size:11px;color:#f0d890;display:none}' + '#kdprog{position:fixed;left:50%;bottom:36%;transform:translateX(-50%);width:120px;height:8px;background:#0008;border:1px solid #e0b05080;display:none;z-index:7}#kdprog i{display:block;height:100%;width:0;background:#e0b050}';
    document.head.appendChild(st);
    sayBox = document.createElement('div'); sayBox.id = 'kdsay'; document.body.appendChild(sayBox);
    var pg = document.createElement('div'); pg.id = 'kdprog'; pg.innerHTML = '<i></i>'; document.body.appendChild(pg);
    buildRadial(); buildButtons();
  }
  function say(id, txt, force) {
    ensureUI(); var s = get(id), sp = SPEC[id]; if (!sp || !txt) return;
    if (s && s.hp <= 0 && !force) return;
    var d = document.createElement('div'); d.innerHTML = '<b style="color:' + sp.col + '">' + sp.full + ':</b>«' + txt + '»'; sayBox.appendChild(d);
    while (sayBox.children.length > 3) sayBox.removeChild(sayBox.firstChild);
    setTimeout(function () { d.style.opacity = 0; setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 700); }, 3200 + txt.length * 38);
    U.snd(620 + R() * 80, .05, 'square', .015);
  }
  SQ.say = say;
  function sayAll(txt) { ensureUI(); var d = document.createElement('div'); d.style.color = '#cfcfcf'; d.textContent = txt; sayBox.appendChild(d); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2600); }

  /* ------------------------------------------------------------------ luz compartida */
  function initOnce() {
    if (inited) return; inited = true; ensureUI(); hookNoise();
    light = new T3.PointLight(0xffb868, 0, 18, 2); scene.add(light);
    on('noise', function (n) { if (n && n.x !== undefined) KD.hear(n.x, n.z, n.loud == null ? 1 : n.loud, 'M'); });
    on('foe:dead', function (d) { var s = SQ.focus; if (s && d && d.foe === s) SQ.focus = null; });
  }

  /* ------------------------------------------------------------------ API: spawn / place */
  SQ.spawn = function (x, z, yaw0) {
    initOnce(); SQ.clear();
    ['keller', 'kryger', 'vetr'].forEach(function (id, k) {
      var S = SPEC[id], m = buildSoldier(id), a = (yaw0 || 0) + [.7, 2.5, -.7][k];
      var s = { id: id, name: S.full, spec: S, g: m.g, u: m.u, wp: m.wp, engine: !!m.engine, uni: !!m.uni, glow: m.glow, sc: m.sc, m: m, hp: S.hp, hpMax: S.hp, moral: S.moral, fatiga: 0, confianza: S.conf, municion: S.mun, mag: 5, herido: false, arma: S.arma, estado: 'seguir',
        perc: S.perc, stress: 0, pose: 'idle', t: R() * 9, x: x + Math.sin(a) * 2.5, z: z + Math.cos(a) * 2.5, y: 0, yaw: yaw0 || 0, face: yaw0 || 0, v: 0, gx: x, gz: z, stuck: 0, act: null, actT: 0, actD: 1, actK: 0, fireT: 1 + R(), reloadT: 0,
        th: R() * .2, tgt: null, task: null, mem: { silencioRoto: 0, avisoIgnorado: 0, abandonado: 0, ordenRiesgo: 0, salvado: 0, ordenesNegadas: 0, huellas: 0 }, say: 0, contacto: true, volver: false, look: 0, lookT: 0, hold: 0, nades: id === 'keller' ? 2 : 0, aviso: 0, down: 0, pend: null, bar: null, argued: 0, ordenFuego: 0 };
      s.y = U.gY(s.x, s.z); if (!U.walk(s.x, s.z, .35)) { s.x = x; s.z = z; }
      s.g.position.set(s.x, s.y, s.z); scene.add(s.g); SQ.list.push(s);
    });
    active = true; KD.active = true; showButtons(true);
    say('keller', 'Formen. Abiertos, de a dos metros, y nada de ruido.');
    return SQ.list.slice();
  };
  /* modelo suelto de cualquiera de los 4 comandos ('kordek' | 'keller' | 'kryger' | 'vetr'), con su casco vz.20: { g, u, wp, ... } */
  SQ.model = function (id) { return buildSoldier(SPEC[id] ? id : 'vetr'); };
  SQ.clear = function () { SQ.list.forEach(function (s) { scene.remove(s.g); }); SQ.list.length = 0; SQ.focus = null; SQ.scene = null; };
  SQ.place = function (x, z) {
    SQ.list.forEach(function (s, k) { var a = k * 2.1 + .5; s.x = x + Math.sin(a) * 2.2; s.z = z + Math.cos(a) * 2.2; if (!U.walk(s.x, s.z, .35)) { s.x = x; s.z = z; } s.y = U.gY(s.x, s.z); s.gx = s.x; s.gz = s.z; s.g.position.set(s.x, s.y, s.z); s.stuck = 0; s.contacto = true; s.volver = false; });
  };
  SQ.trap = function (id, onn) {
    var s = get(id); if (!s) return; initOnce();
    if (onn === false) { if (s.estado === 'atrapado') { s.estado = 'seguir'; s.hp = Math.max(s.hp, 40); s.herido = true; s.mem.salvado++; s.confianza = Math.min(1, s.confianza + .08); say(id, 'Gracias, mi teniente. Casi no lo cuento.'); emit('squad:freed', { id: id, soldier: s }); } return; }
    s.estado = 'atrapado'; s.trapT = 0; s.task = null; s.act = null; say(id, '¡Estoy atrapado! ¡Aquí, teniente!');
  };
  SQ.hurt = function (s, d, from) {
    if (typeof s === 'string') s = get(s); if (!s || s.hp <= 0 || s.estado === 'atrapado') return;
    s.hp -= d * U.dk([.6, 1, 1.25]); s.moral = Math.max(0, s.moral - d / 240); if (s.hp < s.hpMax * .5) s.herido = true;
    s.hit = .3; s.ghs = R() < .5 ? -1 : 1; U.burst(s.x, s.y + 1.2, s.z, 0xb02020, 3, .3, 2);
    if (s.hp <= 0) { s.hp = 0; s.estado = 'caido'; s.act = null; s.task = null; s.down = 0; if (s.id === 'vetr' && R() < .45 && s.arma !== 'pistola Praga vz.20') SQ.dropWeapon('vetr'); say(s.id, '¡Estoy... herido! ¡Teniente...!', true); emit('squad:down', { id: s.id, soldier: s, muerto: false }); }
    else if (R() < .25) say(s.id, ['¡Me dieron!', '¡Maldita sea!', '¡Cuidado, vienen por aquí!'][(R() * 3) | 0]);
  };
  SQ.shoved = function (s, dx, dz, f) { if (typeof s === 'string') s = get(s); if (!s) return; var l = Math.hypot(dx, dz) || 1; s.kx = dx / l * f; s.kz = dz / l * f; s.stag = .6; };
  SQ.dropWeapon = function (id) { var s = get(id); if (!s) return; s.arma = 'pistola Praga vz.20'; s.spec = Object.assign({}, s.spec, { rng: 18, dmg: 16, spread: .05 }); s.u.mR.remove(s.wp); s.wp = pistolModel(s.u.mR); say(id, 'Perdí el fusil. Uso la pistola.'); };
  SQ.give = function (id, n) { var s = get(id); if (s) s.municion += n || 10; };
  SQ.heal = function (id) { var s = get(id); if (s) { s.hp = s.hpMax; s.herido = false; if (s.estado === 'caido') s.estado = 'seguir'; } };

  /* ------------------------------------------------------------------ API: órdenes */
  function dangerAt(x, z) {
    var L = KD.FOE && KD.FOE.list || [];
    for (var i = 0; i < L.length; i++) { var f = L[i]; if (!f.dead && !f.dormant && !f.passive && f.aggro && Math.hypot(f.x - x, f.z - z) < 14) return f; }
    return null;
  }
  function crossFoe() {   /* el enemigo que mira el jugador */
    try {
      if (KD.FOE && KD.FOE.aimed) { var f = KD.FOE.aimed(75); if (f) return f; }
      var L = KD.FOE && KD.FOE.list || [], best = null, bc = .965, dv = new T3.Vector3(); cam.getWorldDirection(dv);
      for (var i = 0; i < L.length; i++) { var f2 = L[i]; if (f2.dead) continue; var v = new T3.Vector3(f2.x - cam.position.x, (f2.y || 0) + 1.2 - cam.position.y, f2.z - cam.position.z), l = v.length(); if (l > 80) continue; var c = dv.dot(v) / l; if (c > bc) { bc = c; best = f2; } }
      return best;
    } catch (e) { return null; }
  }
  var ORD_ES = { seguir: 'Seguir', alto: 'Alto', silencio: 'Silencio', fuego: 'Fuego', abrir: 'Abrir', rodear: 'Rodear', explorar: 'Explorar' };
  SQ.order = function (cmd, arg) {
    initOnce(); var pl = U.pl(), y = U.yaw(), fx = -Math.sin(y), fz = -Math.cos(y);
    if (!SQ.list.length) return false;
    var ls = SQ.list.filter(function (s) { return s.hp > 0 && s.estado !== 'atrapado'; });
    if (SQ.cut && cmd !== 'alto' && cmd !== 'silencio' && cmd !== 'fuego') { sayAll('La escuadra está separada.'); return false; }
    var K = get('keller'), ack = function (id) { say(id, LINES.ack[(R() * 4) | 0]); };
    if (cmd === 'silencio') { SQ.silencio = arg === undefined ? !SQ.silencio : !!arg; sayAll(SQ.silencio ? 'Silencio: sin disparar, caminando agachados.' : 'Silencio levantado.'); if (SQ.silencio) ack(ls[0] && ls[0].id); return true; }
    if (cmd === 'seguir') { SQ.modo = 'seguir'; SQ.scene = null; SQ.focus = null; ls.forEach(function (s) { s.hold = 0; if (s.estado === 'alto' || s.estado === 'abrir' || s.estado === 'rodear' || s.estado === 'puerta') s.estado = 'seguir'; if (s.estado === 'perdido') { } s.volver = false; }); ack(ls[0] && ls[0].id); return true; }
    if (cmd === 'alto') { SQ.modo = 'alto'; SQ.scene = null; ls.forEach(function (s) { s.estado = s.estado === 'tarea' ? 'tarea' : 'alto'; s.gx = s.x; s.gz = s.z; s.hold = 1; }); ack(ls[0] && ls[0].id); return true; }
    if (cmd === 'fuego') {
      var f = crossFoe(); if (!f) { say(ls[0] ? ls[0].id : 'keller', '¿A quién, mi teniente? No veo blanco.'); return false; }
      SQ.focus = f; f.focusT = 20; if (SQ.silencio) { SQ.silencio = false; } ls.forEach(function (s) { s.ordenFuego = 20; s.confianza = Math.min(1, s.confianza + .01); }); say(K && K.hp > 0 ? 'keller' : ls[0].id, '¡Fuego sobre ese! ¡Todos!'); return true;
    }
    var tx = arg && arg.x !== undefined ? arg.x : pl.x + fx * 5, tz = arg && arg.z !== undefined ? arg.z : pl.z + fz * 5;
    if (cmd === 'abrir') {
      var sc = SQ.scene; if (sc && !(arg && arg.x !== undefined)) { tx = sc.x; tz = sc.z; }
      var dg = dangerAt(tx, tz);
      if (dg && K && K.hp > 0 && K.confianza < .95) {   /* Keller discute una orden peligrosa */
        K.mem.ordenRiesgo++; say('keller', 'Teniente, ahí delante hay algo despierto. ¿De verdad quiere que entre yo primero?');
        if (K.confianza < .45) { K.mem.ordenesNegadas++; say('keller', 'Con el debido respeto, no. Espero su siguiente orden.'); return false; }
        K.pend = { cmd: cmd, arg: { x: tx, z: tz }, t: 1.6 }; return true;
      }
      doOpen(tx, tz); return true;
    }
    if (cmd === 'rodear') {
      var tg = SQ.focus || crossFoe() || dangerAt(pl.x + fx * 12, pl.z + fz * 12); if (!tg) { say(K ? 'keller' : ls[0].id, 'No veo a quién rodear, mi teniente.'); return false; }
      SQ.modo = 'rodear'; SQ.flank = { f: tg, t: 18 }; var a0 = Math.atan2(tg.x - pl.x, tg.z - pl.z), sides = [['keller', 1.45], ['vetr', -1.45]];
      sides.forEach(function (p) { var s = get(p[0]); if (!s || s.hp <= 0 || s.estado === 'atrapado') return; s.estado = 'rodear'; s.fl = { a: a0 + Math.PI + p[1], r: Math.max(7, Math.min(13, Math.hypot(tg.x - pl.x, tg.z - pl.z) * .7)), f: tg }; });
      ack('vetr'); return true;
    }
    if (cmd === 'explorar') {
      var V = get('vetr'); if (!V || V.hp <= 0 || V.estado === 'atrapado') { say('keller', 'Vetr no puede ir ahora.'); return false; }
      if (!(arg && arg.x !== undefined)) { var best = 18; tx = pl.x + fx * best; tz = pl.z + fz * best; for (var d = 24; d >= 6; d -= 3) { if (U.walk(pl.x + fx * d, pl.z + fz * d, .4)) { tx = pl.x + fx * d; tz = pl.z + fz * d; break; } } }
      if (V.moral < .25 || V.confianza < .3) { say('vetr', 'Solo... no me mande solo ahí, mi teniente.'); V.mem.ordenesNegadas++; return false; }
      V.estado = 'explorar'; V.ex = { x: tx, z: tz, t: 0, ph: 0, rep: false }; say('vetr', 'Voy a mirar. Vuelvo enseguida.'); return true;
    }
    return false;
  };
  function doOpen(x, z) {
    var K = get('keller'), V = get('vetr'), Y = get('kryger'); SQ.modo = 'abrir'; SQ.open = { x: x, z: z, t: 0, done: false };
    if (K && K.hp > 0 && K.estado !== 'atrapado') { K.estado = 'abrir'; say('keller', 'Entro yo primero. Vetr, cubra.'); }
    if (V && V.hp > 0 && V.estado !== 'atrapado' && V.estado !== 'explorar') V.estado = 'abrir';
    if (Y && Y.hp > 0 && Y.estado !== 'atrapado' && Y.estado !== 'tarea') Y.estado = 'abrir';
  }
  /* escena de puerta con golpes (la dispara A cuando la puerta suena) */
  SQ.knock = function (x, z) {
    SQ.scene = { kind: 'puerta', x: x, z: z, t: 0 }; SQ.list.forEach(function (s) { if (s.hp > 0 && (s.estado === 'seguir' || s.estado === 'alto')) s.estado = 'puerta'; });
    var V = get('vetr'); if (V) say('vetr', 'Sargento... eso son golpes. Del otro lado.'); SQ.modo = 'puerta';
  };
  SQ.warn = function (id, kind, pos) {
    var s = get(id || 'vetr'); if (!s || s.hp <= 0) return; s.aviso = 6; lastWarnT = now;
    var t = { huellas: 'Sargento, hay huellas. No son nuestras.', emboscada: '¡Mi teniente, cuidado! Eso no está dormido.', ruido: 'Oigo algo moverse allá adelante.' }[kind] || kind;
    if (kind === 'huellas') s.mem.huellas++; say(s.id, t);
  };
  /* tareas: Kryger (mecanismo, escombros, compuerta); cualquiera: vigilar */
  SQ.task = function (id, kind, target) {
    var s = get(id); if (!s || s.hp <= 0 || s.estado === 'atrapado' || s.estado === 'caido') return false; initOnce();
    var base = { mecanismo: 6, escombros: 9, compuerta: 7, vigilar: 12, abrir: 3 }[kind] || 6; if (target && target.time) base = target.time;
    s.task = { kind: kind, tx: target && target.x !== undefined ? target.x : U.pl().x, tz: target && target.z !== undefined ? target.z : U.pl().z, target: target, p: 0, need: base, started: false, pause: 0 };
    s.estado = 'tarea'; say(id, kind === 'escombros' ? 'Déjeme ver cómo está esto. Con calma.' : 'Voy. Denme un momento.'); return true;
  };
  function taskNeed(s) { var k = s.task.need * (s.herido ? 2 : 1) * (s.stress > .6 ? 1.3 : 1); return k; }
  function barSprite(s) {
    if (s.bar) return s.bar;
    var c = document.createElement('canvas'); c.width = 64; c.height = 10; var tx = new T3.CanvasTexture(c), sp = new T3.Sprite(new T3.SpriteMaterial({ map: tx, transparent: true, depthTest: false, fog: false }));
    sp.scale.set(1.2, .19, 1); sp.position.y = 2.5 / s.sc; sp.renderOrder = 50; s.g.add(sp); s.bar = { sp: sp, c: c, tx: tx, last: -1 }; return s.bar;
  }
  function drawBar(s, p) {
    var b = barSprite(s), q = Math.round(p * 20); if (q === b.last) return; b.last = q; var x = b.c.getContext('2d'); x.clearRect(0, 0, 64, 10); x.fillStyle = '#000a'; x.fillRect(0, 0, 64, 10); x.fillStyle = '#e0b050'; x.fillRect(2, 2, 60 * p, 6); b.tx.needsUpdate = true; b.sp.visible = true;
  }

  /* ================================================================== IA POR SOLDADO */
  function dist2(ax, az, bx, bz) { var dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; }
  function narrowAt(s) {
    var n = 0; for (var k = 0; k < 4; k++) { var a = k * 1.5708 + s.yaw; if (!U.walk(s.x + Math.sin(a) * 1.4, s.z + Math.cos(a) * 1.4, .3)) n++; } return n;
  }
  function foes() { return KD.FOE && KD.FOE.list ? KD.FOE.list : []; }
  function eyeOf(s) { return s.y + 1.5 * s.sc * (s.estado === 'sneak' ? .7 : 1); }
  function pickTarget(s) {
    var L = foes(), best = null, bs = 1e9, rng = s.spec.rng, P0 = U.pl(), det = 12 + s.perc * 30;
    for (var i = 0; i < L.length; i++) {
      var f = L[i]; if (f.dead || f.incap) continue;
      var d = Math.sqrt(dist2(s.x, s.z, f.x, f.z)), foc = f === SQ.focus;
      if (d > Math.max(rng, det)) continue;
      var hidden = f.dormant || f.ambushing || f.hidden || (f.passive && !foc);
      if (hidden) {
        if (s.id === 'vetr' && d < 9 && !f.revealed && (f.dormant || f.ambushing)) { f.revealed = true; SQ.warn('vetr', f.ambushing ? 'emboscada' : 'ruido'); }
        if (!foc) continue;
      }
      if (!foc && !f.aggro && d > 16) continue;
      if (!U.los(s.x, eyeOf(s), s.z, f.x, (f.y || 0) + 1.2, f.z)) continue;
      if (!SQ.known[f.id]) { SQ.known[f.id] = now; if (s.id === 'vetr' && !f.dormant) { s.aviso = 4; if (now - lastWarnT > 6) { lastWarnT = now; say('vetr', ['¡Contacto! ' + (f.label || f.type) + ' al frente.', 'Algo se mueve, mi teniente.', 'Ahí. No es de los nuestros.'][(R() * 3) | 0]); } } if (f.type === 'drakhar') say(s.id, 'Santa Vesna, protégenos... ¿qué es eso?'); }
      var sc = d - (foc ? 200 : 0) - (f.aggro ? 6 : 0) - (Math.sqrt(dist2(P0.x, P0.z, f.x, f.z)) < 6 ? 8 : 0);
      if (sc < bs) { bs = sc; best = f; }
    }
    return best;
  }
  function wantFire(s, f) {
    var d = Math.sqrt(dist2(s.x, s.z, f.x, f.z)), foc = f === SQ.focus || s.ordenFuego > 0;
    if (s.arma === 'pistola Praga vz.20' && d > 20) return false;
    if (SQ.silencio && !foc) return d < 3.2 && f.aggro;   /* sólo defensa propia */
    if (s.hp <= 0) return false;
    if (s.municion <= 0) return false;
    if (s.municion <= 6 && !foc && d > 10) { if (!s.ahorra) { s.ahorra = true; say(s.id, 'Me quedan pocas balas. Disparo solo si es necesario.'); } return false; }
    if (s.id === 'kryger' && d > 24 && !foc) return false;
    return true;
  }
  function aimPoint(s, f) {
    if (f.aimPoint) return f.aimPoint(SQ.knowsJoints || s.id === 'vetr' && f.revealedJoints);
    return { x: f.x, y: (f.y || 0) + 1.25, z: f.z };
  }
  function fireAt(s, f) {
    var sp = s.spec, ap = aimPoint(s, f), ex = s.x + Math.sin(s.yaw) * .55, ey = eyeOf(s) - .12, ez = s.z + Math.cos(s.yaw) * .55;
    /* el tiro sale de la boca real del arma (como fire30 del XXI) */
    if (s.wp && s.wp.parent && T3) { try { var wA = s.m && s.m.piel && s.m.piel.arma || s.wp; wA.updateMatrixWorld(true); var mz = wA.localToWorld(new T3.Vector3(0, s.arma.indexOf('pistola') >= 0 ? -.2 : s.engine ? -2.0 : -1.1, s.engine ? .05 : -.04)); if (Math.hypot(mz.x - s.x, mz.z - s.z) < 2.2 && mz.y > s.y + .3) { ex = mz.x; ey = mz.y; ez = mz.z; } } catch (e) { } }
    if (s.n11 && window.LOCO50) { try { LOCO50.fired(s.n11); } catch (e) { } }
    var dx = ap.x - ex, dy = ap.y - ey, dz = ap.z - ez, d = Math.hypot(dx, dy, dz) || 1; dx /= d; dy /= d; dz /= d;
    var sig = sp.spread * (1 + d / 26) * U.dk([.75, 1, 1.3]) * (1 + s.fatiga * .5 + (s.herido ? .35 : 0) + (1 - s.moral) * .4) * (s.act === 'sneakfire' ? .8 : 1);
    dx += (R() - .5) * sig * 2; dy += (R() - .5) * sig * 2; dz += (R() - .5) * sig * 2; var l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    var res = KD.FOE && KD.FOE.hitscan ? KD.FOE.hitscan(ex, ey, ez, dx, dy, dz, sp.rng + 15, sp.dmg * U.dk([1.1, 1, .9]), { by: s.id, kind: 'bala', squad: true }) : null;
    var t = res && res.t ? res.t : 40; U.tracer(ex, ey, ez, ex + dx * t, ey + dy * t, ez + dz * t);
    U.burst(ex + dx * .3, ey, ez + dz * .3, 0xffc060, 2, .12, 3); try { if (typeof npcShot === 'function') npcShot('rifle', s.x, s.z); } catch (e) { }
    KD.hear(s.x, s.z, 1.0, s.id); s.municion = Math.max(0, s.municion - 1); s.mag--; s.recoil = 1; s.boltT = .95;
  }
  function think(s, dt) {
    var P0 = U.pl(), y = U.yaw(), fx = -Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y), dP = Math.sqrt(dist2(s.x, s.z, P0.x, P0.z));
    s.spd = 0;
    if (s.pend) { s.pend.t -= .2; if (s.pend.t <= 0) { var pc = s.pend; s.pend = null; if (pc.cmd === 'abrir') doOpen(pc.arg.x, pc.arg.z); } }
    /* estrés por pasaje angosto (Kryger) y fatiga */
    var nar = narrowAt(s); s.narrow = nar >= 3;
    if (s.narrow) s.stress = Math.min(1, s.stress + (s.spec.miedo * .06)); else s.stress = Math.max(0, s.stress - .03);
    if (s.id === 'kryger' && s.stress > .55 && now - (s.stressSay || 0) > 25) { s.stressSay = now; say('kryger', ['No me gustan estos techos bajos.', 'Aquí abajo falta el aire. ¿Seguimos?', 'San Ogmar, que no se mueva el techo.'][(R() * 3) | 0]); }
    if (s.v > 3.4) s.fatiga = Math.min(1, s.fatiga + .006 * (s.herido ? 1.8 : 1)); else if (s.v > .5) s.fatiga = Math.min(1, s.fatiga + .0015); else s.fatiga = Math.max(0, s.fatiga - .01);
    if (s.estado === 'caido' || s.estado === 'atrapado') return;
    if (s.ordenFuego > 0) s.ordenFuego -= .2;
    /* objetivos y percepción */
    var tg = pickTarget(s); s.tgt = tg;
    var engaged = !!tg && wantFire(s, tg), near = null, nd = 99;
    var L = foes(); for (var i = 0; i < L.length; i++) { var f = L[i]; if (f.dead || f.dormant || f.passive || f.incap) continue; var dd = Math.sqrt(dist2(s.x, s.z, f.x, f.z)); if (dd < nd) { nd = dd; near = f; } }
    s.near = near; s.nd = nd;
    /* cuerpo a cuerpo de los tres (bayoneta calada, culata y pala): con un enemigo encima, el fusil de cerrojo no alcanza.
       Keller: estocada larga y culatazo; Vetr: estocada corta y empujón; Kryger: golpe de pala y culatazo. */
    if (near && !s.act && s.hp > 0 && !s.stag && now > (s.mcd || 0)) {
      var MEL = { keller: { stab: 2.7, butt: 1.4, cd: 1.1 }, vetr: { stab: 2.4, butt: 1.3, cd: 1.3 }, kryger: { stab: 0, butt: 2.2, cd: 1.5 } }[s.id];
      if (nd < MEL.butt) { s.act = 'butt'; s.actT = 0; s.actD = .7; s.actHit = false; s.mcd = now + MEL.cd; }
      else if (MEL.stab && nd < MEL.stab) { s.act = 'stab'; s.actT = 0; s.actD = s.id === 'keller' ? .8 : .85; s.actHit = false; s.mcd = now + MEL.cd + .2; }
      if (s.act && R() < .25 && now - (s.melSay || -9) > 6) { s.melSay = now; say(s.id, s.id === 'keller' ? '¡Atrás, piedra maldita!' : s.id === 'kryger' ? '¡Fuera, fuera!' : '¡Lo tengo encima!'); }
    }
    /* granada de Keller: sólo con oportunidad (3+ enemigos juntos, a 9-22 m, con línea) y sin silencio */
    if (s.id === 'keller' && s.nades > 0 && !s.act && !SQ.silencio && now > (s.gcd || 0)) {
      var best = null, bn = 0; for (var j = 0; j < L.length; j++) { var c = L[j]; if (c.dead || c.dormant || c.passive || !c.aggro) continue; var cd = Math.sqrt(dist2(s.x, s.z, c.x, c.z)); if (cd < 9 || cd > 22) continue; var n = 0; for (var k = 0; k < L.length; k++) { var o = L[k]; if (!o.dead && !o.dormant && dist2(o.x, o.z, c.x, c.z) < 36) n++; } if (n > bn) { bn = n; best = c; } }
      if (best && bn >= 3 && U.los(s.x, eyeOf(s), s.z, best.x, 1.2, best.z)) { s.act = 'throw'; s.actT = 0; s.actD = 1.1; s.gt = { x: best.x, z: best.z }; s.nades--; s.gcd = now + 12; s.actHit = false; say('keller', '¡Granada! ¡Abajo!'); }
    }
    /* disparo */
    s.engaged = engaged;
    /* decisión de posición según estado */
    var spd = s.spec.sp, st = s.estado, gx = s.x, gz = s.z, face = null;
    var silent = SQ.silencio, mul = silent ? .5 : 1;
    if (s.reloadT > 0) { /* recargando */ }
    if (st === 'puerta') {
      var sc = SQ.scene; if (!sc) { s.estado = 'seguir'; return; }
      var ang = Math.atan2(sc.x - s.x, sc.z - s.z);
      if (s.id === 'vetr') { gx = s.x; gz = s.z; face = ang; s.pose = 'aimdoor'; }
      else if (s.id === 'keller') { var dd2 = Math.sqrt(dist2(s.x, s.z, sc.x, sc.z)); if (dd2 > 2.6) { gx = sc.x - Math.sin(ang) * 2.2; gz = sc.z - Math.cos(ang) * 2.2; spd = 2 * mul; } face = ang; s.pose = dd2 <= 3.2 ? 'shush' : null; }
      else { var dd3 = Math.sqrt(dist2(s.x, s.z, sc.x, sc.z)); if (dd3 > 1.6) { gx = sc.x - Math.sin(ang) * 1.3 + Math.cos(ang) * .8; gz = sc.z - Math.cos(ang) * 1.3 - Math.sin(ang) * .8; spd = 2.2 * mul; } face = ang; s.pose = dd3 < 2.4 ? 'examine' : null; if (dd3 < 2.4 && !sc.said) { sc.said = true; say('kryger', 'Madera por dentro, bronce por fuera. Y alguien empuja del otro lado.'); } }
    } else if (st === 'abrir') {
      var op = SQ.open; if (!op) { s.estado = 'seguir'; return; }
      var an = Math.atan2(op.x - P0.x, op.z - P0.z);
      if (s.id === 'keller') { gx = op.x; gz = op.z; spd = 3.4 * mul; face = an; if (Math.sqrt(dist2(s.x, s.z, op.x, op.z)) < 1.2 && !op.done) { op.done = true; s.hold = 0; emit('task:done', { id: 'keller', kind: 'abrir', x: op.x, z: op.z }); say('keller', 'Despejado. Pasen de a uno.'); s.estado = 'abrir'; s.openT = 0; } if (op.done) { s.openT = (s.openT || 0) + .2; if (s.openT > 5) { s.estado = 'seguir'; SQ.modo = 'seguir'; SQ.open = null; } } }
      else if (s.id === 'vetr') { gx = op.x - Math.sin(an) * 4.5 + Math.cos(an) * 1.6; gz = op.z - Math.cos(an) * 4.5 - Math.sin(an) * 1.6; spd = 3.4 * mul; face = Math.atan2(op.x - s.x, op.z - s.z); s.pose = (!op.done && dist2(s.x, s.z, gx, gz) < 1) ? 'aimdoor' : null; if (op.done && (op.t = op.t + .2) > 6) s.estado = 'seguir'; }
      else { gx = P0.x - Math.sin(an) * 3 - Math.cos(an) * 1.2; gz = P0.z - Math.cos(an) * 3 + Math.sin(an) * 1.2; spd = 3.2 * mul; if (op.done && op.t > 6) s.estado = 'seguir'; }
    } else if (st === 'rodear') {
      var fl = s.fl; if (!fl || !fl.f || fl.f.dead || (SQ.flank && (SQ.flank.t -= .2) < 0)) { s.estado = 'seguir'; s.fl = null; SQ.modo = 'seguir'; return; }
      gx = fl.f.x + Math.sin(fl.a) * fl.r; gz = fl.f.z + Math.cos(fl.a) * fl.r; spd = 3.8 * mul;
      if (!U.walk(gx, gz, .4)) { gx = fl.f.x + Math.sin(fl.a * .8) * fl.r * .8; gz = fl.f.z + Math.cos(fl.a * .8) * fl.r * .8; }
    } else if (st === 'explorar') {
      var ex = s.ex; if (!ex) { s.estado = 'seguir'; return; }
      ex.t += .2;
      if (ex.ph === 0) {
        gx = ex.x; gz = ex.z; spd = 4.6 * (silent ? .5 : 1);
        if (Math.sqrt(dist2(s.x, s.z, ex.x, ex.z)) < 1.6 || ex.t > 25) { ex.ph = 1; ex.at = 0; }
        if (engaged && tg && tg.aggro) { ex.ph = 1; ex.at = 0; say('vetr', '¡Contacto! Retrocedo hacia usted.'); }
      } else if (ex.ph === 1) { ex.at += .2; s.pose = 'scope'; face = Math.atan2(ex.x - s.x + Math.sin(y * 0 + ex.at) * 4, 20); face = (s.yaw + Math.sin(ex.at * 1.3) * .02); if (ex.at > 2.6) { if (!ex.rep) { ex.rep = true; var near2 = foes().filter(function (q) { return !q.dead && Math.hypot(q.x - s.x, q.z - s.z) < 36; }); say('vetr', near2.length ? 'Veo ' + near2.length + ' figuras ahí adelante. Algunas no se mueven.' : 'Despejado hasta donde llego a ver. Huellas frescas, eso sí.'); if (!near2.length) s.mem.huellas++; emit('task:done', { id: 'vetr', kind: 'explorar', x: ex.x, z: ex.z, seen: near2.length }); } ex.ph = 2; } }
      else { gx = P0.x + fx * 3 + rx * 2.2; gz = P0.z + fz * 3 + rz * 2.2; spd = 4.8; if (dP < 6) { s.estado = 'seguir'; s.ex = null; say('vetr', 'De vuelta, mi teniente.'); } }
    } else if (st === 'tarea') {
      var tk = s.task; if (!tk) { s.estado = 'seguir'; return; }
      var dT = Math.sqrt(dist2(s.x, s.z, tk.tx, tk.tz));
      if (dT > 1.4 && !tk.started) { gx = tk.tx; gz = tk.tz; spd = 3.4 * mul; }
      else {
        tk.started = true; gx = s.x; gz = s.z; face = Math.atan2(tk.tx - s.x, tk.tz - s.z);
        if (near && nd < 7 && near.aggro) { tk.pause = 1; if (!tk.said) { tk.said = 1; say(s.id, '¡Enemigos! Me detengo hasta que despejen.'); } }
        else { tk.pause = 0; tk.p += .2 / taskNeed(s); }
        if (s.herido && !tk.sH) { tk.sH = 1; say(s.id, 'Con el brazo así tardaré el doble...'); }
        if (tk.p >= 1) {
          var done = tk; s.task = null; s.estado = SQ.modo === 'alto' ? 'alto' : 'seguir'; if (s.bar) s.bar.sp.visible = false; s.confianza = Math.min(1, s.confianza + .02);
          say(s.id, { mecanismo: 'Listo. El mecanismo cede.', escombros: 'Paso libre. Con cuidado al pisar.', compuerta: 'Compuerta suelta. Ya puede pasar.', vigilar: 'Sin novedad.' }[done.kind] || 'Hecho.');
          emit('task:done', { id: s.id, kind: done.kind, target: done.target, x: done.tx, z: done.tz }); try { if (done.target && done.target.onDone) done.target.onDone(s); } catch (e) { }
        }
      }
    } else if (st === 'alto') { gx = s.x; gz = s.z; face = tg ? Math.atan2(tg.x - s.x, tg.z - s.z) : null; s.look = Math.sin(now * .5 + s.t) * .5; }
    else if (st === 'perdido') { gx = s.x; gz = s.z; s.pose = 'stop'; if (dP < 11) { s.estado = 'seguir'; s.contacto = true; s.mem.abandonado++; say('vetr', 'Teniente. Menos mal. Estaba por salir a buscarlo.'); } }
    else if (st === 'aislado') { gx = s.x; gz = s.z; }
    else {   /* seguir: formación abierta */
      var fwd = 3.2, side = -1.6, big = 0;
      if (s.id === 'keller') { if (s.narrow || nar >= 2) { fwd = 5.2; side = 0; } else { fwd = 3.4; side = -1.7; } }
      else if (s.id === 'vetr') { fwd = 6.5 + Math.sin(now * .15 + 1) * 2.5; side = 2.4; if (s.fatiga > .7) fwd = 3; if (s.aviso > 0) fwd = 3.5; }
      else { fwd = -3.2; side = -.9; if (s.stress > .6) { fwd = -1.8; } }
      var still = pv < .25;
      if (still) { fwd *= .65; side *= 1.1; }
      var ox = fx * fwd + rx * side, oz = fz * fwd + rz * side;
      gx = P0.x + ox; gz = P0.z + oz;
      if (!U.walk(gx, gz, .4)) { gx = P0.x + ox * .5; gz = P0.z + oz * .5; if (!U.walk(gx, gz, .4)) { gx = P0.x; gz = P0.z; } }
      spd = Math.max(s.spec.sp * .8, pv * 1.12);
      var dg = Math.sqrt(dist2(s.x, s.z, gx, gz)); if (dg > 9) spd = 6.2; else if (dg < 1.1) spd = 0;
      if (silent) spd = Math.min(spd, 2.0);
      if (s.id === 'vetr') {
        if (dP > 20 && s.estado === 'seguir') { s.estado = 'perdido'; s.contacto = false; s.moral = Math.max(0, s.moral - .1); say('vetr', '¿Mi teniente? Perdí el contacto. Me quedo quieto.'); }
        else if (dP > 13 && now - (s.callT || 0) > 12) { s.callT = now; var Kk = get('keller'); if (Kk && Kk.hp > 0) say('keller', 'Vetr, ¡vuelva aquí! No se separe.'); s.volver = true; }
        if (s.volver) { gx = P0.x + fx * 2 + rx * 2; gz = P0.z + fz * 2 + rz * 2; spd = 5; if (dP < 7) s.volver = false; }
      }
      /* si se atasca lejos del jugador, se recoloca detrás de él */
      if (s.stuck > 3 && dP > 12) { var bx = P0.x - fx * 3, bz = P0.z - fz * 3; if (U.walk(bx, bz, .4)) { s.x = bx; s.z = bz; } s.stuck = 0; }
      /* levantar caídos (Keller o quien esté libre) */
      var fallen = null; SQ.list.forEach(function (q) { if (q !== s && q.estado === 'caido' && !fallen) fallen = q; });
      if (fallen && (s.id === 'keller' || !get('keller') || get('keller').estado === 'caido') && !(near && nd < 9)) { s.estado = 'revivir'; s.rv = fallen; s.rvT = 0; say(s.id, 'Aguanta, ' + fallen.spec.name + '. Voy.'); }
      /* dar por perdido al que le han faltado: memoria */
    }
    if (s.estado === 'revivir') {
      var rv = s.rv; if (!rv || rv.estado !== 'caido') { s.estado = 'seguir'; }
      else { var dr = Math.sqrt(dist2(s.x, s.z, rv.x, rv.z)); gx = rv.x; gz = rv.z; spd = 4.4; if (dr < 1.4) { gx = s.x; gz = s.z; s.rvT += .2; s.pose = 'revive'; if (s.rvT > 3.5) { rv.estado = 'seguir'; rv.hp = rv.hpMax * .4; rv.herido = true; s.estado = 'seguir'; s.mem.salvado++; say(s.id, 'Arriba. Camina, muchacho.'); } } if (near && nd < 5) { s.estado = 'seguir'; } }
    }
    /* sobre el campo de tiro: si combate, ajustar */
    if (engaged && s.act == null && s.reloadT <= 0) {
      face = Math.atan2(tg.x - s.x, tg.z - s.z);
      if (s.id === 'vetr' && Math.sqrt(dist2(s.x, s.z, tg.x, tg.z)) < 12 && s.estado !== 'explorar' && s.estado !== 'tarea') { gx = s.x - Math.sin(face) * 3; gz = s.z - Math.cos(face) * 3; spd = 4.4; }   /* dispara y retrocede */
      if (s.id === 'keller' && s.estado === 'seguir' && Math.sqrt(dist2(s.x, s.z, tg.x, tg.z)) > 14 && dP < 9) { gx = s.x + Math.sin(face) * 3; gz = s.z + Math.cos(face) * 3; spd = 2.6; }
    }
    s.gx = gx; s.gz = gz; s.spd = spd; s.faceT = face; s.wantFace = face;
    if (s.estado !== st && s.estado !== 'seguir') { }
  }
  /* estado visible de cara al exterior */
  function publicState(s) { if (s.estado === 'seguir' && s.engaged) return 'combate'; if (s.estado === 'alto' && s.engaged) return 'combate'; return s.estado; }

  function moveSoldier(s, dt) {
    U._y = s.y; try { moveSoldier2(s, dt); } finally { U._y = undefined; }
  }
  function moveSoldier2(s, dt) {
    var dx = s.gx - s.x, dz = s.gz - s.z, d = Math.hypot(dx, dz), sp = s.spd || 0, silent = SQ.silencio, tiredK = 1 - s.fatiga * .25 - (s.herido ? .15 : 0);
    s.stag = Math.max(0, (s.stag || 0) - dt);
    if (s.kx) { var nx = s.x + s.kx * dt * 3, nz = s.z + s.kz * dt * 3; if (U.walk(nx, nz, .35)) { s.x = nx; s.z = nz; } s.kx *= .9; s.kz *= .9; if (Math.abs(s.kx) + Math.abs(s.kz) < .05) s.kx = s.kz = 0; }
    var ready = s.estado !== 'caido' && s.estado !== 'atrapado' && !(s.act === 'stab' || s.act === 'shove' || s.act === 'butt' || s.act === 'throw' || (s.reloadT > 0 && s.reloadT > 2.2)) && !(s.stag > 0);
    if (ready && d > .3 && sp > .1) {
      var v = Math.min(sp * tiredK, d * 3.2); var nx2 = s.x + dx / d * v * dt, nz2 = s.z + dz / d * v * dt;
      if (U.walk(nx2, nz2, .35)) { s.x = nx2; s.z = nz2; s.stuck = Math.max(0, s.stuck - dt); }
      else if (U.walk(nx2, s.z, .35)) { s.x = nx2; s.stuck += dt * .5; } else if (U.walk(s.x, nz2, .35)) { s.z = nz2; s.stuck += dt * .5; } else s.stuck += dt;
      s.v = U.lerp(s.v, v, Math.min(1, dt * 6)); s.mface = Math.atan2(dx, dz);
    } else s.v = U.lerp(s.v, 0, Math.min(1, dt * 8));
    /* separación entre soldados y del jugador */
    var P0 = U.pl(), oth = SQ.list.concat([{ x: P0.x, z: P0.z, hp: 1 }]);
    for (var i = 0; i < oth.length; i++) { var o = oth[i]; if (o === s) continue; var ddx = s.x - o.x, ddz = s.z - o.z, dd = Math.hypot(ddx, ddz); if (dd < 1.1 && dd > .001) { var pu = (1.1 - dd) * .5; if (U.walk(s.x + ddx / dd * pu, s.z + ddz / dd * pu, .3)) { s.x += ddx / dd * pu; s.z += ddz / dd * pu; } } }
    try { if (KD.W && KD.W.push) { var pp = { x: s.x, y: s.y, z: s.z }; KD.W.push(pp, .35); if (U.walk(pp.x, pp.z, .3)) { s.x = pp.x; s.z = pp.z; } } } catch (e) { }
    s.y = U.lerp(s.y, U.gY(s.x, s.z, s.y + .6), Math.min(1, dt * 12));
    /* orientación */
    var want = s.faceT !== null && s.faceT !== undefined ? s.faceT : (s.v > .4 && s.mface !== undefined ? s.mface : s.yaw);
    if (s.act === 'stab' || s.act === 'shove' || s.act === 'butt') { if (s.near) want = Math.atan2(s.near.x - s.x, s.near.z - s.z); }
    s.yaw += U.angd(s.yaw, want) * Math.min(1, dt * (s.engaged ? 10 : 6));
    /* paso de acción */
    if (s.act) {
      s.actT += dt; s.actK = s.actT / s.actD;
      if (s.act === 'stab' && !s.actHit && s.actK > .45) {
        s.actHit = true; var f = s.near; if (f && !f.dead && KD.FOE && KD.FOE.meleeHit) { KD.FOE.meleeHit(f, { kind: 'bayoneta', dmg: s.id === 'keller' ? 34 : 28, by: s.id, x: s.x, z: s.z, aimJoint: R() < (SQ.knowsJoints ? .7 : .4), reach: s.id === 'keller' ? 2.8 : 2.5 }); KD.hear(s.x, s.z, .25, s.id); }
      }
      if (s.act === 'shove' && !s.actHit && s.actK > .4) { s.actHit = true; var f2 = s.near; if (f2 && !f2.dead && KD.FOE && KD.FOE.meleeHit) { KD.FOE.meleeHit(f2, { kind: 'empujon', dmg: 4, by: s.id, x: s.x, z: s.z, reach: 2.4, push: 2.4 }); KD.hear(s.x, s.z, .2, s.id); } }
      if (s.act === 'butt' && !s.actHit && s.actK > .45) { s.actHit = true; var f3 = s.near; if (f3 && !f3.dead && KD.FOE && KD.FOE.meleeHit) { KD.FOE.meleeHit(f3, { kind: s.id === 'kryger' ? 'pala' : 'culatazo', dmg: s.id === 'kryger' ? 22 : 14, by: s.id, x: s.x, z: s.z, reach: 2.3, push: 1.8 }); KD.hear(s.x, s.z, .25, s.id); } }
      if (s.act === 'throw' && !s.actHit && s.actK > .55) { s.actHit = true; throwNade(s); }
      if (s.actK >= 1) { s.act = null; s.actT = 0; }
    } else if (s.engaged && s.tgt && s.hp > 0 && s.estado !== 'caido') {
      /* apuntar y disparar con fusil de cerrojo: 1,3 a 2,2 s entre tiros */
      var tg = s.tgt, aimed = Math.abs(U.angd(s.yaw, Math.atan2(tg.x - s.x, tg.z - s.z))) < .22;
      s.fireT -= dt;
      if (s.reloadT > 0) { s.reloadT -= dt; if (s.reloadT <= 0) { s.mag = 5; } }
      else if (s.mag <= 0) { s.reloadT = 2.6; KD.hear(s.x, s.z, .45, s.id); if (R() < .4) say(s.id, 'Recargo. Cúbranme.'); }
      else if (s.fireT <= 0 && aimed && !s.stag) { fireAt(s, tg); s.fireT = (s.id === 'vetr' ? 1.35 : 1.6) + R() * .7 + s.fatiga * .4 + (s.arma.indexOf('pistola') >= 0 ? -.6 : 0); }
    } else if (s.reloadT > 0) { s.reloadT -= dt; if (s.reloadT <= 0) s.mag = 5; }
    if (s.recoil) s.recoil = Math.max(0, s.recoil - dt * 5);
    if (s.boltT > 0) { s.boltT = Math.max(0, s.boltT - dt); if (s.boltT < .75 && !s.boltSnd && s.boltT > .5) { s.boltSnd = 1; try { if (typeof tn18 === 'function') tn18('square', 1400, 900, .03, .012); } catch (e) { } } if (s.boltT === 0) s.boltSnd = 0; }
  }
  function throwNade(s) {
    var tgp = s.gt || { x: s.x + Math.sin(s.yaw) * 14, z: s.z + Math.cos(s.yaw) * 14 }, m = new T3.Mesh(new T3.SphereGeometry(.1, 6, 4), new T3.MeshLambertMaterial({ color: 0x3a4030 }));
    m.position.set(s.x, s.y + 1.6, s.z); scene.add(m);
    (SQ._nades = SQ._nades || []).push({ m: m, sx: s.x, sz: s.z, sy: s.y + 1.6, tx: tgp.x, tz: tgp.z, t: 0, T: .9 + Math.hypot(tgp.x - s.x, tgp.z - s.z) * .03, by: s.id });
  }
  function nadeTick(dt) {
    var L = SQ._nades; if (!L) return;
    for (var i = L.length - 1; i >= 0; i--) {
      var n = L[i]; n.t += dt; var k = Math.min(1, n.t / n.T); n.m.position.set(n.sx + (n.tx - n.sx) * k, n.sy + (U.gY(n.tx, n.tz) + .1 - n.sy) * k + Math.sin(k * Math.PI) * 3.2, n.sz + (n.tz - n.sz) * k); n.m.rotation.x += dt * 12;
      if (k >= 1) {
        scene.remove(n.m); n.m.geometry.dispose(); n.m.material.dispose(); L.splice(i, 1); var gy = U.gY(n.tx, n.tz);
        U.burst(n.tx, gy + .6, n.tz, 0xff7722, 18, .6, 8); U.burst(n.tx, gy + .6, n.tz, 0x777777, 10, 1, 4); U.snd(55, .5, 'sawtooth', .16);
        try { if (KD.W && KD.W.dust) KD.W.dust(n.tx, n.tz, 1.2); } catch (e) { }
        if (KD.FOE && KD.FOE.blast) KD.FOE.blast(n.tx, gy + .5, n.tz, 6.5, 120, n.by); KD.hear(n.tx, n.tz, 1.8, n.by);
      }
    }
  }

  /* ------------------------------------------------------------------ animación */
  SQ._animar = function (s, dt, pose) { SQ._pose = pose; try { animate(s, dt); } finally { SQ._pose = null; } };   /* láminas de prueba: anima un soldado en una pose fija */
  function chooseAnim(s) {
    if (SQ._pose) return SQ._pose;
    var st = s.estado, v = s.v;
    if (st === 'caido') return (s.dieT || 0) < .55 ? 'collapse' : 'lie'; if (st === 'atrapado') return 'pinned';
    if (s.act === 'stab') return 'stab'; if (s.act === 'shove') return 'shove'; if (s.act === 'butt') return 'butt'; if (s.act === 'throw') return 'throwG';
    if (st === 'tarea' && s.task && s.task.started && !s.task.pause) return s.task.kind === 'mecanismo' ? 'crank' : 'kneelWork';
    if (st === 'revivir' && s.pose === 'revive') return 'revive';
    if (s.hit > 0) return 'hit';
    if (s.reloadT > 0 && !s.act) return v > 1.2 ? 'reloadW' : 'reload';
    if (s.engaged && s.tgt && !s.act && v < 1.4) { return (s.id === 'vetr' || s.fatiga > .55 || SQ.silencio) ? 'crouchAim' : 'aim'; }
    if (s.engaged && s.tgt && !s.act && v <= 4.2) return 'advAim';
    if (s.engaged && v > 4.2) return 'advance';
    if (st === 'aislado') return 'idle';
    if (s.pose === 'aimdoor') return 'aim';
    if (s.pose && v < 1) { var p = s.pose; if (PZ[p]) return p; }
    if (v > 1.2) { if (SQ.silencio) return 'sneak'; return v > 4.2 ? 'run' : 'walk'; }
    if (s.fatiga > .7) return 'tired';
    if (SQ.silencio) return 'sneak';
    if (s.chatting) return s.chatting;
    return pv < .25 && s.estado === 'seguir' && !s.engaged ? 'relax' : 'idle';
  }
  /* gestos de mando del sargento (squadAnim21 de Varesk XXI): señala al contacto, «¡adelante!» al correr y
     puño en alto al frenar; solo el brazo izquierdo, el derecho sigue con el fusil */
  function gestures(s, p, dt) {
    if (s.id !== 'keller' || s.estado === 'caido' || s.estado === 'atrapado' || s.act) { s.gk = ''; s.gt = 0; return null; }
    var eng = !!(s.engaged && s.tgt), run = p === 'run' || p === 'advance';
    s.runT = run ? (s.runT || 0) + dt : 0;
    if (eng && !s.gEng && s.gk !== 'point') { s.gk = 'point'; s.gt = 1.4; }
    if (s.gRun && !run && !eng && s.gk === '' && p !== 'walk') { s.gk = 'halt'; s.gt = 1.3; }
    s.gc = (s.gc === undefined ? 6 : s.gc) - dt;
    if (run && s.runT > 1 && !eng && s.gc <= 0 && s.gk === '') { s.gk = 'wave'; s.gt = 1.6; s.gc = 8 + R() * 6; }
    s.gEng = eng; if (run && s.runT > 1.2) s.gRun = true; else if (!run && p !== 'walk') s.gRun = false;
    if (!(s.gk && s.gt > 0)) { s.gk = ''; return null; }
    if (p === 'reload' || p === 'reloadW' || p === 'hit' || p === 'collapse') { s.gt -= dt; return null; }
    s.gt -= dt; var D = s.gk === 'wave' ? 1.6 : s.gk === 'halt' ? 1.3 : 1.4, q = 1 - Math.max(0, s.gt) / D;
    if (s.gk === 'wave') return { AL: -2.7 + Math.max(0, Math.sin(q * Math.PI * 2.5)) * 1.3, EL: -.25, ALY: -.15, HY: -.5 };
    if (s.gk === 'halt') return { AL: -2.95, EL: -1.55, ALY: -.35 };
    return { AL: -1.6, EL: 0, ALY: -.25 };
  }
  var LOCO_ACT = { idle: 'idle', relax: 'idle', tired: 'idle', walk: 'walk', run: 'run', sneak: 'crouch', advance: 'crouch', aim: 'aim', crouchAim: 'crouchaim', advAim: 'aim', reload: 'crouch', reloadW: 'walk' };
  /* al volver a las poses propias se deshace lo que LOCO50 deja fuera de applyPose (cadera, torso, giro lateral, arma) */
  function restoreRig(s) {
    var u = s.u, r = s.rest; u.l1.position.y = r.l1y; u.l1.position.z = r.l1z; u.l2.position.y = r.l2y; u.l2.position.z = r.l2z; u.b.position.z = r.bz;
    u.l1.rotation.z = u.l2.rotation.z = 0; u.b.rotation.y = 0; u.ch.rotation.set(0, 0, 0); u.hd.rotation.z = 0; u.aR.rotation.z = u.aL.rotation.z = 0; u.mR.rotation.set(0, 0, 0); u.mL.rotation.set(0, 0, 0);
    if (s.wp && r.wpP) { if (s.wp.parent !== u.mR) u.mR.add(s.wp); s.wp.position.copy(r.wpP); s.wp.quaternion.copy(r.wpQ); }
  }
  function useLoco(s, p) {
    if (s.noLoco || !LOCO_ACT[p] || !s.engine || typeof npcAnim11 !== 'function' || !window.LOCO50) return false;
    if (s.estado === 'caido' || s.estado === 'atrapado' || s.act) return false;
    if (s.u && s.u.mR && s.wp && s.wp.parent !== s.u.mR && s.wp.parent !== s.u.mL) return false;
    return true;
  }
  /* pose de las manos según lo que hace el soldado (PRAGA_UNIFORME.setHandPose; si no hay biblioteca no hace nada) */
  var AIMISH = { aim: 1, crouchAim: 1, advAim: 1, reload: 1, reloadW: 1, walk: 1, run: 1, advance: 1, sneak: 1, idle: 1, relax: 0, tired: 1, hit: 1, scope: 1 };
  function handsFor(s, p) {
    var PUn = window.PRAGA_UNIFORME; if (!PUn || !s.u.manos) return;
    var gunR = !!(s.wp && s.wp.parent === s.u.mR), rp = 'relax', lp = 'relax';
    if (gunR) { rp = p === 'butt' || p === 'stab' || p === 'shove' ? 'fist' : 'grip'; lp = AIMISH[p] ? 'grip' : 'relax'; }
    if (p === 'throwG') { rp = 'fist'; } if (p === 'shush' || p === 'point') lp = 'point'; if (p === 'stop' || p === 'listen' || p === 'whistle') lp = 'open'; if (p === 'whistle') lp = 'fist';
    if (s.gk === 'wave' || s.gk === 'halt') lp = 'open'; if (p === 'collapse' || p === 'lie' || p === 'pinned') { rp = lp = 'open'; }
    var key = rp + lp; if (s._hk === key) return; s._hk = key; PUn.setHandPose(s.u, 'der', rp); PUn.setHandPose(s.u, 'izq', lp);
  }
  function animate(s, dt) {
    s.t += dt; if (s.estado === 'caido') s.dieT = (s.dieT || 0) + dt; else s.dieT = 0;
    var p = chooseAnim(s), o = PZ[p](s, s.t);
    if (s.hit > 0) s.hit -= dt;
    if (s.recoil && p !== 'aim' && p !== 'crouchAim' && p !== 'advAim') { o = Object.assign({}, o, { BX: (o.BX || 0) - .1 * s.recoil, AR: (o.AR || 0) - .12 * s.recoil, HX: (o.HX || 0) - .06 * s.recoil }); }
    var gs = gestures(s, p, dt); if (gs) o = Object.assign({}, o, gs);
    handsFor(s, p);
    /* locomoción del motor v50 (LOCO50 + LOCO2): pies anclados al suelo, tobillo, talón y punta, peso, fusil empuñado
       con IK. Se usa para andar, correr, apuntar, agacharse y recargar; las acciones propias (bayoneta, culatazo,
       granada, caída, tareas) siguen con las poses de la escuadra. */
    if (useLoco(s, p)) {
      s.g.position.set(s.x, s.y, s.z); s.g.rotation.y = s.yaw; s.g.rotation.x = 0;
      s.u.mR.rotation.set(0, 0, 0); s.u.mL.rotation.set(0, 0, 0);   /* el solver de LOCO50 calcula el fusil con la muñeca en neutro */
      if (!s.n11) { var u0 = s.u; s.rest = { l1y: u0.l1.position.y, l1z: u0.l1.position.z, l2y: u0.l2.position.y, l2z: u0.l2.position.z, bz: u0.b.position.z, wpP: s.wp ? s.wp.position.clone() : null, wpQ: s.wp ? s.wp.quaternion.clone() : null }; }
      var n = s.n11 || (s.n11 = { u: s.u, g: s.g, t: 0, act: 'idle', lv: 22, name: s.name, vx: 0, vz: 0, kd: s });
      n.act = LOCO_ACT[p]; n.tg = s.engaged ? s.tgt : null; n.tgt = null; n.cov = p === 'crouchAim' ? 1 : null;
      if (p === 'reload' || p === 'reloadW') { if (!s.locoRl && window.LOCO50) { s.locoRl = true; try { LOCO50.setMode(n, 'reload', { dur: 2.5 }); } catch (e) { } } }
      else s.locoRl = false;
      try { npcAnim11(n, dt); s.lastLoco = true; }
      catch (e) { s.noLoco = true; }
      if (window.PRAGA_UNIFORME) window.PRAGA_UNIFORME.alignGrip(s.u, s.wp);
      if (gs) { var u = s.u, k2 = Math.min(1, dt * 10); u.aL.rotation.x += (gs.AL - u.aL.rotation.x) * k2; u.aL.rotation.y += ((gs.ALY || 0) - u.aL.rotation.y) * k2; u.eL.rotation.x += ((gs.EL || 0) - u.eL.rotation.x) * k2; }
      s.pose2 = p; if (s.lookT -= dt, s.lookT <= 0) { s.lookT = 1.5 + R() * 3; s.look = (R() - .5) * .9; }
      return;
    }
    if (s.lastLoco && s.rest) { s.lastLoco = false; restoreRig(s); }
    var bk = p === 'stab' || p === 'shove' || p === 'butt' ? 18 : p === 'hit' || p === 'collapse' ? 14 : p === 'aim' || p === 'crouchAim' || p === 'advAim' ? 10 : 7;
    if (s.uni && s.wp && s.wp.parent === s.u.mR) { var bo2 = (p === 'aim' || p === 'crouchAim') ? boltK(s) : 0; o = Object.assign({}, o, { WRX: (o.WRX || 0) + GRIPW + bo2 * .35, WRY: (o.WRY || 0) + bo2 * .8 }); }   /* muñeca: endereza el cañón y pronación al tirar del cerrojo */
    U.applyPose(s.g, s.u, o, Math.min(1, dt * bk), s);
    if (window.PRAGA_UNIFORME) window.PRAGA_UNIFORME.alignGrip(s.u, s.wp);
    s.g.position.set(s.x, s.y + (p === 'lie' || p === 'pinned' ? .2 : 0), s.z); s.g.rotation.y = s.yaw;
    s.pose2 = p;
    if (s.lookT -= dt, s.lookT <= 0) { s.lookT = 1.5 + R() * 3; s.look = (R() - .5) * .9; }
  }

  /* ------------------------------------------------------------------ charla ambiente y memoria */
  function chat(dt) {
    chatT -= dt; if (chatT > 0) return; chatT = 16 + R() * 12;
    var up = SQ.list.filter(function (s) { return s.hp > 0 && s.estado !== 'atrapado'; }); if (up.length < 2) return;
    /* primero lo que el teniente ignoró */
    var K = get('keller'), Y = get('kryger'), V = get('vetr');
    if (Y && Y.hp > 0 && Y.mem.silencioRoto > 0) { Y.mem.silencioRoto = 0; say('kryger', 'Teniente, dijo silencio. Y después disparamos. Lo digo sin ánimo de ofender.'); return; }
    if (V && V.hp > 0 && V.mem.avisoIgnorado > 0) { V.mem.avisoIgnorado = 0; say('vetr', 'Le avisé de las huellas, mi teniente. Solo lo recuerdo.'); return; }
    if (V && V.hp > 0 && V.mem.abandonado > 0) { V.mem.abandonado = 0; say('vetr', 'Me dejó un buen rato atrás, mi teniente. No lo olvido... pero lo entiendo.'); return; }
    if (K && K.hp > 0 && K.mem.ordenRiesgo > 0) { K.mem.ordenRiesgo = 0; say('keller', 'Teniente, la próxima orden de esas, avíseme antes. Mi madre quiere nietos.'); return; }
    if (Y && Y.hp > 0 && Y.mem.salvado > 0) { Y.mem.salvado = 0; say('kryger', 'Gracias por sacarme de ahí, mi teniente. Le debo una pala nueva.'); return; }
    var pair = CHAT.filter(function (c) { var a = get(c[0]), b = get(c[2]); return a && b && a.hp > 0 && b.hp > 0 && a.estado !== 'atrapado' && b.estado !== 'atrapado'; });
    if (!pair.length) return; var c = pair[(R() * pair.length) | 0]; say(c[0], c[1]); var sb = get(c[0]), sb2 = get(c[2]);
    sb.chatting = 'point'; setTimeout(function () { sb.chatting = null; }, 2500); setTimeout(function () { say(c[2], c[3]); sb2.chatting = 'relax'; setTimeout(function () { sb2.chatting = null; }, 2000); }, 2800);
  }

  /* ================================================================== INTERFAZ: órdenes */
  var radial = null, btns = null, radOpen = false;
  var OPTS = [['seguir', 'SEGUIR'], ['alto', 'ALTO'], ['silencio', 'SILENCIO'], ['fuego', 'FUEGO'], ['abrir', 'ABRIR'], ['rodear', 'RODEAR'], ['explorar', 'EXPLORAR']];
  function buildRadial() {
    radial = document.createElement('div'); radial.id = 'kdrad'; var rad = 118;
    OPTS.forEach(function (o, i) {
      var a = -Math.PI / 2 + i * Math.PI * 2 / OPTS.length, d = document.createElement('div'); d.className = 'o'; d.dataset.k = o[0]; d.style.left = Math.cos(a) * rad + 'px'; d.style.top = Math.sin(a) * rad + 'px'; d.textContent = (i + 1) + ' ' + o[1];
      var h = function (e) { SQ.order(o[0]); SQ.menu(false); if (e.preventDefault) e.preventDefault(); e.stopPropagation(); };
      d.addEventListener('touchstart', h, { passive: false }); d.addEventListener('click', h); radial.appendChild(d);
    });
    var c = document.createElement('div'); c.className = 'c'; c.id = 'kdradc'; c.textContent = 'ÓRDENES'; radial.appendChild(c); document.body.appendChild(radial);
  }
  SQ.menu = function (v) {
    ensureUI(); radOpen = v === undefined ? !radOpen : !!v; radial.style.display = radOpen ? 'block' : 'none';
    if (radOpen) { var tx = 'ÓRDENES · ' + (SQ.silencio ? 'SILENCIO ' : '') + SQ.list.map(function (s) { return s.id.slice(0, 2) + ':' + Math.round(s.hp / s.hpMax * 100) + '%'; }).join(' '); document.getElementById('kdradc').textContent = tx; try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } }
  };
  function buildButtons() {
    var tc = document.getElementById('tc'); btns = [];
    var defs = [['ESCU', 178, 76, function () { SQ.menu(); }], ['SIL', 230, 76, function () { SQ.order('silencio'); }], ['FUE', 282, 76, function () { SQ.order('fuego'); }]];
    defs.forEach(function (d) {
      var b = document.createElement('div'); b.className = 't kdb'; b.textContent = d[0]; b.style.left = d[1] + 'px'; b.style.bottom = d[2] + 'px';
      b.addEventListener('touchstart', function (e) { d[3](); e.preventDefault(); e.stopPropagation(); }, { passive: false }); b.addEventListener('click', function () { d[3](); });
      (tc || document.body).appendChild(b); btns.push(b);
    });
  }
  function showButtons(v) { ensureUI(); btns.forEach(function (b) { b.style.display = v ? 'flex' : 'none'; }); }
  addEventListener('keydown', function (e) {
    if (!active || typeof playing === 'undefined' || !playing) return;
    if (e.code === 'KeyO') { SQ.menu(); e.preventDefault(); return; }
    if (radOpen) { var m = /^Digit([1-7])$/.exec(e.code); if (m) { SQ.order(OPTS[+m[1] - 1][0]); SQ.menu(false); e.preventDefault(); } if (e.code === 'Escape') SQ.menu(false); }
  });

  /* ================================================================== TICK */
  var interT = 0, freeT = 0;
  SQ.tick = function (dt) {
    if (!SQ.list.length) return; var t0 = performance.now(); dt = Math.min(dt, .1); now += dt; initOnce();
    var P0 = U.pl(); if (!lastP) lastP = { x: P0.x, z: P0.z }; var sp = Math.hypot(P0.x - lastP.x, P0.z - lastP.z) / Math.max(dt, 1e-3); lastP.x = P0.x; lastP.z = P0.z; pv = U.lerp(pv, Math.min(sp, 10), Math.min(1, dt * 5));
    idleT = pv < .25 ? idleT + dt : 0;
    /* IA escalonada: un soldado por 1/15 s (cada uno decide a 5 Hz) */
    thinkRR += dt; if (thinkRR > .066) { thinkRR = 0; var s0 = SQ.list[ambT % SQ.list.length]; ambT++; try { think(s0, .2); } catch (e) { if (!SQ._err) { SQ._err = 1; console.error('KD.SQ think', e); } } }
    var lead = null, bl = -1e9, fx = -Math.sin(U.yaw()), fz = -Math.cos(U.yaw());
    for (var i = 0; i < SQ.list.length; i++) {
      var s = SQ.list[i]; s.aviso = Math.max(0, s.aviso - dt); s.estado === 'caido' || s.estado === 'atrapado' ? 0 : 0;
      moveSoldier(s, dt); animate(s, dt); if (s.m && s.m.piel) { try { s.m.piel.tick(s.wp, dt, s.lastLoco, s.act ? /stab|butt|shove/.test(s.act) : !s._hk || /grip$/.test(s._hk)); } catch (e) { if (!SQ._errP) { SQ._errP = 1; console.error('KD.PJ piel', e); } } } s.publico = publicState(s);
      /* estados externos accesibles según el contrato */
      var pe = s.estado; s._pe = pe;
      if (s.estado === 'atrapado') { s.trapT = (s.trapT || 0) + dt; if (s.trapT > 8 && now - (s.callT2 || 0) > 14) { s.callT2 = now; say(s.id, '¡Sáquenme de aquí! ¡No siento las piernas!'); } }
      if (s.estado === 'caido') s.down += dt;
      if (s.estado === 'perdido' && s.id === 'vetr') s.mem.abandonado += dt > 0 ? 0 : 0;
      if (s.bar && s.estado === 'tarea' && s.task) drawBar(s, s.task.p); else if (s.bar && s.bar.sp.visible && s.estado !== 'tarea') s.bar.sp.visible = false;
      var ahead = (s.x - P0.x) * fx + (s.z - P0.z) * fz; if (s.hp > 0 && ahead > bl && Math.hypot(s.x - P0.x, s.z - P0.z) < 20) { bl = ahead; lead = s; }
      var ld = s.u.b.position; s.glow.material.opacity = .9 + Math.sin(now * 7 + i) * .1;
    }
    /* quien se queda lejos del jugador (perdido) cuenta como abandonado si pasa mucho tiempo */
    var V = get('vetr'); if (V && V.estado === 'perdido') { V.lostT = (V.lostT || 0) + dt; if (V.lostT > 25 && !V.lostCnt) { V.lostCnt = 1; V.mem.abandonado++; } } else if (V) { V.lostT = 0; V.lostCnt = 0; }
    /* luz compartida: sigue la lámpara del que va delante */
    if (lead && light) { var tx = lead.x + Math.cos(lead.yaw) * .8 * lead.sc, tz = lead.z - Math.sin(lead.yaw) * .8 * lead.sc, ty = lead.y + .7 * lead.sc; light.position.x = U.lerp(light.position.x, tx, Math.min(1, dt * 8)); light.position.y = U.lerp(light.position.y, ty, Math.min(1, dt * 8)); light.position.z = U.lerp(light.position.z, tz, Math.min(1, dt * 8)); light.intensity = U.lerp(light.intensity, SQ.silencio ? .06 : .1, Math.min(1, dt * 3)); } else if (light) light.intensity = 0;
    nadeTick(dt); U.tracerTick(dt);
    if (idleT > 7 && !SQ.list.some(function (s) { return s.engaged; }) && !SQ.focusActive) chat(dt); else chatT = Math.max(chatT, 6);
    /* la orden de fuego caduca */
    if (SQ.focus && (SQ.focus.dead || (SQ.focus.focusT -= dt) <= 0)) SQ.focus = null;
    /* liberar a un compañero atrapado: el jugador junto a él + E (3 s) */
    freeT = freeT > 0 ? freeT - dt * 0 : 0;
    var tr = SQ.list.filter(function (s) { return s.estado === 'atrapado' || s.estado === 'caido'; }), pg = document.getElementById('kdprog');
    if (tr.length && typeof keys !== 'undefined' && keys.KeyE) {
      var q = tr.filter(function (s) { return Math.hypot(s.x - P0.x, s.z - P0.z) < 2.6; })[0];
      if (q) { SQ.freeP = (SQ.freeP || 0) + dt / (q.estado === 'atrapado' ? 3 : 2.2); pg.style.display = 'block'; pg.firstChild.style.width = Math.min(100, SQ.freeP * 100) + '%'; if (SQ.freeP >= 1) { SQ.freeP = 0; pg.style.display = 'none'; if (q.estado === 'atrapado') SQ.trap(q.id, false); else { q.estado = 'seguir'; q.hp = q.hpMax * .4; q.herido = true; say(q.id, 'Gracias... sigo en pie.'); } } }
      else { SQ.freeP = 0; pg.style.display = 'none'; }
    } else if (SQ.freeP) { SQ.freeP = 0; pg.style.display = 'none'; }
    var ms = performance.now() - t0; SQ.perf.ms = SQ.perf.ms * .95 + ms * .05; SQ.perf.max = Math.max(SQ.perf.max * .998, ms); SQ.perf.n++;
  };
  /* memoria: el jugador rompe el silencio / ignora un aviso */
  SQ.noteShot = function () {
    if (SQ.silencio) { SQ.list.forEach(function (s) { if (s.hp > 0) { s.mem.silencioRoto++; s.confianza = Math.max(0, s.confianza - .02); } }); }
    var V = get('vetr'); if (V && V.aviso > 0) V.mem.avisoIgnorado++;
  };
  /* separación del grupo (lo llama A al cortar el paso con escombros) */
  SQ.cutOff = function (on, where) {
    SQ.cut = !!on; SQ.list.forEach(function (s) { if (s.hp <= 0) return; if (on) { s.prevEstado = s.estado; s.estado = 'aislado'; if (where && where.x !== undefined) { s.gx = where.x; s.gz = where.z; } } else if (s.estado === 'aislado') s.estado = 'seguir'; });
    if (on) { say('keller', '¡Teniente! ¡Estamos del otro lado! ¡Busque otro paso, nosotros aguantamos!'); }
  };
  /* estado de la escuadra visible: s.estado ya es el público salvo combate */
  Object.defineProperty(SQ, 'estados', { get: function () { return SQ.list.map(function (s) { return s.id + ':' + publicState(s); }); } });
})();
