/* TÁCTICA PARAGUAYA EN EL MONTE · lo que cuentan los manuales y las memorias del Chaco (docs/PARAGUAY_1938.md): un grupo fija de frente con el fusil ametrallador
   mientras otro abre una picada a machete, sale por el costado y corta el camino. Nada de cargas en masa.
     fija      el grupo del frente: lejos, a cubierto y tirando para que nadie se mueva
     picada    la columna del costado: adelante un hombre con machete; se la oye antes de verla y se la puede sorprender en el camino
     guarani   órdenes cortas en guaraní, que se oyen cuando están cerca */
'use strict';
const _mRa = [0x5a6a38, 0x6e6440].map((c) => new T.MeshLambertMaterial({ color: c })), PICA = { L: [], n: { hechas: 0, salio: 0, sorp: 0 } };
const fija = (n, x, z, va, o) => ola('par', n, x, z, va, Object.assign({ an: 10, r: 4 }, o)).map((e, i) => { if (i % 2 === 0) e.supr = RELOJ + 12; e.fija = 1; return e; });
/* via: puntos del monte por donde abren paso; sale: dónde terminan, al costado o a la espalda. o.dice: quién avisa cuando se los oye */
function picada(n, via, sale, o) {
  o = o || {}; const [x, z] = via[0], G = ola('par', 1, x, z, via[0], { an: 1, r: 3, arma: 'machete', e: { brio: 14 } }).concat(ola(o.uni || 'par', n - 1, x, z + 2, via[0], { an: 2, r: 3 })); G[0].abre = 1; const p = { G, i: 1, sale, ok: 0, corte: 0, aviso: 0 }; PICA.L.push(p); PICA.n.hechas++;
  const ra_ = [], hoja = (X, Z) => { if (ra_.length > 26) return; const g = new T.Group(); for (let i = 0; i < 5; i++) { const m = new T.Mesh(gC6, _mRa[i % 2]), a = ra(-.9, .9), b = ra(-.9, .9); m.scale.set(.05, ra(.5, 1.3), .05); m.position.set(a, .05, b); m.rotation.set(HP + rsa(-.12, .12), ra(0, 6), 0, 'YXZ'); g.add(m); } g.position.set(X, MUN.alt(X, Z), Z); MUN.g.add(g); ra_.push(g); };
  for (const e of G) { e.mudo = e.monte = 1; e.vMax = 1.7; e.ag = 0; } if (!MUN.tapa || !MUN.tapa.monte) { /* adentro del monte los compañeros del jugador no los ven: los tiene que descubrir él */ const t0 = MUN.tapa; MUN.tapa = (o) => !!o.monte || !!(t0 && t0(o)); MUN.tapa.monte = 1; }
  lateral((function* () {
    let hx = x, hz = z, t = 0;
    while (p.i < via.length) {
      const [vx, vz] = via[p.i], V = G.filter((e) => !e.muerto && !e.fuera); if (!V.length) return; const g = V[0];
      /* los descubren: se acabó el sigilo */ if (V.length < n || JUG.st === 'pie' && hyp(JUG.x - g.x, JUG.z - g.z) < 9 || V.some((e) => e.hp < e.hpM * .55 || ENT.some((q) => q.b === 'A' && !q.muerto && !q.fuera && hyp(q.x - e.x, q.z - e.z) < 9))) { p.sorp = 1; PICA.n.sorp++; break; }
      V.forEach((e, k) => { const o_ = e.orden; if (!o_ || o_.t !== 'ya' || o_.pk !== p.i) { e.orden = { t: 'ya', x: vx + ra(-.6, .6), z: vz + k * .1, pk: p.i }; e.dx = undefined; } e.vMax = hyp(e.x - g.x, e.z - g.z) < k * 1.4 ? .7 : 1.7; });
      t -= .3; if (t < 0) { t = ra(.8, 1.5); SON.en('pasto', g.x, g.y + 1, g.z, 1.1, .2); SON.en('madera', g.x, g.y + 1, g.z, .55, .25); if (g.g.visible) FX.h.pon(g.x, g.y + 1, g.z, ra(-.3, .3), .5, ra(-.3, .3), .9, .1, .5, 0x7a8a50, .3, .5, .5); }
      if (hyp(g.x - hx, g.z - hz) > 2.6) { hx = g.x; hz = g.z; hoja(hx, hz); }
      if (!p.aviso && hyp(g.x - JUG.x, g.z - JUG.z) < 46) { p.aviso = 1; const l = angD(JUG.yaw, Math.atan2(-(g.x - JUG.x), -(g.z - JUG.z))); UI.aviso('Machetes en el monte', Math.abs(l) > 2.2 ? 'Abren una picada a la espalda' : l > 0 ? 'Abren una picada por la izquierda' : 'Abren una picada por la derecha', 4); if (o.dice) lateral(di(o.dice)); }
      if (hyp(g.x - vx, g.z - vz) < 2.2) p.i++; yield .3;
    }
    p.ok = 1; if (!p.sorp) PICA.n.salio++; G[0].abre = 0; for (const e of G) if (!e.muerto && !e.fuera) { e.mudo = e.monte = 0; e.vMax = 0; e.dx = undefined; const [a, b] = p.sorp ? [e.x, e.z] : sale; e.orden = { t: 'def', x: a + ra(-5, 5), z: b + ra(-3, 3), r: 7 }; }
    if (o.fn) o.fn(p); if (o.sale && !p.sorp) lateral(di(o.sale));
  })()); return G;
}
/* solo en Formosa, solo si hay alguno peleando cerca y nadie está hablando */
{ let t = 9, ult = ''; const GU = { ap: ['kg2', 'kg4'], mv: ['kg1', 'kg5'], su: ['kg3'] }; const p0 = IA.paso;
  IA.paso = (dt) => { p0(dt); for (const p of PICA.L) if (!p.ok) for (const e of p.G) if (e.monte) { /* callados y de pie: no se enganchan con nadie hasta salir */ e.sup = 0; e.tum = e.ag = 0; e.obj = null; e.veo = false; } const c = CAPS[JUEGO.cap]; if (!c || c.c !== 'formosa' || JUG.st === 'cine') return; t -= dt; if (t > 0) return; t = 1.5; if (RELOJ < VOZ.hasta + 2.5) return;
    const L = ENT.filter((e) => e.fac === 'par' && e.b === 'U' && !e.muerto && !e.fuera && !e.mudo && !e.modo && e.arma && e.obj && RELOJ - e.objT < 4 && hyp(e.x - JUG.x, e.z - JUG.z) < 34); if (L.length < 2) return;
    const e = elige(L), k = e.sup > .9 ? 'su' : e.flanco > RELOJ || e.asalto > RELOJ || e.vf > 1.6 ? 'mv' : 'ap', q = elige(GU[k]); if (q === ult) return; ult = q; e.habla = 1; decir(q); if (!e.gesto && k === 'mv') gesto(e, 'senalar'); t = ra(16, 30); }; }
{ const v0 = vaciar; vaciar = function (...a) { PICA.L.length = 0; return v0(...a); }; }
/* la bala perdida de un compañero no arruina la sorpresa: entre las matas casi no los toca. Lo que tira el jugador vale entero */
{ const h0 = herir; herir = function (e, d, o) { return h0(e, e.monte && o && o.por !== JUG && !o.expl ? d * .1 : d, o); }; }
