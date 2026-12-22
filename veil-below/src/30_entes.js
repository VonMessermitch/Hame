/* ENTES · criaturas, pueblos y compañeros. Cuerpos: ORUN_BESTIAS y soldados propios con PRAGA_MODELOS.
   Percepción por luz, vista y oído; memoria YUKA.MemorySystem; moral YUKA.FuzzyModule; rutas YUKA.AStar. */
'use strict';
const B = ORUN_BESTIAS, ENT = []; let _uid = 0;
/* res: multiplicador por tipo de daño · luz: reacción a la luz del farol/bengala · terr: rectángulo propio */
const TIPOS = {
  kirrik: { n: 'Kirrik', pueblo: 'Kirrik (trasgos)', hp: 34, r: .34, alt: 1.15, vel: 4.6, ve: 13, oye: 1.2, banda: 'kirrik', res: { corte: 1.1, punta: 1.1, golpe: 1.1, bala: 1.2 }, masa: .6, luz: 'teme',
    atq: { garra: { w: .3, h: .42, t: 1.0, alc: 1.7, d: 8, emp: 1, cono: .5 } } },
  desollado: { n: 'Remanente', pueblo: 'Remanentes', hp: 44, r: .4, alt: 1.6, vel: 5.0, ve: 3.2, oye: 1.7, banda: 'remanente', res: { corte: 1.1, punta: .9, golpe: 1, bala: 1.1 }, masa: .9, luz: 'ciego',
    atq: { garra: { w: .36, h: .48, t: 1.15, alc: 1.9, d: 11, emp: 1.2, cono: .4 } } },
  drunvak: { n: 'Drunvak', pueblo: 'Drunvak (genglocks)', hp: 74, r: .4, alt: 1.55, vel: 3.5, ve: 15, oye: 1.3, banda: 'drunvak', res: { corte: .85, punta: .9, golpe: .95, bala: 1 }, masa: 1.1, luz: 'encandila',
    atq: { tajo: { w: .42, h: .54, t: 1.15, alc: 2.0, d: 14, emp: 1.5, cono: .5 }, escudazo: { w: .34, h: .46, t: 1.05, alc: 1.7, d: 6, emp: 4.5, cono: .5 } } },
  bharuk: { n: 'Bharûk', pueblo: 'Bharûk (gran orco)', hp: 190, r: .62, alt: 2.2, vel: 2.7, ve: 17, oye: 1, banda: 'monte', res: { corte: .75, punta: .8, golpe: .7, bala: .9 }, masa: 3, luz: '',
    atq: { maza: { w: .95, h: 1.1, t: 2.1, alc: 3.0, d: 34, emp: 7, cono: .3, rompe: 1 }, empujon: { w: .5, h: .62, t: 1.3, alc: 2.3, d: 9, emp: 8, cono: .4 } } },
  seklag: { n: 'Seklag', pueblo: 'Seklag (hurlock)', hp: 66, r: .4, alt: 1.74, vel: 3.3, ve: 21, oye: 1, banda: 'monte', res: { corte: 1, punta: 1, golpe: 1, bala: 1 }, masa: 1, luz: '',
    atq: { tiro: { w: 1.0, h: 1.05, t: 2.6, alc: 19, min: 4, d: 17, emp: 1, cono: .97, tiro: 1 }, tajo: { w: .4, h: .52, t: 1.2, alc: 1.9, d: 10, emp: 1, cono: .5 } } },
  durmiente: { n: 'Durmiente de la Guardia', pueblo: 'Constructos de Orun', hp: 135, r: .5, alt: 2.1, vel: 2.3, ve: 9, oye: 1, banda: 'orun', res: { corte: .5, punta: .45, golpe: 1.35, bala: .8 }, masa: 2.2, luz: '',
    atq: { lanza: { w: .62, h: .76, t: 1.6, alc: 3.1, d: 18, emp: 2, cono: .8 }, escudazo: { w: .45, h: .6, t: 1.3, alc: 2.0, d: 9, emp: 5, cono: .5 } } },
  vigia: { n: 'Vigía de Orun', pueblo: 'Constructos de Orun', hp: 380, r: .95, alt: 2.8, vel: 1.5, ve: 9, oye: .9, banda: 'orun', res: { corte: .18, punta: .15, golpe: .8, bala: .35 }, masa: 9, luz: '',
    atq: { golpe: { w: .95, h: 1.12, t: 2.2, alc: 3.8, d: 36, emp: 7, cono: .3, rompe: 1 }, empuje: { w: .6, h: .75, t: 1.7, alc: 2.9, d: 14, emp: 9, cono: .4 } } }
};
const ENEMIGA = (a, b) => { if (a === b) return false; const e = (x) => x === 'equipo'; if (a === 'drunvak' || b === 'drunvak') { const o = a === 'drunvak' ? b : a; return e(o) ? EXP.drunvak === 'guerra' : o === 'orun' || o === 'remanente'; } if (e(a) || e(b)) return true; return (a === 'remanente' || b === 'remanente') && (a === 'kirrik' || b === 'kirrik' || a === 'monte' || b === 'monte'); };

/* ------------------------------------------------------------------ cuerpos */
function clonarPiel(src) { const c = src.clone(true), H = {}; c.traverse((o) => { H[o.name] = o; }); const pares = []; src.traverse((o) => { if (o.isSkinnedMesh) pares.push(o); }); c.traverse((o) => { if (!o.isSkinnedMesh) return; const a = pares.find((p) => p.name === o.name); o.bind(new T.Skeleton(a.skeleton.bones.map((b) => H[b.name]), a.skeleton.boneInverses), a.bindMatrix.clone()); }); return c; }
function propios(g, tinte, e) { const m = new Map(); g.traverse((o) => { if (!o.isMesh || o.material.isMeshBasicMaterial || o.material.isSpriteMaterial) return; let n = m.get(o.material); if (!n) { const v = o.material; n = matPhong({ map: v.map, color: v.color.clone(), vertexColors: v.vertexColors, skinning: !!o.isSkinnedMesh, side: v.side, emissive: v.emissive ? v.emissive.clone() : 0, emissiveMap: v.emissiveMap || null, emissiveIntensity: v.emissiveIntensity, polygonOffset: v.polygonOffset, polygonOffsetFactor: v.polygonOffsetFactor, polygonOffsetUnits: v.polygonOffsetUnits }, true); if (tinte) n.color.multiply(new T.Color(tinte)); m.set(o.material, n); e.mats.push(n); if (e.cuerpo && e.cuerpo.seam === v) e.cuerpo.seam = n; } o.material = n; o.castShadow = true; }); }
function gente(e, glb, alt, tinte, equipo) {
  const ad = PRAGA_MODELOS.adaptar(clonarPiel(GLB[glb]), { altura: alt }); e.ad = ad; e.u = ad.u; e.in = ad.g; e.byo = 0; ad.equipar(equipo ? GLB[equipo] : null, {}); ad.g.traverse((o) => { if (/^(radio|casco)$/.test(o.name) && /praga/.test(glb)) o.visible = false; }); e.g.add(ad.g); propios(ad.g, tinte, e);
}
function enMano(e, pieza, s, giro) { const m = malla(pieza); m.scale.setScalar(s || 1); const p = new T.Group(); p.add(m); p.rotation.x = HP; m.position.y = AGARRE[pieza] ? -AGARRE[pieza].y : .2; if (AGARRE[pieza] && AGARRE[pieza].flip) { m.rotation.z = PI; } if (giro) p.rotation.y = giro; e.ad.adjuntar(p, 'mano_der'); e.mats.push(m.material); e.armaM = p; }
function gorro(e, k) { if (!k) return; const m = malla('g_' + k); m.position.y = .1; e.ad.adjuntar(m, 'cabeza'); e.mats.push(m.material); }
function crearEnte(tipo, x, z, o) {
  o = o || {}; const C = TIPOS[tipo], e = { id: ++_uid, tipo, C, n: C.n, x, z, y: sueloC(x, z), yaw: o.yaw || 0, hp: C.hp, max: C.hp, r: C.r, alt: C.alt, banda: C.banda, g: new T.Group(), mats: [], st: o.st || 'guardia', stT: 0, t: R() * 9, atk: null, cd: 1, hx: x, hz: z, kx: 0, kz: 0, ruta: null, rT: 0, pose: {}, lej: 0, act: true, alerta: 0, terr: o.terr || null, grupo: o.grupo || 0, aturd: 0, ciego: 0, botin: o.botin };
  if (tipo === 'kirrik') { e.cuerpo = B.desollado({}); e.in = e.cuerpo.g; e.u = e.cuerpo.u; e.byo = e.cuerpo.byo; e.in.scale.set(.76, .72, .78); e.g.add(e.in); const or = unir([[gK, 0x6a7a44, .24, .16, -.02, 0, 0, -1.25, .15, .42, .07], [gK, 0x6a7a44, -.24, .16, -.02, 0, 0, 1.25, .15, .42, .07], [gK, 0x74844c, 0, .06, .2, 1.4, 0, 0, .08, .2, .08], [gC6, 0x7a4a30, 0, .27, 0, 0, 0, 0, .24, .1, .26]]), m = new T.Mesh(or, mColor()); e.u.hd.add(m); const cu = new T.Mesh(unir([[gB, 0x9a9a90, 0, -.1, .22, 0, 0, 0, .025, .06, .36], [gC6, 0x4a3420, 0, -.1, 0, HP, 0, 0, .05, .14, .05], [gS, 0x6a5236, 0, 0, 0, 0, 0, 0, .001]]), mColor()); e.u.mR.add(cu); const bo = new T.Mesh(unir([[gS, 0x6a5236, 0, .3, -.26, 0, 0, 0, .42, .46, .34], [gB, 0x4a3826, 0, .3, -.06, .2, 0, .5, .5, .06, .34]]), mColor()); e.u.ch.add(bo); propios(e.g, 0x868a60, e); }
  else if (tipo === 'desollado' || tipo === 'durmiente' || tipo === 'vigia') { e.cuerpo = B[tipo]({ hood: R() < .6 }); e.in = e.cuerpo.g; e.u = e.cuerpo.u; e.byo = e.cuerpo.byo || 0; e.in.scale.setScalar(tipo === 'durmiente' ? 1.12 : 1); e.g.add(e.in); propios(e.g, { durmiente: 0x8a8070, vigia: 0x9a968c, desollado: 0xa89a8a }[tipo], e); }
  else if (tipo === 'drunvak') gente(e, 'drunvak', 1.55, 0, 'drunvak_equipo');
  else if (tipo === 'bharuk') { gente(e, 'drunvak', 2.2, 0xa89078, null); e.in.scale.set(1.16, 1, 1.14); enMano(e, 'martillo', 1.7); e.armaM.children[0].material.color.setHex(0x6a625a); }
  else if (tipo === 'seklag') { gente(e, 'drunvak', 1.74, 0xc0b89a, null); e.in.scale.set(.92, 1, .92); enMano(e, 'ballesta', 1); }
  e.g.add(e.so = sombra(e.r * 1.3)); e.so.position.y = .04; fin(e); return e;
}
function crearCompa(k, x, z) {
  const c = k === 'otto' ? OTTO : COMPAS[k], S = CAMP.compas[k] || {}, e = { id: ++_uid, compa: k, d: c, n: c.n.split(' ')[0], tipo: 'compa', C: { vel: 4.3, res: {}, masa: 1.4, atq: {} }, x, z, y: sueloC(x, z), yaw: PI, hp: c.hp * (S.herido ? .6 : 1), max: c.hp, r: .36, alt: c.alt, banda: 'equipo', g: new T.Group(), mats: [], st: 'sigue', stT: 0, t: R() * 9, atk: null, cd: 1, hx: x, hz: z, kx: 0, kz: 0, ruta: null, rT: 0, pose: {}, lej: 0, act: true, aturd: 0, ciego: 0, miedo: 12, moral: S.moral === undefined ? 70 : S.moral, carga: [], hab: 0, rol: ENT.filter((q) => q.compa).length };
  gente(e, c.glb, c.alt, c.tinte, c === OTTO ? null : 'praga_equipo'); gorro(e, c.gorro); if (c.arma) { enMano(e, ARMAS[c.arma].pieza, 1); const A = ARMAS[c.arma]; e.C.atq = { tajo: { w: .36, h: .5, t: 1.15, alc: 2.2, d: A.dl * (.55 + c.valor * .45), emp: A.emp, cono: .5, dt: A.t } }; }
  e.g.add(e.so = sombra(.5)); e.so.position.y = .04; fin(e); return e;
}
function fin(e) { e.g.position.set(e.x, e.y, e.z); e.g.rotation.y = e.yaw; M.grupo.parent.add(e.g); e.yk = new YUKA.GameEntity(); e.yk.position.set(e.x, e.y, e.z); e.mem = new YUKA.MemorySystem(e.yk); e.mem.memorySpan = 14; e.fz = R() * .3; ENT.push(e); posar(e, 1, 0); if (e.ad) e.ad.update(); e.mats.forEach((m) => ambiente(m, e.x, e.y, e.z, 1)); }
function quitarEnte(e) { const i = ENT.indexOf(e); if (i >= 0) ENT.splice(i, 1); if (e.g.parent) e.g.parent.remove(e.g); e.mats.forEach((m) => m.dispose()); }

/* ------------------------------------------------------------------ poses (convención de ORUN_BESTIAS.pose) */
const PASO = (ph, a, br) => { const s = Math.sin(ph); return { L1: s * a, L2: -s * a, K1: Math.max(0, Math.sin(ph + 1.4)) * a * 1.35, K2: Math.max(0, Math.sin(ph + 4.54)) * a * 1.35, AR: -s * br, AL: s * br, ER: -.3, EL: -.3, BY: .8 + Math.abs(Math.cos(ph)) * .03, BX: .06 }; };
function poseDe(e, v) {
  const t = e.t, tp = e.tipo, enc = tp === 'kirrik' || tp === 'desollado', ph = e.ph || 0; let P;
  if (e.st === 'muerto') return { RX: -1.48, Y: .1, AR: -.6, AL: .3, ER: -.5, EL: -.3, HY: .5, L1: .2, L2: -.15, K2: .4, BY: .8 };
  if (e.st === 'caido') return { Y: -.55, L1: -1.5, K1: 1.7, L2: .2, K2: 1.5, BX: .8 + Math.sin(t * 2) * .05, HX: .4, AR: -.7, AL: -.9, ER: -.7, EL: -.7, BY: .8 };
  if (e.st === 'dormido') return tp === 'vigia' ? { AR: -.12, AL: -.12, ER: -.3, HX: .3 } : tp === 'durmiente' ? { Y: -.5, L1: -1.55, K1: 1.6, L2: .05, K2: 1.5, BX: .12, HX: .45, AR: -.6, AL: -.6, ER: -.9, EL: -.9, BY: .8 } : { L1: -1.2, L2: -1.2, K1: 1.9, K2: 1.9, AR: -.6, AL: -.6, ER: -1, EL: -1, BX: .8, HX: .3, BY: .55, Y: -.35 };
  if (e.aturd > 0) return { BX: -.32, AR: -.6, AL: -.6, ER: -.5, EL: -.5, HX: -.3, L1: .25, L2: -.25, BY: .78 };
  if (e.ciego > 0) return { AR: -2.2, AL: -2.2, ARY: .6, ALY: -.6, ER: -1.4, EL: -1.4, BX: .25, HX: .4, HY: Math.sin(t * 7) * .3, BY: .74 };
  if (e.atk) {
    const a = e.atk.d, q = e.atk.t, wd = cl(q / a.w, 0, 1), st = q >= a.w && q < a.h + .16 ? 1 : 0, rc = q > a.h + .16 ? cl(1 - (q - a.h - .16) / (a.t - a.h - .16), 0, 1) : 1, n = e.atk.n;
    if (enc) return { AR: -2.2 * wd * rc + st * 1.1, AL: -1.6 - st * .5, ER: -.4, EL: -.4, BX: .55 + st * .4, HX: -.5, L1: -.5, L2: .5, K1: 1.1, K2: .6, BY: .66 };
    if (n === 'lanza') return { AR: -1.2 - st * .4, ER: -.5 * (1 - st) * wd, AL: -.7, EL: -.8, BX: -.14 * wd * (1 - st) + st * .42, L1: -st * .55, K1: st * .3, L2: st * .35 };
    if (n === 'tiro') return { AR: -1.5, ARY: .1, ER: -.05, AL: -1.35, ALY: -.5, EL: -.35, BX: .03 - st * .08, L1: -.3, K1: .3, L2: .25 };
    if (n === 'escudazo' || n === 'empujon' || n === 'empuje') return { AL: -.8 - st * .8 - .2 * wd, AR: -.8 - (n === 'escudazo' ? 0 : st * .8), ER: -.7 * (1 - st), EL: -.9 * (1 - st), BX: -.15 * wd * (1 - st) + st * .4, L1: -st * .5, L2: st * .3 };
    if (n === 'maza' || n === 'golpe') return { AR: st ? -.55 : -2.85 * wd * rc - .3, AL: st ? -.6 : -2.5 * wd * rc, ALY: -.35, ER: -.35, EL: -.45, BX: st ? .7 : -.3 * wd * rc, HX: -.2, L1: st * -.45, L2: st * .3 };
    return { AR: st ? -.7 : -2.6 * wd * rc - .3, ARY: st ? .5 : -.2, ER: st ? -.15 : -.8, AL: -.7, ALY: -.3, EL: -.95, BX: st ? .38 : -.14 * wd, L1: -st * .5, K1: st * .45, L2: .3, K2: .3, BY: .77 };
  }
  if (e.st === 'cura') return { Y: -.5, L1: -1.5, K1: 1.6, L2: .05, K2: 1.5, BX: .5, HX: .3, AR: -1.1 + Math.sin(t * 5) * .15, AL: -1.1, ER: -.5, EL: -.5, BY: .8 };
  if (e.st === 'aviso') return { AR: -1.2 - Math.max(0, Math.sin(t * 6)) * .7, ER: -.5, AL: -.5, EL: -.9, HX: -.1, BY: .8 };
  if (v > .25) { const c = v > 3.2; if (enc) { const s = Math.sin(ph); return { L1: s * .85, L2: -s * .85, K1: Math.max(0, Math.sin(ph + 1.3)) * 1.4, K2: Math.max(0, Math.sin(ph + 4.4)) * 1.4, AR: -1.0 + s * .6, AL: -1.0 - s * .6, ER: -.6, EL: -.6, BX: .62, HX: -.5, BY: .68 }; } P = PASO(ph, c ? .72 : .42, c ? .6 : .3); if (e.combate || tp === 'durmiente') { P.AR = -1.05; P.ER = -.7; P.AL = -.65; P.EL = -.85; } if (c) P.BX = .2; return P; }
  if (enc) return { L1: -.8, L2: -.8, K1: 1.4, K2: 1.4, AR: -.5, AL: -.5, ER: -.9, EL: -.9, BX: .6, HX: -.4, BY: .64, Y: -.18, HY: Math.sin(t * .9) * .7 };
  return { AR: e.combate ? -1 : .05 + Math.sin(t * .9) * .03, ER: e.combate ? -.7 : -.18, AL: e.combate ? -.65 : .05, EL: e.combate ? -.85 : -.18, BY: .795 + Math.sin(t * 1.2) * .006, HY: Math.sin(t * .37 + e.id) * .45 };
}
function posar(e, k, v) { const st = e.pose; st.byo = e.byo; B.pose(e.in, e.u, poseDe(e, v), k, st); e.in.position.y = st.yo * (e.in.scale.y || 1); if (e.st === 'muerto') e.in.position.y = .12; }

/* ------------------------------------------------------------------ moral difusa (Yuka) */
const MORAL = (() => {
  const f = new YUKA.FuzzyModule(), L = YUKA.LeftShoulderFuzzySet, C = YUKA.TriangularFuzzySet, D = YUKA.RightShoulderFuzzySet, hp = new YUKA.FuzzyVariable(), nu = new YUKA.FuzzyVariable(), va = new YUKA.FuzzyVariable();
  const h = [new L(0, 20, 45), new C(20, 50, 80), new D(55, 80, 100)], n = [new L(-3, -2, 0), new C(-2, 0, 2), new D(0, 2, 3)], v = [new L(0, 20, 45), new C(20, 50, 80), new D(55, 80, 100)]; h.forEach((s) => hp.add(s)); n.forEach((s) => nu.add(s)); v.forEach((s) => va.add(s)); f.addFLV('hp', hp); f.addFLV('nu', nu); f.addFLV('va', va);
  const T3 = [[0, 0, 1], [0, 1, 2], [1, 2, 2]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) f.addRule(new YUKA.FuzzyRule(new YUKA.FuzzyAND(h[i], n[j]), v[T3[i][j]]));
  return (sal, num) => { f.fuzzify('hp', cl(sal, 1, 99)); f.fuzzify('nu', cl(num, -2.9, 2.9)); return f.defuzzify('va'); };
})();

/* ------------------------------------------------------------------ oído: r metros a los que se oye en línea recta; la piedra lo apaga a la mitad */
function ruidoEn(x, y, z, r, de, origen) {
  if (origen !== 'velo') VELO.oir(r, x, z);
  for (const e of ENT) { if (e.st === 'muerto' || e.compa || e === de) continue; if (de && de.banda && !ENEMIGA(e.banda, de.banda) && de.banda === e.banda) continue; const d = hyp(e.x - x, (e.y - y) * 1.5, e.z - z); let a = r * e.C.oye; if (d > a) continue; if (!ve(x, y + 1.2, z, e.x, e.y + 1.2, e.z)) a *= .5; if (d > a) continue;
    if (e.st === 'dormido') { if (e.tipo === 'durmiente' || e.tipo === 'vigia') { e.vib = (e.vib || 0) + r / 24 * (1 - d / a); if (e.vib > (e.tipo === 'vigia' ? 2.6 : 1.1)) despertar(e); } else if (r > 7) despertar(e); continue; }
    if (!e.obj) { e.inv = { x: x + (R() - .5) * d * .3, z: z + (R() - .5) * d * .3, t: 9 }; e.alerta = Math.max(e.alerta, .6); } }
}
function despertar(e) { if (e.st !== 'dormido') return; e.st = 'guardia'; e.stT = 0; e.aturd = e.tipo === 'vigia' ? 2.2 : 1.1; SON.piedra(e, e.tipo === 'vigia' ? 1 : .6); if (e.cuerpo) B.setSeam(e.cuerpo, 1.6); }
/* cuán visible es alguien: luz propia + luz del lugar + postura */
function visible(q) { if (q === JUG) return JUG.vis; return .55; }
function percibir(e, dt) {
  let mejor = null, mp = 1e9; const L = [JUG, ...ENT];
  for (const q of L) { if (q === e || q.st === 'muerto' || q.st === 'caido' || q.fuera || q.st === 'dormido' || !ENEMIGA(e.banda, q.banda)) continue; const dx = q.x - e.x, dz = q.z - e.z, d = hyp(dx, dz); if (d > 24 || Math.abs(q.y - e.y) > 7) { continue; }
    let rec = e.mem.getRecord(q.yk); const fr = Math.abs(angD(e.yaw, Math.atan2(dx, dz))), alc = e.C.ve * (.3 + 1.0 * visible(q)) * (e.ciego > 0 ? 0 : 1) * (e.obj === q ? 1.5 : 1); let v = d < alc && (fr < 1.25 || d < 2.2) || d < 1.4;
    if (e.tipo === 'desollado' && q === JUG && JUG.vel < .4 && d > 1.5 && e.obj !== q) v = false; if (v) v = ve(e.x, e.y + e.alt * .85, e.z, q.x, q.y + (q === JUG ? JUG.ojos : 1.3), q.z);
    if (v) { e.alerta += dt * (d < 4 ? 5 : 2.2 - d * .06); if (e.alerta >= 1 || e.obj) { if (!rec) { e.mem.createRecord(q.yk); rec = e.mem.getRecord(q.yk); } rec.visible = true; rec.timeLastSensed = RELOJ; rec.lastSensedPosition.set(q.x, q.y, q.z); } else if (!e.inv) e.inv = { x: q.x, z: q.z, t: 4 }; } else if (rec) rec.visible = false;
    if (rec && RELOJ - rec.timeLastSensed < e.mem.memorySpan) { const p = d * (rec.visible ? 1 : 1.8) * (q === e.obj ? .75 : 1) * (q.compa === 'otto' ? 2 : 1); if (p < mp) { mp = p; mejor = q; } } }
  if (mejor && !e.obj) { avisar(e, mejor); } if (!mejor && e.obj) { e.obj = null; e.alerta = .5; } e.obj = mejor; if (!mejor) e.alerta = Math.max(0, e.alerta - dt * .12); e.rec = mejor ? e.mem.getRecord(mejor.yk) : null;
}
function avisar(e, q) { SON.voz(e, 'alerta'); for (const o of ENT) if (o !== e && o.banda === e.banda && o.st !== 'muerto' && hyp(o.x - e.x, o.z - e.z) < (e.tipo === 'drunvak' ? 22 : 13)) { if (o.st === 'dormido') { if (e.banda === 'orun') continue; despertar(o); } if (!o.mem.hasRecord(q.yk)) o.mem.createRecord(q.yk); const r = o.mem.getRecord(q.yk); r.timeLastSensed = RELOJ; r.lastSensedPosition.set(q.x, q.y, q.z); o.alerta = 1; } }

/* ------------------------------------------------------------------ movimiento */
function andar(e, tx, tz, vel, dt, pararA) {
  const d = hyp(tx - e.x, tz - e.z); if (d < (pararA || .5)) { e.ruta = null; return true; }
  e.rT -= dt; let gx = tx, gz = tz; const directo = d < 14 && recto(e.x, e.z, tx, tz);
  if (!directo) { if (!e.ruta || e.rT <= 0 && hyp((e.rx0 || 0) - tx, (e.rz0 || 0) - tz) > 1.2 || e.rT < -4) { if (PRESU.rutas > 0) { PRESU.rutas--; e.ruta = camino(e.x, e.z, tx, tz); e.rx0 = tx; e.rz0 = tz; e.ri = 0; e.rT = .8 + R() * .5; if (!e.ruta) { e.sinRuta = RELOJ; e.rT = 2; return false; } } } if (e.ruta) { while (e.ri < e.ruta.length - 1 && (hyp(e.ruta[e.ri][0] - e.x, e.ruta[e.ri][1] - e.z) < .75 || e.ri + 1 < e.ruta.length && recto(e.x, e.z, e.ruta[e.ri + 1][0], e.ruta[e.ri + 1][1], 5))) e.ri++; [gx, gz] = e.ruta[Math.min(e.ri, e.ruta.length - 1)]; } else return false; } else e.ruta = null;
  let dx = gx - e.x, dz = gz - e.z, l = hyp(dx, dz) || 1; dx /= l; dz /= l;
  for (const o of ENT) { if (o === e || o.st === 'muerto' || o.st === 'dormido') continue; const ax = e.x - o.x, az = e.z - o.z, q = hyp(ax, az), m = e.r + o.r + .25; if (q < m && q > .01) { dx += ax / q * (m - q) * 2.2; dz += az / q * (m - q) * 2.2; } }
  l = hyp(dx, dz) || 1; const x0 = e.x, z0 = e.z; mover(e, dx / l * vel * dt, dz / l * vel * dt, e.r * .85, e.alt * .9, true); girar(e, Math.atan2(dx, dz), dt * 7); const av = hyp(e.x - x0, e.z - z0); if (av < vel * dt * .25) { e.atasco = (e.atasco || 0) + dt; if (e.atasco > .7) { e.atasco = 0; e.rT = 0; e.ruta = null; const a = R() * 6.28; mover(e, Math.cos(a) * .3, Math.sin(a) * .3, e.r * .85, e.alt * .9, true); } } else e.atasco = 0; e.v = av / dt; return false;
}
function recto(ax, az, bx, bz, max) { const d = hyp(bx - ax, bz - az); if (max && d > max) return false; if (NAV.ver !== M.ver) navArmar(); const n = Math.ceil(d / .5); let y = sueloC(ax, az); for (let k = 1; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, i = ix(x, z); if (!navLibre(i)) { if (k === n) break; return false; } const s = sueloC(x, z); if (Math.abs(s - y) > .8) return false; y = s; } return true; }
function girar(e, a, k) { e.yaw += cl(angD(e.yaw, a), -k, k); }
/* ------------------------------------------------------------------ daño */
function herir(e, d, o) {   /* o: {t tipo, de, dx,dz, emp, pesado, contra} */
  if (e === JUG) return JUG.recibir(d, o); if (e.st === 'muerto') return 0; const res = (e.C.res[o.t] || 1) * (e.C.res[o.t] === undefined && e.compa ? 1 : 1);
  if (e.st === 'dormido') { d *= 1.8; despertar(e); e.aturd = 0; } if (e.aturd > 0) d *= 1.4; d *= res; e.hp -= d; e.tr = (e.tr || 0) + d / e.max; if (res < .3 && o.de === JUG) UI.pista('piedra', 'El filo resbala sobre la piedra. Hace falta golpear, o encontrar el momento en que se tambalea.');
  SON.golpe(e, res < .6 || e.banda === 'orun' ? 'piedra' : 'carne', o.pesado ? 1 : .7); FX.chispa(e.x + (o.dx || 0) * -e.r, e.y + e.alt * .62, e.z + (o.dz || 0) * -e.r, e.banda === 'orun' ? 0x9fc8d0 : e.compa ? 0x8a2a20 : 0x6a2a1c, e.banda === 'orun' ? 9 : 6);
  const k = (o.emp || 1) / e.C.masa; e.kx += (o.dx || 0) * k * 2.4; e.kz += (o.dz || 0) * k * 2.4; if (e.tr > (e.C.masa > 2 ? .22 : .16) || o.contra) { e.aturd = Math.max(e.aturd, o.contra ? 1.5 : e.C.masa > 2 ? .75 : .5); e.tr = 0; e.atk = null; }
  if (o.de && ENEMIGA(e.banda, o.de.banda) || o.de === JUG && e.banda === 'drunvak') { if (e.banda === 'drunvak' && o.de.banda === 'equipo' && EXP.drunvak !== 'guerra') EVENTO.guerra('ataque'); if (o.de.yk) { if (!e.mem.hasRecord(o.de.yk)) e.mem.createRecord(o.de.yk); const r = e.mem.getRecord(o.de.yk); r.timeLastSensed = RELOJ; r.lastSensedPosition.set(o.de.x, o.de.y, o.de.z); e.alerta = 1; } }
  if (e.hp <= 0) { if (e.compa) { if (e.st !== 'caido') { e.st = 'caido'; e.stT = 0; e.hp = 0; e.atk = null; JUG.aviso(e.n + ' está en el suelo.'); EVENTO.caeCompa(e); } } else matar(e, o); } return d;
}
function matar(e, o) { e.st = 'muerto'; e.stT = 0; e.atk = null; e.hp = 0; e.so.visible = false; SON.voz(e, 'muerte'); if (e.cuerpo) B.setSeam(e.cuerpo, 0); EXP.bajas[e.tipo] = (EXP.bajas[e.tipo] || 0) + 1; for (const q of ENT) if (q.banda === e.banda && q !== e) q.tr = (q.tr || 0); if (e.botin) soltarEn(e.botin, e.x, e.z); if (e.compa) EVENTO.muereCompa(e); }
const ATACANTES = () => ENT.filter((e) => e.atk && !e.atk.d.tiro && e.obj === JUG).length;
function empezarAtaque(e, n) { e.atk = { n, d: e.C.atq[n], t: 0, dado: false }; SON.voz(e, 'esfuerzo'); }
function resolverAtaque(e) {
  const a = e.atk.d, q = e.obj; if (!q) return; const dx = q.x - e.x, dz = q.z - e.z, d = hyp(dx, dz), l = d || 1;
  if (a.tiro) { PROY.lanza(e, q, 'virote', a.d); return; }
  const L = e.compa ? ENT.filter((o) => ENEMIGA('equipo', o.banda) && o.st !== 'muerto') : [q]; for (const o of L) { const ex = o.x - e.x, ez = o.z - e.z, ed = hyp(ex, ez); if (ed > a.alc + o.r || Math.abs(o.y - e.y) > 1.6) continue; if ((ex * Math.sin(e.yaw) + ez * Math.cos(e.yaw)) / (ed || 1) < a.cono) continue; if (!ve(e.x, e.y + 1.1, e.z, o.x, o.y + 1.1, o.z)) continue; herir(o, a.d, { t: a.dt || 'corte', de: e, dx: ex / (ed || 1), dz: ez / (ed || 1), emp: a.emp, rompe: a.rompe }); if (e.compa) break; } SON.aire(e, e.C.masa > 2 ? .6 : 1.1); if (e.C.masa > 2.5) { FX.polvo(e.x + dx / l * 1.6, e.y, e.z + dz / l * 1.6, 5); if (d < 7) JUG.temblor = Math.max(JUG.temblor, .25); }
}
/* ------------------------------------------------------------------ cerebro de criaturas */
function pensarCriatura(e, dt) {
  const C = e.C, q = e.obj;
  if (e.st === 'huye') { const h = e.huida || (e.huida = huida(e)); if (andar(e, h.x, h.z, C.vel * 1.1, dt, 1.2) || e.stT > 9) { if (e.stT > 9 || hyp(JUG.x - e.x, JUG.z - e.z) > 14) { e.st = 'guardia'; e.huida = null; e.obj = null; e.alerta = 0; e.hp = Math.max(e.hp, e.max * .5); e.hx = e.x; e.hz = e.z; if (EXP.retira[e.banda]) quitar.push(e); } } return; }
  if (e.banda === 'drunvak' && EXP.drunvak !== 'guerra' && !(q && q.banda !== 'equipo')) return EVENTO.drunvak(e, dt);
  if (!q) {
    e.combate = false; if (e.inv) { e.inv.t -= dt; if (andar(e, e.inv.x, e.inv.z, C.vel * .55, dt, 1.4)) { girar(e, e.yaw + Math.sin(e.t * 1.3) * 1.2, dt * 2); } if (e.inv.t <= 0) e.inv = null; return; }
    if (e.ronda) { const p = e.ronda[e.ri2 = e.ri2 || 0]; if (andar(e, p[0], p[1], C.vel * .38, dt, .8)) { e.esp = (e.esp || 0) + dt; if (e.esp > 3) { e.esp = 0; e.ri2 = (e.ri2 + 1) % e.ronda.length; } } } else if (hyp(e.x - e.hx, e.z - e.hz) > 1.5) andar(e, e.hx, e.hz, C.vel * .45, dt, .8);
    else { /* mira alrededor: nadie monta guardia de cara a la pared */ e.mira = (e.mira === undefined ? 2 + R() * 4 : e.mira) - dt; if (e.mira <= 0) { e.mira = 3 + R() * 5; e.mirA = e.yaw + (R() - .5) * 4.4; } if (e.mirA !== undefined) girar(e, e.mirA, dt * 1.6); } return;
  }
  e.combate = true; const p = e.rec.visible ? q : e.rec.lastSensedPosition, dx = p.x - e.x, dz = p.z - e.z, d = hyp(dx, dz);
  /* moral: sólo los pueblos vivos dudan */
  if (C.banda !== 'orun' && C.banda !== 'remanente') { e.mT = (e.mT || 0) - dt; if (e.mT <= 0) { e.mT = 1 + R(); let n = 0; for (const o of ENT) if (o.st !== 'muerto' && o.st !== 'caido' && hyp(o.x - e.x, o.z - e.z) < 12) n += o.banda === e.banda ? 1 : o.banda === 'equipo' ? -1 : 0; const v = MORAL(e.hp / e.max * 100, n - 1) + (C.masa > 2 ? 25 : 0) - (e.tipo === 'kirrik' ? 12 : 0) - VELO.fase * 3; if (v < 26) { e.st = 'huye'; e.stT = 0; e.atk = null; SON.voz(e, 'miedo'); return; } } }
  if (C.luz === 'teme' && q === JUG && JUG.farol && JUG.foco > .8 && d < 5 && d > 2.2) { const a = Math.atan2(dx, dz) + (e.id % 2 ? 1.35 : -1.35); andar(e, e.x + Math.sin(a) * 2, e.z + Math.cos(a) * 2, C.vel * .8, dt, .3); girar(e, Math.atan2(dx, dz), dt * 9); return; }
  const ops = Object.entries(C.atq).filter(([, a]) => d < a.alc + q.r - .25 && d > (a.min || 0));
  if (e.cd <= 0 && e.rec.visible && ops.length && Math.abs(angD(e.yaw, Math.atan2(dx, dz))) < .5 && Math.abs(q.y - e.y) < 1.5 && (q !== JUG || ops[0][1].tiro || ATACANTES() < 2)) { const o = ops.length > 1 && R() < .35 ? ops[1] : ops[0]; if (!o[1].tiro || lineaLimpia(e, q)) { empezarAtaque(e, o[0]); e.cd = o[1].t + .5 + R() * (e.C.masa > 2 ? 1.1 : .9); return; } }
  const alc = Math.max(...Object.values(C.atq).filter((a) => !a.tiro).map((a) => a.alc)); let par = alc * .72 + q.r * .5; if (C.atq.tiro && e.rec.visible) { par = 11; if (d < 4.5) { andar(e, e.x - dx, e.z - dz, C.vel * .8, dt, .3); girar(e, Math.atan2(dx, dz), dt * 9); return; } }
  if (d > par) { let tx = p.x, tz = p.z; if (q === JUG && d < 7 && d > 2.5 && e.id % 3) { const a = Math.atan2(-dx, -dz) + (e.id % 3 === 1 ? .7 : -.7); const fx = p.x + Math.sin(a) * par, fz = p.z + Math.cos(a) * par; if (recto(e.x, e.z, fx, fz)) { tx = fx; tz = fz; } } if (!e.rec.visible && d < 1.4) e.rec.timeLastSensed -= dt * 4; andar(e, tx, tz, C.vel * (d > 9 ? 1 : .82), dt, .35); }
  else { girar(e, Math.atan2(dx, dz), dt * 6); e.v = 0; if (e.cd > .4 && e.C.masa < 2) { const a = Math.atan2(dx, dz) + HP * (e.id % 2 ? 1 : -1); mover(e, Math.sin(a) * dt * .9, Math.cos(a) * dt * .9, e.r, e.alt * .9, true); e.v = .9; } }
}
const lineaLimpia = (e, q) => ve(e.x, e.y + 1.4, e.z, q.x, q.y + 1.2, q.z) && !ENT.some((o) => { if (o === e || o === q || o.st === 'muerto' || o.banda !== e.banda) return false; const dx = q.x - e.x, dz = q.z - e.z, L = dx * dx + dz * dz, t = ((o.x - e.x) * dx + (o.z - e.z) * dz) / L; return t > 0 && t < 1 && hyp(e.x + dx * t - o.x, e.z + dz * t - o.z) < .5; });
const quitar = [];
function huida(e) { const S = { kirrik: [[59.5, 104], [30, 102], [23.5, 64], [106, 7]], drunvak: [[96, 108], [84, 99]], monte: [[106.5, 5]] }[e.banda] || [[e.hx, e.hz]]; return S.map(([x, z]) => ({ x, z, d: hyp(x - JUG.x, z - JUG.z) - hyp(x - e.x, z - e.z) * .4 })).sort((a, b) => b.d - a.d).find((h) => camino(e.x, e.z, h.x, h.z)) || { x: e.hx, z: e.hz }; }

/* ------------------------------------------------------------------ cerebro de compañeros */
function pensarCompa(e, dt) {
  const j = JUG, D = hyp(j.x - e.x, j.z - e.z), c = e.d; e.hab -= dt;
  /* miedo: oscuridad, Grieta, sangre; baja junto a la luz y al grupo */
  const osc = _amb(e) < .12 && !(j.farol && D < 8), ob = 4 + VELO.fase * 11 * (e.compa === 'tobias' ? .4 : 1) + (osc ? 22 : 0) + (e.hp < e.max * .4 ? 20 : 0) + (D > 14 ? 14 : 0) - c.valor * 14 - (e.moral - 50) * .25; e.miedo += (cl(ob, 0, 100) - e.miedo) * dt * .06;
  if (e.miedo > 62 && !e.dijoMiedo) { e.dijoMiedo = 1; decir(e.compa + '_miedo', e); } if (e.st === 'huyendo') { if (andar(e, 60, 131, 4.8, dt, 2) && e.stT > 3) { e.fuera = true; e.salvado = true; e.g.visible = false; } return; }
  if (e.miedo > 88 && e.compa !== 'otto' && !e.firme) { e.stT = 0; e.st = 'huyendo'; j.aviso(e.n + ' no puede más y vuelve a la jaula por su cuenta.'); if (e.carga.length) UI.log(e.n + ' se lleva lo que cargaba.'); return; }
  /* levantar caídos y curar */
  if (e.compa !== 'otto') { const ca = ENT.find((o) => o.compa && o.st === 'caido' && o !== e && hyp(o.x - e.x, o.z - e.z) < 16); if (ca && !(e.obj && hyp(e.obj.x - e.x, e.obj.z - e.z) < 5) && (e.compa === 'jan' || e.d.valor > .48)) { if (andar(e, ca.x, ca.z, 4.4, dt, 1.2)) { e.st = 'cura'; e.cT = (e.cT || 0) + dt * (e.compa === 'jan' ? 2 : 1); if (e.cT > 5) { e.cT = 0; levantar(ca, .35); e.st = 'sigue'; } } else e.st = 'sigue'; return; }
    if (e.st === 'cura' && !e.cur) e.st = 'sigue'; }
  if (e.compa === 'jan' && e.hab <= 0 && !ENT.some((o) => o.obj && o.banda !== 'equipo' && o.st !== 'muerto' && hyp(o.x - e.x, o.z - e.z) < 14)) { const h = [j, ...ENT.filter((o) => o.compa && o.st !== 'caido')].filter((o) => o.hp < (o.max || 100) * .65 && hyp(o.x - e.x, o.z - e.z) < 9)[0]; if (h) { if (h === e || andar(e, h.x, h.z, 4, dt, 1.5)) { e.cur = 1; e.st = 'cura'; e.cT = (e.cT || 0) + dt; girar(e, Math.atan2(h.x - e.x, h.z - e.z), dt * 6); if (e.cT > 2.6) { h.hp = Math.min(h.max || 100, h.hp + 34); e.cT = 0; e.cur = 0; e.st = 'sigue'; e.hab = 55; if (h === j) decir('jan_cura', e); } } return; } e.hab = 2; }
  if (e.st === 'cura') { e.st = 'sigue'; e.cur = 0; }
  /* combate */
  let q = null, m = 1e9; if (e.C.atq.tajo) for (const o of ENT) { if (o.st === 'muerto' || o.st === 'dormido' || o.st === 'huye' || !ENEMIGA('equipo', o.banda)) continue; const d = hyp(o.x - e.x, o.z - e.z); if (d > 11 || hyp(o.x - j.x, o.z - j.z) > (e.orden === 'espera' ? 30 : 12) || Math.abs(o.y - e.y) > 3) continue; if (!o.obj && !e.furia && d > 3) continue; const p = d + (o.obj === e ? -3 : 0); if (p < m && ve(e.x, e.y + 1.4, e.z, o.x, o.y + 1, o.z)) { m = p; q = o; } }
  e.obj = q; e.combate = !!q; if (q) { if (!e.dijoC && e.compa === 'casimir') { e.dijoC = 1; decir('casimir_combate', e); } const dx = q.x - e.x, dz = q.z - e.z, d = hyp(dx, dz), a = e.C.atq.tajo; if (e.hp < e.max * .25 && e.d.valor < .7 && d < 5) { andar(e, j.x - dx, j.z - dz, 4.4, dt, 1); return; } if (d < a.alc + q.r - .3) { girar(e, Math.atan2(dx, dz), dt * 8); e.v = 0; if (e.cd <= 0 && Math.abs(angD(e.yaw, Math.atan2(dx, dz))) < .4) { empezarAtaque(e, 'tajo'); e.cd = a.t + .55 + R() * .6 + e.miedo * .008; } } else andar(e, q.x, q.z, 4.2, dt, .6); return; }
  if (e.orden === 'espera') { if (hyp(e.ox - e.x, e.oz - e.z) > 1) andar(e, e.ox, e.oz, 3, dt, .7); else e.v = 0; return; }
  const a = j.yaw + (e.rol % 2 ? .55 : -.55) * (1 + (e.rol >> 1) * .5), dist = 2.3 + (e.rol >> 1) * 1.1, tx = j.x + Math.sin(a) * dist, tz = j.z + Math.cos(a) * dist, ok = navLibre(ix(tx, tz)) && Math.abs(sueloC(tx, tz) - j.y) < 1.2, X = ok ? tx : j.x, Z = ok ? tz : j.z, dd = hyp(X - e.x, Z - e.z);
  if (D < 1.1 && !j.agach) { const l = D || 1; mover(e, (e.x - j.x) / l * dt * 3, (e.z - j.z) / l * dt * 3, .3, 1.6, true); }
  if (dd > (e.mov ? .9 : 2.2) && D > 1.6) { e.mov = 1; andar(e, X, Z, dd > 7 ? 5.4 : dd > 3 ? 4.1 : j.agach ? 1.6 : 2.4, dt, ok ? .5 : 1.7); } else { e.mov = 0; e.v = 0; if (D < 5) girar(e, j.yaw + PI + Math.sin(e.t * .3 + e.rol) * .9, dt * 1.4); }
  if (D > 45 && RELOJ - (e.sinRuta || 0) > 3) e.lejos = 1;
}
function levantar(e, k) { e.st = 'sigue'; e.stT = 0; e.hp = e.max * k; e.moral += 4; JUG.aviso(e.n + ' vuelve a ponerse de pie.'); }
const _la2 = [0, 0, 0]; const _amb = (e) => { luzEn(e.x, e.y + 1, e.z, 0, 0, 0, _la2, true); return _la2[0] + _la2[1] + _la2[2]; };

/* ------------------------------------------------------------------ paso de simulación */
const PRESU = { rutas: 2 };
function pasoEntes(dt) {
  PRESU.rutas = 2; const cx = JUG.x, cz = JUG.z;
  for (const e of ENT) {
    if (e.fuera) continue; e.t += dt; e.stT += dt; const D = hyp(e.x - cx, e.z - cz); e.D = D; const pres = D < 14 ? 1 : D < 26 ? 2 : D < 40 ? 4 : 10; e.ac = (e.ac || 0) + dt; e.g.visible = D < CAL.lejos + 4; if ((CUADRO + e.id) % pres) continue; const d = Math.min(e.ac, .3); e.ac = 0; e.v = 0;
    if (e.st === 'muerto') { if (e.stT < 1.5) { posar(e, 1 - Math.pow(.0005, d), 0); if (e.ad) e.ad.update(); } if (e.cae) caer(e, d); else e.y = piso(e.x, e.z, e.y + .3) || e.y; e.g.position.y = e.y; continue; }
    if (e.cae) { caer(e, d); continue; }
    e.cd -= d; if (e.ciego > 0) e.ciego -= d; e.tr = Math.max(0, (e.tr || 0) - d * .06);
    if (Math.abs(e.kx) + Math.abs(e.kz) > .05) { mover(e, e.kx * d, e.kz * d, e.r * .7, e.alt * .8); const f = Math.pow(.004, d); e.kx *= f; e.kz *= f; }
    const s = piso(e.x, e.z, e.y + .4); if (s < e.y - 1.6) { e.cae = .1; continue; } e.y += (s - e.y) * Math.min(1, d * 14);
    if (e.st === 'caido') { e.v = 0; if (e.stT > 75 && !e.fin) { e.fin = 1; matar(e, {}); } } else if (e.st !== 'dormido') {
      if (e.aturd > 0) e.aturd -= d; else if (e.atk) { const a = e.atk; a.t += d; if (e.obj && a.t < a.d.w * .8) girar(e, Math.atan2(e.obj.x - e.x, e.obj.z - e.z), d * (e.C.masa > 2 ? 2 : 5)); if (!a.dado && a.t >= a.d.h) { a.dado = true; resolverAtaque(e); } if (e.atk && a.t >= a.d.t) e.atk = null; }
      else if (e.compa) pensarCompa(e, d); else { e.pT = (e.pT || 0) - d; if (e.pT <= 0) { percibir(e, .2 + (.0)); e.pT = .2; } if (e.ciego > 0) { e.v = 0; } else pensarCriatura(e, d); }
    }
    e.yk.position.set(e.x, e.y, e.z); e.vs = (e.vs || 0) + ((e.v || 0) - (e.vs || 0)) * Math.min(1, d * 9); e.ph = (e.ph || 0) + d * e.vs * (e.alt < 1.3 ? 3.6 : e.alt > 2 ? 2.0 : 2.7);
    if (e.vs > .6) { e.pasoT = (e.pasoT || 0) + d * e.vs; if (e.pasoT > (e.C.masa > 2 ? 1.5 : 1.3)) { e.pasoT = 0; SON.paso(e); if (e.C.masa > 5 && D < 12) JUG.temblor = Math.max(JUG.temblor, .12); } }
    posar(e, 1 - Math.pow(e.atk ? .000002 : .0004, d), e.vs); e.g.position.set(e.x, e.y, e.z); e.g.rotation.y = e.yaw; if (e.ad) { e.ad.update(); if (D < 9 && e.vs < .3 && e.st !== 'caido' && !e.atk) e.ad.aplanarPies(); }
    if (((CUADRO + e.id) & 7) < pres) for (const m of e.mats) ambiente(m, e.x, e.y, e.z, .4); if (e.cuerpo && e.cuerpo.seam) B.setSeam(e.cuerpo, e.st === 'dormido' ? .12 + VELO.fase * .16 + Math.max(0, Math.sin(e.t * 2.2)) * .1 * (e.vib || VELO.fase) : 1.5 + Math.sin(e.t * 5) * .4);
  }
  while (quitar.length) quitarEnte(quitar.pop());
}
function caer(e, d) { e.cae += d * 13; e.y -= e.cae * d; mover(e, e.kx * d * .4, e.kz * d * .4, .1, .5); e.g.position.set(e.x, e.y, e.z); e.g.rotation.x += d * 2; const s = sueloC(e.x, e.z); if (e.y < Math.max(s, ABISMO + 6)) { if (s > ABISMO + 1) { e.y = s; const g = e.cae; e.cae = 0; e.g.rotation.x = 0; if (e.st !== 'muerto') herir(e, g * 4, { t: 'golpe' }); } else { if (e.st !== 'muerto') { if (e.botin) e.botin = null; if (e.compa) { e.st = 'caido'; matar(e, {}); } else matar(e, {}); } quitar.push(e); } } }
