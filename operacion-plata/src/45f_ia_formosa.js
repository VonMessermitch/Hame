/* IA de la misión I de Formosa («El primer disparo», capítulo 9). No es otra máquina de estados: envuelve lo que ya hay en 45_ia.js y le da
   órdenes. Noche: se ve menos y el que tira se delata. Desembarco: unos cubren desde el borde de la barranca y los otros suben, y se turnan.
   Avance por saltos. Los gendarmes ocupan troncos y parapetos sin amontonarse. El que ve y no puede tirar cambia de lugar. Retirada por escalones.
   Fuera del capítulo 9 todo esto es transparente. */
'use strict';
const FIA = (() => {
  const F = { on: () => JUEGO.cap === 9, n: { saltos: 0, troncos: 0, destrabe: 0, cubAl: 0, acecho: 0, escalon: 0, socorro: 0 }, grupos: [], ojo: null, jugT: -99, g: null, t: 0 };
  const AR = { fusil: 1, subfusil: 1, fm: 1, pistola: 1 };
  const firme = (e) => !e.muerto && !e.fuera && !e.en && !e.fijo && !e.mg && !e.montura && !e.modo && !e.toma && !e.rend;
  /* ---------------- noche de monte: hasta dónde se distingue a cada uno. El fogonazo se ve de lejos */
  F.alcance = (o) => {
    if (o === JUG) return RELOJ - F.jugT < 2.5 ? 90 : JUG.ag > .5 ? 34 : 50;
    if (o.esVeh || RELOJ - (o.tiroT || -99) < 2.5) return 90;
    return o.modo === 'sent' ? 14 : o.tuS > .5 ? 25 : o.agS > .5 || o.ag ? 34 : o.vf > 2.6 ? 60 : 50;
  };
  let tapa0 = null;
  const tapa = (o) => F.ojo && hyp(o.x - F.ojo.x, o.z - F.ojo.z) > F.alcance(o) || !!(tapa0 && tapa0(o));
  F.ver = (e, mir) => { if (MUN.tapa !== tapa) { tapa0 = MUN.tapa; MUN.tapa = tapa; } const v = e.vista; e.vista = v || 95; F.ojo = e; const h = e.b === 'U' && F.herido(e); if (h) h.rend = 1; try { mir(e); } finally { F.ojo = null; e.vista = v; if (h) h.rend = 0; } };
  /* los dos gendarmes más cercanos van a sacar al intruso, sin perder el puesto que tenían */
  function socorro(x) {
    const L = ENT.filter((q) => q.b === 'A' && firme(q) && AR[q.arma] && !(q.asalto > RELOJ) && q.orden && q.orden.t === 'def' && hyp(q.x - x.x, q.z - x.z) < 35).sort((a, b) => hyp(a.x - x.x, a.z - x.z) - hyp(b.x - x.x, b.z - x.z));
    for (const q of L.slice(0, 2)) { suelta(q); q.dx = undefined; q.ag = q.tum = 0; q.asalto = RELOJ + 9; q.fx = x.x; q.fz = x.z; q.ox = x.x; q.oz = x.z; q.oy = undefined; q.objT = RELOJ; F.n.socorro++; }
  }
  /* Heredia está sentado, sin arma y a oscuras: no lo eligen de lejos. El que entra al galpón tarda unos segundos en dar con él (y se avisa) */
  F.herido = (e) => {
    if (!F.her || F.her.muerto || F.her.fuera || !ENT.includes(F.her)) F.her = ENT.find((q) => q.n === 'Heredia' && !q.muerto && q.modo === 'sent'); const h = F.her; if (!h) return null;
    if (hyp(h.x - e.x, h.z - e.z) > 6) { e.hallaT = 0; return h; } if (!e.hallaT) { e.hallaT = RELOJ; if (RELOJ - (F.avT || -99) > 12 || RELOJ < F.avT) { F.avT = RELOJ; UI.aviso('Hay uno en el galpón', 'Cuidá a Heredia', 3); } socorro(e); } return RELOJ - e.hallaT < 10 ? h : null;
  };
  /* ---------------- el que está fuera de cuadro no se anima (posar no corre) y por eso nunca terminaba de encarar el fusil: se le adelanta la postura
     acá. Contra el jugador tarda bastante más que de frente: no hay tiro instantáneo por la espalda */
  F.postura = (dt) => {
    const k9 = 1 - Math.exp(-dt * 9), kJ = 1 - Math.exp(-dt * 2.2);
    for (const e of ENT) { if (e.muerto || e.fuera || e.en || !e.arma || e.g.visible) continue; e.apS += ((e.ap ? 1 : 0) - e.apS) * (e.obj === JUG ? kJ : k9); e.agS += (e.ag - e.agS) * k9; e.tuS = (e.tuS || 0) + ((e.tum ? 1 : 0) - (e.tuS || 0)) * k9; }
  };
  /* ---------------- coberturas: la mejor cerca de un punto, contra un peligro, sin pegarse a un compañero */
  F.cubre = (e, ax, az, r, px, pz, sep) => {
    let m = null, mp = 1e9;
    for (const c of MUN.cub) {
      if (c.mala || c.oc && c.oc !== e || c === e.evita || !c.bajo && !c.u) continue; const d = hyp(c.x - ax, c.z - az); if (d > r || hyp(c.x - JUG.x, c.z - JUG.z) < 1.5) continue;
      const dx = px - c.x, dz = pz - c.z, D = hyp(dx, dz) || 1, f = -(dx * c.nx + dz * c.nz) / D; if (f < .4 || D < 5) continue;
      let p = d * .7 + hyp(c.x - e.x, c.z - e.z) * .4 - f * 4 + (c.bajo ? 0 : 1.5); if (p >= mp) continue;
      if (sep) for (const q of ENT) if (q !== e && q.b === e.b && !q.muerto && !q.fuera) { const k = q.cub ? hyp(q.cub.x - c.x, q.cub.z - c.z) : hyp(q.x - c.x, q.z - c.z); if (k < sep) p += (sep - k) * 6; }
      if (p < mp) { mp = p; m = c; }
    }
    return m;
  };
  const suelta = (e) => { if (e.cub) { e.cub.oc = null; e.cub = null; } e.saca = 0; };
  /* mover a alguien: la misma orden de asalto que usa la escuadra (IA.piensa la cumple y al llegar se cubre) */
  const mueve = (e, x, z, seg) => { const L = MUN.lim; x = cl(x, L[0] + 2, L[1] - 2); z = cl(z, L[2] + 2, L[3] - 2); suelta(e); e.ag = e.tum = 0; e.dx = undefined; e.asalto = RELOJ + seg; e.fx = x; e.fz = z; e.orden = { t: 'def', x, z, r: 3 }; };
  /* ---------------- escuadras paraguayas: cada tanda (canoa u oleada) se parte en dos mitades; una tira y la otra salta, y se turnan */
  const orilla = (x) => MUN.rioZ(x) + 17;
  function alta() {
    const nuevos = new Map();
    for (const e of ENT) {
      if (e.b !== 'U' || e.fiaG || e.muerto || e.fuera || !e.arma) continue;
      if (e.en) { e.fiaC = e.en; continue; }
      if (e.arma === 'machete') { e.fiaG = 1; e.brio = 13; e.acecha = e.orden ? [e.orden.x, e.orden.z] : [e.x, e.z + 30]; continue; }
      if (!e.orden || e.orden.t !== 'def' || e.fijo) continue;
      const k = e.fiaC || 'tanda'; let g = nuevos.get(k); if (!g) { g = { L: [], canoa: !!e.fiaC, turno: 0, t: RELOJ + (e.fiaC ? .3 : ra(2, 3.5)), mx: e.orden.x, mz: e.orden.z, n: 0 }; nuevos.set(k, g); F.grupos.push(g); }
      e.fiaG = g; e.fiaM = g.L.length % 2; g.L.push(e);
    }
    for (const g of nuevos.values()) if (g.canoa) { let x = 0; for (const e of g.L) x += e.x; x /= g.L.length; g.x = x; /* dónde pisaron tierra */ }
  }
  /* quién cubre: se planta, mira hacia donde tiraban y martilla el lugar aunque no vea a nadie */
  function cubreFuego(e, seg) {
    e.base = RELOJ + seg; if (e.sup > 1.3 || e.veo) return; if (e.ox === undefined || RELOJ - e.objT > 8) { if (hyp(e.x - JUG.x, e.z - JUG.z) > 45) return; e.ox = JUG.x + ra(-7, 7); e.oz = JUG.z - ra(2, 9); e.oy = undefined; e.objT = RELOJ; e.obj = null; }
    if (R() < (e.arma === 'fm' ? .75 : .4) && hyp(e.ox - e.x, e.oz - e.z) > 7 && hyp(e.ox - e.x, e.oz - e.z) < 60) e.supr = RELOJ + ra(1.2, 2.6);
  }
  function maniobra(g) {
    const V = g.L.filter((e) => firme(e) && e.orden && e.orden.t === 'def'); if (!V.length) return false; g.t = RELOJ + ra(5.5, 7); g.turno ^= 1; g.n++;
    let mov = V.filter((e) => e.fiaM === g.turno), base = V.filter((e) => e.fiaM !== g.turno); if (!mov.length) { mov = base; base = []; }
    for (const e of base) { if (e.asalto > RELOJ) continue; e.orden = { t: 'def', x: e.x, z: e.z, r: 3 }; cubreFuego(e, 5.5); }
    let i = 0;
    for (const e of mov) {
      if (e.sup > 1.3) continue; const lado = (i++ - (mov.length - 1) / 2) * 3.2; let x, z, px, pz;
      if (g.canoa) { /* primer salto: al borde de la barranca; después a la línea de los troncos de arriba, y ahí se quedan */
        const enX = g.x + (e.fiaM ? 3.5 : -3.5) + lado, borde = e.fiaLinea ? 14 : 7; x = enX; z = orilla(enX) + borde; e.fiaLinea = 1; if (hyp(x - e.x, z - e.z) < 4) continue; px = JUG.x; pz = JUG.z;
      } else {
        const dx = g.mx - e.x, dz = g.mz - e.z, d = hyp(dx, dz); if (d < 6) continue; const k = Math.min(1, ra(8, 12) / d); x = e.x + dx * k - dz / d * lado * .6; z = e.z + dz * k + dx / d * lado * .6; px = g.mx; pz = g.mz;
      }
      const c = F.cubre(e, x, z, 4.5, px + 0, pz, 2.5); if (c) { x = c.x; z = c.z; } mueve(e, x, z, 7); F.n.saltos++;
    }
    return true;
  }
  /* ---------------- gendarmes: cada uno a un tronco, parapeto o esquina cerca de donde lo mandaron, mirando su sector */
  function aliados() {
    for (const e of ENT) {
      if (e.b !== 'A' || !firme(e) || !AR[e.arma] || !e.orden || e.orden.t !== 'def' || e.drag || e.carga || e.asalto > RELOJ || RELOJ < (e.fiaT || 0)) continue; e.fiaT = RELOJ + ra(2.5, 4);
      /* el que quedó a un paso de su puesto sin llegar (la celda del camino no lo arrima) vuelve a pedirlo; a la segunda elige otro */
      if (e.cub && !e.ruta && !enCub(e)) { if (e.fiaV !== e.cub) { e.fiaV = e.cub; e.dx = undefined; irA(e, e.cub.x, e.cub.z); continue; } e.evita = e.cub; suelta(e); }
      const o = e.orden, r = Math.max(o.r || 4, 3) + 3; if (hyp(o.x - e.x, o.z - e.z) > r + 14) continue;
      /* su sector sale de dónde lo mandaron: el de la izquierda cuida el oeste, el de la derecha el este, el resto la barranca */
      let px = o.x < -9 ? o.x - 30 : o.x > 9 ? o.x + 30 : o.x, pz = o.x < -9 || o.x > 9 ? o.z - 18 : o.z - 35; if (e.obj && e.veo) { px = e.obj.x; pz = e.obj.z; }
      let junto = 0; for (const q of ENT) if (q !== e && q.b === 'A' && !q.muerto && hyp(q.x - e.x, q.z - e.z) < 2.2) junto = 1;
      const c0 = e.cub; if (c0 && !junto && !c0.mala) { const dx = px - c0.x, dz = pz - c0.z; if (-(dx * c0.nx + dz * c0.nz) / (hyp(dx, dz) || 1) > .3) { e.cubT = RELOJ + 8; continue; } }
      const c = F.cubre(e, o.x, o.z, r, px, pz, 3.5); if (c && c !== c0) { tomar(e, c); e.cubT = RELOJ + 12; F.n.cubAl++; }
      else if (junto && !e.cub && !e.ruta) irA(e, o.x + ra(-r, r) * .7, o.z + ra(-r, r) * .5); /* sin cobertura libre: al menos se abre */
    }
  }
  /* ---------------- ve a alguien y hace rato que no puede tirar (su propio parapeto, fuera del ángulo): se cambia de lugar */
  function destrabar() {
    for (const e of ENT) {
      if (!firme(e) || !AR[e.arma] || e.b === 'C' || e.asalto > RELOJ || e.drag || e.carga || e.rec > 0 || seco(e)) continue;
      if (!e.veo || !e.obj || e.sup > 1.2) { e.mudoT = 0; continue; }
      if (!e.mudoT) e.mudoT = RELOJ; if (RELOJ - Math.max(e.mudoT, e.tiroT || 0) < (e.b === 'A' ? 5 : 6)) continue; e.mudoT = RELOJ;
      const dx = e.obj.x - e.x, dz = e.obj.z - e.z, d = hyp(dx, dz) || 1; if (d < 3) continue; e.evita = e.cub; e.ag = e.tum = 0; const s = R() < .5 ? -1 : 1, av = e.b === 'A' ? 0 : Math.min(4, d * .3), lat = ra(2.5, 4.5);
      let x = e.x + dx / d * av - dz / d * s * lat, z = e.z + dz / d * av + dx / d * s * lat; const c = F.cubre(e, x, z, 5, e.obj.x, e.obj.z, 2.5); F.n.destrabe++;
      if (e.b === 'A') { if (c) { tomar(e, c); e.cubT = RELOJ + 10; } else { suelta(e); e.dx = undefined; irA(e, x, z); e.cubT = RELOJ + 4; } } else { if (c) { x = c.x; z = c.z; } mueve(e, x, z, 5); }
    }
  }
  /* ---------------- retirada: la mitad sana cubre unos segundos mientras la otra mitad y los heridos se van */
  function retirada() {
    let i = 0;
    for (const e of ENT) {
      if (e.b !== 'U' || e.muerto || e.fuera || !e.orden || e.orden.t !== 'ret' || e.fiaR || !AR[e.arma]) continue; e.fiaR = 1; if (e.hp < 55) { e.vMax = 2.2; continue; } /* el herido sale primero y despacio */
      if (i++ % 2 || seco(e) || hyp(e.x - e.orden.x, e.z - e.orden.z) < 15) continue; const v = e.orden; e.orden = { t: 'def', x: e.x, z: e.z, r: 3 }; suelta(e); e.ruta = null; e.ag = 1; cubreFuego(e, 8); F.n.escalon++;
      lateral((function* () { yield ra(7, 10); if (!e.muerto && !e.fuera) { e.orden = v; e.supr = 0; e.dx = undefined; } })());
    }
  }
  F.paso = (dt) => {
    F.postura(dt); F.t -= dt; if (F.t > 0) return; F.t = .5; if (MUN.g !== F.g) { F.g = MUN.g; F.grupos.length = 0; F.jugT = F.avT = -99; F.her = null; }
    if (JUEGO.fase < 2 || !MUN.rioZ) return; retirada(); alta();
    for (let i = F.grupos.length - 1; i >= 0; i--) { const g = F.grupos[i]; if (RELOJ > g.t && (g.n > 14 || !maniobra(g) && !g.L.some((e) => !e.muerto && !e.fuera))) F.grupos.splice(i, 1); }
    aliados(); destrabar();
  };
  /* el macheterio se arrima agachado y callado; recién a pocos metros se levanta y grita (la carga la resuelve sinBalas) */
  F.acecho = (e) => {
    if (!e.acecha || e.carga || e.orden && e.orden.t === 'ret') { if (e.carga && !e.grito) { e.grito = 1; if (hyp(e.x - JUG.x, e.z - JUG.z) < 40) SON.en('carga', e.x, e.y + 1.5, e.z, .9, .1); } return 0; }
    const [x, z] = e.acecha; let tx = x, tz = z; if (hyp(x - e.x, z - e.z) < 5) { tx = JUG.x; tz = JUG.z; e.brio = 26; } e.ag = e.sup > 1.4 ? 0 : 1; e.tum = 0; if (!e.ruta || RELOJ > (e.acT || 0)) { e.acT = RELOJ + 3; irA(e, tx, tz); F.n.acecho++; } return 1;
  };
  /* ---------------- troncos caídos en la barranca: sin ellos no había dónde cubrirse entre el río y el puesto (nadie, de ningún bando) */
  F.troncos = () => {
    const O = new Obra(48); let n = 0; /* [x, z, largo, giro] · arriba del borde, para los que suben; más atrás, para los gendarmes y el jugador */
    for (const [x, z, l, ry] of [[-22, -73.6, 4.2, .45], [-8.5, -72.4, 3.2, -.62], [5.5, -73.2, 4.6, .1], [18.6, -71, 3, -.5], [-27.5, -65, 3.4, .9], [12, -67.4, 3.6, -.75], [23.5, -63, 2.6, .55], [-5.2, -63, 3.2, .22], [2.9, -64.2, 2.6, -.34], [-12.6, -59.6, 2.4, .8], [-15.5, -38, 3.6, -.7], [9.5, -41, 3.4, .5], [32, -29, 2.8, -.9], [-30, -26, 3.4, .75]]) {
      const y = MUN.alt(x, z), g = .68 + (n & 3) * .05, col = [0x584838, 0x66543e, 0x4a3e34][n % 3]; n++; O.forma(gC, x, y + .34, z, g, l, g, col, { t: 'corteza', rz: HP, ry }); O.forma(gC, x + Math.cos(ry) * l * .22, y + .72, z - Math.sin(ry) * l * .22, .16, .6, .16, 0x463a2e, { t: 'corteza', rz: .5, ry }); caja(x, z, l, .72, y - .2, y + .74, ry, { tipo: 'madera', cub: 1 }); F.n.troncos++;
    }
    O.cierra();
  };
  return F;
})();
/* ------------------------------------------------------------------ enganches (todos se apartan fuera del capítulo 9) */
{ let enPuesto = 0; const nav0 = hacerNav, mp0 = mapaPuesto, mir0 = mirar, dis0 = dispara, pie0 = IA.piensa, pas0 = IA.paso, aj0 = IA.ajuste, rui0 = IA.ruido;
  hacerNav = function (p) { if (enPuesto) { enPuesto = 0; FIA.troncos(); } return nav0(p); };
  mapaPuesto = function () { enPuesto = 1; try { return mp0.apply(this, arguments); } finally { enPuesto = 0; } };
  mirar = function (e) { if (!FIA.on() || !e.arma) return mir0(e); FIA.ver(e, mir0); };
  dispara = function (e, bl) { const b = e.balas; dis0(e, bl); if (e.balas !== b) e.tiroT = RELOJ; };
  IA.ruido = (x, z, b) => { if (b === JUG.b && hyp(x - JUG.x, z - JUG.z) < 2) FIA.jugT = RELOJ; rui0(x, z, b); };
  IA.piensa = (e, px, pz) => pie0(e, px, pz) || (FIA.on() && e.acecha ? FIA.acecho(e) : 0);
  IA.paso = (dt) => { pas0(dt); if (FIA.on()) FIA.paso(dt); };
  /* contra el jugador: fuera de cuadro pega menos (se oye y silba antes de doler); en el cruce, más tropa tira que antes y a oscuras cada tiro vale menos */
  IA.ajuste = (e, J) => aj0(e, J) * (J && FIA.on() ? (e.g.visible ? 1 : .4) * (JUEGO.fase === 2 ? .7 : 1) : 1);
}
