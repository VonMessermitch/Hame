/* ============================================================================================
   VEYRN_FP · integración de las armas de Veyrn (V98, Sturm V22K, V-MG 19) en el motor unificado.

   1) PRIMERA PERSONA del jugador: se usa la misma escena VM13 y su cámara (v25.js + v32_vm.js). En las misiones de Veyrn
      (XIX, XX, XXI y 21/1, Battlefield con el bando de Veyrn) el contenido del slot fusil / subfusil / ametralladora ligera se
      reemplaza por ARMA_V98 / ARMA_STURM_V22K / ARMA_VMG19; el resto (pistola, sable, granada, cuerpo a cuerpo) sigue siendo VM32.
      El motor manda: disparo (fire), recarga (P.rel / P.rld), munición (P.weapons[...].mag), cadencia (w.cd), caminar / correr /
      apuntar. La animación se acompasa a la duración real (anim.vel) y no hay un segundo bucle de armas.
   2) TERCERA PERSONA de los soldados de Veyrn (aliados de spawnVeyrnAlly, enemigos de veyrn32, bots de Battlefield):
      el GLB real según el rol (rifle -> V98, smg/assault/officer -> V22K, lmg/mg -> V-MG 19), UNA carga por GLB y clones por soldado,
      con geometría fusionada (una malla por material) y LOD: cerca (<44 m y entre los 8 más próximos) el GLB, lejos el arma vieja.
      El arma vieja (n.rif) sigue en su sitio: los trazadores, el humo y las animaciones de mano (mR/mL) no cambian.
   3) Carga: los GLB son archivos (assets/models/weapons/veyrn_*.glb). VEYRN_FP.precargar() lo usa la pantalla de carga. Si el
      GLB no se puede leer (file:// sin servidor, 404) todo cae al arma vieja sin errores.
   ============================================================================================ */
(function (global) {
  'use strict';
  const T = global.THREE;
  if (!T || global.VEYRN_FP) return;
  const BASE = 'assets/models/weapons/';
  const DEF = {
    v98: { url: BASE + 'veyrn_v98.glb', api: 'ARMA_V98', n: 'Fusil V98' },
    sturm: { url: BASE + 'veyrn_sturm_v22k.glb', api: 'ARMA_STURM_V22K', n: 'Sturm V22K' },
    vmg: { url: BASE + 'veyrn_vmg19.glb', api: 'ARMA_VMG19', n: 'V-MG 19' },
  };
  const SLOT = { rifle: 'v98', smg: 'sturm', lmg: 'vmg' };          // slot del motor -> arma de Veyrn
  const VF = global.VEYRN_FP = { def: DEF, gltf: {}, fp: {}, npcBase: {}, prom: {}, fallo: {}, npcs: [], pend: [], drive: false, key: null, err: null, dbg: {}, nNear: 0 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gv = (n) => { try { return (0, eval)(n); } catch (e) { return undefined; } };   // globales de los otros <script> (let/const de nivel superior)

  /* ------------------------------------------------------------------ carga (una sola vez por GLB) */
  function cargarGLB(k) {
    if (VF.prom[k]) return VF.prom[k];
    VF.prom[k] = new Promise((ok) => {
      try {
        if (!T.GLTFLoader) throw new Error('sin GLTFLoader');
        new T.GLTFLoader().load(DEF[k].url, (g) => { VF.gltf[k] = g.scene; ok(g.scene); },
          undefined, (e) => { VF.fallo[k] = String((e && e.message) || e || 'error'); ok(null); });
      } catch (e) { VF.fallo[k] = String(e.message || e); ok(null); }
    });
    return VF.prom[k];
  }
  function clonarMat(scene) {      // clon del árbol con materiales propios (el arma de primera persona les pone sombreadores y mapas)
    const c = scene.clone(true), mm = new Map();
    c.traverse(o => { if (o.isMesh) { let m = mm.get(o.material); if (!m) { m = o.material.clone(); mm.set(o.material, m); } o.material = m; } });
    return c;
  }
  /* fusiona todas las mallas del GLB en una por material (para los soldados: pocas llamadas de dibujo) */
  function fusionar(scene) {
    scene.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(scene.matrixWorld).invert(), grupos = new Map();
    scene.traverse(o => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      let p = o, vis = true; while (p) { if (p.visible === false) { vis = false; break; } p = p.parent; } if (!vis) return;
      let g = grupos.get(o.material); if (!g) grupos.set(o.material, g = []); g.push(o);
    });
    const out = new T.Group(), v = new T.Vector3(), nm = new T.Matrix3(), mat = new T.Matrix4();
    for (const [m0, lista] of grupos) {
      let nv = 0, ni = 0;
      for (const o of lista) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni);
      let vo = 0, io = 0;
      for (const o of lista) {
        const g = o.geometry, pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv;
        mat.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mat);
        for (let i = 0; i < pa.count; i++) {
          v.fromBufferAttribute(pa, i).applyMatrix4(mat); P[(vo + i) * 3] = v.x; P[(vo + i) * 3 + 1] = v.y; P[(vo + i) * 3 + 2] = v.z;
          if (na) { v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); N[(vo + i) * 3] = v.x; N[(vo + i) * 3 + 1] = v.y; N[(vo + i) * 3 + 2] = v.z; }
          if (ua) { U[(vo + i) * 2] = ua.getX(i); U[(vo + i) * 2 + 1] = ua.getY(i); }
        }
        if (g.index) for (let i = 0; i < g.index.count; i++) I[io + i] = g.index.getX(i) + vo; else for (let i = 0; i < pa.count; i++) I[io + i] = vo + i;
        vo += pa.count; io += g.index ? g.index.count : pa.count;
      }
      const G = new T.BufferGeometry();
      G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); G.setAttribute('uv', new T.BufferAttribute(U, 2));
      G.setIndex(new T.BufferAttribute(I, 1)); G.computeBoundingSphere();
      const m = m0.clone(); m.normalMap = m.aoMap = m.metalnessMap = m.roughnessMap = null; m.metalness = .35; m.roughness = .6; m.envMap = null; m.onBeforeCompile = function () { };
      const me = new T.Mesh(G, m); me.frustumCulled = true; out.add(me);
    }
    return out;
  }
  function baseNPC(k) {
    if (VF.npcBase[k]) return VF.npcBase[k];
    const s = VF.gltf[k]; if (!s) return null;
    const b = fusionar(s); b.name = 'veyrn_' + k; return (VF.npcBase[k] = b);
  }

  /* ------------------------------------------------------------------ primera persona */
  function detalle() { let d = 1; try { d = clamp((G.detail | 0) + 1, 1, 3); } catch (e) { } return d; }
  function crearFP(k) {
    if (VF.fp[k] || VF.fallo[k] || !VF.gltf[k]) return VF.fp[k] || null;
    const A = global[DEF[k].api], VM = VM13; if (!A || !VM || !VM.scene) return null;
    try {
      const vm = new A.Clase(clonarMat(VF.gltf[k]), { detalle: detalle() });
      vm.root.visible = false; VM.scene.add(vm.root); vm.k = k; VF.fp[k] = vm;
      vm.on('*', (d, ev) => sonido(vm, ev));
      return vm;
    } catch (e) { VF.fallo[k] = 'FP: ' + (e.message || e); VF.err = VF.fallo[k]; try { console.warn('[VEYRN_FP]', VF.err); } catch (e2) { } return null; }
  }
  /* sonidos mecánicos: reusan los sintetizados del motor (snd) y los clips de disparo ya los reproduce el motor (weaponSfx) */
  function sonido(vm, ev) {
    const s = snd; if (typeof s !== 'function') return;
    try {
      switch (ev) {
        case 'cerrojo_levanta': case 'cerrojo_adelante': case 'cerrojo_atras': case 'cerrojo_baja':
          s(ev === 'cerrojo_atras' ? 230 : 380, .07, 'square', .045); s(1500, .03, 'triangle', .03); break;
        case 'cartucho': s(1900, .035, 'triangle', .04); s(700, .05, 'square', .02); break;
        case 'cargador_sale': case 'cargador_entra': s(ev === 'cargador_sale' ? 260 : 340, .09, 'square', .05); break;
        case 'clic': s(1100, .03, 'square', .035); break;
        case 'selector_cambio': case 'seguro_cambio': s(900, .025, 'square', .03); break;
      }
    } catch (e) { }
  }
  function activo() {
    if (VF.ghost) return true;
    try {
      const lv = level;
      if (lv === 19 || lv === 20) return true;
      const Y = global.VEYRN50;                                          // v50 maneja XIX y XX: dibuja la vista temporalmente como nivel 18
      if (Y && Y.on && (Y.lv === 19 || Y.lv === 20)) return true;
      const M = global.VEYRN_MISSIONS_VGAI; if (M && ((M.N19 && M.N19.on) || (M.N20 && M.N20.on))) return true;
      if (lv === 21) return true;                  // XXI, 21/1 y Black Sky / Auferstehung (en BS activo21() decide cuándo se ve)
      const C = global.CQ50; if (C && C.on && C.S && C.S.pt === 1) return true;
    } catch (e) { }
    return false;
  }
  VF.activo = activo;
  const win = (u, a, b, c, d) => u < a || u > d ? 0 : u < b ? sm((u - a) / (b - a)) : u <= c ? 1 : 1 - sm((u - c) / (d - c));
  const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

  function sincTiro(vm, w) {            // el motor ya descontó el cartucho: la animación hace el mismo disparo
    const e = vm.est;
    vm.anim = null; vm.pend = null; e.seguro = false; e.cerrojoAbierto = false; e.listo = true; e.guardada = false;
    e.municion = Math.min(vm.capacidad, (w.mag | 0) + 1);
    vm.ciclo.t = 99;
    if (vm.k === 'v98') { vm.velG = clamp(1.3 / Math.max(.3, (w.cd || .7) - .1), 1, 3.2); }
    vm.disparar();
    if (vm.k === 'v98' && vm.pend) vm.pend.t = .1;   // el ciclo del cerrojo arranca enseguida: la cadencia la fija el motor
  }
  function pasoFP(dt) {
    const VM = VM13, V32 = VM32;
    const ocultar = () => { for (const k in VF.fp) VF.fp[k].root.visible = false; if (VF.drive) { VF.drive = false; VF.key = null; } };
    if (!VM || !VM.on || !activo() || !P || !P.weapons) return ocultar();
    const key = SLOT[P.cur];
    if (!key || VF.fallo[key] || P.mg) return ocultar();
    if (!VF.gltf[key]) { cargarGLB(key); return ocultar(); }
    const vm = VF.fp[key] || crearFP(key);
    if (!vm) return ocultar();
    for (const k in VF.fp) if (k !== key) VF.fp[k].root.visible = false;
    // el arma vieja de VM32 deja de verse (se sigue calculando: de ahí salen la velocidad, el correr y la inercia)
    try { for (const k in V32.R) if (k !== 'P' || P.cur !== 'revolver') V32.R[k].root.visible = false; } catch (e) { }
    VF.drive = true;
    const w = P.weapons[P.cur];
    if (VF.key !== key) { VF.key = key; vm.play('sacar'); VF.rl = false; }
    vm.root.visible = true;
    // recarga del motor
    const recargando = P.rel > 0 && P.reloading === P.cur;
    if (recargando && !VF.rl) {
      VF.rl = true;
      const falta = clamp((w.max | 0) - (w.mag | 0), 1, vm.capacidad);
      vm.est.municion = Math.max(0, Math.min(vm.capacidad, w.mag | 0)); vm.anim = null; vm.pend = null;
      vm.play(key === 'v98' ? 'recarga' : (w.mag > 0 ? 'recarga_tactica' : 'recarga'), { faltan: falta });
      if (vm.anim) { const c = vm.def ? vm.def.clips[vm.anim.nombre] : null; const dur = c ? c.dur : 3; vm.anim.vel = clamp(dur / Math.max(.6, P.rld || w.reload || 2.2), .6, 3.5); }
    } else if (!recargando && VF.rl) {
      VF.rl = false;
      if (vm.anim && /^recarga/.test(vm.anim.nombre)) {   // interrumpida (cambio de arma) o terminada antes: se corta
        if (P.rel > 0 || P.reloading) { vm.anim = null; } else { const c = vm.def.clips[vm.anim.nombre]; if (vm.anim.t < c.dur) { vm.anim = null; vm.est.cerrojoAbierto = false; } }
      }
      vm.setMunicion(w.mag | 0);
    }
    if (!recargando && !(vm.anim && /^recarga/.test(vm.anim.nombre))) vm.setMunicion(w.mag | 0);
    // cuerpo a cuerpo con la bayoneta (V98)
    const bt = P.bt >= 0;
    if (bt && !VF.bt && key === 'v98' && !recargando) vm.play('estocada');
    VF.bt = bt;
    // inspección del motor
    const ins = (VM.ins || 0) > 0; if (ins && !VF.ins && !recargando) vm.play('inspeccionar'); VF.ins = ins;
    // estado de movimiento (el cálculo de VM32: velocidad suavizada, correr, giro)
    const st = {
      apuntar: P.aim > 0 && !(V32.runK > .5) ? 1 : 0, velocidad: V32.spd || 0, correr: (V32.runK || 0) > .5, enSuelo: P.gnd !== false,
      giroYaw: clamp((V32.sx || 0) * 22, -6, 6), giroPitch: clamp((V32.sy || 0) * 22, -6, 6), disparando: false,
    };
    if (vm.anim && /^ciclo/.test(vm.anim.nombre)) vm.anim.vel = vm.velG || 1;
    vm.update(dt, st);
    // interacción (saquear, abrir, usar): el arma baja y se inclina como la vieja
    if (V32.use > 0) { const q = win(1 - V32.use / .7, 0, .22, .6, 1); vm.root.position.y -= .11 * q; vm.root.position.x += .05 * q; vm.root.rotation.x -= .42 * q; vm.root.rotation.z -= .25 * q; }
    // granada: baja el arma como la vieja
    if (V32.thr >= 0) { const q = win(V32.thr, 0, .12, .45, .62); vm.root.position.y -= .14 * q; vm.root.rotation.x -= .35 * q; }
  }

  /* ------------------------------------------------------------------ tercera persona (soldados) */
  function rolDe(n, kind) {
    const w = n.wpn;
    if (w === 'p') return null;
    if (w === 'lmg' || n.k8 === 'bar' || kind === 'mg') return 'vmg';
    if (w === 'smg' || n.k8 === 'stv' || kind === 'assault' || kind === 'officer') return 'sturm';
    if (w === 'r' || kind === 'rifle' || kind === 'naval' || kind === 'winter' || kind === 'r11' || n.k8 === 'mosin') return 'v98';
    return null;
  }
  const COLOCA = {                                                       // el modelo (cañón a -Z, arriba +Y) al marco del arma vieja (cañón a -Y, arriba -Z)
    v98: { p: [0, .02, 0], s: 1 }, sturm: { p: [0, .02, 0], s: 1 }, vmg: { p: [0, .02, 0], s: 1 },
  };
  function ponerGLB(n, k) {
    const b = baseNPC(k); if (!b) return false;
    const u = n.g && n.g.userData, mR = u && u.mR; if (!mR) return false;
    let old = n.rif;
    if (!old || old.parent !== mR) {              // sin arma vieja (p. ej. un tipo que no llevaba): se crea un portador vacío
      old = new T.Group(); old.name = 'rif_veyrn'; mR.add(old); n.rif = old;
    }
    if (old.userData.vglb) { if (old.userData.vglb === k) return true; old.remove(old.userData.vgun); }
    const g = b.clone(true), c = COLOCA[k];
    const h = new T.Group(); h.name = 'veyrn_gun_' + k; h.rotation.x = -Math.PI / 2; h.position.set(...c.p); h.scale.setScalar(c.s); h.add(g); h.visible = false;
    old.add(h); old.userData.vglb = k; old.userData.vgun = h;
    VF.npcs.push({ n, old, h, near: false });
    return true;
  }
  function aplicarNPC(n, kind) {
    try {
      const k = rolDe(n, kind); if (!k || !n || !n.g) return;
      if (VF.fallo[k]) return;
      if (VF.gltf[k]) { ponerGLB(n, k); return; }
      VF.pend.push({ n, k, kind }); cargarGLB(k).then(() => { if (VF.gltf[k]) vaciar(); });
    } catch (e) { VF.err = 'npc: ' + (e.message || e); }
  }
  function vaciar() { const l = VF.pend.splice(0); for (const q of l) { if (VF.gltf[q.k]) { try { ponerGLB(q.n, q.k); } catch (e) { } } else if (!VF.fallo[q.k]) VF.pend.push(q); } }
  let tLod = 0;
  function pasoLOD(dt) {
    tLod -= dt; if (tLod > 0 || !VF.npcs.length) return; tLod = .35;
    const cp = cam.position, L = [];
    for (let i = VF.npcs.length - 1; i >= 0; i--) {
      const r = VF.npcs[i], p = r.n.g;
      if (!p || !p.parent || !r.old.parent) { r.h.visible = false; VF.npcs.splice(i, 1); continue; }
      const q = p.position, d = Math.hypot(q.x - cp.x, q.z - cp.z);
      r.d = p.visible === false ? 1e9 : d; L.push(r);
    }
    L.sort((a, b) => a.d - b.d);
    let near = 0;
    for (let i = 0; i < L.length; i++) {
      const r = L[i], on = i < 8 && r.d < 44;
      if (on) near++;
      if (on !== r.near) {
        r.near = on; r.h.visible = on;
        for (const c of r.old.children) if (c !== r.h) c.visible = !on;
      }
    }
    VF.nNear = near;
  }

  /* ------------------------------------------------------------------ ganchos en el motor */
  function enganchar() {
    if (VF.hooked) return; VF.hooked = true;
    try {
      // dibujo de las armas de vista tras vmUpd13 (VM32 ya calculó la pose y el estado)
      if (typeof vmUpd13 === 'function') {
        (0, eval)('vmUpd13=(function(_v){return function(dt){_v.apply(this,arguments);try{VEYRN_FP.paso(dt)}catch(e){VEYRN_FP.err=String(e&&e.stack||e)}}})(vmUpd13)');
      }
      // el disparo del motor dispara también el arma de vista
      (0, eval)('fire=(function(_f){return function(){var c=P.cur,w=P.weapons&&P.weapons[c],m0=w?w.mag:0,n0=bullets.length;var r=_f.apply(this,arguments);try{if(w&&!P.mg&&(w.mag<m0||bullets.length>n0))VEYRN_FP.tiro(w)}catch(e){VEYRN_FP.err=String(e&&e.stack||e)}return r}})(fire)');
      // sin vainas ni humo duplicados del modelo viejo mientras manda el arma nueva
      (0, eval)('if(typeof eject32==="function")eject32=(function(_e){return function(){if(VEYRN_FP.drive)return;return _e.apply(this,arguments)}})(eject32)');
      (0, eval)('if(typeof smoke32==="function")smoke32=(function(_e){return function(){if(VEYRN_FP.drive)return;return _e.apply(this,arguments)}})(smoke32)');
      // tercera persona: veyrn32 (soldados de Veyrn) y arm13 (re-armado)
      (0, eval)('if(typeof veyrn32==="function")veyrn32=(function(_e){return function(t,kind,o){var r=_e.apply(this,arguments);try{VEYRN_FP.npc(t,kind)}catch(e){}return r}})(veyrn32)');
      (0, eval)('if(typeof arm13==="function")arm13=(function(_e){return function(n,k){var r=_e.apply(this,arguments);try{if(n&&n.v32k&&String(n.v32k).indexOf("E:")===0)VEYRN_FP.npc(n,String(n.v32k).slice(2))}catch(e){}return r}})(arm13)');
      (0, eval)('update=(function(_u){return function(dt){var r=_u.apply(this,arguments);try{VEYRN_FP.lod(dt);VEYRN_FP.vista21(dt)}catch(e){}return r}})(update)');
    } catch (e) { VF.err = 'ganchos: ' + (e.message || e); try { console.warn('[VEYRN_FP]', VF.err); } catch (e2) { } }
  }
  VF.paso = pasoFP;
  VF.tiro = function (w) {
    if (!VF.drive) return;
    const vm = VF.fp[VF.key]; if (vm) sincTiro(vm, w);
  };
  /* XXI y 21/1: el motor no dibujaba el arma de vista en el nivel 21 (vmUpd13 solo conoce 13 a 18). Se llama a vmUpd13 como nivel 18, igual que hace v50 con XIX y XX. */
  VF.vista21 = function (dt) {
    if (level !== 21) return;
    if (!playing || !fpv || !activo21()) {          // fuera de juego (cinemática, Panzerfaust, vehículo): se apaga la vista
      if (VM13.on) { VM13.on = false; try { VM32.on = false; hide32(); } catch (e) { } for (const k in VF.fp) VF.fp[k].root.visible = false; VF.drive = false; }
      return;
    }
    if (typeof N18 === 'undefined' || typeof vmUpd13 !== 'function') return;
    const L = level, n18 = N18.on;
    VF.ghost = true; level = 18; N18.on = true;
    try { vmUpd13(dt); } finally { level = L; N18.on = n18; VF.ghost = false; }
  };
  function activo21() {
    try {
      if (L9 && L9.cine || P.mg || P.pzfOn || P.veh || (VM13 && VM13.seq) || VF.fallo.todo) return false;
      const B = global.BSM;
      if (B && B.on) {                    // Black Sky / Auferstehung: sólo con los pies en tierra y vivo (no en el zepelín, la caída, el resurgimiento ni como espectador)
        const Z = global.BSZEP;
        return !!Z && (Z.ps === 'ground' || Z.ps === 'land') && P.hp > 0 && B.phase !== 'dead' && B.phase !== 'over' && B.phase !== 'resp';
      }
      return true;
    } catch (e) { return false; }
  }
  VF.npc = aplicarNPC;
  VF.lod = pasoLOD;

  /* ------------------------------------------------------------------ precarga (pantalla de carga) */
  VF.precargar = async function (cb) {
    const ks = Object.keys(DEF); let i = 0;
    for (const k of ks) {
      await cargarGLB(k); i++;
      if (cb) try { cb(i, ks.length * 2, DEF[k].n); } catch (e) { }
    }
    // arma de vista y soldados listos, y subida a la GPU
    for (const k of ks) {
      if (VF.gltf[k]) { try { crearFP(k); baseNPC(k); } catch (e) { VF.err = String(e.message || e); } }
      i++; if (cb) try { cb(i, ks.length * 2, DEF[k].n); } catch (e) { }
      await new Promise(r => setTimeout(r, 0));
    }
    try { vaciar(); } catch (e) { }
    try {
      const VM = VM13;
      if (rend && VM && VM.scene && Object.keys(VF.fp).length) {
        for (const k in VF.fp) VF.fp[k].root.visible = true;
        rend.compile(VM.scene, VM.cam);
        const ac = rend.autoClear; rend.autoClear = false; rend.render(VM.scene, VM.cam); rend.autoClear = ac;
        for (const k in VF.fp) VF.fp[k].root.visible = false;
      }
    } catch (e) { }
    return { cargados: Object.keys(VF.gltf), fallos: VF.fallo };
  };
  VF.listo = () => Object.keys(DEF).every(k => VF.gltf[k] || VF.fallo[k]);

  /* se engancha cuando el motor ya definió todo (este script va al final) */
  enganchar();
})(typeof window !== 'undefined' ? window : globalThis);
