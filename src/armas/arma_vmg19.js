/* ============================================================================================
   ARMA_VMG19 · Fusil ametrallador de Veyrn V-MG 19 «Karsk» (9 x 56 mm R Veyrn, cargador de 26), primera persona.

   Standalone: THREE r128 + GLTFLoader r128 + manos_fp.js + nucleo_armas.js.
   Modelo base: «Low-Poly BAR 1918» de TastyTony (CC-BY 4.0), convertido por tools/armas/convertir_vmg19.py
   (cargador alargado un 30 % para los 26 cartuchos).

   Uso (igual que ARMA_C10_22):
     ARMA_VMG19.cargar('assets/models/weapons/veyrn_vmg19.glb')   // o cargar() con window.VMG19_B64
       .then(vm => { escena.add(vm.root); vm.on('disparo', ...); vm.play('sacar'); });
     // cada cuadro:  vm.update(dt, { apuntar, velocidad, correr, giroYaw, giroPitch, enSuelo, disparando, apoyado });
     vm.disparar();                       // un tiro (o clic)  ·  disparando:true = fuego automático a la cadencia del selector
     vm.setModo('semi' | 'lento' | 'rapido')   // selector: tiro a tiro, automático lento (~400/min), rápido (~600/min); vm.play('selector') lo cicla con animación
     vm.play('recarga' | 'recarga_tactica' | 'armar' | 'revision' | 'inspeccionar' | 'interaccion' | 'bipode_desplegar' | 'bipode_plegar')
     vm.setApoyo(true)  con el bípode desplegado el retroceso baja a un tercio (o st.apoyado en update)
   Eventos: sacar, guardar, disparo, ultimo_tiro, cerrojo_atras, cerrojo_adelante, cerrojo_trabado, clic, selector, recarga_inicio,
            mano_cargador, reten, cargador_sale, cargador_entra, mano_manija, recarga_fin, bipode_abre, bipode_cierra, revision, inspeccion, interaccion.
   ============================================================================================ */
(function (global) {
  'use strict';
  const T = global.THREE, N = global.ARMAS_NUCLEO, E = N.euler, lerp = N.lerp, clamp = N.clamp;
  const S = 1.214 / 149.665;
  const gj = (x, y, z) => [z * S, (y + 1.5) * S, -(x + 46) * S];
  const CAP = 26, REC = .097, PI = Math.PI;
  const RPM = { lento: 400, rapido: 600, semi: 450 };

  const OR_GUARD = E([0, 0, -1], [0, -1, 0], [-1, 0, 0]);   // izquierda bajo el guardamanos, palma arriba
  const OR_MAG = E([0, 1, 0], [-1, 0, 0], [0, 0, 1]);       // izquierda: palma mirando a +X (desde la izquierda), dedos adelante
  const OR_TOP = E([0, 0, 1], [0, 1, 0], [-1, 0, 0]);
  const OR_RG = [[0, -.866, .5], [1, 0, 0], [0, .5, .866]];   // inclinada 60°: la muñeca queda atrás y el antebrazo sale natural hacia el codo
  // (antes [[0,0,1],[1,0,0],[0,1,0]])
  const _x = 0;          // derecha: palma a -X sobre el cuello de la culata, dedos hacia abajo
  const quat = (o) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(...o[0]), new T.Vector3(...o[1]), new T.Vector3(...o[2])));
  const Q_RG = quat(OR_RG);
  const ORI = (eje, keys) => keys.map(k => [k[0], k[1][eje === 'x' ? 0 : eje === 'y' ? 1 : 2], 's']);
  const ORIS = (keys) => ({ lrx: ORI('x', keys), lry: ORI('y', keys), lrz: ORI('z', keys) });

  const P_FORE = [0, -.012, -.60];
  const P_GRIP = [.034, -.004, 0];
  const P_MAG = [-.048, -.036, -.268];
  const P_MANIJA = [-.062, .04, -.06];       // la mano engancha la manija de carga (izquierda) con los dedos
  const P_BIPODE = [.0, -.02, -.79];
  const P_BOLSA = [-.20, -.30, -.18];

  function trazo(pre, keys, ease) {
    const o = {};
    ['x', 'y', 'z'].forEach((ax, i) => { o[pre + ax] = keys.map(k => { const r = [k[0], k[1 + i]]; if (ease) r.push(ease); return r; }); });
    return o;
  }

  const CLIPS = {};
  CLIPS.sacar = {
    dur: 1.0, bloquea: true,
    c: {
      py: [[0, -.28], [.4, .016, 'o'], [.7, -.004], [1.0, 0]], pz: [[0, .14], [.4, -.01, 'o'], [1.0, 0]],
      rx: [[0, -.8], [.4, .1, 'o'], [.7, -.03], [1.0, 0]], rz: [[0, .3], [.55, 0, 'o']], ry: [[0, -.4], [.55, 0, 'o']],
    },
    ev: [[.02, 'sacar']],
  };
  CLIPS.guardar = {
    dur: .65, bloquea: true,
    c: { py: [[0, 0], [.65, -.28, 'i']], rx: [[0, 0], [.65, -.8, 'i']], rz: [[0, 0], [.65, .3, 'i']], pz: [[0, 0], [.65, .14, 'i']] },
    ev: [[.1, 'guardar'], [.65, '_guardada']],
  };
  CLIPS.clic = {
    dur: .3,
    c: { rdedo: [[0, 0], [.04, 1, 'o'], [.2, 0]], pz: [[0, 0], [.05, .003, 'o'], [.3, 0]] },
    ev: [[.05, 'clic']],
  };

  /* recarga: la mano izquierda aprieta el retén, saca el cargador, pone el nuevo y tira de la manija de carga */
  function recarga(completa) {
    const D = completa ? 5.0 : 3.5;
    const lh = [
      [0, P_FORE[0], P_FORE[1], P_FORE[2]], [.6, P_MAG[0], P_MAG[1], P_MAG[2]], [.8, P_MAG[0], P_MAG[1], P_MAG[2]],
      [1.3, P_MAG[0] - .05, P_MAG[1] - .2, P_MAG[2] + .02], [1.7, -.22, -.34, -.22], [1.9, -.24, -.36, -.2], [2.0, -.2, -.33, -.22],
      [2.35, P_MAG[0] - .04, P_MAG[1] - .13, P_MAG[2]], [2.65, P_MAG[0], P_MAG[1], P_MAG[2]], [2.85, P_MAG[0], P_MAG[1] - .005, P_MAG[2]],
    ];
    let cierre = [];
    if (completa) {
      lh.push([3.1, P_MAG[0] - .02, P_MAG[1] + .05, P_MAG[2] + .06], [3.5, P_MANIJA[0], P_MANIJA[1], P_MANIJA[2]], [3.6, P_MANIJA[0], P_MANIJA[1], P_MANIJA[2]],
        [4.3, P_MANIJA[0], P_MANIJA[1], P_MANIJA[2]], [4.6, P_FORE[0], P_FORE[1], P_FORE[2]]);
    } else lh.push([3.1, P_FORE[0], P_FORE[1], P_FORE[2]]);
    const fin = completa ? 4.6 : 3.1;
    const oo = completa ? [[0, OR_GUARD], [.6, OR_MAG], [2.85, OR_MAG], [3.5, OR_MAG], [4.3, OR_MAG], [4.6, OR_GUARD]] : [[0, OR_GUARD], [.6, OR_MAG], [2.85, OR_MAG], [3.1, OR_GUARD]];
    const c = Object.assign({
      py: [[0, 0], [.4, .035, 'o'], [D - .6, .035], [D, 0]], pz: [[0, 0], [.4, -.03, 'o'], [D - .6, -.03], [D, 0]],
      rx: [[0, 0], [.4, .1, 'o'], [D - .6, .1], [D, 0]], rz: [[0, 0], [.4, -.14, 'o'], [D - .6, -.14], [D, 0]], ry: [[0, 0], [.4, .05, 'o'], [D - .6, .05], [D, 0]],
      lpose: completa ? [[0, 'guardamanos'], [.5, 'guardamanos'], [.62, 'cargador'], [1.6, 'cargador'], [1.75, 'abierta'], [1.9, 'cargador'], [2.8, 'cargador'], [2.95, 'abierta'], [3.3, 'gancho'], [4.3, 'gancho'], [4.6, 'guardamanos']]
        : [[0, 'guardamanos'], [.5, 'guardamanos'], [.62, 'cargador'], [1.6, 'cargador'], [1.75, 'abierta'], [1.9, 'cargador'], [2.8, 'cargador'], [3.1, 'guardamanos']],
      lvis: [[0, 1], [D, 1]],
      cvis: [[0, 1], [1.7, 1], [1.71, 0, 'h'], [D, 0]], nvis: [[0, 0], [1.89, 0], [1.9, 1, 'h'], [D, 1]],
      mx: [[0, 0], [.8, 0], [1.3, -.05, 's'], [1.7, -.2, 's']], my: [[0, 0], [.8, 0], [1.3, -.2, 's'], [1.7, -.34, 's']], mz: [[0, 0], [.8, 0], [1.3, .02, 's'], [1.7, .0]],
      mrx: [[0, 0], [.8, 0], [1.7, -.5, 's']],
      nx: [[0, -.2], [1.9, -.2], [2.35, -.04, 's'], [2.65, 0, 's']], ny: [[0, -.35], [1.9, -.35], [2.35, -.12, 's'], [2.65, 0, 'i']], nz: [[0, 0], [2.65, 0]],
      nrx: [[0, .5], [2.0, .5], [2.35, .35, 's'], [2.65, .0, 'i']],
      reten: [[0, 0], [.6, 0], [.68, 1, 'o'], [1.5, 1], [1.6, 0, 'o']],
      rdedo: [[0, 0], [D, 0]],
      lmag: [[0, 0], [.8, 1, 'h'], [1.71, 0, 'h']], lnuevo: [[0, 0], [1.9, 1, 'h'], [2.9, 0, 'h']],
    }, trazo('l', lh, 's'), ORIS(oo));
    // manija de carga: se tira hacia atrás (arrastra el cerrojo) y se suelta
    if (completa) {
      c.manija = [[0, 0], [3.6, 0], [3.95, 1, 'o'], [4.0, 1], [4.3, 0, 'i']];
      c.cerrojo = c.manija; c.lcer = [[0, 0], [3.5, 1, 'h'], [4.32, 0, 'h']];
    } else { c.lcer = [[0, 0], [D, 0]]; }
    const ev = [[0, 'recarga_inicio'], [.62, 'mano_cargador'], [.7, 'reten'], [.78, 'cargador_sale'], [2.6, 'cargador_entra']];
    if (completa) ev.push([3.5, 'mano_manija'], [3.9, 'cerrojo_atras'], [4.28, 'cerrojo_adelante']);
    ev.push([D, 'recarga_fin']);
    return { dur: D, bloquea: true, c, ev, alTerminar(vm) { vm.est.municion = CAP; vm.est.cerrojoAbierto = false; } };
  }
  CLIPS.recarga = recarga(true);
  CLIPS.recarga_tactica = recarga(false);

  // armar / revisar: la mano izquierda tira de la manija de carga
  const armar = (parcial) => ({
    dur: 1.8, bloquea: true,
    c: {
      py: [[0, 0], [.3, .03, 'o'], [1.4, .03], [1.8, 0]], pz: [[0, 0], [.3, -.03, 'o'], [1.4, -.03], [1.8, 0]], rx: [[0, 0], [.3, .1, 'o'], [1.4, .1], [1.8, 0]], rz: [[0, 0], [.3, -.15, 'o'], [1.4, -.15], [1.8, 0]],
      lvis: [[0, 1], [1.8, 1]], lpose: [[0, 'guardamanos'], [.3, 'guardamanos'], [.5, 'gancho'], [1.2, 'gancho'], [1.5, 'guardamanos']],
      ...trazo('l', [[0, P_FORE[0], P_FORE[1], P_FORE[2]], [.55, P_MANIJA[0], P_MANIJA[1], P_MANIJA[2]], [1.2, P_MANIJA[0], P_MANIJA[1], P_MANIJA[2]], [1.55, P_FORE[0], P_FORE[1], P_FORE[2]]], 's'),
      ...ORIS([[0, OR_GUARD], [.55, OR_MAG], [1.2, OR_MAG], [1.55, OR_GUARD]]),
      lcer: [[0, 0], [.5, 1, 'h'], [1.3, 0, 'h']],
      manija: [[0, 0], [.6, 0], [parcial ? .85 : .9, parcial ? .6 : 1, 'o'], [parcial ? 1.1 : 1.0, parcial ? .6 : 1], [1.2, 0, 'i']],
      cerrojo: [[0, 0], [.6, 0], [parcial ? .85 : .9, parcial ? .6 : 1, 'o'], [parcial ? 1.1 : 1.0, parcial ? .6 : 1], [1.2, 0, 'i']],
    },
    ev: [[.5, 'mano_manija'], [.85, 'cerrojo_atras'], [parcial ? .95 : 1.0, parcial ? 'revision' : 'cerrojo_trabado'], [1.15, 'cerrojo_adelante']],
    alTerminar(vm) { if (!parcial && vm.est.municion > 0) vm.est.cerrojoAbierto = false; },
  });
  CLIPS.armar = armar(false);
  CLIPS.revision = armar(true);

  CLIPS.selector = {
    dur: .55,
    c: { rz: [[0, 0], [.12, -.06, 'o'], [.5, 0]], rdedo: [[0, 0], [.2, 0]] },
    ev: [[.2, 'selector_cambio']],
    alIniciar(vm, a) { const ord = ['semi', 'lento', 'rapido']; a.de = ord.indexOf(vm.est.modo); a.a = (a.de + 1) % 3; },
  };
  CLIPS.inspeccionar = {
    dur: 5.4, bloquea: true,
    c: {
      px: [[0, 0], [.5, -.04, 's'], [4.6, -.04], [5.4, 0]], py: [[0, 0], [.5, .06, 's'], [4.6, .06], [5.4, 0]], pz: [[0, 0], [.5, .1, 's'], [4.6, .1], [5.4, 0]],
      ry: [[0, 0], [.7, .35, 's'], [1.5, -.2, 's'], [2.5, -1.0, 's'], [3.4, -1.0], [4.2, .1, 's'], [5.4, 0]],
      rx: [[0, 0], [.7, .1, 's'], [1.5, .5, 's'], [2.5, .3, 's'], [3.4, .3], [5.4, 0]],
      rz: [[0, 0], [.7, -.4, 's'], [1.5, -.9, 's'], [2.5, -.3, 's'], [3.4, -.3], [5.4, 0]],
      selector: [[0, 0], [1.0, 0], [1.4, 1, 'o'], [1.9, 1], [2.2, 0, 'i']],
    },
    ev: [[.3, 'inspeccion'], [1.4, 'selector']],
  };
  CLIPS.interaccion = {
    dur: 1.1,
    c: {
      py: [[0, 0], [.25, -.03, 'o'], [.9, -.03], [1.1, 0]], rx: [[0, 0], [.25, -.1, 'o'], [.9, -.1], [1.1, 0]],
      lx: [[0, P_FORE[0]], [.3, -.03, 'o'], [.7, -.03], [1.0, P_FORE[0]]], ly: [[0, P_FORE[1]], [.3, .07, 'o'], [.7, .07], [1.0, P_FORE[1]]],
      lz: [[0, P_FORE[2]], [.3, -.68, 'o'], [.42, -.74, 'i'], [.55, -.68, 'o'], [1.0, P_FORE[2]]],
      lpose: [[0, 'guardamanos'], [.3, 'palma_empuja'], [.7, 'palma_empuja'], [1.0, 'guardamanos']],
    },
    ev: [[.42, 'interaccion']],
  };
  // bípode: la mano izquierda lo suelta del cañón y las patas bajan en abanico
  const bip = (abrir) => ({
    dur: 1.5, bloquea: true,
    c: {
      py: [[0, 0], [.3, .02, 'o'], [1.2, .02], [1.5, 0]], rx: [[0, 0], [.3, .1, 'o'], [1.2, .1], [1.5, 0]],
      ...trazo('l', [[0, P_FORE[0], P_FORE[1], P_FORE[2]], [.4, P_BIPODE[0], P_BIPODE[1], P_BIPODE[2]], [1.0, P_BIPODE[0], P_BIPODE[1], P_BIPODE[2]], [1.4, P_FORE[0], P_FORE[1], P_FORE[2]]], 's'),
      lpose: [[0, 'guardamanos'], [.4, 'gancho'], [1.0, 'gancho'], [1.4, 'guardamanos']],
      ...ORIS([[0, OR_GUARD], [.4, OR_GUARD], [1.4, OR_GUARD]]),
      bip: abrir ? [[0, 0], [.5, 0], [1.05, 1, 'b']] : [[0, 1], [.5, 1], [1.05, 0, 's']],
    },
    ev: [[.7, abrir ? 'bipode_abre' : 'bipode_cierra']],
    alTerminar(vm) { vm.est.bipode = abrir; if (!abrir) vm.est.apoyada = false; },
  });
  CLIPS.bipode_desplegar = bip(true);
  CLIPS.bipode_plegar = bip(false);

  /* bípode procedural: dos patas con pie, articuladas bajo el cañón; plegadas miran hacia la boca */
  function mkBipode() {
    const g = new T.Group(); g.name = 'bipode';
    const mA = N.matMetal(0x30343a, .45, 'bip'), mB = N.matMetal(0x6a7078, .35, 'bip2');
    const abrazadera = new T.Mesh(new T.CylinderGeometry(.0135, .0135, .03, 12), mA); abrazadera.rotation.x = PI / 2; g.add(abrazadera);
    g.userData.patas = [];
    for (const k of [-1, 1]) {
      const pivote = new T.Group(); pivote.position.set(k * .012, -.008, 0); g.add(pivote);
      const pata = new T.Group(); pivote.add(pata);
      const tubo = new T.Mesh(new T.CylinderGeometry(.0045, .0055, .21, 8), mA); tubo.rotation.x = PI / 2; tubo.position.z = -.105; pata.add(tubo);
      const tubo2 = new T.Mesh(new T.CylinderGeometry(.0038, .0043, .1, 8), mB); tubo2.rotation.x = PI / 2; tubo2.position.z = -.255; pata.add(tubo2);
      const pie = new T.Mesh(new T.BoxGeometry(.016, .006, .03), mA); pie.position.set(0, -.004, -.31); pata.add(pie);
      g.userData.patas.push({ pivote, k });
    }
    return g;
  }

  const def = {
    id: 'vmg19', nombre: 'V-MG 19 «Karsk»', calibre: '9 x 56 mm R Veyrn', capacidad: CAP, b64Var: 'VMG19_B64',
    nodos: ['cuerpo', 'cerrojo', 'brazo_cerrojo', 'cargador', 'cartuchos_a', 'cartuchos_b', 'manija', 'pasador', 'selector'],
    anclas: ['boca', 'mira_delantera', 'mira_trasera', 'expulsion', 'recamara', 'cargador_asiento', 'gatillo_punta', 'agarre_palma', 'agarre_guardamanos', 'agarre_cargador', 'bipode_pivote', 'mejilla', 'punta_culata', 'manija_carga', 'pasador_punta'],
    clips: CLIPS,
    estado: { modo: 'rapido', bipode: false, apoyada: false },
    cadera: [.15, -.215, -.28, .0, .18, -.02], distOjo: .36, pesada: 1.7, velApuntar: 6,
    correr: [-.07, -.12, .05, -.4, .6, .22],
    manoDer: { pos: P_GRIP, rot: [0, 0, 0], escala: .88 },
    codoD: [.3, -.75, .0], codoI: [-.45, -.7, .0], gruesoBrazo: 1,
    vaina: [[0, 0], [.0072, 0], [.0072, .0014], [.0056, .0017], [.0056, .0405], [.0046, .0455], [.0041, .0485], [.0041, .056], [0, .056]],
    vainaVel: [1.3, 1.2, .7], fogonazo: 1.9, radioBoca: .0062,
    retroceso: { z: .02, y: .006, rx: .14, rz: .1, ry: .07, subida: .004, subidaMax: .09 },
    cerrojoAbiertoVacio: true,
    periodo: (vm) => 60 / RPM[vm.est.modo || 'rapido'],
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
      vm.bip = mkBipode(); n.bipode_pivote.add(vm.bip); vm.bip.visible = true;
      vm.setModo = (m) => { if (!RPM[m]) return; vm.est.modo = m; vm.emit('selector', m); };
      vm.setApoyo = (v) => { vm.est.apoyada = !!v; };
      vm.setBipode = (v) => { vm.est.bipode = !!v; };
      n.cargador.userData.r0 = n.cargador.rotation.clone();
    },
    mecanica(vm, ch, dt, ov, st) {
      const n = vm.n, e = vm.est;
      if (st.apoyado !== undefined) e.apoyada = !!st.apoyado;
      const ab = e.cerrojoAbierto ? 1 : 0;
      const cer = ch('cerrojo', ab ? 1 : vm.cerAuto);
      n.cerrojo.position.copy(n.cerrojo.userData.p0); n.cerrojo.position.z += cer * REC;
      n.brazo_cerrojo.position.copy(n.brazo_cerrojo.userData.p0); n.brazo_cerrojo.position.z += cer * REC;
      const man = ch('manija', 0);
      n.manija.position.copy(n.manija.userData.p0); n.manija.position.z += man * .09;
      vm._cer = Math.max(cer, man);
      vm._man = man;
      // cargador
      const p0 = n.cargador.userData.p0;
      n.cargador.position.set(p0.x + ch('mx', 0), p0.y + ch('my', 0), p0.z + ch('mz', 0));
      n.cargador.rotation.set(ch('mrx', 0), 0, 0);
      n.cargador.visible = ch('cvis', 1) > .5;
      const nv = ch('nvis', 0) > .5; vm.nuevo.visible = nv;
      if (nv) { vm.nuevo.position.set(p0.x + ch('nx', 0), p0.y + ch('ny', 0), p0.z + ch('nz', 0)); vm.nuevo.rotation.set(ch('nrx', 0), 0, 0); }
      // selector: posición según el modo (o animada)
      let sel = { semi: 0, lento: .65, rapido: 1.3 }[e.modo];
      const a = vm.anim;
      if (a && a.nombre === 'selector') { const ord = [0, .65, 1.3]; sel = lerp(ord[a.de], ord[a.a], clamp((a.t - .08) / .15, 0, 1)); }
      if (ov.selector !== undefined) sel = ov.selector * 1.3;
      n.selector.rotation.x = sel;
      // bípode: plegado (patas hacia la boca) o desplegado
      const bk = ch('bip', e.bipode ? 1 : 0);
      for (const p of vm.bip.userData.patas) { p.pivote.rotation.x = -bk * 1.4; p.pivote.rotation.z = p.k * bk * .28; }
    },
    manos(vm, ch, ov, st) {
      const e = vm.est, M = global.MANOS_FP.POSES;
      // derecha en el cuello de la culata, índice en el gatillo
      vm._rd = (vm._rd || 0) + (((st.disparando && !e.seguro) || vm.ciclo.t < .1 ? 1 : 0) - (vm._rd || 0)) * Math.min(1, (vm._dt || .016) * 30);
      const v = ch('rdedo', vm._rd);
      const b = M.agarre_der, o = vm._pv || (vm._pv = b.slice());
      for (let i = 0; i < 21; i++) o[i] = b[i];
      o[0] = lerp(.12, .45, v); o[1] = lerp(.22, .6, v); o[2] = lerp(.1, .4, v); o[3] = .5;
      vm.manoD.pose(o);
      vm.manoD.root.position.set(...P_GRIP); vm.manoD.root.quaternion.copy(Q_RG);
      // izquierda: bajo el guardamanos
      const mi = vm.manoI, lvis = ch('lvis', 1) > .5;
      mi.root.visible = lvis; mi.brazo.visible = lvis;
      if (lvis) {
        let x = ch('lx', P_FORE[0]), y = ch('ly', P_FORE[1]), z = ch('lz', P_FORE[2]);
        if (ch('lcer', 0) > .5) z += vm._man * .09;
        if (ch('lmag', 0) > .5) { x += ch('mx', 0); y += ch('my', 0); z += ch('mz', 0); }
        if (ch('lnuevo', 0) > .5) { x += ch('nx', 0); y += ch('ny', 0); z += ch('nz', 0); }
        mi.root.position.set(x, y, z);
        mi.root.rotation.set(ch('lrx', OR_GUARD[0]), ch('lry', OR_GUARD[1]), ch('lrz', OR_GUARD[2]), 'YXZ');
        mi.root.scale.setScalar(.88);
        mi.pose(ov.lpose || M.guardamanos);
      }
    },
    alDespachar(vm, nm) {
      if (nm === 'selector_cambio') { const ord = ['semi', 'lento', 'rapido']; vm.est.modo = ord[(ord.indexOf(vm.est.modo) + 1) % 3]; vm.emit('selector', vm.est.modo); }
      if (nm === 'cerrojo_adelante') vm.spr.pos[5] -= .03;
      if (nm === 'cerrojo_atras') vm.spr.pos[5] += .05;
      if (nm === 'cargador_entra') { vm.spr.pos[4] -= .05; vm.spr.rot[3] += .2; }
      if (nm === 'cargador_sale') { vm.spr.pos[4] += .03; }
      if (nm === 'bipode_abre') { vm.spr.pos[4] -= .02; }
    },
  };
  def.clips = CLIPS;
  global.ARMA_VMG19 = N.definir(def);
})(typeof window !== 'undefined' ? window : globalThis);
