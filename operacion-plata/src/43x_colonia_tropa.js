/* TROPA DE COLONIA · vestuario del capítulo col1, puesto encima de soldado() sin tocar los otros capítulos.
   Paracaidistas (FICCIÓN: en 1938 la Argentina no tenía; prendas tomadas como aproximación del material europeo de la década): overol o saco de salto, rodilleras, barbijo y,
   solo en la cabina y en el aire, arnés y mochila. Uruguayos: que dos de la misma patrulla no salgan iguales. Guardia civil con esclavina y marinero de Prefectura con cuello
   cuadrado, cubregorra y polainas (APROXIMACIÓN, ver HISTORICAL_AUDIT.md). Anselmo, Elvira y Ciriaco: tabla COL_GENTE, una entrada por persona, para cambiarlos por modelos propios.
   Todo lo que se agrega va en UNA malla pegada al esqueleto del cuerpo (copia los pesos de la tela que tiene debajo), con material propio por persona. */
'use strict';
const COL_T = { cabina: null, rot: {}, geo: {} };
const colActivo = () => !!CAPS[JUEGO.cap] && CAPS[JUEGO.cap].id === 'col1' && !SALA.on;
Object.assign(UNI, { uru_mar: { c: ['s_Soldier3'], t: 0x252d3c, k: .94 } });   /* marinero de la Prefectura, en el muelle */

/* ------------------------------------------------ la superficie del cuerpo (malla en reposo) y los pesos de la tela en cada punto */
function colSup(e) {
  const g = e.g.malla.geometry; if (g.colS) return g.colS; const P = g.attributes.position, I = g.index.array, T_ = [];
  for (let i = 0; i < I.length; i += 3) { const q = [I[i], I[i + 1], I[i + 2]]; T_.push([...q.flatMap((v) => [P.getX(v), P.getY(v), P.getZ(v)]), ...q]); }
  const W = g.attributes.skinWeight.array, k = W instanceof Uint8Array ? 1 / 255 : W instanceof Uint16Array ? 1 / 65535 : 1;
  return g.colS = { t: T_, SI: g.attributes.skinIndex.array, SW: W, k };
}
/* cruce de un rayo que sale de adentro: el primero (la piel) o el último (lo más de afuera, hasta max) */
function colRayo(S, o, d, primero, max) {
  const l = hyp(d[0], d[1], d[2]), dx = d[0] / l, dy = d[1] / l, dz = d[2] / l, ox = o[0], oy = o[1], oz = o[2]; let m = null, mt = primero ? 9 : 0, mu = 0, mv = 0; max = max || 9;
  for (const q of S.t) {
    const ax = q[3] - q[0], ay = q[4] - q[1], az = q[5] - q[2], bx = q[6] - q[0], by = q[7] - q[1], bz = q[8] - q[2], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (det > -1e-10 && det < 1e-10) continue;
    const tx = ox - q[0], ty = oy - q[1], tz = oz - q[2], u = (tx * px + ty * py + tz * pz) / det; if (u < -.001 || u > 1.001) continue; const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, v = (dx * qx + dy * qy + dz * qz) / det; if (v < -.001 || u + v > 1.001) continue;
    const t = (bx * qx + by * qy + bz * qz) / det; if (t > .004 && t < max && (primero ? t < mt : t > mt)) { mt = t; m = q; mu = u; mv = v; }
  }
  if (!m) return null; let nx = (m[4] - m[1]) * (m[8] - m[2]) - (m[5] - m[2]) * (m[7] - m[1]), ny = (m[5] - m[2]) * (m[6] - m[0]) - (m[3] - m[0]) * (m[8] - m[2]), nz = (m[3] - m[0]) * (m[7] - m[1]) - (m[4] - m[1]) * (m[6] - m[0]); const nl = (hyp(nx, ny, nz) || 1) * (nx * dx + ny * dy + nz * dz < 0 ? -1 : 1); nx /= nl; ny /= nl; nz /= nl;
  const b = {}; [1 - mu - mv, mu, mv].forEach((f, j) => { const v = m[9 + j]; for (let c = 0; c < 4; c++) { const w = S.SW[v * 4 + c] * S.k * f; if (w > 0) { const h = S.SI[v * 4 + c]; b[h] = (b[h] || 0) + w; } } });
  return { p: [ox + dx * mt, oy + dy * mt, oz + dz * mt], n: [nx, ny, nz], b: Object.entries(b).map(([h, w]) => [+h, w]).sort((p, q) => q[1] - p[1]).slice(0, 4) };
}
/* ------------------------------------------------ obra: cintas y parches pegados a la tela, y piezas duras colgadas de un hueso */
function colObra() { return { P: [], N: [], C: [], SI: [], SW: [], I: [] }; }
const _colC = new T.Color();
function colVert(B, p, n, col, bs) { _colC.setHex(col); B.P.push(p[0], p[1], p[2]); B.N.push(n[0], n[1], n[2]); B.C.push(_colC.r, _colC.g, _colC.b); let s = 0; for (const q of bs) s += q[1]; for (let j = 0; j < 4; j++) { const q = bs[j]; B.SI.push(q ? q[0] : 0); B.SW.push(q ? q[1] / s : 0); } return B.P.length / 3 - 1; }
const colSale = (h, sep) => [h.p[0] + h.n[0] * sep, h.p[1] + h.n[1] * sep, h.p[2] + h.n[2] * sep];
/* parche: rejilla de nu×nv rayos. fn(u,v) → [origen, dirección]; col(u,v) color; sep(u,v) cuánto sale de la tela */
function colParche(B, S, nu, nv, fn, col, sep, primero, max) {
  const G = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, r = fn(u, v), h = colRayo(S, r[0], r[1], primero, max); G.push(h && colVert(B, colSale(h, typeof sep === 'function' ? sep(u, v) : sep), h.n, typeof col === 'function' ? col(u, v) : col, h.b)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = G[j * (nu + 1) + i], b = G[j * (nu + 1) + i + 1], c = G[(j + 1) * (nu + 1) + i + 1], d = G[(j + 1) * (nu + 1) + i]; if (a !== null && b !== null && c !== null && d !== null) B.I.push(a, b, c, a, c, d); }
}
/* cinta: una fila de rayos y un ancho de costado */
function colCinta(B, S, rayos, ancho, col, sep, primero, max) {
  const H = rayos.map((r) => colRayo(S, r[0], r[1], primero, max)).filter(Boolean); if (H.length < 2) return; let ant = null;
  H.forEach((h, i) => { const a = H[Math.max(0, i - 1)].p, b = H[Math.min(H.length - 1, i + 1)].p, tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], n = h.n; let sx = n[1] * tz - n[2] * ty, sy = n[2] * tx - n[0] * tz, sz = n[0] * ty - n[1] * tx; const l = hyp(sx, sy, sz) || 1, k = ancho / 2 / l; sx *= k; sy *= k; sz *= k; const p = colSale(h, sep), q = [colVert(B, [p[0] + sx, p[1] + sy, p[2] + sz], n, col, h.b), colVert(B, [p[0] - sx, p[1] - sy, p[2] - sz], n, col, h.b)]; if (ant) B.I.push(ant[0], ant[1], q[1], ant[0], q[1], q[0]); ant = q; });
}
/* una geometría de catálogo, escalada y llevada a su sitio (coordenadas de la malla en reposo), entera sobre un hueso */
function colPieza(B, hueso, geo, col, x, y, z, sx, sy, sz, rx, ry, rz) {
  const g = geo.clone(); g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx, sy, sz))); const P = g.attributes.position, N = g.attributes.normal, I = g.index, v0 = B.P.length / 3, b = [[IH[hueso], 1]];
  for (let i = 0; i < P.count; i++) colVert(B, [P.getX(i), P.getY(i), P.getZ(i)], [N.getX(i), N.getY(i), N.getZ(i)], col, b);
  if (I) for (let i = 0; i < I.count; i++) B.I.push(v0 + I.getX(i)); else for (let i = 0; i < P.count; i++) B.I.push(v0 + i); g.dispose();
}
/* caja de cantos redondeados (lona rellena) */
let _colCaja = null; function colCaja() { if (_colCaja) return _colCaja; const g = new T.BoxGeometry(1, 1, 1, 6, 8, 4), P = g.attributes.position, r = .22; for (let i = 0; i < P.count; i++) { const q = [P.getX(i), P.getY(i), P.getZ(i)], c = q.map((v) => cl(v, -.5 + r, .5 - r)), d = q.map((v, k) => v - c[k]), l = hyp(d[0], d[1], d[2]) || 1; P.setXYZ(i, c[0] + d[0] / l * r, c[1] + d[1] / l * r, c[2] + d[2] / l * r); } g.computeVertexNormals(); return _colCaja = g; }
/* la malla de una receta: se arma una vez por cuerpo y se comparte la geometría; el material es de cada uno */
function colMalla(e, clave, receta, lejos) {
  const k = e.g.nom + '|' + clave; let g = COL_T.geo[k];
  if (!g) { const B = colObra(); receta(B, colSup(e), e.g.J); if (!B.I.length) return null; g = COL_T.geo[k] = new T.BufferGeometry(); const f = (n, A, s) => g.setAttribute(n, new T.BufferAttribute(A, s)); f('position', new Float32Array(B.P), 3); f('normal', new Float32Array(B.N), 3); f('color', new Float32Array(B.C), 3); f('skinIndex', new Uint16Array(B.SI), 4); f('skinWeight', new Float32Array(B.SW), 4); g.setIndex(B.I); g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.9); }
  const m = new T.SkinnedMesh(g, new T.MeshLambertMaterial({ vertexColors: true, skinning: true, side: T.DoubleSide, emissive: 0x0b0b0c })); e.g.inn.add(m); m.bind(e.g.malla.skeleton, new T.Matrix4()); m.bindMode = 'attached'; m.castShadow = false; m.receiveShadow = true; m._lz = 1;
  e.col.push([m, lejos]); return m;
}
function colSaca(e, m) { if (!m) return; const i = e.col.findIndex((q) => q[0] === m); if (i >= 0) e.col.splice(i, 1); e.g.inn.remove(m); m.material.dispose(); }
/* teñir por zonas la textura del cuerpo (material propio que ya puso plata): se agrega al final del desgaste, sin reemplazar la lámina */
function colTinte(e, clave, decl, U, codigo, vert) {
  const m = e.g.malla.material, f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s) => { f0(s); Object.assign(s.uniforms, U); if (vert) s.vertexShader = vert[0] + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert[1]); s.fragmentShader = decl + s.fragmentShader.replace('#include <alphamap_fragment>', '{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));float y=vPl.y;float cara=smoothstep(plJ.x-.05,plJ.x+.01,y),mano=smoothstep(plJ.y-.04,plJ.y,abs(vPl.x)),m=(1.-cara)*(1.-mano);' + codigo + '}\n#include <alphamap_fragment>'); };
  m.customProgramCacheKey = () => k0() + '_' + clave; m.needsUpdate = true;
}
const colU = (h) => ({ value: new T.Color(h) });

/* ------------------------------------------------ paracaidistas */
const COL_PARA = { overol: [0x565e50, 0x4e5744, 0x5d604e, 0x485146], cinta: 0x7a6f48, cuero: 0x35241a, rodilla: 0x3b2c1c, saco: 0x57533a, tapa: 0x45422e };
const colCirc = (cx, y, cz, a) => [[cx, y, cz], [Math.sin(a), 0, Math.cos(a)]];
const colTramo = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
/* barbijo: correa de 14 mm proyectada sobre la malla de la cabeza, punto por punto (las caras cambian): desde adentro del borde del casco, por delante de la oreja,
   por la mandíbula y por debajo del mentón */
function colBarbijo(B, S, J) {
  const n = J.neck[1], frente = (y) => { const h = colRayo(S, [0, y, 0], [0, 0, 1], 1, .3); return h ? h.p[2] : 0; };
  let zf = -9; for (let y = n + .06; y <= n + .125; y += .008) zf = Math.max(zf, frente(y));
  let ym = n; while (ym < n + .07 && frente(ym) < zf - .045) ym += .003;   /* el mentón: donde la cara salta por delante de la garganta */
  const zm = zf - .09, C = [0, ym + .062, zm], G = [[.12, n + .178, zm + .012], [.12, n + .115, zm + .022], [.11, ym + .042, zm + .026], [.06, ym + .002, zm + .06], [0, ym - .03, zm + .062]];
  const L = []; for (let i = 0; i < G.length - 1; i++) for (let k = 0; k < 6; k++) L.push(G[i].map((v, j) => lerp(v, G[i + 1][j], k / 6))); L.push(G[G.length - 1]);
  const R = [...L, ...L.slice(0, -1).reverse().map((q) => [-q[0], q[1], q[2]])];
  colCinta(B, S, R.map((q) => [C, [q[0] - C[0], q[1] - C[1], q[2] - C[2]]]), .014, COL_PARA.cuero, .0032, 1, .25);
}
/* rodilleras: almohadilla solo por delante, ceñida, y dos correas pegadas al pantalón. Copian los pesos de la tela de abajo (muslo arriba, pantorrilla abajo): doblan con la pierna */
function colRodillera(B, S, J) {
  for (const k of ['L', 'R']) {
    const p = J['HP' + k], q = J['RO' + k], a = J['TO' + k], z = q[2] || 0;
    const eje = (y) => y > q[1] ? [lerp(q[0], p[0], (y - q[1]) / (p[1] - q[1])), y, lerp(z, 0, (y - q[1]) / (p[1] - q[1]))] : [lerp(q[0], a[0], (q[1] - y) / (q[1] - a[1])), y, lerp(z, ZTB, (q[1] - y) / (q[1] - a[1]))];
    const rayo = (y, g) => [eje(y), [Math.sin(g), 0, Math.cos(g)]];
    colParche(B, S, 10, 10, (u, v) => rayo(q[1] + .065 - v * .14, (u - .5) * 2.1 * (1 - .22 * Math.pow(2 * v - 1, 4))), (u, v) => v < .11 || v > .89 || u < .11 || u > .89 ? 0x6a5a3c : COL_PARA.rodilla,
      (u, v) => .0045 + .011 * Math.sqrt(Math.max(0, Math.sin(u * PI) * Math.sin(v * PI))), 1, .17);
    for (const d of [.038, -.045]) colCinta(B, S, colTramo(18, (u) => rayo(q[1] + d, lerp(.9, 2 * PI - .9, u))), .018, COL_PARA.cuero, .0045, 1, .17);
  }
}
/* arnés: dos tirantes de la mochila que bajan por el pecho, cincha de pecho, cinturón y vueltas por las piernas; hebillas de hierro */
function colArnes(B, S, J) {
  const C = COL_PARA.cinta, H = 0x8e9092;
  for (const s of [-1, 1]) { const x = .082 * s;
    colCinta(B, S, [...colTramo(14, (u) => [[x, lerp(.99, 1.38, u), -.01], [0, 0, 1]]), ...colTramo(14, (u) => { const a = lerp(0, PI, u); return [[x, 1.40, -.01], [0, Math.sin(a), Math.cos(a)]]; })], .046, C, .007, 0, .235);
    const hx = J['HP' + (s > 0 ? 'L' : 'R')][0];
    colCinta(B, S, colTramo(22, (u) => { const a = u * 2 * PI; return colCirc(hx, .83 + .055 * Math.cos(a), -.005, a); }), .044, C, .006, 1, .2);
    colCinta(B, S, colTramo(5, (u) => [[x * (1 + u * .2), lerp(1.02, .885, u), -.01], [s * .08 * u, 0, 1]]), .042, C, .007, 0, .3);
    colParche(B, S, 1, 1, (u, v) => [[x + (u - .5) * .045, 1.30 - v * .05, -.01], [0, 0, 1]], H, .011, 0, .4);
  }
  for (const [y, an] of [[1.275, .048], [1.085, .065]]) colCinta(B, S, colTramo(24, (u) => colCirc(0, y, -.01, lerp(-1.25, 1.25, u))), an, C, .009, 1, .3);
  colParche(B, S, 1, 1, (u, v) => [[(u - .5) * .06, 1.11 - v * .05, -.01], [0, 0, 1]], H, .013, 0, .4);
}
/* mochila del paracaídas: saco a la espalda con dos solapas, pasadores y la cuerda estática enrollada arriba */
function colMochila(B, S, J, z) {
  const Z = z - .075;
  colPieza(B, 'ch', colCaja(), COL_PARA.saco, 0, 1.285, Z, .33, .41, .145);
  colPieza(B, 'ch', colCaja(), COL_PARA.tapa, 0, 1.415, Z - .058, .30, .15, .06);
  colPieza(B, 'ch', colCaja(), COL_PARA.tapa, 0, 1.15, Z - .058, .30, .13, .055);
  for (const x of [-.09, .09]) { colPieza(B, 'ch', gB, COL_PARA.cinta, x, 1.285, Z - .074, .038, .42, .012); colPieza(B, 'ch', gB, 0x8e9092, x, 1.29, Z - .084, .048, .035, .012); }
  colPieza(B, 'ch', gC, 0x8c8464, 0, 1.505, Z - .02, .05, .2, .05, 0, 0, HP);
}
/* pone o quita el equipo de salto. En tierra no queda nada de él: ni mochila ni arnés */
function colSalto(e, si) {
  if (!e.col || !e.colP) return; if (si === !!e.colP.salto) return;
  if (si) {
    quitarKit(e); plQuita(e); const n = e.g.nom, z = Math.min(plEspalda(n, 1.34), plEspalda(n, 1.2), plEspalda(n, 1.42));
    e.colP.salto = colMalla(e, e.moc ? 'salto2' : 'salto', (B, S, J) => { colArnes(B, S, J); if (e.moc) colPieza(B, 'ch', gC, 0x8c8464, 0, 1.53, z - .05, .05, .24, .05, 0, 0, HP); /* la cuerda estática, sobre la mochila de lona */ else colMochila(B, S, J, z); }, 140);
  } else { colSaca(e, e.colP.salto); e.colP.salto = null; ponerKit(e); }
}
function colParacaidista(e) {
  if (paraOn()) {   /* 43g: uniforme de la foto, casco, mochila y subfusil */ e.colP = { salto: null }; if (!paraLam()) colTinte(e, 'para2', 'uniform vec3 colO;\n', { colO: colU(0xa28d67) }, 'float ov=m*smoothstep(.4,.41,y);diffuseColor.rgb=mix(diffuseColor.rgb,colO*clamp(.55+l*1.4,.55,1.12),ov*.94);'); if (e.g.H.casco) colMalla(e, 'barbc', colBarbijo, 45); paraMochila(e); return; }
  const i = e.id, v = (k) => plAz(i, k), quien = e.n || '';
  const saco = !quien && v(61) < .34, over = COL_PARA.overol[quien === 'Nievas' ? 0 : (i + 1) % 4]; e.colP = { salto: null };
  /* overol entero, o saco de salto hasta medio muslo con la bombacha abajo */
  colTinte(e, 'para', 'uniform vec3 colO;uniform vec2 colL;\n', { colO: colU(over), colL: { value: new T.Vector2(saco ? .76 : .27, 0) } },
    'float t=clamp(.55+l*1.4,.55,1.12);float ov=m*smoothstep(colL.x-.006,colL.x+.006,y);diffuseColor.rgb=mix(diffuseColor.rgb,colO*t,ov*.92);' +
    'diffuseColor.rgb*=1.-.45*m*(1.-smoothstep(.004,.011,abs(y-colL.x)));' /* dobladillo */);
  const rod = quien || v(62) < .8;
  const casco = e.uni !== 'arg_cabo'; /* el cabo va de gorra: sin barbijo */
  if (casco || rod) colMalla(e, 'barb' + (casco ? 'c' : '') + (rod ? 'r' : ''), (B, S, J) => { if (casco) colBarbijo(B, S, J); if (rod) colRodillera(B, S, J); }, 45);
}
function colBufanda(B, S, col, sep) { sep = sep || .0045; for (const [y, a] of [[1.618, .028], [1.595, .028]]) colCinta(B, S, colTramo(26, (u) => colCirc(0, y, -.012, u * 2 * PI)), a, col, sep, 1, .095); colCinta(B, S, colTramo(3, (u) => [[.022, lerp(1.58, 1.49, u), -.01], [0, 0, 1]]), .034, col, sep * 2, 0, .3); }
/* manta o capote arrollado en bandolera: un tubo sobre la tela, del hombro a la cadera de enfrente, por delante y por atrás */
function colRollo(B, S, col, lado, grueso) {
  const L = []; for (const z of [1, -1]) { const m = colTramo(7, (u) => { const x = lerp(.11, -.15, u) * lado, y = lerp(1.47, 1.1, u); return colRayo(S, [x * .5, y, -.012], [x * .5, 0, z * .15], 0, .24); }).filter(Boolean).map((h) => ({ p: colSale(h, grueso * .75), b: h.b })); L.push(...(z > 0 ? m.reverse() : m)); }
  const h = colRayo(S, [.115 * lado, 1.44, -.012], [0, 1, 0], 0, .3); if (h) L.splice(L.length / 2, 0, { p: colSale(h, grueso * .7), b: h.b }); const n = L.length, K = 7, V = [];
  L.forEach((q, i) => { const a = L[(i + n - 1) % n].p, b = L[(i + 1) % n].p, t = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new T.Vector3(t.y, -t.x, 0).normalize(), w = new T.Vector3().crossVectors(t, u); V.push(Array.from({ length: K }, (_, k) => { const c = Math.cos(k / K * 2 * PI), d = Math.sin(k / K * 2 * PI), N = [u.x * c + w.x * d, u.y * c + w.y * d, u.z * c + w.z * d]; return colVert(B, [q.p[0] + N[0] * grueso, q.p[1] + N[1] * grueso, q.p[2] + N[2] * grueso], N, col, q.b); })); });
  for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) { const a = V[i][k], b = V[i][(k + 1) % K], c = V[(i + 1) % n][(k + 1) % K], d = V[(i + 1) % n][k]; B.I.push(a, b, c, a, c, d); }
}

/* ------------------------------------------------ guardia civil y marinero: la silueta que se lee de lejos */
/* esclavina: paño que cae del cuello y cubre hombros y medio brazo (abajo: hasta dónde llega; hondo: en el centro llega más abajo) */
function colEsclavina(B, S, col, vivo, abajo, hondo) {
  const N = 28, M = 7; colParche(B, S, N, M, (u, v) => { const a = u * 2 * PI, cos = Math.pow(Math.abs(Math.cos(a)), 2), y = lerp(1.62, abajo - hondo * cos, v), o = lerp(1.47, abajo + .06 - hondo * cos, v); return [[0, Math.min(o, y), -.015], [Math.sin(a), (y - Math.min(o, y)) * 6, Math.cos(a)]]; }, (u, v) => v > .86 ? vivo : col, (u, v) => .014 + .028 * v + .006 * Math.sin(u * PI * 18) * v, 0, .36);
}
function colGuardia(e) {
  const i = e.id, capa = 0x1a2236 + (i % 3) * 0x020203;
  colMalla(e, 'capa' + (i % 2), (B, S, J) => { colEsclavina(B, S, capa, 0x0e1320, i % 2 ? 1.2 : 1.27, .02); colCinta(B, S, colTramo(20, (u) => colCirc(0, 1.615, -.012, u * 2 * PI)), .03, 0x8e1f1c, .016, 1, .12);
    colCinta(B, S, colTramo(24, (u) => colCirc(0, J.neck[1] + .232, J.headZ * .6, u * 2 * PI)), .036, 0xd9d4c4, .007, 0, .3); colParche(B, S, 1, 1, (u, v) => [[(u - .5) * .035, J.neck[1] + .275 - v * .03, 0], [0, 0, 1]], 0xd8b45a, .012, 0, .3); }, 130);
}
function colMarinero(e) {
  colTinte(e, 'mar', '\n', {}, 'float gorra=smoothstep(plJ.x+.203,plJ.x+.209,y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.85,.80)*(.7+l),gorra*.95);' +
    'float pol=(1.-smoothstep(.385,.392,y))*smoothstep(.115,.122,y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.72,.64)*(.75+l),pol*.93);diffuseColor.rgb*=1.-.5*pol*smoothstep(.6,.9,sin(y*260.))*step(0.,vPl.z);');
  colMalla(e, 'mar', (B, S, J) => {
    /* cuello cuadrado a la espalda, azul con dos vivos blancos */ colParche(B, S, 12, 12, (u, v) => { const y = lerp(1.6, 1.29, v); return [[(u - .5) * lerp(.17, .34, Math.min(1, v * 2.2)), Math.min(y, 1.48), -.01], [0, Math.max(0, y - 1.48) * 7, -1]]; }, (u, v) => (v > .73 && v < .83) || (v > .89) || ((u < .1 || u > .9) && v > .2) ? 0xdcd8cc : 0x35507e, .02, 0, .4);
    for (const s of [-1, 1]) colCinta(B, S, [...colTramo(6, (u) => [[s * lerp(.012, .075, u), lerp(1.34, 1.48, u), -.01], [0, 0, 1]]), ...colTramo(6, (u) => { const a = lerp(0, PI * .5, u); return [[s * .085, 1.47, -.01], [0, Math.sin(a), Math.cos(a)]]; })], .045, 0x35507e, .019, 0, .26);
    colCinta(B, S, colTramo(4, (u) => [[0, lerp(1.35, 1.24, u), -.01], [0, 0, 1]]), .042, 0x0c0e12, .028, 0, .4);
  }, 130);
}

/* ------------------------------------------------ uruguayos: cada uno de la patrulla, lo suyo */
const COL_URU = { bufanda: [0x4d5058, 0x50312b, 0x6f6852, 0x2f3a4e], rollo: [0x5a5e66, 0x6b5a3c, 0x44483a], polaina: [0x77704e, 0x3c3426, 0x5d5a4c] };
function colUruguayo(e) {
  const i = e.id, v = (k) => plAz(i, k), r = i % 4;
  /* bombacha y chaqueta de tandas distintas, y vendas o polainas de cada cual */
  colTinte(e, 'uru', 'uniform vec3 colA,colB,colP;\n', { colA: colU(0xffffff), colB: colU([0xffffff, 0xb9b2a0, 0xd8dcc4, 0xa9a89c][r]), colP: colU(COL_URU.polaina[i % 3]) },
    'float pant=m*(1.-smoothstep(1.0,1.012,y))*step(.42,y);diffuseColor.rgb*=mix(vec3(1.),colB,pant);float pol=smoothstep(.17,.18,y)*(1.-smoothstep(.415,.42,y));diffuseColor.rgb=mix(diffuseColor.rgb,colP*clamp(.4+l*1.3,.4,1.),pol*.75);');
  if (r === 1) colMalla(e, 'rollo' + (i % 3), (B, S) => colRollo(B, S, COL_URU.rollo[i % 3], i % 8 < 4 ? 1 : -1, .042), 100);
  else if (r === 3 || v(64) < .3) { const c = COL_URU.bufanda[(i >> 2) % 4]; colMalla(e, 'buf' + c, (B, S) => colBufanda(B, S, c), 45); }
  if (e.g.H.casco && v(65) < .6) colMalla(e, 'barb', colBarbijo, 25);
}

/* ------------------------------------------------ la gente del pueblo. Para reemplazar a uno por un modelo aparte: borrar su entrada de acá */
/* ropa de verdad sobre el cuerpo del civil: mangas largas y manos de piel (el cuerpo venía de musculosa y guantes negros) */
function colRopa(e, q) {
  const g0 = e.g.malla.geometry; let g = g0.colMano; if (!g) { g = g0.colMano = g0.clone(); const SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight, W = SW.array, k = W instanceof Uint8Array ? 1 / 255 : 1, A = new Float32Array(g.attributes.position.count), es = {};
    for (const h of HUE) if (/^[mgfijt][RL]$/.test(h)) es[IH[h]] = 1; for (let i = 0; i < A.length; i++) for (let j = 0; j < 4; j++) if (es[SI[i * 4 + j]]) A[i] += W[i * 4 + j] * k; g.setAttribute('aMano', new T.BufferAttribute(A, 1)); }
  e.g.malla.geometry = g;
  colTinte(e, 'ropa', 'uniform vec3 colC,colS,colP,colPiel;varying float vMano;\n', { colC: colU(q.saco), colS: colU(q.camisa), colP: colU(q.pant), colPiel: colU(q.piel || 0xb98a6c) },
    'float t=clamp(.78+(l-.3)*.55,.66,1.12);float ma=smoothstep(.45,.55,vMano);float cab=max(step(plJ.x+.04,y),step(plJ.x-.025,y)*step(abs(vPl.x),.072)*step(-.005,vPl.z));float ro=(1.-cab)*(1.-ma)*step(.19,y);' +
    'float abre=step(0.,vPl.z)*(1.-step(max(0.,y-1.34)*.24,abs(vPl.x)));vec3 c=mix(colP,mix(colC,colS,abre),step(.99,y));diffuseColor.rgb=mix(diffuseColor.rgb,c*t,ro);' +
    'diffuseColor.rgb=mix(diffuseColor.rgb,colPiel*clamp(.85+l,.8,1.15),ma*(1.-cab));diffuseColor.rgb*=1.-.4*ro*(1.-smoothstep(.006,.014,abs(y-.99)));',
  ['attribute float aMano;varying float vMano;\n', 'vMano=aMano;']);
}
const COL_GENTE = {
  /* puestero viejo: poncho pardo con dos listas y pañuelo al cuello */
  Anselmo(e) {
    colRopa(e, { saco: 0x54453a, camisa: 0xb7ad96, pant: 0x2f2a24 });
    colMalla(e, 'poncho', (B, S) => { colParche(B, S, 32, 12, (u, v) => { const a = u * 2 * PI, cos = Math.pow(Math.abs(Math.cos(a)), 1.5), hem = 1.12 - .24 * cos, y = lerp(1.61, hem, v), o = Math.min(1.45, y); return [[0, o, -.015], [Math.sin(a), (y - o) * 6, Math.cos(a)]]; }, (u, v) => (v > .7 && v < .78) || (v > .84 && v < .88) ? 0x2a1e18 : v > .93 ? 0xb29a6c : 0x6d573d, (u, v) => .022 + .03 * v + .011 * Math.sin(u * PI * 20) * v, 0, .34);
      colBufanda(B, S, 0x8a2e28, .02); }, 90);
  },
  /* telefonista: vestido de manga larga, sin delantal, cuello blanco, auricular de vincha y micrófono de pecho */
  Elvira(e) {
    colRopa(e, { saco: 0x5a3440, camisa: 0x5a3440, pant: 0x3a2a30, piel: 0xc69a80 });
    for (const m of e.g.H.b.children) if (m.isMesh && m.material.color) { const c = m.material.color.getHex(); m.material.color.setHex(c === 0xe8e4d8 ? (m.geometry.parameters.height < .1 ? 0x241a1c : 0x4a2a34) : 0x4a2a34); if (m.geometry.parameters.openEnded && m.geometry.parameters.thetaLength < 3) m.visible = false; }
    /* sentada: la pollera se recoge y el género cubre los muslos (si no, las piernas la atravesaban) */
    const H = e.g.H, m = new T.MeshLambertMaterial({ color: 0x4a2a34 }), L = e.g.H.L; e.colFalda = { larga: H.b.children.filter((q) => q.isMesh), muslos: ['R', 'L'].map((k, i) => { const g = new T.CylinderGeometry(.105, .082, L[k].c * 1.04, 10); g.propia = 1; const q = new T.Mesh(g, m); q.position.y = -L[k].c / 2; q.visible = false; H['l' + (i + 1)].add(q); return q; }) };
    colMalla(e, 'elvira', (B, S, J) => {
      for (const s of [-1, 1]) colParche(B, S, 6, 2, (u, v) => { const a = s * lerp(.12, 1.25, u); return colCirc(0, 1.585 - v * .045 - (1 - u) * .045, -.015, a); }, 0xe6e0d0, .012, 1, .2);
      const cy = J.neck[1] + .125, hz = J.headZ * .6; /* vincha por arriba de la cabeza y auricular en la oreja izquierda */
      colCinta(B, S, colTramo(18, (u) => { const a = lerp(-.15, PI + .15, u); return [[0, cy, hz - .02], [Math.cos(a), Math.sin(a), 0]]; }), .018, 0x17171a, .022, 0, .3);
      const o = colRayo(colSup(e), [0, cy - .005, hz - .02], [1, 0, 0], 0, .3); if (o) { colPieza(B, 'hd', gC, 0x141416, o.p[0] + .028, o.p[1], o.p[2], .082, .03, .082, 0, 0, HP); colPieza(B, 'hd', gC, 0x9a7c48, o.p[0] + .046, o.p[1], o.p[2], .045, .01, .045, 0, 0, HP); }
      colPieza(B, 'ch', colCaja(), 0x1c1c20, 0, 1.335, .175, .085, .075, .04);
      colPieza(B, 'ch', gC, 0x1c1c20, 0, 1.40, .185, .022, .1, .022, .5); colPieza(B, 'ch', gC, 0x9a7c48, 0, 1.455, .215, .055, .035, .055, 1.05);
      colCinta(B, S, colTramo(8, (u) => { const a = u * 2 * PI; return colCirc(0, 1.575 - .2 * Math.max(0, Math.cos(a)), -.015, a); }), .012, 0x101012, .016, 0, .3);
    }, 60);
  },
  /* farero: capote azul cruzado hasta medio muslo, botones de bronce, bufanda gris y pipa */
  Ciriaco(e) {
    colRopa(e, { saco: 0x1c2636, camisa: 0x1c2636, pant: 0x2c2a26 });
    const H = e.g.H, f = new T.Mesh(new T.CylinderGeometry(.17, .245, .36, 16, 1, true, .12, 2 * PI - .24), new T.MeshLambertMaterial({ color: 0x1c2636, side: T.DoubleSide })); f.geometry.propia = 1; f.position.set(0, -.11, -.005); f.scale.set(1.08, 1, .86); H.b.add(f);
    colMalla(e, 'ciriaco', (B, S, J) => {
      colBufanda(B, S, 0x8d8a82, .01);
      for (const x of [-.07, .07]) for (const y of [1.40, 1.30, 1.20, 1.10]) colParche(B, S, 1, 1, (u, v) => [[x + (u - .5) * .028, y - v * .028, -.01], [0, 0, 1]], 0xc9a254, .016, 0, .4);
      colCinta(B, S, colTramo(24, (u) => colCirc(0, 1.015, -.01, u * 2 * PI)), .05, 0x14100c, .02, 1, .3);
      const o = colRayo(colSup(e), [0, J.neck[1] + .062, 0], [.25, 0, 1], 0, .3); if (o) { colPieza(B, 'hd', gC, 0x3a2418, o.p[0] + .02, o.p[1] - .012, o.p[2] + .045, .014, .1, .014, HP - .3, .35); colPieza(B, 'hd', gC, 0x5a3420, o.p[0] + .037, o.p[1] - .012, o.p[2] + .095, .042, .055, .042); }
    }, 60);
  }
};

/* ------------------------------------------------ enganches */
function colViste(e) {
  e.col = []; if (e.fac === 'civ') { const f = COL_GENTE[e.n]; if (f) { if (e.pl) e.pl.viejo = 0; e.colViejo = e.n !== 'Elvira'; f(e); } return; }
  const v = (k) => plAz(e.id, k), q = e.n ? .3 : 1; e.g.scale.x *= 1 + (v(66) - .5) * .07 * q; e.g.scale.y *= 1 + (v(67) - .5) * .06 * q; e.g.scale.z *= 1 + (v(66) - .5) * .07 * q;
  if (esArg(e.fac)) { colParacaidista(e); if (COL_T.cabina === MUN.g) { colSalto(e, true); if (e.modo === 'sent') e.x *= .9; e.g.position.x = e.x; } }
  else if (e.uni === 'gua_c') colGuardia(e); else if (e.uni === 'uru_mar') colMarinero(e); else if (e.uni !== 'uru_of') colUruguayo(e);
}
{ const s0 = soldado; soldado = function (uni, x, z, o) {
    if (!colActivo()) return s0(uni, x, z, o);
    /* las caras se reparten en ronda: dos de la misma patrulla no salen con la misma */
    const U = UNI[uni]; let c = null; if (U && U.c.length > 1 && (U.pr || !PROPIOS.test(uni))) { c = U.c; U.c = [c[(COL_T.rot[uni] = (COL_T.rot[uni] || 0) + 1) % c.length]]; }
    const e = s0(uni, x, z, o); if (c) U.c = c; colViste(e); return e;
  };
  const k0 = kitPara; kitPara = function (e) { return e.uni === 'uru_mar' ? 'u_guardia' : k0(e); };
  const p0 = posar; posar = function (e, dt) {
    p0(e, dt); if (!e.col || e.muerto) return; const l = e.lej === undefined ? 0 : e.lej, k = [.6, .8, 1][CAL.v]; for (const [m, d] of e.col) m.visible = l < d * k;
    const F = e.colFalda; if (F) { const s = e.modo === 'sent'; if (s !== F.s) { F.s = s; for (const q of F.muslos) q.visible = s; for (const q of F.larga) { if (q.userData.y0 === undefined) { q.userData.y0 = q.position.y; q.userData.h = q.scale.y; } const h = q.geometry.parameters.height; if (h > .5) { q.scale.y = q.userData.h * (s ? .34 : 1); q.position.y = q.userData.y0 + (s ? h * .33 : 0); } } } }
    if (e.colViejo && !e.ag) e.g.H.ch.quaternion.multiply(_plq.setFromAxisAngle(_plx.set(1, 0, 0), .07));
  };
  /* en el aire, igual; al tocar el suelo se lo sacan */
  const c0 = colPara; colPara = function (uni, x, z, h, o) { o = Object.assign({}, o); const fn = o.fn; o.fn = (w) => { if (w.e) colSalto(w.e, false); if (fn) fn(w); }; const q = c0(uni, x, z, h, o); if (q.e && colActivo()) colSalto(q.e, true); return q; };
}
