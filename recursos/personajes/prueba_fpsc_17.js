/* ============================================================================
   PRUEBA FPSC · nivel 17 (Golfo de Hierro): TODOS los humanos del nivel con los soldados FPSC pielados
   sobre el esqueleto del motor, para que no convivan figuras de cubos con figuras nuevas.
   Activo por defecto en el nivel 17; se apaga con ?fpsc=0 en la URL (o window.FPSC17_OFF = true).

   Cómo se traslada la identidad de los modelos anteriores a los nuevos:
     · modelos tal como vienen (textura y gorra/casco originales): la facción se lee por la familia de modelo
       (Volskaya: uniformes oliva Tommy / Soldier9-13; Veyrn: uniforme oscuro y casco Soldier14-18, oficiales
       con gorra de plato Soldier4-8). Teñido por facción y casco GW quedan disponibles en FPSC.vestir
       (opciones tinte / casco) pero esta prueba no los usa.
     · arma      -> la que ya llevaba en la mano, en GLB (ARMAS3P) y a tamaño real
     · rol       -> familia de modelo: oficial con gorra de plato, tropa con correaje, asaltante con casco
   El equipo procedural (mochila, cartucheras) se retira porque el modelo ya lo trae pintado.

   Se viste en DIFERIDO (un tic después de crear la figura): así el nivel termina de equiparla (volsk32,
   veyrn32, arm13) y recién entonces se cambia la malla. Contador: FPSC17.n ; errores: FPSC17.err
   ============================================================================ */
(function (g) {
  'use strict';
  if (g.FPSC17) return;
  var off = false; try { off = /[?&]fpsc=0/.test(location.search) || !!g.FPSC17_OFF; } catch (e) { }
  var Z = g.FPSC17 = { n: 0, err: null, cola: [], on: !off };
  if (off || typeof g.FPSC === 'undefined') return;
  var lv = function () { return typeof level !== 'undefined' ? level : 0; };
  var cnt = {};
  var elegir = function (fam) { var L = g.FPSC.familias[fam]; cnt[fam] = (cnt[fam] || 0) + 1; return L[cnt[fam] % L.length]; };

  /* ---- identidad por facción y rol ---- */
  var VOL = 0x56604a, VEY = 0x3a3f4a, NAV = 0x1e2638;
  function aliado(oficial) {
    if (oficial) return { m: elegir('oficial'), o: {} };
    cnt.a = (cnt.a || 0) + 1;
    return { m: elegir(cnt.a % 2 ? 'tommy' : 'tropa'), o: {} };
  }
  function enemigo(k) {
    if (k === 'officer') return { m: elegir('guardia'), o: {} };
    if (k === 'naval') return { m: elegir('casco'), o: {} };
        return { m: elegir('casco'), o: {} };
  }
  /* figura sin rol conocido (dotaciones, NPC del cuartel): por el color de la casaca con que se creó */
  function porColor(o) {
    var c = o && o.coat; if (c == null) return enemigo('rifle');
    var r = (c >> 16) & 255, gg = (c >> 8) & 255, b = c & 255;
    var volsk = gg >= r && gg > b + 6;                                 // verdes/oliva: Volskaya
    return volsk ? aliado(!!o.officer || o.hat === 'kepi' || o.hat === 'cap') : enemigo(o.officer ? 'officer' : 'rifle');
  }

  function vestir(s) {
    var u = s && s.userData; if (!u || !u.ch || u.fpsc || u.fp17no) return;
    var plan = u.fp17plan || porColor(u.fp17o);
    try { if (g.FPSC.vestir(s, plan.m, plan.o)) Z.n++; else u.fp17no = 1; } catch (e) { Z.err = e.message; u.fp17no = 1; }
  }
  function encolar(s) { if (s && s.userData && Z.cola.indexOf(s) < 0) Z.cola.push(s); }
  /* barrido: figuras creadas antes del nivel (NPC persistentes, oficial de caballería del cuartel) */
  var tb = 0; Z.barrer = function () { return barrer(); };
  function barrer() {
    if (typeof scene === 'undefined' || typeof cam === 'undefined') return;
    var pg = (typeof P !== 'undefined' && P && P.g) || null, cp = cam.position, en = (typeof enemies !== 'undefined' && enemies) || [];
    scene.children.forEach(function (s) {
      var u = s.userData; if (!u || !u.ch || !u.hd || u.fpsc || u.fp17no || u.fp17plan || !s.visible || s === pg) return;
      if (Math.hypot(s.position.x - cp.x, s.position.z - cp.z) > 260) return;
      var e = null; for (var i = 0; i < en.length; i++) if (en[i].g === s) { e = en[i]; break; }
      u.fp17plan = e ? enemigo(e.kind17 || 'rifle') : aliado(!!(u.vainaCab || u.sabre || u.officer));
      encolar(s);
    });
  }
  setInterval(function () {
    if (Z.on && lv() === 17 && ++tb % 8 === 0) { try { barrer(); } catch (e) { Z.err = e.message; } }
    if (!Z.cola.length || !g.FPSC.listo) return;
    var c = Z.cola.splice(0);
    c.forEach(function (s) { if (lv() === 17) vestir(s); });
  }, 120);

  /* ---- enganches ---- */
  if (typeof g.mkSoldier === 'function') {
    var m0 = g.mkSoldier;
    g.mkSoldier = function (o) {
      var s = m0.apply(this, arguments);
      if (Z.on && lv() === 17 && s && s.userData && s.userData.ch) { s.userData.fp17o = o || {}; encolar(s); }
      return s;
    };
  }
  function envolver(nombre, plan) {
    var f0 = g[nombre]; if (typeof f0 !== 'function') return false;
    g[nombre] = function () {
      var r = f0.apply(this, arguments);
      if (Z.on && lv() === 17 && r && r.g && r.g.userData) { r.g.userData.fp17plan = plan(r); encolar(r.g); }
      return r;
    };
    return true;
  }
  Z.hooks = [
    envolver('ally17', function (n) { return aliado(n.officer || n.kind17 === 'officer'); }),
    envolver('sp17', function (e) { return enemigo(e.kind17 || 'rifle'); })
  ];
})(typeof window !== 'undefined' ? window : globalThis);
