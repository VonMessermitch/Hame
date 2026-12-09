/* KD · Operación Koruna IV · MUNDO (Agente A)
   Sectores fusionados (una malla por material y sector), colisión idéntica a lo visual (obstB), mostrar/ocultar por sector.
   API: KD.W = { groundY, walk, push, los, sector, pts, dust, collapse, light, sky, weather, ... }.
   Convención de colisión del motor: obstB {x,z,hw,hd,h,y0,step}; piso con superficie F => h=F-0.45. */
(function () {
  'use strict';
  window.KD = window.KD || {};
  var KD = window.KD;
  var TH = window.THREE || T;
  var OA = window.ORUN_ARQ || null;   /* kit de arquitectura de Orun (kd_orun_arq.js); si falta, el nivel usa los materiales y piezas anteriores */
  var W = { sectors: {}, pts: {}, anim: [], ready: false, cur: 'pro', visible: {}, rubble: [], R: null };
  KD.W = W;

  function det() { try { var d = +G.detail; return d >= 0 && d <= 2 ? d : 1; } catch (e) { return 1; } }
  var DM = function () { return [0.5, 1, 1.4][det()]; };

  /* PRNG determinista */
  var _s = 1234567;
  function rnd() { _s = (_s * 1664525 + 1013904223) >>> 0; return _s / 4294967296; }
  function seed(n) { _s = (n * 2654435761) >>> 0; }

  /* ---------------------------------------------------------- texturas --- */
  function cvTex(w, h, fn, rep) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    var t = new TH.CanvasTexture(c); t.wrapS = t.wrapT = TH.RepeatWrapping; if (rep) t.repeat.set(rep, rep); return t;
  }
  var TEX = {};
  function texStone() {
    if (OA) return TEX.stone || (TEX.stone = OA.tex('sil'));
    return TEX.stone || (TEX.stone = cvTex(128, 128, function (c, w, h) {
      c.fillStyle = '#9a9a9a'; c.fillRect(0, 0, w, h); var y = 0, s = 7;
      while (y < h) { var rh = 22 + (s++ % 3) * 6, x = -(s * 13 % 30); while (x < w) { var bw = 30 + (s++ * 17 % 28), v = 128 + ((s * 37) % 50); c.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 4) + ')'; c.fillRect(x + 1.5, y + 1.5, bw - 3, rh - 3); x += bw; } y += rh; }
      for (var i = 0; i < 260; i++) { c.fillStyle = 'rgba(0,0,0,' + (0.05 + (i % 5) * 0.02) + ')'; c.fillRect((i * 53) % w, (i * 97) % h, 2, 1 + i % 3); }
    }));
  }
  function texSnow() {
    return TEX.snow || (TEX.snow = cvTex(128, 128, function (c, w, h) {
      c.fillStyle = '#e8ecf0'; c.fillRect(0, 0, w, h);
      for (var i = 0; i < 700; i++) { var v = 205 + (i * 31) % 45; c.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 6) + ',.5)'; c.fillRect((i * 71) % w, (i * 43) % h, 3 + i % 4, 2 + i % 3); }
    }));
  }
  function texFog() {
    return TEX.fog || (TEX.fog = (function () {
      var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new TH.CanvasTexture(c);
    })());
  }
  function texFall() {
    return TEX.fall || (TEX.fall = cvTex(64, 128, function (c, w, h) {
      c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, w, h);
      for (var i = 0; i < 90; i++) { c.fillStyle = 'rgba(200,225,255,' + (0.15 + (i % 6) * 0.07) + ')'; c.fillRect((i * 37) % w, (i * 61) % h, 1 + i % 3, 14 + (i * 7) % 40); }
    }));
  }
  function texEmblem() {
    return TEX.emb || (TEX.emb = (function () {
      var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d');
      x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, 128, 128); x.strokeStyle = '#9fd0ff'; x.lineWidth = 4;
      x.beginPath(); x.arc(64, 64, 56, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(64, 64, 38, 0, 7); x.stroke();
      for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; x.beginPath(); x.moveTo(64 + Math.cos(a) * 20, 64 + Math.sin(a) * 20); x.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); x.stroke(); }
      x.fillStyle = '#cfe8ff'; x.beginPath(); x.arc(64, 64, 10, 0, 7); x.fill();
      return new TH.CanvasTexture(c);
    })());
  }
  W.tex = TEX;

  /* ------------------------------------------------------------ materiales */
  var MAT = {};
  function mats() {
    if (MAT.st) return MAT;
    MAT.st = new TH.MeshLambertMaterial({ vertexColors: true, map: texStone() });
    MAT.sn = new TH.MeshLambertMaterial({ vertexColors: true, map: texSnow() });
    MAT.gl = new TH.MeshBasicMaterial({ vertexColors: true });
    MAT.wt = new TH.MeshLambertMaterial({ color: 0x0b1620, emissive: 0x050a10, transparent: true, opacity: 0.9 });
    MAT.fg = new TH.MeshBasicMaterial({ vertexColors: true, map: texFog(), transparent: true, depthWrite: false, opacity: 0.22, blending: TH.AdditiveBlending });
    return MAT;
  }

  /* -------------------------------------------------- geometrías plantilla */
  var GEO = {};
  function g(key, mk) { return GEO[key] || (GEO[key] = mk()); }
  var gBoxT = function () { return g('b', function () { return new TH.BoxGeometry(1, 1, 1); }); };
  var gCylT = function (seg, rt) { return g('c' + seg + '|' + rt, function () { return new TH.CylinderGeometry(0.5 * rt, 0.5, 1, seg); }); };
  var gDomeT = function () { return g('d', function () { return new TH.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); }); };
  var gSphT = function () { return g('s', function () { return new TH.SphereGeometry(0.5, 12, 8); }); };
  var gConeT = function (seg) { return g('k' + seg, function () { return new TH.ConeGeometry(0.5, 1, seg); }); };
  var gQuadT = function () { return g('q', function () { return new TH.PlaneGeometry(1, 1); }); };

  /* ----------------------------------------------------------- sectores --- */
  var _m = new TH.Matrix4(), _q = new TH.Quaternion(), _e = new TH.Euler(), _p = new TH.Vector3(), _sc = new TH.Vector3(),
    _v = new TH.Vector3(), _nm = new TH.Matrix3(), _c = new TH.Color();
  var CUR = null;      /* sector en construcción */
  var REMAP = {};      /* estilo de piedra por sector: pro/A con escarcha (oe), E con musgo (om) */
  var STY = { pro: { os: 'oe' }, A: { os: 'oe' }, E: { os: 'om' } };
  var rs2 = 777, useR2 = false;   /* el kit de arquitectura usa su propio PRNG para no mover las posiciones aleatorias del nivel */
  function rnd2() { rs2 = (rs2 * 1664525 + 1013904223) >>> 0; return rs2 / 4294967296; }
  var STK = [];        /* pila de transformaciones del constructor */
  var BASEY = 0;       /* desplazamiento vertical del constructor (terrazas) */

  function mkSector(def) {
    var th = -def.rot * Math.PI / 2;
    var M = new TH.Matrix4().makeRotationY(th); M.setPosition(def.ox, 0, def.oz);
    var sec = { id: def.id, def: def, k: def.rot, M: M, buf: {}, col: [], g: new TH.Group(), built: false, shown: false, anim: [], pts: {}, objs: [], mat: {} };
    sec.g.visible = false; sec.g.name = 'kd_' + def.id;
    return sec;
  }
  function Mcur() { return STK.length ? STK[STK.length - 1] : CUR.M; }
  function xf(ox, oz, k, fn) {
    var m = new TH.Matrix4().makeRotationY(-(k || 0) * Math.PI / 2); m.setPosition(ox, 0, oz);
    STK.push(Mcur().clone().multiply(m)); try { fn(); } finally { STK.pop(); }
  }
  function toW(lx, lz) { _v.set(lx, 0, lz).applyMatrix4(Mcur()); return [_v.x, _v.z]; }
  function nb(sec, key) { return sec.buf[key] || (sec.buf[key] = { p: [], n: [], u: [], c: [], i: [], v: 0 }); }

  /* pone una geometría plantilla con color por vértice y UV en metros */
  function put(key, geo, x, y, z, sx, sy, sz, rx, ry, rz, col, tile, jit) {
    if (OA) { if (key === 'st') key = tile >= 8 ? 'oR' : (REMAP.os || 'os'); else if (REMAP[key]) key = REMAP[key]; }
    var b = nb(CUR, key), kuv = OA && OA.keys[key] && OA.keys[key].uv;
    _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e);
    _m.compose(_p.set(x, y + BASEY, z), _q, _sc.set(sx, sy, sz)); _m.premultiply(Mcur());
    _nm.getNormalMatrix(_m);
    var P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, ix = geo.index, i, o;
    var j = 1 + ((useR2 ? rnd2() : rnd()) - 0.5) * (jit === undefined ? 0.1 : jit); _c.setHex(col === undefined ? 0x777777 : col);
    var cr = Math.min(1, _c.r * j), cg = Math.min(1, _c.g * j), cb = Math.min(1, _c.b * j), tl = tile || 5;
    for (i = 0; i < P.count; i++) {
      var px = P.getX(i), py = P.getY(i), pz = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), u, v;
      var ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      if (ax >= ay && ax >= az) { u = pz * sz; v = py * sy; } else if (ay >= az) { u = px * sx; v = pz * sz; } else { u = px * sx; v = py * sy; }
      if (key === 'gl' || key === 'wt' || key === 'fg' || kuv) { u = U.getX(i); v = U.getY(i); } else { u = u / tl + x * 0.013; v = v / tl + y * 0.017; }
      _v.set(px, py, pz).applyMatrix4(_m); b.p.push(_v.x, _v.y, _v.z);
      _v.set(nx, ny, nz).applyMatrix3(_nm).normalize(); b.n.push(_v.x, _v.y, _v.z);
      b.u.push(u, v); b.c.push(cr, cg, cb);
    }
    if (ix) for (i = 0; i < ix.count; i++) b.i.push(ix.getX(i) + b.v); else for (i = 0; i < P.count; i++) b.i.push(b.v + i);
    b.v += P.count;
  }

  /* colisión: AABB del rectángulo en espacio del constructor */
  function colRect(lx, lz, hw, hd, top, bot, step, tag) {
    var m = Mcur().elements, c = toW(lx, lz);
    var hx = Math.abs(m[0]) * hw + Math.abs(m[8]) * hd, hz = Math.abs(m[2]) * hw + Math.abs(m[10]) * hd;
    var o = { x: c[0], z: c[1], hw: hx, hd: hz, h: top + BASEY, y0: bot > 0 ? bot + BASEY : (BASEY ? BASEY : 0), kd: CUR.id };
    if (step) o.step = true; if (tag) o.tag = tag;
    CUR.col.push(o); return o;
  }

  /* ---------------------------------------------------- primitivas de obra */
  /* caja centrada: (x,y,z) centro; o: {m:'st'|'sn'|'gl', c:0 sin colisión, ry, rx, rz, tile, step, jit, tag} */
  function B(x, y, z, w, h, d, col, o) {
    o = o || {}; var m = o.m || 'st';
    if (o.v !== 0) put(m, gBoxT(), x, y, z, w, h, d, o.rx, o.ry, o.rz, col, o.tile, o.jit);
    if (o.c !== 0 && m !== 'gl') {
      var top = y + h / 2, bot = y - h / 2, ry = o.ry || 0, ww = w, dd = d;
      var q = Math.round(ry / (Math.PI / 2)); if (Math.abs(ry - q * Math.PI / 2) < 0.01) { if (q & 1) { ww = d; dd = w; } }
      else { var cs = Math.abs(Math.cos(ry)), sn = Math.abs(Math.sin(ry)); ww = w * cs + d * sn; dd = w * sn + d * cs; }
      var hh = (top <= 3.2 && bot <= 0.6 && !o.wall) ? top - 0.45 : top;
      return colRect(x, z, ww / 2, dd / 2, hh, bot <= 0.6 ? 0 : bot, o.step, o.tag);
    }
  }
  function Bg(x, y, z, w, h, d, col, o) { o = o || {}; o.m = 'gl'; o.c = 0; return B(x, y, z, w, h, d, col, o); }
  function Cy(x, y, z, r, h, col, o) {
    o = o || {}; var m = o.m || 'st', seg = o.seg || 8, rt = o.rt === undefined ? 1 : o.rt;
    if (o.v !== 0) put(m, gCylT(seg, rt), x, y, z, r * 2, h, r * 2, o.rx, o.ry, o.rz, col, o.tile, o.jit);
    if (o.c !== 0 && m !== 'gl') { var top = y + h / 2, bot = y - h / 2, hh = (top <= 3.2 && bot <= 0.6) ? top - 0.45 : top; return colRect(x, z, r * 0.92, r * 0.92, hh, bot <= 0.6 ? 0 : bot, false, o.tag); }
  }
  function Dome(x, y, z, r, h, col, o) { o = o || {}; put(o.m || 'st', gDomeT(), x, y, z, r * 2, h * 2, r * 2, 0, 0, 0, col, o.tile || 6); }
  function Cone(x, y, z, r, h, col, o) { o = o || {}; put(o.m || 'st', gConeT(o.seg || 6), x, y, z, r * 2, h, r * 2, o.rx || 0, 0, o.rz || 0, col, o.tile || 6); }
  function Quad(x, y, z, w, h, col, o) { o = o || {}; put(o.m || 'gl', gQuadT(), x, y, z, w, h, 1, o.rx || 0, o.ry || 0, 0, col, 1, o.jit === undefined ? 0 : o.jit); }

  /* losa: superficie en F, espesor t; rectángulo [x0,x1]x[z0,z1] */
  function Slab(x0, z0, x1, z1, F, t, col, o) {
    o = o || {}; t = t || 0.6; var w = x1 - x0, d = z1 - z0;
    put(o.m || 'st', gBoxT(), (x0 + x1) / 2, F - t / 2, (z0 + z1) / 2, w, t, d, 0, 0, 0, col, o.tile, o.jit);
    if (o.c !== 0) colRect((x0 + x1) / 2, (z0 + z1) / 2, w / 2, d / 2, F - 0.45, Math.max(0, F - t), false, o.tag);
  }
  /* escalera recta que sube de F0 a F1 a lo largo de z (axis 'z') o x (axis 'x'); dir=+1 avanza hacia +, -1 hacia -; base: piso de abajo */
  function Stairs(cx, cz, w, len, F0, F1, axis, dir, col, base, o) {
    o = o || {}; var n = Math.max(1, Math.ceil(Math.abs(F1 - F0) / 0.43)), run = len / n, i;
    base = base === undefined ? Math.min(F0, F1) - 0 : base; if (o.hollow) base = Math.min(F0, F1);
    for (i = 0; i < n; i++) {
      var S = F0 + (F1 - F0) * (i + 1) / n, pos = -len / 2 + run * (i + 0.5); if (dir < 0) pos = -pos;
      var h = S - base; if (h < 0.05) continue;
      var x = axis === 'x' ? cx + pos : cx, z = axis === 'z' ? cz + pos : cz, ww = axis === 'x' ? run : w, dd = axis === 'z' ? run : w;
      put(o.m || 'st', gBoxT(), x, base + h / 2, z, ww, h, dd, 0, 0, 0, col, 3, 0.06);
      colRect(x, z, ww / 2, dd / 2, S - 0.45, base, true, o.tag);
    }
    return n;
  }
  /* pared recta a lo largo de x (z1==z2) o de z (x1==x2); ops: huecos [a,b,ya,yb] en la coordenada del eje */
  function Wall(x1, z1, x2, z2, y0, y1, th, col, ops, o) {
    o = o || {}; var ax = Math.abs(x2 - x1) >= Math.abs(z2 - z1), a0 = ax ? Math.min(x1, x2) : Math.min(z1, z2), a1 = ax ? Math.max(x1, x2) : Math.max(z1, z2);
    var fix = ax ? z1 : x1; ops = (ops || []).slice().sort(function (p, q) { return p[0] - q[0]; });
    function piece(s, e, ya, yb) {
      if (e - s < 0.05 || yb - ya < 0.05) return;
      var mid = (s + e) / 2, my = (ya + yb) / 2, L = e - s, hh = yb - ya;
      var m = o.m || 'st';
      if (ax) { put(m, gBoxT(), mid, my, fix, L, hh, th, 0, 0, 0, col, o.tile, o.jit); if (o.c !== 0) colRect(mid, fix, L / 2, th / 2, yb, ya <= 0.6 ? 0 : ya, false, o.tag); }
      else { put(m, gBoxT(), fix, my, mid, th, hh, L, 0, 0, 0, col, o.tile, o.jit); if (o.c !== 0) colRect(fix, mid, th / 2, L / 2, yb, ya <= 0.6 ? 0 : ya, false, o.tag); }
    }
    var cur = a0;
    ops.forEach(function (op) { piece(cur, op[0], y0, y1); piece(op[0], op[1], y0, op[2]); piece(op[0], op[1], op[3], y1); cur = op[1]; });
    piece(cur, a1, y0, y1);
  }
  /* sumidero del kit de Orun: escribe en los buffers del sector (coordenadas del constructor) */
  var KS = { put: function (key, geo, x, y, z, sx, sy, sz, rx, ry, rz, col, tile, jit) { useR2 = true; try { put(key, geo, x, y, z, sx, sy, sz, rx, ry, rz, col, tile, jit); } finally { useR2 = false; } },
    col: function (x, z, hw, hd, top, bot, step, tag) { return colRect(x, z, hw, hd, top, bot, step, tag); } };
  Object.defineProperty(KS, 'det', { get: function () { return det(); } });
  W.KS = KS;
  function OK(name, o) { if (OA && OA[name]) { OA[name](KS, o); return true; } return false; }
  /* columna tallada: base, fuste, capitel, banda emisiva (kit: facetada con anillos de bronce y veta de aetherita) */
  function Column(x, z, r, h, col, o) {
    o = o || {};
    if (OA) { OA.columna(KS, { x: x, z: z, r: r, h: h, col: shade(col, 1.0), rings: o.bands === undefined ? 2 : Math.min(3, o.bands), glow: o.glow || 0x46b4d2, c: o.c === 0 ? 0 : 1, tag: o.tag }); return; }
    Cy(x, 0.6, z, r * 1.35, 1.2, col, { c: 0 }); Cy(x, h / 2, z, r, h, col, { seg: o.seg || 8, c: 0 });
    Cy(x, h - 0.6, z, r * 1.3, 1.2, col, { c: 0 });
    for (var k = 1; k <= (o.bands || 2); k++) Bg(x, h * (0.18 + 0.2 * k), z, r * 2.05, 0.18, r * 2.05, o.glow || 0x4a78c0);
    if (o.c !== 0) colRect(x, z, r * 1.3, r * 1.3, h, 0, false, o.tag);
  }
  /* estatua con capucha (de pie o rodilla); kit: guardián encapuchado con lanza y pedestal con glifos */
  function Statue(x, z, F, sc, col, o) {
    o = o || {}; sc = sc || 1;
    if (OA) { OA.estatua(KS, { x: x, z: z, y: F, sc: sc, col: col, lanza: !!o.spear, tipo: o.tipo, ry: o.ry || 0, tag: o.tag }); B(x, F + 0.6 * sc, z, 2 * sc, 1.2 * sc, 2 * sc, 0, { v: 0 }); return; }   /* colisión del pedestal igual que antes */
    B(x, F + 0.6 * sc, z, 2 * sc, 1.2 * sc, 2 * sc, 0x55524e, { tile: 3 });                        /* pedestal */
    var y = F + 1.2 * sc, rob = col || 0x68645e;
    Cy(x, y + 1.3 * sc, z, 0.5 * sc, 2.6 * sc, rob, { rt: 0.55, c: 0 });                              /* túnica */
    B(x, y + 2.15 * sc, z, 0.95 * sc, 0.45 * sc, 0.55 * sc, rob, { c: 0 });                            /* hombros */
    B(x, y + 2.75 * sc, z, 0.46 * sc, 0.6 * sc, 0.46 * sc, shade(rob, 1.1), { c: 0 });                 /* cabeza/capucha */
    B(x + (o.face || 0), y + 2.45 * sc, z + 0.28 * sc, 0.18 * sc, 0.18 * sc, 0.12 * sc, 0x1a1a1c, { c: 0 });
    if (o.spear) { B(x + 0.55 * sc, y + 2.4 * sc, z + 0.1 * sc, 0.07 * sc, 5.2 * sc, 0.07 * sc, 0x3a2a1a, { c: 0 }); B(x + 0.55 * sc, y + 5.1 * sc, z + 0.1 * sc, 0.12 * sc, 0.5 * sc, 0.12 * sc, 0x8a8a8c, { c: 0 }); }
    colRect(x, z, 1.0 * sc, 1.0 * sc, F + 5 * sc, F, false, o.tag);
  }
  function shade(c, k) { _c.setHex(c); _c.multiplyScalar(k); return _c.getHex(); }
  function Crate(x, z, s, col) { B(x, s / 2, z, s, s, s, col || 0x6a4a2a, { tile: 2, ry: (Math.abs(Math.sin(x * 12.9898 + z * 78.233)) % 1 - 0.5) * 0.6 }); }   /* giro determinista: no depende de la secuencia aleatoria del sector */
  function Barrel(x, z, col) { Cy(x, 0.55, z, 0.4, 1.1, col || 0x5a3a22, { seg: 8 }); }
  function Banner(x, y, z, w, h, ry) {   /* estandarte de Orun: terracota desvaído con cuatro coronas, nunca granate */
    if (OA) { OA.estandarte(KS, { x: x, z: z, y: y - h / 2, w: w, h: h - 0.1, ry: ry || 0, fase: x + z }); return; }
    B(x, y, z, w, h, 0.08, 0x8a5240, { ry: ry || 0, c: 0, jit: 0.12 });
    var cs = Math.cos(ry || 0), sn = Math.sin(ry || 0), off = 0.06;
    for (var i = 0; i < 4; i++) { var a = i * Math.PI / 2, lx = Math.cos(a) * w * 0.17, ly = Math.sin(a) * w * 0.17;
      B(x + lx * cs + sn * off, y + ly + h * 0.1, z - lx * sn + cs * off, w * 0.13, w * 0.1, 0.03, 0xb89a58, { ry: ry || 0, c: 0, jit: 0 }); }
    B(x, y + h / 2 + 0.1, z, w + 0.3, 0.12, 0.14, 0x2a2018, { ry: ry || 0, c: 0 });
  }
  /* casa de Orun con interior caminable: puerta en +z local, escalera interior, 2 pisos, azotea. */
  function House(x, z, w, d, rot, o) {
    o = o || {}; var col = o.col || 0x6a6866, H = 4.4, th = 0.6, floors = o.floors || 2;
    xf(x, z, rot || 0, function () {
      var hw = w / 2, hd = d / 2;
      var dr = [-1.7, 1.7, 0, 3.4];
      Wall(-hw, hd, hw, hd, 0, H * floors, th, col, [[dr[0], dr[1], 0, 3.4], [-hw + 2.4, -hw + 3.8, H + 1.2, H + 3.2], [hw - 3.8, hw - 2.4, H + 1.2, H + 3.2]]);
      Wall(-hw, -hd, hw, -hd, 0, H * floors, th, col, [[-hw + 3, -hw + 4.4, 1.3, 3.0], [-hw + 3, -hw + 4.4, H + 1.2, H + 3.2], [hw - 4.4, hw - 3, H + 1.2, H + 3.2]]);
      Wall(-hw, -hd, -hw, hd, 0, H * floors, th, col, [[-2.5, -1, 1.3, 3.0], [-2.5, -1, H + 1.2, H + 3.2]]);
      Wall(hw, -hd, hw, hd, 0, H * floors, th, col, [[1, 2.5, 1.3, 3.0], [1, 2.5, H + 1.2, H + 3.2]]);
      if (OA) {   /* marcos de piedra: puerta de arco, ventanas altas del frente y de atrás, cornisa en el borde de la azotea */
        OA.marcoPuerta(KS, { x: 0, z: hd + th / 2, w: 3.4, h: 3.4, arco: true, col: col });
        if (floors > 1) { OA.marcoVentana(KS, { x: -hw + 3.1, z: hd + th / 2, y: H + 1.2, w: 1.4, h: 2.0, luz: 0, col: col }); OA.marcoVentana(KS, { x: hw - 3.1, z: hd + th / 2, y: H + 1.2, w: 1.4, h: 2.0, luz: 0, col: col });
          OA.marcoVentana(KS, { x: -hw + 3.7, z: -hd - th / 2, y: H + 1.2, w: 1.4, h: 2.0, luz: 0, ry: Math.PI, col: col }); }
        OA.marcoVentana(KS, { x: -hw + 3.7, z: -hd - th / 2, y: 1.3, w: 1.4, h: 1.7, luz: 0, ry: Math.PI, col: col });
        var ry0 = H * floors + (floors > 1 ? 1.1 : 0.0); OA.cornisa(KS, { x0: -hw - 0.2, z0: hd, x1: hw + 0.2, z1: hd, y: ry0, th: th + 0.5, col: col }); OA.cornisa(KS, { x0: -hw - 0.2, z0: -hd, x1: hw + 0.2, z1: -hd, y: ry0, th: th + 0.5, col: col });
        OA.cornisa(KS, { x0: -hw, z0: -hd, x1: -hw, z1: hd, y: ry0, th: th + 0.5, col: col }); OA.cornisa(KS, { x0: hw, z0: -hd, x1: hw, z1: hd, y: ry0, th: th + 0.5, col: col });
      }
      /* ventanas con luz */
      Bg(0, 2.0, -hd + 0.1, 1.2, 1.5, 0.05, 0x5a8ad0, { jit: 0 });
      Bg(-hw + 3.7, H + 2.2, hd - 0.2, 1.2, 1.8, 0.05, 0xffa84a); Bg(hw - 3.1, H + 2.2, hd - 0.2, 1.2, 1.8, 0.05, 0x5a8ad0);
      /* escalera a lo largo de la pared del fondo (sube hacia +x) y forjado */
      var sx0 = -hw + th / 2 + 0.2, n = Stairs(sx0 + 4.4, -hd + th / 2 + 1.5, 2.6, 8.8, 0, H, 'x', 1, 0x77746e, 0);
      var xs = sx0 + 8.8;
      Slab(xs, -hd + th / 2, hw - th / 2, hd - th / 2, H, 0.5, 0x6a6458, { tile: 3 });
      Slab(sx0, -hd + th / 2 + 3.1, xs, hd - th / 2, H, 0.5, 0x6a6458, { tile: 3 });
      if (floors > 1) {
        Slab(-hw, -hd, hw, hd, H * 2, 0.7, 0x5a5650);
        /* parapeto de azotea */
        Wall(-hw, hd, hw, hd, H * 2, H * 2 + 1.1, 0.4, col, null, { c: 0 }); Wall(-hw, -hd, hw, -hd, H * 2, H * 2 + 1.1, 0.4, col, null, { c: 0 });
      }
      /* mobiliario: mesa y banco */
      B(hw - 2, 0.55, -hd + 3.6, 1.6, 1.1, 1.0, 0x4a3420, { tile: 2 });
      if (o.light !== false) Bg(0, 3.8, 0, 0.3, 0.3, 0.3, 0xffb050);
    });
  }
  /* túnel recto en x=0 entre z0 y z1 (z0<z1), ancho w, alto h; gaps {l:[[a,b]],r:[[a,b]]}: huecos en las paredes (empalmes en ángulo) */
  function Tunnel(z0, z1, w, h, col, ya, gaps) {
    ya = ya || 0; gaps = gaps || {}; var L = z1 - z0, zc = (z0 + z1) / 2;
    var mk = function (a) { return (a || []).map(function (g) { return [g[0], g[1], ya, ya + h]; }); };
    Wall(-w / 2, z0, -w / 2, z1, ya, ya + h, 1.6, col, mk(gaps.l)); Wall(w / 2, z0, w / 2, z1, ya, ya + h, 1.6, col, mk(gaps.r));
    B(0, ya + h + 0.8, zc, w + 3.2, 1.6, L, shade(col, 0.8), { wall: 1 });
    for (var k = 0; k < L - 3; k += 7) Bg(-w / 2 + 0.85, ya + 2.2, z0 + k + 1.5, 0.12, 1.2, 0.5, 0x5a8ad0);
    if (OA && det() > 0) TunRibs(z0, z1, w, h, ya, gaps);
  }
  /* nervaduras de dovelas pegadas a los muros del túnel (decoración sin colisión, no angostan el paso) */
  function TunRibs(z0, z1, w, h, ya, gaps) {
    var hw = w / 2 - 0.8, spring = h - hw - 0.7, gl = (gaps && gaps.l || []).concat(gaps && gaps.r || []), z, ok;
    for (z = z0 + 3.5; z < z1 - 2; z += 7) {
      ok = true; gl.forEach(function (g) { if (z > g[0] - 2 && z < g[1] + 2) ok = false; }); if (!ok) continue;
      OA.arco(KS, { x: 0, z: z, y: ya, span: hw * 2, h: spring, th: 0.5, depth: 1.0, pier: 0, glyph: false, c: 0, col: 0x706e69 });
      B(-hw + 0.12, ya + spring / 2, z, 0.3, spring, 1.0, 0x6a6863, { c: 0, tile: 3 }); B(hw - 0.12, ya + spring / 2, z, 0.3, spring, 1.0, 0x6a6863, { c: 0, tile: 3 });
      if (det() > 1) { OA.veta(KS, { x: -hw + 0.3, z: z + 3.5, y: ya + 3, ryl: Math.PI / 2, w: 3, h: 4, color: 0x46b4d2 }); OA.veta(KS, { x: hw - 0.3, z: z + 3.5, y: ya + 3, ryl: -Math.PI / 2, w: 3, h: 4, color: 0x46b4d2 }); }
    }
  }
  /* boca monumental del túnel de enlace sobre la cara interior del muro (zInner = cota de esa cara; dirIn = hacia dónde queda el interior del sector) */
  function Mouth(zInner, dirIn, w, h, th) {
    if (!OA) return; var dp = th + 0.4, zf = zInner + dirIn * 0.35;
    OA.puerta(KS, { x: 0, z: zf - dirIn * dp / 2, ry: dirIn < 0 ? Math.PI : 0, w: w, h: h, pw: 3, depth: dp, c: 0, estandartes: true });
  }
  function entryTun(sec, h, col) { var d = sec.def, L = d.L, t = d.tin || 0; Tunnel(L / 2 - 15, L / 2 + (t ? 6 : 0), 12, h, col, 0, t ? (t > 0 ? { r: [[L / 2 - 6, L / 2 + 6]] } : { l: [[L / 2 - 6, L / 2 + 6]] }) : null); }
  function exitTun(sec, h, col) { var d = sec.def, L = d.L, t = d.tout || 0, J = -L / 2 - d.ex; Tunnel(J - (t ? 6 : 0), -L / 2 + 15, 12, h, col, 0, t ? (t > 0 ? { r: [[J - 6, J + 6]] } : { l: [[J - 6, J + 6]] }) : null); }
  function Floor(x0, z0, x1, z1, col, m, o) { /* suelo visual (tapa a y=0), sin colisión: el motor ya tiene suelo en 0 */
    put(m || 'st', gBoxT(), (x0 + x1) / 2, -0.25, (z0 + z1) / 2, x1 - x0, 0.5, z1 - z0, 0, 0, 0, col, (o && o.tile) || 6, 0.05);
  }
  function Stalactites(x0, z0, x1, z1, yc, n, minL, maxL, col) {
    for (var i = 0; i < n; i++) { var x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), L = minL + rnd() * (maxL - minL), r = 0.8 + L * 0.12;
      put(OA ? 'oR' : 'st', gConeT(5), x, yc - L / 2, z, r * 2, L, r * 2, Math.PI, rnd() * 6, 0, col || 0x3a3a3e, 6, 0.15); }
  }
  function Fogband(x, y, z, w, d, col) { put('fg', gQuadT(), x, y, z, w, d, 1, -Math.PI / 2, 0, 0, col || 0x8aa0c0, 1, 0); }

  /* registrar puntos con nombre (mundo) */
  function pt(name, lx, lz, ly) { var c = toW(lx, lz); var p = [c[0], c[1], ly || 0]; CUR.pts[name] = p; W.pts[CUR.id] = CUR.pts; W.pts[CUR.id + '_' + name] = p; return p; }
  W._k = { setY: function (y) { BASEY = y; }, B: B, Bg: Bg, Cy: Cy, Dome: Dome, Cone: Cone, Quad: Quad, Slab: Slab, Stairs: Stairs, Wall: Wall, Column: Column, Statue: Statue, Crate: Crate, Barrel: Barrel, Banner: Banner, House: House, Tunnel: Tunnel, entryTun: entryTun, exitTun: exitTun, Floor: Floor, Stalactites: Stalactites, Fogband: Fogband, xf: xf, pt: pt, shade: shade, rnd: rnd, seed: seed, put: put, colRect: colRect, toW: toW, gBoxT: gBoxT, gCylT: gCylT, gSphT: gSphT, gDomeT: gDomeT, cur: function () { return CUR; }, DM: DM, det: det, mats: mats };

  /* ------------------------------------------------ construcción y vista --- */
  function flush(sec) {
    var M = mats();
    for (var key in sec.buf) {
      var b = sec.buf[key]; if (!b.v) continue;
      var geo = new TH.BufferGeometry();
      geo.setAttribute('position', new TH.BufferAttribute(new Float32Array(b.p), 3));
      geo.setAttribute('normal', new TH.BufferAttribute(new Float32Array(b.n), 3));
      geo.setAttribute('uv', new TH.BufferAttribute(new Float32Array(b.u), 2));
      geo.setAttribute('color', new TH.BufferAttribute(new Float32Array(b.c), 3));
      geo.setIndex(new TH.BufferAttribute(b.v > 65000 ? new Uint32Array(b.i) : new Uint16Array(b.i), 1));
      geo.computeBoundingSphere();
      var mat = M[key] || (OA && OA.mat(key)) || M.st, glw = key === 'gl' || (OA && OA.keys[key] && OA.keys[key].glow);
      if (glw) { mat = mat.clone(); (sec.mat.glow || (sec.mat.glow = [])).push(mat); if (key === 'gl') { sec.mat.gl = mat; sec.mat.glOn = 1; } }
      var mesh = new TH.Mesh(geo, mat); mesh.frustumCulled = true; mesh.userData.kd = key;
      if (key === 'wt') { mesh.renderOrder = 2; sec.water = mesh; } if (key === 'fg') mesh.renderOrder = 3; if (OA && OA.keys[key] && OA.keys[key].order) mesh.renderOrder = OA.keys[key].order;
      sec.g.add(mesh); sec.verts = (sec.verts || 0) + b.v; sec.tris = (sec.tris || 0) + b.i.length / 3;
    }
    sec.buf = {};
  }
  W.build = function (id) {
    var sec = W.sectors[id]; if (!sec || sec.built) return sec;
    var t0 = performance.now(); CUR = sec; STK.length = 0; REMAP = STY[id] || {}; seed(id.charCodeAt(0) * 977 + (id.length > 1 ? id.charCodeAt(1) : 0));
    var fn = W.builders[id]; if (fn) { try { fn(sec); } catch (e) { console.error('[KD] build ' + id, e); } }
    flush(sec); sec.built = true; sec.buildMs = +(performance.now() - t0).toFixed(1);
    try { scene.add(sec.g); } catch (e) { }
    CUR = null; return sec;
  };
  function setShown(sec, on) {
    if (on && !sec.built) W.build(sec.id);
    if (sec.shown === on) return; sec.shown = on; sec.g.visible = on;
    var i;
    if (on) { for (i = 0; i < sec.col.length; i++) if (obstB.indexOf(sec.col[i]) < 0) obstB.push(sec.col[i]); }
    else { for (i = 0; i < sec.col.length; i++) { var k = obstB.indexOf(sec.col[i]); if (k >= 0) obstB.splice(k, 1); } }
    W.visible[sec.id] = on;
  }
  W.show = function (ids) {
    for (var id in W.sectors) setShown(W.sectors[id], ids.indexOf(id) >= 0);
  };
  function bbox(sec) {
    var d = sec.def, c = new TH.Vector3(0, 0, 0).applyMatrix4(sec.M), o = d.rot % 2;
    var hw = o ? d.L / 2 : d.A / 2, hd = o ? d.A / 2 : d.L / 2; return [c.x - hw, c.x + hw, c.z - hd, c.z + hd];
  }
  W.sector = function (x, z) {
    var best = null, bd = 1e9, id, s, b;
    for (id in W.sectors) {
      s = W.sectors[id]; b = s.bb;
      var dx = Math.max(b[0] - x, 0, x - b[1]), dz = Math.max(b[2] - z, 0, z - b[3]), d = Math.hypot(dx, dz);
      if (d < bd) { bd = d; best = id; }
    }
    /* los túneles de enlace (ex) pertenecen al sector anterior */
    return best || 'pro';
  };
  var ORDER = ['pro', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'esc'];
  /* sectores cercanos (para mostrar vecinos solo si el jugador está a < r del borde) */
  W.update = function (x, z, dt) {
    var cur = W.sector(x, z); W.cur = cur;
    var want = [cur], i, id, s;
    for (i = 0; i < ORDER.length; i++) { id = ORDER[i]; s = W.sectors[id]; if (!s || id === cur) continue; var b = s.bb;
      var d = Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - z, 0, z - b[3])); if (d < (W.nearR || 60)) want.push(id); }
    /* el sector C se ve entero desde el mirador; E, desde la isla */
    for (id in W.sectors) setShown(W.sectors[id], want.indexOf(id) >= 0);
    return cur;
  };

  /* ---------------------------------------------- consultas para el resto --- */
  function nearCols(x, z, fn) {
    var id, s, b, c = W.sector(x, z);
    for (id in W.sectors) { s = W.sectors[id]; if (!s.built) continue; if (id !== c && !(s.shown)) continue; fn(s.col); }
    for (var i = 0; i < W.dyn.length; i++) fn(W.dyn[i]);
  }
  W.dyn = [];   /* colisiones dinámicas (puertas, escombros): arrays de obstáculos */
  W.groundY = function (x, z, y) {
    if (y === undefined) { y = 0.6; try { if (Math.hypot(x - P.g.position.x, z - P.g.position.z) < 30) y = P.g.position.y + 0.6; } catch (e) { } }
    var f = 0;
    nearCols(x, z, function (arr) { for (var i = 0; i < arr.length; i++) { var b = arr[i]; if (Math.abs(x - b.x) < b.hw && Math.abs(z - b.z) < b.hd && (y >= b.h - 0.5 || (b.step && b.h - y <= 1.05 && y >= (b.y0 || 0) - 0.1)) && b.h + 0.45 > f) f = b.h + 0.45; } });
    return f;
  };
  W.walk = function (x, z, r, y) {   /* y (pies) opcional: si se da, se puede pasar por encima de losas y escalones alcanzables */
    r = r || 0.5; var ok = true, s = W.sector(x, z), b = W.sectors[s] && W.sectors[s].bb, hasY = typeof y === 'number' && isFinite(y);
    if (b && (x < b[0] - 8 || x > b[1] + 8 || z < b[2] - 8 || z > b[3] + 8)) ok = false;
    nearCols(x, z, function (arr) {
      for (var i = 0; i < arr.length && ok; i++) { var o = arr[i]; if (o.h < 0.45 || o.step || (o.y0 || 0) >= 1.6 + (hasY ? y : 0)) continue; if (hasY && y >= o.h - 0.55) continue;
        var cx = Math.max(o.x - o.hw, Math.min(o.x + o.hw, x)), cz = Math.max(o.z - o.hd, Math.min(o.z + o.hd, z)); if (Math.hypot(x - cx, z - cz) < r) ok = false; }
    });
    return ok;
  };
  W.push = function (pos, r) {
    r = r || 0.5; var py = pos.y || 0;
    nearCols(pos.x, pos.z, function (arr) {
      for (var i = 0; i < arr.length; i++) { var o = arr[i]; if (py >= o.h - 0.2 || (o.step && o.h - py <= 1.05 && py >= (o.y0 || 0) - 0.1) || (o.y0 && o.y0 >= py + 2)) continue;
        var cx = Math.max(o.x - o.hw, Math.min(o.x + o.hw, pos.x)), cz = Math.max(o.z - o.hd, Math.min(o.z + o.hd, pos.z)), dx = pos.x - cx, dz = pos.z - cz, d = Math.hypot(dx, dz);
        if (d < r) { if (d > 0) { pos.x = cx + dx / d * r; pos.z = cz + dz / d * r; } else { var ox = o.hw - Math.abs(pos.x - o.x), oz = o.hd - Math.abs(pos.z - o.z); if (ox < oz) pos.x = o.x + (pos.x >= o.x ? 1 : -1) * (o.hw + r); else pos.z = o.z + (pos.z >= o.z ? 1 : -1) * (o.hd + r); } } }
    });
    return pos;
  };
  W.los = function (ax, ay, az, bx, by, bz) {
    var dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz), n = Math.max(2, Math.ceil(L / 1.0)), ok = true, i, k;
    var cols = []; nearCols(ax, az, function (a) { cols.push(a); }); nearCols(bx, bz, function (a) { if (cols.indexOf(a) < 0) cols.push(a); });
    for (i = 1; i < n && ok; i++) { var t = i / n, x = ax + dx * t, y = ay + dy * t, z = az + dz * t;
      for (k = 0; k < cols.length && ok; k++) { var a = cols[k]; for (var j = 0; j < a.length; j++) { var o = a[j]; if (Math.abs(x - o.x) < o.hw && Math.abs(z - o.z) < o.hd && y < o.h && y >= (o.y0 || 0)) { ok = false; break; } } } }
    return ok;
  };
  W.stats = function () {
    var out = { sectors: {}, total: { verts: 0, tris: 0 } };
    for (var id in W.sectors) { var s = W.sectors[id]; if (!s.built) continue; out.sectors[id] = { verts: s.verts | 0, tris: s.tris | 0, meshes: s.g.children.length, col: s.col.length, buildMs: s.buildMs }; }
    try { out.render = { calls: rend.info.render.calls, tris: rend.info.render.triangles, geos: rend.info.memory.geometries, tex: rend.info.memory.textures }; } catch (e) { }
    out.obstB = obstB.length; return out;
  };
  W.makeSectors = function () {
    var S = KD.SECT, E = KD.START.slice(), i;
    var Rm = function (k, x, z) { var th = -k * Math.PI / 2, c = Math.round(Math.cos(th)), s = Math.round(Math.sin(th)); return [c * x + s * z, -s * x + c * z]; };
    for (i = 0; i < S.length; i++) {
      var d = S[i], n = S[i + 1], df = n ? (n.rot - d.rot + 4) % 4 : 0; d.ex = n && n.rot !== d.rot ? n.A / 2 : 0; d.tout = df === 1 ? 1 : df === 3 ? -1 : 0; if (n) n.tin = d.tout; if (i === 0) d.tin = 0;
      var r = Rm(d.rot, 0, d.L / 2); d.ox = E[0] - r[0]; d.oz = E[1] - r[1];
      var x = Rm(d.rot, 0, -d.L / 2 - d.ex); E = [d.ox + x[0], d.oz + x[1]];
      var sec = mkSector(d); sec.bb = bbox(sec); W.sectors[d.id] = sec;
      var xs = Rm(d.rot, 0, -d.L / 2); d.exit = [d.ox + xs[0], d.oz + xs[1]];
    }
    W.R = Rm;
  };
  W.builders = {};
  W.init = function () { if (W.ready) return; mats(); W.makeSectors(); W.ready = true; };
  W.reset = function () {   /* nueva partida: quita obstáculos, dinámicos y objetos vivos */
    for (var id in W.sectors) { setShown(W.sectors[id], false); }
    W.dyn.length = 0;
  };

  /* -------------------------------------------- objetos dinámicos y efectos */
  function dg(sec) {
    if (!sec.dg) { sec.dg = new TH.Group(); sec.dg.matrixAutoUpdate = false; sec.dg.matrix.copy(sec.M); sec.dg.matrixWorldNeedsUpdate = true; sec.g.add(sec.dg); }
    return sec.dg;
  }
  var DMAT = {};
  function dmat(col, glow) { var k = col + '|' + (glow ? 1 : 0); return DMAT[k] || (DMAT[k] = glow ? new TH.MeshBasicMaterial({ color: col }) : new TH.MeshLambertMaterial({ color: col, map: texStone() })); }
  /* caja dinámica (en coordenadas locales del sector) con colisión opcional */
  function dynBox(sec, lx, y, lz, w, h, d, col, o) {
    o = o || {}; var mesh = new TH.Mesh(gBoxT(), dmat(col, o.glow)); mesh.scale.set(w, h, d); mesh.position.set(lx, y, lz);
    if (o.ry) mesh.rotation.y = o.ry; dg(sec).add(mesh); var c = null;
    if (o.col !== false) { var p = new TH.Vector3(lx, 0, lz).applyMatrix4(sec.M), q = Math.round(sec.k) & 1, swap = q ? 1 : 0; if ((o.ry || 0) !== 0 && Math.abs(Math.sin(o.ry)) > 0.7) swap ^= 1;
      c = { x: p.x, z: p.z, hw: swap ? d / 2 : w / 2, hd: swap ? w / 2 : d / 2, h: y + h / 2, y0: Math.max(0, y - h / 2), kd: sec.id, dyn: 1 };
      sec.col.push(c); if (sec.shown) obstB.push(c); }
    return { mesh: mesh, col: c, sec: sec };
  }
  function dropCol(sec, c) { if (!c) return; var i = sec.col.indexOf(c); if (i >= 0) sec.col.splice(i, 1); i = obstB.indexOf(c); if (i >= 0) obstB.splice(i, 1); }
  W.dynBox = dynBox; W.dropCol = dropCol; W.dg = dg;
  W._k.dynBox = dynBox; W._k.dg = dg;

  /* luz mineral on/off por sector */
  W.light = function (on, sector) {
    var ids = sector ? [sector] : Object.keys(W.sectors);
    ids.forEach(function (id) { var s = W.sectors[id]; if (!s) return; s.lit = !!on; if (s.mat.glow) s.mat.glow.forEach(function (m) { m.color.setScalar(on ? 1 : 0.35); }); });
  };

  var FX = { snow: null, lamp: null, sky: null, state: 'under', t: 0, dust: [], shake: 0 };
  W.FX = FX;
  function ensureFX() {
    if (FX.ok) return; FX.ok = true;
    FX.lamp = new TH.PointLight(0xffc27a, 0.85, 36, 2); FX.lamp.visible = false; scene.add(FX.lamp);
    FX.hemi = new TH.HemisphereLight(0x6a86b8, 0x1c1a22, 0.62); FX.hemi.visible = false; scene.add(FX.hemi);
    /* nieve: Points alrededor de la cámara */
    var n = 700, pos = new Float32Array(n * 3), i; for (i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 60; pos[i * 3 + 1] = Math.random() * 30; pos[i * 3 + 2] = (Math.random() - 0.5) * 60; }
    var gg = new TH.BufferGeometry(); gg.setAttribute('position', new TH.BufferAttribute(pos, 3));
    FX.snow = new TH.Points(gg, new TH.PointsMaterial({ color: 0xffffff, size: 0.28, transparent: true, opacity: 0.9, depthWrite: false }));
    FX.snow.frustumCulled = false; FX.snow.visible = false; scene.add(FX.snow); FX.snowN = n;
    /* polvo en suspensión bajo tierra */
    var m = 160, p2 = new Float32Array(m * 3); for (i = 0; i < m; i++) { p2[i * 3] = (Math.random() - 0.5) * 36; p2[i * 3 + 1] = Math.random() * 12; p2[i * 3 + 2] = (Math.random() - 0.5) * 36; }
    var g2 = new TH.BufferGeometry(); g2.setAttribute('position', new TH.BufferAttribute(p2, 3));
    FX.motes = new TH.Points(g2, new TH.PointsMaterial({ color: 0x9ab8e0, size: 0.14, transparent: true, opacity: 0.6, depthWrite: false })); FX.motes.frustumCulled = false; FX.motes.visible = false; scene.add(FX.motes); FX.moteN = m;
    /* cielo: esfera con degradado y estrellas; lunas Auralis y Veyra */
    var cvs = document.createElement('canvas'); cvs.width = 512; cvs.height = 256; FX.skyCv = cvs;
    FX.skyTex = new TH.CanvasTexture(cvs);
    FX.sky = new TH.Mesh(new TH.SphereGeometry(900, 20, 10), new TH.MeshBasicMaterial({ map: FX.skyTex, side: TH.BackSide, fog: false, depthWrite: false })); FX.sky.visible = false; FX.sky.renderOrder = -10; scene.add(FX.sky);
    FX.moons = [];
    [[0xd8e4ff, 70, 0.45, 0.9], [0xffd8b0, 38, -0.6, 0.55]].forEach(function (d) {
      var mm = new TH.Mesh(new TH.SphereGeometry(d[1], 14, 10), new TH.MeshBasicMaterial({ color: d[0], fog: false })); mm.visible = false;
      mm.position.set(Math.sin(d[2] * 3) * 600, 330 + d[3] * 160, -Math.cos(d[2] * 3) * 600); scene.add(mm); FX.moons.push(mm); });
  }
  function paintSky(kind) {
    var c = FX.skyCv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256), i;
    if (kind === 'night') { g.addColorStop(0, '#02030a'); g.addColorStop(0.55, '#0a1230'); g.addColorStop(1, '#1d2a4a'); }
    else { g.addColorStop(0, '#2a3038'); g.addColorStop(0.6, '#58626e'); g.addColorStop(1, '#8a96a2'); }
    c.fillStyle = g; c.fillRect(0, 0, 512, 256);
    if (kind === 'night') for (i = 0; i < 260; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + (i % 7) * 0.1) + ')'; c.fillRect((i * 97) % 512, (i * 53) % 150, 1 + i % 2, 1 + i % 2); }
    FX.skyTex.needsUpdate = true;
  }
  /* estado visual: 'storm' (prólogo), 'surface' (A), 'under' (cavernas), 'night' (epílogo) */
  W.sky = function (state) {
    ensureFX(); FX.state = state; var sur = state === 'storm' || state === 'surface' || state === 'night';
    try {
      skyMesh.visible = false; if (typeof gr !== 'undefined') gr.visible = false; sunL.visible = false; mLight.visible = true; hemi.visible = false;
      if (!FX.engLights) { FX.engLights = []; scene.traverse(function (o) { if (o.isLight && o !== FX.lamp && o !== FX.hemi && o !== mLight) FX.engLights.push(o); }); }
      FX.engLights.forEach(function (o) { o.visible = false; });
      if (typeof LT !== 'undefined' && LT.pts) LT.pts.forEach(function (p) { p.l.visible = false; });
    } catch (e) { }
    FX.sky.visible = sur; FX.moons.forEach(function (m) { m.visible = state === 'night'; });
    FX.motes.visible = !sur; FX.lamp.visible = true; FX.hemi.visible = true;
    if (sur) paintSky(state === 'night' ? 'night' : 'storm');
    var fc = { storm: [0x7d8896, 8, 90], surface: [0x8c98a6, 20, 170], night: [0x0c1424, 30, 520], under: [0x05070c, 10, 170] }[state];
    scene.background = new TH.Color(fc[0]); scene.fog.color.setHex(fc[0]); scene.fog.near = fc[1]; scene.fog.far = fc[2];
    FX.fogBase = [fc[1], fc[2]];
    FX.hemi.intensity = state === 'night' ? 0.8 : sur ? 0.95 : 1.15; FX.hemi.color.setHex(sur ? 0xb8c4d6 : 0x8aa2cc); FX.hemi.groundColor.setHex(sur ? 0x606878 : 0x3a3c4a);
    FX.snow.visible = state === 'storm' || state === 'surface'; FX.snow.material.opacity = state === 'storm' ? 0.95 : 0.7;
    FX.stormK = state === 'storm' ? 1 : state === 'surface' ? 0.5 : 0;
  };
  /* oculta el mundo del motor (props de otros niveles) que sigue en la escena: no suma draws ni triángulos */
  W.hideEngine = function () {
    if (FX.hiddenEng) { FX.hiddenEng.forEach(function (o) { o.visible = false; }); return FX.hiddenEng.length; }
    FX.hiddenEng = [];
    scene.children.slice().forEach(function (c) {
      if (c.isLight || c.isCamera || c === P.g || c === FX.sky || c === FX.snow || c === FX.motes || (c.name && c.name.indexOf('kd_') === 0) || (typeof blob !== 'undefined' && c === blob)) return;
      if (FX.moons && FX.moons.indexOf(c) >= 0) return;
      if (c.visible && (c.isMesh || c.isGroup || c.isPoints || c.isLine || c.isSprite)) { c.visible = false; FX.hiddenEng.push(c); }
    });
    return FX.hiddenEng.length;
  };
  W.fogFor = function (id) {   /* niebla por sector bajo tierra (más densa en pasillos, más abierta en cavernas) */
    var f = { B: [12, 150], C: [20, 330], D: [10, 110], E: [18, 300], F: [12, 150], G: [25, 380], esc: [10, 100] }[id];
    if (f && FX.state === 'under') { scene.fog.near = f[0]; scene.fog.far = f[1]; }
  };
  W.weather = function (on, kind) { ensureFX(); FX.snow.visible = !!on && (kind || 'nieve') === 'nieve'; };

  W.dust = function (x, y, z, n) {
    if (z !== undefined && z <= 3 && Math.abs(y) > 20) { var sz = z; z = y; y = 1; n = Math.round(6 + sz * 4); }   /* tolera dust(x,z,tamaño) */
    try { burst(x, y, z, 0x9a9488, n || 8, 0.8, 4); } catch (e) { }
  };
  /* derrumbe: pila de escombros con colisión que bloquea (grupo propio; se limpia con W.clearRubble) */
  W.collapse = function (x, z, r, opts) {
    opts = opts || {}; r = r || 4; var grp = new TH.Group(), cols = [], n = 6 + Math.round(r * 1.4), i, hgt = opts.h || Math.min(7, 2.6 + r * 0.5);
    var sec = W.sectors[W.sector(x, z)];
    for (i = 0; i < n; i++) {
      var a = rnd() * 6.28, d = rnd() * r * 0.8, s = 1.4 + rnd() * 2.4, h = hgt * (0.45 + rnd() * 0.55) * (1 - d / (r * 1.2) * 0.4);
      var m = new TH.Mesh(gBoxT(), dmat(0x4a4844 + ((rnd() * 24) | 0) * 0x010101)); m.scale.set(s, h, s * (0.8 + rnd() * 0.5)); m.position.set(x + Math.cos(a) * d, h / 2, z + Math.sin(a) * d);
      m.rotation.set((rnd() - 0.5) * 0.3, rnd() * 3, (rnd() - 0.5) * 0.3); grp.add(m);
      var c = { x: m.position.x, z: m.position.z, hw: s * 0.62, hd: s * 0.62, h: h, y0: 0, kd: sec ? sec.id : '?', rubble: 1 }; cols.push(c); obstB.push(c);
    }
    scene.add(grp); var rb = { grp: grp, cols: cols, x: x, z: z, r: r, tag: opts.tag }; W.rubble.push(rb);
    W.dust(x, 2, z, 18); try { shake = Math.max(shake, 1.6); } catch (e) { }
    return rb;
  };
  W.clearRubble = function (tag) {
    for (var i = W.rubble.length - 1; i >= 0; i--) { var rb = W.rubble[i]; if (tag && rb.tag !== tag) continue;
      scene.remove(rb.grp); rb.cols.forEach(function (c) { var k = obstB.indexOf(c); if (k >= 0) obstB.splice(k, 1); }); W.rubble.splice(i, 1); W.dust(rb.x, 1, rb.z, 10); }
  };

  /* ------------------------------------------------ bucle del mundo (por frame) */
  W.tick = function (dt) {
    if (!W.ready || !FX.ok) return; FX.t += dt;
    var cp = cam.position, i, a, p;
    FX.lamp.position.set(cp.x, cp.y - 0.1, cp.z);
    var ex = FX.state === 'under' || FX.state === 'night';
    FX.lamp.intensity = (FX.state === 'storm' || FX.state === 'surface') ? 0.35 : 0.62 + Math.sin(FX.t * 9) * 0.03 + Math.sin(FX.t * 3.1) * 0.03;
    if (FX.sky.visible) { FX.sky.position.copy(cp); FX.moons.forEach(function (m) { m.position.x += 0; }); }
    if (FX.snow.visible) {
      a = FX.snow.geometry.attributes.position; var wind = 6 + 5 * (FX.stormK || 0.4), wob = Math.sin(FX.t * 0.7);
      for (i = 0; i < FX.snowN; i++) {
        var x = a.getX(i) + (wind + Math.sin(FX.t + i) * 1.5) * dt, y = a.getY(i) - (4 + (i % 5)) * dt, z = a.getZ(i) + wob * 1.2 * dt;
        if (y < -2) y = 28; if (x > 30) x -= 60; if (z > 30) z -= 60; if (z < -30) z += 60; a.setXYZ(i, x, y, z);
      }
      a.needsUpdate = true; FX.snow.position.set(cp.x, cp.y - 2, cp.z);
    }
    if (FX.motes.visible) { a = FX.motes.geometry.attributes.position; for (i = 0; i < FX.moteN; i++) { var yy = a.getY(i) + (0.2 + (i % 4) * 0.1) * dt; if (yy > 12) yy = 0; a.setY(i, yy); } a.needsUpdate = true; FX.motes.position.set(cp.x, cp.y - 3, cp.z); }
    var id, s; for (id in W.sectors) { s = W.sectors[id]; if (s.shown && s.anim.length) for (i = 0; i < s.anim.length; i++) { try { s.anim[i](dt, FX.t); } catch (e) { s.anim.splice(i, 1); i--; } } }
    for (i = 0; i < W.anim.length; i++) { try { W.anim[i](dt, FX.t); } catch (e) { W.anim.splice(i, 1); i--; } }
  };

  /* ================================================================ SECTORES */
  var A_ANI = OA ? OA.glifos.anillos : 0;
  var K = W._k, ROCA = 0x45454a, PIE = 0x6c6a66, OSC = 0x3a3a3e, NEG = 0x1c1c22, LONA = 0x6a6a52;
  function Tent(x, z, w, d, rot, col) {
    col = col || LONA;
    xf(x, z, rot || 0, function () {
      B(0, 0.7, 0, w, 1.4, d, col, { c: 0, m: 'st', tile: 2 });
      B(-w / 4 - 0.05, 2.0, 0, w / 2 + 0.5, 0.12, d + 0.5, shade(col, 1.1), { rz: 0.72, c: 0, tile: 2 });
      B(w / 4 + 0.05, 2.0, 0, w / 2 + 0.5, 0.12, d + 0.5, shade(col, 1.1), { rz: -0.72, c: 0, tile: 2 });
      B(0, 0.95, d / 2 + 0.02, 0.9, 1.7, 0.05, 0x1a1810, { c: 0 });
      colRect(0, 0, w / 2, d / 2, 2.4, 0);
      Cy(-w / 2, 1.2, d / 2, 0.05, 2.4, 0x3a2a1a, { c: 0 }); Bg(-w / 2, 2.3, d / 2, 0.22, 0.28, 0.22, 0xffa84a);
    });
  }
  /* la pendiente de A: altura de la rampa en z local */
  var A_Z0 = 95, A_Z1 = -55, A_H = 6;
  function aY(z) { return Math.max(0, Math.min(A_H, A_H * (A_Z0 - z) / (A_Z0 - A_Z1))); }

  W.builders.pro = function (sec) {
    var dm = DM();
    Floor(-45, -40, 45, 40, 0xb4bcc8, 'sn', { tile: 7 });
    B(-52, 15, 0, 14, 30, 90, ROCA, { wall: 1, tile: 9 }); B(52, 15, 0, 14, 30, 90, ROCA, { wall: 1, tile: 9 }); B(0, 15, 46, 118, 30, 12, ROCA, { wall: 1, tile: 9 });
    for (var i = 0; i < 14; i++) { var sx = rnd() < 0.5 ? -1 : 1; B(sx * (46 + rnd() * 4), 31 + rnd() * 10, -40 + rnd() * 80, 10 + rnd() * 6, 8 + rnd() * 10, 10 + rnd() * 6, 0xe4e8ee, { c: 0, m: 'sn', tile: 8 }); }
    /* montañas lejanas (siluetas sin colisión: fuera de límites) */
    for (i = 0; i < 12 * dm; i++) { var a = i / (12 * dm) * 6.28, r = 190 + rnd() * 90; B(Math.cos(a) * r, 40 + rnd() * 40, Math.sin(a) * r, 70 + rnd() * 50, 90 + rnd() * 70, 60 + rnd() * 50, 0x5a606a, { c: 0, ry: rnd() * 3, tile: 14 }); }
    /* campamento */
    Tent(-20, 18, 8, 6, 0.1, LONA); Tent(20, 16, 8, 6, -0.12, 0x5e6048); Tent(-24, -6, 7, 5, Math.PI / 2, LONA); Tent(24, -10, 9, 6, 0.3, 0x58584a);
    /* tienda del mando con radio */
    B(0, 0.5, -16, 5, 1.0, 2.2, 0x4a3420, { tile: 2 });                                 /* mesa */
    B(-1, 1.3, -16, 1.6, 0.6, 0.9, 0x34402e, { c: 0 }); Bg(-1.5, 1.45, -15.5, 0.12, 0.12, 0.05, 0xffa84a); Bg(-0.7, 1.45, -15.5, 0.12, 0.12, 0.05, 0xff5a3a);
    Cy(2.5, 5, -16.6, 0.08, 10, 0x2a2a2c, { c: 0 }); Bg(2.5, 10.2, -16.6, 0.3, 0.3, 0.3, 0xff4a2a);
    B(-5, 0.8, -9, 0.35, 1.6, 0.35, 0x2a2a2c, { c: 0 });
    for (i = 0; i < 8; i++) Crate(-34 + (i % 4) * 1.4, 28 + Math.floor(i / 4) * 1.4, 1.2);
    Barrel(8, 6, 0x4a4a4e); Barrel(9, 6.8, 0x4a3a22); Cy(-8, 0.5, 4, 0.5, 1.0, 0x3a3a3e, { seg: 8 }); Bg(-8, 1.05, 4, 0.7, 0.1, 0.7, 0xff8a2a);
    for (i = 0; i < 5; i++) { B(-14 + i * 1.5, 0.35, -26, 1.1, 0.7, 0.8, 0x4a4030, { c: 0 }); }
    /* mástil de bandera de Praga (verde pizarra y amarillo corona; nunca granate) */
    Cy(0, 4, -26, 0.08, 8, 0x3a2616, { c: 0 }); B(1.3, 7, -26, 2.4, 1.4, 0.06, 0x3e4a48, { c: 0 }); B(1.3, 7, -25.96, 0.7, 0.5, 0.02, 0xc8a030, { c: 0, jit: 0 });
    /* trineo y estacas */
    B(14, 0.3, 30, 4, 0.2, 1.4, 0x3a2616, { tile: 2 }); B(14, 0.8, 30, 3.4, 0.8, 1.2, 0x5a4a30, { c: 0 });
    for (i = 0; i < 6; i++) { B(-38 + i * 3, 0.9, -34, 0.12, 1.8, 0.12, 0x2a2a2c, { c: 0 }); }
    K.pt('start', 0, 32); K.pt('slando', 0, -10); K.pt('radio', -1, -15); K.pt('sq1', 4, 30); K.pt('sq2', -4, 30); K.pt('sq3', 0, 35); K.pt('exit', 0, -38);
    K.pt('stay', 0, -6);
    /* mojones de Orun hundidos en la nieve, con glifos de ondas (escarcha); sin tapar el paso */
    if (OA) { [[-40, -14, 0.3], [40, -8, -0.4], [-41, 24, 0.2], [39, 28, -0.2]].forEach(function (q) { OA.estela(KS, { x: q[0], z: q[1], ry: q[2], h: 3.4 + Math.abs(q[2]) * 3, tile: q[2] > 0 ? 'ondas' : 'anillos' }); }); OA.brasero(KS, { x: -14, z: -9, tipo: 'tripode', color: 'calido', c: 0 }); }
  };

  W.builders.A = function (sec) {
    var dm = DM(), i, len = A_Z0 - A_Z1, ang = Math.atan2(A_H, len);
    Floor(-40, 95, 40, 100, 0xdfe6ee, 'sn');
    put('sn', gBoxT(), 0, A_H / 2 - 0.5 * Math.cos(ang), (A_Z0 + A_Z1) / 2, 78, 1.0, len / Math.cos(ang), ang, 0, 0, 0xe0e6ee, 8, 0.05);
    var nseg = 38, dz = len / nseg;
    for (i = 0; i < nseg; i++) { var Fm = aY(A_Z0 - (i + 0.5) * dz), c = colRect(0, A_Z0 - (i + 0.5) * dz, 39, dz / 2 + 0.05, Fm - 0.45, 0, true); }
    Slab(-40, -80, 40, A_Z1, A_H, 6, 0xdde4ec, { m: 'sn', tile: 7 });
    /* laderas */
    for (i = 0; i < 9; i++) { var z0 = 100 - i * 25; B(-47, 20 + (i % 3) * 5, z0 - 12, 14, 40 + (i % 3) * 10, 26, ROCA, { wall: 1, tile: 9 }); B(47, 20 + ((i + 1) % 3) * 5, z0 - 12, 14, 40 + ((i + 1) % 3) * 10, 26, ROCA, { wall: 1, tile: 9 }); }
    B(-34, 8 + A_H, -20, 8, 10, 40, 0xe4e8ee, { c: 0, m: 'sn', tile: 8 });
    /* montaña con el arco */
    Wall(-50, -80, 50, -80, 0, 90, 6, ROCA, [[-6, 6, A_H, A_H + 10]], { tile: 10 });
    B(0, 95, -82, 110, 10, 12, 0xe4e8ee, { c: 0, m: 'sn', tile: 8 });
    var colA = 0x8a8884;
    if (OA) {   /* los colisionadores originales se conservan; la puerta monumental del kit pone la forma visible */
      K.B(-17.5, 20, -73, 7, 40, 7, 0x6c6a66, { wall: 1, v: 0 }); K.B(17.5, 20, -73, 7, 40, 7, 0x6c6a66, { wall: 1, v: 0 }); B(0, 38, -73, 42, 6, 7, 0x73716c, { wall: 1, v: 0 });
      OA.puerta(KS, { x: 0, z: -73, w: 28, h: 25, pw: 7, ph: 40, depth: 7, c: 0, glifos: false, braseros: false, col: 0x8a8884 });
      OA.cornisa(KS, { x0: -21, z0: -69.4, x1: 21, z1: -69.4, y: 41.2, th: 1.5, col: 0x8a8884 });
    } else {
    K.B(-17.5, 20, -73, 7, 40, 7, 0x6c6a66, { wall: 1 }); K.B(17.5, 20, -73, 7, 40, 7, 0x6c6a66, { wall: 1 });
    B(0, 38, -73, 42, 6, 7, 0x73716c, { wall: 1 }); B(0, 42.5, -73, 36, 3, 6, 0x66645f, { c: 0 }); }
    /* cuatro figuras talladas: rey coronado, martillo, mujer con recipiente, criatura de rostro humano */
    function fig(x, y, kind) {
      B(x, y, -69.2, 2.6, 6, 0.8, colA, { c: 0 }); B(x, y + 3.7, -69.2, 1.5, 1.6, 0.8, 0xa09c94, { c: 0 });
      if (kind === 0) { B(x - 0.7, y + 5, -69.2, 0.3, 0.9, 0.8, 0xb89a58, { c: 0, jit: 0 }); B(x, y + 5.1, -69.2, 0.3, 1.1, 0.8, 0xb89a58, { c: 0, jit: 0 }); B(x + 0.7, y + 5, -69.2, 0.3, 0.9, 0.8, 0xb89a58, { c: 0, jit: 0 }); }
      if (kind === 1) { B(x + 1.9, y + 1.8, -69.2, 0.3, 4, 0.8, 0x5a4a32, { c: 0 }); B(x + 1.9, y + 4.0, -69.2, 2.2, 1.1, 0.8, 0x8a8a8c, { c: 0 }); }
      if (kind === 2) { B(x - 1.6, y + 0.4, -69.2, 1.6, 1.8, 0.8, 0x8a6a4a, { c: 0 }); Bg(x - 1.6, y + 1.5, -68.8, 0.9, 0.2, 0.1, 0x5a8ad0); }
      if (kind === 3) { B(x, y - 3.6, -69.2, 3.6, 1.4, 0.8, colA, { c: 0 }); B(x + 0.4, y + 3.7, -68.7, 0.5, 0.5, 0.3, 0xc8c0b0, { c: 0 }); B(x - 1.7, y, -69.2, 0.6, 4, 0.8, colA, { c: 0, rz: 0.3 }); }
    }
    fig(-17.5, 14, 0); fig(-17.5, 28, 1); fig(17.5, 14, 2); fig(17.5, 28, 3);
    for (i = 0; i < 6; i++) { Bg(-17.5 + (i % 2) * 35, 6 + i * 6, -69.6, 0.2, 1.2, 0.1, 0x4a78c0); }
    /* túnel de bajada y enlace */
    Tunnel(-100, -80, 12, 16, 0x4a4a4e, 0); Stairs(0, -91, 12, 20, A_H, 0, 'z', -1, 0x77746e, 0);
    if (OA) {   /* balaustrada de la bajada, estelas con glifos y lámparas de aetherita a los lados del camino (todo fuera de la ruta central) */
      OA.escalinata(KS, { x: 0, z: -91, w: 12, len: 20, F0: A_H, F1: 0, axis: 'z', dir: -1, deco: true });
      [[-24, 70], [24, 50], [-26, 22], [26, -4], [-24, -34], [24, -48]].forEach(function (q, k) { OA.estela(KS, { x: q[0], z: q[1], y: aY(q[1]), ry: q[0] > 0 ? 0.25 : -0.25, h: 4.4, tile: ['ondas', 'anillos', 'coronas'][k % 3] }); });
      [[-9, -60], [9, -60], [-11, -8], [11, 30]].forEach(function (q) { OA.brasero(KS, { x: q[0], z: q[1], y: aY(q[1]), tipo: 'tripode', color: 'azul', c: 0, r: 2.2 }); });
    }
    K.exitTun(sec, 16, 0x4a4a4e);
    /* estacas de escalada con cuerda */
    for (i = 0; i < 9; i++) { var z = 80 - i * 16, yy = aY(z), sx = (i % 2 ? 1 : -1) * 10; B(sx, yy + 0.7, z, 0.1, 1.4, 0.1, 0x6a5a40, { tile: 2 }); B(sx, yy + 1.3, z, 0.3, 0.06, 0.3, 0x2a2a2c, { c: 0 }); }
    /* cajas abandonadas */
    var cr = [[-12, 62], [-10.6, 62.4], [-11.4, 62.2, 1.0], [14, 20], [15.4, 20.8], [-14, -12]]; cr.forEach(function (q) { var s = q[2] ? 0.9 : 1.3; B(q[0], aY(q[1]) + s / 2, q[1], s, s, s, 0x6a4a2a, { tile: 2, ry: q[0] * 0.3 }); });
    /* altar de piedra */
    var az = -20, ay = aY(az); B(18, ay + 0.4, az, 5, 0.8, 4, 0x77746e, { tile: 3 }); B(18, ay + 1.4, az, 3, 1.2, 2, 0x6c6a66, { tile: 3 }); Bg(18, ay + 2.15, az, 0.5, 0.3, 0.5, 0x5a8ad0);
    /* huellas que se pierden */
    for (i = 0; i < 26; i++) { var fz = 90 - i * 2.6, fx = Math.sin(i * 0.35) * 2 + (i > 16 ? (i - 16) * 0.9 : 0) + (i % 2 ? 0.4 : -0.4); if (i > 22) break; Quad(fx, aY(fz) + 0.07, fz, 0.3, 0.55, 0x8e96a4, { m: 'sn', rx: -Math.PI / 2 + ang, jit: 0 }); }
    /* cadáver del explorador de Eisenmark: gris lucio con detalles granate, corte en la espalda, fusil Ew-R9 intacto */
    var ez = -38, ey = aY(ez);
    B(-9, ey + 0.2, ez, 0.7, 0.35, 1.9, 0x4f6272, { c: 0, ry: 0.4 }); B(-9.05, ey + 0.38, ez - 0.2, 0.5, 0.05, 1.0, 0x7a1a24, { c: 0, ry: 0.4 }); B(-8.7, ey + 0.28, ez + 1.2, 0.3, 0.3, 0.3, 0xc8a98a, { c: 0 });
    B(-8.0, ey + 0.1, ez + 0.2, 0.12, 0.12, 1.5, 0x2a2a2c, { c: 0, ry: 0.1 }); B(-8.0, ey + 0.1, ez - 0.6, 0.14, 0.14, 0.6, 0x5a3a22, { c: 0, ry: 0.1 });
    B(-8.8, ey + 0.03, ez, 1.4, 0.02, 2.6, 0x7a1a24, { c: 0, m: 'sn', jit: 0 });   /* mancha */
    K.pt('start', 0, 96, 0); K.pt('arco', 0, -62, A_H); K.pt('explorador', -9, ez, ey); K.pt('altar', 18, az, ay); K.pt('mouth', 0, -76, A_H); K.pt('exit', 0, -130);
    K.pt('sq1', 4, 94); K.pt('sq2', -4, 94); K.pt('sq3', 0, 98);
    /* ventanas de la montaña (se encienden en el epílogo) */
    sec.win = []; var wd = dg(sec);
    for (i = 0; i < 22; i++) { var wm = new TH.Mesh(gBoxT(), new TH.MeshBasicMaterial({ color: 0xffc070, fog: false })); wm.scale.set(2.2, 3.4, 0.4); wm.position.set((i % 4 - 1.5) * 15, 22 + Math.floor(i / 4) * 11, -76.2); wm.visible = false; wd.add(wm); sec.win.push(wm); }
  };

  /* ---------------------------------------------------------------- B */
  W.builders.B = function (sec) {
    var dm = DM(), i, j, HH = 34;
    Floor(-35, -55, 35, 55, 0x5a5650, 'st', { tile: 5 });
    K.entryTun(sec, 16, 0x4a4a4e); K.exitTun(sec, 16, 0x4a4a4e);
    Wall(-35, -40, -35, 40, 0, HH, 2, PIE, null, { tile: 7 }); Wall(35, -40, 35, 40, 0, HH, 2, PIE, null, { tile: 7 });
    Wall(-35, 40, 35, 40, 0, HH, 2, PIE, [[-6, 6, 0, 16]], { tile: 7 }); Wall(-35, -40, 35, -40, 0, HH, 2, PIE, [[-9, 9, 0, 17]], { tile: 7 });
    B(0, HH + 1, 0, 74, 2, 84, 0x24242a, { wall: 1, c: 0 });
    sec.colsW = []; for (j = -28; j <= 28; j += 14) for (i = -1; i <= 1; i += 2) { if (i === -1 && j === 0) continue; sec.colsW.push({ x: toW(i * 15, j)[0], z: toW(i * 15, j)[1] }); Column(i * 15, j, 2.1, 32, NEG + 0x080808, { bands: 3 }); }
    for (j = -28; j <= 28; j += 14) { B(-15, 33, j, 30, 1.4, 1.2, 0x2a2a30, { c: 0 }); B(15, 33, j, 30, 1.4, 1.2, 0x2a2a30, { c: 0 }); }
    /* nichos con luz mineral en los muros */
    for (j = -30; j <= 30; j += 12) for (i = 0; i < 3; i++) { Bg(-33.9, 6 + i * 9, j, 0.2, 5, 2.0, 0x335a96); Bg(33.9, 6 + i * 9, j, 0.2, 5, 2.0, 0x335a96); }
    /* relieve de la ciudad en el piso (decoración baja, sin colisión: < 0,3 m) */
    for (i = 0; i < 16; i++) for (j = 0; j < 10; j++) { var h = 0.05 + rnd() * 0.22; if (rnd() < 0.25) continue; B(-9 + i * 1.1, h / 2, -32 + j * 1.9, 0.8, h, 1.3, 0x7a7870, { c: 0, tile: 1, jit: 0.2 }); }
    B(-1, 0.04, -23, 0.6, 0.08, 19, 0x24405a, { c: 0, jit: 0 }); B(0, 0.04, -41 + 18, 19, 0.06, 0.8, 0x3a3a42, { c: 0 });
    /* rey en su trono (monumental, contra el muro oeste) */
    xf(-27, -4, 1, function () {   /* mira al este (+x del sector) */
      B(0, 3, 0, 9, 6, 11, 0x5a5852, { wall: 1 }); B(-0.5, 11, -4.2, 7, 12, 1.4, 0x5a5852, { wall: 1 }); B(-0.5, 11, 4.2, 7, 12, 1.4, 0x5a5852, { wall: 1 });
      B(1.5, 9, 0, 3.6, 3, 4.4, 0x727068, { c: 0 }); B(1.5, 13.4, 0, 4, 6, 5.4, 0x77746e, { c: 0 }); B(1.5, 17.8, 0, 3.2, 3.2, 3.0, 0x8a867e, { c: 0 });
      for (var q = -1; q <= 1; q++) B(1.5, 20.2, q * 1.0, 0.6, 1.6 + (q === 0 ? 0.6 : 0), 0.6, 0xb89a58, { c: 0, jit: 0 });
      B(3.8, 9.5, -2.8, 2.6, 1.3, 1.5, 0x727068, { c: 0 }); B(3.8, 9.5, 2.8, 2.6, 1.3, 1.5, 0x727068, { c: 0 }); B(4.4, 6.6, -2.8, 1.5, 6, 1.5, 0x727068, { c: 0 }); B(4.4, 6.6, 2.8, 1.5, 6, 1.5, 0x727068, { c: 0 });
      Bg(2.5, 17.9, -0.7, 0.2, 0.4, 0.5, 0x5a8ad0); Bg(2.5, 17.9, 0.7, 0.2, 0.4, 0.5, 0x5a8ad0);
    });
    Stairs(-19.5, 6, 11, 4.5, 0, 1.6, 'x', 1, 0x6a6862, 0); K.pt('trono', -20, -4);
    /* escombros y detalles: casquillos, marcas */
    for (i = 0; i < 6; i++) B(20 + rnd() * 6, 0.03, 30 + rnd() * 5, 0.12, 0.06, 0.04, 0xb89a40, { c: 0, jit: 0 });
    /* mecanismo de la puerta (consola con palanca) */
    B(18, 0.9, -34.5, 3.4, 1.8, 1.4, 0x3a3a40, { tile: 2 }); Bg(18, 2.0, -34.5, 0.3, 0.3, 0.3, 0xffa84a); B(19, 2.4, -34.5, 0.18, 1.2, 0.18, 0x8a8a8c, { c: 0, rz: -0.5 });
    K.pt('mecanismo', 18, -32);
    /* puerta: hojas dinámicas (entreabierta) */
    sec.door = { open: 2, closing: false, t: 0 };
    sec.door.L = dynBox(sec, -6.5, 7.5, -39.0, 9, 15, 1.2, 0x2f2f34); sec.door.R = dynBox(sec, 6.5, 7.5, -39.0, 9, 15, 1.2, 0x2f2f34);
    [sec.door.L, sec.door.R].forEach(function (d, k) { for (var q = 0; q < 5; q++) { var m = new TH.Mesh(gBoxT(), dmat(0x1a1a1e)); m.scale.set(0.07, 2.2, 0.1); m.position.set((q - 2) * 0.6 + (k ? 1 : -1) * 0.3, -2, 0.65); m.rotation.z = (q - 2) * 0.05; d.mesh.add(m); } });   /* arañazos del lado de adentro (z>0 = interior del hall) */
    var rune = new TH.Mesh(gBoxT(), new TH.MeshBasicMaterial({ color: 0x5a8ad0 })); rune.scale.set(0.2, 6, 0.1); rune.position.set(0, 3, 0.62); sec.door.L.mesh.add(rune);
    sec.anim.push(function (dt) {
      var d = sec.door; if (!d.closing || d.open <= 0) return; d.open = Math.max(0, d.open - dt * 2 / 18);
      d.L.mesh.position.x = -(4.5 + d.open); d.R.mesh.position.x = 4.5 + d.open;
      var p = new TH.Vector3(d.L.mesh.position.x, 0, -39).applyMatrix4(sec.M), q = new TH.Vector3(d.R.mesh.position.x, 0, -39).applyMatrix4(sec.M); d.L.col.x = p.x; d.L.col.z = p.z; d.R.col.x = q.x; d.R.col.z = q.z;
      if (d.open <= 0 && !d.shut) { d.shut = true; KD.emit('door:shut', {}); }
    });
    /* columna menor que cae durante la pelea */
    sec.minor = new TH.Group(); sec.minor.position.set(-15, 0, 0); dg(sec).add(sec.minor); var mc = new TH.Mesh(gCylT(8, 1), dmat(0x24242c)); mc.scale.set(4.2, 32, 4.2); mc.position.y = 16; sec.minor.add(mc);
    var mb = new TH.Mesh(gCylT(8, 1), dmat(0x2c2c34)); mb.scale.set(5.6, 1.2, 5.6); mb.position.y = 0.6; sec.minor.add(mb);
    sec.minorCol = colRect(-15, 0, 2.7, 2.7, 32, 0);
    /* vigías: puntos */
    /* pedestales de los tres guardianes: zócalo con moldura, inscripción de Orun y la espada de piedra clavada delante */
    [[-26, 22], [26, 18], [0, 4]].forEach(function (v) { var x = v[0], z = v[1];
      if (OA) OA.pedestal(KS, { x: x, z: z, w: 2.4, h: 0.82, col: 0x5c5a54, c: 0, tile: A_ANI }); else { B(x, 0.35, z, 2.1, 0.7, 2.1, 0x55524c, { c: 0, tile: 2 }); B(x, 0.74, z, 2.3, 0.1, 2.3, 0x6a675f, { c: 0 }); B(x, 0.05, z, 2.5, 0.1, 2.5, 0x45433e, { c: 0 }); }
      Bg(x, 0.38, z + 1.06, 1.3, 0.08, 0.04, 0x4a78c0);
      B(x, 1.35, z + 0.62, 0.13, 1.3, 0.05, 0x6e6b64, { c: 0, jit: 0 }); B(x, 2.04, z + 0.62, 0.62, 0.09, 0.12, 0x5e5b55, { c: 0, jit: 0 }); B(x, 2.24, z + 0.62, 0.08, 0.34, 0.08, 0x4e4b46, { c: 0, jit: 0 }); B(x, 2.44, z + 0.62, 0.15, 0.12, 0.15, 0x6e6b64, { c: 0, jit: 0 }); });
    if (OA) {
      /* puerta de los Reyes: pilonos con anillos concéntricos y las cuatro coronas alrededor del hueco (el hueco y las hojas no cambian) */
      OA.puerta(KS, { x: 0, z: -40, w: 18, h: 17, pw: 3.2, depth: 2.7, arco: false, ph: 27, c: 0, estandartes: true });
      Mouth(39, -1, 12, 16, 2);
      /* vetas de aetherita en el techo y estandartes de Orun en las columnas */
      for (i = 0; i < (det() > 0 ? 22 : 8); i++) OA.veta(KS, { x: -30 + (i % 6) * 12, z: -34 + Math.floor(i / 6) * 22, y: HH - 0.05, rx: Math.PI / 2, w: 11, h: 11, color: i % 3 ? 0x46b4d2 : 0x6ad0c0 });
      for (j = -28; j <= 28; j += 14) { Banner(-12.4, 20, j, 2.4, 8, Math.PI / 2); Banner(12.4, 20, j, 2.4, 8, -Math.PI / 2); }
      /* muros: zócalo, cornisa escalonada y friso de glifos hacia el interior */
      OA.muro(KS, { x0: -35, z0: -40, x1: -35, z1: 40, y: 0, h: HH, th: 2, deco: true, face: '+x', c: 0 }); OA.muro(KS, { x0: 35, z0: -40, x1: 35, z1: 40, y: 0, h: HH, th: 2, deco: true, face: '-x', c: 0 });
      OA.muro(KS, { x0: -35, z0: 40, x1: 35, z1: 40, y: 0, h: HH, th: 2, deco: true, face: '-z', ops: [[-6, 6, 0, 16]], c: 0 });
      OA.brasero(KS, { x: -17, z: 4, tipo: 'tripode', color: 'mixto', c: 0, r: 3 }); OA.brasero(KS, { x: -17, z: -12, tipo: 'tripode', color: 'mixto', c: 0, r: 3 });
    }
    K.pt('vig1', -26, 22); K.pt('vig2', 26, 18); K.pt('vig3', 0, 4); K.pt('door', 0, -36); K.pt('beyond', 0, -50); K.pt('relieve', 0, -23); K.pt('start', 0, 50); K.pt('exit', 0, -52);
    K.pt('sq1', 3, 46); K.pt('sq2', -3, 46); K.pt('sq3', 0, 50);
    sec.anim.push(function (dt) { var m = sec.minorFall; if (!m) return; m.t += dt; var k = Math.min(1, m.t / 1.4); sec.minor.rotation.set(0, 0, 0); sec.minor.rotation.z = -k * k * 1.45;
      if (k >= 1 && !m.done) { m.done = true; if (sec.minorCol) { var c = sec.minorCol; c.h = 3.2; c.hw = 15; c.hd = 2.4; c.x = c.x + 12.0 * Math.cos(-sec.k * Math.PI / 2); c.z = c.z - 12.0 * Math.sin(-sec.k * Math.PI / 2); }
        W.collapse(sec.def.ox - 3, sec.def.oz, 3, { tag: 'B' }); } });
  };
  W.doorClose = function () { var s = W.sectors.B; if (s && s.door) s.door.closing = true; };
  W.doorOpenNow = function () { var s = W.sectors.B; if (s && s.door) { s.door.closing = false; s.door.open = 2; s.door.shut = false; s.door.L.mesh.position.x = -6.5; s.door.R.mesh.position.x = 6.5; } };
  W.dropColumn = function () { var s = W.sectors.B; if (s) { s.minorFall = { t: 0 }; W.dust(-15 + s.def.ox, 4, s.def.oz, 14); } };

  /* ---------------------------------------------------------------- C */
  function Facade(x, z, w, d, h, face, col, o) {   /* edificio macizo con ventanas luminosas y balcones; face: 0=+z,1=+x,2=-z,3=-x */
    o = o || {}; col = col || PIE; var dm = DM();
    xf(x, z, 0, function () {
      B(0, h / 2, 0, w, h, d, col, { wall: 1, tile: 6 });
      B(0, h + 0.5, 0, w + 1, 1, d + 1, shade(col, 0.8), { c: 0 });
      if (OA) {   /* fachadas del kit: una hacia la avenida y, con detalle medio/alto, la del lado opuesto; cornisa corrida en las demás */
        var kA = face === 1 ? 3 : 1, side = function (k) { xf(0, 0, k, function () { OA.fachada(KS, { x: 0, z: 0, w: d, d: w, h: h, col: col, banner: k === kA && o.banner, seed: Math.round(x * 3 + z) }); }); };
        side(kA); if (det() > 1) side(kA === 1 ? 3 : 1);
        OA.cornisa(KS, { x0: -w / 2 - 0.4, z0: d / 2 + 0.3, x1: w / 2 + 0.4, z1: d / 2 + 0.3, y: h + 1.0, th: 1.2, col: col }); OA.cornisa(KS, { x0: -w / 2 - 0.4, z0: -d / 2 - 0.3, x1: w / 2 + 0.4, z1: -d / 2 - 0.3, y: h + 1.0, th: 1.2, col: col });
      }
      xf(0, 0, face, function () {
        var rows = Math.floor(h / 5), cols = Math.max(1, Math.floor(w / 5)), r, c;
        if (!OA) for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
          var wx = -w / 2 + (c + 0.5) * w / cols; if (rnd() < 0.2 * (2 - dm)) continue;
          Bg(wx, 3 + r * 5, d / 2 + 0.06, 1.3, 2.0, 0.1, rnd() < 0.55 ? 0xffa84a : 0x3f6ab0, { jit: 0.25 });
          B(wx, 3 + r * 5 + 1.25, d / 2 + 0.12, 1.9, 0.25, 0.3, shade(col, 1.2), { c: 0 });
        }
        if (o.balc !== false) for (r = 1; r < Math.min(rows, 4); r += 2) { Slab(-w / 2 + 1, d / 2, w / 2 - 1, d / 2 + 2.0, r * 5 + 0.6, 0.4, shade(col, 0.9)); Wall(-w / 2 + 1, d / 2 + 2.0, w / 2 - 1, d / 2 + 2.0, r * 5 + 0.6, r * 5 + 1.6, 0.15, 0x3a3a3e, null, { c: 0 }); }
        if (o.banner && !OA) Banner(w * 0.3, 7, d / 2 + 0.2, 2.2, 5, 0);
      });
    });
  }
  function Dome4(x, z, w, h, col) {
    if (OA) {
      B(x, h / 2, z, w, h, w, col, { wall: 1, tile: 5 });
      OA.cupula(KS, { x: x, z: z, y: h, r: w * 0.4, h: 0, tambor: 3, cuerpo: false, col: shade(col, 1.05) });
      xf(x, z, 0, function () { var ks = x < 0 ? [3, 0, 1, 2] : [1, 0, 3, 2]; for (var q = 0; q < (det() === 2 ? 3 : 1); q++) xf(0, 0, ks[q], function () { OA.fachada(KS, { x: 0, z: 0, w: w, d: w, h: h, col: col, remate: false, piso: 4.5, sep: 4.5, seed: Math.round(x + z * 5 + q) }); }); });
      return;
    }
    B(x, h / 2, z, w, h, w, col, { wall: 1, tile: 5 }); Cy(x, h + 1.5, z, w * 0.36, 3, shade(col, 0.9), { seg: 12, c: 0 }); Dome(x, h + 3, z, w * 0.4, w * 0.3, 0x5a5a60, { tile: 5 });
    Bg(x, h + 3.1, z, w * 0.82, 0.25, w * 0.82, 0x5a8ad0); Cy(x, h + 3 + w * 0.3 + 1, z, 0.2, 2, 0xb89a58, { c: 0 });
    for (var i = 0; i < 4; i++) { var a = i * 1.5708; Bg(x + Math.cos(a) * (w / 2 + 0.06), h * 0.5, z + Math.sin(a) * (w / 2 + 0.06), a % 3.14 < 0.1 ? 0.1 : 2, 3, a % 3.14 < 0.1 ? 2 : 0.1, 0xffa84a); }
  }
  function Stall(x, z, rot) {
    xf(x, z, rot, function () { B(0, 0.55, 0, 3, 1.1, 1.2, 0x4a3420, { tile: 2 }); B(0, 2.8, 0.2, 3.4, 0.12, 2.2, 0x8a5240, { rx: 0.35, c: 0, jit: 0.15 }); Cy(-1.5, 1.4, -0.5, 0.06, 2.8, 0x3a2a1a, { c: 0 }); Cy(1.5, 1.4, -0.5, 0.06, 2.8, 0x3a2a1a, { c: 0 });
      for (var i = 0; i < 4; i++) Cy(-1.0 + i * 0.7, 1.25, 0, 0.22, 0.34, i % 2 ? 0x8a5a44 : 0x6a4a3a, { c: 0, seg: 6 }); });
  }
  function Cart(x, z, ry) {   /* carro volcado */
    xf(x, z, 0, function () { B(0, 0.7, 0, 3.2, 1.4, 1.8, 0x4a3420, { ry: ry, rz: 0.5, tile: 2 }); Cy(1.6, 0.9, 1.1, 0.7, 0.18, 0x2a2018, { rx: Math.PI / 2, ry: ry, c: 0, seg: 10 }); Cy(-1.2, 1.7, -1.0, 0.7, 0.18, 0x2a2018, { rx: Math.PI / 2, c: 0, seg: 10 }); });
  }
  function ArchBridge(x0, z0, x1, z1, F, w) {   /* puente de piedra con arco: eje x o z */
    var ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = ax ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
    if (ax) { var xm = (x0 + x1) / 2; Slab(Math.min(x0, x1), z0 - w / 2, Math.max(x0, x1), z0 + w / 2, F, 1.2, 0x74726c); Wall(Math.min(x0, x1), z0 - w / 2, Math.max(x0, x1), z0 - w / 2, F, F + 1.2, 0.5, 0x6a6862); Wall(Math.min(x0, x1), z0 + w / 2, Math.max(x0, x1), z0 + w / 2, F, F + 1.2, 0.5, 0x6a6862); }
    else { Slab(x0 - w / 2, Math.min(z0, z1), x0 + w / 2, Math.max(z0, z1), F, 1.2, 0x74726c); Wall(x0 - w / 2, Math.min(z0, z1), x0 - w / 2, Math.max(z0, z1), F, F + 1.2, 0.5, 0x6a6862); Wall(x0 + w / 2, Math.min(z0, z1), x0 + w / 2, Math.max(z0, z1), F, F + 1.2, 0.5, 0x6a6862); }
  }
  /* viaducto de arcos (decorado sin acceso; pilas con colisión) a lo largo de z en x, entre z0 y z1, tablero a y */
  function Viaduct(x, z0, z1, y, n) {
    if (OA) { OA.viaducto(KS, { x0: x, z0: z0, x1: x, z1: z1, deck: y + 1.1, n: n, w: 8, pier: 3.0, cp: 1.84, cph: y - 2, col: 0x6e6c68 }); return; }
    var span = (z1 - z0) / n, i, k;
    B(x, y, (z0 + z1) / 2, 8, 2.2, z1 - z0, 0x6a6862, { c: 0 }); B(x - 3.8, y + 1.6, (z0 + z1) / 2, 0.5, 1.2, z1 - z0, 0x5a5852, { c: 0 }); B(x + 3.8, y + 1.6, (z0 + z1) / 2, 0.5, 1.2, z1 - z0, 0x5a5852, { c: 0 });
    for (i = 0; i <= n; i++) { var zz = z0 + i * span; Cy(x, y / 2 - 1, zz, 2.0, y - 2, 0x5e5c58, { seg: 8, tile: 4 }); Cy(x, y - 1.8, zz, 2.6, 1.2, 0x6a6862, { c: 0, seg: 8 }); }
    for (i = 0; i < n; i++) { var zc = z0 + (i + 0.5) * span;
      for (k = 0; k < 7; k++) { var t = (k + 0.5) / 7 * Math.PI, r = span * 0.4; B(x, y - 1.2 - 0.4 + Math.sin(t) * (y * 0.38), zc - Math.cos(t) * r, 6, 1.2, 1.4, 0x74726c, { c: 0, rx: t - 1.5708 }); }
      B(x, y - 1.6, zc, 6, 1.0, span * 0.98, 0x4a4844, { c: 0, jit: 0 }); }
  }
  W.builders.C = function (sec) {
    var dm = DM(), i, j, CEIL = 78, ROC = 0x3c3c42;
    Floor(-122, -127, 40, 69, 0x4f4d4a, 'st', { tile: 6 }); Floor(-30, 69, 30, 125, 0x4f4d4a, 'st', { tile: 6 });
    K.entryTun(sec, 16, 0x4a4a4e);
    /* ---- mirador: cornisa a y=6 con la escalera de enlace dentro del túnel ---- */
    Stairs(0, 117.5, 12, 15, 0, 6, 'z', -1, 0x77746e, 0);
    Slab(-34, 84, 34, 111, 6, 6, 0x5e5c58, { tile: 4 });
    Wall(-34, 84, -8, 84, 6, 7.3, 0.7, 0x77746e); Wall(8, 84, 34, 84, 6, 7.3, 0.7, 0x77746e); Wall(-34, 84, -34, 111, 6, 9.4, 0.7, 0x77746e); Wall(34, 84, 34, 111, 6, 9.4, 0.7, 0x77746e);
    Stairs(0, 76, 16, 15, 6, 0, 'z', -1, 0x6e6c66, 0);
    if (OA) {   /* balaustrada de las escaleras del mirador, braseros de aetherita y estandartes de Orun en el borde */
      OA.escalinata(KS, { x: 0, z: 76, w: 16, len: 15, F0: 6, F1: 0, axis: 'z', dir: -1, deco: true }); OA.escalinata(KS, { x: 0, z: 117.5, w: 12, len: 15, F0: 0, F1: 6, axis: 'z', dir: -1, deco: true });
      [[-30, 86], [30, 86], [-14, 107], [14, 107]].forEach(function (q) { OA.brasero(KS, { x: q[0], z: q[1], y: 6, tipo: 'tripode', color: 'mixto', c: 0, r: 3 }); });
      Banner(-33.3, 12.5, 98, 3.0, 6, Math.PI / 2); Banner(33.3, 12.5, 98, 3.0, 6, -Math.PI / 2);
      OA.muro(KS, { x0: -34, z0: 84, x1: 34, z1: 84, y: 6, h: 1.3, th: 0.7, deco: true, face: '+z', ops: [[-8, 8, 6, 7.3]], friso: false, zocalo: false, c: 0 });
    }
    Wall(-8, 69, -8, 84, 0, 6, 0.8, 0x5e5c58, null, { c: 1 }); Wall(8, 69, 8, 84, 0, 6, 0.8, 0x5e5c58);
    B(-21, 2.2, 77, 26, 4.4, 16, ROC, { wall: 1, tile: 6 }); B(21, 2.2, 77, 26, 4.4, 16, ROC, { wall: 1, tile: 6 });
    K.setY(6);
    Statue(-30, 88, 0, 1.15, 0x6a665e, { spear: 1 }); Statue(30, 88, 0, 1.15, 0x6a665e, { spear: 1 }); Statue(-12, 87, 0.0, 0.9, 0x6a665e, { spear: 1 });
    Tent(-22, 100, 8, 6, 0.2, LONA); Tent(-24, 92, 5, 4, -0.6, 0x5e6048);
    B(18, 0.4, 98, 1.6, 0.8, 1.6, 0x3a3a3e, { tile: 2 }); Bg(18, 0.95, 98, 0.9, 0.3, 0.9, 0xff8a2a); sec.fire = Bg(18, 1.2, 98, 0.4, 0.5, 0.4, 0xffc040);
    for (i = 0; i < 6; i++) Crate(22 + (i % 3) * 1.3, 104 + Math.floor(i / 3) * 1.3, 1.1);
    Cy(-6, 2.5, 100, 0.07, 5, 0x3a2616, { c: 0 }); B(-6, 5.2, 100, 0.8, 0.8, 0.06, 0x3e4a48, { c: 0 }); B(-5.8, 5.2, 100.04, 0.26, 0.26, 0.02, 0xc8a030, { c: 0, jit: 0 });
    for (i = 0; i < 5; i++) B(-10 + i * 1.4, 0.04, 104, 0.4, 0.04, 0.05, 0xf0f0e8, { c: 0, jit: 0 });   /* marcas de tiza */
    K.setY(0);
    /* ---- límites de la caverna ---- */
    B(0, CEIL + 3, 0, 250, 6, 262, 0x1a1a1e, { c: 0, wall: 1 });
    Wall(-122, 69, -122, 125, 0, CEIL, 4, ROC, null, { tile: 10 }); Wall(122, 80, 122, 125, 0, CEIL, 4, ROC, null, { tile: 10 }); Wall(-122, 127, 122, 127, 0, CEIL, 4, ROC, [[-7, 7, 0, 16]], { tile: 10 });   /* hueco del túnel de entrada (antes tapaba el paso desde B) */
    B(-76, 20, 98, 90, 40, 52, ROC, { wall: 1, tile: 10 }); B(76, 20, 104, 90, 40, 40, ROC, { wall: 1, tile: 10 });
    /* ---- ciudad ---- */
    Wall(-122, -127, -122, 69, 0, CEIL, 4, ROC, null, { tile: 10 });
    Wall(-122, -127, -6, -127, 0, 14, 4, ROC, null, { tile: 10 }); Wall(6, -127, 122, -127, 0, 14, 4, ROC, null, { tile: 10 });
    sec.exitOpen = Wall(-6, -127, 6, -127, 14, CEIL, 4, ROC, null, { tile: 10 });
    K.exitTun(sec, 14, 0x4a4a4e);
    if (OA) { Mouth(125, -1, 14, 16, 4); Mouth(-125, 1, 12, 14, 4); }
    /* avenida y plaza */
    Floor(-8, -127, 8, 69, 0x5c5a56, 'st', { tile: 3 }); Cy(0, 0.03, -30, 30, 0.06, 0x57544f, { c: 0, seg: 24, tile: 6 }); Cy(0, 0.05, -30, 21, 0.06, 0x494642, { c: 0, seg: 24, tile: 4 });
    /* fuente central con estatua (la "anomalía de Aether" anima su agua) */
    if (OA) { Cy(0, 0.6, -30, 7, 1.2, 0x6e6c66, { seg: 16, tile: 4, v: 0 }); Cy(0, 3, -30, 1.3, 6, 0x6e6c66, { seg: 8, v: 0 }); OA.fuente(KS, { x: 0, z: -30, r: 7, hb: 1.2, alto: 6.6, estatua: false, col: 0x77746e }); Cy(0, 6.3, -30, 2.6, 0.7, 0x77746e, { c: 0, seg: 8 }); }
    else { Cy(0, 0.6, -30, 7, 1.2, 0x6e6c66, { seg: 16, tile: 4 }); Cy(0, 1.25, -30, 6.1, 0.12, 0x0a1620, { c: 0, seg: 16 }); Cy(0, 3, -30, 1.3, 6, 0x6e6c66, { seg: 8 }); Cy(0, 6.3, -30, 2.6, 0.7, 0x77746e, { c: 0, seg: 8 }); }
    Statue(0, -30, 6.6, 1.5, 0x77746e, { spear: 0 }); Bg(0, 6.5, -30, 3.4, 0.2, 3.4, 0x5a8ad0);
    K.pt('fuente', 0, -30, 1.3);
    sec.fount = { on: false, t: 0, cubes: [] };
    var fg = dg(sec), fm = new TH.MeshBasicMaterial({ color: 0x8ac4ff, transparent: true, opacity: 0.8 });
    for (i = 0; i < 36; i++) { var m = new TH.Mesh(gBoxT(), fm); m.scale.set(0.22, 0.4, 0.22); m.visible = false; m.position.set(0, 0, -30); fg.add(m); sec.fount.cubes.push({ m: m, a: rnd() * 6.28, r: 0.4 + rnd() * 3.4, ph: rnd() }); }
    sec.anim.push(function (dt) {
      var f = sec.fount; if (f.on) f.t += dt; else f.t = 0;
      for (var q = 0; q < f.cubes.length; q++) { var c = f.cubes[q]; c.m.visible = f.on; if (f.on) { var u = ((f.t * 0.45 + c.ph) % 1); c.m.position.set(Math.cos(c.a) * c.r * (0.6 + u * 0.5), 1.3 + u * 14, -30 + Math.sin(c.a) * c.r * (0.6 + u * 0.5)); } }
      if (sec.fire) sec.fire.scale && 0;
    });
    /* fuentes secas, altares */
    [[-60, 10], [-70, -60]].forEach(function (p) { if (OA) { Cy(p[0], 0.5, p[1], 3.5, 1.0, 0x6e6c66, { seg: 12, v: 0 }); Cy(p[0], 2, p[1], 0.7, 3, 0x6e6c66, { seg: 8, v: 0 }); OA.fuente(KS, { x: p[0], z: p[1], r: 3.5, hb: 1.0, alto: 3.2, estatua: false, agua: 0, col: 0x6e6c66 }); }
      else { Cy(p[0], 0.5, p[1], 3.5, 1.0, 0x6e6c66, { seg: 12 }); Cy(p[0], 2, p[1], 0.7, 3, 0x6e6c66, { seg: 8 }); } });
    [[22, -5], [-40, -100]].forEach(function (p) { B(p[0], 0.4, p[1], 5, 0.8, 4, 0x77746e, { tile: 3 }); B(p[0], 1.3, p[1], 3, 1.0, 2, 0x6c6a66, { tile: 3 }); Bg(p[0], 2.0, p[1], 0.5, 0.3, 0.5, 0x5a8ad0);
      if (OA) { OA.relieve(KS, { x: p[0], y: 1.3, z: p[1] + 1.04, w: 1.8, h: 0.8, tile: 'ondas', marco: false }); OA.brasero(KS, { x: p[0] - 3.4, z: p[1] + 1.6, tipo: 'tripode', color: 'azul', c: 0, r: 2.2 }); OA.brasero(KS, { x: p[0] + 3.4, z: p[1] + 1.6, tipo: 'tripode', color: 'azul', c: 0, r: 2.2 }); } });
    /* canal con puente */
    var zc = 30;
    Wall(-122, zc - 3, -6, zc - 3, 0, 1.4, 0.8, 0x6a6862); Wall(6, zc - 3, 40, zc - 3, 0, 1.4, 0.8, 0x6a6862); Wall(-122, zc + 3, -6, zc + 3, 0, 1.4, 0.8, 0x6a6862); Wall(6, zc + 3, 40, zc + 3, 0, 1.4, 0.8, 0x6a6862);
    put('wt', gBoxT(), -41, 0.45, zc, 162, 0.1, 5.6, 0, 0, 0, 0x0b1620, 1, 0); colRect(-82, zc, 40, 2.8, 3, 0); colRect(23, zc, 17, 2.8, 3, 0);
    ArchBridge(0, zc - 4.5, 0, zc + 4.5, 1.4, 12);
    if (OA) { [[-5.6, zc - 4.2], [5.6, zc - 4.2], [-5.6, zc + 4.2], [5.6, zc + 4.2]].forEach(function (q) { OA.brasero(KS, { x: q[0], z: q[1], y: 2.6, tipo: 'columna', h: 2.4, color: 'mixto', c: 0 }); }); }
    Stairs(0, zc - 7, 12, 3, 0, 1.4, 'z', -1, 0x74726c, 0); Stairs(0, zc + 7, 12, 3, 0, 1.4, 'z', 1, 0x74726c, 0);
    /* lago negro a la derecha (agua baja; las orillas son muros) */
    put('wt', gBoxT(), 81, 0.5, -30, 80, 0.1, 190, 0, 0, 0, 0x08121c, 1, 0);
    Wall(41, -127, 41, 69, 0, 3, 1.2, 0x5e5c58, null, { tile: 5 }); Wall(40, 69, 122, 69, 0, 6, 1.2, ROC);
    if (OA) {   /* malecón de sillería sobre el lago: pilastras, cornisa y lámparas de aetherita cada 16 m */
      OA.muro(KS, { x0: 41, z0: -127, x1: 41, z1: 69, y: 0, h: 3, th: 1.2, deco: true, face: '-x', friso: false, c: 0 });
      for (i = 0; i < 12; i++) { var qz = -120 + i * 16; OA.brasero(KS, { x: 40.6, z: qz, y: 3.3, tipo: 'columna', h: 2.2, color: i % 2 ? 'azul' : 'mixto', c: 0 }); }
      for (i = 0; i < 6; i++) OA.relieve(KS, { x: 40.3, z: -112 + i * 32, y: 1.5, ry: Math.PI / 2 * 0 - Math.PI / 2, w: 2.2, h: 1.4, tile: i % 2 ? 'ondas' : 'coronas', marco: false });
    } else
    for (i = 0; i < 12; i++) { var qz = -120 + i * 16; Cy(41, 3.2, qz, 0.22, 2.2, 0x2a2a2e, { c: 0 }); B(41, 4.4, qz + 8, 0.12, 0.12, 16, 0x2a2a2e, { c: 0 }); }
    Wall(122, -127, 122, 80, 0, CEIL, 4, ROC, null, { tile: 10 });
    if (OA) OA.barcaza(KS, { x: 81, z: 8, y: 0.2, ry: 0.15, L: 22, w: 3.4, c: 0 });   /* barcaza antigua de Orun, hundida a medias (la colisión es la de abajo) */
    else { B(81, 1.6, 8, 3.0, 3.2, 20, 0x2a2a30, { c: 0, ry: 0.15 }); B(81, 3.4, 8, 1.4, 1.2, 8, 0x2a2a30, { c: 0, ry: 0.15 }); B(79, 3.9, 8, 0.2, 0.8, 0.2, 0xffa84a, { c: 0, m: 'gl' }); }
    colRect(81, 8, 2, 10.5, 3.6, 0);
    Viaduct(88, -112, 56, 14, 8);
    /* ---- fachadas, calles, terrazas ---- */
    var fas = [[-18, 8, 16, 10, 24, 1], [16, 6, 14, 10, 16, 3], [-16, -58, 14, 12, 26, 1], [16, -60, 14, 12, 20, 3], [-14, -92, 14, 12, 18, 1], [16, -96, 14, 12, 28, 3], [30, -28, 8, 12, 14, 3]];
    fas.forEach(function (f, k) { Facade(f[0] - (f[5] === 1 ? 0 : 0) + (f[5] === 1 ? -f[2] / 2 : f[2] / 2) * 0, f[1], f[2], f[3], f[4], f[5] === 1 ? 1 : 3, k % 2 ? 0x6e6c68 : 0x66645f, { banner: k % 3 === 0 }); });
    /* casas caminables */
    House(-34, 45, 14, 12, 0, { col: 0x6e6c68 }); House(-52, 10, 14, 12, 0, { col: 0x66645f }); House(-30, -62, 14, 12, 0, { col: 0x6e6c68 }); House(-62, -88, 14, 12, 0, { col: 0x69675f });
    House(30, 20, 14, 12, 2, { col: 0x6e6c68, floors: 1 });
    /* terraza oeste (y=4.4) con casas y escalera */
    Slab(-118, -50, -66, 22, 4.4, 4.4, 0x5a5854, { tile: 5 }); Stairs(-62, -12, 8, 6, 0, 4.4, 'x', -1, 0x6a6862, 0); Wall(-66, 4, -66, 22, 4.4, 5.6, 0.5, 0x6a6862); Wall(-66, -50, -66, -22, 4.4, 5.6, 0.5, 0x6a6862);
    K.setY(4.4); House(-100, -10, 14, 12, 3, { col: 0x6e6c68, floors: 1 }); House(-86, -34, 14, 12, 1, { col: 0x66645f, floors: 1 }); Dome4(-100, 12, 12, 10, 0x6a6862); K.setY(0);
    /* cúpulas */
    Dome4(-48, -78, 14, 12, 0x6c6a66); Dome4(32, -78, 12, 10, 0x6a6862); Dome4(-62, 52, 12, 10, 0x6c6a66);
    /* mercado */
    Stall(-14, -12, 0); Stall(-14, -20, 0); Stall(12, -12, Math.PI); Stall(12, -4, Math.PI); Stall(-18, 60, 0); Stall(14, 62, Math.PI);
    Cart(-4, -6, 0.3); Cart(14, -60, -0.4); Cart(-6, 66, 0.8);
    for (i = 0; i < 18 * dm; i++) { var rx = (rnd() - 0.5) * 14; var rz = -110 + rnd() * 170; if (Math.abs(rz + 30) < 9) continue; if (rnd() < 0.5) Cy(rx, 0.3, rz, 0.28, 0.6, 0x7a5a44, { seg: 6, c: 0 }); else B(rx, 0.15, rz, 0.8, 0.3, 0.6, 0x5a4a38, { c: 0 }); }
    /* estatuas encapuchadas con lanza a lo largo de la avenida y estandartes de Orun (terracota gastado, cuatro coronas) */
    for (i = 0; i < 6; i++) { Statue(-9.5 + (i % 2) * 19, 52 - i * 30, 0, 1.2, 0x6a665e, { spear: 1 }); }
    /* ---- ciudadela monumental con el emblema azul (hito K-landmark) ---- */
    if (OA) {   /* ciudadela de anillos concéntricos: cuatro murallas-terraza (más altas hacia adentro), torres, puerta con el emblema azul y el torreón con cúpula */
      OA.anillos(KS, { x: 0, z: -232, r0: 56, gap: 14, n: 4, a0: 0.1 * Math.PI, a1: 0.9 * Math.PI, h0: 44, dh: 10, gates: [Math.PI / 2], th: 4, col: 0x5e5c64, seg: det() === 0 ? 26 : 18, c: 0 });
      OA.puerta(KS, { x: 0, z: -133, w: 20, h: 22, pw: 14, ph: 64, depth: 3.2, c: 0, glifos: false, braseros: false, col: 0x55535b });
      OA.torre(KS, { x: 0, z: -232, r: 19, h: 76, cono: false, col: 0x5e5c64, c: 0 });
      OA.cupula(KS, { x: 0, z: -232, y: 76.8, r: 17, h: 0, tambor: 6, cuerpo: false, col: 0x66646c });
      OA.veta(KS, { x: 0, z: -212.6, y: 45, w: 16, h: 60, color: 0x46b4d2 });
    } else {
    for (i = 0; i < 6; i++) { var wd = 150 - i * 20, yy = 16 + i * 10; B(0, yy, -142 - i * 16, wd, 9, 16, 0x3e3e44, { c: 0, tile: 8 }); B(0, yy + 5.2, -142 - i * 16, wd + 2, 1.2, 17, 0x56545a, { c: 0 });
      for (j = 0; j < wd / 6; j++) Bg(-wd / 2 + 4 + j * 6, yy, -133.8 - i * 16, 1.6, 3.2, 0.2, (j + i) % 3 ? 0xffa84a : 0x5a8ad0, { jit: 0.25 }); }
    for (i = 0; i < 4; i++) { B(-26 + i * 17.4, 82, -230, 10, 30, 10, 0x3a3a40, { c: 0 }); Cone(-26 + i * 17.4, 103, -230, 6.5, 12, 0x2a2a30, { c: 0 }); }
    Dome(0, 82, -224, 22, 18, 0x4a4a52, { c: 0 }); Bg(0, 83, -224, 46, 0.6, 24, 0x5a8ad0);
    }
    var em = new TH.Mesh(new TH.CircleGeometry(12, 32), new TH.MeshBasicMaterial({ map: texEmblem(), transparent: true, blending: TH.AdditiveBlending, depthWrite: false, fog: false })); em.position.set(0, 50, -131.6); dg(sec).add(em); sec.emblem = em;
    var em2 = new TH.Mesh(new TH.CircleGeometry(20, 24), new TH.MeshBasicMaterial({ map: texFog(), color: 0x4a88ff, transparent: true, blending: TH.AdditiveBlending, depthWrite: false, fog: false })); em2.position.set(0, 50, -131.5); dg(sec).add(em2);
    sec.anim.push(function (dt, t) { em.material.opacity = 0.8 + Math.sin(t * 1.3) * 0.2; });
    /* cascada por el acantilado de la derecha */
    var wf = new TH.Mesh(new TH.PlaneGeometry(12, 56), new TH.MeshBasicMaterial({ map: texFall(), transparent: true, side: TH.DoubleSide, depthWrite: false, opacity: 0.85 }));
    wf.position.set(121, 34, -95); wf.rotation.y = -Math.PI / 2; dg(sec).add(wf); wf.material.map.repeat.set(1, 2);
    sec.anim.push(function (dt) { wf.material.map.offset.y -= dt * 0.8; });
    /* siluetas lejanas al otro lado del lago */
    for (i = 0; i < 28 * dm; i++) { var sx = 125 + rnd() * 40, sz = -120 + rnd() * 180, sh = 8 + rnd() * 26; B(sx, sh / 2, sz, 8 + rnd() * 8, sh, 8 + rnd() * 8, 0x2c2c32, { c: 0 }); if (rnd() < 0.7) Bg(sx - 4.5, 2 + rnd() * sh * 0.8, sz, 0.1, 1.4, 1.2, rnd() < 0.6 ? 0xffa84a : 0x5a8ad0); }
    /* estalactitas, niebla baja y luces ámbar */
    Stalactites(-120, -125, 120, 125, CEIL, 90 * dm, 8, 28, 0x34343a); Stalactites(-30, 70, 30, 125, CEIL - 50, 6, 4, 10, 0x34343a);
    for (i = 0; i < 9 * dm; i++) Fogband(-100 + rnd() * 190, 0.9 + rnd() * 2.6, -120 + rnd() * 190, 40 + rnd() * 30, 40 + rnd() * 30, 0x8a9cba);
    for (i = 0; i < 22 * dm; i++) { var lx = -100 + rnd() * 140, lz = -120 + rnd() * 190; if (Math.abs(lx) < 7) lx += 12; if (OA) OA.brasero(KS, { x: lx, z: lz, tipo: 'columna', h: 2.4, color: i % 3 ? 'calido' : 'azul', c: 0, r: 2.0 }); else { Cy(lx, 1.2, lz, 0.05, 2.4, 0x2a2a2c, { c: 0, seg: 4 }); Bg(lx, 2.6, lz, 0.3, 0.4, 0.3, 0xffa84a); } }
    /* documentos (puntos) y anclas */
    K.pt('doc_mapa', -14, -16, 1.2); K.pt('doc_diario', -52, 12, 0); K.pt('doc_placa', 9, -50, 0);
    K.pt('start', 0, 120); K.pt('mirador', 0, 96, 6); K.pt('plaza', 0, -20); K.pt('exit', 0, -124); K.pt('sq1', 4, 100, 6); K.pt('sq2', -4, 100, 6); K.pt('sq3', 0, 104, 6);
    K.pt('emblema', 0, -131, 50);
  };

  /* ---------------------------------------------------------------- D */
  function Relief(x, z, face, F) {   /* relieve de soldado con lanza y escudo (plano, sobre el muro) */
    xf(x, z, face, function () {
      B(0, F + 2.2, 0, 1.2, 3.2, 0.25, 0x8a867e, { c: 0 }); B(0, F + 4.1, 0, 0.7, 0.7, 0.25, 0x98948c, { c: 0 }); B(0.9, F + 2.6, 0.05, 1.5, 1.5, 0.15, 0x77746e, { c: 0, ry: 0 }); B(-0.9, F + 2.6, 0.05, 0.1, 5.8, 0.15, 0x7a766e, { c: 0 });
    });
  }
  function Kneel(x, z, ry) {
    xf(x, z, ry, function () { B(0, 0.35, 0, 1.1, 0.7, 1.6, 0x5a5854, { c: 0 }); Cy(0, 1.0, -0.2, 0.42, 1.3, 0x68645e, { rt: 0.7, c: 0, seg: 7 }); B(0, 1.85, 0.1, 0.55, 0.55, 0.55, 0x77746e, { c: 0 }); B(0, 1.15, 0.7, 0.35, 0.3, 0.7, 0x68645e, { c: 0 }); B(0.5, 1.9, 0.2, 0.06, 3.2, 0.06, 0x3a2a1a, { c: 0 }); colRect(0, 0, 0.7, 1.0, 2.2, 0); });
  }
  W.builders.D = function (sec) {
    var dm = DM(), i, j, HH = 12, col = 0x6a6862;
    Floor(-60, -75, 60, 75, 0x504e4a, 'st', { tile: 4 });
    K.entryTun(sec, 12, 0x4a4a4e); K.exitTun(sec, 12, 0x4a4a4e);
    Wall(-60, -75, -60, 75, 0, HH, 2, col, null, { tile: 6 }); Wall(60, -75, 60, 75, 0, HH, 2, col, null, { tile: 6 });
    Wall(-60, 75, 60, 75, 0, HH, 2, col, [[-6, 6, 0, 12]], { tile: 6 }); Wall(-60, -75, 60, -75, 0, HH, 2, col, [[-6, 6, 0, 12]], { tile: 6 });
    B(0, HH + 0.6, 0, 124, 1.2, 154, 0x26262c, { c: 0, wall: 1 });
    var dr = [47, -2, -50].map(function (z) { return [z - 2.5, z + 2.5, 0, 4.4]; });
    Wall(-16, -75, -16, 75, 0, HH, 1.2, col, dr, { tile: 5 }); Wall(16, -75, 16, 75, 0, HH, 1.2, col, dr, { tile: 5 });
    [22.5, -27.5].forEach(function (z) { Wall(-60, z, -16, z, 0, HH, 1.0, col); Wall(16, z, 60, z, 0, HH, 1.0, col); });
    if (OA) {
      Mouth(73, -1, 12, 12, 2); Mouth(-73, 1, 12, 12, 2);
      [-16, 16].forEach(function (xw) { dr.forEach(function (d) { var zc = (d[0] + d[1]) / 2; [-1, 1].forEach(function (sd) { OA.marcoPuerta(KS, { x: xw + sd * 0.6, z: zc, ry: sd * Math.PI / 2, w: 5, h: 4.4, arco: true, col: 0x6a6862 }); }); }); });
      OA.muro(KS, { x0: -16, z0: -75, x1: -16, z1: 75, y: 0, h: HH, th: 1.2, deco: true, ops: dr, c: 0 }); OA.muro(KS, { x0: 16, z0: -75, x1: 16, z1: 75, y: 0, h: HH, th: 1.2, deco: true, ops: dr, c: 0 });
      OA.muro(KS, { x0: -60, z0: -75, x1: -60, z1: 75, y: 0, h: HH, th: 2, deco: true, face: '+x', c: 0 }); OA.muro(KS, { x0: 60, z0: -75, x1: 60, z1: 75, y: 0, h: HH, th: 2, deco: true, face: '-x', c: 0 });
      for (i = 0; i < (det() ? 16 : 6); i++) OA.veta(KS, { x: -40 + (i % 4) * 26, z: -60 + Math.floor(i / 4) * 40, y: HH - 0.05, rx: Math.PI / 2, w: 10, h: 10 });
      for (j = -40; j <= 40; j += 40) { OA.brasero(KS, { x: -52, z: j + 12, tipo: 'tripode', color: 'mixto', c: 0 }); OA.brasero(KS, { x: 52, z: j + 12, tipo: 'tripode', color: 'mixto', c: 0 }); }
    }
    /* salón central: pilares, relieves de soldados, franjas minerales */
    for (j = -60; j <= 60; j += 12) for (i = -1; i <= 1; i += 2) { if (OA) { B(i * 10, HH / 2, j, 1.8, HH, 1.8, 0x5a5854, { wall: 1, v: 0 }); OA.pilar(KS, { x: i * 10, z: j, w: 1.8, h: HH, c: 0, col: 0x66645f }); continue; } B(i * 10, HH / 2, j, 1.8, HH, 1.8, 0x5a5854, { wall: 1 }); Bg(i * 10, 6, j + 0.95 * (j % 24 ? 1 : -1), 0.3, 6, 0.06, 0x4a78c0); }
    for (j = -64; j <= 64; j += 8) { Relief(-15.2, j, 1, 0); Relief(15.2, j, 3, 0); if (dm > 0.5) { Bg(-15.5, 9, j, 0.1, 0.5, 3, 0x335a96); Bg(15.5, 9, j, 0.1, 0.5, 3, 0x335a96); } }
    /* armerías: estantes con lanzas y escudos */
    function armeria(x0, x1, z0, z1) { for (var zz = z0 + 4; zz < z1 - 2; zz += 5) { B((x0 + x1) / 2, 1.1, zz, x1 - x0 - 12, 2.2, 0.5, 0x4a3420, { tile: 2 }); for (var q = 0; q < 6; q++) B(x0 + 8 + q * 3, 1.8, zz + 0.4, 0.07, 3.4, 0.07, 0x3a2a1a, { c: 0 }); for (q = 0; q < 4; q++) Cy(x0 + 9 + q * 4, 1.0, zz - 0.4, 0.55, 0.1, 0x5a5a5e, { rx: Math.PI / 2, c: 0 }); } }
    armeria(-58, -16, 22.5, 72); armeria(16, 58, -72, -27.5);
    /* dormitorios: camas */
    function dorm(x0, x1, z0, z1) { for (var zz = z0 + 3; zz < z1 - 1; zz += 4) for (var xx = x0 + 4; xx < x1 - 4; xx += 8) { B(xx, 0.4, zz, 2.2, 0.5, 1.1, 0x4a3420, { tile: 2 }); B(xx, 0.72, zz, 2.0, 0.14, 1.0, 0x5a5648, { c: 0 }); } }
    dorm(-58, -16, -27.5, 22.5); dorm(16, 58, -27.5, 22.5);
    /* sala de mando: mesa con mapa en relieve, sillas, estandartes de Orun */
    B(37, 0.55, 47, 9, 1.1, 4, 0x4a3420, { tile: 2 }); B(37, 1.15, 47, 8, 0.12, 3.2, 0x6a6a5a, { c: 0 }); Bg(37, 1.25, 47, 1.2, 0.05, 1.2, 0x5a8ad0);
    for (i = 0; i < 6; i++) B(34 + (i % 3) * 3, 0.4, 44 + Math.floor(i / 3) * 6, 0.7, 0.8, 0.7, 0x3a2a1a, { c: 0 });
    Banner(37, 6, 71.4, 3.2, 6, Math.PI); Banner(24, 6, 71.4, 3.2, 6, Math.PI);
    /* sala lateral del altar con la formación arrodillada */
    B(-52, 0.7, -50, 4, 1.4, 6, 0x77746e, { tile: 3 }); B(-52, 1.6, -50, 2.4, 0.5, 4, 0x6c6a66, { tile: 3 }); Bg(-52, 2.1, -50, 0.5, 0.4, 0.5, 0x5a8ad0); Bg(-52, 3.6, -50, 0.2, 2.4, 0.2, 0x5a8ad0);
    var kn = []; for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) { var kx = -38 + i * 5.5, kz = -58 + j * 7.5; Kneel(kx, kz, 1); kn.push([kx, kz]); }
    sec.kneel = kn; K.pt('altar', -52, -50);
    /* grava ruidosa (el silencio es una mecánica): parches oscuros con piedrecillas */
    sec.noisy = [[-8, -20, 8, -5], [-8, 40, 8, 55]];
    sec.noisy.forEach(function (r) { Floor(r[0], r[1], r[2], r[3], 0x3a3834, 'st', { tile: 1 }); for (var q = 0; q < 60 * dm; q++) B(r[0] + rnd() * (r[2] - r[0]), 0.04, r[1] + rnd() * (r[3] - r[1]), 0.3, 0.08, 0.25, 0x6a665e, { c: 0 }); });
    sec.noisy = sec.noisy.map(function (r) { var a = toW(r[0], r[1]), b = toW(r[2], r[3]); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; });
    for (i = 0; i < 12; i++) B(-6 + rnd() * 12, 0.03, -60 + rnd() * 120, 0.12, 0.06, 0.04, 0xb89a40, { c: 0, jit: 0 });   /* casquillos */
    for (i = 0; i < 10; i++) Bg(-56 + (i % 2) * 112, 8, -60 + i * 13, 0.2, 0.5, 0.5, 0xffa84a);
    /* puntos */
    K.pt('start', 0, 70); K.pt('exit', 0, -72); K.pt('d1a', -3, 38); K.pt('d1b', 3, 38); K.pt('d2a', -3, -32); K.pt('d2b', 3, -32); K.pt('p1', 0, 60); K.pt('p2', 0, 8); K.pt('p3', 0, -45);
    K.pt('sq1', 3, 68); K.pt('sq2', -3, 68); K.pt('sq3', 0, 72);
    sec.kneelPts = kn.map(function (q) { return toW(q[0], q[1]); });
  };
  W.noisyAt = function (x, z) { var s = W.sectors.D; if (!s || !s.noisy) return false; for (var i = 0; i < s.noisy.length; i++) { var r = s.noisy[i]; if (x > r[0] && x < r[2] && z > r[1] && z < r[3]) return true; } return false; };

  /* ---------------------------------------------------------------- E */
  W.builders.E = function (sec) {
    var dm = DM(), i, j, CEIL = 58, ROC = 0x34343a, F = 1.8;
    Floor(-30, 55, 30, 85, 0x4a4844, 'st', { tile: 5 }); Floor(-14, -85, 14, -55, 0x4a4844, 'st', { tile: 5 });
    K.entryTun(sec, 14, 0x4a4a4e); K.exitTun(sec, 14, 0x4a4a4e);
    put('wt', gBoxT(), 0, 0.55, -5, 104, 0.1, 118, 0, 0, 0, 0x070f16, 1, 0);
    /* paredes y techo */
    Wall(-75, -85, -75, 85, 0, CEIL, 4, ROC, null, { tile: 10 }); Wall(75, -85, 75, 85, 0, CEIL, 4, ROC, null, { tile: 10 });
    Wall(-75, 85, 75, 85, 0, CEIL, 4, ROC, [[-6, 6, 0, 14]], { tile: 10 }); Wall(-75, -85, 75, -85, 0, CEIL, 4, ROC, [[-6, 6, 0, 14]], { tile: 10 });
    B(0, CEIL + 3, 0, 160, 6, 180, 0x16161a, { c: 0, wall: 1 });
    /* orillas: muros de contención con colisión (sin entrar al agua) */
    Wall(-52, -62, -52, 58, 0, 9, 1.4, 0x55524e, null, { tile: 4 }); Wall(52, -62, 52, 58, 0, 9, 1.4, 0x55524e, null, { tile: 4 });
    Wall(-52, 58, -30, 58, 0, 1.6, 1.2, 0x55524e); Wall(30, 58, 52, 58, 0, 1.6, 1.2, 0x55524e); Wall(-52, -62, -14, -62, 0, 1.6, 1.2, 0x55524e); Wall(14, -62, 52, -62, 0, 1.6, 1.2, 0x55524e);
    Wall(-30, 58, -4.6, 58, 0, 1.6, 1.0, 0x55524e); Wall(4.6, 58, 30, 58, 0, 1.6, 1.0, 0x55524e);
    /* cuerpos de agua con colisión (brazos sur/norte y laterales de la isla) */
    colRect(-27, 33, 22.5, 25, 3, 0); colRect(27, 33, 22.5, 25, 3, 0); colRect(-39, -22, 12, 28, 3, 0); colRect(39, -22, 12, 28, 3, 0); colRect(-27, -56, 22, 6, 3, 0); colRect(27, -56, 22, 6, 3, 0);
    /* puente sur: escalera, tablero con arcos y parapetos */
    Stairs(0, 57.5, 9, 5, 0, F, 'z', -1, 0x74726c, 0);
    Slab(-4, 8, 4, 55.2, F, 1.2, 0x74726c); Wall(-4, 8, -4, 55.2, F, F + 1.1, 0.4, 0x6a6862); Wall(4, 8, 4, 55.2, F, F + 1.1, 0.4, 0x6a6862);   /* el tablero llega hasta la escalera (antes quedaba un hueco de 3 m) */
    for (i = 0; i < 4; i++) { var pz = 46 - i * 12; Cy(0, 0.2, pz, 1.4, 2.4, 0x5e5c58, { c: 0, seg: 8 }); B(0, F - 0.4, pz - 6, 7.2, 0.8, 4, 0x4a4844, { c: 0 }); }
    /* isla con estructura monumental (planta en cruz, columnata y cúpula) */
    Slab(-26, -36, 26, -8, F, 1.4, 0x6a6862); Slab(-18, -50, 18, 8, F, 1.4, 0x6a6862);
    for (i = 0; i < 10; i++) { var a = i / 10 * 6.28, cx = Math.cos(a) * 19, cz = -22 + Math.sin(a) * 15; if (Math.abs(cx) < 7 && cz > -6) continue; Column(cx, cz, 0.9, 12, 0x5e5c58, { bands: 1, glow: 0x4a78c0 }); }
    K.setY(F); B(0, 5, -32, 14, 10, 10, 0x5e5c58, { wall: 1, tile: 4 }); Dome(0, 10, -32, 8, 7, 0x4e4e54, { tile: 5 }); Bg(0, 10.1, -32, 15.5, 0.3, 11.5, 0x5a8ad0);
    for (i = 0; i < 4; i++) Bg(-5 + i * 3.3, 4.5, -26.9, 1.2, 3, 0.1, i % 2 ? 0x5a8ad0 : 0xffa84a);
    /* estación de bombeo: consola y rueda de válvula */
    B(10, 1.0, -18, 3.4, 2.0, 2.0, 0x3a3a40, { tile: 2 }); Bg(10, 2.15, -18, 0.4, 0.3, 0.4, 0xffa84a); Cy(10, 3.3, -18, 1.1, 0.2, 0x8a8a8c, { rx: Math.PI / 2, c: 0, seg: 10 }); Cy(10, 2.7, -18, 0.15, 1.2, 0x8a8a8c, { c: 0 });
    Cy(-10, 2.0, -18, 0.7, 4.0, 0x3a3a40, { seg: 8 }); Cy(-14, 2.0, -18, 0.7, 4.0, 0x3a3a40, { seg: 8 }); B(-12, 3.6, -18, 5.4, 0.6, 0.6, 0x2e2e32, { c: 0 });
    K.setY(0);
    K.pt('compuerta', 10, -16, F);
    /* cadáver reciente de Eisenmark con la nota */
    var ey = F; B(-14, ey + 0.2, -8, 0.7, 0.35, 1.9, 0x4f6272, { c: 0, ry: 1.0 }); B(-14, ey + 0.38, -8, 0.5, 0.05, 1.0, 0x7a1a24, { c: 0, ry: 1.0 }); B(-13.4, ey + 0.1, -8.6, 0.12, 0.12, 1.5, 0x2a2a2c, { c: 0, ry: 0.4 });
    B(-13, ey + 0.05, -7, 0.4, 0.02, 0.3, 0xe8e0c8, { c: 0, jit: 0 }); K.pt('nota', -13, -7, F); K.pt('explorador', -14, -8, F);
    /* puente norte levadizo (dinámico) */
    var pv = new TH.Group(); pv.position.set(0, F, -50); dg(sec).add(pv);
    var lf = new TH.Mesh(gBoxT(), dmat(0x74726c)); lf.scale.set(8, 1.2, 14); lf.position.set(0, -0.6, -7); pv.add(lf);
    var pr = new TH.Mesh(gBoxT(), dmat(0x6a6862)); pr.scale.set(0.4, 1.1, 14); pr.position.set(-4, 0.55, -7); pv.add(pr); var pr2 = pr.clone(); pr2.position.x = 4; pv.add(pr2);
    pv.rotation.x = 1.25; sec.bridgeN = { g: pv, st: 0, col: null };
    sec.anim.push(function (dt) { var b = sec.bridgeN; if (b.st === 1) { pv.rotation.x = Math.max(0, pv.rotation.x - dt * 0.35); if (pv.rotation.x <= 0) { b.st = 2; var c = { x: 0, z: 0, hw: 4, hd: 7, h: F - 0.45, y0: 0.2, step: false, kd: 'E', dyn: 1 }; var p = new TH.Vector3(0, 0, -57).applyMatrix4(sec.M); c.x = p.x; c.z = p.z; if (sec.k & 1) { c.hw = 7; c.hd = 4; } sec.col.push(c); obstB.push(c); b.col = c; KD.emit('bridge:down', {}); } } });
    sec.bridgeBlock = colRect(0, -57, 5, 8, 6, 0);
    Stairs(0, -61, 9, 4, F, 0, 'z', -1, 0x74726c, 0);
    /* edificios hundidos con la cima asomando */
    _s = 268937299;   /* estado del PRNG de la disposición original (los edificios hundidos tienen colisión: se conserva su posición exacta) */
    for (i = 0; i < 16 * dm; i++) { var bx = (rnd() < 0.5 ? -1 : 1) * (10 + rnd() * 34), bz = -40 + rnd() * 90; if (Math.abs(bx) < 8) continue; var bh = 2.4 + rnd() * 6; B(bx, bh / 2 + 0.2, bz, 5 + rnd() * 4, bh, 5 + rnd() * 4, 0x3a3a40, { tile: 4 }); if (rnd() < 0.6) Bg(bx, bh * 0.7, bz + 3.0, 1.0, 1.2, 0.1, 0x335a96); }
    /* viaductos de arcos a ambos lados + siluetas */
    Viaduct(-64, -70, 70, 17, 9); Viaduct(64, -70, 70, 17, 9);
    for (i = 0; i < 18 * dm; i++) { var sx = (rnd() < 0.5 ? -1 : 1) * (70 + rnd() * 3), sy = 6 + rnd() * 30; Bg(sx, sy, -80 + rnd() * 160, 0.2, 1.6, 1.2, rnd() < 0.6 ? 0xffa84a : 0x5a8ad0); }
    Stalactites(-72, -82, 72, 82, CEIL, 70 * dm, 8, 24, 0x2e2e34);
    for (i = 0; i < 6 * dm; i++) Fogband(-45 + rnd() * 90, 1.0 + rnd() * 1.6, -70 + rnd() * 130, 50, 50, 0x7088a8);
    /* amarras con anillas, bolardos y casquillos */
    for (i = 0; i < 8; i++) B(-12 + i * 3, 0.03, 70 + (i % 3), 0.12, 0.06, 0.04, 0xb89a40, { c: 0, jit: 0 });
    /* Drakhar: silueta que emerge (anillos + cuerpo) */
    var dk = new TH.Group(), dmM = new TH.MeshLambertMaterial({ color: 0x15171c }), segs = [];
    for (i = 0; i < 12; i++) { var sg = new TH.Mesh(gSphT(), dmM); var r = 3.2 - i * 0.2; sg.scale.set(r * 2, r * 1.6, r * 2.6); dk.add(sg); segs.push(sg); }
    var eye = new TH.Mesh(gSphT(), new TH.MeshBasicMaterial({ color: 0xffa84a })); eye.scale.set(0.7, 0.7, 0.7); dk.add(eye);
    dk.visible = false; dg(sec).add(dk); var rings = []; for (i = 0; i < 3; i++) { var rg = new TH.Mesh(new TH.RingGeometry(0.9, 1.0, 28), new TH.MeshBasicMaterial({ color: 0x6a8ab0, transparent: true, opacity: 0.6, side: TH.DoubleSide, depthWrite: false })); rg.rotation.x = -Math.PI / 2; rg.visible = false; dg(sec).add(rg); rings.push(rg); }
    sec.drak = { g: dk, segs: segs, t: -1, rings: rings, x: 24, z: 20, eye: eye };
    sec.anim.push(function (dt) {
      var d = sec.drak; if (d.t < 0) return; d.t += dt; var T_ = d.t, u = Math.min(1, T_ / 3.4), up = Math.sin(u * Math.PI);
      dk.visible = u < 1; for (var q = 0; q < segs.length; q++) { var s = segs[q], k = q * 0.55; s.position.set(d.x + Math.sin(T_ * 1.5 - k) * 3, -1.5 + up * (12 - q * 0.8) * Math.exp(-q * 0.1) - Math.abs(Math.sin(k)) * 0.5 - q * 0.2 * (1 - up), d.z - q * 2.4 * (0.5 + up)); }
      eye.position.set(d.x, -1.5 + up * 12 + 0.6, d.z + 3.0);
      for (q = 0; q < rings.length; q++) { var rr = rings[q], tt = T_ - q * 0.5; rr.visible = tt > 0 && tt < 3.2; if (rr.visible) { var sc = 2 + tt * 9; rr.scale.set(sc, sc, sc); rr.position.set(d.x, 0.65, d.z); rr.material.opacity = 0.6 * (1 - tt / 3.2); } }
      if (T_ > 3.8) { d.t = -1; dk.visible = false; rings.forEach(function (r) { r.visible = false; }); }
    });
    if (OA) {
      Mouth(83, -1, 12, 14, 4); Mouth(-83, 1, 12, 14, 4);
      OA.cupula(KS, { x: 0, z: -32, y: F + 10, r: 7.5, h: 0, tambor: 3, cuerpo: false, col: 0x66646c });
      xf(0, 0, 0, function () { OA.fachada(KS, { x: 0, z: -32, y: F, w: 14, d: 10, h: 10, col: 0x5e5c58, remate: false, piso: 4.5 }); });
      [[-4.2, 12], [4.2, 12], [-4.2, 40], [4.2, 40]].forEach(function (q) { OA.brasero(KS, { x: q[0], z: q[1], y: F + 1.1, tipo: 'columna', h: 2.2, color: 'mixto', c: 0 }); });
      for (i = 0; i < 6; i++) OA.brasero(KS, { x: -44 + i * 17.6, z: -10 + (i % 2) * 30, y: 24 + (i % 3) * 5, tipo: 'colgante', cadena: 14, color: 'azul', c: 0, r: 3 });
      OA.barcaza(KS, { x: -32, z: 22, y: -0.7, ry: 0.5, L: 20, c: 0 });
      for (i = 0; i < (det() ? 14 : 5); i++) { OA.veta(KS, { x: -73.6, z: -70 + i * 11, y: 6 + (i % 4) * 8, ryl: Math.PI / 2, w: 7, h: 9 }); OA.veta(KS, { x: 73.6, z: -66 + i * 11, y: 8 + (i % 3) * 9, ryl: -Math.PI / 2, w: 7, h: 9 }); }
    }
    K.pt('start', 0, 82); K.pt('exit', 0, -82); K.pt('puente', 0, 50); K.pt('isla', 0, -4, F); K.pt('drakhar', 24, 20); K.pt('puenteN', 0, -56); K.pt('sq1', 3, 80); K.pt('sq2', -3, 80); K.pt('sq3', 0, 83);
  };
  W.drakEmerge = function () { var s = W.sectors.E; if (s && s.drak) { s.drak.t = 0; try { shake = Math.max(shake, 1.2); } catch (e) { } } };
  W.lowerBridge = function () { var s = W.sectors.E; if (s && s.bridgeN && s.bridgeN.st === 0) { s.bridgeN.st = 1; if (s.bridgeBlock) { dropCol(s, s.bridgeBlock); s.bridgeBlock = null; } } };
  W.fountain = function (on) { var s = W.sectors.C; if (s && s.fount) s.fount.on = !!on; };

  /* ---------------------------------------------------------------- F */
  W.builders.F = function (sec) {
    var dm = DM(), i, j, HH = 28, col = 0x66645f;
    Floor(-50, -55, 50, 55, 0x4a4844, 'st', { tile: 5 });
    K.entryTun(sec, 14, 0x4a4a4e); K.exitTun(sec, 14, 0x4a4a4e);
    Wall(-50, -55, -50, 55, 0, HH, 2, col, null, { tile: 7 }); Wall(50, -55, 50, 55, 0, HH, 2, col, null, { tile: 7 });
    Wall(-50, 55, 50, 55, 0, HH, 2, col, [[-6, 6, 0, 14]], { tile: 7 }); Wall(-50, -55, 50, -55, 0, HH, 2, col, [[-6, 6, 0, 14]], { tile: 7 });
    B(0, HH + 1, 0, 104, 2, 114, 0x1e1e24, { c: 0, wall: 1 });
    /* estatuas de reyes monumentales a lo largo de la nave */
    if (OA) {
      Mouth(53, -1, 12, 14, 2); Mouth(-53, 1, 12, 14, 2);
      for (j = -42; j <= 42; j += 14) for (i = -1; i <= 1; i += 2) { var kx = i * 16; B(kx, 1.5, j, 4, 3, 4, 0x55524e, { wall: 1 }); OA.estatua(KS, { x: kx, z: j, y: 3, sc: 3.4, tipo: 'rey', noPed: true, ry: -i * Math.PI / 2, c: 0, col: 0x77746e }); Bg(kx, 2.0, j + 2.05, 1.4, 0.4, 0.05, 0x4a78c0); }
      OA.arcada(KS, { x: 48.4, z: 0, ry: -Math.PI / 2, n: 12, span: 6, pier: 1.4, h: 3, top: 8, depth: 1.2, c: 0, col: 0x6a6862 }); colRect(48.4, 0, 0.6, 48.5, 8, 0);
      for (i = 0; i < (det() ? 18 : 6); i++) OA.veta(KS, { x: -40 + (i % 6) * 16, z: -40 + Math.floor(i / 6) * 40, y: HH - 0.05, rx: Math.PI / 2, w: 12, h: 12 });
    }
    for (j = -42; j <= 42; j += 14) for (i = -1; i <= 1; i += 2) { if (OA) break; var sx = i * 16; B(sx, 1.5, j, 4, 3, 4, 0x55524e, { wall: 1 });
      Cy(sx, 7, j, 1.5, 8, 0x77746e, { rt: 0.8, seg: 8, c: 0 }); B(sx, 12, j, 2.8, 1.6, 1.6, 0x77746e, { c: 0 }); B(sx, 14, j, 1.5, 1.7, 1.5, 0x8a867e, { c: 0 });
      B(sx - 0.55, 15.3, j, 0.3, 0.9, 0.3, 0xb89a58, { c: 0, jit: 0 }); B(sx + 0.55, 15.3, j, 0.3, 0.9, 0.3, 0xb89a58, { c: 0, jit: 0 }); B(sx, 15.5, j, 0.3, 1.2, 0.3, 0xb89a58, { c: 0, jit: 0 });
      B(sx - i * 1.7, 11, j, 0.6, 3, 0.6, 0x77746e, { c: 0 }); Bg(sx, 2.0, j + 2.05, 1.4, 0.4, 0.05, 0x4a78c0); }
    for (j = -48; j <= 48; j += 8) { Column(-8, j, 0.9, 20, 0x5a5854, { bands: 1 }); Column(8, j, 0.9, 20, 0x5a5854, { bands: 1 }); }
    /* sarcófagos en el flanco este */
    for (j = -46; j <= 46; j += 8) for (i = 0; i < 2; i++) { var sx2 = 26 + i * 12; B(sx2, 0.75, j, 2.2, 1.5, 4.6, 0x6e6c68, { tile: 3 }); B(sx2, 1.7, j, 2.4, 0.4, 4.8, 0x7a7870, { c: 0 }); Bg(sx2, 1.95, j, 0.5, 0.05, 2.5, 0x335a96); if (OA) OA.veta(KS, { x: sx2, z: j, y: 1.93, rx: -Math.PI / 2, w: 1.3, h: 3.6, color: 0x46b4d2 }); }
    /* relieves de guerras en el muro este (bajorrelieves de soldados y carros) */
    if (!OA) for (j = -50; j <= 50; j += 5) { B(49.3, 4.5 + (j % 3), j, 0.6, 2.5, 1.2, 0x8a867e, { c: 0 }); B(49.3, 7.5, j + 1, 0.4, 3, 0.2, 0x7a766e, { c: 0 }); }
    /* cámara de las placas: sala al oeste con miles de placas con nombres */
    Wall(-20, -45, -20, 5, 0, 14, 1.2, col, [[-22.5, -17.5, 0, 4.6]]); Wall(-50, -45, -20, -45, 0, 14, 1.2, col); Wall(-50, 5, -20, 5, 0, 14, 1.2, col);
    B(-35, 14.6, -20, 32, 1.2, 52, 0x2a2a30, { c: 0, wall: 1 });
    var rows = Math.max(8, Math.round(18 * dm)), pw = 0.62, ph = 0.4, face;
    function placas(x1, z1, x2, z2, nx, nz, y0) {
      if (OA) { OA.placas(KS, { x0: x1 + nx * 0.62, z0: z1 + nz * 0.62, x1: x2 + nx * 0.62, z1: z2 + nz * 0.62, nx: nx, nz: nz, y: y0, h: rows * ph, seed: Math.round(x1 + z1) }); return; }
      var L = Math.hypot(x2 - x1, z2 - z1), n = Math.floor(L / pw), ry = Math.atan2(nx, nz);
      for (var r = 0; r < rows; r++) for (var c = 0; c < n; c++) { if (rnd() < 0.02) continue; var t = (c + 0.5) / n, px = x1 + (x2 - x1) * t + nx * 0.62, pz = z1 + (z2 - z1) * t + nz * 0.62; Quad(px, y0 + r * ph, pz, pw * 0.86, ph * 0.8, 0x8a8678 + (((c + r) % 5) * 0x050505), { m: 'st', ry: ry, jit: 0.15 }); }
    }
    placas(-49.4, -44, -49.4, 4, 1, 0, 1.2); placas(-21.2, -44, -21.2, 4, -1, 0, 1.2); placas(-48, -44.4, -22, -44.4, 0, 1, 1.2); placas(-48, 4.4, -22, 4.4, 0, -1, 1.2);
    placas(-21.2, -44, -21.2, -23, -1, 0, 1.2); /* (se repite para densidad) */
    for (i = 0; i < 12; i++) Bg(-47 + (i % 6) * 5, 12, -40 + Math.floor(i / 6) * 40, 0.4, 0.4, 0.4, 0xffa84a);
    B(-35, 0.6, -20, 3, 1.2, 3, 0x6e6c68, { tile: 3 }); B(-35, 1.4, -20, 2, 0.4, 2, 0x77746e, { c: 0 }); Bg(-35, 1.7, -20, 1.2, 0.05, 1.2, 0x5a8ad0);
    for (i = 0; i < 9; i++) Quad(-36 + (i % 3) * 1.0, 0.03 + 0.001 * i, -14 + Math.floor(i / 3) * 0.8, 0.5, 0.5, 0xc8c0a8, { m: 'st', rx: -Math.PI / 2, jit: 0.2 });   /* ofrendas */
    B(-19.4, 0.03, -20, 2, 0.02, 0.06, 0xe0e0d8, { c: 0, jit: 0 });   /* marca de tiza en el umbral */
    Stalactites(-48, -53, 48, 53, HH, 24 * dm, 4, 12, 0x2e2e34);
    for (i = 0; i < 8; i++) Bg(-42 + i * 12, 22, -52.8, 0.6, 0.5, 0.2, 0x4a78c0);
    for (i = 0; i < 4 * dm; i++) Fogband(-30 + rnd() * 60, 0.8, -40 + rnd() * 80, 40, 40, 0x7088a8);
    K.pt('placas', -35, -20); K.pt('revela', -35, -16); K.pt('start', 0, 52); K.pt('exit', 0, -52); K.pt('sq1', 3, 50); K.pt('sq2', -3, 50); K.pt('sq3', 0, 53);
  };

  /* ---------------------------------------------------------------- G */
  function SpiralSq(cx, cz, east) {   /* escalera cuadrada en 4 tramos alrededor de un núcleo; la cima sale hacia el este si east, al oeste si no */
    var n = 8, rise = 0.43, F = [0, n * rise, 2 * n * rise, 3 * n * rise, 4 * n * rise], s = east ? -1 : 1, col = 0x2a2a30, ci = 0x3a3a42, base = 0;
    function box(x, z, w, d, top) { B(x, top / 2, z, w, top, d, ci, { c: 0 }); }
    B(cx, 8, cz, 6, 16, 6, 0x24242a, { wall: 1 });                                    /* núcleo */
    /* esquinas (descansos) : SW(inicio, y=0), SE(F1), NE(F2), NW(F3), SW arriba (F4); si east se espeja en x */
    var X = function (v) { return cx + s * v; };
    function landing(ix, iz, f) { if (f > 0.05) { Slab(Math.min(X(ix * 4.5 - 1.5), X(ix * 4.5 + 1.5)), cz + iz * 4.5 - 1.5, Math.max(X(ix * 4.5 - 1.5), X(ix * 4.5 + 1.5)), cz + iz * 4.5 + 1.5, f, f, ci, { tile: 3 }); } }
    /* tramo S: de SW (x=-4.5) a SE (x=+4.5) en z=+4.5 */
    Stairs(X(0), cz + 4.5, 3, 6, F[0], F[1], 'x', s, col, 0);
    landing(1, 1, F[1]);
    Stairs(X(4.5), cz, 3, 6, F[1], F[2], 'z', -1, col, 0); landing(1, -1, F[2]);
    Stairs(X(0), cz - 4.5, 3, 6, F[2], F[3], 'x', -s, col, 0); landing(-1, -1, F[3]);
    Stairs(X(-4.5), cz, 3, 6, F[3], F[4], 'z', 1, col, 0); landing(-1, 1, F[4]);
    return F[4];
  }
  W.builders.G = function (sec) {
    var dm = DM(), i, j, HH = 68, ROC = 0x2a2a30;
    Floor(-90, -85, 90, 85, 0x2a2a30, 'st', { tile: 6 });
    K.entryTun(sec, 16, 0x3a3a40); K.exitTun(sec, 16, 0x3a3a40);
    if (OA) { Mouth(83, -1, 12, 16, 3); Mouth(-83, 1, 12, 16, 3); for (i = 0; i < 8; i++) OA.brasero(KS, { x: Math.cos(i * 0.785) * 56, z: Math.sin(i * 0.785) * 56, tipo: 'tripode', color: 'azul', c: 0, r: 3.4 }); for (i = 0; i < (det() ? 26 : 8); i++) { OA.veta(KS, { x: -89 + 0.6, z: -75 + i * 6, y: 10 + (i % 5) * 9, ryl: Math.PI / 2, w: 6, h: 14 }); OA.veta(KS, { x: 88.4, z: -72 + i * 6, y: 12 + (i % 4) * 10, ryl: -Math.PI / 2, w: 6, h: 14 }); } }
    Wall(-90, -85, -90, 85, 0, HH, 3, ROC, null, { tile: 10 }); Wall(90, -85, 90, 85, 0, HH, 3, ROC, null, { tile: 10 });
    Wall(-90, 85, 90, 85, 0, HH, 3, ROC, [[-6, 6, 0, 16]], { tile: 10 }); sec.exitWall = Wall(-90, -85, 90, -85, 0, HH, 3, ROC, [[-6, 6, 0, 16]], { tile: 10 });
    /* anillos concéntricos en el suelo y plataforma central */
    [14, 26, 38, 50, 62].forEach(function (r, k) { Cy(0, 0.04 + k * 0.002, 0, r, 0.06, k % 2 ? 0x2a3a5a : 0x20202a, { c: 0, seg: 40, tile: 8 }); Cy(0, 0.07, 0, r - 0.4, 0.06, 0x3a6ab8, { c: 0, seg: 40, m: 'gl', rt: 1 }); });
    Cy(0, 0.8, 8, 5, 1.6, 0x34343c, { seg: 16, tile: 4 }); Bg(0, 1.65, 8, 7.4, 0.15, 7.4, 0x5a8ad0);
    /* columnas negras */
    for (i = 0; i < 14; i++) { var a = i / 14 * 6.2832, cx = Math.cos(a) * 74, cz = Math.sin(a) * 74; if (Math.abs(cx) < 9 && Math.abs(cz) > 60) continue; Column(cx, cz, 2.6, 62, 0x15151a, { bands: 4, glow: 0x3a6ab8 }); }
    /* cuatro estatuas monumentales (cabezas giratorias aparte) */
    sec.heads = [];
    [[-48, -46, 1], [48, -46, -1], [-48, 46, 1], [48, 46, -1]].forEach(function (p) {
      var x = p[0], z = p[1];
      B(x, 3, z, 12, 6, 12, 0x22222a, { wall: 1, tile: 5 }); if (OA) { OA.relieve(KS, { x: x, y: 20, z: z + (z < 0 ? 3.55 : -3.55), ry: z < 0 ? 0 : Math.PI, w: 5, h: 5, tile: 'emblema', marco: false, tinte: 0x9ac0ff }); OA.pedestal(KS, { x: x, z: z, y: 6, w: 12.6, h: 1.4, c: 0, col: 0x30303a }); } B(x, 12, z, 8, 12, 6, 0x2c2c34, { c: 0 }); B(x, 28, z, 11, 20, 7, 0x32323a, { c: 0 });
      B(x - 7.2, 28, z, 3, 16, 4, 0x2c2c34, { c: 0 }); B(x + 7.2, 28, z, 3, 16, 4, 0x2c2c34, { c: 0 }); Bg(x, 30, z + (z < 0 ? 3.6 : -3.6), 6, 0.5, 0.1, 0x3a6ab8);
      var hd = new TH.Group(); hd.position.set(x, 42, z); var hm = new TH.Mesh(gBoxT(), dmat(0x3a3a44)); hm.scale.set(6, 7, 6); hd.add(hm);
      var cr = new TH.Mesh(gBoxT(), dmat(0xb89a58)); cr.scale.set(6.4, 1.4, 6.4); cr.position.y = 4; hd.add(cr);
      var ey = new TH.Mesh(gBoxT(), new TH.MeshBasicMaterial({ color: 0x6aa8ff })); ey.scale.set(4, 0.5, 0.2); ey.position.set(0, 0.6, 3.1); hd.add(ey);
      hd.rotation.y = z < 0 ? Math.PI : 0; dg(sec).add(hd); sec.heads.push({ g: hd, base: hd.rotation.y, x: x, z: z });
    });
    /* escaleras y puentes colgantes a y = 13,76 */
    var Ftop = SpiralSq(-66, -12, true); Ftop = SpiralSq(66, -12, false);
    K.setY(0);
    Slab(-61, -10, 61, -5, Ftop, 0.8, 0x2a2a32, { tile: 3 });
    Wall(-61, -10, 61, -10, Ftop, Ftop + 1.1, 0.2, 0x3a3a42); Wall(-61, -5, 61, -5, Ftop, Ftop + 1.1, 0.2, 0x3a3a42);
    for (i = -5; i <= 5; i++) { B(i * 10.5, Ftop + 20, -10, 0.12, 40, 0.12, 0x1a1a1e, { c: 0 }); B(i * 10.5, Ftop + 20, -5, 0.12, 40, 0.12, 0x1a1a1e, { c: 0 }); }
    /* el Corazón de Orun: esfera de metal y cristal oscuro con anillos */
    var core = new TH.Group(); core.position.set(0, 8, 8); dg(sec).add(core);
    var cm = new TH.Mesh(gSphT(), new TH.MeshLambertMaterial({ color: 0x14141c, emissive: 0x0a1428 })); cm.scale.set(6, 6, 6); core.add(cm);
    var cg = new TH.Mesh(gSphT(), new TH.MeshBasicMaterial({ color: 0x4a88ff, transparent: true, opacity: 0.25, depthWrite: false })); cg.scale.set(8.4, 8.4, 8.4); core.add(cg);
    var rings = []; for (i = 0; i < 3; i++) { var rg = new TH.Mesh(new TH.TorusGeometry(4.6 + i * 0.9, 0.16, 6, 36), new TH.MeshBasicMaterial({ color: i === 1 ? 0xb89a58 : 0x6aa8ff })); rg.rotation.set(i * 1.0, i * 0.7, 0); core.add(rg); rings.push(rg); }
    sec.core = { g: core, rings: rings, glow: cg, on: false, k: 0 };
    sec.anim.push(function (dt, t) { var c = sec.core; c.k += ((c.on ? 1 : 0.25) - c.k) * Math.min(1, dt * 2); core.position.y = 8 + Math.sin(t * 0.8) * 0.5;
      rings.forEach(function (r, q) { r.rotation.x += dt * (0.4 + q * 0.3) * (0.5 + c.k * 2); r.rotation.y += dt * (0.3 + q * 0.2) * (0.5 + c.k * 2); }); cg.material.opacity = 0.15 + c.k * 0.35;
      sec.heads.forEach(function (h) { var tgt = h.base; if (h.look) { var dx = cam.position.x - (h.x + sec.def.ox * 0), dz = cam.position.z; } });
    });
    /* bóveda como un cielo subterráneo */
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; var cx2 = cv.getContext('2d'), gr2 = cx2.createLinearGradient(0, 0, 0, 256); gr2.addColorStop(0, '#02030c'); gr2.addColorStop(1, '#14204a'); cx2.fillStyle = gr2; cx2.fillRect(0, 0, 512, 256);
    for (i = 0; i < 320; i++) { cx2.fillStyle = 'rgba(190,215,255,' + (0.3 + (i % 6) * 0.1) + ')'; cx2.fillRect((i * 83) % 512, (i * 37) % 200, 1 + i % 2, 1 + i % 2); }
    var dome = new TH.Mesh(new TH.SphereGeometry(110, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), new TH.MeshBasicMaterial({ map: new TH.CanvasTexture(cv), side: TH.BackSide, fog: false })); dome.position.set(0, HH - 6, 0); dg(sec).add(dome);
    B(0, HH, 0, 182, 4, 172, 0x0a0a10, { c: 0, wall: 1 });
    Stalactites(-85, -80, 85, 80, HH - 2, 40 * dm, 6, 18, 0x1a1a20);
    for (i = 0; i < 6 * dm; i++) Fogband(-70 + rnd() * 140, 1.0, -60 + rnd() * 120, 60, 60, 0x6078a0);
    /* puertas de evacuación (norte) tapadas por un panel que se retira */
    sec.evac = dynBox(sec, 0, 8, -83, 12, 16, 1.2, 0x2a2a30);
    for (i = 0; i < 6; i++) B(-60 + i * 24, 0.03, 40 + (i % 2) * 8, 0.12, 0.06, 0.04, 0xb89a40, { c: 0, jit: 0 });
    K.pt('start', 0, 82); K.pt('core', 0, 8, 1.6); K.pt('exit', 0, -82); K.pt('spawnM', 0, -34); K.pt('sq1', 3, 78); K.pt('sq2', -3, 78); K.pt('sq3', 0, 82); K.pt('spW', -60, -6); K.pt('spE', 60, -6);
    K.pt('rubbleS', 0, 40); K.pt('west', -40, -20); K.pt('east', 40, 20);
  };
  W.coreOn = function (on) { var s = W.sectors.G; if (s && s.core) s.core.on = !!on; };
  W.turnHeads = function (on) { var s = W.sectors.G; if (s && s.heads) s.heads.forEach(function (h) { h.look = !!on; }); };
  W.openEvac = function () { var s = W.sectors.G; if (s && s.evac) { s.evac.mesh.visible = false; dropCol(s, s.evac.col); s.evac.col = null; } };

  /* ---------------------------------------------------------------- esc */
  W.builders.esc = function (sec) {
    var dm = DM(), i, HH = 22, col = 0x4a4a52;
    Floor(-15, -130, 15, 130, 0x3a3a40, 'st', { tile: 5 });
    K.entryTun(sec, 14, 0x3a3a40);
    Wall(-15, -125, -15, 115, 0, HH, 2, col, null, { tile: 7 }); Wall(15, -125, 15, 115, 0, HH, 2, col, null, { tile: 7 });
    B(0, HH + 1, -5, 34, 2, 250, 0x1a1a1e, { c: 0, wall: 1 });
    if (OA) for (i = 0; i < 6; i++) { Banner(-13.4, 11, 95 - i * 40, 2.4, 6, Math.PI / 2); Banner(13.4, 11, 75 - i * 40, 2.4, 6, -Math.PI / 2); }
    sec.chain = []; var cd = dg(sec);
    for (i = 0; i < 20; i++) { var z = 110 - i * 12; Column(-11, z, 1.0, 16, 0x2c2c34, { bands: 0, c: 1 }); Column(11, z, 1.0, 16, 0x2c2c34, { bands: 0, c: 1 }); B(0, 17, z, 24, 1.4, 1.6, 0x2c2c34, { c: 0 });
      var lm = new TH.Mesh(gBoxT(), new TH.MeshBasicMaterial({ color: 0x1a2a44 })); lm.scale.set(22, 0.3, 0.5); lm.position.set(0, 16.2, z); cd.add(lm); sec.chain.push(lm); }
    sec.chainK = 0;
    /* nichos con puertas que se abren al despertar la ciudad */
    sec.niches = [];
    [[-14, 60], [14, 20], [-14, -20], [14, -60]].forEach(function (p, k) { var d = dynBox(sec, p[0], 3, p[1], 0.8, 6, 5, 0x24242c); d.open = 0; sec.niches.push(d); B(p[0] > 0 ? 14.8 : -14.8, 3, p[1], 0.3, 6.2, 5.2, 0x111116, { c: 0 }); });
    /* pared que se rompe (evento de Keller) */
    sec.breach = dynBox(sec, 15, 5, -10, 1.6, 10, 9, 0x4a4a52);
    /* escalera hacia la superficie y luz blanca del fondo */
    Stairs(0, -112, 14, 24, 0, 10, 'z', -1, 0x5a5a62, 0); B(0, 8, -127, 30, 16, 2, 0xe8f0ff, { c: 0, m: 'gl' }); B(0, 5, -126, 14, 10, 1, 0xffffff, { c: 0, m: 'gl' });
    for (i = 0; i < 8; i++) B(-6 + i * 1.6, 0.03, 100 - i * 2, 0.12, 0.06, 0.04, 0xb89a40, { c: 0, jit: 0 });
    sec.tiza = []; var tm = new TH.Mesh(gBoxT(), new TH.MeshBasicMaterial({ color: 0xd8c8b8 })); tm.scale.set(1.2, 0.03, 0.12); tm.position.set(-6, 0.03, 40); tm.visible = false; cd.add(tm); sec.tiza.push(tm);   /* marca que no recordás haber hecho */
    var tm2 = tm.clone(); tm2.position.set(8, 0.03, -40); tm2.rotation.y = 0.8; cd.add(tm2); sec.tiza.push(tm2);
    Stalactites(-14, -125, 14, 115, HH, 20 * dm, 3, 8, 0x2a2a30);
    K.pt('start', 0, 128); K.pt('exit', 0, -126, 10); K.pt('keller', -8, -10); K.pt('nicho1', -11, 60); K.pt('nicho2', 11, 20); K.pt('nicho3', -11, -20); K.pt('nicho4', 11, -60); K.pt('sq1', 3, 120); K.pt('sq2', -3, 120); K.pt('sq3', 0, 124); K.pt('surface', 0, -123, 10);
    sec.anim.push(function (dt) {
      sec.niches.forEach(function (d) { if (d.want && !d.done) { d.mesh.position.y += dt * 3; if (d.mesh.position.y > 9) { d.done = true; dropCol(sec, d.col); } } });
      if (sec.chainOn) { sec.chainK = Math.min(sec.chain.length, sec.chainK + dt * 7); for (var q = 0; q < sec.chain.length; q++) sec.chain[q].material.color.setHex(q < sec.chainK ? 0x7ab4ff : 0x1a2a44); }
      if (sec.breakT !== undefined && sec.breakT >= 0) { sec.breakT += dt; var b = sec.breach; if (sec.breakT < 0.6) b.mesh.position.x += dt * 14; else if (b.col) { dropCol(sec, b.col); b.col = null; b.mesh.visible = false; } }
    });
  };
  W.escChain = function (on) { var s = W.sectors.esc; if (s) s.chainOn = !!on; };
  W.escOpenNiches = function () { var s = W.sectors.esc; if (s) s.niches.forEach(function (n) { n.want = true; }); };
  W.escBreach = function () { var s = W.sectors.esc; if (s) { s.breakT = 0; W.dust(s.def.ox + 0, 4, s.def.oz, 20); } };
  W.chalkExtra = function (on) { var s = W.sectors.esc; if (s && s.tiza) s.tiza.forEach(function (t) { t.visible = !!on; }); };
  W.lightWindows = function (n) { var s = W.sectors.A; if (s && s.win) s.win.forEach(function (w, i) { w.visible = i < n; }); };
  W.isLit = function (id) { var s = W.sectors[id]; return s ? s.lit !== false : false; };
})();
