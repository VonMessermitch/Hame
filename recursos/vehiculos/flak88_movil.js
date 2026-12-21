/* =====================================================================================================
   recursos/vehiculos/flak88_movil.js · «Flak 88 móvil»: la plancha y el tren de rodaje del A7V agrandados
   (×1,35) como afuste autopropulsado del Flak 18/36 de 88 mm (GLB riggeado de recursos/artilleria/flak88_glb.js).

   · Plantilla VEH32 'flak88pz' (cacheada por bando y detalle). Torre = giro del Flak (tur0), cuna = gun0, boca = muz0,
     así la IA de VEH32 apunta, eleva, retrocede y dispara como con cualquier cañón (kind 'gun', calibre grande).
   · La cruz del Flak va girada 45° para que las patas apoyen sobre la plancha.
   · Plancha propia (flak88_plataforma.js): elevada a DECK 2,95 m, franja de 5,2 m + disco de servicio de radio 3,55 m
     (el giro de la cureña y los pies de la dotación caen siempre dentro), barandas, estribos y escalera de popa,
     cajones de munición anclados y armero de vainas. Bajo la plancha: conductor adelante (visor), motor atrás con escapes.
   · MEDIDAS Y PUESTOS PARA LA DOTACIÓN: FLAK88M.DIM (= v.f88dim). Ver la cabecera de flak88_plataforma.js:
     DECK, FZ, YAW_Y, PAD_R, RADIOS.pie (3,3 m máx. desde (0,FZ)), PUESTOS, CAJONES, ARMERO, CONDUCTOR, MOTOR, ESCAPES.
   · Dotación (soldados del motor, mkSoldier, con poses por articulación; hitbox propia, mueren y se relevan, ver «dotación»):
       Comandante     de pie en la proa: prismáticos cuando hay blanco, señala al disparar
       Apuntador      sentado a la izquierda de la cureña: manivela de dirección (gira con la torre)
       Apuntador      sentado a la derecha: manivela de elevación
       Cargador       detrás de la culata: recibe el proyectil, lo lleva a la recámara y lo empuja
       Municionero ×2 en la popa: se agacha al cajón, saca el proyectil y se lo pasa al cargador
     El ciclo de carga va atado al tiempo de recarga del cañón (mount.cd): si no hay blanco, la dotación espera.
     Al destruirse: se oscurece, el cañón queda caído y la dotación cae sobre la plancha.
   · Sonido: Flak88Fire1 al disparar y flak_reload al cerrar la recámara (samp34).
   API: VEH32.flak88m32(side) / window.flak88m32(side) -> vehículo VEH32.
   ===================================================================================================== */
(function () {
  'use strict';
  if (typeof THREE === 'undefined' || !window.FLAKPANZER_A7V || typeof VEH32 === 'undefined' || typeof vhInst32 !== 'function' || typeof flak88_30 !== 'function') return;
  const T3 = THREE, FK = window.FLAKPANZER_A7V, D = FK.DIM, SC = 1.35, PL = window.FLAK88M, PI = Math.PI;
  const DIM = PL ? PL.DIM : null;                               // medidas de la plancha nueva (flak88_plataforma.js); sin él, la plancha vieja del A7V ×1,35
  const DECK = DIM ? DIM.DECK : 1.87 * SC, FZ = DIM ? DIM.FZ : 0.6;

  /* ---------- munición ---------- */
  let SHELLG = null, SHELLM = null;
  function shellMesh() {
    if (window.TAIKINKIT && TAIKINKIT.proyectil) { try { const m = TAIKINKIT.proyectil(); if (m) return m; } catch (e) { } }
    if (!SHELLG) {
      const pts = [[0, -.375], [.062, -.375], [.06, .2], [.05, .3], [.012, .372], [0, .375]].map(p => new T3.Vector2(p[0], p[1]));
      SHELLG = new T3.LatheGeometry(pts, 10); SHELLM = new T3.MeshStandardMaterial({ color: 0xb08a3a, metalness: .7, roughness: .4 });
    }
    return new T3.Mesh(SHELLG, SHELLM);
  }
  /* ---------- plantilla ---------- */
  function tpl(side) {
    const inst = FK.crear({ detalle: vhDet32(), bando: side === 'volsk' ? 'volsk' : 'veyrn', plataforma: PL ? 'tren' : true });
    const g = inst.group, body = g.getObjectByName('fk_cuerpo'); body.scale.setScalar(SC);
    if (PL) g.add(PL.construir(side === 'volsk' ? 'volsk' : 'veyrn', vhDet32()));       // plancha elevada, casco inferior (conductor, motor, escape), accesos, cajones y armero
    const f = flak88_30({}); f.name = 'f88m'; f.userData.baseRot = PI / 4; f.position.set(0, DECK, FZ); g.add(f);
    const u = f.userData; u.yaw.name = 'tur0'; u.pitch.name = 'gun0'; u.muzzles[0].name = 'muz0';
    return { g, spec: {
      type: 'tank', name: 'el Flak 88 móvil', hp: 3000, armB: .02, armX: .4, vmax: 2.4, turn: .24, acc: .6,
      hw: DIM ? DIM.PAD_R : D.hw * SC, hd: D.hd * SC, h: DECK + 2.1, cz: D.cz * SC, zf: D.zf * SC, zb: D.zb * SC, crewHp: 0,
      mounts: [{ n: '0', kind: 'gun', cal: 1.4, rng: 280, yr: .45, arc: 9, cd: 7, dmg: 120, r: 6, vs: 'both' }] } };
  }
  VEH32.cls.flak88m = { speed: 2.0, road: 2.6, acc: .4, brake: 1.2, turn: .26, wheeled: false, armor: 'heavy', detect: 220, attack: 260, standoff: 90, tactics: 'assault', retreat: .35, smoke: 1, cover: 18 };
  VEH32.clsOf.flak88pz = 'flak88m';

  /* ---------- dotación ----------
     Seis mkSoldier (el motor los viste con FPSC/SOLDPROC si corresponde) con poses por articulación, mezcladas cada
     cuadro. Apuntadores y cargador viajan en el giro (yaw) y giran con la cureña; comandante y municioneros en la plancha.
     Ciclo de carga atado a la recarga real del cañón (m.cd): el municionero se agacha al cajón, saca el proyectil (malla
     real, en las manos), camina hasta el cargador (que se da vuelta a recibirlo), se lo pasa; el cargador lo lleva a la
     recámara y lo empuja; al disparar sale la vaina vacía por atrás y rebota en la plancha. Telegrafía del disparo
     (m.tele): el comandante da la señal con el brazo y los demás se tapan los oídos y se agachan; retroceso: todos se
     sacuden. Cada operario tiene hitbox propia (HIT9, adelante de la del vehículo): 100 de vida, cae al morir; si muere
     el cargador lo reemplaza un municionero; sin municioneros la recarga tarda ×1,8, sin apuntadores la torre gira a ,35;
     sin nadie vivo el cañón no dispara. */
  const COAT = { volsk: 0x5e6a52, veyrn: 0x383c46 };
  const YAWY = DIM && DIM.YAW_Y != null ? DIM.YAW_Y : .9, PIE_R = DIM && DIM.RADIOS ? DIM.RADIOS.pie : 3.3;
  const PUE = DIM && DIM.PUESTOS ? DIM.PUESTOS : { comandante: { x: .95, z: 5.0, ry: 0 }, municion: { x: .6, z: -4.2, ry: PI }, municion2: { x: -.8, z: -4.4, ry: PI * .8 } };
  const CAJ = DIM && DIM.CAJONES ? DIM.CAJONES : [{ x: -1.05, z: -5.1, top: DECK + .4 }, { x: 1.05, z: -5.1, top: DECK + .4 }];
  const _w = new T3.Vector3(), _w2 = new T3.Vector3();
  /* plancha transitable (marco del vehículo): franja central + disco de servicio alrededor del pivote */
  const PADR = DIM ? DIM.PAD_R : 2.9, FHW = DIM ? DIM.FRANJA_HW : 1.9, ZPROA = DIM ? DIM.Z_PROA : 5.6, ZPOPA = DIM ? DIM.Z_POPA : -6.2, DZD = Math.sqrt(Math.max(0, PADR * PADR - FHW * FHW));
  function medioAncho(z) { const d = Math.abs(z - FZ); return d < DZD ? Math.sqrt(PADR * PADR - d * d) : FHW; }
  function soldado(side, par, x, y, z, ry, rol) {
    const s = mkSoldier({ coat: COAT[side] || 0x5a5a4a, hatC: side === 'volsk' ? 0x4e5a46 : 0x30343a });
    s.position.set(x, y, z); s.rotation.y = ry || 0; par.add(s); s.userData.f88crew = 1;
    const ud = s.userData; for (const k of ['mR', 'mL']) if (ud[k]) ud[k].visible = false;
    s.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const c = { g: s, ud, rol, rol0: rol, ry0: ry || 0, x0: x, y0: y, z0: z, k: Math.random() * 9, sh: null, hp: 100, vivo: true, wp: new T3.Vector3(), mv: 0 };
    if (rol === 'comandante' && ud.hd) { const bm = new T3.MeshStandardMaterial({ color: 0x1a1a18, metalness: .5, roughness: .5 }); c.bino = new T3.Group(); for (const s2 of [-1, 1]) { const t = new T3.Mesh(new T3.CylinderGeometry(.035, .04, .14, 8), bm); t.rotation.x = PI / 2; t.position.set(s2 * .045, 0, 0); c.bino.add(t); } c.bino.position.set(0, .1, .27); c.bino.visible = false; ud.hd.add(c.bino); }
    /* proyectil «en las manos»: hijo de la figura, entre las dos manos a la altura del pecho, horizontal */
    c.sh = shellMesh(); c.sh.visible = false; c.sh.rotation.x = PI / 2; c.sh.position.set(0, 1.12, .42); s.add(c.sh);
    return c;
  }
  function hitDe(v, c) {
    return { foe: !v.ally, x: () => c.wp.x, z: () => c.wp.z, y0: 0, y1: 0, r: .34, crew: c,
      ok: () => c.vivo && v.on && !v.ally && (c.hit.y0 = c.wp.y, c.hit.y1 = c.wp.y + 1.9, true),
      dmg: (d, k) => { if (!c.vivo) return; c.hp -= d * (k === 'b' ? 1 : k === 'x' ? 1.2 : .9); if (c.hp <= 0) morir(v, c, k); } };
  }
  function dotacion(v) {
    const g = v.g, f = g.getObjectByName('f88m'), yw = f.userData.yaw, side = v.side, C = [];
    const yY = -YAWY;                                         // altura de la plancha en el marco del giro
    C.push(soldado(side, g, PUE.comandante.x, DECK, PUE.comandante.z, PUE.comandante.ry || 0, 'comandante'));
    C.push(soldado(side, yw, -1.0, yY + .55, -.25, PI / 2, 'apuntadorD'));
    C.push(soldado(side, yw, 1.0, yY + .55, -.25, -PI / 2, 'apuntadorE'));
    C.push(soldado(side, yw, .55, yY + .05, -2.75, 0, 'cargador'));
    C.push(soldado(side, g, PUE.municion.x, DECK, PUE.municion.z, PUE.municion.ry != null ? PUE.municion.ry : PI, 'municion'));
    C.push(soldado(side, g, PUE.municion2.x, DECK, PUE.municion2.z, PUE.municion2.ry != null ? PUE.municion2.ry : PI * .8, 'municion2'));
    /* conductor: sentado bajo la plancha, en el ancla del agente de vehículos (DIM.CONDUCTOR), con las manos en las palancas.
       Está dentro del casco: las balas no le llegan; muere con el vehículo */
    const CD = DIM && DIM.CONDUCTOR;
    if (CD) { const cd = soldado(side, g, CD.x, CD.visor ? CD.visor.y - 1.15 : CD.y - .5, CD.z, CD.ry || 0, 'conductor'); cd.cond = 1; C.push(cd); }
    v.f88crew = C; v.f88 = f; v.f88yw = yw; v.f88vainas = []; if (F88V.indexOf(v) < 0) F88V.push(v);
    for (const c of C) { c.g.updateMatrixWorld(true); c.g.getWorldPosition(c.wp); if (c.cond) continue; c.hit = hitDe(v, c); if (typeof HIT9 !== 'undefined') HIT9.unshift(c.hit); }
    const M = v.mounts && v.mounts[0]; if (M) { M.f88cd = M.cd0; M.f88yr = M.yr; }
  }
  const bl = (o, ax, t, k) => { if (o) o.rotation[ax] += (t - o.rotation[ax]) * k; };
  function pose(c, P, k) {
    const ud = c.ud;
    bl(ud.l1, 'x', P.L1 || 0, k); bl(ud.l2, 'x', P.L2 === undefined ? (P.L1 || 0) : P.L2, k); bl(ud.k1, 'x', P.K1 || 0, k); bl(ud.k2, 'x', P.K2 === undefined ? (P.K1 || 0) : P.K2, k);
    bl(ud.aR, 'x', P.AR === undefined ? -.15 : P.AR, k); bl(ud.aL, 'x', P.AL === undefined ? -.15 : P.AL, k); bl(ud.aR, 'z', P.ARZ || 0, k); bl(ud.aL, 'z', P.ALZ || 0, k);
    bl(ud.eR, 'x', P.ER === undefined ? -.2 : P.ER, k); bl(ud.eL, 'x', P.EL === undefined ? -.2 : P.EL, k);
    if (ud.b) { ud.b.position.y += ((P.BY === undefined ? .8 : P.BY) - ud.b.position.y) * k; bl(ud.b, 'x', P.BX || 0, k); }
    bl(ud.ch, 'x', P.CX || 0, k); bl(ud.ch, 'y', P.CY || 0, k); bl(ud.hd, 'x', P.HX || 0, k); bl(ud.hd, 'y', P.HY || 0, k);
    if (P.RYA == null) c.g.rotation.y += ((c.ry0 + (P.RY || 0)) - c.g.rotation.y) * k;
    else { let d = P.RYA - c.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); c.g.rotation.y += d * Math.min(1, k * 1.2); }
  }
  const SIT = { L1: -1.45, K1: 1.45, BY: .5 };
  /* manos a los oídos y agachado (telegrafía y disparo) */
  const OIDOS = { AR: -2.75, AL: -2.75, ER: -2.2, EL: -2.2, ARZ: -.35, ALZ: .35, L1: -.7, K1: 1.25, BY: .6, CX: .35, HX: .25 };
  /* paso: piernas alternadas mientras camina (fase por distancia recorrida) */
  function paso(P, c) { if (c.mv > .05) { const s = Math.sin(c.ph); P.L1 = (P.L1 || 0) + s * .45; P.L2 = (P.L2 === undefined ? (P.L1 || 0) - s * .45 : P.L2) - s * .45; P.K1 = (P.K1 || 0) + Math.max(0, -s) * .6; P.K2 = (P.K2 === undefined ? 0 : P.K2) + Math.max(0, s) * .6; } return P; }
  /* el municionero camina en la plancha hacia (x,z) (marco del vehículo), siempre dentro del radio de servicio */
  function andar(c, x, z, dt, vel) {
    z = Math.max(ZPOPA + .35, Math.min(ZPROA - .35, z)); const hw = medioAncho(z) - .3; x = Math.max(-hw, Math.min(hw, x));
    const p = c.g.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), st = Math.min(d, (vel || 1.4) * dt);
    if (d > .02) { p.x += dx / d * st; p.z += dz / d * st; c.ph = (c.ph || 0) + st * 5.5; c.mv = st / Math.max(1e-3, dt); c.rumbo = Math.atan2(dx, dz); } else c.mv = 0;
    return d;
  }
  function vivos(v, rol) { return v.f88crew.filter(c => c.vivo && c.rol === rol); }
  /* tanda 9: muerte con física simple. El cuerpo pasa al marco del vehículo, recibe el empujón (de la bala: desde el jugador;
     de la explosión: desde el centro, más fuerte y hacia arriba), vuela con gravedad, cae sobre la plancha o fuera de ella (al
     piso) y se vuelca sobre los pies como un péndulo invertido hasta quedar tendido; los brazos se aflojan. */
  const _q = new T3.Quaternion(), _qy = new T3.Quaternion(), _ax = new T3.Vector3(), _src = new T3.Vector3();
  function morir(v, c, k, src, imp) {
    c.vivo = false; c.hp = 0; c.mt = 0; c.caeX = Math.random() < .5 ? -1 : 1; c.sh.visible = false; if (c.bino) c.bino.visible = false;
    try {
      const g = v.g; c.g.updateMatrixWorld(true); c.g.getWorldPosition(_w);
      if (c.g.parent !== g) { g.worldToLocal(_w); const ry = c.g.getWorldQuaternion(_q); _qy.copy(g.getWorldQuaternion(new T3.Quaternion())).invert().multiply(ry); g.add(c.g); c.g.position.copy(_w); c.g.quaternion.copy(_qy); }
      const e = new T3.Euler().setFromQuaternion(c.g.quaternion, 'YXZ'); c.ryF = e.y;
      if (!src && typeof P !== 'undefined' && P && P.g) src = P.g.position;
      let dx = c.caeX, dz = 0;
      if (src) { _src.copy(src); g.worldToLocal(_src); dx = c.g.position.x - _src.x; dz = c.g.position.z - _src.z; }
      const dl = Math.hypot(dx, dz) || 1, I = imp || (k === 'x' ? 3.5 : 1.3);
      c.fis = { vx: dx / dl * I, vy: k === 'x' ? 1.2 + I * .5 : .4, vz: dz / dl * I, dx: dx / dl, dz: dz / dl, th: .08, w: I * .9, suelo: 0, quieto: 0 };
    } catch (er) { c.fis = null; }
    const i = typeof HIT9 !== 'undefined' ? HIT9.indexOf(c.hit) : -1; if (i >= 0) HIT9.splice(i, 1);
    v.f88bajas = (v.f88bajas || 0) + 1;
    try { if (typeof burst === 'function') burst(c.wp.x, c.wp.y + 1.2, c.wp.z, 0x8a1010, 6, .25, 4); } catch (e) { }
    relevo(v);
  }
  /* reparto de puestos tras una baja */
  function relevo(v) {
    const M = v.mounts && v.mounts[0], C = v.f88crew;
    if (!vivos(v, 'cargador').length) {
      const m = vivos(v, 'municion2')[0] || vivos(v, 'municion')[0];
      if (m) {                                                 // pasa al giro, al puesto del cargador (camina desde donde está)
        const yw = v.f88yw; m.g.updateMatrixWorld(true); m.g.getWorldPosition(_w); yw.worldToLocal(_w); yw.add(m.g); m.g.position.copy(_w);
        m.rol = 'cargador'; m.x0 = .55; m.z0 = -2.75; m.y0 = -YAWY + .05; m.relevo = 1; m.ry0 = 0;
      }
    }
    if (!vivos(v, 'municion').length && vivos(v, 'municion2').length) { const m = vivos(v, 'municion2')[0]; m.rol = 'municion'; }
    const nMu = vivos(v, 'municion').length + vivos(v, 'municion2').length, nAp = vivos(v, 'apuntadorD').length + vivos(v, 'apuntadorE').length, nVivo = C.filter(c => c.vivo && !c.cond).length;
    if (M) { M.cd0 = (M.f88cd || M.cd0) * (nMu ? 1 : 1.8) * (vivos(v, 'cargador').length ? 1 : 2.5); M.yr = (M.f88yr || M.yr || .45) * (nAp ? (nAp > 1 ? 1 : .7) : .35); }
    if (!nVivo || !vivos(v, 'cargador').length && !nMu) v.fire = false;
  }
  /* vaina vacía: sale de la recámara hacia atrás, cae a la plancha, rebota y queda unos segundos */
  function vaina(v) {
    const f = v.f88, p = f && f.userData.pitch, g = v.g; if (!p) return;
    const s = shellMesh(); s.scale.set(1, .78, 1); s.material = s.material.clone(); s.material.color.setHex(0xc89a40);
    p.updateMatrixWorld(true); _w.set(0, 0, -1.25).applyMatrix4(p.matrixWorld); g.worldToLocal(_w); _w2.set(0, 0, -1).transformDirection(p.matrixWorld).transformDirection(g.matrixWorld.clone().invert());
    s.position.copy(_w); g.add(s);
    v.f88vainas.push({ m: s, vx: _w2.x * 4.5 + (Math.random() - .5), vy: 1.6, vz: _w2.z * 4.5, t: 0, w: (Math.random() - .5) * 14 });
    while (v.f88vainas.length > 4) { const o = v.f88vainas.shift(); if (o.m.parent) o.m.parent.remove(o.m); }
  }
  function vainasUpd(v, dt) {
    for (const o of v.f88vainas) {
      o.t += dt; const m = o.m; if (o.t > 9) { m.visible = false; continue; }
      if (m.position.y > DECK + .07 || o.vy > 0) { o.vy -= 9.8 * dt; m.position.x += o.vx * dt; m.position.y += o.vy * dt; m.position.z += o.vz * dt; m.rotation.x += o.w * dt; m.rotation.z += o.w * .4 * dt; }
      if (m.position.y < DECK + .07) { m.position.y = DECK + .07; if (Math.abs(o.vy) > 1) { o.vy = -o.vy * .3; o.vx *= .5; o.vz *= .5; } else { o.vy = 0; o.vx = o.vz = 0; m.rotation.x = PI / 2; } }
      const hw = medioAncho(m.position.z) - .1; if (Math.abs(m.position.x) > hw) { m.position.x = Math.sign(m.position.x) * hw; o.vx = -o.vx * .3; }
    }
  }
  function caidaUpd(c, dt) {
    c.mt += dt * .25; const F = c.fis;
    if (!F) { const a = Math.min(1, c.mt * 4 / .65), e = a * a * (3 - 2 * a); c.g.rotation.x = -1.5 * e * (c.caeX > 0 ? 1 : -1); return; }
    if (F.quieto > 1.5) { c.mt = 1; return; }
    dt = Math.min(dt, .05);
    const p = c.g.position, hw = medioAncho(p.z) + .05, sobre = Math.abs(p.x) < hw && p.z > ZPOPA - .1 && p.z < ZPROA + .1, piso = sobre ? DECK : 0;
    if (p.y > piso + .005 || F.vy > 0) { F.vy -= 9.8 * dt; p.x += F.vx * dt; p.y += F.vy * dt; p.z += F.vz * dt; F.th += F.w * dt; }
    if (p.y <= piso) {
      if (F.vy < -1.5) { F.vy = -F.vy * .2; F.w *= .6; } else F.vy = 0;
      p.y = piso; const fr = Math.exp(-7 * dt); F.vx *= fr; F.vz *= fr; p.x += F.vx * dt; p.z += F.vz * dt;
      /* se vuelca: el peso tira la cabeza hacia el lado de la caída hasta tenderse (con un rebote chico) */
      F.w += 10.9 * Math.sin(F.th) * dt; F.w *= Math.exp(-1.2 * dt); F.th += F.w * dt;
    }
    const TT = 1.5; if (F.th > TT) { F.th = TT; F.w = Math.abs(F.w) > .6 ? -F.w * .22 : 0; }
    if (F.th < 0) { F.th = 0; F.w = Math.abs(F.w); }
    if (F.th >= TT - .01 && Math.abs(F.vx) + Math.abs(F.vz) < .05 && F.vy === 0) F.quieto += dt; else F.quieto = 0;
    _ax.set(F.dz, 0, -F.dx); _q.setFromAxisAngle(_ax, F.th); _qy.setFromAxisAngle(AY3, c.ryF || 0); c.g.quaternion.copy(_q).multiply(_qy);
    const a = Math.min(1, F.th / TT);
    pose(c, { AR: -.4 - a * 1.8 + Math.sin(c.k * 3) * .05 * (1 - a), AL: -.3 - a * 1.4, ARZ: -.5 * a, ALZ: .6 * a, ER: -.15, EL: -.45, L1: -.25 * a, L2: .1 * a, K1: .35 * a, K2: .1, CX: -.15 * a, HX: .35 * a, BY: .8 }, Math.min(1, dt * 7));
  }
  const AY3 = new T3.Vector3(0, 1, 0);
  /* daño por explosiones (granadas, artillería, proyectiles): bx12 es la explosión visible de todos (blast17, blast18, AT, tanques).
     Radio 1 + 2,4·k m, daño 170 en el centro; la del propio cañón (a menos de 1,5 m de su boca) no cuenta */
  const F88V = [];
  function explosion(x, y, z, k) {
    const R = 1 + 2.4 * (k || 1);
    for (const v of F88V) {
      if (!v.f88crew || !v.alive) continue;
      const gp = v.g.position; if (Math.abs(gp.x - x) > R + 8 || Math.abs(gp.z - z) > R + 8) continue;
      try { const pm = v.f88 && v.f88.userData.pitch; if (pm) { pm.updateMatrixWorld(true); _w2.set(0, 0, -6.2).applyMatrix4(pm.matrixWorld); if (_w2.distanceTo(_src.set(x, y, z)) < 1.5) continue; } } catch (e) { }
      for (const c of v.f88crew) {
        if (!c.vivo || c.rol === 'conductor') continue;
        const d = Math.hypot(c.wp.x - x, (c.wp.y + 1) - y, c.wp.z - z); if (d > R) continue;
        const dm = 170 * (1 - d / R); c.hp -= dm; v.f88exp = (v.f88exp || 0) + 1;
        if (c.hp <= 0) morir(v, c, 'x', _src.set(x, y, z).clone(), 2 + 5 * (1 - d / R));
      }
    }
  }
  if (typeof window.bx12 === 'function' && !window.bx12._f88) {
    const b0 = window.bx12; window.bx12 = function (x, y, z, k) { try { explosion(x, y, z, k); } catch (e) { } return b0.apply(this, arguments); }; window.bx12._f88 = 1;
  }
  function crewUpd(v, dt) {
    const M = v.mounts[0]; if (!M || !v.f88crew) return;
    if (M.rec > .95 && !v.f88Fired) { v.f88Fired = 1; v.f88T = 0; vaina(v); try { if (typeof samp34 === 'function') samp34('Flak88Fire1', .9, .95 + Math.random() * .1, v.g.position.x, v.g.position.z); } catch (e) { } }
    if (M.rec < .5) v.f88Fired = 0;
    v.f88T = (v.f88T === undefined ? 99 : v.f88T + dt);
    const t = v.f88T, tgt = !!M.tgt, k = Math.min(1, dt * 8), tele = (M.tele || 0) > 0, rec = M.rec || 0;
    const dY = Math.abs((M.yaw || 0) - (v.f88Y || 0)), dP = Math.abs((M.pit || 0) - (v.f88P || 0)); v.f88Y = M.yaw || 0; v.f88P = M.pit || 0;
    /* tiempos del ciclo, escalados a la recarga real (cd0 7 s por defecto) */
    const cdk = Math.max(.6, (M.cd0 || 7) / 7), T1 = .6 * cdk, T2 = 1.5 * cdk, T3 = 2.6 * cdk, T4 = 3.4 * cdk, T5 = 4.3 * cdk;
    const yw = v.f88yw, cg = vivos(v, 'cargador')[0], muni = vivos(v, 'municion')[0] || vivos(v, 'municion2')[0];
    /* punto de pase: detrás del cargador (marco del giro) pasado al marco del vehículo */
    let px = 0, pz = -3.5; if (cg && yw) { _w.set(cg.x0 + .05, 0, cg.z0 - .75); yw.localToWorld(_w); v.g.worldToLocal(_w); px = _w.x; pz = _w.z; }
    let pase = false;
    for (const c of v.f88crew) {
      c.k += dt; let P;
      if (!c.vivo) { caidaUpd(c, dt); continue; }
      const oidos = (tele && M.tele < .45) || t < .5;          // justo antes y durante el disparo
      switch (c.rol) {
        case 'conductor': {                                                                              // palancas: tira de una u otra según gire
          const sp = Math.min(1, Math.hypot(v.vx || 0, v.vz || 0) / 4), tr = Math.sin(c.k * .7) * .15 * sp;
          P = Object.assign({}, SIT, { AR: -1.05 - tr, AL: -1.05 + tr, ER: -.75, EL: -.75, CX: .18, HX: -.1, HY: Math.sin(c.k * .3) * .15 });
          break; }
        case 'comandante':
          if (tele) P = { AR: -2.7, ER: -.1, AL: -.25, HY: .05, CX: -.05 };                       // brazo en alto: señal de fuego
          else if (t < 1.2) P = { AR: -1.6, ER: -.05, AL: -.2, HY: .1 };                        // baja el brazo hacia el blanco
          else if (tgt) P = { AR: -1.25, ER: -1.55, AL: -1.25, EL: -1.55, HX: -.08, HY: Math.sin(c.k * .6) * .12 };   // prismáticos
          else P = { AR: -.2, AL: -.2, ER: -.6, EL: -.6, HY: Math.sin(c.k * .4) * .6 };
          if (c.bino) c.bino.visible = tgt && !tele && t >= 1.2;
          break;
        case 'apuntadorD': case 'apuntadorE': {
          const gira = c.rol === 'apuntadorD' ? dY > dt * .01 : dP > dt * .005; c.cr = (c.cr || 0) + (gira ? dt * 7 : 0); const a = c.cr;
          P = Object.assign({}, SIT, { AR: -1.15 + Math.sin(a) * .35, ER: -.6 + Math.cos(a) * .3, AL: -1.05, EL: -.7, CX: .12, HX: -.05 });
          if (oidos) { P.AL = -2.7; P.EL = -2.2; P.ALZ = .35; P.HX = .2; P.CX = .3; }             // una mano en la manivela, la otra al oído
          break; }
        case 'cargador':
          if (c.relevo) { const d = Math.hypot(c.g.position.x - c.x0, c.g.position.z - c.z0); if (d > .03) { const s = Math.min(d, 1.3 * dt); c.g.position.x += (c.x0 - c.g.position.x) / d * s; c.g.position.z += (c.z0 - c.g.position.z) / d * s; c.g.position.y += (c.y0 - c.g.position.y) * k; c.ph = (c.ph || 0) + s * 5.5; c.mv = 1; P = paso({ AR: -.3, AL: -.3 }, c); c.sh.visible = false; break; } c.relevo = 0; c.mv = 0; }
          if (t < .5) P = { AR: -.9, AL: -.9, ER: -.9, EL: -.9, BX: -.08, BY: .72, L1: -.3, K1: .6, CX: .2, RY: 0 };       // se aparta y se agacha en el retroceso
          else if (t < T2) P = { L1: -.45, K1: .8, BY: .64, AR: -1.0, AL: -1.0, ER: -.6, EL: -.6, CX: .3, RY: PI };       // se da vuelta y espera el proyectil
          else if (t < T3) P = { AR: -1.2, AL: -1.2, ER: -.45, EL: -.45, CX: .12, RY: PI * (1 - (t - T2) / (T3 - T2)) };   // lo recibe y gira hacia la culata
          else if (t < T4) { const a = (t - T3) / (T4 - T3); P = { AR: -1.35 - a * .2, AL: -1.35 - a * .2, ER: -.7 + a * .65, EL: -.7 + a * .65, CX: .1 + a * .15, L1: -.3 * a, K1: .2 * a, RY: 0 }; }   // a la recámara y empuja
          else P = { AR: -.5, AL: -.5, ER: -1.0, EL: -1.0, HY: tgt ? 0 : Math.sin(c.k * .5) * .4 };
          c.sh.visible = t >= T2 + .15 * cdk && t < T4 - .05; if (c.sh.visible) c.sh.position.set(0, 1.12, .42 + (t > T3 ? (t - T3) / (T4 - T3) * .55 : 0));
          if (!muni && t >= T2 && t < T3) c.sh.visible = t > T2 + .4;                                  // sin municionero: lo toma él del armero (tarda más)
          if (t >= T4 - .1 && !c.rl) { c.rl = 1; try { if (typeof samp34 === 'function') samp34('flak_reload', .55, 1, v.g.position.x, v.g.position.z); } catch (e) { } }
          if (t < 1) c.rl = 0;
          if (oidos && t >= .5) { P.HX = .2; }
          break;
        case 'municion': {
          const cj = CAJ[c.x0 > 0 ? 1 : 0] || CAJ[0], bx = cj.x, bz = cj.z + (cj.d ? cj.d / 2 + .35 : .6);
          if (t < T1) { andar(c, bx, bz, dt); P = { L1: -.9, K1: 1.5, BY: .5, AR: -.6, AL: -.6, ER: -.2, EL: -.2, CX: .75, RYA: PI }; c.sh.visible = t > T1 * .6; }   // agachado al cajón, saca el proyectil
          else if (t < T2) { const d = andar(c, px, pz + .1, dt, 1.6); P = paso({ AR: -1.2, AL: -1.2, ER: -.45, EL: -.45, CX: .1, RYA: c.mv > .05 ? c.rumbo : Math.atan2(px - c.g.position.x, pz - c.g.position.z) }, c); c.sh.visible = true; if (d < .35) pase = true; }   // lo lleva al cargador
          else if (t < T2 + .5 * cdk) { P = { AR: -1.45, AL: -1.45, ER: -.15, EL: -.15, CX: .15, RYA: Math.atan2(px - c.g.position.x, pz - c.g.position.z) }; c.sh.visible = t < T2 + .15 * cdk; }   // se lo pasa
          else { andar(c, c.x0, c.z0, dt); P = paso({ AR: -.25, AL: -.25, ER: -.7, EL: -.7, HY: Math.sin(c.k * .7) * .3, RYA: c.mv > .05 ? c.rumbo : c.ry0 }, c); c.sh.visible = false; }
          if (oidos) Object.assign(P, OIDOS);
          break; }
        default: {                                                                                       // segundo municionero: prepara el próximo proyectil
          const cj = CAJ[c.x0 > 0 ? 1 : 0] || CAJ[0];
          if (oidos) { P = Object.assign({}, OIDOS, { RYA: c.ry0 }); andar(c, c.g.position.x, c.g.position.z, dt); break; }
          const ph = (c.k % 6) < 2.4;
          if (ph) { andar(c, cj.x, cj.z + (cj.d ? cj.d / 2 + .35 : .6), dt); P = { L1: -.9, K1: 1.5, BY: .5, AR: -.55, AL: -.55, ER: -.2, EL: -.2, CX: .65, RYA: PI }; c.sh.visible = (c.k % 6) > 1.2; }
          else { andar(c, c.x0, c.z0, dt); P = paso({ AR: -1.1, AL: -1.1, ER: -.5, EL: -.5, CX: .1, HY: Math.sin(c.k * .5) * .5, RYA: c.mv > .05 ? c.rumbo : c.ry0 }, c); c.sh.visible = (c.k % 6) < 3.5; }
        }
      }
      if (rec > .6 && c.rol !== 'cargador') { P.BX = (P.BX || 0) - .06 * rec; P.HX = (P.HX || 0) + .12 * rec; }  // sacudida del retroceso
      pose(c, P, k);
    }
    v.f88pase = pase;
    vainasUpd(v, dt);
    for (const c of v.f88crew) c.g.getWorldPosition(c.wp);
  }
  function caer(v) {
    for (const c of v.f88crew || []) if (c.vivo) { if (c.cond) { c.vivo = false; c.fis = null; c.mt = 1; pose(c, Object.assign({}, SIT, { CX: .7, HX: .5, AR: -.4, AL: -.3 }), 1); continue; } morir(v, c, 'x', v.g.position, 3); }
    v.fire = false;
    const memo = new Map();
    v.g.traverse(o => { if (!o.isMesh || !o.material || o.material.isMeshBasicMaterial) return; let m = memo.get(o.material); if (!m) { m = o.material.clone(); if (m.color) m.color.multiplyScalar(.3); memo.set(o.material, m); } o.material = m; });
  }
  /* la dotación muerta cae aunque el vehículo esté destruido (se sigue animando la caída) */
  function crewCaida(v, dt) { for (const c of v.f88crew || []) if (!c.vivo && c.mt < 1 && !c.cond) caidaUpd(c, dt); }

  function aplicarGLB(v) {
    const F = window.FLAK88GLB, f = v.f88; if (!F || !F.listo || !f || f.userData.f88glb) { v.f88Pend = !!(F && !F.fallo && f && !f.userData.f88glb); return; }
    F.aplicar(f); v.f88Pend = false; for (const M of v.mounts) M.p0z = M.p.position.z;
  }
  function flak88m32(side) {
    try { if (window.FLAK88GLB && FLAK88GLB.precargar) FLAK88GLB.precargar(); } catch (e) { }   // flak88_glb.js se carga después de este archivo
    const v = vhInst32('flak88pz', vhSide32(side), tpl);
    v.fkRig = FK.rigDe(v.g, true); v.f88dim = DIM;
    dotacion(v); aplicarGLB(v);
    return v;
  }
  VEH32.flak88m32 = flak88m32; window.flak88m32 = flak88m32;

  function upd(dt) {
    for (const v of VEH32.list) {
      if (v.kind !== 'flak88pz' || !v.on) continue;
      if (v.f88Pend) aplicarGLB(v);
      if (!v.alive) { if (!v.f88Dead) { v.f88Dead = 1; caer(v); } crewCaida(v, dt); continue; }
      const p = v.g.position, d = (typeof cam !== 'undefined') ? Math.hypot(cam.position.x - p.x, cam.position.z - p.z) : 0;
      if (d < 160) FK.animar(v.fkRig, v.v || 0, v.yr || 0, dt);
      if (PL && d < 110) PL.humo(v, dt);                        // humo de escape (smoke() del juego)
      if (d < 120) crewUpd(v, dt); else if (v.mounts[0] && v.mounts[0].rec > .95) v.f88T = 0;
    }
  }
  if (typeof vehUpd32 === 'function') {
    const _vu = vehUpd32;
    vehUpd32 = function (dt) { const r = _vu.apply(this, arguments); try { upd(Math.min(dt || 0, .05)); } catch (e) { if (!VEH32.f88err) { VEH32.f88err = 1; console.warn('[flak88_movil]', e); } } return r; };
    VEH32.vehUpd32 = vehUpd32;
  }
})();
