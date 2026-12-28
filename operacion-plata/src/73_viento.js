/* VIENTO Y CLIMA QUE SE OYE · grabaciones: una tormenta de verdad, lluvia sobre techo y las muestras del banco (tools/lazos_audio.py). Nada se genera por código.
   Lee CLIMA (31_clima.js): vel en m/s con la ráfaga, vx/vz, raf, lluvia, nieve, tierra, tor y dentro. Sin CLIMA, la campaña del Plata usa su propio viento por capítulo y las demás quedan como estaban. */
'use strict';
const VIENTO = (() => {
  const V = { w: 0, raf: 0, lluvia: 0, nieve: 0, tierra: 0, capas: {}, propio: 0, ov: null };
  /* lo que sopla cuando no hay CLIMA: capítulo del Plata → [fuerza 0-1, hojas, lona] */
  const PLATA = [[.22, 0, .1], [.55, 0, .6], [.45, 0, .3], [.3, .15, .15], [.32, .1, .2], [.34, .1, .2], [.48, .8, .35], [.52, .15, .25], [.5, .1, .8]];
  /* cuánto entra del viento según dónde está uno: [volumen, corte del filtro, rendijas] */
  const SITIO = { campo: [1, 18000, .5], sierra: [1.1, 18000, .6], agua: [1, 16000, .7], calle: [.85, 9000, 1], zanja: [.6, 3200, .6], nave: [.34, 1100, .9], cuarto: [.24, 700, 1], chapa: [.3, 520, .8], abierto: [1.05, 18000, .5], madera: [.24, 800, 1], bodega: [.2, 500, 1], tunel: [.3, 900, 1] };
  let bus = null, filtro = null, de = null;
  const red = (C, E) => { if (de === C) return; de = C; bus = C.createGain(); filtro = C.createBiquadFilter(); filtro.type = 'lowpass'; filtro.Q.value = .3; filtro.frequency.value = 18000; bus.connect(filtro); filtro.connect(E); for (const k in V.capas) delete V.capas[k]; };
  /* capa: nombre → buffer + filtro + volumen + paneo. Se crea cuando hace falta y se apaga sola si queda muda */
  const capa = (C, nom, b, tipo, fr, q) => { const s = C.createBufferSource(), f = tipo ? C.createBiquadFilter() : null, g = C.createGain(), p = C.createStereoPanner ? C.createStereoPanner() : null; s.buffer = b; s.loop = true; g.gain.value = 0; let o = s; if (f) { f.type = tipo; f.frequency.value = fr; f.Q.value = q || .7; s.connect(f); o = f; } o.connect(g); if (p) { g.connect(p); p.connect(bus); } else g.connect(bus); s.start(0, Math.random() * s.buffer.duration); return V.capas[nom] = { s, f, g, p, mudo: 0 }; };
  let ahora = 0;
  const pon = (nom, v, b, tipo, fr, q, pan, rate, suave) => { const n = SON.nodo(); if (!n) return; let c = V.capas[nom]; if (v < .004) { if (!c) return; if (!c.mudo) { c.mudo = RELOJ; c.g.gain.setTargetAtTime(0, ahora, .4); } else if (RELOJ - c.mudo > 3 || RELOJ < c.mudo) { try { c.s.stop(); } catch (e) { } c.g.disconnect(); delete V.capas[nom]; } return; }
    if (!c) { const m = SON.muestra(b); if (!m) return; c = capa(n.C, nom, m, tipo, fr, q); } c.mudo = 0; const s = suave || .18; c.g.gain.setTargetAtTime(v, ahora, s); if (c.f && fr) c.f.frequency.setTargetAtTime(fr, ahora, s); if (c.p && pan !== undefined) c.p.pan.setTargetAtTime(pan, ahora, .3); if (rate) c.s.playbackRate.setTargetAtTime(rate, ahora, .3); };
  V.parar = () => { for (const k in V.capas) { SON.apaga(V.capas[k]); delete V.capas[k]; } V.w = V.raf = 0; SON.pesa('viento', 1); };
  let t = 0, rafQ = 0, arriba = 0, crujido = 3, rumbo = 0, fase = 0;
  const paso_ = (dt) => {
    if ((t -= dt) > 0) return; t = .09; const n = SON.nodo(); if (!n) return; ahora = n.C.currentTime;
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
    /* el cuerpo del viento: dos tramos de la misma tormenta, uno a cada lado; con la ráfaga entra más y se abre */
    pon('viento_a', W * (.55 + raf * .5) * 1.5, 'w_viento', 'lowpass', 900 + 5200 * W, .4, cl(pan * .6 - .3, -1, 1), .97 + raf * .06, .4);
    pon('viento_b', W * (.35 + raf * .75) * 1.3, 'w_viento2', 'lowpass', 700 + 6000 * W, .4, cl(pan * .6 + .35, -1, 1), 1.02, .5);
    /* hojas, pasto y tierra que corre: el soplido agudo de la muestra de viento */
    const ho = P ? P[1] : OIDO.n === 'campo' || OIDO.n === 'abierto' ? .5 : .15, ti = V.tierra * (.35 + W); pon('hojas', alta ? ho * g * W * .5 + ti * .25 : 0, 'viento', 'highpass', 1900 + raf * 500, .5, pan * .5, 1, .5);
    /* ventisca: la misma, más abierta, va y viene con la ráfaga */
    pon('ventisca', V.nieve * W * (.3 + raf * .7), 'viento', 'highpass', 700, .5, pan, .94, .4);
    /* lluvia: sobre la calle o el pasto; sobre chapa; y desde adentro del casco, que retumba */
    const ll = V.lluvia, techo = /cuarto|nave|madera|bodega|tunel/.test(OIDO.n);
    pon('lluvia', SON.enAmbiente('lluvia') ? 0 : ll * (casco ? .1 : techo ? .15 : .6), 'lluvia', null, 0, 0, 0, 1, .5);
    pon('ll_techo', ll * (casco ? .7 : techo || OIDO.n === 'chapa' || JUG.st === 'lancha' || JUG.st === 'torreta' ? .55 : OIDO.n === 'calle' ? .15 : 0), 'w_techo', 'lowpass', casco ? 900 : techo ? 2600 : 9000, .5, .2, 1, .5);
    /* la muestra de viento del capítulo respira con las rachas */
    SON.pesa('viento', .45 + raf * .9 + W * .3);
    /* al levantarse una ráfaga: el soplido del banco, desde donde viene; y después crujen cosas */
    const sube = raf > .55 && W > .35; if (sube && !arriba && RELOJ - rafQ > 3.5) { rafQ = RELOJ; if (SON.hay('rafaga_viento')) SON.dir('rafaga_viento', rumbo, k * (.12 + W * .22), corte, 0, ra(.85, 1.15)); if ((V.nieve > .2 || V.lluvia > .6) && SON.hay('trueno_c') && R() < .09) SON.dir(SON.una(['trueno', 'trueno_b', 'trueno_c'], 'trueno_c'), rumbo + 1, .14, 700, ra(.2, 1.5), ra(.8, 1)); } arriba = sube;
    if ((crujido -= .09) < 0) { crujido = ra(2.5, 7); if (W > .5 && raf > .3) { const q = OIDO.n === 'chapa' || casco || JUG.st === 'lancha' ? 'cr_chapa' + (1 + (R() * 3 | 0)) : R() < .2 ? 'd_alambre' : 'cr_madera' + (R() < .5 ? 1 : 2); if (SON.hay(q)) SON.dir(q, rumbo + ra(-1.4, 1.4), .05 + W * .08, Math.min(corte, 6000), ra(0, .4)); } }
    if (V.tierra > .25 && raf > .5 && R() < .06 && SON.hay('escombro4')) SON.dir('escombro4', rumbo, V.tierra * .08, 3000);
  };
  const oido = pasoOido; pasoOido = function (dt) { oido(dt); paso_(dt); };
  const callar = SON.callar; SON.callar = () => { callar(); V.parar(); };
  return V;
})();
