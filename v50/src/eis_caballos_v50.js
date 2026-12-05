/* ===========================================================================
   v50 · eis_caballos_v50 · Aviación y criaturas del Campamento Tokovsky (nivel 11)
   Caballos de Eisenmark (anatomía, ciclos de pata, idles, encabritarse, caída), jinetes
   congelados salvo brazos, picadero (sección que recorre y carga contra muñecos), montura del
   jugador, draco de práctica con alas articuladas y daño por zonas, puesto antiaéreo.
   API: EIS50.mod.caballos { horse, rider, mount, dismount, charge, practiceDraco, flak, ... }
   Solo actúa con level===11. Sin águilas ni símbolos prohibidos (canon §12).
   =========================================================================== */
(function () {
'use strict';
if (typeof T === 'undefined' || !window.EIS50 || typeof mkHorse9 !== 'function' || typeof mkSoldier !== 'function' || typeof mkDraco10 !== 'function' || typeof fx11 !== 'function') return;
const E = window.EIS50; if (E.mod.caballos) return;
const X = E.X, HY = Math.hypot, PI = Math.PI, sin = Math.sin, cos = Math.cos, TAU = PI * 2;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
const angd = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const fr = v => v - Math.floor(v), rnd = () => Math.random();
const $e = id => document.getElementById(id);
const C = { burg: 0x7a1a24, ocre: 0xb8923a, cuero: 0x3a2414, cuero2: 0x2a1a10, acero: 0x8a9096, carbon: 0x2e3640, hecht: 0x4f6272, casco: 0x3a4148 };
const sn = (f, ...a) => { try { const s = E.snd; if (s && s[f]) return s[f](...a); } catch (e) { } return false; };
const M = E.mod.caballos = { v: 1, horses: [], riders: [], squads: [], dummies: [], stats: { calls: 0 }, ready: false, snd: sn };
const lv11 = () => typeof level !== 'undefined' && (level === 11 || !!(window.LAB50 && window.LAB50.on));

/* ---------------------------------------------------------------- caballo */
const COATS = { bay: [0x5a3a22, 0x1a1410], dark: [0x3a2618, 0x120e0c], grey: [0x7d8186, 0x4a4e54], black: [0x26211f, 0x0e0c0c], chestnut: [0x8a4a28, 0xb8924a], roan: [0x6a5a4a, 0x2a2220] };
function mkHorseE(coat, o) {
  o = o || {};
  const cs = typeof coat === 'string' ? COATS[coat] || COATS.bay : null, cc = cs ? cs[0] : (coat == null ? COATS.bay[0] : coat), mn = o.mane != null ? o.mane : cs ? cs[1] : 0x1a1410;
  const cloth = o.cloth != null ? o.cloth : C.burg, lea = C.cuero, leb = C.cuero2, oc = C.ocre, st = C.acero, hoof = 0x1a1612, low = shade(cc, .85);
  const g = new T.Group(), piv = new T.Group(), body = new T.Group();
  piv.position.set(0, 0, -.8); body.position.set(0, 1.3, .8); g.add(piv); piv.add(body);
  const H = { g, piv, body, coat: cc, alive: true, gait: 'idle', want: 'idle', ph: rnd(), amp: 0, act: null, t: rnd() * 20, saddle: o.saddle !== false, rider: null, tl: 0, cock: 2, cockT: 6 + rnd() * 8, earT: 2 + rnd() * 3, earK: 0, v: 0, turn: 0, bobY: 0, pitch: 0, name: o.name || 'caballo' };
  { const q = PB();
    pCyl(q, .4, .4, 1.7, cc, 0, 0, 0, 1.5708, 0, 0, 10);
    pa(q, gSph(.44, 10, 8), cc, 0, .02, .78, 0, 0, 0, 1, 1.1, 1.1); pa(q, gSph(.46, 10, 8), cc, 0, .03, -.78, 0, 0, 0, 1.02, 1.02, 1.12);
    pa(q, gSph(.2, 7, 6), cc, 0, .4, .6); pa(q, gSph(.36, 8, 6), low, 0, -.15, 0, 0, 0, 0, 1, .8, 1.8); pBox(q, .12, .2, .3, cc, 0, .26, -1.18, .3);
    if (H.saddle) {
      pBox(q, .74, .04, 1.0, cloth, 0, .43, .02); pBox(q, .5, .03, .72, shade(cloth, .8), 0, .455, .02);
      for (const s of [-1, 1]) { pBox(q, .05, .5, .95, cloth, s * .34, .15, .02, 0, 0, s * .4); pBox(q, .052, .05, .97, oc, s * .43, -.07, .02, 0, 0, s * .4); pBox(q, .03, .03, .97, oc, s * .2, .435, .02, 0, 0, 0); }
      pBox(q, .46, .1, .58, lea, 0, .5, .04); pBox(q, .3, .14, .08, lea, 0, .58, .33); pBox(q, .44, .16, .09, lea, 0, .58, -.26); pBox(q, .05, .05, .05, oc, 0, .67, .33);
      for (const s of [-1, 1]) { pBox(q, .04, .3, .5, leb, s * .3, .36, .05, 0, 0, s * .25); pBox(q, .03, .55, .05, lea, s * .46, .12, .08); pBox(q, .13, .03, .1, st, s * .47, -.16, .08); pBox(q, .13, .03, .02, st, s * .47, -.13, .12); }
      pa(q, gTor(.41, .03, 4, 12), lea, 0, 0, .28);
      pCyl(q, .11, .11, .72, C.carbon, 0, .64, -.44, 0, 0, 1.5708, 8); for (const s of [-1, 1]) pBox(q, .04, .24, .04, lea, s * .2, .64, -.44);
      pBox(q, .07, .1, 1.05, lea, -.55, -.04, .15, .12); pBox(q, .06, .12, .22, 0x6a4226, -.55, .0, -.42, .12);
      pBox(q, .5, .05, .06, lea, 0, .0, 1.2); pa(q, gTor(.05, .012, 4, 8), oc, 0, -.14, 1.28);
      pBox(q, .05, .05, .6, lea, 0, .4, -.95); pa(q, gSph(.04, 5, 4), oc, 0, .4, -.66);
    }
    pbMesh(q, body, VCM); }
  const neck = new T.Group(); neck.position.set(0, .32, .9); neck.rotation.x = .75; body.add(neck); H.neck = neck;
  { const q = PB(); pCyl(q, .17, .27, .95, cc, 0, .47, 0, 0, 0, 0, 8); pa(q, gSph(.3, 8, 6), cc, 0, .1, .04, 0, 0, 0, 1, .9, 1.05);
    for (let i = 0; i < 9; i++) { pBox(q, .06, .13, .12, mn, (i % 2 ? .03 : -.03), .08 + i * .1, -.24 - (i % 3) * .01, .0, 0, (i % 2 ? .15 : -.15)); }
    pBox(q, .03, .45, .1, mn, .16, .35, -.12, 0, 0, -.2);
    pbMesh(q, neck, VCM); }
  const head = new T.Group(); head.position.set(0, .93, .02); head.rotation.x = .3; neck.add(head); H.head = head;
  { const q = PB(); pBox(q, .24, .3, .42, cc, 0, 0, .17); pBox(q, .27, .22, .22, cc, 0, -.04, .02); pBox(q, .2, .22, .26, shade(cc, .88), 0, -.08, .5); pBox(q, .21, .07, .1, 0x1a1412, 0, -.18, .6);
    for (const s of [-1, 1]) { pBox(q, .025, .05, .06, 0x0a0a0a, s * .125, .07, .12); pBox(q, .03, .035, .02, 0x0a0806, s * .07, -.03, .64); pBox(q, .02, .3, .045, lea, s * .13, -.01, .14, 0, 0, 0); pBox(q, .035, .03, .035, oc, s * .135, .06, .12); pa(q, gTor(.045, .01, 4, 8), st, s * .135, -.13, .56, 0, 1.5708, 0); }
    pBox(q, .26, .04, .05, lea, 0, .14, .02); pBox(q, .245, .04, .26, lea, 0, -.04, .49); pBox(q, .07, .13, .04, mn, 0, .15, .05);
    if (o.blaze) pBox(q, .05, .02, .46, 0xe8e4d8, 0, .16, .2);
    pbMesh(q, head, VCM); }
  const ears = new T.Group(); ears.position.set(0, .17, .0); head.add(ears); H.ears = ears;
  { const q = PB(); for (const s of [-1, 1]) { pa(q, gCone(.05, .17, 4), cc, s * .075, .08, 0, .2, 0, s * .12); pa(q, gCone(.028, .12, 4), 0x2a1a14, s * .075, .075, .02, .2, 0, s * .12); } pbMesh(q, ears, VCM); }
  const tail = new T.Group(); tail.position.set(0, .3, -1.14); tail.rotation.x = .4; body.add(tail); H.tail = tail;
  { const q = PB(); pCyl(q, .06, .045, .4, mn, 0, -.2, 0, 0, 0, 0, 6); pCyl(q, .08, .02, 1.0, mn, 0, -.62, -.05, .06, 0, 0, 6);
    for (const s of [-1, 1]) pBox(q, .03, .72, .035, shade(mn, 1.25), s * .045, -.66, -.07, .1, 0, s * .12); pbMesh(q, tail, VCM); }
  /* patas: [LF, RF, LH, RH]; izquierda = +x (lado de montar) */
  H.legs = []; H.rest = [];
  const LEG = [[.2, .66, 1, -.18], [-.2, .66, 1, -.18], [.2, -.8, 0, -.16], [-.2, -.8, 0, -.16]];
  LEG.forEach(([x, z, fro, y], i) => {
    const up = new T.Group(); up.position.set(x, y, z); body.add(up); const L1 = fro ? .56 : .6, L2 = fro ? .56 : .58;
    { const q = PB(); if (fro) { pCyl(q, .12, .075, L1, cc, 0, -L1 / 2, 0, 0, 0, 0, 7); pa(q, gSph(.14, 7, 5), cc, 0, -.08, .02, 0, 0, 0, 1, 1.2, 1.1); } else { pCyl(q, .15, .08, L1, cc, 0, -L1 / 2, -.02, 0, 0, 0, 7); pa(q, gSph(.18, 7, 5), cc, 0, -.1, -.03, 0, 0, 0, 1, 1.3, 1.3); } pbMesh(q, up, VCM); }
    const lo = new T.Group(); lo.position.y = -L1; up.add(lo);
    { const q = PB(), lc = o.socks && (i === 0 || i === 3) ? 0xe0dcd0 : shade(cc, .9); pa(q, gSph(.075, 6, 5), cc, 0, 0, 0); pCyl(q, .055, .045, L2 - .16, lc, 0, -(L2 - .16) / 2 - .02, 0, 0, 0, 0, 6);
      pa(q, gSph(.06, 5, 4), lc, 0, -L2 + .2, .0, 0, 0, 0, 1, 1, 1.1); pBox(q, .07, .13, .08, lc, 0, -L2 + .13, .025, .5); pCyl(q, .075, .095, .1, hoof, 0, -L2 + .05, .04, 0, 0, 0, 7); pbMesh(q, lo, VCM); }
    H.legs.push([up, lo]); H.rest.push(fro ? [0, 0] : [.3, -.45]);
  });
  const sh = new T.Mesh(shG, shM); sh.rotation.x = -1.5708; sh.position.y = .04; sh.scale.set(1.3, 2.6, 1); g.add(sh); H.sh = sh;
  H.q = { nk: .75, hd: .3, ea: 0, tl: .4, tly: 0, nky: 0 }; H.p = Object.assign({}, H.q);
  H.setGait = n => { H.want = n; };
  H.play = (k, a) => { if (H.act && H.act.k === 'fall') return; H.act = Object.assign({ k, t: 0, d: ({ graze: 7, drink: 6, neigh: 2, stamp: 2.4, rear: 2.4, brake: .9, fall: 2.2, shake: 1.2 })[k] || 2 }, a); if (k === 'neigh') sn('neigh', H.g.position.x, H.g.position.z); if (k === 'rear') sn('neigh', H.g.position.x, H.g.position.z, 1.2); };
  H.kill = () => { if (!H.alive) return; H.alive = false; H.act = { k: 'fall', t: 0, d: 2.2, side: rnd() < .5 ? 1 : -1 }; if (H.rider) H.rider.eject(H); };
  H.saddleW = v => { body.updateWorldMatrix(true, false); return body.localToWorld(v.set(0, .56, 0)); };
  H.update = (dt, v, turn) => horseUpd(H, dt, v || 0, turn || 0);
  H.dispose = () => { if (g.parent) g.parent.remove(g); const i = M.horses.indexOf(H); if (i >= 0) M.horses.splice(i, 1); };
  M.horses.push(H); return H;
}

/* ciclo de patas: duty = fracción de apoyo; off = fase por pata [LF,RF,LH,RH]; A = amplitud de cadera; K = flexión */
const GA = {
  walk:   { f: 1.4,  d: .68, off: [.25, .75, 0, .5],    A: .5,  K: .95, v: 2.2, bob: .022, bf: 2, pit: .02,  nod: .07, nk: .72, tl: .35 },
  trot:   { f: 1.8,  d: .42, off: [0, .5, .5, 0],       A: .55, K: 1.1, v: 5,   bob: .05,  bf: 2, pit: .015, nod: .04, nk: .85, tl: .15 },
  canter: { f: 1.7,  d: .45, off: [.6, .3, .3, 0],      A: .7,  K: 1.2, v: 7,   bob: .09,  bf: 1, pit: .06,  nod: .1,  nk: 1.0, tl: -.1 },
  gallop: { f: 1.75, d: .34, off: [.57, .45, .12, 0],   A: .9,  K: 1.35, v: 9,  bob: .12,  bf: 1, pit: .09,  nod: .14, nk: 1.25, tl: -.35 }
};
M.GA = GA; M.speeds = { walk: 2.2, trot: 5, canter: 7, gallop: 9 };
const NZ = {};
function horseUpd(h, dt, v, turn) {
  if (dt <= 0) return;
  h.t += dt; h.v = v; h.turn += (turn - h.turn) * Math.min(1, dt * 5);
  const q = h.q, p = h.p, legs = h.legs, rest = h.rest;
  q.nk = .75; q.hd = .3; q.ea = 0; q.tl = .4; q.tly = 0; q.nky = 0;
  let by = 0, bx = 0, bz = 0, pz = 0, py = 0;
  const up = NZ.up || (NZ.up = [0, 0, 0, 0]), lo = NZ.lo || (NZ.lo = [0, 0, 0, 0]); for (let i = 0; i < 4; i++) up[i] = lo[i] = 0;
  const a = h.act; let fallen = false;
  /* transición de aire: baja la amplitud, cambia fase, vuelve a subir */
  if (h.want !== h.gait) { h.amp = Math.max(0, h.amp - dt * 7); if (h.amp < .06 || h.gait === 'idle' || h.want === 'idle' && h.amp < .3) { h.gait = h.want; if (GA[h.gait]) h.ph = rnd() * .1; } }
  else if (GA[h.gait]) h.amp = Math.min(1, h.amp + dt * 5); else h.amp = Math.max(0, h.amp - dt * 6);
  if (a && a.k === 'brake' && v < .5 && a.t > .3) a.t = Math.max(a.t, a.d - .35);
  const G_ = GA[h.gait];
  if (G_ && h.amp > .01 && !(a && (a.k === 'fall' || a.k === 'rear'))) {
    const sc = v > .2 ? cl(v / G_.v, .45, 1.45) : (h.gait === 'walk' && Math.abs(h.turn) > .3 ? .8 : 1);
    h.ph = fr(h.ph + G_.f * sc * dt);
    const A = G_.A * h.amp, K = G_.K * h.amp;
    for (let i = 0; i < 4; i++) {
      const t = fr(h.ph + G_.off[i]), fro = i < 2; let fw, lf;
      if (t < G_.d) { const u = t / G_.d; fw = A * (1 - 2 * u) * (fro ? 1 : 1.08); lf = fro ? 0 : .12 * Math.sin(u * PI) * h.amp; }
      else { const w = (t - G_.d) / (1 - G_.d), e = ss(w); fw = A * (-1 + 2 * e); lf = K * Math.sin(PI * w) * (fro ? 1 : .85); }
      up[i] += -fw; lo[i] += lf;
    }
    const pp = TAU * h.ph, bf = G_.bf;
    by += G_.bob * h.amp * (bf === 2 ? Math.abs(Math.sin(pp * 2 + .6)) - .5 : Math.sin(pp + 1.2));
    bx += G_.pit * h.amp * Math.sin(pp + (bf === 1 ? .4 : 1.6)); bz += .012 * h.amp * Math.sin(pp);
    q.nk = G_.nk; q.hd = .3 - (G_.nk - .75) * .5; q.tl = G_.tl; q.nk += G_.nod * h.amp * Math.sin(pp * (bf === 2 ? 1 : 1) + .5); q.tly = .18 * Math.sin(pp);
    q.nky = -h.turn * .18; bz += cl(-h.turn * .05 * (v / 5 + .3), -.12, .12); pz = h.turn * .03;
  } else if (!a || (a.k !== 'fall' && a.k !== 'rear')) {
    /* reposo: respiración, cola, orejas, pata de descanso */
    const b = sin(h.t * 1.7) * .006; by += b; q.tly = sin(h.t * .9) * .22 + sin(h.t * 2.3) * .06; q.tl = .38 + sin(h.t * .6) * .05; q.nk = .75 + sin(h.t * .5) * .03; q.hd = .3 + sin(h.t * .8) * .04;
    h.cockT -= dt; if (h.cockT <= 0) { h.cockT = 7 + rnd() * 9; h.cock = h.cock === 2 ? 3 : 2; }
    const c = h.cock; up[c] += -.22; lo[c] += .3; by -= .015; bz += (c === 2 ? 1 : -1) * .012;
    h.earT -= dt; if (h.earT <= 0) { h.earT = 2 + rnd() * 5; h.earK = .6; } h.earK = Math.max(0, h.earK - dt * 2); q.ea = h.earK * sin(h.earK * 14) * .5 - .1;
    if (h.autoIdle && !a && h.want === 'idle') { h.aiT = (h.aiT || 5 + rnd() * 8) - dt; if (h.aiT <= 0) { h.aiT = 8 + rnd() * 12; const k = h.autoIdle[(rnd() * h.autoIdle.length) | 0]; h.play(k); } }
  }
  /* acciones */
  if (a) {
    a.t += dt; const u = cl(a.t / a.d, 0, 1), t = a.t;
    if (a.k === 'graze') { const k = ss(Math.min(u * 6, 1)) * (1 - ss((u - .88) * 8)); q.nk = lerp(.75, 2.6, k); q.hd = lerp(.3, .55, k); q.ea = -.15; by -= .03 * k; bx += .07 * k; q.nky = sin(t * .6) * .12 * k;
      const ch = sin(t * 5) * .06 * k; q.hd += ch; if (k > .8) { up[0] += -.35 * k; lo[0] += .1 * k; } }
    else if (a.k === 'drink') { const k = ss(Math.min(u * 5, 1)) * (1 - ss((u - .85) * 8)); q.nk = lerp(.75, 2.05, k); q.hd = lerp(.3, .5, k) + sin(t * 3) * .03 * k; bx += .05 * k; q.ea = .1 * k; }
    else if (a.k === 'neigh') { const k = sin(PI * u); q.nk = lerp(.75, .25, k); q.hd = lerp(.3, -.15, k) + sin(t * 25) * .04 * k; q.ea = -.7 * k; q.tl = .1; bx -= .06 * k; q.tly = sin(t * 8) * .3; }
    else if (a.k === 'stamp') { const k = Math.max(0, sin(t * 10)) * (u < .85 ? 1 : 0); up[0] += -.8 * k; lo[0] += 1.1 * k; q.hd = .45 + .1 * k; q.nk = .9; }
    else if (a.k === 'shake') { q.nk = .6 + sin(t * 30) * .08; q.hd = .3 + sin(t * 27) * .15; q.ea = sin(t * 33) * .5; q.nky = sin(t * 22) * .25; q.tly = sin(t * 12) * .4; }
    else if (a.k === 'rear') {
      const k = Math.sin(PI * ss(Math.min(u * 1.15, 1)));
      bx += -.95 * k; py = 1.0 * k * .12; q.nk = lerp(.75, .55, k); q.hd = lerp(.3, .55, k); q.ea = -.7 * k; q.tl = .4 - .5 * k;
      for (let i = 0; i < 2; i++) { up[i] += (-1.15 + (i ? .2 : 0)) * k + sin(t * 9 + i) * .15 * k; lo[i] += (1.7 - (i ? .3 : 0)) * k; }
      for (let i = 2; i < 4; i++) { up[i] += .95 * k * .85; lo[i] += -.1 * k; }
    }
    else if (a.k === 'brake') { const k = sin(PI * ss(Math.min(u * 1.1, 1))) * .9 + .1 * (1 - u);
      bx += -.1 * k; q.nk = .45; q.hd = .05; q.ea = -.5 * k; q.tl = -.2; for (let i = 0; i < 2; i++) { up[i] = -.55 * k; lo[i] = .05; } for (let i = 2; i < 4; i++) { up[i] = -.5 * k; lo[i] = .6 * k; } by -= .05 * k; }
    else if (a.k === 'fall') {
      fallen = true; const sd = a.side || 1, s1 = ss(t / .55), s2 = ss((t - .35) / 1.0);
      bx += .45 * s1 * (1 - s2); q.nk = lerp(.75, 1.2, s1); q.hd = .2 - .6 * s2; q.ea = -.8; q.tl = .3 - s2 * .3;
      for (let i = 0; i < 2; i++) { up[i] += -(.7 + .2 * i) * s1; lo[i] += 1.5 * s1 * (1 - .4 * s2); }
      for (let i = 2; i < 4; i++) { up[i] += (.2 + .3 * s2) * (i === 2 ? 1 : -.4); lo[i] += .4 * s2; }
      h.piv.rotation.z = sd * 1.52 * s2; h.piv.position.y = .36 * sin(s2 * 1.52); h.piv.position.x = sd * -1.3 * sin(s2 * 1.52) * -1; h.piv.position.x = 1.3 * sin(sd * 1.52 * s2) * 1;
      by += -.2 * s1 * (1 - s2); h.sh.visible = s2 < .8;
    }
    if (a.t >= a.d && a.k !== 'fall') h.act = null;
  }
  if (!fallen) { h.piv.rotation.z = lerp(h.piv.rotation.z, 0, Math.min(1, dt * 8)); h.piv.position.x = 0; h.piv.position.y = 0; }
  const k1 = Math.min(1, dt * (a && a.k === 'neigh' ? 14 : 7));
  p.nk += (q.nk - p.nk) * k1; p.hd += (q.hd - p.hd) * k1; p.ea += (q.ea - p.ea) * Math.min(1, dt * 12); p.tl += (q.tl - p.tl) * Math.min(1, dt * 5); p.tly += (q.tly - p.tly) * Math.min(1, dt * 8); p.nky += (q.nky - p.nky) * k1;
  h.neck.rotation.x = p.nk; h.neck.rotation.y = p.nky; h.head.rotation.x = p.hd; h.ears.rotation.x = p.ea; h.tail.rotation.x = p.tl; h.tail.rotation.y = p.tly;
  /* el cuerpo se inclina sobre los cascos traseros: pivote en z=-0.8 */
  h.piv.rotation.x = bx; h.body.position.y = 1.3 + by + py; h.body.rotation.z = bz; h.piv.rotation.y = pz;
  h.bobY = by; h.pitch = bx;
  for (let i = 0; i < 4; i++) {
    let u_ = rest[i][0] + up[i], l_ = rest[i][1] + lo[i];
    if (i >= 2) u_ -= bx * .85;           /* las patas traseras se mantienen verticales al encabritarse */
    legs[i][0].rotation.x = u_; legs[i][1].rotation.x = l_;
  }
  if (h.alive === false && h.rider) { }
  if (E.snd && v > .8 && h.gait !== 'idle' && h.amp > .5 && !h.mute) { E.snd.hoofTick && E.snd.hoofTick(h._k || (h._k = 'h' + M.horses.indexOf(h)), h.gait === 'gallop' || h.gait === 'canter' ? 'gallop' : h.gait, h.g.position.x, h.g.position.z, dt); }
  else if (E.snd && E.snd.hoofStop && h._k && v < .8) E.snd.hoofStop(h._k);
}
M.mkHorse = mkHorseE;

/* ---------------------------------------------------------------- jinete (congelado salvo brazos) */
const KITS = {
  reiter:         { coat: C.hecht, pants: C.carbon, hat: 'helm', hatC: C.casco, trim: C.burg, tab: C.burg, leather: C.cuero, puttee: 0x1a1410, glove: C.cuero, pack: false, scale: 1, rank: 0 },
  dragoner:       { coat: C.hecht, pants: C.carbon, hat: 'helm', hatC: C.casco, trim: C.ocre, tab: C.ocre, leather: C.cuero, puttee: 0x1a1410, glove: C.cuero, pack: false, scale: 1 },
  kav_aufklaerer: { coat: 0x56697a, pants: C.carbon, hat: 'cap', hatC: 0x3a4148, trim: C.ocre, tab: C.burg, leather: C.cuero, puttee: 0x1a1410, glove: C.cuero, pack: false, scale: 1 },
  schwere_reiter: { coat: 0x2e343c, pants: 0x20262c, hat: 'helm', hatC: 0x4a5058, trim: C.acero, tab: C.burg, leather: C.cuero2, puttee: 0x1a1410, glove: 0x20262c, pack: false, scale: 1, rank: 2 }
};
function kitFor(role) {
  let k = Object.assign({}, KITS[role] || KITS.reiter);
  try { const t = E.mod.tropas; if (t && typeof t.kit === 'function') { const o = t.kit(role === 'reiter' || KITS[role] ? role : 'reiter'); if (o && typeof o === 'object') { k = Object.assign(k, o); k.pack = false; k.scale = 1; M.tropasKit = true; } } } catch (e) { }
  return k;
}
const ARMS = { rein: [-.7, -.05, -.7, .05], sabre: [-2.5, -.25, -.7, .05], carbine: [-1.25, -.2, -1.5, .35], lance: [-1.5, -.15, -.8, .05], salute: [-2.3, -.1, -.7, .05], down: [-.2, -.1, -.2, .1] };
function mkRiderE(role, o) {
  o = o || {}; const u0 = mkSoldier(kitFor(role)), u = u0.userData, ch = u.ch, b = u.b;
  for (const c of u0.children) if (c.geometry === shG) c.visible = false;
  const aR = u.aR, aL = u.aL; ch.remove(aR); ch.remove(aL); b.remove(ch);
  const pose = (a, k, z) => { u.l1.rotation.set(a, 0, -z); u.l2.rotation.set(a, 0, z); u.k1.rotation.x = u.k2.rotation.x = k; };
  pose(-.55, .9, .45); const legsA = E.bake(u0, { flat: true }); pose(-.25, .55, .22); const legsB = E.bake(u0, { flat: true }); pose(0, 0, 0); const legsS = E.bake(u0, { flat: true });
  const torso = E.bake(ch, { flat: true }), arm = a => { a.rotation.set(0, 0, 0); a.children.forEach(c => { if (c.position && c.position.y < -.3) c.rotation.x = -.55; }); return E.bake(a, { flat: true }); };
  const bR = arm(aR), bL = arm(aL);
  const r = { g: new T.Group(), role, mode: 'seat', arm: 'rein', ak: 'rein', lean: new T.Group(), torso, bR, bL, legsA, legsB, legsS, w: {}, st: 'sit', t: 0, lv: 0, hy: 0, slash: 0, eject: null };
  r.g.add(legsA, legsB, legsS); legsB.visible = legsS.visible = false;
  r.lean.position.set(0, .8, 0); r.g.add(r.lean); torso.position.set(0, .15, 0); r.lean.add(torso); torso.add(bR); torso.add(bL);
  const hand = new T.Group(); hand.position.set(0, -.717, .22); hand.rotation.x = -.55; bR.add(hand); r.hand = hand;
  const sb = mkSabre(); sb.visible = false; hand.add(sb); r.w.sabre = sb;
  const cb = mkGun('carb'); cb.visible = false; hand.add(cb); r.w.carb = cb; cb.position.set(0, -.08, .02);
  if (role === 'schwere_reiter' || o.lance) { const q = PB(); pCyl(q, .03, .03, 3.2, 0x6a4a2a, 0, -.4, 0, 0, 0, 0, 6); pa(q, gCone(.05, .3, 6), C.acero, 0, -2.15, 0, PI); pBox(q, .02, .32, .22, C.burg, 0, -1.8, .13); const l = pbMesh(q, hand); l.visible = false; r.w.lance = l;
    const tip = new T.Mesh(new T.SphereGeometry(.07, 6, 5), new T.MeshBasicMaterial({ color: 0x7ab8ff })); tip.position.y = -2.35; l.add(tip); }
  r.setArm = k => { r.ak = k; for (const n in r.w) r.w[n].visible = false; if (k === 'sabre' || k === 'salute') r.w.sabre.visible = true; else if (k === 'carbine') r.w.carb.visible = true; else if (k === 'lance' && r.w.lance) r.w.lance.visible = true; };
  r.setMode = m => { r.mode = m; legsA.visible = m === 'seat' || m === 'post'; legsB.visible = m === 'stand'; legsS.visible = m === 'ground'; };
  r.strike = () => { r.slash = .001; };
  r.mount = (h, cb2) => { r.st = 'mounting'; r.t = 0; r.cb = cb2; r.hh = h; r.setMode('ground'); };
  r.dismount = (h, cb2) => { r.st = 'dismounting'; r.t = 0; r.cb = cb2; r.hh = h; r.setMode('ground'); };
  r.eject = h => { if (r.ej) return; const w = new T.Vector3(); r.g.getWorldPosition(w); const wy = h.g.rotation.y; h.body.remove(r.g); scene.add(r.g); r.g.position.copy(w); r.g.rotation.y = wy;
    r.ej = { vx: sin(wy) * 4 + (rnd() - .5) * 2, vz: cos(wy) * 4 + (rnd() - .5) * 2, vy: 4, t: 0, rx: 0 }; r.setMode('seat'); r.setArm('down'); };
  r.update = (dt, h) => riderUpd(r, dt, h);
  r.setArm('rein'); r.setMode('seat'); r.g.position.set(0, -.25, .05); M.riders.push(r); return r;
}
function riderUpd(r, dt, h) {
  const e = r.ej; if (e) { e.t += dt; e.vy -= 20 * dt; r.g.position.x += e.vx * dt; r.g.position.z += e.vz * dt; r.g.position.y = Math.max(.35, r.g.position.y + e.vy * dt); e.rx = Math.min(1.55, e.rx + dt * 5); r.g.rotation.x = e.rx; e.vx *= .985; e.vz *= .985; if (r.g.position.y <= .36) { e.vx *= .8; e.vz *= .8; } return; }
  r.t += dt; const g = h.gait, am = h.amp;
  let tm = 'seat', lean = 0, hy = 0, ty = 0, tz = 0; const pp = TAU * h.ph;
  const a = h.act;
  if (a && a.k === 'rear') { lean = .85; tm = 'seat'; }
  else if (a && a.k === 'brake') { lean = -.28; }
  else if (g === 'gallop' || g === 'canter') { tm = g === 'gallop' ? 'stand' : 'seat'; lean = g === 'gallop' ? .42 : .22; hy = g === 'gallop' ? .14 : .03; ty = sin(pp + 1.2) * .035 * am; }
  else if (g === 'trot') { tm = 'post'; lean = .12; hy = .06 + .06 * sin(pp * 2 + .8) * am; }
  else if (g === 'walk') { lean = .03; ty = sin(pp * 2) * .015; tz = sin(pp) * .035; }
  tz += cl(-h.turn * .06, -.12, .12);
  if (r.st === 'sit') { r.setMode(tm); r.lv += (lean - r.lv) * Math.min(1, dt * 7); r.hy += (hy - r.hy) * Math.min(1, dt * 8); r.lean.rotation.x = r.lv; r.lean.rotation.z = tz; r.g.position.set(0, -.25 + r.hy + ty * .5, .05 + (tm === 'stand' ? .03 : 0)); }
  else if (r.st === 'mounting' || r.st === 'dismounting' || r.st === 'wait') {
    if (r.st === 'wait') r.t = 0; const d = 1.15, u = cl(r.t / d, 0, 1), k = r.st === 'dismounting' ? 1 - u : u, e1 = ss(k);
    r.g.position.set(.95 * (1 - e1), -1.3 + 1.05 * e1 + .35 * sin(PI * e1), .05 * e1 - .3 * (1 - e1)); r.lean.rotation.x = .25 * sin(PI * e1); r.lean.rotation.z = -.2 * (1 - e1); r.setMode(k < .55 ? 'ground' : 'seat'); r.g.rotation.y = (1 - e1) * -1.2 * (r.st === 'mounting' ? 1 : 1);
    if (r.t >= d) { const m = r.st === 'mounting'; r.st = 'sit'; r.g.rotation.y = 0; r.setMode(m ? 'seat' : 'ground'); if (!m) { r.g.position.set(.95, -1.3, -.3); } if (r.cb) { const c = r.cb; r.cb = null; c(); } }
  }
  /* brazos */
  let tgt = ARMS[r.ak] || ARMS.rein, rx = tgt[0], rz = tgt[1];
  if (r.slash > 0) { r.slash += dt * 3.2; const s = r.slash; if (s > 1) r.slash = 0; else { rx = s < .35 ? lerp(-2.5, -.9, ss(s / .35)) : lerp(-.9, -2.5, ss((s - .35) / .65)); rz = -.1; } }
  if (r.ak === 'rein' && g !== 'idle') { rx += sin(pp * (g === 'walk' ? 2 : 1)) * .05; }
  r.bR.rotation.set(rx, 0, rz); r.bL.rotation.set(tgt[2], 0, tgt[3]);
}
M.mkRider = mkRiderE;
M.rider = (role, o) => mkRiderE(role, o);
/* acopla un jinete a un caballo (montado de inmediato) */
function seat(h, r) { h.rider = r; h.body.add(r.g); r.g.position.set(0, -.25, .05); r.st = 'sit'; return r; }
M.seat = seat;

/* ---------------------------------------------------------------- caminos (polilíneas suavizadas, longitud de arco) */
function mkPath(pts, closed, step) {
  step = step || 1; let P_ = pts.map(p => p.slice());
  for (let k = 0; k < 3; k++) { const n = []; const L = P_.length; for (let i = 0; i < (closed ? L : L - 1); i++) { const a = P_[i], b = P_[(i + 1) % L]; if (!closed && i === 0) n.push(a); n.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); if (!closed && i === L - 2) n.push(b); } P_ = n; }
  const o = [P_[0]]; let acc = 0; const sg = []; const L = P_.length, N = closed ? L : L - 1;
  const cum = [0]; for (let i = 0; i < N; i++) { const a = P_[i], b = P_[(i + 1) % L]; cum.push(cum[i] + HY(b[0] - a[0], b[1] - a[1])); }
  const len = cum[N], n = Math.max(2, Math.ceil(len / step)), S = [];
  let j = 0; for (let i = 0; i <= n; i++) { const s = Math.min(len, i * len / n); while (j < N - 1 && cum[j + 1] < s) j++; const a = P_[j], b = P_[(j + 1) % L], t = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]); S.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); }
  return { pts: S, len, closed, step: len / n, at(s, out) { const N2 = S.length - 1; if (closed) s = ((s % len) + len) % len; else s = cl(s, 0, len); const f = s / len * N2, i = Math.min(N2 - 1, f | 0), t = f - i, a = S[i], b = S[i + 1]; out.x = lerp(a[0], b[0], t); out.z = lerp(a[1], b[1], t); out.h = Math.atan2(b[0] - a[0], b[1] - a[1]); return out; } };
}
M.mkPath = mkPath;

/* ---------------------------------------------------------------- muñecos de práctica */
function mkDummy(x, z) {
  const g = new T.Group(), q = PB(), st = 0xb8a060;
  pCyl(q, .06, .07, 1.9, 0x5a4026, 0, .95, 0, 0, 0, 0, 6); pBox(q, .9, .08, .08, 0x5a4026, 0, 1.45, 0); pCyl(q, .22, .2, .7, st, 0, 1.3, 0, 0, 0, 0, 8); pa(q, gSph(.17, 7, 6), 0xa89a68, 0, 1.82, 0);
  pBox(q, .46, .08, .46, C.burg, 0, 1.55, 0); pBox(q, .16, .5, .1, st, .5, 1.3, 0); pBox(q, .16, .5, .1, st, -.5, 1.3, 0); pBox(q, .5, .1, .5, 0x4a3a28, 0, .05, 0);
  const m = pbMesh(q, g, VCM); g.position.set(x, 0, z); scene.add(g);
  const d = { g, x, z, sw: 0, ph: 0, up: 1, hits: 0, set(u) { d.want = u; }, want: 1 };
  d.hit = () => { d.sw = 1; d.hits++; if (typeof burst === 'function') burst(x, 1.3, z, 0xd8c070, 12, .5, 4); if (typeof snd === 'function') try { snd(240, .08, 'triangle', .04); } catch (e) { } };
  M.dummies.push(d); return d;
}
function dummyUpd(d, dt) {
  d.up += (d.want - d.up) * Math.min(1, dt * 3); d.ph += dt * 14; d.sw = Math.max(0, d.sw - dt * .9);
  d.g.rotation.z = (1 - d.up) * -1.45 + d.sw * .55 * Math.sin(d.ph) * (d.sw); d.g.rotation.x = d.sw * .12 * Math.cos(d.ph);
  d.g.position.y = (1 - d.up) * .12;
}

/* ---------------------------------------------------------------- sección de caballería (picadero) */
const PIC = { cx: X - 130, cz: -12 };
const OV = { cx: PIC.cx - 4, cz: PIC.cz, rx: 9, rz: 9, ex: PIC.cx - 9.5 + 0 };
function ovalPts(a0, loops) { const o = []; const n = Math.ceil(loops * 20); for (let i = 0; i <= n; i++) { const a = a0 + i / 20 * TAU; o.push([OV.cx + cos(a) * OV.rx, OV.cz + sin(a) * OV.rz]); } return o; }
function gaitFor(v) { return v < .25 ? 'idle' : v < 3.4 ? 'walk' : v < 5.9 ? 'trot' : v < 7.7 ? 'canter' : 'gallop'; }
function mkAgent(role, coat, x, z, hd, o) {
  const h = mkHorseE(coat, Object.assign({ blaze: rnd() < .4, socks: rnd() < .4 }, o)), r = mkRiderE(role, o); seat(h, r); scene.add(h.g);
  h.g.position.set(x, 0, z); h.g.rotation.y = hd; r.setArm('rein'); h.autoIdle = null;
  return { h, r, x, z, hd, v: 0, vt: 0, acc: 3, dec: 6, path: null, s: 0, delay: 0, done: true, role, hitD: null, tr: 0 };
}
function agStep(a, dt) {
  const h = a.h; let turn = 0;
  let vt = a.vt; if (a.delay > 0) { a.delay -= dt; vt = 0; }
  const dv = vt - a.v; a.v += cl(dv, -a.dec * dt, a.acc * dt); if (a.v < .02 && vt === 0) a.v = 0;
  if (a.path && !a.done) {
    a.s += a.v * dt; const o = a.o || (a.o = { x: 0, z: 0, h: 0 }); a.path.at(a.s, o);
    if (a.s >= a.path.len - .01 && !a.path.closed) { a.done = true; a.v = 0; a.vt = 0; }
    const d = angd(o.h, a.hd); turn = d / Math.max(dt, 1e-3) * Math.min(1, dt * 6); a.hd += d * Math.min(1, dt * 6); a.x = o.x; a.z = o.z;
  } else if (a.fh != null && Math.abs(angd(a.fh, a.hd)) > .03) { const d = angd(a.fh, a.hd), st = cl(d, -1.5 * dt, 1.5 * dt); a.hd += st; turn = st / dt; }
  else if (a.fh != null) a.fh = null;
  const stepTurn = Math.abs(turn) > .4 && a.v < .3;
  h.want = stepTurn ? 'walk' : gaitFor(a.v);
  h.g.position.x = a.x; h.g.position.z = a.z; h.g.rotation.y = a.hd;
  h.update(dt, stepTurn ? 1.2 : a.v, turn); if (h.rider) h.rider.update(dt, h);
}
function mkSquad(n, role0) {
  n = cl(n | 0 || 4, 1, 6);
  const roles = ['reiter', 'reiter', 'dragoner', 'kav_aufklaerer', 'reiter', 'schwere_reiter'], coats = ['bay', 'dark', 'grey', 'chestnut', 'black', 'roan'], ag = [];
  for (let i = 0; i < n; i++) {
    const a = -i * .6, x = OV.cx + cos(a) * OV.rx, z = OV.cz + sin(a) * OV.rz, hd = Math.atan2(-sin(a) * OV.rx, cos(a) * OV.rz);
    const A_ = mkAgent(i === 0 && role0 ? role0 : roles[i], coats[i % 6], x, z, hd, { name: 'Reitpferd ' + (i + 1) }); A_.i = i; A_.r.st = 'wait'; A_.r.setMode('ground'); ag.push(A_);
  }
  const S = { n, ag, st: 'idle', t: 0, on: null, auto: true, dum: [], lanes: [], run: false, cycles: 0, strikes: 0, vis: true };
  const dz = 24 / n; for (let i = 0; i < n; i++) { const lz = PIC.cz - (n - 1) * dz / 2 + i * dz; S.lanes.push(lz); const d = mkDummy(X - 120.5, lz + 1.4); d.want = 0; d.up = 0; S.dum.push(d); }
  S.go = st => { S.st = st; S.t = 0; };
  S.startLap = () => {
    S.go('lap');
    for (const a of ag) { const ang = Math.atan2((a.z - OV.cz) / OV.rz, (a.x - OV.cx) / OV.rx); a.path = mkPath([[a.x, a.z]].concat(ovalPts(ang + .12, 2.2)), false, 1.2); a.s = 0; a.done = false; a.delay = a.st0 ? a.i * 1.3 : a.i * 1.3; a.vt = 2.2; a.acc = 2.4; a.dec = 6; a.r.setArm('rein'); }
  };
  M.squads.push(S); return S;
}
function emit(S, k, a) { try { S.on && S.on(k, a, S); } catch (e) { E.err.n++; E.err.last = 'caballos.on: ' + e.message; } E.emit && 0; }
function squadUpd(S, dt) {
  S.t += dt; const ag = S.ag, px = P.g.position.x, pz = P.g.position.z;
  const near = HY(px - PIC.cx, pz - PIC.cz) < 60;
  const setPath = (a, pts, vt, acc) => { a.path = mkPath(pts, false, 1.2); a.s = 0; a.done = false; a.vt = vt; a.acc = acc || 3; };
  if (S.st === 'idle') { if (!S.run) { for (const a of ag) agStep(a, dt); return; } S.go('mount'); for (const a of ag) a.md = null; }
  if (S.st === 'mount') {
    for (const a of ag) { if (a.r.st === 'wait') { a.md = (a.md == null ? a.i * .6 : a.md) - dt; if (a.md <= 0) { a.r.mount(a.h, null); } } }
    if (ag.every(a => a.r.st === 'sit')) { S.cycles++; emit(S, 'start'); S.startLap(); }
  }
  if (S.st === 'lap') {
    let alld = true; for (const a of ag) { if (a.delay <= 0 && !a.done) { a.vt = S.t < 4 ? 2.2 : 4.8; } if (!a.done) alld = false; }
    if (alld) { S.go('stage'); for (const a of ag) { setPath(a, [[a.x, a.z], [a.x - cos(a.hd) * 0 + sin(a.hd) * 2, a.z + cos(a.hd) * 2], [OV.cx - 8, S.lanes[a.i]], [X - 144.5, S.lanes[a.i]], [X - 143, S.lanes[a.i]]], 2.6, 2.5); a.delay = a.i * .4; } }
  } else if (S.st === 'stage') {
    let alld = true; for (const a of ag) { if (!a.done) { alld = false; a.vt = a.s > a.path.len - 4 ? 1.2 : 2.8; } else a.fh = PI / 2; }
    if (alld && ag.every(a => a.fh == null || Math.abs(angd(PI / 2, a.hd)) < .06)) { S.go('hold'); }
  } else if (S.st === 'hold') {
    for (const a of ag) { a.fh = PI / 2; a.h.want = 'idle'; if (S.t < .1 && a.h.rider) a.r.setArm('sabre'); }
    if (S.t < dt * 2) { for (const d of S.dum) d.want = 1; emit(S, 'hold'); }
    if (S.t > 1.6 && !S.ann) { S.ann = 1; if (near) { try { talk([['Rittmeister Varga', '¡Escuadrón, en línea! ¡Carga!']]); } catch (e) { } } sn('charge', PIC.cx, PIC.cz); emit(S, 'announce'); }
    if (S.t > 3.2) { S.ann = 0; S.go('charge'); S.strikes = 0; for (const a of ag) { setPath(a, [[X - 143, S.lanes[a.i]], [X - 133, S.lanes[a.i]], [X - 116.5, S.lanes[a.i]]], 8.2, 3.6); a.delay = a.i * .12; a.hitD = null; a.h.play('stamp'); a.h.act = null; } emit(S, 'charge'); }
  } else if (S.st === 'charge') {
    let alld = true;
    for (const a of ag) {
      if (a.delay > 0) { alld = false; continue; }
      const dm = S.dum[a.i];
      if (a.x > X - 134 && a.r.ak !== 'sabre') a.r.setArm('sabre');
      if (!a.hitD && a.x > dm.x - 1.4) { a.hitD = 1; a.r.strike(); dm.hit(); S.strikes++; emit(S, 'strike', a.i); }
      if (a.hitD && a.vt > 0) { a.vt = 0; a.dec = 6.5; a.h.play('brake'); }
      if (a.hitD && a.v < .05) a.done = true;
      if (!a.done) alld = false;
    }
    if (alld && ag.every(a => a.v < .1)) { S.go('turn'); for (const a of ag) { a.fh = -PI / 2; a.r.setArm('rein'); } for (const d of S.dum) d.want = 0; }
  } else if (S.st === 'turn') {
    if (S.t > .5 && ag.every(a => a.fh == null)) { S.go('return'); for (const a of ag) { const t0 = [a.x, a.z]; setPath(a, [t0, [OV.cx + OV.rx + 1, a.z + (a.z < PIC.cz ? 1.5 : -1.5)], [OV.cx + OV.rx, OV.cz], ...ovalPts(0, 1.0).slice(0, 0), [OV.cx + OV.rx - .1, OV.cz + .1]], 3.2, 2.2); a.delay = a.i * 1.4; a.dec = 6; } }
  } else if (S.st === 'return') {
    let alld = true; for (const a of ag) { if (!a.done) { alld = false; a.vt = a.delay > 0 ? 0 : (a.s < 3 ? 2.2 : 4.4); } }
    if (alld) { S.startLap(); }
  }
  for (const a of ag) agStep(a, dt);
}
/* ---------------------------------------------------------------- establo original transitable (v50.13)
   build11 lo dejaba como pared de 18 m + techo con una caja de colisión de 7x18 (no se podía entrar). Se quita la pared y la caja, se
   levanta una pared este con puerta de dos hojas (USAR), pared de fondo, pesebres y heno adentro. */
const STB = { door: null, open: false, ob: [] };
function buildStableShell() {
  const x0 = X - 97, zc = -10; let w = null; scene.updateMatrixWorld(true);
  for (const o of scene.children) { if (!o.isMesh || !o.geometry) continue; const b = new T.Box3().setFromObject(o), c = b.getCenter(new T.Vector3()), sz = b.getSize(new T.Vector3()); if (Math.abs(c.x - x0) < .3 && Math.abs(c.z - zc) < .6 && sz.z > 17 && sz.z < 19 && sz.x < .5) { w = o; break; } }
  if (!w) return false; scene.remove(w);
  for (let i = obstB.length - 1; i >= 0; i--) { const o = obstB[i]; if (Math.abs(o.x - (X - 100)) < .6 && Math.abs(o.z - zc) < .6 && o.hd > 8 && o.hw > 3) obstB.splice(i, 1); }
  const q = PB(), WD = 0x6a4228, g = new T.Group();
  for (const [zz, hd] of [[-15.2, 3.8], [-4.8, 3.8]]) { pBox(q, .3, 2.6, hd * 2, WD, 0, 1.3, zz); obstB.push({ x: x0, z: zz, hw: .2, hd, h: 2.6 }); }
  pBox(q, .3, .7, 2.6, WD, 0, 2.25, zc); pBox(q, .3, 2.6, 18, WD, -14.2, 1.3, zc); obstB.push({ x: x0 - 14.2, z: zc, hw: .2, hd: 9, h: 2.6 });
  for (let i = 0; i < 6; i++) { const z = -17.5 + i * 3.1; pBox(q, .7, .5, 2.2, 0x5a4026, -13.2, .25, z); pBox(q, .6, .06, 2.0, 0xb8a050, -13.2, .52, z); obstB.push({ x: x0 - 13.2, z, hw: .4, hd: 1.15, h: .5 }); pBox(q, .08, 1.0, .08, 0x4a3020, -12.6, .5, z + 1.55); }
  const m = pbMesh(q, g, VCV); g.position.set(x0 - 0, 0, 0); g.position.x = X - X + x0; scene.add(g);
  /* hojas de la puerta (pivotes en los postes) */
  const mk = s => { const p = new T.Group(), qq = PB(); pBox(qq, .12, 2.1, .85, 0x7a5030, 0, 1.05, s * .43); pBox(qq, .14, .08, .85, 0x2a2a28, 0, 1.6, s * .43); pbMesh(qq, p, VCV); p.position.set(x0, 0, zc + s * .86); scene.add(p); return p; };
  STB.door = [mk(-1), mk(1)]; STB.ob = [{ x: x0, z: zc - .45, hw: .12, hd: .45, h: 2.1 }, { x: x0, z: zc + .45, hw: .12, hd: .45, h: 2.1 }]; for (const o of STB.ob) obstB.push(o);
  return true;
}
function stableDoor(open) {
  if (!STB.door || STB.open === open) return; STB.open = open;
  STB.door[0].rotation.y = open ? -1.55 : 0; STB.door[1].rotation.y = open ? 1.55 : 0;
  for (const o of STB.ob) { const i = obstB.indexOf(o); if (open && i >= 0) obstB.splice(i, 1); else if (!open && i < 0) obstB.push(o); }
  try { sn('neigh', X - 97, -10, .3); } catch (e) { }
}
{ const _w = works11; works11 = function () { const W = _w.apply(this, arguments); if (lv11() && STB.door && typeof L9 !== 'undefined' && !L9.cine) W.push({ x: X - 97, z: -10, r: 3.2, dur: .4, lbl: STB.open ? 'Cerrar la puerta del establo' : 'Abrir la puerta del establo', fn: () => stableDoor(!STB.open) }); return W; }; }
E.sub('reset', () => { STB.door = null; STB.open = false; STB.ob = []; });
/* ---------------------------------------------------------------- caballos del Reiterhof (establos + bebedero) */
function buildStable() {
  /* oculta los mkHorse9 originales de build11 (se reemplazan por los nuevos) */
  try { if (L11.horse) { scene.remove(L11.horse.g); L11.horse.g.visible = false; L11.horse = null; } for (const c of [...scene.children]) if (c.isGroup && Math.abs(c.position.x - (X - 98)) < .1 && (Math.abs(c.position.z + 24) < .1 || Math.abs(c.position.z + 28) < .1) && Math.abs(c.rotation.y - 1.5708) < .01) { scene.remove(c); } } catch (e) { }
  const sp = [['bay', X - 100, -22, 0, ['graze', 'stamp', 'shake', 'neigh']], ['dark', X - 98.2, -26, 1.5708, ['drink', 'drink', 'shake', 'stamp']], ['grey', X - 98.2, -30, 1.5708, ['graze', 'neigh', 'shake']]];
  try { buildStableShell(); } catch (e) { E.err.n++; E.err.last = 'establo: ' + e.message; }
  M.stable = sp.map(([c, x, z, ry, ai], i) => { const h = mkHorseE(c, { name: 'Stallpferd ' + (i + 1), blaze: i === 1, socks: i === 0 }); h.g.position.set(x, 0, z); h.g.rotation.y = ry; scene.add(h.g); h.autoIdle = ai; h.mountable = true; h.ob = { x, z, r: .95 }; obst.push(h.ob); h.aiT = 2 + i * 2.5; return h; });
  { const q = PB(); pBox(q, .6, .5, 2.4, 0x5a4026, 0, .25, 0); pBox(q, .5, .04, 2.2, 0x3a5a6a, 0, .46, 0); pBox(q, .08, .6, .08, 0x4a3020, .26, .3, 1.1); pBox(q, .08, .6, .08, 0x4a3020, -.26, .3, 1.1); pBox(q, .08, .6, .08, 0x4a3020, .26, .3, -1.1); pBox(q, .08, .6, .08, 0x4a3020, -.26, .3, -1.1); const m = pbMesh(q, null, VCM); m.position.set(X - 95.7, 0, -26); scene.add(m); obst.push({ x: X - 95.7, z: -26, r: .8 }); M.trough = m; }
  /* heno suelto junto al bebedero */
  { const q = PB(); for (let i = 0; i < 6; i++) pBox(q, .5, .25, .4, 0xb8a050, rnd() * .8, .12, rnd() * 3 - 1.5, 0, rnd(), 0); const m = pbMesh(q, null, VCM); m.position.set(X - 94.4, 0, -29.6); scene.add(m); }
}

/* ---------------------------------------------------------------- montura del jugador */
const PM = { h: null, s: 0, hd: 0, hold: 0, t: 0, mounting: 0, slashT: 0, tipT: 0 };
M.player = null;
function inputVec() {
  const k = typeof keys !== 'undefined' ? keys : {}; let mf = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), mr = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), mag = HY(mf, mr), run = !!k.ShiftLeft, tch = false;
  if (typeof tmOn !== 'undefined' && tmOn && typeof tm !== 'undefined') { mf = -tm.y; mr = tm.x; mag = HY(mf, mr); run = mag > .92; tch = true; }
  return { mf, mr, mag: Math.min(1, mag), run, tch };
}
M.mount = h => {
  h = h || M.nearest(); if (!h || !lv11() || P.veh || !h.alive) return false;
  P.pr = false; try { coverExit(); } catch (e) { } P.cover = null; P.mg = false;
  P.veh = { kind: 'horse', h }; PM.h = h; PM.s = 0; PM.hd = h.g.rotation.y; PM.hold = 0; PM.mounting = 1; PM.t = 0; PM.p0 = P.g.position.clone(); M.player = h;
  h.want = 'idle'; h.act = null; h.autoIdle = null; if (h.ob) { const i = obst.indexOf(h.ob); if (i >= 0) obst.splice(i, 1); }
  sn('neigh', h.g.position.x, h.g.position.z, .5); if (typeof say === 'function') say('Montaste. Joystick: paso, trote, galope. USAR para desmontar. FUEGO: sablazo.', 3.5);
  E.emit('mount', h); return true;
};
M.dismount = () => {
  const v = P.veh; if (!v || v.kind !== 'horse') return false; const h = v.h; P.veh = null; PM.h = null; PM.mounting = 0; h.want = 'idle'; h.mute = false;
  const lx = cos(h.g.rotation.y), lz = -sin(h.g.rotation.y); P.g.position.set(h.g.position.x + lx * 1.7, 0, h.g.position.z + lz * 1.7); P.g.rotation.x = 0; P.mvx = P.mvz = 0; P.vy = 0;
  if (h.ob) { h.ob.x = h.g.position.x; h.ob.z = h.g.position.z; obst.push(h.ob); } else { h.ob = { x: h.g.position.x, z: h.g.position.z, r: .95 }; obst.push(h.ob); }
  if (E.snd && E.snd.hoofStop && h._k) E.snd.hoofStop(h._k); h.autoIdle = ['graze', 'shake', 'stamp']; try { $e('pr').textContent = ''; } catch (e) { } E.emit('dismount', h); return true;
};
M.nearest = (r) => { let b = null, bd = r || 3.4; const p = P.g.position; for (const h of M.horses) { if (!h.mountable || !h.alive || h.g.visible === false) continue; const d = HY(h.g.position.x - p.x, h.g.position.z - p.z); if (d < bd) { bd = d; b = h; } } return b; };
function playerSlash() {
  const h = PM.h; if (!h || PM.slashT > 0) return; PM.slashT = .55; if (typeof burst === 'function') { const f = h.g.rotation.y; burst(h.g.position.x + sin(f) * 1.8 + cos(f) * -1.2, 2.2, h.g.position.z + cos(f) * 1.8 - sin(f) * -1.2, 0xdfe4ea, 4, .3, 3); }
  try { if (typeof snd === 'function') snd(900, .08, 'sawtooth', .03); } catch (e) { }
  const f = h.g.rotation.y, fx = sin(f), fz = cos(f);
  for (const d of M.dummies) { const dx = d.g.position.x - h.g.position.x, dz = d.g.position.z - h.g.position.z, dd = HY(dx, dz); if (dd < 3.6 && dd > .1 && (dx * fx + dz * fz) / dd > .2 && d.up > .5) d.hit(); }
}
function ridden(dt) {
  const h = PM.h; if (!h) return; const I = inputVec(); PM.slashT = Math.max(0, PM.slashT - dt);
  const f = -sin(yaw), g = -cos(yaw), rx = cos(yaw), rz = -sin(yaw);
  if (PM.mounting) {
    PM.t += dt; const u = ss(PM.t / 1.0), w = h.saddleW(new T.Vector3()); h.update(dt, 0, 0);
    const lx = cos(h.g.rotation.y) * 1.2, lz = -sin(h.g.rotation.y) * 1.2;
    P.g.position.set(lerp(PM.p0.x, w.x, u), lerp(PM.p0.y, w.y - .75, u) + sin(PI * u) * .35, lerp(PM.p0.z, w.z, u)); P.mvx = P.mvz = 0; P.vy = 0;
    if (PM.t >= 1) PM.mounting = 0; poseCam(h); return;
  }
  let want = I.mag > .12, dx = f * I.mf + rx * I.mr, dz = g * I.mf + rz * I.mr; const dl = HY(dx, dz); if (dl > 0) { dx /= dl; dz /= dl; }
  let vt = 0, brake = false; PM.hold = want ? PM.hold + dt : 0;
  if (want) { if (I.tch) vt = I.mag < .4 ? 2.2 : I.mag < .92 ? 5 : 9; else vt = I.run ? 9 : PM.hold < .9 ? 2.2 : 5; }
  const dh = want ? angd(Math.atan2(dx, dz), PM.hd) : 0;
  if (want && PM.s > 3 && Math.abs(dh) > 2.4) { vt = 0; brake = true; }
  const turnMax = PM.s < .5 ? 1.9 : 3.2 / (1 + PM.s * .3); const st = cl(dh, -turnMax * dt, turnMax * dt); PM.hd += want && !brake ? st : 0;
  if (want && Math.abs(dh) > 1.0 && PM.s > 1) vt = Math.min(vt, 2.2);
  if (want && PM.s < .4 && Math.abs(dh) > .6) vt = 0;     /* gira en el lugar antes de arrancar */
  if (vt === 0 && PM.s > 3 && !h.act) h.play('brake');
  PM.s += cl(vt - PM.s, -(brake ? 9 : 6) * dt, 2.8 * dt); if (PM.s < .05 && vt === 0) PM.s = 0;
  const p = h.g.position, ox = p.x, oz = p.z; p.x += sin(PM.hd) * PM.s * dt; p.z += cos(PM.hd) * PM.s * dt; try { resolve(p, 1.05); } catch (e) { }
  const mv = HY(p.x - ox, p.z - oz) / dt; if (PM.s > 2 && mv < PM.s * .4) PM.s *= .5;
  const turning = want && PM.s < .5 && Math.abs(dh) > .15;
  h.want = turning ? 'walk' : gaitFor(PM.s); h.g.rotation.y = PM.hd; h.mute = false; h.update(dt, turning ? 1.2 : PM.s, st / Math.max(dt, 1e-3));
  const w = h.saddleW(new T.Vector3()); P.g.position.set(p.x, w.y - .75, p.z); P.mvx = sin(PM.hd) * PM.s; P.mvz = cos(PM.hd) * PM.s; P.vy = 0; P.gnd = true; P.g.rotation.y = PM.hd; P.face = PM.hd;
  if (typeof fovKick !== 'undefined' && PM.s > 7) fovKick = Math.max(fovKick, 3);
  poseCam(h);
  const el = $e('pr'); if (el) el.textContent = '[E / USAR] Desmontar'; const am = $e('ammo'); if (am) am.textContent = 'CABALLO · ' + ({ idle: 'QUIETO', walk: 'PASO', trot: 'TROTE', canter: 'GALOPE CORTO', gallop: 'GALOPE' })[h.gait] + ' · ' + PM.s.toFixed(1) + ' m/s · FUEGO: sablazo';
}
function poseCam(h) {
  if (typeof fpv !== 'undefined' && fpv && !L9.cine) { const p = h.g.position, f = -sin(yaw), g = -cos(yaw), cp = cos(pitch); cam.position.set(p.x + sin(PM.hd) * .15, 2.45 + h.bobY * .8, p.z + cos(PM.hd) * .15); cam.lookAt(cam.position.x + f * cp, cam.position.y - sin(pitch), cam.position.z + g * cp); }
}
{
  const _vu = vehUpd11; vehUpd11 = function (dt) { if (P.veh && P.veh.kind === 'horse') return; _vu(dt); };
  const _ve = vehExit11; vehExit11 = function () { if (P.veh && P.veh.kind === 'horse') { M.dismount(); return; } return _ve.apply(this, arguments); };
  const _in = interact; interact = function () { if (lv11() && playing && !L9.cine && P.veh && P.veh.kind === 'horse') { if (!PM.mounting) M.dismount(); return; } return _in.apply(this, arguments); };
  const _fi = fire; fire = function () { if (lv11() && playing && P.veh && P.veh.kind === 'horse') { if (!PM.mounting) playerSlash(); return; } return _fi.apply(this, arguments); };
  const _w = works11; works11 = function () {
    const W = _w();
    if (lv11() && !P.veh && !L9.cine && M.allow !== false && (!E.cur || E.cur.id === 'reiter' || M.allowAny)) { const h = M.nearest(3.6); if (h) W.push({ x: h.g.position.x, z: h.g.position.z, r: 3.6, dur: .5, lbl: 'Montar el caballo', fn: () => M.mount(h) }); }
    return W;
  };
}

/* ---------------------------------------------------------------- draco de práctica (alas articuladas, balizas, daño por zonas) */
const POST = () => [X - 132, -92];
function tri(q, s, xb, xa, zc, hw, col, y) { const L = Math.abs(xa - xb), sz = L / 1.5; pa(q, gCyl(1, 1, .03, 3), col, s * (xb + .5 * sz * (xa > xb ? 1 : -1)), y || 0, zc, 0, s * PI / 2, 0, hw / .866, 1, sz, 0.03); }
function mkDracoP() {
  const cA = 0x6a6a56, cB = 0x2a2a20, mem = 0x4a4038, bone = 0x8a7a5a, edge = C.burg;
  const D = mkDraco10('rastreo', cA, cB); scene.remove(D.g);
  const root = new T.Group(); root.add(D.g); scene.add(root);
  const W = [], bc = [], bm = new T.MeshBasicMaterial({ color: 0xff7a20 });
  for (const s of [-1, 1]) {
    const sh = new T.Group(); sh.position.set(s * .7, .62, .75); D.bd.add(sh);
    { const q = PB(); pCyl(q, .12, .08, 1.7, bone, s * .85, 0, 0, 0, 0, PI / 2, 6); tri(q, s, 0, 1.7, -.8, 1.0, mem); pBox(q, 1.6, .035, .05, edge, s * .85, .02, -1.65, 0, 0, 0); pbMesh(q, sh, VCM); }
    const el = new T.Group(); el.position.set(s * 1.7, 0, 0); sh.add(el);
    { const q = PB(); pCyl(q, .08, .06, 1.6, bone, s * .8, 0, 0, 0, 0, PI / 2, 6); tri(q, s, 0, 1.6, -.9, .95, shade(mem, 1.1)); pbMesh(q, el, VCM); }
    const wr = new T.Group(); wr.position.set(s * 1.6, 0, 0); el.add(wr);
    { const q = PB(); for (const a of [-.42, 0, .42]) pCyl(q, .04, .02, 1.9 - Math.abs(a) * .6, bone, s * .9 * Math.cos(a), 0, -.9 * Math.sin(a) * 1, 0, s * a, PI / 2, 5);
      tri(q, s, 0, 1.7, -.4, .45, mem, -.01); tri(q, s, 0, 1.4, -1.05, .5, shade(mem, .9), -.01); pBox(q, .9, .03, .04, edge, s * 1.3, 0, -1.2, 0, s * .5, 0); pbMesh(q, wr, VCM); }
    const bk = new T.Mesh(new T.SphereGeometry(.12, 6, 5), bm); bk.position.set(s * 1.85, .05, -.5); wr.add(bk); bc.push(bk);
    W.push({ sh, el, wr, s, hp: 150, max: 150 });
  }
  const bn = new T.Mesh(new T.SphereGeometry(.11, 6, 5), bm); bn.position.set(0, .3, .9); D.head.add(bn); bc.push(bn);
  /* patas recogidas en vuelo: se ocultan las inferiores */
  for (const l of D.legs) l[1].visible = false;
  return { D, root, W, bc, neckN: D.neck, headN: D.head, bodyN: D.bd, bm };
}
const _v = new T.Vector3();
M.mkDracoP = mkDracoP;
M.draco = null;
function dirName(dx, dz) { const a = Math.atan2(dx, -dz) * 180 / PI; return a > -45 && a <= 45 ? 'norte' : a > 45 && a <= 135 ? 'este' : a < -45 && a >= -135 ? 'oeste' : 'sur'; }
function catmull(pts, n) { const o = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1, 2].map(c => .5 * ((2 * p1[c]) + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3))); } } o.push(pts[pts.length - 1].slice()); return o; }
M.practiceDraco = function (o) {
  o = o || {}; if (M.draco && !o.fresh) { Object.assign(M.draco.opt, o); if (o.auto != null) M.draco.auto = o.auto; if (o.start) M.draco.begin(o.passes); return M.draco; }
  const A = mkDracoP(), d = { A, opt: o, st: 'away', t: 0, pass: 0, hits: 0, passHits: 0, kills: 0, falls: 0, auto: o.auto !== false, gap: o.gap != null ? o.gap : 8, maxPass: o.passes || 0, ann: false, flap: 0, fp: 0, wd: [0, 0], roll: 0, pitch: 0, hdg: 0, v: 38, s: 0, path: null, post: o.post || POST(), onHit: o.hits || null, on: o.on || null, zones: [], smokeT: 0, near: false, cd: 6 };
  A.root.visible = false;
  const zone = (name, node, r, hp, fn) => { const z = { name, node, r, hp, max: hp, x: 0, y: 0, z: 0, fn, y0: 0, y1: 0 }; d.zones.push(z); return z; };
  zone('cuello', A.neckN, 1.9, 90); zone('ala izquierda', A.W[1].el, 2.6, A.W[1].max); zone('ala derecha', A.W[0].el, 2.6, A.W[0].max); zone('cuerpo', A.bodyN, 2.4, 260);
  d.zones[1].w = A.W[1]; d.zones[2].w = A.W[0];
  const HZ = typeof HIT9 !== 'undefined' ? HIT9 : null;
  for (const z of d.zones) { const e = { x: () => z.x, z: () => z.z, get y0() { return z.y - z.r * .9; }, get y1() { return z.y + z.r * .9; }, r: z.r, ok: () => d.st === 'fly' || d.st === 'fall' && d.t < 4, dmg: (v, k) => zoneHit(d, z, v, k), foe: false }; z.e = e; if (HZ) HZ.push(e); }
  d.reset = () => { d.zones.forEach(z => { z.hp = z.max; if (z.w) z.w.hp = z.max; }); d.wd[0] = d.wd[1] = 0; A.W.forEach(w => w.wr.visible = true); A.D.jaw.rotation.x = 0; d.passHits = 0; };
  d.begin = n => { d.maxPass = n || d.maxPass; if (d.st === 'away') { d.cd = .5; d.run = true; } };
  d.stop = () => { d.run = false; };
  d.launch = () => launchPass(d);
  d.shootDown = () => { if (d.st === 'fly') startFall(d, 'cuerpo'); };
  d.dispose = () => { if (A.root.parent) A.root.parent.remove(A.root); for (const z of d.zones) { const i = HIT9.indexOf(z.e); if (i >= 0) HIT9.splice(i, 1); } M.draco = null; };
  d.run = !!o.start; M.draco = d; return d;
};
function launchPass(d) {
  const p = d.post, A = d.A, th = (M.dracoBearings || (M.dracoBearings = [PI * 1.5, PI, PI * .75, PI * 1.25])) [d.pass % 4] + (rnd() - .5) * .5, sh = !!d.opt.short, RM = sh ? 190 : 330, R0 = sh ? 235 + rnd() * 30 : 560 + rnd() * 260, R1 = sh ? 235 + rnd() * 30 : 560 + rnd() * 260, lat = (rnd() < .5 ? -1 : 1) * (30 + rnd() * 25);
  const ax = Math.sin(th), az = Math.cos(th), bx = -az * lat, bz = ax * lat;           /* x este, z sur; th=0 => entra desde el sur */
  const pts = [[p[0] + ax * R0, 70, p[1] + az * R0], [p[0] + ax * RM, 42, p[1] + az * RM], [p[0] + ax * 120 + bx * .6, 24 + rnd() * 6, p[1] + az * 120 + bz * .6], [p[0] + bx * .5, 18 + rnd() * 10, p[1] + bz * .5], [p[0] - ax * 120 + bx * .3, 22 + rnd() * 6, p[1] - az * 120 + bz * .3], [p[0] - ax * RM - bx, 50, p[1] - az * RM - bz], [p[0] - ax * R1 - bx * 2, 80, p[1] - az * R1 - bz * 2]];
  d.sp = catmull(pts, 14); d.cum = [0]; for (let i = 1; i < d.sp.length; i++) d.cum.push(d.cum[i - 1] + HY(d.sp[i][0] - d.sp[i - 1][0], d.sp[i][1] - d.sp[i - 1][1], d.sp[i][2] - d.sp[i - 1][2]));
  d.len = d.cum[d.cum.length - 1]; d.s = 0; d.st = 'fly'; d.t = 0; d.ann = false; d.closest = 1e9; d.passed = false; d.reset(); d.dir = dirName(-ax, -az); d.dirFrom = dirName(ax * -1, az * -1);
  d.dirFrom = dirName(pts[0][0] - p[0], pts[0][2] - p[1]); A.root.visible = true; d.hdg = Math.atan2(pts[1][0] - pts[0][0], pts[1][2] - pts[0][2]); d.v = 40; d.flap = 1;
}
function sampleSp(d, s, out) { const c = d.cum; let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] < s) lo = m; else hi = m; } const t = (s - c[lo]) / Math.max(1e-6, c[hi] - c[lo]), a = d.sp[lo], b = d.sp[hi]; out[0] = lerp(a[0], b[0], t); out[1] = lerp(a[1], b[1], t); out[2] = lerp(a[2], b[2], t); out[3] = Math.atan2(b[0] - a[0], b[2] - a[2]); out[4] = Math.atan2(b[1] - a[1], HY(b[0] - a[0], b[2] - a[2])); return out; }
function zoneHit(d, z, v, k) {
  if (d.st !== 'fly') return; const dm = v * (k === 'b' ? 1 : 2); z.hp -= dm; d.hits++; d.passHits++; M.stats.hits = d.hits;
  if (typeof burst === 'function') burst(z.x, z.y, z.z, 0xffa040, 4, .3, 3);
  for (const b of d.A.bc) b.scale.setScalar(2.6); d.flash = .25; if (z.w) { z.w.hp = z.hp; d.wd[z.w.s > 0 ? 1 : 0] = 1 - cl(z.hp / z.max, 0, 1); if (z.hp <= 0) z.w.wr.visible = false; }
  if (d.onHit) try { d.onHit(z.name, d.passHits, d); } catch (e) { E.err.n++; E.err.last = 'draco.hits ' + e.message; }
  E.emit('dracoHit', z.name, d);
  const w = d.zones; if (w[3].hp <= 0 || w[0].hp <= 0 || (w[1].hp <= 0 && w[2].hp <= 0)) startFall(d, z.name);
}
function startFall(d, why) { if (d.st !== 'fly') return; d.st = 'fall'; d.t = 0; d.kills++; d.falls++; const o = [0, 0, 0, 0, 0]; sampleSp(d, d.s, o); d.fv = { x: sin(d.hdg) * 20, y: 0, z: cos(d.hdg) * 20 }; d.spin = (rnd() < .5 ? -1 : 1) * 2.2; sn('draco', d.A.root.position.x, d.A.root.position.z, 1.3); if (typeof feed === 'function') feed('★ Draco de práctica derribado (' + why + ')'); E.emit('dracoDown', why, d); if (d.on) try { d.on('down', why, d); } catch (e) { } }
function dracoUpd(d, dt) {
  const A = d.A, r = A.root, p = d.post;
  if (d.st === 'away') {
    const pl = P.g.position, nearP = HY(pl.x - p[0], pl.z - p[1]) < 280;
    if (d.run || (d.auto && nearP)) { d.cd -= dt; if (d.cd <= 0) { if (d.maxPass && d.pass >= d.maxPass && d.run) { d.run = false; emit0(d, 'done'); d.cd = d.gap; } else { launchPass(d); d.cd = d.gap + 12; } } } else d.cd = Math.max(d.cd, 2);
    return;
  }
  d.t += dt; const o = d.o || (d.o = [0, 0, 0, 0, 0]);
  if (d.st === 'fly') {
    const dx = r.position.x - p[0], dz = r.position.z - p[1], dist = HY(dx, dz), vt = lerp(27, 46, ss((dist - 70) / 240));
    d.v += (vt - d.v) * Math.min(1, dt * 1.5); d.s += d.v * dt * (d.opt.short ? 1.5 : 1); if (d.s >= d.len) { d.st = 'away'; r.visible = false; d.cd = d.gap; for (const z of d.zones) z.x = z.z = 1e9; M.stats.passes = d.pass; return; }
    sampleSp(d, d.s, o); const dh = angd(o[3], d.hdg); d.roll += (cl(dh / Math.max(dt, 1e-3) * -.9, -.7, .7) + (d.wd[1] - d.wd[0]) * .5 - d.roll) * Math.min(1, dt * 3); d.hdg += dh * Math.min(1, dt * 5);
    r.position.set(o[0], o[1] + (d.wd[0] + d.wd[1]) * -1.5 * 0, o[2]); r.rotation.set(-o[4] * .8, d.hdg, d.roll, 'YXZ');
    /* aviso 3 s antes de la pasada más cercana, con el observador */
    const eta = (dist - 30) / Math.max(10, d.v); if (!d.ann && d.s > d.len * .12 && dist < 520 && eta < 3.4 && !d.passed) { d.ann = true; announce(d); }
    if (dist < d.closest) d.closest = dist; else if (!d.passed && dist > d.closest + 12 && d.closest < 200) { d.passed = true; d.pass++; M.stats.passes = d.pass; if (d.on) try { d.on('pass', d.pass, d); } catch (e) { } E.emit('dracoPass', d.pass, d); }
    flapUpd(d, dt, d.st);
    if (dist < 150 && !d.sfx) { d.sfx = 1; sn('draco', r.position.x, r.position.z, 1); } if (dist > 300) d.sfx = 0;
  } else if (d.st === 'fall') {
    d.fv.y -= 16 * dt; r.position.x += d.fv.x * dt; r.position.y += d.fv.y * dt; r.position.z += d.fv.z * dt; d.fv.x *= .99; d.fv.z *= .99; d.roll += d.spin * dt; r.rotation.set(Math.min(1.1, d.t * .9), d.hdg, d.roll, 'YXZ');
    d.smokeT -= dt; if (d.smokeT <= 0 && typeof smoke === 'function') { d.smokeT = .08; smoke(r.position.x, r.position.y, r.position.z, 2, 2.4, 0x1a1a1a, 1.2, .6); }
    flapUpd(d, dt, 'fall'); if (r.position.y <= .6) { r.position.y = .6; d.st = 'wreck'; d.t = 0; r.rotation.set(.2, d.hdg, 1.2 * (d.spin > 0 ? 1 : -1), 'YXZ'); if (typeof boom9 === 'function') try { boom9(r.position.x, r.position.z, 1.1, false); } catch (e) { } try { shake = Math.max(shake, .6); } catch (e) { } A.bm.color.setHex(0x331a10); emit0(d, 'wreck'); }
  } else if (d.st === 'wreck') {
    d.smokeT -= dt; if (d.smokeT <= 0 && typeof smoke === 'function') { d.smokeT = .25; smoke(r.position.x, 1.2, r.position.z, 1.4, 2.4, 0x2a2a2a, 1.4, .5); }
    flapUpd(d, dt, 'wreck'); if (d.t > 9) { d.st = 'away'; r.visible = false; d.cd = d.gap + 4; A.bm.color.setHex(0xff7a20); A.root.position.y = 0; d.reset(); for (const z of d.zones) z.x = z.z = 1e9; }
  }
  /* zonas de impacto en mundo + parpadeo de balizas */
  for (const z of d.zones) { z.node.getWorldPosition(_v); z.x = _v.x; z.y = _v.y; z.z = _v.z; if (z.w) { z.node.localToWorld(_v.set(z.w.s * .9, 0, -.3)); z.x = _v.x; z.y = _v.y; z.z = _v.z; } }
  d.flash = Math.max(0, (d.flash || 0) - dt); const bl = d.st === 'wreck' ? .6 : (Math.floor(d.t * 3) % 2 ? 1 : .5); for (const b of A.bc) { const t = b.scale.x; b.scale.setScalar(Math.max(bl, t - dt * 7)); }
}
function emit0(d, k) { if (d.on) try { d.on(k, d.pass, d); } catch (e) { } }
function flapUpd(d, dt, mode) {
  const A = d.A, D = A.D; d.fp += dt * (mode === 'fly' ? 5.2 : 0); const t = d.fp;
  for (const w of A.W) {
    const s = w.s, dm = d.wd[s > 0 ? 1 : 0], br = w.hp <= 0;
    let f = mode === 'fly' ? sin(t) * (.55 - .35 * dm) + .1 : mode === 'fall' ? sin(d.t * 9) * .4 - .5 : -.85;
    const glide = mode === 'fly' && (d.s / d.len > .35 && d.s / d.len < .6) ? .0 : 0;
    w.sh.rotation.z = s * (f - dm * .35); w.el.rotation.z = s * (mode === 'fly' ? sin(t - .8) * (.35 - .2 * dm) - dm * .5 : mode === 'wreck' ? -1.1 : .3); w.el.rotation.y = s * (mode === 'wreck' ? 1.2 : -.1 + sin(t - .3) * .1);
    w.wr.rotation.z = s * (mode === 'fly' ? sin(t - 1.6) * (.5 - .3 * dm) - dm * .8 : mode === 'wreck' ? -.8 : .2); w.wr.rotation.y = s * (mode === 'wreck' ? 1.6 : sin(t - 1.2) * .15);
  }
  const k = mode === 'fly' ? 1 : .3; D.neck.rotation.x = -.15 + sin(t * .5) * .08 + (d.zones[0].hp <= 0 ? .9 : 0) + (mode === 'fall' ? .8 : 0); D.head.rotation.x = -.2 + (d.zones[0].hp < 40 ? .6 : 0); D.jaw.rotation.x = mode === 'fall' ? .6 : Math.max(0, sin(d.t * .9)) * .3;
  D.tail.forEach((tl, i) => { tl.rotation.y = sin(t * .7 - i * .8) * .2 * k; tl.rotation.x = -.1 + sin(t - i) * .06; }); D.bd.position.y = 1.5 + (mode === 'fly' ? sin(t) * .06 : 0);
  for (const l of D.legs) { l[0].rotation.x = -.9; }
}
function announce(d) {
  const near = HY(P.g.position.x - d.post[0], P.g.position.z - d.post[1]) < 90; M.stats.ann = (M.stats.ann || 0) + 1; E.emit('dracoAnnounce', d.dirFrom, d);
  if (d.on) try { d.on('announce', d.dirFrom, d); } catch (e) { }
  if (near) { try { if (typeof talk === 'function') talk([['Beobachter', '¡Pasada por el ' + d.dirFrom + '!']]); else say('¡Pasada por el ' + d.dirFrom + '!', 2); } catch (e) { } try { if (typeof tn18 === 'function') tn18('sine', 1200, 1200, .4, .03); } catch (e) { } }
  if (M.obs) M.obs.look = d.dirFrom;
}

/* ---------------------------------------------------------------- puesto antiaéreo */
M.flak = function (x, z) {
  if (M.flakPost) return M.flakPost; const ap = POST(); x = x == null ? ap[0] : x; z = z == null ? ap[1] : z;
  const mg = mkMG08(x, z, 0, 11), f = { mg, x, z, ammo: 250, obs: null }; mg.g.rotation.y = -PI / 2;
  { const q = PB(); pCyl(q, 1.7, 1.8, .14, 0x4a3a28, 0, .07, 0, 0, 0, 0, 14); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; pBox(q, .7, .38, .4, 0x8a7a50, cos(a) * 1.75, .33, sin(a) * 1.75, 0, -a, 0); if (i % 3 === 0) pBox(q, .7, .36, .4, 0x7a6a44, cos(a) * 1.75, .68, sin(a) * 1.75, 0, -a + .3, 0); }
    pBox(q, .5, .35, .3, 0x4a4a3a, 1.0, .3, -.6); const m = pbMesh(q, null, VCM); m.position.set(x, 0, z); scene.add(m); f.pad = m; }
  { const q = PB(); pa(q, gTor(.26, .012, 4, 18), C.acero, 0, .42, -.15, 0, 0, 0); pa(q, gTor(.12, .01, 4, 14), C.acero, 0, .42, -.15, 0, 0, 0); pBox(q, .02, .3, .02, C.acero, 0, .28, -.15); pBox(q, .3, .3, .02, 0x2a2a2a, 0, .1, .3, -.3); pa(q, gTor(.34, .02, 4, 16, 3.14), C.ocre, 0, .02, 1.2, 1.5708, 0, 0); pbMesh(q, mg.bar, VCM); }
  try { if (mg.mg50) { mg.mg50.lim = 7; mg.mg50.elUp = 1.22; mg.mg50.elDn = .3; } } catch (e) { }
  mg.aa = true; f.addAmmo = n => { try { mg.belt = Math.min(250, (mg.belt || 0) + (n || 100)); } catch (e) { } };
  f.fire = () => sn('flak', x, z, 2); M.flakPost = f; M.mgObs(f); return f;
};
M.mgObs = function (f) {
  /* observador: soldado congelado con el brazo señalando; gira hacia donde viene el draco */
  const s = mkSoldier(Object.assign(kitFor('dragoner'), { hat: 'cap', hatC: 0x3a4148, tab: C.ocre, scale: 1 })); for (const c of s.children) if (c.geometry === shG) c.visible = false;
  s.userData.aR.rotation.set(-2.0, 0, -.35); s.userData.eR.rotation.x = -.35; s.userData.aL.rotation.set(-1.1, 0, .2); s.userData.eL.rotation.x = -1.2;
  const b = E.bake(s, { flat: true }); b.position.set(f.x + 2.4, 0, f.z + 1.2); b.rotation.y = -PI / 2; scene.add(b); M.obs = { g: b, look: 'oeste', x: f.x + 2.4, z: f.z + 1.2 }; f.obs = M.obs;
};

/* ---------------------------------------------------------------- API pública */
M.free = [];
M.horse = function (x, z, o) {
  o = o || {}; const h = mkHorseE(o.coat || 'bay', o); h.g.position.set(x, 0, z); h.g.rotation.y = o.ry || 0; scene.add(h.g); h.mountable = o.mountable !== false;
  if (o.rider) { const r = mkRiderE(typeof o.rider === 'string' ? o.rider : 'reiter', o); seat(h, r); if (o.arm) r.setArm(o.arm); }
  h.autoIdle = o.idles || null; M.free.push(h); return h;
};
M.charge = function (o) {
  o = o || {}; let S = M.squad; const n = o.n || 4;
  if (!S || S.n !== n) { if (o.n && S && S.n !== n) { if (!M.squad2 || M.squad2.n !== n) M.squad2 = mkSquad(n, o.lead); S = M.squad2; } }
  S.on = o.on || null; S.quick = !!o.quick; S.run = true; S.auto = false; if (S.st === 'idle') S.go('idle'); return S;
};
M.stopCharge = () => { for (const S of M.squads) { S.run = false; } };
M.state = () => ({ squad: M.squad && M.squad.st, cycles: M.squad && M.squad.cycles, strikes: M.squad && M.squad.strikes, draco: M.draco && { st: M.draco.st, pass: M.draco.pass, hits: M.draco.hits, passHits: M.draco.passHits, kills: M.draco.kills }, mounted: !!PM.h, horses: M.horses.length, riders: M.riders.length });
M.cost = () => { let m = 0, v = 0; const seen = new Set(); for (const h of M.horses) h.g.traverse(o => { if (o.isMesh && o.visible) { m++; v += o.geometry.attributes.position.count; } }); return { horsesMeshes: m, verts: v }; };

/* ---------------------------------------------------------------- bucle */
let cullT = 0, vis = { pic: true, est: true, post: true };
M.tick = function (dt) {
  if (!M.ready || !lv11() || dt <= 0) return; dt = Math.min(dt, .05); const pl = P.g.position;
  cullT -= dt; if (cullT <= 0) { cullT = .5; const p = M.horses.length ? P.veh && P.veh.kind === 'horse' ? PM.h.g.position : pl : pl; vis.pic = HY(p.x - PIC.cx, p.z - PIC.cz) < 190; vis.est = HY(p.x - (X - 98), p.z + 26) < 150; const pp = POST(); vis.post = HY(p.x - pp[0], p.z - pp[1]) < 260;
    for (const S of M.squads) { S.vis = vis.pic; for (const a of S.ag) a.h.g.visible = vis.pic; for (const d of S.dum) d.g.visible = vis.pic; }
    for (const h of M.stable || []) h.g.visible = vis.est || h === PM.h; if (M.trough) M.trough.visible = vis.est; if (M.horsePlayer && M.horsePlayer !== PM.h) M.horsePlayer.g.visible = vis.pic;
    if (M.flakPost) { M.flakPost.pad.visible = vis.post; if (M.obs) M.obs.g.visible = vis.post; } }
  if (P.veh && P.veh.kind === 'horse' && PM.h) ridden(dt);
  for (const h of M.stable || []) if (h !== PM.h && h.g.visible) h.update(dt, 0, 0);
  if (M.horsePlayer && M.horsePlayer !== PM.h && M.horsePlayer.g.visible) M.horsePlayer.update(dt, 0, 0);
  for (const h of M.free) if (h !== PM.h) h.update(dt, h.vSet || 0, 0);
  for (const S of M.squads) { for (const d of S.dum) dummyUpd(d, dt); if (!S.vis) continue; if (S.auto && !S.run && HY(pl.x - PIC.cx, pl.z - PIC.cz) < 150) S.run = true; squadUpd(S, dt); }
  if (M.draco) dracoUpd(M.draco, dt);
  if (M.obs && M.obs.g.visible) { const d = M.draco; let tgt = -PI / 2; if (d && d.st === 'fly') tgt = Math.atan2(d.A.root.position.x - M.obs.x, d.A.root.position.z - M.obs.z); M.obs.g.rotation.y += angd(tgt, M.obs.g.rotation.y) * Math.min(1, dt * 3); }
  const dr = L11.draco; if (dr && dr.tail && vis.est) { M.dt = (M.dt || 0) + dt; dr.tail.forEach((t, i) => { t.rotation.y = sin(M.dt * 1.1 - i * .7) * .22; }); dr.jaw.rotation.x = Math.max(0, sin(M.dt * .6)) * .14; dr.neck.rotation.x = -.35 + sin(M.dt * .9) * .05; }
};
{ const _fx = fx11; fx11 = function (dt, cine) { _fx.apply(this, arguments); if (lv11()) { try { M.tick(dt); } catch (e) { E.err.n++; E.err.last = 'caballos.tick: ' + e.message; if (E.err.n < 4) console.warn(e); } } }; }

M.build = function () {
  if (M.ready) return; buildStable();
  const ph = mkHorseE('roan', { name: 'Reitpferd del picadero', blaze: true, socks: true }); ph.g.position.set(X - 118, 0, -5); ph.g.rotation.y = -2.2; scene.add(ph.g); ph.mountable = true; ph.autoIdle = ['graze', 'shake', 'stamp', 'neigh']; ph.ob = { x: X - 118, z: -5, r: .95 }; obst.push(ph.ob); M.horsePlayer = ph;
  M.squad = mkSquad(4); M.squad.auto = true;
  M.flak(); M.practiceDraco({ auto: true }); M.ready = true; M.tick(.001);
};
E.sub('build', () => { try { M.build(); } catch (e) { E.err.n++; E.err.last = 'caballos.build: ' + e.message; console.warn('caballos.build', e); } });
E.sub('reset', () => { try { if (P.veh && P.veh.kind === 'horse') M.dismount(); } catch (e) { } });
E.sub('retry', () => { try { if (P.veh && P.veh.kind === 'horse') M.dismount(); } catch (e) { } });
M.practice = M.practiceDraco;
})();
