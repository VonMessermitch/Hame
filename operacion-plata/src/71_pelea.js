/* CUÁNDO SUENA LA MÚSICA DE COMBATE · cada tiro cercano suma calor, y el calor se va solo */
'use strict';
const PELEA = (() => {
  const P = { calor: 0, desc: 0 }, SUBE = 7, BAJA = .6, LEJOS = 75, TOPE = 112, DESCANSO = 40; let pidio = 0, frio = 0;
  P.tiro = (x, z) => { const d = hyp(x - JUG.x, z - JUG.z); if (d < LEJOS) P.calor = Math.min(30, P.calor + 1 - d / LEJOS * .6); };
  P.nueva = () => { P.calor = P.desc = pidio = frio = 0; };
  P.paso = (dt) => { P.calor *= Math.exp(-dt / 5); P.desc -= dt; if (!/^(formosa|mirinay)$/.test(CAPS[JUEGO.cap].c)) return; if (!pidio) { pidio = 1; SON.trae('quebracho_de_acero'); } const cine = JUG.st === 'cine', e = SON.enPelea(); SON.peleaCine(cine);
    if (!e) { if (!cine && P.desc <= 0 && P.calor > SUBE) SON.pelea(1); return; } if (e === 2) { P.desc = DESCANSO; return; }
    frio = P.calor < BAJA ? frio + dt : 0; if (frio > 4 || SON.peleaT() > TOPE) { frio = 0; SON.pelea(0); } };   /* dos vueltas y descansa: si la batalla sigue, vuelve más tarde */
  return P;
})();
/* MEZCLA DEL PLATA · capítulo por capítulo y fase por fase: la batalla de lejos por capas y en oleadas (con sus silencios), la lancha y el P-28 por dentro,
   orugas y ruedas, chapa que recibe, agua, y lo que pasa cuando algo revienta al lado. Las otras campañas reciben solo lo general (explosión cercana, orugas, casco). */
const MEZCLA = (() => {
  const M = { k: 0, golpe: 0, cap: -1 };
  /* art: artillería en el horizonte · fus: tiroteos lejanos · mg · mar: cañones de la flota · det: detalles que ubican el lugar [muestra, volumen] · det_s: cada cuántos segundos
     f: lo que cambia en cada fase (retomada). rumbo de la batalla: 0 = hacia -z (adelante al desembarcar) */
  const C = [
    { art: .12, fus: 0, mg: 0, mar: 0, lp: 420, det_s: [5, 11], det: [['cr_chapa1', .12], ['cr_chapa2', .12], ['cr_madera1', .1], ['d_gota', .1], ['d_cadena', .08], ['d_vapor', .07]] },
    { art: .5, fus: .35, mg: .3, mar: .8, lp: 2600, det_s: [6, 12], det: [['a_gaviota1', .12], ['a_gaviota3', .1], ['campana_barco', .08]] },
    { art: .55, fus: .8, mg: .6, mar: .55, lp: 2400, det_s: [8, 15], det: [['d_tiroteo', .14], ['campana_lejos', .1], ['a_gaviota2', .08], ['voces_b', .08]], f: [{}, { fus: 1 }, { mar: .3, voz: 1 }, { mar: .2, fus: .9 }] },
    /* III: amanecer en la ciudad que todavía no entiende: perros, campana, tiros sueltos; recién después se arma */
    { art: .25, fus: .22, mg: .12, mar: .2, lp: 1800, det_s: [5, 11], det: [['a_perro1', .12], ['a_perro3', .09], ['campana_lejos', .14], ['a_gaviota4', .07], ['d_puerta', .08], ['d_telefono', .06]], f: [{}, { art: .55, fus: .7, mg: .5 }, { art: .6, fus: .8, mg: .6 }] },
    { art: .7, fus: .8, mg: .8, mar: .15, lp: 2200, det_s: [7, 13], det: [['d_derrumbe', .12], ['a_perro2', .08], ['campana_lejos', .1], ['tanque_b', .1], ['d_rafaga_smg', .12]] },
    { art: .55, fus: 1, mg: .7, mar: .1, lp: 2600, det_s: [6, 12], det: [['d_tiroteo', .14], ['d_rafaga_smg', .13], ['d_derrumbe', .12], ['d_puerta2', .1], ['escombro2', .1], ['voces_b', .07], ['a_perro4', .06]], f: [{}, {}, { art: .7 }, { fus: .8 }, { art: .8, mg: .9 }] },
    { art: .3, fus: .4, mg: .35, mar: 0, lp: 1500, det_s: [5, 10], det: [['d_alondra', .13], ['d_rio', .12], ['a_caballo1', .09], ['a_caballo2', .08], ['a_vaca2', .06], ['a_oveja3', .05]], f: [{}, { art: .45, fus: .6 }, { art: .5, fus: .7, mg: .6 }] },
    { art: .45, fus: .45, mg: .35, mar: 0, lp: 1900, det_s: [7, 15], det: [['d_fuego', .14], ['d_derrumbe', .13], ['escombro3', .1], ['a_perro1', .07], ['campana_lejos', .09], ['d_alambre', .08]] },
    { art: .6, fus: .7, mg: .6, mar: .15, lp: 2100, det_s: [8, 16], det: [['campana_lejos', .13], ['d_fuego', .09], ['escombro1', .09], ['d_tiroteo', .1], ['voces_b', .06]], f: [{}, { art: .45 }, { art: .12, fus: .1, mg: 0, mar: 0, det: [['d_papeles', .1], ['cr_madera2', .12], ['campana_lejos', .08]] }] }
  ];
  /* orugas, motor por dentro y agua contra el casco: grabaciones (tools/lazos_audio.py). Antes se hacían por código y en el teléfono zumbaban */
  /* bucles propios: se crean al sonar y se sueltan si callan */
  const L = {};
  const rueda = (k, n, v, rate, x, z, lp) => { const q = SON.nodo(); let h = L[k]; if (!q) return; if (v < .004) { if (h) { h.g.gain.setTargetAtTime(0, q.C.currentTime, .15); if (!h.mudo) h.mudo = RELOJ; else if (RELOJ - h.mudo > 1.5 || RELOJ < h.mudo) { try { h.s.stop(); } catch (e) { } h.g.disconnect(); delete L[k]; } } return; }
    const t = q.C.currentTime; if (!h) { const b = SON.muestra(n); if (!b) return; h = L[k] = { s: q.C.createBufferSource(), f: q.C.createBiquadFilter(), g: q.C.createGain(), p: q.C.createStereoPanner ? q.C.createStereoPanner() : null, mudo: 0 }; h.s.buffer = b; h.s.loop = true; h.f.type = 'lowpass'; h.g.gain.value = 0; h.s.connect(h.f); h.f.connect(h.g); if (h.p) { h.g.connect(h.p); h.p.connect(q.E); } else h.g.connect(q.E); h.s.start(0, Math.random() * h.s.buffer.duration); }
    h.mudo = 0; h.g.gain.setTargetAtTime(v, t, .12); h.s.playbackRate.setTargetAtTime(rate, t, .15); h.f.frequency.setTargetAtTime(lp || 12000, t, .2); if (h.p) h.p.pan.setTargetAtTime(x === undefined ? 0 : SON.paneo(x, z), t, .1); };
  M.parar = () => { for (const k in L) { try { L[k].s.stop(); L[k].g.disconnect(); } catch (e) { } delete L[k]; } M.golpe = M.k = 0; M.cap = -1; };

  /* ---------------- la batalla de lejos: cada capa con su reloj, todas bajo la misma oleada */
  const RELOJES = {}; const toca = (k, seg) => { if (RELOJES[k] === undefined || RELOJES[k] - RELOJ > seg * 3) RELOJES[k] = RELOJ + Math.random() * seg; if (RELOJ < RELOJES[k]) return false; RELOJES[k] = RELOJ + seg * ra(.55, 1.55); return true; };
  const una = (...n) => SON.una(n, n[0]), cerca = () => ra(-.55, .55);
  const lejos = (P, k) => {
    const lp = P.lp, a = cerca();
    if (P.art && !(typeof BATALLA !== 'undefined' && BATALLA.truena) && toca('art', 9 / (P.art + .15))) { const v = (.1 + .2 * R()) * k; SON.dir(una('art_lejos1', 'art_lejos2', 'art_lejos3'), a, v, lp * .5, 0, ra(.8, 1.1)); if (R() < .4) SON.dir(una('art_lejos2', 'art_lejos3', 'art_lejos1'), a + ra(-.3, .3), v * .6, lp * .4, ra(.5, 1.4), ra(.75, .95)); }
    if (P.mar && !(typeof BATALLA !== 'undefined' && BATALLA.truena) && toca('mar', 14 / (P.mar + .2))) { const b = PI + ra(-.5, .5), n = 1 + (R() * 3 | 0); for (let i = 0; i < n; i++) SON.dir(una('naval', 'naval_b', 'naval_c', 'naval_d', 'naval_e'), b + i * .08, .16 * k * P.mar, 900, i * ra(.35, .7)); }
    /* un tiroteo: uno abre, le contestan desde otro lado */
    /* con la batalla dibujada (86) sonando, sus trazadoras ya traen tiros y ametralladora: estas dos capas van a la mitad */ const med = typeof BATALLA !== 'undefined' && BATALLA.truena ? 2 : 1;
    if (P.fus && toca('fus', med * 6.5 / (P.fus + .2))) { const b = a + ra(.25, .7) * (R() < .5 ? -1 : 1), n = 2 + (R() * 4 * P.fus | 0); let t = 0; for (let i = 0; i < n; i++) { t += ra(.14, .7); SON.dir(una('fusil_lejos1', 'fusil_lejos2'), a, ra(.07, .14) * k, lp, t); } if (R() < .65) { t = ra(.5, 1.3); for (let i = 0; i < 1 + (R() * 3 | 0); i++) { t += ra(.2, .9); SON.dir(una('fusil_lejos2', 'fusil_lejos1'), b, ra(.05, .1) * k, lp * .7, t); } } }
    if (P.mg && toca('mg', med * 11 / (P.mg + .2))) { const b = cerca() * 1.4; SON.dir(una('mg_lejos', 'mg_lejos_wf'), b, ra(.08, .15) * k, lp); if (R() < .35) SON.dir(una('mg_lejos_wf', 'mg_lejos'), b, .08 * k, lp, ra(1.2, 2.2)); }
    if (toca('det', (P.det_s[0] + P.det_s[1]) / 2) && RELOJ > VOZ.hasta + .3) { const d = P.det[R() * P.det.length | 0]; if (SON.hay(d[0])) SON.dir(d[0], ra(-PI, PI), d[1] * (.5 + .5 * k), 3800, 0, ra(.92, 1.08)); }
  };

  /* ---------------- vehículos: oruga o rueda según cuál sea, con la velocidad; los dos más cercanos */
  const ORUGA = /^(tanque|vickers)$/; let v1 = null, v2 = null;
  const rodados = () => {
    let a = null, b = null, da = 55, db = 55; for (const v of VEH) { if (v.est === 'abandonado' || v.hp <= 0 || Math.abs(v.v || 0) < .25) continue; const d = hyp(v.x - CAM.position.x, v.z - CAM.position.z); if (d < da) { b = a; db = da; a = v; da = d; } else if (d < db) { b = v; db = d; } } v1 = a; v2 = b;
    for (let i = 0; i < 2; i++) { const v = i ? v2 : v1, d = i ? db : da, tr = v && ORUGA.test(v.tipo), k = v ? cl(Math.abs(v.v) / 6, 0, 1) : 0;
      rueda('oru' + i, 'm_orugas', tr ? (.25 + .75 * k) * .9 / (1 + d / 9) : 0, .85 + k * .3, v && v.x, v && v.z, 9000 / (1 + d / 18));
    }
  };

  /* ---------------- por dentro: el casco del P-28 y la lancha */
  let chq = 0, rec = 0, golpeV = 0;
  const dentro = () => {
    const veh = JUG.st === 'veh', v = JUG.veh, k = veh && v ? cl(Math.abs(v.v || 0) / 9, 0, 1) : 0;
    SON.interior(veh ? 3400 : SON.sordo ? 1400 : 20000);
    const vk = veh && v && (v.tipo === 'vk34' && SON.hay('vk_marcha') && SON.hay('vk_oruga') || v.tipo === 'p28' && SON.hay('bu_marcha')); /* el Vickers y el P-28 traen los suyos (98v, 98w) */ rueda('casco', 'm_orugas', veh && !vk ? .5 * k : 0, .8 + k * .2, undefined, 0, 1500);
    rueda('motorin', 'm_motor', veh && !vk ? .5 + .4 * k : 0, .86 + k * .3, undefined, 0, 1100);
    const lan = JUG.st === 'lancha', prox = lan ? tramo(-JUG.z, -200, -20) : 0;
    rueda('agua', 'w_agua', lan ? 1.5 : 0, 1, undefined, 0, 9000);
    rueda('diesel', 'm_motor', lan ? .85 * (JUG.z < 24 && JUG.z > 14 ? .25 : 1) : 0, .9, undefined, 0, 1600);   /* a metros de la playa el motor afloja: silencio antes de la rampa */
    if (lan) { if (toca('cruje', 3.4)) { const q = R() < .6 ? 'cr_chapa' + (1 + (R() * 3 | 0)) : 'd_cadena'; if (SON.hay(q)) SON.ui(q, .14, .08); }
      /* las balas que dan en la rampa: cada vez más seguido */ if (prox > .35 && JUG.z > 22 && toca('rampa', 2.8 - prox * 2)) { const b = una('imp_metal1', 'imp_metal2', 'blind', 'blind_b'), x = CAM.position.x + ra(-2, 2), z = CAM.position.z - ra(1.5, 3); SON.en(b, x, CAM.position.y - .3, z, .5 + .3 * prox, .15); if (R() < .3) SON.dir(una('rebote', 'rebote_b'), ra(-1.2, 1.2), .16, 7000, .06); } }
    /* recarga del subfusil terminada: el cerrojo al frente */ if (rec > 0 && !JUG.recarga && JUG.arma === 'subfusil' && SON.hay('cerrojo_smg')) SON.ui('cerrojo_smg', .35, .04); rec = JUG.recarga;
  };

  let t = 0, cine = 0;
  M.paso = (dt) => {
    M.golpe *= Math.exp(-dt / .7); if ((t -= dt) > 0) return; t = .1; if (!SON.nodo()) return;
    const c = CAPS[JUEGO.cap], plata = c.c === 'plata' && !c.id;   /* la campaña del Plata lleva c = 'plata' (12_formosa_datos.js) */ rodados(); dentro(); if (!plata) return;
    const base = C[JUEGO.cap], P = Object.assign({}, base, base.f && base.f[JUEGO.fase]);
    /* oleadas: la batalla crece y afloja; en los valles queda el viento y el lugar */
    const s = RELOJ * .13 + JUEGO.cap * 1.7, ola = cl(.62 + .55 * Math.sin(s) * Math.sin(s * .37 + 1), .12, 1.1);
    let k = ola * (JUG.st === 'cine' ? .45 : 1) * (RELOJ < VOZ.hasta ? .55 : 1) * (1 - .75 * Math.min(1, M.golpe));
    if (JUG.st === 'veh') k *= .55; if (JUEGO.cap === 1) { /* la costa se oye más a medida que la lancha llega, y se corta justo antes */ const q = tramo(-JUG.z, -220, -30); k *= JUG.z < 26 && JUG.z > 15 ? .25 : .45 + .75 * q; }
    if (OIDO.n === 'cuarto' || OIDO.n === 'nave') k *= .65; M.k = k;
    lejos(P, k);
    /* el ambiente del capítulo también afloja cuando algo revienta al lado */
    const am = 1 - .6 * Math.min(1, M.golpe); SON.pesa('fuego', am); SON.pesa('voces', am * (.7 + .5 * ola)); SON.pesa('olas', am);
  };

  /* ---------------- lo que se engancha al juego */
  let zT = -9;
  const revienta = explota; explota = function (x, y, z, r, dano, por, b, o) { const d = hyp(JUG.x - x, JUG.y + .9 - y, JUG.z - z); revienta(x, y, z, r, dano, por, b, o);
    if (d < Math.max(7, r * 1.6) && JUG.st !== 'cine') { const k = cl(1.15 - d / Math.max(9, r * 2), .2, 1) * (JUG.st === 'veh' ? .5 : 1); M.golpe = Math.max(M.golpe, k); if (k > .45 && (RELOJ - zT > 9 || RELOJ < zT)) { zT = RELOJ; SON.zumbido(k); } } };
  /* balazos contra el casco que uno ocupa */
  const chapa_ = danoVeh; danoVeh = function (v, d, tp, x, y, z, por) { chapa_(v, d, tp, x, y, z, por); if (v !== JUG.veh || JUG.st !== 'veh' && JUG.st !== 'torreta') return; if (tp === 'bala') { if (RELOJ - chq > .11 || RELOJ < chq) { chq = RELOJ; SON.ui(una('imp_metal1', 'imp_metal2', 'blind', 'blind_b'), ra(.3, .55), .2); } } else if (RELOJ - golpeV > .6 || RELOJ < golpeV) { golpeV = RELOJ; SON.ui(una('exmetal', 'exmetal_b'), .8, .08); } };
  /* el golpe en agua y tierra lo pone 72_sonidos_mision.js; la piedra y el metal a veces devuelven la bala silbando */
  let im = 0, rb = 0; const pega = impacto; impacto = function (x, y, z, n, tipo, k) { pega(x, y, z, n, tipo, k); if (RELOJ - im < .07 && RELOJ >= im) return; const dx = x - CAM.position.x, dz = z - CAM.position.z; if (dx * dx + dz * dz > 900) return; im = RELOJ;
    if (tipo !== 'agua' && tipo !== 'arena' && (RELOJ - rb > 1.6 || RELOJ < rb) && R() < .12) { rb = RELOJ; SON.en(una('rebote', 'rebote_b'), x, y, z, .55, .18); } };
  const oido = pasoOido; pasoOido = function (dt) { oido(dt); M.paso(dt); };
  const callar = SON.callar; SON.callar = () => { callar(); M.parar(); };
  return M;
})();
