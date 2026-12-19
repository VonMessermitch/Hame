/* =====================================================================================================
   recursos/vehiculos/flak88_movil.js · «Flak 88 móvil»: la plancha y el tren de rodaje del A7V agrandados
   (×1,35) como afuste autopropulsado del Flak 18/36 de 88 mm (GLB riggeado de recursos/artilleria/flak88_glb.js).

   · Plantilla VEH32 'flak88pz' (cacheada por bando y detalle). Torre = giro del Flak (tur0), cuna = gun0, boca = muz0,
     así la IA de VEH32 apunta, eleva, retrocede y dispara como con cualquier cañón (kind 'gun', calibre grande).
   · La cruz del Flak va girada 45° para que las patas apoyen sobre la plancha.
   · Munición: dos cajones con proyectiles a la vista y un armero de vainas en la popa.
   · Dotación (soldados del motor, mkSoldier, con poses por articulación):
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
  const T3 = THREE, FK = window.FLAKPANZER_A7V, D = FK.DIM, SC = 1.35, DECK = 1.87 * SC, FZ = 0.6, PI = Math.PI;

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
  function municion(g) {
    const W = new T3.MeshStandardMaterial({ color: 0x4a4a32, roughness: .85 }), M = new T3.MeshStandardMaterial({ color: 0x2a2a26, metalness: .6, roughness: .5 });
    const box = (w, h, d, m, x, y, z) => { const o = new T3.Mesh(new T3.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
    for (const s of [-1, 1]) {                               // cajones abiertos con 6 proyectiles cada uno
      const x = s * 1.05, z = -5.1;
      box(.95, .42, .6, W, x, DECK + .21, z); box(.97, .04, .62, M, x, DECK + .38, z);
      const tapa = box(.95, .04, .6, W, x, DECK + .55, z - .42); tapa.rotation.x = -1.1;
      for (let i = 0; i < 6; i++) { const sh = shellMesh(); sh.rotation.x = PI / 2; sh.position.set(x - .32 + (i % 3) * .32, DECK + .45, z - .12 + (i >> 1 & 1) * .02 + (i >= 3 ? .18 : 0)); g.add(sh); }
    }
    box(2.4, .06, .5, M, 0, DECK + .9, -6.0);                // armero de vainas vacías contra la borda de popa
    for (let i = 0; i < 7; i++) { const sh = shellMesh(); sh.position.set(-1.05 + i * .35, DECK + .45, -6.0); g.add(sh); }
  }

  /* ---------- plantilla ---------- */
  function tpl(side) {
    const inst = FK.crear({ detalle: vhDet32(), bando: side === 'volsk' ? 'volsk' : 'veyrn', plataforma: true });
    const g = inst.group, body = g.getObjectByName('fk_cuerpo'); body.scale.setScalar(SC);
    const f = flak88_30({}); f.name = 'f88m'; f.userData.baseRot = PI / 4; f.position.set(0, DECK, FZ); g.add(f);
    const u = f.userData; u.yaw.name = 'tur0'; u.pitch.name = 'gun0'; u.muzzles[0].name = 'muz0';
    municion(g);
    return { g, spec: {
      type: 'tank', name: 'el Flak 88 móvil', hp: 3000, armB: .02, armX: .4, vmax: 2.4, turn: .24, acc: .6,
      hw: D.hw * SC, hd: D.hd * SC, h: DECK + 2.1, cz: D.cz * SC, zf: D.zf * SC, zb: D.zb * SC, crewHp: 0,
      mounts: [{ n: '0', kind: 'gun', cal: 1.4, rng: 280, yr: .45, arc: 9, cd: 7, dmg: 120, r: 6, vs: 'both' }] } };
  }
  VEH32.cls.flak88m = { speed: 2.0, road: 2.6, acc: .4, brake: 1.2, turn: .26, wheeled: false, armor: 'heavy', detect: 220, attack: 260, standoff: 90, tactics: 'assault', retreat: .35, smoke: 1, cover: 18 };
  VEH32.clsOf.flak88pz = 'flak88m';

  /* ---------- dotación ---------- */
  const COAT = { volsk: 0x5e6a52, veyrn: 0x383c46 };
  function soldado(side, par, x, y, z, ry, rol) {
    const s = mkSoldier({ coat: COAT[side] || 0x5a5a4a, hatC: side === 'volsk' ? 0x4e5a46 : 0x30343a });
    s.position.set(x, y, z); s.rotation.y = ry || 0; par.add(s);
    const ud = s.userData; for (const k of ['mR', 'mL']) if (ud[k]) ud[k].visible = false;
    s.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const c = { g: s, ud, rol, ry0: ry || 0, x0: x, z0: z, k: Math.random() * 9, sh: null };
    if (rol === 'cargador' || rol === 'municion') { c.sh = shellMesh(); c.sh.position.set(.05, -.62, .22); c.sh.rotation.x = 1.25; c.sh.visible = false; (ud.aR || s).add(c.sh); }
    if (rol === 'comandante' && ud.hd) { const bm = new T3.MeshStandardMaterial({ color: 0x1a1a18, metalness: .5, roughness: .5 }); c.bino = new T3.Group(); for (const s2 of [-1, 1]) { const t = new T3.Mesh(new T3.CylinderGeometry(.035, .04, .14, 8), bm); t.rotation.x = PI / 2; t.position.set(s2 * .045, 0, 0); c.bino.add(t); } c.bino.position.set(0, .1, .27); c.bino.visible = false; ud.hd.add(c.bino); }
    return c;
  }
  function dotacion(v) {
    const g = v.g, f = g.getObjectByName('f88m'), yw = f.userData.yaw, side = v.side, C = [];
    const yY = -0.9;                                          // altura de la plancha en el marco del giro
    C.push(soldado(side, g, .95, DECK, 5.3, 0, 'comandante'));
    C.push(soldado(side, yw, -1.0, yY + .55, -.25, PI / 2, 'apuntadorD'));
    C.push(soldado(side, yw, 1.0, yY + .55, -.25, -PI / 2, 'apuntadorE'));
    C.push(soldado(side, yw, .55, yY + .05, -2.75, 0, 'cargador'));
    C.push(soldado(side, g, .6, DECK, -4.2, PI, 'municion'));
    C.push(soldado(side, g, -.8, DECK, -4.4, PI * .8, 'municion2'));
    v.f88crew = C; v.f88 = f;
  }
  const bl = (o, ax, t, k) => { if (o) o.rotation[ax] += (t - o.rotation[ax]) * k; };
  function pose(c, P, k) {
    const ud = c.ud;
    bl(ud.l1, 'x', P.L1 || 0, k); bl(ud.l2, 'x', P.L2 === undefined ? (P.L1 || 0) : P.L2, k); bl(ud.k1, 'x', P.K1 || 0, k); bl(ud.k2, 'x', P.K2 === undefined ? (P.K1 || 0) : P.K2, k);
    bl(ud.aR, 'x', P.AR === undefined ? -.15 : P.AR, k); bl(ud.aL, 'x', P.AL === undefined ? -.15 : P.AL, k); bl(ud.aR, 'z', P.ARZ || 0, k); bl(ud.aL, 'z', P.ALZ || 0, k);
    bl(ud.eR, 'x', P.ER === undefined ? -.2 : P.ER, k); bl(ud.eL, 'x', P.EL === undefined ? -.2 : P.EL, k);
    if (ud.b) { ud.b.position.y += ((P.BY === undefined ? .8 : P.BY) - ud.b.position.y) * k; bl(ud.b, 'x', P.BX || 0, k); }
    bl(ud.ch, 'x', P.CX || 0, k); bl(ud.hd, 'x', P.HX || 0, k); bl(ud.hd, 'y', P.HY || 0, k);
    c.g.rotation.y += ((c.ry0 + (P.RY || 0)) - c.g.rotation.y) * k;
  }
  const SIT = { L1: -1.45, K1: 1.45, BY: .5 };
  function crewUpd(v, dt) {
    const M = v.mounts[0]; if (!M || !v.f88crew) return;
    if (M.rec > .95 && !v.f88Fired) { v.f88Fired = 1; v.f88T = 0; try { if (typeof samp34 === 'function') samp34('Flak88Fire1', .9, .95 + Math.random() * .1, v.g.position.x, v.g.position.z); } catch (e) { } }
    if (M.rec < .5) v.f88Fired = 0;
    v.f88T = (v.f88T === undefined ? 99 : v.f88T + dt);
    const t = v.f88T, tgt = !!M.tgt, k = Math.min(1, dt * 8);
    const dYaw = Math.abs((M.yaw || 0) - (v.f88Y || 0)) + Math.abs((M.pit || 0) - (v.f88P || 0)); v.f88Y = M.yaw || 0; v.f88P = M.pit || 0;
    const crank = dYaw > dt * .02;
    for (const c of v.f88crew) {
      c.k += dt; let P;
      switch (c.rol) {
        case 'comandante':
          if (t < 1.2) P = { AR: -1.6, ER: -.05, AL: -.2, HY: .1 };                                 // señala el blanco al disparar
          else if (tgt) P = { AR: -1.25, ER: -1.55, AL: -1.25, EL: -1.55, HX: -.08, HY: Math.sin(c.k * .6) * .12 };   // prismáticos
          else P = { AR: -.2, AL: -.2, ER: -.6, EL: -.6, HY: Math.sin(c.k * .4) * .6 };
          if (c.bino) c.bino.visible = tgt && t >= 1.2;
          break;
        case 'apuntadorD': case 'apuntadorE': {
          const a = crank ? c.k * 7 : 0;
          P = Object.assign({}, SIT, { AR: -1.15 + Math.sin(a) * .35, ER: -.6 + Math.cos(a) * .3, AL: -1.05, EL: -.7, CX: .12, HX: -.05 });
          break; }
        case 'cargador':
          if (t < .5) P = { AR: -.9, AL: -.9, ER: -.9, EL: -.9, BX: -.08, RY: 0 };                    // aparta el cuerpo del retroceso
          else if (t < 1.7) P = { L1: -.5, K1: .9, BY: .62, AR: -.9, AL: -.9, ER: -.5, EL: -.5, CX: .35, RY: PI };   // se da vuelta y recibe
          else if (t < 2.9) P = { AR: -1.45 - (t > 2.4 ? .1 : 0), AL: -1.45, ER: t > 2.4 ? -.05 : -.7, EL: t > 2.4 ? -.05 : -.7, CX: .1, RY: 0 };   // a la recámara y empuja
          else P = { AR: -.5, AL: -.5, ER: -1.0, EL: -1.0, HY: tgt ? 0 : Math.sin(c.k * .5) * .4 };
          if (c.sh) c.sh.visible = t >= 1.25 && t < 2.6;
          if (t >= 2.55 && !c.rl) { c.rl = 1; try { if (typeof samp34 === 'function') samp34('flak_reload', .55, 1, v.g.position.x, v.g.position.z); } catch (e) { } }
          if (t < 1) c.rl = 0;
          break;
        case 'municion':
          if (t < .9) P = { L1: -.9, K1: 1.5, BY: .5, AR: -.4, AL: -.4, ER: -.2, EL: -.2, CX: .7, RY: 0 };         // se agacha al cajón
          else if (t < 1.6) P = { AR: -1.2, AL: -1.2, ER: -.4, EL: -.4, CX: .1, RY: PI };                          // se da vuelta con el proyectil
          else P = { AR: -.25, AL: -.25, ER: -.7, EL: -.7, HY: Math.sin(c.k * .7) * .3 };
          if (c.sh) c.sh.visible = t >= .6 && t < 1.35;
          break;
        default: {                                                                                       // segundo municionero: ordena la munición
          const ph = (c.k % 6) < 2.2;
          P = ph ? { L1: -.9, K1: 1.5, BY: .5, AR: -.5, AL: -.5, CX: .6 } : { AR: -.35, AL: -.6, ER: -.8, EL: -.9, HY: Math.sin(c.k * .5) * .5 };
        }
      }
      pose(c, P, k);
    }
  }
  function caer(v) {
    for (const c of v.f88crew || []) { c.g.rotation.x = -1.45; c.g.position.y = (c.g.parent === v.g ? DECK : -0.85) + .12; if (c.sh) c.sh.visible = false; if (c.bino) c.bino.visible = false; }
    const memo = new Map();
    v.g.traverse(o => { if (!o.isMesh || !o.material || o.material.isMeshBasicMaterial) return; let m = memo.get(o.material); if (!m) { m = o.material.clone(); if (m.color) m.color.multiplyScalar(.3); memo.set(o.material, m); } o.material = m; });
  }

  function aplicarGLB(v) {
    const F = window.FLAK88GLB, f = v.f88; if (!F || !F.listo || !f || f.userData.f88glb) { v.f88Pend = !!(F && !F.fallo && f && !f.userData.f88glb); return; }
    F.aplicar(f); v.f88Pend = false; for (const M of v.mounts) M.p0z = M.p.position.z;
  }
  function flak88m32(side) {
    try { if (window.FLAK88GLB && FLAK88GLB.precargar) FLAK88GLB.precargar(); } catch (e) { }   // flak88_glb.js se carga después de este archivo
    const v = vhInst32('flak88pz', vhSide32(side), tpl);
    v.fkRig = FK.rigDe(v.g, true);
    dotacion(v); aplicarGLB(v);
    return v;
  }
  VEH32.flak88m32 = flak88m32; window.flak88m32 = flak88m32;

  function upd(dt) {
    for (const v of VEH32.list) {
      if (v.kind !== 'flak88pz' || !v.on) continue;
      if (v.f88Pend) aplicarGLB(v);
      if (!v.alive) { if (!v.f88Dead) { v.f88Dead = 1; caer(v); } continue; }
      const p = v.g.position, d = (typeof cam !== 'undefined') ? Math.hypot(cam.position.x - p.x, cam.position.z - p.z) : 0;
      if (d < 160) FK.animar(v.fkRig, v.v || 0, v.yr || 0, dt);
      if (d < 120) crewUpd(v, dt); else if (v.mounts[0] && v.mounts[0].rec > .95) v.f88T = 0;
    }
  }
  if (typeof vehUpd32 === 'function') {
    const _vu = vehUpd32;
    vehUpd32 = function (dt) { const r = _vu.apply(this, arguments); try { upd(Math.min(dt || 0, .05)); } catch (e) { if (!VEH32.f88err) { VEH32.f88err = 1; console.warn('[flak88_movil]', e); } } return r; };
    VEH32.vehUpd32 = vehUpd32;
  }
})();
