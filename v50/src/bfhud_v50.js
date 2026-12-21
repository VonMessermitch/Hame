/* ============================================================================
   v50 · bfhud_v50 · Pantallas de despliegue estilo Battlefield 1
   - Visor 3D del soldado (clase + facción) con renderer propio, liviano y liberado al desplegar.
   - Minimapa grande (mapa 17/18) para elegir la bandera de despliegue: banderas A–E y bases
     con el color del dueño, disputadas parpadeando (no elegibles), jugador y escuadra.
   Se monta en el menú Battlefield (#bf_modal) y en la pantalla «ABATIDO» (#cq_dead).
   No edita conquista_v50.js: sincroniza con sus <select> (clase / bando / mapa / punto) y con
   CQ50.state().pick. Táctil: un solo puntero activo, tolerancia de arrastre, sin toques trabados.
   ============================================================================ */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.BFHUD50 || typeof T === 'undefined') return;
  const $ = id => document.getElementById(id);
  const COL = ['#62b873', '#d4523f', '#a6a6a0'];
  const FNAME = ['Volkskaya', 'Veyrn'];
  /* nombres de las armas por bando: salen de CQ50 (conquista_v50.js), así el visor y la partida dicen lo mismo */
  /* clase del menú → tipo de soldado de los bots → kit de modelo real (volsk32/veyrn32) */
  const KINDOF = { assault: 'assault', support: 'mg', medic: 'rifle', recon: 'rifle', at: 'rifle', zapador: 'assault', cabo: 'rifle', teniente: 'officer', fusilero: 'rifle' };
  const KIT = {
    17: { 0: { rifle: 'rifle', assault: 'r11', mg: 'mg', officer: 'officer' }, 1: { rifle: 'rifle', assault: 'assault', mg: 'mg', officer: 'officer' } },
    18: { 0: { rifle: 'r12', assault: 'r12', mg: 'mg', officer: 'r12off' }, 1: { rifle: 'rifle', assault: 'storm', mg: 'mg', officer: 'officer' } }
  };
  const GEARO = { medic: { medbag: true, armband: true }, zapador: { tools: true }, teniente: { mapcase: true, monocle: true }, cabo: { armband: true }, support: { tools: false } };
  const EQUIP = {
    assault: 'Cartucheras y bolsa de granadas',
    support: 'Ametralladora ligera de cargador · reserva grande',
    medic: 'Bolso sanitario · cura a aliados cercanos',
    recon: 'Fusil de cerrojo con zoom · pocas granadas',
    at: 'Fusil antitanque de 13,2 mm',
    zapador: 'Herramientas de zapa · carga extra de granadas',
    cabo: 'Galones de cabo · fusil y subfusil',
    teniente: 'Portamapas · revólver de oficial · sable de caballería',
    fusilero: 'Bayoneta calada · cinturón de cartuchos'
  };

  const H = { mode: '', host: null, panel: null, raf: 0, sv: null, key: '', skey: '', pk: '', t0: 0, lastS: 0, lastM: 0, hits: [], stat: null, statKey: '', squad: [], squadT: -9, note: '', noteT: 0, drag: null, tap: null, stats: { starts: 0, stops: 0, soldiers: 0, picks: 0, blocked: 0 } };

  /* ---------------------------------------------------------------- CSS */
  function css() {
    if ($('bf50_css')) return;
    const s = document.createElement('style'); s.id = 'bf50_css';
    s.textContent = [
      '.bf50,.bf50 *{box-sizing:border-box}',
      '.bf50{flex:1 1 auto;min-height:0;min-width:0;display:grid;gap:8px;grid-template-columns:minmax(0,5fr) minmax(0,6fr);grid-template-rows:minmax(0,1fr);font-family:Georgia,serif;color:#f3e6c4;text-align:left}',
      '.bf50-l{min-width:0;min-height:0;display:flex;flex-direction:column;gap:6px}',
      '.bf50-sol{flex:1 1 auto;min-height:0;display:flex;gap:8px}',
      '.bf50-cv{position:relative;flex:0 0 46%;min-width:80px;min-height:0;border:1px solid rgba(220,190,110,.45);border-radius:6px;background:radial-gradient(ellipse at 50% 85%,#4a3d27 0,#1a140c 75%);overflow:hidden;touch-action:none}',
      '.bf50-cv canvas{position:absolute;inset:0;width:100%;height:100%;display:block}',
      '.bf50-fac{position:absolute;left:5px;bottom:3px;font:bold 10px Georgia;letter-spacing:1px;text-shadow:0 1px 2px #000;pointer-events:none}',
      '.bf50-no3d{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:11px Georgia;opacity:.7;text-align:center;padding:6px}',
      '.bf50-info{flex:1 1 0;min-width:0;min-height:0;overflow:hidden auto;font-size:12px;line-height:1.3}',
      '.bf50-info h3{margin:0 0 4px;font:bold 17px Georgia;color:#ffd98a;letter-spacing:1px}',
      '.bf50-info dl{margin:0}.bf50-info dt{font:bold 9px Georgia;letter-spacing:1px;color:#c9a860;margin-top:4px}.bf50-info dd{margin:0;font-size:12px}',
      '.bf50-cls{flex:0 0 auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}',
      '.bf50-chip{margin:0!important;min-height:36px;min-width:0;padding:2px 4px;background:#3a2c1a;color:#f3e6c4;border:2px solid #a77b35;border-radius:6px;font:bold 12px Georgia;cursor:pointer;touch-action:manipulation;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;letter-spacing:0!important}',
      '.bf50-chip.on{background:#7a5518;border-color:#ffd24a;color:#fff}',
      '.bf50-lo{flex:0 0 auto;display:none;gap:4px}.bf50-lo .bf50-chip{flex:1 1 0;min-height:30px;font-size:11px}',
      '.bf50-map{min-width:0;min-height:0;display:flex;flex-direction:column;gap:4px}',
      '.bf50-cap{flex:0 0 auto;font:bold 12px Georgia;color:#ffd98a;min-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bf50-cap.warn{color:#ff9a7a}',
      '.bf50-mw{position:relative;flex:1 1 auto;min-height:0;border:1px solid rgba(220,190,110,.5);border-radius:6px;overflow:hidden;background:#17130c}',
      '.bf50-mw canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:pointer}',
      '.bf50-leg{flex:0 0 auto;font-size:10px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.bf50-leg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin:0 3px 0 6px;vertical-align:-1px}',
      /* host: pantalla ABATIDO */
      '#cq_dead.bf50h{padding:max(6px,env(safe-area-inset-top)) max(6px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(6px,env(safe-area-inset-left));align-items:stretch}',
      '#cq_dead.bf50h .cqc{box-sizing:border-box;max-width:1000px;width:100%;max-height:none;height:100%;margin:0 auto;display:flex;flex-direction:column;gap:6px;overflow:hidden;padding:8px 10px}',
      '#cq_dead.bf50h .cqc>h2{margin:0;font-size:20px;letter-spacing:2px}',
      '#cq_dead.bf50h .bf50-top{flex:0 0 auto;display:flex;align-items:baseline;gap:12px;justify-content:center;flex-wrap:wrap}',
      '#cq_dead.bf50h .bf50-top .cqs{margin:0}',
      '#cq_dead.bf50h #cq_dsp,#cq_dead.bf50h #cq_dnm,#cq_dead.bf50h #cq_dcls,#cq_dead.bf50h #cq_dlo{display:none!important}',
      '#cq_dead.bf50h #cq_dgo{flex:0 0 auto;margin:0;min-height:44px;width:100%}',
      /* host: menú Battlefield */
      '#bf_modal.bf50h{padding:max(6px,env(safe-area-inset-top)) max(6px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(6px,env(safe-area-inset-left))!important;align-items:stretch!important}',
      '#bf_modal.bf50h .bf-card{box-sizing:border-box!important;max-width:1000px!important;max-height:none!important;height:100%;margin:0 auto;display:flex;flex-direction:column;gap:6px;overflow:hidden!important;padding:10px 12px}',
      '#bf_modal.bf50h .bf-card>h2{margin:0!important;padding-bottom:4px!important;font-size:16px!important;flex:0 0 auto}',
      '.bf50-cfg{flex:0 0 auto;display:flex;flex-wrap:wrap;gap:6px 8px}.bf50-cfg .bf-field{flex:1 1 130px;min-width:0;margin:0!important}.bf50-cfg .bf-field>div{display:none}',
      '.bf50-cfg .bf-lbl{font-size:10px!important;margin-bottom:2px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bf50-cfg .bf-sel{padding:6px!important;min-height:36px;font-size:12px!important}',
      '#bf_modal.bf50h .bf-card>div:last-child{flex:0 0 auto;margin-top:0!important}',
      '#bf_modal.bf50h .bf-card>div:last-child button{min-height:42px;touch-action:manipulation}',
      /* vertical */
      '@media (max-aspect-ratio:1/1){.bf50{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}',
      '.bf50-sol{flex:0 0 auto;height:clamp(120px,24vh,230px)}',
      '.bf50-cls{display:flex;overflow-x:auto;overflow-y:hidden;gap:4px;-webkit-overflow-scrolling:touch;touch-action:pan-x;padding-bottom:2px}.bf50-chip{flex:0 0 auto;padding:2px 12px;min-height:40px}}',
      /* bajo de pantalla */
      '@media (max-height:440px){.bf50{gap:6px}.bf50-chip{min-height:30px;font-size:11px}.bf50-info{font-size:11px}.bf50-info h3{font-size:14px;margin-bottom:2px}.bf50-info dd{font-size:11px}.bf50-info dt{margin-top:2px;display:inline;margin-right:4px}.bf50-info dd{display:inline}.bf50-info dd::after{content:"";display:block}.bf50-leg{display:none}',
      '#cq_dead.bf50h .cqc{padding:5px 8px;gap:4px}#cq_dead.bf50h .cqc>h2{font-size:16px}#cq_dead.bf50h #cq_dgo{min-height:38px;padding:4px}',
      '#bf_modal.bf50h .bf-card{padding:6px 8px;gap:4px}#bf_modal.bf50h .bf-card>h2{font-size:13px!important}.bf50-cfg .bf-sel{min-height:30px;padding:3px!important}.bf50-cfg .bf-lbl{display:none}#bf_modal.bf50h .bf-card>div:last-child button{min-height:36px}}',
      '@media (max-width:420px){#bf_modal.bf50h .bf-card>h2{font-size:13px!important;letter-spacing:1px!important}#bf_modal.bf50h .bf50-sol{height:clamp(96px,19vh,140px)}.bf50-cfg .bf-lbl{display:none}}',
      '@media (max-aspect-ratio:1/1) and (max-height:700px){.bf50-sol{height:clamp(110px,25vh,165px)}.bf50-leg{display:none}.bf50-chip{min-height:34px}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ---------------------------------------------------------------- visor de soldado */
  function selVal(id) { const e = $(id); return e ? e.value : ''; }
  function ctx() {
    const CQ = window.CQ50, S = CQ && CQ.state && CQ.state();
    if (H.mode === 'dead' && S) return { map: S.map, team: S.pt, cls: selVal('cq_dcls') || S.cls, lo: +selVal('cq_dlo') || 0, pick: S.pick || 'base', S };
    const map = +selVal('bf_mod_map') || 17, team = selVal('bf_mod_faction') === 'veyrn' ? 1 : 0;
    let sp = selVal('bf_mod_spawn') || 'base'; if (/^flag[A-E]$/.test(sp)) sp = sp.slice(4);
    return { map, team, cls: selVal('bf_mod_class') || 'assault', lo: +selVal('bf_mod_lo') || 0, pick: sp, S: null };
  }
  function mkRenderer(cv) {
    const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); r.setClearColor(0x000000, 0); return r;
  }
  function svStart() {
    if (H.sv || !H.panel) return;
    const box = H.panel.querySelector('.bf50-cv'); const sv = { r: null, cv: null, sc: null, cam: null, g: null, ang: .6, idle: 0, w: 0, h: 0, ro: null };
    try {
      sv.cv = document.createElement('canvas'); box.insertBefore(sv.cv, box.firstChild);
      /* con la partida en marcha no se abre un 2.º contexto WebGL (memoria / móviles): se dibuja con el renderer del juego y se copia a un canvas 2D */
      sv.shared = H.mode === 'dead' && typeof renderer !== 'undefined' && !!renderer && !!renderer.domElement && typeof renderer.render === 'function';
      sv.r = sv.shared ? renderer : mkRenderer(sv.cv);
      sv.sc = new T.Scene(); sv.cam = new T.PerspectiveCamera(26, 1, .1, 30);
      sv.sc.add(new T.HemisphereLight(0xfff0d8, 0x3a3020, .95));
      const dl = new T.DirectionalLight(0xffe2b0, .85); dl.position.set(2.2, 3.2, 2.6); sv.sc.add(dl);
      const fl = new T.Mesh(new T.CircleGeometry(.75, 28), new T.MeshBasicMaterial({ color: 0x2a2316, transparent: true, opacity: .75 })); fl.rotation.x = -Math.PI / 2; fl.position.y = .005; sv.sc.add(fl); sv.fl = fl;
      if (window.ResizeObserver) { sv.ro = new ResizeObserver(() => svSize()); sv.ro.observe(box); }
      sv.cv.addEventListener('pointerdown', svDown); sv.cv.addEventListener('pointermove', svMove); sv.cv.addEventListener('pointerup', svUp); sv.cv.addEventListener('pointercancel', svUp); sv.cv.addEventListener('lostpointercapture', svUp);
    } catch (e) {
      console.warn('BFHUD50 visor', e); sv.r = null;
      const d = document.createElement('div'); d.className = 'bf50-no3d'; d.textContent = 'Vista 3D no disponible'; box.appendChild(d); sv.no = d;
    }
    H.sv = sv; H.skey = ''; H.stats.starts++; svSize();
  }
  function svSize() {
    const sv = H.sv; if (!sv || !sv.r) return; const b = sv.cv.parentNode, w = b.clientWidth | 0, h = b.clientHeight | 0; if (w < 8 || h < 8) return;
    if (w === sv.w && h === sv.h) return; sv.w = w; sv.h = h; if (sv.shared) { const k = Math.min(window.devicePixelRatio || 1, 1.5); sv.cv.width = Math.round(w * k); sv.cv.height = Math.round(h * k); sv.k = k; } else sv.r.setSize(w, h, false); sv.cam.aspect = w / h; sv.cam.updateProjectionMatrix(); svFit();
  }
  function svFit() {
    const sv = H.sv; if (!sv || !sv.g) return;
    sv.g.rotation.y = 0; sv.g.updateMatrixWorld(true);
    const bb = new T.Box3().setFromObject(sv.g), hh = Math.max(1.2, bb.max.y), fov = sv.cam.fov * Math.PI / 180, tn = Math.tan(fov / 2);
    const dh = (hh / 2 * 1.14) / tn, dw = (.62 * 1.14) / (tn * sv.cam.aspect);
    const d = Math.max(dh, dw) + .35, cy = hh * .5; sv.cam.position.set(0, cy + .08, d); sv.cam.lookAt(0, cy, 0);
  }
  function svRender(sv) {
    if (!sv.shared) { sv.r.render(sv.sc, sv.cam); return; }
    const R = sv.r, k = sv.k || 1, w = sv.w, h = sv.h; if (!w || !h) return;
    const vp = new T.Vector4(), sc = new T.Vector4(), cc = new T.Color(), st = { t: R.getScissorTest(), ac: R.autoClear, ca: R.getClearAlpha(), rt: R.getRenderTarget() };
    R.getViewport(vp); R.getScissor(sc); R.getClearColor(cc);
    try {
      R.setRenderTarget(null); R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); R.setClearColor(0x2a2114, 1); R.autoClear = true;
      R.render(sv.sc, sv.cam);
      const x = sv.cv.getContext('2d'), pr = R.getPixelRatio(), cv = R.domElement;
      x.clearRect(0, 0, sv.cv.width, sv.cv.height); x.drawImage(cv, 0, cv.height - h * pr, w * pr, h * pr, 0, 0, sv.cv.width, sv.cv.height);
    } finally { R.setRenderTarget(st.rt); R.setViewport(vp); R.setScissor(sc); R.setScissorTest(st.t); R.setClearColor(cc, st.ca); R.autoClear = st.ac; }
  }
  function svStop() {
    const sv = H.sv; if (!sv) return; H.sv = null; H.stats.stops++;
    try { if (sv.ro) sv.ro.disconnect(); } catch (e) { }
    try { if (sv.g && sv.sc) sv.sc.remove(sv.g); if (sv.r && !sv.shared) { sv.r.dispose(); if (sv.r.forceContextLoss) sv.r.forceContextLoss(); } } catch (e) { }
    if (sv.cv) { sv.cv.remove(); sv.cv.width = sv.cv.height = 1; } if (sv.no) sv.no.remove();
    H.skey = '';
  }
  function svDown(e) { const sv = H.sv; if (!sv || H.drag) return; H.drag = { id: e.pointerId, x: e.clientX, a: sv.ang }; try { sv.cv.setPointerCapture(e.pointerId); } catch (_) { } sv.idle = 2.5; e.preventDefault(); }
  function svMove(e) { const sv = H.sv; if (!sv || !H.drag || H.drag.id !== e.pointerId) return; sv.ang = H.drag.a + (e.clientX - H.drag.x) * .012; sv.idle = 2.5; }
  function svUp(e) { if (H.drag && (!e || e.pointerId === undefined || H.drag.id === e.pointerId)) { try { H.sv && H.sv.cv.releasePointerCapture(H.drag.id); } catch (_) { } H.drag = null; } }

  /* sable de caballería envainado (sable + vaina + correas del GLB, ARMAS3P.sablePartes, en metros): el puño en el cinturón, la vaina cayendo hacia atrás */
  function sabreBelt() {
    const A3 = window.ARMAS3P, Q = A3 && A3.sablePartes; if (!Q) return null;
    const g = new T.Group(); g.name = 'bf_sable_envainado';
    for (const k of ['sable', 'vaina', 'correas']) if (Q[k]) { const m = new T.Mesh(Q[k].G, Q[k].M); m.name = 'bf_' + k; g.add(m); }
    g.scale.setScalar(1.146 * .995);                  // 1,146 u/m del soldado de mkSoldier; el GLB mide 1,02 m y queda en 0,995 m
    g.position.set(SABRE_POS[0], SABRE_POS[1], SABRE_POS[2]); g.rotation.set(SABRE_ROT[0], SABRE_ROT[1], SABRE_ROT[2]);
    return g;
  }
  const SABRE_POS = [.3, .14, -.08], SABRE_ROT = [.61, 0, Math.PI];   // medido (m1.cjs): cadera y=0,8; la caída es de 35° como la de ANIMSOLD.sable; punta >= 0,05 sobre el piso
  function buildSoldier(team, cls, map, lo) {
    const kind = KINDOF[cls] || 'rifle', kit = (KIT[map] || KIT[17])[team][kind] || 'rifle';
    const camp = typeof CAMP !== 'undefined' ? CAMP : { pants: 0x4a4a3a };
    const off = kind === 'officer';
    const g0 = mkSoldier({ coat: team ? 0x3a3f4a : 0x56604a, pants: camp.pants, hat: 'helm', hatC: team ? 0x2a2c2e : 0x56604c, tab: typeof GARNET !== 'undefined' ? GARNET : 0xa02a2a, puttee: 0x3a3a36, officer: off, scale: 1 });
    const ent = { g: g0 };
    try { if (team === 0) volsk32(ent, kit); else veyrn32(ent, kit); } catch (e) { console.warn('BFHUD50 dress', e); }
    const g = ent.g, u = g.userData; g.scale.setScalar(1);
    const C = (window.CQ50 && CQ50.clsFor && CQ50.clsFor(cls, team, lo)) || { arm: ['rifle', 'revolver'] };
    try { gear20(g, Object.assign({ web: !window.GEAR50, pipe: undefined }, GEARO[cls] || {})); } catch (e) { }
    /* armas: principal en las manos, secundaria al cinto o a la espalda */
    const gun = k => { try { return k === 'revolver' ? mkGun('c96') : k === 'smg' ? wp8('stv') : k === 'lmg' ? wp8('bar') : k === 'atrifle' ? (() => { const w = wp8('bar'); w.scale.y = 1.3; return w; })() : wp8('mosin'); } catch (e) { return null; } };
    if (u.mR) { for (const c of u.mR.children.slice()) u.mR.remove(c); const w = gun(C.arm[0]); if (w) u.mR.add(w); }
    const sec = C.arm.find((k, i) => i > 0 && k !== 'sword'), sw = sec ? gun(sec) : null, sab = C.arm.indexOf('sword') >= 0;
    if (sab && u.b) { const sg = sabreBelt(); if (sg) { u.b.add(sg); u.bfSable = sg; } }   // u.bfSable: soldados_fpsc.enlazar conserva el equipo que cuelga de userData con nombre   // el sable envainado, con sus correas, del cinturón a la izquierda (la pistola va a la derecha)
    if (sw && u.b && u.ch) {
      if (sec === 'revolver') { sw.position.set(-.32, .02, .1); sw.rotation.set(0, 0, 0); sw.scale.setScalar(.9); u.b.add(sw); }
      else { sw.position.set(.1, .3, -.3); sw.rotation.set(.1, 0, .35); u.ch.add(sw); }
    }
    const long = C.arm[0] !== 'revolver' && C.arm[0] !== 'sword';
    try {
      if (long) { u.aR.rotation.x = -1.42; u.eR.rotation.x = -.15; u.aL.rotation.x = -1.35; u.aL.rotation.y = -.55; u.eL.rotation.x = -.2; }
      else { u.aR.rotation.x = -1.3; u.eR.rotation.x = -.2; u.aL.rotation.x = -.15; u.eL.rotation.x = -.2; }
    } catch (e) { }
    /* equipo real del módulo gear_v50 (si existe): lista de ítems y peso */
    let gx = '';
    try {
      const GA = window.GEAR50;
      if (GA && GA.on !== false && typeof GA.items === 'function') {
        const it = GA.items(ent), skip = { uniforme: 1, casco_acero: 1, casco_gorra: 1, casco_tanque: 1, pistola: 1, fusil: 1, subfusil: 1, ametralladora: 1, carabina: 1 }, a = [];
        for (const k in it) if (it[k] > 0 && !skip[k]) a.push((it[k] > 1 ? it[k] + '× ' : '') + k.replace(/_/g, ' '));
        gx = a.slice(0, 6).join(', '); if (typeof GA.weight === 'function') gx += (gx ? ' · ' : '') + 'carga ' + GA.weight(ent).toFixed(1).replace('.', ',') + ' kg';
      }
    } catch (e) { }
    return { g, gx };
  }
  function svSet(c) {
    const sv = H.sv; if (!sv) return; H.skey = c.team + '|' + c.cls + '|' + c.map + '|' + (c.lo | 0);
    if (sv.r) {
      if (sv.g) { sv.sc.remove(sv.g); sv.g = null; }
      try { const b = buildSoldier(c.team, c.cls, c.map, c.lo); sv.g = b.g; sv.gx = b.gx; sv.sc.add(b.g); H.stats.soldiers++; svFit(); }
      catch (e) { console.warn('BFHUD50 soldado', e); }
    }
    info(c); const f = H.panel.querySelector('.bf50-fac'); if (f) { f.textContent = (c.team ? 'IMPERIO ' : 'REPÚBLICA ') + FNAME[c.team].toUpperCase(); f.style.color = COL[c.team]; }
  }
  function info(c) {
    const CQ = window.CQ50, C = CQ && CQ.clsFor && CQ.clsFor(c.cls, c.team, c.lo); const el = H.panel.querySelector('.bf50-info'); if (!el || !C) return;
    const sv = H.sv, gx = sv && sv.gx ? ' · ' + sv.gx : '';
    const ar = C.arm.filter(k => k !== 'sword'), sw = C.arm.indexOf('sword') >= 0;
    el.innerHTML = '<h3>' + C.n + '</h3><dl><dt>BANDO</dt><dd>' + (c.team ? 'Imperio Veyrn' : 'República de Volskaya') + '</dd><dt>ARMA PRINCIPAL</dt><dd>' + (C.sn[ar[0]] || ar[0]) + '</dd><dt>SECUNDARIA</dt><dd>' + (ar[1] ? (C.sn[ar[1]] || ar[1]) : '—') +
      '</dd>' + (sw ? '<dt>CUERPO A CUERPO</dt><dd>Sable de caballería</dd>' : '') + '<dt>GRANADAS</dt><dd>' + C.gren + '</dd><dt>ROL</dt><dd>' + C.txt + '</dd><dt>EQUIPO</dt><dd>' + (EQUIP[C.id] || '') + gx + '</dd></dl>';
    /* cargamentos de la clase (sólo si hay más de uno) */
    const lo = H.panel.querySelector('.bf50-lo'); if (lo) {
      const k = C.id + '|' + c.team + '|' + C.vi; if (lo._k !== k) {
        lo._k = k; lo.innerHTML = ''; lo.style.display = C.vn.length > 1 ? 'flex' : 'none';
        C.vn.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'bf50-chip bf50-vc' + (i === C.vi ? ' on' : ''); b.textContent = n; b.dataset.i = i; b.addEventListener('click', () => setLo(i)); lo.appendChild(b); });
      }
    }
  }

  /* ---------------------------------------------------------------- minimapa */
  function mapModel(c) {
    const CQ = window.CQ50, M = CQ.maps[c.map], S = c.S, ch = M.chain, mk = M.marks;
    const fl = [];
    for (let i = 0; i < 5; i++) {
      const sf = S && S.flags && S.flags[i], p = ch[mk[i + 1]];
      fl.push(sf ? { id: sf.id, name: sf.name, lx: sf.lx, z: sf.z, own: sf.own, disp: !!(sf.n0 && sf.n1) || !!sf.disp } : { id: 'ABCDE'[i], name: M.names[i], lx: p[0], z: p[1], own: i < 2 ? 0 : i > 2 ? 1 : -1, disp: false });
    }
    const bases = [{ id: 'base', team: 0, name: M.bases[0], lx: ch[mk[0]][0], z: ch[mk[0]][1] }, { id: 'base', team: 1, name: M.bases[1], lx: ch[mk[6]][0], z: ch[mk[6]][1] }];
    return { M, fl, bases };
  }
  function selectable(c, id, mm) {
    if (id === 'base') return true;
    const f = mm.fl.find(q => q.id === id); return !!f && f.own === c.team && !f.disp;
  }
  function viewOf(M, w, h) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const n of M.chain) { x0 = Math.min(x0, n[0]); x1 = Math.max(x1, n[0]); z0 = Math.min(z0, n[1]); z1 = Math.max(z1, n[1]); }
    if (M.bounds) { x0 = Math.min(x0, M.bounds[0]); x1 = Math.max(x1, M.bounds[1]); z0 = Math.min(z0, M.bounds[2]); z1 = Math.max(z1, M.bounds[3]); }
    const pad = 0, mg = 28, sx = x1 - x0 + 2 * pad, sz = z1 - z0 + 2 * pad;
    const sV = Math.min((w - 2 * mg) / sx, (h - 2 * mg) / sz), sH = Math.min((w - 2 * mg) / sz, (h - 2 * mg) / sx);
    const hor = sH > sV, s = hor ? sH : sV, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    return { hor, s, tr: (lx, z) => hor ? [w / 2 + (mz - z) * s, h / 2 + (lx - mx) * s] : [w / 2 + (lx - mx) * s, h / 2 + (z - mz) * s], mx, mz };
  }
  function staticLayer(w, h, dpr, c, mm, v) {
    const S = c.S, key = [w, h, dpr, c.map, v.hor, S ? (typeof obstB !== 'undefined' ? obstB.length : 0) : 0].join('|');
    if (H.stat && H.statKey === key) return H.stat;
    const cv = document.createElement('canvas'); cv.width = w * dpr; cv.height = h * dpr; const x = cv.getContext('2d'); x.scale(dpr, dpr);
    const M = mm.M, g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1d1a11'); g.addColorStop(1, '#14110a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (M.bounds) {   // zona jugable
      const a = v.tr(M.bounds[0], M.bounds[3]), b = v.tr(M.bounds[1], M.bounds[2]), rx = Math.min(a[0], b[0]), ry = Math.min(a[1], b[1]);
      x.fillStyle = '#26210f'; x.fillRect(rx, ry, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])); x.strokeStyle = 'rgba(220,190,110,.35)'; x.lineWidth = 1.5; x.strokeRect(rx, ry, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    }
    x.strokeStyle = 'rgba(220,190,110,.07)'; x.lineWidth = 1; x.beginPath();   // cuadrícula cada 100 m
    for (let k = -1200; k <= 200; k += 100) { const a = v.tr(-400, k), b = v.tr(400, k); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); }
    for (let k = -400; k <= 400; k += 100) { const a = v.tr(k, -1200), b = v.tr(k, 200); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); }
    x.stroke();
    /* edificios y obstáculos reales (solo si el nivel ya está construido) */
    if (S && typeof obstB !== 'undefined') {
      x.fillStyle = 'rgba(70,62,44,.9)';
      for (const b of obstB) {
        if (b.po || b.step || b.h < 2.5 || (b.y0 || 0) > 1.2 || Math.abs(b.x - M.X) > 400 || b.z > 150 || b.z < -1050) continue;
        const p = v.tr(b.x - M.X, b.z), bw = Math.max(1.5, 2 * (v.hor ? b.hd : b.hw) * v.s), bh = Math.max(1.5, 2 * (v.hor ? b.hw : b.hd) * v.s);
        x.fillRect(p[0] - bw / 2, p[1] - bh / 2, bw, bh);
      }
    }
    const path = (arr) => { x.beginPath(); arr.forEach((n, i) => { const p = v.tr(n[0], n[1]); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); };
    x.lineJoin = x.lineCap = 'round';
    path(M.chain); x.strokeStyle = 'rgba(120,104,70,.35)'; x.lineWidth = Math.max(8, Math.min(26, 30 * v.s)); x.stroke();
    path(M.chain); x.strokeStyle = 'rgba(200,170,100,.55)'; x.lineWidth = 2; x.setLineDash([7, 5]); x.stroke(); x.setLineDash([]);
    path(M.vroute); x.strokeStyle = 'rgba(150,150,140,.35)'; x.lineWidth = 1.2; x.stroke();
    x.fillStyle = 'rgba(243,230,196,.75)'; x.font = 'bold 11px Georgia'; x.textAlign = 'left'; x.textBaseline = 'top';
    x.fillText(v.hor ? 'N →' : 'N ↑', 8, 6);
    const bar = 100 * v.s; x.fillStyle = 'rgba(243,230,196,.7)'; x.fillRect(8, h - 14, bar, 2); x.font = '10px Georgia'; x.textBaseline = 'bottom'; x.fillText('100 m', 8 + bar + 4, h - 9);
    H.stat = cv; H.statKey = key; return cv;
  }
  function drawMap(now) {
    const mc = H.panel.querySelector('.bf50-mc'), w = mc.clientWidth | 0, h = mc.clientHeight | 0; if (w < 40 || h < 40) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (mc.width !== Math.round(w * dpr) || mc.height !== Math.round(h * dpr)) { mc.width = Math.round(w * dpr); mc.height = Math.round(h * dpr); }
    const c = ctx(), CQ = window.CQ50; if (!CQ || !CQ.maps[c.map]) return;
    const mm = mapModel(c), v = viewOf(mm.M, w, h), S = c.S, x = mc.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    x.drawImage(staticLayer(w, h, dpr, c, mm, v), 0, 0, w, h);
    const hits = [], blink = Math.sin(now / 160) > 0, pulse = .5 + .5 * Math.sin(now / 260);
    const marks = [], labs = [];   // marcadores y rótulos: se ubican sin pisarse
    const lab = (txt, px, py) => labs.push({ txt, px, py });
    x.lineWidth = 3;
    /* bases */
    for (const b of mm.bases) {
      const p = v.tr(b.lx, b.z), ok = b.team === c.team, a = ok ? 1 : .75;
      x.globalAlpha = a; x.fillStyle = COL[b.team]; x.strokeStyle = '#101010'; x.beginPath(); x.rect(p[0] - 15, p[1] - 15, 30, 30); x.fill(); x.stroke();
      x.fillStyle = '#fff'; x.font = 'bold 15px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★', p[0], p[1] + 1);
      x.globalAlpha = 1; lab(ok ? 'Tu base' : 'Base enemiga', p[0], p[1]);
      if (ok) hits.push({ id: 'base', x: p[0], y: p[1], r: 26, name: b.name });
    }
    /* banderas */
    mm.fl.forEach((f, i) => {
      const p = v.tr(f.lx, f.z), ok = selectable(c, f.id, mm), col = f.own === -1 ? 2 : f.own;
      x.globalAlpha = ok ? 1 : (f.disp ? 1 : .55);
      x.fillStyle = f.disp ? (blink ? '#ffd24a' : '#3a3220') : COL[col]; x.strokeStyle = f.disp ? (blink ? '#fff' : '#ffd24a') : '#101010';
      x.lineWidth = 3; x.beginPath(); x.arc(p[0], p[1], 17, 0, 6.2832); x.fill(); x.stroke();
      if (f.disp) { x.setLineDash([4, 3]); x.strokeStyle = blink ? '#fff' : '#ff9a7a'; x.beginPath(); x.arc(p[0], p[1], 22, 0, 6.2832); x.stroke(); x.setLineDash([]); }
      x.fillStyle = f.disp && blink ? '#241c0c' : '#fff'; x.font = 'bold 16px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(f.id, p[0], p[1] + 1);
      x.globalAlpha = 1; lab(f.name + (f.disp ? ' · en disputa' : ''), p[0], p[1]);
      hits.push({ id: f.id, x: p[0], y: p[1], r: 27, name: f.name, ok, disp: f.disp });
    });
    for (const b of mm.bases) { const p = v.tr(b.lx, b.z); marks.push([p[0] - 16, p[1] - 16, 32, 32]); }
    for (const f of mm.fl) { const p = v.tr(f.lx, f.z); marks.push([p[0] - 23, p[1] - 23, 46, 46]); }
    const placed = []; x.font = '11px Georgia'; x.textAlign = 'left'; x.textBaseline = 'middle';
    const hit = (r, o) => r[0] < o[0] + o[2] && r[0] + r[2] > o[0] && r[1] < o[1] + o[3] && r[1] + r[3] > o[1];
    for (const L of labs) {
      const tw = x.measureText(L.txt).width, bw = tw + 4, bh = 14, px = L.px, py = L.py;
      const cand = v.hor ? [[px - bw / 2, py + 24], [px - bw / 2, py - 24 - bh], [px - bw / 2, py + 40], [px - bw / 2, py - 40 - bh], [px - bw / 2, py + 56], [px - bw / 2, py - 56 - bh], [px + 24, py - bh / 2], [px - 24 - bw, py - bh / 2]]
        : [[px + 24, py - bh / 2], [px - 24 - bw, py - bh / 2], [px - bw / 2, py + 24], [px - bw / 2, py - 24 - bh]];
      let pick = null;
      for (const c of cand) { const r = [Math.max(2, Math.min(w - 2 - bw, c[0])), Math.max(2, Math.min(h - 2 - bh, c[1])), bw, bh]; if (!placed.some(o => hit(r, o)) && !marks.some(o => hit(r, o))) { pick = r; break; } }
      if (!pick) { const c = cand[0]; pick = [Math.max(2, Math.min(w - 2 - bw, c[0])), Math.max(2, Math.min(h - 2 - bh, c[1])), bw, bh]; }
      placed.push(pick); x.fillStyle = 'rgba(16,13,8,.55)'; x.fillRect(pick[0], pick[1], bw, bh); x.fillStyle = 'rgba(243,230,196,.95)'; x.fillText(L.txt, pick[0] + 2, pick[1] + bh / 2 + 1);
    }
    /* escuadra y jugador */
    let pl = null;
    if (S) {
      if (now - H.squadT > 1000) { H.squadT = now; squadCalc(S); }
      for (const q of H.squad) { const p = v.tr(q.lx, q.z); x.fillStyle = q.main ? '#bfffd0' : COL[c.team]; x.strokeStyle = '#101010'; x.lineWidth = 1.5; x.beginPath(); x.arc(p[0], p[1], q.main ? 4.5 : 3, 0, 6.2832); x.fill(); x.stroke(); }
      if (S.dpos) pl = [S.dpos.x - S.X, S.dpos.z];
    } else {
      const sel = c.pick, f = sel === 'base' ? null : mm.fl.find(q => q.id === sel);
      const b = f || mm.bases[c.team]; pl = [b.lx, b.z];
    }
    if (pl) {
      const p = v.tr(pl[0], pl[1]); x.save(); x.translate(p[0], p[1]); x.fillStyle = '#fff'; x.strokeStyle = '#0a0a0a'; x.lineWidth = 2;
      if (S) { x.beginPath(); x.moveTo(-8, -8); x.lineTo(8, 8); x.moveTo(8, -8); x.lineTo(-8, 8); x.strokeStyle = '#fff'; x.lineWidth = 4; x.stroke(); }
      else { x.beginPath(); x.moveTo(0, -9); x.lineTo(7, 7); x.lineTo(0, 3); x.lineTo(-7, 7); x.closePath(); x.fill(); x.stroke(); }
      x.restore(); x.font = 'bold 10px Georgia'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'top'; x.fillText(S ? 'caíste acá' : 'vos', p[0], p[1] + 10);
    }
    /* selección */
    const sh = hits.find(q => q.id === c.pick);
    if (sh) { x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(sh.x, sh.y, 24 + pulse * 4, 0, 6.2832); x.stroke(); x.strokeStyle = '#ffd24a'; x.lineWidth = 2; x.beginPath(); x.arc(sh.x, sh.y, 21, 0, 6.2832); x.stroke(); }
    H.hits = hits;
  }
  function squadCalc(S) {
    H.squad = []; if (!S.bots || !S.sq) return;
    const pp = S.dpos || P.g.position; let best = null, bd = 1e9;
    for (const sq of S.sq[S.pt] || []) {
      let n = 0, d = 0; for (const b of sq.m) if (!b.dead) { d += Math.hypot(b.g.position.x - pp.x, b.g.position.z - pp.z); n++; }
      if (n && d / n < bd) { bd = d / n; best = sq; }
    }
    for (const b of S.bots) if (b.team === S.pt && !b.dead) H.squad.push({ lx: b.g.position.x - S.X, z: b.g.position.z, main: b.sq === best });
  }
  function setPick(id) {
    const c = ctx();
    if (H.mode === 'dead' && c.S) c.S.pick = id;
    else { const s = $('bf_mod_spawn'); if (s) { s.value = id; try { s.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { } } }
    H.stats.picks++;
  }
  function note(txt) { H.note = txt; H.noteT = performance.now() + 2600; }
  function mapTap(px, py) {
    const c = ctx(), mm = mapModel(c); let best = null, bd = 1e9;
    for (const q of H.hits) { const d = Math.hypot(q.x - px, q.y - py); if (d <= q.r + 6 && d < bd) { bd = d; best = q; } }
    /* las banderas no elegibles no están en la lista de «hits» de bases: se buscan igual */
    if (!best) return;
    if (best.id === 'base' || selectable(c, best.id, mm)) { setPick(best.id); note(''); }
    else { H.stats.blocked++; note(best.disp ? 'Bandera ' + best.id + ' en disputa: no se puede elegir' : best.id === 'base' ? '' : 'Bandera ' + best.id + ' no es tuya: no se puede elegir'); }
  }
  function mapPtr(mc) {
    const rel = e => { const r = mc.getBoundingClientRect(); return [(e.clientX - r.left) * (mc.clientWidth / (r.width || 1)), (e.clientY - r.top) * (mc.clientHeight / (r.height || 1))]; };
    mc.addEventListener('pointerdown', e => {
      if (H.tap) return; const p = rel(e); H.tap = { id: e.pointerId, x: p[0], y: p[1], t: performance.now() }; try { mc.setPointerCapture(e.pointerId); } catch (_) { } e.preventDefault();
    });
    mc.addEventListener('pointerup', e => {
      const t = H.tap; if (!t || t.id !== e.pointerId) return; H.tap = null; try { mc.releasePointerCapture(e.pointerId); } catch (_) { }
      const p = rel(e); if (Math.hypot(p[0] - t.x, p[1] - t.y) <= 14) mapTap(p[0], p[1]);
    });
    const cancel = e => { if (!e || !H.tap || H.tap.id === e.pointerId) H.tap = null; };
    mc.addEventListener('pointercancel', cancel); mc.addEventListener('lostpointercapture', cancel);
  }

  /* ---------------------------------------------------------------- panel */
  function buildPanel() {
    const p = document.createElement('div'); p.className = 'bf50';
    p.innerHTML = '<div class="bf50-l"><div class="bf50-sol"><div class="bf50-cv"><span class="bf50-fac"></span></div><div class="bf50-info"></div></div><div class="bf50-cls"></div><div class="bf50-lo"></div></div>' +
      '<div class="bf50-map"><div class="bf50-cap"></div><div class="bf50-mw"><canvas class="bf50-mc"></canvas></div>' +
      '<div class="bf50-leg"><i style="background:' + COL[0] + '"></i>Volkskaya<i style="background:' + COL[1] + '"></i>Veyrn<i style="background:' + COL[2] + '"></i>neutral<i style="background:#ffd24a"></i>en disputa (parpadea)<i style="background:#fff"></i>vos</div></div>';
    const box = p.querySelector('.bf50-cls'), CQ = window.CQ50;
    for (const k in CQ.classes) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'bf50-chip'; b.dataset.k = k; b.textContent = CQ.classes[k].n;
      b.addEventListener('click', () => setClass(k)); box.appendChild(b);
    }
    mapPtr(p.querySelector('.bf50-mc'));
    return p;
  }
  function setLo(i) {
    const id = H.mode === 'dead' ? 'cq_dlo' : 'bf_mod_lo', s = $(id); if (!s) return;
    s.value = String(i); try { s.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { }
  }
  function setClass(k) {
    const id = H.mode === 'dead' ? 'cq_dcls' : 'bf_mod_class', s = $(id); if (!s) return;
    s.value = k; try { s.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { }
  }
  function mountMenu(modal) {
    if (modal._bf50) return modal._bf50;
    const card = modal.querySelector('.bf-card'); if (!card) return null;
    const p = buildPanel(); modal._bf50 = p;
    const cfg = document.createElement('div'); cfg.className = 'bf50-cfg';
    const short = { bf_mod_map: 'MAPA', bf_mod_faction: 'TU BANDO', bf_mod_size: 'EJÉRCITOS (por bando)' };
    const goRow = $('bf_mod_go') && $('bf_mod_go').parentNode;
    for (const f of Array.from(card.querySelectorAll('.bf-field'))) {
      const s = f.querySelector('select'), id = s && s.id;
      if (id === 'bf_mod_class' || id === 'bf_mod_spawn') { f.style.display = 'none'; continue; }
      const l = f.querySelector('.bf-lbl'); if (l && short[id]) l.textContent = short[id];
      cfg.appendChild(f);
    }
    card.insertBefore(cfg, goRow || null); card.insertBefore(p, goRow || null);
    for (const id of ['bf_mod_map', 'bf_mod_faction']) { const s = $(id); if (s) s.addEventListener('change', () => { H.stat = null; H.skey = ''; }); }
    return p;
  }
  function mountDead(dd) {
    if (dd._bf50) return dd._bf50;
    const card = dd.querySelector('.cqc'); if (!card) return null;
    const p = buildPanel(); dd._bf50 = p;
    const top = document.createElement('div'); top.className = 'bf50-top';
    const h2 = card.querySelector('h2'), dt = $('cq_dt'); if (h2) top.appendChild(h2); if (dt) top.appendChild(dt);
    card.insertBefore(top, card.firstChild); card.insertBefore(p, $('cq_dsp'));
    return p;
  }

  /* ---------------------------------------------------------------- bucle */
  function sync(now) {
    const c = ctx(), CQ = window.CQ50; if (!CQ || !CQ.classes[c.cls]) return;
    const sk = c.team + '|' + c.cls + '|' + c.map + '|' + (c.lo | 0);
    if (H.sv && H.skey !== sk) { svSet(c); H.stat = null; }
    for (const b of H.panel.querySelectorAll('.bf50-chip')) b.classList.toggle('on', b.dataset.k === c.cls);
    const mm = mapModel(c);
    if (H.mode === 'dead' && !selectable(c, c.pick, mm) && c.S) { c.S.pick = 'base'; c.pick = 'base'; }
    const cap = H.panel.querySelector('.bf50-cap'), f = c.pick === 'base' ? null : mm.fl.find(q => q.id === c.pick);
    const warn = now < H.noteT && H.note;
    cap.classList.toggle('warn', !!warn);
    const base = 'Despliegue: ' + (f ? 'Bandera ' + f.id + ' · ' + f.name : 'Base · ' + mm.M.bases[c.team]);
    const txt = warn ? H.note : base + ' — tocá una bandera propia';
    const ck = txt + '|' + cap.clientWidth; if (cap._k !== ck) { cap._k = ck; cap.textContent = txt; if (!warn && cap.scrollWidth > cap.clientWidth + 1) cap.textContent = base; }
  }
  function loop(now) {
    H.raf = requestAnimationFrame(loop); if (!H.panel || document.hidden) return;
    try {
      sync(now);
      const sv = H.sv;
      if (sv && sv.r && sv.g && now - H.lastS > 33) {
        const dt = Math.min(.1, (now - H.lastS) / 1000); H.lastS = now;
        if (sv.idle > 0) sv.idle -= dt; else sv.ang += dt * .7;
        sv.g.rotation.y = sv.ang; svRender(sv);
      }
      if (now - H.lastM > 45) { H.lastM = now; drawMap(now); }
    } catch (e) { if (!H.err) { H.err = 1; console.warn('BFHUD50 loop', e); } }
  }
  function start(mode, host, panel) {
    stop(); H.mode = mode; H.host = host; H.panel = panel; H.note = ''; H.stat = null; H.squadT = -9;
    host.classList.add('bf50h'); svStart(); H.raf = requestAnimationFrame(loop);
  }
  function stop() {
    if (H.raf) cancelAnimationFrame(H.raf); H.raf = 0; svStop(); svUp(); H.tap = null;
    if (H.host) H.host.classList.remove('bf50h'); H.host = H.panel = null; H.mode = ''; H.hits = []; H.stat = null; H.squad = [];
  }
  function watch() {
    try {
      const dd = $('cq_dead'), md = $('bf_modal'); let mode = '', host = null;
      if (dd && dd.style.display !== 'none' && dd.style.display !== '' && getComputedStyle(dd).display !== 'none') { mode = 'dead'; host = dd; }
      else if (md && md.style.display !== 'none' && md.style.display !== '' && getComputedStyle(md).display !== 'none') { mode = 'menu'; host = md; }
      if (!mode) { if (H.host) stop(); return; }
      if (H.host === host && H.mode === mode && host.isConnected) return;
      if (!window.CQ50 || !CQ50.classes) return;
      const p = mode === 'dead' ? mountDead(host) : mountMenu(host); if (!p) return;
      start(mode, host, p);
    } catch (e) { console.warn('BFHUD50 watch', e); }
  }
  /* un toque trabado no debe dejar al visor/mapa pegado: se suelta todo al perder foco */
  const release = () => { H.tap = null; svUp(); };
  window.addEventListener('blur', release); document.addEventListener('visibilitychange', release);
  css();
  setInterval(watch, 150);
  window.BFHUD50 = {
    soldier: () => (H.sv && H.sv.g) || null,   // para pruebas: el soldado del visor
    ver: 'v50.1', state: () => ({ mode: H.mode, hits: H.hits.map(q => ({ id: q.id, x: Math.round(q.x), y: Math.round(q.y), ok: q.ok !== false && !q.disp })), sv: !!H.sv, renderer: !!(H.sv && H.sv.r), stats: H.stats, cls: H.panel ? ctx().cls : null }),
    pick: setPick, setClass, tap: mapTap, stop, watch
  };
})();
