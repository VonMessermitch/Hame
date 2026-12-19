/* ============================================================================
   PROCSOLD · conexión del soldado procedural (SOLDPROC) y de su animación (ANIMSOLD) a los enemigos de la campaña.
   Primer nivel: 17 (Golfo de Hierro, el de prueba). Los enemigos que crea sp17 (fusil V98, subfusil V22K y
   ametralladora VMG19) se visten con SOLDPROC en diferido (un tic después, cuando el nivel ya los equipó) y desde
   ese momento ANIMSOLD es el dueño de la pose: el animE del motor (y LOCO50/LOCO2 encima) no corre para ellos.

   Interruptores
     ?procsold=0                     lo apaga (todo vuelve a FPSC17 / animE)
     window.PROCSOLD_NIVELES = [..]  niveles donde actúa (antes de cargar; por defecto [17])
     PROCSOLD.on = false             lo apaga en caliente para los que se creen después

   Estados de la IA -> ANIMSOLD (cada cuadro, por soldado)
     moverse: caminar / trotar / avance_agachado; con bayoneta calada avance_guardia o carga
     parado: idle, apuntar (e.aim, asomarse), agachado / apuntar_agachado (cobertura), suprimido (pánico o aturdido)
     disparo real (shootSol creó la bala): fusil -> cerrojo (clip completo); subfusil y ametralladora -> disparo / cadera
     recarga real (AI33: a.rel > 0): recarga, con el ritmo ajustado a la duración de la recarga de la IA
     cuerpo a cuerpo: BAY50.fix -> calar; BAY50.thrust -> estocada (o culatazo sin bayoneta / subfusil / ametralladora)
   LOD: cerca (< 22 m) cada cuadro; < 55 m cada 2; < 110 m cada 3 (sin dedos ni bloqueo de pies); más lejos cada 6.
   Muerte: antes del ragdoll (kill -> mkRag) se suelta ANIMSOLD y la bayoneta calada queda en el arma.
   Estadística: PROCSOLD.informe() -> soldados, ms por cuadro, estados.
   ============================================================================ */
(function (g) {
  'use strict';
  if (g.PROCSOLD) return;
  var off = false; try { off = /[?&]procsold=0/.test(location.search) || !!g.PROCSOLD_OFF; } catch (e) { }
  var Z = g.PROCSOLD = { on: !off, niveles: (g.PROCSOLD_NIVELES || [17]).slice(), n: 0, err: null, cola: [], lista: [], ms: 0, msMax: 0, cuadros: 0, llamadas: 0, est: {}, reloj: 0 };
  if (off || typeof g.THREE === 'undefined') return;
  var lv = function () { try { return typeof level !== 'undefined' ? level : 0; } catch (e) { return 0; } };
  var nivelOK = function () { return Z.niveles.indexOf(lv()) >= 0; };
  var TIPO = { mosin: 'fusil', stv: 'smg', bar: 'mg' };
  var dueno = function (e) { var u = e && e.g && e.g.userData; return !!(u && u.psOn && u.animsold); };
  var hypot = Math.hypot, min = Math.min, max = Math.max;

  /* ---- alta: sp17 crea el enemigo; se marca para que FPSC17 no lo vista y se encola ---- */
  function envolver(nombre) {
    var f0 = g[nombre]; if (typeof f0 !== 'function') return false;
    g[nombre] = function (k) {
      var r = f0.apply(this, arguments);
      try {
        if (Z.on && nivelOK() && r && r.g && r.g.userData && r.g.userData.ch && g.SOLDPROC && g.ANIMSOLD) {
          var u = r.g.userData; u.fp17no = 1; u.psPlan = { tipo: TIPO[k] || 'fusil', of: r.kind17 === 'officer' }; Z.cola.push(r);
        }
      } catch (e) { Z.err = String(e && e.message || e); }
      return r;
    };
    return true;
  }
  Z.hook = envolver('sp17');
  function vestir(e) {
    var s = e.g, u = s.userData, pl = u.psPlan; if (!pl || u.psOn || !s.parent) return;
    var o = { fac: 'veyrn', seed: 3 + Z.n * 7 }; if (pl.of) { o.officer = true; o.hat = 'cap'; }
    var sk = g.SOLDPROC.vestir(s, o); if (!sk) { u.fp17no = 0; return; }
    var st = g.ANIMSOLD.preparar(s, { semilla: 11 + Z.n * 13, tipo: pl.tipo }); if (!st) return;
    u.psOn = 1; u.mraeNo = 1; e.ps = { e: 'idle', clip: null, tiro: -9, rel: 0, acc: 0, fc: Z.n, calarT: -9, calarNo: -9, cb: null };
    Z.lista.push(e); Z.n++;
  }
  setInterval(function () {
    if (!Z.cola.length || !g.FPSC || !g.FPSC.enlazar) return;
    var c = Z.cola.splice(0);
    c.forEach(function (e) { try { if (e.hp > 0 && nivelOK()) vestir(e); } catch (er) { Z.err = String(er && er.message || er); } });
    for (var i = Z.lista.length - 1; i >= 0; i--) { var q = Z.lista[i]; if (!q.g || !q.g.parent || !(q.hp > 0)) Z.lista.splice(i, 1); }
  }, 120);

  /* ---- eventos reales: disparo, muerte, bayoneta ---- */
  if (typeof g.shootSol === 'function') {
    var s0 = g.shootSol;
    g.shootSol = function (e, p) {
      var n0 = typeof ebul !== 'undefined' ? ebul.length : -1, r = s0.apply(this, arguments);
      try { if (dueno(e) && (n0 < 0 || ebul.length > n0)) { var ps = e.ps; ps.tiro = Z.reloj; ps.nTiro = (ps.nTiro || 0) + 1; if (ps.clip === 'calar' && Z.reloj - ps.calarT < 1) { ps.clip = null; ps.calarNo = Z.reloj; } } } catch (er) { }
      return r;
    };
  }
  if (typeof g.kill === 'function') {
    var k0 = g.kill;
    g.kill = function (e) {
      try { if (dueno(e)) { g.ANIMSOLD.soltar(e.g); e.g.userData.psOn = 0; e.g.userData.mraeNo = 0; } } catch (er) { Z.err = String(er && er.message || er); }
      return k0.apply(this, arguments);
    };
  }
  var B = g.BAY50;
  if (B && typeof B.fix === 'function') {
    var fx0 = B.fix, th0 = B.thrust, sta0 = B.state, hb0 = B.hasBayonet;
    B.fix = function (e, cb) {
      if (!dueno(e)) return fx0.apply(this, arguments);
      var st = e.g.userData.animsold, ps = e.ps;
      if (st.tipo !== 'fusil' || st.bayFija) { if (cb) try { cb(e); } catch (er) { } return st.tipo === 'fusil'; }
      if (ps.clip !== 'calar' && Z.reloj - ps.calarNo > 6) { ps.clip = 'calar'; ps.calarT = Z.reloj; ps.nuevo = 1; }
      ps.cb = cb || null; return true;
    };
    B.state = function (e) { if (!dueno(e)) return sta0.apply(this, arguments); var st = e.g.userData.animsold; return st.bayFija ? 'fixed' : e.ps.clip === 'calar' ? 'fixing' : 'sheathed'; };
    if (hb0) B.hasBayonet = function (e) { if (!dueno(e)) return hb0.apply(this, arguments); return e.g.userData.animsold.tipo === 'fusil'; };
    B.thrust = function (e, target) {
      if (!dueno(e)) return th0.apply(this, arguments);
      var ps = e.ps, st = e.g.userData.animsold; if (ps.clip === 'calar' || ps.clip === 'estocada' || ps.clip === 'culatazo' || ps.clip === 'estocada_corta') return false;
      var tp = target && (target.g ? target.g.position : target.position || target), hit = false;
      if (tp) { var p = e.g.position, d = hypot(tp.x - p.x, tp.z - p.z); hit = d <= 3.3; e.g.rotation.y = Math.atan2(tp.x - p.x, tp.z - p.z); }
      ps.clip = st.tipo === 'fusil' && st.bayFija ? (ps.nTh = (ps.nTh || 0) + 1) % 3 ? 'estocada' : 'estocada_corta' : 'culatazo'; ps.nuevo = 1;
      return hit;
    };
  }

  /* ---- estado de cada cuadro ---- */
  var CLIP_FIN = { calar: 1, estocada: 1, estocada_corta: 1, culatazo: 1, recarga: 1, cerrojo: 1 };
  function elegir(e, ps, st, mov, v, crouch) {
    var a = e.a33, R = Z.reloj, tipo = st.tipo, nuevoTiro = (ps.nTiro || 0) !== (ps.nVisto || 0);
    ps.nVisto = ps.nTiro || 0;
    /* disparo de fusil: ciclo de cerrojo (corta la recarga; otro disparo durante el cerrojo lo reinicia) */
    if (nuevoTiro && tipo === 'fusil' && !mov && !crouch && (!ps.clip || ps.clip === 'cerrojo' || ps.clip === 'recarga')) { ps.clip = 'cerrojo'; ps.nuevo = 1; return 'cerrojo'; }
    if (nuevoTiro && ps.clip === 'recarga') ps.clip = null;
    /* clips de una vez: siguen hasta terminar */
    if (ps.clip) {
      if (ps.clip === ps.e && !ps.nuevo && g.ANIMSOLD.terminado(e.g)) { if (ps.clip === 'calar' && ps.cb) { try { ps.cb(e); } catch (er) { } ps.cb = null; } ps.clip = null; }
      else return ps.clip;
    }
    if (e.stun > 0 || (a && a.s === 'PANIC')) return 'suprimido';
    /* recarga real de la IA */
    var rel = a ? a.rel || 0 : 0;
    if (rel > 0 && ps.rel <= 0 && !mov) { ps.rel = rel; ps.relDur = rel; if (tipo !== 'mg' && !crouch) { ps.clip = 'recarga'; ps.nuevo = 1; ps.rel = rel; return 'recarga'; } }
    ps.rel = rel;
    var aim = e.aim > 0 || e.st === 'peek' || (a && a.ph === 'peek'), tiro = R - ps.tiro;
    if (mov) {
      if (crouch) return 'avance_agachado';
      if (st.bayFija) return v > 3.4 ? 'carga' : 'avance_guardia';
      if (tipo !== 'fusil' && (aim || tiro < .5)) return tipo === 'mg' ? 'caminar_cadera' : 'caminar';
      return v > 2.6 ? 'trotar' : 'caminar';
    }
    if (crouch) return aim || tiro < .6 ? 'apuntar_agachado' : 'agachado';
    if (tipo !== 'fusil' && tiro < .35) return 'disparo';
    if (aim || tiro < 1.2) return 'apuntar';
    if (st.bayFija) return 'guardia';
    return 'idle';
  }
  /* el nivel y otros módulos siguen equipando la figura después de vestirla (mangas y parches por articulación, un
     segundo modelo de arma en la mano): todo lo opaco que no es de la malla procedural se oculta. Se conservan el
     casco GW, la sombra, el arma GLB (arma3p), lo transparente (fogonazo) y los accesorios de ANIMSOLD. */
  function limpiar(e) {
    var s = e.g, u = s.userData, n = 0;
    s.traverse(function (c) {
      if (!c.isMesh || c.isSkinnedMesh || !c.visible) return;
      if (c.parent === s && Math.abs(c.rotation.x + 1.5708) < .01) return;
      if (c.name === 'arma3p' || c.name === 'casco_gw' || c.userData.cascoGW || c.userData.cgw) return;
      var m = c.material; if (m && (m.transparent || m.blending > 1)) return;
      for (var q = c; q && q !== s; q = q.parent) if (q.userData.animPeine) return;
      c.visible = false; c.userData.psOc = 1; n++;
    });
    Z.ocultos = (Z.ocultos || 0) + n;
    /* tamaño real del arma en la mano procedural (otros animadores la dejan en su escala propia, p. ej. LOCO50 ,72) */
    var st = u.animsold, gn = st && st.gun, A3 = g.ARMAS3P, k = gn && gn.userData.arma3p;
    if (k && A3 && A3.REALSP && A3.REALSP[k]) { var sc = A3.REALSP[k] / 1.2; if (Math.abs(gn.scale.x - sc) > 1e-3) { gn.scale.setScalar(sc); gn.userData.rlOk = 1; Z.escalas = (Z.escalas || 0) + 1; } }
  }
  var _t0 = 0;
  function animar(e, dt, crouch) {
    var u = e.g.userData, st = u.animsold, ps = e.ps, A = g.ANIMSOLD;
    var c = typeof cam !== 'undefined' && cam ? cam.position : null, p = e.g.position;
    var d = c ? hypot(p.x - c.x, p.z - c.z) : 0, lod = d < 22 ? 0 : d < 55 ? 1 : d < 110 ? 2 : 3, cada = [1, 2, 3, 6][lod];
    ps.acc += dt; ps.fc++;
    if (ps.fc < 4 || ps.fc % 45 === 0) limpiar(e);
    var v = hypot(e.vx || 0, e.vz || 0), mov = v > .45, cr = !!crouch || !!(e.a33 && e.a33.cr && !mov);
    var est = elegir(e, ps, st, mov, v, cr);
    var cambio = est !== ps.e || ps.nuevo;
    if (!cambio && cada > 1 && (ps.fc % cada) !== 0) return;
    var o = { vel: mov ? v : null, lod: lod, sup: e.a33 && e.a33.sup > 1 ? min(1, (e.a33.sup - 1) / 1.5) : 0, reinicio: ps.nuevo && est === ps.e ? 1 : 0, ritmo: 1, pitch: 0 };
    if (est === 'recarga' && ps.relDur > .5) o.ritmo = max(.8, min(2.2, A.duracion('recarga', st.tipo) / (ps.relDur * .98)));
    if (est === 'apuntar' || est === 'disparo' || est === 'apuntar_agachado' || est === 'cerrojo') {
      try { if (typeof TGP !== 'undefined' && TGP) { var dh = hypot(TGP.x - p.x, TGP.z - p.z); if (dh > 1) o.pitch = max(-.5, min(.5, Math.atan2(TGP.y + 1.2 - (p.y + 1.45), dh))); } } catch (er) { }
    }
    ps.nuevo = 0; ps.e = est; Z.est[est] = (Z.est[est] || 0) + 1;
    A.actualizar(e.g, est, min(ps.acc, .2), o); ps.acc = 0; Z.llamadas++;
  }
  /* otros módulos envuelven animE al cargar la página (DOMContentLoaded) con referencias tomadas antes: se instala
     ahora, se reinstala después de ellos y se vigila que el envoltorio de afuera siga siendo este */
  function ponerAnimE() {
    if (typeof g.animE !== 'function' || g.animE.__ps) return;
    var a0 = g.animE;
    g.animE = function (e, ax, az, dt, crouch) {
      if (!Z.on || !dueno(e) || !(e.hp > 0) || !e.g.visible) return a0.apply(this, arguments);
      var t0 = performance.now();
      try { animar(e, dt, crouch); } catch (er) { Z.err = String(er && er.stack || er).slice(0, 300); e.g.userData.psOn = 0; e.g.userData.mraeNo = 0; try { g.ANIMSOLD.soltar(e.g); } catch (e2) { } return a0.apply(this, arguments); }
      var dm = performance.now() - t0; Z.ms += dm; Z.msCuadro = (Z.msCuadro || 0) + dm;
    };
    g.animE.__ps = 1; Z.instal = (Z.instal || 0) + 1;
  }
  ponerAnimE();
  var reinst = function () { setTimeout(ponerAnimE, 30); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reinst); else reinst();
  setInterval(ponerAnimE, 2000);
  /* el motor deja la escala del soldado en e.s después de animE: el soldado procedural va ×1,2 (1,92 de alto) */
  function ponerUpdate() {
    if (typeof g.update !== 'function' || g.update.__ps) return;
    var u0 = g.update;
    g.update = function (dt) {
      Z.dep = (Z.dep || 0) + 1; var r; try { r = u0.apply(this, arguments); } finally { Z.dep--; }
      if (Z.dep > 0) return r;                       // envoltorio repetido (otro módulo envolvió encima): el trabajo lo hace el de afuera
      Z.reloj += dt || 0;
      var L = Z.lista; for (var i = 0; i < L.length; i++) { var s = L[i].g; if (s && s.userData.psOn && s.userData.spEsc && abs1(s.scale.x - (L[i].s || 1) * 1.2) > .05) s.scale.multiplyScalar(1.2); }
      var m = Z.msCuadro || 0; Z.msCuadro = 0; Z.cuadros++; if (m > Z.msMax) Z.msMax = m;
      return r;
    };
    g.update.__ps = 1;
  }
  ponerUpdate();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(ponerUpdate, 30); }); else setTimeout(ponerUpdate, 30);
  setInterval(ponerUpdate, 2000);
  function abs1(x) { return x < 0 ? -x : x; }
  Z.informe = function () {
    var vivos = 0; Z.lista.forEach(function (e) { if (e.g && e.g.userData.psOn) vivos++; });
    return { soldados: Z.n, vivos: vivos, cuadros: Z.cuadros, msCuadro: +(Z.ms / Math.max(1, Z.cuadros)).toFixed(3), msMax: +Z.msMax.toFixed(2), llamadas: Z.llamadas, estados: Z.est, err: Z.err };
  };
})(typeof window !== 'undefined' ? window : globalThis);
