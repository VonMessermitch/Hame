/* HUD · puesto del Pilcomayo y teléfonos chicos: medidores de Heredia y del telégrafo, contador de pistas, toques con dos dedos y avisos que no tapan la vida. Envuelve UI.paso; no toca los mandos. */
'use strict';
(() => {
  const css = document.createElement('style'), D = document.createElement('div');
  css.textContent = '#est9{position:absolute;left:calc(10px + env(safe-area-inset-left));top:64px;width:152px}#hud.zur #est9{left:auto;right:calc(10px + env(safe-area-inset-right));text-align:right}#hud.cine #est9{display:none}#hud.cine #palanca{visibility:hidden}'
    + '#est9>div{background:linear-gradient(90deg,rgba(8,9,10,.74) 70%,rgba(8,9,10,.3));border-left:2px solid var(--or);padding:2px 8px 4px;margin-bottom:3px;font-size:12px;line-height:1.3}#est9>div.mal{border-color:#d8503a;color:#ffb09a}#est9 u{display:block;height:5px;margin-top:2px;background:rgba(236,230,214,.2);text-decoration:none}#est9 i{display:block;height:100%;background:var(--or)}#est9 .mal i{background:#d8503a}#est9 b{font-weight:700;color:var(--or)}'
    /* pantalla baja: el aviso va en el hueco que queda entre la barra de vida y el botón de usar (espejado para zurdos); los ids repetidos le ganan a las reglas de «hay botón de usar» */
    + '@media (max-height:440px){body #hud#hud#hud#hud:not(.cine) #aviso{left:calc(50vw + (202px - 230px * var(--k) + env(safe-area-inset-left) - env(safe-area-inset-right)) / 2);width:max-content;max-width:min(300px,calc(100vw - 230px * var(--k) - 214px - env(safe-area-inset-left) - env(safe-area-inset-right)));font-size:15.5px}body #hud#hud#hud#hud.zur:not(.cine) #aviso{left:calc(50vw + (230px * var(--k) - 202px + env(safe-area-inset-left) - env(safe-area-inset-right)) / 2)}body #hud#hud:not(.cine) #aviso small{font-size:12px}}'
    /* teléfono chico: el subtítulo largo llegaba hasta la mira y pisaba los cartuchos; sube junto a la brújula y se angosta */
    + '@media (max-height:440px) and (max-width:700px){body:not(.cine):not(.subg) #sub{top:calc(45px + env(safe-area-inset-top));max-width:calc(100vw - 420px - env(safe-area-inset-right) * .8);min-width:200px}}'
    + '@media (max-height:440px) and (min-width:701px) and (max-width:900px){body:not(.cine):not(.subg) #sub{max-width:calc(100vw - 526px - env(safe-area-inset-right))}}';   /* teléfonos chicos: no pisa el cartel de cartuchos */
  document.head.append(css); D.id = 'est9'; D.innerHTML = '<div hidden></div><div hidden><span>Heredia en peligro</span><u><i></i></u></div><div hidden><span>Telégrafo en peligro</span><u><i></i></u></div>'; $('#hud').append(D);
  const [pis, he, ra_] = D.children; let n0 = -1, alto = -1;
  const medidor = (d, v, tope, mal) => { const ver = v > .5; if (d.hidden === ver) d.hidden = !ver; if (ver) { d.lastElementChild.firstElementChild.style.width = Math.min(100, v / tope * 100) + '%'; d.classList.toggle('mal', v >= mal); } };
  const paso0 = UI.paso;
  UI.paso = (dt) => {
    paso0(dt); if (CUADRO % 6) return; document.body.classList.toggle('subg', AJ.subT === 2); /* con letra grande el subtítulo angosto quedaba más alto: se deja como estaba */ const aca = JUEGO.cap === 9 && typeof PG !== 'undefined';
    /* pistas: solo durante el registro, y no se repite si el objetivo ya las cuenta */
    let n = -1; if (aca && JUEGO.fase === 1 && PG.ut && !$('#obj').textContent.includes('pistas')) n = PG.ut.pistas.filter((s) => !s.visible).length;
    if (n !== n0) { n0 = n; pis.hidden = n < 0; if (n >= 0) pis.innerHTML = 'Pistas ' + '<b>' + '◆'.repeat(n) + '◇'.repeat(3 - n) + '</b> ' + n + ' de 3'; }
    /* los topes son los de pgDefensor: a los 22 s muere Heredia, a los 40 se pierde el telégrafo; en rojo desde el aviso de urgencia */
    const def = aca && JUEGO.fase === 3 && PG.def; medidor(he, def ? PG.peHe : 0, 28, 10); medidor(ra_, def ? PG.peRa : 0, 40, 18);
    if (n < 0 && he.hidden && ra_.hidden) return;
    /* cuelga del objetivo (o de los cartuchos, si es zurdo: a la izquierda van los botones) */
    const ref = $(AJ.zurdo ? '#muni' : '#obj'), y = ref.offsetTop + ref.offsetHeight + 4; if (y !== alto) { alto = y; D.style.top = y + 'px'; }
  };
  /* el navegador solo manda «click» con el primer dedo apoyado: con el pulgar en la palanca, «Saltar escena» y «Volver al último punto» no respondían */
  const dedos = {}, suelta = (e) => { delete dedos[e.pointerId]; };
  document.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || e.isPrimary) return; const b = e.target.closest('#salta, #panel button'); if (b) dedos[e.pointerId] = { b, x: e.clientX, y: e.clientY }; }, true);
  document.addEventListener('pointerup', (e) => {
    const q = dedos[e.pointerId]; if (!q) return; suelta(e); if (hyp(e.clientX - q.x, e.clientY - q.y) > 14 /* estaba desplazando el panel */) return;
    let hubo = 0; const oye = () => { hubo = 1; }; q.b.addEventListener('click', oye); setTimeout(() => { if (!hubo && q.b.isConnected && !q.b.hidden) q.b.click(); q.b.removeEventListener('click', oye); }, 50);
  }, true);
  document.addEventListener('pointercancel', suelta, true);
})();
