/* HUD del P-28: croquis del carro visto desde arriba. Arriba es hacia donde se mira, como los arcos rojos de daño.
   Muestra casco contra torreta, averías y de qué lado vino el último golpe fuerte; la vida y el tambor propios ya están en el HUD.
   A pie, cerca de un P-28 propio, suma número, estado y si está cambiando el tambor. Solo lee v.averia, v.ultDe, v.turY y v.tam. */
'use strict';
(() => {
  const CERCA = 14, LEJOS = 17, DURA = 6;   /* metros para que aparezca y se vaya; segundos que queda la marca del golpe */
  const css = document.createElement('style'), D = document.createElement('div');
  css.textContent = '#p28h{position:absolute;left:calc(8px + env(safe-area-inset-left));top:64px;width:86px;text-align:center;opacity:var(--op);font-size:11px;line-height:1.2;font-weight:700}#hud.zur #p28h{left:auto;right:calc(8px + env(safe-area-inset-right))}#hud.cine #p28h{display:none}'
    + '#p28h svg{display:block;width:76px;height:76px;margin:0 auto;border-radius:50%;background:rgba(8,9,10,.5);overflow:visible}#p28h .p{fill:#8d8a78;stroke:#000;stroke-width:2}#p28h .a{fill:#e0a43a}#p28h .r{fill:#e5533c}#p28h .rec{fill:#7fb2d4}#p28h .g{fill:none;stroke:#ff5a3c;stroke-width:6;stroke-linecap:round}'
    + '#p28h b{display:block;margin-top:1px}#p28h u{display:block;height:4px;margin:2px 14px 0;background:rgba(8,9,10,.7);text-decoration:none}#p28h i{display:block;height:100%;background:#d8cfae}#p28h span{display:block;white-space:pre-line;color:#ffc861}#p28h span.r{color:#ff8a70}';
  document.head.append(css);
  D.id = 'p28h'; D.hidden = true; D.setAttribute('aria-hidden', 'true');
  /* el morro apunta arriba; la izquierda del carro (+X de la malla) va a la izquierda */
  D.innerHTML = '<svg viewBox="-50 -50 100 100"><g>'
    + '<g><rect class="p" x="-23" y="-31" width="8" height="15" rx="3"/><rect class="p" x="-24" y="-7" width="10" height="40" rx="5"/></g>'
    + '<g><rect class="p" x="15" y="-31" width="8" height="15" rx="3"/><rect class="p" x="14" y="-7" width="10" height="40" rx="5"/></g>'
    + '<path class="p" d="M-11-34H11L13-15H-13Z"/><rect class="p" x="-15" y="-15" width="30" height="47" rx="3"/>'
    + '<g><rect class="p" x="-2.5" y="-34" width="5" height="26"/><circle class="p" r="12"/><circle class="p" cy="3" r="4.5"/></g></g>'
    + '<path class="g" d="M-20-42A47 47 0 0 1 20-42" opacity="0"/></svg><b></b><u><i></i></u><span></span>';
  $('#hud').append(D);
  const svg = D.firstElementChild, casco = svg.firstElementChild, golpe = svg.lastElementChild, [izq, der, capo, , torre] = casco.children, [canon, domo, hombre] = torre.children;
  const nom = D.children[1], barra = D.children[2], txt = D.children[3];
  const nivel = (a) => a >= .4 ? 2 : a >= .15 ? 1 : 0, CLS = ['p', 'p a', 'p r'];
  let ver = null, rc = 999, rt = 999, rg = 999, og = -1, est = -1, num = -2, vd = -1, alto = -1, zur = -1, cuenta = 0;
  /* el propio si va adentro; a pie, el P-28 propio más cercano que siga en pie */
  const elegir = () => {
    const j = JUG; if (j.st === 'veh' || j.st === 'torreta') return j.veh && j.veh.D.ur && j.veh.est !== 'destruido' ? j.veh : null;
    if (j.st !== 'pie') return null; let m = null, md = LEJOS;
    for (let i = 0; i < VEH.length; i++) { const v = VEH[i]; if (!v.D.ur || v.b !== j.b || v.est === 'destruido' || v.hp <= 0) continue; const d = hyp(v.x - j.x, v.z - j.z); if (d < md && (v === ver || d < CERCA) && Math.abs(v.y - j.y) < 4) { md = d; m = v; } }
    return m;
  };
  const grados = (a) => Math.round(a * 180 / PI);
  const pinta = (v) => {
    const j = JUG, mira = j.yaw + PI, pie = j.st === 'pie', A = v.averia, t = v.tam, ex = t && t.rec > 0;
    /* giros: solo se escriben si cambian 2° o más */
    const c = grados(-angD(mira, v.yaw)), tu = grados(-v.turY);
    if (Math.abs(c - rc) > 1) { rc = c; casco.setAttribute('transform', 'rotate(' + c + ')'); }
    if (Math.abs(tu - rt) > 1) { rt = tu; torre.setAttribute('transform', 'rotate(' + tu + ')'); }
    const U = v.ultDe, q = RELOJ - U.t, o = q >= 0 && q < DURA ? Math.round(Math.min(1, (DURA - q) / 2) * 8) : 0;
    if (o !== og) { og = o; golpe.setAttribute('opacity', o / 8); }
    if (o) { const g = grados(-angD(mira, Math.atan2(U.x - v.x, U.z - v.z))); if (Math.abs(g - rg) > 1) { rg = g; golpe.setAttribute('transform', 'rotate(' + g + ')'); } }
    /* piezas: un número junta todo lo que cambia colores y texto */
    const r = nivel(A.rodado), m = nivel(A.motor), tr = nivel(A.torreta), h = nivel(A.tirador), traba = v.traba > RELOJ ? 1 : 0, rec = pie && ex ? 1 : 0, iz = v.lado > 0 ? 1 : 0;
    const e = r + m * 3 + tr * 9 + h * 27 + traba * 81 + rec * 162 + iz * 324 + (pie ? 648 : 0);
    if (e !== est) {
      est = e; const lado = (g, n) => { g.firstChild.setAttribute('class', CLS[n]); g.lastChild.setAttribute('class', CLS[n]); };
      lado(izq, iz ? r : 0); lado(der, iz ? 0 : r); capo.setAttribute('class', CLS[m]); domo.setAttribute('class', CLS[tr]); canon.setAttribute('class', rec ? 'p rec' : CLS[tr]); hombre.setAttribute('class', CLS[h]);
      const L = []; if (r) L.push('Rodado'); if (m) L.push('Motor'); if (tr) L.push(traba ? 'Torreta trabada' : 'Torreta'); if (h) L.push('Tirador'); if (rec) L.push('Cambia tambor');
      txt.textContent = L.join('\n'); txt.className = Math.max(r, m, tr, h) > 1 ? 'r' : '';
    }
    const n = pie ? v.num || 0 : -1, w = pie ? Math.ceil(cl(v.hp / v.hpM, 0, 1) * 50) * 2 : -1;
    if (n !== num) { num = n; nom.hidden = barra.hidden = !pie; if (pie) nom.textContent = 'P-28' + (n ? ' N.º ' + n : ''); }
    if (pie && w !== vd) { vd = w; barra.firstChild.style.width = w + '%'; }
  };
  const paso0 = UI.paso;
  UI.paso = (dt) => {
    paso0(dt); if (CUADRO % 3) return;
    const v = elegir(); if (v !== ver) { ver = v; D.hidden = !v; est = vd = og = -1; num = -2; rc = rt = rg = 999; cuenta = 0; }
    if (!v) return;
    pinta(v);
    /* cuelga del objetivo, o de los cartuchos si es zurdo (a la izquierda quedan los botones) */
    if (cuenta-- <= 0 || zur !== AJ.zurdo) { cuenta = 5; zur = AJ.zurdo; const ref = $(zur ? '#muni' : '#obj'), y = Math.max(8, ref.offsetTop + ref.offsetHeight + 6); if (y !== alto) { alto = y; D.style.top = y + 'px'; } }
  };
  /* manivela lenta (32°/s): mientras se apunta a mano el arrastre gira menos, así el cañón no queda tan atrás. Ajustable */
  const mira0 = mirarCon;
  mirarCon = function (dx, dy, k) { mira0(dx, dy, UI.tactil && JUG.st === 'veh' && JUG.fuego ? (k || 1) * AJ.sensT : k); };
})();
