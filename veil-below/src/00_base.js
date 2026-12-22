/* BASE · utilidades, carga de GLB incrustados, material con luz horneada. Three.js r128. */
'use strict';
try { window.createImageBitmap = undefined; } catch (e) { }   /* GLTFLoader usa <img> en vez de fetch(blob:), que algunos visores bloquean */
const T = THREE, $ = (q) => document.querySelector(q), PI = Math.PI, HP = PI / 2;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k, hyp = Math.hypot;
let _sem = 1889; const semilla = (n) => { _sem = n | 0; }, rs = () => { _sem = (_sem + 0x6D2B79F5) | 0; let t = Math.imul(_sem ^ _sem >>> 15, 1 | _sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = Math.random, elige = (a, r) => a[(r || R)() * a.length | 0], angD = (a, b) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };
const n3 = (x, y, z) => { const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return h - Math.floor(h); };
function ruido(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), L = lerp; return L(L(L(n3(X, Y, Z), n3(X + 1, Y, Z), u), L(n3(X, Y + 1, Z), n3(X + 1, Y + 1, Z), u), v), L(L(n3(X, Y, Z + 1), n3(X + 1, Y, Z + 1), u), L(n3(X, Y + 1, Z + 1), n3(X + 1, Y + 1, Z + 1), u), v), w); }

/* ------------------------------------------------------------------ calidad */
const CAL = { v: 1, px: 1.25, lejos: 46, sombra: false };
function calidad(v) { CAL.v = v; CAL.px = [.8, 1.25, 2][v]; CAL.lejos = [40, 56, 70][v]; CAL.sombra = v === 2; }

/* ------------------------------------------------------------------ luz: cada vértice guarda cálida / fría / día; los uniformes las mezclan */
const LUZ = { uCal: { value: new T.Color(1.15, .62, .27) }, uFri: { value: new T.Color(.16, .62, .74) }, uDia: { value: new T.Color(.95, .93, .82) }, uBase: { value: new T.Color(.062, .070, .086) } };
function parche(m, amb) {
  m.userData.uAmb = { value: new T.Color(0, 0, 0) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, LUZ); s.uniforms.uAmb = m.userData.uAmb;
    if (!amb) { s.vertexShader = 'attribute vec3 bk;varying vec3 vBk;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBk=bk;'); }
    s.fragmentShader = (amb ? 'uniform vec3 uAmb;' : 'varying vec3 vBk;') + 'uniform vec3 uCal,uFri,uDia,uBase;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*(uBase+' + (amb ? 'uAmb.x*uCal+uAmb.y*uFri+uAmb.z*uDia' : 'vBk.x*uCal+vBk.y*uFri+vBk.z*uDia') + ');');
  };
  m.customProgramCacheKey = () => amb ? 'veloA' : 'veloB'; return m;
}
function matPhong(o, amb) { return parche(new T.MeshPhongMaterial(Object.assign({ specular: 0x0c0c0c, shininess: 12 }, o)), amb); }

/* ------------------------------------------------------------------ carga */
const GLB = {}, PIEZA = {};
async function bytes(id) {
  const b = atob(document.getElementById('glb_' + id).textContent.trim()), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  document.getElementById('glb_' + id).remove();
  return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
async function cargarGLB(id) {
  const ab = await bytes(id), ld = new T.GLTFLoader(), g = await new Promise((a, b) => ld.parse(ab, '', a, b));
  g.scene.traverse((o) => {
    if (!o.isMesh) return; const v = o.material, map = v.map; if (map) { map.encoding = T.LinearEncoding; map.anisotropy = 2; }
    o.material = matPhong({ map, color: 0xffffff, skinning: !!o.isSkinnedMesh, side: v.side, alphaTest: v.alphaTest || 0, vertexColors: id === 'armas_fuego' && !!o.geometry.attributes.color }, true); if (id === 'armas_fuego') { o.material.specular.setHex(0x3c3c3c); o.material.shininess = 34; } o.material.name = v.name;
    if (/^correas/.test(o.name)) { o.material.polygonOffset = true; o.material.polygonOffsetFactor = -4; o.material.polygonOffsetUnits = -40; }
    o.frustumCulled = !o.isSkinnedMesh;
  });
  GLB[id] = g.scene; return g.scene;
}
/* el escudo de la plancha trae una correa suelta por encima del disco: se recorta */
function soloDisco(g) { const p = g.attributes.position, I = [], x = g.index, A = -.57, B = .07; for (let i = 0; i < x.count; i += 3) { const t = [0, 1, 2].map((k) => x.getX(i + k)); if (t.some((v) => p.getY(v) < B && p.getY(v) > A)) I.push(...t); } for (let i = 0; i < p.count; i++) p.setY(i, Math.min(B, Math.max(A, p.getY(i)))); g.setIndex(I); g.translate(0, .25, 0); }
/* pieza suelta de una plancha: base en y=0, centrada, geometría propia */
function registrar(id, nombres) { GLB[id].updateMatrixWorld(true); GLB[id].traverse((o) => { if (!o.isMesh || nombres && !nombres.includes(o.name)) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); if (id === 'plancha_equipo' && o.name === 'escudo') soloDisco(g); g.computeBoundingBox(); const b = g.boundingBox; if (!/^(espada|hacha|hacha_drun|martillo|ballesta|pistola|escudo|revolver.*|mannlicher.*|sten.*)$/.test(o.name)) g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.computeBoundingBox(); PIEZA[o.name] = { geo: g, mat: o.material, map: o.material.map }; }); }
function malla(n) { const p = PIEZA[n]; if (!p) throw Error('pieza ' + n); if (p.fn) return p.fn(); const m = new T.Mesh(p.geo, p.mat.clone()); parche(m.material, true); return m; }
/* geometrías unidas con color por vértice: [[geo, color, x,y,z, rx,ry,rz, sx,sy,sz]…] */
function unir(L) {
  const P = [], N = [], C = [], I = [], U = []; let v = 0; const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), nm = new T.Matrix3(), a = new T.Vector3(), c = new T.Color();
  for (const [g, col, x, y, z, rx, ry, rz, sx, sy, sz] of L) { M.compose(new T.Vector3(x || 0, y || 0, z || 0), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx || 1, sy || sx || 1, sz || sx || 1)); nm.getNormalMatrix(M); c.setHex(col);
    const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).applyMatrix4(M); P.push(a.x, a.y, a.z); a.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(a.x, a.y, a.z); const k = .9 + .2 * n3(i, v, 3); C.push(c.r * k, c.g * k, c.b * k); U.push(0, 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + v); else for (let i = 0; i < p.count; i++) I.push(i + v); v += p.count; }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T.Float32BufferAttribute(C, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); return G;
}
const gB = new T.BoxGeometry(1, 1, 1), gC = new T.CylinderGeometry(.5, .5, 1, 10), gC6 = new T.CylinderGeometry(.5, .5, 1, 6), gK = new T.ConeGeometry(.5, 1, 8), gS = new T.SphereGeometry(.5, 10, 7), gT = new T.TorusGeometry(.5, .08, 5, 14);
const mColor = () => matPhong({ vertexColors: true, specular: 0x1a1a18, shininess: 20 }, true);
function proced(n, L) { const g = unir(L); g.computeBoundingBox(); PIEZA[n] = { geo: g, mat: mColor() }; }
function piezasPropias() {   /* lo que no está en las planchas: piezas chicas por código */
  proced('lanza', [[gC6, 0x5c6a58, 0, .1, 0, 0, 0, 0, .035, 2.3, .035], [gK, 0xa8aca0, 0, 1.42, 0, 0, 0, 0, .1, .38, .035], [gC6, 0xb09848, 0, 1.22, 0, 0, 0, 0, .06, .08, .06], [gC6, 0x3c2c1e, 0, -.1, 0, 0, 0, 0, .045, .4, .045]]);
  proced('diapason', [[gC, 0x6a9a88, 0, .12, 0, 0, 0, 0, .05, .24, .05], [gB, 0x6a9a88, 0, .25, 0, 0, 0, 0, .2, .05, .05], [gB, 0x88b8a4, -.085, .47, 0, 0, 0, 0, .035, .44, .05], [gB, 0x88b8a4, .085, .47, 0, 0, 0, 0, .035, .44, .05], [gS, 0x6fe0e8, 0, .02, 0, 0, 0, 0, .08]]);
  proced('saco', [[gS, 0x7a6644, 0, .11, 0, 0, 0, 0, .3, .24, .26], [gC6, 0x5a4830, 0, .24, 0, 0, 0, 0, .1, .08, .1]]);
  proced('piedra', [[new T.DodecahedronGeometry(.5), 0x6c5a50, 0, .1, 0, .3, .4, 0, .3, .22, .26], [new T.DodecahedronGeometry(.5), 0x8a5238, .12, .06, .1, 1, .4, 0, .15]]);
  proced('lingote', [[gB, 0xa8623c, 0, .05, 0, 0, .2, 0, .3, .09, .13], [gB, 0xb87048, .02, .13, .01, 0, -.2, 0, .28, .08, .12]]);
  proced('discos', [[gC, 0x9a8a50, 0, .02, 0, 0, 0, 0, .16, .025, .16], [gC, 0x7a8a60, .06, .05, .05, .2, 0, 0, .16, .025, .16], [gC, 0xa89858, -.08, .02, .1, 0, 0, .1, .15, .025, .15]]);
  proced('disco', [[gC, 0x5a8a74, 0, .16, 0, HP, 0, 0, .32, .05, .32], [gT, 0xb09848, 0, .16, .03, 0, 0, 0, .24], [gT, 0x9ad0c0, 0, .16, .03, 0, 0, 0, .13]]);
  proced('papel', [[gB, 0xcfc09a, 0, .015, 0, 0, .3, 0, .26, .012, .34], [gB, 0xb8a880, .04, .03, .02, 0, -.1, 0, .24, .01, .32]]);
  proced('frasco', [[gC, 0x3a8aa0, 0, .09, 0, 0, 0, 0, .12, .18, .12], [gC, 0x8a7a60, 0, .21, 0, 0, 0, 0, .05, .08, .05]]);
  proced('engranaje', [[gC, 0x8a7a48, 0, .05, 0, 0, 0, 0, .34, .08, .34]].concat([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [gB, 0x9a8a54, Math.cos(i * PI / 4) * .19, .05, Math.sin(i * PI / 4) * .19, 0, -i * PI / 4, 0, .08, .08, .07])));
  proced('bengala', [[gC, 0xa03424, 0, .03, 0, 0, 0, HP, .05, .3, .05], [gC, 0xd8d0b8, .16, .03, 0, 0, 0, HP, .052, .04, .052]]);
  proced('virote', [[gC6, 0x6a5034, 0, 0, 0, HP, 0, 0, .014, .42, .014], [gK, 0xa8aca8, 0, 0, .23, HP, 0, 0, .03, .08, .03], [gB, 0x9a3a2a, 0, 0, -.18, 0, 0, .7, .06, .004, .07]]);
  proced('pico', [[gC6, 0x3a3a40, 0, .02, 0, 0, 0, HP, .035, .7, .035], [gB, 0x4a4a50, .36, .04, 0, 0, 0, .5, .1, .03, .06]]);
  proced('g_mina', [[gS, 0x5a4a34, 0, .02, 0, 0, 0, 0, .27, .24, .3], [gC, 0x4a3c2a, 0, 0, .01, 0, 0, 0, .34, .02, .38], [gC, 0xe8dcc0, 0, .1, .14, .3, 0, 0, .035, .1, .035]]);
  proced('g_ala', [[gC, 0x2e2a26, 0, 0, 0, 0, 0, 0, .46, .02, .48], [gC, 0x35302a, 0, .07, 0, 0, 0, 0, .25, .15, .28], [gC, 0x6a4a2c, 0, .025, 0, 0, 0, 0, .262, .035, .29]]);
  proced('g_boina', [[gS, 0x39404a, .03, .02, -.01, 0, 0, .18, .33, .14, .34]]);
}
/* luz suave aditiva y sombra de contacto */
function texRad(a, b) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }
let TXS, TXG; const gQ = new T.PlaneGeometry(1, 1);
function sombra(r) { const m = new T.Mesh(gQ, new T.MeshBasicMaterial({ map: TXS, transparent: true, depthWrite: false, opacity: .6 })); m.rotation.x = -HP; m.scale.set(r * 2, r * 2, 1); m.renderOrder = 2; return m; }
function brillo(col, r, op) { const s = new T.Sprite(new T.SpriteMaterial({ map: TXG, color: col, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: op === undefined ? 1 : op, fog: false })); s.scale.setScalar(r); return s; }
/* agrega geometría con textura de atlas a un montón estático */
class Monton {
  constructor() { this.b = {}; }
  pon(p, x, y, z, ry, s, hund, rx) {
    const P = PIEZA[p], k = P.map ? P.map.uuid : 'col', B = this.b[k] || (this.b[k] = { map: P.map, p: [], n: [], u: [], c: [], i: [], v: 0 }), g = P.geo, a = g.attributes, M = new T.Matrix4().compose(new T.Vector3(x, y - (hund || 0), z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, 0, 'YXZ')), new T.Vector3(s, s, s)), nm = new T.Matrix3().getNormalMatrix(M), v = new T.Vector3();
    for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(M); B.p.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); B.n.push(v.x, v.y, v.z); B.u.push(a.uv.getX(i), a.uv.getY(i)); a.color ? B.c.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)) : B.c.push(1, 1, 1); }
    if (g.index) for (let i = 0; i < g.index.count; i++) B.i.push(g.index.getX(i) + B.v); else for (let i = 0; i < a.position.count; i++) B.i.push(B.v + i); B.v += a.position.count;
  }
  caja(x, y, z, w, h, d, ry, rx, rz, col) {   /* caja de madera: la veta corre por el eje largo */
    const P = PIEZA.viga, k = P.map.uuid, B = this.b[k] || (this.b[k] = { map: P.map, p: [], n: [], u: [], c: [], i: [], v: 0 }), a = gB.attributes, M_ = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new T.Vector3(1, 1, 1)), v = new T.Vector3(), q = [w, h, d], e = w >= h && w >= d ? 0 : h >= d ? 1 : 2, c = new T.Color(col), o = n3(x, y, z), t = .82 + o * .3;
    for (let i = 0; i < 24; i++) { const l = [a.position.getX(i) * w, a.position.getY(i) * h, a.position.getZ(i) * d], n = [a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)], f = n[0] ? 0 : n[1] ? 1 : 2, r = [0, 1, 2].filter((j) => j !== f), L = r.includes(e) ? e : r[0], S = r.find((j) => j !== L); v.set(...l).applyMatrix4(M_); B.p.push(v.x, v.y, v.z); v.set(...n).transformDirection(M_); B.n.push(v.x, v.y, v.z); B.u.push(l[S] / .55 + o * 7, l[L] / 1.6 + o * 3); B.c.push(c.r * t, c.g * t, c.b * t); }
    for (let i = 0; i < 36; i++) B.i.push(gB.index.getX(i) + B.v); B.v += 24;
  }
  mallas() { return Object.values(this.b).map((B) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(B.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(B.c, 3)); g.setIndex(B.i); return new T.Mesh(g, matPhong({ map: B.map || null, vertexColors: true })); }); }
}
