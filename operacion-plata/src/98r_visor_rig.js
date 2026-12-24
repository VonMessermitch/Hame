/* VISOR DE HUESOS · sólo con ?d en la dirección. Con ?d=rig arranca a la vista; con ?d a secas espera la tecla H (o VISOR_RIG.ver()). Hasta que se muestra no se crea nada ni se envuelve ninguna función: costo cero.
   Blanco: huesos · rojo/verde/azul cortos: ejes X/Y/Z de cada articulación · amarillo: hacia dónde apunta el codo o la rodilla (polo del IK) · celeste: línea hombro–mano o cadera–pie pedida al IK ·
   cruz en la suela: verde apoyada, gris en el aire, roja hundida. */
if (/[?&]d(&|=|$)/.test(location.search)) {
  let V = null; const ver = (v) => { if (!V) { if (v === false) return; V = visorRig(); } else V.ver(v); };
  window.VISOR_RIG = { ver }; addEventListener('keydown', (k) => { if (k.code === 'KeyH' && !k.repeat) ver(); }); if (/[?&]d=rig/.test(location.search)) addEventListener('load', () => ver(true));
}
function visorRig() {
  const MAX = 6000, P = new Float32Array(MAX * 6), K = new Float32Array(MAX * 6), g = new T.BufferGeometry(), aP = new T.BufferAttribute(P, 3), aK = new T.BufferAttribute(K, 3), [a, b, c] = nV(3), TIRAS = new WeakMap(); let n = 0, ver = true, act = null;
  g.setAttribute('position', aP); g.setAttribute('color', aK); aP.setUsage(T.DynamicDrawUsage); aK.setUsage(T.DynamicDrawUsage);
  const red_ = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, fog: false })); red_.frustumCulled = false; red_.renderOrder = 999;
  const linea = (u, v, r, q, z) => { if (n >= MAX) return; const i = n++ * 6; u.toArray(P, i); v.toArray(P, i + 3); K[i] = K[i + 3] = r; K[i + 1] = K[i + 4] = q; K[i + 2] = K[i + 5] = z; };
  const NUDOS = ['b', 'es', 'ch', 'cu', 'hd', 'cR', 'aR', 'eR', 'mR', 'cL', 'aL', 'eL', 'mL', 'l1', 'k1', 'p1', 'd1', 'l2', 'k2', 'p2', 'd2'], EJ = [[1, .25, .25], [.3, 1, .3], [.35, .5, 1]], SUBE = { es: 'b', ch: 'es', cu: 'ch', hd: 'cu', cR: 'ch', aR: 'cR', eR: 'aR', mR: 'eR', cL: 'ch', aL: 'cL', eL: 'aL', mL: 'eL', l1: 'b', k1: 'l1', p1: 'k1', d1: 'p1', l2: 'b', k2: 'l2', p2: 'k2', d2: 'p2' };
  { const p0 = posar; posar = function (e, dt) { act = e; let L = TIRAS.get(e); if (!L) TIRAS.set(e, L = { n: 0, v: [] }); L.n = 0; try { return p0(e, dt); } finally { act = null; } };
    const d0 = dosHuesos; dosHuesos = function (S, X, la, lb, po, qa, qb, rod) { const r = d0(S, X, la, lb, po, qa, qb, rod); if (act) { const L = TIRAS.get(act); if (L.n < 12) { const q = L.v[L.n] || (L.v[L.n] = nV(3)); L.n++; q[0].copy(S); q[1].copy(X); q[2].copy(S).add(a.set(0, -la, 0).applyQuaternion(qa)); q.po = q.po || new T.Vector3(); q.po.copy(po).normalize().multiplyScalar(.16).add(q[2]); } } return r; }; }
  function dibuja() {
    n = 0; if (red_.parent !== ESC) ESC.add(red_); red_.visible = ver; if (!ver) return;
    for (const e of ENT) { const H = e.g && e.g.H; if (!H || !H.b || !e.g.visible || e.fuera || hyp(e.x - CAM.position.x, e.z - CAM.position.z) > 25) continue; e.g.updateMatrixWorld(true);
      for (const k of NUDOS) { const h = H[k]; if (!h) continue; a.setFromMatrixPosition(h.matrixWorld); if (SUBE[k]) linea(b.setFromMatrixPosition(H[SUBE[k]].matrixWorld), a, 1, 1, 1); for (let i = 0; i < 3; i++) linea(a, b.setFromMatrixColumn(h.matrixWorld, i).normalize().multiplyScalar(.05).add(a), EJ[i][0], EJ[i][1], EJ[i][2]); }
      const L = TIRAS.get(e), M = e.g.inn.matrixWorld; if (L && !e.muerto) for (let i = 0; i < L.n; i++) { const q = L.v[i]; linea(a.copy(q[0]).applyMatrix4(M), b.copy(q[1]).applyMatrix4(M), .2, .9, 1); linea(a.copy(q[2]).applyMatrix4(M), b.copy(q.po).applyMatrix4(M), 1, .9, .1); }
      for (const k of ['p1', 'p2']) for (const z of [-.08, .14]) { a.set(0, -TOB, z).applyMatrix4(H[k].matrixWorld); const y = a.y - suelo(a.x, a.z, e.y + .3), t = y < -.012 ? 2 : y < .015 ? 1 : 0; for (let i = 0; i < 2; i++) { b.copy(a); c.copy(a); if (i) { b.x -= .05; c.x += .05; } else { b.z -= .05; c.z += .05; } linea(b, c, t === 2 ? 1 : t ? .2 : .6, t === 1 ? 1 : t ? .15 : .6, t ? .15 : .6); } } }
    g.setDrawRange(0, n * 2); aP.needsUpdate = aK.needsUpdate = true;
  }
  const p1 = paso; paso = function (dt) { p1(dt); dibuja(); }; return { dibuja, ver: (v) => { ver = v === undefined ? !ver : !!v; } };
}
