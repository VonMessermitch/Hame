/* HUD · PATHFINDER en el teléfono: el aviso de vigilancia se lee de un vistazo (forma, palabra y rumbo, no solo color), las marcas secundarias buscan hueco sin tapar mandos ni mira,
   el botón de usar muestra qué hace y cuánto falta, los avisos no se pisan y la caída se salta con un botón claro. No mueve mandos ni toca ajustes guardados. */
'use strict';
const HUDC = { R: [], rc: 0, obj: '', av: null, avT: -9, cola: null };
{ const css = document.createElement('style');
  css.textContent = '#vigi2{position:absolute;left:50%;top:30%;transform:translateX(-50%);display:flex;align-items:center;gap:7px;padding:3px 11px 7px 4px;background:rgba(8,10,12,.82);border:1px solid rgba(236,230,214,.55);border-radius:20px;white-space:nowrap;font-weight:700;font-size:14px;color:#f1ead4;overflow:hidden}'
    + '#vigi2 .ru{width:28px;height:28px;border-radius:50%;background:rgba(236,230,214,.14);flex:none}#vigi2 .ru svg{width:28px;height:28px;display:block;fill:currentColor}#vigi2 .ic{width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}'
    + '#vigi2 u{position:absolute;left:0;right:0;bottom:0;height:5px;background:rgba(236,230,214,.18);text-decoration:none}#vigi2 i{display:block;height:100%;background:repeating-linear-gradient(90deg,currentColor 0 6px,transparent 6px 9px)}'
    + '#vigi2.al{color:#ffb19a;border:2px solid #ff6a42;background:rgba(62,14,6,.88);font-size:15.5px;animation:vigi2 .5s ease-in-out infinite alternate}#vigi2.al i{background:currentColor}#vigi2.bus{color:#bfe0f5}@keyframes vigi2{to{box-shadow:0 0 0 4px rgba(255,106,66,.35)}}'
    + '.hudm{position:absolute;left:0;top:0;pointer-events:none;display:flex;align-items:center;gap:6px;padding:2px 7px 3px 6px;background:rgba(8,9,10,.66);border-left:2px solid #cfd8c8;font-size:12px;line-height:1.25;font-weight:500;color:#e4ebdd;white-space:nowrap}.hudm i{width:8px;height:8px;border:2px solid #cfd8c8;transform:rotate(45deg);flex:none}#hud.cine .hudm,#hud.cine #vigi2{display:none}'
    + '#b_usar{--s:66px;--r:167px;--b:33px}#b_usar::after{content:"";position:absolute;inset:-7px;border-radius:50%;pointer-events:none;background:conic-gradient(#ffd27a calc(var(--p,0)*1turn),rgba(8,9,10,.6) 0);-webkit-mask:radial-gradient(closest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));mask:radial-gradient(closest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));opacity:0}#b_usar.andando::after{opacity:1}'
    + '#obj.nuevo{animation:objn 1.1s ease-in-out 3}@keyframes objn{50%{background-color:rgba(150,106,30,.85);border-left-color:#ffe2a0}}'
    + '#salta{min-height:48px;padding:8px 16px;background:rgba(13,16,19,.82);border:2px solid #ece6d6;border-radius:24px;font-weight:700;top:calc(6px + env(safe-area-inset-top))}#salta::after{content:"  \\25B6\\25B6";font-size:11px;white-space:pre}'
    /* pantalla baja: el subtítulo entra entre el objetivo y los cartuchos aun con letra grande (antes los pisaba y llegaba a la mira) */
    + '@media (max-height:440px){html body:not(.cine) #sub#sub{top:calc(45px + env(safe-area-inset-top));max-width:calc(43vw - 24px - env(safe-area-inset-right));min-width:0;transform:translateX(calc(-50% - 14px));font-size:min(calc(14.5px * var(--st)),16px)}}@media (max-height:440px) and (max-width:700px){html body:not(.cine) #sub#sub{max-width:calc(100vw - 418px - env(safe-area-inset-right));min-width:200px;transform:translateX(calc(-50% - 24px));font-size:min(calc(13px * var(--st)),14.5px)}}@media (max-width:700px){html body #hud #prompt{top:55%}}'
    + 'body.caida #hud #vida,body.caida #hud #postura{display:none}@media (prefers-reduced-motion:reduce){#vigi2.al,#obj.nuevo{animation:none}}';
  document.head.append(css);
  /* ---------------- vigilancia: rumbo en un dial (arriba = adelante), dibujo y palabra según el estado, barra de cuánto falta */
  const IC = { al: 'M12 3L22 21H2zM12 10v4M12 17.500v.1', ve: 'M2 12q10-11 20 0q-10 11-20 0zM12 10a2 2 0 1 0 .1 0', duda: 'M8 8.500a4 4 0 1 1 6 3.500q-2 1-2 3.500M12 20v.1', busca: 'M10 4a6 6 0 1 0 .1 0M15 15l6 6', cuerpo: 'M5 5l14 14M19 5L5 19' };
  const E = document.createElement('div'); E.id = 'vigi2'; E.hidden = true; E.setAttribute('role', 'status');
  E.innerHTML = '<span class="ru"><svg viewBox="0 0 28 28"><path d="M14 2L22 17L14 13L6 17z"/></svg></span><svg class="ic" viewBox="0 0 24 24"><path/></svg><b></b><u><i></i></u>';
  VIG.ojo = E; $('#hud').append(E); const [ru, ic, tx, ba] = E.children; let alto = 0;
  vigMarca = function (ojo, est, de) {
    E.hidden = !de || !est; if (E.hidden) return; ba.firstChild.style.width = ojo * 100 + '%';
    if (VIG.est !== est || !tx.textContent) { VIG.est = est; E.className = est === 'al' || est === 'cuerpo' ? 'al' : est === 've' ? '' : 'bus'; tx.textContent = VIG_TXT[est] || ''; ic.firstChild.setAttribute('d', IC[est] || IC.ve); alto = 0; }
    const dx = de.x - JUG.x, dz = de.z - JUG.z, c = Math.cos(JUG.yaw), s = Math.sin(JUG.yaw); ru.firstChild.style.transform = 'rotate(' + Math.atan2(dx * c - dz * s, -dx * s - dz * c).toFixed(2) + 'rad)';
    if (!alto || CUADRO % 6 === 0) { /* debajo del subtítulo y por encima de la mira */ alto = E.offsetHeight; const S = $('#sub'), sb = S.hidden ? 0 : S.getBoundingClientRect().bottom, m = innerHeight / 2; let y = Math.max(innerHeight * .26, sb + 6), x = innerWidth / 2; if (y + alto > m - 15) y = sb + 3; if (y + alto > m - 15) { /* subtítulo muy alto: al costado de la mira, del lado sin botones */ y = Math.max(m - alto / 2, sb + 3); x += (AJ.zurdo ? 1 : -1) * (E.offsetWidth / 2 + 44); } E.style.top = Math.round(y) + 'px'; E.style.left = Math.round(x) + 'px'; }
  };
  /* ---------------- marcas secundarias: ficha chica sobre el lugar (o al borde, con flecha); si ahí hay un mando, un texto o la mira, se corre al hueco más cercano */
  const zonas = () => { const R_ = HUDC.R = []; for (const e of document.querySelectorAll('#brujula,#obj:not(:empty),#muni,#sub,#vida,#postura,#aviso,#prompt,#dirc,#hud .bt,#vigi2,#salta,#est9>div')) { if (e.hidden || !e.offsetWidth || e.id === 'aviso' && e.style.opacity !== '1') continue; R_.push(e.getBoundingClientRect()); }
    R_.push({ left: innerWidth / 2 - 34, right: innerWidth / 2 + 34, top: innerHeight / 2 - 30, bottom: innerHeight / 2 + 30 }); const M = $('#meta'); if (!M.hidden) { const r = M.firstElementChild.getBoundingClientRect(); R_.push({ left: r.left - 18, right: r.right + 18, top: r.top, bottom: r.bottom + 18 }); } };
  const libre = (x, y, w, h, L) => x >= 4 && x + w <= innerWidth - 4 && y >= 4 && y + h <= innerHeight - 4 && !L.some((r) => x < r.right + 3 && x + w > r.left - 3 && y < r.bottom + 3 && y + h > r.top - 3);
  COLM.pinta = () => {
    const L = COLM.L; while (COLM.el.length < L.length) { const d = document.createElement('div'); d.className = 'hudm'; d.hidden = true; d.append(document.createElement('i'), document.createElement('span')); $('#hud').append(d); COLM.el.push(d); }
    if (CUADRO % 8 === 0 || !HUDC.R.length) zonas(); const puestas = [];
    COLM.el.forEach((d, i) => {
      const q = L[i]; d.hidden = !q || JUG.st === 'cine' || hyp(q.x - JUG.x, q.z - JUG.z) < 3.5; if (d.hidden) return;
      const D = hyp(q.x - CAM.position.x, q.z - CAM.position.z), a = angD(0, JUG.yaw - (Math.atan2(q.x - CAM.position.x, q.z - CAM.position.z) - PI)); _va.set(q.x, suelo(q.x, q.z) + 1.8, q.z).project(CAM); const v = Math.abs(a) < 1.3 && _va.z < 1 && Math.abs(_va.x) < .86;
      const t = (v ? '' : a > 0 ? '' : '‹ ') + q.t + ' · ' + Math.round(D) + ' m' + (v || a <= 0 ? '' : ' ›'); if (d.lastChild.textContent !== t) d.lastChild.textContent = t;
      const w = d.offsetWidth, h = d.offsetHeight, x0 = v ? (_va.x * .5 + .5) * innerWidth - w / 2 : a > 0 ? innerWidth * .9 - w : innerWidth * .1, y0 = v ? cl((-_va.y * .5 + .5) * innerHeight - h, innerHeight * .2, innerHeight * .66) : innerHeight * .4;
      const hacia = x0 + w / 2 > innerWidth / 2 ? -1 : 1, Z = puestas.length ? HUDC.R.concat(puestas) : HUDC.R; let X, Y, ok = 0;
      for (let k = 0; k < 5 && !ok; k++) for (const j of [0, 1, -1, 2, -2, 3, -3, 4]) { X = x0 + hacia * k * 56; Y = y0 + j * (h + 5); if (libre(X, Y, w, h, Z)) { ok = 1; break; } }
      if (!ok) { d.hidden = true; return; } puestas.push({ left: X, right: X + w, top: Y, bottom: Y + h }); d.style.transform = 'translate(' + Math.round(X) + 'px,' + Math.round(Y) + 'px)';
    });
  };
  /* ---------------- usar: el dibujo dice si es una piedra; el aro, cuánto falta en las acciones que llevan tiempo */
  const bu = $('#b_usar'), mano = bu.innerHTML, piedra = '<svg viewBox="0 0 24 24"><path d="M5 14c1-8 8-12 15-8M17 2l3 4l-5 2"/><path d="M4 18l3-2l4 1l1 3l-3 2l-4-1z"/></svg>';
  const u0 = UI.uso; let uA = null;
  UI.uso = (u) => { if (u !== uA) { uA = u; if (u) bu.innerHTML = /^Tirar.*piedra/i.test(u.txt) ? piedra : mano; } u0(u); const k = u && u.k || 0; bu.classList.toggle('andando', k > 0); if (k) bu.style.setProperty('--p', Math.min(1, k).toFixed(2)); };
  /* ---------------- objetivo nuevo: parpadea para que de noche no pase de largo */
  const o0 = UI.obj; UI.obj = (t, s) => { o0(t, s); const e = $('#obj'); if (t && t !== HUDC.obj) { HUDC.obj = t; e.classList.remove('nuevo'); void e.offsetWidth; e.classList.add('nuevo'); } };
  /* ---------------- avisos: en Colonia, uno que acaba de salir no se pisa; el siguiente espera (queda el último) */
  const av0 = UI.aviso, sin0 = UI.sinAviso;
  UI.aviso = (t, s, d) => { if (JUEGO.cap === COLCAP && HUDC.av !== t && RELOJ - HUDC.avT >= 0 && RELOJ - HUDC.avT < 2.4 && UI.avisando()) { HUDC.cola = [t, s, d]; return; } HUDC.av = t; HUDC.avT = RELOJ; HUDC.cola = null; av0(t, s, d); };
  UI.sinAviso = () => { HUDC.cola = null; sin0(); };
  const p0 = UI.paso;
  UI.paso = (dt) => { p0(dt); if (HUDC.cola && (RELOJ - HUDC.avT >= 2.4 || !UI.avisando())) UI.aviso(...HUDC.cola);
    if (CUADRO % 6 === 0) { const c = JUEGO.cap === COLCAP && JUG.st === 'lancha' && !!JUG.ancla; if (c !== HUDC.caida) { HUDC.caida = c; document.body.classList.toggle('caida', c); $('#salta').textContent = c ? 'Saltar la caída' : 'Saltar escena'; } } };
  const v0 = vaciar; vaciar = function (...a) { HUDC.cola = null; HUDC.obj = ''; HUDC.avT = -9; E.hidden = true; HUDC.caida = false; document.body.classList.remove('caida'); $('#salta').textContent = 'Saltar escena'; return v0(...a); }; }
