/* ============================================================================
   V.GAI.1.0 · OPERACIÓN «LAS DOS LUNAS» — EL ÚLTIMO MUELLE (NIVEL XXI)
   Misión completa de Aethrion 1922 en el puerto de VARESK (mapa X21, fiel al plano de la directiva).

   - Lore: el jugador y la escuadra del sargento Hallmann son infantes de marina de Veyrn (veyrn32 'naval'),
     REZAGADOS de la 2.ª Compañía del 3.er Batallón de Marina, que cubrió la retirada y quedó aislada en el
     barrio de los Pescadores. El batallón ya embarca en el Último Muelle; el último convoy sale al ponerse
     la luna Ámbar. La Marina Real de Eisenmark desembarca por los muelles (Pescadores, Almacenes, Fortaleza)
     con zepelín, dracos y cazas; Volskaya entra por tierra (Aduana, Curtidores, Estación, Carretera) con sus
     blindados. En el cielo,
     la aviación naval de Veyrn disputa el aire a los cazas de Eisenmark.
   - Mapa en red de ~1100 x 600 m (norte = z negativo): costa sur y este con mar; colinas de Veyrn al norte.
     I Barrio de los Pescadores (O) · II Plaza de la Aduana (centro, monumento y tranvía) · III Callejón de los
     Curtidores (junto al canal con puentes) · IV Distrito de los Almacenes (puerto, S) · V Estación Ferroportuaria
     (E del canal, vías en abanico) · VI Fortaleza del Muelle (NE/E) · VII Carretera de Evacuación (SE) ·
     VIII El Último Muelle. Los sectores heredados se colocan con marcos rígidos (frame21).
   - Los actos avanzan por zonas de entrada (no por un eje). Las zonas aún no habilitadas se cierran con
     vallas físicas (erizos, alambre, barriles ardiendo) que se abren al llegar al acto.
   - Beats cinematográficos sin quitar el control: apertura in media res, biplano en llamas, rugido y sombra,
     puertas/granada/bayoneta/herido en los Curtidores, muro derribado por el blindado, zepelín con dracos y
     antiaéreos, depósito de combustible que ilumina la escena, caída del aliado, camión que arranca y fundido.
   - Morteros: máximo 3 pedidos por misión, demora variable y a veces «batería saturada».
   - Reutiliza: sp13/volsk32/veyrn32 + EIS50.mod.tropas (trasplante de uniforme), npc11/arm13, AIR38, VEH32/tank32,
     VEH32.eis32, mkCrate18, nightSky, mkFire/smoke/burst/trc16 y CORE_VGAI.

   API pública: window.VARESK21 { start, setPhase, state, qa, selfTest }
   ============================================================================ */
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (typeof THREE === 'undefined') return;

  var T = THREE;
  var X21 = 240000;
  var SEA_Y = -1.6;

  window.AETH = window.AETH || {};
  window.AETH.vgai = window.AETH.vgai || {};

  /* ==========================================================================
     1. ESTADO
     ========================================================================== */
  var V = {
    version: 'V.GAI.1.0',
    built: false, on: false, mode: '', zepHold: false, bsGround: false, cullLim: 0, ph: 0, cpPh: 0, st: 0,
    T: 0, t0: 0, ev: {}, obj: null, ot: '',
    sq: [], all: [], works: [], q: [], mgs: [], secs: [],
    kills: 0, lost: 0, saved: 0, vk: 0,
    mgDown: 0, radioDone: 0, pzf: 0, tankDown: 0,
    mortarUsed: 0, mortarCd: 0, holdT: 0, holdGoal: 0,
    tank: null, truck: null, zep: null, dragon: null, planeFall: null, moons: null,
    g: null, meshes: [], cull: [], lights: [], fires: [], ash: null,
    mgNests: [], chargers: [], work: null, workTimer: null,
    ending: false, endT: 0, nearDown: null, gk: 0, ar: 0, pzfUsed: 0,
    builtAt: 0, seaRefl: null, ground: null, wreck: null, lighthouse: null,
    shadowStep: null, airPlanes: null,
    w0: null, fpv0: true, dbg: { ms: 0, n: 0, msMax: 0 },
    camp: null, objMarker: null,
    /* dirección cinematográfica */
    sched: [], tw: [], bk: null, glow: null, B: {}, extras: [], stars: null,
    gates: [], gShout: 0, dracos: null, fin: null, endShown: false,
    mortarAsk: 0, mortarMax: 3, mortarFire: 0, fc: 0, gSeen: [], gTrack: [], lastSat: 0, cineT: 0
  };

  var DIFF21 = function () {
    var d = typeof difficulty !== 'undefined' ? difficulty : 'normal';
    return d === 'easy' ? 0.75 : (d === 'hard' ? 1.3 : 1);
  };
  var DK21 = function (a, b, c) {
    var d = typeof difficulty !== 'undefined' ? difficulty : 'normal';
    return d === 'easy' ? a : (d === 'hard' ? c : b);
  };

  function sm21(t) { return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); }
  function cl21(v, a, b) { return v < a ? a : v > b ? b : v; }
  function r21() { return Math.random(); }

  /* ==========================================================================
     2. TERRENO
     ========================================================================== */
  var MOUND21 = [];
  var INFRAME21 = false, BUILD21 = false;
  /* flora de Aethrion (recursos/flora): si la biblioteca está cargada, las palmeras/helechos/ravenalas/olivos
     tropicales de la primera versión del mapa se encolan y flora_varesk21.js planta en su lugar especies del norte
     (Varesk es un puerto frío a fines de octubre). [tipo, x, z, alto, marco] · marco = sector local (tf21) o null */
  var FLQ21 = null, FRN21 = null;
  function flq21(k, x, z, h) { if (!FLQ21) return false; FLQ21.push([k, x, z, h || 0, INFRAME21 ? FRN21 : null]); return true; }   /* [x,z,r,h] montones de escombro transitables */

  function vfl21(x, z) {
    /* El puerto es una explanada: se mantiene a nivel 0 para que toda la
       arquitectura, los vehículos y las colisiones asienten exactamente.
       Sólo los montones de escombro aportan desnivel transitable. */
    var y = 0;
    for (var i = 0; i < MOUND21.length; i++) {
      var m = MOUND21[i];
      if (INFRAME21 && m.fin) continue;
      var d = Math.hypot(x - m[0], z - m[1]);
      if (d < m[2]) y += m[3] * (1 - sm21(d / m[2]));
    }
    return y;
  }
  function mound21(x, z, r, h) { var m = [x, z, r, h]; if (!INFRAME21) m.fin = true; MOUND21.push(m); }

  /* ==========================================================================
     2.b MATERIALES PROCEDURALES
     Cada superficie del mapa usa una textura generada en canvas (sin recursos
     externos) con su propio desgaste: yeso, ladrillo, sillar, teja, madera,
     chapa, adoquín, grava, arpillera, vidrio, papel pintado, entablado, baldosa,
     lona, hormigón, balasto, tierra y cuero. El color por vértice del batcher
     modula la textura, así que la paleta del nivel se conserva intacta.
     ========================================================================== */
  var MAT21 = 'pl';          /* material activo durante la construcción */
  var MT21 = {};             /* id -> material Three reutilizable */
  var TEX21 = {};            /* id -> canvas de la textura */
  var SEED21 = 20261;
  var TILE21 = {
    pl: 0.42, bk: 0.78, st: 0.44, rf: 0.9, wd: 0.58, wm: 0.5, ru: 0.58,
    cb: 0.46, gr: 0.5, sb: 1.15, gl: 0.85, inn: 0.42, fl: 0.66, ti: 0.9,
    cl: 1.1, cc: 0.48, rl: 0.62, tr: 0.34, lv: 0.95, ml: 0.72
  };

  function rn21() { SEED21 = (SEED21 * 1103515245 + 12345) & 0x7fffffff; return SEED21 / 0x7fffffff; }
  function mt21(id, fn) { var p = MAT21; MAT21 = id; try { return fn(); } finally { MAT21 = p; } }

  function cv21b(n) {
    var c = document.createElement('canvas');
    c.width = c.height = n || 256;
    return c;
  }
  function grain21(x, S, n, a, lo, hi) {
    for (var i = 0; i < n; i++) {
      var v = (lo + rn21() * (hi - lo)) | 0;
      x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + a + ')';
      x.fillRect(rn21() * S, rn21() * S, 1 + rn21() * 2, 1 + rn21() * 2);
    }
  }
  function blotch21(x, S, n, a, lo, hi, rmax) {
    for (var i = 0; i < n; i++) {
      var R = (rmax || 26) * (0.4 + rn21() * 0.8), v = (lo + rn21() * (hi - lo)) | 0;
      var g = x.createRadialGradient(rn21() * S, rn21() * S, 0, rn21() * S, rn21() * S, R);
      g.addColorStop(0, 'rgba(' + v + ',' + v + ',' + v + ',' + a + ')');
      g.addColorStop(1, 'rgba(' + v + ',' + v + ',' + v + ',0)');
      x.fillStyle = g;
      x.fillRect(0, 0, S, S);
    }
  }
  function crack21(x, S, n) {
    x.strokeStyle = 'rgba(48,44,40,.42)';
    for (var i = 0; i < n; i++) {
      var px = rn21() * S, py = rn21() * S, sp = 0.6 + rn21() * 1.4;
      x.lineWidth = 0.7 + rn21() * 0.9;
      x.beginPath(); x.moveTo(px, py);
      for (var s = 0; s < 12; s++) {
        px += (rn21() - 0.5) * 10 * sp; py += rn21() * 9 * sp;
        x.lineTo(px, py);
      }
      x.stroke();
    }
  }

  function tex21(id) {
    if (TEX21[id]) return TEX21[id];
    var S = 256, c = cv21b(S), x = c.getContext('2d'), i, j, v, g0;
    x.fillStyle = '#d6d6d6'; x.fillRect(0, 0, S, S);

    if (id === 'pl') {
      /* yeso viejo con parches, manchas de humedad y grietas */
      x.fillStyle = '#dcd8d0'; x.fillRect(0, 0, S, S);
      blotch21(x, S, 26, 0.16, 130, 200, 40);
      blotch21(x, S, 14, 0.10, 90, 130, 22);
      grain21(x, S, 2600, 0.10, 150, 235);
      crack21(x, S, 4);
      for (i = 0; i < 5; i++) {
        x.fillStyle = 'rgba(120,112,102,.10)';
        x.fillRect(rn21() * S, rn21() * S, 12 + rn21() * 44, 8 + rn21() * 30);
      }
    } else if (id === 'bk') {
      /* ladrillo con juntas de mortero y desgaste por hiladas */
      x.fillStyle = '#b8b2a4'; x.fillRect(0, 0, S, S);
      var bh = 21, bw = 42;
      for (j = 0; j < S / bh + 1; j++) {
        var off = (j % 2) * bw * 0.5;
        for (i = -1; i < S / bw + 1; i++) {
          var bx = i * bw + off, by = j * bh;
          v = (176 + rn21() * 52) | 0;
          x.fillStyle = 'rgb(' + v + ',' + (v - 8) + ',' + (v - 18) + ')';
          x.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
          x.fillStyle = 'rgba(255,255,255,.16)';
          x.fillRect(bx + 2, by + 2, bw - 4, 2);
          x.fillStyle = 'rgba(0,0,0,.16)';
          x.fillRect(bx + 2, by + bh - 4, bw - 4, 2);
          if (rn21() < 0.16) {
            x.fillStyle = 'rgba(40,34,30,.22)';
            x.fillRect(bx + 6 + rn21() * 20, by + 5 + rn21() * 8, 6 + rn21() * 12, 4 + rn21() * 6);
          }
        }
      }
      grain21(x, S, 900, 0.10, 120, 220);
    } else if (id === 'st') {
      /* sillar de muelle: bloques grandes con bisel y musgo en la junta */
      x.fillStyle = '#8e887c'; x.fillRect(0, 0, S, S);
      var sh = 42, sw = 62;
      for (j = 0; j < S / sh + 1; j++) {
        var sOff = (j % 2) * sw * 0.5;
        for (i = -1; i < S / sw + 1; i++) {
          var sx = i * sw + sOff, sy = j * sh;
          v = (186 + rn21() * 40) | 0;
          x.fillStyle = 'rgb(' + v + ',' + (v - 2) + ',' + (v - 8) + ')';
          x.fillRect(sx + 2, sy + 2, sw - 4, sh - 4);
          x.fillStyle = 'rgba(255,255,255,.18)';
          x.fillRect(sx + 3, sy + 3, sw - 6, 3);
          x.fillRect(sx + 3, sy + 3, 3, sh - 6);
          x.fillStyle = 'rgba(30,28,24,.20)';
          x.fillRect(sx + 3, sy + sh - 7, sw - 6, 3);
          for (var pit = 0; pit < 12; pit++) {
            x.fillStyle = 'rgba(60,56,50,.14)';
            x.fillRect(sx + 5 + rn21() * (sw - 12), sy + 5 + rn21() * (sh - 12), 2, 2);
          }
        }
      }
      grain21(x, S, 1200, 0.09, 130, 230);
    } else if (id === 'rf') {
      /* teja curva árabe: hiladas con sombra y brillo de barrillo */
      x.fillStyle = '#a86a50'; x.fillRect(0, 0, S, S);
      var th = 26, tw = 28;
      for (j = 0; j < S / th + 1; j++) {
        for (i = -1; i < S / tw + 1; i++) {
          var tx0 = i * tw + (j % 2) * tw * 0.5, ty0 = j * th;
          g0 = x.createLinearGradient(tx0, ty0, tx0 + tw, ty0);
          v = (188 + rn21() * 34) | 0;
          g0.addColorStop(0, 'rgba(40,28,22,.55)');
          g0.addColorStop(0.35, 'rgb(' + v + ',' + (v - 16) + ',' + (v - 34) + ')');
          g0.addColorStop(0.7, 'rgb(' + (v + 14) + ',' + (v - 4) + ',' + (v - 28) + ')');
          g0.addColorStop(1, 'rgba(40,28,22,.6)');
          x.fillStyle = g0;
          x.beginPath();
          x.moveTo(tx0, ty0 + th); x.lineTo(tx0, ty0 + 5);
          x.quadraticCurveTo(tx0 + tw * 0.5, ty0 - 7, tx0 + tw, ty0 + 5);
          x.lineTo(tx0 + tw, ty0 + th);
          x.closePath(); x.fill();
          if (rn21() < 0.12) {
            x.fillStyle = 'rgba(80,96,52,.22)';
            x.fillRect(tx0 + 4, ty0 + th * 0.5, tw - 8, 5);
          }
        }
      }
      grain21(x, S, 1400, 0.10, 90, 200);
    } else if (id === 'wd') {
      /* tablazón vertical: veta, nudos y juntas al hilo */
      x.fillStyle = '#b49a74'; x.fillRect(0, 0, S, S);
      var pw = 34;
      for (i = 0; i < S / pw + 1; i++) {
        v = (176 + rn21() * 36) | 0;
        x.fillStyle = 'rgb(' + v + ',' + (v - 18) + ',' + (v - 46) + ')';
        x.fillRect(i * pw, 0, pw - 2, S);
        x.fillStyle = 'rgba(30,22,14,.5)';
        x.fillRect(i * pw + pw - 2, 0, 2, S);
        for (var gr = 0; gr < 16; gr++) {
          x.strokeStyle = 'rgba(70,50,30,' + (0.05 + rn21() * 0.12) + ')';
          x.lineWidth = 0.8 + rn21();
          x.beginPath();
          var gx = i * pw + 3 + rn21() * (pw - 8);
          x.moveTo(gx, 0);
          for (var yy = 0; yy < S; yy += 16) x.lineTo(gx + Math.sin(yy * 0.05 + gr) * 2.4, yy);
          x.stroke();
        }
        if (rn21() < 0.5) {
          x.fillStyle = 'rgba(60,40,24,.55)';
          x.beginPath(); x.ellipse(i * pw + 8 + rn21() * 18, rn21() * S, 2.6, 4.2, 0, 0, 6.283); x.fill();
        }
      }
      grain21(x, S, 700, 0.08, 90, 210);
    } else if (id === 'wm') {
      /* chapa pintada con remaches, rayones y regueros de óxido */
      x.fillStyle = '#c8c8c0'; x.fillRect(0, 0, S, S);
      x.strokeStyle = 'rgba(40,40,38,.35)'; x.lineWidth = 2;
      for (j = 64; j < S; j += 64) { x.beginPath(); x.moveTo(0, j); x.lineTo(S, j); x.stroke(); }
      for (i = 64; i < S; i += 84) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, S); x.stroke(); }
      for (j = 10; j < S; j += 22) for (i = 10; i < S; i += 22) {
        x.fillStyle = 'rgba(60,60,56,.4)';
        x.beginPath(); x.arc(i, j, 2.1, 0, 6.283); x.fill();
        x.fillStyle = 'rgba(255,255,255,.35)';
        x.beginPath(); x.arc(i - 0.7, j - 0.7, 1.0, 0, 6.283); x.fill();
      }
      for (i = 0; i < 26; i++) {
        x.fillStyle = 'rgba(120,84,48,' + (0.05 + rn21() * 0.14) + ')';
        x.fillRect(rn21() * S, rn21() * S, 2 + rn21() * 6, 18 + rn21() * 70);
      }
      grain21(x, S, 900, 0.08, 120, 220);
    } else if (id === 'ru') {
      /* hierro oxidado: escamas, picaduras y vetas */
      x.fillStyle = '#8a6a4a'; x.fillRect(0, 0, S, S);
      blotch21(x, S, 40, 0.34, 60, 170, 34);
      blotch21(x, S, 24, 0.20, 150, 210, 16);
      for (i = 0; i < 220; i++) {
        x.fillStyle = 'rgba(40,26,16,' + (0.10 + rn21() * 0.3) + ')';
        x.fillRect(rn21() * S, rn21() * S, 1 + rn21() * 4, 1 + rn21() * 3);
      }
      grain21(x, S, 1600, 0.12, 70, 190);
    } else if (id === 'cb') {
      /* empedrado: cantos rodados con junta de arena y brillo húmedo */
      x.fillStyle = '#6e6a62'; x.fillRect(0, 0, S, S);
      var ch = 30, cw = 36;
      for (j = 0; j < S / ch + 1; j++) {
        for (i = -1; i < S / cw + 1; i++) {
          var cx0 = i * cw + (j % 2) * cw * 0.5 + (rn21() - 0.5) * 6;
          var cy0 = j * ch + (rn21() - 0.5) * 5;
          v = (150 + rn21() * 60) | 0;
          x.fillStyle = 'rgba(30,28,26,.35)';
          x.beginPath(); x.ellipse(cx0 + 1, cy0 + 2, cw * 0.42, ch * 0.42, 0, 0, 6.283); x.fill();
          x.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 10) + ')';
          x.beginPath(); x.ellipse(cx0, cy0, cw * 0.40, ch * 0.40, rn21() * 3, 0, 6.283); x.fill();
          x.fillStyle = 'rgba(255,255,255,.20)';
          x.beginPath(); x.ellipse(cx0 - 3, cy0 - 4, cw * 0.22, ch * 0.18, 0, 0, 6.283); x.fill();
        }
      }
      grain21(x, S, 2200, 0.10, 90, 210);
    } else if (id === 'gr') {
      /* grava y cascote */
      x.fillStyle = '#8e8a80'; x.fillRect(0, 0, S, S);
      for (i = 0; i < 2600; i++) {
        v = (120 + rn21() * 110) | 0;
        x.fillStyle = 'rgb(' + v + ',' + (v - 2) + ',' + (v - 8) + ')';
        var rr = 1 + rn21() * 3.2;
        x.beginPath(); x.ellipse(rn21() * S, rn21() * S, rr, rr * (0.6 + rn21() * 0.5), rn21() * 3, 0, 6.283); x.fill();
      }
      blotch21(x, S, 10, 0.12, 60, 120, 40);
    } else if (id === 'sb') {
      /* arpillera de saco terrero */
      x.fillStyle = '#cfc6ac'; x.fillRect(0, 0, S, S);
      for (j = 0; j < S; j += 4) {
        x.fillStyle = 'rgba(140,128,100,' + (0.10 + rn21() * 0.12) + ')';
        x.fillRect(0, j, S, 2);
      }
      for (i = 0; i < S; i += 4) {
        x.fillStyle = 'rgba(190,180,150,.16)';
        x.fillRect(i, 0, 2, S);
      }
      grain21(x, S, 2600, 0.10, 130, 230);
    } else if (id === 'gl') {
      /* vidrio sucio con reflejo y carpintería */
      x.fillStyle = '#2a3038'; x.fillRect(0, 0, S, S);
      g0 = x.createLinearGradient(0, 0, S, S);
      g0.addColorStop(0, 'rgba(190,206,228,.30)');
      g0.addColorStop(0.35, 'rgba(120,140,170,.05)');
      g0.addColorStop(0.62, 'rgba(200,214,236,.22)');
      g0.addColorStop(1, 'rgba(60,70,86,.05)');
      x.fillStyle = g0; x.fillRect(0, 0, S, S);
      x.fillStyle = 'rgba(20,24,30,.55)';
      x.fillRect(0, 0, S, 6); x.fillRect(0, S - 6, S, 6); x.fillRect(S * 0.5 - 3, 0, 6, S);
      grain21(x, S, 500, 0.06, 140, 210);
    } else if (id === 'inn') {
      /* interior: papel pintado despegado sobre revoco */
      x.fillStyle = '#cfc7b6'; x.fillRect(0, 0, S, S);
      for (i = 0; i < S; i += 26) {
        x.fillStyle = 'rgba(150,132,104,.18)';
        x.fillRect(i, 0, 12, S);
      }
      blotch21(x, S, 18, 0.14, 90, 150, 30);
      x.fillStyle = 'rgba(120,110,96,.35)';
      x.beginPath();
      x.moveTo(S * 0.6, 0); x.lineTo(S, 0); x.lineTo(S, S * 0.5);
      x.quadraticCurveTo(S * 0.7, S * 0.3, S * 0.6, 0);
      x.fill();
      crack21(x, S, 3);
      grain21(x, S, 1500, 0.08, 140, 220);
    } else if (id === 'fl') {
      /* entablado del suelo: tablas cortas, clavos y juntas */
      x.fillStyle = '#a8906c'; x.fillRect(0, 0, S, S);
      var fh = 32;
      for (j = 0; j < S / fh + 1; j++) {
        var foff = (j % 2) * 60;
        for (i = -1; i < 3; i++) {
          var fx0 = i * 128 + foff, fy0 = j * fh;
          v = (168 + rn21() * 40) | 0;
          x.fillStyle = 'rgb(' + v + ',' + (v - 16) + ',' + (v - 44) + ')';
          x.fillRect(fx0 + 1, fy0 + 1, 126, fh - 3);
          x.fillStyle = 'rgba(30,22,14,.55)';
          x.fillRect(fx0 + 1, fy0 + fh - 3, 126, 2);
          x.fillRect(fx0, fy0 + 1, 2, fh - 3);
          x.fillStyle = 'rgba(70,70,66,.5)';
          x.beginPath(); x.arc(fx0 + 10, fy0 + 8, 1.6, 0, 6.283); x.fill();
          x.beginPath(); x.arc(fx0 + 118, fy0 + 8, 1.6, 0, 6.283); x.fill();
        }
      }
      grain21(x, S, 900, 0.08, 100, 200);
    } else if (id === 'ti') {
      /* baldosa hidráulica con lechada */
      x.fillStyle = '#9e988a'; x.fillRect(0, 0, S, S);
      var ts = 64;
      for (j = 0; j < S / ts; j++) for (i = 0; i < S / ts; i++) {
        var light = ((i + j) % 2) === 0;
        v = light ? 214 : 176;
        x.fillStyle = 'rgb(' + v + ',' + (v - 6) + ',' + (v - 16) + ')';
        x.fillRect(i * ts + 3, j * ts + 3, ts - 6, ts - 6);
        x.fillStyle = 'rgba(255,255,255,.14)';
        x.fillRect(i * ts + 4, j * ts + 4, ts - 8, 2);
        x.fillStyle = 'rgba(96,70,44,.10)';
        x.fillRect(i * ts + ts * 0.3, j * ts + ts * 0.3, ts * 0.4, ts * 0.4);
      }
      crack21(x, S, 3);
      grain21(x, S, 800, 0.06, 140, 220);
    } else if (id === 'cl') {
      /* lona y toldo: trama gruesa con franjas */
      x.fillStyle = '#d2cec2'; x.fillRect(0, 0, S, S);
      for (j = 0; j < S; j += 8) {
        x.fillStyle = 'rgba(120,112,98,.16)'; x.fillRect(0, j, S, 3);
      }
      for (i = 0; i < S; i += 8) {
        x.fillStyle = 'rgba(230,226,214,.22)'; x.fillRect(i, 0, 3, S);
      }
      blotch21(x, S, 10, 0.10, 90, 150, 30);
      grain21(x, S, 1200, 0.06, 150, 235);
    } else if (id === 'cc') {
      /* hormigón armado con árido y junta de encofrado */
      x.fillStyle = '#c4c2ba'; x.fillRect(0, 0, S, S);
      blotch21(x, S, 20, 0.12, 150, 210, 34);
      for (i = 0; i < 1300; i++) {
        v = (150 + rn21() * 80) | 0;
        x.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 6) + ',.5)';
        x.fillRect(rn21() * S, rn21() * S, 1 + rn21() * 2, 1 + rn21() * 2);
      }
      x.fillStyle = 'rgba(80,78,72,.30)'; x.fillRect(0, 126, S, 3);
      crack21(x, S, 2);
    } else if (id === 'rl') {
      /* balasto de vía */
      x.fillStyle = '#7e7c76'; x.fillRect(0, 0, S, S);
      for (i = 0; i < 2000; i++) {
        v = (100 + rn21() * 90) | 0;
        x.fillStyle = 'rgb(' + v + ',' + v + ',' + (v - 6) + ')';
        x.beginPath();
        x.ellipse(rn21() * S, rn21() * S, 1.6 + rn21() * 3, 1.2 + rn21() * 2.4, rn21() * 3, 0, 6.283);
        x.fill();
      }
    } else if (id === 'tr') {
      /* tierra batida del puerto */
      x.fillStyle = '#6a665c'; x.fillRect(0, 0, S, S);
      blotch21(x, S, 30, 0.16, 50, 130, 46);
      for (i = 0; i < 900; i++) {
        v = (90 + rn21() * 70) | 0;
        x.fillStyle = 'rgba(' + v + ',' + (v - 4) + ',' + (v - 12) + ',.5)';
        x.fillRect(rn21() * S, rn21() * S, 1 + rn21() * 3, 1 + rn21() * 2);
      }
      crack21(x, S, 2);
    } else if (id === 'lv') {
      /* cuero curtido */
      x.fillStyle = '#b8a084'; x.fillRect(0, 0, S, S);
      blotch21(x, S, 34, 0.14, 120, 180, 18);
      for (i = 0; i < 500; i++) {
        x.fillStyle = 'rgba(110,84,60,' + (0.06 + rn21() * 0.14) + ')';
        x.beginPath(); x.ellipse(rn21() * S, rn21() * S, 1 + rn21() * 3, 1 + rn21() * 2, rn21() * 3, 0, 6.283); x.fill();
      }
      grain21(x, S, 700, 0.07, 140, 220);
    } else if (id === 'ml') {
      /* piedra caliza / mármol sucio para lápidas y escalinatas */
      x.fillStyle = '#d0caba'; x.fillRect(0, 0, S, S);
      blotch21(x, S, 22, 0.14, 140, 210, 40);
      for (i = 0; i < 16; i++) {
        x.strokeStyle = 'rgba(120,116,104,.22)';
        x.lineWidth = 1 + rn21() * 2;
        x.beginPath();
        var mx0 = rn21() * S, my0 = rn21() * S;
        x.moveTo(mx0, my0);
        x.bezierCurveTo(mx0 + 40, my0 + 30, mx0 + 20, my0 + 90, mx0 + 70, my0 + 120);
        x.stroke();
      }
      grain21(x, S, 900, 0.08, 150, 230);
    } else if (id === 'wa') {
      /* agua del puerto: ondulación fina y reflejos alargados */
      x.fillStyle = '#8a98a8'; x.fillRect(0, 0, S, S);
      for (i = 0; i < 260; i++) {
        var wy = rn21() * S, wlen = 20 + rn21() * 90;
        x.strokeStyle = 'rgba(' + (150 + rn21() * 90 | 0) + ',' + (170 + rn21() * 70 | 0) + ',' + (190 + rn21() * 60 | 0) + ',' + (0.05 + rn21() * 0.14) + ')';
        x.lineWidth = 0.8 + rn21() * 2.6;
        x.beginPath(); x.moveTo(rn21() * S, wy);
        x.quadraticCurveTo(rn21() * S, wy + (rn21() - 0.5) * 5, rn21() * S + wlen, wy + (rn21() - 0.5) * 3);
        x.stroke();
      }
      grain21(x, S, 900, 0.08, 90, 180);
    } else {
      grain21(x, S, 1600, 0.12, 150, 230);
    }
    TEX21[id] = c;
    return c;
  }

  function material21(id) {
    if (MT21[id]) return MT21[id];
    var cv = tex21(id);
    var tx = new T.CanvasTexture(cv);
    tx.wrapS = tx.wrapT = T.RepeatWrapping;
    try { tx.anisotropy = renderer.capabilities.getMaxAnisotropy(); } catch (e) { tx.anisotropy = 4; }
    /* Phong (no Lambert) porque el relieve por bumpMap sólo existe en Phong:
       con Lambert el aviso de Three.js lo descartaba y las superficies quedaban planas. */
    var mat = new T.MeshPhongMaterial({
      vertexColors: true, map: tx,
      bumpMap: (id === 'gl' || id === 'sb' || id === 'cl') ? null : tx,
      bumpScale: 0.12, specular: 0x101010, shininess: 4
    });
    mat.name = 'mat21_' + id;
    MT21[id] = mat;
    return mat;
  }

  /* ==========================================================================
     3. BATCHING Y COLISIONES (mismo patrón que v38_env)
     ========================================================================== */
  var Q21 = {}, SEC21 = 'r';
  var DRY21 = null;   /* lista de huellas mientras furn21 ensaya una disposición (sin dibujar ni colisionar) */
  var BID21 = 0, BCNT21 = 0, GID21 = 0;   /* id del edificio en construcción (hs21/hollow21) */

  function q21(m) {
    var k = SEC21 + '|' + MAT21 + '|' + (m === 'c' ? 'c' : 'r');
    return Q21[k] || (Q21[k] = PB());
  }
  function bx21(w, h, d, c, x, y, z, rx, ry, rz, m) {
    pBox(q21(m), w, h, d, c, X21 + x, y, z, rx || 0, ry || 0, rz || 0);
  }
  function cy21(a, b, h, c, x, y, z, rx, ry, rz, s, m) {
    pCyl(q21(m), a, b, h, c, X21 + x, y, z, rx || 0, ry || 0, rz || 0, s || 8);
  }
  function ge21(g, c, x, y, z, rx, ry, rz, sx, sy, sz, m) {
    pa(q21(m), g, c, X21 + x, y, z, rx || 0, ry || 0, rz || 0,
      sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
  }
  function bm21(c, x0, y0, z0, x1, y1, z1, th) {
    var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    var L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.01;
    pBox(q21(), th, L, th, c, X21 + (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2,
      Math.atan2(dz, dy), 0, -Math.asin(cl21(dx / L, -1, 1)));
  }
  function ob21(x, z, hw, hd, h, y0, st) {
    if (DRY21) return {};      /* ensayo de mobiliario (furn21): no se registra colisión */
    var base = vfl21(x, z);
    var o = { x: X21 + x, z: z, hw: hw, hd: hd, h: h + base, y0: y0 || base };
    if (BID21) o.bid = BID21;     /* edificio al que pertenece (auditoría de solapamientos) */
    if (window.__obSrc) { try { o.src = String(new Error().stack).split('\n').slice(2, 4).join(' < ').replace(/\s+/g, ' ').slice(0, 160); } catch (eS) { } }   /* sólo en diagnóstico */
    if (st) o.step = true;
    obstB.push(o);
    return o;
  }
  function cv21(x, z, r) { covers.push({ x: X21 + x, z: z, r: r || 1.4 }); }

  function kit21(cx, cz, a) {
    var c = Math.cos(a), s = Math.sin(a);
    var P = function (u, v) { return [cx + u * c + v * s, cz - u * s + v * c]; };
    return {
      a: a, P: P,
      b: function (w, h, d, col, u, y, v, rx, ry, rz, m) {
        var p = P(u, v); bx21(w, h, d, col, p[0], y, p[1], rx || 0, a + (ry || 0), rz || 0, m);
      },
      cy: function (r1, r2, h, col, u, y, v, rx, ry, rz, sg, m) {
        var p = P(u, v); cy21(r1, r2, h, col, p[0], y, p[1], rx || 0, a + (ry || 0), rz || 0, sg, m);
      },
      g: function (g, col, u, y, v, rx, ry, rz, sx, sy, sz, m) {
        var p = P(u, v); ge21(g, col, p[0], y, p[1], rx || 0, a + (ry || 0), rz || 0, sx, sy, sz, m);
      },
      ob: function (u, v, hu, hv, h, y0) {
        var p = P(u, v), sw = Math.abs(s) > 0.5;
        return ob21(p[0], p[1], sw ? hv : hu, sw ? hu : hv, h, y0);
      }
    };
  }

  /* ==========================================================================
     4. MUROS CON HUECOS REALES (puertas, ventanas, troneras)
     wall21(K, face, largo, espesor, base, alto, color, huecos)
     hueco = [a0,a1,y0,y1] en coordenadas locales a lo largo de la fachada
     ========================================================================== */
  function wall21(K, face, flen, th, base, top, col, holes, m) {
    var list = (holes || []).slice().sort(function (p, q) { return p[0] - q[0]; });
    var segs = [], pos = 0, i, hp;
    for (i = 0; i < list.length; i++) {
      hp = list[i];
      if (hp[0] > pos) segs.push([pos, hp[0], base, top]);
      if (hp[2] > base + 0.02) segs.push([hp[0], hp[1], base, hp[2]]);
      if (hp[3] < top - 0.02) segs.push([hp[0], hp[1], hp[3], top]);
      if (hp[1] > pos) pos = hp[1];
    }
    if (pos < flen) segs.push([pos, flen, base, top]);
    return segs;
  }

  /* ==========================================================================
     4.b ARQUITECTURA v2 · fachadas con vanos reales
     Convenciones (todas las piezas de este bloque):
       · Cara 'n' = -z, 's' = +z, 'w' = -x, 'e' = +x del kit (K.P gira con el edificio).
       · fc21(K,o,cara) da un marco de FACHADA: .b(ancho,alto,fondo,col,al,y,ou) coloca una
         caja con `al` a lo largo de la fachada y `ou` = distancia hacia fuera desde el plano
         del muro (negativo = dentro del muro); .pl(...) un plano que mira hacia fuera.
       · skin21 construye el muro como PIEZAS ALREDEDOR de los vanos (nunca una caja maciza
         con un marco pegado): el vidrio queda al fondo del vano y el alféizar, el cabecero y
         las jambas son geometría real, sin caras coplanares.
       · Geometría fusionada por sector/material (PB) con origen local (ver merge21).
     ========================================================================== */
  var GPL21 = null;
  function gPl21() { return GPL21 || (GPL21 = new T.PlaneGeometry(1, 1)); }
  function lod21() { try { return (typeof G !== 'undefined' && G.detail !== undefined) ? +G.detail : 1; } catch (e) { return 1; } }

  function fc21(K, o, face) {
    var ns = face === 'n' || face === 's', sg = (face === 'n' || face === 'w') ? -1 : 1;
    var half = ns ? o.d / 2 : o.w / 2;
    var ryF = face === 'n' ? Math.PI : face === 's' ? 0 : face === 'e' ? Math.PI / 2 : -Math.PI / 2;
    var F = { ns: ns, sg: sg, half: half, L: ns ? o.w : o.d, face: face, K: K };
    /* caja: ancho a lo largo de la fachada, alto, fondo (hacia fuera); tilt = inclinación
       que baja el borde exterior (toldos, tejadillos) */
    F.b = function (wd, h, dp, col, al, y, ou, m, tilt) {
      var c = sg * (half + ou), rx = 0, rz = 0;
      if (tilt) { if (ns) rx = sg * tilt; else rz = -sg * tilt; }
      if (ns) K.b(wd, h, dp, col, al, y, c, rx, 0, rz, m);
      else K.b(dp, h, wd, col, c, y, al, rx, 0, rz, m);
    };
    F.pl = function (wd, h, col, al, y, ou, m) {
      var c = sg * (half + ou);
      if (ns) K.g(gPl21(), col, al, y, c, 0, ryF, 0, wd, h, 1, m);
      else K.g(gPl21(), col, c, y, al, 0, ryF, 0, wd, h, 1, m);
    };
    F.cy = function (r1, r2, h, col, al, y, ou, sgm, m) {
      var c = sg * (half + ou);
      if (ns) K.cy(r1, r2, h, col, al, y, c, 0, 0, 0, sgm, m); else K.cy(r1, r2, h, col, c, y, al, 0, 0, 0, sgm, m);
    };
    F.P = function (al, ou) { var c = sg * (half + ou); return ns ? K.P(al, c) : K.P(c, al); };
    F.ry = function () { return K.a + ryF; };
    return F;
  }

  /* muro con vanos: descompone la fachada en cajas (bandas + pilares) alrededor de las
     aberturas ops=[{a0,a1,y0,y1}] y fusiona las contiguas. Devuelve las piezas. */
  function skin21(F, lo, hi, h, r, col, mat, ops, ob, ou0) {
    var ys = [0, h], i, j, Y = [], out = [], open = {}, segs = [];
    for (i = 0; i < ops.length; i++) { ys.push(cl21(ops[i].y0, 0, h)); ys.push(cl21(ops[i].y1, 0, h)); }
    ys.sort(function (a, b) { return a - b; });
    Y.push(ys[0]);
    for (i = 1; i < ys.length; i++) if (ys[i] - Y[Y.length - 1] > 0.01) Y.push(ys[i]);
    for (i = 0; i + 1 < Y.length; i++) {
      var ya = Y[i], yb = Y[i + 1], act = [];
      for (j = 0; j < ops.length; j++) if (ops[j].y0 <= ya + 0.011 && ops[j].y1 >= yb - 0.011) act.push(ops[j]);
      act.sort(function (p, q) { return p.a0 - q.a0; });
      var pos = lo, free = [];
      for (j = 0; j < act.length; j++) {
        if (act[j].a0 > pos + 0.03) free.push([pos, act[j].a0]);
        if (act[j].a1 > pos) pos = act[j].a1;
      }
      if (hi > pos + 0.03) free.push([pos, hi]);
      var nxt = {};
      for (j = 0; j < free.length; j++) {
        var k = free[j][0].toFixed(3) + '|' + free[j][1].toFixed(3), sgm = open[k];
        if (sgm) { sgm.yb = yb; nxt[k] = sgm; } else { sgm = { a0: free[j][0], a1: free[j][1], ya: ya, yb: yb }; nxt[k] = sgm; segs.push(sgm); }
      }
      open = nxt;
    }
    mt21(mat, function () {
      for (var s = 0; s < segs.length; s++) {
        var g = segs[s];
        F.b(g.a1 - g.a0, g.yb - g.ya, r, col, (g.a0 + g.a1) / 2, (g.ya + g.yb) / 2, (ou0 || 0) - r / 2, 'c');
      }
    });
    if (ob) for (var t = 0; t < segs.length; t++) ob(segs[t]);
    return segs;
  }

  /* ventana empotrada: vidrio plano al fondo del vano, parteluces, alféizar y cabecero
     reales, contraventanas abiertas. y0 = borde inferior del vano. */
  function win21(F, o, al, y0, ww, hh, lit, r, shut) {
    var trim = o.trim || 0xd8ccb4, lod = lod21(), y1 = y0 + hh;
    mt21('ml', function () {
      F.b(ww + 0.40, 0.12, 0.27, shade(trim, 0.92), al, y0 - 0.03, 0.135);          /* alféizar */
      F.b(ww + 0.34, 0.14, 0.17, trim, al, y1 + 0.07, 0.085);                         /* cabecero */
    });
    mt21('gl', function () {
      F.pl(ww + 0.04, hh, lit ? 0xd8a45a : (o.int ? 0x241c14 : 0x14181c), al, y0 + hh / 2, -r + 0.06);
    });
    if (lod >= 1) {
      mt21('wd', function () {
        F.pl(0.05, hh, shade(trim, 0.8), al, y0 + hh / 2, -r + 0.09);
        F.pl(ww, 0.05, shade(trim, 0.8), al, y0 + hh * 0.62, -r + 0.09);
        if (shut) {
          F.b(0.32, hh + 0.10, 0.05, shut, al - ww / 2 - 0.19, y0 + hh / 2, 0.025);
          F.b(0.32, hh + 0.10, 0.05, shut, al + ww / 2 + 0.19, y0 + hh / 2, 0.025);
        }
      });
    }
  }

  /* balcón con losa apoyada en la fachada, ménsulas y barandilla (sólo visual, no tapa tiros) */
  function balcony21(F, o, al, yTop, wide) {
    var col = o.trim || 0xd0c4ac, rail = 0x2a2a28, lod = lod21(), dp = 0.95;
    mt21('ml', function () {
      F.b(wide, 0.14, dp + 0.05, shade(col, 0.94), al, yTop - 0.07, dp / 2 - 0.02);
      if (lod >= 1) for (var s = -1; s <= 1; s += 2) F.b(0.12, 0.34, 0.50, col, al + s * (wide / 2 - 0.12), yTop - 0.31, 0.27);
    });
    mt21('ru', function () {
      var ou = dp - 0.06, top = yTop + 1.0, n = lod >= 1 ? 5 : 3, i;
      F.b(wide, 0.06, 0.06, rail, al, top, ou);
      F.b(wide, 0.05, 0.05, rail, al, yTop + 0.16, ou);
      for (i = 0; i < n; i++) F.b(0.04, 1.0, 0.04, rail, al - wide / 2 + 0.1 + i * (wide - 0.2) / (n - 1), yTop + 0.5, ou);
      for (var s2 = -1; s2 <= 1; s2 += 2) {
        F.b(0.06, 0.06, dp - 0.06, rail, al + s2 * (wide / 2 - 0.03), top, (dp - 0.06) / 2);
        F.b(0.05, 1.0, 0.05, rail, al + s2 * (wide / 2 - 0.04), yTop + 0.5, 0.30);
      }
    });
  }

  /* toldo de lona con brazos que salen del muro (sin postes en la acera) */
  function awning21(F, o, al, y, wide) {
    var col = [0x8a2e22, 0x2e4a5a, 0x5a4a2a][(r21() * 3) | 0], ang = 0.30, L = 1.5;
    mt21('cl', function () {
      F.b(wide, 0.06, L, col, al, y - Math.sin(ang) * L / 2 + 0.03, Math.cos(ang) * L / 2 - 0.02, 'c', ang);
      F.b(wide, 0.24, 0.05, shade(col, 0.8), al, y - Math.sin(ang) * L - 0.10, Math.cos(ang) * L, 'c');
    });
    mt21('ru', function () {
      for (var s = -1; s <= 1; s += 2) F.b(0.04, 0.04, L, 0x3a3a34, al + s * (wide / 2 - 0.05), y - Math.sin(ang) * L / 2 - 0.05, Math.cos(ang) * L / 2 - 0.02, 'c', ang);
    });
  }

  /* puerta con jambas, dintel y cornisa de piedra; hoja empotrada en el vano */
  function door21h(F, o, al, dw, qh, trim, open) {
    mt21('ml', function () {
      for (var s = -1; s <= 1; s += 2) F.b(0.18, qh + 0.02, 0.09, trim, al + s * (dw / 2 + 0.07), (qh + 0.02) / 2, 0.045);
      F.b(dw + 0.50, 0.20, 0.17, trim, al, qh + 0.10, 0.085);
      F.b(dw + 0.72, 0.09, 0.30, shade(trim, 0.88), al, qh + 0.245, 0.15);
      F.b(dw + 0.50, 0.14, 0.70, shade(trim, 0.8), al, 0.07, 0.35);                    /* peldaño */
    });
    mt21('wd', function () {
      var lf = open ? 0 : 1;
      if (lf) {
        F.b(dw - 0.04, qh - 0.04, 0.08, 0x4a3020, al, (qh - 0.04) / 2 + 0.02, -0.12);   /* hoja */
        F.b(dw - 0.40, 0.70, 0.04, 0x3a2416, al, qh * 0.68, -0.07);
        F.b(dw - 0.40, 0.84, 0.04, 0x3a2416, al, qh * 0.30, -0.07);
      }
    });
    if (!open) mt21('ru', function () { F.b(0.09, 0.09, 0.07, 0x8a7a4a, al + dw / 2 - 0.2, qh * 0.46, -0.05); });
  }

  /* escaparate de comercio EMPOTRADO (marco de madera, cristal, mercancía, rótulo y toldo) */
  function shop21(F, o, off, wide, trim, hasDoor) {
    var y1 = 2.9, lod = lod21();
    mt21('wd', function () {
      F.b(wide + 0.50, 0.30, 0.18, trim, off, y1 + 0.15, 0.09);
      for (var s = -1; s <= 1; s += 2) F.b(0.26, y1 + 0.02, 0.12, trim, off + s * (wide / 2 + 0.05), (y1 + 0.02) / 2, 0.06);
      F.b(wide, 0.14, 0.22, trim, off, 0.29, 0.11);
      if (lod >= 1) F.b(0.08, y1 - 0.4, 0.04, trim, off, (y1 + 0.2) / 2, -0.08);
    });
    mt21('gl', function () { F.pl(wide + 0.04, y1 - 0.22, 0x9aa8b4, off, (y1 + 0.22) / 2, -0.12); });
    for (var i = 0; i < 4; i++) {
      var u = off - wide / 2 + 0.6 + i * (wide - 1.2) / 3, hh = 0.34 + r21() * 0.3;
      mt21('wd', function () { F.b(0.30, hh, 0.12, [0x7a5a3a, 0x4a5a4a, 0x8a6a4a, 0x5a4a5a][i], u, 0.36 + hh / 2, -0.19); });
    }
    if (hasDoor) mt21('wd', function () { F.b(1.0, 2.1, 0.06, 0x4a3020, off, 1.27, -0.08); });
    mt21('ml', function () { F.b(wide + 0.3, 0.14, 0.9, 0xc8c2b2, off, 0.07, 0.45); });
  }

  /* farol colgante junto a la entrada */
  function hangingLamp21(F, al, y, ou) {
    /* brazo de hierro que sale del muro, varilla y farol colgado de su extremo */
    mt21('wm', function () {
      F.b(0.05, 0.05, ou + 0.05, 0x3a3a34, al, y + 0.25, ou / 2 + 0.0);
      F.b(0.03, 0.34, 0.03, 0x3a3a34, al, y + 0.08, ou);
      F.b(0.26, 0.05, 0.26, 0x3a3a34, al, y - 0.12, ou);
    });
    mt21('gl', function () { F.b(0.20, 0.32, 0.20, 0xffd890, al, y - 0.30, ou); });
  }

  /* dovelas de un arco de medio punto sobre la fachada (ahora con el giro correcto) */
  function arch21(F, al, y0, r, col) {
    var n = 9, ns = F.ns;
    mt21('ml', function () { archIn21(F, al, y0, r, col, n, ns); });
  }
  function archIn21(F, al, y0, r, col, n, ns) {
    for (var i = 0; i < n; i++) {
      var a = Math.PI * (i + 0.5) / n, u = Math.cos(a) * r, v = Math.sin(a) * r + y0, seg = 0.30;
      if (ns) F.K.b(seg, r * 0.36, 0.22, col, al + u, v, F.sg * (F.half + 0.05), 0, 0, a - Math.PI / 2);
      else F.K.b(0.22, r * 0.36, seg, col, F.sg * (F.half + 0.05), v, al + u, a - Math.PI / 2, 0, 0);
    }
    if (ns) F.K.b(0.42, r * 0.42, 0.30, shade(col, 1.06), al, y0 + r, F.sg * (F.half + 0.05));
    else F.K.b(0.30, r * 0.42, 0.42, shade(col, 1.06), F.sg * (F.half + 0.05), y0 + r, al);
  }

  /* bajante de zinc de una sola pieza con abrazaderas (no sobrepasa la cornisa) */
  function drain21(F, al, h) {
    mt21('wm', function () {
      F.cy(0.07, 0.07, h - 0.45, 0x8a8a80, al, (h - 0.45) / 2 + 0.2, 0.16, 6);
      F.b(0.12, 0.10, 0.20, 0x6a6a62, al, h - 0.5, 0.12);
      F.cy(0.10, 0.10, 0.3, 0x6a6a62, al, 0.30, 0.16, 6);
      for (var k = 1; k <= 3; k++) F.b(0.16, 0.05, 0.12, 0x5a5a52, al, k * (h - 1) / 4 + 0.4, 0.10);
    });
  }

  /* jardinera con flores en el alféizar */
  function windowBox21(F, al, y, wide) {
    mt21('wd', function () { F.b(wide, 0.24, 0.30, 0x6a4a30, al, y, 0.15); });
    if (lod21() < 1) return;
    mt21('cl', function () {
      for (var i = 0; i < 4; i++) {
        var u = al - wide / 2 + (i + 0.5) * wide / 4;
        F.b(0.18, 0.20, 0.20, [0x8a3a3a, 0xb85a4a, 0xc8a24a, 0x7a3a5a][i], u, y + 0.20, 0.15);
      }
    });
  }

  /* sillares de esquina alternos (esquinazo): sólo en las 4 aristas, sin sobrepasar la cornisa */
  function quoins21(K, o, h) {
    if (lod21() < 1) return;
    var w = o.w, d = o.d, n = Math.floor((h - 0.9) / 0.62);
    mt21('st', function () {
      for (var c = 0; c < 4; c++) {
        var sx = (c === 0 || c === 2) ? -1 : 1, sz = (c < 2) ? -1 : 1;
        for (var i = 0; i < n; i++) {
          var wide = (i % 2) ? 0.42 : 0.72;
          K.b(wide, 0.58, wide, 0xcabfa8, sx * (w / 2 - wide / 2 + 0.06), 0.62 + i * 0.62, sz * (d / 2 - wide / 2 + 0.06));
        }
      }
    });
  }

  /* ==========================================================================
     5. EDIFICIOS · cubiertas
     ========================================================================== */
  var PL21 = [0xd8c8a8, 0xcfb894, 0xc8b090, 0xd8c2a0, 0xc0a888, 0xbfae94, 0xd2bc9a];
  var TR21 = [0x9a4a32, 0x8a4030, 0x7a4a3a, 0x6a4a38, 0x8a5a3a];
  var SH21 = [0x2e5a52, 0x3a4a3a, 0x5a3a2a, 0x4a3a2a, 0x2a3a44];

  /* tejado a dos aguas: prisma de remate (frontones) + dos faldones EXACTAMENTE sobre la
     pendiente con alero y canalón en su borde, cumbrera y chimenea apoyada en la pendiente.
     El cuerpo del edificio termina en y=h. Devuelve la altura de la cumbrera sobre h. */
  function roofGable21(K, o, h, w, d, rc, tc) {
    var rh = Math.min(d * 0.34, 3.2), ang = Math.atan2(rh, d / 2), sn = Math.sin(ang), cs = Math.cos(ang);
    var t = 0.14, e0 = 0.5, r0 = 0.12, Ls = Math.hypot(d / 2, rh) + e0 + r0, wall = o.wall || tc || 0xd8ccb0;
    mt21(o.mat || 'pl', function () { K.g(gTri17(), wall, 0, h - 0.02, 0, 0, 0, 0, w - 0.04, rh + 0.02, d - 0.04, 'c'); });
    mt21('rf', function () {
      for (var s = -1; s <= 1; s += 2) {
        var yc = h + rh / 2 - sn * (e0 - r0) / 2 + cs * (t / 2 - 0.02);
        var zc = s * (d / 4 + cs * (e0 - r0) / 2 + sn * (t / 2 - 0.02));
        K.b(w + (s > 0 ? 0.70 : 0.76), t, Ls, shade(rc, s > 0 ? 1 : 0.94), 0, yc, zc, s * ang, 0, 0, 'c');
      }
    });
    mt21('wm', function () {
      for (var s = -1; s <= 1; s += 2) {
        /* canalón en el borde bajo del faldón */
        K.b(w + 0.82, 0.10, 0.12, 0x5a5a52, 0, h - sn * e0 - 0.02, s * (d / 2 + cs * e0 + 0.02));
      }
    });
    mt21('ml', function () {
      K.b(w + 0.74, 0.14, 0.34, shade(tc || rc, 0.72), 0, h + rh + 0.12, 0);              /* cumbrera */
    });
    /* ventana de buhardilla en cada hastial */
    if (rh > 1.4) {
      mt21('gl', function () {
        for (var sx = -1; sx <= 1; sx += 2) K.g(gPl21(), 0x14181c, sx * (w / 2 - 0.02 + 0.03), h + rh * 0.30, 0, 0, sx * Math.PI / 2, 0, 0.8, 0.8, 1);
      });
      mt21('ml', function () {
        for (var sx2 = -1; sx2 <= 1; sx2 += 2) K.g(gPl21(), shade(tc || rc, 1.0), sx2 * (w / 2 - 0.02 + 0.012), h + rh * 0.30, 0, 0, sx2 * Math.PI / 2, 0, 1.1, 1.1, 1);
      });
    }
    /* chimenea sobre la pendiente: base enterrada en el faldón, sube por encima de la cumbrera */
    if (o.chimney !== false && (o.chimneyAlways || r21() < 0.7)) {
      var cx = (r21() - 0.5) * w * 0.55, cz = (r21() < 0.5 ? -1 : 1) * d * 0.17;
      var surf = h + rh * (1 - Math.abs(cz) / (d / 2)), top = h + rh + 0.9, bot = surf - 0.45;
      mt21('bk', function () { K.b(0.7, top - bot, 0.7, shade(wall, 0.9), cx, (top + bot) / 2, cz, 0, 0, 0, 'c'); });
      mt21('ml', function () {
        K.b(0.9, 0.14, 0.9, 0x3a3a36, cx, top + 0.05, cz);
        K.cy(0.30, 0.22, 0.34, 0x7a4a34, cx, top + 0.29, cz, 0, 0, 0, 8);
      });
    }
    return rh;
  }

  /* azotea con pretil, albardilla, solado y elementos de azotea APOYADOS (caseta, depósito, antena) */
  function flatRoof21(K, o, h, w, d, rc, trim, opt) {
    opt = opt || {};
    var pH = opt.parapet || 1.0, lod = lod21();
    mt21('ml', function () {
      for (var s = -1; s <= 1; s += 2) {
        K.b(w + 0.24, pH, 0.30, trim, 0, h - 0.02 + pH / 2, s * (d / 2 - 0.03));
        K.b(0.30, pH, d - 0.36, trim, s * (w / 2 - 0.03), h - 0.02 + pH / 2, 0);
        K.b(w + 0.40, 0.08, 0.42, shade(trim, 0.9), 0, h - 0.02 + pH + 0.04, s * (d / 2 - 0.03));
        K.b(0.42, 0.08, d - 0.48, shade(trim, 0.9), s * (w / 2 - 0.03), h - 0.02 + pH + 0.04, 0);
      }
    });
    mt21('cc', function () { K.b(w - 0.2, 0.16, d - 0.2, shade(rc, 0.72), 0, h + 0.04, 0, 0, 0, 0); });
    if (opt.props === false) return;
    var top = h + 0.12;
    if (w >= 9 && d >= 8 && r21() < 0.5) {                                         /* caseta de escalera */
      var cx = (r21() < 0.5 ? -1 : 1) * (w / 2 - 2.4), cz = (r21() < 0.5 ? -1 : 1) * (d / 2 - 2.4);
      mt21(o.mat || 'pl', function () {
        K.b(2.2, 2.3, 2.4, shade(o.wall || 0xd0c4a8, 0.94), cx, top + 1.15, cz, 0, 0, 0, 'c');
      });
      mt21('ml', function () { K.b(2.6, 0.16, 2.8, shade(trim, 0.85), cx, top + 2.38, cz); });
      mt21('wd', function () { K.b(0.9, 1.9, 0.06, 0x3a2416, cx, top + 0.95, cz + 1.23); });
    }
    if (r21() < 0.6) {                                                             /* depósito de agua */
      var tx = (r21() - 0.5) * (w - 4) * 0.8, tz = (r21() - 0.5) * (d - 4) * 0.8;
      mt21('wm', function () {
        for (var lx = -1; lx <= 1; lx += 2) for (var lz = -1; lz <= 1; lz += 2) K.b(0.10, 0.50, 0.10, 0x3a3a34, tx + lx * 0.38, top + 0.225, tz + lz * 0.38);
        K.cy(0.55, 0.55, 1.1, 0x4a4a44, tx, top + 0.45 + 0.55, tz, 0, 0, 0, 10);
      });
    }
    if (r21() < 0.5) {                                                             /* antena */
      var ax = (r21() - 0.5) * w * 0.4, az = (r21() - 0.5) * d * 0.4;
      mt21('ru', function () {
        K.cy(0.04, 0.04, 2.4, 0x3a3a34, ax, top + 1.15, az, 0, 0, 0, 5);
        K.b(0.9, 0.04, 0.04, 0x3a3a34, ax, top + 2.3, az);
        K.b(0.6, 0.04, 0.04, 0x3a3a34, ax, top + 2.05, az);
      });
    }
    if (o.chimney !== false && r21() < 0.5) {                                      /* chimenea de obra */
      var hx = (r21() - 0.5) * w * 0.55, hz = (r21() - 0.5) * d * 0.5, chh = 1.3 + r21() * 0.8;
      mt21('bk', function () { K.b(0.7, chh, 0.7, shade(o.wall || 0xd0c4a8, 0.9), hx, top + chh / 2 - 0.05, hz, 0, 0, 0, 'c'); });
      mt21('ml', function () {
        K.b(0.9, 0.14, 0.9, 0x3a3a36, hx, top + chh + 0.02, hz);
        K.cy(0.30, 0.22, 0.34, 0x7a4a34, hx, top + chh + 0.26, hz, 0, 0, 0, 8);
      });
    }
  }

  /* cable con caída (catenaria aproximada) */
  function wire21(x0, y0, z0, x1, y1, z1, sag, col) {
    var n = 5;
    for (var i = 0; i < n; i++) {
      var t0 = i / n, t1 = (i + 1) / n;
      var ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0;
      var bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
      var ay = y0 + (y1 - y0) * t0 - Math.sin(t0 * Math.PI) * (sag || 0.6);
      var by = y0 + (y1 - y0) * t1 - Math.sin(t1 * Math.PI) * (sag || 0.6);
      bm21(col || 0x1c1c1a, ax, ay, az, bx, by, bz, 0.03);
    }
  }

  /* alambrada de espino */
  function barbed21(x0, z0, x1, z1, h) {
    var L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 2.6));
    h = h || 1.5;
    for (var i = 0; i <= n; i++) {
      var t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      mt21('ru', function () { cy21(0.05, 0.06, h, 0x4a4640, x, vfl21(x, z) + h / 2, z, 0, 0, 0, 5, 'r'); });
    }
    for (var k = 0; k < n; k++) {
      var t0 = k / n, t1 = (k + 1) / n;
      var ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0;
      var bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
      for (var w = 0; w < 3; w++) {
        var yy = vfl21(ax, az) + 0.35 + w * (h - 0.4) / 2;
        bm21(0x2a2a26, ax, yy, az, bx, yy, bz, 0.022);
        for (var b = 0; b < 3; b++) {
          var tt = (b + 0.5) / 3;
          bx21(0.10, 0.10, 0.10, 0x3a3a34, ax + (bx - ax) * tt, yy, az + (bz - az) * tt, 0.6, 0.6, 0.6);
        }
      }
    }
  }

  /* red de pesca sobre bastidor (Barrio de los Pescadores) */
  function net21(x, z, h, ry) {
    var y = vfl21(x, z), c = Math.cos(ry), s = Math.sin(ry);
    var P = function (u, v) { return [x + u * c + v * s, z - u * s + v * c]; };
    mt21('wd', function () {
      for (var i = -1; i <= 1; i += 2) {
        var p = P(i * 1.9, 0);
        cy21(0.09, 0.11, h, 0x6a5238, p[0], y + h / 2, p[1], 0, 0, 0, 6);
      }
      var a = P(-1.9, 0), b = P(1.9, 0);
      bm21(0x6a5238, a[0], y + h - 0.1, a[1], b[0], y + h - 0.1, b[1], 0.07);
    });
    mt21('cl', function () {
      var p0 = P(-1.75, 0.02), p1 = P(1.75, 0.02);
      bx21(3.5, h - 0.5, 0.05, 0x3a4a42, (p0[0] + p1[0]) / 2, y + (h - 0.5) / 2, (p0[1] + p1[1]) / 2, 0, ry, 0, 'r');
      /* flotadores de corcho */
      for (var i = 0; i < 5; i++) {
        var p = P(-1.5 + i * 0.75, 0.06);
        ge21(gSph(0.11, 6, 5), 0xb89a5a, p[0], y + h - 0.5, p[1], 0, 0, 0, 1, 1, 1, 'r');
      }
    });
    ob21(x, z, 2.0, 0.4, h);
  }

  /* cajas apiladas / sacos / palés de almacén */
  function pallet21(x, z, ry) {
    var y = vfl21(x, z);
    mt21('wd', function () {
      for (var i = 0; i < 4; i++) bx21(1.2, 0.08, 0.16, 0x6a5236, x, y + 0.14, z - 0.5 + i * 0.33, 0, ry || 0, 0, 'c');
      bx21(1.2, 0.12, 0.10, 0x5a4228, x, y + 0.06, z + 0.5, 0, ry || 0, 0);
      bx21(1.2, 0.12, 0.10, 0x5a4228, x, y + 0.06, z - 0.5, 0, ry || 0, 0);
    });
  }
  function sacks21(x, z, n) {
    for (var i = 0; i < n; i++) {
      var ox = (i % 3) * 0.62, oz = ((i / 3) | 0) * 0.55;
      mt21('sb', function () {
        bx21(0.56, 0.34, 0.46, 0xb0a488, x + ox, vfl21(x, z) + 0.17 + ((i / 3) | 0) * 0.02, z + oz, 0.1, r21() * 3, 0.06, 'r');
      });
    }
    ob21(x + 0.6, z + 0.4, 1.0, 0.8, 0.5);
  }

  /* banco público de madera y hierro */
  function bench21(x, z, ry) {
    var y = vfl21(x, z);
    mt21('wd', function () {
      for (var i = 0; i < 3; i++) bx21(1.9, 0.07, 0.14, 0x6a5238, x, y + 0.46, z - 0.16 + i * 0.16, 0, ry || 0, 0);
      for (var k = 0; k < 2; k++) bx21(1.9, 0.14, 0.06, 0x6a5238, x, y + 0.72 + k * 0.16, z - 0.24, 0, ry || 0, 0);
    });
    mt21('ru', function () {
      for (var s = -1; s <= 1; s += 2) {
        bx21(0.08, 0.46, 0.5, 0x3a3a34, x + s * 0.85, y + 0.23, z, 0, ry || 0, 0);
        bx21(0.08, 0.44, 0.07, 0x3a3a34, x + s * 0.85, y + 0.7, z - 0.24, 0.1, ry || 0, 0);
      }
    });
  }

  /* carretilla de mano con cajas */
  function handcart21(x, z, ry) {
    var y = vfl21(x, z);
    mt21('wd', function () {
      bx21(1.5, 0.12, 1.0, 0x6a5236, x, y + 0.62, z, 0, ry || 0, 0, 'c');
      bx21(1.5, 0.4, 0.08, 0x5a4228, x, y + 0.86, z + 0.5, 0, ry || 0, 0);
      bx21(1.5, 0.4, 0.08, 0x5a4228, x, y + 0.86, z - 0.5, 0, ry || 0, 0);
      bx21(0.6, 0.08, 0.08, 0x5a4228, x - 0.8, y + 0.85, z + 0.5, 0, ry || 0, 0);
      bx21(0.6, 0.08, 0.08, 0x5a4228, x - 0.8, y + 0.85, z - 0.5, 0, ry || 0, 0);
    });
    cy21(0.34, 0.34, 0.12, 0x2a2a26, x + 0.6, y + 0.34, z, 1.5708, 0, 1.5708, 10, 'r');
    mt21('wd', function () { bx21(0.7, 0.5, 0.6, 0x8a6a44, x + 0.1, y + 0.94, z, 0, 0.2, 0, 'c'); });
    ob21(x, z, 0.9, 0.6, 0.9);
  }

  /* bici de reparto apoyada en la pared */
  function bicycle21(x, z, ry) {
    var y = vfl21(x, z), c = Math.cos(ry || 0), s = Math.sin(ry || 0);
    mt21('ru', function () {
      for (var i = -1; i <= 1; i += 2) {
        cy21(0.33, 0.33, 0.05, 0x2a2a26, x + i * 0.55 * c, y + 0.33, z - i * 0.55 * s, 1.5708, 0, ry || 0, 12, 'r');
      }
      bm21(0x3a3a34, x - 0.55 * c, y + 0.33, z + 0.55 * s, x + 0.2 * c, y + 0.66, z - 0.2 * s, 0.03);
      bm21(0x3a3a34, x + 0.2 * c, y + 0.66, z - 0.2 * s, x + 0.55 * c, y + 0.33, z - 0.55 * s, 0.03);
      bm21(0x3a3a34, x - 0.55 * c, y + 0.33, z + 0.55 * s, x + 0.55 * c, y + 0.33, z - 0.55 * s, 0.03);
      bm21(0x3a3a34, x + 0.55 * c, y + 0.33, z - 0.55 * s, x + 0.6 * c, y + 0.95, z - 0.6 * s, 0.03);
      bx21(0.5, 0.05, 0.05, 0x3a3a34, x + 0.6 * c, y + 0.95, z - 0.6 * s, 0, ry || 0, 0);
      bx21(0.24, 0.06, 0.14, 0x2a2420, x + 0.2 * c, y + 0.72, z - 0.2 * s, 0, ry || 0, 0);
    });
  }

  /* escalinata de piedra adosada */
  function stoop21(x, z, w, d, h, ry) {
    var n = Math.max(2, Math.round(h / 0.18));
    for (var i = 0; i < n; i++) {
      mt21('ml', function () {
        bx21(w, 0.18, d * (1 - i / n), 0xc4beae, x, vfl21(x, z) + 0.09 + i * 0.18, z + (d * i / n) / 2, 0, ry || 0, 0, 'c');
      });
    }
    ob21(x, z + d * 0.25, w / 2, d * 0.4, h);
  }

  /* ==========================================================================
     4.c RÓTULOS, CARTELES Y MOBILIARIO INTERIOR
     ========================================================================== */
  var SIGN21 = {}, POST21 = {};

  function signTex21(text) {
    if (SIGN21[text]) return SIGN21[text];
    var W = 512, H = 104, c = cv21b(64);
    c.width = W; c.height = H;
    var x = c.getContext('2d');
    x.fillStyle = '#c8bda2'; x.fillRect(0, 0, W, H);
    /* tablas y veta */
    for (var i = 0; i < 4; i++) {
      x.fillStyle = 'rgba(120,100,74,.16)';
      x.fillRect(0, i * (H / 4), W, 2);
    }
    for (i = 0; i < 90; i++) {
      x.strokeStyle = 'rgba(110,90,64,' + (0.04 + rn21() * 0.08) + ')';
      x.lineWidth = 1;
      var gy = rn21() * H;
      x.beginPath(); x.moveTo(0, gy);
      x.bezierCurveTo(W * 0.3, gy + (rn21() - 0.5) * 6, W * 0.7, gy + (rn21() - 0.5) * 6, W, gy);
      x.stroke();
    }
    /* marco pintado */
    x.strokeStyle = 'rgba(52,40,30,.55)'; x.lineWidth = 6;
    x.strokeRect(5, 5, W - 10, H - 10);
    /* texto */
    x.fillStyle = '#3a2c1e';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    var size = 66;
    x.font = '700 ' + size + 'px Georgia, "Times New Roman", serif';
    while (x.measureText(text).width > W - 44 && size > 20) {
      size -= 3;
      x.font = '700 ' + size + 'px Georgia, "Times New Roman", serif';
    }
    x.fillText(text, W / 2, H / 2 + 3);
    /* desconchones del esmalte */
    for (i = 0; i < 40; i++) {
      x.fillStyle = 'rgba(150,136,112,' + (0.25 + rn21() * 0.4) + ')';
      x.fillRect(rn21() * W, rn21() * H, 2 + rn21() * 9, 2 + rn21() * 6);
    }
    var t = new T.CanvasTexture(c);
    t.anisotropy = 4;
    SIGN21[text] = t;
    return t;
  }

  /* cartel exento (no apoyado en un muro): dos postes de hierro hasta el suelo, con colisión.
     Antes estos carteles colgaban de un soporte corto y quedaban flotando en medio de la calle. */
  function signPost21(x, y, z, ry, w, h, text, col) {
    var m = sign21(x, y, z, ry, w, h, text, col);
    var cx = Math.cos(ry || 0), sz = -Math.sin(ry || 0), off = w / 2 - 0.18;
    for (var sd = -1; sd <= 1; sd += 2) {
      var px = x + cx * off * sd, pz = z + sz * off * sd, g0 = vfl21(px, pz), top = y + h / 2 + 0.12;
      mt21('wm', function () {
        bx21(0.11, top - g0, 0.11, 0x2a2a26, px, g0 + (top - g0) / 2, pz, 0, ry || 0, 0);
        bx21(0.26, 0.18, 0.26, 0x4a4a42, px, g0 + 0.09, pz, 0, ry || 0, 0);
      });
      ob21(px, pz, 0.1, 0.1, top - g0);
    }
    return m;
  }

  function sign21(x, y, z, ry, w, h, text, col) {
    if (!text) return null;
    try {
      var m = new T.Mesh(new T.BoxGeometry(w, h, 0.07),
        new T.MeshLambertMaterial({
          map: signTex21(text), color: col || 0xffffff,
          emissive: 0x1a1712, emissiveMap: signTex21(text)
        }));
      m.position.set(X21 + x, y, z);
      m.rotation.y = ry || 0;
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      V.g.add(m);
      /* soportes de hierro */
      mt21('ru', function () {
        bx21(w * 0.9, 0.06, 0.06, 0x2a2a26, x, y + h / 2 + 0.06, z, 0, ry, 0);
        bx21(0.05, h, 0.05, 0x2a2a26, x - w * 0.42, y - 0.1, z, 0, ry, 0);
      });
      return m;
    } catch (e) { return null; }
  }

  function posterTex21(kind) {
    if (POST21[kind]) return POST21[kind];
    var W = 256, H = 352, c = cv21b(64);
    c.width = W; c.height = H;
    var x = c.getContext('2d');
    var base = { a: ['#c9a24a', '#2a2420'], b: ['#b8462e', '#f0e2c4'], c: ['#3a4a44', '#d8ccb0'] }[kind] || ['#c8bda2', '#2a2420'];
    x.fillStyle = base[0]; x.fillRect(0, 0, W, H);
    /* bandas y bloque de color */
    x.fillStyle = base[1];
    x.fillRect(0, H * 0.62, W, H * 0.38);
    x.fillRect(0, 0, W, 12);
    /* retrato estilizado */
    x.fillStyle = base[1];
    x.beginPath(); x.arc(W / 2, H * 0.34, 52, 0, 6.283); x.fill();
    x.beginPath(); x.moveTo(W / 2 - 64, H * 0.62); x.quadraticCurveTo(W / 2, H * 0.40, W / 2 + 64, H * 0.62); x.fill();
    x.fillStyle = base[0];
    x.beginPath(); x.arc(W / 2, H * 0.80, 34, 0, 6.283); x.fill();
    /* texto */
    x.fillStyle = base[0]; x.textAlign = 'center';
    x.font = '700 30px Georgia, serif';
    x.fillText('¡ALISTAOS!', W / 2, H * 0.74);
    x.font = '600 20px Georgia, serif';
    x.fillText(kind === 'b' ? 'DEFENDED EL PUERTO' : kind === 'c' ? 'VARESK RESISTE' : 'SERVICIO EN EL MUELLE', W / 2, H * 0.82);
    x.font = '500 15px Georgia, serif';
    x.fillText('AETHRION · 1922', W / 2, H * 0.92);
    x.fillStyle = base[1];
    x.font = '700 46px Georgia, serif';
    x.fillText(kind === 'b' ? 'II' : kind === 'c' ? 'IV' : 'VII', W / 2, 54);
    /* humedad y roturas */
    for (var i = 0; i < 40; i++) {
      x.fillStyle = 'rgba(60,50,40,' + (0.04 + rn21() * 0.10) + ')';
      x.fillRect(rn21() * W, rn21() * H, 4 + rn21() * 26, 3 + rn21() * 16);
    }
    var t = new T.CanvasTexture(c);
    t.anisotropy = 4;
    POST21[kind] = t;
    return t;
  }

  function poster21(x, y, z, ry, w, h, kind) {
    try {
      var m = new T.Mesh(new T.PlaneGeometry(w, h),
        new T.MeshLambertMaterial({ map: posterTex21(kind || 'a'), side: T.DoubleSide }));
      m.position.set(X21 + x, y, z);
      m.rotation.y = ry || 0;
      m.castShadow = false;
      V.g.add(m);
      return m;
    } catch (e) { return null; }
  }

  /* --------------------------------------------------------------------------
     mobiliario interior por oficio. Todo se dibuja en coordenadas locales del
     edificio (K.P) para que gire con la planta.
     -------------------------------------------------------------------------- */
  /* Mobiliario con disposición a prueba de puertas y escaleras. La escalera maciza ocupa siempre el rincón suroeste y la puerta cae
     donde le toca a la fachada: había tinas de curtido, taquillas y bancos DENTRO de la escalera o delante del vano. Se ensayan las cuatro
     simetrías (original, espejo en x, espejo en z, ambos) registrando las huellas, y se dibuja la primera que no pisa la escalera
     (ni su pie) ni el pasillo de entrada. */
  function furnMir21(K, mx, mz, rec) {
    var f = mx * mz < 0 ? -1 : 1;
    var R = function (kind, w, h, d, y, u, v, ry) {
      var c = Math.abs(Math.cos(ry || 0)), sn = Math.abs(Math.sin(ry || 0));
      var uu = mx * u, vv = mz * v;      /* huella ya espejada */
      rec.push([uu - (c * w + sn * d) / 2, uu + (c * w + sn * d) / 2, vv - (sn * w + c * d) / 2, vv + (sn * w + c * d) / 2, y - h / 2, y + h / 2, Math.min(w, d)]);
    };
    return {
      a: K.a,
      P: function (u, v) { return K.P(mx * u, mz * v); },
      b: function (bw, bh, bd, col, u, y, v, rx, ry, rz, m) {
        if (rec) R('b', bw, bh, bd, y, u, v, ry); else K.b(bw, bh, bd, col, mx * u, y, mz * v, rx, f * (ry || 0), rz, m);
      },
      cy: function (r1, r2, h, col, u, y, v, rx, ry, rz, sg, m) {
        if (rec) { var rr = Math.max(r1, r2) * 2; R('c', rr, h, rr, y, u, v, 0); } else K.cy(r1, r2, h, col, mx * u, y, mz * v, rx, f * (ry || 0), rz, sg, m);
      },
      g: function (g, col, u, y, v, rx, ry, rz, sx, sy, sz, m) { if (!rec) K.g(g, col, mx * u, y, mz * v, rx, f * (ry || 0), rz, sx, sy, sz, m); },
      ob: function (u, v, hu, hv, h, y0) { if (!rec) return K.ob(mx * u, mz * v, hu, hv, h, y0); return {}; }
    };
  }
  function furn21(K, o, kind, w, d, h1) {
    var th = 0.34, doorFace = o.door || 'n', dOff = o.dOff || 0, sw = 2.2, sz0 = d / 2 - 1.2, hz0 = sz0 - 8 * 0.52 - 0.26;
    var ko = [
      [-w / 2 + th - 0.1, -w / 2 + th + sw + 1.3, d / 2 - 3.5, d / 2],         /* pie de la escalera (acceso lateral a los primeros peldaños) */
      [-w / 2 + th - 0.1, -w / 2 + th + sw + 0.1, hz0 - 0.2, d / 2]              /* cuerpo de la escalera */
    ];
    if (doorFace === 'n') ko.push([dOff - 1.0, dOff + 1.0, -d / 2 + th - 0.1, -d / 2 + th + 3.4]);
    else if (doorFace === 's') ko.push([dOff - 1.0, dOff + 1.0, d / 2 - th - 3.4, d / 2 - th + 0.1]);
    else if (doorFace === 'e') ko.push([w / 2 - th - 3.4, w / 2 - th + 0.1, dOff - 1.0, dOff + 1.0]);
    else ko.push([-w / 2 + th - 0.1, -w / 2 + th + 3.4, dOff - 1.0, dOff + 1.0]);
    var V4 = [[1, 1], [-1, 1], [1, -1], [-1, -1]], best = V4[0], bestN = 1e9, i, j, ns0 = [];
    if (!o.a) {
      for (i = 0; i < V4.length && bestN > 0; i++) {
        var rec = [], n = 0;
        DRY21 = rec;
        try { furnRun21(furnMir21(K, V4[i][0], V4[i][1], rec), o, kind, w, d, h1); } catch (e) { DRY21 = null; throw e; }
        DRY21 = null;
        for (j = 0; j < rec.length; j++) {
          var r = rec[j];
          if (r[4] > 2.0 || r[5] < 0.2 || r[6] < 0.07) continue;     /* colgaduras y paños finos contra el muro no estorban */
          for (var q = 0; q < ko.length; q++) if (r[0] < ko[q][1] && r[1] > ko[q][0] && r[2] < ko[q][3] && r[3] > ko[q][2]) { n++; break; }
        }
        ns0.push(n);
        if (n < bestN) { bestN = n; best = V4[i]; }
      }
      if (window.__furnDbg) window.__furnDbg.push([kind, w, d, doorFace, dOff, ns0.join(',')]);
      o.furnMir = best;
      furnRun21(furnMir21(K, best[0], best[1], null), o, kind, w, d, h1);
    } else furnRun21(K, o, kind, w, d, h1);
  }
  function furnRun21(K, o, kind, w, d, h1) {
    var y0 = 0.15;
    /* put() devuelve coordenadas LOCALES del edificio (las usan K.b/K.cy, que ya aplican
       K.P). Antes devolvía coordenadas de mundo y los muebles se desplazaban dos veces
       (quedaban flotando lejos del edificio y sólo su colisión estaba en su sitio). */
    var put = function (u, v) { return [u, v]; };
    var box = function (bw, bh, bd, col, u, y, v, rx, ry, mat) {
      mt21(mat || 'wd', function () { K.b(bw, bh, bd, col, u, y, v, rx || 0, ry || 0, 0, 'c'); });
    };
    var light = function (u, y, v) {
      if (DRY21) return;
      try {
        var m = new T.Mesh(new T.SphereGeometry(0.11, 8, 6),
          new T.MeshBasicMaterial({ color: 0xffd890 }));
        var p = K.P(u, v);
        m.position.set(X21 + p[0], y, p[1]);
        V.g.add(m);
        var g = new T.Mesh(new T.SphereGeometry(0.42, 8, 6),
          new T.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.10, blending: T.AdditiveBlending, depthWrite: false }));
        g.position.copy(m.position);
        V.g.add(g);
      } catch (e) { }
    };

    if (kind === 'fisher') {
      /* mesa de limpieza, cajas de pescado y red tendida */
      var p = put(-w / 2 + 2.6, -d / 2 + 2.8);
      box(2.2, 0.10, 1.1, 0x7a5c3c, p[0], 0.82, p[1], 0, o.a);
      for (var i = -1; i <= 1; i += 2) {
        box(0.10, 0.78, 0.10, 0x5a4228, p[0] - 0.95, 0.39, p[1] + i * 0.42, 0, o.a);
        box(0.10, 0.78, 0.10, 0x5a4228, p[0] + 0.95, 0.39, p[1] + i * 0.42, 0, o.a);
      }
      mt21('ru', function () { K.cy(0.20, 0.20, 0.06, 0xa8a89a, p[0] - 0.4, 0.88, p[1], 0, 0, 0, 10); });
      box(0.9, 0.5, 0.6, 0x8a6a44, p[0] + 0.2, 0.42, p[1] + 1.4, 0, o.a + 0.3);
      mt21('cl', function () {
        K.b(1.9, 1.4, 0.04, 0x2e4a3a, -w / 2 + 1.4, 1.9, d / 2 - 0.5, 0, o.a, 0.06, 'c');
        K.b(1.6, 1.0, 0.04, 0x3a5242, -w / 2 + 3.6, 2.0, d / 2 - 0.5, 0, o.a, 0.10, 'c');
      });
      /* estufa de hierro con tubo */
      mt21('ru', function () {
        var st = put(w / 2 - 2.2, d / 2 - 2.2);
        K.b(0.8, 0.9, 0.7, 0x3a3a36, st[0], 0.45, st[1], 0, o.a);
        K.cy(0.12, 0.12, 2.4, 0x2a2a28, st[0], 2.0, st[1], 0, 0, 0, 8);
        K.b(0.5, 0.06, 0.5, 0x2a2a28, st[0], 0.92, st[1], 0, o.a);
      });
      light(w / 2 - 3.4, 2.6, 0);
      ob21(K.P(w / 2 - 2.2, d / 2 - 2.2)[0], K.P(w / 2 - 2.2, d / 2 - 2.2)[1], 0.5, 0.45, 1.0);
      /* cajas apiladas contra el muro */
      for (var c = 0; c < 3; c++) box(0.8, 0.5, 0.7, 0x6a4c32, w / 2 - 1.2, 0.4 + c * 0.5, -d / 2 + 1.4 + c * 0.1, 0, o.a, 'wd');
    } else if (kind === 'aduana') {
      /* mostrador largo con paneles, balanza y legajos */
      var c0 = put(-2.0, -d / 2 + 3.4);
      box(6.4, 0.12, 0.9, 0x6a4a2e, c0[0], 1.05, c0[1], 0, o.a);
      box(6.4, 0.95, 0.16, 0x5a3c24, c0[0], 0.52, c0[1] + 0.42, 0, o.a);
      for (var q = 0; q < 5; q++) box(1.1, 0.7, 0.06, 0x6a4a2e, c0[0] - 2.6 + q * 1.3, 0.55, c0[1] + 0.36, 0, o.a);
      mt21('ru', function () {
        K.b(0.26, 0.30, 0.26, 0x8a7a4a, c0[0] + 1.2, 1.28, c0[1], 0, o.a);
        K.cy(0.22, 0.20, 0.06, 0xb8a468, c0[0] + 1.2, 1.48, c0[1], 0, 0, 0, 12);
      });
      /* estantería de legajos */
      for (var r = 0; r < 3; r++) {
        box(3.2, 0.08, 0.55, 0x4a3424, -w / 2 + 4.6, 0.8 + r * 0.85, -d / 2 + 0.85, 0, o.a);
        for (var b = 0; b < 7; b++) {
          box(0.26, 0.42, 0.4, [0x8a5a3a, 0x5a4a3a, 0x7a4a3a][b % 3], -w / 2 + 3.3 + b * 0.36, 0.85 + r * 0.85 + 0.23, -d / 2 + 0.85, 0, o.a);
        }
      }
      for (var up = -1; up <= 1; up += 2) box(0.10, 2.6, 0.55, 0x4a3424, -w / 2 + 4.6 + up * 1.55, 1.3, -d / 2 + 0.85, 0, o.a);
      /* caja fuerte y mesa auxiliar */
      mt21('wm', function () {
        var sf = put(w / 2 - 1.6, d / 2 - 1.4);
        K.b(1.1, 1.4, 1.0, 0x3a4238, sf[0], 0.7, sf[1], 0, o.a);
        K.b(1.14, 0.10, 1.04, 0x2a3028, sf[0], 1.42, sf[1], 0, o.a);
        K.cy(0.10, 0.10, 0.06, 0xb8a468, sf[0], 0.95, sf[1] + 0.52, 1.5708, 0, 0, 10);
      });
      ob21(K.P(w / 2 - 1.6, d / 2 - 1.4)[0], K.P(w / 2 - 1.6, d / 2 - 1.4)[1], 0.6, 0.55, 1.45);
      var tb = put(w / 2 - 3.6, -d / 2 + 2.4);
      box(1.5, 0.08, 0.9, 0x6a4a2e, tb[0], 0.78, tb[1], 0, o.a);
      for (var l = 0; l < 3; l++) box(0.5, 0.05, 0.36, 0xd8ccb0, tb[0] - 0.3 + l * 0.3, 0.83, tb[1], 0.02, o.a, 'cl');
      light(0, 2.7, 0);
    } else if (kind === 'curtiembre') {
      /* pilas de curtir con cal y pieles colgadas */
      for (var v = 0; v < 2; v++) {
        var vp = put(-w / 2 + 5.6 + v * 3.4, d / 2 - 2.6);   /* fuera del rincón de la escalera (antes la 1.ª tina quedaba encima) */
        mt21('ml', function () { K.cy(1.05, 0.95, 0.9, 0x8a8478, vp[0], 0.45, vp[1], 0, 0, 0, 12); });
        mt21('ru', function () { K.cy(0.92, 0.92, 0.06, 0x3a2e22, vp[0], 0.86, vp[1], 0, 0, 0, 12); });
        var vw = K.P(vp[0], vp[1]); ob21(vw[0], vw[1], 1.0, 1.0, 0.95);
      }
      /* bastidor con pieles (si la puerta está en esa pared se corre al lado contrario del vano: antes sus postes quedaban en el hueco) */
      var bz0 = (o.door === 'e' && Math.abs(o.dOff || 0) < 3.6) ? ((o.dOff || 0) >= 0 ? -2.6 : 2.6) : 0;
      for (var s = -1; s <= 1; s += 2) box(0.10, 2.2, 0.10, 0x5a4228, w / 2 - 0.7, 1.1, bz0 + s * 1.2, 0, o.a);
      box(0.10, 0.10, 2.6, 0x5a4228, w / 2 - 0.7, 2.1, bz0, 0, o.a);
      for (var hd = 0; hd < 3; hd++) {
        mt21('lv', function () { K.b(0.06, 1.5, 0.9, 0x9a7a5a, w / 2 - 0.66, 1.35, bz0 - 0.9 + hd * 0.9, 0.05, o.a, 0.04, 'c'); });
      }
      /* barriles de tinte y herramientas */
      mt21('wd', function () {
        var bp = put(-w / 2 + 1.4, -d / 2 + 2.0);
        K.cy(0.42, 0.42, 0.95, 0x6a4a30, bp[0], 0.48, bp[1], 0, 0, 0, 10);
        K.cy(0.44, 0.44, 0.06, 0x3a2a1c, bp[0], 0.72, bp[1], 0, 0, 0, 10);
      });
      var work = put(-w / 2 + 3.4, -d / 2 + 2.4);
      box(2.0, 0.08, 0.7, 0x5a4028, work[0], 0.82, work[1], 0, o.a);
      for (var t = 0; t < 4; t++) {
        mt21('ru', function () { K.b(0.3, 0.05, 0.09, 0x6a6a62, work[0] - 0.6 + t * 0.4, 0.88, work[1], 0, o.a + 0.3); });
      }
      light(0, 2.5, -1.0);
    } else if (kind === 'almacen') {
      /* pilas de cajas, sacos, palés y cadenas del montacargas */
      for (var bx = 0; bx < 6; bx++) {
        var ox = -w / 2 + 1.8 + (bx % 3) * 1.5, oz = -d / 2 + 2.0 + ((bx / 3) | 0) * 1.4;
        box(1.3, 0.9, 1.1, 0x6a4c32, ox, 0.45 + ((bx / 3) | 0) * 0.92, oz, 0, o.a);
        box(1.32, 0.06, 1.12, 0x4a3424, ox, 0.92 + ((bx / 3) | 0) * 0.92, oz, 0, o.a);
      }
      for (var sc = 0; sc < 4; sc++) {
        mt21('sb', function () { K.b(0.62, 0.36, 0.5, 0xb0a488, w / 2 - 1.4, 0.2 + sc * 0.34, d / 2 - 1.6, 0.1, o.a, 0.02, 'c'); });
      }
      box(1.3, 0.10, 1.0, 0x5a4228, w / 2 - 2.6, 0.14, -d / 2 + 2.4, 0, o.a);
      mt21('ru', function () {
        K.cy(0.06, 0.06, 3.2, 0x3a3a34, w / 2 - 3.2, 3.0, -d / 2 + 2.4, 0, 0, 0, 6);
        K.b(0.24, 0.24, 0.4, 0x4a4a42, w / 2 - 3.2, 1.4, -d / 2 + 2.4);
      });
      ob21(K.P(w / 2 - 3.2, -d / 2 + 2.4)[0], K.P(w / 2 - 3.2, -d / 2 + 2.4)[1], 0.4, 0.5, 1.6);
      light(0, 2.9, 0);
    } else if (kind === 'estacion') {
      /* taquilla, bancos de espera, panel de horarios y equipajes */
      var tk = put(-w / 2 + 3.0, d / 2 - 2.6);
      box(3.4, 0.12, 0.9, 0x6a4a2e, tk[0], 1.1, tk[1], 0, o.a);
      box(3.4, 0.95, 0.20, 0x5a3c24, tk[0], 0.55, tk[1] + 0.36, 0, o.a);
      mt21('gl', function () { K.b(3.0, 0.8, 0.06, 0x9aa8b4, tk[0], 1.6, tk[1] + 0.2, 0, o.a); });
      for (var bb = 0; bb < 2; bb++) {
        var bp2 = put(-1.0 + bb * 3.0, -d / 2 + 3.0);
        box(2.4, 0.10, 0.55, 0x6a4a2e, bp2[0], 0.48, bp2[1], 0, o.a);
        box(2.4, 0.08, 0.55, 0x6a4a2e, bp2[0], 0.86, bp2[1] - 0.28, -0.18, o.a);
        for (var lg = -1; lg <= 1; lg += 2) box(0.10, 0.46, 0.5, 0x3a3a34, bp2[0] + lg * 1.05, 0.25, bp2[1], 0, o.a, 'ru');
      }
      var bd = put(-w / 2 + 1.2, d / 2 - 0.6);
      box(2.2, 1.3, 0.10, 0x3a2c20, bd[0], 2.5, bd[1], 0, o.a);
      var bdw = K.P(bd[0], bd[1] - 0.08);   /* put() es local: el cartel va en coordenadas de mundo, delante del tablero */
      if (!DRY21) sign21(bdw[0], 2.5, bdw[1], o.a + Math.PI, 2.0, 0.9, 'HORARIOS', 0xb8ac8c);
      var lug = put(w / 2 - 2.0, d / 2 - 1.6);
      box(0.7, 0.4, 0.5, 0x5a3a24, lug[0], 0.22, lug[1], 0, o.a);
      box(0.6, 0.36, 0.44, 0x6a4a2e, lug[0] + 0.1, 0.6, lug[1] + 0.1, 0.12, o.a);
      light(0, 2.7, 0);
    } else if (kind === 'fortaleza') {
      /* literas, mesa de mapas, radio de campaña y cajas de munición */
      for (var bk = 0; bk < 2; bk++) {
        var bp3 = put(-w / 2 + 2.2, -d / 2 + 2.4 + bk * 2.6);
        for (var lv2 = 0; lv2 < 2; lv2++) {
          box(2.0, 0.10, 0.82, 0x5a4228, bp3[0], 0.5 + lv2 * 0.9, bp3[1], 0, o.a);
          mt21('sb', function () { K.b(1.9, 0.16, 0.76, 0xb0a488, bp3[0], 0.60 + lv2 * 0.9, bp3[1], 0, o.a, 0.04, 'c'); });
          mt21('cl', function () { K.b(1.7, 0.10, 0.7, 0x6a6a5a, bp3[0], 0.70 + lv2 * 0.9, bp3[1], 0, o.a, 0.05, 'c'); });
        }
        for (var lg2 = -1; lg2 <= 1; lg2 += 2) box(0.09, 1.4, 0.09, 0x3a3a34, bp3[0] + lg2 * 0.95, 0.7, bp3[1], 0, o.a, 'ru');
        var bw3 = K.P(bp3[0], bp3[1]); ob21(bw3[0], bw3[1], 1.05, 0.45, 1.4);
      }
      var mt2 = put(2.6, -d / 2 + 2.6);
      box(2.4, 0.10, 1.3, 0x5a4228, mt2[0], 0.86, mt2[1], 0, o.a);
      for (var lg3 = -1; lg3 <= 1; lg3 += 2) {
        box(0.10, 0.84, 0.10, 0x4a3424, mt2[0] - 1.0, 0.42, mt2[1] + lg3 * 0.5, 0, o.a);
        box(0.10, 0.84, 0.10, 0x4a3424, mt2[0] + 1.0, 0.42, mt2[1] + lg3 * 0.5, 0, o.a);
      }
      box(1.0, 0.02, 0.7, 0xd8ccb0, mt2[0] - 0.3, 0.92, mt2[1], 0, o.a + 0.2, 'cl');
      box(0.7, 0.02, 0.5, 0xc8bca0, mt2[0] + 0.5, 0.92, mt2[1] + 0.2, 0, o.a - 0.3, 'cl');
      var mw2 = K.P(mt2[0], mt2[1]); ob21(mw2[0], mw2[1], 1.2, 0.7, 0.9);
      /* radio de campaña */
      mt21('wm', function () {
        var rp = put(w / 2 - 1.6, -d / 2 + 1.8);
        K.b(0.9, 0.6, 0.5, 0x3a4238, rp[0], 0.75, rp[1], 0, o.a);
        K.b(0.7, 0.36, 0.06, 0x1a1e1a, rp[0], 0.8, rp[1] + 0.27, 0, o.a);
        K.cy(0.07, 0.07, 0.05, 0xb8a468, rp[0] - 0.2, 0.8, rp[1] + 0.31, 1.5708, 0, 0, 8);
        K.cy(0.07, 0.07, 0.05, 0xb8a468, rp[0] + 0.2, 0.8, rp[1] + 0.31, 1.5708, 0, 0, 8);
        K.cy(0.03, 0.03, 1.4, 0x2a2a28, rp[0] + 0.3, 1.7, rp[1], 0, 0, 0.2, 5);
      });
      /* cajas de munición */
      for (var am = 0; am < 3; am++) box(0.7, 0.34, 0.4, 0x4a5a3a, w / 2 - 3.4, 0.2 + am * 0.36, d / 2 - 1.6, 0, o.a, 'wd');
      light(0, 2.6, 0);
    } else if (kind === 'evac') {
      /* casa abandonada: sillas volcadas, maletas y yeso caído */
      for (var ch = 0; ch < 2; ch++) {
        var cp = put(-2.0 + ch * 2.4, -1.0 + ch * 0.8);
        box(0.5, 0.06, 0.5, 0x6a4a2e, cp[0], 0.45, cp[1], ch ? 1.2 : 0.1, o.a);
        box(0.5, 0.55, 0.06, 0x6a4a2e, cp[0] - 0.24, 0.7, cp[1], ch ? 1.2 : 0.1, o.a);
        for (var cl2 = 0; cl2 < 4; cl2++) box(0.05, 0.45, 0.05, 0x4a3424, cp[0] + (cl2 % 2 ? 0.2 : -0.2), 0.22, cp[1] + (cl2 < 2 ? 0.2 : -0.2), 0, o.a);
      }
      var su = put(1.8, 1.4);
      box(0.72, 0.26, 0.46, 0x5a3a24, su[0], 0.13, su[1], 0, o.a + 0.4);
      box(0.62, 0.20, 0.40, 0x6a4a2e, su[0] + 0.5, 0.10, su[1] + 0.3, 0, o.a + 1.1);
      mt21('cl', function () { K.b(1.1, 1.6, 0.03, 0xc8c0a8, -w / 2 + 1.2, 1.9, 0.2, 0, o.a, 0.10, 'c'); });
      for (var rb = 0; rb < 4; rb++) {
        mt21('pl', function () { K.b(0.5 + r21() * 0.4, 0.08, 0.4, 0xd8d0c0, (r21() - 0.5) * (w - 2), 0.06, (r21() - 0.5) * (d - 2), 0.1, r21() * 3, 0.05, 'r'); });
      }
    }
  }


  /* intervalos de [lo,hi] que quedan libres al quitar los cortes [[a,b],...] */
  function freeRanges21(lo, hi, cuts) {
    var c = cuts.slice().sort(function (p, q) { return p[0] - q[0]; }), out = [], pos = lo;
    for (var i = 0; i < c.length; i++) {
      if (c[i][0] > pos + 0.03) out.push([pos, Math.min(c[i][0], hi)]);
      if (c[i][1] > pos) pos = c[i][1];
    }
    if (hi > pos + 0.03) out.push([pos, hi]);
    return out;
  }

  /* ==========================================================================
     5.b CASA DE VECINDAD (maciza por dentro) · parámetros en o:
       x,z,w,d,a, fl (plantas), h, flat (azotea con pretil) o tejado a dos aguas,
       wall, trim, roofC, mat, door ('n'|'s'|'e'|'w') o doors [[cara,al,ancho]],
       faces (caras con ventanas), quoin, boxes (jardineras), arch, shop{face,wide,off,sign,trim},
       plate, poster, cv (coberturas), drain, chimney
     Las ventanas y puertas son VANOS reales (skin21); el volumen colisionable es el visible.
     ========================================================================== */
  function hs21(o) {
    BID21 = ++BCNT21;
    var wall = o.wall || PL21[(r21() * PL21.length) | 0];
    var trim = o.trim || shade(wall, 1.12);
    var rc = o.roofC || TR21[(r21() * TR21.length) | 0];
    var fl = o.fl || 2, h = o.h || (fl * 3.1 + 0.6);
    var w = o.w, d = o.d, a = o.a || 0;
    var K = kit21(o.x, o.z, a);
    var sh = o.shut || SH21[(r21() * SH21.length) | 0];
    var doorFace = o.door || 'n';
    var doors = o.doors || [[doorFace, 0, 1.4]];
    var mat = o.mat || 'pl', r = 0.26, H1 = h / fl, qh = 2.32, lod = lod21();
    var ww = o.ww || 0.92, wh = o.wh || 1.28;
    var oo = { w: w, d: d, trim: trim, wall: wall, mat: mat, int: o.int, chimney: o.chimney };
    var shop = o.shop || null;
    var shopFace = shop ? (shop.face || doorFace) : null;
    var shopWide = shop ? (shop.wide || 4.4) : 0, shopOff = shop ? (shop.off || 0) : 0;
    var shopTrim = shop ? (shop.trim || 0x5a3a24) : 0;

    /* colisión = volumen visible (cuerpo macizo + 1 m de pretil/alero) */
    K.ob(0, 0, w / 2, d / 2, h + 1.0);
    /* núcleo interior del muro (retranqueado: el fondo del vano) */
    mt21(mat, function () { K.b(w - 2 * r + 0.02, h - 0.04, d - 2 * r + 0.02, shade(wall, 0.8), 0, (h - 0.04) / 2, 0, 0, 0, 0, 'c'); });

    var faces = o.faces || 'nsew', fi, lv, i;
    for (fi = 0; fi < 4; fi++) {
      var face = 'nsew'.charAt(fi), F = fc21(K, oo, face), L = F.L, ns = F.ns;
      var lo = ns ? -L / 2 : -(L / 2 - r), hi = -lo, ops = [], wins = [], cuts = [], dq, dd;
      /* puertas de esta cara (la tienda con puerta propia la sustituye) */
      var shopHere = shop && shopFace === face;
      for (dd = 0; dd < doors.length; dd++) {
        dq = doors[dd];
        if (dq[0] !== face) continue;
        if (shopHere && Math.abs(dq[1] - shopOff) < shopWide / 2) continue;
        ops.push({ a0: dq[1] - dq[2] / 2, a1: dq[1] + dq[2] / 2, y0: 0, y1: qh });
        cuts.push([dq[1] - dq[2] / 2, dq[1] + dq[2] / 2]);
      }
      if (shopHere) {
        ops.push({ a0: shopOff - shopWide / 2, a1: shopOff + shopWide / 2, y0: 0.22, y1: 2.9 });
        cuts.push([shopOff - shopWide / 2 - 0.2, shopOff + shopWide / 2 + 0.2]);
      }
      /* nichos/balcones abiertos [cara, al, ancho, y0, y1] (p. ej. el nido de la MG08 de la plaza) */
      var bays = (o.bays || []).filter(function (bq) { return bq[0] === face; });
      for (dd = 0; dd < bays.length; dd++) ops.push({ a0: bays[dd][1] - bays[dd][2] / 2, a1: bays[dd][1] + bays[dd][2] / 2, y0: bays[dd][3], y1: bays[dd][4] });
      /* ventanas */
      if (faces.indexOf(face) >= 0) {
        var n = Math.max(1, Math.round((L - 1.2) / 2.9));
        for (lv = 0; lv < fl; lv++) {
          for (i = 0; i < n; i++) {
            var al = -L / 2 + (i + 0.5) * L / n;
            if (lv === 0) {
              var blocked = false;
              for (dd = 0; dd < doors.length; dd++) if (doors[dd][0] === face && Math.abs(doors[dd][1] - al) < doors[dd][2] / 2 + ww / 2 + 0.4) blocked = true;
              if (shopHere && Math.abs(shopOff - al) < shopWide / 2 + ww / 2 + 0.3) blocked = true;
              if (blocked) continue;
            }
            var bayHit = false;
            for (dd = 0; dd < bays.length; dd++) if (Math.abs(bays[dd][1] - al) < bays[dd][2] / 2 + ww / 2 + 0.25 && lv * H1 + 2.4 > bays[dd][3] && lv * H1 + 0.9 < bays[dd][4]) bayHit = true;
            if (bayHit) continue;
            var lit = r21() < (lv === 0 ? 0.10 : 0.26);
            var bal = lv > 0 && lod >= 1 && r21() < 0.34;
            var yTop = lv * H1 + 0.70, y0 = bal ? yTop + 0.08 : lv * H1 + 1.68 - wh / 2, y1 = lv * H1 + 1.68 + wh / 2;
            ops.push({ a0: al - ww / 2, a1: al + ww / 2, y0: y0, y1: y1 });
            wins.push({ al: al, y0: y0, hh: y1 - y0, lit: lit, bal: bal, yTop: yTop, lv: lv, i: i });
          }
        }
      }
      skin21(F, lo, hi, h, r, wall, mat, ops, null);
      for (dd = 0; dd < bays.length; dd++) {
        var by = bays[dd];
        mt21('ml', function () {
          F.b(by[2] + 0.40, 0.12, 0.27, shade(trim, 0.92), by[1], by[3] - 0.03, 0.135);
          F.b(by[2] + 0.34, 0.14, 0.17, trim, by[1], by[4] + 0.07, 0.085);
        });
      }
      /* herrajes de cada ventana */
      for (i = 0; i < wins.length; i++) {
        var wn = wins[i];
        win21(F, oo, wn.al, wn.y0, ww, wn.hh, wn.lit, r, (r21() < 0.4) ? sh : 0);
        if (wn.bal) balcony21(F, oo, wn.al, wn.yTop, 2.1);
        if (wn.lv === 0 && o.boxes && wn.i % 2 === 0 && lod >= 1) windowBox21(F, wn.al, wn.y0 - 0.28, 1.5);
        if (wn.lv === 0 && !o.boxes && lod >= 1 && r21() < 0.30) awning21(F, oo, wn.al, wn.y0 + wn.hh + 0.35, 2.6);
      }
      /* puertas */
      for (dd = 0; dd < doors.length; dd++) {
        dq = doors[dd];
        if (dq[0] !== face || (shopHere && Math.abs(dq[1] - shopOff) < shopWide / 2)) continue;
        door21h(F, oo, dq[1], dq[2], qh, trim, false);
        if (o.arch) arch21(F, dq[1], qh + 0.32, dq[2] / 2 + 0.25, trim);
      }
      if (shopHere) shop21(F, oo, shopOff, shopWide, shopTrim, doors.some(function (q) { return q[0] === face && Math.abs(q[1] - shopOff) < shopWide / 2; }));
      /* zócalo de piedra por fachada (con huecos en puertas y escaparate) */
      var zr = freeRanges21(ns ? -L / 2 - 0.12 : -L / 2, ns ? L / 2 + 0.12 : L / 2, cuts);
      mt21('st', function () {
        for (var z = 0; z < zr.length; z++) F.b(zr[z][1] - zr[z][0], 0.55, 0.12, shade(wall, 0.72), (zr[z][0] + zr[z][1]) / 2, 0.275, 0.06);
      });
    }
    /* forjados y cornisa */
    mt21('ml', function () {
      for (var f = 1; f < fl; f++) K.b(w + 0.16, 0.12, d + 0.16, shade(trim, 0.92), 0, H1 * f, 0);
      K.b(w + 0.34, 0.24, d + 0.34, trim, 0, h - 0.14, 0);
      K.b(w + 0.20, 0.10, d + 0.20, shade(trim, 0.84), 0, h - 0.30, 0);
      if (lod >= 1) {
        for (var mc = 0; mc < Math.round(w / 2.2); mc++) {
          var mx = -w / 2 + 1.1 + mc * 2.2;
          K.b(0.16, 0.30, 0.24, shade(trim, 0.9), mx, h - 0.41, d / 2 + 0.05);
          K.b(0.16, 0.30, 0.24, shade(trim, 0.9), mx, h - 0.41, -(d / 2 + 0.05));
        }
      }
    });
    if (o.quoin) quoins21(K, oo, h);
    /* cubierta */
    if (o.flat) flatRoof21(K, oo, h, w, d, rc, trim);
    else roofGable21(K, oo, h, w, d, rc, trim);
    /* coberturas exteriores */
    if (o.cv !== false) {
      for (var sc = -1; sc <= 1; sc += 2) for (var tc2 = -1; tc2 <= 1; tc2 += 2) {
        var pp = K.P(sc * (w / 2 + 1.1), tc2 * (d / 2 + 1.1));
        cv21(pp[0], pp[1], 1.2);
      }
    }
    /* bajante en la fachada trasera */
    if (o.drain !== false) { var Fr = fc21(K, oo, doorFace === 'n' ? 's' : 'n'); drain21(Fr, Fr.L / 2 - 0.35, h); }
    /* rótulo y farol del comercio */
    if (shop && shop.sign) {
      var sf = shopFace, sp = fc21(K, oo, sf).P(shopOff, 0.16);
      sign21(sp[0], 3.50, sp[1], a + (sf === 'n' ? 0 : sf === 's' ? Math.PI : sf === 'w' ? -Math.PI / 2 : Math.PI / 2), Math.min(4.0, shopWide - 0.4), 0.60, shop.sign, shop.col);
      hangingLamp21(fc21(K, oo, sf), shopOff - shopWide / 2 - 0.5, 2.9, 0.55);
    }
    var pierAt = function (face, target) {
      var Lx = (face === 'n' || face === 's') ? w : d, nn = Math.max(1, Math.round((Lx - 1.2) / 2.9)), best = target, bd = 1e9;
      if (faces.indexOf(face) < 0 || nn < 2) return target;
      for (var k = 1; k < nn; k++) { var pc = -Lx / 2 + k * Lx / nn; if (Math.abs(pc - target) < bd) { bd = Math.abs(pc - target); best = pc; } }
      return best;
    };
    if (o.plate) {
      var Fp = fc21(K, oo, doorFace), pl = Fp.P(pierAt(doorFace, -w / 4), 0.08);
      sign21(pl[0], 3.0, pl[1], a + (doorFace === 'n' ? 0 : doorFace === 's' ? Math.PI : doorFace === 'w' ? -Math.PI / 2 : Math.PI / 2), 1.5, 0.5, o.plate, 0x8a7a4a);
    }
    if (o.poster) {
      var Fq = fc21(K, oo, doorFace), pst = Fq.P(pierAt(doorFace, w / 4 + 0.6), 0.04);
      poster21(pst[0], 1.75, pst[1], a + (doorFace === 'n' ? 0 : doorFace === 's' ? Math.PI : doorFace === 'w' ? -Math.PI / 2 : Math.PI / 2), 0.9, 1.25, o.poster);
    }
    regBld21(o, 'solid', K);
    BID21 = 0;
    return K;
  }

  /* ==========================================================================
     5.c EDIFICIO ENTRABLE (hollow21): planta baja hueca con puerta y ventanas reales,
     escalera maciza que SUBE a una planta alta caminable (forjado con colisión), vanos con
     colisión igual a lo visual y azotea con pretil.
     ========================================================================== */
  var LAMPG21 = null, LAMPM21 = null;
  function hollow21(o) {
    BID21 = ++BCNT21;
    var wall = o.wall || PL21[(r21() * PL21.length) | 0];
    var trim = o.trim || shade(wall, 1.14);
    var rc = o.roofC || TR21[(r21() * TR21.length) | 0];
    var w = o.w, d = o.d, a = o.a || 0, h = o.h || 6.6;
    var h1 = 3.15, h2 = h, F1 = h1 + 0.02;
    var K = kit21(o.x, o.z, a), th = 0.34;
    var sh = o.shut || SH21[(r21() * SH21.length) | 0];
    var doorFace = o.door || 'n', dOff = o.dOff || 0, doorW = 1.5, qh = 2.4, lod = lod21();
    var mat = o.mat || 'pl';
    var oo = { w: w, d: d, trim: trim, wall: wall, mat: mat, int: true, chimney: o.chimney };
    /* el vano de la puerta sólo se abre en el centro de un tramo de fachada (los vanos se reparten cada ~3 m): si dOff caía entre
       dos tramos NO se abría ninguna puerta y el edificio «entrable» quedaba tapiado (hotel, aduana vieja, solares del 21/1…).
       Se ajusta al tramo más cercano, sin caer sobre el pie de la escalera maciza (oeste y sur) */
    (function () {
      var dns0 = doorFace === 'n' || doorFace === 's', dL = dns0 ? w : d, dn0 = Math.max(1, Math.round((dL - 1.2) / 3.0)), bestA = null, bestD = 1e9, i0;
      for (i0 = 0; i0 < dn0; i0++) {
        var al0 = -dL / 2 + (i0 + 0.5) * dL / dn0;
        if (dn0 > 1 && doorFace === 'w' && al0 > d / 2 - 6.6) continue;
        if (dn0 > 1 && doorFace === 's' && al0 < -w / 2 + th + 2.2 + 0.9) continue;
        if (Math.abs(al0 - dOff) < bestD - 1e-6) { bestD = Math.abs(al0 - dOff); bestA = al0; }
      }
      if (bestA === null) bestA = -dL / 2 + 0.5 * dL / dn0;
      dOff = bestA; o.dOff = bestA;
    })();

    /* solado de planta baja */
    mt21(o.floor || 'fl', function () { K.b(w - 0.2, 0.14, d - 0.2, 0x5a4634, 0, 0.07, 0, 0, 0, 0, 'c'); });

    /* escalera maciza (sube hacia -z junto a la pared oeste) y su hueco en el forjado */
    var NS = 9, sw = 2.2, sxc = -w / 2 + th + sw / 2, sz0 = d / 2 - 1.2;
    for (var st2 = 0; st2 < NS; st2++) {
      var top = F1 * (st2 + 1) / NS, zc = sz0 - st2 * 0.52;
      mt21('wd', function () { K.b(sw, top - 0.14, 0.52, st2 % 2 ? 0x6a5540 : 0x74603f, sxc, 0.14 + (top - 0.14) / 2, zc, 0, 0, 0, 'c'); });
      var sp = K.P(sxc, zc);
      ob21(sp[0], sp[1], (Math.abs(Math.sin(a)) > 0.5 ? 0.26 : sw / 2), (Math.abs(Math.sin(a)) > 0.5 ? sw / 2 : 0.26), top - 0.45, top - 0.8, true);
    }
    var hx0 = sxc - sw / 2, hx1 = sxc + sw / 2, hz0 = sz0 - 8 * 0.52 - 0.26, hz1 = d / 2 - th;
    /* forjado del primer piso (alrededor del hueco) y su colisión caminable */
    var ix0 = -(w / 2 - th), ix1 = w / 2 - th, iz0 = -(d / 2 - th);
    var deck = [[ix0, ix1, iz0, hz0], [hx1, ix1, hz0, hz1]];
    for (var dk = 0; dk < deck.length; dk++) {
      var dc = deck[dk], dw = dc[1] - dc[0], dz = dc[3] - dc[2];
      if (dw < 0.2 || dz < 0.2) continue;
      mt21('cc', function () { K.b(dw, 0.20, dz, shade(wall, 0.82), (dc[0] + dc[1]) / 2, F1 - 0.12, (dc[2] + dc[3]) / 2, 0, 0, 0, 'c'); });
      mt21('fl', function () { K.b(dw - 0.02, 0.03, dz - 0.02, 0x5a4634, (dc[0] + dc[1]) / 2, F1 - 0.015, (dc[2] + dc[3]) / 2, 0, 0, 0, 'c'); });
      var dp = K.P((dc[0] + dc[1]) / 2, (dc[2] + dc[3]) / 2), swp = Math.abs(Math.sin(a)) > 0.5;
      ob21(dp[0], dp[1], (swp ? dz : dw) / 2, (swp ? dw : dz) / 2, F1 - 0.45, F1 - 0.4);
    }
    /* vigas del techo de la planta baja */
    mt21('wd', function () {
      for (var bm = 0; bm < Math.round(d / 1.6); bm++) {
        var bz = -d / 2 + 0.8 + bm * 1.6;
        if (bz > hz0 - 0.1 && bz < hz1 + 0.1) continue;
        K.b(w - 0.8, 0.14, 0.16, 0x4a3424, 0, F1 - 0.29, bz, 0, 0, 0, 'c');
      }
    });
    mt21(o.floor2 || 'fl', function () { /* el suelo de arriba ya está en el forjado */ });

    /* muros por fachada con vanos reales */
    var faces = o.faces || 'nsew', ob0 = obstB.length;
    for (var f = 0; f < 4; f++) {
      var face = 'nsew'.charAt(f);
      if (faces.indexOf(face) < 0) continue;
      var Fc = fc21(K, oo, face), L = Fc.L, ns = Fc.ns, sg = Fc.sg;
      var ops = [], uw = [], gw = [], n = Math.max(1, Math.round((L - 1.2) / 3.0)), i;
      for (i = 0; i < n; i++) {
        var al = -L / 2 + (i + 0.5) * L / n;
        if (face === doorFace && Math.abs(al - dOff) < doorW / 2 + 0.05) {
          ops.push({ a0: al - doorW / 2, a1: al + doorW / 2, y0: 0, y1: qh });
        } else {
          ops.push({ a0: al - 0.55, a1: al + 0.55, y0: 1.0, y1: 2.35 });
          gw.push(al);
        }
        if (h2 - h1 > 2.2) { ops.push({ a0: al - 0.5, a1: al + 0.5, y0: h1 + 0.9, y1: h1 + 2.2 }); uw.push(al); }
      }
      var lo = ns ? -L / 2 : -(L / 2 - th), hi = -lo;
      skin21(Fc, lo, hi, h2, th, wall, mat, ops, function (g) {
        if (g.yb - g.ya < 0.05) return;
        var mid = (g.a0 + g.a1) / 2, hl = (g.a1 - g.a0) / 2;
        if (ns) K.ob(mid, sg * (d / 2 - th / 2), hl, th / 2, g.yb, g.ya);
        else K.ob(sg * (w / 2 - th / 2), mid, th / 2, hl, g.yb, g.ya);
      });
      /* herrajes */
      mt21('ml', function () {
        for (var k = 0; k < gw.length; k++) {
          Fc.b(1.1 + 0.40, 0.12, 0.27, shade(trim, 0.92), gw[k], 0.97, 0.135);
          Fc.b(1.1 + 0.34, 0.14, 0.17, trim, gw[k], 2.42, 0.085);
        }
      });
      for (var u = 0; u < uw.length; u++) {
        win21(Fc, oo, uw[u], h1 + 0.9, 1.0, 1.3, r21() < 0.3, th, (lod >= 1 && r21() < 0.4) ? sh : 0);
        if (lod >= 1 && r21() < 0.35) balcony21(Fc, oo, uw[u], h1 + 0.35, 2.2);
      }
      if (face === doorFace) {
        door21h(Fc, oo, dOff, doorW, qh, trim, true);
        if (o.arch) arch21(Fc, dOff, qh + 0.32, doorW / 2 + 0.25, trim);
      }
    }

    /* revestimiento interior de la planta baja: papel pintado (con los mismos vanos) y zócalo de madera */
    for (var wf = 0; wf < 4; wf++) {
      var wface = 'nsew'.charAt(wf);
      if (faces.indexOf(wface) < 0) continue;
      var Fi = fc21(K, oo, wface), wL = Fi.L, wns = Fi.ns;
      var iops = [], icuts = [], nn = Math.max(1, Math.round((wL - 1.2) / 3.0));
      for (var q = 0; q < nn; q++) {
        var qa = -wL / 2 + (q + 0.5) * wL / nn;
        if (wface === doorFace && Math.abs(qa - dOff) < doorW / 2 + 0.05) { iops.push({ a0: qa - doorW / 2, a1: qa + doorW / 2, y0: 0, y1: qh }); icuts.push([qa - doorW / 2, qa + doorW / 2]); }
        else iops.push({ a0: qa - 0.55, a1: qa + 0.55, y0: 1.0, y1: 2.35 });
      }
      var ilo = -(wL / 2 - th - 0.05), ihi = -ilo;
      skin21(Fi, ilo, ihi, F1 - 0.24, 0.05, 0xcfc7b6, 'inn', iops, null, -th);
      var sr = freeRanges21(ilo, ihi, icuts);
      mt21('wd', function () {
        for (var z = 0; z < sr.length; z++) Fi.b(sr[z][1] - sr[z][0], 0.30, 0.04, 0x5a4028, (sr[z][0] + sr[z][1]) / 2, 0.15, -th - 0.07, 'c');
      });
    }

    /* cornisa y azotea con pretil */
    mt21('ml', function () {
      K.b(w + 0.34, 0.24, d + 0.34, trim, 0, h2 - 0.14, 0);
      K.b(w + 0.20, 0.10, d + 0.20, shade(trim, 0.84), 0, h2 - 0.30, 0);
    });
    flatRoof21(K, oo, h2, w, d, rc, trim, { props: o.props });

    /* mobiliario propio del oficio del sector */
    furn21(K, o, o.furn || 'fisher', w, d, h1);
    /* escombros y polvo */
    for (var rb = 0; rb < 5; rb++) {
      var p3 = [(r21() - 0.5) * (w - 1.2), (r21() - 0.5) * (d - 1.2)];
      if (p3[0] > hx0 - 0.5 && p3[0] < hx1 + 0.5 && p3[1] > hz0 - 0.5) continue;
      /* ni en el pasillo de la puerta (los escombros quedaban en el umbral) ni al pie de la escalera */
      var rbDoor = doorFace === 'n' ? (Math.abs(p3[0] - dOff) < 1.4 && p3[1] < -d / 2 + th + 3.8) : doorFace === 's' ? (Math.abs(p3[0] - dOff) < 1.4 && p3[1] > d / 2 - th - 3.8)
        : doorFace === 'e' ? (Math.abs(p3[1] - dOff) < 1.4 && p3[0] > w / 2 - th - 3.8) : (Math.abs(p3[1] - dOff) < 1.4 && p3[0] < -w / 2 + th + 3.8);
      if (rbDoor || (p3[0] < hx1 + 1.8 && p3[1] > sz0 - 3.0)) continue;
      mt21('gr', function () { K.b(0.3 + r21() * 0.5, 0.14, 0.3 + r21() * 0.4, 0x8a8478, p3[0], 0.14 / 2 + 0.07, p3[1], r21() * 0.4, r21() * 3, 0, 'r'); });
    }
    /* puerta abierta: hoja articulada en la jamba y batida contra el muro interior (sólo visual).
       Antes quedaba entreabierta a 66° y su hoja cruzaba el vano: se la atravesaba al entrar. */
    var Fd = fc21(K, oo, doorFace), beta = Math.PI - 0.12, hinge = dOff - doorW / 2 + 0.04;
    var cu = hinge + Math.cos(beta) * 0.7, cv = -(th + 0.12 + Math.sin(beta) * 0.7);
    var du = Math.cos(beta), dv = -Math.sin(beta);
    var lp = Fd.ns ? [cu, Fd.sg * (Fd.half + cv)] : [Fd.sg * (Fd.half + cv), cu];
    var ddu = Fd.ns ? du : Fd.sg * dv, ddv = Fd.ns ? Fd.sg * dv : du;
    /* con el módulo de puertas cargado la hoja es una puerta real (se abre con E y su colisión la sigue, ver hollowDoor21);
       la hoja fija batida contra el muro sólo queda de respaldo para las piezas aisladas (CAP21) o si no hay puertas */
    if (CAP21 || !(window.DOORS_VGAI && window.DOORS_VGAI.addDoor)) mt21('wd', function () { K.b(1.4, 2.3, 0.06, 0x4a3020, lp[0], 1.17, lp[1], 0, -Math.atan2(ddv, ddu), 0, 'c'); });
    /* lámpara colgante del techo (geometría y material compartidos) */
    mt21('ru', function () { K.b(0.03, 0.7, 0.03, 0x2a2a28, 0, h1 - 0.55, 0); });
    try {
      LAMPG21 = LAMPG21 || new T.SphereGeometry(0.10, 8, 6);
      LAMPM21 = LAMPM21 || new T.MeshBasicMaterial({ color: 0xffd890 });
      var lb = new T.Mesh(LAMPG21, LAMPM21);
      var lbp = K.P(0, 0);
      lb.position.set(X21 + lbp[0], h1 - 0.95, lbp[1]);
      V.g.add(lb);
    } catch (eLamp) { }
    /* rótulo sobre la puerta */
    if (o.shop && o.shop.sign) {
      var sp2 = Fd.P(dOff, 0.16);
      sign21(sp2[0], 3.15, sp2[1], a + (doorFace === 'n' ? 0 : doorFace === 's' ? Math.PI : doorFace === 'w' ? -Math.PI / 2 : Math.PI / 2), Math.min(4.2, o.shop.wide || 4), 0.62, o.shop.sign, o.shop.col);
      hangingLamp21(Fd, dOff - doorW / 2 - 0.55, 2.9, 0.5);
    }
    if (o.poster) {
      var Fq2 = fc21(K, oo, doorFace), pst2 = Fq2.P(dOff + doorW / 2 + 1.0, 0.04);
      poster21(pst2[0], 1.75, pst2[1], a + (doorFace === 'n' ? 0 : doorFace === 's' ? Math.PI : doorFace === 'w' ? -Math.PI / 2 : Math.PI / 2), 0.9, 1.25, o.poster);
    }
    regBld21(o, 'hollow', K);
    BID21 = 0;
    return K;
  }

  /* ==========================================================================
     6. PROPS URBANOS
     ========================================================================== */
  function rail21(x, z0, z1) {
    var dz = z1 < z0 ? -1 : 1, sp = 1.1;
    for (var z = z0; dz < 0 ? z > z1 : z < z1; z += 16 * dz) {
      var ze = dz < 0 ? Math.max(z1, z - 16) : Math.min(z1, z + 16);
      var L = Math.abs(ze - z), cz = (z + ze) / 2;
      mt21('rl', function () { bx21(3.4, 0.24, L, 0x5a5650, x, 0.02 + vfl21(x, cz), cz, 0, 0, 0, 'r'); });
      mt21('ru', function () {
        for (var s = -1; s <= 1; s += 2) bx21(0.10, 0.16, L, 0x8a8680, x + s * 0.72, 0.28, cz);
      });
      mt21('wd', function () {
        for (var k = 0; k < L; k += sp) bx21(2.5, 0.1, 0.24, 0x3a2a1c, x, 0.17, z + dz * (k + sp / 2), 0, 0, 0, 'r');
      });
    }
  }
  function rd21(x0, z0, x1, z1, w, col, mat) {
    var dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz);
    var n = Math.max(1, Math.ceil(L / 12));
    for (var i = 0; i < n; i++) {
      var t = (i + 0.5) / n, x = x0 + dx * t, z = z0 + dz * t;
      /* calzada sin variación de tono por pieza (wear 0): donde dos calles se cruzan sus
         caras coplanares tienen el mismo color y no parpadean */
      mt21(mat || 'cb', function () {
        pBox(q21('r'), w, 0.12, L / n + 0.7, col || 0x6a665e, X21 + x, vfl21(x, z) + 0.02, z, 0, ry, 0, 0);
      });
      /* bordillos: dos tiras laterales (antes era una losa clara de ancho completo que tapaba el asfalto) */
      if (w < 20) {
        var lx = Math.cos(ry), lz = -Math.sin(ry);
        mt21('ml', function () {
          for (var cs = -1; cs <= 1; cs += 2) {
            pBox(q21('r'), 0.34, 0.16, L / n + 0.7, 0xb0aa9a, X21 + x + lx * cs * (w / 2 + 0.17), vfl21(x, z) + 0.05, z + lz * cs * (w / 2 + 0.17), 0, ry, 0, 0);
          }
        });
      }
    }
  }
  function puddle21(x, z, r) {
    bx21(r, 0.03, r * 0.7, 0x2a3238, x, vfl21(x, z) + 0.14, z, 0, r21() * 3, 0, 'r');
  }
  function crater21(x, z, r) {
    mt21('gr', function () {
      cy21(r, r * 0.85, 0.16, 0x3a342c, x, vfl21(x, z) + 0.02, z, 0, 0, 0, 9, 'r');
      cy21(r * 0.6, r * 0.5, 0.12, 0x24201a, x, vfl21(x, z) + 0.06, z, 0, 0, 0, 7, 'r');
      /* escombros alrededor del cráter */
      for (var i = 0; i < 6; i++) {
        var aa = i / 6 * 6.283, dd = r * (0.85 + r21() * 0.5);
        bx21(0.3 + r21() * 0.5, 0.18 + r21() * 0.2, 0.3 + r21() * 0.4,
          0x6a665c, x + Math.cos(aa) * dd, vfl21(x, z) + 0.1, z + Math.sin(aa) * dd, r21() * 0.3, r21() * 3, 0, 'r');
      }
    });
    mound21(x, z, r * 2.2, 0.16);
  }
  function sandbag21(x0, z0, x1, z1, h) {
    var dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx);
    var rows = Math.max(1, Math.round(h / 0.3)), n = Math.max(1, Math.round(L / 0.92));
    for (var r = 0; r < rows; r++) for (var i = 0; i < n; i++) {
      var t = (i + 0.5 + (r % 2 ? 0.5 : 0)) / n;
      if (t > 1) continue;
      var x = x0 + dx * t, z = z0 + dz * t;
      mt21('sb', function () {
        bx21(0.9, 0.3, 0.55, shade(0xa49470, 0.9 + r21() * 0.2), x, vfl21(x, z) + 0.15 + r * 0.3, z, 0, ry + (r21() - 0.5) * 0.12, 0, 'r');
      });
    }
    var k = Math.max(1, Math.ceil(L / 1.8));
    for (var j = 0; j < k; j++) {
      var tt = (j + 0.5) / k;
      ob21(x0 + dx * tt, z0 + dz * tt, 0.55, 0.55, h);
    }
    cv21((x0 + x1) / 2, (z0 + z1) / 2, 1.6);
  }
  function ring21(cx, cz, r, h, open) {
    var n = Math.round(r * 6.283 / 1.0);
    for (var i = 0; i < n; i++) {
      var a = i / n * 6.283;
      var da = Math.abs(((a - open) % 6.283 + 9.42) % 6.283 - 3.14);
      if (da < 0.55) continue;
      var x = cx + Math.sin(a) * r, z = cz - Math.cos(a) * r;
      for (var k = 0; k < Math.round(h / 0.3); k++) {
        mt21('sb', function () {
          bx21(0.9, 0.3, 0.55, shade(0xa49470, 0.9 + r21() * 0.2), x, vfl21(x, z) + 0.15 + k * 0.3, z, 0, -a + (k % 2) * 0.1, 0, 'r');
        });
      }
    }
    for (var o = 0; o < 8; o++) {
      var a2 = (o + 0.5) / 8 * 6.283;
      var da2 = Math.abs(((a2 - open) % 6.283 + 9.42) % 6.283 - 3.14);
      if (da2 < 0.8) continue;
      ob21(cx + Math.sin(a2) * r, cz - Math.cos(a2) * r, 0.75, 0.75, h);
    }
    cv21(cx, cz, r);
  }
  function crate21(x, z, n, col, ry) {
    mt21('wd', function () {
      for (var i = 0; i < n; i++) {
        var ox = (i % 3) * 1.05, oz = ((i / 3) | 0) * 0.8;
        bx21(0.95, 0.68, 0.72, col || 0x5a4a32, x + ox, vfl21(x, z) + 0.34, z + oz, 0, ry || 0, 0, 'c');
        bx21(0.97, 0.05, 0.74, shade(col || 0x5a4a32, 0.8), x + ox, vfl21(x, z) + 0.7, z + oz, 0, ry || 0, 0, 'c');
        bx21(0.99, 0.07, 0.10, shade(col || 0x5a4a32, 1.15), x + ox, vfl21(x, z) + 0.55, z + oz + 0.3, 0, ry || 0, 0);
      }
    });
    /* colisión = huella visible (columnas de 1,05 m, filas de 0,8 m), girada con ry */
    var cols = Math.min(n, 3), rows = Math.ceil(n / 3);
    var chw = ((cols - 1) * 1.05 + 0.95) / 2, chd = ((rows - 1) * 0.8 + 0.72) / 2;
    var ccx = (cols - 1) * 1.05 / 2, ccz = (rows - 1) * 0.8 / 2, cr = ry || 0, sn = Math.abs(Math.sin(cr)), cs2 = Math.abs(Math.cos(cr));
    ob21(x + ccx * Math.cos(cr) + ccz * Math.sin(cr), z - ccx * Math.sin(cr) + ccz * Math.cos(cr), chw * cs2 + chd * sn, chw * sn + chd * cs2, 0.75);
  }
  function drum21(x, z, n) {
    mt21('ru', function () {
      for (var i = 0; i < n; i++) {
        cy21(0.3, 0.3, 0.92, i % 3 ? 0x3a4a3a : 0x6a3a2a, x + (i % 3) * 0.68, vfl21(x, z) + 0.46, z + ((i / 3) | 0) * 0.68, 0, 0, 0, 8, 'c');
        cy21(0.315, 0.315, 0.05, 0x2a2a26, x + (i % 3) * 0.68, vfl21(x, z) + 0.66, z + ((i / 3) | 0) * 0.68, 0, 0, 0, 8);
        cy21(0.315, 0.315, 0.05, 0x2a2a26, x + (i % 3) * 0.68, vfl21(x, z) + 0.26, z + ((i / 3) | 0) * 0.68, 0, 0, 0, 8);
      }
    });
    ob21(x + 0.7, z + 0.35, 1.1, 0.75, 0.95);
  }
  function freeLamp21(x, z) {
    /* flancos de la plaza (hs21 se construyen después de las farolas de las calles): oeste x -186..-172, este x 8..22 */
    if (z < -170 && z > -345 && ((x > -188 && x < -170) || (x > 6 && x < 24))) return false;
    for (var i = 0; i < obstB.length; i++) {
      var b = obstB[i];
      if (Math.abs(X21 + x - b.x) < b.hw + 0.6 && Math.abs(z - b.z) < b.hd + 0.6) return false;
    }
    return true;
  }
  function lamp21(x, z, h, ry) {
    h = h || 5.4;
    var y = vfl21(x, z), K = kit21(x, z, ry || 0);
    mt21('ru', function () {
      K.cy(0.22, 0.26, 0.6, 0x232523, 0, y + 0.3, 0, 0, 0, 0, 8);          /* basamento */
      K.cy(0.08, 0.12, h, 0x2a2c2a, 0, y + h / 2, 0, 0, 0, 0, 6);          /* fuste */
      K.cy(0.13, 0.13, 0.12, 0x232523, 0, y + h * 0.55, 0, 0, 0, 0, 8);    /* anillo */
      K.b(1.0, 0.07, 0.07, 0x2a2c2a, 0.45, y + h, 0);                      /* brazo */
      K.b(0.05, 0.5, 0.05, 0x2a2c2a, 0.3, y + h - 0.25, 0, 0, 0, 0.7);     /* tornapuntas */
      K.b(0.44, 0.06, 0.44, 0x1e201e, 0.9, y + h - 0.03, 0);               /* sombrerete */
      K.cy(0.02, 0.24, 0.22, 0x1e201e, 0.9, y + h + 0.1, 0, 0, 0, 0, 4);
    });
    mt21('gl', function () { K.b(0.30, 0.38, 0.30, 0xffd890, 0.9, y + h - 0.28, 0, 0, 0, 0, 'c'); });
    ob21(x, z, 0.25, 0.25, h);
  }
  function palm21(x, z, h) {
    h = h || 8;
    if (flq21('palm', x, z, h)) { ob21(x, z, 0.3, 0.3, h * 0.8); return; }
    var y = vfl21(x, z), lean = (r21() - 0.5) * 1.6;
    for (var i = 0; i < 6; i++) {
      var t = i / 6, t2 = (i + 1) / 6;
      bx21(0.34, h / 6 + 0.1, 0.34, i % 2 ? 0x6a563a : 0x5c4a34,
        x + lean * t * t, y + h * (t + 0.5 / 6), z + lean * 0.4 * t * t, 0, 0, lean * 0.05, 'r');
    }
    var top = [x + lean, y + h, z + lean * 0.4];
    for (var f = 0; f < 9; f++) {
      var a = f / 9 * 6.283 + r21() * 0.4, len = 2.6 + r21() * 1.4;
      bm21(0x3e5a34, top[0], top[1], top[2],
        top[0] + Math.cos(a) * len, top[1] - 0.9 - r21() * 0.5, top[2] + Math.sin(a) * len, 0.42);
      for (var l2 = 0; l2 < 4; l2++) {
        var tt2 = (l2 + 1) / 5;
        bx21(0.9, 0.05, 0.34, 0x4a6a3a,
          top[0] + Math.cos(a) * len * tt2, top[1] - 0.9 * tt2 + 0.1, top[2] + Math.sin(a) * len * tt2,
          0, -a, 0.2, 'r');
      }
    }
    cy21(0.24, 0.24, 0.4, 0x3a2e1a, top[0], top[1] - 0.2, top[2], 0, 0, 0, 8, 'r');
    ob21(x, z, 0.3, 0.3, h * 0.8);
  }
  function fern21(x, z, s) {
    s = s || 1;
    if (flq21('fern', x, z, s)) return;
    var y = vfl21(x, z);
    for (var f = 0; f < 7; f++) {
      var a = f / 7 * 6.283;
      bm21(0x2e4a26, x, y + 0.1, z, x + Math.cos(a) * 1.6 * s, y + 1.5 * s, z + Math.sin(a) * 1.6 * s, 0.28 * s);
      for (var l = 0; l < 3; l++) {
        bx21(0.7 * s, 0.04, 0.3 * s, 0x3a5a2e,
          x + Math.cos(a) * (0.6 + l * 0.45) * s, y + (0.6 + l * 0.4) * s, z + Math.sin(a) * (0.6 + l * 0.45) * s,
          0, -a, 0.35, 'r');
      }
    }
  }
  function ravenala21(x, z, h) {
    h = h || 5.2;
    if (flq21('raven', x, z, h)) { ob21(x, z, 0.3, 0.3, h); return; }
    var y = vfl21(x, z);
    cy21(0.22, 0.3, h, 0x5a4a34, x, y + h / 2, z, 0, 0, 0, 7, 'r');
    for (var f = 0; f < 11; f++) {
      var a = f / 11 * 6.283;
      bm21(0x3a5a3c, x, y + h, z, x + Math.cos(a) * 2.2, y + h + 0.5, z + Math.sin(a) * 2.2, 0.38);
      bx21(1.5, 0.05, 0.55, 0x466a44, x + Math.cos(a) * 2.6, y + h + 0.45, z + Math.sin(a) * 2.6, 0, -a, 0.1, 'r');
    }
    ob21(x, z, 0.3, 0.3, h);
  }
  function olive21(x, z, s) {
    s = s || 1;
    if (flq21('olive', x, z, s)) { ob21(x, z, 0.3, 0.3, 3 * s); return; }
    var y = vfl21(x, z);
    cy21(0.18 * s, 0.28 * s, 2.4 * s, 0x4a3c2a, x, y + 1.2 * s, z, 0, 0, 0.04, 6, 'r');
    for (var i = 0; i < 4; i++) {
      var a = r21() * 6.283;
      bm21(0x4a3c2a, x, y + 2.2 * s, z, x + Math.cos(a) * 1.2 * s, y + 3.2 * s, z + Math.sin(a) * 1.2 * s, 0.2 * s);
    }
    ge21(gSph(1.7 * s, 8, 6), 0x5a6a44, x, y + 3.6 * s, z, 0, 0, 0, 1, 0.8, 1, 'r');
    ob21(x, z, 0.3, 0.3, 3 * s);
  }
  function cypress21(x, z, h) {
    h = h || 7;
    if (flq21('cypress', x, z, h)) { ob21(x, z, 0.3, 0.3, h * 0.6); return; }
    var y = vfl21(x, z);
    cy21(0.14, 0.2, h * 0.3, 0x4a3a28, x, y + h * 0.15, z, 0, 0, 0, 6, 'r');
    ge21(gCone(h * 0.22, h, 7), 0x2e4028, x, y + h * 0.55, z, 0, 0, 0, 1, 1, 1, 'r');
    ob21(x, z, 0.3, 0.3, h * 0.6);
  }
  function vine21(x, z, h, col) {
    for (var i = 0; i < 6; i++) {
      var ox = (r21() - 0.5) * 4, oz = (r21() - 0.5) * 1.2;
      bx21(0.06, h * (0.4 + r21() * 0.6), 0.06, col || 0x2e4a28, x + ox, vfl21(x, z) + h * 0.5, z + oz, 0, 0, 0, 'r');
      bx21(0.4, 0.3, 0.06, col || 0x365a30, x + ox, vfl21(x, z) + h * 0.8, z + oz, 0, 0, 0, 'r');
    }
  }
  function crane21(x, z, H, ry) {
    var y = vfl21(x, z);
    H = H || 22;
    /* base */
    bx21(4.2, 0.8, 4.2, 0x5a5a52, x, y + 0.4, z, 0, ry, 0, 'c');
    for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) {
      bx21(0.42, H, 0.42, 0x6a5a3a, x + a * 1.2, y + H / 2, z + b * 1.2, 0, ry, 0, 'c');
      bm21(0x6a5a3a, x + a * 1.2, y + 1, z + b * 1.2, x + a * 0.4, y + H, z + b * 0.4, 0.14);
    }
    for (var lv = 2.4; lv < H; lv += 2.6) {
      bx21(2.8, 0.12, 0.12, 0x5a4a30, x, y + lv, z, 0, ry, 0, 'c');
      bx21(0.12, 0.12, 2.8, 0x5a4a30, x, y + lv, z, 0, ry, 0, 'c');
      bm21(0x5a4a30, x - 1.15, y + lv, z, x + 1.15, y + lv + 2.4, z, 0.08);
    }
    /* pluma */
    bx21(0.5, 0.6, 14, 0x6a5a3a, x, y + H + 0.4, z + 5.5, 0, ry, 0, 'c');
    bm21(0x5a4a30, x, y + H + 0.9, z + 12, x, y + H + 0.2, z + 0.6, 0.08);
    /* contrapeso y cabina */
    bx21(1.6, 1.2, 1.6, 0x3a3a34, x, y + H + 0.2, z - 1.4, 0, ry, 0, 'c');
    bx21(1.9, 1.5, 2.0, 0x4a4a42, x, y + H - 1.4, z + 1.0, 0, ry, 0, 'c');
    /* gancho y cable */
    bm21(0x2a2a2a, x, y + H + 0.2, z + 11.6, x, y + 5.6, z + 11.6, 0.05);
    bx21(0.5, 0.6, 0.4, 0x2a2a2a, x, y + 5.2, z + 11.6);
    /* luces de trabajo */
    bx21(0.28, 0.24, 0.28, 0xffd890, x, y + H + 0.9, z + 8.5, 0, 0, 0, 'c');
    ob21(x, z, 1.8, 1.8, H * 0.4);
  }
  function fueltank21(x, z, r, h) {
    var y = vfl21(x, z);
    cy21(r, r, h, 0x6a6a62, x, y + h / 2, z, 0, 0, 0, 14, 'c');
    ge21(gSph(r, 12, 6), 0x6a6a62, x, y + h, z, 0, 0, 0, 1, 0.35, 1, 'c');
    cy21(r + 0.12, r + 0.12, 0.3, 0x4a4a44, x, y + h * 0.6, z, 0, 0, 0, 14, 'c');
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * 6.283;
      bx21(0.1, h, 0.1, 0x4a4a44, x + Math.cos(a) * r, y + h / 2, z + Math.sin(a) * r, 0, 0, 0, 'c');
    }
    /* escalerilla y válvulas */
    bx21(0.08, h, 0.7, 0x3a3a34, x + r + 0.1, y + h / 2, z);
    cy21(0.18, 0.18, 1.2, 0x8a6a3a, x, y + h + 0.3, z + r * 0.5, 0, 0, 0, 8, 'c');
    ob21(x, z, r, r, h * 0.9);
    cv21(x + r * 0.8, z, r * 0.8);
  }
  /* líneas extra del informe final que aporten las extensiones (decisiones de la campaña, etc.) */
  function extHtml21() {
    var h = '';
    for (var i = 0; i < EXT21.length; i++) { try { if (EXT21[i].endHtml) h += EXT21[i].endHtml() || ''; } catch (e) { } }
    return h;
  }
  function zep21() {
    var g = new T.Group(), q = PB();
    /* casco */
    pa(q, gSph(9, 16, 10), 0x4a4e42, 0, 0, 0, 0, 0, 0, 1.6, 1, 7.2);
    for (var i = 0; i < 12; i++) {
      var t = (i / 11 - 0.5) * 2;
      pBox(q, 9.2 * 1.6 * Math.sqrt(Math.max(0.02, 1 - t * t * 0.9)), 0.12, 0.3,
        0x3e4238, 0, 0, t * 60, 0, 0, 0);
    }
    /* aletas */
    for (var s = -1; s <= 1; s += 2) {
      pBox(q, 1.2, 0.2, 9, 0x3e4238, s * 9, 0, -52, 0, s * 0.35, 0);
      pBox(q, 0.2, 7, 8, 0x3e4238, 0, s * 2.2, -53, 0, 0, 0);
    }
    /* góndola */
    pBox(q, 3.4, 2.2, 16, 0x3a3e34, 0, -8.6, 2, 0, 0, 0);
    pBox(q, 3.6, 0.24, 16.4, 0x2e3228, 0, -7.4, 2, 0, 0, 0);
    for (var w = 0; w < 6; w++) {
      pBox(q, 1.0, 0.7, 1.0, 0xffe0a0, -1.2 + (w % 2) * 2.4, -8.9, -4 + w * 2.4, 0, 0, 0);
    }
    /* motores */
    for (var m = -1; m <= 1; m += 2) {
      pBox(q, 1.4, 1.0, 2.2, 0x2e3228, m * 5.4, -5.4, 8, 0, 0, 0);
      pCyl(q, 0.9, 0.7, 0.3, 0x1a1c18, m * 5.4, -5.4, 9.2, 1.5708, 0, 0, 10);
    }
    var mesh = pbMesh(q, g, VCM);
    mesh.name = 'zep21';
    V.zep = {
      g: g, t: 0, x: -40, z: -430, y: 88, ry: 0.35,
      eng: [], bombs: 0, hp: 400
    };
    g.position.set(X21 - 120, 96, -300);
    g.rotation.y = 0.4;
    scene.add(g);
    return g;
  }
  function dragon21(scale) {
    var g = new T.Group(), q = PB(), S = scale || 1;
    var C = 0x241e1a, D = 0x161210, B = 0x3a2c22;
    /* cuerpo segmentado */
    for (var i = 0; i < 9; i++) {
      var t = i / 8;
      pa(q, gSph(1.5 - t * 0.9, 8, 6), i % 2 ? C : B, 0, 0, -i * 2.2, 0, 0, 0, 1.1, 0.95, 1);
    }
    /* cuello y cabeza */
    for (var n = 0; n < 4; n++) {
      pa(q, gSph(0.85 - n * 0.12, 8, 6), B, 0, 0.3 + n * 0.35, 2.4 + n * 1.5, 0, 0, 0, 1, 1, 1.2);
    }
    pa(q, gSph(1.0, 8, 6), C, 0, 1.7, 8.8, 0, 0, 0, 1.2, 0.9, 1.6);
    pBox(q, 0.5, 0.3, 1.6, C, 0, 1.5, 10.2, 0.2, 0, 0);
    /* cuernos y ojos */
    pCyl(q, 0.1, 0.02, 1.2, 0xd8ccb0, -0.35, 2.3, 8.2, -0.5, 0, 0.2, 5);
    pCyl(q, 0.1, 0.02, 1.2, 0xd8ccb0, 0.35, 2.3, 8.2, -0.5, 0, -0.2, 5);
    /* alas */
    for (var s = -1; s <= 1; s += 2) {
      pBox(q, 9, 0.12, 4.6, D, s * 5.2, 0.4, -0.4, 0, s * 0.16, s * 0.1);
      pBox(q, 7, 0.1, 3.2, 0x2a2018, s * 7.6, 0.5, -2.4, 0, s * 0.3, s * 0.16);
      for (var b = 0; b < 4; b++) {
        pBox(q, 8, 0.06, 0.2, 0x4a382a, s * 5.4, 0.42, -3.0 + b * 1.8, 0, s * 0.18, s * 0.09);
      }
    }
    /* cola */
    for (var tl = 0; tl < 5; tl++) {
      pa(q, gSph(0.7 - tl * 0.1, 6, 5), B, 0, -tl * 0.2, -20 - tl * 2.0, 0, 0, 0, 0.9, 0.8, 1.4);
    }
    pBox(q, 3.4, 0.1, 1.6, D, 0, -1.2, -30, 0, 0, 0);
    var mesh = pbMesh(q, g, VCM);
    mesh.name = 'dragon21';
    g.scale.setScalar(S);
    scene.add(g);
    return g;
  }
  function searchlight21(x, z, ry) {
    var y = vfl21(x, z);
    cy21(0.5, 0.6, 0.9, 0x3a3a34, x, y + 0.45, z, 0, 0, 0, 8, 'c');
    bx21(0.9, 1.0, 0.9, 0x4a4a42, x, y + 1.2, z, 0, ry, 0, 'c');
    var c = new T.Mesh(new T.ConeGeometry(7, 90, 14, 1, true),
      new T.MeshBasicMaterial({
        color: 0xdfe8ff, transparent: true, opacity: 0.055,
        depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
      }));
    c.position.set(X21 + x, y + 1.4, z);
    c.rotation.x = -1.15;
    c.rotation.y = ry || 0;
    c.translateY(-45);
    V.g.add(c);
    V.lights.push({ m: c, t: r21() * 10, sp: 0.25 + r21() * 0.2, ry: ry || 0 });
  }
  function boat21(x, z, ry, col) {
    var y = SEA_Y + 0.2;
    var g = new T.Group(), q = PB();
    pBox(q, 2.2, 0.9, 6.4, col || 0x3a4a4a, 0, 0.45, 0);
    pa(q, gCone(1.1, 2.2, 6), shade(col || 0x3a4a4a, 0.85), 0, 0.45, 3.2, 1.5708, 0, 0, 1, 1, 1.2);
    pBox(q, 1.9, 0.2, 5.6, 0x6a5a40, 0, 0.95, -0.2);
    pBox(q, 0.9, 1.5, 1.3, 0x8a8478, 0, 1.6, -1.6);
    pCyl(q, 0.08, 0.1, 5.4, 0x5a4a34, 0, 3.2, 0.6, 0, 0, 0, 6);
    pBox(q, 2.4, 0.08, 0.08, 0x5a4a34, 0, 5.6, 0.6);
    var mesh = pbMesh(q, g, VCM);
    g.position.set(X21 + x, y, z);
    g.rotation.y = ry || 0;
    g.rotation.z = (r21() - 0.5) * 0.06;
    scene.add(g);
    return g;
  }
  function tram21(x, z, ry) {
    var y = vfl21(x, z);
    var g = new T.Group(), q = PB();
    pBox(q, 2.4, 1.9, 8.6, 0x6a4a34, 0, 1.6, 0);
    pBox(q, 2.5, 0.3, 8.8, 0x3a3a34, 0, 2.65, 0);
    for (var i = 0; i < 6; i++) {
      pBox(q, 2.42, 1.0, 1.1, 0x2a3034, 0, 2.0, -3.4 + i * 1.4, 0, 0, 0);
    }
    pBox(q, 1.2, 1.5, 0.1, 0x2a3034, 0, 1.9, 4.32);
    for (var w = -1; w <= 1; w += 2) for (var w2 = -1; w2 <= 1; w2 += 2) {
      pCyl(q, 0.55, 0.55, 0.4, 0x1a1a1a, w * 1.25, 0.55, w2 * 2.8, 0, 0, 1.5708, 10);
    }
    pCyl(q, 0.07, 0.07, 3.4, 0x2a2a2a, 0, 4.2, 0, 0, 0, 0, 6);
    var mesh = pbMesh(q, g, VCM);
    g.position.set(X21 + x, y, z);
    g.rotation.y = ry || 0;
    g.rotation.z = 0.07;
    g.rotation.x = -0.04;
    scene.add(g);
    ob21(x, z, 1.5, 4.4, 3.0);
    cv21(x, z, 2.4);
    return g;
  }
  function wagon21(x, z, ry, kind) {
    var y = vfl21(x, z) + 0.24;
    var g = new T.Group(), q = PB();
    var C = kind === 'tank' ? 0x3a3a34 : 0x5a4a3a;
    pBox(q, 2.9, 2.4, 9.4, C, 0, 2.2, 0);
    if (kind === 'box') {
      pBox(q, 3.0, 0.22, 9.6, 0x3a2e22, 0, 3.45, 0);
      for (var i = 0; i < 7; i++) pBox(q, 3.02, 2.3, 0.12, 0x4a3a2a, 0, 2.2, -4.4 + i * 1.5, 0, 0, 0);
      pBox(q, 3.04, 0.7, 9.44, 0x2a2420, 0, 1.2, 0);
    } else if (kind === 'flat') {
      pBox(q, 3.0, 0.24, 9.6, 0x4a3a2a, 0, 3.4, 0);
      pBox(q, 3.1, 0.3, 0.3, 0x3a2a1a, 0, 3.5, 4.6);
    } else {
      pBox(q, 2.6, 0.7, 7.8, 0x2e2e2a, 0, 3.7, 0);
      pCyl(q, 0.5, 0.5, 0.6, 0x2a2a2a, 0, 4.3, 0, 0, 0, 0, 10);
    }
    for (var s = -1; s <= 1; s += 2) for (var w = -1; w <= 1; w += 2) {
      pCyl(q, 0.5, 0.5, 0.3, 0x1c1c1c, s * 0.85, 0.5, w * 3.1, 0, 0, 1.5708, 10);
    }
    var mesh = pbMesh(q, g, VCM);
    g.position.set(X21 + x, y, z);
    g.rotation.y = ry || 0;
    scene.add(g);
    ob21(x, z, 1.5, 4.8, 3.4);
    return g;
  }
  function loco21(x, z, ry) {
    var y = vfl21(x, z) + 0.24;
    var g = new T.Group(), q = PB();
    pBox(q, 2.8, 1.1, 10.4, 0x2a2a28, 0, 0.9, 0);
    pCyl(q, 0.75, 0.75, 4.2, 0x2e2e2c, 0, 1.9, 1.0, 0, 0, 1.5708, 12);
    pCyl(q, 0.5, 0.7, 1.0, 0x3a3a36, 0, 3.0, 2.6, 0, 0, 0, 10);
    pBox(q, 1.4, 0.7, 1.4, 0x3a3a36, 0, 2.9, 1.0);
    pBox(q, 2.7, 1.9, 3.2, 0x4a3a2c, 0, 2.1, -3.4);
    pBox(q, 2.8, 0.2, 3.4, 0x2a2a26, 0, 3.2, -3.4);
    for (var w = -1; w <= 1; w += 2) for (var s = -1; s <= 1; s += 2) {
      pCyl(q, 0.6, 0.6, 0.28, 0x1c1c1c, w * 0.9, 0.6, s * 3.4, 0, 0, 1.5708, 10);
    }
    pCyl(q, 0.16, 0.2, 1.6, 0x2a2a28, 0, 3.6, 4.4, 0, 0, 0, 6);
    var mesh = pbMesh(q, g, VCM);
    g.position.set(X21 + x, y, z);
    g.rotation.y = ry || 0;
    scene.add(g);
    ob21(x, z, 1.6, 5.4, 3.4);
    return g;
  }
  function barrelsAndPlanks21(x, z) {
    bx21(3.2, 0.08, 0.4, 0x6a5236, x, vfl21(x, z) + 0.04, z, 0, r21() * 3, 0, 'r');
    drum21(x + 1.6, z + 0.6, 3);
  }
  /* ==========================================================================
     7. CONSTRUCCIÓN DEL MAPA — VARESK 1922
     ========================================================================== */
  /* rutas de los sectores I y II (se declaran antes para que la urbanización las respete) */
  var RT_I21 = {
    main: [[-440, -98], [-420, -150], [-350, -230], [-290, -250], [-205, -258]],
    south: [[-440, -98], [-380, -106], [-300, -114], [-230, -120], [-168, -130]],
    north: [[-440, -98], [-470, -250], [-440, -322], [-290, -322], [-205, -322]]
  };
  var RT_II21 = {
    main: [[-168, -258], [-120, -258], [-80, -222], [-40, -250], [-5, -258]],
    west: [[-168, -330], [-120, -330], [-60, -330], [-5, -330]],
    interior: [[-168, -214], [-120, -214], [-90, -190], [-40, -214], [-5, -214]]
  };
  function routeSegs21(R) {
    var out = [];
    for (var k in R) for (var i = 0; i + 1 < R[k].length; i++) out.push([R[k][i][0], R[k][i][1], R[k][i + 1][0], R[k][i + 1][1], 5]);
    return out;
  }
  var K21 = {
    routes: {}, spawn: [-440, -98], truckAt: [375, -170],
    cps: [[-440, -98], [-168, -258], [62, -352], [62, -178], [152, -132], [330, -330], [470, -300], [425, -205]]
  };


  /* -------------------------------------------------------------- SECTOR III */
  function secCurtidores21() {
    SEC21 = 's3';
    var zs = [-196, -212, -228, -260, -276, -292, -308, -324];
    for (var i = 0; i < zs.length; i++) {
      var open = (i % 2 === 0);
      if (open) hollow21({
        x: -14, z: zs[i], w: 18, d: 12, h: 7.0, fl: 2, door: 'e', dOff: 0.8, int: true, wall: 0xb8a488,
        furn: i === 6 ? 'almacen' : 'curtiembre', mat: i === 4 ? 'bk' : 'pl', floor: 'cc',
        poster: i === 0 ? 'a' : null, arch: i === 0, floor2: 'fl'
      });
      else hs21({
        x: -14, z: zs[i], w: 18, d: 12, fl: 2, door: 'e', faces: 'nes', wall: 0xb0a084,
        mat: i % 4 === 1 ? 'bk' : 'pl', boxes: true, quoin: i === 3,
        plate: i === 1 ? 'CURTIDOS AURER' : (i === 5 ? 'TINTES VARESK' : null)
      });
      hs21({
        x: 14, z: zs[i], w: 18, d: 12, fl: i % 3 === 0 ? 3 : 2, door: 'w', faces: 'nws', wall: 0xbfae90,
        mat: i % 3 === 0 ? 'bk' : 'pl', quoin: i % 2 === 1, boxes: i % 2 === 0
      });
    }
    /* patio de los curtidores */
    hollow21({
      x: 14, z: -244, w: 18, d: 14, h: 7.4, fl: 2, door: 'w', dOff: 0, int: true, wall: 0xc4b294,
      furn: 'curtiembre', mat: 'pl', floor: 'cc', arch: true, poster: 'c'
    });
    /* patio trasero (al este del muro x = 23): antes la tina pisaba el muro y las pieles colgaban DENTRO del edificio */
    cy21(1.5, 1.5, 0.9, 0x5a564e, 26.2, vfl21(26.2, -244) + 0.45, -244, 0, 0, 0, 12, 'c');
    bx21(3.0, 0.1, 0.1, 0x6a5a40, 26.2, vfl21(26.2, -244) + 1.6, -244, 0, 0, 0, 'c');
    cy21(0.08, 0.08, 1.6, 0x4a3a28, 26.2, vfl21(26.2, -244) + 2.4, -244, 0, 0, 0, 6);
    ob21(26.2, -244, 1.5, 1.5, 0.9);
    for (var h = 0; h < 4; h++) {
      bx21(2.4, 1.6, 0.1, 0x6a5030, 26.5 + h * 0.6, vfl21(26.5, -240) + 1.9, -240.5, 0, 0, 0, 'c');
    }

    /* el callejón: 7 m de ancho, cables, charcos y escombros */
    rd21(0, -186, 0, -334, 7, 0x5a5650);
    for (var c = 0; c < 9; c++) {
      var cz = -190 - c * 16;
      bm21(0x1a1a18, -3.2, vfl21(0, cz) + 4.6, cz, 3.2, vfl21(0, cz) + 4.2, cz + 0.6, 0.025);
      if (c % 3 === 0) {
        var lampG = new T.Mesh(new T.BoxGeometry(0.34, 0.3, 0.34),
          new T.MeshBasicMaterial({ color: 0xffd890 }));
        lampG.position.set(X21 + 0.2, vfl21(0, cz) + 4.4, cz);
        V.g.add(lampG);
      }
      puddle21((r21() - 0.5) * 4, cz + 6, 2.0 + r21());
      crate21(-2.2, cz + 10, 2, 0x4a3a28);
    }
    /* escalera destruida entre dos casas: peldaños macizos apoyados en el suelo (antes flotaban a 0,3 m y la colisión era un bloque
       de 3,2 m que no se podía subir) que llevan a un descanso caminable; colisión igual a lo dibujado */
    var dsB = vfl21(0.5, -270);
    for (var st = 0; st < 5; st++) {
      var dsTop = 0.55 * (st + 1), dsZ = -272 - st * 0.7;
      bx21(2.6, dsTop, 0.8, st % 2 ? 0x6a5540 : 0x74604a, 0.5, dsB + dsTop / 2, dsZ, 0, 0, 0, 'c');
      ob21(0.5, dsZ, 1.3, 0.4, dsTop - 0.45, dsTop - 0.8, true);
    }
    bx21(2.8, 3.3, 2.2, 0x5a4634, 0.5, dsB + 1.65, -276, 0, 0, 0, 'c');          /* pedestal de escombro y descanso (arriba, y = 3,3) */
    bx21(2.9, 0.12, 2.3, 0x6a5540, 0.5, dsB + 3.3 - 0.06, -276, 0, 0, 0, 'c');
    ob21(0.5, -276, 1.4, 1.1, 3.3 - 0.45, 0, true);          /* «step»: se sube desde el último peldaño (2,75) sin que el borde del descanso la frene */
    mound21(0.5, -274, 4, 0.5);
    /* agujero en la pared entre dos locales */
    bx21(1.4, 2.0, 0.5, 0x100e0c, -4.6, vfl21(-4.6, -230) + 1.2, -230, 0, 0, 0, 'r');
    crater21(1.4, -300, 1.8);
    palm21(-6, -186, 5.6); vine21(6, -216, 3.0); vine21(-6, -288, 3.4);
    /* patio de secado con pieles al aire y pilas de cal */
    for (var pv = 0; pv < 3; pv++) {
      var pvx = 26.0, pvz = -252 - pv * 3.2;
      mt21('ml', function () {
        cy21(0.95, 0.88, 0.85, 0x8a8478, pvx, vfl21(pvx, pvz) + 0.43, pvz, 0, 0, 0, 12, 'c');
        cy21(0.80, 0.80, 0.06, 0x3a2e22, pvx, vfl21(pvx, pvz) + 0.82, pvz, 0, 0, 0, 12);
      });
      ob21(pvx, pvz, 0.9, 0.9, 0.9);
    }
    mt21('wd', function () {
      for (var rk = 0; rk < 2; rk++) {
        var rkx = 27.0, rkz = -236 - rk * 4.4;
        cy21(0.08, 0.10, 2.4, 0x5a4228, rkx, vfl21(rkx, rkz) + 1.2, rkz - 1.1, 0, 0, 0, 6);
        cy21(0.08, 0.10, 2.4, 0x5a4228, rkx, vfl21(rkx, rkz) + 1.2, rkz + 1.1, 0, 0, 0, 6);
        bx21(0.10, 0.10, 2.4, 0x5a4228, rkx, vfl21(rkx, rkz) + 2.3, rkz);
      }
    });
    mt21('lv', function () {
      for (var hd2 = 0; hd2 < 4; hd2++) {
        bx21(0.05, 1.6, 0.85, 0xa88460, 20.0, vfl21(20, -240) + 1.5, -235.5 - hd2 * 1.2, 0, 0, 0.04, 'c');
      }
    });
    /* barricas de tinte y útiles del callejón */
    mt21('wd', function () {
      cy21(0.42, 0.38, 0.9, 0x5a3a24, -3.2, vfl21(-3.2, -252) + 0.45, -252, 0, 0, 0, 10, 'c');
      cy21(0.40, 0.36, 0.86, 0x6a4a30, -3.1, vfl21(-3.1, -254) + 0.43, -254, 0, 0, 0, 10, 'c');
    });
    handcart21(-2.6, -228, 0.4);
    bench21(3.0, -318, 0);
    signPost21(-3.0, 3.1, -250, -1.5708, 1.7, 0.5, 'CURTIEMBRE', 0xa89a76);
    K21.routes.III = {
      main: [[0, -186], [0, -220], [-1, -250], [0, -290], [0, -334]],
      west: [[0, -186], [-2.4, -210], [-2.6, -240], [-2.4, -280], [0, -334]],
      east: [[0, -186], [2.4, -210], [2.6, -244], [2.4, -290], [0, -334]]
    };
  }

  /* --------------------------------------------------------------- SECTOR IV */
  function secAlmacenes21() {
    SEC21 = 's4';
    /* naves industriales de ladrillo */
    /* naves industriales HUECAS y entrables (antes: cajas macizas con vanos pintados).
       Muros con skin21 alrededor de vanos reales: portón grande a la calle, puerta trasera,
       ventanas altas con vidrio al fondo del vano; cubierta de chapa con lucernarios. */
    var wh = function (x, z, w, d, h, face, sign) {
      var K = kit21(x, z, 0), th = 0.4, oo = { w: w, d: d }, BRK = 0x8a5a46;
      var f0 = vfl21(x, z);
      /* solera interior */
      mt21('cc', function () { K.b(w - 0.3, 0.12, d - 0.3, 0x5e5a52, 0, 0.06, 0, 0, 0, 0, 'c'); });
      ['n', 's', 'e', 'w'].forEach(function (fc) {
        var F = fc21(K, oo, fc), L = F.L, ns = F.ns, sg = F.sg, ops = [], wins = [];
        var street = fc === face, back = (face === 'e' && fc === 'w') || (face === 'w' && fc === 'e');
        if (street) ops.push({ a0: -2.9, a1: 2.9, y0: 0, y1: 4.4 });
        if (back) ops.push({ a0: L / 4 - 0.8, a1: L / 4 + 0.8, y0: 0, y1: 2.5 });
        var n = Math.max(1, Math.round((L - 2) / 4.2));
        for (var i = 0; i < n; i++) {
          var al = -L / 2 + (i + 0.5) * L / n;
          if (street && Math.abs(al) < 4.2) continue;
          if (back && Math.abs(al - L / 4) < 1.6) continue;
          ops.push({ a0: al - 0.75, a1: al + 0.75, y0: h - 2.6, y1: h - 1.2 });
          wins.push(al);
        }
        var lo = ns ? -L / 2 : -(L / 2 - th), hi = -lo;
        skin21(F, lo, hi, h, th, BRK, 'bk', ops, function (g) {
          if (g.yb - g.ya < 0.05) return;
          var mid = (g.a0 + g.a1) / 2, hl = (g.a1 - g.a0) / 2;
          if (ns) K.ob(mid, sg * (d / 2 - th / 2), hl, th / 2, g.yb, g.ya);
          else K.ob(sg * (w / 2 - th / 2), mid, th / 2, hl, g.yb, g.ya);
        });
        /* ventanas altas: vidrio al fondo del vano + alféizar y cabecero reales */
        for (var j = 0; j < wins.length; j++) win21(F, { trim: 0x6a4634, int: true }, wins[j], h - 2.6, 1.5, 1.4, false, th, null);
        /* zócalo y pilastras sólo en tramos ciegos (sin tapar vanos) */
        mt21('bk', function () {
          F.b(L, 0.5, 0.12, 0x6a4634, 0, 0.25, 0.06, 'c');
          F.b(L + 0.2, 0.36, 0.18, 0x5a3a2a, 0, h - 0.18, 0.09, 'c');
        });
        if (street) {
          mt21('ru', function () {
            /* portón corredera ABIERTO (desplazado a un lado sobre su guía) */
            F.b(5.8, 4.3, 0.12, 0x3a3a34, 5.9, 2.15, 0.12, 'c');
            F.b(12.4, 0.2, 0.2, 0x2a2a26, 2.9, 4.55, 0.16);
            for (var rb = 0; rb < 4; rb++) F.b(1.0, 0.1, 0.14, 0x4a4a42, 3.6 + rb * 1.5, 2.15, 0.19);
            F.b(6.0, 0.2, 1.4, 0x5a5a52, 0, 0.1, 0.7, 'c');
          });
          mt21('wd', function () { F.b(6.2, 0.3, 0.3, 0x4a3424, 0, 4.55, -th / 2, 'c'); });
        }
      });
      /* cubierta: forjado de chapa continuo + dientes de sierra con lucernarios */
      mt21('wm', function () {
        K.b(w + 0.4, 0.16, d + 0.4, 0x5a4a3c, 0, h + 0.08, 0, 0, 0, 0, 'c');
        var nn = Math.round(w / 6);
        for (var i2 = 0; i2 < nn; i2++) {
          K.b(w / nn - 0.2, 0.9, d * 0.85, 0x6a4634, -w / 2 + (i2 + 0.5) * w / nn, h + 0.6, 0, 0, 0, 0, 'c');
          K.b(w / nn - 0.5, 0.06, d * 0.5, 0x8a8a80, -w / 2 + (i2 + 0.5) * w / nn, h + 1.08, 0, 0.16, 0, 0);
        }
      });
      K.ob(0, 0, w / 2, d / 2, h + 1.2, h);
      /* cerchas interiores y columnas de fundición */
      mt21('ru', function () {
        var nt = Math.max(2, Math.round(d / 6));
        for (var t = 0; t < nt; t++) {
          var tz = -d / 2 + (t + 0.5) * d / nt;
          K.b(w - 0.8, 0.22, 0.18, 0x3a3a34, 0, h - 0.4, tz);
          K.b(0.12, 1.2, 0.12, 0x3a3a34, 0, h - 1.0, tz);
          if (t % 2 === 0) { K.cy(0.14, 0.16, h - 0.5, 0x2e2e2a, -w / 4, (h - 0.5) / 2, tz, 0, 0, 0, 8); K.cy(0.14, 0.16, h - 0.5, 0x2e2e2a, w / 4, (h - 0.5) / 2, tz, 0, 0, 0, 8); K.ob(-w / 4, tz, 0.2, 0.2, h - 0.5); K.ob(w / 4, tz, 0.2, 0.2, h - 0.5); }
        }
      });
      /* interior: pilas de cajas, sacos y palés como COBERTURA real */
      mt21('wd', function () {
        for (var c = 0; c < 6; c++) {
          var cu = (face === 'e' ? -1 : 1) * (w / 2 - 3.2 - (c % 2) * 5.2), cv = -d / 2 + 4.5 + ((c / 2) | 0) * (d - 9) / 2;
          var p = K.P(cu, cv);
          bx21(1.2, 1.1, 1.2, 0x5a4228, p[0], f0 + 0.55, p[1], 0, 0.2, 0, 'c');
          bx21(1.2, 1.1, 1.2, 0x5e4630, p[0] + 1.3, f0 + 0.55, p[1], 0, 0.05, 0, 'c');
          if (c % 2) bx21(1.2, 1.1, 1.2, 0x5a4228, p[0] + 0.6, f0 + 1.65, p[1], 0, 0.3, 0, 'c');
          bx21(2.6, 0.12, 1.4, 0x4a3424, p[0] + 0.65, f0 + 0.06, p[1], 0, 0, 0);
          ob21(p[0] + 0.65, p[1], 1.3, 0.65, c % 2 ? 2.2 : 1.1);
        }
      });
      mt21('sb', function () {
        var p = K.P((face === 'e' ? 1 : -1) * (w / 2 - 3), -d / 2 + 3);
        for (var sg2 = 0; sg2 < 5; sg2++) bx21(0.62, 0.36, 0.5, 0xb0a488, p[0], f0 + 0.2 + sg2 * 0.34, p[1], 0.1, 0.4, 0.02, 'c');
        ob21(p[0], p[1], 0.4, 0.35, 1.8);
      });
      if (sign) {
        var sp2 = K.P(face === 'e' ? w / 2 + 0.3 : -w / 2 - 0.3, 0);
        sign21(sp2[0], 5.4, sp2[1], face === 'e' ? Math.PI / 2 : -Math.PI / 2, 5.2, 0.8, sign, 0xb0a488);
      }
      return K;
    };
    wh(-22, -366, 22, 34, 8.2, 'e', 'ALMACENES VARESK');
    wh(-22, -428, 22, 34, 8.6, 'e', 'MUELLES · Nº 4');
    wh(-22, -478, 22, 22, 7.4, 'e', 'CEREALES');
    wh(22, -352, 22, 28, 8.0, 'w', 'CARBÓN Y SAL');
    wh(22, -412, 22, 26, 8.4, 'w', 'MAQUINARIA');
    wh(22, -464, 22, 22, 7.8, 'w', 'AVELLANAS');

    /* calle de los almacenes */
    rd21(0, -334, 0, -500, 18, 0x6a665e);
    bx21(2.0, 0.2, 168, 0x85817a, -10.5, vfl21(-10.5, -400) + 0.1, -417, 0, 0, 0, 'r');
    bx21(2.0, 0.2, 168, 0x85817a, 10.5, vfl21(10.5, -400) + 0.1, -417, 0, 0, 0, 'r');
    /* depósito de Panzerfaust junto a la nave oeste */
    crate21(-8.5, -364, 3, 0x4a5a3a);
    drum21(-8.5, -374, 4);
    barrelsAndPlanks21(-6, -388);
    crate21(5, -430, 5); crate21(6, -444, 3, 0x5a4a32);
    /* patio de maniobras: palés, sacos, bidones y lonas */
    pallet21(-8, -380, 0.2); pallet21(-7, -380.4, 0.2);
    sacks21(-8.4, -404, 6); sacks21(7.8, -420, 4);
    mt21('cl', function () {
      bx21(2.6, 0.10, 4.0, 0x3a4a42, -7.6, vfl21(-7.6, -410) + 1.1, -410, 0.06, 0.2, 0.02, 'c');
      bx21(2.6, 0.08, 3.4, 0x6a6a5a, 7.4, vfl21(7.4, -436) + 0.9, -436, 0.10, -0.3, 0.03, 'c');
    });
        mt21('ru', function () {
      cy21(0.30, 0.30, 0.92, 0x5a4a3a, 6.6, vfl21(6.6, -382) + 0.46, -382, 0, 0, 0, 8, 'c');
      cy21(0.30, 0.30, 0.92, 0x4a4a3a, 7.3, vfl21(7.3, -383) + 0.46, -383, 0, 0, 0, 8, 'c');
    });
    handcart21(-8, -352, 0.8);
    signPost21(0, 5.0, -334.5, 0, 6.0, 0.7, 'DISTRITO DE ALMACENES', 0xb0a488);
    poster21(-11.3, 1.7, -366, 1.5708, 0.9, 1.25, 'a');
    poster21(11.3, 1.7, -418, -1.5708, 0.9, 1.25, 'b');
    /* cajas de munición y defensas */
    sandbag21(-9, -400, -9, -380, 0.9);
    sandbag21(9, -452, 9, -430, 0.9);
    ring21(-6, -470, 2.6, 0.9, 1.0);
    crater21(0, -390, 2.4); crater21(-6, -448, 2.0); crater21(8, -416, 1.6);
    lamp21(-9.5, -370); lamp21(9.5, -440);
    palm21(-12, -340, 6.6); fern21(12, -336, 1.3);
    K21.routes.IV = {
      main: [[0, -334], [0, -380], [-2, -420], [0, -470], [0, -500]],
      /* los flancos siguen los bordes de la calle (las naves son macizas: antes cruzaban su interior) */
      west: [[0, -334], [-7, -352], [-7, -398], [-7, -456], [0, -500]],
      east: [[0, -334], [7, -352], [7, -398], [7, -456], [0, -500]]
    };
  }

  /* ---------------------------------------------------------------- SECTOR V */
  function secEstacion21() {
    SEC21 = 's5';
    /* explanada */
    rd21(-70, -520, 100, -520, 40, 0x6a6660);
    /* vías en horizontal */
    var railH = function (z, x0, x1) {
      bx21(Math.abs(x1 - x0), 0.24, 3.4, 0x5a5650, (x0 + x1) / 2, vfl21(0, z) + 0.02, z, 0, 0, 0, 'r');
      for (var s = -1; s <= 1; s += 2) bx21(Math.abs(x1 - x0), 0.16, 0.1, 0x8a8680, (x0 + x1) / 2, 0.28, z + s * 0.72);
      for (var x = x0; x < x1; x += 1.1) bx21(0.24, 0.1, 2.5, 0x3a2a1c, x, 0.17, z, 0, 0, 0, 'r');
    };
    railH(-536, -74, 104);
    railH(-554, -74, 104);
    railH(-572, -74, 104);
    /* andén */
    bx21(140, 1.05, 12, 0x8a867c, 8, vfl21(0, -592) + 0.52, -592, 0, 0, 0, 'r');
    ob21(8, -592, 70, 6, 1.05);
    /* marquesina del andén */
    for (var p = 0; p < 9; p++) {
      var px = -60 + p * 17;
      cy21(0.12, 0.14, 4.2, 0x4a4a44, px, vfl21(px, -592) + 3.1, -592, 0, 0, 0, 6);
    }
    bx21(142, 0.16, 11, 0x3a3a36, 8, vfl21(0, -592) + 5.1, -592, 0, 0, 0, 'c');
    for (var p2 = 0; p2 < 9; p2++) {
      var px2 = -60 + p2 * 17;
      bx21(1.2, 0.24, 0.24, 0x4a4a44, px2, vfl21(px2, -592) + 5.0, -586, 0.4, 0, 0, 'c');
    }
    /* estación ferroportuaria */
    var K = kit21(6, -634, 0);
    mt21('st', function () {
      K.b(64, 9.0, 18, 0x9a7a5a, 0, 4.5, 0, 0, 0, 0, 'c');
      K.b(64.4, 0.5, 18.4, 0x7a5a3a, 0, 0.25, 0, 0, 0, 0, 'c');
      /* pilastras y arquería de la fachada */
      for (var pa2 = 0; pa2 < 9; pa2++) {
        K.b(0.9, 8.4, 0.5, 0xa89478, -30 + pa2 * 7.6, 4.2, 9.1, 0, 0, 0, 'c');
      }
      K.b(64.6, 0.5, 1.2, 0xb8a888, 0, 8.9, 9.2, 0, 0, 0, 'c');
    });
    K.ob(0, 0, 32, 9, 9);
    roofGable21(K, { w: 64, d: 18, wall: 0x9a7a5a, mat: 'st', chimney: false }, 9.0, 64, 18, 0x6a3a2a, 0xd8ccb0);
    for (var w = 0; w < 14; w++) {
      var wx = -28 + w * 4.2;
      mt21('gl', function () {
        K.b(1.5, 2.2, 0.1, w % 3 === 0 ? 0xd8a45a : 0x8a98a4, wx, 5.6, 9.02, 0, 0, 0, 'c');
        K.b(1.4, 2.4, 0.1, 0x8a98a4, wx, 2.0, 9.02, 0, 0, 0, 'c');
      });
      mt21('ml', function () {
        K.b(1.7, 0.2, 0.3, 0xd8ccb0, wx, 6.8, 9.1, 0, 0, 0, 'c');
        K.b(1.6, 0.16, 0.28, 0xc8bca8, wx, 3.3, 9.12, 0, 0, 0, 'c');
      });
    }
    mt21('wd', function () {
      K.b(6.4, 3.6, 0.4, 0x4a3424, 0, 1.9, 9.1, 0, 0, 0, 'c');
      K.b(6.0, 0.16, 0.10, 0x3a2416, 0, 2.6, 9.32);
      K.b(6.0, 0.16, 0.10, 0x3a2416, 0, 1.2, 9.32);
    });
    mt21('ml', function () {
      K.b(6.8, 0.4, 1.6, 0x8a5a3a, 0, 3.9, 9.3, 0, 0, 0, 'c');
      K.b(8.0, 0.16, 2.2, 0xc8bca8, 0, 0.08, 9.6, 0, 0, 0, 'c');
    });
    sign21(6, 7.6, -624.6, 0, 9.0, 0.9, 'ESTACIÓN FERROPORTUARIA', 0xc0b28c);
    /* reloj de andén */
    mt21('ru', function () {
      cy21(0.12, 0.14, 5.0, 0x3a3a34, 6, vfl21(6, -620) + 2.5, -620, 0, 0, 0, 6);
      cy21(0.62, 0.62, 0.16, 0xe8e0c8, 6, vfl21(6, -620) + 4.9, -620, 1.5708, 0, 0, 12, 'c');
      cy21(0.66, 0.66, 0.08, 0x2a2a26, 6, vfl21(6, -620) + 4.9, -620.06, 1.5708, 0, 0, 12);
    });
    /* mobiliario del andén: bancos, equipajes, panel de horarios y faroles */
    for (var bq = 0; bq < 4; bq++) bench21(-40 + bq * 24, -588, 0);
    for (var lg2 = 0; lg2 < 3; lg2++) {
      mt21('wd', function () {
        bx21(0.7, 0.42, 0.5, 0x5a3a24, -52 + lg2 * 30, vfl21(-52, -589) + 0.75, -589, 0, 0.3, 0, 'c');
        bx21(0.6, 0.36, 0.44, 0x6a4a2e, -51.4 + lg2 * 30, vfl21(-51, -589) + 1.12, -589.4, 0.12, 0.6, 0, 'c');
      });
    }
    signPost21(-20, 3.4, -585.6, 0, 3.2, 0.7, 'SALIDAS · ANDÉN 2', 0xa89a76);
    mt21('ml', function () {
      /* tope de vía y aguja */
      bx21(1.6, 1.1, 1.0, 0x6a665c, -76, vfl21(-76, -536) + 0.55, -536, 0, 0, 0, 'c');
      bx21(1.8, 0.2, 1.2, 0x4a4a44, -76, 1.15, -536, 0, 0, 0, 'c');
    });
    /* depósito de agua y carbonera */
    mt21('wm', function () {
      cy21(2.2, 2.2, 5.4, 0x6a6a62, -62, vfl21(-62, -620) + 4.4, -620, 0, 0, 0, 14, 'c');
      cy21(2.4, 2.4, 0.3, 0x4a4a44, -62, vfl21(-62, -620) + 7.2, -620, 0, 0, 0, 14);
      for (var wl = 0; wl < 4; wl++) {
        cy21(0.12, 0.14, 2.6, 0x4a4a44, -62 + Math.cos(wl * 1.57) * 1.6, vfl21(-62, -620) + 1.3, -620 + Math.sin(wl * 1.57) * 1.6, 0, 0, 0, 6);
      }
      cy21(0.16, 0.16, 2.4, 0x4a4a44, -60, vfl21(-60, -622) + 5.0, -622, 0, 0, 1.2, 6);
    });
    mt21('gr', function () {
      mound21(-48, -624, 6, 1.1);
      for (var co = 0; co < 14; co++) {
        bx21(0.8, 0.5, 0.7, 0x1a1a1a, -52 + (co % 5) * 1.1, vfl21(-52, -626) + 0.25 + ((co / 5) | 0) * 0.4, -626 + ((co / 5) | 0) * 0.7, 0.2, co, 0.1, 'r');
      }
    });
    /* material rodante */
    wagon21(-46, -536, 0, 'box'); wagon21(-20, -536, 0, 'box');
    wagon21(10, -536, 0, 'flat'); wagon21(38, -536, 0, 'box');
    loco21(74, -536, 0);
    wagon21(-30, -554, 0, 'tank'); wagon21(46, -554, 0, 'box');
    /* grúa de carga y depósitos */
    crane21(-64, -566, 16);
    crane21(96, -600, 20);
    crate21(-56, -584, 6); crate21(-50, -588, 3, 0x4a5a3a);
    drum21(70, -576, 6); drum21(-20, -600, 5);
    sandbag21(-10, -512, 10, -512, 1.0);
    sandbag21(60, -512, 78, -512, 1.0);
    ring21(30, -604, 3.0, 1.2, 0.6);
    crater21(0, -540, 2.8); crater21(-34, -566, 2.2); crater21(28, -588, 2.0);
    lamp21(-30, -590); lamp21(30, -590); lamp21(80, -590);
    palm21(-70, -528, 7.8); cypress21(-72, -620, 8.2); fern21(20, -620, 1.4);
    K21.routes.V = {
      main: [[0, -500], [0, -520], [-2, -560], [4, -590], [6, -612], [4, -650]],
      west: [[0, -500], [-30, -516], [-52, -540], [-60, -580], [-30, -610], [4, -650]],
      east: [[0, -500], [30, -512], [58, -540], [64, -580], [30, -614], [4, -650]]
    };
  }

  /* --------------------------------------------------------------- SECTOR VI */
  function secFortaleza21() {
    SEC21 = 's6';
    /* explanada de la fortaleza */
    rd21(-40, -690, 80, -690, 34, 0x6a6660);
    rd21(6, -660, 6, -820, 22, 0x66625a);
    /* almacén portuario oeste: puesto de mando ENTRABLE */
    hollow21({
      x: -46, z: -724, w: 26, d: 20, h: 7.2, fl: 2, door: 'e', dOff: 0, int: true,
      mat: 'bk', floor: 'cc', floor2: 'fl', furn: 'fortaleza', arch: true,
      poster: 'b', quoin: true, cv: true
    });
    sign21(-33, 5.6, -724, Math.PI / 2, 5.0, 0.8, 'PUESTO DE MANDO', 0xb0a488);
    /* asta de bandera y antena de radio sobre la azotea */
    mt21('ru', function () {
      cy21(0.07, 0.09, 6.0, 0x4a4a44, -54, 10.2, -730, 0, 0, 0, 6);
      cy21(0.03, 0.03, 4.2, 0x2a2a28, -40, 9.4, -732, 0, 0, 0.06, 5);
      bx21(1.4, 0.05, 0.05, 0x2a2a28, -40.7, 11.3, -732, 0, 0, 0.4);
      bx21(1.1, 0.05, 0.05, 0x2a2a28, -39.4, 11.0, -732, 0, 0, -0.5);
    });
    mt21('cl', function () { bx21(0.05, 1.3, 2.0, 0x8a2e22, -54, 12.4, -731.0, 0, 0, 0, 'c'); });
    /* búnker de mando con sacos */
    ring21(-30, -700, 3.4, 1.2, 2.4);
    sandbag21(-38, -706, -22, -706, 1.3);
    sandbag21(30, -706, 52, -706, 1.3);
    sandbag21(-2, -760, 16, -760, 1.2);
    ring21(10, -784, 3.6, 1.3, 3.14);
    /* depósitos de combustible */
    fueltank21(58, -700, 4.6, 6.4);
    fuelLive21(58, -740, 4.6, 6.4);
    fueltank21(58, -780, 4.6, 6.4);
    /* grúas del muelle */
    crane21(96, -682, 24);   /* corrida 6 m: la base pisaba el borde de un edificio */
    crane21(102, -756, 26);
    crane21(98, -812, 20);
    /* faro */
    cy21(2.4, 3.4, 17, 0xe0dccc, 128, vfl21(128, -856) + 8.5, -856, 0, 0, 0, 14, 'c');
    cy21(3.0, 3.0, 0.6, 0x3a3a34, 128, vfl21(128, -856) + 17.3, -856, 0, 0, 0, 12, 'c');
    bx21(2.4, 2.0, 2.4, 0xfff0c0, 128, vfl21(128, -856) + 18.6, -856, 0, 0, 0, 'c');
    ge21(gCone(2.6, 1.6, 10), 0x8a4a32, 128, vfl21(128, -856) + 20.2, -856, 0, 0, 0, 1, 1, 1, 'c');
    V.lighthouse = { x: 128, z: -856, y: vfl21(128, -856) + 18.6 };
    /* barricada final de troncos y raíles */
    mt21('wd', function () {
      for (var b = 0; b < 6; b++) {
        bx21(0.4, 0.4, 6.0, 0x4a3a2a, -6 + b * 4, vfl21(0, -806) + 1.1, -806, 0, 0, 0.5, 'c');
        bx21(0.4, 0.4, 6.0, 0x4a3a2a, -6 + b * 4, vfl21(0, -806) + 1.6, -806, 0, 0, -0.4, 'c');
      }
    });
    ob21(8, -806, 12, 0.8, 1.8);
    /* alambrada, sacos de munición y puesto de socorro */
    barbed21(-30, -760, -30, -800, 1.6);
    barbed21(30, -770, 30, -815, 1.6);
    barbed21(-10, -786, 26, -786, 1.5);
    sacks21(22, -744, 6); sacks21(-18, -676, 4);
    for (var am2 = 0; am2 < 4; am2++) {
      mt21('wd', function () {
        bx21(0.9, 0.42, 0.5, 0x4a5a3a, -12 + am2 * 0.34, vfl21(-12, -700) + 0.21 + (am2 % 2) * 0.45, -700, 0, 0.4, 0, 'c');
      });
    }
    /* tienda de campaña junto al acuartelamiento */
    mt21('cl', function () {
      var tx2 = 24, tz2 = -716;
      for (var tp = 0; tp < 2; tp++) {
        bx21(5.0, 0.06, 4.2, 0x6a6a52, tx2, vfl21(tx2, tz2) + 2.3 - tp * 0.9, tz2 + (tp ? 1.5 : -1.5), tp ? 0.6 : -0.6, 0, 0, 'c');
      }
      cy21(0.06, 0.06, 3.2, 0x5a4228, tx2 - 2.4, vfl21(tx2, tz2) + 1.6, tz2, 0, 0, 0, 5);
      cy21(0.06, 0.06, 3.2, 0x5a4228, tx2 + 2.4, vfl21(tx2, tz2) + 1.6, tz2, 0, 0, 0, 5);
    });
    ob21(24, -716, 2.6, 2.2, 2.2);
    signPost21(6, 4.4, -700, 0, 4.0, 0.7, 'COMANDANCIA DEL MUELLE', 0xb0a488);
    poster21(-32.6, 1.7, -716, -1.5708, 0.95, 1.3, 'b');
    /* vehículos abandonados */
    mt21('ru', function () {
      bx21(2.2, 1.4, 5.0, 0x4a4a3a, -14, vfl21(-14, -760) + 0.9, -760, 0, 0.4, 0.12, 'c');
      cy21(0.52, 0.52, 0.22, 0x1c1c1c, -15, 0.6, -758, 1.5708, 0, 0, 10);
      cy21(0.52, 0.52, 0.22, 0x1c1c1c, -13, 0.6, -762, 1.5708, 0, 0, 10);
      bx21(1.9, 1.0, 2.2, 0x3a3a34, -14.6, 1.9, -759, 0, 0.4, 0.10, 'c');
    });
    crater21(24, -730, 3.2); crater21(-6, -700, 2.6); crater21(40, -770, 2.4);
    lamp21(-20, -690); lamp21(34, -690); lamp21(6, -770);
    palm21(-60, -690, 7.2); palm21(70, -670, 8.4); fern21(-14, -676, 1.4);
    searchlight21(46, -668, 0.4);
    searchlight21(-56, -790, -0.8);
    K21.routes.VI = {
      main: [[4, -660], [4, -690], [6, -720], [6, -760], [8, -800], [6, -830]],
      west: [[4, -660], [-20, -686], [-30, -716], [-22, -760], [-6, -800], [6, -830]],
      east: [[4, -660], [34, -684], [46, -716], [34, -760], [16, -798], [6, -830]]
    };
  }

  /* -------------------------------------------------------------- SECTOR VII */
  function secEvac21() {
    SEC21 = 's7';
    var path = [[6, -828], [22, -852], [46, -876], [72, -898], [96, -922], [110, -948], [112, -980]];
    for (var i = 0; i < path.length - 1; i++) {
      rd21(path[i][0], path[i][1], path[i + 1][0], path[i + 1][1], 13, 0x6a6660, 'gr');
    }
    /* quitamiedos y postes telegráficos */
    for (var t = 0; t < 12; t++) {
      var u = t / 11;
      var x = 6 + u * 106, z = -828 - u * 128;
      cy21(0.1, 0.12, 6.2, 0x4a3a28, x - 8, vfl21(x, z) + 3.1, z, 0, 0, 0, 6);
      bx21(1.4, 0.1, 0.1, 0x4a3a28, x - 8, vfl21(x, z) + 6.1, z);
      if (t < 11) {
        var u2 = (t + 1) / 11, x2 = 6 + u2 * 106, z2 = -828 - u2 * 128;
        bm21(0x1a1a18, x - 8, vfl21(x, z) + 6.0, z, x2 - 8, vfl21(x2, z2) + 6.0, z2, 0.02);
      }
    }
    /* edificios de la carretera */
    hs21({
      x: -20, z: -860, w: 22, d: 18, fl: 2, flat: true, door: 'e', faces: 'nes', wall: 0xb0a084,
      mat: 'pl', quoin: true, boxes: true, poster: 'a',
      shop: { face: 'e', wide: 4.4, sign: 'POSADA DE LA CARRETERA', off: 4.0 }
    });
    hs21({
      x: 44, z: -930, w: 20, d: 16, fl: 2, door: 'n', faces: 'nw', wall: 0xbfae90,
      mat: 'bk', arch: true, plate: 'ALMACÉN DE EVACUACIÓN'
    });
    hs21({
      x: 84, z: -866, w: 18, d: 16, fl: 2, door: 's', faces: 'sw', wall: 0xc4b294,
      mat: 'pl', boxes: true, shop: { face: 's', wide: 4.0, sign: 'PAN DE VARESK', off: 2.0 }
    });
    /* controles de carretera */
    sandbag21(28, -856, 46, -862, 1.0);
    sandbag21(78, -908, 94, -916, 1.0);
    drum21(58, -884, 4);
    mt21('ru', function () {
      bx21(2.4, 1.6, 5.4, 0x3a3a34, 66, vfl21(66, -892) + 1.0, -892, 0.1, 0.7, 0.22, 'c');  /* camión volcado ardiendo */
      bx21(2.2, 1.3, 2.0, 0x2e2e2a, 67.2, vfl21(66, -892) + 1.7, -892.6, 0.1, 0.7, 0.22, 'c');
      cy21(0.52, 0.52, 0.3, 0x1c1c1c, 64.8, 0.65, -889.8, 1.5708, 0.7, 0, 10);
      cy21(0.52, 0.52, 0.3, 0x1c1c1c, 65.6, 0.5, -895.2, 1.5708, 0.7, 0, 10);
    });
    crater21(34, -864, 2.4); crater21(88, -912, 2.8);
    palm21(4, -846, 7.0); palm21(104, -936, 8.0); fern21(30, -872, 1.5);
    lamp21(40, -874); lamp21(94, -922);
    /* carretera de la evacuación: convoy roto, barricadas y carteles */
    mt21('wd', function () {
      for (var cv2 = 0; cv2 < 3; cv2++) {
        var cvx = 24 + cv2 * 22, cvz = -850 - cv2 * 26;
        bx21(2.2, 1.2, 4.0, 0x5a4a36, cvx, vfl21(cvx, cvz) + 0.7, cvz, 0.12, 0.6 + cv2, 0.06, 'c');
        cy21(0.42, 0.42, 0.16, 0x2a2a26, cvx + 0.9, 0.42, cvz + 1.2, 1.5708, 0, 0, 10);
        cy21(0.42, 0.42, 0.16, 0x2a2a26, cvx - 0.9, 0.42, cvz - 1.2, 1.5708, 0, 0, 10);
      }
    });
    for (var br2 = 0; br2 < 2; br2++) {
      var bx3 = 38 + br2 * 46, bz3 = -880 - br2 * 30;
      sandbag21(bx3 - 6, bz3, bx3 + 6, bz3 - 2, 1.0);
      mt21('wd', function () {
        bx21(11, 0.3, 0.3, 0x4a3a2a, bx3, vfl21(bx3, bz3) + 0.9, bz3 + 1.4, 0, 0.2, 0.3);
        bx21(11, 0.3, 0.3, 0x4a3a2a, bx3, vfl21(bx3, bz3) + 1.3, bz3 + 1.4, 0, 0.2, -0.2);
      });
    }
    signPost21(20, 4.6, -860, -0.6, 4.4, 0.8, 'EVACUACIÓN · MUELLE 8', 0xb0a488);
    poster21(46, 1.7, -872, -0.6, 0.95, 1.3, 'b');
    handcart21(52, -906, 0.9); handcart21(78, -934, 2.1);
    sacks21(18, -846, 5);
    barbed21(12, -868, 30, -876, 1.4);
    /* camión de evacuación en el último muelle */
    if (typeof mkTruck13 === 'function') {
      V.truck = mkTruck13({ col: 0x4a5140, canvas: 0x8a8a72 });
      V.truck.position.set(X21 + 112, vfl21(112, -962), -962);
      V.truck.rotation.y = 0.06;
      V.g.add(V.truck);
      ob21(112, -962, 1.4, 3.6, 2.8);
    }
    /* tablestacado del muelle y mar */
    bx21(0.5, 2.6, 120, 0x5a4a3a, 118, 0.2, -920, 0, 0, 0, 'c');
    K21.routes.VII = {
      main: [[6, -828], [22, -852], [46, -876], [72, -898], [96, -922], [110, -948], [112, -962]]
    };
  }

  /* ==========================================================================
     7.b MAPA FIEL AL PLANO · red de calles, no un pasillo
     Norte = z negativo. 1100 x 600 m aprox. Costa sur y este con mar; colinas de
     Veyrn al norte. Pescadores (O), Plaza de la Aduana (centro), Curtidores (canal),
     Almacenes (puerto, S), Estación (E del canal), Fortaleza (NE/E), Carretera (SE).
     Los sectores heredados se colocan con marcos rígidos (traslación + giro de 90°).
     ========================================================================== */
  var COAST21 = [[-545, -40], [-420, -46], [-300, -62], [-260, -86], [170, -86], [230, -110], [330, -128], [420, -140], [500, -190], [545, -250]];
  var PIERS21 = [];
  var FR21 = {
    s3: { cx: 0, cz: -260, wx: 62, wz: -260, rot: 0 },
    s4: { cx: 0, cz: -417, wx: 20, wz: -127, rot: 1 },
    s5: { cx: 0, cz: -570, wx: 235, wz: -335, rot: 1 },
    s6: { cx: 26, cz: -775, wx: 440, wz: -380, rot: 0 },
    s7: { cx: 59, cz: -904, wx: 428, wz: -228, rot: 2 }
  };
  function tf21(name, lx, lz) {
    var f = FR21[name], phi = f.rot * Math.PI / 2, c = Math.round(Math.cos(phi)), s = Math.round(Math.sin(phi));
    var dx = lx - f.cx, dz = lz - f.cz;
    return [f.wx + dx * c + dz * s, f.wz - dx * s + dz * c];
  }
  function coastZ21(x) {
    var C = COAST21;
    if (x <= C[0][0]) return C[0][1];
    for (var i = 1; i < C.length; i++) {
      if (x <= C[i][0]) { var t = (x - C[i - 1][0]) / (C[i][0] - C[i - 1][0]); return C[i - 1][1] + (C[i][1] - C[i - 1][1]) * t; }
    }
    return C[C.length - 1][1];
  }
  function landOK21(x, z) {
    if (x < -545 || x > 545 || z < -532) return false;
    if (z <= coastZ21(x) - 0.7) return true;
    for (var i = 0; i < PIERS21.length; i++) { var p = PIERS21[i]; if (x > p[0] && x < p[1] && z > p[2] && z < p[3]) return true; }
    return false;
  }
  function landClamp21(pp) {
    if (landOK21(pp.x - X21, pp.z)) return;
    var x = pp.x - X21, cz = coastZ21(x) - 0.8;
    var onPier = false;
    for (var i = 0; i < PIERS21.length; i++) { var p = PIERS21[i]; if (x > p[0] - 1 && x < p[1] + 1) onPier = true; }
    if (!onPier || pp.z < -532) pp.z = Math.min(pp.z, cz);
    else { for (var j = 0; j < PIERS21.length; j++) { var q = PIERS21[j]; if (x > q[0] - 1 && x < q[1] + 1) { pp.x = X21 + Math.max(q[0] + 0.3, Math.min(q[1] - 0.3, x)); pp.z = Math.min(pp.z, q[3] - 0.4); } } }
    pp.z = Math.max(-532, pp.z);
    pp.x = X21 + Math.max(-545, Math.min(545, pp.x - X21));
  }

  /* marco rígido: ejecuta un constructor heredado y reubica todo lo que añadió */
  function frame21(name, fn) {
    var f = FR21[name], k;
    var c0 = {};
    for (k in Q21) c0[k] = Q21[k].L.length;
    INFRAME21 = true; FRN21 = name;
    var bl0 = BLD21.length, ob0 = obstB.length, cv0 = covers.length, mo0 = MOUND21.length, vg0 = V.g.children.length, sc0 = scene.children.length;
    var rt0 = {};
    for (k in K21.routes) rt0[k] = K21.routes[k];
    try { fn(); } finally { INFRAME21 = false; }
    var phi = f.rot * Math.PI / 2, c = Math.round(Math.cos(phi)), s = Math.round(Math.sin(phi));
    var T2 = function (x, z) { var dx = x - f.cx, dz = z - f.cz; return [f.wx + dx * c + dz * s, f.wz - dx * s + dz * c]; };
    for (k in Q21) {
      var L = Q21[k].L;
      for (var i = c0[k] || 0; i < L.length; i++) {
        var it = L[i], p = T2(it.x - X21, it.z);
        it.x = X21 + p[0]; it.z = p[1]; it.ry += phi;
      }
    }
    var odd = (f.rot % 2) === 1, pendDoors = [];
    for (var o = ob0; o < obstB.length; o++) {
      var b = obstB[o], pb = T2(b.x - X21, b.z);
      b.x = X21 + pb[0]; b.z = pb[1];
      if (odd) { var t = b.hw; b.hw = b.hd; b.hd = t; }
    }
    for (var v = cv0; v < covers.length; v++) { var cp = T2(covers[v].x - X21, covers[v].z); covers[v].x = X21 + cp[0]; covers[v].z = cp[1]; }
    for (var bl = bl0; bl < BLD21.length; bl++) {
      var be = BLD21[bl], bp = T2(be.x, be.z); be.x = bp[0]; be.z = bp[1]; be.rot = f.rot;
      /* el punto de la puerta y su normal viajan con el edificio (si no, la escuadra buscaba la puerta en el sitio viejo) */
      if (be.dp) { var dq = T2(be.dp[0], be.dp[1]), d0 = T2(0, 0), d1 = T2(be.dn[0], be.dn[1]); be.dp = [dq[0], dq[1]]; be.dn = [Math.round(d1[0] - d0[0]), Math.round(d1[1] - d0[1])]; }
      if (odd) { var tw = be.w; be.w = be.d; be.d = tw; }
      if (be.kind === 'hollow') pendDoors.push(be);
      (be.loot || []).forEach(function (lp) { var q2 = T2(lp[0], lp[2]); lp[0] = +q2[0].toFixed(1); lp[2] = +q2[1].toFixed(1); });
    }
    for (var m = mo0; m < MOUND21.length; m++) { var mp = T2(MOUND21[m][0], MOUND21[m][1]); MOUND21[m][0] = mp[0]; MOUND21[m][1] = mp[1]; MOUND21[m].fin = true; }
    var qy = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), phi);
    var movObj = function (ob) {
      var pq = T2(ob.position.x - X21, ob.position.z);
      ob.position.x = X21 + pq[0]; ob.position.z = pq[1];
      ob.quaternion.premultiply(qy);
      /* carteles y piezas estáticas (matrixAutoUpdate = false): sin esto se dibujaban en su sitio viejo, flotando en la calle */
      if (!ob.matrixAutoUpdate) ob.updateMatrix();
    };
    for (var g = vg0; g < V.g.children.length; g++) movObj(V.g.children[g]);
    for (var h = sc0; h < scene.children.length; h++) { var so = scene.children[h]; if (so.parent === scene && so !== V.g) movObj(so); }
    for (k in K21.routes) {
      if (K21.routes[k] === rt0[k]) continue;
      var R = K21.routes[k];
      for (var rk in R) { var line = R[rk]; for (var li = 0; li < line.length; li++) line[li] = T2(line[li][0], line[li][1]); }
    }
    /* puertas reales de los edificios entrables del sector, ya en su sitio definitivo (si se creaban antes, el marco las movía dos veces) */
    for (var pdi = 0; pdi < pendDoors.length; pdi++) hollowDoor21(pendDoors[pdi]);
  }

  /* ---------- terreno, mar, costa, canal ---------- */
  var CANAL21 = { x0: 121, x1: 135, z0: -536, z1: -88, bridges: [[-385, 10], [-250, 4], [-150, 10]] };
  function ground21() {
    SEC21 = 'g0';
    var sh = new T.Shape(), i;
    var pts = [[-545, -540], [545, -540], [545, -250]];
    for (i = COAST21.length - 1; i >= 0; i--) pts.push(COAST21[i]);
    for (i = 0; i < pts.length; i++) { if (i) sh.lineTo(pts[i][0], -pts[i][1]); else sh.moveTo(pts[i][0], -pts[i][1]); }
    var hole = new T.Path();
    hole.moveTo(CANAL21.x0, -CANAL21.z0); hole.lineTo(CANAL21.x0, -CANAL21.z1); hole.lineTo(CANAL21.x1, -CANAL21.z1); hole.lineTo(CANAL21.x1, -CANAL21.z0);
    sh.holes.push(hole);
    var geo = new T.ShapeGeometry(sh);
    geo.rotateX(-1.5708);
    var uv = geo.attributes.uv, pos = geo.attributes.position;
    for (i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 5.6, pos.getZ(i) / 5.6);
    var tx = new T.CanvasTexture(tex21('tr'));
    try { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.anisotropy = renderer.capabilities.getMaxAnisotropy(); } catch (e) { }
    var m = new T.Mesh(geo, new T.MeshPhongMaterial({ color: 0x8c887c, map: tx, bumpMap: tx, bumpScale: 0.18, specular: 0x0c0c0c, shininess: 2 }));
    m.position.set(X21, 0, 0);
    V.g.add(m);
    V.ground = m;
    /* mar */
    var wtx = new T.CanvasTexture(tex21('wa'));
    try { wtx.wrapS = wtx.wrapT = T.RepeatWrapping; wtx.repeat.set(160, 160); wtx.anisotropy = renderer.capabilities.getMaxAnisotropy(); } catch (e2) { }
    var sea = new T.Mesh(new T.PlaneGeometry(3200, 3000), new T.MeshPhongMaterial({ color: 0x16202c, map: wtx, specular: 0x4a5a72, shininess: 42, bumpMap: wtx, bumpScale: 0.35 }));
    sea.rotation.x = -1.5708;
    sea.position.set(X21, SEA_Y, 200);
    V.g.add(sea); V.sea = sea;
    var refl = new T.Mesh(new T.PlaneGeometry(90, 600), new T.MeshBasicMaterial({ color: 0x9fb4d8, transparent: true, opacity: 0.10, blending: T.AdditiveBlending, depthWrite: false }));
    refl.rotation.x = -1.5708;
    refl.position.set(X21 + 140, SEA_Y + 0.05, 140);
    V.g.add(refl); V.seaRefl = refl;
    /* canal: agua oscura, orillas de sillar y puentes */
    var cw = new T.Mesh(new T.PlaneGeometry(CANAL21.x1 - CANAL21.x0, CANAL21.z0 - CANAL21.z1 + 4), new T.MeshPhongMaterial({ color: 0x0c141a, map: wtx.clone(), specular: 0x3a4a5a, shininess: 30, transparent: true, opacity: 0.94 }));
    cw.material.map.needsUpdate = true; cw.material.map.repeat.set(3, 70);
    cw.rotation.x = -1.5708;
    cw.position.set(X21 + (CANAL21.x0 + CANAL21.x1) / 2, -1.05, (CANAL21.z0 + CANAL21.z1) / 2);
    V.g.add(cw); V.canal = cw;
  }
  function G21detail() { return { x: 4, z: 4 }; }

  function canal21() {
    SEC21 = 'cn';
    var L = CANAL21.z0 - CANAL21.z1, cz = (CANAL21.z0 + CANAL21.z1) / 2;
    mt21('st', function () {
      bx21(0.7, 1.8, L, 0x6a665c, CANAL21.x0 - 0.35, -0.7, cz, 0, 0, 0, 'c');
      bx21(0.7, 1.8, L, 0x6a665c, CANAL21.x1 + 0.35, -0.7, cz, 0, 0, 0, 'c');
      bx21(0.9, 0.18, L, 0x8a867a, CANAL21.x0 - 0.35, 0.09, cz);
      bx21(0.9, 0.18, L, 0x8a867a, CANAL21.x1 + 0.35, 0.09, cz);
      bx21(CANAL21.x1 - CANAL21.x0, 1.8, 0.6, 0x5a564e, (CANAL21.x0 + CANAL21.x1) / 2, -0.7, CANAL21.z1 - 0.3, 0, 0, 0, 'c');
    });
    /* colisión de las orillas con huecos en los puentes */
    var cuts = CANAL21.bridges.slice().sort(function (a, b) { return a[0] - b[0]; });
    var z = CANAL21.z0;
    var segs = [];
    for (var i = 0; i < cuts.length; i++) { segs.push([z, cuts[i][0] - cuts[i][1] / 2]); z = cuts[i][0] + cuts[i][1] / 2; }
    segs.push([z, CANAL21.z1]);
    for (var s = 0; s < segs.length; s++) {
      var a = segs[s][0], b = segs[s][1];
      if (b <= a) continue;
      ob21(CANAL21.x0 - 0.2, (a + b) / 2, 0.6, (b - a) / 2, 1.6, -2);
      ob21(CANAL21.x1 + 0.2, (a + b) / 2, 0.6, (b - a) / 2, 1.6, -2);
    }
    ob21((CANAL21.x0 + CANAL21.x1) / 2, CANAL21.z1 - 0.2, 7.5, 0.6, 1.6, -2);
    ob21((CANAL21.x0 + CANAL21.x1) / 2, -86.6, 12, 1.4, 1.6);
    ob21((CANAL21.x0 + CANAL21.x1) / 2, -534.5, 12, 1.6, 2.0);
    /* puentes */
    for (var bi = 0; bi < cuts.length; bi++) {
      var bz = cuts[bi][0], bw = cuts[bi][1], stone = bi !== 1;
      mt21(stone ? 'st' : 'wd', function () {
        bx21(CANAL21.x1 - CANAL21.x0 + 4.4, 0.5, bw, stone ? 0x8a867a : 0x6a5238, (CANAL21.x0 + CANAL21.x1) / 2, -0.24, bz, 0, 0, 0, 'c');
        for (var sd = -1; sd <= 1; sd += 2) {
          bx21(CANAL21.x1 - CANAL21.x0 + 4.4, stone ? 1.1 : 0.9, 0.4, stone ? 0x9a968a : 0x5a4228, (CANAL21.x0 + CANAL21.x1) / 2, 0.6, bz + sd * (bw / 2 - 0.2), 0, 0, 0, 'c');
        }
      });
      mt21('st', function () {
        for (var sd2 = -1; sd2 <= 1; sd2 += 2) for (var pxn = -1; pxn <= 1; pxn += 2) {
          bx21(0.7, 1.9, 0.7, 0x7a766a, (CANAL21.x0 + CANAL21.x1) / 2 + pxn * 5.2, -0.6, bz + sd2 * (bw / 2 - 0.4), 0, 0, 0, 'c');
        }
        if (stone) bx21(CANAL21.x1 - CANAL21.x0, 1.4, bw - 1.2, 0x6a665c, (CANAL21.x0 + CANAL21.x1) / 2, -1.2, bz, 0, 0, 0, 'c');
      });
      for (var sd3 = -1; sd3 <= 1; sd3 += 2) ob21((CANAL21.x0 + CANAL21.x1) / 2, bz + sd3 * (bw / 2 - 0.2), 9.2, 0.25, 1.1);
      lamp21(CANAL21.x0 - 2, bz + bw / 2 + 0.6); lamp21(CANAL21.x1 + 2, bz - bw / 2 - 0.6);
    }
    /* esclusa al final del canal y escalerillas */
    mt21('ru', function () {
      bx21(CANAL21.x1 - CANAL21.x0, 2.6, 0.5, 0x3a3a34, (CANAL21.x0 + CANAL21.x1) / 2, 0.3, CANAL21.z1 + 0.6, 0, 0, 0, 'c');
      for (var zz = CANAL21.z0 + 20; zz < CANAL21.z1; zz += 38) {
        for (var sd4 = 0; sd4 < 2; sd4++) for (var r = 0; r < 4; r++) bx21(0.5, 0.08, 0.5, 0x2a2a26, sd4 ? CANAL21.x1 + 0.1 : CANAL21.x0 - 0.1, -0.2 - r * 0.38, zz);
      }
    });
    /* barcazas varadas y faroles de gas junto al agua */
    for (var lz = CANAL21.z0 + 30; lz < CANAL21.z1 - 10; lz += 46) {
      if (Math.abs(lz - -385) < 14 || Math.abs(lz - -250) < 10 || Math.abs(lz - -150) < 14) continue;
      lamp21(CANAL21.x0 - 2.2, lz); lamp21(CANAL21.x1 + 2.2, lz + 20);
    }
  }

  /* ---------- costa: malecón, bolardos, muelles de pescadores ---------- */
  function coast21() {
    SEC21 = 'cs';
    var C = COAST21;
    for (var i = 0; i < C.length - 1; i++) {
      var x0 = C[i][0], z0 = C[i][1], x1 = C[i + 1][0], z1 = C[i + 1][1];
      var L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 14)), ry = Math.atan2(x1 - x0, z1 - z0);
      for (var k = 0; k < n; k++) {
        var t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        mt21('st', function () {
          bx21(1.8, 3.2, L / n + 0.4, 0x6a665c, x, -0.9, z + 0.9, 0, ry, 0, 'c');
          bx21(2.0, 0.22, L / n + 0.4, 0x8a867a, x, 0.12, z + 0.5, 0, ry, 0);
        });
        if (k % 2 === 0) mt21('ru', function () { cy21(0.24, 0.3, 0.7, 0x3a3a34, x, 0.45, z - 0.6, 0, 0, 0, 8, 'c'); });
      }
    }
    /* muelles de pescadores del oeste y botes */
    var piers = [[-455, 44], [-395, 40], [-340, 38], [-290, 34]];
    for (var p = 0; p < piers.length; p++) {
      var px = piers[p][0], len = piers[p][1], zc = coastZ21(px);
      mt21('wd', function () {
        bx21(3.6, 0.22, len, 0x6a5238, px, 0.12, zc + len / 2 - 4, 0, 0, 0, 'c');
        for (var q = 0; q < len; q += 6) {
          bx21(0.28, 2.2, 0.28, 0x4a3a28, px - 1.6, -0.9, zc - 4 + q);
          bx21(0.28, 2.2, 0.28, 0x4a3a28, px + 1.6, -0.9, zc - 4 + q);
        }
      });
      PIERS21.push([px - 1.8, px + 1.8, zc - 5, zc + len - 4]);
      boat21(px + 5.2, zc + 14 + p * 3, 0.1 + p * 0.3, [0x3a4a4a, 0x4a3a34, 0x2e3e44, 0x454a3a][p]);
      boat21(px - 5.0, zc + 26, -0.2 + p * 0.2, [0x4a3a34, 0x3a4a4a, 0x454a3a, 0x2e3e44][p]);
    }
    /* embarcaderos del puerto (sur) y del este, con barcos y un mercante hundido */
    for (var b = 0; b < 6; b++) boat21(-150 + b * 48, -76 + (b % 2) * 12, 0.1 * b, [0x3a4a4a, 0x4a3a34, 0x2e3e44, 0x454a3a][b % 4]);
    for (var b2 = 0; b2 < 4; b2++) boat21(420 + b2 * 18, -112 + b2 * 6, 1.2 + b2 * 0.3, [0x4a3a34, 0x3a4a4a, 0x2e3e44, 0x454a3a][b2]);
    var g = new T.Group(), q = PB();
    pBox(q, 12, 5, 46, 0x2e3234, 0, 1.5, 0);
    pBox(q, 10, 3, 14, 0x3a3e40, 0, 5, -12);
    pBox(q, 0.6, 16, 0.6, 0x2a2e30, 0, 8, -4);
    pbMesh(q, g, VCM);
    g.position.set(X21 + 480, SEA_Y, -80);
    g.rotation.set(0.14, 0.5, 0.22);
    V.g.add(g);
    V.wreck = g;
  }

  /* ---------- calles: anillo perimetral, ejes y calles transversales ---------- */
  var ROADS21 = [
    /* anillo sur (frente marítimo) */
    [-470, -100, -380, -104, 10], [-380, -104, -300, -112, 10], [-300, -112, -230, -118, 12], [-230, -118, -63, -127, 12],
    [103, -127, 113, -127, 12], [150, -150, 190, -130, 10], [190, -130, 230, -180, 12], [230, -180, 285, -262, 12],
    /* anillo norte */
    [-470, -380, -300, -385, 10], [-300, -385, -200, -385, 12], [-200, -385, 62, -385, 12], [62, -385, 113, -385, 12], [113, -385, 160, -385, 10],
    [160, -385, 230, -440, 10], [230, -440, 285, -440, 10],
    /* oeste: calles de los pescadores */
    [-470, -104, -470, -380, 10], [-470, -250, -165, -258, 10], [-420, -104, -420, -380, 8], [-350, -110, -350, -382, 8], [-290, -112, -290, -382, 8],
    [-470, -320, -200, -322, 8], [-470, -190, -200, -190, 8],
    [-480, -130, -380, -200, 8], [-380, -200, -260, -290, 8], [-260, -290, -200, -340, 8],
    /* plaza: calles a los cuatro lados */
    [-165, -385, -165, -118, 10], [-5, -385, -5, -127, 10], [-165, -258, -5, -258, 8],
    /* este: ribera, puentes, bocacalles hacia el callejón */
    [113, -385, 113, -127, 8], [62, -334, 62, -385, 7],
    [-5, -300, 57, -300, 6], [-5, -220, 57, -220, 6], [62, -186, 62, -127, 7],
    [113, -250, 145, -250, 6], [113, -150, 150, -150, 10],
    /* estación y fortaleza */
    [145, -385, 145, -150, 8], [285, -265, 285, -435, 12], [285, -330, 368, -330, 10], [285, -440, 368, -440, 10],
    /* hacia la carretera y el último muelle */
    [440, -300, 481, -304, 12]
  ];
  function roads21() {
    SEC21 = 'rd';
    for (var i = 0; i < ROADS21.length; i++) {
      var r = ROADS21[i];
      rd21(r[0], r[1], r[2], r[3], r[4], 0x66625a);
    }
    /* farolas a lo largo de los ejes principales */
    for (var k = 0; k < ROADS21.length; k++) {
      var q = ROADS21[k], L = Math.hypot(q[2] - q[0], q[3] - q[1]);
      if (L < 40 || q[4] < 6) continue;
      var nx = -(q[3] - q[1]) / L, nz = (q[2] - q[0]) / L, off = q[4] / 2 + 1.0, side = 1, ang = Math.atan2(q[3] - q[1], q[2] - q[0]);
      for (var d = 14; d < L - 8; d += 24) {
        var x = q[0] + (q[2] - q[0]) * d / L + nx * off * side, z = q[1] + (q[3] - q[1]) * d / L + nz * off * side;
        /* el brazo mira a la calzada */
        if (landOK21(x, z) && !(x > CANAL21.x0 - 4 && x < CANAL21.x1 + 4) && freeLamp21(x, z)) lamp21(x, z, 5.4, Math.atan2(-nz * side, -nx * side) * -1);
        side = -side;
      }
    }
  }

  /* ---------- casas por cuadrícula (reutiliza hs21 / hollow21) ---------- */
  var SHOPN21 = ['PESCADERÍA', 'POSADA DEL MUELLE', 'TABACOS', 'FERRETERÍA', 'PANADERÍA', 'CARNICERÍA', 'SEGUROS MARÍTIMOS', 'FARMACIA', 'SOMBREROS', 'LIBRERÍA'];
  function segD21(px, pz, s) {
    var dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1;
    var t = Math.max(0, Math.min(1, ((px - s[0]) * dx + (pz - s[1]) * dz) / L2));
    var qx = s[0] + dx * t, qz = s[1] + dz * t;
    return [Math.hypot(px - qx, pz - qz), qx, qz];
  }
  function houseGrid21(R, o) {
    var out = [];
    var n = 0;
    for (var gx = R[0] + o.px / 2; gx < R[2]; gx += o.px) {
      for (var gz = R[1] + o.pz / 2; gz < R[3]; gz += o.pz) {
        var x = gx + (rn21() - 0.5) * 2.2, z = gz + (rn21() - 0.5) * 2.2;
        if (rn21() < (o.gap === undefined ? 0.12 : o.gap)) continue;
        var w = (o.w0 || 10) + rn21() * (o.wr || 5), d = (o.d0 || 9) + rn21() * (o.dr || 4);
        if (!landOK21(x, z) || coastZ21(x) - z < d / 2 + 12 || landOK21(x + w / 2 + 1, z + d / 2 + 1) === false) continue;
        var ok = true, near = null, nd = 1e9;
        var rad = Math.hypot(w, d) / 2 * 0.86;
        for (var si = 0; si < o.streets.length; si++) {
          var sd = segD21(x, z, o.streets[si]);
          if (sd[0] < o.streets[si][4] / 2 + rad + 0.6) { ok = false; break; }
          if (sd[0] < nd) { nd = sd[0]; near = sd; }
        }
        if (!ok || (o.skip && o.skip(x, z, w, d))) continue;
        /* no pisar colisiones ya construidas (otras cuadrículas, farolas, flancos de la plaza, vallas) */
        var clash = false;
        for (var bi = 0; bi < obstB.length; bi++) {
          var oc = obstB[bi];
          if (oc.step || (oc.y0 || 0) >= 1.6 || oc.h < 0.5) continue;
          if (Math.abs(X21 + x - oc.x) < oc.hw + w / 2 + 1.6 && Math.abs(z - oc.z) < oc.hd + d / 2 + 1.6) { clash = true; break; }
        }
        if (clash) continue;
        var face = 's';
        if (near) {
          var vx = near[1] - x, vz = near[2] - z;
          face = Math.abs(vx) / (w / 2) > Math.abs(vz) / (d / 2) ? (vx > 0 ? 'e' : 'w') : (vz > 0 ? 's' : 'n');
        }
        n++;
        var hollowIt = o.hollowEvery && (n % o.hollowEvery === 0) && nd < 14;
        var wall = PL21[(rn21() * PL21.length) | 0];
        var fl = 2 + (rn21() < 0.3 ? 1 : 0);
        var common = {
          x: x, z: z, w: w, d: d, a: 0, door: face, wall: wall, mat: rn21() < (o.brick || 0.25) ? 'bk' : 'pl',
          quoin: rn21() < 0.3, boxes: rn21() < 0.4, arch: rn21() < 0.12
        };
        if (hollowIt) {
          common.h = 6.6 + (fl > 2 ? 3 : 0); common.fl = 2; common.int = true; common.dOff = (rn21() - 0.5) * 2;
          common.furn = o.furn || 'fisher'; common.floor = ['fl', 'ti', 'cc'][n % 3]; common.floor2 = 'fl';
          hollow21(common);
        } else {
          common.fl = fl; common.flat = rn21() < (o.flat === undefined ? 0.25 : o.flat); common.faces = 'nsew';
          if (rn21() < 0.1) common.shop = { face: face, wide: 4.0, sign: SHOPN21[(rn21() * SHOPN21.length) | 0], off: 0 };
          hs21(common);
        }
        out.push([x, z, w, d, face, hollowIt ? 1 : 0]);
      }
    }
    return out;
  }
  var W1_STREETS = [
    [-470, -104, -470, -380, 10], [-420, -104, -420, -380, 8], [-350, -110, -350, -382, 8], [-290, -112, -290, -382, 8],
    [-470, -320, -200, -322, 8], [-470, -250, -165, -258, 10], [-470, -190, -200, -190, 8],
    [-480, -130, -380, -200, 8], [-380, -200, -260, -290, 8], [-260, -290, -200, -340, 8],
    [-470, -104, -230, -118, 10], [-470, -380, -200, -385, 10], [-165, -385, -165, -118, 10]
  ];
  function secFisher21() {
    var hs = [];
    /* cuatro cuarteles: cada uno se fusiona y se oculta por separado */
    var Q = [['s1a', [-505, -400, -330, -250]], ['s1b', [-330, -400, -170, -250]], ['s1c', [-505, -250, -330, -60]], ['s1d', [-330, -250, -170, -60]]];
    for (var i = 0; i < Q.length; i++) {
      SEC21 = Q[i][0];
      hs = hs.concat(houseGrid21(Q[i][1], {
        px: 21, pz: 20, streets: W1_STREETS.concat(ROADS21, routeSegs21(RT_I21), routeSegs21(RT_II21)), hollowEvery: 5, furn: i % 2 ? 'curtiembre' : 'fisher',
        skip: function (x, z) { return Math.hypot(x + 440, z + 98) < 30; }
      }));
    }
    V.B.s1houses = hs.length;
    SEC21 = 's1a';
    /* redes, nasas y tendederos de los pescadores */
    for (var n = 0; n < 14; n++) {
      var nx = -480 + rn21() * 280, nz = -380 + rn21() * 300;
      if (!landOK21(nx, nz) || coastZ21(nx) - nz < 14) continue;
      var onSt = false;
      for (var si = 0; si < W1_STREETS.length; si++) if (segD21(nx, nz, W1_STREETS[si])[0] < 6) onSt = true;
      if (onSt) net21(nx, nz, 2.1, rn21() * 3);
    }
    for (var c = 0; c < 26; c++) {
      var cx = -490 + rn21() * 300, cz = -390 + rn21() * 320;
      if (!landOK21(cx, cz) || coastZ21(cx) - cz < 10) continue;
      var dst = 99;
      for (var sj = 0; sj < W1_STREETS.length; sj++) dst = Math.min(dst, segD21(cx, cz, W1_STREETS[sj])[0]);
      /* nada sobre un edificio ya levantado (un grupo de barriles quedaba medio metido en la pared) */
      var occ3 = false;
      for (var ox3 = 0; ox3 <= 6.4 && !occ3; ox3 += 1.6) for (var oz3 = -2.4; oz3 <= 2.4; oz3 += 1.6) if (!freeLamp21(cx + ox3, cz + oz3)) { occ3 = true; break; }
      if (occ3) continue;
      if (dst < 3.6) {
        if (c % 3 === 0) crate21(cx + 3.5, cz, 3, 0x4a3a28); else if (c % 3 === 1) drum21(cx + 3.2, cz, 3); else barrelsAndPlanks21(cx + 3, cz);
      }
    }
    /* barricada de sacos de la primera línea y puestos de combate */
    sandbag21(-458, -150, -449, -150, 1.1); sandbag21(-433, -150, -427, -150, 1.1);
    sandbag21(-343, -230, -335, -230, 1.1); sandbag21(-312, -246, -304, -246, 1.1);
    ring21(-372, -236, 2.8, 1.0, 1.0);
    crater21(-420, -150, 2.2); crater21(-355, -210, 2.0); crater21(-300, -300, 2.4); crater21(-440, -250, 1.8);
    for (var p = 0; p < 18; p++) palm21(-540 + (p % 6) * 8, -140 - ((p / 6) | 0) * 80 + (p % 4) * 6, 6 + rn21() * 3);
    K21.routes.I = RT_I21;
  }

  /* ---------- Plaza de la Aduana (centro) ---------- */
  var PLZ21 = { x0: -150, x1: -10, z0: -334, z1: -199, cx: -80, cz: -266 };
  function secAduana21() {
    SEC21 = 's2';
    mt21('cb', function () {
      bx21(PLZ21.x1 - PLZ21.x0, 0.14, PLZ21.z1 - PLZ21.z0, 0x8a8478, PLZ21.cx, 0.04, PLZ21.cz, 0, 0, 0, 'r');
    });
    mt21('ml', function () {
      for (var e = 0; e < 4; e++) {
        var hz = e < 2, sg = e % 2 ? 1 : -1;
        if (hz) bx21(PLZ21.x1 - PLZ21.x0 + 1, 0.2, 0.9, 0xb0aa9a, PLZ21.cx, 0.1, sg < 0 ? PLZ21.z0 : PLZ21.z1, 0, 0, 0, 'r');
        else bx21(0.9, 0.2, PLZ21.z1 - PLZ21.z0, 0xb0aa9a, sg < 0 ? PLZ21.x0 : PLZ21.x1, 0.1, PLZ21.cz, 0, 0, 0, 'r');
      }
    });
    /* Aduana al norte */
    hollow21({
      x: -80, z: -352, w: 46, d: 22, h: 9.4, fl: 2, door: 's', dOff: -6, int: true, wall: 0xd4c4a4,
      mat: 'st', floor: 'ti', floor2: 'ti', arch: true, quoin: true, furn: 'aduana', poster: 'c',
      shop: { face: 's', wide: 6.0, sign: 'ADUANA DE VARESK', off: -6, trim: 0x4a3a28 }
    });
    /* torreta del reloj de la Aduana: zócalo, fuste y remate, apoyada sobre la azotea (y = 9,52) */
    mt21('st', function () {
      bx21(3.0, 0.9, 3.0, 0x8a8478, -80, 9.52 + 0.45, -352, 0, 0, 0, 'c');
      bx21(1.4, 2.6, 1.4, 0xd8ccb0, -80, 9.52 + 0.9 + 1.3 - 0.02, -352, 0, 0, 0, 'c');
      bx21(2.0, 0.24, 2.0, 0xc8bca8, -80, 9.52 + 0.9 + 2.6 + 0.10, -352, 0, 0, 0, 'c');
    });
    /* gran edificio al sur de la plaza */
    hollow21({
      x: -80, z: -186, w: 54, d: 26, h: 9.0, fl: 2, door: 'n', dOff: 3.0, int: true, wall: 0xc8b898,
      mat: 'pl', floor: 'ti', floor2: 'fl', arch: true, quoin: true, furn: 'estacion',
      shop: { face: 'n', wide: 5.0, sign: 'HOTEL ADRIÁTICO', off: 3.0 }
    });
    /* flancos de la plaza, con calles que salen a los cuatro lados */
    var west = [[-340, 14], [-300, 16], [-232, 18], [-210, 14]];
    for (var i = 0; i < west.length; i++) {
      hs21({ x: -179, z: west[i][0], w: 14, d: west[i][1], fl: 3 + (i % 2), flat: i % 2 === 0, door: 'e', faces: 'nsew', mat: i % 2 ? 'bk' : 'pl', quoin: true, boxes: true, poster: i === 0 ? 'a' : null, wall: PL21[i % PL21.length] });
    }
    var east = [[-334, 18], [-314, 16], [-288, 14], [-270, 14], [-252, 12], [-236, 14], [-210, 14]];
    for (var j = 0; j < east.length; j++) {
      hs21({ x: 15, z: east[j][0], w: 14, d: east[j][1], fl: 3 + (j % 2), flat: true, door: 'w', faces: 'nsew', bays: j === 2 ? [['w', 0, 2.0, 7.5, 9.3]] : null, mat: j === 3 ? 'bk' : 'pl', quoin: j % 2 === 0, boxes: true, wall: PL21[(j + 3) % PL21.length], shop: j === 6 ? { face: 'w', wide: 4.4, sign: 'LIBRERÍA', off: 0 } : null });
    }
    /* nido de MG08: balcón del edificio este que domina la plaza */
    /* (balcón corrido de hormigón apoyado en la fachada oeste del edificio este, x = 8; la losa
       queda a y = 7,5 donde se planta el nido; ménsulas hasta la pared y parapeto de sacos) */
    mt21('ml', function () {
      bx21(2.1, 0.30, 4.0, 0xa49470, 7.0, 7.35, -288, 0, 0, 0, 'r');
      for (var mb = -1; mb <= 1; mb += 2) bx21(0.30, 1.0, 0.40, 0x8b7d5d, 7.85, 6.7, -288 + mb * 1.6, 0, 0, 0, 'r');
    });
    mt21('sb', function () {
      bx21(0.55, 0.85, 4.0, 0x9b8b69, 6.1, 7.5 + 0.425, -288, 0, 0, 0, 'r');
      bx21(1.5, 0.85, 0.5, 0x9b8b69, 6.95, 7.5 + 0.425, -288 + 1.75, 0, 0, 0, 'r');   /* sólo el remate norte: el sur es la llegada de la escalera */
    });
    /* escalera de hierro exterior al balcón de la MG08: sube hacia el norte pegada a la fachada oeste
       del edificio este, con descanso que prolonga el balcón. Así «la buscamos por dentro» tiene camino. */
    var NS21 = 22, sRi = 7.5 / NS21, sRu = 0.58, sZ0 = -304.2, sXc = 7.05, sHw = 0.72;
    var sLen = Math.hypot(NS21 * sRu, 7.5), sAng = Math.atan2(7.5, NS21 * sRu), sZm = sZ0 + (NS21 - 1) * sRu / 2;
    mt21('wm', function () {
      for (var k = 0; k < NS21; k++) bx21(sHw * 2, 0.06, sRu - 0.05, 0x3a3a34, sXc, sRi * (k + 1) - 0.03, sZ0 + k * sRu, 0, 0, 0, 'r');
      for (var sd = -1; sd <= 1; sd += 2) bx21(0.07, 0.24, sLen, 0x2a2a26, sXc + sd * (sHw + 0.03), 3.75 - 0.12, sZm, -sAng, 0, 0, 'r');
      /* pasamanos exterior y montantes */
      bx21(0.05, 0.05, sLen, 0x2a2a26, sXc - sHw - 0.03, 3.75 + 0.9, sZm, -sAng, 0, 0, 'r');
      for (var pk = 0; pk < NS21; pk += 4) {
        var py = sRi * (pk + 1);
        bx21(0.05, 0.95, 0.05, 0x2a2a26, sXc - sHw - 0.03, py + 0.47, sZ0 + pk * sRu, 0, 0, 0, 'r');
        if (pk > 0) bx21(0.10, py, 0.10, 0x2a2a26, sXc - sHw + 0.05, py / 2, sZ0 + pk * sRu, 0, 0, 0, 'r');   /* pie derecho al suelo */
      }
      /* descanso y su barandilla oeste */
      bx21(2.1, 0.30, 2.0, 0xa49470, 7.0, 7.35, -290.95, 0, 0, 0, 'r');
      bx21(0.05, 0.95, 2.0, 0x2a2a26, 5.97, 7.95, -290.95, 0, 0, 0, 'r');
      bx21(0.12, 7.2, 0.12, 0x2a2a26, 6.05, 3.6, -291.85, 0, 0, 0, 'r');
    });
    for (var sk = 0; sk < NS21; sk++) { var sTop = sRi * (sk + 1); ob21(sXc, sZ0 + sk * sRu, sHw, sRu / 2, sTop - 0.45, sTop - 0.8, true); }
    ob21(7.0, -288.95, 1.05, 2.95, 7.5 - 0.45, 7.5 - 0.4);          /* balcón + descanso caminables */
    ob21(6.1, -288.0, 0.28, 2.0, 7.5 + 0.85, 7.5);                 /* parapeto de sacos (cubre) */
    ob21(6.95, -286.25, 0.75, 0.25, 7.5 + 0.85, 7.5);
    ob21(5.97, -290.95, 0.05, 1.0, 7.5 + 1.0, 7.5);                /* barandilla del descanso */

    /* monumento central de tres gradas con estatua */
    mt21('st', function () {
      bx21(16, 0.3, 16, 0x8a867a, PLZ21.cx, 0.2, PLZ21.cz, 0, 0, 0, 'c');
      bx21(12, 0.3, 12, 0x9a968a, PLZ21.cx, 0.5, PLZ21.cz, 0, 0, 0, 'c');
      bx21(8, 0.3, 8, 0xaaa69a, PLZ21.cx, 0.8, PLZ21.cz, 0, 0, 0, 'c');
      bx21(3.0, 3.6, 3.0, 0xb8b4a6, PLZ21.cx, 2.7, PLZ21.cz, 0, 0, 0, 'c');
      bx21(3.6, 0.4, 3.6, 0xc4c0b2, PLZ21.cx, 4.7, PLZ21.cz, 0, 0, 0, 'c');
      cy21(0.55, 0.7, 2.6, 0x4a5a52, PLZ21.cx, 6.2, PLZ21.cz, 0, 0, 0, 8, 'c');
      ge21(gSph(0.5, 8, 6), 0x4a5a52, PLZ21.cx, 7.8, PLZ21.cz, 0, 0, 0, 1, 1, 1, 'c');
      bx21(0.1, 2.2, 0.1, 0x6a6a62, PLZ21.cx + 0.9, 7.0, PLZ21.cz, 0, 0, 0.3);
    });
    ob21(PLZ21.cx, PLZ21.cz, 8, 8, 0.9);
    ob21(PLZ21.cx, PLZ21.cz, 1.8, 1.8, 8);
    cv21(PLZ21.cx + 6, PLZ21.cz, 3); cv21(PLZ21.cx - 6, PLZ21.cz, 3);
    /* vías del tranvía que cruzan la plaza y tranvía averiado */
    mt21('rl', function () {
      for (var rz = -1; rz <= 1; rz += 2) bx21(PLZ21.x1 - PLZ21.x0 + 20, 0.1, 0.12, 0x8a8680, PLZ21.cx, 0.2, -226 + rz * 0.72, 0, 0, 0, 'r');
    });
    tram21(-48, -226, 1.5708);
    for (var p = 0; p < 6; p++) palm21(-142 + p * 26, -202, 6.5 + (p % 3));
    lamp21(-148, -332); lamp21(-12, -332); lamp21(-148, -201); lamp21(-12, -201);
    bench21(-120, -292, 0); bench21(-40, -292, 0); bench21(-120, -240, 0); bench21(-40, -240, 0);
    sandbag21(-125, -214, -105, -214, 1.0); sandbag21(-60, -318, -40, -318, 1.0);
    crate21(-132, -318, 6); drum21(-28, -312, 4);
    crater21(-98, -236, 2.6); crater21(-52, -300, 2.0);
    poster21(-140.4, 1.6, -300, 1.5708, 0.95, 1.3, 'b');
    K21.routes.II = RT_II21;
  }
  function fillers21() {
    /* norte de la plaza, entre S1 y la ribera */
    SEC21 = 's2n';
    houseGrid21([-240, -480, 112, -405], { px: 24, pz: 22, streets: ROADS21, hollowEvery: 6, furn: 'almacen', brick: 0.5, gap: 0.1 });
    SEC21 = 's3e';
    houseGrid21([86, -520, 112, -92], { px: 13, pz: 20, streets: ROADS21, w0: 7, wr: 2, d0: 9, dr: 3, gap: 0.3 });
    SEC21 = 's4n';
    houseGrid21([160, -250, 300, -140], { px: 26, pz: 24, streets: ROADS21, w0: 14, wr: 6, d0: 12, dr: 6, gap: 0.2, brick: 0.9, flat: 0.8, hollowEvery: 5, furn: 'almacen' });
    SEC21 = 's1e';
    houseGrid21([-262, -214, -168, -125], { px: 22, pz: 22, streets: ROADS21.concat(W1_STREETS, routeSegs21(RT_I21), routeSegs21(RT_II21)), gap: 0.1 });
  }

  /* ---------- colinas de Veyrn (norte): vegetación densa, palmeras y helechos ---------- */
  function hills21() {
    SEC21 = 'hl';
    for (var i = 0; i < 14; i++) {
      var hx = -560 + i * 82 + (rn21() - 0.5) * 30, hz = -565 - rn21() * 60, r = 60 + rn21() * 40;
      mt21('gr', function () { ge21(gSph(r, 10, 6), [0x3a5a30, 0x2e4a28, 0x44603a][i % 3], hx, -r * 0.35, hz, 0, 0, 0, 1.3, 0.5, 0.9, 'c'); });
    }
    for (var j = 0; j < 90; j++) {
      var px = -540 + rn21() * 1080, pz = -535 - rn21() * 38;
      if (j % 3 === 0) palm21(px, pz, 6 + rn21() * 4); else if (j % 3 === 1) fern21(px, pz, 1.2 + rn21()); else ravenala21(px, pz, 4 + rn21() * 2);
    }
    for (var k = 0; k < 40; k++) {
      var qx = -540 + rn21() * 1080, qz = -500 - rn21() * 35;
      if (qx > 100 && qx < 300) continue;
      if (k % 2) palm21(qx, qz, 6 + rn21() * 3); else fern21(qx, qz, 1.4);
    }
    /* viaducto y boca del túnel por el que llegan las vías */
    mt21('st', function () {
      bx21(24, 9, 6, 0x6a665c, 251, 4.5, -478, 0, 0, 0, 'c');
      bx21(12, 6, 3, 0x0a0a0a, 251, 3.0, -475.2, 0, 0, 0, 'c');
      bx21(26, 1.2, 8, 0x8a867a, 251, 9.6, -478, 0, 0, 0, 'c');
    });
    ob21(251, -478, 12, 3, 9);
    mt21('ru', function () { for (var s = -1; s <= 1; s += 2) bx21(0.12, 0.1, 40, 0x6a665c, 251 + s * 3.0, 0.2, -500, 0, 0, 0); });
    /* ambiente: pescadores, humo industrial lejano */
  }
  function railFan21() {
    SEC21 = 's5f';
    var tunnel = [251, -472];
    var heads = [[233, -435], [251, -435], [269, -435]];
    var feet = [[205, -262], [225, -258], [245, -255], [270, -258], [292, -262]];
    var addRail = function (x0, z0, x1, z1) {
      var L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      mt21('rl', function () { bx21(3.0, 0.2, L, 0x5a5650, mx, 0.04, mz, 0, ry, 0, 'r'); });
      mt21('ru', function () { for (var s = -1; s <= 1; s += 2) bx21(0.10, 0.14, L, 0x8a8680, mx + Math.cos(ry) * s * 0.72, 0.24, mz - Math.sin(ry) * s * 0.72, 0, ry, 0); });
      mt21('wd', function () { for (var k = 1.5; k < L; k += 1.4) bx21(2.4, 0.1, 0.22, 0x3a2a1c, x0 + (x1 - x0) * k / L, 0.14, z0 + (z1 - z0) * k / L, 0, ry, 0, 'r'); });
    };
    for (var i = 0; i < heads.length; i++) addRail(tunnel[0] + (i - 1) * 3.4, tunnel[1], heads[i][0], heads[i][1]);
    for (var j = 0; j < feet.length; j++) addRail(251 + (j - 2) * 4, -436, feet[j][0], feet[j][1]);
    /* cambios de agujas, depósitos de máquinas y vagones en los ramales */
    wagon21(205, -285, 0.12, 'box'); wagon21(225, -300, 0.05, 'tank'); wagon21(292, -300, -0.1, 'flat');
    loco21(245, -420, 0);
  }
  function props21() {
    SEC21 = 'pr';
    var covs = [[-300, -300], [-210, -230], [-120, -290], [-40, -215], [30, -312], [95, -255], [118, -200], [150, -200], [260, -200], [300, -380], [345, -300], [400, -310], [470, -270], [-420, -160]];
    for (var i = 0; i < covs.length; i++) crate21(covs[i][0], covs[i][1], 3, 0x5a4a32);
  }

  function merge21() {
    for (var k in Q21) {
      var q = Q21[k];
      if (!q || !q.L.length) continue;
      /* piezas duplicadas exactas (misma geometría, color, posición, giro y escala): se descartan */
      var seenP = {}, keepL = [];
      for (var di = 0; di < q.L.length; di++) {
        var dt = q.L[di];
        if (!dt.geo._id21) dt.geo._id21 = ++GID21;
        var dk = dt.geo._id21 + '|' + dt.col + '|' + dt.x.toFixed(3) + '|' + dt.y.toFixed(3) + '|' + dt.z.toFixed(3) + '|' + dt.rx.toFixed(3) + '|' + dt.ry.toFixed(3) + '|' + dt.rz.toFixed(3) + '|' + dt.sx.toFixed(3) + '|' + dt.sy.toFixed(3) + '|' + dt.sz.toFixed(3);
        if (seenP[dk]) { V.dedup = (V.dedup || 0) + 1; continue; }
        seenP[dk] = 1; keepL.push(dt);
      }
      q.L = keepL;
      if (window.__V21_AUDIT) {   /* auditoría (tools/audit_mapa21.js): vuelca las piezas antes de fusionar */
        var au = V.audit || (V.audit = []);
        for (var ai = 0; ai < q.L.length; ai++) {
          var ait = q.L[ai], ag = ait.geo, ap = ag.parameters || {};
          au.push([k, ag.type, ap.width || ap.radiusTop || ap.radius || 0, ap.height || 0, ap.depth || ap.radiusBottom || 0,
            ait.x - X21, ait.y, ait.z, ait.rx, ait.ry, ait.rz, ait.sx, ait.sy, ait.sz]);
        }
      }
      var id = k.split('|')[1] || 'pl';
      /* origen local ANTES de pasar a Float32 (si no, la cuantización de 1,6 cm ya está hecha) */
      for (var li = 0; li < q.L.length; li++) q.L[li].x -= X21;
      var geo = pbGeo(q);
      /* UV en metros reales: la textura mantiene escala en toda la pieza.
         Las UV se calculan con el origen local (x-X21): con X21=240000 el float32
         de la posición/UV sólo resuelve ~1,6 cm y las caras casi coplanares
         (marcos, cornisas, forjados) parpadeaban (z-fighting "punteado"). */
      try { triUV17(geo, TILE21[id] || 0.5); } catch (e) { }
      geo.computeBoundingSphere();
      var m = new T.Mesh(geo, material21(id));
      m.name = 'v21_' + k;
      m.position.set(X21, 0, 0);
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      V.g.add(m);
      V.meshes.push(m);
      if (geo.boundingSphere) {
        var bsc = geo.boundingSphere.center;
        V.cull.push({ m: m, c: { x: bsc.x + X21, y: bsc.y, z: bsc.z }, r: geo.boundingSphere.radius });
      }
      q.L.length = 0;
    }
  }

  /* ==========================================================================
     8. ATMÓSFERA: NOCHE DE LAS DOS LUNAS, INCENDIOS, CENIZA Y LLUVIA
     ========================================================================== */
  function sky21() {
    var ok = false;
    try {
      if (typeof nightSky === 'function') { nightSky('night'); ok = true; }
    } catch (e) { ok = false; }
    if (!ok) {
      try {
        setSky([[0, '#02030a'], [0.3, '#070c1c'], [0.5, '#1a2034'], [0.53, '#3a3448'], [1, '#07070a']]);
        scene.fog.color.setHex(0x121827);
      } catch (e2) { }
    }
    if (typeof scene !== 'undefined' && scene.fog) {
      scene.fog.color.setHex(0x141a28);
      scene.fog.near = 14;
      scene.fog.far = 330;
    }
    if (typeof cam !== 'undefined') {
      cam.far = Math.max(cam.far, 900);
      cam.updateProjectionMatrix();
    }
    try {
      if (typeof skyMesh !== 'undefined' && skyMesh && skyMesh.material) {
        var mat = skyMesh.material;
        if (mat.fog !== undefined) mat.fog = false;
        skyMesh.scale.setScalar(2.2);
        skyMesh.renderOrder = -2;
      }
    } catch (e3) { }
    /* las dos lunas y las estrellas acompañan a la cámara */
    try {
      if (typeof NIGHT !== 'undefined' && NIGHT && NIGHT.g) {
        NIGHT.g.visible = true;
        NIGHT.on = true;
        V.moons = NIGHT;
      }
    } catch (e4) { }
  }

  function fires21() {
    var spots = [
      [-440, -150, 1.4], [-380, -250, 1.6], [-250, -300, 1.4], [-330, -160, 1.5], [-85, -228, 1.8], [-120, -335, 1.2],
      [82, -250, 1.6], [82, -300, 1.2], [60, -130, 1.8], [110, -132, 1.4], [250, -300, 2.0], [200, -420, 1.5],
      [300, -350, 1.6], [430, -330, 2.0], [410, -420, 1.8], [470, -250, 1.6], [-60, -420, 1.5]
    ];

    for (var i = 0; i < spots.length; i++) {
      var s = spots[i];
      try {
        if (typeof mkFire === 'function') mkFire(X21 + s[0], s[1], s[2], vfl21(s[0], s[1]), 0);
      } catch (e) { }
      V.fires.push({ x: s[0], z: s[1], s: s[2], t: r21() * 2 });
    }
    /* humo industrial lejano */
    for (var c = 0; c < 3; c++) {
      smoke(X21 + 330 + (r21() - 0.5) * 160, 5 + r21() * 5, -360 - r21() * 100,
        9, 9, 0x24242a, 2.4, 0.20);
    }
  }

  function ash21(dt) {
    if (!V.ash) {
      var N = typeof G !== 'undefined' && +G.detail === 0 ? 160 : 420;
      var g = new T.BufferGeometry();
      var p = new Float32Array(N * 3);
      for (var i = 0; i < N; i++) {
        p[i * 3] = (r21() - 0.5) * 70;
        p[i * 3 + 1] = r21() * 26;
        p[i * 3 + 2] = (r21() - 0.5) * 70;
      }
      g.setAttribute('position', new T.BufferAttribute(p, 3));
      /* textura redonda y difusa: sin ella cada copo se dibuja como un cuadrado gris */
      var cv = document.createElement('canvas'); cv.width = cv.height = 32;
      var cx2 = cv.getContext('2d'), gr = cx2.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      cx2.fillStyle = gr; cx2.fillRect(0, 0, 32, 32);
      var pm = new T.Points(g, new T.PointsMaterial({
        color: 0xb0a89a, size: 0.06, map: new T.CanvasTexture(cv), alphaTest: 0.02,
        transparent: true, opacity: 0.5, depthWrite: false
      }));
      pm.frustumCulled = false;
      scene.add(pm);
      V.ash = { m: pm, N: N, p: p };
    }
    var A = V.ash, pp = P.g.position;
    A.m.position.set(pp.x, 0, pp.z);
    for (var j = 0; j < A.N; j++) {
      A.p[j * 3 + 1] -= dt * (1.4 + (j % 5) * 0.3);
      A.p[j * 3] -= dt * 1.6;
      /* nunca dentro de un cilindro de 2,6 m alrededor de la cámara: de cerca se agrandan */
      var qx = A.p[j * 3], qz = A.p[j * 3 + 2], q2 = qx * qx + qz * qz;
      if (q2 < 6.76) { var kq = 2.6 / Math.sqrt(q2 || 0.01); A.p[j * 3] = qx * kq; A.p[j * 3 + 2] = qz * kq; }
      if (A.p[j * 3 + 1] < 0) {
        A.p[j * 3 + 1] = 24 + r21() * 4;
        A.p[j * 3] = (r21() - 0.5) * 70;
        A.p[j * 3 + 2] = (r21() - 0.5) * 70;
      }
    }
    A.m.geometry.attributes.position.needsUpdate = true;
  }

  function atmos21(dt) {
    var cp = cam.position;
    /* culling por sector */
    var lim = (typeof G !== 'undefined' && +G.detail === 0) ? 190 : 260;
    if (V.cullLim) lim = V.cullLim;   /* Black Sky: más alcance mientras se cae desde el zepelín */
    for (var i = 0; i < V.cull.length; i++) {
      var c = V.cull[i];
      c.m.visible = Math.hypot(c.c.x - cp.x, c.c.z - cp.z) - c.r < lim;
    }
    /* cielo de las dos lunas pegado a la cámara (el motor lo oculta fuera del cap. VIII) */
    if (V.moons && V.moons.g) {
      V.moons.g.visible = true;
      V.moons.on = true;
      V.moons.g.position.set(cp.x, 0, cp.z);
      if (V.moons.sm && V.moons.sm.uniforms && V.moons.sm.uniforms.time) {
        V.moons.sm.uniforms.time.value = typeof time !== 'undefined' ? time : 0;
      }
      if (V.moons.cl) {
        for (var mc = 0; mc < V.moons.cl.length; mc++) {
          var C = V.moons.cl[mc];
          C.a += C.sp * dt;
          C.s.position.set(Math.cos(C.el) * Math.sin(C.a) * C.d, Math.sin(C.el) * C.d, Math.cos(C.el) * Math.cos(C.a) * C.d);
        }
      }
    }
    if (typeof skyMesh !== 'undefined' && skyMesh) skyMesh.position.copy(cp);
    /* incendios: brasas, humo y destellos */
    for (var f = 0; f < V.fires.length; f++) {
      var F = V.fires[f];
      F.t -= dt;
      if (F.t <= 0) {
        F.t = 0.10 + r21() * 0.14;
        var d = Math.hypot(cp.x - (X21 + F.x), cp.z - F.z);
        if (d < 170) {
          burst(X21 + F.x + (r21() - 0.5) * F.s * 2, vfl21(F.x, F.z) + F.s * 1.2, F.z + (r21() - 0.5) * F.s * 2,
            0xffa040, 1, 0.28, F.s * 1.6);
          if (r21() < 0.30) smoke(X21 + F.x + (r21() - 0.5) * 2, vfl21(F.x, F.z) + F.s * 1.5, F.z + (r21() - 0.5) * 2,
            2.4 * F.s, 3.4, 0x1c1a1a, 1.6, 0.4);
        }
      }
    }
    /* reflectores barriendo el cielo */
    for (var s = 0; s < V.lights.length; s++) {
      var L = V.lights[s];
      L.t += dt;
      L.m.rotation.x = -1.15 + Math.sin(L.t * L.sp) * 0.16;
      L.m.rotation.y = L.ry + Math.sin(L.t * L.sp * 0.7) * 0.3;
    }
    /* zepelín en deriva lenta (o guion de la estación) */
    if (V.zep && V.zep.g && !V.zepHold && !zepUpd21(dt)) {
      var z = V.zep;
      z.t += dt * 0.04;
      z.g.position.set(X21 + 200 + Math.sin(z.t) * 140, 96 + Math.sin(z.t * 1.7) * 2.4, -330 - Math.cos(z.t) * 150);
      z.g.rotation.y = 0.4 + Math.sin(z.t * 0.9) * 0.18;
      z.g.rotation.z = Math.sin(z.t * 1.3) * 0.02;
    }
    if (V.zep && V.zep.g && Math.random() < dt * 1.4 && Math.hypot(cp.x - V.zep.g.position.x, cp.z - V.zep.g.position.z) < 420) {
      var zz = V.zep;
      var o = new T.Vector3(zz.g.position.x + (r21() - 0.5) * 20, zz.g.position.y - 6, zz.g.position.z + 10);
      var e = new T.Vector3(zz.g.position.x + (r21() - 0.5) * 90, zz.g.position.y - 30 - r21() * 30, zz.g.position.z + 60 + r21() * 60);
      if (typeof trc16 === 'function') trc16(o, e, 0xffd070);
      burst(o.x, o.y, o.z, 0xffe0a0, 2, 0.1, 3);
    }
    /* dragón cruzando el cielo (órbita lejana o paso con guion) */
    if (V.dragon) {
      var dg = V.dragon;
      if (dg.scr) {
        var S = dg.scr;
        S.t += dt;
        var kk = Math.min(1, S.t / S.dur);
        dg.g.position.set(X21 + S.ax + (S.bx - S.ax) * kk, S.y + Math.sin(S.t * 1.3) * 2, S.az + (S.bz - S.az) * kk);
        dg.g.rotation.y = Math.atan2(S.bx - S.ax, S.bz - S.az);
        dg.g.rotation.z = Math.sin(S.t * 2.2) * 0.18;
        if (S.hot) { S.fl = (S.fl || 0) - dt; if (S.fl <= 0) { S.fl = 0.18; flashLight(dg.g.position.x, dg.g.position.y - 6, dg.g.position.z, 3.0, 0.3, 0xff8a40); } }
        if (S.t >= S.dur) dg.scr = null;
      } else {
        dg.t += dt * 0.03;
        var a = dg.t;
        dg.g.position.set(X21 + 100 + Math.cos(a) * 420, 130 + Math.sin(a * 2.1) * 10, -320 + Math.sin(a) * 260);
        dg.g.rotation.y = -a + 1.5708;
        dg.g.rotation.z = Math.sin(a * 3.1) * 0.12;
      }
    }
    if (V.planeFall) planeUpd21(dt);
    starsUpd21();
    ash21(dt);
    /* la aviación táctica la actualiza el gancho global de v38_air */
    /* luna sobre el agua */
    if (V.seaRefl && V.moons && V.moons.m2) {
      V.seaRefl.material.opacity = 0.08 + Math.sin(time * 0.7) * 0.02;
    }
  }

  /* ==========================================================================
     9. GUERRA AÉREA SOBRE VARESK
     ========================================================================== */
  function airSetup21() {
    if (typeof AIR38 === 'undefined' || typeof airSpawn38 !== 'function') return;
    AIR38.origin(X21);
    AIR38.center = [200, -330];
    AIR38.home = [0, 200];
    AIR38.max.g = 0;
    AIR38.max.p = DK21(2, 2, 3);
    AIR38.fog = null;
    AIR38.ff = 0.4;
    AIR38.ko = [{ x: 480, z: -350, r: 10, h: 24 }, { x: 440, z: -380, r: 14, h: 8 }];
    AIR38.onKill = function (a) {
      if (level !== 21) return;
      if (a.side === 'volsk') { V.gk = (V.gk || 0) + 1; }
    };
    /* Los V-19 de AIR38 vienen del nivel 18, donde los enemigos de tierra eran Veyrn: aquí
       ametrallaban a sus propios aliados (Eisenmark/Volskaya). La guerra aérea del XXI la lleva
       ahora v52/src/x21_cielo_v52.js (cazas de Veyrn contra cazas y dracos de Eisenmark). */
    AIR38.max.p = 0;
    try { airClear38(); } catch (e) { }
  }

  function aerialEvent21() {
    var later = typeof later13 === 'function' ? later13 : function (t, f) { setTimeout(f, t * 1000); };
    /* explosiones lejanas y trazadoras entre las nubes (el resto del evento aéreo va sincronizado con el avance) */
    later(2.5, function () {
      if (level !== 21) return;
      for (var i = 0; i < 3; i++) {
        var x = X21 + (r21() - 0.5) * 500, z = -250 - r21() * 220;
        burst(x, 40 + r21() * 20, z, 0xffb060, 6, 0.6, 8);
        snd12boom(x, z, 0.7);
      }
    });
    later(9, function () {
      if (level !== 21) return;
      if (typeof trc16 === 'function') {
        for (var i = 0; i < 5; i++) {
          var y = 90 + i * 6;
          trc16(new T.Vector3(X21 + 100 + i * 30, y, -420 + i * 20), new T.Vector3(X21 + 220 + i * 40, y - 20, -360 + i * 30), 0xffd070);
        }
      }
    });
  }

  function roar21() {
    try {
      if (typeof nz18 === 'function') nz18(0, 1.8, 'lowpass', 380, 90, 0.3);
      if (typeof tn18 === 'function') {
        tn18('sawtooth', 92, 46, 1.8, 0.10);
        tn18('sawtooth', 140, 62, 1.4, 0.06, 0.12);
      }
    } catch (e) { }
  }

  /* ==========================================================================
     10. CONSTRUCCIÓN GLOBAL
     ========================================================================== */
  /* extensiones (capítulo 21/1 y siguientes): módulos externos que se enganchan a la construcción,
     a la carga de actos y al bucle. Sin extensiones registradas no cambia nada. */
  var EXT21 = [];
  function ext21(fn, a, b) {
    for (var i = 0; i < EXT21.length; i++) {
      var e = EXT21[i];
      if (e && typeof e[fn] === 'function') { try { e[fn](a, b); } catch (er) { if (window.console) console.warn('[VARESK21 ext]', e.id || i, fn, er); } }
    }
  }
  function buildVaresk21() {
    if (V.built) return;
    V.built = true;
    V.g = new T.Group();
    scene.add(V.g);
    BUILD21 = true;
    FLQ21 = (window.FLORA && window.FLORA.SP && !window.FLORA_OFF) ? [] : null;
    ground21();
    canal21();
    coast21();
    roads21();
    secFisher21();
    frame21('s3', secCurtidores21);
    secAduana21();
    fillers21();
    frame21('s4', secAlmacenes21);
    frame21('s5', secEstacion21);
    railFan21();
    frame21('s6', secFortaleza21);
    frame21('s7', secEvac21);
    hills21();
    props21();
    ext21('build');
    coverPass21();
    BUILD21 = false;
    if (V.truck) V.truck.rotation.set(0, 0.06 + Math.PI, 0);
    gates21();
    yardWall21();
    merge21();
    try { registerPieces21(); } catch (ePz) { }
    sky21();
    stars21();
    fires21();
    zep21();
    V.dragon = { g: dragon21(1.0), t: 0 };
    airSetup21();
    V.builtAt = typeof time !== 'undefined' ? time : 0;
  }
  /* ==========================================================================
     11. MISIÓN
     ========================================================================== */
  var AT21 = [
    ['I', 'BARRIO DE LOS PESCADORES', 'Sobrevivid al bombardeo y abrid paso por el barrio'],
    ['II', 'PLAZA DE LA ADUANA', 'Recuperad el puesto de radio y neutralizad la ametralladora'],
    ['III', 'CALLEJÓN DE LOS CURTIDORES', 'Atravesad el callejón · combate a bayoneta'],
    ['IV', 'DISTRITO DE LOS ALMACENES', 'Conseguid el Panzerfaust y destruid el blindado'],
    ['V', 'ESTACIÓN FERROPORTUARIA', 'Cruzad la playa de vías bajo fuego de la ametralladora'],
    ['VI', 'FORTALEZA DEL MUELLE', 'Resistid el contraataque en el puesto de mando'],
    ['VII', 'CARRETERA DE EVACUACIÓN', 'Solicitad fuego de morteros y romped el cerco'],
    ['VIII', 'EL ÚLTIMO MUELLE', 'Alcanzad el camión de evacuación']
  ];
  var SKY21 = [];

  var SQ_KEYS = [
    /* todos infantes de marina de Veyrn (uniforme 'naval' de veyrn32); el rol sólo cambia el arma */
    { name: 'Sargento Hallmann', role: 'off', officer: true, rank: 3, kind: 'naval', look: { coat: 1 } },
    { name: 'Cabo Stein', role: 'smg', rank: 1, kind: 'naval' },
    { name: 'Ametrallador Brauer', role: 'mg', kind: 'naval' },
    { name: 'Sanitario Lenk', role: 'medic', kind: 'naval' },
    { name: 'Radiotelegrafista Merten', role: 'radio', kind: 'naval' },
    { name: 'Soldado Vogt', role: 'rifle', kind: 'naval' }
  ];

  function nm21() { return 'Soldado ' + ['Auer', 'Brenner', 'Dahl', 'Ehlert', 'Fink', 'Gerlach'][(Math.random() * 6) | 0]; }

  function saySq(who, text, dur) {
    try {
      if (typeof talk === 'function') talk([[who, text, dur || Math.max(2.4, text.length * 0.05)]]);
      else if (typeof say === 'function') say(who + ': «' + text + '»', 3.0);
    } catch (e) { }
  }
  function radio21(text, dur) {
    try {
      if (typeof talk === 'function') talk([['RADIO', text, dur || Math.max(2.6, text.length * 0.05)]]);
      else if (typeof say === 'function') say('RADIO: «' + text + '»', 3.2);
    } catch (e) { }
    try { if (window.AUDIO_VGAI) window.AUDIO_VGAI.playEvent('radio_call', { vol: 0.7 }); } catch (e2) { }
  }

  /* ---------------------------------------------------------- entidades --- */
  /* Enemigo: fuerza mixta de Eisenmark (hechtgrau, EIS50 tropas) y Volskaya (volsk32). Son entidades reales de `enemies`. */
  var EISTPL21 = {};
  var BONES21 = ['l1', 'l2', 'k1', 'k2', 'b', 'ch', 'hd', 'aR', 'aL', 'eR', 'eL'];
  var EISROLE21 = { rifle: 'linie', smg: 'sturm', gren: 'grenadier', mg: 'mg_schuetze', officer: 'sturm' };
  var VOLKIND21 = { rifle: 'rifle', smg: 'sapper', gren: 'r11', mg: 'mg', officer: 'officer' };
  function eisTemplate21(role) {
    if (EISTPL21[role] !== undefined) return EISTPL21[role];
    var M = window.EIS50 && window.EIS50.mod && window.EIS50.mod.tropas, tp = null;
    try {
      if (M && typeof M.make === 'function') {
        tp = M.make(role, { x: X21 + 9000, z: 9000, name: 'plantilla' });
        if (tp && tp.g) {
          try { scene.remove(tp.g); } catch (e) { }
          if (typeof NPC11 !== 'undefined') { var i = NPC11.indexOf(tp); if (i >= 0) NPC11.splice(i, 1); }
        }
      }
    } catch (e2) { tp = null; }
    EISTPL21[role] = tp || null;
    return EISTPL21[role];
  }
  /* trasplanta el uniforme hechtgrau de Eisenmark (casco con dragón de hierro, correaje, cartucheras) al esqueleto del enemigo */
  function eisDress21(e, role) {
    var tp = eisTemplate21(role);
    var u = e.g && e.g.userData, tu = tp && (tp.u || tp.g.userData);
    if (!tp || !u || !tu || !u.ch || !tu.ch) return false;
    var isBone = function (o) {
      for (var k = 0; k < BONES21.length; k++) if (u[BONES21[k]] === o || tu[BONES21[k]] === o) return true;
      return o === u.mR || o === u.mL || o === tu.mR || o === tu.mL;
    };
    for (var i = 0; i < BONES21.length; i++) {
      var eb = u[BONES21[i]], tb = tu[BONES21[i]];
      if (!eb || !tb) continue;
      for (var c = eb.children.length - 1; c >= 0; c--) { if (!isBone(eb.children[c])) eb.remove(eb.children[c]); }
      for (var d = 0; d < tb.children.length; d++) {
        var tc = tb.children[d];
        if (isBone(tc) || (tc.userData && (tc.userData.bay50 || tc.userData.sheath50))) continue;
        eb.add(tc.clone());
      }
    }
    return true;
  }
  /* Eisenmark desembarca: uniformes de la Marina Real de Kaltfjord (v29): infantería de marina (guerrera blanca, pantalón
     azul marino, charreteras petróleo, cartucheras y casco de acero SSh), marineros (gorra negra con distintivo) y
     oficiales navales (guerrera azul marino). Plantillas fuera de escena, una por tipo, y trasplante como eisDress21. */
  var MARTPL21 = {};
  function marTemplate21(type) {
    if (MARTPL21[type] !== undefined) return MARTPL21[type];
    var tp = null;
    try {
      if (type === 'inf' && typeof infante29 === 'function') tp = infante29(9000, 9000, { name: 'plantilla', web: true });
      else if (type === 'sail' && typeof marinero29 === 'function') tp = marinero29(9000, 9000, { name: 'plantilla' });
      else if (type === 'off' && typeof marinero29 === 'function') tp = marinero29(9000, 9000, { name: 'plantilla', officer: true, rank: 2 });
      if (tp && tp.g) {
        try { scene.remove(tp.g); } catch (e) { }
        if (typeof NPC11 !== 'undefined') { var i = NPC11.indexOf(tp); if (i >= 0) NPC11.splice(i, 1); }
      }
    } catch (e2) { tp = null; }
    MARTPL21[type] = tp || null;
    return MARTPL21[type];
  }
  function marDress21(e, kind) {
    var type = kind === 'officer' ? 'off' : (kind === 'smg' || (kind === 'rifle' && (V.mc21 = (V.mc21 || 0) + 1) % 3 === 0)) ? 'sail' : 'inf';
    var tp = marTemplate21(type);
    var u = e.g && e.g.userData, tu = tp && (tp.u || tp.g.userData);
    if (!tp || !u || !tu || !u.ch || !tu.ch) return false;
    var isBone = function (o) {
      for (var k = 0; k < BONES21.length; k++) if (u[BONES21[k]] === o || tu[BONES21[k]] === o) return true;
      return o === u.mR || o === u.mL || o === tu.mR || o === tu.mL;
    };
    for (var i = 0; i < BONES21.length; i++) {
      var eb = u[BONES21[i]], tb = tu[BONES21[i]];
      if (!eb || !tb) continue;
      for (var c = eb.children.length - 1; c >= 0; c--) { if (!isBone(eb.children[c])) eb.remove(eb.children[c]); }
      for (var d = 0; d < tb.children.length; d++) { var tc = tb.children[d]; if (isBone(tc)) continue; eb.add(tc.clone()); }
    }
    e.mar21 = type;
    return true;
  }
  /* respaldo sin EIS50: paleta hechtgrau por material */
  function eisTint21(e) {
    try {
      e.g.traverse(function (m) {
        if (m.isMesh && m.material && m.material.color && !m.userData.t21) {
          m.material = m.material.clone();
          m.material.color.setHex(0x9fb0c4);
          m.userData.t21 = 1;
        }
      });
    } catch (er) { }
  }

  function spFoe21(kind, x, z, tag, o) {
    o = o || {};
    if (typeof sp13 !== 'function') return null;
    var Xref = typeof X13 !== 'undefined' ? X13 : 80000;
    var wk = kind === 'mg' ? 'bar' : (kind === 'smg' ? 'stv' : 'mosin');
    /* v52: la facción sale de la tabla {faction_id, sector_id, spawn_group, objective_owner} de x21_ia_v52.js (una por sector) */
    var fT = window.X21IA && window.X21IA.facFor ? window.X21IA.facFor(kind, x, z, tag, o) : null;
    var fac = fT || o.fac || ((V.fc++ % 2) ? 'volsk' : 'eis');
    if (kind === 'officer' && !fT) fac = 'volsk';
    var e;
    try {
      e = sp13(wk, x + X21 - Xref, z, {
        tag: tag, role: kind === 'officer' || kind === 'mg' ? 'off' : undefined,
        un: !!o.un, f: o.f, y: o.y
      });
    } catch (er) { return null; }
    if (!e) return null;
    e.t13 = tag || 'v21';
    e.kind21 = kind;
    e.faction = fac;
    if (kind === 'gren') e.kind17 = 'gren';
    if (fac === 'eis') {
      var ok = false;
      try { ok = marDress21(e, kind); } catch (er4) { ok = false; }
      if (ok) e.k8n = e.mar21 === 'sail' ? 'a un marinero de Eisenmark' : e.mar21 === 'off' ? 'a un oficial de la Marina de Eisenmark' : ({ mg: 'a un ametrallador de la infantería de marina de Eisenmark', gren: 'a un granadero de marina de Eisenmark' }[kind] || 'a un infante de marina de Eisenmark');
      else e.k8n = { rifle: 'a un soldado de Eisenmark', smg: 'a un soldado de asalto de Eisenmark', gren: 'a un granadero de Eisenmark', mg: 'a un ametrallador de Eisenmark' }[kind] || 'a un soldado de Eisenmark';
      try { if (!ok) ok = eisDress21(e, EISROLE21[kind] || 'linie'); } catch (er3) { ok = false; }
      if (!ok) eisTint21(e);
    } else {
      e.k8n = { rifle: 'a un fusilero de Volskaya', smg: 'a un zapador de Volskaya', gren: 'a un granadero de Volskaya', mg: 'a un ametrallador de Volskaya', officer: 'a un oficial de Volskaya' }[kind] || 'a un fusilero de Volskaya';
      try { if (typeof volsk32 === 'function') volsk32(e, VOLKIND21[kind] === 'rifle' && (V.fc % 4 < 2) ? 'r11' : (VOLKIND21[kind] || 'rifle')); } catch (er2) { }
    }
    if (!o.un) { e.unaware = false; e.active = true; e.alert = 0.25 + Math.random() * 0.9; }
    e.hp *= DK21(0.82, 1, 1.18) * (o.hp || 1);
    e.max = e.hp;
    var fy = vfl21(x, z);
    if (fy > 0.05 && !o.y) e.g.position.y = fy;
    if (o.hold) { e.hold = [X21 + x, fy, z]; e.fled = true; }
    return e;
  }

  function nearestFoe21(pos, range) {
    var best = null, bd = range || 90;
    if (typeof enemies === 'undefined') return null;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.hp <= 0 || !e.g) continue;
      var d = Math.hypot(e.g.position.x - pos.x, e.g.position.z - pos.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  function losOk(a, b) {
    try {
      if (typeof losClear === 'function') return losClear(a.x, a.y + 1.2, a.z, b.x, b.y + 1.2, b.z);
    } catch (e) { }
    return true;
  }

  function spAlly21(name, x, z, role, o) {
    o = o || {};
    if (typeof npc11 !== 'function') return null;
    var n;
    try {
      n = npc11(X21 + x, z, {
        name: name, coat: 0x3a4048, hat: 'helm', hatC: 0x2c3032,
        rank: o.rank || 0, officer: !!o.officer, f: Math.PI
      });
    } catch (e) { return null; }
    if (!n) return null;
    n.lv = 21;
    try { arm13(n, role === 'mg' ? 'lmg' : role === 'smg' ? 'smg' : role === 'off' ? 'p' : 'r'); } catch (e2) { }
    try { if (typeof veyrn32 === 'function') veyrn32(n, o.kind || (role === 'mg' ? 'mg' : role === 'smg' ? 'assault' : o.officer ? 'officer' : 'naval'), o.look || {}); } catch (e3) { }
    /* el mando lleva pistola C96 en la mano: arm13 'p' no le ponía ninguna y fire30 dispara desde n.pis (sin ella no disparaba) */
    if (role === 'off') {
      try {
        if (typeof mkGun === 'function') { if (n.pis && n.pis.parent) n.pis.parent.remove(n.pis); n.pis = mkGun('c96'); n.pis.scale.setScalar(1.3); n.pis.position.set(0, -0.06, 0.02); var hR = n.g.userData.mR || n.g.userData.eR; hR.add(n.pis); }
        if (n.pis) n.pis.visible = true;
        n.mag = n.mag || 10;
      } catch (e4) { }
    }
    /* el radiotelegrafista carga la radio de campaña a la espalda (misma mochila que gear20 'radio' de la v20: caja, mandos,
       auricular y antena de látigo). Se monta aparte para no borrar el equipo que veyrn32 ya le puso. */
    if (role === 'radio') {
      try {
        var uR = n.g.userData, qR = PB();
        pBox(qR, 0.48, 0.58, 0.26, 0x3a4036, 0, 0.36, -0.46); pBox(qR, 0.44, 0.08, 0.27, 0x2a2e28, 0, 0.6, -0.46);
        for (var iR = 0; iR < 3; iR++) pCyl(qR, 0.03, 0.03, 0.03, 0x1a1a1a, -0.12 + iR * 0.12, 0.42, -0.6, 1.5708, 0, 0, 8);
        pBox(qR, 0.3, 0.12, 0.02, 0x8a8a70, 0, 0.25, -0.595);
        pCyl(qR, 0.008, 0.008, 1.8, 0x222222, 0.17, 1.45, -0.5, 0, 0, 0, 4); pCyl(qR, 0.02, 0.02, 0.06, 0x111111, 0.17, 0.58, -0.5, 0, 0, 0, 6);
        for (var sR = -1; sR <= 1; sR += 2) pBox(qR, 0.05, 0.62, 0.03, 0x3a2e1e, sR * 0.15, 0.4, 0.215, 0, 0, sR * 0.12);   /* tirantes */
        pBox(qR, 0.1, 0.16, 0.06, 0x1a1a1a, -0.2, 0.52, 0.23);                                                                  /* microteléfono al pecho */
        pbMesh(qR, uR.ch, VCM);
        n.radioPack = true;
      } catch (e5) { }
    }
    n.kind50 = o.kind || 'naval';
    n.role21 = role;
    n.hp = 110;
    n.on = true;
    n.g.visible = true;
    n.name = name;
    var fy = vfl21(x, z);
    if (fy > 0.05) n.g.position.y = fy;
    if (typeof L9 !== 'undefined' && L9 && Array.isArray(L9.tgts)) {
      L9.tgts.push({
        p: n.g.position,
        h: function (d) { hurtAlly21(n, d); },
        ok: function () { return n.lv === 21 && n.g.visible && !n.down17 && !n.dead17; },
        r: 0.6, bias: 3, y: 1.9
      });
    }
    V.all.push(n);
    return n;
  }

  function hurtAlly21(n, d) {
    if (!n || n.down17 || n.dead17) return;
    n.hp -= d * DK21(0.45, 0.7, 0.95);
    if (n.hp <= 0) downAlly21(n);
  }
  function downAlly21(n) {
    if (n.down17 || n.dead17) return;
    n.down17 = typeof time !== 'undefined' ? time : 0;
    n.lock = true; n.tgt = null; n.act = 'lie';
    n.g.rotation.order = 'YXZ';
    n.g.rotation.x = -1.5708;
    n.g.position.y = vfl21(n.g.position.x - X21, n.g.position.z) + 0.18;
    V.lost++;
    try { if (typeof feed === 'function') feed('✚ ' + n.name + ' ha caído · permanece herido en el suelo'); } catch (e) { }
    try { if (typeof tn18 === 'function') tn18('triangle', 220, 120, 0.5, 0.06); } catch (e2) { }
  }
  function revive21(n) {
    if (!n || !n.down17 || n.dead17) return;
    n.down17 = 0; n.lock = false; n.hp = 55;
    n.g.rotation.x = 0; n.act = 'idle';
    n.g.position.y = vfl21(n.g.position.x - X21, n.g.position.z);
    V.saved++;
    try { if (typeof feed === 'function') feed('✚ ' + n.name + ' reincorporado'); } catch (e) { }
  }

  function squad21(cx, cz) {
    V.sq = [];
    for (var i = 0; i < SQ_KEYS.length; i++) {
      var k = SQ_KEYS[i];
      var n = spAlly21(k.name, cx + (i - 2) * 2.6, cz + 6.0, k.role, k);
      if (n) V.sq.push(n);
    }
    V.all = V.sq.slice();
  }

  /* -------------------------------------------------------- ametralladoras - */
  function mgNest21(x, z, y, ry, tag) {
    if (typeof mkMG08 !== 'function') return null;
    var M;
    try { M = mkMG08(X21 + x, z, y === undefined ? vfl21(x, z) : y, 21); } catch (e) { return null; }
    if (!M) return null;
    if (M.g) M.g.rotation.y = ry || 0;
    V.mgs.push(M);
    var gn = spFoe21('mg', x + Math.sin(ry || 0) * 0.9, z + Math.cos(ry || 0) * 0.9, tag || 'mg21', { hold: true, y: y });
    if (gn) {
      gn.g.rotation.y = (ry || 0) + Math.PI;
      gn.lock = true; gn.on = false; gn.act = 'crouchaim';
    }
    var nest = { M: M, gn: gn, x: x, z: z, down: false, tag: tag || 'mg21' };
    V.mgNests.push(nest);
    return nest;
  }

  function mgNests21(x, z, y, ry, tag) { return mgNest21(x, z, y, ry, tag); }

  function mgDownCheck21() {
    var changed = 0;
    for (var i = 0; i < V.mgNests.length; i++) {
      var n = V.mgNests[i];
      if (n.down) continue;
      var dead = !n.gn || n.gn.hp <= 0;
      if (dead) {
        n.down = true; changed++;
        try { if (n.M && n.M.g) n.M.g.rotation.z = 0.4; } catch (e) { }
        try { if (typeof feed === 'function') feed('★ Nido de MG08 silenciado'); } catch (e2) { }
        try { if (typeof tn18 === 'function') tn18('square', 400, 200, 0.25, 0.05); } catch (e3) { }
      }
    }
    if (changed) V.mgDown = 1;
    return changed;
  }

  /* ------------------------------------------------------------ blindado --- */
  function spawnTank21(x, z, rot, kind) {
    if (typeof tank32 !== 'function' || typeof VEH32 === 'undefined' || typeof vehSpawn32 !== 'function') return null;
    var v = null;
    try {
      if (kind === 'eis' && typeof VEH32.eis32 === 'function') v = VEH32.eis32('E2', 'volsk');
    } catch (e0) { v = null; }
    if (!v) { try { v = tank32('volsk', kind === 'eis' || kind === 'volskM' ? 'medium' : 'light'); } catch (e) { return null; } }
    if (!v) return null;
    try {
      VEH32.origin(X21);
      VEH32.floor = function (wx, wz) { return vfl21(wx - X21, wz); };
      vehSpawn32(v, x, z, rot || 0);
    } catch (e2) { return null; }
    v.ally = false;
    v.t21 = true;
    v.fac21 = kind === 'eis' ? 'eis' : 'volsk';
    v.name21 = kind === 'volskM' ? 'blindado medio de Volskaya' : kind === 'eis' ? 'Kampfwagen E-2 (Eisenmark)' : 'Sokol (Volskaya)';
    V.tank = v;
    try {
      if (typeof vehPath32 === 'function') {
        vehPath32(v, [[x, z], [x + 26, z - 22], [x + 6, z - 46], [x - 14, z - 24], [x, z]], { loop: true, speed: 3.0 });
      }
    } catch (e3) { }
    return v;
  }

  /* ---------------------------------------------------------- Panzerfaust --- */
  var ROCK21 = [];
  function fireFaust21() {
    if (!P || P.pzf <= 0) return;
    P.pzf = 0; P.pzfOn = false;
    try { if (P.weapons && P.cur) P.cd = Math.max(P.cd || 0, 0.5); } catch (e) { }
    var dir = new T.Vector3();
    cam.getWorldDirection(dir);
    var o = cam.position.clone().addScaledVector(dir, 1.1);
    o.y -= 0.18;
    var m = new T.Mesh(gCone(0.12, 0.42, 8), new T.MeshLambertMaterial({ color: 0x2e3426 }));
    m.position.copy(o);
    m.lookAt(o.clone().add(dir));
    m.rotateX(1.5708);
    scene.add(m);
    ROCK21.push({ m: m, p: o.clone(), v: dir.clone().multiplyScalar(48), life: 4 });
    try {
      if (typeof smoke === 'function') smoke(o.x - dir.x * 2, o.y, o.z - dir.z * 2, 4, 1.8, 0xaaaaaa, 0.4, 0.6);
      if (typeof burst === 'function') burst(o.x, o.y, o.z, 0xffcc66, 8, 0.3, 6);
      if (typeof nz18 === 'function') nz18(0.002, 0.6, 'lowpass', 2600, 300, 0.4);
      if (typeof tn18 === 'function') tn18('sawtooth', 120, 40, 0.4, 0.12);
      if (typeof say === 'function') say('¡Panzerfaust disparado!', 1.2);
    } catch (e2) { }
    V.pzfUsed++;
  }
  function blast21(x, z, y, r, dmg, byPlayer) {
    try {
      if (typeof expSnd === 'function') expSnd(x, z, 1.4);
      if (typeof burst === 'function') {
        burst(x, y, z, 0xff7a20, 22, 0.7, 11);
        burst(x, y, z, 0x4a3a2a, 16, 1.2, 7);
      }
      if (typeof smoke === 'function') smoke(x, y + 1, z, 8, 5, 0x24242a, 1.2, 0.6);
      if (typeof flashLight === 'function') flashLight(x, y + 2, z, 7, 0.4, 0xffb060);
      if (typeof decalAt30 === 'function') decalAt30('crater', x, z, r * 0.8);
    } catch (e) { }
    var dp = Math.hypot(P.g.position.x - x, P.g.position.z - z);
    try { shake = Math.max(shake || 0, Math.max(0, 2.2 - dp / 12)); } catch (e2) { }
    if (dp < r + 1.2) {
      try { if (typeof hitP === 'function') hitP(52 * (1 - dp / (r + 2.4))); } catch (e3) { }
    }
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.hp <= 0 || !e.g) continue;
      var d = Math.hypot(e.g.position.x - x, e.g.position.z - z);
      if (d < r + 1.0) {
        try { if (typeof hurt === 'function') hurt(e, dmg * (1 - d / (r + 2.0)), 'm'); } catch (e4) { }
      }
    }
    if (V.tank && V.tank.alive) {
      var dt2 = Math.hypot(V.tank.g.position.x - x, V.tank.g.position.z - z);
      if (dt2 < r + 2.4 && typeof vhVehDmg32 === 'function') {
        try { vhVehDmg32(V.tank, 2900, 'at', x, z); } catch (e5) { }
      }
    }
    /* escombros */
    if (typeof crater21 === 'function') crater21(x - X21, z, r * 0.55);
  }
  function rokTick21(dt) {
    for (var i = ROCK21.length - 1; i >= 0; i--) {
      var r = ROCK21[i];
      r.life -= dt;
      r.v.y -= 4 * dt;
      r.p.addScaledVector(r.v, dt);
      r.m.position.copy(r.p);
      if (Math.random() < 0.85) {
        try { if (typeof smoke === 'function') smoke(r.p.x, r.p.y, r.p.z, 1.2, 1.4, 0xbbbbbb, 0.3, 0.45); } catch (e) { }
      }
      var boom = r.p.y < vfl21(r.p.x - X21, r.p.z) + 0.2 || r.life <= 0;
      if (!boom && typeof inB === 'function') { try { boom = inB(r.p); } catch (e2) { } }
      if (!boom) {
        for (var j = 0; j < enemies.length; j++) {
          var e = enemies[j];
          if (!e || e.hp <= 0 || !e.g) continue;
          if (Math.hypot(e.g.position.x - r.p.x, e.g.position.z - r.p.z) < 1.2 && r.p.y < e.g.position.y + 2.2) { boom = true; break; }
        }
      }
      if (!boom && V.tank && V.tank.alive) {
        var S = V.tank.spec || { h: 3 };
        if (Math.hypot(V.tank.g.position.x - r.p.x, V.tank.g.position.z - r.p.z) < 3.2 && r.p.y < S.h + 0.6) boom = true;
      }
      if (boom) {
        blast21(r.p.x, r.p.z, r.p.y, 4.5, 260, true);
        try { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); } catch (e3) { }
        ROCK21.splice(i, 1);
      }
    }
  }

  /* ------------------------------------------------------ apoyo de morteros */
  var SHELL21 = [];
  function shell21(x, z, r, delay) {
    var y = vfl21(x - X21, z);
    var ring = null;
    try {
      ring = new T.Mesh(new T.RingGeometry(0.8, 1, 26),
        new T.MeshBasicMaterial({ color: 0xff4020, transparent: true, opacity: 0.5, depthWrite: false }));
      ring.rotation.x = -1.5708;
      ring.position.set(x, y + 0.12, z);
      ring.scale.setScalar(r);
      scene.add(ring);
    } catch (e) { }
    SHELL21.push({ x: x, z: z, r: r || 5, t: delay || 12, d: delay || 12, m: ring, snd: false });
  }
  function shellTick21(dt) {
    for (var i = SHELL21.length - 1; i >= 0; i--) {
      var s = SHELL21[i];
      s.t -= dt;
      if (s.m) {
        s.m.material.opacity = 0.22 + 0.3 * Math.abs(Math.sin(s.t * 3.2));
        s.m.scale.setScalar(s.r * (1 - 0.25 * (s.t / s.d)));
      }
      if (!s.snd && s.t < 1.4) {
        s.snd = true;
        try { if (typeof tn18 === 'function') tn18('sine', 1500, 380, 1.05, 0.06); } catch (e) { }
        try { if (typeof say === 'function') say('¡Incoming! ¡Cabeza abajo!', 1.4); } catch (e2) { }
      }
      if (s.t <= 0) {
        if (s.m) { try { scene.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); } catch (e3) { } }
        SHELL21.splice(i, 1);
        blast21(s.x, s.z, vfl21(s.x - X21, s.z) + 0.3, s.r, 240, false);
        try { if (typeof smoke === 'function') smoke(s.x, vfl21(s.x - X21, s.z) + 2, s.z, 12, 8, 0x2a2a2a, 1.6, 0.55); } catch (e4) { }
      }
    }
  }
  function requestMortarFire21() { return mortarRequest21(); }

  /* ------------------------------------------------------------- cargadores */
  function addChargers21(list) {
    V.chargers = [];
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      var e = spFoe21('rifle', c[0], c[1], 'chg' + i);
      if (!e) continue;
      e.bayo21 = true;
      e.mcd = 0;
      try { arm13(e, 'r'); } catch (er) { }
      V.chargers.push(e);
    }
  }
  function bayonetTick21(dt) {
    if (!V.chargers || !V.chargers.length) return;
    var pp = P.g.position;
    for (var i = V.chargers.length - 1; i >= 0; i--) {
      var e = V.chargers[i];
      if (!e || e.hp <= 0 || !e.g) { V.chargers.splice(i, 1); continue; }
      var p = e.g.position;
      var d = Math.hypot(p.x - pp.x, p.z - pp.z);
      e.kcd = 8;                       /* no disparan: cargan a la bayoneta */
      if (d < 40 && d > 1.7) {
        if (losOk(p, pp) || d < 6) {
          e.tgt = [pp.x, pp.z];
          e.sp = d > 12 ? 5.0 : 4.2;
          e.act = 'run';
        }
      } else if (d <= 1.9) {
        e.tgt = null;
        e.act = 'aim';
        e.mcd = (e.mcd || 0) - dt;
        if (e.mcd <= 0) {
          e.mcd = DK21(2.0, 1.5, 1.15);
          if (Math.random() < 0.28) {
            try { if (typeof hitP === 'function') hitP(14); } catch (er) { }
            try { if (typeof say === 'function') say('¡Forcejeo! ¡Aparta el fusil!', 1.4); } catch (er2) { }
          } else {
            try { if (typeof hitP === 'function') hitP(26); } catch (er3) { }
          }
          try {
            if (typeof shake !== 'undefined') shake = Math.max(shake || 0, 0.8);
            if (typeof burst === 'function') burst(pp.x, pp.y + 1.3, pp.z, 0xd02020, 6, 0.25, 4);
          } catch (er4) { }
        }
      }
    }
  }

  /* -------------------------------------------------------------- marcador - */

  /* Estación de radio de campaña del puesto de la Aduana (equipment_field_radio): mesa de campaña con transmisor de
     válvulas, receptor, manipulador Morse, auriculares, teléfono de campaña, baterías, generador de manivela y mástil
     de antena. Las válvulas brillan ámbar; al recuperar el puesto se enciende el piloto verde. */
  function radioSet21(x, z, ry) {
    if (V.rset) return V.rset;
    var g = new T.Group(), q = PB(), y0 = vfl21(x, z);
    var OL = 0x4a4e44, BK = 0x1a1a18, BR = 0xb08a3a, WD = 0x5a3c22, WL = 0x6a4a2e;
    /* mesa plegable de campaña y silla */
    pBox(q, 1.5, 0.06, 0.72, WL, 0, 0.78, 0); for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) pBox(q, 0.05, 0.76, 0.05, WD, sx * 0.68, 0.38, sz * 0.3);
    pBox(q, 1.36, 0.04, 0.04, WD, 0, 0.18, 0.3); pBox(q, 1.36, 0.04, 0.04, WD, 0, 0.18, -0.3);
    pBox(q, 0.44, 0.05, 0.42, WL, 0.1, 0.46, 0.78); for (var cx = -1; cx <= 1; cx += 2) for (var cz = -1; cz <= 1; cz += 2) pBox(q, 0.04, 0.46, 0.04, WD, 0.1 + cx * 0.19, 0.23, 0.78 + cz * 0.18);
    pBox(q, 0.44, 0.42, 0.04, WL, 0.1, 0.7, 0.98);
    /* transmisor (caja de roble con panel de ebonita) */
    pBox(q, 0.62, 0.44, 0.4, OL, -0.32, 1.03, -0.1); pBox(q, 0.58, 0.38, 0.02, BK, -0.32, 1.03, 0.105);
    for (var i = 0; i < 3; i++) { pCyl(q, 0.045, 0.045, 0.03, BR, -0.5 + i * 0.13, 0.96, 0.12, 1.5708, 0, 0, 10); pBox(q, 0.008, 0.04, 0.01, 0xeeeeee, -0.5 + i * 0.13, 0.975, 0.137); }
    pCyl(q, 0.07, 0.07, 0.012, 0xe8e2cc, -0.15, 1.1, 0.12, 1.5708, 0, 0, 14); pBox(q, 0.004, 0.06, 0.004, BK, -0.15, 1.11, 0.128);
    pBox(q, 0.64, 0.03, 0.42, 0x2e2a24, -0.32, 1.265, -0.1);
    for (var t = 0; t < 4; t++) pCyl(q, 0.012, 0.012, 0.04, BR, -0.58 + t * 0.06, 1.2, 0.12, 1.5708, 0, 0, 6);
    /* receptor */
    pBox(q, 0.42, 0.3, 0.32, 0x3e4238, 0.26, 0.96, -0.12); pBox(q, 0.38, 0.25, 0.02, BK, 0.26, 0.96, 0.045);
    pCyl(q, 0.06, 0.06, 0.03, BR, 0.18, 0.96, 0.06, 1.5708, 0, 0, 12); pCyl(q, 0.035, 0.035, 0.03, BR, 0.36, 1.0, 0.06, 1.5708, 0, 0, 10); pCyl(q, 0.035, 0.035, 0.03, BR, 0.36, 0.91, 0.06, 1.5708, 0, 0, 10);
    /* manipulador Morse, auriculares, libreta y lápiz */
    pBox(q, 0.16, 0.025, 0.09, WD, 0.0, 0.825, 0.2); pBox(q, 0.13, 0.012, 0.018, BR, 0.0, 0.85, 0.2); pCyl(q, 0.016, 0.016, 0.02, BK, 0.07, 0.86, 0.2, 0, 0, 0, 8);
    pCyl(q, 0.045, 0.045, 0.03, BK, 0.5, 0.83, 0.16, 0, 0, 0, 10); pCyl(q, 0.045, 0.045, 0.03, BK, 0.62, 0.83, 0.16, 0, 0, 0, 10); pBox(q, 0.14, 0.012, 0.02, 0x2a2a2a, 0.56, 0.9, 0.16, 0, 0, 0.0);
    pBox(q, 0.2, 0.012, 0.26, 0xe8e0c8, 0.28, 0.815, 0.2, 0, 0.25, 0); pBox(q, 0.12, 0.01, 0.012, 0xc0a040, 0.33, 0.825, 0.23, 0, 0.6, 0);
    /* teléfono de campaña en estuche de cuero */
    pBox(q, 0.2, 0.18, 0.26, 0x3a2414, 0.6, 0.9, -0.16); pBox(q, 0.22, 0.04, 0.06, BK, 0.6, 1.0, -0.12); pCyl(q, 0.025, 0.025, 0.08, BK, 0.53, 1.0, -0.12, 0, 0, 1.5708, 8); pCyl(q, 0.025, 0.025, 0.08, BK, 0.67, 1.0, -0.12, 0, 0, 1.5708, 8);
    /* baterías y generador de manivela bajo la mesa */
    for (var b = 0; b < 2; b++) { pBox(q, 0.34, 0.26, 0.24, 0x2e2a22, -0.42 + b * 0.38, 0.13, -0.1); pCyl(q, 0.02, 0.02, 0.05, 0xc04030, -0.5 + b * 0.38, 0.28, -0.1, 0, 0, 0, 6); pCyl(q, 0.02, 0.02, 0.05, 0x303030, -0.34 + b * 0.38, 0.28, -0.1, 0, 0, 0, 6); }
    pBox(q, 0.26, 0.3, 0.22, OL, 0.42, 0.15, 0.0); pCyl(q, 0.09, 0.09, 0.04, BR, 0.56, 0.2, 0.0, 0, 0, 1.5708, 12); pBox(q, 0.03, 0.16, 0.03, BK, 0.59, 0.26, 0.05);
    pBox(q, 0.02, 0.02, 0.5, BK, -0.1, 0.5, -0.1, 0.9, 0, 0);
    /* mástil de antena con aisladores y bajante */
    pCyl(q, 0.03, 0.04, 3.2, 0x4a3a2a, -0.86, 1.6, -0.24, 0, 0, 0, 6); pBox(q, 0.9, 0.025, 0.025, 0x4a3a2a, -0.86, 3.1, -0.24);
    for (var a = -1; a <= 1; a += 2) pCyl(q, 0.03, 0.03, 0.08, 0xe0e0d8, -0.86 + a * 0.4, 3.06, -0.24, 0, 0, 0, 6);
    pBox(q, 0.012, 0.012, 0.64, 0x1a1a1a, -0.6, 1.9, -0.24, 0, 0, 0.55); pBox(q, 0.012, 1.7, 0.012, 0x1a1a1a, -0.86, 2.2, -0.2);
    pbMesh(q, g, VCM);
    /* válvulas encendidas y pilotos (sin luces dinámicas: material básico) */
    var vm = new T.MeshBasicMaterial({ color: 0xffb050, transparent: true, opacity: 0.85 });
    for (var v = 0; v < 3; v++) { var vv = new T.Mesh(new T.CylinderGeometry(0.03, 0.035, 0.12, 8), vm); vv.position.set(-0.48 + v * 0.16, 1.34, -0.1); g.add(vv); }
    var pl = new T.Mesh(new T.SphereGeometry(0.022, 8, 6), new T.MeshBasicMaterial({ color: 0xd03020 })); pl.position.set(-0.05, 1.18, 0.12); g.add(pl);
    var pl2 = new T.Mesh(new T.SphereGeometry(0.02, 8, 6), new T.MeshBasicMaterial({ color: 0x203a20 })); pl2.position.set(0.42, 1.06, 0.06); g.add(pl2);
    g.position.set(X21 + x, y0, z); g.rotation.y = ry || 0;
    V.g.add(g);
    V.rset = { g: g, vm: vm, red: pl, green: pl2, t: 0, on: false };
    try { ob21(x, z, 0.85, 0.5, 1.3); } catch (e) { }
    return V.rset;
  }
  function radioSetOn21() {
    var r = V.rset; if (!r || r.on) return; r.on = true;
    r.green.material.color.setHex(0x40ff60); r.red.material.color.setHex(0x401010);
    try { burst(r.g.position.x, r.g.position.y + 1.3, r.g.position.z, 0x9ad0ff, 6, 0.3, 0.8); } catch (e) { }
  }
  function radioSetTick21(dt) {
    var r = V.rset; if (!r) return; r.t += dt;
    r.vm.opacity = 0.6 + 0.3 * Math.abs(Math.sin(r.t * (r.on ? 7 : 2.3))) * (0.7 + 0.3 * Math.random());
    if (!r.on) r.red.visible = Math.sin(r.t * 5) > 0;
  }
  function marker21(x, z, label, r, onDone, o) {
    o = o || {};
    var mesh = null;
    try {
      mesh = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 1.6, 10),
        new T.MeshBasicMaterial({ color: o.color || 0xf0b84a, transparent: true, opacity: 0.6 }));
      mesh.position.set(X21 + x, vfl21(x, z) + 0.9, z);
      V.g.add(mesh);
    } catch (e) { }
    var w = {
      x: X21 + x, z: z, r: r || 3.2, lbl: label, done: false, mesh: mesh,
      onDone: onDone, t: 0, dur: o.dur || 0
    };
    V.works.push(w);
    return w;
  }
  function clearMarkers21() {
    for (var i = 0; i < V.works.length; i++) {
      if (V.works[i].mesh) { try { V.g.remove(V.works[i].mesh); } catch (e) { } }
    }
    V.works.length = 0;
    V.work = null;
  }

  /* --------------------------------------------------------------- helpers - */
  function clearField21() {
    if (typeof enemies !== 'undefined') {
      for (var i = enemies.length - 1; i >= 0; i--) {
        if (enemies[i] && enemies[i].g) { try { scene.remove(enemies[i].g); } catch (e) { } }
      }
      enemies.length = 0;
    }
    for (var j = 0; j < V.mgs.length; j++) {
      if (V.mgs[j] && V.mgs[j].g) { try { scene.remove(V.mgs[j].g); } catch (e2) { } }
      try {
        var idx = MGS.indexOf(V.mgs[j]);
        if (idx >= 0) MGS.splice(idx, 1);
      } catch (e3) { }
    }
    V.mgs.length = 0;
    V.mgNests.length = 0;
    V.chargers = [];
    V.work = null;
    clearTank21();
    clearMarkers21();
    if (P.mg) { try { P.mg = false; curMG = null; } catch (e4) { } }
  }

  /* trabajos con duración, avanzados desde el bucle de juego (no con
     temporizadores del navegador, que se frenan en pestañas ocultas) */
  function workTick21(dt) {
    var W = V.work;
    if (!W) return;
    var w = W.w, pp = P.g.position;
    if (!w || w.done) { V.work = null; return; }
    if (Math.hypot(pp.x - w.x, pp.z - w.z) > w.r + 1.8) {
      V.work = null;
      try { var pr0 = document.getElementById('pr'); if (pr0) pr0.textContent = ''; } catch (e0) { }
      return;
    }
    W.t += dt;
    var pr = document.getElementById('pr');
    if (pr) pr.textContent = w.lbl + '… ' + Math.round(100 * Math.min(1, W.t / w.dur)) + '%';
    if (W.t >= w.dur) {
      V.work = null;
      w.done = true;
      if (w.mesh) w.mesh.visible = false;
      if (typeof w.onDone === 'function') w.onDone();
      if (pr) pr.textContent = '';
    }
  }

  function clearTank21() {
    var v = V.tank;
    if (!v) return;
    try {
      if (v.g && v.g.parent) v.g.parent.remove(v.g);
      v.on = false; v.alive = false;
      if (v.ob) { var i = obstB.indexOf(v.ob); if (i >= 0) obstB.splice(i, 1); v.ob = null; }
      if (v.hit && typeof HIT9 !== 'undefined') { var j = HIT9.indexOf(v.hit); if (j >= 0) HIT9.splice(j, 1); v.hit = null; }
      if (typeof VEH32 !== 'undefined' && VEH32.list) { var k = VEH32.list.indexOf(v); if (k >= 0) VEH32.list.splice(k, 1); }
    } catch (e) { }
    V.tank = null;
  }

  function obj21(text, x, z) {
    V.ot = text;
    try { obj9(text, x === undefined ? undefined : X21 + x, z); } catch (e) { }
    V.obj = x === undefined ? null : [X21 + x, z];
  }

  function camTo21(x, z) {
    if (typeof P === 'undefined' || !P.g) return;
    var y = vfl21(x, z);
    try {
      P.g.position.set(X21 + x, y, z);
      P.vy = 0;
    } catch (e) { }
  }

  /* ==========================================================================
     19. DIRECCIÓN CINEMATOGRÁFICA · beats en el mundo 3D (nunca quitan el control)
     Lore: Veyrn (jugador y escuadra) defiende el puerto de Varesk contra una
     fuerza mixta de Eisenmark y Volskaya.
     ========================================================================== */
  function at21(delay, fn) { V.sched.push({ t: V.T + delay, fn: fn }); }
  function tween21(dur, f, done) { V.tw.push({ t: 0, d: dur, f: f, done: done }); }
  function fwd21() { var y = typeof yaw !== 'undefined' ? yaw : 0; return [-Math.sin(y), -Math.cos(y)]; }
  function sfx21(name, x, z, vol) {
    try { if (typeof samp34 === 'function') return samp34(name, vol || 1, 1, x, z, { reach: 70, max: 220 }); } catch (e) { }
    return false;
  }
  function dust21(x, y, z, n, size) {
    try {
      for (var i = 0; i < (n || 3); i++) {
        smoke(x + (r21() - 0.5) * 3, y + r21() * 1.2, z + (r21() - 0.5) * 3, size || 7, 5 + r21() * 2, 0xa89a80, 0.7 + r21() * 0.5, 0.5);
      }
      burst(x, y + 0.6, z, 0x8a7a60, 10, 0.9, 5);
    } catch (e) { }
  }
  function kick21(k) { try { shake = Math.max(shake || 0, k); } catch (e) { } }
  function hurtNear21(x, z, r, dmgFoe, dmgPl) {
    var pp = P.g.position, dp = Math.hypot(pp.x - x, pp.z - z);
    if (dp < r && dmgPl) { try { hitP(dmgPl * (1 - dp / r * 0.6)); } catch (e) { } }
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.hp <= 0 || !e.g) continue;
      var d = Math.hypot(e.g.position.x - x, e.g.position.z - z);
      if (d < r && dmgFoe) { try { hurt(e, dmgFoe * (1 - d / r * 0.5), 'm'); } catch (e2) { } }
    }
    for (var j = 0; j < V.sq.length; j++) {
      var n = V.sq[j];
      if (!n || n.down17 || !n.g.visible) continue;
      var da = Math.hypot(n.g.position.x - x, n.g.position.z - z);
      if (da < r * 0.7) hurtAlly21(n, 70 * (1 - da / r));
    }
  }

  /* ---- luz de incendio que baña toda la escena unos segundos ---- */
  function glow21(hex, peak, dur) {
    if (typeof hemi === 'undefined' || typeof sunL === 'undefined') return;
    var G = V.glow;
    if (!G) {
      G = V.glow = {
        hc: hemi.color.clone(), hi: hemi.intensity, sc: sunL.color.clone(), si: sunL.intensity,
        fc: scene.fog ? scene.fog.color.clone() : null, t: 0, d: dur, k: peak, col: new T.Color(hex)
      };
    } else { G.t = 0; G.d = Math.max(G.d - G.t, dur); G.k = Math.max(G.k, peak); G.col.setHex(hex); }
  }
  function glowTick21(dt) {
    var G = V.glow;
    if (!G) return;
    G.t += dt;
    var k = Math.max(0, 1 - G.t / G.d);
    var f = Math.min(1, G.t / 0.25) * Math.pow(k, 1.4) * G.k;
    if (G.t >= G.d) {
      hemi.color.copy(G.hc); hemi.intensity = G.hi; sunL.color.copy(G.sc); sunL.intensity = G.si;
      if (G.fc && scene.fog) scene.fog.color.copy(G.fc);
      V.glow = null; return;
    }
    hemi.color.copy(G.hc).lerp(G.col, Math.min(1, f));
    hemi.intensity = G.hi + 1.5 * f;
    sunL.color.copy(G.sc).lerp(G.col, Math.min(1, f));
    sunL.intensity = G.si + 1.1 * f;
    if (G.fc && scene.fog) scene.fog.color.copy(G.fc).lerp(new T.Color(0x5a2c12), Math.min(0.7, f * 0.8));
  }
  function glowKill21() {
    var G = V.glow;
    if (!G) return;
    try {
      hemi.color.copy(G.hc); hemi.intensity = G.hi; sunL.color.copy(G.sc); sunL.intensity = G.si;
      if (G.fc && scene.fog) scene.fog.color.copy(G.fc);
    } catch (e) { }
    V.glow = null;
  }

  /* ---- aliados extra (anónimos): caen en las escenas ---- */
  function spawnExtra21(x, z, name) {
    var n = spAlly21(name || nm21(), x, z, 'rifle', { kind: 'naval' });
    if (n) { n.extra21 = true; V.extras.push(n); }
    return n;
  }
  function clearExtras21() {
    for (var i = 0; i < V.extras.length; i++) {
      var n = V.extras[i];
      try {
        n.g.visible = false; n.lv = -1; scene.remove(n.g);
        if (typeof NPC11 !== 'undefined') { var k = NPC11.indexOf(n); if (k >= 0) NPC11.splice(k, 1); }
      } catch (e) { }
    }
    V.extras.length = 0;
  }
  function shootDown21(n, fromX, fromZ) {
    if (!n || n.dead17) return;
    var p = n.g.position;
    try {
      trc16(new T.Vector3(fromX, 4.2, fromZ), new T.Vector3(p.x, p.y + 1.3, p.z), 0xffe0a0);
      burst(p.x, p.y + 1.3, p.z, 0xb02020, 8, 0.35, 4);
      tn18('square', 900, 300, 0.12, 0.05);
      samp34 && sfx21('ld_hurt', p.x, p.z, 1);
    } catch (e) { }
    n.tgt = null; n.lock = true; n.act = 'idle';
    n.g.rotation.order = 'YXZ';
    tween21(0.5, function (k) { n.g.rotation.x = -1.5708 * sm21(k); n.g.position.y = vfl21(p.x - X21, p.z) + 0.18 * sm21(k); }, function () { n.dead17 = true; n.act = 'lie'; });
  }

  /* ---- puertas de los curtidores: se abren de golpe ---- */
  function door21(id, x, z, ry, swing) {
    var D = window.DOORS_VGAI;
    if (!D || !D.addDoor) return null;
    var d = null;
    for (var i = 0; i < D.list.length; i++) if (D.list[i].id === id) d = D.list[i];
    /* si el edificio ya tiene su puerta real en ese vano (hollowDoor21), la guionizada es esa misma */
    for (var j = 0; j < D.list.length && !d; j++) { var q = D.list[j]; if (q.level === 21 && Math.hypot(q.x - (X21 + x), q.z - z) < 2.5) d = q; }
    if (!d) d = D.addDoor({ id: id, level: 21, kind: 'wood', x: X21 + x, z: z, width: 1.5, height: 2.4, ry: ry, swing: swing || 1, open: false });
    return d;
  }
  function doorReset21(d) {
    if (!d) return;
    d.open = false; d.angle = 0; d.targetAngle = 0; d.pivot.rotation.y = 0;
    try { window.DOORS_VGAI.toggleDoorCollider(d, obstB, typeof NV !== 'undefined' ? NV : null); } catch (e) { }
  }
  function slam21(d) {
    if (!d) return;
    d.open = true; d.targetAngle = d.swing * 1.62; d.angle = d.targetAngle * 0.85; d.pivot.rotation.y = d.angle;
    try { window.DOORS_VGAI.toggleDoorCollider(d, obstB, typeof NV !== 'undefined' ? NV : null); } catch (e) { }
    try { if (window.AUDIO_VGAI && AUDIO_VGAI.playDoor) AUDIO_VGAI.playDoor('wood', true, d.x, d.z); } catch (e2) { }
    try { tn18('square', 160, 60, 0.18, 0.09); } catch (e3) { }
    dust21(d.x, 1.2, d.z, 2, 4);
    kick21(0.5);
  }

  /* ---- biplano en llamas que cruza sobre el jugador ---- */
  function mkBiplane21() {
    var g = new T.Group(), q = PB();
    pBox(q, 1.1, 0.7, 5.2, 0x4a5a4a, 0, 0, 0);
    pBox(q, 9.4, 0.16, 1.7, 0x3e4a3e, 0, 0.55, -0.3);
    pBox(q, 9.4, 0.16, 1.7, 0x3e4a3e, 0, -0.45, -0.3);
    pBox(q, 0.1, 1.0, 0.1, 0x2a2a28, 2.6, 0.05, -0.3); pBox(q, 0.1, 1.0, 0.1, 0x2a2a28, -2.6, 0.05, -0.3);
    pBox(q, 3.6, 0.12, 1.2, 0x3e4a3e, 0, 0.3, 2.6);
    pBox(q, 0.12, 1.2, 1.0, 0x3e4a3e, 0, 0.8, 2.7);
    pCyl(q, 0.5, 0.35, 1.2, 0x2a2a28, 0, 0, -2.9, 1.5708, 0, 0, 8);
    pbMesh(q, g, VCM);
    g.scale.setScalar(1.5);
    scene.add(g);
    return g;
  }
  function planeBeat21() {
    if (V.planeFall) { try { scene.remove(V.planeFall.g); } catch (e) { } V.planeFall = null; }
    var pp = P.g.position;
    var g = mkBiplane21();
    var T0 = 4.4;
    V.planeFall = { g: g, t: 0, sync: { T0: T0, bx: pp.x, bz: pp.z, vx: 30, vz: 21, alt: 24 } };
    g.position.set(pp.x - 130, 40, pp.z - 90);
    try { tn18('sawtooth', 120, 70, 3.6, 0.10); nz18(0.2, 3.2, 'bandpass', 700, 200, 0.18); } catch (e2) { }
    saySq('Soldado Vogt', '¡Se nos viene encima!', 1.8);
    at21(5.2, function () { saySq('Sargento Hallmann', '¡Pasa de largo! ¡Seguid avanzando!', 2.4); });
    try { feed('Cielo de Varesk · un Chaika de Volskaya arde sobre el barrio'); } catch (e3) { }
  }
  function planeUpd21(dt) {
    var pf = V.planeFall;
    if (!pf || !pf.sync) return false;
    pf.t += dt;
    var S = pf.sync, pp = P.g.position, g = pf.g;
    /* hasta poco antes del paso, la trayectoria se re-centra sobre el jugador */
    if (pf.t < S.T0 - 1.2) { S.bx += (pp.x - S.bx) * Math.min(1, dt * 3); S.bz += (pp.z - S.bz) * Math.min(1, dt * 3); }
    var k = pf.t - S.T0;
    g.position.set(S.bx + S.vx * k, S.alt - k * 2.4 + Math.max(0, -k) * 0.6, S.bz + S.vz * k);
    g.rotation.y = Math.atan2(S.vx, S.vz);
    g.rotation.z = 0.5 * Math.sin(pf.t * 3.1) + 0.2 * k;
    g.rotation.x = 0.1 * k;
    if (Math.random() < dt * 24) {
      burst(g.position.x, g.position.y, g.position.z, 0xff8020, 3, 0.5, 5);
      smoke(g.position.x, g.position.y, g.position.z, 3.4, 3.2, 0x1a1614, 1.2, 0.5);
    }
    pf.fl = (pf.fl || 0) - dt;
    if (pf.fl <= 0) { pf.fl = 0.12; flashLight(g.position.x, g.position.y, g.position.z, 4.2, 0.3, 0xff8a30); }
    if (!pf.ov && Math.abs(k) < 0.4) {
      pf.ov = 1; kick21(1.1);
      try { tn18('sawtooth', 220, 90, 1.4, 0.12); nz18(0.05, 1.6, 'lowpass', 900, 150, 0.3); } catch (e) { }
    }
    if (pf.t > 15 || g.position.y < 1.0) {
      if (g.position.y < 6 || pf.t > 15) {
        burst(g.position.x, 2, g.position.z, 0xff7a20, 22, 0.9, 12);
        try { expSnd(g.position.x, g.position.z, 1.3); } catch (e1) { }
      }
      try { scene.remove(g); } catch (e2) { }
      V.planeFall = null;
    }
    return true;
  }

  /* ---- primer rugido de dragón y sombra sobre la plaza ---- */
  function roarBeat21() {
    roar21();
    at21(1.4, function () { roar21(); kick21(0.6); });
    var pp = P.g.position;
    var sh = new T.Mesh(new T.PlaneGeometry(26, 86), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
    sh.rotation.x = -1.5708;
    scene.add(sh);
    var t0 = 0, bx = pp.x, bz = pp.z - 6;
    V.shadowStep = function (dt) {
      t0 += dt;
      var k = t0 - 3.4;
      sh.position.set(bx + k * 36, 1.3, bz);
      sh.rotation.z = -0.1;
      sh.material.opacity = 0.42 * Math.max(0, 1 - Math.abs(k) / 5.5);
      if (t0 > 9.5) { scene.remove(sh); sh.geometry.dispose(); sh.material.dispose(); V.shadowStep = null; }
    };
    if (V.dragon) V.dragon.scr = { t: 0, dur: 11, ax: pp.x - 190, az: pp.z - 20, bx: pp.x + 190, bz: pp.z - 20, y: 96, hot: false };
    saySq('Soldado Vogt', '¿Qué ha sido eso?', 1.8);
    at21(2.8, function () { saySq('Sargento Hallmann', 'Un dragón. No miréis arriba. Seguid.', 3.0); });
    try { feed('Sobre las nubes de Varesk pasa algo enorme'); } catch (e) { }
  }

  /* ---- cielos y estrellas destacadas (sólo nivel XXI) ---- */
  function starSprite21(r, g, b, size) {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.10, 'rgba(' + r + ',' + g + ',' + b + ',0.95)');
    gr.addColorStop(0.30, 'rgba(' + r + ',' + g + ',' + b + ',0.30)');
    gr.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = 'rgba(' + r + ',' + g + ',' + b + ',0.55)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(64, 6); x.lineTo(64, 122); x.moveTo(6, 64); x.lineTo(122, 64); x.stroke();
    var s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    s.scale.setScalar(size);
    return s;
  }
  function stars21() {
    if (V.stars) return;
    var g = new T.Group();
    g.renderOrder = -1;
    function dirv(az, el, d) { return new T.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).multiplyScalar(d); }
    /* una blanco-azulada junto a «Selene de Hierro» y una rojiza junto a «la Ámbar» */
    var a = starSprite21(170, 205, 255, 15); a.position.copy(dirv(2.62 + 0.34, 0.50, 268)); g.add(a);
    var b = starSprite21(255, 120, 90, 11); b.position.copy(dirv(-2.35 + 0.30, 0.70, 268)); g.add(b);
    g.visible = true; scene.add(g);
    V.stars = { g: g, a: a, b: b };
  }
  function starsUpd21() {
    var S = V.stars;
    if (!S) return;
    S.g.position.copy(cam.position);
    var tt = typeof time !== 'undefined' ? time : 0;
    S.a.material.opacity = 0.85 + 0.15 * Math.sin(tt * 2.1);
    S.b.material.opacity = 0.80 + 0.2 * Math.sin(tt * 1.6 + 1.3);
    S.g.visible = level === 21;
  }

  /* ---- Sector III: callejón de los curtidores (corre de norte a sur por x = 62) ---- */
  function curtidores21() {
    var D = {
      a1: door21('x21_a1', 57, -307.2, Math.PI / 2, 1), g1: door21('x21_g1', 57, -275.2, Math.PI / 2, 1),
      p1: door21('x21_p1', 67, -244, Math.PI / 2, -1), w1: door21('x21_w1', 57, -227.2, Math.PI / 2, 1)
    };
    for (var k in D) doorReset21(D[k]);
    V.B.doors = D;
    /* emboscada a bayoneta tras la pila de cajas (a ~2 m del paso) */
    var amb = spFoe21('rifle', 58.2, -212, 'amb', { un: true, fac: 'eis' });
    if (amb) { amb.hold = [X21 + 58.2, vfl21(58.2, -212), -212]; amb.fled = true; amb.act = 'crouchaim'; amb.bayo21 = true; amb.mcd = 0; V.B.amb = amb; }
    /* herido que sigue resistiendo, contra el muro del fondo */
    var w = spFoe21('rifle', 65.4, -197, 'wnd', { un: true, fac: 'volsk', hp: 0.4 });
    if (w) { w.hold = [X21 + 65.4, 0, -197]; w.fled = true; w.wound21 = true; V.B.wnd = w; }
  }
  function curtidoresTick21(dt, pp) {
    var D = V.B.doors, E = V.ev;
    if (!D) return;
    var px = pp.x - X21;
    if (!E.dr1 && px > 40 && px < 90 && pp.z > -322 && pp.z < -290) {
      E.dr1 = 1;
      slam21(D.a1);
      var e1 = spFoe21('rifle', 52, -307.2, 'p2d', { fac: 'eis' });
      if (e1) { e1.tgt = [X21 + 62, -306]; e1.sp = 5; }
      saySq('Soldado Vogt', '¡Se abren las puertas!', 1.8);
    }
    if (!E.dr2 && px > 40 && px < 90 && pp.z > -266 && pp.z < -236) {
      E.dr2 = 1;
      slam21(D.p1);
      var e2 = spFoe21('smg', 72, -244, 'p2d', { fac: 'volsk' });
      if (e2) { e2.tgt = [X21 + 62, -243]; e2.sp = 5; }
    }
    if (!E.gr && px > 40 && px < 90 && pp.z > -296 && pp.z < -262) {
      E.gr = 1;
      slam21(D.g1);
      var g = mkStickGren21(X21 + 55.6, 0.3, -275.2);
      var tx = pp.x - g.pos.x, tz = pp.z - g.pos.z;
      var L = Math.hypot(tx, tz) || 1;
      g.roll = { vx: 4.4 * tx / L, vz: 4.4 * tz / L, t: 0 };
      g.fuse = 3.3;
      V.B.roll = g;
    }
    if (!E.amb && V.B.amb && V.B.amb.hp > 0) {
      var a = V.B.amb, d = Math.hypot(a.g.position.x - pp.x, a.g.position.z - pp.z);
      if (d < 4.2) {
        E.amb = 1;
        a.hold = null; a.fled = false; a.unaware = false; a.active = true; a.kcd = 8;
        if (V.chargers.indexOf(a) < 0) V.chargers.push(a);
        saySq('Sargento Hallmann', '¡Bayoneta! ¡Cuerpo a cuerpo!', 2.0);
        try { tn18('square', 300, 180, 0.12, 0.06); feed('¡Emboscada a bayoneta! Cuerpo a cuerpo'); kick21(0.6); } catch (e) { }
      }
    }
    if (!E.wnd && V.B.wnd && V.B.wnd.hp > 0 && pp.z > -226) {
      E.wnd = 1;
      saySq('Cabo Stein', '¡Ese todavía respira!', 2.0);
      at21(2.6, function () { saySq('Sargento Hallmann', 'Remátalo o déjalo. Tú decides.', 2.6); });
    }
    /* el herido sigue disparando desde el suelo mientras estés cerca */
    var w = V.B.wnd;
    if (w && w.hp > 0 && w.g) {
      w.g.rotation.order = 'YXZ'; w.g.rotation.x = -1.25;
      w.g.position.y = vfl21(w.g.position.x - X21, w.g.position.z) + 0.28;
      w.cdW = (w.cdW || 2) - dt;
      var dw = Math.hypot(w.g.position.x - pp.x, w.g.position.z - pp.z);
      if (dw < 10 && w.cdW <= 0) {
        w.cdW = 2.4 + r21() * 1.2;
        w.g.rotation.y = Math.atan2(pp.x - w.g.position.x, pp.z - w.g.position.z);
        try {
          trc16(new T.Vector3(w.g.position.x, 0.5, w.g.position.z), new T.Vector3(pp.x, pp.y + 1.1, pp.z), 0xffe0a0);
          if (typeof npcShot === 'function') npcShot('pistol', w.g.position.x, w.g.position.z);
          if (r21() < 0.3) hitP(6);
        } catch (e) { }
      }
    }
  }
  function mkStickGren21(x, y, z) {
    var m;
    try { m = window.mkStickG ? mkStickG() : null; } catch (e) { m = null; }
    if (!m) m = new T.Mesh(new T.SphereGeometry(0.22, 8, 6), new T.MeshLambertMaterial({ color: 0x3a4a22, emissive: 0x331100 }));
    m.position.set(x, y, z); scene.add(m);
    var g = { m: m, pos: new T.Vector3(x, y, z), v: new T.Vector3(0, 0, 0), fuse: 3 };
    egr.push(g);
    return g;
  }
  function rollTick21(dt) {
    var g = V.B.roll;
    if (!g) return;
    if (egr.indexOf(g) < 0) { V.B.roll = null; return; }
    g.roll.t += dt;
    var f = Math.max(0.15, 1 - g.roll.t / 3.2);
    g.v.x = g.roll.vx * f; g.v.z = g.roll.vz * f;
    g.m.rotation.z += dt * 9 * f;
  }

  /* ---- vallas de cierre: zonas aún no habilitadas (erizos checos, alambre y barriles ardiendo) ---- */
  function gate21(x, z, w, ry, openPh) {
    var g = new T.Group(), q = PB();
    var n = Math.max(2, Math.round(w / (w > 40 ? 3.4 : 2.0)));
    for (var i = 0; i < n; i++) {
      var u = -w / 2 + (i + 0.5) * w / n;
      pBox(q, 0.18, 1.8, 0.18, 0x4a4a42, u, 0.9, 0, 0, 0, 0.75);
      pBox(q, 0.18, 1.8, 0.18, 0x4a4a42, u, 0.9, 0, 0, 0, -0.75);
      pBox(q, 0.18, 1.8, 0.18, 0x4a4a42, u, 0.9, 0, 0.75, 0, 0);
    }
    for (var s = 0; s < 3; s++) pBox(q, w, 0.04, 0.04, 0x2a2a26, 0, 0.5 + s * 0.45, 0.35);
    var np = Math.max(4, Math.round(w / 5));
    for (var p = 0; p <= np; p++) pBox(q, 0.1, 1.6, 0.1, 0x3a3a34, -w / 2 + p * w / np, 0.8, 0.35);
    pCyl(q, 0.32, 0.32, 0.9, 0x4a3a2a, -w / 2 - 0.9, 0.45, 0.6, 0, 0, 0, 8);
    pCyl(q, 0.32, 0.32, 0.9, 0x4a3a2a, w / 2 + 0.9, 0.45, 0.6, 0, 0, 0, 8);
    pbMesh(q, g, VCM);
    var fl = [];
    for (var f = -1; f <= 1; f += 2) {
      var c = new T.Mesh(new T.ConeGeometry(0.3, 1.1, 6), new T.MeshBasicMaterial({ color: 0xff8a30, transparent: true, opacity: 0.85, depthWrite: false }));
      c.position.set(f * (w / 2 + 0.9), 1.4, 0.6); g.add(c); fl.push(c);
    }
    g.position.set(X21 + x, vfl21(x, z), z);
    g.rotation.y = ry;
    V.g.add(g);
    var sw = Math.abs(Math.sin(ry)) > 0.5;
    var ob = { x: X21 + x, z: z, hw: sw ? 1.8 : w / 2 + 1, hd: sw ? w / 2 + 1 : 1.8, h: 3.0, y0: 0 };
    V.gates.push({ g: g, ob: ob, openPh: openPh, fl: fl, on: false });
  }
  /* [x, z, largo, giro, fase en que se abre]: datos estáticos para que la flora y los módulos externos sepan por dónde pasan las vallas */
  var GATEDEF21 = (function () {
    var H = Math.PI / 2;
    return [
      /* cierre del este de la plaza (x = 15): sólo se abre al llegar a los Curtidores */
      [15, -463, 138, H, 2], [15, -300, 11, H, 2], [15, -261, 6, H, 2], [15, -244.5, 4, H, 2], [15, -223, 12, H, 2], [15, -181, 44, H, 2],
      /* Almacenes: bocas del callejón, extremo oeste de la calle y ribera */
      [54, -148, 33, 0, 3], [-67, -132, 80, H, 3], [103, -165, 36, 0, 3],
      /* puentes del canal (la orilla este sólo se abre en el acto V) */
      [142, -150, 11, H, 4], [142, -250, 6, H, 4], [142, -385, 12, H, 4],
      /* salida de la estación hacia la fortaleza (x = 335) */
      [335, -489, 86, H, 5], [335, -385, 98, H, 5], [335, -150, 52, H, 5], [335, -249, 98, H, 5], [335, -330, 12, H, 5], [335, -440, 12, H, 5],
      /* fortaleza -> carretera (z = -290) */
      [392, -290, 114, 0, 6], [505, -290, 80, 0, 6], [457, -290, 16, 0, 6],
      /* carretera -> último muelle (z = -250) */
      [387, -250, 105, 0, 7], [500, -250, 91, 0, 7], [447, -250, 14, 0, 7]
    ];
  })();
  function gates21() {
    V.gates = [];
    for (var gi = 0; gi < GATEDEF21.length; gi++) { var gd = GATEDEF21[gi]; gate21(gd[0], gd[1], gd[2], gd[3], gd[4]); }
  }
  function applyGates21(ph) {
    for (var i = 0; i < V.gates.length; i++) {
      var g = V.gates[i], close = ph < g.openPh;
      g.g.visible = close;
      var idx = obstB.indexOf(g.ob);
      if (close && idx < 0) obstB.push(g.ob);
      if (!close && idx >= 0) obstB.splice(idx, 1);
    }
    try { if (typeof NV !== 'undefined') NV.sig = ''; } catch (e) { }
  }
  function gatesTick21(dt) {
    var t = typeof time !== 'undefined' ? time : 0;
    for (var i = 0; i < V.gates.length; i++) {
      var g = V.gates[i];
      if (!g.g.visible) continue;
      for (var k = 0; k < g.fl.length; k++) { g.fl[k].scale.set(1 + Math.sin(t * 11 + k) * 0.18, 1 + Math.sin(t * 7 + k * 2) * 0.3, 1); }
    }
  }

  /* ---- patio tapiado entre dos almacenes: el blindado lo derriba (destrucción con guion) ---- */
  function yardWall21() {
    var panels = [], xs = [];
    V.B.wall = { panels: panels, state: 0, rubble: null, mound: null, marker: null };
    var q0 = PB();
    for (var i = 0; i < 7; i++) {
      var xc = -14 + 4 * i, q = PB();
      pBox(q, 3.96, 4.4, 0.6, 0x8a5a46, 0, 2.2, 0);
      pBox(q, 4.1, 0.3, 0.8, 0x6a4634, 0, 4.4, 0);
      pBox(q, 4.0, 0.5, 0.7, 0x5a3a2a, 0, 0.25, 0);
      pBox(q, 0.5, 4.0, 0.3, 0x7a4a36, -1.9, 2.0, 0.4);
      var geo = pbGeo(q);
      try { triUV17(geo, TILE21.bk); } catch (e) { }
      var m = new T.Mesh(geo, material21('bk'));
      m.position.set(X21 + xc, 0, -138.4);
      V.g.add(m);
      var ob = ob21(xc, -138.4, 2.0, 0.4, 4.4);
      panels.push({ m: m, ob: ob, xc: xc, i: i, fall: 0 });
    }
    /* cerca del fondo y contenido del patio */
    mt21('wd', function () {
      bx21(28, 2.2, 0.3, 0x5a4a38, -2, 1.1, -160.4, 0, 0, 0, 'c');
    });
    ob21(-2, -160.4, 14, 0.4, 2.2);
    crate21(-12, -152, 5, 0x4a5a3a); crate21(4, -154, 4, 0x5a4a32); drum21(-4, -148, 5);
  }
  function wallReset21() {
    var W = V.B.wall;
    if (!W) return;
    for (var i = 0; i < W.panels.length; i++) {
      var p = W.panels[i];
      p.m.visible = true; p.m.rotation.set(0, 0, 0); p.m.position.set(X21 + p.xc, 0, -138.4);
      if (obstB.indexOf(p.ob) < 0) obstB.push(p.ob);
      p.fall = 0;
    }
    if (W.rubble) { try { V.g.remove(W.rubble); } catch (e) { } W.rubble = null; }
    if (W.mound) { var k = MOUND21.indexOf(W.mound); if (k >= 0) MOUND21.splice(k, 1); W.mound = null; }
    W.state = 0;
    try { if (typeof NV !== 'undefined') NV.sig = ''; } catch (e2) { }
  }
  function wallCollapse21() {
    var W = V.B.wall;
    if (!W || W.state) return;
    W.state = 1;
    var tank = V.tank;
    var from = tank && tank.g ? tank.g.position.clone().setY(2.3) : new T.Vector3(X21 + 30, 2.3, -127);
    var tgt = new T.Vector3(X21 - 2, 2.2, -138.4);
    try { if (window.AUDIO_VGAI && AUDIO_VGAI.playTankShot) AUDIO_VGAI.playTankShot(from.x, from.z); } catch (e) { }
    try { burst(from.x, from.y, from.z, 0xffd080, 10, 0.3, 8); smoke(from.x, from.y, from.z, 4, 2.4, 0x888888, 0.5, 0.5); } catch (e1) { }
    /* proyectil visible */
    var sh = new T.Mesh(new T.SphereGeometry(0.25, 6, 5), new T.MeshBasicMaterial({ color: 0xffd890 }));
    sh.position.copy(from); scene.add(sh);
    tween21(0.55, function (k) {
      sh.position.lerpVectors(from, tgt, k);
      try { if (k > 0.05) trc16(sh.position.clone().addScaledVector(from.clone().sub(tgt).normalize(), 3), sh.position, 0xffe0a0); } catch (e) { }
    }, function () {
      scene.remove(sh);
      /* impacto */
      kick21(2.4);
      try {
        expSnd(tgt.x, tgt.z, 1.5);
        burst(tgt.x, 2.4, tgt.z, 0xff9a40, 26, 0.8, 12);
        burst(tgt.x, 2.0, tgt.z - 2, 0x7a5a3a, 40, 1.4, 9);
        flashLight(tgt.x, 4, tgt.z, 7, 0.5, 0xffb060);
        for (var d = 0; d < 6; d++) smoke(tgt.x + (r21() - 0.5) * 12, 1.4 + r21() * 3, tgt.z - 1 - r21() * 4, 9 + r21() * 4, 7, 0xa89a80, 0.6 + r21(), 0.55);
        tn18('sawtooth', 90, 40, 1.2, 0.14);
      } catch (e) { }
      var W2 = V.B.wall;
      for (var i = 0; i < W2.panels.length; i++) {
        var p = W2.panels[i];
        if (i < 2 || i > 4) continue;
        var idx = obstB.indexOf(p.ob); if (idx >= 0) obstB.splice(idx, 1);
        p.fall = 1;
        (function (pp, delay) {
          at21(delay, function () {
            tween21(0.8, function (k) { pp.m.rotation.x = -1.45 * k * k; pp.m.position.y = -0.6 * k; }, function () {
              pp.m.visible = false;
            });
          });
        })(p, 0.05 * i);
      }
      try { if (typeof NV !== 'undefined') NV.sig = ''; } catch (e2) { }
      /* escombros: un montón transitable y bloques sueltos */
      at21(0.9, function () {
        var q = PB();
        for (var k = 0; k < 26; k++) {
          pBox(q, 0.5 + r21() * 1.2, 0.3 + r21() * 0.7, 0.5 + r21() * 1.0, [0x8a5a46, 0x6a4634, 0x7a7468, 0x5a3a2a][k % 4],
            -3.8 + r21() * 7.8, 0.25 + r21() * 0.5, -141 + r21() * 8, r21() * 0.5, r21() * 3, r21() * 0.5);
        }
        var mesh = pbMesh(q, null, VCM);
        mesh.position.set(X21, 0, 0);
        V.g.add(mesh);
        V.B.wall.rubble = mesh;
        mound21(-2, -139.5, 6.5, 0.9);
        V.B.wall.mound = MOUND21[MOUND21.length - 1];
        dust21(X21 - 2, 1, -139, 4, 9);
        try { decalAt30('scorch', X21 - 2, -139, 7); } catch (e3) { }
        /* granadas en el patio recién abierto */
        var mk = marker21(-2, -150, '[E] Cajas de granadas del patio', 3.4, function () {
          try { P.grenades = Math.min(8, P.grenades + 4); feed('★ +4 granadas del patio'); tn18('square', 500, 480, 0.08, 0.04); } catch (e) { }
        }, { dur: 0.8, color: 0x9ad06a });
        V.B.wall.marker = mk;
        var a = spFoe21('rifle', -6, -150, 'yard', { fac: 'eis' }), b = spFoe21('smg', 4, -152, 'yard', { fac: 'volsk' });
        if (a) { a.tgt = [X21 - 2, -134]; a.sp = 4.8; } if (b) { b.tgt = [X21 + 2, -134]; b.sp = 4.8; }
      });
      saySq('Sargento Hallmann', '¡Se ha abierto un paso por la nave! ¡Aprovechadlo!', 3.0);
    });
    saySq('Ametrallador Brauer', '¡Está disparando contra el muro!', 2.2);
  }

  /* ---- depósito de combustible vivo (Fortaleza) ---- */
  function fuelLive21(x, z, r, h) {
    var y = vfl21(x, z), g = new T.Group(), q = PB();
    pCyl(q, r, r, h, 0x6a6a62, 0, h / 2, 0, 0, 0, 0, 14);
    pa(q, gSph(r, 12, 6), 0x6a6a62, 0, h, 0, 0, 0, 0, 1, 0.35, 1);
    pCyl(q, r + 0.12, r + 0.12, 0.3, 0x4a4a44, 0, h * 0.6, 0, 0, 0, 0, 14);
    for (var i = 0; i < 8; i++) { var a = i / 8 * 6.283; pBox(q, 0.1, h, 0.1, 0x4a4a44, Math.cos(a) * r, h / 2, Math.sin(a) * r); }
    pBox(q, 0.08, h, 0.7, 0x3a3a34, r + 0.1, h / 2, 0);
    pCyl(q, 0.18, 0.18, 1.2, 0x8a6a3a, 0, h + 0.3, r * 0.5, 0, 0, 0, 8);
    pbMesh(q, g, VCM);
    g.position.set(X21 + x, y, z);
    V.g.add(g);
    V.B.fuel = { g: g, ob: ob21(x, z, r, r, h * 0.9), x: x, z: z, r: r, h: h, boom: 0 };
    cv21(x + r * 0.8, z, r * 0.8);
  }
  function fuelExplode21() {
    var F = V.B.fuel;
    if (!F || F.boom) return;
    F.boom = 1;
    var p = tf21('s6', 58, -740), x = p[0], z = p[1];
    V.B.fuelW = [x, z];
    try { tn18('sine', 1500, 380, 1.1, 0.07); } catch (e) { }
    saySq('Sargento Hallmann', '¡Han alcanzado el depósito! ¡Cubríos!', 2.6);
    at21(1.1, function () {
      F.g.visible = false;
      var i = obstB.indexOf(F.ob); if (i >= 0) obstB.splice(i, 1);
      glow21(0xff8a30, 1.0, 5.5);
      kick21(2.6);
      try {
        expSnd(X21 + x, z, 2.4); snd12boom(X21 + x, z, 1.4);
        flashLight(X21 + x, 14, z, 9, 1.6, 0xff9a40);
        burst(X21 + x, 3, z, 0xff7a20, 40, 1.2, 18);
        burst(X21 + x, 8, z, 0xffc060, 24, 1.0, 14);
        burst(X21 + x, 14, z, 0x4a3a2a, 18, 1.6, 8);
        for (var k = 0; k < 8; k++) smoke(X21 + x + (r21() - 0.5) * 4, 4 + k * 3.2, z + (r21() - 0.5) * 4, 11, 9, 0x1a1816, 3.2, 0.7);
        decalAt30('scorch', X21 + x, z, 11);
        mkFire(X21 + x, z, 3.4, 0, 0);
      } catch (e2) { }
      V.B.fireCol = { x: x, z: z, t: 0 };
      var cone = new T.Mesh(new T.CylinderGeometry(2.2, 5.2, 30, 12, 1, true), new T.MeshBasicMaterial({ color: 0xff7a20, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
      cone.position.set(X21 + x, 15, z); V.g.add(cone); V.B.fireCone = cone;
      hurtNear21(X21 + x, z, 15, 320, 38);
      /* restos ennegrecidos: la base sigue ardiendo */
      var q = PB();
      pCyl(q, 4.6, 4.8, 1.0, 0x1a1816, 0, 0.5, 0, 0, 0, 0, 12);
      pBox(q, 1.2, 2.2, 0.4, 0x2a2824, 2.5, 1.0, -1.2, 0.3, 0.4, 0.2);
      var st = pbMesh(q, null, VCM); st.position.set(X21 + x, 0, z); V.g.add(st); V.B.fuelStump = st;
      ob21(x, z, 4.4, 4.4, 1.0);
    });
    at21(3.0, function () { saySq('Cabo Stein', '¡Qué calor! ¡Seguid en posición!', 2.4); });
  }
  function fuelTick21(dt) {
    var C = V.B.fireCol;
    if (!C) return;
    C.t += dt;
    if (V.B.fireCone) {
      var kc = Math.max(0, 1 - C.t / 26);
      V.B.fireCone.material.opacity = 0.5 * kc * (0.8 + 0.2 * Math.sin(C.t * 17));
      V.B.fireCone.scale.set(1 + 0.12 * Math.sin(C.t * 9), 0.5 + 0.5 * kc, 1 + 0.12 * Math.cos(C.t * 11));
    }
    if (C.t > 26) { V.B.fireCol = null; if (V.B.fireCone) { try { V.g.remove(V.B.fireCone); } catch (e) { } V.B.fireCone = null; } return; }
    C.e = (C.e || 0) - dt;
    if (C.e <= 0) {
      C.e = 0.11;
      var k = Math.max(0.15, 1 - C.t / 26);
      try {
        burst(X21 + C.x + (r21() - 0.5) * 5, 2 + r21() * 24 * k, C.z + (r21() - 0.5) * 5, 0xff8a30, 3, 0.6, 8);
        if (r21() < 0.5) smoke(X21 + C.x + (r21() - 0.5) * 3, 6 + r21() * 10, C.z + (r21() - 0.5) * 3, 9, 6, 0x1a1816, 3.0, 0.6);
        if (C.t < 9 && r21() < 0.22) flashLight(X21 + C.x, 8, C.z, 4.5 * k, 0.4, 0xff8a40);
      } catch (e) { }
    }
  }

  /* ---- Sector V: zepelín de Eisenmark entre los edificios, dracos de escolta y antiaéreos de Veyrn ---- */
  function zepBeat21() {
    if (!V.zep) zep21();
    var z = V.zep, pp = P.g.position;
    z.scr = { t: 0, dur: 46, ax: pp.x - X21 - 230, az: pp.z - 190, bx: pp.x - X21 + 230, bz: pp.z - 330, ay: 54, by: 70 };
    z.g.visible = true;
    V.dracos = [];
    for (var i = 0; i < 3; i++) { var d = dragon21(0.26); d.visible = true; V.dracos.push({ g: d, k: i }); }
    radio21('Aquí Cuervo 3. Zepelín de Eisenmark sobre la estación, con dracos de escolta.', 4.6);
    at21(4.8, function () { saySq('Radiotelegrafista Merten', '¡Los antiaéreos de Veyrn abren fuego!', 2.6); V.B.aa = { t: 0, until: V.T + 26 }; });
    at21(10, function () { saySq('Sargento Hallmann', 'No os paréis. Que se encarguen los de arriba.', 3.0); });
    at21(14, function () {
      if (V.dragon) {
        var q = P.g.position;
        V.dragon.scr = { t: 0, dur: 13, ax: q.x - X21 + 220, az: q.z - 90, bx: q.x - X21 - 220, bz: q.z - 40, y: 48, hot: true };
        roar21();
        try { feed('Un dragón cruza la estación, iluminado por los incendios'); } catch (e) { }
      }
    });
    try { feed('Cielo de Varesk · zepelín de Eisenmark sobre la estación'); } catch (e2) { }
  }
  function zepUpd21(dt) {
    var z = V.zep;
    if (!z || !z.scr) return false;
    var S = z.scr;
    S.t += dt;
    var k = Math.min(1, S.t / S.dur);
    var x = S.ax + (S.bx - S.ax) * k, zz = S.az + (S.bz - S.az) * k, y = S.ay + (S.by - S.ay) * k + Math.sin(S.t * 0.4) * 1.5;
    z.g.position.set(X21 + x, y, zz);
    z.g.rotation.y = Math.atan2(S.bx - S.ax, S.bz - S.az);
    z.g.rotation.z = Math.sin(S.t * 0.5) * 0.03;
    if (V.dracos) {
      for (var i = 0; i < V.dracos.length; i++) {
        var D = V.dracos[i], a = S.t * (0.9 + i * 0.12) + i * 2.1;
        D.g.position.set(X21 + x + Math.sin(a) * (34 + i * 12) - 60, y - 14 + Math.sin(a * 1.3) * 8 + i * 3, zz + Math.cos(a) * (26 + i * 10));
        D.g.rotation.y = z.g.rotation.y + Math.sin(a) * 0.5;
        D.g.rotation.z = Math.sin(S.t * 5 + i) * 0.25;
      }
    }
    if (V.B.aa && V.T < V.B.aa.until) {
      V.B.aa.t -= dt;
      if (V.B.aa.t <= 0) {
        V.B.aa.t = 0.1 + r21() * 0.12;
        var gx = [-10, 40, 100, 170][(r21() * 4) | 0], gz = [-300, -360, -420][(r21() * 3) | 0];
        var o = new T.Vector3(X21 + 190 + gx * 0.4, 2, gz), tg = new T.Vector3(z.g.position.x + (r21() - 0.5) * 60, z.g.position.y - 6, z.g.position.z + (r21() - 0.5) * 40);
        var dir = tg.clone().sub(o).normalize();
        try {
          trc16(o, o.clone().addScaledVector(dir, 90), 0xffe0a0);
          if (r21() < 0.3) { burst(tg.x, tg.y, tg.z, 0xffc060, 3, 0.2, 5); flashLight(tg.x, tg.y, tg.z, 2.6, 0.2, 0xffc070); }
          if (r21() < 0.2) tn18('square', 900, 300, 0.07, 0.03);
        } catch (e) { }
      }
    }
    if (S.t >= S.dur) {
      z.scr = null;
      if (V.dracos) { for (var j = 0; j < V.dracos.length; j++) { try { scene.remove(V.dracos[j].g); } catch (e) { } } V.dracos = null; }
    }
    return true;
  }

  /* ---- barks: frases de 2 a 5 palabras entre disparos, sin repetir, con personalidad ---- */
  /*BARKS21*/
  var BARK21 = {
    sgt: ['Sargento Hallmann', ['Otra vez lo mismo.', 'Seguid avanzando.', 'Sin prisa. Sin ruido.', 'Ya hemos visto peor.', 'Mantened el intervalo.', 'Cubríos y avanzad.', 'Respirad. Y disparad.', 'Esto acabará pronto.', 'No gastéis munición.', 'Uno a uno.']],
    nerv: ['Soldado Vogt', ['¡Dios, qué cerca!', '¡Me van a matar!', '¡Están por todas partes!', '¡No veo nada!', '¿Cuántos son?', '¡Sargento, sargento!', '¡Que alguien dispare!', '¡Me tiemblan las manos!', '¡Han fallado por poco!', '¡Quiero volver a casa!']],
    mg: ['Ametrallador Brauer', ['Me quedan dos cintas.', 'Cinta casi vacía.', '¡Necesito munición!', 'Cambio de cinta.', 'Cañón al rojo.', 'Ráfagas cortas, ahorro cinta.', 'Dos cintas, no más.', 'Gasto cinta tras cinta.', 'Pesa menos sin balas.', 'Cuento mis balas.']],
    med: ['Sanitario Lenk', ['Otro más al suelo.', 'No los dejo morir.', 'Vendas, siempre vendas.', '¿Estás herido?', 'Quedaos cerca de mí.', 'Aguanta, ya voy.']],
    rad: ['Radiotelegrafista Merten', ['Cuervo 3, ¿me recibe?', 'Línea inestable, insisto.', 'Sin contacto con la batería.', 'Sigo en frecuencia.', 'Canal ocupado, reintento.', 'Aquí Cuervo, cambio.', 'Sin respuesta. Insisto.']]
  };
  /*FIN-BARKS21*/
  function bark21(kind) {
    var B = V.bk, P0 = BARK21[kind];
    if (!B || !P0) return false;
    var used = B.used[kind] || (B.used[kind] = {}), pool = [];
    for (var i = 0; i < P0[1].length; i++) if (!used[i]) pool.push(i);
    if (!pool.length) return false;
    var pick = pool[(Math.random() * pool.length) | 0];
    used[pick] = 1;
    B.last = V.T;
    try { say(P0[0] + ': «' + P0[1][pick] + '»', 1.9); } catch (e) { }
    return true;
  }
  function barkTick21(dt) {
    var B = V.bk;
    if (!B) return;
    var pp = P.g.position, near = 0;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e && e.hp > 0 && e.g && !e.unaware && Math.hypot(e.g.position.x - pp.x, e.g.position.z - pp.z) < 38) near++;
    }
    B.cd -= dt * (near ? 1 : 0.35);
    var killsNow = V.kills, lostNow = V.lost;
    if (killsNow > B.k) { B.k = killsNow; if (killsNow % 3 === 0 && V.T - B.last > 3.5) { bark21(Math.random() < 0.5 ? 'nerv' : 'sgt'); B.cd = 5 + Math.random() * 3; return; } }
    if (lostNow > B.l) { B.l = lostNow; bark21('med'); B.cd = 6; return; }
    if (B.cd > 0 || V.T - B.last < 4) return;
    B.cd = 6 + Math.random() * 5;
    var r = Math.random(), kind;
    if (!near) kind = r < 0.5 ? 'rad' : 'sgt';
    else kind = r < 0.3 ? 'sgt' : r < 0.55 ? 'nerv' : r < 0.85 ? 'mg' : 'rad';
    if (!bark21(kind)) bark21('sgt');
  }

  /* ---- granadas enemigas: aviso claro, aliados a cobertura (alguno no llega) ---- */
  var GSHOUT21 = [['Cabo Stein', '¡Granada!'], ['Soldado Vogt', '¡Granada, al suelo!'], ['Ametrallador Brauer', '¡Granada! ¡Cubríos!']];
  function warnGrenade21(g, lx, lz) {
    var pp = P.g.position;
    var rel = Math.atan2(lx - pp.x, lz - pp.z), yw = typeof yaw !== 'undefined' ? yaw : 0;
    var a = rel - (Math.PI + yw);
    a = Math.atan2(Math.sin(a), Math.cos(a));
    var dirTxt = Math.abs(a) < 0.7 ? 'al frente' : Math.abs(a) > 2.3 ? 'a tu espalda' : (a > 0 ? 'a la izquierda' : 'a la derecha');
    try {
      feed('⚠ ¡GRANADA ENEMIGA! ' + dirTxt);
      var ok = sfx21('g_pin', pp.x, pp.z, 1);
      at21(0.2, function () { if (!sfx21('ld_metal', lx, lz, 1)) { try { tn18('triangle', 3400, 2200, 0.12, 0.07); tn18('square', 5200, 3000, 0.05, 0.03); } catch (e) { } } });
      if (!ok) tn18('triangle', 3600, 2400, 0.1, 0.06);
      kick21(0.25);
    } catch (e) { }
    var sh = GSHOUT21[V.gShout++ % GSHOUT21.length];
    saySq(sh[0], sh[1], 1.6);
    var close = [];
    for (var i = 0; i < V.sq.length; i++) {
      var n = V.sq[i];
      if (!n || n.down17 || n.dead17 || !n.g.visible) continue;
      var d = Math.hypot(n.g.position.x - lx, n.g.position.z - lz);
      if (d < 11) close.push([d, n]);
    }
    close.sort(function (a, b) { return a[0] - b[0]; });
    var unlucky = close.length >= 2 && Math.random() < 0.45 ? close[0][1] : null;
    for (var j = 0; j < close.length; j++) {
      var m = close[j][1];
      if (m === unlucky) { m.dive21 = V.T + 0.9; m.unlucky21 = true; continue; }
      var ux = m.g.position.x - lx, uz = m.g.position.z - lz, l = Math.hypot(ux, uz) || 1;
      m.tgt = [m.g.position.x + ux / l * 8, m.g.position.z + uz / l * 8];
      m.sp = 6.4; m.dive21 = V.T + 2.6;
    }
    V.gTrack.push({ g: g, lx: lx, lz: lz });
  }
  function grenTick21(dt) {
    if (typeof egr === 'undefined') return;
    var pp = P.g.position, i;
    for (i = 0; i < egr.length; i++) {
      var g = egr[i];
      if (g.w21) continue;
      g.w21 = 1;
      var lx = g.pos.x + g.v.x * g.fuse, lz = g.pos.z + g.v.z * g.fuse;
      if (g.roll) { lx = g.pos.x + g.roll.vx * 2.0; lz = g.pos.z + g.roll.vz * 2.0; }
      var dl = Math.hypot(lx - pp.x, lz - pp.z);
      if (dl < 26 || Math.hypot(g.pos.x - pp.x, g.pos.z - pp.z) < 34) warnGrenade21(g, lx, lz);
    }
    for (i = V.gTrack.length - 1; i >= 0; i--) {
      var T2 = V.gTrack[i];
      if (egr.indexOf(T2.g) >= 0) continue;
      var q = T2.g.pos;
      V.gTrack.splice(i, 1);
      for (var j = 0; j < V.sq.length; j++) {
        var n = V.sq[j];
        if (!n || n.down17 || n.dead17 || !n.g.visible) continue;
        var d = Math.hypot(n.g.position.x - q.x, n.g.position.z - q.z);
        if (n.unlucky21 && d < 6.5) { n.unlucky21 = false; hurtAlly21(n, 400); }
        else if (d < 3.4 && !(n.dive21 && n.dive21 > V.T - 0.6)) hurtAlly21(n, 200);
        else if (d < 6) hurtAlly21(n, 24);
        n.unlucky21 = false;
      }
    }
  }

  /* ---- morteros: máximo 3 pedidos en toda la misión, demora variable, a veces «saturada» ---- */
  function mortarTarget21() {
    var pp = P.g.position, sx = 0, sz = 0, n = 0;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.hp <= 0 || !e.g) continue;
      var d = Math.hypot(e.g.position.x - pp.x, e.g.position.z - pp.z);
      if (d > 14 && d < 85) { sx += e.g.position.x; sz += e.g.position.z; n++; }
    }
    if (n) return [sx / n - X21, sz / n];
    var f = V.ph === 5 ? tf21('s6', 10, -784) : tf21('s7', 72, -898);
    return f;
  }
  function mortarRequest21() {
    if (V.mortarAsk >= V.mortarMax) {
      radio21('Batería de morteros: sin munición para más fuego.', 3.4);
      return false;
    }
    if (V.mortarCd > 0) {
      try { say('La batería recarga. Espera ' + Math.ceil(V.mortarCd) + ' s.', 2.4); } catch (e) { }
      return false;
    }
    if (!V.lastSat && Math.random() < 0.32) {
      V.lastSat = 1; V.mortarCd = 12;
      radio21('Batería saturada. Reintentad en unos segundos.', 3.4);
      try { feed('Morteros: batería saturada · el pedido no se descuenta'); } catch (e) { }
      return false;
    }
    V.lastSat = 0;
    var t = mortarTarget21(), delay = 8 + Math.random() * 7;
    for (var i = 0; i < 3; i++) {
      shell21(X21 + t[0] + (Math.random() - 0.5) * 16, t[1] + (Math.random() - 0.5) * 16, 4.2 + Math.random() * 1.6, delay + i * (1.4 + Math.random() * 1.2));
    }
    V.mortarAsk++; V.mortarUsed++; V.mortarCd = 40;
    radio21('Batería de morteros: recibido. Tres proyectiles en camino. Corregid el tiro.', 5.2);
    try { feed('★ Apoyo de morteros · impacto en ~' + Math.round(delay) + ' s · quedan ' + (V.mortarMax - V.mortarAsk) + ' de ' + V.mortarMax); } catch (e2) { }
    try { if (typeof score !== 'undefined') score += 250; } catch (e3) { }
    return true;
  }
  function mortarMarker21(x, z, label) {
    var w = marker21(x, z, label, 3.8, function () {
      mortarRequest21();
      w.done = false;
      if (w.mesh) w.mesh.visible = true;
    }, { dur: 0, color: 0xff9a50 });
    return w;
  }

  /* ==========================================================================
     12. CARGA DE ACTOS (mapa en red: cada acto tiene zonas de entrada y salida)
     ========================================================================== */
  function S6p(x, z) { return tf21('s6', x, z); }
  function S7p(x, z) { return tf21('s7', x, z); }
  function foes21(list, tag, o) {
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      spFoe21(f[0], f[1], f[2], tag, o);
    }
  }
  function nestAt21(x, z, y, fx, fz, tag) { return mgNests21(x, z, y, Math.atan2(-fx, -fz), tag); }

  function beatsReset21() {
    V.sched.length = 0; V.tw.length = 0;
    clearExtras21();
    V.gTrack.length = 0;
    V.B.roll = null; V.B.amb = null; V.B.wnd = null; V.B.doors = null; V.B.extra7 = null;
    V.dracos = null;
    if (V.zep) V.zep.scr = null;
    if (V.dragon) V.dragon.scr = null;
    if (V.planeFall) { try { scene.remove(V.planeFall.g); } catch (e) { } V.planeFall = null; }
    if (V.shadowStep) { V.shadowStep = null; }
    wallReset21();
    glowKill21();
    var F = V.B.fuel;
    if (F && F.boom) {
      F.boom = 0; F.g.visible = true;
      if (obstB.indexOf(F.ob) < 0) obstB.push(F.ob);
      if (V.B.fuelStump) { try { V.g.remove(V.B.fuelStump); } catch (e2) { } V.B.fuelStump = null; }
    }
    V.B.fireCol = null; V.B.aa = null;
    if (V.B.fireCone) { try { V.g.remove(V.B.fireCone); } catch (e4) { } V.B.fireCone = null; }
    if (typeof egr !== 'undefined') { for (var g = egr.length - 1; g >= 0; g--) { try { scene.remove(egr[g].m); } catch (e3) { } } egr.length = 0; }
  }

  function load21(ph, isCheckpoint) {
    load21b(ph, isCheckpoint);
    ext21('load', V.ph, isCheckpoint);
  }
  function load21b(ph, isCheckpoint) {
    ph = Math.max(0, Math.min(AT21.length - 1, ph | 0));
    V.ph = ph;
    V.cpPh = ph;
    V.T = 0;
    V.st = 0;
    V.ev = {};
    V.holdT = 0;
    clearField21();
    beatsReset21();
    V.chargers = [];
    applyGates21(ph);
    V.bk = { used: {}, last: -9, cd: 7, k: V.kills, l: V.lost };

    if (isCheckpoint) {
      var cp = K21.cps[ph] || K21.spawn;
      camTo21(cp[0], cp[1]);
      for (var i = 0; i < V.sq.length; i++) {
        var n = V.sq[i];
        if (!n || !n.g) continue;
        n.g.position.set(X21 + cp[0] + (i - 2) * 2.6, vfl21(cp[0], cp[1]) + 0.1, cp[1] + 6.0);
        n.on = true; n.g.visible = true; n.hp = Math.max(n.hp, 65); n.down17 = 0; n.dead17 = 0; n.lock = false; n.g.rotation.x = 0; n.dive21 = 0;
      }
    }
    try { localStorage.setItem('doslunas21cp', String(Math.max(ph, +(localStorage.getItem('doslunas21cp') || 0)))); } catch (e) { }

    if (ph === 0) {
      obj21('I · Sobrevivid al bombardeo · cruzad el barrio hasta la Plaza de la Aduana', -165, -258);
      foes21([['rifle', -380, -190], ['smg', -352, -250], ['gren', -300, -190], ['rifle', -290, -232], ['rifle', -340, -300], ['smg', -250, -258]], 'p0');
      nestAt21(-318, -252, undefined, -1, 0, 'mg0');
      openingBeat21();
      at21(5, function () { saySq('Sanitario Lenk', '¡Hallmann! ¡Tenemos dos heridos en la casa de la esquina!', 3.4); });
      at21(9, function () { saySq('Soldado Vogt', '¡No pienso entrar ahí! ¡Hay tiradores en las ventanas!', 3.2); });
      at21(13, function () { saySq('Sargento Hallmann', 'Somos lo que queda de la Segunda Compañía. El batallón ya embarca. Si no llegamos al último muelle, nos quedamos aquí.', 5.6); });
      at21(20, function () { saySq('Cabo Stein', 'Marina de Veyrn hasta el final, sargento. Usted marque el camino.', 3.4); });
    } else if (ph === 1) {
      obj21('II · Recuperad el puesto de radio de la Aduana y neutralizad la ametralladora', -75, -345);
      foes21([['rifle', -100, -296], ['rifle', -60, -290], ['smg', -30, -262], ['rifle', -122, -224], ['gren', -70, -216], ['rifle', -45, -322], ['officer', -92, -318], ['rifle', -140, -300]], 'p1');
      nestAt21(7.2, -288, 7.5, -1, 0, 'mg1');
      radioSet21(-75, -342.7, Math.PI);
      marker21(-75, -344.9, '[E] Recuperar el puesto de radio de la Aduana', 3.4, function () {
        V.radioDone = 1; radioSetOn21();
        try { if (typeof score !== 'undefined') score += 400; } catch (e) { }
        try { feed('★ Radio de campaña recuperada'); } catch (e) { }
        radio21('Aquí Cuervo 3 a rezagados de marina. El último convoy sale del muelle al ponerse la Ámbar. La marina de Eisenmark desembarca en los muelles y los blindados de Volskaya entran por la estación. No podremos esperaros.', 7.0);
        saySq('Radiotelegrafista Merten', '¡Lo ha oído, sargento! ¡Cuando se ponga la luna pequeña se van sin nosotros!', 4.0);
      }, { dur: 2.2, color: 0x7ad0f0 });
      saySq('Sargento Hallmann', '¡Aduana! La ametralladora de Volskaya domina la plaza desde el balcón. ¡O la buscamos por dentro o no pasamos!', 4.2);
    } else if (ph === 2) {
      obj21('III · Atravesad el Callejón de los Curtidores hasta su extremo sur', 62, -182);
      foes21([['smg', 62, -292], ['gren', 64, -268], ['rifle', 60, -252], ['gren', 62, -236], ['smg', 60, -205]], 'p2');
      addChargers21([[70, -262], [56, -228]]);
      curtidores21();
      saySq('Sargento Hallmann', '¡Callejón! Distancias de tres metros. ¡Bayoneta y granada, nada de mirar a lo lejos!', 4.2);
      saySq('Cabo Stein', '¡No disparéis hasta verlos! ¡Rebotes por todos lados!', 3.0);
    } else if (ph === 3) {
      obj21('IV · Conseguid el Panzerfaust y destruid el blindado de la calle', 73, -118);
      foes21([['rifle', -40, -125], ['smg', -10, -131], ['rifle', 14, -120], ['gren', 36, -134], ['rifle', -62, -124], ['officer', -28, -133], ['smg', 96, -121]], 'p3');
      marker21(73, -118, '[E] Coger Panzerfaust (depósito de municiones)', 3.2, function () {
        try { P.pzf = 2; P.pzfOn = true; } catch (e) { }
        try { say('Panzerfaust al hombro. FUEGO para disparar · Q para guardarlo.', 3.6); } catch (e2) { }
        try { tn18('square', 500, 480, 0.08, 0.04); } catch (e3) { }
        try { feed('★ Panzerfaust recogido · apuntad al blindado'); } catch (e4) { }
      }, { dur: 1.2, color: 0x9ad06a });
      spawnTank21(8, -127, 1.5708, 'sokol');
      saySq('Ametrallador Brauer', '¡Blindado en la calle de los almacenes! ¡No tengo nada que le haga cosquillas!', 3.6);
    } else if (ph === 4) {
      obj21('V · Cruzad la Estación Ferroportuaria hasta la salida este', 285, -332);
      foes21([['rifle', 200, -250], ['smg', 232, -292], ['rifle', 255, -312], ['gren', 215, -342], ['rifle', 280, -292], ['smg', 245, -382], ['rifle', 215, -412], ['gren', 280, -412], ['officer', 250, -352]], 'p4');
      nestAt21(165, -347, 9.4, 1, 0, 'mg4');
      spawnTank21(285, -300, Math.PI, 'volskM');
      saySq('Sargento Hallmann', '¡Playa de vías! ¡Vamos a cruzar por el andén, no por el descampado!', 3.6);
      at21(6, function () { radio21('Cuervo 3, blindado en la estación. Si tenéis Panzerfaust, usadlo.', 3.6); });
    } else if (ph === 5) {
      var c5 = S6p(6, -760);
      obj21('VI · Resistid el contraataque en la Fortaleza del Muelle', c5[0], c5[1]);
      V.holdGoal = DK21(75, 95, 115);
      V.holdT = 0;
      var l5 = [['rifle', -2, -712], ['officer', 18, -714], ['smg', 34, -724], ['rifle', -8, -752], ['smg', 22, -770], ['rifle', 12, -798]], q5;
      for (var g = 0; g < l5.length; g++) { q5 = S6p(l5[g][1], l5[g][2]); spFoe21(l5[g][0], q5[0], q5[1], 'p5'); }
      var n5a = S6p(10, -784), n5b = S6p(-2, -760);
      mgNests21(n5a[0], n5a[1], undefined, 3.14, 'mg5a');
      mgNests21(n5b[0], n5b[1], undefined, 1.2, 'mg5b');
      var rm = S6p(-30, -702);
      marker21(rm[0], rm[1], '[E] Puesto de mando: recuperar la radio de campaña', 3.6, function () {
        V.radioDone = 1;
        saySq('Radiotelegrafista Merten', '¡Radio enlazada con la batería de morteros! Podemos pedir fuego cuando queramos.', 4.0);
        try { feed('★ Radio de campaña asegurada · morteros disponibles (' + (V.mortarMax - V.mortarAsk) + ')'); } catch (e) { }
        mortarMarker21(rm[0] + 5, rm[1] + 4, '[E] Pedir fuego de morteros');
      }, { dur: 2.0, color: 0x7ad0f0 });
      saySq('Sargento Hallmann', '¡Aquí nos quedamos! ¡Aguantad la posición hasta que la columna cruce el muelle!', 4.0);
      radio21('A todas las unidades: Eisenmark y Volskaya lanzan el contraataque sobre el muelle. Resistid y replegaos por la carretera costera.', 5.4);
    } else if (ph === 6) {
      var c6 = S7p(46, -876);
      obj21('VII · Pedid fuego de morteros y alcanzad el último muelle por la carretera', c6[0], c6[1]);
      var l6 = [['rifle', 20, -840], ['smg', 34, -856], ['rifle', 50, -870], ['gren', 66, -886], ['officer', 82, -902], ['rifle', 96, -920], ['smg', -14, -856]], q6;
      for (var h = 0; h < l6.length; h++) { q6 = S7p(l6[h][1], l6[h][2]); spFoe21(l6[h][0], q6[0], q6[1], 'p6'); }
      var n6 = S7p(56, -884);
      mgNests21(n6[0], n6[1], undefined, Math.atan2(-0.63, 0.78), 'mg6');
      var m6 = S7p(24, -844);
      mortarMarker21(m6[0], m6[1], '[E] Solicitar fuego de morteros sobre la carretera');
      V.B.extra7 = { n: null, path: [S7p(6, -828), S7p(22, -852), S7p(46, -876), S7p(72, -898), S7p(96, -922), S7p(110, -948)] };
      saySq('Sargento Hallmann', '¡Carretera costera! ¡Merten, pide fuego sobre la curva antes de que nos encierren!', 4.2);
      at21(8, function () { saySq('Cabo Stein', '¡Vienen por el flanco este! ¡Fuego de supresión!', 3.0); });
    } else {
      obj21('VIII · ¡AL CAMIÓN! Corred hacia el último muelle', K21.truckAt[0], K21.truckAt[1]);
      var l7 = [['rifle', 54, -886], ['smg', 70, -900], ['gren', 86, -916], ['rifle', 98, -936], ['rifle', 60, -940], ['smg', 104, -952], ['rifle', 40, -906]], q7;
      for (var k = 0; k < l7.length; k++) { q7 = S7p(l7[k][1], l7[k][2]); spFoe21(l7[k][0], q7[0], q7[1], 'p7'); }
      saySq('Sargento Hallmann', '¡No os detengáis por nada del mundo! ¡Al camión, corred!', 3.4);
      at21(9, function () {
        try {
          if (V.sq[3]) { downAlly21(V.sq[3]); }
          saySq('Sargento Hallmann', '¡Lenk ha caído! ¡Lo cargamos en el camión, no lo dejamos!', 3.6);
          burst(cam.position.x + 6, 1.5, cam.position.z - 6, 0xff8020, 14, 0.7, 8);
          kick21(1.4);
        } catch (e) { }
      });
      at21(18, function () { saySq('Sargento Hallmann', '¡El camión está en el muelle! ¡Últimos metros!', 3.0); });
    }
  }

  /* ==========================================================================
     13. ACTUALIZACIÓN DE LA MISIÓN
     ========================================================================== */
  function slot21(i, pp) {
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    var col = (i % 3) - 1, row = (i / 3) | 0, back = 2.6 + row * 2.0, side = col * 2.1;
    var tx = pp.x - fx * back + rx * side, tz = pp.z - fz * back + rz * side;
    /* jugador dentro de un edificio: los huecos de formación no pueden quedar dentro de los muros */
    var b = inBld21(pp.x - X21, pp.z, 0);
    if (b) { tx = Math.max(X21 + b.x - b.w / 2 + 0.9, Math.min(X21 + b.x + b.w / 2 - 0.9, tx)); tz = Math.max(b.z - b.d / 2 + 0.9, Math.min(b.z + b.d / 2 - 0.9, tz)); }
    return [tx, tz];
  }
  function inBld21(x, z, m) {
    for (var i = 0; i < BLD21.length; i++) {
      var b = BLD21[i];
      if (b.kind !== 'hollow' || !b.dp) continue;
      if (Math.abs(x - b.x) < b.w / 2 - 0.25 - (m || 0) && Math.abs(z - b.z) < b.d / 2 - 0.25 - (m || 0)) return b;
    }
    return null;
  }
  /* entrar/salir de un edificio hueco: primero al punto interior de la puerta, luego al exterior */
  function route21(ax, az, tx, tz) {
    var bA = inBld21(ax, az, 0), bT = inBld21(tx - 0, tz, 0);
    if (bA === bT) return null;
    var b = bA || bT, out = !!bA;
    var din = [b.dp[0] - b.dn[0] * 1.3, b.dp[1] - b.dn[1] * 1.3], dout = [b.dp[0] + b.dn[0] * 1.4, b.dp[1] + b.dn[1] * 1.4];
    var first = out ? din : dout, second = out ? dout : din;
    /* ya alineado con el vano: cruzarlo */
    var lat = b.dn[0] ? Math.abs(az - b.dp[1]) : Math.abs(ax - b.dp[0]);
    if (Math.hypot(ax - first[0], az - first[1]) < 0.9 || lat < 0.45) return second;
    return first;
  }
  /* aliado plantado delante del jugador o en un vano de puerta cerca de él: que se aparte */
  function blocking21(n, pp) {
    var p = n.g.position, dx = p.x - pp.x, dz = p.z - pp.z, d = Math.hypot(dx, dz);
    if (d > 6) return false;
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (d < 2.2 && (dx * fx + dz * fz) / (d || 1) > 0.35) return true;
    for (var i = 0; i < BLD21.length; i++) { var b = BLD21[i]; if (b.dp && Math.abs(p.x - X21 - b.dp[0]) < 1.5 && Math.abs(p.z - b.dp[1]) < 1.5) return true; }
    return false;
  }
  /* ---------- animación de disparo y de mando por encima de la del motor (se aplica después de ella) ---------- */
  function lerpA21(a, b, k) { return a + (b - a) * k; }
  function angTo21(a, b) { return ((((b - a + Math.PI) % 6.2832) + 6.2832) % 6.2832) - Math.PI; }
  function squadAnim21(dt) {
    for (var i = 0; i < V.sq.length; i++) {
      var n = V.sq[i];
      if (!n || !n.g || !n.g.visible || n.down17 || n.dead17) continue;
      var u = n.g.userData; if (!u || !u.aR || !u.aL) continue;
      var o = n.o21 || (n.o21 = { kick: 0, mag: n.mag, k: { aR: 0, aL: 0, eR: 0, eL: 0, azR: 0, azL: 0, bx: 0, hy: 0 }, gt: 0, gk: '', gc: 6 + Math.random() * 4, tg: null, tgT: 0, lastAct: n.act, bark: 0 });
      /* retroceso al detectar un disparo (fire30 resta munición) */
      if (n.mag < o.mag) o.kick = n.wpn === 'lmg' ? 0.8 : 1;
      o.mag = n.mag;
      o.kick = Math.max(0, o.kick - dt * (n.wpn === 'p' ? 7 : 5));
      if (n.role21 !== 'off') {
        if (o.kick > 0) {
          var kk = o.kick * (n.wpn === 'lmg' ? 0.10 : n.wpn === 'smg' ? 0.12 : 0.22);
          u.aR.rotation.x -= kk; u.aL.rotation.x -= kk * 0.8;
          if (u.b) u.b.rotation.x -= kk * 0.35;
          if (u.hd) u.hd.rotation.x -= kk * 0.2;
        }
        continue;
      }
      /* ---- el mando: objetivo, gestos y puntería con la pistola ---- */
      o.tgT -= dt;
      if (o.tgT <= 0) {
        o.tgT = 0.4;
        var e = nearestFoe21(n.g.position, 46), ok = e && losOk(n.g.position, e.g.position);
        var prev = o.tg; o.tg = ok ? e : null;
        if (o.tg && !prev && o.gk !== 'point') { o.gk = 'point'; o.gt = 1.5; if (V.T - o.bark > 22) { o.bark = V.T; try { saySq(n.name, ['¡Contacto! ¡Fuego a discreción!', '¡Allí! ¡Abrid fuego!', '¡Enemigo al frente!'][(Math.random() * 3) | 0], 2.0); } catch (eB) { } } }
      }
      var running = n.act === 'run';
      if (o.lastAct === 'run' && !running && !o.tg && o.gk === '') { o.gk = 'halt'; o.gt = 1.3; }
      o.lastAct = n.act;
      o.gc -= dt;
      if (running && !o.tg && o.gc <= 0 && o.gk === '') { o.gk = 'wave'; o.gt = 1.6; o.gc = 7 + Math.random() * 5; }
      if (o.gt > 0) { o.gt -= dt; if (o.gt <= 0) o.gk = ''; }
      var K = o.k, kb = Math.min(1, dt * 10), t = V.T || 0;
      /* brazo derecho: pistola. Con objetivo apunta a una mano (brazo extendido, codo recto) */
      var tR = { aR: -0.35, eR: -0.55, azR: 0 };
      var tg = o.tg && o.tg.hp > 0 ? o.tg : null;
      if (tg) {
        var p = n.g.position, q = tg.g.position, dx = q.x - p.x, dz = q.z - p.z, dh = Math.hypot(dx, dz) || 1;
        var want = Math.atan2(dx, dz);
        n.g.rotation.y += angTo21(n.g.rotation.y, want) * Math.min(1, dt * (running ? 6 : 9));
        var pitch = Math.atan2((q.y + 1.2) - (p.y + 1.45), dh);
        tR = { aR: -1.52 - pitch, eR: -0.05, azR: 0.12 };
      } else if (running) tR = { aR: -0.25 + Math.sin(t * 9) * 0.25, eR: -1.1, azR: 0 };
      K.aR = lerpA21(K.aR, tR.aR, kb); K.eR = lerpA21(K.eR, tR.eR, kb); K.azR = lerpA21(K.azR, tR.azR, kb);
      /* brazo izquierdo: gestos de mando */
      var tL = null, gp = o.gt > 0 ? 1 - o.gt / (o.gk === 'wave' ? 1.6 : o.gk === 'halt' ? 1.3 : 1.5) : 0;
      if (o.gk === 'wave') tL = { aL: -2.7 + Math.max(0, Math.sin(gp * Math.PI * 2.5)) * 1.3, eL: -0.25, azL: -0.15 };      /* «¡adelante!»: barrido hacia el frente */
      else if (o.gk === 'halt') tL = { aL: -2.95, eL: -1.55, azL: -0.35 };                                                 /* «¡alto!»: puño en alto */
      else if (o.gk === 'point') tL = { aL: -1.6, eL: 0, azL: -0.25 };                                                     /* señala al enemigo */
      else if (tg) tL = { aL: -0.9, eL: -1.0, azL: 0.45 };                                                                 /* mano libre apoyando el tiro */
      if (tL) { K.aL = lerpA21(K.aL, tL.aL, kb); K.eL = lerpA21(K.eL, tL.eL, kb); K.azL = lerpA21(K.azL, tL.azL, kb); K.on = Math.min(1, (K.on || 0) + dt * 6); }
      else K.on = Math.max(0, (K.on || 0) - dt * 4);
      /* aplicar (el retroceso de la pistola sube el brazo y lo devuelve; leve sacudida de hombro) */
      var kick = o.kick;
      u.aR.rotation.x = K.aR - kick * 0.42; u.aR.rotation.z = K.azR;
      if (u.eR) u.eR.rotation.x = K.eR - kick * 0.25;
      if (K.on > 0) {
        u.aL.rotation.x = lerpA21(u.aL.rotation.x, K.aL, K.on); u.aL.rotation.z = lerpA21(u.aL.rotation.z, K.azL, K.on);
        if (u.eL) u.eL.rotation.x = lerpA21(u.eL.rotation.x, K.eL, K.on);
      }
      if (u.b && kick > 0) u.b.rotation.x -= kick * 0.05;
      if (u.hd) { var hy = tg ? 0 : (o.gk === 'wave' ? -0.5 : Math.sin(t * 0.7) * 0.5); K.hy = lerpA21(K.hy, hy, kb); u.hd.rotation.y = K.hy; }
      if (n.pis) { n.pis.visible = true; if (u.mR && n.pis.parent !== u.mR) u.mR.add(n.pis); }
    }
  }
  function alliesTick21(dt) {
    var pp = P.g.position;
    for (var i = 0; i < V.sq.length; i++) {
      var n = V.sq[i];
      if (!n || !n.g || !n.g.visible || n.down17 || n.dead17) continue;
      if (n.dive21 && n.dive21 > V.T) {
        var dl = n.dive21 - V.T;
        if (dl > 1.6 && n.tgt) n.act = 'run'; else { n.act = 'crouch'; n.tgt = null; }
        continue;
      }
      if (n.role21 === 'medic') {
        for (var m = 0; m < V.sq.length; m++) {
          var q = V.sq[m];
          if (q && q.down17 && !q.dead17 && Math.hypot(q.g.position.x - n.g.position.x, q.g.position.z - n.g.position.z) < 3.4) {
            n.healT = (n.healT || 0) + dt;
            n.act = 'crouch';
            if (n.healT > 4.5) { n.healT = 0; revive21(q); }
            break;
          } else n.healT = 0;
        }
      }
      /* formación DETRÁS del jugador según hacia dónde mira (antes iba fija 3,6 m al sur: en la Aduana,
         con la puerta al sur, la escuadra se agachaba en el vano y no dejaba salir) */
      var sl = slot21(i, pp);
      var tx = sl[0], tz = sl[1];
      var dp = Math.hypot(tx - n.g.position.x, tz - n.g.position.z);
      var rt = route21(n.g.position.x - X21, n.g.position.z, tx - X21, tz);
      var blk = blocking21(n, pp);
      if (rt) { n.tgt = [rt[0] + X21, rt[1]]; n.sp = 4.6; n.act = 'run'; }
      else if (dp > 6.5 || blk) {
        n.tgt = [tx, tz];
        n.sp = dp > 26 ? 6.4 : (blk ? 5.2 : 4.4);
        n.act = 'run';
      } else if (!n.hold21) {
        n.tgt = null;
        n.act = 'crouchaim';
      }
      n.ft = (n.ft || Math.random() * 1.2) - dt;
      if (n.ft <= 0) {
        n.ft = (n.role21 === 'mg' ? 0.28 : 0.9) + Math.random() * 1.1;
        var e = nearestFoe21(n.g.position, n.role21 === 'mg' ? 110 : 80);
        if (e && losOk(n.g.position, e.g.position)) {
          try {
            var dist = Math.hypot(e.g.position.x - n.g.position.x, e.g.position.z - n.g.position.z);
            if (typeof fire30 === 'function') fire30(n, e, dist, dt);
          } catch (er) { }
        }
      }
      /* mantenerlos sobre el terreno */
      n.g.position.y = Math.max(n.g.position.y, vfl21(n.g.position.x - X21, n.g.position.z) - 0.1);
    }
  }

  function checkpointLogic21(dt) {
    /* heridos: el jugador puede reanimarlos con [E] cercano */
    var pp = P.g.position, near = null;
    for (var i = 0; i < V.sq.length; i++) {
      var n = V.sq[i];
      if (n && n.down17 && !n.dead17 && Math.hypot(n.g.position.x - pp.x, n.g.position.z - pp.z) < 2.6) { near = n; break; }
    }
    V.nearDown = near;
    if (near) {
      var pr = document.getElementById('pr');
      if (pr && !pr.textContent) pr.textContent = '[E] Atender a ' + near.name;
    }
  }

  /* ---- apertura in media res: cae un aliado anónimo, polvo y una explosión cercana ---- */
  function openingBeat21() {
    var pp = P.g.position, f = fwd21(), rx = -f[1], rz = f[0];
    var n = spawnExtra21(pp.x - X21 + rx * 2.4 + f[0] * 1.5, pp.z + rz * 2.4 + f[1] * 1.5, 'Soldado Auer');
    if (n) {
      n.tgt = [pp.x + rx * 2.4 + f[0] * 16, pp.z + rz * 2.4 + f[1] * 16]; n.sp = 5.2; n.act = 'run';
      V.B.open = n;
    }
    at21(1.5, function () {
      var q = P.g.position;
      if (V.B.open) shootDown21(V.B.open, q.x + f[0] * 30 - rx * 6, q.z + f[1] * 30 - rz * 6);
      saySq('Sargento Hallmann', '¡Auer! ¡Auer! ¡A cubierto, maldita sea!', 3.0);
    });
    at21(3.0, function () {
      var q = P.g.position, ex = q.x + f[0] * 17 - rx * 9, ez = q.z + f[1] * 17 - rz * 9;
      blast21(ex, ez, 0.3, 3.4, 0, false);
      dust21(ex, 0.6, ez, 4, 9);
      kick21(1.7);
      for (var i = 0; i < V.sq.length; i++) { var m = V.sq[i]; if (m) m.dive21 = V.T + 2.2; }
      try { glowAt21(ex, ez); } catch (e) { }
    });
    at21(4.4, function () { saySq('Sargento Hallmann', '¡Todos a cubierto! ¡Esa artillería está barriendo el barrio!', 3.4); });
  }
  function glowAt21(x, z) { try { flashLight(x, 5, z, 7, 0.6, 0xffb060); } catch (e) { } }

  /* ---- sector VII: un aliado cae delante del jugador ---- */
  function extra7Tick21(dt, pp) {
    var X7 = V.B.extra7;
    if (!X7 || V.ph !== 6) return;
    if (!X7.n && !X7.done) {
      var s = X7.path[0];
      X7.n = spawnExtra21(s[0] + 4, s[1] + 2, 'Soldado Maric');
      X7.i = 0;
    }
    var n = X7.n;
    if (!n || X7.done) return;
    /* avanza por la carretera unos 9 m por delante del jugador */
    var best = 0, bd = 1e9;
    for (var i = 0; i < X7.path.length; i++) { var d = Math.hypot(X7.path[i][0] - pp.x + X21, X7.path[i][1] - pp.z); if (d < bd) { bd = d; best = i; } }
    var nx = X7.path[Math.min(X7.path.length - 1, best + 1)];
    var ux = nx[0] - (pp.x - X21), uz = nx[1] - pp.z, l = Math.hypot(ux, uz) || 1;
    if (!X7.fall) { n.tgt = [pp.x + ux / l * 9, pp.z + uz / l * 9]; n.sp = 5.6; n.act = 'run'; }
    if (!X7.fall && best >= 2 && bd < 22) {
      X7.fall = 1;
      var p = n.g.position;
      shootDown21(n, p.x + ux / l * 40, p.z + uz / l * 40);
      X7.done = 1;
      saySq('Sargento Hallmann', '¡NO TE DETENGAS!', 2.0);
      at21(2.4, function () { saySq('Soldado Vogt', '¡Han matado a Maric!', 2.0); });
      kick21(0.8);
    }
  }

  /* ==========================================================================
     13.b AVANCE POR ZONAS
     ========================================================================== */
  function zone21(pp, x, z, r) { return Math.hypot(pp.x - X21 - x, pp.z - z) < r; }
  function advanceCheck21(dt) {
    var pp = P.g.position, alive = 0;
    if (typeof enemies !== 'undefined') {
      for (var i = 0; i < enemies.length; i++) if (enemies[i] && enemies[i].hp > 0) alive++;
    }
    var px = pp.x - X21, pz = pp.z;
    if (V.ph === 0) {
      var inPlaza = px > -158 && pz > -345 && pz < -200;
      if (inPlaza && (alive <= 3 || V.T > 150)) go21(1);
      else if (!V.ev.wave2 && V.T > 34) {
        V.ev.wave2 = 1;
        foes21([['rifle', -350, -345], ['smg', -300, -322], ['gren', -420, -322]], 'p0b');
        saySq('Sargento Hallmann', '¡Más por el norte! ¡Mirad a los lados!', 2.6);
      }
    } else if (V.ph === 1) {
      var east = px > -40 && pz > -345 && pz < -200;
      if (V.radioDone && V.mgDown && east) go21(2);
      else if (V.T > 240 && east) go21(2);
    } else if (V.ph === 2) {
      if (zone21(pp, 62, -182, 16) && alive <= 3) go21(3);
    } else if (V.ph === 3) {
      var tankOk = !V.tank || !V.tank.alive;
      if (px > 138 && pz > -178 && pz < -122 && (tankOk || V.T > 130)) go21(4);
    } else if (V.ph === 4) {
      if (zone21(pp, 300, -335, 24) && alive <= 5) go21(5);
      else if (V.T > 210 && zone21(pp, 300, -335, 30)) go21(5);
    } else if (V.ph === 5) {
      V.holdT += dt;
      if (V.holdT > V.holdGoal) go21(6);
      else if (!V.ev.fuel && V.holdT > V.holdGoal * 0.32) { V.ev.fuel = 1; fuelExplode21(); }
      else if (!V.ev.wave2 && V.holdT > V.holdGoal * 0.45) {
        V.ev.wave2 = 1;
        var w2 = [S6p(-6, -700), S6p(26, -700), S6p(14, -812), S6p(-2, -812)];
        for (var w = 0; w < w2.length; w++) spFoe21(w % 2 ? 'smg' : 'rifle', w2[w][0], w2[w][1], 'p5b');
        saySq('Sargento Hallmann', '¡Segunda oleada por los flancos! ¡Brauer, fuego de supresión!', 3.4);
      } else if (!V.ev.wave3 && V.holdT > V.holdGoal * 0.75) {
        V.ev.wave3 = 1;
        var w3 = [S6p(10, -816), S6p(0, -820), S6p(20, -812)];
        for (var w4 = 0; w4 < w3.length; w4++) spFoe21(w4 ? 'smg' : 'gren', w3[w4][0], w3[w4][1], 'p5c');
        saySq('Sargento Hallmann', '¡Última oleada! ¡Aguantad, ya están cruzando el muelle!', 3.6);
      }
    } else if (V.ph === 6) {
      var e6 = S7p(60, -904);
      if (V.mortarUsed && zone21(pp, e6[0], e6[1], 30)) go21(7);
      else if (!V.ev.wave2 && V.T > 22) {
        V.ev.wave2 = 1;
        var q6 = [S7p(80, -905), S7p(92, -915), S7p(70, -890)];
        for (var j = 0; j < q6.length; j++) spFoe21(j ? 'smg' : 'gren', q6[j][0], q6[j][1], 'p6b');
      }
    } else if (V.ph === 7) {
      var d = Math.hypot(pp.x - (X21 + K21.truckAt[0]), pp.z - K21.truckAt[1]);
      if (d < 6.5) finish21();
      else if (!V.ev.wave2 && V.T > 10) {
        V.ev.wave2 = 1;
        var q7 = [S7p(30, -890), S7p(48, -930)];
        for (var j2 = 0; j2 < q7.length; j2++) spFoe21('rifle', q7[j2][0], q7[j2][1], 'p7b');
      } else if (!V.ev.wave3 && V.T > 24) {
        V.ev.wave3 = 1;
        var q8 = [S7p(66, -950), S7p(100, -900), S7p(80, -930)];
        for (var j3 = 0; j3 < q8.length; j3++) spFoe21(j3 === 0 ? 'gren' : 'smg', q8[j3][0], q8[j3][1], 'p7c');
        saySq('Cabo Stein', '¡Más por la dársena! ¡Corred!', 2.4);
      }
    }
    if (V.mortarCd > 0) V.mortarCd = Math.max(0, V.mortarCd - dt);
  }

  /* beats por posición y tiempo; nunca cortan el control del jugador */
  function directTick21(dt) {
    var pp = P.g.position, px = pp.x - X21, pz = pp.z, i;
    /* programación y tweens */
    for (i = V.sched.length - 1; i >= 0; i--) {
      var s = V.sched[i];
      if (V.T >= s.t) { V.sched.splice(i, 1); try { s.fn(); } catch (e) { } }
    }
    for (i = V.tw.length - 1; i >= 0; i--) {
      var t = V.tw[i];
      t.t += dt;
      var k = Math.min(1, t.t / t.d);
      try { t.f(k); } catch (e2) { }
      if (k >= 1) { V.tw.splice(i, 1); if (t.done) { try { t.done(); } catch (e3) { } } }
    }
    var E = V.ev;
    if (V.ph === 0 && !E.plane && Math.hypot(px + 440, pz + 98) > 40 && V.T > 8) { E.plane = 1; planeBeat21(); }
    if (V.ph === 1 && !E.roar && px > -135 && pz > -345 && pz < -200) { E.roar = 1; roarBeat21(); }
    if (V.ph === 2) curtidoresTick21(dt, pp);
    if (V.ph === 3 && !E.wall && V.tank && V.tank.alive && V.T > 5 && Math.hypot(px + 2, pz + 138) < 75) { E.wall = 1; wallCollapse21(); }
    if (V.ph === 4 && !E.zep && px > 150 && px < 330) { E.zep = 1; zepBeat21(); }
    if (V.ph === 6) extra7Tick21(dt, pp);
    rollTick21(dt);
    grenTick21(dt);
    fuelTick21(dt);
    gatesTick21(dt);
    barkTick21(dt);
  }

  function go21(ph) {
    if (typeof playing !== 'undefined' && !playing) return;
    load21(ph, false);
    try {
      if (typeof feed === 'function') {
        feed('ACTO ' + AT21[ph][0] + ' · ' + AT21[ph][1]);
      }
      if (typeof say === 'function') say('ACTO ' + AT21[ph][0] + ' · «' + AT21[ph][1] + '»', 3.6);
    } catch (e) { }
  }

  /* ==========================================================================
     14. FINAL DE MISIÓN: el camión arranca de verdad, la cámara gira, última explosión y fundido
     ========================================================================== */
  function fade21(op, dur) {
    var fd = document.getElementById('fade12');
    if (!fd) {
      document.body.insertAdjacentHTML('beforeend', '<div id="fade12" style="position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:11;transition:opacity 1.5s"></div>');
      fd = document.getElementById('fade12');
    }
    fd.style.transition = 'opacity ' + (dur || 1.5) + 's';
    fd.style.opacity = op;
  }
  function finish21() {
    if (V.ending) return;
    V.ending = true;
    V.endT = 0;
    V.fin = { sq: [], moon: null };
    try {
      if (typeof P !== 'undefined' && P) { P.hp = Math.max(P.hp, 40); V.fin.pp = P.g.position.clone(); }
      if (P && P.mg) { P.mg = false; curMG = null; }
      for (var ei = 0; ei < enemies.length; ei++) { if (enemies[ei] && enemies[ei].g) scene.remove(enemies[ei].g); }
      enemies.length = 0;
      if (typeof ebul !== 'undefined') { for (var bi = 0; bi < ebul.length; bi++) scene.remove(ebul[bi].m); ebul.length = 0; }
    } catch (e) { }
    try {
      feed('★ El camión arranca. Varesk queda atrás.');
      talk([['Sargento Hallmann', '¡Arriba! ¡Todos al camión! ¡No miramos atrás!', 3.4]]);
    } catch (e3) { }
    try { if (window.AUDIO_VGAI) window.AUDIO_VGAI.playEvent('truck_engine', { vol: 0.7 }); } catch (e4) { }
    if (V.truck) { V.fin.ry0 = V.truck.rotation.y; V.fin.x0 = V.truck.position.x; V.fin.z0 = V.truck.position.z; }
    V.fin.cam0 = cam.position.clone();
  }
  function endScreen21() {
    var st = V;
    var mins = Math.max(1, Math.round(((typeof time !== 'undefined' ? time : 60) - (st.t0 || 0)) / 60));
    var _en = window.__end21_orig;
    try { if (typeof _en === 'function') _en(true); } catch (e) { }
    try { playing = false; } catch (e2) { }
    var menuH1 = document.querySelector('#menu h1');
    var tx = document.getElementById('tx');
    if (menuH1) menuH1.textContent = 'OPERACIÓN LAS DOS LUNAS';
    if (tx) {
      tx.innerHTML =
        '<b style="font-size:19px;color:#e0b050">OBJETIVO CUMPLIDO: EVACUACIÓN PARCIAL</b><br><br>' +
        '• Bajas causadas a Eisenmark y Volskaya: <b>' + st.kills + '</b><br>' +
        '• Compañeros perdidos: <b>' + st.lost + '</b> · reanimados: <b>' + st.saved + '</b><br>' +
        '• Blindado neutralizado: <b>' + (st.tankDown || !st.tank || !st.tank.alive ? 'Sí' : 'No') + '</b><br>' +
        '• Apoyo de morteros: <b>' + st.mortarAsk + ' de ' + st.mortarMax + ' pedidos</b><br>' +
        '• Tiempo de operación: <b>' + mins + ' min</b><br>' + extHtml21() + '<br>' +
        '<i>«El camión acelera por el muelle. Las dos lunas siguen sobre Varesk, y el puerto sigue cercado por Eisenmark y Volskaya, pero la columna de Veyrn llegó al muelle.»</i><br><br>' +
        '<b style="font-size:20px;color:#e0b050">PUNTUACIÓN: ' + (typeof score !== 'undefined' ? score : 0) + '</b>';
    }
    try { localStorage.setItem('doslunas21', '1'); } catch (e3) { }
    try { if (window.AUDIO_VGAI) window.AUDIO_VGAI.playEvent('kokoro_civil_01', { vol: 0.9 }); } catch (e4) { }
    try { if (window.codShow) window.codShow('cpM'); } catch (e5) { }
    try { var fd = document.getElementById('fade12'); if (fd) { fd.style.transition = 'none'; fd.style.opacity = 0; } } catch (e6) { }
    V.endShown = true;
  }
  function endCine21(dt) {
    if (!V.ending || V.endShown) return;
    V.endT += dt;
    var t = V.endT, F = V.fin, E = V.ev;
    try {
      var tr = V.truck;
      var tx0 = F.x0 !== undefined ? F.x0 : X21 + K21.truckAt[0], tz0 = F.z0 !== undefined ? F.z0 : K21.truckAt[1];
      /* la escuadra sube al camión */
      for (var i = 0; i < V.sq.length; i++) {
        var n = V.sq[i];
        if (!n || !n.g) continue;
        if (t < 2.6) {
          var k = Math.min(1, t / 2.4);
          n.g.position.x += (tx0 - n.g.position.x) * Math.min(1, dt * 1.4 * (0.6 + i * 0.1));
          n.g.position.z += (tz0 - 2 - n.g.position.z) * Math.min(1, dt * 1.4 * (0.6 + i * 0.1));
          n.g.rotation.y = Math.atan2(tx0 - n.g.position.x, tz0 - n.g.position.z);
          n.act = 'run';
        } else n.g.visible = false;
      }
      var truckV = 0;
      if (tr) {
        if (t > 1.8) {
          var tt = t - 1.8, turn = Math.min(1, tt / 1.8);
          var ry = F.ry0 + (Math.PI / 2 - (F.ry0 % (Math.PI * 2))) * 0 ;
          /* gira hasta mirar al este y acelera */
          var target = Math.PI / 2, cur = F.ry0;
          cur = Math.atan2(Math.sin(cur), Math.cos(cur));
          var diff = Math.atan2(Math.sin(target - cur), Math.cos(target - cur));
          tr.rotation.y = cur + diff * sm21(turn);
          truckV = Math.min(11, Math.max(0, tt - 0.6) * 3.4);
          tr.position.x += Math.sin(tr.rotation.y) * truckV * dt;
          tr.position.z += Math.cos(tr.rotation.y) * truckV * dt;
          tr.position.y = vfl21(tr.position.x - X21, tr.position.z);
          if (typeof truckDrive13 === 'function') truckDrive13(tr, truckV * dt, true);
          if (tt > 1.5 && Math.random() < dt * 14) smoke(tr.position.x - Math.sin(tr.rotation.y) * 3.4, 0.7, tr.position.z - Math.cos(tr.rotation.y) * 3.4, 2.4, 2.2, 0x666666, 0.5, 0.35);
          if (!E.engF) { E.engF = 1; try { tn18('sawtooth', 60, 120, 3.6, 0.08); nz18(0, 3.4, 'lowpass', 300, 120, 0.2); } catch (e0) { } }
        }
      }
      /* cámara: plano fijo, luego órbita siguiendo al camión y por fin giro hacia las lunas */
      var cx, cy, cz, lx, ly, lz;
      var trp = tr ? tr.position : { x: tx0, y: 0, z: tz0 };
      if (t < 2.2) {
        cx = F.cam0.x; cy = 1.9; cz = F.cam0.z;
        lx = trp.x; ly = trp.y + 1.6; lz = trp.z;
      } else {
        var a = -2.2 + Math.min(1, (t - 2.2) / 5.4) * 2.6;
        var rr = 15 + (t - 2.2) * 1.2;
        cx = tx0 + Math.sin(a) * rr; cz = tz0 + Math.cos(a) * rr; cy = 2.2 + Math.min(4, (t - 2.2) * 0.5);
        lx = trp.x; ly = trp.y + 1.6; lz = trp.z;
      }
      if (t > 7.4) {
        var m = typeof NIGHT !== 'undefined' && NIGHT.m1 ? NIGHT.m1.v : new T.Vector3(0.47, 0.35, -0.81).multiplyScalar(270);
        var k2 = sm21(Math.min(1, (t - 7.4) / 1.6));
        lx += (cam.position.x + m.x - lx) * k2; ly += (cam.position.y + m.y - ly) * k2; lz += (cam.position.z + m.z - lz) * k2;
      }
      cam.position.set(cx, cy, cz);
      cam.lookAt(lx, ly, lz);
      /* última explosión que ilumina las dos lunas */
      if (t > 8.6 && !E.endBoom) {
        E.endBoom = 1;
        var p1 = S6p(58, -780), p2 = S6p(58, -700);
        try {
          boom(new T.Vector3(X21 + p1[0], 4, p1[1]));
          burst(X21 + p1[0], 6, p1[1], 0xff8a30, 40, 1.2, 16);
          flashLight(X21 + p1[0], 14, p1[1], 9, 2.0, 0xffb060);
          glow21(0xffa050, 1.0, 4.0);
          if (typeof NIGHT !== 'undefined') { NIGHT.m1.h.scale.setScalar(44 * 3.1 * 1.7); NIGHT.m2.h.scale.setScalar(17 * 2.8 * 1.9); }
        } catch (e5) { }
        E.endB2 = t + 0.7;
      }
      if (E.endB2 && t > E.endB2 && !E.endBoom2) {
        E.endBoom2 = 1;
        var q2 = S6p(58, -700);
        try { boom(new T.Vector3(X21 + q2[0], 5, q2[1])); burst(X21 + q2[0], 8, q2[1], 0xffa040, 30, 1.0, 14); smoke(X21 + q2[0], 10, q2[1], 14, 9, 0x24242a, 3, 0.7); } catch (e6) { }
      }
      if (t > 9.8 && !E.endFade) { E.endFade = 1; fade21(1, 1.6); }
      if (t > 11.8 && !V.endShown) {
        try { if (typeof NIGHT !== 'undefined') { NIGHT.m1.h.scale.setScalar(44 * 3.1); NIGHT.m2.h.scale.setScalar(17 * 2.8); } } catch (e7) { }
        endScreen21();
      }
      glowTick21(dt);
    } catch (e2) { }
  }

  /* ==========================================================================
     15. ARRANQUE
     ========================================================================== */
  /* opts.mode === 'bs' (Aethrion · Operation Black Sky): construye el mapa y el cielo, pero SIN misión
     (sin actos, vallas, escuadra, enemigos de guion ni diálogos). La misión normal no cambia (opts undefined). */
  function startLevel21(opts) {
    var BS = !!(opts && opts.mode === 'bs');
    V.mode = BS ? 'bs' : '';
    V.zepHold = false; V.bsGround = false;
    if (typeof level !== 'undefined') level = 21;
    buildVaresk21();
    try { if (typeof clearStage === 'function') clearStage(); } catch (e) { }
    try {
      WC.x = X21 + 0; WC.z = -300; WC.r = 1300;
      if (typeof mobs !== 'undefined' && mobs) { for (var m = 0; m < mobs.length; m++) if (mobs[m].g) scene.remove(mobs[m].g); mobs.length = 0; }
      if (typeof convoy !== 'undefined' && convoy) { for (var c = 0; c < convoy.length; c++) if (convoy[c].g) scene.remove(convoy[c].g); convoy.length = 0; }
      if (typeof npcs !== 'undefined' && npcs) { for (var n = 0; n < npcs.length; n++) if (npcs[n].g) scene.remove(npcs[n].g); npcs.length = 0; }
      if (typeof lightsInit === 'function') lightsInit();
      if (typeof searchSet === 'function') searchSet(false);
    } catch (e2) { }

    V.on = !BS;
    V.kills = 0; V.lost = 0; V.saved = 0; V.vk = 0; V.gk = 0;
    V.mgDown = 0; V.radioDone = 0; V.pzfUsed = 0; V.tankDown = 0;
    V.mortarUsed = 0; V.mortarCd = 0; V.ending = false; V.endT = 0;
    V.mortarAsk = 0; V.lastSat = 0; V.gShout = 0; V.endShown = false; V.fin = null;
    try { fade21(0, 0.01); } catch (eF) { }
    V.t0 = typeof time !== 'undefined' ? time : 0;
    V.builtAt = V.t0;

    if (!V.w0 && typeof P !== 'undefined' && P && P.weapons && !BS) V.w0 = JSON.parse(JSON.stringify(P.weapons));
    try {
      if (BS) throw 0;   /* Black Sky equipa por su cuenta */
      if (typeof refill === 'function') refill(0);
      if (P && P.weapons) {
        /* Dotación de un sargento de infantería de marina de Veyrn con subfusil (1922): el arma con un cargador
           de 40 puesto y cuatro de repuesto en las cartucheras del pecho (160), y el revólver Nagant M1895 de
           7 recámaras con 14 cartuchos sueltos en la pistolera (se recarga de a uno por la portezuela: lento).
           Dos granadas de mango. Sin fusil: el V98 queda para la escuadra. */
        Object.assign(P.weapons.rifle, { mag: 0, max: 8, reserve: 0, cd: 0.62, dmg: 46, reload: 3.4, fov: 4, n: 'Fusil Veyrn V98' });
        Object.assign(P.weapons.revolver, { mag: 7, max: 7, reserve: 14, cd: 0.36, dmg: 34, reload: 4.2, fov: 4 });
        Object.assign(P.weapons.smg, { mag: 40, max: 40, reserve: 160, cd: 0.0857, dmg: 18, reload: 2.4, fov: 1, n: 'Subfusil Sturm V22K' });
        P.cur = 'smg';
        P.grenades = 2;
        P.hp = 100;
        P.pzf = 0; P.pzfOn = false;
      }
    } catch (e3) { }

    V.fpv0 = typeof fpv !== 'undefined' ? fpv : true;
    try { fpv = true; } catch (e4) { }
    try { playing = true; } catch (e5) { }
    try { var tc = document.getElementById('tc'); if (tc) tc.style.display = 'block'; } catch (e6) { }
    try { if (P && P.g) P.g.visible = true; } catch (e7) { }
    try { if (typeof ambStart === 'function') ambStart(); } catch (e8) { }
    try { if (typeof vmInit13 === 'function') vmInit13(); } catch (e9) { }
    try { if (typeof fbInit12 === 'function') fbInit12(); } catch (e10) { }
    try { var fd = document.getElementById('fade12'); if (fd) fd.style.opacity = 0; } catch (e11) { }

    if (BS) {
      /* sin misión: todas las vallas abiertas, sin escuadra ni acto */
      V.sq = []; V.all = [];
      try { clearField21(); beatsReset21(); applyGates21(99); } catch (eB) { }
      try { if (typeof ambStart === 'function') ambStart(); } catch (eB2) { }
      try { if (typeof DOORS_VGAI !== 'undefined' && window.DOORS_VGAI.ensureDoorsForLevel) window.DOORS_VGAI.ensureDoorsForLevel(21); } catch (eB3) { }
      try { document.title = 'AETHRION 1922 · Operation Black Sky'; } catch (eB4) { }
      return;
    }
    /* escuadra y acto */
    var cpSel = document.getElementById('cp21');
    var cp = cpSel ? +cpSel.value : 0;
    if (!isFinite(cp)) cp = 0;
    var sp = K21.cps[cp] || K21.spawn;
    camTo21(sp[0], sp[1]);
    try { if (typeof yaw !== 'undefined') yaw = -1.1; if (typeof pitch !== 'undefined') pitch = 0.03; } catch (e12) { }
    V.sq = [];
    V.all = [];
    squad21(sp[0], sp[1]);

    load21(cp, true);

    /* eventos ambientales */
    aerialEvent21();
    try {
      if (typeof say === 'function') say('VARESK · 1922 · OPERACIÓN LAS DOS LUNAS', 5.0);
    } catch (e14) { }
    try { if (typeof DOORS_VGAI !== 'undefined' && window.DOORS_VGAI.ensureDoorsForLevel) window.DOORS_VGAI.ensureDoorsForLevel(21); } catch (e15) { }
    try { if (typeof document !== 'undefined') document.title = 'AETHRION 1922 · Las Dos Lunas — El Último Muelle'; } catch (e16) { }
  }

  /* ==========================================================================
     16. HOOKS
     ========================================================================== */
  function installHooks21() {
    /* v52: marca propia de los hooks (el flag _v21 sobre la función se perdía cuando otro módulo envolvía update después y el
       reintento de 900 ms volvía a envolverlo: el tick del nivel corría 2 veces por fotograma, V.T/holdT al doble de velocidad) */
    window.__v21hk = window.__v21hk || {};
    /* terreno */
    if (typeof window.floorAt === 'function' && !window.__v21hk.floorAt) {
      var _fa = window.floorAt;
      window.floorAt = function (q) {
        var f = _fa(q);
        try {
          if (level === 21) {
            var g = vfl21(q.x - X21, q.z);
            if (g > f) return g;
          }
        } catch (e) { }
        return f;
      };
      window.__v21hk.floorAt = 1;
    }

    /* fuego: Panzerfaust propio del nivel 21 */
    if (typeof window.fire === 'function' && !window.__v21hk.fire) {
      var _fr = window.fire;
      window.fire = function () {
        try {
          if (level === 21 && playing && P && P.pzfOn && P.pzf > 0 && !P.mg && !P.gun9) {
            fireFaust21();
            return;
          }
        } catch (e) { }
        return _fr.apply(this, arguments);
      };
      window.__v21hk.fire = 1;
    }

    /* colisión de PNJ (navMove → resolve sin altura): la viga sobre las puertas de los edificios huecos
       (y0 = 2,35) les cerraba el vano; con su altura real pasan por la puerta como el jugador */
    if (typeof window.resolve === 'function' && !window.__v21hk.resolve) {
      var _rs21 = window.resolve;
      window.resolve = function (p, r, py) {
        if (py === undefined && level === 21 && p && typeof p.y === 'number' && isFinite(p.y)) py = p.y;
        return _rs21(p, r, py);
      };
      window.__v21hk.resolve = 1;
    }
    /* update principal */
    if (typeof window.update === 'function' && !window.__v21hk.update) {
      var _upd = window.update;
      window.update = function (dt) {
        _upd(dt);
        if (level !== 21) {
          if (V.on) leave21();
          return;
        }
        if (V.ending && !V.endShown) {
          /* final con guion: el juego sigue vivo pero el jugador no se mueve ni recibe fuego */
          try {
            var fp = V.fin && V.fin.pp;
            if (fp) { P.g.position.set(fp.x, fp.y, fp.z); P.vy = 0; }
            P.hp = Math.max(P.hp, 60);
            for (var kk in keys) keys[kk] = false;
            var oe9 = document.getElementById('obj'); if (oe9) oe9.textContent = '';
            var tc9 = document.getElementById('tc'); if (tc9) tc9.style.display = 'none';
          } catch (eK) { }
          var dt2 = Math.min(dt, 0.05);
          for (var tq0 = V.tw.length - 1; tq0 >= 0; tq0--) { var tw0 = V.tw[tq0]; tw0.t += dt2; var tk0 = Math.min(1, tw0.t / tw0.d); try { tw0.f(tk0); } catch (e9) { } if (tk0 >= 1) { V.tw.splice(tq0, 1); if (tw0.done) { try { tw0.done(); } catch (e8) { } } } }
          atmos21(dt2);
          endCine21(dt2);
          return;
        }
        if (typeof playing === 'undefined' || !playing) {
          atmos21(Math.min(dt, 0.05));
          if (V.ending) { for (var tq = V.tw.length - 1; tq >= 0; tq--) { var tw = V.tw[tq]; tw.t += dt; var tk = Math.min(1, tw.t / tw.d); try { tw.f(tk); } catch (e9) { } if (tk >= 1) { V.tw.splice(tq, 1); if (tw.done) { try { tw.done(); } catch (e8) { } } } } }
          endCine21(dt);
          return;
        }
        if (V.mode === 'bs') {
          /* Black Sky: sólo el mapa vivo (cielo, fuegos, zepelín, dragón); la lógica del modo vive en bs/src */
          if (V.bsGround && P && P.g) landClamp21(P.g.position);
          try { botDoors21(dt, 21); } catch (eBd) { }
          V.T += dt;
          atmos21(dt);
          return;
        }
        var t0 = performance.now();
        if (!V.built) buildVaresk21();
        V.T += dt;
        /* terreno del jugador */
        var pp = P.g.position;
        landClamp21(pp);
        var fy = vfl21(pp.x - X21, pp.z);
        if (pp.y < fy) { pp.y = fy; P.vy = Math.max(0, P.vy); }
        /* sistemas */
        workTick21(dt); try { radioSetTick21(dt); } catch (eRs) { }
        mgDownCheck21();
        alliesTick21(dt);
        try { squadAnim21(dt); } catch (eSA) { }
        bayonetTick21(dt);
        rokTick21(dt);
        shellTick21(dt);
        checkpointLogic21(dt);
        advanceCheck21(dt);
        ext21('tick', dt, pp);
        /* primera persona: el motor deja la cámara a 1,7 m absolutos; sin esto, al subir escaleras o lomas
           el cuerpo sube y la vista se queda abajo (arriba se veía por debajo del forjado) */
        try { if (typeof fpv !== 'undefined' && fpv && !P.veh && !P.mg && cam.position.y !== V.camW) { cam.position.y += pp.y; V.camW = pp.y > 0.01 ? cam.position.y : NaN; } } catch (eC) { }   /* camW: si el motor no repuso la cámara este fotograma, no sumar dos veces */
        directTick21(dt);
        glowTick21(dt);
        try {
          var oe = document.getElementById('obj');
          if (oe && V.ot && !V.work) oe.textContent = V.ot;
        } catch (eObj) { }
        atmos21(dt);
        if (V.shadowStep) V.shadowStep(dt);
        /* HUD de escuadra */
        try {
          var el = document.getElementById('gar');
          if (el) {
            var down = 0, tot = 0;
            for (var i = 0; i < V.sq.length; i++) { if (V.sq[i] && V.sq[i].g && V.sq[i].g.visible) { tot++; if (V.sq[i].down17) down++; } }
            if (tot) {
              el.style.display = 'block';
              el.innerHTML = 'ESCUADRA HALLMANN <b>' + tot + '</b>' +
                (down ? ' · <b style="color:#ff8a6a">' + down + ' HERIDO' + (down > 1 ? 'S' : '') + '</b>' : '') +
                (V.ph === 5 ? ' · DEFENSA ' + Math.max(0, Math.round(V.holdGoal - V.holdT)) + ' s' : '') +
                (V.ph >= 5 ? ' · MORTEROS ' + (V.mortarMax - V.mortarAsk) + '/' + V.mortarMax + (SHELL21.length ? ' · IMPACTO ' + Math.max(0, Math.ceil(SHELL21[0].t)) + ' s' : V.mortarCd > 0 ? ' · ' + Math.ceil(V.mortarCd) + ' s' : '') : '');
            }
          }
        } catch (e3) { }
        /* munición / HUD inferior */
        try {
          if (!P.mg) {
            var w = P.weapons[P.cur];
            var am = document.getElementById('ammo');
            if (am && w) {
              if (P.cur !== 'smg' && P.cur !== 'revolver' && !P.pzfOn) P.cur = 'smg';   /* dotación: sólo subfusil y Nagant */
              var nm = { rifle: 'FUSIL VEYRN V98 · 9×56 R', smg: 'SUBFUSIL STURM V22K · 9,9×26', revolver: 'REVÓLVER NAGANT M1895 · 7,62' }[P.cur] || '';
              am.textContent = (P.pzfOn && P.pzf > 0 ? 'PANZERFAUST · LISTO (FUEGO)' :
                nm + (P.rel > 0 ? ' · RECARGANDO' : ' · ' + w.mag + ' / ' + w.reserve)) +
                ' · GRANADAS ' + P.grenades;
            }
          }
        } catch (e4) { }
        /* destino de la cámara del final */
        if (V.ending) endCine21(dt);
        var ms = performance.now() - t0;
        V.dbg.ms += ms; V.dbg.n++;
        if (ms > V.dbg.msMax) V.dbg.msMax = ms;
      };
      window.__v21hk.update = 1;
    }

    /* interacción */
    if (typeof window.interact === 'function' && !window.__v21hk.interact) {
      var _in = window.interact;
      window.interact = function () {
        if (level === 21 && playing) {
          if (V.nearDown) { revive21(V.nearDown); V.nearDown = null; return; }
          if (P.mg) { try { toggleMG(); } catch (e) { } return; }
          var pp = P.g.position;
          for (var i = 0; i < V.works.length; i++) {
            var w = V.works[i];
            if (w.done) continue;
            if (Math.hypot(pp.x - w.x, pp.z - w.z) < w.r) {
              if (w.dur > 0) {
                V.work = { w: w, t: 0 };
                return;
              }
              w.done = true;
              if (w.mesh) w.mesh.visible = false;
              if (typeof w.onDone === 'function') w.onDone();
              return;
            }
          }
          try {
            if (typeof nearMG === 'function' && nearMG()) { toggleMG(); return; }
          } catch (e2) { }
        }
        return _in.apply(this, arguments);
      };
      window.__v21hk.interact = 1;
    }


    /* bajas */
    if (typeof window.kill === 'function' && !window.__v21hk.kill) {
      var _kl = window.kill;
      window.kill = function (e) {
        if (level === 21) {
          V.kills++;
          try { if (V.tank && e && e.g && V.tank.g && Math.hypot(e.g.position.x - V.tank.g.position.x, e.g.position.z - V.tank.g.position.z) < 6) { } } catch (er) { }
        }
        return _kl.apply(this, arguments);
      };
      window.__v21hk.kill = 1;
    }

    /* reaparición en el punto de control */
    if (typeof window.respawnP === 'function' && !window.__v21hk.respawnP) {
      var _rp = window.respawnP;
      window.respawnP = function () {
        _rp.apply(this, arguments);
        if (level === 21 && V.mode !== 'bs') load21(V.cpPh || 0, true);
      };
      window.__v21hk.respawnP = 1;
    }

    /* pasos según superficie */
    if (typeof window.surf35 === 'function' && !window.__v21hk.surf35) {
      var _sf = window.surf35;
      window.surf35 = function () {
        if (level === 21 && P && P.g) {
          var px = P.g.position.x - X21, pz = P.g.position.z;
          if (P.g.position.y > 0.7) return 'stone';
          if (pz < -534 && pz > -580) return 'gravel';
          if (px < -30 && pz > -200 && pz < -40) return 'stone';
          if (px > 100) return 'wood';
          return 'dirt';
        }
        return _sf.apply(this, arguments);
      };
      window.__v21hk.surf35 = 1;
    }

    /* victoria */
    if (typeof window.end === 'function' && !window.__v21hk.end) {
      window.__end21_orig = window.end;
      var _en = window.end;
      window.end = function (w) {
        if (level === 21 && w) {
          if (!V.ending) { finish21(); return; }
          return;
        }
        return _en.apply(this, arguments);
      };
      window.__v21hk.end = 1;
    }

    /* menú: opción de nivel y punto de control */
    var lvs = document.getElementById('lvsel');
    if (lvs && !document.getElementById('opt_vgai_21')) {
      var done = false;
      try { done = localStorage.getItem('doslunas21') === '1'; } catch (e) { }
      lvs.insertAdjacentHTML('beforeend',
        '<option id="opt_vgai_21" value="21">XXI · LAS DOS LUNAS — El Último Muelle (Varesk 1922) ' +
        (done ? '✔ completada' : '(V.GAI)') + '</option>');
      var selStyle = 'background:#302417;color:#f3e6c4;padding:10px;border:1px solid #a77b35';
      lvs.parentElement.insertAdjacentHTML('afterend',
        '<label id="cp21l" style="display:none">PUNTO DE CONTROL XXI <select id="cp21" style="' + selStyle + '">' +
        AT21.map(function (a, i) {
          return '<option value="' + i + '">' + a[0] + ' · ' + a[1] + (i ? '' : ' (misión completa)') + '</option>';
        }).join('') + '</select></label>');
      var cm = document.getElementById('cmCP');
      if (cm && document.getElementById('cp21l')) cm.appendChild(document.getElementById('cp21l'));
      var sync = function () {
        var l = document.getElementById('cp21l');
        if (l) l.style.display = lvs.value === '21' ? '' : 'none';
      };
      lvs.addEventListener('change', sync);
      sync();

      var goBtn = document.getElementById('go');
      if (goBtn && !goBtn._v21) {
        var _go = goBtn.onclick;
        goBtn.onclick = function () {
          var v = lvs.value;
          if (v !== '21') return _go ? _go.apply(this, arguments) : undefined;
          var other = (typeof N18 !== 'undefined' && N18.built) ||
            (typeof N19 !== 'undefined' && N19.built) ||
            (typeof N20 !== 'undefined' && N20.built) ||
            (typeof N16 !== 'undefined' && N16.built) ||
            (typeof L12 !== 'undefined' && L12.built) ||
            (typeof L13 !== 'undefined' && L13.on);
          if (other) {
            try { sessionStorage.setItem('sel21', (document.getElementById('cp21') || {}).value || '0'); } catch (e) { }
            location.reload();
            return;
          }
          try {
            if (document.getElementById('difficulty')) difficulty = document.getElementById('difficulty').value;
            if (typeof V20 !== 'undefined' && document.getElementById('ps2fog')) V20.ps2 = document.getElementById('ps2fog').value;
            ac = new (window.AudioContext || window.webkitAudioContext)();
            if (ac.state === 'suspended') ac.resume();
            if (typeof startMusic === 'function') startMusic();
          } catch (e2) { }
          var mEl = document.getElementById('menu');
          if (mEl) mEl.style.display = 'none';
          if (P && P.g) P.g.visible = true;
          try { if (cam) { cam.fov = 65; cam.updateProjectionMatrix(); } } catch (e3) { }
          startLevel21();
          try { if (rend && rend.domElement) rend.domElement.requestPointerLock(); } catch (e4) { }
        };
        goBtn._v21 = 1;
      }
    }

    /* restaurar selección tras recarga */
    try {
      var s21 = sessionStorage.getItem('sel21');
      if (s21 !== null) {
        sessionStorage.removeItem('sel21');
        if (lvs) {
          lvs.value = '21';
          var c21 = document.getElementById('cp21');
          if (c21) c21.value = s21;
          lvs.dispatchEvent(new Event('change'));
        }
      }
    } catch (e5) { }
  }

  function leave21() {
    ext21('leave');
    V.on = false; V.mode = ''; V.zepHold = false; V.bsGround = false;
    clearMarkers21();
    try { if (V.stars) V.stars.g.visible = false; glowKill21(); fade21(0, 0.01); } catch (e0) { }
    try {
      if (V.w0 && P && P.weapons) for (var k in V.w0) Object.assign(P.weapons[k], V.w0[k]);
      if (V.fpv0 !== undefined) fpv = V.fpv0;
      if (V.workTimer) { clearInterval(V.workTimer); V.workTimer = null; }
      if (typeof airClear38 === 'function') airClear38();
      if (V.tank && typeof vhVehClear32 === 'function') { }
    } catch (e) { }
  }

  /* ==========================================================================
     17. QA
     ========================================================================== */
  function qa21() {
    var alive = 0;
    try { for (var i = 0; i < enemies.length; i++) if (enemies[i] && enemies[i].hp > 0) alive++; } catch (e) { }
    var p = P.g.position;
    return {
      ph: V.ph, act: AT21[V.ph] ? AT21[V.ph][0] + ' · ' + AT21[V.ph][1] : '',
      T: +V.T.toFixed(1), p: [Math.round(p.x - X21), +p.y.toFixed(1), Math.round(p.z)],
      hp: Math.round(P.hp), obj: (document.getElementById('obj').textContent || '').slice(0, 120),
      pr: (document.getElementById('pr').textContent || '').slice(0, 60),
      en: alive, sq: V.sq.length, down: V.sq.filter(function (n) { return n.down17; }).length,
      mg: V.mgNests.map(function (n) { return n.down ? 0 : 1; }).join(''),
      mgDown: V.mgDown, radio: V.radioDone, tank: V.tank ? (V.tank.alive ? 'vivo' : 'destruido') : '-',
      pzf: V.pzfUsed, mortar: V.mortarUsed, mortarAsk: V.mortarAsk, mortarLeft: V.mortarMax - V.mortarAsk, mortarCd: Math.round(V.mortarCd),
      hold: Math.round(V.holdT) + '/' + Math.round(V.holdGoal),
      kills: V.kills, lost: V.lost, saved: V.saved, air: (typeof AIR38 !== 'undefined') ? AIR38.list.filter(function (a) { return a.alive; }).length : 0,
      built: V.built, meshes: V.meshes.length, score: typeof score !== 'undefined' ? score : 0,
      playing: typeof playing !== 'undefined' ? playing : false,
      ms: +(V.dbg.ms / Math.max(1, V.dbg.n)).toFixed(2), msMax: +V.dbg.msMax.toFixed(1)
    };
  }

  function selfTest21() {
    var out = { ok: true, steps: [] };
    function chk(name, cond, extra) {
      out.steps.push({ name: name, ok: !!cond, extra: extra });
      if (!cond) out.ok = false;
    }
    chk('módulo cargado', true);
    chk('mapa construido', V.built);
    chk('sectores fusionados', V.meshes.length >= 4, V.meshes.length);
    chk('rutas de los 7 sectores', !!K21.routes.I && !!K21.routes.VII);
    chk('puntos de control = 8', K21.cps.length === 8);
    chk('camión final colocado', !!V.truck);
    chk('lunas activas', !!(V.moons && V.moons.g), V.moons ? 1 : 0);
    chk('zepelín creado', !!V.zep);
    chk('dragón creado', !!V.dragon);
    chk('MG08 colocadas en el acto actual', V.mgs.length >= 1, V.mgs.length);
    chk('escuadra viva', V.sq.length >= 4, V.sq.length);
    return out;
  }

  /* ==========================================================================
     17.b COBERTURAS, REGISTRO DE EDIFICIOS Y DATOS PARA BATTLE ROYALE
     ========================================================================== */
  var BLD21 = [];            /* edificios construidos: {id,kind,x,z,w,d,h,fl,door,loot:[[x,y,z]],tags} (coords de mundo-local) */
  var COVERS21 = [];         /* coberturas añadidas por coverPass21 */
  var CAP21 = false;         /* true mientras una pieza reutilizable se construye aislada */
  var ZONES21 = [
    ['pescadores', 'Barrio de los Pescadores', -380, -230, 75, 24],
    ['plaza', 'Plaza de la Aduana', -80, -266, 52, 24],
    ['almacenes', 'Distrito de los Almacenes', 62, -120, 45, 16],
    ['estacion', 'Estación Ferroportuaria', 285, -335, 62, 20],
    ['fortaleza', 'Fortaleza del Muelle', 440, -380, 55, 18],
    ['carretera', 'Carretera de Evacuación', 440, -228, 45, 14]
  ];
  function routeList21() {
    var out = [], R = K21.routes;
    for (var k in R) for (var s in R[k]) for (var i = 0; i + 1 < R[k][s].length; i++) out.push([R[k][s][i][0], R[k][s][i][1], R[k][s][i + 1][0], R[k][s][i + 1][1]]);
    return out;
  }
  /* sitio libre para una cobertura: sobre tierra, sin colisiones, lejos de rutas, puntos de control y del eje de las calles */
  function freeSpot21(x, z, r, segs, onRoad) {
    var i;
    if (!landOK21(x, z) || coastZ21(x) - z < 6) return false;
    for (i = 0; i < obstB.length; i++) {
      var b = obstB[i];
      if (b.step || (b.y0 || 0) >= 1.6 || b.h < 0.5) continue;
      if (Math.abs(X21 + x - b.x) < b.hw + r && Math.abs(z - b.z) < b.hd + r) return false;
    }
    for (i = 0; i < obst.length; i++) if (Math.hypot(X21 + x - obst[i].x, z - obst[i].z) < obst[i].r + r) return false;
    for (i = 0; i < K21.cps.length; i++) if (Math.hypot(x - K21.cps[i][0], z - K21.cps[i][1]) < 7) return false;
    for (i = 0; i < segs.length; i++) if (segD21(x, z, segs[i])[0] < 4.5) return false;
    if (!onRoad) for (i = 0; i < ROADS21.length; i++) if (segD21(x, z, ROADS21[i])[0] < ROADS21[i][4] * 0.30) return false;
    if (x > CANAL21.x0 - 3 && x < CANAL21.x1 + 3) return false;
    return true;
  }
  /* carro de mano (de pie o volcado) · cobertura baja */
  function cart21(x, z, ry, tipped) {
    var y = vfl21(x, z), K = kit21(x, z, ry);
    mt21('wd', function () {
      if (tipped) {
        K.b(1.5, 1.1, 2.6, 0x5a4630, 0, 0.75, 0, 0, 0, 1.25, 'c');
        K.b(1.6, 0.08, 2.7, 0x4a3826, 0.62, 0.62, 0, 0, 0, 1.25);
        K.cy(0.62, 0.62, 0.1, 0x3a2c1c, 0.2, 1.45, 0.8, 0, 0, 0, 10);
        K.cy(0.62, 0.62, 0.1, 0x3a2c1c, -0.3, 0.06, -0.6, 1.5708, 0, 0, 10);
        bx21(0.6, 0.5, 0.6, 0x6a5232, x + 1.2, y + 0.25, z + 0.4, 0, 0.5, 0, 'c');
      } else {
        K.b(1.5, 0.12, 2.6, 0x5a4630, 0, 0.82, 0, 0, 0, 0, 'c');
        K.b(0.08, 0.5, 2.6, 0x4a3826, 0.72, 1.1, 0, 0, 0, 0, 'c');
        K.b(0.08, 0.5, 2.6, 0x4a3826, -0.72, 1.1, 0, 0, 0, 0, 'c');
        K.b(1.5, 0.5, 0.08, 0x4a3826, 0, 1.1, -1.28, 0, 0, 0, 'c');
        K.cy(0.55, 0.55, 0.1, 0x3a2c1c, 0.82, 0.55, 0.3, 0, 0, 1.5708, 10);
        K.cy(0.55, 0.55, 0.1, 0x3a2c1c, -0.82, 0.55, 0.3, 0, 0, 1.5708, 10);
        K.b(0.08, 0.08, 1.6, 0x4a3826, 0.45, 0.7, 2.0, 0.25, 0, 0);
        K.b(0.08, 0.08, 1.6, 0x4a3826, -0.45, 0.7, 2.0, 0.25, 0, 0);
        mt21('sb', function () { for (var i = 0; i < 3; i++) K.b(0.6, 0.34, 0.48, 0xb0a488, -0.3 + (i % 2) * 0.6, 1.07, -0.6 + i * 0.6, 0.1, 0.3 * i, 0, 'c'); });
      }
    });
    K.ob(0, 0, 0.85, 1.35, tipped ? 1.5 : 1.3);
  }
  /* barricada callejera: tablones, puerta arrancada, muebles y alambre */
  function barricade21(x, z, ry) {
    var K = kit21(x, z, ry);
    mt21('wd', function () {
      K.b(3.4, 0.9, 0.5, 0x5a4630, 0, 0.45, 0, 0, 0, 0, 'c');
      K.b(1.0, 2.0, 0.08, 0x6a5238, -0.9, 0.85, 0.32, 0.35, 0, 0.12, 'c');
      K.b(0.7, 1.1, 0.5, 0x4a3424, 1.1, 1.35, 0, 0, 0.3, 0.15, 'c');
      for (var i = 0; i < 4; i++) K.b(3.6, 0.12, 0.22, 0x4a3826, 0, 0.98 + i * 0.12, -0.08 + (i % 2) * 0.1, 0, 0, (i - 1.5) * 0.06, 'c');
    });
    mt21('ru', function () {
      for (var j = 0; j < 3; j++) K.b(0.05, 1.3, 0.05, 0x2a2a28, -1.4 + j * 1.4, 0.65, -0.8, 0.3);
      K.b(3.0, 0.03, 0.03, 0x4a4a44, 0, 1.1, -0.85); K.b(3.0, 0.03, 0.03, 0x4a4a44, 0, 0.6, -0.8);
    });
    K.ob(0, 0, 1.75, 0.45, 1.4);
  }
  /* coberturas bajas (sacos, cajas, barriles) repartidas por las zonas de combate, sin cortar rutas ni calles */
  function coverPass21() {
    SEC21 = 'cvp';
    var segs = routeList21(), placed = 0;
    for (var zi = 0; zi < ZONES21.length; zi++) {
      var Z = ZONES21[zi], n = Z[5], tries = 0, got = 0;
      while (got < n && tries++ < 160) {
        var a = rn21() * 6.283, rr = 8 + rn21() * (Z[4] - 8), x = Z[2] + Math.cos(a) * rr, z = Z[3] + Math.sin(a) * rr * 0.8, kind = got % 5;
        var ax = rn21() < 0.5;
        if (!freeSpot21(x, z, kind === 0 ? 2.6 : 1.8, segs)) continue;
        if (kind === 0) {
          var L = 3.6 + rn21() * 1.8;
          if (ax) sandbag21(x - L / 2, z, x + L / 2, z, 0.9); else sandbag21(x, z - L / 2, x, z + L / 2, 0.9);
        } else if (kind === 1) crate21(x, z, 2 + ((rn21() * 3) | 0), 0x5a4a32, ax ? 0 : 1.5708);
        else if (kind === 2) drum21(x, z, 3);
        else if (kind === 3) cart21(x, z, rn21() * 6.283, rn21() < 0.5);
        else barricade21(x, z, ax ? 0 : 1.5708);
        COVERS21.push({ id: 'cv' + (COVERS21.length + 1), kind: ['sacos', 'cajas', 'barriles', 'carro', 'barricada'][kind], x: +x.toFixed(1), z: +z.toFixed(1), zone: Z[0] });
        got++; placed++;
      }
    }
    V.B.coverPass = placed;
  }

  /* puntos de loot de un edificio entrable (planta baja y primer piso), en coordenadas locales del kit */
  function lootPts21(K, w, d, F1) {
    var pts = [[w / 4, 0.2, -d / 4], [w / 4, 0.2, d / 4], [-w / 6, 0.2, -d / 4], [w / 4, F1 + 0.1, -d / 4], [0, F1 + 0.1, -d / 4]], out = [];
    for (var i = 0; i < pts.length; i++) { var p = K.P(pts[i][0], pts[i][2]); out.push([+p[0].toFixed(1), pts[i][1], +p[1].toFixed(1)]); }
    return out;
  }
  function regBld21(o, kind, K, extra) {
    if (CAP21) return;
    var e = { id: 'b' + BID21, kind: kind, x: o.x, z: o.z, w: o.w, d: o.d, h: o.h || 0, fl: o.fl || 2, door: o.door || 'n', rot: 0, tags: ['building'] };
    if (kind === 'hollow') { e.tags.push('interior', 'loot_spawn'); e.loot = lootPts21(K, o.w, o.d, 3.17); }
    /* punto de la puerta (mismo reparto de vanos que hollow21) y normal hacia fuera: la escuadra entra y sale por ahí */
    if (kind === 'hollow' && !o.a) {
      var df = e.door, dns = df === 'n' || df === 's', dsg = (df === 'n' || df === 'w') ? -1 : 1, dL = dns ? o.w : o.d;
      var dnn = Math.max(1, Math.round((dL - 1.2) / 3.0)), best = null;
      for (var di = 0; di < dnn; di++) { var dal = -dL / 2 + (di + 0.5) * dL / dnn; if (Math.abs(dal - (o.dOff || 0)) < 0.8 && (best === null || Math.abs(dal - (o.dOff || 0)) < Math.abs(best - (o.dOff || 0)))) best = dal; }
      if (best !== null) {
        var dhalf = dns ? o.d / 2 : o.w / 2;
        e.dp = dns ? [o.x + best, o.z + dsg * dhalf] : [o.x + dsg * dhalf, o.z + best];
        e.dn = dns ? [0, dsg] : [dsg, 0];
      }
    }
    if ((o.shop && o.shop.sign) || o.poster) e.tags.push('poi');
    e.name = o.shop && o.shop.sign ? o.shop.sign : '';
    BLD21.push(e);
    /* dentro de un marco rígido (frame21) la puerta se crea al terminar de reubicar el sector */
    if (kind === 'hollow' && !INFRAME21) hollowDoor21(e);
  }
  /* puerta real del edificio entrable: hoja de DOORS_VGAI en el vano (1,5 × 2,4 m), centrada en el espesor del muro, que se
     abre hacia dentro con E (o sola si se acerca un PNJ) y cuyo colisionador sigue a la hoja. Antes el vano quedaba abierto y
     sólo había una hoja dibujada contra el muro interior: «puertas que no están y no funcionan». */
  /* hoja de puerta liviana: la de DOORS_VGAI trae ~13 mallas por puerta (jambas, dintel, tablones, herrajes) y no deja de ser un
     presupuesto de llamadas de dibujo en Android; se la reemplaza por UNA malla fusionada (jambas y dintel quedan dentro del muro) */
  function liteDoor21(d, col, glass) {
    try {
      var g = d.group, pv = d.pivot, w = d.width, h = d.height, i;
      for (i = g.children.length - 1; i >= 0; i--) if (g.children[i] !== pv) g.remove(g.children[i]);
      var leaf = pv.children[0];
      while (leaf.children.length) leaf.remove(leaf.children[leaf.children.length - 1]);
      var q = PB();
      pBox(q, w - 0.04, h - 0.04, 0.08, col || 0x62442a, 0, h / 2, 0, 0, 0, 0, 0.05);
      if (glass) pBox(q, w - 0.5, h * 0.34, 0.1, 0x7a8e98, 0, h * 0.70, 0, 0, 0, 0, 0.02);
      else { pBox(q, w * 0.72, 0.07, 0.1, 0x242424, -w * 0.10, h * 0.76, 0, 0, 0, 0, 0); pBox(q, w * 0.72, 0.07, 0.1, 0x242424, -w * 0.10, h * 0.24, 0, 0, 0, 0, 0); }
      pBox(q, 0.13, 0.05, 0.16, 0xc8a458, w / 2 - 0.12, h * 0.46, 0, 0, 0, 0, 0);
      pbMesh(q, leaf, VCM);
    } catch (e) { }
    return d;
  }
  /* Black Sky: los bots (BSBOT.list) están fuera de NPC11, así que el módulo de puertas no los ve y una puerta cerrada les cortaría el paso
     (y el botín de los interiores). Cada 0,2 s se abre la puerta de cualquier bot vivo que se acerque y se la mantiene abierta mientras siga ahí. */
  var BDT21 = 0;
  function botDoors21(dt, lv) {
    var D = window.DOORS_VGAI, B = window.BSBOT;
    if (!D || !D.list || !B || !B.list || !B.list.length) return;
    BDT21 -= dt || 0.016; if (BDT21 > 0) return; BDT21 = 0.2;
    for (var i = 0; i < D.list.length; i++) {
      var d = D.list[i]; if (d.level !== lv || d.locked) continue;
      var near = false;
      for (var j = 0; j < B.list.length && !near; j++) { var b = B.list[j]; if (b && b.alive && b.p && Math.abs(b.p.x - d.x) < 2.6 && Math.abs(b.p.z - d.z) < 2.6) near = true; }
      if (near) { if (!d.open) D.setDoorOpen(d, true, true); else if (d.aiTimer < 1.2) d.aiTimer = 1.2; }
    }
  }
  function hollowDoor21(e) {
    var D = window.DOORS_VGAI;
    if (!D || !D.addDoor || !e || !e.dp || !e.dn || CAP21) return null;
    var nx = e.dn[0], nz = e.dn[1], lx = e.dp[0] - nx * 0.17, lz = e.dp[1] - nz * 0.17;
    var wallX = Math.abs(nx) > 0.5, sw = (nx > 0 || nz > 0) ? 1 : -1;
    var d = D.addDoor({ id: 'v21_' + e.id, level: 21, kind: e.name ? 'wood_glass' : 'wood', x: X21 + lx, y: vfl21(lx, lz), z: lz, width: 1.5, height: 2.4,
      ry: wallX ? Math.PI / 2 : 0, swing: sw, open: false });
    if (d) { d.bld21 = e.id; e.doorId = d.id; liteDoor21(d, e.name ? 0x6a4a30 : 0x62442a, !!e.name); }
    return d;
  }

  /* ---------- piezas reutilizables: se construyen aisladas y se colocan en cualquier lugar ---------- */
  function inst21(build, x, z, ry, y) {
    var Q0 = Q21, S0 = SEC21, vg0 = V.g, ob0 = obstB.length, cv0 = covers.length, cap0 = CAP21, bid0 = BID21;
    var outer = new T.Group(), cap = new T.Group(), res = { g: outer, ob: [], cov: [], doors: [], loot: [], info: null };
    cap.position.x = -X21; outer.add(cap);
    Q21 = {}; SEC21 = 'pz'; V.g = cap; CAP21 = true;
    var Qn, err = null;
    try { res.info = build(); } catch (e) { err = e; }
    Qn = Q21; Q21 = Q0; SEC21 = S0; V.g = vg0; CAP21 = cap0; BID21 = bid0;
    if (err) { obstB.length = ob0; covers.length = cv0; throw err; }
    for (var k in Qn) {
      var q = Qn[k]; if (!q.L.length) continue;
      for (var li = 0; li < q.L.length; li++) q.L[li].x -= X21;
      var geo = pbGeo(q); try { triUV17(geo, TILE21[k.split('|')[1] || 'pl'] || 0.5); } catch (e2) { }
      var m = new T.Mesh(geo, material21(k.split('|')[1] || 'pl')); outer.add(m);
    }
    ry = ry || 0;
    var c = Math.round(Math.cos(ry)), s = Math.round(Math.sin(ry)), odd = Math.abs(s) === 1;
    obstB.splice(ob0).forEach(function (b) {
      var lx = b.x - X21, lz = b.z; b.x = x + lx * c + lz * s; b.z = z - lx * s + lz * c;
      if (odd) { var t = b.hw; b.hw = b.hd; b.hd = t; }
      obstB.push(b); res.ob.push(b);
    });
    covers.splice(cv0).forEach(function (b) {
      var lx = b.x - X21, lz = b.z; b.x = x + lx * c + lz * s; b.z = z - lx * s + lz * c; covers.push(b); res.cov.push(b);
    });
    outer.position.set(x, y || 0, z); outer.rotation.y = ry; scene.add(outer);
    res.quitar = function () {
      scene.remove(outer);
      res.ob.forEach(function (b) { var i = obstB.indexOf(b); if (i >= 0) obstB.splice(i, 1); });
      res.cov.forEach(function (b) { var i = covers.indexOf(b); if (i >= 0) covers.splice(i, 1); });
      try { if (typeof NV !== 'undefined') NV.sig = ''; } catch (e3) { }
    };
    try { if (typeof NV !== 'undefined') NV.sig = ''; } catch (e4) { }
    return res;
  }
  var PIECES21 = [];
  function regPiece21(p) {
    PIECES21.push(p);
    try { if (window.PIEZAS50 && window.PIEZAS50.reg) window.PIEZAS50.reg(p); } catch (e) { }
    return p;
  }
  function registerPieces21() {
    if (PIECES21.length) return;
    var rn = function (v, d) { return v === undefined ? d : v; };
    regPiece21({
      id: 'v21_casa_vecindad', nombre: 'Casa de vecindad XXI (vanos reales, tejado o azotea)', cat: 'casa', origen: 'nivel 21 · hs21',
      tags: ['building'], params: { w: [8, 22], d: [8, 20], fl: [1, 4], flat: [false, true] },
      crear: function (x, z, ry, o) {
        o = o || {};
        return inst21(function () {
          var oo = {}; for (var k in o) oo[k] = o[k];
          oo.x = 0; oo.z = 0; oo.w = rn(o.w, 12); oo.d = rn(o.d, 10); oo.fl = rn(o.fl, 2); oo.a = 0; oo.mat = o.mat || 'pl';
          hs21(oo); return { w: oo.w, d: oo.d };
        }, x, z, ry, o.y);
      }
    });
    regPiece21({
      id: 'v21_edificio_entrable', nombre: 'Edificio entrable XXI (puerta, escalera, planta alta, azotea)', cat: 'casa', origen: 'nivel 21 · hollow21',
      tags: ['building', 'interior', 'loot_spawn', 'poi'], params: { w: [14, 30], d: [10, 24], h: [6.6, 9.4], furn: ['fisher', 'curtiembre', 'almacen', 'aduana', 'estacion', 'fortaleza', 'evac'] },
      crear: function (x, z, ry, o) {
        o = o || {};
        var r = inst21(function () {
          var oo = {}; for (var k in o) oo[k] = o[k];
          oo.x = 0; oo.z = 0; oo.w = rn(o.w, 18); oo.d = rn(o.d, 12); oo.h = rn(o.h, 7); oo.a = 0; oo.door = o.door || 's'; oo.furn = o.furn || 'fisher'; oo.int = true;
          var K = hollow21(oo); return { loot: lootPts21(K, oo.w, oo.d, 3.17) };
        }, x, z, ry, o.y);
        var c = Math.round(Math.cos(ry || 0)), s = Math.round(Math.sin(ry || 0));
        r.loot = (r.info.loot || []).map(function (p) { return [x + p[0] * c + p[2] * s, p[1], z - p[0] * s + p[2] * c]; });
        return r;
      }
    });
    var cov = function (id, nombre, fn) {
      regPiece21({ id: id, nombre: nombre, cat: 'utileria', origen: 'nivel 21', tags: ['cover'], params: {}, crear: function (x, z, ry, o) { return inst21(function () { fn(o || {}); }, x, z, ry, (o || {}).y); } });
    };
    cov('v21_cobertura_sacos', 'Muro de sacos terreros (4 m)', function (o) { sandbag21(-2, 0, 2, 0, rn(o.h, 0.9)); });
    cov('v21_cobertura_cajas', 'Pila de cajas de madera', function (o) { crate21(0, 0, rn(o.n, 3), 0x5a4a32, 0); });
    cov('v21_cobertura_barriles', 'Grupo de barriles', function (o) { drum21(0, 0, rn(o.n, 3)); });
    regPiece21({
      id: 'v21_limite_zona', nombre: 'Límite de zona (balizas cada 12 m sobre un rectángulo)', cat: 'utileria', origen: 'nivel 21', tags: ['zone_boundary'], params: { w: [20, 400], d: [20, 400] },
      crear: function (x, z, ry, o) {
        o = o || {};
        return inst21(function () {
          var w = rn(o.w, 60), d = rn(o.d, 60);
          mt21('ru', function () {
            for (var i = 0; i < 4; i++) {
              var L = i % 2 ? d : w, n = Math.max(2, Math.round(L / 12));
              for (var j = 0; j <= n; j++) {
                var u = -L / 2 + L * j / n, px = i % 2 ? (i === 1 ? w / 2 : -w / 2) : u, pz = i % 2 ? u : (i === 0 ? -d / 2 : d / 2);
                bx21(0.18, 3.2, 0.18, 0xb03a2a, px, 1.6, pz); bx21(0.5, 0.4, 0.5, 0xd8c8a0, px, 3.4, pz);
              }
            }
          });
        }, x, z, ry, o.y);
      }
    });
    regPiece21({
      id: 'v21_punto_aparicion', nombre: 'Punto de aparición (sólo datos: devuelve .puntos)', cat: 'utileria', origen: 'nivel 21', tags: ['spawn_point'], params: {},
      crear: function (x, z, ry, o) {
        var g = new T.Group(); g.position.set(x, 0, z);
        return { g: g, ob: [], cov: [], doors: [], puntos: [{ x: x, z: z, ry: ry || 0 }], quitar: function () { } };
      }
    });
  }

  /* datos del mapa para un futuro Battle Royale (sólo datos, no implementa el modo) */
  function brData21() {
    var segs = routeList21(), spawns = [], i, tries = 0;
    for (i = 0; i < ROADS21.length && spawns.length < 40; i++) {
      var r = ROADS21[i], L = Math.hypot(r[2] - r[0], r[3] - r[1]);
      for (var d = 15; d < L - 10 && spawns.length < 40; d += 70) {
        var x = r[0] + (r[2] - r[0]) * d / L, z = r[1] + (r[3] - r[1]) * d / L;
        if (freeSpot21(x, z, 1.2, [], true)) spawns.push({ x: +x.toFixed(1), z: +z.toFixed(1) });
      }
    }
    var pois = ZONES21.map(function (Z) { return { id: Z[0], name: Z[1], x: Z[2], z: Z[3], r: Z[4], tags: ['poi'] }; });
    BLD21.forEach(function (b) { if (b.tags.indexOf('poi') >= 0 && b.name) pois.push({ id: b.id, name: b.name, x: b.x, z: b.z, r: Math.max(b.w, b.d) / 2 + 4, tags: ['poi', 'building'] }); });
    var loot = [];
    BLD21.forEach(function (b) { (b.loot || []).forEach(function (p) { loot.push({ b: b.id, x: p[0], y: p[1], z: p[2] }); }); });
    var cov = COVERS21.slice();
    covers.forEach(function (c) { if (c.x > X21 - 700 && c.x < X21 + 700) cov.push({ kind: 'base', x: +(c.x - X21).toFixed(1), z: +c.z.toFixed(1), r: c.r }); });
    return {
      version: 1, X21: X21,
      bounds: { xmin: -545, xmax: 545, zmin: -532, coast: COAST21, canal: CANAL21, nota: 'el mar está al sur (z mayor que la costa); norte = z negativo' },
      zone_boundary: { tipo: 'rectángulo de partida + círculos de cierre', inicio: { cx: 0, cz: -300, rx: 545, rz: 232 }, cierres: [{ cx: -80, cz: -266, r: 300 }, { cx: 62, cz: -250, r: 180 }, { cx: 285, cz: -335, r: 90 }] },
      pois: pois, buildings: BLD21.map(function (b) { return { id: b.id, kind: b.kind, x: b.x, z: b.z, w: b.w, d: b.d, h: b.h, rot: b.rot, tags: b.tags }; }),
      loot_spawn: loot, spawn_point: spawns, cover: cov, zones: ZONES21.map(function (Z) { return { id: Z[0], name: Z[1], cx: Z[2], cz: Z[3], r: Z[4] }; }), roads: ROADS21
    };
  }

  /* ==========================================================================
     18. API Y ARRANQUE
     ========================================================================== */
  var api = {
    version: 'V.GAI.1.0',
    mkDragon: function (k) { return dragon21(k); },
    X21: X21,
    V: V,
    AT21: AT21,
    CPS21: K21.cps,
    start: startLevel21,
    setPhase: function (p) { load21(p, true); },
    leave: leave21,
    qa: qa21,
    selfTest: selfTest21,
    build: buildVaresk21,
    mortar: function (x, z, n) { requestMortarFire21(x, z, n); },
    /* avance determinista de los trabajos con barra (recogidas); la prueba no
       depende de que el bucle de render vaya a 60 fps */
    workTick: workTick21,
    routes: K21.routes,
    vfl: vfl21,
    pieces: PIECES21,
    registerPieces: registerPieces21,
    inst: inst21,
    get br() { return brData21(); },
    landOK: landOK21, landClamp: landClamp21, coastZ: coastZ21, zep: zep21,
    buildings: BLD21,
    map: { roads: ROADS21 },
    /* extensiones: VARESK21.ext({ id, build(), load(ph, cp), tick(dt, pp), leave() }) */
    ext: function (o) { if (o && EXT21.indexOf(o) < 0) EXT21.push(o); return o; },
    liteDoor: liteDoor21, botDoors: botDoors21,
    /* utillaje de construcción para extensiones (coords locales del mapa, x sin X21) */
    kit: {
      marDress: marDress21,
      sec: function (id) { SEC21 = id; }, mt: mt21, bx: bx21, cy: cy21, ge: ge21, bm: bm21, ob: ob21, cv: cv21, kit: kit21, rn: rn21,
      landOK: landOK21, coastZ: coastZ21, segD: segD21, vfl: vfl21, roads: ROADS21, streets1: W1_STREETS, plaza: PLZ21, canal: CANAL21,
      tf: tf21, gates: GATEDEF21, routeList: routeList21, freeSpot: freeSpot21,
      crate: crate21, drum: drum21, sacks: sacks21, pallet: pallet21, handcart: handcart21, bicycle: bicycle21, net: net21,
      sandbag: sandbag21, crater: crater21, puddle: puddle21, wire: wire21, barbed: barbed21, tram: tram21, wagon: wagon21,
      crane: crane21, boat: boat21, lamp: lamp21, bench: bench21, poster: poster21, sign: sign21, signPost: signPost21,
      planks: barrelsAndPlanks21, hollow: hollow21, hs: hs21, fueltank: fueltank21,
      say: saySq, radio: radio21, sfx: sfx21, dust: dust21, marker: marker21, obj: obj21,
      /* Fase II (acontecimientos y objetivos secundarios): combate y apoyo reales del nivel */
      spFoe: spFoe21, foes: foes21, blast: blast21, shell: shell21, nearestFoe: nearestFoe21, losOk: losOk, V: V, at: at21,
      seaY: SEA_Y, piers: PIERS21, coast: COAST21,
      /* flora: cola de especies tropicales reemplazadas, edificios registrados y puntos de control */
      floraQ: function () { return FLQ21; }, bld: BLD21, cps: K21.cps, obstB: function () { return obstB; }, X21: X21
    }
  };
  window.VARESK21 = api;
  /* nivel 21: el cambio de arma alterna sólo entre el subfusil y el revólver Nagant */
  try {
    if (typeof swap === 'function' && !swap._v21) {
      var _sw21v = swap;
      swap = function () {
        if (typeof level !== 'undefined' && level === 21 && V.on && typeof playing !== 'undefined' && playing && !P.mg) {
          if (P.pzfOn) { P.pzfOn = false; return; }
          if (typeof VM13 !== 'undefined' && VM13.seq) return;
          P.cur = P.cur === 'smg' ? 'revolver' : 'smg'; P.rel = 0; P.reloading = null;
          try { if (typeof VM13 !== 'undefined') VM13.lift = 0; } catch (e) { }
          try { say(P.cur === 'smg' ? 'Subfusil Sturm V22K · cargador de 40 (9,9×26)' : 'Revólver Nagant M1895 · 7 recámaras', 1.2); } catch (e) { }
          return;
        }
        return _sw21v.apply(this, arguments);
      };
      swap._v21 = 1;
    }
  } catch (eSw) { }
  window.startLevel21 = startLevel21;
  window.AETH.vgai.varesk = api;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installHooks21);
  else installHooks21();
  /* reintento por si el DOM tarda */
  setTimeout(function () { try { installHooks21(); } catch (e) { } }, 900);
})();
