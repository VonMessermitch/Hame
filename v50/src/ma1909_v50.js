/* ============================================================================
   v50 · ma1909_v50 · CARABINA «Ma. 1909 (carabina)» de los zapadores
   Adaptación del fusil procedural del usuario (v50/data/ref_arg_fusil_1909.js, sin tocar):
   - sin `export` ni `THREE` como parámetro (el juego es un solo <script>): función global mkMa1909(opts).
   - ejes del original: cañón −Y, culata +Y, miras +Z. Contrato de mkRifle: userData {bolt, bay}; además
     los pivotes del original (gunPivot / barrel / muzzle / muzzleFlash) y poseBolt().
   - CARABINA: cañón y guardamanos recortados (boca en y = −0,99 frente a −1,32 del fusil: ~85 % del largo),
     mira, bocacha en H, abrazadera, anilla y baqueta reubicadas; bayoneta de cuchillo bajo el cañón.
   - 1–2 mallas por arma (cuerpo con cerrojo fusionado + bayoneta), geometría cacheada y compartida;
     el material es PROPIO de cada soldado (el frenesí tiñe materiales).
   Dónde queda como arma (sin tocar los otros módulos, todo por wraps):
   - soldados zapadores: volsk32 'sapper', veyrn32 'eng' (también el editor y los niveles 13–20);
     Eisenmark 'pionier' (fusil terciado) y 'bauleitung' (EIS50.mod.tropas.make);
   - jugador, clase Zapador de Battlefield/Conquista: arma principal = fusil de cerrojo en 1.ª persona
     (rig VM32 propio con cerrojo, recarga con peine, fogonazo desde la boca nueva); el fusil de línea
     y las otras clases quedan como están.
   API: window.MA1909 = { mk, poseBolt, cost, name, geo, swap, fp }
   ============================================================================ */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.MA1909 || typeof T === 'undefined' || typeof PB !== 'function' || typeof pbGeo !== 'function') return;
  const PI = Math.PI, H = PI / 2;
  const NAME = 'Ma. 1909 (carabina)';
  const A = {
    MUZZLE_Y: -0.99,     /* boca (el fusil de línea: −1,32) */
    BUTT_Y: 0.806,       /* cantonera */
    BOLT_Y: 0.14, BOLT_Z: 0.004, BOLT_TRAVEL: 0.15, BOLT_LIFT: 1.57,
    FITTING: 0xc4b48a    /* bronce plata (guarnición Argentum) */
  };
  A.LEN = A.BUTT_Y - A.MUZZLE_Y;          /* 1,796 m */
  A.LEN_FUSIL = A.BUTT_Y + 1.32;          /* 2,126 m (original) */

  /* ------------------------------------------------------------------ cerrojo */
  function addBolt(q, oy, oz, side) {
    const PO = 0xcfd4da, ST = 0x24272b, ST2 = 0x2e3136;
    pCyl(q, 0.016, 0.016, 0.22, PO, 0, oy, oz, 0, 0, 0, 8);                                  /* cuerpo (acero pulido) */
    pCyl(q, 0.012, 0.015, 0.05, ST, 0, oy + 0.135, oz, 0, 0, 0, 8);                          /* nuez */
    pBox(q, 0.005, 0.022, 0.016, ST2, 0, oy + 0.125, oz + 0.020);                             /* aleta de seguro */
    pCyl(q, 0.006, 0.006, 0.05, PO, side * 0.040, oy + 0.098, oz, 0, 0, side * H, 6);         /* maneta */
    pCyl(q, 0.007, 0.013, 0.012, PO, side * 0.066, oy + 0.098, oz, 0, 0, side * H, 6);        /* bola facetada */
    pCyl(q, 0.013, 0.007, 0.012, PO, side * 0.078, oy + 0.098, oz, 0, 0, side * H, 6);
  }

  /* ------------------------------------------------------------------ todo lo estático (versión carabina) */
  function addStatic(q, side, hi, BS) {
    const WA = 0x764b2a, WB = 0x5c381e, WC = 0x6a4226, ST = 0x24272b, ST2 = 0x2e3136, PO = 0xcfd4da, LE = 0x4a2f1c;
    const MY = A.MUZZLE_Y;   /* los puntos delanteros del fusil de línea se corren +0,33 m (−1,32 → −0,99) */
    /* culata de semipistolete (nogal): la caña termina en la bocacha, 0,33 m antes que en el fusil */
    pBox(q, 0.060, 0.76, 0.060, WA, 0, -0.48, -0.032, 0, 0, 0, 0.08);        /* caña */
    pBox(q, 0.042, 0.70, 0.012, WB, 0, -0.47, -0.066, 0, 0, 0, 0.08);        /* vientre */
    pBox(q, 0.066, 0.42, 0.062, WC, 0, 0.10, -0.042, 0, 0, 0, 0.08);
    pBox(q, 0.054, 0.20, 0.052, WA, 0, 0.39, -0.052, -0.14, 0, 0, 0.08);
    pBox(q, 0.050, 0.09, 0.050, WB, 0, 0.435, -0.100, -0.55, 0, 0, 0.08);
    pBox(q, 0.058, 0.32, 0.110, WC, 0, 0.64, -0.098, -0.10, 0, 0, 0.08);
    pBox(q, 0.054, 0.22, 0.050, WB, 0, 0.69, -0.150, -0.20, 0, 0, 0.08);
    pBox(q, 0.060, 0.012, 0.145, BS, 0, 0.80, -0.128, -0.10, 0, 0, 0.10);    /* cantonera */
    /* guardamanos superior recortado (alza → abrazadera media) */
    pBox(q, 0.046, 0.40, 0.028, WB, 0, -0.44, 0.012, 0, 0, 0, 0.08);
    pBox(q, 0.028, 0.40, 0.008, WA, 0, -0.44, 0.030, 0, 0, 0, 0.08);
    /* cañón escalonado: la parte oculta bajo el guardamanos se omite */
    pCyl(q, 0.024, 0.021, 0.28, ST, 0, -0.16, 0, 0, 0, 0, 8);                /* tramo de recámara */
    pCyl(q, 0.018, 0.0155, 0.33, ST, 0, -0.825, 0, 0, 0, 0, 8);              /* tramo delantero cónico (−0,66 → −0,99) */
    if (hi) pCyl(q, 0.015, 0.012, 0.008, ST2, 0, MY + 0.004, 0, 0, 0, 0, 8); /* boca biselada */
    /* punto de mira protegido */
    pBox(q, 0.012, 0.04, 0.012, ST, 0, -0.94, 0.020);
    pBox(q, 0.003, 0.016, 0.014, ST2, 0, -0.94, 0.031);
    if (hi) { pBox(q, 0.003, 0.03, 0.030, ST, 0.009, -0.94, 0.026); pBox(q, 0.003, 0.03, 0.030, ST, -0.009, -0.94, 0.026); }
    /* bocacha en H + engarce de bayoneta + baqueta */
    pBox(q, 0.066, 0.06, 0.066, BS, 0, -0.84, -0.033);
    pCyl(q, 0.023, 0.023, 0.03, BS, 0, -0.825, 0, 0, 0, 0, 8);
    pBox(q, 0.012, 0.075, 0.014, ST, 0, -0.895, -0.050);
    if (hi) pCyl(q, 0.004, 0.004, 0.09, PO, 0, -0.905, -0.030, 0, 0, 0, 6);
    /* abrazadera media */
    pBox(q, 0.068, 0.028, 0.078, BS, 0, -0.66, -0.036);
    pBox(q, 0.052, 0.028, 0.034, BS, 0, -0.66, 0.014);
    /* alza tangente graduada */
    pBox(q, 0.030, 0.12, 0.018, ST, 0, -0.18, 0.030);
    pBox(q, 0.020, 0.11, 0.005, ST2, 0, -0.18, 0.046, 0.08, 0, 0);
    pBox(q, 0.026, 0.012, 0.010, PO, 0, -0.15, 0.052);
    if (hi) { pBox(q, 0.004, 0.035, 0.024, ST, 0.015, -0.135, 0.044); pBox(q, 0.004, 0.035, 0.024, ST, -0.015, -0.135, 0.044); }
    /* cajón de mecanismos */
    pCyl(q, 0.029, 0.029, 0.08, ST2, 0, -0.06, 0, 0, 0, 0, 8);
    pBox(q, 0.048, 0.27, 0.034, ST, 0, 0.115, -0.008);
    pBox(q, 0.052, 0.035, 0.028, ST2, 0, 0.205, 0.012);
    /* depósito interno + guardamonte + gatillo */
    pBox(q, 0.024, 0.17, 0.006, ST2, 0, 0.095, -0.075);
    pa(q, gTor(0.040, 0.004, 4, 6, PI), ST, 0, 0.215, -0.073, 0, H, -H);
    if (hi) pBox(q, 0.005, 0.008, 0.030, ST2, 0, 0.215, -0.088, 0.25, 0, 0);
    /* portafusil de cuero y anillas */
    if (hi) {
      pa(q, gTor(0.012, 0.003, 4, 6, PI * 2), ST, 0, -0.66, -0.087, 0, H, 0);
      pa(q, gTor(0.012, 0.003, 4, 6, PI * 2), ST, 0, 0.66, -0.181, 0, H, 0);
    }
    const sy0 = -0.66, sz0 = -0.092, sy1 = 0.66, sz1 = -0.187, sLen = Math.hypot(sy1 - sy0, sz1 - sz0), sRot = Math.atan2(sz1 - sz0, sy1 - sy0);
    pBox(q, 0.020, sLen, 0.004, LE, 0, (sy0 + sy1) / 2, (sz0 + sz1) / 2, sRot, 0, 0, 0.10);
    /* pasador de retroceso y disco de unidad */
    if (hi) {
      pCyl(q, 0.007, 0.007, 0.070, BS, 0, -0.03, -0.045, 0, 0, H, 6);
      pCyl(q, 0.012, 0.012, 0.004, BS, side * 0.029, 0.66, -0.100, 0, 0, H, 6);
    }
  }

  /* bayoneta de cuchillo bajo el cañón; origen = la boca (como la `bay` de mkRifle) */
  function addBayonet(q) {
    const ST = 0x24272b, PO = 0xcfd4da, WOOD = 0x4a2e18, z = -0.050;
    pCyl(q, 0.025, 0.025, 0.035, ST, 0, 0.035, 0, 0, 0, 0, 8);          /* anillo de boca */
    pBox(q, 0.014, 0.012, 0.052, ST, 0, 0.035, -0.027);                 /* brazo al engarce */
    pBox(q, 0.026, 0.07, 0.030, WOOD, 0, 0.02, z);                      /* cachas */
    pBox(q, 0.034, 0.012, 0.040, ST, 0, -0.025, z);                     /* gavilán */
    pBox(q, 0.007, 0.28, 0.030, PO, 0, -0.17, z);                       /* hoja */
    pBox(q, 0.0025, 0.20, 0.010, 0x8a9096, 0.0045, -0.15, z);           /* acanaladura */
    pBox(q, 0.006, 0.05, 0.014, PO, 0, -0.33, z);                       /* punta */
  }

  /* ------------------------------------------------------------------ geometrías cacheadas y compartidas */
  const GC = {};
  function dtl(o) { return o && o.detail === 'low' ? 0 : (typeof G !== 'undefined' && G.detail === 0 ? 0 : 1); }
  function geoBody(hi, side, BS, bolt) {
    const k = 'b|' + hi + '|' + side + '|' + BS + '|' + (bolt ? 1 : 0);
    return GC[k] || (GC[k] = (() => { const q = PB(); addStatic(q, side, !!hi, BS); if (bolt) addBolt(q, A.BOLT_Y, A.BOLT_Z, side); return pbGeo(q); })());
  }
  function geoBolt(side) { const k = 'bolt|' + side; return GC[k] || (GC[k] = (() => { const q = PB(); addBolt(q, 0, 0, side); return pbGeo(q); })()); }
  function geoBay() { return GC.bay || (GC.bay = (() => { const q = PB(); addBayonet(q); return pbGeo(q); })()); }
  function geoFlash() { return GC.fl || (GC.fl = new T.ConeGeometry(0.05, 0.16, 6)); }
  const nv = g => g.attributes.position.count;

  /* ------------------------------------------------------------------ constructor global */
  /* opts: boltSide (±1) · detail ('low') · fittingColor · lite (cerrojo fusionado: 2 mallas) · flash (true) ·
           bayonet (true = calada y visible) · nobay (sin malla de bayoneta) · own (material propio) | mat · scale · fx */
  let NMK = 0;
  function mkMa1909(opts) {
    opts = opts || {}; NMK++;
    const side = opts.boltSide === -1 ? -1 : 1, hi = dtl(opts) > 0, lite = !!opts.lite, BS = typeof opts.fittingColor === 'number' ? opts.fittingColor : A.FITTING;
    const mat = opts.mat || (opts.own ? VCM.clone() : VCM);
    if (opts.own && !opts.mat && opts.vary !== false) { const k = .88 + Math.random() * .12; mat.color.setRGB(k, k * (.95 + Math.random() * .05), k * (.9 + Math.random() * .1)); }   /* anti-clones: tinte propio de cada arma */
    const g = new T.Group(); g.name = 'Ma1909';
    const gunPivot = new T.Group(), barrel = new T.Group(); g.add(gunPivot); gunPivot.add(barrel);
    const gunMesh = new T.Mesh(geoBody(hi, side, BS, lite), mat); barrel.add(gunMesh);
    const bolt = new T.Group(); bolt.position.set(0, A.BOLT_Y, A.BOLT_Z); bolt.userData.side = side; bolt.userData.baseY = A.BOLT_Y; barrel.add(bolt);
    if (!lite) bolt.add(new T.Mesh(geoBolt(side), mat));
    const bay = new T.Group(); bay.position.set(0, A.MUZZLE_Y, 0); if (!opts.nobay) bay.add(new T.Mesh(geoBay(), mat)); bay.visible = opts.bayonet !== false && !opts.nobay; barrel.add(bay);
    const muzzle = new T.Object3D(); muzzle.position.set(0, A.MUZZLE_Y, 0); barrel.add(muzzle);
    let muzzleFlash = null;
    if (opts.flash !== false) {
      muzzleFlash = new T.Mesh(geoFlash(), new T.MeshBasicMaterial({ color: 0xffc86a, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }));
      muzzleFlash.rotation.x = PI; muzzleFlash.position.set(0, A.MUZZLE_Y - 0.08, 0); muzzleFlash.visible = false; barrel.add(muzzleFlash);
    }
    if (typeof opts.scale === 'number') g.scale.setScalar(opts.scale);
    g.userData = { gunMesh, gunPivot, barrel, muzzle, muzzleFlash, baseBarrelZ: 0, recoil: 0, bolt, bay, ma1909: 1, g50: 'carb', weaponId: 'WEAPON_MA_1909_CARABINA', modelKey: 'rifle', nombre: NAME, muzzleY: A.MUZZLE_Y };
    return g;
  }
  /* pose del cerrojo: lift01 = giro de apertura, pull01 = recorrido (el original poseBolt_ARG_FUSIL_1909) */
  function poseBolt(g, lift01, pull01) {
    const b = g && g.userData ? g.userData.bolt : null; if (!b) return;
    const l = Math.min(1, Math.max(0, lift01 || 0)), p = Math.min(1, Math.max(0, pull01 || 0));
    b.rotation.y = -(b.userData.side || 1) * A.BOLT_LIFT * l; b.position.y = (b.userData.baseY === undefined ? A.BOLT_Y : b.userData.baseY) + A.BOLT_TRAVEL * p;
  }
  /* pieza suelta de 1 malla (contrato del original getGunGeo_ARG_FUSIL_1909) */
  function getGunGeo(o) { o = o || {}; return geoBody(dtl(o) > 0, o.boltSide === -1 ? -1 : 1, typeof o.fittingColor === 'number' ? o.fittingColor : A.FITTING, true); }

  /* ------------------------------------------------------------------ cambiar el fusil de un soldado por la carabina */
  function swapGun(t) {
    const u = t && t.g && t.g.userData, mR = u && u.mR; if (!mR) return 0; let n = 0;
    for (const c of mR.children.slice()) {
      const ud = c.userData; if (!ud || !ud.bay || ud.ma1909) continue;
      if (t.k8 === 'bar') continue;
      const m = mkMa1909({ lite: true, flash: false, own: true, bayonet: ud.bay.visible, nobay: !ud.bay.visible });
      m.position.copy(c.position); m.rotation.copy(c.rotation); m.scale.copy(c.scale);
      mR.remove(c); mR.add(m); if (t.rif === c) t.rif = m; if (t.gun50 === c) t.gun50 = m;
      n++;
    }
    return n;
  }

  /* ================================================================== PRIMERA PERSONA (rig VM32) */
  /* carabina en coordenadas de VM32: cañón hacia −z, miras +y. Recortada respecto de rifle32: misma culata, manos y cerrojo */
  function ma32(bay) {
    const R = rig32('r', 'Rf'), g = R.gun, hi = G.detail >= 2, lo = G.detail === 0; let B = B32(); const w = B.w, s = B.s, br = B.b;
    bx(w, null, .04, .112, .19, WD32, 0, -.07, .305, -.07); bx(s, null, .042, .118, .008, ST32, 0, -.072, .402, -.07); bx(w, null, .036, .05, .15, WD32, 0, -.098, .19, .33);
    bx(w, null, .034, .052, .13, WD32, 0, -.03, .12, .42); bx(w, null, .032, .04, .04, WD32b, 0, -.07, .082, .9);
    bx(w, null, .042, .05, .24, WD32, 0, -.02, -.07); bx(w, null, .042, .044, .38, WD32, 0, -.022, -.37);       /* guardamanos inferior recortado */
    bx(w, null, .034, .034, .05, WD32b, 0, -.018, -.55); bx(w, null, .03, .016, .22, WD32b, 0, .024, -.40);
    if (!lo) { bx(w, null, .0425, .006, .16, WD32b, 0, -.044, -.37); bx(w, null, .041, .003, .12, 0x3a2410, 0, .006, .2, -.05); }
    bx(s, null, .032, .034, .2, ST32, 0, .012, -.07); cz(s, null, .019, .019, .045, ST32, 0, .012, -.185, 12); bx(s, null, .02, .008, .05, ST32b, 0, .002, .055);
    cz(s, null, .0105, .0078, .40, ST32, 0, .012, -.40, 10); cz(s, null, .0082, .0082, .012, ST32b, 0, .012, -.606, 10);             /* cañón corto */
    bx(s, null, .047, .053, .016, ST32b, 0, -.006, -.36); bx(br, null, .05, .05, .028, BR32, 0, -.006, -.535);                       /* abrazadera + bocacha de bronce */
    put32(s, gTor(.009, .0022, 4, 10), ST32b, null, 0, -.042, -.36, 0, 1.5708, 0); put32(s, gTor(.009, .0022, 4, 10), ST32b, null, 0, -.135, .24, 0, 1.5708, 0);
    bx(s, null, .024, .014, .05, ST32, 0, .028, -.27); bx(s, null, .02, .006, .034, ST32b, 0, .037, -.262, -.05); bx(s, null, .005, .009, .004, ST32, .006, .0445, -.248); bx(s, null, .005, .009, .004, ST32, -.006, .0445, -.248); bx(s, null, .017, .004, .004, ST32, 0, .04, -.248);
    bx(s, null, .012, .02, .02, ST32, 0, .028, -.585); bx(s, null, .0026, .012, .003, ST32b, 0, .043, -.588);
    if (hi) { bx(s, null, .002, .02, .016, ST32, .0075, .04, -.586); bx(s, null, .002, .02, .016, ST32, -.0075, .04, -.586); for (const z of [-.3, -.45]) bx(s, null, .0045, .0045, .002, ST32b, .022, -.02, z); }
    cz(s, null, .003, .003, .12, ST32b, 0, -.004, -.51, 6);
    bx(s, null, .012, .004, .075, ST32, 0, -.051, .037); bx(s, null, .012, .026, .004, ST32, 0, -.04, -.002); bx(s, null, .012, .022, .004, ST32, 0, -.041, .075, .45); bx(s, null, .036, .006, .075, ST32b, 0, -.047, -.04);
    if (bay) { const b = R.bay = grp32(g, 0, 0, 0), q = B32(); bx(q.s, null, .016, .024, .05, ST32, 0, -.006, -.585); bx(q.s, null, .007, .04, .007, ST32, 0, -.003, -.61); bx(q.s, null, .004, .019, .22, 0x8a9096, 0, -.013, -.71); bx(q.s, null, .003, .01, .04, 0x8a9096, 0, -.016, -.83, .3); F32(q, b); }
    F32(B, g);
    /* cerrojo: eje a la altura de la caja; rot z levanta la manija, z+ lo lleva atrás (idéntico al del fusil) */
    const bo = R.bolt = grp32(g, 0, .021, 0); B = B32(); cz(B.s, null, .0098, .0098, .15, 0x6a6e74, 0, 0, -.06, 10); bx(B.s, null, .015, .013, .03, ST32, 0, -.003, .032);
    bx(B.s, null, .044, .009, .009, 0x5a5e64, .025, 0, .008); put32(B.s, gSph(.0095, 8, 6), 0x4e5258, null, .05, -.008, .012); F32(B, bo); R.knob = V3(.05, -.008, .012);
    const tr = R.trig = grp32(g, 0, -.026, .03); B = B32(); bx(B.s, null, .005, .022, .006, ST32b, 0, -.011, 0, .25); F32(B, tr);
    const cl = R.clip = grp32(g, 0, .064, .022); B = B32(); bx(B.s, null, .03, .064, .005, ST32b, 0, -.004, .004); F32(B, cl); const rn = R.rnds = grp32(cl, 0, 0, 0); B = B32();
    for (let i = 0; i < 5; i++) { cz(B.b, null, .0058, .0058, .06, BR32, 0, -.028 + i * .0125, -.03, 7); cz(B.b, null, .0048, .0016, .024, 0xb06a3a, 0, -.028 + i * .0125, -.072, 7); } F32(B, rn); cl.visible = false;
    const rh = R.rh = grp32(g); B = B32(); const FR = FH32([.035, -.046, .082], [-.05, -.42, -.92], [1, .2, 0]); hand32(B, FR, 1, { skip: 0, c: [0, 1.45, 1.5, 1.55], c2: [0, 1.35, 1.35, 1.3], th: [.95, .35, .9, .25], el: [.2, -.34, .56] });
    finger32(B, FR, 1, V3(.002, -.036, .026), V3(.016, -.03, .0)); F32(B, rh);
    const bc = R.rhB = grp32(bo, R.knob.x, R.knob.y, R.knob.z); B = B32(); const FB = FH32([.02, -.02, .05], [-.25, .25, -.94], [.75, .65, 0]); hand32(B, FB, 1, { c: [.9, 1.2, 1.3, 1.4], c2: [.8, 1.2, 1.3, 1.3], th: [.3, .1, .2, .2], el: [.28, -.38, .55] }); F32(B, bc); bc.visible = false;
    /* mano izquierda bajo el guardamanos (un poco más atrás: el guardamanos es más corto) */
    const lh = R.lh = grp32(g); B = B32(); hand32(B, FH32([-.012, -.057, -.34], [.45, .3, -.84], [-.45, -.89, 0]), -1, { c: [.95, 1.0, 1.05, 1.1], c2: [.75, .75, .75, .75], th: [.25, -.35, .3, .2], el: [-.3, -.47, -.16] }); F32(B, lh);
    const l2 = R.lh2 = grp32(g); B = B32(); hand32(B, FH32([-.055, .075, .07], [.55, -.25, -.8], [-.55, .83, 0]), -1, { c: [.9, 1.1, 1.2, 1.3], c2: [.9, 1.1, 1.1, 1.1], th: [-.15, .35, -.2, .15], el: [-.3, -.3, .3] }); F32(B, l2); l2.visible = false;
    flash32(R, 0, .012, -.62, .11); R.ej = V3(.012, .04, -.07); R.cas = { r: .0062, l: .057 };
    R.hip = [.115, -.104, -.32]; R.aim = [0, -.049, -.25]; R.W = { kz: 1, kr: 1, sw: 1.25, imp: 3.2 }; R.mag = null; R.ma1909 = 1; return R;
  }
  const FP = { orig: null, rig: null, on: false, swaps: 0 };
  function fpEnsure() {
    if (FP.rig) return FP.rig; if (!VM13.scene) return null;
    const R = ma32(true); R.root.rotation.order = 'YXZ'; VM13.scene.add(R.root); R.root.visible = false;
    R.b = {}; for (const n of ['bolt', 'mag', 'nmag', 'slide', 'clip', 'rnds', 'rhB']) if (R[n]) R.b[n] = R[n].position.clone();
    return FP.rig = R;
  }
  const zapOn = () => { try { return !!(window.CQ50 && CQ50.on && CQ50.S && CQ50.S.cls === 'zapador'); } catch (e) { return false; } };
  /* el arma «rifle» del jugador (VM32.R.Rf) pasa a ser la carabina mientras sea zapador; vmKey32/shot32/vmPose32 no se enteran */
  function fpSync() {
    const want = zapOn(); if (want === FP.on) return;
    if (typeof VM32 === 'undefined' || !VM32.built || !VM32.R || !VM32.R.Rf || !VM13.scene) return;
    if (want) {
      const r = fpEnsure(); if (!r) return; FP.orig = VM32.R.Rf; FP.orig.root.visible = false; VM32.R.Rf = r; VM13.Rf = r; FP.on = true; FP.swaps++;
    } else {
      if (FP.rig) FP.rig.root.visible = false; if (FP.orig) { VM32.R.Rf = FP.orig; VM13.Rf = FP.orig; } FP.on = false;
    }
  }

  /* ------------------------------------------------------------------ nombre del arma en HUD / ficha */
  const reFus = /FUSIL M11 · 7,62|Fusil M11 · 7,62/;
  function hudName() {
    const am = document.getElementById('ammo'); if (!am || am.__ma) return; am.__ma = 1;
    const d = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent'); if (!d || !d.set) return;
    Object.defineProperty(am, 'textContent', { configurable: true, get() { return d.get.call(this); }, set(v) { if (zapOn() && typeof v === 'string' && P.cur === 'rifle') v = v.replace(reFus, NAME); d.set.call(this, v); } });
  }
  function patchClass() {
    try {
      const C = window.CQ50 && CQ50.classes && CQ50.classes.zapador; if (!C || C.ma1909) return;
      C.ma1909 = 1; C.arm = ['rifle', 'revolver']; C.desc = NAME + ' · Revólver · 6 granadas (no hay minas en el motor)'; C.wn = NAME;
    } catch (e) { }
  }
  /* ficha de clase de Battlefield (bfhud_v50) y listas del menú: se corrige el texto en el DOM cuando es la clase Zapador */
  function fixDom() {
    try {
      for (const o of document.querySelectorAll('option[value="zapador"]')) if (o.textContent.indexOf('Subfusil') >= 0 || o.textContent.indexOf('Zapador') >= 0 && o.textContent.indexOf('Ma. 1909') < 0) o.textContent = 'Zapador — ' + CQ50.classes.zapador.desc;
      for (const el of document.querySelectorAll('.bf50-info')) {
        if (el.__ma === el.innerHTML) continue; const h3 = el.querySelector('h3'); if (!h3 || h3.textContent !== 'Zapador') continue;
        const dd = el.querySelector('dd'); if (dd && reFus.test(dd.textContent)) { dd.textContent = NAME; el.__ma = el.innerHTML; }
      }
    } catch (e) { }
  }

  /* ------------------------------------------------------------------ wraps */
  function install() {
    /* soldados zapadores de Volskaya y Veyrn (niveles 13–20, Conquista, editor): después de vestir, cambia el fusil */
    if (typeof volsk32 === 'function' && !volsk32.ma) {
      const _v = volsk32; volsk32 = function (t, kind) { const r = _v.apply(this, arguments); if (kind === 'sapper') { try { swapGun(t); } catch (e) { } } return r; }; volsk32.ma = 1;
      if (typeof LIB32 !== 'undefined' && LIB32) LIB32.volsk = volsk32;
    }
    if (typeof veyrn32 === 'function' && !veyrn32.ma) {
      const _e = veyrn32; veyrn32 = function (t, kind) { const r = _e.apply(this, arguments); if (kind === 'eng') { try { swapGun(t); } catch (e) { } } return r; }; veyrn32.ma = 1;
      if (typeof LIB32 !== 'undefined' && LIB32) LIB32.veyrn = veyrn32;
    }
    /* Eisenmark: el fusil terciado de pionier/bauleitung (EQ.sling llama a mkEwR9(false) dentro de make) */
    const TR = window.EIS50 && EIS50.mod && EIS50.mod.tropas;
    if (TR && typeof TR.make === 'function' && !TR.make.ma && typeof mkEwR9 === 'function') {
      if (TR.ROLES && TR.ROLES.bauleitung && TR.ROLES.bauleitung.eq.indexOf('sling') < 0) TR.ROLES.bauleitung.eq.push('sling');
      const _m = TR.make, _r9 = mkEwR9; let flag = 0;
      mkEwR9 = function (scope) {
        if (flag && !scope) {
          const c = mkMa1909({ lite: true, flash: false, nobay: true, detail: 'low' }); if (flag === 2) { const w = new T.Group(); c.position.set(-.2, 0, .02); c.rotation.z = -.2; w.add(c); return w; } return c;
        }
        return _r9.apply(this, arguments);
      };
      TR.make = function (role, o) {
        let id = null; try { id = TR.ROLES[role] ? role : null; if (!id && typeof TR.kit === 'function') { const k = TR.kit(role); id = k && k.role; } } catch (e) { }
        const prev = flag; flag = id === 'pionier' ? 1 : id === 'bauleitung' ? 2 : 0;
        try { return _m.apply(this, arguments); } finally { flag = prev; }
      };
      TR.make.ma = 1;
    }
    /* vista previa 3D de la ficha de clase (bfhud_v50): la clase Zapador muestra la carabina en las manos */
    if (typeof wp8 === 'function' && !wp8.ma) {
      const _w = wp8; wp8 = function (k) {
        if (k === 'mosin' && window.BFHUD50 && window.CQ50 && CQ50.classes && CQ50.classes.zapador && CQ50.classes.zapador.ma1909) {
          try { const st = BFHUD50.state(); if (st && st.cls === 'zapador' && /buildSoldier/.test(new Error().stack || '')) return mkMa1909({ lite: true, flash: false, own: true, nobay: true }); } catch (e) { }
        }
        return _w.apply(this, arguments);
      }; wp8.ma = 1;
    }
    if (typeof update === 'function' && !update.ma) { const _u = update; update = function () { try { fpSync(); } catch (e) { } return _u.apply(this, arguments); }; update.ma = 1; }
    patchClass(); hudName();
    try { new MutationObserver(fixDom).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
    fixDom();
  }

  /* ------------------------------------------------------------------ catálogo del editor */
  function regPieza() {
    const PZ = window.PIEZAS50; if (!PZ || typeof PZ.reg !== 'function' || (PZ.byId && PZ.byId.ma1909_carabina)) return;
    const body = geoBody(true, 1, A.FITTING, true), bay = geoBay();
    const p = {
      id: 'ma1909_carabina', nombre: NAME, cat: 'arma', origen: 'ma1909_v50 · mkMa1909 (adaptada de ARG_FUSIL_1909)', estado: 'nueva',
      params: { variante: ['sin bayoneta', 'con bayoneta'], escala: [.8, 2.2] }, costo: { tris: Math.round((body.index.count + bay.index.count) / 3), draws: 2 }, costoD: {}, _cache: {},
      notas: 'carabina de cerrojo de los zapadores (85 % del largo del fusil de línea); apoyada en el suelo, sin colisión'
    };
    p.vi = v => (typeof v === 'string' ? p.params.variante.indexOf(v) : v) === 1 ? 1 : 0;
    p.plantilla = () => ({ tris: p.costo.tris, draws: 2, verts: nv(body) + nv(bay), bb: [-.5, -.5, .5, .5, .1, 0], obs: [], circ: [], cov: [], doors: [] });
    p.crear = function (x, z, ry, o) {
      o = o || {}; const g = new T.Group(), m = mkMa1909({ lite: true, flash: false, own: true, bayonet: p.vi(o.variante) === 1 });
      m.rotation.set(-H, 0, 0); m.position.set(0, .05, .55); g.add(m);       /* tendida en el suelo, boca hacia −Z */
      g.position.set(x, 0, z); g.rotation.y = ry; if (o.escala) g.scale.setScalar(o.escala); scene.add(g);
      return { id: p.id, g, ob: [], cov: [], doors: [], x, z, ry, escala: o.escala || 1, quitada: false, quitar() { this.quitada = true; if (g.parent) g.parent.remove(g); } };
    };
    PZ.reg(p);
  }

  /* ------------------------------------------------------------------ costo */
  function cost(g) {
    const r = { verts: 0, meshes: 0, tris: 0, visibles: 0 };
    (g || mkMa1909({ flash: false })).traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.position) { r.meshes++; if (o.visible) r.visibles++; const n = nv(o.geometry); r.verts += n; r.tris += (o.geometry.index ? o.geometry.index.count : n) / 3; } });
    r.tris = Math.round(r.tris); return r;
  }

  window.MA1909 = { get n() { return NMK; }, ver: 'v50.ma1', name: NAME, A, mk: mkMa1909, poseBolt, getGunGeo, cost, swap: swapGun, geo: { body: geoBody, bolt: geoBolt, bay: geoBay }, fp: FP, ma32, fpSync };
  window.mkMa1909 = mkMa1909;
  try { install(); } catch (e) { console.warn('MA1909 install', e); }
  try { regPieza(); } catch (e) { console.warn('MA1909 pieza', e); }
})();
