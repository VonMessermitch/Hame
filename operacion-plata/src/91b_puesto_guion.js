/* OPERACIÓN FORMOSA · misión I: oleadas por sector, peligro en el puesto, escenas y utilería del guion (lo llama el primer guion de 91_formosa.js).
   Oleada: cuenta solo a los suyos que siguen atacando (los que se retiran no traban nada). Sector: si nadie lo cubre, cede y los de la oleada van a su meta. */
'use strict';
const PG = { log: [], olas: [], cruz: [], def: null, peHe: 0, peRa: 0, ut: null };
const PG_SEC = { /* va: donde se plantan primero · meta: lo que quieren tomar · cands: de dónde pueden salir sin que se vea */
  n: { dir: 'por la barranca', va: [-4, -30], meta: [-3, -4], cede: 'El frente del río cede', aliados: ['quiroga', 'luna'], cands: [[-24, -77.5], [-8, -77.5], [12, -77.5], [-50, -87], [28, -77.5]] }, /* en la orilla o en el vado: más adentro el río tiene 3 m y salían caminando por el fondo */
  e: { dir: 'por los corrales, al este', va: [34, -17], meta: [17, 6], cede: 'El flanco este cede', aliados: ['sosa'], cands: [[60, -46], [68, -28], [66, -60], [70, 6], [56, -68]] },
  o: { dir: 'por el oeste', va: [-36, -16], meta: [-14, 2], cede: 'El flanco oeste cede', aliados: ['luna'], cands: [[-64, -44], [-68, -16], [-58, -66], [-70, 8], [-50, -72]] }
};
const pgActivos = (W) => W.L.filter((e) => !e.muerto && !e.fuera && !(e.orden && e.orden.t === 'ret'));
const pgCentro = (L) => { let x = 0, z = 0; for (const e of L) { x += e.x; z += e.z; } return [x / (L.length || 1), z / (L.length || 1)]; };
/* hacia dónde queda respecto de la mira del jugador */
const pgLado = (x, z) => { const d = angD(JUG.yaw + PI, Math.atan2(x - JUG.x, z - JUG.z)); return Math.abs(d) < .8 ? 'adelante' : Math.abs(d) > 2.35 ? 'a tus espaldas' : d > 0 ? 'a tu izquierda' : 'a tu derecha'; };
const pgAvisa = (t, s, d) => { UI.aviso(t, s || '', d || 4); SON.ui('papel', .6); };
/* nadie nace al lado del jugador ni donde lo pueda ver */
function pgNace(cands) {
  const C = cands.filter((p) => hyp(p[0] - JUG.x, p[1] - JUG.z) > 34).sort(() => R() - .5); return oculto(C.length ? C : cands, [[-3.5, 0], [0, 0], [3.5, 0], [0, 2.4]]);
}
/* cambia la orden de uno que ya venía peleando: se lo saca del grupo y de la cobertura que tuviera */
function pgOrden(e, t, x, z, r) { if (e.cub) { e.cub.oc = null; e.cub = null; } e.saca = 0; e.fiaG = e.fiaC = undefined; e.asalto = 0; e.fijo = 0; e.dx = undefined; e.ruta = null; e.orden = { t, x, z, r: r || 7 }; }
/* oleada de un sector: L ya existentes + n nuevos desde un punto oculto */
function pgOla(sec, n, o) {
  o = o || {}; const S = PG_SEC[sec], L = o.L || [], va = o.va || S.va;
  if (n > 0) { const p = pgNace(S.cands); L.push(...ola('par', n, p[0], p[1], va, { an: 5, r: 6 })); if (o.of) L.push(...ola('par_of', 1, p[0], p[1] + 3.5, va)); if (o.mach) L.push(...macheteros(o.mach, p[0] + 6, p[1] + 3, va)); }
  const W = { sec, L, plazo: o.plazo || 0, t0: RELOJ, llego: 0, cubT: -99, ced: 0, prev: L.length, n: o.nombre || sec }; PG.olas.push(W);
  const c = pgCentro(pgActivos(W)); if (!o.mudo) pgAvisa('Vienen ' + S.dir, pgLado(c[0], c[1])); return W;
}
/* corta cuando quedan n de los de estas oleadas o pasa el tiempo; deja anotado cuál de las dos fue */
function* pgEspera(Ws, n, seg, nombre) {
  const t = RELOJ, q = () => [].concat(Ws).reduce((a, W) => a + pgActivos(W).length, 0); yield () => q() <= n || RELOJ - t > seg;
  PG.log.push({ f: JUEGO.fase, n: nombre || [].concat(Ws).map((W) => W.n).join('+'), r: q() <= n ? 'elim' : 'tiempo', s: Math.round(RELOJ - t), quedan: q() });
}
function pgCede(W) {
  const S = PG_SEC[W.sec]; W.ced = 1; let k = 0; for (const e of pgActivos(W)) { if (e.en) continue; pgOrden(e, 'ya', S.meta[0] + ((k % 3) - 1) * 1.8, S.meta[1] + (k / 3 | 0) * 1.4 * (W.sec === 'n' ? -1 : 1), 2); k++; }
  for (const a of S.aliados) { const q = ESQ && ESQ[a]; if (q && !q.muerto) pgOrden(q, 'def', (q.x + S.meta[0] * 2) / 3, (q.z + S.meta[1] * 2) / 3, 4); }
  const c = pgCentro(pgActivos(W)); if (k) pgAvisa(S.cede, (W.sec === 'e' ? 'Van al galpón, por Heredia' : 'Van al rancho, por el telégrafo') + ' · ' + pgLado(c[0], c[1]));
}
/* el que manda en la defensa: cede sectores, mide el peligro sobre Heredia y sobre el telégrafo, y lleva el marcador a lo más urgente */
function* pgDefensor(he) {
  const D = PG.def = { on: 1, aHe: 0, aRa: 0 }; PG.peHe = PG.peRa = 0; let t = 0, bajas = JUG.bajas;
  while (D.on && !JUEGO.muerto) {
    const dt = CUADRO_DT; yield 0; if (JUG.st === 'cine') continue;
    if ((t -= dt) <= 0) {
      t = .5; const tiro = JUG.bajas > bajas; bajas = JUG.bajas;
      for (const W of PG.olas) {
        const S = PG_SEC[W.sec], A = pgActivos(W).filter((e) => !e.en); if (!A.length) continue; const c = pgCentro(A);
        /* cubierto: el cabo está encima de ese lado, o acaba de bajarle gente */ if (hyp(JUG.x - c[0], JUG.z - c[1]) < 24 || tiro && A.length < W.prev) W.cubT = RELOJ; W.prev = A.length;
        if (W.ced) continue; if (!W.llego && A.some((e) => hyp(e.x - S.va[0], e.z - S.va[1]) < 15)) W.llego = RELOJ;
        if (RELOJ - W.t0 > W.plazo && (W.llego && RELOJ - W.llego > 9 && RELOJ - W.cubT > 7 || RELOJ - W.t0 > 42)) pgCede(W);
      }
    }
    /* atacantes adentro: el medidor sube mientras estén y baja al sacarlos. Heredia y Paredes no mueren de una bala perdida: mueren si se los deja solos */
    let nHe = 0, nRa = 0, eHe = null, eRa = null; for (const e of ENT) { if (e.muerto || e.fuera || e.b !== 'U' || e.en || e.orden && e.orden.t === 'ret') continue; if (hyp(e.x - he.x, e.z - he.z) < 10.5) { nHe++; eHe = e; } if (hyp(e.x + 5, e.z - 1) < 11) { nRa++; eRa = e; } }
    /* con el cabo ahí mismo, peleando, aguantan el doble */ const kHe = hyp(JUG.x - he.x, JUG.z - he.z) < 9 ? .5 : 1, kRa = hyp(JUG.x + 5, JUG.z - 1) < 9 ? .5 : 1;
    const a = PG.peHe, b = PG.peRa; PG.peHe = nHe ? a + dt * kHe * (nHe > 2 ? 1.3 : 1) : Math.max(0, a - dt * .7); PG.peRa = nRa > 1 ? b + dt * kRa : Math.max(0, b - dt * (nRa ? .2 : .8));
    if (nHe && !D.aHe) { D.aHe = 1; pgAvisa('¡Están en la puerta del galpón!', 'Heredia está adentro · ' + pgLado(he.x, he.z), 5); }
    if (a < 10 && PG.peHe >= 10) pgAvisa('Heredia está herido', 'Sacalos del galpón, ya', 5);
    if (!nHe && PG.peHe < 2) D.aHe = 0;
    if (PG.peHe > 28 && !he.muerto) { he.inm = 0; herir(he, 999, {}); }
    if (nRa > 1 && !D.aRa) { D.aRa = 1; pgAvisa('¡Se meten en el puesto!', 'Paredes está en el telégrafo · ' + pgLado(-3, 1), 5); }
    if (b < 18 && PG.peRa >= 18) pgAvisa('Están por tomar el telégrafo', 'Volvé al rancho', 5);
    if (nRa < 2 && PG.peRa < 2) D.aRa = 0;
    if (PG.peRa > 40) fallar('Tomaron el puesto y callaron el telégrafo antes de que saliera el parte.');
    /* marcador: primero el herido o el telégrafo en peligro; si no, la oleada más cercana (salvo que haya una tarea con su propio marcador) */
    /* sobre el atacante, que es lo que hay que sacar */ if (PG.peHe > 1) { const e = eHe || he; GUI.obj = { e, x: e.x, z: e.z }; } else if (PG.peRa > 1) { const e = eRa; GUI.obj = e ? { e, x: e.x, z: e.z } : { x: -3, z: 1 }; }
    else if (D.guia) { let m = null, md = 1e9; for (const W of PG.olas) for (const e of W.L) if (!e.muerto && !e.fuera && !e.en && !(e.orden && e.orden.t === 'ret')) { const d = hyp(e.x - JUG.x, e.z - JUG.z) * (W.ced ? .4 : 1); if (d < md) { md = d; m = e; } } if (m) { const o = D.m || (D.m = { x: 0, z: 0 }); o.x = m.x; o.z = m.z; GUI.obj = o; } }
  }
}
/* ------------------------------------------------------------------ escenas: se saltan (botón, Intro, Espacio) y devuelven al jugador donde estaba */
function* pgEscena(g) { const x = JUG.x, z = JUG.z, yaw = JUG.yaw, y = JUG.y, ag = JUG.agOn; UI.sinAviso(); UI.nosub(); yield* CINE.escena(g, () => { CINE.suelta(); cineOff(x, z, yaw, y); JUG.agOn = ag; }); }
/* «¿Quién vive?»: Sosa de frente, con el que mira desde el puesto */
function* pgSosa() {
  const s = ESQ.sosa; pgOrden(s, 'def', s.x, s.z, 1); s.fijo = 1; s.mira = { x: 14, z: 17 };
  yield* pgEscena((function* () {
    const d = hyp(12 - s.x, 17 - s.z) || 1, ux = (12 - s.x) / d, uz = (17 - s.z) / d, y = s.y;
    /* a la altura del hombro, del lado que tenga la vista libre */
    let c = null; for (const [a, l] of [[6, 1.3], [6, -1.3], [4, .8], [4, -.8], [3, 0]]) { const p = [s.x + ux * a - uz * l, y + 1.75, s.z + uz * a + ux * l]; if (!c) c = p; if (ve(p[0], p[1], p[2], s.x, y + 1.4, s.z)) { c = p; break; } }
    CINE.plano({ de: c, a: [lerp(c[0], s.x, .22), c[1] - .08, lerp(c[2], s.z, .22)], mira: [s.x, y + 1.3, s.z], lente: 38, lente2: 30, seg: 9, pulso: .5 });
    objetivo(''); yield .4; yield* habla('k1j', .35); yield* habla('k1k', .35); yield* habla('k1l', .4);
  })());
  s.fijo = 0; s.mira = null; pgOrden(s, 'def', 14, 16, 5);
}
/* las canoas en el medio del río, vistas desde atrás de los dos que bajaron, y la de punta de cerca */
function* pgCanoas(C, salen) {
  yield* pgEscena((function* () {
    salen(); const q = ESQ.quiroga, c = C[1];
    CINE.plano({ de: [q.x + 1.6, q.y + 3.1, q.z + 3.6], a: [q.x + 1.1, q.y + 2.9, q.z + 2.4], mira: () => [c.x * .5 - 2, -2.6, c.z], lente: 27, lente2: 21, seg: 4.6, pulso: .5 });
    yield .7; yield* habla('k1n', .3);
    CINE.plano({ sigue: c, gira: 1, de: [5.4, 2.3, 8.6], a: [4.2, 1.7, 7], mira: () => [c.x, .75, c.z + .6], lente: 38, lente2: 32, seg: 3.6, pulso: .35 });
    yield 2.6;
  })());
}
/* cierre: los dos oficiales se hablan con las armas bajas; detrás, los camiones y la tropa formada; después, el puesto */
function* pgCierre() {
  const q = ESQ.quiroga, l = ESQ.ledesma; for (const e of [q, l]) { e.orden = null; e.ruta = null; e.modo = 'quieto'; e.ag = e.ap = 0; e.sinArma = 1; if (e.arma3) e.arma3.visible = false; e.y = suelo(e.x, e.z); } q.mira = l; l.mira = q; UI.sinAviso(); objetivo('');
  yield* CINE.escena((function* () {
    const mx = (q.x + l.x) / 2, mz = (q.z + l.z) / 2, y = l.y;
    CINE.plano({ de: [mx - 1.5, y + 1.85, mz - 5.6], a: [mx - .9, y + 1.75, mz - 4.6], mira: [mx + .2, y + 1.35, mz], lente: 40, seg: 7, pulso: .35 });
    yield .8; yield* habla('k1w', .5);
    const dx = l.x - q.x, dz = l.z - q.z, d = hyp(dx, dz) || 1, ux = dx / d, uz = dz / d;
    CINE.plano({ de: [l.x + ux * 1.3 + uz * .75, y + 1.75, l.z + uz * 1.3 - ux * .75], a: [l.x + ux + uz * .65, y + 1.72, l.z + uz - ux * .65], mira: [q.x, q.y + 1.5, q.z], lente: 38, seg: 6, pulso: .35 });
    yield* habla('k1x', 1.6);
  })(), null, 1);
}
/* ------------------------------------------------------------------ utilería del guion: lo que se busca y se levanta, con un brillo encima para que se lo encuentre de noche */
let _pgBr = null; function pgBrillo(x, y, z) {
  if (!_pgBr) { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), G = g.createRadialGradient(16, 16, 1, 16, 16, 15); G.addColorStop(0, 'rgba(255,240,190,1)'); G.addColorStop(.3, 'rgba(255,210,120,.45)'); G.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = G; g.fillRect(0, 0, 32, 32); _pgBr = new T.CanvasTexture(c); }
  const s = new T.Sprite(new T.SpriteMaterial({ map: _pgBr, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); s.position.set(x, y, z); s.scale.set(.34, .34, 1); MUN.g.add(s); return s;
}
function pgAtrezo() {
  const H = MUN.alt(-6, 2) + .08, G = MUN.alt(24, 6) + .08, U = PG.ut = {};
  /* vainas: latón claro y bastante más gordas que las reales, para que se lean desde la altura de los ojos */
  const V = []; for (let i = 0; i < 14; i++) { const x = ((i * 37) % 11 - 5) * .11, z = ((i * 53) % 13 - 6) * .08; V.push([gC6, i % 3 ? 0xf0c860 : 0xc89c40, x, MUN.alt(x, 9 + z) + .045 - MUN.alt(0, 9), z, 0, i * 1.7, HP, .032, .11, .032]); }
  const v = meshU(V); v.position.set(0, MUN.alt(0, 9), 9); MUN.g.add(v);
  /* pilas de repuesto: un cajón abierto con cuatro celdas secas y sus bornes */
  const P = [[gB, 0x6a5236, 0, .09, 0, 0, 0, 0, .56, .18, .3], [gB, 0x8a6c46, -.29, .2, 0, 0, 0, 0, .03, .14, .3], [gB, 0x8a6c46, .29, .2, 0, 0, 0, 0, .03, .14, .3]]; for (let i = 0; i < 4; i++) { const x = -.2 + i * .133; P.push([gC, 0x2a2c30, x, .29, 0, 0, 0, 0, .12, .24, .12], [gC, 0xb83c24, x, .34, 0, 0, 0, 0, .124, .07, .124], [gC6, 0xd8b050, x, .43, 0, 0, 0, 0, .035, .05, .035]); }
  const c = meshU(P); c.position.set(25.4, G, 2.6); c.rotation.y = .4; MUN.g.add(c); U.pilas = [c, pgBrillo(25.4, G + .72, 2.6)];
  /* brillos de las tres pistas; el del cajón de pilas se prende recién cuando se las pide */
  U.pistas = [pgBrillo(0, MUN.alt(0, 9) + .4, 9), pgBrillo(-.6, H + 1.02, -.9), pgBrillo(-7.6, H + .98, 1.7)]; U.pilas[1].visible = false;
  MUN.anim.push((t) => { const k = .26 + .1 * Math.sin(t * 4); for (const s of U.pistas) s.scale.set(k, k, 1); U.pilas[1].scale.set(k * 1.3, k * 1.3, 1); });
}
