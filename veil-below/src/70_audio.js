/* SONIDO · muestras de snd/ (generadas por tools/audio.py) en capas con síntesis WebAudio. Si una muestra no está, suena
   sólo la síntesis. Límite de voces con prioridad, distancia, oclusión, eco de cueva y ambiente por zona. Ver docs/SONIDO.md. */
'use strict';
const SON = (() => {
  let C, G, RV, RVG, NB, amb = {}, listo = false, voces = 0, REC = null, cola = null, turno = 0, sig = 6, zPrev = '', visto = null;
  const S = { errores: [], depurar: false }, bufs = {}, crudo = {}, pend = {}, V = [], ult = {}, lazos = {};
  const MAX = 20; /* voces de efectos a la vez (aparte, 6 bucles de ambiente como mucho) */
  const AMB = .55; /* nivel general del ambiente: es terror, que haya silencio */
  const P = .25, BUCLES = { amb_galeria: 12, amb_abismo: 12, amb_orun: 12, amb_viento: 10, amb_fuego: 6, amb_agua: 6 };
  const azar = (a, b) => a + R() * (b - a), vary = (k) => 1 + (R() * 2 - 1) * k;
  const falla = (e) => { if (S.errores.length < 60) S.errores.push(String(e && e.stack || e)); };

  /* ------------------------------------------------------------------ carga: efectos al empezar, voces cuando se dicen */
  const cargar = (id, fn) => { if (bufs[id]) { fn && fn(bufs[id]); return; } if (!crudo[id] || !C) return; if (pend[id]) { fn && pend[id].push(fn); return; } const L = pend[id] = fn ? [fn] : [];
    const mal = (e) => { delete pend[id]; falla('no decodifica ' + id + ' ' + e); }; try { C.decodeAudioData(crudo[id].buffer.slice(0), (a) => { bufs[id] = a; delete pend[id]; L.forEach((f) => { try { f(a); } catch (e) { falla(e); } }); }, mal); } catch (e) { mal(e); } };

  S.iniciar = (ctx) => { if (C) { C.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!ctx && !AC) return; C = ctx || new AC(); G = C.createGain(); G.gain.value = .8; const cp = C.createDynamicsCompressor(); G.connect(cp); cp.connect(C.destination); NB = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    RV = C.createConvolver(); const ir = C.createBuffer(2, C.sampleRate * 2.4, C.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let l = 0; for (let i = 0; i < q.length; i++) { l += ((R() * 2 - 1) - l) * .35; q[i] = l * Math.pow(1 - i / q.length, 3.2); } } RV.buffer = ir; RVG = C.createGain(); RVG.gain.value = .9; RV.connect(RVG); RVG.connect(G);
    document.querySelectorAll('script[data-snd]').forEach((s) => { try { const b = atob(s.textContent.trim()), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); const id = s.dataset.snd; crudo[id] = u; s.remove(); if (id.slice(0, 2) !== 'v_') cargar(id); } catch (e) { falla(e); } });
    /* viento grave y zumbido de la Grieta (síntesis, siempre presentes) */ const w = C.createBufferSource(); w.buffer = NB; w.loop = true; const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170; amb.v = C.createGain(); amb.v.gain.value = .06; w.connect(f); f.connect(amb.v); amb.v.connect(G); w.start(); amb.f = f; amb.z = C.createGain(); amb.z.gain.value = 0; amb.o = [55, 55.7, 82.6, 110.9].map((h, i) => { const o = C.createOscillator(); o.type = i > 1 ? 'sine' : 'triangle'; o.frequency.value = h; const g = C.createGain(); g.gain.value = [.5, .5, .25, .12][i]; o.connect(g); g.connect(amb.z); o.start(); return o; }); amb.z.connect(G); listo = true; };

  /* ------------------------------------------------------------------ voces: prioridad 4 diálogo, 3 jugador, 2 combate, 1 otros, 0 ambiente */
  const soltar = (q) => { q.nodos.forEach((n) => { try { n.disconnect(); } catch (e) { } }); };
  const cortar = (q) => { const t = C.currentTime; q.g.gain.setTargetAtTime(0, t, .012); q.src.forEach((s) => { try { s.stop(t + .06); } catch (e) { } }); q.fin = t + .08; q.cortada = 1; };
  const limpiar = () => { const t = C.currentTime; for (let i = V.length - 1; i >= 0; i--) if (V[i].fin < t) { soltar(V[i]); V.splice(i, 1); } };
  const sal = (p, v, rev, prio, dur) => {
    let k = v, pan = 0, fc = 0; if (p && p !== JUG && p.x !== undefined) { const dx = p.x - JUG.x, dz = p.z - JUG.z, d = hyp(dx, dz, ((p.y || 0) - JUG.y)); if (d > 45) return null; k *= 1 / (1 + d * .22 + d * d * .012); if (d > 6) fc = 15000 / (1 + d * .12); if (d > 5 && !ve(JUG.x, JUG.y + 1.5, JUG.z, p.x, (p.y || 0) + 1, p.z)) { k *= .55; fc = 850; } pan = cl((dx * Math.cos(JUG.yaw) - dz * Math.sin(JUG.yaw)) / (d + 1.5), -.9, .9); }
    if (!(k >= .006)) return null; if (prio === undefined) prio = !p || p === JUG ? 3 : 2;
    limpiar(); let vivas = 0, peor = null; for (const q of V) { if (q.cortada) continue; vivas++; if (!peor || q.prio < peor.prio || q.prio === peor.prio && q.fin < peor.fin) peor = q; } if (vivas >= MAX) { if (peor.prio > prio) return null; cortar(peor); }
    const g = C.createGain(); g.gain.value = k; const q = { g, prio, fin: C.currentTime + (dur || 1) + .1, src: [], nodos: [g] }; let o = g;
    if (fc) { const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = fc; o.connect(f); o = f; q.nodos.push(f); }
    if (C.createStereoPanner) { const s = C.createStereoPanner(); s.pan.value = pan; o.connect(s); o = s; q.nodos.push(s); }
    o.connect(G); const s = C.createGain(); s.gain.value = rev === undefined ? .35 : rev; o.connect(s); s.connect(RV); q.nodos.push(s); g._q = q; V.push(q); return g; };
  const apuntar = (g, s, fin) => { const q = g._q; if (!q) return; q.src.push(s); if (fin > q.fin) q.fin = fin; };

  /* ------------------------------------------------------------------ ladrillos: ruido, tono y muestra */
  const ruido = (g, t, d, tipo, f0, f1, q, v) => { const s = C.createBufferSource(); s.buffer = NB; const f = C.createBiquadFilter(), e = C.createGain(); f.type = tipo; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(v || 1, t + Math.min(.015, d * .2)); e.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f); f.connect(e); e.connect(g); s.start(t, R() * (2 - Math.min(1.9, d)), d + .05); apuntar(g, s, t + d + .05); };
  const tono = (g, t, d, tipo, f0, f1, v, at) => { const o = C.createOscillator(), e = C.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(v, t + (at || .006)); e.gain.exponentialRampToValueAtTime(.0006, t + d); o.connect(e); e.connect(g); o.start(t); o.stop(t + d + .05); apuntar(g, o, t + d + .05); };
  /* muestra dentro de una voz. o: {r tono, v volumen, lp, hp, off inicio, dur corte con fundido} → fuente o null */
  const mu = (g, id, t, o) => { const b = bufs[id]; if (!g || !b) return null; o = o || {}; const s = C.createBufferSource(); s.buffer = b; const r = o.r || 1; s.playbackRate.value = r; let h = s;
    for (const [tipo, f] of [['lowpass', o.lp], ['highpass', o.hp]]) if (f) { const q = C.createBiquadFilter(); q.type = tipo; q.frequency.value = f; h.connect(q); h = q; }
    let d = (b.duration - (o.off || 0)) / r; const e = C.createGain(); e.gain.value = o.v === undefined ? 1 : o.v; h.connect(e); e.connect(g);
    s.start(t, o.off || 0); if (o.dur && o.dur < d) { d = o.dur; const v = e.gain.value; e.gain.setValueAtTime(v, t + d * .65); e.gain.linearRampToValueAtTime(0, t + d); s.stop(t + d + .02); } apuntar(g, s, t + d + .05); return s; };
  /* variante distinta de la anterior: id_0.. */
  const vari = (id, n) => { let k = R() * n | 0; if (k === ult[id]) k = (k + 1) % n; ult[id] = k; return id + '_' + k; };
  const con = (fn) => (...a) => { if (!listo) return; try { return fn(C.currentTime, ...a); } catch (e) { falla(e); if (S.depurar) throw e; } };

  /* ------------------------------------------------------------------ dónde está cada uno */
  const zona = (x, y, z) => { const i = ix(x, z), st = M.st[i]; if (hyp(x - 105, z - 60.5) < 14 && y < -9) return 'chimenea'; if (x > 94 && z < 48) return 'estacion'; if (x > 33 && x < 86 && z > 28 && z < 52 && y < -10) return 'abismo'; if (x > 49 && x < 71 && z > 122 && y > -2) return 'jaula'; return st === 4 ? 'humedo' : st === 2 ? 'orun' : st === 3 ? 'cueva' : 'galeria'; };
  const suelo = (e) => { const i = ix(e.x, e.z), st = M.st[i]; if (M.br[i]) return 'puente'; if (e.y > -1 && hyp(e.x - 60, e.z - 131.5) < 3) return 'tabla'; if (st === 4 || hyp(e.x - 22.5, e.z - 24.5) < 3.6 && e.y < -10) return 'barro'; if (st === 3 && e.y < -13) return 'blando'; return st === 1 ? 'grava' : 'roca'; };
  const NV = { roca: 4, grava: 4, tabla: 3, blando: 3, barro: 3 };

  /* ------------------------------------------------------------------ pasos: según suelo, peso y modo */
  S.paso = con((t, e, k) => { const j = e === JUG; k = k || (j ? .7 : 1); const m = j || e.compa ? 0 : e.C.masa, tipo = e.tipo, pesado = m > 2, sup = suelo(e), s = sup === 'puente' ? 'roca' : sup;
    const g = sal(e, j ? .34 * cl(k, .2, 1.3) : pesado ? .95 : e.compa ? .3 : tipo === 'kirrik' ? .34 : .5, sup === 'puente' || pesado ? .5 : .2, j ? 2 : pesado ? 2 : 1, pesado ? .6 : .3); if (!g) return;
    const r = (tipo === 'kirrik' ? 1.38 : tipo === 'vigia' ? .5 : tipo === 'bharuk' ? .64 : tipo === 'durmiente' ? .72 : k > 1 ? .94 : 1) * vary(.07);
    const hecho = mu(g, vari('paso_' + (tipo === 'desollado' ? 'blando' : s), NV[tipo === 'desollado' ? 'blando' : s]), t, { r, lp: j && k < .4 ? 1700 : 0, v: vary(.15) });
    if (!hecho) { const roc = s === 'roca'; ruido(g, t, .07, 'bandpass', roc ? 900 : 1500, roc ? 400 : 700, 1.1, .8); ruido(g, t + .02, .11, 'lowpass', 340, 110, 1, .9); if (roc) ruido(g, t + .05, .09, 'highpass', 3000, 2200, 1, .16); }
    if (pesado) { tono(g, t, .22, 'sine', 80, 34, .9); ruido(g, t, .18, 'lowpass', 420, 90, 1, .5); if (tipo !== 'bharuk') mu(g, 'piedritas', t + .03, { r: azar(.5, .7), v: .35 }); }
    if (tipo === 'drunvak') mu(g, R() < .5 ? 'alambre' : 'metal', t + .015, { r: azar(.65, .8), v: .22, dur: .18 });
    if (tipo === 'bharuk') mu(g, 'alambre', t + .02, { r: .5, v: .18, dur: .3 }); });

  /* ------------------------------------------------------------------ cuerpo a cuerpo */
  S.aire = con((t, e, r) => { r = r || 1; const g = sal(e, .34, .1, undefined, .3); if (!g) return; mu(g, 'silbo', t, { r: 2.3 * r * vary(.1), off: .45, dur: .24, hp: 350, v: .5 }); ruido(g, t, .22, 'bandpass', 500 * r, 1500 * r, 1.4, .7); });
  S.golpe = con((t, p, m, v) => { const g = sal(p, (m === 'carne' || m === 'madera' ? 1.15 : .8) * (v || 1), .35, undefined, .7); if (!g) return;
    if (m === 'carne') { mu(g, 'carne', t, { r: azar(.72, .95), v: 1.3 }); ruido(g, t, .12, 'lowpass', 900, 160, 1, .6); tono(g, t, .12, 'sine', 150, 52, .5); }
    else if (m === 'piedra') { mu(g, 'piedritas', t, { r: azar(.8, 1.1), v: .8 }); if (R() < .35) mu(g, 'rebote', t + .01, { r: azar(.8, 1.1), v: .3 }); tono(g, t, .14, 'square', 420, 210, .1); ruido(g, t, .2, 'lowpass', 800, 120, 1, .6); }
    else if (m === 'metal') { mu(g, 'metal', t, { r: azar(.55, .78), v: .9 }); [523, 911, 1407].forEach((f, i) => tono(g, t, .45 - i * .08, 'triangle', f * (.96 + R() * .08), f * .97, .09)); ruido(g, t, .05, 'highpass', 3000, 2000, 1, .25); }
    else { mu(g, 'puerta_madera_golpe', t, { r: azar(1.05, 1.3), v: .9 }); tono(g, t, .1, 'triangle', 240, 110, .5); ruido(g, t, .09, 'bandpass', 700, 300, 1.4, .5); } });
  S.parada = con((t, p) => { const g = sal(p, .72, .45, 3, .9); if (!g) return; mu(g, 'metal', t, { r: azar(.68, .82) }); mu(g, 'rebote', t + .012, { r: azar(.75, .95), v: .45 }); [1180, 1770, 2630].forEach((f, i) => tono(g, t, .7 - i * .12, 'triangle', f * vary(.02), f * .99, .11)); });
  S.dolor = con((t) => { const g = sal(JUG, .42, .1); if (!g) return; tono(g, t, .24, 'sawtooth', 165 * vary(.08), 96, .32, .02); ruido(g, t, .2, 'bandpass', 700, 380, 2, .7); });
  S.jadeo = con((t) => { const g = sal(JUG, .3, .05); if (g) ruido(g, t, .3, 'bandpass', 1100 * vary(.1), 600, 1.2, .8); });
  S.muerte = con((t) => { const g = sal(JUG, .7, .35, 4, 2.3); if (!g) return; tono(g, t, 2.2, 'sine', 90, 30, 1, .05); ruido(g, t, 1.4, 'lowpass', 600, 60, 1, .7); });

  /* ------------------------------------------------------------------ criaturas: garganta sintética por pueblo, con aliento y piedra de muestra */
  const GARGANTA = { kirrik: [420, 1.0, 1.9, .3], desollado: [230, 1.5, 1.15, .45], drunvak: [135, 1, .8, .55], bharuk: [74, 1.4, .46, .8], seklag: [120, .9, .68, .5], durmiente: [62, 1.2], vigia: [40, 1.7] };
  S.voz = con((t, e, k) => { if (!e || e.compa) return; const T_ = GARGANTA[e.tipo] || [200, 1], f = T_[0] * (.9 + R() * .2), d = T_[1] * (k === 'muerte' ? 1 : k === 'esfuerzo' ? .28 : .5); const g = sal(e, k === 'esfuerzo' ? .35 : .6, .4, k === 'muerte' ? 2 : k === 'esfuerzo' ? 1 : 2, d + .4); if (!g) return;
    if (e.banda === 'orun') { mu(g, 'escombro', t, { r: azar(.4, .55) * (e.tipo === 'vigia' ? .8 : 1), lp: 1400, v: .7, dur: d + .3 }); mu(g, 'gong', t + .03, { r: e.tipo === 'vigia' ? .26 : .36, lp: 900, v: .45, dur: d + .3 }); tono(g, t, d, 'triangle', f * 2, f * 1.6, .45, .06); tono(g, t, d, 'sine', f * 5.02, f * 5, .12, .1); ruido(g, t, d, 'lowpass', 300, 90, 1, .35); return; }
    if (T_[2]) mu(g, 'resoplido', t, { r: T_[2] * vary(.08) * (k === 'miedo' ? 1.3 : 1), v: T_[3], dur: Math.max(.18, d), lp: k === 'muerte' ? 1800 : 4500, off: k === 'esfuerzo' ? .12 : 0 });
    const o = C.createOscillator(), l = C.createOscillator(), lg = C.createGain(), b = C.createBiquadFilter(), h = C.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (k === 'alerta' ? 1.5 : k === 'miedo' ? 1.8 : 1.15), t + d * .3); o.frequency.exponentialRampToValueAtTime(f * .55, t + d); l.frequency.value = e.tipo === 'desollado' ? 31 : 22; lg.gain.value = f * .16; l.connect(lg); lg.connect(o.frequency); b.type = 'bandpass'; b.frequency.value = f * 4.4; b.Q.value = 1.4; h.gain.setValueAtTime(.0001, t); h.gain.linearRampToValueAtTime(.75, t + .04); h.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(b); b.connect(h); h.connect(g); o.start(t); l.start(t); o.stop(t + d); l.stop(t + d); apuntar(g, o, t + d); apuntar(g, l, t + d); ruido(g, t, d * .8, 'bandpass', f * 6, f * 3, 1.5, .3); });
  S.drakhar = con((t, v) => { v = v || 1; const g = sal(JUG, v * .7, 1, 4, 3.4); if (!g) return; mu(g, 'trueno', t, { r: .55, lp: 700, v: .7 }); mu(g, 'resoplido', t + .25, { r: .3, lp: 1100, v: .9 }); mu(g, 'resoplido', t + 1.2, { r: .42, lp: 900, v: .6 }); mu(g, 'silbo', t, { r: .5, lp: 1200, v: .45, dur: 2.2 }); tono(g, t, 2.6, 'sawtooth', 58, 34, .35, .4); ruido(g, t, 2.6, 'bandpass', 300, 110, 1.5, .6); tono(g, t + .3, 2, 'triangle', 340, 120, .09, .5); });

  /* ------------------------------------------------------------------ piedra, derrumbes, campanas, puertas y mecanismos */
  S.piedra = con((t, p, v) => { v = v === undefined ? 1 : v; const g = sal(p, .72 * v, .5, 2, 2.6); if (!g) return; mu(g, 'escombro', t, { r: azar(.55, .72), v: .9 }); mu(g, 'piedritas', t + azar(.25, .5), { r: azar(.5, .75), v: .5 }); ruido(g, t, 1.5, 'lowpass', 420, 120, 2, .6); ruido(g, t, 1.2, 'bandpass', 900, 500, 3, .18); });
  S.retumbo = con((t, v) => { v = v === undefined ? .5 : v; const g = sal(JUG, v * .8, .4, 4, 6.5); if (!g) return; mu(g, 'trueno', t, { r: azar(.5, .62), lp: 500, v: 1 }); ruido(g, t, 2.8, 'lowpass', 130, 45, 1, .9); tono(g, t, 2.4, 'sine', 46, 28, .5, .5); for (let i = 0; i < 3; i++) mu(g, 'piedritas', t + azar(.5, 2.4), { r: azar(.7, 1.3), v: .18 }); });
  S.derrumbe = con((t, x, z, v) => { v = v || 1; const g = sal({ x, y: JUG.y, z }, 1.25 * v, .7, 4, 6); if (!g) return; const a = mu(g, 'derrumbe', t, { r: azar(.9, 1) }); mu(g, 'escombro', t + .5, { r: azar(.75, .9), v: .8 }); mu(g, 'trueno', t, { r: .6, lp: 300, v: .7 }); mu(g, 'piedritas', t + 1.6, { r: .7, v: .4 }); if (!a) { ruido(g, t, 2.6, 'lowpass', 700, 60, 1, 1); tono(g, t, 1.5, 'sine', 70, 28, .8, .03); } });
  S.campana = con((t, p, corta) => { const g = sal(p, .6, .9, 3, corta ? 1.6 : 5); if (!g) return; mu(g, 'gong', t, { r: .5, lp: 3200, v: .8, dur: corta ? 1.1 : 0 }); mu(g, 'gong', t + .02, { r: .752, lp: 2200, v: .3, dur: corta ? .8 : 0 }); [1, 2.02, 2.74, 4.1, 5.3].forEach((k, i) => tono(g, t, corta ? .9 : 4.5 / (1 + i * .5), 'sine', 196 * k, 196 * k * (corta ? .8 : .998), .3 / (i + 1))); });
  S.cuerno = con((t, x, z) => { const g = sal({ x, y: JUG.y, z }, 1.6, .9, 3, 2.6); if (!g) return; const r = vary(.02); tono(g, t, 2.2, 'sawtooth', 98 * r, 110 * r, .3, .3); tono(g, t, 2.2, 'square', 147 * r, 165 * r, .1, .4); });
  S.puerta = con((t, p, m) => { const mad = m === 'madera', g = sal(p, .7, .7, 2, 1.8); if (!g) return; const a = mu(g, mad ? 'puerta_madera' : 'puerta_acero', t, { r: vary(.06) }); if (mad) { mu(g, 'puerta_madera', t + .12, { r: azar(.45, .56), v: .6 }); mu(g, 'puerta_madera_golpe', t + .85, { r: .8, v: .45 }); } else { mu(g, 'puerta_acero', t + .18, { r: .6, v: .6 }); mu(g, 'puerta_acero_golpe', t + .8, { r: .75, v: .55 }); } if (!a) { ruido(g, t, .5, 'bandpass', mad ? 500 : 900, 250, 4, .8); tono(g, t + .4, .25, 'sine', 120, 50, .6); } });
  S.cuerda = con((t, e) => { const g = sal(e, .5, .2, undefined, .4); if (!g) return; mu(g, 'mec_0', t, { r: .8, v: .5 }); mu(g, 'paso_tabla_0', t + .004, { r: 1.7, v: .5 }); tono(g, t, .16, 'triangle', 330 * vary(.05), 120, .7); ruido(g, t, .06, 'highpass', 2000, 1200, 1, .3); });
  S.torno = con((t, x, z) => { const g = sal({ x, y: JUG.y + 3, z }, .75, .6, 2, 2.6); if (!g) return; const a = mu(g, 'cadena', t, { r: vary(.05), v: .9 }); mu(g, 'puerta_acero_golpe', t + azar(.1, .4), { r: .7, v: .3 }); for (let i = 0; i < 5; i++) tono(g, t + i * .4, .09, 'square', 180, 120, a ? .08 : .22); if (!a) ruido(g, t, 2.2, 'bandpass', 240, 260, 4, .7); });
  S.bengala = con((t) => { const g = sal(JUG, .5, .35, 3, 3.2); if (!g) return; mu(g, 'fogonazo', t, { v: .7 }); mu(g, 'bengala', t + .02, { v: .9 }); ruido(g, t, 3, 'highpass', 2600, 3400, 1, .45); });
  S.toma = con((t) => { const g = sal(JUG, .45, .1, 3, .3); if (!g) return; ruido(g, t, .14, 'bandpass', 1700 * vary(.15), 900, 1, .7); mu(g, 'mec_1', t + .06, { r: azar(.7, 1), v: .3 }); tono(g, t + .05, .1, 'triangle', 520, 640, .14); });

  /* ------------------------------------------------------------------ armas de fuego */
  const TIRO = { pistola: [.7, 1], revolver: [.76, .9], mannlicher: [.82, 1], sten: [.64, .35] };
  const pararRec = () => { if (REC) { cortar(REC.g._q); REC = null; } };
  const casquillo = (t, v) => { const g = sal(JUG, v || .12, .4, 1, t - C.currentTime + .4); if (g) mu(g, 'casquillo', t, { r: azar(.85, 1.15) }); };
  S.tiro = con((t, e, p) => { const T_ = TIRO[p] || TIRO.revolver, mio = e === JUG, auto = p === 'sten'; if (mio) pararRec(); const g = sal(e, T_[0] * vary(.08), T_[1], mio ? 3 : 2, auto ? .5 : 1.4); if (!g) return;
    let a;
    if (auto) { turno = (turno + 1) % 3; a = mu(g, 'sten_tiro', t, { r: vary(.035) }); if (cola) { try { cola.stop(); } catch (err) { } } cola = mu(g, 'sten_cola', t + .12, { r: vary(.03), v: .8 }); if (turno !== 1) mu(g, 'eco', t + .09, { r: 1.05, lp: 2000, v: .14 }); }
    else if (p === 'mannlicher') { a = mu(g, 'fusil', t, { r: vary(.03) }); mu(g, 'fusil', t + .004, { r: .55, lp: 420, v: .55 }); mu(g, 'eco', t + .1, { r: azar(.62, .7), lp: 2400, v: .55 }); mu(g, 'eco', t + .38, { r: .55, lp: 1100, v: .28 }); }
    else if (p === 'pistola') { mu(g, 'fogonazo', t, { r: 1.3, v: .3, dur: .1 }); a = mu(g, 'pistola', t + .035, { r: .74 * vary(.04) }); mu(g, 'fusil', t + .035, { r: .5, lp: 600, v: .5 }); mu(g, 'eco', t + .14, { r: .66, lp: 2000, v: .5 }); mu(g, 'eco', t + .46, { r: .55, lp: 900, v: .25 }); }
    else { a = mu(g, 'pistola', t, { r: 1.0 * vary(.04) }); mu(g, 'fusil', t, { r: .85, lp: 700, v: .3 }); mu(g, 'eco', t + .09, { r: azar(.74, .86), lp: 2600, v: .45 }); }
    if (!a) { ruido(g, t, auto ? .09 : .3, 'lowpass', 4200, 300, .7, 1); tono(g, t, auto ? .07 : .18, 'sine', 160, 45, .9, .002); }
    if (p === 'mannlicher') S.cerrojo(); else if (auto && mio && turno === 0) casquillo(t + .5, .09); });

  /* mecánica: cada evento en el segundo de la animación (MANEJO en 35_manos.js). [s, muestra, volumen, tono] */
  const RECARGAS = {
    revolver: [[.08, 'mec_1', .6, .9], [.29, 'mec_1', .8, 1.2], [.43, 'mec_2', .45, 1.3]],
    mannlicher: [[.06, 'mec_1', .6, .8], [.3, 'mec_2', .9, .9], [.32, 'mec_corre', .8, 1.05], [1.46, 'mec_corre', .9, .8], [1.64, 'mec_0', .6, 1.3], [2.2, 'mec_corre', .8, 1.2], [2.43, 'mec_0', 1, .9]],
    sten: [[.41, 'sten_saca', .9, 1], [1.7, 'sten_mete', 1, 1]], sten_vacia: [[.4, 'sten_saca_v', .9, 1], [1.69, 'sten_mete_v', 1, 1], [2.08, 'sten_cerrojo', .95, 1.12]], /* vacía: además monta el cerrojo */
    pistola: [[.4, 'mec_1', .5, .7], [1.56, 'mec_corre', .7, .7], [1.6, 'carne', .25, 1.5], [2.15, 'mec_corre', .7, .74], [2.19, 'carne', .25, 1.55], [2.72, 'mec_corre', .7, .68], [2.76, 'carne', .3, 1.45], [3.4, 'mec_0', 1, .85]],
    ballesta: [[.14, 'mec_1', .4, .7], [1.06, 'mec_0', 1, .7], [1.62, 'paso_tabla_1', .35, 1.8], [2.0, 'mec_1', .6, 1.1]]
  };
  const chasquido = (g, t, v, f) => { ruido(g, t, .035, 'highpass', f, f * .7, 2, v); tono(g, t, .04, 'square', f * .22, f * .13, .12 * v); };
  S.recarga = con((t, p) => { pararRec(); const L = RECARGAS[p === 'sten' && !JUG.bal ? 'sten_vacia' : p] || RECARGAS.revolver, fin = L[L.length - 1][0] + (p === 'sten' ? .8 : .3), g = sal(JUG, .27, .08, 3, fin); if (!g) return; REC = { g, fin: t + fin };
    L.forEach(([d, id, v, r]) => { if (!mu(g, id, t + d, { r: r * vary(.03), v, dur: id === 'carne' ? .12 : 0 })) chasquido(g, t + d, v, 2200 * r); });
    if (p === 'ballesta') { tono(g, t + .37, .69, 'sawtooth', 90, 210, .1, .1); ruido(g, t + .37, .69, 'bandpass', 500, 900, 8, .25); }
    if (p === 'pistola') ruido(g, t + .7, .55, 'highpass', 5200, 3800, 1, .2);
    if (p === 'mannlicher') casquillo(t + .8, .08); });
  S.cerrojo = con((t) => { const g = sal(JUG, .26, .1, 3, 1); if (!g) return; [[.37, 'mec_2', .9, 1], [.39, 'mec_corre', .9, 1.15], [.57, 'mec_corre', .8, 1.35], [.73, 'mec_0', 1, 1]].forEach(([d, id, v, r]) => { if (!mu(g, id, t + d, { r: r * vary(.03), v, dur: id === 'mec_corre' ? .14 : 0 })) chasquido(g, t + d, v, 2100 * r); }); casquillo(t + .95, .12); });
  S.clic = con((t) => { const g = sal(JUG, .46, .05, 3, .2); if (!g) return; if (!mu(g, 'mec_0', t, { r: 1.45 * vary(.05), v: .8 })) chasquido(g, t, 1, 2600); mu(g, 'mec_1', t + .045, { r: 1.2, v: .35 }); });

  /* ------------------------------------------------------------------ voces habladas (en cola, sin pisarse) */
  const hablar = con((t, id, e) => { const n = 'v_' + id; if (!crudo[n]) return 0; const dur = bufs[n] ? bufs[n].duration : crudo[n].length / 5000, espera = Math.max(0, voces - t), ini = t + espera; voces = ini + dur + .3;
    cargar(n, () => setTimeout(con((t2) => { if (!bufs[n]) return; const g = sal(e, 1.5, .22, 4, bufs[n].duration); if (g) mu(g, n, t2); delete bufs[n]; }), Math.max(0, ini - C.currentTime) * 1000)); return espera; });
  S.habla = (id, e) => hablar(id, e) || 0;

  /* ------------------------------------------------------------------ ambiente */
  const lazo = (id, v, pan) => { let L = lazos[id]; if (!L) { if (!(v > .001) || !bufs[id]) return; const s = C.createBufferSource(); s.buffer = bufs[id]; s.loop = true; s.loopStart = P; s.loopEnd = P + BUCLES[id]; const g = C.createGain(); g.gain.value = 0; let o = s; s.connect(g); o = g; let pn = null; if (C.createStereoPanner) { pn = C.createStereoPanner(); o.connect(pn); o = pn; } o.connect(G); s.start(C.currentTime, P + R() * BUCLES[id]); L = lazos[id] = { s, g, pn }; }
    L.g.gain.setTargetAtTime(v * AMB, C.currentTime, id === 'amb_fuego' ? .25 : 1.3); if (L.pn && pan !== undefined) L.pn.pan.setTargetAtTime(pan, C.currentTime, .15); };
  /* capas por zona [galería, abismo, orun, viento, agua], cuánto eco, y sucesos sueltos (repetidos = más probables) */
  const ZONAS = {
    jaula: { c: [.3, 0, 0, .22, 0], rv: .55, s: ['madera', 'madera', 'metal', 'piedrita'] },
    galeria: { c: [.5, 0, 0, 0, 0], rv: .75, s: ['goteo', 'goteo', 'goteo', 'madera', 'madera', 'piedrita', 'piedrita', 'metal'] },
    cueva: { c: [.32, 0, 0, 0, .06], rv: .9, s: ['goteo', 'goteo', 'goteo', 'piedrita', 'piedrita'] },
    orun: { c: [.14, 0, .34, 0, 0], rv: 1, s: ['goteo', 'eco_metal', 'piedrita'] },
    humedo: { c: [0, 0, .2, 0, .26], rv: 1.05, s: ['goteo', 'goteo', 'goteo', 'goteo', 'piedrita'] },
    abismo: { c: [0, .6, .1, .1, 0], rv: 1.3, s: ['caida', 'caida', 'lejano', 'goteo'] },
    estacion: { c: [.26, .2, 0, 0, 0], rv: 1.1, s: ['metal', 'metal', 'eco_metal', 'madera', 'goteo'] },
    chimenea: { c: [0, 0, .08, .5, .05], rv: .55, s: ['alondra', 'goteo', 'piedrita'] }
  };
  const SUCESO = {
    goteo: (g, t) => { const f = azar(1100, 2100); tono(g, t, .09, 'sine', f, f * .45, .5); if (R() < .4) tono(g, t + azar(.12, .4), .07, 'sine', f * 1.3, f * .6, .2); },
    madera: (g, t) => { if (!mu(g, 'puerta_madera', t, { r: azar(.32, .5), lp: 1500, v: .8 })) tono(g, t, .5, 'sawtooth', 110, 70, .2, .1); if (R() < .5) mu(g, 'puerta_madera', t + azar(.6, 1.1), { r: azar(.4, .6), lp: 1200, v: .4 }); },
    piedrita: (g, t) => { if (!mu(g, 'piedritas', t, { r: azar(.6, 1.4), v: .5 })) ruido(g, t, .1, 'highpass', 2500, 1500, 1, .3); if (R() < .4) mu(g, 'paso_grava_' + (R() * 4 | 0), t + azar(.3, .7), { r: azar(1.1, 1.5), v: .35 }); },
    metal: (g, t) => { const id = elige(['metal', 'alambre', 'puerta_acero_golpe']); if (!mu(g, id, t, { r: azar(.3, .55), lp: 2200, v: .6 })) tono(g, t, .8, 'triangle', 240, 236, .15); },
    eco_metal: (g, t) => { if (!mu(g, 'gong', t, { r: azar(.24, .4), lp: 1100, v: .45 })) tono(g, t, 1.6, 'sine', 180, 178, .2, .1); },
    caida: (g, t) => { mu(g, 'piedritas', t, { r: azar(.8, 1.1), v: .55 }); mu(g, 'escombro', t + azar(1.1, 1.9), { r: azar(.5, .65), lp: 800, v: .45 }); },
    lejano: (g, t) => { if (!mu(g, 'trueno', t, { r: azar(.38, .5), lp: 240, v: .8 })) ruido(g, t, 2.5, 'lowpass', 120, 40, 1, .6); },
    alondra: (g, t) => { mu(g, 'alondra', t, { r: vary(.05), v: .35, lp: 5000 }); }
  };
  const suceso = con((t, n, p) => { const g = sal(p, n === 'lejano' ? 1 : .55, 1.1, 0, n === 'lejano' ? 8 : 3); if (g) SUCESO[n](g, t); });
  const papel = (t, v) => { const g = sal(JUG, v, .05, 3, .5); if (!g) return; ruido(g, t, .13, 'bandpass', 2600, 1700, .8, .6); ruido(g, t + .1, .2, 'bandpass', 3800 * vary(.2), 2000, .8, .45); ruido(g, t + .02, .2, 'lowpass', 500, 200, 1, .4); };
  /* cambios de estado que no tienen llamada propia: farol, venda, mochila y cuaderno */
  const vigilar = (t) => { const a = { farol: !!JUG.farol, venda: (JUG.saco || []).filter((i) => i.id === 'venda').length, panel: typeof UI !== 'undefined' && !UI.campamento ? UI.abiertoN || '' : '' };
    if (visto && EXP.activa) { if (a.farol !== visto.farol) { const g = sal(JUG, .3, .08, 3, .5); if (g) { mu(g, 'mec_1', t, { r: .75, v: .6 }); if (a.farol) ruido(g, t + .07, .25, 'bandpass', 700, 1500, 1, .5); } }
      if (a.venda < visto.venda && JUG.hp > visto.hp) { const g = sal(JUG, .34, .05, 3, 1.2); if (g) { ruido(g, t, .35, 'bandpass', 1800, 3600, 1.5, .7); ruido(g, t + .45, .5, 'bandpass', 900, 700, .7, .4); } }
      if (a.panel !== visto.panel) papel(t, a.panel ? .3 : .18); } a.hp = JUG.hp; visto = a; };

  S.cuadro = con((t, dt) => { const f = VELO.v / 100; amb.z.gain.setTargetAtTime(EXP.activa ? .012 + f * f * .13 + VELO.pulso * .05 : .012, t, .6); amb.o.forEach((o, i) => o.frequency.setTargetAtTime([55, 55.7, 82.6, 110.9][i] * (1 + VELO.fase * .035 * (i % 2 ? 1 : -.4)), t, 2)); amb.f.frequency.setTargetAtTime(130 + VELO.fase * 60 + (M.ce[ix(JUG.x, JUG.z)] - JUG.y > 12 ? 90 : 0), t, 1);
    if (REC && JUG.recarga <= 0 && t < REC.fin - .35) pararRec(); if (REC && t > REC.fin) REC = null; limpiar(); vigilar(t);
    const z = zona(JUG.x, JUG.y, JUG.z), Z = ZONAS[z], c = Z.c; if (z !== zPrev) { zPrev = z; sig = Math.min(sig, azar(1.5, 4)); RVG.gain.setTargetAtTime(Z.rv * .9, t, .8); }
    lazo('amb_galeria', c[0]); lazo('amb_abismo', c[1]); lazo('amb_orun', c[2] + (EXP.activa ? VELO.fase * .05 : 0)); lazo('amb_viento', c[3]);
    lazo('amb_agua', Math.max(c[4], .5 / (1 + ((JUG.x - 22.5) ** 2 + (JUG.z - 24.5) ** 2) * .08) * (JUG.y < -10 ? 1 : 0)));
    /* llama más cercana: braseros, fogón y faroles fijos */
    let bd = 1e9, b = null; for (const q of M.fuegos || []) { const d = (q[0] - JUG.x) ** 2 + (q[2] - JUG.z) ** 2 + (q[1] - JUG.y - 1.5) ** 2 * 2; if (d < bd) { bd = d; b = q; } }
    let fv = 0, fp = 0; if (b && bd < 144) { fv = .75 / (1 + bd * .11); fp = cl(((b[0] - JUG.x) * Math.cos(JUG.yaw) - (b[2] - JUG.z) * Math.sin(JUG.yaw)) / (Math.sqrt(bd) + 1.5), -.8, .8); } lazo('amb_fuego', fv, fp);
    /* sucesos sueltos, con silencios largos */
    sig -= dt; if (sig <= 0) { sig = azar(5, 15); if (R() < .82) { const a = R() * 6.28, r = azar(4, 11), n = elige(Z.s); suceso(n, { x: JUG.x + Math.cos(a) * r, y: JUG.y + (n === 'goteo' ? 0 : 1), z: JUG.z + Math.sin(a) * r }); } } });
  S.pausa = (p) => { if (C) p ? C.suspend() : C.resume(); };
  /* diagnóstico para las pruebas */
  S._diag = () => ({ voces: V.filter((q) => !q.cortada && q.fin >= C.currentTime).length, decodificadas: Object.keys(bufs), crudo: Object.keys(crudo), lazos: Object.keys(lazos), zona: zPrev, contexto: C });
  return S;
})();
