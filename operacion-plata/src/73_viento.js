/* VIENTO Y CLIMA QUE SE OYE · capas hechas por código (no hay tramo que se repita a la vista del oído) más las muestras del banco.
   Lee CLIMA (31_clima.js): vel en m/s con la ráfaga, vx/vz, raf, lluvia, nieve, tierra, tor y dentro. Sin CLIMA, la campaña del Plata usa su propio viento por capítulo y las demás quedan como estaban. */
'use strict';
const VIENTO = (() => {
  const V = { w: 0, raf: 0, lluvia: 0, nieve: 0, tierra: 0, capas: {}, propio: 0, ov: null };
  /* lo que sopla cuando no hay CLIMA: capítulo del Plata → [fuerza 0-1, hojas, lona] */
  const PLATA = [[.22, 0, .1], [.55, 0, .6], [.45, 0, .3], [.3, .15, .15], [.32, .1, .2], [.34, .1, .2], [.48, .8, .35], [.52, .15, .25], [.5, .1, .8]];
  /* cuánto entra del viento según dónde está uno: [volumen, corte del filtro, rendijas] */
  const SITIO = { campo: [1, 18000, .5], sierra: [1.1, 18000, .6], agua: [1, 16000, .7], calle: [.85, 9000, 1], zanja: [.6, 3200, .6], nave: [.34, 1100, .9], cuarto: [.24, 700, 1], chapa: [.3, 520, .8] };
  const SR = 22050;
  /* ruido con color, con la cola fundida en el principio: el bucle no tiene costura */
  const ruido = (C, seg, color) => { const N = SR * seg | 0, F = SR / 2 | 0, x = new Float32Array(N + F), b = C.createBuffer(1, N, SR), y = b.getChannelData(0); let a = 0, p0 = 0, p1 = 0, p2 = 0, e = 0;
    for (let i = 0; i < N + F; i++) { const w = Math.random() * 2 - 1; if (color === 'grave') { a = (a + .02 * w) / 1.02; x[i] = a; } else if (color === 'rosa') { p0 = .99765 * p0 + w * .099; p1 = .963 * p1 + w * .2965; p2 = .57 * p2 + w * 1.0527; x[i] = p0 + p1 + p2 + w * .1848; } else x[i] = w; }
    for (let i = 0; i < N; i++) y[i] = x[i]; for (let i = 0; i < F; i++) { const k = i / F; y[i] = x[i] * Math.sqrt(k) + x[N + i] * Math.sqrt(1 - k); }
    for (let i = 0; i < N; i++) e += y[i] * y[i]; const g = .25 / Math.sqrt(e / N); for (let i = 0; i < N; i++) y[i] = cl(y[i] * g, -1, 1); return b; };
  /* golpecitos sueltos puestos en círculo (el que cae al final sigue al principio): gotas, granos de arena, lona que pega */
  const granos = (C, seg, n, f) => { const N = SR * seg | 0, b = C.createBuffer(1, N, SR), y = b.getChannelData(0); for (let k = 0; k < n; k++) { const i0 = Math.random() * N | 0, q = f(); for (let i = 0; i < q.n; i++) { const t = i / SR; y[(i0 + i) % N] += q.v * Math.exp(-t * q.d) * (q.f ? Math.sin(6.2832 * q.f * t) * (1 - q.r) + (Math.random() * 2 - 1) * q.r : Math.random() * 2 - 1) * Math.min(1, i / (q.a || 8)); } } let p = 0; for (let i = 0; i < N; i++) p = Math.max(p, Math.abs(y[i])); for (let i = 0; i < N; i++) y[i] *= .8 / (p || 1); return b; };
  const HECHO = {
    grave: (C) => ruido(C, 9, 'grave'), rosa: (C) => ruido(C, 7, 'rosa'), blanco: (C) => ruido(C, 5, 'blanco'),
    lona: (C) => granos(C, 7.3, 46, () => ({ n: SR * ra(.05, .16) | 0, v: ra(.25, 1), d: ra(22, 60), a: ra(60, 400) | 0 })),
    arena: (C) => granos(C, 4.1, 1500, () => ({ n: SR * .012 | 0, v: Math.random() ** 3, d: ra(350, 900), f: ra(1800, 5200), r: .6 })),
    gotas: (C) => granos(C, 5.3, 2600, () => ({ n: SR * .02 | 0, v: Math.random() ** 2.4, d: ra(220, 700), a: 3 })),
    chapa: (C) => granos(C, 6.1, 420, () => ({ n: SR * .09 | 0, v: Math.random() ** 1.8, d: ra(45, 110), f: ra(750, 3400), r: .25, a: 3 })),
    casco: (C) => granos(C, 5.7, 300, () => ({ n: SR * .14 | 0, v: Math.random() ** 1.6, d: ra(28, 70), f: ra(170, 620), r: .2, a: 6 }))
  };
  const bufs = {}; let bus = null, filtro = null, de = null;
  const red = (C, E) => { if (de === C) return; if (de) for (const k in bufs) delete bufs[k]; de = C; bus = C.createGain(); filtro = C.createBiquadFilter(); filtro.type = 'lowpass'; filtro.Q.value = .3; filtro.frequency.value = 18000; bus.connect(filtro); filtro.connect(E); for (const k in V.capas) delete V.capas[k]; };
  const buf = (C, n) => bufs[n] || (bufs[n] = HECHO[n](C));
  /* capa: nombre → buffer + filtro + volumen + paneo. Se crea cuando hace falta y se apaga sola si queda muda */
  const capa = (C, nom, b, tipo, fr, q) => { const s = C.createBufferSource(), f = tipo ? C.createBiquadFilter() : null, g = C.createGain(), p = C.createStereoPanner ? C.createStereoPanner() : null; s.buffer = buf(C, b); s.loop = true; g.gain.value = 0; let o = s; if (f) { f.type = tipo; f.frequency.value = fr; f.Q.value = q || .7; s.connect(f); o = f; } o.connect(g); if (p) { g.connect(p); p.connect(bus); } else g.connect(bus); s.start(0, Math.random() * s.buffer.duration); return V.capas[nom] = { s, f, g, p, mudo: 0 }; };
  let ahora = 0;
  let nuevas = 0; const pon = (nom, v, b, tipo, fr, q, pan, rate, suave) => { const n = SON.nodo(); if (!n) return; let c = V.capas[nom]; if (v < .004) { if (!c) return; if (!c.mudo) { c.mudo = RELOJ; c.g.gain.setTargetAtTime(0, ahora, .4); } else if (RELOJ - c.mudo > 3 || RELOJ < c.mudo) { try { c.s.stop(); } catch (e) { } c.g.disconnect(); delete V.capas[nom]; } return; }
    if (!c) { if (nuevas++) return; /* una capa nueva por vez: hacer el ruido no traba el cuadro */ c = capa(n.C, nom, b, tipo, fr, q); } c.mudo = 0; const s = suave || .18; c.g.gain.setTargetAtTime(v, ahora, s); if (c.f && fr) c.f.frequency.setTargetAtTime(fr, ahora, s); if (c.p && pan !== undefined) c.p.pan.setTargetAtTime(pan, ahora, .3); if (rate) c.s.playbackRate.setTargetAtTime(rate, ahora, .3); };
  V.parar = () => { for (const k in V.capas) { const c = V.capas[k]; try { c.s.stop(); c.g.disconnect(); } catch (e) { } delete V.capas[k]; } V.w = V.raf = 0; SON.pesa('viento', 1); };
  let t = 0, sil = 1200, rafT = 0, rafQ = 0, arriba = 0, crujido = 3, rumbo = 0, fase = 0;
  const paso_ = (dt) => {
    if ((t -= dt) > 0) return; t = .09; const n = SON.nodo(); if (!n) return; ahora = n.C.currentTime; nuevas = 0;
    const hay = typeof CLIMA !== 'undefined' && CLIMA, cap = CAPS[JUEGO.cap], plata = !cap.c && !cap.id, P = plata ? PLATA[JUEGO.cap] : null; if (!hay && !P) { V.parar(); return; } red(n.C, n.E);
    let vx, vz, raf, tor = 0, techado = 0; if (hay) { vx = CLIMA.vx || 0; vz = CLIMA.vz || 0; raf = CLIMA.raf || 0; tor = CLIMA.tor || 0; techado = CLIMA.dentro || 0; V.lluvia = CLIMA.lluvia || 0; V.nieve = CLIMA.nieve || 0; V.tierra = CLIMA.tierra || 0; }
    else { /* rachas propias: dos vaivenes lentos que casi nunca coinciden */ fase += .09; raf = cl(Math.sin(fase * .41) * .55 + Math.sin(fase * .173 + 2) * .55 + Math.sin(fase * 1.31) * .12, 0, 1); vx = 2.4 + P[0] * 3; vz = 1.6; V.lluvia = V.nieve = V.tierra = 0; }
    const vel = hyp(vx, vz), W = cl(hay ? vel / 12 + raf * .25 + tor * .35 : P[0] * .75 + raf * .35, 0, 1.25); V.w = W; V.raf = raf;
    /* dónde está uno: intemperie, calle, adentro, encerrado en el casco */
    const casco = JUG.st === 'veh', sit = SITIO[OIDO.n] || SITIO.campo; let k = sit[0], corte = sit[1]; const rend = sit[2]; if (casco) { k = .3; corte = 600; } else if (techado > .1 && k > .4) { k *= 1 - .45 * techado; corte = Math.min(corte, lerp(18000, 1400, techado)); } if (SON.sordo) { k *= .4; corte = Math.min(corte, 700); } if (RELOJ < VOZ.hasta) k *= .72; if (JUEGO.cap === 0 && plata) { k = Math.min(k, .3); corte = Math.min(corte, 600); }
    bus.gain.setTargetAtTime(k * (1 - .42 * cl(W - .2, 0, 1)) * (1 - .25 * Math.max(V.lluvia, V.tierra * .6)), ahora, .25); /* un temporal no puede tapar las voces */ filtro.frequency.setTargetAtTime(corte, ahora, .25);
    /* de dónde viene, respecto de la cámara */
    const vn = vel || 1, pan = vel > .1 ? SON.paneo(CAM.position.x - vx / vn * 40, CAM.position.z - vz / vn * 40) : 0; rumbo = Math.atan2(-vx, vz);
    const g = .3 + .7 * W, alta = AJ.cal > 0;
    pon('grave', W * W * 1.5 + W * .35, 'grave', 'lowpass', 110 + 330 * W, .6, pan * .3, 1);
    pon('cuerpo', W * (.3 + raf * .45), 'rosa', 'bandpass', 300 + 480 * W + 140 * Math.sin(ahora * .7), .75, pan * .75, .9 + raf * .15);
    /* silbido por cables, jarcias y rendijas: angosto, y el tono sube con la ráfaga (cambia despacio, como el de verdad) */
    const si = Math.max(0, W - .42) * rend; if ((rafT -= .09) < 0) { rafT = ra(.5, 1.6); sil = ra(820, 1350) * (1 + raf * .45); }
    pon('silbo', si * si * 1.7, 'rosa', 'bandpass', sil, 26, cl(pan + .45, -1, 1), 1.07, .5); if (alta) pon('silbo2', si * si * .8 * (1 - raf * .5), 'blanco', 'bandpass', sil * 1.62, 38, cl(pan - .5, -1, 1), .93, .8);
    /* hojas y pasto: el revoloteo es azar en el volumen */
    const ho = P ? P[1] : OIDO.n === 'campo' ? .5 : .15; pon('hojas', alta ? ho * g * W * (.25 + Math.random() * .75) * .8 : ho * W * .4, 'blanco', 'highpass', 2600 + raf * 900, .5, pan * .5, 1.1, .08);
    /* lona, banderas y capotes */
    const lo = P ? P[2] : .2; pon('lona', lo * Math.max(0, W - .2) * 1.7, 'lona', 'lowpass', 900 + 900 * raf, .7, cl(-pan * .6 + .25, -1, 1), .75 + W * .55);
    /* tierra que vuela y pega contra la chapa */
    const ti = V.tierra * (.35 + W); pon('arena', ti * .8, 'arena', 'highpass', 1200, .5, pan, .8 + W * .4); pon('arena_c', casco ? ti * .7 : 0, 'arena', 'bandpass', 2400, 2, -pan, 1.3);
    /* ventisca: cuchillada aguda que va y viene con la ráfaga */
    const ni = V.nieve * W; pon('ventisca', ni * (.35 + raf * .9), 'blanco', 'bandpass', 1500 + raf * 1600 + 300 * Math.sin(ahora * 1.7), 1.4, pan, 1, .25);
    /* lluvia: sobre la calle o el pasto; sobre chapa; y desde adentro del casco, que retumba */
    const ll = V.lluvia, techo = OIDO.n === 'cuarto' || OIDO.n === 'nave';
    pon('ll_aire', casco ? 0 : ll * (techo ? .25 : .9), 'rosa', 'highpass', techo ? 400 : 1300, .5, pan * .3, 1.2, .5);
    pon('ll_piso', casco ? 0 : ll * (techo ? .3 : .75), 'gotas', 'lowpass', techo ? 1600 : 7500, .5, -pan * .3, 1, .5);
    pon('ll_chapa', ll * (OIDO.n === 'chapa' || JUG.st === 'lancha' || JUG.st === 'torreta' ? .8 : OIDO.n === 'calle' ? .12 : 0), 'chapa', null, 0, 0, .35, 1, .5);
    pon('ll_casco', casco ? ll * 1.3 : 0, 'casco', null, 0, 0, 0, 1, .3);
    /* la muestra de lluvia del juego acompaña si el capítulo no la puso ya */
    if (ll > .05 && !SON.enAmbiente('lluvia') && SON.hay('lluvia')) { if (!V.llu) V.llu = SON.lazo('lluvia', 0, 1); SON.pon(V.llu, ll * (casco ? .08 : techo ? .12 : .3)); } else if (V.llu) { SON.para(V.llu); V.llu = null; }
    /* la muestra de viento del capítulo respira con las rachas */
    SON.pesa('viento', .45 + raf * .9 + W * .3);
    /* al levantarse una ráfaga: el soplido del banco, desde donde viene; y después crujen cosas */
    const sube = raf > .55 && W > .35; if (sube && !arriba && RELOJ - rafQ > 3.5) { rafQ = RELOJ; if (SON.hay('rafaga_viento')) SON.dir('rafaga_viento', rumbo, k * (.12 + W * .22), corte, 0, ra(.85, 1.15)); if ((V.nieve > .2 || V.lluvia > .6) && SON.hay('trueno_c') && R() < .09) SON.dir(SON.una(['trueno', 'trueno_b', 'trueno_c'], 'trueno_c'), rumbo + 1, .14, 700, ra(.2, 1.5), ra(.8, 1)); } arriba = sube;
    if ((crujido -= .09) < 0) { crujido = ra(2.5, 7); if (W > .5 && raf > .3) { const q = OIDO.n === 'chapa' || casco || JUG.st === 'lancha' ? 'cr_chapa' + (1 + (R() * 3 | 0)) : R() < .2 ? 'd_alambre' : 'cr_madera' + (R() < .5 ? 1 : 2); if (SON.hay(q)) SON.dir(q, rumbo + ra(-1.4, 1.4), .05 + W * .08, Math.min(corte, 6000), ra(0, .4)); } }
    if (V.tierra > .25 && raf > .5 && R() < .06 && SON.hay('escombro4')) SON.dir('escombro4', rumbo, V.tierra * .08, 3000);
  };
  const oido = pasoOido; pasoOido = function (dt) { oido(dt); paso_(dt); };
  const callar = SON.callar; SON.callar = () => { callar(); V.parar(); if (V.llu) { SON.para(V.llu); V.llu = null; } };
  SON.alAbrir.push((C) => Object.keys(HECHO).forEach((n, i) => setTimeout(() => buf(C, n), i * 90)));
  V.buf = buf; return V;
})();
