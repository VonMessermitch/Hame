/* ============================================================================================
   SABLE_CAB · sable de caballería (GLB «sable_caballeria.glb», ver docs/CREDITOS_MODELOS.md) en todo el juego.

   Un solo GLB con tres mallas: «sable» (hoja + guarnición + puño), «vaina» y «correas» (tiros y presillas de la fuente;
   van siempre con la vaina, nunca con el sable de primera persona).
   Ejes del GLB: origen en el centro del puño, hoja hacia +Y, guardamano/filo hacia -Z; con el mismo transform
   la vaina contiene al sable (envainado).

   Dónde se usa (si el GLB no carga, todo queda como antes, con el sable procedural):
    1) PRIMERA PERSONA (VM32 «sb», niveles 1–12 y Black Sky/Auferstehung): reemplaza la hoja procedural de sabre32;
       la mano, el combo, la estela (R.tip) y las animaciones siguen siendo las de VM32.
    2) JUGADOR en tercera persona (pW.sword de v17, en la mano mR) + vaina colgada a la cintura izquierda.
    3) NPC con sable del motor (mkSabre de v16: teniente, caballería, espadachines): sable en la mano o envainado,
       y vaina a la cintura izquierda del soldado que lo lleva.
    4) Tropas de UNIFORMES (Sarmiento, Argentum): arma «sable» y «sable envainado» (cinto) con el filo de Aether intacto.
   Coste: geometría y materiales compartidos (2 materiales Phong); cada instancia es una malla más.
   ============================================================================================ */
(function (global) {
  'use strict';
  const T = global.THREE;
  if (!T) return;
  const URL = 'assets/models/weapons/sable_caballeria.glb';
  const S = global.SABLE_CAB = { ok: false, fallo: null, geo: {}, mat: {}, punta: null, npc: [], uni: [], dbg: { npc: 0, vainas: 0, uni: 0 } };
  const gv = (n) => { try { return (0, eval)(n); } catch (e) { return undefined; } };
  const NPC_ROT = Math.PI;                  // GLB (hoja +Y, filo -Z) -> convención del motor para la mano (hoja -Y, filo +Z)

  /* ---------------------------------------------------------------- carga */
  function cargar() {
    if (S.prom) return S.prom;
    S.prom = new Promise((ok) => {
      try {
        if (!T.GLTFLoader) throw new Error('sin GLTFLoader');
        new T.GLTFLoader().load(URL, (g) => {
          g.scene.traverse((o) => {
            if (!o.isMesh) return;
            const m0 = o.material, sable = o.name === 'sable' || (o.parent && o.parent.name === 'sable');
            const correas = o.name === 'correas' || (o.parent && o.parent.name === 'correas');
            const m = new T.MeshPhongMaterial({ map: m0.map || null, normalMap: m0.normalMap || null, color: 0xffffff,
              specular: sable ? 0x9a9a9a : 0x2a2622, shininess: sable ? 70 : 16 });
            if (m.map) m.map.encoding = T.LinearEncoding;
            const k = sable ? 'sable' : correas ? 'correas' : 'vaina'; S.geo[k] = o.geometry; S.mat[k] = m;
            if (sable && o.geometry) { o.geometry.computeBoundingBox(); }
          });
          const nd = g.parser && g.parser.json && g.parser.json.nodes;
          const pu = nd && nd[0] && nd[0].extras && nd[0].extras.punta;
          S.punta = pu ? new T.Vector3(pu[0], pu[1], pu[2]) : new T.Vector3(0, .93, 0);
          S.ok = !!(S.geo.sable && S.geo.vaina);
          if (!S.ok) S.fallo = 'GLB sin mallas sable/vaina';
          ok(S.ok); if (S.ok) aplicarTodo();
        }, undefined, (e) => { S.fallo = String((e && e.message) || e || 'error'); ok(false); });
      } catch (e) { S.fallo = String(e.message || e); ok(false); }
    });
    return S.prom;
  }
  S.precargar = cargar;
  function malla(k) { const m = new T.Mesh(S.geo[k], S.mat[k]); m.name = 'cab_' + k; m.castShadow = false; return m; }
  /* sable en convención del motor (hoja hacia -Y) con el puño en (0,y0,0) */
  function sableNPC(y0) { const g = new T.Group(); const m = malla('sable'); m.rotation.x = NPC_ROT; g.add(m); g.position.y = y0 || 0; g.name = 'sable_cab'; return g; }
  function vainaNPC(conSable, y0) { const g = new T.Group(); g.name = 'vaina_cab'; const v = malla('vaina'); v.rotation.x = NPC_ROT; v.position.y = y0 || 0; g.add(v); if (S.geo.correas) { const c = malla('correas'); c.rotation.x = NPC_ROT; c.position.y = y0 || 0; g.add(c); } if (conSable) { const s = malla('sable'); s.rotation.x = NPC_ROT; s.position.y = y0 || 0; g.add(s); g.userData.hoja = s; } return g; }

  /* ---------------------------------------------------------------- 1) primera persona */
  function vestirFP() {
    const VM = gv('VM32'); if (!VM || !VM.built || !VM.R || !VM.R.sb) return false;
    const R = VM.R.sb; if (R.cab) return true;
    const m = malla('sable'); m.frustumCulled = false; R.gun.add(m); R.cab = m;
    if (R.bl) R.bl.visible = false;
    if (R.tip && S.punta) R.tip.copy(S.punta);
    return true;
  }

  /* ---------------------------------------------------------------- 2) jugador en tercera persona */
  function vestirJugador() {
    const pW = gv('pW'), P = gv('P'); if (!pW || !pW.sword || !P || !P.g) return;
    const w = pW.sword; if (!w.userData.cab) {
      w.children.forEach((c) => { c.visible = false; });
      const s = sableNPC(.04); w.add(s); w.userData.cab = s;
    }
    const lv = gv('level'); if (!(lv <= 12) && !(global.BSM && global.BSM.on)) return;
    const u = P.g.userData; if (u && u.b && !u.vainaCab) { const v = vainaNPC(false); colgarCintura(v, u); u.b.add(v); u.vainaCab = v; S.dbg.vainas++; }
  }

  /* ---------------------------------------------------------------- 3) NPC del motor (mkSabre) */
  function colgarCintura(v) { v.position.set(.27, .08, -.04); v.rotation.set(.42, 0, .16); }   // cadera izquierda, punta hacia atrás
  function soldadoDe(o) { let p = o.parent, n = 0; while (p && n++ < 8) { if (p.userData && p.userData.b && p.userData.mR) return p; p = p.parent; } return null; }
  function vestirNPC(g) {
    if (!S.ok || g.userData.cabOk) return;
    const proc = g.userData.sabProc; if (proc) proc.visible = false;
    g.userData.cabOk = true; S.dbg.npc++;
    // ¿está colgado del cuerpo (envainado) o en la mano?
    const sold = soldadoDe(g), u = sold && sold.userData;
    if (u && g.parent === u.b) {
      // sable envainado a la cintura (el teniente): la vaina queda siempre; el sable (g) lo oculta el motor al desenvainar
      const v = vainaNPC(false, -.06); v.position.copy(g.position); v.rotation.copy(g.rotation); u.b.add(v); u.vainaCab = v; S.dbg.vainas++;
      g.add(sableNPC(-.06));
      g.userData.envainado = true;
    } else {
      g.add(sableNPC(-.06));
      if (u && !u.vainaCab) { const v = vainaNPC(false); colgarCintura(v, u); u.b.add(v); u.vainaCab = v; S.dbg.vainas++; }
      else if (!u) S.npc.push(g);        // todavía sin padre: se revisa más tarde para colgarle la vaina al soldado
    }
  }
  function revisarPendientes() {
    for (let i = S.npc.length - 1; i >= 0; i--) {
      const g = S.npc[i]; const sold = soldadoDe(g);
      if (!g.parent) continue;
      S.npc.splice(i, 1);
      if (sold) { const u = sold.userData; if (!u.vainaCab) { const v = vainaNPC(false); colgarCintura(v, u); u.b.add(v); u.vainaCab = v; S.dbg.vainas++; } }
    }
  }
  const todos = [];
  function envolverMkSabre() {
    const mk = gv('mkSabre'); if (typeof mk !== 'function' || mk._cab) return;
    const nuevo = function () {
      const g = new T.Group(), m = mk.apply(this, arguments); g.add(m); g.userData.sabProc = m; g.name = 'sable_npc';
      todos.push(g); if (todos.length > 400) todos.splice(0, 100);
      if (S.ok) Promise.resolve().then(() => vestirNPC(g));      // tras el add() del que lo creó
      return g;
    };
    nuevo._cab = true;
    S._mk = nuevo; try { (0, eval)('mkSabre=SABLE_CAB._mk'); } catch (e) { }
  }

  /* ---------------------------------------------------------------- 4) UNIFORMES (Sarmiento) */
  function envolverUniformes() {
    const UN = global.UNIFORMES; if (!UN || !UN.arma || UN.arma._cab) return;
    const a0 = UN.arma;
    UN.arma = function (id, opts) {
      const m = a0.apply(this, arguments);
      if (m && id === 'sable') { S.uni.push({ m, vaina: !!(opts && opts.vaina) }); if (S.ok) vestirUni(S.uni[S.uni.length - 1]); }
      return m;
    };
    UN.arma._cab = true;
  }
  const VACIA = new T.BufferGeometry();
  function vestirUni(it) {
    if (it.ok) return; it.ok = true; const m = it.m; S.dbg.uni++;
    m.geometry = VACIA;                       // el casco procedural deja de dibujarse; el filo de Aether (hijo) sigue
    if (it.vaina) m.add(vainaNPC(true, -.02));
    else { m.add(sableNPC(-.02)); if (m.userData.filo) m.userData.filo.scale.x = .3; }   // filo de Aether pegado a la hoja nueva
  }

  /* ---------------------------------------------------------------- aplicar */
  function aplicarTodo() {
    vestirFP(); vestirJugador();
    for (const g of todos) vestirNPC(g);
    for (const it of S.uni) vestirUni(it);
  }
  // sabre32 crea su hoja dentro de R.bl (ver v32_vm.js); si VM32 se construye después de la carga, vestir en el primer fotograma
  let tRev = 0;
  function tick(dt) {
    if (!S.ok) return;
    if (!vestirFP.done) vestirFP.done = vestirFP();
    tRev -= dt; if (tRev <= 0) { tRev = 1; vestirJugador(); revisarPendientes(); }
  }
  S.tick = tick;

  envolverMkSabre(); envolverUniformes();
  // los módulos de UNIFORMES pueden cargarse después: reintento corto
  let n = 0; const iv = setInterval(() => { envolverUniformes(); envolverMkSabre(); if (++n > 20) clearInterval(iv); }, 500);
  cargar();
  // enganche al bucle: vmUpd13 corre cada fotograma en todos los modos con primera persona; si no existe, un intervalo
  const v0 = gv('vmUpd13');
  if (typeof v0 === 'function') {
    const w = function (dt) { const r = v0.apply(this, arguments); try { tick(dt || .016); } catch (e) { } return r; };
    try { global.__vmUpd13Cab = w; (0, eval)('vmUpd13=__vmUpd13Cab'); } catch (e) { }
  }
  setInterval(() => { try { tick(.25); } catch (e) { } }, 250);     // los niveles 1–12 no pasan por vmUpd13: revisión periódica
})(typeof window !== 'undefined' ? window : this);
