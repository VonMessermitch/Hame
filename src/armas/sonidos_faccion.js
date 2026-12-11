/* ============================================================
   Sonidos por facción y arma (muestras de assets/voz/subfusiles,
   convertidas a OGG en assets/audio/processed/armas/).
   · Subfusil del jugador: MP 22 (Eisenmark) = MP40 · PS-19 (Volskaya)
     = Sten · Sturm V22K (Veyrn) = Thompson · otros = PPSh.
   · Pistola volsk P-14 = Beretta.
   · Recarga del subfusil: muestra propia (llena / con bala en recámara).
   · Subfusiles de los NPC: según el bando del tirador.
   Si una muestra no cargó, suena lo que ya sonaba.
   ============================================================ */
(function () {
  'use strict';
  if (typeof samp34 !== 'function' || typeof SND34 === 'undefined') return;
  var BASE = 'assets/audio/processed/armas/';
  var SMG = { eis: 'mp40', volsk: 'sten', veyrn: 'thompson', otro: 'ppsh' };
  var NOMBRES = ['mp40_01', 'mp40_reload', 'mp40_reload_not_empty', 'sten_01', 'sten_reload', 'sten_reload_not_empty',
    'thompson_01', 'thompson_reload', 'thompson_reload_not_empty', 'ppsh_01', 'ppsh_reload', 'ppsh_reload_not_empty',
    'beretta_01', 'silenced_sten_01', 'rat_01'];
  var VOLS = { mp40_01: .8, sten_01: .8, thompson_01: .85, ppsh_01: .8, beretta_01: .8, rat_01: 1 };
  for (var k in VOLS) VOL34[k] = VOLS[k];
  if (typeof MAXV34 !== 'undefined') { MAXV34.mp40_01 = 4; MAXV34.sten_01 = 4; MAXV34.thompson_01 = 4; MAXV34.ppsh_01 = 4; }
  var cargando = false;
  function cargar() {
    if (cargando || typeof ac === 'undefined' || !ac || typeof fetch !== 'function') return;
    cargando = true;
    NOMBRES.forEach(function (n) {
      fetch(BASE + n + '.ogg').then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (ab) {
        if (ab) ac.decodeAudioData(ab, function (b) { SND34.buf[n] = b; }, function () {});
      }).catch(function () {});
    });
  }
  function bf() { return (typeof window !== 'undefined' && window.BATTLEFIELD_VGAI) || null; }
  function esVolsk(s) { return s === 'volskaya' || s === 'volkskaya' || s === 'volsk'; }
  function lv() { return typeof level !== 'undefined' ? level : 0; }
  /* bando del jugador */
  function bandoJugador() {
    try { if (typeof VEYRN_FP !== 'undefined' && VEYRN_FP.activo && VEYRN_FP.activo()) return 'veyrn'; } catch (e) {}
    var b = bf();
    if (b && b.inBattlefield) { if (b.selectedFaction === 'veyrn') return 'veyrn'; if (esVolsk(b.selectedFaction)) return 'volsk'; return 'eis'; }
    var l = lv();
    if (l === 17 || l === 18) return 'volsk';
    if (l >= 1 && l <= 16) return 'eis';
    return 'otro';
  }
  /* bando de un NPC: el suyo si lo trae, si no el contrario al jugador */
  function bandoNpc(e) {
    var s = e && (e.fac || e.faction || e.side);
    if (typeof s === 'string') { if (s === 'veyrn') return 'veyrn'; if (esVolsk(s)) return 'volsk'; if (/eis/.test(s)) return 'eis'; }
    var j = bandoJugador();
    return j === 'eis' ? 'volsk' : j === 'volsk' ? 'eis' : 'otro';
  }
  /* disparo del jugador */
  if (typeof weaponSfx === 'function') {
    var _w = weaponSfx;
    weaponSfx = function (kind) {
      cargar();
      try {
        var j = bandoJugador(), n = null;
        if (kind === 'smg') n = SMG[j] + '_01';
        else if (kind === 'revolver' && j === 'volsk') n = 'beretta_01';
        if (n && samp34(n, 1)) { if (typeof WSF34 !== 'undefined') WSF34 = FR34; return; }
      } catch (e) {}
      return _w.apply(this, arguments);
    };
  }
  /* recarga del subfusil */
  if (typeof reload === 'function') {
    var _r = reload;
    reload = function () {
      var was = P && P.rel, w0 = P && P.weapons && P.weapons[P.cur], mag = w0 ? w0.mag : 0;
      var r = _r.apply(this, arguments);
      try {
        if (was <= 0 && P.rel > 0 && P.cur === 'smg') {
          var b = SMG[bandoJugador()], n = b + (mag > 0 ? '_reload_not_empty' : '_reload');
          samp34(n, 1) || samp34(b + '_reload', 1);
        }
      } catch (e) {}
      return r;
    };
  }
  /* subfusiles de los NPC */
  if (typeof pick34 === 'function') {
    var _p = pick34;
    pick34 = function (e) {
      var r = _p(e);
      if (r === 'ametralladora' && e && e.k8 !== 'bar') { cargar(); var n = SMG[bandoNpc(e)] + '_01'; if (SND34.buf[n]) return n; }
      return r;
    };
  }
})();
