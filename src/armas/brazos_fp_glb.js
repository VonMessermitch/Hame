/* ============================================================================================
   BRAZOS_FP · brazos y manos de primera persona con el GLB «brazos_fp.glb» (modelo «First Person arms» de DJMaesen,
   CC-BY 4.0; ver docs/CREDITOS_MODELOS.md y tools/armas/convertir_brazos_fp.py).

   Qué hace
    1) Sustituye las manos procedurales de VM32 (hand32/finger32, con la manga de lana) por dos brazos con piel (SkinnedMesh, 3620
       triángulos cada uno, 19 huesos, 1 material compartido). Se intercepta hand32/finger32/F32: cada rig (fusil, subfusil, pistola,
       revólveres, sable, escopeta, granada, herramientas de v50, Luger, Mannlicher, carabina…) sigue construyendo «su» mano con los mismos
       marcos de agarre, y en vez de geometría se instancia un brazo GLB en ese mismo grupo (rh, rhB, lh, lh2, gg, R.gun…).
       Así la mano hereda todas las animaciones que ya tenían los rigs (recarga, cerrojo, apuntar, cambio, golpe de sable).
    2) Esqueleto: por cuadro, para cada mano visible, se coloca la muñeca en el marco de agarre (rotación + posición de la palma), el brazo
       sale de un hombro fijo en el espacio de cámara (IK de dos huesos con codo hacia abajo y afuera, y torsión repartida en el antebrazo),
       los dedos se curvan con los mismos valores del agarre procedural (c, c2, th), el índice del gatillo apunta a su punta (finger32).
    3) Animación propia sobre las de VM32 (todo con resortes críticamente amortiguados): dedos que se abren al soltar, al acercarse a
       agarrar y al cambiar de arma y se cierran al tomar; apretón al disparar (y el índice tira del gatillo); respiración y microflexión
       de dedos en reposo; muñeca que absorbe el retroceso; suavizado del balanceo al caminar/correr y de las transiciones del arma;
       cambio de arma con inclinación lateral además del descenso.
    4) Skins por facción/unidad/rol: la textura se pasa a gris neutro (manga y guante) y se tiñe en un canvas 512 con la paleta del bando
       que maneja el jugador en ese nivel o modo (tabla PALETAS; contexto() decide cuál). Cambia sola al cambiar de nivel o modo.
   Si el GLB no carga, todo queda como antes (manos procedurales). Costo: 2 draw calls (una malla por mano visible), ~7,2 k triángulos
   con dos manos a la vista (3,6 k cada una).
   ============================================================================================ */
(function (global) {
  'use strict';
  const T = global.THREE;
  if (!T) return;
  const URL = 'assets/models/weapons/brazos_fp.glb', MURL = 'assets/models/weapons/brazos_fp_mascara.png';
  const HS = 1.0;                                   // escala de las manos respecto del GLB (las manos procedurales eran grandes)
  const ANCLA_M = new T.Vector3(0, -.002, 0);        // idem para las manos de MANOS_FP (el origen del marco ya es el centro de la palma)
  const ANCLA_MI = new T.Vector3(0, .008, 0);        // mano de apoyo de MANOS_FP: ~8 mm más abajo (en este marco +Y baja) para que las puntas no asomen sobre el guardamanos
  const ANCLA = new T.Vector3(0, -.003, -.043);      // punto del marco de agarre (FH32) donde cae el centro de la palma del GLB
  const HOMBRO = [.2, -.46, .02];                    // hombro (x se multiplica por el lado) en el espacio de cámara de VM13
  const POLO = [.45, -1, .1];                        // hacia dónde dobla el codo (abajo y afuera)
  const B = global.BRZ = { ok: false, fallo: null, settled: false, inst: [], pend: [], pendM: [], A: {}, paleta: null, pkey: '', err: null, stats: { tex: 0 }, dbg: { hands: 0, built: 0 } };
  const gv = (n) => { try { return (0, eval)(n); } catch (e) { return undefined; } };

  /* =========================================================================================
     PALETAS por facción / unidad / rol.  s = manga, c = puño (franja junto a la muñeca), g = guante, k = tono de piel (multiplica RGB)
     ========================================================================================= */
  const PIEL = { base: [1, 1, 1], sol: [.97, .9, .82], curt: [.9, .82, .74], palida: [1, .97, .96] };
  const PALETAS = {
    /* Eisenmark (Cuerpo Expedicionario 1909, 8.º Regimiento de la Marca): paño caqui-gris tropical y cuero claro */
    eis_marca:    { s: 0x8a948a, c: 0x6c7668, g: 0x8a6a48, k: PIEL.sol,    nombre: '8.º Regimiento de la Marca (niveles 1–8)' },
    eis_exped:    { s: 0x8a948a, c: 0x6c7668, g: 0x4a3424, k: PIEL.sol,    nombre: 'Cuerpo Expedicionario de Eisenmark (9 y 11)' },
    eis_hecht:    { s: 0x56626e, c: 0x3e4852, g: 0x2a2018, k: PIEL.base,   nombre: 'Ejército de la Marca, hechtgrau (10)' },
    eis_aire:     { s: 0x5a4c3c, c: 0x3e3226, g: 0x2a1e14, k: PIEL.base,   nombre: 'Cepelín «Kaiser» · Fuerza Aérea de la Marca (12): chaqueta de cuero' },
    eis_aviador:  { s: 0x6a5238, c: 0x4a3828, g: 0x3a2a1c, k: PIEL.base,   nombre: 'Aviadores derribados (13): chaqueta de vuelo' },
    eis_blindado: { s: 0x2e3238, c: 0x1e2226, g: 0x1e1a18, k: PIEL.base,   nombre: '3.er Regimiento de Infantería Blindada (14): mono negro' },
    eis_marina:   { s: 0x2c3a4c, c: 0x1e2a3a, g: 0x2a2622, k: PIEL.curt,   nombre: 'Marina de la Marca (15): azul marino' },
    eis_para:     { s: 0x6b705a, c: 0x4e5240, g: 0x3a2a1c, k: PIEL.base,   nombre: 'Aerotransportadas (16): sobrecasaca de camuflaje' },
    /* Volskaya (17) y FRUST (18) */
    vol:          { s: 0x5c6650, c: 0x434b3a, g: 0x4a4036, k: PIEL.base,   nombre: 'República de Volsk, 2.º Fronteriza (17)' },
    vol_frust:    { s: 0x5c6878, c: 0x445060, g: 0x4a4036, k: PIEL.palida, nombre: 'FRUST, 12.º de Campo (18)' },
    /* Imperio de Veyrn (19, 20, 21, 21/1) */
    veyrn_asalto: { s: 0x40454c, c: 0x2e3238, g: 0x2e2a24, k: PIEL.palida, nombre: '4.º Regimiento de Asalto (19)' },
    veyrn_lind:   { s: 0x3c4148, c: 0x2a2e34, g: 0x2a2622, k: PIEL.palida, nombre: 'Hauptmann Lindemann (20)' },
    veyrn_marina: { s: 0x3a4452, c: 0x7a828c, g: 0x2a2622, k: PIEL.curt,   nombre: '3.er Batallón de Marina (21, XXI y 21/1): puño de marinero' },
    /* Praga (22 Koruna IV) y Argentum (23 Sarmiento) */
    praga:        { s: 0x3e4a48, c: 0x8a7428, g: 0x2a1e14, k: PIEL.base,   nombre: 'Exploración Especial n.º 4, Alpinos (22): puño amarillo corona' },
    argentum:     { s: 0x3f524a, c: 0x5a82a8, g: 0x2a1e14, k: PIEL.base,   nombre: 'Cuerpo Alpino de San Miguel (23): vivo celeste' },
    /* Battlefield (equipo del jugador) */
    bf_volsk:     { s: 0x56604a, c: 0x3e4636, g: 0x3a2e22, k: PIEL.base,   nombre: 'Battlefield · República de Volskaya' },
    bf_veyrn:     { s: 0x3a3f4a, c: 0x282c34, g: 0x2a2622, k: PIEL.palida, nombre: 'Battlefield · Imperio de Veyrn' },
    /* Black Sky / Auferstehung: todos contra todos, mercenario desertor */
    mercenario:   { s: 0x5a5a4e, c: 0x3e3e36, g: 0x2a2420, k: PIEL.curt,   nombre: 'Black Sky / Auferstehung: mercenario' },
    defecto:      { s: 0x6a7266, c: 0x4e564a, g: 0x3a2a1c, k: PIEL.base,   nombre: 'sin datos' }
  };
  /* rol dentro de Battlefield: tocan el puño (insignias) y el guante */
  const ROL_BF = {
    medic: { c: 0xe2dccc }, teniente: { c: 0xb8923a }, cabo: { c: 0xb8b0a0 }, recon: { g: 0x2a2018 }, zapador: { g: 0x5a4a2c },
    at: { g: 0x1e1a16 }, assault: { g: 0x1e1a16 }
  };
  B.PALETAS = PALETAS;

  function contexto() {
    let lv = 0; try { lv = level | 0; } catch (e) { }
    let id = 'defecto', rol = '';
    try {
      const cq = global.CQ50;
      if (cq && cq.on && cq.S) { id = cq.S.pt ? 'bf_veyrn' : 'bf_volsk'; rol = cq.S.cls || ''; }
      else if (global.BSM && global.BSM.on) id = 'mercenario';
      else if (lv >= 1 && lv <= 9 || lv === 11) id = lv <= 8 ? 'eis_marca' : 'eis_exped';
      else if (lv === 10) id = 'eis_hecht';
      else if (lv === 12) id = 'eis_aire';
      else if (lv === 13) id = 'eis_aviador';
      else if (lv === 14) id = 'eis_blindado';
      else if (lv === 15) id = 'eis_marina';
      else if (lv === 16) id = 'eis_para';
      else if (lv === 17) id = 'vol';
      else if (lv === 18) id = 'vol_frust';
      else if (lv === 19) id = 'veyrn_asalto';
      else if (lv === 20) id = 'veyrn_lind';
      else if (lv === 21) id = 'veyrn_marina';
      else if (lv === 22) id = 'praga';
      else if (lv === 23) id = 'argentum';
    } catch (e) { }
    if (B.forzar && PALETAS[B.forzar]) id = B.forzar;                          // solo para pruebas y capturas: BRZ.forzar = 'vol'
    const p = Object.assign({}, PALETAS[id] || PALETAS.defecto);
    /* el motor de los niveles 10/12 puede imponer su abrigo (EIS.coat) */
    try { if (lv <= 12 && lv >= 10 && typeof EIS !== 'undefined' && EIS.coat != null && ((typeof L10 !== 'undefined' && L10.eis) || (typeof L12 !== 'undefined' && L12.skin))) p.s = EIS.coat; } catch (e) { }
    if (id === 'defecto' || (typeof VM32 !== 'undefined' && VM32.pal && VM32.pal[lv] && !PALETAS[id])) { try { const o = VM32.pal[lv]; if (o) { p.s = o.sl; p.g = o.gl; } } catch (e) { } }
    if (rol && ROL_BF[rol]) Object.assign(p, ROL_BF[rol]);
    return { id: id + (rol ? ':' + rol : ''), p };
  }
  B.contexto = contexto;

  /* =========================================================================================
     TEXTURA TEÑIDA: base neutra (512) + máscara (256: R piel, G manga, B guante) -> canvas por paleta
     ========================================================================================= */
  const cacheTex = new Map();
  function rgb(h) { return [(h >> 16) & 255, (h >> 8) & 255, h & 255]; }
  function pintar(p) {
    const base = B.base, mk = B.mask; if (!base || !mk) return null;
    const N = base.w, cv = document.createElement('canvas'); cv.width = cv.height = N;
    const cx = cv.getContext('2d'), im = cx.createImageData(N, N), o = im.data, d = base.d, m = mk.d, M = mk.w;
    const S = rgb(p.s), C = rgb(p.c), Gl = rgb(p.g), K = p.k, r0 = Math.round(N * .355), r1 = Math.round(N * .43);
    for (let y = 0; y < N; y++) {
      const my = ((y * M / N) | 0) * M;
      const cf = y <= r0 ? 1 : y >= r1 ? 0 : 1 - (y - r0) / (r1 - r0);          // franja del puño en la isla de la manga
      for (let x = 0; x < N; x++) {
        const i = (y * N + x) * 4, mi = (my + ((x * M / N) | 0)) * 4;
        const ws = m[mi] / 255, wm = m[mi + 1] / 255, wg = m[mi + 2] / 255, ww = ws + wm + wg || 1;
        const r = d[i], g = d[i + 1], b = d[i + 2], gr = (r * .3 + g * .59 + b * .11) / 120 * .5;
        let R = ws * r * K[0], G = ws * g * K[1], Bl = ws * b * K[2];
        const sm = wm * (1 - cf), cm = wm * cf;
        R += sm * gr * S[0] + cm * gr * C[0] + wg * gr * Gl[0]; G += sm * gr * S[1] + cm * gr * C[1] + wg * gr * Gl[1]; Bl += sm * gr * S[2] + cm * gr * C[2] + wg * gr * Gl[2];
        o[i] = R / ww; o[i + 1] = G / ww; o[i + 2] = Bl / ww; o[i + 3] = 255;
      }
    }
    cx.putImageData(im, 0, 0);
    const t = new T.CanvasTexture(cv); t.flipY = false; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 2; return t;
  }
  function aplicarPaleta(id, p) {
    if (!B.ok) return;
    const key = id + '|' + [p.s, p.c, p.g, p.k.join(',')].join('|');
    if (key === B.pkey) return; B.pkey = key; B.paleta = { id, p };
    let t = cacheTex.get(key);
    if (!t) {
      const t0 = performance.now(); t = pintar(p); B.stats.tex++; B.stats.ms = +(performance.now() - t0).toFixed(1);
      if (cacheTex.size >= 5) { const k0 = cacheTex.keys().next().value; const o = cacheTex.get(k0); if (o && o.dispose) o.dispose(); cacheTex.delete(k0); }
      if (t) cacheTex.set(key, t);
    }
    if (t) { const nuevo = !B.mat.map; B.mat.map = t; if (nuevo) B.mat.needsUpdate = true; }
  }

  /* =========================================================================================
     CARGA
     ========================================================================================= */
  const NOMBRE = /^[LR]_([a-z]+?)(\d)?_\d+$/;
  const clave = (n) => { const m = NOMBRE.exec(n); return m ? m[1] + (m[2] || '') : n; };
  const DEDOS = ['point', 'middle', 'ring', 'pink'];

  /* =========================================================================================
     RIG REFINADO: el GLB trae 24 huesos por brazo (contando las puntas). Al cargar se agregan 6 y se reparten los pesos de la piel:
       tw1, tw2     torsión del antebrazo (radio/cúbito): el giro de la mano se reparte a lo largo, sin el «caramelo» en la muñeca
       carpo        media flexión entre antebrazo y mano: la muñeca dobla en dos articulaciones
       mcI, mcM     metacarpianos de índice y mayor (padres de point1 y middle1)
       mcP          metacarpiano del meñique (hijo de palm, padre de pink1): con palm, la palma se arquea sobre la empuñadura
     No cambia la malla ni la pose de reposo; cada vértice queda con 4 influencias como máximo.
     ========================================================================================= */
  function refinar(src, lado) {
    const sk = src.skeleton, H = {}; sk.bones.forEach((b) => { H[clave(b.name)] = b; });
    if (H.tw1 || !H.elbow || !H.wrist || !H.palm) return;
    const wp = (b) => b.getWorldPosition(new T.Vector3()), pE = wp(H.elbow), pW = wp(H.wrist);
    const nuevo = (n, padre, pos) => { const b = new T.Bone(); b.name = n; padre.updateWorldMatrix(true, false); padre.add(b); b.position.copy(padre.worldToLocal(pos.clone())); b.updateWorldMatrix(true, false); sk.bones.push(b); return b; };
    const enP = (hijo, padre) => { padre.updateWorldMatrix(true, false); hijo.updateWorldMatrix(true, false); padre.attach(hijo); hijo.updateWorldMatrix(true, true); };
    const kI = wp(H.point1), kM = wp(H.middle1), kP = wp(H.pink1);
    nuevo('tw1', H.elbow, pE.clone().lerp(pW, .5)); nuevo('tw2', H.elbow, pE.clone().lerp(pW, .85)); nuevo('carpo', H.elbow, pW);
    const bI = nuevo('mcI', H.wrist, pW.clone().lerp(kI, .3)), bM = nuevo('mcM', H.wrist, pW.clone().lerp(kM, .3)), bP = nuevo('mcP', H.palm, wp(H.palm).lerp(kP, .25));
    enP(H.point1, bI); enP(H.middle1, bM); enP(H.pink1, bP);
    sk.boneInverses = sk.bones.map((b) => { b.updateWorldMatrix(true, false); return new T.Matrix4().copy(b.matrixWorld).invert(); });
    // pesos
    const ix = {}; sk.bones.forEach((b, i) => { ix[clave(b.name)] = i; });
    const g = src.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, nI = new Uint16Array(P.count * 4), nW = new Float32Array(P.count * 4);
    const v = new T.Vector3(), d = pW.clone().sub(pE), LL = d.lengthSq(), hd = kM.clone().sub(pW).normalize(), sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const ray = (a, b) => { const e = b.clone().sub(a), l = e.lengthSq(); return (q) => { const t = q.clone().sub(a).dot(e) / l; return { t, d: q.distanceTo(a.clone().addScaledVector(e, Math.max(0, Math.min(1, t)))) }; }; };
    const rI = ray(pW, kI), rM = ray(pW, kM), rR = ray(pW, wp(H.ring1)), rP = ray(pW, kP);
    const get = (at, i, k) => (k === 0 ? at.getX(i) : k === 1 ? at.getY(i) : k === 2 ? at.getZ(i) : at.getW(i));
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const w = new Map(), ad = (k, x) => { if (x > 1e-4) w.set(k, (w.get(k) || 0) + x); };
      for (let k = 0; k < 4; k++) ad(get(SI, i, k), get(SW, i, k));
      const toma = (k) => { const x = w.get(k) || 0; w.delete(k); return x; };
      // antebrazo: reparto lineal codo -> tw1 -> tw2 según la altura
      const e = toma(ix.elbow), t = v.clone().sub(pE).dot(d) / LL;
      if (e > 0) {
        if (t < .15) ad(ix.elbow, e); else if (t < .5) { const u = (t - .15) / .35; ad(ix.elbow, e * (1 - u)); ad(ix.tw1, e * u); }
        else { const u = Math.min(1, (t - .5) / .35); ad(ix.tw1, e * (1 - u)); ad(ix.tw2, e * u); }
      }
      // carpo: franja de ±3 cm alrededor de la articulación
      const h = v.clone().sub(pW).dot(hd), c = .7 * (1 - sm(.004, .032, Math.abs(h)));
      if (c > 0) for (const k of [ix.tw2, ix.wrist]) { const x = toma(k); ad(k, x * (1 - c)); ad(ix.carpo, x * c); }
      // metacarpianos: la palma cerca de cada rayo acompaña a su nudillo (crece hacia el nudillo)
      const a = toma(ix.wrist);
      if (a > 0) {
        const qI = rI(v), qM = rM(v), qR = rR(v), k = (q) => Math.exp(-(q.d * q.d) / (2 * .013 * .013)), gI = k(qI), gM = k(qM), gR = k(qR), G = gI + gM + gR + 1e-6;
        const cI = a * gI / G * sm(.3, .95, qI.t) * .85, cM = a * gM / G * sm(.3, .95, qM.t) * .85; ad(ix.mcI, cI); ad(ix.mcM, cM); ad(ix.wrist, a - cI - cM);
      }
      const b = toma(ix.palm);
      if (b > 0) { const q = rP(v), r = rR(v), kk = Math.exp(-(q.d * q.d) / (2 * .013 * .013)), kr = Math.exp(-(r.d * r.d) / (2 * .013 * .013)), c2 = b * kk / (kk + kr + 1e-6) * sm(.3, .95, q.t) * .85; ad(ix.mcP, c2); ad(ix.palm, b - c2); }
      const L = [...w.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4); let S = 0; L.forEach((x) => { S += x[1]; });
      L.forEach((x, k) => { nI[i * 4 + k] = x[0]; nW[i * 4 + k] = x[1] / (S || 1); });
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(nI, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(nW, 4));
  }

  function leerLado(scene, lado) {
    const sm = []; scene.traverse((o) => { if (o.isSkinnedMesh && o.name.slice(-1) === lado) sm.push(o); });
    const src = sm[0]; if (!src) throw new Error('sin malla ' + lado);
    const s = lado === 'R' ? 1 : -1, bones = src.skeleton.bones, D = { src, s, wp: {}, wq: {}, lp: {}, lq: {}, axis: {}, keys: [] };
    scene.updateMatrixWorld(true);
    refinar(src, lado); scene.updateMatrixWorld(true);
    const rec = (o) => {
      const k = clave(o.name); D.keys.push(k);
      o.matrixWorld.decompose(D.wp[k] = new T.Vector3(), D.wq[k] = new T.Quaternion(), new T.Vector3());
      D.lp[k] = o.position.clone(); D.lq[k] = o.quaternion.clone();
      o.children.forEach(rec);
    };
    rec(bones[0]);
    const P = D.wp, M0 = new T.Vector3();
    DEDOS.forEach((f) => M0.add(P[f + '1'])); M0.multiplyScalar(.25); D.M0 = M0;
    // marco de la mano en reposo: Z hacia atrás (de nudillos a muñeca), X del lado del índice al meñique (derecha) o al revés (izquierda), Y dorso
    const Z = P.wrist.clone().sub(M0).normalize();
    let X = P.pink1.clone().sub(P.point1).multiplyScalar(s); X.addScaledVector(Z, -X.dot(Z)).normalize();
    const Y = new T.Vector3().crossVectors(Z, X).normalize(); X.crossVectors(Y, Z).normalize();
    D.X = X; D.Y = Y; D.Z = Z; D.Kq = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z));
    D.A0 = P.wrist.clone().add(M0).multiplyScalar(.5);           // centro de la palma en reposo
    D.dirA = P.elbow.clone().sub(P.arm).normalize(); D.dirE = P.wrist.clone().sub(P.elbow).normalize();
    D.L1 = P.elbow.distanceTo(P.arm); D.L2 = P.wrist.distanceTo(P.elbow);
    D.axisE = D.dirE.clone().applyQuaternion(D.wq.elbow.clone().invert());
    // eje de flexión de cada falange (lateral de la mano) en el marco local de su hueso
    D.keys.forEach((k) => { D.axis[k] = X.clone().applyQuaternion(D.wq[k].clone().invert()); });
    // orientación en reposo del pulgar respecto de los dedos (ángulo en el plano XZ de la mano hacia +X)
    const td = P.thumb2.clone().sub(P.thumb1).normalize(); D.yaw0 = Math.atan2(td.dot(X), -td.dot(Z)); D.pit0 = Math.asin(Math.max(-1, Math.min(1, td.dot(Y))));
    D.inv = {}; D.keys.forEach((k) => { D.inv[k] = D.wq[k].clone().invert(); });
    /* NUDILLOS / LADOS: cada falange se flexiona alrededor de su propio eje anatómico Y×d (dorso × dirección de la falange):
       una rotación positiva lleva la falange hacia la cara palmar (abajo) y nunca hacia el dorso (arriba). Calculado UNA vez en
       reposo y guardado en el marco local del hueso (si se recalcula sobre la pose curvada, el eje degenera). */
    D.Y = Y; D.cx = {};
    DEDOS.forEach((f) => { for (let i = 1; i <= 3; i++) {
      const k = f + i, d = P[f + (i + 1)].clone().sub(P[k]).normalize();
      D.cx[k] = new T.Vector3().crossVectors(Y, d).normalize().applyQuaternion(D.inv[k]);
    } });
    /* pulgar: oposición alrededor del metacarpo del índice (muñeca -> nudillo del índice), con el signo que acerca la punta al
       centro palmar; flexión de cada falange hacia ese centro (no hacia un eje fijo de la mano) */
    const C = P.wrist.clone().lerp(M0, .62).addScaledVector(Y, -.03); D.Cp = C;
    const ax0 = P.point1.clone().sub(P.wrist).normalize();
    const pr = P.thumb4.clone().sub(P.thumb1), t0 = P.thumb4.distanceTo(C), t1 = pr.clone().applyAxisAngle(ax0, .15).add(P.thumb1).distanceTo(C);
    D.thOp = ax0.clone().multiplyScalar(t1 < t0 ? 1 : -1).applyQuaternion(D.inv.thumb1);
    D.thFx = [1, 2, 3].map((i) => {
      const j = P['thumb' + i], d = P['thumb' + (i + 1)].clone().sub(j).normalize(), to = C.clone().sub(j); to.addScaledVector(d, -to.dot(d));
      return new T.Vector3().crossVectors(d, to).normalize().applyQuaternion(D.inv['thumb' + i]);
    });
    /* ahuecado de la palma: el hueso palm (anular+meñique) gira alrededor de su eje hacia la cara palmar */
    if (P.palm) {
      const ap = M0.clone().sub(P.wrist).normalize(), rp = P.pink1.clone().sub(P.palm);
      const sg = rp.clone().applyAxisAngle(ap, .1).dot(Y) < rp.dot(Y) ? 1 : -1;
      D.cup = ap.multiplyScalar(sg).applyQuaternion(D.inv.palm);
    }
    /* metacarpianos: flexión hacia la cara palmar alrededor del lateral de la mano; separación de dedos alrededor del dorso */
    D.mc = {}; ['mcI', 'mcM', 'mcP'].forEach((k) => { if (D.inv[k]) D.mc[k] = X.clone().multiplyScalar(-1).applyQuaternion(D.inv[k]); });
    D.sp = {}; DEDOS.forEach((f) => { D.sp[f + 1] = Y.clone().applyQuaternion(D.inv[f + 1]); });
    if (D.mc.mcI) { const j = P.point1.clone().sub(P.mcI); if (j.clone().applyAxisAngle(X.clone().multiplyScalar(-1), .1).dot(Y) > j.dot(Y)) for (const k in D.mc) D.mc[k].multiplyScalar(-1); }
    D.thY = Y.clone().applyQuaternion(D.inv.thumb1);
    D.hd = M0.clone().sub(P.wrist).normalize();                    // dirección muñeca -> nudillos en reposo (mundo de reposo)
    return D;
  }

  function cargar() {
    if (B.prom) return B.prom;
    B.t0 = performance.now();
    B.prom = new Promise((ok) => {
      const fin = (v, e) => { B.ok = !!v; B.settled = true; if (e) B.fallo = String((e && e.message) || e); if (B.ok) { try { convertirPend(); } catch (x) { B.fallo = 'convertir: ' + x.message; } } else { B.pend.length = 0; B.pendM.length = 0; } ok(B.ok); };
      try {
        if (!T.GLTFLoader) throw new Error('sin GLTFLoader');
        new T.GLTFLoader().load(URL, (g) => {
          try {
            B.A.R = leerLado(g.scene, 'R'); B.A.L = leerLado(g.scene, 'L');
            let m0 = null; g.scene.traverse((o) => { if (o.isSkinnedMesh && !m0) m0 = o.material; });
            const mat = new T.MeshPhongMaterial({ color: 0xffffff, specular: 0x1a1816, shininess: 11, normalMap: m0 && m0.normalMap || null });
            if (m0 && m0.normalScale) mat.normalScale.copy(m0.normalScale);
            mat.skinning = true; B.mat = mat;
            // píxeles de la base neutra
            const im = m0 && m0.map && m0.map.image; if (!im) throw new Error('sin textura base');
            const N = Math.min(512, im.width || 512), c = document.createElement('canvas'); c.width = c.height = N;
            const cx = c.getContext('2d'); cx.drawImage(im, 0, 0, N, N); B.base = { d: cx.getImageData(0, 0, N, N).data, w: N };
            const img = new Image(); img.onload = () => {
              try { const c2 = document.createElement('canvas'); c2.width = c2.height = img.width; const x2 = c2.getContext('2d'); x2.drawImage(img, 0, 0); B.mask = { d: x2.getImageData(0, 0, img.width, img.width).data, w: img.width }; fin(true); }
              catch (e) { fin(false, e); }
            };
            img.onerror = () => fin(false, 'sin máscara'); img.src = MURL;
          } catch (e) { fin(false, e); }
        }, undefined, (e) => fin(false, e));
      } catch (e) { fin(false, e); }
    });
    return B.prom;
  }
  B.precargar = cargar;

  /* =========================================================================================
     INSTANCIA DE UNA MANO
     ========================================================================================= */
  function clonarHuesos(o, out) {
    const n = o.isBone ? new T.Bone() : new T.Object3D(); n.name = o.name; n.position.copy(o.position); n.quaternion.copy(o.quaternion); n.scale.copy(o.scale);
    out[clave(o.name)] = n; o.children.forEach((c) => n.add(clonarHuesos(c, out))); return n;
  }
  function crearInst(par, req, mfp) {
    const D = B.A[req.side > 0 ? 'R' : 'L'], bones = {}, grp = new T.Group();
    const raiz = clonarHuesos(D.src.skeleton.bones[0], bones);
    const mesh = new T.SkinnedMesh(D.src.geometry, B.mat); mesh.name = 'brazo_fp_' + (req.side > 0 ? 'R' : 'L'); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.add(raiz);
    const lista = D.src.skeleton.bones.map((b) => bones[clave(b.name)]);
    mesh.bind(new T.Skeleton(lista, D.src.skeleton.boneInverses.map((m) => m.clone())), new T.Matrix4());
    grp.add(mesh); grp.scale.setScalar(HS); grp.name = 'brazos_glb'; par.add(grp);
    const o = req.o || {};
    const Fg = new T.Matrix4().makeScale(1 / HS, 1 / HS, 1 / HS).multiply(req.F);
    const I = { D, par, grp, mesh, bones, req, Fg, mfp: !!mfp, v: null, side: req.side, q: new T.Quaternion().setFromRotationMatrix(req.F), P0: new T.Vector3().setFromMatrixPosition(req.F),
      cur: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], th: [0, 0, 0, 0], open: 1, vis: false, ant: new T.Vector3(), antOk: false, spd: 0, squeeze: 0, fase: Math.random() * 6.28,
      c: (o.c || [1, 1, 1, 1]).slice(), t3: null, c2: (o.c2 || (o.c || [1, 1, 1, 1]).map((v) => v * 1.1)).slice(), thp: (o.th || [.5, .2, .5, .3]).slice(), skip: o.skip };
    // pose inicial (para que no aparezcan en reposo con brazos abiertos al primer cuadro)
    B.inst.push(I); B.dbg.built++; return I;
  }

  /* ---------- interceptación de hand32 / finger32 / F32 ---------- */
  const REQ = new WeakMap();
  function interceptar() {
    const h0 = global.hand32, f0 = global.finger32, F0 = global.F32;
    if (typeof h0 !== 'function' || typeof F0 !== 'function' || typeof f0 !== 'function') { B.fallo = 'sin hand32/finger32/F32'; return false; }
    /* rigs construidos ANTES de que el GLB termine de cargar (p. ej. el Nambu/Nagant de vGAI en el arranque) salen procedurales y se
       convierten al GLB apenas llega: se guardan las mallas que dibujó F32 y los pedidos de mano */
    global.hand32 = function (Bd, F, side, o) {
      if (B.settled && !B.ok) return h0.apply(this, arguments);
      let l = REQ.get(Bd); if (!l) REQ.set(Bd, l = []);
      l.push({ F: F.clone(), Fref: F, side: side > 0 ? 1 : -1, o: o || {}, idx: null }); B.dbg.hands++;
      return B.ok ? F : h0.apply(this, arguments);
    };
    global.finger32 = function (Bd, F, side, tip, joint) {
      const l = REQ.get(Bd), r = l && l.find((q) => q.Fref === F);
      if (r) r.idx = { tip: tip.clone(), joint: joint.clone() };
      if (!r || !B.ok) return f0.apply(this, arguments);
      return new T.Vector3(-side * .0285, -.001, -.089).applyMatrix4(F);
    };
    global.F32 = function (Bd, par) {
      const l = REQ.get(Bd); if (l) REQ.delete(Bd);
      if (l && !B.ok) {                                 // todavía cargando: procedural ahora, GLB después
        const antes = new Set(par.children), r = F0.apply(this, arguments);
        B.pend.push({ par, reqs: l, mallas: par.children.filter((c) => !antes.has(c)) });
        return r;
      }
      const r = F0.apply(this, arguments);
      if (l) for (const q of l) crearInst(par, q);
      return r;
    };
    return true;
  }
  /* convierte lo construido mientras cargaba el GLB */
  function convertirPend() {
    for (const p of B.pend) { for (const m of p.mallas) { p.par.remove(m); if (m.geometry) m.geometry.dispose(); } for (const q of p.reqs) crearInst(p.par, q); }
    B.pend.length = 0;
    for (const m of B.pendM) {
      const I = crearInst(m.root, { F: new T.Matrix4(), side: m.lado > 0 ? 1 : -1, o: {}, idx: null }, true);
      for (const c of m.root.children.slice()) if (c !== I.grp) { m.root.remove(c); }
      for (const c of m.brazo.children.slice()) m.brazo.remove(c);
      m.brazo.visible = false; m.dedos.length = 0; m.pulgar.length = 0; m.punos.length = 0; m.glb = I; I.libre = m.lado < 0; I.v = m.vPrev || null;
      m.pose = function (v) { I.v = v; };
    }
    B.pendM.length = 0;
  }

  /* =========================================================================================
     POSE POR CUADRO
     ========================================================================================= */
  const ez = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const _inv = new T.Matrix4(), _v1 = new T.Vector3(), _v2 = new T.Vector3(), _v3 = new T.Vector3(), _v4 = new T.Vector3(), _v5 = new T.Vector3(), _pole = new T.Vector3();
  const _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), _q3 = new T.Quaternion(), _q4 = new T.Quaternion(), _q5 = new T.Quaternion(), _q6 = new T.Quaternion();
  const _d1 = new T.Vector3(), _d2 = new T.Vector3(), _d3 = new T.Vector3(), _Qw = new T.Quaternion(), _qA = new T.Quaternion(), _qE = new T.Quaternion(), _W = new T.Vector3(), _tw = new T.Vector3(), _jw = new T.Vector3(), _mw = new T.Vector3();
  const AX = new T.Vector3(), _ux = new T.Vector3(1, 0, 0), _e = new T.Euler(), _m = new T.Matrix4();
  function visProf(o) { while (o) { if (!o.visible) return false; if (o.isScene) return true; o = o.parent; } return false; }
  const dec = (c, t, k) => c + (t - c) * k;
  /* límites articulares [mín, máx] en rad: MCP (nudillo), PIP, DIP. Mínimo negativo pequeño = sin hiperextensión */
  const LIM = [[-.1, 1.5], [-.05, 1.85], [-.05, 1.2]], WLIM = .95;

  const ARCO = B.ARCO = { mcI: .05, mcM: .02, mcP: .12 }, _mr = new T.Matrix4();
  /* tabla horneada (src/armas/agarres_fp.js, hecha con tools/armas/resolver_agarres.cjs): por arma y mano, muñeca y dedos en el marco
     del arma, resueltos contra su malla. Solo vale si el modelo GLB está puesto (los de cajas conservan su agarre propio). */
  function armaDe(I) {
    const V = typeof VM32 !== 'undefined' ? VM32 : null, dentro = (n) => { let o = I.par; while (o) { if (o === n) return true; o = o.parent; } return false; };
    if (I.mfp) { const F = global.VEYRN_FP && global.VEYRN_FP.fp || {}; for (const k in F) if (F[k].manoD.glb === I || F[k].manoI.glb === I) return { k, ref: I.par.parent, listo: true }; return null; }
    if (V) for (const k in V.R) { const R = V.R[k]; if (R && (I.par === R.rh || I.par === R.lh)) return { k: k, ref: R.gun, listo: !!(R.vgLoaded || R.mnLoaded || R.lugerLoaded || R.n14Loaded || R.steyrLoaded || R.glb) }; }
    return null;
  }
  B.armaDe = armaDe;
  function agarreDe(I) {
    if (B.sinAgarre) return null;
    if (I.agC && I.agC.v === B.agV) return I.agC.d;
    if (I.agT > performance.now()) return null;
    const A = armaDe(I), tb = global.AGARRES_FP, e = A && tb && tb[A.k] && tb[A.k][I.side > 0 ? 'D' : 'I'];
    if (A && !A.listo) { I.agT = performance.now() + 500; return null; }
    if (!A && !I.agN) { I.agN = 1; I.agT = performance.now() + 1000; return null; }
    I.agC = { v: B.agV, d: e ? { d: e, ref: A.ref } : null }; return I.agC.d;
  }

  /* hace que el hueso b apunte (en mundo) con su hijo hacia el punto W; usa la jerarquía ya actualizada */
  function apuntar(b, hijo, W) {
    b.updateWorldMatrix(true, false); hijo.updateWorldMatrix(true, false);
    b.getWorldPosition(_v1); hijo.getWorldPosition(_v2); b.getWorldQuaternion(_q1);
    _v2.sub(_v1).normalize(); _v3.copy(W).sub(_v1).normalize();
    _q2.setFromUnitVectors(_v2, _v3); _q2.multiply(_q1);                         // nueva orientación mundial
    b.parent.getWorldQuaternion(_q3); b.quaternion.copy(_q3.invert().multiply(_q2));
  }

  function posar(I, dt, t, ctx) {
    const D = I.D, Bn = I.bones, s = D.s, req = I.req, par = I.par, o = req.o, V = ctx.VM;
    I.grp.updateWorldMatrix(true, false);
    // ---- dinámica de agarre: velocidad de la mano respecto de su marco, aparición, cambio de arma
    const pw = par.position;
    let sp = 0; if (I.antOk) sp = pw.distanceTo(I.ant) / Math.max(dt, 1e-3); I.ant.copy(pw); I.antOk = true;
    I.spd = dec(I.spd, Math.min(sp, 3), 1 - Math.exp(-dt * 14));
    if (!I.vis) { I.vis = true; I.open = 1; }
    const libre = I.mfp ? I.libre : ctx.libre.indexOf(par) >= 0, reach = libre ? cl((I.spd - .12) / .5, 0, 1) : 0, cambio = 1 - ez(V.sw);
    const abre = Math.max(reach * .75, cambio, I.open); I.open = Math.max(0, I.open - dt / .2);
    const kk = 1 - Math.exp(-dt * 16);
    const rk = V.rk || 0, tir = V.trT > 0 ? 1 : 0;
    I.squeeze = dec(I.squeeze, Math.min(1, Math.abs(rk) * .35 + tir * .5), 1 - Math.exp(-dt * 30));
    const resp = Math.sin(t * 1.6 + I.fase) * .5 + .5, idle = 1 - Math.min(1, V.spd / 3);

    // ---- marco de agarre -> muñeca
    I.q.setFromRotationMatrix(req.F);
    _q4.copy(I.q); _q5.copy(D.Kq).invert(); _q4.multiply(_q5);                   // D = Rf * K^-1
    // respiración + retroceso absorbido por la muñeca: pequeño giro alrededor del lateral de la mano
    AX.set(1, 0, 0).applyQuaternion(I.q);
    _q6.setFromAxisAngle(AX, (resp - .5) * .018 * idle - rk * .22 - I.squeeze * .03); _q4.premultiply(_q6);
    const Qw = _q1.copy(_q4).multiply(D.wq.wrist);                                // orientación mundial de la muñeca (en el marco del grupo)
    const Qwc = _Qw.copy(Qw);
    // posición de la palma: ANCLA en el marco de agarre -> espacio del grupo (dividido por la escala)
    const pt = _v1.copy(I.mfp ? (I.side < 0 ? ANCLA_MI : ANCLA_M) : ANCLA).applyMatrix4(I.Fg);
    const off = _v2.copy(D.A0).sub(D.wp.wrist).applyQuaternion(_q4);
    const W = _W.copy(pt).sub(off);                                  // muñeca

    // ---- agarre resuelto contra la malla del arma (AGARRES_FP): la muñeca va al sitio exacto mientras la mano está en su puesto
    _inv.copy(I.grp.matrixWorld).invert();
    const ag = agarreDe(I); let kA = 0;
    if (ag) {
      ag.ref.updateWorldMatrix(true, false);
      _m.copy(ag.ref.matrixWorld).invert().multiply(I.grp.matrixWorld);                   // grupo -> arma
      const p0 = _v2.setFromMatrixPosition(I.Fg).applyMatrix4(_m), dd = Math.hypot(p0.x - ag.d.p0[0], p0.y - ag.d.p0[1], p0.z - ag.d.p0[2]);
      kA = 1 - ez((dd - .006) / .05);
      if (kA > 0) {
        _m.invert(); W.lerp(_v2.fromArray(ag.d.p).applyMatrix4(_m), kA);
        _q2.setFromRotationMatrix(_mr.extractRotation(_m)).multiply(_q3.fromArray(ag.d.q)); _q4.slerp(_q2, kA); Qwc.copy(_q4).multiply(D.wq.wrist);
      }
    }
    I.kA = kA; I.ag = ag;

    // ---- brazo: hombro fijo en cámara -> IK de dos huesos
    const S = _v3.set(HOMBRO[0] * s, HOMBRO[1], HOMBRO[2]).applyMatrix4(_inv);
    _pole.set(POLO[0] * s, POLO[1], POLO[2]).transformDirection(_inv);
    const L1 = D.L1, L2 = D.L2;
    const a = _v4.copy(W).sub(S); let d = a.length() || 1e-4; a.multiplyScalar(1 / d);
    const maxD = (L1 + L2) * .985; if (d > maxD) { S.copy(W).addScaledVector(a, -maxD); d = maxD; }
    const minD = Math.abs(L1 - L2) + .03; if (d < minD) d = minD;
    const x = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - x * x));
    const pp = _pole.addScaledVector(a, -_pole.dot(a)); if (pp.lengthSq() < 1e-6) pp.set(0, -1, 0); pp.normalize();
    let E = _v5.copy(S).addScaledVector(a, x).addScaledVector(pp, h);
    /* LÍMITE DE MUÑECA: si el ángulo entre el antebrazo y la mano pasa de ~55°, el codo rota sobre el eje hombro-muñeca
       hacia donde el antebrazo queda alineado con la mano (la mano no se despega del arma; se dobla menos la muñeca) */
    {
      const hd = _d1.copy(D.hd).applyQuaternion(_q4), fa = _d2.copy(W).sub(E).normalize();
      const bend = Math.acos(cl(fa.dot(hd), -1, 1));
      if (bend > WLIM) {
        const best = _d3.copy(hd).addScaledVector(a, -hd.dot(a)).multiplyScalar(-1);
        if (best.lengthSq() > 1e-6) {
          best.normalize(); const w = cl((bend - WLIM) / .7, 0, 1) * .85;
          pp.lerp(best, w); if (pp.lengthSq() < 1e-6) pp.copy(best); pp.normalize();
          E = _v5.copy(S).addScaledVector(a, x).addScaledVector(pp, h);
        }
      }
    }
    const qA = _qA.setFromUnitVectors(D.dirA, _v1.copy(E).sub(S).normalize()).multiply(D.wq.arm);
    const qE = _qE.setFromUnitVectors(D.dirE, _v2.copy(W).sub(E).normalize()).multiply(D.wq.elbow);
    // torsión del antebrazo: se reparte entre el codo y la muñeca
    const rel = _q2.copy(qE).invert().multiply(Qwc), ax = D.axisE, dot = rel.x * ax.x + rel.y * ax.y + rel.z * ax.z;
    let ang = 2 * Math.atan2(dot, rel.w); if (ang > Math.PI) ang -= 2 * Math.PI; if (ang < -Math.PI) ang += 2 * Math.PI;
    const cod = ang * (Bn.tw1 ? .15 : .55);
    qE.multiply(_q3.setFromAxisAngle(ax, cod));
    Bn.arm.position.copy(S); Bn.arm.quaternion.copy(qA);
    Bn.elbow.quaternion.copy(_q2.copy(qA).invert().multiply(qE));
    Bn.wrist.quaternion.copy(_q2.copy(qE).invert().multiply(Qwc));
    if (Bn.tw1) {
      /* cada hueso de torsión lleva su parte del giro (15 % codo, 50 % medio, 90 % muñeca); el carpo, la mitad de la flexión */
      Bn.tw1.quaternion.copy(_q3.setFromAxisAngle(ax, ang * .5 - cod)).multiply(D.lq.tw1);
      Bn.tw2.quaternion.copy(_q3.setFromAxisAngle(ax, ang * .9 - cod)).multiply(D.lq.tw2);
      _q3.copy(D.lq.wrist).invert().premultiply(Bn.wrist.quaternion);                    // giro de la muñeca respecto del reposo, en el codo
      _q5.setFromAxisAngle(ax, ang * .9 - cod); Bn.carpo.quaternion.copy(_q5).slerp(_q3, .5).multiply(D.lq.carpo);
    }

    // ---- dedos
    I.gt = dec(I.gt || 0, tir, 1 - Math.exp(-dt * 40));
    const c = I.c, c2 = I.c2, quieto = abre * (1 - kA), AF = kA > 0 ? ag.d.f : null;
    for (let i = 0; i < 4; i++) {
      const f = DEDOS[i], u = I.cur[i];
      const g = 1 - quieto * .62, ext = (i === 0 && I.skip === 0);
      const mic = (Math.sin(t * .9 + i * 1.7 + I.fase) * .5 + .5) * .05 * idle;
      const sq = I.squeeze * .1;
      const V4 = I.v, o4 = i * 4;
      let a1 = V4 ? V4[o4] : c[i], a2 = V4 ? V4[o4 + 1] : c2[i], a3 = V4 ? V4[o4 + 2] : c2[i] * .6;
      /* poses de MANOS_FP: pensadas para la mano procedural (más chica); con los dedos del GLB, en un agarre (MCP > .55) las
         falanges media y distal se recogen más para envolver el arma sin que las puntas asomen por encima */
      // mano de apoyo (izquierda): el índice no tiene gatillo; acompaña al mayor para que no quede parado por encima del guardamanos
      if (V4 && i === 0 && I.side < 0 && V4[5] > .7) { a1 = Math.max(a1, V4[4] * .9); a2 = Math.max(a2, V4[5] * .9); a3 = Math.max(a3, V4[6] * .9); }
      if (V4 && a1 > .55) { const e = cl((a1 - .55) / .4, 0, 1); a1 *= 1 + .1 * e; a2 = a2 * (1 + .22 * e) + .1 * e; a3 = a3 * (1 + .35 * e) + .12 * e; }
      const t1 = ext ? 0 : (a1 * g + mic + sq), t2 = ext ? 0 : (a2 * g + mic * .6 + sq * .8), t3 = ext ? 0 : (a3 * g + mic * .4);
      // topes: sin hiperextensión (las falanges no se doblan hacia el dorso) y flexión máxima anatómica por articulación
      u[0] = cl(dec(u[0], t1, kk), LIM[0][0], LIM[0][1]); u[1] = cl(dec(u[1], t2, kk), LIM[1][0], LIM[1][1]); u[2] = cl(dec(u[2], t3, kk), LIM[2][0], LIM[2][1]);
      for (let j = 1; j <= 3; j++) {
        const k = f + j, b = Bn[k]; if (!b) continue;
        let z = u[j - 1];
        if (AF) { z += (AF[i * 4 + j - 1] + (i === 0 && I.side > 0 && j > 1 ? I.gt * .13 : 0) - z) * kA; }
        b.quaternion.copy(D.lq[k]); if (AF && j === 1) b.quaternion.multiply(_q3.setFromAxisAngle(D.sp[k], AF[i * 4 + 3] * kA)); b.quaternion.multiply(_q2.setFromAxisAngle(D.cx[k], z));
      }
    }
    // pulgar: oposición hacia la palma + flexión de las falanges, en proporción a cuánto está cerrada la mano
    //   (con el esqueleto reajustado a la malla —ver tools/armas/convertir_brazos_fp.py— el puño cierra limpio con op≈.6, fl≈.6)
    {
      const T0 = I.th; let cierre = 0; for (let i = 0; i < 4; i++) cierre += I.cur[i][0] + I.cur[i][1]; cierre = cl(cierre / (4 * 1.9), 0, 1);
      if (I.v) cierre = cl(Math.max(cierre, (I.v[18] || 0) * .8), 0, 1);
      // mano del arma: el pulgar se opone y envuelve la empuñadura; mano de apoyo: el pulgar queda a lo largo del costado del guardamanos
      const opK = I.side > 0 ? 1.05 : .5;
      const op = cl(opK * cierre + I.squeeze * .06, 0, 1.2), fl = cl((I.side > 0 ? .5 : .32) * cierre + I.squeeze * .12, -.05, .85);
      T0[0] = dec(T0[0], op, kk); T0[1] = dec(T0[1], fl, kk);
      const q1 = Bn.thumb1, q2 = Bn.thumb2, q3 = Bn.thumb3;
      if (q1) q1.quaternion.copy(D.lq.thumb1).multiply(_q2.setFromAxisAngle(D.thOp, T0[0])).multiply(_q3.setFromAxisAngle(D.thFx[0], T0[1] * .4));
      if (q2) q2.quaternion.copy(D.lq.thumb2).multiply(_q2.setFromAxisAngle(D.thFx[1], T0[1] * .9));
      if (q3) q3.quaternion.copy(D.lq.thumb3).multiply(_q2.setFromAxisAngle(D.thFx[2], T0[1] * .8));
      /* agarre resuelto: [oposición, flexión 1, 2, 3, giro hacia los dedos, arco de la palma] */
      let arco = cierre;
      if (kA > 0) {
        const t = ag.d.t, k = (b, f) => { if (b) b.quaternion.slerp(f(_q5), kA); };
        k(q1, (q) => q.copy(D.lq.thumb1).multiply(_q2.setFromAxisAngle(D.thOp, t[0])).multiply(_q3.setFromAxisAngle(D.thY, t[4])).multiply(_q2.setFromAxisAngle(D.thFx[0], t[1])));
        k(q2, (q) => q.copy(D.lq.thumb2).multiply(_q2.setFromAxisAngle(D.thFx[1], t[2])));
        k(q3, (q) => q.copy(D.lq.thumb3).multiply(_q2.setFromAxisAngle(D.thFx[2], t[3])));
        arco += (t[5] - arco) * kA;
      }
      if (Bn.palm && D.cup) Bn.palm.quaternion.copy(D.lq.palm).multiply(_q2.setFromAxisAngle(D.cup, arco * .14));
      if (D.mc.mcI) { for (const k in D.mc) Bn[k].quaternion.copy(D.lq[k]).multiply(_q2.setFromAxisAngle(D.mc[k], arco * ARCO[k])); }
    }
    // índice del gatillo (finger32): apunta a la articulación y a la punta
    if (req.idx && kA < .5) {
      I.mesh.updateMatrixWorld(true);
      const tipP = _v1.copy(req.idx.tip), jP = _v2.copy(req.idx.joint);
      const gat = (V.trT > 0 ? .006 : 0) + I.squeeze * .004;                       // el dedo tira hacia atrás (+Z del marco)
      tipP.z += gat; jP.z += gat * .5;
      const tw = _tw.copy(tipP).applyMatrix4(par.matrixWorld), jw = _jw.copy(jP).applyMatrix4(par.matrixWorld);
      const mw = _mw.copy(jw).lerp(tw, .56);
      apuntar(Bn.point1, Bn.point2, jw); Bn.point1.updateMatrixWorld(true);
      apuntar(Bn.point2, Bn.point3, mw); Bn.point2.updateMatrixWorld(true);
      apuntar(Bn.point3, Bn.point4, tw);
    }
  }

  /* AT-18: su registro (VM32.R.AT) venía sin manos; con el GLB puesto se le dan las dos (la tabla AGARRES_FP las ubica) */
  function manosAT(V) {
    const R = V.R && V.R.AT; if (!R || !R.glb || R.manosAT) return; R.manosAT = 1; R.gun = R.piv;
    const mk = (n, lado, pos, fd, yb, o) => {
      const g = new T.Group(); g.name = 'mano_at_' + n; R.piv.add(g);
      const Z = new T.Vector3(-fd[0], -fd[1], -fd[2]).normalize(), X = new T.Vector3(yb[0], yb[1], yb[2]).cross(Z).normalize(), Y = Z.clone().cross(X);
      crearInst(g, { F: new T.Matrix4().makeBasis(X, Y, Z).setPosition(pos[0], pos[1], pos[2]), side: lado, o, idx: null }); return g;
    };
    R.rh = mk('D', 1, [.035, -.1, .02], [-.05, -.3, -.95], [1, .15, 0], { c: [.3, 1.4, 1.45, 1.5], c2: [.4, 1.3, 1.3, 1.3] });
    R.lh = mk('I', -1, [-.01, -.06, -.3], [.5, .3, -.8], [-.45, -.89, 0], { c: [.9, 1, 1.05, 1.1], c2: [.75, .75, .75, .75] });
  }

  /* suavizado del arma en reposo/caminar y cambio de arma más natural (ver cabecera) */
  const SM = { key: null, p: new T.Vector3(), v: new T.Vector3(), r: new T.Vector3(), rv: new T.Vector3() };
  function resorte(x, v, tg, w, dt) { const e = Math.exp(-w * dt), d = x - tg, tmp = (v + w * d) * dt; return [tg + (d + tmp) * e, (v - w * tmp) * e]; }
  function suavizar(R, V, dt, melSable) {
    const ro = R.root, lift = Math.min(ez(V.sw), 1), baja = 1 - lift;
    // inclinación lateral al bajar/subir (además del descenso de v32)
    ro.position.x += baja * .05; ro.rotation.z += baja * .22; ro.rotation.y -= baja * .12;
    if (SM.key !== V.key || melSable || dt > .08) { SM.key = V.key; SM.p.copy(ro.position); SM.r.set(ro.rotation.x, ro.rotation.y, ro.rotation.z); SM.v.set(0, 0, 0); SM.rv.set(0, 0, 0); return; }
    const w = 30, tp = ro.position, tr = ro.rotation;
    let r;
    r = resorte(SM.p.x, SM.v.x, tp.x, w, dt); SM.p.x = r[0]; SM.v.x = r[1]; r = resorte(SM.p.y, SM.v.y, tp.y, w, dt); SM.p.y = r[0]; SM.v.y = r[1]; r = resorte(SM.p.z, SM.v.z, tp.z, w, dt); SM.p.z = r[0]; SM.v.z = r[1];
    r = resorte(SM.r.x, SM.rv.x, tr.x, w, dt); SM.r.x = r[0]; SM.rv.x = r[1]; r = resorte(SM.r.y, SM.rv.y, tr.y, w, dt); SM.r.y = r[0]; SM.rv.y = r[1]; r = resorte(SM.r.z, SM.rv.z, tr.z, w, dt); SM.r.z = r[0]; SM.rv.z = r[1];
    ro.position.copy(SM.p); ro.rotation.set(SM.r.x, SM.r.y, SM.r.z);
  }

  /* se llama tras vmPose32 (suavizado del arma y paleta) */
  function post(dt) {
    const V = typeof VM32 !== 'undefined' ? VM32 : null; if (!B.ok || B.err || !V || !V.built || !V.on) return;
    dt = Math.min(dt || .016, .05);
    paleta(dt);
    const R = V.R && V.R[V.key]; if (!R || !R.root.visible) return;
    suavizar(R, V, dt, R.k === 'b' && !!V.sab);
  }
  function paleta(dt) {
    B.ctxT = (B.ctxT || 0) - dt; if (B.ctxT <= 0 || !B.paleta) { B.ctxT = .3; const c = contexto(); aplicarPaleta(c.id, c.p); }
  }
  /* se llama justo antes de dibujar la escena VM13: con todas las animaciones del cuadro ya hechas (VM32, armas de Veyrn…) se posan los brazos */
  function paso() {
    const V = typeof VM32 !== 'undefined' ? VM32 : null; if (!B.ok || B.err || !V) return;
    const ahora = performance.now(); let dt = (ahora - (B.tPaso || ahora)) / 1000; B.tPaso = ahora; dt = cl(dt, .002, .05);
    if (B.dtForce) dt = B.dtForce;
    paleta(dt); if (V.R) manosAT(V);
    const R = V.R && V.R[V.key]; const t = V.t || ahora / 1000;
    const ctx = { VM: V, libre: !R || R.gs ? [] : [R.lh, R.lh2, R.rhB, V.TA] };
    let n = 0, tri = 0;
    for (const I of B.inst) {
      if (!visProf(I.par)) { I.vis = false; I.antOk = false; continue; }
      posar(I, dt, t, ctx); n++; tri += 3620;
    }
    B.stats.visibles = n; B.stats.tri = tri; B.nPaso++; B.tFrame = V.frame;
  }
  B.paso = paso;
  /* la cámara de VM13 avisa antes de cada dibujo (v32 ya la envuelve): ahí se posan las manos */
  function colgarRender() {
    const V = typeof VM32 !== 'undefined' ? VM32 : null, C = typeof VM13 !== 'undefined' && VM13.cam; if (!C || !V || !V.built || C.__brz) return;
    C.__brz = true; const up = C.updateProjectionMatrix.bind(C);
    C.updateProjectionMatrix = function () { const r = up(); if (!B.err) { try { paso(); } catch (e) { B.err = e; console.error('brazos_fp_glb', e); } } return r; };
  }

  /* ---------- manos de MANOS_FP (armas de Veyrn y C10/22): misma API, el GLB por dentro ---------- */
  function interceptarMFP() {
    const M = global.MANOS_FP; if (!M || typeof M.mkMano !== 'function' || M.__brz) return false;
    M.__brz = true; const orig = M.mkMano;
    M.mkMano = function (lado, det, op) {
      if (!B.ok) {
        const m0 = orig.apply(this, arguments);
        if (!B.settled) { const p0 = m0.pose; m0.pose = function (v) { m0.vPrev = v; return p0.apply(this, arguments); }; B.pendM.push(m0); }
        return m0;
      }
      const root = new T.Group(); root.name = 'mano_glb_' + (lado > 0 ? 'der' : 'izq');
      const brazo = new T.Group(); brazo.name = 'brazo_glb_vacio'; brazo.visible = false;
      const I = crearInst(root, { F: new T.Matrix4(), side: lado > 0 ? 1 : -1, o: {}, idx: null }, true);
      I.libre = lado < 0;
      const m = { root, brazo, dedos: [], pulgar: [], lado, punos: [], glb: I, pose(v) { I.v = v; } };
      m.pose(M.POSES.relajada);
      return m;
    };
    return true;
  }

  /* =========================================================================================
     ENGANCHES
     ========================================================================================= */
  function enganchar() {
    if (!interceptar()) return;
    interceptarMFP();
    const vp = global.vmPose32;
    if (typeof vp === 'function') global.vmPose32 = function (dt) { const r = vp.apply(this, arguments); try { colgarRender(); post(dt); } catch (e) { B.err = e; console.error('brazos_fp_glb', e); } return r; };
    // los rigs se construyen cuando el GLB ya está resuelto (acierte o falle): así nunca se mezclan manos de los dos tipos
    const vb = global.vmBuild32;
    if (typeof vb === 'function') global.vmBuild32 = function () { if (!B.settled && performance.now() - B.t0 < 15000) return; const r = vb.apply(this, arguments); try { colgarRender(); } catch (e) { } return r; };
  }
  enganchar();
  cargar();
})(typeof window !== 'undefined' ? window : globalThis);
