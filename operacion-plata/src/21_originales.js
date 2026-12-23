/* MODELOS ORIGINALES · los GLB de la tercera tanda van tal cual los publicó cada autor: toda la malla, todas las texturas y sus materiales (color, relieve, rugosidad, metal).
   Son archivos aparte (modelos/*.glb) y cada misión baja solo los suyos. Acá únicamente se los lleva a la escala y la orientación del juego.
   Si un archivo no se puede bajar (sin conexión, o el HTML suelto) queda la copia liviana que viene adentro del HTML con el mismo nombre. */
'use strict';
const ORI = { def: null, f: {}, on: {}, liv: {}, pend: 0, total: 0, falla: 0, usa: {}, env: null, listo: true };
const ORI_T = (() => { const e = document.getElementById('d_orig'); const t = e ? JSON.parse(e.textContent) : {}; e && e.remove(); return t; })();
/* material del autor en este motor, que trabaja con los colores sin pasar a lineal */
function matOri(m) {
  if (m._o) return m; m._o = 1; for (const k of ['map', 'emissiveMap', 'specularMap']) if (m[k]) { m[k].encoding = T.LinearEncoding; m[k].anisotropy = 4; } /* el autor nombró estos dos colores pero el archivo los trae vacíos (blanco puro) */ const cn = { m_0134_DimGray: 0x5a6064, m_0137_Black: 0x1a1c1e }[m.name]; cn && !m.map ? m.color.setHex(cn) : m.color && m.color.convertLinearToSRGB(); m.emissive && m.emissive.convertLinearToSRGB(); if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = .32; m.depthWrite = false; } if (m.vertexTangents) { m.vertexTangents = false; m.normalScale && (m.normalScale.y *= -1); }
  if (Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile')) { const f = m.onBeforeCompile; m.onBeforeCompile = function (s, r) { f.call(this, s, r); Object.assign(s.uniforms, LUZ.U); }; } m.envMap = ORI.env; m.envMapIntensity = .38; return m;
}
/* malla final de un nombre: partes elegidas, llevadas a su lugar y unidas por material, sin perder un triángulo */
function armaOri(n) {
  const D = ORI_T[n], F = ORI.f[D.f], L = []; F.sc.updateMatrixWorld(true); F.sc.traverse((o) => { if (o.isMesh) L.push(o); }); const E = new T.Matrix4().set(...D.e[0], 0, ...D.e[1], 0, ...D.e[2], 0, 0, 0, 0, 1), W = new T.Matrix4(), nm = new T.Matrix3(), a = new T.Vector3(), b = new T.Box3(), G = new Map();
  for (const o of D.m ? D.m.map((i) => L[i]) : L) {
    const A = o.geometry.attributes, p = A.position, N = p.count, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), sk = o.isSkinnedMesh, S = sk && o.skeleton.bones.map((h, i) => new T.Matrix4().multiplyMatrices(h.matrixWorld, o.skeleton.boneInverses[i])); if (!A.normal) o.geometry.computeVertexNormals(); W.multiplyMatrices(E, o.matrixWorld); nm.getNormalMatrix(W);
    for (let i = 0; i < N; i++) { if (sk) { const e = W.elements.fill(0); let s = 0; for (const k of ['getX', 'getY', 'getZ', 'getW']) { const w = A.skinWeight[k](i), h = S[A.skinIndex[k](i)]; if (!w || !h) continue; s += w; for (let q = 0; q < 16; q++) e[q] += h.elements[q] * w; } for (let q = 0; q < 16; q++) e[q] /= s || 1; W.multiply(o.bindMatrix).premultiply(E); nm.getNormalMatrix(W); } a.fromBufferAttribute(p, i).applyMatrix4(W); P.set([a.x, a.y, a.z], i * 3); a.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); Q.set([a.x, a.y, a.z], i * 3); }
    const x = o.geometry.index, K = x ? x.count : N, inv = !sk && o.matrixWorld.determinant() < 0; let I = new Uint32Array(K); for (let i = 0; i < K; i++) I[i] = x ? x.getX(i) : i; if (inv) for (let i = 0; i < K; i += 3) { const q = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = q; }
    if (D.y) {   /* solo las piezas sueltas cuyo punto más bajo cae en ese rango: el pie por un lado, el arma por otro */
      const V = new Map(), R_ = [], h = (i) => { while (R_[i] !== i) i = R_[i] = R_[R_[i]]; return i; }, id = new Int32Array(N); for (let i = 0; i < N; i++) { const k = P[i * 3].toFixed(4) + P[i * 3 + 1].toFixed(4) + P[i * 3 + 2].toFixed(4); let q = V.get(k); if (q === undefined) { V.set(k, q = R_.length); R_.push(q); } id[i] = q; } for (let i = 0; i < K; i += 3) { const q = h(id[I[i]]); R_[h(id[I[i + 1]])] = q; R_[h(id[I[i + 2]])] = q; } const Y = {}; for (let i = 0; i < K; i++) { const q = h(id[I[i]]); Y[q] = Math.min(Y[q] === undefined ? 1e9 : Y[q], P[I[i] * 3 + 1]); }
      I = I.filter((v) => { const y = Y[h(id[v])]; return y >= D.y[0] && y < D.y[1]; }); if (!I.length) continue;
    }
    for (let i = 0; i < I.length; i++) b.expandByPoint(a.set(P[I[i] * 3], P[I[i] * 3 + 1], P[I[i] * 3 + 2])); const k = o.material.uuid, q = G.get(k) || G.set(k, { m: o.material, L: [], n: 0, k: 0 }).get(k); q.L.push({ P, Q, I, u: A.uv, c: A.color, N }); q.n += N; q.k += I.length;
  }
  const s = D.s || D.t[0] / (b.max.getComponent(D.t[1]) - b.min.getComponent(D.t[1])), c = D.b || [(b.min.x + b.max.x) / 2, D.cen ? (b.min.y + b.max.y) / 2 : b.min.y, (b.min.z + b.max.z) / 2], m = []; let j = 0;
  for (const q of G.values()) {
    const P = new Float32Array(q.n * 3), Q = new Float32Array(q.n * 3), U = new Float32Array(q.n * 2), C = new Uint8Array(q.n * 3).fill(255), I = new (q.n < 65536 ? Uint16Array : Uint32Array)(q.k); let v = 0, k = 0;
    for (const l of q.L) { for (let i = 0; i < l.N; i++) { for (let h = 0; h < 3; h++) P[(v + i) * 3 + h] = (l.P[i * 3 + h] - c[h]) * s; if (l.u) { U[(v + i) * 2] = l.u.getX(i); U[(v + i) * 2 + 1] = l.u.getY(i); } } Q.set(l.Q, v * 3); for (let i = 0; i < l.I.length; i++) I[k + i] = l.I[i] + v; v += l.N; k += l.I.length; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Q, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('color', new T.BufferAttribute(C, 3, true)); let M = matOri(q.m); if (M.skinning || M.morphTargets) { M = M.clone(); M.skinning = M.morphTargets = M.morphNormals = false; M._o = 1; } M.vertexColors = true; if (M.aoMap) g.setAttribute('uv2', g.attributes.uv); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); const id = 'o:' + D.f + ':' + n + ':' + j++; MAT[id] = M; m.push({ m: id, g });
  }
  /* de la escena del autor al tamaño del juego: lo usan las copias animadas */ F.E = new T.Matrix4().makeTranslation(-c[0] * s, -c[1] * s, -c[2] * s).multiply(new T.Matrix4().makeScale(s, s, s)).multiply(E); return { p: [{ n: 'raiz', pa: null, t: [0, 0, 0], q: [0, 0, 0, 1], m }], tri: m.reduce((t, x) => t + x.g.index.count / 3, 0), ori: 1 };
}
async function bajaOri(f) {
  if (ORI.f[f]) return ORI.f[f]; const r = await fetch('modelos/' + f + '.glb'); if (!r.ok) throw Error(f + ' ' + r.status); const ab = await r.arrayBuffer(); return new Promise((ok, mal) => new T.GLTFLoader().parse(ab, '', (g) => ok(ORI.f[f] = { sc: g.scene, an: g.animations }), mal));
}
function sueltaOri(n) {   /* vuelve a la copia liviana y libera la memoria de video */
  const M = CAB[n]; if (!M || !M.ori) return; for (const m of M.p[0].m) { m.g.dispose(); const x = MAT[m.m]; for (const k in x) if (x[k] && x[k].isTexture && x[k] !== ORI.env) x[k].dispose(); x.dispose(); delete MAT[m.m]; } CAB[n] = ORI.liv[n]; delete ORI.on[n];
}
/* deja cargados los modelos L y suelta los demás */
async function pideOri(L) {
  L = [...new Set(L || [])].filter((n) => ORI_T[n]); const v = ORI.v = (ORI.v || 0) + 1, F = new Set(L.map((n) => ORI_T[n].f)); for (const n in ORI.on) if (!L.includes(n)) sueltaOri(n); for (const f in ORI.f) if (!F.has(f)) delete ORI.f[f]; const H = L.filter((n) => !ORI.on[n]); ORI.listo = !H.length; ORI.total = H.length; ORI.pend = H.length; if (!H.length) return; hazEnv();
  let q = 0; const uno = async () => { while (q < H.length && v === ORI.v) { const n = H[q++]; try { await bajaOri(ORI_T[n].f); if (v !== ORI.v) return; if (!ORI.on[n]) { const M = armaOri(n), l = CAB[n]; if (l) { ORI.liv[n] = l; for (const k of ['col', 'cub']) if (l[k]) M[k] = l[k]; } CAB[n] = M; ORI.on[n] = 1; } } catch (e) { ORI.falla++; console.warn('original no disponible:', n, e.message || e); } ORI.pend--; } }; /* de a dos, para no llenar la memoria del teléfono */ await Promise.all([uno(), uno()]); if (v === ORI.v) ORI.listo = true;
}
/* reflejo del ambiente para los metales: cielo arriba y suelo abajo, según la hora */
function hazEnv() {
  if (!REN || !Object.keys(ORI_T).length) return; try { const s = new T.Scene(), g = new T.SphereGeometry(10, 16, 10), p = g.attributes.position, C = new Float32Array(p.count * 3), c = new T.Color(); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; c.copy(CIE.groundColor).lerp(CIE.color, tramo(y, -.15, .2)); if (y > .55) c.multiplyScalar(1 + (y - .55) * 1.3); C.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(C, 3)); const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false }); s.add(new T.Mesh(g, m)); const G = ORI.pm || (ORI.pm = new T.PMREMGenerator(REN)), t = G.fromScene(s, 0, .1, 50), v = ORI.rt; ORI.rt = t; ORI.env = t.texture; for (const k in MAT) if (k[0] === 'o') MAT[k].envMap = ORI.env; v && v.dispose(); g.dispose(); m.dispose(); } catch (e) { console.warn('sin reflejo de ambiente', e); }
}
/* bicho con la animación de su autor; sin el original queda quieto */
function animal(n, clip, v) {
  const F = ORI.on[n] && ORI.f[ORI_T[n].f], c = F && (F.an.find((a) => a.name === clip) || F.an[0]); if (!c) return modelo(n); const g = new T.Group(), i = new T.Group(), k = F.sc.clone(), A = [], B = []; F.sc.traverse((o) => A.push(o)); k.traverse((o) => B.push(o)); const M = new Map(A.map((o, j) => [o, B[j]])); A.forEach((o, j) => { if (o.isMesh) { matOri(o.material); B[j].frustumCulled = false; B[j]._lz = 1; B[j].receiveShadow = true; } if (o.isSkinnedMesh) { const s = o.skeleton.clone(); s.bones = o.skeleton.bones.map((h) => M.get(h)); B[j].bind(s, o.bindMatrix); } });
  i.matrixAutoUpdate = false; i.matrix.copy(F.E); i.add(k); g.add(i); const x = new T.AnimationMixer(k), a = x.clipAction(c); a.play(); a.time = R() * c.duration; g.mix = x; MUN.anim.push((t, dt) => { if (g.parent && g.visible) x.update(dt * (v || 1)); }); return g;
}
