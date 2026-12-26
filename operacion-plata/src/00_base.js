/* BASE · utilidades y carga de los modelos horneados del inventario (assets/modelos.*). Three.js r128. */
'use strict';
try { window.createImageBitmap = undefined; } catch (e) { }
const T = THREE, $ = (q) => document.querySelector(q), PI = Math.PI, HP = PI / 2;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, hyp = Math.hypot, sgn = Math.sign;
let _sem = 1938; const semilla = (n) => { _sem = n | 0; }, rs = () => { _sem = (_sem + 0x6D2B79F5) | 0; let t = Math.imul(_sem ^ _sem >>> 15, 1 | _sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = Math.random, ra = (a, b) => a + (b - a) * R(), rsa = (a, b) => a + (b - a) * rs(), elige = (a, r) => a[(r || R)() * a.length | 0], angD = (a, b) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };
const n3 = (x, y, z) => { const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return h - Math.floor(h); };
const n2 = (x, z) => { const X = Math.floor(x), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), w = f(z - Z); return lerp(lerp(n3(X, 0, Z), n3(X + 1, 0, Z), u), lerp(n3(X, 0, Z + 1), n3(X + 1, 0, Z + 1), u), w); };
const tramo = (k, a, b) => { k = cl((k - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, ida = (k, a, b, c, d) => tramo(k, a, b) * (1 - tramo(k, c, d)), acerca = (v, a, d) => v < a ? Math.min(a, v + d) : Math.max(a, v - d);
const V3 = (a, b, c) => Array.isArray(a) ? new T.Vector3(a[0], a[1], a[2]) : new T.Vector3(a, b, c);
const CAL = { v: 1, px: 1.25 }; function calidad(v) { CAL.v = v; CAL.px = [.8, 1.25, 1.9][v]; if (typeof LUZ !== 'undefined') { LUZ.no = 0; calidadLuz(); } }
let RELOJ = 0, CUADRO = 0;

/* ------------------------------------------------------------------ carga */
const MOD = {}, TEX = [], MAT = {}; let CAB = null, BIN = null;
const texto = (id) => { const e = document.getElementById(id), t = e.textContent.trim(); e.remove(); return t; };
async function inflar(id) { const b = atob(texto(id)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }
async function cargarModelos(av) {
  BIN = await inflar('d_bin'); CAB = JSON.parse(new TextDecoder().decode(await inflar('d_cab'))); /* de lejos (o sin el archivo) la copia liviana del Mauser 1908 y de la ZB es la del Mauser corto y la Madsen: comparten empuñadura */ /* infantería uruguaya con textura propia: tres copias del mismo cuerpo */ for (const k of ['1', '2', 'M']) CAB['s_TommyU' + k] = Object.assign({}, CAB.s_Tommy3, { piel: Object.assign({}, CAB.s_Tommy3.piel), J: JSON.parse(JSON.stringify(CAB.s_Tommy3.J)) }); CAB.m_mau08 = CAB.mauser3; CAB.m_zb30 = CAB.q_madsen; CAB.m_mp34 = CAB.subfusil3; av(.2);
  const L = [...document.querySelectorAll('script[data-tex]')]; await Promise.all(L.map((s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; TEX[+s.dataset.tex] = t; s.remove(); ok(); }; i.onerror = no; i.src = 'data:image/' + (s.dataset.m || 'jpeg') + ';base64,' + s.textContent.trim(); }))); av(.35);
}
function geoDe(m) {   /* descuantiza una malla */
  if (m.g) return m.g; const g = new T.BufferGeometry(), n = m.n, P = new Uint16Array(BIN, m.P, n * 3), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = m.lo[i % 3] + P[i] / 65535 * m.es[i % 3];
  g.setAttribute('position', new T.BufferAttribute(p, 3)); const N = new Int8Array(BIN, m.N, n * 3), nn = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) nn[i] = N[i] / 127; g.setAttribute('normal', new T.BufferAttribute(nn, 3)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(BIN, m.C, n * 3), 3, true));
  if (m.U !== undefined) { const U = new Int16Array(BIN, m.U, n * 2), u = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) u[i] = U[i] / 32767 * m.um; g.setAttribute('uv', new T.BufferAttribute(u, 2)); } else g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
  if (m.J !== undefined) { g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(new Uint8Array(BIN, m.J, n * 4)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(BIN, m.W, n * 4), 4, true)); }
  g.setIndex(new T.BufferAttribute(n < 65536 ? new Uint16Array(BIN, m.I, m.k) : new Uint32Array(BIN, m.I, m.k), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return m.g = g;
}
/* materiales compartidos: 'c' color por vértice · 't3' textura 3 · 'vidrio' */
function mat(k, tono) { const id = k + (tono ? (k[0] === 'o' ? '#' : '') + tono : ''); if (MAT[id]) return MAT[id]; if (MAT[k] && MAT[k]._o) { const m = MAT[id] = tinte(MAT[k], tono); return m; } const o = { vertexColors: true }; if (k === 'vidrio') Object.assign(o, { transparent: true, opacity: .45 }); else if (/^t\d+$/.test(k)) o.map = TEX[+k.slice(1)]; else if (LIENZO[k]) o.map = LIENZO[k]; if (HOJAS.has(k)) Object.assign(o, { alphaTest: .42 }); if (tono) o.color = tono; MAT[id] = new T.MeshLambertMaterial(o); if (HOJAS.has(k)) MAT[id].defines = { LZ_HOJA: 1 }; return MAT[id]; }
const LIENZO = {}, HOJAS = new Set(['fronda', 'fronda2', 'abanico', 'junco', 'pajon', 't71', 't72', 't75']);   /* follaje recortado */
function modelo(n, tono) {   /* copia con partes móviles: grupo.p.<parte> */
  const M = CAB[n]; if (!M) throw Error('modelo ' + n); const P = {}, G = new T.Group(); for (const q of M.p) { const o = q.pa ? new T.Group() : G; if (q.pa) { o.position.fromArray(q.t); o.quaternion.fromArray(q.q); P[q.pa].add(o); } P[q.n] = o; for (const m of q.m) o.add(new T.Mesh(geoDe(m), mat(m.m, tono))); } G.p = P; return G;
}
function tamano(n) { if (CAB[n].bb) return CAB[n].bb; const b = new T.Box3().setFromObject(modelo(n)); return CAB[n].bb = b; }
/* cuerpo de un solo golpe: geometrías con color por vértice [[geo,color,x,y,z,rx,ry,rz,sx,sy,sz]…] */
function unir(L) {
  const P = [], N = [], C = [], I = [], U = []; let v = 0; const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), nm = new T.Matrix3(), a = new T.Vector3(), c = new T.Color();
  for (const [g, col, x, y, z, rx, ry, rz, sx, sy, sz] of L) { M.compose(new T.Vector3(x || 0, y || 0, z || 0), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx || 1, sy || sx || 1, sz || sx || 1)); nm.getNormalMatrix(M); c.setHex(col);
    const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).applyMatrix4(M); P.push(a.x, a.y, a.z); a.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(a.x, a.y, a.z); C.push(c.r, c.g, c.b); U.push(0, 0); }
    const inv = M.determinant() < 0; if (g.index) for (let i = 0; i < g.index.count; i += 3) { const t = [g.index.getX(i) + v, g.index.getX(i + 1) + v, g.index.getX(i + 2) + v]; I.push(t[0], t[inv ? 2 : 1], t[inv ? 1 : 2]); } else for (let i = 0; i < p.count; i++) I.push(i + v); v += p.count; }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T.Float32BufferAttribute(C, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); return G;
}
const gB = new T.BoxGeometry(1, 1, 1), gC = new T.CylinderGeometry(.5, .5, 1, 14), gC6 = new T.CylinderGeometry(.5, .5, 1, 6), gCh = new T.CylinderGeometry(.5, .5, 1, 10, 1, true), gK = new T.ConeGeometry(.5, 1, 8), gS = new T.SphereGeometry(.5, 12, 8), gS2 = new T.SphereGeometry(.5, 14, 6, 0, 2 * PI, 0, HP), gT = new T.TorusGeometry(.5, .08, 6, 18), gQ = new T.PlaneGeometry(1, 1);
const meshU = (L, m) => new T.Mesh(unir(L), m || mat('c'));
/* prisma con perfil lateral [z,y] a lo ancho de x: chapas inclinadas de los blindados */
function prisma(perf, w, w2) { const s = new T.Shape(perf.map((q) => new T.Vector2(q[0], q[1]))), g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.rotateY(-HP); const p = g.attributes.position; g.translate(.5, 0, 0); if (w2) { const ys = perf.map((q) => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys); for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * lerp(w, w2, (p.getY(i) - y0) / (y1 - y0))); } else for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * w); g.computeVertexNormals(); return g; }
function liberar(o) { o.traverse((c) => { if (c.geometry && c.geometry.propia) c.geometry.dispose(); }); }
const _vc = new T.Vector3();
/* el revelado: contraste suave, luces cálidas, sombras frías y altas luces que no se queman. Lo usan los objetos, el cielo, el mar y el humo, así el horizonte no se corta */
const GRADO = 'vec3 lzG(vec3 c){float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.05);c*=mix(vec3(.94,.985,1.06),vec3(1.035,1.01,.965),smoothstep(.08,.7,l));c=max(c,0.);c=mix(c,c*c*(3.-2.*min(c,1.)),.2);vec3 h=max(c-.74,0.);return min(c,.74)+.26*(1.-exp(-h/.26));}\n';
