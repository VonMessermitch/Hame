/* ===== v55 · x_nivel2_v55 · mejora del entorno del nivel 2 (trinchera/bunker/campo) ===== */
/* Usa recursos ya modelados del repo (window.PIEZAS50): casamatas con entrada,
   trincheras en zigzag, alambradas, caballos de frisa, dientes de dragón,
   nidos/parapetos de sacos, cráteres, troncos, barriles, cajas y refugios.
   Capa aditiva: envuelve buildL2 sin tocar el CORE. */
(function(){
  /* HUD táctil: USAR (#bi) y TUM (#btu) no se pisan en pantallas angostas. */
  try{
    if (!document.getElementById('v55-hud-fix')) {
      const st = document.createElement('style');
      st.id = 'v55-hud-fix';
      st.textContent = '@media (max-width:640px){#btu{left:20px;right:auto;bottom:184px}}'
        + '@media (max-width:640px) and (max-height:440px){#btu{left:14px;bottom:152px;width:46px;height:46px}}';
      document.head.appendChild(st);
    }
  }catch(e){}
  if (typeof buildL2 !== 'function') return;
  const _buildL2 = buildL2;
  let added = false;
  buildL2 = function(){
    _buildL2();
    if (typeof PIEZAS50 === 'undefined' || !PIEZAS50 || !PIEZAS50.byId) return;
    if (added) return;
    added = true;
    const X = 2000;
    const safe = (id, x, z, ry, opts) => {
      try {
        const p = PIEZAS50.byId[id];
        if (p && typeof p.crear === 'function') p.crear(x, z, ry, opts || {});
      } catch(e){}
    };

    // Bunkers reforzados (casamata de hormigón): entrada al sur, hacia el jugador;
    // aspilleras al norte, hacia el enemigo. Algunos con nido de ametralladora.
    for (const [bx, bz, nido] of [[-25,-8,true],[25,-8,true],[-15,-22,false],[15,-22,false],[0,-36,true]]) {
      safe('casamata_hormigon', X+bx, bz, Math.PI, { variante: nido ? 1 : 0 });
    }

    // Trincheras enlazadas en 3 líneas defensivas (zigzag).
    safe('trinchera_zigzag', X, -12, 0, { variante: 3 });   // 60 m · línea delantera
    safe('trinchera_zigzag', X, -24, 0, { variante: 3 });   // 60 m · línea media
    safe('trinchera_zigzag', X, -36, 0, { variante: 2 });   // 40 m · línea trasera

    // Conectores norte-sur para enlazar las 3 líneas de trinchera (flancos).
    safe('trinchera_zigzag', X-30, -22, Math.PI/2, { variante: 0 });  // 20 m · conector izquierdo
    safe('trinchera_zigzag', X+30, -22, Math.PI/2, { variante: 0 });  // 20 m · conector derecho

    // Defensas: alambradas en dos cinturones, caballos de frisa, dientes de dragón.
    for (const z of [-16, -30]) {
      for (let x = X-48; x <= X+48; x += 24) {
        safe('alambrada_frisa', x, z, 0, { variante: 0 });
      }
    }
    safe('caballo_frisa', X-20, -18, 0, { variante: 1 });
    safe('caballo_frisa', X+20, -18, 0, { variante: 1 });
    safe('diente_dragon', X, -20, 0, { variante: 1 });
    safe('media_luna_sacos', X-38, -14, 0, { variante: 0 });
    safe('media_luna_sacos', X+38, -14, 0, { variante: 0 });

    // Nidos/parapetos de sacos en los flancos y el centro.
    for (const [sx, sz] of [[X-30,-6],[X+30,-6],[X-8,-14],[X+8,-14],[X,-28]]) {
      safe('nido_sacos', sx, sz, 0, { variante: 0 });
    }
    safe('parapeto_sacos', X-44, -10, Math.PI/2, { variante: 1 });
    safe('parapeto_sacos', X+44, -10, -Math.PI/2, { variante: 1 });

    // Entorno: campo de cráteres y troncos caídos como cobertura.
    safe('campo_crateres', X, -40, 0, { variante: 0 });
    for (let i = 0; i < 4; i++) {
      const tx = X + (Math.random()-.5)*70;
      const tz = -20 - Math.random()*30;
      safe('lena_troncos', tx, tz, Math.random()*Math.PI, { variante: 0 });
    }
    for (let i = 0; i < 6; i++) {
      const cx = X + (Math.random()-.5)*90;
      const cz = -28 - Math.random()*40;
      safe('crater_obus', cx, cz, 0, { variante: 0 });
    }

    // Assets alrededor de los bunkers.
    for (const [ax, az] of [[X-25,-12],[X+25,-12],[X,-40],[X-15,-26],[X+15,-26]]) {
      safe('barriles_bidones', ax, az, 0, { variante: 0 });
      safe('pila_cajas', ax+4, az, 0, { variante: 0 });
      safe('pila_proyectiles', ax-4, az, 0, { variante: 0 });
    }

    // Refugios enterrados como cobertura adicional en los flancos.
    safe('refugio_enterrado', X-40, -28, 0, { variante: 0 });
    safe('refugio_enterrado', X+40, -28, 0, { variante: 0 });

    // Caballos de frisa en los accesos.
    safe('caballo_frisa', X-12, -6, 0, { variante: 2 });
    safe('caballo_frisa', X+12, -6, 0, { variante: 2 });
  };
})();
