/* ============================================================================================
   MANOS_FP · manos y antebrazos de primera persona, compartidos por todas las armas (C10/22, Sturm V22K, V98, V-MG 19).

   Standalone: solo THREE r128. Sin imágenes: el cuero del guante y la tela de la manga se pintan en canvas al arrancar.

   Cada mano es una jerarquía articulada: palma de volumen redondeado (elipsoides: palma, eminencia del pulgar y del meñique,
   dorso), cuatro dedos de tres falanges (cilindros ahusados con nudillos esféricos y yemas), pulgar de tres segmentos, puño
   del guante con vuelta y costura, y antebrazo con manga de uniforme y puño de tela.

   Marco de la mano: los dedos apuntan a -Z, el dorso es +Y, la palma mira a -Y. lado = +1 derecha (pulgar en -X), -1 izquierda.
   Pose = 21 números: 4 dedos [c1,c2,c3,abre] (índice..meñique) + pulgar [giro, rol, c1, c2, c3]  (radianes, flexión positiva).

   API:  MANOS_FP.mkMano(lado, detalle, {tono:'guante'|'piel', manga:0xRRGGBB}) -> { root, brazo, dedos, pulgar, lado, pose(v) }
         MANOS_FP.POSES  (abierta, relajada, plana, puño, agarre_der, pellizco, peine, empuje, palma_empuja, ...)
   ============================================================================================ */
(function (global) {
  'use strict';
  const T = global.THREE;
  if (!T) throw new Error('MANOS_FP necesita THREE r128');

  const FALANGES = [[.040, .026, .021], [.044, .029, .022], [.041, .027, .021], [.033, .021, .018]];
  const RADIOS = [.0100, .0102, .0096, .0086];
  const MCP_X = [-.030, -.0105, .0095, .0275];
  const NP = 21;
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
    // agarres de apoyo (mano izquierda)
    guardamanos: [.62, .85, .55, 0, .95, 1.25, .7, 0, 1.0, 1.3, .7, 0, 1.0, 1.3, .7, 0, .35, -.15, .35, .3, .2],      // de abajo, cuatro dedos envuelven
    cargador: [.75, 1.0, .65, 0, 1.0, 1.3, .75, 0, 1.05, 1.35, .75, 0, 1.05, 1.35, .75, 0, .45, -.3, .3, .35, .25],   // empuña el cargador
    manija: [.8, 1.0, .6, -.02, .85, 1.05, .6, 0, .95, 1.15, .65, 0, 1.0, 1.2, .7, 0, .6, -.1, .25, .3, .2],          // agarra una manija / perilla
    gancho: [.55, .75, .5, 0, .8, 1.0, .65, 0, .9, 1.15, .7, 0, .95, 1.15, .7, 0, .25, .1, .1, .2, .1],               // dos dedos y pulgar sobre una pieza
  };

  /* ------------------------------------------------------------------ texturas de canvas (una sola vez) */
  const _tex = {};
  function lienzo(n, f) { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 2; return t; }
  function ruidoPx(x, n, k, a) {   // granulado
    const id = x.getImageData(0, 0, n, n), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const r = (Math.random() - .5) * a; d[i] += r; d[i + 1] += r; d[i + 2] += r; }
    x.putImageData(id, 0, 0);
  }
  function texCuero(tono) {
    const k = 'cuero_' + tono;
    if (_tex[k]) return _tex[k];
    const base = tono === 'piel' ? [196, 146, 112] : [62, 46, 34];
    return (_tex[k] = lienzo(128, (x, n) => {
      x.fillStyle = 'rgb(' + base.join(',') + ')'; x.fillRect(0, 0, n, n);
      // poro: manchas suaves y arrugas finas
      for (let i = 0; i < 90; i++) { const a = Math.random() * .12; x.fillStyle = 'rgba(' + (Math.random() < .5 ? '0,0,0,' : '255,230,200,') + a + ')'; x.beginPath(); x.arc(Math.random() * n, Math.random() * n, 3 + Math.random() * 12, 0, 6.3); x.fill(); }
      x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1;
      for (let i = 0; i < 60; i++) { x.beginPath(); const px = Math.random() * n, py = Math.random() * n; x.moveTo(px, py); x.quadraticCurveTo(px + (Math.random() - .5) * 18, py + (Math.random() - .5) * 18, px + (Math.random() - .5) * 24, py + (Math.random() - .5) * 24); x.stroke(); }
      ruidoPx(x, n, 1, 22);
      // costura: línea punteada clara a 1/4 de alto
      if (tono !== 'piel') { x.strokeStyle = 'rgba(214,190,140,.8)'; x.lineWidth = 2; x.setLineDash([5, 4]); x.beginPath(); x.moveTo(0, n * .25); x.lineTo(n, n * .25); x.moveTo(0, n * .75); x.lineTo(n, n * .75); x.stroke(); }
    }));
  }
  function texTela(color) {
    const k = 'tela_' + color;
    if (_tex[k]) return _tex[k];
    const c = new T.Color(color);
    const rgb = [c.r, c.g, c.b].map(v => Math.round(v * 255));
    return (_tex[k] = lienzo(128, (x, n) => {
      x.fillStyle = 'rgb(' + rgb.join(',') + ')'; x.fillRect(0, 0, n, n);
      // sarga: diagonales finas
      x.lineWidth = 1;
      for (let i = -n; i < n * 2; i += 3) { x.strokeStyle = 'rgba(255,255,255,' + (.03 + (i % 9 === 0 ? .04 : 0)) + ')'; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + n, n); x.stroke(); }
      for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(0,0,0,' + Math.random() * .1 + ')'; x.fillRect(Math.random() * n, Math.random() * n, 2 + Math.random() * 20, 1); }
      ruidoPx(x, n, 1, 14);
    }));
  }

  /* ------------------------------------------------------------------ geometrías compartidas */
  const _geo = {};
  function G(k, f) { return _geo[k] || (_geo[k] = f()); }
  function elipsoide(rx, ry, rz, seg) { const g = new T.SphereGeometry(1, seg, Math.max(5, seg - 2)); g.scale(rx, ry, rz); return g; }
  // cilindro ahusado a lo largo de -Z (r0 en el origen, r1 en la punta)
  function tuboZ(r0, r1, len, seg) { const c = new T.CylinderGeometry(r1, r0, len, seg, 1, true); c.rotateX(-Math.PI / 2); c.translate(0, 0, -len / 2); return c; }
  // manga/puño: revolución con perfil (radio, z) hacia +Z (antebrazo)
  function revolucionZ(perfil, seg) { const g = new T.LatheGeometry(perfil.map(p => new T.Vector2(p[0], p[1])), seg); g.rotateX(Math.PI / 2); return g; }

  /* ================================================================================================
     MANO
     ================================================================================================ */
  function mkMano(lado, det, op) {
    op = op || {};
    det = det === undefined ? 2 : det;
    const seg = det >= 3 ? 16 : det >= 2 ? 12 : det >= 1 ? 8 : 6;
    const tono = op.tono || 'guante';
    const mCuero = new T.MeshLambertMaterial({ map: texCuero(tono), color: tono === 'piel' ? 0xffffff : 0x9a8c80 });
    const mCuero2 = new T.MeshLambertMaterial({ map: texCuero(tono), color: tono === 'piel' ? 0xd9c0ae : 0x8a7c70, side: T.DoubleSide });   // refuerzos algo más oscuros
    const colManga = op.manga !== undefined ? op.manga : 0x1d2831;
    const mManga = new T.MeshLambertMaterial({ map: texTela(colManga), color: 0xffffff, side: T.DoubleSide });
    const mPuno = new T.MeshLambertMaterial({ map: texTela(new T.Color(colManga).multiplyScalar(.72).getHex()), color: 0xffffff, side: T.DoubleSide });
    const root = new T.Group(); root.name = 'mano_' + (lado > 0 ? 'der' : 'izq');
    const th = -lado;
    const malla = (g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); return o; };
    const bola = (r, m) => new T.Mesh(G('b' + seg + '_' + r, () => new T.SphereGeometry(r, seg, Math.max(4, seg - 3))), m);
    const tubo = (r0, r1, len, m) => new T.Mesh(G('t' + seg + '_' + r0 + '_' + r1 + '_' + len, () => tuboZ(r0, r1, len, seg)), m);

    // --- palma: volumen redondeado (elipsoide aplastado) + eminencias y dorso
    root.add(malla(G('palma' + seg, () => elipsoide(.0405, .0128, .0470, seg + 4)), mCuero, 0, -.001, .0035));
    root.add(malla(G('dorso' + seg, () => elipsoide(.0385, .0118, .0430, seg + 4)), mCuero, 0, .0048, .0045));
    const tenar = malla(G('tenar' + seg, () => elipsoide(.0175, .0125, .028, seg)), mCuero, th * .026, -.0075, .020); tenar.rotation.y = th * .35; root.add(tenar);
    const hipot = malla(G('hipot' + seg, () => elipsoide(.0125, .0105, .028, seg)), mCuero, -th * .029, -.0045, .014); hipot.rotation.y = -th * .12; root.add(hipot);
    // talón de la mano / muñeca
    root.add(malla(G('talon' + seg, () => elipsoide(.0335, .0215, .030, seg)), mCuero, 0, -.0005, .063));
    // puño del guante: tubo con vuelta y costura
    const perfPuno = [[.0285, 0], [.0300, .014], [.0318, .034], [.0336, .048], [.0346, .056], [.0330, .060], [.0300, .058]];
    const puno = malla(G('puno' + seg, () => revolucionZ(perfPuno, seg + 4)), mCuero2, 0, 0, .074); puno.scale.set(1.12, .86, 1); root.add(puno);
    const cintaPuno = malla(G('cinta' + seg, () => revolucionZ([[.0310, 0], [.0338, .002], [.0338, .010], [.0310, .012]], seg + 4)), mPuno, 0, 0, .132); cintaPuno.scale.set(1.12, .88, 1);
    // pliegue del puño de la manga: anillo de tela remangado alrededor de la muñeca
    root.add(cintaPuno);
    // --- dedos
    const dedos = [];
    for (let f = 0; f < 4; f++) {
      const mx = MCP_X[f] * lado;
      const g0 = new T.Group(); g0.position.set(mx, .0006, -.0415 + (f === 3 ? .006 : f === 0 ? .002 : 0)); root.add(g0);
      const [l1, l2, l3] = FALANGES[f], r = RADIOS[f];
      const nud = bola(r * 1.12, mCuero); nud.scale.set(1.0, .95, .95); g0.add(nud);
      g0.add(tubo(r, r * .93, l1, mCuero));
      const g1 = new T.Group(); g1.position.z = -l1; g0.add(g1); g1.add(bola(r * .97, mCuero2));
      g1.add(tubo(r * .93, r * .87, l2, mCuero));
      const g2 = new T.Group(); g2.position.z = -l2; g1.add(g2); g2.add(bola(r * .9, mCuero));
      g2.add(tubo(r * .87, r * .8, l3, mCuero));
      const yema = bola(r * .84, mCuero2); yema.position.z = -l3; yema.scale.set(1, .92, 1.15); g2.add(yema);
      dedos.push({ g0, g1, g2 });
    }
    // --- pulgar
    const gp = new T.Group(); gp.position.set(th * .034, -.0065, .022); gp.rotation.order = 'YXZ'; root.add(gp);
    const rp = .0118;
    gp.add(bola(rp * 1.1, mCuero));
    gp.add(tubo(rp, rp * .95, .036, mCuero));
    const gp1 = new T.Group(); gp1.position.z = -.036; gp.add(gp1); gp1.add(bola(rp * .98, mCuero2));
    gp1.add(tubo(rp * .95, rp * .9, .030, mCuero));
    const gp2 = new T.Group(); gp2.position.z = -.030; gp1.add(gp2); gp2.add(bola(rp * .9, mCuero));
    gp2.add(tubo(rp * .9, rp * .8, .025, mCuero));
    const ptp = bola(rp * .84, mCuero2); ptp.position.z = -.025; ptp.scale.set(1, .9, 1.18); gp2.add(ptp);
    if (det >= 3) {   // refuerzos de cuero sobre los nudillos
      for (let f = 0; f < 4; f++) { const kn = malla(G('kn' + seg, () => elipsoide(.0105, .0035, .009, 8)), mCuero2, MCP_X[f] * lado, .0125, -.0415); root.add(kn); }
    }
    // --- brazo (manga): cada cuadro el módulo del arma lo orienta desde la muñeca hacia un codo fijo. Largo 1 sobre +Z.
    //     Antebrazo cónico (fino en la muñeca, ancho hacia el codo), sección algo achatada, con bocamanga de tela y un pliegue.
    //     PUNTO DE ENGANCHE para el modelo de brazos externo (Sketchfab): brazo.userData.enganche es el grupo donde colgar un
    //     modelo propio (+Z = hacia el codo, origen en la muñeca, largo 1); con MANOS_FP.usarBrazoExterno(mano, grupo) se oculta la manga procedural.
    const brazo = new T.Group(); brazo.name = 'brazo_' + (lado > 0 ? 'der' : 'izq');
    const manga = new T.Mesh(G('manga' + seg, () => { const g = new T.CylinderGeometry(.0305, .046, 1, seg + 6, 4, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, .5); return g; }), mManga);
    manga.scale.set(1.0, .88, 1); manga.name = 'manga';
    brazo.add(manga);
    const boca = new T.Mesh(G('boca' + seg, () => { const g = new T.CylinderGeometry(.0345, .0345, .035, seg + 6, 1, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, .014); return g; }), mPuno); boca.scale.set(1.0, .9, 1); boca.name = 'bocamanga'; brazo.add(boca);
    const codoG = new T.Mesh(G('codo' + seg, () => elipsoide(.06, .056, .03, seg + 2)), mManga); codoG.position.z = 1.0; codoG.name = 'codo'; brazo.add(codoG);
    const muneca = new T.Mesh(G('muneca' + seg, () => elipsoide(.0352, .0318, .036, seg)), mManga); muneca.name = 'muneca'; brazo.add(muneca);   // articulación: tapa el quiebre entre el puño del guante y el antebrazo
    const enganche = new T.Group(); enganche.name = 'enganche_brazo'; brazo.add(enganche); brazo.userData.enganche = enganche; brazo.userData.manga = [manga, boca, codoG, muneca];
    const m = {
      root, brazo, dedos, pulgar: [gp, gp1, gp2], lado, punos: [puno, cintaPuno],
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

  /* modelo de brazos externo: cuelga de brazo.userData.enganche y oculta la manga procedural (la mano procedural sigue siendo el punto de agarre) */
  function usarBrazoExterno(mano, grupo) {
    const b = mano.brazo; for (const o of b.userData.manga) o.visible = false;
    if (grupo) b.userData.enganche.add(grupo);
  }
  global.MANOS_FP = { mkMano, POSES, NP, FALANGES, RADIOS, MCP_X, usarBrazoExterno };
})(typeof window !== 'undefined' ? window : globalThis);
