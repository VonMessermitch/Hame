/* CORREAJE ARGENTINO · cinto, tirantes, bandoleras y correa del cuello en cuero, y hebillas de bronce. La hoja (TEX 325 color, 326 relieve y brillo) la hace tools/correaje.py con la
   chaqueta y el correaje de recursos/infanteria/chaqueta_correaje.jpg. Lo llama kitArma (42_equipo.js) con dos detalles: de cerca, correas con espesor, lengüeta, pasador y hebilla
   modelada (cuGrueso); de lejos, la cinta de siempre con la misma hoja y la hebilla pintada. Las piezas de cuero de la hoja 43 se llevan al mismo tono en el sombreado; la lona no cambia.
   Uruguayos, paraguayos y paracaidistas no pasan por acá. CUE.on = 0 vuelve al correaje anterior (hay que rearmar los kits). */
'use strict';
const CUE = { on: 1, an: .026, g: .0042, /* medio ancho y espesor del cinto (m de la malla) */ anB: .0165, gB: .0034, /* correa angosta */ pistola: [.74, .72, .74] };
/* recuadros de la hoja en px: x, y, ancho, alto. Las coordenadas van corridas 16 en u: así el material sabe que son de esta hoja y no de la 43 */
const CUH = { cinto: [0, 0, 2048, 128], leng: [0, 128, 522, 128], heb: [560, 128, 200, 128], pas: [802, 130, 108, 124], bro: [946, 130, 188, 124], bla: [1200, 176, 20, 20], cor: [0, 256, 2048, 96], lengB: [0, 352, 272, 96], hebB: [304, 352, 160, 96], pasB: [498, 354, 60, 92], lona: [0, 448, 2048, 64] };
const cuU = (r, a) => 16 + (r[0] + a * r[2]) / 2048, cuV = (r, b) => 1 - (r[1] + (1 - b) * r[3]) / 512, cuBlanco = [cuU(CUH.bla, .5), cuV(CUH.bla, .5)];
const cuArg = (id) => CUE.on && id[1] !== '_' && id !== 'para' && TEX[325] && TEX[326];
/* recorrido de una correa: en(s) da punto, normal, largo (t), ancho (l) y pesos a s metros del comienzo */
function cuPista(L, cierra) {
  const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hyp(hyp(L[i].x - L[i - 1].x, L[i].y - L[i - 1].y), L[i].z - L[i - 1].z)); const T_ = S[S.length - 1], tg = L.map((q, i) => { const a = L[i ? i - 1 : cierra ? L.length - 2 : 0], b = L[i < L.length - 1 ? i + 1 : cierra ? 1 : i]; return new T.Vector3(b.x - a.x, b.y - a.y, b.z - a.z).normalize(); });
  const mez = (a, b, u) => { const w = {}; a.si.forEach((k, i) => { w[k] = (w[k] || 0) + (a.sw[i] || 0) * (1 - u); }); b.si.forEach((k, i) => { w[k] = (w[k] || 0) + (b.sw[i] || 0) * u; }); const o = Object.entries(w).filter((q) => q[1] > .002).sort((p, q) => q[1] - p[1]).slice(0, 4), s = o.reduce((p, q) => p + q[1], 0) || 1; return [o.map((q) => +q[0]), o.map((q) => q[1] / s)]; };
  return { largo: T_, S, L, en: (s) => { s = cierra ? ((s % T_) + T_) % T_ : cl(s, 0, T_); let i = 0; while (i < S.length - 2 && S[i + 1] <= s) i++; const a = L[i], b = L[i + 1], u = (s - S[i]) / (S[i + 1] - S[i] || 1), n = new T.Vector3().lerpVectors(a.n, b.n, u).normalize(), t = new T.Vector3().lerpVectors(tg[i], tg[i + 1], u); t.addScaledVector(n, -t.dot(n)).normalize(); const [si, sw] = u < .001 ? [a.si, a.sw] : mez(a, b, u); return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z, b.z, u), inc: lerp(a.inc || 0, b.inc || 0, u), n, t, l: new T.Vector3().crossVectors(n, t), si, sw }; } };
}
/* punto q corrido (largo d, ancho w, alto h) y normal (a largo, b ancho, c alto) */
const CU_1 = new T.Color(1, 1, 1);
const cuPon = (K, q, d, w, h, a, b, c, u, v, col) => { if (q.inc) h += q.inc * cl(w / CUE.an, -1.2, 1.2); const k = 1 / (hyp(hyp(a, b), c) || 1), n = q.n, t = q.t, l = q.l; return K.pon(q.x + t.x * d + l.x * w + n.x * h, q.y + t.y * d + l.y * w + n.y * h, q.z + t.z * d + l.z * w + n.z * h, (t.x * a + l.x * b + n.x * c) * k, (t.y * a + l.y * b + n.y * c) * k, (t.z * a + l.z * b + n.z * c) * k, col || CU_1, u, v, q.si, q.sw); };
const cuTri = (K, ...i) => { for (const I of K.I) I.push(...i); }, cuMalla = (K, v0, filas, m, cierra) => { for (let i = 0; i < filas - (cierra ? 0 : 1); i++) for (let j = 0; j < m - 1; j++) { const a = v0 + i * m + j, c = v0 + ((i + 1) % filas) * m + j; cuTri(K, a, c, a + 1, a + 1, c, c + 1); } };
/* tira de cuero con canto: E = estaciones [s, u, alto de más, cuánto del ancho] */
const CU_P = [[-1, 0, -1, .25, 0], [-1, .55, -.8, .6, .012], [-.93, 1, -.22, 1, .05], [.93, 1, .22, 1, .95], [1, .55, .8, .6, .988], [1, 0, 1, .25, 1]];
function cuTira(K, P, E, an, g, r, hondo, col) {
  const v0 = K.n(); for (const [s, u, h, k] of E) { const q = P.en(s); for (const [w, y, b, c, v] of CU_P) cuPon(K, q, 0, w * an * k, y ? h + y * g : h - hondo, 0, b, c, u, cuV(r, .5 + (v - .5) * k), col); } cuMalla(K, v0, E.length, 6);
}
/* pasador: una vuelta de cuero que abraza la correa; h es el alto de lo que tapa */
function cuPasador(K, P, s, an, h, b, r) {
  const v0 = K.n(), F = [[-an - .0014, -.003, -1, 0], [-an - .0014, h * .6, -1, .45], [-an * .86, h + .0012, -.3, 1], [an * .86, h + .0012, .3, 1], [an + .0014, h * .6, 1, .45], [an + .0014, -.003, 1, 0]];
  F.forEach(([w, y, a, c], i) => { for (const [d, e, t] of [[-b, 1, -1], [-b * .82, 0, -.2], [b * .82, 0, .2], [b, 1, 1]]) { const q = P.en(s + d); cuPon(K, q, 0, w - a * e * .0012, y - c * e * .0016, t, a, c, cuU(r, .5 + d / b * .48), cuV(r, i / 5)); } });
  for (let i = 0; i < F.length - 1; i++) for (let j = 0; j < 3; j++) { const p = v0 + i * 4 + j; cuTri(K, p, p + 1, p + 4, p + 1, p + 5, p + 4); }
}
/* hebilla: marco de puntas redondeadas, travesaño del medio (lo pisa la correa) y hebijón apoyado en el lado `d` */
function cuHebilla(K, P, s, hw, hh, h, r1, r2, d) {
  const r = CUH.bro, R_ = r1 * 2.2, C = []; for (const [cx, cy, a0] of [[1, 1, 0], [-1, 1, HP], [-1, -1, PI], [1, -1, PI + HP]]) { for (let k = 0; k < 4; k++) { const a = a0 + k / 3 * HP; C.push([cx * (hw - R_) + Math.cos(a) * R_, cy * (hh - R_) + Math.sin(a) * R_, Math.cos(a), Math.sin(a)]); } if (cx === cy) C.push([0, cy * hh, 0, cy]); }
  const n = 6, m = C.length, v0 = K.n(); C.forEach(([x, y, ox, oy], i) => { const q = P.en(s + x); for (let j = 0; j <= n; j++) { const f = j / n * 2 * PI, c = Math.cos(f), e = Math.sin(f); cuPon(K, q, ox * c * r1, y + oy * c * r1, h + e * r2, ox * c, oy * c, e * 1.3, cuU(r, i / m), cuV(r, j / n)); } }); cuMalla(K, v0, m, n + 1, 1);
  const v1 = K.n(), J = [[.1, -.001, .8], [.02, .0012, 1], [-.35, .0022, 1], [-.75, .0026, .95], [-1.02, r2 * 1.5 + .0008, .85], [-1.12, r2 * 1.2, .35]]; J.forEach(([x, y, k], i) => { const q = P.en(s + x * hw * -d); for (let j = 0; j <= 5; j++) { const f = j / 5 * 2 * PI, c = Math.cos(f) * -d, e = Math.sin(f); cuPon(K, q, 0, c * r1 * .56 * k, h + y + e * r1 * .5 * k, i > 4 ? d * .8 : 0, c, e, cuU(r, .1 + i * .15), cuV(r, j / 5)); } }); cuMalla(K, v1, J.length, 6);
}
/* cinta chata de lejos: la de siempre con la hoja de cuero */
function cuCinta(K, L, an, r, u, cierra) { const v0 = K.n(); L.forEach((q0, i) => { const a = L[i ? i - 1 : cierra ? L.length - 2 : 0], b = L[i < L.length - 1 ? i + 1 : cierra ? 1 : i], t = new T.Vector3(b.x - a.x, b.y - a.y, b.z - a.z).normalize(), q = { x: q0.x, y: q0.y, z: q0.z, n: q0.n, t, l: new T.Vector3().crossVectors(q0.n, t).normalize(), si: q0.si, sw: q0.sw, inc: q0.inc }; for (const k of [-1, 1]) cuPon(K, q, 0, k * an, 0, 0, k * .35, 1, u(i), cuV(r, (k + 1) / 2)); }); cuMalla(K, v0, L.length, 2); }
const cuPlaca = (K, P, s, hw, hh, h, r) => { const v0 = K.n(); for (const d of [-1, 1]) { const q = P.en(s + d * hw); for (const w of [-1, 1]) cuPon(K, q, 0, w * hh, h, d * .15, w * .15, 1, cuU(r, (d + 1) / 2), cuV(r, (w + 1) / 2)); } cuMalla(K, v0, 2, 2); };
const cuPasos = (s0, s1, n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, lerp(s0, s1, i / n)));
/* el cinto se ciñe a la tela que se ve (la del cuerpo fino si está puesto): en cada punto se mide dónde queda el paño en el borde de abajo, el medio y el de arriba; el cuero se apoya en los tres,
   inclinado si hace falta (inc: cuánto sale el borde de arriba respecto del medio), y se mueve con los pesos de esa misma tela, así no se despega al girar ni al agacharse. L: el contorno cerrado, medido sobre el cuerpo liviano */
function cuCine(G, L, y0, aire) {
  const A = G.attributes, p = A.position, si = A.skinIndex, sw = A.skinWeight, I = G.index.array, an = CUE.an, n = L.length - 1, eW = sw.array instanceof Uint8Array ? 1 / 255 : 1, Y = [y0 - an, y0 - an / 2, y0, y0 + an / 2, y0 + an], R = Y.map(() => new Float32Array(n)), W = Array.from({ length: n }, () => new Float32Array(EQB.length)), D = L.map((q) => { const l = hyp(q.x, q.z + .01); return [q.x / l, (q.z + .01) / l, l]; });
  Y.forEach((y, f) => {
    const S = []; for (let i = 0; i < I.length; i += 3) { const v = [I[i], I[i + 1], I[i + 2]], h = v.map((k) => p.getY(k) - y); if (h[0] > 0 === h[1] > 0 && h[1] > 0 === h[2] > 0) continue; const c = []; for (let j = 0; j < 3; j++) { const a = j, b = (j + 1) % 3; if (h[a] > 0 === h[b] > 0) continue; const u = h[a] / (h[a] - h[b]); c.push(lerp(p.getX(v[a]), p.getX(v[b]), u), lerp(p.getZ(v[a]), p.getZ(v[b]), u) + .01, u < .5 ? v[a] : v[b]); } if (hyp(c[0], c[1]) < .27) S.push(c); }
    for (let i = 0; i < n; i++) { const [dx, dz] = D[i]; let m = 0, q = -1; for (const c of S) { const a = c[0] * dz - c[1] * dx, b = c[3] * dz - c[4] * dx; if (a > 0 === b > 0) continue; const u = a / (a - b), r = lerp(c[0], c[3], u) * dx + lerp(c[1], c[4], u) * dz; if (r > m) { m = r; q = u < .5 ? c[2] : c[5]; } } R[f][i] = m || D[i][2]; if (q >= 0) for (let j = 0; j < 4; j++) { const w = sw.array[q * 4 + j] * eW; if (w) W[i][cuHueso(si.array[q * 4 + j])] += w; } }
  });
  const ce = (V, k) => V[(k + n) % n], lo = new Float32Array(n), hi = new Float32Array(n);
  for (let i = 0; i < n; i++) { let a = R[0][i], b = R[4][i], f = 0; for (let j = 1; j < 4; j++) f = Math.max(f, R[j][i] - lerp(a, b, j / 4)); lo[i] = a + f; hi[i] = b + f; }
  /* el cuero no copia cada arruga: se tensa entre las salientes, sin pasar de 3 mm */ for (const V of [lo, hi]) { const V0 = V.slice(); for (let v = 0; v < 4; v++) { const Q = V.slice(); for (let i = 0; i < n; i++) V[i] = cl((ce(Q, i - 1) + 2 * Q[i] + ce(Q, i + 1)) / 4, V0[i], V0[i] + .003); } }
  for (let v = 0; v < 3; v++) { const Q = W.map((w) => w.slice()); for (let i = 0; i < n; i++) for (let k = 0; k < EQB.length; k++) W[i][k] = (ce(Q, i - 1)[k] + 2 * Q[i][k] + ce(Q, i + 1)[k]) / 4; }
  for (let i = 0; i < n; i++) { const [dx, dz] = D[i], q = L[i], r = (lo[i] + hi[i]) / 2 + aire, o = [...W[i]].map((w, k) => [w, k]).sort((a, b) => b[0] - a[0]).slice(0, 4).filter((w) => w[0] > .01), t = o.reduce((a, w) => a + w[0], 0); q.x = dx * r; q.z = dz * r - .01; q.inc = (hi[i] - lo[i]) / 2; if (t) { q.si = o.map((w) => w[1]); q.sw = o.map((w) => w[0] / t); } } L[n] = L[0];
  for (let i = 0; i < n; i++) { const a = ce(L.slice(0, n), i - 1), b = L[i + 1], l = hyp(b.x - a.x, b.z - a.z) || 1; L[i].nn = [-(b.z - a.z) / l, (b.x - a.x) / l]; } for (let i = 0; i < n; i++) L[i].n = new T.Vector3(L[i].nn[0], 0, L[i].nn[1]);
}
const cuHueso = (h) => { const b0 = HUE[h], b = b0 === 'y1' ? 'es' : b0 === 'y2' ? 'ch' : b0; return EQI[b] !== undefined ? EQI[b] : /^([lkpdnovwu]\w|ig)$/.test(b) ? 0 : EQI.es; };   /* huesos de la tela de la cintura llevados a los del equipo */
/* cinto: sale de la hebilla (s = 0) hacia la izquierda del soldado; la lengüeta entra por la derecha, pasa por encima del travesaño y termina en el pasador */
function cuCinto(K, L) {
  const P = cuPista(L, 1), an = CUE.an, g = CUE.g, r = CUH.cinto; if (!K.fino) { cuCinta(K, L, an, r, (i) => 16 + P.S[i] / P.largo, 1); cuPlaca(K, P, 0, .05, an + .001, .004, CUH.heb); return; }
  cuTira(K, P, P.S.map((s) => [s, 16 + s / P.largo, 0, 1]), an, g, r, .012);
  const l0 = -.044, l1 = .205, pun = .034; cuTira(K, P, cuPasos(l0, l1, 22, (t, s) => { const f = cl((l1 - s) / pun, 0, 1); return [s, cuU(CUH.leng, (s - l0) / (l1 - l0)), .0012 + .0024 * tramo(s, l0, -.012) - .0012 * tramo(s, .02, .05), Math.max(.12, Math.sqrt(1 - (1 - f) * (1 - f)))]; }), an - .0012, .0026, CUH.leng, .004);
  cuPasador(K, P, .122, an, g + .0036, .0085, CUH.pas); cuHebilla(K, P, 0, .0325, an + .0062, g + .0054, .0037, .0021, -1);
}
/* correa angosta por el cuerpo. o.y: alto de la hebilla (0 = sin hebilla) · o.lona · o.fina: la del cuello, lisa · o.sep: cuánto está separada de la tela */
function cuCorrea(K, L, an, o, cierra) {
  const P = cuPista(L, cierra), r = o.lona ? CUH.lona : CUH.cor, g = o.fina ? .0022 : o.lona ? .0024 : CUE.gB, u0 = o.u || 0; let sh = -1, mj = 9; if (o.y) for (let s = 0; s < P.largo; s += .01) { const q = P.en(s); if (q.z > .02 && Math.abs(q.y - o.y) < mj) { mj = Math.abs(q.y - o.y); sh = s; } }
  if (!K.fino) { cuCinta(K, L, an, r, (i) => 16 + u0 + P.S[i] / .72, cierra); if (sh >= 0) cuPlaca(K, P, sh, .028, an + .001, .003, CUH.hebB); return; }
  cuTira(K, P, P.S.map((s) => [s, 16 + u0 + s / .72, 0, 1]), an, g, r, o.sep + .001, o.fina ? new T.Color(.62, .56, .54) : null); if (sh < 0) return;
  const d = Math.sign(P.en(sh + .02).y - P.en(sh - .02).y) || 1, l0 = -.026, l1 = .108; let E = cuPasos(l0, l1, 14, (t, s) => { const f = cl((l1 - s) / .02, 0, 1); return [sh + d * s, cuU(CUH.lengB, (s - l0) / (l1 - l0)), .0008 + .0022 * tramo(s, l0, -.006) - .001 * tramo(s, .014, .03), Math.max(.14, Math.sqrt(1 - (1 - f) * (1 - f)))]; }); if (d < 0) E = E.reverse();
  cuTira(K, P, E, an - .0008, .0022, CUH.lengB, .003); cuPasador(K, P, sh + d * .062, an, g + .003, .0055, CUH.pasB); cuHebilla(K, P, sh, .019, an + .0046, g + .0043, .0027, .0015, -d);
}
/* ------------------------------------------------ materiales. El cuero de las planchas es lo rojizo; la lona y el metal quedan como están */
const CUM = {}, CU_GLSL = 'uniform sampler2D cuMap;uniform sampler2D cuRel;float cuM=0.;\nvec3 cuTono(vec3 a,vec2 u){cuM=smoothstep(.23,.33,(a.r-a.g)/max(a.r,.02))*smoothstep(.03,.1,a.r);float l=dot(a,vec3(.299,.587,.114))/.235;vec2 g=vec2(u.x*1.2,1.-(.05+.15*abs(fract(u.y*16.)*2.-1.)));vec3 p=texture2D(cuMap,g).rgb;vec3 c=vec3(.385,.25,.193)*pow(max(l,.001),.92)*mix(1.,dot(p,vec3(1.14)),.6);return mix(a,c,cuM);}\n';
function cuMat(k, luz) {
  if (CUM[k]) return CUM[k]; const u = { cuMap: { value: TEX[325] }, cuRel: { value: TEX[326] } }; let q;
  if (k === 'lejos') { q = new T.MeshLambertMaterial({ map: TEX[43], vertexColors: true, skinning: true }); q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.fragmentShader = CU_GLSL + s.fragmentShader.replace('#include <map_fragment>', 'vec4 cA=texture2D(map,vUv),cB=texture2D(cuMap,vUv);diffuseColor.rgb*=vUv.x>8.?cB.rgb:cuTono(cA.rgb,vUv);'); }; }
  else { const pieza = k === 'pieza'; q = new T.MeshPhongMaterial({ map: pieza ? luz.map : TEX[325], vertexColors: true, skinning: true, specular: 0xffffff, shininess: 20 }); if (pieza) q.color.copy(luz.color); else q.normalMap = TEX[326];
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); const F = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('correaje: falta ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); }; s.fragmentShader = CU_GLSL + s.fragmentShader;
      if (pieza) { F('#include <map_fragment>', 'diffuseColor.rgb*=cuTono(texture2D(map,vUv).rgb,vUv);'); F('#include <specularmap_fragment>', 'float specularStrength=1.;'); F('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\nmaterial.specularShininess=mix(8.,26.,cuM);material.specularColor=vec3(mix(.015,.1,cuM));'); }
      else { F('#include <specularmap_fragment>', 'vec4 cR=texture2D(cuRel,vUv);float cMe=smoothstep(.74,.82,cR.b);float specularStrength=1.;');
        F('#include <normal_fragment_maps>', 'vec3 cN=vec3(cR.rg*2.-1.,0.);cN.z=sqrt(max(.05,1.-dot(cN.xy,cN.xy)));vec3 cG=normal;normal=perturbNormal2Arb(-vViewPosition,normal,cN,faceDirection);');
        /* bronce: el cielo arriba y el piso abajo, sin mapa de entorno */ F('#include <lights_phong_fragment>', 'vec3 cV=reflect(-normalize(vViewPosition),normal);float cC=dot(cV,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz));diffuseColor.rgb*=mix(1.,.48+.5*smoothstep(-.35,.75,cC),cMe);\n#include <lights_phong_fragment>\nmaterial.specularShininess=mix(mix(6.,46.,cR.b/.72),38.,cMe);material.specularColor=mix(vec3(.02+.24*cR.b*cR.b),vec3(.5,.38,.2),cMe);'); } }; }
  q.customProgramCacheKey = () => 'cuero_' + k; return CUM[k] = q;
}
function cuSuelta() { if (CUM.pieza) { CUM.pieza.dispose(); delete CUM.pieza; } }
/* ------------------------------------------------ las chaquetas de 43e_variantes.js traen un cinto pintado de diez centímetros de alto, más abajo que el modelado: no hay correa que lo tape.
   Al subir la lámina (y su relieve y su brillo) esa franja se cubre con el paño de al lado, espejado; el archivo no se toca. La bayoneta pintada de la 4 se salva. */
const CUT = { y0: 1278, y1: 1426, x1: 976, /* paño de donde se copia: la falda, que está arriba en la lámina */ re: /(skin|relieve|brillo)_arg_(3|4|6|cabo2)\.jpg/, bay: [138, 234] };
function cuTapa(t) {
  const i = t && t.image, m = i && i.src && CUT.re.exec(i.src); if (!m || t.cuT || !CUE.on) return; t.cuT = 1; const k = i.width / 2048, w = Math.round(CUT.x1 * k), y0 = Math.round(CUT.y0 * k), y1 = Math.round(CUT.y1 * k), al = y1 - y0, c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
  const O = g.getImageData(0, y0 - al, w, al).data, D = g.getImageData(0, y0, w, al), d = D.data, fe = 16 * k, rel = m[1] === 'relieve'; for (let y = 0; y < al; y++) { const f = cl((al - y) / fe, 0, 1); for (let x = 0; x < w; x++) { let p = f; if (m[2] === '4') { const X = x / k; p *= cl(Math.max(CUT.bay[0] - X, X - CUT.bay[1]) / 5 + 1, 0, 1); } if (!p) continue; const a = (y * w + x) * 4, b = ((al - 1 - y) * w + x) * 4; for (let j = 0; j < 3; j++) { const v = O[b + j]; d[a + j] += ((rel && j === 1 ? 255 - v : v) - d[a + j]) * p; } } }
  g.putImageData(D, 0, y0); t.image = c; t.needsUpdate = true; t.onUpdate = () => { t.image = i; t.onUpdate = null; };   /* ya en la placa de video: el lienzo suelta sus 16 MB */
}
{ const p0 = ponSkin; ponSkin = function (q) { cuTapa(TEX[q._sk.n]); return p0(q); }; const m0 = matHd; matHd = function (L, re, br) { cuTapa(re); cuTapa(br); return m0(L, re, br); }; }
