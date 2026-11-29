/* ===========================================================================
   v50 · eis_campo_v50 · «EISENMARK en Tokovsky» — entornos del campamento (nivel 11)
   Edificios militar-industriales centroeuropeos, Ehrenhof, trinchera de práctica por segmentos,
   Panzergraben, Drahtverhau, carteles (atlas único), humo de chimeneas. Todo en coordenadas del
   spec (docs/EISENMARK_TOKOVSKY_SPEC.md §3/§4.3). Publica EIS50.mod.campo:
     sign(x,z,texto,ry) · smokeStack(x,z,h) · buildings() · labelExisting() · segment(x,z,ry,o) · nest(x,z,ry,o)
     panzergraben() · wire(x,z,w,d) · ehrenhofSlots() · canPlace(x,z,ry,tipo) · stats() · pos
   x,z de la API = coordenadas ABSOLUTAS de mundo (X11 ya sumado); EIS50.A/abs() da las del plano.
   Geometría: un constructor propio (color por vértice, UV en metros) fusiona por textura y por sector
   (≈5–11 llamadas por sector, el sector se oculta por distancia). Nada se crea por cuadro.
   Colisión: obstB/obst/covers (AABB; techos con y0). Terreno plano: no hay excavación real, la
   trinchera es un pasillo entre parapetos con banqueta (step) que usa el sistema de pisos existente.
   =========================================================================== */
(function () {
'use strict';
if (typeof T === 'undefined' || !window.EIS50) return;
if (typeof obstB === 'undefined' || typeof scene === 'undefined' || typeof X11 === 'undefined') return;
const E = window.EIS50, X = E.X, HY = Math.hypot, PI = Math.PI, HP = PI / 2;
const DET = () => (typeof G !== 'undefined' && G.detail !== undefined) ? G.detail : 1;
const API = E.mod.campo = { v: 1, built: false, sectors: {}, pos: {}, segs: [], err: 0 };

/* ------------------------------------------------------------------ paleta (canon §12) */
const BR = 0xb9aaa0, STN = 0x9aa3ad, STN2 = 0xb0b6bc, WD = 0x8e6e4e, WDD = 0x4a3b2d, CH = 0x26292c, SL = 0x3c4654, GRN = 0x7a1a24,
  OC = 0xc9a23a, STL = 0x6c7076, EA = 0x4a3a28, EAD = 0x2c2218, HG = 0x4f6272, CNV = 0xcbbf9a, WIN = 0x0e131a, LIME = 0xe2dcc6,
  COAL = 0x14130f, CRM = 0xe8dfc6, TIN = 0x7a8088, DRK = 0x1a1d21, LEA = 0x3a2414;

/* ------------------------------------------------------------------ constructor de geometría fusionada */
const rgbC = {}, rgb = h => rgbC[h] || (rgbC[h] = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]);
const TS = { brick: 2, stone: 3, wood: 1.5, steel: 1.5, conc: 2.5, plaster: 3, tile: 2, canvas: 1.5, cob: 2.5, flat: 1, glow: 1, sign: 1 };
const TEXF = { brick: () => brickT, stone: () => stoneTex, wood: () => woodTex, steel: () => steelT, conc: () => concT, plaster: () => plasterT, tile: () => tileT, canvas: () => canvasT, cob: () => cobT };
const MATS = {};
function mat(k) {
  if (MATS[k]) return MATS[k]; let m;
  if (k === 'flat') m = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
  else if (k === 'glow') m = new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
  else if (k === 'sign') { atInit(); m = new T.MeshLambertMaterial({ color: 0xffffff, map: AT.tex, vertexColors: true }); }
  else { let t = null; try { t = TEXF[k](); } catch (e) {} if (t) { t = t.clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; } m = new T.MeshLambertMaterial({ color: 0xffffff, map: t, vertexColors: true }); }
  return MATS[k] = m;
}
const newB = () => ({ m: new Map(), tag: null });
function arr(b, k) { let a = b.m.get(k); if (!a) b.m.set(k, a = { p: [], n: [], u: [], c: [], i: [], t: {} }); return a; }
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const pt = (c, a, sa, b, sb, d, sd) => [c[0] + a[0] * sa + b[0] * sb + (d ? d[0] * sd : 0), c[1] + a[1] * sa + b[1] * sb + (d ? d[1] * sd : 0), c[2] + a[2] * sa + b[2] * sb + (d ? d[2] * sd : 0)];
function emit(b, k, col, P, ih, uvr) {   /* polígono convexo de 3 o 4 puntos; ih = punto interior para orientar; uvr = [u0,v0,u1,v1] */
  const a = arr(b, k), cl = rgb(col), ts = TS[k] || 1;
  let n = nrm(crs(sub3(P[1], P[0]), sub3(P[P.length - 1], P[0]))), idx = P.map((_, i) => i);
  if (ih) { const m = [(P[0][0] + P[2][0]) / 2 - ih[0], (P[0][1] + P[2][1]) / 2 - ih[1], (P[0][2] + P[2][2]) / 2 - ih[2]]; if (P.length === 3) { m[0] = (P[0][0] + P[1][0] + P[2][0]) / 3 - ih[0]; m[1] = (P[0][1] + P[1][1] + P[2][1]) / 3 - ih[1]; m[2] = (P[0][2] + P[1][2] + P[2][2]) / 3 - ih[2]; } if (dot3(n, m) < 0) { idx.reverse(); n = [-n[0], -n[1], -n[2]]; } }
  const e1 = nrm(sub3(P[idx[1]], P[idx[0]])); let e2 = sub3(P[idx[P.length - 1]], P[idx[0]]); const pr = dot3(e2, e1); e2 = nrm([e2[0] - e1[0] * pr, e2[1] - e1[1] * pr, e2[2] - e1[2] * pr]);
  const base = a.p.length / 3;
  for (let j = 0; j < idx.length; j++) {
    const p = P[idx[j]]; a.p.push(p[0], p[1], p[2]); a.n.push(n[0], n[1], n[2]); a.c.push(cl[0], cl[1], cl[2]);
    if (uvr) { const q = [[uvr[0], uvr[1]], [uvr[2], uvr[1]], [uvr[2], uvr[3]], [uvr[0], uvr[3]]][P.length === 4 ? j : j]; a.u.push(q[0], q[1]); } else a.u.push(dot3(p, e1) / ts, dot3(p, e2) / ts);
  }
  const ids = P.length === 3 ? [base, base + 1, base + 2] : [base, base + 1, base + 2, base, base + 2, base + 3];
  if (b.tag) { const t = a.t[b.tag] || (a.t[b.tag] = [a.i.length, 0]); t[1] = a.i.length + ids.length - t[0]; }
  for (const i of ids) a.i.push(i);
}
/* uv de cuadrilátero con flip: si ih invierte, uvr se invierte con el orden; para carteles se pasa sin ih */
function obb(b, k, col, c, u, w, hx, hy, hz, bot) {
  const v = crs(w, u);
  emit(b, k, col, [pt(c, w, hz, u, -hx, v, -hy), pt(c, w, hz, u, hx, v, -hy), pt(c, w, hz, u, hx, v, hy), pt(c, w, hz, u, -hx, v, hy)]);
  emit(b, k, col, [pt(c, w, -hz, u, hx, v, -hy), pt(c, w, -hz, u, -hx, v, -hy), pt(c, w, -hz, u, -hx, v, hy), pt(c, w, -hz, u, hx, v, hy)]);
  emit(b, k, col, [pt(c, u, hx, w, hz, v, -hy), pt(c, u, hx, w, -hz, v, -hy), pt(c, u, hx, w, -hz, v, hy), pt(c, u, hx, w, hz, v, hy)]);
  emit(b, k, col, [pt(c, u, -hx, w, -hz, v, -hy), pt(c, u, -hx, w, hz, v, -hy), pt(c, u, -hx, w, hz, v, hy), pt(c, u, -hx, w, -hz, v, hy)]);
  emit(b, k, col, [pt(c, v, hy, w, -hz, u, -hx), pt(c, v, hy, w, hz, u, -hx), pt(c, v, hy, w, hz, u, hx), pt(c, v, hy, w, -hz, u, hx)]);
  if (bot) emit(b, k, col, [pt(c, v, -hy, u, -hx, w, -hz), pt(c, v, -hy, u, hx, w, -hz), pt(c, v, -hy, u, hx, w, hz), pt(c, v, -hy, u, -hx, w, hz)]);
}
function boxB(b, k, col, cx, y0, cz, sx, sy, sz, ry, bot) {
  ry = ry || 0; const cs = Math.cos(ry), sn = Math.sin(ry);
  obb(b, k, col, [cx, y0 + sy / 2, cz], [cs, 0, -sn], [sn, 0, cs], sx / 2, sy / 2, sz / 2, bot);
}
function bar(b, k, col, p0, p1, t) {
  const d = sub3(p1, p0), L = Math.hypot(d[0], d[1], d[2]); if (L < .01) return;
  const u = [d[0] / L, d[1] / L, d[2] / L], hp = Math.abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0], w = nrm(crs(u, hp));
  obb(b, k, col, [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2], u, w, L / 2, t / 2, t / 2, true);
}
function cyl(b, k, col, p0, p1, r0, r1, seg, caps) {
  const d = sub3(p1, p0), L = Math.hypot(d[0], d[1], d[2]); if (L < .01) return; const u = [d[0] / L, d[1] / L, d[2] / L];
  const hp = Math.abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0], e1 = nrm(crs(u, hp)), e2 = crs(u, e1), mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
  const ring = (c, r, i) => { const a = i / seg * 6.2832, ca = Math.cos(a), sa = Math.sin(a); return [c[0] + (e1[0] * ca + e2[0] * sa) * r, c[1] + (e1[1] * ca + e2[1] * sa) * r, c[2] + (e1[2] * ca + e2[2] * sa) * r]; };
  for (let i = 0; i < seg; i++) {
    const a0 = ring(p0, r0, i), a1 = ring(p0, r0, i + 1), b1 = ring(p1, r1, i + 1), b0 = ring(p1, r1, i);
    if (r1 < .001) emit(b, k, col, [a0, a1, b0], mid); else if (r0 < .001) emit(b, k, col, [a0, b1, b0], mid); else emit(b, k, col, [a0, a1, b1, b0], mid);
    if (caps && r1 > .001) emit(b, k, col, [p1, b0, b1], mid);
    if (caps && caps > 1 && r0 > .001) emit(b, k, col, [p0, a1, a0], mid);
  }
}
const cylV = (b, k, col, x, y0, z, r0, r1, h, seg, caps) => cyl(b, k, col, [x, y0, z], [x, y0 + h, z], r0, r1, seg || 8, caps);
function finish(b, g, name) {
  const st = { calls: 0, verts: 0, tris: 0 };
  for (const [k, a] of b.m) {
    if (!a.p.length) continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(a.p, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(a.n, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(a.u, 2)); geo.setAttribute('color', new T.Float32BufferAttribute(a.c, 3));
    geo.setIndex(a.i.length > 65000 ? new T.Uint32BufferAttribute(a.i, 1) : new T.Uint16BufferAttribute(a.i, 1)); geo.computeBoundingSphere();
    const m = new T.Mesh(geo, mat(k)); m.name = (name || 'campo') + ':' + k; m.userData.k = k; m.userData.tags = a.t; g.add(m);
    st.calls++; st.verts += a.p.length / 3; st.tris += a.i.length / 3;
  }
  return st;
}

/* ------------------------------------------------------------------ colisión */
const COLS = [];
function addCol(x, z, hw, hd, h, o) {
  const c = Object.assign({ x, z, hw, hd, h }, o || {}); obstB.push(c); COLS.push(c);
  if (c.cover) { delete c.cover; covers.push({ x, z, r: Math.max(hw, hd) + .8 }); }
  return c;
}
const rm = (arr_, o) => { const i = arr_.indexOf(o); if (i >= 0) arr_.splice(i, 1); };
function frame(cx, cz, q) {
  q = ((q % 4) + 4) % 4; const cs = [1, 0, -1, 0][q], sn = [0, 1, 0, -1][q];
  const F = { cx, cz, q, ry: q * HP, cs, sn,
    P(lx, lz) { return [cx + lx * cs + lz * sn, cz - lx * sn + lz * cs]; },
    box(b, k, col, lx, lz, sx, sy, sz, y0, ra) { const p = F.P(lx, lz); boxB(b, k, col, p[0], y0 || 0, p[1], sx, sy, sz, F.ry + (ra || 0)); },
    col(lx, lz, sx, sz, h, o) { const p = F.P(lx, lz), sw = q & 1; return addCol(p[0], p[1], (sw ? sz : sx) / 2, (sw ? sx : sz) / 2, h, o); },
    /* panel vertical sobre el plano que pasa por (px,pz) local con normal local (ang: 0=+z, HP=+x, PI=-z, -HP=-x) */
    Q(b, k, col, px, pz, ang, s0, s1, y0, y1, uvr) { const A = ang + F.ry, nx = Math.sin(A), nz = Math.cos(A), ax = nz, az = -nx, p = F.P(px, pz); return quadW(b, k, col, p[0], p[1], ax, az, s0, s1, y0, y1, uvr); }
  };
  return F;
}
function quadW(b, k, col, x, z, ax, az, s0, s1, y0, y1, uvr) {   /* panel vertical mirando a la normal (az,-ax)->(sin,cos) */
  emit(b, k, col, [[x + ax * s0, y0, z + az * s0], [x + ax * s1, y0, z + az * s1], [x + ax * s1, y1, z + az * s1], [x + ax * s0, y1, z + az * s0]], null, uvr);
}
function quadWY(b, k, col, x, z, ang, s0, s1, y0, y1, uvr) { const nx = Math.sin(ang), nz = Math.cos(ang); quadW(b, k, col, x, z, nz, -nx, s0, s1, y0, y1, uvr); }

/* ------------------------------------------------------------------ atlas de carteles e insignias */
const AT = { cv: null, ctx: null, tex: null, W: 1024, H: 1024, x: 0, y: 0, rh: 0, cells: {} };
function atInit() {
  if (AT.cv) return;
  AT.cv = document.createElement('canvas'); AT.cv.width = AT.W; AT.cv.height = AT.H; AT.ctx = AT.cv.getContext('2d');
  AT.ctx.fillStyle = '#2a2218'; AT.ctx.fillRect(0, 0, AT.W, AT.H);
  AT.tex = new T.CanvasTexture(AT.cv); AT.tex.wrapS = AT.tex.wrapT = T.ClampToEdgeWrapping;
  AT.cells.shield = atCell('shield', 128, 128, drawShield); AT.cells.banner = atCell('banner', 128, 256, drawBanner); AT.cells.cross = atCell('cross', 96, 96, drawCross);
}
function atCell(key, w, h, fn) {
  if (AT.cells[key]) return AT.cells[key];
  if (AT.x + w > AT.W) { AT.x = 0; AT.y += AT.rh; AT.rh = 0; }
  if (AT.y + h > AT.H) return AT.cells.shield || { u: [0, 0, .1, .1] };
  const c = { u: [(AT.x + 1) / AT.W, 1 - (AT.y + h - 1) / AT.H, (AT.x + w - 1) / AT.W, 1 - (AT.y + 1) / AT.H] };
  AT.ctx.save(); AT.ctx.translate(AT.x, AT.y); AT.ctx.beginPath(); AT.ctx.rect(0, 0, w, h); AT.ctx.clip(); fn(AT.ctx, w, h); AT.ctx.restore();
  AT.x += w; AT.rh = Math.max(AT.rh, h); AT.cells[key] = c; if (AT.tex) AT.tex.needsUpdate = true; return c;
}
function dragon(c, cx, cy, s, col, eye) {   /* dragón de hierro geométrico: cabeza triangular, cresta de tres dientes, ala plegada en dos facetas */
  const Pt = [[-.85, .25], [-.55, -.05], [-.62, -.55], [-.3, -.3], [-.2, -.85], [.05, -.42], [.28, -.8], [.42, -.3], [.9, -.05], [.95, .18], [.45, .2], [.72, .5], [.15, .42], [-.1, .8], [-.38, .38], [-.8, .6]];
  c.fillStyle = col; c.beginPath(); Pt.forEach((p, i) => { const x = cx + p[0] * s, y = cy + p[1] * s; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill();
  c.beginPath(); [[-.85, .25], [-1, -.45], [-.62, -.1]].forEach((p, i) => { const x = cx + p[0] * s, y = cy + p[1] * s; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill();
  c.beginPath(); [[-.8, .6], [-1.05, .85], [-.5, .5]].forEach((p, i) => { const x = cx + p[0] * s, y = cy + p[1] * s; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill();
  c.fillStyle = eye; c.beginPath(); c.moveTo(cx + .5 * s, cy - .08 * s); c.lineTo(cx + .72 * s, cy - .02 * s); c.lineTo(cx + .5 * s, cy + .08 * s); c.closePath(); c.fill();
}
function drawShield(c, w, h) {
  c.clearRect(0, 0, w, h); const cx = w / 2, cy = h / 2, R = h * .46;
  c.beginPath(); for (let i = 0; i < 6; i++) { const a = HP + i * PI / 3; const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath();
  c.fillStyle = '#2a2d31'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#8a8f94'; c.stroke(); dragon(c, cx + 2, cy, R * .72, '#c9a23a', '#7a1a24');
}
function drawBanner(c, w, h) {
  c.fillStyle = '#7a1a24'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9a23a'; c.fillRect(0, 0, w, 6); c.fillRect(0, 6, 6, h - 30); c.fillRect(w - 6, 6, 6, h - 30);
  c.fillStyle = '#1c1e22'; c.beginPath(); c.moveTo(0, h - 26); for (let i = 0; i < 4; i++) { c.lineTo(i * w / 4 + w / 8, h); c.lineTo((i + 1) * w / 4, h - 26); } c.closePath(); c.fill();
  c.beginPath(); for (let i = 0; i < 6; i++) { const a = HP + i * PI / 3, x = w / 2 + Math.cos(a) * 46, y = 100 + Math.sin(a) * 46; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); c.fillStyle = '#2a2d31'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#8a8f94'; c.stroke();
  dragon(c, w / 2 + 1, 100, 33, '#c9a23a', '#7a1a24'); c.fillStyle = '#c9a23a'; c.fillRect(w / 2 - 22, 170, 44, 4); c.fillRect(w / 2 - 14, 180, 28, 4);
}
function drawCross(c, w, h) { c.fillStyle = '#e8e4d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#b01820'; c.fillRect(w * .38, h * .12, w * .24, h * .76); c.fillRect(w * .12, h * .38, w * .76, h * .24); }
function signCell(text) {
  atInit(); const key = 'T:' + text; if (AT.cells[key]) return AT.cells[key];
  const lines = String(text).split('\n');
  return atCell(key, 256, 96, (c, w, h) => {
    c.fillStyle = '#33281c'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 12; y < h; y += 16) c.fillRect(0, y, w, 1.5);
    c.lineWidth = 4; c.strokeStyle = '#c9a23a'; c.strokeRect(4, 4, w - 8, h - 8); c.textAlign = 'center'; c.textBaseline = 'middle';
    const fit = (t, px, wt, fam) => { let s = px; c.font = wt + ' ' + s + 'px ' + fam; while (c.measureText(t).width > w - 22 && s > 9) { s -= 1; c.font = wt + ' ' + s + 'px ' + fam; } };
    if (lines.length === 1) { fit(lines[0], 34, 'bold', 'Georgia,serif'); c.fillStyle = '#eadfc2'; c.fillText(lines[0], w / 2, h / 2 + 2); }
    else { fit(lines[0], 30, 'bold', 'Georgia,serif'); c.fillStyle = '#eadfc2'; c.fillText(lines[0], w / 2, h * .36); fit(lines[1], 19, 'italic', 'Georgia,serif'); c.fillStyle = '#b9ae92'; c.fillText(lines[1], w / 2, h * .74); }
  });
}
/* panel con cartel dibujado en el atlas: f = frame/mundo; ang normal; ancho w, alto h, centro (cx cy cz) */
function plate(b, cell, x, y, z, ang, w, h, doubleSided) {
  const u = cell.u; quadWY(b, 'sign', 0xffffff, x, z, ang, -w / 2, w / 2, y - h / 2, y + h / 2, u);
  if (doubleSided) { const nx = Math.sin(ang), nz = Math.cos(ang); quadW(b, 'sign', 0xffffff, x - nx * .02, z - nz * .02, -nz, nx, -w / 2, w / 2, y - h / 2, y + h / 2, u); }
}

/* ------------------------------------------------------------------ sectores y carteles sueltos */
const SECT = [], RT = [];
function sector(name, x, z, r) { const S = { name, x, z, r, b: newB(), g: new T.Group(), vis: true, st: null }; S.g.name = 'campo:' + name; SECT.push(S); API.sectors[name] = S; return S; }
function seal(S) { S.st = finish(S.b, S.g, S.name); S.b = null; scene.add(S.g); }
let CURB = null;
function signAt(b, x, z, text, ry, w) {
  w = w || 3; const h = w * 96 / 256, cell = signCell(text), y = 2.0 + h / 2 + .3;
  for (const s of [-1, 1]) { const ax = Math.cos(ry), az = -Math.sin(ry); boxB(b, 'wood', WDD, x + ax * s * (w / 2 - .15), 0, z + az * s * (w / 2 - .15), .18, y + h / 2 + .1, .18, ry); }
  boxB(b, 'wood', WDD, x, y - h / 2 - .06, z, w + .1, .12, .14, ry); plate(b, cell, x + Math.sin(ry) * .08, y, z + Math.cos(ry) * .08, ry, w, h, false); plate(b, cell, x - Math.sin(ry) * .08, y, z - Math.cos(ry) * .08, ry + PI, w, h, false);
  const ax = Math.cos(ry), az = -Math.sin(ry); for (const s of [-1, 1]) addCol(x + ax * s * (w / 2 - .15), z + az * s * (w / 2 - .15), .12, .12, 2.5);
}
API.sign = function (x, z, text, ry) {
  ry = ry || 0; if (CURB) { signAt(CURB, x, z, text, ry); return null; }
  const b = newB(), g = new T.Group(); signAt(b, x, z, text, ry); finish(b, g, 'sign'); scene.add(g); RT.push(g); return g;
};

/* ------------------------------------------------------------------ humo de chimeneas */
const STK = [];
API.smokeStack = function (x, z, h, o) { const s = Object.assign({ x, z, h: h || 20, t: 0, per: .7, sz: 1.2 + (h || 20) / 14, col: 0x6a6a68, vy: 1.4, op: .5 }, o || {}); STK.push(s); return s; };

/* ------------------------------------------------------------------ edificio genérico */
function hall(S, o) {
  const B = S.b, F = frame(o.x, o.z, o.q || 0), w = o.w, d = o.d, H = o.h || 3.4, t = o.t || .5, km = o.km || 'brick', col = o.col || BR, det = DET();
  const ops = o.ops || [{ s: 'f', c: 0, w: 1.8, h: 2.5 }];
  const sd = { f: { z: d / 2 - t / 2, len: w, ax: 'x', ang: 0 }, b: { z: -(d / 2 - t / 2), len: w, ax: 'x', ang: PI }, l: { z: -(w / 2 - t / 2), len: d - 2 * t, ax: 'z', ang: -HP }, r: { z: w / 2 - t / 2, len: d - 2 * t, ax: 'z', ang: HP } };
  for (const s in sd) {
    if (o.skip && o.skip.indexOf(s) >= 0) continue; const e = sd[s], list = ops.filter(p => p.s === s).sort((a, c) => a.c - c.c); let cur = -e.len / 2;
    const piece = (a0, a1, y0, y1, solid) => {
      const len = a1 - a0; if (len < .05 || y1 - y0 < .05) return; const c = (a0 + a1) / 2;
      if (e.ax === 'x') { F.box(B, km, col, c, e.z, len, y1 - y0, t, y0); F.col(c, e.z, len, t, y1, solid ? null : { y0 }); } else { F.box(B, km, col, e.z, c, t, y1 - y0, len, y0); F.col(e.z, c, t, len, y1, solid ? null : { y0 }); }
    };
    for (const p of list) { piece(cur, p.c - p.w / 2, 0, H, true); piece(p.c - p.w / 2, p.c + p.w / 2, p.h, H, false); cur = p.c + p.w / 2;
      const jx = e.ax === 'x' ? [p.c - p.w / 2 - .08, p.c + p.w / 2 + .08] : null;
      for (const sg of [-1, 1]) { const cc = p.c + sg * (p.w / 2 + .06); if (e.ax === 'x') F.box(B, 'wood', WDD, cc, e.z + (s === 'f' ? .02 : -.02), .16, p.h, t + .08, 0); else F.box(B, 'wood', WDD, e.z + (s === 'r' ? .02 : -.02), cc, t + .08, p.h, .16, 0); }
      if (e.ax === 'x') F.box(B, 'wood', WDD, p.c, e.z + (s === 'f' ? .02 : -.02), p.w + .3, .18, t + .08, p.h - .18); else F.box(B, 'wood', WDD, e.z + (s === 'r' ? .02 : -.02), p.c, t + .08, .18, p.w + .3, p.h - .18);
    }
    piece(cur, e.len / 2, 0, H, true);
    const nw = o.win && o.win[s] || 0, wy = o.wy || 1.5, wh = o.wh || 1.3, ww = o.ww || 1.1;
    for (let i = 0; i < nw; i++) {
      const c = -e.len / 2 + (i + .5) * e.len / nw; if (list.some(p => Math.abs(c - p.c) < p.w / 2 + ww / 2 + .4)) continue;
      const pl = e.ax === 'x' ? [c, e.z + t / 2] : [e.z + (e.z > 0 ? t / 2 : -t / 2), c], sg = e.ax === 'x' ? (s === 'f' ? 1 : -1) : (s === 'r' ? 1 : -1);
      const px = e.ax === 'x' ? c : pl[0], pz = e.ax === 'x' ? pl[1] : c;
      if (det > 0) F.Q(B, 'flat', STN2, px + (e.ax === 'x' ? 0 : sg * .015), pz + (e.ax === 'x' ? sg * .015 : 0), e.ang, -ww / 2 - .12, ww / 2 + .12, wy - .12, wy + wh + .12);
      F.Q(B, 'flat', WIN, px + (e.ax === 'x' ? 0 : sg * .03), pz + (e.ax === 'x' ? sg * .03 : 0), e.ang, -ww / 2, ww / 2, wy, wy + wh);
      if (det > 0) { F.Q(B, 'flat', WIN, px - (e.ax === 'x' ? 0 : sg * (t + .03)), pz - (e.ax === 'x' ? sg * (t + .03) : 0), e.ang + PI, -ww / 2, ww / 2, wy, wy + wh); }
      if (det > 0) { const sp = F.P(px, pz); F.box(B, 'stone', STN2, e.ax === 'x' ? px : px + sg * .08, e.ax === 'x' ? pz + sg * .08 : pz, e.ax === 'x' ? ww + .3 : .22, .1, e.ax === 'x' ? .22 : ww + .3, wy - .1); }
    }
  }
  /* suelo, cielorraso y cornisa */
  if (!o.noFloor) { F.box(B, 'wood', 0x6a5a48, 0, 0, w - 2 * t, .12, d - 2 * t, 0); }
  if (!o.noCeil) { const p = F.P(0, 0); emit(B, 'flat', 0x5a5248, [[p[0] - (w / 2 - t) * F.cs - (d / 2 - t) * F.sn, H - .02, p[1] + (w / 2 - t) * F.sn - (d / 2 - t) * F.cs], [p[0] + (w / 2 - t) * F.cs - (d / 2 - t) * F.sn, H - .02, p[1] - (w / 2 - t) * F.sn - (d / 2 - t) * F.cs], [p[0] + (w / 2 - t) * F.cs + (d / 2 - t) * F.sn, H - .02, p[1] - (w / 2 - t) * F.sn + (d / 2 - t) * F.cs], [p[0] - (w / 2 - t) * F.cs + (d / 2 - t) * F.sn, H - .02, p[1] + (w / 2 - t) * F.sn + (d / 2 - t) * F.cs]], [p[0], 0, p[1]]); }
  if (!o.noCornice) F.box(B, 'stone', STN, 0, 0, w + .24, .28, d + .24, H - .28);
  if (o.roof !== 'none') roofG(S, F, w, d, H, o);
  return F;
}
function roofG(S, F, w, d, H, o) {
  const B = S.b, kind = o.roof || 'gable', rise = o.rise !== undefined ? o.rise : Math.min(2.4, Math.min(w, d) * .3), ov = o.over !== undefined ? o.over : .6, col = o.rcol || SL;
  let f = F, W = w, D = d; if (!(o.ridge === 'x' || (o.ridge !== 'z' && w >= d))) { f = frame(F.cx, F.cz, F.q + 1); W = d; D = w; }
  const hx = W / 2 + ov * .5, hz = D / 2 + ov, y = H;
  const V = (lx, ly, lz) => { const p = f.P(lx, lz); return [p[0], ly, p[1]]; }, mid = (() => { const p = f.P(0, 0); return [p[0], H - 1, p[1]]; })(), top = (() => { const p = f.P(0, 0); return [p[0], H + rise + 2, p[1]]; })();
  if (kind === 'gable') {
    const A0 = V(-hx, y, -hz), A1 = V(hx, y, -hz), A2 = V(hx, y, hz), A3 = V(-hx, y, hz), R0 = V(-hx, y + rise, 0), R1 = V(hx, y + rise, 0);
    emit(B, 'tile', col, [A3, A2, R1, R0], mid); emit(B, 'tile', col, [A0, A1, R1, R0], mid);
    const gx0 = -W / 2 - .05, gx1 = W / 2 + .05, g0 = V(gx0, y, -D / 2 - .05), g1 = V(gx0, y, D / 2 + .05), g2 = V(gx0, y + rise * (1 - .1 / hz) * (D / 2 + .05) / hz * (hz / hz), 0), h2 = V(gx1, y, -D / 2 - .05), h3 = V(gx1, y, D / 2 + .05);
    const rg = y + rise * (1 - (D / 2) / hz); emit(B, o.gk || 'brick', o.col || BR, [V(gx0, y, -D / 2), V(gx0, y, D / 2), V(gx0, rg, 0)], top); emit(B, o.gk || 'brick', o.col || BR, [V(gx1, y, -D / 2), V(gx1, y, D / 2), V(gx1, rg, 0)], top);
    if (o.under) { emit(B, 'wood', 0x5a4a3a, [A3, A2, R1, R0], top); emit(B, 'wood', 0x5a4a3a, [A0, A1, R1, R0], top); }
    f.box(B, 'flat', 0x2a2d31, 0, 0, W + ov, .12, .16, H + rise - .02 + 0);
  } else {
    f.box(B, 'flat', CH, 0, 0, W + ov, .3, D + ov * 2, y); f.box(B, 'flat', STL, 0, 0, W + ov - .2, .12, D + ov * 2 - .2, y + .3);
  }
  if (!o.noRoofCol) F.col(0, 0, w + .6, d + .6, H + (kind === 'gable' ? rise * .5 : .3) + .2, { y0: H });
}
function chimBrick(B, x, z, y0, h, w) { boxB(B, 'brick', 0x9a8478, x, y0, z, w || .9, h, w || .9, 0); boxB(B, 'stone', STN, x, y0 + h, z, (w || .9) + .2, .2, (w || .9) + .2, 0); }
function banner(B, x, z, ry, h, big) {   /* mástil con gonfalón de granate y dragón de hierro; doble cara */
  h = h || 6; cylV(B, 'flat', STL, x, 0, z, .07, .09, h, 6); const ax = Math.cos(ry), az = -Math.sin(ry), nx = Math.sin(ry), nz = Math.cos(ry), ww = big ? 1.6 : 1.1, hh = ww * 2;
  bar(B, 'flat', STL, [x - ax * (ww / 2 + .1), h - .2, z - az * (ww / 2 + .1)], [x + ax * (ww / 2 + .1), h - .2, z + az * (ww / 2 + .1)], .06);
  const u = AT.cells.banner.u; for (const s of [1, -1]) quadWY(B, 'sign', 0xffffff, x + nx * s * .04, z + nz * s * .04, ry + (s < 0 ? PI : 0), -ww / 2, ww / 2, h - .25 - hh, h - .25, s < 0 ? [u[2], u[1], u[0], u[3]] : u);
  boxB(B, 'flat', OC, x, h, z, .14, .14, .14, 0);
  addCol(x, z, .12, .12, h);
}
function shield(B, x, y, z, ang, s) { const u = (atInit(), AT.cells.shield.u); quadWY(B, 'sign', 0xffffff, x, z, ang, -s / 2, s / 2, y - s / 2, y + s / 2, u); }

/* helpers de objetos pequeños */
function crate(B, x, z, s, col, ry, sol) { boxB(B, 'wood', col || WD, x, 0, z, s, s * .8, s, ry || 0); if (sol !== false) addCol(x, z, s / 2 + .02, s / 2 + .02, s * .8); }
function barrel(B, x, z, col) { cylV(B, 'flat', col || 0x3a3d42, x, 0, z, .36, .36, .95, 8, 1); cylV(B, 'flat', 0x2a2c2e, x, .3, z, .38, .38, .06, 8); cylV(B, 'flat', 0x2a2c2e, x, .62, z, .38, .38, .06, 8); obst.push({ x, z, r: .4 }); }
function sackPile(B, x, z, n) { for (let i = 0; i < n; i++) { const row = i % 3, lay = (i / 3) | 0; boxB(B, 'wood', 0xb8a678, x + (row - 1) * .62 + (lay % 2) * .3, lay * .26, z, .6, .24, .38, (lay % 2) * .1); } addCol(x, z, 1.05, .3, .26 * Math.ceil(n / 3) + .05); }
function post(B, x, z, h, w, col) { boxB(B, 'wood', col || WDD, x, 0, z, w || .22, h, w || .22, 0); }

/* sacos terreros (InstancedMesh global del motor) con reutilización de ranuras */
const SFREE = [];
function sack(x, z, w, d, h, own) {
  try { sbInit(); } catch (e) { return null; }
  let c;
  if (SFREE.length) { const i = SFREE.pop(); c = { i, x, z, w, d, h, hp: 2, ob: { x, z, hw: w / 2, hd: d / 2, h }, cv: { x, z, r: Math.max(w, d) / 2 + .8 } }; sbSet(c, h); obstB.push(c.ob); covers.push(c.cv); COV9.push(c); }
  else c = sb9(x, z, w, d, h);
  if (c && own) own.push(c); return c;
}
function sackFree(c) { if (!c) return; c.hp = 0; try { sbSet(c, 0); } catch (e) {} rm(obstB, c.ob); rm(covers, c.cv); rm(COV9, c); SFREE.push(c.i); }
function sackRun(F, lx0, lx1, lz, th, h, own) { const n = Math.max(1, Math.round((lx1 - lx0) / 2)); for (let i = 0; i < n; i++) { const a = lx0 + (lx1 - lx0) * i / n, b2 = lx0 + (lx1 - lx0) * (i + 1) / n, p = F.P((a + b2) / 2, lz), sw = F.q & 1; sack(p[0], p[1], sw ? th : (b2 - a) * 1.01, sw ? (b2 - a) * 1.01 : th, h, own); } }
function sackRunZ(F, lx, lz0, lz1, th, h, own) { const n = Math.max(1, Math.round((lz1 - lz0) / 2)); for (let i = 0; i < n; i++) { const a = lz0 + (lz1 - lz0) * i / n, b2 = lz0 + (lz1 - lz0) * (i + 1) / n, p = F.P(lx, (a + b2) / 2), sw = F.q & 1; sack(p[0], p[1], sw ? (b2 - a) * 1.01 : th, sw ? th : (b2 - a) * 1.01, h, own); } }

/* ------------------------------------------------------------------ SECTOR CUARTEL: HQ, Kasernen, Ehrenhof, Offiziersschule, Nachrichtenhaus, Verbandplatz */
function sCuartel() {
  const S = sector('cuartel', X - 5, -30, 95), B = S.b, det = DET(); CURB = B;
  /* --- existentes: rótulos, insignias, pórtico del HQ --- */
  plate(B, signCell('HAUPTQUARTIER\nCuartel general · Marca de Eisenmark'), X, 5.2, -23.355, 0, 5.6, .7 * 1.05, false);
  for (const sx of [-3, 3]) shield(B, X + sx, 3.6, -23.4, 0, 1.25);
  for (const sx of [-2.1, 2.1]) { boxB(B, 'stone', STN, X + sx, 0, -23.7, .7, 4.4, .5, 0); boxB(B, 'stone', STN2, X + sx, 4.4, -23.7, .95, .3, .75, 0); addCol(X + sx, -23.7, .35, .25, 4.7); }
  boxB(B, 'stone', STN2, X, 4.2, -23.8, 5.4, .35, .7, 0);
  for (let i = 0; i < 3; i++) boxB(B, 'stone', STN2, X, i * .13, -22.7 + i * 0, 5.2 - i * .3, .13, 1.4 - i * .45, 0);
  banner(B, X - 8.5, -22.6, 0, 6.5, true); banner(B, X + 8.5, -22.6, 0, 6.5, true);
  for (const [k, x, z, w, n] of [['I', -55, 12, 26], ['II', -55, -4, 26], ['III', -55, -20, 26], ['IV', 32, 18, 20]]) {
    plate(B, signCell('KASERNE ' + k + '\nBarracón ' + k), X + x, 2.75, z + 4.14, 0, 2.4, .9, false);
    shield(B, X + x + 2.4, 2.7, z + 4.14, 0, .8); shield(B, X + x - 2.4, 2.7, z + 4.14, 0, .8);
  }
  plate(B, signCell('KANTINE\nCantina'), X - 25, 2.75, 32.64, 0, 2.4, .9, false);
  plate(B, signCell('SANITÄTSSTATION\nEnfermería'), X + 20.2, 2.55, 32.64, 0, 2.6, .98, false); shield(B, X + 29.6, 2.7, 32.64, 0, .8);
  banner(B, X + 33.5, 33.2, 0, 5.2); banner(B, X + 16.5, 33.2, 0, 5.2);
  /* --- Ehrenhof 32×20 en (30,-34) --- */
  const ex = X + 30, ez = -34;
  boxB(B, 'cob', 0x8a8a90, ex, 0, ez, 32, .14, 20, 0);
  boxB(B, 'stone', STN, ex, 0, ez - 10.25, 32.6, 3.6, .8, 0); addCol(ex, ez - 10.25, 16.3, .4, 3.6, { cover: 1 }); boxB(B, 'stone', STN2, ex, 3.6, ez - 10.25, 33, .3, 1.1, 0);
  plate(B, signCell('EHRENHOF\nPatio de honor · el ejército de la Marca'), ex, 2.55, ez - 9.82, 0, 5.4, 1.2, false);
  for (const sx of [-10, 10]) { shield(B, ex + sx, 2.1, ez - 9.82, 0, 1.6); }
  for (const sx of [-15.2, 15.2]) for (const sz of [-9.2, 9.2]) { banner(B, ex + sx, ez + sz, sz > 0 ? 0 : 0, 5.2); }
  for (const sx of [-16, 16]) { boxB(B, 'stone', STN, ex + sx, 0, ez + 9.7, 1.1, 3.2, 1.1, 0); boxB(B, 'stone', STN2, ex + sx, 3.2, ez + 9.7, 1.4, .3, 1.4, 0); addCol(ex + sx, ez + 9.7, .55, .55, 3.5); }
  const rows = ['A', 'B', 'C'], slots = [];
  const roleA = ['linie', 'grenadier', 'jaeger', 'sturm', 'pionier', 'sani_feld', 'nachricht', 'offizier'], roleB = ['mg_schuetze', 'mg_assistent', 'mg_munition', 'moerser', 'geschuetz', 'panzerabwehr', 'scharfschuetze', 'sanitaet', 'funker', 'bauleitung'], roleC = ['flieger', 'drachenjaeger', 'panzerfahrer'];
  [[roleA, ez + 6.5, 3.6], [roleB, ez + .5, 2.9], [roleC, ez - 5.5, 6]].forEach(([rl, z, sp], ri) => {
    rl.forEach((r, i) => { const x = ex + (i - (rl.length - 1) / 2) * sp; slots.push({ role: r, x, z, ry: 0, row: rows[ri], i }); boxB(B, 'stone', STN2, x, 0, z, 1.3, .38, 1.3, 0); boxB(B, 'flat', CH, x, .38, z, 1.5, .06, 1.5, 0); addCol(x, z, .75, .75, .44); });
    const nm = ['FILA A · INFANTERIE\nTier I · infantería de línea', 'FILA B · UNTERSTÜTZUNG\nTier II · apoyo', 'FILA C · LUFT & DRACHEN\nAire y caza de dracos'][ri];
    plate(B, signCell(nm), ex - 15.1, 1.0, z + 2.2, HP, 2.0, .75, false); boxB(B, 'wood', WDD, ex - 15.08, 0, z + 2.2, .12, 1.1, 1.4, 0);
  });
  API.slots = slots;
  /* --- Offiziersschule (-34,-33) 12×8: bloque cerrado 12×5 al norte y porche abierto de 3 m al sur --- */
  const ox = X - 34, oz = -33;
  hall(S, { x: ox, z: oz - 1.5, w: 12, d: 5, h: 3.6, km: 'brick', col: 0xa9a0a0, ops: [{ s: 'f', c: 3.5, w: 1.8, h: 2.5 }], win: { b: 3, l: 1, r: 1 }, roof: 'none', noCornice: false, noCeil: false });
  const Fo = frame(ox, oz, 0);
  Fo.box(B, 'wood', 0x6a5a48, 0, 3, 12, .16, 3, 0);
  Fo.box(B, 'stone', STN, 0, 3, 12.6, .22, 2.6, 0);
  for (const sx of [-5.6, -1.9, 1.9, 5.6]) { Fo.box(B, 'stone', STN, sx, 3.9, .5, 3.6, .5, 0); Fo.col(sx, 3.9, .5, .5, 3.6); Fo.box(B, 'stone', STN2, sx, 3.9, .75, .22, .75, 3.6); }
  Fo.box(B, 'stone', STN2, 0, 3.9, 12.5, .35, 1.0, 3.6);
  /* techo plano continuo sobre bloque + porche, con pendiente suave */
  Fo.box(B, 'flat', CH, 0, 0.0, 13, .3, 9.2, 3.6); Fo.box(B, 'flat', STL, 0, 0, 12.8, .12, 9.0, 3.9);
  Fo.col(0, 0, 13, 9.2, 4.2, { y0: 3.6 });
  Fo.box(B, 'flat', 0x5a5248, 0, 3.9, 12, .06, 2.9, 3.52);
  Fo.box(B, 'wood', WDD, 0, -.6, 2.0, 1.0, .1, -.1 + 0, 0.0);
  /* mesa de mapas y plaquetas de doctrina sobre el muro sur del bloque cerrado (z = oz+1 ... ) */
  const wz = oz - 1.5 + 2.5;   /* cara sur del bloque cerrado */
  const docs = [['STAHLWALL\nMuro de acero · resistir', -4.5], ['STURMFAUST\nPuño de asalto · entrar', -2.35], ['EISENBEWEGUNG\nAcero en movimiento · flanquear', -0.2]];
  docs.forEach(([tx, dx]) => { plate(B, signCell(tx), ox + dx - 1.0, 1.85, wz + .03, 0, 1.9, .72, false); boxB(B, 'wood', WDD, ox + dx - 1.0, 1.37, wz + .02, 2.02, .06, .08, 0); boxB(B, 'wood', WDD, ox + dx - 1.0, 2.3, wz + .02, 2.02, .06, .08, 0); });
  boxB(B, 'wood', WD, ox - 3.3, .82, oz + .3, 2.4, .1, 1.0, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) boxB(B, 'wood', WDD, ox - 3.3 + sx * 1.05, 0, oz + .3 + sz * .38, .1, .82, .1, 0);
  boxB(B, 'flat', LIME, ox - 3.3, .93, oz + .3, 1.5, .02, .8, 0); boxB(B, 'flat', GRN, ox - 3.3 + .4, .95, oz + .3 - .1, .12, .02, .12, 0);
  addCol(ox - 3.3, oz + .3, 1.2, .5, .9, { cover: 1 });
  plate(B, signCell('OFFIZIERSSCHULE\nEscuela de oficiales'), ox, 4.65, oz + 2.8, 0, 4.2, 1.2, false);
  banner(B, ox - 7, oz + 3.8, 0, 5.4); banner(B, ox + 7, oz + 3.8, 0, 5.4);
  /* --- Nachrichtenhaus (6,-45) 8×6 + mástil de 18 m --- */
  hall(S, { x: X + 6, z: -45, w: 8, d: 6, h: 3.2, km: 'brick', col: 0x9d9aa0, ops: [{ s: 'f', c: 0, w: 1.6, h: 2.4 }], win: { l: 1, r: 1, b: 2, f: 1 }, rcol: 0x2c3036 });
  plate(B, signCell('NACHRICHTENHAUS\nCentral de radio'), X + 6, 2.75, -41.74, 0, 2.4, .9, false);
  { const Fm = frame(X + 6, -45, 0); Fm.box(B, 'wood', WDD, -1.5, 1.5, 2.4, .8, 1.4, .12); Fm.col(-1.5, 1.5, 2.4, .8, .9); Fm.box(B, 'flat', 0x1a1d21, -2.2, 1.55, .5, .35, .3, .94); Fm.box(B, 'flat', OC, -1.8, 1.55, .12, .12, .12, 1.28); Fm.box(B, 'flat', STL, 0.5, 1.55, .5, .3, .3, .94); }
  const mx = X + 11.8, mz = -45, mh = 18;
  { const leg = (i, r, y) => { const a = i * 2.0944 + .5; return [mx + Math.cos(a) * r, y, mz + Math.sin(a) * r]; };
    for (let i = 0; i < 3; i++) bar(B, 'flat', STL, leg(i, 1.0, 0), leg(i, .22, mh), .1);
    for (let l = 1; l <= 6; l++) { const y0 = (l - 1) * 3, y1 = l * 3, r0 = 1.0 - (.78) * y0 / mh, r1 = 1.0 - .78 * y1 / mh;
      for (let i = 0; i < 3; i++) { bar(B, 'flat', STL, leg(i, r1, y1), leg((i + 1) % 3, r1, y1), .06); bar(B, 'flat', STL, leg(i, r0, y0), leg((i + 1) % 3, r1, y1), .05); } }
    boxB(B, 'flat', CH, mx, mh, mz, .2, .3, .2, 0); bar(B, 'flat', OC, [mx - 1.6, mh + .3, mz], [mx + 1.6, mh + .3, mz], .08); bar(B, 'flat', OC, [mx, mh + .3, mz - 1.2], [mx, mh + .3, mz + 1.2], .06);
    for (let i = 0; i < 3; i++) { const a = i * 2.0944 + .5 + .0; bar(B, 'flat', 0x2a2d31, [mx + Math.cos(a) * .4, 13, mz + Math.sin(a) * .4], [mx + Math.cos(a) * 9.5, 0, mz + Math.sin(a) * 9.5], .025); }
    bar(B, 'flat', 0x2a2d31, [mx - .3, 11, mz], [X + 6 + 3.5, 3.4, -45], .025);
    boxB(B, 'stone', STN, mx, 0, mz, 2.6, .35, 2.6, 0); obst.push({ x: mx, z: mz, r: .9 }); API.pos.mast = [mx, mz, mh]; }
  /* --- Verbandplatz (-28,-62) 10×7: carpa abierta con camillas, mesa de vendajes y cruz --- */
  { const vx = X - 28, vz = -62, F = frame(vx, vz, 0);
    F.box(B, 'wood', 0x6a5a48, 0, 0, 10, .12, 7, 0);
    for (const sx of [-4.6, 4.6]) for (const sz of [-3.2, 3.2]) { post(B, vx + sx, vz + sz, 2.6, .2); addCol(vx + sx, vz + sz, .12, .12, 2.6); }
    for (const sx of [-4.6, 4.6]) post(B, vx + sx, vz, 3.2, .2), addCol(vx + sx, vz, .12, .12, 3.2);
    roofG(S, F, 10, 7, 2.6, { roof: 'gable', rise: .7, ov: .4, rcol: CNV, ridge: 'x', gk: 'canvas', noRoofCol: true, under: true });
    F.box(B, 'canvas', CNV, 0, -3.5, 10, 2.3, .08, 0); F.col(0, -3.5, 10, .2, 2.3);
    F.box(B, 'canvas', CNV, -4.95, -1.2, .08, 2.3, 4.6, 0); F.col(-4.95, -1.2, .2, 4.6, 2.3);
    const cu = AT.cells.cross.u; for (const sg of [1, -1]) { const p = F.P(0, sg * 1.7); emit(B, 'sign', 0xffffff, sg > 0 ? [[p[0] - 1.1, 2.62, p[1] + sg * .1 + .28], [p[0] + 1.1, 2.62, p[1] + .28 + sg * .1], [p[0] + 1.1, 3.1, p[1]], [p[0] - 1.1, 3.1, p[1]]] : [[p[0] + 1.1, 2.62, p[1] - .28], [p[0] - 1.1, 2.62, p[1] - .28], [p[0] - 1.1, 3.1, p[1]], [p[0] + 1.1, 3.1, p[1]]], [p[0], 6, p[1] + sg * 5], cu); }
    plate(B, signCell('VERBANDPLATZ\nPuesto de socorro'), vx, 2.3, vz + 3.55, 0, 2.6, .98, false);
    for (const sx of [-3.4, 3.4]) { const sxw = vx + sx; boxB(B, 'canvas', CNV, sxw, .32, vz + .5, .62, .05, 2.0, 0); for (const sz of [-1, 1]) boxB(B, 'wood', WDD, sxw + .34 * 0, .3, vz + .5 + sz * 1.05, .7, .06, .1, 0); for (const sx2 of [-1, 1]) for (const sz of [-1, 1]) boxB(B, 'wood', WDD, sxw + sx2 * .26, 0, vz + .5 + sz * .9, .06, .3, .06, 0); }
    boxB(B, 'wood', WD, vx - 1.2, .8, vz - 3.0, 2.4, .08, .9, 0); for (const sx of [-1, 1]) boxB(B, 'wood', WDD, vx - 1.2 + sx * 1.0, 0, vz - 3.0, .08, .8, .8, 0); addCol(vx - 1.2, vz - 3.0, 1.2, .45, .9, { cover: 1 });
    boxB(B, 'flat', LIME, vx - 1.6, .88, vz - 3.0, .5, .06, .3, 0); boxB(B, 'flat', LIME, vx - .6, .88, vz - 3.0, .5, .06, .3, 0);
    crate(B, vx + 3.2, vz - 2.9, .8, 0x7a7a60); crate(B, vx + 3.9, vz - 2.9, .6, 0x7a7a60);
    API.pos.verbandCenter = [vx, vz]; }
  seal(S); CURB = null; return S;
}

/* ------------------------------------------------------------------ SECTOR PIONIER / ARTILLERÍA / TORRE / TRINCHERA DE MUESTRA */
function sPionier() {
  const S = sector('pionier', X + 100, -38, 70), B = S.b, det = DET(); CURB = B;
  /* Pionierdepot (54,-20) 10×8: cuarto cerrado 6 m a la izquierda + cobertizo abierto de 4 m */
  { const px = X + 54, pz = -20;
    hall(S, { x: px - 2, z: pz, w: 6, d: 8, h: 3.0, km: 'wood', col: 0x8a7a68, ops: [{ s: 'f', c: 0, w: 1.7, h: 2.3 }], win: { b: 1, l: 1 }, roof: 'gable', rise: 1.5, ov: .5, ridge: 'z', rcol: 0x2e3a42, gk: 'wood', skip: ['r'], noCornice: true });
    const F = frame(px, pz, 0);
    F.box(B, 'wood', WDD, 0.6, 3.5, .5, 3.0, .6, 0); F.col(0.6, 3.5, .5, .6, 3.0);
    F.box(B, 'wood', 0x6a5a48, 3, 0, 4, .12, 7.4, 0);
    post(B, px + 4.6, pz + 3.6, 3, .24); addCol(px + 4.6, pz + 3.6, .13, .13, 3);
    F.box(B, 'wood', WD, 3.0, -3.8, 4.0, 3.0, .3, 0); F.col(3.0, -3.8, 4.4, .3, 3.0);
    F.box(B, 'flat', CH, 3.0, 0, 4.6, .24, 8.8, 3.0); F.box(B, 'flat', 0x2e3a42, 3.0, 0, 4.4, .12, 8.6, 3.24); F.col(3, 0, 4.6, 8.8, 3.5, { y0: 3.0 });
    plate(B, signCell('PIONIERDEPOT\nDepósito de zapadores'), px - 2, 2.75, pz + 4.12, 0, 2.6, .98, false);
    /* palas colgadas (rack exterior) */
    F.box(B, 'wood', WDD, -2, 4.2, 2.6, .12, .12, 1.6, 0); F.box(B, 'wood', WDD, -2, 4.2, .08, 1.6, .12, 0.4, 0, 0);
    API.palas = []; for (let i = 0; i < 3; i++) { const lx = -3.1 + i * .45; const a = F.P(lx, 4.3), b2 = F.P(lx, 4.3); bar(B, 'wood', WD, [a[0], 1.0, a[1]], [a[0], 2.6, a[1]], .06); boxB(B, 'steel', STL, a[0], .7, a[1], .24, .42, .05, 0); }
    /* sacos, alambre y madera */
    sackPile(B, px + 2.4, pz + 1.0, 9); sackPile(B, px + 2.4, pz - 1.4, 6);
    for (let i = 0; i < 3; i++) { const p = F.P(3.4 + i * .0, -2.6 + i * 1.3); cylV(B, 'steel', 0x5a5e62, p[0] + i * .1, 0, p[1], .5, .5, .5, 8, 1); cylV(B, 'steel', 0x5a5e62, p[0] + i * .1, .5, p[1], .45, .45, .4, 8, 1); }
    addCol(px + 3.5, pz - 1.3, .75, 1.9, .9);
    for (let i = 0; i < 4; i++) bar(B, 'wood', WD, [px + 1.6, .35 + i * .22, pz - 3.4], [px + 4.8, .35 + i * .22, pz - 3.4], .2);
    API.pos.depot = [px, pz]; API.pos.pala = [px - 2.2, pz + 4.6]; }
  /* guía de la trinchera de práctica (z = -30, x 60..96) y rótulo */
  { for (let x = 60; x <= 102; x += 6) { post(B, X + x, -30 - 3.0, .9, .1); boxB(B, 'flat', OC, X + x, .9, -33, .14, .16, .14, 0); post(B, X + x, -30 + 3.0, .9, .1); }
    bar(B, 'flat', LIME, [X + 60, .5, -33], [X + 102, .5, -33], .03); bar(B, 'flat', LIME, [X + 60, .5, -27], [X + 102, .5, -27], .03);
    signAt(B, X + 56.5, -33.5, 'ÜBUNGSGRABEN\nTrinchera de práctica · Pioniere', HP * 0 + PI, 3.0); }
  /* trinchera de muestra (todos los tipos) la dibuja segments() en buildDemo() (fuera del lote) */
  /* Artilleriehof (128,-20) 14×8: cobertizo abierto al sur, pila de obuses */
  { const ax = X + 128, az = -20, F = frame(ax, az, 0);
    F.box(B, 'wood', 0x6a5a48, 0, 0, 14, .12, 8, 0);
    for (let i = 0; i < 5; i++) for (const sz of [3.7]) { post(B, ax - 6 + i * 3, az + sz, 3.2, .26); addCol(ax - 6 + i * 3, az + sz, .14, .14, 3.2); }
    F.box(B, 'brick', 0x9a8a82, 0, -3.8, 14, 3.2, .5, 0); F.col(0, -3.8, 14, .5, 3.2, { cover: 1 }); F.box(B, 'brick', 0x9a8a82, -6.75, -.5, .5, 3.2, 7, 0); F.col(-6.75, -.5, .5, 7, 3.2);
    F.box(B, 'flat', CH, 0, 0, 15, .26, 9, 3.2); F.box(B, 'flat', 0x2e3a42, 0, 0, 15, .12, 9, 3.46); F.col(0, 0, 15, 9, 3.6, { y0: 3.2 });
    emit(B, 'flat', 0x4a4540, [[ax - 7, 3.2, az + 4.5], [ax + 7.5, 3.2, az + 4.5], [ax + 7.5, 3.2, az - 4.5], [ax - 7, 3.2, az - 4.5]], [ax, 8, az]);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const p = F.P(-4.5 + i * .62 + r * .31, -2.6); cylV(B, 'flat', 0x4f5a4a, p[0], r * .5, p[1], .24, .24, .62, 8, 1); cylV(B, 'flat', 0xb08a30, p[0], r * .5 + .62, p[1], .24, .05, .22, 8, 0); }
    addCol(ax - 4.0, az - 2.6, 1.5, .5, 1.6);
    crate(B, ax + 1.2, az - 3.0, 1.0, 0x5a5648); crate(B, ax + 2.5, az - 3.0, .9, 0x5a5648); crate(B, ax + 2.0, az - 3.0, .6, 0x5a5648, .3, false);
    F.box(B, 'wood', WDD, 4.0, 0, 3.4, .12, .9, 3.4, 0);
    plate(B, signCell('ARTILLERIEHOF\nPatio de artillería'), ax, 3.0 - .1, az + 4.15, 0, 3.0, 1.12, false);
    API.pos.artilleriehof = [ax, az]; }
  /* Mörsergruppe: foso del mortero (116,-34) 6×6, abierto al norte */
  { const mx = X + 116, mz = -34, F = frame(mx, mz, 0), own = [];
    F.box(B, 'flat', EAD, 0, 0, 4.6, .1, 4.6, 0);
    sackRun(F, -2.8, 2.8, 2.55, .9, 1.1, own); sackRunZ(F, -2.55, -2.8, 2.0, .9, 1.1, own); sackRunZ(F, 2.55, -2.8, 2.0, .9, 1.1, own);
    F.box(B, 'steel', 0x3a3e40, 0, .2, 1.1, .12, .9, 0.0);
    const p = F.P(0, -.3), a = [p[0], .1, p[1]]; boxB(B, 'flat', 0x2a2a2a, p[0], 0, p[1], 1.0, .12, 1.0, 0);
    cyl(B, 'flat', 0x3a3e40, [p[0], .15, p[1] - .15], [p[0], 1.35, p[1] + .45], .12, .1, 8, 1); cyl(B, 'flat', 0x2a2a2a, [p[0], 1.35, p[1] + .45], [p[0], 1.52, p[1] + .5], .16, .1, 8, 1);
    for (const s of [-1, 1]) bar(B, 'flat', 0x2a2a2a, [p[0] + s * .4, .05, p[1] + .6], [p[0], .95, p[1] + .35], .05);
    crate(B, mx - 1.9, mz - 1.0, .5, 0x5a5648); crate(B, mx - 1.9, mz - .3, .5, 0x5a5648, .2, false);
    signAt(B, mx + 4.2, mz - 2.5, 'MÖRSERGRUPPE\nFoso del mortero', -HP, 2.4);
    API.pos.mortero = [mx, mz - .3]; }
  /* Munitionsdepot (146,-20) 8×6: polvorín con berma de tierra y puerta de acero al oeste */
  { const mx = X + 146, mz = -20, F = frame(mx, mz, 0);
    boxB(B, 'conc', 0x8d9096, mx, 0, mz, 8, 3.2, 6, 0); addCol(mx, mz, 4, 3, 3.5);
    boxB(B, 'flat', EA, mx, 0, mz - 3.9, 10.4, 2.3, 2.0, 0); addCol(mx, mz - 3.9, 5.2, 1, 2.3, { cover: 1 }); boxB(B, 'flat', EA, mx, 0, mz + 3.9, 10.4, 2.3, 2.0, 0); addCol(mx, mz + 3.9, 5.2, 1, 2.3);
    boxB(B, 'flat', EA, mx + 5.2, 0, mz, 2.0, 2.3, 7.8, 0); addCol(mx + 5.2, mz, 1, 3.9, 2.3);
    boxB(B, 'flat', 0x544230, mx + 1.5, 3.2, mz, 6.4, .6, 5.4, 0); boxB(B, 'flat', EA, mx + 1.5, 3.8, mz, 5.0, .4, 4.2, 0);
    boxB(B, 'steel', 0x50565c, mx - 4.06, .2, mz, .14, 2.7, 2.0, 0); boxB(B, 'flat', GRN, mx - 4.15, 1.8, mz, .06, .3, 2.0, 0); boxB(B, 'flat', OC, mx - 4.15, .4, mz, .06, .25, 2.0, 0);
    for (const sz of [-1, 1]) boxB(B, 'conc', 0x8d9096, mx - 4.5, 0, mz + sz * 1.3, 1.0, 3.0, .6, 0);
    plate(B, signCell('MUNITIONSDEPOT\nPolvorín · ¡peligro!'), mx - 4.18, 2.9, mz, -HP, 2.4, .9, false); }
  /* Beobachtungsposten (132,-66): torre de 4 m, escalera con colisión de pisos */
  { const tx = X + 132, tz = -66, F = frame(tx, tz, 0);
    for (const sx of [-1.8, 1.8]) for (const sz of [-1.8, 1.8]) { const p0 = [tx + sx * 1.1, 0, tz + sz * 1.1], p1 = [tx + sx * .8, 4.0, tz + sz * .8]; bar(B, 'wood', WDD, [tx + sx, 0, tz + sz], [tx + sx * .8, 4.0, tz + sz * .8], .22); addCol(tx + sx, tz + sz, .15, .15, 4.0); }
    for (const y of [1.2, 2.5]) { for (const s of [-1, 1]) { bar(B, 'wood', WD, [tx - 1.5 + 0, y, tz + s * 1.5], [tx + 1.5, y, tz + s * 1.5], .12); bar(B, 'wood', WD, [tx + s * 1.5, y, tz - 1.5], [tx + s * 1.5, y, tz + 1.5], .12); } }
    for (const s of [-1, 1]) { bar(B, 'wood', WD, [tx - 1.6, .2, tz + s * 1.6], [tx + 1.0, 3.6, tz + s * 1.0], .1); bar(B, 'wood', WD, [tx + 1.6, .2, tz + s * 1.6], [tx - 1.0, 3.6, tz + s * 1.0], .1); }
    boxB(B, 'wood', WD, tx, 3.85, tz, 3.4, .15, 3.4, 0); addCol(tx, tz, 1.7, 1.7, 3.55, { y0: 3.2, step: 1 });
    for (const [bx, bz, sx, sz] of [[0, -1.6, 3.4, .1], [0, 1.6, 3.4, .1], [-1.6, 0, .1, 3.4], [1.6, 0, .1, 3.4]]) { boxB(B, 'wood', WD, tx + bx, 4.0, tz + bz, sx, 1.0, sz, 0); }
    addCol(tx, tz - 1.6, 1.7, .08, 4.55, { y0: 3.4 }); addCol(tx, tz + 1.6, 1.7, .08, 4.55, { y0: 3.4 }); addCol(tx - 1.6, tz, .08, 1.7, 4.55, { y0: 3.4 }); addCol(tx + 1.6, tz, .08, 1.7, 4.55, { y0: 3.4 });
    for (const sx of [-1.7, 1.7]) for (const sz of [-1.7, 1.7]) post(B, tx + sx, tz + sz, 2.8, .14), 0;
    for (const sx of [-1.7, 1.7]) for (const sz of [-1.7, 1.7]) boxB(B, 'wood', WDD, tx + sx, 4.0, tz + sz, .14, 2.2, .14, 0);
    boxB(B, 'flat', CH, tx, 6.2, tz, 4.2, .2, 4.2, 0); emit(B, 'tile', SL, [[tx - 2.3, 6.35, tz - 2.3], [tx + 2.3, 6.35, tz - 2.3], [tx, 7.1, tz]], [tx, 5, tz + 2]), 0;
    for (let i = 0; i < 4; i++) { const a = i * HP, nx = Math.round(Math.sin(a)), nz = Math.round(Math.cos(a)); emit(B, 'tile', SL, [[tx + (-2.3) * nz + 2.3 * nx * 0 - nx * 2.3, 6.35, tz - 2.3 * nx - nz * 2.3], [tx + 2.3 * nz - nx * 2.3, 6.35, tz + 2.3 * nx - nz * 2.3], [tx, 7.1, tz]], [tx, 5, tz], null); }
    /* escalera: 10 peldaños de .4 hacia el este, a lo largo de x desde la cara este */
    const nS = 10; for (let i = 0; i < nS; i++) { const top = .4 * (i + 1), sx = tx + 1.7 + (nS - 1 - i) * .55 + .275; boxB(B, 'wood', WD, sx, 0, tz + 1.0, .55, top, 1.1, 0); addCol(sx, tz + 1.0, .275, .55, Math.max(.03, top - .45), { step: 1 }); }
    for (const s of [-1, 1]) bar(B, 'wood', WDD, [tx + 1.7 + nS * .55, 1.0, tz + 1.0 + s * .6], [tx + 1.7, 4.8, tz + 1.0 + s * .6], .08);
    for (const s of [-1, 1]) { post(B, tx + 7.3, tz + 1.0 + s * .6, 1.0, .1); }
    API.pos.beobachtung = [tx, tz]; API.pos.beobTop = 4.0;
    signAt(B, tx + 3.2, tz + 3.2, 'BEOBACHTUNGSPOSTEN\nPuesto de observación', -HP / 2 + PI, 2.8); }
  /* Waffenmeisterei y Feldwerkstatt: rótulos de las zonas existentes */
  signAt(B, X + 47.5, -40.5, 'WAFFENMEISTEREI\nExposición de armas', 0, 3.0);
  signAt(B, X + 75, 13.5, 'FELDWERKSTATT\nParque de vehículos', PI, 3.0);
  banner(B, X + 51, -42.4, 0, 5.4); banner(B, X + 109, -42.4, 0, 5.4);
  seal(S); CURB = null; return S;
}

/* ------------------------------------------------------------------ SECTOR PANZER: Panzerpark, Panzerwerk, Panzerstraße, Panzergraben, Drahtverhau */
function sPanzer() {
  const S = sector('panzer', X + 178, -38, 70), B = S.b, det = DET(); CURB = B;
  boxB(B, 'conc', 0x6f7276, X + 171, 0, -34, 26, .14, 60, 0); boxB(B, 'conc', 0x6a6c70, X + 160, 0, 15, 8, .12, 38, 0);
  for (const z of [-4, -17.5, -33, -49.5, -64]) boxB(B, 'flat', OC, X + 171, .14, z, 25, .03, .22, 0);
  for (const z of [-10, -25, -41, -58]) { for (const s of [-1, 1]) boxB(B, 'flat', LIME, X + 171 + s * 5.2, .14, z, .22, .03, 12, 0); }
  for (let z = -2; z <= 34; z += 4) for (const s of [-1, 1]) boxB(B, 'flat', 0xe8e0c0, X + 160 + s * 3.7, .12, z, .15, .03, 1.8, 0);
  signAt(B, X + 156.5, -2, 'PANZERPARK\nParque de blindados · E-1 … E-4', HP, 3.2);
  banner(B, X + 158.5, -66, 0, 6.5, true); banner(B, X + 183, -66, 0, 6.5, true);
  /* Panzerwerk (192,-34) 14×60, abierto al oeste: pórticos de acero, puente grúa, tambores */
  { const wx = X + 192, F = frame(wx, -34, 0), H = 8.0;
    boxB(B, 'conc', 0x777a7e, wx, 0, -34, 14, .14, 60, 0);
    boxB(B, 'steel', TIN, wx + 6.8, 0, -34, .5, H, 60, 0); addCol(wx + 6.8, -34, .25, 30, H);
    for (const z of [-64, -4]) { boxB(B, 'steel', TIN, wx, 0, z - (z < -34 ? -.25 : .25), 14, H, .5, 0); addCol(wx, z - (z < -34 ? -.25 : .25), 7, .25, H); boxB(B, 'brick', 0x9a8a82, wx, 0, z - (z < -34 ? -.25 : .25), 14.2, 1.2, .56, 0); }
    for (let i = 0; i <= 5; i++) { const z = -63 + i * 12; for (const x of [wx - 6.6, wx + 6.4]) { boxB(B, 'steel', 0x50565c, x, 0, z, .4, H, .4, 0); } addCol(wx - 6.6, z, .22, .22, H); bar(B, 'flat', 0x50565c, [wx - 6.6, H, z], [wx + 6.4, H, z], .32); }
    for (let i = 0; i < 5; i++) { const z = -63 + i * 12; bar(B, 'flat', 0x50565c, [wx - 6.6, H, z], [wx, H + 1.4, z + 6], .14); bar(B, 'flat', 0x50565c, [wx + 6.4, H, z], [wx, H + 1.4, z + 6], .14); }
    emit(B, 'steel', 0x7a8088, [[wx - 7.4, H + .3, -4.4], [wx - 7.4, H + .3, -64.2], [wx, H + 1.6, -64.2], [wx, H + 1.6, -4.4]], [wx, 3, -34]); emit(B, 'steel', 0x7a8088, [[wx + 7.4, H + .3, -64.2], [wx + 7.4, H + .3, -4.4], [wx, H + 1.6, -4.4], [wx, H + 1.6, -64.2]], [wx, 3, -34]);
    emit(B, 'flat', 0x4a4a48, [[wx - 7.2, H + .05, -4.4], [wx + 7.2, H + .05, -4.4], [wx + 7.2, H + .05, -64], [wx - 7.2, H + .05, -64]], [wx, H + 5, -34]);
    addCol(wx, -34, 14.8, 60.4, H + 1.8, { y0: H });
    for (const s of [-1, 1]) bar(B, 'flat', 0xb08a30, [wx - 5.2, H - 1.3, -34 + 0 - 29.5], [wx - 5.2, H - 1.3, -34 + 29.5], .3);
    bar(B, 'flat', 0xb08a30, [wx + 4.6, H - 1.3, -64], [wx + 4.6, H - 1.3, -4], .3);
    const cz = -30; bar(B, 'flat', 0xc9a23a, [wx - 5.2, H - 1.1, cz], [wx + 4.6, H - 1.1, cz], .4); boxB(B, 'flat', 0x2c2e30, wx - 1, H - 2.0, cz, 1.4, .8, 1.0, 0); bar(B, 'flat', 0x2a2a2a, [wx - 1, H - 2, cz], [wx - 1, 4.4, cz], .05); boxB(B, 'flat', 0x6a6a68, wx - 1, 4.0, cz, .5, .4, .5, 0);
    for (let i = 0; i < 6; i++) { barrel(B, wx + 5.2, -8 - (i % 3) * .95 - (i / 3 | 0) * 0, 0x2f3438); }
    for (let i = 0; i < 4; i++) { boxB(B, 'wood', WD, wx + 5.2, 0, -50 - i * 3.2, 1.6, .9, 2.4, 0); } addCol(wx + 5.2, -56.6, .9, 6.4, .9);
    boxB(B, 'wood', WD, wx + 5.6, 0, -22, 1.2, .9, 6, 0); addCol(wx + 5.6, -22, .65, 3.1, .9); for (let i = 0; i < 3; i++) boxB(B, 'flat', 0x3a3d42, wx + 5.6, .9, -24 + i * 2, 1.0, .35, .6, 0);
    plate(B, signCell('PANZERWERK\nTaller de blindados'), wx + 6.5, 5.3, -34, -HP, 4.2, 1.57, false);
    for (const z of [-20, -48]) { cylV(B, 'brick', 0x8a766a, wx + 2.5, H + 1.0, z, .55, .45, 2.8, 8, 1); }
    API.pos.panzerwerk = [wx, -34]; }
  seal(S); CURB = null; panzergrabenBuild(S); return S;
}
function panzergrabenBuild() {
  if (API.pg) return API.pg;
  const S = sector('panzergraben', X + 171, -80, 32), B = S.b; CURB = B; const gx = X + 171, gz = -79;
  /* foso de demostración 20×6: contraescarpa y escarpa revestidas en madera; el fondo es el suelo (plano) */
  boxB(B, 'flat', 0x2a2218, gx, 0, gz, 20, .08, 3.4, 0);
  for (const s of [-1, 1]) { const z = gz + s * 2.55; boxB(B, 'flat', EA, gx, 0, z, 20, 1.9, 1.7, 0); boxB(B, 'wood', WDD, gx, 0, gz + s * 1.72, 20, 1.7, .16, 0); addCol(gx, z, 10, .85, 1.9, { cover: 1 });
    for (let x = -9.5; x <= 9.5; x += 2.375) boxB(B, 'wood', WDD, gx + x, 0, gz + s * 1.66, .2, 2.0, .2, 0); }
  for (const s of [-1, 1]) { boxB(B, 'flat', EA, gx + s * 10.55, 0, gz, 1.0, 1.9, 6.0, 0); addCol(gx + s * 10.55, gz, .5, 3, 1.9); }
  boxB(B, 'wood', WD, gx, 0, gz, 20, .1, 3.2, 0);
  /* puente tabular de cruce al centro (cierra el paso de vehículos pero no el de infantería: peldaños) */
  for (let i = 0; i < 4; i++) { const t = .4 * (i < 2 ? i + 1 : 4 - i); }
  /* dientes de dragón (Höcker) detrás */
  for (let i = 0; i < 7; i++) for (const r of [0, 1]) { const x = gx - 9 + i * 3 + r * 1.5, z = gz + 6.0 + r * 1.9; boxB(B, 'conc', 0x8d9096, x, 0, z, 1.5, .7, 1.5, .3); boxB(B, 'conc', 0x8d9096, x, .7, z, 1.0, .55, 1.0, .3); boxB(B, 'conc', 0x8d9096, x, 1.25, z, .5, .35, .5, .3); addCol(x, z, .78, .78, 1.6); }
  signAt(B, gx - 12.5, gz + 4.5, 'PANZERGRABEN\nFoso antitanque · demostración', -HP * 0 + HP, 2.8);
  /* Drahtverhau de muestra al frente (norte) */
  wireBuild(B, gx, gz - 7.4, 18, 4.2);
  API.pg = S; API.pos.panzergraben = [gx, gz]; seal(S); CURB = null; return S;
}
function wireBuild(B, x, z, w, d) {   /* Drahtverhau: piquetes de acero inclinados y alambre en tres hileras; se puede pasar arrastrándose por debajo (under) */
  for (let r = 0; r < 3; r++) { const zz = z - d / 2 + r * d / 2; for (let i = 0; i <= w / 1.5; i++) { const px = x - w / 2 + i * 1.5 + (r % 2) * .7; bar(B, 'flat', 0x5a5e62, [px, 0, zz], [px + .15, 1.25, zz + (r % 2 ? .15 : -.15)], .07); }
    bar(B, 'flat', 0x8a8a80, [x - w / 2, .35, zz], [x + w / 2, .45, zz], .025); bar(B, 'flat', 0x8a8a80, [x - w / 2, .75, zz], [x + w / 2, .8, zz], .025); bar(B, 'flat', 0x8a8a80, [x - w / 2, 1.1, zz], [x + w / 2, 1.15, zz], .025); }
  for (let i = 0; i < w / 1.5; i++) bar(B, 'flat', 0x8a8a80, [x - w / 2 + i * 1.5, .4, z - d / 2], [x - w / 2 + i * 1.5 + .8, 1.0, z + d / 2], .02);
  obstB.push({ x, z, hw: w / 2, hd: d / 2 + .2, h: 1.4, y0: .58, under: 1 });
}
API.wire = function (x, z, w, d) {
  const b = newB(), g = new T.Group(); wireBuild(b, x, z, w || 10, d || 3); finish(b, g, 'wire'); scene.add(g); RT.push(g); return g;
};
API.panzergraben = function () { if (!API.built) buildAll(); return API.pg; };
API.ehrenhofSlots = function () { if (!API.slots) buildAll(); return API.slots.map(s => Object.assign({}, s)); };

/* ------------------------------------------------------------------ SECTOR STAHLWERK */
function sStahl() {
  const S = sector('stahlwerk', X + 100, 74, 48), B = S.b; CURB = B;
  const sx = X + 100, sz = 74;
  hall(S, { x: sx, z: sz, w: 36, d: 20, h: 8, t: .6, km: 'brick', col: 0x9c8a80, ops: [{ s: 'b', c: -6, w: 5.2, h: 5 }, { s: 'b', c: 10, w: 3, h: 3.2 }, { s: 'l', c: 0, w: 2.2, h: 2.8 }], win: { b: 6, f: 6, l: 1, r: 3 }, wy: 4.6, wh: 2.2, ww: 1.4, roof: 'gable', rise: 3.4, ov: .6, ridge: 'x', rcol: 0x34404a, noCeil: false, noCornice: false });
  const F = frame(sx, sz, 0);
  /* interior: hornos, cuchara de colada, rieles y puente grúa */
  F.box(B, 'brick', 0x6a5a52, -7, 4.0, 5.2, 4.8, 5.2, 0); F.col(-7, 4.0, 5.2, 4.8, 3.6, { cover: 1 }); F.box(B, 'flat', 0xff7a20, -7, 1.55, 2.7, 3.0, .05, 1.2, 1.2 * 0);
  F.box(B, 'brick', 0x6a5a52, 5, 5.0, 5.2, 4.8, 5.2, 0); F.col(5, 5.0, 5.2, 4.8, 3.6);
  for (const cx of [-7, 5]) F.box(B, 'flat', 0x2a2d31, cx, 5.2 - 4.8 * 0 - 7.2 * 0 + (cx > 0 ? -.15 : -.05) * 0, .9, 1.4, 3.0, 2.9 * 0, .8);
  for (let i = 0; i < 2; i++) F.box(B, 'steel', 0x50565c, -7 + i * 12, 0, .8, 2.0, .6, 0);
  cylV(B, 'flat', 0x2a2d31, F.P(-12.2, -3.6)[0], 0, F.P(-12.2, -3.6)[1], 1.0, .8, 1.5, 8, 1); addCol(F.P(-12.2, -3.6)[0], F.P(-12.2, -3.6)[1], 1.0, 1.0, 1.5);
  for (const lz of [-3.2, -2.3]) F.box(B, 'flat', 0x4a4a48, 0, lz, 34, .12, .1, .12);
  for (const lx of [-16.6, 16.6]) F.box(B, 'steel', 0x50565c, lx, 0, .5, 7.2, .5, 0), 0;
  bar(B, 'flat', 0x50565c, F.P(-16.5, 0).concat([]).slice(0, 0).length ? [0, 0, 0] : [sx - 16.5, 6.3, sz - 6], [sx + 16.5, 6.3, sz - 6], .35); bar(B, 'flat', 0x50565c, [sx - 16.5, 6.3, sz + 6], [sx + 16.5, 6.3, sz + 6], .35);
  bar(B, 'flat', 0xc9a23a, [sx + 2, 6.3, sz - 6], [sx + 2, 6.3, sz + 6], .45); boxB(B, 'flat', 0x2c2e30, sx + 2, 5.0, sz, 1.2, .8, 1.2, 0); bar(B, 'flat', 0x2a2a2a, [sx + 2, 5.0, sz], [sx + 2, 3.2, sz], .05);
  for (const x of [-12, -4, 4, 12]) { F.box(B, 'steel', 0x50565c, x, 8.5, .35, 6.2, .35, 0); F.col(x, 8.5, .35, .35, 6.2); }
  /* cartel, bandera, chimenea de 38 m en (118, 70) */
  plate(B, signCell('STAHLWERK\nAcería de la Marca'), sx - 6, 7.2, sz - 10.32, PI, 4.4, 1.65, false); shield(B, sx + 10, 6.8, sz - 10.32, PI, 1.4);
  const cx = X + 118, cz = 70, h = 38;
  boxB(B, 'stone', STN, cx, 0, cz, 4.8, 1.2, 4.8, 0); addCol(cx, cz, 2.4, 2.4, 1.2, { step: 1 });
  cyl(B, 'brick', 0x9a8070, [cx, 1.2, cz], [cx, h, cz], 1.9, 1.15, 12, 1); obst.push({ x: cx, z: cz, r: 1.9 });
  for (const y of [h - 6.5, h - 4.5]) cyl(B, 'flat', GRN, [cx, y, cz], [cx, y + .7, cz], 1.27 - (h - y) * 0 + .02, 1.25, 12, 0);
  cyl(B, 'flat', CH, [cx, h - 1.1, cz], [cx, h + .5, cz], 1.3, 1.34, 12, 1);
  for (let y = 4; y < h - 2; y += .6) boxB(B, 'flat', 0x2a2d31, cx + 1.9 - y * .0165 + .05, y, cz, .06, .08, .5, 0);
  for (const y of [8, 18, 28]) cyl(B, 'flat', 0x2a2d31, [cx, y, cz], [cx, y + .2, cz], 1.9 - (y - 1.2) * .0204 + .04, 1.9 - (y - 1.2) * .0204 + .04, 12, 0);
  API.pos.chimenea = [cx, cz, h];
  /* apartadero de acero: vía corta con tope y vagoneta de escoria */
  { const vx = X + 96; for (let z = 52; z <= 64; z += 1.2) boxB(B, 'wood', 0x3a2a1a, vx, 0, z, 2.6, .12, .3, 0); for (const s of [-.7, .7]) bar(B, 'flat', 0x5a5e62, [vx + s, .2, 51.4], [vx + s, .2, 64.2], .12);
    boxB(B, 'flat', 0x2a2c2e, vx, 0, 52.2, 2.4, .8, .4, 0); addCol(vx, 52.2, 1.2, .2, .8);
    boxB(B, 'flat', 0x3a3d40, vx, .42, 58.5, 2.0, .8, 3.0, 0); for (const sz2 of [-1, 1]) for (const sx2 of [-1, 1]) cyl(B, 'flat', 0x1a1c1e, [vx + sx2 * 1.02, .3, 58.5 + sz2 * 1.0], [vx + sx2 * 1.1, .3, 58.5 + sz2 * 1.0], .3, .3, 8, 2);
    boxB(B, 'flat', 0x2a2218, vx, 1.2, 58.5, 1.7, .2, 2.7, 0); addCol(vx, 58.5, 1.1, 1.6, 1.4); }
  banner(B, sx - 20.5, sz - 11.5, 0, 6.5); API.pos.stahlwerk = [sx, sz];
  seal(S); CURB = null;
  API.smokeStack(cx, cz, h + .5, { sz: 4, col: 0x4a4846, vy: 1.8, per: .5, op: .55 }); return S;
}

/* ------------------------------------------------------------------ SECTOR KOHLENLAGER */
function sKohle() {
  const S = sector('kohlenlager', X - 84, 38, 38), B = S.b; CURB = B;
  /* vía de apartadero: curva desde el empalme (x -56, z 48) hasta z 43.5 y recta hacia el oeste hasta x -100 */
  const rails = (p0, p1) => { const d = [p1[0] - p0[0], p1[1] - p0[1]], L = Math.hypot(d[0], d[1]), n = [-d[1] / L, d[0] / L]; for (const s of [-.75, .75]) bar(B, 'flat', 0x6a6a6a, [p0[0] + n[0] * s, .22, p0[1] + n[1] * s], [p1[0] + n[0] * s, .22, p1[1] + n[1] * s], .13); const k = Math.max(1, Math.round(L / 1.3)); for (let i = 0; i < k; i++) { const t = (i + .5) / k, cx2 = p0[0] + d[0] * t, cz2 = p0[1] + d[1] * t; boxB(B, 'wood', 0x3a2a1a, cx2, .02, cz2, .4, .14, 3.2, -Math.atan2(d[1], d[0]) + HP * 0 + 0); } };
  rails([X - 58, 43.5], [X - 100, 43.5]);
  { let p = [X - 56, 48]; for (let i = 1; i <= 4; i++) { const t = i / 4, e = [X - 56 - 4 * Math.sin(t * HP) * 1.0, 48 - 4.5 * (1 - Math.cos(t * HP))]; rails(p, e); p = e; } }
  /* vagones de carbón (2) */
  for (const wx of [X - 70, X - 82]) {
    boxB(B, 'flat', 0x2a2d31, wx, .5, 43.5, 7.0, .35, 2.5, 0); boxB(B, 'flat', 0x4a3a2a, wx, .85, 43.5, 6.8, 1.5, 2.6, 0); boxB(B, 'wood', 0x5a4a38, wx, .85, 43.5, 6.9, 1.4, 2.5, 0);
    boxB(B, 'flat', COAL, wx, 2.2, 43.5, 6.3, .5, 2.1, 0); for (let i = 0; i < 6; i++) boxB(B, 'flat', COAL, wx - 2.5 + i * 1.0, 2.7, 43.5 + (i % 2 ? .3 : -.3), .9, .35, .9, i);
    for (const ax of [-2.5, 2.5]) for (const s of [-1, 1]) cyl(B, 'flat', 0x1a1c1e, [wx + ax, .42, 43.5 + s * 1.2], [wx + ax, .42, 43.5 + s * 1.3], .42, .42, 10, 2);
    addCol(wx, 43.5, 3.5, 1.3, 2.7, { cover: 1 }); boxB(B, 'flat', GRN, wx, 1.4, 42.18, 1.4, .3, .04, 0); }
  boxB(B, 'flat', 0x2a2d31, X - 75.9, .5, 43.5, .5, .25, .9, 0);
  /* tolva con estructura de acero y escalera */
  { const tx = X - 66, tz = 36.5; for (const sx of [-1.4, 1.4]) for (const sz of [-1.4, 1.4]) { bar(B, 'flat', STL, [tx + sx, 0, tz + sz], [tx + sx, 3.2, tz + sz], .18); addCol(tx + sx, tz + sz, .12, .12, 3.2); }
    for (const s of [-1, 1]) { bar(B, 'flat', STL, [tx - 1.4, 1.6, tz + s * 1.4], [tx + 1.4, 1.6, tz + s * 1.4], .1); bar(B, 'flat', STL, [tx + s * 1.4, 1.6, tz - 1.4], [tx + s * 1.4, 1.6, tz + 1.4], .1); }
    const hp = (a, b2, c, d) => emit(B, 'steel', 0x5a6068, [a, b2, c, d], [tx, 3.5, tz]);
    emit(B, 'steel', 0x5a6068, [[tx - 1.6, 3.2, tz + 1.6], [tx + 1.6, 3.2, tz + 1.6], [tx + .35, 1.4, tz + .35], [tx - .35, 1.4, tz + .35]], [tx, 2.5, tz]); emit(B, 'steel', 0x5a6068, [[tx + 1.6, 3.2, tz - 1.6], [tx - 1.6, 3.2, tz - 1.6], [tx - .35, 1.4, tz - .35], [tx + .35, 1.4, tz - .35]], [tx, 2.5, tz]);
    emit(B, 'steel', 0x5a6068, [[tx + 1.6, 3.2, tz + 1.6], [tx + 1.6, 3.2, tz - 1.6], [tx + .35, 1.4, tz - .35], [tx + .35, 1.4, tz + .35]], [tx, 2.5, tz]); emit(B, 'steel', 0x5a6068, [[tx - 1.6, 3.2, tz - 1.6], [tx - 1.6, 3.2, tz + 1.6], [tx - .35, 1.4, tz + .35], [tx - .35, 1.4, tz - .35]], [tx, 2.5, tz]);
    boxB(B, 'flat', COAL, tx, 3.0, tz, 3.0, .3, 3.0, 0); API.pos.tolva = [tx, tz]; }
  /* parva existente: tablas de contención y carretilla; rótulo */
  for (let i = 0; i < 4; i++) boxB(B, 'wood', WD, X - 96.4 + i * 0, i * .0, 30.6, 0, 0, 0, 0);
  boxB(B, 'wood', WDD, X - 82.5, 0, 31.2, 16, .8, .2, 0); addCol(X - 82.5, 31.2, 8, .1, .8);
  boxB(B, 'wood', WD, X - 94, .3, 38.5, 1.2, .3, .8, .4); cylV(B, 'flat', 0x2a2d31, X - 94.4, 0, 38.0, .3, .3, .1, 8, 1);
  signAt(B, X - 100, 39, 'KOHLENLAGER\nDepósito de carbón', HP * 0 + HP, 2.8);
  seal(S); CURB = null; return S;
}

/* ------------------------------------------------------------------ SECTOR REITERHOF: picadero, establos */
function sReiter() {
  const S = sector('reiterhof', X - 122, -12, 50), B = S.b; CURB = B;
  plate(B, signCell('REITERHOF · STALLUNG\nCaballerizas y establos'), X - 96.78, 2.15, -10, HP, 3.0, 1.1, false);
  for (let i = 0; i < 3; i++) { boxB(B, 'wood', WD, X - 97.9, .7, -6 - i * 4, .5, .15, 1.7, 0); boxB(B, 'wood', WDD, X - 97.9, .15, -6 - i * 4, .5, .55, .08, 0); }
  boxB(B, 'wood', WD, X - 95.6, 0, -2.6, 1.0, .6, 2.2, 0); addCol(X - 95.6, -2.6, .55, 1.1, .6, { cover: 1 });
  /* picadero 36×30 centrado en (-130,-12): valla de 1.2 m con aperturas al este (z -12) y sur (x -130) */
  { const cx = X - 130, cz = -12, hx = 18, hz = 15;
    const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3)), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; boxB(B, 'wood', WDD, x, 0, z, .18, 1.35, .18, 0); }
      for (const y of [.5, .9, 1.2]) bar(B, 'wood', WD, [x0, y, z0], [x1, y, z1], .09); const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; addCol(mx, mz, ax ? L / 2 : .09, ax ? .09 : L / 2, 1.3); };
    rail(cx - hx, cz - hz, cx + hx, cz - hz); rail(cx - hx, cz + hz, cx - 2, cz + hz); rail(cx + 2, cz + hz, cx + hx, cz + hz); rail(cx - hx, cz - hz, cx - hx, cz + hz);
    rail(cx + hx, cz - hz, cx + hx, cz - 8); rail(cx + hx, cz - 4, cx + hx, cz + hz);
    boxB(B, 'cob', 0x6a5a48, cx, 0, cz, 35.4, .03, 29.4, 0);
    for (const dz of [-8, -4]) boxB(B, 'wood', WDD, cx + hx, 0, cz + dz, .3, 1.7, .3, 0);
    plate(B, signCell('REITBAHN\nPicadero'), cx + hx + .4, 2.2, cz - 6, HP, 1.8, .675, false); boxB(B, 'wood', WDD, cx + hx + .2, 0, cz - 6, .12, 2.0, 1.6, 0);
    /* bebederos, comederos y fardos */
    for (const [tx, tz] of [[cx + 12, cz - 13.2], [cx - 14, cz - 13.2], [cx - 16.5, cz + 4]]) { boxB(B, 'wood', WD, tx, 0, tz, 2.6, .55, .7, 0); boxB(B, 'flat', 0x2a4a5a, tx, .5, tz, 2.3, .04, .5, 0); addCol(tx, tz, 1.3, .35, .6); }
    const bale = (x, z, y) => boxB(B, 'wood', 0xc4a85a, x, y, z, 1.0, .5, .5, 0); for (let i = 0; i < 6; i++) { const lx = cx - 16.6 + (i % 3) * 1.05, lz = cz - 12.8 + ((i / 3) | 0) * .55; bale(lx, lz, 0); } bale(cx - 16.1, cz - 12.8, .5); bale(cx - 15.1, cz - 12.8, .5); bale(cx - 15.6, cz - 12.8, 1.0);
    addCol(cx - 15.6, cz - 12.55, 1.6, .55, 1.5, { cover: 1 });
    for (let i = 0; i < 4; i++) { bale(X - 91.5, -22.5 + i * 1.1, 0); } addCol(X - 91.5, -21, .55, 2.3, .5);
    for (let i = 0; i < 3; i++) boxB(B, 'wood', 0xc4a85a, X - 108, i * .0, -26 + i * 0, 0, 0, 0, 0);
    for (const bx of [cx + 3, cx - 3]) { boxB(B, 'wood', WDD, bx, 0, cz + 14.4, .12, 1.6, .12, 0); bar(B, 'flat', LIME, [bx, 1.55, cz + 14.4], [bx, 1.55, cz + 14.4 + .0], .01); }
    API.pos.picadero = [cx, cz]; API.pos.bebedero = [cx + 12, cz - 13.2]; }
  banner(B, X - 94, 3.5, 0, 5.4);
  seal(S); CURB = null; return S;
}

/* ------------------------------------------------------------------ SECTOR LUFTSTÜTZPUNKT: hangar, manga, Drachenhorst, Forschungsstelle, puesto antiaéreo */
function sLuft() {
  const S = sector('luft', X - 150, -78, 50), B = S.b; CURB = B;
  const hx = X - 165, hz = -60;
  hall(S, { x: hx, z: hz, w: 16, d: 12, h: 5.2, t: .5, km: 'steel', col: 0x7d8a96, ops: [{ s: 'f', c: 0, w: 10, h: 4.6 }], win: { b: 2, l: 1, r: 1 }, wy: 3.2, wh: 1.2, roof: 'gable', rise: 2.6, ov: .6, ridge: 'x', rcol: 0x3c4654, noCornice: true, gk: 'steel' });
  { const F = frame(hx, hz, 0); F.box(B, 'conc', 0x777a7e, 0, 0, 16, .14, 12, 0); F.box(B, 'conc', 0x7a7c80, 0, 8.5, 12, .12, 8, 0);
    /* avión de observación biplano (ala geométrica, sin ave): fuselaje, dos alas, montantes, cola, tren */
    const px = hx, pz = hz - 1;
    boxB(B, 'wood', 0xa89a7a, px, 1.0, pz, .7, .75, 5.2, 0); boxB(B, 'flat', HG, px, 1.5, pz + 1.7, .74, .12, 1.4, 0); boxB(B, 'flat', STL, px, 1.15, pz + 2.7, .9, .9, .25, 0);
    cyl(B, 'flat', 0x2a2d31, [px, 1.3, pz + 2.85], [px, 1.3, pz + 3.1], .28, .28, 8, 2); boxB(B, 'wood', WDD, px, .5, pz + 3.18, .08, 2.4, .12, 0); boxB(B, 'wood', WDD, px, 1.5, pz + 3.18, 2.4, .08, .12, 0);
    boxB(B, 'wood', 0xb0a080, px, .7, pz - 2.9, .14, 1.0, 1.0, 0); boxB(B, 'wood', 0xb0a080, px, 1.2, pz - 2.9, 1.8, .06, .8, 0);
    for (const y of [.95, 2.05]) { boxB(B, 'canvas', 0xc0b490, px, y, pz + .2, 8.4, .1, 1.5, 0); boxB(B, 'flat', GRN, px - 3.5, y + .1, pz + .2, .5, .02, 1.4, 0); boxB(B, 'flat', GRN, px + 3.5, y + .1, pz + .2, .5, .02, 1.4, 0); }
    for (const sx of [-3.8, -1.4, 1.4, 3.8]) { bar(B, 'wood', WDD, [px + sx, 1.0, pz - .2], [px + sx, 2.0, pz - .2], .08); bar(B, 'wood', WDD, [px + sx, 1.0, pz + .6], [px + sx, 2.0, pz + .6], .08); }
    for (const sx of [-1, 1]) { cyl(B, 'flat', 0x1a1c1e, [px + sx * .9, .38, pz + .9], [px + sx * 1.0, .38, pz + .9], .38, .38, 10, 2); bar(B, 'flat', STL, [px + sx * .35, 1.0, pz + .8], [px + sx * .9, .38, pz + .9], .06); }
    addCol(px, pz + .2, 4.3, .9, 2.2, { cover: 1 }); addCol(px, pz, .5, 2.9, 1.6);
    for (let i = 0; i < 5; i++) barrel(B, hx + 6.2, hz - 4.4 + i * .0 + 0, 0x7a1a24 - i * 0), 0;
    crate(B, hx - 6.6, hz - 4.2, 1.0, 0x5a5648); crate(B, hx - 6.6, hz - 2.9, .8, 0x5a5648); }
  plate(B, signCell('LUFTSTÜTZPUNKT\nBase aérea · observación'), hx, 5.45 - .15, hz + 6.3, 0, 4.4, 1.65, false); shield(B, hx - 5.8, 3.2, hz + 6.3, 0, 1.2); shield(B, hx + 5.8, 3.2, hz + 6.3, 0, 1.2);
  /* manga de viento (8 m) */
  { const wx = X - 148, wz = -52, h = 8; cylV(B, 'flat', STL, wx, 0, wz, .08, .12, h, 6, 1); addCol(wx, wz, .15, .15, h);
    const seg = [[GRN, 1.0], [LIME, .85], [GRN, .72], [LIME, .6], [GRN, .5]]; let x0 = 0; seg.forEach(([c, r], i) => { cyl(B, 'canvas', c, [wx + x0, h - .3 - i * .04, wz], [wx + x0 + .75, h - .3 - i * .08, wz], r * .5, (seg[i + 1] ? seg[i + 1][1] : .4) * .5, 8, 0); x0 += .75; });
    bar(B, 'flat', STL, [wx, h - .3, wz], [wx + .1, h - .3, wz], .07); }
  /* Drachenhorst: nido de práctica (ramas y troncos apilados) en (-150,-104) */
  { const nx = X - 150, nz = -104;
    boxB(B, 'flat', 0x3a2c20, nx, 0, nz, 8.4, .25, 8.4, 0);
    const ring = (x, z, sx, sz, h) => { for (let l = 0; l < 3; l++) for (let i = 0; i < 4; i++) boxB(B, 'wood', l % 2 ? WD : WDD, x, l * .3, z, sx, .3, sz, 0), 0; };
    for (let l = 0; l < 4; l++) { const y = l * .32, o = (l % 2) * .18; boxB(B, 'wood', l % 2 ? WD : 0x6a5036, nx, y, nz - 4.1, 9.0 - o, .32, .6, 0); boxB(B, 'wood', l % 2 ? WD : 0x6a5036, nx - 4.1, y, nz, .6, .32, 7.4, 0); boxB(B, 'wood', l % 2 ? WD : 0x6a5036, nx + 4.1, y, nz, .6, .32, 7.4, 0);
      boxB(B, 'wood', l % 2 ? WD : 0x6a5036, nx - 2.75, y, nz + 4.1, 3.4 - o, .32, .6, 0); boxB(B, 'wood', l % 2 ? WD : 0x6a5036, nx + 2.75, y, nz + 4.1, 3.4 - o, .32, .6, 0); }
    addCol(nx, nz - 4.1, 4.5, .3, 1.3); addCol(nx - 4.1, nz, .3, 3.7, 1.3); addCol(nx + 4.1, nz, .3, 3.7, 1.3); addCol(nx - 2.75, nz + 4.1, 1.7, .3, 1.3); addCol(nx + 2.75, nz + 4.1, 1.7, .3, 1.3);
    for (let i = 0; i < 14; i++) { const a = i * 1.13; boxB(B, 'wood', 0xb8a070, nx + Math.cos(a) * (1 + i * .15), .25, nz + Math.sin(a) * (1 + i * .15), 1.4, .08, .12, a); }
    for (let i = 0; i < 3; i++) boxB(B, 'flat', i ? 0xe8dfc6 : 0xd8d0b8, nx + (i - 1) * .9, .25, nz + (i - 1) * .4, .5, .4, .5, i); API.pos.nido = [nx, nz]; }
  /* Drachenforschungsstelle (-156,-95) 6×5 con vitrina de escamas */
  { const fx = X - 157, fz = -94;
    hall(S, { x: fx, z: fz, w: 6, d: 5, h: 3.0, km: 'brick', col: 0xa09a98, ops: [{ s: 'f', c: -1.2, w: 1.5, h: 2.3 }], win: { b: 1, l: 1, r: 1 }, roof: 'gable', rise: 1.4, ov: .4, ridge: 'x', rcol: 0x3c4654 });
    plate(B, signCell('DRACHENFORSCHUNGSSTELLE\nEstación de estudio de dracos'), fx + 1.2, 2.55, fz + 2.62, 0, 2.2, .83, false);
    const vx = fx + 4.9, vz = fz + 4.6; boxB(B, 'wood', WDD, vx, 0, vz, 2.2, .8, 1.0, 0); boxB(B, 'flat', DRK, vx, .8, vz, 2.0, 1.1, .8, 0);
    for (let i = 0; i < 12; i++) { const c = i % 3 === 0 ? 0x2e5a3c : i % 3 === 1 ? 0x3a6a46 : 0x24483a; boxB(B, 'flat', c, vx - .8 + (i % 6) * .32, 1.0 + ((i / 6) | 0) * .45, vz + .42, .3, .26, .05, ((i * 37) % 10) * .01); }
    bar(B, 'flat', STL, [vx - 1.05, .8, vz + .5], [vx - 1.05, 1.95, vz + .5], .06); bar(B, 'flat', STL, [vx + 1.05, .8, vz + .5], [vx + 1.05, 1.95, vz + .5], .06); bar(B, 'flat', STL, [vx - 1.05, 1.95, vz + .5], [vx + 1.05, 1.95, vz + .5], .06);
    addCol(vx, vz, 1.1, .5, 1.9, { cover: 1 }); }
  /* puesto antiaéreo (-132,-92): anillo de sacos con plataforma para la MG de campaña */
  { const fx = X - 132, fz = -92, F = frame(fx, fz, 0); boxB(B, 'wood', 0x6a5a48, fx, 0, fz, 3.6, .14, 3.6, 0);
    API.flakOwn = []; sackRun(F, -3.0, 3.0, -2.6, .9, 1.1, API.flakOwn); sackRun(F, -3.0, 0.1, 2.6, .9, 1.1, API.flakOwn); sackRunZ(F, -2.6, -2.2, 2.2, .9, 1.1, API.flakOwn); sackRunZ(F, 2.6, -2.2, 2.2, .9, 1.1, API.flakOwn);
    crate(B, fx + 1.6, fz + 2.1, .6, 0x5a5648, .3, false); crate(B, fx - 1.7, fz + 1.9, .5, 0x5a5648, .1, false);
    signAt(B, fx + 4.3, fz + 3.2, 'FLAKSTAND\nPuesto antiaéreo', 0, 2.4); API.pos.flak = [fx, fz]; }
  banner(B, hx + 9.5, hz + 7, 0, 7, true);
  seal(S); CURB = null; return S;
}

/* ------------------------------------------------------------------ TRINCHERA DE PRÁCTICA POR SEGMENTOS */
const FH = 1.3, RH = 1.05;
/* rect = [x0,x1,z0,z1,h,rev] local (x a lo largo, z hacia el frente +); tipos: F frente (cobertura, sacos), W pared, S banqueta (step), R techo */
function segDef(tipo) {
  const D = { cor: [], F: [], W: [], S: [], R: [], arc: null };
  const rect = (a, b) => b;
  switch (tipo) {
    case 'angulo':
      D.cor = [[-3, .8, -.8, .8], [-.8, .8, -3, .8]]; D.F = [[-3, 1.7, .8, 1.7, FH, '-z', 'x'], [.8, 1.7, -3, .8, FH, '-x', 'z']];
      D.W = [[-3, -.8, -1.7, -.8, RH, '+z'], [-1.7, -.8, -3, -1.7, RH, '+x']]; D.S = [[-3, .8, .3, .8, .5, '-z']]; break;
    case 'curva': D.arc = true; D.cor = [[-3, 3, -3, 3]]; break;
    case 'entrada':
      D.cor = [[-3, 3, -.8, .8], [-.8, .8, -2.6, -.8]]; D.F = [[-3, 3, .8, 1.7, FH, '-z', 'x']]; D.W = [[-3, -.8, -1.7, -.8, RH, '+z,+x'], [.8, 3, -1.7, -.8, RH, '+z,-x']]; D.S = [[-3, 3, .3, .8, .5, '-z']];
      D.ramp = [[-.8, .8, -2.6, -1.7, .25]]; break;
    case 'fuego':
      D.cor = [[-3, 3, -.8, .8]]; D.F = [[-3, -1, .8, 1.7, FH, '-z', 'x'], [-1, 1, .8, 1.7, .95, '-z', 'x'], [1, 3, .8, 1.7, FH, '-z', 'x']]; D.W = [[-3, 3, -1.7, -.8, RH, '+z']]; D.S = [[-3, 3, .1, .8, .5, '-z']]; break;
    case 'refugio':
      D.cor = [[-3, 3, -.8, .8]]; D.F = [[-3, -2, .8, 1.7, FH, '-z', 'x'], [-2, 2, .8, 1.7, 2.05, '-z', null], [2, 3, .8, 1.7, FH, '-z', 'x']]; D.W = [[-3, -2, -1.7, -.8, RH, '+z'], [-2, 2, -1.7, -.8, 2.05, '+z'], [2, 3, -1.7, -.8, RH, '+z']];
      D.S = [[-3, 3, .3, .8, .5, '-z']]; D.R = [[-2.1, 2.1, -1.9, 1.9, 2.05, 2.55]]; break;
    case 'ramal':
      D.cor = [[-3, 3, -.8, .8], [-.8, .8, -4.35, -.8]]; D.F = [[-3, 3, .8, 1.7, FH, '-z', 'x']]; D.W = [[-3, -.8, -1.7, -.8, RH, '+z,+x'], [.8, 3, -1.7, -.8, RH, '+z,-x'], [-1.7, -.8, -5.25, -1.7, RH, '+x'], [.8, 1.7, -5.25, -1.7, RH, '-x'], [-1.7, 1.7, -5.25, -4.35, RH, '+z']]; D.S = [[-3, 3, .3, .8, .5, '-z']]; break;
    case 'nido':
      D.cor = [[-3, 3, -.8, .8]]; D.F = [[-3, -.7, .8, 1.7, FH, '-z', 'x'], [.7, 3, .8, 1.7, FH, '-z', 'x'], [-.7, .7, .8, 1.7, .8, '-z', 'x']]; D.W = [[-3, 3, -1.7, -.8, RH, '+z']]; D.S = [[-3, -1.2, .1, .8, .5, '-z'], [1.2, 3, .1, .8, .5, '-z']]; D.mg = true; break;
    default:
      D.cor = [[-3, 3, -.8, .8]]; D.F = [[-3, 3, .8, 1.7, FH, '-z', 'x']]; D.W = [[-3, 3, -1.7, -.8, RH, '+z']]; D.S = [[-3, 3, .3, .8, .5, '-z']];
  }
  return D;
}
const SEGT = ['recto', 'angulo', 'curva', 'entrada', 'fuego', 'refugio', 'ramal', 'nido'];
const snapQ = ry => ((Math.round((ry || 0) / HP) % 4) + 4) % 4;
function segFoot(tipo, x, z, q) {   /* huella AABB para validar colocación */
  const D = segDef(tipo); let x0 = -3.2, x1 = 3.2, z0 = -1.8, z1 = 1.8; if (tipo === 'ramal') z0 = -5.3; if (tipo === 'angulo') { z0 = -3.1; x1 = 1.8; } if (tipo === 'entrada') z0 = -2.7; if (tipo === 'curva') { z0 = -3.1; x1 = 4.9; z1 = 4.8; }
  const F = frame(x, z, q), a = F.P(x0, z0), b = F.P(x1, z1); return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, hw: Math.abs(b[0] - a[0]) / 2, hd: Math.abs(b[1] - a[1]) / 2 };
}
API.canPlace = function (x, z, ry, tipo, ign) {
  tipo = tipo || 'recto'; const f = segFoot(tipo, x, z, snapQ(ry)); if (HY(x - (X + 20), z + 90) + 6 > 205) return false;
  for (const o of obstB) { if (ign && ign.indexOf(o) >= 0) continue; if (o.hw === undefined || o.h < .2 || o.step) continue; if (Math.abs(o.x - f.x) < o.hw + f.hw - .05 && Math.abs(o.z - f.z) < o.hd + f.hd - .05) return false; }
  for (const o of obst) if (Math.abs(o.x - f.x) < f.hw + o.r && Math.abs(o.z - f.z) < f.hd + o.r) return false;
  return true;
};
API.segment = function (x, z, ry, o) { return makeSeg(x, z, ry, o, false); };
API.nest = function (x, z, ry, o) { return makeSeg(x, z, ry, Object.assign({ tipo: 'nido' }, o || {}), true); };
function makeSeg(x, z, ry, o, isNest) {
  o = o || {}; const tipo = o.tipo || (isNest ? 'nido' : 'recto'), sacos = o.sacos === 2 ? 2 : 1, q = snapQ(ry), F = frame(x, z, q), D = segDef(tipo), det = DET();
  const s = { tipo, x, z, ry: q * HP, q, estado: 0, g: new T.Group(), ob: [], cv: [], sk: [], mg: null, F, D, st2: [], st3: [], gate: [] }; s.g.name = 'seg:' + tipo; scene.add(s.g); API.segs.push(s);
  const b = newB(), gy = 0; let fl = null, wd = null;
  /* ---- marcado: líneas de cal, estacas y cuerda ---- */
  b.tag = 'mark'; { const c = D.arc ? [[-3, 3, -3, 3]] : D.cor;
    for (const r of D.arc ? [] : D.cor) { for (const zz of [r[2], r[3]]) F.box(b, 'flat', LIME, (r[0] + r[1]) / 2, zz, r[1] - r[0], .05, .1, .12); for (const xx of [r[0], r[1]]) F.box(b, 'flat', LIME, xx, (r[2] + r[3]) / 2, .1, .05, r[3] - r[2], .12); }
    const ex = D.arc ? [-3.4, 3.4, -3.4, 3.4] : [-3.0, 3.0, -1.0, 1.0]; for (const [lx, lz] of [[ex[0], ex[2]], [ex[1], ex[2]], [ex[0], ex[3]], [ex[1], ex[3]]]) { F.box(b, 'wood', WDD, lx, lz, .08, .7, .08, 0); F.box(b, 'flat', GRN, lx, lz, .1, .1, .1, .7); }
    const p = (lx, lz, y) => { const w = F.P(lx, lz); return [w[0], y, w[1]]; }; bar(b, 'flat', 0xd8c8a0, p(ex[0], ex[2], .6), p(ex[1], ex[2], .6), .02); bar(b, 'flat', 0xd8c8a0, p(ex[0], ex[3], .6), p(ex[1], ex[3], .6), .02); }
  /* ---- frente de tierra (solo estado 2) ---- */
  b.tag = 'front';
  const earthBox = (r, col) => F.box(b, 'flat', col || EA, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, r[1] - r[0], r[4], r[3] - r[2], -.1 + 0);
  const bx = (r, y0, y1, col) => { F.box(b, 'flat', col || EA, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, r[1] - r[0], y1 - y0, r[3] - r[2], y0); };
  if (!D.arc) for (const r of D.F) { if (r[6]) F.box(b, 'flat', 0x544230, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, r[1] - r[0], r[4] + .1, r[3] - r[2], -.1); }
  /* ---- excavado: tierra, suelo oscuro, banquetas, paredes ---- */
  b.tag = 'dig';
  if (!D.arc) {
    for (const r of D.cor) F.box(b, 'flat', 0x2a2018, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, r[1] - r[0], .06, r[3] - r[2], 0);
    for (const r of D.F) if (!r[6]) F.box(b, 'flat', EA, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, r[1] - r[0], r[4], r[3] - r[2], -.1);
    for (const r of D.W) { F.box(b, 'flat', 0x54402e, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, r[1] - r[0], r[4] + .1, r[3] - r[2], -.1); }
    for (const r of D.S) F.box(b, 'flat', 0x4e3c2a, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, r[1] - r[0], r[4], r[3] - r[2], 0);
    if (D.ramp) for (const r of D.ramp) F.box(b, 'flat', 0x4e3c2a, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, r[1] - r[0], r[4], r[3] - r[2], 0);
    for (const r of D.F) F.box(b, 'flat', 0x40321f, (r[0] + r[1]) / 2, r[3] + .55, r[1] - r[0], .5, .6, 0);
    if (D.R.length) for (const r of D.R) { F.box(b, 'flat', 0x544230, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, r[1] - r[0], r[5] - r[4], r[3] - r[2], r[4]); F.box(b, 'flat', 0x4a3a28, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, r[1] - r[0] + .4, .35, r[3] - r[2] + .4, r[5]); }
  } else arcBuild(s, b, 'dig');
  /* ---- reforzado: revestimiento de madera, postes, tablas de piso, travesaños ---- */
  b.tag = 'ref';
  if (!D.arc) {
    const fc = r => { const out = []; (r[5] || '').split(',').forEach(f => { if (f) out.push(f); }); return out; };
    for (const r of D.F.concat(D.W)) for (const f of fc(r)) {
      const h = r[4] - .05, cx = (r[0] + r[1]) / 2, cz = (r[2] + r[3]) / 2;
      if (f === '-z') F.box(b, 'wood', WD, cx, r[2] - .04, r[1] - r[0], h, .08, 0); else if (f === '+z') F.box(b, 'wood', WD, cx, r[3] + .04, r[1] - r[0], h, .08, 0);
      else if (f === '-x') F.box(b, 'wood', WD, r[0] - .04, cz, .08, h, r[3] - r[2], 0); else if (f === '+x') F.box(b, 'wood', WD, r[1] + .04, cz, .08, h, r[3] - r[2], 0);
      const alongX = f === '-z' || f === '+z', L = alongX ? r[1] - r[0] : r[3] - r[2], n = Math.max(1, Math.round(L / 1.5));
      for (let i = 0; i <= n; i++) { const t = i / n, px = alongX ? r[0] + (r[1] - r[0]) * t : (f === '-x' ? r[0] - .1 : r[1] + .1), pz = alongX ? (f === '-z' ? r[2] - .1 : r[3] + .1) : r[2] + (r[3] - r[2]) * t; F.box(b, 'wood', WDD, px, pz, .14, r[4] + .05, .14, 0); }
    }
    for (const r of D.cor) F.box(b, 'wood', 0x5a4838, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, r[1] - r[0] - .1, .09, r[3] - r[2] - .1, .02);
    for (const r of D.S) F.box(b, 'wood', WD, (r[0] + r[1]) / 2, (r[2] + r[3]) / 2, r[1] - r[0], r[4] + .03, r[3] - r[2] - .05 + 0, 0);
    if (D.R.length) for (const r of D.R) { for (let i = 0; i < 9; i++) F.box(b, 'wood', i % 2 ? WD : WDD, -2.0 + i * .5, 0, .46, .24, 3.7, 2.05 + 0); }
    if (tipo === 'entrada') { for (const sx of [-1, 1]) F.box(b, 'wood', WDD, sx * .95, -1.9, .18, 2.2, .18, 0); F.box(b, 'wood', WDD, 0, -1.9, 2.1, .18, .22, 2.1); }
    if (tipo === 'fuego') { F.box(b, 'wood', WD, 0, .5, 2.0, .06, .5, .95); F.box(b, 'wood', 0x5a5648, 2.1, -.1, .5, .4, .4, .5); F.box(b, 'wood', 0x5a5648, -2.1, -.1, .5, .4, .4, .5); }
    if (tipo === 'ramal') F.box(b, 'wood', 0x5a4838, 0, -3.0, 1.5, .09, 3.4, .02);
    if (tipo === 'nido') { F.box(b, 'wood', 0x5a5648, 2.2, .45, .5, .35, .5, .5); F.box(b, 'wood', 0x5a5648, -2.2, .45, .5, .35, .5, .5); F.box(b, 'flat', OC, 2.0, .45, .5, .1, .06, .85); }
    if (D.F.some(r => r[4] > 1.2 && r[6])) { for (const r of D.F) if (r[6]) F.box(b, 'wood', WDD, (r[0] + r[1]) / 2, r[2] + .02, r[1] - r[0], .1, .16, r[4] - .02 + .0); }
  } else arcBuild(s, b, 'ref');
  b.tag = null;
  const st = finish(b, s.g, 'seg'); s.st = st; s.gate = [];
  for (const m of s.g.children) { if (m.userData.k === 'flat') fl = m; else if (m.userData.k === 'wood') wd = m; }
  s.fl = fl; s.wd = wd;
  /* ---- colisiones por estado ---- */
  const mk = (r, o) => { const sw = q & 1, c = F.P((r[0] + r[1]) / 2, (r[2] + r[3]) / 2); return { x: c[0], z: c[1], hw: ((sw ? (r[3] - r[2]) : (r[1] - r[0])) / 2), hd: ((sw ? (r[1] - r[0]) : (r[3] - r[2])) / 2), h: o.h, step: o.step, y0: o.y0 }; };
  if (D.arc) arcCols(s); else {
    for (const r of D.W) s.st2.push(Object.assign(mk(r, { h: r[4] }), {}));
    for (const r of D.F) { const c = mk(r, { h: r[4] }); c.fr = r; s.st2.push(c); }
    for (const r of D.S) s.st2.push(mk(r, { h: Math.max(.03, r[4] - .45), step: true }));
    if (D.ramp) for (const r of D.ramp) s.st2.push(mk(r, { h: .03, step: true }));
    if (D.R.length) for (const r of D.R) s.st2.push(mk([r[0], r[1], r[2], r[3]], { h: r[5] + .35, y0: r[4] }));
  }
  s.set = n => setState(s, n, sacos, isNest, o);
  s.remove = () => removeSeg(s);
  s.set(o.estado === undefined ? 3 : o.estado);
  return s;
}
function arcBuild(s, b, tag) {
  const F = s.F, C = [-3, -3], arcs = [[3.8, 4.7, FH, 'f'], [1.3, 2.2, RH, 'r']], N = 6;
  if (tag === 'dig') {
    for (let j = 0; j < N; j++) { const t0 = j / N * HP, t1 = (j + 1) / N * HP, tm = (t0 + t1) / 2;
      for (const [r0, r1, h, kind] of arcs) { const rc = (r0 + r1) / 2, th = r1 - r0, len = rc * (t1 - t0) * 1.08 + .05; F.box(b, 'flat', kind === 'f' ? EA : 0x54402e, C[0] + rc * Math.sin(tm), C[1] + rc * Math.cos(tm), len, h + .1, th, -.1, tm); }
      const rc = 3.0; F.box(b, 'flat', 0x2a2018, C[0] + rc * Math.sin(tm), C[1] + rc * Math.cos(tm), rc * (t1 - t0) * 1.08 + .05, .06, 1.7, 0, tm); }
  } else {
    for (let j = 0; j < N; j++) { const t0 = j / N * HP, t1 = (j + 1) / N * HP, tm = (t0 + t1) / 2;
      for (const [r0, r1, h, kind] of arcs) { const rin = kind === 'f' ? r0 - .04 : r1 + .04, len = rin * (t1 - t0) * 1.06; F.box(b, 'wood', WD, C[0] + rin * Math.sin(tm), C[1] + rin * Math.cos(tm), len, h - .05, .08, 0, tm); }
      const rc = 3.0; F.box(b, 'wood', 0x5a4838, C[0] + rc * Math.sin(tm), C[1] + rc * Math.cos(tm), rc * (t1 - t0) * 1.0, .09, 1.5, .02, tm);
      if (j % 2 === 0) for (const [r0, r1, h, kind] of arcs) { const rin = kind === 'f' ? r0 - .12 : r1 + .12; F.box(b, 'wood', WDD, C[0] + rin * Math.sin(t0), C[1] + rin * Math.cos(t0), .14, h + .05, .14, 0); } }
  }
}
function arcCols(s) {
  const F = s.F, C = [-3, -3]; const arcs = [[4.25, FH], [1.75, RH]];
  for (const [rc, h] of arcs) { const n = Math.ceil(rc * HP / .32); for (let i = 0; i <= n; i++) { const t = i / n * HP, p = F.P(C[0] + rc * Math.sin(t), C[1] + rc * Math.cos(t)); s.st2.push({ x: p[0], z: p[1], hw: .34, hd: .34, h }); } }
}
function setState(s, n, sacos, isNest, o) {
  if (n === s.estado) return s; const old = s.estado; s.estado = n; const q = s.q, F = s.F, D = s.D;
  s.fl.visible = n > 0; if (s.wd) s.wd.visible = n >= 3;
  const tg = (m, nm) => { const t = m.userData.tags[nm]; return t || [0, 0]; }, g = s.fl.geometry, tm = s.fl.userData.tags, mk = tm.mark || [0, 0], fr = tm.front || [0, 0], dg = tm.dig || [0, 0], rf = tm.ref || [0, 0];
  if (n === 1) g.setDrawRange(mk[0], mk[1]); else if (n === 2) g.setDrawRange(fr[0], fr[1] + dg[1]); else if (n >= 3) g.setDrawRange(dg[0], dg[1] + rf[1]);
  /* colisiones */
  const addC = (c) => { obstB.push(c); s.ob.push(c); if (c.h >= .75 && !c.step && !c.y0) { const cv = { x: c.x, z: c.z, r: Math.max(c.hw, c.hd) + .8 }; covers.push(cv); s.cv.push(cv); } };
  const clr = () => { for (const c of s.ob) rm(obstB, c); for (const c of s.cv) rm(covers, c); s.ob.length = 0; s.cv.length = 0; for (const k of s.sk) sackFree(k); s.sk.length = 0; };
  clr();
  if (n >= 2) {
    for (const c of s.st2) { if (n >= 3 && c.fr && c.fr[6] && sackable(c.fr)) continue; addC(c); }
    if (n >= 3 && !D.arc) sacksFor(s, sacos);
  }
  /* MG de nido */
  if (D.mg && n >= 3 && !s.mg && o.mg !== false && typeof mkMG08 === 'function') { const p = F.P(0, -.15); try { const M = mkMG08(p[0], p[1], 0, 11); M.g.rotation.y = F.ry; s.mg = M; s.g.userData.mg = M; } catch (e) { API.err++; } }
  if ((!D.mg || n < 3) && s.mg) { rm(MGS, s.mg); scene.remove(s.mg.g); s.mg = null; }
  s.g.userData.estado = n; E.emit('campo:seg', s, old); return s;
}
const sackable = r => r[4] <= 1.35 && r[6];
function sacksFor(s, sacos) {
  const F = s.F, D = s.D;
  for (const r of D.F) { if (!sackable(r)) continue; const h = Math.min(1.25, r[4] - .0), th = r[3] - r[2] > r[1] - r[0] ? r[1] - r[0] : r[3] - r[2];
    if (r[6] === 'x') { sackRun(F, r[0], r[1], (r[2] + r[3]) / 2, r[3] - r[2], h, s.sk); if (sacos === 2) sackRun(F, r[0] + .2, r[1] - .2, r[3] + .45, .85, .75, s.sk); }
    else { sackRunZ(F, (r[0] + r[1]) / 2, r[2], r[3], r[1] - r[0], h, s.sk); } }
}
function removeSeg(s) {
  for (const c of s.ob) rm(obstB, c); for (const c of s.cv) rm(covers, c); s.ob.length = 0; s.cv.length = 0; for (const k of s.sk) sackFree(k); s.sk.length = 0;
  if (s.mg) { rm(MGS, s.mg); scene.remove(s.mg.g); s.mg = null; }
  scene.remove(s.g); s.g.traverse(m => { if (m.isMesh && m.geometry) m.geometry.dispose(); }); rm(API.segs, s); s.estado = -1;
}
/* trinchera de muestra (los 8 tipos), en z = -11 al norte del circuito de obstáculos; frente al norte */
function buildDemo() {
  const z = -11, defs = [['entrada', 62], ['recto', 68], ['fuego', 74], ['ramal', 80], ['refugio', 86], ['recto', 92], ['angulo', 98]];
  API.demo = defs.map(([t, x]) => makeSeg(X + x, z, PI, { tipo: t, estado: 3 }, false));
  API.demo.push(makeSeg(X + 110, z, PI, { tipo: 'curva', estado: 3 }, false));
  API.demo.push(makeSeg(X + 122, z, PI, { tipo: 'nido', estado: 3 }, true));
  const b = newB(), g = new T.Group(); signAt(b, X + 56.5, -4.6, 'ÜBUNGSGRABEN · MUSTER\nSegmentos de trinchera: entrada, recto, fuego, ramal, refugio, ángulo, curva, nido', PI * 0 + 0, 3.4); finish(b, g, 'demo'); scene.add(g); RT.push(g);
}

/* ------------------------------------------------------------------ orquestación */
function labelExisting() { return true; }   /* los rótulos de lo existente van dentro de sCuartel/sPionier (un único lote) */
function buildAll() {
  if (API.built) return API; API.built = true;
  atInit();
  const fns = [sCuartel, sPionier, sPanzer, sStahl, sKohle, sReiter, sLuft];
  for (const f of fns) { try { f(); } catch (e) { API.err++; CURB = null; console.warn('campo.' + f.name, e); E.err.n++; E.err.last = 'campo.' + f.name + ': ' + e.message; } }
  try { buildDemo(); } catch (e) { API.err++; console.warn('campo.demo', e); }
  if (AT.tex) AT.tex.needsUpdate = true;
  if (E.debug || /[?&]eis=test/.test(location.search)) console.log('[campo]', JSON.stringify(API.stats()));
  return API;
}
API.buildings = buildAll; API.labelExisting = labelExisting;
API.stats = function () {
  const o = { sectors: {}, calls: 0, verts: 0, tris: 0, obstB: COLS.length };
  for (const S of SECT) { if (!S.st) continue; o.sectors[S.name] = S.st; o.calls += S.st.calls; o.verts += S.st.verts; o.tris += S.st.tris; }
  o.segs = API.segs.length; o.sacos = typeof SBI !== 'undefined' && SBI ? SBI.count : 0; return o;
};
/* culling por distancia de sectores y humo de chimeneas (cada 0.5 s) */
let tcul = 0;
E.sub('frame', dt => {
  if (!API.built) return; tcul -= dt; const p = P.g.position;
  for (const s of STK) { s.t -= dt; if (s.t <= 0) { s.t = s.per * (.8 + Math.random() * .4); if (Math.abs(p.x - s.x) < 260 && Math.abs(p.z - s.z) < 260 && typeof smoke === 'function') smoke(s.x, s.h, s.z, s.sz, 5, s.col, s.vy, s.op); } }
  if (tcul > 0) return; tcul = .5;
  for (const S of SECT) { const d = HY(p.x - S.x, p.z - S.z), v = d < S.r + 175; if (v !== S.vis) { S.vis = v; S.g.visible = v; } }
});
E.sub('build', () => { try { buildAll(); } catch (e) { E.err.n++; E.err.last = 'campo.build: ' + e.message; console.warn('campo.build', e); } });
E.sub('reset', () => { for (const s of API.segs.slice()) { if (!API.demo || API.demo.indexOf(s) < 0) s.remove(); } });
if (typeof L11 !== 'undefined' && L11.built && !API.built) { try { buildAll(); } catch (e) { console.warn('campo.late', e); } }
})();
