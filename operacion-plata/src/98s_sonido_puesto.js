/* SONIDO DEL PUESTO · Formosa, misión I: el sonido sigue a la luz (PUE_E.k: 0 noche cerrada → 1 sol afuera). Solo grabaciones; no agrega ni saca sonidos de las otras misiones.
   Noche de monte con grillos en dos capas, silencio cerca del puesto vacío (llama de faroles, chapa, caballos en el corral), río y remos donde están, pájaros al clarear,
   telégrafo al usarlo, pasos por suelo, eco de los tiros de lejos y los camiones de la columna que se oyen venir. */
'use strict';
const SONPUE = (() => {
  const CORRAL = [14, -9] /* donde están los caballos del reparto */, FAROL = [[-1.4, 8], [-2.2, .4], [19.25, 8.2], [23.3, 4.2], [.9, 13], [-14.2, 10.6]], CHAPA = [[-6, 4.2, 2], [24, 5, 6], [-6, 4.2, 4.6]], FOGON = [-19, 7], TELE = [-.6, -.9];
  const M = { n: 0, alba: 0, lazos: {}, activo: 0 };
  const aqui = () => { const c = CAPS[JUEGO.cap]; return !!c && c.id === 'f1'; };
  const habla = () => RELOJ < VOZ.hasta + .2;

  /* ---------------- bucles propios sobre el bus de efectos (mismo AudioContext): se crean al oírse y se sueltan si callan */
  const lazo = (k, n, v, x, z, tipo, hz, rate) => { const q = SON.nodo(); if (!q) return; let h = M.lazos[k], t = q.C.currentTime;
    if (v < .004) { if (!h) return; h.g.gain.setTargetAtTime(0, t, .25); if (h.mudo === undefined) h.mudo = RELOJ; else if (RELOJ - h.mudo > 1.5 || RELOJ < h.mudo) { try { h.s.stop(); } catch (e) { } h.g.disconnect(); delete M.lazos[k]; } return; }
    if (!h) { const b = SON.muestra(n); if (!b) return; h = M.lazos[k] = { s: q.C.createBufferSource(), g: q.C.createGain(), f: tipo ? q.C.createBiquadFilter() : null, p: q.C.createStereoPanner ? q.C.createStereoPanner() : null }; h.s.buffer = b; h.s.loop = true; h.s.playbackRate.value = rate || 1; let o = h.s; if (h.f) { h.f.type = tipo; h.f.frequency.value = hz; o.connect(h.f); o = h.f; } o.connect(h.g); h.g.gain.value = 0; if (h.p) { h.g.connect(h.p); h.p.connect(q.E); } else h.g.connect(q.E); h.s.start(0, Math.random() * b.duration); }
    h.mudo = undefined; h.v = v; h.g.gain.setTargetAtTime(v, t, .25); if (h.p) h.p.pan.setTargetAtTime(x === undefined ? 0 : SON.paneo(x, z), t, .15); };
  const parar = () => { for (const k in M.lazos) { const h = M.lazos[k]; try { h.s.stop(); h.g.disconnect(); } catch (e) { } delete M.lazos[k]; } if (M.activo) { M.activo = 0; SON.pesa('grillos', 1); } };

  /* ---------------- suelos: madera en los pisos de adentro y arriba de lo apilado, barro en la orilla, tierra en la traza y el patio, pasto afuera (el agua la resuelve pisada()) */
  const adentro = (x, z) => Math.abs(x + 6) < 6.5 && Math.abs(z - 2) < 3.7 || Math.abs(x - 24) < 4.4 && Math.abs(z - 6) < 6.4;
  const SENDA = [[4, 260], [6, 150], [-4, 96], [6, 40], [6, 20]];
  const piso = (x, z, y) => { if (adentro(x, z) || y !== undefined && y > MUN.alt(x, z) + .35) return 'madera'; if (Math.abs(z - MUN.rioZ(x)) < 25) return 'barro'; return hyp(x - 6, z - 4) < 27 || aLinea(SENDA, x, z) < 3 || Math.abs(x + 3) < 4 && z < -8 && z > -75 ? 'tierra' : 'pasto'; };
  { const m0 = mapaPuesto; mapaPuesto = function () { parar(); m0(); MUN.piso = piso; }; }
  let ultB = 0; const barro = () => { const L = ['barro1', 'barro2', 'barro3'].filter(SON.hay); if (!L.length) return 'tierra1'; ultB = (ultB + 1 + (R() * (L.length - 1) | 0)) % L.length; return L[ultB]; };
  /* la campaña de Formosa cambia «tierra» por pasto (72): acá la tierra pelada de la traza tiene que sonar a tierra */
  const suelo_ = (n, fn) => { if (!aqui()) return fn(n); if (/^barro[1-3]$/.test(n)) n = barro(); if (!/^tierra[1-9]$/.test(n)) return fn(n); const P = VARIA.PASOS, g = P.pasto; P.pasto = P.tierra; try { fn(n); } finally { P.pasto = g; } };

  /* ---------------- tiros de lejos: además del golpe (con su retardo y su filtro, que ya pone SON.en), la respuesta del monte, desde otro lado y más tarde */
  const TIRO = /^(fusil|fusil2|mann|mann2|mg_t|mg_p|mg_vk|mg_l|mg|subfusil|pistola)$/; let ecoT = -9;
  const eco = (n, x, z, v) => { const C = CAM.position, d = hyp(x - C.x, z - C.z); if (d < 40 || d > 220 || RELOJ - ecoT < .35 && RELOJ >= ecoT) return; ecoT = RELOJ; const a = Math.atan2(x - C.x, C.z - z), lado = R() < .5 ? -1 : 1, L = /^mg/.test(n) ? ['mg_lejos'] : ['fusil_lejos1', 'fusil_lejos2'];
    SON.dir(SON.una(L, n), a + lado * ra(.5, 1.3), Math.min(.22, (v || 1) * 5 / d) * (habla() ? .5 : 1), 1300, Math.min(1.8, d / 343 + ra(.3, .6)), ra(.86, .95)); M.ecos = (M.ecos || 0) + 1; };
  const en0 = SON.en, ui0 = SON.ui;
  SON.en = (n, x, y, z, v, va) => { suelo_(n, (m) => en0(m, x, y, z, v, va)); if (TIRO.test(n) && aqui()) eco(n, x, z, v); };
  SON.ui = (n, v, va) => suelo_(n, (m) => ui0(m, v, va));

  /* ---------------- telégrafo: el manipulador suena mientras se lo trabaja y al soltarlo (los tecleos de Paredes ya los pone el guion) */
  const TEC = /telégrafo|pilas|Empalmar/; const tecla = (v) => SON.en(SON.una(['tecla_m0', 'tecla_m1', 'tecla_m2'], 'tecla'), TELE[0], MUN.alt(-6, 2) + .9, TELE[1], v, .08);
  let tecT = 0; const telegrafia = (dt) => { let usa = null; for (const u of USOS) { if (!TEC.test(u.txt)) continue; if (u.k > 0) usa = u; if (!u._son) { u._son = 1; const f = u.fn, rev = /Revisar el telégrafo/.test(u.txt); u.fn = function (...a) { if (rev) /* está roto: tres golpes secos y nada contesta */ lateral((function* () { for (let i = 0; i < 3; i++) { tecla(1.1); yield i ? .42 : .19; } })()); else if (/Sacar/.test(u.txt)) SON.ui('equipo', .5, .08); else tecla(1); return f && f.apply(this, a); }; } }
    if (!usa || (tecT -= dt) > 0) return; tecT = ra(.14, .42); if (/Sacar/.test(usa.txt)) { tecT = .8; SON.en(SON.una(['cr_madera1', 'cr_madera2'], 'cruje1'), usa.x, 1, usa.z, .5, .1); } else tecla(.6); };

  /* ---------------- remos: cada palada cuando la pala entra al agua, en el lugar de la canoa */
  const remos = () => { for (const c of CANS) { /* la palada es la del primer remero que siga remando (41f) */ let q = null; for (const g of c.gente) if (g.m) { q = g; break; } if (!q) continue; const bajo = Math.sin((c.fR || 0) - q.s * .35) > .1; if (bajo && !c._paleta && c.v > .6 && hyp(c.x - CAM.position.x, c.z - CAM.position.z) < 90) { SON.en('vadeo' + (1 + (R() * 2 | 0)), c.x, 0, c.z, 1.1, .18); M.paladas = (M.paladas || 0) + 1; if (R() < .12) SON.en(SON.una(['cr_madera1', 'cr_madera2'], 'cruje2'), c.x, 0, c.z, .6, .1); } c._paleta = bajo; } };

  /* ---------------- detalles de la fase: caballos, chapa y pájaros. Ninguno arranca mientras alguien habla */
  const T_ = { cab: 2, chapa: 3, ave: 1, cad: 9, buho: 7 };
  const vence = (k, dt, a, b) => { if ((T_[k] -= dt) > 0) return false; T_[k] = ra(a, b); return true; };
  const detalles = (dt, f) => { const C = CAM.position, callado = habla();
    const dc = hyp(CORRAL[0] - C.x, CORRAL[1] - C.z); if (dc < 60 && vence('cab', dt, f < 2 ? 3 : 7, f < 2 ? 7 : 15) && !callado) { const x = CORRAL[0] + ra(-2, 2), z = CORRAL[1] + ra(-3, 3), r = R();
      if (r < .5) SON.en(SON.una(['a_bufa1', 'a_bufa2', 'a_bufa3', 'a_bufa4', 'a_bufa5'], 'relincho'), x, 1.4, z, SON.hay('a_bufa1') ? 1.1 : .35, .06);
      else if (r < .85) lateral((function* () { for (let i = 0, n = 2 + (R() * 3 | 0); i < n; i++) { SON.en('barro' + (1 + (R() * 3 | 0)), x, .1, z, 1.2, .1); yield ra(.16, .45); } })()); /* patean el barro del corral */
      else SON.en(SON.una(['a_caballo2', 'a_caballo1'], 'relincho'), x, 1.6, z, .7, .06); }
    if (vence('chapa', dt, f === 1 ? 3.5 : 7, f === 1 ? 8 : 16) && !callado) { const q = CHAPA[R() * CHAPA.length | 0]; if (hyp(q[0] - C.x, q[2] - C.z) < 35) SON.en(SON.una(['cr_chapa1', 'cr_chapa2', 'cr_chapa3'], 'cruje1'), q[0], q[1], q[2], .9 + CLIMA.raf * .5, .12); }
    if (f <= 1 && dc < 30 && vence('cad', dt, 11, 22) && !callado && SON.hay('d_cadena')) SON.en('d_cadena', CORRAL[0] - 1, .8, CORRAL[1] + 6, .6, .08);
    /* búho en el monte, espaciado, solo con la noche cerrada */ if (M.n > .5 && SON.hay('a_buho1') && vence('buho', dt, 16, 34) && !callado && !(RELOJ - BVOZ.tt < 15)) { const a = R() * PI * 2, d = ra(30, 55); SON.en(SON.una(['a_buho1', 'a_buho2'], ''), C.x + Math.sin(a) * d, C.y + 5, C.z + Math.cos(a) * d, 1.3, .06); M.buhos = (M.buhos || 0) + 1; }
    /* pájaros: aparecen con la primera luz, se van sumando y se callan si hubo tiros hace poco */
    if (M.alba > .05 && vence('ave', dt, lerp(9, 2.2, M.alba), lerp(16, 5, M.alba)) && !callado && !(RELOJ - BVOZ.tt < 6)) { const a = R() * PI * 2, d = ra(9, 28); SON.en(SON.una(['a_ave1', 'a_ave2', 'a_ave3', 'a_ave4', 'd_alondra'], 'd_alondra'), C.x + Math.sin(a) * d, C.y + ra(2, 6), C.z + Math.cos(a) * d, (1.4 + M.alba) * (1 + d / 30), .24); M.aves = (M.aves || 0) + 1; } };

  /* ---------------- cada cuadro (los remos y el telégrafo) y diez veces por segundo (las capas) */
  let t = 0, aves = null, noche_ = -1;
  const paso_ = (dt) => {
    if (!aqui() || MUN.piso !== piso) { if (M.activo) parar(); return; } /* hasta que el mapa termine de armarse no hay río ni suelos */ M.activo = 1; if (!SON.nodo()) return;
    telegrafia(dt); remos(); if ((t -= dt) > 0) return; const e = .1 - t; t = .1;
    const k = PUE_E.k, f = JUEGO.fase | 0, C = CAM.position, n = M.n = cl((.56 - k) / .3, 0, 1), alba = M.alba = cl((k - .34) / .3, 0, 1), voz = habla() ? .6 : 1;
    /* la alondra del repertorio de la misión (72) no canta de noche */
    const L = VARIA.MIS.f1.L; if (!aves) aves = L.slice(); const de = k < .36 ? 1 : 0; if (de !== noche_) { noche_ = de; VARIA.MIS.f1.L = de ? aves.filter((q) => q[0] !== 'd_alondra') : aves.slice(); }
    /* grillos: llenos en el monte, se apagan al acercarse al puesto vacío y con el día */
    const calma = f < 2 ? lerp(.4, 1, tramo(hyp(C.x + 2, C.z - 4), 16, 48)) : 1; SON.pesa('grillos', lerp(1.7, .12, alba) * calma * voz);
    lazo('grillos_b', SON.hay('grillos_b') ? 'grillos_b' : 'grillos', .11 * n * calma * voz, C.x + 20 * Math.sin(RELOJ * .05), C.z - 10);
    /* el río, desde el punto de la orilla que queda enfrente */
    const zr = MUN.rioZ(C.x), dr = Math.abs(C.z - zr); lazo('rio', SON.hay('w_agua') ? 'w_agua' : 'olas', dr < 85 ? .5 / (1 + dr / 16) * tramo(85 - dr, 0, 25) * voz : 0, C.x, zr);
    /* coro de ranas en el bajo de la orilla, de noche; un tiro cercano las calla unos segundos */ lazo('ranas', 'ranas_b', dr < 95 && SON.hay('ranas_b') && !(RELOJ - BVOZ.tt < 7) ? .3 * lerp(.25, 1, n) / (1 + dr / 22) * tramo(95 - dr, 0, 30) * voz : 0, C.x - 14, zr);
    /* llama de los faroles (solo el más cercano: una voz) y el fogón que quedó prendido */
    let m = FAROL[0], md = 1e9; for (const q of FAROL) { const d = hyp(q[0] - C.x, q[1] - C.z); if (d < md) { md = d; m = q; } }
    lazo('farol', 'fuego', md < 11 ? .16 / (1 + (md / 2.2) ** 2) * (1 - .6 * alba) * voz : 0, m[0], m[1], 'highpass', 1400, 1.35);
    const dg = hyp(FOGON[0] - C.x, FOGON[1] - C.z); lazo('fogon', 'fuego', dg < 28 ? .35 / (1 + (dg / 5) ** 2) * voz : 0, FOGON[0], FOGON[1], 'lowpass', 5200, 1);
    /* camiones que vienen: de lejos, opacos; de cerca toma la posta el motor propio del vehículo (50) */
    let v = null, dv = 230; for (const q of VEH) { if (q.tipo !== 'camion' || q.hp <= 0 || Math.abs(q.v || 0) < .3) continue; const d = hyp(q.x - C.x, q.z - C.z); if (d < dv) { dv = d; v = q; } }
    lazo('camion', SON.hay('m_motor') ? 'm_motor' : 'motor', v ? .19 * tramo(230 - dv, 0, 110) * tramo(dv, 20, 90) * voz : 0, v && v.x, v && v.z, 'lowpass', 1100, .9);
    const q = M.lazos.camion; if (q && q.f && v) q.f.frequency.setTargetAtTime(500 + 2600 * cl(1 - dv / 200, 0, 1), SON.nodo().C.currentTime, .3);
    detalles(e, f);
  };
  { const o = pasoOido; pasoOido = function (dt) { o(dt); paso_(dt); }; }
  { const c = SON.callar; SON.callar = () => { c(); parar(); }; }
  /* los samples del banco que se van a usar, listos antes de que hagan falta (de a uno por cuadro de oído) */
  const LISTA = 'ranas_b a_buho1 a_buho2 a_ave1 a_ave2 a_ave3 a_ave4 grillos_b w_agua m_motor d_alondra a_bufa1 a_bufa2 a_bufa3 a_bufa4 a_bufa5 a_caballo1 a_caballo2 cr_chapa1 cr_chapa2 cr_chapa3 cr_madera1 cr_madera2 d_cadena tecla_m0 tecla_m1 tecla_m2 fusil_lejos1 fusil_lejos2 mg_lejos barro1 barro2 barro3'.split(' ');
  { let i = 0; const o = pasoOido; pasoOido = function (dt) { o(dt); if (aqui()) SON.hay(LISTA[i++ % LISTA.length]); }; }
  M.piso = piso; M.LISTA = LISTA; return M;
})();
