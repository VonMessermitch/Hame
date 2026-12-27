/* EL P-28 URUGUAYO SUENA A MÁQUINA · grabaciones del repositorio recortadas por tools/blindados_audio.py (banco/bu_*):
   motor por capas (ralentí, marcha, esfuerzo) que sigue la caja y el régimen, arranque a manija, apagado, tos del motor averiado, banda Kégresse sobre adoquín, asfalto, tierra o barro,
   manivela de torreta, tambores, vainas y balas en la chapa, por dentro y por fuera. Si el banco no bajó, todo suena como antes. No hay voces nuevas. */
'use strict';
const BLU = (() => {
  const M = { N: new Map(), ok: 0, marco: 0 };
  const CAPAS = ['ral', 'marcha', 'esf', 'manivela', 'banda', 'adoq', 'asfalto', 'mojado', 'tierra'];
  const PIEZAS = CAPAS.concat('arr', 'apaga', 'tos1', 'tos2', 'tos3', 'cambio1', 'cambio2', 'tambor1', 'tambor2', 'fuera1', 'fuera2', 'fuera3', 'dentro1', 'dentro2', 'dentro3').map((n) => 'bu_' + n);
  const ES = (v) => v.tipo === 'p28';
  /* se piden todas de una vez (así se precargan al aparecer el primer carro); mientras falte una, sigue el motor de siempre */
  const listo = () => { if (M.ok) return 1; let n = 0; for (const p of PIEZAS) if (SON.hay(p)) n++; return (M.ok = n === PIEZAS.length ? 1 : 0); };
  /* bucle sin chasquido: se descarta el relleno del MP3 y la cola se funde con el principio */
  const bucles = new Map(), bucle = (C, n) => { let o = bucles.get(n); if (o) return o; const a = SON.muestra(n); if (!a) return null; const sr = a.sampleRate, m = sr * .06 | 0, f = sr * .35 | 0, L = a.length - f - m * 2; o = C.createBuffer(1, L, sr); const x = a.getChannelData(0), y = o.getChannelData(0); for (let i = 0; i < L; i++) y[i] = x[i + m]; for (let i = 0; i < f; i++) { const k = i / f; y[i] = x[i + m] * Math.sqrt(k) + x[i + m + L] * Math.sqrt(1 - k); } bucles.set(n, o); return o; };
  const suelta = (k, h) => { try { h.s.stop(); } catch (e) { } h.g.disconnect(); M.N.delete(k); };
  /* una capa de un carro; con volumen cero se apaga sola y a los 1,2 s se suelta */
  const capa = (q, k, n, vol, rate, pan, lp) => {
    let h = M.N.get(k); const t = q.C.currentTime;
    if (!h) { if (vol < .006) return; const b = bucle(q.C, n); if (!b) return; const C = q.C; h = { s: C.createBufferSource(), f: C.createBiquadFilter(), g: C.createGain(), p: C.createStereoPanner ? C.createStereoPanner() : null, mudo: -1, marco: 0 }; h.s.buffer = b; h.s.loop = true; h.f.type = 'lowpass'; h.g.gain.value = 0; h.s.connect(h.f); h.f.connect(h.g); if (h.p) { h.g.connect(h.p); h.p.connect(q.E); } else h.g.connect(q.E); h.s.start(0, R() * b.duration); M.N.set(k, h); }
    h.marco = M.marco; if (vol < .006) { if (h.mudo < 0) h.mudo = t; else if (t - h.mudo > 1.2) return suelta(k, h); vol = 0; } else h.mudo = -1;
    h.g.gain.setTargetAtTime(vol, t, .08); h.s.playbackRate.setTargetAtTime(rate, t, .07); h.f.frequency.setTargetAtTime(lp, t, .1); if (h.p) h.p.pan.setTargetAtTime(pan, t, .1);
  };
  M.parar = () => { for (const [k, h] of M.N) suelta(k, h); };
  const estado = (v) => v.bu || (v.bu = { d: 99, yo: 0, on: -1, ta: -9, rpm: 0, gas: 0, carga: 0, emb: 0, m: 0, tos: 0, tosT: .5, tt: 0, suelo: 'adoq', duro: 1, st: 0, tapa: 0, ot: 0, tb: v.tam.b, tiros: 0, w: 0, lz: { bu: 1, v: 0, fin: 0 }, chapa: -9, k: CAPAS.reduce((o, n) => (o[n] = v.id + n, o), {}) });
  const oye = (v, n, alto, vol, va, tope) => { if (v.bu.d < tope) SON.en(n, v.x, v.y + alto, v.z, vol, va); };
  /* el suelo bajo el carro: adoquín, firme liso (asfalto), tierra o mojado */
  const mira = (v, B) => { const piso = MUN.piso ? MUN.piso(v.x, v.z, v.y) : 'tierra', liso = piso !== 'piedra' && piso !== 'madera' && MUN.tipoSuelo && MUN.tipoSuelo(v.x, v.z) === 'dura', moja = CLIMA.moja > .4; B.duro = piso === 'piedra' || piso === 'madera' || liso ? 1 : 0; B.suelo = !B.duro ? (moja ? 'mojado' : 'tierra') : liso ? 'asfalto' : 'adoq';
    /* oclusión: una pared entre el oído y el carro */ const dx = v.x - CAM.position.x, dy = v.y + 1.3 - CAM.position.y, dz = v.z - CAM.position.z, d = hyp(dx, dy, dz); B.tapa = 0; if (!B.yo && d > 5 && d < 70) { const a = v.caja.ray; v.caja.ray = 0; B.tapa = rayo(CAM.position.x, CAM.position.y, CAM.position.z, dx / d, dy / d, dz / d, d - 2.5, v.caja) < d - 2.6 ? 1 : 0; v.caja.ray = a; } };
  /* lo que pasa adentro del motor y la torreta, cuadro a cuadro */
  const vida = (v, B, dt) => {
    const av = Math.abs(v.v), vivo = v.hp > 0 && v.est !== 'abandonado';
    if (!vivo) { if (B.on === 1) oye(v, 'bu_apaga', .9, .9, .03, 80); B.on = 0; B.rpm = B.carga = 0; return; }
    if (B.on !== 1 && (B.yo || av > .3 || v.obj || v.rod && v.rod.length || v.via && v.vi < v.via.length)) { B.on = 1; if (av < .6) { B.ta = RELOJ; oye(v, 'bu_arr', .9, 1, .03, 80); } } else if (B.on < 0) B.on = 0;
    if (!B.on) return;
    let gas = v.sus.gas; const m = v.v < 0 ? 0 : v.sus.m, lo = CAMB[m][0] * .55, hi = Math.min(CAMB[m][1], 11.5);
    if (m !== B.m) { const sube = m > B.m; B.emb = sube ? .42 : .24; B.m = m; oye(v, sube ? 'bu_cambio1' : 'bu_cambio2', .9, B.yo ? .75 : .6, .06, 30); }
    let rpm = av < .15 ? gas * .25 : .16 + .84 * cl((av - lo) / (hi - lo), 0, 1); if (gas > .3 && av < 1.2) rpm = Math.max(rpm, .4);   /* al arrancar patina el embrague */
    if (B.emb > 0) { B.emb -= dt; rpm = .15; gas = 0; }
    /* motor averiado: tose, se ahoga y vuelve */ const mal = v.averia && v.averia.motor !== undefined ? +v.averia.motor : v.hum ? 1 : 0; B.tos = Math.max(0, B.tos - dt);
    if (mal > 0) { B.tosT -= dt; if (B.tosT <= 0) { B.tosT = ra(.3, 1.3) / (.5 + Math.min(1, mal) * .5); B.tos = ra(.1, .24); oye(v, 'bu_tos' + (1 + (R() * 3 | 0)), .8, .8, .08, 45); if (B.d < 45) { const s = Math.sin(v.yaw), c = Math.cos(v.yaw), l = v.D.l * .5; FX.h.pon(v.x - s * l, v.y + .75, v.z - c * l, -s * ra(.6, 1.4), ra(.3, .7), -c * ra(.6, 1.4), ra(.8, 1.5), .1, ra(.6, 1), 0x3c3a36, .34, .2, .7); } } }
    B.rpm += (rpm - B.rpm) * Math.min(1, dt * (rpm > B.rpm ? 7 : 4.5)); B.gas += (gas - B.gas) * Math.min(1, dt * 6); B.carga = cl(B.gas * .75 + B.rpm * .25 + Math.max(0, v.cab || 0) * 2, 0, 1);
  };
  /* torreta, tambores y vainas */
  const armas = (v, B, dt) => {
    B.w = Math.abs(v.tv || 0);
    const A = v.tam; if (A.rec > 0) { const t = REC_T - A.rec; if (B.tt < 1 && t >= .15) { B.tt = 1; oye(v, 'bu_tambor1', 1.9, .8, .03, 25); } if (B.tt < 2 && t >= 3.1) { B.tt = 2; oye(v, 'bu_tambor2', 1.9, .85, .03, 25); } } else B.tt = 0;
    const tiro = A.b < B.tb; B.tb = A.b;
    if (tiro && ++B.tiros % 4 === 0) oye(v, 'vaina' + (1 + (R() * 3 | 0)), 1.2, B.yo ? .5 : .25, .12, 14);
  };
  const L = [], orden = (a, b) => b.bu.yo - a.bu.yo || a.bu.d - b.bu.d;
  let reloj = 0;
  M.paso = (dt) => {
    L.length = 0; for (const v of VEH) if (ES(v)) L.push(v);
    if (!L.length) { if (M.N.size) M.parar(); return; } if (!listo()) return;
    for (const v of L) { const B = estado(v); B.yo = JUG.veh === v && (JUG.st === 'veh' || JUG.st === 'torreta') ? 1 : 0; B.d = B.yo ? 0 : hyp(v.x - CAM.position.x, v.z - CAM.position.z); B.st -= dt; if (B.st <= 0) { B.st = .25; mira(v, B); } B.ot += ((B.tapa ? 1 : 0) - B.ot) * Math.min(1, dt * 5); vida(v, B, dt); if (v.hp > 0) armas(v, B, dt); }
    reloj -= dt; if (reloj > 0) return; reloj = .045; const q = SON.nodo(); if (!q) return; M.marco++; L.sort(orden);
    const calla = SON.hablando || RELOJ < VOZ.hasta ? .55 : 1, plenos = AJ.cal ? 2 : 1;   /* con alguien hablando, los motores se hacen a un lado */
    for (let i = 0; i < L.length && i < 3; i++) {
      const v = L[i], B = v.bu, K = B.k, d = B.d, av = Math.abs(v.v), pleno = i < plenos, pan = B.yo ? 0 : SON.paneo(v.x, v.z);
      const att = d < 80 ? (B.yo ? 1.9 : 2.3) / (1 + d / 11) * cl(1.3 - d / 65, 0, 1) * (1 - .45 * B.ot) * calla : 0, lp = (B.yo ? 3200 : 13000 / (1 + d / 22)) * (1 - .9 * B.ot) + 800 * B.ot;
      const on = B.on === 1 ? cl((RELOJ - B.ta - 1.15) / .7, 0, 1) : 0, g = att * (av > .6 ? (B.on === 1 ? 1 : 0) : on) * (B.tos > 0 ? .25 : 1), r = B.rpm * (B.tos > 0 ? .7 : 1), c = B.carga, T_ = 1 + (v.num || 0) * .013;   /* cada P-28 apenas distinto: juntos no baten en fase */
      if (pleno) { capa(q, K.ral, 'bu_ral', g * .5 * (1 - .85 * tramo(r, .05, .45)), (.94 + r * .5) * T_, pan, lp); capa(q, K.marcha, 'bu_marcha', g * .7 * tramo(r, .04, .4) * (1 - c * .35), (.7 + r * .55) * T_, pan, lp); capa(q, K.esf, 'bu_esf', g * .7 * c * tramo(r, .05, .3), (.72 + r * .55) * T_, pan, lp); }
      else { capa(q, K.ral, 'bu_ral', g * .4 * (1 - tramo(r, .05, .3)), (.94 + r * .5) * T_, pan, lp); capa(q, K.marcha, 'bu_marcha', g * .6 * tramo(r, .05, .3), (.7 + r * .55) * T_, pan, lp); capa(q, K.esf, 'bu_esf', 0, 1, pan, lp); }
      /* rodado: aunque el motor esté apagado (empujado o en punto muerto) */
      const k = cl(av / 6, 0, 1), rod = av > .25 ? att * (.25 + .75 * k) : 0, vr = .8 + k * .35;
      capa(q, K.banda, 'bu_banda', rod * .6, .78 + k * .45, pan, lp);
      for (const s of ['adoq', 'asfalto', 'mojado', 'tierra']) capa(q, K[s], 'bu_' + s, pleno && (s === B.suelo || s === 'mojado' && B.duro && CLIMA.moja > .4) ? rod * (s === 'asfalto' ? .5 : s === 'adoq' ? .65 : .7) : 0, vr, pan, lp);
      capa(q, K.manivela, 'bu_manivela', pleno && d < 22 && v.hp > 0 ? (B.yo ? .5 : .35 / (1 + d / 5)) * tramo(B.w, .04, .35) * calla : 0, .65 + Math.min(B.w, .7) * .9, pan, 9000);
    }
    for (const [k, h] of M.N) if (h.marco !== M.marco) { h.g.gain.setTargetAtTime(0, q.C.currentTime, .1); if (h.mudo < 0) h.mudo = q.C.currentTime; else if (q.C.currentTime - h.mudo > 1.2) suelta(k, h); }
  };
  { const c = SON.callar; SON.callar = () => { c(); M.parar(); }; }
  /* el motor de siempre deja el lugar (solo cuando las grabaciones ya están) */
  { const p0 = pasoVeh; pasoVeh = function (dt) { if (M.ok) for (const v of VEH) if (ES(v) && v.est !== 'abandonado' && v.est !== 'destruido') { const B = estado(v); if (v.lz !== B.lz) { if (v.lz) SON.para(v.lz); v.lz = B.lz; } } p0(dt); }; }
  /* la mezcla del Plata pone orugas y motor de tanque cuando uno maneja: con el P-28 no van (mismo camino que ya usa el Vickers) */
  /* balas en la chapa: adentro retumba, afuera suena seco */
  { const p0 = danoVeh; danoVeh = function (v, d, tp, x, y, z, por) {
    if (!M.ok || tp !== 'bala' || !ES(v) || v.hp <= 0 || v.intocable) return p0(v, d, tp, x, y, z, por);
    const n = 1 + (R() * 3 | 0);
    if (v === JUG.veh && (JUG.st === 'veh' || JUG.st === 'torreta')) { const u = SON.ui; SON.ui = (q, vol, va) => /^(imp_metal|blind)/.test(q) ? u('bu_dentro' + n, vol * 1.5, .08) : u(q, vol, va); try { p0(v, d, tp, x, y, z, por); } finally { SON.ui = u; } return; }
    p0(v, d, tp, x, y, z, por); const B = estado(v); if (RELOJ - B.chapa > .12 || RELOJ < B.chapa) { B.chapa = RELOJ; SON.en('bu_fuera' + n, x === undefined ? v.x : x, v.y + 1.2, z === undefined ? v.z : z, .65, .1); } }; }
  { const p0 = paso; paso = function (dt) { p0(dt); M.paso(dt); }; }
  return M;
})();
