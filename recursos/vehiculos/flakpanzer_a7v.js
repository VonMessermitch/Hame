/* =====================================================================
   recursos/vehiculos/flakpanzer_a7v.js · «Flakpanzer A7V (1918)» · modelo procedural reutilizable
   Three.js r128. Sin OrbitControls, sin DOM salvo canvas (texturas) · todo cuelga de window.FLAKPANZER_A7V.

   Basado en el modelo del visor aportado por el usuario (casco 8,4 x 3,1 m, camuflaje WWI con remaches,
   bloque de motor de latón, barandillas en X, 2 torretas AA, tren de rodaje con orugas extruidas).

   CONVENCIÓN DEL GRUPO DEVUELTO (la de VEH32): el frente (proa) apunta a +Z, Y arriba, origen en el suelo.
   (El modelo original tenía la proa en X negativo; el casco vive en un sub-grupo girado PI/2 y las torretas
   están en el marco raíz para que yaw/pitch usen la convención de VEH32: yaw = rotation.y, pitch = -rotation.x.)

   API
     FLAKPANZER_A7V.crear(opts) -> inst
        opts.detalle   0|1|2   (por defecto G.detail||0): segmentos, tamaño de texturas (256/512/1024)
        opts.bando     'volsk'|'veyrn'|'neutral'   (solo cambia las dos placas de identificación)
        opts.fundido   true (por defecto) fusiona las mallas estáticas por material (pocas draw calls)
        opts.plataforma true: solo la plancha y el tren de rodaje, sin casamata ni torretas; 'tren': solo el tren de rodaje
     inst.group              THREE.Group listo para scene.add()
     inst.tickear(dt, est)   anima orugas/ruedas/vibración y fogonazos. est = {vel (m/s, + hacia proa), giro (rad/s),
                             disparando (bool), t (s, opcional)}
     inst.apuntar(yaw, pitch[, i])  yaw relativo a la proa (rad, +izq), pitch +arriba (0..1.4). i = torreta 0/1 (o ambas)
     inst.apuntarA(x, y, z[, i])    apunta a un punto del mundo (usa group.matrixWorld)
     inst.destruir(bool)     oscurece materiales (instancia) y deja los cañones caídos; false restaura
     inst.torretas           [{yaw, pitch, muz, base, flash}]  (0 = popa, 1 = proa)
     inst.stats              {meshes, tris}
     inst.dispose()          libera materiales de instancia
     FLAKPANZER_A7V.rigDe(group, clonar) -> rig {sprockets, tracks, body}  (para clones de plantilla; clonar=true
                             clona material/textura de las orugas para que cada clon tenga su offset)
     FLAKPANZER_A7V.animar(rig, vel, giro, dt)
     FLAKPANZER_A7V.DIM      {largo, ancho, alto, ...} para colisión/spec
   Nombres de nodos (útiles para VEH32): tur0/gun0/muz0 (popa), tur1/gun1/muz1 (proa), fk_oruga, fk_rueda, fk_cuerpo.
   ===================================================================== */
(function () {
  'use strict';
  if (typeof THREE === 'undefined') return;
  if (window.FLAKPANZER_A7V) return;
  const T = THREE, PI = Math.PI;
  const DIM = { largo: 8.9, ancho: 3.6, alto: 2.7, hw: 1.75, hd: 4.75, zf: 4.9, zb: -4.6, cz: .15, h: 2.7, deckY: 1.87, radioRueda: .5 };

  /* ---------- texturas de canvas (caché por tamaño) ---------- */
  const TEX = {};
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function srgb(tex) { try { if (window.renderer && renderer.outputEncoding === T.sRGBEncoding) tex.encoding = T.sRGBEncoding; } catch (e) { } return tex; }
  function camoTex(S) {
    const k = 'c' + S; if (TEX[k]) return TEX[k];
    const R = rng(1918), K = S / 1024, W = 1024, H = 1024;
    const dc = document.createElement('canvas'); dc.width = dc.height = S; const c = dc.getContext('2d');
    const bc = document.createElement('canvas'); bc.width = bc.height = S; const b = bc.getContext('2d');
    c.scale(K, K); b.scale(K, K);
    c.fillStyle = '#a69a6e'; c.fillRect(0, 0, W, H); b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
    const cols = ['#3d442b', '#4d5436', '#2b3020', '#635c3e'], nSp = Math.max(70, Math.round(380 * K * K * 1.6));
    for (let i = 0; i < nSp; i++) {
      const x = R() * W, y = R() * H, rx = 18 + R() * 28, ry = 16 + R() * 24, rot = R() * PI;
      c.save(); c.translate(x, y); c.rotate(rot); c.beginPath();
      for (let a = 0; a < PI * 2; a += .4) { const m = .85 + R() * .3, px = Math.cos(a) * rx * m, py = Math.sin(a) * ry * m; if (a === 0) c.moveTo(px, py); else c.lineTo(px, py); }
      c.closePath(); c.fillStyle = cols[R() * cols.length | 0]; c.fill(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(20,22,16,.45)'; c.stroke(); c.restore();
    }
    c.strokeStyle = 'rgba(25,22,18,.55)'; c.lineWidth = 3; b.strokeStyle = '#303030'; b.lineWidth = 4;
    for (let y = 64; y < H; y += 128) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); b.beginPath(); b.moveTo(0, y); b.lineTo(W, y); b.stroke();
      for (let x = 16; x < W; x += 32) {
        b.fillStyle = '#e5e5e5'; b.beginPath(); b.arc(x, y - 10, 3, 0, PI * 2); b.arc(x, y + 10, 3, 0, PI * 2); b.fill();
        c.fillStyle = 'rgba(20,20,18,.4)'; c.beginPath(); c.arc(x, y - 10, 2.5, 0, PI * 2); c.arc(x, y + 10, 2.5, 0, PI * 2); c.fill();
      }
    }
    const nD = Math.max(600, Math.round(4500 * K * K));
    for (let i = 0; i < nD; i++) {
      const x = R() * W, y = R() * H, s = 1 + R() * 3;
      c.fillStyle = R() > .5 ? 'rgba(42,34,24,.22)' : 'rgba(185,175,145,.14)'; c.fillRect(x, y, s, s);
      b.fillStyle = R() > .5 ? 'rgba(100,100,100,.2)' : 'rgba(155,155,155,.2)'; b.fillRect(x, y, s, s);
    }
    for (let i = 0, n = Math.max(30, Math.round(120 * K)); i < n; i++) {
      const x = R() * W, y = R() * H, len = 30 + R() * 90, g = c.createLinearGradient(x, y, x, y + len);
      g.addColorStop(0, 'rgba(30,26,20,.35)'); g.addColorStop(1, 'rgba(30,26,20,0)'); c.fillStyle = g; c.fillRect(x, y, 2 + R() * 3, len);
    }
    const d = new T.CanvasTexture(dc), bm = new T.CanvasTexture(bc);
    d.wrapS = d.wrapT = bm.wrapS = bm.wrapT = T.RepeatWrapping; srgb(d);
    return TEX[k] = { d, b: bm };
  }
  /* banda de oruga: eslabones como barras VERTICALES (cruzan la banda), así el offset.x las hace correr */
  function trackTex(S) {
    const k = 't' + S; if (TEX[k]) return TEX[k];
    const cv = document.createElement('canvas'); cv.width = S; cv.height = S / 2; const c = cv.getContext('2d'), K = S / 512;
    c.scale(K, K); c.fillStyle = '#262320'; c.fillRect(0, 0, 512, 256);
    for (let x = 0; x < 512; x += 32) {
      c.fillStyle = '#38332e'; c.fillRect(x + 2, 8, 26, 240);
      c.fillStyle = '#524b44'; c.fillRect(x + 10, 14, 8, 228);       // garra central
      c.fillStyle = '#78736d'; c.fillRect(x + 12, 20, 3, 216);       // brillo
      c.fillStyle = '#141210'; c.fillRect(x + 11, 0, 8, 10); c.fillRect(x + 11, 246, 8, 10);   // pernos
    }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.31, 1); srgb(t);
    return TEX[k] = t;
  }

  /* ---------- materiales compartidos (por detalle) ---------- */
  const MATS = {};
  function mats(D) {
    if (MATS[D]) return MATS[D];
    const S = [256, 512, 1024][Math.min(2, D)], ct = camoTex(S), tt = trackTex(Math.max(256, S / 2));
    return MATS[D] = {
      camo: new T.MeshStandardMaterial({ map: ct.d, bumpMap: ct.b, bumpScale: .025, roughness: .72, metalness: .25 }),
      dark: new T.MeshStandardMaterial({ color: 0x2b2927, roughness: .55, metalness: .75 }),
      gun: new T.MeshStandardMaterial({ color: 0x1f2122, roughness: .4, metalness: .85 }),
      brass: new T.MeshStandardMaterial({ color: 0x8c7343, roughness: .45, metalness: .7 }),
      track: new T.MeshStandardMaterial({ map: tt, bumpMap: tt, bumpScale: .03, roughness: .65, metalness: .65 })
    };
  }

  /* ---------- fusión de mallas estáticas por material ---------- */
  function fundir(root) {
    root.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(root.matrixWorld).invert(), por = new Map(), quitar = [];
    (function rec(o) {
      for (const h of o.children) {
        if (h.userData.dyn) continue;
        if (h.isMesh && !h.userData.keep) { let a = por.get(h.material); if (!a) por.set(h.material, a = []); const g = (h.geometry.index ? h.geometry.toNonIndexed() : h.geometry.clone()); g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, h.matrixWorld)); a.push(g); quitar.push(h); }
        else rec(h);
      }
    })(root);
    for (const m of quitar) m.parent.remove(m);
    for (const [mat, gs] of por) {
      let n = 0; for (const g of gs) n += g.attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
      for (const g of gs) { const a = g.attributes; P.set(a.position.array, o * 3); N.set(a.normal.array, o * 3); if (a.uv) U.set(a.uv.array, o * 2); o += a.position.count; g.dispose(); }
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); G.setAttribute('uv', new T.BufferAttribute(U, 2));
      const mesh = new T.Mesh(G, mat); root.add(mesh);
    }
  }

  /* ---------- construcción ---------- */
  function build(D, bando, fundirOn, plat) {
    const M = mats(D), seg = n => D >= 2 ? n : D === 1 ? Math.max(8, n * .7 | 0) : Math.max(6, n * .5 | 0);
    const mesh = (geo, mat, x, y, z, par) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (par) par.add(m); return m; };
    const BX = (w, h, d) => new T.BoxGeometry(w, h, d), CY = (a, b, h, n) => new T.CylinderGeometry(a, b, h, seg(n));
    const root = new T.Group(); root.name = 'flakpanzer_a7v';
    const body = new T.Group(); body.rotation.y = PI / 2; body.name = 'fk_cuerpo'; body.userData.dyn = 1; root.add(body);   // marco del original (proa = -X)
    const hull = new T.Group(); body.add(hull);
    const HL = 8.4, HW = 3.1, HY = 1.48;

    const tren = plat === 'tren';       /* plataforma:'tren' = solo tren de rodaje (sin plancha ni barandillas): la plancha la arma flak88_plataforma.js */
    const deck = tren ? null : mesh(BX(HL, .78, HW), M.camo, 0, HY, 0, hull);
    if (!tren) [-1, 1].forEach(s => {
      mesh(BX(HL + .15, .62, .12), M.camo, 0, HY - .05, s * (HW / 2 + .04), hull);
      for (let x = -3.8; x <= 3.81; x += .95) mesh(BX(.08, .66, .16), M.dark, x, HY - .05, s * (HW / 2 + .05), hull);
      const col = bando === 'volsk' ? 0xb02a2a : bando === 'veyrn' ? 0x2f5c9a : 0x777766;   // placa de identificación
      mesh(BX(.55, .28, .02), new T.MeshLambertMaterial({ color: col }), 1.9, HY + .02, s * (HW / 2 + .115), hull);
    });
    if (!tren) { const prow = mesh(BX(.95, .55, HW - .1), M.camo, -HL / 2 - .25, HY - .05, 0, hull); prow.rotation.z = .35;
      mesh(BX(.75, .65, HW - .05), M.camo, HL / 2 + .15, HY - .18, 0, hull); }
    const sup = new T.Group(); sup.position.set(0, HY + .39, 0); if (!plat) hull.add(sup);   /* opts.plataforma: solo la plancha (sin casamata ni torretas) */
    mesh(BX(2.1, .72, 1.85), M.brass, 0, .36, 0, sup);
    const etg = CY(.75, .75, 1.8, 16); etg.rotateX(PI / 2); mesh(etg, M.brass, -.15, .55, 0, sup);
    [-.95, .95].forEach(x => mesh(BX(.55, .92, 2.55), M.camo, x, .46, 0, sup));
    const sc = mesh(CY(.03, .04, .55, 8), M.dark, -.35, .88, .25, sup); sc.rotation.z = .25;
    const swg = new T.TorusGeometry(.18, .022, 8, seg(20)); swg.rotateX(PI / 2); const sw = mesh(swg, M.dark, -.42, 1.13, .25, sup); sw.rotation.z = .25;
    mesh(BX(.35, .08, .4), M.brass, .32, .78, .25, sup);
    const sb = mesh(new T.CylinderGeometry(.22, .22, .42, seg(12), 1, true, 0, PI), M.brass, .45, .96, .25, sup); sb.rotation.y = PI / 2; sb.rotation.x = -.15;
    M.brass.side = T.DoubleSide;

    /* barandillas en X (parte 2 del usuario + diagonales completadas) */
    function barandilla(x0, x1, zPos) {
      const g = new T.Group(), segL = .72, h = .36, pt = .035, len = x1 - x0, n = Math.max(1, Math.round(len / segL)), step = len / n, midC = (x0 + x1) / 2;
      mesh(BX(len, .03, .03), M.camo, midC, h, zPos, g);        // pasamanos superior
      mesh(BX(len, .03, .03), M.dark, midC, .08, zPos, g);      // inferior
      const dl = Math.hypot(step, h), ang = Math.atan2(h, step);
      for (let i = 0; i <= n; i++) mesh(BX(pt, h, pt), M.dark, x0 + i * step, h / 2, zPos, g);
      for (let i = 0; i < n; i++) {
        const mx = x0 + (i + .5) * step;
        const d1 = mesh(BX(dl, .024, .024), M.dark, mx, h / 2, zPos, g); d1.rotation.z = ang;
        const d2 = mesh(BX(dl, .024, .024), M.dark, mx, h / 2, zPos, g); d2.rotation.z = -ang;
      }
      return g;
    }
    const deckTop = HY + .39;
    if (!tren) [-1.42, 1.42].forEach(z => {
      const a = barandilla(-3.95, -1.35, z); a.position.y = deckTop; hull.add(a);
      const b = barandilla(1.35, 3.95, z); b.position.y = deckTop; hull.add(b);
    });

    /* tren de rodaje */
    const sprockets = [];
    const trackShape = (() => {
      const sh = new T.Shape(), rW = .5, xF = -2.95, xR = 2.95, yW = .58, yB = .06;
      sh.absarc(xF, yW, rW, PI * .5, PI * 1.25, false); sh.lineTo(xF + .55, yB); sh.lineTo(xR - .55, yB); sh.absarc(xR, yW, rW, -PI * .25, PI * .5, false); sh.lineTo(xF, yW + rW);
      const hp = new T.Path(), th = .065; hp.absarc(xF, yW, rW - th, PI * .5, PI * 1.25, false); hp.lineTo(xF + .55, yB + th); hp.lineTo(xR - .55, yB + th); hp.absarc(xR, yW, rW - th, -PI * .25, PI * .5, false); hp.lineTo(xF, yW + rW - th); sh.holes.push(hp); return sh;
    })();
    const trackGeo = new T.ExtrudeGeometry(trackShape, { steps: 1, depth: .56, bevelEnabled: D > 0, bevelThickness: .01, bevelSize: .01, bevelSegments: 1, curveSegments: D >= 2 ? 12 : 6 }); trackGeo.translate(0, 0, -.28);
    const trackMeshes = [];
    function oruga(sz) {
      const a = new T.Group(); a.position.set(0, 0, sz); hull.parent === body && body.add(a);
      mesh(BX(6.3, .42, .46), M.dark, 0, .56, 0, a); mesh(BX(5.3, .16, .5), M.dark, 0, .28, 0, a);
      for (let x = -2.55; x <= 2.56; x += 1.02) { mesh(BX(.22, .48, .42), M.dark, x, .92, 0, a); mesh(CY(.08, .08, .34, 10), M.brass, x, .9, sz > 0 ? .16 : -.16, a); }
      [-2.95, 2.95].forEach((xp, idx) => {            // tensora / motriz: giran (radios y dientes visibles)
        const sg = new T.Group(); sg.position.set(xp, .58, 0); sg.name = 'fk_rueda'; sg.userData.dyn = 1;
        mesh(CY(.46, .46, .52, 24), M.dark, 0, 0, 0, sg).rotation.x = PI / 2;
        mesh(CY(.14, .14, .58, 14), M.brass, 0, 0, 0, sg).rotation.x = PI / 2;
        for (let s = 0; s < 6; s++) mesh(BX(.06, .84, .54), M.gun, 0, 0, 0, sg).rotation.z = s * PI / 3;
        if (idx === 1) for (let t = 0; t < 16; t++) { const an = t * PI * 2 / 16, th = mesh(BX(.06, .08, .55), M.gun, Math.cos(an) * .48, Math.sin(an) * .48, 0, sg); th.rotation.z = an; }
        a.add(sg); sprockets.push(sg);
        if (fundirOn) fundir(sg);
      });
      /* 12 ruedas de rodadura y 4 rodillos: cilindros lisos (girarlas no se ve) -> estáticos y fusionados */
      for (let i = 0; i < 12; i++) mesh(CY(.14, .14, .54, 14), M.gun, -2.35 + i * .425, .22, 0, a).rotation.x = PI / 2;
      for (let i = 0; i < 4; i++) mesh(CY(.11, .11, .52, 12), M.gun, -2.1 + i * 1.4, .86, 0, a).rotation.x = PI / 2;
      const tm = new T.Mesh(trackGeo, M.track); tm.name = 'fk_oruga'; tm.userData.keep = 1; a.add(tm); trackMeshes.push(tm);
      return a;
    }
    oruga(-1.15); oruga(1.15);

    /* torretas AA: parte fija en el casco (ref original), parte móvil en el marco raíz (convención VEH32) */
    const torretas = [];
    function torreta(posX, idx) {
      const tr = new T.Group(); tr.position.set(posX, deckTop, 0); hull.add(tr);
      mesh(CY(.42, .48, .1, 16), M.dark, 0, .05, 0, tr); mesh(CY(.22, .34, .45, 16), M.camo, 0, .32, 0, tr);
      [-1, 1].forEach(d => { mesh(BX(.05, .48, .05), M.dark, d * .25, .28, 0, tr).rotation.z = d * .45; });
      const yaw = new T.Group(); yaw.name = 'tur' + idx; yaw.userData.dyn = 1; yaw.position.set(0, deckTop + .56, -posX); yaw.rotation.y = posX > 0 ? PI : 0; root.add(yaw);
      const yi = new T.Group(); yi.rotation.y = -PI / 2; yaw.add(yi);    // el +X del original pasa a ser +Z de la torreta
      mesh(BX(.45, .12, .42), M.dark, 0, 0, 0, yi); mesh(BX(1.1, .04, .65), M.dark, -.25, -.08, 0, yi);
      const pit = new T.Group(); pit.name = 'gun' + idx; pit.userData.dyn = 1; pit.position.set(0, .18, 0); yaw.add(pit);
      const pi_ = new T.Group(); pi_.rotation.y = -PI / 2; pit.add(pi_);
      mesh(BX(.75, .26, .28), M.camo, -.05, .05, 0, pi_);
      const rg = CY(.085, .095, .95, 14); rg.rotateZ(PI / 2); mesh(rg, M.camo, .25, .14, 0, pi_);
      const b1 = CY(.075, .09, .85, 16); b1.rotateZ(PI / 2); mesh(b1, M.camo, .55, .01, 0, pi_);
      const b2 = CY(.052, .072, .95, 16); b2.rotateZ(PI / 2); mesh(b2, M.gun, 1.42, .01, 0, pi_);
      const mg = CY(.062, .062, .09, 16); mg.rotateZ(PI / 2); mesh(mg, M.dark, 1.88, .01, 0, pi_);
      mesh(new T.TorusGeometry(.11, .015, 8, seg(16)), M.brass, -.15, -.02, .22, pi_);
      const muz = new T.Object3D(); muz.name = 'muz' + idx; muz.position.set(0, .01, 1.95); pit.add(muz);
      const fl = new T.Mesh(new T.SphereGeometry(.16, 8, 6), new T.MeshBasicMaterial({ color: 0xffd080, transparent: true, opacity: .9, depthWrite: false })); fl.scale.set(1, 1, 2.2); fl.position.z = .12; fl.visible = false; fl.userData.keep = 1; muz.add(fl);
      torretas.push({ yaw, pitch: pit, muz, flash: fl, base: yaw.rotation.y, p0z: 0 });
      if (fundirOn) { fundir(yaw); fundir(pit); }
    }
    if (!plat) { torreta(2.75, 0); torreta(-2.75, 1); }       // 0 = popa (mira a +X original), 1 = proa
    if (fundirOn) fundir(body);
    return { root, body, hull, sprockets, trackMeshes, torretas };
  }

  /* ---------- animación ---------- */
  function animar(rig, vel, giro, dt) {
    const k = vel * dt, rot = (Math.abs(vel) + Math.abs(giro) * 1.5) * Math.sign(vel || 1) * dt / DIM.radioRueda;
    for (const s of rig.sprockets) s.rotation.z += rot;                                  // proa = -X en el marco del casco: avanzar = girar +z
    for (const m of rig.tracks) if (m.material.map) m.material.map.offset.x += (vel + Math.abs(giro) * 1.5 * Math.sign(vel || 1)) * dt * m.material.map.repeat.x;
    if (rig.body && (Math.abs(vel) > .05 || Math.abs(giro) > .05)) { rig.t = (rig.t || 0) + dt; rig.body.position.y = Math.sin(rig.t * 28) * .004 * Math.min(1, Math.abs(vel) / 2 + .3); }
    else if (rig.body) rig.body.position.y = 0;
  }
  function rigDe(group, clonar) {
    const rig = { sprockets: [], tracks: [], body: null, t: Math.random() * 9 };
    group.traverse(o => {
      if (o.name === 'fk_rueda') rig.sprockets.push(o); else if (o.name === 'fk_cuerpo') rig.body = o;
      else if (o.name === 'fk_oruga') { if (clonar) { o.material = o.material.clone(); if (o.material.map) { o.material.map = o.material.map.clone(); o.material.map.needsUpdate = true; o.material.map.repeat.copy(o.material.map.repeat); } } rig.tracks.push(o); }
    });
    return rig;
  }

  function crear(opts) {
    opts = opts || {};
    const D = opts.detalle !== undefined ? opts.detalle : (typeof G !== 'undefined' && G && +G.detail) || 0;
    const B = build(D, opts.bando || 'neutral', opts.fundido !== false, opts.plataforma === 'tren' ? 'tren' : !!opts.plataforma);
    const rig = rigDe(B.root, true), tor = B.torretas, quemados = [];
    let tris = 0, meshes = 0; B.root.traverse(o => { if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3 | 0; } });
    const inst = {
      group: B.root, rig, torretas: tor, stats: { meshes, tris }, destruido: false, _fl: 0,
      apuntar(yaw, pitch, i) { const L = i === undefined ? tor : [tor[i]]; for (const t of L) { t.yaw.rotation.y = t.base + yaw; t.pitch.rotation.x = -Math.max(-.1, Math.min(1.45, pitch)); } },
      apuntarA(x, y, z, i) {
        B.root.updateMatrixWorld(true); const L = i === undefined ? tor : [tor[i]], v = new T.Vector3(x, y, z);
        for (const t of L) { const l = t.yaw.parent.worldToLocal(v.clone()), dx = l.x - t.yaw.position.x, dz = l.z - t.yaw.position.z, h = Math.hypot(dx, dz); inst.apuntar(Math.atan2(dx, dz) - t.base, Math.atan2(l.y - t.yaw.position.y - .18, h), tor.indexOf(t)); }
      },
      tickear(dt, est) {
        est = est || {}; animar(rig, est.vel || 0, est.giro || 0, dt);
        inst._fl += dt;
        for (const t of tor) { const on = !!est.disparando && !inst.destruido; t.flash.visible = on && Math.sin(inst._fl * 60 + (t === tor[1] ? 1.7 : 0)) > 0; t.pitch.position.z = on ? -.05 * (Math.sin(inst._fl * 40) * .5 + .5) : 0; }
      },
      destruir(b) {
        if (!!b === inst.destruido) return; inst.destruido = !!b;
        if (b) {
          inst._orig = new Map(); B.root.traverse(o => { if (o.isMesh && o.material && !o.userData.keep) { if (!inst._orig.has(o.material)) { const c = o.material.clone(); c.map = null; c.bumpMap = null; c.color = new T.Color(0x23201d); c.roughness = .95; c.metalness = .2; inst._orig.set(o.material, c); quemados.push(c); } o.userData._m = o.material; o.material = inst._orig.get(o.material); } });
          for (const t of tor) { t.pitch.rotation.x = .3; t.yaw.rotation.z = .25 * (t === tor[0] ? 1 : -1); t.flash.visible = false; }
        } else { B.root.traverse(o => { if (o.userData._m) { o.material = o.userData._m; o.userData._m = null; } }); for (const t of tor) { t.yaw.rotation.z = 0; t.pitch.rotation.x = 0; } }
      },
      dispose() { for (const m of quemados) m.dispose(); for (const m of rig.tracks) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }
    };
    return inst;
  }

  window.FLAKPANZER_A7V = { crear, rigDe, animar, DIM, mats, fundir, version: 1 };   // mats(D) y fundir(root): materiales compartidos y fusión por material (los usa flak88_plataforma.js)
})();
