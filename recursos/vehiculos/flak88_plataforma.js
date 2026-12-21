/* =====================================================================================================
   recursos/vehiculos/flak88_plataforma.js · Plancha, casco inferior y accesorios del «Flak 88 móvil»
   Todo procedural (sin modelos externos), con los materiales del A7V (FLAKPANZER_A7V.mats) y fusionado por material.
   Lo usa flak88_movil.js (plantilla VEH32 'flak88pz'). Va después de flakpanzer_a7v.js.

   MARCO: el del vehículo VEH32 (proa = +Z, Y arriba, origen en el suelo, metros). Pivote del Flak = (0, DECK, FZ).

   CONSTANTES PARA LA DOTACIÓN  ->  window.FLAK88M.DIM  (también v.f88dim en cada vehículo)
     DECK 2.95          cara superior de la plancha (antes 2.52)      DECK_T .34 espesor    DECK_BAJO 2.61 cara inferior
     FZ .6              z del pivote del Flak                          YAW_Y .9  altura del giro sobre la plancha
     PAD_R 3.55         radio del disco de servicio (alas) alrededor del pivote: TODO pie de la dotación cae dentro
     FRANJA_HW 2.6      semiancho de la franja central (proa-popa)     Z_PROA 5.7 / Z_POPA -6.15  bordes de la plancha
     RADIOS             patas 3.35 · cureña (trasera) 3.28 · pie max recomendado de operario 3.30 · plancha 3.55
                        (radio medido en planta desde (0,FZ); la cruz va girada 45° y la cureña gira 360°)
     PUESTOS            comandante, municion, municion2 (x,z sobre la plancha, y = DECK), conductor (bajo la plancha)
     CAJONES            [{x,z,w,d,top}] cajones de munición abiertos (y = DECK, top = borde superior)
     ARMERO             [{x0,x1,z}] armeros de vainas vacías (de pie), y = DECK
     ESCAPES            [{x,y,z}] bocas de escape (punta de cola, miran a -Z) · MOTOR {x,y,z} · CONDUCTOR {x,y,z,ry}
     ESCALERA / ESTRIBOS  accesos: escalera de popa (x = 0) y estribos laterales (z = -3.8, x = ±FRANJA_HW)
   API:  FLAK88M.construir(side, D) -> THREE.Group 'f88m_plat' (fusionado)   FLAK88M.humo(v, dt)  humo de escape (smoke() del juego)
   ===================================================================================================== */
(function () {
  'use strict';
  if (typeof THREE === 'undefined' || !window.FLAKPANZER_A7V || !FLAKPANZER_A7V.mats || !FLAKPANZER_A7V.fundir) return;
  const T = THREE, PI = Math.PI, FK = FLAKPANZER_A7V;
  const DECK = 2.95, DECK_T = .34, FZ = .6, PAD_R = 3.55, HW = 2.6, ZP = 5.7, ZA = -6.15, SKX = 1.95, TILE = 1.6;
  const DECK_BAJO = DECK - DECK_T, DZ = Math.sqrt(PAD_R * PAD_R - HW * HW);
  const DIM = {
    DECK, DECK_T, DECK_BAJO, FZ, YAW_Y: .9, PAD_R, FRANJA_HW: HW, Z_PROA: ZP, Z_POPA: ZA, SKIRT_X: SKX,
    PIV: { x: 0, y: DECK, z: FZ },
    RADIOS: { patas: 3.35, cureña: 3.28, pie: 3.3, plancha: PAD_R },
    PUESTOS: { comandante: { x: .95, z: 5.0, ry: 0 }, municion: { x: .6, z: -4.2, ry: PI }, municion2: { x: -.8, z: -4.4, ry: PI * .8 } },
    CAJONES: [{ x: -1.3, z: -5.05, w: 1.05, d: .8, top: DECK + .42 }, { x: 1.3, z: -5.05, w: 1.05, d: .8, top: DECK + .42 }],
    ARMERO: [{ x0: -2.4, x1: -1.2, z: -5.85 }, { x0: 1.2, x1: 2.4, z: -5.85 }],
    CONDUCTOR: { x: 0, y: 1.25, z: 3.35, ry: 0, visor: { y: 1.6, z: 4.62 } },
    MOTOR: { x: 0, y: 1.3, z: -3.1 },
    ESCAPES: [{ x: -1.4, y: 1.85, z: -6.19 }, { x: 1.4, y: 1.85, z: -6.19 }],
    ESCALERA: { x: 0, zTope: -6.1, zBase: -6.15 }, ESTRIBOS: { z: -3.8, x: HW }
  };
  const FL = window.FLAK88M = { DIM };

  /* alto del borde de la plancha en cada z (franja + disco de servicio) */
  function halfW(z) { const d = Math.abs(z - FZ); return d < DZ ? Math.sqrt(PAD_R * PAD_R - d * d) : HW; }
  function contorno(n) {                                       // polígono de la plancha en (x,z), sentido horario visto desde arriba
    const P = [], a0 = Math.atan2(DZ, HW);
    P.push([HW, ZP - .9], [HW, FZ + DZ]);
    for (let i = 1; i < n; i++) { const a = a0 - 2 * a0 * i / n; P.push([PAD_R * Math.cos(a), FZ + PAD_R * Math.sin(a)]); }
    P.push([HW, FZ - DZ], [HW, ZA + .35], [HW - .35, ZA], [-HW + .35, ZA], [-HW, ZA + .35], [-HW, FZ - DZ]);
    for (let i = 1; i < n; i++) { const a = PI + a0 - 2 * a0 * i / n; P.push([PAD_R * Math.cos(a), FZ + PAD_R * Math.sin(a)]); }
    P.push([-HW, FZ + DZ], [-HW, ZP - .9], [-HW + .9, ZP], [HW - .9, ZP]);
    return P;
  }

  /* ---------- texturas y materiales propios (por detalle, cacheados) ---------- */
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function srgb(tex) { try { if (window.renderer && renderer.outputEncoding === T.sRGBEncoding) tex.encoding = T.sRGBEncoding; } catch (e) { } return tex; }
  const TEXC = {};
  function chapaTex(S) {                                       // 2×2 chapas de 1,2 m con remaches, juntas, relieve antideslizante y desgaste (tile de 2,4 m)
    if (TEXC[S]) return TEXC[S];
    const R = rng(7788), K = S / 512;
    const dc = document.createElement('canvas'); dc.width = dc.height = S; const c = dc.getContext('2d');
    const bc = document.createElement('canvas'); bc.width = bc.height = S; const b = bc.getContext('2d');
    c.scale(K, K); b.scale(K, K);
    const cols = ['#4a4d3c', '#454838', '#505340', '#42453a'];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      c.fillStyle = cols[(i + j * 2 + (R() * 2 | 0)) % 4]; c.fillRect(i * 256, j * 256, 256, 256);
      b.fillStyle = '#7c7c7c'; b.fillRect(i * 256, j * 256, 256, 256);
      c.strokeStyle = 'rgba(22,22,18,.20)'; b.strokeStyle = '#8f8f8f'; c.lineWidth = 1; b.lineWidth = 1.5;     // rombos antideslizantes
      for (let d = -256; d < 256; d += 14) { c.beginPath(); c.moveTo(i * 256 + 8, j * 256 + 8 + d + 248); c.lineTo(i * 256 + 248, j * 256 + 8 + d); c.stroke(); b.beginPath(); b.moveTo(i * 256 + 8, j * 256 + 8 + d + 248); b.lineTo(i * 256 + 248, j * 256 + 8 + d); b.stroke(); }
    }
    for (let k = 0; k <= 2; k++) {                              // juntas entre chapas
      c.fillStyle = 'rgba(14,14,12,.75)'; b.fillStyle = '#242424';
      c.fillRect(k * 256 - 2, 0, 4, 512); c.fillRect(0, k * 256 - 2, 512, 4); b.fillRect(k * 256 - 2, 0, 4, 512); b.fillRect(0, k * 256 - 2, 512, 4);
    }
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) for (let t = 0; t < 8; t++) {   // remaches en el borde de cada chapa
      const u = 14 + t * 32.5;
      for (const [x, y] of [[i * 256 + u, j * 256 + 12], [i * 256 + u, j * 256 + 244], [i * 256 + 12, j * 256 + u], [i * 256 + 244, j * 256 + u]]) {
        c.fillStyle = 'rgba(20,20,16,.55)'; c.beginPath(); c.arc(x + .8, y + .8, 3.2, 0, PI * 2); c.fill();
        c.fillStyle = '#6a6c58'; c.beginPath(); c.arc(x, y, 2.6, 0, PI * 2); c.fill();
        b.fillStyle = '#f2f2f2'; b.beginPath(); b.arc(x, y, 3.2, 0, PI * 2); b.fill();
      }
    }
    for (let n = 0; n < 900 * K * K; n++) { const x = R() * 512, y = R() * 512, s = 1 + R() * 3; c.fillStyle = R() > .5 ? 'rgba(30,24,16,.16)' : 'rgba(170,165,140,.10)'; c.fillRect(x, y, s, s); }
    for (let n = 0; n < 22; n++) { const x = R() * 512, y = R() * 512, l = 40 + R() * 120, g = c.createLinearGradient(x, y, x, y + l); g.addColorStop(0, 'rgba(92,52,28,.28)'); g.addColorStop(1, 'rgba(92,52,28,0)'); c.fillStyle = g; c.fillRect(x, y, 2 + R() * 4, l); }
    const d = new T.CanvasTexture(dc), bm = new T.CanvasTexture(bc);
    for (const t of [d, bm]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 2.4, 1 / 2.4); t.anisotropy = 4; }
    srgb(d); return TEXC[S] = { d, b: bm };
  }
  const XM = {}, PL = {};
  function extra(D) {
    if (XM[D]) return XM[D];
    const ct = chapaTex([256, 512, 1024][Math.min(2, D)]);
    return XM[D] = {
      chapa: new T.MeshStandardMaterial({ map: ct.d, bumpMap: ct.b, bumpScale: .03, roughness: .7, metalness: .35 }),
      acero: new T.MeshStandardMaterial({ color: 0x77797a, roughness: .35, metalness: .8 }),
      madera: new T.MeshStandardMaterial({ color: 0x5b4a2e, roughness: .92, metalness: .02 }),
      orin: new T.MeshStandardMaterial({ color: 0x4f3a2c, roughness: .88, metalness: .45 }),
      negro: new T.MeshBasicMaterial({ color: 0x050505 }),
      lente: new T.MeshBasicMaterial({ color: 0xf1e6b8 })
    };
  }
  function placaMat(side) { return PL[side] || (PL[side] = new T.MeshLambertMaterial({ color: side === 'volsk' ? 0xb02a2a : side === 'veyrn' ? 0x2f5c9a : 0x777766 })); }

  /* ---------- construcción ---------- */
  FL.construir = function (side, D) {
    const M = FK.mats(D), X = extra(D), seg = n => D >= 2 ? n : D === 1 ? Math.max(8, n * .7 | 0) : Math.max(6, n * .5 | 0);
    const P = new T.Group(); P.name = 'f88m_plat';
    let cat = 'losa'; const POR = {};
    const place = (m, x, y, z, rx, ry, rz) => { const g0 = m.geometry; POR[cat] = (POR[cat] || 0) + ((g0.index ? g0.index.count : g0.attributes.position.count) / 3 | 0); m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0); P.add(m); return m; };
    const boxUV = (g, w, h, d) => {                             // UV en metros (densidad pareja en cualquier cara)
      const dm = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], uv = g.attributes.uv;
      for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dm[f][0] / TILE, uv.getY(k) * dm[f][1] / TILE); }
      return g;
    };
    const box = (w, h, d, mat, x, y, z, rx, ry, rz) => place(new T.Mesh(boxUV(new T.BoxGeometry(w, h, d), w, h, d), mat), x, y, z, rx, ry, rz);
    const cyl = (rt, rb, h, n, mat, x, y, z, rx, ry, rz) => place(new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg(n)), mat), x, y, z, rx, ry, rz);
    const tor = (r, t, mat, x, y, z, rx, ry, rz) => place(new T.Mesh(new T.TorusGeometry(r, t, 4, seg(10)), mat), x, y, z, rx, ry, rz);
    const sk = 1 / TILE, scaleUV = g => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sk, uv.getY(i) * sk); return g; };

    /* --- plancha: losa extruida con el contorno (franja + disco de servicio) + chapa antideslizante encima --- */
    const out = contorno(D >= 2 ? 8 : 6), sh = new T.Shape(), sh2 = new T.Shape();
    out.forEach((p, i) => { if (i) { sh.lineTo(p[0], p[1]); sh2.lineTo(p[0], -p[1]); } else { sh.moveTo(p[0], p[1]); sh2.moveTo(p[0], -p[1]); } });   // sh: y = z (losa) · sh2: y = -z (tapa)
    const slab = new T.ExtrudeGeometry(sh, { depth: DECK_T, bevelEnabled: false, steps: 1 }); slab.rotateX(PI / 2);   // cara superior en y = 0, baja DECK_T
    place(new T.Mesh(scaleUV(slab), M.camo), 0, DECK, 0);
    { const q = new T.ShapeGeometry(sh2); q.rotateX(-PI / 2); place(new T.Mesh(q, X.chapa), 0, DECK + .006, 0); }   // chapa antideslizante (UV en metros, tile 2,4 m)
    // ribetes: perfil en L alrededor del borde (canto reforzado) y remaches del canto
    for (let i = 0; i < out.length; i++) {
      const a = out[i], b = out[(i + 1) % out.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      if (L < .01) continue;
      box(.07, .12, L + .03, M.dark, (a[0] + b[0]) / 2, DECK + .03, (a[1] + b[1]) / 2, 0, Math.atan2(dx, dz), 0);
    }

    cat = 'barandas';
    /* --- barandas (postes, pasamanos, riel intermedio y rodapié) con huecos para la escalera y los estribos --- */
    const hueco = (x, z) => (z < ZA + .06 && Math.abs(x) < .6) || (Math.abs(x) > HW - .05 && z > -4.79 && z < -2.81);
    const pts = [];
    for (let i = 0; i < out.length; i++) {
      const a = out[i], b = out[(i + 1) % out.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.0));
      for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz);
      if (!hueco(a[0], a[1])) box(.05, .98, .05, M.dark, a[0], DECK + .49, a[1]);
      if (hueco(mx, mz)) continue;
      box(.04, .04, L, M.camo, mx, DECK + .98, mz, 0, ry, 0);
      box(.03, .03, L, M.dark, mx, DECK + .55, mz, 0, ry, 0);
    }
    // cadenas de cierre en los huecos (colgando) y pasamanos de ingreso
    for (const s of [-1, 1]) tor(.05, .012, M.gun, s * 1.12, DECK + .9, ZA, PI / 2, 0, 0);

    cat = 'mensulas';
    /* --- ménsulas triangulares bajo la plancha (del casco al canto de las alas) --- */
    for (const z of [-4.7, -2.7, -1.2, .6, 2.2, 4.0]) {
      const hw = halfW(z), Lh = Math.max(.35, hw - SKX - .03);
      for (const s of [-1, 1]) {
        const tr = new T.Shape(); tr.moveTo(0, 0); tr.lineTo(Lh, 0); tr.lineTo(0, -.62); tr.lineTo(0, 0);
        const g = new T.ExtrudeGeometry(tr, { depth: .07, bevelEnabled: false }); g.translate(0, 0, -.035); if (s < 0) g.rotateY(PI);
        place(new T.Mesh(scaleUV(g), M.camo), s * (SKX + .02), DECK_BAJO, z);
      }
    }
    // bisagras de las alas (junta plegable del disco con la franja) y tirantes
    for (const s of [-1, 1]) for (const z of [FZ + DZ - .15, FZ - DZ + .15]) { cyl(.045, .045, .5, 8, M.gun, s * HW, DECK + .02, z, PI / 2, 0, 0); box(.1, .02, .5, M.dark, s * (HW - .05), DECK + .03, z); }

    cat = 'casco';
    /* --- casco inferior entre y alrededor de las orugas: faldones laterales, panza, glacis del conductor, motor --- */
    const Y0 = 1.47, Y1 = DECK_BAJO;
    const falda = (s, z0, z1, y0, y1) => box(.08, y1 - y0, z1 - z0, M.camo, s * SKX, (y0 + y1) / 2, (z0 + z1) / 2);
    for (const s of [-1, 1]) {
      falda(s, -4.75, -4.3, Y0, Y1); falda(s, -1.9, 4.9, Y0, Y1);
      falda(s, -4.3, -1.9, 2.5, Y1); falda(s, -4.3, -1.9, Y0, 1.55);                      // sobre y bajo las rejillas del motor
      for (let k = 0; k < 4; k++) box(.1, .022, 2.38, X.acero, s * (SKX + .01), 1.68 + k * .22, -3.1, 0, 0, -s * .5);   // lamas finas y claras: dejan ver el motor
      for (const z of [-4.3, -3.1, -1.9]) box(.06, .95, .06, M.gun, s * (SKX + .02), 2.02, z);
      box(.06, .12, .035, M.gun, s * SKX, 2.2, -4.3);
      for (let z = -4.2; z <= 4.8; z += .95) box(.1, Y1 - Y0 - .1, .14, M.dark, s * (SKX + .05), (Y0 + Y1) / 2, z);       // nervios del faldón
      box(.02, .28, .55, placaMat(side), s * (SKX + .1), 2.1, 3.0);                          // placa de identificación del bando
    }
    box(2.4, .08, 10.5, M.dark, 0, .52, -.35);                                              // panza (fondo del casco entre orugas)
    const th = 1.089;                                                                         // glacis del conductor: cae hacia adelante
    box(2.34, .09, 2.37, M.camo, 0, 1.55, 4.7, th, 0, 0);
    for (const s of [-1, 1]) {                                                                // mejillas laterales del glacis
      const tr = new T.Shape(); tr.moveTo(0, 0); tr.lineTo(1.05, 0); tr.lineTo(0, 2.1); tr.lineTo(0, 0);
      const g = new T.ExtrudeGeometry(tr, { depth: .06, bevelEnabled: false }); g.rotateY(-PI / 2); g.translate(s * 1.17, .5, 4.15);
      place(new T.Mesh(scaleUV(g), M.camo), 0, 0, 0);
    }
    // visor/ranura del conductor: marco, ranura negra con rejilla y tapa abatible
    box(.86, .24, .05, M.gun, 0, 1.62, 4.72, th, 0, 0);
    box(.62, .075, .07, X.negro, 0, 1.62, 4.735, th, 0, 0);
    for (let k = -2; k <= 2; k++) box(.015, .09, .05, M.dark, k * .12, 1.62, 4.75, th, 0, 0);
    box(.9, .03, .2, M.camo, 0, 1.83, 4.8, th - .75, 0, 0);
    for (const s of [-1, 1]) { cyl(.07, .08, .13, 12, M.brass, s * .85, 2.15, 4.52, PI / 2, 0, 0); cyl(.06, .06, .02, 12, X.lente, s * .85, 2.15, 4.6, PI / 2, 0, 0); box(.16, .02, .22, M.gun, s * .85, 2.07, 4.5); }   // faros
    box(3.4, .16, .14, M.dark, 0, 2.72, ZP + .03);                                            // parachoques bajo el borde de proa
    for (const s of [-1, 1]) tor(.12, .025, M.gun, s * 1.0, 2.55, ZP + .1, 0, 0, 0);
    cat = 'motor';
    // motor (visible por las lamas): bloque, cilindros, colector y volante
    const mz = DIM.MOTOR.z;
    box(1.9, .8, 2.7, X.acero, 0, 1.1, mz); box(1.35, .12, 2.5, M.gun, 0, .62, mz);
    for (let k = 0; k < 5; k++) box(1.92, .03, .05, M.gun, 0, .85 + k * .14, mz - 1.0 + k * .5);   // aletas del cárter
    for (const s of [-1, 1]) {
      box(.4, .1, 2.45, M.dark, s * .8, 2.2, mz);
      for (let i = 0; i < 6; i++) { cyl(.12, .13, .46, 8, M.brass, s * .8, 1.76, mz - 1.0 + i * .4); cyl(.08, .08, .09, 6, M.gun, s * .8, 2.05, mz - 1.0 + i * .4); }
      cyl(.05, .05, 2.9, 8, X.orin, s * 1.03, 1.86, mz - .85 + .4, PI / 2, 0, 0);               // colector de escape hacia la popa
    }
    box(.2, .2, 2.3, M.gun, 0, 2.3, mz); cyl(.52, .52, .3, 14, M.gun, 0, 1.1, mz + 1.4, PI / 2, 0, 0);
    // trasera del motor: marco con rejilla vertical, radiador de latón, volante de arranque
    box(2.3, .08, .08, M.camo, 0, .6, -5.45); box(2.3, .12, .08, M.camo, 0, 2.55, -5.45);
    for (const s of [-1, 1]) box(.14, 1.98, .08, M.camo, s * 1.08, 1.58, -5.45);
    box(1.6, .9, .2, M.brass, 0, 1.5, -1.45); for (let k = 0; k < 3; k++) box(1.6, .02, .22, M.gun, 0, 1.2 + k * .3, -1.45);
    cyl(.5, .5, .12, 14, M.gun, 0, 1.7, -4.75, PI / 2, 0, 0); box(.9, .08, .05, M.dark, 0, 1.7, -4.8); box(.08, .9, .05, M.dark, 0, 1.7, -4.8);   // ventilador visible por la rejilla
    for (let k = 0; k < 6; k++) box(.022, 1.4, .03, M.gun, -.75 + k * .3, 1.85, -5.45);
    box(2.3, .55, .08, M.camo, 0, .88, -5.45); cyl(.05, .05, .5, 8, M.dark, 0, 1.0, -5.55, PI / 2, 0, 0); box(.04, .16, .04, M.dark, 0, 1.0, -5.78);
    cat = 'escape';
    // silenciadores y colas de escape (a ambos lados, bajo el voladizo de popa)
    for (const e of DIM.ESCAPES) {
      const s = Math.sign(e.x);
      cyl(.2, .2, 1.15, 14, X.orin, e.x, e.y, -5.375, PI / 2, 0, 0);
      for (const dz of [-.4, 0, .4]) cyl(.213, .213, .035, 12, M.gun, e.x, e.y, -5.375 + dz, PI / 2, 0, 0);
      cyl(.07, .07, .24, 8, M.dark, e.x, e.y, -6.07, PI / 2, 0, 0); cyl(.09, .075, .09, 10, X.negro, e.x, e.y, e.z + .02, PI / 2, 0, 0);
      cyl(.055, .055, Math.abs(e.x) - 1.03, 8, M.dark, s * (1.03 + (Math.abs(e.x) - 1.03) / 2), e.y, -4.82, 0, 0, PI / 2);   // caño desde el colector
      box(.08, .56, .22, M.gun, e.x, 2.33, -5.2); box(.08, .56, .22, M.gun, e.x, 2.33, -5.6);                           // soportes al casco
    }

    cat = 'cubierta';
    /* --- cubierta: anillo de rodadura y pernos, plantas de apoyo de la cruz, escotillas, argollas --- */
    cyl(1.08, 1.12, .07, 20, M.dark, 0, DECK + .035, FZ);
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; cyl(.035, .035, .04, 5, M.brass, Math.cos(a) * .96, DECK + .09, FZ + Math.sin(a) * .96); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const px = sx * 2.12, pz = FZ + sz * 2.12;
      box(.85, .05, .85, M.gun, px, DECK + .03, pz, 0, PI / 4, 0);
      for (let k = 0; k < 4; k++) cyl(.03, .03, .04, 5, M.brass, px + Math.cos(k * PI / 2 + PI / 4) * .27, DECK + .075, pz + Math.sin(k * PI / 2 + PI / 4) * .27);
      box(.14, .04, .05, M.dark, px + sx * .5 * .3, DECK + .07, pz + sz * .5, 0, PI / 4, 0);
    }
    box(1.35, .05, 1.65, M.camo, 0, DECK + .025, -3.1);                                       // tapa de acceso al motor
    for (let k = -1; k <= 1; k++) box(1.0, .015, .05, X.negro, 0, DECK + .055, -3.1 + k * .3);
    for (const z of [-3.85, -2.35]) for (const x of [-.6, .6]) cyl(.025, .025, .03, 5, M.brass, x, DECK + .06, z);
    box(.28, .035, .04, M.gun, 0, DECK + .08, -2.2);
    cyl(.32, .32, .05, 16, M.camo, 0, DECK + .025, 3.35); tor(.32, .02, M.gun, 0, DECK + .05, 3.35, PI / 2, 0, 0); box(.2, .03, .04, M.gun, 0, DECK + .08, 3.35);   // escotilla del conductor
    for (const s of [-1, 1]) for (const z of [3.2, 5.0, -.5, FZ + 2.7]) box(.12, .035, .05, M.gun, s * (halfW(z) - .35), DECK + .04, z, 0, PI / 3, 0);

    cat = 'cajones';
    /* --- cajones de munición: anclados con riel en L, pernos, flejes y aros; tapa abierta con proyectiles a la vista --- */
    const shP = [[0, -.375], [.062, -.375], [.06, .2], [.055, .26], [0, .26]].map(p => new T.Vector2(p[0], p[1]));
    const hdP = [[0, .22], [.05, .22], [.05, .3], [.012, .372], [0, .375]].map(p => new T.Vector2(p[0], p[1]));
    const shG = new T.LatheGeometry(shP, Math.max(6, seg(8))), hdG = new T.LatheGeometry(hdP, Math.max(6, seg(8)));
    const vaina = (x, y, z, rx, ry, conBala) => { place(new T.Mesh(shG, M.brass), x, y, z, rx, ry, 0); if (conBala) place(new T.Mesh(hdG, X.acero), x, y, z, rx, ry, 0); };
    for (const c of DIM.CAJONES) {
      const x = c.x, z = c.z, w = c.w, d = c.d;
      box(w + .16, .05, d + .1, M.gun, x, DECK + .025, z);                                   // bancada
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(.03, .03, .03, 5, M.brass, x + sx * (w / 2 + .04), DECK + .06, z + sz * (d / 2 + .02)); box(.1, .035, .05, M.dark, x + sx * (w / 2 + .1), DECK + .07, z + sz * (d / 2 - .1)); }
      box(w, .38, d, X.madera, x, DECK + .24, z);
      for (const sz of [-1, 1]) box(w + .02, .07, .03, X.madera, x, DECK + .465, z + sz * (d / 2 - .015));
      for (const sx of [-1, 1]) box(.03, .07, d, X.madera, x + sx * (w / 2 - .015), DECK + .465, z);
      for (const k of [-1, 1]) box(.06, .39, d + .03, M.dark, x + k * (w / 2 - .12), DECK + .245, z);            // flejes verticales
      for (const sz of [-1, 1]) for (const sx of [-1, 1]) box(.07, .1, .07, M.gun, x + sx * (w / 2), DECK + .4, z + sz * (d / 2));
      box(.1, .08, .02, X.acero, x, DECK + .3, z + d / 2 + .012);                              // herraje
      const lid = new T.BoxGeometry(w, .035, d); boxUV(lid, w, .035, d); lid.translate(0, 0, d / 2);
      place(new T.Mesh(lid, X.madera), x, DECK + .45, z - d / 2, -1.78, 0, 0);
      const n = 7;
      for (let i = 0; i < n; i++) vaina(x - w / 2 + .09 + i * (w - .18) / (n - 1), DECK + .49, z, PI / 2, 0, true);
    }
    cat = 'armero';
    // armero de vainas vacías: bandeja, travesaños y tiras de sujeción; vainas de pie
    for (const r of DIM.ARMERO) {
      const cx = (r.x0 + r.x1) / 2, L = r.x1 - r.x0;
      box(L, .05, .3, M.gun, cx, DECK + .025, r.z); box(L, .035, .1, M.dark, cx, DECK + .6, r.z - .08); box(L, .035, .1, M.dark, cx, DECK + .27, r.z - .08);
      for (const e of [r.x0, r.x1]) box(.05, .8, .05, M.dark, e, DECK + .42, r.z - .1);
      for (let i = 0; i < 4; i++) vaina(r.x0 + .15 + i * .3, DECK + .44, r.z, 0, 0, false);
    }

    cat = 'accesos';
    /* --- accesos: escalera de popa (travesaños) y estribos laterales con pasamanos --- */
    const lt = DIM.ESCALERA, hy = DECK - .05, run = lt.zTope - lt.zBase, Lh = Math.hypot(run, hy), tilt = Math.atan2(run, hy);
    for (const s of [-1, 1]) {
      box(.05, Lh, .06, M.dark, s * .3, hy / 2, (lt.zTope + lt.zBase) / 2, tilt, 0, 0);
      box(.04, .98, .04, M.dark, s * .3, DECK + .49, ZA + .12); box(.04, .04, .35, M.dark, s * .3, DECK + .98, ZA + .0);
    }
    for (let k = 0; k < 6; k++) { const y = .45 + k * (hy - .5) / 5.2, z = lt.zBase + run * y / hy; box(.58, .035, .1, M.gun, 0, y, z); box(.5, .02, .07, M.dark, 0, y + .02, z); }
    for (const s of [-1, 1]) {
      const x = s * HW, z = DIM.ESTRIBOS.z;
      for (const [y, w] of [[.62, .5], [1.5, .5], [2.28, .42]]) { box(w, .05, .36, M.gun, s * (SKX + .1 + w / 2), y, z); box(w - .1, .02, .3, M.dark, s * (SKX + .1 + w / 2), y + .03, z); }
      for (const dz of [-.18, .18]) box(.05, 1.75, .05, M.dark, s * (SKX + .38), 1.48, z + dz);
      box(.05, 1.0, .05, M.dark, s * (HW - .1), DECK + .52, z - .18); box(.05, 1.0, .05, M.dark, s * (HW - .1), DECK + .52, z + .18); box(.05, .05, .42, M.dark, s * (HW - .1), DECK + 1.02, z);
    }
    box(.1, .3, .1, M.gun, 0, 2.45, ZA + .04); tor(.07, .018, M.gun, 0, 2.3, ZA + .02, 0, 0, 0);       // gancho de remolque trasero

    FK.fundir(P);
    P.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    let tris = 0, ms = 0; P.traverse(o => { if (o.isMesh) { ms++; tris += o.geometry.attributes.position.count / 3 | 0; } });
    P.userData.stats = { meshes: ms, tris, por: POR };
    return P;
  };

  /* ---------- humo de escape con el sistema de partículas del juego (smoke() de v16) ---------- */
  FL.humo = function (v, dt) {
    if (typeof smoke !== 'function' || !v.alive) return;
    v.f88Hm = (v.f88Hm || 0) - dt; if (v.f88Hm > 0) return;
    const sp = Math.min(1, Math.abs(v.v || 0) / 2.2), g = v.g, a = g.rotation.y, c = Math.cos(a), s = Math.sin(a);
    v.f88Hm = .42 - .3 * sp; v.f88Hs = !v.f88Hs;
    const e = DIM.ESCAPES[v.f88Hs ? 0 : 1], wx = g.position.x + e.x * c + (e.z - .12) * s, wz = g.position.z - e.x * s + (e.z - .12) * c;
    smoke(wx - s * .3, g.position.y + e.y + .05, wz - c * .3, 1.1 + sp * 1.0, 2.4 + sp * .8, sp > .3 ? 0x5a5955 : 0xa4a49e, .5 + sp * .5, .6 + sp * .15);
  };
})();
