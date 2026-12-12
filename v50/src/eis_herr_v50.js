/* ===========================================================================
   v50 · eis_herr_v50 · Eisenmark — herramientas en primera persona (nivel 11, Campamento Tokovsky)
   EIS50.mod.herr: pala de zapador (Spaten), saco terrero, prismáticos (Fernglas), colocación con fantasma.
   Se integra con VM32 (registra rigs 'pala','saco','fg' en VM32.R, se envuelven vmKey32 y vmPose32; la pose
   base —bob, inercia, cambio de arma— la hace v32_vm). El inventario no se toca: P.cur queda igual; el fusil
   «pasa a la espalda» porque vmKey32 devuelve el rig de la herramienta y vuelve al soltarla.
   Controles (táctil y PC): FUE = acción principal (cavar / colocar / marcar), REC = secundaria
   (girar / cambiar zoom), ARM/Q o soltar = guarda la herramienta y devuelve el arma.
   Eventos que emite (EIS50.emit): herr:equip(k,prev) herr:place({kind,valid,why,x,z,ry}) herr:dig({p,kind})
   herr:placed({kind,x,z,ry,obj}) herr:mark({x,z,dist,mil}) herr:binoc(bool) herr:count(c) herr:fx(k,x,z)
   herr:empty. Escucha: 'hud:place' ('confirm'|'rot'|'cancel'), 'hud:binoc' ('mark'|'zoom'|'down'), 'reset'.
   =========================================================================== */
(function () {
'use strict';
if (typeof T === 'undefined' || !window.EIS50 || typeof VM32 === 'undefined' || typeof vmPose32 !== 'function' ||
    typeof vmKey32 !== 'function' || typeof update !== 'function') return;
const E = window.EIS50;
const M = E.mod.herr = E.mod.herr || {};
const ez = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), c01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const lv11 = () => typeof level !== 'undefined' && (level === 11 || !!(window.LAB50 && window.LAB50.on) || !!(window.CQ50 && window.CQ50.zap && window.CQ50.zap.enabled()));
const KEY = { pala: 'pala', sacos: 'saco', prismaticos: 'fg' };
const ZOOMS = [3, 6, 10];
const H = {
  eq: null, vk: null, built: false, R: {}, t: 0, ac: 0,
  dig: { on: false, t: 0, T: 1.4, hit: false, thrown: false, n: 0, job: null, hold: false },
  carry: 0, sk: { ph: 'none', t: 0, done: false }, keep: false, auto: true,
  pl: null, plT: 0, plLast: '',
  bu: 0, bwant: false, zi: 1, zk: 1, zT: 0, mk: null, dist: 0, distT: 0, ovK: 0,
  cnt: { sacos: 0, segs: 0, nests: 0, digs: 0, marks: 0 }, segs: [], clods: null, ghost: null, ring: null, ov: null,
  sw: { x: 0, y: 0 }
};
M.H = H;

/* ---------------------------------------------------------------- modelos (rig32) */
function keyframe(K, u) {
  u = c01(u);
  for (let i = 0; i < K.length - 1; i++) if (u <= K[i + 1][0]) {
    const a = K[i], b = K[i + 1], q = ez((u - a[0]) / (b[0] - a[0] || 1)), o = [];
    for (let j = 1; j < a.length; j++) o.push(a[j] + (b[j] - a[j]) * q);
    return o;
  }
  return K[K.length - 1].slice(1);
}
function finishRig(R, hip) {
  R.fx = new T.Group(); R.fl = new T.Sprite(); R.fs = 0; R.mz = V3(0, 0, 0);
  R.hip = hip; R.aim = hip; R.W = { kz: 0, kr: 0, sw: 1.15, imp: 0 }; R.b = {}; R.herr = true;
  R.lh = new T.Group();   /* v52: vmUpd13 (niveles 13+, Conquista) toca w.lh en cada cuadro; la mano izquierda de la herramienta es una de las del rig, esta es un comodín fuera de escena */
  R.root.rotation.order = 'YXZ'; return R;
}
/* Spaten: hoja de acero con filos doblados y punta, casquillo, mango de fresno con empuñadura en T; dos manos */
function mkPala() {
  const R = rig32('t', 'pala'), g = R.gun; let B = B32();
  const s = B.s, w = B.w, b = B.b;
  bx(s, null, .15, .004, .17, 0x5a636c, 0, -.012, -.32); bx(s, null, .11, .004, .035, 0x5a636c, 0, -.012, -.4);
  bx(s, null, .07, .004, .03, 0x5a636c, 0, -.012, -.43); bx(s, null, .03, .004, .022, 0x5a636c, 0, -.012, -.455);
  bx(s, null, .007, .016, .17, 0x474e55, .074, -.006, -.32); bx(s, null, .007, .016, .17, 0x474e55, -.074, -.006, -.32);
  bx(s, null, .04, .012, .17, 0x3e444a, 0, -.02, -.31); bx(s, null, .034, .01, .05, 0x8a929a, 0, -.014, -.43);
  cz(s, null, .017, .027, .11, 0x3e444a, 0, -.003, -.215); cz(b, null, .02, .02, .014, 0xb89a50, 0, 0, -.16);
  cz(w, null, .0155, .0155, .52, 0x9a6c40, 0, 0, .06); cz(w, null, .012, .0155, .1, 0x9a6c40, 0, 0, -.16);
  bx(w, null, .13, .032, .036, 0x84582f, 0, 0, .335); bx(w, null, .036, .044, .04, 0x6c4524, .066, 0, .335); bx(w, null, .036, .044, .04, 0x6c4524, -.066, 0, .335);
  cz(b, null, .019, .019, .02, 0xb89a50, 0, 0, .3);
  F32(B, g);
  B = B32();
  hand32(B, FH32([.0, .022, .13], [-1, -.1, -.25], [0, 1, 0]), 1, { c: [1.35, 1.4, 1.45, 1.5], c2: [1.2, 1.2, 1.2, 1.15], th: [.5, .3, .6, .3], el: [.22, -.4, .62] });
  F32(B, g);
  B = B32();
  hand32(B, FH32([.0, .022, -.1], [1, -.1, -.25], [0, 1, 0]), -1, { c: [1.35, 1.4, 1.45, 1.5], c2: [1.2, 1.2, 1.2, 1.15], th: [.5, .3, .6, .3], el: [-.26, -.42, .42] });
  F32(B, g);
  /* tierra sobre la hoja */
  const D = R.dirt = grp32(g, 0, -.012, -.32); B = B32();
  bx(B.l, null, .12, .03, .13, 0x5a4228, 0, .018, 0); bx(B.l, null, .08, .03, .08, 0x6a5035, .01, .042, -.01); bx(B.l, null, .04, .025, .05, 0x4a361f, -.02, .06, .01, 0, .4, 0);
  bx(B.l, null, .03, .02, .03, 0x6a5035, .04, .035, .05, 0, .6, 0);
  F32(B, D); D.visible = false;
  return finishRig(R, [.1, -.2, -.42]);
}
/* saco terrero: lona rellena, boca atada, costura; dos manos por debajo */
function mkSaco() {
  const R = rig32('t', 'saco'), g = R.gun; let B = B32();
  const l = B.l, C = 0xb59f74, C2 = 0xa08a60, C3 = 0xc4b084;
  bx(l, null, .46, .15, .25, C, 0, 0, 0); bx(l, null, .4, .05, .23, C3, 0, .09, 0); bx(l, null, .42, .05, .22, C2, 0, -.085, 0);
  bx(l, null, .05, .13, .21, C2, .24, 0, 0); bx(l, null, .05, .13, .21, C2, -.24, 0, 0);
  bx(l, null, .07, .07, .13, C2, .275, .02, 0, 0, 0, .3); bx(l, null, .025, .03, .1, 0x6a5a3a, .31, .03, 0);
  bx(l, null, .004, .152, .26, 0x7a6a48, .05, 0, 0); bx(l, null, .004, .152, .26, 0x7a6a48, -.12, 0, 0);
  bx(l, null, .12, .02, .25, C3, .12, .075, 0, 0, 0, .1); bx(l, null, .1, .02, .25, C3, -.14, .08, 0, 0, 0, -.1);
  F32(B, g);
  B = B32();
  hand32(B, FH32([.13, -.085, -.03], [-.1, .15, -1], [0, -1, .1]), 1, { c: [.45, .5, .55, .6], c2: [.35, .4, .4, .4], th: [.4, .2, .5, .3], el: [.3, -.5, .6] }); F32(B, g);
  B = B32();
  hand32(B, FH32([-.13, -.085, -.03], [.1, .15, -1], [0, -1, .1]), -1, { c: [.45, .5, .55, .6], c2: [.35, .4, .4, .4], th: [.4, .2, .5, .3], el: [-.3, -.5, .6] }); F32(B, g);
  return finishRig(R, [0, -.14, -.42]);
}
/* Fernglas 6x: dos tubos con objetivo y ocular, puente con rueda de enfoque, forrado de cuero; manos a los lados */
function mkFg() {
  const R = rig32('t', 'fg'), g = R.gun; let B = B32();
  const s = B.s, l = B.l, b = B.b;
  for (const sd of [-1, 1]) {
    const x = sd * .036;
    cz(s, null, .026, .026, .13, 0x2a2d30, x, 0, 0); cz(s, null, .032, .036, .034, 0x1c1e20, x, 0, -.085); cz(s, null, .02, .02, .004, 0x5a7a9a, x, 0, -.104);
    cz(s, null, .02, .024, .04, 0x232527, x, 0, .085); cz(l, null, .027, .027, .06, 0x3a3027, x, 0, -.01); cz(l, null, .024, .024, .028, 0x120f0c, x, 0, .11);
    bx(s, null, .05, .03, .09, 0x2a2d30, x * 1.0, .01, -.02);
  }
  bx(s, null, .03, .018, .05, 0x34383c, 0, .02, -.02); cz(b, null, .009, .009, .03, 0xb89a50, 0, .036, -.02, 8); bx(b, null, .006, .006, .03, 0xb89a50, 0, .026, .05);
  F32(B, g);
  B = B32();
  hand32(B, FH32([.075, -.012, -.01], [-.55, -.25, -.8], [.5, .3, -.2]), 1, { c: [1.0, 1.1, 1.2, 1.3], c2: [.9, .95, 1.0, 1.0], th: [.7, .3, .5, .3], el: [.2, -.4, .4] }); F32(B, g);
  B = B32();
  hand32(B, FH32([-.075, -.012, -.01], [.55, -.25, -.8], [-.5, .3, -.2]), -1, { c: [1.0, 1.1, 1.2, 1.3], c2: [.9, .95, 1.0, 1.0], th: [.7, .3, .5, .3], el: [-.2, -.4, .4] }); F32(B, g);
  return finishRig(R, [0, -.08, -.28]);
}
function ensure() {
  if (H.built) return true;
  try { if (typeof vmBuild32 === 'function') vmBuild32(); } catch (e) { return false; }
  if (!VM32.built || !VM13 || !VM13.scene) return false;
  const S = VM13.scene;
  for (const [k, f] of [['pala', mkPala], ['saco', mkSaco], ['fg', mkFg]]) {
    const r = f(); r.root.visible = false; S.add(r.root); VM32.R[k] = r; H.R[k] = r;
  }
  /* terrones: 1 InstancedMesh (1 llamada) en la escena del arma */
  const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: 0x5c4630 }), 10);
  im.frustumCulled = false; im.count = 0; S.add(im);
  H.clods = { m: im, p: [], mat: new T.Matrix4(), q: new T.Quaternion(), s: new T.Vector3(), v: new T.Vector3() };
  for (let i = 0; i < 10; i++) H.clods.p.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, r: .03, a: 0 });
  H.built = true; return true;
}

/* ---------------------------------------------------------------- equipar */
const active = () => !!H.vk && lv11() && typeof playing !== 'undefined' && playing;
function say_(t, s) { try { if (typeof say === 'function') say(t, s || 2); } catch (e) {} }
function fx_(k, x, z) {
  try { E.emit('herr:fx', k, x, z); } catch (e) {}
  try { if (typeof snd === 'function' && !(typeof ac === 'undefined' || !ac)) { if (k === 'dig') snd(95, .12, 'triangle', .07); else if (k === 'throw') snd(150, .1, 'sawtooth', .03); else if (k === 'sack') snd(70, .14, 'sine', .08); else if (k === 'mark') snd(880, .08, 'sine', .04); } } catch (e) {}
}
function equip(k, o) {
  o = o || {};
  if (k === 'prismáticos' || k === 'binoc' || k === 'fernglas') k = 'prismaticos';
  if (k === 'saco') k = 'sacos';
  if (k && !KEY[k]) return false;
  const prev = H.eq;
  if (!k) {
    H.eq = null; H.bwant = false;
    if (!o.keepPlace && H.pl) place.cancel(true);
    H.dig.on = false; H.dig.job = null; H.sk.ph = 'none';
    if (prev === 'prismaticos' && H.bu > .05) { /* se baja con animación y recién ahí vuelve el fusil */ } else H.vk = null;
    if (prev) E.emit('herr:equip', null, prev);
    return true;
  }
  if (!ensure()) return false;
  if (typeof P !== 'undefined' && (P.veh || P.mg)) return false;
  if (prev && prev !== k && !o.keepPlace && H.pl && !(k === 'pala' && H.dig.job)) place.cancel(true);
  H.eq = k; H.vk = KEY[k]; H.keep = !!o.keep; H.dig.on = false;
  if (k === 'sacos') { H.carry = Math.max(1, o.n | 0 || 1); H.sk = { ph: 'grab', t: 0, done: false }; H.auto = o.auto !== false; }
  if (k === 'prismaticos') { H.bwant = true; ovBuild(); } else H.bwant = false;
  if (k === 'pala') H.dig.t = 0;
  E.emit('herr:equip', k, prev); return true;
}

/* ---------------------------------------------------------------- utilidades de mundo */
const _dir = new T.Vector3();
function camRay() { cam.getWorldDirection(_dir); return _dir; }
function groundHit(maxD) {
  const d = camRay(), o = cam.position;
  if (d.y >= -.012) return null;
  const t = -o.y / d.y; if (t > maxD) return null;
  return { x: o.x + d.x * t, z: o.z + d.z * t, d: t };
}
function rayFar(maxD) { /* suelo (y=0) y cajas de obstB; para la medición con prismáticos */
  const d = camRay(), o = cam.position; let best = maxD, hit = false;
  if (d.y < -.004) { const t = -o.y / d.y; if (t < best) { best = t; hit = true } }
  if (typeof obstB !== 'undefined') for (const b of obstB) {
    if (b.step || b.hw > 60 || b.hd > 60) continue;
    const y0 = b.y0 || 0, y1 = y0 + (b.h || 1);
    /* intersección rayo-caja (slab) */
    let t0 = 0, t1 = best, ok = true;
    for (const [oo, dd, lo, hi] of [[o.x, d.x, b.x - b.hw, b.x + b.hw], [o.y, d.y, y0, y1], [o.z, d.z, b.z - b.hd, b.z + b.hd]]) {
      if (Math.abs(dd) < 1e-6) { if (oo < lo || oo > hi) { ok = false; break } } else {
        let a = (lo - oo) / dd, c = (hi - oo) / dd; if (a > c) { const q = a; a = c; c = q }
        if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) { ok = false; break }
      }
    }
    if (ok && t0 > .2 && t0 < best) { best = t0; hit = true }
  }
  if (!hit) return null;
  return { x: o.x + d.x * best, z: o.z + d.z * best, d: best };
}
function dirt(x, z, n, big) {
  try { if (typeof burst === 'function') burst(x, .12, z, 0x6a5238, n, big ? .9 : .6, big ? 5 : 3.2); } catch (e) {}
}

/* ---------------------------------------------------------------- colocación */
const DIM = { graben: [6, 1.1, 2.4, 6.5], nest: [6, 1.3, 5, 6.5], sacos: [1.1, .5, .55, 2.4] };
const place = M.place = {
  get active() { return !!H.pl },
  setKind(k) { if (!DIM[k]) return false; const o = H.pl; return place.start(k, o ? { zone: o.zone, repeat: o.repeat, done: o.cb } : {}) },
  start(kind, o) {
    o = o || {}; if (!DIM[kind]) return false; ghostBuild();
    const ry0 = kind === 'sacos' ? 0 : Math.round(yaw / (Math.PI / 12)) * Math.PI / 12;
    H.pl = { kind, x: 0, z: 0, ry: ry0, valid: false, why: '', zone: o.zone || null, repeat: !!o.repeat, cb: o.done || null, snapped: false };
    const d = DIM[kind]; H.ghost.g.scale.set(d[0], d[1], d[2]); H.ghost.g.children[0].position.y = .5; H.ghost.g.children[1].position.y = .5; H.ghost.g.visible = true;
    H.plT = 0; H.plLast = ''; place.update(.2, true);
    return true;
  },
  rotate(dir) {
    if (!H.pl) return; const st = H.pl.kind === 'sacos' ? Math.PI / 2 : Math.PI / 12;
    H.pl.ry += (dir < 0 ? -1 : 1) * st; H.plT = 0; place.update(.2, true);
  },
  update(dt, force) {
    const p = H.pl; if (!p) return;
    H.plT -= dt; if (H.plT > 0 && !force) return; H.plT = .08;
    const d = DIM[p.kind], pp = P.g.position, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const gh = groundHit(11); let dist = gh ? c01((gh.d - 1.5) / 9.5) * 9.5 + 1.5 : d[3];
    if (p.kind !== 'sacos') dist = Math.max(dist, 4.2);
    let x = pp.x + fx * dist, z = pp.z + fz * dist, snap = false;
    if (p.kind === 'sacos') { x = Math.round(x / .55) * .55; z = Math.round(z / .55) * .55 }
    else {
      /* guía: extremos de segmentos ya puestos (propios y los de campo.guides) */
      const G_ = H.segs.map(s => s).concat((E.mod.campo && E.mod.campo.guides && E.mod.campo.guides()) || []);
      let bd = 3.2;
      for (const s of G_) for (const sg of [-1, 1]) {
        const ax = Math.cos(s.ry), az = -Math.sin(s.ry), L = (DIM[s.kind || 'graben'] || d)[0] / 2;
        const cx = s.x + ax * sg * (L + d[0] / 2), cz = s.z + az * sg * (L + d[0] / 2);
        const dd = Math.hypot(cx - x, cz - z); if (dd < bd) { bd = dd; x = cx; z = cz; p.ry = s.ry; snap = true }
      }
      if (!snap) { x = Math.round(x); z = Math.round(z) }
    }
    p.x = x; p.z = z; p.snapped = snap;
    /* validación */
    let ok = true, why = '';
    const dp = Math.hypot(x - pp.x, z - pp.z);
    if (dp < (p.kind === 'sacos' ? 1.0 : 2.0)) { ok = false; why = 'cerca' }
    else if (dp > 12.5) { ok = false; why = 'lejos' }
    if (ok && p.zone && Math.hypot(x - p.zone.x, z - p.zone.z) > (p.zone.r || 14)) { ok = false; why = 'zona' }
    if (ok && p.kind === 'sacos' && typeof SBI !== 'undefined' && SBI && SBI.count >= 795) { ok = false; why = 'limite' }
    if (ok) ok = footprintFree(p, d) || (why = 'obstaculo', false);
    if (!ok && !why) why = 'obstaculo';
    p.valid = ok; p.why = ok ? '' : why;
    const gm = H.ghost; gm.g.position.set(x, 0, z); gm.g.rotation.y = p.ry;
    const col = ok ? 0x46ff6c : 0xff4a38; gm.mb.color.setHex(col); gm.ml.color.setHex(col);
    const key = p.kind + ok + why + x.toFixed(1) + z.toFixed(1) + p.ry.toFixed(2);
    if (key !== H.plLast) { H.plLast = key; E.emit('herr:place', { kind: p.kind, valid: ok, why, x, z, ry: p.ry }) }
  },
  confirm() {
    const p = H.pl; if (!p) return false;
    place.update(0, true);
    if (!p.valid) { say_(p.why === 'lejos' ? 'Muy lejos: acercate.' : p.why === 'zona' ? 'Fuera de la zona de trabajo.' : p.why === 'cerca' ? 'Muy cerca de tus pies.' : 'No se puede poner ahí: hay algo en el medio.', 1.6); fx_('invalid', p.x, p.z); return false }
    if (p.kind === 'sacos') {
      if (H.carry <= 0) { say_('Agarrá un saco de la pila del Pionierdepot.', 1.8); return false }
      if (H.sk.ph === 'place') return false;
      H.sk = { ph: 'place', t: 0, done: false }; return true;
    }
    if (H.dig.job) return false;
    if (!ensure()) return false;
    H.dig.job = { kind: p.kind, x: p.x, z: p.z, ry: p.ry, t: 0, dur: 4, pc: -1 };
    if (H.eq !== 'pala') { H.sk.ph = 'none'; H.eq = 'pala'; H.vk = 'pala'; E.emit('herr:equip', 'pala', null) }
    H.dig.on = true; H.dig.t = 0; H.dig.hit = H.dig.thrown = false; H.dig.hold = true; return true;
  },
  cancel(quiet) {
    if (!H.pl) return; H.pl = null; H.dig.job = null; if (H.ghost) H.ghost.g.visible = false;
    if (!quiet) E.emit('herr:place', { kind: null, valid: false, why: 'cancel' });
  }
};
const _pt = [];
function footprintFree(p, d) {
  if (typeof obstB === 'undefined') return true;
  const ax = Math.cos(p.ry), az = -Math.sin(p.ry), bx_ = Math.sin(p.ry), bz_ = Math.cos(p.ry);
  const nl = Math.max(1, Math.ceil(d[0] / 1.2)), nw = Math.max(1, Math.ceil(d[2] / 1.2));
  const stackOk = p.kind === 'sacos' && stackTarget(p);
  if (stackOk) return true;
  _pt.length = 0;
  /* v50.10 · a lo largo del eje de la trinchera se descuenta el margen (+.2): dos segmentos de 6 m deben poder encastrar tope con tope
     (la huella de eis_campo es 6,4 m porque incluye 0,4 m de tolerancia de postes; el paso real entre centros es 6) */
  const mg = p.kind === 'sacos' ? .08 : .3, ul = p.kind === 'sacos' ? d[0] * .96 : Math.max(.5, d[0] - 2 * mg - .2);
  for (let i = 0; i <= nl; i++) for (let j = 0; j <= nw; j++) {
    const u = (i / nl - .5) * ul, v = (j / nw - .5) * d[2] * .96;
    _pt.push(p.x + ax * u + bx_ * v, p.z + az * u + bz_ * v);
  }
  for (const b of obstB) {
    if (b.step || (b.h || 1) < .3 || b.hw > 70 || b.hd > 70) continue;
    if (Math.abs(b.x - p.x) > b.hw + d[0] + 1 || Math.abs(b.z - p.z) > b.hd + d[0] + 1) continue;
    for (let k = 0; k < _pt.length; k += 2) if (Math.abs(_pt[k] - b.x) < b.hw + mg && Math.abs(_pt[k + 1] - b.z) < b.hd + mg) return false;
  }
  return true;
}
function stackTarget(p) {
  if (typeof COV9 === 'undefined') return null;
  const sw = Math.abs(Math.sin(p.ry)) > .5;
  for (const c of COV9) if (c.herr && c.hp > 0 && Math.abs(c.x - p.x) < .3 && Math.abs(c.z - p.z) < .3 && (c.sw === sw) && c.h < 1.25) return c;
  return null;
}
function ghostBuild() {
  if (H.ghost) return;
  const mb = new T.MeshBasicMaterial({ color: 0x46ff6c, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide });
  const ml = new T.LineBasicMaterial({ color: 0x46ff6c, transparent: true, opacity: .95, depthTest: false });
  const g = new T.Group(), box = new T.Mesh(new T.BoxGeometry(1, 1, 1), mb), ln = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1)), ml);
  ln.renderOrder = 9; box.renderOrder = 8; g.add(box); g.add(ln); g.visible = false; g.frustumCulled = false;
  scene.add(g); H.ghost = { g, mb, ml };
}
/* construcción real al terminar la excavación */
function build(job) {
  const C = E.mod.campo; let obj = null;
  try {
    if (job.kind === 'nest' && C && C.nest) obj = C.nest(job.x, job.z, job.ry);
    else if (C && C.segment) obj = C.segment(job.x, job.z, job.ry, { sacos: 2 });
  } catch (e) { E.err.n++; E.err.last = 'herr.build: ' + e.message; obj = null }
  if (!obj) obj = fallbackSeg(job);
  const s = { kind: job.kind, x: job.x, z: job.z, ry: job.ry, obj, st: 'cavado' };
  H.segs.push(s); if (job.kind === 'nest') H.cnt.nests++; else H.cnt.segs++;
  dirt(job.x, job.z, 14, true); fx_('done', job.x, job.z);
  E.emit('herr:placed', { kind: job.kind, x: job.x, z: job.z, ry: job.ry, obj }); E.emit('herr:count', M.count());
  return s;
}
function fallbackSeg(job) { /* solo si eis_campo todavía no publica segment(): foso + parapeto, 2 mallas */
  const g = new T.Group(), L = job.kind === 'nest' ? 6 : 6, D = job.kind === 'nest' ? 5 : 2.4;
  const pit = new T.Mesh(new T.PlaneGeometry(L, D * .8).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: 0x241b12 })); pit.position.y = .03; g.add(pit);
  const par = new T.Mesh(new T.BoxGeometry(L, .7, .8), new T.MeshLambertMaterial({ color: 0x6a5238 })); par.position.set(0, .35, -D / 2 + .1); g.add(par);
  g.position.set(job.x, 0, job.z); g.rotation.y = job.ry; scene.add(g);
  const ax = Math.cos(job.ry), az = -Math.sin(job.ry), bx_ = Math.sin(job.ry), bz_ = Math.cos(job.ry);
  const ob = { x: job.x + bx_ * (-D / 2 + .1), z: job.z + bz_ * (-D / 2 + .1), hw: Math.abs(ax) * L / 2 + Math.abs(bx_) * .4, hd: Math.abs(az) * L / 2 + Math.abs(bz_) * .4, h: .7 };
  try { if (typeof obstB !== 'undefined') obstB.push(ob) } catch (e) {}
  return { g, ob, fallback: true, remove() { scene.remove(g); const i = obstB.indexOf(ob); if (i >= 0) obstB.splice(i, 1) } };
}
function dropSack(p) {
  let c = stackTarget(p);
  if (c) { c.h = Math.min(1.3, c.h + .42); sbSet(c, c.h); c.ob.h = c.h; return c }
  const sw = Math.abs(Math.sin(p.ry)) > .5;
  c = typeof sb9 === 'function' ? sb9(p.x, p.z, sw ? .55 : 1.1, sw ? 1.1 : .55, .42) : null;
  if (c) { c.herr = true; c.sw = sw }
  return c;
}

/* ---------------------------------------------------------------- prismáticos */
function ovBuild() {
  if (H.ov) return; const d = document.createElement('div'); d.id = 'herrbi';
  d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;display:none';
  const c = document.createElement('canvas'); c.style.cssText = 'width:100%;height:100%;display:block'; d.appendChild(c);
  const r = document.createElement('div'); r.style.cssText = 'position:absolute;left:50%;bottom:11%;transform:translateX(-50%);font:bold 13px/1.2 Georgia,serif;letter-spacing:2px;color:#e8dcb8;text-shadow:0 1px 3px #000;white-space:nowrap';
  d.appendChild(r); document.body.appendChild(d); H.ov = { d, c, r, key: '', txt: '' };
}
function baseFov() { const d = H.fovD; return d ? d.get.call(G) : (cam.fov || 65) }
function ovDraw() {
  const o = H.ov, W = innerWidth, Hh = innerHeight, Z = ZOOMS[H.zi], key = W + 'x' + Hh + 'z' + Z; if (o.key === key) return; o.key = key;
  const c = o.c; c.width = W; c.height = Hh; const x = c.getContext('2d');
  x.clearRect(0, 0, W, Hh); x.fillStyle = '#050504'; x.fillRect(0, 0, W, Hh);
  const R = Math.min(Hh * .5, W * .3), cx = W / 2, cy = Hh / 2, off = R * .52;
  x.globalCompositeOperation = 'destination-out';
  for (const sx of [-1, 1]) {
    const gr = x.createRadialGradient(cx + sx * off, cy, R * .82, cx + sx * off, cy, R); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.beginPath(); x.arc(cx + sx * off, cy, R, 0, 6.2832); x.fill();
  }
  x.globalCompositeOperation = 'source-over';
  const vg = x.createRadialGradient(cx, cy, R * .35, cx, cy, R * 1.55); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.62)'); x.fillStyle = vg; x.fillRect(0, 0, W, Hh);
  /* retícula: escala en milésimas (1 mil = 1 m a 1000 m) */
  const fz = 2 * Math.atan(Math.tan(baseFov() * Math.PI / 360) / Z), ppm = Hh / (2 * Math.tan(fz / 2) * 1000);
  const maj = ppm > 1.7 ? 10 : 20, mnr = maj / 2, span = Math.min(60, Math.floor(R * .9 / ppm / mnr) * mnr);
  const draw = (col, lw) => {
    x.strokeStyle = col; x.fillStyle = col; x.lineWidth = lw; x.beginPath();
    x.moveTo(cx - span * ppm, cy); x.lineTo(cx - 3 * ppm, cy); x.moveTo(cx + 3 * ppm, cy); x.lineTo(cx + span * ppm, cy);
    x.moveTo(cx, cy + 3 * ppm); x.lineTo(cx, cy + span * ppm); x.moveTo(cx, cy - 3 * ppm); x.lineTo(cx, cy - Math.min(span, 20) * ppm);
    for (let m = mnr; m <= span; m += mnr) {
      const L = m % maj === 0 ? 8 : 4;
      for (const s of [-1, 1]) { x.moveTo(cx + s * m * ppm, cy - L); x.lineTo(cx + s * m * ppm, cy + L) }
      x.moveTo(cx - L, cy + m * ppm); x.lineTo(cx + L, cy + m * ppm); if (m <= 20) { x.moveTo(cx - L, cy - m * ppm); x.lineTo(cx + L, cy - m * ppm) }
    }
    x.stroke(); x.beginPath(); x.arc(cx, cy, 1.6, 0, 6.2832); x.fill();
  };
  draw('rgba(255,255,240,.22)', 3.4); draw('rgba(14,12,8,.92)', 1.15);
  x.font = '10px Georgia,serif'; x.fillStyle = 'rgba(14,12,8,.92)'; x.textAlign = 'center';
  for (let m = maj; m <= span; m += maj) if (m % (maj * 2) === 0 || span <= 40) { x.fillText(String(m), cx + m * ppm, cy - 11); x.fillText(String(m), cx - 14, cy + m * ppm + 3) }
  x.textAlign = 'left'; x.fillText('mil', cx + span * ppm + 4, cy + 3);
  o.ppm = ppm;
}
const binoc = M.binoc = {
  on(b) { return equip(b === false ? null : 'prismaticos') },
  mark() {
    if (H.eq !== 'prismaticos' || H.bu < .9) return null;
    const h = rayFar(900); if (!h) { say_('Sin objetivo a la vista.', 1.2); return null }
    const mil = H.ppmMil ? 0 : 0, r = { x: h.x, z: h.z, dist: Math.round(h.d), mil };
    H.mk = { x: h.x, z: h.z, dist: r.dist, t: 0 }; H.cnt.marks++; ringBuild(); H.ring.visible = true; H.ring.position.set(h.x, .25, h.z);
    fx_('mark', h.x, h.z); E.emit('herr:mark', r); say_('Objetivo marcado a ' + r.dist + ' m.', 1.6); return r;
  },
  zoom(i) { H.zi = i === undefined ? (H.zi + 1) % ZOOMS.length : Math.max(0, Math.min(ZOOMS.length - 1, i | 0)); if (H.ov) H.ov.key = ''; return ZOOMS[H.zi] },
  clear() { H.mk = null; if (H.ring) H.ring.visible = false },
  marked() { return H.mk }
};
function ringBuild() {
  if (H.ring) return;
  const m = new T.Mesh(new T.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: .9, depthWrite: false, side: T.DoubleSide }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 7; scene.add(m); H.ring = m;
}

/* ---------------------------------------------------------------- pose de herramientas (después de vmPose32) */
const KD = [[0, 0, 0, 0, 0, 0, 0], [.2, .0, .13, .05, .75, 0, -.12], [.37, 0, -.11, -.12, -.4, 0, 0], [.46, 0, -.12, -.1, -.42, 0, 0],
  [.68, .02, -.06, .05, .0, .06, .12], [.84, -.1, .04, -.03, .5, -.55, .7], [1, 0, 0, 0, 0, 0, 0]];
const KP = [[0, .0, -.5, .1, .8, 0, 0], [.55, .02, -.2, .02, .35, -.1, .1], [1, .14, .08, -.02, .0, -.2, .5]];
function poseTool(dt) {
  const R = H.R[H.vk]; if (!R) return; const g = R.gun, r = R.root, t = H.t;
  let px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0, grx = 0, gry = 0, grz = 0, vis = true;
  if (H.vk === 'pala') {
    grx = .12; grz = -.15; gry = .1;
    if (H.dig.on) { const u = H.dig.t / H.dig.T, k = keyframe(KD, u); px = k[0]; py = k[1]; pz = k[2]; rx = k[3]; ry = k[4]; rz = k[5]; R.dirt.visible = u > .5 && u < .86 && !H.dig.thrown }
    else { R.dirt.visible = false; py = Math.sin(t * 1.7) * .004 }
    if (H.dig.on && H.dig.job) { const w = Math.sin(H.dig.t * 9) * .003; px += w }
  } else if (H.vk === 'saco') {
    const s = H.sk; let k;
    if (s.ph === 'grab') { k = keyframe(KP, s.t / 1.05); }
    else if (s.ph === 'place') {
      const u = s.t / .75; k = u < .4 ? keyframe([[0, .14, .08, -.02, 0, -.2, .5], [1, .02, -.02, -.26, -.25, 0, .1]], u / .4) : keyframe([[0, .02, -.02, -.26, -.25, 0, .1], [1, 0, -.5, -.2, -.1, 0, 0]], (u - .4) / .6);
      if (u > .52) vis = false;
    } else if (s.ph === 'empty') { k = [0, -.5, 0, .5, 0, 0]; vis = s.t < .3 }
    else { k = [.14, .08, -.02, 0, -.2, .5]; k[1] += Math.sin(t * 1.9) * .01; k[3] += Math.sin(t * 1.9 + 1) * .02 }
    px = k[0]; py = k[1]; pz = k[2]; rx = k[3]; ry = k[4]; rz = k[5];
    g.visible = vis; R.sackVis = vis;
    px += -.02; g.scale.setScalar(.6);
  } else if (H.vk === 'fg') {
    const u = ez(H.bu); py = -.3 * (1 - u); pz = .17 * u; px = 0; rx = -.9 * (1 - u); py += .04 * u;
    vis = H.bu < .9; px += H.sw.x * .05; py += H.sw.y * .05;
  }
  r.position.x += px; r.position.y += py; r.position.z += pz; r.rotation.x += rx; r.rotation.y += ry; r.rotation.z += rz;
  g.rotation.set(grx, gry, grz); r.visible = vis || H.vk === 'saco';
  if (H.vk !== 'saco') { g.visible = true; g.scale.setScalar(1) }
}
/* terrones lanzados */
function clodThrow(R) {
  const C = H.clods; if (!C || !R) return; R.gun.updateMatrixWorld(true);
  const o = R.gun.localToWorld(new T.Vector3(0, .03, -.32));
  for (const q of C.p) { q.x = o.x + (Math.random() - .5) * .08; q.y = o.y; q.z = o.z + (Math.random() - .5) * .06; q.vx = .5 + Math.random() * 1.1; q.vy = 1.2 + Math.random() * 1.3; q.vz = -.9 - Math.random() * 1.4; q.t = .7 + Math.random() * .25; q.r = .02 + Math.random() * .025; q.a = Math.random() * 3 }
  C.m.count = 10;
}
function clodUpd(dt) {
  const C = H.clods; if (!C || !C.m.count) return; let any = false;
  for (let i = 0; i < 10; i++) {
    const q = C.p[i]; if (q.t > 0) { q.t -= dt; q.vy -= 5.5 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.a += dt * 6; any = true }
    C.s.setScalar(q.t > 0 ? q.r : 0); C.q.setFromAxisAngle(C.v.set(1, 1, 0).normalize(), q.a); C.mat.compose(C.v.set(q.x, q.y, q.z), C.q, C.s); C.m.setMatrixAt(i, C.mat);
  }
  C.m.instanceMatrix.needsUpdate = true; if (!any) C.m.count = 0;
}
{
  const _vp = vmPose32;
  vmPose32 = function (dt) {
    const r = _vp.apply(this, arguments);
    try { if (H.built && H.vk && VM32.key === H.vk && lv11()) poseTool(dt) } catch (e) { E.err.n++; E.err.last = 'herr.pose: ' + e.message }
    return r;
  };
  vmPose32._v50g = 1; vmPose32._herr = 1;
  const _vk = vmKey32;
  vmKey32 = function () { if (H.vk && H.built && lv11() && !(typeof P !== 'undefined' && (P.veh || P.mg))) return H.vk; return _vk.apply(this, arguments) };
}

/* ---------------------------------------------------------------- lógica por cuadro */
function step(dt) {
  H.t += dt;
  if (typeof P !== 'undefined' && H.eq && (P.veh || P.mg || (typeof L9 !== 'undefined' && L9.cine))) equip(null);
  /* pala */
  const D = H.dig;
  if (D.on) {
    const u0 = D.t / D.T; D.t += dt * (D.job ? 1.05 : 1); const u = D.t / D.T;
    if (D.job) { D.job.t += dt; const p = c01(D.job.t / D.job.dur); if (p !== D.job.pc) { D.job.pc = p; if (((p * 20) | 0) !== (((D.job.pp || 0) * 20) | 0)) { E.emit('herr:dig', { p, kind: D.job.kind }); D.job.pp = p } } if (H.ghost) H.ghost.mb.opacity = .3 + .25 * p }
    if (u0 < .37 && u >= .37 && !D.hit) { D.hit = true; const h = groundHit(4.5) || { x: cam.position.x - Math.sin(yaw) * 1.6, z: cam.position.z - Math.cos(yaw) * 1.6 }; D.gx = h.x; D.gz = h.z; dirt(h.x, h.z, 5, false); fx_('dig', h.x, h.z) }
    if (u0 < .78 && u >= .78 && !D.thrown) { D.thrown = true; clodThrow(H.R.pala); dirt(D.gx + Math.cos(yaw) * 1.2, D.gz - Math.sin(yaw) * 1.2, 7, true); fx_('throw', D.gx, D.gz); H.cnt.digs++ }
    if (u >= 1) {
      D.n++; D.t = 0; D.hit = D.thrown = false;
      if (D.job) {
        if (D.job.t >= D.job.dur - .05) {
          const j = D.job, pl = H.pl; D.job = null; D.on = false; build(j);
          if (pl && pl.cb) try { pl.cb(j) } catch (e) {}
          if (pl && pl.repeat) place.start(pl.kind, { zone: pl.zone, repeat: true, done: pl.cb }); else place.cancel(true);
        } else if (Math.hypot(j_x(D.job) - P.g.position.x, D.job.z - P.g.position.z) > 14) { D.job = null; D.on = false; say_('Te alejaste del tajo.', 1.5) }
      } else if (!(typeof firing !== 'undefined' && firing && H.eq === 'pala')) D.on = false;
    }
  }
  /* sacos */
  const S = H.sk;
  if (H.eq === 'sacos') {
    S.t += dt;
    if (S.ph === 'grab' && S.t >= 1.05) { S.ph = 'carry'; S.t = 0; fx_('sack', 0, 0); if (H.auto && !H.pl) place.start('sacos') }
    else if (S.ph === 'place') {
      if (S.t >= .3 && !S.done && H.pl) { S.done = true; const p = H.pl, c = dropSack(p); if (c) { H.carry--; H.cnt.sacos++; dirt(p.x, p.z, 3, false); fx_('sack', p.x, p.z); E.emit('herr:placed', { kind: 'sacos', x: p.x, z: p.z, ry: p.ry, obj: c }); E.emit('herr:count', M.count()) } else { say_('No hay lugar para más sacos.', 1.5) } }
      if (S.t >= .75) { if (H.carry > 0) { S.ph = 'grab'; S.t = .6 * 1.05 /* sigue cargando el siguiente */; S.ph = 'carry'; S.t = 0 } else { S.ph = 'empty'; S.t = 0; place.cancel(true); E.emit('herr:empty') } }
    } else if (S.ph === 'empty' && S.t > .55) { if (!H.keep) equip(null) }
  }
  /* fantasma */
  if (H.pl) place.update(dt);
  else if (H.ghost && H.ghost.g.visible) H.ghost.g.visible = false;
  /* prismáticos */
  const tgt = H.bwant ? 1 : 0; H.bu += Math.sign(tgt - H.bu) * Math.min(Math.abs(tgt - H.bu), dt / (H.bwant ? .55 : .4));
  if (H.vk === 'fg' && !H.bwant && H.bu <= .02) { H.vk = null; H.bu = 0 }
  const ov = c01((H.bu - .55) / .4); H.ovK = ov; const Z = ZOOMS[H.zi];
  H.zk += ((1 + (Z - 1) * ez(ov)) - H.zk) * Math.min(1, dt * 7);
  if (H.ov) {
    if (ov > .01) { H.ov.d.style.display = 'block'; ovDraw(); H.ov.d.style.opacity = ov.toFixed(2) } else if (H.ov.d.style.display !== 'none') H.ov.d.style.display = 'none';
    if (ov > .6) { H.distT -= dt; if (H.distT <= 0) { H.distT = .2; const h = rayFar(900); H.dist = h ? Math.round(h.d) : 0; const txt = 'FERNGLAS ' + Z + '×  ·  ' + (H.dist ? H.dist + ' m' : '— — —'); if (txt !== H.ov.txt) { H.ov.txt = txt; H.ov.r.textContent = txt } } }
  }
  H.sw.x = Math.sin(H.t * 1.3) * .6 + Math.sin(H.t * 3.1) * .25; H.sw.y = Math.sin(H.t * 0.9 + 1) * .6 + Math.sin(H.t * 2.3) * .2;
  if (H.mk) { H.mk.t += dt; if (H.ring) { const rr = Math.max(1.6, H.mk.dist * .012) * (1 + .12 * Math.sin(H.mk.t * 5)); H.ring.scale.set(rr, 1, rr); H.ring.material.opacity = .55 + .35 * Math.sin(H.mk.t * 5) } if (H.mk.t > 40) binoc.clear() }
  clodUpd(dt);
}
const j_x = j => j.x;
/* fovy y sensibilidad: se envuelven los accesores de G (v37_hud ya define fov) */
try {
  const d = Object.getOwnPropertyDescriptor(G, 'fov');
  if (d && d.get) { H.fovD = d; Object.defineProperty(G, 'fov', { configurable: true, enumerable: true, get() { const f = d.get.call(G); return H.zk > 1.004 ? 2 * Math.atan(Math.tan(f * Math.PI / 360) / H.zk) * 180 / Math.PI : f }, set(v) { d.set.call(G, v) } }) }
  const s = Object.getOwnPropertyDescriptor(G, 'sens'); let sb = G.sens;
  Object.defineProperty(G, 'sens', { configurable: true, enumerable: true, get() { const v = s && s.get ? s.get.call(G) : sb; return H.zk > 1.004 ? (+v || 1) / Math.pow(H.zk, .85) : v }, set(v) { if (s && s.set) s.set.call(G, v); else sb = v } });
} catch (e) {}

{
  const _u = update;
  update = function (dt) {
    if (!lv11() || typeof playing === 'undefined' || !playing) { if (H.eq && !lv11()) equip(null); return _u.apply(this, arguments) }
    const p = P.g.position, x0 = p.x, z0 = p.z, q = Math.min(dt, .05);
    try { if (H.built || H.eq) step(q) } catch (e) { E.err.n++; E.err.last = 'herr.step: ' + e.message }
    const r = _u.apply(this, arguments);
    if (H.vk && !P.veh) {
      const f = H.eq === 'sacos' ? .78 : H.eq === 'pala' ? (H.dig.on ? .45 : .93) : H.vk === 'fg' ? 1 - .5 * H.ovK : 1;
      const dx = p.x - x0, dz = p.z - z0;
      if (f < 1 && Math.abs(dx) < 3 && Math.abs(dz) < 3) { p.x = x0 + dx * f; p.z = z0 + dz * f; cam.position.x -= dx * (1 - f); cam.position.z -= dz * (1 - f) }
    }
    if (H.ovK > .3 && !(typeof L9 !== 'undefined' && L9.cine)) { const a = .0011 * (1 + (Z_() - 3) * .02); cam.rotation.x += H.sw.y * a; cam.rotation.y += H.sw.x * a }
    return r;
  };
}
const Z_ = () => ZOOMS[H.zi];

/* ---------------------------------------------------------------- entradas: FUE / REC / ARM */
function primary() {
  if (!H.eq) return false;
  if (H.eq === 'pala') {
    if (H.pl && !H.dig.job) { if (H.pl.kind === 'sacos') return true; place.confirm(); return true }
    if (!H.dig.on) { H.dig.on = true; H.dig.t = 0; H.dig.hit = H.dig.thrown = false }
    return true;
  }
  if (H.eq === 'sacos') {
    if (H.sk.ph === 'carry') { if (!H.pl) place.start('sacos'); else place.confirm() }
    return true;
  }
  if (H.eq === 'prismaticos') { binoc.mark(); return true }
  return false;
}
function secondary() {
  if (!H.eq) return false;
  if (H.pl && !H.dig.job) { place.rotate(1); return true }
  if (H.eq === 'prismaticos') { binoc.zoom(); return true }
  if (H.eq === 'pala') { equip(null); return true }
  return true;
}
{
  const _f = fire; fire = function () { if (lv11() && playing && H.eq) { primary(); return } return _f.apply(this, arguments) };
  const _r = reload; reload = function () { if (lv11() && playing && H.eq) { secondary(); return } return _r.apply(this, arguments) };
  if (typeof swap === 'function') { const _s = swap; swap = function () { if (lv11() && playing && H.eq) { equip(null); return } return _s.apply(this, arguments) } }
}
E.sub('hud:place', a => { if (a && typeof a === 'object') a = a.act; if (a === 'rotate') a = 'rot'; if (a === 'confirm') place.confirm(); else if (a === 'rot') place.rotate(1); else if (a === 'rotl') place.rotate(-1); else if (a === 'cancel') { place.cancel(); if (H.eq === 'sacos') equip(null) } });
E.sub('hud:binoc', a => { if (a === 'mark') binoc.mark(); else if (a === 'zoom') binoc.zoom(); else if (a === 'down') equip(null) });
E.sub('reset', () => {
  try { equip(null); place.cancel(true); binoc.clear(); H.bu = 0; H.vk = null; H.carry = 0; H.dig.on = false; H.dig.job = null } catch (e) {}
});

/* ---------------------------------------------------------------- API pública */
M.equip = equip;
M.current = () => H.eq;
M.carrying = () => H.carry;
M.count = () => ({ sacos: H.cnt.sacos, segmentos: H.cnt.segs, nidos: H.cnt.nests, cavadas: H.cnt.digs, marcas: H.cnt.marks, llevando: H.carry });
M.segments = () => H.segs.slice();
M.grab = n => equip('sacos', { n: n || 1 });
M.holster = () => equip(null);
M.ready = () => H.built;
M.dig = { busy: () => H.dig.on, progress: () => (H.dig.job ? c01(H.dig.job.t / H.dig.job.dur) : 0) };
M.update = dt => step(dt);
M.reset = () => { H.cnt = { sacos: 0, segs: 0, nests: 0, digs: 0, marks: 0 }; for (const s of H.segs) try { s.obj && s.obj.remove && s.obj.remove() } catch (e) {}; H.segs.length = 0; equip(null) };
E.sub('build', () => { try { ensure() } catch (e) {} });
})();
