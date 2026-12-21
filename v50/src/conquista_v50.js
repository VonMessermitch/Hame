/* ============================================================================
   v50.9 · MODO CONQUISTA (estilo Battlefield) — API global CQ50
   Se activa SOLO al desplegar desde el menú «MODO BATTLEFIELD (CONQUISTA)».
   Carga el nivel 17 (Karsk) o 18 (Varnholt) sin la misión: se anulan go17/go18, el
   update de misión (updT17/updT18) y el fin por objetivos. El escenario, los edificios,
   las puertas y las cajas de munición quedan como están.
   Piezas: banderas A–E (captura por presencia), tickets, dos ejércitos de bots
   (Volkskaya vs Veyrn, en pool, IA por escuadras con LOD escalonado), vehículos VEH32,
   clases del jugador, pantalla de reaparición, HUD, marcadores de brújula/minimapa.
   Nada se crea por cuadro: soldados, banderas y vehículos se construyen al desplegar.
   ============================================================================ */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.CQ50 || typeof T === 'undefined') return;
  const CQ = { ver: 'v50.9', on: false, over: false, pend: null, cfg: null };
  window.CQ50 = CQ;
  /* ganchos de la doctrina por facción (recursos/doctrina/doctrina_cq.js). Sin doctrina registrada no hacen nada: Veyrn conserva la IA de siempre. */
  const HK = CQ.hook = {};

  /* ------------------------------------------------------------------ datos de mapa
     chain = carril caminable (A* sobre la cuadrícula real de obstB/obst, 2,5 m, margen 0,8 m)
     marks = índices de la cadena: [base Volkskaya, A, B, C, D, E, base Veyrn]
     vroute = ruta de vehículos (camino de cada mapa), coordenadas locales. */
  const MAPS = {
    17: {
      X: 160000, title: 'Karsk · Golfo de Hierro',
      names: ['Barranco de Sokol', 'Tres Cruces', 'Estación de Karsk', 'Complejo Drovna', 'Puente de Orlov'],
      bases: ['Puesto de Karsk', 'Cabeza norte de Orlov'],
      chain: [[46, 34], [46.3, 13.8], [33.8, 1.3], [31.3, -1.2], [26.3, -21.2], [21.3, -63.7], [16.3, -88.7], [11.3, -91.2], [8.8, -103.7], [-11.2, -121.2], [-21, -144], [-21.2, -248.7], [-4, -261], [-28.7, -458.7], [-34, -466], [-26.2, -471.2], [-19, -651], [-19, -741], [-19, -906]],
      marks: [0, 10, 12, 14, 16, 17, 18],
      vroute: [[46, 34], [11.3, 31.3], [-3.7, 28.8], [-18.7, -126.2], [-18.7, -141.2], [-21, -144], [-18.7, -133.7], [-23.7, -126.2], [-38.7, -128.7], [-131.2, -226.2], [-128.7, -248.7], [-108.7, -258.7], [-4, -261], [-36.2, -456.2], [-36, -464], [-26.2, -468.7], [-19, -651], [-19, -741]],
      vdep: [[46, 34], [-19, -701]],
      bounds: [-215, 255, -975, 95], sky: 'dawn'
    },
    18: {
      X: 200000, title: 'Varnholt · Martillo de Nieve',
      names: ['Cota 214', 'Granja de Borgoña', 'Puerta Sur', 'Fábrica de Municiones', 'Ciudadela'],
      bases: ['Claro de Dravik', 'Orilla norte'],
      chain: [[1, 39], [26.3, -113.7], [68.8, -156.2], [93.8, -156.2], [93.8, -161.2], [-35, -160], [-35, -182], [1.3, -186.2], [1.3, -193.7], [71, -251], [-61.2, -343.7], [-63.7, -361.2], [-59, -364], [-58, -377.5], [-50, -378.7], [-50, -382.5], [-52, -401], [-3, -399], [-3, -440], [-16.2, -448.7], [1, -556], [6.3, -626.2], [16.3, -641.2], [51.3, -653.7], [76.3, -653.7], [101.3, -678.7], [101.3, -686.2], [106, -691], [108.8, -703.7], [61.3, -721.2], [3.8, -721.2], [-1, -761], [1, -886]],
      marks: [0, 9, 12, 19, 27, 31, 32],   /* v50.10: +2 nodos (vado de x=-35 en la barrera de z=-172), +1 (brecha de x=-50 en el muro de z=-380) y +3 (rodeo del edificio de z=-408 y del muro de z=-450); validado con resolve() tramo a tramo */
      vroute: [[1, 39], [23.8, -108.7], [58.8, -146.2], [63.8, -153.7], [93.8, -153.7], [93.8, -161.2], [-35, -160], [-35, -182], [1.3, -186.2], [1.3, -193.7], [71, -251], [-61.2, -343.7], [-63.7, -361.2], [-59, -364], [-68.7, -361.2], [-78.7, -361.2], [-81.2, -366.2], [-86.2, -366.2], [-86.2, -383.7], [-66.2, -396.2], [-48.7, -421.2], [-16.2, -448.7], [1, -556], [6.3, -603.7], [43.8, -606.2], [61.3, -621.2], [61.3, -646.2], [83.8, -661.2], [101.3, -678.7], [106.3, -681.2], [106, -691], [108.8, -701.2], [108.8, -706.2], [58.8, -721.2], [3.8, -721.2], [-1, -761]],
      vdep: [[1, 39], [3.8, -721.2]],
      bounds: [-315, 315, -915, 118], sky: 'morning'
    }
  };
  const LET = ['A', 'B', 'C', 'D', 'E'];
  const FAC = ['volskaya', 'veyrn'];
  const FNAME = ['Volkskaya', 'Veyrn'];
  const COL = ['#62b873', '#d4523f', '#a6a6a0'];
  const COLH = [0x62b873, 0xd4523f, 0xa6a6a0];
  const FR_R = 12;            // radio de captura (m)
  const TK0 = 300;            // tickets iniciales
  const BLEED = 0.2;          // tickets/s por bandera de diferencia
  const VEH_RESP = 90;        // s
  const SIZES = [8, 12, 20, 32];

  /* ------------------------------------------------------------------ clases (v50.12: todas las armas, por rol y por bando)
     Ids estables (assault, support, medic, recon, at, zapador, cabo, teniente, fusilero): los guardados y el menú viejo siguen valiendo.
     Cada clase tiene variantes de cargamento por bando (CLS[id].f[bando].v[i]); el bando se lee de S.pt (0 Volskaya, 1 Veyrn).
     Ranuras del jugador: rifle, smg, lmg (nueva, V-MG 19 / ametralladora ligera Volsk), revolver, atrifle (AT-18), sword (sable), gewehr (G-88, sólo Veyrn). */
  const WNB = [
    { rifle: 'FUSIL VOLSK M11 · 7,62', smg: 'SUBFUSIL SORVIN M21', lmg: 'AMETRALLADORA LIGERA VOLSK LM-21', revolver: 'REVÓLVER KARSK M95', atrifle: 'FUSIL AT-18 · 13,2', sword: 'SABLE DE OFICIAL' },
    { rifle: 'FUSIL VEYRN V98 · 9×56 R', smg: 'SUBFUSIL STURM V22K «VARNHOLT»', lmg: 'V-MG 19 «KARSK»', revolver: 'PISTOLA V-08', atrifle: 'FUSIL AT-18 · 13,2', sword: 'SABLE DE OFICIAL', gewehr: 'FUSIL VEYRN G-88 · 7,92' }
  ];
  const WN = WNB[0];                                    // compat: nombres de Volskaya
  /* nombres cortos para la descripción */
  const SN = [
    { rifle: 'Fusil Volsk M11 · 7,62', smg: 'Subfusil Sorvin M21', lmg: 'Ametralladora ligera Volsk LM-21', revolver: 'Revólver Karsk M95', atrifle: 'Fusil antitanque AT-18 · 13,2', sword: 'Sable de caballería' },
    { rifle: 'Fusil Veyrn V98 · 9×56 R', smg: 'Subfusil Sturm V22K «Varnholt»', lmg: 'V-MG 19 «Karsk»', revolver: 'Pistola V-08', atrifle: 'Fusil antitanque AT-18 · 13,2', sword: 'Sable de caballería', gewehr: 'Fusil Veyrn G-88 · 7,92' }
  ];
  const V = (n, arm, gren, ex) => Object.assign({ n, arm, gren }, ex || {});
  const CLS = {
    assault: { n: 'Asalto', role: 'asalto', f: [
      { txt: 'Infantería de asalto de la República: subfusil y granadas para entrar en las posiciones.', v: [V('Subfusil', ['smg', 'revolver'], 4), V('Granadero de asalto', ['smg', 'revolver'], 6)] },
      { txt: 'Tropa de asalto del Imperio: Sturm V22K de culata plegable y granadas.', v: [V('Subfusil', ['smg', 'revolver'], 4), V('Granadero de asalto', ['smg', 'revolver'], 6)] }] },
    support: { n: 'Ametrallador', role: 'apoyo', f: [
      { txt: 'Apoyo de fuego del pelotón: ametralladora ligera de cargador, con reserva grande.', v: [V('Ametralladora ligera', ['lmg', 'revolver'], 2, { lmgRes: 210 }), V('Apoyo con subfusil', ['smg', 'revolver'], 2, { smgRes: 450 })] },
      { txt: 'Apoyo de fuego del pelotón: V-MG 19 «Karsk», fusil ametrallador de cargador de 26.', v: [V('V-MG 19', ['lmg', 'revolver'], 2, { lmgRes: 156 }), V('Apoyo con subfusil', ['smg', 'revolver'], 2, { smgRes: 450 })] }] },
    medic: { n: 'Médico', role: 'sanidad', heal: 1, f: [
      { txt: 'Sanitario de la República: cura a los aliados cercanos y a vos, de a poco.', v: [V('Subfusil', ['revolver', 'smg'], 2), V('Fusil', ['revolver', 'rifle'], 2)] },
      { txt: 'Sanitario del Imperio: cura a los aliados cercanos y a vos, de a poco.', v: [V('Subfusil', ['revolver', 'smg'], 2), V('Fusil', ['revolver', 'rifle'], 2)] }] },
    recon: { n: 'Tirador', role: 'tirador', f: [
      { txt: 'Fusil de cerrojo con zoom para tirar de lejos; pocas granadas.', v: [V('Fusil de cerrojo', ['rifle', 'revolver'], 1)] },
      { txt: 'Fusil V98 con zoom para tirar de lejos; pocas granadas.', v: [V('Fusil de cerrojo', ['rifle', 'revolver'], 1), V('Tirador con G-88', ['gewehr', 'revolver'], 1)] }] },
    at: { n: 'Antitanque', role: 'antitanque', f: [
      { txt: 'Cazacarros: fusil antitanque AT-18 de 13,2 mm contra blindados y vehículos.', v: [V('AT-18 y revólver', ['atrifle', 'revolver'], 2), V('AT-18 y fusil', ['atrifle', 'rifle'], 1)] },
      { txt: 'Cazacarros: fusil antitanque AT-18 de 13,2 mm contra blindados y vehículos.', v: [V('AT-18 y pistola', ['atrifle', 'revolver'], 2), V('AT-18 y fusil', ['atrifle', 'rifle'], 1)] }] },
    zapador: { n: 'Zapador', role: 'zapa', f: [
      { txt: 'Pala de zapador: sacos terreros, trinchera y nido de MG con suministros limitados (se reponen en base y banderas propias).', v: [V('Carabina y pala', ['rifle', 'revolver'], 6, { wn: { rifle: 'CARABINA MA. 1909' }, sn: { rifle: 'Carabina Ma. 1909' } }), V('Subfusil y pala', ['smg', 'revolver'], 4)] },
      { txt: 'Pionero del Imperio: pala de zapador, sacos terreros, trinchera y nido de MG (se reponen en base y banderas propias).', v: [V('Carabina y pala', ['rifle', 'revolver'], 6, { wn: { rifle: 'CARABINA MA. 1909' }, sn: { rifle: 'Carabina Ma. 1909' } }), V('Subfusil y pala', ['smg', 'revolver'], 4)] }] },
    cabo: { n: 'Cabo', role: 'cabo', f: [
      { txt: 'Jefe de grupo: fusil y subfusil, 3 granadas.', v: [V('Fusil y subfusil', ['rifle', 'smg'], 3), V('Subfusil y revólver', ['smg', 'revolver'], 3)] },
      { txt: 'Jefe de grupo: fusil V98 y Sturm V22K, 3 granadas.', v: [V('Fusil y subfusil', ['rifle', 'smg'], 3), V('Subfusil y pistola', ['smg', 'revolver'], 3)] }] },
    teniente: { n: 'Oficial', role: 'oficial', f: [
      { txt: 'Oficial de la República: revólver y sable de caballería; el sable se saca en el asalto.', v: [V('Revólver y sable', ['revolver', 'sword'], 2), V('Oficial con subfusil', ['smg', 'revolver', 'sword'], 2)] },
      { txt: 'Oficial del Imperio: pistola V-08 y sable de caballería; el sable se saca en el asalto.', v: [V('Pistola y sable', ['revolver', 'sword'], 2), V('Oficial con subfusil', ['smg', 'revolver', 'sword'], 2)] }] },
    fusilero: { n: 'Fusilero', role: 'fusil', f: [
      { txt: 'Infantería de línea: fusil con bayoneta calada y revólver.', v: [V('Fusil con bayoneta', ['rifle', 'revolver'], 3)] },
      { txt: 'Infantería de línea: fusil V98 con bayoneta; la reserva usa el G-88 viejo.', v: [V('Fusil V98 con bayoneta', ['rifle', 'revolver'], 3), V('Reservista con G-88', ['gewehr', 'revolver'], 3)] }] }
  };
  /* ids nuevos (o escritos a mano) → ids de siempre */
  const CLS_ALIAS = { asalto: 'assault', ametrallador: 'support', apoyo: 'support', sanitario: 'medic', medico: 'medic', 'médico': 'medic', tirador: 'recon', reconocimiento: 'recon', antitanque: 'at', zapa: 'zapador', oficial: 'teniente', fusil: 'fusilero' };
  const clsId = k => CLS[k] ? k : (CLS_ALIAS[String(k || '').toLowerCase()] || null);
  /* clase resuelta para un bando (0/1) y un cargamento */
  function clsFor(id, team, lo) {
    id = clsId(id) || 'fusilero'; const C = CLS[id], t = team ? 1 : 0, F = C.f[t], vs = F.v, vi = Math.max(0, Math.min(vs.length - 1, lo | 0)), v = vs[vi], sn = SN[t];
    const wn = {}, sx = Object.assign({}, sn, v.sn); for (const k of v.arm) wn[k] = (v.wn && v.wn[k]) || WNB[t][k] || k;
    const armTxt = v.arm.map(k => sx[k] || k).join(' · ');
    return { id, n: C.n, role: C.role, heal: C.heal, arm: v.arm.slice(), gren: v.gren, smgRes: v.smgRes, lmgRes: v.lmgRes, vi, vn: vs.map(q => q.n), v, team: t, wn, sn: sx,
      desc: armTxt + ' · ' + v.gren + (v.gren === 1 ? ' granada · ' : ' granadas · ') + F.txt, txt: F.txt };
  }
  /* compat: CLS[id].arm / .gren / .desc (variante 0 de Volskaya) para los módulos viejos */
  for (const k in CLS) { const r = clsFor(k, 0, 0); CLS[k].arm = r.arm; CLS[k].gren = r.gren; CLS[k].desc = r.desc; if (r.smgRes) CLS[k].smgRes = r.smgRes; }
  /* armas de los bots: cadencia, ráfaga, daño, alcance, puntería, cargador, recarga */
  const BW = {
    rifle: { cd: 1.15, burst: 1, dmg: 30, pd: 13, rng: 85, acc: .62, mag: 5, rel: 2.8, snd: 'rifle', mv: 4.4 },
    assault: { cd: .16, burst: 4, dmg: 12, pd: 5, rng: 48, acc: .46, mag: 30, rel: 2.4, snd: 'ametralladora', mv: 4.8 },
    mg: { cd: .11, burst: 8, dmg: 13, pd: 6, rng: 80, acc: .36, mag: 48, rel: 3.6, snd: 'mg15', mv: 3.8 },
    officer: { cd: .95, burst: 1, dmg: 22, pd: 9, rng: 45, acc: .5, mag: 8, rel: 2.2, snd: 'pistola', mv: 4.5 }
  };

  /* ajuste por rol de los bots (se superpone a BW[kind]): el cazacarros pega fuerte y lento; el tirador llega más lejos y apunta mejor */
  const ROLE_BW = {
    at: { cd: 2.1, dmg: 52, rng: 95, acc: .5, mag: 5, rel: 3.4 },
    recon: { rng: 110, acc: .72, cd: 1.35 },
    medic: { dmg: 11, acc: .42 }
  };
  const bw = b => b.W || bw(b);

  /* ------------------------------------------------------------------ estado */
  let S = null;                 // estado de partida (null fuera de conquista)
  const v3a = new T.Vector3(), v3b = new T.Vector3(), v3m = new T.Vector3();
  const FRU = new T.Frustum(), M4 = new T.Matrix4(), SPH = new T.Sphere();
  const rnd = () => Math.random();
  const hyp = Math.hypot;
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const PERF = { n: 0, ms: 0, max: 0, tot: 0 };

  function lvFloor(lx, z) {
    try { return S.map === 17 ? (floor17(lx, z) || 0) : (floor18(lx, z) || 0); } catch (e) { return 0; }
  }

  /* ------------------------------------------------------------------ LOS propia (rejilla de cajas) */
  function buildLos() {
    const X = S.X, cell = 16, g = new Map();
    const add = (cx, cz, hw, hd, h) => {
      const x0 = Math.floor((cx - hw - X) / cell), x1 = Math.floor((cx + hw - X) / cell), z0 = Math.floor((cz - hd) / cell), z1 = Math.floor((cz + hd) / cell);
      const box = { x: cx, z: cz, hw, hd, h };
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = (i + 64) * 256 + (j + 96); let a = g.get(k); if (!a) g.set(k, a = []); a.push(box); }
    };
    for (const b of obstB) { if (b.po || b.step || b.h < 1.45 || (b.y0 || 0) > 1.2) continue; if (Math.abs(b.x - X) > 400 || b.z > 200 || b.z < -1100) continue; add(b.x, b.z, b.hw, b.hd, b.h); }
    for (const o of obst) { if (o.r < 1.2 || Math.abs(o.x - X) > 400) continue; add(o.x, o.z, o.r * .8, o.r * .8, 3); }
    S.losG = g;
  }
  /* true si hay línea de tiro libre a la altura de ojos (1,5 m) entre (x0,z0) y (x1,z1), mundo */
  function los(x0, z0, x1, z1) {
    const g = S.losG, X = S.X, dx = x1 - x0, dz = z1 - z0, L = hyp(dx, dz);
    if (L < 2.5) return true;
    const n = Math.ceil(L / .8);
    for (let i = 1; i < n; i++) {
      const t = i / n, x = x0 + dx * t, z = z0 + dz * t;
      const a = g.get((Math.floor((x - X) / 16) + 64) * 256 + (Math.floor(z / 16) + 96));
      if (a) for (let k = 0; k < a.length; k++) { const b = a[k]; if (Math.abs(x - b.x) < b.hw && Math.abs(z - b.z) < b.hd) return false; }
    }
    return true;
  }
  function frustumUpd() {
    cam.updateMatrixWorld();
    M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    FRU.setFromProjectionMatrix(M4);
  }
  /* un punto está oculto al jugador si queda fuera del frustum, o a >60 m y tapado */
  function hiddenFromPlayer(x, z) {
    if (S.dead) return true;
    v3a.set(x, lvFloor(x - S.X, z) + 1, z); SPH.center.copy(v3a); SPH.radius = 2.2;
    if (!FRU.intersectsSphere(SPH)) return true;
    const d = hyp(x - cam.position.x, z - cam.position.z);
    if (d > 60 && !los(cam.position.x, cam.position.z, x, z)) return true;
    return false;
  }

  /* ------------------------------------------------------------------ banderas 3D */
  const TEX = {};
  function letterTex(letter, col) {
    const k = letter + col; if (TEX[k]) return TEX[k];
    const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
    x.fillStyle = 'rgba(10,10,8,.65)'; x.beginPath(); x.arc(48, 48, 44, 0, 6.3); x.fill();
    x.lineWidth = 7; x.strokeStyle = col; x.beginPath(); x.arc(48, 48, 40, 0, 6.3); x.stroke();
    x.fillStyle = '#fff'; x.font = 'bold 54px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(letter, 48, 52);
    const t = new T.CanvasTexture(c); return TEX[k] = t;
  }
  function buildFlags() {
    const M = S.M, fl = [];
    for (let i = 0; i < 5; i++) {
      const c = M.chain[M.marks[i + 1]], wx = S.X + c[0], wz = c[1], y = lvFloor(c[0], c[1]);
      const f = { i, id: LET[i], name: M.names[i], lx: c[0], x: wx, z: wz, y, cap: i < 2 ? -1 : i > 2 ? 1 : 0, own: i < 2 ? 0 : i > 2 ? 1 : -1, n0: 0, n1: 0, disp: false, ci: M.marks[i + 1], pl: false };
      const grp = new T.Group(); grp.position.set(wx, y, wz); scene.add(grp);
      const q = PB(); pCyl(q, .09, .12, 9, 0x4a3a2a, 0, 4.5, 0, 0, 0, 0, 8); pCyl(q, .7, .9, .35, 0x6b6a62, 0, .17, 0, 0, 0, 0, 10); pCyl(q, .16, .16, .3, 0xc8a848, 0, 9.1, 0, 0, 0, 0, 8);
      pbMesh(q, grp);
      // colisión del mástil
      obstB.push({ x: wx, z: wz, hw: .45, hd: .45, h: 9 }); f.ob = obstB[obstB.length - 1];
      // paño: gris neutro + banderas de facción (flag38 si existe)
      const cloths = [null, null, null];
      try { if (typeof flag38 === 'function') { cloths[0] = flag38('volsk', { w: 2.6, h: 1.7, poleH: 9, pole: false }); cloths[1] = flag38('veyrn', { w: 2.6, h: 1.7, poleH: 9, pole: false }); } } catch (e) { cloths[0] = cloths[1] = null; }
      const mk = (k, col) => { const m = new T.Mesh(new T.PlaneGeometry(2.6, 1.7, 4, 3), new T.MeshLambertMaterial({ color: col, side: T.DoubleSide })); m.geometry.translate(1.3, 0, 0); m.position.set(.1, 8.1, 0); return m; };
      if (!cloths[0]) cloths[0] = mk(0, 0x3a7a4a); if (!cloths[1]) cloths[1] = mk(1, 0x8a2a22);
      cloths[2] = mk(2, 0x9a9a94);
      const pv = new T.Group(); grp.add(pv); for (const c3 of cloths) { c3.visible = false; pv.add(c3); }
      f.cloth = cloths; f.pv = pv; f.grp = grp;
      // aro de captura (solo si hay detalle) y etiqueta que se ve a través de todo
      if ((G.detail | 0) > 0) {
        const ring = new T.Mesh(new T.CylinderGeometry(FR_R, FR_R, 2.4, 28, 1, true), new T.MeshBasicMaterial({ color: 0xa6a6a0, transparent: true, opacity: .09, depthWrite: false, side: T.DoubleSide, fog: true }));
        ring.position.y = 1.2; grp.add(ring); f.ring = ring;
      }
      const sp = new T.Sprite(new T.SpriteMaterial({ map: letterTex(f.id, COL[2]), transparent: true, depthTest: false, depthWrite: false, fog: false }));
      sp.scale.set(3, 3, 1); sp.position.y = 12.5; sp.renderOrder = 999; grp.add(sp); f.sp = sp; f.spk = '';
      fl.push(f);
    }
    S.flags = fl;
    for (const f of fl) flagVis(f, true);
  }
  function flagVis(f, force) {
    const shown = f.own !== -1 ? f.own : (f.cap < -.001 ? 0 : f.cap > .001 ? 1 : 2);
    const col = f.own !== -1 ? f.own : 2;
    const h = f.own === -1 && Math.abs(f.cap) < .001 ? 0 : Math.abs(f.cap);
    if (force || f.shown !== shown) { for (let k = 0; k < 3; k++) f.cloth[k].visible = k === shown; f.shown = shown; }
    f.pv.position.y = -6.2 * (1 - cl(h, 0, 1)) - (shown === 2 ? 0 : 0);
    const key = f.id + col + (f.disp ? 'd' : '');
    if (f.spk !== key) { f.spk = key; f.sp.material.map = letterTex(f.id, f.disp ? '#ffd24a' : COL[col]); f.sp.material.needsUpdate = true; if (f.ring) f.ring.material.color.setHex(f.disp ? 0xffd24a : COLH[col]); }
  }

  /* ------------------------------------------------------------------ captura y tickets */
  function toast(txt, col) {
    const el = document.getElementById('cq_msg'); if (!el) return;
    el.textContent = txt; el.style.color = col || '#fff'; el.style.opacity = 1; clearTimeout(S.msgT);
    S.msgT = setTimeout(() => { el.style.opacity = 0; }, 2600);
  }
  function capture(dt) {
    const fl = S.flags, pp = P.g.position;
    for (const f of fl) { f.n0 = 0; f.n1 = 0; f.pl = false; }
    for (const b of S.bots) {
      if (b.dead) continue; const p = b.g.position;
      for (const f of fl) { const dx = p.x - f.x, dz = p.z - f.z; if (dx * dx + dz * dz < FR_R * FR_R) { if (b.team) f.n1++; else f.n0++; } }
    }
    for (const v of S.veh) {
      if (!v.v.alive || !v.v.on) continue; const p = v.v.g.position;
      for (const f of fl) { const dx = p.x - f.x, dz = p.z - f.z; if (dx * dx + dz * dz < FR_R * FR_R) { if (v.team) f.n1 += 2; else f.n0 += 2; } }
    }
    if (!S.dead) for (const f of fl) { if (hyp(pp.x - f.x, pp.z - f.z) < FR_R) { f.pl = true; if (S.pt) f.n1++; else f.n0++; } }
    let c0 = 0, c1 = 0;
    for (const f of fl) {
      const net = f.n0 - f.n1; f.disp = f.n0 > 0 && f.n1 > 0;
      if (net !== 0) {
        const dir = net > 0 ? -1 : 1, rate = (.05 + .04 * Math.min(6, Math.abs(net))) * S.capK;
        const old = f.cap; f.cap = cl(f.cap + dir * rate * dt, -1, 1);
        if (f.own === 0 && f.cap >= 0 && old < 0) { f.own = -1; ownerEvent(f, 0, -1); }
        else if (f.own === 1 && f.cap <= 0 && old > 0) { f.own = -1; ownerEvent(f, 1, -1); }
        if (f.own === -1) { if (f.cap <= -1) { f.own = 0; ownerEvent(f, -1, 0); } else if (f.cap >= 1) { f.own = 1; ownerEvent(f, -1, 1); } }
      }
      if (f.own === 0) c0++; else if (f.own === 1) c1++;
    }
    S.c0 = c0; S.c1 = c1;
    // sangrado de tickets al bando con menos banderas
    if (c0 !== c1) { const loser = c0 < c1 ? 0 : 1; S.tf[loser] -= BLEED * Math.abs(c0 - c1) * dt * S.capK; }
    // aviso al jugador
    let here = null; for (const f of fl) if (f.pl) { here = f; break; }
    S.here = here;
    if (here && here.own !== S.pt) { const mv = (S.pt ? 1 : -1) * (here.n1 - here.n0) > 0; const k = 'c' + here.id + (mv ? 1 : 0); if (S.lastCap !== k) { S.lastCap = k; if (mv) toast('Capturando ' + here.id, COL[S.pt]); } }
    else if (!here) S.lastCap = '';
    refreshTickets();
  }
  function ownerEvent(f, from, to) {
    S.sqRe = 1; flagVis(f);
    const pt = S.pt;
    if (to === pt) { toast('Bandera ' + f.id + ' capturada', COL[pt]); if (f.pl || S.lastPl === f.id) S.st.caps++; try { snd(660, .2, 'sine', .06); } catch (e) { } }
    else if (from === pt) { toast(f.id + ' perdida', '#ff9a6a'); }
    else if (to === -1 && from !== -1) toast(f.id + ' neutralizada', '#ffd24a');
    else if (to !== -1 && to !== pt) toast('Bandera ' + f.id + ' tomada por ' + FNAME[to], '#ffb08a');
    S.log.push({ t: +S.t.toFixed(1), f: f.id, from, to }); if (to !== -1) { S.st.capEv++; if (S.st.firstCap < 0) S.st.firstCap = +S.t.toFixed(1); }
    if (f.pl) S.lastPl = f.id;
  }

  /* ------------------------------------------------------------------ construcción de soldados (pool) */
  const KIT = {
    17: { 0: { rifle: 'rifle', assault: 'r11', mg: 'mg', officer: 'officer' }, 1: { rifle: 'rifle', assault: 'assault', mg: 'mg', officer: 'officer' } },
    18: { 0: { rifle: 'r12', assault: 'r12', mg: 'mg', officer: 'r12off' }, 1: { rifle: 'rifle', assault: 'storm', mg: 'mg', officer: 'officer' } }
  };
  const NAMES = [['Lask', 'Varo', 'Dren', 'Moss', 'Ketil', 'Brask', 'Pell', 'Rusk'], ['Hoth', 'Krael', 'Vorn', 'Dagr', 'Sive', 'Ulrik', 'Maren', 'Ost']];
  let uid = 0;
  /* kit de modelo por rol (volsk32/veyrn32): sanitario de Volskaya. El zapador no usa 'sapper'/'eng': esos kits le cuelgan la Ma. 1909 procedural (sin animación del soldado procedural) */
  const KIT_ROL = [{ medic: 'medic' }, {}];
  function dress(ent, team, kind, role) {
    const kk = (KIT_ROL[team] && KIT_ROL[team][role]) || KIT[S.map][team][kind] || 'rifle';
    try { if (team === 0) { if (typeof volsk32 === 'function') volsk32(ent, kk); } else if (typeof veyrn32 === 'function') veyrn32(ent, kk); } catch (e) { try { (team === 0 ? volsk32 : veyrn32)(ent, 'rifle'); } catch (e2) { } }
  }
  /* arma de 3.ª persona según el rol. El modelo sale de armas_3p (G_rifle = V98, G_stv = V22K, G_bar = VMG19, c96 = C10/22 + sable
     con PROCSOLD) y PROCSOLD fija su largo real. El AT-18 es la VMG19 estirada ×1,3 a lo largo (igual que el visor de clases). */
  function roleGun(b) {
    const u = b.g.userData, mR = u && u.mR, ent = b.ent; if (!mR) return;
    const cur = () => ent.rif && ent.rif.parent === mR ? ent.rif : mR.children[0];
    const put = m => { const old = cur(); if (old) mR.remove(old); mR.add(m); if (b.form === 'A') ent.rif = m; };
    try {
      if (b.role === 'at') {
        /* tanda 11: el AT-18 es su propio modelo (T-Gewehr, armas_3p 'at18'); mientras carga, y si falla, la VMG19 estirada ×1,3 */
        const A3 = window.ARMAS3P, estirar = () => { const gun = cur(); if (gun && !(gun.userData && gun.userData.arma3p === 'at18')) { gun.scale.y = (gun.scale.x || 1) * 1.3; gun.userData.psKy = 1.3; } };
        b.gun = 'at18';
        if (A3 && A3.extra && A3.crear) {
          const poner = () => { if (b.dead || !b.g || !b.g.userData.mR) return false; const m = A3.crear('at18'); if (!m) return false; const sc = cur(); if (sc) m.scale.copy(sc.scale).setY(sc.scale.x); put(m); if (window.ANIMSOLD && ANIMSOLD.rearmar && b.g.userData.animsold) ANIMSOLD.rearmar(b.g, m); return true; };
          if (!(A3.geo && A3.geo.at18 && poner())) { estirar(); A3.extra('at18').then(ok => { if (ok) poner(); }); }
        } else estirar();
      }   // psKy: PROCSOLD.escArma conserva el estiramiento (en los aliados lo perdía al vestir)
      else if (b.role === 'zapador' && typeof mkGun === 'function') { put(mkGun('carb')); b.gun = 'carabina'; }          // carabina (V98 al 85 %), como la Ma. 1909 del jugador
      else if (b.kind === 'officer' && b.form === 'E' && typeof mkGun === 'function') { put(mkGun('c96')); ent.wpn = 'p'; b.gun = 'pistola+sable'; }   // los oficiales enemigos (sp13 da fusil) llevan la pistola como los aliados
      else b.gun = b.kind === 'mg' ? 'lmg' : b.kind === 'assault' ? 'smg' : b.kind === 'officer' ? 'pistola+sable' : 'fusil';
    } catch (e) { console.warn('CQ roleGun', e); }
  }
  function mkBot(team, kind, x, z, role) {
    role = role || (kind === 'officer' ? 'teniente' : kind === 'mg' ? 'support' : kind === 'assault' ? 'assault' : 'fusilero');
    const W0 = Object.assign({}, BW[kind], ROLE_BW[role] || {});
    const ally = team === S.pt, b = { id: ++uid, team, kind, role, W: W0, ally, dead: false, hp: 100, sq: null, ci: 0, gi: 0, off: (rnd() - .5) * 5, mode: 'move', tgt: null, tgtT: 0, los: false, cd: 1 + rnd() * 1.5, mag: W0.mag, rel: 0, thk: rnd() * .3, acc: 0, respAt: 0, inv: 0, stk: 0, sx: 0, sz: 0, sT: 0, wx: 0, wz: 0, wT: 0, yaw: 0, lod: 0, vx: 0, vz: 0, lastHit: -9, sup: 0, br: null, retT: 0, retGi: undefined, res: 0, noAmmo: 0, rsrc: null, cv: null, cvT: 0, gn: 0, grCd: 0, fleeT: 0, thr: null, thrT: -9, grp: 0, fT: 0, arrived: false, strT: 0, strD: 1, push: 0, kills: 0, spd: 1 + (rnd() - .5) * .2 };
    if (ally) {
      const n = npc11(x, z, { name: NAMES[team][b.id % 8], coat: team ? 0x3a3f4a : 0x56604a, hat: 'helm', hatC: team ? 0x2a2c2e : 0x56604c, officer: kind === 'officer', f: team ? Math.PI : 0 });
      n.lv = -9; arm13(n, kind === 'mg' || role === 'at' ? 'lmg' : kind === 'assault' ? 'smg' : kind === 'officer' ? 'p' : 'r'); n.hp = n.max = 100; n.on = true; n.g.visible = true; n.sp = 3.6; n.act = 'idle'; n.cqb = b; n.kind17 = kind;
      dress(n, team, kind, role); b.ent = n; b.g = n.g; b.form = 'A';
    } else {
      const e = sp13(kind === 'mg' || role === 'at' ? 'bar' : kind === 'assault' ? 'stv' : 'mosin', x - X13, z, { role: kind === 'officer' ? 'off' : undefined });
      e.t13 = 'cq'; e.cq = 1; e.cqb = b; e.kind17 = kind; e.hp = e.max = 100; e.alert = 99; e.unaware = false; e.active = true; e.sp = 3.6;
      dress(e, team, kind, role); b.ent = e; b.g = e.g; b.form = 'E';
    }
    roleGun(b);
    try { if (kind !== 'mg' && role !== 'at' && typeof BAY50 !== 'undefined' && BAY50.mark) BAY50.mark(b.ent, true); } catch (e) { }
    b.g.userData.cqb = b; try { brainInit(b); } catch (e) { console.warn('CQ brain', e); }
    try { if (HK.alta) HK.alta(b); } catch (e) { console.warn('CQ doctrina', e); }
    return b;
  }

  function createArmies() {
    S.bots = []; S.sq = [[], []]; S.eb = [];
    const N = S.size, rc = [{ a: 0, r: 0 }, { a: 0, r: 0 }];
    for (let team = 0; team < 2; team++) {
      const nSq = Math.ceil(N / ((team === 0 && HK.tamEsc) || 6));
      for (let s = 0; s < nSq; s++) S.sq[team].push({ id: s, team, m: [], goal: -1, gT: rnd() * 4, ldr: null, contact: -99, grCd: 0, offT: -99 });
      for (let i = 0; i < N; i++) {
        const s = S.sq[team][i % nSq], rk = Math.floor(i / nSq), cmp = HK.compone ? HK.compone(team, rk, i) : null;
        const pos = cmp ? cmp.kind : i < nSq ? 'officer' : (i % 5 === 1 ? 'assault' : i % 5 === 3 ? 'mg' : 'rifle');
        const kind = pos;
        /* rol dentro del tipo: los de subfusil alternan asalto / zapador / sanitario; los de fusil, fusilero / tirador / antitanque */
        const role = cmp && cmp.role ? cmp.role : pos === 'officer' ? 'teniente' : pos === 'mg' ? 'support' : pos === 'assault' ? ['assault', 'medic', 'assault', 'assault'][(rc[team].a++ + team) % 4] : ['fusilero', 'recon', 'zapador', 'at', 'fusilero', 'recon', 'fusilero'][(rc[team].r++ + team * 2) % 7];
        const c = S.M.chain[S.M.marks[team ? 6 : 0]];
        const b = mkBot(team, kind, S.X + c[0], c[1], role);
        b.sq = s; s.m.push(b); if (kind === 'officer') s.ldr = b;
        S.bots.push(b);
        if (b.form === 'E') S.eb.push(b);
        // fuera de escena hasta el primer despliegue
        b.dead = true; b.respAt = 0; b.g.visible = false; if (b.form === 'E') { const k = enemies.indexOf(b.ent); if (k >= 0) enemies.splice(k, 1); } if (b.g.parent) scene.remove(b.g);
      }
    }
  }

  /* ------------------------------------------------------------------ despliegue de bots */
  function flagAt(team, ignoreVis) {  // puntos de aparición candidatos del bando
    const c = [];
    c.push({ id: 'base', ci: S.M.marks[team ? 6 : 0], pri: 0 });
    for (const f of S.flags) if (f.own === team && !(f.n0 && f.n1)) c.push({ id: f.id, ci: f.ci, pri: 1 });
    return c;
  }
  function pickSpawn(b) {
    const cands = flagAt(b.team);
    // el más cercano al objetivo del escuadrón (las banderas propias adelantan el frente)
    const goal = b.sq.goal >= 0 ? S.flags[b.sq.goal] : null;
    cands.sort((a, c) => {
      const pa = S.M.chain[a.ci], pc = S.M.chain[c.ci];
      const da = goal ? hyp(S.X + pa[0] - goal.x, pa[1] - goal.z) : 0, dc = goal ? hyp(S.X + pc[0] - goal.x, pc[1] - goal.z) : 0;
      return da - dc + (rnd() - .5) * 60;
    });
    for (const c of cands) {
      for (let tr = 0; tr < 5; tr++) {
        const n = S.M.chain[c.ci], a = rnd() * 6.283, r = 2 + rnd() * 8;
        const x = S.X + n[0] + Math.cos(a) * r, z = n[1] + Math.sin(a) * r;
        if (hiddenFromPlayer(x, z) && !blockedAt(x, z)) return { x, z, ci: c.ci };
      }
    }
    return null;
  }
  function blockedAt(x, z) {
    if (S.cg && boxH(x, z, .6) > 0) return true;   // v50.10: también cajas bajas (cajones, sacos): antes los bots podían nacer enterrados
    const g = S.losG.get((Math.floor((x - S.X) / 16) + 64) * 256 + (Math.floor(z / 16) + 96));
    if (g) for (const b of g) if (Math.abs(x - b.x) < b.hw + .6 && Math.abs(z - b.z) < b.hd + .6) return true;
    return false;
  }
  function placeBot(b, x, z, ci) {
    const g = b.g, e = b.ent;
    if (!g.parent) scene.add(g);
    g.visible = true; g.rotation.set(0, 0, 0); g.scale.setScalar(b.form === 'E' ? (e.s || 1) : 1);
    const u = g.userData; for (const k of ['aR', 'aL', 'eR', 'eL', 'l1', 'l2', 'k1', 'k2', 'hd']) if (u[k]) u[k].rotation.set(0, 0, 0);
    g.position.set(x, lvFloor(x - S.X, z), z);
    e.hp = e.max = 100; b.hp = 100; b.dead = false; b.tgt = null; b.mode = 'move'; b.mag = bw(b).mag; b.rel = 0; b.inv = 2.5; b.arrived = false; b.stk = 0; b.vx = b.vz = 0;
    b.off = (rnd() - .5) * 6; b.ci = b.pn = b.tn = ci; b.thk = rnd() * .3;
    cvRelease(b); b.sup = 0; b.fleeT = 0; b.retT = 0; b.retGi = undefined; if (b.br) { b.br.fear = 0; b.br.mor = 1; b.br.shock = 0; } ammoInit(b); b.gn = { officer: 1, assault: 2, rifle: 1, mg: 0 }[b.kind] | 0; b.grCd = 15 + rnd() * 20; b.grp = b.id & 1;
    if (b.form === 'E') { e.flash = 0; e.stun = 0; e.alert = 99; e.lastBy = null; e.vx = e.vz = 0; e.aim = 0; if (enemies.indexOf(e) < 0) enemies.push(e); } else { e.act = 'idle'; e.vx = e.vz = 0; }
    b.yaw = b.team ? Math.PI : 0; g.rotation.y = b.yaw;
    try { if (HK.respawn) HK.respawn(b); } catch (e) { }
    b.gi = b.sq.goal >= 0 ? S.M.marks[b.sq.goal + 1] : ci; b.ri = undefined; b.rOff = 0; b.rStk = 0; b.holdX = undefined;
    S.allyDirty = 1;
  }
  function deployInitial() {
    const M = S.M;
    // posiciones iniciales: cada bando reparte sus escuadras entre sus banderas (y la base)
    for (let team = 0; team < 2; team++) {
      const spots = [M.marks[team ? 6 : 0]]; for (const f of S.flags) if (f.own === team) spots.push(f.ci);
      let k = 0;
      for (const s of S.sq[team]) {
        const ci = spots[k++ % spots.length], n = M.chain[ci];
        for (const b of s.m) {
          for (let tr = 0; tr < 8; tr++) {
            const a = rnd() * 6.283, r = 3 + rnd() * 9, x = S.X + n[0] + Math.cos(a) * r, z = n[1] + Math.sin(a) * r;
            if (!blockedAt(x, z) && (hyp(x - P.g.position.x, z - P.g.position.z) > 50 || tr > 6)) { placeBot(b, x, z, ci); break; }
            if (tr === 7) placeBot(b, S.X + n[0], n[1], ci);
          }
        }
      }
    }
  }



  /* ------------------------------------------------------------------ CEREBRO AETHRION en los bots (BRAIN50 + binding AETH.v40.soldiers)
     Cada bot recibe su binding (personalidad: disciplina, agresión, tolerancia al estrés) y un estado de miedo/moral calculado con la
     misma fórmula que BRAIN50.emotion (supresión, heridas, bajas de escuadra, oficial caído, aislamiento, veteranía). Con BRAIN50.on = false
     (o RIF50.brain(false)) el miedo es 0 y todas las decisiones usan reglas fijas. */
  const brainOn = () => { try { return typeof BRAIN50 !== 'undefined' && !!BRAIN50 && !!BRAIN50.on; } catch (e) { return false; } };
  function brainInit(b) {
    let disc = NaN, agg = NaN, tol = NaN, bnd = null;
    try {
      const SO = window.AETH && AETH.v40 && AETH.v40.soldiers;
      if (SO && SO.bind) { bnd = SO.bind(b.ent, { side: b.ally ? 'ally' : 'enemy', type: b.ally ? 'soldado' : 'sol', level: S.map, name: b.ent.name || null }); const ps = bnd && bnd.brain && bnd.brain.personality; if (ps) { disc = ps.get('discipline'); agg = ps.get('aggression'); tol = ps.get('stressTolerance'); } }
    } catch (e) { }
    if (!(disc >= 0)) disc = .3 + (b.id * 37 % 100) / 200; if (!(agg >= 0)) agg = .25 + (b.id * 53 % 100) / 140; if (!(tol >= 0)) tol = .5;
    const vet = b.kind === 'officer' ? 2 : b.id % 3;
    disc = cl(disc * .7 + vet * .08 + (b.kind === 'officer' ? .12 : 0), 0, 1);
    b.br = { fear: 0, mor: 1, disc, agg, tol, vet, shock: 0, retCD: 0, panCD: 0, bnd, on: 0 };
  }
  function brainThink(b, dt) {
    const r = b.br; if (!r) return;
    if (!brainOn()) { if (r.on) { r.fear = 0; r.mor = 1; r.shock = 0; r.on = 0; if (b.retT > 0) b.retT = 0; } return; }
    r.on = 1;
    const sq = b.sq; let dead = 0, near = 0, lead = 0; const n = sq.m.length, p = b.g.position;
    for (let i = 0; i < n; i++) { const o = sq.m[i]; if (o === b) continue; if (o.dead) { dead++; continue; } if (hyp(o.g.position.x - p.x, o.g.position.z - p.z) < 18) { near++; } if (o === sq.ldr && hyp(o.g.position.x - p.x, o.g.position.z - p.z) < 22) lead = 1; }
    if (sq.ldr === b) lead = 1;
    const cas = dead / Math.max(1, n), iso = near === 0 ? 1 : 0, off = S.t - sq.offT < 12 ? 1 - (S.t - sq.offT) / 12 : 0, hpR = cl(b.ent.hp / 100, 0, 1);
    const Sx = Math.min(b.sup * 2.5, 3) * .26 + (1 - hpR) * .5 + cas * .7 + off * .4 + iso * .22 + (b.tgt && b.los && b.td < 10 ? .12 : 0) - lead * .1 + r.shock;
    const tg = cl(Sx * (1.3 - r.disc * .45 - r.tol * .25 - r.vet * .07), 0, 1);
    r.fear += (tg - r.fear) * Math.min(1, (tg > r.fear ? 1.6 : .1 * (1 + r.vet * .35)) * dt);
    r.mor = cl(1 - r.fear * .75 + r.disc * .12 + (lead ? .06 : -.06), 0, 1);
    r.shock = Math.max(0, r.shock - dt * .05); r.cas = cas; r.lead = lead; r.hpR = hpR; r.off = off;
    if (r.bnd) { r.bnd.fear = r.fear; r.bnd.morale = r.mor; if (r.bnd.view) { r.bnd.view.fear = +r.fear.toFixed(2); r.bnd.view.morale = +r.mor.toFixed(2); } }
    // duda: el miedo retrasa el disparo, la disciplina lo frena
    if (r.fear > .55 && b.tgt && b.los && rnd() < (r.fear - .5) * (1 - r.disc) * .9) { b.cd = Math.max(b.cd, .5 + rnd()); S.st.hes++; if (r.bnd) r.bnd.hesitations++; }
    if (b.retT > 0) return;
    // pánico
    if (r.fear > .8 && r.disc < .6 && r.vet <= 1 && S.t > r.panCD && rnd() < .35) {
      r.panCD = S.t + 12; S.st.panic++;
      if (b.cv) { b.cv.st = 'hide'; b.cv.t = 2.5 + rnd() * 2; } else brainRetreat(b, 3.5);
      return;
    }
    // repliegue por moral rota
    if (r.mor < .42 && (cas >= .34 || hpR < .4 || off > 0) && S.t > r.retCD && b.kind !== 'mg') { r.retCD = S.t + 22; S.st.retreats++; brainRetreat(b, 6 + rnd() * 3); }
  }
  function brainRetreat(b, dur) {
    cvRelease(b); b.cvT = 2; b.retT = dur; b.retGi = b.gi; b.gi = S.M.marks[b.team ? 6 : 0]; b.arrived = false; b.mode = 'move';
  }
  function brainRegroup(b) { b.retT = 0; if (b.retGi !== undefined) { b.gi = b.sq.goal >= 0 ? S.M.marks[b.sq.goal + 1] : b.retGi; b.arrived = false; S.st.regroups++; b.retGi = undefined; } }
  function brainShock(b) {   // baja en la escuadra: miedo para los cercanos; el oficial caído quita el mando
    const sq = b.sq, p = b.g.position; if (b === sq.ldr) sq.offT = S.t;
    for (const o of sq.m) { if (o === b || o.dead || !o.br) continue; const d = hyp(o.g.position.x - p.x, o.g.position.z - p.z); if (d < 25) { o.br.shock = Math.min(.5, o.br.shock + .25 * (1 - o.br.disc) * (1 - d / 25)); o.sup = Math.min(1.2, o.sup + .25); } }
    try { if (brainOn() && S.t - (S.shT || -9) > 4) { S.shT = S.t; const SO = window.AETH && AETH.v40 && AETH.v40.soldiers; if (SO && SO.shock) SO.shock(b.ally ? 'ally' : 'enemy', p, .6); } } catch (e) { }
  }

  /* ------------------------------------------------------------------ MUNICIÓN FINITA (equivalente RIF50 sobre bots; no pasan por AI33/fire30)
     Cargador y reserva por arma (cerrojo: peine de 5 y 45–75 de reserva según RIF50.cfg/diff), recarga, y reabastecimiento en banderas propias,
     base o cajas (RIF50.crates / N17.crates) cuando se quedan sin balas. */
  function ammoInit(b) {
    const W = bw(b); let res = { rifle: 60, assault: 150, mg: 240, officer: 32 }[b.kind];
    try { if (b.kind === 'rifle' && window.RIF50 && RIF50.cfg) { const d = (RIF50.diff && RIF50.diff[difficulty]) || { resE: 60, resA: 62 }; res = Math.round((RIF50.cfg.resMin + RIF50.cfg.resMax) / 2 * ((b.ally ? d.resA : d.resE) / 60)); } } catch (e) { }
    b.mag = W.mag; b.res = res; b.res0 = res; b.noAmmo = 0; b.rsrc = null;
  }
  function supplyPoint(b) {
    const p = b.g.position; let best = null, bd = 1e9;
    const cand = []; const bn = S.M.chain[S.M.marks[b.team ? 6 : 0]]; cand.push([S.X + bn[0], bn[1], null]);
    for (const f of S.flags) if (f.own === b.team && !(f.n0 && f.n1)) cand.push([f.x, f.z, null]);
    try { const cr = (window.RIF50 && RIF50.crates && RIF50.crates.length ? RIF50.crates : (typeof N17 !== 'undefined' && N17.crates) || []); for (const c of cr) { if (c.cq === undefined) c.cq = 240; if (c.cq > 0 && c.x !== undefined) cand.push([c.x, c.z, c]); } } catch (e) { }
    for (const c of cand) { const d = hyp(c[0] - p.x, c[1] - p.z); if (d < bd) { bd = d; best = c; } }
    return best;
  }

  /* ------------------------------------------------------------------ COBERTURAS puntuadas y reservadas */
  const CELL = 8, hk = (x, z) => (Math.floor((x - S.X) / CELL) + 128) * 1024 + (Math.floor(z / CELL) + 160);
  function boxH(x, z, m) {        // altura de la caja más alta que contiene (x,z) con margen m (0 si libre)
    const g = S.cg.get((Math.floor((x - S.X) / 16) + 64) * 256 + (Math.floor(z / 16) + 96)); let h = 0;
    if (g) for (let i = 0; i < g.length; i++) { const b = g[i]; if (Math.abs(x - b.x) < b.hw + m && Math.abs(z - b.z) < b.hd + m && b.h > h) h = b.h; }
    return h;
  }
  function buildCover() {
    const X = S.X, cg = new Map(), pts = [], boxes = [];
    const add = (b) => {
      const x0 = Math.floor((b.x - b.hw - X) / 16), x1 = Math.floor((b.x + b.hw - X) / 16), z0 = Math.floor((b.z - b.hd) / 16), z1 = Math.floor((b.z + b.hd) / 16);
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = (i + 64) * 256 + (j + 96); let a = cg.get(k); if (!a) cg.set(k, a = []); a.push(b); }
    };
    for (const b of obstB) { if (b.step || (b.y0 || 0) > 1.2 || b.h < .6 || Math.abs(b.x - X) > 400 || b.z > 200 || b.z < -1100) continue; if (b.hw < .5 && b.hd < .5 && b.h > 6) continue; add(b); if (b.h >= .8 && b.h <= 6 && b.hw < 14 && b.hd < 14) boxes.push(b); }
    S.cg = cg;
    const grid = new Map(); S.cov = { grid, pts };
    const put = (b, hx, hz, nx, nz, px, pz, hi) => {
      if (boxH(hx, hz, .45) > 0) return;                        // el punto cae dentro de otra caja
      const p = { x: hx, z: hz, px, pz, nx, nz, h: b.h, hi, res: 0, resT: 0, bad: 0, box: b }; pts.push(p);
      const k = hk(hx, hz); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(p);
    };
    for (const b of boxes) {
      const hi = b.h >= 1.45, off = .85;
      for (let side = 0; side < 4; side++) {
        const ax = side < 2, sg = side & 1 ? 1 : -1, L = (ax ? b.hd : b.hw) * 2, n = Math.max(1, Math.min(6, Math.floor(L / 4)));
        for (let i = 0; i < n; i++) {
          const u = hi ? (i & 1 ? 1 : -1) * Math.max(0, (ax ? b.hd : b.hw) - .9) * (n > 1 ? 1 : 1) : ((i + .5) / n - .5) * L;   // alto: puntas (esquinas); bajo: a lo largo
          if (hi && i > 1) break;
          const hx = ax ? b.x + sg * (b.hw + off) : b.x + u, hz = ax ? b.z + u : b.z + sg * (b.hd + off);
          const nx = ax ? sg : 0, nz = ax ? 0 : sg;
          let px = hx, pz = hz;
          if (hi) { const sgn = Math.sign(u) || 1; px = ax ? hx : hx + sgn * 1.7; pz = ax ? hz + sgn * 1.7 : hz; }
          put(b, hx, hz, nx, nz, px, pz, hi);
        }
      }
    }
    S.cov.n = pts.length;
  }
  /* v52 · coberturas dinámicas (obras de los zapadores): registra una caja baja y sus puntos de cobertura; devuelve un manejador */
  function addCoverBox(b) {
    if (!S || !S.cov || !S.cg) return null;
    const X = S.X, h = { b, pts: [], keys: [] };
    const x0 = Math.floor((b.x - b.hw - X) / 16), x1 = Math.floor((b.x + b.hw - X) / 16), z0 = Math.floor((b.z - b.hd) / 16), z1 = Math.floor((b.z + b.hd) / 16);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = (i + 64) * 256 + (j + 96); let a = S.cg.get(k); if (!a) S.cg.set(k, a = []); a.push(b); h.keys.push(k); }
    for (let side = 0; side < 4; side++) {
      const ax = side < 2, sg = side & 1 ? 1 : -1, L = (ax ? b.hd : b.hw) * 2, n = Math.max(1, Math.min(6, Math.floor(L / 4)));
      for (let i = 0; i < n; i++) {
        const u = ((i + .5) / n - .5) * L, hx = ax ? b.x + sg * (b.hw + .85) : b.x + u, hz = ax ? b.z + u : b.z + sg * (b.hd + .85);
        if (boxH(hx, hz, .45) > 0) continue;
        const nx = ax ? sg : 0, nz = ax ? 0 : sg, p = { x: hx, z: hz, px: hx, pz: hz, nx, nz, h: b.h, hi: false, res: 0, resT: 0, bad: 0, box: b };
        S.cov.pts.push(p); const k = hk(hx, hz); let a = S.cov.grid.get(k); if (!a) S.cov.grid.set(k, a = []); a.push(p); h.pts.push(p);
      }
    }
    S.cov.n = S.cov.pts.length; return h;
  }
  function dropCoverBox(h) {
    if (!h || !S || !S.cov) return;
    for (const p of h.pts) { p.bad = 1e12; const k = hk(p.x, p.z), a = S.cov.grid.get(k); if (a) { const i = a.indexOf(p); if (i >= 0) a.splice(i, 1); } const j = S.cov.pts.indexOf(p); if (j >= 0) S.cov.pts.splice(j, 1); }
    for (const k of h.keys) { const a = S.cg.get(k); if (a) { const i = a.indexOf(h.b); if (i >= 0) a.splice(i, 1); } }
    h.pts.length = 0; S.cov.n = S.cov.pts.length;
  }
  function rayClear(x0, z0, x1, z1, m) {
    const L = hyp(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / .7));
    for (let i = 1; i < n; i++) { const t = i / n; if (boxH(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, m) > 0) return false; }
    return true;
  }
  function cvRelease(b) { if (b.cv) { if (b.cv.p && b.cv.p.res === b.id) b.cv.p.res = 0; b.cv = null; } }
  /* mejor cobertura frente a una amenaza en (tx,tz). adv: busca avanzar (más cerca del enemigo) */
  function findCover(b, tx, tz, adv) {
    if (!S.cov) return null;
    const p0 = b.g.position, W = bw(b), R = adv ? 24 : 17, c0 = Math.floor((p0.x - S.X - R) / CELL), c1 = Math.floor((p0.x - S.X + R) / CELL), r0 = Math.floor((p0.z - R) / CELL), r1 = Math.floor((p0.z + R) / CELL);
    const dT0 = hyp(tx - p0.x, tz - p0.z);
    let best = null, bs = -9;
    for (let i = c0; i <= c1; i++) for (let j = r0; j <= r1; j++) {
      const a = S.cov.grid.get((i + 128) * 1024 + (j + 160)); if (!a) continue;
      for (let k = 0; k < a.length; k++) {
        const p = a[k]; if ((p.res && p.res !== b.id && S.t < p.resT) || p.bad > S.t) continue;
        const dx = tx - p.x, dz = tz - p.z, dT = hyp(dx, dz); if (dT < (adv ? 12 : 8) || dT > W.rng * .9) continue;
        const sh = -(p.nx * dx + p.nz * dz) / dT;            // >0: la amenaza está del otro lado de la caja
        if (sh < .35) continue;
        const d = hyp(p.x - p0.x, p.z - p0.z); if (d > R || (adv && d < 5)) continue;
        let sc = 2.2 * sh - d * .1 + (p.hi ? .3 : .6);
        if (adv) { sc += (dT0 - dT) * .18; if (dT0 - dT < 3) continue; }
        if (HK.pref) sc += HK.pref(b, p);
        sc += rnd() * .35;
        if (sc > bs) { bs = sc; best = p; }
      }
    }
    return best;
  }
  function cvTake(b, p, tx, tz, adv) {
    cvRelease(b); p.res = b.id; p.resT = S.t + 30;
    b.cv = { p, st: 'go', t: 0, tx, tz, peeks: 0, nolos: 0, fail: 0, born: S.t, bound: adv ? 1 : 0, ax: p.x, az: p.z };
    S.st.cvTaken++; if (adv) S.st.cvBounds++;
  }
  function cvThink(b) {
    if (b.lod === 2 && ((S.fr + b.id) & 1)) return;
    const W = bw(b), cv = b.cv;
    if (cv) {
      // soltar: sin enemigos hace rato, o el enemigo ya está encima
      if (!b.tgt) { cv.idle = (cv.idle || 0) + .25; if (cv.idle > 7) { cvRelease(b); b.cvT = 2; return; } } else cv.idle = 0;
      if (b.tgt && b.td < 6) { cvRelease(b); b.cvT = 4; return; }
      if (S.t - cv.born > 38) { cvRelease(b); b.cvT = 1; return; }
      // fuego y maniobra: el grupo que toca avanza a la siguiente cobertura mientras el otro cubre
      const sq = b.sq, ph = (Math.floor(S.t / 7) & 1);
      if (cv.st !== 'go' && b.tgt && S.t - sq.contact < 5 && ph === b.grp && cv.peeks >= 2 && b.td > 15 && S.cvN < S.cvMax && b.cvT <= 0) {
        if (b.br && b.br.on) {   // cerebro: ante la orden de avanzar, el asustado o indisciplinado duda o se niega
          const comply = cl(b.br.disc * (1 - b.br.fear * .7) + .25 + b.br.agg * .2, 0, 1);
          if (rnd() > comply) { b.cvT = 5; S.st.refuse++; return; }
        }
        S.cvN++; const q = b.tgt === 'P' ? P.g.position : b.tgt.g.position, np = findCover(b, q.x, q.z, true);
        if (np) { cvTake(b, np, q.x, q.z, true); return; } else b.cvT = 3;
      }
      if (b.tgt) { const q = b.tgt === 'P' ? P.g.position : b.tgt.g.position; cv.tx = q.x; cv.tz = q.z; }
      return;
    }
    if (b.cvT > 0 || b.fleeT > 0) return;
    const hot = b.tgt && b.los && b.td >= 9 && b.td < W.rng * .95;
    const sup = b.sup > (b.br && b.br.on ? .3 - b.br.fear * .15 : .3) && S.t - b.thrT < 4;
    if ((hot || sup) && S.cvN < S.cvMax) {
      S.cvN++; S.st.cvSearch++;
      const tx = sup && !hot ? b.thr.x : (b.tgt === 'P' ? P.g.position.x : b.tgt.g.position.x), tz = sup && !hot ? b.thr.z : (b.tgt === 'P' ? P.g.position.z : b.tgt.g.position.z);
      const p = findCover(b, tx, tz, false);
      if (p) { cvTake(b, p, tx, tz, false); if (sup) S.st.cvSup++; } else { b.cvT = 2.5; S.st.cvFail++; }
    }
  }
  function cvMove(b, dt, sp) {   // devuelve true si se mueve
    const p = b.g.position, cv = b.cv, c = cv.p;
    cv.t -= dt;
    b.face = Math.atan2(cv.tx - p.x, cv.tz - p.z);
    if (cv.st === 'go') {
      const d = stepTo(b, c.x, c.z, sp * 1.12, dt);
      b.face = Math.atan2(c.x - p.x, c.z - p.z);
      if (d < .8) { cv.st = 'hide'; cv.t = .7 + rnd() * 1.2 + b.sup * 1.5; b.vx = b.vz = 0; S.st.cvArr++; b.face = Math.atan2(cv.tx - p.x, cv.tz - p.z); return false; }
      b.acc += dt; if (b.acc > 1.4) { b.acc = 0; const mx = hyp(p.x - (b.lx || 0), p.z - (b.lz || 0)); b.lx = p.x; b.lz = p.z; if (mx < .35 * sp) { cv.fail++; S.st.cvStuck++; if (cv.fail >= 2) { c.bad = S.t + 40; cvRelease(b); b.cvT = 3; } } }
      return true;
    }
    if (cv.st === 'hide') {
      b.vx = b.vz = 0; if (hyp(c.x - p.x, c.z - p.z) > .3) stepTo(b, c.x, c.z, 2.5, dt);
      if (cv.t <= 0 && b.sup < .25) { cv.st = 'peek'; cv.t = 1.1 + rnd() * 1.6; S.st.peeks++; cv.sh = 0; }
      return false;
    }
    // asomarse: baja = se pone de pie; alta = da un paso a la esquina
    b.vx = b.vz = 0;
    if (c.hi) stepTo(b, c.px, c.pz, 2.6, dt);
    if (cv.t <= 0 || b.sup > .55) { cv.st = 'hide'; cv.t = .9 + rnd() * 1.5; cv.peeks++; if (!b.los) { cv.nolos++; if (cv.nolos >= 3) { c.bad = S.t + 30; cvRelease(b); b.cvT = 2; } } else cv.nolos = 0; }
    return c.hi && hyp(c.px - p.x, c.pz - p.z) > .3;
  }

  /* ------------------------------------------------------------------ GRANADAS de los bots */
  const GRAV = 18;
  function mkGren() { const m = new T.Mesh(new T.SphereGeometry(.15, 8, 6), new T.MeshLambertMaterial({ color: 0x2a3a1a, emissive: 0x0a1204 })); m.visible = false; scene.add(m); return m; }
  function clusterAround(b, q) {
    let n = 0; for (const o of S.bots) if (!o.dead && o.team !== b.team && hyp(o.g.position.x - q.x, o.g.position.z - q.z) < 4.5) n++;
    if (S.pt !== b.team && !S.dead && hyp(P.g.position.x - q.x, P.g.position.z - q.z) < 4.5) n++;
    return n;
  }
  function friendlyNear(b, x, z, r) {
    for (const o of S.bots) if (!o.dead && o.team === b.team && hyp(o.g.position.x - x, o.g.position.z - z) < r) return true;
    if (S.pt === b.team && !S.dead && hyp(P.g.position.x - x, P.g.position.z - z) < r) return true;
    return false;
  }
  function tryGrenade(b) {
    if (b.gn <= 0 || b.grCd > 0 || b.sq.grCd > 0 || !b.tgt || b.fleeT > 0 || (b.cv && b.cv.st === 'go')) return;
    const p = b.g.position, tg = b.tgt, q = tg === 'P' ? P.g.position : tg.g.position, d = hyp(q.x - p.x, q.z - p.z);
    S.st.grD++; if (d < 10 || d > 30) return;
    S.st.grW++;
    const n = clusterAround(b, q), entr = tg !== 'P' && tg.cv && tg.cv.st !== 'go';
    if (n < 2 && !entr) return;
    S.st.grC++;
    if (!S.grLast) S.grLast = [-99, -99];
    if (S.t - S.grLast[b.team] < 55) return;   // v50.10: separación por bando (las granadas llegaron a ser el 39 % de las bajas)
    if (b.br && b.br.on) { if (b.br.fear > .75 || rnd() > .15 + b.br.agg * .55) { b.grCd = 6 + rnd() * 8; return; } } else if (rnd() > .4) { b.grCd = 6 + rnd() * 8; return; }   // cerebro: la agresión decide; el pánico impide; si no tira, espera antes de reintentar
    if (friendlyNear(b, q.x, q.z, 8.5)) { S.st.grF++; return; }
    const T0 = cl(.9 + d * .045, 1.1, 2.3), ox = p.x, oy = p.y + 1.5, oz = p.z;
    const ex = q.x + (rnd() - .5) * d * .1, ez = q.z + (rnd() - .5) * d * .1, ey = lvFloor(ex - S.X, ez) + .15;
    const vx = (ex - ox) / T0, vz = (ez - oz) / T0, vy = (ey - oy + .5 * GRAV * T0 * T0) / T0;
    for (let i = 1; i < 9; i++) { const t = i / 9 * T0, x = ox + vx * t, z = oz + vz * t, y = oy + vy * t - .5 * GRAV * t * t; if (i < 8 && boxH(x, z, .1) > y - .1) { b.grCd = 4; return; } }   // el arco choca con un muro
    S.gr.push({ x: ox, y: oy, z: oz, vx, vy, vz, fuse: T0 + .25, team: b.team, by: b, m: null, tr: 0 }); S.grLast[b.team] = S.t;
    b.gn--; b.grCd = 55 + rnd() * 35; b.sq.grCd = 30 + rnd() * 16;   /* v50.10: antes 28-46 / 14-22 s; las granadas hacían ~39 % de las bajas en el 18 (meta ≤ 25 %) */ b.cd = Math.max(b.cd, 1); S.st.gren++;
    if (b.form === 'E') b.ent.aim = .6;
    // aviso al jugador si cae cerca
    if (b.team !== S.pt && !S.dead && hyp(ex - P.g.position.x, ez - P.g.position.z) < 18) {
      const rel = (((Math.atan2(-(ex - P.g.position.x), -(ez - P.g.position.z)) - yaw) + 9.4248) % 6.2832) - 3.1416;   // 0 = al frente
      const arrow = Math.abs(rel) < .8 ? '↑' : Math.abs(rel) > 2.3 ? '↓' : rel > 0 ? '←' : '→';
      toast('¡GRANADA! ' + arrow, '#ff7a4a'); S.st.grWarn++; try { snd(260, .12, 'square', .06); } catch (e) { }
    }
  }
  function grUpd(dt) {
    for (let i = S.gr.length - 1; i >= 0; i--) {
      const g = S.gr[i]; g.fuse -= dt;
      g.vy -= GRAV * dt;
      const nx = g.x + g.vx * dt, nz = g.z + g.vz * dt, ny = g.y + g.vy * dt;
      if (boxH(nx, nz, .1) > ny) { g.vx *= -.35; g.vz *= -.35; } else { g.x = nx; g.z = nz; }
      g.y = ny; const fy = lvFloor(g.x - S.X, g.z) + .12;
      if (g.y < fy) { g.y = fy; g.vy *= -.35; g.vx *= .6; g.vz *= .6; }
      const dc = hyp(g.x - cam.position.x, g.z - cam.position.z);
      if (dc < 140) {
        if (!g.m) { g.m = S.grPool.pop() || mkGren(); }
        g.m.visible = true; g.m.position.set(g.x, g.y, g.z); g.m.rotation.x += dt * 8;
        g.tr -= dt; if (g.tr <= 0 && dc < 90) { g.tr = .07; try { smoke(g.x, g.y, g.z, .3, .55, 0xd8d8d0, .1, .28); } catch (e) { } }
      } else if (g.m) { g.m.visible = false; }
      // los bots cercanos huyen de la granada
      if (g.fuse > .4 && g.fuse < 1.8) for (const b of S.bots) { if (b.dead || b.fleeT > 0 || b.lod === 2) continue; const bp = b.g.position, d = hyp(bp.x - g.x, bp.z - g.z); if (d < 6) { b.fleeT = 1.3; b.fx = bp.x - g.x; b.fz = bp.z - g.z; } }
      if (g.fuse <= 0) { gExplode(g); if (g.m) { g.m.visible = false; S.grPool.push(g.m); } S.gr.splice(i, 1); }
    }
  }
  function gExplode(g) {
    const pos = new T.Vector3(g.x, g.y + .1, g.z), dp = hyp(g.x - P.g.position.x, g.z - P.g.position.z);
    const friendly = g.team === S.pt || S.dead, pinv = P.inv; let hp0 = P.hp;
    const saved = enemies.slice(); enemies.length = 0;   // el daño a bots lo aplico yo, con equipos
    if (friendly) P.inv = 1e9;
    try {
      if (dp < 60) boom(pos);
      else { burst(g.x, g.y, g.z, 0xff6600, 10, .7, 8); smoke(g.x, g.y + 1, g.z, 3, 2, 0x4a4640, 1, .5); try { expSnd(g.x, g.z, .8); } catch (e) { } }
    } catch (e) { console.warn('CQ gren boom', e); }
    finally { for (const e of saved) enemies.push(e); if (friendly) P.inv = pinv; }
    try { if (typeof sbHit === 'function') sbHit(g.x, g.z, 2.2); } catch (e) { }
    if (!friendly && P.hp < hp0) S.st.grHitP++;
    for (const o of S.bots) {
      if (o.dead || o.team === g.team) continue;
      const d = hyp(o.g.position.x - g.x, o.g.position.z - g.z); if (d >= 7.5 || o.inv > 0) continue;
      let k = 1; if (o.cv && o.cv.st === 'hide' && o.cv.p) k = .55;   // la cobertura baja amortigua
      dmgBot(o, 115 * (1 - d / 7.5 * .6) * k, g.by);   /* v50.10: 130 → 115 (letal a ≤1,5 m en vez de ≤2,8 m) */ o.sup = 1; if (o.dead) S.st.grKills++; else S.st.grHurt++;
    }
  }

  /* ------------------------------------------------------------------ IA de escuadras y bots */
  function pickGoal(sq) {
    const team = sq.team, fl = S.flags;
    let l = sq.ldr && !sq.ldr.dead ? sq.ldr : null; if (!l) for (const m of sq.m) if (!m.dead) { l = m; break; }
    const px = l ? l.g.position.x : S.X, pz = l ? l.g.position.z : 0;
    let best = -1, bs = -9;
    for (const f of fl) {
      let sc;
      if (f.own === team) sc = (f.disp || Math.abs(f.cap) < .99) && (team ? f.n0 : f.n1) > 0 ? 1.5 : (f.disp ? 1.2 : .12);
      else if (f.own === -1) sc = 1.05; else sc = 1.25;
      sc -= hyp(f.x - px, f.z - pz) / 650;
      let cnt = 0; for (const o of S.sq[team]) if (o !== sq && o.goal === f.i) cnt++;
      sc -= .42 * Math.min(3, cnt);
      if (sq.goal === f.i && f.own !== team) sc += .3;
      if (l && l.br && l.br.on) { const a = l.br.agg, fr = l.br.fear, atk = f.own !== team; sc += atk ? (a - .5) * .5 - fr * .4 : (.5 - a) * .4 + fr * .3; }   // cerebro: agresivos atacan, cautos defienden
      sc += rnd() * .25;
      if (sc > bs) { bs = sc; best = f.i; }
    }
    if (best !== sq.goal) { sq.goal = best; for (const m of sq.m) { m.arrived = false; m.gi = S.M.marks[best + 1]; } }
    if (S.pg && (sq.planG !== sq.goal || !sq.ruta && S.t - (sq.rT || -99) > 20 || S.t - (sq.rT || 0) > 75)) { sq.planG = sq.goal; sq.pend = 1; }
    sq.gT = 12 + rnd() * 9;
  }
  function think(b, dt) {
    const p = b.g.position, W = bw(b), opp = S.bots;
    if (b.br) brainThink(b, dt);
    if (b.tgt && (b.tgt === 'P' ? S.dead || S.pt === b.team : b.tgt.dead)) b.tgt = null;
    // los 3 candidatos más cercanos dentro del alcance
    let c0 = null, c1 = null, c2 = null, d0 = W.rng * W.rng, d1 = d0, d2 = d0;
    const consider = (o, d) => { if (d < d0) { c2 = c1; d2 = d1; c1 = c0; d1 = d0; c0 = o; d0 = d; } else if (d < d1) { c2 = c1; d2 = d1; c1 = o; d1 = d; } else if (d < d2) { c2 = o; d2 = d; } };
    for (let i = 0; i < opp.length; i++) {
      const o = opp[i]; if (o.team === b.team || o.dead) continue;
      const q = o.g.position, dx = q.x - p.x, dz = q.z - p.z; consider(o, dx * dx + dz * dz);
    }
    if (S.pt !== b.team && !S.dead) { const q = P.g.position, dx = q.x - p.x, dz = q.z - p.z; consider('P', dx * dx + dz * dz); }
    let got = null;
    const bon = b.br && b.br.on;
    for (const c of [c0, c1, c2]) {
      if (!c) break;
      const q = c === 'P' ? P.g.position : c.g.position;
      if (S.losN >= S.losMax) break;
      S.losN++; if (los(p.x, p.z, q.x, q.z)) {
        if (HK.ver && !HK.ver(b, c, dt)) continue;
        if (!got) got = c;
        // con cerebro: prioridad de supresión — MG y quien nos dispara a nosotros o a la escuadra
        if (bon && c !== got && (c.kind === 'mg' || c.tgt === b) && got.kind !== 'mg' && got.tgt !== b) { got = c; S.st.prio++; }
        if (!bon || c === c2) break; else continue;
      }
    }
    if (got) { b.tgt = got; b.tgtT = 2.5; b.los = true; }
    else if (b.tgt) { b.tgtT -= dt; if (b.tgtT <= 0) b.tgt = null; else { const q = b.tgt === 'P' ? P.g.position : b.tgt.g.position; b.los = S.losN < S.losMax ? (S.losN++, los(p.x, p.z, q.x, q.z)) : b.los; } }
    if (b.tgt) { const q = b.tgt === 'P' ? P.g.position : b.tgt.g.position; b.td = hyp(q.x - p.x, q.z - p.z); b.mode = b.td < W.rng * .5 && b.los ? 'fight' : (b.arrived ? 'cap' : 'move'); }
    else { b.mode = b.arrived ? 'cap' : 'move'; b.los = false; }
    if (b.retT > 0) { b.mode = 'move'; }
    if (b.tgt && b.los) b.sq.contact = S.t;
    if (S.cvOn && !(b.retT > 0)) { cvThink(b); if (b.cv) b.mode = 'cover'; }
    if (b.noAmmo && !b.cv && !b.dcMan) { b.mode = 'resup'; }
    if (b.tgt && b.gn > 0) tryGrenade(b);
  }

  function botShoot(b, t) {
    const W = bw(b), p = b.g.position, tp = t === 'P' ? P.g.position : t.g.position;
    const d = hyp(tp.x - p.x, tp.z - p.z);
    b.mag--; b.cd = W.cd * (.85 + rnd() * .35) * (b.br && b.br.on ? 1 + b.br.fear * .4 : 1) * (b.dcFireK || 1);
    if (HK.tiro) HK.tiro(b, t);
    if (b.mag <= 0 && HK.recarga && HK.recarga(b)) { b.rel = 0; }
    else if (b.mag <= 0) { if (b.res > 0) { const k = Math.min(W.mag, b.res); b.res -= k; b.mag = k; b.rel = W.rel; S.st.reloads++; } else { b.noAmmo = 1; b.mag = 0; S.st.noAmmo++; } }
    else if (b.kind !== 'rifle' && b.kind !== 'officer') { b.bs = (b.bs || 0) + 1; if (b.bs >= W.burst) { b.bs = 0; b.cd = W.cd * W.burst * .35 + .5 + rnd() * .8; } }
    try { if (typeof LOCO50 !== 'undefined') LOCO50.fired(b.ent); } catch (e) { }
    if (b.form === 'E') b.ent.aim = .3;
    // visuales y sonido solo si importa
    const dc = hyp(p.x - cam.position.x, p.z - cam.position.z), tm = t === 'P' ? null : t;
    if (dc < 160) {
      v3a.set(p.x + Math.sin(b.yaw) * .7, p.y + 1.4, p.z + Math.cos(b.yaw) * .7); v3b.set(tp.x + (rnd() - .5) * .8, tp.y + 1.2 + (rnd() - .5) * .5, tp.z + (rnd() - .5) * .8);
      /* t12: la trazadora y el fogonazo salen de la boca del arma visible (BOCA3P de procsold), no del pecho */
      try { if (window.BOCA3P && b.ent && dc < 120 && BOCA3P(b.ent, v3m) && v3m.distanceTo(v3a) < 2.5) v3a.copy(v3m); } catch (e) { }
      try {
        if (window.COMBAT50) {
          b.tn2 = (b.tn2 || 0) + 1;
          const tr = b.kind === 'mg' ? (b.tn2 % 5 === 0) : b.kind === 'assault' ? (b.tn2 % 7 === 0) : rnd() < .08;
          COMBAT50.shot(v3a, v3b, tr ? 1 : 0, b.team ? 0xffa860 : 0xffd090);
        } else if (S.trc < 10) { S.trc++; trc16(v3a, v3b, b.team ? 0xffb070 : 0xffe0a0); }
      } catch (e) { }
      if (dc < 95 && S.snd < 5) { S.snd++; try { if (typeof samp34 === 'function') samp34(W.snd, .55, .95 + rnd() * .1, p.x, p.z); } catch (e) { } }
    }
    // impacto
    const mv = hyp(b.vx, b.vz) > .3 ? .6 : 1;
    let pr = cl(W.acc * mv - d * .0048, .06, .7) * (t === 'P' ? .62 : 1) * (b.br && b.br.on ? 1 - b.br.fear * .35 : 1);
    if (tm && tm.cv) pr *= tm.cv.st === 'hide' ? .14 : tm.cv.st === 'peek' ? .65 : .85;   // blanco cubierto
    const hit = rnd() < pr;
    if (tm) { tm.sup = Math.min(1.2, tm.sup + (hit ? .4 : .22) * (b.br && b.br.on ? .8 + b.br.disc * .6 : 1)); tm.thr = tm.thr || { x: 0, z: 0 }; tm.thr.x = p.x; tm.thr.z = p.z; tm.thrT = S.t; }
    else if (!hit && window.COMBAT50 && dc < 60) { if (rnd() < .5) COMBAT50.crack(1 + rnd()); }
    if (hit) {
      if (t === 'P') { if (!S.dead && P.inv <= 0) { hitP(W.pd * (.8 + rnd() * .4)); S.st.hitsOnP++; } }
      else if (t.inv <= 0) dmgBot(t, W.dmg * (.75 + rnd() * .5), b);
    }
  }

  /* el antitanque dispara su AT-18 (perforante, 13,2 mm) a los vehículos enemigos a menos de 95 m con línea de tiro; no gasta cargador de fusil.
     Daño por impacto 150 sobre el casco (vhVehDmg32 'ap'), 55 % de acierto bajando con la distancia; recarga 4 s. */
  function atVsVeh(b) {
    b.atT = .8 + rnd() * .5;
    if (typeof vhVehDmg32 !== 'function') return;
    const p = b.g.position; let best = null, bd = 95;
    for (const r of S.veh) { if (r.team === b.team || r.deadT >= 0 || !r.v.alive || !r.v.on) continue; const q = r.v.g.position, d = hyp(q.x - p.x, q.z - p.z); if (d < bd && los(p.x, p.z, q.x, q.z)) { bd = d; best = r; } }
    if (!best) return;
    b.atCd = (b.atCd || 0) - 1; if (b.atCd > 0) return;
    b.atCd = 0; b.atT = 4; b.yaw = Math.atan2(best.v.g.position.x - p.x, best.v.g.position.z - p.z); b.face = b.yaw;
    const hit = rnd() < cl(.7 - bd * .0033, .3, .7);
    S.st.atShots = (S.st.atShots || 0) + 1;
    try { v3a.set(p.x + Math.sin(b.yaw) * .7, p.y + 1.4, p.z + Math.cos(b.yaw) * .7); const q = best.v.g.position; v3b.set(q.x, q.y + 1.2, q.z); if (window.COMBAT50) COMBAT50.shot(v3a, v3b, 1, 0xffd090); samp34('rifle', .8, .8, p.x, p.z); } catch (e) { }
    if (hit) { S.st.atHits = (S.st.atHits || 0) + 1; try { vhVehDmg32(best.v, 150, 'ap', p.x, p.z); } catch (e) { } }
  }

  function dmgBot(b, d, from) {
    if (b.dead) return;
    const e = b.ent; e.hp -= d; b.hp = e.hp; b.lastHit = S.t; b.sup = Math.min(1.2, b.sup + .3); if (from && from !== 'P' && from.g) { b.thr = b.thr || { x: 0, z: 0 }; b.thr.x = from.g.position.x; b.thr.z = from.g.position.z; b.thrT = S.t; } if (b.form === 'E') e.flash = .08;
    if (from && !b.tgt && from !== 'P') { b.tgt = from; b.tgtT = 3; }
    if (e.hp <= 0) killInternal(b, from);
  }
  function killInternal(b, from) {
    const e = b.ent;
    if (b.form === 'E') { const k = enemies.indexOf(e); if (k >= 0) enemies.splice(k, 1); }
    if (corpses.length < 22) { try { corpses.push(mkRag(e)); } catch (er) { scene.remove(b.g); } } else scene.remove(b.g);
    if (from && from !== 'P') { from.kills++; S.st.botKills[from.team]++; S.st.bvb++; }
    botDown(b);
  }
  function botDown(b) {
    if (b.dead) return;
    b.dead = true; b.respAt = S.t + 6 + rnd() * 4; b.tgt = null; cvRelease(b); try { brainShock(b); } catch (e) { }
    try { if (HK.baja) HK.baja(b); } catch (e) { }
    S.tf[b.team] = Math.max(0, S.tf[b.team] - 1); S.st.deaths[b.team]++;
    S.allyDirty = 1; refreshTickets();
  }

  /* movimiento paso a paso con deslizamiento (resolve del motor) */
  function stepTo(b, tx, tz, spd, dt) {
    const p = b.g.position, dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz);
    if (d < .05) return d;
    /* tanda 11: aceleración (antes la velocidad pasaba de 0 a 4,7 m/s o de 4,7 a 2,9 m/s en un cuadro: el cuerpo daba tirones y
       la animación saltaba de un paso a otro); arranca al 35 % y llega en ~0,3 s, frena el doble de rápido */
    if (!(S.t - (b.vT === undefined ? -9 : b.vT) < .25)) b.vS = spd * .35; b.vT = S.t;
    b.vS += Math.max(-12 * dt, Math.min(6 * dt, spd - (b.vS || 0))); const sp1 = b.vS > 0 ? b.vS : spd;
    const ux = dx / d, uz = dz / d, s = Math.min(sp1 * dt, d + 1);
    /* v50.10: subpasos de ≤0,4 m; con dt grandes (LOD lejano) un paso de 1 m saltaba muros finos (N18 (89,-677)) */
    const ns = Math.max(1, Math.ceil(s / .4)), sd = s / ns;
    for (let i = 0; i < ns; i++) { p.x += ux * sd; p.z += uz * sd; resolve(p, .5, .55); }   /* v50.10: py=.55 → los bordillos/terraplenes de ≤0,7 m (p. ej. N18 (3,-167), 188 trabas por partida) se pisan; el carril A* ya los ignoraba */
    b.vx = ux * sp1; b.vz = uz * sp1;
    return d;
  }
  function moveBot(b, dt) {
    if (b.psSalto && b.psSalto.t < b.psSalto.dur + .5) return true;   // tanda 11: saltando o trepando un obstáculo (PROCSOLD lleva la raíz por encima)
    if (b.sapT > 0) { b.sapT -= dt; b.vx = b.vz = 0; return false; }   // v52: zapador cavando
    const p = b.g.position, M = S.M, W = bw(b), sp = W.mv * b.spd * S.spdK * (b.dcK === undefined ? 1 : b.dcK);
    let tx = 0, tz = 0, moving = false;
    if (b.fleeT > 0) {
      b.fleeT -= dt; const fl = hyp(b.fx, b.fz) || 1; stepTo(b, p.x + b.fx / fl * 4, p.z + b.fz / fl * 4, sp * 1.2, dt); b.face = Math.atan2(b.fx, b.fz); b.fleeing = 1; moving = true;
    } else if (b.dcGo && S.t < b.dcGo.t) {
      // doctrina: destino que pide el mando (orden, munición, Yunta, repliegue); el cerebro y las coberturas siguen mandando si no hay pedido
      const dg = b.dcGo, dd = stepTo(b, dg.x, dg.z, sp * (dg.k || 1), dt); b.fleeing = 0; moving = true;
      b.face = dg.atras && b.tgt ? Math.atan2((b.tgt === 'P' ? P.g.position.x : b.tgt.g.position.x) - p.x, (b.tgt === 'P' ? P.g.position.z : b.tgt.g.position.z) - p.z) : Math.atan2(dg.x - p.x, dg.z - p.z);
      if (dd < 1.2) { b.dcGo = null; b.vx = b.vz = 0; moving = false; }
    } else if (b.dcHold && S.t < b.dcHold.t && b.mode !== 'cover' && b.mode !== 'fight' && b.mode !== 'resup' && !(b.chgT > 0)) {
      // doctrina: «mantener posición» (quieto en su puesto, pero vigilando; la postura y la cabeza las cambia el mando)
      b.vx = b.vz = 0; b.fleeing = 0; if (b.dcHold.fx !== undefined && !b.tgt) b.face = Math.atan2(b.dcHold.fx - p.x, b.dcHold.fz - p.z);
    } else if (b.chgT > 0 && b.tgt) {
      // v53: carga a la bayoneta (decidida en botFrame): corre recto hasta la estocada
      b.chgT -= dt; b.fleeing = 0; const q = b.tgt === 'P' ? P.g.position : b.tgt.g.position;
      if (b.td > 2.1) { stepTo(b, q.x, q.z, sp * 1.3, dt); moving = true; } else { b.vx = b.vz = 0; }
      b.face = Math.atan2(q.x - p.x, q.z - p.z);
    } else if (b.mode === 'resup' && b.noAmmo) {
      b.push = 0; if (!b.rsrc) b.rsrc = supplyPoint(b);
      const sp0 = b.rsrc; if (sp0) { const d = stepTo(b, sp0[0], sp0[1], sp * 1.05, dt); b.face = Math.atan2(sp0[0] - p.x, sp0[1] - p.z); moving = true; if (d < 3) { const c = sp0[2], k = b.res0; if (c) { const g = Math.min(c.cq, k); c.cq -= g; b.res = g; } else b.res = k; b.noAmmo = 0; b.mag = bw(b).mag; b.rel = 1.5; b.rsrc = null; S.st.resup++; } } else { b.noAmmo = 0; b.res = 10; }
    } else if (b.mode === 'cover' && b.cv) {
      b.fleeing = 0; b.push = 0; moving = cvMove(b, dt, sp);
    } else if (b.mode === 'fight') {
      // se queda disparando; a veces un paso lateral
      b.strT -= dt; if (b.strT <= 0) { b.strT = 1.2 + rnd() * 2.2; b.strD = rnd() < .5 ? -1 : 1; b.stp = rnd() < .55 ? 1 : 0; }
      const q = b.tgt === 'P' ? P.g.position : b.tgt.g.position;
      const pbd = S.pg && pelBound(b, dt, sp); if (pbd) { moving = true; b.push = 0; }
      if (b.stp && !pbd) { const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 1; tx = p.x - dz / d * b.strD * 3; tz = p.z + dx / d * b.strD * 3; moving = true; stepTo(b, tx, tz, 1.8, dt); }
      // empuje si pasa mucho tiempo sin acercar
      b.push += dt; if (b.push > 6 && b.td > 18) { stepTo(b, q.x, q.z, sp * .6, dt); moving = true; }
      if (!moving) { b.vx = b.vz = 0; }
      b.face = Math.atan2(q.x - p.x, q.z - p.z);
    } else if (b.mode === 'cap') {
      b.push = 0;
      const f = S.flags[b.sq.goal >= 0 ? b.sq.goal : 0];
      b.wT -= dt;
      if (b.wT <= 0 || (hyp(p.x - b.wx, p.z - b.wz) < 1.2 && b.wT < 3)) { const ap = b.holdX !== undefined && b.sq.man === 'apoyo', a = rnd() * 6.283, r = ap ? 1 + rnd() * 3 : 3 + rnd() * 7; b.wx = (ap ? b.holdX : f.x) + Math.cos(a) * r; b.wz = (ap ? b.holdZ : f.z) + Math.sin(a) * r; b.wT = ap ? 5 + rnd() * 6 : 3 + rnd() * 5; }
      const d = hyp(b.wx - p.x, b.wz - p.z);
      if (d > 1.2) { stepTo(b, b.wx, b.wz, sp * .55, dt); moving = true; b.face = Math.atan2(b.wx - p.x, b.wz - p.z); } else { b.vx = b.vz = 0; }
      if (b.tgt) { const q = b.tgt === 'P' ? P.g.position : b.tgt.g.position; b.face = Math.atan2(q.x - p.x, q.z - p.z); }
    } else if (b.mode === 'move' && S.pg && (b.pm = pelMove(b, dt, sp)) > 0) {
      b.push = 0; moving = b.pm === 2; if (!moving) { b.vx = b.vz = 0; }
    } else {
      b.push = 0;
      // seguir el carril hacia la bandera del escuadrón
      const gi = b.gi;
      if (b.tn === b.pn) { if (gi === b.pn) b.arrived = true; else b.tn = b.pn + (gi > b.pn ? 1 : -1); }
      else if ((gi - b.pn) * (b.tn - b.pn) <= 0) { const t = b.tn; b.tn = b.pn; b.pn = t; }
      if (!b.arrived) {
        const tn = b.tn, n = M.chain[tn], prev = M.chain[b.pn === tn ? Math.max(0, tn - 1) : b.pn];
        let ox = 0, oz = 0; { const sx = n[0] - prev[0], sz = n[1] - prev[1], sl = hyp(sx, sz) || 1; ox = -sz / sl * b.off; oz = sx / sl * b.off; }
        if (b.offTn !== tn || b.offPn !== b.pn) {   // v50.10: el desvío lateral del carril no puede meter al bot en rincones/pared (N18 (89,-679))
          b.offTn = tn; b.offPn = b.pn; let k = 1;
          for (; k > 0; k -= .34) {
            const x1 = S.X + n[0] + ox * k, z1 = n[1] + oz * k, x0 = S.X + prev[0] + ox * k, z0 = prev[1] + oz * k, L = hyp(x1 - x0, z1 - z0), m = Math.max(2, Math.ceil(L / .7)); let ok = boxH(x1, z1, .7) === 0;
            for (let i = 1; ok && i < m; i++) { const t = i / m; if (boxH(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, .65) > 0) ok = false; }
            if (ok) break;
          }
          b.offS = Math.max(0, k);
        }
        ox *= b.offS; oz *= b.offS;
        let ttx = S.X + n[0] + ox, ttz = n[1] + oz, fin = false;
        if (tn === gi && b.sq.goal >= 0 && gi === S.M.marks[b.sq.goal + 1]) { const f = S.flags[b.sq.goal]; const a = b.id * 2.399, r = 4 + (b.id % 5); ttx = f.x + Math.cos(a) * r; ttz = f.z + Math.sin(a) * r; fin = true; }
        if (b.sT > 0) { b.sT -= dt; ttx = p.x + b.sx * 4; ttz = p.z + b.sz * 4; }
        const d = stepTo(b, ttx, ttz, sp, dt); moving = true;
        b.face = Math.atan2(ttx - p.x, ttz - p.z);
        const dn = hyp(S.X + n[0] - p.x, n[1] - p.z);
        let reach = fin ? d < 3 : dn < 3.8;
        if (reach && !fin && tn !== gi) {   // v50.10: no cortar la esquina si el tramo siguiente no está libre desde acá (rincón de N18 en (89,-679))
          const nx = M.chain[tn + (gi > tn ? 1 : -1)];
          if (b.rcn !== tn) { b.rcn = tn; b.rcT = 0; } b.rcT += dt;
          if (nx && dn > 1.3 && b.rcT < 2 && !rayClear(p.x, p.z, S.X + nx[0], nx[1], .45)) reach = false;
        }
        if (reach) { b.pn = tn; b.ci = tn; if (tn === gi) b.arrived = true; }
        /* v50.10: vigilante de progreso: si el bot no se acerca a su nodo destino en 18 s (rebota entre rincones sin llegar a stk 4: N18 (-60,-380), (80,-680)), se recoloca */
        const dn0 = hyp(S.X + n[0] - p.x, n[1] - p.z);
        if (S.t - (b.wdL || -99) > 1.5) b.wdTn = -1;   // venía de combate/cobertura: el reloj arranca de nuevo
        b.wdL = S.t;
        if (b.wdTn !== tn || b.wdPn !== b.pn || !(dn0 > b.wdD - 3)) { b.wdTn = tn; b.wdPn = b.pn; b.wdD = dn0; b.wdT = S.t; }   // progreso = acercarse ≥3 m al nodo destino
        else if (S.t - b.wdT > 18 && snapToLane(b, true)) { S.st.stuckSnap++; b.stk = 0; b.tn = b.pn; b.wdT = S.t; }
        b.acc += dt; if (b.acc > 1.4) { b.acc = 0; const mx = hyp(p.x - (b.lx || 0), p.z - (b.lz || 0)); b.lx = p.x; b.lz = p.z; if (mx < .35 * sp) { b.stk++; let a = Math.atan2(ttx - p.x, ttz - p.z) + (b.stk % 2 ? 1.57 : -1.57), sT = 1.1; if (b.stk >= 3) { const pv = M.chain[b.pn]; a = Math.atan2(S.X + pv[0] - p.x, pv[1] - p.z); sT = 1.8; b.off = (rnd() - .5) * 9; }   /* v50.10: salir de rincones (p.ej. N18 (89,-679)) retrocediendo y cambiando de carril */ b.sx = Math.sin(a); b.sz = Math.cos(a); b.sT = sT; if (b.stk >= 3) { S.st.stuck++; if (S.stuckLog && S.stuckLog.length < 40) S.stuckLog.push([Math.round(p.x - S.X), Math.round(p.z), b.id, b.ci]); } if (b.stk >= 4) { if (snapToLane(b)) { S.st.stuckSnap++; b.stk = 0; b.tn = b.pn; } } } else if (b.stk && hyp(p.x - b.sax, p.z - b.saz) > 5) b.stk = 0; if (b.stk === 1 && b.sax === undefined) { b.sax = p.x; b.saz = p.z; } if (!b.stk) b.sax = undefined; }   /* el contador solo se reinicia si el bot se aleja >5 m del punto donde se trabó */
      } else { b.vx = b.vz = 0; }
    }
    // terreno
    b.fT -= dt; if (b.fT <= 0) { b.fT = .12; p.y = lvFloor(p.x - S.X, p.z); }
    // orientación
    if (b.face !== undefined) { b.yaw = angL(b.yaw, b.face, Math.min(1, dt * 9)); }
    return moving;
  }
  function snapToLane(b, force) {  // último recurso: si está trabado y oculto, vuelve al carril
    const p = b.g.position; if (!hiddenFromPlayer(p.x, p.z) && !((force || b.stk >= 6) && hyp(p.x - cam.position.x, p.z - cam.position.z) > 25)) return false;   // trabado ≥8 s y a >25 m: se recoloca aunque se vea
    const fw = b.snT !== undefined && S.t - b.snT < 45 && b.tn !== undefined && S.M.chain[b.tn], k = fw ? b.tn : b.pn; b.snT = S.t;   // v50.10: si ya volvió al nodo anterior hace <45 s y sigue trabado, salta al nodo SIGUIENTE (si no, repite la traba)
    const n = S.M.chain[k]; p.x = S.X + n[0] + (rnd() - .5) * 4; p.z = n[1] + (rnd() - .5) * 4; if (fw) { b.pn = b.tn; b.ci = b.tn; } return true;
  }

  /* ------------------------------------------------------------------ PELOTONES (v54): maniobra de escuadra por todo el mapa
     Antes todos los bots seguían el mismo carril 1D (chain) y el frente era una línea. Ahora cada escuadra recibe una maniobra
     (frente · flanco izq/der · apoyo de fuego) con ruta propia por una rejilla A* de 3 m (corredor de 75 m alrededor del carril),
     avanza en formación, hace fuego y maniobra por mitades al entrar en contacto y, si algo falla, vuelve al carril. */
  const PC = 3, PCOR = 75;
  function pelGrid() {
    const M = S.M, bd = M.bounds, x0 = bd[0], x1 = bd[1], z0 = bd[2], z1 = bd[3], W = Math.ceil((x1 - x0) / PC), H = Math.ceil((z1 - z0) / PC);
    const wk = new Uint8Array(W * H), dch = new Uint8Array(W * H).fill(255), fl = new Float32Array(W * H), ch = M.chain;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const lx = x0 + (i + .5) * PC, lz = z0 + (j + .5) * PC; let dm = 1e9;
      for (let k = 0; k < ch.length - 1; k++) { const a = ch[k], b = ch[k + 1], sx = b[0] - a[0], sz = b[1] - a[1], L2 = sx * sx + sz * sz || 1, t = cl(((lx - a[0]) * sx + (lz - a[1]) * sz) / L2, 0, 1), d = hyp(lx - a[0] - sx * t, lz - a[1] - sz * t); if (d < dm) dm = d; }
      const c = i + j * W; dch[c] = Math.min(255, dm | 0); if (dm > PCOR) continue;
      fl[c] = lvFloor(lx, lz);
      if (boxH(S.X + lx, lz, .55) > .75) continue;
      wk[c] = 1;
    }
    for (const o of (typeof obst !== 'undefined' ? obst : [])) { if (!o || !(o.r > .3)) continue; const lx = o.x - S.X; if (lx < x0 - 5 || lx > x1 + 5 || o.z < z0 - 5 || o.z > z1 + 5) continue; const rr = o.r + .6, i0 = Math.max(0, Math.floor((lx - rr - x0) / PC)), i1 = Math.min(W - 1, Math.floor((lx + rr - x0) / PC)), j0 = Math.max(0, Math.floor((o.z - rr - z0) / PC)), j1 = Math.min(H - 1, Math.floor((o.z + rr - z0) / PC)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const cx = x0 + (i + .5) * PC, cz = z0 + (j + .5) * PC; if (hyp(cx - lx, cz - o.z) < rr + PC * .5) wk[i + j * W] = 0; } }
    /* pendiente: celdas con saltos de >1,5 m respecto de un vecino quedan fuera (barrancos, terraplenes, orillas) */
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const c = i + j * W; if (!wk[c]) continue; const h = fl[c]; if (Math.abs(fl[c + 1] - h) > 1.5 || Math.abs(fl[c - 1] - h) > 1.5 || Math.abs(fl[c + W] - h) > 1.5 || Math.abs(fl[c - W] - h) > 1.5) wk[c] = 2; }
    for (let c = 0; c < wk.length; c++) if (wk[c] === 2) wk[c] = 0;
    S.pg = { x0, z0, W, H, wk, dch };
    S.st.pel = { rutas: 0, fallos: 0, flanco: 0, apoyo: 0, frente: 0, carril: 0, bound: 0, ms: 0 };
  }
  function pelCell(x, z) { const g = S.pg, i = Math.floor((x - S.X - g.x0) / PC), j = Math.floor((z - g.z0) / PC); return i < 0 || j < 0 || i >= g.W || j >= g.H ? -1 : i + j * g.W; }
  function pelFree(c) { return c >= 0 && S.pg.wk[c] === 1; }
  function pelNear(x, z, r) {   // celda caminable más cercana a (x,z) dentro de r m
    const g = S.pg, c0 = pelCell(x, z); if (pelFree(c0)) return c0; if (c0 < 0) return -1;
    const ci = c0 % g.W, cj = (c0 / g.W) | 0, R = Math.ceil(r / PC);
    for (let k = 1; k <= R; k++) for (let dj = -k; dj <= k; dj++) for (let di = -k; di <= k; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== k) continue; const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= g.W || j >= g.H) continue; const c = i + j * g.W; if (g.wk[c] === 1) return c; }
    return -1;
  }
  function pelXZ(c) { const g = S.pg; return [S.X + g.x0 + (c % g.W + .5) * PC, g.z0 + (((c / g.W) | 0) + .5) * PC]; }
  function pelLine(ax, az, bx, bz) { const L = hyp(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 1.2)); for (let k = 1; k < n; k++) { const t = k / n; if (!pelFree(pelCell(ax + (bx - ax) * t, az + (bz - az) * t))) return false; } return true; }
  /* A* 8-vecinos; lanePen > 0 encarece las celdas a <14 m del carril (los flancos rodean de verdad) */
  function pelAstar(sx, sz, tx, tz, lanePen) {
    const g = S.pg, a = pelNear(sx, sz, 9), b = pelNear(tx, tz, 12); if (a < 0 || b < 0) return null;
    const N = g.W * g.H; if (!S.pgG || S.pgG.length !== N) { S.pgG = new Float32Array(N); S.pgP = new Int32Array(N); S.pgV = new Uint32Array(N); S.pgStamp = 0; }
    const G = S.pgG, Pr = S.pgP, V = S.pgV, st = ++S.pgStamp, bi = b % g.W, bj = (b / g.W) | 0;
    if (!S.pgH || S.pgH.length < N) { S.pgH = new Int32Array(N); S.pgF = new Float32Array(N); }
    const heap = S.pgH, hf = S.pgF; let hn = 0;
    const push = (c, f) => { let i = hn++; while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; heap[i] = heap[p]; hf[i] = hf[p]; i = p; } heap[i] = c; hf[i] = f; };
    const pop = () => { const top = heap[0], lc = heap[--hn], lf = hf[hn]; let i = 0; for (; ;) { const l = 2 * i + 1; if (l >= hn) break; const r = l + 1, m = r < hn && hf[r] < hf[l] ? r : l; if (hf[m] >= lf) break; heap[i] = heap[m]; hf[i] = hf[m]; i = m; } heap[i] = lc; hf[i] = lf; return top; };
    const h = c => { const di = Math.abs(c % g.W - bi), dj = Math.abs(((c / g.W) | 0) - bj); return (Math.max(di, dj) + .414 * Math.min(di, dj)) * PC; };
    V[a] = st; G[a] = 0; Pr[a] = -1; push(a, h(a));
    let it = 0, found = false;
    while (hn > 0 && it++ < 14000) {
      const c = pop(); if (c === b) { found = true; break; }
      const ci = c % g.W, cj = (c / g.W) | 0, gc = G[c];
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= g.W || j >= g.H) continue;
        const n = i + j * g.W; if (g.wk[n] !== 1) continue;
        if (di && dj && (g.wk[ci + di + cj * g.W] !== 1 || g.wk[ci + (cj + dj) * g.W] !== 1)) continue;   // sin cortar esquinas
        let cost = (di && dj ? 1.414 : 1) * PC; if (lanePen > 0 && g.dch[n] < 14) cost *= 1 + lanePen;
        const ng = gc + cost; if (V[n] === st && ng >= G[n]) continue;
        V[n] = st; G[n] = ng; Pr[n] = c; push(n, ng + h(n));
      }
    }
    if (!found) return null;
    const cells = []; for (let c = b; c >= 0; c = Pr[c]) cells.push(c); cells.reverse();
    /* tirado de cuerda + densificado a ≤12 m (puntos de formación) */
    const pts = cells.map(pelXZ), out = [pts[0]]; let k = 0;
    while (k < pts.length - 1) { let m = pts.length - 1; while (m > k + 1 && !pelLine(pts[k][0], pts[k][1], pts[m][0], pts[m][1])) m--; out.push(pts[m]); k = m; }
    const dn = [out[0]]; for (let i = 1; i < out.length; i++) { const p0 = out[i - 1], p1 = out[i], L = hyp(p1[0] - p0[0], p1[1] - p0[1]), n = Math.max(1, Math.ceil(L / 12)); for (let s = 1; s <= n; s++) dn.push([p0[0] + (p1[0] - p0[0]) * s / n, p0[1] + (p1[1] - p0[1]) * s / n]); }
    return dn;
  }
  function pelLeader(sq) { if (sq.ldr && !sq.ldr.dead) return sq.ldr; for (const m of sq.m) if (!m.dead) return m; return null; }
  /* asigna maniobra y ruta a la escuadra para su bandera objetivo */
  function pelPlan(sq) {
    if (!S.pg || sq.goal < 0) return;
    sq.pT = S.t;
    const t0 = performance.now(), f = S.flags[sq.goal], l = pelLeader(sq); sq.ruta = null; sq.man = 'carril'; sq.hold = null;
    if (!l) return;
    const lp = l.g.position, M = S.M, ch = M.chain, ci = f.ci, a = ch[Math.max(0, ci - 1)], b = ch[Math.min(ch.length - 1, ci + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = hyp(tx, tz) || 1; tx /= tl; tz /= tl;
    const nx = -tz, nz = tx, bk = sq.team ? 1 : -1;       // bk: hacia nuestra retaguardia sobre el carril
    const dl = hyp(f.x - lp.x, f.z - lp.z);
    if (dl > 160) { sq.man = 'carril'; return; }   // lejos del objetivo: el carril lleva hasta la zona; la maniobra se planea a ≤160 m (más barato y con sentido táctico)
    /* reparto por bandera: el primero de frente, los siguientes flanquean o dan apoyo; algo de azar para que no sea un guion */
    let n = 0; for (const o of S.sq[sq.team]) if (o !== sq && o.goal === sq.goal && o.man && o.man !== 'carril') n++;
    let man = dl < 40 ? 'frente' : n === 0 ? (rnd() < .35 ? 'frente' : 'flanco') : n === 1 ? (rnd() < .6 ? 'flanco' : 'apoyo') : (rnd() < .5 ? 'apoyo' : 'flanco');
    if (f.own === sq.team && !f.disp) man = rnd() < .5 ? 'apoyo' : 'frente';   // defensa: posición de tiro a un costado
    let side = sq.side || (rnd() < .5 ? -1 : 1); for (const o of S.sq[sq.team]) if (o !== sq && o.goal === sq.goal && o.side) side = -o.side;
    let route = null, hold = null;
    const tryVia = (vx, vz, pen, fin) => {
      const r1 = pelAstar(lp.x, lp.z, vx, vz, pen); if (!r1) return null; if (!fin) return r1;
      const r2 = pelAstar(r1[r1.length - 1][0], r1[r1.length - 1][1], f.x, f.z, 0); if (!r2) return null; return r1.concat(r2.slice(1));
    };
    if (man === 'flanco') {
      for (const s of [side, -side]) { for (const R of [40, 30, 22]) { route = tryVia(f.x + nx * s * R + tx * bk * 14, f.z + nz * s * R + tz * bk * 14, 1.6, true); if (route) { side = s; break; } } if (route) break; }
      if (!route) man = 'frente';
    }
    if (man === 'apoyo') {
      for (const s of [side, -side]) { for (const [R, B] of [[24, 34], [34, 26], [16, 40]]) { const c = pelNear(f.x + nx * s * R + tx * bk * B, f.z + nz * s * R + tz * bk * B, 8); if (c < 0) continue; const p = pelXZ(c); if (!los(p[0], p[1], f.x, f.z)) continue; route = tryVia(p[0], p[1], .8, false); if (route) { hold = p; side = s; break; } } if (route) break; }
      if (!route) man = 'frente';
    }
    if (man === 'frente') route = pelAstar(lp.x, lp.z, f.x, f.z, 0);
    { const dtp = performance.now() - t0; S.st.pel.ms += dtp; S.st.pel.msMax = Math.max(S.st.pel.msMax || 0, Math.round(dtp)); }
    if (!route || route.length < 2) { S.st.pel.fallos++; sq.man = 'carril'; return; }
    sq.ruta = route; sq.man = man; sq.side = man === 'frente' ? 0 : side; sq.hold = hold; sq.rT = S.t; sq.bnd = 0; sq.bndT = 5;
    S.st.pel.rutas++; S.st.pel[man]++;
    for (const m of sq.m) { m.ri = undefined; m.rOff = 0; m.rStk = 0; if (!m.dead) m.arrived = false; }
  }
  function pelSlot(b) { const k = b.sq.m.indexOf(b); return k <= 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 2.4; }
  /* sigue la ruta de la escuadra; devuelve 0 si no aplica (usa el carril), 1 si la maneja quieto, 2 si se movió */
  function pelMove(b, dt, sp, adv) {
    const sq = b.sq, R = sq.ruta; if (!R || b.rOff || b.retT > 0) return 0;
    const p = b.g.position;
    if (b.ri === undefined) {      // se incorpora (despliegue o reaparición): al punto de la ruta más cercano por delante
      let bi = 0, bd = 1e9; for (let i = 0; i < R.length; i++) { const d = hyp(R[i][0] - p.x, R[i][1] - p.z); if (d < bd) { bd = d; bi = i; } }
      if (bd > 40) { b.rOff = 1; b.rOffT = S.t; return 0; }
      b.ri = Math.min(R.length - 1, bi + (bd < 6 ? 1 : 0));
    }
    if (b.arrived) return 0;
    const l = pelLeader(sq), last = R.length - 1;
    const q = R[b.ri], q1 = R[Math.min(last, b.ri + 1)], sx = q1[0] - q[0], sz = q1[1] - q[1], sl = hyp(sx, sz) || 1;
    let off = b.ri === last ? 0 : pelSlot(b), tx = q[0] - sz / sl * off, tz = q[1] + sx / sl * off;
    if (off && !pelFree(pelCell(tx, tz))) { tx = q[0]; tz = q[1]; }
    let k = adv || 1;
    if (l && l !== b && !l.rOff && l.ri !== undefined && b.ri > l.ri + 1) k = .25;                 // no adelantarse al jefe
    if (l === b) { let behind = 0, nn = 0; for (const m of sq.m) if (m !== b && !m.dead && !m.rOff && m.ri !== undefined) { nn++; if (m.ri < b.ri - 2) behind++; } if (nn && behind > nn / 2) k *= .55; }   // el jefe espera a la escuadra
    const d = stepTo(b, tx, tz, sp * k, dt); b.face = Math.atan2(tx - p.x, tz - p.z);
    if (d < (b.ri === last ? 3.5 : 2.6)) {
      if (b.ri < last) b.ri++;
      else { b.arrived = true; b.pn = b.tn = b.ci = b.gi = S.M.marks[sq.goal + 1]; if (sq.man === 'apoyo' && sq.hold) { b.holdX = sq.hold[0] + (rnd() - .5) * 6; b.holdZ = sq.hold[1] + (rnd() - .5) * 6; } return 1; }
    }
    /* trabado: paso lateral y, si persiste, vuelve al carril */
    b.rAcc = (b.rAcc || 0) + dt; if (b.rAcc > 1.4) { const mx = hyp(p.x - (b.rlx || 0), p.z - (b.rlz || 0)); b.rlx = p.x; b.rlz = p.z; b.rAcc = 0; if (mx < .3 * sp * k) { b.rStk = (b.rStk || 0) + 1; if (b.rStk >= 2 && b.ri < last) b.ri++; if (b.rStk >= 4) { pelDrop(b); return 0; } } else b.rStk = 0; }
    return 2;
  }
  function pelDrop(b) {   // abandona la ruta y vuelve al carril desde el nodo más cercano
    const p = b.g.position, ch = S.M.chain; let k = 0, bd = 1e9; for (let i = 0; i < ch.length; i++) { const d = hyp(S.X + ch[i][0] - p.x, ch[i][1] - p.z); if (d < bd) { bd = d; k = i; } }
    b.rOff = 1; b.rOffT = S.t; b.pn = b.tn = b.ci = k; b.arrived = false; b.gi = b.sq.goal >= 0 ? S.M.marks[b.sq.goal + 1] : k; S.st.pel.carril++;
  }
  /* fuego y maniobra: en contacto, una mitad fija (MG y la mitad quieta) y la otra avanza por la ruta disparando */
  function pelBound(b, dt, sp) {
    const sq = b.sq; if (!sq.ruta || b.rOff || b.arrived || b.kind === 'mg' || sq.man === 'apoyo' || !(b.td > 12)) return false;
    if (b.ri === undefined) return false;
    const k = sq.m.indexOf(b); if ((k & 1) !== sq.bnd) return false;
    const f0 = b.face, r = pelMove(b, dt, sp, .55); b.face = f0; if (r === 2) { S.st.pel.bound++; return true; } return false;
  }
  function pelTick(dt) {
    if (!S.pg) return;
    S.pgQ = (S.pgQ || 0) - dt;
    if (S.pgQ <= 0) for (const t of [S.fr & 1, 1 - (S.fr & 1)]) { let done = false; for (const sq of S.sq[t]) if (sq.pend && pelLeader(sq)) { sq.pend = 0; pelPlan(sq); S.pgQ = .35; done = true; break; } if (done) break; }   // como mucho un plan cada 0,35 s
    for (const t of [0, 1]) for (const sq of S.sq[t]) {
      if (!sq.ruta && sq.goal >= 0 && S.t - (sq.pT || -99) > 4 && pelLeader(sq)) sq.pend = 1;
      if (sq.ruta) {
        sq.bndT -= dt; if (sq.bndT <= 0) { sq.bndT = 4.5 + rnd() * 2.5; sq.bnd ^= 1; }
        const f = S.flags[sq.goal];
        /* el apoyo pasa al asalto cuando la bandera cambia de manos o al minuto */
        if (sq.man === 'apoyo' && f && (S.t - sq.rT > 60 || (f.own === sq.team && Math.abs(f.cap) > .99 && S.t - sq.rT > 25))) { sq.man = 'frente'; const l = pelLeader(sq); if (l) { const r = pelAstar(l.g.position.x, l.g.position.z, f.x, f.z, 0); if (r) { sq.ruta = r; sq.rT = S.t; sq.hold = null; for (const m of sq.m) { m.ri = undefined; m.arrived = false; m.holdX = undefined; } } } }
      }
      for (const m of sq.m) if (m.rOff && !m.dead && S.t - (m.rOffT || 0) > 8 && sq.ruta && !m.arrived) { const p = m.g.position, R = sq.ruta; let bd = 1e9; for (let i = 0; i < R.length; i += 2) bd = Math.min(bd, hyp(R[i][0] - p.x, R[i][1] - p.z)); if (bd < 25) { m.rOff = 0; m.ri = undefined; } else m.rOffT = S.t; }
    }
  }
  function botFrame(b, dt) {
    if (b.dead) return;
    const p = b.g.position;
    if (b.inv > 0) b.inv -= dt;
    // LOD por distancia a la cámara
    b.dc = (b.dc === undefined || (S.fr + b.id) % 6 === 0) ? hyp(p.x - cam.position.x, p.z - cam.position.z) : b.dc;
    b.lod = b.dc < S.lod0 ? 0 : b.dc < S.lod1 ? 1 : 2;
    const vis = b.dc < S.draw;
    if (b.g.visible !== vis) b.g.visible = vis;
    b.fa = (b.fa || 0) + dt;
    if (b.lod === 2 && (S.fr + b.id) % 4 !== 0) return;
    const ddt = Math.min(b.fa, .25); b.fa = 0;
    b.thk -= ddt; if (b.thk <= 0) { b.thk = (b.lod === 2 ? .7 : .2) + rnd() * .15; think(b, b.lod === 2 ? .7 : .25); }
    if (b.retT > 0) { b.retT -= ddt; if (b.retT <= 0) brainRegroup(b); }
    if (b.rel > 0) b.rel -= ddt;
    b.cd -= ddt; if (b.sup > 0) b.sup = Math.max(0, b.sup - ddt * .35); if (b.cvT > 0) b.cvT -= ddt; if (b.grCd > 0) b.grCd -= ddt;
    if (b.tgt && (b.tgt === 'P' ? S.dead : b.tgt.dead)) { b.tgt = null; b.los = false; }
    if (!b.cv && b.mode === 'cover') b.mode = b.arrived ? 'cap' : 'move';
    if (!b.tgt && b.mode === 'fight') b.mode = b.arrived ? 'cap' : 'move';
    const moving = moveBot(b, ddt);
    if (b.tgt && b.tgt !== 'P' && b.tgt.dead) { b.tgt = null; b.los = false; }
    if (b.role === 'at' && !b.fleeing && b.rel <= 0 && (b.atT = (b.atT || 0) - ddt) <= 0) atVsVeh(b);
    if (b.role === 'medic' && (b.medT = (b.medT || 0) - ddt) <= 0) {   // el sanitario cura a un compañero herido a menos de 7 m cada 1,5 s
      b.medT = 1.5; const q = b.g.position;
      for (const o of S.bots) { if (o === b || o.dead || o.team !== b.team || o.ent.hp >= 100) continue; const r = o.g.position; if (hyp(r.x - q.x, r.z - q.z) < 7) { o.ent.hp = Math.min(100, o.ent.hp + 14); o.hp = o.ent.hp; S.st.medHeal = (S.st.medHeal || 0) + 1; break; } }
    }
    if (b.lod < 2 && b.kind !== 'mg' && b.role !== 'at' && b.tgt && b.td < 18 && (b.bayT = (b.bayT || 0) - ddt) <= 0) { b.bayT = 4; try { if (typeof BAY50 !== 'undefined' && BAY50.state(b.ent) === 'sheathed') BAY50.fix(b.ent); } catch (e) { } }
    // v53: decide cargar a la bayoneta: enemigo cerca y visible, sin munición, recargando o por arrojo (oficiales/asalto más)
    if (b.kind !== 'mg' && b.role !== 'at' && b.mode !== 'resup' && b.tgt && b.los && !b.fleeing && b.td < 11 && b.td > 2.3 && !(b.chgT > 0) && (b.chgCd = (b.chgCd || 0) - ddt) <= 0) {
      b.chgCd = 1.2 + rnd() * 1.2;
      const bay = (() => { try { if (typeof BAY50 === 'undefined') return true; const st = BAY50.state(b.ent); return st !== 'fixing' && st !== 'drawing' && st !== 'unfixing' && st !== 'returning'; } catch (e) { return true; } })();
      const pr = (b.noAmmo || b.rel > 0 || b.mag <= 0 ? .7 : .25) + (b.kind === 'assault' || b.kind === 'officer' ? .1 : 0) + (b.td < 7 ? .3 : 0) - Math.min(1, b.sup || 0) * .15;
      /* doctrina: la carga es excepcional (moral, cohesión y orden del mando); sin doctrina, la probabilidad de siempre */
      if (bay && (HK.carga && b.ent && b.ent.dc ? HK.carga(b) : rnd() < pr)) { b.chgT = 4.5; S.st.charges = (S.st.charges || 0) + 1; }
    }
    // v53: la estocada no depende de tener munición, de no estar recargando ni de la cobertura
    if (b.tgt && b.los && b.kind !== 'mg' && b.role !== 'at' && b.td < 3.2 && !b.fleeing && (b.mcd = (b.mcd || 0) - ddt) <= 0) { // bayoneta
      let hit = false; try { if (typeof BAY50 !== 'undefined' && BAY50.thrust) hit = BAY50.thrust(b.ent, b.tgt === 'P' ? { g: P.g } : b.tgt); } catch (e) { hit = rnd() < .5; }
      b.mcd = 1.15 + rnd() * .4; b.cd = Math.max(b.cd, .6); b.chgT = 0; S.st.thrusts = (S.st.thrusts || 0) + 1;
      if (hit || rnd() < .4) { if (b.tgt === 'P') { if (P.inv <= 0 && !S.dead) hitP(26); } else if (b.tgt.inv <= 0) dmgBot(b.tgt, 55, b); }
    } else if (b.tgt && b.los && b.cd <= 0 && b.rel <= 0 && b.td < bw(b).rng && !b.fleeing && !b.noAmmo && b.dcFire !== 0 && !(b.chgT > 0 && b.td < 7) && !(b.retT > 0 && b.td > 8) && !(b.cv && b.cv.st !== 'peek')) {
      botShoot(b, b.tgt);
    }
    b.g.rotation.y = b.yaw;
    // animación (LOCO50 se engancha en animE / npcAnim11)
    if (b.lod < 2 && b.g.visible) {
      const e = b.ent; e.vx = b.vx; e.vz = b.vz;
      const hid = (b.cv && b.cv.st === 'hide') || b.sapT > 0, aiming = b.tgt && b.los && b.mode !== 'move' && !hid, dcc = b.dcCrouch > 0 && !hid;
      if (b.form === 'E') { e.aim = aiming || b.cd > bw(b).cd * .7 ? .3 : 0; S.anim = 1; try { animE(e, moving ? 1 : 0, 0, ddt, (!!hid && !moving) || dcc); } catch (er) { } S.anim = 0; }
      else { e.act = (hid && !moving) || dcc ? 'crouch' : aiming ? 'aim' : moving ? (b.mode === 'move' ? 'run' : 'walk') : 'idle'; try { npcAnim11(e, ddt); } catch (er) { } }
    }
  }

  /* ------------------------------------------------------------------ reaparición de bots */
  function respawnTick() {
    for (const b of S.bots) {
      if (!b.dead || S.t < b.respAt || b.g.parent) continue;   // espera a que el cadáver (ragdoll) se retire
      const sp = pickSpawn(b); if (!sp) { if (S.t > b.respAt + 40) { const n = S.M.chain[S.M.marks[b.team ? 6 : 0]]; placeBot(b, S.X + n[0] + (rnd() - .5) * 8, n[1] + (rnd() - .5) * 8, S.M.marks[b.team ? 6 : 0]); S.st.fbSpawn++; } continue; }
      placeBot(b, sp.x, sp.z, sp.ci); S.st.respawns[b.team]++; if (!hiddenFromPlayer(sp.x, sp.z)) S.st.visSpawn++;
    }
    S.eb.length = 0; for (const b of S.bots) if (b.form === 'E' && !b.dead) S.eb.push(b);
  }
  function allyListUpd() {
    S.allyEnts.length = 0;
    for (const b of S.bots) if (!b.dead && b.form === 'A') S.allyEnts.push(b.ent);
    S.allyDirty = 0;
  }

  /* ------------------------------------------------------------------ vehículos */
  function vehPlan() { const fk = (typeof VEH32.flakpz32 === 'function' ? ['flak'] : []).concat(typeof VEH32.flak88m32 === 'function' ? ['flak88'] : []); return (SIZES.indexOf(S.size) >= 2 ? ['tank', 'car', 'car'] : ['tank', 'car']).concat(fk); }   // [flakpanzer_bf] Flakpanzer A7V por bando
  function nearIdx(R0, x, z) { let k = 0, bd = 1e9; for (let i = 0; i < R0.length; i++) { const d = hyp(S.X + R0[i][0] - x, R0[i][1] - z); if (d < bd) { bd = d; k = i; } } return k; }
  function spawnVeh(team, kind, slot) {
    const side = team ? 'veyrn' : 'volsk', R0 = S.vr, dep = S.M.vdep[team];
    let v; try { v = kind === 'flak88' && VEH32.flak88m32 ? VEH32.flak88m32(side) : kind === 'flak' && VEH32.flakpz32 ? VEH32.flakpz32(side) : kind === 'tank' ? VEH32.tank32(side) : kind === 'car' ? VEH32.armcar32(side) : VEH32.truck32(side); } catch (e) { console.warn('CQ veh', e); return null; }
    v.ally = team === S.pt; v.cq = 1; v.cqTeam = team;
    const di = nearIdx(R0, S.X + dep[0], dep[1]), i0 = (di + 1 + slot * 2 <= R0.length - 2) ? di + 1 + slot * 2 : Math.max(1, di - 1 - slot * 2), rr = R0[i0]   /* [flakpanzer_bf] sin apilar vehículos en el extremo de la ruta */, nx = R0[i0 + (team ? -1 : 1)];
    const hd = Math.atan2(nx[0] - rr[0], nx[1] - rr[1]);
    vehSpawn32(v, rr[0], rr[1], hd);
    const rec = { v, team, kind, slot, ord: 0, deadT: -1 };
    S.veh.push(rec); vehGoal(rec, true); return rec;
  }
  function densify(R0, step) {
    const out = [];
    for (let i = 0; i < R0.length - 1; i++) { const a = R0[i], b = R0[i + 1], L = hyp(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    out.push(R0[R0.length - 1].slice()); return out;
  }
  function vehGoal(rec, force) {
    const v = rec.v, R0 = S.vr, team = rec.team, p = v.g.position;
    // bandera objetivo (con histéresis para no dar vueltas)
    let best = 0, bs = -9;
    for (const f of S.flags) {
      let sc = f.own === team ? ((f.disp || Math.abs(f.cap) < .99) ? 1 : .05) : (f.own === -1 ? 1 : 1.2);
      sc -= hyp(f.x - p.x, f.z - p.z) / 800; sc += rnd() * .25; if (rec.goal === f.i) sc += .45; if (sc > bs) { bs = sc; best = f.i; }
    }
    rec.ord = S.t;
    if (!force && best === rec.goal && !v.arrived) return;
    const f = S.flags[best]; rec.goal = best;
    const a = nearIdx(R0, p.x, p.z), b = nearIdx(R0, f.x, f.z);
    const path = []; if (a <= b) for (let i = a; i <= b; i++) path.push(R0[i]); else for (let i = a; i >= b; i--) path.push(R0[i]);
    if (path.length < 2) path.push([R0[b][0] + 2, R0[b][1] + (team ? 8 : -8)]);
    try { vehOrder32(v, { mode: 'advance', path }); } catch (e) { console.warn('CQ order', e); }
  }
  function vehKilled(v) {
    const rec = S.veh.find(r => r.v === v); if (!rec || rec.deadT >= 0) return;
    rec.deadT = S.t; S.st.vehLost[rec.team]++;
    if (!S.vq) S.vq = []; S.vq.push({ team: rec.team, kind: rec.kind, slot: rec.slot, t: S.t + VEH_RESP, old: rec });
    feed(rec.team === S.pt ? '✖ Perdimos ' + v.name : '★ ' + v.name.replace(/^el |^la /, '') + ' destruido');
  }
  function removeVeh(rec) {
    const v = rec.v; if (v.g.parent) v.g.parent.remove(v.g); v.on = false;
    if (v.ob) { const i = obstB.indexOf(v.ob); if (i >= 0) obstB.splice(i, 1); v.ob = null; }
    if (v.hit && typeof HIT9 !== 'undefined') { const i = HIT9.indexOf(v.hit); if (i >= 0) HIT9.splice(i, 1); v.hit = null; }
    const i = VEH32.list.indexOf(v); if (i >= 0) VEH32.list.splice(i, 1);
    const j = S.veh.indexOf(rec); if (j >= 0) S.veh.splice(j, 1);
  }
  function vehTick() {
    if (S.vq) for (let i = S.vq.length - 1; i >= 0; i--) {
      const q = S.vq[i]; if (S.t < q.t) continue;
      const c = S.M.vdep[q.team];
      if (!hiddenFromPlayer(S.X + c[0], c[1]) && S.t < q.t + 40) continue;
      S.vq.splice(i, 1); removeVeh(q.old);
      const r = spawnVeh(q.team, q.kind, q.slot); if (r) S.st.vehRespawn++;
    }
    for (const r of S.veh) { if (r.deadT >= 0 || !r.v.alive) continue; if (S.t - r.ord > 22 + r.slot * 5) vehGoal(r); }
  }

  /* ------------------------------------------------------------------ jugador */
  /* ranura 'lmg' del jugador (el motor sólo trae rifle, smg y revólver): V-MG 19 en Veyrn, ametralladora ligera LM-21 en Volskaya */
  function ensureLmg(team) {
    const W = P.weapons, st = team ? { mag: 26, max: 26, reserve: 156, cd: .13, dmg: 24, reload: 3.4, fov: 2 } : { mag: 30, max: 30, reserve: 210, cd: .1, dmg: 20, reload: 3.6, fov: 2 };
    if (!W.lmg) W.lmg = Object.assign({}, st); else Object.assign(W.lmg, st);
  }
  function loadout(cls, lo) {
    const team = S.pt, R = clsFor(cls, team, lo === undefined ? S.lo : lo), W = P.weapons;
    refill(R.gren);
    P.grenades = R.gren;
    W.rifle.reserve = 40; W.smg.reserve = 150; W.revolver.reserve = 28;
    for (const k in W) { W[k].mag = W[k].max; }
    let arm = R.arm.slice();
    if (arm.indexOf('lmg') >= 0) { ensureLmg(team); W.lmg.reserve = R.lmgRes || W.lmg.reserve; }
    if (arm.indexOf('atrifle') >= 0) {
      try { if (!W.atrifle && window.WEAPONS_VGAI && WEAPONS_VGAI.giveAtRifle) WEAPONS_VGAI.giveAtRifle(); } catch (e) { }
      if (!W.atrifle) arm = arm.filter(k => k !== 'atrifle').concat(arm.indexOf('rifle') < 0 ? ['rifle'] : []);
      else { W.atrifle.mag = W.atrifle.max; W.atrifle.reserve = Math.max(W.atrifle.reserve, 12); }
    }
    if (arm.indexOf('gewehr') >= 0 && !W.gewehr) arm = arm.map(k => k === 'gewehr' ? 'rifle' : k);   // sin el módulo del G-88: el fusil de siempre
    if (W.gewehr) { W.gewehr.mag = W.gewehr.max; W.gewehr.reserve = Math.max(W.gewehr.reserve || 0, 40); }
    if (R.smgRes) { W.smg.reserve = R.smgRes; W.smg.mag = W.smg.max; }
    P.cur = arm[0]; P.mg = false; P.rel = 0; P.reloading = null;
    S.arm = arm; S.R = R; S.lo = R.vi;
    try { for (const k in WNB[team]) { if (typeof WN17 === 'object') WN17[k] = WNB[team][k]; if (typeof WN18 === 'object') WN18[k] = WNB[team][k]; } } catch (e) { }
    if (typeof N17 !== 'undefined') N17.arm = arm.slice();
    if (typeof N18 !== 'undefined') N18.arm = arm.slice();
    S.cls = R.id;
  }
  function spawnPlayer(id) {
    const M = S.M, pt = S.pt;
    let ci = M.marks[pt ? 6 : 0];
    if (id && id !== 'base') { const f = S.flags.find(q => q.id === id); if (f && f.own === pt) ci = f.ci; }
    const n = M.chain[ci]; let x = S.X + n[0], z = n[1];
    for (let tr = 0; tr < 12; tr++) { const a = rnd() * 6.283, r = 2 + rnd() * 6, xx = S.X + n[0] + Math.cos(a) * r, zz = n[1] + Math.sin(a) * r; if (!blockedAt(xx, zz)) { x = xx; z = zz; break; } }
    P.g.position.set(x, lvFloor(x - S.X, z), z); P.vy = 0; P.mvx = P.mvz = 0;
    yaw = pt ? Math.PI : 0; pitch = 0;
    P.hp = 100; P.inv = 3; P.hit = 0; $('hurt').style.opacity = 0;
    S.dead = false; S.lastPl = '';
    const ov = document.getElementById('cq_dead'); if (ov) ov.style.display = 'none';
    S.allyDirty = 1;
  }
  function playerDown() {
    if (S.dead || S.over) return;
    S.dead = true; S.deadAt = S.t; S.st.pdeaths++; S.dpos = P.g.position.clone();
    P.hp = 1; P.inv = 1e9; deathsN++; try { dEl.textContent = '☠ ' + deathsN; } catch (e) { }
    S.tf[S.pt] = Math.max(0, S.tf[S.pt] - 1); S.st.deaths[S.pt]++; refreshTickets();
    showDead();
  }
  function showDead() {
    const ov = document.getElementById('cq_dead'); if (!ov) return;
    ov.style.display = 'flex'; S.pick = 'base';
    const sel = document.getElementById('cq_dcls'); if (sel) { sel.value = S.cls; fillLo(document.getElementById('cq_dlo'), S.cls, S.pt, S.lo); }
    deadUI();
  }
  function deadUI() {
    const ov = document.getElementById('cq_dead'); if (!ov || ov.style.display === 'none') return;
    const wait = Math.max(0, 5 - (S.t - S.deadAt)), t = document.getElementById('cq_dt');
    if (t) t.textContent = wait > 0 ? 'Reaparición en ' + Math.ceil(wait) + ' s' : 'Elegí dónde reaparecer';
    const bx = document.getElementById('cq_dsp'); if (!bx) return;
    const ids = ['base']; for (const f of S.flags) ids.push(f.id);
    if (bx.dataset.n !== '1') {
      bx.dataset.n = '1'; bx.innerHTML = '';
      for (const id of ids) { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.className = 'cqb'; b.addEventListener('click', () => { if (!b.disabled) { S.pick = id; deadUI(); } }); b.addEventListener('touchend', ev => { ev.preventDefault(); if (!b.disabled) { S.pick = id; deadUI(); } }, { passive: false }); bx.appendChild(b); }
    }
    for (const b of bx.children) {
      const id = b.dataset.id, f = id === 'base' ? null : S.flags.find(q => q.id === id);
      const ok = id === 'base' || (f.own === S.pt && !(f.n0 && f.n1));
      b.disabled = !ok; b.textContent = id === 'base' ? 'BASE' : id; b.title = id === 'base' ? S.M.bases[S.pt] : f.name;
      b.style.opacity = ok ? 1 : .35; b.classList.toggle('sel', S.pick === id);
      if (f) b.style.borderColor = COL[f.own === -1 ? 2 : f.own];
    }
    const go = document.getElementById('cq_dgo'); if (go) { go.disabled = wait > 0; go.style.opacity = wait > 0 ? .4 : 1; }
    const nm = document.getElementById('cq_dnm'); if (nm) { const f = S.pick === 'base' ? null : S.flags.find(q => q.id === S.pick); nm.textContent = f ? 'Bandera ' + f.id + ' · ' + f.name : S.M.bases[S.pt]; }
  }
  function deploy(id, cls, lo) {
    if (!S.dead) return false;
    if (S.t - S.deadAt < 5) return false;
    const pick = id || S.pick || 'base';
    const f = pick === 'base' ? null : S.flags.find(q => q.id === pick);
    const spawnId = !f || f.own !== S.pt || (f.n0 && f.n1) ? 'base' : pick;
    spawnPlayer(spawnId);
    const dl = document.getElementById('cq_dlo'), c2 = cls || (document.getElementById('cq_dcls') || {}).value || S.cls;
    loadout(c2, lo !== undefined ? lo : dl && !cls && dl.dataset.cls === c2 ? +dl.value : (c2 === S.cls ? S.lo : 0));
    return true;
  }

  function medicTick(dt) {
    const C = S.R || CLS[S.cls]; if (!C || !C.heal || S.dead) return;
    const pp = P.g.position; let healed = 0;
    for (const b of S.bots) {
      if (b.dead || b.team !== S.pt || b.ent.hp >= 100) continue;
      if (hyp(b.g.position.x - pp.x, b.g.position.z - pp.z) < 9) { b.ent.hp = Math.min(100, b.ent.hp + 9 * dt); b.hp = b.ent.hp; healed++; }
    }
    if (P.hp < 100 && P.hp > 1 && S.t - (S.hitT || 0) > 2.5) P.hp = Math.min(100, P.hp + 1.6 * dt);
    if (healed && S.t - (S.medFx || 0) > 1.5) { S.medFx = S.t; try { burst(pp.x, pp.y + 2, pp.z, 0x66ff88, 3, .5, 2); } catch (e) { } }
  }

  /* ------------------------------------------------------------------ fin de partida */
  function finish(winner) {
    if (S.over) return; S.over = true; CQ.over = true;
    const el = document.getElementById('cq_end'); const win = winner === S.pt;
    const mins = Math.floor(S.t / 60), secs = Math.floor(S.t % 60);
    if (el) {
      el.innerHTML = '<div class="cqc"><h2 style="color:' + (win ? '#8be29a' : '#ff8a6a') + '">' + (win ? 'VICTORIA' : 'DERROTA') + '</h2>' +
        '<div class="cqs">' + FNAME[winner] + ' ganó la conquista de ' + S.M.title + '</div>' +
        '<table class="cqt"><tr><td>Bajas enemigas (vos)</td><td><b>' + S.st.kills + '</b></td></tr><tr><td>Tus muertes</td><td><b>' + S.st.pdeaths + '</b></td></tr>' +
        '<tr><td>Banderas capturadas (vos)</td><td><b>' + S.st.caps + '</b></td></tr><tr><td>Banderas finales</td><td><b>' + S.c0 + ' – ' + S.c1 + '</b></td></tr>' +
        '<tr><td>Tickets finales</td><td><b>' + Math.ceil(S.tf[0]) + ' – ' + Math.ceil(S.tf[1]) + '</b></td></tr><tr><td>Tiempo</td><td><b>' + mins + ' min ' + secs + ' s</b></td></tr></table>' +
        '<button id="cq_menu" class="cqb big" type="button">VOLVER AL MENÚ</button> <button id="cq_again" class="cqb big" type="button">REPETIR</button></div>';
      el.style.display = 'flex';
      const go = () => { try { sessionStorage.removeItem('cq50'); } catch (e) { } try { if (window.AE && typeof AE.exit === 'function') { AE.exit(); return; } } catch (e) { } location.reload(); };
      document.getElementById('cq_menu').onclick = go;
      document.getElementById('cq_again').onclick = () => { try { sessionStorage.setItem('cq50', JSON.stringify(S.cfg)); } catch (e) { } location.reload(); };
    }
    try { document.exitPointerLock(); } catch (e) { }
    $('tc').style.display = 'none';
    S.winner = winner;
    playing = false;
  }

  /* ------------------------------------------------------------------ HUD */
  function buildUI() {
    if (document.getElementById('cq_hud')) { document.getElementById('cq_hud').remove(); }
    for (const id of ['cq_dead', 'cq_end', 'cq_css']) { const o = document.getElementById(id); if (o) o.remove(); }
    const css = '<style id="cq_css">' +
      '#cq_hud{position:fixed;left:0;right:0;top:calc(var(--st,0px) + 3px);display:flex;flex-direction:column;align-items:center;pointer-events:none;z-index:30;font-family:Georgia,serif;color:#fff}' +
      '.cq-bar{display:flex;align-items:center;gap:6px;background:rgba(14,12,9,.62);border:1px solid rgba(220,190,110,.45);border-radius:7px;padding:3px 8px}' +
      '.cq-tk{font:bold 15px Georgia;min-width:52px;text-align:center;line-height:1.05;text-shadow:0 1px 2px #000}.cq-tk small{display:block;font:10px Georgia;opacity:.85;letter-spacing:.5px}' +
      '.cq-fl{display:flex;gap:5px}.cq-fc{width:27px;text-align:center}.cq-fc b{display:block;width:25px;height:25px;line-height:23px;border-radius:50%;border:2px solid #a6a6a0;background:rgba(0,0,0,.45);font:bold 14px Georgia;margin:0 auto;box-sizing:border-box;text-shadow:0 1px 2px #000}' +
      '.cq-fc i{display:block;height:4px;margin:2px 1px 0;background:rgba(0,0,0,.55);border-radius:2px;overflow:hidden}.cq-fc u{display:block;height:100%;width:0;background:#a6a6a0}' +
      '.cq-fc.pl b{box-shadow:0 0 0 2px #fff}.cq-fc.dp b{animation:cqp .7s infinite alternate}@keyframes cqp{from{border-color:#ffd24a}to{border-color:#fff}}' +
      '#cq_msg{margin-top:5px;font:bold 17px Georgia;text-shadow:0 1px 4px #000,0 0 8px #000;opacity:0;transition:opacity .25s;text-align:center;padding:0 8px}' +
      '#cq_cap{margin-top:3px;display:none;width:150px;font:12px Georgia;text-align:center;text-shadow:0 1px 3px #000}#cq_cap i{display:block;height:6px;background:rgba(0,0,0,.6);border-radius:3px;overflow:hidden;margin-top:2px}#cq_cap u{display:block;height:100%;width:0}' +
      '#cq_dead,#cq_end{position:fixed;inset:0;z-index:1000;background:rgba(30,6,4,.72);display:none;align-items:center;justify-content:center;font-family:Georgia,serif;color:#f3e6c4;padding:12px;box-sizing:border-box}' +
      '#cq_end{background:rgba(8,8,6,.86)}.cqc{background:linear-gradient(180deg,#241a10,#140f08);border:2px solid #d4af37;border-radius:8px;padding:16px 18px;max-width:420px;width:100%;text-align:center;max-height:96vh;overflow:auto}' +
      '.cqc h2{margin:0 0 6px;font-size:26px;letter-spacing:3px}.cqs{font-size:13px;opacity:.9;margin-bottom:8px}.cqt{width:100%;border-collapse:collapse;margin:8px 0 12px;font-size:14px;text-align:left}.cqt td{padding:3px 4px;border-bottom:1px solid rgba(220,190,110,.25)}.cqt td:last-child{text-align:right}' +
      '.cqb{background:#3a2c1a;color:#f3e6c4;border:2px solid #a77b35;border-radius:6px;font:bold 15px Georgia;min-width:46px;min-height:44px;padding:6px 10px;margin:3px;cursor:pointer;touch-action:manipulation}.cqb.sel{background:#7a5518;border-color:#ffd24a}.cqb.big{background:linear-gradient(180deg,#e0b050,#9b7222);color:#120c06;padding:10px 16px}.cqb:disabled{cursor:default}' +
      '#cq_dcls{background:#302417;color:#f3e6c4;border:1px solid #a77b35;border-radius:5px;padding:9px;font:14px Georgia;width:100%;margin:4px 0}' +
      '@media (max-width:760px) and (min-height:600px){#cq_hud{left:calc(var(--sl,0px) + 152px);right:64px}.cq-bar{gap:3px;padding:3px 5px}.cq-tk{min-width:44px}}@media (max-height:480px){.cq-tk{font-size:13px}#cq_msg{font-size:15px}.cqc{padding:8px 12px}.cqc h2{font-size:20px;margin-bottom:2px}.cqb{min-height:38px;padding:4px 8px}}' +
      '</style>';
    document.head.insertAdjacentHTML('beforeend', css);
    const h = document.createElement('div'); h.id = 'cq_hud';
    h.innerHTML = '<div class="cq-bar"><div class="cq-tk" id="cq_t0"><span>300</span><small>VOLKSKAYA</small></div><div class="cq-fl" id="cq_fl"></div><div class="cq-tk" id="cq_t1"><span>300</span><small>VEYRN</small></div></div><div id="cq_msg"></div><div id="cq_cap"><span></span><i><u></u></i></div>';
    document.body.appendChild(h);
    const fl = h.querySelector('#cq_fl');
    for (const id of LET) { const d = document.createElement('div'); d.className = 'cq-fc'; d.id = 'cqf_' + id; d.innerHTML = '<b>' + id + '</b><i><u></u></i>'; fl.appendChild(d); }
    let opts = ''; for (const k in CLS) opts += '<option value="' + k + '">' + CLS[k].n + ' — ' + clsFor(k, S.pt, 0).desc + '</option>';
    const dd = document.createElement('div'); dd.id = 'cq_dead';
    dd.innerHTML = '<div class="cqc"><h2 style="color:#ff8a6a">ABATIDO</h2><div class="cqs" id="cq_dt"></div><div id="cq_dsp"></div><div class="cqs" id="cq_dnm"></div><select id="cq_dcls">' + opts + '</select><select id="cq_dlo"></select><button id="cq_dgo" class="cqb big" type="button">DESPLEGAR</button></div>';
    document.body.appendChild(dd);
    const dcs = dd.querySelector('#cq_dcls'), dlo = dd.querySelector('#cq_dlo');
    dlo.style.cssText = 'background:#302417;color:#f3e6c4;border:1px solid #a77b35;border-radius:5px;padding:9px;font:14px Georgia;width:100%;margin:4px 0';
    dcs.value = S.cls; fillLo(dlo, S.cls, S.pt, S.lo); dcs.addEventListener('change', () => fillLo(dlo, dcs.value, S.pt, 0));
    const go = () => deploy();
    dd.querySelector('#cq_dgo').addEventListener('click', go);
    dd.querySelector('#cq_dgo').addEventListener('touchend', e => { e.preventDefault(); go(); }, { passive: false });
    const en = document.createElement('div'); en.id = 'cq_end'; document.body.appendChild(en);
    document.body.classList.add('cq-on');
    if (S.pt === 1) { /* los chips ya muestran ambos bandos; marca del bando propio */ }
    h.querySelector('#cq_t' + S.pt + ' small').textContent = FNAME[S.pt] + ' ▼';
    h.querySelector('#cq_t' + (1 - S.pt) + ' small').textContent = FNAME[1 - S.pt];
    h.querySelector('#cq_t0').style.color = COL[0]; h.querySelector('#cq_t1').style.color = COL[1];
  }
  function refreshTickets() {
    const a = document.getElementById('cq_t0'), b = document.getElementById('cq_t1'); if (!a) return;
    const v0 = Math.max(0, Math.ceil(S.tf[0])), v1 = Math.max(0, Math.ceil(S.tf[1]));
    a.firstChild.textContent = v0; b.firstChild.textContent = v1;
    if (!S.over) { if (S.tf[0] <= 0) { S.tf[0] = 0; finish(1); } else if (S.tf[1] <= 0) { S.tf[1] = 0; finish(0); } }
  }
  function hudTxt() {
    const bf = S.bf; $('obj').style.display = 'none';
    const o = $('obj'); if (o) o.textContent = 'CONQUISTA · ' + (bf ? (bf.own === -1 ? 'Capturá' : bf.own === S.pt ? 'Defendé' : 'Tomá') + ' ' + bf.id + ' · ' + bf.name : 'Mantené las banderas');
    const am = $('ammo'); if (am) { const w = P.weapons[P.cur]; am.textContent = (CLS[S.cls] ? CLS[S.cls].n + ' · ' : '') + ((S.R && S.R.wn[P.cur]) || WNB[S.pt][P.cur] || P.cur) + (w ? (P.rel > 0 ? ' · RECARGANDO' : ' · ' + w.mag + ' / ' + w.reserve) : '') + ' · GRANADAS ' + P.grenades; }
  }
  function hudUpd() {
    for (const f of S.flags) {
      const d = document.getElementById('cqf_' + f.id); if (!d) continue;
      const col = f.own === -1 ? 2 : f.own, bb = d.firstChild, u = d.querySelector('u');
      bb.style.background = f.own === -1 ? 'rgba(0,0,0,.45)' : COL[f.own] + 'cc'; bb.style.borderColor = COL[col];
      const cp = f.own === -1 ? Math.abs(f.cap) : (Math.abs(f.cap) < 1 ? Math.abs(f.cap) : 0);
      u.style.width = Math.round(cp * 100) + '%'; u.style.background = COL[f.cap < 0 ? 0 : f.cap > 0 ? 1 : 2];
      d.classList.toggle('pl', f.pl); d.classList.toggle('dp', f.disp);
      flagVis(f);
    }
    const c = document.getElementById('cq_cap');
    if (c) {
      const h = S.here;
      if (h && !S.dead) { c.style.display = 'block'; const st = h.disp ? 'Disputada' : h.own === S.pt ? 'Bandera ' + h.id + ' propia' : 'Capturando ' + h.id; c.firstChild.textContent = st + ' · ' + Math.round(Math.abs(h.cap) * 100) + '%'; const u = c.querySelector('u'); u.style.width = Math.round(Math.abs(h.cap) * 100) + '%'; u.style.background = COL[h.cap < 0 ? 0 : 1]; }
      else c.style.display = 'none';
    }
    deadUI();
    // objetivo para brújula: bandera más cercana que no sea propia (o propia en disputa)
    let bf = null, bd = 1e9; const pp = P.g.position;
    for (const f of S.flags) { if (f.own === S.pt && !f.disp) continue; const d = hyp(f.x - pp.x, f.z - pp.z); if (d < bd) { bd = d; bf = f; } }
    S.bf = bf; if (bf) { L9.obj = [bf.x, bf.z]; } else L9.obj = null;
    hudTxt();
    const g = $('gar'); if (g) g.style.display = 'none';
    const mo = document.getElementById('bmo17'); if (mo) mo.style.display = 'none'; const ap = document.getElementById('bap18'); if (ap) ap.style.display = 'none';
  }

  /* marcadores en brújula y minimapa (sobre lo que dibuja hud_compass_vgai) */
  function drawMarks() {
    if (!S || !S.flags || !playing) return;
    const c = document.getElementById('mm27'), k = document.getElementById('cp27'); if (!c || !k || c.style.display === 'none') return;
    const hd = Math.atan2(-Math.sin(yaw), Math.cos(yaw)) * 180 / Math.PI, hdR = hd * Math.PI / 180;
    const fx = Math.sin(hdR), fz = -Math.cos(hdR), rx = Math.cos(hdR), rz = Math.sin(hdR), pp = P.g.position;
    { // minimapa (300x300, radio 50 m)
      const x = c.getContext('2d'), W = 300, C = 150, s = C / 50;
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.beginPath(); x.arc(C, C, C - 2, 0, 6.2832); x.clip();
      for (const f of S.flags) {
        const dx = f.x - pp.x, dz = f.z - pp.z; let mx = (dx * rx + dz * rz) * s, my = -(dx * fx + dz * fz) * s;
        const m = Math.hypot(mx, my), lim = C - 20; let edge = false; if (m > lim) { mx *= lim / m; my *= lim / m; edge = true; }
        x.fillStyle = COL[f.own === -1 ? 2 : f.own]; x.strokeStyle = f.disp ? '#ffd24a' : '#101010'; x.lineWidth = 3;
        x.beginPath(); x.arc(C + mx, C + my, edge ? 11 : 14, 0, 6.2832); x.fill(); x.stroke();
        x.fillStyle = '#fff'; x.font = 'bold 15px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(f.id, C + mx, C + my + 1);
      }
      for (const b of S.bots) { if (b.dead || b.team !== S.pt) continue; const dx = b.g.position.x - pp.x, dz = b.g.position.z - pp.z; const mx = (dx * rx + dz * rz) * s, my = -(dx * fx + dz * fz) * s; if (mx * mx + my * my > (C - 6) * (C - 6)) continue; x.fillStyle = COL[S.pt]; x.fillRect(C + mx - 2.5, C + my - 2.5, 5, 5); }
      x.restore();
    }
    { // brújula (880x68)
      const cx = k.getContext('2d'), CW = 880, FOV = 110;
      for (const f of S.flags) {
        const bd = (Math.atan2(f.x - pp.x, -(f.z - pp.z)) * 180 / Math.PI + 360) % 360;
        let rel = ((bd - hd + 540) % 360) - 180; if (Math.abs(rel) > FOV / 2) continue;
        const px = CW / 2 + (rel / (FOV / 2)) * (CW / 2 - 36);
        cx.fillStyle = COL[f.own === -1 ? 2 : f.own]; cx.strokeStyle = f.disp ? '#ffd24a' : '#101010'; cx.lineWidth = 3;
        cx.beginPath(); cx.arc(px, 30, 13, 0, 6.2832); cx.fill(); cx.stroke();
        cx.fillStyle = '#fff'; cx.font = 'bold 16px Georgia'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(f.id, px, 31);
      }
    }
  }

  /* ------------------------------------------------------------------ preparación de la partida */
  function begin() {
    const cfg = CQ.pend; CQ.pend = null; if (!cfg) return;
    const M = MAPS[cfg.map];
    S = CQ.S = {
      map: cfg.map, M, X: M.X, cfg, pt: cfg.faction === 'veyrn' ? 1 : 0, size: cl(+cfg.size || 12, 4, 40), cls: clsId(cfg.cls) || 'fusilero', lo: Math.max(0, +cfg.lo | 0),
      t: 0, fr: 0, tf: [TK0, TK0], c0: 2, c1: 2, over: false, dead: false, capK: +cfg.capK || 1, spdK: 1, log: [], here: null,
      st: { kills: 0, pdeaths: 0, caps: 0, botKills: [0, 0], bvb: 0, deaths: [0, 0], respawns: [0, 0], vehLost: [0, 0], vehRespawn: 0, hitsOnP: 0, fbSpawn: 0, visSpawn: 0, cvTaken: 0, cvArr: 0, cvBounds: 0, cvSearch: 0, cvFail: 0, cvSup: 0, cvStuck: 0, peeks: 0, gren: 0, grKills: 0, grHurt: 0, grHitP: 0, grWarn: 0, stuck: 0, stuckSnap: 0, grD: 0, grW: 0, grC: 0, grF: 0, hes: 0, panic: 0, retreats: 0, regroups: 0, refuse: 0, prio: 0, reloads: 0, noAmmo: 0, resup: 0, firstCap: -1, capEv: 0 }, gr: [], grPool: [], cvOn: true, cvN: 0, cvMax: 3,
      veh: [], vq: [], allyEnts: [], allyDirty: 1, losN: 0, losMax: 8, trc: 0, snd: 0, capT: 0, hudT: 0, medT: 0, respT: 0, vehT: 0, lodT: 0,
      draw: [85, 125, 175][cl(G.detail | 0, 0, 2)], lod0: 70, lod1: 150, msgT: 0
    };
    CQ.on = true; CQ.over = false; CQ.cfg = cfg; level = cfg.map;
    // anular lo que la campaña dejó en marcha
    try { if (cfg.map === 17) { clearAll17(); N17.arm = []; N17.at = null; } else { clearAll18(); N18.arm = []; } } catch (e) { console.warn('CQ clear', e); }
    L9.cine = 0; L9.tick = null; L9.obj = null; L9.tgts = []; L9.def = false; try { L13.tq = []; L13.ev = {}; } catch (e) { }
    try { if (cfg.map === 17 && typeof atmo17 === 'function') atmo17(2); else if (cfg.map === 18) sky18(M.sky); } catch (e) { }
    $('fade12').style.opacity = 0; $('tc').style.display = 'block'; playing = true;
    S.vr = densify(M.vroute, 18);
    S.stuckLog = []; buildLos(); buildCover(); buildFlags(); buildUI(); try { const tg = performance.now(); pelGrid(); S.st.pel.grid = Math.round(performance.now() - tg); } catch (e) { S.pg = null; console.warn('CQ pelotones', e); }
    S.frames = 0; for (const id of ['score', 'combo', 'style']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    createArmies();
    // jugador
    spawnPlayer(cfg.spawn && cfg.spawn !== 'base' ? cfg.spawn : 'base');
    loadout(S.cls, S.lo);
    S.dead = false;
    // goals iniciales
    for (const t of [0, 1]) for (const s of S.sq[t]) pickGoal(s);
    deployInitial();
    // vehículos
    hookVeh();
    for (const team of [0, 1]) vehPlan().forEach((k, i) => spawnVeh(team, k, i));
    // enemigos aliados para VEH32
    allyListUpd();
    frustumUpd();
    refreshTickets(); hudUpd();
    toast('Conquista · ' + M.title + ' · ' + S.size + ' vs ' + S.size, '#ffd24a');
    say('Conquista: capturá las banderas A–E. ' + FNAME[S.pt] + ' (vos) contra ' + FNAME[1 - S.pt] + '.', 5);
  }
  function hookVeh() {
    if (S.vhook) return; S.vhook = 1;
    const pa = VEH32.allies, ph = VEH32.onAllyHit, pk = VEH32.onKill;
    VEH32.allies = () => CQ.on && S ? S.allyEnts : (pa ? pa() : []);
    VEH32.onAllyHit = (n, d) => { if (CQ.on && S && n && n.cqb) { dmgBot(n.cqb, d * .75, null); return; } if (ph) return ph(n, d); };
    VEH32.onKill = v => { try { if (pk) pk(v); } catch (e) { } if (CQ.on && S && v.cq) vehKilled(v); };
  }

  /* ------------------------------------------------------------------ bucle */
  function tick(dt) {
    const t0 = performance.now();
    if (S.over) return;
    dt = Math.min(dt, .12);
    S.t += dt; S.fr++; S.losN = 0; S.snd = 0; S.trc = 0; S.cvN = 0;
    for (const t of [0, 1]) for (const q of S.sq[t]) if (q.grCd > 0) q.grCd -= dt;
    if (S.gr.length) grUpd(dt);
    if (S.fr % 3 === 0) frustumUpd();
    if (S.pt >= 0) { S.capT += dt; if (S.capT >= .25) { capture(S.capT); S.capT = 0; } }
    // escuadras: objetivos
    for (const t of [0, 1]) for (const s of S.sq[t]) { s.gT -= dt; if (s.gT <= 0 || S.sqRe) { if (s.gT <= 0 || rnd() < .5) pickGoal(s); } }
    S.sqRe = 0;
    try { pelTick(dt); } catch (e) { if (!S.perr) { S.perr = 1; console.warn('CQ pel', e); } }
    for (let i = 0; i < S.bots.length; i++) { try { botFrame(S.bots[i], dt); } catch (e) { if (!S.berr) { S.berr = 1; console.warn('CQ bot', e); } } }
    S.respT += dt; if (S.respT > .5) { S.respT = 0; respawnTick(); }
    S.vehT += dt; if (S.vehT > 1) { S.vehT = 0; vehTick(); }
    if (S.allyDirty) allyListUpd();
    medicTick(dt);
    // jugador muerto: congelado
    if (S.dead) { P.g.position.copy(S.dpos); P.mvx = P.mvz = 0; P.vy = 0; P.hp = 1; P.inv = 1e9; }
    S.hudT += dt; if (S.hudT > .2) { S.hudT = 0; hudUpd(); } else hudTxt();
    const ms = performance.now() - t0; PERF.n++; PERF.ms += ms; PERF.tot += ms; if (ms > PERF.max) PERF.max = ms;
  }
  function lvUpd(dt, lv) {   // reemplazo de updT17/updT18
    const X = S.X, M = S.M, pp = P.g.position;
    try { if (lv === 17) fx17(dt, false); else fx18(dt, false); } catch (e) { if (!S.fxe) { S.fxe = 1; console.warn('CQ fx', e); } }
    pp.x = cl(pp.x, X + M.bounds[0], X + M.bounds[1]); pp.z = cl(pp.z, M.bounds[2], M.bounds[3]);
    const f = lvFloor(pp.x - X, pp.z); if (pp.y < f) { pp.y = f; P.vy = Math.max(0, P.vy); P.gnd = true; }
  }

  /* ------------------------------------------------------------------ envoltorios (solo actúan con CQ.on) */
  { const _g = typeof go17 === 'function' ? go17 : null; if (_g) go17 = function () { if (CQ.pend && CQ.pend.map === 17) return begin(); return _g.apply(this, arguments); }; }
  { const _g = typeof go18 === 'function' ? go18 : null; if (_g) go18 = function () { if (CQ.pend && CQ.pend.map === 18) return begin(); return _g.apply(this, arguments); }; }
  { const _u = updT17; updT17 = function (dt) { if (CQ.on && S && level === 17) return lvUpd(dt, 17); return _u.apply(this, arguments); }; }
  { const _u = updT18; updT18 = function (dt) { if (CQ.on && S && level === 18) return lvUpd(dt, 18); return _u.apply(this, arguments); }; }
  { const _u = update; update = function (dt) {
      if (playing && !(CQ.on && S)) CQ.played = true;
      if (!CQ.on || !S || !playing || S.over) return _u(dt);
      // antes: los bots-enemigos quedan inertes para la IA nativa (alert alto) y sin velocidad propia
      for (let i = 0; i < S.eb.length; i++) { const e = S.eb[i].ent; e.alert = 99; e.vx = e.vz = 0; }
      _u(dt);
      if (!playing || !S || S.over) return;
      tick(dt);
    }; }
  { const _e = end; end = function (w) {
      if (CQ.on && S && !CQ._end) { if (!w && !S.over) { playerDown(); } return; }
      return _e.apply(this, arguments); }; }
  { const _h = hitP; hitP = function (d) { if (CQ.on && S) { if (S.dead) return; S.hitT = S.t; } return _h.apply(this, arguments); }; }
  { const _h = hurt; hurt = function (e, d, m, by) {
      if (e && e.cq) {   // daño que no viene de mi IA: del jugador, granadas, vehículos
        if (!by) e.lastBy = null;
        const b = e.cqb;
        if (b && b.inv > 0) return;
        if (b && S && !b.tgt && !S.dead && S.pt !== b.team) { b.tgt = 'P'; b.tgtT = 4; }
        const r = _h.apply(this, arguments); e.alert = 99; if (b) b.hp = e.hp; return r;
      }
      return _h.apply(this, arguments); }; }
  { const _k = kill; kill = function (e) {
      if (e && e.cq && CQ.on && S) {
        const by = e.lastBy;
        const r = _k.apply(this, arguments);
        const b = e.cqb; if (b) { if (!by) S.st.kills++; botDown(b); }
        return r;
      }
      return _k.apply(this, arguments); }; }
  /* drops: los regula COMBAT50 (combat_v50.js) con tabla por tipo y dificultad */
  { const _a = animE; animE = function (e, ax, az, dt, c) { if (e && e.cq && !(S && S.anim)) return; return _a.apply(this, arguments); }; }
  { const _f = fire; fire = function () { if (CQ.on && S && S.dead) return; return _f.apply(this, arguments); }; }
  { const _f = throwG; throwG = function () { if (CQ.on && S && S.dead) return; return _f.apply(this, arguments); }; }
  { const _f = swap; swap = function () { if (CQ.on && S && S.dead) return; return _f.apply(this, arguments); }; }
  /* el sable de la clase Oficial: pasados los niveles de la campaña (> 12) el motor sólo dibuja la pistola en primera persona; con el sable
     en la mano (o mientras dura el tajo) se muestra el sable de caballería (VM32.R.sb) */
  try { const _k = vmKey32; vmKey32 = function () { if (CQ.on && S && !P.mg && P.cur === 'sword' && VM32.R && VM32.R.sb) return 'sb'; return _k.apply(this, arguments); }; } catch (e) { console.warn('CQ vmKey32', e); }
  { const _f = interact; interact = function () { if (CQ.on && S && S.dead) return; return _f.apply(this, arguments); }; }
  function hookMM() {   // después de que V.GAI instale su brújula unificada (DOMContentLoaded)
    if (typeof mm27 !== 'function' || mm27._cq) return;
    const _m = mm27, w = function (dt) { const r = _m.apply(this, arguments); if (CQ.on && S) { try { drawMarks(); } catch (e) { } } return r; };
    w._cq = 1; w._vgai = _m._vgai; mm27 = w;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookMM); else hookMM();
  /* el viejo botón DESPLEGAR del menú Battlefield ya no arranca la campaña: arranca conquista */

  /* ------------------------------------------------------------------ menú (reutiliza el de V.GAI) */
  function defaultSize() { const d = G.detail | 0; return d === 0 ? 8 : d >= 2 ? 20 : 12; }
  function fillSpawn(map) {
    const sel = document.getElementById('bf_mod_spawn'); if (!sel) return; const M = MAPS[map], v = sel.value;
    let h = '<option value="base">Base (' + M.bases[0] + ' / ' + M.bases[1] + ' según bando)</option>';
    LET.forEach((l, i) => { h += '<option value="' + l + '">Bandera ' + l + ' — ' + M.names[i] + (i < 2 ? ' (Volkskaya)' : i > 2 ? ' (Veyrn)' : ' (neutral)') + '</option>'; });
    sel.innerHTML = h; sel.value = v && sel.querySelector('option[value="' + v + '"]') ? v : 'base';
  }
  function cfgFromDOM() {
    const g = id => (document.getElementById(id) || {}).value;
    let sp = g('bf_mod_spawn') || 'base'; if (/^flag[A-E]$/.test(sp)) sp = sp.slice(4);
    return { map: +g('bf_mod_map') || 17, faction: g('bf_mod_faction') || 'volkskaya', cls: g('bf_mod_class') || 'fusilero', lo: +g('bf_mod_lo') || 0, spawn: sp, size: +g('bf_mod_size') || defaultSize() };
  }
  /* selects de clase y de cargamento según el bando (0/1): el texto sale de clsFor, así coincide con las armas reales */
  function fillCls(sel, team, cur) {
    if (!sel) return; let h = ''; for (const k in CLS) h += '<option value="' + k + '">' + CLS[k].n + ' — ' + clsFor(k, team, 0).desc + '</option>';
    sel.innerHTML = h; sel.value = clsId(cur) || 'fusilero';
  }
  function fillLo(sel, cls, team, cur) {
    if (!sel) return; const R = clsFor(cls, team, 0); sel.dataset.cls = R.id;
    sel.innerHTML = R.vn.map((n, i) => { const q = clsFor(R.id, team, i); return '<option value="' + i + '">' + n + ' — ' + q.arm.map(k => q.sn[k] || k).join(' + ') + ' · ' + q.gren + ' gran.</option>'; }).join('');
    sel.value = String(Math.min(cur | 0, R.vn.length - 1)); sel.parentNode && (sel.style.display = R.vn.length > 1 ? '' : 'none');
  }
  const facTeam = v => (v === 'veyrn' ? 1 : 0);
  function hookMenu() {
    const modal = document.getElementById('bf_modal'); if (!modal || modal._cq) return !!(modal && modal._cq);
    modal._cq = 1;
    const lab = (id, txt) => { const s = document.getElementById(id); if (s && s.parentNode) { const l = s.parentNode.querySelector('.bf-lbl'); if (l) l.textContent = txt; } };
    lab('bf_mod_faction', 'TU BANDO (el otro lo juegan los bots)'); lab('bf_mod_spawn', 'PUNTO DE DESPLIEGUE INICIAL');
    const fs = document.getElementById('bf_mod_faction'); if (fs) fs.innerHTML = '<option value="volkskaya" selected>República de Volkskaya</option><option value="veyrn">Imperio Veyrn</option>';
    const cs = document.getElementById('bf_mod_class');
    if (cs) {
      fillCls(cs, facTeam(fs && fs.value), 'assault');
      let lo = document.getElementById('bf_mod_lo');
      if (!lo) { lo = document.createElement('select'); lo.id = 'bf_mod_lo'; lo.className = cs.className; lo.style.marginTop = '6px'; cs.parentNode.appendChild(lo); }
      fillLo(lo, cs.value, facTeam(fs && fs.value), 0);
      const re = () => { const t = facTeam(fs && fs.value), cur = cs.value; fillCls(cs, t, cur); fillLo(lo, cs.value, t, 0); };
      cs.addEventListener('change', () => fillLo(lo, cs.value, facTeam(fs && fs.value), 0));
      if (fs) fs.addEventListener('change', re);
    }
    const ms = document.getElementById('bf_mod_map'); if (ms) ms.addEventListener('change', () => fillSpawn(+ms.value));
    fillSpawn(ms ? +ms.value : 17);
    const row = document.getElementById('bf_mod_go'); const dd = defaultSize();
    if (row && row.parentNode && !document.getElementById('bf_mod_size')) {
      const f = document.createElement('div'); f.className = 'bf-field';
      f.innerHTML = '<label class="bf-lbl">TAMAÑO DE LOS EJÉRCITOS (por bando)</label><select id="bf_mod_size" class="bf-sel">' + SIZES.map(n => '<option value="' + n + '"' + (n === dd ? ' selected' : '') + '>' + n + ' vs ' + n + (n === dd ? ' (sugerido según tus gráficos)' : '') + (n === 32 ? ' · exige un equipo potente' : '') + '</option>').join('') + '</select>' +
        '<div style="font-size:11px;opacity:.8;margin-top:6px;line-height:1.35">Conquista: 5 banderas (A–E), 300 tickets por bando, vehículos por bando, reaparición con espera. Los bots del otro bando te disparan; los de tu bando te cubren.</div>';
      row.parentNode.parentNode.insertBefore(f, row.parentNode);
    }
    // captura el clic de DESPLEGAR antes que el manejador viejo (que solo arrancaba la campaña)
    modal.addEventListener('click', ev => {
      const t = ev.target; if (!t || t.id !== 'bf_mod_go') return;
      ev.stopImmediatePropagation(); ev.preventDefault();
      modal.style.display = 'none';
      const cfg = cfgFromDOM();
      try { if (window.BATTLEFIELD_VGAI) { BATTLEFIELD_VGAI.selectedMap = cfg.map; BATTLEFIELD_VGAI.selectedFaction = cfg.faction; BATTLEFIELD_VGAI.selectedClass = cfg.cls; BATTLEFIELD_VGAI.inBattlefield = false; } } catch (e) { }
      CQ.launch(cfg);
    }, true);
    return true;
  }
  function menuInit() { if (hookMenu()) return; let n = 0; const iv = setInterval(() => { if (hookMenu() || ++n > 60) clearInterval(iv); }, 250); }

  /* ------------------------------------------------------------------ API pública */
  CQ.launch = function (cfg) {
    cfg = Object.assign({ map: 17, faction: 'volkskaya', cls: 'fusilero', spawn: 'base', size: defaultSize() }, cfg || {});
    if (!MAPS[cfg.map]) cfg.map = 17;
    const dirty = CQ.played || playing || (typeof N17 !== 'undefined' && (N17.built || (typeof N18 !== 'undefined' && N18.built)));
    if (dirty) { try { sessionStorage.setItem('cq50', JSON.stringify(cfg)); } catch (e) { } location.reload(); return 'reload'; }
    CQ.pend = cfg;
    const s = document.getElementById('lvsel'); s.value = String(cfg.map); s.dispatchEvent(new Event('change', { bubbles: true }));
    document.getElementById('go').click();
    return 'go';
  };
  CQ.S = null;
  CQ.api = { S: () => S, bw, BW, supplyPoint, cvRelease, stepTo, los, brainOn, lvFloor };
  CQ.maps = MAPS; CQ.classes = CLS; CQ.update = tick; CQ.clsFor = clsFor; CQ.clsId = clsId; CQ.atVsVeh = atVsVeh; CQ.alias = CLS_ALIAS; CQ.wn = WNB; CQ.sn = SN;
  CQ.dbg = function () {
    if (!S) return null;
    const alive = [0, 0], av = [0, 0]; for (const b of S.bots) if (!b.dead) alive[b.team]++;
    for (const r of S.veh) if (r.v.alive) av[r.team]++;
    return {
      t: +S.t.toFixed(1), tickets: [Math.ceil(S.tf[0]), Math.ceil(S.tf[1])], flags: S.flags.map(f => f.id + ':' + f.own + ':' + f.cap.toFixed(2) + (f.disp ? 'D' : '') + ' ' + f.n0 + '/' + f.n1), alive, vehAlive: av, vehs: S.veh.length, vq: (S.vq || []).length,
      st: S.st, dead: S.dead, over: S.over, winner: S.winner, size: S.size, pt: S.pt, cls: S.cls, lo: S.lo, arm: S.arm, enemies: enemies.length, corpses: corpses.length, picks: picks.length, logN: S.log.length
    };
  };
  CQ.perf = function () { const r = { frames: PERF.n, msAvg: +(PERF.ms / Math.max(1, PERF.n)).toFixed(3), msMax: +PERF.max.toFixed(2) }; PERF.n = 0; PERF.ms = 0; PERF.max = 0; return r; };
  CQ.flagsInfo = () => S && S.flags.map(f => ({ id: f.id, name: f.name, lx: Math.round(f.lx), z: Math.round(f.z), own: f.own, cap: +f.cap.toFixed(2) }));
  CQ.state = () => S;
  CQ.pelotones = () => S && { st: S.st.pel, sq: [0, 1].map(t => S.sq[t].map(q => ({ goal: q.goal, man: q.man, side: q.side, pts: q.ruta ? q.ruta.length : 0, ruta: q.ruta ? q.ruta.filter((_, i) => i % 3 === 0).map(r => [Math.round(r[0] - S.X), Math.round(r[1])]) : null, vivos: q.m.filter(m => !m.dead).length, enRuta: q.m.filter(m => !m.dead && m.ri !== undefined && !m.rOff).length }))) };
  CQ.floor = (x, z) => S ? lvFloor(x - S.X, z) : 0;
  CQ.addCover = addCoverBox; CQ.dropCover = dropCoverBox;
  CQ.brain = v => { try { if (typeof BRAIN50 !== 'undefined' && BRAIN50 && BRAIN50.setOn) return BRAIN50.setOn(!!v); } catch (e) { } return false; };
  CQ.brainStats = () => { if (!S) return null; let f = 0, m = 0, n = 0, d = 0, a = 0; for (const b of S.bots) if (!b.dead && b.br) { f += b.br.fear; m += b.br.mor; d += b.br.disc; a += b.br.agg; n++; } const s = S.st; return { on: brainOn(), n, fearAvg: +(f / Math.max(1, n)).toFixed(3), morAvg: +(m / Math.max(1, n)).toFixed(3), discAvg: +(d / Math.max(1, n)).toFixed(2), aggAvg: +(a / Math.max(1, n)).toFixed(2), hes: s.hes, panic: s.panic, retreats: s.retreats, regroups: s.regroups, refuse: s.refuse, prio: s.prio, gren: s.gren, grKills: s.grKills, reloads: s.reloads, noAmmo: s.noAmmo, resup: s.resup, firstCap: s.firstCap, capEv: s.capEv, bvb: s.bvb, deaths: s.deaths.slice(), bound: (window.AETH && AETH.v40 && AETH.v40.soldiers) ? AETH.v40.soldiers.stats.bound : null }; };
  CQ.setTickets = (a, b) => { if (S) { S.tf[0] = a; S.tf[1] = b === undefined ? a : b; refreshTickets(); } };
  CQ.killPlayer = () => { if (S && !S.dead) { P.hp = 0; playerDown(); return true; } return false; };
  CQ.deploy = deploy;
  CQ.killVehicles = team => { if (!S) return 0; let n = 0; for (const r of S.veh) if ((team === undefined || r.team === team) && r.v.alive) { VEH32.kill(r.v, 'test'); n++; } return n; };
  CQ.setSpeed = k => { if (S) S.spdK = k; };
  CQ.setCapK = k => { if (S) S.capK = k; };
  CQ.stop = function () { if (!CQ.on) return; CQ.on = false; S = CQ.S = null; };

  /* arranque: menú y relanzamiento tras recarga */
  menuInit();
  try {
    const sv = sessionStorage.getItem('cq50');
    if (sv) {
      sessionStorage.removeItem('cq50'); const cfg = JSON.parse(sv);
      /* tras recargar no hay gesto del usuario: el bloqueo del puntero rechazaría la promesa (error de página) */
      try { const P0 = Element.prototype.requestPointerLock; Element.prototype.requestPointerLock = function () { try { const r = P0.apply(this, arguments); if (r && r.catch) r.catch(() => { }); return r; } catch (e) { } }; } catch (e) { }
      let n = 0; const iv = setInterval(() => { if (document.getElementById('go') && document.getElementById('lvsel') && typeof startLevel17 === 'function' && (++n > 3)) { clearInterval(iv); try { CQ.launch(cfg); } catch (e) { console.warn('CQ relaunch', e); } } else if (n > 80) clearInterval(iv); }, 200);
    }
  } catch (e) { }
})();
