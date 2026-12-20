/* ============================================================================
   VISOR · visor de personajes y animaciones (herramienta de revisión, pensado para el celular)
   Se abre con campana.html?visor=1 (botón «Visor de personajes» en Operaciones del menú principal).
   No toca la partida: arma su propia escena y su propio renderer encima de la página.

   Qué hace
   - Modelo: soldado procedural (SOLDPROC) por facción y oficial, soldado FPSC por nombre, o el mkSoldier viejo.
   - Arma: fusil, carabina, subfusil, ametralladora ligera, ametralladora o ninguna (las mismas funciones del juego:
     mkGun / wp8, así el tamaño es el que se ve en las misiones).
   - Animación: cualquier estado de ANIMSOLD; reproducir, pausa, velocidad, cuadro a cuadro y línea de tiempo.
     Con «Avanzar» el soldado camina de verdad por el piso (se ve si los pies patinan); al cambiar de estado
     mientras corre, ANIMSOLD mezcla como en el juego.
   - Cámara: un dedo gira, dos dedos acercan y suben/bajan, doble toque centra. Vistas fijas: frente, lado, 3/4,
     atrás, arriba.
   - Ayudas: esqueleto, alambre, luz de día / tarde / noche, medidor (cuadros por segundo, triángulos, ms de la
     animación).
   - Notas: «Marcar» guarda qué se ve mal (modelo, arma, animación, segundo, vista y tu texto) en este aparato;
     «Copiar notas» las deja en el portapapeles para mandarlas por el chat. «Captura» baja una imagen.
   ============================================================================ */
(function (g) {
  'use strict';
  if (!/[?&]visor=1\b/.test(g.location ? g.location.search : '')) return;
  var T = g.THREE; if (!T || g.VISOR) return;
  var V = g.VISOR = { on: true };

  /* ---------------- espera a que el motor y los recursos estén ---------------- */
  var t0 = Date.now();
  function esperar() {
    var base = typeof g.mkSoldier === 'function' && g.SOLDPROC && g.ANIMSOLD && document.body;
    var rec = (!g.CASCOS_GW || g.CASCOS_GW.listo || g.CASCOS_GW.fallo) && (!g.ARMAS3P || g.ARMAS3P.listo || g.ARMAS3P.fallo) && (!g.FPSC || g.FPSC.listo || g.FPSC.fallo);
    if (base && (rec || Date.now() - t0 > 12000)) return iniciar();
    if (Date.now() - t0 > 30000) { aviso('El visor no encontró el soldado procedural o las animaciones en esta página.'); return; }
    setTimeout(esperar, 150);
  }
  function aviso(txt) { var d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:2147483200;background:#14110b;color:#e9dcb5;font:16px Georgia,serif;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center'; d.textContent = txt; document.body.appendChild(d); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', esperar); else esperar();

  /* ---------------- estado de la escena ---------------- */
  var R, S, C, sold = null, arma = null, esq = null, piso, sol, hemi, reloj = { t: 0, ult: 0 }, fps = { n: 0, t: 0, v: 0 };
  var cfg = { modelo: 'proc', fac: 'volskaya', oficial: false, fpsc: 'Soldier14', arma: 'fusil', estado: 'idle', vel: 1, juega: true, avanzar: false, rapidez: 1.4, luz: 'dia', alambre: false, huesos: false, semilla: 1, receta: '', cara: '' };
  try { var gu = JSON.parse(localStorage.getItem('visorCfg') || 'null'); if (gu) for (var k in gu) if (k in cfg) cfg[k] = gu[k]; } catch (e) { }
  function guardarCfg() { try { localStorage.setItem('visorCfg', JSON.stringify(cfg)); } catch (e) { } }
  var cam = { yaw: .7, pitch: .12, dist: 5.2, ty: 1.05, x: 0, z: 0 };
  var ARMAS = {
    fusil: ['Fusil', function () { return g.mkGun('rifle'); }],
    carabina: ['Carabina', function () { return g.mkGun('carb'); }],
    subfusil: ['Subfusil', function () { return typeof g.wp8 === 'function' ? g.wp8('stv') : g.mkGun('rifle'); }],
    ligera: ['Ametralladora ligera', function () { return typeof g.wp8 === 'function' ? g.wp8('bar') : g.mkGun('mg'); }],
    ametralladora: ['Ametralladora', function () { return g.mkGun('mg'); }],
    ninguna: ['Sin arma', null]
  };
  var FACS = [['volskaya', 'Volskaya'], ['veyrn', 'Veyrn'], ['eisenmark', 'Eisenmark'], ['zhenghua', 'Zheng-Hua'], ['argentum', 'Argentum']];
  var MARCHA = { caminar: 1.4, caminar_cadera: 1.4, trotar: 3.4, avance_agachado: .9, arrastre: .35 };

  function iniciar() {
    if (V.R) return;
    estilos();
    R = V.R = new T.WebGLRenderer({ antialias: true });
    R.setPixelRatio(Math.min(2, g.devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    R.domElement.id = 'vsCanvas'; document.body.appendChild(R.domElement);
    S = new T.Scene(); C = new T.PerspectiveCamera(36, 1, .05, 200);
    hemi = new T.HemisphereLight(0xdfe8f0, 0x4a4438, .75); S.add(hemi);
    sol = new T.DirectionalLight(0xfff0d8, 1); sol.position.set(-4, 7, 5); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
    var sc = sol.shadow.camera; sc.left = -3; sc.right = 3; sc.top = 3; sc.bottom = -3; sc.near = .5; sc.far = 20; S.add(sol); S.add(sol.target);
    piso = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshLambertMaterial({ color: 0x8c8470 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; S.add(piso);
    var gr = new T.GridHelper(60, 60, 0x5a5444, 0x6e6856); gr.position.y = .002; S.add(gr);
    interfaz(); controles(); luz(cfg.luz); armar();
    g.addEventListener('resize', tam); tam();
    /* la página de abajo sigue cargada: se esconde para que no gaste */
    try { if (g.rend && g.rend.domElement) g.rend.domElement.style.visibility = 'hidden'; } catch (e) { }
    reloj.ult = performance.now(); requestAnimationFrame(cuadro);
  }

  /* ---------------- modelo y arma ---------------- */
  function armar() {
    if (sold) { S.remove(sold); sold = null; } if (esq) { S.remove(esq); esq = null; }
    var s = g.mkSoldier({ hat: cfg.modelo === 'viejo' ? undefined : 'none' }), u = s.userData;
    S.add(s); s.position.set(cam.x, 0, cam.z);
    try {
      if (cfg.modelo === 'proc') g.SOLDPROC.vestir(s, { fac: cfg.fac, receta: cfg.oficial ? 'oficial' : (cfg.receta || undefined), face: cfg.cara === '' ? undefined : +cfg.cara, seed: cfg.semilla });
      else if (cfg.modelo === 'fpsc' && g.FPSC && g.FPSC.listo) g.FPSC.vestir(s, cfg.fpsc, {});
    } catch (e) { nota('No se pudo vestir: ' + e.message); }
    arma = null;
    var A = ARMAS[cfg.arma];
    if (A && A[1] && u.mR) { try { arma = A[1](); if (arma) u.mR.add(arma); } catch (e) { arma = null; } }
    s.traverse(function (c) { if (c.isMesh) c.castShadow = true; });
    sold = s; V.sold = s;
    try { g.ANIMSOLD.preparar(s, { semilla: cfg.semilla }); } catch (e) { }
    reloj.t = 0; ponerAlambre(); ponerHuesos(); estadosUI(); medir();
  }
  function ponerAlambre() { if (!sold) return; sold.traverse(function (c) { if (c.isSkinnedMesh && c.material) { var m = c.material; (Array.isArray(m) ? m : [m]).forEach(function (q) { q.wireframe = !!cfg.alambre; }); } }); }
  function ponerHuesos() { if (esq) { S.remove(esq); esq = null; } if (!cfg.huesos || !sold) return; var sk = null; sold.traverse(function (c) { if (!sk && c.isSkinnedMesh) sk = c; }); esq = new T.SkeletonHelper(sk || sold); esq.material.depthTest = false; esq.material.linewidth = 2; S.add(esq); }
  function durEstado() { try { var d = g.ANIMSOLD.duracion(cfg.estado, tipoArma()); return d > 0 ? d : 0; } catch (e) { return 0; } }
  function tipoArma() { var st = sold && sold.userData.animsold; return st ? st.tipo : 'fusil'; }

  /* ---------------- bucle ---------------- */
  function cuadro(ahora) {
    if (!V.on) return;
    requestAnimationFrame(cuadro);
    var dt = Math.min(.05, (ahora - reloj.ult) / 1000); reloj.ult = ahora;
    fps.n++; fps.t += dt; if (fps.t >= .5) { fps.v = fps.n / fps.t; fps.n = 0; fps.t = 0; medir(); }
    if (sold) {
      var d = durEstado(), vel = MARCHA[cfg.estado] != null ? cfg.rapidez * (MARCHA[cfg.estado] / 1.4) : 0;
      if (cfg.juega) {
        var paso = dt * cfg.vel;
        reloj.t += paso;
        g.ANIMSOLD.actualizar(sold, cfg.estado, paso, { vel: cfg.avanzar ? vel : (vel || undefined) });
        if (cfg.avanzar && vel) {
          sold.position.z += vel * paso; if (sold.position.z > 12) { sold.position.z = -12; }
          cam.z = sold.position.z;
        }
        var lin = $('vsT'); if (lin) lin.value = d ? Math.min(1, reloj.t / d) : (reloj.t % 2) / 2;
      }
      sold.position.x = cam.x;
    }
    var cz = cam.z, cy = cam.ty;
    C.position.set(cam.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist, cy + Math.sin(cam.pitch) * cam.dist, cz + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist);
    C.lookAt(cam.x, cy, cz);
    sol.position.set(cam.x - 4, 7, cz + 5); sol.target.position.set(cam.x, 0, cz);
    R.render(S, C);
  }
  function ponerT(f) {
    if (!sold) return; var d = durEstado() || 2;
    reloj.t = f * d; g.ANIMSOLD.poner(sold, cfg.estado, reloj.t, {});
    $('vsTt').textContent = reloj.t.toFixed(2) + ' s';
  }
  function medir() {
    var el = $('vsInfo'); if (!el || !R) return;
    var st = sold && sold.userData.animsold, nb = 0; if (sold) sold.traverse(function (c) { if (c.isSkinnedMesh && c.skeleton) nb = c.skeleton.bones.length; });
    el.textContent = Math.round(fps.v) + ' cps · ' + R.info.render.triangles + ' tri · ' + nb + ' huesos · anim ' + ((g.ANIMSOLD.stats && g.ANIMSOLD.stats.ms) || 0).toFixed(2) + ' ms' + (st ? ' · ' + st.tipo : '') + (sold && sold.userData.spOpc ? ' · ' + sold.userData.spReceta + ' · cara ' + ((g.SOLDPROC.CARAS || [])[sold.userData.spOpc.face] || '-') : '') + ' · t ' + reloj.t.toFixed(2) + ' s';
    var tt = $('vsTt'); if (tt) tt.textContent = reloj.t.toFixed(2) + ' s';
  }
  function tam() {
    var w = g.innerWidth, h = g.innerHeight, ui = $('vsUI'); R.setSize(w, h);
    var lat = w > h * 1.15; if (ui) ui.classList.toggle('lat', lat);
    var px = 0, py = 0;
    if (ui && !ui.classList.contains('min')) { if (lat) px = Math.min(ui.offsetWidth, w * .5); else py = Math.min(ui.offsetHeight, h * .6); }
    else if (ui) py = Math.min(ui.offsetHeight, h * .3);
    var vf = 2 * Math.atan(Math.tan(.25) * (h + py) / w) * 180 / Math.PI; C.fov = Math.min(80, Math.max(36, vf));
    C.aspect = (w + px) / (h + py); C.setViewOffset(w + px, h + py, px, py, w, h); C.updateProjectionMatrix();
  }
  function luz(k) {
    cfg.luz = k;
    var L = { dia: [0xbfc6cc, 0xfff0d8, 1, .75], tarde: [0x6a5a4a, 0xffb070, .9, .5], noche: [0x141a24, 0x8aa0d0, .45, .3] }[k] || [0xbfc6cc, 0xfff0d8, 1, .75];
    S.background = new T.Color(L[0]); sol.color.setHex(L[1]); sol.intensity = L[2]; hemi.intensity = L[3]; S.fog = new T.Fog(L[0], 18, 50);
  }
  function vista(k) {
    var Y = { frente: 0, lado: Math.PI / 2, tres: .7, atras: Math.PI, arriba: .5 }[k];
    cam.yaw = Y; cam.pitch = k === 'arriba' ? 1.2 : .12; cam.dist = k === 'arriba' ? 6 : 5.2; cam.ty = cfg.estado.indexOf('tumbado') >= 0 || cfg.estado === 'arrastre' || cfg.estado === 'bipode' ? .4 : 1.05;
  }

  /* ---------------- interfaz ---------------- */
  function $(id) { return document.getElementById(id); }
  function estilos() {
    var css = '#vsCanvas{position:fixed;inset:0;z-index:2147483100;touch-action:none;display:block}' +
      '#vsUI{position:fixed;left:0;right:0;bottom:0;z-index:2147483101;background:rgba(20,17,11,.9);color:#e9dcb5;font:13px/1.3 Georgia,serif;padding:8px 10px calc(8px + env(safe-area-inset-bottom));border-top:2px solid #8a7440;max-height:58vh;overflow:auto}' +
      '#vsUI.lat{left:auto;top:0;width:min(330px,42vw);max-height:none;border-top:0;border-left:2px solid #8a7440;padding:calc(48px + env(safe-area-inset-top)) 8px 8px}' +
      '#vsUI.lat select,#vsUI.lat button{padding:5px 7px;min-height:32px;font-size:12px}#vsUI.lat.min{top:auto;bottom:0;left:0;width:auto;border-left:0;border-top:2px solid #8a7440;padding:6px 10px}#vsUI.lat.min .f{display:inline-flex;margin:2px 6px 2px 0}#vsUI.lat.min input[type=range]{min-width:260px}' +
      '#vsUI.min .vsMas{display:none}#vsUI .f{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0}' +
      '#vsUI select,#vsUI button,#vsUI input[type=number]{font:13px Georgia,serif;background:#3a2e1a;color:#f3e6c0;border:1px solid #8a7440;border-radius:4px;padding:7px 9px;min-height:36px}' +
      '#vsUI button.on{background:#8a7440;color:#14110b}#vsUI label{font-size:12px;color:#b39a58;letter-spacing:.06em}' +
      '#vsUI input[type=range]{flex:1;min-width:140px;accent-color:#c9a24a;height:28px}' +
      '#vsTop{position:fixed;left:8px;right:8px;top:calc(6px + env(safe-area-inset-top));z-index:2147483102;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none}' +
      '#vsTop>*{pointer-events:auto}#vsInfo{background:rgba(20,17,11,.75);color:#cfc095;font:11px monospace;padding:5px 7px;border-radius:4px;max-width:70vw}' +
      '#vsTop button{font:13px Georgia,serif;background:#3a2e1a;color:#f3e6c0;border:1px solid #8a7440;border-radius:4px;padding:7px 10px}' +
      '#vsNotas{white-space:pre-wrap;font:11px monospace;color:#cfc095;max-height:20vh;overflow:auto;background:rgba(0,0,0,.25);padding:4px 6px;border-radius:4px}';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  }
  function op(L, v) { return L.map(function (x) { return '<option value="' + x[0] + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + x[1] + '</option>'; }).join(''); }
  function interfaz() {
    var top = document.createElement('div'); top.id = 'vsTop';
    top.innerHTML = '<div id="vsInfo">…</div><div><button id="vsMin" type="button">Panel</button> <button id="vsSalir" type="button">Salir</button></div>';
    document.body.appendChild(top);
    var ui = document.createElement('div'); ui.id = 'vsUI';
    var fp = []; if (g.FPSC && g.FPSC.familias) for (var f in g.FPSC.familias) g.FPSC.familias[f].forEach(function (n) { fp.push([n, f + ' · ' + n]); });
    ui.innerHTML =
      '<div class="f"><button id="vsPlay" type="button">⏸</button><button id="vsAnt" type="button">◀︎ cuadro</button><button id="vsSig" type="button">cuadro ▶︎</button>' +
      '<select id="vsEst"></select><select id="vsVel">' + op([[.1, '×0,1'], [.25, '×0,25'], [.5, '×0,5'], [1, '×1'], [2, '×2']], cfg.vel) + '</select></div>' +
      '<div class="f"><input id="vsT" type="range" min="0" max="1" step="0.001" value="0"><span id="vsTt">0.00 s</span></div>' +
      '<div class="vsMas">' +
      '<div class="f"><label>MODELO</label><select id="vsMod">' + op([['proc', 'Procedural'], ['fpsc', 'FPSC'], ['viejo', 'Motor viejo']], cfg.modelo) + '</select>' +
      '<select id="vsFac">' + op(FACS, cfg.fac) + '</select><button id="vsOf" type="button">Oficial</button>' +
      (fp.length ? '<select id="vsFp">' + op(fp, cfg.fpsc) + '</select>' : '') +
      (g.SOLDPROC.RECETAS ? '<label>RECETA</label><select id="vsRec">' + op([['', 'Por semilla (tropa)']].concat(Object.keys(g.SOLDPROC.RECETAS).map(function (k) { var r = g.SOLDPROC.RECETAS[k]; return [k, r.nombre + (r.visor ? ' (sólo visor)' : '')]; })), cfg.receta) + '</select>' : '') +
      (g.SOLDPROC.CARAS ? '<label>CARA</label><select id="vsCara">' + op([['', 'Por semilla']].concat(g.SOLDPROC.CARAS.map(function (n, i) { return [String(i), n]; })), cfg.cara) + '</select>' : '') + '<label>SEMILLA</label><input id="vsSem" type="number" min="1" max="999" value="' + cfg.semilla + '" style="width:64px"></div>' +
      '<div class="f"><label>ARMA</label><select id="vsArma">' + op(Object.keys(ARMAS).map(function (k) { return [k, ARMAS[k][0]]; }), cfg.arma) + '</select>' +
      '<button id="vsAv" type="button">Avanzar</button><label>RAPIDEZ</label><input id="vsRap" type="range" min="0.3" max="5" step="0.1" value="' + cfg.rapidez + '" style="min-width:90px;flex:0 1 120px"></div>' +
      '<div class="f"><label>VISTA</label><button data-v="frente" type="button">Frente</button><button data-v="lado" type="button">Lado</button><button data-v="tres" type="button">3/4</button><button data-v="atras" type="button">Atrás</button><button data-v="arriba" type="button">Arriba</button></div>' +
      '<div class="f"><button id="vsHue" type="button">Esqueleto</button><button id="vsAl" type="button">Alambre</button><select id="vsLuz">' + op([['dia', 'Día'], ['tarde', 'Tarde'], ['noche', 'Noche']], cfg.luz) + '</select>' +
      '<button id="vsCap" type="button">Captura</button><button id="vsMarca" type="button">Marcar</button><button id="vsCopia" type="button">Copiar notas</button><button id="vsBorra" type="button">Borrar notas</button></div>' +
      '<div id="vsNotas"></div></div>';
    document.body.appendChild(ui);
    $('vsMin').onclick = function () { ui.classList.toggle('min'); tam(); };
    $('vsSalir').onclick = function () { V.on = false; location.href = 'index.html'; };
    $('vsPlay').onclick = function () { cfg.juega = !cfg.juega; botones(); };
    $('vsAnt').onclick = function () { cfg.juega = false; botones(); var d = durEstado() || 2; ponerT(Math.max(0, reloj.t - 1 / 30) / d); };
    $('vsSig').onclick = function () { cfg.juega = false; botones(); var d = durEstado() || 2; ponerT(Math.min(d, reloj.t + 1 / 30) / d); };
    $('vsT').oninput = function () { cfg.juega = false; botones(); ponerT(+this.value); };
    $('vsEst').onchange = function () { cfg.estado = this.value; reloj.t = 0; guardarCfg(); if (!cfg.juega) ponerT(0); if (cam.ty !== 1.05 || /tumbado|arrastre|bipode/.test(cfg.estado)) cam.ty = /tumbado|arrastre|bipode/.test(cfg.estado) ? .4 : 1.05; };
    $('vsVel').onchange = function () { cfg.vel = +this.value; guardarCfg(); };
    $('vsMod').onchange = function () { cfg.modelo = this.value; guardarCfg(); armar(); };
    $('vsFac').onchange = function () { cfg.fac = this.value; guardarCfg(); armar(); };
    if ($('vsFp')) $('vsFp').onchange = function () { cfg.fpsc = this.value; cfg.modelo = 'fpsc'; $('vsMod').value = 'fpsc'; guardarCfg(); armar(); };
    if ($('vsRec')) $('vsRec').onchange = function () { cfg.receta = this.value; cfg.modelo = 'proc'; $('vsMod').value = 'proc'; if (cfg.oficial && this.value) { cfg.oficial = false; botones(); } guardarCfg(); armar(); };
    if ($('vsCara')) $('vsCara').onchange = function () { cfg.cara = this.value; cfg.modelo = 'proc'; $('vsMod').value = 'proc'; guardarCfg(); armar(); };
    $('vsSem').onchange = function () { cfg.semilla = Math.max(1, +this.value | 0); guardarCfg(); armar(); };
    $('vsOf').onclick = function () { cfg.oficial = !cfg.oficial; guardarCfg(); botones(); armar(); };
    $('vsArma').onchange = function () { cfg.arma = this.value; guardarCfg(); armar(); };
    $('vsAv').onclick = function () { cfg.avanzar = !cfg.avanzar; if (!cfg.avanzar) { cam.z = 0; if (sold) sold.position.z = 0; } guardarCfg(); botones(); };
    $('vsRap').oninput = function () { cfg.rapidez = +this.value; guardarCfg(); };
    Array.prototype.forEach.call(ui.querySelectorAll('[data-v]'), function (b) { b.onclick = function () { vista(b.dataset.v); }; });
    $('vsHue').onclick = function () { cfg.huesos = !cfg.huesos; guardarCfg(); botones(); ponerHuesos(); };
    $('vsAl').onclick = function () { cfg.alambre = !cfg.alambre; guardarCfg(); botones(); ponerAlambre(); };
    $('vsLuz').onchange = function () { luz(this.value); guardarCfg(); };
    $('vsCap').onclick = captura;
    $('vsMarca').onclick = marcar;
    $('vsCopia').onclick = copiar;
    $('vsBorra').onclick = function () { if (confirm('¿Borrar todas las notas?')) { guardarNotas([]); listarNotas(); } };
    botones(); listarNotas();
  }
  function estadosUI() {
    var sel = $('vsEst'); if (!sel) return;
    var L = (g.ANIMSOLD.ESTADOS || ['idle']).map(function (e) { return [e, e.replace(/_/g, ' ')]; });
    if (!L.some(function (x) { return x[0] === cfg.estado; })) cfg.estado = 'idle';
    sel.innerHTML = op(L, cfg.estado);
  }
  function botones() {
    $('vsPlay').textContent = cfg.juega ? '⏸' : '▶︎';
    $('vsOf').classList.toggle('on', !!cfg.oficial); $('vsAv').classList.toggle('on', !!cfg.avanzar);
    $('vsHue').classList.toggle('on', !!cfg.huesos); $('vsAl').classList.toggle('on', !!cfg.alambre);
  }

  /* ---------------- notas y capturas ---------------- */
  function notas() { try { return JSON.parse(localStorage.getItem('visorNotas') || '[]'); } catch (e) { return []; } }
  function guardarNotas(L) { try { localStorage.setItem('visorNotas', JSON.stringify(L)); } catch (e) { } }
  function vistaActual() { var y = ((cam.yaw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); return y < .4 || y > 5.9 ? 'frente' : y < 1.2 ? '3/4' : y < 2.0 ? 'lado' : y < 4.3 ? 'atrás' : 'otro lado'; }
  function descr() { return (cfg.modelo === 'proc' ? 'procedural ' + cfg.fac + (cfg.oficial ? ' oficial' : '') : cfg.modelo === 'fpsc' ? 'FPSC ' + cfg.fpsc : 'motor viejo') + ' · ' + ARMAS[cfg.arma][0].toLowerCase() + ' · ' + cfg.estado + ' · t=' + reloj.t.toFixed(2) + ' s · vista ' + vistaActual() + (cfg.avanzar ? ' · avanzando' : ''); }
  function marcar() {
    var was = cfg.juega; cfg.juega = false; botones();
    var txt = prompt('¿Qué se ve mal en este cuadro?\n' + descr(), '');
    if (txt) { var L = notas(); L.push({ d: descr(), txt: txt, f: new Date().toISOString().slice(0, 16).replace('T', ' ') }); guardarNotas(L); listarNotas(); }
    cfg.juega = was; botones();
  }
  function textoNotas() { return notas().map(function (n, i) { return (i + 1) + '. [' + n.d + '] ' + n.txt; }).join('\n'); }
  function listarNotas() { var el = $('vsNotas'); if (el) el.textContent = textoNotas() || 'Sin notas todavía: «Marcar» guarda lo que veas mal en el cuadro actual.'; }
  function copiar() {
    var t = textoNotas(); if (!t) return;
    var ok = function () { nota('Notas copiadas: pegalas en el chat.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fallback); else fallback();
    function fallback() { var ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;left:0;top:0;width:90vw;height:40vh;z-index:2147483300'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { } setTimeout(function () { ta.remove(); }, 4000); }
  }
  function captura() {
    R.render(S, C);
    try { var a = document.createElement('a'); a.href = R.domElement.toDataURL('image/png'); a.download = 'visor_' + cfg.estado + '_' + reloj.t.toFixed(2) + '.png'; document.body.appendChild(a); a.click(); a.remove(); nota('Captura guardada.'); } catch (e) { nota('No se pudo guardar la captura.'); }
  }
  function nota(t) { var el = $('vsInfo'); if (el) { el.textContent = t; } }

  /* ---------------- cámara táctil ---------------- */
  function controles() {
    var el = R.domElement, P = {}, ult = 0, pinch = null;
    el.addEventListener('pointerdown', function (e) { el.setPointerCapture(e.pointerId); P[e.pointerId] = { x: e.clientX, y: e.clientY }; var now = Date.now(); if (Object.keys(P).length === 1 && now - ult < 300) centrar(); ult = now; pinch = null; });
    el.addEventListener('pointermove', function (e) {
      var p = P[e.pointerId]; if (!p) return; var ids = Object.keys(P);
      if (ids.length === 1) { cam.yaw -= (e.clientX - p.x) * .008; cam.pitch = Math.max(-.2, Math.min(1.45, cam.pitch + (e.clientY - p.y) * .006)); }
      p.x = e.clientX; p.y = e.clientY;
      if (ids.length === 2) {
        var a = P[ids[0]], b = P[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y), my = (a.y + b.y) / 2;
        if (pinch) { cam.dist = Math.max(1.2, Math.min(14, cam.dist * pinch.d / Math.max(1, d))); cam.ty = Math.max(.1, Math.min(2.2, cam.ty + (my - pinch.y) * .004)); }
        pinch = { d: d, y: my };
      }
    });
    var fin = function (e) { delete P[e.pointerId]; pinch = null; };
    el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
    el.addEventListener('wheel', function (e) { e.preventDefault(); cam.dist = Math.max(1.2, Math.min(14, cam.dist * (e.deltaY > 0 ? 1.1 : .9))); }, { passive: false });
  }
  function centrar() { cam.dist = 5.2; cam.pitch = .12; cam.ty = /tumbado|arrastre|bipode/.test(cfg.estado) ? .4 : 1.05; }
})(typeof window !== 'undefined' ? window : globalThis);
