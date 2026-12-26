/* VIGILIA · patrullas que caminan sin saber que hay alguien, y cuánto tardan en darse cuenta. Reutilizable en cualquier misión:
     const v = vigilia('uru', [[x, z], ...ronda], { n: 2, farol: 1, fn: alDarLaAlarma, dice: 'id de voz' })
   Mientras no sospechan, ni disparan ni les disparan (el mismo recurso de 45g_picada.js). Ven según la distancia, la postura, la velocidad, la luz (colClaro) y si hay algo en el medio.
   Estados: ronda → duda (frenan y miran) → busca (van en pareja al último lugar donde vieron u oyeron) → vuelve → ronda. Con el medidor lleno, alarma.
   Nada se sabe por telepatía: solo lo que se ve, un ruido que llega, un caído a la vista o el grito y el silbato de otra patrulla (que tardan en salir y las paredes los apagan).
   La alarma no termina la misión: la convierte en un tiroteo. */
'use strict';
const VIG = { L: [], al: 0, k: 0, ojo: null, vio: 0, n: { duda: 0, busca: 0, vuelve: 0, cuerpo: 0, grito: 0 }, vistos: new Set() };
function vigilia(uni, via, o) {
  o = Object.assign({ n: 2, farol: 1, vel: 1.25, vista: 17 }, o); const G = []; for (let i = 0; i < o.n; i++) { const [x, z] = via[0], e = soldado(uni[i] && Array.isArray(uni) ? uni[i] : Array.isArray(uni) ? uni[0] : uni, x + (i % 2 ? 1.2 : 0), z + i * 1.4, Object.assign({ yaw: via[1] ? Math.atan2(via[1][0] - x, via[1][1] - z) : o.yaw || 0, orden: { t: 'def', x, z, r: 1 } }, o.e)); e.mudo = e.monte = 1; e.vMax = o.vel; e.k2 = i; G.push(e); }
  const v = { G, via, o, i: 1 % via.length, s: 0, pau: 0, al: 0, q: 0, dir: 1, est: 'ronda', t: 0, m: 0, max: 0, tv: VIG.L.length % 4 * .025, tc: VIG.L.length % 5 * .1, nv: G.length, stim: null, yaw0: o.yaw || 0 }; for (const e of G) e.vig = v; VIG.L.push(v); if (!MUN.tapa || !MUN.tapa.vig) { const t0 = MUN.tapa; MUN.tapa = (q) => !!(q.vig && !q.vig.al) || !!(t0 && t0(q)); MUN.tapa.vig = 1; }
  if (o.farol && CAB.q_farol) { /* farol en la mano izquierda, con su halo y su charco de luz */ const e = G[0], f = modelo('q_farol'), h = new T.Sprite(new T.SpriteMaterial({ map: LIENZO.pue_brillo, color: 0xffb060, transparent: true, depthWrite: false, blending: T.AdditiveBlending })), p = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-HP), new T.MeshBasicMaterial({ map: LIENZO.pue_brillo, color: 0xffa858, transparent: true, opacity: .42, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); h._lz = p._lz = 1; h.scale.setScalar(1.5); p.scale.set(7, 1, 7); p.geometry.propia = 1; for (const m of [f, h, p]) MUN.g.add(m); v.luz = { x: e.x, z: e.z, r: 4.6 };
    MUN.anim.push((t) => { const vivo = !e.muerto && !e.fuera, H = e.g.H, w = _va; if (vivo) { H.mL.getWorldPosition(w); f.position.set(w.x, w.y - .37, w.z); f.rotation.set(Math.sin(t * 3) * .1, e.yaw, Math.sin(t * 2.3) * .08); } else { f.position.y = suelo(e.x, e.z, e.y) + .02; } h.position.copy(f.position); h.position.y += .16; h.scale.setScalar(1.45 + Math.sin(t * 11) * .05); p.position.set(f.position.x, suelo(e.x, e.z, e.y) + .07, f.position.z); v.luz.x = f.position.x; v.luz.z = f.position.z; }); }
  return v;
}
const vigClaro = (x, z) => { let k = typeof colClaro === 'function' ? colClaro(x, z) : 0; for (const v of VIG.L) if (v.luz) k = Math.max(k, 1 - tramo(hyp(x - v.luz.x, z - v.luz.z), 1.6, v.luz.r)); return k; };
const vigPasto = (x, z) => !!MUN.pastoC && MUN.pastoC.some((p) => hyp(p[0] - x, p[1] - z) < p[2]);
const vigVivos = (v) => v.G.filter((e) => !e.muerto && !e.fuera);
/* ¿llega el sonido? con la línea libre, hasta r; con algo en el medio, hasta la mitad */
function vigOye(e, x, z, r) { const d = hyp(e.x - x, e.z - z); return d < r && (d < r * .5 || ve(e.x, e.y + 1.6, e.z, x, suelo(x, z, e.y) + 1.5, z)); }
function vigVa(v, est) { v.est = est; v.t = 0; if (VIG.n[est] !== undefined) VIG.n[est]++; }
/* un ruido que no es un tiro (piedra, carrera, forcejeo): la patrulla que lo oye frena, mira y va a ver */
function vigRuido(x, z, r) {
  let n = 0; for (const v of VIG.L) { if (v.al || v.est === 'cuerpo' || v.s > .5) continue; if (!vigVivos(v).some((e) => vigOye(e, x, z, r))) continue; v.stim = { x: x + ra(-.6, .6), z: z + ra(-.6, .6) }; v.oyo = 1; v.max = Math.max(v.max, .45); n++; if (v.est !== 'duda') vigVa(v, 'duda'); v.t = 0; } return n;
}
/* todos los de la ronda pasan a pelear. p: de dónde vino lo que los alertó (no saben más que eso). gr: si tienen que avisar a las demás; el grito tarda un momento y se puede evitar */
function vigAlarma(v, p, o) {
  if (v.al) return; o = o || {}; v.al = 1; v.s = 1; v.est = 'alarma'; VIG.al++; const V = vigVivos(v), cj = V[0]; if (!p) p = v.stim || (cj ? { x: cj.x + Math.sin(cj.yaw) * 8, z: cj.z + Math.cos(cj.yaw) * 8 } : { x: JUG.x, z: JUG.z }); v.stim = p;
  for (const e of V) { if (e.act) quitaActo(e); if (e.toma) dejaToma(e); e.modo = null; e.fijo = 0; e.mudo = e.monte = 0; e.vMax = 0; e.mira = null; e.dx = undefined; e.ruta = null; const dx = p.x - e.x, dz = p.z - e.z, d = hyp(dx, dz) || 1, k = Math.min(14, d * .6) / d; e.orden = { t: 'def', x: e.x + dx * k, z: e.z + dz * k, r: 7 }; e.ox = p.x + ra(-1.5, 1.5); e.oz = p.z + ra(-1.5, 1.5); e.oy = undefined; e.objT = e.ultT = RELOJ; }
  if (o.voz && cj) { decir(v.o.grita || 'cp37'); cj.habla = 1; }
  if (o.fn) { v.fnOk = 1; v.o.fn && v.o.fn(v); }
  v.gr = RELOJ + (o.gr === undefined ? .9 : o.gr);
}
/* el grito y el silbato de una patrulla alertada: recién ahí se enteran las que están al alcance del oído, y suena la alarma del lugar */
function vigGrito(v) {
  v.gr = 0; const e = vigVivos(v)[0]; if (!e) return; VIG.n.grito++; SON.en('silbato', e.x, e.y + 1.6, e.z, .9, .1); e.habla = 1; if (!v.fnOk) { v.fnOk = 1; v.o.fn && v.o.fn(v); }
  for (const w of VIG.L) if (!w.al && w.G.some((q) => !q.muerto && !q.fuera && vigOye(q, e.x, e.z, 46))) vigAlarma(w, { x: e.x, z: e.z }, { gr: ra(1.4, 2.2) });
}
/* cuánto ve cada hombre de la ronda al jugador, por segundo (0: nada) */
function vigVista(v, V) {
  if (JUG.st !== 'pie' || JUG.muerto || v.o.ciega) return 0; const ag = JUG.ag > .5, sp = hyp(JUG.vx, JUG.vz), cl_ = vigClaro(JUG.x, JUG.z), busca = v.est === 'busca' || v.est === 'duda', R_ = v.o.vista * (ag ? .55 : 1) * (sp > 4.4 ? 1.35 : sp < .4 ? .85 : 1) * (.7 + .75 * cl_) * (ag && vigPasto(JUG.x, JUG.z) ? .4 : 1) * (v.est === 'busca' ? 1.1 : 1); let m = 0;
  for (const e of V) { const dx = JUG.x - e.x, dz = JUG.z - e.z, d = hyp(dx, dz); if (d > R_ || Math.abs(JUG.y - e.y) > 6) continue; const a = Math.abs(angD(e.yaw, Math.atan2(dx, dz))), encima = sp > 4.4 && d < 7 || d < 1.9; if (a > (busca ? 1.5 : 1.3) && !encima) continue; if (!ve(e.x, e.y + 1.6, e.z, JUG.x, JUG.y + (ag ? .75 : 1.45), JUG.z)) continue;
    let k = (.32 + 1.5 * (1 - d / R_)) * (a > .8 ? .6 : 1); if (d > 2.5) k = Math.min(k, ag ? .65 : .9); /* lejos de un topetazo, nunca menos de un segundo para reaccionar */ m = Math.max(m, k); }
  return m;
}
/* ¿alguno de la ronda descubre a un caído de los suyos? */
function vigCuerpo(v, V) {
  for (const c of ENT) { if (!c.muerto || c.fuera || c.en || c.b !== 'U' || VIG.vistos.has(c.id)) continue; const R_ = 9 + 9 * vigClaro(c.x, c.z); for (const e of V) { const dx = c.x - e.x, dz = c.z - e.z, d = hyp(dx, dz); if (d > R_ || Math.abs(c.y - e.y) > 3 || d > 2.5 && Math.abs(angD(e.yaw, Math.atan2(dx, dz))) > 1.2 || !ve(e.x, e.y + 1.6, e.z, c.x, c.y + .35, c.z)) continue;
      VIG.vistos.add(c.id); v.stim = { x: c.x, z: c.z }; vigVa(v, 'cuerpo'); return 1; } } return 0;
}
/* hacia dónde camina cada uno según el estado. El primero va al punto; el otro, al costado, mirando para afuera */
function vigOrden(e, x, z, pk, vel) { e.vMax = vel; if (!e.orden || e.orden.pk !== pk) { e.orden = { t: 'ya', x, z, pk }; e.dx = undefined; e.ruta = null; irA(e, x, z); } }
function vigQuieto(e) { if (!e.orden || e.orden.pk !== -1) { e.orden = { t: 'def', x: e.x, z: e.z, r: .5, pk: -1 }; e.ruta = null; e.dx = undefined; } }
function vigPareja(v, V, x, z, vel, pk) { const g = V[0], dx = x - g.x, dz = z - g.z, d = hyp(dx, dz) || 1; V.forEach((e, k) => vigOrden(e, k ? x - dz / d * 1.6 * (k % 2 ? 1 : -1) : x, k ? z + dx / d * 1.6 * (k % 2 ? 1 : -1) : z, pk, k ? vel * 1.08 : vel)); return hyp(x - g.x, z - g.z); }
function vigMira(e, x, z) { const m = e.mira && e.mira.vig ? e.mira : (e.mira = { x: 0, z: 0, vig: 1 }); m.x = x; m.z = z; }
function vigMueve(v, V, dt) {
  const g = V[0]; v.t += dt; const p = v.stim;
  if (v.est === 'ronda') { for (const e of V) if (e.mira) e.mira = null; if (v.o.fijo) return; const [wx, wz] = v.via[v.i];
    if (v.pau > 0) { v.pau -= dt; for (const e of V) vigQuieto(e); if (v.pau <= 0) { v.i = (v.i + 1) % v.via.length; v.q++; } return; } if (v.via.length > 1 && hyp(g.x - wx, g.z - wz) < 1.8) { v.pau = v.o.pausa === undefined ? ra(2, 5) : v.o.pausa; return; }
    V.forEach((e, k) => { vigOrden(e, wx + (k ? .9 : 0), wz + (k ? .9 : 0), 'r' + v.q, k && hyp(e.x - g.x, e.z - g.z) < 1.5 ? .7 : v.o.vel * (k ? 1.15 : 1)); }); return; }
  if (v.est === 'duda') { /* frenan y se dan vuelta: es la señal para esconderse */ for (const e of V) { vigQuieto(e); if (p) vigMira(e, p.x, p.z); }
    if (!v.m && v.t > 1.4) { if (v.max >= .45 || v.oyo) vigVa(v, 'busca'); else if (v.s < .08) vigVa(v, 'vuelve'); } return; }
  if (v.est === 'busca') { if (!p) return vigVa(v, 'vuelve'); if (v.o.fijo) { for (const e of V) vigMira(e, p.x + Math.sin(v.t * .9) * 5, p.z + Math.cos(v.t * .7) * 5); if (v.t > 7) vigVa(v, 'vuelve'); return; }
    if (v.llego === undefined) { const d = vigPareja(v, V, p.x, p.z, 1.5, 'b' + p.x.toFixed(1)); for (const e of V) e.mira = null; if (d < 2 || v.t > 14) v.llego = v.t; }
    else { /* llegaron: miran para todos lados, espalda con espalda */ const q = v.t - v.llego; V.forEach((e, k) => { vigQuieto(e); const a = e.yaw0 === undefined ? (e.yaw0 = e.yaw) : e.yaw0, b = a + k * PI + Math.sin(q * 1.1 + k) * 1.7; vigMira(e, e.x + Math.sin(b) * 5, e.z + Math.cos(b) * 5); }); if (q > 6.5) vigVa(v, 'vuelve'); } return; }
  if (v.est === 'cuerpo') { const d = vigPareja(v, V, p.x, p.z, 2.4, 'c'); for (const e of V) if (d < 5) vigMira(e, p.x, p.z); if (v.t > .8 && !v.dijo) { v.dijo = 1; g.habla = 1; decir(v.o.quien || 'cp36'); } if (d < 2.2 || v.t > 5) vigAlarma(v, p, { voz: 1, gr: 1 }); return; }
  if (v.est === 'vuelve') { v.llego = undefined; v.oyo = 0; v.max = 0; for (const e of V) { e.mira = null; e.yaw0 = undefined; } if (v.o.fijo) { const [x, z] = v.via[0]; V.forEach((e) => { vigQuieto(e); e.orden.yaw = v.yaw0; }); v.est = 'ronda'; return; } v.pau = 0; v.q++; v.est = 'ronda'; }
}
function vigPaso(dt) {
  if (!VIG.L.length) return; let ojo = 0, est = '', de = null, md = 40; for (const v of VIG.L) {
    if (v.al) { if (v.gr && RELOJ >= v.gr) vigGrito(v); continue; } const V = vigVivos(v);
    if (!V.length) { v.al = 2; continue; } for (const e of V) { e.sup = 0; e.tum = e.ag = 0; e.obj = null; e.veo = false; }
    /* lo hirieron: grita. Lo mataron callado: los de al lado solo si lo oyen caer o lo ven */
    const her = V.find((e) => e.hp < e.hpM); if (her) { vigAlarma(v, { x: JUG.x + ra(-3, 3), z: JUG.z + ra(-3, 3) }, { voz: 1, gr: .7 }); continue; }
    if (V.length < v.nv) { v.nv = V.length; const c = v.G.find((e) => e.muerto && !VIG.vistos.has(e.id)); if (c && V.some((e) => hyp(e.x - c.x, e.z - c.z) < 7 && vigOye(e, c.x, c.z, 7))) { VIG.vistos.add(c.id); v.stim = { x: c.x, z: c.z }; v.golpe = RELOJ + .7; /* lo que tarda en entender qué pasó */ for (const e of V) vigMira(e, c.x, c.z); continue; } }
    v.tc -= dt; if (v.tc <= 0) { v.tc = .5; if (v.est !== 'cuerpo') vigCuerpo(v, V); }
    if (v.golpe) { if (RELOJ >= v.golpe) vigAlarma(v, v.stim, { voz: 1, gr: .6 }); continue; }
    v.tv -= dt; if (v.tv <= 0) { v.tv = .1; v.m = vigVista(v, V); if (v.m) v.stim = { x: JUG.x, z: JUG.z }; } const m = v.m; /* el lugar se anota solo cuando de verdad lo miran */
    const s0 = v.s; v.s = cl(v.s + (m ? m * [.75, 1, 1.3][AJ.dif] : v.est === 'busca' ? -.12 : -.22) * dt, 0, 1); v.max = m ? Math.max(v.max, v.s) : v.max;
    if (m && v.s >= .22 && (v.est === 'ronda' || v.est === 'busca' || v.est === 'vuelve')) { v.llego = undefined; vigVa(v, 'duda'); }
    if (s0 < .5 && v.s >= .5 && RELOJ > (v.qv || 0)) { v.qv = RELOJ + 9; VIG.vio++; V[0].habla = 1; decir(v.o.quien || 'cp36'); }
    if (v.s >= 1) { vigAlarma(v, { x: JUG.x, z: JUG.z }, { voz: 1, gr: .9 }); continue; }
    vigMueve(v, V, dt);
    /* lo que se le muestra al jugador: la ronda que más lo compromete */ let d = 1e9; for (const e of V) d = Math.min(d, hyp(e.x - JUG.x, e.z - JUG.z)); const activa = v.s > .02 || v.est !== 'ronda'; if (activa && (v.s > ojo + .02 || !ojo && d < md)) { ojo = Math.max(ojo, v.s); md = d; de = V[0]; est = v.s > .02 ? (v.s > .5 ? 'al' : 've') : v.est; }
  }
  vigMarca(ojo, est, de);
}
/* el ojo: cuánto falta para que lo descubran, qué están haciendo y de qué lado */
const VIG_TXT = { al: '¡Te ven!', ve: 'Te están viendo', duda: 'Algo oyeron', busca: 'Te están buscando', cuerpo: 'Vieron un caído' };
function vigMarca(ojo, est, de) {
  const E = VIG.ojo; E.hidden = !de || !est; if (E.hidden) return; E.children[0].style.width = ojo * 100 + '%'; if (VIG.est !== est) { VIG.est = est; E.className = est === 'al' || est === 'cuerpo' ? 'al' : est === 've' ? '' : 'bus'; E.children[1].textContent = VIG_TXT[est] || ''; }
  const dx = de.x - JUG.x, dz = de.z - JUG.z, c = Math.cos(JUG.yaw), s = Math.sin(JUG.yaw), a = Math.atan2(dx * c - dz * s, -dx * s - dz * c); E.children[2].style.transform = 'rotate(' + a.toFixed(2) + 'rad)';
}
{ const s = document.createElement('style'); s.textContent = '#vigi{position:fixed;left:50%;top:36%;width:110px;height:7px;margin-left:-55px;background:rgba(8,10,12,.6);border:1px solid rgba(236,230,214,.4);pointer-events:none;z-index:2}#vigi i{display:block;height:100%;background:#e8d9a8}#vigi.al i{background:#e0572c}#vigi b{position:absolute;left:0;right:0;bottom:11px;text-align:center;font:13px sans-serif;color:#ece6d6;text-shadow:0 1px 2px #000;white-space:nowrap}#vigi.al b{color:#ffb59c}#vigi u{position:absolute;left:50%;top:3px;width:0;height:0}#vigi u::after{content:"";position:absolute;left:-6px;top:-46px;border:6px solid transparent;border-bottom:11px solid #e8d9a8;filter:drop-shadow(0 1px 1px #000)}#vigi.al u::after{border-bottom-color:#e0572c}'; document.head.append(s); const d = VIG.ojo = document.createElement('div'); d.id = 'vigi'; d.hidden = true; d.append(document.createElement('i'), document.createElement('b'), document.createElement('u')); $('#hud').append(d);
  const p0 = IA.paso; IA.paso = (dt) => { p0(dt); if (VIG.L.length && JUEGO.on) { if (JUG.st === 'cine') VIG.ojo.hidden = true; else vigPaso(dt); } };
  /* un tiro se oye: el propio alarma a la ronda cercana (saben de dónde sonó, no dónde está uno); el de otros la hace ir a ver */
  const r0 = IA.ruido; IA.ruido = (x, z, b) => { r0(x, z, b); if (!VIG.L.length) return; for (const v of VIG.L) { if (v.al) continue; const R_ = b === JUG.b ? (JUG.arma === 'pistola' ? 42 : 60) : 55; if (!v.G.some((e) => !e.muerto && !e.fuera && hyp(e.x - x, e.z - z) < R_)) continue; const p = { x: x + ra(-3, 3), z: z + ra(-3, 3) }; if (b === JUG.b) vigAlarma(v, p, { fn: 1, voz: 1, gr: 1.2 }); else if (v.est === 'ronda' || v.est === 'vuelve') { v.stim = p; v.oyo = 1; v.max = .6; vigVa(v, 'duda'); } } };
  const v0 = vaciar; vaciar = function (...a) { VIG.L.length = 0; VIG.vistos.clear(); VIG.est = ''; VIG.ojo.hidden = true; const r = v0(...a); MUN.pastoC = null; return r; }; }
