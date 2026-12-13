/* ============================================================================
   v52 · cq_zapador_v50 — Zapadores del Modo Battlefield (Conquista)  · API CQ50.zap
   El jugador de clase Zapador usa la pala del motor (EIS50.mod.herr): sacos terreros, trinchera y nido de MG,
   con LÍMITES para que no se construya a lo loco:
     · suministros limitados (sacos 1 · trinchera 4 · nido 6); se reponen despacio en la base o en una bandera propia;
     · tope de obras vivas (4 tramos de trinchera, 1 nido, 16 sacos) y enfriamiento de 6 s entre excavaciones;
     · las obras caducan (sacos 180 s, trinchera y nido 300 s) y se derriban a tiros;
     · sitios prohibidos: cerca de banderas (no tapar la captura), de la base propia (spawn), cerca de la base enemiga,
       sobre el carril de infantería o la ruta de vehículos, en pendiente (el motor asienta las obras en y=0) o sobre obstáculos.
   Los zapadores bot (uno por escuadra, en calma y sobre una bandera propia) levantan un parapeto de 2 tramos con 5 s de excavación,
   a un máximo por bando y por bandera, con las mismas prohibiciones. Los parapetos suman puntos de cobertura para la IA.
   Se activa solo con CQ50.on. Depende de conquista_v50 y eis_herr_v50 (se carga después de ambos).
   ============================================================================ */
(function () {
  'use strict';
  if (typeof window === 'undefined' || !window.CQ50 || !window.EIS50 || !EIS50.mod || !EIS50.mod.herr || typeof T === 'undefined') return;
  const CQ = window.CQ50, E = window.EIS50, HM = E.mod.herr, H = HM.H;
  const Z = CQ.zap = { ver: 'v52.1' };
  const CFG = Z.cfg = {
    supMax: 12, supStart: 8, cost: { sacos: 1, graben: 4, nest: 6 },
    maxSeg: 4, maxNest: 1, maxBags: 16, digCd: 6, restockR: 14, restockEvery: 2.5,
    ttl: { saco: 180, seg: 300, nest: 300 },
    flagR: { sacos: 4.5, seg: 8.5 }, spawnR: 10, enemyBaseR: 45, laneR: { sacos: 2.2, seg: 5 }, routeR: { sacos: 3, seg: 6 }, slope: .35,
    botTeamMax: 8, botFlagMax: 2, botDig: 5, botCd: 25
  };
  const S_ = () => CQ.state && CQ.state();
  const hyp = Math.hypot;
  const live = Z.live = [];          // obras vivas {k:'saco'|'seg'|'nest', t0, ttl, team, own:'P'|'B', c|obj, cov}
  Z.sup = CFG.supStart; Z.cd = 0; Z.lastMsg = '';
  const say_ = (t, s) => { try { if (typeof say === 'function') say(t, s || 2); } catch (e) { } };

  Z.enabled = () => { const S = S_(); return !!(CQ.on && S && S.cls === 'zapador' && !S.dead && !S.over); };

  /* ---------------------------------------------------------------- geometría de prohibiciones */
  function segDist(px, pz, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((px - ax) * dx + (pz - az) * dz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    return hyp(px - (ax + dx * t), pz - (az + dz * t));
  }
  function polyDist(S, px, pz, pts) {
    let d = 1e9; for (let i = 0; i < pts.length - 1; i++) { const q = segDist(px, pz, S.X + pts[i][0], pts[i][1], S.X + pts[i + 1][0], pts[i + 1][1]); if (q < d) d = q; } return d;
  }
  const baseOf = (S, team) => { const n = S.M.chain[S.M.marks[team ? 6 : 0]]; return [S.X + n[0], n[1]]; };
  /* devuelve '' si se puede, o el motivo. kind: 'sacos' | 'seg'. x,z mundo; hw,hd media huella (para obstáculos). team: bando que construye */
  function why(kind, x, z, hw, hd, team) {
    const S = S_(); if (!S || !S.M) return 'sin partida';
    const k = kind === 'sacos' ? 'sacos' : 'seg';
    for (const f of S.flags) if (hyp(f.x - x, f.z - z) < CFG.flagR[k]) return 'Muy cerca de la bandera ' + f.id + ': no se tapa la captura.';
    const b0 = baseOf(S, team), b1 = baseOf(S, 1 - team);
    if (hyp(b0[0] - x, b0[1] - z) < CFG.spawnR) return 'Zona de aparición: no se construye.';
    if (hyp(b1[0] - x, b1[1] - z) < CFG.enemyBaseR) return 'Demasiado cerca de la base enemiga.';
    if (polyDist(S, x, z, S.M.chain) < CFG.laneR[k]) return 'Es el camino de la infantería: dejalo libre.';
    if (polyDist(S, x, z, S.M.vroute) < CFG.routeR[k]) return 'Es la ruta de vehículos: dejala libre.';
    const f0 = CQ.floor(x, z); if (Math.abs(f0) > CFG.slope) return 'Terreno irregular: las obras necesitan suelo llano.';
    const R = k === 'sacos' ? Math.max(hw, hd) : 3.4;
    for (const [dx, dz] of [[R, R], [-R, R], [R, -R], [-R, -R]]) if (Math.abs(CQ.floor(x + dx, z + dz) - f0) > CFG.slope) return 'Terreno irregular: las obras necesitan suelo llano.';
    if (typeof obstB !== 'undefined') for (const o of obstB) {
      if (o.step || (o.h || 1) < .3 || o.hw > 70 || o.hd > 70) continue;
      if (Math.abs(o.x - x) < o.hw + hw && Math.abs(o.z - z) < o.hd + hd) return 'Hay algo en el medio.';
    }
    return '';
  }
  Z.why = why;

  /* ---------------------------------------------------------------- obras vivas */
  const rm = (a, o) => { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); };
  function units(team, own) { let n = 0; for (const l of live) if (l.team === team && l.own === own) n += l.k === 'saco' ? 1 : l.k === 'nest' ? 6 : 4; return n; }
  function count(k, team, own) { let n = 0; for (const l of live) if (l.k === k && l.team === team && (!own || l.own === own)) n++; return n; }
  function kill(l) {
    try {
      CQ.dropCover(l.cov);
      if (l.k === 'saco') { const c = l.c; c.hp = 0; try { sbSet(c, 0) } catch (e) { } rm(obstB, c.ob); rm(covers, c.cv); }
      else if (l.obj && l.obj.remove) l.obj.remove();
      else if (l.obj && l.obj.g) { scene.remove(l.obj.g); if (l.obj.ob) rm(obstB, l.obj.ob); }
    } catch (e) { }
    rm(live, l);
  }
  Z.clear = () => { while (live.length) kill(live[0]); if (FM && FM.g.parent) { scene.remove(FM.g); scene.remove(FM.pole); scene.remove(FM.line); } Z.fr = null; };
  function addLive(rec) { live.push(rec); return rec; }

  /* ---------------------------------------------------------------- el jugador: validación y costes por encima de la herramienta */
  const place = HM.place;
  const _upd = place.update;
  place.update = function (dt, force) {
    _upd.call(place, dt, force);
    const p = H.pl; if (!p) return;
    if (!Z.enabled()) { p.valid = false; p.why = 'zapador'; p.zwhy = 'Solo el Zapador construye.'; return; }
    p.zwhy = '';
    if (p.valid) {
      const S = S_(), isS = p.kind === 'sacos', hw = isS ? .7 : 3.2, hd = isS ? .7 : 2.2;
      let r = why(isS ? 'sacos' : 'seg', p.x, p.z, hw, hd, S.pt);
      if (!r && !isS) {
        const c = CFG.cost[p.kind];
        if (Z.cd > 0) r = 'Esperá ' + Math.ceil(Z.cd) + ' s antes de otra excavación.';
        else if (Z.sup < c) r = 'Faltan suministros (' + Z.sup + '/' + c + '). Reponé en la base o en una bandera propia.';
        else if (p.kind === 'graben' && count('seg', S.pt, 'P') >= CFG.maxSeg) r = 'Límite de ' + CFG.maxSeg + ' tramos de trinchera. Esperá a que caduquen.';
        else if (p.kind === 'nest' && count('nest', S.pt, 'P') >= CFG.maxNest) r = 'Un solo nido de MG por zapador.';
      } else if (!r && isS && count('saco', S.pt, 'P') >= CFG.maxBags) r = 'Límite de ' + CFG.maxBags + ' sacos colocados.';
      if (r) { p.valid = false; p.why = 'zapador'; p.zwhy = r; const gm = H.ghost; if (gm) { gm.mb.color.setHex(0xff4a38); gm.ml.color.setHex(0xff4a38); } }
    }
    if (p.zwhy && p.zwhy !== Z.lastMsg) { Z.lastMsg = p.zwhy; try { E.emit('herr:place', { kind: p.kind, valid: false, why: 'zapador', x: p.x, z: p.z, ry: p.ry }); } catch (e) { } }
  };
  const _conf = place.confirm;
  place.confirm = function () {
    const p = H.pl; if (!p) return false;
    place.update(0, true);
    if (!p.valid && p.zwhy) { say_(p.zwhy, 2.4); return false; }
    return _conf.apply(place, arguments);
  };

  /* ---------------------------------------------------------------- eventos de la herramienta */
  E.sub('herr:placed', o => {
    const S = S_(); if (!CQ.on || !S || !o) return;
    if (o.kind === 'graben' || o.kind === 'nest') {
      Z.sup = Math.max(0, Z.sup - CFG.cost[o.kind]); Z.cd = CFG.digCd;
      const rec = addLive({ k: o.kind === 'nest' ? 'nest' : 'seg', t0: S.t, ttl: o.kind === 'nest' ? CFG.ttl.nest : CFG.ttl.seg, team: S.pt, own: 'P', obj: o.obj });
      /* cobertura de IA a partir de la caja de la obra (huella aproximada) */
      try { const ob = o.obj && o.obj.ob && o.obj.ob[0]; if (ob) rec.cov = CQ.addCover(ob); } catch (e) { }
      say_(o.kind === 'nest' ? 'Nido de MG listo. Suministros: ' + Z.sup : 'Trinchera lista. Suministros: ' + Z.sup, 2.4);
    }
  });
  Z.tick = function (dt) {
    const S = S_(); if (!CQ.on || !S) return;
    if (Z.cd > 0) Z.cd -= dt;
    Z.t = (Z.t || 0) + dt;
    /* sacos nuevos del jugador (los crea la herramienta con c.herr) */
    if (typeof COV9 !== 'undefined') for (const c of COV9) {
      if (c.herr && !c.zr && c.hp > 0) { c.zr = 1; Z.sup = Math.max(0, Z.sup - 1); addLive({ k: 'saco', t0: S.t, ttl: CFG.ttl.saco, team: S.pt, own: 'P', c, cov: CQ.addCover(c.ob) }); }
    }
    /* caducidad y derribo */
    for (let i = live.length - 1; i >= 0; i--) { const l = live[i]; if (l.k === 'saco' && l.c.hp <= 0) { CQ.dropCover(l.cov); rm(live, l); continue; } if (S.t - l.t0 > l.ttl) kill(l); }
    /* sin el equipo correcto (murió, cambió de clase) la herramienta se guarda sola desde eis_herr; aquí la reposición */
    Z.rT = (Z.rT || 0) - dt;
    if (Z.enabled() && Z.rT <= 0) {
      Z.rT = CFG.restockEvery; const p = P.g.position, b0 = baseOf(S, S.pt); let near = hyp(b0[0] - p.x, b0[1] - p.z) < CFG.restockR;
      if (!near) for (const f of S.flags) if (f.own === S.pt && hyp(f.x - p.x, f.z - p.z) < CFG.restockR) { near = true; break; }
      if (near && Z.sup < CFG.supMax) { Z.sup++; hud(); say_('Reponiendo suministros: ' + Z.sup + '/' + CFG.supMax, 1.2); }
    }
    try { frontTick(S, dt); } catch (eF) { }
    if (Z.enabled()) hud(); else hide();
    botSappers(S, dt);
  };

  /* ---------------------------------------------------------------- zapadores bot */
  function botSappers(S, dt) {
    Z.bT = (Z.bT || 0) - dt; if (Z.bT > 0) return; Z.bT = 1;
    if (!S.sq) return;
    for (const t of [0, 1]) for (const sq of S.sq[t]) {
      if (!sq.sapMarked) { sq.sapMarked = 1; let pick = null; for (const m of sq.m) if (m.kind === 'assault' || m.kind === 'rifle') { pick = m; break; } if (pick) pick.sap = true; }
    }
    for (const b of S.bots) {
      if (!b.sap || b.dead) continue;
      if (b.sapJob && !(b.sapT > 0)) { finishJob(S, b); continue; }
      if (b.sapJob) { try { burst(b.sapJob.x, .12, b.sapJob.z, 0x6a5238, 2, .5, 3); } catch (e) { } continue; }
      if (S.t < (b.sapNext || 0) || !b.arrived || b.mode !== 'cap' || b.tgt || b.retT > 0 || S.t - b.sq.contact < 10 || b.cv) continue;
      const p = b.g.position; let fl = null;
      for (const f of S.flags) if (f.own === b.team && hyp(f.x - p.x, f.z - p.z) < 14) { fl = f; break; }
      if (!fl || units(b.team, 'B') >= CFG.botTeamMax * 2) { b.sapNext = S.t + 10; continue; }
      let nf = 0; for (const l of live) if (l.own === 'B' && l.flag === fl.id && l.team === b.team) nf++;
      if (nf >= CFG.botFlagMax * 2) { b.sapNext = S.t + 30; continue; }
      const en = baseOf(S, 1 - b.team); let dx = en[0] - fl.x, dz = en[1] - fl.z; const L = hyp(dx, dz) || 1; dx /= L; dz /= L;
      let site = null;
      /* abanico de sitios delante del bot (hacia el enemigo): primero de frente, luego a los lados y más lejos */
      outer: for (const fw of [2.4, 4]) for (const off of [0, 3, -3, 6, -6]) {
        const x = p.x + dx * fw - dz * off, z = p.z + dz * fw + dx * off, along = Math.abs(dx) > Math.abs(dz);   // el parapeto mira hacia el enemigo
        const hw = along ? .55 : 2.3, hd = along ? 2.3 : .55;
        if (!why('sacos', x, z, hw, hd, b.team)) { site = { x, z, w: along ? .95 : 4.4, d: along ? 4.4 : .95 }; break outer; }
      }
      if (!site) { b.sapNext = S.t + 15; continue; }
      b.sapJob = { x: site.x, z: site.z, w: site.w, d: site.d, flag: fl.id }; b.sapT = CFG.botDig; b.yaw = Math.atan2(dx, dz); b.face = b.yaw;
    }
  }
  function finishJob(S, b) {
    const j = b.sapJob; b.sapJob = null; b.sapNext = S.t + CFG.botCd;
    if (b.dead || !j) return;
    if (why('sacos', j.x, j.z, j.w / 2, j.d / 2, b.team)) return;   // algo cambió mientras cavaba
    const along = j.w < j.d, n = 2, seg = (along ? j.d : j.w) / n;
    for (let i = 0; i < n; i++) {
      const o = (i + .5 - n / 2) * seg, x = along ? j.x : j.x + o, z = along ? j.z + o : j.z;
      const c = typeof sb9 === 'function' ? sb9(x, z, along ? .95 : seg * 1.02, along ? seg * 1.02 : .95, 1.0) : null; if (!c) break;
      c.bot = true; c.zr = 1;
      addLive({ k: 'saco', t0: S.t, ttl: CFG.ttl.saco, team: b.team, own: 'B', c, flag: j.flag, cov: CQ.addCover(c.ob) });
    }
    try { burst(j.x, .3, j.z, 0x8a7a4a, 10, .7, 5); } catch (e) { }
  }

  /* ---------------------------------------------------------------- HUD (solo clase Zapador) */
  let el = null, lastSig = '';
  /* ---------------------------------------------------------------- v53: indicador del FRENTE para el zapador
     Frente = primera bandera (desde la base propia) que no es del bando del jugador; si son todas propias, la base enemiga.
     Mientras lleva pala o sacos: tres galones rojos en el suelo delante del jugador apuntando al frente, un mástil rojo
     sobre el punto del frente, una línea discontinua desde la obra fantasma hacia el frente y rumbo/distancia en el panel. */
  function frontOf(S) {
    const t = S.pt, fl = S.flags || [];
    const ord = t === 0 ? fl.slice() : fl.slice().reverse();
    for (const f of ord) if (f.own !== t) return { x: f.x, z: f.z, name: 'Bandera ' + f.id + ' · ' + f.name, cont: f.own === -1 };
    const b = baseOf(S, 1 - t); return { x: b[0], z: b[1], name: S.M.bases[1 - t] || 'base enemiga', cont: false };
  }
  Z.front = () => { const S = S_(); return S ? frontOf(S) : null; };
  let FM = null;
  function frontMesh() {
    if (FM) return FM;
    const g = new T.Group(), red = new T.MeshBasicMaterial({ color: 0xd8382a, transparent: true, opacity: .8, depthWrite: false, fog: false });
    const chev = new T.Shape(); chev.moveTo(0, .55); chev.lineTo(.7, -.15); chev.lineTo(.48, -.36); chev.lineTo(0, .12); chev.lineTo(-.48, -.36); chev.lineTo(-.7, -.15); chev.lineTo(0, .55);
    const cg = new T.ShapeGeometry(chev); cg.rotateX(-Math.PI / 2); cg.rotateY(Math.PI);
    const arrows = new T.Group(); for (let i = 0; i < 3; i++) { const m = new T.Mesh(cg, red.clone()); m.position.set(0, .06, 2.2 + i * .9); m.renderOrder = 5; arrows.add(m); } g.add(arrows);
    const pole = new T.Group(), pm = new T.MeshBasicMaterial({ color: 0xd8382a, fog: false });
    const st = new T.Mesh(new T.CylinderGeometry(.12, .12, 14, 6), pm); st.position.y = 7; pole.add(st);
    const fg = new T.Mesh(new T.PlaneGeometry(2.4, 1.3), new T.MeshBasicMaterial({ color: 0xd8382a, side: T.DoubleSide, fog: false })); fg.position.set(1.2, 13.2, 0); pole.add(fg);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const cx = cv.getContext('2d'); cx.font = 'bold 40px Georgia'; cx.textAlign = 'center'; cx.fillStyle = '#000a'; cx.fillRect(0, 0, 256, 64); cx.fillStyle = '#ff6a4a'; cx.fillText('FRENTE', 128, 46);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthTest: false, depthWrite: false, fog: false, transparent: true })); sp.scale.set(5, 1.25, 1); sp.position.y = 16; sp.renderOrder = 999; pole.add(sp);
    const lg = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(0, 0, 1)]);
    const line = new T.Line(lg, new T.LineDashedMaterial({ color: 0xff5a3a, dashSize: .8, gapSize: .5, depthTest: false, fog: false })); line.renderOrder = 6;
    FM = { g, arrows, pole, line, mats: arrows.children.map(m => m.material) };
    return FM;
  }
  function frontTick(S, dt) {
    const show = Z.enabled() && !!(HM.current() || H.pl);
    if (!show) { if (FM && FM.g.parent) { scene.remove(FM.g); scene.remove(FM.pole); scene.remove(FM.line); } Z.fr = null; return; }
    const f = frontOf(S), m = frontMesh(), p = P.g.position;
    if (!m.g.parent) { scene.add(m.g); scene.add(m.pole); scene.add(m.line); }
    const dx = f.x - p.x, dz = f.z - p.z, d = hyp(dx, dz) || 1, ang = Math.atan2(dx, dz);
    m.g.position.set(p.x, Math.max(0, (p.y || 0) - 0.02), p.z); m.g.rotation.y = ang;
    const tt = (Z.t || 0); m.mats.forEach((mt, i) => { mt.opacity = .25 + .6 * Math.max(0, Math.sin(tt * 5 - i * 1.1)); });
    m.pole.position.set(f.x, 0, f.z); m.pole.visible = d > 12;
    const gp = H.pl ? { x: H.pl.x, z: H.pl.z } : null;
    if (gp) { const pos = m.line.geometry.attributes.position, L = Math.min(25, hyp(f.x - gp.x, f.z - gp.z)); pos.setXYZ(0, gp.x, .3, gp.z); pos.setXYZ(1, gp.x + (f.x - gp.x) / (hyp(f.x - gp.x, f.z - gp.z) || 1) * L, .3, gp.z + (f.z - gp.z) / (hyp(f.x - gp.x, f.z - gp.z) || 1) * L); pos.needsUpdate = true; m.line.geometry.computeBoundingSphere(); m.line.computeLineDistances(); m.line.visible = true; }
    else m.line.visible = false;
    /* rumbo relativo a la cámara: flecha que gira en el panel */
    const rel = ang - Math.atan2(-Math.sin(yaw), -Math.cos(yaw));
    Z.fr = { name: f.name, d: Math.round(d), rel: Math.round(rel * 180 / Math.PI), cont: f.cont };
  }
  function mk() {
    if (el) return el;
    el = document.createElement('div'); el.id = 'cq_zap';
    el.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:56;display:none;flex-direction:row;flex-wrap:wrap;justify-content:center;gap:4px;width:min(600px,64vw);font:12px Georgia,serif;color:#f3e6c4;user-select:none;-webkit-user-select:none;touch-action:manipulation';
    el.innerHTML = '<div id="cqz_t" style="flex:1 0 100%;text-align:center;background:#17120ccc;border:1px solid #c8a030;border-radius:4px;padding:3px 7px;line-height:1.3"></div>' +
      ['pala:PALA [T]', 'sacos:SACOS', 'graben:TRINCHERA', 'nest:NIDO MG', 'rot:GIRAR', 'ok:CONSTRUIR', 'off:GUARDAR'].map(s => { const [k, t] = s.split(':'); return '<button data-z="' + k + '" type="button" style="background:#3a2616dd;color:#f3e6c4;border:1px solid #c8a030;border-radius:4px;padding:6px 8px;font:bold 11px sans-serif">' + t + '</button>'; }).join('');
    document.body.appendChild(el);
    el.addEventListener('pointerdown', e => { e.stopPropagation(); }, true);
    el.addEventListener('touchstart', e => { e.stopPropagation(); }, { passive: true });
    el.addEventListener('click', e => { const b = e.target.closest('button[data-z]'); if (!b) return; e.stopPropagation(); act(b.dataset.z); });
    return el;
  }
  function act(k) {
    if (!Z.enabled()) return;
    const eq = HM.current();
    if (k === 'off') { HM.equip(null); }
    else if (k === 'pala') { HM.equip(eq === 'pala' ? null : 'pala'); }
    else if (k === 'sacos') {
      if (Z.sup < 1) { say_('Sin suministros. Reponé en la base o en una bandera propia.', 2.4); return; }
      HM.equip('sacos', { n: Math.min(Z.sup, 4) });
    } else if (k === 'graben' || k === 'nest') { if (HM.equip('pala')) place.start(k); }
    else if (k === 'rot') { if (H.pl) place.rotate(1); }
    else if (k === 'ok') { if (H.pl) place.confirm(); else if (eq === 'sacos') { try { place.start('sacos'); } catch (e) { } } }
    hud();
  }
  function hud() {
    mk(); el.style.display = 'flex';
    const S = S_(), cd = Z.cd > 0 ? ' · espera ' + Math.ceil(Z.cd) + ' s' : '';
    const sig = [Z.sup, HM.current(), Math.ceil(Z.cd), live.length, Z.fr ? Z.fr.name + Math.round(Z.fr.d / 5) + Math.round(Z.fr.rel / 8) : ''].join('|'); if (sig === lastSig) return; lastSig = sig;
    const fr = Z.fr ? '<br><span style="color:#ff7a5a"><span style="display:inline-block;transform:rotate(' + (-Z.fr.rel) + 'deg)">▲</span> FRENTE · ' + Z.fr.name + (Z.fr.cont ? ' (en disputa)' : '') + ' · ' + Z.fr.d + ' m</span> <span style="opacity:.7">— cavá de cara a las flechas rojas</span>' : '';
    document.getElementById('cqz_t').innerHTML = '<b style="color:#ffd54a">ZAPADOR</b> · Suministros ' + Z.sup + '/' + CFG.supMax + cd + ' · <span style="opacity:.7">Obras ' + live.filter(l => l.own === 'P').length + ' · ' + (HM.current() || 'sin herramienta') + '</span>' + fr;
  }
  function hide() { if (el) el.style.display = 'none'; }
  addEventListener('keydown', e => {
    if (!Z.enabled() || e.repeat) return;
    if (e.code === 'KeyT') act('pala'); else if (e.code === 'KeyY') { const k = H.pl ? H.pl.kind : null; act(k === 'graben' ? 'nest' : k === 'nest' ? 'sacos' : 'graben'); }
  });

  Z.reset = () => { Z.clear(); Z.sup = CFG.supStart; Z.cd = 0; Z.rT = 0; lastSig = ''; hide(); };
  Z.stats = () => ({ sup: Z.sup, live: live.length, bag: live.filter(l => l.k === 'saco').length, seg: live.filter(l => l.k === 'seg').length, nest: live.filter(l => l.k === 'nest').length, botBuilds: live.filter(l => l.own === 'B').length });

  /* ---------------------------------------------------------------- ciclo: se engancha a update (solo con CQ50.on) */
  { const _u = update; update = function (dt) { const r = _u.apply(this, arguments); try { if (CQ.on) { const S = S_(); if (S && S._zInit !== true) { S._zInit = true; Z.reset(); } Z.tick(Math.min(dt || 0, .1)); } else if (live.length || (FM && FM.g.parent)) Z.clear(); } catch (e) { if (!Z.err) { Z.err = 1; console.warn('CQ zap', e); } } return r; }; }
})();
