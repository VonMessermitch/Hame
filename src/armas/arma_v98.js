/* ============================================================================================
   ARMA_V98 · Fusil Veyrn V98 (9 x 56 mm R Veyrn, depósito tubular), primera persona.

   Standalone: THREE r128 + GLTFLoader r128 + manos_fp.js + nucleo_armas.js.
   Modelo base: «Low-Poly Lebel M1886» de TastyTony (CC-BY 4.0), convertido por tools/armas/convertir_v98.py.

   Uso (igual que ARMA_C10_22):
     ARMA_V98.cargar('assets/models/weapons/veyrn_v98.glb')   // o cargar() con window.V98_B64
       .then(vm => { escena.add(vm.root); vm.on('disparo', ...); vm.play('sacar'); });
     // cada cuadro:  vm.update(dt, { apuntar, velocidad, correr, giroYaw, giroPitch, enSuelo });
     vm.disparar();   // un tiro; después del tiro el arma hace sola el ciclo del cerrojo (vm.autoCiclo = false para hacerlo a mano con vm.play('cerrojo'))
     vm.play('recarga')            // cartucho por cartucho por la ventana; vm.interrumpirRecarga() cierra el cerrojo y sale (contador en vm.municion)
     vm.setBayoneta(true|false)    // aguja larga calada (animación de calar/quitar con vm.play('bayoneta_calar'|'bayoneta_quitar')); vm.play('estocada')
   Capacidad 8 = depósito tubular (el canon decía 5, corregido). El elevador y la recámara llevan un cartucho más cada uno en el modelo, pero no cuentan para el cargador.
   Eventos: sacar, guardar, disparo, ultimo_tiro, cerrojo_levanta, cerrojo_atras, vaina, cerrojo_adelante, cerrojo_baja, clic,
            recarga_inicio, cartucho, recarga_fin, recarga_interrumpida, bayoneta_cala, bayoneta_quita, estocada, revision, inspeccion, interaccion.
   ============================================================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, N = global.ARMAS_NUCLEO, E = N.euler, lerp = N.lerp, clamp = N.clamp;
  const S = 1.307 / 961.115;
  const gj = (x, y, z) => [z * S, (y - 24) * S, -(x + 285) * S];
  const CAP = 8, REC = .125, LEV = 1.35, PI = Math.PI;
  const R_MAN = .108;                          // radio de la mano al girar la manija alrededor del eje del cerrojo
  const Y_EJE = (51.3 - 24) * S;               // altura del eje del cerrojo
  const Z_MAN = -(100) * S;                    // posición Z de la manija con el cerrojo cerrado

  // orientaciones de las manos (ejes locales x, y, z de la mano en el espacio del arma; la palma mira a -y local)
  const OR_GUARD = E([0, 0, -1], [0, -1, 0], [-1, 0, 0]);   // izquierda: palma arriba bajo el guardamanos, dedos hacia la derecha
  const OR_RG = [[0, -.866, .5], [1, 0, 0], [0, .5, .866]];   // inclinada 60°: la muñeca queda atrás y el antebrazo sale natural hacia el codo
  // (antes [[0,0,1],[1,0,0],[0,1,0]])
  const _x = 0;          // derecha: palma mirando a -X (cuello de la culata), dedos hacia abajo
  const OR_VENT = [[0, 0, -1], [0, 1, 0], [1, 0, 0]];       // derecha: palma abajo, dedos hacia la izquierda (a la ventana)
  const P_FORE = [.0, -.014, -.482];
  const P_GRIP = [.034, -.002, .0];
  const P_VENT = [.056, .026, -.184];                       // frente a la ventana de carga
  const P_BOLSA = [.17, -.20, -.08];
  const P_BOCA = [.0, .03, -.98];

  const quat = (o) => { const m = new T.Matrix4().makeBasis(new T.Vector3(...o[0]), new T.Vector3(...o[1]), new T.Vector3(...o[2])); return new T.Quaternion().setFromRotationMatrix(m); };
  const Q_RG = quat(OR_RG), Q_VENT = quat(OR_VENT);

  const CLIPS = {};
  /* trazos: pre + x/y/z a partir de [t, x, y, z] */
  function trazo(pre, keys, ease) {
    const o = {};
    ['x', 'y', 'z'].forEach((ax, i) => { o[pre + ax] = keys.map(k => { const r = [k[0], k[1 + i]]; if (ease) r.push(ease); return r; }); });
    return o;
  }

  CLIPS.sacar = {
    dur: .9, bloquea: true,
    c: {
      py: [[0, -.25], [.35, .016, 'o'], [.62, -.004], [.9, 0]], pz: [[0, .14], [.35, -.01, 'o'], [.9, 0]],
      rx: [[0, -.8], [.35, .12, 'o'], [.62, -.03], [.9, 0]], rz: [[0, .3], [.5, 0, 'o']], ry: [[0, -.4], [.5, 0, 'o']],
    },
    ev: [[.02, 'sacar']],
  };
  CLIPS.guardar = {
    dur: .6, bloquea: true,
    c: { py: [[0, 0], [.6, -.26, 'i']], rx: [[0, 0], [.6, -.8, 'i']], rz: [[0, 0], [.6, .3, 'i']], pz: [[0, 0], [.6, .14, 'i']] },
    ev: [[.1, 'guardar'], [.6, '_guardada']],
  };
  CLIPS.clic = {
    dur: .3,
    c: { rdedo: [[0, 0], [.04, 1, 'o'], [.2, 0]], pz: [[0, 0], [.05, .003, 'o'], [.3, 0]] },
    ev: [[.05, 'clic']],
  };

  /* ------------------------------------------------------------------ ciclo del cerrojo (levantar, atrás, adelante, bajar) */
  // con = true: entra un cartucho nuevo; fin: «ultimo» deja el cerrojo abierto atrás
  function cicloCerrojo(ultimo) {
    const sale = ultimo ? .45 : 1.3;
    const c = {
      // la mano derecha deja la culata, agarra la manija y la trabaja
      dlibre: [[0, 0], [.001, 1, 'h'], [sale - .001, 1], [sale, 0, 'h']],
      dman: [[0, 0], [.16, 0], [.161, 1, 'h'], [sale - .16, 1], [sale - .159, 0, 'h']],
      dori: [[0, 0], [sale, 0]],
      dpose: ultimo ? [[0, 'agarre_der'], [.12, 'manija'], [.32, 'manija'], [.45, 'agarre_der']] : [[0, 'agarre_der'], [.12, 'manija'], [1.05, 'manija'], [1.3, 'agarre_der']],
      manija: ultimo ? [[0, 0], [.16, 0], [.3, 1, 'o']] : [[0, 0], [.16, 0], [.3, 1, 'o'], [.9, 1], [1.07, 0, 'i']],
      cerrojo: ultimo ? [[0, 0], [.3, 0], [.45, 1, 'o']] : [[0, 0], [.3, 0], [.52, 1, 'o'], [.68, 1], [.9, 0, 'i']],
      rx: [[0, 0], [.2, .03, 'o'], [sale - .2, .03], [sale, 0]],
      rdedo: [[0, 0], [sale, 0]],
    };
    // el elevador sube con el cartucho mientras el cerrojo está atrás, y baja cuando vuelve
    if (!ultimo) {
      c.elev = [[0, 0], [.52, 0], [.66, 1, 's'], [.8, 1], [.95, 0, 's']];
      c.celev = [[0, 0], [.55, 1, 'h'], [.8, 1], [.9, 0, 'h']];           // cartucho sobre el elevador
      c.cfeed = [[0, 0], [.66, 0], [.9, 1, 's']];                         // lo empuja el cerrojo hacia la recámara
    } else {
      c.elev = [[0, 0], [.4, 0], [.5, .7, 's']];
    }
    const ev = [[.05, 'mano_cerrojo'], [.22, 'cerrojo_levanta'], [ultimo ? .4 : .5, 'cerrojo_atras'], [ultimo ? .42 : .52, '_vaina']];
    if (!ultimo) ev.push([.9, 'cerrojo_adelante'], [1.07, 'cerrojo_baja']);
    return { dur: sale, bloquea: true, mantieneApuntar: true, c, ev, ultimo,
      alIniciar(vm, a) { a.cart = !ultimo && vm.est.municion > 0; },
      alTerminar(vm) { vm.est.listo = !ultimo && vm.est.municion > 0; vm.est.cerrojoAbierto = !!ultimo || vm.est.municion === 0; } };
  }
  CLIPS.ciclo = cicloCerrojo(false);
  CLIPS.ciclo_ultimo = cicloCerrojo(true);
  CLIPS.cerrojo = cicloCerrojo(false);                // lo mismo, a mano (cierra o abre según queden cartuchos)
  CLIPS.cerrojo.alIniciar = function (vm, a) {
    // si el cerrojo ya estaba abierto, solo se cierra
    a.cart = vm.est.municion > 0;
  };

  /* ------------------------------------------------------------------ recarga cartucho por cartucho */
  // n = cartuchos que faltan; si el cerrojo está cerrado se abre primero (0,6 s); cada cartucho 0,62 s; cierre 0,75 s
  function recarga(n, abrir) {
    const t0 = abrir ? .7 : .25, por = .62, tc = t0 + n * por, dur = tc + .85;
    const c = {
      py: [[0, 0], [.35, .02, 'o'], [tc, .02], [dur, 0]], pz: [[0, 0], [.35, -.02, 'o'], [tc, -.02], [dur, 0]],
      rx: [[0, 0], [.35, .1, 'o'], [tc + .2, .1], [dur, 0]], rz: [[0, 0], [.35, -.2, 'o'], [tc + .2, -.2], [dur, 0]], ry: [[0, 0], [.35, .1, 'o'], [tc + .2, .1], [dur, 0]],
      cvis: [[0, 0], [dur, 0]],
    };
    const dl = [[0, 0]], dm = [[0, 0]], dp = [[0, 'agarre_der']], dori = [[0, 0]], cm = [[0, 0]];
    const pos = [[0, P_GRIP[0], P_GRIP[1], P_GRIP[2]]];
    // apertura del cerrojo (mano en la manija)
    if (abrir) {
      c.manija = [[0, 0], [.2, 0], [.38, 1, 'o'], [tc + .05, 1], [tc + .45, 0, 'i']];
      c.cerrojo = [[0, 0], [.38, 0], [.62, 1, 'o'], [tc + .05, 1], [tc + .35, 0, 'i']];
      c.dman = [[0, 0], [.18, 0], [.181, 1, 'h'], [.72, 1], [.721, 0, 'h']];
      dl.push([.001, 1, 'h']);
      dp.push([.12, 'manija'], [.7, 'manija'], [.8, 'agarre_der']);
      pos.push([.18, P_GRIP[0], P_GRIP[1], P_GRIP[2]]);
    } else {
      c.manija = [[0, 1], [tc + .05, 1], [tc + .45, 0, 'i']]; c.cerrojo = [[0, 1], [tc + .05, 1], [tc + .35, 0, 'i']];
    }
    // cada cartucho: la mano baja a la bolsa, trae el cartucho, lo mete por la ventana y lo empuja con el pulgar
    const keysPos = [];
    let t = t0;
    keysPos.push([t - .1, P_GRIP[0], P_GRIP[1], P_GRIP[2]]);
    const cmx = [], cmy = [], cmz = [], cmv = [[0, 0]];
    for (let k = 0; k < n; k++) {
      const a = t, b = t + por;
      keysPos.push([a + .02, P_BOLSA[0], P_BOLSA[1], P_BOLSA[2]]);                 // coge el cartucho
      keysPos.push([a + .30, P_VENT[0] + .05, P_VENT[1] - .005, P_VENT[2] + .015]);   // lo lleva a la ventana
      keysPos.push([a + .42, P_VENT[0], P_VENT[1], P_VENT[2]]);                    // lo mete
      keysPos.push([a + .50, P_VENT[0] + .003, P_VENT[1], P_VENT[2] - .026]);      // lo empuja hacia adelante
      keysPos.push([a + .6, P_VENT[0] + .06, P_VENT[1] - .01, P_VENT[2] + .02]);
      // cartucho en la mano
      cmv.push([a + .06, 1, 'h'], [a + .52, 0, 'h']);
      dp.push([a, 'peine'], [a + .28, 'peine'], [a + .42, 'gancho'], [a + .5, 'empuje'], [a + .58, 'abierta']);
      t += por;
    }
    keysPos.push([tc + .05, P_VENT[0] + .06, P_VENT[1], P_VENT[2]]);
    keysPos.push([tc + .2, P_GRIP[0], P_GRIP[1], P_GRIP[2]]);
    // cierre: la mano agarra la manija otra vez
    c.dlibre = [[0, 0], [.001, 1, 'h'], [dur - .05, 1], [dur - .04, 0, 'h']];
    // posiciones de la mano derecha: tras la apertura vuelve a bajar
    const dk = pos.concat(abrir ? [[.82, P_GRIP[0], P_GRIP[1], P_GRIP[2]]] : []).concat(keysPos);
    // en el cierre de cerrojo la mano sigue la manija
    const trz = trazo('d', dk.concat([[tc + .22, P_GRIP[0], P_GRIP[1], P_GRIP[2]], [dur, P_GRIP[0], P_GRIP[1], P_GRIP[2]]]), 's');
    Object.assign(c, trz);
    c.dman = (abrir ? [[0, 0], [.18, 0], [.181, 1, 'h'], [.72, 1], [.721, 0, 'h']] : [[0, 0]]).concat([[tc + .21, 0], [tc + .211, 1, 'h'], [tc + .75, 1], [tc + .751, 0, 'h']]);
    c.dori = [[0, 0], [t0 - .1, 0], [t0 + .05, 1, 's']].concat([[tc + .05, 1], [tc + .25, 0, 's'], [dur, 0]]);
    dp.push([tc + .2, 'manija'], [tc + .8, 'manija'], [dur, 'agarre_der']);
    c.dpose = dp.sort((a, b) => a[0] - b[0]);
    c.cmvis = cmv;
    // el cartucho en la mano de recarga sigue a la mano (offset en el módulo)
    // mano izquierda: sostiene el arma por el guardamanos todo el tiempo
    c.lvis = [[0, 1], [dur, 1]];
    const ev = [[0, 'recarga_inicio']];
    if (abrir) ev.push([.22, 'cerrojo_levanta'], [.5, 'cerrojo_atras'], [.52, '_vaina']);
    t = t0;
    for (let k = 0; k < n; k++) { ev.push([t + .44, 'cartucho']); ev.push([t + .45, '_cartucho']); t += por; }
    ev.push([tc + .5, 'cerrojo_adelante'], [tc + .65, 'cerrojo_baja'], [dur, 'recarga_fin']);
    ev.sort((a, b) => a[0] - b[0]);
    return { dur, bloquea: true, c, ev, tCierre: tc + .05, nCart: n,
      alTerminar(vm) { vm.est.cerrojoAbierto = false; vm.est.listo = vm.est.municion > 0; } };
  }

  CLIPS.revision = {
    dur: 2.2, bloquea: true,
    c: {
      py: [[0, 0], [.3, .025, 'o'], [1.8, .025], [2.2, 0]], pz: [[0, 0], [.3, -.03, 'o'], [1.8, -.03], [2.2, 0]],
      rx: [[0, 0], [.3, .15, 'o'], [1.8, .15], [2.2, 0]], rz: [[0, 0], [.3, -.3, 'o'], [1.8, -.3], [2.2, 0]],
      dlibre: [[0, 0], [.001, 1, 'h'], [2.0, 1], [2.001, 0, 'h']], dman: [[0, 0], [.2, 0], [.201, 1, 'h'], [1.85, 1], [1.851, 0, 'h']], dori: [[0, 0], [2.2, 0]],
      dx: [[0, P_GRIP[0]], [.2, R_MAN, 'o'], [2.0, R_MAN], [2.2, P_GRIP[0]]], dy: [[0, P_GRIP[1]], [.2, Y_EJE, 'o'], [2.0, Y_EJE], [2.2, P_GRIP[1]]], dz: [[0, P_GRIP[2]], [.2, Z_MAN, 'o'], [2.0, Z_MAN], [2.2, P_GRIP[2]]],
      dpose: [[0, 'agarre_der'], [.15, 'manija'], [1.85, 'manija'], [2.1, 'agarre_der']],
      manija: [[0, 0], [.25, 0], [.5, 1, 'o'], [1.5, 1], [1.75, 0, 'i']],
      cerrojo: [[0, 0], [.5, 0], [.9, .5, 'o'], [1.3, .5], [1.6, 0, 'i']],
    },
    ev: [[.2, 'mano_cerrojo'], [.45, 'cerrojo_levanta'], [.8, 'cerrojo_atras'], [1.0, 'revision'], [1.55, 'cerrojo_adelante'], [1.75, 'cerrojo_baja']],
  };

  CLIPS.inspeccionar = {
    dur: 5.2, bloquea: true,
    c: {
      px: [[0, 0], [.5, -.04, 's'], [4.4, -.04], [5.2, 0]], py: [[0, 0], [.5, .06, 's'], [4.4, .06], [5.2, 0]], pz: [[0, 0], [.5, .1, 's'], [4.4, .1], [5.2, 0]],
      ry: [[0, 0], [.7, .35, 's'], [1.5, -.2, 's'], [2.5, -1.0, 's'], [3.2, -1.0], [4.0, .1, 's'], [5.2, 0]],
      rx: [[0, 0], [.7, .1, 's'], [1.5, .5, 's'], [2.5, .3, 's'], [3.2, .3], [5.2, 0]],
      rz: [[0, 0], [.7, -.4, 's'], [1.5, -.9, 's'], [2.5, -.3, 's'], [3.2, -.3], [5.2, 0]],
    },
    ev: [[.3, 'inspeccion']],
  };
  CLIPS.interaccion = {
    dur: 1.1,
    c: {
      py: [[0, 0], [.25, -.03, 'o'], [.9, -.03], [1.1, 0]], rx: [[0, 0], [.25, -.1, 'o'], [.9, -.1], [1.1, 0]],
      lx: [[0, P_FORE[0]], [.3, -.03, 'o'], [.7, -.03], [1.0, P_FORE[0]]], ly: [[0, P_FORE[1]], [.3, .07, 'o'], [.7, .07], [1.0, P_FORE[1]]],
      lz: [[0, P_FORE[2]], [.3, -.52, 'o'], [.42, -.58, 'i'], [.55, -.52, 'o'], [1.0, P_FORE[2]]],
      lpose: [[0, 'guardamanos'], [.3, 'palma_empuja'], [.7, 'palma_empuja'], [1.0, 'guardamanos']],
    },
    ev: [[.42, 'interaccion']],
  };

  /* bayoneta: la mano izquierda va a la boca y cala la aguja; estocada: el arma se lanza hacia adelante */
  const bayo = (poner) => ({
    dur: 1.6, bloquea: true,
    c: {
      py: [[0, 0], [.3, .02, 'o'], [1.3, .02], [1.6, 0]], rx: [[0, 0], [.3, .08, 'o'], [1.3, .08], [1.6, 0]],
      ...trazo('l', [[0, P_FORE[0], P_FORE[1], P_FORE[2]], [.4, P_BOCA[0], P_BOCA[1] - .02, P_BOCA[2] + .12], [.7, P_BOCA[0], P_BOCA[1], P_BOCA[2] + .02], [1.0, P_BOCA[0], P_BOCA[1], P_BOCA[2] + .0],
        [1.3, P_BOCA[0], P_BOCA[1], P_BOCA[2] + .12], [1.6, P_FORE[0], P_FORE[1], P_FORE[2]]], 's'),
      lpose: [[0, 'guardamanos'], [.4, 'manija'], [1.1, 'manija'], [1.4, 'guardamanos']],
      bayo: poner ? [[0, 0], [.85, 0], [1.0, 1, 'o']] : [[0, 1], [.85, 1], [1.0, 0, 'o']],
    },
    ev: [[.7, 'mano_boca'], [.92, poner ? 'bayoneta_cala' : 'bayoneta_quita']],
    alTerminar(vm) { vm.setBayoneta(poner); },
  });
  CLIPS.bayoneta_calar = bayo(true);
  CLIPS.bayoneta_quitar = bayo(false);
  CLIPS.estocada = {
    dur: .85, bloquea: true,
    c: {
      pz: [[0, 0], [.18, .05, 'o'], [.3, -.42, 'i'], [.38, -.42], [.85, 0, 's']],
      py: [[0, 0], [.18, .02, 'o'], [.3, .0], [.85, 0, 's']], rx: [[0, 0], [.18, -.05], [.3, .04], [.85, 0, 's']],
      px: [[0, 0], [.18, .03, 'o'], [.3, -.1, 'i'], [.85, 0, 's']], ry: [[0, 0], [.18, .1, 'o'], [.3, .22, 'i'], [.85, 0, 's']],
      lz: [[0, P_FORE[2]], [.18, P_FORE[2] + .04, 'o'], [.3, P_FORE[2] - .1, 'i'], [.85, P_FORE[2], 's']],
      lx: [[0, P_FORE[0]], [.85, P_FORE[0]]], ly: [[0, P_FORE[1]], [.85, P_FORE[1]]],
    },
    ev: [[.3, 'estocada']],
  };

  /* ------------------------------------------------------------------ cartuchos procedurales (9 x 56 mm R) */
  function geoCart(det) {
    const seg = det >= 2 ? 12 : 8;
    // perfil: pestaña (rim) y cuerpo ligeramente cónico con cuello; eje +Y, base en 0
    const pv = [[0, 0], [.0072, 0], [.0072, .0014], [.0056, .0017], [.0056, .0405], [.0046, .0455], [.0041, .0485], [.0041, .056], [0, .056]];
    const pb = [[.0041, .052], [.0045, .0525], [.0045, .0575], [.0040, .0655], [.0022, .0715], [0, .0725]];
    const gv = new T.LatheGeometry(pv.map(p => new T.Vector2(p[0], p[1])), seg), gb = new T.LatheGeometry(pb.map(p => new T.Vector2(p[0], p[1])), seg);
    gv.rotateX(-PI / 2); gb.rotateX(-PI / 2);
    return { gv, gb };
  }
  function mkCart(det) {
    const g = geoCart(det), c = new T.Group();
    c.add(new T.Mesh(g.gv, N.matMetal(N.COL.laton, .32, 'laton')), new T.Mesh(g.gb, N.matMetal(N.COL.plomo, .35, 'plomo')));
    return c;
  }

  /* bayoneta de aguja (tipo «Rosalie»): casquillo en la boca, brazo lateral y hoja cruciforme de 52 cm */
  function mkBayoneta() {
    const g = new T.Group(); g.name = 'bayoneta';
    const mA = N.matMetal(0x9aa0a8, .3, 'bayo'), mB = N.matMetal(0x5a6068, .4, 'bayo2');
    const casq = new T.Mesh(new T.CylinderGeometry(.0105, .0105, .05, 14, 1, true), mB); casq.rotation.x = PI / 2; casq.position.set(0, 0, .02); g.add(casq);
    const brazo = new T.Mesh(new T.BoxGeometry(.016, .007, .035), mB); brazo.position.set(.0135, 0, -.005); g.add(brazo);
    const base = new T.Mesh(new T.CylinderGeometry(.0052, .0052, .03, 8), mA); base.rotation.x = PI / 2; base.position.set(.0215, 0, -.025); g.add(base);
    // hoja: cuatro aristas (sección en cruz), afinándose
    const hoja = new T.Mesh(new T.CylinderGeometry(.0006, .0048, .50, 4, 1), mA); hoja.rotation.x = -PI / 2; hoja.rotation.y = PI / 4; hoja.position.set(.0215, 0, -.27);
    g.add(hoja);
    g.userData.largo = .55;
    return g;
  }

  /* ------------------------------------------------------------------ definición */
  const def = {
    id: 'v98', nombre: 'Fusil Veyrn V98', calibre: '9 x 56 mm R Veyrn', capacidad: CAP, b64Var: 'V98_B64',
    nodos: ['cuerpo', 'cerrojo', 'percutor', 'elevador'],
    anclas: ['boca', 'mira_delantera', 'mira_trasera', 'expulsion', 'recamara', 'ventana_carga', 'tubo_boca', 'agarre_palma', 'gatillo_punta', 'agarre_guardamanos', 'agarre_guardamanos_2', 'mejilla', 'punta_culata', 'manija_cerrojo'],
    clips: CLIPS,
    estado: { listo: true, bayoneta: false, modo: 'semi' },
    automatica: false,
    cadera: [.17, -.235, -.27, -.0, .2, -.02], distOjo: .62, pesada: 1.3, velApuntar: 7.5,
    correr: [-.06, -.1, .04, -.4, .6, .22],
    manoDer: { pos: P_GRIP, rot: [0, 0, 0], escala: .86 },
    codoD: [.3, -.75, .0], codoI: [-.45, -.7, .0], gruesoBrazo: 1,
    vaina: [[0, 0], [.0072, 0], [.0072, .0014], [.0056, .0017], [.0056, .0405], [.0046, .0455], [.0041, .0485], [.0041, .056], [0, .056]],
    vainaVel: [1.2, 1.1, .9], fogonazo: 1.7, radioBoca: .0058, expulsaAlDisparar: false,
    retroceso: { z: .028, y: .01, rx: .3, rz: .12, ry: .09, subida: .02, subidaMax: .1 },
    periodo: () => 1.0,
    autoCiclo: true,
    iniciar(vm) {
      const n = vm.n;
      vm.autoCiclo = true;
      // cartuchos: sobre el elevador, en camino a la recámara, en la mano (recarga)
      vm.cElev = mkCart(vm.detalle); n.elevador.add(vm.cElev); vm.cElev.visible = false;
      vm.cElev.rotation.y = 0;
      vm.cMano = mkCart(vm.detalle); n.cuerpo.add(vm.cMano); vm.cMano.visible = false;
      vm.cFeed = mkCart(vm.detalle); n.cuerpo.add(vm.cFeed); vm.cFeed.visible = false;
      // bayoneta en la boca
      vm.bayo = mkBayoneta(); n.boca.add(vm.bayo); vm.bayo.visible = false;
      vm.setBayoneta = (v) => { vm.est.bayoneta = !!v; vm.bayo.visible = !!v; };
      vm.interrumpirRecarga = () => {
        const a = vm.anim; if (!a || a.nombre.indexOf('recarga') !== 0) return false;
        const c = CLIPS[a.nombre]; if (a.t < c.tCierre) { vm.saltar(c.tCierre); vm.emit('recarga_interrumpida'); }
        return true;
      };
      vm.pend = null;
    },
    /* un tiro: el cartucho de la recámara se dispara y el arma hace sola el ciclo del cerrojo (o se hace a mano) */
    disparar(vm) {
      const e = vm.est;
      if (vm.ocupada) return false;
      if (!e.listo) { vm.play('clic'); return false; }
      e.municion--; e.listo = false;
      vm.ciclo.t = 0; vm.ciclo.per = .4;
      vm._despachar('disparo');
      vm.emit('_tiro');
      if (e.municion <= 0) vm.emit('ultimo_tiro');
      if (vm.autoCiclo) vm.pend = { t: .38, clip: e.municion > 0 ? 'ciclo' : 'ciclo_ultimo' };
      return true;
    },
    curvaCiclo: () => 0,
    mecanica(vm, ch, dt, ov, st) {
      const n = vm.n, e = vm.est, a = vm.anim;
      if (vm.pend) { vm.pend.t -= dt; if (vm.pend.t <= 0 && !vm.anim) { vm.play(vm.pend.clip); vm.pend = null; } }
      const ab = e.cerrojoAbierto ? 1 : 0;
      const lev = ch('manija', ab), cer = ch('cerrojo', ab);
      n.cerrojo.rotation.z = lev * LEV;
      n.cerrojo.position.z = n.cerrojo.userData.p0.z + cer * REC;
      n.percutor.position.z = n.percutor.userData.p0.z + lev * .008;
      n.elevador.rotation.x = -ch('elev', ab ? .7 : 0) * .5;
      vm._lev = lev; vm._cer = cer;
      // cartuchos procedurales
      const ce = ch('celev', 0) > .5 && (!a || a.cart !== false);
      vm.cElev.visible = ce; if (ce) { vm.cElev.position.set(0, .0075, .035); }
      const cf = ch('cfeed', 0);
      vm.cFeed.visible = ch('celev', 0) > .5 && cf > .001 && (!a || a.cart !== false) && cf < .99;
      if (vm.cFeed.visible) { const rc = vm.n.recamara.position; vm.cFeed.position.set(rc.x, rc.y - .002, rc.z + .06 - cf * .06 + .02 + cer * REC); vm.cElev.visible = false; }
      const cm = ch('cmvis', 0) > .5; vm.cMano.visible = cm;
      if (cm) { const q = vm.manoD.root.position; vm.cMano.position.set(q.x - .012, q.y - .04, q.z - .02); vm.cMano.rotation.set(0, 0, 0); }
      // bayoneta (aparece al calar)
      const bv = ch('bayo', e.bayoneta ? 1 : 0); vm.bayo.visible = bv > .5 || e.bayoneta;
      vm.bayo.position.z = (1 - clamp(bv, 0, 1)) * .1 * (e.bayoneta ? 0 : 1);
    },
    manos(vm, ch, ov, st) {
      const e = vm.est, M = global.MANOS_FP.POSES;
      const R = vm.manoD.root;
      // --- derecha: en la culata (índice en el gatillo) o libre (manija, ventana de carga)
      const libre = ch('dlibre', 0) > .5;
      vm._rd = (vm._rd || 0) + ((vm.ciclo.t < .12 ? 1 : 0) - (vm._rd || 0)) * Math.min(1, (vm._dt || .016) * 30);
      const rd = ch('rdedo', vm._rd);
      let pose = ov.dpose;
      if (!pose || !libre) { const b = M.agarre_der, o = vm._pv || (vm._pv = b.slice()); for (let i = 0; i < 21; i++) o[i] = b[i]; o[0] = lerp(.12, .45, rd); o[1] = lerp(.22, .6, rd); o[2] = lerp(.1, .4, rd); o[3] = .5; pose = o; }
      vm.manoD.pose(pose);
      if (libre) {
        let x = ch('dx', P_GRIP[0]), y = ch('dy', P_GRIP[1]), z = ch('dz', P_GRIP[2]);
        let roll = 0;
        if (ch('dman', 0) > .5) {          // la mano sigue la manija mientras gira y retrocede
          const th = vm._lev * LEV;
          x = Math.cos(th) * R_MAN; y = Y_EJE + Math.sin(th) * R_MAN; z = Z_MAN + vm._cer * REC; roll = th;
        }
        R.position.set(x, y, z);
        const q = Q_RG.clone().slerp(Q_VENT, ch('dori', 0));
        if (roll) q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), roll));
        R.quaternion.copy(q);
      } else { R.position.set(...P_GRIP); R.quaternion.copy(Q_RG); }
      // --- izquierda: en el guardamanos (por abajo), salvo que la animación la lleve a otro lado
      const mi = vm.manoI, lvis = ch('lvis', 1) > .5;
      mi.root.visible = lvis; mi.brazo.visible = lvis;
      if (lvis) {
        mi.root.position.set(ch('lx', P_FORE[0]), ch('ly', P_FORE[1]), ch('lz', P_FORE[2]));
        mi.root.rotation.set(ch('lrx', OR_GUARD[0]), ch('lry', OR_GUARD[1]), ch('lrz', OR_GUARD[2]), 'YXZ');
        mi.root.scale.setScalar(.86);
        mi.pose(ov.lpose || M.guardamanos);
      }
    },
    alDespachar(vm, nm) {
      if (nm === 'cerrojo_adelante') vm.spr.pos[5] -= .03;
      if (nm === 'cerrojo_atras') vm.spr.pos[5] += .05;
      if (nm === 'cerrojo_levanta') vm.spr.rot[3] += .08;
      if (nm === 'cartucho') { vm.spr.pos[4] -= .02; }
      if (nm === 'estocada') { vm.spr.pos[5] -= .1; vm.spr.rot[3] -= .2; }
    },
    interno(vm, ev) {
      const e = vm.est;
      if (ev === '_cartucho') { e.municion = Math.min(CAP, e.municion + 1); }
    },
  };
  // recarga: se genera el clip según cuántos cartuchos faltan
  def.clips = CLIPS;
  const API = N.definir(def);
  const Clase = API.Clase, playOrig = Clase.prototype.play;
  Clase.prototype.play = function (nombre, op) {
    if (nombre === 'recarga' || nombre === 'recarga_tactica') {
      const falta = clamp(op && op.faltan !== undefined ? op.faltan : CAP - this.est.municion, 1, CAP);
      const abrir = !this.est.cerrojoAbierto;
      const k = 'recarga_' + falta + (abrir ? 'a' : 'c');
      if (!CLIPS[k]) CLIPS[k] = recarga(falta, abrir);
      return playOrig.call(this, k, op);
    }
    if (nombre === 'cerrojo') { if (this.est.cerrojoAbierto) { this.est.cerrojoAbierto = false; } }
    return playOrig.call(this, nombre, op);
  };
  // el nombre de animación de una recarga en curso sigue empezando por «recarga»
  global.ARMA_V98 = API;
})(typeof window !== 'undefined' ? window : globalThis);
