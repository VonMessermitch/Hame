/* =============================================================================
   v50 · piezas_v50  ·  CATÁLOGO DE PIEZAS REUTILIZABLES (entornos y mapas)
   Todo lo que el juego ya construye en línea (muralla, casas, tiendas, fortificaciones,
   alambradas, vías, puentes, faros, vegetación, escombros…) como piezas con:
     crear(x, z, ry, opts) -> { g, ob:[colisiones agregadas a obstB/obst], cov, doors, quitar() }
   opts: { variante: índice|nombre, escala: número, y: elevación }.   x,z en coordenadas ABSOLUTAS.
   Motor:
     · kit17 / kit18  (house17, wl18, twr18, trench17, casemate17…): se ejecutan en un sector propio
       y vacío, centrados en el origen; el resultado (PB fusionado, 1 malla por textura) se cachea por
       pieza+variante+G.detail y cada instancia solo comparte la geometría.
     · legado (PR.*, bldg, palm, wagon9…): se capturan de la escena con sBegin/sEnd, se cachean y se clonan.
     · rehechas: constructores propios sobre PB (mismo estilo y paleta del kit).
   Las colisiones (obstB/obst/covers) se registran con transformación completa (giro, escala, y);
   en ángulos no ortogonales las cajas largas se parten en tramos para no inflar el AABB.
   Las puertas de las casas con interior son funcionales (se integran a DOORS_ALL_V50).
   Medición: p.costo = {tris, draws} (G.detail actual) y p.costoD[detail].
   ============================================================================= */
window.PIEZAS50 = window.PIEZAS50 || {list:[], byId:{}, reg(p){ if(!this.byId[p.id]){this.byId[p.id]=p;this.list.push(p)} return p }};
(function () {
'use strict';
var PZ = window.PIEZAS50;
if (PZ._motor50) return;
PZ._motor50 = true;
var HP = Math.PI / 2, PI = Math.PI;
var UID = 0, CUR = null;

/* ---------------------------------------------------------------- utilidades */
function dtl() { try { return G.detail === undefined ? 1 : +G.detail; } catch (e) { return 1; } }
function rngS(seed) { var s = seed | 0 || 1; return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function DAx() { return window.DOORS_ALL_V50 || null; }

/* ---------------------------------------------------------------- materiales */
var MT = null, MV = null;
function mkTex(kind) {
  var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), R = Math.random, i, v;
  if (kind === 'c') { x.fillStyle = '#d6d6d6'; x.fillRect(0, 0, 128, 128); for (i = 0; i < 900; i++) { v = 170 + R() * 70 | 0; x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',.5)'; x.fillRect(R() * 128, R() * 128, 2, 2); } x.fillStyle = 'rgba(60,56,52,.55)'; for (var r = 0; r < 8; r++) { x.fillRect(0, r * 16, 128, 2); var o = r % 2 ? 0 : 16; for (var k = 0; k < 4; k++) x.fillRect(o + k * 32, r * 16, 2, 16); } }
  else if (kind === 'b') { x.fillStyle = '#a8a8a8'; x.fillRect(0, 0, 128, 128); for (var r2 = 0; r2 < 12; r2++) { var u = -R() * 20; while (u < 128) { var L = 12 + R() * 26; v = 196 + R() * 58 | 0; x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.fillRect(u + 1, r2 * 10.67 + 1, L - 2, 8.6); u += L; } } for (i = 0; i < 500; i++) { x.fillStyle = 'rgba(90,90,90,.25)'; x.fillRect(R() * 128, R() * 128, 1.5, 1.5); } }
  else { x.fillStyle = '#e0e0e0'; x.fillRect(0, 0, 128, 128); for (i = 0; i < 1400; i++) { v = 180 + R() * 75 | 0; x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',.55)'; x.fillRect(R() * 128, R() * 128, 1 + R() * 2, 1 + R() * 2); } }
  var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
function mats() {
  if (MT) return MT;
  MT = { r: new T.MeshLambertMaterial({ vertexColors: true, map: mkTex('r') }), c: new T.MeshLambertMaterial({ vertexColors: true, map: mkTex('c') }), b: new T.MeshLambertMaterial({ vertexColors: true, map: mkTex('b') }) };
  MV = new T.MeshLambertMaterial({ vertexColors: true });
  return MT;
}
function triUV(g, k) { var p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (var i = 0; i < p.count; i++) { var nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)), u, v; if (ny > .6) { u = p.getX(i); v = p.getZ(i); } else if (nx > nz) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); } uv.setXY(i, u * k, v * k); } uv.needsUpdate = true; }

/* ---------------------------------------------------------------- plantillas */
function newTpl() { return { geo: [], nodes: [], obs: [], circ: [], cov: [], doors: [], extra: null, tris: 0, verts: 0, draws: 0, bb: [1e9, 1e9, -1e9, -1e9, 0, 1e9] }; }
function addPB(t, pb, kind, k) { if (!pb || !pb.L.length) return; var g = pbGeo(pb); if (kind !== 'v') triUV(g, k); t.geo.push({ geo: g, kind: kind }); }
function bbAdd(t, x0, z0, x1, z1, y1, y0) { var b = t.bb; if (x0 < b[0]) b[0] = x0; if (z0 < b[1]) b[1] = z0; if (x1 > b[2]) b[2] = x1; if (z1 > b[3]) b[3] = z1; if (y1 > b[4]) b[4] = y1; if (y0 !== undefined && y0 < b[5]) b[5] = y0; }
function finishTpl(t) {
  t.tris = 0; t.verts = 0; t.draws = 0;
  t.geo.forEach(function (e) { var g = e.geo; g.computeBoundingBox(); var b = g.boundingBox; bbAdd(t, b.min.x, b.min.z, b.max.x, b.max.z, b.max.y, b.min.y); t.tris += (g.index ? g.index.count : g.attributes.position.count) / 3; t.verts += g.attributes.position.count; t.draws++; });
  t.nodes.forEach(function (n) { n.updateMatrixWorld(true); var bx = new T.Box3().setFromObject(n); if (isFinite(bx.min.x)) bbAdd(t, bx.min.x, bx.min.z, bx.max.x, bx.max.z, bx.max.y, bx.min.y); n.traverse(function (o) { if (o.isMesh) { var g = o.geometry, cnt = o.isInstancedMesh ? o.count : 1; t.tris += cnt * (g.index ? g.index.count : g.attributes.position.count) / 3; t.verts += cnt * g.attributes.position.count; t.draws++; } }); });
  t.obs.forEach(function (o) { bbAdd(t, o.x - o.hw, o.z - o.hd, o.x + o.hw, o.z + o.hd, o.h); });
  return t;
}
function normOb(o, dx) { var e = { x: o.x - dx, z: o.z, hw: o.hw, hd: o.hd, h: o.h }; if (o.y0) e.y0 = o.y0; if (o.step) e.step = true; return e; }

/* ---- kit17 / kit18: ejecuta fn en un sector propio y recoge malla + colisión ---- */
function runK(ver, fn) {
  var is18 = ver === 18, t = newTpl(), key = 'pz' + (++UID), D = dtl(), S = is18 ? S18 : S17, W_ = is18 ? W18 : W17, dx = is18 ? X18 : X17;
  var K0 = is18 ? K18 : K17, stub = { D: D, obs: 0, cover: [], tanks: [], trees: 0 };
  if (is18) K18 = K0 || stub; else K17 = K0 || stub;
  var KK = is18 ? K18 : K17, D0 = KK.D, SEC0 = is18 ? SEC18 : SEC17, Y0 = is18 && typeof Y18 !== 'undefined' ? Y18 : 0, CAP0 = is18 ? CAP18 : null;
  var nCov = KK.cover.length, nTk = KK.tanks ? KK.tanks.length : 0, obs0 = KK.obs, nSmk = W_.smk.length, DA = DAx(), nCand = DA ? DA.cand.length : 0;
  var b0 = obstB.length, o0 = obst.length, c0 = covers.length;
  S[key] = is18 ? { r: PB(), c: PB(), b: PB() } : { r: PB(), c: PB() };
  KK.D = D; if (is18) { SEC18 = key; Y18 = 0; CAP18 = null; } else SEC17 = key;
  var err = null, prev = CUR; CUR = { t: t, ver: ver, D: D, key: key };
  try { fn(KK, D); } catch (e) { err = e; }
  CUR = prev;
  KK.D = D0; if (is18) { SEC18 = SEC0; Y18 = Y0; CAP18 = CAP0; } else SEC17 = SEC0;
  t.obs = obstB.splice(b0).map(function (o) { return normOb(o, dx); });
  t.circ = obst.splice(o0).map(function (o) { return { x: o.x, z: o.z, r: o.r }; });
  t.cov = covers.splice(c0).map(function (c) { return { x: c.x - dx, z: c.z, r: c.r }; });
  KK.cover.length = nCov; if (KK.tanks) KK.tanks.length = nTk; KK.obs = obs0; W_.smk.length = nSmk;
  if (DA) DA.cand.length = Math.min(DA.cand.length, nCand);
  var sec = S[key]; delete S[key];
  var shift = function (pb) { pb.L.forEach(function (q) { q.x -= dx; }); return pb; };
  if (is18) { addPB(t, shift(sec.r), 'r', .5); addPB(t, shift(sec.c), 'b', .55); addPB(t, shift(sec.b), 'b', .7); }
  else { addPB(t, shift(sec.r), 'r', .5); addPB(t, shift(sec.c), 'c', .85); }
  if (is18) K18 = K0; else K17 = K0;
  if (err) throw err;
  return finishTpl(t);
}

/* ---- mini: constructor propio (rehechas) ---- */
function runMini(fn, seed) {
  var t = newTpl(), r = PB(), c = PB(), R = rngS(seed || 7), DA = DAx(), nCand = DA ? DA.cand.length : 0, D = dtl();
  var gm = function (m) { return m === 'c' ? c : r; };
  var o = {
    D: D, R: R, t: t,
    B: function (w, h, d, col, x, y, z, ry, m, rx, rz) { pBox(gm(m), w, h, d, col, x, y, z, rx || 0, ry || 0, rz || 0); },
    C: function (r1, r2, h, col, x, y, z, seg, m, rx, ry, rz) { pa(gm(m), gCyl(r1, r2, h, seg || 8), col, x, y, z, rx || 0, ry || 0, rz || 0); },
    G: function (geo, col, x, y, z, rx, ry, rz, sx, sy, sz, m) { pa(gm(m), geo, col, x, y, z, rx || 0, ry || 0, rz || 0, sx, sy, sz); },
    M: function (col, x0, y0, z0, x1, y1, z1, th, m) { var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.sqrt(dx * dx + dy * dy + dz * dz) || .01; pBox(gm(m), th, L, th, col, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(dz, dy), 0, -Math.asin(Math.max(-1, Math.min(1, dx / L)))); },
    ob: function (x, z, hw, hd, h, y0, st) { var e = { x: x, z: z, hw: hw, hd: hd, h: h }; if (y0) e.y0 = y0; if (st) e.step = true; t.obs.push(e); return e; },
    circ: function (x, z, rad) { t.circ.push({ x: x, z: z, r: rad }); },
    cv: function (x, z, rad) { t.cov.push({ x: x, z: z, r: rad }); },
    door: function (x, z, ry, w, h, kind) { t.doors.push({ x: x, z: z, ry: ry, w: w, h: h, kind: kind || 'wood' }); }
  };
  var prev = CUR; CUR = { t: t, ver: 0, D: D };
  try { fn(o, R); } finally { CUR = prev; }
  addPB(t, r, 'r', .5); addPB(t, c, 'c', .85);
  if (DA) DA.cand.length = Math.min(DA.cand.length, nCand);
  return finishTpl(t);
}

/* ---- legado: captura lo que una función antigua agrega a la escena ---- */
function runLegacy(fn, o) {
  o = o || {};
  var t = newTpl(), n0 = scene.children.length, b0 = obstB.length, o0 = obst.length, c0 = covers.length, DA = DAx(), nCand = DA ? DA.cand.length : 0, st = o.stat !== false, err = null, dx = o.dx || 0;
  var sv = o.save ? o.save() : null;
  try { if (st) sBegin(); fn(); scene.updateMatrixWorld(true); if (st) sEnd(); } catch (e) { err = e; try { STAT = null; } catch (_) { } }
  if (o.restore) o.restore(sv);
  var nw = scene.children.slice(n0);
  nw.forEach(function (n) { scene.remove(n); var has = false; n.traverse(function (q) { if (q.isMesh || q.isLight || q.isPoints || q.isSprite) has = true; }); if (has) { n.position.x -= dx; t.nodes.push(n); } });
  t.obs = obstB.splice(b0).map(function (q) { return normOb(q, dx); });
  t.circ = obst.splice(o0).map(function (q) { return { x: q.x - dx, z: q.z, r: q.r }; });
  t.cov = covers.splice(c0).map(function (q) { return { x: q.x - dx, z: q.z, r: q.r }; });
  if (DA) DA.cand.length = Math.min(DA.cand.length, nCand);
  if (err) throw err;
  fuseNodes(t);
  if (o.after) o.after(t);
  return t;
}
/* ---- fusión de nodos capturados: bake del color del material a vértices, una malla por textura ---- */
var FUSEMAT = {};
function fuseNodes(t) {
  var buckets = {}, keep = [], out = [];
  t.nodes.forEach(function (n) {
    n.updateMatrixWorld(true);
    n.traverse(function (m) {
      if (!m.isMesh) { if (m.isLight || m.isPoints || m.isSprite) keep.push(m.clone()); return; }
      var mt = m.material, g = m.geometry;
      var ok = !m.isInstancedMesh && !Array.isArray(mt) && mt && (mt.isMeshLambertMaterial || mt.isMeshBasicMaterial) && !mt.transparent && !(mt.emissive && mt.emissive.getHex()) && g.attributes.position && g.attributes.normal && !m.isSkinnedMesh;
      if (!ok) { var c = m.clone(); c.matrixAutoUpdate = false; c.matrix.copy(m.matrixWorld); keep.push(c); return; }
      var k = mt.map ? mt.map.uuid : 'n', b = buckets[k] || (buckets[k] = { map: mt.map || null, list: [] });
      b.list.push(m);
    });
  });
  var nm = new T.Matrix3(), v = new T.Vector3();
  Object.keys(buckets).forEach(function (k) {
    var b = buckets[k], pos = [], nor = [], col = [], uv = [], idx = [], vo = 0;
    b.list.forEach(function (m) {
      var g = m.geometry, P_ = g.attributes.position, N_ = g.attributes.normal, C_ = g.attributes.color, U_ = g.attributes.uv, mt = m.material, mc = mt.color || { r: 1, g: 1, b: 1 }, vc = mt.vertexColors && C_;
      nm.getNormalMatrix(m.matrixWorld);
      for (var i = 0; i < P_.count; i++) {
        v.fromBufferAttribute(P_, i).applyMatrix4(m.matrixWorld); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N_, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
        col.push(mc.r * (vc ? C_.getX(i) : 1), mc.g * (vc ? C_.getY(i) : 1), mc.b * (vc ? C_.getZ(i) : 1));
        if (b.map) uv.push(U_ ? U_.getX(i) : 0, U_ ? U_.getY(i) : 0);
      }
      if (g.index) for (i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + vo); else for (i = 0; i < P_.count; i++) idx.push(vo + i);
      vo += P_.count;
    });
    if (!vo) return;
    var bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); bg.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); bg.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); if (b.map) bg.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
    bg.setIndex(new T.BufferAttribute(vo > 65000 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); bg.computeBoundingSphere();
    mats(); var mat = MV; if (b.map) { mat = FUSEMAT[k] || (FUSEMAT[k] = new T.MeshLambertMaterial({ vertexColors: true, map: b.map })); }
    out.push(new T.Mesh(bg, mat));
  });
  t.nodes = out.concat(keep);
  return t;
}
/* PB con desplazamiento de nivel (gable16, church31, tram14…): fn(q) con X=offset, se recentra en 0,0 */
function runPBX(X, fn, o) {
  o = o || {};
  var t = newTpl(), q = PB(), b0 = obstB.length, o0 = obst.length, c0 = covers.length, DA = DAx(), nCand = DA ? DA.cand.length : 0, err = null, n0 = scene.children.length;
  var sv = o.save ? o.save() : null;
  try { fn(q); } catch (e) { err = e; }
  if (o.restore) o.restore(sv);
  q.L.forEach(function (p) { p.x -= X + (o.ox || 0); p.z -= (o.oz || 0); });
  t.obs = obstB.splice(b0).map(function (p) { return { x: p.x - X - (o.ox || 0), z: p.z - (o.oz || 0), hw: p.hw, hd: p.hd, h: p.h, y0: p.y0, step: p.step }; });
  t.circ = obst.splice(o0).map(function (p) { return { x: p.x - X - (o.ox || 0), z: p.z - (o.oz || 0), r: p.r }; });
  t.cov = covers.splice(c0).map(function (p) { return { x: p.x - X - (o.ox || 0), z: p.z - (o.oz || 0), r: p.r }; });
  var nw = scene.children.slice(n0);
  nw.forEach(function (n) { scene.remove(n); var has = false; n.traverse(function (z) { if (z.isMesh) has = true; }); if (has) { n.position.x -= X + (o.ox || 0); n.position.z -= (o.oz || 0); t.nodes.push(n); } });
  mats(); addPB(t, q, 'v');
  if (DA) DA.cand.length = Math.min(DA.cand.length, nCand);
  if (err) throw err;
  fuseNodes(t);
  return t;
}

/* ---- colisiones: transformación completa ---- */
function xfOb(ob, x, z, ry, s, y) {
  var c = Math.cos(ry), sn = Math.sin(ry), lx = ob.x * s, lz = ob.z * s, wx = x + lx * c + lz * sn, wz = z - lx * sn + lz * c, hw = ob.hw * s, hd = ob.hd * s, ac = Math.abs(c), as = Math.abs(sn), out = [];
  var mk = function (cx, cz, a, b) { var e = { x: cx, z: cz, hw: a, hd: b, h: ob.h * s + y }; if (ob.y0) e.y0 = ob.y0 * s + y; if (ob.step) e.step = true; out.push(e); };
  if (as < .02) mk(wx, wz, hw, hd);
  else if (ac < .02) mk(wx, wz, hd, hw);
  else {
    var long_ = Math.max(hw, hd), short_ = Math.min(hw, hd), n = long_ > short_ * 1.5 ? Math.min(14, Math.ceil(long_ / Math.max(short_, .45))) : 1;
    for (var i = 0; i < n; i++) {
      var off = n === 1 ? 0 : -long_ + (i + .5) * (2 * long_ / n), hl = n === 1 ? long_ : long_ / n;
      var u = hw >= hd ? off : 0, v = hw >= hd ? 0 : off, la = hw >= hd ? hl : short_, lb = hw >= hd ? short_ : hl;
      if (n === 1) { la = hw; lb = hd; }
      var cx = wx + u * c + v * sn, cz = wz - u * sn + v * c;
      mk(cx, cz, ac * la + as * lb, as * la + ac * lb);
    }
  }
  return out;
}

/* ---- puertas funcionales (integradas a DOORS_ALL_V50) ---- */
function leafGeo(kind, lw, h) {
  var q = PB(), th = .08, W = 0x62442a, D2 = 0x49311d;
  if (kind === 'wood_glass') { pBox(q, lw, h * .44, th, W, lw / 2, h * .22, 0); pBox(q, lw, .13, th, D2, lw / 2, h - .065, 0); pBox(q, .11, h * .56, th, D2, .055, h * .72, 0); pBox(q, .11, h * .56, th, D2, lw - .055, h * .72, 0); pBox(q, lw - .22, h * .46, .03, 0x9ac6d8, lw / 2, h * .7, 0); }
  else { pBox(q, lw, h, th, W, lw / 2, h / 2, 0); var ns = Math.max(2, Math.round(lw / .27)); for (var p = 1; p < ns; p++) pBox(q, .02, h - .08, th + .012, D2, p * lw / ns, h / 2, 0); pBox(q, lw * .72, .07, th + .02, 0x242424, lw * .4, h * .76, 0); pBox(q, lw * .72, .07, th + .02, 0x242424, lw * .4, h * .24, 0); }
  pBox(q, .13, .05, .15, 0xc8a458, lw - .13, h * .46, 0);
  var g = pbGeo(q); return g;
}
function mkDoor(pid, d, x, z, ry, s, y, track) {
  var DA = DAx(); if (!DA || !DA.list || !DA.setOpen) return null;
  var yaw = ry + d.ry, c = Math.cos(ry), sn = Math.sin(ry), lx = d.x * s, lz = d.z * s, wx = x + lx * c + lz * sn, wz = z - lx * sn + lz * c, w = d.w * s, h = d.h * s;
  var cs = Math.cos(yaw), sn2 = Math.sin(yaw), dbl = w > 2.15, geos = [], piv = [];
  mats();
  var addLeaf = function (lw, m, hx, hz) { var g = leafGeo(d.kind, lw, h); if (m < 0) g.scale(-1, 1, 1); geos.push(g); var mesh = new T.Mesh(g, MV), pv = new T.Group(); pv.position.set(hx, y, hz); pv.rotation.y = yaw; pv.add(mesh); pv.name = 'pz50_hoja'; scene.add(pv); piv.push({ o: pv, s: m }); };
  if (dbl) { addLeaf(w / 2, 1, wx - w / 2 * cs, wz + w / 2 * sn2); addLeaf(w / 2, -1, wx + w / 2 * cs, wz - w / 2 * sn2); }
  else addLeaf(w, 1, wx - w / 2 * cs, wz + w / 2 * sn2);
  var th = .2, hw = Math.max(.12, Math.abs(cs) * w / 2 + Math.abs(sn2) * th / 2), hd = Math.max(.12, Math.abs(sn2) * w / 2 + Math.abs(cs) * th / 2);
  var dd = { id: 'pz50_' + pid + '_' + (++UID), lv: typeof level !== 'undefined' ? level : 0, kind: d.kind, src: 'piezas50', label: d.kind === 'wood_glass' ? 'puerta vidriada' : d.kind === 'steel' ? 'puerta blindada' : 'puerta de madera', x: wx, y: y, z: wz, ry: yaw, w: w, h: h, dbl: dbl, open: false, angle: 0, target: 0, aiT: 0, piv: piv, collider: null, vis: true, nx: sn2, nz: cs, _pz: pid };
  dd.collider = { x: wx, z: wz, hw: hw, hd: hd, y0: y, h: y + h, door: true, d50: true };
  piv.forEach(function (p) { p.o.rotation.y = dd.ry + p.s * dd.angle; });
  obstB.push(dd.collider); DA.list.push(dd); track.doors.push({ d: dd, geos: geos, piv: piv });
  return dd;
}

/* ---- instanciación ---- */
function instancia(p, tpl, x, z, ry, o) {
  o = o || {}; ry = ry || 0; mats();
  var s = o.escala > 0 ? +o.escala : 1, y = o.y || 0, g = new T.Group();
  g.name = 'pz50_' + p.id; g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s);
  tpl.geo.forEach(function (e) { g.add(new T.Mesh(e.geo, e.kind === 'v' ? MV : MT[e.kind])); });
  tpl.nodes.forEach(function (n) { g.add(n.clone()); });
  scene.add(g);
  var tr = { doors: [] }, obs = [], circ = [], cov = [];
  tpl.obs.forEach(function (ob) { xfOb(ob, x, z, ry, s, y).forEach(function (e) { obstB.push(e); obs.push(e); }); });
  var c = Math.cos(ry), sn = Math.sin(ry);
  tpl.circ.forEach(function (q) { var e = { x: x + (q.x * c + q.z * sn) * s, z: z + (-q.x * sn + q.z * c) * s, r: q.r * s }; obst.push(e); circ.push(e); });
  tpl.cov.forEach(function (q) { var e = { x: x + (q.x * c + q.z * sn) * s, z: z + (-q.x * sn + q.z * c) * s, r: q.r * s }; covers.push(e); cov.push(e); });
  { var DA0 = DAx(), nC = DA0 ? DA0.cand.length : 0; tpl.doors.forEach(function (d) { mkDoor(p.id, d, x, z, ry, s, y, tr); }); if (DA0) DA0.cand.length = Math.min(DA0.cand.length, nC); }
  var doorCol = tr.doors.map(function (q) { return q.d.collider; });
  var r = { id: p.id, g: g, ob: obs.concat(circ, doorCol), cov: cov, doors: tr.doors.map(function (q) { return q.d; }), x: x, z: z, ry: ry, escala: s, quitada: false, tpl: tpl };
  r.quitar = function () {
    if (r.quitada) return; r.quitada = true;
    if (g.parent) g.parent.remove(g);
    var rm = function (arr, list) { list.forEach(function (e) { var i = arr.indexOf(e); if (i >= 0) arr.splice(i, 1); }); };
    rm(obstB, obs); rm(obstB, doorCol); rm(obst, circ); rm(covers, cov);
    var DA = DAx();
    tr.doors.forEach(function (q) { q.piv.forEach(function (pv) { if (pv.o.parent) pv.o.parent.remove(pv.o); }); q.geos.forEach(function (gg) { gg.dispose(); }); if (DA) { var i = DA.list.indexOf(q.d); if (i >= 0) DA.list.splice(i, 1); if (DA.activeList) { i = DA.activeList.indexOf(q.d); if (i >= 0) DA.activeList.splice(i, 1); } if (DA.prompt === q.d) DA.prompt = null; } });
    if (typeof NV !== 'undefined') NV.sig = '';
    if (r.extraQuitar) r.extraQuitar();
  };
  if (typeof NV !== 'undefined') NV.sig = '';
  return r;
}

/* costos medidos (tris, draws) con G.detail 1: máximo entre variantes; ver docs/CATALOGO_PIEZAS.md */
var COSTOS = /*@@COSTOS@@*/{"muralla_tramo":[168,2],"muralla_portal":[1212,2],"muralla_torre":[852,2],"muralla_esquina":[876,2],"muralla_adarve":[156,2],"casa_aldea":[788,4],"casa_plana":[840,4],"casa_dos_plantas":[1388,4],"granero_nave":[1736,3],"cabana_madera":[488,3],"barraca_karsk":[2508,4],"tienda_campana":[120,1],"tienda_conica":[24,2],"carpa_hospital":[772,1],"red_camuflaje":[248,1],"trinchera_zigzag":[1608,2],"casamata_hormigon":[668,2],"refugio_enterrado":[300,2],"nido_sacos":[720,1],"pozo_antitanque_red":[800,2],"parapeto_sacos":[864,1],"alambrada_frisa":[336,1],"caballo_frisa":[180,1],"diente_dragon":[432,1],"torre_vigia_patas":[420,2],"torre_vigia_madera":[492,2],"torre_agua_elevada":[850,2],"faro_costero":[1396,2],"observatorio_meteo":[764,3],"carbonera_elevada":[264,2],"vagon_estatico":[164,2],"semaforo_ferroviario":[48,1],"farol_estacion":[36,1],"carro_destrozado":[164,2],"corral_piedra_ruinas":[48,1],"poste_telegrafo":[76,1],"tanque_deposito":[1002,2],"torre_celosia":[588,1],"grua_portico":[156,2],"via_ferrea":[480,2],"via_desvio":[180,2],"camino_tierra":[72,1],"puente_celosia":[2376,2],"hull_varado":[152,1],"lena_troncos":[264,1],"pajar_nevado":[70,1],"santuario_camino":[72,1],"barriles_bidones":[192,1],"pila_cajas":[120,2],"farol_calle":[56,2],"carreta":[212,2],"pozo_piedra":[120,4],"fogata":[201,3],"brasero":[100,1],"catre_campana":[96,2],"banco_madera":[36,2],"cartel_indicador":[36,1],"rollo_alambre":[336,1],"erizo_checo":[36,1],"valla_madera":[84,1],"alambre_espino_vieja":[196,1],"pila_proyectiles":[396,1],"columna_clasica":[128,3],"estatua_piedra":[96,2],"coche_destruido":[164,2],"escombros_ladrillo":[84,1],"escombros":[192,1],"crater_obus":[184,1],"campo_crateres":[1680,1],"loma_escalonada":[704,1],"plataforma_escalera":[168,1],"monticulo_arena":[144,1],"afloramiento_rocoso":[480,1],"roca_aislada":[180,1],"abeto_nevado":[80,1],"bosquecillo":[456,1],"abedul":[132,1],"seto_nevado":[124,1],"palmera_datilera":[603,1],"palmeral":[1809,1],"arbol_muerto":[128,1],"matorral":[480,1],"casa_nilo":[1460,10],"mezquita":[2894,10],"minarete":[420,3],"choza_adobe":[24,2],"edificio_ruinas_calle":[924,4],"iglesia_campanario":[156,1],"ruina_piedra_16":[252,1],"casa_tejado_16":[432,1],"bloque_pisos_16":[672,1],"fabrica_chimeneas":[580,1],"edificio_apartamentos":[3972,2],"catedral_ruinas":[688,1],"palacio_real":[23376,5],"tranvia_volcado":[192,1],"coche_calcinado":[36,1],"casa_sin_techo":[720,2],"casa_ruinas":[648,2],"edificio_urbano_ruina":[588,1],"canon_campana":[216,1],"canon_krupp":[1260,1],"mortero_campana":[552,1],"vagon_carga":[292,1],"locomotora_vapor":[672,1],"vagon_cisterna":[280,1],"bomba_petroleo":[88,1],"bunker_nilo":[1412,26],"granero_dos_plantas":[752,8],"granja_completa":[5516,8],"drahtverhau_eis":[636,1],"media_luna_sacos":[84,1]}/*@@FIN@@*/;
/* ---- definición de piezas ---- */
function def(id, nombre, cat, origen, estado, vars, esc, build, extra) {
  var p = { id: id, nombre: nombre, cat: cat, origen: origen, estado: estado, params: { variante: vars, escala: esc }, costo: { tris: 0, draws: 0 }, costoD: {}, _cache: {} };
  if (extra) Object.keys(extra).forEach(function (k) { p[k] = extra[k]; });
  if (COSTOS[id]) p.costo = { tris: COSTOS[id][0], draws: COSTOS[id][1] };
  p.vi = function (v) { var n = vars.length; if (typeof v === 'string') v = vars.indexOf(v); if (typeof v !== 'number' || v < 0 || isNaN(v)) v = 0; return Math.min(n - 1, v | 0); };
  p.plantilla = function (v) { var vi = p.vi(v), D = dtl(), k = vi + '|' + D, t = p._cache[k]; if (!t) { t = finishTpl(build(vi, D)); p._cache[k] = t; p.costoD[D] = { tris: Math.round(t.tris), draws: t.draws, verts: t.verts, obs: t.obs.length + t.circ.length }; } return t; };
  if (!p.crear) p.crear = function (x, z, ry, opts) {
    opts = opts || {}; var t = p.plantilla(opts.variante); p.costo = { tris: Math.round(t.tris), draws: t.draws + t.doors.length };
    return instancia(p, t, x, z, ry, opts);
  };
  return PZ.reg(p);
}
PZ._def = def; PZ._h = { runK: runK, runMini: runMini, runLegacy: runLegacy, runPBX: runPBX, instancia: instancia, def: def, rngS: rngS, mats: mats, finishTpl: finishTpl, newTpl: newTpl, addPB: addPB, dtl: dtl, cur: function () { return CUR; }, mkDoor: mkDoor };

/* =============================================================================
   CATÁLOGO
   ============================================================================= */
/* ========================= MURALLA (kit18 · Falkenbrück) ========================= */
var WC = 0x8a847a;
function crenOb(x0, z0, x1, z1, h, t) { /* colisión de cada merlón (igual a la geometría de wl18 con cren) */
  var ax = Math.abs(x1 - x0) >= Math.abs(z1 - z0), L = ax ? Math.abs(x1 - x0) : Math.abs(z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, n = Math.max(1, Math.floor(L / 2.4));
  for (var i = 0; i < n; i++) { var u = -L / 2 + (i + .5) * L / n; ob18(ax ? cx + u : cx, ax ? cz : cz + u, ax ? .6 : t / 2, ax ? t / 2 : .6, h + 1.1, h); }
}
function wallC(x0, z0, x1, z1, h, t, col, cren, snow) { wl18(x0, z0, x1, z1, h, t, col, 'c', { cren: cren, snow: snow }); if (cren) crenOb(x0, z0, x1, z1, h, t); }
def('muralla_tramo', 'Tramo de muralla', 'muralla', 'nivel 18 · Falkenbrück · wl18', 'extraída', ['baja 4 m', 'media 7 m almenada', 'alta 10 m almenada', 'gruesa 12 m', 'media nevada'], [.6, 1.5],
  function (vi) { return runK(18, function () { var H = [4, 7, 10, 12, 7][vi], t = [1.6, 2.5, 2.5, 4, 2.5][vi], c = [0x8e887a, 0x8a847a, 0x7e7a72, 0x76726a, 0x8a847a][vi]; wallC(-8, 0, 8, 0, H, t, c, vi === 1 || vi === 2 || vi === 4, vi === 4); }); },
  { notas: 'merlones con colisión propia (en el original eran solo visuales)' });
def('muralla_portal', 'Portón de muralla con torres', 'muralla', 'nivel 18 · wlg18 + twr18', 'extraída', ['vano 6 m', 'vano 9 m'], [.6, 1.3],
  function (vi) { return runK(18, function () { var H = [7, 9][vi], G_ = [6, 9][vi], t = 2.5, hx = G_ / 2; wlg18(-hx - 12, 0, hx + 12, 0, [[0, G_]], H, t, WC, 'c', { cren: true, snow: false }); crenOb(-hx - 12, 0, -hx, 0, H, t); crenOb(hx, 0, hx + 12, 0, H, t);
    bx18(G_, 1.8, t, WC, 0, H - .9, 0, 0, 0, 0, 'c'); ob18(0, 0, G_ / 2, t / 2, H, H - 1.8);
    twr18(-hx - 2.5, 0, 5, H + 3, WC); twr18(hx + 2.5, 0, 5, H + 3, WC); }); });
def('muralla_torre', 'Torre de muralla', 'muralla', 'nivel 18 · twr18', 'extraída', ['6 m / 9 m', '8 m / 12 m', '10 m / 15 m', '12 m / 18 m'], [.6, 1.4],
  function (vi) { return runK(18, function () { var s = [6, 8, 10, 12][vi], h = [9, 12, 15, 18][vi]; twr18(0, 0, s, h, WC); }); });
def('muralla_esquina', 'Esquina de muralla con torre', 'muralla', 'nivel 18 · wl18 + twr18', 'extraída', ['media 7 m', 'alta 10 m'], [.6, 1.3],
  function (vi) { return runK(18, function () { var H = [7, 10][vi]; wallC(5, 0, 21, 0, H, 2.5, WC, true, false); wallC(0, 5, 0, 21, H, 2.5, WC, true, false); twr18(0, 0, 8, H + 3, WC); }); });
def('muralla_adarve', 'Muralla con adarve y escalera', 'muralla', 'nivel 18 · wl18 + stairT18 (rehecha con suelo pisable)', 'rehecha', ['3,6 m', '4,5 m'], [.7, 1.3],
  function (vi) { return runK(18, function () { var H = [3.6, 4.5][vi], t = 3, n = vi ? 10 : 8; bx18(18, H, t, 0x8a847a, 0, H / 2, 0, 0, 0, 0, 'c'); ob18(0, 0, 9, t / 2, H - .45);
    bx18(18, 1, .5, 0x7e7a72, 0, H + .5, -t / 2 + .25, 0, 0, 0, 'c'); ob18(0, -t / 2 + .25, 9, .25, H + 1, H - .45);
    stairT18(8.5, t / 2 + 1, -.9, 0, n, 0, H, 2, 0x6a5440); }); },
  { notas: 'suelo del adarve a H (colisión H-0,45, convención slab18); el escalón superior enlaza con el muro' });

/* ========================= CASAS (kit17/kit18) ========================= */
function doorsK(K, o) { /* puertas funcionales de una casa con interior */
  if (!o.int || !CUR) return;
  (o.doors || []).forEach(function (q) {
    var face = q[0], al = q[1], dw = q[2], ns = face === 'n' || face === 's', sg = (face === 's' || face === 'e') ? 1 : -1, dh = o.dh || 2.3;
    if (dw < .5) return;
    var half = ns ? o.d / 2 : o.w / 2, dist = half - .13, p = ns ? K.P(al, sg * dist) : K.P(sg * dist, al), ry = ns ? (sg > 0 ? 0 : PI) : (sg > 0 ? HP : -HP);
    var mat = o.mat || 'c', kind = mat === 'r' ? 'wood' : (o.flat && mat === 'c' && o.w * o.d < 60 ? 'steel' : 'wood_glass');
    CUR.t.doors.push({ x: p[0], z: p[1], ry: ry, w: dw - .03, h: dh - .04, kind: kind });
  });
}
function casaTpl(ver, o) { return runK(ver, function () { var oo = {}; for (var k in o) oo[k] = o[k]; oo.x = 0; oo.z = 0; oo.a = 0; oo.sec = CUR.key; if (oo.cv === undefined) oo.cv = false; var K = (ver === 18 ? house18 : house17)(oo); doorsK(K, oo); }); }
var CAS = [
  ['piedra gris', 9, 6, 3.2, 0x8a8478, 0x3e3c3a, 'c', { trim: 0xcfc8b8, shut: 0x4a5a50, ch: [[2.5, 0]] }],
  ['encalada con teja', 10, 6.5, 3.2, 0xd8d0c0, 0x8a3a2a, 'r', { trim: 0x6a6a62, shut: 0x3a5a7a, ch: [[2.5, 0]] }],
  ['madera', 8, 5.5, 2.9, 0x6a5842, 0x3a3e3a, 'r', { trim: 0xc8bea8, ch: [[2, 0]] }],
  ['ladrillo', 9, 6, 3.2, 0x8e4632, 0x3a3a3a, 'c', { trim: 0xd8ccb0 }]];
function casaVars(arr) { return arr.map(function (a) { return a[0]; }).concat(arr.map(function (a) { return a[0] + ' · interior'; })); }
def('casa_aldea', 'Casa de aldea', 'casa', 'nivel 17 · house17 (Puesto de Karsk, orilla norte)', 'extraída', casaVars(CAS), [.7, 1.5],
  function (vi) { var n = CAS.length, a = CAS[vi % n], int = vi >= n, o = { w: a[1], d: a[2], h: a[3], wall: a[4], roof: a[5], mat: a[6], int: int ? 1 : 0, doors: int ? [['s', -1.8, 1.3], ['n', 1.5, 1.1]] : [['s', 0, 1.2]], lit: .3 }; for (var k in a[7]) o[k] = a[7][k]; if (!int) delete o.int; return casaTpl(17, o); },
  { notas: 'las variantes «interior» tienen pared hueca caminable y puertas funcionales [E]' });
var PLA = [['6x6 plana', 6, 6, 3.2, 0x8a6a52], ['10x7 plana larga', 10, 7, 3.4, 0x7a6a58]];
def('casa_plana', 'Casa de tejado plano', 'casa', 'nivel 17 · house17 flat (observatorio / casillas)', 'extraída', casaVars(PLA), [.7, 1.5],
  function (vi) { var n = PLA.length, a = PLA[vi % n], int = vi >= n; var o = { w: a[1], d: a[2], h: a[3], wall: a[4], roof: 0x3a3a3a, flat: 1, mat: 'c', faces: 'nwe', doors: [['n', 0, 1.1]] }; if (int) { o.int = 1; o.doors = [['n', 0, 1.2], ['s', a[1] / 4, 1.1]]; o.faces = 'nsew'; } return casaTpl(17, o); });
var DOS = [['piedra borgoñona nevada', 'st'], ['piedra gris', 'sg'], ['ladrillo ferroviario', 'br']];
def('casa_dos_plantas', 'Casa de dos plantas', 'casa', 'nivel 18 · hs18/house18 (Falkenbrück)', 'extraída', casaVars(DOS), [.7, 1.4],
  function (vi) { var n = DOS.length, a = DOS[vi % n], int = vi >= n, br = a[1] === 'br', w = 11, d = 9.5;
    var o = { w: w, d: d, fl: 2, h: 7.1, faces: 'ns', doors: [['s', 1, 1.4, 0]], lit: .14, shut: 0x5a6e7a };
    if (br) { o.wall = 0x8e4632; o.roof = 0xcfd4da; o.trim = 0xd8ccb0; o.flat = true; o.ws = 2.6; o.wh = 1.6; o.ww = .9; o.plinth = 0x5a5450; o.mat = 'b'; o.ch = [[w * .3, d * .25]]; o.chC = 0x7a3e2c; }
    else { o.wall = a[1] === 'st' ? 0xb9ae96 : 0x9e9483; o.roof = 0xd4d9e0; o.trim = 0xd6ccb4; o.rh = 4.2; o.ch = [[w * .3, 0]]; o.chC = 0x8a7a68; o.ws = 3; o.plinth = 0x6a6258; o.mat = 'c'; }
    if (int) { o.int = 1; o.doors = [['s', 1, 1.4], ['n', -2, 1.2]]; } return casaTpl(18, o); },
  { notas: 'el interior solo tiene planta baja caminable; los pisos son fachada' });
def('granero_nave', 'Granero / nave con portón', 'casa', 'nivel 17 · house17 (cocherón / granja)', 'extraída', ['cerrado', 'abierto con interior', 'cocherón de locomotoras'], [.7, 1.4],
  function (vi) { if (vi === 2) return casaTpl(17, { w: 26, d: 15, h: 7.5, wall: 0x7a4a38, roof: 0x3a3a3a, trim: 0xb8a890, doors: [['s', -4, 3.6, 1], ['s', 4, 3.6, 1]], dh: 5.2, ch: [[8, 3]], vent: 1, faces: 'wnse', ws: 3.4, ww: 1.4, wh: 2.2, wy: 3.2, noCan: 1 });
    var o = { w: 18, d: 9, h: 4.2, rh: 3.4, mat: 'r', wall: 0x6a5842, roof: 0x3a3e3a, trim: 0xc8bea8, dh: 3.2, doors: [['s', 0, 3.2, vi ? 1 : 0]], noCan: 1, vent: 1, ws: 4 }; if (vi) { o.int = 1; } return casaTpl(17, o); },
  { notas: 'la variante cocherón no es caminable (portones abiertos, interior macizo)' });
var CAB = [['madera oscura', 5.5, 4.2, 2.6, 0x5e4a36], ['tablones claros', 6.5, 4.6, 2.8, 0x8a7a5a]];
def('cabana_madera', 'Cabaña de madera', 'casa', 'nivel 17 · house17 mat r (letrinas / cabañas)', 'extraída', casaVars(CAB), [.7, 1.5],
  function (vi) { var n = CAB.length, a = CAB[vi % n], int = vi >= n, o = { w: a[1], d: a[2], h: a[3], wall: a[4], roof: 0x2e2a26, mat: 'r', faces: 'nsw', doors: [['s', 0, 1.0]] }; if (int) { o.int = 1; o.doors = [['s', 0, 1.1]]; } return casaTpl(17, o); });
def('barraca_karsk', 'Barraca con interior amueblado', 'casa', 'nivel 17 · Puesto de Karsk (barraca y comedor)', 'extraída', ['barraca con literas', 'comedor con cocina'], [.8, 1.3],
  function (vi) { return runK(17, function (K17_, D) { var ox = vi ? 64 : 35, oz = vi ? 30 : 24;
    var _B = function (w, h, d, c, x, y, z, rx, ry, rz, m) { bx17(w, h, d, c, x - ox, y, z - oz, rx, ry, rz, m); }, _C = function (a, b, h, c, x, y, z, rx, ry, rz, s, m) { cy17(a, b, h, c, x - ox, y, z - oz, rx, ry, rz, s, m); }, _O = function (x, z, hw, hd, h, y0, st) { return ob17(x - ox, z - oz, hw, hd, h, y0, st); };
    var o = vi ? { w: 12, d: 7, h: 3.2, mat: 'r', wall: 0x5e5040, roof: 0x3e3a36, int: 1, doors: [['n', -3, 1.5], ['w', 0, 1.4]], ch: [[3.5, 1.6]], lit: .5, cv: false } : { w: 20, d: 9, h: 3.4, mat: 'r', wall: 0x6a5842, roof: 0x3a3e3a, trim: 0xc8bea8, int: 1, doors: [['n', 0, 1.6], ['s', -6, 1.3]], ch: [[6, 1.2]], shut: 0x3e5040, lit: .4, cv: false };
    o.x = 0; o.z = 0; o.a = 0; o.sec = CUR.key; var K = house17(o); doorsK(K, o);
    if(!vi){ {/* interior de la barraca: literas, estufa, mesa, armero, taquillas, faroles */const zz=24;for(let i=0;i<5;i++){const x=35-7.5+i*3.6;if(Math.abs(x-29)<1.5)continue;for(const s of[-.45,.45])for(const t of[-1,1])_B(.08,1.9,.08,0x4a3a28,x+t*.95,.95,zz+3.4+s,0,0,0,'c');for(const y of[.45,1.4]){_B(2,.1,1,0x4a3a28,x,y,zz+3.4,0,0,0,'c');_B(1.85,.12,.85,0x6a6a5a,x,y+.1,zz+3.4);if(D>0)_B(1,.1,.86,0x5a4a3a,x+.3,y+.18,zz+3.4)}_O(x,zz+3.4,1,.55,1.9)}
  _C(.35,.4,.9,0x2a2a2a,41,.45,zz+1.2,0,0,0,10);_C(.07,.07,3,0x2a2a2a,41,2.4,zz+1.2,0,0,0,6);_O(41,zz+1.2,.45,.45,1);_B(.6,.1,.6,0x6a2a1a,41,.95,zz+1.2);
  _B(2.6,.08,1,0x5a4632,30,.78,zz-1.6,0,0,0,'c');for(const s of[-1,1])for(const t of[-1,1])_B(.07,.78,.07,0x3a2a1a,30+s*1.2,.39,zz-1.6+t*.4);for(const s of[-1,1])_B(2.6,.06,.3,0x4a3a28,30,.45,zz-1.6+s*.85,0,0,0,'c');_O(30,zz-1.6,1.3,.5,.8);_B(.16,.22,.16,0xd8b060,30.6,.93,zz-1.6);
  _B(3,.1,.3,0x4a3a28,40,1.3,zz-4.1);for(let i=0;i<5;i++)_B(.06,1.1,.08,0x2a1e14,38.8+i*.6,.9,zz-4,.12,0,0);
  for(let i=0;i<4;i++)_B(.55,1.9,.5,0x4a5040,25.6,.95,zz-2.6+i*.6,0,0,0,'c');_O(25.6,zz-1.7,.3,1.3,1.9);
  for(const x of[30,40]){_B(.03,.5,.03,0x222222,x,3.1,zz);_B(.22,.3,.22,0xe8c880,x,2.75,zz)}_B(1.2,.9,.06,0x8a7a5a,35,2,zz+4.3);_B(.8,.6,.04,0xd8d0b8,35,2,zz+4.27)}}else{ {/* comedor: mesa larga, bancos, cocina de café, radio */_B(7,.08,1.1,0x6a5032,63,.8,30,0,0,0,'c');for(const s of[-1,1]){_B(7,.06,.32,0x4a3a28,63,.46,30+s*.9,0,0,0,'c');for(const t of[-3,3])_B(.08,.8,.08,0x3a2a1a,63+t,.4,30+s*.4)}_O(63,30,3.5,.9,.8);
  _B(1.2,.9,.8,0x2a2826,68.6,.45,31.8);_C(.25,.25,.2,0x8a8a80,68.4,1,31.8,0,0,0,8);_C(.18,.22,.5,0x8a6a3a,68.9,1.15,31.8,0,0,0,8);_C(.07,.07,2.3,0x2a2a2a,69.1,2.1,32.2,0,0,0,6);_O(68.6,31.8,.7,.5,1);
  _B(2,.08,.5,0x4a3a28,59.2,1.3,33,0,0,0,'c');_B(.8,.5,.4,0x3a3226,59.2,1.6,33);for(let i=0;i<3;i++)_C(.05,.05,.04,0xd8c070,58.95+i*.2,1.65,32.79,1.5708,0,0,6);_B(.03,1.4,.03,0x222222,59.6,2.5,33.1);_B(1,.6,.5,0x6a6050,59,.3,33.2)}}
  }); },
  { notas: 'interior copiado del original (literas, estufa, mesa, armero, taquillas / mesa larga, cocina, radio)' });

/* ========================= TIENDAS ========================= */
def('tienda_campana', 'Tienda de campaña', 'tienda', 'nivel 18 · tent18 / nivel 17 · tiendas del puesto de reunión', 'extraída', ['oliva', 'arena', 'invierno (nieve)', 'mando grande'], [.7, 1.5],
  function (vi) {
    if (vi === 2) return runK(18, function () { tent18(0, 0, 0, 0x5a5e44); });
    return runMini(function (m, R) {
      var big = vi === 3, c = [0x6a6a52, 0xa89a78, 0x5a5e44, 0x6a6a52][vi], sx = big ? 6 : 4, sy = big ? 3.2 : 2.3, sz = big ? 4.6 : 3.4;
      m.G(gTri17(), c, 0, 0, 0, 0, 0, 0, sx, sy, sz, 'r');
      m.B(.05, big ? 2 : 1.5, 1.1, 0x1a1812, sx / 2 + .02, big ? 1 : .75, 0); m.B(.05, big ? 2 : 1.5, 1.1, 0x1a1812, -sx / 2 - .02, big ? 1 : .75, 0);
      for (var k = -1; k <= 1; k += 2) { m.C(.04, .04, sy + .4, 0x4a3a28, k * (sx / 2 + .1), (sy + .4) / 2, 0, 5); if (m.D > 0) { m.M(0x6a5a3a, k * (sx / 2 + .1), sy, 0, k * (sx / 2 + 1.2), 0, sz * .7, .02); m.M(0x6a5a3a, k * (sx / 2 + .1), sy, 0, k * (sx / 2 + 1.2), 0, -sz * .7, .02); } }
      m.ob(0, 0, sx / 2, sz / 2 - .15, sy * .8); m.cv(0, sz / 2 + .8, 1.2);
    }, 11 + vi);
  }, { notas: 'colisión maciza (la tienda no se entra); la variante nevada es tent18 original' });
def('tienda_conica', 'Tienda piramidal de lona', 'tienda', 'nivel 1 · PR.tent (Nilo)', 'extraída', ['blanca', 'arena', 'verdosa'], [.7, 1.5],
  function (vi) { return runLegacy(function () { PR.tent(0, 0, 0, [0xffffff, 0xd8c8a0, 0xb8c0a0][vi]); }); });
def('carpa_hospital', 'Carpa larga de campaña (abierta en los extremos)', 'tienda', 'nivel 11/13 · carpas de campaña (rehecha, caminable)', 'rehecha', ['sanidad (cruz roja)', 'depósito', 'comedor'], [.7, 1.3],
  function (vi) {
    return runMini(function (m, R) {
      var L = 12, Wd = 5, y0 = 2.2, c = [0xcfc8b4, 0x6a6a52, 0xa89a78][vi];
      m.G(gTri17(), c, 0, y0, 0, 0, 0, 0, L, 2.2, Wd, 'r');
      for (var s = -1; s <= 1; s += 2) { m.B(L, y0, .08, c, 0, y0 / 2, s * Wd / 2, 0, 'r'); m.ob(0, s * Wd / 2, L / 2, .1, y0); for (var k = -2; k <= 2; k++) m.C(.05, .05, y0, 0x4a3a28, k * L / 4, y0 / 2, s * (Wd / 2 + .05), 5); }
      if (vi === 0) for (var s2 = -1; s2 <= 1; s2 += 2) { m.B(1.4, .4, .02, 0xa02020, 0, 1.1, s2 * (Wd / 2 + .06), 0, 'r'); m.B(.4, 1.4, .02, 0xa02020, 0, 1.1, s2 * (Wd / 2 + .06), 0, 'r'); }
      m.B(L - .6, .06, Wd - .5, 0x5a4a38, 0, .03, 0, 0, 'r');
      for (var i = 0; i < 4; i++) for (var s3 = -1; s3 <= 1; s3 += 2) { var x = -L / 2 + 2 + i * 2.7; if (vi === 1) { m.B(1.2, .9, .9, 0x6a5a3a, x, .45, s3 * 1.6, R(), 'r'); m.ob(x, s3 * 1.6, .7, .7, .9); } else if (vi === 0) { m.B(.8, .08, 2, 0x6a6448, x, .52, s3 * 1.4, 0, 'r'); for (var q = -1; q <= 1; q += 2) for (var w = -1; w <= 1; w += 2) m.B(.05, .5, .05, 0x4a3420, x + q * .38, .26, s3 * 1.4 + w * .9); m.ob(x, s3 * 1.4, .45, 1, .6, 0, 1); } }
      if (vi === 2) { m.B(6, .08, 1.2, 0x6a5032, 0, .8, 0, 0, 'r'); m.ob(0, 0, 3, .6, .8); for (var s4 = -1; s4 <= 1; s4 += 2) m.B(6, .06, .3, 0x4a3a28, 0, .46, s4 * .9, 0, 'r'); }
      m.cv(L / 2 + 1.2, 0, 1.4); m.cv(-L / 2 - 1.2, 0, 1.4);
    }, 21 + vi);
  }, { notas: 'abierta por los gabletes; los costados son colisión baja de lona' });
def('red_camuflaje', 'Red de camuflaje sobre postes', 'tienda', 'nivel 17 · camo17', 'extraída', ['7,5 x 7,5 m', '12 x 8 m', '5 x 5 m'], [.7, 1.4],
  function (vi) { var w = [7.5, 12, 5][vi], d = [7.5, 8, 5][vi]; return runK(17, function () { camo17(0, 0, w, d, 2.3, 0); for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) ob17(a * w * .45, b * d * .45, .1, .1, 2.3); }); },
  { notas: 'sin colisión en la red (queda a 2,3 m); sí en los postes' });

/* ========================= TRINCHERAS Y FORTIFICACIONES ========================= */
def('trinchera_zigzag', 'Trinchera en zigzag con parapeto', 'trinchera', 'nivel 17 · trench17 (Línea de las Tres Cruces / orilla norte)', 'extraída', ['20 m', '40 m', '40 m con pasos', '60 m'], [.7, 1.3],
  function (vi) { var L = [20, 40, 40, 60][vi], o = vi === 2 ? { gF: [[0, 2.6]], gB: [[-10, 2.6], [10, 2.6]] } : {}; return runK(17, function () { trench17(-L / 2, L / 2, 0, o); }); },
  { notas: 'parapeto al sur (+z); el kit no soporta cambio de orientación salvo ry de la pieza' });
def('casamata_hormigon', 'Casamata de hormigón con tronera', 'fortif', 'nivel 17 · casemate17 (cap. XIII)', 'extraída', ['sin cartel', 'con cartel', 'hormigón claro'], [.7, 1.3],
  function (vi) { return runK(17, function () { casemate17(0, 0, { name: vi === 1 ? 'nº 3' : '', col: vi === 2 ? 0xa8a69c : undefined }); }); },
  { notas: 'la hoja blindada está dibujada abierta (no interactiva)' });
def('refugio_enterrado', 'Refugio enterrado con túmulo', 'fortif', 'nivel 17 · dug17 (cap. XIII)', 'extraída', ['acero abierto', 'madera abierto', 'madera cerrado', 'con cartel'], [.7, 1.3],
  function (vi) { return runK(17, function () { dug17(0, 0, { wood: vi === 1 || vi === 2, shut: vi === 2, sign: vi === 3 }); }); });
def('nido_sacos', 'Nido de sacos terreros', 'fortif', 'nivel 17 · ring17', 'extraída', ['radio 2,2 m', 'radio 3,2 m', 'radio 4 m alto'], [.7, 1.4],
  function (vi) { var r = [2.2, 3.2, 4][vi], h = [1.1, .95, 1.25][vi]; return runK(17, function () { ring17(0, 0, r, h, 0, vi === 2 ? 1.3 : .8); }); },
  { notas: 'abierto hacia −z; coberturas incluidas' });
def('pozo_antitanque_red', 'Pozo de cañón antitanque con red', 'fortif', 'nivel 17 · Línea de las Tres Cruces (ring17 + camo17)', 'extraída', ['con red', 'sin red'], [.7, 1.3],
  function (vi) { return runK(17, function () { ring17(0, 0, 3.2, .95, 0, 1.05); for (var k = 0; k < 4; k++) bx17(.9, .35, .45, 0x5a5a36, 2.4, .18 + (k >> 1) * .35, -2.8 + (k & 1) * .5, 0, 0, 0, 'c'); if (!vi) { camo17(0, -.2, 7.5, 7.5, 2.3, .3); ob17(-2.7, -2.9, .1, .1, 2.3); ob17(2.8, 2.5, .1, .1, 2.3); ob17(-2.7, 2.5, .1, .1, 2.3); ob17(2.8, -2.9, .1, .1, 2.3); } }); });
def('parapeto_sacos', 'Parapeto de sacos terreros (tramo)', 'trinchera', 'nivel 17 · sb17', 'extraída', ['recto 6 m / 0,9 m', 'recto 12 m / 1,2 m', 'recto 12 m / 1,5 m', 'en L 8 + 8 m'], [.7, 1.4],
  function (vi) { return runK(17, function () { if (vi === 3) { sb17(-4, 0, 4, 0, 1.2); sb17(4, 0, 4, 8, 1.2); cv17(0, 1.2, 1.4); } else { var L = [6, 12, 12][vi], h = [.9, 1.2, 1.5][vi]; sb17(-L / 2, 0, L / 2, 0, h); cv17(0, 1.2, 1.4); } }); },
  { notas: 'posible solapamiento con las piezas «sacos» del editor (esta es una fila fusionada con colisión por tramos)' });
def('alambrada_frisa', 'Alambrada con caballos de frisa', 'fortif', 'nivel 17 · wire17 (perímetro y Tres Cruces)', 'extraída', ['12 m', '24 m', '24 m con paso de 3 m'], [.7, 1.5],
  function (vi) { var L = [12, 24, 24][vi]; return runK(17, function () { wire17(-L / 2, L / 2, 0, vi === 2 ? [[0, 3]] : []); }); });
def('caballo_frisa', 'Caballo de frisa', 'fortif', 'nivel 17 · wire17 (caballetes en X) + nivel 10 · erizos', 'rehecha', ['simple', 'fila de 3', 'fila de 3 con alambre'], [.7, 1.5],
  function (vi) { return runMini(function (m, R) { var n = vi ? 3 : 1; for (var i = 0; i < n; i++) { var x = (i - (n - 1) / 2) * 2.6; for (var s = -1; s <= 1; s += 2) m.M(0x4a3a2a, x - .6 * s, 0, -.7, x + .6 * s, 1.2, .7, .08); m.B(.1, .1, 1.7, 0x4a3a2a, x, .55, 0); m.ob(x, 0, .6, .85, 1.2); }
    if (vi === 2) { for (var y = .35; y < 1.1; y += .3) m.B((n - 1) * 2.6 + 1.2, .025, .025, 0x6a645a, 0, y, .7); for (var y2 = .35; y2 < 1.1; y2 += .3) m.B((n - 1) * 2.6 + 1.2, .025, .025, 0x6a645a, 0, y2, -.7); }
    m.cv(0, 1.4, 1.2); }, 31); });
def('diente_dragon', 'Dientes de dragón (obstáculo antitanque)', 'fortif', 'nueva · fortificación clásica (no existía como pieza)', 'rehecha', ['fila de 6', 'campo de 3 filas', 'diente aislado'], [.7, 1.4],
  function (vi) { return runMini(function (m, R) { var rows = vi === 1 ? 3 : 1, cols = vi === 2 ? 1 : 6; for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) { var x = (c - (cols - 1) / 2) * 1.9 + (r % 2) * .95, z = r * 1.9, h = .9 + r * .25 + (R() - .5) * .2; m.B(1.7, .3, 1.7, 0x6a6a64, x, .15, z, 0, 'c'); m.G(gCone(1.05, h + .3, 4), 0x7a7a74, x, .3 + (h + .3) / 2, z, 0, .785, 0, 1, 1, 1, 'c'); m.ob(x, z, .85, .85, h + .3); } }, 41 + vi); },
  { notas: 'cuatro caras troncopiramidales (cono de 4 lados) con base de hormigón' });
def('torre_vigia_patas', 'Torre de vigilancia con patas (escalera de mano)', 'fortif', 'nivel 17 · Puesto de Karsk', 'extraída', ['original'], [.7, 1.4],
  function () { return runK(17, function (K_, D) { var X = X17;  {const tx=0,tz=0,H=6;for(const a of[-1,1])for(const b of[-1,1]){bm17(0x4a3a28,tx+a*1.8,0,tz+b*1.8,tx+a*1.3,H,tz+b*1.3,.22);ob17(tx+a*1.7,tz+b*1.7,.2,.2,H)}for(const y of[1.8,4])for(const a of[-1,1]){const k=1.8-y/H*.5;bm17(0x4a3a28,tx-k,y-1.4,tz+a*k,tx+k,y+.4,tz+a*k,.1);bm17(0x4a3a28,tx+a*k,y-1.4,tz-k,tx+a*k,y+.4,tz+k,.1)}
  bx17(3.2,.2,3.2,0x5a4632,tx,H,tz,0,0,0,'c');for(const s of[-1,1]){bx17(3.2,1,.08,0x5a4632,tx,H+.6,tz+s*1.56,0,0,0,'c');bx17(.08,1,3.2,0x5a4632,tx+s*1.56,H+.6,tz,0,0,0,'c')}for(const a of[-1,1])for(const b of[-1,1])bx17(.1,2.2,.1,0x3a2a1a,tx+a*1.5,H+1.2,tz+b*1.5);bx17(3.8,.14,3.8,0x3a3a36,tx,H+2.35,tz,.08,0,0);
  for(const s of[-.25,.25])bm17(0x3a2a1a,tx+s,0,tz-3.2,tx+s,H,tz-1.6,.07);for(let k=.5;k<H;k+=.5)bx17(.6,.05,.05,0x3a2a1a,tx,k,tz-3.2+k/H*1.6);cv17(tx+2.6,tz,1.2)} }); }, { notas: 'la escalera de mano es decorativa (no se puede trepar); para una torre transitable ver torre_vigia_madera' });
def('torre_vigia_madera', 'Torre de vigilancia de madera con escalera', 'fortif', 'rehecha sobre el kit (suelo pisable, convención slab18/stairT18)', 'rehecha', ['3 m', '6 m', '6 m con techo'], [.7, 1.3],
  function (vi) {
    return runMini(function (m, R) {
      var H = [3, 6, 6][vi], n = Math.round(H / .38), wd = .9, run = .8, col = 0x4a3a28;
      for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) { m.M(col, a * 1.9, 0, b * 1.9, a * 1.4, H, b * 1.4, .22); m.ob(a * 1.85, b * 1.85, .22, .22, H); }
      for (var y = 1.6; y < H - .5; y += 2.2) for (var s = -1; s <= 1; s += 2) { var k = 1.9 - y / H * .5; m.M(col, -k, y - 1.1, s * k, k, y + .3, s * k, .1); m.M(col, s * k, y - 1.1, -k, s * k, y + .3, k, .1); }
      m.B(3.4, .22, 3.4, 0x5a4632, 0, H - .11, 0, 0, 'c'); m.ob(0, 0, 1.7, 1.7, H - .45, H - .4);
      for (var r = -1; r <= 1; r += 2) { m.B(3.4, 1, .08, 0x5a4632, 0, H + .5, r * 1.66, 0, 'c'); m.ob(0, r * 1.66, 1.7, .08, H + 1, H - .45); }
      m.B(.08, 1, 3.4, 0x5a4632, -1.66, H + .5, 0, 0, 'c'); m.ob(-1.66, 0, .08, 1.7, H + 1, H - .45);
      m.B(.08, 1, 1.0, 0x5a4632, 1.66, H + .5, -1.2, 0, 'c'); m.B(.08, 1, 1.0, 0x5a4632, 1.66, H + .5, 1.2, 0, 'c'); m.ob(1.66, -1.2, .08, .5, H + 1, H - .45); m.ob(1.66, 1.2, .08, .5, H + 1, H - .45);
      for (var i = 0; i < n; i++) { var w = (i + 1) * H / n, x = 2.1 + (n - 1 - i) * run; m.B(run + .02, .18, wd + .4, 0x6a5440, x, w - .09, 0, 0, 'r'); m.ob(x, 0, run / 2, (wd + .4) / 2, w - .45, w - .8, true); }
      var Ls = n * run, ang = Math.atan2(H, Ls); for (var s2 = -1; s2 <= 1; s2 += 2) m.M(0x3a2a1a, 2.1 + (n - 1) * run + .4, 0, s2 * (wd / 2 + .15), 2.1, H + .9, s2 * (wd / 2 + .15), .07);
      if (vi === 2) { for (var a2 = -1; a2 <= 1; a2 += 2) for (var b2 = -1; b2 <= 1; b2 += 2) m.B(.1, 2.4, .1, 0x3a2a1a, a2 * 1.6, H + 1.2, b2 * 1.6); m.G(gCone(3.3, 1.2, 4), 0x3a3a36, 0, H + 3, 0, 0, .785, 0, 1, 1, 1, 'r'); }
      m.cv(-2.6, 0, 1.2);
    }, 51 + vi);
  }, { notas: 'plataforma pisable a H; colisión del suelo H−0,45 (convención del juego)' });
def('torre_agua_elevada', 'Depósito de agua elevado', 'fortif', 'nivel 17 · Estación Karsk', 'extraída', ['original'], [.7, 1.3],
  function () { return runK(17, function (K_, D) { var X = X17; {const t={x:0,z:0};for(const a of[-1,1])for(const b of[-1,1]){bm17(0x3a3a36,t.x+a*2.6,0,t.z+b*2.6,t.x+a*2,8,t.z+b*2,.3);ob17(t.x+a*2.5,t.z+b*2.5,.25,.25,8)}for(const y of[3,6])for(const a of[-1,1]){bm17(0x3a3a36,t.x-2.4,y-2,t.z+a*2.4,t.x+2.4,y,t.z+a*2.4,.08);bm17(0x3a3a36,t.x+a*2.4,y-2,t.z-2.4,t.x+a*2.4,y,t.z+2.4,.08)}
   bx17(6,.25,6,0x4a3a2a,t.x,8,t.z,0,0,0,'c');cy17(3,3,4.2,0x5a4a3a,t.x,10.2,t.z,0,0,0,14,'c');for(let k=0;k<4;k++)cy17(3.05,3.05,.12,0x2a2a2a,t.x,8.6+k,t.z,0,0,0,14);pa(Q17(t.x,t.z),gCone(3.3,1.4,14),0x3a3a3a,X+t.x,13,t.z);if(D>0)for(let i=0;i<12;i++){const a=i/12*6.283;bx17(.05,1,.05,0x2a2a2a,t.x+Math.cos(a)*2.95,8.6,t.z+Math.sin(a)*2.95)}
   bm17(0x2a2a2a,t.x+3,10,t.z,t.x+4.6,7,t.z,.25);for(const s of[-.25,.25])bx17(.06,8,.06,0x2a2a28,t.x-3.1,4,t.z+s);for(let y=.4;y<8;y+=.5)bx17(.06,.06,.5,0x2a2a28,t.x-3.1,y,t.z);} }); }, { notas: 'cuatro patas con colisión; el depósito (y = 8–12 m) queda sobre cabeza' });
def('faro_costero', 'Faro costero', 'fortif', 'nivel 17 · Puesto de Karsk (faro y casa del farero)', 'extraída', ['faro', 'faro con casa del farero'], [.7, 1.3],
  function (vi) { return runK(17, function (K_, D) { var X = X17; {const lx=0,lz=0;for(let i=0;i<7;i++)rk17(lx+(RN17()-.3)*10,-.5,lz+(RN17()-.5)*12,2+RN17()*2,1.2+RN17(),2+RN17()*2,0x5e5a52,0);const H=15;for(let k=0;k<5;k++){const y0=k*H/5,r0=2.3-k*.13;cy17(r0,r0-.13,H/5,k%2?0xa83a2a:0xe8e4da,lx,y0+H/10,lz,0,0,0,D>0?16:10,'c')}
  cy17(2.6,2.6,.3,0x2a2a2a,lx,H+.15,lz,0,0,0,16);if(D>0)for(let i=0;i<14;i++){const a=i/14*6.283;bx17(.05,.9,.05,0x2a2a2a,lx+Math.cos(a)*2.5,H+.75,lz+Math.sin(a)*2.5)}cy17(2.5,2.5,.05,0x2a2a2a,lx,H+1.2,lz,0,0,0,16);
  cy17(1.3,1.3,2.1,0xd8c890,lx,H+1.35,lz,0,0,0,12);for(let i=0;i<6;i++){const a=i/6*6.283;bx17(.08,2.1,.08,0x2a2a2a,lx+Math.cos(a)*1.32,H+1.35,lz+Math.sin(a)*1.32)}pa(Q17(lx,lz),gCone(1.5,1.3,12),0xa83a2a,X+lx,H+3.05,lz);cy17(.06,.06,1,0x2a2a2a,lx,H+4.1,lz,0,0,0,5);
  for(let y=3;y<H;y+=3.5)bx17(.5,.8,.1,0x1e2226,lx-1.95+.02*y,y,lz,0,1.5708,0);bx17(1.1,2.1,.2,0x3a2a20,lx-2.2,1.05,lz,0,1.5708,0);ob17(lx,lz,2.2,2.2,H+3);} if (vi) { var h = house17({ x: -8, z: 7, w: 7, d: 5, h: 2.9, mat: 'r', wall: 0xd8d0c0, roof: 0x8a3a2a, trim: 0x6a6a62, doors: [['w', 0, 1]], ch: [[2, 0]], faces: 'nws', shut: 0x3a5a7a, sec: CUR.key, cv: false }); } }); },
  { notas: 'sin el haz giratorio de luz (efecto del nivel)' });
def('observatorio_meteo', 'Observatorio meteorológico con cúpula', 'casa', 'nivel 17 · Puesto de Karsk', 'extraída', ['macizo', 'con interior'], [.7, 1.3],
  function (vi) { return runK(17, function () { var o = { x: 0, z: 0, w: 6, d: 6, h: 3.2, wall: 0x8a6a52, roof: 0x3a3a3a, flat: 1, doors: [['n', 0, 1.1]], faces: 'nwe', mat: 'c', sec: CUR.key, cv: false }; if (vi) { o.int = 1; o.faces = 'nsew'; o.doors = [['n', 0, 1.2]]; } var K = house17(o); doorsK(K, o);
    cy17(1.7, 1.7, 1.6, 0xc8c0b0, 0, 4.5, 0, 0, 0, 0, 14, 'c'); pa(Q17(0, 0), gSph(1.75, 12, 6, 0, 1.5708), 0x6a7a80, X17 + 0, 5.3, 0); bx17(.4, 1.6, .1, 0x2a2a2a, 0, 5.6, -1.7, -.3, 0, 0); }); });
def('carbonera_elevada', 'Carbonera elevada con grúa', 'fortif', 'nivel 17 · Estación Karsk', 'extraída', ['original'], [.7, 1.3],
  function () { return runK(17, function (K_, D) { var X = X17; {const cx=0,cz=0;for(let i=0;i<4;i++)for(const s of[-1,1])bx17(.3,3,.3,0x3a2a1a,cx+s*2.2,1.5,cz-6+i*4);bx17(5,.3,14,0x4a3a28,cx,3.1,cz,0,0,0,'c');for(let i=0;i<6;i++)pa(Q17(cx,cz),gCone(1.6,1.4,6),0x161616,X+cx+(RN17()-.5)*2,3.9,cz-5+i*2);bx17(5,1.2,.2,0x3a2a1a,cx,3.8,cz-7,0,0,0,'c');bm17(0x2a2a2a,cx-1,3.2,cz+5,cx-4,7.5,cz+5,.25);bm17(0x2a2a2a,cx-4,7.5,cz+5,cx-4,4,cz+5,.03);bm17(0x5a4a38,cx+2.6,0,cz+12,cx+2.6,3.1,cz+7,.6);ob17(cx,cz,2.6,7,3.4);cv17(cx-3.2,cz,1.6)} }); });
def('vagon_estatico', 'Vagón de carga estático (cobertura)', 'vehiculo', 'nivel 17 · Estación Karsk (desvío este)', 'extraída', ['marrón', 'verde grisáceo', 'ocre'], [.7, 1.3],
  function (vi) { return runK(17, function () { bx17(2.7, 2.6, 8.4, [0x5a3a2a, 0x4a4a3a, 0x5a4436][vi], 0, 1.9, 0, 0, 0, 0, 'c'); bx17(2.9, .2, 8.8, 0x2a2a2a, 0, 3.25, 0); bx17(2.4, .4, 8, 0x1a1a1a, 0, .55, 0); for (var t = -2.8; t <= 2.8; t += 5.6) for (var s = -.7; s <= .7; s += 1.4) cy17(.42, .42, .12, 0x1a1a1a, s, .45, t, 0, 0, 1.5708, 8); ob17(0, 0, 1.4, 4.3, 3.3); cv17(-2.4, 0, 1.5); }); },
  { notas: 'macizo (sin interior)' });
def('semaforo_ferroviario', 'Semáforo ferroviario', 'utileria', 'nivel 17 · Estación Karsk', 'extraída', ['original'], [.8, 1.3],
  function () { return runK(17, function () { cy17(.1, .12, 7, 0x2a2a2a, 0, 3.5, 0, 0, 0, 0, 6); bx17(.12, 1.4, .25, 0xa83a2a, .3, 6.4, 0, 0, 0, -.6); bx17(.3, .3, .15, 0x2a2a2a, 0, 5.6, 0); ob17(0, 0, .15, .15, 7); }); });
def('farol_estacion', 'Farol de estación', 'utileria', 'nivel 17 · Estación Karsk', 'extraída', ['original'], [.8, 1.5],
  function () { return runK(17, function () { /* poste prolongado hasta el suelo: el original flotaba a 0,9 m */ cy17(.06, .08, 4.5, 0x2a2a2a, 0, 2.25, 0, 0, 0, 0, 6); bx17(.3, .4, .3, 0xd8c890, 0, 4.45, 0); ob17(0, 0, .1, .1, 4.6); }); });
def('carro_destrozado', 'Carro destrozado', 'vehiculo', 'nivel 17 · Barranco Sokol', 'extraída', ['original'], [.8, 1.3],
  function () { return runK(17, function () { {const cx=0,cz=0;bx17(1.6,.12,3.2,0x4a3624,cx,.75,cz,.12,.4,.2,'c');for(const s of[-1,1])bx17(.1,.5,3.2,0x4a3624,cx+s*.8,1,cz,.12,.4,.2,'c');cy17(.65,.65,.1,0x3a2a1a,cx+.95,.6,cz+.9,0,.4,1.5708,10);cy17(.65,.65,.1,0x3a2a1a,cx+1.4,.06,cz-1.6,0,.4,0,10);bm17(0x4a3624,cx,.7,cz+1.6,cx-.6,.1,cz+3.4,.1);for(let i=0;i<3;i++)bx17(.6,.4,.5,0x6a5a3a,cx-1.2-i*.5,.2,cz-.5+i*.6,0,i,0,'c');ob17(cx,cz,1.2,1.8,1.3);cv17(cx-1.8,cz,1.4)} }); });
def('corral_piedra_ruinas', 'Corral de piedra en ruinas', 'muralla', 'nivel 17 · Llanura de Terek', 'extraída', ['cerco en L', 'cerco abierto'], [.7, 1.5],
  function (vi) { return runK(17, function () { var S_ = vi ? [[0, 0, 18, 0], [0, -24, 12, -24]] : [[0, 0, 18, 0], [0, 0, 0, -18], [0, -24, 12, -24], [18, 0, 18, -12]]; S_.forEach(function (q) { var x0 = q[0], z0 = q[1], x1 = q[2], z1 = q[3]; bx17(Math.abs(x1 - x0) + .7, 1.1, Math.abs(z1 - z0) + .7, 0x7a746a, (x0 + x1) / 2, .55, (z0 + z1) / 2, 0, 0, 0, 'c'); ob17((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2 + .35, Math.abs(z1 - z0) / 2 + .35, 1.1); cv17((x0 + x1) / 2 + (z0 === z1 ? 0 : -1.3), (z0 + z1) / 2 + (z0 === z1 ? 1.3 : 0), 1.4); }); }); });

/* ========================= UTILERÍA (kit) ========================= */
function LG(fn, o) { return function () { return runLegacy(fn, o); }; }
def('poste_telegrafo', 'Poste de telégrafo', 'utileria', 'nivel 17 · pole17', 'extraída', ['original'], [.8, 1.4],
  function () { return runK(17, function () { pole17(0, 0); ob17(0, 0, .2, .2, 7.2); }); });
def('tanque_deposito', 'Tanque cilíndrico de almacenamiento', 'utileria', 'nivel 17 · Complejo Drovna (tank17)', 'extraída', ['r 4 m · h 6 m', 'r 7 m · h 9 m', 'r 3 m · h 5 m (arena)'], [.7, 1.3],
  function (vi) { return runK(17, function () { tank17(0, 0, [4, 7, 3][vi], [6, 9, 5][vi], [0x9a9890, 0x8a8a84, 0xa8a49a][vi]); }); });
def('torre_celosia', 'Torre de celosía (mástil de radio)', 'utileria', 'nivel 17 · Puesto de Karsk (lattice17)', 'extraída', ['20 m con vientos', '30 m'], [.7, 1.3],
  function (vi) { return runK(17, function () { var H = [20, 30][vi], w = [1.2, 1.5][vi]; lattice17(0, 0, H, w, 0x3a3a36); bx17(w * 1.3, .08, w * 1.3, 0x3a3a36, 0, H, 0); for (var a = -1; a <= 1; a += 2) for (var b = -1; b <= 1; b += 2) ob17(a * w, b * w, .22, .22, H);
    if (vi === 0) { [[8, 7], [-7, -9], [8, -9]].forEach(function (q) { bm17(0x8a8a86, 0, H - 1, 0, q[0], 0, q[1], .03); bx17(.5, .3, .5, 0x6a6a62, q[0], .15, q[1]); ob17(q[0], q[1], .3, .3, .4); }); } }); },
  { notas: 'patas con colisión; el cuerpo en celosía es atravesable en el hueco central (por diseño)' });
def('grua_portico', 'Grúa pórtico de puerto', 'utileria', 'nivel 17 · Puerto de Karsk', 'extraída', ['original'], [.7, 1.3],
  function () { return runK(17, function () { for(const c of [{x:0,z:0}]){const pz=c.z;for(const a of[-1,1])for(const b of[-1,1]){bm17(0x5a4a3a,c.x+a*2.4,0,pz+b*2.6,c.x+a*1.6,9,pz+b*1.8,.35);ob17(c.x+a*2.3,pz+b*2.5,.3,.3,9)}bx17(4.4,.5,4.6,0x5a4a3a,c.x,9.2,pz);bx17(3,2.6,3.2,0x6a5a46,c.x,10.8,pz,0,0,0,'c');bx17(3.3,.2,3.5,0x2a2a2a,c.x,12.2,pz);bm17(0x5a4a3a,c.x+1,10,pz,c.x+15,20,pz-2,.45);bm17(0x5a4a3a,c.x,12.2,pz,c.x+15,20,pz-2,.08);bm17(0x2a2a2a,c.x+15,20,pz-2,c.x+15,6,pz-2,.04);bx17(.6,.5,.4,0x2a2a2a,c.x+15,5.8,pz-2);for(const s of[-2.6,2.6])bx17(30,.12,.12,0x5a5a5a,c.x,.08,pz+s)} }); }, { notas: 'colisión en las cuatro patas; la pluma queda en alto' });
def('via_ferrea', 'Vía férrea (tramo)', 'utileria', 'nivel 17 · rail17', 'extraída', ['20 m con balasto', '40 m con balasto', '20 m sin balasto'], [.8, 1.5],
  function (vi) { var L = [20, 40, 20][vi]; return runK(17, function () { rail17(0, L / 2, -L / 2, vi !== 2); }); },
  { notas: 'sin colisión (rieles bajos, 0,26 m, transitables)' });
def('via_desvio', 'Desvío de vía (diagonal)', 'utileria', 'nivel 17 · railD17', 'extraída', ['16 m'], [.8, 1.3],
  function () { return runK(17, function () { railD17(-6, 8, 2, -8); }); });
def('camino_tierra', 'Camino de tierra con huellas', 'terreno', 'nivel 17 · road17', 'extraída', ['recto 30 m', 'curva suave 40 m'], [.7, 1.5],
  function (vi) { return runK(17, function () { road17(vi ? [[0, 20], [6, 0], [-4, -20]] : [[0, 15], [0, -15]], 6); }); });
def('puente_celosia', 'Puente ferroviario de vigas en celosía (Pratt)', 'utileria', 'nivel 17 · Garganta de Orlov', 'extraída', ['25 m', '50 m (original)'], [.7, 1.2],
  function (vi) { return runK(17, function (K_, D) { var Lh = [12.5, 25][vi], SC = 0x3e4440, bxL = -6, bxR = 6, z0 = Lh, z1 = -Lh, L = 2 * Lh, nz = Math.round(L / 5);
    bx17(13, .7, L + 2, 0x3a3e3a, 0, -.36, 0); bx17(12, .06, L + 2, 0x5a4a36, 0, .02, 0, 0, 0, 0, 'c'); rail17(0, z0 + 1, z1 - 1, false);
    [bxL, bxR].forEach(function (x) { bx17(.4, .4, L, SC, x, 6, 0); bx17(.5, .5, L, SC, x, .2, 0); for (var z = z0; z >= z1 - .1; z -= L / nz) { bx17(.3, 6, .3, SC, x, 3, z); if (z > z1 + .1) { var zm = z - L / nz; bm17(SC, x, z > 0 ? .2 : 6, z, x, z > 0 ? 6 : .2, zm, .22); } } if (D > 0) for (var z2 = z0; z2 >= z1; z2 -= 1.25) bx17(.06, 1.1, .06, 0x2a2a2a, x + (x < 0 ? .5 : -.5), .6, z2); bx17(.06, .06, L, 0x2a2a2a, x + (x < 0 ? .5 : -.5), 1.1, 0); });
    for (var z3 = z0; z3 >= z1 - .1; z3 -= L / nz) { bx17(12.4, .35, .35, SC, 0, 6.1, z3); }
    [z0, z1].forEach(function (z) { bm17(SC, bxL, 4.6, z, 0, 6.1, z, .25); bm17(SC, bxR, 4.6, z, 0, 6.1, z, .25); });
    [bxL, bxR].forEach(function (x) { ob17(x, 0, .3, Lh, 6.4); }); }); },
  { notas: 'versión parametrizada del puente de Orlov; sin estribos de piedra (se apoya en el suelo) y deck a 0,0 m' });
def('hull_varado', 'Casco de bote varado', 'vehiculo', 'nivel 17 · Puerto de Karsk (hull17)', 'extraída', ['bote de trabajo 12 m', 'carguero chico 18 m'], [.7, 1.3],
  function (vi) { return runK(17, function () { if (vi) { hull17(0, .6, 0, 18, 4.4, 2.4, 0x2e3236, { ry: HP, sup: 2, fun: [-1], fh: 3.4, mast: [5], mh: 8 }); ob17(0, 0, 9, 2.3, 3.6, .4); } else { hull17(0, .6, 0, 12, 3.4, 1.9, 0x5a3a2a, { ry: HP, sup: 1.6, mast: [2], mh: 6, deck: 0x5a4a3a }); ob17(0, 0, 6, 1.8, 3, .4); } for (var k = -1; k <= 1; k += 2) bx17(.4, .6, 3, 0x3a2a1a, k * 1, .3, 0); }); },
  { notas: 'apoyado sobre calzos; colisión de casco en una sola caja (y0 0,4)' });
/* utilería de campamento (kit18) */
def('lena_troncos', 'Pila de troncos', 'utileria', 'nivel 18 · logs18', 'extraída', ['5 m', '8 m'], [.7, 1.4],
  function (vi) { return runK(18, function () { logs18(0, 0, [5, 8][vi], 0); }); });
def('pajar_nevado', 'Pajar / rollo de paja', 'utileria', 'nivel 18 · hay18 / nivel 1 · PR.hay', 'extraída', ['pajar nevado', 'rollo de paja'], [.7, 1.4],
  function (vi) { return vi ? runLegacy(function () { PR.hay(0, 0, 0); }) : runK(18, function () { hay18(0, 0, 1.9); }); });
def('santuario_camino', 'Poste de camino con capillita', 'utileria', 'nivel 18 · shrine18', 'extraída', ['original'], [.8, 1.5], function () { return runK(18, function () { shrine18(0, 0); }); });
def('barriles_bidones', 'Bidones / barriles', 'utileria', 'nivel 18 · drum18 / nivel 1 · PR.barrel', 'extraída', ['3 bidones', '6 bidones', 'barril de madera', 'barril rojo'], [.8, 1.5],
  function (vi) { if (vi < 2) return runK(18, function () { drum18(0, 0, [3, 6][vi]); }); return runLegacy(function () { PR.barrel(0, 0, vi === 2 ? 0x6b4a2a : 0x7a3a2a); }); });
def('pila_cajas', 'Pila de cajas', 'utileria', 'nivel 18 · crates18 / nivel 1 · PR.stack', 'extraída', ['4 cajas', '8 cajas', 'pila de 3 (Nilo)'], [.8, 1.4],
  function (vi) { if (vi < 2) return runK(18, function () { crates18(0, 0, [4, 8][vi]); }); return runLegacy(function () { PR.stack(0, 0, 0); }); },
  { notas: 'posible solapamiento con «cajas» del editor' });
/* utilería de campamento (legado) */
def('farol_calle', 'Farol de calle', 'utileria', 'nivel 1 · PR.lamp', 'extraída', ['4,2 m', '6 m'], [.8, 1.5], function (vi) { return runLegacy(function () { PR.lamp(0, 0, [4.2, 6][vi]); }); });
def('carreta', 'Carreta de mano', 'utileria', 'nivel 1 · PR.cart', 'extraída', ['original'], [.8, 1.4], LG(function () { PR.cart(0, 0, 0); }));
def('pozo_piedra', 'Pozo de piedra con tejadillo', 'utileria', 'nivel 1 · PR.well', 'extraída', ['original'], [.8, 1.4], LG(function () { PR.well(0, 0); }));
def('fogata', 'Fogata con piedras', 'utileria', 'nivel 1 · PR.fire', 'extraída', ['original'], [.8, 1.5], LG(function () { PR.fire(0, 0); }), { notas: 'llama estática (sin luz ni humo)' });
def('brasero', 'Brasero', 'utileria', 'nivel 8 · brazier', 'extraída', ['original'], [.8, 1.5], LG(function () { brazier(0, 0); }));
def('catre_campana', 'Catre de campaña', 'utileria', 'nivel 8 · cot', 'extraída', ['original'], [.8, 1.3], LG(function () { cot(0, 0, 0); }, { after: function (t) { t.obs.push({ x: 0, z: 0, hw: .45, hd: 1, h: .6, step: true }); } }));
def('banco_madera', 'Banco de madera', 'utileria', 'nivel 1 · PR.bench', 'extraída', ['original'], [.8, 1.4], LG(function () { PR.bench(0, 0, 0); }));
def('cartel_indicador', 'Cartel indicador', 'utileria', 'nivel 1 · PR.sign', 'extraída', ['original'], [.8, 1.4], LG(function () { PR.sign(0, 0, 0); }, { after: function (t) { t.obs.push({ x: 0, z: 0, hw: .12, hd: .12, h: 3 }); } }));
def('rollo_alambre', 'Rollo de alambre de púas', 'fortif', 'nivel 1 · PR.coil', 'extraída', ['original'], [.8, 1.4], LG(function () { PR.coil(0, 0); }));
def('erizo_checo', 'Erizo checo (obstáculo antitanque)', 'fortif', 'nivel 1 · PR.hedge / nivel 10 · erizos de playa', 'extraída', ['original'], [.8, 1.5], LG(function () { PR.hedge(0, 0, 0); }));
def('valla_madera', 'Valla de madera', 'utileria', 'nivel 1 · PR.fence', 'extraída', ['6 m', '12 m'], [.8, 1.5],
  function (vi) { var L = [6, 12][vi]; return runLegacy(function () { PR.fence(-L / 2, 0, L / 2, 0); }, { after: function (t) { t.obs.push({ x: 0, z: 0, hw: L / 2 + .1, hd: .15, h: 1.5 }); } }); },
  { notas: 'el original no tenía colisión; se agregó una caja continua' });
def('alambre_espino_vieja', 'Cerca de alambre de púas con postes', 'fortif', 'nivel 1 · PR.wire', 'extraída', ['6 m', '12 m'], [.8, 1.5], function (vi) { var L = [6, 12][vi]; return runLegacy(function () { PR.wire(-L / 2, 0, L / 2, 0); }); });
def('pila_proyectiles', 'Pila de proyectiles', 'utileria', 'nivel 8 · shellStack', 'extraída', ['original'], [.8, 1.4], LG(function () { shellStack(0, 0); }, { after: function (t) { t.obs.push({ x: .4, z: .3, hw: .6, hd: .55, h: .5, step: true }); } }));
def('columna_clasica', 'Columna clásica', 'utileria', 'nivel 1 · PR.column', 'extraída', ['entera 7 m', 'rota'], [.8, 1.4], function (vi) { return runLegacy(function () { PR.column(0, 0, 7, !!vi); }); });
def('estatua_piedra', 'Estatua monumental', 'utileria', 'nivel 10 · statue', 'extraída', ['original'], [.7, 1.3], LG(function () { statue(0, 0, 1); }));
def('coche_destruido', 'Coche destruido', 'vehiculo', 'nivel 1 · PR.wreck', 'extraída', ['original'], [.8, 1.3], LG(function () { PR.wreck(0, 0, 0); }));
def('escombros_ladrillo', 'Escombros de ladrillo', 'utileria', 'nivel 1 · PR.rubble', 'extraída', ['chico', 'grande'], [.7, 1.5], function (vi) { return runLegacy(function () { PR.rubble(0, 0, [1, 1.8][vi]); }); });
def('escombros', 'Escombros y mampostería caída', 'utileria', 'nivel 14 · rub14 (rehecha)', 'rehecha', ['montículo', 'campo disperso', 'muro caído'], [.7, 1.6],
  function (vi) { return runMini(function (m, R) {
    var n = [14, 16, 10][vi], rad = [2.6, 5.5, 2][vi], cols = [0x6a6052, 0x7a6e60, 0x5a5248, 0x8a7a66];
    for (var i = 0; i < n; i++) { var a = R() * 6.283, d = Math.sqrt(R()) * rad, w = .5 + R() * 1.4, h = .3 + R() * (vi === 0 ? 1.1 : .6), dd = .5 + R() * 1.2, x = Math.cos(a) * d, z = Math.sin(a) * d; if (vi === 2) { x = (i - n / 2) * .55; z = (R() - .5) * 1.2; }
      m.B(w, h, dd, cols[i % 4], x, h / 2, z, R() * 3, 'c', (R() - .5) * .3, (R() - .5) * .3); if (w > 1 && h > .6) m.ob(x, z, w * .45, dd * .45, h * .8, 0, true); }
    if (vi === 0) m.ob(0, 0, rad * .55, rad * .55, .8, 0, true); if (vi === 2) { m.B(7, 1.4, .5, 0x8a7a66, 0, .7, -1.2, .06, 'c'); m.ob(0, -1.2, 3.5, .3, 1.4); }
  }, 61 + vi); });
def('crater_obus', 'Cráter de obús', 'terreno', 'nivel 18 · crater18', 'extraída', ['1,6 m', '2,6 m', '4 m'], [.7, 1.6], function (vi) { return runK(18, function () { crater18(0, 0, [1.6, 2.6, 4][vi]); }); }, { notas: 'decorativo a ras de suelo (sin colisión, igual que el original)' });
def('campo_crateres', 'Campo de cráteres (tierra de nadie)', 'terreno', 'nivel 17/18 · tierra de nadie (crater18 + restos)', 'extraída', ['5 cráteres', '9 cráteres con alambre'], [.7, 1.4],
  function (vi) { return runK(18, function () { var P_ = [[0, 0, 2.4], [7, 4, 1.6], [-6, 5, 2], [3, -8, 3], [-9, -5, 1.5], [12, -4, 1.8], [-13, 3, 2.2], [6, 11, 1.4], [-4, -13, 2.6]]; P_.slice(0, vi ? 9 : 5).forEach(function (q) { crater18(q[0], q[1], q[2]); if (q[2] > 2) cv18(q[0], q[1], 2.2); }); if (vi) { bx18(.08, 1.2, .08, 0x4a3a2a, -2, .6, 14); bx18(.08, 1.2, .08, 0x4a3a2a, 2, .6, 14); } }); });

/* ========================= TERRENO ========================= */
def('loma_escalonada', 'Loma rocosa transitable', 'terreno', 'nivel 17 · orilla sur del barranco (HILL17 / floor17)', 'extraída', ['original (r 32 m)', 'pequeña (r 16 m)'], [.5, 1.2],
  function (vi) { return runK(17, function () { var k = vi ? .5 : 1, st = [[30, .8], [24, 1.6], [18, 2.4], [12, 3.2], [7, 4]], lg = new T.CylinderGeometry(7 * k, 32 * k, 4.4, 14, 4), lp = lg.attributes.position; for (var i = 0; i < lp.count; i++) { var y = lp.getY(i); if (y > -2.1 && y < 2.1) { var kk = 1 + .08 * Math.sin(i * 1.7); lp.setX(i, lp.getX(i) * kk); lp.setZ(i, lp.getZ(i) * kk); } } lg.computeVertexNormals(); if (!lg.attributes.uv) lg.setAttribute('uv', new T.BufferAttribute(new Float32Array(lp.count * 2), 2));
    ge17(lg, 0x56503c, 0, 2.0, 0, 0, 0, 0, 1, 1, 1); st.forEach(function (s) { ob17(0, 0, s[0] * k, s[0] * k, s[1] - .45, 0, 1); });
    for (var j = 0; j < 12; j++) { var a = j / 12 * 6.283 + (j % 3) * .1, r = (4 + (j * 7 % 20)) * k, x = Math.cos(a) * r, z = Math.sin(a) * r, rr = (1 + (j % 3) * .5) * (k > .6 ? 1 : .6), hh = st.reduce(function (acc, s) { return Math.abs(x) < s[0] * k && Math.abs(z) < s[0] * k ? s[1] : acc; }, 0); rk17(x, hh + rr * .2, z, rr, rr * .8, rr, 0x6a6258, 0); ob17(x, z, rr * .7, rr * .7, hh + rr); }
    sb17(-4 * k, -6 * k, 4 * k, -6 * k, 1); cv17(0, -4.6 * k, 1.6); }); },
  { notas: 'huella de peldaños cuadrados; los escalones son cajas «step» como floor17 (loma 4 m)' });
def('plataforma_escalera', 'Plataforma elevada con escalera', 'terreno', 'rehecha · convención slab18/stairT18 (suelo pisable)', 'rehecha', ['1,5 m', '3 m', '4,5 m', '3 m con barandilla'], [.7, 1.4],
  function (vi) { return runMini(function (m, R) {
    var F = [1.5, 3, 4.5, 3][vi], n = Math.round(F / .38), run = .8, wd = 2;
    m.B(8, F - .3, 8, 0x6a5e50, 0, (F - .3) / 2 - .02, 0, 0, 'c'); m.B(8.2, .3, 8.2, 0x5a4a3a, 0, F - .15, 0, 0, 'c'); m.ob(0, 0, 4.1, 4.1, F - .45, F - .4);
    m.ob(0, 0, 4, 4, F - .6, 0);
    for (var i = 0; i < n; i++) { var w = (i + 1) * F / n, x = 4.4 + (n - 1 - i) * run; m.B(run + .02, w, wd, 0x7a6a58, x, w / 2, 0, 0, 'c'); m.ob(x, 0, run / 2, wd / 2, w - .45, w - .8, true); }
    if (vi === 3) { for (var s = -1; s <= 1; s += 2) { m.B(8.2, 1, .1, 0x5a4632, 0, F + .5, s * 4.05, 0, 'c'); m.ob(0, s * 4.05, 4.1, .1, F + 1, F - .45); } m.B(.1, 1, 8.2, 0x5a4632, -4.05, F + .5, 0, 0, 'c'); m.ob(-4.05, 0, .1, 4.1, F + 1, F - .45); }
  }, 71 + vi); },
  { notas: 'macizo debajo, suelo pisable a F (h = F−0,45); útil como estrado, cota de tiro o azotea' });
def('monticulo_arena', 'Duna / montículo transitable', 'terreno', 'nivel 10 · dunas del desierto (rehecha con peldaños)', 'rehecha', ['baja 1,2 m', 'alta 2,4 m'], [.6, 1.6],
  function (vi) { return runMini(function (m, R) {
    var Rd = [9, 14][vi], sy = .5, base = -4, geo = new T.SphereGeometry(Rd, 12, 7);
    m.G(geo, 0xd0b070, 0, base, 0, 0, 0, 0, 1.4, sy, 1, 'r');
    var hAt = function (rho) { var u = rho / (1.4 * Rd); return u >= 1 ? 0 : base + sy * Rd * Math.sqrt(1 - u * u); };
    for (var s = 2; s < 1.4 * Rd * .8; s += 1.6) { var h = hAt(s * 1.5); if (h > .4) m.ob(0, 0, s, s * .72, h - .45, 0, true); }
  }, 81 + vi); }, { notas: 'esfera aplanada hundida bajo el suelo; colisión escalonada elíptica (cajas step)' });
def('afloramiento_rocoso', 'Afloramiento rocoso (por bioma)', 'terreno', 'nivel 17/18 · rk17 (rocas facetadas)', 'extraída', ['gris estepa', 'arenisca (desierto)', 'nevado', 'musgo (costa)'], [.6, 1.8],
  function (vi) { return runMini(function (m, R) {
    var C = [[0x6a6258, 0x5a5048], [0xb89a6a, 0xa8895a], [0xd6dce2, 0x8a8a8a], [0x56604a, 0x4a4e44]][vi], n = 6;
    for (var i = 0; i < n; i++) { var a = i / n * 6.283 + R() * .5, d = i ? 2.2 + R() * 2.6 : 0, s = i ? .9 + R() * 1.4 : 2.6, x = Math.cos(a) * d, z = Math.sin(a) * d; m.G(gRock17(1), C[i % 2], x, s * .35, z, R() * 6, R() * 6, R() * .4, s, s * .75, s, 'r'); m.ob(x, z, s * .72, s * .72, s * .7); }
    m.cv(3.2, 0, 1.4);
  }, 91 + vi); });
def('roca_aislada', 'Roca facetada', 'terreno', 'nivel 17/18 · rk17', 'extraída', ['pequeña', 'mediana', 'grande 4 m'], [.6, 1.8],
  function (vi) { return runMini(function (m, R) { var s = [.9, 1.8, 3.6][vi]; m.G(gRock17(2), 0x6a6258, 0, s * .32, 0, R() * 6, R() * 6, R() * .4, s, s * .7, s, 'r'); m.ob(0, 0, s * .72, s * .72, s * .6); }, 95 + vi); });

/* ========================= VEGETACIÓN POR BIOMA ========================= */
function mergeG(list) {
  var pos = [], nor = [], col = [], idx = [], vo = 0;
  list.forEach(function (e) {
    var g = e.geo, P_ = g.attributes.position, N_ = g.attributes.normal, C_ = g.attributes.color, c = Math.cos(e.ry || 0), s = Math.sin(e.ry || 0), sc = e.sc || 1, tn = e.tint || 1, i;
    for (i = 0; i < P_.count; i++) { var x = P_.getX(i) * sc, y = P_.getY(i) * (e.sy || sc), z = P_.getZ(i) * sc; pos.push(e.x + x * c + z * s, y, e.z - x * s + z * c); var nx = N_.getX(i), ny = N_.getY(i), nz = N_.getZ(i); nor.push(nx * c + nz * s, ny, -nx * s + nz * c); col.push(C_ ? C_.getX(i) * tn : tn, C_ ? C_.getY(i) * tn : tn, C_ ? C_.getZ(i) * tn : tn); }
    if (g.index) for (i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + vo); else for (i = 0; i < P_.count; i++) idx.push(vo + i);
    vo += P_.count;
  });
  var bg = new T.BufferGeometry(); bg.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); bg.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); bg.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); bg.setIndex(new T.BufferAttribute(vo > 65000 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); bg.computeBoundingSphere(); return bg;
}
function arbolTpl(kinds, pts) { var t = newTpl(), D = dtl(); mats(); var cache = {}; var list = pts.map(function (p, i) { var k = kinds[i % kinds.length]; var g = cache[k] || (cache[k] = treeGeo18(k, D)); t.circ.push({ x: p[0], z: p[1], r: .38 * p[2] }); return { geo: g, x: p[0], z: p[1], sc: p[2], ry: p[3] || 0, tint: .85 + (i * 37 % 10) / 40 }; }); t.geo.push({ geo: mergeG(list), kind: 'v' }); return t; }
def('abeto_nevado', 'Abeto / pino por bioma boreal', 'vegetacion', 'nivel 18 · treeGeo18 (Bosque de Dravik)', 'extraída', ['abeto', 'pino silvestre', 'abeto joven'], [.6, 1.6],
  function (vi) { return arbolTpl([[0, 1, 0][vi]], [[0, 0, vi === 2 ? .7 : 1, 0]]); }, { notas: 'copa sin colisión (solo tronco, r 0,38 m)' });
def('bosquecillo', 'Bosquecillo (grupo fusionado en un solo dibujo)', 'vegetacion', 'nivel 18 · treeGeo18 (agrupado)', 'extraída', ['abetos 5', 'pinos 5', 'mixto 8'], [.7, 1.4],
  function (vi) { var P_ = [[0, 0, 1.1, 0], [4, 2, .9, 1], [-3.5, 3.5, 1.05, 2], [2.2, -4.2, .95, 3], [-5, -2.5, .85, 4], [7.5, -1, 1, 5], [-8, 3, .9, 6], [1, 8, 1, 7]]; var n = vi === 2 ? 8 : 5; return arbolTpl(vi === 0 ? [0] : vi === 1 ? [1] : [0, 1], P_.slice(0, n)); });
def('abedul', 'Abedul', 'vegetacion', 'nivel 18 · birch18', 'extraída', ['1 m', '1,3 m'], [.7, 1.5], function (vi) { return runK(18, function () { birch18(0, 0, [1, 1.3][vi]); }); });
def('seto_nevado', 'Seto con nieve', 'vegetacion', 'nivel 18 · hedge18 (Meseta de Varn)', 'extraída', ['6 m', '12 m'], [.7, 1.5], function (vi) { var L = [6, 12][vi]; return runK(18, function () { hedge18(-L / 2, 0, L / 2, 0); }); });
def('palmera_datilera', 'Palmera datilera', 'vegetacion', 'nivel 1 · palm (Nilo)', 'extraída', ['A', 'B', 'C'], [.7, 1.5], function () { return runLegacy(function () { palm(0, 0); }); });
def('palmeral', 'Palmeral (3 palmeras)', 'vegetacion', 'nivel 10 · palm ×3', 'extraída', ['original'], [.7, 1.3], LG(function () { palm(0, 0); palm(5.5, 3); palm(-4, 5.5); }));
def('arbol_muerto', 'Árbol muerto (campo de batalla)', 'vegetacion', 'nivel 3/10 · deadTree', 'extraída', ['A', 'B', 'C'], [.7, 1.5], function () { return runLegacy(function () { deadTree(0, 0); }); });
def('matorral', 'Matorral bajo (por bioma)', 'vegetacion', 'nuevo · estilo del kit (rk17 verde/seco/nevado)', 'rehecha', ['estepa seca', 'verde', 'nevado'], [.6, 1.6],
  function (vi) { return runMini(function (m, R) { var C = [[0x7a7040, 0x6a6238, 0x8a7e4a], [0x3e5a2c, 0x34502a, 0x48663a], [0xd6dce2, 0x3a4a34, 0xe4e9ef]][vi]; for (var i = 0; i < 6; i++) { var a = i * 1.1 + R(), d = i ? .7 + R() * .8 : 0, s = .55 + R() * .5; m.G(gRock17(1), C[i % 3], Math.cos(a) * d, s * .4, Math.sin(a) * d, R() * 6, R() * 6, 0, s * 1.1, s * .75, s * 1.1, 'r'); } m.circ(0, 0, .7); }, 101 + vi); });

/* ========================= EDIFICIOS DE LOS NIVELES ANTIGUOS ========================= */
function bIdxRun(vi, fn) { var b = bIdx; bIdx = vi; try { fn(); } finally { bIdx = b; } }
def('casa_nilo', 'Casa de adobe de Nilo', 'casa', 'nivel 1 · bldg (azotea / cúpula / anexo / columnata / torres)', 'extraída', ['azotea con ropa', 'cúpula verde', 'anexo con escalera', 'columnata', 'torres de esquina'], [.7, 1.4],
  function (vi) { return runLegacy(function () { bIdxRun(vi, function () { bldg(0, 0, 14, 11, 6, 1); }); }); }, { notas: 'maciza (puerta pintada); la variante «anexo» tiene escalera pisable' });
def('mezquita', 'Mezquita con minaretes', 'casa', 'nivel 1 · mosque', 'extraída', ['original'], [.6, 1.2], LG(function () { bIdxRun(3, function () { mosque(0, 0); }); }));
def('minarete', 'Minarete', 'casa', 'nivel 1 · minaret', 'extraída', ['original'], [.6, 1.3], LG(function () { minaret(0, 0); }));
def('choza_adobe', 'Choza / cobertizo', 'casa', 'nivel 9 · shack', 'extraída', ['pequeña', 'grande'], [.7, 1.5], function (vi) { return runLegacy(function () { if (vi) shack(0, 0, 10, 8, 5, 0xb08060); else shack(0, 0, 5, 4, 3, 0x9a8a6a); }); });
def('edificio_ruinas_calle', 'Edificio en ruinas (ciudad bombardeada)', 'casa', 'nivel 3 · ruinB', 'extraída', ['10 × 16 m', '12 × 22 m', '8 × 12 m'], [.7, 1.3],
  function (vi) { var w = [10, 12, 8][vi], h = [16, 22, 12][vi]; return runLegacy(function () { ruinB(0, 0, w, h, 1, brickT); }, { after: function (t) { t.obs.push({ x: 0, z: 0, hw: w / 2, hd: 11.25, h: h + 5 }); } }); }, { notas: 'maciza; fachada hacia −x' });
var N16save = { save: function () { var had = !!N16.smk; if (!had) N16.smk = []; return { had: had, n: N16.smk.length }; }, restore: function (s) { if (!s.had) N16.smk = undefined; else N16.smk.length = s.n; } };
def('iglesia_campanario', 'Iglesia con campanario', 'casa', 'nivel 16 · church31', 'extraída', ['original'], [.6, 1.2], function () { return runPBX(X16, function (q) { church31(q, 0, 0); }, N16save); }, { notas: 'puerta pintada (doble hoja decorativa)' });
def('ruina_piedra_16', 'Ruina de piedra con ventanas', 'casa', 'nivel 16 · ruin31', 'extraída', ['9 × 7 × 5 m', '14 × 9 × 6 m'], [.7, 1.4], function (vi) { return runPBX(X16, function (q) { var w = [9, 14][vi], d = [7, 9][vi], h = [5, 6][vi]; ruin31(q, 0, 0, w, d, h); }, N16save); });
def('casa_tejado_16', 'Casa de tejado a dos aguas (Taikin)', 'casa', 'nivel 16 · gable16', 'extraída', ['10 × 7', '14 × 8 clara'], [.7, 1.4], function (vi) { return runPBX(X16, function (q) { gable16(q, 0, 0, [10, 14][vi], [7, 8][vi], 3.4, [0x8a7a60, 0xb8a888][vi], [0x4a3a2a, 0x6a3a2a][vi]); }, N16save); });
def('bloque_pisos_16', 'Bloque de pisos con ventanas encendidas', 'casa', 'nivel 16 · block16', 'extraída', ['3 plantas', '5 plantas'], [.7, 1.3], function (vi) { return runPBX(X16, function (q) { block16(q, 0, 0, 15, 9, [3, 5][vi], [0x6a6a66, 0x7a6a5a][vi]); }, N16save); });
def('fabrica_chimeneas', 'Fábrica con chimeneas', 'casa', 'nivel 16 · factory16', 'extraída', ['1 chimenea', '2 chimeneas'], [.6, 1.2], function (vi) { return runPBX(X16, function (q) { factory16(q, 0, 0, 24, 14, { ch: vi + 1 }); }, N16save); });
var L14save = { save: function () { var o = {}; Object.keys(L14).forEach(function (k) { o[k] = Array.isArray(L14[k]) ? L14[k].length : L14[k]; }); return o; }, restore: function (o) { Object.keys(L14).forEach(function (k) { if (!(k in o)) delete L14[k]; else if (Array.isArray(L14[k])) L14[k].length = o[k]; else L14[k] = o[k]; }); } };
def('edificio_apartamentos', 'Edificio de viviendas de 5 plantas (transitable)', 'casa', 'nivel 14 · apt14 (escaleras, forjados, vanos reales)', 'extraída', ['original'], [.6, 1.2],
  function () { return runPBX(X14, function (q) { apt14(q); }, { oz: -444, save: L14save.save, restore: L14save.restore }); }, { notas: 'interior caminable de 5 plantas con escaleras de dos tramos; puerta trasera cerrada (decorativa); puestos de tirador del nivel 14 no incluidos' });
def('catedral_ruinas', 'Catedral con torres', 'casa', 'nivel 14 · cath14', 'extraída', ['original'], [.5, 1.2],
  function () { return runPBX(X14, function (q) { cath14(q); }, { ox: -36, oz: -525, save: L14save.save, restore: L14save.restore }); });
def('palacio_real', 'Palacio con jardines y mástil', 'casa', 'nivel 14 · palace14', 'extraída', ['original'], [.5, 1.2],
  function () { return runPBX(X14, function (q) { palace14(q); }, { oz: -690, save: L14save.save, restore: L14save.restore }); });
def('tranvia_volcado', 'Tranvía volcado', 'vehiculo', 'nivel 14 · tram14', 'extraída', ['de pie', 'volcado'], [.7, 1.3], function (vi) { return runLegacy(function () { tram14(null, 0, 0, 0, !!vi); }, { dx: X14, save: L14save.save, restore: L14save.restore, stat: false, after: function (t) { t.obs.length = 0; if (vi) t.obs.push({ x: -1.55, z: 0, hw: 1.9, hd: 5.2, h: 2.6 }); else t.obs.push({ x: 0, z: 0, hw: 1.4, hd: 5.2, h: 2.8 }); } }); });
def('coche_calcinado', 'Coche calcinado', 'vehiculo', 'nivel 14 · car14', 'extraída', ['original'], [.8, 1.4], function () { return runPBX(X14, function (q) { car14(q, 0, 0, 0); }, { save: function () { return typeof smokePts14 !== 'undefined' ? smokePts14.length : 0; }, restore: function (n) { if (typeof smokePts14 !== 'undefined') smokePts14.length = n; } }); });

/* ========================= RUINAS Y EDIFICIOS (rehechas) ========================= */
function muroRuinas(m, R, cx, cz, len, alongX, h, t, ruin, col, ops, soot) {
  var i; ops = (ops || []).slice().sort(function (a, b) { return a.c - b.c; });
  var segs = [], cur = -len / 2;
  ops.forEach(function (o) { if (o.c - o.w / 2 > cur) segs.push([cur, o.c - o.w / 2, null]); segs.push([o.c - o.w / 2, o.c + o.w / 2, o]); cur = o.c + o.w / 2; });
  if (cur < len / 2) segs.push([cur, len / 2, null]);
  segs.forEach(function (sg) {
    var a = sg[0], b = sg[1], o = sg[2], l = b - a, n = Math.max(1, Math.round(l / 1.5)), sl = l / n;
    for (i = 0; i < n; i++) {
      var u = a + (i + .5) * sl, hh = o ? h * (1 - ruin * R() * .5) : h * (1 - ruin * R() * .85), x = alongX ? cx + u : cx, z = alongX ? cz : cz + u, sw = alongX ? sl : t, sd = alongX ? t : sl, hw = sw / 2, hd = sd / 2;
      if (o) { if (o.y0 > 0) { m.B(sw, o.y0, sd, col, x, o.y0 / 2, z, 0, 'c'); m.ob(x, z, hw, hd, o.y0); } if (hh > o.y1 + .3) { m.B(sw, hh - o.y1, sd, col, x, (hh + o.y1) / 2, z, 0, 'c'); m.ob(x, z, hw, hd, hh, o.y1); } }
      else { m.B(sw, hh, sd, col, x, hh / 2, z, 0, 'c'); m.ob(x, z, hw, hd, hh); if (soot && R() < .35) m.B(alongX ? sl * .7 : .03, Math.min(hh, 1.4), alongX ? .03 : sl * .7, 0x2a2622, alongX ? x : x + (cz > 0 ? 1 : -1) * (t / 2 + .01), hh * .6, alongX ? z + (cz > 0 ? 1 : -1) * (t / 2 + .01) : z); }
    }
  });
}
function casaRuina(m, R, o) {
  var w = o.w, d = o.d, h = o.h, t = .45, col = o.col, wins = function (len, ruin) { var r = [], n = Math.max(1, Math.floor(len / 3)); for (var i = 0; i < n; i++) r.push({ c: -len / 2 + (i + .5) * len / n, w: 1, y0: .9, y1: 2.2 }); return r; };
  var rn = o.ruin, rr = function (k) { return Array.isArray(rn) ? rn[k] : rn; };
  muroRuinas(m, R, 0, -d / 2 + t / 2, w, true, h, t, rr(0), col, wins(w), 1);
  muroRuinas(m, R, 0, d / 2 - t / 2, w, true, h, t, rr(1), col, [{ c: -w * .15, w: 1.3, y0: 0, y1: 2.2 }].concat(wins(w).filter(function (q) { return Math.abs(q.c + w * .15) > 1.8; })), 1);
  muroRuinas(m, R, -w / 2 + t / 2, 0, d - 2 * t, false, h, t, rr(2), col, [{ c: 0, w: 1, y0: .9, y1: 2.2 }], 1);
  muroRuinas(m, R, w / 2 - t / 2, 0, d - 2 * t, false, h, t, rr(3), col, [{ c: 0, w: 1, y0: .9, y1: 2.2 }], 1);
  m.B(w - .6, .08, d - .6, 0x4a3a2c, 0, .04, 0, 0, 'c');
  for (var i = 0; i < o.rub; i++) { var x = (R() - .5) * (w - 1.5), z = (R() - .5) * (d - 1.5), s = .4 + R() * .9, hh = .25 + R() * .45; m.B(s, hh, s * (.6 + R() * .8), [0x6a6052, 0x7a6e60, 0x5a5248][i % 3], x, hh / 2, z, R() * 3, 'c', (R() - .5) * .4); if (s > .9) m.ob(x, z, s * .4, s * .4, hh * .8, 0, true); }
  if (o.beams) for (var k = 0; k < 3; k++) { m.B(.25, .22, d * .8, 0x3a2a1c, -w / 2 + 1.4 + k * 2.2, .5 + R() * .3, 0, 0, 'r', .25 + R() * .2, .1); m.ob(-w / 2 + 1.4 + k * 2.2, 0, .15, d * .35, .7, 0, true); }
  m.cv(w / 2 + 1, d / 2 + 1, 1.3); m.cv(-w / 2 - 1, -d / 2 - 1, 1.3);
}
def('casa_sin_techo', 'Casa sin techo (muros con vanos reales, caminable)', 'casa', 'rehecha · ruina de aldea (kit de muros con vanos, sin techo)', 'rehecha', ['piedra 9 × 6', 'ladrillo 10 × 7', 'granero 14 × 8'], [.7, 1.4],
  function (vi) { return runMini(function (m, R) { var a = [[9, 6, 3.2, 0x8a8478], [10, 7, 3.4, 0x8e4632], [14, 8, 4, 0x7a6e60]][vi]; casaRuina(m, R, { w: a[0], d: a[1], h: a[2], col: a[3], ruin: .18, rub: 6, beams: 1 }); }, 111 + vi); },
  { notas: 'ventanas = alféizar + dintel con hueco real (se salta por la ventana); la puerta es un vano libre' });
def('casa_ruinas', 'Casa en ruinas', 'casa', 'rehecha · ruina (muros derrumbados, escombros)', 'rehecha', ['muros bajos', 'esquina en pie', 'cimientos y escombros'], [.7, 1.4],
  function (vi) { return runMini(function (m, R) { casaRuina(m, R, { w: 9, d: 6.5, h: 3.4, col: [0x8a8478, 0x7a6e60, 0x6a6052][vi], ruin: [[.55, .6, .5, .6], [.9, .1, .9, .1], .92][vi], rub: [12, 14, 20][vi], beams: vi < 2 }); }, 121 + vi); });
def('edificio_urbano_ruina', 'Edificio urbano en ruinas (fachada)', 'casa', 'nivel 14 · bld14 (rehecha, macizo con fachada rota)', 'rehecha', ['4 pisos esquina caída', '3 pisos fachada rota'], [.7, 1.3],
  function (vi) { return runMini(function (m, R) {
    var fl = [4, 3][vi], w = 14, d = 10, H = 3.2, C = [0x8a7a66, 0x9a8a74][vi], hh = fl * H, cut = vi === 0 ? w * .35 : w * .2;
    m.B(w - cut, hh, d, C, -cut / 2, hh / 2, 0, 0, 'c'); m.ob(-cut / 2, 0, (w - cut) / 2, d / 2, hh);
    var h2 = hh - H * (vi === 0 ? 1 : .6); m.B(cut, h2, d, C, (w - cut) / 2, h2 / 2, 0, 0, 'c'); m.ob((w - cut) / 2, 0, cut / 2, d / 2, h2);
    for (var f = 0; f < fl; f++) { var y = f * H + 1.7; for (var i = 0; i < 4; i++) { var x = -w / 2 + 1.8 + i * 3.1; if (x > w / 2 - cut - .3 && f >= fl - 1 - (vi === 0 ? 1 : 0)) continue; m.B(1.1, 1.6, .1, 0x14161a, x, y, d / 2 + .02, 0, 'c'); m.B(1.5, .12, .2, 0x6a5e50, x, y - .85, d / 2 + .06, 0, 'c'); } m.B(w + .2, .15, d + .2, 0x5a5248, 0, f * H + .08, 0, 0, 'c'); }
    for (var k = 0; k < 7; k++) { var jw = .8 + R() * 1.6, jh = .5 + R() * 1.1; m.B(jw, jh, 1 + R() * 2, C, w / 2 - cut + (R() - .5) * 4, h2 + jh / 2, (R() - .5) * d * .7, R(), 'c'); }
    for (var q = 0; q < 8; q++) { var rx = (R() - .5) * (w + 4), rz = d / 2 + 1.5 + R() * 3, s = .5 + R() * 1.1; m.B(s, s * .5, s * .8, 0x6a6052, rx, s * .25, rz, R() * 3, 'c'); if (s > .9) m.ob(rx, rz, s * .4, s * .4, s * .4, 0, true); }
    m.cv(0, d / 2 + 2.5, 1.6); m.cv(-w / 2 - 1.5, 0, 1.6);
  }, 131 + vi); }, { notas: 'maciza (sin interior); perfil quebrado con colisión por tramos' });

/* ========================= ARMAS Y MAQUINARIA ESTÁTICA ========================= */
def('canon_campana', 'Cañón de campaña', 'arma', 'nivel 1 · PR.cannon', 'extraída', ['original'], [.8, 1.4], LG(function () { PR.cannon(0, 0, 0); }));
def('canon_krupp', 'Cañón Krupp con ruedas', 'arma', 'nivel 10 · mkKrupp', 'extraída', ['original'], [.8, 1.4], LG(function () { var g = mkKrupp(); if (!g.parent) scene.add(g); }, { stat: false, after: function (t) { t.circ.push({ x: 0, z: .6, r: 1.6 }); } }), { notas: 'sin animación de retroceso' });
def('mortero_campana', 'Mortero de trinchera', 'arma', 'nivel 10 · mkMortar', 'extraída', ['original'], [.8, 1.4], LG(function () { var g = mkMortar(); if (!g.parent) scene.add(g); }, { stat: false, after: function (t) { t.circ.push({ x: 0, z: 0, r: .6 }); } }));
def('vagon_carga', 'Vagón de carga de madera', 'vehiculo', 'nivel 9 · wagon9', 'extraída', ['original'], [.8, 1.3], LG(function () { wagon9(0, 0, 0, 0); }, { stat: false }));
def('locomotora_vapor', 'Locomotora de vapor 2-6-0', 'vehiculo', 'nivel 9 · locomotive9', 'extraída', ['original'], [.8, 1.3], LG(function () { locomotive9(0, 0); }, { stat: false }));
def('vagon_cisterna', 'Vagón cisterna', 'vehiculo', 'nivel 11 · tankCar', 'extraída', ['original'], [.8, 1.3], LG(function () { tankCar(0, 0); }, { stat: false }));
def('bomba_petroleo', 'Balancín de bombeo de petróleo', 'utileria', 'nivel 11 · pumpjack', 'extraída', ['original'], [.8, 1.3], LG(function () { pumpjack(0, 0, 0); }, { stat: false }), { notas: 'estático (sin balanceo)' });

/* ========================= PIEZAS «DIRECTAS» (se construyen en su lugar, sin giro ni escala) ========================= */
PZ._bk = PZ._bk || [];
function hookBK() {
  if (PZ._bkHook || typeof window.update !== 'function') return; PZ._bkHook = 1;
  var _u = window.update;
  window.update = function (dt) { var r = _u.apply(this, arguments); try { if (PZ._bk.length && typeof level !== 'undefined' && level !== 8 && typeof doorsUpd === 'function') doorsUpd(dt); } catch (e) { } return r; };
}
(function () {
  var p = { id: 'bunker_nilo', nombre: 'Búnker de hormigón del fuerte (puerta automática, interior amueblado)', cat: 'fortif', origen: 'nivel 8 · bunker8', estado: 'extraída',
    params: { variante: ['puerta al este', 'puerta al oeste'], escala: [1, 1] }, costo: COSTOS.bunker_nilo ? { tris: COSTOS.bunker_nilo[0], draws: COSTOS.bunker_nilo[1] } : { tris: 0, draws: 0 }, costoD: {}, _cache: {}, directa: true,
    notas: 'se construye en el lugar (no admite escala; el giro solo elige el lado de la puerta). La puerta se abre sola con la IA y el jugador; fuera del nivel 8 la anima un gancho de update propio.' };
  p.vi = function (v) { if (typeof v === 'string') v = p.params.variante.indexOf(v); return v === 1 ? 1 : 0; };
  p.plantilla = function () { return { tris: p.costo.tris, draws: p.costo.draws, verts: 0, bb: [-7, -5, 7, 5, 4], obs: [], circ: [], cov: [], doors: [] }; };
  p.crear = function (x, z, ry, opts) {
    opts = opts || {}; var side = opts.variante !== undefined ? (p.vi(opts.variante) ? -1 : 1) : (Math.cos(ry || 0) >= 0 ? 1 : -1);
    var n0 = scene.children.length, b0 = obstB.length, c0 = covers.length, o0 = obst.length, k0 = BK.length, DA = DAx(), nC = DA ? DA.cand.length : 0, id = 'pz' + (++UID);
    bunker8(x, z, side, id);
    if (DA) DA.cand.length = Math.min(DA.cand.length, nC);
    var nodes = scene.children.slice(n0), obs = obstB.slice(b0).concat(obst.slice(o0)), cov = covers.slice(c0), bk = BK.slice(k0), tris = 0, draws = 0;
    nodes.forEach(function (n) { n.traverse(function (m) { if (m.isMesh) { draws++; var g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); });
    p.costo = { tris: Math.round(tris), draws: draws }; var vv = p.vi(opts.variante), DD = dtl(); p._cache[vv + '|' + DD] = { tris: tris, draws: draws, verts: 0, obs: obs, circ: [], doors: bk, bb: [-7, -5, 7, 5, 4, 0] }; p.costoD[DD] = { tris: Math.round(tris), draws: draws, verts: 0, obs: obs.length };
    var g = new T.Group(); g.name = 'pz50_bunker_nilo'; nodes.forEach(function (n) { g.add(n); }); scene.add(g); /* g en el origen: los nodos ya están en coordenadas de mundo */
    PZ._bk.push(id); hookBK();
    var r = { id: p.id, g: g, ob: obs, cov: cov, doors: bk.map(function (b) { return b.door; }), x: x, z: z, ry: side > 0 ? 0 : PI, escala: 1, quitada: false, mundo: true };
    r.quitar = function () {
      if (r.quitada) return; r.quitada = true;
      if (g.parent) g.parent.remove(g);
      obs.forEach(function (o) { var i = obstB.indexOf(o); if (i >= 0) obstB.splice(i, 1); i = obst.indexOf(o); if (i >= 0) obst.splice(i, 1); });
      cov.forEach(function (c) { var i = covers.indexOf(c); if (i >= 0) covers.splice(i, 1); });
      bk.forEach(function (b) { var i = BK.indexOf(b); if (i >= 0) BK.splice(i, 1); });
      var i2 = PZ._bk.indexOf(id); if (i2 >= 0) PZ._bk.splice(i2, 1);
      if (typeof NV !== 'undefined') NV.sig = '';
    };
    if (typeof NV !== 'undefined') NV.sig = '';
    return r;
  };
  PZ.reg(p);
})();

/* ========================= GRANJA (nivel 13) y ALAMBRADA DEL CAMPAMENTO (nivel 11) ========================= */
var W13save = { save: function () { return typeof W13 !== 'undefined' && W13.obs ? W13.obs.length : 0; }, restore: function (n) { if (typeof W13 !== 'undefined' && W13.obs) W13.obs.length = n; } };
def('granero_dos_plantas', 'Granero de dos plantas con escalera y henil', 'casa', 'nivel 13 · barn13', 'extraída', ['original'], [.6, 1.3],
  function () { return runPBX(X13, function (q) { barn13(q); }, { ox: 30, oz: -190, save: W13save.save, restore: W13save.restore }); },
  { notas: 'interior caminable: planta baja, henil a 3,2 m con escalera (stair22); puerta decorativa' });
def('granja_completa', 'Granja completa (casa de 2 plantas, galpón, corrales, pozo, cerca)', 'casa', 'nivel 13 · farm13', 'extraída', ['original'], [.5, 1.1],
  function () { return runPBX(X13, function (q) { farm13(q); }, { oz: -290, save: W13save.save, restore: W13save.restore }); },
  { notas: 'conjunto de 90 × 80 m; muy grande para colocar a mano (usar escala ≤ 0,8 o desarmar)' });
(function () {
  var p = { id: 'drahtverhau_eis', nombre: 'Alambrada Drahtverhau (campamento EISENMARK)', cat: 'fortif', origen: 'nivel 11 · EIS50.mod.campo.wire (eis_campo_v50)', estado: 'extraída',
    params: { variante: ['10 × 3 m', '16 × 4 m'], escala: [1, 1] }, costo: COSTOS.drahtverhau_eis ? { tris: COSTOS.drahtverhau_eis[0], draws: COSTOS.drahtverhau_eis[1] } : { tris: 0, draws: 1 }, costoD: {}, _cache: {}, directa: true,
    notas: 'llama a la API pública del campamento; sin giro ni escala (eje X); se puede pasar arrastrándose (colisión con y0 0,58)' };
  p.vi = function (v) { if (typeof v === 'string') v = p.params.variante.indexOf(v); return v === 1 ? 1 : 0; };
  p.plantilla = function () { return { tris: p.costo.tris, draws: p.costo.draws, verts: 0, bb: [-8, -2, 8, 2, 1.4, 0], obs: [], circ: [], cov: [], doors: [] }; };
  p.crear = function (x, z, ry, opts) {
    var C = window.EIS50 && window.EIS50.mod && window.EIS50.mod.campo; if (!C || !C.wire) throw new Error('EIS50.mod.campo.wire no disponible (módulo eis_campo_v50 no cargado)');
    opts = opts || {}; var v = p.vi(opts.variante), b0 = obstB.length, DA = DAx(), nC = DA ? DA.cand.length : 0;
    var g = C.wire(x, z, v ? 16 : 10, v ? 4 : 3); if (DA) DA.cand.length = Math.min(DA.cand.length, nC);
    var obs = obstB.slice(b0), tris = 0, draws = 0; g.traverse(function (m) { if (m.isMesh) { draws++; var gg = m.geometry; tris += (gg.index ? gg.index.count : gg.attributes.position.count) / 3; } });
    p.costo = { tris: Math.round(tris), draws: draws }; p._cache[v + '|' + dtl()] = { tris: tris, draws: draws, verts: 0, obs: obs, circ: [], doors: [], bb: [-8, -2, 8, 2, 1.4, 0] }; p.costoD[dtl()] = { tris: Math.round(tris), draws: draws, verts: 0, obs: obs.length };
    var r = { id: p.id, g: g, ob: obs, cov: [], doors: [], x: x, z: z, ry: 0, escala: 1, quitada: false, mundo: true };
    r.quitar = function () { if (r.quitada) return; r.quitada = true; if (g.parent) g.parent.remove(g); obs.forEach(function (o) { var i = obstB.indexOf(o); if (i >= 0) obstB.splice(i, 1); }); if (typeof NV !== 'undefined') NV.sig = ''; };
    if (typeof NV !== 'undefined') NV.sig = ''; return r;
  };
  PZ.reg(p);
})();

def('media_luna_sacos', 'Nido de sacos en media luna', 'trinchera', 'nivel 8 · emplace (fuerte de Nilo)', 'extraída', ['3 sacos', '5 sacos', '7 sacos'], [.7, 1.4],
  function (vi) { return runLegacy(function () { emplace(0, 0, Math.PI, [3, 5, 7][vi]); }); }, { notas: 'abierto hacia −z; sacos grandes con textura sackT' });

//@@CATALOGO@@
})();
