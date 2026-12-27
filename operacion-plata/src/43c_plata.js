/* PLATA · que en la campaña del Río de la Plata no haya dos iguales. Se monta encima de soldado() sin tocarlo: altura, tono de la tela, barro, sal, hollín,
   sangre y agua por capítulo (material propio por soldado; las texturas de uniforme y las caras son las mismas), equipo que distingue cada función a 40 m,
   y los civiles de verdad distintos: hombres, mujeres, viejos y chicos, con sombrero y bulto. Las otras campañas no pasan por acá */
'use strict';
const plata = () => !!CAPS[JUEGO.cap] && CAPS[JUEGO.cap].c === 'plata' && !SALA.on;   /* la sala del menú muestra el uniforme tal cual */
/* azar propio y repetible: no gasta rs() ni cambia el reparto de los mapas */
const plAz = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7 + 9.3) * 43758.5453; return v - Math.floor(v); };
/* lo que ensucia cada capítulo: m agua (0–1) y hasta qué altura de la malla · s sal · b barro o arena, su alto y su color · h hollín y polvo · g sangre (a cuántos) · v vendados */
const PLD = [{}, { m: .8, mh: .72, s: 1 }, { m: .75, mh: .98, s: .6, b: 1.3, bh: .8, bc: 0xcdb384 }, { b: .35, bh: .4, bc: 0x8c7f6a, h: .25 }, { b: .4, bh: .45, bc: 0x857660, h: .45 }, { b: .45, bh: .5, bc: 0x8a7a64, h: .7, v: .08 },
  { b: .55, bh: .55, bc: 0x8a724e, h: .4 }, { m: .55, mh: 1.25, b: .9, bh: .62, bc: 0x4c3a28, h: .5, g: .35, v: .28 }, { m: .25, mh: .9, b: .5, bh: .5, bc: 0x554434, h: .85, g: .55, v: .4 }];
const PL_AGUA = { value: 0 };

/* ------------------------------------------------ material propio: la misma textura (sigue a las skins cuando llegan), más desgaste pintado sobre la tela */
const PL_F = `{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)),n=texture2D(plR,vPl.xy*1.7+vPl.z*1.3+plH.w).r,n2=texture2D(plR,vPl.zy*4.1+vPl.x*2.7+plH.w).g;
float cara=smoothstep(plJ.x-.05,plJ.x+.01,vPl.y),mano=smoothstep(plJ.y-.04,plJ.y,abs(vPl.x)),m=(1.-cara)*(1.-mano);
#ifdef PL_CIVIL
float tor=m*step(.97,vPl.y),pie=smoothstep(.17,.2,vPl.y)*(1.-step(.97,vPl.y));float abre=step(0.,vPl.z)*step(abs(vPl.x),max(0.,vPl.y-1.12)*.2);
float t=clamp(.42+l*1.15,.35,1.3);vec3 rop=mix(plS,plC,(1.-abre));diffuseColor.rgb=mix(diffuseColor.rgb,rop*t,tor);diffuseColor.rgb=mix(diffuseColor.rgb,plP*t,pie);
diffuseColor.rgb*=1.-.6*m*(1.-smoothstep(.012,.022,abs(vPl.y-.975)));
#endif
diffuseColor.rgb*=mix(vec3(1.),plT,m);
float y=vPl.y+(n-.5)*.34,agua=plW.x*(1.-smoothstep(plH.x-.08,plH.x+.08,y));agua=max(agua,plA*.55*(.55+n2*.45))*(1.-cara);diffuseColor.rgb*=1.-.44*agua;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6,.59,.55),plH.z*m*(1.-smoothstep(.0,.05,abs(y-plH.x-.05)))*smoothstep(.3,.7,n2)*.65);
float ba=plW.y*(1.-smoothstep(plH.y-.22,plH.y+.14,vPl.y+(n-.5)*.55))*(.45+.75*n2)*(1.-mano);diffuseColor.rgb=mix(diffuseColor.rgb,plB*(.55+l*1.1)*(1.-.35*agua),clamp(ba,0.,.92));
float ho=plW.z*smoothstep(.42,.72,n*.55+n2*.45)*m;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.052,.045),ho*.62);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.37,.3)*(.6+l),plW.z*smoothstep(1.22,1.56,vPl.y)*smoothstep(.3,.8,n)*.4*(1.-cara));
float sa=plW.w*smoothstep(.66,.75,texture2D(plR,vPl.xy*2.3+plH.w*3.1).r)*step(.72,vPl.y)*(1.-cara);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.014,.01)*(.6+l),sa*.92);}
`;
function plMat(base, U, civil) {
  const m = new T.MeshLambertMaterial({ skinning: true }); Object.defineProperty(m, 'map', { get: () => base.map, set() { } }); m.defines = Object.assign({}, base.defines, civil ? { PL_CIVIL: 1 } : {});
  m.onBeforeCompile = (s) => { base.onBeforeCompile(s); Object.assign(s.uniforms, U, { plA: PL_AGUA, plR: { value: RUIDO } });
    s.vertexShader = 'varying vec3 vPl;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPl=position;');
    s.fragmentShader = 'uniform sampler2D plR;uniform vec4 plW,plH;uniform vec3 plT,plB,plC,plS,plP;uniform vec2 plJ;uniform float plA;varying vec3 vPl;\n' + s.fragmentShader.replace('#include <alphamap_fragment>', PL_F + '#include <alphamap_fragment>'); };
  m.customProgramCacheKey = () => base.customProgramCacheKey() + (civil ? '_civ' : '_pl'); m.userData.plata = U; return m;
}
function plDesgaste(e, D, civil) {
  const i = e.id, J = e.g.J, propio = e.n, v = (k) => plAz(i, k), ej = e.b === 'A' && !civil, claro = 1 + (v(1) - .5) * (propio ? .1 : ej ? .2 : .3), mt = ej ? .025 : .1, C = (h) => ({ value: new T.Color(h === undefined ? 0 : h) });
  const U = { plW: { value: new T.Vector4((D.m || 0) * (.75 + v(2) * .25), (D.b || 0) * (.45 + v(3) * .75), (D.h || 0) * (.3 + v(4) * .9), !propio && !civil && v(5) < (D.g || 0) ? .9 : 0) },
    plH: { value: new T.Vector4((D.mh || .5) + (v(6) - .5) * .28, (D.bh || .4) + (v(7) - .5) * .2, D.s ? D.s * (.5 + v(8) * .5) : 0, v(9)) },
    plT: { value: new T.Vector3(claro * (1 + (v(10) - .5) * mt), claro, claro * (1 + (v(11) - .5) * mt * 1.4)) }, plB: C(D.bc || 0x6a5a44), plC: C(civil && civil.c), plS: C(civil && civil.s), plP: C(civil && civil.p),
    plJ: { value: new T.Vector2(J.neck[1] - .005, Math.abs((J.muL || J.haL || [.55])[0]) - .02) } };
  e.g.malla.material = plMat(e.g.malla.material, U, !!civil);
}

/* ------------------------------------------------ equipo de silueta: se apoya en la espalda medida de cada cuerpo, así no flota ni se mete */
const _plB = {};
/* espalda (z de la tela, malla de 1,96) a cierta altura */
function plEspalda(n, y) { const k = n + y; if (_plB[k] === undefined) { const h = pega(torsoDe(CAB[n]), 0, y, -.01, 0, 0, -1), h2 = pega(torsoDe(CAB[n]), .07, y, -.01, 0, 0, -1); _plB[k] = Math.min(h ? h.z : -.13, h2 ? h2.z : -.13); } return _plB[k]; }
/* cuerpo de la funda: cuero cosido, más ancho arriba, con la boca marcada por el uso */
function plFunda() { if (_plB.funda) return _plB.funda; const L = [[0, -.32], [.022, -.318], [.027, -.3], [.031, -.1], [.0345, .1], [.036, .25], [.035, .3]].map((q) => new T.Vector2(...q)), g = new T.LatheGeometry(L, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), a = Math.atan2(P.getX(i), P.getZ(i)), k = 1 + .025 * Math.sin(y * 31 + a * 2) + .02 * Math.sin(y * 13 - a * 3); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } g.computeVertexNormals(); return _plB.funda = g; }
/* cuelga un grupo de piezas [geo, color, x, y, z, rx, ry, rz, sx, sy, sz] de un hueso, en una sola malla */
function plPon(e, hueso, L, lejos) { const m = meshU(L); m.geometry.propia = 1; /* limpiarMundo la suelta */ m.castShadow = false; m.receiveShadow = true; m._lz = 1; /* si no, 22_luz le vuelve a prender la sombra: una pasada más por cantimplora */ e.g.H[hueso].add(m); e.pl.cosas.push([m, lejos || 60]); return m; }
/* pieza del catálogo (sexta tanda de Sketchfab o plancha de equipo) colgada de un hueso */
function plCuelga(e, hueso, n, x, y, z, ry, o) { if (!CAB[n]) return null; o = o || {}; const g = aCuestas(n, o.t); g.position.set(x, y, z); g.rotation.set(o.rx || 0, ry || 0, o.rz || 0, 'YXZ'); g.scale.setScalar(o.s || 1); e.g.H[hueso].add(g); e.pl.cosas.push([g, o.l || 60]); return g; }
/* brazal ajustado a la manga; con cruz, el del sanitario */
function plBrazal(e, lado, y, h, col, cruz) { const q = plManga(e, lado, y), pon = (w, h, d, c) => { const g = new T.CylinderGeometry(1, 1, h, w ? 4 : 14, 1, true, w ? HP - w / .13 : 0, w ? w / .065 : 2 * PI); g.scale(q.a + d, 1, q.b + d); g.propia = 1; plPrenda(e, 'a' + lado, g, c, q.x, y, q.z); }; pon(0, h, .006, col); if (cruz) { pon(.018, .05, .0085, PLC.cruz); pon(.05, .018, .0085, PLC.cruz); } return q; }
function plPrenda(e, hueso, geo, col, x, y, z) { const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color: col, side: T.DoubleSide })); m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = true; m._lz = 1; e.g.H[hueso].add(m); e.pl.cosas.push([m, 60]); return m; }
/* la manga vista desde su hueso: centro y radio a cierta altura del brazo, medidos en la malla (para que el brazal abrace y no flote) */
function plManga(e, lado, y) { const n = e.g.nom, k = 'mg' + n + lado + y; if (_plB[k]) return _plB[k]; const m = e.g.malla, G = m.geometry.attributes, i = IH['a' + lado], I = m.skeleton.boneInverses[i], X = [], Z = []; for (let v = 0; v < G.position.count; v++) { let w = 0; for (const c of ['getX', 'getY', 'getZ', 'getW']) if ([i, IH['b' + lado], IH['q' + lado], IH['s' + lado]].includes(G.skinIndex[c](v))) w += G.skinWeight[c](v); if (w < .6 && w < 150) continue; _va.fromBufferAttribute(G.position, v).applyMatrix4(I); if (Math.abs(_va.y - y) < .06) { X.push(_va.x); Z.push(_va.z); } }
  if (X.length < 5) return _plB[k] = { x: 0, z: 0, a: .065, b: .065 }; X.sort((p, q) => p - q); Z.sort((p, q) => p - q); const N = X.length - 1, c0 = N * .1 | 0, x0 = X[c0], x1 = X[N - c0], z0 = Z[c0], z1 = Z[N - c0]; /* sin los vértices sueltos del costado */ return _plB[k] = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, a: (x1 - x0) / 2, b: (z1 - z0) / 2 }; }
const PLC = { manta: [0x6b6a5e, 0x7a6b4a, 0x55604a, 0x5d5348], mant_u: [0x4c5666, 0x5c6068, 0x454c55], hierro: 0x2a2b2c, palo: 0xb89a62, lona: 0xa99c7c, venda: 0xd9d2bc, cruz: 0xb02420, blanco: 0xe8e4d8 };
function plFuncion(e, D) {
  const n = e.g.nom, J = e.g.J, i = e.id, v = (k) => plAz(i, k), H = e.g.H, K = H.kit, uru = !esArg(e.fac), piezas = K ? KITS[K.id][K.vr].p.map((q) => q[0]).join() : '', mochila = /mochila/.test(piezas);
  const z = (y) => plEspalda(n, y), Y = (y) => y - CHY, manta = () => elige2(uru ? PLC.mant_u : PLC.manta, v(20)), elige2 = (L, r) => L[r * L.length | 0], med = /_med$/.test(e.uni), of_ = /_of$/.test(e.uni), sent = /sent|timon|monta|banco|mort/.test(e.modo || '') || /_cab$|tan/.test(e.uni);
  const rol = e.radio ? 'radista' : med ? 'sanitario' : e.n === 'Molina' || of_ && e.arma === 'subfusil' ? 'sargento' : of_ ? 'oficial' : e.arma === 'fm' || e.arma === 'mg' ? 'ametrallador' : !e.n && !sent && e.arma === 'fusil' && i % 9 === 4 ? 'enlace' : 'fusilero'; e.pl.rol = rol;
  if (esArg(e.fac) && rol !== 'sanitario' && paraOn()) return;   /* paracaidistas: la mochila de lona es de todos (43g) */
  if (sent || !e.arma || !JUEGO.cap) return;   /* sin armas (escenas) y en la bodega, nada encima */
  if (rol === 'ametrallador') { /* cañón de repuesto en su funda de cuero: afinada, con tapa, costura, dos abrazaderas y la correa */
    const zz = z(1.34) - (mochila ? .19 : .055), a = -.5, P = (t, o) => [-Math.sin(a) * t + (o || 0) * Math.cos(a), Y(1.33) + Math.cos(a) * t + (o || 0) * Math.sin(a)], C_ = uru ? 0x33261c : 0x5d3a24, C2 = uru ? 0x1f1814 : 0x3a2416, T_ = (t, d, l, c, dz) => [gC, c, ...P(t), zz + (dz || 0), 0, 0, a, d, l, d];
    plPon(e, 'ch', [[plFunda(), C_, ...P(0), zz, 0, 0, a, 1, 1, 1], T_(.29, .076, .07, C2), T_(.328, .066, .012, C2), T_(.12, .079, .02, C2), T_(-.14, .072, .02, C2), T_(-.315, .058, .02, C2), [gB, 0xa88c4e, ...P(.12), zz - .042, 0, 0, a, .022, .026, .006], [gB, 0xa88c4e, ...P(-.14), zz - .038, 0, 0, a, .02, .024, .006], [gB, C2, ...P(.255), zz - .04, 0, 0, a, .02, .06, .006]], 90);
  } else if (rol === 'sanitario') { /* botiquín de cuero con la cruz y brazal */ const zb = plEspalda(n, 1.06) - .075; plCuelga(e, 'es', 'g_botiquin', 0, 1.08 - YES, zb + .01, 0, { rx: -HP, l: 70 }); plBrazal(e, 'L', -.15, .075, PLC.blanco, 1);
  } else if (rol === 'sargento') { /* manta arrollada, baja, sobre los riñones */ if (!mochila) plCuelga(e, 'es', 'g_manta', 0, 1.13 - YES, plEspalda(n, 1.13) - .07, 0, { l: 70, s: .85 });
  } else if (rol === 'oficial') { /* portaplanos contra la cadera */ plCuelga(e, 'es', 'g_planos', J.coL && J.coL[0] < 0 ? -.215 : .215, .97 - YES, -.06, (J.coL && J.coL[0] < 0 ? -1 : 1) * 1.35, { rx: -.08, l: 45 });
  } else if (rol === 'enlace') { /* bolso de partes a la espalda, brazal liso */ plCuelga(e, 'es', 'g_bolso', .02, 1.02 - YES, plEspalda(n, 1.02) - .075, PI, { l: 60 }); plBrazal(e, 'L', -.15, .07, uru ? 0x3a62a8 : 0x8ab8dc);
  } else if (!uru || e.uni === 'uru' || e.uni === 'uru_py') { /* la tropa: cada uno carga lo suyo distinto. En calidad baja, nada de adornos */
    if (CAL.v < 1) return; const q = v(21);
    if (q < .3 && mochila) plCuelga(e, 'ch', 'g_manta', 0, Y(1.59), z(1.5) - .12, 0, { s: .84, l: 45 });
    else if (q < .46 && !mochila) plCuelga(e, 'ch', uru ? 'g_mochila_u' : 'g_mochila_a', 0, Y(uru ? 1.33 : 1.3), z(1.32) - (uru ? .1 : .13), 0, { s: uru ? .82 : .8, l: 50 });
    else if (q < .62 && !mochila) plCuelga(e, 'es', 'g_manta', 0, 1.13 - YES, plEspalda(n, 1.13) - .07, 0, { s: .85, l: 45 });
    else if (q < .74) plCuelga(e, 'ch', uru ? 'u_hacha' : 'e_pala', 0, Y(1.3), z(1.28) - (mochila ? .2 : .035), 0, { rz: PI + (v(25) - .5) * .9, s: .95, l: 45 });
  }
  /* vendajes de los últimos capítulos */
  if (!e.n && v(30) < (D.v || 0)) { const L = v(31) < .5 ? 'R' : 'L';
    if (v(32) < .55) { const q = plBrazal(e, L, -.17, .11, PLC.venda); plPon(e, 'a' + L, [[gS, 0x7a140e, q.x + sgn(J['sh' + L][0]) * q.a * .95, -.17, q.z, 0, 0, 0, .025, .055, .045]], 25); }
    else { const c = SG[n] || e.g.malla.geometry, cin = plCabeza(n, c, J); plPon(e, 'hd', [[gCh, PLC.venda, 0, cin.y, cin.z, -.25, 0, 0, cin.x, .045, cin.d], [gS, 0x7a140e, cin.x * .42, cin.y + .005, cin.z + cin.d * .2, 0, 0, 0, .012, .035, .05]], 30); }
  }
}
/* ancho de la frente de cada cuerpo, para la venda */
function plCabeza(n, geo, J) { const k = 'cb' + n; if (_plB[k]) return _plB[k]; if (/Tommy/.test(n)) return _plB[k] = { x: .214, y: .142, z: .087, d: .266 }; /* sobre la frente, bajo el casco */ const P = geo.attributes.position, y = J.neck[1] + .125; let x = 0, z0 = 9, z1 = -9; for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - y) < .03 && Math.abs(P.getX(i)) < .14) { x = Math.max(x, Math.abs(P.getX(i))); z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i)); }
  if (z1 < z0) return _plB[k] = { x: .2, y: .12, z: .01, d: .23 }; const hy = J.neck[1] - .03 + .07; return _plB[k] = { x: x * 2 + .008, y: y - hy, z: (z0 + z1) / 2 - .01, d: z1 - z0 + .008 }; }

/* ------------------------------------------------ civiles: c saco o vestido · s camisa · p pantalón · t sombrero · b bulto · h estatura · w ancho */
const PLCIV = [
  { c: 0x5a4230, s: 0xd8d0bc, p: 0x3a3028, t: 'fieltro', tc: 0x3a2c20, b: 'valija', h: 1, w: 1 },
  { muj: 1, c: 0x6a7a8e, s: 0x6a7a8e, pol: 0x46525e, pelo: 0x2e2018, t: 'panuelo', tc: 0x8a2e28, b: 'atado', h: 1, w: 1 },
  { c: 0x55565a, s: 0xc8c2b0, p: 0x44423e, t: 'boina', tc: 0x20222a, h: .94, w: .98, viejo: 1 },
  { c: 0xc9c3b2, s: 0xc9c3b2, p: 0x4a3c2c, t: 'gorra', tc: 0x5a4a36, h: .66, w: .64, chico: 1 },
  { muj: 1, c: 0x2c2a2e, s: 0x2c2a2e, pol: 0x242228, pelo: 0x8a857c, b: 'valija', h: .92, w: 1.04, viejo: 1 },
  { c: 0x3c4c5c, s: 0xb8b09a, p: 0x2e3440, t: 'boina', tc: 0x1c1a18, b: 'atado', h: 1.04, w: 1.02 },
  { muj: 1, c: 0xc8b090, s: 0xc8b090, pol: 0x8a4a3a, pelo: 0x5a3a20, h: .63, w: .62, chico: 1 },
  { c: 0x23252a, s: 0xd0ccc0, p: 0x23252a, t: 'fieltro', tc: 0x4a4640, h: .98, w: 1.14 },
  { muj: 1, c: 0x6e7a58, s: 0x6e7a58, pol: 0x4c5240, pelo: 0x1c140e, b: 'valija', h: .97, w: .95 },
  { c: 0x8a6c48, s: 0xd8d0bc, p: 0x55483a, t: 'fieltro', tc: 0x6a5a40, b: 'atado', h: 1.01, w: .96 },
  { c: 0x6a2c28, s: 0x6a2c28, p: 0x35322e, t: 'gorra', tc: 0x2c3038, h: .97, w: 1.03 }
];
const PLCV = { n: 0, k: null };
function plSombrero(e, q) {
  const y = q.muj ? .2 : 0; if (q.t === 'fieltro') plPon(e, 'hd', [[gC, q.tc, 0, .265, .0, -.06, 0, 0, .225, .14, .262], [gC, 0x1a1612, 0, .222, .005, -.06, 0, 0, .232, .034, .268], [gC, q.tc, 0, .205, .01, -.06, 0, 0, .39, .016, .42]]);
  else if (q.t === 'boina') plPon(e, 'hd', [[gS, q.tc, .015, .255, .0, -.12, 0, -.08, .285, .1, .3], [gS, q.tc, .015, .31, -.005, 0, 0, 0, .025, .045, .025]]);
  else if (q.t === 'gorra') plPon(e, 'hd', [[gS2, q.tc, 0, .215, .005, -.08, 0, 0, .25, .17, .28], [gB, q.tc, 0, .222, .155, .1, 0, 0, .14, .016, .09]]);
  else if (q.t === 'panuelo') plPon(e, 'hd', [[gS, q.tc, 0, .205, -.03, -.35, 0, 0, .226, .19, .262], [gK, q.tc, 0, .03, -.135, PI + .35, 0, 0, .15, .17, .04]]);
}
function plCivil(e, q) {
  const H = e.g.H, s = q.h, n = e.g.nom;
  if (q.muj) { mujer(e, { pol: q.pol, pelo: q.pelo, del: q.viejo ? 0x3a363c : 0xe8e4d8 }); }
  e.g.scale.set((q.muj ? .95 : 1) * q.w, (q.muj ? .95 : 1) * s, (q.muj ? .95 : 1) * q.w); if (q.chico) H.hd.scale.setScalar(1.24);
  plDesgaste(e, PLD[JUEGO.cap] || {}, q); if (q.t) plSombrero(e, q);
  if (q.b === 'valija') { const m = plPon(e, 'mR', [[gB, 0x6a4626, 0, -.25, .01, 0, 0, 0, .12, .28, .42], [gB, 0x3a2616, 0, -.25, .01, 0, 0, 0, .128, .285, .05], [gB, 0x241a10, 0, -.085, .01, 0, 0, 0, .035, .05, .14]], 80); m.userData.mano = 1; }
  else if (q.b === 'atado') { const zz = plEspalda(n, 1.34) - .11; plPon(e, 'ch', [[gS, q.viejo ? 0x6a5a48 : 0xa89a7c, .02, 1.34 - CHY, zz, 0, 0, .3, .36, .34, .25], [gK, 0x8a7c60, .13, 1.55 - CHY, zz, 0, 0, -.6, .1, .12, .08]], 80); }
}

/* ------------------------------------------------ enganches */
const _plq = new T.Quaternion(), _plx = new T.Vector3();
function plQuita(e) { const P = e.pl; for (const [m] of P.cosas) { m.parent && m.parent.remove(m); m.geometry && m.geometry.propia && m.geometry.dispose(); } P.cosas.length = 0; }
{ const s0 = soldado, p0 = posar, m0 = embarcar, r0 = ponerRadio, k0 = ponerKit;
  /* si una dotación le cambia el correaje, lo suyo se vuelve a acomodar (la mochila de antes ya no está) */
  ponerKit = function (e, id, vr) { const r = k0(e, id, vr); if (e.pl && e.pl.hecho && id) { plQuita(e); plFuncion(e, PLD[JUEGO.cap] || {}); } return r; };
  soldado = function (uni, x, z, o) {
    if (!plata()) return s0(uni, x, z, o); if (PLCV.k !== MUN.g) { PLCV.k = MUN.g; PLCV.n = 0; }   /* cada mapa vuelve a repartir los civiles desde el primero */
    let q = null, u = uni;
    if (uni === 'civ') { const propio = o && o.civ, k = propio ? 0 : PLCV.n++; q = propio || PLCIV[k % PLCIV.length]; o = Object.assign({}, o); if (q.muj) { cuerpoMujer(); u = 'sal'; o.fac = 'civ'; }
      /* parados esperando: fuera de la cuadrícula, en corrillos y mirando a cualquier lado */
      if (o.modo === 'quieto' && !propio) { const dx = (plAz(k, 3) - .5) * 1.9 + [-.9, .2, 1.3][k % 3] * (k / 3 | 0 ? .6 : 1), dz = (plAz(k, 4) - .5) * 2.4; if (libreEn(x + dx, z + dz, .35)) { x += dx; z += dz; } o.yaw = (plAz(k, 5) - .5) * 4.4; }
    }
    const e = s0(u, x, z, o); if (e.fac !== 'civ' && !/^(arg|uru|gua|tan)/.test(e.fac)) return e; e.pl = { cosas: [] };
    if (q) { e.pl.viejo = q.viejo; e.pl.rol = 'civil'; plCivil(e, q); return e; }
    if (e.fac === 'civ') return e;
    const i = e.id, D = PLD[JUEGO.cap] || {}, v = (k) => plAz(i, k), quien = e.n ? .25 : 1;
    const h = 1 + ((v(40) - .5) * .11) * quien, w = 1 + ((v(41) - .5) * .09) * quien; e.g.scale.set(w, h, w);
    e.pl.ladeo = (v(42) - .5) * .17 * quien; e.pl.gira = (v(43) - .5) * .5 * quien;
    if (e.g.H.casco) { e.g.H.casco.rotation.z = (v(44) - .5) * .1; e.g.H.casco.rotation.x += (v(45) - .6) * .07; }
    plDesgaste(e, D); plFuncion(e, D); e.pl.hecho = 1; return e;
  };
  ponerRadio = function (e) { r0(e); if (e.pl) { plQuita(e); e.pl.rol = 'radista'; } return e; };
  /* en la lancha nadie está parado igual que el de al lado */
  embarcar = function (L, E, n, o) { const antes = L.gente.length; m0(L, E, n, o); if (!plata()) return; for (let i = antes; i < L.gente.length; i++) { const p = L.gente[i]; if (p.pil) continue; const k = p.e.n ? .35 : 1; p.x += (plAz(p.e.id, 50) - .5) * .16 * k; p.z += (plAz(p.e.id, 51) - .5) * .24 * k; p.a += (plAz(p.e.id, 52) - .5) * .55 * k; } };
  /* después de la pose: cabeza ladeada o mirando a otro lado, espalda de viejo; el equipo se apaga de lejos */
  posar = function (e, dt) {
    p0(e, dt); const P = e.pl; if (!P || e.muerto) { if (P && !P.caido && e.mt > .7) { P.caido = 1; for (const [m] of P.cosas) m.visible = false; } return; }
    const H = e.g.H, suelta = !e.obj && !e.ap && !(e.lej > 45);
    if (suelta && P.ladeo !== undefined) H.hd.quaternion.multiply(_plq.setFromAxisAngle(_plx.set(0, 0, 1), P.ladeo)).multiply(_plq.setFromAxisAngle(EJY, P.gira));
    if (P.viejo && !e.ag) { H.es.quaternion.multiply(_plq.setFromAxisAngle(_plx.set(1, 0, 0), .2)); H.ch.quaternion.multiply(_plq.setFromAxisAngle(_plx, .2)); H.hd.quaternion.multiply(_plq.setFromAxisAngle(_plx, -.3)); }
    PL_AGUA.value = CLIMA.moja || 0;
    const l = e.lej === undefined ? 0 : e.lej, corta = [.5, .75, 1][CAL.v]; for (const [m, d] of P.cosas) m.visible = l < d * corta;
  };
}
