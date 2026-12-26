// Jugador automático de col1: anda con la palanca (choca de verdad), apunta y tira con dispersión, recibe daño y muere.
window.qaPersona = (O) => {
  const Q = window.Q = { O, ev: [], seen: new Set(), t0: RELOJ, muertes: 0, mf: {}, ruta: null, ri: 0, gk: '', gt: 0, prog: [0, 0, 0], trab: 0, lado: 0, ladoT: 0, apT: 0, obj: null, wp: 0, fin: 0, fases: {}, st: {}, pausas: 0 };
  const log = (k, s, clave) => { if (clave) { if (Q.seen.has(clave)) return; Q.seen.add(clave); } Q.ev.push((RELOJ - Q.t0).toFixed(0) + ' f' + JUEGO.fase + ' ' + k + ' ' + (s || '')); };
  const P = () => JUG.x.toFixed(1) + ',' + JUG.z.toFixed(1);
  const o0 = objetivo; objetivo = (t, ...r) => { if (t) log('OBJ', t); return o0(t, ...r); };
  const d0 = decir; decir = (id) => { if (RELOJ < VOZ.hasta - .35 && VOZ.id) log('VOZCORTADA', VOZ.id + ' <- ' + id + ' (' + (VOZ.hasta - RELOJ).toFixed(1) + ' s)'); return d0(id); };
  const h0 = danoJug; danoJug = function (d, x, z, por) { const v = JUG.hp; if (x !== undefined && JUG.st === 'pie' && d > 3) { const y = suelo(x, z) + 1.4; if (![1.45, .9, .4].some((h) => ve(x, y, z, JUG.x, JUG.y + h, JUG.z))) log('DANO_TRAS_PARED', 'de ' + x.toFixed(1) + ',' + z.toFixed(1) + ' a ' + P() + ' d=' + d.toFixed(0) + (por && por.n ? ' ' + por.n : ''), 'dp' + (x | 0) + ',' + (z | 0)); } h0(d, x, z, por); Q.dano = (Q.dano || 0) + Math.max(0, v - JUG.hp); };
  const av = UI.aviso; UI.aviso = (t, s, d) => { log('AVISO', t); return av(t, s, d); };
  JUEGO.rapido = O.rapido ? 1 : 0; iniciar(COLCAP, O.f || 0); JUG.inv = 0;
  const nav = () => MUN.nav;
  /* camino: se esquiva a las rondas tranquilas como lo haría quien las ve venir */
  const camino = (gx, gz) => { const N = nav(), B = []; if (O.sigilo && N) for (const v of VIG.L) { if (v.al) continue; for (const e of v.G) { if (e.muerto || e.fuera || hyp(e.x - JUG.x, e.z - JUG.z) > 60) continue; const R_ = O.radio || 9; for (let a = -R_; a <= R_; a += N.n) for (let b = -R_; b <= R_; b += N.n) { const x = e.x + a, z = e.z + b; if (a * a + b * b > R_ * R_ || hyp(x - JUG.x, z - JUG.z) < 2 || hyp(x - gx, z - gz) < 3) continue; const k = navK(x, z); if (!N.C[k]) { N.C[k] = 1; B.push(k); } } } }
    let r = ruta(JUG.x, JUG.z, gx, gz); for (const k of B) N.C[k] = 0; if (!r) r = ruta(JUG.x, JUG.z, gx, gz); return r; };
  const enemigos = () => ENT.filter((e) => !e.muerto && !e.fuera && e.b === 'U' && !e.en && !e.rend && !(e.vig && !e.vig.al));
  const eye = () => JUG.y + lerp(1.64, 1.02, JUG.ag);
  const blanco = () => { let m = null, md = O.alcance || 75; const L = O.atacaTodos ? ENT.filter((e) => !e.muerto && !e.fuera && e.b === 'U' && !e.en && !e.rend) : enemigos(); for (const e of L) { const d = hyp(e.x - JUG.x, e.z - JUG.z); if (d < md && ve(JUG.x, eye(), JUG.z, e.x, pecho(e), e.z)) { m = e; md = d; } } return m; };
  const usoVale = (u) => !/[Pp]iedra/.test(u.txt) && !(O.sinCufre && /Cufr/.test(u.txt)) && !(!O.cuartel && /camiones/.test(u.txt)) && !(/[Cc]urar|[Bb]otiqu|[Vv]endar/.test(u.txt) && JUG.hp > 55) && !u.hecho;
  const meta = () => {
    if (O.quieto) return null;
    if (O.retro !== undefined && JUEGO.fase === O.retro && RELOJ - Q.t0 < (O.retroSeg || 60)) return { x: O.retroA[0], z: O.retroA[1], k: 'retro', r: 1.5 };
    if (JUG.hp < 45) for (const u of USOS) if (/[Cc]urar|[Bb]otiqu|[Vv]endar/.test(u.txt)) return { x: u.x, z: u.z, u, k: 'curar', r: Math.max(.6, u.r - .5) };
    const W = (O.via || {})[JUEGO.fase]; if (W && GUI.obj && /faro|puesto viejo/.test($('#obj').textContent) && Q.wp < W.length) { const [x, z] = W[Q.wp]; if (hyp(x - JUG.x, z - JUG.z) < 3.5) Q.wp++; else return { x, z, k: 'wp' + Q.wp, r: 3 }; }
    const g = GUI.obj ? GUI.obj.e || GUI.obj : null; let m = null, md = 1e9; for (const u of USOS) { if (!usoVale(u) || u.e) continue; const d = hyp(u.x - JUG.x, u.z - JUG.z), dg = g ? hyp(u.x - g.x, u.z - g.z) : d; if (g && dg > 6 && !(d < 14 && /Cufr|camiones/.test(u.txt))) continue; if (d < md) { md = d; m = u; } }
    /* la puerta entre las dos piezas de la central: la grilla no la ve, una persona sí */ if (m && /Cortar la línea/.test(m.txt) && JUG.x < 104.2) return JUG.x < 101.2 || Math.abs(JUG.z + 188) > .25 ? { x: 101.5, z: -188, k: 'puerta1', r: .15 } : { x: 105, z: -188, k: 'puerta2', r: .3 };
    if (m) return { x: m.x, z: m.z, u: m, k: m.txt, r: Math.max(.5, m.r - .4) };
    if (g) return { x: g.x, z: g.z, k: $('#obj').textContent, r: 1.4 };
    for (const u of USOS) if (usoVale(u)) { const d = hyp(u.x - JUG.x, u.z - JUG.z); if (d < md) { md = d; m = u; } }
    if (m && JUEGO.fase < 4) return { x: m.x, z: m.z, u: m, k: m.txt, r: Math.max(.5, m.r - .4) };
    /* sin marca: seguir al que habla o esperar */ return null;
  };
  const agach = (v) => { if (!!JUG.agOn !== !!v) accion('agach', 1); };
  const tic = () => {
    const dt = 1 / 30;
    if (JUEGO.cap !== COLCAP) return (Q.fin = 'otro capítulo');
    if (JUEGO.muerto) { if (!JUEGO.on) { Q.muertes++; Q.mf[JUEGO.fase] = (Q.mf[JUEGO.fase] || 0) + 1; log('MUERTE', P() + ' u=' + quedan('U')); if (Q.muertes > (O.maxM || 4)) return (Q.fin = 'demasiadas muertes'); iniciar(COLCAP, JUEGO.fase); JUG.inv = 0; Q.wp = 0; Q.ruta = null; return; } paso(dt); return; }
    if (!JUEGO.on) return (Q.fin = 'partida apagada');
    if (CINE.esc) { Q.cine = (Q.cine || 0) + dt; if (O.salta && Q.cine > .8) { CINE.salta = 1; log('SALTA', JUG.st); Q.cine = 0; } } else Q.cine = 0;
    if (O.morirEn !== undefined && JUEGO.fase === O.morirEn && !Q.st.morir && JUG.st === 'pie' && RELOJ - Q.t0 > (O.morirA || 8) && !JUG.desarmado) { Q.st.morir = 1; danoJug(999, JUG.x, JUG.z + 1); paso(dt); return; }
    if (O.pausaCada && RELOJ > (Q.pT || Q.t0 + O.pausaCada) && !JUEGO.muerto) { Q.pT = RELOJ + O.pausaCada; pausar(); for (let i = 0; i < 30; i++) paso(dt); seguir(); Q.pausas++; }
    let T_ = null; JUG.mx = JUG.my = 0; JUG.fuego = 0;
    if (JUG.st === 'pie') {
      const arm = !JUG.desarmado; if (arm && (O.atacaTodos || VIG.al || JUEGO.fase === 4)) T_ = blanco();
      const M = meta();
      if (M && M.u && JUG.usoA === M.u) { if (!M.u.k) { accion('usar', 1); log('USA', M.u.txt, 'u' + M.u.txt + JUEGO.fase + P()); } }
      else if (JUG.usoA && usoVale(JUG.usoA) && !JUG.usoA.k && !/[Pp]iedra/.test(JUG.usoA.txt)) { accion('usar', 1); log('USA', JUG.usoA.txt, 'u' + JUG.usoA.txt + JUEGO.fase + P()); }
      const usando = JUG.usoA && JUG.usoA.k > 0;
      if (T_) { const d = hyp(T_.x - JUG.x, T_.z - JUG.z); Q.apT += dt; const yaw = Math.atan2(JUG.x - T_.x, JUG.z - T_.z), pit = Math.atan2(pecho(T_) + .05 - eye(), d); const k = Math.min(1, dt * 6); JUG.yaw += angD(JUG.yaw, yaw) * k; JUG.pit += (pit - JUG.pit) * k; if (!JUG.ap) accion('mira', 1); if (Q.apT > .7 && Math.abs(angD(JUG.yaw, yaw)) < .03 && JUG.tiroT <= 0 && RELOJ > (Q.tT || 0)) { JUG.fuego = 1; Q.tT = RELOJ + .5 + R() * .7; Q.tiros = (Q.tiros || 0) + 1; } } else { Q.apT = 0; if (JUG.ap) accion('mira', 1); }
      let cerca_ = 1e9, amen = null; for (const v of VIG.L) if (!v.al) for (const e of v.G) if (!e.muerto && !e.fuera) { const d = hyp(e.x - JUG.x, e.z - JUG.z); if (d < cerca_) { cerca_ = d; amen = e; } }
      if (O.sigilo) agach(cerca_ < 28 || !!T_ && JUEGO.fase === 4); else if (T_) agach(1); else agach(0);
      let esperar = O.sigilo && amen && cerca_ < 13 && ve(amen.x, amen.y + 1.6, amen.z, JUG.x, JUG.y + 1, JUG.z) && Math.abs(angD(amen.yaw, Math.atan2(JUG.x - amen.x, JUG.z - amen.z))) < 1.4; if (esperar) { Q.esp = (Q.esp || 0) + dt; if (Q.esp > 14) esperar = 0; if (Q.esp > 25) Q.esp = 0; } else Q.esp = Math.max(0, (Q.esp || 0) - dt * .3);
      const enCombate = T_ && JUEGO.fase === 4 && GUI.obj && /Aguant|Defend/.test($('#obj').textContent) && hyp(JUG.x - 24, JUG.z + 128) < 16;
      if (M && !usando && !esperar && !(T_ && O.atacaTodos) && !enCombate && hyp(M.x - JUG.x, M.z - JUG.z) > M.r) {
        const gk = M.k + Math.round(M.x / 2) + ',' + Math.round(M.z / 2);
        if (!Q.ruta || Q.gk !== gk || RELOJ > Q.gt) { if (Q.gk !== gk) Q.trab = 0; Q.gk = gk; Q.gt = RELOJ + 2.5; Q.ruta = /^puerta/.test(M.k) ? [[M.x, M.z]] : camino(M.x, M.z); Q.ri = 0; if (/^puerta/.test(M.k)) Q.ruta = [[M.x, M.z]]; if (!Q.ruta) { log('SIN_CAMINO', M.k + ' ' + M.x.toFixed(0) + ',' + M.z.toFixed(0) + ' desde ' + P(), 'sc' + gk); Q.ruta = [[M.x, M.z]]; } }
        while (Q.ri < Q.ruta.length - 1 && hyp(Q.ruta[Q.ri][0] - JUG.x, Q.ruta[Q.ri][1] - JUG.z) < .7) Q.ri++;
        let [wx, wz] = Q.ruta[Q.ri]; if (Q.ri >= Q.ruta.length - 1 && hyp(wx - JUG.x, wz - JUG.z) < .5) { wx = M.x; wz = M.z; }
        const a = Math.atan2(JUG.x - wx, JUG.z - wz); if (!T_) { JUG.yaw += angD(JUG.yaw, a) * Math.min(1, dt * 9); JUG.pit *= .95; } const rel = angD(JUG.yaw, a); let my = Math.cos(rel), mx = -Math.sin(rel); if (RELOJ < Q.ladoT) { mx = Q.lado; my = .2; } JUG.mx = mx * .85; JUG.my = my * .85;
        if (RELOJ - Q.prog[2] > 2) { if (hyp(JUG.x - Q.prog[0], JUG.z - Q.prog[1]) < .5) { Q.trab++; log('TRABA', P() + ' hacia ' + M.k + ' ' + M.x.toFixed(0) + ',' + M.z.toFixed(0) + ' n=' + Q.trab, 'tr' + (JUG.x / 3 | 0) + ',' + (JUG.z / 3 | 0)); Q.ladoT = RELOJ + .8; Q.lado = Q.trab % 2 ? 1 : -1; Q.ruta = null; if (Q.trab > 6) { log('SALTO_FORZADO', P(), 'sf' + (JUG.x | 0)); const d = hyp(wx - JUG.x, wz - JUG.z) || 1; JUG.x += (wx - JUG.x) / d * 2.5; JUG.z += (wz - JUG.z) / d * 2.5; Q.trab = 0; } } Q.prog = [JUG.x, JUG.z, RELOJ]; }
      } else Q.prog = [JUG.x, JUG.z, RELOJ];
    } else Q.prog = [JUG.x, JUG.z, RELOJ];
    paso(dt); CAM.updateMatrixWorld();
    if (CUADRO % 15 === 0) vigila();
  };
  const quieto = new Map();
  const vigila = () => {
    for (const e of ENT) { if (e.fuera || e.en) continue; const s = suelo(e.x, e.z, e.y + .1), g = e.y - s, id = e.id, q = (e.n || e.uni) + ' ' + e.x.toFixed(1) + ',' + e.z.toFixed(1) + ' modo=' + (e.modo || '') + (e.muerto ? ' muerto' : '');
      if (g > (e.muerto ? .6 : .35) && e.vy === undefined) { e.qaF = (e.qaF || 0) + 1; if (e.qaF > 4) log('FLOTA', q + ' dy=' + g.toFixed(2), 'fl' + id); } else e.qaF = 0;
      const gt = suelo(e.x, e.z, e.y + 1) - e.y; if (gt > .45 && !e.muerto) { e.qaH = (e.qaH || 0) + 1; if (e.qaH > 4) log('HUNDIDO', q + ' ' + gt.toFixed(2), 'hu' + id); } else e.qaH = 0;
      if (!e.muerto && !/sent/.test(e.modo || '') && e.vis) { const o = { x: e.x, z: e.z, y: e.y }; empuja(o, .12, 1.2); if (hyp(o.x - e.x, o.z - e.z) > .2) { e.qaD = (e.qaD || 0) + 1; if (e.qaD > 8) log('DENTRO', q, 'de' + id); } else e.qaD = 0; }
      if (!e.muerto && e.ruta && e.ri < e.ruta.length && !e.modo) { const w = quieto.get(id); if (!w || hyp(w[0] - e.x, w[1] - e.z) > .4) quieto.set(id, [e.x, e.z, RELOJ]); else if (RELOJ - w[2] > 9 && hyp(e.ruta[e.ruta.length - 1][0] - e.x, e.ruta[e.ruta.length - 1][1] - e.z) > 3) log('CONGELADO', q + ' orden=' + (e.orden && e.orden.t) + ' a ' + e.ruta[e.ruta.length - 1].map((v) => v.toFixed(0)), 'co' + id); } else quieto.delete(id);
    }
    const n = typeof ESQ !== 'undefined' && ESQ && ESQ.nievas; if (n && !n.muerto && !n.fijo && n.orden && n.orden.t === 'seg' && JUG.st === 'pie') { const d = hyp(n.x - JUG.x, n.z - JUG.z); if (d > 15) { Q.nl = (Q.nl || 0) + 1; if (Q.nl === 20) log('NIEVAS_LEJOS', d.toFixed(0) + ' m: nievas ' + n.x.toFixed(0) + ',' + n.z.toFixed(0) + ' yo ' + P()); } else Q.nl = 0; }
    if (GM.on) { Q.gm = (Q.gm || 0) + .5; if (Q.gm > 8) log('GESTO_PEGADO', GM.n, 'gm' + GM.n); } else Q.gm = 0;
    if (JUG.st === 'pie' && Math.abs(JUG.y - suelo(JUG.x, JUG.z, JUG.y)) > .6 && !JUG.salta) log('YO_FLOTA', P() + ' y=' + JUG.y.toFixed(1), 'yf' + (JUG.x | 0));
    if (JUG.st === 'pie') { const o = { x: JUG.x, z: JUG.z, y: JUG.y }; empuja(o, .15, 1.2); if (hyp(o.x - JUG.x, o.z - JUG.z) > .2) log('YO_DENTRO', P(), 'yd' + (JUG.x | 0)); }
    const tx = $('#obj').textContent; if (tx !== Q.obj) { Q.obj = tx; Q.objT = RELOJ; } else if (tx && RELOJ - Q.objT > 150) log('OBJETIVO_LARGO', tx + ' yo ' + P() + ' marca ' + (GUI.obj ? GUI.obj.x.toFixed(0) + ',' + GUI.obj.z.toFixed(0) : 'no') + ' usos ' + USOS.map((u) => u.txt).join('|') + ' u=' + quedan('U'), 'ol' + tx);
    if (O.textos) textos();
  };
  const vis = (el) => { if (!el || el.hidden) return null; for (let q = el; q && q !== document.body; q = q.parentElement) { if (q.hidden || q.style.display === 'none' || q.style.opacity === '0') return null; } const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden') return null; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 ? r : null; };
  const textos = () => { const L = []; for (const [k, sel] of [['sub', '#sub'], ['aviso', '#aviso'], ['obj', '#obj'], ['tituloNegro', '#negro h2'], ['textoNegro', '#negro p'], ['salta', '#salta'], ['usar', '#uso'], ['vigi', '#vigi'], ['rotulo', '#cine .ro.si'], ['meta', '.meta'], ['meta2', '.meta2']]) for (const el of document.querySelectorAll(sel)) { if (k === 'aviso' && !UI.avisando()) continue; if (/Negro/.test(k) && !(+NEG.style.opacity > .15)) continue; if (!el.textContent.trim()) continue; const r = vis(el); if (r) L.push([k, r, el.textContent.slice(0, 40)]); }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const [a, r, s] = L[i], [b, q, t] = L[j]; if (a === b) continue; const w = Math.min(r.right, q.right) - Math.max(r.left, q.left), h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); if (w > 6 && h > 6) log('TEXTO', a + '×' + b + ' «' + s + '» / «' + t + '» ' + w.toFixed(0) + 'x' + h.toFixed(0), 'tx' + a + b); } };
  window.qaPaso = (seg) => { for (let i = 0; i < seg * 30 && !Q.fin; i++) { tic(); if (O.hasta !== undefined && JUEGO.fase >= O.hasta) { Q.fin = 'llegó a fase ' + JUEGO.fase; } if (!Q.fin && CINE && $('#negro h2') && /✓|—/.test(NEG.textContent) && +NEG.style.opacity > .9) Q.fin = 'cierre'; } const ev = Q.ev.splice(0); return { fin: Q.fin, ev, est: [(RELOJ - Q.t0).toFixed(0), 'f' + JUEGO.fase, JUG.st, P(), 'hp' + JUG.hp.toFixed(0), 'U' + quedan('U'), 'al' + VIG.al, 'm' + Q.muertes, 'dano' + (Q.dano || 0).toFixed(0), 'tiros' + (Q.tiros || 0), $('#obj').textContent.slice(0, 60)].join(' ') }; };
};
