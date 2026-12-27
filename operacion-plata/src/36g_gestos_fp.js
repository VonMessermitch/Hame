/* GESTOS EN PRIMERA PERSONA · las manos de siempre (hacerBrazo/agarre/mano/antebrazo, 22 huesos) con el objeto en la mano: tirantes del paracaídas, alicate,
   piedra, fósforo, hebilla y venda. No hay otra escena de vista: todo cuelga de FP.g. El arma baja, suben las manos y vuelve; tirar, apuntar, recargar, cambiar
   de arma o recibir un tiro lo cortan en el acto.
   Para usarlo desde cualquier misión, una línea:
     uso(x, z, r, texto, fn, { dura: 2, gesto: 'alicate', mira: [x, y, z] })   el gesto sigue el avance de la acción (mira es opcional: gira la vista)
     gmGesto('tirantes', { mientras: () => condicion })                        mientras dure la condición
     gmGesto('piedra', { al: fn })                                             de una vez; fn se llama cuando la mano suelta
   En col1 además se enganchan solos por el texto de la acción (GM_TXT), sin tocar el guion. */
'use strict';
const GM = { on: null, w: 0, t: 0, k: 0, p: 0, sale: 0, visto: null, G: null, BR: new T.Group(), BL: new T.Group(), O: {}, A: {} };
const GM_TXT = [[/cortar la línea/i, 'alicate'], [/tirar una piedra contra/i, 'piedra'], [/encender el farol/i, 'fosforo'], [/revisar la hebilla/i, 'hebilla'], [/atender a cufré/i, 'venda']];
/* puño alrededor de algo acostado (eje x) o parado (eje y) */
const GM_PUNO = (s, o) => Object.assign({ c: [0, 0, 0], F: [-.5 * s, .12, -.86], N: [-.1 * s, -1, -.1], eje: [1, 0, 0], r: .007, pul: [-.022 * s, -.004, -.006] }, o);
const GM_LADO = (s, o) => Object.assign({ c: [0, 0, 0], F: [-.12 * s, .1, -1], N: [-s, .06, 0], eje: [0, 1, 0], r: .018 }, o);

/* ------------------------------------------------------------------ objetos (una sola vez) */
function gmTex(col) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), G = x.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, col[0]); G.addColorStop(.35, col[1]); G.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = G; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }
function gmObjetos() {
  if (GM.G) return; const G = GM.G = new T.Group(), BR = GM.BR, BL = GM.BL, O = GM.O; G.add(BR, BL); FP.g.add(G);
  const pon = (padre, n, L) => { const m = O[n] = meshU(L); m.visible = false; padre.add(m); return m; };
  /* barra de sección w×d entre dos puntos */
  const tira = (col, a, b, w, d, g) => { const v = _v2.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), e = _eu.setFromQuaternion(_q1.setFromUnitVectors(_v1.set(0, 1, 0), v.normalize())); return [g || gB, col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z, w, l, d]; };
  const LONA = 0x8a7e56, COSTURA = 0x5a5238, ACERO = 0x7e8084, LATON = 0xc89c48;
  /* tirantes: la cinta sube hacia la campana (cerrándose al centro) y baja al hombro; hebilla de acero bajo el puño */
  const tirante = (s) => { const A = [-.09 * s, .55, -.2], B = [.035 * s, -.3, .13]; return [tira(LONA, [0, 0, 0], A, .034, .012), tira(COSTURA, [.012 * s, 0, .007], [A[0] + .012 * s, A[1], A[2] + .007], .004, .002), tira(LONA, B, [0, 0, 0], .034, .012), tira(COSTURA, [B[0] - .01, B[1], B[2] + .007], [-.01, 0, .007], .004, .002),
    tira(ACERO, [-.024, -.052, .022], [.024, -.052, .022], .007, .016), tira(ACERO, [-.022, -.05, .022], [-.022, -.085, .036], .007, .012), tira(ACERO, [.022, -.05, .022], [.022, -.085, .036], .007, .012), tira(ACERO, [-.024, -.085, .036], [.024, -.085, .036], .007, .016)]; };
  pon(BR, 'tirR', tirante(1)); pon(BL, 'tirL', tirante(-1));
  /* alicate de electricista: dos mitades que giran en el perno; mangos en el puño, bocas hacia la izquierda */
  const media = (s) => [tira(0x5c5e64, [.07, -.017 * s, 0], [.02, -.011 * s, 0], .009, .011), tira(0x6a6c72, [.022, -.011 * s, 0], [-.042, .001 * s, 0], .008, .01), tira(ACERO, [-.042, .001 * s, 0], [-.062, .009 * s, 0], .013, .012), tira(0xc4c8cc, [-.06, .009 * s, 0], [-.084, .0035 * s, 0], .0085, .01)];
  const al = O.alicate = new T.Group(); al.position.x = -.012; al.scale.setScalar(1.18); BR.add(al); pon(al, 'al1', media(1)); pon(al, 'al2', media(-1)); pon(al, 'perno', [[gC, 0x2a2c30, -.042, 0, 0, HP, 0, 0, .011, .016, .011]]);
  /* la línea: forro de tela alquitranada, cobre a la vista donde se corta */
  const FORRO = 0x5a4632, COBRE = 0xd8844a;
  pon(G, 'lineaA', [tira(FORRO, [0, .004, 0], [0, .16, -.012], .0115, .0115, gC), tira(FORRO, [0, .16, -.012], [.012, .55, -.05], .0115, .0115, gC), tira(COBRE, [0, -.004, 0], [0, .006, 0], .0062, .0062, gC)]);
  pon(G, 'lineaB', [tira(FORRO, [0, -.004, 0], [0, -.12, .004], .0115, .0115, gC), tira(FORRO, [0, -.12, .004], [-.02, -.55, .02], .0115, .0115, gC), tira(COBRE, [0, -.006, 0], [0, .004, 0], .0062, .0062, gC)]);
  /* piedra del camino */
  { const g = new T.IcosahedronGeometry(1, 0), m = O.piedra = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x9a9284, roughness: 1, flatShading: true })); m.scale.set(.035, .027, .031); m.visible = false; BR.add(m); }
  /* caja de fósforos (de cartón, con su raspador al costado) y el fósforo */
  pon(BL, 'caja', [[gB, 0xb0402a, 0, .036, 0, 0, 0, 0, .024, .062, .038], [gB, 0xd8c8a0, .0005, .036, .0195, 0, 0, 0, .0242, .036, .0006], [gB, 0x3a2418, .0125, .036, 0, 0, 0, 0, .0012, .058, .028], [gB, 0xc8b088, 0, .068, 0, 0, 0, 0, .0225, .003, .036]]);
  pon(BR, 'fosforo', [tira(0xd8b880, [.02, 0, 0], [-.062, 0, 0], .0045, .0045), [gS, 0x7a2418, -.064, 0, 0, 0, 0, 0, .009, .008, .008]]);
  { const f = O.llama = new T.Group(), s = (tex, w, h, y, op) => { const m = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.scale.set(w, h, 1); m.position.y = y; m.renderOrder = 8; m._lz = 1; f.add(m); return m; }, t1 = gmTex(['rgba(255,252,230,1)', 'rgba(255,176,60,.9)']), t2 = gmTex(['rgba(255,170,70,.6)', 'rgba(255,110,30,.22)']);
    O.fuego = s(t1, .022, .05, .018, 1); O.halo = s(t2, .2, .2, .012, .7); f.position.set(-.066, 0, 0); f.visible = false; BR.add(f); }
  /* la cincha del arnés de Nievas con su hebilla de latón */
  pon(BL, 'cincha', [tira(LONA, [-.3, -.06, .05], [0, 0, 0], .012, .042), tira(LONA, [0, 0, 0], [.085, .002, -.004], .012, .042), tira(COSTURA, [-.29, -.043, .057], [0, .015, .007], .004, .004), tira(COSTURA, [-.29, -.073, .057], [0, -.015, .007], .004, .004)]);
  pon(BR, 'hebilla', [tira(LATON, [-.066, -.03, .008], [-.066, .03, .008], .007, .008), tira(LATON, [-.03, -.03, .008], [-.03, .03, .008], .007, .008), tira(LATON, [-.069, .029, .008], [-.027, .029, .008], .007, .008), tira(LATON, [-.069, -.029, .008], [-.027, -.029, .008], .007, .008), tira(0xe0c070, [-.066, 0, .013], [-.026, 0, .013], .005, .004), tira(LONA, [-.048, 0, 0], [.06, 0, .004], .03, .01), tira(LONA, [.055, 0, .004], [.22, -.09, .05], .012, .034)]);
  alFrente(G);
}
/* ------------------------------------------------------------------ los gestos. R/L: agarres (A abre); o: objetos; codo; an(t, k, p): mueve las bases y puede devolver la mezcla de dedos.
   k: avance de la acción 0..1 · p: remate 0..1 (dura «cola» segundos después de completarla). Espacio de cámara */
const gmB = (B, x, y, z, rx, ry, rz) => { B.position.set(x, y, z); B.rotation.set(rx || 0, ry || 0, rz || 0); };
const GM_DEF = {
  tirantes: { R: GM_LADO(1, { r: .017, pul: [-.02, .02, -.012] }), L: GM_LADO(-1, { r: .017, pul: [.02, .02, -.012] }), o: ['tirR', 'tirL'], codo: [.46, -.6, .02], an(t) {
    const s = Math.sin(t * .8), c = Math.cos(t * .6), y = -.052 + cl(-JUG.pit * .11, -.05, .09), /* cada tanto tira de un lado para corregir la deriva */ u = (t % 7) / 7, tq = JUG.tira /* 95zzzz: lo que tira cada mano */, iz = Math.max(ida(u, .18, .3, .42, .56), tq ? tq[1] * 1.7 : 0), de = Math.max(ida(u, .66, .76, .84, .96), tq ? tq[0] * 1.7 : 0), v = Math.sin(t * 9.3) * .0016 + Math.sin(t * 14.1) * .001;
    gmB(GM.BR, .215 + .006 * s, y + .008 * c - .045 * de + v, -.47 + .02 * de, .05 + .02 * c, 0, .1 + .035 * s); gmB(GM.BL, -.215 + .006 * s, y - .008 * c - .045 * iz - v, -.47 + .02 * iz, .05 - .02 * c, 0, -.1 + .035 * s); } },
  alicate: { R: GM_PUNO(1, { r: .014, pul: [-.022, .012, -.008] }), L: GM_LADO(-1, { r: .007, pul: [.012, .012, -.01] }), o: ['al1', 'al2', 'perno', 'lineaA', 'lineaB'], cola: .9, codo: [.36, -.52, .06], an(t, k, p) {
    const O = GM.O, x = -.035, yc = -.052, z = -.36, llega = tramo(k, .1, .5), aprieta = tramo(k, .6, .97), cort = k >= 1 ? 1 : 0, sep = tramo(p, 0, .5), tiembla = k > .7 && !cort ? Math.sin(t * 47) * .0018 * aprieta : 0, abre = lerp(.02, .2, llega) * (1 - aprieta) + (cort ? .09 * tramo(p, .25, .6) : 0);
    gmB(GM.BR, lerp(.19, x + .072, llega) + tiembla + .1 * tramo(p, .35, .9), lerp(-.15, yc, llega) - .05 * sep, z + .02 * sep, 0, -.05, lerp(.25, 0, llega) + .12 * aprieta);
    O.al1.position.set(0, 0, 0); O.al2.position.set(0, 0, 0); for (const [m, s] of [[O.al1, 1], [O.al2, -1]]) { m.rotation.z = -s * abre; m.position.set(-.042 * (1 - Math.cos(m.rotation.z)), .042 * Math.sin(m.rotation.z), 0); }
    gmB(GM.BL, x - .002 - .02 * sep, -.142 - .05 * sep, z + .002, 0, .15, -.06 - .1 * sep);
    /* la parte de arriba salta y queda colgando; la de abajo se va con la mano */ O.lineaA.position.set(x + .025 * sep, yc + .075 * sep, z - .03 * sep); O.lineaA.rotation.z = -.5 * sep + Math.sin(p * 16) * .12 * (1 - p) * cort; O.lineaB.position.set(x - .02 * sep, yc - .05 * sep, z); O.lineaB.rotation.z = .12 * sep; } },
  piedra: { R: { c: [0, 0, 0], F: [-.25, .15, -1], N: [-.15, 1, .1], eje: [1, 0, 0], r: .022, pul: [-.028, .016, .006] }, A: { c: [0, 0, 0], F: [-.15, .1, -1], N: [-.15, 1, .1], eje: [1, 0, 0], r: .022, max: .12, pul: [-.05, .006, -.02] }, o: ['piedra'], cola: .55, dur: .85, suelta: .5, codo: [.46, -.46, .02], an(t, k, p, e) {
    /* k sube: se arma el brazo atrás; al soltar, latigazo hacia adelante */ const sube = tramo(k, 0, .4), atras = tramo(k, .42, 1), x = e.dur ? (e.suelta ? tramo(t, e.suelta - .12, e.suelta + .1) : 0) : tramo(p, 0, .35), baja = e.dur ? tramo(t, e.suelta + .12, e.dur) : tramo(p, .45, 1), P = GM.O.piedra;
    gmB(GM.BR, lerp(lerp(.1, .15, sube), .24, atras) - .2 * x, lerp(lerp(-.19, -.105, sube), .015, atras) - .03 * x - .25 * baja, lerp(-.37, -.27, atras) - .3 * x + .08 * baja, .75 * atras - 1.5 * x, -.2 * atras + .15 * x, -.45 * atras + .35 * x);
    /* la piedra se va de la mano */ const v = x > .5; if (v) { GM.tv = GM.tv || t; const d = t - GM.tv; P.position.set(-.05 * d, .03 + .5 * d - 1.4 * d * d, -.06 - 3.6 * d); P.rotation.set(d * 14, d * 9, 0); P.visible = !e.mundo && d < .45; } else { P.position.set(-.006, .012, -.004); P.rotation.set(.4, .7, 0); P.visible = true; GM.tv = 0; }
    return { R: ['R', 'A', tramo(x, .35, .8) * (1 - tramo(baja, 0, .7))] }; } },
  fosforo: { R: GM_PUNO(1, { r: .0035, pul: [-.026, .002, -.004] }), L: GM_LADO(-1, { r: .017, c: [0, .012, 0], pul: [.014, .04, -.014] }), o: ['caja', 'fosforo'], cola: 1.35, codo: [.34, -.5, .06], an(t, k, p) {
    const O = GM.O, lx = -.052, ly = -.15, z = -.34, saca = tramo(k, .05, .45), carga = tramo(k, .55, .8), raspa = tramo(k, .9, 1), baja = tramo(p, .12, .55), sacude = ida(p, .72, .78, .9, .96), fuera = p > .84;
    /* la cabeza del fósforo queda 6,6 cm a la izquierda del puño: se la apoya abajo del raspador y sube de un tirón */ const rx = lx + .0125 + .068, x0 = lerp(.17, rx + .012, saca) - .012 * carga, y0 = lerp(-.21, ly + .016, saca) - .006 * carga + .058 * raspa;
    gmB(GM.BR, lerp(x0, .075, baja) + Math.sin(t * 38) * .02 * sacude, lerp(y0, -.2, baja) - .1 * tramo(p, .86, 1), lerp(z + .006, -.45, baja), -.1 * baja, .25 * raspa * (1 - baja), lerp(.16, -.05, raspa) + .3 * baja + Math.sin(t * 38) * .35 * sacude);
    gmB(GM.BL, lx - .05 * baja, ly - .12 * tramo(p, .2, .65), z, .12, .12, -.12 - .2 * baja);
    const f = O.llama, on = k >= .985 && !fuera; f.visible = on; if (on) { const q = 1 + Math.sin(t * 31) * .09 + Math.sin(t * 17) * .08, nace = 1 + 1.3 * (1 - tramo(p, 0, .2)); O.fuego.scale.set(.02 * q * nace, .048 * q * nace, 1); O.halo.scale.setScalar(.17 * nace * q); f.position.y = .002 * Math.sin(t * 23); f.updateWorldMatrix(true, false); f.getWorldPosition(FX.luz.position); FX.luz.intensity = .75 * q * nace * (1 - .5 * sacude); }
    else if (fuera && !GM.humo) { GM.humo = 1; f.updateWorldMatrix(true, false); const w = f.getWorldPosition(_v1); for (let i = 0; i < 3; i++) FX.h.pon(w.x, w.y, w.z, (R() - .5) * .05, .1 + R() * .08, (R() - .5) * .05, 1 + R() * .5, .012, .08, 0xb8b4aa, .22, .1, .8); } } },
  hebilla: { R: GM_PUNO(1, { r: .014, pul: [-.03, .006, -.004] }), L: GM_PUNO(-1, { r: .014 }), o: ['cincha', 'hebilla'], cola: .45, codo: [.36, -.52, .06], an(t, k, p) {
    const junta = tramo(k, .05, .3), t1 = ida(k, .34, .44, .5, .6), t2 = ida(k, .64, .72, .78, .86), tir = .03 * t1 + .042 * t2, ok = tramo(k, .9, 1), y = -.112;
    gmB(GM.BR, lerp(.17, .082, junta) + tir, y - .004 * t2 - .1 * tramo(p, .5, 1), -.37 + .008 * t1, .25 * t2, -.12, .06 * t1 - .05 * ok); gmB(GM.BL, lerp(-.17, -.088, junta) - .012 * t2, y - .004 - .1 * tramo(p, .5, 1), -.372, .1, .12, -.04); } },
  /* la venda es la del puesto (36f): mismas manos, mismo rollo, misma tira */
  venda: { R: null, L: null, o: [], cola: .3, codo: [.34, -.52, .06], prepara() { ap9Objetos(); const E = AP9_G.venda; this.R = E.R; this.L = E.L; }, bases: () => [AP9.BR, AP9.BL], ver(v) { if (!AP9.G) return; AP9.G.visible = v; AP9.O.rollo.visible = v; AP9.O.tira.visible = v; }, alza: .035, an(t, k) { AP9_G.venda.an(t, k); AP9.BR.position.y += .035; AP9.BL.position.y += .035; } }
};
/* ------------------------------------------------------------------ marcha */
function gmArmado() { return !JUG.desarmado; }
function gmLibre() { const j = JUG; return JUEGO.on && FP.R && (j.st === 'pie' || j.st === 'lancha') && j.hp > 0 && !j.ap && !j.fuego && !j.recarga && !(j.lanza > 0) && !(j.cuT > 0) && !(j.esT > 0); }
/* o: { u: uso con «dura» | mientras(): bool | al(): al soltar · mira: [x,y,z] | pit · mundo: la cosa lanzada ya la dibuja el mundo }. Devuelve 1 si arrancó */
function gmGesto(n, o) {
  o = o || {}; const E = GM_DEF[n]; if (!E || !gmLibre()) return 0; gmCorta(); gmObjetos(); if (E.prepara) E.prepara();
  for (const h of ['R', 'L', 'A']) { const q = E[h]; if (q && !(E.g || (E.g = {}))[h]) E.g[h] = agarre(h === 'L' ? FP.L : FP.R, q); }
  Object.assign(GM, { on: E, n, o, dur: o.u || o.mientras ? 0 : E.dur || 1.2, t: 0, w: 0, k: 0, p: 0, sale: 0, tv: 0, humo: 0, hecho: 0, dan: JUG.danT, arma: JUG.arma, cap: JUEGO.cap, ult: RELOJ });
  for (const q of E.o) GM.O[q].visible = true; if (E.ver) E.ver(true); return 1;
}
/* fin o corte: se apaga lo propio y vuelve el arma. Lo que se estaba por soltar, se suelta */
function gmCorta(suave, sinSoltar) {
  const E = GM.on; if (!E) return; GM.on = null; if (GM.G) GM.G.visible = false; for (const q of E.o) GM.O[q].visible = false; if (GM.O.llama) GM.O.llama.visible = false; if (E.ver) E.ver(false);
  if (FP.arm && !FP.arm.visible) { FP.arm.visible = true; if (!suave) FP.saca = .45; }
  if (!sinSoltar && GM.o.al && !GM.hecho) { GM.hecho = 1; GM.o.al(); }
}
const _gmC = [null, null];
function gmPaso(dt) {
  const j = JUG, E = GM.on, o = GM.o, A = FP.arm; if (!E) return;
  if (JUEGO.cap !== GM.cap || RELOJ < GM.ult || RELOJ - GM.ult > .35) return gmCorta(0, 1);
  if (!gmLibre() || j.danT !== GM.dan || j.arma !== GM.arma || o.mientras && !o.mientras()) return gmCorta(!!o.mientras);
  GM.ult = RELOJ; GM.t += dt; const cola = E.cola || .35; if (GM.n === 'hebilla') { /* la cabina es casi negra: un poco de luz en las manos */ FX.luz.position.copy(CAM.position); FX.luz.intensity = .22 * GM.w; }
  if (o.u) { const u = o.u; if (GM.k < 1 && USOS.indexOf(u) >= 0 && u.k > 0) GM.k = Math.min(.984, u.k); else if (u.k >= 1) { GM.k = 1; GM.p = Math.min(1, GM.p + dt / cola); if (GM.p >= 1) GM.sale = 1; } else GM.sale = 1; }
  else if (GM.dur) { GM.k = Math.min(1, GM.t / (E.suelta || GM.dur)); if (E.suelta && GM.t >= E.suelta && !GM.hecho) { GM.hecho = 1; if (o.al) o.al(); } if (GM.t > GM.dur - .28) GM.sale = 1; }
  GM.w = cl(GM.w + (GM.sale ? -dt / .3 : dt / .4), 0, 1); if (GM.sale && GM.w <= 0) return gmCorta(1);
  if (o.mira || o.pit !== undefined) { const q = o.mira, f = Math.min(1, dt * 2.6) * (GM.sale ? 0 : 1); if (q) { const dx = q[0] - CAM.position.x, dy = q[1] - CAM.position.y, dz = q[2] - CAM.position.z, D = hyp(dx, dz); if (D > (o.min || 1.2)) { j.yaw += angD(j.yaw, Math.atan2(-dx, -dz)) * f; j.pit += (cl(Math.atan2(dy, D), -.55, .4) - j.pit) * f; } else j.pit += (-.14 - j.pit) * f; } else j.pit += (o.pit - j.pit) * f; }
  const armado = gmArmado() && !!FP.F; reflejos();
  if (!armado) { FP.g.visible = true; A.visible = false; }
  else if (GM.w < .5) { /* el arma baja (o vuelve a subir) con las manos puestas */ const b = tramo(GM.w, 0, .5); GM.G.visible = false; if (E.ver) E.ver(false); A.visible = true; A.position.y -= .42 * b; A.position.z += .06 * b; A.rotation.x -= .5 * b; A.updateMatrix(); MANEJO[FP.k](0, 0); antebrazo(FP.R); antebrazo(FP.L); return; }
  else A.visible = false;
  GM.G.visible = true; if (E.ver) E.ver(true); const [BR, BL] = E.bases ? E.bases() : [GM.BR, GM.BL], mez = E.an(GM.t, GM.k, GM.p, { dur: GM.dur, suelta: E.suelta, mundo: o.mundo }) || {};
  const baja = .28 * (1 - tramo(GM.w, armado ? .5 : 0, 1)); BR.position.y -= baja; BL.position.y -= baja; for (const q of ['lineaA', 'lineaB']) if (GM.n === 'alicate') GM.O[q].position.y -= baja; if (GM.n === 'venda') AP9.O.tira.position.y = E.alza - baja;
  const K = E.codo; for (const [h, pv, B, s] of [['R', FP.R, BR, 1], ['L', FP.L, BL, -1]]) { if (E.g[h]) { const m = mez[h]; if (m) mano(pv, B, E.g[m[0]], E.g[m[1]], m[2]); else mano(pv, B, E.g[h]); pv.userData.codo.set(K[0] * s, K[1], K[2]); } else pv.position.set(.34 * s, -.75, -.2); antebrazo(pv); }
}
/* ------------------------------------------------------------------ enganches */
/* desde dónde mirar en cada acción de Colonia */
function gmVista(n) {
  const e = (q, h) => q ? [q.x, (q.y || 0) + h, q.z] : null;
  if (n === 'hebilla') return { mira: e(ESQ && ESQ.nievas, .95), min: .3 }; if (n === 'venda') return { mira: e(ESQ && ESQ.cufre, .55), min: .3 };
  if (n === 'alicate') return !COL_.troncal ? {} : { mira: [COL_.troncal[0], suelo(COL_.troncal[0], COL_.troncal[1], JUG.y + .5) + 1.35, COL_.troncal[1]] };
  if (n === 'piedra') return { mira: [COL_CONTROL.ruido[0], JUG.y + 2.4, COL_CONTROL.ruido[1]] };
  return n === 'fosforo' ? { pit: -.42 } : {};
}
{ const p0 = pasoJug; pasoJug = function (dt) {
  p0(dt); const u = JUG.usoA; if (GM.visto && !(GM.visto.k > 0)) GM.visto = null;
  if (u && u.k > 0 && u.k < 1 && u !== GM.visto) { GM.visto = u; const col = !u.gesto && CAPS[JUEGO.cap].id === 'col1', q = u.gesto || col && (GM_TXT.find((p) => p[0].test(u.txt)) || [])[1]; if (q) gmGesto(q, Object.assign({ u }, col ? gmVista(q) : {}, u.mira ? { mira: u.mira } : {})); }
  if (GM.on) gmPaso(dt);
}; }
/* la piedra de la ronda (45w) sale cuando la mano la suelta */
{ const t0 = colTira; colTira = function () { if (GM.on && GM.n === 'piedra') return; const u = VIGC.piedra; if (gmGesto('piedra', { mundo: 1, al: () => t0() })) { VIGC.pT = RELOJ + 7; quitarUso(u); } else t0(); }; }
{ const d0 = disparar; disparar = function () { if (GM.on) gmCorta(); return d0(); }; }
{ const h0 = danoJug; danoJug = function (d, x, z, por) { const v = JUG.hp; h0(d, x, z, por); if (GM.on && !GM.o.mientras && JUG.hp < v) gmCorta(); }; }
{ const i0 = iniciar; iniciar = function (n, f) { gmCorta(0, 1); GM.visto = null; return i0(n, f); }; }
