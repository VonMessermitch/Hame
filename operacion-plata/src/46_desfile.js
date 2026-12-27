/* ================================================================== DESFILE
   Recursos de ceremonial, para cualquier misión o cinemática. Acá, el paso.
   De dónde sale cada medida:
   · cadencia 120 por minuto y paso de 75 cm: aire de marcha del Ejército Argentino hasta 1949 (Instituto J. M. de Rosas de San Martín, que cita la norma);
     los discos de época de «San Lorenzo» e «Ituzaingó» que usamos miden 122
   · braceo a la altura del hombro: reglamento de Orden Cerrado RFP-70-02 (2018)
   · pierna estirada a unos 45° al pasar frente a las autoridades: el medio paso de ganso que conserva la infantería del Colegio Militar
   No apareció el reglamento de infantería de los años 30: la forma exacta de 1938 es una reconstrucción.
     redoblado  marcha general: pierna estirada adelante y baja, talón marcado, braceo al hombro
     parada     frente al palco: pierna a 45° con la punta estirada, pausa arriba y planta entera
     Bracea sólo la derecha. La izquierda va fija a la cintura con el puño cerrado; con fusil, ese puño toma la culata.
     DESFILE.alHombro(e)   fusil Mauser 98 (la familia del modelo argentino 1909) sobre el hombro izquierdo, la culata en la palma
     *_arma     lo mismo con el fusil al hombro */
const DESFILE = { cadencia: 122, paso: .75, vel: .75 * 122 / 60, dedos: { g: .34, f: .22, i: .3, j: .2, t: -.1 } };   /* dedos: contra la curva floja que trae la malla, juntos y estirados */
{
  const NC = 48, LP0 = .83, S0 = DESFILE.paso / 2 / LP0;   /* medio paso, en largos de pierna */
  const sua = (a, b, k) => a + (b - a) * k * k * (3 - 2 * k), G = PI / 180;
  /* cuadros clave [momento, valor] con entrada y salida suaves */
  const cl_ = (K, s) => { let i = 0; while (i < K.length - 2 && s > K[i + 1][0]) i++; const a = K[i], b = K[i + 1]; return sua(a[1], b[1], cl((s - a[0]) / (b[0] - a[0]), 0, 1)); };
  const TIPO = {
    /* ang: pierna respecto de la plomada · r: cuánto está estirada · pie: + punta abajo */
    redoblado: { ang: [[0, -25], [.3, -4], [.68, 33], [.8, 33], [1, 26.9]], r: [[0, .985], [.3, .9], [.62, 1], [1, 1]], pie: [[0, 34], [.3, 14], [.62, -6], [.85, -16], [1, -14]], cae: 9, ade: 90, atr: -14, codo: 0, tor: 3 },
    parada: { ang: [[0, -25], [.24, -4], [.56, 50], [.78, 48], [1, 26.9]], r: [[0, .985], [.24, .92], [.5, 1], [1, 1]], pie: [[0, 36], [.3, 34], [.6, 38], [.8, 30], [1, -3]], cae: 5, ade: 90, atr: -14, codo: 0, tor: 2 }
  };
  const QE = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z || 0, 'YXZ')), RX = (a) => new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), a), AL = [new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), HP).invert(), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -HP).invert()];
  const cad = (f) => .947 - .046 * Math.cos(4 * PI * f);   /* baja en el doble apoyo, sube sobre la pierna firme */
  /* pierna en el momento f de su ciclo (0 = asienta el talón): [muslo, tibia, pie], giros en el plano de marcha */
  function pierna(t, f) {
    let y, z, pie; if (f < .5) { const s = f * 2; z = S0 * (1 - 2 * s); pie = s < .16 ? sua(t.pie[t.pie.length - 1][1], 0, s / .16) : s > .7 ? sua(0, 34, (s - .7) / .3) : 0; y = -cad(f) + .115 * Math.sin(Math.max(0, pie) * G); if (s > .7) z += .03 * (s - .7) / .3; }
    else { const s = (f - .5) * 2, a = cl_(t.ang, s) * G, r = cl_(t.r, s); z = Math.sin(a) * r; y = -Math.cos(a) * r; pie = cl_(t.pie, s); const y1 = -cad(f) + .115 * Math.sin(Math.max(0, pie) * G); if (s > .8) y = lerp(y, Math.max(y, y1), (s - .8) / .2); if (s < .2) { y = lerp(y1, y, s / .2); z = lerp(-S0 + .03, z, s / .2); } }
    const d = Math.min(.9995, hyp(y, z)), a = Math.atan2(z, -y), k = Math.acos(cl(d, 0, 1));   /* muslo y tibia iguales */ return [-(a + k), -(a - k), pie * G];
  }
  /* brazo: sale de apenas atrás del muslo y sube recto hasta el hombro, arriba con el pie contrario en tierra; se detiene un instante en cada punta */
  const brazo = (t, f, fijo) => { const c = Math.cos(2 * PI * f), u = sgn(c) * Math.pow(Math.abs(c), .72); return fijo ? 0 : lerp(t.atr, t.ade, (1 + u) / 2) * G; };
  function clip(n) {
    const arma = /_arma$/.test(n), t = TIPO[n.replace('_arma', '')], q = new Float32Array(NC * NB * 4), h = new Float32Array(NC * 3), E1 = new T.Quaternion();
    for (let j = 0; j < NC; j++) {
      const f = j / NC, O = Array.from({ length: NB }, () => new T.Quaternion()), giro = Math.cos(2 * PI * f) * t.tor * G * (arma ? .4 : .7), gol = Math.exp(-((f * 2 % 1) / .1)) * 1.1 * G;   /* el golpe del talón sube por la espalda */
      O[0] = QE(0, -giro * .8, 0); O[1] = QE(-.02, 0, 0); O[2] = QE(-.045 + gol, giro, 0); O[3] = QE(-.02, 0, 0); O[4] = QE(-.03 + gol, 0, 0);
      for (let i = 0; i < 2; i++) { const [a, b, p] = pierna(t, (f + i * .5) % 1), n0 = i ? 9 : 5; O[n0] = QE(a, i ? -.03 : .03, 0); O[n0 + 1] = QE(b, i ? -.03 : .03, 0); O[n0 + 2] = QE(p, i ? -.14 : .14, 0); O[n0 + 3] = QE(Math.min(p, .12), i ? -.14 : .14, 0); }
      for (let i = 0; i < 2; i++) { const sg = i ? -1 : 1, a = brazo(t, (f + (i ? 0 : .5)) % 1, !i), n0 = i ? 16 : 13, ab = sg * (.1 - .1 * Math.max(0, a)); O[n0] = QE(0, 0, 0); E1.copy(RX(-a)).multiply(QE(0, 0, ab)); O[n0 + 1] = E1.clone().multiply(AL[i]); O[n0 + 2] = E1.clone().multiply(RX(-t.codo * G * (a > 0 ? 1 : 1.8))).multiply(AL[i]); }
      for (let k = 0; k < NB; k++) { const o = j * NB * 4 + k * 4, a = o - NB * 4; let s = 1; if (j && q[a] * O[k].x + q[a + 1] * O[k].y + q[a + 2] * O[k].z + q[a + 3] * O[k].w < 0) s = -1; q[o] = O[k].x * s; q[o + 1] = O[k].y * s; q[o + 2] = O[k].z * s; q[o + 3] = O[k].w * s; }
    }
    const d = 120 / DESFILE.cadencia; return { d, v: 4 * S0 / d, n: NC, h, q };
  }
  for (const k of ['redoblado', 'parada']) for (const a of ['', '_arma']) MV['desfile_' + k + a] = clip(k + a);
  DESFILE.pasos = ['desfile_redoblado', 'desfile_redoblado_arma', 'desfile_parada', 'desfile_parada_arma']; DESFILE.clip = clip; DESFILE.tipo = TIPO;
  /* el brazo que bracea va por giros directos, no por el punto de la muñeca: codo trabado, mano y dedos en la línea del antebrazo. La palma sale mirando al muslo y gira
     mientras sube, hasta mirar al piso a la altura del hombro. El giro se reparte entre codo, antebrazo y muñeca para no estrangular el puño */
  const b0 = brazos, Bq = new T.Quaternion(), Ty = new T.Quaternion(), Ey = new T.Vector3(0, 1, 0), RE = /^desfile_(redoblado|parada)(_arma)?$/, W0 = nV(6), QM = new T.Quaternion(), Mb = new T.Matrix4();
  /* fusil al hombro, en metros desde el pecho del soldado. inc: inclinación sobre la horizontal · apoyo: punto del hombro donde descansa la madera ·
     zc, yc: qué punto del fusil descansa ahí (caja, por delante del guardamonte) · culata: centro de la cantonera en el modelo */
  DESFILE.hombro = { modelo: 'm_mau08', inc: 62, x: 0, apoyo: [.0, .085, -.01], zc: -.2, yc: -.026, culata: [0, -.036, .243], dedos: { g: .58, f: .62, i: .6, j: .62, t: .45 } };
  DESFILE.puno = { p: [.075, -.40, .165], dedos: { g: .92, f: .98, i: .95, j: .98, t: .4 } };   /* puño a la cintura: muñeca desde el hombro */
  DESFILE.alHombro = function (e, nombre) {
    const A = DESFILE.hombro, H = e.g.H, L = H.L.L; if (e.arma3) { e.sinArma = 1; e.arma3.visible = false; } if (e.alH) e.alH.o.parent && e.alH.o.parent.remove(e.alH.o);
    const o = modelo(nombre || A.modelo), k = 1 / KS, a = A.inc * G, d = new T.Vector3(0, Math.sin(a), -Math.cos(a)), y = new T.Vector3(0, Math.cos(a), Math.sin(a)); o.scale.setScalar(k); o.quaternion.setFromRotationMatrix(Mb.makeBasis(new T.Vector3(1, 0, 0), y, d.clone().negate()));
    const ap = new T.Vector3(L.cl.x + L.s.x + A.x + A.apoyo[0], L.cl.y + L.s.y + A.apoyo[1], L.cl.z + L.s.z + A.apoyo[2]); o.position.copy(ap).sub(new T.Vector3(0, A.yc * k, A.zc * k).applyQuaternion(o.quaternion)); H.ch.add(o);
    /* la palma mira a lo largo del caño y los dedos cierran por delante, sobre el talón de la culata */ const X = d.clone().negate(), Y = y.clone().negate(), Z = new T.Vector3().crossVectors(X, Y);
    e.alH = { o, ap, d, p: new T.Vector3(...A.culata).multiplyScalar(k).applyQuaternion(o.quaternion).add(o.position), q: new T.Quaternion().setFromRotationMatrix(Mb.makeBasis(X, Y, Z)) }; return o;
  };
  /* brazo izquierdo a un punto del pecho, con la mano en un giro dado; k: cuánto manda */
  function fija(e, o, muneca, q, D, k, fuera) {
    const Q = GQ, H = e.g.H, l = H.L.L, qc = Q.ch, c0 = W0[0].copy(l.cl).applyQuaternion(qc).add(o.C), S = W0[1].copy(l.s).applyQuaternion(qc).add(c0), X = W0[2].copy(muneca).applyQuaternion(qc).add(o.C), po = W0[3].set(fuera, -.25, -1).applyQuaternion(qc), M = QM.copy(qc).multiply(q);
    const a0 = W0.qa || (W0.qa = new T.Quaternion()), e0 = W0.qe || (W0.qe = new T.Quaternion()); Q.cL.slerp(qc, k); dosHuesos(S, X, l.lA, l.lB, po, a0, e0, 0);
    const tor = giroMano(Bq.copy(e0).invert().multiply(M), 1), tc = tor * .18; e0.multiply(Ty.setFromAxisAngle(Ey, tc)); Q.aL.slerp(a0, k); Q.eL.slerp(e0, k); Q.rL.slerp(Bq.copy(e0).multiply(Ty.setFromAxisAngle(Ey, tor * .77 - tc)), k); Q.mL.slerp(M, k); if (e.es) e.es.qL.copy(Q.mL);
    for (const d of 'gfij') { const z = H[d + 'L'].rotation; z.z = lerp(z.z, -D[d], k); } const t = H.tL.rotation; t.set(lerp(t.x, D.t * .5, k), 0, lerp(t.z, -D.t, k));
  }
  /* SABLE · DESFILE.sable(e) se lo pone en la mano derecha, al hombro; DESFILE.saluda(e, dura) hace el saludo en tres tiempos: empuñadura al mentón, abajo a la derecha, y de vuelta al hombro.
     Cada postura: dónde va el puño (del pecho), hacia dónde sale la hoja y hacia dónde apuntan los dedos */
  const POS = { hombro: [[-.235, -.4, .23], [.03, .98, -.2], [.05, .2, 1]], menton: [[-.05, .3, .24], [.02, 1, .06], [.8, -.1, .45]], lado: [[-.44, -.02, .3], [-.8, .42, .42], [.35, -.55, .3]], abajo: [[-.4, -.42, .2], [-.3, -.74, .6], [-.15, -.62, -.76]] }, qPos = (P) => { const Z = new T.Vector3(...P[1]).normalize(), F = new T.Vector3(...P[2]), Y = F.addScaledVector(Z, -F.dot(Z)).normalize().negate(), X = new T.Vector3().crossVectors(Y, Z); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)); };
  for (const k in POS) POS[k] = { p: new T.Vector3(...POS[k][0]), q: qPos(POS[k]) };
  /* los tres tiempos, en segundos: sube, aguanta, baja */ const TS = { sube: .5, alto: .45, baja: .55, vuelve: .8 };
  DESFILE.sable = function (e) { if (e.sabD) return e.sabD; const hoja = new T.Shape(); hoja.moveTo(0, -.013); hoja.lineTo(.78, -.009); hoja.quadraticCurveTo(.84, -.004, .86, .009); hoja.quadraticCurveTo(.82, .01, .78, .009); hoja.lineTo(0, .013); const gh = new T.ExtrudeGeometry(hoja, { depth: .004, bevelEnabled: false }); gh.translate(0, 0, -.002); gh.rotateY(-HP); const c = gh.attributes.position; for (let i = 0; i < c.count; i++) { const u = c.getZ(i) / .86; c.setY(i, c.getY(i) + .03 * u * u); } gh.computeVertexNormals();
    const g = new T.Group(), ac = new T.MeshStandardMaterial({ color: 0xc9ced2, roughness: .28, metalness: .85, envMap: ORI.env, envMapIntensity: 1 }), la = new T.MeshStandardMaterial({ color: 0xb8954a, roughness: .4, metalness: .7, envMap: ORI.env, envMapIntensity: .8 }), ne = new T.MeshStandardMaterial({ color: 0x15120f, roughness: .7 }), a = (G_, m, x, y, z, rx) => { const w = new T.Mesh(G_, m); w.position.set(x, y, z); w.rotation.x = rx || 0; w.castShadow = true; w._lz = 1; g.add(w); };
    a(gh, ac, 0, 0, .075); a(new T.CylinderGeometry(.0135, .0125, .125, 10), ne, 0, 0, .003, HP); a(new T.CylinderGeometry(.03, .024, .012, 16), la, 0, 0, .07, HP); a(new T.SphereGeometry(.0165, 10, 8), la, 0, 0, -.064); /* guarda: aro que cubre los nudillos */ a(new T.TorusGeometry(.066, .0045, 6, 18, PI).rotateY(HP).rotateX(-HP), la, 0, -.004, .003);
    g.position.copy(PALM3.R); e.g.H.mR.add(g); return e.sabD = { g, t: 9, d: 0, p: POS.hombro.p.clone(), q: POS.hombro.q.clone() }; };
  DESFILE.saluda = function (e, dura) { const s = DESFILE.sable(e); s.t = 0; s.d = dura || 5; };
  const _sp = new T.Vector3(), _sq = new T.Quaternion(), QS0 = new T.Quaternion(), QS1 = new T.Quaternion(), va = (s, a, b, k) => { k = k * k * (3 - 2 * k); s.p.lerpVectors(POS[a].p, POS[b].p, k); s.q.copy(POS[a].q).slerp(POS[b].q, k); };
  /* de una postura a otra pasando por el costado: la hoja no cruza el cuello del caballo */ const por = (s, a, b, k) => { k = k * k * (3 - 2 * k); const A_ = POS[a], B_ = POS[b], L_ = POS.lado, w = k * 2; if (w < 1) { s.p.lerpVectors(A_.p, L_.p, w); s.q.copy(A_.q).slerp(L_.q, w); } else { s.p.lerpVectors(L_.p, B_.p, w - 1); s.q.copy(L_.q).slerp(B_.q, w - 1); } };
  function blande(e, o, dt) { const s = e.sabD, Q = GQ, H = e.g.H, l = H.L.R; s.t += dt; let t = s.t; const fin = TS.sube + TS.alto + TS.baja + s.d;
    if (t < TS.sube) va(s, 'hombro', 'menton', t / TS.sube); else if ((t -= TS.sube) < TS.alto) va(s, 'menton', 'menton', 0); else if ((t -= TS.alto) < TS.baja) { const u = t / TS.baja; por(s, 'menton', 'abajo', u); } else if (s.t < fin) va(s, 'abajo', 'abajo', 0); else if (s.t < fin + TS.vuelve) por(s, 'abajo', 'hombro', (s.t - fin) / TS.vuelve); else va(s, 'hombro', 'hombro', 0);
    /* del pecho, pero derecho: el sable no cabecea con el cuerpo */ const qc = Q.ch, M = _sq.copy(qc).multiply(s.q), c0 = W0[0].copy(l.cl).applyQuaternion(qc).add(o.C), S = W0[1].copy(l.s).applyQuaternion(qc).add(c0), X = _sp.copy(s.p).applyQuaternion(qc).add(o.C).sub(W0[2].copy(PALM3.R).applyQuaternion(M)), po = W0[3].set(-.45, -.8, -.7).applyQuaternion(qc);
    Q.cR.copy(qc); dosHuesos(S, X, l.lA, l.lB, po, QS0, QS1, 0); const tor = giroMano(Bq.copy(QS1).invert().multiply(M), 0), tc = tor * .18; Q.aR.copy(QS0); QS1.multiply(Ty.setFromAxisAngle(Ey, tc)); Q.eR.copy(QS1); Q.rR.copy(QS1).multiply(Ty.setFromAxisAngle(Ey, tor * .77 - tc)); Q.mR.copy(M); if (e.es) e.es.qR.copy(M);
    for (const d of 'gfij') { const r = H[d + 'R'].rotation; r.z = 1.25; } H.tR.rotation.set(.22, 0, .45); }
  const pal = new T.Vector3(), QP = QE(-1.15, -.1, .12);
  brazos = function (e, dt, o) {
    b0(e, dt, o); const m = e.paso && o.mv > .3 && RE.exec(e.paso), es = e.modo === 'escena' ? e.es : null; if (e.alH) fija(e, o, pal.copy(PALM3.L).applyQuaternion(e.alH.q).negate().add(e.alH.p), e.alH.q, DESFILE.hombro.dedos, 1, .32);
    if (e.sabD) blande(e, o, dt);
    if (!m || e.arma3 && !e.sinArma && !e.colgada) return; const t = TIPO[m[1]], Q = GQ, H = e.g.H, kv = cl(o.mv, 0, 1);
    if (!e.alH && !(es && es.l > 0)) { const l = H.L.L, P = DESFILE.puno.p; fija(e, o, pal.copy(l.cl).add(l.s).add(W0[4].set(P[0], P[1], P[2])), QP, DESFILE.puno.dedos, kv, .22); }
    if (es && es.r > 0 || e.sabD) return; const a = lerp(0, brazo(t, e.fase % 1), o.mv), k = cl((a - 18 * G) / (62 * G), 0, 1), fi = HP * k * k * (3 - 2 * k), y = (q, b, w) => q.copy(b).multiply(Ty.setFromAxisAngle(Ey, w));
    Bq.copy(QE(-a, 0, 0)).multiply(QE(0, 0, -lerp(.13, .0, cl(a / HP, 0, 1)))); Q.aR.copy(Bq); y(Q.eR, Bq, fi * .2); y(Q.rR, Bq, fi * .75); y(Q.mR, Bq, fi); if (es) es.qR.copy(Q.mR);
    for (const d of 'gfij') H[d + 'R'].rotation.z = -DESFILE.dedos[d]; H.tR.rotation.set(DESFILE.dedos.t, 0, -.1);
  };
}
/* ------------------------------------------------------------------ civiles de 1938 (modelos/civil_*.glb y civiles_1938.glb, de tools/civiles.mjs)
   Son figuras paradas. El movimiento lo pone el sombreador: respiran, cambian el peso de pierna y siguen con la cabeza lo que pasa por la calle, cada uno a su tiempo.
     DESFILE.civil('sobretodo', x, y, z, yaw, { w, h, tono, sombrero, corte })   uno solo. corte: '' entero, '_m' medio, '_l' lejos
     DESFILE.gentio([[nombre, x, y, z, yaw, { w, h, tono }], ...], corte)        muchos, en una llamada de dibujo por persona distinta
   Antes hay que pedir los modelos: pideOri(DESFILE.pideCiviles('_m')) o sumarlos a PIDE */
DESFILE.hombres = ['senor_baston', 'abuelo_baston', 'barba_traje', 'canoso_azul', 'sobretodo', 'joven_camel', 'joven_marino', 'gorra_tweed']; DESFILE.mujeres = ['senora_pollera', 'abuela', 'senora_gris', 'maestra'];
DESFILE.pideCiviles = (c) => [...DESFILE.hombres, ...DESFILE.mujeres].map((n) => 'h_' + n + (c || '')).filter((n) => ORI_T[n]);
DESFILE.hay = (n) => !!(CAB['h_' + n] && CAB['h_' + n].ori);
{
  const U = { cvT: { value: 0 }, cvMira: { value: new T.Vector4(0, 1.6, 0, 0) } }, V = {}; DESFILE.mira = U.cvMira.value;   /* x y z de lo que miran; w = cuánto caso le hacen (0 a 1) */
  const viva = (id, cu) => { if (V[id]) return V[id]; const a = MAT[id], m = V[id] = a.clone(), f0 = a.onBeforeCompile; m._o = 1; m.envMap = a.envMap; if (a.defines) m.defines = Object.assign({}, a.defines); const F = (v) => v.toFixed(3);
    m.onBeforeCompile = function (s, r) { f0 && f0.call(this, s, r); Object.assign(s.uniforms, LUZ.U, U);
      s.vertexShader = 'uniform float cvT;uniform vec4 cvMira;\nvec4 cvG;' + `
void cvGiros(){
  mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
  M=modelMatrix*instanceMatrix;
  #endif
  vec3 o=M[3].xyz;float f=fract(sin(dot(o.xz,vec2(12.98,78.23)))*43758.5)*6.283;
  vec2 d=cvMira.xz-o.xz;vec3 fr=normalize(vec3(M[2].x,0.,M[2].z));float an=atan(d.x*fr.z-d.y*fr.x,d.x*fr.x+d.y*fr.z);
  float pro=sin(cvT*.23+f)*.55+sin(cvT*.61+f*2.3)*.18;pro=pro*pro*pro*2.2;
  cvG.x=mix(pro*.5,clamp(an,-1.05,1.05)+pro*.16,cvMira.w*smoothstep(26.,16.,length(d)));   /* cabeza */
  cvG.y=sin(cvT*.37+f)*.03+cvG.x*.13;                              /* torso */
  cvG.z=sin(cvT*.29+f*1.7)*.016;                                   /* peso de una pierna a la otra */
  cvG.w=sin(cvT*1.35+f)*.0035;                                     /* respiración */
}
vec3 cvVida(vec3 p,float n){
  float t=smoothstep(.55,1.35,p.y),c=smoothstep(${F(cu[0] - .03)},${F(cu[0] + .045)},p.y),a=cvG.y*t+(cvG.x-cvG.y)*c;
  vec2 e=vec2(${F(cu[3] || 0)},${F(cu[1])})*c;float s=sin(a),k=cos(a);vec2 q=p.xz-e*n;p.xz=vec2(q.x*k+q.y*s,q.y*k-q.x*s)+e*n;
  p.x+=n*cvG.z*smoothstep(.05,1.,p.y);p.y+=n*cvG.w*smoothstep(1.,1.4,p.y);p.z+=n*cvG.w*1.6*smoothstep(1.,1.25,p.y)*(1.-c);return p;
}
` + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\ncvGiros();{float t=smoothstep(.55,1.35,position.y),c=smoothstep(' + F(cu[0] - .03) + ',' + F(cu[0] + .045) + ',position.y),a=cvG.y*t+(cvG.x-cvG.y)*c,s=sin(a),k=cos(a);objectNormal.xz=vec2(objectNormal.x*k+objectNormal.z*s,objectNormal.z*k-objectNormal.x*s);}').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=cvVida(transformed,1.);'); };
    m.customProgramCacheKey = () => 'civ38' + id; return m; };
  const son = new T.CylinderGeometry(.1155, .1165, .03, 22, 1, true), SB = {}, galera = (c) => SB[c] || (SB[c] = unir([[new T.LatheGeometry([[0, .322], [.045, .33], [.082, .322], [.102, .285], [.112, .212], [.114, .2]].map((p) => new T.Vector2(...p)), 22), c, 0, 0, 0, 0, 0, 0, 1, 1, 1.18], [new T.LatheGeometry([[.1, .2], [.15, .197], [.182, .206], [.188, .214]].map((p) => new T.Vector2(...p)), 26), c, 0, 0, 0, 0, 0, 0, 1, 1, 1.16], [son, 0x15120f, 0, .218, 0, 0, 0, 0, 1, 1, 1.18]]));
  DESFILE.fieltro = galera;   /* sombrero de fieltro de ala corta; origen en la base del cráneo */
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _e = new T.Vector3(), _c = new T.Color(), pasa = () => { if (MUN._cv38 !== MUN.g) { MUN._cv38 = MUN.g; MUN.anim.push((t) => { U.cvT.value = t; }); } };
  DESFILE.luz = .72;   /* las texturas vienen claras para esta luz */
  /* de cerca va el corte pedido; una manzana a más de DESFILE.lejos metros pasa sola al liviano, que también es el que hace la sombra */
  DESFILE.lejos = 17; const NADA = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  DESFILE.gentio = function (L, corte, sinSombra) {
    const doble = corte !== '_l' && L.length && L.every((q) => CAB['h_' + q[0] + '_l'] && CAB['h_' + q[0] + '_l'].ori); if (!doble) return tanda(L, corte, sinSombra);
    const A = tanda(L, corte, 1), B = tanda(L, '_l', sinSombra), mb = B.map((w) => w.material), c = new T.Vector3(), ve = () => { for (let i = 0; i < A.length; i++) { const e = A[i].geometry.boundingSphere, l = c.copy(e.center).distanceTo(CAM.position) - e.radius > DESFILE.lejos; A[i].visible = !l; B[i].material = l ? mb[i] : NADA; } }; ve(); MUN.anim.push(ve); return A;
  };
  const tanda = function (L, corte, sinSombra) { pasa(); const G = {}; for (const q of L) { const k = q[0] + '|' + Math.floor(q[1] / 14) + '|' + Math.floor(q[3] / 14); (G[k] = G[k] || []).push(q); }   /* por manzanas de 14 m: lo que la cámara no ve no se dibuja */
    const R_ = []; for (const gk in G) { const H = G[gk], n = H[0][0], k = 'h_' + n + (corte || ''), M = CAB[k]; if (!M || !M.ori) continue; const cx = H.reduce((a, q) => a + q[1], 0) / H.length, cz = H.reduce((a, q) => a + q[3], 0) / H.length, cy = H[0][2] + 1; let r = 0; for (const q of H) r = Math.max(r, hyp(q[1] - cx, q[3] - cz) + 1.6);
      for (const x of M.p[0].m) { const g = new T.BufferGeometry(); g.index = x.g.index; for (const a in x.g.attributes) g.attributes[a] = x.g.attributes[a]; g.boundingSphere = new T.Sphere(new T.Vector3(cx, cy, cz), r); g.boundingBox = x.g.boundingBox; const w = new T.InstancedMesh(g, viva(x.m, ORI_T[k].cu), H.length);
        H.forEach(([, a, b, c, yaw, o], i) => { const w_ = o && o.w || 1, h = o && o.h || 1; _m.compose(_p.set(a, b, c), _q.setFromAxisAngle(EJY, yaw), _e.set(w_, h, w_)); w.setMatrixAt(i, _m); w.setColorAt(i, _c.setHex(o && o.tono || 0xffffff).multiplyScalar(DESFILE.luz)); }); w.castShadow = !sinSombra; w.receiveShadow = true; w._lz = 1; MUN.g.add(w); R_.push(w); } } return R_; };
  DESFILE.civil = function (n, x, y, z, yaw, o) { return DESFILE.gentio([[n, x, y, z, yaw, o]], o && o.corte || '')[0]; };
}
