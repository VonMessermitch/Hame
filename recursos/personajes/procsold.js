/* ============================================================================
   PROCSOLD · conexión del soldado procedural (SOLDPROC) y de su animación (ANIMSOLD) a los soldados del juego.
   (Antes se llamaba procsold_17.js y sólo tomaba los enemigos de sp17. window.PROCSOLD_17 queda como alias.)

   Punto de enganche común: los dos animadores por cuadro del motor.
     animE(e, ...)      enemigos (forma «E»: campaña, sp13/sp17, Battlefield)
     npcAnim11(n, dt)   aliados y NPC (forma «A»: npc11, ally17, aliados de Battlefield)
   La primera vez que el motor anima a un soldado apto se lo encola; un tic después (cuando el nivel ya lo equipó:
   volsk32/veyrn32, arm13, FPSC17) se lo viste con SOLDPROC y desde ese momento ANIMSOLD es el dueño de la pose.
   Así no depende de ningún spawner concreto (sp17, sp13, mkBot, ally17, npc11...).

   ALCANCE (editar acá para extenderlo; las facciones sin modelo procedural quedan como están)
     ALCANCE[modo] = lista de niveles (o '*')       modo = página: campana, battlefield, xxi, c211, koruna, ...
     NEGRA         = niveles o 'modo:nivel' excluidos (si alguno se rompe, se agrega acá)
     FAC_NIVEL     = facción de enemigos y aliados por nivel (la que ya pone cada nivel)
     FAC_BANDO     = Battlefield: bando 0 / 1 -> facción (volsk32 / veyrn32)
   Interruptores: ?procsold=0 o window.PROCSOLD_OFF lo apagan todo; PROCSOLD.on = false en caliente;
   window.PROCSOLD_ALCANCE / PROCSOLD_NEGRA reemplazan las listas antes de cargar.

   Quién NO se toma (queda con su animador y su malla): criaturas y tipos que no son 'sol', soldados dentro de
   vehículos, torretas o trenes (padre distinto de la escena), jinetes y sirvientes de pieza, figuras sin fusil,
   subfusil ni ametralladora (oficiales con pistola), cualquier figura durante una cinemática, y las acciones de
   NPC que ANIMSOLD no tiene (sentarse, saludar, cargar, caído...): en esos cuadros vuelve el animador original.

   Estados de la IA -> ANIMSOLD: ver elegir() (enemigos) y elegirA() (aliados).
   Muerte: mkRag (lo llaman kill y Battlefield) suelta ANIMSOLD antes del ragdoll; al reaparecer (Battlefield
   reusa la figura) se vuelve a tomar sin vestir de nuevo.
   PC: sin tope de soldados; dedos y bloqueo de pies siempre; LOD suave (cada cuadro hasta 90 m).
   Estadística: PROCSOLD.informe().
   ============================================================================ */
(function (g) {
  'use strict';
  if (g.PROCSOLD) return;
  var ALCANCE = g.PROCSOLD_ALCANCE || { campana: [17], battlefield: '*' };
  var NEGRA = (g.PROCSOLD_NEGRA || []).slice();
  var FAC_NIVEL = { 17: { enemigo: 'veyrn', aliado: 'volskaya' } };
  var FAC_BANDO = ['volskaya', 'veyrn'];
  var CON_MODELO = { volskaya: 1, veyrn: 1, eisenmark: 1, zhenghua: 1 };
  var off = false; try { off = /[?&]procsold=0/.test(location.search) || !!g.PROCSOLD_OFF; } catch (e) { }
  var modo = 'campana'; try { var mm = /([a-z0-9]+)\.html/i.exec(location.pathname); if (mm) modo = mm[1].toLowerCase(); } catch (e) { }
  var Z = g.PROCSOLD = g.PROCSOLD_17 = { on: !off, modo: modo, ALCANCE: ALCANCE, NEGRA: NEGRA, FAC_NIVEL: FAC_NIVEL, FAC_BANDO: FAC_BANDO, n: 0, err: null, cola: [], lista: [], ms: 0, msMax: 0, cuadros: 0, llamadas: 0, est: {}, reloj: 0, rech: {}, vestidos: [], aliados: 0, enemigos: 0, retomados: 0, escalaFix: 0, bfLod1: 260, recetas: {}, cob: {}, pistolas: 0, sable: true, sables: 0, lodLejos: 200, rebote: .3, suaviza: true, yawSuave: true, yawBanda: .035, doctrina: true, yuntaAuto: true, yuntaDist: 1.7 };
  if (off || typeof g.THREE === 'undefined') return;
  var lv = function () { try { return typeof level !== 'undefined' ? level : 0; } catch (e) { return 0; } };
  var activo = function () {
    if (!Z.on) return false;
    var L = ALCANCE[modo], n = lv(); if (!L) return false;
    if (NEGRA.indexOf(n) >= 0 || NEGRA.indexOf(modo + ':' + n) >= 0 || NEGRA.indexOf(modo) >= 0) return false;
    return L === '*' || L.indexOf(n) >= 0;
  };
  var enCine = function () { try { if (typeof L9 !== 'undefined' && L9 && L9.cine) return true; } catch (e) { } return !!g.AE_HOLD; };
  var dueno = function (e) { var u = e && e.g && e.g.userData; return !!(u && u.psOn && u.animsold && e.ps); };
  var hypot = Math.hypot, min = Math.min, max = Math.max;
  var JUNTAS = ['b', 'ch', 'hd', 'aR', 'eR', 'mR', 'aL', 'eL', 'mL', 'l1', 'k1', 'l2', 'k2'];
  var MONTADO = /horse|mount|rider|cab17|crew|seat|train|gunner|onVeh|inVeh|veh$/i;
  var ARMAS_OK = { G_rifle: 'fusil', G_stv: 'smg', G_bar: 'mg', rifle: 'fusil', carb: 'fusil', mg: 'mg', sten: 'smg', t99: 'mg' };
  /* armas por bando en tercera persona (tanda 9): Volskaya, Sten y Type 99; Veyrn, V22K y VMG19 (las de armas_3p). Z.armasBando = false lo apaga */
  var BANDO_ARMA = Z.BANDO_ARMA = { volskaya: { smg: 'sten', mg: 't99' } };
  Z.armasBando = true;
  var bf = function () { return modo === 'battlefield' || !!(g.CQ50 && g.CQ50.on); };

  /* ---- aptitud de una figura (devuelve null si se toma, o el motivo del rechazo) ---- */
  function arma(u, e) {
    var m = u.mR; if (!m) return null;
    for (var i = 0; i < m.children.length; i++) { var c = m.children[i], d = c.userData || {}; if (d.arma3p && ARMAS_OK[d.arma3p] && c.visible !== false) return ARMAS_OK[d.arma3p]; }
    /* tanda 9: el subfusil o la ametralladora que vGAI mete en su contenedor (Sten, Type 99, Suomi), y la carabina Ma. 1909 */
    for (i = 0; i < m.children.length; i++) {
      c = m.children[i]; d = c.userData || {};
      if (d.ma1909) return 'fusil';
      if (c.name === 'vgai_smg_lmg_slot') for (var j = 0; j < c.children.length; j++) {
        var q = c.children[j], n = q.name || '', dq = q.userData || {};
        if (n.indexOf('vgai_3p_') === 0) return n.indexOf('type99') > 0 ? 'mg' : 'smg';
        if (dq.arma3p && ARMAS_OK[dq.arma3p]) return ARMAS_OK[dq.arma3p];
      }
    }
    for (i = 0; i < m.children.length; i++) { c = m.children[i]; if (/rif|mosin|v98|gewehr/i.test(c.name || '')) return 'fusil'; }
    /* pistola (oficiales): la C96 de armas_3p en la mano (Battlefield) o la pistola del nivel 17 (n.pis, w:'p'), aunque esté guardada */
    for (i = 0; i < m.children.length; i++) { c = m.children[i]; if (/^(c96|n14)$/.test((c.userData || {}).arma3p || '')) return 'pistola'; }
    if (e && (e.wpn === 'p' || (e.pis && e.pis.isObject3D))) return 'pistola';
    /* tanda 12: la dotación AT del 17 tiene el fusil oculto mientras sirve la pieza; sigue siendo fusilero */
    if (e && e.gat && e.rif && e.rif.isObject3D) return 'fusil';
    return null;
  }
  /* la pistola que anima ANIMSOLD: la C96 GLB que ya tiene, o una nueva en la mano derecha (la del nivel queda oculta) */
  /* tanda 12: Volskaya lleva la Nambu Type 14 (la misma de la primera persona del 17, armas_3p 'n14'); los demás la C96 */
  function pistola(u, fac) {
    var k = fac === 'volskaya' && g.ARMAS3P && g.ARMAS3P.geo && g.ARMAS3P.geo.n14 ? 'n14' : 'c96', m = u.mR, otra = null;
    for (var i = 0; i < m.children.length; i++) { var c = m.children[i], a = (c.userData || {}).arma3p; if (a === k) { c.visible = true; return c; } if (a === 'c96' || a === 'n14') otra = c; }
    if (otra) { otra.visible = false; otra.userData.psOtra = 1; }
    var A3 = g.ARMAS3P, p = A3 && A3.crear && A3.crear(k); if (!p) return null;
    if (otra) { p.position.copy(otra.position); p.quaternion.copy(otra.quaternion); p.scale.copy(otra.scale); }
    p.name = 'arma3p'; p.userData.psPis = 1; p.userData.rl3p = 1; m.add(p); return p;
  }
  function motivo(e, forma) {
    var s = e.g, u = s && s.userData; if (!u) return 'sin figura';
    for (var i = 0; i < JUNTAS.length; i++) if (!u[JUNTAS[i]]) return 'sin esqueleto';
    if (s.parent !== g.scene && typeof scene !== 'undefined' && s.parent !== scene) return 'en vehículo';
    if (forma === 'E' && e.type && e.type !== 'sol') return 'no es soldado';
    for (var k in e) if (MONTADO.test(k) && e[k] && typeof e[k] !== 'function') return 'montado:' + k;
    if (u.rider || u.crew || u.seated) return 'montado';
    if (!arma(u, e)) return 'sin arma';
    if (!faccion(e, forma)) return 'facción sin modelo';
    return null;
  }
  function faccion(e, forma) {
    var u = e.g.userData, b = e.cqb || u.cqb, f = null;
    if (bf() && b && (b.team === 0 || b.team === 1)) f = FAC_BANDO[b.team];
    else { var F = FAC_NIVEL[lv()]; if (F) f = forma === 'E' ? F.enemigo : F.aliado; }
    return f && CON_MODELO[f] ? f : null;
  }
  var tR = 0;
  function candidato(e, forma) {
    var u = e.g.userData;
    if (u.psOn || u.psCola) return;
    if (u.psVest && u.animsold) {                          // ya vestido: reaparición (Battlefield reusa la figura)
      if (u.ch !== u.psCh) { u.psNo = 'esqueleto rehecho'; u.psVest = 0; return; }
      if (!(e.hp > 0) || motivo(e, forma)) return;
      u.psOn = 1; u.mraeNo = 1; e.ps = nuevoPs(e); Z.lista.push(e); Z.retomados++; return;
    }
    if (u.psNo && Z.reloj - (u.psNoT || 0) < 3) return;   // rechazado hace poco: se revisa cada 3 s
    var m = motivo(e, forma);
    if (m) { if (u.psNo !== m) Z.rech[m] = (Z.rech[m] || 0) + 1; u.psNo = m; u.psNoT = Z.reloj; return; }
    u.psNo = 0; u.psCola = 1; u.psForma = forma; u.fp17no = 1; Z.cola.push(e);
  }
  function nuevoPs(e) { return { e: 'idle', clip: null, tiro: -9, rel: 0, acc: 0, fc: Z.n, calarT: -9, calarNo: -9, cb: null, h: azar(Z.n * 3.7 + 1), amp: 1, rit: 1 }; }
  /* ---- variantes (tanda 4): cada soldado tiene su manera (semilla) y cada uso cambia un poco (azar) ---- */
  function azar(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  var AP_PIE = ['apuntar', 'apuntar', 'apuntar_codo_alto', 'apuntar_codo_bajo', 'apuntar_adelante', 'apuntar_atras'];
  var EST_F = ['estocada', 'estocada', 'estocada_corta', 'estocada_cara', 'estocada_vientre', 'estocada_arriba', 'estocada_larga', 'finta', 'combo'];
  var CUL = ['culatazo', 'culatazo_h', 'culatazo_v'];
  var CONT = {}; ['idle', 'alerta', 'paseo', 'caminar', 'trotar', 'caminar_cadera', 'agachado', 'avance_agachado', 'guardia', 'avance_guardia', 'carga', 'apuntar', 'apuntar_agachado', 'apuntar_una', 'apuntar_dos',
    'yt_vigila', 'yt_fuego', 'yc_vigila', 'yc_alimenta', 'yc_agacha', 'paso_cauteloso', 'descanso', 'reorganizacion', 'exhausto', 'proteger_herido', 'yc_busca', 'yc_vuelve',
    'apuntar_adelante', 'apuntar_atras', 'apuntar_codo_alto', 'apuntar_codo_bajo', 'cubierto_bajo', 'cubierto_alto', 'asomar_arriba', 'asomar_lado', 'mg_apoyo', 'sable_guardia', 'sable_carga', 'sable_avance', 'sable_alzado', 'sable_senalar'].forEach(function (k) { CONT[k] = 1; });
  var MELEE = { calar: 1 }; ['estocada', 'estocada_corta', 'estocada_cara', 'estocada_vientre', 'estocada_arriba', 'estocada_larga', 'finta', 'combo', 'culatazo', 'culatazo_h', 'culatazo_v', 'sacar'].forEach(function (k) { MELEE[k] = 1; });
  var esRec = function (c) { return !!c && c.indexOf('recarga') >= 0; };
  function estres(e) { return min(1, supIA(e) + (e.stun > 0 ? .5 : 0) + (e.a33 && e.a33.s === 'PANIC' ? .6 : 0) + (e.cqb && e.cqb.fleeing ? .5 : 0)); }
  function golpe(e, ps, st) {
    var r = Math.random(), es = estres(e);
    if (st.tipo === 'fusil' && st.bayFija) {
      /* con miedo: estocadas cortas y culatazos; sereno: la de la semilla, a veces finta o combinación */
      var k = es > .5 && r < .5 ? (r < .25 ? 'estocada_corta' : 'culatazo_h') : EST_F[Math.floor((ps.h * 5 + r * 4)) % EST_F.length];
      ps.amp = .88 + Math.random() * .24 + (1 - es) * .04; ps.rit = .86 + Math.random() * .28 + es * .12; return k;
    }
    ps.amp = .9 + Math.random() * .2; ps.rit = .9 + Math.random() * .25;
    return CUL[Math.floor(ps.h * 3 + r * 2) % 3];
  }
  function recarga(e, ps, st) {
    var es = estres(e), r = Math.random(), t = st.tipo;
    if (es > .45) return r < .4 ? 'recarga_tanteo' : 'recarga_rapida';                  // bajo fuego: apurada, y a veces el peine no entra
    if (ps.h > .72) return t === 'mg' ? 'recarga_revision' : 'recarga_alta';            // veterano: sin bajar el arma / revisa
    if (t !== 'fusil' && r < .35) return r < .18 ? 'recarga_golpe' : 'recarga_revision';
    return r < .3 ? 'recarga_cuidadosa' : 'recarga';
  }
  function apuntado(e, ps, crouch) {
    if (crouch) return ps.h < .5 ? 'apuntar_rodilla' : 'apuntar_agachado';
    if (supIA(e) > .4) return 'apuntar_cobertura';
    return AP_PIE[Math.floor(ps.h * AP_PIE.length) % AP_PIE.length];
  }
  /* ---- reparto de recetas (SOLDPROC.RECETAS) ----
     el rol manda (oficial, ametrallador, subfusil); el fusilero sale de la mezcla de su bando (editable en MEZCLA)
     y el tipo del nivel corrige (asalto/granadero -> asalto, explorador/tirador -> casco). Matón y esqueleto nunca. */
  var MEZCLA = Z.MEZCLA = {
    volskaya: [['tropa', .58], ['casco', .27], ['asalto', .15]],
    veyrn: [['tropa', .5], ['casco', .2], ['asalto', .26], ['guardia', .04]],
    _: [['tropa', .6], ['casco', .25], ['asalto', .15]]
  };
  /* opciones de mkSoldier del nivel que se respetan sobre la receta (los colores los pone la facción) */
  var OPC_MK = ['rank', 'face', 'hair', 'skin', 'scale', 'glove', 'tab', 'cuff', 'roll'];
  function receta(e, u, fac, of, seed) {
    var t = arma(u, e), k = (e.kind17 || (e.cqb && e.cqb.kind) || e.k8 || '') + '';
    if (of || t === 'pistola') return 'oficial';
    if (t === 'mg') return 'ametrallador';
    if (t === 'smg') return 'tommy';
    if (/assault|gren|naval|asalto|storm/.test(k)) return 'asalto';
    if (/scout|marksman|snip/.test(k) || e.snip) return 'casco';
    var L = MEZCLA[fac] || MEZCLA._, x = azar(seed * 1.37 + 5), acc = 0;
    for (var i = 0; i < L.length; i++) { acc += L[i][1]; if (x < acc) return L[i][0]; }
    return L[0][0];
  }
  /* el arma del bando: la clave de armas_3p que corresponde (o null si el arma ya es la del bando o no aplica, p. ej. el AT-18) */
  function bandoK(e, u, fac, tp) {
    var B = Z.armasBando && BANDO_ARMA[fac], k = B && B[tp], A3 = g.ARMAS3P; if (!k || !A3 || !A3.extra || !A3.EXTRA || !A3.EXTRA[k]) return null;
    var m = u.mR; for (var i = 0; i < m.children.length; i++) {
      var c = m.children[i], d = c.userData || {}; if (d.arma3p === k || d.arma3p === 'at18') return null;
      if (d.psKy > 1.05 || d.kyGeo > 1.05 || (c.scale.x > 0 && c.scale.y / c.scale.x > 1.1)) return null;      // AT-18 (VMG19 estirada): no es una ametralladora
    }
    if (e.cqb && /at18|at/.test(e.cqb.gun || '')) return null;
    return k;
  }
  /* cuelga el arma del bando en la mano derecha y apaga la del nivel (sus mallas opacas; fogonazo y contenedores siguen, y su
     marco copia el del arma nueva cada cuadro, así el fogonazo sale de la boca) */
  function armaBando(e, u, k) {
    var A3 = g.ARMAS3P, m = A3.crear(k); if (!m) return null;
    m.name = 'arma3p'; m.userData.psFac = k; m.userData.rl3p = 1; m.userData.rlOk = 1;
    var V = [], mr = u.mR;
    for (var i = 0; i < mr.children.length; i++) {
      var c = mr.children[i], d = c.userData || {};
      if (d.animPeine || d.spMano || d.spPie || c === u.dR1 || c === u.pR || d.psPis || d.psOtra || (d.arma3p === 'c96') || (d.arma3p === 'n14')) continue;
      if (d.arma3p || c.name === 'vgai_smg_lmg_slot' || c === e.rif || c === e.gun50 || c === e.gun || d.ma1909 || /rif|gun|smg|stv|bar|mg|lmg|wp/i.test(c.name || '')) V.push(c);
    }
    mr.add(m); var ch = mr.children; ch.splice(ch.indexOf(m), 1); ch.unshift(m);          // primera: ANIMSOLD la encuentra antes que la vieja
    u.psViejas = V; u.psFacK = 0; Z.armasB = (Z.armasB || {}); Z.armasB[k] = (Z.armasB[k] || 0) + 1;
    apagarViejas(u, m);
    return m;
  }
  function apagarViejas(u, gun) {
    var V = u.psViejas; if (!V) return;
    for (var i = 0; i < V.length; i++) {
      var c = V[i]; if (c.parent !== u.mR) continue;
      if (gun) { c.position.copy(gun.position); c.quaternion.copy(gun.quaternion); }
      c.traverse(function (q) { if (q.isMesh && q.visible && !(q.material && (q.material.transparent || q.material.blending > 1))) { q.visible = false; q.userData.psFacOc = 1; } });
    }
  }
  function vestir(e) {
    var s = e.g, u = s.userData, forma = u.psForma; u.psCola = 0;
    if (!s.parent || u.psOn || motivo(e, forma)) return;
    var fac = faccion(e, forma), mk = u.mkOpts || {}, of = e.kind17 === 'officer' || !!e.officer || (e.cqb && e.cqb.kind === 'officer') || !!mk.officer;
    var seed = 3 + Z.n * 7, o = { fac: fac, seed: seed };
    OPC_MK.forEach(function (k) { if (mk[k] != null) o[k] = mk[k]; });
    o.receta = receta(e, u, fac, of, seed); Z.recetas[o.receta] = (Z.recetas[o.receta] || 0) + 1;
    if (of) o.officer = true;
    var sk = g.SOLDPROC.vestir(s, o); if (!sk) { u.psNo = 'no se pudo vestir'; u.psNoT = Z.reloj; return; }
    var tp = arma(u, e), pis = tp === 'pistola' ? pistola(u, fac) : null;
    if (tp === 'pistola' && !pis) { u.psNo = 'sin pistola GLB'; u.psNoT = Z.reloj; return; }
    var fk = bandoK(e, u, fac, tp), fg = null;
    if (fk) { if (g.ARMAS3P.geo[fk]) fg = armaBando(e, u, fk); else { u.psFacK = fk; g.ARMAS3P.extra(fk); } }
    var st = g.ANIMSOLD.preparar(s, { semilla: 11 + Z.n * 13, tipo: tp, arma: pis || fg || undefined }); if (!st) return;
    if (pis) Z.pistolas = (Z.pistolas || 0) + 1;
    /* oficial: sable y vaina del GLB (con sus correas) colgados del cinturón a la izquierda; la funda de la pistola queda a la derecha */
    if (pis && o.receta === 'oficial' && Z.sable && g.ANIMSOLD.sable) { try { if (g.ANIMSOLD.sable(s, { tinte: 0x9a8070, tinteC: 0x8a6448 })) Z.sables = (Z.sables || 0) + 1; } catch (er) { Z.err = String(er && er.message || er); } }
    u.psBase = u.psBase0 = o.scale || 1;
    u.psOn = 1; u.psVest = 1; u.mraeNo = 1; u.psCh = u.ch; u.psSc = s.scale.x; e.ps = nuevoPs(e); Z.vestidos.push(s);
    Z.lista.push(e); Z.n++; if (forma === 'E') Z.enemigos++; else Z.aliados++;
  }
  setInterval(function () {
    if (Z.cola.length && g.FPSC && g.FPSC.enlazar && g.SOLDPROC && g.ANIMSOLD) {
      var c = Z.cola.splice(0);
      c.forEach(function (e) { try { if (e.hp > 0 && activo()) vestir(e); else e.g.userData.psCola = 0; } catch (er) { Z.err = String(er && er.message || er); e.g.userData.psCola = 0; } });
    }
    for (var i = Z.lista.length - 1; i >= 0; i--) { var q = Z.lista[i]; if (!q.g || !q.g.userData.psOn) Z.lista.splice(i, 1); }
    /* Battlefield (PC): los bots se animan hasta 260 m (el original cortaba la animación a 150 m) */
    try { if (bf() && g.CQ50 && g.CQ50.S && g.CQ50.S.lod1 < Z.bfLod1) g.CQ50.S.lod1 = Z.bfLod1; } catch (er) { }
  }, 120);
  function liberar(e) {
    var u = e && e.g && e.g.userData; if (!u || !u.psOn) return;
    try { g.ANIMSOLD.soltar(e.g); } catch (er) { Z.err = String(er && er.message || er); }
    u.psOn = 0; u.mraeNo = 0;
  }

  /* ---- eventos reales: disparo, muerte, bayoneta ---- */
  function tiroReal(e) { var ps = e.ps; ps.tiro = Z.reloj; ps.nTiro = (ps.nTiro || 0) + 1; if (ps.clip === 'calar' && Z.reloj - ps.calarT < 1) { ps.clip = null; ps.calarNo = Z.reloj; } }
  if (typeof g.shootSol === 'function') {
    var s0 = g.shootSol;
    g.shootSol = function (e, p) {
      var n0 = typeof ebul !== 'undefined' ? ebul.length : -1, r = s0.apply(this, arguments);
      try { if (dueno(e) && (n0 < 0 || ebul.length > n0)) tiroReal(e); } catch (er) { }
      return r;
    };
  }
  /* ---- tanda 12: el disparo sale de la boca del arma visible (no del pecho ni de la cámara) ----
     BOCA3P(soldado | entidad, out) -> Vector3 en mundo o null. Usa ANIMSOLD.boca si existe; si no, mide el arma: en su
     marco local toma el eje más largo y, de las dos puntas, la más lejana a la empuñadura (el origen); promedia el ánima. */
  var BV = null, BM = null, BI = null, BS = 0;
  function verArma(c) {
    var n = 0; c.traverse(function (m) { if (m.isMesh && m.visible && !(m.userData || {}).animPeine && !(m.material && (m.material.transparent || m.material.blending > 1))) n++; });
    if (!n) return 0; for (var q = c; q; q = q.parent) if (q.visible === false) return 0; return n;
  }
  function bocaLocal(c, n) {
    var d = c.userData; if (d.bocaL && d.bocaN === n) return d.bocaL;
    var T = g.THREE; if (!BV) { BV = new T.Vector3(); BM = new T.Matrix4(); BI = new T.Matrix4(); }
    c.updateMatrixWorld(true); BI.copy(c.matrixWorld).invert();
    var P = [], mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], k, i;
    c.traverse(function (m) {
      if (!m.isMesh || !m.visible || !m.geometry || (m.userData || {}).animPeine || /bayon|vaina|correa|sling|funda/i.test(m.name || '')) return;
      if (m.material && (m.material.transparent || m.material.blending > 1)) return;
      var pa = m.geometry.attributes.position; if (!pa) return; BM.multiplyMatrices(BI, m.matrixWorld);
      var st = Math.max(1, pa.count / 500 | 0);
      for (var i = 0; i < pa.count; i += st) { BV.fromBufferAttribute(pa, i).applyMatrix4(BM); P.push(BV.x, BV.y, BV.z); for (var k = 0; k < 3; k++) { var v = k ? (k > 1 ? BV.z : BV.y) : BV.x; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; } }
    });
    if (!P.length) return null;
    var ax = 0; for (k = 1; k < 3; k++) if (mx[k] - mn[k] > mx[ax] - mn[ax]) ax = k;
    var neg = Math.abs(mn[ax]) > Math.abs(mx[ax]), lim = (mx[ax] - mn[ax]) * .025, s = [0, 0, 0], c2 = 0;
    for (i = 0; i < P.length; i += 3) { var a = P[i + ax]; if (neg ? a < mn[ax] + lim : a > mx[ax] - lim) { s[0] += P[i]; s[1] += P[i + 1]; s[2] += P[i + 2]; c2++; } }
    var r = new T.Vector3(s[0] / c2, s[1] / c2, s[2] / c2); r.setComponent(ax, neg ? mn[ax] : mx[ax]);
    d.bocaL = r; d.bocaN = n; return r;
  }
  function armaVisible(s) {
    var u = s.userData, st = u.animsold, c, n;
    /* primero lo que cuelga de la mano (mR/mL): st.gun puede ser un arma terciada a la espalda */
    var R = [u.mR, u.mL]; for (var j = 0; j < R.length; j++) {
      var m = R[j]; if (!m) continue;
      for (var i = 0; i < m.children.length; i++) {
        c = m.children[i]; var d = c.userData || {};
        if (d.animPeine || d.spMano || d.spPie || d.sable || d.arma3p === 'sable' || c === u.dR1) continue;
        if ((n = verArma(c))) return [c, n];
      }
    }
    if (st && st.gun && st.gun.parent === u.mR && (n = verArma(st.gun))) return [st.gun, n];
    return null;
  }
  g.BOCA3P = function (ent, out) {
    var s = ent && (ent.isObject3D ? ent : ent.g); if (!s || !s.userData) return null;
    var T = g.THREE; out = out || new T.Vector3();
    try { if (g.ANIMSOLD && g.ANIMSOLD.boca && g.ANIMSOLD.boca(s, out)) { BS++; return out; } } catch (er) { }
    var A = armaVisible(s); if (!A) return null;
    var L = bocaLocal(A[0], A[1]); if (!L) return null;
    A[0].updateMatrixWorld(true); BS++; return A[0].localToWorld(out.copy(L));
  };
  /* boca de un objeto arma suelto (ametralladora montada, pieza): el hijo visible con mallas */
  g.BOCA3P.obj = function (c, out) {
    var n = c && verArma(c); if (!n) return null; var L = bocaLocal(c, n); if (!L) return null;
    c.updateMatrixWorld(true); BS++; return c.localToWorld((out || new g.THREE.Vector3()).copy(L));
  };
  /* ametralladora montada (mkMG08 / MG50): la Type 99 del bando si está puesta en el afuste, si no la boca de MG50 */
  g.BOCA3P.mg = function (M, out) {
    if (!M || !M.bar) return null; out = out || new g.THREE.Vector3();
    for (var i = 0; i < M.bar.children.length; i++) { var c = M.bar.children[i]; if (c.name === 'vgai_3p_type99_mg' && c.visible) return g.BOCA3P.obj(c, out); }
    if (M.muzzle && M.muzzle.isVector3) { M.bar.updateWorldMatrix(true, false); BS++; return M.bar.localToWorld(out.copy(M.muzzle)); }
    return null;
  };
  Z.bocas = function () { return BS; };
  /* disparo enemigo (AI33 shootSol -> eshoot): el proyectil nace en la boca y se reapunta al mismo punto; el fogonazo
     (burst) que shootSol dibuja después se corre lo mismo */
  var TIR = null, TD = null;
  if (typeof g.eshoot === 'function' && !g.eshoot.psB) {
    var es0 = g.eshoot;
    g.eshoot = function (o, d, dmg, spd, mat) {
      if (TIR && activo()) {
        try {
          var T = g.THREE, M = g.BOCA3P(TIR, new T.Vector3());
          if (M && M.distanceTo(o) < 2.5) {
            var a = TIR.a33, tp = a && a.T && a.T.p, D = tp ? Math.max(4, Math.hypot(tp.x - o.x, tp.z - o.z)) : 30;
            var A = o.clone().addScaledVector(d, D); TD = M.clone();
            d = A.sub(M).normalize(); o = M; Z.tirosBoca = (Z.tirosBoca || 0) + 1;
          }
        } catch (er) { }
      }
      return es0.call(this, o, d, dmg, spd, mat);
    };
    g.eshoot.psB = 1;
  }
  if (typeof g.burst === 'function' && !g.burst.psB) {
    var bu0 = g.burst;
    g.burst = function (x, y, z) { if (TD && TIR) { var A = Array.prototype.slice.call(arguments); A[0] = TD.x; A[1] = TD.y; A[2] = TD.z; TD = null; return bu0.apply(this, A); } return bu0.apply(this, arguments); };
    g.burst.psB = 1;
  }
  if (typeof g.shootSol === 'function') {
    var s1 = g.shootSol;
    g.shootSol = function (e, p) { var t0 = TIR; TIR = e; TD = null; try { return s1.apply(this, arguments); } finally { TIR = t0; TD = null; } };
  }
  /* ---- tanda 12: manos libres para servir una pieza (MG montada, cañón antitanque).
     PROCSOLD.manos(e, modo): 'mano' (normal), 'espalda' (el arma de la mano se oculta y una copia del mismo modelo va
     terciada en la espalda, sujeta al pecho) o 'nada' (sin arma a la vista). Sólo cambia visibilidades: el arma original
     sigue en mR y vuelve tal cual. ---- */
  function armasMano(u) {
    var L = [], m = u.mR; if (!m) return L;
    for (var i = 0; i < m.children.length; i++) {
      var c = m.children[i], d = c.userData || {};
      if (d.animPeine || d.spMano || d.spPie || d.psEsp || c === u.dR1 || c === u.pR) continue;
      if (d.psML || verArma(c)) L.push(c);
    }
    return L;
  }
  function tieneMalla(o) { var r = false; o.traverse(function (q) { if (q.isMesh && q.visible !== false) r = true; }); return r; }
  /* copia del arma de la mano terciada a la espalda. Se orienta en MUNDO (sirve igual para el esqueleto viejo y el nuevo, que
     tienen el pecho con otros ejes): boca arriba sobre el hombro derecho, 20° de la vertical, centrada 19 cm detrás del pecho */
  function terciar(u, src, e) {
    var T = g.THREE, ch = u.b || u.ch; if (!ch || !src) return null;   /* u.b (cadera) está en la escena en los dos esqueletos; u.ch del nuevo no */
    var cl = src.clone(true); cl.userData = { psEsp: 1 }; cl.visible = true;
    cl.traverse(function (q) { if (q.isMesh) { var hid = (q.userData || {}).psFacOc; q.visible = !hid && q.visible !== false; } });
    var ws = src.getWorldScale(new T.Vector3()), cs = ch.getWorldScale(new T.Vector3());
    cl.position.set(0, 0, 0); cl.quaternion.identity(); cl.scale.set(ws.x / cs.x, ws.y / cs.y, ws.z / cs.z); ch.add(cl); cl.updateMatrixWorld(true);
    var bl = bocaLocal(cl, 'esp'); if (!bl) { ch.remove(cl); return null; }
    var bb = new T.Box3(); cl.traverse(function (q) { if (q.isMesh && q.visible) bb.expandByObject(q); });
    var cw = bb.getCenter(new T.Vector3()), cLoc = cl.worldToLocal(cw.clone()), dl = bl.clone().sub(cLoc).normalize();
    var root = (e && e.g) || ch.parent, F = new T.Vector3(0, 0, 1).transformDirection(root.matrixWorld); F.y = 0; if (F.lengthSq() < 1e-6) F.set(0, 0, 1); F.normalize();
    var R = new T.Vector3(-F.z, 0, F.x), Dw = new T.Vector3(0, Math.cos(.35), 0).addScaledVector(R, Math.sin(.35)).normalize();
    var qc = cl.getWorldQuaternion(new T.Quaternion()), cur = dl.clone().applyQuaternion(qc);
    var qn = new T.Quaternion().setFromUnitVectors(cur, Dw).multiply(qc), qch = ch.getWorldQuaternion(new T.Quaternion()).invert();
    cl.quaternion.copy(qch.multiply(qn)); cl.updateMatrixWorld(true);
    /* largo real: el fusil terciado mide lo mismo que el de la mano (1,25 m; figura 1,92 u = 1,78 m), sea cual sea la escala heredada */
    root.updateMatrixWorld(true); var sk = root.getWorldScale(new T.Vector3()).y || 1;
    var a0 = cl.localToWorld(cLoc.clone()), a1 = cl.localToWorld(bl.clone()), L0 = a0.distanceTo(a1) * 2, Lw = 1.25 * 1.0787 * sk;
    if (L0 > 1e-3 && Math.abs(Lw / L0 - 1) > .05) { cl.scale.multiplyScalar(Lw / L0); cl.updateMatrixWorld(true); }
    bb.makeEmpty(); cl.traverse(function (q) { if (q.isMesh && q.visible) bb.expandByObject(q); }); bb.getCenter(cw);
    var want = root.getWorldPosition(new T.Vector3()).addScaledVector(F, -.17 * sk); want.y += 1.12 * sk;
    var a = ch.worldToLocal(want.clone()), b = ch.worldToLocal(cw.clone()); cl.position.add(a.sub(b)); cl.updateMatrixWorld(true);
    Z.espOk = (Z.espOk || 0) + 1; return cl;
  }
  Z.manos = function (e, modo) {
    var u = e && e.g && e.g.userData; if (!u || !u.mR) return;
    if ((u.psMano || 'mano') === modo) {
      /* sin copia terciada válida todavía (el fusil de facción llega después): se reintenta cada ~30 llamadas */
      if (modo !== 'espalda' || (u.psEsp && tieneMalla(u.psEsp)) || ((u.psEspR = (u.psEspR || 0) + 1) % 30)) return;
    }
    u.psMano = modo;
    var L = armasMano(u), i;
    if (modo === 'mano') {
      for (i = 0; i < L.length; i++) if (L[i].userData.psML) { L[i].visible = true; L[i].userData.psML = 0; }
      if (u.psEsp) u.psEsp.visible = false; return;
    }
    var src = null;
    /* fuente de la copia terciada: el arma de la mano que tenga mallas (no el contenedor vacío de vGAI), aunque ya esté oculta por nosotros */
    for (i = 0; i < L.length; i++) { if (!src && (L[i].visible !== false || L[i].userData.psML) && verArma(L[i]) && tieneMalla(L[i])) src = L[i]; if (L[i].visible !== false) { L[i].visible = false; L[i].userData.psML = 1; } }
    /* el que sirve la pieza ya tiene el fusil oculto por el juego (n.rif): se usa ese mismo modelo de facción */
    if (e.rif && e.rif.isObject3D && (!src || src.visible === false || !tieneMalla(src))) src = tieneMalla(e.rif) ? e.rif : src;
    if (modo === 'espalda') {
      if (u.psEsp && !tieneMalla(u.psEsp)) { if (u.psEsp.parent) u.psEsp.parent.remove(u.psEsp); u.psEsp = null; }
      if (!u.psEsp && src) { src.visible = true; try { u.psEsp = terciar(u, src, e); } catch (er) { Z.err = String(er && er.message || er); } src.visible = false; }
      if (u.psEsp) u.psEsp.visible = true;
    } else if (u.psEsp) u.psEsp.visible = false;
    Z.manosN = (Z.manosN || 0) + 1;
  };
  /* quién sirve una pieza: ametrallador en su afuste (MG50 lo marca mg50on; también el que la tiene asignada y está en
     el puesto) y la dotación antitanque del 17 en su pieza (apuntador = fusil a la espalda, cargador = sin fusil) */
  function modoManos(e) {
    if (e.dead17 || !(e.hp > 0)) return 'mano';
    if (e.mg50on) return 'nada';
    if (e.gat && e.gst === 'at') {
      var fuego = e.act === 'gcaim' || e.act === 'greload' || e.act === 'gsaim';
      if (e.gslot === 1) return 'nada';
      return fuego ? 'mano' : 'espalda';
    }
    if (e.gat && e.gslot === 1 && e.gB) return 'nada';
    return 'mano';
  }
  Z.manosTick = function () {
    try {
      if (typeof G17 !== 'undefined' && G17.on && G17.L) for (var i = 0; i < G17.L.length; i++) { var n = G17.L[i]; if (n.gat && n.gslot === 1 && n.gst === 'at') n.gB = 1; Z.manos(n, modoManos(n)); }
      if (typeof N17 !== 'undefined' && N17.all) for (i = 0; i < N17.all.length; i++) { var q = N17.all[i]; if (q.mg50on || (q.g && q.g.userData.psMano && q.g.userData.psMano !== 'mano')) Z.manos(q, modoManos(q)); }
    } catch (er) { Z.err = String(er && er.message || er); }
  };
  /* ---- primera persona: el arma se dibuja en la escena VM13 (cámara propia). La boca de ese modelo (R.fx, el grupo del
     fogonazo, o R.mz en R.gun) se proyecta a pantalla con la cámara VM y se devuelve el punto del mundo que cae en el mismo
     píxel a la misma profundidad: la bala, su fogonazo de mundo y la luz salen de ahí, no del pecho. ---- */
  var FV = null;
  g.BOCAFP = function (out) {
    try {
      if (typeof VM32 === 'undefined' || typeof VM13 === 'undefined' || !VM13.on || !VM13.cam || typeof cam === 'undefined') return null;
      var T = g.THREE; if (!FV) FV = new T.Vector3(); out = out || new T.Vector3();
      var C = VM13.cam; C.updateMatrixWorld(true);
      /* armas de nucleo_armas (V98, V22K, VMG19, C10/22 de VEYRN_FP y Eisenmark): ancla 'boca' visible en la escena VM13 */
      var bo = null, S = VM13.scene;
      if (S) for (var i = 0; i < S.children.length && !bo; i++) {
        var r0 = S.children[i]; if (!r0.visible) continue;
        r0.traverse(function (o) { if (bo || o.name !== 'boca') return; for (var q = o; q && q !== S; q = q.parent) if (!q.visible) return; bo = o; });
      }
      if (bo) { bo.updateMatrixWorld(true); bo.getWorldPosition(FV); }
      else {
        var R = VM32.R && VM32.R[VM32.key]; if (!R || !R.root || !R.root.visible || !R.gun) return null;
        R.root.updateMatrixWorld(true);
        if (R.fx && R.fx.parent) R.fx.getWorldPosition(FV); else if (R.mz) R.gun.localToWorld(FV.copy(R.mz)); else return null;
      }
      var dep = -FV.clone().applyMatrix4(C.matrixWorldInverse).z; if (!(dep > .02)) return null;
      FV.project(C); cam.updateMatrixWorld(true);
      out.set(FV.x, FV.y, .5).unproject(cam).sub(cam.position).normalize();
      var f = out.dot(cam.getWorldDirection(new T.Vector3())); if (f <= 0) return null;
      return out.multiplyScalar(dep / f).add(cam.position);
    } catch (er) { return null; }
  };
  var FIRE = 0, FM = null;
  if (typeof g.fire === 'function' && !g.fire.psB) {
    var fi0 = g.fire;
    g.fire = function () { FIRE = 1; FM = null; try { return fi0.apply(this, arguments); } finally { FIRE = 0; FM = null; } };
    g.fire.psB = 1;
  }
  if (typeof bullets !== 'undefined' && bullets && !bullets.psB) {
    bullets.psB = 1;
    bullets.push = function (b) {
      if (FIRE && b && b.m && b.v && activo()) {
        try {
          var T = g.THREE, M = g.BOCAFP(new T.Vector3());
          if (M && M.distanceTo(b.m.position) < 2.5) {
            var sp = b.v.length(), A = b.m.position.clone().addScaledVector(b.v.clone().normalize(), 60);
            b.v.copy(A.sub(M).normalize().multiplyScalar(sp));
            /* la bala es una barra de 0,7 m centrada en su posición: la cola queda en la boca, no detrás hacia la cámara */
            b.m.position.copy(M).addScaledVector(b.v, .36 / Math.max(1e-6, sp)); b.m.lookAt(b.m.position.clone().add(b.v)); FM = M;
            Z.tirosFP = (Z.tirosFP || 0) + 1;
          }
        } catch (er) { }
      }
      return Array.prototype.push.apply(this, arguments);
    };
  }
  if (typeof g.muzzleFX === 'function' && !g.muzzleFX.psB) {
    var mf0 = g.muzzleFX;
    g.muzzleFX = function (o, v, big) { if (FIRE && FM) { try { if (typeof mLight !== 'undefined') mLight.position.copy(FM); } catch (er) { } o = FM; } return mf0.call(this, o, v, big); };
    g.muzzleFX.psB = 1;
  }
  /* Battlefield (enemigos y aliados) avisa cada disparo a LOCO50.fired */
  if (g.LOCO50 && typeof g.LOCO50.fired === 'function') {
    var fr0 = g.LOCO50.fired;
    g.LOCO50.fired = function (e) { try { if (dueno(e) && bf()) tiroReal(e); } catch (er) { } return fr0.apply(this, arguments); };
  }
  if (typeof g.kill === 'function') {
    var k0 = g.kill;
    g.kill = function (e) { try { liberar(e); } catch (er) { } return k0.apply(this, arguments); };
  }
  if (typeof g.mkRag === 'function') {
    var r0 = g.mkRag;
    g.mkRag = function (e) { try { liberar(e); } catch (er) { } return r0.apply(this, arguments); };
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
    if (sta0) B.state = function (e) { if (!dueno(e)) return sta0.apply(this, arguments); var st = e.g.userData.animsold; return st.bayFija ? 'fixed' : e.ps.clip === 'calar' ? 'fixing' : 'sheathed'; };
    if (hb0) B.hasBayonet = function (e) { if (!dueno(e)) return hb0.apply(this, arguments); return e.g.userData.animsold.tipo === 'fusil'; };
    if (th0) B.thrust = function (e, target) {
      if (!dueno(e)) return th0.apply(this, arguments);
      var ps = e.ps, st = e.g.userData.animsold; if (MELEE[ps.clip]) return false;
      var tp = target && (target.g ? target.g.position : target.position || target), hit = false;
      if (tp && tp.x != null) { var p = e.g.position, d = hypot(tp.x - p.x, tp.z - p.z); hit = d <= 3.3; e.g.rotation.y = Math.atan2(tp.x - p.x, tp.z - p.z); }
      ps.clip = golpe(e, ps, st); ps.nuevo = 1;
      return hit;
    };
  }

  /* ---- estado de cada cuadro ---- */
  function recargaIA(e) { var a = e.a33, b = e.cqb; return (a && a.rel) || (b && b.rel) || 0; }
  function supIA(e) { var a = e.a33, b = e.cqb; if (a && a.sup > 1) return min(1, (a.sup - 1) / 1.5); if (b && b.sup > .5) return min(1, (b.sup - .5) / .7); return 0; }
  function clipEnCurso(e, ps) {
    if (!ps.clip) return null;
    if (ps.clip === ps.e && !ps.nuevo && g.ANIMSOLD.terminado(e.g)) { if (ps.clip === 'calar' && ps.cb) { try { ps.cb(e); } catch (er) { } ps.cb = null; } ps.clip = null; return null; }
    return ps.clip;
  }
  function comunes(e, ps, st, mov, crouch) {
    var tipo = st.tipo, nuevoTiro = (ps.nTiro || 0) !== (ps.nVisto || 0);
    ps.nVisto = ps.nTiro || 0;
    /* disparo de fusil: ciclo de cerrojo (corta la recarga; otro disparo durante el cerrojo lo reinicia) */
    if (nuevoTiro && tipo === 'fusil' && !mov && !crouch && (!ps.clip || ps.clip === 'cerrojo' || esRec(ps.clip))) { ps.clip = 'cerrojo'; ps.nuevo = 1; return 'cerrojo'; }
    if (nuevoTiro && esRec(ps.clip)) ps.clip = null;
    var c = clipEnCurso(e, ps); if (c) return c;
    /* recarga real de la IA, al ritmo de la IA */
    var rel = recargaIA(e);
    if (rel > 0 && ps.rel <= 0 && !mov) { ps.rel = rel; ps.relDur = rel; if (tipo !== 'mg' && !crouch) { ps.clip = recarga(e, ps, st); ps.nuevo = 1; return ps.clip; } }
    ps.rel = rel;
    return null;
  }
  function elegir(e, ps, st, mov, v, crouch) {
    var a = e.a33, R = Z.reloj, tipo = st.tipo;
    var c = comunes(e, ps, st, mov, crouch); if (c) return c;
    if (e.stun > 0 || (a && a.s === 'PANIC') || (e.cqb && e.cqb.fleeing)) return 'suprimido';
    var aim = e.aim > 0 || e.st === 'peek' || (a && a.ph === 'peek'), tiro = R - ps.tiro;
    if (mov) {
      if (crouch) return 'avance_agachado';
      if (st.bayFija) return v > 3.4 || (e.cqb && e.cqb.chgT > 0) ? 'carga' : 'avance_guardia';
      if (tipo !== 'fusil' && (aim || tiro < .5)) return tipo === 'mg' ? 'caminar_cadera' : 'caminar';
      return v > 2.6 ? 'trotar' : 'caminar';
    }
    if (crouch) return aim || tiro < .6 ? apuntado(e, ps, true) : 'agachado';
    if (tipo !== 'fusil' && tiro < .35) return 'disparo';
    if (aim || tiro < 1.2) return apuntado(e, ps, false);
    if (st.bayFija) return 'guardia';
    return 'idle';
  }
  /* aliados (npcAnim11): la acción que pide la IA del nivel; las que ANIMSOLD no tiene vuelven al animador original */
  var ACT_A = { idle: 1, walk: 1, run: 1, aim: 1, crouch: 1, crouchaim: 1, kneel: 1, fire: 1 };
  /* tanda 12: estados de la guarnición del 17 (ACT17 de v32_golfo) traducidos a los de ANIMSOLD. Antes se pausaba el
     soldado y ACT17 giraba los huesos con los ángulos del rig viejo: brazos viejos sobre el cuerpo nuevo. */
  var ACT_ALIAS = { gwatch: 'idle', gwalk: 'walk', gcrun: 'crouch', gcaim: 'crouchaim', gsaim: 'aim', gpeek: 'crouchaim', ghide: 'crouch',
    greload: 'crouch', ghit: 'idle', mgload: 'crouch', at_wait: 'crouch', binoc: 'idle', spoint: 'aim', sadv: 'idle', sret: 'run', scov: 'crouch', sfire: 'aim' };
  function actA(e) { var a = e.act; return !a ? 'idle' : ACT_A[a] ? a : ACT_ALIAS[a] || null; }
  Z.ACT_ALIAS = ACT_ALIAS;
  function elegirA(n, ps, st, mov, v) {
    var act = actA(n) || 'idle', tipo = st.tipo, R = Z.reloj, b = n.cqb;
    var crouch = act === 'crouch' || act === 'crouchaim' || act === 'kneel';
    var c = comunes(n, ps, st, mov, crouch && !mov); if (c) return c;
    if (b && b.fleeing) return mov ? 'trotar' : 'suprimido';
    var tiro = R - ps.tiro, aim = act === 'aim' || act === 'crouchaim' || act === 'fire' || tiro < 1.2;
    if (mov) {
      if (crouch) return 'avance_agachado';
      if (st.bayFija) return v > 3.4 || (b && b.chgT > 0) ? 'carga' : 'avance_guardia';
      if (tipo !== 'fusil' && aim) return tipo === 'mg' ? 'caminar_cadera' : 'caminar';
      return act === 'run' || v > 2.6 ? 'trotar' : 'caminar';
    }
    if (crouch) return aim ? apuntado(n, ps, true) : 'agachado';
    if (tipo !== 'fusil' && tiro < .35) return 'disparo';
    if (aim) return apuntado(n, ps, false);
    if (st.bayFija) return 'guardia';
    return 'idle';
  }
  /* ---- pistola (oficiales): enfundada sin amenaza; al aparecer la amenaza desenfunda (clip), apunta a una o dos manos
     según la semilla, dispara con o.tiro; sin amenaza por 8 s enfunda. El oficial da órdenes con la mano libre. ---- */
  function amenaza(e, forma, aim) {
    if (aim) return true; var a = e.a33, b = e.cqb;
    if (b && (b.tgt || b.sup > .3 || b.cv)) return true;
    if (a && a.s && !/^(IDLE|PATROL|GUARD|DEAD)$/.test(a.s)) return true;
    if (forma === 'A' && (e.tgt || (e.act && e.act !== 'idle' && e.act !== 'walk'))) return true;
    return false;
  }
  /* ---- sable (oficiales con sable): en el cuerpo a cuerpo (blanco a menos de 4,5 m) o al ordenar el asalto enfunda la
     pistola y desenvaina; con el sable en la mano avanza en guardia o corre con el sable alzado, tira tajos, estocadas y
     paradas al blanco cercano y arenga; sin necesidad por 6 s lo envaina y vuelve la lógica de la pistola. ---- */
  var SB_CLIP = { sable_desenvainar: 1, sable_envainar: 1, sable_tajo: 1, sable_estocada: 1, sable_parada: 1, sable_ordenar: 1 };
  function blanco(e, forma) {
    try {
      var b = e.cqb, t = b && b.tgt;
      if (forma === 'E') return b && t && t !== 'P' && t.g ? t.g.position : typeof TGP !== 'undefined' ? TGP : null;
      return t === 'P' ? P.g.position : t && t.g ? t.g.position : e.tgt && e.tgt.g ? e.tgt.g.position : null;
    } catch (er) { return null; }
  }
  function elegirS(e, ps, st, mov, v, crouch, forma) {
    if (!st.sab) return null;
    var R = Z.reloj, b = e.cqb, a = e.a33, p = e.g.position, tg = blanco(e, forma), d = tg ? hypot(tg.x - p.x, tg.z - p.z) : 99;
    var carga = !!(b && b.chgT > 0) || !!(a && a.s === 'ASSAULT'), want = !crouch && (d < 4.5 || carga);
    if (ps.clip && SB_CLIP[ps.clip]) { var c0 = clipEnCurso(e, ps); if (c0 && !(mov && c0 !== 'sable_desenvainar')) return c0; ps.clip = null; }
    if (want) ps.sT = R;
    if (!ps.sDraw) {
      if (!want) return null;
      if (ps.pDraw) { ps.pDraw = 0; if (!mov) { ps.clip = 'enfundar'; ps.nuevo = 1; return 'enfundar'; } }
      if (ps.clip === 'enfundar') { var c1 = clipEnCurso(e, ps); if (c1) return c1; }
      ps.sDraw = 1; ps.cargaV = 0; Z.sableUso = (Z.sableUso || 0) + 1;
      if (!mov || v < 2.6) { ps.clip = 'sable_desenvainar'; ps.nuevo = 1; return ps.clip; }
    }
    if (!want && R - (ps.sT || 0) > 6) { ps.sDraw = 0; ps.armT = -99; if (!mov) { ps.clip = 'sable_envainar'; ps.nuevo = 1; return ps.clip; } return null; }
    if (mov) return carga || v > 2.6 ? 'sable_carga' : 'sable_avance';
    /* al ordenar el asalto alza el sable y arenga (una vez por asalto) */
    if (carga && !ps.cargaV) { ps.cargaV = 1; ps.clip = 'sable_ordenar'; ps.nuevo = 1; return ps.clip; }
    if (!carga) ps.cargaV = 0;
    if (d < 2.3 && R - (ps.golT || -9) > 1.1 + ps.h * .8) {
      ps.golT = R; var r = azar(R * 5.3 + ps.h); ps.clip = r < .45 ? 'sable_tajo' : r < .8 ? 'sable_estocada' : 'sable_parada'; ps.nuevo = 1; Z.sableGolpes = (Z.sableGolpes || 0) + 1; return ps.clip;
    }
    if (R - (ps.ordT || -99) > 9 + ps.h * 6 && d > 4.5) { ps.ordT = R; ps.clip = 'sable_ordenar'; ps.nuevo = 1; return ps.clip; }
    return d > 4.5 && carga ? 'sable_alzado' : d > 6 ? 'sable_senalar' : 'sable_guardia';
  }
  function elegirP(e, ps, st, mov, v, crouch, forma, aim, of) {
    var R = Z.reloj, tiro = R - ps.tiro;
    if (amenaza(e, forma, aim) || tiro < 2) ps.armT = R;
    var drawn = R - (ps.armT == null ? -99 : ps.armT) < 8;
    if (ps.clip === 'desenfundar' || ps.clip === 'enfundar' || ps.clip === 'ordenar' || ps.clip === 'senalar') { var c0 = clipEnCurso(e, ps); if (c0 && !(c0 !== 'desenfundar' && mov)) return c0; ps.clip = null; }
    if (drawn && !ps.pDraw) { ps.pDraw = 1; if (!mov || v < 2.6) { ps.clip = 'desenfundar'; ps.nuevo = 1; return 'desenfundar'; } }
    if (!drawn && ps.pDraw) { ps.pDraw = 0; if (!mov) { ps.clip = 'enfundar'; ps.nuevo = 1; return 'enfundar'; } }
    if (mov) {
      if (crouch) return 'avance_agachado';
      if (!ps.pDraw) return 'paseo';
      if (aim || tiro < .6) return 'caminar_cadera';
      return v > 2.6 ? 'trotar' : 'caminar';
    }
    if (crouch) return aim || tiro < .6 ? 'apuntar_agachado' : 'agachado';
    if (!ps.pDraw) return 'idle';
    if (tiro < .4) return 'disparo';
    if (aim) return 'apuntar';
    /* órdenes: cada 9-15 s (según el soldado) el oficial arenga o señala, si no está apuntando */
    if (of && R - (ps.ordT || -99) > 9 + ps.h * 6 && R - ps.tiro > 3) { ps.ordT = R; ps.clip = azar(R * 3.1 + ps.h) < .6 ? 'ordenar' : 'senalar'; ps.nuevo = 1; return ps.clip; }
    return 'alerta';
  }

  /* ---- cobertura: lo que dice la IA (Battlefield b.cv; campaña AI33 a33.cov + e.st hide/peek; aliados e.cov) y la
     geometría del parapeto (caja del punto de cobertura u obstB cercana; si no hay, rayos cortos adelante y a los
     costados). alto y dist van en unidades del soldado; lado = costado libre (+1 izquierda del soldado, -1 derecha). ---- */
  var _sal = 0, _ray = null, _malla = null, _mallaT = -99, _v1 = null, _v2 = null;
  function cajaCerca(x, z, ox, oz) {
    if (typeof obstB === 'undefined' || !obstB || !obstB.length) return null; var best = null, bd = 1.8;
    for (var i = 0; i < obstB.length; i++) {
      var o = obstB[i]; if (o.hw === undefined || o.step || !(o.h >= .6)) continue;
      if (ox !== undefined && o.x === ox && o.z === oz) return o;
      var cx = max(o.x - o.hw, min(x, o.x + o.hw)), cz = max(o.z - o.hd, min(z, o.z + o.hd)), d = hypot(x - cx, z - cz);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  /* rayo del soldado (x,z) en la dirección (fx,fz) contra la caja: distancia de entrada o -1 */
  function rayoCaja(o, x, z, fx, fz) {
    var t0 = -1e9, t1 = 1e9, lo = [o.x - o.hw, o.z - o.hd], hi = [o.x + o.hw, o.z + o.hd], p = [x, z], f = [fx, fz];
    for (var k = 0; k < 2; k++) {
      if (Math.abs(f[k]) < 1e-6) { if (p[k] < lo[k] || p[k] > hi[k]) return -1; continue; }
      var a = (lo[k] - p[k]) / f[k], b = (hi[k] - p[k]) / f[k]; if (a > b) { var q = a; a = b; b = q; }
      t0 = max(t0, a); t1 = min(t1, b);
    }
    _sal = t1; return t1 >= max(0, t0) ? max(0, t0) : -1;
  }
  function mallasFijas() {
    if (Z.reloj - _mallaT < 6 && _malla) return _malla; _mallaT = Z.reloj; _malla = [];
    var sc = typeof scene !== 'undefined' ? scene : null; if (!sc) return _malla;
    for (var i = 0; i < sc.children.length; i++) {
      var c = sc.children[i]; if (c.userData && (c.userData.ch || c.userData.fpsc || c.userData.cqb)) continue;
      c.traverse(function (m) { if (m.isMesh && !m.isSkinnedMesh && m.visible && m.geometry && _malla.length < 1500) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); var r = m.geometry.boundingSphere.radius * (m.scale.x || 1); if (r > .4 && r < 30) _malla.push(m); } });
    }
    return _malla;
  }
  /* sin caja: tres rayos cortos (1,6 m) hacia adelante a ,5 / 1,0 / 1,55 m y dos a los costados a 1 m */
  function rayos(e, ps) {
    var T = g.THREE; if (!T) return null; if (!_ray) { _ray = new T.Raycaster(); _v1 = new T.Vector3(); _v2 = new T.Vector3(); }
    var p = e.g.position, ry = e.g.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry), L = mallasFijas(); if (!L.length) return null;
    _ray.far = 1.6; var h = 0, d = null, H = [.5, 1.0, 1.55];
    for (var i = 0; i < 3; i++) { _ray.set(_v1.set(p.x, p.y + H[i], p.z), _v2.set(fx, 0, fz)); var r = _ray.intersectObjects(L, false); if (r.length) { h = H[i] + .2; if (d == null || r[0].distance < d) d = r[0].distance; } }
    if (!h) return null;
    var lx = Math.cos(ry), lz = -Math.sin(ry), lado = 0;
    _ray.far = 1.2; _ray.set(_v1.set(p.x + fx * (d + .2), p.y + 1, p.z + fz * (d + .2)), _v2.set(lx, 0, lz)); var a = _ray.intersectObjects(L, false).length;
    _ray.set(_v1, _v2.set(-lx, 0, -lz)); var b2 = _ray.intersectObjects(L, false).length;
    lado = a && !b2 ? -1 : b2 && !a ? 1 : 0;
    return { h: h, d: d, lado: lado, ok: 1 };
  }
  function geoCob(e, ps, box, peekX, peekZ) {
    var p = e.g.position, ry = e.g.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry), lx = Math.cos(ry), lz = -Math.sin(ry), sc = e.g.scale.y || 1.2;
    var r = { alto: 0, dist: null, lado: 0 };
    if (box) {
      var t = rayoCaja(box, p.x, p.z, fx, fz), esp = t >= 0 ? _sal - t : -1;
      if (t < 0 || t > 2.5) { var cx = max(box.x - box.hw, min(p.x, box.x + box.hw)), cz = max(box.z - box.hd, min(p.z, box.z + box.hd)); t = hypot(p.x - cx, p.z - cz); esp = -1; }
      /* espesor del parapeto en la línea de mira (si el rayo no lo cruza, el lado menor de la caja) */
      if (!(esp > 0)) esp = 2 * min(box.hw, box.hd);
      r.alto = (box.h || 1) / sc; r.dist = t / sc; r.esp = esp / sc;
      if (peekX != null && hypot(peekX - p.x, peekZ - p.z) > .2) r.lado = (peekX - p.x) * lx + (peekZ - p.z) * lz > 0 ? 1 : -1;
      else {
        /* borde más cercano a cada lado (proyección de las esquinas sobre la izquierda del soldado) */
        var mn = 1e9, mx = -1e9, X = [box.x - box.hw, box.x + box.hw], Zs = [box.z - box.hd, box.z + box.hd];
        for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) { var q = (X[i] - p.x) * lx + (Zs[j] - p.z) * lz; mn = min(mn, q); mx = max(mx, q); }
        r.lado = mx < -mn ? 1 : -1;
      }
      /* borde libre: cuánto hay desde el soldado hasta la esquina del costado libre (sobre su izquierda, +) */
      var mn2 = 1e9, mx2 = -1e9, X2 = [box.x - box.hw, box.x + box.hw], Z2 = [box.z - box.hd, box.z + box.hd];
      for (var i2 = 0; i2 < 2; i2++) for (var j2 = 0; j2 < 2; j2++) { var q2 = (X2[i2] - p.x) * lx + (Z2[j2] - p.z) * lz; mn2 = min(mn2, q2); mx2 = max(mx2, q2); }
      r.borde = (r.lado > 0 ? mx2 : mn2) / sc;
      return r;
    }
    if (Z.reloj - (ps.rayT || -9) > .5) { ps.rayT = Z.reloj; ps.ray = rayos(e, ps); Z.rayos = (Z.rayos || 0) + 1; }
    if (!ps.ray) return null;
    r.alto = ps.ray.h / sc; r.dist = ps.ray.d / sc; r.lado = ps.ray.lado; return r;
  }
  /* {modo:'oculto'|'asomado', alto, dist, lado} o null */
  function cobertura(e, ps, forma, mov) {
    if (mov) return null; var p = e.g.position, b = e.cqb, a = e.a33, modo = null, box = null, px = null, pz = null;
    if (b && b.cv && b.cv.p && b.cv.st !== 'go') { modo = b.cv.st === 'peek' ? 'asomado' : 'oculto'; box = b.cv.p.box || cajaCerca(b.cv.p.x, b.cv.p.z); if (b.cv.p.hi) { px = b.cv.p.px; pz = b.cv.p.pz; } }
    else if (a && a.cov && (e.st === 'hide' || e.st === 'peek' || e.st === 'cover' || a.ph) && hypot(p.x - a.cov.x, p.z - a.cov.z) < 1.6) {
      modo = e.st === 'peek' || a.ph === 'peek' ? 'asomado' : 'oculto'; box = cajaCerca(a.cov.x, a.cov.z, a.cov.ox, a.cov.oz); if (a.cov.px !== undefined && modo === 'asomado') { px = a.cov.px; pz = a.cov.pz; }
    }
    else if (forma === 'A' && e.cov && e.cov.length === 2 && hypot(p.x - e.cov[0], p.z - e.cov[1]) < 1.4) {
      modo = /^(aim|crouchaim|fire)$/.test(actA(e) || '') ? 'asomado' : 'oculto'; box = cajaCerca(e.cov[0], e.cov[1]);
    }
    if (!modo) return null;
    var G = geoCob(e, ps, box, px, pz); if (!G || !(G.alto > .4)) return null;
    G.modo = modo; return G;
  }
  /* estado de cobertura para el arma: oculto (bajo/alto, a ciegas si la IA tira escondida), asomado (arriba o al costado,
     tiro con o.tiro), ametralladora apoyada en el borde, recarga a cubierto */
  function elegirCob(e, ps, st, C) {
    var R = Z.reloj, tiro = R - ps.tiro, hi = C.alto >= 1.3, k = st.tipo, c = ps.clip;
    if (c && esRec(c)) {
      var rc = k === 'mg' && !hi ? 'mg_apoyo_recarga' : 'recarga_cubierto';
      if (c !== rc && (c !== 'recarga_cubierto' || rc !== 'mg_apoyo_recarga')) { if (c.indexOf('cubierto') < 0 && c.indexOf('apoyo') < 0) { ps.clip = rc; ps.nuevo = 1; return rc; } }
      if (clipEnCurso(e, ps)) return ps.clip;
    }
    if (c === 'cerrojo') ps.clip = null;
    if (C.modo === 'oculto') {
      /* la IA disparó estando oculta: tiro a ciegas (el arma por encima o por el costado) */
      if (tiro < 1.1) return hi ? 'ciego_lado' : 'ciego_arriba';
      return hi ? 'cubierto_alto' : 'cubierto_bajo';
    }
    if (k === 'mg' && !hi) return tiro < .6 ? 'mg_apoyo_disparo' : 'mg_apoyo';
    if (hi) return tiro < 3 ? 'disparo_lado' : 'asomar_lado';
    return tiro < 3 ? 'disparo_arriba' : 'asomar_arriba';
  }
  /* el nivel y otros módulos siguen equipando la figura después de vestirla (mangas y parches por articulación, un
     segundo modelo de arma en la mano): todo lo opaco que no es de la malla procedural se oculta. Se conservan el
     casco GW, la sombra, el arma de ANIMSOLD (GLB o procedural), lo transparente (fogonazo) y los accesorios. */
  function limpiar(e) {
    var s = e.g, u = s.userData, n = 0, st = u.animsold, gun = st && st.gun;
    s.traverse(function (c) {
      if (!c.isMesh || c.isSkinnedMesh || !c.visible) return;
      if (c.parent === s && Math.abs(c.rotation.x + 1.5708) < .01) return;
      if (c.name === 'arma3p' || c.name === 'casco_gw' || c.userData.cascoGW || c.userData.cgw) return;
      var m = c.material; if (m && (m.transparent || m.blending > 1)) return;
      for (var q = c; q && q !== s; q = q.parent) if (q.userData.animPeine || q === gun) return;
      c.visible = false; c.userData.psOc = 1; n++;
    });
    Z.ocultos = (Z.ocultos || 0) + n;
    /* arma del bando que no estaba cargada al vestir: se cambia ahora */
    if (u.psFacK && g.ARMAS3P && g.ARMAS3P.geo[u.psFacK] && st && g.ANIMSOLD.rearmar) { var fg = armaBando(e, u, u.psFacK); if (fg) g.ANIMSOLD.rearmar(s, fg); }
    /* tamaño real del arma en la mano procedural (otros animadores la dejan en su escala propia, p. ej. LOCO50 ,72) */
    escArma(u);
  }
  /* cada cuadro (barato): un arma nueva (reaparición) o reescalada por otro módulo vuelve a su largo real */
  function escArma(u) {
    var st = u.animsold, gun = st && st.gun, A3 = g.ARMAS3P, k = gun && gun.userData.arma3p;
    if (u.psViejas) apagarViejas(u, gun);
    if (k && A3 && A3.REALSP && A3.REALSP[k]) {
      /* armas estiradas a lo largo (el AT-18 de Battlefield es la VMG19 ×1,3): el estiramiento se hornea una vez en la geometría
         (A3.estirar) y la escala queda pareja; ya no depende de que otro módulo conserve scale.y ni de psKy */
      var ud = gun.userData;
      if (!ud.kyGeo) {
        var r = gun.scale.x > 0 ? gun.scale.y / gun.scale.x : 1, ky = r > 1.1 ? r : (ud.psKy > 1.05 ? ud.psKy : 0);
        if (ky && A3.estirar) {
          if (st.cg) { st.cg.mesh.geometry = st.cg.full; if (st.cg.prop.parent) st.cg.prop.parent.remove(st.cg.prop); st.cg = null; }
          if (A3.estirar(gun, ky)) { ud.kyGeo = ky; Z.estiradas = (Z.estiradas || 0) + 1; gun.scale.y = gun.scale.x; if (g.ANIMSOLD.rearmar) g.ANIMSOLD.rearmar(st.sold, gun); }
        }
        else if (ky) ud.kyGeo = 0;
      }
      var sc = A3.REALSP[k] / (1.2 * (u.spVarEsc || 1) * (u.psBase || 1)), ky2 = ud.kyGeo ? 1 : (ud.psKy > 1.05 ? ud.psKy : 1);
      if (Math.abs(gun.scale.x - sc) > 1e-3 || Math.abs(gun.scale.y - sc * ky2) > 1e-3) { gun.scale.set(sc, sc * ky2, sc); ud.rlOk = 1; Z.escalas = (Z.escalas || 0) + 1; }
    } else if (gun && gun.userData.ma1909 && A3 && A3.escala) {
      /* carabina Ma. 1909 (procedural de v50): a su largo real, 1,086 m */
      var e9 = A3.escala(1.796, 1.086), s9 = e9 && e9 / (1.2 * (u.spVarEsc || 1) * (u.psBase || 1));
      if (s9 && Math.abs(gun.scale.x - s9) > 1e-3) { gun.scale.setScalar(s9); Z.escalas = (Z.escalas || 0) + 1; }
    }
  }
  /* giro de la raíz (tanda 9). Medido cuadro a cuadro en Battlefield: la IA corrige el rumbo con saltos chicos que cambian de
     signo de un cuadro al siguiente (el cuerpo entero «tiembla» de costado). Filtro de juego muerto: el rumbo visible sigue al
     de la IA sólo cuando se aparta más de Z.yawBanda (2°) y adentro converge despacio; sin retraso en los giros de verdad
     (a lo sumo 2°). Contadores de inversiones de giro, en bruto y visibles, en informe().yaw */
  var wrapA = function (a) { return a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI; };
  function yawRaiz(e, ps, dt) {
    var r = e.g.rotation.y;
    if (ps.yR == null) { ps.yR = ps.yV = r; return; }
    ps.yR = r;
    var yv = ps.yV;
    if (Z.yawSuave) { var dv = wrapA(r - yv), B = Z.yawBanda; if (abs(dv) > 1.0) yv = r; else if (abs(dv) > B) yv = r - (dv > 0 ? B : -B); else yv += dv * min(1, dt * 1.5); }
    else yv = r;
    /* cargador de la Yunta: se dibuja de costado hacia el arma de su tirador (rumbo del tirador), sólo en la pantalla */
    var yw = ps.yYawW || 0; if (yw > .001 && ps.yYawT != null) yv += wrapA(ps.yYawT - yv) * yw;
    ps.yV = yv;
    /* el rumbo filtrado sólo se dibuja: antes del próximo cuadro de la IA se devuelve el suyo (si la IA parte de rotation.y
       para girar, filtrarlo de verdad la hacía pelear contra el filtro: medido, 61 % de cuadros con inversión) */
    if ((Z.yawSuave || yw > .001) && yv !== r) { e.g.rotation.y = yv; ps.yVis = yv; YAWL.push(e); }
  }
  var YAWL = [];
  /* medida por cuadro dibujado (no por llamada: animE puede correr varias veces en un cuadro): inversiones del giro y
     segunda diferencia media, del rumbo de la IA (bruto) y del dibujado (visible) */
  function yawMedir() {
    var Y = Z.yawM || (Z.yawM = { n: 0, raw: 0, vis: 0, sRaw: 0, sVis: 0 }), L = Z.lista;
    for (var i = 0; i < L.length; i++) {
      var e = L[i], ps = e.ps; if (!ps || ps.yR == null || !(e.hp > 0)) continue;
      var vis = e.g.rotation.y, raw = vis === ps.yVis ? ps.yR : vis;
      if (ps.mR0 != null) {
        var dr = wrapA(raw - ps.mR0), dv = wrapA(vis - ps.mV0);
        if (ps.mDR != null) { Y.n++; if (abs(dr) > .002 && abs(ps.mDR) > .002 && dr * ps.mDR < 0) Y.raw++; if (abs(dv) > .002 && abs(ps.mDV) > .002 && dv * ps.mDV < 0) Y.vis++; Y.sRaw += abs(dr - ps.mDR); Y.sVis += abs(dv - ps.mDV); }
        ps.mDR = dr; ps.mDV = dv;
      }
      ps.mR0 = raw; ps.mV0 = vis;
    }
  }
  function yawDevolver() {
    try { yawMedir(); } catch (er) { }
    for (var i = 0; i < YAWL.length; i++) { var e = YAWL[i], ps = e.ps; if (ps && e.g && e.g.rotation.y === ps.yVis) e.g.rotation.y = ps.yR; }
    YAWL.length = 0;
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(yawDevolver);
  }
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(yawDevolver);
  var abs = Math.abs;
  /* ---- tanda 10: la Yunta y la doctrina (recursos/doctrina, de la IA de combate) ----
     Se lee lo que la doctrina deja en cada soldado y se elige la animación; ANIMSOLD no decide nada de la IA.
       e.yunta = { par, st: 'fuego'|'cinta'|'canon'|'busca'|'espera', calor, rol?: 'tirador'|'cargador', caja?, post? }
       estados: e.doc = { psi, mov, gesto, aviso, herido } (también se aceptan e.psi, e.mov, e.gesto, e.aviso, e.herido sueltos)
         psi: 'sereno'|'alerta'|'nervioso'|'bajo_fuego'|'asustado'|'resuelto'|'exhausto'|'desmoralizado'|'heroico'
         mov: 'cauteloso'|'descanso'|'reorganizacion'; gesto: 'adelante'|'abajo'|'ami'|'alto'|'silbato'|'conmigo' (o {k, n})
         aviso: { dir: Vector3|{x,z} hacia donde, compa: soldado, n }; herido: soldado al que protege
     Sin módulo de doctrina (todavía no llegó): Z.yuntaAuto arma la Yunta sola, el ametrallador y el fusilero de su bando
     más cercano quietos a menos de Z.yuntaDist; el cañón se calienta con los tiros reales. */
  var PSI_A = { nervioso: 'nervioso', bajo_fuego: 'nervioso', bajoFuego: 'nervioso', asustado: 'asustado', desmoralizado: 'asustado', exhausto: 'exhausto', heroico: 'heroico', resuelto: 'heroico' };
  var GESTO = { adelante: 'senal_adelante', abajo: 'senal_abajo', ami: 'senal_ami', a_mi: 'senal_ami', alto: 'senal_alto', silbato: 'silbato', conmigo: 'conmigo' };
  var YT_CLIP = { yt_cinta: 1, yt_canon: 1, yc_cinta: 1, yc_canon: 1, yc_palmea: 1, avisar: 1, senal_adelante: 1, senal_abajo: 1, senal_ami: 1, senal_alto: 1, silbato: 1, conmigo: 1 };
  /* contrato de recursos/doctrina (docs/VOLSKAYA_DOCTRINA.md, sección técnica): e.dc = unidad (est = estado psicológico,
     ord = orden en curso: proteger_heridos con suj), e.dcMov = marcha|carrera|cauteloso|agachado|tendido|arrastre|retroceso|reorg|descanso,
     e.yunta = { rol: 'ametrallador'|'cargador', par, st, calor 0..12, cinta, reserva, juntos } */
  var MOV_D = { cauteloso: 'cauteloso', reorg: 'reorganizacion', reorganizacion: 'reorganizacion', descanso: 'descanso' };
  function docDe(e) {
    var d = e.dc || e.doc || null, r = Z._doc || (Z._doc = {});
    r.psi = (d && (d.est || d.psi)) || e.psi || null; r.mov = MOV_D[e.dcMov || (d && d.mov) || ''] || null;
    r.gesto = (d && d.gesto) || e.gesto || null; r.aviso = (d && d.avisoA) || e.aviso || null;
    var od = d && d.ord; r.herido = od && od.id === 'proteger_heridos' && !od.fin && od.suj && od.suj !== d && od.suj.ent ? od.suj.ent : (e.herido || null);
    if (d || e.yunta || e.dcMov) Z.docVisto = 1;
    return r;
  }
  function soldDe(x) { return x && x.g && x.g.userData && x.g.userData.animsold && x.hp > 0 ? x : null; }
  function vivo(x) { return x && x.hp > 0 && x.g && x.g.visible; }
  /* Yunta sin doctrina: pareja por cercanía (una vez por segundo) */
  function yuntaAuto(e, st, mov) {
    var ps = e.ps, R = Z.reloj;
    if (ps.yaT != null && R - ps.yaT < 1) return ps.yaP || null; ps.yaT = R; ps.yaP = null;
    if (mov || !(e.hp > 0) || st.at) return null;                // el AT-18 tira solo (no lleva cargador de yunta)
    var p = e.g.position, best = null, bd = Z.yuntaDist, fac = e.g.userData.psFac0 || e.g.userData.spOpc && e.g.userData.spOpc.fac;
    for (var i = 0; i < Z.lista.length; i++) {
      var q = Z.lista[i]; if (q === e || !vivo(q) || !q.ps || !q.g.userData.psOn) continue; var sq = q.g.userData.animsold; if (!sq) continue;
      var f2 = q.g.userData.spOpc && q.g.userData.spOpc.fac; if (fac && f2 && f2 !== fac) continue;
      if (sq.at || (st.tipo === 'mg') === (sq.tipo === 'mg')) continue;
      if (hypot(q.vx || 0, q.vz || 0) > .45) continue;
      var d = hypot(q.g.position.x - p.x, q.g.position.z - p.z); if (d < bd) { bd = d; best = q; }
    }
    ps.yaP = best; return best;
  }
  function yuntaDe(e, st, mov, D) {
    var y = e.yunta;
    if (y && y.par) {
      var q = soldDe(y.par); if (!q) return null; var rol = y.rol === 'ametrallador' || y.rol === 'tirador' ? 'tirador' : y.rol === 'cargador' ? 'cargador' : st.tipo === 'mg' ? 'tirador' : 'cargador';
      if (rol === 'tirador' && st.tipo !== 'mg') return null;
      /* busca: el cargador vuelve con la caja cuando se acerca a su tirador (la doctrina no lo expone) */
      var ps = e.ps, dq = hypot(q.g.position.x - e.g.position.x, q.g.position.z - e.g.position.z), caja = !!y.caja;
      if (y.st === 'busca' && rol === 'cargador') { if (ps.yDq != null && dq < ps.yDq - .01) ps.yVuelve = 1; else if (ps.yDq != null && dq > ps.yDq + .01) ps.yVuelve = 0; ps.yDq = dq; caja = caja || !!ps.yVuelve; } else { ps.yDq = null; ps.yVuelve = 0; }
      if (y.juntos === 0 && y.st !== 'busca' && rol === 'cargador') return null;
      return { par: q, st: y.st || 'espera', calor: y.calor || 0, rol: rol, caja: caja, post: y.post || null, auto: 0 };
    }
    if (!Z.yuntaAuto || Z.docVisto || st.tipo === 'pistola') return null;
    var q2 = yuntaAuto(e, st, mov); if (!q2) return null;
    var rol = st.tipo === 'mg' ? 'tirador' : 'cargador', tir = rol === 'tirador' ? e : q2, pt = tir.ps;
    /* calor del cañón: ,045 por disparo real, se enfría ,06/s; a 1 (unos 22 tiros seguidos) y en pausa, cambio de cañón */
    var R = Z.reloj; if (pt.cT == null) pt.cT = R; pt.calor = max(0, (pt.calor || 0) - (R - pt.cT) * .06); pt.cT = R;
    var nt = pt.nTiro || 0; if (pt.cN == null) pt.cN = nt; pt.calor += (nt - pt.cN) * .045; pt.cN = nt;
    var s2 = 'espera'; if (R - (pt.tiro || -9) < 1.6) s2 = 'fuego';
    if (pt.rel > 0) s2 = 'cinta';
    if (pt.calor > 1 && R - (pt.tiro || -9) > .8) s2 = 'canon';
    return { par: q2, st: s2, calor: pt.calor, rol: rol, caja: false, post: null, auto: 1 };
  }
  /* estado de la Yunta para este soldado (o null si no corresponde) */
  function elegirY(e, ps, st, mov, C, Y, crouch) {
    var R = Z.reloj, tiro = R - ps.tiro, q = Y.par, dq = hypot(q.g.position.x - e.g.position.x, q.g.position.z - e.g.position.z);
    if (Y.rol === 'tirador') {
      if (mov) return null;
      if (Y.st === 'canon' && Y.auto) { if (ps.clip !== 'yt_canon') { ps.clip = 'yt_canon'; ps.nuevo = 1; ps.calor = 0; Z.yCanon = (Z.yCanon || 0) + 1; } }
      else if (Y.st === 'canon' && !Y.auto && ps.clip !== 'yt_canon' && ps.yS !== 'canon') { ps.clip = 'yt_canon'; ps.nuevo = 1; Z.yCanon = (Z.yCanon || 0) + 1; }
      if (Y.st === 'cinta' && ps.clip !== 'yt_cinta' && ps.yS !== 'cinta') { ps.clip = 'yt_cinta'; ps.nuevo = 1; Z.yCinta = (Z.yCinta || 0) + 1; }
      ps.yS = Y.st;
      if (ps.clip === 'yt_cinta' || ps.clip === 'yt_canon') { var c = clipEnCurso(e, ps); if (c) return c; }
      if (Y.st === 'fuego' || tiro < 1.6) {
        if (ps.yAlT == null || R - ps.yUlt > 4) ps.yAlT = R; ps.yUlt = R;
        return R - ps.yAlT < .55 ? 'yt_alerta' : 'yt_fuego';
      }
      return 'yt_vigila';
    }
    /* cargador: al lado del tirador (no más lejos que Z.yuntaDist), o yendo y viniendo con la munición */
    if (Y.st === 'busca') return mov ? (Y.caja ? 'yc_vuelve' : 'yc_busca') : null;
    if (mov || dq > Z.yuntaDist + .3 || tiro < 2.5) return null;
    if (Y.auto) {
      /* sin doctrina, sólo si de verdad está a la izquierda del tirador (en su marco: x de ,3 a 1,7, a menos de ,9 adelante o atrás) */
      var yq = q.g.rotation.y, dx = e.g.position.x - q.g.position.x, dz = e.g.position.z - q.g.position.z, lx = dx * Math.cos(yq) - dz * Math.sin(yq), lz = dx * Math.sin(yq) + dz * Math.cos(yq);
      if (lx < .3 || abs(lz) > .9) return null;
    }
    var pq = q.ps || {};
    if (Y.st === 'cinta' && ps.clip !== 'yc_cinta' && ps.yS !== 'cinta') { ps.clip = 'yc_cinta'; ps.nuevo = 1; }
    if (Y.st === 'canon' && ps.clip !== 'yc_canon' && ps.yS !== 'canon') { ps.clip = 'yc_canon'; ps.nuevo = 1; }
    ps.yS = Y.st;
    if (ps.clip && YT_CLIP[ps.clip]) { var c2 = clipEnCurso(e, ps); if (c2) return c2; }
    if (supIA(e) > .6) return 'yc_agacha';
    /* palmada cada tanto cuando el tirador deja de tirar */
    if (Y.st !== 'fuego' && pq.yUlt != null && R - pq.yUlt > .5 && R - pq.yUlt < 1.2 && R - (ps.palT || -99) > 12) { ps.palT = R; ps.clip = 'yc_palmea'; ps.nuevo = 1; return 'yc_palmea'; }
    return Y.st === 'fuego' || (pq.e === 'yt_fuego') ? 'yc_alimenta' : 'yc_vigila';
  }
  /* doctrina: paso, descanso, reorganización, exhausto, gestos, aviso, herido (devuelve el estado o null) */
  function elegirD(e, ps, st, mov, v, crouch, D, C) {
    var R = Z.reloj;
    var g0 = D.gesto, gk = g0 && (typeof g0 === 'string' ? g0 : g0.k), gn = g0 && typeof g0 === 'object' ? g0.n || g0.t || 0 : gk;
    if (gk && GESTO[gk] && gn !== ps.gestoN) { ps.gestoN = gn; if (!crouch && v < 1.5) { ps.clip = GESTO[gk]; ps.nuevo = 1; Z.gestos = (Z.gestos || 0) + 1; } }
    else if (!gk) ps.gestoN = null;
    var av = D.aviso, an = av && (av.n || av.t || 1);
    if (av && an !== ps.avisoN) { ps.avisoN = an; if (!mov && !crouch) { ps.clip = 'avisar'; ps.nuevo = 1; ps.avDir = av.dir || null; ps.avCompa = av.compa || null; Z.avisos = (Z.avisos || 0) + 1; } }
    if (ps.clip && YT_CLIP[ps.clip] && ps.clip.charAt(0) !== 'y') { var c = clipEnCurso(e, ps); if (c) return c; }
    if (C) return null;
    if (mov) {
      if (crouch) return null;
      if (D.mov === 'cauteloso' && v < 2) return 'paso_cauteloso';
      if (D.mov === 'reorganizacion' && v > 1.6) return 'reorganizacion';
      return null;
    }
    if (D.herido && vivo(D.herido)) return 'proteger_herido';
    var amen = R - ps.tiro < 3 || supIA(e) > .2 || e.aim > 0;
    if (!amen && D.mov === 'descanso') return 'descanso';
    if (!amen && D.psi === 'exhausto') return 'exhausto';
    return null;
  }
  /* rumbo local (rad, + a la izquierda del soldado) hacia un punto del mundo */
  function rumboLocal(e, x, z) { var yw = e.g.rotation.y, dx = x - e.g.position.x, dz = z - e.g.position.z; return wrapA(Math.atan2(dx, dz) - yw); }
  /* ---- tanda 11: obstáculos bajos en la marcha (cajas, sacos, parapetos, vallas de obstB hasta ~1,1 m) ----
     Cada 0,1 s se mira adelante en el sentido de la marcha (punto a la altura de la rodilla y del pecho, a 0,55 m): si hay una caja
     que llega al suelo, de 0,25 a 1,15 m de alto, de hasta 1,6 m de espesor y del otro lado hay lugar libre, el soldado la salta
     (hasta 0,62 m a una mano) o la trepa apoyando la mano. Una caída de más de 0,4 m al caminar es «bajar». La raíz va por la
     curva de ANIMSOLD.saltoArco (sin teletransporte): la IA de Battlefield (conquista) no mueve al bot mientras dura (b.psSalto).
     Trabado: intenta avanzar (> 0,6 m/s) y en 1,5 s no se movió ni un cuarto de lo pedido -> salta si puede o rodea de costado. */
  Z.saltos = true; Z.salto = { valla: 0, apoyo: 0, bajar: 0, trabas: 0, rodeos: 0, liberados: 0 };
  var _sa = [0, 0];
  function cajaEn(x, z, y, mg) {
    if (typeof obstB === 'undefined') return null; var best = null;
    for (var i = 0; i < obstB.length; i++) { var o = obstB[i]; if (!o || o.po) continue; if (abs(x - o.x) > (o.hw || 0) + mg || abs(z - o.z) > (o.hd || 0) + mg) continue; var y0 = o.y0 || 0; if (o.h !== undefined && (o.h < y + .25 || y0 > y + 1.7)) continue; if (!best || o.h > best.h) best = o; }
    return best;
  }
  function tramo(o, x, z, ux, uz) {
    /* distancias de entrada y salida de la caja (en xz) a lo largo de u desde (x, z) */
    var t0 = -1e9, t1 = 1e9, ax = [[x, ux, o.x - o.hw, o.x + o.hw], [z, uz, o.z - o.hd, o.z + o.hd]];
    for (var k = 0; k < 2; k++) { var q = ax[k]; if (abs(q[1]) < 1e-6) { if (q[0] < q[2] || q[0] > q[3]) return null; continue; } var a = (q[2] - q[0]) / q[1], b = (q[3] - q[0]) / q[1]; if (a > b) { var tt = a; a = b; b = tt; } t0 = max(t0, a); t1 = min(t1, b); }
    return t1 > t0 ? [t0, t1] : null;
  }
  function saltable(e, p, ux, uz, alc) {
    var y = p.y, o = null, q;
    for (var d = .3; d <= alc && !o; d += .15) { q = cajaEn(p.x + ux * d, p.z + uz * d, y, .05); if (q && (q.y0 || 0) <= y + .3) o = q; }
    if (!o || o.step || o.under) return null;
    var hh = o.h - y; if (!(hh > .25 && hh <= 1.15)) return hh > 1.15 ? { alto: 1 } : null;
    var tr = tramo(o, p.x, p.z, ux, uz); if (!tr || tr[0] < 0 || tr[1] - tr[0] > 2.1) return null;
    var dl = tr[1] + .5, lx = p.x + ux * dl, lz = p.z + uz * dl, ob = cajaEn(lx, lz, y, .3);
    if (ob && ob.h > y + .45) return null;                          // del otro lado no hay lugar
    return { k: hh <= .62 && tr[1] - tr[0] < 1 ? 'salto_valla' : 'salto_apoyo', H: hh, L: dl, borde: tr[0], o: o };
  }
  Z._saltable = function (e, ux, uz, alc) { return saltable(e, e.g.position, ux, uz, alc); };
  function saltoIni(e, ps, J, ux, uz, y0) {
    var p = e.g.position, A = g.ANIMSOLD, S = A.SALTO[J.k];
    ps.salto = { k: J.k, t: 0, dur: S.dur * (J.k === 'bajar' ? 1 : .85 + J.H * .35), x0: p.x, z0: p.z, y0: y0 != null ? y0 : p.y, ux: ux, uz: uz, L: J.L, H: J.H, borde: J.borde || .35 };
    ps.nuevo = 1; e.psSalto = ps.salto; if (e.cqb) e.cqb.psSalto = ps.salto;
    Z.salto[J.k === 'salto_valla' ? 'valla' : J.k === 'salto_apoyo' ? 'apoyo' : 'bajar']++;
  }
  function obstaculos(e, ps, st, dt, vx, vz, v) {
    var p = e.g.position, J = ps.salto, A = g.ANIMSOLD;
    if (J) {
      J.t += dt; var s = min(1, J.t / J.dur); A.saltoArco(J.k, s, _sa);
      p.x = J.x0 + J.ux * _sa[1] * J.L; p.z = J.z0 + J.uz * _sa[1] * J.L; p.y = J.y0 + _sa[0] * J.H;
      if (s >= 1) { ps.salto = null; e.psSalto = null; if (e.cqb) e.cqb.psSalto = null; ps.stkA = 0; ps.stkP = null; if (J.k === 'bajar') p.y = J.y0 - J.H; }
      return J;
    }
    var puede = Z.saltos && A.SALTO && !e.psFijo;   // con Z.saltos = false sólo se cuentan las trabas (para medir antes/después)
    if (e.psFijo || !A.SALTO) return null;
    /* bajar: la altura cayó de golpe más de 0,4 m mientras marchaba (el suelo del nivel lo bajó de un cuadro al otro) */
    if (puede && ps.yPrev != null && v > .6 && ps.yPrev - p.y > .4 && ps.yPrev - p.y < 2.2) { var hv = ps.yPrev - p.y; saltoIni(e, ps, { k: 'bajar', H: hv, L: .55 }, vx / v, vz / v, ps.yPrev); ps.yPrev = p.y; return obstaculos(e, ps, st, 0, vx, vz, v); }
    ps.yPrev = p.y;
    if (v < .6) { ps.stkA = 0; ps.stkP = null; return null; }
    var ux = vx / v, uz = vz / v;
    ps.obT = (ps.obT || 0) + dt; if (ps.obT < .05) return null; var dtt = ps.obT; ps.obT = 0;
    /* trabado */
    if (!ps.stkP) { ps.stkP = [p.x, p.z]; ps.stkA = 0; ps.stkD = 0; }
    ps.stkA += dtt; ps.stkD += v * dtt;
    var trab = false;
    if (ps.stkA >= 1.5) { var mv = hypot(p.x - ps.stkP[0], p.z - ps.stkP[1]); if (mv < ps.stkD * .25) { trab = true; Z.salto.trabas++; } ps.stkP[0] = p.x; ps.stkP[1] = p.z; ps.stkA = 0; ps.stkD = 0; }
    var Jn = puede ? saltable(e, p, ux, uz, trab ? 1.0 : .75) : null;
    if (trab && (Z.trabaLog = Z.trabaLog || []).length < 30) { var qq = null; for (var dq = .2; dq <= 1.2 && !qq; dq += .2) qq = cajaEn(p.x + ux * dq, p.z + uz * dq, p.y, .1); Z.trabaLog.push({ x: +p.x.toFixed(1), z: +p.z.toFixed(1), y: +p.y.toFixed(2), v: +v.toFixed(2), caja: qq ? { h: +(qq.h - p.y).toFixed(2), y0: qq.y0 || 0, hw: qq.hw, hd: qq.hd, step: !!qq.step, under: !!qq.under } : null, J: Jn ? Jn.k || 'alto' : null }); }
    if (Jn && Jn.k) { if (trab) Z.salto.liberados++; saltoIni(e, ps, Jn, ux, uz); return obstaculos(e, ps, st, 0, vx, vz, v); }
    if (trab && puede && !e.cqb && typeof resolve === 'function') {
      /* campaña: rodeo de costado (el lado con lugar), 1,2 s; en Battlefield el rodeo ya lo hace conquista (stk) */
      var sg = cajaEn(p.x - uz * .8, p.z + ux * .8, p.y, .2) ? -1 : 1; ps.rodeo = { t: 1.2, x: -uz * sg, z: ux * sg }; Z.salto.rodeos++;
    }
    return null;
  }
  function rodear(e, ps, dt) {
    var R0 = ps.rodeo; if (!R0) return; R0.t -= dt; if (R0.t <= 0) { ps.rodeo = null; return; }
    var p = e.g.position; p.x += R0.x * 1.4 * dt; p.z += R0.z * 1.4 * dt; try { resolve(p, .5, .55); } catch (er) { }
  }
  /* fija un soldado en un lugar y rumbo (para capturas en el juego: la IA sigue, la figura no se mueve); null lo suelta */
  Z.fijar = function (e, x, y, z, yaw) { if (!e) return; e.psFijo = x == null ? null : [x, y, z, yaw || 0]; };
  function animar(e, dt, crouch, forma) {
    var u = e.g.userData, st = u.animsold, ps = e.ps, A = g.ANIMSOLD;
    var c = typeof cam !== 'undefined' && cam ? cam.position : null, p = e.g.position;
    /* PC: dedos y bloqueo de pies siempre (lod 0); de 90 m en adelante se actualiza cada 2 cuadros, de 180 cada 3 */
    /* PC: cada cuadro hasta Z.lodLejos (antes 90 m; de 90 a 180 m cada 2 cuadros y más lejos cada 3, y entre medio la raíz
       seguía moviéndose con los huesos quietos: los pies se corrían y volvían, el soldado «vibraba») */
    var d = c ? hypot(p.x - c.x, p.z - c.z) : 0, cada = d < Z.lodLejos ? 1 : 2;
    ps.acc += dt; ps.fc++;
    if (e.psFijo) { var F = e.psFijo; e.g.position.set(F[0], F[1], F[2]); e.g.rotation.y = F[3]; e.vx = e.vz = 0; if (e.cqb) { e.cqb.vx = e.cqb.vz = 0; } }   // Z.fijar (capturas y hojas en el juego)
    yawRaiz(e, ps, dt);
    if (ps.fc < 4 || ps.fc % 45 === 0) limpiar(e);
    var vx = e.vx || 0, vz = e.vz || 0; if (forma === 'A' && e.cqb && !vx && !vz) { vx = e.cqb.vx || 0; vz = e.cqb.vz || 0; }
    var v = hypot(vx, vz), mov = v > (ps.movH ? .3 : .55), cr = !!crouch || !!(e.a33 && e.a33.cr && !mov);
    ps.movH = mov;   // tanda 11: histéresis (con un umbral único la marcha y el quieto se alternaban cerca de 0,45 m/s)
    var SJ = null; if (e.hp > 0) { try { SJ = obstaculos(e, ps, st, dt, vx, vz, v); if (!SJ && ps.rodeo) rodear(e, ps, dt); } catch (er) { Z.err = 'salto: ' + String(er && er.message || er); SJ = null; ps.salto = null; e.psSalto = null; } }
    escArma(u);
    var C = cobertura(e, ps, forma, mov), est, R = Z.reloj;
    if (C) {
      var rel0 = ps.rel; comunes(e, ps, st, false, false);
      if (st.tipo === 'mg' && ps.rel > 0 && !(rel0 > 0) && !ps.clip) { ps.clip = 'mg_apoyo_recarga'; ps.nuevo = 1; }
      est = elegirCob(e, ps, st, C); if (st.tipo === 'pistola') { ps.armT = R; ps.pDraw = 1; ps.sDraw = 0; }
      Z.cob[est] = (Z.cob[est] || 0) + 1;
    } else if (st.tipo === 'pistola') {
      var crA = forma === 'A' ? /crouch|kneel/.test(actA(e) || '') : cr, aimP = forma === 'A' ? /aim|fire/.test(actA(e) || '') : e.aim > 0 || e.st === 'peek' || !!(e.a33 && e.a33.ph === 'peek');
      est = (st.sab && elegirS(e, ps, st, mov, v, crA, forma)) || (ps.sDraw ? null : comunes(e, ps, st, mov, crA)) || elegirP(e, ps, st, mov, v, crA, forma, aimP, u.spReceta === 'oficial');
    } else est = forma === 'A' ? elegirA(e, ps, st, mov, v) : elegir(e, ps, st, mov, v, cr);
    if (SJ) { est = SJ.k; C = null; }
    /* tanda 10: la Yunta y la doctrina van por encima de lo elegido (no cortan recargas ni golpes en curso) */
    var D = null, Y = null, eY = null, crD = forma === 'A' ? /crouch|kneel/.test(actA(e) || '') : cr;
    if (!SJ && (Z.doctrina && st.tipo !== 'pistola' || Z.doctrina && (e.doc || e.gesto || e.aviso))) {
      try {
        D = docDe(e);
        var ocupado = (ps.clip && (esRec(ps.clip) || MELEE[ps.clip] || SB_CLIP[ps.clip] || ps.clip === 'cerrojo')) || /^(estocada|culatazo|finta|combo|calar|sable_|desenfundar|enfundar)/.test(est);
        if (!ocupado && st.tipo !== 'pistola') { Y = yuntaDe(e, st, mov, D); if (Y) eY = elegirY(e, ps, st, mov, C, Y, crD); }
        if (eY) { est = eY; Z.yunta = (Z.yunta || 0) + 1; }
        else if (!ocupado) { var eD = elegirD(e, ps, st, mov, v, crD, D, C); if (eD) est = eD; }
      } catch (er) { Z.err = 'doctrina: ' + String(er && er.message || er); }
    }
    /* el cargador se dibuja girado hacia el rumbo de su tirador (pantalla), y suelta el giro al salir de la Yunta */
    if (eY && Y.rol === 'cargador' && eY !== 'yc_busca' && eY !== 'yc_vuelve') { ps.yYawT = Y.par.g.rotation.y; ps.yYawW = min(1, (ps.yYawW || 0) + dt * 2); }
    else if (ps.yYawW) { ps.yYawW = max(0, ps.yYawW - dt * 2); }
    /* anti-rebote: dos estados continuos (marcha, apuntar, cobertura) que se alternan en menos de Z.rebote s reinician la
       mezcla una y otra vez (temblor); el nuevo tiene que sostenerse ese tiempo. Clips y eventos (ps.nuevo) pasan siempre */
    if (est !== ps.e && !ps.nuevo && Z.rebote > 0 && CONT[est] && CONT[ps.e]) {
      if (ps.cand !== est) { ps.cand = est; ps.candT = R; }
      if (R - ps.candT < Z.rebote && R - (ps.eT || 0) < 1.5) { est = ps.e; Z.rebotes = (Z.rebotes || 0) + 1; }
    }
    if (est !== ps.e) { ps.eT = R; Z.cambios = (Z.cambios || 0) + 1; }
    var cambio = est !== ps.e || ps.nuevo;
    if (!cambio && cada > 1 && (ps.fc % cada) !== 0) return;
    var o = { vel: mov ? v : null, lod: 0, sup: supIA(e), reinicio: ps.nuevo && est === ps.e ? 1 : 0, ritmo: 1, pitch: 0, amp: 1, tiro: R - ps.tiro };
    if (C) { o.alto = C.alto; o.dist = C.dist; o.lado = C.lado; o.esp = C.esp; o.borde = C.borde; o.mezcla = .42; }
    if (D) {
      var ps0 = PSI_A[D.psi]; if (ps0) o.psi = ps0;
      if (eY) { o.par = Y.par.g; o.post = Y.post || (D.mov === 'tendido' || D.mov === 'arrastre' ? 'tum' : C ? null : crD ? 'rod' : 'pie'); if (C && Y.rol === 'cargador') { o.alto = C.alto; o.dist = C.dist; } o.mezcla = .4; }
      else o.par = null;
      if (est === 'avisar') { var dv = ps.avDir, cq = ps.avCompa; if (dv && dv.x != null) o.dir = rumboLocal(e, dv.x, dv.z); if (cq && cq.g) o.compa = rumboLocal(e, cq.g.position.x, cq.g.position.z); }
      if (est === 'proteger_herido' && D.herido && D.herido.g) { var rh = rumboLocal(e, D.herido.g.position.x, D.herido.g.position.z); o.lado = rh > 0 ? 1 : -1; }
    }

    if (SJ) { var sc0 = e.g.scale.x || 1; o.fase = min(1, SJ.t / SJ.dur); o.alto = SJ.H / sc0; o.largo = SJ.L / sc0; o.borde = SJ.borde / sc0; o.vel = null; o.mezcla = .12; }
    if (MELEE[est] && est !== 'calar') { o.amp = ps.amp; o.ritmo = ps.rit; }
    if ((est === 'yt_cinta' || est === 'yc_cinta') && Y && !Y.auto) o.ritmo = A.duracion(est, st.tipo) / 2.8;   // la doctrina cambia la cinta en 2,8 s
    if ((est === 'yt_canon' || est === 'yc_canon') && Y && !Y.auto) o.ritmo = A.duracion('yt_canon', 'mg') / 4;
    if (esRec(est) && ps.relDur > .5) o.ritmo = max(.8, min(2.2, A.duracion(est, st.tipo) / (ps.relDur * .98)));
    if (est.indexOf('apuntar') === 0 || est.indexOf('disparo') === 0 || est === 'cerrojo' || est.indexOf('asomar') === 0 || est.indexOf('mg_apoyo') === 0 || est === 'yt_fuego' || est === 'yt_alerta' || est === 'proteger_herido') {
      try {
        var tg = null; if (forma === 'E') tg = typeof TGP !== 'undefined' ? TGP : null; else { var b = e.cqb, t = b && b.tgt; tg = t === 'P' ? P.g.position : t && t.g ? t.g.position : e.tgt && e.tgt.g ? e.tgt.g.position : null; }
        if (forma === 'E' && e.cqb && e.cqb.tgt && e.cqb.tgt !== 'P' && e.cqb.tgt.g) tg = e.cqb.tgt.g.position;
        if (tg) { var dh = hypot(tg.x - p.x, tg.z - p.z); if (dh > 1) o.pitch = max(-.5, min(.5, Math.atan2((tg.y || 0) + 1.2 - (p.y + 1.45), dh))); }
        /* el pitch al blanco se suaviza (el blanco sube y baja con su marcha: el fusil cabeceaba con él) */
        if (Z.suaviza) { var kp = min(1, (ps.acc || .016) * 7); ps.pit = ps.pit == null ? o.pitch : ps.pit + (o.pitch - ps.pit) * kp; o.pitch = ps.pit; }
      } catch (er) { }
    }
    ps.nuevo = 0; ps.e = est; Z.est[est] = (Z.est[est] || 0) + 1;
    A.actualizar(e.g, est, min(ps.acc, .2), o); ps.acc = 0; Z.llamadas++;
  }
  /* ¿este cuadro lo anima ANIMSOLD? (si la figura subió a un vehículo, está en cinemática o en una acción que
     ANIMSOLD no tiene, se suelta y vuelve el animador original) */
  function tomar(e, forma) {
    if (!activo()) { if (dueno(e)) liberar(e); return false; }
    var u = e.g && e.g.userData; if (!u) return false;
    if (!u.psOn) { if (!enCine() && e.hp > 0) candidato(e, forma); return false; }
    if (!e.ps || !(e.hp > 0) || !e.g.visible) return false;
    if (u.ch !== u.psCh) { liberar(e); u.psVest = 0; u.psNo = 'esqueleto rehecho'; return false; }
    var cine = enCine(), fuera = e.g.parent !== (typeof scene !== 'undefined' ? scene : null), act = forma === 'A' && !actA(e) && !(servAT(e) && g.ANIMSOLD && g.ANIMSOLD.servir);
    if (cine || fuera || act || e.down17 || e.dead17) { if (!e.ps.pausa) { e.ps.pausa = 1; try { g.ANIMSOLD.soltar(e.g); } catch (er) { } } return false; }
    if (e.ps.pausa) { e.ps.pausa = 0; e.ps.nuevo = 1; }
    return true;
  }
  /* tanda 12: sirviente de una MG montada (MG50 marca mg50on): sin arma en la mano, palmas en las empuñaduras del arma que
     se ve (Type 99 o MG08) con la IK del esqueleto nuevo (ANIMSOLD.servir). La IK vieja de mg08_v50 no toca a estos. */
  var SRV = null;
  function srvV() { var T = g.THREE; if (!SRV) SRV = { d: new T.Vector3(), i: new T.Vector3(), m: new T.Vector3() }; return SRV; }
  /* raíz al puesto que da ANIMSOLD (x, z, rumbo; la altura queda la del piso) con un acomodo suave */
  function aPuesto(e, P, dt) {
    if (!P || !P.pos) return; var p = e.g.position, k = Math.min(1, dt * 8);
    p.x += (P.pos.x - p.x) * k; p.z += (P.pos.z - p.z) * k; e.vx = e.vz = 0;
    var dy = P.yaw - e.g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); e.g.rotation.y += dy * k; e.f = e.g.rotation.y;
  }
  function servirMG(e, dt) {
    var A = g.ANIMSOLD, c = e.mg50op, M = c && c.M; if (!A || !A.servir || !A.puntosMG || !M) return false;
    var V = srvV(), rol = (c.role2 || c.role) === 'ld' ? 'cargador' : 'tirador', st = M.mg50;
    if (A.puestoMG) aPuesto(e, A.puestoMG(M, rol), dt);
    var pm = A.puntosMG(M, V.d, V.i); if (!pm) return false;
    var tg = c.tg && c.tg.g ? c.tg.g.position : null; if (tg) V.m.set(tg.x, tg.y + 1.1, tg.z);
    var r = A.servir(e.g, { manoD: V.d, manoI: V.i, normD: pm.nD, normI: pm.nI, postura: 'pie', mira: tg ? V.m : null, dt: dt, tiro: st && st.k > .2 ? st.k : 0, rol: rol });
    Z.servidos = (Z.servidos || 0) + 1; if (r) Z.srvErr = Math.max(r.errD || 0, r.errI || 0); return true;
  }
  /* dotación antitanque del 17 en su pieza (act at_*): apuntador en los volantes, cargador en la recámara */
  function servAT(e) { return !!(e.gat && e.gat.g && e.gst === 'at' && /^at_/.test(e.act || '')); }
  function servirAT(e, dt) {
    var A = g.ANIMSOLD; if (!A || !A.servir || !A.puntosAT) return false;
    var V = srvV(), rol = e.gslot === 1 ? 'cargador' : 'apuntador', G = e.gat.g;
    if (A.puestoAT) aPuesto(e, A.puestoAT(G, rol), dt);
    var pa = A.puntosAT(G, rol, V.d, V.i); if (!pa) return false;
    var r = A.servir(e.g, { manoD: V.d, manoI: V.i, normD: pa.nD, normI: pa.nI, postura: 'arrodillado', mira: pa.mira, dt: dt, tiro: 0, rol: rol });
    Z.servidosAT = (Z.servidosAT || 0) + 1; if (r) Z.srvErrAT = Math.max(r.errD || 0, r.errI || 0); return true;
  }
  function correr(e, dt, crouch, forma, orig, self, args) {
    var t0 = performance.now();
    if (e.mg50on && e.mg50op && e.mg50op.on) { try { if (servirMG(e, dt)) { Z.ms += performance.now() - t0; return; } } catch (er) { Z.err = 'servir: ' + String(er && er.message || er); } }
    if (servAT(e)) { try { if (servirAT(e, dt)) { Z.ms += performance.now() - t0; return; } } catch (er) { Z.err = 'servirAT: ' + String(er && er.message || er); } }
    try { animar(e, dt, crouch, forma); }
    catch (er) { Z.err = String(er && er.stack || er).slice(0, 300); liberar(e); e.g.userData.psNo = 'error'; e.g.userData.psVest = 0; return orig.apply(self, args); }
    var dm = performance.now() - t0; Z.ms += dm; Z.msCuadro = (Z.msCuadro || 0) + dm;
  }
  /* otros módulos envuelven animE / npcAnim11 al cargar la página (DOMContentLoaded) con referencias tomadas antes:
     se instala ahora, se reinstala después de ellos y se vigila que el envoltorio de afuera siga siendo este */
  function ponerAnimE() {
    if (typeof g.animE !== 'function' || g.animE.__ps) return;
    var a0 = g.animE;
    g.animE = function (e, ax, az, dt, crouch) {
      if (!e || !e.g || !tomar(e, 'E')) return a0.apply(this, arguments);
      return correr(e, dt, crouch, 'E', a0, this, arguments);
    };
    g.animE.__ps = 1; Z.instal = (Z.instal || 0) + 1;
  }
  function ponerNpc() {
    if (typeof g.npcAnim11 !== 'function' || g.npcAnim11.__ps) return;
    var n0 = g.npcAnim11;
    g.npcAnim11 = function (n, dt) {
      if (!n || !n.g || !tomar(n, 'A')) return n0.apply(this, arguments);
      n.t = (n.t || 0) + (dt || 0);
      return correr(n, dt, false, 'A', n0, this, arguments);
    };
    g.npcAnim11.__ps = 1; Z.instalA = (Z.instalA || 0) + 1;
  }
  /* el motor deja la escala del soldado en e.s (×destello) después de animE; el soldado procedural va ×1,2.
     Se multiplica SÓLO un valor recién escrito por otro (u.psSc guarda el último que puso PROCSOLD): así no se
     acumula nunca. (La versión anterior multiplicaba cuando la escala no era la esperada; si nadie la volvía a
     escribir crecía ×1,2 por cuadro: ésa era la causa de los esqueletos «explotados», cabeza a 30 000 m.) */
  function escala(e) {
    var s = e.g, u = s.userData, x = s.scale.x;
    if (u.psSc != null && Math.abs(x - u.psSc) < 1e-6) return;
    /* el motor reescribe a veces la escala de la figura: mkSoldier sortea ,95..1,05 y el nivel 17 lleva a sus enemigos a
       e.s ×1,1 = 1,144 (medido en el juego: ésa era la escala 1,38 y la cabeza a 1,8 m). Para la infantería común
       (,8..1,3) se usa la base del soldado (scale del nivel, o 1): la altura sólo varía lo que fija la semilla (±4 %);
       fuera de ese rango (jefes, figuras especiales) se respeta */
    if (Math.abs(x - 1) > .06 && (Z.escRaras = Z.escRaras || []).length < 40) Z.escRaras.push([+x.toFixed(3), u.psSc && +u.psSc.toFixed(3), e.s || 0, u.psForma || '']);
    var base = x > .8 && x < 1.3 ? (u.psBase0 || 1) : x, nx = base * 1.2 * (u.spVarEsc || 1);
    if (nx > 3 || nx < .3) { nx = (e.s || 1) * 1.2 * (u.spVarEsc || 1); Z.escalaFix++; }
    u.psBase = nx / (1.2 * (u.spVarEsc || 1));
    s.scale.setScalar(nx); u.psSc = nx;
  }
  function ponerUpdate() {
    if (typeof g.update !== 'function' || g.update.__ps) return;
    var u0 = g.update;
    g.update = function (dt) {
      Z.dep = (Z.dep || 0) + 1; var r; try { r = u0.apply(this, arguments); } finally { Z.dep--; }
      if (Z.dep > 0) return r;                       // envoltorio repetido (otro módulo envolvió encima): el trabajo lo hace el de afuera
      Z.reloj += dt || 0;
      if (activo()) Z.manosTick();
      var L = Z.lista; for (var i = 0; i < L.length; i++) { var q = L[i]; if (q.g && q.g.userData.psOn && q.g.userData.spEsc) escala(q); }
      /* rig 38: las figuras vestidas que este cuadro movió otro (ragdoll, cinemática, animador original) también
         reparten el giro en columna, cuello, clavículas y antebrazos */
      var V = Z.vestidos, SPa = g.SOLDPROC && g.SOLDPROC.aux;
      if (SPa) for (i = V.length - 1; i >= 0; i--) { var sv = V[i]; if (!sv.parent) { if (!sv.userData.psVest) V.splice(i, 1); continue; } if (sv.visible && (!sv.userData.psOn || (sv.userData.animsold && !sv.userData.animsold.e))) SPa(sv); }
      var m = Z.msCuadro || 0; Z.msCuadro = 0; Z.cuadros++; if (m > Z.msMax) Z.msMax = m;
      return r;
    };
    g.update.__ps = 1;
  }
  function instalar() { ponerAnimE(); ponerNpc(); ponerUpdate(); ponerMk(); }
  /* las opciones con que el nivel pidió cada mkSoldier (rango, cara, escala...) quedan en userData.mkOpts para que
     el soldado procedural las respete (se envuelve una sola vez; no cambia lo que devuelve mkSoldier) */
  function ponerMk() {
    var m0 = g.mkSoldier; if (typeof m0 !== 'function' || m0.psMk) return;
    var w = function (o) { var s = m0.apply(this, arguments); try { if (s && s.userData && !s.userData.mkOpts) s.userData.mkOpts = o || {}; } catch (e) { } return s; };
    w.psMk = 1; g.mkSoldier = w;
  }
  ponerMk();
  instalar();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(instalar, 30); }); else setTimeout(instalar, 30);
  setInterval(instalar, 2000);
  Z.activo = activo;
  Z.informe = function () {
    var vivos = 0, al = 0; Z.lista.forEach(function (e) { if (e.g && e.g.userData.psOn) { vivos++; if (e.g.userData.psForma === 'A') al++; } });
    return { salto: Z.salto, modo: modo, nivel: lv(), activo: activo(), soldados: Z.n, enemigos: Z.enemigos, aliados: Z.aliados, vivos: vivos, vivosAliados: al, retomados: Z.retomados, cuadros: Z.cuadros, msCuadro: +(Z.ms / Math.max(1, Z.cuadros)).toFixed(3), msMax: +Z.msMax.toFixed(2), llamadas: Z.llamadas, estados: Z.est, rechazos: Z.rech, escalaFix: Z.escalaFix, recetas: Z.recetas, cobertura: Z.cob, pistolas: Z.pistolas, cambios: Z.cambios || 0, rebotes: Z.rebotes || 0, escalas: Z.escalas || 0, sables: Z.sables || 0, sableUso: Z.sableUso || 0, sableGolpes: Z.sableGolpes || 0, rayos: Z.rayos || 0, yaw: Z.yawM ? { cuadros: Z.yawM.n, invBruto: Z.yawM.raw, invVisible: Z.yawM.vis, jerkBruto: +(Z.yawM.sRaw / Math.max(1, Z.yawM.n) * 57.3).toFixed(3), jerkVisible: +(Z.yawM.sVis / Math.max(1, Z.yawM.n) * 57.3).toFixed(3) } : null, armasBando: Z.armasB || {}, estiradas: Z.estiradas || 0, yunta: { cuadros: Z.yunta || 0, cintas: Z.yCinta || 0, canones: Z.yCanon || 0, vainas: g.ANIMSOLD && g.ANIMSOLD.vainas ? g.ANIMSOLD.vainas.n : 0, doctrina: !!Z.docVisto, auto: Z.yuntaAuto && !Z.docVisto }, gestos: Z.gestos || 0, avisos: Z.avisos || 0, err: Z.err };
  };
})(typeof window !== 'undefined' ? window : globalThis);
