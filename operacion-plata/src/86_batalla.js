/* BATALLA LEJANA · lo que hace que el jugador sea una parte chica de algo enorme: flota en el horizonte y columnas de agua, humo e incendios que crecen de un capítulo al otro,
   fogonazos en las nubes que se oyen después, trazadoras, bengalas, edificios lejanos que se vienen abajo y columnas de tropa y refugiados en las calles que no se pisan.
   Es decorado: no daña, no tapa balas, no cuenta como enemigo y no toca el guion. Cuatro dibujos en total; el humo, las columnas y los derrumbes se mueven en la placa de video.
   Calla en las cinemáticas y en lo íntimo; empeora con enemigos cerca y afloja cuando el jugador limpia una zona o cumple un objetivo. */
'use strict';
const BATALLA = (() => {
  const B = { g: null, listo: null, truena: 0, K: 0, t: 0, G: 0, plan: null, L: [], col: [], ed: [], mat: null, sig: {}, cola: [] };
  /* art: artillería en las nubes · nav: flota · tz: trazadoras · beng: bengalas · cae: derrumbes · G: cuánto arde (0–1) · f: lo que cambia en cada fase */
  const PLAN = {
    1: { mapa: 'playa', art: .45, nav: 1, tz: .35, beng: 0, cae: .2, G: .22 },
    2: { mapa: 'playa', art: .55, nav: .8, tz: .6, beng: .1, cae: .45, G: .4 },
    3: { mapa: 'ciudad', art: .15, nav: .15, tz: .1, beng: 0, cae: .15, G: .2, f: { 1: { art: .55, tz: .4, G: .28 }, 2: { art: .65, tz: .55, G: .34 } } },
    4: { mapa: 'ciudad', art: .75, nav: 0, tz: .65, beng: 0, cae: .7, G: .48 },
    5: { mapa: 'ciudad', art: .6, nav: 0, tz: .8, beng: .1, cae: .7, G: .62, f: { 3: { art: .8 }, 4: { art: .9, tz: 1, G: .74 } } },
    6: { mapa: 'paysandu', art: .4, nav: 0, tz: .4, beng: 0, cae: 0, G: .34, f: { 1: { art: .55, tz: .6 }, 2: { art: .65, tz: .6, G: .42 }, 4: { art: .3, tz: .3, G: .45 } } },
    7: { mapa: 'ciudad', art: .9, nav: 0, tz: 1, beng: .8, cae: 1, G: .94 },
    8: { mapa: 'plaza', art: .7, nav: 0, tz: .7, beng: .5, cae: .6, G: .82, f: { 1: { art: .45, tz: .35, beng: .2, cae: .3 }, 2: { art: .1, tz: .06, beng: 0, cae: 0 } } }
  };
  const actual = () => { const c = CAPS[JUEGO.cap]; return c && c.c === 'plata' && !c.id ? PLAN[JUEGO.cap] : null; };
  const fase = () => Object.assign({}, B.plan, B.plan.f && B.plan.f[JUEGO.fase]);

  /* ---------------- las bocacalles: la última hilera de casas se abre donde cruzan las transversales, y por ahí se ve pasar la guerra */
  const BOCAS = [-120, -60, 0, 60];
  B.boca = (z, w) => { let L = [[z, z + w]]; if (actual()) for (const c of BOCAS) L = L.flatMap(([a, b]) => c + 6 <= a || c - 6 >= b ? [[a, b]] : [[a, c - 6], [c + 6, b]]); return L.filter(([a, b]) => b - a > 4.5).map(([a, b]) => [(a + b) / 2, b - a]); };

  /* ---------------- materiales: se hacen una vez y sirven para todos los capítulos */
  const NIEBLA = 'uniform vec3 fc;uniform vec2 F;';
  function materiales() {
    const U = () => ({ fc: { value: new T.Color() }, F: { value: new T.Vector2(30, 300) } });
    /* brillos: color ya multiplicado, así un mismo dibujo suma luz (fogonazo, op 0) o la tapa un poco (bengala, op 1) */
    const luz = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { m: { value: 1 } },
      vertexShader: 'attribute vec3 ax;attribute vec4 d,c;attribute float op;varying vec4 C;varying vec3 u;varying float O;void main(){C=c;O=op;u=vec3(d.x,d.y,d.w);vec4 p;if(d.w<.5){p=viewMatrix*vec4(position,1.);p.xy+=d.xy*d.z;}else{float v=d.y*.5+.5;vec3 q=position+ax*v,l=normalize(ax),s=normalize(cross(l,q-cameraPosition)+1e-5);q+=s*d.x*d.z*(d.w<1.5?.2+.8*v:1.);p=viewMatrix*vec4(q,1.);}gl_Position=projectionMatrix*p;}',
      fragmentShader: 'precision mediump float;uniform float m;varying vec4 C;varying vec3 u;varying float O;void main(){float k,v=u.y*.5+.5;if(u.z<.5){k=max(1.-dot(u.xy,u.xy),0.);k*=k;}else if(u.z<1.5)k=(1.-u.x*u.x)*(1.-v)*smoothstep(0.,.06,v);else k=(1.-u.x*u.x)*v;k*=C.a*m;gl_FragColor=vec4(C.rgb*k,k*O);}' });
    /* humo y surtidores: cada bocanada sale de su semilla y del reloj; acá no trabaja el procesador */
    const humo = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: Object.assign(U(), { t: { value: 0 }, G: { value: 0 }, V: { value: new T.Vector2(1, .5) }, ru: LUZ.U.lzR, W: { value: Array.from({ length: 8 }, () => new T.Vector4(0, -999, 0, -99)) }, Wc: { value: Array.from({ length: 8 }, () => new T.Vector4(1, 1, 1, 10)) } }),
      vertexShader: 'attribute vec4 aC,aS;uniform float t,G;uniform vec2 V;uniform vec4 W[8],Wc[8];' + NIEBLA + 'varying vec4 c;varying vec2 u,n;void main(){vec3 w;float s,a;vec3 col;u=position.xy;n=u*.22+vec2(aS.y*7.,aS.y*3.);if(aC.w>=0.){float H=aS.z*(9.+G*9.),e=fract(t*(.9/H)+aS.x+aS.y*.05);s=aS.z*(.8+2.6*e)*(.55+.6*G);w=aC.xyz+vec3(V.x*e*e*H*.22+(aS.y-.5)*s,e*H,V.y*e*e*H*.22);a=.8*smoothstep(0.,.07,e)*(1.-e)*smoothstep(aC.w-.12,aC.w+.02,G);col=mix(vec3(.11,.095,.085),vec3(.34,.32,.31),e)+vec3(.45,.17,.04)*aS.w*max(0.,1.-e*7.);}else{/* en el vértice los uniformes se pueden indexar directo */int i=int(-aC.w-.5);vec4 q=W[i],k=Wc[i];/* alto negativo: polvareda, ancha y que se queda más */float h_=abs(k.w),an=k.w<0.?2.4:1.,e=(t-q.w)/(h_*.12*an+.9),H=h_*(.2+.8*aS.x),up=1.-pow(1.-min(e*3.,1.),2.);s=h_*(.07+.1*e+.05*aS.y)*(an*.6+.4);w=q.xyz+vec3((aS.y-.5)*h_*(.15+e*.5)*an,H*up*(1.-max(0.,e-.35)*max(0.,e-.35)*1.7)+s*.3,(fract(aS.y*9.)-.5)*h_*(.1+e*.3)*an);a=e>0.&&e<1.?.88*(1.-e*e):0.;col=k.rgb;}vec4 p=viewMatrix*vec4(w,1.);float f=min(smoothstep(F.x,F.y,-p.z),.72);p.xy+=u*s;c=vec4(mix(col,fc,f),a);gl_Position=a>.003?projectionMatrix*p:vec4(2.,2.,2.,1.);}',
      fragmentShader: 'precision mediump float;uniform sampler2D ru;' + GRADO + 'varying vec4 c;varying vec2 u,n;void main(){float N=texture2D(ru,n).r*.65+texture2D(ru,n*2.3).g*.35;float k=smoothstep(.02,.55,1.-dot(u,u)+(N-.5)*1.5);if(k*c.a<.01)discard;gl_FragColor=vec4(lzG(c.rgb*(.85+.3*u.y+(N-.5)*.5)),c.a*k);}' });
    /* la gente y los camiones del fondo: caminan por un trayecto recto y en las puntas se desvanecen en trama, nunca aparecen de golpe */
    const gente = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: Object.assign(U(), { t: { value: 0 }, A: { value: Array.from({ length: 4 }, () => new T.Vector4()) }, D: { value: Array.from({ length: 4 }, () => new T.Vector4()) }, H: { value: new Float32Array(64) } }),
      vertexShader: 'attribute vec3 col;attribute vec4 aP,aQ;uniform float t,H[64];uniform vec4 A[4],D[4];' + NIEBLA + 'varying vec3 c;varying float al;void main(){int i=int(aP.x+.5);vec4 a=A[i],d=D[i];float s=mod(aP.y+t*aP.z,a.w),g=s/a.w*15.;vec3 p=position;float paso=t*aP.z*3.8+aQ.y;if(aQ.x!=0.){float an=sin(paso)*.55*aQ.x,y=p.y-.86;p.z+=sin(an)*y;p.y=.86+cos(an)*y;}p.y+=abs(cos(paso))*aQ.z;vec2 f=d.xy,l=vec2(f.y,-f.x);p.x+=aP.w;vec2 xz=a.xz+f*(s+p.z)+l*p.x;int h=int(min(g,14.999))+i*16;float y0=H[h],y1=H[h+1];vec3 w=vec3(xz.x,a.y+mix(y0,y1,g-floor(min(g,14.999)))+p.y,xz.y);vec4 v=viewMatrix*vec4(w,1.);al=smoothstep(0.,7.,s)*smoothstep(a.w,a.w-7.,s);c=mix(col,fc,min(smoothstep(F.x,F.y,-v.z),.8));gl_Position=projectionMatrix*v;}',
      fragmentShader: 'precision mediump float;' + GRADO + 'varying vec3 c;varying float al;void main(){if(al<fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583)))))discard;gl_FragColor=vec4(lzG(c),1.);}' });
    /* lo que solo está: suelo del fondo, parapetos, barcos y el pueblo del otro lado; cada vértice trae cuánto lo puede tapar la niebla */
    const obra = new T.ShaderMaterial({ uniforms: Object.assign(U(), { sd: { value: new T.Vector3(0, 1, 0) }, sc: { value: new T.Color() }, ac: { value: new T.Color() } }),
      vertexShader: 'attribute vec3 col;attribute float tope;uniform vec3 sd,sc,ac;' + NIEBLA + 'varying vec3 c;void main(){vec4 v=viewMatrix*vec4(position,1.);vec3 l=col*(ac+sc*max(dot(normal,sd),0.));c=mix(l,fc,min(smoothstep(F.x,F.y,-v.z),tope));gl_Position=projectionMatrix*v;}',
      fragmentShader: 'precision mediump float;' + GRADO + 'varying vec3 c;void main(){gl_FragColor=vec4(lzG(c),1.);}' });
    return { luz, humo, gente, obra };
  }
  const malla = (g, m, orden) => { g.propia = 1; const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = orden || 0; MUN.g.add(o); return o; };
  const atr = (g, n, a, k) => { g.setAttribute(n, new T.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), k)); };

  /* ---------------- cajas y conos sueltos en un solo dibujo */
  function Lejos() {
    const P = [], N = [], C = [], Tp = [], c = new T.Color(), _n = new T.Vector3();
    const pon = (geo, x, y, z, sx, sy, sz, col, o) => { o = o || {}; const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, cs = Math.cos(o.ry || 0), sn = Math.sin(o.ry || 0); c.setHex(col); for (let i = 0; i < p.count; i++) { const a = p.getX(i) * sx, b = p.getZ(i) * sz; P.push(x + a * cs + b * sn, y + p.getY(i) * sy, z - a * sn + b * cs); _n.set(n.getX(i) / sx, n.getY(i) / sy, n.getZ(i) / sz).normalize(); N.push(_n.x * cs + _n.z * sn, _n.y, -_n.x * sn + _n.z * cs); C.push(c.r, c.g, c.b); Tp.push(o.n === undefined ? .8 : o.n); } if (g !== geo) g.dispose(); };
    return { pon, caja: (x, y, z, w, h, d, col, o) => pon(gB, x, y + h / 2, z, w, h, d, col, o), cierra: (m) => { const g = new T.BufferGeometry(); atr(g, 'position', P, 3); atr(g, 'normal', N, 3); atr(g, 'col', C, 3); atr(g, 'tope', Tp, 1); return malla(g, m); } };
  }

  /* ---------------- el horizonte edificado de los mapas (epHorizonte): se anota dónde queda cada casa, que es donde van a caer los impactos */
  { const e0 = epHorizonte; epHorizonte = function (E, x0, x1, z0, z1, o) { const c0 = E.caja, L = MUN.g.userData.hz || (MUN.g.userData.hz = []); E.caja = function (x, y, z, w, h, d, col, q) { if (y === -.5 && d === 9) L.push({ x, z, w, h: h - .5, ry: q && q.ry || 0 }); return c0.apply(E, arguments); }; e0(E, x0, x1, z0, z1, o); E.caja = c0; }; }
  /* elegidas las más altas y separadas entre sí: de cada una se guardan los vértices de la parte de arriba, que es lo que puede venirse abajo (sin copiar ninguna casa) */
  function blancos(L) {
    const E = []; for (const q of L.slice().sort((a, b) => b.h - a.h)) { if (E.length >= (CAL.v > 0 ? 9 : 5)) break; if (E.some((e) => hyp(e.x - q.x, e.z - q.z) < 45)) continue; E.push(Object.assign({ c: Math.cos(q.ry), s: Math.sin(q.ry), corte: q.h * rsa(.45, .68), cae: rsa(-.22, .22), k: 0, v: 0, V: [] }, q)); }
    for (const m of MUN.g.children) { const g = m.geometry; if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || !g || !g.attributes.position || m.position.lengthSq() > 0) continue; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox, P = g.attributes.position;
      for (const e of E) { const R_ = e.w / 2 + 5.5; if (e.x + R_ < bb.min.x || e.x - R_ > bb.max.x || e.z + R_ < bb.min.z || e.z - R_ > bb.max.z) continue; let G = null;
        for (let i = 0; i < P.count; i++) { const dx = P.getX(i) - e.x, dz = P.getZ(i) - e.z; if (dx > R_ || dx < -R_ || dz > R_ || dz < -R_) continue; const u = dx * e.c - dz * e.s, v = dx * e.s + dz * e.c; if (Math.abs(u) > e.w / 2 + .4 || Math.abs(v) > 5.1) continue; const y = P.getY(i), tope = Math.max(2, e.corte + u * e.cae + (((u * 7.3 % 1) + 1) % 1 - .5) * 2.4); if (y <= tope) continue; if (!G) e.V.push(G = { g, L: [] }); G.L.push(i, y, tope); } } }
    return E.filter((e) => e.V.length);
  }
  function hunde(e) { const baja = e.k * e.k * e.h; for (const G of e.V) { const P = G.g.attributes.position, C = G.g.attributes.color || G.g.attributes.col, L = G.L; for (let j = 0; j < L.length; j += 3) { const i = L[j]; P.setY(i, Math.max(L[j + 2], L[j + 1] - baja)); if (C && !G.negro && e.k >= 1) C.setXYZ(i, C.getX(i) * .66, C.getY(i) * .62, C.getZ(i) * .6); } P.needsUpdate = true; if (C && e.k >= 1) { G.negro = 1; C.needsUpdate = true; } } }

  /* un barco de línea en el horizonte, de perfil */
  function barcoLejano(O, x, z, L) {
    const c = 0x4a5056, o = { n: .62, ry: rsa(-.12, .12) }, X = (u) => x + Math.cos(o.ry) * u, Z = (u) => z - Math.sin(o.ry) * u;
    O.caja(x, -1, z, L, 6, L * .13, c, o); O.caja(X(L * .53), -1, Z(L * .53), L * .1, 4, L * .08, c, o); O.caja(X(-L * .04), 5, Z(-L * .04), L * .42, 4, L * .1, c, o); O.caja(X(L * .1), 9, Z(L * .1), L * .09, 9, L * .07, c, o);
    for (const u of [-.04, -.14]) O.pon(gC, X(L * u), 13, Z(L * u), L * .05, 9, L * .05, 0x34383c, o); for (const u of [.12, -.24]) O.caja(X(L * u), 16, Z(L * u), .7, 18, .7, c, o); for (const u of [.3, .21, -.32]) { O.caja(X(L * u), 5, Z(L * u), L * .07, 2.6, L * .08, c, o); O.caja(X(L * (u + (u > 0 ? .06 : -.06))), 6, Z(L * (u + (u > 0 ? .06 : -.06))), L * .09, .6, .6, c, o); }
  }

  /* ---------------- figuras de pocos polígonos. [x, y, z, ancho, alto, fondo, color, pierna] */
  const PIEL = 0x9a7458, FIG = {
    soldado: (u, casco) => [[-.14, .43, 0, .17, .86, .2, 0x3a3a34, 1], [.14, .43, 0, .17, .86, .2, 0x3a3a34, -1], [0, 1.17, 0, .48, .66, .28, u], [0, 1.2, -.22, .34, .4, .2, 0x4a4434], [0, 1.64, 0, .22, .26, .22, PIEL], [0, 1.8, 0, .34, .14, .36, casco], [.27, 1.42, .02, .06, 1.0, .06, 0x2c241c], [-.3, 1.16, .03, .12, .56, .14, u]],
    hombre: (u) => [[-.13, .43, 0, .17, .86, .2, 0x2e2a28, 1], [.13, .43, 0, .17, .86, .2, 0x2e2a28, -1], [0, 1.15, 0, .46, .66, .28, u], [0, 1.6, 0, .22, .25, .22, PIEL], [0, 1.74, 0, .36, .05, .36, 0x2a2420], [0, 1.81, 0, .2, .12, .2, 0x2a2420], [.32, .78, 0, .2, .32, .46, 0x6a4a30]],
    mujer: (u) => [[-.09, .2, 0, .13, .4, .16, 0x241e1c, 1], [.09, .2, 0, .13, .4, .16, 0x241e1c, -1], [0, .66, 0, .48, .62, .38, u], [0, 1.2, 0, .38, .5, .24, u], [0, 1.6, 0, .24, .28, .25, 0x6a5848], [0, 1.3, -.24, .46, .36, .28, 0xa89c84]],
    camion: (u) => [[0, 1.0, -.7, 2.1, .5, 3.4, u], [0, 2.0, -.9, 2.2, 1.5, 3.0, 0x8a826a], [0, 1.45, 1.55, 2.0, 1.3, 1.3, u], [0, 2.0, 1.55, 1.9, .45, 1.34, 0x2a3034], [0, 1.1, 2.6, 1.3, .8, .9, u], ...[-1, 1].flatMap((k) => [[k * 1.02, .5, 1.9, .28, 1.0, 1.0, 0x1c1a18], [k * 1.02, .5, -1.6, .32, 1.0, 1.0, 0x1c1a18]])],
    carro: () => [[0, .9, -1.3, 1.5, .18, 2.2, 0x6a4c30], [0, 1.45, -1.3, 1.3, .9, 1.9, 0x8c7c62], [.3, 2.05, -1.7, .7, .4, .7, 0x5a4030], [-.82, .6, -1.4, .14, 1.2, 1.2, 0x3a2a1c], [.82, .6, -1.4, .14, 1.2, 1.2, 0x3a2a1c], [0, 1.2, .9, .55, .65, 1.5, 0x4a3426], [0, 1.7, 1.75, .28, .75, .42, 0x4a3426], [0, 1.95, 2.02, .24, .28, .55, 0x3c2a1e], ...[[-.2, 1.45, 1], [.2, 1.45, -1], [-.2, .35, -1], [.2, .35, 1]].map(([x, z, k]) => [x, .45, z, .14, .9, .16, 0x32241a, k])],
    jinete: (u) => [[0, 1.2, 0, .55, .65, 1.6, 0x4a3426], [0, 1.7, .9, .28, .75, .42, 0x4a3426], [0, 1.95, 1.18, .24, .28, .55, 0x3c2a1e], [0, 2.0, -.1, .45, .75, .28, u], [0, 2.5, -.08, .22, .24, .22, PIEL], [0, 2.66, -.08, .36, .12, .36, 0x3a3c3c], [.3, 2.35, -.1, .05, 1.3, .05, 0x2c241c], ...[[-.2, .65, 1], [.2, .65, -1], [-.2, -.6, -1], [.2, -.6, 1]].map(([x, z, k]) => [x, .45, z, .14, .9, .16, 0x32241a, k])]
  };
  const ROPA = [0x2c2c30, 0x4a3c30, 0x3a3440, 0x5a5248, 0x6a3a30, 0x32383c];
  /* R = trayectos [x0, y, z0, x1, z1, clase, cantidad] */
  function columnas(M, R_) {
    const P = [], C = [], AP = [], AQ = [], U = M.uniforms, c = new T.Color(), c2 = new T.Color(), base = gB.toNonIndexed().attributes, n = base.position.count, figs = [];
    U.H.value.fill(0); R_.forEach(([x0, y, z0, x1, z1, clase, cuantos, alto], k) => {
      const L = hyp(x1 - x0, z1 - z0), fx = (x1 - x0) / L, fz = (z1 - z0) / L, v = clase === 'motor' ? 3.2 : clase === 'jinetes' ? 2.6 : clase === 'refu' ? .95 : 1.35; U.A.value[k].set(x0, y, z0, L); U.D.value[k].set(fx, fz, 0, 0); if (alto) for (let i = 0; i < 16; i++) U.H.value[k * 16 + i] = MUN.alt(x0 + (x1 - x0) * i / 15, z0 + (z1 - z0) * i / 15);
      /* van en pelotones con claros, como marcha la gente de verdad */ let s = rsa(0, 9);
      for (let i = 0; i < cuantos; i++) {
        let t, col = 0x5a6070; if (clase === 'motor') t = i % 5 < 2 ? 'camion' : 'soldado'; else if (clase === 'jinetes') t = i % 7 === 6 ? 'carro' : 'jinete'; else if (clase === 'refu') t = i % 9 === 4 ? 'carro' : rs() < .5 ? 'hombre' : 'mujer'; else t = i % 11 === 10 ? 'camion' : 'soldado';
        const arg = z0 < -20 && R_.campo; const uni = arg ? 0x6e6a46 : 0x4e5668, lado = t === 'camion' || t === 'carro' ? 0 : (i % 2 ? .75 : -.75) + rsa(-.2, .2);
        col = t === 'soldado' ? FIG.soldado(uni, arg ? 0x55522f : 0x3e4652) : t === 'jinete' ? FIG.jinete(uni) : t === 'camion' ? FIG.camion(arg ? 0x66623e : 0x49525c) : t === 'carro' ? FIG.carro() : FIG[t](elige(ROPA, rs));
        figs.push({ k, s: s % L, v, lado, col, fase: rs() * 7, t });
        s += t === 'camion' ? 9 : t === 'carro' ? 6 : (i % 2 ? rsa(1.3, 2.2) : .3) + (i % 12 === 11 ? rsa(5, 14) : 0);
      }
    });
    /* en calidad baja se dibuja una de cada dos: las pares van primero */ const orden = figs.filter((q, i) => i % 2 === 0).concat(figs.filter((q, i) => i % 2)); let mitad = 0;
    orden.forEach((q, j) => { for (const [x, y, z, w, h, d, col, pierna] of q.col) { c.setHex(col); for (let i = 0; i < n; i++) { const ny = base.normal.getY(i); if (ny < -.5) continue; /* la cara de abajo no se ve nunca */ const nx = base.normal.getX(i), luz = ny > .5 ? 1.12 : nx ? .78 : .92; c2.copy(c).multiplyScalar(luz); P.push(x + base.position.getX(i) * w, y + base.position.getY(i) * h, z + base.position.getZ(i) * d); C.push(c2.r, c2.g, c2.b); AP.push(q.k, q.s, q.v, q.lado); AQ.push(pierna || 0, q.fase, q.t === 'camion' ? .015 : q.t === 'jinete' ? .07 : .045, 0); } } if (j === Math.ceil(orden.length / 2) - 1) mitad = P.length / 3; });
    const g = new T.BufferGeometry(); atr(g, 'position', P, 3); atr(g, 'col', C, 3); atr(g, 'aP', AP, 4); atr(g, 'aQ', AQ, 4); const o = malla(g, M); o.mitad = mitad; return o;
  }

  /* ---------------- el humo: columnas [x, y, z, ancho, umbral de G] y 8 surtidores que se reciclan */
  const NW = 8, PW = 9, PH = 16;
  function hacerHumo(M, cols) {
    const P = [], AC = [], AS = [], I = [], quad = (c, s) => { const v = P.length / 3; for (let k = 0; k < 4; k++) { P.push(k === 1 || k === 2 ? 1 : -1, k > 1 ? 1 : -1, 0); AC.push(...c); AS.push(...s); } I.push(v, v + 1, v + 2, v, v + 2, v + 3); };
    for (let w = 0; w < NW; w++) for (let i = 0; i < PW; i++) quad([0, 0, 0, -1 - w], [i / (PW - 1), rs(), 0, 0]);
    const alta = CAL.v > 0 ? PH : 8; for (const [x, y, z, s, um] of cols) for (let i = 0; i < alta; i++) quad([x, y, z, um], [i / alta, rs(), s, rs() < .7 ? 1 : 0]);
    const g = new T.BufferGeometry(); atr(g, 'position', P, 3); atr(g, 'aC', AC, 4); atr(g, 'aS', AS, 4); g.setIndex(I); return malla(g, M, 2);
  }
  let wi = 0; const surtidor = (x, y, z, alto, col) => { const U = B.mat.humo.uniforms; wi = (wi + 1) % NW; U.W.value[wi].set(x, y, z, B.t); _cb.setHex(col); U.Wc.value[wi].set(_cb.r, _cb.g, _cb.b, alto); };
  const _cb = new T.Color();

  /* ---------------- brillos: lista viva que se vuelca entera cada cuadro (nunca más de NL) */
  const NL = 96;
  function hacerBrillos(M) {
    const g = new T.BufferGeometry(), I = []; for (let i = 0; i < NL; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    for (const [n, k] of [['position', 3], ['ax', 3], ['d', 4], ['c', 4], ['op', 1]]) { const a = new T.BufferAttribute(new Float32Array(NL * 4 * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); } g.setIndex(I); g.setDrawRange(0, 0); return malla(g, M, 3);
  }
  let nq = 0;
  function quad(x, y, z, ax, ay, az, w, tipo, r, g_, b, a, op) {
    if (nq >= NL || a <= .004) return; const G = B.bri.geometry.attributes, P = G.position.array, X = G.ax.array, D = G.d.array, C = G.c.array, O = G.op.array;
    for (let k = 0; k < 4; k++) { const v = nq * 4 + k; P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; X[v * 3] = ax; X[v * 3 + 1] = ay; X[v * 3 + 2] = az; D[v * 4] = k === 1 || k === 2 ? 1 : -1; D[v * 4 + 1] = k > 1 ? 1 : -1; D[v * 4 + 2] = w; D[v * 4 + 3] = tipo; C[v * 4] = r; C[v * 4 + 1] = g_; C[v * 4 + 2] = b; C[v * 4 + 3] = a; O[v] = op; } nq++;
  }

  /* ---------------- sucesos */
  const rumbo = (a, d, y) => [CAM.position.x + Math.sin(a) * d, y, CAM.position.z - Math.cos(a) * d];
  const suena = (nombres, x, z, v, lp, extra, r) => { if (typeof MEZCLA === 'undefined' || !MEZCLA.k) return; const dx = x - CAM.position.x, dz = z - CAM.position.z, d = hyp(dx, dz); SON.dir(SON.una(nombres, nombres[0]), Math.atan2(dx, -dz), v * MEZCLA.k, lp, Math.min(3.2, d / 340) + (extra || 0), r || ra(.82, 1.05)); };
  const luz = (L) => { if (B.L.length < 70) B.L.push(L); };
  /* un fogonazo de cañón: el núcleo en el horizonte y el resplandor en el vientre de las nubes */
  function fogonazo(x, y, z, k, tarde) { luz({ q: 'f', x, y, z, w: 7 * k, t: -(tarde || 0), T: .22, r: 1, g: .82, b: .5, a: 1 }); luz({ q: 'f', x, y: y + 5 * k, z, w: 34 * k, t: -(tarde || 0), T: .42, r: 1, g: .55, b: .24, a: .5 }); }
  function artilleria(rm) {
    const a = rm + ra(-1.1, 1.1), d = ra(430, 640), n = 1 + (R() * 3 | 0); let t = 0;
    for (let i = 0; i < n; i++) { const [x, , z] = rumbo(a + i * ra(.02, .09), d, 0), y = ra(14, 34); fogonazo(x, y, z, ra(.8, 1.5), t); luz({ q: 'f', x, y: d * ra(.16, .3), z, w: ra(75, 140), t: -t, T: .5, r: 1, g: .7, b: .45, a: ra(.2, .36) }); suena(['art_lejos1', 'art_lejos2', 'art_lejos3'], x, z, ra(.12, .26), B.lp * .5, t); t += ra(.18, .7); }
  }
  function naval(F) {
    const b = elige(B.barcos), n = 1 + (R() * 3 | 0); let t = 0;
    for (let i = 0; i < n; i++) { const x = b[0] + ra(-22, 22), z = b[1]; fogonazo(x, 8, z - 3, ra(1.1, 1.8), t); luz({ q: 'f', x, y: ra(30, 60), z, w: 80, t: -t, T: .4, r: 1, g: .6, b: .3, a: .2 }); suena(['naval', 'naval_b', 'naval_c', 'naval_d', 'naval_e'], x, z, .2 * F.nav, 900, t, ra(.8, 1)); t += ra(.25, .65); }
    /* les contestan desde la costa: surtidores alrededor de los barcos, los de cerca y los de lejos */
    const m = 1 + (R() * 3 | 0), o = BARCOS.length && R() < .65 ? elige(BARCOS) : null, cx = o ? o.x : b[0], cz = o ? o.z : b[1] - 40;
    for (let i = 0; i < m; i++) B.cola.push([B.t + ra(1.4, 3.6), () => { let x = cx + ra(-48, 48), z = cz + ra(-46, 30); if (hyp(x - JUG.x, z - JUG.z) < 55 || z < 45) return; surtidor(x, -.5, z, ra(13, 27), 0xdfe6e8); luz({ q: 'f', x, y: 2, z, w: 5, t: 0, T: .12, r: 1, g: .8, b: .5, a: .7 }); if (R() < .5) suena(['exl1', 'exl3'], x, z, .2, 1200); }]);
  }
  function trazantes(rm) {
    const a = rm + ra(-1.4, 1.4), d = ra(190, 380), [x, , z] = rumbo(a, d, 0), lado = R() < .5 ? 1 : -1, sube = ra(.12, .75), tx = Math.cos(a) * lado, tz = Math.sin(a) * lado, k = Math.sqrt(1 - sube * sube), col = R() < .6 ? [1, .72, .3] : [1, .36, .2], n = 4 + (R() * (CAL.v > 0 ? 7 : 3) | 0);
    for (let i = 0; i < n; i++) luz({ q: 't', x, y: ra(9, 14), z, vx: tx * k * 210 + ra(-6, 6), vy: sube * 210 + ra(-6, 6), vz: tz * k * 210 + ra(-6, 6), t: -i * .11, T: ra(.8, 1.3), r: col[0], g: col[1], b: col[2] });
    suena(['mg_lejos', 'mg_lejos_wf', 'fusil_lejos1'], x, z, ra(.07, .14), B.lp);
    /* y a veces del otro lado contestan */ if (R() < .4) B.cola.push([B.t + ra(.8, 1.8), () => { const [x2, , z2] = rumbo(a + ra(.3, .8) * lado, d * ra(.8, 1.2), 0); for (let i = 0; i < 4; i++) luz({ q: 't', x: x2, y: 10, z: z2, vx: -tx * k * 190, vy: sube * 150, vz: -tz * k * 190, t: -i * .14, T: 1, r: .7, g: 1, b: .55 }); suena(['fusil_lejos2', 'fusil_lejos1'], x2, z2, .08, B.lp * .7); }]);
  }
  function bengala(rm) { const [x, , z] = rumbo(rm + ra(-.9, .9), ra(170, 300), 0), rojo = R() < .5; luz({ q: 'b', x, y: 18, z, vy: ra(62, 82), t: 0, T: ra(12, 16), r: 1, g: rojo ? .22 : .9, b: rojo ? .14 : .7 }); suena(['fusil_lejos2'], x, z, .06, 1400); }
  /* un proyectil da en una de las casas del horizonte; a veces se lleva los pisos de arriba */
  function golpe() {
    if (!B.ed.length) return; const e = elige(B.ed), cae = !e.k && !e.v && R() < .75, cx = CAM.position.x - e.x, cz = CAM.position.z - e.z, D = hyp(cx, cz) || 1, fx = e.x + cx / D * 7 + ra(-.3, .3) * e.w, fz = e.z + cz / D * 7, y = cae ? e.corte : ra(e.h * .5, e.h);
    luz({ q: 'f', x: fx, y: y + 1, z: fz, w: 12, t: 0, T: .3, r: 1, g: .66, b: .3, a: 1 }); surtidor(fx, y - 3, fz, -12, 0x5a5048); suena(['exl1', 'exl2', 'exl3'], e.x, e.z, .3, 1400);
    if (cae) { B.cola.push([B.t + .3, () => { e.v = 1; surtidor(fx, e.corte - 6, fz, -26, 0x8a7e70); suena(['d_derrumbe'], e.x, e.z, .5, 2200); }]); B.cola.push([B.t + 1.6, () => surtidor(fx + ra(-6, 6), Math.max(5, e.corte * .7), fz, -18, 0x776e64)]); }
  }

  /* ---------------- cada mapa: dónde va cada cosa. Las posiciones son del decorado, fuera de donde se anda */
  const humos = (L) => L.map(([x, y, z, s], i) => [x, y, z, s, .08 + (i * 7 % L.length) / L.length * .82]);
  const MAPAS = {
    playa: (O) => {
      B.barcos = [[-250, 520], [-105, 600], [40, 545], [180, 640], [300, 500]]; for (const [x, z] of B.barcos) barcoLejano(O, x, z, rsa(52, 78));
      const R_ = [[-150, 4.62, -55.5, -80, -55.5, 'motor', 16], [150, 4.62, -61, 80, -61, 'tropa', 30]];
      return { R_, humo: humos([[-110, 14, -150, 5], [60, 14, -175, 6], [165, 12, -110, 6], [-200, 12, -130, 7], [20, 14, -260, 8], [-60, 14, -230, 7], [230, 12, -230, 8], [110, 14, -130, 4.5], [-280, 10, -60, 8]]), rm: 0 };
    },
    ciudad: (O) => {
      for (const k of [-1, 1]) {
        O.caja(k * 83, -.5, -23, 34, .44, 306, 0x6e6a62, { n: .8 });
        for (const z of BOCAS) { for (let i = -5; i <= 5; i++) { O.caja(k * 66.5 + rsa(-.08, .08), 0, z + i * 1.12, .7, .36, 1.08, 0x8a7a58, { n: .5, ry: rsa(-.1, .1) }); if (i % 2 === 0) O.caja(k * 66.5, .34, z + i * 1.12 + .5, .6, .32, 1.0, 0x7c6e50, { n: .5, ry: rsa(-.15, .15) }); } }
      }
      const R_ = [[84, 0, -172, 84, 126, 'tropa', 58], [-84, 0, 126, -84, -172, 'refu', 62], [90, 0, 126, 90, -172, 'refu', 26], [-90, 0, -172, -90, 126, 'motor', 24]];
      return { R_, humo: humos([[-40, 14, -215, 6], [150, 14, -110, 7], [-160, 12, -40, 7], [70, 14, -265, 8], [140, 12, 110, 7], [-130, 14, 140, 6], [30, 14, 205, 8], [-150, 12, -225, 9], [170, 14, 10, 6], [-190, 14, 60, 8]]), rm: 0 };
    },
    puente: (O) => {
      /* el pueblo que arde del otro lado, con su iglesia (acá no hay horizonte edificado: es campo) */ const L = MUN.g.userData.hz = []; for (let x = -190; x < 200; x += rsa(9, 17)) { const z = -318 + rsa(-35, 35), h = rsa(7, 14), w = rsa(8, 14); O.caja(x, -4, z, w, h + 4, 9, elige([0x9a8c7a, 0x8e8272, 0xaa9c88], rs)); O.caja(x, h - .3, z, w + .4, 1.6, 8, 0x74503e); L.push({ x, z, w, h, ry: 0 }); }
      O.caja(-40, -4, -305, 8, 34, 8, 0xb0a48e); O.pon(gK, -40, 35, -305, 10, 10, 10, 0x5a4a40); L.push({ x: -40, z: -305, w: 8, h: 30, ry: 0 });
      const R_ = [[-86, 0, 225, -86, 24, 'jinetes', 34, 1], [88, 0, 24, 88, 225, 'refu', 44, 1], [-96, 0, -28, -96, -215, 'tropa', 40, 1], [84, 0, -215, 84, -28, 'motor', 18, 1]]; R_.campo = 1;
      return { R_, humo: humos([[-70, 6, -325, 7], [55, 8, -340, 8], [150, 6, -300, 6], [-180, 8, -310, 8], [-10, 8, -360, 9], [250, 6, -150, 7], [-260, 6, -90, 7], [110, 6, -380, 10]]), rm: 0 };
    },
    paysandu: () => {
      const R_ = [[-92, 0, -300, -92, -640, 'refu', 44, 1], [92, 0, -640, 92, -310, 'refu', 30, 1], [-70, 0, 520, -70, 380, 'jinetes', 24, 1], [74, 0, 516, 74, 380, 'tropa', 34, 1]]; R_.campo = 1;
      return { R_, humo: humos([[-150, 2, -420, 7], [170, 2, -470, 8], [60, 2, -720, 9], [-90, 2, -760, 8], [260, 0, -330, 6], [-280, 0, -360, 7]]), rm: 0 };
    },
    plaza: (O) => {
      O.caja(0, -.5, 116, 190, .44, 24, 0x6e6a62, { n: .8 });
      const R_ = [[-92, 0, 115, 92, 115, 'refu', 60], [92, 0, 121, -92, 121, 'tropa', 40]];
      return { R_, humo: humos([[-60, 16, -135, 6], [55, 16, -150, 7], [-140, 14, -60, 7], [130, 14, -90, 6], [-20, 16, -220, 8], [150, 14, 120, 8], [-160, 14, 110, 7], [0, 14, 230, 9], [95, 16, -40, 4]]), rm: 0 };
    }
  };
  function arma() {
    B.g = MUN.g; B.plan = actual(); B.L.length = B.cola.length = 0; B.t = 0; B.truena = 0; if (!B.plan) return;
    B.mat = B.mat || materiales(); semilla(1938 + JUEGO.cap); const F = fase(), O = Lejos(), D = MAPAS[B.plan.mapa](O);
    B.cols = D.humo; B.rm = D.rm; B.obra = O.cierra(B.mat.obra); B.ed = blancos(MUN.g.userData.hz || []); B.humo = hacerHumo(B.mat.humo, D.humo); B.gente = columnas(B.mat.gente, D.R_); B.bri = hacerBrillos(B.mat.luz);
    for (const v of B.mat.humo.uniforms.W.value) v.set(0, -999, 0, -99);
    B.G = F.G; B.fase = JUEGO.fase; B.calma = 0; B.K = .6; B.mira = 0; B.truena = 1; B.sig = { art: ra(.3, .8), nav: .4, tz: ra(.5, 1), beng: .5, cae: ra(.6, 1.2) }; B.lp = 2200;
  }

  /* ---------------- un cuadro */
  function paso(dt) {
    if (MUN.g !== B.g) { if (B.listo !== MUN.g || !JUEGO.on) { B.truena = 0; return; } arma(); }
    if (!B.plan || !JUEGO.on) return; B.t += dt; const F = fase(), M = B.mat;
    const cine = JUG.st === 'cine' || !!CINE.esc || !!JUEGO.muerto;
    /* cómo viene la pelea: cada medio segundo se cuenta cuántos enemigos quedan cerca */
    if ((B.mira -= dt) < 0) { B.mira = .5; let n = 0; for (const e of ENT) if (!e.muerto && !e.fuera && e.lej < 80 && enemigo(e.b, JUG.b)) n++; B.pres = .65 + .6 * Math.min(1, n / 9); }
    if (JUEGO.fase !== B.fase) { B.fase = JUEGO.fase; B.calma = 8; /* objetivo cumplido: la batalla afloja un momento */ }
    B.calma = Math.max(0, B.calma - dt); const quiere = cine ? 0 : (B.pres || .65) * (B.calma > 0 ? .3 : 1) * (RELOJ < VOZ.hasta ? .6 : 1);
    B.K += (quiere - B.K) * Math.min(1, dt * (quiere < B.K ? 1.6 : .35)); const K = cine ? 0 : B.K * (CAL.v > 0 ? 1 : .65);
    /* el incendio crece solo, despacio, y nunca salta */ const g1 = Math.min(1, F.G + Math.min(.1, B.t / 1500)); B.G += cl(g1 - B.G, -dt * .012, dt * .012);
    const S = B.sig, toca = (k, v, a, b) => { if (!v || (S[k] -= dt * v * K) > 0) return false; S[k] = ra(a, b); return true; };
    if (toca('art', F.art, 2, 4.5)) artilleria(B.rm);
    if (B.barcos && B.plan.mapa === 'playa' && toca('nav', F.nav, 1.4, 3)) naval(F);
    if (toca('tz', F.tz, 1.6, 4)) trazantes(B.rm);
    if (toca('beng', F.beng, 8, 15)) bengala(B.rm);
    if (toca('cae', F.cae, 9, 18)) golpe();
    for (let i = B.cola.length - 1; i >= 0; i--) if (B.t >= B.cola[i][0]) { const f = B.cola[i][1]; B.cola.splice(i, 1); if (!cine) f(); }
    for (const e of B.ed) if (e.v) { e.k = Math.min(1, e.k + dt * (.12 + e.k * .7)); hunde(e); if (e.k >= 1) e.v = 0; }
    brillos(dt, F, cine);
    /* niebla y sol del momento */ const f = ESC.fog; if (f) for (const q of [M.humo, M.gente, M.obra]) { q.uniforms.fc.value.copy(f.color); q.uniforms.F.value.set(f.near, f.far); }
    const O = M.obra.uniforms; O.sd.value.copy(CIELO.material.uniforms.d.value); O.sc.value.copy(SOL.color).multiplyScalar(SOL.intensity * .5); O.ac.value.copy(CIE.color).multiplyScalar(CIE.intensity * .8);
    M.humo.uniforms.t.value = M.gente.uniforms.t.value = B.t; M.humo.uniforms.G.value = B.G; M.humo.uniforms.V.value.set(CLIMA.vx, CLIMA.vz);
    B.gente.geometry.setDrawRange(0, CAL.v > 0 ? Infinity : B.gente.mitad);
  }
  function brillos(dt, F, cine) {
    const U = B.mat.luz.uniforms; U.m.value += cl((cine ? 0 : 1) - U.m.value, -dt * 2.5, dt * .8); nq = 0;
    /* incendios al pie de las columnas que ya prendieron */
    for (let i = 0; i < B.cols.length; i++) { const [x, y, z, s, um] = B.cols[i], k = cl((B.G - um) * 7, 0, 1); if (!k || CAL.v === 0 && i % 2) continue; const p = .75 + .25 * Math.sin(B.t * 7.3 + i * 2) * Math.sin(B.t * 3.1 + i); quad(x, y - 1, z, 0, 0, 0, s * (1.3 + p * .5), 0, 1, .42, .1, .55 * k * p, .1); quad(x, y + s * .6, z, 0, 0, 0, s * 4.5, 0, 1, .36, .1, .13 * k * p, 0); }
    for (let i = B.L.length - 1; i >= 0; i--) {
      const L = B.L[i]; L.t += dt; if (L.t >= L.T) { B.L.splice(i, 1); continue; } if (L.t < 0) continue; const k = L.t / L.T;
      if (L.q === 'f') { const p = (1 - k) * (k < .18 ? 1 : k < .3 ? .35 : .9); quad(L.x, L.y, L.z, 0, 0, 0, L.w * (.8 + k * .35), 0, L.r, L.g, L.b, L.a * p, 0); }
      else if (L.q === 't') { L.vy -= 22 * dt; L.x += L.vx * dt; L.y += L.vy * dt; L.z += L.vz * dt; const e = Math.min(L.t, .06), d = hyp(L.x - CAM.position.x, L.z - CAM.position.z); quad(L.x - L.vx * e, L.y - L.vy * e, L.z - L.vz * e, L.vx * e, L.vy * e, L.vz * e, .12 + d * .0013, 2, L.r, L.g, L.b, Math.min(1, (1 - k) * 3), .35); }
      else { /* bengala: sube rápido, se abre y baja colgada, derivando con el viento */ L.vy += (-1.6 - L.vy) * Math.min(1, dt * 1.1); L.y += L.vy * dt; L.x += CLIMA.vx * .7 * dt; L.z += CLIMA.vz * .7 * dt; const p = .8 + .2 * Math.sin(L.t * 23) * Math.sin(L.t * 7), a = Math.min(1, (L.T - L.t) * .5) * p; quad(L.x, L.y, L.z, 0, 0, 0, 3.4, 0, L.r, L.g, L.b, a, .85); quad(L.x, L.y, L.z, 0, 0, 0, 17, 0, L.r, L.g * .8, L.b * .8, .5 * a, .3); quad(L.x, L.y - 1, L.z, -CLIMA.vx * .8, Math.max(2, Math.min(14, L.t * 5)), -CLIMA.vz * .8, .9, 2, .85, .8, .78, .2 * a, .8); }
    }
    const g = B.bri.geometry; g.setDrawRange(0, nq * 6); B.bri.visible = nq > 0; if (nq) for (const n of ['position', 'ax', 'd', 'c', 'op']) { const a = g.attributes[n]; a.updateRange.offset = 0; a.updateRange.count = nq * 4 * a.itemSize; a.needsUpdate = true; }
  }
  B.paso = paso; B.golpe = golpe;   /* golpe: un impacto en el horizonte, a pedido (guion o pruebas) */
  /* se arma en el primer cuadro después de que el mapa quedó hecho (todavía en negro) */
  { const n0 = hacerNav; hacerNav = function (p) { const r = n0(p); B.listo = MUN.g; if (JUEGO.on) arma(); return r; }; }
  { const p0 = pasoAvi; pasoAvi = function (dt) { p0(dt); batPaso(dt); }; }
  return B;
})();
function batPaso(dt) { BATALLA.paso(dt); }
