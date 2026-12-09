/* ============================================================================================
   ARMA_C10_22  ·  Pistola reglamentaria de Eisenmark C10/22 (9,6 x 19 mm), vista en primera persona.

   Standalone: solo THREE r128 + THREE.GLTFLoader r128 (vendor/GLTFLoader.r128.js).
   Modelo base: «C96 pistol» de luka.macurov (CC-BY 4.0), convertido por tools/armas/convertir_c10_22.py.

   Uso:
     ARMA_C10_22.cargar('assets/models/weapons/eisenmark_c10_22.glb')   // URL relativa
     ARMA_C10_22.cargar()                                              // GLB embebido (window.C10_22_B64)
       .then(vm => { escena.add(vm.root); vm.on('disparo', ...); vm.play('sacar'); });
     // cada cuadro:  vm.update(dt, { apuntar:true, velocidad:3.2, correr:false, giroYaw:0, giroPitch:0 });
     vm.disparar();        // gasta 1 cartucho y anima (o hace «clic» si no hay)
     vm.play('recarga');   // peine de 10 desde arriba; 'recarga_tactica', 'revision', 'inspeccionar', ...

   Convenciones: la cámara del juego mira a -Z desde el origen. vm.root se agrega a la escena de vista
   (VM13.scene) igual que w.root de mkVMPistol13. Unidades: metros. Detalle: vm.setDetalle(0..3).
   ============================================================================================ */
(function (global) {
  'use strict';
  const T = global.THREE;
  if (!T) throw new Error('ARMA_C10_22 necesita THREE r128');

  const CAPACIDAD = 10;
  const S = 0.312 / 473;                       // m por unidad del modelo fuente
  const gj = (x, y, z) => [-x * S, (y + 61) * S, -(z + 196) * S];   // fuente -> espacio del arma

  /* ------------------------------------------------------------------ utilidades */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const EA = {
    l: x => x,
    s: x => x * x * (3 - 2 * x),
    o: x => 1 - Math.pow(1 - x, 3),
    i: x => x * x * x,
    b: x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },
    h: x => (x < 1 ? 0 : 1),
  };
  function evalPista(p, t) {
    const n = p.length;
    if (t <= p[0][0]) return p[0][1];
    if (t >= p[n - 1][0]) return p[n - 1][1];
    let i = 1;
    while (i < n - 1 && t > p[i][0]) i++;
    const a = p[i - 1], b = p[i];
    const u = (EA[b[2] || 's'])((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
    if (typeof a[1] === 'number') return a[1] + (b[1] - a[1]) * u;
    const r = new Array(a[1].length);
    for (let k = 0; k < r.length; k++) r[k] = a[1][k] + (b[1][k] - a[1][k]) * u;
    return r;
  }

  /* ------------------------------------------------------------------ entorno falso para los metales */
  let _env = null;
  function entorno() {
    if (_env) return _env;
    const mk = (fn) => { const c = document.createElement('canvas'); c.width = c.height = 64; fn(c.getContext('2d')); return c; };
    const lado = (soft) => mk(x => {
      const g = x.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, '#d9e2f0'); g.addColorStop(.45, '#8d99aa'); g.addColorStop(.5, '#4a4a48'); g.addColorStop(1, '#14120f');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      if (soft) { x.fillStyle = 'rgba(255,244,220,.95)'; x.fillRect(14, 8, 36, 16); }
    });
    const arriba = mk(x => { x.fillStyle = '#e8eef8'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff'; x.fillRect(16, 16, 32, 32); });
    const abajo = mk(x => { x.fillStyle = '#17130e'; x.fillRect(0, 0, 64, 64); });
    _env = new T.CubeTexture([lado(true), lado(false), arriba, abajo, lado(false), lado(true)]);
    _env.needsUpdate = true;
    return _env;
  }

  /* ------------------------------------------------------------------ materiales y geometrías comunes */
  const COL = { guante: 0x3a2a1c, guante2: 0x2a1c12, manga: 0x404a56, manga2: 0x2f3842, laton: 0xc8a040, plomo: 0x9a5a38, peine: 0x6c6e72 };
  function mat(c, o) { return new T.MeshLambertMaterial(Object.assign({ color: c }, o || {})); }
  const _geo = {};
  function G(k, f) { return _geo[k] || (_geo[k] = f()); }

  /* ================================================================================================
     MANOS (estilo de mkVMPistol13: guante de cuero y manga; ahora con dedos articulados de 3 falanges)
     Marco de la mano: los dedos apuntan a -Z, el dorso es +Y, la palma mira a -Y.
     lado = +1 mano derecha (pulgar en -X), -1 izquierda (pulgar en +X).
     Pose = 21 números: 4 dedos [c1,c2,c3,abre] (índice..meñique) + pulgar [giro, rol, c1, c2, c3].
     ================================================================================================ */
  const FALANGES = [[.040, .026, .021], [.044, .029, .022], [.041, .027, .021], [.033, .021, .018]];
  const RADIOS = [.0102, .0102, .0096, .0088];
  const MCP_X = [-.030, -.0105, .0095, .0275];
  const POSES = {
    abierta: [.10, .08, .04, -.05, .06, .06, .03, -.01, .06, .06, .03, .03, .10, .10, .05, .08, .5, 0, .15, .10, .08],
    relajada: [.35, .45, .25, -.04, .45, .55, .3, -.01, .5, .6, .35, .03, .55, .6, .35, .07, .45, 0, .3, .3, .2],
    plana: [0, 0, 0, -.1, 0, 0, 0, -.03, 0, 0, 0, .04, 0, 0, 0, .1, .7, 0, 0, 0, 0],
    puño: [1.3, 1.4, .9, 0, 1.4, 1.5, .9, 0, 1.45, 1.5, .9, 0, 1.4, 1.5, .9, 0, .2, .3, .5, .6, .4],
    agarre_der: [.40, .55, .30, 0, 1.18, 1.50, .85, 0, 1.22, 1.52, .85, 0, 1.20, 1.50, .85, 0, .55, .05, .20, .30, .15],
    pellizco: [.55, .65, .45, -.02, .95, 1.2, .8, 0, 1.1, 1.3, .8, .02, 1.2, 1.3, .8, .05, .35, -.25, .5, .45, .3],
    peine: [.45, .55, .35, -.02, .6, .8, .5, 0, 1.0, 1.2, .8, .02, 1.1, 1.2, .8, .05, .55, -.2, .2, .35, .3],
    empuje: [.9, 1.1, .7, -.02, 1.05, 1.25, .8, 0, 1.15, 1.3, .8, .02, 1.2, 1.3, .8, .05, .15, .1, .0, .05, .0],
    palma_empuja: [.05, .05, .02, -.05, .05, .05, .02, -.01, .05, .05, .02, .02, .05, .05, .02, .05, .8, 0, 0, .05, 0],
  };
  const POSES_V = {};
  const NP = 21;

  function mkMano(lado, det) {
    const rad = det >= 3 ? 14 : det >= 2 ? 10 : det >= 1 ? 7 : 5;
    const mG = mat(COL.guante), mG2 = mat(COL.guante2), mS = mat(COL.manga), mS2 = mat(COL.manga2);
    const root = new T.Group(); root.name = 'mano_' + (lado > 0 ? 'der' : 'izq');
    const th = -lado;                          // lado del pulgar en X local
    const tuboZ = (r0, r1, len, m) => {        // cilindro con eje a lo largo de -Z (r0 en el origen, r1 en la punta)
      const g = G('t' + rad + '_' + r0 + '_' + r1 + '_' + len, () => { const c = new T.CylinderGeometry(r1, r0, len, rad, 1); c.rotateX(-Math.PI / 2); c.translate(0, 0, -len / 2); return c; });
      return new T.Mesh(g, m);
    };
    const bola = (r, m) => new T.Mesh(G('b' + rad + '_' + r, () => new T.SphereGeometry(r, rad, Math.max(4, rad - 2))), m);
    const cilZ = (r0, r1, len, seg) => { const g = new T.CylinderGeometry(r1, r0, len, seg); g.rotateX(Math.PI / 2); return g; };
    // palma y dorso
    const palma = new T.Mesh(G('palma', () => new T.BoxGeometry(.078, .026, .084)), mG);
    palma.position.set(0, 0, .002); root.add(palma);
    const dorso = new T.Mesh(G('dorso', () => new T.BoxGeometry(.07, .004, .06)), mG2);

    const talon = new T.Mesh(G('talon', () => cilZ(.033, .031, .05, 12)), mG); talon.position.set(0, 0, .06); talon.scale.set(1.15, .8, 1); root.add(talon);
    // puño del guante y manga
    const puno = new T.Mesh(G('puno', () => cilZ(.031, .033, .04, 12)), mG2); puno.position.set(0, 0, .082); puno.scale.set(1.1, .9, 1); root.add(puno);
    const cinta = new T.Mesh(G('cinta', () => cilZ(.0345, .0345, .008, 12)), mS2); cinta.position.set(0, 0, .104); cinta.scale.set(1.1, .9, 1); if (lado > 0) root.add(cinta);
    const dedos = [];
    for (let f = 0; f < 4; f++) {
      const mx = MCP_X[f] * lado;
      const g0 = new T.Group(); g0.position.set(mx, 0, -.0415 + (f === 3 ? .006 : f === 0 ? .002 : 0)); root.add(g0);
      const [l1, l2, l3] = FALANGES[f], r = RADIOS[f];
      g0.add(bola(r * 1.02, mG));
      const s1 = tuboZ(r, r * .94, l1, mG); g0.add(s1);
      const g1 = new T.Group(); g1.position.z = -l1; g0.add(g1); g1.add(bola(r * .96, mG2));
      const s2 = tuboZ(r * .94, r * .88, l2, mG); g1.add(s2);
      const g2 = new T.Group(); g2.position.z = -l2; g1.add(g2); g2.add(bola(r * .9, mG));
      const s3 = tuboZ(r * .88, r * .78, l3, mG); g2.add(s3);
      const pt = bola(r * .8, mG2); pt.position.z = -l3; g2.add(pt);
      dedos.push({ g0, g1, g2 });
    }
    // pulgar
    const gp = new T.Group(); gp.position.set(th * .036, -.004, .018); gp.rotation.order = 'YXZ'; root.add(gp);
    const rp = .0112;
    gp.add(bola(rp * 1.05, mG));
    gp.add(tuboZ(rp, rp * .95, .038, mG));
    const gp1 = new T.Group(); gp1.position.z = -.038; gp.add(gp1); gp1.add(bola(rp * .98, mG2));
    gp1.add(tuboZ(rp * .95, rp * .9, .031, mG));
    const gp2 = new T.Group(); gp2.position.z = -.031; gp1.add(gp2); gp2.add(bola(rp * .9, mG));
    gp2.add(tuboZ(rp * .9, rp * .8, .026, mG));
    const ptp = bola(rp * .8, mG2); ptp.position.z = -.026; gp2.add(ptp);
    if (det >= 3) {   // costuras y refuerzos de cuero
      for (let f = 0; f < 4; f++) { const kn = new T.Mesh(G('kn', () => new T.BoxGeometry(.015, .004, .012)), mG2); kn.position.set(MCP_X[f] * lado, .0125, -.0415); root.add(kn); }
    }
    // brazo (manga de uniforme): se orienta cada cuadro desde la muñeca hacia un codo fijo
    const brazo = new T.Group(); brazo.name = 'brazo_' + (lado > 0 ? 'der' : 'izq');
    const manga = new T.Mesh(G('manga', () => { const g = new T.CylinderGeometry(.034, .027, 1, 12); g.rotateX(-Math.PI / 2); g.translate(0, 0, .5); return g; }), mS);
    brazo.add(manga);
    const m = {
      root, brazo, dedos, pulgar: [gp, gp1, gp2], lado,
      pose(v) {
        for (let f = 0; f < 4; f++) {
          const o = f * 4, d = dedos[f];
          d.g0.rotation.set(-v[o], v[o + 3], 0); d.g1.rotation.x = -v[o + 1]; d.g2.rotation.x = -v[o + 2];
        }
        gp.rotation.set(-v[18], th * v[16], th * v[17]); gp1.rotation.x = -v[19]; gp2.rotation.x = -v[20];
      },
    };
    m.pose(POSES.relajada);
    return m;
  }

  /* ================================================================================================
     CARTUCHO 9,6 x 19 mm y PEINE (peine de carga de 10: dos columnas alternadas de 5)
     Ejes del cartucho: base en z=0, boca de la vaina en z=-0,019, punta de la bala en z=-0,030.
     ================================================================================================ */
  function geoCartucho(det) {
    return G('cart' + det, () => {
      const seg = det >= 2 ? 12 : 8;
      const pv = [[0, 0], [.0052, 0], [.0052, .0006], [.0049, .0008], [.0049, .0132], [.0044, .0166], [.0042, .019], [0, .019]];
      const vaina = new T.LatheGeometry(pv.map(p => new T.Vector2(p[0], p[1])), seg);
      vaina.rotateX(-Math.PI / 2);                            // eje Y -> -Z
      const pb = [[.0042, .019], [.0048, .0192], [.0048, .0225], [.0042, .0275], [.0022, .0302], [0, .0305]];
      const bala = new T.LatheGeometry(pb.map(p => new T.Vector2(p[0], p[1])), seg); bala.rotateX(-Math.PI / 2);
      return { vaina, bala };
    });
  }
  function mkCartucho(det) {
    const g = geoCartucho(det);
    const c = new T.Group();
    const v = new T.Mesh(g.vaina, G('mlaton', () => new T.MeshStandardMaterial({ color: COL.laton, metalness: .85, roughness: .32, envMap: entorno() })));
    const b = new T.Mesh(g.bala, G('mplomo', () => new T.MeshStandardMaterial({ color: 0xb87a4a, metalness: .8, roughness: .35, envMap: entorno() })));
    c.add(v, b);
    return c;
  }
  function mkPeine(det) {
    const grp = new T.Group(); grp.name = 'peine';
    const mP = G('mpeine', () => new T.MeshStandardMaterial({ color: COL.peine, metalness: .8, roughness: .45, envMap: entorno() }));
    const alto = .06;
    // lomo estampado (detrás de las bases) y dos labios que abrazan la ranura de los cartuchos
    const lomo = new T.Mesh(G('lomo', () => { const g = new T.BoxGeometry(.0185, alto, .0012); g.translate(0, alto / 2 - .003, .0032); return g; }), mP); grp.add(lomo);
    for (const k of [-1, 1]) {
      const lab = new T.Mesh(G('lab', () => { const g = new T.BoxGeometry(.0012, alto, .0075); g.translate(0, alto / 2 - .003, -.0003); return g; }), mP);
      lab.position.x = k * .0092; grp.add(lab);
    }
    const cart = [];
    for (let i = 0; i < CAPACIDAD; i++) {
      const c = mkCartucho(det);
      const fila = i >> 1, col = i & 1;
      c.userData.home = new T.Vector3((col ? .0036 : -.0036), .0052 + fila * .0108 + (col ? .0054 : 0), 0);
      c.position.copy(c.userData.home);
      grp.add(c); cart.push(c);
    }
    grp.userData.cart = cart;
    return grp;
  }

  /* ================================================================================================
     CLIPS DE ANIMACIÓN
     Canales numéricos (todos opcionales):
       px py pz rx ry rz   desplazamiento/giro extra del arma (aditivo) en el espacio de vista
       cerrojo martillo gatillo seguro pestillo     0..1 mecánicos (absolutos)
       lx ly lz lrx lry lrz  mano izquierda (espacio del arma)    lvis 0/1   lpose (nombre de pose)
       lclip 0..1  la mano izquierda sigue al peine; lcer 0..1 la mano sigue al cerrojo
       cx cy cz crx cry crz  peine (espacio del arma, relativo al asiento)   cvis   cpush 0..1 (cartuchos salen)
       rdedo 0..1 dedo índice derecho (0 reposo sobre el guardamano, 1 apretando el gatillo)
     Eventos [t, nombre, datos]: nombres con «_» son internos (modifican el estado del arma).
     ================================================================================================ */
  const CER_REC = .0225;        // recorrido del cerrojo (m)
  const OFF_CER = gj(0, 112.4, -144);     // orejas del cerrojo en reposo
  const OFF_PEINE = gj(0, 101, -28);      // asiento del peine

  const CLIPS = {
    sacar: {
      dur: .7, bloquea: true,
      c: {
        py: [[0, -.2], [.28, .012, 'o'], [.5, -.004], [.7, 0]],
        pz: [[0, .08], [.3, -.01, 'o'], [.7, 0]],
        rx: [[0, -.95], [.3, .12, 'o'], [.52, -.03], [.7, 0]],
        rz: [[0, .35], [.4, 0, 'o']],
        ry: [[0, -.4], [.4, 0, 'o']],
        martillo: [[0, 1], [.2, 1]],
        seguro: [[0, 1], [.45, 1], [.55, 0]],
      },
      ev: [[.02, 'sacar'], [.5, 'seguro_off']],
    },
    guardar: {
      dur: .5, bloquea: true,
      c: {
        py: [[0, 0], [.5, -.22, 'i']], rx: [[0, 0], [.5, -.9, 'i']], rz: [[0, 0], [.5, .35, 'i']], pz: [[0, 0], [.5, .08, 'i']],
        seguro: [[0, 0], [.12, 1]],
      },
      ev: [[.05, 'seguro_on'], [.12, 'guardar'], [.5, '_guardada']],
    },
    disparo: {
      dur: .34,
      c: {
        gatillo: [[0, 0], [.012, 1, 'o'], [.12, 0]],
        martillo: [[0, 1], [.008, 0, 'l'], [.03, 1, 'o']],
        cerrojo: [[0, 0], [.012, 0], [.055, 1, 'o'], [.075, 1], [.2, 0, 'i']],
        rdedo: [[0, .0], [.012, 1, 'o'], [.14, 0]],
      },
      ev: [[0, 'disparo'], [.035, 'cerrojo_atras'], [.04, '_vaina'], [.19, 'cerrojo_adelante']],
    },
    disparo_ultimo: {
      dur: .4,
      c: {
        gatillo: [[0, 0], [.012, 1, 'o'], [.14, 0]],
        martillo: [[0, 1], [.008, 0, 'l'], [.03, 1, 'o']],
        cerrojo: [[0, 0], [.012, 0], [.055, 1, 'o']],
        rdedo: [[0, 0], [.012, 1, 'o'], [.16, 0]],
      },
      ev: [[0, 'disparo'], [.035, 'cerrojo_atras'], [.04, '_vaina'], [.07, '_abrir'], [.1, 'cerrojo_trabado']],
    },
    clic: {
      dur: .3,
      c: {
        gatillo: [[0, 0], [.04, 1, 'o'], [.14, 1], [.26, 0]],
        martillo: [[0, 1], [.05, 1], [.06, .6, 'o'], [.2, .6], [.3, 1]],
        rdedo: [[0, 0], [.04, 1, 'o'], [.2, 0]],
        pz: [[0, 0], [.05, .003, 'o'], [.3, 0]],
      },
      ev: [[.05, 'clic']],
    },
    recarga: {
      dur: 4.5, bloquea: true,
      c: {
        // el arma sube y se inclina hacia el tirador
        py: [[0, 0], [.4, .04, 'o'], [3.7, .04], [4.5, 0]],
        pz: [[0, 0], [.4, -.04, 'o'], [3.7, -.04], [4.5, 0]],
        rx: [[0, 0], [.4, .16, 'o'], [1.0, .12], [2.6, .22], [3.6, .14], [4.5, 0]],
        rz: [[0, 0], [.4, -.12, 'o'], [3.6, -.12], [4.5, 0]],
        ry: [[0, 0], [.4, .08, 'o'], [4.0, .08], [4.5, 0]],
        // mano izquierda: sube a las orejas, tira, baja a buscar el peine, lo trae, empuja, quita y empuja el cerrojo
        lvis: [[0, 0], [.1, 1, 'h'], [4.2, 1], [4.3, 0, 'h']],
        lpose: [[0, 'abierta'], [.5, 'abierta'], [.75, 'pellizco'], [1.15, 'pellizco'], [1.35, 'abierta'], [1.55, 'peine'], [2.0, 'peine'], [2.5, 'empuje'],
          [3.0, 'empuje'], [3.15, 'peine'], [3.4, 'abierta'], [3.75, 'palma_empuja'], [4.2, 'abierta']],
        lx: [[0, -.16], [.5, -.02, 'o'], [1.15, -.02], [1.45, -.14, 's'], [1.55, -.15], [1.62, -.15], [2.5, -.15], [3.2, -.17], [3.55, -.03, 's'], [4.2, -.2, 's']],
        ly: [[0, -.04], [.5, .135, 'o'], [1.15, .135], [1.45, -.1, 's'], [3.55, .13, 's'], [4.2, -.08, 's']],
        lz: [[0, .16], [.5, .08, 'o'], [1.15, .08 + .01], [1.45, .14], [3.55, .06], [4.2, .16]],
        lrx: [[0, .2], [.5, -.05], [1.45, .35], [3.55, -.1], [4.2, .3]],
        lry: [[0, -.5], [.5, -.35], [1.45, .0], [3.55, -.35], [4.2, -.4]],
        lrz: [[0, .2], [.5, 0], [1.45, .2], [3.55, 0], [4.2, .2]],
        lcer: [[0, 0], [.75, 1, 'h'], [1.2, 1], [1.21, 0, 'h'], [3.55, 0], [3.56, 1, 'h'], [4.0, 1], [4.01, 0, 'h']],
        lclip: [[0, 0], [1.58, 1, 'h'], [3.1, 1], [3.11, 0, 'h']],
        cerrojo: [[0, 0], [.75, 0], [1.1, 1, 'o'], [3.56, 1], [3.95, 0, 'i']],
        martillo: [[0, 1], [4.0, 1]],
        cvis: [[0, 0], [1.5, 1, 'h'], [3.9, 1], [3.91, 0, 'h']],
        // el peine llega por la izquierda, baja al asiento, se vacía y sale hacia arriba/izquierda
        cx: [[1.5, -.06], [2.0, -.012, 's'], [2.18, 0, 'o'], [2.95, 0], [3.2, -.1, 's'], [3.9, -.28, 'i']],
        cy: [[1.5, -.04], [1.95, .09, 's'], [2.1, .02, 'i'], [2.18, .0], [2.95, 0], [3.2, .06, 's'], [3.9, -.15, 'i']],
        cz: [[1.5, .06], [2.18, 0, 's'], [2.95, 0], [3.2, .02], [3.9, .0]],
        crz: [[1.5, .6], [2.0, 0, 's'], [3.2, 0], [3.9, -1.2, 'i']],
        cpush: [[0, 0], [2.25, 0], [2.95, 1, 'l'], [3.9, 1]],
        rdedo: [[0, 0], [4.5, 0]],
      },
      ev: [[0, 'recarga_inicio'], [.78, 'mano_cerrojo'], [1.08, 'cerrojo_atras'], [1.1, '_abrir'], [1.56, 'mano_peine'], [2.16, 'peine_entra'],
        [2.35, 'cartucho'], [2.5, 'cartucho'], [2.65, 'cartucho'], [2.8, 'cartucho'], [2.95, '_llenar'], [3.12, 'peine_sale'], [3.56, 'mano_cerrojo'],
        [3.8, 'cerrojo_adelante'], [3.82, '_cerrar'], [4.5, 'recarga_fin']],
    },
  };

  /* La recarga táctica (cargador a medio usar): se saca el cartucho de la recámara, se pone un peine parcial,
     se empujan solo los que faltan y se cierra. Es la misma coreografía, más corta. */
  CLIPS.recarga_tactica = {
    dur: 3.4, bloquea: true,
    c: {
      py: [[0, 0], [.3, .03, 'o'], [2.9, .03], [3.4, 0]],
      pz: [[0, 0], [.3, -.04, 'o'], [2.9, -.04], [3.4, 0]],
      rx: [[0, 0], [.3, .14, 'o'], [2.9, .16], [3.4, 0]],
      rz: [[0, 0], [.3, -.12, 'o'], [2.9, -.12], [3.4, 0]],
      lvis: [[0, 0], [.08, 1, 'h'], [3.1, 1], [3.2, 0, 'h']],
      lpose: [[0, 'abierta'], [.4, 'abierta'], [.6, 'pellizco'], [.9, 'pellizco'], [1.05, 'peine'], [1.3, 'peine'], [1.7, 'empuje'], [2.1, 'empuje'], [2.25, 'peine'],
        [2.45, 'abierta'], [2.8, 'palma_empuja'], [3.1, 'abierta']],
      lx: [[0, -.16], [.4, -.02, 'o'], [.9, -.02], [1.15, -.14, 's'], [1.9, -.15], [2.35, -.17], [2.65, -.03, 's'], [3.1, -.2, 's']],
      ly: [[0, -.04], [.4, .135, 'o'], [.9, .135], [1.15, -.1, 's'], [2.65, .13, 's'], [3.1, -.08, 's']],
      lz: [[0, .16], [.4, .09], [.9, .09], [1.15, .14], [2.65, .06], [3.1, .16]],
      lrx: [[0, .2], [.4, -.05], [1.15, .35], [2.65, -.1], [3.1, .3]],
      lry: [[0, -.5], [.4, -.35], [1.15, 0], [2.65, -.35], [3.1, -.4]],
      lrz: [[0, .2], [.4, 0], [1.15, .2], [2.65, 0], [3.1, .2]],
      lcer: [[0, 0], [.6, 1, 'h'], [.95, 1], [.96, 0, 'h'], [2.66, 1, 'h'], [3.0, 1], [3.01, 0, 'h']],
      lclip: [[0, 0], [1.1, 1, 'h'], [2.3, 1], [2.31, 0, 'h']],
      cerrojo: [[0, 0], [.6, 0], [.9, 1, 'o'], [2.66, 1], [3.0, 0, 'i']],
      cvis: [[0, 0], [1.05, 1, 'h'], [3.0, 1], [3.01, 0, 'h']],
      cx: [[1.05, -.06], [1.45, -.012, 's'], [1.6, 0, 'o'], [2.1, 0], [2.3, -.1, 's'], [3.0, -.28, 'i']],
      cy: [[1.05, -.04], [1.4, .09, 's'], [1.52, .02, 'i'], [1.6, 0], [2.1, 0], [2.3, .06, 's'], [3.0, -.15, 'i']],
      cz: [[1.05, .06], [1.6, 0, 's'], [2.1, 0], [2.3, .02]],
      crz: [[1.05, .6], [1.45, 0, 's'], [2.3, 0], [3.0, -1.2, 'i']],
      cpush: [[0, 0], [1.7, 0], [2.1, 1, 'l'], [3.0, 1]],
    },
    ev: [[0, 'recarga_inicio'], [.62, 'mano_cerrojo'], [.88, 'cerrojo_atras'], [.9, '_abrir'], [.92, '_vaina_viva'], [1.08, 'mano_peine'], [1.58, 'peine_entra'], [1.75, 'cartucho'], [1.9, 'cartucho'],
      [2.1, '_llenar'], [2.28, 'peine_sale'], [2.66, 'mano_cerrojo'], [2.9, 'cerrojo_adelante'], [2.92, '_cerrar'], [3.4, 'recarga_fin']],
  };

  CLIPS.revision = {
    dur: 1.9, bloquea: true,
    c: {
      py: [[0, 0], [.3, .035, 'o'], [1.5, .035], [1.9, 0]],
      pz: [[0, 0], [.3, -.04, 'o'], [1.5, -.04], [1.9, 0]],
      rx: [[0, 0], [.3, .2, 'o'], [1.5, .2], [1.9, 0]],
      rz: [[0, 0], [.3, -.38, 'o'], [1.5, -.38], [1.9, 0]],
      lvis: [[0, 0], [.05, 1, 'h'], [1.7, 1], [1.8, 0, 'h']],
      lpose: [[0, 'abierta'], [.3, 'pellizco'], [1.45, 'pellizco'], [1.7, 'abierta']],
      lx: [[0, -.16], [.3, -.02, 'o'], [1.45, -.02], [1.7, -.2, 's']],
      ly: [[0, -.04], [.3, .135, 'o'], [1.45, .135], [1.7, -.08, 's']],
      lz: [[0, .16], [.3, .09], [1.45, .09], [1.7, .16]],
      lrx: [[0, .2], [.3, -.05], [1.7, .3]], lry: [[0, -.5], [.3, -.35], [1.7, -.4]], lrz: [[0, .2], [.3, 0], [1.7, .2]],
      lcer: [[0, 0], [.3, 1, 'h'], [1.5, 1], [1.51, 0, 'h']],
      cerrojo: [[0, 0], [.3, 0], [.65, .65, 'o'], [1.2, .65], [1.5, 0, 'i']],
      martillo: [[0, 1], [1.9, 1]],
    },
    ev: [[.3, 'mano_cerrojo'], [.6, 'cerrojo_atras'], [1.45, 'cerrojo_adelante'], [.9, 'revision']],
  };

  CLIPS.inspeccionar = {
    dur: 4.2, bloquea: true,
    c: {
      px: [[0, 0], [.5, -.03, 's'], [3.4, -.03], [4.2, 0]],
      py: [[0, 0], [.5, .05, 's'], [3.4, .05], [4.2, 0]],
      pz: [[0, 0], [.5, .1, 's'], [3.4, .1], [4.2, 0]],
      ry: [[0, 0], [.7, .35, 's'], [1.5, -.2, 's'], [2.4, -.9, 's'], [3.0, -.9], [3.6, .1, 's'], [4.2, 0]],
      rx: [[0, 0], [.7, .1, 's'], [1.5, .55, 's'], [2.4, .3, 's'], [3.0, .3], [4.2, 0]],
      rz: [[0, 0], [.7, -.4, 's'], [1.5, -.9, 's'], [2.4, -.3, 's'], [3.0, -.3], [4.2, 0]],
      seguro: [[0, 0], [.9, 0], [1.0, 1], [1.2, 1], [1.3, 0]],
    },
    ev: [[.3, 'inspeccion'], [1.0, 'seguro_on'], [1.3, 'seguro_off']],
  };

  CLIPS.interaccion = {
    dur: 1.1, bloquea: false,
    c: {
      py: [[0, 0], [.25, -.03, 'o'], [.9, -.03], [1.1, 0]],
      rx: [[0, 0], [.25, -.12, 'o'], [.9, -.12], [1.1, 0]],
      rz: [[0, 0], [.25, .08, 'o'], [.9, .08], [1.1, 0]],
      lvis: [[0, 0], [.04, 1, 'h'], [.95, 1], [1.05, 0, 'h']],
      lpose: [[0, 'abierta'], [.3, 'palma_empuja'], [.7, 'palma_empuja'], [1.0, 'abierta']],
      lx: [[0, -.14], [.3, -.03, 'o'], [.45, -.03], [.55, -.03], [1.0, -.14]],
      ly: [[0, -.02], [.3, .07, 'o'], [.55, .07], [1.0, -.02]],
      lz: [[0, .1], [.3, -.12, 'o'], [.42, -.17, 'i'], [.55, -.12, 'o'], [1.0, .1]],
      lrx: [[0, 0], [.3, -.2, 'o'], [1.0, 0]], lry: [[0, -.2], [.3, .2], [1.0, -.2]], lrz: [[0, .3], [.3, .2], [1.0, .3]],
    },
    ev: [[.42, 'interaccion']],
  };

  CLIPS.seguro = {
    dur: .45,
    c: { seguro: [[0, 'ini'], [.15, 'fin']], rz: [[0, 0], [.1, -.05, 'o'], [.4, 0]] },
    ev: [[.15, 'seguro_cambio']],
  };

  /* ================================================================================================
     RIG
     ================================================================================================ */
  class ArmaVM {
    constructor(gltfScene, op) {
      op = op || {};
      this.op = op;
      this.detalle = op.detalle === undefined ? 2 : op.detalle;
      this.root = new T.Group(); this.root.name = 'vm_c10_22';
      this.kick = new T.Group(); this.root.add(this.kick);
      this.gun = new T.Group(); this.gun.name = 'arma'; this.kick.add(this.gun);
      this.modelo = gltfScene; this.gun.add(gltfScene);
      const N = (n) => gltfScene.getObjectByName(n);
      this.n = {};
      for (const k of ['cuerpo', 'canon', 'cerrojo', 'martillo', 'gatillo', 'seguro', 'pestillo', 'anilla', 'boca', 'mira_delantera', 'mira_trasera', 'expulsion', 'cargador', 'recamara', 'cargador_fijo']) {
        this.n[k] = N(k) || null;
        if (!this.n[k]) console.warn('ARMA_C10_22: falta el nodo', k);
      }
      for (const k of ['cerrojo', 'martillo', 'gatillo', 'seguro', 'pestillo', 'anilla', 'canon']) { const o = this.n[k]; if (o) o.userData.p0 = o.position.clone(); }
      this.cuerpoNodo = this.n.cuerpo;
      // alias en español de las piezas del esqueleto
      this.esqueleto = { cuerpo: this.n.cuerpo, canon: this.n.canon, cerrojo: this.n.cerrojo, martillo: this.n.martillo, gatillo: this.n.gatillo, seguro: this.n.seguro,
        pestillo: this.n.pestillo, anilla: this.n.anilla, boca: this.n.boca, expulsion: this.n.expulsion, mira_delantera: this.n.mira_delantera, mira_trasera: this.n.mira_trasera, cargador: this.n.cargador };
      this.humo = []; this.casquillos = []; this.escuchas = {}; this.ultimosEventos = []; this.flashT = 0;
      this._materiales();
      this._extras();
      this._manos();
      // estado del arma
      this.est = { municion: CAPACIDAD, cerrojoAbierto: false, seguro: false, visible: true, guardada: false };
      this.ch = {}; this.anim = null; this.cola = null; this.t = 0;
      this.spr = { pos: [0, 0, 0, 0, 0, 0], rot: [0, 0, 0, 0, 0, 0] };    // x,y,z,vx,vy,vz
      this.bobFase = 0; this.aimK = 0; this.runK = 0; this.velS = 0; this.giro = [0, 0]; this.lag = [0, 0];
      this.pend = { a: 0, v: 0 };
      this.escuchas = {};


      this._calcApuntar();
      this.setDetalle(this.detalle);
      this.root.visible = true;
      this._aplicarBase(0);
    }

    /* ---------- materiales ---------- */
    _materiales() {
      this.mats = [];
      this.modelo.traverse(o => {
        if (!o.isMesh) return;
        const m = o.material;
        m.envMap = entorno(); m.envMapIntensity = 1.1;
        if (m.normalMap) m.normalScale.set(1, 1);
        this.mats.push({ m, mapas: { map: m.map, normalMap: m.normalMap, aoMap: m.aoMap, metalnessMap: m.metalnessMap, roughnessMap: m.roughnessMap } });
        o.frustumCulled = false;
      });
    }
    setDetalle(n) {
      this.detalle = n;
      for (const { m, mapas } of this.mats) {
        m.normalMap = n >= 2 ? mapas.normalMap : null;
        m.aoMap = n >= 2 ? mapas.aoMap : null;
        m.metalnessMap = n >= 1 ? mapas.metalnessMap : null;
        m.roughnessMap = n >= 1 ? mapas.roughnessMap : null;
        m.envMapIntensity = n >= 1 ? 1.1 : 0;
        m.metalness = n >= 1 ? 1 : .35; m.roughness = n >= 1 ? 1 : .55;
        m.envMap = n >= 1 ? entorno() : null;
        m.needsUpdate = true;
      }
      if (this.bore) this.bore.visible = n >= 3;
      if (this.luzFogonazo) this.luzFogonazo.visible = n >= 1;
      // las manos y los cartuchos se reconstruyen con más o menos segmentos
      if (this._detManos !== n && this.manoD) this._manos(true);
      if (this._detPeine !== n) this._peine();
    }

    _extras() {
      // boca del cañón: disco oscuro (ánima de 9,6 mm) y fogonazo
      const boca = this.n.boca;
      this.bore = new T.Mesh(new T.CircleGeometry(.0044, 20), new T.MeshBasicMaterial({ color: 0x050505 }));
      this.bore.rotation.y = Math.PI; this.bore.position.z = -.0006; boca.add(this.bore);
      const tex = ArmaVM.texFogonazo();
      this.fogonazo = new T.Sprite(new T.SpriteMaterial({ map: tex, color: 0xffd090, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
      this.fogonazo.scale.setScalar(.1); this.fogonazo.visible = false; this.fogonazo.position.z = -.02; boca.add(this.fogonazo);
      this.fogonazo2 = new T.Sprite(new T.SpriteMaterial({ map: tex, color: 0xff9a40, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
      this.fogonazo2.scale.set(.05, .05, 1); this.fogonazo2.visible = false; boca.add(this.fogonazo2);
      this.luzFogonazo = new T.PointLight(0xffb060, 0, 1.6, 2); this.luzFogonazo.position.set(0, .02, -.05); boca.add(this.luzFogonazo);
      // humo
      const tH = ArmaVM.texHumo();
      for (let i = 0; i < 6; i++) {
        const s = new T.Sprite(new T.SpriteMaterial({ map: tH, color: 0xb8b8b8, transparent: true, opacity: 0, depthWrite: false }));
        s.visible = false; this.root.add(s); this.humo.push({ s, t: 9, v: new T.Vector3() });
      }
      // casquillos
      const gc = geoCartucho(2).vaina, mc = G('mlaton', () => new T.MeshStandardMaterial({ color: COL.laton, metalness: .85, roughness: .32, envMap: entorno() }));
      for (let i = 0; i < 6; i++) {
        const m = new T.Mesh(gc, mc); m.visible = false; m.frustumCulled = false; this.root.add(m);
        this.casquillos.push({ m, v: new T.Vector3(), w: new T.Vector3(), t: 9, viva: false });
      }
      this._peine();
    }
    static texFogonazo() {
      if (ArmaVM._tf) return ArmaVM._tf;
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      const g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
      g.addColorStop(0, 'rgba(255,252,230,1)'); g.addColorStop(.25, 'rgba(255,200,90,.95)'); g.addColorStop(.6, 'rgba(230,90,20,.45)'); g.addColorStop(1, 'rgba(80,20,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      // lenguas del fogonazo
      x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,190,80,.8)';
      for (let k = 0; k < 6; k++) { x.save(); x.translate(64, 64); x.rotate(k * Math.PI / 3 + .3); x.beginPath(); x.moveTo(0, -4); x.lineTo(60, 0); x.lineTo(0, 4); x.fill(); x.restore(); }
      return (ArmaVM._tf = new T.CanvasTexture(c));
    }
    static texHumo() {
      if (ArmaVM._th) return ArmaVM._th;
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
      const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(200,200,200,.5)'); g.addColorStop(1, 'rgba(200,200,200,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      return (ArmaVM._th = new T.CanvasTexture(c));
    }

    _peine() {
      this._detPeine = this.detalle;
      if (this.peine) { this.peine.parent && this.peine.parent.remove(this.peine); }
      this.peine = mkPeine(this.detalle);
      this.peine.visible = false;
      const a = this.n.cargador; a.add(this.peine);
      this.cartPeine = this.peine.userData.cart;
    }

    /* ---------- manos y brazos ---------- */
    _manos(reconstruir) {
      this._detManos = this.detalle;
      if (this.manoD) { this.manoD.root.parent.remove(this.manoD.root); this.root.remove(this.manoD.brazo); this.manoI.root.parent.remove(this.manoI.root); this.root.remove(this.manoI.brazo); }
      this.manoD = mkMano(1, this.detalle); this.manoI = mkMano(-1, this.detalle);
      this.cuerpoNodo.add(this.manoD.root); this.cuerpoNodo.add(this.manoI.root);
      this.root.add(this.manoD.brazo); this.root.add(this.manoI.brazo);
      this.manoD.root.position.set(...HD.pos); this.manoD.root.rotation.set(...HD.rot);
      this.manoI.root.visible = false; this.manoI.brazo.visible = false; this.manoI.root.scale.setScalar(.8);
      this.manoD.pose(POSES.agarre_der);
      this.codoD = new T.Vector3(.26, -.8, -.08); this.codoI = new T.Vector3(-.3, -.8, -.08);   // en espacio de cámara
    }

    /* ---------- punto de mira (hip/aim) ---------- */
    _calcApuntar() {
      const R = this.n.mira_trasera.position, F = this.n.mira_delantera.position;
      const cu = this.n.cuerpo.position;
      this.sR = R.clone().add(cu); this.sF = F.clone().add(cu);
      this.aimPitch = Math.atan2(this.sR.y - this.sF.y, this.sR.z - this.sF.z);   // las miras quedan horizontales
      const D = .34;                                                              // distancia ojo-mira trasera
      this.posApuntar = new T.Vector3(-this.sR.x, -this.sR.y, -D - this.sR.z);
      this.posCadera = new T.Vector3(.085, -.15, -.32);
    }

    /* ================================================================================================
       API
       ================================================================================================ */
    on(ev, fn) { (this.escuchas[ev] = this.escuchas[ev] || []).push(fn); return this; }
    off(ev, fn) { const l = this.escuchas[ev]; if (l) { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); } return this; }
    emit(ev, d) {
      this.ultimosEventos.push(ev);
      for (const f of (this.escuchas[ev] || [])) f(d, ev, this);
      for (const f of (this.escuchas['*'] || [])) f(d, ev, this);
      if (this.op.onEvento) this.op.onEvento(ev, d, this);
    }
    get animaciones() { return Object.keys(CLIPS).concat(['disparar']); }
    get ocupada() { return !!(this.anim && CLIPS[this.anim.nombre].bloquea); }
    get animando() { return this.anim ? this.anim.nombre : null; }
    get municion() { return this.est.municion; }
    setMunicion(n) { this.est.municion = clamp(n | 0, 0, CAPACIDAD); if (this.est.municion === 0 && !this.anim) this.est.cerrojoAbierto = true; if (this.est.municion > 0 && !this.anim) this.est.cerrojoAbierto = false; }
    mostrar(v) { this.root.visible = !!v; }

    /* dispara: gasta un cartucho y anima; sin munición, «clic». Devuelve true si salió el tiro. */
    disparar() {
      if (this.ocupada && this.anim.nombre !== 'inspeccionar') return false;
      if (this.est.seguro) { this.emit('seguro_puesto'); return false; }
      if (this.est.municion <= 0 || this.est.cerrojoAbierto) { this.play('clic'); return false; }
      this.est.municion--;
      this.play(this.est.municion === 0 ? 'disparo_ultimo' : 'disparo');
      return true;
    }

    play(nombre, op) {
      if (nombre === 'disparar') return this.disparar();
      if (nombre === 'disparo') { if (!(op && op.libre) && this.est.municion > 0) { this.est.municion--; nombre = this.est.municion === 0 ? 'disparo_ultimo' : 'disparo'; } }
      if (nombre === 'sacar') { this.est.guardada = false; this.root.visible = true; }
      const c = CLIPS[nombre];
      if (!c) { console.warn('ARMA_C10_22: animación desconocida', nombre); return false; }
      this._compilar(nombre);
      this.anim = { nombre, t: 0, ev: 0, op: op || {} };
      if (op && op.faltan !== undefined) this.anim.faltan = op.faltan;
      this.ultimosEventos = this.ultimosEventos || [];
      if (nombre === 'recarga' || nombre === 'recarga_tactica') {
        // cuántos cartuchos trae el peine: la recarga completa trae 10; la táctica solo los que faltan
        this.anim.cartuchos = nombre === 'recarga' ? CAPACIDAD : clamp(op && op.faltan !== undefined ? op.faltan : CAPACIDAD - this.est.municion, 1, CAPACIDAD);
        this._cargarPeine(this.anim.cartuchos);
      }
      return true;
    }
    parar() { this.anim = null; }
    _cargarPeine(n) {
      const cs = this.cartPeine;
      for (let i = 0; i < cs.length; i++) { cs[i].userData.vivo = i >= cs.length - n; cs[i].visible = cs[i].userData.vivo; }
    }

    _compilar(nombre) {
      const c = CLIPS[nombre];
      if (c.listo) return;
      for (const k in c.c) {
        const p = c.c[k];
        if (k === 'lpose') for (const kf of p) if (typeof kf[1] === 'string') kf[1] = POSES[kf[1]].slice();
      }
      c.listo = true;
    }

    /* ---------- eventos internos ---------- */
    _interno(ev) {
      const e = this.est;
      switch (ev) {
        case '_vaina': this._expulsar(false); break;
        case '_vaina_viva': this._expulsar(true); break;
        case '_abrir': e.cerrojoAbierto = true; break;
        case '_cerrar': e.cerrojoAbierto = false; break;
        case '_llenar': e.municion = Math.min(CAPACIDAD, e.municion + (this.anim.cartuchos || CAPACIDAD)); break;
        case '_guardada': e.guardada = true; this.root.visible = false; break;
      }
    }

    _expulsar(viva) {
      const c = this.casquillos.find(q => !q.viva) || this.casquillos[0];
      const ex = this.n.expulsion;
      this.gun.updateMatrixWorld(true); this.root.updateMatrixWorld(true);
      const p = new T.Vector3(); ex.getWorldPosition(p); this.root.worldToLocal(p);
      c.m.position.copy(p); c.m.visible = true; c.viva = true; c.t = 0;
      const rnd = () => Math.random() - .5;
      c.v.set(.9 + rnd() * .3, 1.3 + rnd() * .35, .55 + rnd() * .25);      // a la derecha, arriba y hacia atrás
      c.w.set(14 + rnd() * 6, 5 + rnd() * 5, 20 + rnd() * 6);
      c.m.rotation.set(rnd(), rnd(), rnd());
      c.viva_cartucho = viva;
      c.m.scale.setScalar(viva ? 1 : 1);
      if (viva) { c.m.material = G('mplomoViva', () => new T.MeshStandardMaterial({ color: 0xc0a050, metalness: .85, roughness: .3, envMap: entorno() })); } else c.m.material = G('mlaton', () => null) || c.m.material;
    }

    seek(nombre, t, op) {   // para capturas: deja el arma en el instante t de una animación, sin eventos
      this.play(nombre, Object.assign({ libre: true }, op || {}));
      this.anim.t = t; this.anim.ev = 1e9;
      this._silencio = true;
      this.update(1e-4, this._est || {});
      this._silencio = false;
      if (/^disparo/.test(nombre) && t < .07) { this._destello(); this._efectos(0); }
    }

    /* ================================================================================================
       update(dt, estado)
       estado: { apuntar:bool|0..1, velocidad:m/s, correr:bool, giroYaw:rad/s, giroPitch:rad/s, enSuelo:bool }
       ================================================================================================ */
    update(dt, st) {
      st = st || {}; this._est = st;
      dt = clamp(dt, 0, .06);
      this.ultimosEventos = [];
      this.t += dt;
      const ov = {};
      // --- animación en curso
      if (this.anim) {
        const a = this.anim, c = CLIPS[a.nombre];
        const t0 = a.t; a.t += dt;
        for (const k in c.c) ov[k] = evalPista(c.c[k], Math.min(a.t, c.dur));
        for (let i = a.ev; i < (c.ev || []).length; i++) {
          if (c.ev[i][0] <= a.t) { const nm = c.ev[i][1]; if (nm[0] === '_') this._interno(nm); else this._despachar(nm, c.ev[i][2]); a.ev = i + 1; } else break;
        }
        if (a.t >= c.dur) {
          if (a.nombre === 'recarga' || a.nombre === 'recarga_tactica') this.est.municion = Math.min(CAPACIDAD, Math.max(this.est.municion, 1));
          this.anim = null;
        }
      }
      this._aplicarBase(dt, st, ov);
      return this.ultimosEventos;
    }
    _despachar(nm, d) {
      if (this._silencio) return;
      if (nm === 'disparo') this._destello();
      this.emit(nm, d);
      if (nm === 'disparo') {
        const k = this._aimMul;
        this.spr.pos[5] += .30 * k; this.spr.pos[4] += .05 * k; this.spr.rot[3] += 2.3 * k; this.spr.rot[5] += (Math.random() - .5) * .9 * k; this.spr.rot[4] += (Math.random() - .5) * .5 * k;
        this.pend.v += 6;
      }
      if (nm === 'cerrojo_adelante') { this.spr.pos[5] -= .03; }
      if (nm === 'cerrojo_atras') { this.spr.pos[5] += .05; }
      if (nm === 'peine_entra') { this.spr.pos[4] -= .05; this.spr.rot[3] += .2; }
      if (nm === 'cartucho') { this.spr.pos[4] -= .02; }
    }
    _destello() {
      this.flashT = .055;
      const s = .09 + Math.random() * .05;
      this.fogonazo.scale.setScalar(s); this.fogonazo.material.rotation = Math.random() * 6.28;
      this.fogonazo2.scale.set(s * .5, s * .5, 1);
      this.fogonazo.visible = this.fogonazo2.visible = true; this.luzFogonazo.intensity = 2.2;
      // humo
      for (let i = 0; i < 3; i++) {
        const h = this.humo.find(q => q.t > 1.6) || this.humo[0];
        const p = new T.Vector3(); this.n.boca.getWorldPosition(p); this.root.worldToLocal(p);
        h.s.position.copy(p); h.t = 0; h.s.visible = true; h.v.set((Math.random() - .5) * .06, .05 + Math.random() * .05, -.05 - Math.random() * .08);
        h.s.scale.setScalar(.02);
      }
    }

    /* ---------- composición de la pose cada cuadro ---------- */
    _aplicarBase(dt, st, ov) {
      st = st || {}; ov = ov || {};
      const ch = (k, d) => (ov[k] !== undefined ? ov[k] : d);
      const bloquea = this.anim && CLIPS[this.anim.nombre].bloquea;
      const aimObj = (bloquea || st.correr) ? 0 : (st.apuntar === true ? 1 : +st.apuntar || 0);
      this.aimK += (aimObj - this.aimK) * Math.min(1, dt * 11);
      this._aimMul = 1 - .5 * this.aimK;
      const vel = st.velocidad || 0, enSuelo = st.enSuelo !== false;
      this.velS += (Math.min(vel, 9) - this.velS) * Math.min(1, dt * 8);
      const corriendo = !!st.correr && this.velS > 2.5;
      this.runK += ((corriendo && !bloquea ? 1 : 0) - this.runK) * Math.min(1, dt * 7);
      const mv = clamp(this.velS / 4, 0, 1) * (enSuelo ? 1 : 0);
      this.bobFase += dt * (corriendo ? 11 : 7.2) * (mv > .02 ? 1 : 0);
      const respira = Math.sin(this.t * 1.5) * .0012, respira2 = Math.sin(this.t * .8 + 1) * .0008;
      const bobA = (1 - .75 * this.aimK) * mv;
      const bx = Math.sin(this.bobFase) * .006 * bobA * (1 + this.runK), by = -Math.abs(Math.cos(this.bobFase)) * .007 * bobA * (1 + this.runK);
      // balanceo por giro de cámara (con retardo)
      const gy = clamp(st.giroYaw || 0, -6, 6), gp = clamp(st.giroPitch || 0, -6, 6);
      this.giro[0] += (gy - this.giro[0]) * Math.min(1, dt * 9); this.giro[1] += (gp - this.giro[1]) * Math.min(1, dt * 9);
      // resortes del retroceso
      const rs = (sp, k, c) => {
        for (let i = 0; i < 3; i++) { sp[3 + i] += (-k * sp[i] - c * sp[3 + i]) * dt; sp[i] += sp[3 + i] * dt; }
      };
      if (dt > 0) { rs(this.spr.pos, 210, 15); rs(this.spr.rot, 150, 11); }
      // pose base: cadera -> apuntar
      const ak = this.aimK, rk = this.runK;
      const P0 = this.posCadera, P1 = this.posApuntar;
      let px = lerp(P0.x, P1.x, ak), py = lerp(P0.y, P1.y, ak), pz = lerp(P0.z, P1.z, ak);
      let rx = lerp(0, this.aimPitch, ak), ry = lerp(.06, 0, ak), rz = lerp(-.02, 0, ak);
      // correr: el arma baja y se cruza
      px += rk * (-.02); py += rk * (-.075); pz += rk * (.02); rx += rk * (-.5); ry += rk * (.55); rz += rk * (.18);
      px += bx + ch('px', 0); py += by + respira + ch('py', 0); pz += ch('pz', 0) + respira2;
      rx += respira * 1.5 + ch('rx', 0) + this.giro[1] * .012 * (1 - ak * .6) + Math.abs(bx) * 1.5; ry += ch('ry', 0) - this.giro[0] * .016 * (1 - ak * .6) + bx * 2.5; rz += ch('rz', 0) + this.giro[0] * .01 + bx * 3;
      this.root.position.set(px, py, pz);
      this.root.rotation.set(rx, ry, rz);
      // retroceso (en el grupo kick, para que gire sobre la empuñadura)
      const sp = this.spr.pos, sr = this.spr.rot;
      this.kick.position.set(sp[0], sp[1], sp[2]);
      this.kick.rotation.set(sr[0], sr[1], sr[2]);
      // --- mecanismos
      const rest = { cerrojo: this.est.cerrojoAbierto ? 1 : 0, martillo: 1, gatillo: 0, seguro: this.est.seguro ? 1 : 0, pestillo: 0 };
      const cer = ch('cerrojo', rest.cerrojo), mar = ch('martillo', rest.martillo), gat = ch('gatillo', rest.gatillo);
      let seg = ch('seguro', rest.seguro); if (seg === 'ini') seg = 0;
      const nc = this.n;
      nc.cerrojo.position.copy(nc.cerrojo.userData.p0); nc.cerrojo.position.z += cer * CER_REC;
      nc.canon.position.copy(nc.canon.userData.p0); nc.canon.position.z += (cer > 0 && cer < 1 ? Math.min(cer, 1 - cer) : 0) * .004;
      nc.martillo.rotation.x = Math.max(mar, cer > .02 ? Math.min(1, cer * 4) : 0) * .62;
      nc.gatillo.rotation.x = -gat * .5;
      nc.seguro.rotation.x = seg * .75;
      nc.pestillo.rotation.x = (cer > .5 ? .1 : 0);
      // anilla de correa: péndulo amortiguado excitado por el retroceso y el bamboleo
      const pa = this.pend; if (dt > 0) { pa.v += (-90 * pa.a - 5 * pa.v + (sr[3] * 18 + sp[5] * 20 + bx * 300)) * dt; pa.a += pa.v * dt; }
      nc.anilla.rotation.x = clamp(pa.a, -1, 1);
      // --- mano derecha: dedo índice sobre el gatillo
      const rdedo = ch('rdedo', gat);
      this.manoD.pose(this._poseIndice(rdedo));
      // --- mano izquierda
      const lvis = ch('lvis', 0) > .5;
      const mi = this.manoI;
      mi.root.visible = lvis; mi.brazo.visible = false;   // el antebrazo izquierdo queda fuera de cuadro (la mano va muy cerca de la cámara)
      if (lvis) {
        let lx = ch('lx', 0), ly = ch('ly', 0), lz = ch('lz', 0);
        const lcer = ch('lcer', 0), lclip = ch('lclip', 0);
        if (lcer > .5) {   // la mano sigue a las orejas del cerrojo
          lx = OFF_CER[0] + HC_CER[0]; ly = OFF_CER[1] + HC_CER[1]; lz = OFF_CER[2] + HC_CER[2] + cer * CER_REC;
        }
        if (lclip > .5) {  // la mano sostiene el peine
          const cp = this._posPeine(ov);
          lx = cp[0] + HC_PEINE[0]; ly = cp[1] + HC_PEINE[1]; lz = cp[2] + HC_PEINE[2];
        }
        mi.root.position.set(lx, ly, lz);
        mi.root.rotation.set(ch('lrx', 0), ch('lry', 0), ch('lrz', 0), 'YXZ');
        const lp = ov.lpose || POSES.abierta; mi.pose(lp);
      }
      // --- peine
      const cvis = ch('cvis', 0) > .5;
      this.peine.visible = cvis;
      if (cvis) {
        const cp = this._posPeine(ov);
        this.peine.position.set(ov.cx || 0, ov.cy || 0, ov.cz || 0); this.peine.rotation.set(ov.crx || 0, ov.cry || 0, ov.crz || 0);
        const push = ch('cpush', 0), cs = this.cartPeine, n = cs.length;
        for (let i = 0; i < n; i++) {
          const c = cs[i], h = c.userData.home;
          // el cartucho de la fila de arriba sale primero (fila = i>>1; 4 es la de arriba)
          const orden = 4 - (i >> 1);
          const pr = clamp(push * 5.4 - orden * .9 - ((i & 1) ? 0 : .4), 0, 1);
          c.position.set(h.x, h.y - pr * .09, h.z); c.visible = pr < 1 && c.userData.vivo !== false;
        }
      }
      // --- brazos
      this._brazos();
      // --- efectos
      this._efectos(dt);
    }
    _posPeine(ov) { return [(ov.cx || 0) + OFF_PEINE[0], (ov.cy || 0) + OFF_PEINE[1], (ov.cz || 0) + OFF_PEINE[2]]; }

    _poseIndice(v) {
      // índice apoyado en el guardamano (0) -> apretando el gatillo (1)
      const b = POSES.agarre_der, o = this._pv || (this._pv = b.slice());
      for (let i = 0; i < NP; i++) o[i] = b[i];
      o[0] = lerp(.40, .52, v); o[1] = lerp(.55, .85, v); o[2] = lerp(.30, .45, v);
      return o;
    }

    _brazos() {
      this.root.updateMatrixWorld(true);
      const aim = (mano, codoCam, vis) => {
        if (!vis) return;
        const w = new T.Vector3(0, 0, .09); mano.root.localToWorld(w);       // muñeca (en mundo)
        // codo en espacio de la escena de vista (cámara en el origen)
        const e = codoCam.clone();
        const wl = this.root.worldToLocal(w.clone()), el = this.root.worldToLocal(e.clone());
        const d = el.clone().sub(wl); const len = d.length();
        mano.brazo.position.copy(wl);
        mano.brazo.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d.normalize());
        mano.brazo.scale.set(.85, .85, Math.min(len, mano.lado < 0 ? .09 : .45));
      };
      aim(this.manoD, this.codoD, true);
      aim(this.manoI, this.codoI, this.manoI.brazo.visible);
    }

    _efectos(dt) {
      // fogonazo
      if (this.flashT > 0) {
        this.flashT -= dt;
        if (this.flashT <= 0) { this.fogonazo.visible = this.fogonazo2.visible = false; this.luzFogonazo.intensity = 0; }
        else this.luzFogonazo.intensity = 2.2 * (this.flashT / .055);
      }
      // humo
      for (const h of this.humo) {
        if (h.t > 1.6) { h.s.visible = false; continue; }
        h.t += dt; h.s.position.addScaledVector(h.v, dt); h.v.multiplyScalar(1 - 1.5 * dt);
        h.s.scale.setScalar(.02 + h.t * .09); h.s.material.opacity = Math.max(0, .55 * (1 - h.t / 1.6)) * (h.t < .08 ? h.t / .08 : 1);
      }
      // casquillos: movimiento libre en el espacio de la vista
      for (const c of this.casquillos) {
        if (!c.viva) continue;
        c.t += dt;
        c.v.y -= 9.8 * dt;
        c.m.position.addScaledVector(c.v, dt);
        c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt; c.m.rotation.z += c.w.z * dt;
        if (c.t > .9) { c.viva = false; c.m.visible = false; }
        if (c.t > .45 && !c.rebote && c.m.position.y < -.5) { c.rebote = 1; }
      }
    }

    /* ---------- estadísticas para el visor ---------- */
    estadisticas() {
      let tri = 0, v = 0, mallas = 0;
      this.root.traverse(o => {
        if (o.isMesh && o.visible) { mallas++; const g = o.geometry; const n = g.index ? g.index.count / 3 : g.attributes.position.count / 3; tri += n; v += g.attributes.position.count; }
      });
      return { triangulos: Math.round(tri), vertices: v, mallas, detalle: this.detalle, municion: this.est.municion, cerrojoAbierto: this.est.cerrojoAbierto, animacion: this.animando };
    }
    dispose() { this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.root.parent && this.root.parent.remove(this.root); }
  }

  /* ---------------------------------------------------------------------------------------------
     Parámetros de agarre (espacio del arma). Se ajustan mirando capturas (ver docs/img/armas).
     --------------------------------------------------------------------------------------------- */
  const HD = { pos: [.0285, .0235, .026], rot: [0, 0, -Math.PI / 2] };           // mano derecha: palma sobre la cacha derecha
  const HC_CER = [0, .0, .075];                // palma de la mano izquierda respecto de las orejas del cerrojo
  const HC_PEINE = [.0, -.03, .07];            // idem, respecto del peine

  /* ------------------------------------------------------------------ carga */
  function aBuffer(src) {
    if (src instanceof ArrayBuffer) return src;
    if (src && src.buffer instanceof ArrayBuffer) return src.buffer.slice(src.byteOffset, src.byteOffset + src.byteLength);
    let b64 = src;
    if (b64.indexOf('base64,') >= 0) b64 = b64.slice(b64.indexOf('base64,') + 7);
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }
  function cargar(src, op) {
    op = op || {};
    if (src === undefined) src = global.C10_22_B64;
    if (!src) return Promise.reject(new Error('ARMA_C10_22.cargar: falta el GLB (URL, base64 o ArrayBuffer)'));
    const loader = new T.GLTFLoader();
    return new Promise((ok, no) => {
      const fin = (gltf) => { try { ok(new ArmaVM(gltf.scene, op)); } catch (e) { no(e); } };
      if (typeof src === 'string' && !/^data:/.test(src) && (/[./]/.test(src.slice(0, 200)) && src.length < 400)) loader.load(src, fin, undefined, no);
      else loader.parse(aBuffer(src), '', fin, no);
    });
  }

  global.ARMA_C10_22 = { cargar, CLIPS, POSES, CAPACIDAD, ESCALA: S, ARMA: 'Eisenmark C10/22', CALIBRE: '9,6 x 19 mm', Clase: ArmaVM, entorno };
})(typeof window !== 'undefined' ? window : globalThis);
