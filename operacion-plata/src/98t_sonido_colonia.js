/* SONIDO DE «PATHFINDER» (col1). Solo corre en ese capítulo y solo usa grabaciones que ya están en el repositorio (snd/, banco/, recursos/); nada se genera por código.
   Cabina y caída, noche por zonas (lo que se oye dice dónde está uno), pasos por superficie propios y de las patrullas, señales de la vigilancia que se entienden sin mirar,
   camiones y aviones que se acercan. Todas las fuentes puestas en el mundo (faro, central, brasero, banderas, ropa…) son aproximación: no hay registro de cómo sonaba. */
'use strict';
const SONCOL = (() => {
  const M = { lazos: {}, mapa: '', activo: 0, tend: [], log: null, cuenta: {} }, fac = {};
  const aqui = () => { const c = CAPS[JUEGO.cap]; return !!c && c.id === 'col1'; };
  const habla = () => RELOJ < VOZ.hasta + .2;
  const anota = (k) => { M.cuenta[k] = (M.cuenta[k] || 0) + 1; };
  /* todo lo que este archivo pide por su cuenta: se prepara de a uno al entrar al capítulo */
  const LISTA = ('m_motor w_viento w_viento2 w_agua olas grillos_b ranas_b fuego d_cadena tecla_b tecla_m0 tecla_m1 tecla_m2 d_telefono papel_b papel_c equipo_b equipo_c fz_toma fz_baja cerrojo1 cerrojo2 cerrojo3 campana_barco campana_lejos g_tira silbato ' +
    'a_perro1 a_perro2 a_perro3 a_perro4 a_buho1 a_buho2 a_ave1 a_ave2 a_ave3 a_ave4 cr_chapa1 cr_chapa2 cr_chapa3 cr_madera1 cr_madera2 pasto1 pasto2 pasto3 blando1 blando2 tierra1 tierra2 tierra3 tierra4 tierra5 tierra6 tierra7 piedra1 piedra2 piedra3 piedra4 piedra5 madera1 madera2 madera3 madera4 madera5 madera6').split(' ');

  /* ---------------- ¿hay algo entre el que escucha y la fuente? */
  const tapado = (x, y, z) => { const C = CAM.position; return !ve(C.x, C.y, C.z, x, y + .4, z); };
  /* ---------------- bucles puestos en el mundo, sobre el bus de efectos: se crean al oírse y se sueltan si callan */
  const lazo = (k, n, v, x, z, o) => { o = o || {}; const q = SON.nodo(); if (!q) return; let h = M.lazos[k]; const t = q.C.currentTime;
    if (v < .004) { if (!h) return; h.v = 0; h.g.gain.setTargetAtTime(0, t, .2); if (h.mudo === undefined) h.mudo = RELOJ; else if (RELOJ - h.mudo > 1.5 || RELOJ < h.mudo) { try { h.s.stop(); } catch (e) { } h.g.disconnect(); delete M.lazos[k]; } return; }
    if (!h) { const b = SON.muestra(n); if (!b) return; h = M.lazos[k] = { n, s: q.C.createBufferSource(), f: q.C.createBiquadFilter(), g: q.C.createGain(), p: q.C.createStereoPanner ? q.C.createStereoPanner() : null }; h.s.buffer = b; h.s.loop = true; h.f.type = 'lowpass'; h.f.frequency.value = o.lp || 16000; h.g.gain.value = 0; h.s.connect(h.f); h.f.connect(h.g); if (h.p) { h.g.connect(h.p); h.p.connect(q.E); } else h.g.connect(q.E); h.s.start(0, Math.random() * b.duration); }
    let lp = o.lp || 16000; if (x !== undefined && !o.abierto && hyp(x - CAM.position.x, z - CAM.position.z) > 3 && tapado(x, suelo(x, z) + (o.y || 1), z)) { v *= .45; lp = Math.min(lp, 900); }
    h.mudo = undefined; h.v = v; h.g.gain.setTargetAtTime(v, t, o.suave || .25); h.f.frequency.setTargetAtTime(lp, t, .2); h.s.playbackRate.setTargetAtTime(o.rate || 1, t, .2); if (h.p) h.p.pan.setTargetAtTime(x === undefined ? o.pan || 0 : SON.paneo(x, z), t, .12); };
  /* un golpe suelto con tono y filtro propios, en su lugar del mundo (SON.en no deja cambiar el tono) */
  const golpe = (n, x, y, z, v, rate, lp) => { const q = SON.nodo(), b = SON.muestra(n); if (!q || !b) return; const C = CAM.position, d = hyp(x - C.x, y - C.y, z - C.z); let g = v / (1 + d / 8); if (d > 3 && tapado(x, y, z)) { g *= .5; lp = Math.min(lp || 16000, 1200); } if (g < .012) return;
    const s = q.C.createBufferSource(), f = q.C.createBiquadFilter(), a = q.C.createGain(); s.buffer = b; s.playbackRate.value = rate * ra(.92, 1.08); f.type = 'lowpass'; f.frequency.value = lp || 16000; a.gain.value = g; s.connect(f); f.connect(a); if (q.C.createStereoPanner) { const p = q.C.createStereoPanner(); p.pan.value = SON.paneo(x, z); a.connect(p); p.connect(q.E); } else a.connect(q.E); s.start(); anota(n); };
  const parar = () => { for (const k in M.lazos) { const h = M.lazos[k]; try { h.s.stop(); h.g.disconnect(); } catch (e) { } delete M.lazos[k]; } for (const k in fac) delete fac[k]; if (M.activo) { M.activo = 0; SON.pesa('grillos', 1); SON.pesa('olas', 1); } };

  /* ---------------- suelos */
  let POL = null; const polis = () => { if (POL) return POL; POL = {}; for (const k of ['avenida', 'piedra', 'vereda']) POL[k] = COLO[k].map((p) => { const P = p.map(colPts), X = P[0].map((q) => q[0]), Z = P[0].map((q) => q[1]); return { P, b: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)] }; }); return POL; };
  const enPoli = (L, x, z) => L.some((q) => x >= q.b[0] && x <= q.b[1] && z >= q.b[2] && z <= q.b[3] && colDentro(q.P[0], x, z) && !q.P.slice(1).some((h) => colDentro(h, x, z)));
  const sueloCiudad = (x, z) => { const [cx, cz] = COL_.central, [ix, iz] = COL_.iglesia; if (colPaso(x, z)) return 'baldosa'; if (Math.abs(x - cx) < 8.5 && Math.abs(z - cz) < 4.5 || Math.abs(x + 30) < 3.2 && z < -317) return 'madera'; if (Math.abs(x - ix) < 6.5 && Math.abs(z - iz - 9) < 3) return 'baldosa';
    const P = polis(); /* la vereda de 1,25 m que 87d dibuja al pie de cada frente */ if (enPoli(P.vereda, x, z) || !colCasa(x, z) && [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].some(([a, b]) => colCasa(x + a, z + b))) return 'baldosa'; if (enPoli(P.avenida, x, z) || enPoli(P.piedra, x, z)) return 'piedra'; return MUN.alt(x, z) < -.25 || colCalle(x, z)[0] < 4 ? 'tierra' : 'pasto'; };
  const sueloCampo = (x, z) => { const [ex, ez] = CAMC.est, [px, pz] = CAMC.puesto, [gx, gz] = CAMC.galpon; if (Math.abs(x - ex) < 8.5 && Math.abs(z - ez) < 3.8) return 'madera'; if (Math.abs(x - px) < 6 && Math.abs(z - pz) < 3.5) return 'baldosa'; if (Math.abs(x - gx) < 4.5 && Math.abs(z - gz) < 6.5) return 'tierra'; return camcVia(x, z) < 3 ? 'tierra' : 'pasto'; };
  /* qué grabaciones son cada suelo. El adoquín suena claro y con cola; la baldosa, un taco corto y seco */
  const GRUPO = { pasto: 'pasto1 pasto2 pasto3 blando1 blando2', tierra: 'tierra1 tierra2 tierra3 tierra4 tierra5 tierra6 tierra7', piedra: 'piedra1 piedra2 piedra3', baldosa: 'piedra4 piedra5', madera: 'madera1 madera2 madera3 madera4 madera5 madera6' };
  for (const k in GRUPO) GRUPO[k] = GRUPO[k].split(' ');
  const PASO = /^(pasto|tierra|piedra|baldosa|madera)[1-9]$/;
  const suelo_ = (n, fn) => { const m = PASO.exec(n); if (!m) return fn(n); const P = VARIA.PASOS, g = P.tierra; P.tierra = GRUPO[m[1]]; anota('paso_' + m[1]); try { fn('tierra1'); } finally { P.tierra = g; } };
  { const a = mapaColonia; mapaColonia = function () { parar(); M.tend = []; a(); M.mapa = 'ciudad'; MUN.piso = sueloCiudad; }; }
  { const a = mapaCampoCol; mapaCampoCol = function (f) { parar(); a(f); M.mapa = 'campo'; MUN.piso = sueloCampo; }; }
  { const a = mapaCabina; mapaCabina = function () { parar(); a(); M.mapa = 'cabina'; MUN.piso = () => 'madera'; }; }
  { const a = colTendal; colTendal = function (O, x0, z0, x1, z1) { M.tend.push([(x0 + x1) / 2, (z0 + z1) / 2]); return a(O, x0, z0, x1, z1); }; }

  /* ---------------- la campana de la alarma: 'campana' no existe en el repositorio (no sonaba nada). Tres toques con las dos campanas grabadas, desde la iglesia */
  const pend = [], luego = (s, fn) => pend.push([RELOJ + s, fn, JUEGO.cap]);
  const campana = (x, z) => { for (let i = 0; i < 4; i++) luego(i * 1.7, () => { const a = Math.atan2(x - CAM.position.x, CAM.position.z - z), k = 1 / (1 + hyp(x - CAM.position.x, z - CAM.position.z) / 220); anota('campana'); SON.dir(SON.una(['campana_barco'], 'campana_lejos'), a, .95 * k, 6000, 0, .82); if (!(i % 2)) SON.dir('campana_lejos', a, .9 * k, 3500, .4, 1); }); };

  const en0 = SON.en, ui0 = SON.ui;
  SON.en = (n, x, y, z, v, va) => { if (!aqui()) return en0(n, x, y, z, v, va);
    if (n === 'campana') return campana(x, z);
    /* los camiones parados del cuartel pedían 'motor' (7,6 s) cada 3 s y se apilaban: los reemplaza un solo bucle en ralentí (más abajo) */ if (n === 'motor' && JUEGO.fase === 3) return;
    suelo_(n, (m) => en0(m, x, y, z, v, va)); };
  SON.ui = (n, v, va) => { if (!aqui()) return ui0(n, v, va); if (n === 'g_lanza') n = 'g_tira'; /* tampoco existe */ suelo_(n, (m) => ui0(m, v, va)); };
  { const p = SON.pesa; SON.pesa = (n, k) => p(n, fac[n] === undefined ? k : k * fac[n]); }

  /* ---------------- señales de la vigilancia: cada estado tiene su ruido, desde el lugar del hombre
     duda: levanta el fusil · busca: mete bala · vuelve: baja el arma · alarma: cerrojos de todos (después, el silbato de 45v) */
  const senal = (v, n, vol, n2, vol2, seg) => { if (!aqui()) return; const e = v.G.find((q) => !q.muerto && !q.fuera); if (!e || hyp(e.x - JUG.x, e.z - JUG.z) > 55) return; anota('vig_' + seg);
    en0(n, e.x, e.y + 1.3, e.z, vol, .03); if (n2) luego(.28, () => en0(n2, e.x, e.y + 1.3, e.z, vol2, .05)); };
  { const a = vigVa; vigVa = function (v, est) { const antes = v.est; a(v, est); if (est === antes) return;
    if (RELOJ < (v.tSon || 0) && est === 'duda') return; v.tSon = RELOJ + 2.5;
    if (est === 'duda') senal(v, 'fz_toma', 2.6, 'equipo_c', 1.2, 'duda'); else if (est === 'busca') senal(v, 'cerrojo1', 2.4, 0, 0, 'busca'); else if (est === 'vuelve') senal(v, 'fz_baja', 2.2, 'equipo_b', 1, 'vuelve'); else if (est === 'cuerpo') senal(v, 'fz_toma', 2.6, 'cerrojo2', 2, 'cuerpo'); }; }
  { const a = vigAlarma; vigAlarma = function (v, p, o) { const ya = v.al; a(v, p, o); if (!ya && v.al) senal(v, 'cerrojo2', 2.6, 'cerrojo3', 2.6, 'alarma'); }; }

  /* ---------------- pasos de los demás. El motor común (45_ia) solo los pone al que corre a menos de 14 m: las patrullas caminan a 1,2 m/s y no sonaban nunca */
  const pasos = () => { for (const e of ENT) { if (e.muerto || e.fuera || e.en || e.montura) continue; const d = e.sx === undefined ? 0 : hyp(e.x - e.sx, e.z - e.sz); e.sx = e.x; e.sz = e.z; if (d > 1.5 || d < .005) continue;
      const lej = hyp(e.x - CAM.position.x, e.z - CAM.position.z); if (lej < 14 && e.vf > 2) continue; if (lej > (e.b === 'U' ? 32 : 12)) continue;
      e.sd = (e.sd || 0) + d; if (e.sd < .75) continue; e.sd = 0; const suyo = e.b === 'U';
      SON.en(pisada(e.x, e.z, e.y), e.x, e.y + .1, e.z, suyo ? .75 : .1, .1); anota(suyo ? 'pasoU' : 'pasoA');
      /* el correaje y el fusil de la patrulla: así no se confunde con los pasos de Nievas */ if (suyo && (e.sn = (e.sn || 0) + 1) % 5 === 0) en0('equipo_c', e.x, e.y + 1.1, e.z, .45, .15); } };

  /* ---------------- reloj de cada detalle suelto */
  const T_ = {}; const vence = (k, dt, a, b) => { if (T_[k] === undefined) T_[k] = ra(.3, b); if ((T_[k] -= dt) > 0) return false; T_[k] = ra(a, b); return true; };
  const d2 = (x, z) => hyp(x - CAM.position.x, z - CAM.position.z);
  const cerca = (L) => { let m = L[0], md = 1e9; for (const q of L) { const d = d2(q[0], q[1]); if (d < md) { md = d; m = q; } } return [m[0], m[1], md]; };
  const viva = () => typeof CLIMA !== 'undefined' && CLIMA ? CLIMA.raf || 0 : .3;
  const tiros = (s) => BVOZ.tt !== undefined && RELOJ - BVOZ.tt < s && RELOJ >= BVOZ.tt;
  const perro = (x, z, v) => { SON.en(SON.una(['a_perro1', 'a_perro2', 'a_perro3', 'a_perro4'], 'a_perro1'), x, .7, z, v, .1); anota('perro'); };
  const ondea = (k, x, y, z, v, rate) => { const r = viva(); if (vence(k, .1, .35 + 1.4 * (1 - r), .9 + 2.2 * (1 - r))) golpe(R() < .5 ? 'papel_b' : 'papel_c', x, y, z, v * (.6 + r * .8), rate, 2600); };

  /* ---------------- la ciudad, por zonas */
  let ORI = null; const costa = () => ORI || (ORI = colPts(COLO.costa));
  const orilla = (x, z) => { const P = costa(); let m = 1e9, qx = 0, qz = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (a[0] > 380 && b[0] > 380) continue; const dx = b[0] - a[0], dz = b[1] - a[1], u = cl(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = a[0] + dx * u, pz = a[1] + dz * u, d = hyp(x - px, z - pz); if (d < m) { m = d; qx = px; qz = pz; } } return [qx, qz, m]; };
  const PATIOS = [[196, -140], [70, -122], [-18, 52], [-44, -96]], VERDE = [[50, -86], [-10, 14], [260, 90]];
  const ciudad = (dt, voz) => { const C = CAM.position, [ox, oz, od] = orilla(C.x, C.z);
    lazo('rio', 'w_agua', od < 85 ? .62 / (1 + od / 16) * tramo(85 - od, 0, 30) * voz : 0, ox, oz, { abierto: 1 });
    SON.pesa('olas', (.35 + 3 * (1 - cl(od / 110, 0, 1))) * voz);
    /* ranas en los bajos de la costa; un tiro las calla */ const [rx, rz, rd] = cerca([[-36, -304], [-150, 96]]); lazo('ranas', 'ranas_b', rd < 70 && !tiros(8) ? .42 / (1 + rd / 16) * tramo(70 - rd, 0, 25) * voz : 0, rx, rz, { abierto: 1 });
    /* grillos: en las plazas y el pasto; en el adoquín casi se apagan */ const [gx, gz, gd] = cerca(VERDE), s = sueloCiudad(C.x, C.z); SON.pesa('grillos', (s === 'pasto' ? 2.4 : s === 'tierra' ? 1.4 : .5) * voz); lazo('plaza', 'grillos_b', gd < 55 ? .2 / (1 + gd / 18) * tramo(55 - gd, 0, 20) * voz : 0, gx, gz);
    /* perros en cuatro fondos fijos: contestan más si hubo alarma */ const [px, pz, pd] = cerca(PATIOS); if (pd < 75 && vence('perro', dt, VIG.al ? 3 : 9, VIG.al ? 7 : 20) && !habla()) perro(px, pz, 1.1);
    /* el faro: la relojería de la óptica (cadena lenta y un trinquete cada tanto) */ const [fx, fz] = COL_.faro, fd = d2(fx, fz); if (fd < 34 && vence('cadena', dt, 4.4, 4.8)) golpe('d_cadena', fx, 4, fz, 1.3 * voz, .55, 1100); if (fd < 24 && vence('trinquete', dt, 1.1, 1.2)) golpe('tecla_b', fx, 2.5, fz, .9, .6, 2400);
    /* la central: zumbido (una grabación de motor muy grave y filtrada), relés del conmutador y alguna llamada */ const [cx, cz] = COL_.central, mx = cx - 3.6, mz = cz - 3.6, cd = d2(mx, mz), my = suelo(mx, mz) + 1.1;
    lazo('zumbido', 'm_motor', cd < 18 ? .32 / (1 + (cd / 5) ** 2) * voz : 0, mx, mz, { rate: .55, lp: 260, y: 1.1 });
    if (cd < 16 && vence('rele', dt, .25, 1.6)) golpe('tecla_m' + (R() * 3 | 0), mx + ra(-1, 1), my, mz, habla() ? .2 : .45, 1.1, 5000);
    if (d2(cx, cz) < 34 && vence('llamada', dt, 11, 24) && !habla()) golpe('d_telefono', mx, my, mz, 3, 1, 8000);
    /* brasero del control: junto al farol del piso (no tiene modelo propio) */ const [bx, bz] = [COL_CONTROL.puesto[0] + 1.8, COL_CONTROL.puesto[1] - 2.4], bd = d2(bx, bz); lazo('brasero', 'fuego', bd < 24 ? .5 / (1 + (bd / 4) ** 2) * voz : 0, bx, bz, { lp: 5000, y: .5 });
    /* el cuartel: la bandera y los dos camiones regulando */ if (d2(-46, -266) < 55) ondea('bandera', -46, 5, -266, 2.2, .5); const td = d2(-68, -258); lazo('cuartel', 'm_motor', td < 85 ? .42 / (1 + td / 14) * tramo(85 - td, 0, 30) * voz : 0, -68, -258, { rate: .72, lp: 900 });
    /* la ropa tendida de los patios */ if (M.tend.length) { const [ax, az, ad] = cerca(M.tend); if (ad < 20) ondea('ropa', ax, 2.2, az, .8, .75); }
  };

  /* ---------------- el campo: estancia, puesto viejo, bajos con ranas */
  let bajos = null; const campo = (dt, voz, f) => { const C = CAM.position, [ex, ez] = CAMC.est, [px, pz] = CAMC.puesto, [gx, gz] = CAMC.galpon;
    if (!bajos) { bajos = []; for (let x = -90; x <= 90; x += 12) for (let z = -210; z <= 130; z += 12) if (camcAlt(x, z) < -.9 && !bajos.some((q) => hyp(q[0] - x, q[1] - z) < 45)) bajos.push([x, z]); if (!bajos.length) bajos.push([-60, 60]); }
    const [rx, rz, rd] = cerca(bajos); lazo('ranas', 'ranas_b', f < 4 && rd < 65 && !tiros(8) ? .45 / (1 + rd / 14) * tramo(65 - rd, 0, 25) * voz : 0, rx, rz, { abierto: 1 });
    const s = sueloCampo(C.x, C.z), alba = f >= 4; SON.pesa('grillos', (alba ? .5 : s === 'pasto' ? 1.8 : s === 'tierra' ? 1.2 : .25) * voz);
    lazo('pasto', 'grillos_b', !alba && s !== 'madera' && s !== 'baldosa' ? .07 * voz : 0, C.x + 18, C.z - 8, { abierto: 1 });
    if (f < 3 && d2(ex, ez) < 80 && vence('perro', dt, 10, 22) && !habla()) perro(ex - 7, ez + 7, 1.2);
    const gd = d2(gx, gz); if (gd < 30 && vence('chapa', dt, 3, 9)) golpe(SON.una(['cr_chapa1', 'cr_chapa2', 'cr_chapa3'], 'cr_chapa1'), gx, 3, gz, .6 + viva(), 1, 6000);
    if (d2(px - 9, pz - 5) < 45) ondea('bandera', px - 9, 4.3, pz - 5, 1.8, .55);
    if (f === 1 && vence('buho', dt, 18, 36) && !habla() && !tiros(15)) { SON.en(SON.una(['a_buho1', 'a_buho2'], 'a_buho1'), C.x + ra(-35, 35), C.y + 5, C.z + ra(-35, 35), 1.2, .06); anota('buho'); }
    if (alba && vence('ave', dt, 3, 8) && !habla() && !tiros(6)) SON.en(SON.una(['a_ave1', 'a_ave2', 'a_ave3', 'a_ave4'], 'a_ave1'), C.x + ra(-30, 30), C.y + 4, C.z + ra(-30, 30), 1.2, .2);
  };

  /* ---------------- cabina y caída */
  let cayendo = 0; const cabina = (voz) => { const C = CAM.position, puerta = 1 - cl(hyp(C.x + .9, C.z - 1.75) / 3.2, 0, 1);
    /* tres motores que no van al mismo régimen: el ambiente del guion pone uno, acá el segundo y el chiflón de la puerta, que crece al arrimarse */
    lazo('motor2', 'm_motor', .24 * voz, undefined, 0, { rate: 1.07, lp: 1500, pan: -.5 }); lazo('puerta', 'w_viento2', (.1 + .9 * puerta * puerta) * voz, undefined, 0, { lp: 900 + 7000 * puerta, pan: -.3 - .4 * puerta }); };
  const caida = (dt, voz) => { const C = CAM.position, h = Math.max(0, C.y - MUN.alt(C.x, C.z)), k = cl(h / 140, 0, 1), [ex, ez] = CAMC.est;
    if (!cayendo) { cayendo = 1; /* se abre la campana */ golpe('papel_b', C.x, C.y + 3, C.z, 3.2, .4, 3000); golpe('equipo_b', C.x, C.y, C.z, 1.4, .8, 6000); anota('apertura'); }
    /* arriba: viento abierto. Abajo: se apaga y aparecen los grillos, las ranas y un perro */
    lazo('aire', 'w_viento', (.08 + .95 * k * k) * voz, undefined, 0, { lp: 500 + 6500 * k, rate: .9 + .2 * k }); fac.viento = .12 + .9 * k; SON.pesa('viento', 1); SON.pesa('grillos', .4 + 2 * (1 - k));
    lazo('pasto', 'grillos_b', .16 * (1 - k) ** 2 * voz, undefined, 0); lazo('ranas', 'ranas_b', .3 * (1 - cl(h / 90, 0, 1)) * voz, undefined, 0, { pan: .4 });
    if (h < 90 && vence('perro', dt, 3, 6)) perro(ex - 7, ez + 7, 2.2);
    if (vence('arnes', dt, 1.2, 3.2)) golpe(R() < .5 ? 'cr_madera1' : 'cr_madera2', C.x, C.y + .6, C.z, .28, 1.5, 3000);
  };

  /* ---------------- lo que se acerca: camiones de lejos y aviones */
  const vienen = (voz) => { let v = null, dv = 230; for (const q of VEH) { if (q.tipo !== 'camion' || q.hp <= 0 || Math.abs(q.v || 0) < .3) continue; const d = d2(q.x, q.z); if (d < dv) { dv = d; v = q; } }
    /* antes el camión aparecía recién a 90 m: ahora se lo oye venir, opaco, y de cerca toma la posta su propio motor (50) */
    lazo('camion', 'm_motor', v ? .5 * tramo(230 - dv, 0, 120) * tramo(dv, 35, 90) * voz : 0, v && v.x, v && v.z, { lp: v ? 450 + 2400 * cl(1 - dv / 200, 0, 1) : 600, rate: .92, abierto: 1 });
    let n = 0; for (const a of AVA.L) { if (a.tipo !== 'junkers' || n >= 3) continue; const p = a.g.position, d = hyp(p.x - CAM.position.x, p.y - CAM.position.y, p.z - CAM.position.z), acerca = cl((d - (a.dAnt || d)) * -10 / (a.v || 45), -1, 1); a.dAnt = d;
      lazo('avion' + n, 'm_motor', d < 700 ? .85 / (1 + d / 130) * tramo(700 - d, 0, 200) * voz : 0, p.x, p.z, { rate: [.78, .84, .72][n] * (1 + .1 * acerca), lp: 500 + 4500 * (1 - cl(d / 600, 0, 1)), abierto: 1 }); n++; }
    for (; n < 3; n++) lazo('avion' + n, 'm_motor', 0);
  };

  let t = 0, prep = 0;
  const paso_ = (dt) => {
    for (let i = pend.length; i--;) if (RELOJ >= pend[i][0] || pend[i][2] !== JUEGO.cap) { const q = pend.splice(i, 1)[0]; if (q[2] === JUEGO.cap) q[1](); }
    if (!aqui()) { if (M.activo) { parar(); SON.tapa = null; } return; } M.activo = 1;
    if (!SON.tapa) SON.tapa = (x, y, z) => aqui() && M.mapa !== 'cabina' && !cayendo && tapado(x, y, z);
    if (!SON.nodo()) return; for (let i = 0; i < 3 && prep < LISTA.length; i++) SON.hay(LISTA[prep++]);
    if ((t -= dt) > 0) return; const e = .1; t = .1; const f = JUEGO.fase | 0, voz = habla() ? .6 : 1;
    const enCaida = f === 0 && M.mapa === 'campo' && !!JUG.ancla; if (!enCaida && cayendo) { cayendo = 0; delete fac.viento; lazo('aire', 'w_viento', 0); }
    if (enCaida) caida(e, voz); else if (M.mapa === 'cabina') cabina(voz); else if (M.mapa === 'ciudad' && f === 3) { ciudad(e, voz); pasos(); } else if (M.mapa === 'campo') { campo(e, voz, f); pasos(); }
    vienen(voz);
  };
  { const o = pasoOido; pasoOido = function (dt) { o(dt); paso_(dt); }; }
  { const c = SON.callar; SON.callar = () => { c(); parar(); pend.length = 0; cayendo = 0; for (const k in T_) delete T_[k]; }; }
  M.LISTA = LISTA; M.suelo = () => M.mapa === 'ciudad' ? sueloCiudad : sueloCampo; return M;
})();
