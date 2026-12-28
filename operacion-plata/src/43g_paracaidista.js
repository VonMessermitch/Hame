/* PARACAIDISTA · tropa argentina de Colonia (FICCIÓN: en 1938 no existía), hecha sobre las fotos que aportó el dueño del proyecto (recursos/paracaidista/):
   uniforme caqui (tools/skins_paraca.py), casco y mochila (tools/equipo_paraca.py) y subfusil (tools/arma_paraca.py; el arma de la foto es la Halcón ML-63, de 1963: 690 mm desplegada y 500 plegada, 3,6 kg, cargadores de 20 y 42, 600 por minuto, 350 m/s, alza a 50 y 100 m).
   Todo se prende solo en el capítulo col1. PARA.on = 0 vuelve al overol teñido y a las armas de antes. Las láminas usan la misma bajada por misión de 43e_variantes.js. */
'use strict';
const PARA = { on: 1, traje: 'chichonera', /* 'chichonera' (43h_chichonera.js) o 'casco': el casco, la mochila y los guantes de este archivo. Se elige antes de iniciar la misión */ sk: { 301: 316, 302: 317, 310: 318 }, casco: { e: 1.01, x: -.0095, y: 1.741, z: .006, rx: .14 }, /* corrimiento del arma en la mano y centro del guardamano de madera, medidos sobre el perfil */ arma: [0, .048, .002], guarda: [-.02, -.038, -.2], gL: [.9, 0, -1.25], /* escala real: 500 mm plegada, 170 de cañón; los agarres se midieron con 513 */ esc: .975, moc: { e: 1.02, y: 1.325 }, u: { value: 0 } };
Object.assign(VARU.base, { 316: 301, 317: 302, 318: 310 }); Object.assign(VARU.f, { 316: 'skin_para_1', 317: 'skin_para_2', 318: 'skin_para_cabo' }); Object.assign(VARU.re, { 316: 'para_1', 317: 'para_2' });
const paraOn = () => PARA.on && colActivo(), paraLam = () => paraOn() && location.protocol !== 'file:';   /* sin servidor no bajan las láminas: queda el overol teñido */
{ const t0 = telaMat; telaMat = function (m, U, cor, n, pie) { const s = PARA.pide && paraLam() && U.sk === SKA && SKA[String(n).replace(/p$/, '')], q = s && PARA.sk[s]; if (!q) return t0(m, U, cor, n, pie); varSkin(q); return t0(m, Object.assign({}, U, { sk: { [n]: q } }), cor, n, pie); }; }
/* ------------------------------------------------ casco: el cráneo está entero debajo del casco viejo; se sacan esas caras y se cuelga el nuevo del hueso de la cabeza */
function paraIdx(g, cabo) {   /* índice sin el casco (o la gorra) de la lámina. Vale para el cuerpo liviano y para el fino: comparten desplegado */
  if (g.paraI) return g.paraI; const P = g.attributes.position, U = g.attributes.uv, I = g.index.array, K = [], [cx, cy, r, b] = cabo ? [589, 321, 76, 508] : [749, 321, 70, 522];
  for (let i = 0; i < I.length; i += 3) { let u = 0, v = 0, y = 0; for (let j = 0; j < 3; j++) { const k = I[i + j]; u += U.getX(k); v += U.getY(k); y += P.getY(k); } u = u / 3; v = -v / 3; u = (u - Math.floor(u)) * 1024; v = (v - Math.floor(v)) * 1024; if (y / 3 > 1.68 && (hyp(u - cx, v - cy) < r || u > 500 && v > 338 && v < b)) continue; K.push(I[i], I[i + 1], I[i + 2]); }
  return g.paraI = new T.BufferAttribute(new I.constructor(K), 1);
}
const PARAG = {};
{ const c0 = cuerpo; cuerpo = function (uni) {
  if (!PARA.pide) return c0(uni); const g = c0(uni), n = g.nom, cabo = /Cabo/.test(n); if (!/Cabo|Soldier1[46]/.test(n)) return g;
  let q = PARAG[n]; if (!q) { q = PARAG[n] = g.malla.geometry.clone(); q.setIndex(paraIdx(g.malla.geometry, cabo)); q.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.9); } g.malla.geometry = q; if (chiOn()) return chiCuerpo(g);
  const a = PARA.casco, c = modelo('m_cascoea'), J = g.J; c.scale.setScalar(a.e); c.position.set(a.x, a.y - J.neck[1] - .04 + (cabo ? .008 : 0), a.z + .01); c.rotation.x = a.rx; { const h = .1 * a.e; c.position.y += h - h * Math.cos(a.rx); c.position.z -= h * Math.sin(a.rx); } c.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); g.H.hd.add(c); g.H.casco = c; return g;
}; }
/* el cuerpo fino es una sola malla para todos: en esta misión va sin el casco viejo */
{ const b0 = bajaHd; bajaHd = async function () { await b0(); if (LOD.hd !== 1) return; for (const k in LOD.cu) { const c = LOD.cu[k]; if (!c.hd || c.para) continue; c.para = 1; const v0 = c.vale, e0 = c.geo.index; c.vale = (s) => { if (c.chi) c.geo = chiOn() ? c.chi : c.geo0; const q = paraOn() ? paraIdx(c.geo, 0) : e0; if (c.geo.index !== q) c.geo.setIndex(q); return v0(s); }; } }; }
/* ------------------------------------------------ mochila de lona: siempre a la espalda, pegada al hueso que ya se mueve con el paso */
function paraMochila(e) {
  if (e.g.chi) return;   /* con la chichonera va el arnés de cintas; los bultos, solo en el salto */
  const H = e.g.H, n = e.g.nom, a = PARA.moc, z = Math.min(plEspalda(n, 1.42), plEspalda(n, 1.3), plEspalda(n, 1.18)), m = modelo('m_mochilaea'); m.scale.setScalar(a.e); m.position.set(0, a.y - 1.44, z - .05 * a.e + .12); m.traverse((q) => { if (q.isMesh) { q.castShadow = false; q.receiveShadow = true; q._lz = 1; } }); H.mo.add(m); e.moc = m;
}
/* ------------------------------------------------ el arma en manos de los soldados. La cacha delantera es vertical: la palma izquierda gira para cerrarse sobre ella */
{ const a0 = arma3; arma3 = function (k, fac, uni) {
  if (k !== 'subfusil' || !esArg(fac) || !paraOn()) return a0(k, fac, uni);
  const g = new T.Group(), a = modelo('m_paraca'), b = modelo('m_paraca3'), w = new T.Group(); a.traverse((m) => { if (m.isMesh) { m._lz = 1; m.castShadow = false; m.receiveShadow = true; } }); for (const m of b.children) m.frustumCulled = true;
  g.name = 'lod'; g.userData = { n: 'm_paraca', t: 6, r: .27, c: [0, 0, -.14] }; g.add(a, b); g.position.fromArray(PARA.arma); a.visible = false; LOD.L.add(g); w.add(g); w.p = { raiz: w }; w.clave = 'm_paraca3'; w.esc = 1 / KS; w.scale.setScalar(w.esc); w.largo = .18; w.boca = bocaDe('m_paraca3', -1).clone().add(g.position);
  if (!PARA.ag) { const L = EMP.subfusil.L, G = PARA.guarda, A = PARA.arma, r = PARA.gL, z = PARA.esc, X = (x, y, z, a) => new T.Quaternion().setFromAxisAngle(new T.Vector3(x, y, z), a); PARA.ag = { L: new T.Vector3(G[0] * z + A[0] - L.x, G[1] * z + A[1] - L.y, G[2] * z + A[2] - L.z), garganta: 1, qR: new T.Quaternion(), qL: X(1, 0, 0, r[0]).multiply(X(0, 1, 0, r[1])).multiply(X(0, 0, 1, r[2])) }; }
  w.agarre = PARA.ag; return w;
}; }
/* ------------------------------------------------ en primera persona, con el mismo sistema que cambia de pistola según el bando */
const SUBF = { k: 'berg', berg: { a: Object.assign({ bala: null }, ARMAS.subfusil), vaina: EXPU.subfusil }, para: { a: Object.assign({}, ARMAS.subfusil, { n: 'Subfusil Halcón', cap: 42, res: 126, vel: .1 /* 600 por minuto */, disp: .023, dispM: .0065, retro: .3, alc: 260, bala: { v0: 350, k: .0016, cero: 50 } }), vaina: [.03, .085, -.15, 'c', .01],
  f: { base: [.115, -.19, -.33, .045, .1, .03], mira: [0, -.116, -.33], mp: .0176, boca: [0, .0775, -.397], codoR: [.46, -.36, .1], codoL: [-.34, -.44, .1],
    R: { emp: { c: [0, -.004, .012], F: [.02, .16, -.98], N: [-.98, .16, -.02], r: .018, gat: [.003, .012, -.044], pul: [-.018, .03, -.03] }, cerr: { c: [.03, .083, -.106], F: [-.25, .2, -.95], N: [-.9, -.1, .2], r: .012 } },
    L: { sop: { c: [0, -.004, -.168], F: [.34, .12, -.93], N: [.93, .06, .34], eje: [0, 1, 0], r: .024, pul: [.012, .035, -.19] }, carg: { c: [0, -.115, -.185], F: [.42, .15, -.89], N: [.89, .06, .4], eje: [0, 1, 0], r: .019 }, saco: { c: [-.2, -.42, 0], F: [.4, -.2, -.8], N: [.8, .3, 0], eje: [0, 1, 0], r: .018 } } } } };
function tipoSubfusil(k) { PARA.u.value = paraOn() && (!JUG.fac || esArg(JUG.fac)) ? chiOn() ? 2 : 1 : 0; k = SUBF.k = k || (paraOn() && (!JUG.fac || esArg(JUG.fac)) ? 'para' : 'berg'); const D = SUBF[k]; Object.assign(ARMAS.subfusil, D.a); EXPU.subfusil = D.vaina; if (!D.M) return; FUEGO.subfusil = D.f; FP.M.subfusil = D.M; if (FP.k === 'subfusil') ponerArma('subfusil'); }
Object.assign(FPMAT, { t320: { n: 321, o: 322, e: .55 } });
{ const f0 = hacerFP; hacerFP = function () {
  SUBF.berg.f = FUEGO.subfusil; f0(); SUBF.berg.M = FP.M.subfusil; const D = SUBF.para, F = D.f; if (!F.med) { F.med = PARA.esc; F.mira[1] *= F.med; F.boca = F.boca.map((v) => v * F.med); for (const M of [F.R, F.L]) for (const n in M) if (n !== 'saco') for (const h of ['c', 'gat', 'pul']) if (M[n][h]) M[n][h] = M[n][h].map((v) => v * F.med); } const M = D.M = modeloFP('m_paraca'); F.aR = {}; F.aL = {}; for (const n in F.R) F.aR[n] = agarre(FP.R, F.R[n]); for (const n in F.L) F.aL[n] = agarre(FP.L, F.L[n]);
  for (const n in M.p) { const q = M.p[n]; if (q.isObject3D && !q.o) q.o = q.position.clone(); } tipoSubfusil();
}; }
{ const t0 = tipoFusil; tipoFusil = function (k) { t0(k); if (!k) tipoSubfusil(); }; }
/* el jugador y la patrulla llevan el subfusil donde la misión dice fusil */
{ const e0 = equipar; equipar = function (L, gr, mult) { return e0(paraOn() && (!JUG.fac || esArg(JUG.fac)) ? L.map((k) => k === 'fusil' ? 'subfusil' : k) : L, gr, mult); }; }
{ const s0 = soldado; soldado = function (uni, x, z, o) {
  const si = paraOn() && /^arg(_med|_cab|_cabo)?$/.test(uni); if (!si) return s0(uni, x, z, o); PARA.pide = 1; try { const e = s0(uni, x, z, Object.assign({}, o, o && 'arma' in o && o.arma !== 'fusil' ? null : { arma: 'subfusil' })); if (e.arma === 'subfusil') { const b = e.balas === e.cap; e.cap = 42; if (b) e.balas = 42; } return e; } finally { PARA.pide = 0; }
}; }
/* ------------------------------------------------ correaje propio: cinto pintado (el de la foto), cargadores y cantimplora; los tirantes son los de lona de la mochila */
KITS.para = (() => { const SI = ['e_cargadores', 'es', .165, 1.2], SD = ['e_cargadores', 'es', -.165, 1.2], CA = ['e_cantimplora', 'q0', -.345, 1.165], PI_ = ['e_pistolera', 'q3', -.31, 1.165], PA = ['e_pala', 'q1', .415, 1.165]; return [{ c: ['y'], p: [SI, SD, CA] }, { c: ['y'], p: [SI, PI_] }, { c: ['y'], p: [SI, SD, PA] }, { c: ['y'], p: [SI, PI_, CA] }]; })();
{ const k0 = kitPara; kitPara = function (e) { return paraOn() && /^arg(_cab|_cabo)?$/.test(e.uni) ? 'para' : k0(e); }; }
/* el radista lleva el equipo de radio donde iría la mochila */
{ const r0 = ponerRadio; ponerRadio = function (e) { if (e.moc) { e.moc.parent.remove(e.moc); e.moc = null; } return r0(e); }; }
/* mangas caqui y guantes negros en primera persona, solo en esta misión */
/* uPara 1: guante negro y manga caqui; 2 (chichonera): manga caqui y manos desnudas, el guante de la hoja pasa a piel y se le alisa la costura */
{ const f0 = hacerFP; hacerFP = function () { f0(); for (const m of FP.mats) if (m.skinning && !m.para) { m.para = 1; const b0 = m.onBeforeCompile; m.onBeforeCompile = (s) => { b0(s); s.uniforms.uPara = PARA.u; s.fragmentShader = 'uniform float uPara;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif(uPara>.5){vec3 t_=texture2D(map,vUv).rgb;float man_=step(vUv.x,.62)*step(.35,vUv.y);float g_=(1.-smoothstep(.04,.1,t_.r-t_.b))*(uPara>1.5?man_:1.);vec3 c_=vUv.x<.62&&vUv.y>.35?vec3(.385,.345,.265)*(.5+.75*t_.g):vec3(.03,.029,.028)+.11*t_.g;diffuseColor.rgb=mix(diffuseColor.rgb,c_,g_);if(uPara>1.5){float d_=(1.-smoothstep(.04,.1,t_.r-t_.b))*(1.-man_);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.415,.248,.17)*(.72+.5*texture2D(map,vUv,2.).g)*(1.+.05*sin(vUv.x*173.+3.*sin(vUv.y*91.))*sin(vUv.y*211.+2.*sin(vUv.x*67.))),d_);paPi=d_;}}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,geometryNormal,paPi*.55));').replace('void main() {', 'float paPi=0.;   \nvoid main() {'); }; m.needsUpdate = true; } }; }
/* recarga: el arma se vuelca hacia afuera para que se vea salir y entrar el cargador */
{ const m0 = MANEJO.subfusil; MANEJO.subfusil = function (k, tk) { const r = m0(k, tk); if (SUBF.k === 'para' && k > 0) { const w = ida(k, 0, .14, .84, 1); r[0] -= .03 * w; r[1] += .05 * w; r[5] -= 1.0 * w; r[4] -= .25 * w; } return r; }; }
