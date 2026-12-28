/* MEZCLA Y ESPACIO · categorías con volumen propio, límite de voces con prioridad y robo sin chasquido, HRTF para lo cercano, oclusión por paredes,
   bordes limpios al reproducir y reverberación que pasa de un lugar a otro sin hueco. Lo usa SON (70_audio.js); no crea otro AudioContext. Medición: tools/audio_mide.cjs */
'use strict';
Object.assign(AJ, { vArm: 1, vExp: 1, vPas: 1, vAmb: 1, vUI: 1 });   /* volumen por categoría; lo guardado en el dispositivo lo pisa al arrancar */
const MEZ = (() => {
  const M = { bus: {}, banda: null, cuenta: { pedidos: 0, robadas: 0, descartadas: 0, hrtf: 0, tapados: 0 } };
  let C = null, habla = 0, voces = [];
  /* categorías: a cuál va cada nombre */
  const CAT = [['exp', /^(ex|exl|exg|exmetal|exbarco|naval|mort|art_|silb|trueno|carga($|_))/], ['arm', /^(fusil|mann|fz_|mg|steyr|t99|pistola|subfusil|rec_|cerrojo|vaina|wz|rebote|bayo|g_|tanque_tiro|blind|imp_|chasq|bu_tambor|bu_fuera|bu_dentro)/],
    ['pas', /^((tierra|piedra|madera|metal|nieve|vadeo|pasto|blando|barro)\d*$|caida)/], ['ui', /^(papel|tecla|equipo|radio|click)/],
    ['amb', /^(a_|d_|cr_|cruje|campana|relincho|galope|tropel|voces|viento|rafaga|olas|lluvia|fuego|grillos|ranas|avion|motor|tanque|m_|w_|vk_|bu_|alarma|silbato|barco)/]];
  M.cat = (n) => { for (const [c, r] of CAT) if (r.test(n)) return c; return 'efe'; };
  const AJUSTE = { arm: 'vArm', exp: 'vExp', pas: 'vPas', amb: 'vAmb', ui: 'vUI' };
  /* cuánto baja cada una mientras alguien habla (además del bus de efectos): la orden se entiende en pleno combate */
  const DUCK = { arm: .8, exp: .7, amb: .7, pas: .85, ui: 1, efe: .85 };
  M.arma = (ctx, E, sale) => { C = ctx; voces = []; for (const k in DUCK) { const g = M.bus[k] = C.createGain(); g.connect(E); } M.banda = C.createGain(); M.banda.connect(sale); };
  M.vol = () => { if (!C) return; const t = C.currentTime, tau = habla ? .08 : .3; for (const k in DUCK) M.bus[k].gain.setTargetAtTime((AJUSTE[k] ? AJ[AJUSTE[k]] : 1) * (habla ? DUCK[k] : 1), t, tau); M.banda.gain.setTargetAtTime(AJ.musica * .684 * (habla ? .6 : 1), t, habla ? .15 : .5); };
  M.habla = (on) => { if (habla === (on ? 1 : 0)) return; habla = on ? 1 : 0; M.vol(); };
  M.destino = (n) => C ? M.bus[M.cat(n)] : null;

  /* ---------------- voces: límite por sonido, por categoría y total; si no hay lugar cae la de menor peso, con 25 ms de fundido */
  const TOTAL = [20, 28, 36], CUPO = { arm: [10, 14, 18], exp: [6, 8, 10], pas: [5, 8, 10], amb: [8, 10, 14], ui: [5, 6, 8], efe: [8, 10, 14] }, PESO = { exp: 4, arm: 3, ui: 3, efe: 2, pas: 1, amb: 1 };
  const corta = (q) => { q.fuera = 1; const t = C.currentTime, g = q.g.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); } g.setTargetAtTime(0, t, .006); try { q.s.stop(t + .03); } catch (e) { } M.cuenta.robadas++; };
  /* propio: sin posición (interfaz o arma del jugador). Devuelve la ficha de la voz o null si no entra */
  M.pide = (n, v, propio) => {
    M.cuenta.pedidos++; const cat = M.cat(n), cal = AJ.cal in TOTAL ? AJ.cal : 1, peso = PESO[cat] + Math.min(2, v * 3) + (propio ? 3 : 0);
    let total = 0, deCat = 0, deNom = 0; for (const q of voces) if (!q.fuera) { total++; if (q.cat === cat) deCat++; if (q.n === n) deNom++; }
    const sobra = deNom >= (propio ? 9 : 6) ? (q) => q.n === n : deCat >= CUPO[cat][cal] ? (q) => q.cat === cat : total >= TOTAL[cal] ? () => true : null;
    if (sobra) { let peor = null; for (const q of voces) if (!q.fuera && q.g && sobra(q) && (!peor || q.peso < peor.peso)) peor = q; if (!peor || peor.peso > peso || peor.peso === peso && C.currentTime - peor.t0 < .15) { M.cuenta.descartadas++; return null; } corta(peor); }
    const f = { n, cat, peso, t0: C.currentTime, s: null, g: null, fuera: 0, hrtf: 0 }; voces.push(f); return f;
  };
  M.libera = (f) => { const i = voces.indexOf(f); if (i >= 0) voces.splice(i, 1); };
  M.activas = () => voces.length;

  /* ---------------- bordes: silencio inicial que desfasa (recargas del banco), arranque en seco y final sin fundido. Solo en sonidos de una vez: los bucles no se tocan */
  const info = (b) => { if (b._b) return b._b; const x = b.getChannelData(0), sr = b.sampleRate; let i = 0; while (i < x.length - 1 && Math.abs(x[i]) < .004) i++; const off = i / sr > .08 ? i / sr - .02 : 0, i0 = off * sr | 0; let fin = 0; for (let k = Math.max(0, x.length - (sr * .004 | 0)); k < x.length; k++) fin = Math.max(fin, Math.abs(x[k])); return b._b = { off, ini: Math.abs(x[i0]) > .08, fin: fin > .015 }; };
  M.dispara = (s, g, v, r, tarda) => { const b = s.buffer, e = info(b), T = C.currentTime + (tarda || 0), fin = T + (b.duration - e.off) / r;
    if (e.ini) { g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + .002); } else g.gain.value = v;
    if (e.fin && fin - T > .03) { g.gain.setValueAtTime(v, fin - .008); g.gain.linearRampToValueAtTime(0, fin); }
    s.start(T, e.off); };

  /* ---------------- dónde suena: HRTF para lo cercano e importante (pocas a la vez), paneo simple para el resto, y lo de atrás un poco más opaco */
  const HRTF = [0, 6, 10];
  const lado = (x, y, z) => { const c = CAM.position, a = CAM.rotation.y, dx = x - c.x, dz = z - c.z; return { der: dx * Math.cos(a) - dz * Math.sin(a), frente: -dx * Math.sin(a) - dz * Math.cos(a), alto: y - c.y }; };
  M.atras = (x, z) => { const q = lado(x, 0, z), d = hyp(q.der, q.frente); return d > 2 && q.frente / d < -.35; };
  M.binaural = (f, x, y, z) => { if (!window.PannerNode || AJ.cal === 0 || f.cat === 'amb' || f.cat === 'ui') return null; const q = lado(x, y, z), d = Math.hypot(q.der, q.frente, q.alto); if (d > 14 || d < .6) return null;
    let n = 0; for (const o of voces) if (o.hrtf && !o.fuera) n++; if (n >= (HRTF[AJ.cal] || 6)) return null; f.hrtf = 1; M.cuenta.hrtf++;
    const p = C.createPanner(); p.panningModel = 'HRTF'; p.rolloffFactor = 0; if (p.positionX) { p.positionX.value = q.der / d; p.positionY.value = q.alto / d; p.positionZ.value = -q.frente / d; } else p.setPosition(q.der / d, q.alto / d, -q.frente / d);
    const k = C.createGain(); k.gain.value = 1.2; p.connect(k); return { entra: p, sale: k }; };

  /* ---------------- oclusión: rayos contra las paredes y el terreno. A lo sumo 8 consultas nuevas cada décima y se recuerdan 0,4 s.
     0 libre · 1 tapado a medias (se cuela por arriba) · 2 tapado */
  const memo = new Map(); let marca = -9, gasto = 0;
  const choca = (x, y, z) => { const c = CAM.position, dx = x - c.x, dy = y - c.y, dz = z - c.z, d = Math.hypot(dx, dy, dz); const rb = _rb, nx = _rn.x, ny = _rn.y, nz = _rn.z, r = rayo(c.x, c.y, c.z, dx / d, dy / d, dz / d, d - 1.2); _rb = rb; _rn.set(nx, ny, nz); /* sin pisarle el resultado a quien esté usando rayo() */ return r < d - 1.3; };
  M.tapa = (x, y, z) => { const c = CAM.position, d = hyp(x - c.x, z - c.z); if (d < 4 || d > 55 || !MUN.rej) return 0; const k = (x / 1.5 | 0) + ',' + (z / 1.5 | 0) + ',' + (c.x / 1.5 | 0) + ',' + (c.z / 1.5 | 0), m = memo.get(k), t = C.currentTime;
    if (m && t - m.t < .4 && t >= m.t) return m.v; if (t - marca > .1 || t < marca) { marca = t; gasto = 0; } if (gasto >= 8) return m ? m.v : 0; gasto++;
    const yy = y - MUN.alt(x, z) < .5 ? y + 1 : y; let v = 0; if (choca(x, yy, z)) v = choca(x, yy + 1.4, z) ? 2 : 1; if (v) M.cuenta.tapados++; if (memo.size > 200) memo.clear(); memo.set(k, { t, v }); return v; };

  /* ---------------- corte limpio de un bucle propio de otro módulo {s, g} */
  M.apaga = (h) => { if (!h || !h.s) return; const t = C.currentTime; try { h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, .012); h.s.onended = () => h.g.disconnect(); h.s.stop(t + .07); } catch (e) { } };

  /* ---------------- sala: dos convolvedores que se relevan en 0,6 s; el que sale se desconecta, así en régimen trabaja uno solo */
  let salas = [], cual = 0;
  M.sala = (RI, RG, b) => { if (!salas.length || salas[0].RI !== RI) { salas = [0, 1].map(() => ({ RI, en: C.createGain(), c: C.createConvolver(), t: 0, puesta: 0 })); for (const q of salas) { q.c.normalize = false; q.en.connect(q.c); q.en.gain.value = 0; } cual = 0; const q = salas[0]; q.c.buffer = b; q.en.gain.value = 1; RI.connect(q.en); q.c.connect(RG); q.puesta = 1; return; }
    const v = salas[cual], n = salas[cual = 1 - cual], t = C.currentTime; clearTimeout(n.t); clearTimeout(v.t); n.c.buffer = b; if (!n.puesta) { RI.connect(n.en); n.c.connect(RG); n.puesta = 1; }
    n.en.gain.cancelScheduledValues(t); n.en.gain.setTargetAtTime(1, t, .2); v.en.gain.cancelScheduledValues(t); v.en.gain.setTargetAtTime(0, t, .2);
    v.t = setTimeout(() => { if (v.puesta) { try { RI.disconnect(v.en); v.c.disconnect(); } catch (e) { } v.puesta = 0; } }, 2800); };
  return M;
})();
/* salas que faltaban (69c_lugares.js): descampado, casa de madera, bodega y túnel o cueva */
Object.assign(LUGARES, {
  abierto: { t: .7, lp: 2000, v: .36, dif: 20, eco: [[.09, .3], [.2, .16]] },
  madera: { t: .45, lp: 2500, v: 1.0, dif: 55, tono: [185, 292], eco: [[.006, .8], [.012, .65], [.019, .45], [.027, .3]] },
  bodega: { t: .7, lp: 1500, v: 1.2, dif: 45, eco: [[.009, .9], [.017, .75], [.029, .55], [.044, .35]] },
  tunel: { t: 1.8, lp: 2400, v: 1.25, dif: 30, eco: [[.018, .85], [.041, .75], [.069, .6], [.105, .45], [.16, .3]] }
});
/* nivel de las tomas del banco que quedaban muy por debajo del arma a la que acompañan (dB) */
const NIVEL_SON = { mann_b: 3, mann_c: 2.5, fusil_b: 2.5 };
SON.cuenta = MEZ.cuenta;
