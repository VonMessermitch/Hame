/* ============================================================================================
   ARMAS_NUCLEO · motor común de las armas de primera persona (Sturm V22K, V98, V-MG 19).
   El mismo diseño que arma_c10_22.js, pero con la parte común (resortes de retroceso, apuntar, balanceo, brazos, efectos,
   eventos, clips por curvas) separada de la parte de cada arma (nodos móviles, coreografía de manos, clips).

   Solo THREE r128 + THREE.GLTFLoader r128 + MANOS_FP (manos_fp.js).

   Cada arma (arma_*.js) llama ARMAS_NUCLEO.definir(def) y recibe { cargar, CLIPS, ... } con la misma API que ARMA_C10_22:
     cargar(src?, {detalle}) -> Promise<vm>;  vm.root, vm.update(dt, estado), vm.play(nombre), vm.on(ev, fn), vm.disparar(), vm.setDetalle(n)
   estado de update:  { apuntar, velocidad, correr, giroYaw, giroPitch, enSuelo, disparando }   (disparando = gatillo apretado: fuego automático)

   Hooks de def (todos opcionales salvo nodos/anclas/clips):
     iniciar(vm)                       arma construida: crea piezas procedurales (bayoneta, bípode, cartuchos...)
     mecanica(vm, ch, dt, ov, st)      aplica los canales/estado a los nodos móviles. ch(k, porDefecto) lee un canal de la animación
     manos(vm, ch, ov, st)             coloca la mano izquierda (vm.manoI) y el dedo de la derecha
     interno(vm, ev)                   eventos internos «_algo» de los clips
     disparar(vm)                      reemplaza la lógica de disparar()
     alDespachar(vm, ev, dato)         efectos extra al emitir un evento (empujones de retroceso, etc.)
   ============================================================================================ */
(function (global) {
  'use strict';
  const T = global.THREE;
  if (!T) throw new Error('ARMAS_NUCLEO necesita THREE r128');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const EA = {
    l: x => x, s: x => x * x * (3 - 2 * x), o: x => 1 - Math.pow(1 - x, 3), i: x => x * x * x,
    b: x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }, h: x => (x < 1 ? 0 : 1),
  };
  function evalPista(p, t) {
    const n = p.length;
    if (t <= p[0][0]) return p[0][1];
    if (t >= p[n - 1][0]) return p[n - 1][1];
    let i = 1;
    while (i < n - 1 && t > p[i][0]) i++;
    const a = p[i - 1], b = p[i];
    const u = (EA[b[2] || 's'])((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
    if (typeof a[1] === 'number') return a[1] + (b[1] - a[1]) * u;
    if (typeof a[1] === 'string') return u < 1 ? a[1] : b[1];
    const r = new Array(a[1].length);
    for (let k = 0; k < r.length; k++) r[k] = a[1][k] + (b[1][k] - a[1][k]) * u;
    return r;
  }

  /* ------------------------------------------------------------------ entorno falso para los metales */
  let _env = null;
  function entorno() {
    if (_env) return _env;
    const mk = (fn) => { const c = document.createElement('canvas'); c.width = c.height = 64; fn(c.getContext('2d')); return c; };
    const lado = (soft) => mk(x => {
      const g = x.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, '#d9e2f0'); g.addColorStop(.45, '#8d99aa'); g.addColorStop(.5, '#4a4a48'); g.addColorStop(1, '#14120f');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      if (soft) { x.fillStyle = 'rgba(255,244,220,.95)'; x.fillRect(14, 8, 36, 16); }
    });
    const arriba = mk(x => { x.fillStyle = '#e8eef8'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff'; x.fillRect(16, 16, 32, 32); });
    const abajo = mk(x => { x.fillStyle = '#17130e'; x.fillRect(0, 0, 64, 64); });
    _env = new T.CubeTexture([lado(true), lado(false), arriba, abajo, lado(false), lado(true)]);
    _env.needsUpdate = true;
    return _env;
  }

  /* desgaste de aristas: el GLB trae el atributo por vértice _DESGASTE (0 plano, 1 arista viva); el metal pelado asoma ahí */
  function parchear(m) {
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float _desgaste;\nvarying float vDes;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDes = _desgaste;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDes;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n{ float ru = dot(diffuseColor.rgb, vec3(.33)); float w = smoothstep(.55, 1.0, vDes * 1.25 + (ru - .22) * .5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .55, .52) * (.7 + ru), w * .4); }')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .26, smoothstep(.55, 1.0, vDes * 1.25) * .6);');
    };
    m.customProgramCacheKey = () => 'desgaste1';
  }

  const _geo = {};
  function G(k, f) { return _geo[k] || (_geo[k] = f()); }
  const COL = { laton: 0xc8a040, plomo: 0xb87a4a };
  function matMetal(c, r, k) { return G('mm' + k, () => new T.MeshStandardMaterial({ color: c, metalness: .85, roughness: r || .32, envMap: entorno() })); }

  function texFogonazo() {
    if (texFogonazo._t) return texFogonazo._t;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,252,230,1)'); g.addColorStop(.25, 'rgba(255,200,90,.95)'); g.addColorStop(.6, 'rgba(230,90,20,.45)'); g.addColorStop(1, 'rgba(80,20,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,190,80,.8)';
    for (let k = 0; k < 6; k++) { x.save(); x.translate(64, 64); x.rotate(k * Math.PI / 3 + .3); x.beginPath(); x.moveTo(0, -4); x.lineTo(60, 0); x.lineTo(0, 4); x.fill(); x.restore(); }
    return (texFogonazo._t = new T.CanvasTexture(c));
  }
  function texHumo() {
    if (texHumo._t) return texHumo._t;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(200,200,200,.5)'); g.addColorStop(1, 'rgba(200,200,200,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (texHumo._t = new T.CanvasTexture(c));
  }

  function aBuffer(src) {
    if (src instanceof ArrayBuffer) return src;
    if (src && src.buffer instanceof ArrayBuffer) return src.buffer.slice(src.byteOffset, src.byteOffset + src.byteLength);
    let b64 = src;
    if (b64.indexOf('base64,') >= 0) b64 = b64.slice(b64.indexOf('base64,') + 7);
    const bin = atob(b64), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }

  /* ================================================================================================
     definir(def) -> API del arma
     ================================================================================================ */
  function definir(def) {
    const CLIPS = def.clips;
    const CAP = def.capacidad;

    class ArmaVM {
      constructor(gltfScene, op) {
        op = op || {};
        this.op = op; this.def = def;
        this.detalle = op.detalle === undefined ? 2 : op.detalle;
        this.root = new T.Group(); this.root.name = 'vm_' + def.id;
        this.kick = new T.Group(); this.root.add(this.kick);
        this.gun = new T.Group(); this.gun.name = 'arma'; this.kick.add(this.gun);
        this.modelo = gltfScene; this.gun.add(gltfScene);
        this.n = {};
        for (const k of def.nodos.concat(def.anclas)) {
          this.n[k] = gltfScene.getObjectByName(k) || null;
          if (!this.n[k]) console.warn('ARMA ' + def.id + ': falta el nodo', k);
        }
        for (const k of def.nodos) { const o = this.n[k]; if (o) { o.userData.p0 = o.position.clone(); o.userData.r0 = o.rotation.clone(); } }
        this.cuerpoNodo = this.n.cuerpo;
        this.esqueleto = this.n;
        this.humo = []; this.casquillos = []; this.escuchas = {}; this.ultimosEventos = []; this.flashT = 0;
        this._materiales();
        this._extras();
        this._manos();
        this.est = Object.assign({ municion: CAP, cerrojoAbierto: false, seguro: false, guardada: false, visible: true, modo: 'auto' }, def.estado || {});
        this.ch = {}; this.anim = null; this.t = 0;
        this.spr = { pos: [0, 0, 0, 0, 0, 0], rot: [0, 0, 0, 0, 0, 0] };
        this.bobFase = 0; this.aimK = 0; this.runK = 0; this.velS = 0; this.giro = [0, 0];
        this.ciclo = { t: 9, per: .1, activo: false, ultimo: false };   // ciclo de disparo (cerrojo)
        this.cerAuto = 0; this.cd = 0;
        this._calcApuntar();
        if (def.iniciar) def.iniciar(this);
        this.setDetalle(this.detalle);
        this.root.visible = true;
        this._aplicarBase(0);
      }

      _materiales() {
        this.mats = [];
        this.modelo.traverse(o => {
          if (!o.isMesh) return;
          const m = o.material;
          parchear(m);
          this.mats.push({ m, mapas: { normalMap: m.normalMap, aoMap: m.aoMap, metalnessMap: m.metalnessMap, roughnessMap: m.roughnessMap } });
          o.frustumCulled = false;
        });
      }
      setDetalle(n) {
        this.detalle = n;
        for (const { m, mapas } of this.mats) {
          m.normalMap = n >= 2 ? mapas.normalMap : null;
          m.aoMap = n >= 2 ? mapas.aoMap : null;
          m.metalnessMap = n >= 1 ? mapas.metalnessMap : null;
          m.roughnessMap = n >= 1 ? mapas.roughnessMap : null;
          m.envMapIntensity = n >= 1 ? 1.1 : 0;
          m.metalness = n >= 1 ? 1 : .35; m.roughness = n >= 1 ? 1 : .55;
          m.envMap = n >= 1 ? entorno() : null;
          m.needsUpdate = true;
        }
        if (this.bore) this.bore.visible = n >= 3;
        if (this.luzFogonazo) this.luzFogonazo.visible = n >= 1;
        if (this._detManos !== n && this.manoD) this._manos(true);
        if (def.alDetalle) def.alDetalle(this, n);
      }

      _extras() {
        const boca = this.n.boca;
        this.bore = new T.Mesh(new T.CircleGeometry(def.radioBoca || .0049, 20), new T.MeshBasicMaterial({ color: 0x050505 }));
        this.bore.rotation.y = Math.PI; this.bore.position.z = -.0006; boca.add(this.bore);
        const tex = texFogonazo(), fs = def.fogonazo || 1;
        this.fogonazo = new T.Sprite(new T.SpriteMaterial({ map: tex, color: 0xffd090, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
        this.fogonazo.scale.setScalar(.1 * fs); this.fogonazo.visible = false; this.fogonazo.position.z = -.02; boca.add(this.fogonazo);
        this.fogonazo2 = new T.Sprite(new T.SpriteMaterial({ map: tex, color: 0xff9a40, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
        this.fogonazo2.scale.set(.05, .05, 1); this.fogonazo2.visible = false; boca.add(this.fogonazo2);
        this.luzFogonazo = new T.PointLight(0xffb060, 0, 1.8, 2); this.luzFogonazo.position.set(0, .02, -.05); boca.add(this.luzFogonazo);
        const tH = texHumo();
        for (let i = 0; i < 8; i++) {
          const s = new T.Sprite(new T.SpriteMaterial({ map: tH, color: 0xb8b8b8, transparent: true, opacity: 0, depthWrite: false }));
          s.visible = false; this.root.add(s); this.humo.push({ s, t: 9, v: new T.Vector3() });
        }
        // casquillos (la vaina de cada arma: perfil [[radio, y], ...] en metros, base en y=0)
        const pv = def.vaina || [[0, 0], [.0052, 0], [.0052, .0006], [.0049, .0008], [.0049, .0132], [.0044, .0166], [.0042, .019], [0, .019]];
        const gc = new T.LatheGeometry(pv.map(p => new T.Vector2(p[0], p[1])), 10); gc.rotateX(-Math.PI / 2);
        this.geoVaina = gc;
        const mc = matMetal(COL.laton, .32, 'laton');
        for (let i = 0; i < 8; i++) {
          const m = new T.Mesh(gc, mc); m.visible = false; m.frustumCulled = false; this.root.add(m);
          this.casquillos.push({ m, v: new T.Vector3(), w: new T.Vector3(), t: 9, viva: false });
        }
      }

      _manos() {
        this._detManos = this.detalle;
        if (this.manoD) { this.manoD.root.parent.remove(this.manoD.root); this.root.remove(this.manoD.brazo); this.manoI.root.parent.remove(this.manoI.root); this.root.remove(this.manoI.brazo); }
        const M = global.MANOS_FP, o = { tono: def.guante || 'guante', manga: def.manga };
        this.manoD = M.mkMano(1, this.detalle, o); this.manoI = M.mkMano(-1, this.detalle, o);
        this.cuerpoNodo.add(this.manoD.root); this.cuerpoNodo.add(this.manoI.root);
        this.root.add(this.manoD.brazo); this.root.add(this.manoI.brazo);
        const hd = def.manoDer;
        this.manoD.root.position.set(...hd.pos); this.manoD.root.rotation.set(hd.rot[0], hd.rot[1], hd.rot[2], hd.orden || 'XYZ');
        this.manoD.root.scale.setScalar(hd.escala || 1);
        this.manoI.root.visible = false; this.manoI.brazo.visible = false;
        this.manoD.pose(M.POSES.agarre_der);
        this.codoD = new T.Vector3(...(def.codoD || [.40, -.8, .3])); this.codoI = new T.Vector3(...(def.codoI || [-.42, -.8, .2]));
      }

      _calcApuntar() {
        const R = new T.Vector3(), F = new T.Vector3();
        this.gun.updateMatrixWorld(true);
        // anclas en el espacio del grupo «arma»
        const inv = new T.Matrix4().copy(this.gun.matrixWorld).invert();
        this.n.mira_trasera.getWorldPosition(R); this.n.mira_delantera.getWorldPosition(F);
        R.applyMatrix4(inv); F.applyMatrix4(inv);
        this.sR = R; this.sF = F;
        this.aimPitch = -Math.atan2(F.y - R.y, -(F.z - R.z));              // las miras quedan horizontales (la delantera más alta -> baja el arma)
        const Rr = R.clone().applyEuler(new T.Euler(this.aimPitch, 0, 0));
        this.posApuntar = new T.Vector3(-Rr.x, -Rr.y, -(def.distOjo || .3) - Rr.z);
        this.posCadera = new T.Vector3(...def.cadera.slice(0, 3));
      }

      /* ========================================================================================== API */
      on(ev, fn) { (this.escuchas[ev] = this.escuchas[ev] || []).push(fn); return this; }
      off(ev, fn) { const l = this.escuchas[ev]; if (l) { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); } return this; }
      emit(ev, d) {
        this.ultimosEventos.push(ev);
        for (const f of (this.escuchas[ev] || [])) f(d, ev, this);
        for (const f of (this.escuchas['*'] || [])) f(d, ev, this);
        if (this.op.onEvento) this.op.onEvento(ev, d, this);
      }
      get animaciones() { return Object.keys(CLIPS).concat(['disparar']); }
      get ocupada() { return !!(this.anim && CLIPS[this.anim.nombre].bloquea); }
      get animando() { return this.anim ? this.anim.nombre : null; }
      get municion() { return this.est.municion; }
      get capacidad() { return CAP; }
      mostrar(v) { this.root.visible = !!v; }
      setMunicion(n) { this.est.municion = clamp(n | 0, 0, CAP); if (!this.anim) this.est.cerrojoAbierto = this.est.municion === 0 && !!def.cerrojoAbiertoVacio; }
      parar() { this.anim = null; }
      /* salta a un instante de la animación en curso sin disparar los eventos intermedios (p. ej. interrumpir la recarga) */
      saltar(t) {
        const a = this.anim; if (!a) return;
        const c = CLIPS[a.nombre]; a.t = Math.max(a.t, t);
        const i = (c.ev || []).findIndex(e => e[0] >= t); a.ev = i < 0 ? (c.ev || []).length : i;
      }

      /* dispara: gasta un cartucho y arranca el ciclo; sin munición, «clic». Devuelve true si salió el tiro. */
      disparar() {
        if (def.disparar) return def.disparar(this);
        return this._tiroSimple();
      }
      _tiroSimple() {
        if (this.ocupada && this.anim.nombre !== 'inspeccionar') return false;
        if (this.est.seguro) { this.emit('seguro_puesto'); return false; }
        if (this.est.municion <= 0 || this.est.cerrojoAbierto) { this.play('clic'); return false; }
        if (this.ciclo.t < this.ciclo.per * .95) return false;
        this._tiro();
        return true;
      }
      /* un disparo: evento, retroceso, vaina y ciclo del cerrojo */
      _tiro() {
        this.est.municion--;
        const ult = this.est.municion === 0;
        this.ciclo.t = 0; this.ciclo.ultimo = ult; this.ciclo.activo = true;
        this.ciclo.per = def.periodo ? def.periodo(this) : .1;
        this._despachar('disparo');
        if (def.vaina && def.expulsaAlDisparar !== false) this._expulsar(false);
        if (ult && def.cerrojoAbiertoVacio) { this.est.cerrojoAbierto = true; }
        this.emit('_tiro');
        if (ult) this.emit('ultimo_tiro');
      }

      play(nombre, op) {
        if (nombre === 'disparar') return this.disparar();
        if (nombre === 'sacar') { this.est.guardada = false; this.root.visible = true; }
        const c = CLIPS[nombre];
        if (!c) { console.warn('ARMA ' + def.id + ': animación desconocida', nombre); return false; }
        this._compilar(nombre);
        this.anim = { nombre, t: 0, ev: 0, op: op || {} };
        if (op && op.faltan !== undefined) this.anim.faltan = op.faltan;
        if (c.alIniciar) c.alIniciar(this, this.anim);
        return true;
      }
      _compilar(nombre) {
        const c = CLIPS[nombre];
        if (c.listo) return;
        const P = global.MANOS_FP.POSES;
        for (const k in c.c) { if (k === 'lpose' || k === 'dpose') for (const kf of c.c[k]) if (typeof kf[1] === 'string') kf[1] = P[kf[1]].slice(); }
        c.listo = true;
      }

      _interno(ev) {
        const e = this.est;
        switch (ev) {
          case '_vaina': this._expulsar(false); break;
          case '_vaina_viva': this._expulsar(true); break;
          case '_abrir': e.cerrojoAbierto = true; break;
          case '_cerrar': e.cerrojoAbierto = false; break;
          case '_guardada': e.guardada = true; this.root.visible = false; break;
          case '_seguro_on': e.seguro = true; break;
          case '_seguro_off': e.seguro = false; break;
          default: if (def.interno) def.interno(this, ev);
        }
      }

      _expulsar(viva) {
        const c = this.casquillos.find(q => !q.viva) || this.casquillos[0];
        const ex = this.n.expulsion;
        this.gun.updateMatrixWorld(true); this.root.updateMatrixWorld(true);
        const p = new T.Vector3(); ex.getWorldPosition(p); this.root.worldToLocal(p);
        c.m.position.copy(p); c.m.visible = true; c.viva = true; c.t = 0;
        const rnd = () => Math.random() - .5;
        const v = def.vainaVel || [.9, 1.3, .55];
        c.v.set(v[0] + rnd() * .3, v[1] + rnd() * .35, v[2] + rnd() * .25);
        c.w.set(14 + rnd() * 6, 5 + rnd() * 5, 20 + rnd() * 6);
        c.m.rotation.set(rnd(), rnd(), rnd());
      }

      seek(nombre, t, op) {   // para capturas: deja el arma en el instante t de una animación, sin eventos
        this.play(nombre, Object.assign({ libre: true }, op || {}));
        if (!this.anim) return;
        this.anim.t = t; this.anim.ev = 1e9;
        this._silencio = true;
        this.update(1e-4, this._est || {});
        this._silencio = false;
      }
      /* para capturas del ciclo de disparo: congela el arma en la fase f (0..1) del ciclo */
      seekDisparo(f, ultimo) {
        this.est.municion = ultimo ? 0 : Math.max(this.est.municion, 2);
        this.est.seguro = false; this.est.cerrojoAbierto = false;
        this.ciclo = { t: f * this.ciclo.per, per: (def.periodo ? def.periodo(this) : .1), activo: true, ultimo: !!ultimo };
        this.ciclo.t = f * this.ciclo.per;
        this._cicloEstatico = true;
        this.update(1e-4, this._est || {});
        this._cicloEstatico = false;
        if (f < .35) { this._destello(); this._efectos(0); }
      }

      update(dt, st) {
        st = st || {}; this._est = st;
        dt = clamp(dt, 0, .06);
        this.ultimosEventos = [];
        this.t += dt;
        const ov = {};
        if (this.anim) {
          const a = this.anim, c = CLIPS[a.nombre];
          a.t += dt * (a.vel || 1);   // a.vel: la integración con el motor acompasa la animación con la duración real (recarga, cadencia)
          for (const k in c.c) ov[k] = evalPista(c.c[k], Math.min(a.t, c.dur));
          for (let i = a.ev; i < (c.ev || []).length; i++) {
            if (c.ev[i][0] <= a.t) { const nm = c.ev[i][1]; if (nm[0] === '_') this._interno(nm); else this._despachar(nm, c.ev[i][2]); a.ev = i + 1; } else break;
          }
          if (a.t >= c.dur) {
            if (c.alTerminar) c.alTerminar(this, a);
            this.anim = null;
          }
        }
        // fuego automático / tiro a tiro / ráfaga y ciclo del cerrojo
        if (!this._cicloEstatico) {
          const dispo = !!st.disparando, borde = dispo && !this._prevDisp; this._prevDisp = dispo;
          const libre = !this.ocupada && !this.est.seguro && !this.anim;
          const m = this.est.modo, listo = this.ciclo.t >= this.ciclo.per;
          if (libre) {
            if ((m === 'auto' || m === 'lento' || m === 'rapido') && dispo && listo) this.disparar();
            else if (m === 'semi' && borde && listo) this.disparar();
            else if (m === 'rafaga' && borde && !(this.rafagaN > 0)) this.rafagaN = def.rafaga || 3;
            if (this.rafagaN > 0 && listo) { this.rafagaN--; if (!this.disparar()) this.rafagaN = 0; }
          }
          this.ciclo.t += dt;
          this.subida = Math.max(0, (this.subida || 0) - dt * (def.subidaBaja || 2.2) * (this.ciclo.t > this.ciclo.per * 1.5 ? 1 : .25));
        }
        this.cerAuto = def.curvaCiclo ? def.curvaCiclo(this, this.ciclo) : 0;
        this._aplicarBase(dt, st, ov);
        return this.ultimosEventos;
      }
      _despachar(nm, d) {
        if (this._silencio) return;
        if (nm === 'disparo') this._destello();
        this.emit(nm, d);
        if (nm === 'disparo') {
          const k = this._aimMul * (this.est.apoyada && this.est.bipode ? .35 : 1), K = def.retroceso || { z: .06, y: .012, rx: .5, rz: .15, ry: .08 };
          this.spr.pos[5] += K.z * 5 * k; this.spr.pos[4] += K.y * 4 * k; this.spr.rot[3] += K.rx * 4 * k;
          this.spr.rot[5] += (Math.random() - .5) * K.rz * 6 * k; this.spr.rot[4] += (Math.random() - .5) * K.ry * 6 * k;
          this.subida = Math.min(K.subidaMax || .12, (this.subida || 0) + (K.subida || .006) * k);
        }
        if (def.alDespachar) def.alDespachar(this, nm, d);
      }
      _destello() {
        this.flashT = .05;
        const fs = def.fogonazo || 1, s = (.09 + Math.random() * .05) * fs;
        this.fogonazo.scale.setScalar(s); this.fogonazo.material.rotation = Math.random() * 6.28;
        this.fogonazo2.scale.set(s * .5, s * .5, 1);
        this.fogonazo.visible = this.fogonazo2.visible = true; this.luzFogonazo.intensity = 2.2;
        const p = new T.Vector3(); this.n.boca.getWorldPosition(p); this.root.worldToLocal(p);
        for (let i = 0; i < 2; i++) {
          const h = this.humo.find(q => q.t > 1.6) || this.humo[0];
          h.s.position.copy(p); h.t = 0; h.s.visible = true; h.v.set((Math.random() - .5) * .06, .05 + Math.random() * .05, -.05 - Math.random() * .08);
          h.s.scale.setScalar(.02);
        }
      }

      /* ---------- composición de la pose cada cuadro ---------- */
      _aplicarBase(dt, st, ov) {
        st = st || {}; ov = ov || {};
        const ch = (k, d) => (ov[k] !== undefined ? ov[k] : d);
        const bloquea = this.anim && CLIPS[this.anim.nombre].bloquea && !CLIPS[this.anim.nombre].mantieneApuntar;
        const aimObj = (bloquea || st.correr) ? 0 : (st.apuntar === true ? 1 : +st.apuntar || 0);
        this.aimK += (aimObj - this.aimK) * Math.min(1, dt * (def.velApuntar || 10));
        this._aimMul = 1 - .5 * this.aimK;
        const vel = st.velocidad || 0, enSuelo = st.enSuelo !== false;
        this.velS += (Math.min(vel, 9) - this.velS) * Math.min(1, dt * 8);
        const corriendo = !!st.correr && this.velS > 2.5;
        this.runK += ((corriendo && !bloquea ? 1 : 0) - this.runK) * Math.min(1, dt * 7);
        const mv = clamp(this.velS / 4, 0, 1) * (enSuelo ? 1 : 0);
        const pes = def.pesada || 1;                 // arma pesada: balanceo más lento y amplio
        this.bobFase += dt * (corriendo ? 11 : 7.2) / pes * (mv > .02 ? 1 : 0);
        const respira = Math.sin(this.t * 1.5 / pes) * .0012 * pes, respira2 = Math.sin(this.t * .8 / pes + 1) * .0008;
        const bobA = (1 - .75 * this.aimK) * mv;
        const bx = Math.sin(this.bobFase) * .006 * bobA * (1 + this.runK) * pes, by = -Math.abs(Math.cos(this.bobFase)) * .007 * bobA * (1 + this.runK) * pes;
        const gy = clamp(st.giroYaw || 0, -6, 6), gp = clamp(st.giroPitch || 0, -6, 6);
        this.giro[0] += (gy - this.giro[0]) * Math.min(1, dt * 9 / pes); this.giro[1] += (gp - this.giro[1]) * Math.min(1, dt * 9 / pes);
        const rs = (sp, k, c) => { for (let i = 0; i < 3; i++) { sp[3 + i] += (-k * sp[i] - c * sp[3 + i]) * dt; sp[i] += sp[3 + i] * dt; } };
        if (dt > 0) { rs(this.spr.pos, 210 / pes, 15); rs(this.spr.rot, 150 / pes, 11); }
        const ak = this.aimK, rk = this.runK;
        const cad = def.cadera, P0 = this.posCadera, P1 = this.posApuntar;
        let px = lerp(P0.x, P1.x, ak), py = lerp(P0.y, P1.y, ak), pz = lerp(P0.z, P1.z, ak);
        let rx = lerp(cad[3] || 0, this.aimPitch, ak), ry = lerp(cad[4] || 0, 0, ak), rz = lerp(cad[5] || 0, 0, ak);
        const co = def.correr || [-.04, -.09, .03, -.45, .5, .2];
        px += rk * co[0]; py += rk * co[1]; pz += rk * co[2]; rx += rk * co[3]; ry += rk * co[4]; rz += rk * co[5];
        px += bx + ch('px', 0); py += by + respira + ch('py', 0); pz += ch('pz', 0) + respira2;
        rx += (this.subida || 0) + respira * 1.5 + ch('rx', 0) + this.giro[1] * .012 * (1 - ak * .6) + Math.abs(bx) * 1.5; ry += ch('ry', 0) - this.giro[0] * .016 * (1 - ak * .6) + bx * 2.5; rz += ch('rz', 0) + this.giro[0] * .01 + bx * 3;
        this.root.position.set(px, py, pz);
        this.root.rotation.set(rx, ry, rz);
        const sp = this.spr.pos, sr = this.spr.rot;
        this.kick.position.set(sp[0], sp[1], sp[2]);
        this.kick.rotation.set(sr[0], sr[1], sr[2]);
        this._sp = sp; this._sr = sr; this._bx = bx;
        // --- mecanismos y manos (cada arma)
        this._dt = dt;
        def.mecanica(this, ch, dt, ov, st);
        // mano derecha: índice en el gatillo
        if (def.manos) def.manos(this, ch, ov, st);
        this._brazos();
        this._efectos(dt);
      }

      _brazos() {
        this.root.updateMatrixWorld(true);
        // la manga nace en la muñeca (algo dentro del puño del guante, así no hay hueco) y sigue hasta pasar el codo, que queda fuera de cuadro
        const aim = (mano, codoCam, vis) => {
          if (!vis) return;
          const w = new T.Vector3(0, 0, .112); mano.root.localToWorld(w);
          // si la muñeca queda a menos de 26 cm del ojo (al apuntar), la manga ocuparía media pantalla: solo se ve el guante
          const lejos = -w.z > .26 || def.recortaBrazo === false;
          mano.brazo.visible = lejos; for (const q of mano.punos) q.visible = lejos;
          if (!lejos) return;
          const wl = this.root.worldToLocal(w.clone()), el = this.root.worldToLocal(codoCam.clone());
          const d = el.clone().sub(wl); const len = Math.max(.35, d.length());
          mano.brazo.position.copy(wl);
          mano.brazo.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d.normalize());
          const gr = def.gruesoBrazo || 1;
          mano.brazo.scale.set(gr, gr, len * 1.25);
        };
        aim(this.manoD, this.codoD, true);
        aim(this.manoI, this.codoI, this.manoI.root.visible);
      }

      _efectos(dt) {
        if (this.flashT > 0) {
          this.flashT -= dt;
          if (this.flashT <= 0) { this.fogonazo.visible = this.fogonazo2.visible = false; this.luzFogonazo.intensity = 0; }
          else this.luzFogonazo.intensity = 2.2 * (this.flashT / .05);
        }
        for (const h of this.humo) {
          if (h.t > 1.6) { h.s.visible = false; continue; }
          h.t += dt; h.s.position.addScaledVector(h.v, dt); h.v.multiplyScalar(1 - 1.5 * dt);
          h.s.scale.setScalar(.02 + h.t * .09); h.s.material.opacity = Math.max(0, .5 * (1 - h.t / 1.6)) * (h.t < .08 ? h.t / .08 : 1);
        }
        for (const c of this.casquillos) {
          if (!c.viva) continue;
          c.t += dt; c.v.y -= 9.8 * dt;
          c.m.position.addScaledVector(c.v, dt);
          c.m.rotation.x += c.w.x * dt; c.m.rotation.y += c.w.y * dt; c.m.rotation.z += c.w.z * dt;
          if (c.t > .9) { c.viva = false; c.m.visible = false; }
        }
      }

      estadisticas() {
        let tri = 0, v = 0, mallas = 0;
        this.root.traverse(o => {
          if (o.isMesh && o.visible) { let ok = true, p = o; while (p) { if (!p.visible) { ok = false; break; } p = p.parent; } if (!ok) return; mallas++; const g = o.geometry; tri += g.index ? g.index.count / 3 : g.attributes.position.count / 3; v += g.attributes.position.count; }
        });
        return { triangulos: Math.round(tri), vertices: v, mallas, detalle: this.detalle, municion: this.est.municion, cerrojoAbierto: this.est.cerrojoAbierto, animacion: this.animando, modo: this.est.modo, seguro: this.est.seguro };
      }
      dispose() { this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.root.parent && this.root.parent.remove(this.root); }
    }

    function cargar(src, op) {
      op = op || {};
      if (src === undefined) src = global[def.b64Var];
      if (!src) return Promise.reject(new Error('ARMA ' + def.id + '.cargar: falta el GLB (URL, base64 o ArrayBuffer)'));
      const loader = new T.GLTFLoader();
      return new Promise((ok, no) => {
        const fin = (gltf) => { try { ok(new ArmaVM(gltf.scene, op)); } catch (e) { no(e); } };
        if (typeof src === 'string' && !/^data:/.test(src) && (/[./]/.test(src.slice(0, 200)) && src.length < 400)) loader.load(src, fin, undefined, no);
        else loader.parse(aBuffer(src), '', fin, no);
      });
    }
    return { cargar, CLIPS, CAPACIDAD: CAP, ARMA: def.nombre, CALIBRE: def.calibre, Clase: ArmaVM, entorno, POSES: global.MANOS_FP.POSES };
  }

  /* Euler 'YXZ' (los que usan los clips de la mano izquierda) de una orientación dada por los ejes locales x, y, z de la mano en el espacio del arma */
  function euler(x, y, z) {
    const m = new T.Matrix4().makeBasis(new T.Vector3(...x), new T.Vector3(...y), new T.Vector3(...z));
    const e = new T.Euler().setFromRotationMatrix(m, 'YXZ');
    return [e.x, e.y, e.z];
  }
  global.ARMAS_NUCLEO = { definir, euler, entorno, evalPista, EA, clamp, lerp, G, matMetal, COL };
})(typeof window !== 'undefined' ? window : globalThis);
