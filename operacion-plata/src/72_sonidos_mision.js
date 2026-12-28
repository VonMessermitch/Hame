/* SONIDOS DE CADA MISIÓN · variantes (sin repetir la última), arma ajena cerca o lejos, cerrojo y vainas, impactos por material, pasos sin repetir y detalles sueltos.
   Todo lo nuevo viene en el banco aparte (tools/banco_audio.py): si no bajó, S.hay() dice que no y suena la muestra de siempre. */
'use strict';
const VARIA = (() => {
  const partes = (o) => { for (const k in o) o[k] = o[k].split(' '); return o; };
  const V = partes({ mann: 'fz_tiro1 fz_tiro2 mann mann2 mann_b mann_c', mann2: 'fz_tiro2 fz_tiro1 mann2 mann mann_b mann_c', fusil: 'fusil fusil2 fusil_b fusil_wf', fusil2: 'fusil2 fusil fusil_b fusil_wf', pistola: 'pistola pistola_rev pistola_b pistola_wf', steyr: 'steyr pistola_rev pistola_wf',
    mg_t: 'mg_t mg_c', mg_p: 'mg_p mg_b', mg_vk: 'mg_vk1 mg_vk2 mg_vk3 mg_vk4 mg_vk5 mg_vk6 mg_vk7 mg_vk8', mg_l: 'mg_l mg_d', t99: 't99 mg_d', mg: 'mg mg_wf mg_aire', fusiles: 'fusiles fusiles_b', subfusil: 'subfusil subfusil_sten subfusil_mp40 subfusil_ppsh subfusil_beretta subfusil_sten2',
    ex1: 'ex1 ex4 ex_wf', ex2: 'ex2 ex5 ex_wf', ex3: 'ex3 ex4 ex5 ex_wf', exg1: 'exg1 exg3 exg_wf', exg2: 'exg2 exg3 exg_wf', exl1: 'exl1 exl_flak', exl2: 'exl2 exl_obus', exl3: 'exl3 exl_flak exl_obus', exmetal: 'exmetal exmetal_b',
    tanque_tiro: 'tanque_tiro tanque_tiro_b tanque_tiro_c tanque_tiro_d tanque_tiro_e tanque_tiro_f', naval: 'naval naval_b naval_c naval_d naval_e', mort: 'mort mort_b mort_d', mort_c: 'mort_c mort_c_b', silbN: 'silbN silbN_b silbN_c', silbC: 'silbC silbC_b silbC_c',
    wz1: 'wz1 wz5 wz_wf', wz2: 'wz2 wz6', wz3: 'wz3 wz5 wz_wf', wz4: 'wz4 wz6', rebote: 'rebote rebote_b', blind: 'blind blind_b', carga: 'carga carga_b', avion: 'avion avion_b', trueno: 'trueno trueno_b trueno_c', silbM: 'silbM silbM_b', alarma: 'alarma alarma_b alarma_c', g_tira: 'g_tira g_tira_b g_tira_c',
    rec_smg: 'rec_smg rec_smg_b rec_smg_c rec_smg_d', rec_pis: 'rec_pis rec_pis_b rec_pis_c rec_pis_d', papel: 'papel papel_b papel_c', equipo: 'equipo equipo_b equipo_c', tecla: 'tecla tecla_b tecla_m0 tecla_m1 tecla_m2', cerrojo: 'fz_ciclo cerrojo1 cerrojo2 cerrojo3', vaina: 'fz_vaina vaina1 vaina2 vaina3 vaina4', escombro: 'escombro1 escombro2 escombro3 escombro4',
    imp_tierra: 'imp_tierra1 imp_tierra2 imp_tierra3 imp_tierra4', imp_piedra: 'imp_piedra1 imp_piedra2 imp_piedra3', imp_madera: 'imp_madera1 imp_madera2', imp_metal: 'imp_metal1 imp_metal2 blind_b', imp_carne: 'imp_carne', imp_agua: 'imp_agua1 imp_agua2', imp_vidrio: 'imp_vidrio1 imp_vidrio2', casco: 'd_casco1 d_casco2', acero: 'bayo2' });
  /* el arma ajena a más de 70 m suena con su toma de lejos */
  const LEJOS = partes({ mann: 'fusil_lejos1 fusil_lejos2', mann2: 'fusil_lejos1 fusil_lejos2', fusil: 'fusil_lejos1 fusil_lejos2', fusil2: 'fusil_lejos1 fusil_lejos2', mg_t: 'mg_lejos mg_lejos_wf', mg_p: 'mg_lejos mg_lejos_wf', mg_vk: 'mg_lejos mg_lejos_wf', mg_l: 'mg_lejos mg_lejos_wf', mg: 'mg_lejos mg_lejos_wf', t99: 'mg_lejos mg_lejos_wf', subfusil: 'subfusil_lejos', pistola: 'pistola_lejos', steyr: 'pistola_lejos' });
  /* pasos: las muestras de cada suelo */
  const PASOS = partes({ tierra: 'tierra1 tierra2 tierra3 tierra4 tierra5 tierra6 tierra7', pasto: 'pasto1 pasto2 pasto3 blando1 blando2 blando3 tierra1', piedra: 'piedra1 piedra2 piedra3 piedra4 piedra5 piedra6 piedra7', madera: 'madera1 madera2 madera3 madera4 madera5 madera6', metal: 'metal1 metal2 metal3', nieve: 'nieve1 nieve2 nieve3 nieve4 nieve5 nieve6', vadeo: 'vadeo1 vadeo2 vadeo3 vadeo4 vadeo5' });
  const PASO = /^(tierra|piedra|madera|metal|nieve|vadeo)[1-9]$/, DISPARO = /^(fusil|fusil2|mann|mann2|pistola|steyr|subfusil|mg_t|mg_p|mg_vk|mg_l|t99)$/, ult = {}, racha = [];
  /* una de las listas, nunca la que sonó recién */
  const otra = (grupo, L) => { let l = L.filter(SON.hay); if (!l.length) return L[0]; if (l.length > 1) l = l.filter((n) => n !== ult[grupo]); return ult[grupo] = l[R() * l.length | 0]; };
  const piso = (x, z, y) => MUN.piso ? MUN.piso(x, z, y) : 'piedra';
  /* qué se pide de verdad cuando el juego pide n; d: distancia; propio: es del jugador */
  const MIA = { mann: ['fz_tiro1', 'fz_tiro2'], mann2: ['fz_tiro1', 'fz_tiro2'] }, FIJA = /^(pistola|steyr|subfusil|rec_)/;   /* el arma del jugador suena siempre a la misma arma: solo cambia el tono */
  const elegir = (n, d, x, y, z, propio) => {
    if (propio) { if (MIA[n]) return otra('mia', MIA[n]); if (FIJA.test(n)) return n; }
    const p = PASO.exec(n); if (p) { const c = CAPS[JUEGO.cap], s = p[1] === 'tierra' && (c.c === 'formosa' || c.id === 'a3') ? 'pasto' : p[1]; return otra('paso', PASOS[s]); }
    if (n === 'motor' && SON.hay('m_motor')) return 'm_motor'; if (n === 'tanque' && SON.hay('m_tanque')) return 'm_tanque';
    if (n === 'caida') { if (MUN.agua && y < nivelMar(x, z) + .3 && MUN.alt(x, z) < nivelMar(x, z) - .15 && SON.hay('caida_agua')) return 'caida_agua'; const s = piso(x, z, y), m = 'caida_' + (s === 'tierra' ? 'pasto' : s); return R() < .7 && SON.hay(m) ? m : n; }
    if (d > 70 && LEJOS[n] && LEJOS[n].filter(SON.hay).length) return otra('l_' + n, LEJOS[n]);
    if (!propio && /^rec_[abc]$/.test(n)) return otra(n, [n, n + '_v']);   /* las de los demás y las de los blindados: también las de tambor */
    if (n === 'mg_vk' && !V.mg_vk.some(SON.hay)) n = 'mg_p'; /* mientras baja el banco */ const L = V[n]; if (!L) return n;
    if (n === 'subfusil') { /* en ráfaga no se cambia de arma: se elige al empezar cada una */ const q = racha[propio] || (racha[propio] = { t: -9, n }); if (RELOJ - q.t > .35 || RELOJ < q.t) q.n = otra(n, L); q.t = RELOJ; return q.n; }
    return otra(n, L);
  };
  const en = SON.en, ui = SON.ui, lazo = SON.lazo;
  /* lo que llega un rato después */ const pend = [], luego = (s, fn) => pend.push([RELOJ + s, fn, JUEGO.cap]); const cuando = {};
  const cada = (k, s) => { if (RELOJ >= cuando[k] && RELOJ - cuando[k] < s) return false; cuando[k] = RELOJ; return true; };
  /* piso mojado y sin techo arriba: la pisada chapotea */ const charco = (n, v, fn) => { if (/^(tierra|piedra)[1-9]$/.test(n) && typeof CLIMA !== 'undefined' && CLIMA.moja > .4 && CLIMA.dentro < .5 && R() < CLIMA.moja * .8 && PASOS.vadeo.some(SON.hay)) fn(otra('charco', PASOS.vadeo), (v === undefined ? .6 : v) * CLIMA.moja * .7); };
  SON.en = (n, x, y, z, v, va) => { const C = CAM.position, d = hyp(x - C.x, y - C.y, z - C.z); if (d < 22) charco(n, v, (m, w) => en(m, x, y, z, w, .2)); en(elegir(n, d, x, y, z, 0), x, y, z, v, DISPARO.test(n) ? Math.max(va || 0, .045) : va);
    if (d < 16 && /^(mann|fusil)2?$/.test(n) && cada('cerr', .4)) luego(.5, () => en(otra('cerrojo', V.cerrojo), x, y, z, .5, .06));   /* el cerrojo del que tiró cerca */
    if (d < 30 && /^ex[123g]/.test(n) && cada('esc', 1.5) && V.escombro.filter(SON.hay).length) luego(.45, () => en(otra('esc', V.escombro), x, y, z, .7, .1)); };
  SON.ui = (n, v, va) => (charco(n, v, (m, w) => ui(m, w, .2)), ui)(elegir(n, 0, JUG.x, JUG.y, JUG.z, 1), v, DISPARO.test(n) ? Math.max(va || 0, .035) : va);
  const LIMPIO = { motor: 'm_motor', tanque: 'm_tanque' };   /* las grabaciones a su tono natural; si el banco no bajó, las de siempre */
  SON.lazo = (n, v, r) => LIMPIO[n] && SON.hay(LIMPIO[n]) ? lazo(LIMPIO[n], v, r) : lazo(R() < .5 && SON.hay(n + '_b') ? n + '_b' : n, v, r);

  const suelto = (n, v) => { if (V[n].some(SON.hay)) ui(otra(n, V[n]), v, .06); };
  const duro = () => /piedra|metal|madera/.test(piso(JUG.x, JUG.z, JUG.y));
  /* después del tiro: cerrojo del Mannlicher, vaina que cae en piso duro y, al aire libre, la cola que vuelve de lejos */
  const tira = disparar; disparar = function () { const j = JUG, k = j.arma, antes = j.bal[k]; tira(); if (j.bal[k] !== antes - 1) return;
    if (k === 'fusil') { if (duro()) luego(1.05, () => suelto('vaina', .22));
      if (/campo|abierto|sierra|calle/.test(OIDO.n) && cada('cola', 2.5) && SON.hay('fusil_cola')) luego(.2, () => ui('fusil_cola', .16, .05)); }
    else if (duro() && cada('vaina', .45)) luego(.4, () => suelto('vaina', .18)); };
  const torreta = tiroTorreta; tiroTorreta = function (v) { torreta(v); if (cada('vaina_t', .5)) luego(.35, () => suelto('vaina', .2)); };
  /* impactos cercanos, según el material; la tela y el agua no */
  const MAT = { madera: 'imp_madera', metal: 'imp_metal', arena: 'imp_tierra', dura: 'imp_piedra', muro: 'imp_piedra', agua: 'imp_agua' };
  const pega = impacto, ARRIBA = new T.Vector3(0, 1, 0); impacto = function (x, y, z, n, tipo, k) { /* la bala que da en el fondo pegó antes en el agua: chorrito y chasquido en la superficie */ if (MUN.agua && tipo !== 'metal' && tipo !== 'madera') { const m = nivelMar(x, z); if (y < m - .04 && MUN.alt(x, z) < m - .04) { y = m; n = ARRIBA; tipo = 'agua'; for (let i = 0; i < 4; i++) FX.h.pon(x, y, z, ra(-.25, .25), ra(2.4, 4.2), ra(-.25, .25), ra(.4, .65), .05, .16, 0xdfe8e8, .7, -9); } } pega(x, y, z, n, tipo, k); const g = MAT[tipo || 'dura']; if (!g || hyp(x - CAM.position.x, z - CAM.position.z) > 28 || !cada('imp', .09)) return; if (V[g].some(SON.hay)) en(otra(g, V[g]), x, y, z, .7, .1); };

  const hiere = sangre; sangre = function (x, y, z, dx, dz) { hiere(x, y, z, dx, dz); if (hyp(x - CAM.position.x, z - CAM.position.z) < 22 && cada('carne', .25) && SON.hay('imp_carne')) en('imp_carne', x, y, z, .5, .12); };
  /* la explosión cerca de las casas baja los vidrios; la bayoneta que entra o choca con otro fusil; el grito de los que cargan */
  const CASAS = /^(p[34578]|f4|a3p|a8)$/, revienta = estallido; estallido = function (x, y, z, r, tipo) { revienta(x, y, z, r, tipo); if (tipo === 'agua' || r < 2.5 || !CASAS.test(CAPS[JUEGO.cap].id || 'p' + JUEGO.cap) || hyp(x - CAM.position.x, z - CAM.position.z) > 55 || !V.imp_vidrio.some(SON.hay) || !cada('vidrio', 5)) return; luego(ra(.12, .3), () => en(otra('vidrio', V.imp_vidrio), x + ra(-5, 5), y + 3, z + ra(-5, 5), .8, .08)); };
  const pelea = golpea; golpea = function (e, o, k, A) { const n = DUELO.n, p = DUELO.par; pelea(e, o, k, A); if (DUELO.n === n || hyp(o.x - CAM.position.x, o.z - CAM.position.z) > 25) return; if (DUELO.par !== p) { if (SON.hay('bayo2')) en('bayo2', o.x, e.y + 1.2, o.z, .7, .1); } else if (!/culatazo/.test(k) && SON.hay('bayo1')) en('bayo1', o.x, e.y + 1.1, o.z, .7, .1); };
  let gritoN = 0; const grita = () => { if (!cada('grito_r', .5) || RELOJ < gritoN && gritoN - RELOJ < 30 || !SON.hay('d_grito')) return; let n = 0, x = 0, y = 0, z = 0; for (const e of ENT) if (!e.muerto && e.carga && e.vf > 2.2 && e.lej > 8 && e.lej < 70) { n++; x += e.x; y += e.y; z += e.z; } if (n < 3) return; gritoN = RELOJ + ra(16, 26); en('d_grito', x / n, y / n + 1.4, z / n, .9, .06); };
  /* detalles que suenan de tanto en tanto, por misión: [sonidos, volumen]; el que está dos veces sale el doble. cada: segundos entre uno y otro */
  const art = ['art_lejos1 art_lejos2 art_lejos3', .3], tiros = ['d_tiroteo d_rafaga_smg', .2], madera = ['cr_madera1 cr_madera2', .2], viento = ['rafaga_viento', .3], campana = ['campana_lejos', .22], chapa = ['cr_chapa1 cr_chapa2 cr_chapa3', .26];
  const puerta = ['d_puerta d_puerta2', .16], fuego = ['d_fuego', .18], alambre = ['d_alambre', .14], ave = ['d_alondra', .14], tel = ['d_telefono', .12], derrumbe = ['d_derrumbe', .2], equipo = ['d_herramientas d_cantimplora d_pala d_alicate d_armado', .12];
  const barco = [['d_vapor', .16], ['d_escotilla d_acero', .13], ['campana_barco', .15], ['d_cadena', .16]];
  const P = (min, max, ...L) => ({ min, max, L });
  const MIS = { p0: P(10, 20, madera, campana, puerta, art, ['d_papeles', .12]), p1: P(9, 18, madera, ['d_casco1 d_casco2', .3], ['d_agua', .2], campana, art, ['d_cadena', .14]), p2: P(8, 16, madera, ['d_agua', .18], art, art, tiros),
    p3: P(10, 20, campana, puerta, madera, art, tiros), p4: P(9, 18, campana, madera, art, tiros, fuego, derrumbe), p5: P(8, 17, art, madera, fuego, campana, tiros, derrumbe), p6: P(9, 19, viento, viento, art, campana, ave),
    p7: P(8, 16, art, fuego, madera, campana, tiros, derrumbe), p8: P(9, 18, art, fuego, madera, campana, tiros),
    f1: P(9, 18, viento, ['d_rio', .2], equipo, madera, ave, tel), f2: P(8, 16, ['d_rio', .24], viento, art, equipo, alambre, ave), f3: P(9, 18, viento, art, art, tiros, equipo, alambre),
    f4: P(9, 18, art, madera, puerta, fuego, tiros, tel), f5: P(10, 20, viento, art, madera, equipo, tiros, alambre), f6: P(11, 22, viento, campana, ['d_rio', .2], art, ave),
    a1: P(7, 15, chapa, chapa, ['d_agua', .2], ...barco), a2: P(7, 15, chapa, chapa, ['d_gota', .2], ['d_bengala', .14], ...barco),
    a3p: P(9, 18, viento, viento, campana, madera, puerta, art, fuego, ave, tel),
    a8: P(9, 18, campana, madera, puerta, art, art, tiros, derrumbe, ave, tel),
    a3: P(9, 19, viento, viento, madera, equipo, puerta, art, ave, tel, alambre, ['d_bengala', .14]), a4: P(7, 14, viento, viento, viento, madera, art),
    r1: P(10, 20, viento, equipo, madera, ave, puerta), r2: P(9, 18, viento, viento, viento, equipo, ave), r3: P(9, 18, viento, viento, viento, equipo), r4: P(7, 15, viento, viento, art, tiros, tiros, equipo) };
  let cap = -1, prox = 0, revisa = 0;
  const paso_ = () => {
    if (JUEGO.on) grita();
    for (let i = pend.length - 1; i >= 0; i--) { const [t, fn, c] = pend[i]; if (c !== JUEGO.cap || RELOJ < t - 5) pend.splice(i, 1); else if (RELOJ >= t) { pend.splice(i, 1); fn(); } }
    if (!JUEGO.on) return; const id = CAPS[JUEGO.cap].id || 'p' + JUEGO.cap, m = MIS[id]; if (!m) return;
    if (JUEGO.cap !== cap) { cap = JUEGO.cap; prox = RELOJ + 4; revisa = 0; }
    if (RELOJ >= revisa || RELOJ < revisa - 3) { /* precarga de la misión: cuando el banco baje, se van decodificando */ revisa = RELOJ + 2; const q = ['lluvia_b', 'voces_b', 'grillos_b', 'motor_b', 'tanque_b', 'avion_b', 'galope_b']; for (const [n] of m.L) q.push(...n.split(' ')); for (const k of ['cerrojo', 'vaina', 'escombro', 'imp_tierra', 'imp_piedra', 'imp_madera', 'imp_metal', 'imp_carne', 'imp_agua', 'imp_vidrio', 'silbM', 'wz1', 'wz2', 'rebote']) q.push(...V[k]); for (const a of JUG.armas) for (const k of ARMAS[a].snd) q.push(...V[k] || [], ...LEJOS[k] || []); q.push('caida_agua', 'bayo1', 'bayo2', 'd_rampa'); q.forEach(SON.hay); }
    if (RELOJ < prox && prox - RELOJ < 30) return; prox = RELOJ + ra(m.min, m.max);
    if (RELOJ < VOZ.hasta + .5) { prox = RELOJ + 2; return; }   /* no se pisa a nadie que esté hablando */
    const [lista, v] = m.L[R() * m.L.length | 0], l = lista.split(' '); if (/art_/.test(lista) && typeof BATALLA !== 'undefined' && BATALLA.truena) return; /* la artillería ya la pone 86, con su fogonazo */ if (!l.some(SON.hay)) return;
    const a = R() * PI * 2, d = ra(7, 18), bajo = /cuarto|nave|madera|bodega|tunel/.test(OIDO.n) && /art|viento|tiro|rafaga|alondra/.test(lista) ? .5 : 1;
    en(otra('det', l), CAM.position.x + Math.sin(a) * d, CAM.position.y, CAM.position.z + Math.cos(a) * d, v * bajo * (1 + d / 16), .05);
  };
  const oido = pasoOido; pasoOido = function (dt) { oido(dt); paso_(); };
  return { elegir, V, LEJOS, PASOS, MIS };
})();
