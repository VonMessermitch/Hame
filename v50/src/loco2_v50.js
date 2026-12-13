/* ===========================================================================
   loco2_v50 · v50.12 · LOCOMOCIÓN 2 — pierna completa, peso, posturas y cobertura  (LOCO2)
   Se monta DESPUÉS de LOCO50 (anim_v50) y de gear_v50: envuelve animE, npcAnim11 y update.
   - Esqueleto de pierna: muslo (l1/l2) · rodilla (k1/k2) · gemelo (malla de k) · TOBILLO (u.an1/u.an2) ·
     TALÓN (malla del tobillo) · PUNTA (u.to1/u.to2). La bota de cada rig se corta en talón y punta (una vez, perezoso).
   - Marcha/carrera: contacto de talón, apoyo plano, despegue de punta (la fase sale de los pies anclados de LOCO50:
     el pie no patina), compensación de altura al rotar el pie, hundimiento de cadera al apoyar con carga.
   - Peso: GEAR50.load(e) (0..1) o u.load50 o estimación propia → paso más corto, más inclinación, menos velocidad
     máxima y aceleración/frenado más lentos (el frenado se ve como un deslizamiento visual, nunca se pasa de la meta).
   - Posturas: de pie / agachado / de rodillas / cuerpo a tierra (arrastre) con transiciones; fuego desde cada una.
     La IA elige según amenaza y cobertura (AI33 · BRAIN50 · CQ50): tumbarse bajo supresión o MG, agacharse tras cobertura baja.
   - Cobertura tipo Gears: espalda/hombro/costado pegados al obstáculo, asomarse por arriba o por la esquina, fuego a
     ciegas bajo supresión fuerte, carrera agachada entre coberturas y deslizamiento al llegar.
   Rendimiento: sin asignaciones por cuadro, LOD por distancia (más corto en móvil), decisiones escalonadas y con presupuesto.
   Todo con guardas: si algo falta, el juego sigue exactamente como antes.
   =========================================================================== */
(function () {
'use strict';
if (typeof T === 'undefined' || typeof animE !== 'function' || typeof npcAnim11 !== 'function' || typeof update !== 'function') return;
if (typeof LOCO50 === 'undefined' || !LOCO50 || !LOCO50.MP || !LOCO50.state) return;
if (window.LOCO2 && window.LOCO2.v) return;

const PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, hyp = Math.hypot, exp = Math.exp, atan2 = Math.atan2, min = Math.min, max = Math.max, sqrt = Math.sqrt;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, sst = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t) };
const wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a };
const MOB = typeof navigator !== 'undefined' && /Android|Mobi|iPhone|iPad|moto/i.test(navigator.userAgent || '');
const CFG = { on: true, nearD: MOB ? 24 : 46, midD: MOB ? 52 : 96, farD: MOB ? 85 : 150, rigPerFrame: MOB ? 1 : 3, decidePerFrame: MOB ? 3 : 8, mobile: MOB, ankle: true, filter: true, post: true };
const ST = { ms: 0, calls: 0, tickMs: 0, ticks: 0, rig: 0, rigMs: 0, errs: 0, err: '', frame: 0, tris: 0, lod: [0, 0, 0, 0], prone: 0, cover: 0, blind: 0, kneel: 0 };
let NOW = 0;

/* ------------------------------------------------------------------ rig y estado */
function rigOf(e) { const u = e && (e.g && e.g.userData || e.u); return u && u.l1 && u.l2 && u.k1 && u.k2 && u.b && u.ch && u.hd && u.aR && u.aL && u.eR && u.eL && u.mR && u.mL ? u : null }
function hashId(x) { x = (x * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296 }
const LIST = [];
function mkP(e, u) {
  const g = e.g || u.g, id = g ? g.id : (Math.random() * 1e6 | 0), r = k => hashId(id * 17 + k);
  const p = {
    e, u, g, id, ri: 0, ft: 0, nk: 0, seen: 0, act: 0, solved: -99,
    side: r(1) < .5 ? -1 : 1, pref: r(2), rate: .88 + r(3) * .3, vari: r(4),
    lvl: 0, tl: 0, hold: 0, kv: 0, pk: 0, bl: 0, go: 0, cvg: null, cvKey: null, twist: 0, tws: 0,
    force: null, dec: r(5) * .25, ph: r(6) * 6.28, crawl: 0, slide: 0, wasFast: 0, vmax: 0,
    w: .3, wT: 0, b0: null, exp0: undefined, expSet: 0,
    sox: 0, soz: 0, goT: -99, lx: 0, lz: 0, vsx: 0, vsz: 0, vvx: 0, vvz: 0, skx: 0, skz: 0, fInit: 0, sp: 0,
    clk: -1, lod: 0, ox: 0, oz: 0, dip: 0, mgT: -99, supT: 0, nkids: [0, 0]
  };
  return p
}
function getP(e, u) { let p = u.l2s; if (!p) { p = u.l2s = mkP(e, u); LIST.push(p) } if (p.e !== e) { p.e = e; p.g = e.g || u.g } return p }

/* ------------------------------------------------------------------ esqueleto: tobillo, talón y punta (corte de la bota) */
const ANK_Y = -.36, TOE_Y = -.07, TOE_Z = .12, FOOT_CUT = -.275;
/* geometría fuente → listas de triángulos (en espacio de k) */
const _m = new T.Matrix4(), _n3 = new T.Matrix3(), _v = new T.Vector3();
function readTris(m, out) { /* out: {pos:[],nor:[],uv:[],col:[],hasUv,hasCol} por vértice no indexado */
  const g = m.geometry, P_ = g.attributes.position, N_ = g.attributes.normal, U_ = g.attributes.uv, C_ = g.attributes.color, I_ = g.index;
  m.updateMatrix(); _m.copy(m.matrix); _n3.getNormalMatrix(_m);
  const n = I_ ? I_.count : P_.count, hasUv = !!U_, hasCol = !!C_;
  const px = new Float32Array(n * 3), nx = new Float32Array(n * 3), ux = hasUv ? new Float32Array(n * 2) : null, cx = hasCol ? new Float32Array(n * 3) : null;
  for (let i = 0; i < n; i++) {
    const vi = I_ ? I_.getX(i) : i;
    _v.fromBufferAttribute(P_, vi).applyMatrix4(_m); px[i * 3] = _v.x; px[i * 3 + 1] = _v.y; px[i * 3 + 2] = _v.z;
    if (N_) { _v.fromBufferAttribute(N_, vi).applyMatrix3(_n3).normalize(); nx[i * 3] = _v.x; nx[i * 3 + 1] = _v.y; nx[i * 3 + 2] = _v.z } else { nx[i * 3 + 1] = 1 }
    if (hasUv) { ux[i * 2] = U_.getX(vi); ux[i * 2 + 1] = U_.getY(vi) }
    if (hasCol) { cx[i * 3] = C_.getX(vi); cx[i * 3 + 1] = C_.getY(vi); cx[i * 3 + 2] = C_.getZ(vi) }
  }
  out.n = n; out.px = px; out.nx = nx; out.ux = ux; out.cx = cx; return out
}
/* constructor de geometría no indexada */
function Bld(hasUv, hasCol, ox, oy, oz) { this.p = []; this.n = []; this.u = []; this.c = []; this.hasUv = hasUv; this.hasCol = hasCol; this.ox = ox; this.oy = oy; this.oz = oz }
Bld.prototype.v = function (S, i, x, y, z, t, j) { /* vértice interpolado entre i y j (t) o copia (j<0) */
  this.p.push(x - this.ox, y - this.oy, z - this.oz);
  if (j < 0) { this.n.push(S.nx[i * 3], S.nx[i * 3 + 1], S.nx[i * 3 + 2]); if (this.hasUv) this.u.push(S.ux[i * 2], S.ux[i * 2 + 1]); if (this.hasCol) this.c.push(S.cx[i * 3], S.cx[i * 3 + 1], S.cx[i * 3 + 2]) }
  else { this.n.push(lerp(S.nx[i * 3], S.nx[j * 3], t), lerp(S.nx[i * 3 + 1], S.nx[j * 3 + 1], t), lerp(S.nx[i * 3 + 2], S.nx[j * 3 + 2], t)); if (this.hasUv) this.u.push(lerp(S.ux[i * 2], S.ux[j * 2], t), lerp(S.ux[i * 2 + 1], S.ux[j * 2 + 1], t)); if (this.hasCol) this.c.push(lerp(S.cx[i * 3], S.cx[j * 3], t), lerp(S.cx[i * 3 + 1], S.cx[j * 3 + 1], t), lerp(S.cx[i * 3 + 2], S.cx[j * 3 + 2], t)) }
};
Bld.prototype.geo = function () {
  if (!this.p.length) return null; const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.n), 3));
  g.setAttribute('uv', new T.BufferAttribute(this.hasUv ? new Float32Array(this.u) : new Float32Array(this.p.length / 3 * 2), 2));
  if (this.hasCol) g.setAttribute('color', new T.BufferAttribute(new Float32Array(this.c), 3));
  g.computeBoundingSphere(); return g
};
const SC = {};
/* corta una malla de k: devuelve true si tenía pie. Reemplaza su geometría por el gemelo y agrega talón y punta */
function splitMesh(m, an, to) {
  const S = readTris(m, SC), n = S.n; let anyFoot = false;
  for (let t = 0; t < n; t += 3) { const cy = (S.px[t * 3 + 1] + S.px[t * 3 + 4] + S.px[t * 3 + 7]) / 3; if (cy < FOOT_CUT) { anyFoot = true; break } }
  if (!anyFoot) return false;
  const hu = !!S.ux, hc = !!S.cx;
  const sh = new Bld(hu, hc, 0, 0, 0), he = new Bld(hu, hc, 0, ANK_Y, 0), tz = new Bld(hu, hc, 0, ANK_Y + TOE_Y, TOE_Z);
  const cut = []; /* puntos del plano de corte para tapar */
  let capCol = null, capLu = 9, capX0 = 9, capX1 = -9, capY0 = 9, capY1 = -9, hasCut = false;
  const px = S.px;
  for (let t = 0; t < n; t += 3) {
    const cy = (px[t * 3 + 1] + px[t * 3 + 4] + px[t * 3 + 7]) / 3;
    if (cy >= FOOT_CUT) { for (let k = 0; k < 3; k++) { const i = t + k; sh.v(S, i, px[i * 3], px[i * 3 + 1], px[i * 3 + 2], 0, -1) } continue }
    /* triángulo de pie: recorte contra z = TOE_Z */
    const d0 = px[t * 3 + 2] - TOE_Z, d1 = px[t * 3 + 5] - TOE_Z, d2 = px[t * 3 + 8] - TOE_Z;
    if (d0 <= 0 && d1 <= 0 && d2 <= 0) { for (let k = 0; k < 3; k++) { const i = t + k; he.v(S, i, px[i * 3], px[i * 3 + 1], px[i * 3 + 2], 0, -1) } continue }
    if (d0 >= 0 && d1 >= 0 && d2 >= 0) { for (let k = 0; k < 3; k++) { const i = t + k; tz.v(S, i, px[i * 3], px[i * 3 + 1], px[i * 3 + 2], 0, -1) } continue }
    /* polígono recortado: lado trasero (d<=0) → talón; delantero → punta */
    for (let side = 0; side < 2; side++) {
      const poly = []; /* [i,j,t] vértice original (j<0) o intersección */
      for (let k = 0; k < 3; k++) {
        const a = t + k, b = t + (k + 1) % 3, da = px[a * 3 + 2] - TOE_Z, db = px[b * 3 + 2] - TOE_Z, ina = side ? da >= 0 : da <= 0, inb = side ? db >= 0 : db <= 0;
        if (ina) poly.push([a, -1, 0]);
        if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const tt = da / (da - db); poly.push([a, b, tt]) }
      }
      if (poly.length < 3) continue;
      const B_ = side ? tz : he;
      for (let k = 1; k + 1 < poly.length; k++) for (const q of [poly[0], poly[k], poly[k + 1]]) {
        const i = q[0], j = q[1], tt = q[2]; let x, y, z;
        if (j < 0) { x = px[i * 3]; y = px[i * 3 + 1]; z = px[i * 3 + 2] } else { x = lerp(px[i * 3], px[j * 3], tt); y = lerp(px[i * 3 + 1], px[j * 3 + 1], tt); z = TOE_Z; if (side === 0) { hasCut = true; if (x < capX0) capX0 = x; if (x > capX1) capX1 = x; if (y < capY0) capY0 = y; if (y > capY1) capY1 = y; if (hc) { const cr_ = lerp(S.cx[i * 3], S.cx[j * 3], tt), cg_ = lerp(S.cx[i * 3 + 1], S.cx[j * 3 + 1], tt), cb_ = lerp(S.cx[i * 3 + 2], S.cx[j * 3 + 2], tt), lu = cr_ + cg_ + cb_; if (lu < capLu) { capLu = lu; capCol = [cr_ * 1.5, cg_ * 1.5, cb_ * 1.5] } } } }
        B_.v(S, i, x, y, z, tt, j)
      }
    }
  }
  /* tapas del corte: un rectángulo por lado */
  if (hasCut && capX1 > capX0 && capY1 > capY0) {
    const col = capCol || [.1, .08, .06];
    for (let side = 0; side < 2; side++) {
      const B_ = side ? tz : he, nz = side ? -1 : 1;
      const q = [[capX0, capY0], [capX1, capY0], [capX1, capY1], [capX0, capY1]], ord = side ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
      for (const o of ord) { B_.p.push(q[o][0] - B_.ox, q[o][1] - B_.oy, TOE_Z - B_.oz); B_.n.push(0, 0, nz); if (hu) B_.u.push(0, 0); if (hc) B_.c.push(col[0], col[1], col[2]) }
    }
  }
  const gs = sh.geo(), gh = he.geo(), gt = tz.geo();
  m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); m.updateMatrix();
  if (gs) m.geometry = gs; else m.visible = false;
  const mk = (g, par) => { if (!g) return; const q = new T.Mesh(g, m.material); q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; q.userData.f2 = 1; par.add(q); ST.tris += g.attributes.position.count / 3 };
  mk(gh, an); mk(gt, to); return true
}
function buildFoot(p) {
  const u = p.u, t0 = performance.now(); let ok = true;
  for (let i = 1; i <= 2; i++) {
    const k = u['k' + i]; if (u['an' + i]) continue;
    const an = new T.Group(), to = new T.Group(); an.position.set(0, ANK_Y, 0); to.position.set(0, TOE_Y, TOE_Z); an.add(to);
    let any = false; const kids = k.children.slice();
    for (const m of kids) { if (m.isMesh && m.geometry && m.geometry.attributes && m.geometry.attributes.position && !m.userData.f2) { try { if (splitMesh(m, an, to)) any = true } catch (er) { ST.errs++; ST.err = String(er && er.stack || er).slice(0, 240) } } }
    k.add(an); u['an' + i] = an; u['to' + i] = to; p.nkids[i - 1] = k.children.length; if (!any) ok = false
  }
  p.ft = ok ? 1 : -1; ST.rig++; ST.rigMs += performance.now() - t0
}
/* piezas agregadas después por otros módulos (cascos/polainas de gear): pasan al tobillo si son de pie */
function rescanFoot(p) {
  const u = p.u;
  for (let i = 1; i <= 2; i++) {
    const k = u['k' + i], an = u['an' + i]; if (!an || k.children.length === p.nkids[i - 1]) continue;
    for (const m of k.children.slice()) { if (m === an || m.userData.f2 || m.userData.l2 || !m.isMesh) continue; if (m.position.y < FOOT_CUT - .02) { an.add(m); m.position.y -= ANK_Y; m.userData.l2 = 1 } else m.userData.l2 = 1 }
    p.nkids[i - 1] = k.children.length
  }
}
function initRig(p) {
  if (p.ri) return; p.ri = 1; const u = p.u;
  u.b.rotation.order = 'YXZ'; u.ch.rotation.order = 'YXZ'; u.l1.rotation.order = 'YXZ'; u.l2.rotation.order = 'YXZ';
  const sh = new T.Group(); u.ch.add(sh); sh.add(u.aR); sh.add(u.aL); sh.rotation.order = 'XYZ'; u.sh2 = sh; p.sh = sh;
  p.bx = [u.l1.position.x, u.l2.position.x, u.b.position.x]
}

/* ------------------------------------------------------------------ peso */
function loadOf(p) {
  const e = p.e, u = p.u; let v;
  try { if (typeof u.load50 === 'number') return clamp(u.load50, 0, 1); if (window.GEAR50 && typeof GEAR50.load === 'function') { v = GEAR50.load(e); if (typeof v !== 'number' || v !== v) v = GEAR50.load(e.g || u); if (typeof v === 'number' && v === v) return clamp(v, 0, 1) } } catch (er) { }
  const k = String(e.kind17 || e.v32k || e.k8 || e.wpn || e.role || e.zk || '');
  let w = /mg|bar|lmg|maxim|lewis|heavy/i.test(k) ? .78 : /smg|stv|assault|gren|sapper/i.test(k) ? .5 : /off|medic|scout|cav/i.test(k) ? .24 : .42;
  if (u.pack || u.pack50) w += .1; return clamp(w + (p.vari - .5) * .2, 0, 1)
}

/* ------------------------------------------------------------------ sensores: coberturas y fuego pesado */
const covCache = new WeakMap(), covKey = new Map();
function boxFor(x, z, ox, oz) {
  if (typeof obstB === 'undefined') return null; let best = null, bd = 9;
  for (let i = 0; i < obstB.length; i++) {
    const o = obstB[i]; if (o.hw === undefined || o.step) continue;
    if (ox !== undefined && o.x === ox && o.z === oz) return o;
    if (ox === undefined) { const cx = clamp(x, o.x - o.hw, o.x + o.hw), cz = clamp(z, o.z - o.hd, o.z + o.hd), d = hyp(x - cx, z - cz); if (d < bd && d < 1.8 && o.h >= .7) { bd = d; best = o } }
  }
  return best
}
function normalOf(o, x, z) {
  const cx = clamp(x, o.x - o.hw, o.x + o.hw), cz = clamp(z, o.z - o.hd, o.z + o.hd); let dx = x - cx, dz = z - cz;
  if (hyp(dx, dz) < .05) { dx = x - o.x; dz = z - o.z }
  if (abs(dx) > abs(dz)) return [dx > 0 ? 1 : -1, 0]; return [0, dz > 0 ? 1 : -1]
}
function geomOf(c) { /* cobertura de AI33 ({x,z,ox,oz,low,cor,px,pz,h}) o aliado ([x,z]) → {nx,nz,h,hi,cor,sx,sz} */
  let g = covCache.get(c); if (g) return g;
  const arr = Array.isArray(c), x = arr ? c[0] : c.x, z = arr ? c[1] : c.z, o = boxFor(x, z, arr ? undefined : c.ox, arr ? undefined : c.oz) || boxFor(x, z);
  g = { nx: 0, nz: 1, h: 1, hi: false, cor: false, sx: 0, sz: 0, ok: false };
  if (o) { const n = normalOf(o, x, z); g.nx = n[0]; g.nz = n[1]; g.h = o.h || 1; g.ok = true }
  else if (!arr && c.ox !== undefined) { const dx = x - c.ox, dz = z - c.oz, l = hyp(dx, dz) || 1; g.nx = dx / l; g.nz = dz / l; g.ok = true; g.h = c.h || 1 }
  g.hi = !arr && c.low !== undefined ? !c.low && g.h >= 1.4 : g.h >= 1.45; g.cor = !arr && !!c.cor;
  if (!arr && c.px !== undefined) { const tx = -g.nz, tz = g.nx, d = (c.px - x) * tx + (c.pz - z) * tz; g.sx = d >= 0 ? 1 : -1 } else g.sx = 0;
  covCache.set(c, g); return g
}
const MGS = []; let mgT = -9;
function isMG(e) { return /mg|bar|lmg|maxim|lewis/i.test(String(e.kind17 || e.v32k || e.k8 || e.wpn || '')) }
function refreshMG() {
  MGS.length = 0;
  try {
    if (typeof enemies !== 'undefined') for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (e.hp > 0 && e.g && (e.aim > 0) && isMG(e)) MGS.push({ x: e.g.position.x, z: e.g.position.z, s: 0, t: null }) }
    if (typeof allies !== 'undefined') for (let i = 0; i < allies.length; i++) { const e = allies[i]; if (e.hp > 0 && e.g && e.aim > 0 && isMG(e)) MGS.push({ x: e.g.position.x, z: e.g.position.z, s: 1, t: null }) }
    if (typeof npcs !== 'undefined') for (let i = 0; i < npcs.length; i++) { const e = npcs[i]; if (e.hp > 0 && e.g && (e.act === 'aim' || e.act === 'crouchaim') && isMG(e)) MGS.push({ x: e.g.position.x, z: e.g.position.z, s: 1, t: null }) }
    if (typeof P !== 'undefined' && P.mg) MGS.push({ x: P.g.position.x, z: P.g.position.z, s: 1, t: null });
    const S = window.CQ50 && CQ50.state && CQ50.state();
    if (S && S.bots) for (let i = 0; i < S.bots.length; i++) { const b = S.bots[i]; if (!b.dead && b.kind === 'mg' && b.tgt && b.los) MGS.push({ x: b.g.position.x, z: b.g.position.z, s: 10 + b.team, t: b.tgt }) }
  } catch (er) { }
}
function underMG(p, side) {
  const g = p.g.position;
  for (let i = 0; i < MGS.length; i++) { const m = MGS[i]; if (m.s === side) continue; if (m.t && m.t !== p.cqb) continue; const dx = m.x - g.x, dz = m.z - g.z; if (dx * dx + dz * dz < 3600) return true }
  return false
}

/* ------------------------------------------------------------------ decisión de postura (barata, escalonada) */
const NOCOV = { nx: 0, nz: 1, h: 1, hi: false, cor: false, sx: 0, sz: 0, ok: false };
function decide(p, e, s) {
  const F = p.force;
  if (F) { p.tl = F.lvl || 0; p.cvg = F.cvg || null; if (p.cvg) p.cvgKeep = p.cvg; p.pk = F.pk || 0; p.bl = F.blind ? 1 : 0; p.go = F.go ? 1 : 0; return }
  let tl = 0, cov = null, pk = 0, bl = 0, go = 0, sup = 0, mg = false, aim = e.aim > 0, dist = 30, kindMG = isMG(e);
  const v = s ? s.v : 0, still = v < .45, b = e.cqb || (e.g && e.g.userData && e.g.userData.cqb), a = e.a33;
  p.cqb = b || null;
  if (b) {
    const cv = b.cv; sup = (b.sup || 0) * 2.4; aim = !!(b.tgt && b.los); dist = b.td || 30; kindMG = b.kind === 'mg';
    if (cv && cv.p) {
      const c = cv.p; let g = covCache.get(c);
      if (!g) { g = { nx: c.nx, nz: c.nz, h: c.h || 1, hi: !!c.hi, cor: !!c.hi, sx: 0, sz: 0, ok: true }; if (c.px !== undefined) { const tx = -c.nz, tz = c.nx, d = (c.px - c.x) * tx + (c.pz - c.z) * tz; g.sx = d >= 0 ? 1 : -1 } covCache.set(c, g) }
      cov = g; const st = cv.st;
      if (st === 'go') go = 1; else if (st === 'peek') { pk = 1; if (sup > 1.0 || b.sup > .42) bl = 1 }
    }
    if (!cov && underMG(p, 10 + (1 - b.team)) && sup > .6) mg = true;
  } else if (a && typeof AI33 !== 'undefined' && AI33.on && !e.unaware) {
    sup = a.sup || 0; aim = a.s === 'ENGAGE' || a.s === 'SUPPRESS' || a.s === 'HOLD' || e.aim > 0;
    if (a.T && a.T.p) dist = hyp(a.T.p.x - p.g.position.x, a.T.p.z - p.g.position.z);
    const c = a.cov;
    if (c && hyp(c.x - p.g.position.x, c.z - p.g.position.z) < 2.2) {
      cov = geomOf(c); pk = a.ph === 'peek' || e.st === 'peek' ? 1 : 0;
      if (a.s === 'SUPPRESS' && pk && !(a.vis || (typeof time !== 'undefined' && time - (a.visT || -99) < .8))) bl = 1;
      if (pk && sup > 2.0 && a.s !== 'HOLD') bl = 1;
    } else if (c && v > 1.2 && (a.s === 'TAKE_COVER' || a.s === 'ADVANCE' || a.s === 'FLANK' || a.s === 'RETREAT') && hyp(c.x - p.g.position.x, c.z - p.g.position.z) < 12) go = 1;
    if (!cov && sup > .7 && underMG(p, 0)) mg = true;
  } else if (Array.isArray(e.cov) && e.act !== undefined) {
    cov = geomOf(e.cov); aim = e.act === 'crouchaim' || e.act === 'aim'; pk = aim ? 1 : 0;
    if (hyp(e.cov[0] - p.g.position.x, e.cov[1] - p.g.position.z) > 2.4) { cov = null; if (v > 1.5) go = 1 }
  }
  if (cov && !cov.ok) cov = null;
  const hv = p.hold > 0;
  if (cov) {
    if (cov.hi) tl = 0; else tl = pk ? .5 : 1;
    if (bl) tl = 1;
    if (!pk && sup > 2.8 && !cov.hi && !s.rl) tl = 1;
  } else if (go) { tl = .55 }
  else {
    const heavy = (sup > 2.4 || (mg && sup > .5)) || (p.lvl > 2.5 && sup > 1.3);
    if (heavy && !(v > 3.2 && !mg)) { tl = 3; p.hold = 2.6 + p.vari * 1.5 }
    else if (kindMG && still && aim && p.pref > .3) tl = 3;
    else if (hv && p.tl === 3 && sup > .8) tl = 3;
    else if (aim && still && dist > 20 && p.pref < .55 && !kindMG) tl = 2;
    else if (hv && p.tl === 2) tl = 2;
    else if (p.tl === 3 && p.hold > 0) tl = 3;
  }
  if (tl !== p.tl) {
    /* histéresis: de pie ↔ rodillas no flota; prone y cobertura cambian al instante */
    if (p.dwell > 0 && !cov && !p.cvgW && tl < 3 && p.tl < 3) tl = p.tl;
    else { if (tl > p.tl && p.tl === 0 && tl >= 2) p.hold = max(p.hold, 1.2); p.dwell = .9; if (tl === 3) p.hold = max(p.hold, 2.4) }
  }
  p.tl = tl; p.cvgW = cov ? 1 : 0;
  if (go) p.goT = NOW; p.cvg = cov; if (cov) p.cvgKeep = cov; p.pk = pk; p.bl = bl; p.go = go
}

/* ------------------------------------------------------------------ poses (por nivel) */
/* nivel 1 agachado · 2 de rodillas · 3 cuerpo a tierra. l,k: [pierna A, pierna B]; fp: cabeceo del pie (punta abajo +) */
const PZ = [null,
  { hy: .56, l: [-1.12, -1.12], k: [1.5, 1.5], lz: [-.08, .08], bx: .30, cx: .20, hd: -.16, fp: [0, 0] },
  { hy: .60, l: [-1.30, -.14], k: [1.40, 2.05], lz: [-.05, .08], bx: .08, cx: .06, hd: -.04, fp: [0, 1.3] },
  { hy: .22, l: [1.42, 1.42], k: [.10, .10], lz: [-.22, .22], bx: 1.28, cx: .16, hd: -1.05, fp: [1.05, 1.05] }];
const LK = { a: 0, b: 0, ka: 0, kb: 0, za: 0, zb: 0, hy: 0, bx: 0, cx: 0, hd: 0, fa: 0, fb: 0 };
function poseAt(lvl, side) { /* lvl ≥ 1; escribe LK. En rodillas la pierna delantera depende del lado del soldado */
  const i = lvl >= 3 ? 2 : (lvl | 0), t = lvl >= 3 ? 1 : lvl - i, A = PZ[i], B = PZ[i + 1] || A, i0 = side > 0 ? 1 : 0, i1 = 1 - i0;
  LK.a = lerp(A.l[i0], B.l[i0], t); LK.b = lerp(A.l[i1], B.l[i1], t); LK.ka = lerp(A.k[i0], B.k[i0], t); LK.kb = lerp(A.k[i1], B.k[i1], t);
  LK.za = lerp(A.lz[0], B.lz[0], t); LK.zb = lerp(A.lz[1], B.lz[1], t); LK.hy = lerp(A.hy, B.hy, t); LK.bx = lerp(A.bx, B.bx, t); LK.cx = lerp(A.cx, B.cx, t); LK.hd = lerp(A.hd, B.hd, t);
  LK.fa = lerp(A.fp[i0], B.fp[i0], t); LK.fb = lerp(A.fp[i1], B.fp[i1], t)
}
/* modos extra del brazo de LOCO50 (espacio del torso): fusil en alto (oculto) y fusil por encima del parapeto (a ciegas) */
LOCO50.MP.cv_hide = [-.20, .24, .16, .34, .90, .22, 0, .40, -.30, -.15, -.02, 0, 0];
LOCO50.MP.cv_blind = [-.22, .74, .20, .16, .46, .86, 0, .40, -.34, -.20, -.04, 0, 0];

/* ------------------------------------------------------------------ marcha: tobillo y punta */
let gTh = 0, gTf = 0, gComp = 0, gPh = 0;
function gaitFoot(f, v, D, wgt) {
  let th = 0, tf = 0, ph = 0.5;
  if (v > .28) {
    const ha = lerp(.34, .10, sst((v - 2.4) / 3)) * (1 + .3 * wgt), ta = lerp(.42, .85, sst((v - 1) / 4));
    if (f.sw === 1) {
      const u = clamp(f.u, 0, 1);
      th = u < .3 ? ta * (1 - sst(u / .3)) : u < .7 ? -.16 * sst((u - .3) / .4) : lerp(-.16, -ha, sst((u - .7) / .3));
      tf = th > 0 ? th * .55 : 0; ph = 0; gPh = 0
    } else {
      ph = clamp((D - f.lz) / (2 * D), 0, 1); gPh = ph;
      if (ph < .14) th = -ha * (1 - sst(ph / .14)); else if (ph > .55) { th = ta * sst((ph - .55) / .45); tf = th }
    }
  } else gPh = .5;
  gTh = th; gTf = tf;
  const c = cos(th), s_ = sin(th), yh = -.07 * c + .12 * s_, yp = -.07 * c - .12 * s_, yt = yp - .11 * sin(th - tf);
  gComp = max(0, -.07 - min(yh, yp, yt))
}

/* ------------------------------------------------------------------ superposición principal (sobre lo que acaba de escribir LOCO50) */
function overlay(p, s, dt) {
  const u = p.u, B = u.b, CH = u.ch, HD = u.hd, L = p.LL || (p.LL = [u.l1, u.l2]), K = p.KK || (p.KK = [u.k1, u.k2]), vr = s.vr, v = s.v;
  const lvl = p.lvl, w1 = clamp(lvl, 0, 1), cvW = p.kv;
  const hasFoot = p.ft === 1 && CFG.ankle && p.lod <= 1;
  const cr = 0;
  let hy = B.position.y, bx = B.rotation.x, cx = CH.rotation.x, hdx = HD.rotation.x, by = B.rotation.y, cy = CH.rotation.y, bz = B.rotation.z;
  const loTot = bx + cx;
  const D = max(.1, (.13 + .105 * v * vr.stride) * (1 - .5 * cr));
  let la0 = L[0].rotation.x, la1 = L[1].rotation.x, ka0 = K[0].rotation.x, ka1 = K[1].rotation.x, lz0 = L[0].rotation.z, lz1 = L[1].rotation.z;
  let th0 = 0, th1 = 0, tf0 = 0, tf1 = 0, cp0 = 0, cp1 = 0, dip = 0;
  /* --- ciclo de marcha del pie (solo con la fase de LOCO50: de pie y en marcha) */
  if (hasFoot && lvl < 1.0) {
    for (let i = 0; i < 2; i++) {
      gaitFoot(s.f[i], v, D, p.w);
      if (i) { th1 = gTh; tf1 = gTf; cp1 = gComp } else { th0 = gTh; tf0 = gTf; cp0 = gComp }
      if (v > 1.5 && s.f[i].sw === 0 && gPh < .16) dip = max(dip, .022 * p.w * (1 - gPh / .16) * clamp(v / 4, 0, 1))
    }
  }
  /* --- postura (agachado / rodillas / tierra) */
  let fp0 = 0, fp1 = 0, wFp = 0;
  if (lvl > .02) {
    const side = p.side;
    if (lvl <= 1) {
      poseAt(1, side); const k = lvl;
      hy = lerp(hy, LK.hy, k); la0 = lerp(la0, LK.a, k); la1 = lerp(la1, LK.b, k); ka0 = lerp(ka0, LK.ka, k); ka1 = lerp(ka1, LK.kb, k);
      lz0 = lerp(lz0, LK.za, k); lz1 = lerp(lz1, LK.zb, k); bx = lerp(bx, LK.bx, k); cx = lerp(cx, LK.cx, k); hdx = lerp(hdx, LK.hd, k);
    } else {
      poseAt(lvl, side); const kp = clamp(lvl - 2, 0, 1);
      hy = LK.hy; la0 = LK.a; la1 = LK.b; ka0 = LK.ka; ka1 = LK.kb; lz0 = LK.za; lz1 = LK.zb; bx = LK.bx; cx = LK.cx; hdx = LK.hd;
      fp0 = LK.fa; fp1 = LK.fb; wFp = 1;
      if (kp > .05) { /* arrastre */
        const mv = clamp(v / 1.4, 0, 1); p.crawl = damp2(p.crawl, mv, 6, dt); p.ph += dt * (2.2 + v * 3.2);
        const sw = sin(p.ph) * p.crawl, sw2 = sin(p.ph + PI) * p.crawl;
        la0 += sw * .16 * kp; la1 += sw2 * .16 * kp; ka0 += (max(0, sin(p.ph + 1.1)) * .95) * p.crawl * kp; ka1 += (max(0, -sin(p.ph + 1.1)) * .95) * p.crawl * kp;
        by += sin(p.ph) * .10 * p.crawl * kp; bz += sin(p.ph) * .05 * p.crawl * kp; hy += abs(sin(p.ph)) * .02 * p.crawl * kp
      }
    }
    if (lvl >= 1 && lvl < 2) { const k = lvl - 1; fp0 = 0; fp1 = lerp(0, LK.fb, k); wFp = 1 }
  }
  /* --- cobertura: espalda / hombro / costado contra el obstáculo, asomarse, deslizarse */
  let tw = 0, shiftX = 0, shiftZ = 0, roll = 0, hdy = HD.rotation.y;
  const cg = p.cvg || p.cvgKeep;
  if (cvW > .01 && cg) {
    const gy = p.g.rotation.y, wd = atan2(-cg.nx, -cg.nz);
    if (cg.hi) { /* alta: el hombro contra la pared; al asomarse, de esquina */
      const sd = cg.sx || p.side, tHide = wrap(wd - sd * PI * .5 - gy), tPeek = wrap(wd - gy) * .3;
      tw = lerp(tHide, tPeek, sst(p.pk)); roll = -sd * .26 * p.pk; shiftX = cg.sx * .34 * p.pk
    } else { /* baja: espalda contra el parapeto; asoma por arriba mirando al frente */
      let tb = wrap(wd + PI - gy); if (abs(tb) > PI * .8) tb = (p.tws ? (p.tws > 0 ? 1 : -1) : p.side) * abs(tb); p.tws = tb;
      tw = lerp(tb, 0, sst(p.pk));
      bx -= .30 * (1 - p.pk) * cvW; cx -= .14 * (1 - p.pk) * cvW
    }
    tw *= cvW; roll *= cvW; shiftX *= cvW;
    if (p.bl > .5) { bx -= .22 * cvW; cx -= .16 * cvW; hdx += .5 * cvW }
    /* pegarse al muro */
    const d = (cg.hi ? .30 : .34) * cvW * (1 - .5 * p.pk * (cg.hi ? 0 : 1));
    const wx = -cg.nx * d, wz = -cg.nz * d, c_ = cos(gy), s_ = sin(gy);
    shiftX += wx * c_ - wz * s_; shiftZ += wx * s_ + wz * c_
  }
  /* deslizamiento al llegar */
  const sl = p.slide > 0 ? sst(p.slide / .45) : 0;
  if (sl > 0) { bx -= .30 * sl; cx -= .12 * sl; hy -= .08 * sl; if (lvl < 1) { la0 = lerp(la0, -.55, sl * .6); la1 = lerp(la1, -1.3, sl * .6); ka1 = lerp(ka1, 1.1, sl * .5) } }
  /* --- aplicar */
  const loc = bx + cx - loTot;
  B.rotation.x = bx; CH.rotation.x = cx; HD.rotation.x = hdx; HD.rotation.y = hdy;
  B.rotation.y = by + tw * .5; CH.rotation.y = cy + tw * .5; B.rotation.z = bz + roll;
  /* brazos+fusil: compensar el cabeceo extra del torso (el arma conserva su pose respecto del mundo) */
  const comp = loc * (.55 + .45 * clamp(lvl - 1, 0, 1)) * (lvl > .02 ? 1 : 0.6);
  p.sh.rotation.x = -comp; p.sh.position.set(0, .58 * (1 - cos(comp)), .58 * sin(comp));
  const sx = shiftX + p.sox, sz = shiftZ + p.soz;
  const hyB = hy;
  B.position.y = hyB; B.position.x = p.bx[2] + sx; B.position.z += sz;
  L[0].position.x = p.bx[0] + sx; L[1].position.x = p.bx[1] + sx; L[0].position.z += sz; L[1].position.z += sz;
  /* piernas + pies */
  const tws = tw;
  L[0].rotation.y = tws; L[1].rotation.y = tws;
  for (let i = 0; i < 2; i++) {
    const l = L[i], k = K[i], an = i ? u.an2 : u.an1, to = i ? u.to2 : u.to1;
    const la = i ? la1 : la0, ka = i ? ka1 : ka0, lz = i ? lz1 : lz0;
    l.rotation.x = la; k.rotation.x = ka; l.rotation.z = lz;
    const gth = i ? th1 : th0, gtf = i ? tf1 : tf0, gcp = i ? cp1 : cp0, fpv = i ? fp1 : fp0;
    let th, tf, cp;
    if (lvl > 1) { th = fpv; tf = 0; cp = 0 } else { const k = 1 - lvl; th = gth * k; tf = gtf * k; cp = gcp * k }
    l.position.y = hyB + cp;
    if (an) { an.rotation.x = -(la + ka) + th; to.rotation.x = -tf }
  }
  if (dip > 0) { B.position.y -= dip * 1; L[0].position.y -= dip; L[1].position.y -= dip }
  p.act = 1
}
function damp2(c, t, r, dt) { return c + (t - c) * (1 - exp(-r * dt)) }
/* repone todo lo que esta capa toca (muerte, otras acciones) */
function release(p) {
  const u = p.u; if (!p.act && !p.ri) return;
  try {
    if (p.sh) { p.sh.rotation.set(0, 0, 0); p.sh.position.set(0, 0, 0) }
    for (let i = 1; i <= 2; i++) { const an = u['an' + i], to = u['to' + i]; if (an) an.rotation.x = 0; if (to) to.rotation.x = 0; u['l' + i].rotation.y = 0 }
    if (p.act) { u.b.rotation.set(0, 0, 0); u.ch.rotation.set(0, 0, 0); u.b.position.x = p.bx ? p.bx[2] : 0; u.l1.position.x = p.bx ? p.bx[0] : -.16; u.l2.position.x = p.bx ? p.bx[1] : .16; u.hd.rotation.y = 0 }
    if (p.expSet) { const s = u.l50; if (s) s.exp = p.exp0 === undefined ? null : p.exp0; p.expSet = 0 }
  } catch (er) { }
  p.act = 0; p.lvl = 0; p.kv = 0; p.pk = 0; p.bl = 0; p.sox = p.soz = 0; p.tl = 0
}

/* ------------------------------------------------------------------ por soldado y cuadro: lógica previa y posterior a LOCO50 */
let decBudget = 0, rigBudget = 0, frameOf = -1;
function distCam(g) { const c = typeof cam !== 'undefined' ? cam.position : null; if (!c) return 0; const dx = g.position.x - c.x, dz = g.position.z - c.z; return dx * dx + dz * dz }
function lodOf(g) { const d2 = distCam(g); return d2 < CFG.nearD * CFG.nearD ? 0 : d2 < CFG.midD * CFG.midD ? 1 : d2 < CFG.farD * CFG.farD ? 2 : 3 }
function pre(e, u, dt) { /* devuelve p o null; ajusta pesos y objetivos */
  const p = getP(e, u), g = p.g; p.seen = ST.frame; p.lod = lodOf(g); ST.lod[p.lod]++;
  if (p.lod >= 3) { if (p.act) release(p); return null }
  initRig(p);
  const s = u.l50; if (!s) return p;
  if (!p.b0) p.b0 = { st: s.vr.stride, cd: s.vr.cad, ln: s.vr.lean, sl: s.vr.slouch };
  p.wT -= dt; if (p.wT <= 0) { p.wT = 2.5 + p.vari; p.w = loadOf(p) }
  const w = p.w, vr = s.vr, b0 = p.b0;
  vr.stride = b0.st * (1 - .22 * w); vr.cad = b0.cd * (1 - .07 * w); vr.lean = b0.ln + .045 * w; vr.slouch = b0.sl + .025 * w;
  if (p.ft === 0 && p.lod <= 1 && rigBudget > 0 && CFG.ankle) { rigBudget--; buildFoot(p) }
  p.dec -= dt; if (p.dec <= 0 && decBudget > 0) { decBudget--; p.dec = (p.lod === 0 ? .2 : .45) + p.vari * .1; decide(p, e, s) }
  if (p.hold > 0) p.hold -= dt; if (p.dwell > 0) p.dwell -= dt;
  /* dinámica de nivel: caer es más rápido que levantarse; cada soldado con su ritmo */
  const tl = p.tl, up = tl > p.lvl, r = (p.lvl >= 2 || tl >= 2.5 ? (up ? 1.7 : 1.15) : p.lvl >= 1 ? 2.6 : 3.6) * p.rate;
  p.lvl = clamp(p.lvl + clamp(tl - p.lvl, -r * dt, r * dt), 0, 3);
  const kt = p.cvg && !p.go ? 1 : 0; p.kv = damp2(p.kv, kt, 5.5, dt);
  if (p.slide > 0) p.slide -= dt;
  return p
}
function modeFor(p) { /* modo de brazos de LOCO50 */
  if (p.kv > .5 && p.cvg && p.bl) return 'cv_blind';
  if (p.kv > .5 && p.cvg && !p.pk && !(p.e.aim > 0)) return 'cv_hide';
  return null
}
function post(p, e, u, dt, clock0) {
  const s = u.l50; if (!s) return;
  const solved = s.clock !== clock0;
  /* modo especial de cobertura (usa los modos extra de LOCO50) */
  const want = modeFor(p);
  if (want) { if (!p.expSet) { p.exp0 = s.exp; p.expSet = 1 } s.exp = want } else if (p.expSet) { s.exp = p.exp0 === undefined ? null : p.exp0; p.expSet = 0 }
  if (!solved) { if (p.act && ST.frame - p.solved > 14) release(p); return }
  p.solved = ST.frame;
  if (!CFG.post) return;
  /* llegada rápida a una cobertura → deslizamiento */
  const v = s.v; if (v > 2.6) p.wasFast = 1; else if (v < .8 && p.wasFast) { p.wasFast = 0; if ((p.cvg || NOW - p.goT < 1.6) && p.lod <= 1) p.slide = .45 }
  if (p.ft === 1 && p.lod <= 1 && (ST.frame + p.id) % 90 === 0) rescanFoot(p);
  overlay(p, s, min(dt, .1));
  if (p.lvl > 2.5) ST.prone++; else if (p.lvl > 1.7) ST.kneel++; if (p.kv > .5) ST.cover++; if (p.bl && p.kv > .5) ST.blind++
}

/* ------------------------------------------------------------------ enganches */
const _animE2 = animE;
animE = function (e, ax, az, dt, crouch) {
  if (!CFG.on || !e || e.type !== 'sol' || !e.g || !(e.hp > 0) || e.stun > 0 || !e.g.visible) return _animE2.apply(this, arguments);
  const u = rigOf(e); if (!u) return _animE2.apply(this, arguments);
  const t0 = performance.now(); let p = null, r, clk = 0;
  try { p = pre(e, u, dt); const s = u.l50; clk = s ? s.clock : -1 } catch (er) { ST.errs++; ST.err = String(er && er.stack || er).slice(0, 300) }
  const cr = crouch || (p && (p.lvl >= .45 || p.tl >= .5 && p.go) ? true : false), t1 = performance.now();
  r = _animE2.call(this, e, ax, az, dt, cr);
  const t2 = performance.now();
  if (p) { try { post(p, e, u, dt, clk) } catch (er) { ST.errs++; ST.err = String(er && er.stack || er).slice(0, 300) } }
  ST.ms += (t1 - t0) + (performance.now() - t2); ST.calls++; return r
};
const _npc2 = npcAnim11;
const POSE_ACT = { idle: 1, walk: 1, run: 1, aim: 1, crouch: 1, crouchaim: 1 };
npcAnim11 = function (n, dt) {
  if (!CFG.on || !n || !n.g || !n.g.visible || !POSE_ACT[n.act]) return _npc2.apply(this, arguments);
  const u = rigOf(n); if (!u || n.hp <= 0) return _npc2.apply(this, arguments);
  const t0 = performance.now(); let p = null, clk = 0;
  try { p = pre(n, u, dt); const s = u.l50; clk = s ? s.clock : -1 } catch (er) { ST.errs++; ST.err = String(er && er.stack || er).slice(0, 300) }
  const a0 = n.act; let ch = false;
  if (p && (p.lvl >= .45) && (a0 === 'idle' || a0 === 'walk' || a0 === 'run')) { n.act = 'crouch'; ch = true } else if (p && p.lvl >= .45 && a0 === 'aim') { n.act = 'crouchaim'; ch = true }
  const t1 = performance.now(), r = _npc2.call(this, n, dt); if (ch) n.act = a0;
  const t2 = performance.now();
  if (p) { try { post(p, n, u, dt, clk) } catch (er) { ST.errs++; ST.err = String(er && er.stack || er).slice(0, 300) } }
  ST.ms += (t1 - t0) + (performance.now() - t2); ST.calls++; return r
};
/* inercia por peso: velocidad máxima menor y arranque más lento (posición lógica); el frenado se ve como deslizamiento (visual) */
function filt(p, dt) {
  const g = p.g, pos = g.position;
  if (!p.fInit) { p.fInit = 1; p.lx = pos.x; p.lz = pos.z; p.vsx = p.vsz = p.vvx = p.vvz = p.skx = p.skz = 0; p.sp = 0; return }
  const rx = pos.x - p.lx, rz = pos.z - p.lz, rd = hyp(rx, rz), rv = rd / dt;
  if (rd > 2.2 || rv > 7.6 || dt <= 0 || dt > .12) { p.lx = pos.x; p.lz = pos.z; p.vsx = p.vsz = p.vvx = p.vvz = p.skx = p.skz = 0; p.sp = 0; p.soz = p.sox = 0; return }
  const w = p.w;
  let cap = 99; if (p.lvl > 2.4) cap = 1.5; else if (p.lvl > 1.7) cap = 1.7; else if (p.lvl > .9) cap = 3.6;
  let tv = min(rv * (1 - .2 * w), cap * (1 - .15 * w));
  const acc = 13 - 7.5 * w, brk = 17 - 9 * w;
  const sp = tv > p.sp ? min(tv, p.sp + acc * dt) : tv; p.sp = sp;
  let nx = pos.x, nz = pos.z;
  if (rd > 1e-5) { const k = sp * dt / rd; nx = p.lx + rx * k; nz = p.lz + rz * k; pos.x = nx; pos.z = nz }
  else { nx = pos.x; nz = pos.z }
  p.lx = nx; p.lz = nz;
  const ux = rd > 1e-5 ? rx / rd : 0, uz = rd > 1e-5 ? rz / rd : 0, vsx = ux * sp, vsz = uz * sp;
  /* velocidad "virtual": frena más lento → el cuerpo se desliza hacia delante de su posición lógica */
  let dx = vsx - p.vvx, dz = vsz - p.vvz; const dm = hyp(dx, dz), lim = (hyp(vsx, vsz) > hyp(p.vvx, p.vvz) ? acc : brk) * dt;
  if (dm > lim) { dx *= lim / dm; dz *= lim / dm } p.vvx += dx; p.vvz += dz;
  p.skx += (p.vvx - vsx) * dt; p.skz += (p.vvz - vsz) * dt; const dec = exp(-dt * 2.4); p.skx *= dec; p.skz *= dec;
  const lm = p.cvg ? .55 : .42, ml = hyp(p.skx, p.skz); if (ml > lm) { p.skx *= lm / ml; p.skz *= lm / ml }
  const yaw = g.rotation.y, cy = cos(yaw), sy = sin(yaw);
  p.sox = p.skx * cy - p.skz * sy; p.soz = p.skx * sy + p.skz * cy
}
let mgAcc = 0;
const _upd2 = update;
update = function (dt) {
  _upd2(dt);
  if (!CFG.on) return;
  const t0 = performance.now(); ST.frame++; NOW += dt; decBudget = CFG.decidePerFrame; rigBudget = CFG.rigPerFrame;
  try {
    mgAcc -= dt; if (mgAcc <= 0) { mgAcc = .45; refreshMG() }
    /* aliados clásicos (array allies): LOCO50 los resuelve dentro de update; esta capa se aplica justo después */
    if (typeof allies !== 'undefined') for (let i = 0; i < allies.length; i++) {
      const a = allies[i]; if (!a || !a.g || !a.g.visible || (a.hp !== undefined && a.hp <= 0)) continue;
      const u = rigOf(a); if (!u) continue; const p = pre(a, u, dt), s = u.l50;
      if (p && s) { const c0 = p.clk; p.clk = s.clock; post(p, a, u, dt, c0) }
    }
    if (CFG.filter) for (let i = LIST.length - 1; i >= 0; i--) {
      const p = LIST[i];
      if (ST.frame - p.seen > 240) { LIST.splice(i, 1); if (p.u.l2s === p) { release(p); p.u.l2s = null } continue }
      const e = p.e, g = p.g;
      if (e.hp !== undefined && e.hp <= 0) { if (p.act) release(p); p.fInit = 0; continue }
      if (ST.frame - p.seen > 3 || !g || !g.visible) { p.fInit = 0; continue }
      if (p.lod <= 1) filt(p, dt); else p.fInit = 0
    }
  } catch (er) { ST.errs++; ST.err = String(er && er.stack || er).slice(0, 300) }
  ST.tickMs += performance.now() - t0; ST.ticks++
};

/* perfiles de LOD: escritorio / móvil (Moto G84 y similares). Ajusta también el LOD de LOCO50 */
const PROF = { desktop: { nearD: 46, midD: 96, farD: 150, rigPerFrame: 3, decidePerFrame: 8, l50: [48, 100, 175] }, mobile: { nearD: 24, midD: 52, farD: 85, rigPerFrame: 1, decidePerFrame: 3, l50: [26, 56, 92] } };
function profile(n) {
  const q = PROF[n]; if (!q) return false; CFG.nearD = q.nearD; CFG.midD = q.midD; CFG.farD = q.farD; CFG.rigPerFrame = q.rigPerFrame; CFG.decidePerFrame = q.decidePerFrame; CFG.profile = n;
  try { const c = LOCO50.CFG; if (c) { c.nearD = q.l50[0]; c.midD = q.l50[1]; c.farD = q.l50[2] } } catch (er) { } return true
}
profile(MOB ? 'mobile' : 'desktop');
/* ------------------------------------------------------------------ API */
const LOCO2 = {
  profile,
  v: 1, CFG, ST, PZ, mobile: MOB,
  state: e => { const u = rigOf(e); return u && u.l2s || null },
  load: e => { const u = rigOf(e); const p = u && u.l2s; return p ? p.w : null },
  /* fuerza una postura (pruebas / otros módulos): {lvl:0..3, cov:{nx,nz,h,hi,sx}, pk:0|1, blind:bool, go:bool} ; null para liberar */
  force: (e, o) => { const u = rigOf(e); if (!u) return false; const p = getP(e, u); p.force = o || null; if (o) { o.cvg = o.cov ? Object.assign({ ok: true, cor: !!o.cov.hi, sx: 0, sz: 0 }, o.cov) : null; p.tl = o.lvl || 0; p.cvg = o.cvg; if (o.cvg) p.cvgKeep = o.cvg; p.pk = o.pk || 0; p.bl = o.blind ? 1 : 0; p.go = o.go ? 1 : 0; p.dec = 0 } return true },
  stats: () => ({ msPerCall: ST.calls ? ST.ms / ST.calls : 0, calls: ST.calls, ms: ST.ms, tickMs: ST.tickMs, ticks: ST.ticks, rig: ST.rig, rigMs: ST.rigMs, tris: ST.tris, errs: ST.errs, err: ST.err, tracked: LIST.length, lod: ST.lod.slice(), prone: ST.prone, kneel: ST.kneel, cover: ST.cover, blind: ST.blind }),
  reset: () => { ST.ms = ST.calls = ST.tickMs = ST.ticks = ST.rig = ST.rigMs = ST.prone = ST.kneel = ST.cover = ST.blind = 0; ST.lod = [0, 0, 0, 0] },
  release: e => { const u = rigOf(e); const p = u && u.l2s; if (p) release(p) },
  dbg: e => { const u = rigOf(e), p = u && u.l2s; return p ? { lvl: p.lvl, tl: p.tl, kv: p.kv, pk: p.pk, bl: p.bl, go: p.go, w: p.w, ft: p.ft, lod: p.lod, slide: p.slide, cov: !!p.cvg } : null }
};
window.LOCO2 = LOCO2;
})();
