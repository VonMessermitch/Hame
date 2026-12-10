/* ============================================================================================
   ARMA_STURM_V22K · Subfusil Sturm V22K «Varnholt» de Veyrn (9,9 x 26 mm Veyrn, cargador de 40), primera persona.

   Standalone: THREE r128 + GLTFLoader r128 + manos_fp.js + nucleo_armas.js.
   Modelo base: «Low-Poly Danuvia 43M» de TastyTony (CC-BY 4.0), convertido por tools/armas/convertir_sturm_v22k.py.

   Uso (igual que ARMA_C10_22):
     ARMA_STURM_V22K.cargar('assets/models/weapons/veyrn_sturm_v22k.glb')   // o cargar() con window.STURM_V22K_B64
       .then(vm => { escena.add(vm.root); vm.on('disparo', ...); vm.play('sacar'); });
     // cada cuadro:  vm.update(dt, { apuntar, velocidad, correr, giroYaw, giroPitch, enSuelo, disparando });
     vm.disparar();          // un tiro (o clic)   ·   disparando:true en update = fuego automático a la cadencia
     vm.setModo('auto'|'semi'|'rafaga');   vm.play('recarga' | 'recarga_tactica' | 'plegar_culata' | 'desplegar_culata' | 'revision' | 'inspeccionar' | 'seguro' | ...)
   Eventos: sacar, guardar, disparo, ultimo_tiro, cerrojo_atras, cerrojo_adelante, cerrojo_trabado, clic, seguro_on, seguro_off,
            recarga_inicio, mano_cargador, reten, cargador_sale, cargador_entra, mano_cerrojo, recarga_fin, culata_plegada,
            culata_desplegada, selector, revision, inspeccion, interaccion, seguro_puesto.
   ============================================================================================ */
(function (global) {
  'use strict';
  const N = global.ARMAS_NUCLEO, E = N.euler, lerp = N.lerp, clamp = N.clamp;
  const S = 0.953 / 3.4566;                                  // m por unidad del modelo fuente
  const gj = (x, y, z) => [z * S, y * S, -(x + 0.74) * S];     // fuente -> espacio del arma (origen en la empuñadura)
  const CAP = 40, RPM = 700, REC = .083;
  const PI = Math.PI;

  // orientaciones de la mano izquierda (ejes locales x,y,z de la mano en el espacio del arma; la palma mira a -y local)
  const OR_GUARD = E([0, 0, -1], [0, -1, 0], [-1, 0, 0]);   // palma hacia arriba, dedos hacia la derecha (por debajo del guardamanos)
  const OR_MAG = E([0, 1, 0], [-1, 0, 0], [0, 0, 1]);       // palma mirando a +X (desde la izquierda), dedos hacia adelante
  const OR_TOP = E([0, 0, 1], [0, 1, 0], [-1, 0, 0]);       // por encima del cajón, palma hacia abajo, dedos hacia la derecha
  const OR_BAJA = E([0, 1, 0], [-1, 0, 0], [0, 0, 1]);

  const P_MAG = [-.034, -.030, -.268];        // mano en el cargador (cuando está asentado)
  const P_MANIJA = [-.060, .150, -.215];      // mano sobre el cajón, con los dedos sobre la manija de armado (derecha)
  const P_GUARD = [0, .05, -.40];            // bajo el guardamanos

  /* ------------------------------------------------------------------ trazos de mano */
  // keys: [t, x, y, z, ...]  -> pistas por canal
  function trazo(pre, keys, ease) {
    const o = {};
    ['x', 'y', 'z'].forEach((ax, i) => { o[pre + ax] = keys.map(k => { const r = [k[0], k[1 + i]]; if (k[4]) r.push(k[4]); else if (ease) r.push(ease); return r; }); });
    return o;
  }

  // pistas de orientación: ORI('x'|'y'|'z', [[t, [rx,ry,rz]], ...])
  const ORI = (eje, keys) => keys.map(k => [k[0], k[1][eje === 'x' ? 0 : eje === 'y' ? 1 : 2], 's']);

  const CLIPS = {};
  CLIPS.sacar = {
    dur: .8, bloquea: true,
    c: {
      py: [[0, -.22], [.3, .014, 'o'], [.55, -.004], [.8, 0]],
      pz: [[0, .12], [.3, -.01, 'o'], [.8, 0]],
      rx: [[0, -.9], [.3, .12, 'o'], [.55, -.03], [.8, 0]],
      rz: [[0, .3], [.45, 0, 'o']], ry: [[0, -.4], [.45, 0, 'o']],
      seguro: [[0, 1], [.5, 1], [.62, 0]],
    },
    ev: [[.02, 'sacar'], [.55, 'seguro_off']],
  };
  CLIPS.guardar = {
    dur: .55, bloquea: true,
    c: { py: [[0, 0], [.55, -.24, 'i']], rx: [[0, 0], [.55, -.9, 'i']], rz: [[0, 0], [.55, .3, 'i']], pz: [[0, 0], [.55, .1, 'i']], seguro: [[0, 0], [.12, 1]] },
    ev: [[.05, 'seguro_on'], [.12, 'guardar'], [.55, '_guardada']],
  };
  CLIPS.clic = {
    dur: .3,
    c: { gatillo: [[0, 0], [.04, 1, 'o'], [.14, 1], [.26, 0]], rdedo: [[0, 0], [.04, 1, 'o'], [.2, 0]], pz: [[0, 0], [.05, .003, 'o'], [.3, 0]] },
    ev: [[.05, 'clic']],
  };

  /* recarga: retén, cargador fuera, cargador nuevo, tirar de la manija. */
  function recarga(completa) {
    // t0 base de cada fase; en la táctica se omite el armado
    const A = {
      py: [[0, 0], [.4, .03, 'o'], [3.9, .03], [4.5, 0]],
      pz: [[0, 0], [.4, -.03, 'o'], [3.9, -.03], [4.5, 0]],
      rx: [[0, 0], [.4, .10, 'o'], [4.0, .10], [4.5, 0]],
      rz: [[0, 0], [.4, -.14, 'o'], [2.7, -.14], [3.0, -.05], [3.9, -.05], [4.5, 0]],
      ry: [[0, 0], [.4, .06, 'o'], [4.0, .06], [4.5, 0]],
      lvis: [[0, 1], [4.5, 1]],
      lpose: [[0, 'guardamanos'], [.4, 'guardamanos'], [.62, 'cargador'], [1.55, 'cargador'], [1.7, 'abierta'], [1.8, 'cargador'], [2.5, 'cargador'], [2.65, 'abierta'],
        [2.85, 'abierta'], [3.2, 'manija'], [3.85, 'manija'], [4.0, 'abierta'], [4.4, 'guardamanos']],
      lrx: ORI('x', [[0, OR_GUARD], [.55, OR_MAG], [2.65, OR_MAG], [3.2, OR_TOP], [3.9, OR_TOP], [4.4, OR_GUARD]]),
      lry: ORI('y', [[0, OR_GUARD], [.55, OR_MAG], [2.65, OR_MAG], [3.2, OR_TOP], [3.9, OR_TOP], [4.4, OR_GUARD]]),
      lrz: ORI('z', [[0, OR_GUARD], [.55, OR_MAG], [2.65, OR_MAG], [3.2, OR_TOP], [3.9, OR_TOP], [4.4, OR_GUARD]]),
      reten: [[0, 0], [.6, 0], [.68, 1, 'o'], [1.2, 1], [2.38, 1], [2.46, 0, 'o']],
      cvis: [[0, 1], [1.6, 1], [1.61, 0, 'h'], [4.5, 0]],
      nvis: [[0, 0], [1.79, 0], [1.8, 1, 'h'], [4.5, 1]],
      mx: [[0, 0], [.7, 0], [1.2, -.05, 's'], [1.6, -.2, 's']],
      my: [[0, 0], [.7, 0], [1.2, -.17, 's'], [1.6, -.32, 's']],
      mz: [[0, 0], [.7, 0], [1.2, .015, 's'], [1.6, .0]],
      mrz: [[0, 0], [.7, 0], [1.6, -.35, 's']],
      cartuchos: [[0, 1], [4.5, 1]],
      rdedo: [[0, 0], [4.5, 0]],
    };
    // mano izquierda
    const lh = [
      [0, P_GUARD[0], P_GUARD[1], P_GUARD[2]], [.55, P_MAG[0], P_MAG[1], P_MAG[2]], [.7, P_MAG[0], P_MAG[1], P_MAG[2]],
      [1.2, P_MAG[0] - .05, P_MAG[1] - .17, P_MAG[2] + .015], [1.6, -.2, -.35, -.25], [1.7, -.22, -.36, -.22], [1.8, -.2, -.33, -.24],
      [2.1, -.12, -.30, -.26], [2.4, P_MAG[0], P_MAG[1] - .02, P_MAG[2]], [2.5, P_MAG[0], P_MAG[1], P_MAG[2]],
      [2.65, P_MAG[0] - .05, P_MAG[1] - .04, P_MAG[2] + .04], [2.85, -.1, .10, -.12], [3.2, P_MANIJA[0], P_MANIJA[1], P_MANIJA[2]],
      [3.4, P_MANIJA[0], P_MANIJA[1], P_MANIJA[2]], [3.9, -.07, .08, -.18], [4.4, P_GUARD[0], P_GUARD[1], P_GUARD[2]],
    ];
    Object.assign(A, trazo('l', lh, 's'));
    // cargador nuevo: sube al asiento
    Object.assign(A, {
      nx: [[0, -.2], [1.8, -.17], [2.1, -.06, 's'], [2.4, 0, 's']],
      ny: [[0, -.35], [1.8, -.31], [2.1, -.22, 's'], [2.4, 0, 'i']],
      nz: [[0, 0], [2.4, 0]],
    });
    // cerrojo: la mano tira de la manija
    A.cerrojo = completa ? [[0, 0], [3.4, 0], [3.65, 1, 'o'], [3.72, 1], [3.9, 0, 'i']] : [[0, 0], [4.5, 0]];
    A.lcer = completa ? [[0, 0], [3.3, 1, 'h'], [3.92, 0, 'h']] : [[0, 0], [4.5, 0]];
    A.lmag = [[0, 0], [.7, 1, 'h'], [1.61, 0, 'h']];
    A.lnuevo = [[0, 0], [1.8, 1, 'h'], [2.55, 0, 'h']];
    const ev = [[0, 'recarga_inicio'], [.58, 'mano_cargador'], [.68, 'reten'], [.74, 'cargador_sale'], [2.42, 'cargador_entra']];
    if (completa) ev.push([3.3, 'mano_cerrojo'], [3.58, 'cerrojo_atras'], [3.88, 'cerrojo_adelante']);
    ev.push([4.5, 'recarga_fin']);
    return {
      dur: 4.5, bloquea: true, c: A, ev,
      alTerminar(vm) { vm.est.municion = CAP; vm.est.cerrojoAbierto = false; },
    };
  }
  CLIPS.recarga = recarga(true);
  // táctica: igual pero sin armar (queda cartucho en recámara en el cierre); más corta
  (function () {
    const r = recarga(false);
    // se comprime la parte final: se saltea el armado
    r.dur = 3.1;
    for (const kk in r.c) r.c[kk] = r.c[kk].filter(kf => typeof kf[0] === 'number' && kf[0] <= 3.1).concat([[3.1, r.c[kk][r.c[kk].length - 1][1]]]);
    // posición final de la mano y poses al cerrar
    r.c.lvis = [[0, 1], [3.1, 1]];
    r.c.lpose = [[0, 'guardamanos'], [.4, 'guardamanos'], [.62, 'cargador'], [1.55, 'cargador'], [1.7, 'abierta'], [1.8, 'cargador'], [2.5, 'cargador'], [2.7, 'abierta'], [3.1, 'guardamanos']];
    const oo = [[0, OR_GUARD], [.55, OR_MAG], [2.5, OR_MAG], [3.1, OR_GUARD]];
    r.c.lrx = ORI('x', oo); r.c.lry = ORI('y', oo); r.c.lrz = ORI('z', oo);
    r.c.py = [[0, 0], [.4, .03, 'o'], [2.7, .03], [3.1, 0]]; r.c.pz = [[0, 0], [.4, -.03, 'o'], [2.7, -.03], [3.1, 0]];
    r.c.rx = [[0, 0], [.4, .10, 'o'], [2.7, .10], [3.1, 0]]; r.c.ry = [[0, 0], [.4, .06, 'o'], [2.7, .06], [3.1, 0]]; r.c.rz = [[0, 0], [.4, -.14, 'o'], [2.7, -.14], [3.1, 0]];
    r.c.lx = [[0, P_GUARD[0]], [.55, P_MAG[0]], [.7, P_MAG[0]], [1.2, P_MAG[0] - .05], [1.6, -.2], [1.7, -.22], [1.8, -.2], [2.1, -.12], [2.4, P_MAG[0]], [2.5, P_MAG[0]], [2.7, P_MAG[0] - .05], [3.1, P_GUARD[0]]];
    r.c.ly = [[0, P_GUARD[1]], [.55, P_MAG[1]], [.7, P_MAG[1]], [1.2, P_MAG[1] - .17], [1.6, -.35], [1.7, -.36], [1.8, -.33], [2.1, -.30], [2.4, P_MAG[1] - .02], [2.5, P_MAG[1]], [2.7, P_MAG[1] - .04], [3.1, P_GUARD[1]]];
    r.c.lz = [[0, P_GUARD[2]], [.55, P_MAG[2]], [.7, P_MAG[2]], [1.2, P_MAG[2] + .015], [1.6, -.25], [1.7, -.22], [1.8, -.24], [2.1, -.26], [2.4, P_MAG[2]], [2.5, P_MAG[2]], [2.7, P_MAG[2] + .04], [3.1, P_GUARD[2]]];
    r.c.nx = [[0, -.2], [1.8, -.17], [2.1, -.06, 's'], [2.4, 0, 's']];
    r.c.cerrojo = [[0, 0], [3.1, 0]]; r.c.lcer = [[0, 0], [3.1, 0]];
    r.ev = [[0, 'recarga_inicio'], [.58, 'mano_cargador'], [.68, 'reten'], [.74, 'cargador_sale'], [2.42, 'cargador_entra'], [3.1, 'recarga_fin']];
    r.alTerminar = (vm) => { vm.est.municion = CAP; vm.est.cerrojoAbierto = false; };
    CLIPS.recarga_tactica = r;
  })();

  CLIPS.revision = {
    dur: 2.0, bloquea: true,
    c: {
      py: [[0, 0], [.3, .03, 'o'], [1.6, .03], [2.0, 0]], pz: [[0, 0], [.3, -.03, 'o'], [1.6, -.03], [2.0, 0]],
      rx: [[0, 0], [.3, .16, 'o'], [1.6, .16], [2.0, 0]], rz: [[0, 0], [.3, -.34, 'o'], [1.6, -.34], [2.0, 0]],
      lvis: [[0, 1], [2, 1]],
      lpose: [[0, 'guardamanos'], [.2, 'guardamanos'], [.4, 'manija'], [1.5, 'manija'], [1.8, 'guardamanos']],
      lrx: ORI('x', [[0, OR_GUARD], [.4, OR_TOP], [1.5, OR_TOP], [1.8, OR_GUARD]]), lry: ORI('y', [[0, OR_GUARD], [.4, OR_TOP], [1.5, OR_TOP], [1.8, OR_GUARD]]), lrz: ORI('z', [[0, OR_GUARD], [.4, OR_TOP], [1.5, OR_TOP], [1.8, OR_GUARD]]),
      lx: [[0, P_GUARD[0]], [.4, P_MANIJA[0], 'o'], [1.5, P_MANIJA[0]], [1.8, P_GUARD[0]]], ly: [[0, P_GUARD[1]], [.4, P_MANIJA[1], 'o'], [1.5, P_MANIJA[1]], [1.8, P_GUARD[1]]],
      lz: [[0, P_GUARD[2]], [.4, P_MANIJA[2], 'o'], [1.5, P_MANIJA[2]], [1.8, P_GUARD[2]]],
      lcer: [[0, 0], [.4, 1, 'h'], [1.6, 0, 'h']],
      cerrojo: [[0, 0], [.4, 0], [.8, .7, 'o'], [1.3, .7], [1.55, 0, 'i']],
    },
    ev: [[.4, 'mano_cerrojo'], [.75, 'cerrojo_atras'], [1.0, 'revision'], [1.5, 'cerrojo_adelante']],
  };

  CLIPS.inspeccionar = {
    dur: 5.0, bloquea: true,
    c: {
      px: [[0, 0], [.5, -.03, 's'], [4.2, -.03], [5.0, 0]], py: [[0, 0], [.5, .05, 's'], [4.2, .05], [5.0, 0]], pz: [[0, 0], [.5, .1, 's'], [4.2, .1], [5.0, 0]],
      ry: [[0, 0], [.7, .35, 's'], [1.5, -.2, 's'], [2.4, -.9, 's'], [3.0, -.9], [3.8, .1, 's'], [5.0, 0]],
      rx: [[0, 0], [.7, .1, 's'], [1.5, .55, 's'], [2.4, .3, 's'], [3.0, .3], [5.0, 0]],
      rz: [[0, 0], [.7, -.4, 's'], [1.5, -.9, 's'], [2.4, -.3, 's'], [3.0, -.3], [5.0, 0]],
      seguro: [[0, 0], [.9, 0], [1.0, 1], [1.2, 1], [1.3, 0]],
      magfold: [[0, 0], [1.6, 0], [2.0, 1, 'o'], [3.0, 1], [3.4, 0, 'i']],
    },
    ev: [[.3, 'inspeccion'], [1.0, 'seguro_on'], [1.3, 'seguro_off']],
  };

  CLIPS.interaccion = {
    dur: 1.1,
    c: {
      py: [[0, 0], [.25, -.03, 'o'], [.9, -.03], [1.1, 0]], rx: [[0, 0], [.25, -.12, 'o'], [.9, -.12], [1.1, 0]], rz: [[0, 0], [.25, .08, 'o'], [.9, .08], [1.1, 0]],
      lpose: [[0, 'guardamanos'], [.3, 'palma_empuja'], [.7, 'palma_empuja'], [1.0, 'guardamanos']],
      lx: [[0, P_GUARD[0]], [.3, -.03, 'o'], [.7, -.03], [1.0, P_GUARD[0]]], ly: [[0, P_GUARD[1]], [.3, .09, 'o'], [.7, .09], [1.0, P_GUARD[1]]], lz: [[0, P_GUARD[2]], [.3, -.52, 'o'], [.42, -.58, 'i'], [.55, -.52, 'o'], [1.0, P_GUARD[2]]],
    },
    ev: [[.42, 'interaccion']],
  };
  CLIPS.seguro = {
    dur: .45,
    c: { rz: [[0, 0], [.1, -.05, 'o'], [.4, 0]] },
    ev: [[.3, 'seguro_cambio']],
    alIniciar(vm, a) { a.desde = vm.est.seguro ? 1 : 0; },
  };
  // culata plegable: la mano izquierda llega a la bisagra y empuja
  const plegado = (k0, k1) => ({
    dur: 1.5, bloquea: true,
    c: {
      culata: [[0, k0], [.45, k0], [1.15, k1, 's'], [1.5, k1]],
      rz: [[0, 0], [.3, -.1, 'o'], [1.3, -.1], [1.5, 0]], ry: [[0, 0], [.3, .15, 'o'], [1.3, .15], [1.5, 0]],
      lpose: [[0, 'guardamanos'], [.15, 'guardamanos'], [.3, 'gancho'], [1.2, 'gancho'], [1.45, 'guardamanos']],
      lx: [[0, P_GUARD[0]], [.3, -.03, 'o'], [.45, -.03], [1.15, k1 > k0 ? -.08 : -.03, 's'], [1.45, P_GUARD[0]]],
      ly: [[0, P_GUARD[1]], [.3, .08, 'o'], [1.15, .07], [1.45, P_GUARD[1]]],
      lz: [[0, P_GUARD[2]], [.3, .075, 'o'], [.45, .075], [1.15, k1 > k0 ? -.15 : .08, 's'], [1.45, P_GUARD[2]]],
      lrx: ORI('x', [[0, OR_GUARD], [.3, OR_TOP], [1.2, OR_TOP], [1.45, OR_GUARD]]), lry: ORI('y', [[0, OR_GUARD], [.3, OR_TOP], [1.2, OR_TOP], [1.45, OR_GUARD]]), lrz: ORI('z', [[0, OR_GUARD], [.3, OR_TOP], [1.2, OR_TOP], [1.45, OR_GUARD]]),
    },
    ev: [[.45, 'mano_culata'], [1.15, k1 > k0 ? 'culata_plegada' : 'culata_desplegada']],
    alTerminar(vm) { vm.est.culata = k1; },
  });
  CLIPS.plegar_culata = plegado(0, 1);
  CLIPS.desplegar_culata = plegado(1, 0);

  /* ------------------------------------------------------------------ definición */
  const def = {
    id: 'sturm_v22k', nombre: 'Sturm V22K «Varnholt»', calibre: '9,9 x 26 mm Veyrn', capacidad: CAP, b64Var: 'STURM_V22K_B64',
    nodos: ['cuerpo', 'cerrojo', 'cargador', 'cartuchos_a', 'cartuchos_b', 'reten', 'culata', 'culata_apoyo', 'seguro'],
    anclas: ['boca', 'mira_delantera', 'mira_trasera', 'expulsion', 'recamara', 'cargador_asiento', 'gatillo_punta', 'agarre_palma', 'agarre_pulgar', 'agarre_guardamanos', 'agarre_cargador', 'manija_cerrojo', 'mejilla'],
    clips: CLIPS,
    estado: { culata: 0, modo: 'auto' },
    cadera: [.17, -.185, -.30, .0, .14, -.02], distOjo: .42, pesada: 1.15, velApuntar: 9,
    correr: [-.05, -.1, .04, -.35, .6, .25],
    manoDer: { pos: [.0345, -.004, .004], rot: [-.2, 0, -PI / 2], escala: .82 },
    codoD: [.3, -.75, .0], codoI: [-.45, -.7, .0], gruesoBrazo: 1,
    vaina: [[0, 0], [.0054, 0], [.0054, .0007], [.0050, .001], [.0050, .0185], [.0046, .0225], [.0044, .026], [0, .026]],
    vainaVel: [1.0, 1.1, .5], fogonazo: 1.25, radioBoca: .0052,
    retroceso: { z: .010, y: .004, rx: .10, rz: .09, ry: .06, subida: .0045, subidaMax: .10 },
    cerrojoAbiertoVacio: true,
    periodo: () => 60 / RPM,
    // el cerrojo corre atrás (0 -> 1) en el 40 % del ciclo y vuelve; el último tiro lo deja atrás
    curvaCiclo(vm, c) {
      if (c.t >= c.per && !c.ultimo) return 0;
      const f = c.t / c.per;
      if (f < .4) return 1 - Math.pow(1 - f / .4, 3);
      if (c.ultimo) return 1;
      const u = clamp((f - .4) / .6, 0, 1); return 1 - u * u;
    },
    iniciar(vm) {
      const n = vm.n;
      vm.nuevo = n.cargador.clone(true); vm.nuevo.name = 'cargador_nuevo'; vm.nuevo.visible = false; n.cuerpo.add(vm.nuevo);
      vm.nuevo.userData.p0 = n.cargador.position.clone();
      vm.setModo = (m) => { if (['auto', 'semi', 'rafaga'].indexOf(m) < 0) return; vm.est.modo = m; vm.emit('selector', m); };
      vm.rafaga = (k) => { vm.est.modo = 'rafaga'; def.rafaga = k || 3; };
    },
    mecanica(vm, ch, dt, ov, st) {
      const n = vm.n, e = vm.est;
      const cer = ch('cerrojo', e.cerrojoAbierto ? 1 : vm.cerAuto);
      n.cerrojo.position.copy(n.cerrojo.userData.p0); n.cerrojo.position.z += cer * REC;
      // cargador: se pliega hacia adelante (inspección) o sale y entra (recarga)
      const p0 = n.cargador.userData.p0;
      n.cargador.position.set(p0.x + ch('mx', 0), p0.y + ch('my', 0), p0.z + ch('mz', 0));
      n.cargador.rotation.set(ch('magfold', 0) * 1.45, 0, ch('mrz', 0));
      n.cargador.visible = ch('cvis', 1) > .5;
      const nv = ch('nvis', 0) > .5; vm.nuevo.visible = nv;
      if (nv) { vm.nuevo.position.set(p0.x + ch('nx', 0), p0.y + ch('ny', 0), p0.z + ch('nz', 0)); vm.nuevo.rotation.set(0, 0, 0); }
      n.reten.rotation.x = ch('reten', 0) * .5;
      let sg = ch('seguro', e.seguro ? 1 : 0);
      if (typeof sg === 'string' || (vm.anim && vm.anim.nombre === 'seguro')) { const a = vm.anim, u = clamp(a.t / .3, 0, 1); sg = lerp(a.desde, 1 - a.desde, u); }
      n.seguro.rotation.x = sg * .7;
      // culata plegable (0 desplegada .. 1 plegada)
      const k = ch('culata', e.culata);
      n.culata.rotation.y = -k * PI; n.culata.position.x = n.culata.userData.p0.x - k * .042;
      vm._cer = cer;
    },
    manos(vm, ch, ov, st) {
      const e = vm.est, M = global.MANOS_FP.POSES, n = vm.n;
      // derecha: índice en el gatillo (0 apoyado en el guardamonte, 1 apretando)
      vm._rd = (vm._rd || 0) + (((st.disparando && !e.seguro) || vm.ciclo.t < .12 ? 1 : 0) - (vm._rd || 0)) * Math.min(1, (vm._dt || .016) * 30);
      const v = ch('rdedo', vm._rd);
      const b = M.agarre_der, o = vm._pv || (vm._pv = b.slice());
      for (let i = 0; i < 21; i++) o[i] = b[i];
      o[0] = lerp(.15, .5, v); o[1] = lerp(.25, .65, v); o[2] = lerp(.1, .4, v);
      vm.manoD.pose(o);
      const mi = vm.manoI, lvis = ch('lvis', 1) > .5;
      mi.root.visible = lvis; mi.brazo.visible = lvis;
      if (lvis) {
        let x = ch('lx', P_GUARD[0]), y = ch('ly', P_GUARD[1]), z = ch('lz', P_GUARD[2]);
        if (ch('lcer', 0) > .5) z += vm._cer * REC;
        if (ch('lmag', 0) > .5) { x += ch('mx', 0); y += ch('my', 0); z += ch('mz', 0); }
        if (ch('lnuevo', 0) > .5) { x += ch('nx', 0); y += ch('ny', 0); z += ch('nz', 0); }
        mi.root.position.set(x, y, z);
        mi.root.rotation.set(ch('lrx', OR_GUARD[0]), ch('lry', OR_GUARD[1]), ch('lrz', OR_GUARD[2]), 'YXZ');
        mi.root.scale.setScalar(.82);
        mi.pose(ov.lpose || M.guardamanos);
      }
    },
    alDespachar(vm, nm) {
      if (nm === 'seguro_cambio') { vm.est.seguro = !vm.est.seguro; vm.emit(vm.est.seguro ? 'seguro_on' : 'seguro_off'); }
      if (nm === 'cerrojo_adelante') vm.spr.pos[5] -= .03;
      if (nm === 'cerrojo_atras') vm.spr.pos[5] += .05;
      if (nm === 'cargador_entra') { vm.spr.pos[4] -= .05; vm.spr.rot[3] += .2; }
      if (nm === 'cargador_sale') { vm.spr.pos[4] += .03; }
    },
    interno(vm, ev) {},
  };
  def.clips = CLIPS;
  const API = N.definir(def);
  global.ARMA_STURM_V22K = API;
})(typeof window !== 'undefined' ? window : globalThis);
