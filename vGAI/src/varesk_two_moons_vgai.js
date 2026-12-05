/* ============================================================================
   V.GAI.1.0 · OPERACIÓN «LAS DOS LUNAS» — EL ÚLTIMO MUELLE (NIVEL XXI)
   Misión completa de Aethrion 1922 en el puerto de VARESK (mapa nuevo, X21).

   - Siete sectores urbanos encadenados con rutas alternativas e interiores:
     I Barrio de los Pescadores · II Plaza de la Aduana · III Callejón de los
     Curtidores · IV Distrito de los Almacenes · V Estación Ferroportuaria ·
     VI Fortaleza del Muelle · VII Carretera de Evacuación · VIII El Último Muelle.
   - Combate urbano de corta distancia con bayoneta (jugador y Veyrn), granadas,
     MG08 utilizables, Panzerfaust (P.pzf del motor), blindado enemigo (VEH32),
     apoyo de morteros limitado por radio y contraataque con tiempo límite.
   - Evento cinematográfico ambiental continuo: noche de las dos lunas
     (nightSky/NIGHT de v16), zepelín, dracos, dragón, biplanos y fuego AA,
     sin bloquear nunca el control del jugador.
   - Reutiliza: house/road/rail (equivalentes v38), PB+pBox+pbGeo, mkMG08/MGS,
     sp13/veyrn32, npc11/arm13, AIR38, VEH32/tank32, mkCrate18, nightSky,
     mkFire/smoke/burst/trc16, obj9/feed/talk/end y CORE_VGAI.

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
    built: false, on: false, ph: 0, cpPh: 0, st: 0,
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
  var MOUND21 = [];   /* [x,z,r,h] montones de escombro transitables */

  function vfl21(x, z) {
    /* El puerto es una explanada: se mantiene a nivel 0 para que toda la
       arquitectura, los vehículos y las colisiones asienten exactamente.
       Sólo los montones de escombro aportan desnivel transitable. */
    var y = 0;
    for (var i = 0; i < MOUND21.length; i++) {
      var m = MOUND21[i];
      var d = Math.hypot(x - m[0], z - m[1]);
      if (d < m[2]) y += m[3] * (1 - sm21(d / m[2]));
    }
    return y;
  }
  function mound21(x, z, r, h) { MOUND21.push([x, z, r, h]); }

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
    var base = vfl21(x, z);
    var o = { x: X21 + x, z: z, hw: hw, hd: hd, h: h + base, y0: y0 || base };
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

  /* ventana con marco, alféizar, contraventanas y luz interior opcional */
  function winFront21(K, o, face, al, y, ww, hh, lit, backCol) {
    var th = o.th || 0.34;
    var sg = (face === 'n' || face === 's') ? (face === 'n' ? -1 : 1) : (face === 'w' ? -1 : 1);
    var out = (face === 'n' || face === 's') ? sg * (o.d / 2 + 0.02) : sg * (o.w / 2 + 0.02);
    var trim = o.trim || 0xd8ccb4;
    var put = function (sw, sh, sd, col, al2, yy, oo, rx, ry, rz, mat) {
      mt21(mat || 'wd', function () {
        if (face === 'n' || face === 's') K.b(sw, sh, sd, col, al2, yy, out + oo, rx, ry, rz);
        else K.b(sd, sh, sw, col, out + oo, yy, al2, rx, ry, rz);
      });
    };
    put(ww + 0.30, hh + 0.30, 0.10, trim, al, y, 0, 0, 0, 0, 'ml');
    put(ww, hh, 0.06, lit ? 0xd8a45a : (backCol || 0x14181c), al, y, 0.04, 0, 0, 0, 'gl');
    put(ww + 0.05, 0.06, 0.05, shade(trim, 0.86), al, y + hh * 0.16, 0.07, 0, 0, 0, 'wd');
    put(0.05, hh, 0.05, shade(trim, 0.86), al, y, 0.07, 0, 0, 0, 'wd');
    put(ww + 0.46, 0.10, 0.26, shade(trim, 0.9), al, y - hh / 2 - 0.10, 0.10, 0, 0, 0, 'ml');
    if (o.shut) {
      put(0.30, hh + 0.12, 0.05, o.shut, al - ww / 2 - 0.26, y, 0.11, 0, 0, 0, 'wd');
      put(0.30, hh + 0.12, 0.05, o.shut, al + ww / 2 + 0.26, y, 0.11, 0, 0, 0, 'wd');
    }
    if (lit) {
      /* halo cálido hacia el exterior */
      put(ww + 0.7, hh + 0.7, 0.02, 0x3a2a14, al, y, 0.02, 0, 0, 0, 'cl');
    }
  }

  /* ==========================================================================
     4.b DETALLE ARQUITECTÓNICO Y PROPS DE FACHADA
     ========================================================================== */

  /* dovelas de un arco de medio punto sobre la fachada */
  function arch21(K, o, face, al, y0, r, col) {
    var ns = face === 'n' || face === 's';
    var sg = (face === 'n' || face === 'w') ? -1 : 1;
    var out = ns ? sg * (o.d / 2 + 0.05) : sg * (o.w / 2 + 0.05);
    var n = 9;
    for (var i = 0; i < n; i++) {
      var a = Math.PI * (i + 0.5) / n;
      var u = Math.cos(a) * r, v = Math.sin(a) * r + y0;
      var seg = 0.30;
      if (ns) K.b(seg, r * 0.36, 0.22, col, al + u, v, out, 0, 0, -a + Math.PI / 2);
      else K.b(0.22, r * 0.36, seg, col, out, v, al + u, a - Math.PI / 2, 0, 0);
    }
    /* clave resaltada */
    if (ns) K.b(0.42, r * 0.42, 0.30, shade(col, 1.06), al, y0 + r, out);
    else K.b(0.30, r * 0.42, 0.42, shade(col, 1.06), out, y0 + r, al);
  }

  /* canalón y bajante de zinc con abrazaderas y codo */
  function drain21(K, o, face, al, h) {
    var ns = face === 'n' || face === 's';
    var sg = (face === 'n' || face === 'w') ? -1 : 1;
    var out = ns ? sg * (o.d / 2 + 0.16) : sg * (o.w / 2 + 0.16);
    mt21('wm', function () {
      for (var i = 0; i < Math.round(h / 0.9); i++) {
        if (ns) K.cy(0.07, 0.07, 1.0, 0x8a8a80, al, 0.9 + i * 1.0, out, 0, 0, 0, 6);
        else K.cy(0.07, 0.07, 1.0, 0x8a8a80, out, 0.9 + i * 1.0, al, 0, 0, 0, 6);
      }
      if (ns) {
        K.b(0.10, 0.10, 0.26, 0x6a6a62, al, 0.42, out - sg * 0.10);
        K.b(0.16, 0.20, 0.16, 0x6a6a62, al, h + 0.1, out);
        K.cy(0.10, 0.10, 0.5, 0x6a6a62, al, h - 0.1, out, 0, 0, 1.5708, 6);
      } else {
        K.b(0.26, 0.10, 0.10, 0x6a6a62, out - sg * 0.10, 0.42, al);
        K.b(0.16, 0.20, 0.16, 0x6a6a62, out, h + 0.1, al);
        K.cy(0.10, 0.10, 0.5, 0x6a6a62, out, h - 0.1, al, 0, 0, 1.5708, 6);
      }
    });
  }

  /* jardinera con flores bajo la ventana */
  function windowBox21(K, o, face, al, y, wide) {
    var ns = face === 'n' || face === 's';
    var sg = (face === 'n' || face === 'w') ? -1 : 1;
    var out = ns ? sg * (o.d / 2 + 0.34) : sg * (o.w / 2 + 0.34);
    mt21('wd', function () {
      if (ns) K.b(wide, 0.24, 0.30, 0x6a4a30, al, y, out);
      else K.b(0.30, 0.24, wide, 0x6a4a30, out, y, al);
    });
    for (var i = 0; i < 6; i++) {
      var u = al - wide / 2 + (i + 0.5) * wide / 6;
      var col = [0x8a3a3a, 0xb85a4a, 0xc8a24a, 0x7a3a5a][i % 4];
      if (ns) K.b(0.16, 0.22, 0.20, col, u, y + 0.20, out);
      else K.b(0.20, 0.22, 0.16, col, out, y + 0.20, u);
    }
  }

  /* sillares de esquina alternos (esquinazo) */
  function quoins21(K, o, h) {
    var w = o.w, d = o.d;
    mt21('st', function () {
      for (var c = 0; c < 4; c++) {
        var sx = (c === 0 || c === 2) ? -1 : 1;
        var sz = (c < 2) ? -1 : 1;
        for (var i = 0; i < Math.round(h / 0.62); i++) {
          var wide = (i % 2) ? 0.42 : 0.72;
          var hh = 0.58;
          K.b(wide, hh, wide, 0xcabfa8, sx * (w / 2 - wide / 2 + 0.06), 0.4 + i * 0.62, sz * (d / 2 - wide / 2 + 0.06));
        }
      }
    });
  }

  /* escaparate de comercio con marco de madera, cristal, toldo y rótulo */
  function shopFront21(o) {
    var K = kit21(o.x, o.z, o.a || 0), w = o.w, d = o.d;
    var face = o.face || 'n', ns = face === 'n' || face === 's';
    var sg = (face === 'n' || face === 'w') ? -1 : 1;
    var out = ns ? sg * (d / 2 + 0.02) : sg * (w / 2 + 0.02);
    var wide = o.wide || 4.4, al = o.off || 0;
    var y0 = 0, y1 = 2.9;
    var trim = o.trim || 0x5a3a24;
    mt21('wd', function () {
      /* marco */
      if (ns) {
        K.b(wide, 0.28, 0.34, trim, al, y1, out);
        K.b(0.26, y1, 0.34, trim, al - wide / 2, y1 / 2, out);
        K.b(0.26, y1, 0.34, trim, al + wide / 2, y1 / 2, out);
        K.b(wide, 0.22, 0.34, trim, al, 0.11, out);
        K.b(0.14, y1 - 0.4, 0.30, trim, al, y1 / 2, out);
      } else {
        K.b(0.34, 0.28, wide, trim, out, y1, al);
        K.b(0.34, y1, 0.26, trim, out, y1 / 2, al - wide / 2);
        K.b(0.34, y1, 0.26, trim, out, y1 / 2, al + wide / 2);
        K.b(0.34, 0.22, wide, trim, out, 0.11, al);
        K.b(0.30, y1 - 0.4, 0.14, trim, out, y1 / 2, al);
      }
    });
    mt21('gl', function () {
      if (ns) K.b(wide - 0.3, y1 - 0.42, 0.06, 0x9aa8b4, al, y1 / 2 + 0.06, out + sg * 0.06);
      else K.b(0.06, y1 - 0.42, wide - 0.3, 0x9aa8b4, out + sg * 0.06, y1 / 2 + 0.06, al);
    });
    /* mercancía tras el cristal */
    for (var i = 0; i < 4; i++) {
      var u = al - wide / 2 + 0.6 + i * (wide - 1.2) / 3;
      if (ns) K.b(0.30, 0.34 + r21() * 0.3, 0.26, [0x7a5a3a, 0x4a5a4a, 0x8a6a4a, 0x5a4a5a][i], u, 1.0 + r21() * 0.4, out - sg * 0.42);
      else K.b(0.26, 0.34 + r21() * 0.3, 0.30, [0x7a5a3a, 0x4a5a4a, 0x8a6a4a, 0x5a4a5a][i], out - sg * 0.42, 1.0 + r21() * 0.4, u);
    }
    /* umbral de piedra */
    mt21('ml', function () { K.b(ns ? wide + 0.3 : 0.9, 0.14, ns ? 0.9 : wide + 0.3, 0xc8c2b2, al, 0.07, out + sg * 0.3); });
    return K;
  }

  /* farol colgante bajo el dintel */
  function hangingLamp21(K, face, al, y, out) {
    mt21('wm', function () {
      K.b(0.06, 0.5, 0.06, 0x3a3a34, al, y, out);
      K.b(0.26, 0.05, 0.26, 0x3a3a34, al, y - 0.28, out);
    });
    mt21('gl', function () { K.b(0.20, 0.32, 0.20, 0xffd890, al, y - 0.48, out); });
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
  function furn21(K, o, kind, w, d, h1) {
    var y0 = 0.15;
    var put = function (u, v) { return K.P(u, v); };
    var box = function (bw, bh, bd, col, u, y, v, rx, ry, mat) {
      mt21(mat || 'wd', function () { K.b(bw, bh, bd, col, u, y, v, rx || 0, ry || 0, 0, 'c'); });
    };
    var light = function (u, y, v) {
      try {
        var m = new T.Mesh(new T.SphereGeometry(0.11, 8, 6),
          new T.MeshBasicMaterial({ color: 0xffd890 }));
        var p = put(u, v);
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
        box(3.2, 0.08, 0.55, 0x4a3424, -w / 2 + 2.2, 0.8 + r * 0.85, d / 2 - 0.9, 0, o.a);
        for (var b = 0; b < 7; b++) {
          box(0.26, 0.42, 0.4, [0x8a5a3a, 0x5a4a3a, 0x7a4a3a][b % 3], -w / 2 + 0.9 + b * 0.36, 0.85 + r * 0.85, d / 2 - 0.9, 0, o.a);
        }
      }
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
        var vp = put(-w / 2 + 2.6 + v * 3.4, d / 2 - 2.6);
        mt21('ml', function () { K.cy(1.05, 0.95, 0.9, 0x8a8478, vp[0], 0.45, vp[1], 0, 0, 0, 12); });
        mt21('ru', function () { K.cy(0.92, 0.92, 0.06, 0x3a2e22, vp[0], 0.86, vp[1], 0, 0, 0, 12); });
        ob21(vp[0], vp[1], 1.0, 1.0, 0.95);
      }
      /* bastidor con pieles */
      for (var s = -1; s <= 1; s += 2) box(0.10, 2.2, 0.10, 0x5a4228, w / 2 - 0.7, 1.1, s * 1.2, 0, o.a);
      box(0.10, 0.10, 2.6, 0x5a4228, w / 2 - 0.7, 2.1, 0, 0, o.a);
      for (var hd = 0; hd < 3; hd++) {
        mt21('lv', function () { K.b(0.06, 1.5, 0.9, 0x9a7a5a, w / 2 - 0.66, 1.35, -0.9 + hd * 0.9, 0.05, o.a, 0.04, 'c'); });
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
      sign21(bd[0], 2.5, bd[1] + 0.10, o.a + Math.PI, 2.0, 0.9, 'HORARIOS', 0xb8ac8c);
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
        ob21(bp3[0], bp3[1], 1.05, 0.45, 1.4);
      }
      var mt2 = put(2.6, -d / 2 + 2.6);
      box(2.4, 0.10, 1.3, 0x5a4228, mt2[0], 0.86, mt2[1], 0, o.a);
      for (var lg3 = -1; lg3 <= 1; lg3 += 2) {
        box(0.10, 0.84, 0.10, 0x4a3424, mt2[0] - 1.0, 0.42, mt2[1] + lg3 * 0.5, 0, o.a);
        box(0.10, 0.84, 0.10, 0x4a3424, mt2[0] + 1.0, 0.42, mt2[1] + lg3 * 0.5, 0, o.a);
      }
      box(1.0, 0.02, 0.7, 0xd8ccb0, mt2[0] - 0.3, 0.92, mt2[1], 0, o.a + 0.2, 'cl');
      box(0.7, 0.02, 0.5, 0xc8bca0, mt2[0] + 0.5, 0.92, mt2[1] + 0.2, 0, o.a - 0.3, 'cl');
      ob21(mt2[0], mt2[1], 1.2, 0.7, 0.9);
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

  /* ==========================================================================
     5. EDIFICIOS
     ========================================================================== */
  var PL21 = [0xd8c8a8, 0xcfb894, 0xc8b090, 0xd8c2a0, 0xc0a888, 0xbfae94, 0xd2bc9a];
  var TR21 = [0x9a4a32, 0x8a4030, 0x7a4a3a, 0x6a4a38, 0x8a5a3a];
  var SH21 = [0x2e5a52, 0x3a4a3a, 0x5a3a2a, 0x4a3a2a, 0x2a3a44];

  function roofGable21(K, o, h, w, d, rc, tc) {
    var rh = Math.min(d * 0.34, 3.2);
    var ang = Math.atan2(rh, d / 2), L = Math.hypot(d / 2, rh) + 0.5;
    return mt21('rf', function () {
      K.g(gTri17(), rc, 0, h, 0, 0, 0, 0, w, rh, d);
      for (var s = -1; s <= 1; s += 2) {
        K.b(w + 0.7, 0.16, L, shade(rc, 0.9), 0,
          h + rh / 2 + 0.02 * Math.cos(ang) - Math.sin(ang) * 0.2,
          s * (d / 4 + Math.sin(ang) * 0.2 + Math.cos(ang) * 0.2), s * ang, 0, 0, 'c');
        /* canaleja y alero con viga vista */
        K.b(w + 0.9, 0.10, 0.30, shade(rc, 0.74), 0, h + rh - 0.16, s * (d / 2 + 0.32));
      }
      for (var b = -1; b <= 1; b += 2) {
        for (var i = 0; i < 4; i++) {
          K.b(0.18, 0.18, d + 0.5, 0x5a4228, b * (w / 2 - 0.3), h + 0.12, 0, 0, 0, 0, 'c');
          break;
        }
      }
      mt21('ml', function () {
        K.b(w + 0.74, 0.18, 0.34, shade(tc || rc, 0.72), 0, h + rh + 0.05, 0);
        /* chimeneas de obra sobre la cumbrera */
        for (var ch = 0; ch < 2; ch++) {
          var cx = (ch ? 1 : -1) * w * 0.28;
          K.b(0.55, 0.9, 0.55, 0xc0b8a6, cx, h + rh + 0.4, 0);
          K.b(0.7, 0.12, 0.7, 0x8a8478, cx, h + rh + 0.86, 0);
        }
      });
      /* tejas salientes de la primera hilada */
      for (var i2 = 0; i2 < 3; i2++) {
        K.b(w + 0.9, 0.07, 0.36, shade(rc, 0.8), 0, h + 0.9 + i2 * (rh / 3.4), (d / 2 - 0.3) * (1 - i2 * 0.22));
        K.b(w + 0.9, 0.07, 0.36, shade(rc, 0.8), 0, h + 0.9 + i2 * (rh / 3.4), -(d / 2 - 0.3) * (1 - i2 * 0.22));
      }
      return rh;
    });
  }

  function balcony21(K, o, face, al, y, wide) {
    var th = o.th || 0.34, sg = (face === 'n' ? -1 : 1);
    var out = sg * (o.d / 2 + 0.55);
    var col = o.trim || 0xd0c4ac, rail = 0x2a2a28;
    mt21('ml', function () {
      K.b(wide, 0.14, 1.05, shade(col, 0.94), al, y, out);
      for (var s = -1; s <= 1; s += 2) {
        K.b(0.40, 0.10, 0.10, col, al + s * wide / 2, y + 0.06, out);
        K.b(0.06, 0.5, 0.4, col, al + s * wide / 2, y - 0.28, out - sg * 0.3);
      }
    });
    mt21('ru', function () {
      K.b(wide, 0.06, 0.06, rail, al, y + 0.98, out + sg * 0.5);
      K.b(wide, 0.06, 0.06, rail, al, y + 0.5, out + sg * 0.5);
      for (var i = 0; i <= 6; i++) {
        K.b(0.05, 1.0, 0.05, rail, al - wide / 2 + (i / 6) * wide, y + 0.55, out + sg * 0.5);
      }
      /* reja decorativa */
      for (var k = 0; k < 3; k++) {
        K.cy(0.14, 0.14, 0.04, 0x2a2a28, al - wide / 3 + k * wide / 3, y + 0.6, out + sg * 0.5, 1.5708, 0, 0, 10);
      }
    });
    /* ropa tendida */
    if (o.laundry !== false) {
      mt21('cl', function () {
        for (var j = 0; j < 3; j++) {
          var cx = al - wide * 0.3 + j * wide * 0.3;
          K.b(0.52, 0.7, 0.03, [0xd8d0e0, 0xc8c0a0, 0xa8b8c8][j], cx, y + 0.55, out + sg * 0.42);
        }
      });
    }
  }

  function awning21(K, o, face, al, y, wide) {
    var sg = (face === 'n' ? -1 : 1), col = [0x8a2e22, 0x2e4a5a, 0x5a4a2a][r21() * 3 | 0];
    mt21('cl', function () {
      /* lona acanalada: pequeños faldones para que no sea un plano */
      for (var f = 0; f < 5; f++) {
        K.b(wide / 5, 0.06, 1.5, shade(col, 0.92 + (f % 2) * 0.12), al - wide / 2 + (f + 0.5) * wide / 5, y - (f % 2 ? 0.06 : 0), sg * (o.d / 2 + 0.62), 0.30, 0, 0);
      }
      K.b(wide, 0.22, 0.06, shade(col, 0.8), al, y - 0.34, sg * (o.d / 2 + 1.34), 0, 0, 0);
    });
    mt21('ru', function () {
      for (var s = -1; s <= 1; s += 2) {
        K.b(0.05, 2.2, 0.05, 0x3a3a34, al + s * wide / 2, y - 1.05, sg * (o.d / 2 + 1.15));
      }
    });
  }

  /* casa de vecindad mediterránea con planta baja maciza y pisos altos */
  function hs21(o) {
    var wall = o.wall || PL21[(r21() * PL21.length) | 0];
    var trim = o.trim || shade(wall, 1.12);
    var rc = o.roofC || TR21[(r21() * TR21.length) | 0];
    var fl = o.fl || 2, h = o.h || (fl * 3.1 + 0.6);
    var w = o.w, d = o.d, a = o.a || 0;
    var K = kit21(o.x, o.z, a);
    var sh = o.shut || SH21[(r21() * SH21.length) | 0];
    var doorFace = o.door || 'n';
    var doors = o.doors || [[doorFace, 0, 1.4]];

    /* cuerpo */
    mt21(o.mat || 'pl', function () { K.b(w, h, d, wall, 0, h / 2, 0, 0, 0, 0, 'c'); });
    K.ob(0, 0, w / 2, d / 2, h + (o.flat ? 0.6 : 1.0));
    /* zócalo de piedra */
    mt21('st', function () {
      K.b(w + 0.24, 0.55, d + 0.24, shade(wall, 0.72), 0, 0.27, 0, 0, 0, 0);
      K.b(w + 0.30, 0.10, d + 0.30, shade(wall, 0.62), 0, 0.05, 0, 0, 0, 0);
    });
    /* cornisa y forjados */
    mt21('ml', function () {
      K.b(w + 0.34, 0.24, d + 0.34, trim, 0, h - 0.14, 0, 0, 0, 0);
      K.b(w + 0.20, 0.10, d + 0.20, shade(trim, 0.84), 0, h - 0.30, 0, 0, 0, 0);
      for (var f = 1; f < fl; f++) K.b(w + 0.16, 0.12, d + 0.16, shade(trim, 0.92), 0, (h / fl) * f, 0, 0, 0, 0);
      /* ménsulas bajo la cornisa */
      for (var mc = 0; mc < Math.round(w / 2.2); mc++) {
        K.b(0.16, 0.34, 0.34, shade(trim, 0.9), -w / 2 + 1.1 + mc * 2.2, h - 0.44, d / 2 + 0.06);
        K.b(0.16, 0.34, 0.34, shade(trim, 0.9), -w / 2 + 1.1 + mc * 2.2, h - 0.44, -(d / 2 + 0.06));
      }
    });
    /* esquinas de sillar en algunas casas */
    if (o.quoin) quoins21(K, o, h);

    /* cubierta */
    if (o.flat) {
      mt21('cc', function () {
        K.b(w + 0.4, 0.28, d + 0.4, shade(rc, 0.86), 0, h + 0.14, 0, 0, 0, 0);
        K.b(w + 0.5, 0.04, d + 0.5, shade(rc, 0.7), 0, h + 0.30, 0, 0, 0, 0);
      });
      mt21('ml', function () {
        for (var s = -1; s <= 1; s += 2) {
          K.b(w + 0.5, 0.62, 0.26, trim, 0, h + 0.42, s * (d / 2 + 0.08));
          K.b(0.26, 0.62, d + 0.5, trim, s * (w / 2 + 0.08), h + 0.42, 0);
        }
      });
      /* azotea: depósito, antena y sillas */
      if (r21() < 0.6) {
        mt21('wm', function () {
          K.cy(0.55, 0.55, 1.1, 0x4a4a44, (r21() - 0.5) * w * 0.5, h + 1.0, (r21() - 0.5) * d * 0.5, 0, 0, 0, 10);
        });
      }
      if (r21() < 0.5) {
        mt21('ru', function () {
          var ax = (r21() - 0.5) * w * 0.4, az = (r21() - 0.5) * d * 0.4;
          cy21(0.04, 0.04, 2.2, 0x3a3a34, ax, h + 1.2, az, 0, 0, 0, 5);
          bx21(0.9, 0.04, 0.04, 0x3a3a34, ax, h + 2.2, az);
          bx21(0.6, 0.04, 0.04, 0x3a3a34, ax, h + 2.0, az);
        });
      }
    } else {
      roofGable21(K, o, h, w, d, rc, trim);
    }
    /* chimenea */
    if (o.chimney !== false && r21() < 0.7) {
      var chh = (o.flat ? 1.3 : 2.2) + (r21() * 0.8);
      mt21('bk', function () {
        K.b(0.7, chh, 0.7, shade(wall, 0.9), (r21() - 0.5) * w * 0.55, h + chh / 2 - 0.2,
          (r21() - 0.5) * d * 0.5, 0, 0, 0, 'c');
      });
      mt21('ml', function () {
        K.b(0.9, 0.14, 0.9, 0x3a3a36, (r21() - 0.5) * w * 0.55, h + chh + 0.1, (r21() - 0.5) * d * 0.5);
        /* sombrerete de barro */
        K.cy(0.30, 0.22, 0.34, 0x7a4a34, (r21() - 0.5) * w * 0.55, h + chh + 0.3, (r21() - 0.5) * d * 0.5, 0, 0, 0, 8);
      });
    }

    /* ventanas y puertas por fachada */
    var faces = o.faces || 'nsew';
    var ww = o.ww || 0.92, wh = o.wh || 1.28;
    for (var fi = 0; fi < 4; fi++) {
      var face = 'nsew'.charAt(fi);
      if (faces.indexOf(face) < 0) continue;
      var ns = face === 'n' || face === 's';
      var L = ns ? w : d;
      var n = Math.max(1, Math.round((L - 1.2) / 2.9));
      for (var lv = 0; lv < fl; lv++) {
        for (var i = 0; i < n; i++) {
          var al = -L / 2 + (i + 0.5) * L / n;
          var y = lv * (h / fl) + 1.68;
          if (lv === 0) {
            var blocked = false;
            for (var dd = 0; dd < doors.length; dd++) {
              if (doors[dd][0] === face && Math.abs(doors[dd][1] - al) < doors[dd][2] / 2 + ww / 2 + 0.4) blocked = true;
            }
            if (blocked) continue;
          }
          var lit = r21() < (lv === 0 ? 0.10 : 0.26);
          winFront21(K, o, face, al, y, ww, wh, lit, o.int ? 0x241c14 : 0x14181c);
          if (lv > 0 && r21() < 0.34) balcony21(K, o, face, al, y - wh / 2 - 0.12, 2.1);
          if (lv === 0 && r21() < 0.30) awning21(K, o, face, al, y + wh / 2 + 0.35, 2.6);
        }
      }
    }
    /* puertas con marco de piedra, hoja de madera y herrajes */
    for (var dqi = 0; dqi < doors.length; dqi++) {
      var q = doors[dqi];
      var qns = q[0] === 'n' || q[0] === 's';
      var qsg = (q[0] === 'n' || q[0] === 'w') ? -1 : 1;
      var qout = qns ? qsg * (d / 2 + 0.03) : qsg * (w / 2 + 0.03);
      var qh = 2.35;
      mt21('ml', function () {
        if (qns) {
          K.b(q[2] + 0.34, 0.16, 0.34, trim, q[1], qh + 0.08, qout);
          K.b(0.18, qh, 0.3, trim, q[1] - q[2] / 2 - 0.1, qh / 2, qout);
          K.b(0.18, qh, 0.3, trim, q[1] + q[2] / 2 + 0.1, qh / 2, qout);
        } else {
          K.b(0.34, 0.16, q[2] + 0.34, trim, qout, qh + 0.08, q[1]);
          K.b(0.3, qh, 0.18, trim, qout, qh / 2, q[1] - q[2] / 2 - 0.1);
          K.b(0.3, qh, 0.18, trim, qout, qh / 2, q[1] + q[2] / 2 + 0.1);
        }
      });
      mt21('wd', function () {
        if (qns) {
          K.b(q[2], 0.62, 0.10, 0x4a3020, q[1], qh - 0.36, qout);
          K.b(q[2], 0.90, 0.10, 0x4a3020, q[1], qh * 0.40, qout);
          K.b(q[2] - 0.16, 0.06, 0.12, 0x3a2416, q[1], qh - 0.70, qout);
          K.b(0.16, qh, 0.10, 0x3a2416, q[1] - q[2] / 2 + 0.08, qh / 2, qout);
          K.b(0.16, qh, 0.10, 0x3a2416, q[1] + q[2] / 2 - 0.08, qh / 2, qout);
        } else {
          K.b(0.10, 0.62, q[2], 0x4a3020, qout, qh - 0.36, q[1]);
          K.b(0.10, 0.90, q[2], 0x4a3020, qout, qh * 0.40, q[1]);
          K.b(0.12, 0.06, q[2] - 0.16, 0x3a2416, qout, qh - 0.70, q[1]);
          K.b(0.10, qh, 0.16, 0x3a2416, qout, qh / 2, q[1] - q[2] / 2 + 0.08);
          K.b(0.10, qh, 0.16, 0x3a2416, qout, qh / 2, q[1] + q[2] / 2 - 0.08);
        }
      });
      mt21('ru', function () {
        if (qns) K.b(0.10, 0.10, 0.10, 0x8a7a4a, q[1] + q[2] / 2 - 0.26, qh * 0.52, qout + qsg * 0.06);
        else K.b(0.10, 0.10, 0.10, 0x8a7a4a, qout + qsg * 0.06, qh * 0.52, q[1] - q[2] / 2 + 0.26);
      });
      mt21('ml', function () { K.b(1.1, 0.16, 1.1, shade(trim, 0.8), 0, 0.06, 0, 0, 0, 0); });
      if (o.arch) arch21(K, o, q[0], q[1], qh + 0.10, q[2] / 2 + 0.14, trim);
    }
    /* coberturas exteriores */
    if (o.cv !== false) {
      for (var sc = -1; sc <= 1; sc += 2) for (var tc2 = -1; tc2 <= 1; tc2 += 2) {
        var pp = K.P(sc * (w / 2 + 1.1), tc2 * (d / 2 + 1.1));
        cv21(pp[0], pp[1], 1.2);
      }
    }

    /* ---------- detalles de fachada ---------- */
    if (o.drain !== false) drain21(K, o, doorFace === 'n' ? 's' : 'n', w / 2 - 0.35, h);
    if (o.boxes) {
      var bf = o.boxFace || doorFace;
      var bL = (bf === 'n' || bf === 's') ? w : d;
      for (var bvi = 0; bvi < 2; bvi++) windowBox21(K, o, bf, -bL / 4 + bvi * bL / 2, 1.42, 1.5);
    }
    if (o.shop) {
      var sf = o.shop.face || doorFace;
      var sK = shopFront21({
        x: o.x, z: o.z, a: a, w: w, d: d, face: sf,
        off: o.shop.off || 0, wide: o.shop.wide || 4.4,
        trim: o.shop.trim || 0x5a3a24
      });
      if (o.shop.sign) {
        var sny = 3.35, sp = K.P(o.shop.off || 0, (sf === 'n' || sf === 'w') ? -(d / 2 + 0.16) : (d / 2 + 0.16));
        if (sf === 'e' || sf === 'w') sp = K.P((sf === 'w' ? -(w / 2 + 0.16) : (w / 2 + 0.16)), o.shop.off || 0);
        sign21(sp[0], sny, sp[1], a + (sf === 'n' ? 0 : sf === 's' ? Math.PI : sf === 'w' ? -Math.PI / 2 : Math.PI / 2), o.shop.wide ? Math.min(4.0, o.shop.wide - 0.4) : 3.6, 0.66, o.shop.sign, o.shop.col);
        hangingLamp21(K, sf, (o.shop.off || 0) - (o.shop.wide || 4.4) / 2 - 0.5, 2.9, (sf === 'n' || sf === 'w') ? -(d / 2 + 0.55) : (d / 2 + 0.55));
      }
    }
    /* cartel de chapa clavado en la fachada */
    if (o.plate) {
      var pl = K.P(-w / 4, (doorFace === 'n' || doorFace === 'w') ? -(d / 2 + 0.08) : (d / 2 + 0.08));
      sign21(pl[0], 3.0, pl[1], a + (doorFace === 'n' ? 0 : doorFace === 's' ? Math.PI : doorFace === 'w' ? -Math.PI / 2 : Math.PI / 2), 1.5, 0.5, o.plate, 0x8a7a4a);
    }
    if (o.poster) {
      var pst = K.P(w / 4 + 0.6, (doorFace === 'n' || doorFace === 'w') ? -(d / 2 + 0.04) : (d / 2 + 0.04));
      poster21(pst[0], 1.75, pst[1], a + (doorFace === 'n' ? 0 : doorFace === 's' ? Math.PI : doorFace === 'w' ? -Math.PI / 2 : Math.PI / 2), 0.9, 1.25, o.poster);
    }
    return K;
  }

  /* edificio ENTRABLE: planta baja hueca con puertas y ventanas reales,
     escalera interior, planta alta con balcón y azotea */
  function hollow21(o) {
    var wall = o.wall || PL21[(r21() * PL21.length) | 0];
    var trim = o.trim || shade(wall, 1.14);
    var rc = o.roofC || TR21[(r21() * TR21.length) | 0];
    var w = o.w, d = o.d, a = o.a || 0, h = o.h || 6.6;
    var h1 = 3.15, h2 = h;
    var K = kit21(o.x, o.z, a);
    var th = 0.34;
    var sh = o.shut || SH21[(r21() * SH21.length) | 0];
    var doorFace = o.door || 'n';
    var dOff = o.dOff || 0;
    var doorW = 1.5;

    /* suelos y techo */
    mt21(o.floor || 'fl', function () {
      K.b(w - 0.2, 0.14, d - 0.2, 0x5a4634, 0, 0.07, 0, 0, 0, 0, 'c');
    });
    mt21('cc', function () {
      K.b(w - 0.2, 0.26, d - 0.2, shade(wall, 0.82), 0, h1, 0, 0, 0, 0);
      /* hueco de escalera en el forjado */
      K.b(2.6, 0.28, 3.2, 0x101010, w / 2 - 2.0, h1, -d / 2 + 2.1);
    });
    /* vigas de madera del techo */
    mt21('wd', function () {
      for (var bm = 0; bm < Math.round(d / 1.6); bm++) {
        K.b(w - 0.4, 0.16, 0.16, 0x4a3424, 0, h1 - 0.2, -d / 2 + 0.8 + bm * 1.6, 0, 0, 0, 'c');
      }
    });

    if (o.fl && o.fl > 1) {
      mt21(o.floor2 || 'fl', function () {
        K.b(w - 0.2, 0.14, d - 0.2, 0x5a4634, 0, h2 - 0.06, 0, 0, 0, 0, 'c');
      });
    }

    /* muros por fachada con huecos */
    var faces = o.faces || 'nsew';
    for (var f = 0; f < 4; f++) {
      var face = 'nsew'.charAt(f);
      if (faces.indexOf(face) < 0) continue;
      var ns = face === 'n' || face === 's';
      var L = ns ? w : d;
      var holes = [];
      var n = Math.max(1, Math.round((L - 1.2) / 3.0));
      for (var i = 0; i < n; i++) {
        var al = -L / 2 + (i + 0.5) * L / n;
        var isDoor = (face === doorFace && Math.abs(al - dOff) < doorW / 2 + 0.05);
        if (isDoor) {
          holes.push([al - doorW / 2, al + doorW / 2, 0, 2.4]);
        } else {
          holes.push([al - 0.55, al + 0.55, 1.0, 2.35]);
        }
        /* ventanas de la planta alta */
        if (h2 - h1 > 2.2) {
          holes.push([al - 0.5, al + 0.5, h1 + 0.9, h1 + 2.2]);
        }
      }
      /* separar el muro en dos tramos para respetar las esquinas */
      var off = ns ? (face === 'n' ? -(d / 2 - th / 2) : (d / 2 - th / 2))
        : (face === 'w' ? -(w / 2 - th / 2) : (w / 2 - th / 2));
      var segs = wall21(K, face, L, th, 0, h2, wall, holes, 'c');
      /* desplazar los segmentos a su plano */
      for (var si = 0; si < segs.length; si++) { segs[si].off = off; }
      if (ns) {
        for (var q2 = 0; q2 < segs.length; q2++) {
          var s2 = segs[q2];
          var L2 = s2[1] - s2[0], H2 = s2[3] - s2[2];
          if (L2 < 0.04 || H2 < 0.04) continue;
          mt21(o.mat || 'pl', function () {
            K.b(L2, H2, th, wall, (s2[0] + s2[1]) / 2 - L / 2, (s2[2] + s2[3]) / 2, off, 0, 0, 0, 'c');
          });
        }
      } else {
        for (var q3 = 0; q3 < segs.length; q3++) {
          var s3 = segs[q3];
          var L3 = s3[1] - s3[0], H3 = s3[3] - s3[2];
          if (L3 < 0.04 || H3 < 0.04) continue;
          mt21(o.mat || 'pl', function () {
            K.b(th, H3, L3, wall, off, (s3[2] + s3[3]) / 2, (s3[0] + s3[1]) / 2 - L / 2, 0, 0, 0, 'c');
          });
        }
      }
      /* colliders de los tramos macizos */
      for (var oi = 0; oi < segs.length; oi++) {
        var so = segs[oi];
        if ((so[3] - so[2]) < 1.6) continue;
        if (ns) K.ob((so[0] + so[1]) / 2 - L / 2, off, (so[1] - so[0]) / 2, th / 2, so[3], so[2]);
        else K.ob(off, (so[0] + so[1]) / 2 - L / 2, th / 2, (so[1] - so[0]) / 2, so[3], so[2]);
      }
      /* marcos y contraventanas en las ventanas de planta alta */
      for (var vi = 0; vi < n; vi++) {
        var av = -L / 2 + (vi + 0.5) * L / n;
        var yy = h1 + 1.55;
        var outb = ns ? (face === 'n' ? -(d / 2 + 0.02) : (d / 2 + 0.02))
          : (face === 'w' ? -(w / 2 + 0.02) : (w / 2 + 0.02));
        var tr = trim;
        if (ns) {
          K.b(1.3, 1.7, 0.08, tr, av, yy, outb);
          K.b(1.05, 1.45, 0.07, r21() < 0.35 ? 0xd8a45a : 0x101418, av, yy, outb + Math.sign(outb) * 0.03);
          K.b(1.5, 0.1, 0.24, shade(tr, 0.88), av, yy - 0.9, outb + Math.sign(outb) * 0.1);
        } else {
          K.b(0.08, 1.7, 1.3, tr, outb, yy, av);
          K.b(0.07, 1.45, 1.05, r21() < 0.35 ? 0xd8a45a : 0x101418, outb + Math.sign(outb) * 0.03, yy, av);
          K.b(0.24, 0.1, 1.5, shade(tr, 0.88), outb + Math.sign(outb) * 0.1, yy - 0.9, av);
        }
        if (r21() < 0.45) balcony21(K, o, face, av, h1 + 0.55, 2.2);
      }
    }

    /* muro interior de la planta baja: papel pintado y zócalo de madera */
    mt21('inn', function () {
      var inTh = 0.05, inH = h1 - 0.34;
      for (var wf = 0; wf < 4; wf++) {
        var wface = 'nsew'.charAt(wf);
        var wns = wface === 'n' || wface === 's';
        var wL = wns ? w : d;
        var wOff = wns ? (wface === 'n' ? -(d / 2 - th - inTh) : (d / 2 - th - inTh))
          : (wface === 'w' ? -(w / 2 - th - inTh) : (w / 2 - th - inTh));
        /* deja libres el vano de la puerta y los huecos de ventana */
        var nSeg = Math.max(1, Math.round((wL - 1.2) / 3.0));
        for (var wsr = 0; wsr < nSeg; wsr++) {
          var wu = -wL / 2 + (wsr + 0.5) * wL / nSeg;
          if (wface === doorFace && Math.abs(wu - dOff) < doorW / 2 + 0.9) continue;
          var segW = wL / nSeg - 0.5;
          if (wns) K.b(segW, inH, inTh, 0xcfc7b6, wu, inH / 2 + 0.16, wOff, 0, 0, 0, 'c');
          else K.b(inTh, inH, segW, 0xcfc7b6, wOff, inH / 2 + 0.16, wu, 0, 0, 0, 'c');
        }
      }
    });
    mt21('wd', function () {
      var inTh2 = 0.09;
      for (var wf2 = 0; wf2 < 4; wf2++) {
        var wface2 = 'nsew'.charAt(wf2);
        var wns2 = wface2 === 'n' || wface2 === 's';
        var wL2 = wns2 ? w : d;
        var wOff2 = wns2 ? (wface2 === 'n' ? -(d / 2 - th - inTh2) : (d / 2 - th - inTh2))
          : (wface2 === 'w' ? -(w / 2 - th - inTh2) : (w / 2 - th - inTh2));
        if (wns2) K.b(wL2 - 0.3, 0.30, inTh2, 0x5a4028, 0, 0.30, wOff2, 0, 0, 0, 'c');
        else K.b(inTh2, 0.30, wL2 - 0.3, 0x5a4028, wOff2, 0.30, 0, 0, 0, 0, 'c');
      }
    });

    /* cornisas y cubierta */
    mt21('ml', function () {
      K.b(w + 0.3, 0.24, d + 0.3, trim, 0, h2 - 0.12, 0, 0, 0, 0);
      for (var sr = -1; sr <= 1; sr += 2) {
        K.b(w + 0.5, 0.55, 0.24, trim, 0, h2 + 0.4, sr * (d / 2 + 0.06));
        K.b(0.24, 0.55, d + 0.5, trim, sr * (w / 2 + 0.06), h2 + 0.4, 0);
      }
    });
    mt21('cc', function () {
      K.b(w + 0.42, 0.26, d + 0.42, shade(rc, 0.8), 0, h2 + 0.1, 0, 0, 0, 0);
      K.b(w + 0.3, 0.03, d + 0.3, shade(rc, 0.66), 0, h2 + 0.24, 0, 0, 0, 0);
    });

    /* escalera interior al fondo, subiendo por el eje u */
    var sx = -w / 2 + 1.4, sz0 = d / 2 - 1.2;
    for (var st2 = 0; st2 < 9; st2++) {
      var yy2 = (h1 / 9) * (st2 + 1);
      mt21('wd', function () {
        K.b(2.2, 0.20, 0.62, 0x6a5540, sx + 0.2, yy2 - 0.1, sz0 - st2 * 0.52, 0, 0, 0, 'c');
        K.b(2.2, 0.05, 0.66, 0x7a6548, sx + 0.2, yy2 - 0.01, sz0 - st2 * 0.52, 0, 0, 0, 'c');
      });
      if (st2 === 0 || st2 === 8) mt21('ru', function () { K.b(0.08, 1.0, 3.0, 0x3a3a34, sx - 1.0, yy2 + 0.2, sz0 - 2.1); });
    }
    mt21('wd', function () { K.b(2.3, 0.22, 1.6, 0x6a5540, sx + 0.2, h1 + 0.02, sz0 - 3.6, 0, 0, 0, 'c'); });
    /* colisión escalonada de la escalera (permite subir con [Espacio]) */
    for (var sc2 = 0; sc2 < 9; sc2++) {
      var spt = K.P(sx + 0.2, sz0 - sc2 * 0.52);
      var sTop = (h1 / 9) * (sc2 + 1);
      ob21(spt[0], spt[1], 1.1, 0.33, sTop, Math.max(0, sTop - 1.0), true);
    }

    /* mobiliario propio del oficio del sector */
    furn21(K, o, o.furn || 'fisher', w, d, h1);
    /* escombros y polvo */
    var fu = function (u, v) { return K.P(u, v); };
    for (var rb = 0; rb < 5; rb++) {
      var p3 = fu((r21() - 0.5) * (w - 1.2), (r21() - 0.5) * (d - 1.2));
      mt21('gr', function () {
        bx21(0.3 + r21() * 0.5, 0.14, 0.3 + r21() * 0.4, 0x8a8478, p3[0], 0.08, p3[1], r21() * 0.4, r21() * 3, 0, 'r');
      });
    }
    /* puerta entreabierta */
    var dp = K.P(dOff, -(d / 2 - 0.2));
    mt21('wd', function () { bx21(0.08, 2.3, 1.4, 0x4a3020, dp[0] + 0.55, 1.15, dp[1] + 0.4, 0, a + 1.1, 0, 'c'); });
    /* lámpara colgante del techo */
    mt21('ru', function () { bx21(0.03, 0.7, 0.03, 0x2a2a28, 0, h1 - 0.55, 0); });
    try {
      var lb = new T.Mesh(new T.SphereGeometry(0.10, 8, 6), new T.MeshBasicMaterial({ color: 0xffd890 }));
      lb.position.set(X21 + o.x, h1 - 0.95, o.z);
      V.g.add(lb);
    } catch (eLamp) { }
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
      mt21(mat || 'cb', function () {
        bx21(w, 0.12, L / n + 0.7, col || 0x6a665e, x, vfl21(x, z) + 0.02, z, 0, ry, 0, 'r');
      });
      /* bordillo de acera */
      if (w < 20) {
        mt21('ml', function () {
          bx21(w + 0.5, 0.16, L / n + 0.7, 0xb0aa9a, x, vfl21(x, z) + 0.05, z, 0, ry, 0, 'r');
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
    ob21(x + 1.0, z + 0.4, 1.6, 0.9, 0.75);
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
  function lamp21(x, z, h) {
    h = h || 5.4;
    var y = vfl21(x, z);
    cy21(0.10, 0.13, h, 0x2a2c2a, x, y + h / 2, z, 0, 0, 0, 6);
    bx21(0.9, 0.1, 0.1, 0x2a2c2a, x + 0.4, y + h, z);
    bx21(0.34, 0.3, 0.34, 0xffe0a0, x + 0.8, y + h - 0.18, z, 0, 0, 0, 'c');
    ob21(x, z, 0.2, 0.2, h);
  }
  function palm21(x, z, h) {
    h = h || 8;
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
  var K21 = {
    routes: {}, spawn: [8, 70], truckAt: [112, -962],
    cps: [[8, 70], [6, -78], [0, -196], [-26, -372], [0, -540], [-24, -706], [4, -836], [108, -946]]
  };

  function ground21() {
    SEC21 = 'g0';
    var seg = G21detail();
    var W = 360, D = 1180;
    var geo = new T.PlaneGeometry(W, D, seg.x, seg.z);
    geo.rotateX(-1.5708);
    var pos = geo.attributes.position;
    var col = new Float32Array(pos.count * 3);
    var c = new T.Color();
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i) + 18, z = pos.getZ(i) - 460;
      var y = vfl21(x, z);
      pos.setY(i, y);
      var n = Math.sin(x * 0.09) * Math.cos(z * 0.07) + Math.sin(x * 0.31 + z * 0.2) * 0.4;
      var base = z > -320 ? 0x4a463c : 0x3e3c36;
      c.setHex(base).multiplyScalar(0.86 + n * 0.12 + (Math.abs(x) > 100 ? -0.06 : 0));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    var tx = new T.CanvasTexture(tex21('tr'));
    try {
      tx.wrapS = tx.wrapT = T.RepeatWrapping;
      tx.repeat.set(64, 200);
      tx.anisotropy = renderer.capabilities.getMaxAnisotropy();
    } catch (e) { }
    var m = new T.Mesh(geo, new T.MeshPhongMaterial({
      vertexColors: true, map: tx, bumpMap: tx, bumpScale: 0.18,
      specular: 0x0c0c0c, shininess: 2
    }));
    m.position.set(X21 + 18, 0, -460);
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    V.g.add(m);
    V.ground = m;

    /* mar con ondulación y brillo lunar */
    var wtx = new T.CanvasTexture(tex21('wa'));
    try {
      wtx.wrapS = wtx.wrapT = T.RepeatWrapping;
      wtx.repeat.set(90, 110);
      wtx.anisotropy = renderer.capabilities.getMaxAnisotropy();
    } catch (e) { }
    var sea = new T.Mesh(new T.PlaneGeometry(1400, 1500),
      new T.MeshPhongMaterial({
        color: 0x16202c, map: wtx, specular: 0x4a5a72,
        shininess: 42, bumpMap: wtx, bumpScale: 0.35
      }));
    sea.rotation.x = -1.5708;
    sea.position.set(X21 + 780, SEA_Y, -480);
    V.g.add(sea);
    V.sea = sea;
    /* reflejo lunar sobre el agua */
    var refl = new T.Mesh(new T.PlaneGeometry(60, 700),
      new T.MeshBasicMaterial({
        color: 0x9fb4d8, transparent: true, opacity: 0.10,
        blending: T.AdditiveBlending, depthWrite: false
      }));
    refl.rotation.x = -1.5708;
    refl.position.set(X21 + 210, SEA_Y + 0.05, -430);
    V.g.add(refl);
    V.seaRefl = refl;
  }
  function G21detail() {
    var D = typeof G !== 'undefined' && G.detail !== undefined ? +G.detail : 1;
    return D === 0 ? { x: 34, z: 90 } : D === 1 ? { x: 54, z: 150 } : { x: 76, z: 210 };
  }

  function quay21() {
    SEC21 = 'sea';
    /* muro del muelle: sillar, cornisa y pavimento de losas */
    mt21('st', function () {
      bx21(8, 3.4, 1160, 0x7a7468, 118, -1.0, -460, 0, 0, 0, 'c');
      bx21(8.4, 0.3, 1160, 0x8a8478, 118, 0.6, -460, 0, 0, 0, 'c');
      for (var zz = 88; zz > -1000; zz -= 8) {
        bx21(8.2, 0.06, 7.6, 0x8e887a, 118, 0.64, zz, 0, 0, 0, 'r');
      }
    });
    /* bolardos */
    mt21('ru', function () {
      for (var z = 90; z > -1000; z -= 12) {
        cy21(0.24, 0.3, 0.7, 0x3a3a34, 114, 0.9, z, 0, 0, 0, 8, 'c');
        cy21(0.34, 0.34, 0.10, 0x4a4a42, 114, 1.24, z, 0, 0, 0, 8);
      }
      /* escalerillas y defensas */
      for (var z2 = 60; z2 > -980; z2 -= 40) {
        bx21(0.5, 2.6, 3.0, 0x4a4a42, 121.5, -1.2, z2, 0, 0, 0, 'c');
        bx21(3.0, 0.6, 0.6, 0x2a2a26, 116.6, -1.6, z2 + 14, 0, 0, 0, 'c');
        for (var rz = 0; rz < 5; rz++) bx21(0.42, 0.06, 0.06, 0x2a2a26, 121.5, -0.3 - rz * 0.5, z2 - 1.2, 0, 0, 0);
      }
    });
    /* cabos de amarre y cajas de aparejo en el borde */
    for (var cz = 80; cz > -960; cz -= 44) {
      mt21('cl', function () {
        cy21(0.28, 0.28, 0.18, 0x8a8266, 114.9, 0.72, cz + 3, 0, 0, 0, 10);
        cy21(0.22, 0.22, 0.16, 0x7a7256, 114.4, 0.74, cz + 4.1, 0, 0, 0, 10);
      });
    }
    /* barco mercante hundido en la dársena */
    var g = new T.Group(), q = PB();
    pBox(q, 12, 5, 46, 0x2e3234, 0, 1.5, 0);
    pBox(q, 10, 3, 14, 0x3a3e40, 0, 5, -12);
    pBox(q, 0.6, 16, 0.6, 0x2a2e30, 0, 8, -4);
    var mesh = pbMesh(q, g, VCM);
    g.position.set(X21 + 172, SEA_Y, -760);
    g.rotation.set(0.14, 0.5, 0.22);
    V.g.add(g);
    V.wreck = g;
  }

  /* ---------------------------------------------------------------- SECTOR I */
  function secFisher21() {
    SEC21 = 's1';
    var zs = [72, 57, 42, 27, 12, -3, -18];
    var shopsW = ['PESCADERÍA', 'POSADA DEL MUELLE', 'TABACOS', 'FERRETERÍA', null, null, 'PANADERÍA'];
    var shopsE = [null, 'CARNICERÍA', null, 'SEGUROS MARÍTIMOS', null, 'FARMACIA', null];
    for (var i = 0; i < zs.length; i++) {
      var shopW = shopsW[i] ? { face: 'e', wide: 4.2, sign: shopsW[i], off: 0.4 } : null;
      if (i === 5) {
        hollow21({
          x: -9, z: zs[i], w: 13, d: 12, a: 0.02, h: 6.8, fl: 2, door: 'e', dOff: 0.6, int: true,
          furn: 'fisher', mat: 'pl', floor: 'fl', boxes: true, arch: true, poster: 'a'
        });
      } else {
        hs21({
          x: -9, z: zs[i], w: 13, d: 12, a: (r21() - 0.5) * 0.05, fl: i % 3 === 0 ? 3 : 2, door: 'e',
          shop: shopW, boxes: i % 2 === 0, quoin: i % 3 === 0, arch: i === 1,
          mat: i === 2 ? 'bk' : 'pl', plate: i === 4 ? 'CASA DEL FARERO' : null
        });
      }
      if (i !== 2) {
        var shopE = shopsE[i] ? { face: 'w', wide: 4.2, sign: shopsE[i], off: -0.2 } : null;
        if (i === 3) hollow21({
          x: 27, z: zs[i] + 6, w: 14, d: 12, h: 7.2, fl: 2, door: 'w', dOff: -0.4, int: true,
          furn: 'fisher', mat: 'pl', floor: 'ti', poster: 'c', arch: true
        });
        else hs21({
          x: 27, z: zs[i] + 6, w: 14, d: 12, fl: i % 2 ? 2 : 3, door: 'w',
          shop: shopE, boxes: i % 3 === 0, quoin: i % 2 === 0, mat: i === 1 ? 'bk' : 'pl'
        });
      }
    }
    /* capilla y casa del farero al este */
    hs21({
      x: 62, z: 48, w: 18, d: 16, fl: 2, flat: true, door: 'w', wall: 0xd8ccb0,
      mat: 'st', arch: true, plate: 'CAPILLA DE SAN VARESK', floor: 'ti'
    });
    /* pórtico de la capilla con columnas */
    mt21('st', function () {
      for (var pc = -1; pc <= 1; pc++) cy21(0.24, 0.28, 3.4, 0xd8ccb0, 53.4, vfl21(53, 48) + 1.7, 48 + pc * 2.6, 0, 0, 0, 10, 'c');
      bx21(3.2, 0.30, 7.6, 0xd0c4a8, 53.4, vfl21(53, 48) + 3.5, 48, 0, 0, 0, 'c');
    });
    cy21(2.6, 2.6, 4.0, 0xb8a888, 62, 9.6, 48, 0, 0, 0, 12, 'c');
    ge21(gSph(2.7, 12, 8), 0x8a4a32, 62, 13.8, 48, 0, 0, 0, 1, 0.7, 1, 'c');

    /* calle principal */
    rd21(8, 82, 8, -34, 13, 0x6e6a62);
    /* aceras */
    bx21(2.2, 0.22, 116, 0x8a867c, 0.8, vfl21(1, 20) + 0.11, 22, 0, 0, 0, 'r');
    bx21(2.2, 0.22, 116, 0x8a867c, 15.2, vfl21(15, 20) + 0.11, 22, 0, 0, 0, 'r');
    /* barricada derrumbada: carro volcado + sacos */
    sandbag21(-1, 24, 5.5, 24, 1.15);
    sandbag21(11, 24, 18, 24, 1.15);
    bx21(2.6, 1.5, 4.6, 0x5a4632, 7.5, 1.1, 25, 0.9, 0.35, 0.2, 'c');
    cy21(0.55, 0.55, 0.24, 0x2a2620, 6.2, 1.9, 26.4, 1.5708, 0, 0, 10);
    cy21(0.55, 0.55, 0.24, 0x2a2620, 9.2, 1.4, 23.6, 1.5708, 0, 0, 10);
    crater21(3, 32, 2.2); crater21(14, 12, 1.6); crater21(-2, -12, 2.0);
    /* puestos de sacos de la primera línea enemiga */
    sandbag21(0, -24, 6.5, -24, 0.9);
    sandbag21(9.5, -24, 17, -24, 0.9);
    ring21(-2, -12, 2.4, 0.9, -0.4);

    /* tendederos y farolas */
    for (var lz = 62; lz > -20; lz -= 22) {
      var pole1 = [0.2, lz], pole2 = [15.8, lz];
      cy21(0.07, 0.09, 5.6, 0x4a3a28, pole1[0], vfl21(pole1[0], lz) + 2.8, lz, 0, 0, 0, 6);
      cy21(0.07, 0.09, 5.6, 0x4a3a28, pole2[0], vfl21(pole2[0], lz) + 2.8, lz, 0, 0, 0, 6);
      bm21(0x2a2a28, pole1[0], vfl21(8, lz) + 5.3, lz, pole2[0], vfl21(8, lz) + 5.1, lz, 0.03);
      for (var w = 0; w < 5; w++) {
        bx21(1.0, 1.3 + r21() * 0.9, 0.04, [0xd8d0e0, 0xb8c0c8, 0xc8bca0, 0x9aa8b0][w % 4],
          2.2 + w * 2.7, vfl21(8, lz) + 4.4, lz, 0, 0, 0.06, 'r');
      }
    }
    lamp21(16.4, 40); lamp21(0.4, 0); lamp21(16.4, -18);
    palm21(-20, 60, 7.4); palm21(-21, 34, 6.2); palm21(38, 58, 8.2);
    fern21(20, 66, 1.2); ravenala21(-24, 12, 5.6);
    crate21(19.5, 8, 4); barrelsAndPlanks21(-2, 44);
    puddle21(6, 40, 4.2); puddle21(12, -2, 3.4); puddle21(2, 16, 3.8);
    /* aparejo de los pescadores: redes, nasas, cubas y cajas de hielo */
    net21(-2.6, 52, 2.2, 0.15); net21(18.4, 30, 2.1, -2.9);
    net21(-2.4, 6, 2.0, 0.1);
    mt21('wd', function () {
      for (var nc = 0; nc < 4; nc++) {
        bx21(0.9, 0.7, 0.7, 0x7a5c3c, 19.4 + (nc % 2) * 0.95, vfl21(19, 4) + 0.35, 4.4 + ((nc / 2) | 0) * 0.8, 0, 0.2, 0, 'c');
      }
    });
    mt21('ru', function () {
      cy21(0.46, 0.46, 0.9, 0x4a4a42, 17.6, vfl21(17, 8) + 0.46, 9.2, 0, 0, 0, 10, 'c');
      cy21(0.40, 0.40, 0.85, 0x55554a, 18.6, vfl21(18, 9) + 0.44, 9.9, 0, 0, 0, 10, 'c');
    });
    /* tenderetes de secado de pescado */
    mt21('wd', function () {
      for (var dr = 0; dr < 3; dr++) {
        var dz = 66 - dr * 3.2;
        for (var s2 = -1; s2 <= 1; s2 += 2) cy21(0.06, 0.08, 2.0, 0x6a5238, 20.6 + s2 * 1.2, vfl21(20.6, dz) + 1.0, dz, 0, 0, 0, 5);
        bx21(2.6, 0.06, 0.06, 0x6a5238, 20.6, vfl21(20.6, dz) + 1.95, dz);
      }
    });
    mt21('cl', function () {
      for (var fsh = 0; fsh < 6; fsh++) bx21(0.22, 0.4, 0.05, 0x9a8a72, 19.6 + (fsh % 3) * 0.9, vfl21(20, 66) + 1.7, 66 - ((fsh / 3) | 0) * 3.2, 0, 0, 0.2);
    });
    /* barricas y sacos junto a la lonja */
    sacks21(21.6, 16, 5);
    mt21('wd', function () {
      cy21(0.44, 0.40, 0.95, 0x6a4a30, 20.8, vfl21(20.8, 21) + 0.48, 21, 0, 0, 0, 10, 'c');
      cy21(0.42, 0.38, 0.9, 0x6a4a30, 21.6, vfl21(21.6, 22) + 0.45, 22, 0, 0, 0, 10, 'c');
    });
    /* postes de amarre con cabo al agua */
    for (var mp = 0; mp < 3; mp++) {
      mt21('wd', function () {
        cy21(0.14, 0.16, 1.5, 0x5a4228, 108, vfl21(108, 52 - mp * 18) + 0.75, 52 - mp * 18, 0, 0, 0, 6);
      });
      wire21(108, 1.4, 52 - mp * 18, 118, -0.4, 50 - mp * 18, 0.9, 0x8a8266);
    }
    /* redes y barcas en el muelle */
    for (var b = 0; b < 4; b++) boat21(128 + (b % 2) * 12, 40 - b * 32, 0.2 + b * 0.4, [0x3a4a4a, 0x4a3a34, 0x2e3e44, 0x454a3a][b]);
    for (var n2 = 0; n2 < 6; n2++) {
      bx21(3.4, 0.05, 2.6, 0x4a4a3a, 108 + (n2 % 3) * 4, 0.62, 20 - ((n2 / 3) | 0) * 6, 0, 0, 0, 'r');
    }
    K21.routes.I = {
      main: [[8, 82], [8, 40], [8, 24], [8, 0], [8, -30]],
      west: [[8, 60], [-1, 50], [-9, 45], [-9, 20], [-2, 2], [8, -10], [8, -30]],
      east: [[8, 60], [20, 44], [27, 26], [20, 8], [10, -10], [8, -30]]
    };
  }

  /* --------------------------------------------------------------- SECTOR II */
  function secAduana21() {
    SEC21 = 's2';
    /* edificios que enmarcan la plaza */
    var lz = [-56, -74, -92, -128, -150];
    var sopL = ['CAFÉ DEL PUERTO', null, 'HOTEL ADRIÁTICO', null, 'FARMACIA'];
    for (var i = 0; i < lz.length; i++) {
      if (i === 2) hollow21({
        x: -42, z: lz[i], w: 20, d: 16, h: 8.2, fl: 2, door: 'e', dOff: 0.5, int: true,
        furn: 'estacion', mat: 'pl', floor: 'ti', arch: true, quoin: true,
        shop: { face: 'e', wide: 5.0, sign: 'HOTEL ADRIÁTICO', off: 3.0 }
      });
      else hs21({
        x: -42, z: lz[i], w: 20, d: 16, fl: i < 2 ? 3 : 4, flat: i % 2 === 0, door: 'e', faces: 'nes',
        mat: i === 3 ? 'st' : 'pl', quoin: true, boxes: i % 2 === 0, poster: i === 0 ? 'a' : null,
        shop: sopL[i] ? { face: 'e', wide: 4.6, sign: sopL[i], off: 2.0 } : null
      });
    }
    var rz = [-56, -76, -96, -116, -136, -156];
    var sopR = ['SOMBREROS', 'JOYERÍA', null, 'LIBRERÍA', 'BARBERÍA', null];
    for (var j = 0; j < rz.length; j++) {
      hs21({
        x: 58, z: rz[j], w: 22, d: 18, fl: j % 2 ? 3 : 4, flat: true, door: 'w', faces: 'nws', wall: 0xc8b498,
        mat: j % 3 === 2 ? 'bk' : 'pl', quoin: j % 2 === 0, boxes: true, arch: j === 2,
        shop: sopR[j] ? { face: 'w', wide: 4.6, sign: sopR[j], off: 0 } : null,
        plate: j === 4 ? 'CASA TORVALD' : null
      });
    }
    /* Aduana: edificio grande con el puesto de radio */
    hollow21({
      x: 8, z: -196, w: 46, d: 22, h: 9.4, fl: 2, door: 'n', dOff: -6, int: true, wall: 0xd4c4a4,
      mat: 'st', floor: 'ti', floor2: 'ti', arch: true, quoin: true, furn: 'aduana', poster: 'c',
      shop: { face: 'n', wide: 6.0, sign: 'ADUANA DE VARESK', off: -6, trim: 0x4a3a28 }
    });
    mt21('ml', function () {
      bx21(46, 1.0, 22, 0x8a8478, 8, 9.6, -196, 0, 0, 0, 'c');
      bx21(46.6, 0.3, 22.6, 0x9a9484, 8, 10.2, -196, 0, 0, 0, 'c');
    });
    mt21('st', function () {
      bx21(1.4, 2.6, 1.4, 0xd8ccb0, 8, 11.2, -196, 0, 0, 0, 'c');
      bx21(2.0, 0.24, 2.0, 0xc8bca8, 8, 12.5, -196, 0, 0, 0, 'c');
    });
    ge21(gSph(1.1, 10, 6), 0x6a5a3a, 8, 12.8, -196, 0, 0, 0, 1, 0.6, 1, 'c');
    /* esfera del reloj en la fachada */
    mt21('ml', function () {
      cy21(1.25, 1.25, 0.20, 0xe8e0c8, 8, 12.0, -184.8, 1.5708, 0, 0, 16, 'c');
      cy21(1.30, 1.30, 0.09, 0x3a3a34, 8, 12.0, -185.0, 1.5708, 0, 0, 16);
      bx21(0.10, 0.9, 0.06, 0x1a1a18, 8, 12.35, -184.6);
      bx21(0.7, 0.10, 0.06, 0x1a1a18, 8.3, 12.0, -184.6, 0, 0, 0.4);
    });

    /* plaza */
    rd21(-30, -110, 50, -110, 26, 0x76726a);
    rd21(8, -40, 8, -180, 30, 0x726e66);
    /* monumento derribado */
    cy21(3.6, 4.0, 0.7, 0x8a8478, -30, vfl21(-30, -112) + 0.35, -112, 0, 0, 0, 12, 'c');
    bx21(1.6, 9.0, 1.6, 0xb0a68e, -25, vfl21(-30, -112) + 1.1, -108, 0.1, 0.5, 1.35, 'c');
    bx21(2.6, 1.0, 2.6, 0x8a8478, -22, 0.9, -104, 0.3, 0.6, 0, 'c');
    crater21(-22, -106, 3.0);
    /* tranvía descarrilado */
    tram21(-13, -96, 0.55);
    /* pila seca */
    cy21(4.4, 4.4, 1.0, 0x8a8478, 30, vfl21(30, -132) + 0.5, -132, 0, 0, 0, 14, 'c');
    cy21(3.6, 3.6, 0.5, 0x3a3a34, 30, vfl21(30, -132) + 1.2, -132, 0, 0, 0, 12, 'c');
    /* puestos de mercado y escombros */
    for (var m = 0; m < 5; m++) {
      var mx = -22 + m * 12, mz = -160 + (m % 2) * 5;
      bx21(3.2, 0.1, 1.4, 0x8a2e22, mx, vfl21(mx, mz) + 1.9, mz, 0.18, 0, 0, 'c');
      for (var s = -1; s <= 1; s += 2) cy21(0.06, 0.06, 2.0, 0x4a3a28, mx + s * 1.5, vfl21(mx, mz) + 1.0, mz, 0, 0, 0, 6);
      bx21(2.6, 0.7, 1.0, 0x5a4a32, mx, vfl21(mx, mz) + 0.4, mz, 0, 0, 0, 'c');
      ob21(mx, mz, 1.6, 0.7, 1.0);
    }
    sandbag21(-6, -70, 6, -70, 1.0);
    sandbag21(34, -152, 46, -152, 1.05);
    ring21(48, -158, 3.0, 1.1, 1.6);
    crater21(-4, -140, 2.6); crater21(20, -84, 2.2); crater21(-26, -110, 1.8);
    /* terraza del café con veladores de hierro */
    mt21('ru', function () {
      for (var cf = 0; cf < 4; cf++) {
        var cfx = -32 + (cf % 2) * 3.0, cfz = -62 - ((cf / 2) | 0) * 3.2;
        cy21(0.44, 0.40, 0.07, 0x8a8478, cfx, vfl21(cfx, cfz) + 0.74, cfz, 0, 0, 0, 12, 'c');
        cy21(0.06, 0.06, 0.72, 0x3a3a34, cfx, vfl21(cfx, cfz) + 0.36, cfz, 0, 0, 0, 6);
        cy21(0.26, 0.20, 0.05, 0x3a3a34, cfx, vfl21(cfx, cfz) + 0.03, cfz, 0, 0, 0, 8);
        for (var ch2 = -1; ch2 <= 1; ch2 += 2) {
          cy21(0.20, 0.18, 0.05, 0x6a5238, cfx + ch2 * 0.78, vfl21(cfx, cfz) + 0.45, cfz, 0, 0, 0, 10, 'c');
          cy21(0.18, 0.06, 0.5, 0x6a5238, cfx + ch2 * 0.96, vfl21(cfx, cfz) + 0.7, cfz, 0, 0, 0, 8);
        }
      }
    });
    mt21('cl', function () {
      for (var aw2 = 0; aw2 < 3; aw2++) {
        bx21(8.0, 0.07, 2.2, 0x8a3a2e, -30, vfl21(-30, -60) + 2.9, -60 - aw2 * 6.4, 0.22, 0, 0, 'c');
      }
    });
    sign21(-30, 3.35, -58.4, 0, 4.4, 0.6, 'CAFÉ DEL PUERTO', 0xc8b48c);
    /* puesto de fruta y pescado bajo toldo */
    mt21('wd', function () {
      for (var st2 = 0; st2 < 3; st2++) {
        var sx2 = 26 + st2 * 5.2, sz2 = -168 + (st2 % 2) * 4;
        bx21(3.4, 0.10, 1.3, 0x6a4a2e, sx2, vfl21(sx2, sz2) + 0.86, sz2, 0, 0, 0, 'c');
        bx21(3.4, 0.62, 0.10, 0x5a3c24, sx2, vfl21(sx2, sz2) + 0.4, sz2 + 0.62, 0, 0, 0, 'c');
      }
    });
    mt21('cl', function () {
      for (var st3 = 0; st3 < 3; st3++) {
        var sx3 = 26 + st3 * 5.2, sz3 = -168 + (st3 % 2) * 4;
        for (var sf2 = 0; sf2 < 4; sf2++) bx21(1.0, 0.06, 1.8, [0xa8402a, 0x2e5a52, 0x8a6a2a, 0x3a4a5a][sf2], sx3 - 1.3 + sf2 * 0.9, vfl21(sx3, sz3) + 2.3, sz3, 0.26, 0, 0, 'c');
      }
    });
    mt21('wd', function () {
      for (var fr = 0; fr < 12; fr++) {
        bx21(0.22, 0.18, 0.22, [0xa85a2a, 0x8a6a3a, 0x5a7a3a, 0xb8422a][fr % 4], 25.2 + (fr % 4) * 0.55, vfl21(26, -168) + 1.0, -167.4 + ((fr / 4) | 0) * 3.9, 0, fr, 0);
      }
    });
    /* farolas de la plaza y bancos */
    bench21(-24, -128, 0); bench21(-24, -132, 0); bench21(34, -110, 1.57);
    /* carteles de reclutamiento en las esquinas */
    poster21(-30.6, 1.6, -76.5, -1.5708, 0.95, 1.3, 'b');
    poster21(46.6, 1.6, -96.5, 1.5708, 0.95, 1.3, 'a');
    /* nido de MG08 en el balcón del edificio este */
    bx21(0.4, 1.1, 3.2, 0xa49470, 46.6, 7.6, -146, 0, 0, 0, 'r');
    for (var b = 0; b < 5; b++) bx21(0.85, 0.3, 0.5, 0x9b8b69, 46.6, 6.35 + b * 0.3, -146, 0, 0, 0, 'r');
    /* cables del tranvía */
    for (var p = 0; p < 5; p++) {
      lamp21(-24 + p * 14, -74); lamp21(-24 + p * 14, -164);
    }
    bm21(0x2a2a28, -30, 6.2, -110, 48, 6.2, -110, 0.03);
    palm21(-28, -60, 7.0); palm21(48, -62, 6.4); fern21(50, -168, 1.4);
    crate21(-24, -150, 6); drum21(40, -140, 4);
    puddle21(0, -120, 5); puddle21(-18, -84, 3.6);
    K21.routes.II = {
      main: [[8, -34], [8, -70], [8, -110], [8, -150], [8, -176]],
      west: [[8, -50], [-18, -60], [-30, -90], [-30, -140], [-12, -168], [8, -176]],
      interior: [[8, -50], [-36, -92], [-42, -100], [-42, -124], [-20, -150], [8, -176]]
    };
  }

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
    cy21(1.5, 1.5, 0.9, 0x5a564e, 24, vfl21(24, -244) + 0.45, -244, 0, 0, 0, 12, 'c');
    bx21(3.0, 0.1, 0.1, 0x6a5a40, 24, vfl21(24, -244) + 1.6, -244, 0, 0, 0, 'c');
    cy21(0.08, 0.08, 1.6, 0x4a3a28, 24, vfl21(24, -244) + 2.4, -244, 0, 0, 0, 6);
    for (var h = 0; h < 4; h++) {
      bx21(2.4, 1.6, 0.1, 0x6a5030, 20 + h * 0.6, vfl21(20, -240) + 1.9, -239.5, 0, 0, 0, 'c');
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
    /* escalera destruida entre dos casas */
    for (var st = 0; st < 5; st++) {
      bx21(2.6, 0.2, 0.8, 0x6a5540, -2.0, vfl21(-2, -270) + 0.4 + st * 0.55, -272 - st * 0.7, 0, 0, 0.05, 'c');
    }
    bx21(2.8, 0.3, 2.2, 0x5a4634, -2.0, vfl21(-2, -270) + 3.1, -276, 0, 0, 0, 'c');
    ob21(-2.0, -274, 1.4, 2.2, 3.2);
    mound21(-2, -274, 4, 0.5);
    /* agujero en la pared entre dos locales */
    bx21(1.4, 2.0, 0.5, 0x100e0c, -4.6, vfl21(-4.6, -230) + 1.2, -230, 0, 0, 0, 'r');
    crater21(1.4, -300, 1.8);
    palm21(-6, -186, 5.6); vine21(6, -216, 3.0); vine21(-6, -288, 3.4);
    /* patio de secado con pieles al aire y pilas de cal */
    for (var pv = 0; pv < 3; pv++) {
      var pvx = 22.4, pvz = -252 - pv * 3.2;
      mt21('ml', function () {
        cy21(0.95, 0.88, 0.85, 0x8a8478, pvx, vfl21(pvx, pvz) + 0.43, pvz, 0, 0, 0, 12, 'c');
        cy21(0.80, 0.80, 0.06, 0x3a2e22, pvx, vfl21(pvx, pvz) + 0.82, pvz, 0, 0, 0, 12);
      });
      ob21(pvx, pvz, 0.9, 0.9, 0.9);
    }
    mt21('wd', function () {
      for (var rk = 0; rk < 2; rk++) {
        var rkx = 20.0, rkz = -236 - rk * 4.4;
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
    sign21(-3.0, 3.1, -250, -1.5708, 1.7, 0.5, 'CURTIEMBRE', 0xa89a76);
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
    var wh = function (x, z, w, d, h, face, sign) {
      var K = kit21(x, z, 0);
      mt21('bk', function () {
        K.b(w, h, d, 0x8a5a46, 0, h / 2, 0, 0, 0, 0, 'c');
        K.b(w + 0.3, 0.5, d + 0.3, 0x6a4634, 0, 0.25, 0, 0, 0, 0, 'c');
        K.b(w + 0.4, 0.4, d + 0.4, 0x5a3a2a, 0, h, 0, 0, 0, 0, 'c');
        /* pilastras de ladrillo entre vanos */
        for (var pi = 0; pi < Math.round(d / 4.5); pi++) {
          K.b(0.34, h * 0.9, 0.55, 0x7a4a36, (face === 'e' ? w / 2 : -w / 2) + (face === 'e' ? 0.04 : -0.04), h * 0.45, -d / 2 + 2.2 + pi * 4.5);
        }
      });
      K.ob(0, 0, w / 2, d / 2, h);
      /* cubierta de chapa ondulada a dos aguas con lucernarios */
      mt21('wm', function () {
        var n = Math.round(w / 6);
        for (var i = 0; i < n; i++) {
          K.b(w / n, 1.1, d * 0.85, 0x6a4634, -w / 2 + (i + 0.5) * w / n, h + 0.6, 0, 0, 0, 0, 'c');
          K.b(w / n - 0.3, 0.06, d * 0.5, 0x8a8a80, -w / 2 + (i + 0.5) * w / n, h + 1.15, 0, 0.16, 0, 0);
        }
        K.b(w + 0.5, 0.10, 0.30, 0x5a5a52, 0, h + 1.2, d * 0.42);
        K.b(w + 0.5, 0.10, 0.30, 0x5a5a52, 0, h + 1.2, -d * 0.42);
      });
      /* ventanas altas y puerta corredera */
      var nw = Math.round(d / 4);
      for (var j = 0; j < nw; j++) {
        var zz = -d / 2 + (j + 0.5) * d / nw;
        mt21('gl', function () {
          K.b(0.1, 1.1, 1.4, 0x8a98a4, (face === 'e' ? w / 2 : -w / 2) + 0.02, h - 1.6, zz, 0, 0, 0, 'c');
          K.b(0.1, 1.1, 1.4, 0x8a98a4, (face === 'e' ? -w / 2 : w / 2) + 0.02, h - 1.6, zz, 0, 0, 0, 'c');
        });
        mt21('ru', function () {
          K.b(0.12, 0.12, 1.6, 0x3a3a34, (face === 'e' ? w / 2 : -w / 2) + 0.06, h - 1.0, zz);
          K.b(0.12, 0.12, 1.6, 0x3a3a34, (face === 'e' ? -w / 2 : w / 2) + 0.06, h - 1.0, zz);
        });
      }
      var sx = face === 'e' ? w / 2 : -w / 2;
      mt21('ru', function () {
        /* portón corredera con guía y rodillos */
        K.b(0.3, 4.2, 5.6, 0x3a3a34, sx + (face === 'e' ? 0.1 : -0.1), 2.1, 0, 0, 0, 0, 'c');
        K.b(0.34, 0.2, 6.2, 0x2a2a26, sx + (face === 'e' ? 0.2 : -0.2), 4.3, 0);
        for (var rb2 = 0; rb2 < 5; rb2++) {
          K.b(0.36, 0.12, 1.0, 0x4a4a42, sx + (face === 'e' ? 0.22 : -0.22), 2.1, -nw + rb2 * 2.4);
        }
        /* rampa de carga */
        K.b(1.4, 0.20, 5.2, 0x5a5a52, sx + (face === 'e' ? 0.8 : -0.8), 0.10, 0, 0, 0, 0, 'c');
      });
      /* interior: cajas, sacos y palés */
      mt21('wd', function () {
        for (var c = 0; c < 6; c++) {
          var cx = -w / 2 + 3 + (c % 3) * 4, cz = -d / 2 + 4 + ((c / 3) | 0) * 7;
          bx21(1.2, 1.1, 1.2, 0x5a4228, x + cx, vfl21(x, z) + 0.55, z + cz, 0, 0.2, 0, 'c');
          bx21(1.24, 0.10, 1.24, 0x4a3424, x + cx, vfl21(x, z) + 1.15, z + cz, 0, 0.2, 0);
        }
      });
      mt21('sb', function () {
        for (var sg2 = 0; sg2 < 5; sg2++) {
          bx21(0.62, 0.36, 0.5, 0xb0a488, x + w / 2 - 3, vfl21(x, z) + 0.2 + sg2 * 0.34, z - d / 2 + 3, 0.1, 0.4, 0.02, 'c');
        }
      });
      if (sign) {
        var sp2 = K.P(0, face === 'e' ? w / 2 + 0.3 : -w / 2 - 0.3);
        sign21(sp2[0], 5.4, sp2[1], face === 'e' ? Math.PI / 2 : -Math.PI / 2, 5.2, 0.8, sign, 0xb0a488);
      }
      return K;
    };
    wh(-38, -366, 28, 34, 8.2, 'e', 'ALMACENES VARESK');
    wh(-38, -428, 28, 34, 8.6, 'e', 'MUELLES · Nº 4');
    wh(-38, -478, 24, 22, 7.4, 'e', 'CEREALES');
    wh(34, -352, 24, 28, 8.0, 'w', 'CARBÓN Y SAL');
    wh(34, -412, 24, 26, 8.4, 'w', 'MAQUINARIA');
    wh(34, -464, 24, 22, 7.8, 'w', 'AVELLANAS');

    /* calle de los almacenes */
    rd21(0, -334, 0, -500, 18, 0x6a665e);
    bx21(2.0, 0.2, 168, 0x85817a, -10.5, vfl21(-10.5, -400) + 0.1, -417, 0, 0, 0, 'r');
    bx21(2.0, 0.2, 168, 0x85817a, 10.5, vfl21(10.5, -400) + 0.1, -417, 0, 0, 0, 'r');
    /* depósito de Panzerfaust junto a la nave oeste */
    crate21(-20, -364, 3, 0x4a5a3a);
    drum21(-22, -372, 4);
    barrelsAndPlanks21(-16, -388);
    crate21(16, -430, 5); crate21(18, -444, 3, 0x5a4a32);
    /* patio de maniobras: palés, sacos, bidones y lonas */
    pallet21(-13, -378, 0.2); pallet21(-11.8, -378.4, 0.2);
    sacks21(-14.6, -404, 6); sacks21(12.8, -420, 4);
    mt21('cl', function () {
      bx21(4.4, 0.10, 5.0, 0x3a4a42, -14.6, vfl21(-14.6, -410) + 1.1, -410, 0.06, 0.2, 0.02, 'c');
      bx21(3.6, 0.08, 4.0, 0x6a6a5a, 13.4, vfl21(13.4, -436) + 0.9, -436, 0.10, -0.3, 0.03, 'c');
    });
        mt21('ru', function () {
      cy21(0.30, 0.30, 0.92, 0x5a4a3a, 11.6, vfl21(11.6, -382) + 0.46, -382, 0, 0, 0, 8, 'c');
      cy21(0.30, 0.30, 0.92, 0x4a4a3a, 12.3, vfl21(12.3, -383) + 0.46, -383, 0, 0, 0, 8, 'c');
    });
    handcart21(-8, -352, 0.8);
    sign21(-24.5, 4.2, -352, 0, 4.6, 0.7, 'DISTRITO DE ALMACENES', 0xb0a488);
    poster21(-24.2, 1.7, -366, -1.5708, 0.9, 1.25, 'a');
    poster21(24.2, 1.7, -418, 1.5708, 0.9, 1.25, 'b');
    /* cajas de munición y defensas */
    sandbag21(-9, -400, -9, -380, 0.9);
    sandbag21(9, -452, 9, -430, 0.9);
    ring21(-14, -470, 2.6, 0.9, 1.0);
    crater21(0, -390, 2.4); crater21(-6, -448, 2.0); crater21(8, -416, 1.6);
    lamp21(-11, -370); lamp21(11, -440);
    palm21(-24, -340, 6.6); fern21(22, -336, 1.3);
    K21.routes.IV = {
      main: [[0, -334], [0, -380], [-2, -420], [0, -470], [0, -500]],
      west: [[0, -334], [-12, -360], [-20, -390], [-20, -430], [-8, -470], [0, -500]],
      east: [[0, -334], [12, -356], [20, -392], [20, -436], [8, -472], [0, -500]]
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
    roofGable21(K, { w: 64, d: 18 }, 9.0, 64, 18, 0x6a3a2a, 0xd8ccb0);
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
    sign21(-20, 3.4, -585.6, 0, 3.2, 0.7, 'SALIDAS · ANDÉN 2', 0xa89a76);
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
    fueltank21(58, -740, 4.6, 6.4);
    fueltank21(58, -780, 4.6, 6.4);
    /* grúas del muelle */
    crane21(96, -676, 24);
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
    sign21(6, 4.4, -700, 0, 4.0, 0.7, 'COMANDANCIA DEL MUELLE', 0xb0a488);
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
    sign21(20, 4.6, -860, -0.6, 4.4, 0.8, 'EVACUACIÓN · MUELLE 8', 0xb0a488);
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

  function propsGlobal21() {
    /* puestos y coberturas repartidos para el combate */
    var coversList = [
      [-24, -340], [24, -344], [-30, -470], [30, -472], [-40, -530], [40, -534],
      [-12, -640], [22, -646], [-40, -770], [44, -776], [20, -820], [60, -900]
    ];
    for (var i = 0; i < coversList.length; i++) {
      SEC21 = 's' + Math.min(7, Math.max(1, Math.ceil((80 - coversList[i][1]) / 150)));
      crate21(coversList[i][0], coversList[i][1], 3, 0x5a4a32);
    }
  }

  function merge21() {
    for (var k in Q21) {
      var q = Q21[k];
      if (!q || !q.L.length) continue;
      var id = k.split('|')[1] || 'pl';
      var geo = pbGeo(q);
      /* UV en metros reales: la textura mantiene escala en toda la pieza */
      try { triUV17(geo, TILE21[id] || 0.5); } catch (e) { }
      var m = new T.Mesh(geo, material21(id));
      m.name = 'v21_' + k;
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      V.g.add(m);
      V.meshes.push(m);
      if (geo.boundingSphere) {
        V.cull.push({ m: m, c: geo.boundingSphere.center, r: geo.boundingSphere.radius });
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
      [4, 30, 1.5], [-12, -70, 2.0], [40, -150, 1.4], [-2, -230, 1.2],
      [-38, -380, 1.8], [34, -420, 1.6], [-60, -540, 2.2], [30, -600, 1.5],
      [58, -712, 2.6], [96, -690, 1.6], [-30, -790, 2.0], [64, -900, 2.4],
      [100, -940, 1.8], [-20, -860, 1.5]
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
      smoke(X21 + 70 + (r21() - 0.5) * 60, 5 + r21() * 5, -620 - r21() * 220,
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
      var pm = new T.Points(g, new T.PointsMaterial({
        color: 0xb0a89a, size: 0.07, transparent: true, opacity: 0.55, depthWrite: false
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
    var lim = 300;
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
    /* zepelín en deriva lenta */
    if (V.zep && V.zep.g) {
      var z = V.zep;
      z.t += dt * 0.04;
      z.g.position.set(X21 - 100 + Math.sin(z.t) * 55, 96 + Math.sin(z.t * 1.7) * 2.4, -300 - Math.cos(z.t) * 120);
      z.g.rotation.y = 0.4 + Math.sin(z.t * 0.9) * 0.18;
      z.g.rotation.z = Math.sin(z.t * 1.3) * 0.02;
      if (Math.random() < dt * 1.4 && Math.hypot(cp.x - z.g.position.x, cp.z - z.g.position.z) < 420) {
        var o = new T.Vector3(z.g.position.x + (r21() - 0.5) * 20, z.g.position.y - 6, z.g.position.z + 10);
        var e = new T.Vector3(z.g.position.x + (r21() - 0.5) * 90, z.g.position.y - 30 - r21() * 30, z.g.position.z + 60 + r21() * 60);
        if (typeof trc16 === 'function') trc16(o, e, 0xffd070);
        burst(o.x, o.y, o.z, 0xffe0a0, 2, 0.1, 3);
      }
    }
    /* dragón cruzando el cielo */
    if (V.dragon) {
      var dg = V.dragon;
      dg.t += dt * 0.055;
      var a = dg.t;
      dg.g.position.set(X21 - 260 + Math.cos(a) * 340, 118 + Math.sin(a * 2.1) * 10, -420 + Math.sin(a) * 520);
      dg.g.rotation.y = -a + 1.5708;
      dg.g.rotation.z = Math.sin(a * 3.1) * 0.12;
      var fl = Math.sin(dg.t * 9) * 0.14;
      if (dg.g.children[0]) dg.g.children[0].rotation.z = fl * 0.2;
    }
    /* biplano en llamas alejándose (evento único) */
    if (V.planeFall) {
      var pf = V.planeFall;
      pf.t += dt;
      pf.g.position.y -= dt * (2.5 + pf.t * 3.2);
      pf.g.position.x += dt * 16;
      pf.g.position.z += dt * 9;
      pf.g.rotation.z += dt * 1.4;
      pf.g.rotation.x += dt * 0.7;
      if (Math.random() < dt * 22) {
        burst(pf.g.position.x, pf.g.position.y, pf.g.position.z, 0xff8020, 3, 0.5, 5);
        smoke(pf.g.position.x, pf.g.position.y, pf.g.position.z, 3, 3.2, 0x1a1614, 1.2, 0.5);
      }
      if (pf.t > 12) {
        try { scene.remove(pf.g); } catch (e) { }
        V.planeFall = null;
      }
    }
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
    AIR38.center = [10, -430];
    AIR38.home = [0, 820];
    AIR38.max.g = DK21(2, 3, 5);
    AIR38.max.p = DK21(2, 3, 4);
    AIR38.fog = null;
    AIR38.ff = 0.4;
    AIR38.ko = [{ x: 96, z: -690, r: 10, h: 24 }, { x: 58, z: -720, r: 14, h: 8 }];
    AIR38.onKill = function (a) {
      if (level !== 21) return;
      if (a.side === 'veyrn') { V.gk = (V.gk || 0) + 1; }
    };
    /* patrullas de grifos de Veyrn y cazas de Eisenmark */
    for (var i = 0; i < 3; i++) {
      var g = airSpawn38('griffin', i === 1 ? 'heavy' : 'line', {
        from: ['n', 's', 'e'][i], jit: 140, y: 70 + i * 12,
        tag: 'a21', patrol: [[10, -430, 260]], hpK: DK21(0.7, 1, 1.2)
      });
      if (g && g.alive) airOrder38(g, { mode: 'patrol', at: [10, -430, 260] });
    }
    for (var j = 0; j < 2; j++) {
      var p = airSpawn38('plane', j ? 'B' : 'A', { from: ['s', 'n'][j], jit: 120, y: 110 });
      if (p && p.alive) airOrder38(p, { mode: 'patrol', at: [10, -430, 300] });
    }
  }

  function aerialEvent21() {
    var later = typeof later13 === 'function' ? later13 : function (t, f) { setTimeout(f, t * 1000); };
    /* 1. explosiones lejanas */
    later(2.5, function () {
      if (level !== 21) return;
      for (var i = 0; i < 3; i++) {
        var x = X21 + (r21() - 0.5) * 300, z = -300 - r21() * 500;
        burst(x, 40 + r21() * 20, z, 0xffb060, 6, 0.6, 8);
        snd12boom(x, z, 0.7);
      }
      if (typeof expSnd === 'function') expSnd(X21 + 80, -400, 0.8);
    });
    /* 2. luces detrás de las nubes y aviones */
    later(9, function () {
      if (level !== 21) return;
      var a = V.airPlanes && V.airPlanes[0];
      if (typeof trc16 === 'function') {
        for (var i = 0; i < 5; i++) {
          var y = 90 + i * 6;
          trc16(new T.Vector3(X21 - 180 + i * 30, y, -520 + i * 20),
            new T.Vector3(X21 - 60 + i * 40, y - 20, -460 + i * 30), 0xffd070);
        }
      }
      if (typeof smoke === 'function') smoke(X21 - 120, 110, -480, 22, 12, 0x1e2228, 2.4, 0.3);
    });
    /* 3. el zepelín aparece entre los edificios */
    later(15, function () {
      if (level !== 21) return;
      if (!V.zep) zep21();
      if (V.zep) {
        V.zep.g.position.set(X21 - 70, 92, -420);
        V.zep.g.visible = true;
      }
      if (typeof say === 'function') say('¡Dirigible enemigo sobre el puerto! ¡Cubríos!', 3.2);
      if (typeof feed === 'function') feed('Cielo de Varesk · zepelín de Eisenmark en aproximación');
    });
    /* 4. dracos lo persiguen y abren fuego AA */
    later(19, function () {
      if (level !== 21) return;
      if (!V.dragon) {
        var dg = dragon21(1.0);
        V.dragon = { g: dg, t: 0 };
      }
      if (typeof roar21 === 'function') roar21();
      if (typeof AIR38 !== 'undefined') {
        for (var i = 0; i < 4; i++) {
          var o = new T.Vector3(X21 - 90 + i * 8, 90 + i * 3, -410 - i * 14);
          var e = new T.Vector3(X21 - 20 + i * 20, 74, -380 + i * 10);
          if (typeof trc16 === 'function') trc16(o, e, 0xffe0a0);
        }
      }
      if (typeof say === 'function') say('¡Un draco sobre la aduana! ¡No dejéis de moveros!', 3.0);
    });
    /* 5. un biplano cae en llamas a lo lejos */
    later(26, function () {
      if (level !== 21) return;
      try {
        var g = new T.Group(), q = PB();
        pBox(q, 1.1, 0.5, 4.4, 0x4a5a4a, 0, 0, 0);
        pBox(q, 8.4, 0.14, 1.5, 0x3e4a3e, 0, 0.3, -0.4);
        pBox(q, 3.2, 0.12, 1.1, 0x3e4a3e, 0, 0.3, 2.0);
        pCyl(q, 0.4, 0.3, 1.0, 0x2a2a28, 0, 0, 2.4, 1.5708, 0, 0, 8);
        pbMesh(q, g, VCM);
        g.position.set(X21 - 40, 105, -520);
        scene.add(g);
        V.planeFall = { g: g, t: 0 };
      } catch (e) { }
      if (typeof say === 'function') say('¡Han derribado un Chaika! ¡Cae hacia el muelle!', 3.0);
    });
    /* 6. la sombra enorme cruza la ciudad */
    later(34, function () {
      if (level !== 21) return;
      var sh = new T.Mesh(new T.PlaneGeometry(220, 460),
        new T.MeshBasicMaterial({
          color: 0x000000, transparent: true, opacity: 0.30,
          depthWrite: false, side: T.DoubleSide
        }));
      sh.rotation.x = -1.5708;
      sh.position.set(X21, 1.4, -400);
      scene.add(sh);
      var t0 = 0;
      var step = function (dt) {
        t0 += dt;
        sh.position.z = -400 + t0 * 34;
        sh.position.x = X21 - 100 + t0 * 10;
        sh.material.opacity = 0.30 * Math.max(0, 1 - t0 / 12);
        if (t0 > 12) { scene.remove(sh); sh.geometry.dispose(); sh.material.dispose(); V.shadowStep = null; }
      };
      V.shadowStep = step;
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
  function buildVaresk21() {
    if (V.built) return;
    V.built = true;
    V.g = new T.Group();
    scene.add(V.g);
    ground21();
    quay21();
    secFisher21();
    secAduana21();
    secCurtidores21();
    secAlmacenes21();
    secEstacion21();
    secFortaleza21();
    secEvac21();
    propsGlobal21();
    merge21();
    sky21();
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
    ['II', 'PLAZA DE LA ADUANA', 'Recuperad el puesto de radio y neutralizad la MG08'],
    ['III', 'CALLEJÓN DE LOS CURTIDORES', 'Atravesad el callejón · combate a bayoneta'],
    ['IV', 'DISTRITO DE LOS ALMACENES', 'Conseguid el Panzerfaust y destruid el blindado'],
    ['V', 'ESTACIÓN FERROPORTUARIA', 'Cruzad la playa de vías bajo fuego de la MG08'],
    ['VI', 'FORTALEZA DEL MUELLE', 'Resistid el contraataque en el puesto de mando'],
    ['VII', 'CARRETERA DE EVACUACIÓN', 'Solicitad fuego de morteros y romped el cerco'],
    ['VIII', 'EL ÚLTIMO MUELLE', 'Alcanzad el camión de evacuación']
  ];
  var SKY21 = [];

  var SQ_KEYS = [
    { name: 'Sargento Hallmann', role: 'off', officer: true, rank: 3, kind: 'officer', look: { coat: 1, hat: 'peak' } },
    { name: 'Cabo Stein', role: 'smg', rank: 1, kind: 'assault' },
    { name: 'Ametrallador Brauer', role: 'mg', kind: 'mg' },
    { name: 'Sanitario Lenk', role: 'medic', kind: 'rifle' },
    { name: 'Radiotelegrafista Merten', role: 'radio', kind: 'eng' },
    { name: 'Soldado Vogt', role: 'rifle', kind: 'naval' }
  ];

  function nm21() { return 'Soldado ' + ['Auer', 'Brenner', 'Dorn', 'Ehlert', 'Fink', 'Gerlach'][(Math.random() * 6) | 0]; }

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
    var fac = o.fac || ((V.fc++ % 2) ? 'volsk' : 'eis');
    if (kind === 'officer') fac = 'volsk';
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
      e.k8n = { rifle: 'a un soldado de Eisenmark', smg: 'a un soldado de asalto de Eisenmark', gren: 'a un granadero de Eisenmark', mg: 'a un ametrallador de Eisenmark' }[kind] || 'a un soldado de Eisenmark';
      var ok = false;
      try { ok = eisDress21(e, EISROLE21[kind] || 'linie'); } catch (er3) { ok = false; }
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
    if (!v) { try { v = tank32('volsk', kind === 'eis' ? 'medium' : 'light'); } catch (e) { return null; } }
    if (!v) return null;
    try {
      VEH32.origin(X21);
      VEH32.floor = function (wx, wz) { return vfl21(wx - X21, wz); };
      vehSpawn32(v, x, z, rot || 0);
    } catch (e2) { return null; }
    v.ally = false;
    v.t21 = true;
    v.fac21 = kind === 'eis' ? 'eis' : 'volsk';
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
  function requestMortarFire21(targetX, targetZ, n) {
    n = n || 3;
    for (var i = 0; i < n; i++) {
      shell21(X21 + targetX + (Math.random() - 0.5) * 16, targetZ + (Math.random() - 0.5) * 16,
        4.2 + Math.random() * 1.6, 11 + i * 2.4 + Math.random() * 2.2);
    }
    V.mortarUsed++;
    V.mortarCd = 95;
    radio21('Batería de morteros: solicitud recibida. Tres proyectiles en camino, demora once segundos. Corregid el tiro.', 5.2);
    try { if (typeof feed === 'function') feed('★ Apoyo de morteros solicitado · impacto en ~11 s'); } catch (e) { }
    try { if (typeof score !== 'undefined') score += 250; } catch (e2) { }
  }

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
     12. CARGA DE ACTOS
     ========================================================================== */
  function load21(ph, isCheckpoint) {
    ph = Math.max(0, Math.min(AT21.length - 1, ph | 0));
    V.ph = ph;
    V.cpPh = ph;
    V.T = 0;
    V.st = 0;
    V.ev = {};
    V.holdT = 0;
    clearField21();
    V.chargers = [];

    if (isCheckpoint) {
      var cp = K21.cps[ph] || K21.spawn;
      camTo21(cp[0], cp[1]);
      for (var i = 0; i < V.sq.length; i++) {
        var n = V.sq[i];
        if (!n || !n.g) continue;
        n.g.position.set(X21 + cp[0] + (i - 2) * 2.6, vfl21(cp[0], cp[1]) + 0.1, cp[1] + 6.0);
        n.on = true; n.g.visible = true; n.hp = Math.max(n.hp, 65); n.down17 = 0; n.lock = false; n.g.rotation.x = 0;
      }
    }
    try { localStorage.setItem('doslunas21cp', String(Math.max(ph, +(localStorage.getItem('doslunas21cp') || 0)))); } catch (e) { }

    if (ph === 0) {
      obj21('I · Sobrevivid al bombardeo · alcanzad la barricada del barrio pescador', 8, 24);
      var spots0 = [[4, 2], [12, -4], [2, -14], [16, -12], [9, -22]];
      for (var a = 0; a < spots0.length; a++) {
        spFoe21(a === 2 ? 'smg' : 'rifle', spots0[a][0], spots0[a][1], 'p0');
      }
      mgNests21(2, -12, undefined, 0.4, 'mg0');
      saySq('Sargento Hallmann', '¡Todos a cubierto! ¡Esa artillería está barriendo el barrio!', 3.4);
      setTimeout(function () {
        if (level !== 21 || V.ph !== 0) return;
        saySq('Sanitario Lenk', '¡Hallmann! ¡Tenemos dos heridos en la casa de la esquina!', 3.4);
      }, 5000);
      setTimeout(function () {
        if (level !== 21 || V.ph !== 0) return;
        saySq('Soldado Vogt', '¡No pienso entrar ahí! ¡Hay tiradores en las ventanas!', 3.2);
      }, 9000);
    } else if (ph === 1) {
      obj21('II · Recuperad el puesto de radio de la Aduana y neutralizad la MG08', 8, -190);
      var spots1 = [[8, -78], [-4, -96], [18, -100], [24, -128], [-8, -140], [34, -150], [10, -168], [-18, -164]];
      for (var b = 0; b < spots1.length; b++) {
        spFoe21(b === 3 ? 'smg' : b === 6 ? 'officer' : 'rifle', spots1[b][0], spots1[b][1], 'p1');
      }
      mgNests21(46.6, -146, 7.5, 1.6, 'mg1');
      marker21(-30, -192, '[E] Recuperar el puesto de radio de la Aduana', 4.0, function () {
        V.radioDone = 1;
        try { if (typeof score !== 'undefined') score += 400; } catch (e) { }
        try { if (typeof feed === 'function') feed('★ Radio de campaña recuperada'); } catch (e) { }
        radio21('Aquí Cuervo 3. El puerto está cercado: Eisenmark y Volskaya cierran el perímetro por el sur. Repliegaos hacia el último muelle antes del amanecer.', 6.0);
        saySq('Radiotelegrafista Merten', '¡Escucha esto, sargento! ¡Nos quedan dos horas antes de que cierren el puerto!', 4.0);
      }, { dur: 2.2, color: 0x7ad0f0 });
      saySq('Sargento Hallmann', '¡Aduana! La MG08 domina la plaza desde el balcón. ¡O la buscamos por dentro o no pasamos!', 4.2);
    } else if (ph === 2) {
      obj21('III · Atravesad el Callejón de los Curtidores', 0, -250);
      var spots2 = [[0, -214], [-2, -232], [2, -252], [-1, -274], [1, -296], [0, -318]];
      for (var c = 0; c < spots2.length; c++) {
        spFoe21(c % 3 === 0 ? 'smg' : 'rifle', spots2[c][0], spots2[c][1], 'p2');
      }
      addChargers21([[-6, -240], [6, -262], [-4, -286]]);
      saySq('Sargento Hallmann', '¡Callejón! Distancias de tres metros. ¡Bayoneta y granada, nada de mirar a lo lejos!', 4.2);
      saySq('Cabo Stein', '¡No disparéis hasta verlos! ¡Rebotes por todos lados!', 3.0);
      setTimeout(function () {
        if (level !== 21 || V.ph !== 2) return;
        saySq('Soldado Vogt', '¡Están saliendo de las puertas!', 2.4);
      }, 4000);
    } else if (ph === 3) {
      obj21('IV · Conseguid el Panzerfaust y destruid el blindado de la calle', -20, -364);
      var spots3 = [[4, -350], [-6, -374], [10, -392], [-14, -404], [18, -420], [0, -436], [-10, -466], [16, -470]];
      for (var d = 0; d < spots3.length; d++) {
        spFoe21(d === 5 ? 'officer' : d % 3 === 0 ? 'smg' : 'rifle', spots3[d][0], spots3[d][1], 'p3');
      }
      marker21(-20, -362, '[E] Coger Panzerfaust (depósito de municiones)', 3.2, function () {
        try { P.pzf = 2; P.pzfOn = true; } catch (e) { }
        try { if (typeof say === 'function') say('Panzerfaust al hombro. FUEGO para disparar · Q para guardarlo.', 3.6); } catch (e2) { }
        try { if (typeof tn18 === 'function') tn18('square', 500, 480, 0.08, 0.04); } catch (e3) { }
        try { if (typeof feed === 'function') feed('★ Panzerfaust recogido · apuntad al blindado'); } catch (e4) { }
      }, { dur: 1.2, color: 0x9ad06a });
      spawnTank21(6, -420, 1.5708, 'sokol');
      saySq('Ametrallador Brauer', '¡Blindado en la calle de los almacenes! ¡No tengo nada que le haga cosquillas!', 3.6);
    } else if (ph === 4) {
      obj21('V · Cruzad la Estación Ferroportuaria', 6, -610);
      var spots4 = [[-40, -516], [-16, -528], [14, -520], [44, -516], [70, -540], [-56, -566], [22, -560], [58, -584], [-24, -600], [40, -616]];
      for (var f = 0; f < spots4.length; f++) {
        spFoe21(f % 4 === 0 ? 'smg' : f === 7 ? 'officer' : 'rifle', spots4[f][0], spots4[f][1], 'p4');
      }
      mgNests21(12, -640, 9.4, 0.2, 'mg4');
      spawnTank21(66, -586, -1.2, 'eis');
      saySq('Sargento Hallmann', '¡Playa de vías! ¡Vamos a cruzar por el andén, no por el descampado!', 3.6);
      setTimeout(function () {
        if (level !== 21 || V.ph !== 4) return;
        radio21('Cuervo 3, blindado en la estación. Si tenéis Panzerfaust, usadlo.', 3.6);
      }, 6000);
    } else if (ph === 5) {
      obj21('VI · Resistid el contraataque en la Fortaleza del Muelle', 6, -760);
      V.holdGoal = DK21(75, 95, 115);
      V.holdT = 0;
      var spots5 = [[-2, -712], [18, -714], [34, -724], [-8, -752], [22, -770], [12, -798]];
      for (var g = 0; g < spots5.length; g++) {
        spFoe21(g === 1 ? 'officer' : g % 2 ? 'smg' : 'rifle', spots5[g][0], spots5[g][1], 'p5');
      }
      mgNests21(10, -784, undefined, 3.14, 'mg5a');
      mgNests21(-2, -760, undefined, 1.2, 'mg5b');
      marker21(-30, -702, '[E] Puesto de mando: recuperar la radio de campaña', 3.6, function () {
        V.radioDone = 1;
        saySq('Radiotelegrafista Merten', '¡Radio enlazada con la batería de morteros! Podemos pedir fuego cuando queramos.', 4.0);
        try { if (typeof feed === 'function') feed('★ Radio de campaña asegurada'); } catch (e) { }
      }, { dur: 2.0, color: 0x7ad0f0 });
      saySq('Sargento Hallmann', '¡Aquí nos quedamos! ¡Aguantad la posición hasta que la columna cruce el muelle!', 4.0);
      radio21('A todas las unidades: Eisenmark y Volskaya lanzan el contraataque sobre el muelle. Resistid y replegaos por la carretera costera.', 5.4);
    } else if (ph === 6) {
      obj21('VII · Solicitad fuego de morteros y alcanzad la carretera de evacuación', 46, -876);
      var spots6 = [[20, -840], [34, -856], [50, -870], [66, -886], [82, -902], [96, -920], [-14, -856]];
      for (var h = 0; h < spots6.length; h++) {
        spFoe21(h === 4 ? 'officer' : h % 3 === 0 ? 'smg' : 'rifle', spots6[h][0], spots6[h][1], 'p6');
      }
      mgNests21(56, -884, undefined, 1.9, 'mg6');
      var wMortar = marker21(24, -844, '[E] Solicitar fuego de morteros sobre la carretera', 3.8, function () {
        if (V.mortarCd > 0) {
          try { if (typeof say === 'function') say('La batería recarga. Espera ' + Math.ceil(V.mortarCd) + ' s.', 2.4); } catch (e) { }
          wMortar.done = false;
          if (wMortar.mesh) wMortar.mesh.visible = true;
          return;
        }
        requestMortarFire21(72, -898, 3);
      }, { dur: 0, color: 0xff9a50 });
      saySq('Sargento Hallmann', '¡Carretera costera! ¡Merten, pide fuego sobre la curva antes de que nos encierren!', 4.2);
      setTimeout(function () {
        if (level !== 21 || V.ph !== 6) return;
        saySq('Cabo Stein', '¡Vienen por el flanco este! ¡Fuego de supresión!', 3.0);
      }, 8000);
    } else {
      obj21('VIII · ¡AL CAMIÓN! Corred hacia el último muelle', 112, -962);
      var spots7 = [[54, -886], [70, -900], [86, -916], [98, -936], [60, -940], [104, -952], [40, -906]];
      for (var k = 0; k < spots7.length; k++) {
        spFoe21(k === 3 ? 'smg' : 'rifle', spots7[k][0], spots7[k][1], 'p7');
      }
      saySq('Sargento Hallmann', '¡No os detengáis por nada del mundo! ¡Al camión, corred!', 3.4);
      setTimeout(function () {
        if (level !== 21 || V.ph !== 7) return;
        try {
          if (V.sq[3]) { downAlly21(V.sq[3]); }
          saySq('Sargento Hallmann', '¡Lenk ha caído! ¡Lo cargamos en el camión, no lo dejamos!', 3.6);
          if (typeof burst === 'function') burst(cam.position.x + 6, 1.5, cam.position.z - 6, 0xff8020, 14, 0.7, 8);
          if (typeof shake !== 'undefined') shake = Math.max(shake || 0, 1.4);
        } catch (e) { }
      }, 9000);
      setTimeout(function () {
        if (level !== 21 || V.ph !== 7) return;
        saySq('Sargento Hallmann', '¡El camión está en el muelle! ¡Últimos metros!', 3.0);
      }, 18000);
    }
    try { if (typeof VERESK_HUD !== 'undefined') { } } catch (e) { }
  }

  /* ==========================================================================
     13. ACTUALIZACIÓN DE LA MISIÓN
     ========================================================================== */
  function alliesTick21(dt) {
    var pp = P.g.position;
    for (var i = 0; i < V.sq.length; i++) {
      var n = V.sq[i];
      if (!n || !n.g || !n.g.visible || n.down17 || n.dead17) continue;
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
      var ox = (i - 2) * 2.4, oz = 3.6;
      var tx = pp.x + ox, tz = pp.z + oz;
      var dp = Math.hypot(tx - n.g.position.x, tz - n.g.position.z);
      if (dp > 6.5) {
        n.tgt = [tx, tz];
        n.sp = dp > 26 ? 6.4 : 4.4;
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

  function advanceCheck21(dt) {
    var pp = P.g.position, alive = 0;
    if (typeof enemies !== 'undefined') {
      for (var i = 0; i < enemies.length; i++) if (enemies[i] && enemies[i].hp > 0) alive++;
    }
    var px = pp.x - X21;
    if (V.ph === 0) {
      if (px !== px) return;
      if (pp.z < -34 && alive <= 2) go21(1);
      else if (V.T > 150 && pp.z < -20) go21(1);
    } else if (V.ph === 1) {
      if (V.radioDone && V.mgDown && pp.z < -176) go21(2);
      else if (V.T > 240 && pp.z < -176) go21(2);
    } else if (V.ph === 2) {
      if (pp.z < -330 && alive <= 3) go21(3);
    } else if (V.ph === 3) {
      var tankOk = !V.tank || !V.tank.alive;
      if (pp.z < -492 && (tankOk || V.T > 130)) go21(4);
    } else if (V.ph === 4) {
      if (pp.z < -652 && alive <= 5) go21(5);
      else if (V.T > 210 && pp.z < -640) go21(5);
    } else if (V.ph === 5) {
      V.holdT += dt;
      if (V.holdT > V.holdGoal) go21(6);
      else if (!V.ev.wave2 && V.holdT > V.holdGoal * 0.45) {
        V.ev.wave2 = 1;
        var spots = [[-6, -700], [26, -700], [14, -812], [-2, -812]];
        for (var w = 0; w < spots.length; w++) spFoe21(w % 2 ? 'smg' : 'rifle', spots[w][0], spots[w][1], 'p5b');
        saySq('Sargento Hallmann', '¡Segunda oleada por los flancos! ¡Brauer, fuego de supresión!', 3.4);
      } else if (!V.ev.wave3 && V.holdT > V.holdGoal * 0.75) {
        V.ev.wave3 = 1;
        var sp2 = [[10, -816], [0, -820], [20, -812]];
        for (var w2 = 0; w2 < sp2.length; w2++) spFoe21('smg', sp2[w2][0], sp2[w2][1], 'p5c');
        saySq('Sargento Hallmann', '¡Última oleada! ¡Aguantad, ya están cruzando el muelle!', 3.6);
      }
    } else if (V.ph === 6) {
      if (V.mortarUsed && pp.z < -828) go21(7);
    } else if (V.ph === 7) {
      var d = Math.hypot(pp.x - (X21 + K21.truckAt[0]), pp.z - K21.truckAt[1]);
      if (d < 6.5) finish21();
    }
    if (V.mortarCd > 0) V.mortarCd = Math.max(0, V.mortarCd - dt);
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
     14. FINAL DE MISIÓN
     ========================================================================== */
  function finish21() {
    if (V.ending) return;
    V.ending = true;
    V.endT = 0;
    try {
      if (typeof P !== 'undefined' && P) { P.hp = Math.max(P.hp, 40); }
      if (typeof playing !== 'undefined') playing = false;
      if (P && P.mg) { P.mg = false; curMG = null; }
    } catch (e) { }
    try { if (typeof boom === 'function') boom(new T.Vector3(X21 + 118, 3, -940)); } catch (e2) { }
    try {
      if (typeof feed === 'function') feed('★ El camión arranca. Varesk queda atrás.');
      if (typeof talk === 'function') talk([['Sargento Hallmann', '¡Arriba! ¡Todos al camión! ¡No miramos atrás!', 3.4]]);
    } catch (e3) { }
    try { if (window.AUDIO_VGAI) window.AUDIO_VGAI.playEvent('truck_engine', { vol: 0.7 }); } catch (e4) { }
    /* el camión acelera por el muelle */
    setTimeout(function () { endScreen21(); }, 7000);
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
        '• Apoyo de morteros: <b>' + (st.mortarUsed ? 'Solicitado' : 'No solicitado') + '</b><br>' +
        '• Tiempo de operación: <b>' + mins + ' min</b><br><br>' +
        '<i>«El camión acelera por el muelle. Las dos lunas siguen sobre Varesk, y el puerto sigue cercado por Eisenmark y Volskaya, pero la columna de Veyrn llegó al muelle.»</i><br><br>' +
        '<b style="font-size:20px;color:#e0b050">PUNTUACIÓN: ' + (typeof score !== 'undefined' ? score : 0) + '</b>';
    }
    try { localStorage.setItem('doslunas21', '1'); } catch (e3) { }
    try { if (window.AUDIO_VGAI) window.AUDIO_VGAI.playEvent('kokoro_civil_01', { vol: 0.9 }); } catch (e4) { }
    try { if (window.codShow) window.codShow('cpM'); } catch (e5) { }
  }

  function endCine21(dt) {
    if (!V.ending) return;
    V.endT += dt;
    var t = V.endT;
    try {
      if (V.truck) {
        V.truck.position.z += dt * Math.min(9, 2 + t * 2.2);
        V.truck.position.x += dt * 0.8;
        V.truck.position.y = vfl21(V.truck.position.x - X21, V.truck.position.z);
        if (typeof truckDrive13 === 'function') truckDrive13(V.truck, dt * 6, true);
      }
      cam.position.set(X21 + 104 - Math.sin(t * 0.4) * 6, 4.2 + Math.sin(t * 0.6) * 0.4, -948 + t * 1.2);
      if (V.truck) cam.lookAt(V.truck.position.x, V.truck.position.y + 1.6, V.truck.position.z);
      if (t > 1.5 && !V.ev.endBoom) {
        V.ev.endBoom = 1;
        if (typeof boom === 'function') boom(new T.Vector3(X21 + 40, 3, -880));
      }
      if (t > 3.6 && !V.ev.endBoom2) {
        V.ev.endBoom2 = 1;
        if (typeof boom === 'function') boom(new T.Vector3(X21 + 70, 4, -820));
        try { if (typeof flashLight === 'function') flashLight(X21 + 40, 8, -880, 9, 0.8, 0xffd090); } catch (e) { }
      }
    } catch (e2) { }
  }

  /* ==========================================================================
     15. ARRANQUE
     ========================================================================== */
  function startLevel21() {
    if (typeof level !== 'undefined') level = 21;
    buildVaresk21();
    try { if (typeof clearStage === 'function') clearStage(); } catch (e) { }
    try {
      WC.x = X21 + 10; WC.z = -440; WC.r = 900;
      if (typeof mobs !== 'undefined' && mobs) { for (var m = 0; m < mobs.length; m++) if (mobs[m].g) scene.remove(mobs[m].g); mobs.length = 0; }
      if (typeof convoy !== 'undefined' && convoy) { for (var c = 0; c < convoy.length; c++) if (convoy[c].g) scene.remove(convoy[c].g); convoy.length = 0; }
      if (typeof npcs !== 'undefined' && npcs) { for (var n = 0; n < npcs.length; n++) if (npcs[n].g) scene.remove(npcs[n].g); npcs.length = 0; }
      if (typeof lightsInit === 'function') lightsInit();
      if (typeof searchSet === 'function') searchSet(false);
    } catch (e2) { }

    V.on = true;
    V.kills = 0; V.lost = 0; V.saved = 0; V.vk = 0; V.gk = 0;
    V.mgDown = 0; V.radioDone = 0; V.pzfUsed = 0; V.tankDown = 0;
    V.mortarUsed = 0; V.mortarCd = 0; V.ending = false; V.endT = 0;
    V.t0 = typeof time !== 'undefined' ? time : 0;
    V.builtAt = V.t0;

    if (!V.w0 && typeof P !== 'undefined' && P && P.weapons) V.w0 = JSON.parse(JSON.stringify(P.weapons));
    try {
      if (typeof refill === 'function') refill(0);
      if (P && P.weapons) {
        Object.assign(P.weapons.rifle, { mag: 5, max: 5, reserve: 45, cd: 0.52, dmg: 46, reload: 2.1, fov: 4, n: 'Fusil Veyrn V98' });
        Object.assign(P.weapons.revolver, { mag: 8, max: 8, reserve: 32, cd: 0.30, dmg: 36, reload: 1.9, fov: 4 });
        Object.assign(P.weapons.smg, { mag: 32, max: 32, reserve: 96, cd: 0.085, dmg: 18, reload: 2.1, fov: 1 });
        P.cur = 'rifle';
        P.grenades = 4;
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

    /* escuadra y acto */
    var cpSel = document.getElementById('cp21');
    var cp = cpSel ? +cpSel.value : 0;
    if (!isFinite(cp)) cp = 0;
    var sp = K21.cps[cp] || K21.spawn;
    camTo21(sp[0], sp[1]);
    try { if (typeof yaw !== 'undefined') yaw = 0.02; if (typeof pitch !== 'undefined') pitch = 0.03; } catch (e12) { }
    V.sq = [];
    V.all = [];
    squad21(sp[0], sp[1]);

    try { if (typeof obj9 === 'function') obj9('Acto I · Sobrevivid al bombardeo', X21 + 8, 24); } catch (e13) { }
    load21(cp, true);

    /* eventos ambientales */
    aerialEvent21();
    try {
      if (typeof say === 'function') say('VARESK · 1922 · OPERACIÓN LAS DOS LUNAS', 5.0);
      if (typeof talk === 'function') talk([['Sargento Hallmann', 'Escuadra, esto es el último muelle. Si perdemos el puerto, perdemos la isla.', 4.4]]);
    } catch (e14) { }
    try { if (typeof DOORS_VGAI !== 'undefined' && window.DOORS_VGAI.ensureDoorsForLevel) window.DOORS_VGAI.ensureDoorsForLevel(21); } catch (e15) { }
    try { if (typeof document !== 'undefined') document.title = 'AETHRION 1922 · Las Dos Lunas — El Último Muelle'; } catch (e16) { }
  }

  /* ==========================================================================
     16. HOOKS
     ========================================================================== */
  function installHooks21() {
    /* terreno */
    if (typeof window.floorAt === 'function' && !window.floorAt._v21) {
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
      window.floorAt._v21 = 1;
    }

    /* fuego: Panzerfaust propio del nivel 21 */
    if (typeof window.fire === 'function' && !window.fire._v21) {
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
      window.fire._v21 = 1;
    }

    /* update principal */
    if (typeof window.update === 'function' && !window.update._v21) {
      var _upd = window.update;
      window.update = function (dt) {
        _upd(dt);
        if (level !== 21) {
          if (V.on) leave21();
          return;
        }
        if (typeof playing === 'undefined' || !playing) {
          atmos21(Math.min(dt, 0.05));
          endCine21(dt);
          return;
        }
        var t0 = performance.now();
        if (!V.built) buildVaresk21();
        V.T += dt;
        /* terreno del jugador */
        var pp = P.g.position;
        pp.x = cl21(pp.x, X21 - 100, X21 + 126);
        pp.z = cl21(pp.z, -1000, 82);
        var fy = vfl21(pp.x - X21, pp.z);
        if (pp.y < fy) { pp.y = fy; P.vy = Math.max(0, P.vy); }
        /* sistemas */
        workTick21(dt);
        mgDownCheck21();
        alliesTick21(dt);
        bayonetTick21(dt);
        rokTick21(dt);
        shellTick21(dt);
        checkpointLogic21(dt);
        advanceCheck21(dt);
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
                (V.mortarCd > 0 ? ' · MORTEROS ' + Math.ceil(V.mortarCd) + ' s' : '');
            }
          }
        } catch (e3) { }
        /* munición / HUD inferior */
        try {
          if (!P.mg) {
            var w = P.weapons[P.cur];
            var am = document.getElementById('ammo');
            if (am && w) {
              var nm = { rifle: 'FUSIL VEYRN V98', smg: 'SUBFUSIL STURM V22', revolver: 'PISTOLA V-08' }[P.cur] || '';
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
      window.update._v21 = 1;
    }

    /* interacción */
    if (typeof window.interact === 'function' && !window.interact._v21) {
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
      window.interact._v21 = 1;
    }


    /* bajas */
    if (typeof window.kill === 'function' && !window.kill._v21) {
      var _kl = window.kill;
      window.kill = function (e) {
        if (level === 21) {
          V.kills++;
          try { if (V.tank && e && e.g && V.tank.g && Math.hypot(e.g.position.x - V.tank.g.position.x, e.g.position.z - V.tank.g.position.z) < 6) { } } catch (er) { }
        }
        return _kl.apply(this, arguments);
      };
      window.kill._v21 = 1;
    }

    /* reaparición en el punto de control */
    if (typeof window.respawnP === 'function' && !window.respawnP._v21) {
      var _rp = window.respawnP;
      window.respawnP = function () {
        _rp.apply(this, arguments);
        if (level === 21) load21(V.cpPh || 0, true);
      };
      window.respawnP._v21 = 1;
    }

    /* pasos según superficie */
    if (typeof window.surf35 === 'function' && !window.surf35._v21) {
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
      window.surf35._v21 = 1;
    }

    /* victoria */
    if (typeof window.end === 'function' && !window.end._v21) {
      window.__end21_orig = window.end;
      var _en = window.end;
      window.end = function (w) {
        if (level === 21 && w) {
          if (!V.ending) { finish21(); return; }
          return;
        }
        return _en.apply(this, arguments);
      };
      window.end._v21 = 1;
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
    V.on = false;
    clearMarkers21();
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
      pzf: V.pzfUsed, mortar: V.mortarUsed, mortarCd: Math.round(V.mortarCd),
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
     18. API Y ARRANQUE
     ========================================================================== */
  var api = {
    version: 'V.GAI.1.0',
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
    routes: K21.routes
  };
  window.VARESK21 = api;
  window.startLevel21 = startLevel21;
  window.AETH.vgai.varesk = api;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installHooks21);
  else installHooks21();
  /* reintento por si el DOM tarda */
  setTimeout(function () { try { installHooks21(); } catch (e) { } }, 900);
})();
